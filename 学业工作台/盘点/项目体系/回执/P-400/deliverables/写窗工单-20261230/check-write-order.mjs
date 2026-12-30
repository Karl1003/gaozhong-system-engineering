// 写窗工单校验（check-write-order.mjs）——只读：读工单 + 候选补丁 + 应用原文件，校验顺序、覆盖、补丁可套。
// 用法：node check-write-order.mjs ；写 result.json；末行 JSON {ok,passed,total}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const checks = [];
const ck = (name, cond, detail = '') => { checks.push({ name, ok: !!cond, detail }); return !!cond; };
const rd = (p) => fs.readFileSync(p, 'utf8');
const w = JSON.parse(rd(path.join(here, 'work-order-20261230.json')));
const items = w.items || [];
const bySrc = Object.fromEntries(items.map((i) => [i.source, i]));

// —— 结构 ——
ck('schema/id/from/date/basis 齐', w.schema === 'shouzhong/write-window-order/v0.1' && w.id === 'P-400-WO-20261230' && w.from && w.date && w.basis);
ck('items 20 项、order 1..20、id W01..W20', items.length === 20 && items.every((it, i) => it.order === i + 1 && it.id === 'W' + String(i + 1).padStart(2, '0')));
ck('每项都有 riskLevel/targets/acceptanceCommands/rollback/owner', items.every((it) => ['低', '中'].includes(it.riskLevel) && it.targets.length > 0 && it.acceptanceCommands.length > 0 && it.rollback && it.owner));
const batches = items.map((i) => i.batch);
ck('批次沿 order 不降且 1—4 齐全', batches.every((b, i) => i === 0 || b >= batches[i - 1]) && [1, 2, 3, 4].every((b) => batches.includes(b)), JSON.stringify(batches));
ck('低风险项全部排在批次 1—2（中批次里的低风险项必须带 dependsOn）', items.every((it) => it.riskLevel !== '低' || it.batch <= 2 || it.dependsOn.length > 0));
ck('dependsOn 都指向本工单中更靠前的项', items.every((it) => it.dependsOn.every((d) => bySrc[d] && bySrc[d].order < it.order)));
const overlap = [];
for (const a of items) for (const b of items) if (a.order < b.order && a.targets.some((f) => b.targets.includes(f)) && !b.dependsOn.includes(a.source)) overlap.push(`${a.source}→${b.source}`);
ck('同文件的两项：后者必须在 dependsOn 里声明前者', overlap.length === 0, overlap.join(' '));
const cover = new Set([...items.map((i) => i.source), ...w.waiting.map((i) => i.source), ...w.deduped.map((d) => d.migration)]);
const need = ['Q0b', 'Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', ...Array.from({ length: 15 }, (_, i) => 'M' + i)];
ck('两份队列 9 个 Q + 15 个 M 全部被工单/待受理/去重覆盖', need.every((s) => cover.has(s)) && need.filter((s) => !cover.has(s)).length === 0, need.filter((s) => !cover.has(s)).join(','));
ck('去重恰为 M6→Q0、M7→Q0b+Q1；Q5/Q6 仅在待受理', w.deduped.map((d) => d.migration + ':' + d.coveredBy).join() === 'M6:Q0,M7:Q0b+Q1' && w.waiting.map((i) => i.source).join() === 'Q5,Q6' && !bySrc.Q5 && !bySrc.Q6);
ck('Q2 无单独补丁文件但标了 queue-targets', bySrc.Q2.patchRef === null && /queue-targets/.test(bySrc.Q2.patchKind || ''));
ck('每项有 patchRef 或 patchKind', items.every((it) => it.patchRef || it.patchKind));

// —— 补丁可套（只读：锚点唯一 / 源件存在）——
const fileHits = [];
for (const it of items.filter((i) => i.patchRef)) {
  const pf = path.join(root, it.patchRef);
  let p = null;
  try { p = JSON.parse(rd(pf)); } catch (e) { fileHits.push(`${it.source} 补丁解析失败`); continue; }
  if (p.schema !== 'shouzhong/candidate-patch/v0.1') fileHits.push(`${it.source} schema 非 candidate-patch/v0.1`);
  for (const t of p.targets || []) {
    if (t.op === 'copy' || t.op === 'create') { if (!fs.existsSync(path.join(root, String(t.from || '').split('#')[0]))) fileHits.push(`${it.source} 源件缺 ${t.from}`); continue; }
    const f = path.join(root, t.file);
    if (!fs.existsSync(f)) { fileHits.push(`${it.source} 目标缺 ${t.file}`); continue; }
    if (t.anchor) { const n = rd(f).split(t.anchor).length - 1; if (n !== 1) fileHits.push(`${it.source} 锚点命中 ${n} 次：${t.file}`); }
  }
}
ck('工单引用的候选补丁：schema 合规、锚点唯一、复制源存在', fileHits.length === 0, fileHits.join(' | '));
const q2 = JSON.parse(rd(path.join(root, '学业工作台/盘点/项目体系/回执/P-400/deliverables/patch队列-20261230/patch-queue-20261230.json'))).items.find((i) => i.id === 'Q2');
const q2ok = q2.targets.every((t) => fs.existsSync(path.join(root, String(t.from || '').split('#')[0])));
ck('Q2 的 3 个 from 源件存在（含 #planCards/#psychCards 片段）', q2.targets.length === 3 && q2ok);

// —— 验收命令里的脚本路径存在 ——
// 合入后才存在的文件（补丁 copy/create 目标）不算缺失
const created = new Set();
for (const it of items.filter((i) => i.patchRef)) {
  try {
    const p = JSON.parse(rd(path.join(root, it.patchRef)));
    for (const t of [...(p.targets || []), ...(p.copy || [])]) if (t.op === 'copy' || t.op === 'create' || (p.copy || []).includes(t)) created.add(path.join(root, t.to || t.file));
  } catch (e) { /* 上面已报 */ }
}
const cmdMiss = [];
for (const it of items) for (const c of it.acceptanceCommands) {
  for (const m of String(c).matchAll(/node\s+"?([^\s"（）;；]+\.(?:mjs|js|ps1))/g)) {
    const tok = m[1];
    const cands = [path.join(root, tok), path.join(root, '学业工作台/应用', tok)];
    if (!cands.some((p) => fs.existsSync(p) || created.has(p))) cmdMiss.push(`${it.source}: ${tok}`);
  }
}
ck('验收命令中出现的 node 脚本路径全部存在', cmdMiss.length === 0, cmdMiss.join(' | '));

// —— 附录引用存在 ——
ck('待受理 2 项与未入队 2 项均无缺失字段', w.waiting.length === 2 && w.waiting.every((i) => i.targets.length && i.rollback && i.note) && w.unqueued.length === 2 && w.unqueued.every((u) => fs.existsSync(path.join(root, u.ref.split('；')[0].trim()))));

const passed = checks.filter((c) => c.ok).length;
const ok = passed === checks.length;
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok, passed, total: checks.length, checks }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length }));
if (!ok) for (const c of checks) if (!c.ok) console.error('FAIL ' + c.name + ' ' + (c.detail || ''));
process.exit(ok ? 0 : 1);
