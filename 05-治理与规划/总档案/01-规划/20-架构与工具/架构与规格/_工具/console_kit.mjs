#!/usr/bin/env node
/**
 * console_kit.mjs —— 控制台改码工具包 v1.0（2026-11-22 · DSH 接手 ZCode 后立）
 *
 * 立此件的理由：ZCode 那一轮 260 次 Bash 调用里失败 35 次（13%），失败几乎全部集中在
 * 四类可封装的重复劳动上——内联 JSON 边界定位、版本号批量替换、内联快照同步、五闸串跑。
 * 每踩一次坑就重写一遍脚本，等于把同一段调试成本反复支付。本件把这四类固化成命令。
 *
 * 用法：
 *   node console_kit.mjs gate                     五闸全跑（vm.Script / audit / theme_lint / 渲染）
 *   node console_kit.mjs gate --no-dom            跳过渲染闸（Edge 不可用时）
 *   node console_kit.mjs bump V3.6.5              版本定点替换（自动保护 x→y 历史记录段）
 *   node console_kit.mjs bump V3.6.5 --dry        只报告替换点，不写
 *   node console_kit.mjs find-obj <file> <anchor> 打印大括号配平的 JSON 边界
 *   node console_kit.mjs sync-inline <shell> <json> <varName>   把数据件同步进壳的内联快照
 *   node console_kit.mjs scan [dir]               扫高危写法
 *   node console_kit.mjs versions                 七台数据版本 vs 壳 chipData 一致性
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';

const ROOT = 'E:/高中系统工程';
const TAI_ROOT = ROOT + '/产出物/台/学业工作台';
const MANIFEST = TAI_ROOT + '/控制台清单-实时.json';
const AUDIT = ROOT + '/产出物/台/_体检/audit_console.mjs';
const LINT = ROOT + '/规划/01-架构与规格/_工具/theme_lint.mjs';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
/* 2026-11-22：不依赖 os.tmpdir()/TEMP（受限环境里可能为空 → 'undefined\\temp' 相对路径，Edge 直接拒开）。 */
const EDGE_PROF = ROOT + '/.cache-edge/prof';
try { fs.mkdirSync(EDGE_PROF, { recursive: true }); } catch (e) {}

const read = (p) => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s, 'utf8');

/* ---------- 大括号配平：替代 s.indexOf('};') ---------- */
export function matchBrace(s, startIdx) {
  if (s[startIdx] !== '{') throw new Error('matchBrace: 起点不是 {  @' + startIdx);
  let depth = 0, inStr = false, esc = false;
  for (let i = startIdx; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return i; }
  }
  throw new Error('matchBrace: 未闭合');
}

export function findObj(s, anchor) {
  const a = s.indexOf(anchor);
  if (a < 0) throw new Error('找不到锚点: ' + anchor);
  const start = s.indexOf('{', a + anchor.length);
  if (start < 0) throw new Error('锚点后无 {');
  const end = matchBrace(s, start);
  return { start, end, span: end - start + 1, text: s.slice(start, end + 1) };
}

/* ---------- 版本链 ---------- */
const VERSION_FILES = [
  { f: MANIFEST, mode: 'manifest' },
  { f: TAI_ROOT + '/学业工作台-入口-v3.8.11.html', mode: 'text' },
  { f: TAI_ROOT + '/学业工作台-v3.8.11.html', mode: 'text' },
  { f: TAI_ROOT + '/学业工作台-数据-v3.8.11.json', mode: 'text' },
];

function protectHistory(s) {
  const saved = [];
  const out = s.replace(/V\d+(?:\.\d+)*\s*(?:→|->)\s*V\d+(?:\.\d+)*/g, (m) => {
    saved.push(m);
    return '\u0000H' + (saved.length - 1) + '\u0000';
  });
  return { out, restore: (t) => t.replace(/\u0000H(\d+)\u0000/g, (_, i) => saved[+i]) };
}

function cmdBump(args) {
  const nv = args[0];
  const dry = args.includes('--dry');
  if (!nv || !/^V\d+(\.\d+)+$/.test(nv)) { console.error('用法: bump V3.6.5 [--dry]'); process.exit(2); }
  const old = JSON.parse(read(MANIFEST)).version;
  if (old === nv) { console.log('已是 ' + nv + '，无需替换'); return; }
  console.log('版本 ' + old + ' → ' + nv + (dry ? '  [DRY RUN]' : ''));
  let totalHit = 0;
  for (const { f, mode } of VERSION_FILES) {
    if (!fs.existsSync(f)) { console.log('  跳过（不存在）: ' + f); continue; }
    let s = read(f);
    const before = s.length;
    let hits = 0;
    if (mode === 'manifest') {
      const re = new RegExp('"version":\\s*"' + old.replace(/\./g, '\\.') + '"');
      if (re.test(s)) { s = s.replace(re, '"version": "' + nv + '"'); hits++; }
    } else {
      const p = protectHistory(s);
      hits = p.out.split(old).length - 1;
      s = p.restore(p.out.split(old).join(nv));
    }
    totalHit += hits;
    console.log('  ' + path.basename(f).padEnd(28) + ' ' + hits + ' 处  ' + before + '→' + s.length + 'B');
    if (!dry) write(f, s);
  }
  console.log('合计 ' + totalHit + ' 处' + (dry ? '（未写入）' : ''));
}

/* ---------- 内联快照同步 ---------- */
function cmdSyncInline(args) {
  const [shellPath, dataPath, varName] = args;
  if (!shellPath || !dataPath || !varName) {
    console.error('用法: sync-inline <shell.html> <data.json> <varName>');
    console.error('  varName 例: DATA / GDATA / CDATA / INLINE');
    process.exit(2);
  }
  const data = JSON.parse(read(dataPath));
  const payload = JSON.stringify({ version: data.version, data: data.data });
  let s = read(shellPath);
  const anchor = 'var ' + varName + ' = ';
  const a = s.indexOf(anchor);
  if (a < 0) throw new Error('壳里找不到 ' + anchor + '，请先确认变量名');
  const start = s.indexOf('{', a + anchor.length);
  if (start < 0 || start - (a + anchor.length) > 4) throw new Error('变量值不是对象字面量，改人工确认');
  const end = matchBrace(s, start);
  const before = end - start + 1;
  s = s.slice(0, start) + payload + s.slice(end + 1);
  write(shellPath, s);
  console.log('同步 ' + path.basename(shellPath) + ' 的 ' + varName + '：' + before + ' → ' + payload.length + ' 字符');
  console.log('  数据件 version=' + data.version + '，data 键数=' + Object.keys(data.data || {}).length);
}

/* ---------- 高危写法扫描 ---------- */
function walk(dir, out = []) {
  for (const x of fs.readdirSync(dir)) {
    const p = path.join(dir, x);
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (x !== 'node_modules' && x !== '.git') walk(p, out); }
    else if (/\.(html|mjs|js)$/i.test(x)) out.push(p);
  }
  return out;
}

const BAD_PATTERNS = [
  { re: /indexOf\(\s*['"]\};['"]/g, why: "indexOf('};') 找 JSON 结尾会截断（第一个 }; 常在嵌套对象处）→ 用 find-obj 或 matchBrace" },
  { re: /\.split\(\s*['"]V\d+\.\d+[^'"]*['"]\s*\)\s*\.join\(/g, why: '全局版本替换会改到历史变更记录 → 用 bump（自带 x→y 保护）' },
  { re: /esc\([^)]*\+\s*['"]<a\s/g, why: 'esc() 里拼 <a> 会被二次转义，页面显示转义文本 → 该单元格必须先拼 HTML 再出 td' },
  { re: /esc\([^)]*\+\s*['"]<b\s/g, why: 'esc() 里拼 <b> 同上' },
  { re: /fetch\(\s*['"]子台数据\//g, why: 'file:// 下 fetch 相对路径必失败并静默回落 → 必须同时写内联快照' },
  { re: /\.catch\(\s*function\s*\(\s*\)\s*\{\s*\}\s*\)/g, why: '空 catch 会吞掉数据加载失败，页面静默空态' },
];

function cmdScan(args) {
  const dirs = args.length ? args : [TAI_ROOT, ROOT + '/规划/分支草案'];
  let files = [];
  for (const d of dirs) if (fs.existsSync(d)) files = files.concat(walk(d));
  let hits = 0;
  for (const f of files) {
    const s = read(f);
    for (const { re, why } of BAD_PATTERNS) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(s))) {
        const ln = s.slice(0, m.index).split('\n').length;
        console.log(path.basename(f) + ':' + ln + '  ' + why);
        hits++;
        if (hits > 60) { console.log('…（超过 60 条，已截断）'); return; }
      }
    }
  }
  console.log(hits ? '\n合计 ' + hits + ' 处高危写法' : '✓ 未发现高危写法');
}

/* ---------- 五闸 ---------- */
function findShells() {
  // 自动发现 规划/分支草案/*/ 下所有「*-壳-*.html」，不再手工维护清单
  // （原手工四项漏掉词汇/习题方法/实验三台，2026-11-22 修正）
  const shells = [];
  (function walk(d) {
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      let st; try { st = fs.statSync(p); } catch { continue; }
      if (st.isDirectory()) walk(p);
      else if (/壳[-_]v?\d/.test(f) && f.endsWith('.html') && !/填肉|样例|验证/.test(f)) shells.push(p);
    }
  })(ROOT + '/规划/分支草案');
  return shells.sort();
}

function gateVm() {
  const shells = findShells();
  const files = [TAI_ROOT + '/学业工作台-v3.8.11.html', TAI_ROOT + '/学业工作台-入口-v3.8.11.html', ...shells]
    .filter((f) => fs.existsSync(f));
  let blocks = 0, bad = 0;
  for (const f of files) {
    const s = read(f);
    const re = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    let m, n = 0;
    while ((m = re.exec(s))) {
      if (/\bsrc=/.test(m[0])) continue;
      const code = m[1];
      if (!code.trim()) continue;
      n++;
      try { new vm.Script(code); } catch (e) {
        bad++; console.log('  ✗ ' + path.basename(f) + ' 第' + n + '块: ' + e.message);
      }
    }
    blocks += n;
  }
  console.log('① vm.Script  ' + files.length + ' 文件 / ' + blocks + ' 块 / 错 ' + bad + (bad ? '  ✗' : '  ✓'));
  return bad;
}

function gateAudit(noDom) {
  const argv = [AUDIT, '--json'];
  if (noDom) argv.push('--no-dom');
  const r = spawnSync('node', argv, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = r.stdout || '';
  const i = out.indexOf('{');
  if (i < 0) { console.log('② 体检器  未能解析输出  ✗'); return 1; }
  let j; try { j = JSON.parse(out.slice(i)); } catch { console.log('② 体检器  JSON 解析失败  ✗'); return 1; }
  let fail = 0, pass = 0;
  for (const k of Object.keys(j.sum || {})) { fail += j.sum[k].fail || 0; pass += j.sum[k].pass || 0; }
  console.log('② 体检器  ' + pass + ' pass / ' + fail + ' fail' + (fail ? '  ✗' : '  ✓'));
  return fail;
}

function gateLint() {
  const r = spawnSync('node', [LINT], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim();
  const line = out.split('\n').filter((l) => /违规|全部通过/.test(l)).slice(-1)[0] || out.slice(-160);
  const bad = /违规\s*[1-9]/.test(out) ? 1 : 0;
  console.log('③ theme_lint  ' + line + (bad ? '  ✗' : '  ✓'));
  return bad;
}

function gateRender() {
  const targets = [
    { n: '主台#cards', u: TAI_ROOT + '/学业工作台-v3.8.11.html#cards' },
    { n: '主台#vis', u: TAI_ROOT + '/学业工作台-v3.8.11.html#vis' },
    { n: '主台#structref', u: TAI_ROOT + '/学业工作台-v3.8.11.html#structref' },
    { n: '主台#ledger', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#ledger' },
    { n: '主台#pending', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#pending' },
    { n: '主台#packs', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#packs' },
    { n: '主台#copy', u: TAI_ROOT + '/学业工作台-v3.8.11.html#copy' },
    { n: '主台#backfill', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#backfill' },
    { n: '主台#textbook', u: TAI_ROOT + '/学业工作台-v3.8.11.html#textbook' },
    { n: '主台#coverage', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#coverage' },
    { n: '主台#rescue', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#rescue' },
    { n: '主台#quality', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#quality' },
    { n: '主台#hygiene', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#hygiene' },
    { n: '主台#trend', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#trend' },
  { n: '主台#trace', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#trace' },
    { n: '主台#gaps', u: TAI_ROOT + '/学业工作台-v3.8.11.html?mode=eng#gaps' },
    { n: '正式入口', u: TAI_ROOT + '/学业工作台-入口-v3.8.11.html' },
    ...findShells().map((f) => ({ n: '壳·' + path.basename(f, '.html'), u: f })),
  ];
  let bad = 0;
  for (const t of targets) {
    const url = 'file:///' + t.u.replace(/\\/g, '/');
    const r = spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + EDGE_PROF, '--virtual-time-budget=7000', '--dump-dom', url], { encoding: 'utf8', maxBuffer: 192 * 1024 * 1024 });
    const dom = r.stdout || '';
    const body = dom.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
    const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const hit = /\[object Object\]|\bNaN\b|加载中/.test(text);
    const tiny = text.trim().length < 120;
    if (hit || tiny) { bad++; console.log('  ✗ ' + t.n + '  ' + (hit ? '有渲染泄漏' : '正文过短 ' + text.trim().length + ' 字')); }
  }
  console.log('④ 渲染  ' + targets.length + ' 页 / 异常 ' + bad + (bad ? '  ✗' : '  ✓'));
  return bad;
}

function cmdGate(args) {
  const noDom = args.includes('--no-dom');
  console.log('=== 五闸 @ ' + new Date().toLocaleString('zh-CN') + ' ===');
  const f = [gateVm(), gateAudit(noDom), gateLint()];
  if (!noDom) f.push(gateRender());
  else console.log('④ 渲染  已跳过（--no-dom）');
  f.push(cmdVersions(true));
  const total = f.reduce((a, b) => a + b, 0);
  console.log(total === 0 ? '\n✓ 五闸全过' : '\n✗ 合计 ' + total + ' 项未过');
  process.exit(total === 0 ? 0 : 1);
}

/* ---------- 版本一致性审计 ---------- */
function cmdVersions(silent) {
  const mf = JSON.parse(read(MANIFEST));
  console.log('清单 version = ' + mf.version + '   generated = ' + mf.generated);
  console.log('');
  const rows = [];
  let bad = 0;
  for (const c of mf.consoles || []) {
    const dataPath = path.join(ROOT, '产出物', '台', c.dataFile || '');
    const shellPath = path.resolve(path.dirname(MANIFEST), c.src || '');
    let dv = '—', sv = '—', sd = '—', ok = true;
    if (fs.existsSync(dataPath)) dv = JSON.parse(read(dataPath)).version || '—';
    else { ok = false; dv = '缺数据件'; }
    if (fs.existsSync(shellPath)) {
      const sh = read(shellPath);
      sv = ((sh.match(/id="chipVer"[^>]*>([^<]*)</) || [])[1] || '').trim() || '（无 chipVer）';
      sd = ((sh.match(/id="chipData"[^>]*>([^<]*)</) || [])[1] || '').trim() || '（无 chipData）';
      if (sd.indexOf(dv) < 0 && dv !== '—') { ok = false; }
      if (sv === '（无 chipVer）') ok = false;
    } else { ok = false; sv = '缺壳文件'; }
    if (!ok) bad++;
    rows.push({ id: c.id, data: dv, chipVer: sv, chipData: sd, ok });
  }
  for (const r of rows) {
    console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.id.padEnd(11) + ' 数据 ' + String(r.data).padEnd(8) + ' | ' + r.chipVer.padEnd(14) + ' | ' + r.chipData);
  }
  console.log('');
  console.log('⑤ 版本链  ' + (bad === 0 ? '各台一致  ✓' : bad + ' 台不一致  ✗'));
  // 第⑤闸过去只比 version、不比时间：清单 generated 停在旧日期也照样判「一致」，
  // 于是「清单说 11-26、数据件说 11-28」这种口径漂移长期无人发现（阅读报告 P-19）。
  const stale = [];
  // ★r60：原实现只遍历 mf.consoles（七台子台），总台自己的数据件根本不在检查范围，
  // 所以「总台数据件 11-28 / 清单 11-26」这种漂移照旧漏检。此处把 master 一并纳入。
  const allUnits = [mf.master, ...(mf.consoles || [])].filter(Boolean);
  for (const c of allUnits) {
    const dp = path.join(ROOT, '产出物', '台', c.dataFile || '');
    if (!fs.existsSync(dp)) continue;
    const dg = ((JSON.parse(read(dp)).meta || {}).generated || '').trim();
    if (dg && mf.generated && dg > mf.generated) stale.push(c.id + ' 数据 ' + dg + ' > 清单 ' + mf.generated);
  }
  if (stale.length) console.log('  ! 清单时间落后于数据件（请更新 控制台清单-实时.json 的 generated）：' + stale.join('；'));
  if (silent) return bad;
  process.exit(bad === 0 ? 0 : 1);
}

/* ---------- 入口 ---------- */
const [cmd, ...rest] = process.argv.slice(2);
switch (cmd) {
  case 'gate': cmdGate(rest); break;
  case 'bump': cmdBump(rest); break;
  case 'sync-inline': cmdSyncInline(rest); break;
  case 'find-obj': {
    const [f, anchor] = rest;
    if (!f || !anchor) { console.error('用法: find-obj <file> <anchor>'); process.exit(2); }
    const o = findObj(read(f), anchor);
    console.log(JSON.stringify({ start: o.start, end: o.end, span: o.span, head: o.text.slice(0, 90) + '…', tail: '…' + o.text.slice(-60) }, null, 1));
    break;
  }
  case 'scan': cmdScan(rest); break;
  case 'versions': cmdVersions(); break;
  default:
    console.log(read(process.argv[1]).split('\n').slice(1, 20).join('\n'));
}
