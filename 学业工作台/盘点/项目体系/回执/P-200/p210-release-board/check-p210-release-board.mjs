import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const J = path.join(__dirname, '20261230-P210六科首学放行板.json');
const M = path.join(__dirname, '20261230-P210六科首学放行板.md');
let total = 0;
let pass = 0;
const failures = [];
const check = (ok, name) => {
  total += 1;
  if (ok) pass += 1;
  else failures.push(name);
};
const j = JSON.parse(fs.readFileSync(J, 'utf8'));
const md = fs.readFileSync(M, 'utf8');
check(j.schema === 'shouzhong/p200-p210-six-subject-release-board/v1', 'schema');
check(j.status === 'readonly-summary', 'readonly');
check(j.rows.length === 6, 'rows=6');
check(JSON.stringify(j.rows.map((r) => r.projectId)) === JSON.stringify(['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']) || JSON.stringify(j.rows.map((r) => r.projectId).sort()) === JSON.stringify(['P-211', 'P-212', 'P-213', 'P-214', 'P-215', 'P-216']), 'projects six');
check(j.global.subjects === 6, 'subjects=6');
check(j.global.landingAccepted === 0, 'landingAccepted=0');
check(j.global.releaseReady === 0, 'releaseReady=0');
check(j.global.needsRepairTotal === 30, 'needsRepair=30');
check(j.global.activeObjectiveTotal === 0, 'activeObjective=0');
check(j.global.activeNonObjectiveTotal === 29, 'activeNonObjective=29');
check(j.global.repairAssistLocatedTotal === 30 && j.global.repairAssistCountTotal === 30, 'assist 30/30');
check(j.global.repairAssistMissingLocatorTotal === 23, 'missingLocator=23');
check(j.global.questionCardProposedRecords === 6 && j.global.questionCardExamIds === 12, 'question card 6/12');
check(j.global.todayChainRehearsal === 'PASS', 'rehearsal PASS');
check(j.global.fiveSubjectAdoption === 'PENDING', 'adoption PENDING');
for (const r of j.rows) {
  check(r.releaseVerdict === 'NOT_READY', `${r.projectId} NOT_READY`);
  check(r.landing.verdict !== 'ACCEPTED', `${r.projectId} landing not accepted`);
  check(r.activeObjective === 0, `${r.projectId} activeObjective 0`);
  check(r.needsRepairAssist.located === r.needsRepairAssist.count, `${r.projectId} assist all located`);
  check(Array.isArray(r.blockers) && r.blockers.length >= 4, `${r.projectId} blockers`);
  check(md.includes(`## ${r.projectId} ${r.subjectName}`), `${r.projectId} md section`);
  check(md.includes(`| ${r.projectId} ${r.subjectName} | ${r.sectionId} |`), `${r.projectId} md row`);
}
for (const [k, v] of Object.entries(j.sources)) check(fs.existsSync(path.join(ROOT, '学业工作台/盘点/项目体系', v.path)), `source exists ${k}`);
console.log(`check-p210-release-board: ${failures.length ? 'FAIL' : 'PASS'} ${pass}/${total}`);
if (failures.length) {
  console.log(failures.slice(0, 20).join('\n'));
  process.exit(1);
}
