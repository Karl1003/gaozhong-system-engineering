// Q10 口径对齐候选 · 与正式 v2-split 判分器的只读 parity 核对
// 不修改正式源；直接 import prototype/v2-split/源码/应试/判分.mjs（一等源码）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const FORMAL_GRADER = path.resolve(HERE, '../../../prototype/v2-split/源码/应试/判分.mjs');
const MODEL = path.join(ROOT, 'data/exam-model-v1.json');
const OUT = path.join(ROOT, 'reports/v2-split-parity.json');

const fail = (msg) => { console.error('P209_V42_Q10_PARITY FAIL:', msg); process.exit(1); };
if (!fs.existsSync(FORMAL_GRADER)) fail('找不到正式判分器：' + FORMAL_GRADER);
if (!fs.existsSync(MODEL)) fail('找不到候选模型，请先 node scripts/build.mjs');

const { gradeOne, gradeAll } = await import(pathToFileURL(FORMAL_GRADER).href);
const model = JSON.parse(fs.readFileSync(MODEL, 'utf8'));

const pack = {
  id: model.exam.id,
  questions: model.questions.map((q) => ({
    id: 'GK2026-YW-' + String(q.question).padStart(2, '0'),
    n: q.question,
    scoringMode: q.answerKind === 'multi-exact' ? 'multi-exact' : q.answerKind === 'single-choice' ? 'single-exact' : 'self-eval',
    maxScore: q.score,
    answer: q.answerKind === 'multi-exact' ? (q.acceptedLetters || []).join('') : (q.answer || ''),
    knowledge: q.knowledge,
  })),
};

const answers = {};
for (const q of model.questions) {
  if (q.answerKind === 'single-choice') answers['GK2026-YW-' + String(q.question).padStart(2, '0')] = q.answer;
  if (q.answerKind === 'multi-exact') answers['GK2026-YW-' + String(q.question).padStart(2, '0')] = (q.acceptedLetters || []).join('');
}

const allCorrect = gradeAll(pack, answers);
const q10 = pack.questions.find((q) => q.n === 10);
const cases = [
  { raw: 'BEH', expect: { selected: 'BEH', correct: true, score: 3, verdict: 'correct' } },
  { raw: 'HBE', expect: { selected: 'BEH', correct: true, score: 3, verdict: 'correct' } },
  { raw: 'B E H', expect: { selected: 'BEH', correct: true, score: 3, verdict: 'correct' } },
  { raw: 'be h', expect: { selected: 'BEH', correct: true, score: 3, verdict: 'correct' } },
  { raw: 'BE', expect: { selected: 'BE', correct: false, score: 0, verdict: 'wrong' } },
  { raw: 'BEG', expect: { selected: 'BEG', correct: false, score: 0, verdict: 'wrong' } },
  { raw: 'BEHH', expect: { selected: 'BEH', correct: true, score: 3, verdict: 'correct' } },
  { raw: '', expect: { selected: '', correct: false, score: 0, verdict: 'blank' } },
];
const caseResults = cases.map((c) => {
  const r = gradeOne(q10, c.raw);
  const ok = r.selected === c.expect.selected && r.correct === c.expect.correct && r.score === c.expect.score && r.verdict === c.expect.verdict;
  return { raw: c.raw, ok, actual: { selected: r.selected, correct: r.correct, score: r.score, verdict: r.verdict }, expect: c.expect };
});

const totals = {
  objectiveCount: allCorrect.objectiveCount,
  objectiveMax: allCorrect.objectiveMax,
  subjectiveMax: allCorrect.subjectiveMax,
  autoScoreAllCorrect: allCorrect.autoScore,
  correctCount: allCorrect.correctCount,
};
const totalsOk = totals.objectiveCount === 10 && totals.objectiveMax === 30 && totals.subjectiveMax === 120 && totals.autoScoreAllCorrect === 30 && totals.correctCount === 10;
const casesOk = caseResults.every((c) => c.ok);
const q10ModelOk = model.questions[9].answerKind === 'multi-exact' && model.questions[9].scoringMode === 'multi-exact'
  && JSON.stringify(model.questions[9].acceptedLetters) === JSON.stringify(['B', 'E', 'H']) && model.exam.objectiveScore === 30 && model.exam.subjectiveScore === 120;

const report = {
  schema: 'p209/v42-q10-parity/v1',
  checkedAt: new Date().toISOString(),
  formalGrader: path.relative(ROOT, FORMAL_GRADER).replace(/\\/g, '/'),
  formalGraderSha256: (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(FORMAL_GRADER)).digest('hex'),
  model: { objectiveScore: model.exam.objectiveScore, subjectiveScore: model.exam.subjectiveScore, objectiveCount: model.exam.objectiveCount, subjectiveCount: model.exam.subjectiveCount },
  totals,
  totalsOk,
  q10ModelOk,
  casesOk,
  cases: caseResults,
  result: totalsOk && casesOk && q10ModelOk ? 'PASS' : 'FAIL',
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(report, null, 2) + '\n', 'utf8');

if (!report.result || report.result !== 'PASS') {
  console.error('P209_V42_Q10_PARITY FAIL', JSON.stringify({ totals, totalsOk, q10ModelOk, failedCases: caseResults.filter((c) => !c.ok) }, null, 2));
  process.exit(1);
}
console.log('P209_V42_Q10_PARITY PASS formal=v2-split/判分.mjs totals=' + JSON.stringify(totals) + ' q10Cases=' + caseResults.length + '/8');
