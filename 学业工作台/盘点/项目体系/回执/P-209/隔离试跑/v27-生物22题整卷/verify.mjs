import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gradeAll, gradeOne } from '../../prototype/v2-split/源码/应试/判分.mjs';
import { createExamStore } from '../../prototype/v2-split/源码/应试/存储.mjs';

const require = createRequire(import.meta.url);
const temml = require('../../prototype/v2-split/vendor/temml.cjs');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const PACK_FILE = path.join(HERE, 'data/biology-exam-pack.json');
const REPORT_FILE = path.join(HERE, 'build-report.json');
const JUDGMENT_FILE = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const MODELS_FILE = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const PDF_FILE = path.join(HERE, 'source/gk2026-hb-SW.pdf');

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
const pdfDigest = sha256(fs.readFileSync(PDF_FILE));

check('pack-schema', pack.schema === 'p209-biology-exam-pack/v1', pack.schema);
check('pack-counts', pack.questionCount === 22 && pack.objectiveCount === 18 && pack.subjectiveCount === 4, `${pack.questionCount}/${pack.objectiveCount}/${pack.subjectiveCount}`);
check('pack-scores', pack.totalScore === 100 && pack.objectiveScore === 36 && pack.subjectiveScore === 64, `${pack.totalScore}=${pack.objectiveScore}+${pack.subjectiveScore}`);
check('time-75min', pack.timeLimitSeconds === 4500, pack.timeLimitSeconds);
check('question-sequence', questions.length === 22 && questions.every((item, index) => item.n === index + 1 && item.id === 'GK2026-SW-' + String(index + 1).padStart(2, '0')), questions.map((item) => item.id).join(','));
check('modes', Array.from({ length: 18 }, (_, i) => i + 1).every((n) => byN.get(n).scoringMode === 'single-exact') && [19, 20, 21, 22].every((n) => byN.get(n).scoringMode === 'self-eval'), '18 single + 4 self-eval');
check('objective-scores', Array.from({ length: 18 }, (_, i) => i + 1).every((n) => byN.get(n).maxScore === 2), '18x2');
check('subjective-scores', [19, 20, 21, 22].map((n) => byN.get(n).maxScore).join(',') === '16,16,16,16', [19, 20, 21, 22].map((n) => byN.get(n).maxScore).join(','));
const expectedAnswers = { 1: 'A', 2: 'C', 3: 'A', 4: 'A', 5: 'D', 6: 'B', 7: 'D', 8: 'B', 9: 'B', 10: 'D', 11: 'A', 12: 'C', 13: 'D', 14: 'C', 15: 'D', 16: 'C', 17: 'C', 18: 'B' };
check('objective-answers', Object.entries(expectedAnswers).every(([n, ans]) => byN.get(Number(n)).answer === ans), JSON.stringify(expectedAnswers));
check('answers-ready', questions.every((item) => item.hasAnswer && item.hasSolution && item.answer.length > 0 && item.solution.length > 20 && item.quality !== '待核'), '22 ready');
check('figure-dependent-9', questions.filter((item) => item.figure && item.figure.dependent).length === 9 && pack.figureDependentCount === 9, questions.filter((item) => item.figure && item.figure.dependent).map((item) => item.n).join(','));
check('figure-flag-sync', questions.every((item) => item.figureDependent === item.figure.dependent && item.figure.pdfSha256 === pdfDigest), pdfDigest);
const figureItems = questions.flatMap((item) => (item.figure && item.figure.items) || []);
check('figure-images-12', figureItems.length === 12 && pack.figureImageCount === 12, figureItems.length);
check('figure-embedded-integrity', figureItems.every((item) => item.dataUri.startsWith('data:image/jpeg;base64,') && sha256(Buffer.from(item.dataUri.split(',')[1], 'base64')) === item.sha256 && item.bytes > 1000 && item.label), 'sha256');
check('figure-labels', [19, 22].every((n) => byN.get(n).figure.items.every((item, index) => item.label.length > 0 && (byN.get(n).figure.items.length === 1 || index === 0 || item.label !== byN.get(n).figure.items[index - 1].label))), 'labels unique in multi-image questions');
check('figure-mapping', Object.entries({ 7: 'q07.jpg', 10: 'q10.jpg', 14: 'q14.jpg', 15: 'q15.jpg', 17: 'q17.jpg', 18: 'q18.jpg', 21: 'q21.jpg' }).every(([n, file]) => byN.get(Number(n)).figure.items[0].file === file) && byN.get(19).figure.items.map((item) => item.file).join(',') === 'q19-fig1.jpg,q19-fig2.jpg,q19-fig3.jpg' && byN.get(22).figure.items.map((item) => item.file).join(',') === 'q22-fig1.jpg,q22-fig2.jpg', 'file mapping');
check('stem-cleaned', questions.every((item) => !/（见图|见图：/.test(item.stem) && !item.stem.includes('|') && !String(item.stem).includes('undefined')), 'no figure bracket or table residue in stem');
check('options-cleaned', questions.every((item) => item.options.every((opt) => !/（见图|见图：/.test(opt.text) && !opt.text.includes('|') && opt.text.trim().length > 0)), 'no figure bracket or table residue in options');
check('table-questions', [7, 15, 17].every((n) => byN.get(n).figureDependent && byN.get(n).figure.items.length === 1 && !byN.get(n).stem.includes('|') && byN.get(n).stem.includes('如下表')), 'Q7/Q15/Q17');
check('q10-note-in-figure', !byN.get(10).stem.includes('注：净光合速率') && byN.get(10).stem.includes('结果如下图'), 'Q10 note only in image');
check('q19-figures-in-stem', ['结果如图 1', '结果如图 2', '结果如图 3'].every((text) => byN.get(19).stem.includes(text)) && byN.get(19).figure.items.length === 3, 'Q19 3 figures');
check('q22-figures-in-stem', byN.get(22).stem.includes('（如图 1）') && byN.get(22).stem.includes('如图 2') && byN.get(22).figure.items.length === 2, 'Q22 2 figures');
const rubricTotal = questions.reduce((sum, item) => sum + item.rubric.length, 0);
check('rubrics', [19, 20, 21, 22].map((n) => byN.get(n).rubric.length).join(',') === '5,4,4,5' && questions.filter((item) => item.scoringMode === 'single-exact').every((item) => item.rubric.length === 0) && rubricTotal === 18 && questions.every((item) => item.rubric.every((line) => typeof line === 'string' && line.length >= 1)), '18');
check('method-cards', pack.methodCardCount === 22 && Object.keys(pack.methodCards).length === 22 && questions.every((item) => {
  const card = pack.methodCards[item.id];
  return card && card.questionId === item.id && card.reviewStatus === 'draft' && card.firstLook.length >= 2 && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && card.thinking.length >= 3 && card.pitfalls.length >= 1 && card.answer.form && card.answer.check && item.methodCardId === card.id;
}), '22 method cards');
const tex = new Set();
for (const item of questions) {
  const chunks = [item.stem, item.solution, item.answer, ...item.options.map((opt) => opt.text), ...item.rubric];
  for (const chunk of chunks) {
    const re = /\$([^$]+)\$/g;
    let match;
    while ((match = re.exec(chunk || '')) !== null) tex.add(match[1]);
  }
}
const failedTex = [...tex].filter((line) => {
  try {
    return !String(temml.renderToString(line, { throwOnError: true }) || '').trim();
  } catch (error) {
    return true;
  }
});
check('formula-temml', failedTex.length === 0, `unique=${tex.size} failed=${failedTex.length}`);
check('report-hash', report.ok && report.packSha256 === sha256(packBuffer) && report.packBytes === packBuffer.length && report.figureImages === 12 && report.methodCards === 22 && report.rubricCount === 18, report.packSha256);
check('source-audit', pack.sourceAudit.pdfSha256 === pdfDigest && pack.sourceAudit.questionsSha256.length === 64 && pack.sourceAudit.methodSha256.length === 64 && pack.sourceAudit.judgmentSha256.length === 64 && pack.sourceAudit.modelsSha256.length === 64 && pack.sourceAudit.figureManifestSha256.length === 64, 'audit');

const bioQuestions = judgment.questionCards.filter((card) => card.subject === '生物' || card.subjectCode === 'SW');
const bioTypes = judgment.typeCards.filter((card) => card.subject === '生物');
const bioComposites = judgment.compositeCards.filter((card) => card.subject === '生物');
const bioModels = models.modelCards.filter((card) => card.subjectCode === 'SW');
check('judgment-22', bioQuestions.length === 22 && questions.every((item) => bioQuestions.some((card) => card.id === item.id)), bioQuestions.length);
check('judgment-type-3', bioTypes.length === 3 && bioQuestions.every((card) => bioTypes.some((type) => type.id === card.typeCardId)), bioTypes.length);
check('judgment-composite-14', bioComposites.length === 14 && bioComposites.every((card) => card.questionIds.every((id) => bioQuestions.some((question) => question.id === id))) && bioQuestions.filter((card) => (card.compositeIds || []).length).length === 14, bioComposites.length);
check('judgment-draft', bioQuestions.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic && card.toolChoices && card.toolChoices.length === 4), 'all draft');
check('models-22', bioModels.length === 22 && questions.every((item) => bioModels.some((card) => card.questionIds.includes(item.id))) && bioModels.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic), bioModels.length);

const fullAnswers = Object.fromEntries(questions.map((item) => [item.id, item.scoringMode === 'self-eval' ? '已作答' : item.answer]));
const full = gradeAll(pack, fullAnswers);
check('grade-full-objective-36', full.autoScore === 36 && full.objectiveMax === 36 && full.correctCount === 18 && full.reviewIds.length === 0 && full.subjectiveMax === 64, JSON.stringify({ score: full.autoScore, correct: full.correctCount, subjectiveMax: full.subjectiveMax }));
const partialAnswers = Object.fromEntries(questions.filter((item) => item.scoringMode !== 'self-eval').map((item) => [item.id, item.answer]));
partialAnswers['GK2026-SW-01'] = 'B';
delete partialAnswers['GK2026-SW-18'];
const partial = gradeAll(pack, partialAnswers);
check('grade-wrong-and-blank', partial.autoScore === 32 && partial.correctCount === 16 && partial.wrongIds.length === 1 && partial.wrongIds[0] === 'GK2026-SW-01' && partial.blankIds.length === 1 && partial.blankIds[0] === 'GK2026-SW-18' && partial.reviewIds.length === 2, JSON.stringify({ score: partial.autoScore, wrong: partial.wrongIds, blank: partial.blankIds }));
check('grade-self-eval-no-auto', gradeOne(byN.get(19), 'x').auto === false && gradeOne(byN.get(22), '').auto === false && gradeAll(pack, {}).reviewIds.length === 18, 'self-eval');
const storage = memoryStorage();
const store = createExamStore(storage, 'p209-v27-biology-probe');
const saved = store.save({ version: 1, answers: { 'GK2026-SW-01': 'A' }, submitted: true, selfEval: {}, review: { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds: ['GK2026-SW-01'], answers: {} }, timer: { startedAt: 123, autoSubmitted: false } });
const loaded = store.load();
check('storage-roundtrip', saved.submitted === true && loaded.answers['GK2026-SW-01'] === 'A' && loaded.review.wrongIds[0] === 'GK2026-SW-01' && store.clear().submitted === false, store.key);

const failed = assertions.filter((item) => !item.ok);
const result = { schema: 'p209-biology-v27-verify/v1', ok: failed.length === 0, total: assertions.length, passed: assertions.length - failed.length, failed: failed.map((item) => item.name), assertions };
const out = path.join(HERE, 'verify-report.json');
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
if (failed.length) {
  console.error('BIOLOGY_EXAM_VERIFY_FAIL ' + (assertions.length - failed.length) + '/' + assertions.length + ' failed=' + failed.map((item) => `${item.name}(${item.detail})`).join(','));
  process.exit(1);
}
console.log('BIOLOGY_EXAM_VERIFY_PASS ' + assertions.length + '/' + assertions.length + ' temml=' + tex.size);
