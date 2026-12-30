import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const errors = [];
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const p205 = json('回执/P-205/unitId-targetId-map.v1.1.json');
const nine = json('回执/P-209/六科九面样板数据-v0.1.json');
const units = ['YW-1-1', 'YY-0-2', 'SX-4-4', 'WL-3-4', 'HX-1-2', 'SW-1-2'];
const expected = {
  'YW-1-1': { total: 4, 可用: 1, 待修: 0, 待接: 0, 无配套: 3, filled: 9, gap: 0 },
  'YY-0-2': { total: 4, 可用: 0, 待修: 0, 待接: 0, 无配套: 4, filled: 9, gap: 0 },
  'SX-4-4': { total: 5, 可用: 2, 待修: 2, 待接: 1, 无配套: 0, filled: 9, gap: 0 },
  'WL-3-4': { total: 10, 可用: 3, 待修: 4, 待接: 0, 无配套: 3, filled: 7, gap: 2 },
  'HX-1-2': { total: 16, 可用: 9, 待修: 6, 待接: 0, 无配套: 1, filled: 9, gap: 0 },
  'SW-1-2': { total: 13, 可用: 6, 待修: 5, 待接: 0, 无配套: 2, filled: 9, gap: 0 }
};
const all = { total: 0, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
for (const u of units) {
  const rows = p205.links.filter((x) => x.unitId === u);
  const got = { total: rows.length, 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of rows) got[r.status]++;
  const n = nine.summary?.bySection?.[u] || {};
  const e = expected[u];
  for (const k of ['total', '可用', '待修', '待接', '无配套']) {
    if (got[k] !== e[k]) errors.push(`${u} ${k}=${got[k]} expected ${e[k]}`);
    all[k] += got[k];
  }
  if (n.filled !== e.filled || n.gap !== e.gap) errors.push(`${u} 九面 filled/gap=${n.filled}/${n.gap} expected ${e.filled}/${e.gap}`);
}
if (all.total !== 52 || all.可用 !== 21 || all.待修 !== 17 || all.待接 !== 1 || all.无配套 !== 13) errors.push(`六节合计 ${JSON.stringify(all)}`);
if (p205.links.length !== 64) errors.push(`正式 v1.1 全表 ${p205.links.length} ≠ 64`);
if (nine.summary.filledFaces !== 52 || nine.summary.gapFaces !== 2) errors.push(`九面总摘要 ${nine.summary.filledFaces}/${nine.summary.gapFaces} ≠ 52/2`);

const subjects = ['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216'];
const subjReceipts = [];
for (const id of subjects) {
  const s = json(`状态/${id}.json`);
  if (s.status !== '进行中') errors.push(`${id} status=${s.status}`);
  if (!s.lastReceipt || !fs.existsSync(path.join(root, s.lastReceipt))) errors.push(`${id} lastReceipt 缺失: ${s.lastReceipt}`);
  else subjReceipts.push(`${id}:${s.lastReceipt}`);
}
const eTable = read('回执/P-200/20261230-P200-E01-E05现状表.md');
for (const e of ['E01', 'E02', 'E03', 'E04', 'E05']) if (!eTable.includes(`| ${e} `)) errors.push(`现状表缺 ${e}`);
if (!eTable.includes('52：21/17/1/13') && !eTable.includes('52（可用 21/待修 17/待接 1/无配套 13）')) errors.push('现状表缺 v1.1 六节基线');

const draft = json('回执/P-200/proposals/20261230-P206回填29条修复数据-草案.json');
const dcount = draft.counts || {};
if ((dcount.total ?? draft.items?.length) !== 29) errors.push('P-206 回填草案总数 ≠ 29');
if (!fs.existsSync(path.join(root, '回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md'))) errors.push('缺 P-210 只读对账草案');

for (const rel of [
  '回执/P-200/skills/sz-portfolio-readonly-audit/SKILL.md',
  '回执/P-200/skills/sz-portfolio-readonly-audit/WORKFLOW.md',
  '回执/P-200/proposals/20261230-P204第六棒只读验收清单-消费P201契约v0.3.md',
  '回执/P-200/proposals/20261230-P206回填29条干跑预览.md',
  '回执/P-200/retell-drafts/_模板-复述留痕.md'
]) if (!fs.existsSync(path.join(root, rel))) errors.push(`缺 ${rel}`);
const retell = fs.existsSync(path.join(root, '回执/P-200/retell-drafts')) ? fs.readdirSync(path.join(root, '回执/P-200/retell-drafts')).filter((f) => f.endsWith('.md') && !f.startsWith('_')) : [];
if (retell.length < 2) errors.push(`复述样例不足 2 份（${retell.length}）`);
const dry = json('回执/P-200/proposals/20261230-P206回填29条干跑快照.json');
if (!dry.allValid || dry.counts?.total !== 29 || dry.counts?.validationFail !== 0) errors.push('P-206 干跑快照未通过或不是 29 条');

if (errors.length) { console.error('FAIL:', errors.join(' ; ')); process.exit(1); }
console.log(`check-p200-portfolio: PASS 六节52（21/17/1/13）·九面52/2·六科样板6/6·E01—E05五行·P-206草案29条`);
console.log(`六科回执: ${subjReceipts.join(' | ')}`);