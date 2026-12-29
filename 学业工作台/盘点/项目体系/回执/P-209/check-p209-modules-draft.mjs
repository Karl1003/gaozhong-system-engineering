import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, 'exam-modules-contract.draft.json');
const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
const mods = doc.modules || [];
const problems = [];

const required = ['id', 'kind', 'name', 'role', 'source', 'style', 'data', 'acceptance', 'owner', 'layer', 'slot', 'entry', 'failState', 'retire', 'version'];
const seen = new Set();
for (const m of mods) {
  for (const k of required) if (!(k in m) || m[k] === '' || (Array.isArray(m[k]) && m[k].length === 0)) problems.push(`${m.id || '?'} 缺 ${k}`);
  if (seen.has(m.id)) problems.push(`重复 id: ${m.id}`);
  seen.add(m.id);
  if (!m.source.startsWith('应用/src/exam/')) problems.push(`${m.id} source 未落在 应用/src/exam/`);
  if (!/摘除|移除/.test(m.retire)) problems.push(`${m.id} retire 未写可摘除/移除`);
  if (m.entry !== '#exam' && m.id !== 'exam.entry') problems.push(`${m.id} entry 应统一为 #exam`);
}
const expected = ['exam.shell', 'exam.hero', 'exam.map', 'exam.paper', 'exam.card', 'exam.diagnose', 'exam.hero.countdown', 'exam.hero.next', 'exam.map.subject', 'exam.map.tree', 'exam.card.nine', 'exam.entry'];
for (const id of expected) if (!seen.has(id)) problems.push(`缺首期模块: ${id}`);
if (mods.length !== expected.length) problems.push(`首期模块数 ${mods.length} ≠ ${expected.length}`);
if (!/不新增一级导航/.test(doc.navRule || '')) problems.push('缺 navRule 不新增一级导航');
if (doc.entry !== '#exam') problems.push('总 entry 应为 #exam');
if (problems.length) { console.error('FAIL:', problems.join(' ; ')); process.exit(1); }
console.log(`check-p209-modules-draft: PASS（模块 ${mods.length} 个，首期竖切 12 文件契约完整）`);