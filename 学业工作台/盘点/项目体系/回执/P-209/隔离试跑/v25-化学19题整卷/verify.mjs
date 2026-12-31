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
const PACK_FILE = path.join(HERE, 'data/chemistry-exam-pack.json');
const REPORT_FILE = path.join(HERE, 'build-report.json');
const JUDGMENT_FILE = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const MODELS_FILE = path.join(P209, '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json');
const PDF_FILE = path.join(HERE, 'source/gk2026-hb-HX.pdf');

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

check('pack-schema', pack.schema === 'p209-chemistry-exam-pack/v1', pack.schema);
check('pack-counts', pack.questionCount === 19 && pack.objectiveCount === 15 && pack.subjectiveCount === 4, `${pack.questionCount}/${pack.objectiveCount}/${pack.subjectiveCount}`);
check('pack-scores', pack.totalScore === 100 && pack.objectiveScore === 45 && pack.subjectiveScore === 55, `${pack.totalScore}=${pack.objectiveScore}+${pack.subjectiveScore}`);
check('time-75min', pack.timeLimitSeconds === 4500, pack.timeLimitSeconds);
check('question-sequence', questions.length === 19 && questions.every((item, index) => item.n === index + 1 && item.id === 'GK2026-HX-' + String(index + 1).padStart(2, '0')), questions.map((item) => item.id).join(','));
check('modes', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].every((n) => byN.get(n).scoringMode === 'single-exact') && [16, 17, 18, 19].every((n) => byN.get(n).scoringMode === 'self-eval'), 'single/self-eval');
check('objective-scores', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].every((n) => byN.get(n).maxScore === 3), '15x3');
check('subjective-scores', [16, 17, 18, 19].map((n) => byN.get(n).maxScore).join(',') === '14,14,13,14', [16, 17, 18, 19].map((n) => byN.get(n).maxScore).join(','));
const expectedAnswers = { 1: 'A', 2: 'C', 3: 'C', 4: 'D', 5: 'C', 6: 'B', 7: 'B', 8: 'D', 9: 'A', 10: 'B', 11: 'B', 12: 'C', 13: 'A', 14: 'B', 15: 'D' };
check('objective-answers', Object.entries(expectedAnswers).every(([n, ans]) => byN.get(Number(n)).answer === ans), JSON.stringify(expectedAnswers));
check('answers-ready', questions.every((item) => item.hasAnswer && item.hasSolution && item.answer.length > 0 && item.solution.length > 20 && item.quality !== '待核'), '19 ready');
check('figure-dependent-14', questions.filter((item) => item.figure && item.figure.dependent).length === 14 && pack.figureDependentCount === 14, questions.filter((item) => item.figure && item.figure.dependent).map((item) => item.n).join(','));
check('figure-flag-sync', questions.every((item) => item.figureDependent === item.figure.dependent && item.figure.pdfSha256 === pdfDigest), pdfDigest);
const figureItems = questions.flatMap((item) => (item.figure && item.figure.items) || []);
check('figure-images-19', figureItems.length === 19 && pack.figureImageCount === 19, figureItems.length);
check('figure-embedded-integrity', figureItems.every((item) => item.dataUri.startsWith('data:image/jpeg;base64,') && sha256(Buffer.from(item.dataUri.split(',')[1], 'base64')) === item.sha256 && item.bytes > 5000 && item.label), 'sha256');
check('figure-labels', [6, 7, 12, 17, 19].every((n) => byN.get(n).figure.items.every((item, index) => item.label.length > 0 && (byN.get(n).figure.items.length === 1 || index === 0 || item.label !== byN.get(n).figure.items[index - 1].label))), 'labels unique in multi-image questions');
check('figure-notes-preserved', [6, 7, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19].every((n) => byN.get(n).figure.notes.length >= 1) && [4, 13].every((n) => byN.get(n).figure.notes.length === 0), 'notes');
check('figure-notes-balanced', questions.every((item) => item.figure.notes.every((line) => !/[（）()]/.test(line.slice(-1)) && line.length > 2)), 'no trailing bracket debris');
check('stem-cleaned', questions.every((item) => !/（见图|见图：/.test(item.stem) && !item.stem.includes('|') && !String(item.stem).includes('undefined')), 'no figure bracket or table residue in stem');
check('options-cleaned', questions.every((item) => item.options.every((opt) => !/（见图|见图：/.test(opt.text) && !opt.text.includes('|') && opt.text.trim().length > 0)), 'no figure bracket or table residue in options');
check('table-questions', byN.get(4).stem === '根据实验目的进行实验，下列实验示意图正确的是' && byN.get(13).stem === '物质的性质与其结构密切相关。下列事实与结构因素不相符的是' && [4, 13].every((n) => byN.get(n).options.map((opt) => opt.key).join('') === 'ABCD' && byN.get(n).options.every((opt) => opt.text === opt.key)), 'Q4/Q13');
check('q17-inline-figure', byN.get(17).stem.includes('结构简式如图。推测 H 的分子结构简式为________') && byN.get(17).figure.items.map((item) => item.file).join(',') === 'q17-route-a.jpg,q17-route-b.jpg,q17-structure-i.jpg', 'Q17');
const rubricTotal = questions.reduce((sum, item) => sum + item.rubric.length, 0);
check('rubrics', [16, 17, 18, 19].map((n) => byN.get(n).rubric.length).join(',') === '6,7,6,4' && questions.filter((item) => item.scoringMode === 'single-exact').every((item) => item.rubric.length === 0) && rubricTotal === 23 && questions.every((item) => item.rubric.every((line) => typeof line === 'string' && line.length > 1)), '23');
check('method-cards', pack.methodCardCount === 19 && Object.keys(pack.methodCards).length === 19 && questions.every((item) => {
  const card = pack.methodCards[item.id];
  return card && card.questionId === item.id && card.reviewStatus === 'draft' && card.firstLook.length >= 2 && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && card.thinking.length >= 3 && card.pitfalls.length >= 1 && card.answer.form && card.answer.check && item.methodCardId === card.id;
}), '19 method cards');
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
check('formula-temml', tex.size >= 160 && failedTex.length === 0, `unique=${tex.size} failed=${failedTex.length}`);
check('report-hash', report.ok && report.packSha256 === sha256(packBuffer) && report.packBytes === packBuffer.length && report.figureImages === 19 && report.methodCards === 19, report.packSha256);
check('source-audit', pack.sourceAudit.pdfSha256 === pdfDigest && pack.sourceAudit.questionsSha256.length === 64 && pack.sourceAudit.methodSha256.length === 64 && pack.sourceAudit.judgmentSha256.length === 64 && pack.sourceAudit.modelsSha256.length === 64, 'audit');

const chemQuestions = judgment.questionCards.filter((card) => card.subject === '化学' || card.subjectCode === 'HX');
const chemTypes = judgment.typeCards.filter((card) => card.subject === '化学');
const chemComposites = judgment.compositeCards.filter((card) => card.subject === '化学');
const chemModels = models.modelCards.filter((card) => card.subjectCode === 'HX');
check('judgment-19', chemQuestions.length === 19 && questions.every((item) => chemQuestions.some((card) => card.id === item.id)), chemQuestions.length);
check('judgment-type-5', chemTypes.length === 5 && chemQuestions.every((card) => chemTypes.some((type) => type.id === card.typeCardId)), chemTypes.length);
check('judgment-composite-8', chemComposites.length === 8 && chemComposites.every((card) => card.questionIds.every((id) => chemQuestions.some((question) => question.id === id))) && chemQuestions.filter((card) => (card.compositeIds || []).length).length === 8, chemComposites.length);
check('judgment-draft', chemQuestions.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic && card.toolChoices && card.toolChoices.length === 4), 'all draft');
check('models-19', chemModels.length === 19 && questions.every((item) => chemModels.some((card) => card.questionIds.includes(item.id))) && chemModels.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic), chemModels.length);

const fullAnswers = Object.fromEntries(questions.map((item) => [item.id, item.scoringMode === 'self-eval' ? '已作答' : item.answer]));
const full = gradeAll(pack, fullAnswers);
check('grade-full-objective-45', full.autoScore === 45 && full.objectiveMax === 45 && full.correctCount === 15 && full.reviewIds.length === 0 && full.subjectiveMax === 55, JSON.stringify({ score: full.autoScore, correct: full.correctCount, subjectiveMax: full.subjectiveMax }));
const partialAnswers = Object.fromEntries(questions.slice(0, 15).map((item) => [item.id, item.answer]));
partialAnswers['GK2026-HX-04'] = 'A';
partialAnswers['GK2026-HX-13'] = 'B';
delete partialAnswers['GK2026-HX-15'];
const partial = gradeAll(pack, partialAnswers);
const wrongIds = partial.reviewIds;
check('grade-wrong-and-blank', partial.autoScore === 36 && partial.correctCount === 12 && partial.wrongIds.length === 2 && partial.blankIds.length === 1 && wrongIds.length === 3 && partial.items.find((item) => item.id === 'GK2026-HX-15').verdict === 'blank', JSON.stringify({ score: partial.autoScore, wrong: wrongIds }));
check('grade-self-eval-no-auto', gradeOne(byN.get(16), 'x').auto === false && gradeOne(byN.get(19), '').auto === false && gradeAll(pack, {}).reviewIds.length === 15, 'self-eval');
const storage = memoryStorage();
const store = createExamStore(storage, 'p209-v25-chemistry-probe');
const saved = store.save({ version: 1, answers: { 'GK2026-HX-01': 'A' }, submitted: true, selfEval: {}, review: { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds: ['GK2026-HX-04'], answers: {} }, timer: { startedAt: 123, autoSubmitted: false } });
const loaded = store.load();
check('storage-roundtrip', saved.submitted === true && loaded.answers['GK2026-HX-01'] === 'A' && loaded.review.wrongIds[0] === 'GK2026-HX-04' && store.clear().submitted === false, store.key);

const failed = assertions.filter((item) => !item.ok);
const result = { schema: 'p209-chemistry-v25-verify/v1', ok: failed.length === 0, total: assertions.length, passed: assertions.length - failed.length, failed: failed.map((item) => item.name), assertions };
const out = path.join(HERE, 'verify-report.json');
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
if (failed.length) {
  console.error('CHEMISTRY_EXAM_VERIFY_FAIL ' + (assertions.length - failed.length) + '/' + assertions.length + ' failed=' + failed.map((item) => `${item.name}(${item.detail})`).join(','));
  process.exit(1);
}
console.log('CHEMISTRY_EXAM_VERIFY_PASS ' + assertions.length + '/' + assertions.length + ' temml=' + tex.size);
