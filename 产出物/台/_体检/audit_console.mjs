#!/usr/bin/env node
/**
 * 控制台体检器 v1.6 —— 可复用的「发现问题」机制（T10：判据收紧+2 新增项）
 * 用法: node audit_console.mjs [--json] [--write] [--no-dom]
 *   --write  同时写 _体检/audit-result.json 与 ../体检-实时.js（主台体检报告视图的数据源）
 *
 * 两类检查：
 *  A. 源码检查（结构/功能/可读性）：正则扫 HTML 源
 *  B. 渲染检查（质量）：Edge headless --dump-dom 后剥脚本/样式取纯文本，
 *     只在「用户真正看到的文字」里找 undefined / NaN / [object Object] / 加载中
 *     —— 源码里 `x !== undefined` 这类合法判断不算缺陷（v1.0 误报根因）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const TAI = 'E:/高中系统工程/产出物/台';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
/* 2026-11-22：run_code/受限环境里 process.env 可能为空，os.tmpdir() 会返回 'undefined\\temp' 相对路径，
   Edge 因此报「无法读取和写入其数据目录」。故 profile 一律用固定绝对路径，不依赖 TEMP。
   2026-12-06：缓存移出项目，统一落在 E:\_工具缓存\.cache-edge。 */
const EDGE_PROF = 'E:/_工具缓存/.cache-edge/prof';
try { fs.mkdirSync(EDGE_PROF, { recursive: true }); } catch (e) {}
const TAI_ROOT = 'E:/高中系统工程/产出物/台/学业工作台'; /* ZC-03: 运行件归位 学业工作台/ */

/* 2026-12-06 修正：清单里 master.src 写作「学业工作台/…」是相对 TAI（产出物/台）的，
   而 consoles.src 用 ../../../ 是相对 TAI_ROOT 的。两种基准混用会让主台永远解析成
   「学业工作台/学业工作台/…」而报「文件不存在」，主台实际从未被体检。
   统一改为：先按 TAI_ROOT 解析，不存在再回退 TAI，两者都不存在才判缺失。 */
function resolveSrc(rel) {
  const a = path.resolve(TAI_ROOT, rel);
  if (fs.existsSync(a)) return a;
  const b = path.resolve(TAI, rel);
  if (fs.existsSync(b)) return b;
  return a;
}
const MANIFEST = JSON.parse(fs.readFileSync(path.join(TAI_ROOT, '控制台清单-实时.json'), 'utf8'));

const TARGETS = [
  { id: 'master', name: '主台', role: 'master', file: resolveSrc(MANIFEST.master.src) },
  ...MANIFEST.consoles.map(c => ({ id: c.id, name: c.name || c.id, role: c.role || 'console', file: resolveSrc(c.src) })),
  { id: 'entry', name: '正式入口', role: 'entry', file: path.join(TAI_ROOT, '学业知识库.html') },
];

// 条件项：仅在「内容规模够大」时才要求的能力（小体量硬加分页=多余功能）
// 判据：可见文字 > 8000 字 才要求分页；< 8000 字属「一屏可扫」，加分页反而碍事
const CONDITIONAL = {
  paging: (r) => (r.textLen || 0) > 8000,
};

// 豁免矩阵：某些检查项对某些角色不适用（不是缺陷，是职责不同）
// master  = 被 iframe 嵌入的主台，回总台由外壳提供
// shell/entry = 纯导航壳，本身不承载列表数据
const EXEMPT = {
  master: ['backMaster', 'globalSearch'],
  console: ['globalSearch'],
  shell: ['search', 'paging', 'export', 'deepLink', 'emptyState', 'shortcut', 'print', 'globalSearch'],
  entry: ['paging', 'emptyState'],
};

const CHECKS = [
  // 结构
  { k: 'struct', id: 'title', t: '有 <title> 且带版本号', re: /<title>[^<]*[Vv]\d+\.\d+/ },
  { k: 'struct', id: 'themeBoot', t: '主题引导（读 dsh-theme / 默认浅色）', re: /dsh-theme/ },
  { k: 'struct', id: 'themeMsg', t: '监听父级 dshTheme 广播', re: /dshTheme/ },
  { k: 'struct', id: 'backMaster', t: '回总台入口', re: /dshConsole|回总台/ },
  { k: 'struct', id: 'offline', t: '无外链 JS/CSS（离线可用）', neg: /<(script|link)[^>]*(src|href)="(https?:)?\/\// },
  { k: 'struct', id: 'noCdnFont', t: '无外链字体', neg: /fonts\.googleapis|fonts\.gstatic/ },
  // 功能
  { k: 'feat', id: 'search', t: '搜索框', re: /<input[^>]*(?:id="(?:f-q|gsIn|search|kw|query)[^"]*"|placeholder="[^"]*(?:搜|search)[^"]*")[^>]*>/i },
  // T10 判据收紧：只认分页器结构/函数，不查数据正文关键词（裸 page/perPage/pageSize/每页 会被教材页码与词表命中，第 9 次同类事故）
  { k: 'feat', id: 'paging', t: '分页', re: /class="pager"|data-pg=|function\s+pgBar\s*\(|function\s+pgSlice\s*\(|data-p="(?:next|prev|\d+)"|id="pg-[a-z0-9]+"/ },
  // 导出/复制：必须是真实实现，不能只是正文里出现「导出」二字（数据内容里含该词会误报，2026-11-21 修）
  { k: 'feat', id: 'export', t: '导出或复制（真实实现）', re: /navigator\.clipboard|createObjectURL|toCSV|downloadCSV|<button[^>]*>[^<]*(导出|复制|下载)|function\s+\w*(export|copyCSV|download)\w*\s*\(/i },
  { k: 'feat', id: 'deepLink', t: 'URL 深链', re: /location\.hash|URLSearchParams/ },
  { k: 'feat', id: 'emptyState', t: '空态提示文案', re: /class="empty"|style\.display\s*=\s*['"]block['"]|classList\.(?:add|toggle)\(['"]empty['"]/ },
  { k: 'feat', id: 'shortcut', t: '键盘快捷键', re: /keydown/ },
  { k: 'feat', id: 'print', t: '打印样式', re: /@media print/ },
  // 全站搜索：总壳/入口读 全局索引-实时.js（build_index.mjs 生成），六台聚合检索
  { k: 'feat', id: 'globalSearch', t: '全站搜索（聚合索引）', re: /全局索引-实时\.js|window\.GSEARCH/ },
  // 可读性
  { k: 'read', id: 'fontSize', t: '正文字号 ≥13px', re: /font-size:\s*1[3-9]px|font-size:\s*1\.[3-9]rem/ },
  { k: 'read', id: 'lineHeight', t: '行高 ≥1.6（含 font 简写 14px/1.6）', re: /line-height:\s*(1\.[6-9]\d*|[2-9])|font:[^;}]*\/\s*(1\.[6-9]\d*|[2-9])/ },
  { k: 'read', id: 'focusRing', t: ':focus-visible 轮廓', re: /:focus-visible/ },
  // T10 新增（第 21、22 项）
  { k: 'feat', id: 'paginationAll', t: '大列表全分页（T9 后）', re: /pgBar\("(?:cards|gbase|terms|enrich|quiz|verify)"/, only: ['master'] },
  { k: 'read', id: 'responsive', t: '响应式媒体查询（≥2 档）', re: /@media[^{]*\(max-width:\s*(?:9\d\d|10\d\d|1[1-9]\d\d)px\)/g, countMin: 2 },
];

// 渲染文本检查（只在可见文字里找）
const DOMCHECKS = [
  { id: 'noLoadingStuck', t: '可见文字无「加载中」残留', words: ['加载中'] },
  { id: 'noObjObject', t: '可见文字无 [object Object]', words: ['[object Object]'] },
  { id: 'noUndefNaN', t: '可见文字无 undefined / NaN', words: ['undefined', 'NaN'] },
  { id: 'noEmptyDash', t: '可见文字无「--」占位', words: [] },
];

function dumpText(file) {
  const r = spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + EDGE_PROF, '--dump-dom', '--virtual-time-budget=6000', 'file:///' + file.split(path.sep).join('/')], { encoding: 'utf8', maxBuffer: 1 << 30 });
  if (!r.stdout) return null;
  return r.stdout.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
}

/* 2026-12-06：Edge 157（Chromium 157）已移除 --dump-dom，实测任何页面都返回 0 字节。
   这不是页面缺陷，是工具层能力缺口。先用一个最小 data: 页探针判定本机是否还支持；
   不支持时把「渲染成功」标为跳过（exempt），不当作未过，避免把工具缺口误报成页面问题。 */
function probeDom() {
  const r = spawnSync(EDGE, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + EDGE_PROF, '--dump-dom', '--virtual-time-budget=2000', 'data:text/html,<title>probe</title><p>probe</p>'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  return !!(r && r.stdout && r.stdout.length > 0);
}
const DOM_OK = process.argv.includes('--no-dom') ? false : probeDom();

function run(withDom = true) {
  const rows = [];
  for (const t of TARGETS) {
    const exists = fs.existsSync(t.file);
    const r = { id: t.id, name: t.name, file: path.relative('E:/高中系统工程', t.file).split(path.sep).join('/'), exists, bytes: exists ? fs.statSync(t.file).size : 0, results: [] };
    if (!exists) { rows.push(r); continue; }
    const s = fs.readFileSync(t.file, 'utf8');
    const ex = EXEMPT[t.role] || [];
    for (const c of CHECKS) {
      if (ex.includes(c.id)) { r.results.push({ k: c.k, id: c.id, t: c.t, pass: true, exempt: true }); continue; }
      if (c.only && !c.only.includes(t.id)) { r.results.push({ k: c.k, id: c.id, t: c.t, pass: true, exempt: true, t2: '（仅要求：' + c.only.join('/') + '）' }); continue; }
      if (c.countMin) {
        const hits = (s.match(c.re) || []).length;
        r.results.push({ k: c.k, id: c.id, t: c.t + '（≥' + c.countMin + '）', pass: hits >= c.countMin, detail: '命中 ' + hits + ' 次' });
        continue;
      }
      r.results.push({ k: c.k, id: c.id, t: c.t, pass: c.neg ? !c.neg.test(s) : c.re.test(s) });
    }
    // 条件项延后判定（需 textLen，DOM 阶段才知道）
    r._cond = CHECKS.filter(c => CONDITIONAL[c.id] && !ex.includes(c.id)).map(c => c.id);
    if (withDom && !DOM_OK) {
      r.results.push({ k: 'quality', id: 'dom', t: '渲染成功（DOM 可取）', pass: true, exempt: true, detail: 'Edge 157 已移除 --dump-dom，本机工具层不支持，本轮跳过' });
    } else if (withDom) {
      const txt = dumpText(t.file);
      if (txt === null) {
        r.results.push({ k: 'quality', id: 'dom', t: '渲染成功（DOM 可取）', pass: false });
      } else {
        r.textLen = txt.length;
        for (const c of DOMCHECKS) {
          if (!c.words.length) continue;
          const hit = c.words.filter(w => txt.includes(w));
          r.results.push({ k: 'quality', id: c.id, t: c.t, pass: hit.length === 0, detail: hit.join(',') });
        }
        // 条件项：规模不足时不算缺陷
        for (const id of (r._cond || [])) {
          const x = r.results.find(y => y.id === id);
          if (x && !x.pass && !CONDITIONAL[id](r)) { x.pass = true; x.exempt = true; x.t += '（体量 < 8000 字，不需分页）'; }
        }
      }
    }
    rows.push(r);
  }
  return rows;
}

function summarize(rows) {
  const g = {};
  for (const r of rows) {
    if (!r.exists) { g[r.id] = { missing: true }; continue; }
    const s = { pass: 0, fail: 0, exempt: 0, fails: [] };
    for (const x of r.results) { if (x.pass) s.pass++; else { s.fail++; s.fails.push(x.t + (x.detail ? '(' + x.detail + ')' : '')); } if (x.exempt) s.exempt++; }
    g[r.id] = s;
  }
  return g;
}

const rows = run(!process.argv.includes('--no-dom'));
const sum = summarize(rows);

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ generated: new Date().toISOString(), manifestVersion: MANIFEST.version, rows, sum }, null, 1));
} else {
  console.log('控制台体检器 v1.6 · 清单版本 ' + MANIFEST.version + ' · ' + rows.length + ' 个对象');
  console.log('');
  for (const r of rows) {
    const s = sum[r.id];
    if (s.missing) { console.log('✗ ' + r.name + '  [' + r.id + ']  文件不存在: ' + r.file); continue; }
    console.log((s.fail === 0 ? '✓ ' : '△ ') + r.name.padEnd(8) + '[' + r.id.padEnd(10) + '] ' + s.pass + '/' + (s.pass + s.fail) + ' PASS  ' + (r.bytes / 1024).toFixed(1) + 'KB' + (r.textLen ? '  可见文字 ' + r.textLen + ' 字' : ''));
    if (s.fails.length) console.log('     未过: ' + s.fails.join('；'));
  }
  const allFail = rows.flatMap(r => (r.results || []).filter(x => !x.pass).map(x => x.id));
  const cnt = {}; allFail.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
  console.log('');
  console.log('全站共性缺口（缺台数降序）:');
  Object.entries(cnt).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log('  ' + k + ' × ' + v));
  console.log('');
  const totalFail = allFail.length;
  console.log('合计未过 ' + totalFail + ' 项 / ' + rows.length + ' 台');
}

if (process.argv.includes('--write')) {
  const out = path.join(TAI, '_体检', 'audit-result.json');
  fs.writeFileSync(out, JSON.stringify({ generated: new Date().toISOString(), manifestVersion: MANIFEST.version, rows, sum }, null, 1), 'utf8');
  console.log('已写: ' + out);
  // 同步生成主台体检报告视图的数据源（避免体检器与页面两套数据各说各话）
  const d = new Date(); const p2 = n2 => String(n2).padStart(2, '0');
  const ts = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  const live = {
    rev: 'r' + (Number((fs.existsSync(path.join(TAI_ROOT, '体检-实时.js')) ? (fs.readFileSync(path.join(TAI_ROOT, '体检-实时.js'), 'utf8').match(/rev\\?":\\?"r(\d+)/) || [0, 0])[1] : 0)) + 1) + '-' + MANIFEST.version + '-' + ts.slice(0, 10).replace(/-/g, ''),
    ts, manifestVersion: MANIFEST.version, total: rows.length,
    rows: rows.map(r => { const g = sum[r.id] || { pass: 0, fail: 0, fails: [] }; return { id: r.id, name: r.name, role: r.role || '', bytes: r.bytes, textLen: r.textLen || 0, pass: g.pass, total: g.pass + g.fail, fails: g.fails || [] }; }),
    checks: [{ k: '结构', ids: 'title/themeBoot/themeMsg/backMaster/offline/noCdnFont' }, { k: '功能', ids: 'search/paging/export/deepLink/emptyState/shortcut/print/globalSearch/paginationAll' }, { k: '可读性', ids: 'fontSize/lineHeight/focusRing/responsive' }, { k: '渲染质量', ids: 'noLoadingStuck/noObjObject/noUndefNaN' }],
  };
  const liveOut = path.join(TAI_ROOT, '体检-实时.js');
  fs.writeFileSync(liveOut, 'window.AUDIT_LIVE=' + JSON.stringify(live) + ';\n', 'utf8');
  console.log('已写: ' + liveOut + '  (' + live.rev + ')');
}
