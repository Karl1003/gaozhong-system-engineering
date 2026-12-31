import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAll, gradeOne } from '../../prototype/v2-split/源码/应试/判分.mjs';
import { createExamStore } from '../../prototype/v2-split/源码/应试/存储.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const PACK_FILE = path.join(HERE, 'data/physics-exam-pack.json');
const REPORT_FILE = path.join(HERE, 'build-report.json');
const JUDGMENT_FILE = path.join(P209, '隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const MODELS_FILE = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');

const assertions = [];
function check(name, condition, detail) {
  assertions.push({ name, ok: Boolean(condition), detail: detail == null ? '' : String(detail) });
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key)
  };
}

const packBuffer = fs.readFileSync(PACK_FILE);
const pack = JSON.parse(packBuffer.toString('utf8'));
const report = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf8'));
const judgment = JSON.parse(fs.readFileSync(JUDGMENT_FILE, 'utf8'));
const models = JSON.parse(fs.readFileSync(MODELS_FILE, 'utf8'));
const questions = pack.questions || [];
const byN = new Map(questions.map((item) => [item.n, item]));

check('pack-schema', pack.schema === 'p209-physics-exam-pack/v1', pack.schema);
check('pack-counts', pack.questionCount === 15 && pack.objectiveCount === 10 && pack.subjectiveCount === 5, `${pack.questionCount}/${pack.objectiveCount}/${pack.subjectiveCount}`);
check('pack-scores', pack.totalScore === 100 && pack.objectiveScore === 40 && pack.subjectiveScore === 60, `${pack.totalScore}=${pack.objectiveScore}+${pack.subjectiveScore}`);
check('time-75min', pack.timeLimitSeconds === 4500, pack.timeLimitSeconds);
check('question-sequence', questions.length === 15 && questions.every((item, index) => item.n === index + 1 && item.id === 'GK2026-WL-' + String(index + 1).padStart(2, '0')), questions.map((item) => item.id).join(','));
check('modes', [1, 2, 3, 4, 5, 6, 7].every((n) => byN.get(n).scoringMode === 'single-exact') && [8, 9, 10].every((n) => byN.get(n).scoringMode === 'multi-partial-v1') && [11, 12, 13, 14, 15].every((n) => byN.get(n).scoringMode === 'self-eval'), 'single/multi/self-eval');
check('objective-scores', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((n) => byN.get(n).maxScore === 4), '10x4');
check('subjective-scores', [11, 12, 13, 14, 15].map((n) => byN.get(n).maxScore).join(',') === '8,9,9,16,18', [11, 12, 13, 14, 15].map((n) => byN.get(n).maxScore).join(','));
const expectedAnswers = { 1: 'D', 2: 'C', 3: 'B', 4: 'C', 5: 'C', 6: 'B', 7: 'B', 8: 'AC', 9: 'BD', 10: 'AD' };
check('objective-answers', Object.entries(expectedAnswers).every(([n, ans]) => byN.get(Number(n)).answer === ans), JSON.stringify(expectedAnswers));
check('subjective-answers-nonempty', [11, 12, 13, 14, 15].every((n) => byN.get(n).answer.length > 20 && byN.get(n).hasAnswer && byN.get(n).hasSolution), '11-15');
check('figure-dependent-11', questions.filter((item) => item.figure && item.figure.dependent).length === 11, questions.filter((item) => item.figure && item.figure.dependent).map((item) => item.n).join(','));
check('figure-textless-4', [1, 2, 3, 6].every((n) => byN.get(n).figure && !byN.get(n).figure.dependent && byN.get(n).figure.items.length === 0), '1,2,3,6');
const figureItems = questions.flatMap((item) => (item.figure && item.figure.items) || []);
check('figure-images-12', figureItems.length === 12, figureItems.length);
check('figure-embedded-integrity', figureItems.every((item) => item.dataUri.startsWith('data:image/jpeg;base64,') && sha256(Buffer.from(item.dataUri.split(',')[1], 'base64')) === item.sha256 && item.bytes > 5000), 'sha256');
check('figure-notes-preserved', [4, 7, 11, 12, 13, 14, 15].every((n) => byN.get(n).figure.notes.length >= 1) && [5, 8, 9, 10].every((n) => byN.get(n).figure.notes.length === 0), 'notes');
check('figure-stem-cleaned', questions.every((item) => !/（见图[：:]/.test(item.stem)), 'no figure bracket in stem');
check('rubrics', questions.filter((item) => item.scoringMode === 'self-eval').every((item) => item.rubric.length >= 2) && questions.filter((item) => item.scoringMode !== 'self-eval').every((item) => item.rubric.length === 0) && questions.reduce((sum, item) => sum + item.rubric.length, 0) === 17, '17');
check('report-hash', report.ok && report.packSha256 === sha256(packBuffer) && report.packBytes === packBuffer.length, report.packSha256);

const judgmentIds = new Set(judgment.questionCards.map((card) => card.id));
const modelWl = models.modelCards.filter((card) => card.subjectCode === 'WL');
check('judgment-15', judgment.questionCards.length === 15 && questions.every((item) => judgmentIds.has(item.id)), judgment.questionCards.length);
check('judgment-type-4', judgment.typeCards.length === 4 && judgment.questionCards.every((card) => judgment.typeCards.some((type) => type.id === card.typeCardId)), judgment.typeCards.length);
check('judgment-composite-7', judgment.compositeCards.length === 7 && judgment.compositeCards.every((card) => card.questionIds.every((id) => judgmentIds.has(id))), judgment.compositeCards.length);
check('models-15', modelWl.length === 15 && questions.every((item) => modelWl.some((card) => card.questionIds.includes(item.id))), modelWl.length);

const fullAnswers = Object.fromEntries(questions.map((item) => [item.id, item.scoringMode === 'self-eval' ? '已作答' : item.answer]));
const full = gradeAll(pack, fullAnswers);
check('grade-full-objective-40', full.autoScore === 40 && full.objectiveMax === 40 && full.correctCount === 10 && full.reviewIds.length === 0 && full.subjectiveMax === 60, JSON.stringify({ score: full.autoScore, correct: full.correctCount, subjectiveMax: full.subjectiveMax }));
const partialAnswers = {
  'GK2026-WL-01': 'A',
  'GK2026-WL-02': 'C',
  'GK2026-WL-03': 'B',
  'GK2026-WL-04': 'C',
  'GK2026-WL-05': 'C',
  'GK2026-WL-06': 'B',
  'GK2026-WL-07': 'B',
  'GK2026-WL-08': 'A',
  'GK2026-WL-09': 'AB',
  'GK2026-WL-10': 'AD'
};
const partial = gradeAll(pack, partialAnswers);
const r8 = partial.items.find((item) => item.id === 'GK2026-WL-08');
const r9 = partial.items.find((item) => item.id === 'GK2026-WL-09');
check('grade-multi-partial', r8.partial === true && r8.score === 2 && r9.verdict === 'wrong' && r9.score === 0, JSON.stringify({ q8: r8.score, q9: r9.score }));
check('grade-partial-total', partial.autoScore === 30 && partial.reviewIds.length === 3, JSON.stringify({ score: partial.autoScore, review: partial.reviewIds }));
check('grade-self-eval-no-auto', gradeOne(byN.get(11), 'x').auto === false && gradeOne(byN.get(15), '').auto === false && gradeAll(pack, {}).reviewIds.length === 10, 'self-eval');
const storage = memoryStorage();
const store = createExamStore(storage, 'p209-v23-physics-probe');
const saved = store.save({ version: 1, answers: { 'GK2026-WL-01': 'D' }, submitted: true, selfEval: {}, review: { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds: ['GK2026-WL-08'], answers: {} }, timer: { startedAt: 123, autoSubmitted: false } });
const loaded = store.load();
check('storage-roundtrip', saved.submitted === true && loaded.answers['GK2026-WL-01'] === 'D' && loaded.review.wrongIds[0] === 'GK2026-WL-08' && store.clear().submitted === false, store.key);

const failed = assertions.filter((item) => !item.ok);
const result = { schema: 'p209-physics-v23-verify/v1', ok: failed.length === 0, total: assertions.length, passed: assertions.length - failed.length, failed: failed.map((item) => item.name), assertions };
const out = path.join(HERE, 'verify-report.json');
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
if (failed.length) {
  console.error('PHYSICS_EXAM_VERIFY_FAIL ' + (assertions.length - failed.length) + '/' + assertions.length + ' failed=' + failed.map((item) => item.name).join(','));
  process.exit(1);
}
console.log('PHYSICS_EXAM_VERIFY_PASS ' + assertions.length + '/' + assertions.length);
