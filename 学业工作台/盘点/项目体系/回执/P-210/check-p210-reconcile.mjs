import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const p205 = path.join(root, '回执/P-205');
const p209 = path.join(root, '回执/P-209');
const v1 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.json'), 'utf8'));
const v11 = JSON.parse(fs.readFileSync(path.join(p205, '四科新节-unitId-targetId-map.v1.1-draft.json'), 'utf8'));
const nine = JSON.parse(fs.readFileSync(path.join(p209, '六科九面样板数据-v0.1.json'), 'utf8'));

const units = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const allLinks = [...v1.links, ...v11.links].filter(r => units.includes(r.unitId));
const count = (arr, fn) => arr.filter(fn).length;
const summary = {
  total: allLinks.length,
  available: count(allLinks, r => r.status === '可用'),
  repair: count(allLinks, r => r.status === '待修'),
  waiting: count(allLinks, r => r.status === '待接'),
  none: count(allLinks, r => r.status === '无配套')
};
const errors = [];
if (summary.total !== 50) errors.push(`六节 links 总数 ${summary.total} ≠ 50`);
if (summary.available !== 19) errors.push(`可用 ${summary.available} ≠ 19`);
if (summary.repair !== 17) errors.push(`待修 ${summary.repair} ≠ 17`);
if (summary.waiting !== 1) errors.push(`待接 ${summary.waiting} ≠ 1`);
if (summary.none !== 13) errors.push(`无配套 ${summary.none} ≠ 13`);
if (nine.summary.filledFaces !== 52 || nine.summary.gapFaces !== 2) errors.push('九面摘要不是 52/2');
for (const u of units) {
  if (!nine.summary.bySection?.[u]) errors.push(`九面缺节 ${u}`);
  if (!allLinks.some(r => r.unitId === u)) errors.push(`P-205 缺节 ${u}`);
}
if (errors.length) { console.error('FAIL:', errors.join(' ; ')); process.exit(1); }
console.log(`check-p210-reconcile: PASS 六节 links=${summary.total}（可用${summary.available}/待修${summary.repair}/待接${summary.waiting}/无配套${summary.none}），九面=${nine.summary.filledFaces + nine.summary.gapFaces}（有据${nine.summary.filledFaces}/缺口${nine.summary.gapFaces}）`);