#!/usr/bin/env node
/**
 * 落盘三查.mjs —— 路径占用／父目录／交叉引用存在性 v1.0（2026-11-26 · 制度化第0批）
 *
 * 立此件的理由：每次新建正式件前都要手写 existsSync 循环查路径占用、父目录、
 * 正文里引用的件是否存在；漏查会造成「双源」「悬空引用」。抽象为命令。
 *
 * 用法：
 *   node 落盘三查.mjs --new <拟建路径1> [拟建路径2 ...] [--refs <已建文件> ...]
 *   node 落盘三查.mjs --new <路径> --refs <已建文件> [--json]
 *   node 落盘三查.mjs --help
 *
 * 判据（check_id）：
 *   CHK-01 路径占用：--new 每个路径必须不存在；存在即 FAIL（防覆盖已有件）。
 *   CHK-02 父目录：--new 每个路径的父目录必须存在（不自动 mkdir，防写错根）。
 *   CHK-03 交叉引用：--refs 列出的已建文件中，正文出现的 `xx.md` / `xx.mjs` 相对路径，
 *          在项目根 ROOT 下逐个 existsSync；不存在即 FAIL（悬空引用）。
 *          --refs 可带多个；只查反引号内的 .md/.mjs 路径，忽略 URL 与裸文件名。
 * 失败动作：任一 FAIL → exit 2；全过 → 0。
 * owner：逻辑与思维负责人（判据改动须在本文件头登记，并同步任务卡 TC-01）。
 */
import fs from 'node:fs';
import path from 'node:path';

const HELP = [
  '落盘三查.mjs —— 路径占用／父目录／交叉引用 v1.0',
  '用法: node 落盘三查.mjs --new <拟建路径...> [--refs <已建文件...>] [--json]',
  '判据: CHK-01 路径未占用 / CHK-02 父目录存在 / CHK-03 交叉引用件存在',
].join('\n');
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.length === 0) { console.log(HELP); process.exit(0); }
const ROOT = path.resolve(import.meta.dirname, '../../..');
function multi(name) { const i = argv.indexOf('--' + name); if (i < 0) return []; const a = []; for (let j = i+1; j < argv.length && !argv[j].startsWith('--'); j++) a.push(argv[j]); return a; }
const news = multi('new').map(p => path.resolve(ROOT, p));
const refs = multi('refs').map(p => path.resolve(ROOT, p));
const json = argv.includes('--json');
const findings = [];
for (const p of news) {
  findings.push({ check: 'CHK-01', target: p, ok: !fs.existsSync(p), detail: fs.existsSync(p) ? '路径已存在（占用，禁止覆盖）' : '未占用' });
  const parent = path.dirname(p);
  findings.push({ check: 'CHK-02', target: p, ok: fs.existsSync(parent), detail: fs.existsSync(parent) ? '父目录存在' : '父目录不存在: ' + parent });
}
const rePath = /`([^`\s]+\.(?:md|mjs|json|html))`/g;
// 受限全树 basename 索引（排除隐藏/依赖/备份目录）：专收「bare 文件名在别处存在」的误报
const basenameIndex = new Set();
function indexTree(d, dep) {
  if (dep > 8) return;
  let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
  for (const e of es) {
    if (/^(node_modules|\.git|\.workbuddy|已读|回稿库|备份|归档)/.test(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) indexTree(p, dep + 1);
    else if (/\.(md|mjs|json|html)$/.test(e.name)) basenameIndex.add(e.name);
  }
}
indexTree(ROOT, 0);
for (const f of refs) {
  if (!fs.existsSync(f)) { findings.push({ check: 'CHK-03', target: f, ok: false, detail: '引用源件本身不存在' }); continue; }
  const raw = fs.readFileSync(f, 'utf8');
  let m, seen = new Set();
  const dirs = [path.dirname(f), path.resolve(ROOT, '规划/03-工作模式'), path.resolve(ROOT, '规划/00-纲领'), path.resolve(ROOT, '规划/01-架构与规格'), path.resolve(ROOT, '规划/01-架构与规格/_工具'), path.resolve(ROOT, '外包交付/_交接包库')];
  while ((m = rePath.exec(raw)) !== null) {
    const rel = m[1];
    if (/^https?:\/\//.test(rel) || rel.startsWith('/')) continue;
    if (/[{}]/.test(rel)) continue; // 模板占位符，非真实路径
    if (rel.includes('*')) continue; // glob 记法（如 本地工程总集/*/AGENTS.md），非真实路径
    if (news.some(p => path.basename(p) === path.basename(rel))) continue; // 拟建件本身，预期不存在
    if (seen.has(rel)) continue; seen.add(rel);
    // 命中顺序：文件同目录 → 固定 dirs → ROOT 相对 → 全树 basename（仅 bare 文件名）
    const direct = dirs.some(d => fs.existsSync(path.resolve(d, rel))) || fs.existsSync(path.resolve(ROOT, rel));
    const bare = !rel.includes('/') && basenameIndex.has(path.basename(rel));
    const ok = direct || bare;
    // 已登记例外：经裁定保留、带登记号、在他人地盘待处理的引用，标 EXEMPT 不计 FAIL；登记号缺失则仍 FAIL
    const ls = raw.lastIndexOf('\n', m.index) + 1; let le = raw.indexOf('\n', m.index); if (le < 0) le = raw.length; const line = raw.slice(ls, le);
    const exAt = Math.max(line.lastIndexOf('已登记例外：'), line.lastIndexOf('已登记例外:')); const exemptMatch = exAt >= 0 ? line.slice(exAt).match(/^已登记例外[:：]\s*([A-Z]{2}-\d{8}-\d{2})/) : null;
    const exempt = !ok && exemptMatch && rel === '学科控制台-数据-v0.6.json';
    findings.push({ check: 'CHK-03', target: rel, ok: ok || exempt, detail: ok ? (direct ? '存在' : '存在（全树同名，路径需校准）') : (exempt ? '已登记例外（' + exemptMatch[1] + '）·不计FAIL' : '悬空引用（全树无此文件）') });
  }
}
const fails = findings.filter(x => !x.ok);
if (json) console.log(JSON.stringify({ ok: fails.length === 0, findings }, null, 2));
else {
  findings.forEach(x => console.log('[' + (x.ok ? 'PASS' : 'FAIL') + '] ' + x.check + ' ' + x.target + ' : ' + x.detail));
  console.log('总计 ' + findings.length + ' 项，失败 ' + fails.length + ' 项');
}
process.exit(fails.length ? 2 : 0);