import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(here, '../..');
const p205 = path.join(root, '回执/P-205');
const p209 = path.join(root, '回执/P-209');
const v11 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.v1.1.json'), 'utf8'));
const nine = JSON.parse(fs.readFileSync(path.join(p209, '六科九面样板数据-v0.1.json'), 'utf8'));

const units = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const perSection = {
  'YW-1-1': { total: 4, '可用': 1, '待修': 0, '待接': 0, '无配套': 3 },
  'YY-0-2': { total: 4, '可用': 0, '待修': 0, '待接': 0, '无配套': 4 },
  'SX-4-4': { total: 5, '可用': 2, '待修': 2, '待接': 1, '无配套': 0 },
  'WL-3-4': { total: 10, '可用': 3, '待修': 4, '待接': 0, '无配套': 3 },
  'HX-1-2': { total: 16, '可用': 9, '待修': 6, '待接': 0, '无配套': 1 },
  'SW-1-2': { total: 13, '可用': 6, '待修': 5, '待接': 0, '无配套': 2 }
};
const allLinks = v11.links.filter(r => units.includes(r.unitId));
const count = (arr, fn) => arr.filter(fn).length;
const summary = {
  total: allLinks.length,
  available: count(allLinks, r => r.status === '可用'),
  repair: count(allLinks, r => r.status === '待修'),
  waiting: count(allLinks, r => r.status === '待接'),
  none: count(allLinks, r => r.status === '无配套')
};
const errors = [];
if (summary.total !== 52) errors.push(`六节 links 总数 ${summary.total} ≠ 52`);
if (summary.available !== 21) errors.push(`可用 ${summary.available} ≠ 21`);
if (summary.repair !== 17) errors.push(`待修 ${summary.repair} ≠ 17`);
if (summary.waiting !== 1) errors.push(`待接 ${summary.waiting} ≠ 1`);
if (summary.none !== 13) errors.push(`无配套 ${summary.none} ≠ 13`);
if (nine.summary.filledFaces !== 52 || nine.summary.gapFaces !== 2) errors.push('九面摘要不是 52/2');
for (const u of units) {
  const rows = allLinks.filter(r => r.unitId === u);
  const exp = perSection[u];
  const got = { total: rows.length, '可用': count(rows, r => r.status === '可用'), '待修': count(rows, r => r.status === '待修'), '待接': count(rows, r => r.status === '待接'), '无配套': count(rows, r => r.status === '无配套') };
  for (const k of ['total', '可用', '待修', '待接', '无配套']) if (got[k] !== exp[k]) errors.push(`${u} ${k} 期望 ${exp[k]}，实得 ${got[k]}`);
  if (!nine.summary.bySection?.[u]) errors.push(`九面缺节 ${u}`);
}
if (errors.length) { console.error('FAIL:', errors.join(' ; ')); process.exit(1); }
console.log(`check-p210-reconcile: PASS 六节 links=${summary.total}（可用${summary.available}/待修${summary.repair}/待接${summary.waiting}/无配套${summary.none}），九面=${nine.summary.filledFaces + nine.summary.gapFaces}（有据${nine.summary.filledFaces}/缺口${nine.summary.gapFaces}）`);
