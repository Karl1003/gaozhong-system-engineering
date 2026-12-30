// 全量候选补丁校验（validate-all-patches.mjs）——只读：读工单引用的全部候选补丁，在内存套到应用原文件上校验。
// 用法：node validate-all-patches.mjs ；写 result.json；末行 JSON {ok,passed,total}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const checks = [];
const ck = (name, cond, detail = '') => { checks.push({ name, ok: !!cond, detail }); return !!cond; };
const rd = (p) => fs.readFileSync(p, 'utf8');
const wo = JSON.parse(rd(path.join(here, 'work-order-20261230.json')));

// 收集：工单里带 patchRef 的项（按 source 编号）+ batch1/batch2 目录下全部 candidate-patch（按补丁自身 id 编号）
const items2 = [];
const seenAbs = new Set();
for (const it of wo.items) {
  if (!it.patchRef) continue;
  const abs = path.isAbsolute(it.patchRef) ? it.patchRef : path.join(root, it.patchRef);
  seenAbs.add(abs);
  items2.push({ src: it.source, abs });
}
for (const d of ['batch1', 'batch2', 'batch3', 'batch4', 'batch5', 'batch6', 'batch7', 'batch8']) for (const f of fs.readdirSync(path.join(here, d)).filter((x) => x.startsWith('candidate-patch'))) {
  const abs = path.join(here, d, f);
  if (seenAbs.has(abs)) continue;
  let id = f;
  try { id = JSON.parse(rd(abs)).id; } catch (e) { /* 下面报 */ }
  items2.push({ src: id, abs });
}
const R = (p) => path.relative(root, p).split(path.sep).join('/');

let parsed = 0;
const bad = [];
const rows = [];
for (const { src, abs } of items2) {
  let p;
  try { p = JSON.parse(rd(abs)); } catch (e) { bad.push(`${R(abs)}: JSON 解析失败 ${e.message}`); continue; }
  parsed += 1;
  if (p.schema !== 'shouzhong/candidate-patch/v0.1') bad.push(`${R(abs)}: schema 非 candidate-patch/v0.1`);
  if (!p.id || !p.rollback || !Array.isArray(p.targets) || p.targets.length === 0) bad.push(`${R(abs)}: 缺 id/rollback/targets`);
  if (!Array.isArray(p.acceptanceCommands) || p.acceptanceCommands.length === 0) bad.push(`${R(abs)}: 缺 acceptanceCommands`);
  const files = {};
  const load = (rel) => { if (!(rel in files)) files[rel] = fs.existsSync(path.join(root, rel)) ? rd(path.join(root, rel)) : null; return files[rel]; };
  for (const t of p.targets || []) {
    if (t.op === 'copy' || t.op === 'create') {
      if (!fs.existsSync(path.join(root, String(t.from || '').split('#')[0]))) bad.push(`${src} ${t.id}: 源件缺 ${t.from}`);
      continue;
    }
    const text = load(t.file);
    if (text === null) { bad.push(`${src} ${t.id}: 目标缺 ${t.file}`); continue; }
    if (t.op === 'append-css' || t.op === 'append') { if (typeof t.append !== 'string') bad.push(`${src} ${t.id}: append 缺文本`); continue; }
    if (t.op === 'replace' || t.op === 'insert-before' || t.op === 'insert-after' || t.op === 'insert-after-schema') {
      if (!t.anchor) { bad.push(`${src} ${t.id}: 缺 anchor`); continue; }
      const n = text.split(t.anchor).length - 1;
      if (n !== 1) bad.push(`${src} ${t.id}: 锚点命中 ${n} 次（须 1）`);
      if (t.op === 'replace' && typeof t.replace !== 'string') bad.push(`${src} ${t.id}: replace 缺 replace 文本`);
      if (t.op !== 'replace' && typeof t.insert !== 'string') bad.push(`${src} ${t.id}: ${t.op} 缺 insert 文本`);
    }
  }
  for (const c of p.copy || []) {
    if (!fs.existsSync(path.join(root, String(c.from || '').split('#')[0]))) bad.push(`${src} copy: 源件缺 ${c.from}`);
    if (!c.to) bad.push(`${src} copy: 缺 to`);
  }
  rows.push({ id: src, patchId: p.id, file: R(abs), targets: (p.targets || []).length, copy: (p.copy || []).length, acceptance: (p.acceptanceCommands || []).length });
}
ck(`候选补丁共 ${items2.length} 份：JSON 可解析、schema/字段齐、锚点唯一、复制源存在`, items2.length >= 12 && parsed === items2.length && bad.length === 0, bad.join(' | '));
ck('补丁编号无重复（按队列编号）', new Set(rows.map((r) => r.id)).size === rows.length, rows.map((r) => r.id).join(','));
ck('每份补丁都有回滚点与验收命令', rows.every((r) => r.acceptance > 0));

// 同一文件多处补丁的套用顺序：Q1 → M14（check-connect）；Q7 → Q4（build.js）——模拟顺序套用后仍可解析/语法通过
const seq = ['Q0b', 'Q0', 'Q1', 'Q2', 'Q7', 'M9', 'M10', 'M11', 'M13', 'M14', 'M8', 'M2', 'M0', 'M4', 'M5', 'M1', 'Q3', 'Q4', 'Q4b'];
const bySrc = Object.fromEntries(items2.map((x) => [x.src, x.abs]));
const applyText = (text, t) => t.op === 'replace' ? text.replace(t.anchor, t.replace) : (t.op === 'insert-after' || t.op === 'insert-after-schema') ? text.replace(t.anchor, t.anchor + t.insert) : t.op === 'insert-before' ? text.replace(t.anchor, t.insert + t.anchor) : text + t.append;
const acc = {};
const orderBad = [];
for (const id of seq) {
  if (!bySrc[id]) { orderBad.push(`缺 ${id}`); continue; }
  const p = JSON.parse(rd(bySrc[id]));
  for (const t of p.targets || []) {
    if (t.op === 'copy' || t.op === 'create') continue;
    acc[t.file] = acc[t.file] ?? rd(path.join(root, t.file));
    if (t.op === 'append-css' || t.op === 'append') { acc[t.file] = acc[t.file] + t.append; continue; }
    const n = acc[t.file].split(t.anchor).length - 1;
    if (n !== 1) { orderBad.push(`${id}/${t.id} 顺序套用后锚点 ${n} 次`); continue; }
    acc[t.file] = applyText(acc[t.file], t);
  }
}
ck('按工单顺序（Q0b→Q0→Q1→Q2→Q7→M8→M9→M10→M11→M13→M14→Q3→Q4）顺序套用全部命中', orderBad.length === 0, orderBad.join(' | '));
const syntax = [];
for (const [rel, text] of Object.entries(acc)) {
  if (rel.endsWith('.json')) { try { JSON.parse(text); } catch (e) { syntax.push(`${rel}: JSON ${e.message}`); } }
  else if (rel.endsWith('.js') || rel.endsWith('.mjs')) {
    const tmp = path.join(here, `.tmp-syntax-${process.pid}.mjs`);
    fs.writeFileSync(tmp, text);
    const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    fs.rmSync(tmp, { force: true });
    if (r.status !== 0) syntax.push(`${rel}: ${String(r.stderr || '').split('\n')[0].slice(0, 120)}`);
  }
}
ck('顺序套用后：改到的 JSON 可解析、JS 语法通过（node --check）', syntax.length === 0 && Object.keys(acc).length >= 6, syntax.join(' | '));

const passed = checks.filter((c) => c.ok).length;
const ok = passed === checks.length;
fs.writeFileSync(path.join(here, 'result-patches.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok, passed, total: checks.length, rows, checks }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length }));
if (!ok) for (const c of checks) if (!c.ok) console.error('FAIL ' + c.name + ' ' + (c.detail || ''));
process.exit(ok ? 0 : 1);
