import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAll, gradeOne } from '../../prototype/v2-split/源码/应试/判分.mjs';
import { createExamStore } from '../../prototype/v2-split/源码/应试/存储.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const PACK_FILE = path.join(HERE, 'data/chinese-exam-pack.json');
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

check('pack-schema', pack.schema === 'p209-chinese-exam-pack/v1', pack.schema);
check('pack-counts', pack.questionCount === 22 && pack.objectiveCount === 10 && pack.subjectiveCount === 12, `${pack.questionCount}/${pack.objectiveCount}/${pack.subjectiveCount}`);
check('pack-scores', pack.totalScore === 150 && pack.objectiveScore === 30 && pack.subjectiveScore === 120, `${pack.totalScore}=${pack.objectiveScore}+${pack.subjectiveScore}`);
check('time-150min', pack.timeLimitSeconds === 9000, pack.timeLimitSeconds);
check('id-sequence', questions.length === 22 && questions.every((item, index) => item.n === index + 1 && item.id === 'GK2026-YW-' + String(index + 1).padStart(2, '0')), questions.length);
check('modes', pack.singleCount === 9 && pack.duanjuCount === 1 && pack.shortCount === 11 && pack.essayCount === 1 && questions.filter((item) => item.scoringMode === 'single-exact').length === 9 && questions.filter((item) => item.scoringMode === 'multi-exact').length === 1 && questions.filter((item) => item.scoringMode === 'self-eval').length === 12, `${pack.singleCount}/${pack.duanjuCount}/${pack.shortCount}/${pack.essayCount}`);
const sectionExpect = { 'info-reading': [5, 19], 'literary-reading': [4, 20], 'classical-reading': [5, 20], poetry: [3, 15], language: [4, 16], writing: [1, 60] };
check('sections', Object.entries(sectionExpect).every(([section, [count, score]]) => {
  const list = questions.filter((item) => item.section === section);
  return list.length === count && Math.abs(list.reduce((sum, item) => sum + item.maxScore, 0) - score) < 1e-9;
}), JSON.stringify(sectionExpect));
check('section-modes', byN.get(10).scoringMode === 'multi-exact' && byN.get(10).kind === 'duanju' && ['01', '02', '03', '06', '07', '11', '12', '15', '19'].every((n) => byN.get(Number(n)).scoringMode === 'single-exact') && byN.get(22).kind === 'essay' && byN.get(22).scoringMode === 'self-eval', 'Q10 multi-exact / Q22 essay');
check('answers-ready', questions.every((item) => item.hasAnswer && item.hasSolution && item.answer.length > 0 && item.solution.length > 20 && item.quality !== '待核'), '22 ready');
check('stems-cleaned', questions.every((item) => item.stem.length > 0 && !/^\s*\d+\s*[.．、]/.test(item.stem) && !item.stem.includes('undefined')) && byN.get(10).stem.startsWith('材料二画波浪线的部分有三处需要断句') && byN.get(1).stem.includes('不正确'), 'display stems cleaned');
check('single-options', questions.filter((item) => item.scoringMode === 'single-exact').every((item) => item.options.length === 4 && item.options.map((opt) => opt.key).join('') === 'ABCD' && item.options.every((opt) => opt.text.length > 0)), '9 single options');
check('duanju-options', byN.get(10).options.length === 8 && byN.get(10).options.map((opt) => opt.key).join('') === 'ABCDEFGH' && (byN.get(10).acceptedLetters || []).join('') === 'BEH' && byN.get(10).answer.replace(/[^A-Z]/g, '') === 'BEH', 'Q10 A—H / BEH');
check('material-groups-5', groups.length === 5 && pack.materialGroupCount === 5 && groups.map((group) => group.id).join(',') === 'info-reading-1,literary-reading-1,classical-reading-1,poetry-1,language-1' && groups.every((group) => group.id && group.label.includes('题）') && group.passage.length >= 60 && group.questionIds.length >= 3), groups.map((group) => group.label).join(' | '));
check('material-covers-21', questions.filter((item) => item.kind !== 'essay').every((item) => item.passageGroup && groups.some((group) => group.id === item.passageGroup && group.questionIds.includes(item.id) && item.sourcePassage === group.passage)) && byN.get(22).passageGroup === '' && byN.get(22).materialFirst === false, '21 grouped / essay ungrouped');
check('material-first-5', questions.filter((item) => item.materialFirst).length === 5 && groups.every((group) => {
  const members = group.questionIds.map((id) => questions.find((item) => item.id === id));
  return members.every((item) => item && item.passageGroup === group.id) && members.filter((item) => item.materialFirst).length === 1 && members.find((item) => item.materialFirst).id === group.questionIds[0];
}), 'one materialFirst per group');
check('material-sizes', groups.map((group) => group.questionIds.length).join(',') === '5,4,5,3,4', '5,4,5,3,4');
check('rubrics-43', pack.rubricCount === 43 && questions.filter((item) => item.scoringMode === 'self-eval').every((item) => item.rubric.length >= 3 && item.rubric.every((line) => typeof line === 'string' && line.length >= 8)) && questions.filter((item) => item.scoringMode !== 'self-eval').every((item) => item.rubric.length === 0), '12 subjective / 43 lines');
check('essay-rubric', byN.get(22).rubric.length === 4 && byN.get(22).maxScore === 60 && byN.get(22).stem.includes('词语') && byN.get(22).solution.length > 1000, 'Q22');
check('method-cards-22', pack.methodCardCount === 22 && Object.keys(pack.methodCards).length === 22 && questions.every((item) => {
  const card = pack.methodCards[item.id];
  return card && card.questionId === item.id && card.reviewStatus === 'draft' && card.id === item.methodCardId && card.firstLook.length >= 2 && card.toolName.length > 0 && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && card.thinking.length >= 3 && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check;
}), '22 method cards');
check('no-external-url', !/https?:\/\//.test(packBuffer.toString('utf8')), 'no http(s) url in pack');
check('report-hash', report.ok && report.packSha256 === sha256(packBuffer) && report.packBytes === packBuffer.length && report.materialGroups === 5 && report.methodCards === 22 && report.rubricCount === 43 && report.duanjuCount === 1, report.packSha256);
check('source-audit', pack.sourceAudit.questionsSha256.length === 64 && pack.sourceAudit.sourceHtmlSha256.length === 64 && pack.sourceAudit.methodSha256.length === 64 && pack.sourceAudit.judgmentSha256.length === 64 && pack.sourceAudit.modelsSha256.length === 64, 'audit');

const ywQuestions = judgment.questionCards.filter((card) => card.subject === '语文' || card.subjectCode === 'YW');
const ywTypes = judgment.typeCards.filter((card) => card.subject === '语文' || card.subjectCode === 'YW');
const ywComposites = judgment.compositeCards.filter((card) => card.subject === '语文' || card.subjectCode === 'YW');
const ywModels = models.modelCards.filter((card) => card.subjectCode === 'YW');
check('judgment-22', ywQuestions.length === 22 && questions.every((item) => ywQuestions.some((card) => card.id === item.id)), ywQuestions.length);
check('judgment-type-7', ywTypes.length === 7 && ywQuestions.every((card) => ywTypes.some((type) => type.id === card.typeCardId)), ywTypes.length);
check('judgment-composite-6', ywComposites.length === 6 && ywComposites.every((card) => card.questionIds.every((id) => ywQuestions.some((question) => question.id === id))) && ywQuestions.filter((card) => (card.compositeIds || []).length).length === 21, ywComposites.length);
check('judgment-draft', ywQuestions.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic && card.toolChoices && card.toolChoices.length === 4), 'all draft');
check('models-22', ywModels.length === 22 && questions.every((item) => ywModels.some((card) => card.questionIds.includes(item.id))) && ywModels.every((card) => card.reviewStatus === 'draft' && card.sentenceParts && card.logic), ywModels.length);

const fullAnswers = Object.fromEntries(questions.map((item) => [item.id, item.scoringMode === 'self-eval' ? '已作答' : item.answer]));
const full = gradeAll(pack, fullAnswers);
check('grade-full-objective-30', full.autoScore === 30 && full.objectiveMax === 30 && full.correctCount === 10 && full.reviewIds.length === 0 && full.subjectiveMax === 120, JSON.stringify({ score: full.autoScore, correct: full.correctCount, subjectiveMax: full.subjectiveMax }));
const partialAnswers = Object.fromEntries(questions.filter((item) => item.scoringMode !== 'self-eval').map((item) => [item.id, item.answer]));
partialAnswers['GK2026-YW-01'] = 'A';
partialAnswers['GK2026-YW-10'] = 'BEG';
partialAnswers['GK2026-YW-19'] = 'A';
delete partialAnswers['GK2026-YW-15'];
const partial = gradeAll(pack, partialAnswers);
check('grade-wrong-and-blank', partial.autoScore === 18 && partial.correctCount === 6 && partial.wrongIds.length === 3 && partial.wrongIds.includes('GK2026-YW-01') && partial.wrongIds.includes('GK2026-YW-10') && partial.wrongIds.includes('GK2026-YW-19') && partial.blankIds.length === 1 && partial.blankIds[0] === 'GK2026-YW-15' && partial.reviewIds.length === 4, JSON.stringify({ score: partial.autoScore, wrong: partial.wrongIds, blank: partial.blankIds }));
check('grade-duanju-exact', gradeOne(byN.get(10), 'BEH').correct === true && gradeOne(byN.get(10), 'B E H').correct === true && gradeOne(byN.get(10), 'HBE').score === 3 && gradeOne(byN.get(10), 'BE').wrong === undefined && gradeOne(byN.get(10), 'BE').verdict === 'wrong' && gradeOne(byN.get(10), 'BE').score === 0 && gradeOne(byN.get(10), 'BEG').score === 0 && gradeOne(byN.get(10), '').verdict === 'blank', 'Q10 exact set');
check('grade-self-eval-no-auto', gradeOne(byN.get(4), 'x').auto === false && gradeOne(byN.get(22), '').auto === false && gradeAll(pack, {}).reviewIds.length === 10, 'self-eval');

const storage = memoryStorage();
const store = createExamStore(storage, 'p209-v29-chinese-probe');
const saved = store.save({ version: 1, answers: { 'GK2026-YW-01': 'C', 'GK2026-YW-10': 'BEH', 'GK2026-YW-04': '技术、成果、合作' }, submitted: true, selfEval: {}, review: { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds: ['GK2026-YW-01'], answers: {} }, timer: { startedAt: 123, autoSubmitted: false } });
const loaded = store.load();
check('storage-roundtrip', saved.submitted === true && loaded.answers['GK2026-YW-01'] === 'C' && loaded.answers['GK2026-YW-10'] === 'BEH' && loaded.answers['GK2026-YW-04'].includes('技术') && loaded.review.wrongIds[0] === 'GK2026-YW-01' && store.clear().submitted === false, store.key);

const failed = assertions.filter((item) => !item.ok);
const result = { schema: 'p209-chinese-v29-verify/v1', ok: failed.length === 0, total: assertions.length, passed: assertions.length - failed.length, failed: failed.map((item) => item.name), assertions };
const out = path.join(HERE, 'verify-report.json');
fs.writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
if (failed.length) {
  console.error('CHINESE_EXAM_VERIFY_FAIL ' + (assertions.length - failed.length) + '/' + assertions.length + ' failed=' + failed.map((item) => `${item.name}(${item.detail})`).join(','));
  process.exit(1);
}
console.log('CHINESE_EXAM_VERIFY_PASS ' + assertions.length + '/' + assertions.length);
