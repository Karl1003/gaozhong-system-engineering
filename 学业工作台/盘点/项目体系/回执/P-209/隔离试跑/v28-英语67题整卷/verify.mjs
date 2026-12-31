import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAll, gradeOne } from '../../prototype/v2-split/源码/应试/判分.mjs';
import { createExamStore } from '../../prototype/v2-split/源码/应试/存储.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const PACK_FILE = path.join(HERE, 'data/english-exam-pack.json');
const REPORT_FILE = path.join(HERE, 'build-report.json');
const JUDGMENT_FILE = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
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
const groups = pack.materialGroups || [];

check('pack-schema', pack.schema === 'p209-english-exam-pack/v1', pack.schema);
check('pack-counts', pack.questionCount === 67 && pack.objectiveCount === 65 && pack.subjectiveCount === 2, `${pack.questionCount}/${pack.objectiveCount}/${pack.subjectiveCount}`);
check('pack-scores', pack.totalScore === 150 && pack.objectiveScore === 110 && pack.subjectiveScore === 40, `${pack.totalScore}=${pack.objectiveScore}+${pack.subjectiveScore}`);
check('time-120min', pack.timeLimitSeconds === 7200, pack.timeLimitSeconds);
check('id-sequence', questions.length === 67 && questions.every((item, index) => item.n === index + 1 && item.id === 'GK2026-YY-' + String(index + 1).padStart(2, '0')), questions.length);
check('modes', pack.singleCount === 55 && pack.fillCount === 10 && pack.essayCount === 2 && questions.filter((item) => item.scoringMode === 'single-exact').length === 55 && questions.filter((item) => item.scoringMode === 'fill-normalized').length === 10 && questions.filter((item) => item.scoringMode === 'self-eval').length === 2, `${pack.singleCount}/${pack.fillCount}/${pack.essayCount}`);
const sectionExpect = { listening: [20, 30], reading: [15, 37.5], 'seven-five': [5, 12.5], cloze: [15, 15], grammar: [10, 15], writing: [2, 40] };
check('sections', Object.entries(sectionExpect).every(([section, [count, score]]) => {
  const list = questions.filter((item) => item.section === section);
  return list.length === count && Math.abs(list.reduce((sum, item) => sum + item.maxScore, 0) - score) < 1e-9;
}), JSON.stringify(sectionExpect));
check('section-modes', questions.filter((item) => item.section === 'grammar').every((item) => item.scoringMode === 'fill-normalized') && questions.filter((item) => item.section === 'writing').every((item) => item.scoringMode === 'self-eval') && questions.filter((item) => !['grammar', 'writing'].includes(item.section)).every((item) => item.scoringMode === 'single-exact'), 'grammar fill / writing self / others single');
check('answers-ready', questions.every((item) => item.hasAnswer && item.hasSolution && item.answer.length > 0 && item.solution.length > 20 && item.quality !== '待核'), '67 ready');
check('stems-cleaned', questions.every((item) => item.stem.length > 0 && !/^\s*\d+\s*[.．、]/.test(item.stem) && !item.stem.includes('undefined')) && byN.get(1).stem === 'Who is the man?' && byN.get(36).stem.startsWith('从短文后 A—G 选项中选出最佳选项'), 'display stems cleaned');
check('options-ready', questions.filter((item) => item.scoringMode === 'single-exact').every((item) => item.options.length >= 3 && item.options.every((opt) => opt.key && opt.text.length > 0)) && byN.get(36).options.length === 7 && byN.get(36).options.map((opt) => opt.key).join('') === 'ABCDEFG', 'single options ready');
check('fill-accepted', questions.filter((item) => item.scoringMode === 'fill-normalized').every((item) => Array.isArray(item.acceptedAnswers) && item.acceptedAnswers.length >= 1 && item.acceptedAnswers.every((x) => typeof x === 'string' && x.length > 0)) && byN.get(63).answer === 'that / which' && byN.get(63).acceptedAnswers.join(',') === 'that,which' && gradeOne(byN.get(56), ' To Be Held ').correct === true && gradeOne(byN.get(56), 'to hold').correct === false && gradeOne(byN.get(63), 'which').correct === true, 'Q56/Q63 acceptedAnswers');
check('material-groups-27', groups.length === 27 && pack.materialGroupCount === 27 && groups.every((group) => group.id && group.label && group.passage.length > 20 && group.questionIds.length >= 1), groups.length);
check('material-covers-objective', questions.filter((item) => item.scoringMode !== 'self-eval').every((item) => item.passageGroup && groups.some((group) => group.id === item.passageGroup && group.questionIds.includes(item.id))) && questions.filter((item) => item.scoringMode === 'self-eval').every((item) => item.passageGroup === '' && item.audioDependent === false), 'objective grouped / essays ungrouped');
check('material-first-27', questions.filter((item) => item.materialFirst).length === 27 && groups.every((group) => {
  const members = group.questionIds.map((id) => questions.find((item) => item.id === id));
  return members.every((item) => item && item.passageGroup === group.id && item.sourcePassage === group.passage) && members.filter((item) => item.materialFirst).length === 1 && members.find((item) => item.materialFirst).id === group.questionIds[0];
}), 'one materialFirst per group');
check('listening-transcripts', questions.filter((item) => item.section === 'listening').every((item) => item.audioDependent && item.passageGroup.startsWith('listening-') && item.sourcePassage.length > 20) && questions.filter((item) => item.section !== 'listening').every((item) => item.audioDependent === false), '20 transcripts');
check('reading-group-sizes', groups.filter((group) => group.section === 'reading').map((group) => group.questionIds.length).join(',') === '3,4,4,4' && groups.find((group) => group.id === 'seven-five').questionIds.length === 5 && groups.find((group) => group.id === 'cloze').questionIds.length === 15 && groups.find((group) => group.id === 'grammar').questionIds.length === 10, 'reading 3,4,4,4 / seven-five 5 / cloze 15 / grammar 10');
check('passage-keywords', groups.find((group) => group.id === 'seven-five').passage.includes('___36___') && groups.find((group) => group.id === 'cloze').passage.includes('___41___') && groups.find((group) => group.id === 'grammar').passage.includes('___56___'), 'passage blanks present');
check('rubrics-8', questions.filter((item) => item.scoringMode === 'self-eval').every((item) => item.rubric.length === 4 && item.rubric.every((line) => typeof line === 'string' && line.length >= 8)) && questions.filter((item) => item.scoringMode !== 'self-eval').every((item) => item.rubric.length === 0) && pack.rubricCount === 8, '2 essays x 4');
check('writing-stems', byN.get(66).stem.includes('Ranking My College Life Essentials') && byN.get(67).stem.includes('Emily Sanders') && byN.get(66).maxScore === 15 && byN.get(67).maxScore === 25, 'Q66/Q67');
check('method-cards-67', pack.methodCardCount === 67 && Object.keys(pack.methodCards).length === 67 && questions.every((item) => {
  const card = pack.methodCards[item.id];
  return card && card.questionId === item.id && card.reviewStatus === 'draft' && card.id === item.methodCardId && card.firstLook.length >= 2 && card.toolName.length > 0 && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && card.thinking.length >= 3 && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check;
}), '67 method cards');
check('no-external-url', !/https?:\/\//.test(packBuffer.toString('utf8')), 'no http(s) url in pack');
check('report-hash', report.ok && report.packSha256 === sha256(packBuffer) && report.packBytes === packBuffer.length && report.materialGroups === 27 && report.methodCards === 67 && report.rubricCount === 8, report.packSha256);
check('source-audit', pack.sourceAudit.questionsSha256.length === 64 && pack.sourceAudit.sourceHtmlSha256.length === 64 && pack.sourceAudit.methodSha256.length === 64 && pack.sourceAudit.judgmentSha256.length === 64 && pack.sourceAudit.modelsSha256.length === 64, 'audit');

const enQuestions = judgment.questionCards.filter((card) => card.subject === '英语' || card.subjectCode === 'YY');
const enTypes = judgment.typeCards.filter((card) => card.subject === '英语' || card.subjectCode === 'YY');
const enComposites = judgment.compositeCards.filter((card) => card.subject === '英语' || card.subjectCode === 'YY');
const enModels = models.modelCards.filter((card) => card.subjectCode === 'YY');
check('judgment-67', enQuestions.length === 67 && questions.every((item) => enQuestions.some((card) => card.id === item.id)), enQuestions.length);
check('judgment-type-7', enTypes.length === 7 && enQuestions.every((card) => enTypes.some((type) => type.id === card.typeCardId)), enTypes.length);
check('judgment-composite-6', enComposites.length === 6 && enComposites.every((card) => card.questionIds.every((id) => enQuestions.some((question) => question.id === id))) && enQuestions.filter((card) => (card.compositeIds || []).length).length === 39, enComposites.length);
check('judgment-draft', enQuestions.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic && card.toolChoices && card.toolChoices.length === 4), 'all draft');
check('models-67', enModels.length === 67 && questions.every((item) => enModels.some((card) => card.questionIds.includes(item.id))) && enModels.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic), enModels.length);

const fullAnswers = Object.fromEntries(questions.map((item) => [item.id, item.scoringMode === 'self-eval' ? '已作答' : (item.scoringMode === 'fill-normalized' ? item.acceptedAnswers[0] : item.answer)]));
const full = gradeAll(pack, fullAnswers);
check('grade-full-objective-110', full.autoScore === 110 && full.objectiveMax === 110 && full.correctCount === 65 && full.reviewIds.length === 0 && full.subjectiveMax === 40, JSON.stringify({ score: full.autoScore, correct: full.correctCount, subjectiveMax: full.subjectiveMax }));
const partialAnswers = Object.fromEntries(questions.filter((item) => item.scoringMode !== 'self-eval').map((item) => [item.id, item.scoringMode === 'fill-normalized' ? item.acceptedAnswers[0] : item.answer]));
partialAnswers['GK2026-YY-01'] = 'A';
delete partialAnswers['GK2026-YY-56'];
const partial = gradeAll(pack, partialAnswers);
check('grade-wrong-and-blank', partial.autoScore === 107 && partial.correctCount === 63 && partial.wrongIds.length === 1 && partial.wrongIds[0] === 'GK2026-YY-01' && partial.blankIds.length === 1 && partial.blankIds[0] === 'GK2026-YY-56' && partial.reviewIds.length === 2, JSON.stringify({ score: partial.autoScore, wrong: partial.wrongIds, blank: partial.blankIds }));
check('grade-fill-normalized', gradeOne(byN.get(56), 'to  be HELD').score === 1.5 && gradeOne(byN.get(56), '').verdict === 'blank' && gradeOne(byN.get(56), 'to hold').verdict === 'wrong', 'Q56 normalization');
check('grade-self-eval-no-auto', gradeOne(byN.get(66), 'x').auto === false && gradeOne(byN.get(67), '').auto === false && gradeAll(pack, {}).reviewIds.length === 65, 'self-eval');

const storage = memoryStorage();
const store = createExamStore(storage, 'p209-v28-english-probe');
const saved = store.save({ version: 1, answers: { 'GK2026-YY-01': 'C', 'GK2026-YY-56': 'to be held' }, submitted: true, selfEval: {}, review: { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds: ['GK2026-YY-01'], answers: {} }, timer: { startedAt: 123, autoSubmitted: false } });
const loaded = store.load();
check('storage-roundtrip', saved.submitted === true && loaded.answers['GK2026-YY-01'] === 'C' && loaded.answers['GK2026-YY-56'] === 'to be held' && loaded.review.wrongIds[0] === 'GK2026-YY-01' && store.clear().submitted === false, store.key);

const failed = assertions.filter((item) => !item.ok);
const result = { schema: 'p209-english-v28-verify/v1', ok: failed.length === 0, total: assertions.length, passed: assertions.length - failed.length, failed: failed.map((item) => item.name), assertions };
const out = path.join(HERE, 'verify-report.json');
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
if (failed.length) {
  console.error('ENGLISH_EXAM_VERIFY_FAIL ' + (assertions.length - failed.length) + '/' + assertions.length + ' failed=' + failed.map((item) => `${item.name}(${item.detail})`).join(','));
  process.exit(1);
}
console.log('ENGLISH_EXAM_VERIFY_PASS ' + assertions.length + '/' + assertions.length);
