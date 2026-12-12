/* M5D1-P2：只更新抽样带来的债务变化，不重算与本次无关的质量标记。 */
import fs from 'node:fs';
import path from 'node:path';

const p = path.resolve(import.meta.dirname, '../../应用/contracts/content-debt-index.json');
const idx = JSON.parse(fs.readFileSync(p, 'utf8'));
const deltas = {
  'HX-B01': { theme: 5, main: 2, noProv: 7 },
  'SW-B01': { theme: 5, main: 2, noProv: 7 },
  'SX-B01': { theme: 5, main: 3, noProv: 8 },
  'WL-B01': { theme: 5, main: 3, noProv: 8 }
};
const subjectDeltas = {
  '化学': { theme: 5, main: 2, noProv: 7 },
  '生物': { theme: 5, main: 2, noProv: 7 },
  '数学': { theme: 5, main: 3, noProv: 8 },
  '物理': { theme: 5, main: 3, noProv: 8 }
};
function apply(row, d) {
  row.themeWithProv = (row.themeWithProv || 0) + d.theme;
  row.themeNoProv = (row.themeNoProv || 0) - d.theme;
  row.mainRealNoProv = (row.mainRealNoProv || 0) - d.main;
  row.noProv = (row.noProv || 0) - d.noProv;
}
for (const [id, d] of Object.entries(deltas)) {
  if (!idx.byBoard[id]) throw new Error('missing byBoard ' + id);
  apply(idx.byBoard[id], d);
}
for (const [s, d] of Object.entries(subjectDeltas)) {
  if (!idx.bySubject[s]) throw new Error('missing bySubject ' + s);
  apply(idx.bySubject[s], d);
}
idx.totals.noProv -= 30;
idx.totals.themeWithProv += 20;
idx.totals.themeNoProv -= 20;
idx.totals.mainRealNoProv -= 10;
idx.totals.subjectivePendingStatus = 28;
idx.generated = new Date().toISOString();
idx.p2 = {
  rev: 'm5d1-p2-sample-20261207',
  note: '20 张主题卡 + 10 张主干概念卡补 fuzzy 教材定位溯源；28 道主观题只标 pending-source，不生成答案。',
  themeIds: ['HX-C-0740','HX-C-0746','HX-C-0747','HX-C-0749','HX-C-0748','SW-C-0888','SW-C-0890','SW-C-0891','SW-C-0894','SW-C-0896','SX-C-1182','SX-C-1185','SX-C-1187','SX-C-1194','SX-C-1200','WL-C-1119','WL-C-1121','WL-C-1125','WL-C-1127','WL-C-1128'],
  mainIds: ['HX-C-0750','HX-C-0752','SW-C-0895','SW-C-0897','SX-C-1181','SX-C-1183','SX-C-1203','WL-C-1115','WL-C-1131','WL-C-1142']
};
fs.writeFileSync(p, JSON.stringify(idx, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ noProv: idx.totals.noProv, themeWithProv: idx.totals.themeWithProv, themeNoProv: idx.totals.themeNoProv, mainRealNoProv: idx.totals.mainRealNoProv }, null, 2));
