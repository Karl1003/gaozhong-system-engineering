// 合入验收单渲染（render-accept-sheet.mjs）——读 work-order + 各候选补丁，写 合入验收单-20261230.md（给 main 线照单合入）。
// 用法：node render-accept-sheet.mjs ；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const rd = (p) => fs.readFileSync(path.isAbsolute(p) ? p : path.join(root, p), 'utf8');
const wo = JSON.parse(rd(path.join(here, 'work-order-20261230.json')));
const R = (p) => path.relative(root, p).split(path.sep).join('/');

// 补丁编号 → 合入后必须重跑的生成器（来自各补丁 note）
const RERUN = {
  M12A: ['node 学业工作台/应用/scripts/build-data.mjs'],
  M12B: ['node 学业工作台/应用/scripts/build-subview.mjs', 'node 学业工作台/应用/scripts/build-textbook.mjs 学业工作台/应用'],
  M12C1: ['node 学业工作台/应用/scripts/build-assistant-admission.mjs', 'node 学业工作台/应用/scripts/build-recitation.mjs', 'node 学业工作台/应用/scripts/build-figures.mjs', 'node 学业工作台/应用/scripts/build-card-book.mjs', 'node 学业工作台/应用/scripts/build-face.mjs', 'node 学业工作台/应用/scripts/build-card-brief.mjs'],
  M12C2: ['node 学业工作台/应用/scripts/build-topics.mjs', 'node 学业工作台/应用/scripts/build-tri-bridge.mjs', 'node 学业工作台/应用/scripts/extract-sections.mjs'],
  M12D: ['（无；套在 A/B/C1/C2 之后）'],
  Q4: ['（Q4b 同批；Q4b 无需重跑生成器）'],
  Q4b: ['（无）'],
  Q5: ['（无）'],
  Q7: ['（无；复制静态 HTML）'],
};

// 收集所有补丁（工单 items + batch 目录）
const seen = new Map();
for (const it of wo.items) if (it.patchRef) seen.set(it.patchRef, it.source === 'M12' ? 'M12A' : it.source);
for (const d of ['batch1', 'batch2', 'batch3', 'batch4', 'batch5', 'batch6', 'batch7', 'batch8']) {
  for (const f of fs.readdirSync(path.join(here, d)).filter((x) => x.startsWith('candidate-patch'))) {
    const ref = R(path.join(here, d, f));
    if (!seen.has(ref)) seen.set(ref, JSON.parse(rd(ref)).id);
  }
}
const rows = [];
for (const [ref, src] of seen) {
  const p = JSON.parse(rd(ref));
  const files = new Set();
  for (const t of p.targets || []) { if (t.file) files.add(t.file); }
  for (const c of p.copy || []) { if (c.to) files.add(c.to); }
  for (const c of p.createFiles || []) { if (c.to) files.add(c.to); }
  rows.push({ src, id: p.id, ref, title: p.title || '', files: [...files], targets: (p.targets || []).length, copy: (p.copy || []).length, rollback: p.rollback || '', rerun: RERUN[src] || [] });
}
const ORDER = ['Q0b', 'Q0', 'Q1', 'Q7', 'Q2', 'M9', 'M10', 'M11', 'M13', 'M14', 'M8', 'M2', 'M3', 'M0', 'M4', 'M5', 'M12', 'M1', 'Q3', 'Q4', 'Q4b', 'Q5'];
const norm = (s) => (s === 'M12' ? ['M12A', 'M12B', 'M12C1', 'M12C2', 'M12D'] : [s]);
const ordered = [];
for (const o of ORDER) for (const n of norm(o)) { const r = rows.find((x) => x.src === n); if (r) ordered.push(r); }
for (const r of rows) if (!ordered.includes(r)) ordered.push(r);

const L = [];
L.push('# 合入验收单（2026-12-30 · 长跑/冲刺批次 · P-400 → main 线）\n');
L.push('- 给谁：main 线（`学业工作台/应用/` 与 `content/` 单写者）按本单合入；P-400 不直接改应用与内容');
L.push('- 机读：`work-order-20261230.json`、各 `candidate-patch-*.json`；校验：`validate-all-patches.mjs`（25 份补丁锚点唯一、按序套用全命中）');
L.push(`- 补丁总数：**${ordered.length}**（本单按合入顺序列出；每行附改动文件、重跑生成器、验收命令、回滚点）\n`);
L.push('## 合入顺序（批次 1 → 4）\n');
L.push('| # | 队列源 | 补丁 id | 改动文件 | 重跑生成器 | 回滚 |');
L.push('|---|---|---|---|---|---|');
ordered.forEach((r, i) => {
  const files = r.files.map((f) => '`' + f.replace('学业工作台/', '') + '`').join('<br>');
  const rr = r.rerun.length ? r.rerun.map((c) => '`' + c.replace('node 学业工作台/应用/scripts/', '').replace(' 学业工作台/应用', '') + '`').join('<br>') : '—';
  L.push(`| ${i + 1} | ${r.src} | ${r.id} | ${files} | ${rr} | ${String(r.rollback).replace(/\|/g, '/').slice(0, 60)} |`);
});
L.push('');
L.push('## 每份补丁的验收命令（逐条）\n');
for (const r of ordered) {
  const p = JSON.parse(rd(r.ref));
  L.push(`**${r.src}（${r.id}）** ${r.title}`);
  for (const c of p.acceptanceCommands || []) L.push('- `' + c + '`');
  L.push('');
}
L.push('## 合入后总检（全部补丁套完后）\n');
L.push('```');
for (const c of ['node 学业工作台/应用/scripts/check-generated.mjs', 'node 学业工作台/应用/scripts/check-connect.mjs', 'node 学业工作台/应用/scripts/check-refs.mjs', 'node 学业工作台/应用/scripts/check-architecture.mjs', 'node 学业工作台/应用/scripts/check-actions.mjs', 'node 学业工作台/应用/scripts/check-numbers.mjs', 'node 学业工作台/应用/scripts/check-render.mjs', 'node 学业工作台/应用/scripts/check-state.mjs', 'node 学业工作台/应用/scripts/validate-ontology.mjs 学业工作台/应用/contracts/ontology-map.json 学业工作台/应用/contracts/human-engineering-interface.json', 'node 学业工作台/盘点/项目体系/回执/P-400/deliverables/写窗工单-20261230/validate-all-patches.mjs']) L.push(c);
L.push('```');
L.push('');
L.push('## 顺序约束（硬）\n');
L.push('- M12：A → B → C1 → C2 → D（D 的断言依赖前四份；A/B/C1/C2 套完必须重跑对应生成器，否则 `check-generated` 会差 44 / 37 / 8 / 10 个）');
L.push('- Q4 与 Q4b 同批（Q4b 登记 `wb-dash-tools`，否则 `check-state` FAIL 1）');
L.push('- Q7（看板入口）在 Q4（减键）之前（同改 `src/modules/build.js`）');
L.push('- Q1 在 M14 之前（同改 `check-connect.mjs`）');
L.push('- 待受理未入单：Q6（周报信号位）、Q5 的 UI 卡（数据件 Q5 已在 batch4）');
fs.writeFileSync(path.join(here, '合入验收单-20261230.md'), L.join('\n') + '\n');
console.log(JSON.stringify({ ok: true, patches: ordered.length, wrote: '合入验收单-20261230.md' }));
