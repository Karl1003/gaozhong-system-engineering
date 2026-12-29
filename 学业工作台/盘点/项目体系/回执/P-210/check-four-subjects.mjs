import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../../..');
const md = fs.readFileSync(path.join(dir, '20261229-第二波四科学习节样板.md'), 'utf8');
const errors = [];
for (const s of ['YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2', 'P-211', 'P-213', 'P-215', 'P-216']) if (!md.includes(s)) errors.push(`样板缺 ${s}`);
const map = fs.readFileSync(path.join(root, '应用/data/map.js'), 'utf8');
for (const id of ['YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2']) if (!map.includes(`"${id}"`)) errors.push(`map.js 缺 ${id}`);
const q = JSON.parse(fs.readFileSync(path.join(root, 'content/learning/question-map.json'), 'utf8'));
const arr = q.entries || [];
const hx = arr.filter(x => x.secId === 'HX-1-2');
const sw = arr.filter(x => x.secId === 'SW-1-2');
if (hx.length !== 9 || hx.some(x => x.status !== 'needs-repair')) errors.push(`HX-1-2 期望 9 条全待修，实得 ${hx.length}`);
if (sw.length !== 5 || sw.some(x => x.status !== 'needs-repair')) errors.push(`SW-1-2 期望 5 条全待修，实得 ${sw.length}`);
if (arr.some(x => x.subject === 'YW' || x.subject === 'YY')) errors.push('语文/英语存在 question-map 条目，需改样板');
const sl = JSON.parse(fs.readFileSync(path.join(root, 'content/learning/section-labs.json'), 'utf8'));
for (const id of ['HX-LAB-1.2', 'HX-LAB-1.3', 'SW-01']) if (!sl.links.some(x => x.labId === id)) errors.push(`section-labs 缺 ${id}`);
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS 四科学习节只读样板：map 四节存在；HX-1-2=9 全待修、SW-1-2=5 全待修；语英 0 条如实；实验挂接有据`);