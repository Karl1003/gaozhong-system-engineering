import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../../..');
const p = path.join(dir, '数学学习节样板-SX-4-4.md');
const errors = [];
const md = fs.readFileSync(p, 'utf8');
for (const s of ['SX-4-4', '4.4 对数函数', '内容核对表', '可用深链目标表', '运行路径', '缺口清单', 'P-212-E01']) {
  if (!md.includes(s)) errors.push(`样板缺项: ${s}`);
}
const q = JSON.parse(fs.readFileSync(path.join(root, 'content/learning/question-map.json'), 'utf8'));
const arr = q.entries || q.items || [];
const sx = arr.filter(x => x.secId === 'SX-4-4');
const active = sx.filter(x => x.status === 'active').length;
const repair = sx.filter(x => x.status === 'needs-repair').length;
if (sx.length !== 38) errors.push(`SX-4-4 题目数期望 38，实得 ${sx.length}`);
if (active !== 29) errors.push(`active 期望 29，实得 ${active}`);
if (repair !== 9) errors.push(`needs-repair 期望 9，实得 ${repair}`);
const fig = fs.readFileSync(path.join(root, '应用/data/figures.js'), 'utf8');
if (!fig.includes('sx-log') || !fig.includes('SX-4-4')) errors.push('figures 缺 sx-log 或 SX-4-4');
const cw = fs.readFileSync(path.join(root, 'content/indexes/model-tool-crosswalk.v1.json'), 'utf8');
if (!cw.includes('VIS-SX-105')) errors.push('crosswalk 缺 VIS-SX-105');
const ti = fs.readFileSync(path.join(root, 'content/indexes/tool-index.json'), 'utf8');
for (const id of ['graph', 'formula', 'solve']) if (!ti.includes(`"${id}"`)) errors.push(`tool-index 缺 ${id}`);
for (const owner of ['P-402', 'P-401', 'P-303', 'P-315', 'P-208', 'P-203']) if (!md.includes(owner)) errors.push(`缺口未归还 ${owner}`);
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS 数学学习节样板 SX-4-4：38 题（active ${active}/待修 ${repair}），深链存在，缺口有归属`);