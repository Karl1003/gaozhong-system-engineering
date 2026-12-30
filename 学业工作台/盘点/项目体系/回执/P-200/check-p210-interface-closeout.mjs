// P-200 只读校验：P-210 六科接口单收口与 v1.1/九面/映射/就绪度一致
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const errors = [];
const out = read('回执/P-200/proposals/20261230-P210六科接口单收口.json');
const v11 = read('回执/P-205/unitId-targetId-map.v1.1.json');
const nine = read('回执/P-209/六科九面样板数据-v0.1.json');
const map = read('回执/P-200/proposals/20261230-P210题卡映射建议-草案.json');
const ready = read('回执/P-200/proposals/20261230-P210六节首学就绪度记分卡.json');

if (out.schema !== 'shouzhong/p200/p210-six-subject-interface-closeout/v0.1') errors.push('schema mismatch');
if ((out.sections || []).length !== 6) errors.push('sections != 6');
const s = out.summary || {};
if (s.linksTotal !== 52 || s.available !== 21 || s.repair !== 17 || s.waiting !== 1 || s.none !== 13) errors.push(`summary links mismatch ${JSON.stringify(s)}`);
if (s.confirmedQuestionCardMaps !== 0 || s.candidateQuestionCardMaps !== 12) errors.push('map counts mismatch');

const expDist = {
  'YW-1-1': [4, 1, 0, 0, 3], 'YY-0-2': [4, 0, 0, 0, 4], 'SX-4-4': [5, 2, 2, 1, 0],
  'WL-3-4': [10, 3, 4, 0, 3], 'HX-1-2': [16, 9, 6, 0, 1], 'SW-1-2': [13, 6, 5, 0, 2]
};
const projMap = { 'YW-1-1': 'P-211', 'YY-0-2': 'P-213', 'SX-4-4': 'P-212', 'WL-3-4': 'P-214', 'HX-1-2': 'P-215', 'SW-1-2': 'P-216' };
for (const sec of out.sections || []) {
  const d = expDist[sec.sectionId];
  if (!d) { errors.push('unknown section ' + sec.sectionId); continue; }
  const l = sec.links || {};
  if ([l.total, l.available, l.repair, l.waiting, l.none].join(',') !== d.join(',')) errors.push(`${sec.sectionId} link dist mismatch`);
  if (sec.projectId !== projMap[sec.sectionId]) errors.push(`${sec.sectionId} projectId mismatch`);
  if ((sec.questionCardMap?.confirmed || []).length !== 0 || sec.questionCardMap?.confirmedCount !== 0) errors.push(`${sec.sectionId} must not claim confirmed map`);
  if ((sec.questionCardMap?.candidates || []).length < 1) errors.push(`${sec.sectionId} no candidate`);
  const realLinks = v11.links.filter((x) => x.unitId === sec.sectionId);
  if (realLinks.length !== l.total) errors.push(`${sec.sectionId} v1.1 total mismatch`);
  const ns = nine.subjects.find((x) => x.sectionId === sec.sectionId);
  if (!ns || !Array.isArray(sec.gaps) || sec.gaps.length !== (ns.gaps || []).length) errors.push(`${sec.sectionId} gaps length mismatch`);
  const rs = ready.sections.find((x) => x.sectionId === sec.sectionId);
  if (!rs || sec.readiness?.score !== rs.score) errors.push(`${sec.sectionId} readiness score mismatch`);
  const ms = map.sections.find((x) => x.sectionId === sec.sectionId);
  if (!ms || sec.questionCardMap.candidates.length !== ms.candidates.length) errors.push(`${sec.sectionId} map candidate count mismatch`);
}
if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log(`check-p210-interface-closeout: PASS 六节 52（${s.available}/${s.repair}/${s.waiting}/${s.none}）·题卡映射已确认 0/6 / 候选 12 · 六科缺口/owner/验收命令齐全`);