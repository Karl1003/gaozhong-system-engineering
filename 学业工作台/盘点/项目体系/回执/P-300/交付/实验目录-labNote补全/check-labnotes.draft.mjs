#!/usr/bin/env node
// 验收草案：实验目录 labNote 补全（21 条）
// 用法：node check-labnotes.draft.mjs
// 判据：候选补丁的 id 集合 == 当前缺 labNote 的 id 集合；每条文案合格；内存模拟合并后缺 0。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(here, '../../../../../../应用/zones/lab/experiments-data.js');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };

const sb = { window: {} };
vm.createContext(sb);
vm.runInContext(fs.readFileSync(DATA, 'utf8'), sb);
const CAT = sb.window.LAB_CATALOG;
const labs = CAT.labs;
const cand = JSON.parse(fs.readFileSync(path.join(here, 'candidate-patch-labnotes.json'), 'utf8'));

console.log('== 1 现状 ==');
ok(labs.length === 103, '目录 103 张卡', labs.length);
const missing = labs.filter((l) => !l.labNote);
ok(missing.length === 21, '当前缺 labNote 21 张', missing.length);
const bySub = missing.reduce((a, l) => (a[l.s] = (a[l.s] || 0) + 1, a), {});
ok(bySub.WL === 11 && bySub.HX === 7 && bySub.SW === 3, '缺卡分布 WL 11 / HX 7 / SW 3', JSON.stringify(bySub));

console.log('== 2 候选补丁 ==');
ok(Array.isArray(cand.entries) && cand.entries.length === 21, '候选条目 21 条', cand.entries && cand.entries.length);
const ids = cand.entries.map((e) => e.id);
ok(new Set(ids).size === ids.length, '候选 id 无重复');
const missIds = new Set(missing.map((l) => l.id));
ok(ids.every((id) => missIds.has(id)) && missIds.size === ids.length, '候选 id 集合 == 当前缺卡集合', ids.filter((id) => !missIds.has(id)).join(','));

function core(label) {
  if (label.includes(' · ')) return label.split(' · ')[1].trim();
  const m = label.match(/（(.+)）/);
  return m ? m[1] : label;
}
console.log('== 3 文案合格 ==');
let bad = [];
for (const e of cand.entries) {
  const card = labs.find((l) => l.id === e.id);
  if (!card) { bad.push(e.id + ':卡片不存在'); continue; }
  const n = e.labNote || '';
  if (n.length < 18 || n.length > 120) bad.push(e.id + ':长度' + n.length);
  if (!/实验室|分步演示|模型演示/.test(n)) bad.push(e.id + ':未指明入口');
  const c = core(card.visual.label);
  if (!n.includes(c)) bad.push(e.id + ':未含「' + c + '」');
  if (/[\r\n]/.test(n)) bad.push(e.id + ':含换行');
}
ok(bad.length === 0, '21 条：长度 18–120、指明入口、含对应卡片标签核心词', bad.slice(0, 5).join(' | '));

console.log('== 4 模拟合并 ==');
const merged = labs.map((l) => { const e = cand.entries.find((x) => x.id === l.id); return e ? Object.assign({}, l, { labNote: e.labNote }) : l; });
const left = merged.filter((l) => !l.labNote);
ok(left.length === 0, '合并后缺 labNote 0 张', left.map((l) => l.id).join(','));
ok(merged.length === 103, '合并后仍 103 张卡', merged.length);
ok(merged.every((l) => typeof l.labNote === 'string' && l.labNote.length >= 18), '合并后 103 张全部有 labNote');
const tail = merged.filter((l) => /[。]$/.test(l.labNote) === false && /。$/.test(l.labNote) === false);
ok(cand.entries.every((e) => /。$/.test(e.labNote)), '21 条文案均以句号收尾');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
