import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../../..');
const md = fs.readFileSync(path.join(dir, '物理学习节样板-WL-3-4.md'), 'utf8');
const errors = [];
for (const s of ['WL-3-4', '4 力的合成和分解', '内容核对表', '可用深链目标表', '运行路径', '缺口清单', 'P-214-E01', 'WL-06']) {
  if (!md.includes(s)) errors.push(`样板缺项: ${s}`);
}
const q = JSON.parse(fs.readFileSync(path.join(root, 'content/learning/question-map.json'), 'utf8'));
const arr = q.entries || q.items || [];
const wl = arr.filter(x => x.secId === 'WL-3-4');
if (wl.length !== 7) errors.push(`WL-3-4 题目数期望 7，实得 ${wl.length}`);
if (wl.some(x => x.status !== 'needs-repair')) errors.push('WL-3-4 应全部 needs-repair');
const sl = JSON.parse(fs.readFileSync(path.join(root, 'content/learning/section-labs.json'), 'utf8'));
if (!sl.links.some(x => x.secId === 'WL-3-4' && x.labId === 'WL-06')) errors.push('section-labs 缺 WL-3-4→WL-06');
const labs = fs.readFileSync(path.join(root, '应用/data/labs.js'), 'utf8');
if (!labs.includes('WL-06')) errors.push('labs.js 缺 WL-06');
for (const owner of ['P-402', 'P-401', 'P-205', 'P-301', 'P-302', 'P-303', 'P-312']) if (!md.includes(owner)) errors.push(`缺口未归还 ${owner}`);
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log('PASS 物理学习节样板 WL-3-4：7 题全待修，WL-06 存在，缺口有归属');