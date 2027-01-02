import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
export const METHOD_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
export const EXPECTED_SOURCE_HTML_SHA256 = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';
export const EXPECTED_METHOD_SHA256 = '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3';
export const PHYSICS_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v23-物理15题整卷/data/physics-exam-pack.json';
export const EXPECTED_PHYSICS_SHA256 = '688aeca7ba7135311c946a0c5e69d5172b25a929527ca074c52f12c98e3342e8';
export const PHYSICS_METHOD_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v32-物理方法卡补齐/data/物理15题方法卡-v1.json';
export const EXPECTED_PHYSICS_METHOD_SHA256 = 'e13f3afbdadb20bfda723335969276aff4aed52c7fefea7f2f7cbdd07d93e6de';
export const CHEMISTRY_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v25-化学19题整卷/data/chemistry-exam-pack.json';
export const EXPECTED_CHEMISTRY_SHA256 = '430d28c38463a12ad37fa278333971051d774dde8dbf2de2bbdd652e1f7de53e';
export const HB016_SCHEMAS_REL_DIR = '盘点/项目体系/回执/P-209/prototype/v2-split/源码/应试/schemas';
export const HB016_SAMPLE_REL_DIR = HB016_SCHEMAS_REL_DIR + '/hb-016-2024-chem';
export const EXPECTED_HB016_MANIFEST_SHA256 = 'f5d143b5cf8d44c7bdb60b22c2552955f0cfe9e4141c63f70c97d615a66186a1';
export const HB016_SAMPLE_ENTRY_REL_PATH = '源码/应试/schemas/hb-016-2024-chem/sample.html';
export const BIOLOGY_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v27-生物22题整卷/data/biology-exam-pack.json';
export const EXPECTED_BIOLOGY_SHA256 = 'b201d32d81cf244542e821cfc10b28d921687c68d2379964c1d9a36640f93b3d';
export const ENGLISH_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v28-英语67题整卷/data/english-exam-pack.json';
export const EXPECTED_ENGLISH_SHA256 = '6f86abe58368e395c6cfd1df5f8703778d8c54d1e154403587cde41995b488b2';
export const CHINESE_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v29-语文22题整卷/data/chinese-exam-pack.json';
export const EXPECTED_CHINESE_SHA256 = '4b9d1ea320756d4154dd2f0db9c14c686eb911c58ae9056ac0ae599eda46e209';
export const EXPECTED_CHINESE_AUDIT = Object.freeze({
  questionsSha256: 'ae647e93fd8e0d6b36adbcf6013f8032e7d3d3404da08dc03a0b12c9225c4440',
  sourceHtmlSha256: '0d391224013f6860a4b6354ee0b02c4eda5f83fe7f5f0bf991ecf15d5dee156f',
  methodSha256: '58ca1d9c966846ed68e8a84981b8fc86208c3fea00f66808ce58fda878903416',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9'
});
export const EXPECTED_ENGLISH_AUDIT = Object.freeze({
  questionsSha256: '41768ccdf4dc6bf4786bf15089c94e495bebeb023ecc89f1dc706eac8b34f0f5',
  sourceHtmlSha256: 'ce02b256602e9cbc4c3c047e9318a25b60a0793573f58211a0ece57b0a7823da',
  methodSha256: '765731c2311dcdaa2c4efdfd12c04888fa25dba368c078eed4675454bc47d4a7',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9'
});
export const EXPECTED_BIOLOGY_AUDIT = Object.freeze({
  questionsSha256: '41f52ea2f7b8a199feab2d485f364860e027a1f49c6c19122cf58cbe59f72191',
  methodSha256: '742fcf1bf12868e355eadc3b58e0fde1061b3d029677b88b20113584a4fb4975',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
  pdfSha256: '1390a3931b05d38a37546f819f1e51b1a7c1b1212dfd7b0faf3ee97cd04d9583'
});
export const EXPECTED_CHEMISTRY_AUDIT = Object.freeze({
  questionsSha256: 'f5ac13609497596d69404db00ab2aa5b4ee4353380b783e251b0a323e9325c5f',
  methodSha256: 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
  pdfSha256: 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681'
});
export const EXPECTED_PHYSICS_AUDIT = Object.freeze({
  verifiedSha256: '53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903',
  judgmentSha256: '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2',
  modelsSha256: '2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9',
  pdfSha256: '22674a86ce1a120e8a9554de7a115228ce5b46ada1fb31cabb01db14a1dae80d'
});

const EXPECTED = Object.freeze({
  questions: 19,
  totalScore: 150,
  objectiveScore: 73,
  subjectiveScore: 77,
  objectiveCount: 14,
  subjectiveCount: 5,
  methodCards: 19,
  methodSchema: 'p209/method-card/v0.2'
});

const EXPECTED_PHYSICS = Object.freeze({
  questions: 15,
  totalScore: 100,
  objectiveScore: 40,
  subjectiveScore: 60,
  objectiveCount: 10,
  subjectiveCount: 5,
  singleCount: 7,
  multiCount: 3,
  timeLimitSeconds: 4500,
  figureDependent: 11,
  figureImages: 12,
  rubricCount: 17,
  methodCards: 15,
  methodSchema: 'p209/method-card/v0.2'
});

const EXPECTED_CHEMISTRY = Object.freeze({
  questions: 19,
  totalScore: 100,
  objectiveScore: 45,
  subjectiveScore: 55,
  objectiveCount: 15,
  subjectiveCount: 4,
  singleCount: 15,
  timeLimitSeconds: 4500,
  figureDependent: 14,
  figureImages: 19,
  rubricCount: 23,
  methodCards: 19
});

const EXPECTED_BIOLOGY = Object.freeze({
  questions: 22,
  totalScore: 100,
  objectiveScore: 36,
  subjectiveScore: 64,
  objectiveCount: 18,
  subjectiveCount: 4,
  singleCount: 18,
  timeLimitSeconds: 4500,
  figureDependent: 9,
  figureImages: 12,
  rubricCount: 18,
  methodCards: 22
});

const EXPECTED_ENGLISH = Object.freeze({
  questions: 67,
  totalScore: 150,
  objectiveScore: 110,
  subjectiveScore: 40,
  objectiveCount: 65,
  subjectiveCount: 2,
  singleCount: 55,
  fillCount: 10,
  essayCount: 2,
  timeLimitSeconds: 7200,
  materialGroups: 27,
  methodCards: 67,
  rubricCount: 8
});

const EXPECTED_CHINESE = Object.freeze({
  questions: 22,
  totalScore: 150,
  objectiveScore: 30,
  subjectiveScore: 120,
  objectiveCount: 10,
  subjectiveCount: 12,
  singleCount: 9,
  duanjuCount: 1,
  shortCount: 11,
  essayCount: 1,
  timeLimitSeconds: 9000,
  materialGroups: 5,
  methodCards: 22,
  rubricCount: 43
});

function readJsonFile(absPath) {
  if (!fs.existsSync(absPath)) return { ok: false, missing: true };
  try {
    const buffer = fs.readFileSync(absPath);
    return { ok: true, buffer, json: JSON.parse(buffer.toString('utf8').replace(/^\uFEFF/, '')) };
  } catch (error) {
    return { ok: false, error };
  }
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function buildMethodIndex(cards) {
  const index = new Map();
  for (const card of cards) {
    if (card && typeof card.questionId === 'string' && !index.has(card.questionId)) index.set(card.questionId, card);
  }
  return Object.fromEntries(index);
}

function validatePack(raw, methodRaw, methodSha256, questions) {
  const methodDoc = methodRaw && typeof methodRaw === 'object' ? methodRaw : {};
  const cards = Array.isArray(methodDoc.cards) ? methodDoc.cards : [];
  const methodById = buildMethodIndex(cards);
  const objective = questions.filter((item) => item && item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item && item.scoringMode === 'self-eval');
  const checks = {
    questionCount19: questions.length === EXPECTED.questions && raw.questionCount === EXPECTED.questions,
    score150: raw.totalScore === EXPECTED.totalScore && raw.objectiveScore === EXPECTED.objectiveScore && raw.subjectiveScore === EXPECTED.subjectiveScore,
    objective14: objective.length === EXPECTED.objectiveCount && raw.objectiveCount === EXPECTED.objectiveCount,
    subjective5: subjective.length === EXPECTED.subjectiveCount && raw.subjectiveCount === EXPECTED.subjectiveCount,
    questionShape: questions.every((item) => item && typeof item.id === 'string' && Number.isFinite(Number(item.maxScore)) && typeof item.scoringMode === 'string'),
    sourceHtmlHash: questions.every((item) => item.sourceHtmlSha256 === EXPECTED_SOURCE_HTML_SHA256),
    answersReady: questions.every((item) => item.hasAnswer === true && item.hasSolution === true && item.quality !== '待核'),
    methodSchema: methodDoc.schema === EXPECTED.methodSchema,
    methodCards19: cards.length === EXPECTED.methodCards && Object.keys(methodById).length === EXPECTED.methodCards && questions.every((item) => Boolean(methodById[item.id])),
    methodSha: methodSha256 === EXPECTED_METHOD_SHA256
  };
  return { cards, methodById, checks };
}

export function loadExamPack(workspace) {
  const examFile = readJsonFile(path.join(workspace, EXAM_REL_PATH));
  if (!examFile.ok) {
    const reason = examFile.missing
      ? 'M1 找不到 v8 数学整卷数据：' + EXAM_REL_PATH
      : 'M1 解析 v8 数据失败：' + examFile.error.message;
    return { ok: false, reason, source: EXAM_REL_PATH };
  }
  const methodFile = readJsonFile(path.join(workspace, METHOD_REL_PATH));
  if (!methodFile.ok) {
    const reason = methodFile.missing
      ? 'M1 找不到 v7 方法卡数据：' + METHOD_REL_PATH
      : 'M1 解析 v7 方法卡失败：' + methodFile.error.message;
    return { ok: false, reason, source: EXAM_REL_PATH };
  }
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const methodSha256 = sha256(methodFile.buffer);
  const { cards, methodById, checks } = validatePack(raw, methodFile.json, methodSha256, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 数据闸门未过：' + failed.join('、'), source: EXAM_REL_PATH, checks };
  const questionsSha256 = sha256(examFile.buffer);
  return {
    ok: true,
    source: EXAM_REL_PATH,
    methodPath: METHOD_REL_PATH,
    schema: raw.schema,
    subjectName: raw.subjectName,
    sourceTitle: raw.sourceTitle,
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    timeLimitSeconds: raw.timeLimitSeconds,
    questionCount: raw.questionCount,
    objectiveCount: raw.objectiveCount,
    subjectiveCount: raw.subjectiveCount,
    totalScore: raw.totalScore,
    objectiveScore: raw.objectiveScore,
    subjectiveScore: raw.subjectiveScore,
    questions,
    questionsSha256,
    methodSha256,
    methodCardCount: cards.length,
    methodCards: methodById,
    sourceHashes: { questionsSha256, sourceHtmlSha256: EXPECTED_SOURCE_HTML_SHA256, methodSha256 },
    checks
  };
}

function validatePhysicsPack(raw, digest, questions, methodDoc, methodSha256, methodCards, methodById) {
  const objective = questions.filter((item) => item && item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item && item.scoringMode === 'self-eval');
  const single = questions.filter((item) => item.scoringMode === 'single-exact');
  const multi = questions.filter((item) => item.scoringMode === 'multi-partial-v1');
  const dependent = questions.filter((item) => item.figure && item.figure.dependent === true);
  const figureItems = dependent.flatMap((item) => item.figure.items || []);
  const figureDataOk = figureItems.every((item) => typeof item.dataUri === 'string' && item.dataUri.startsWith('data:image/jpeg;base64,') && item.bytes > 0 && item.sha256 === sha256(Buffer.from(item.dataUri.split(',')[1], 'base64')));
  const audit = raw.sourceAudit || {};
  const checks = {
    questionCount15: questions.length === EXPECTED_PHYSICS.questions && raw.questionCount === EXPECTED_PHYSICS.questions,
    score100: raw.totalScore === EXPECTED_PHYSICS.totalScore && raw.objectiveScore === EXPECTED_PHYSICS.objectiveScore && raw.subjectiveScore === EXPECTED_PHYSICS.subjectiveScore,
    objective10: objective.length === EXPECTED_PHYSICS.objectiveCount && raw.objectiveCount === EXPECTED_PHYSICS.objectiveCount,
    subjective5: subjective.length === EXPECTED_PHYSICS.subjectiveCount && raw.subjectiveCount === EXPECTED_PHYSICS.subjectiveCount,
    modes: single.length === EXPECTED_PHYSICS.singleCount && multi.length === EXPECTED_PHYSICS.multiCount && subjective.every((item) => item.scoringMode === 'self-eval'),
    idSequence: questions.every((item, index) => item.id === 'GK2026-WL-' + String(index + 1).padStart(2, '0') && item.n === index + 1),
    answersReady: questions.every((item) => item.hasAnswer === true && item.hasSolution === true && item.quality !== '待核' && String(item.answer || '').length > 0 && String(item.solution || '').length > 0),
    timeLimit75: raw.timeLimitSeconds === EXPECTED_PHYSICS.timeLimitSeconds,
    figures: dependent.length === EXPECTED_PHYSICS.figureDependent && figureItems.length === EXPECTED_PHYSICS.figureImages && questions.filter((item) => !item.figure || item.figure.dependent !== true).every((item) => !item.figure || (item.figure.items || []).length === 0) && figureDataOk,
    rubrics: subjective.every((item) => Array.isArray(item.rubric) && item.rubric.length >= 2) && objective.every((item) => !item.rubric || item.rubric.length === 0) && questions.reduce((sum, item) => sum + (Array.isArray(item.rubric) ? item.rubric.length : 0), 0) === EXPECTED_PHYSICS.rubricCount,
    sourceAudit: audit.verifiedSha256 === EXPECTED_PHYSICS_AUDIT.verifiedSha256 && audit.judgmentSha256 === EXPECTED_PHYSICS_AUDIT.judgmentSha256 && audit.modelsSha256 === EXPECTED_PHYSICS_AUDIT.modelsSha256 && audit.pdfSha256 === EXPECTED_PHYSICS_AUDIT.pdfSha256,
    methodSchema: methodDoc && methodDoc.schema === EXPECTED_PHYSICS.methodSchema && methodDoc.subjectCode === 'WL',
    methodCards15: methodCards.length === EXPECTED_PHYSICS.methodCards && Object.keys(methodById).length === EXPECTED_PHYSICS.methodCards && questions.every((item) => Boolean(methodById[item.id])),
    methodCardsShape: methodCards.every((card) => card && card.id === 'M-WL-' + String(Number(String(card.questionId).slice(-2))).padStart(2, '0') && card.reviewStatus === 'draft' && Array.isArray(card.firstLook) && card.firstLook.length >= 2 && Array.isArray(card.toolChoices) && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && Array.isArray(card.thinking) && card.thinking.length >= 3 && Array.isArray(card.pitfalls) && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check),
    methodSha: methodSha256 === EXPECTED_PHYSICS_METHOD_SHA256,
    sourceHash: digest === EXPECTED_PHYSICS_SHA256
  };
  return { objective, subjective, checks };
}

export function loadPhysicsPack(workspace) {
  const examFile = readJsonFile(path.join(workspace, PHYSICS_EXAM_REL_PATH));
  if (!examFile.ok) {
    const reason = examFile.missing
      ? 'M1 找不到 v23 物理整卷数据：' + PHYSICS_EXAM_REL_PATH
      : 'M1 解析 v23 物理整卷数据失败：' + examFile.error.message;
    return { ok: false, reason, source: PHYSICS_EXAM_REL_PATH };
  }
  const methodFile = readJsonFile(path.join(workspace, PHYSICS_METHOD_REL_PATH));
  if (!methodFile.ok) {
    const reason = methodFile.missing
      ? 'M1 找不到 v32 物理方法卡数据：' + PHYSICS_METHOD_REL_PATH
      : 'M1 解析 v32 物理方法卡失败：' + methodFile.error.message;
    return { ok: false, reason, source: PHYSICS_EXAM_REL_PATH };
  }
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const methodDoc = methodFile.json && typeof methodFile.json === 'object' ? methodFile.json : {};
  const methodCards = Array.isArray(methodDoc.cards) ? methodDoc.cards : [];
  const methodById = buildMethodIndex(methodCards);
  const methodSha256 = sha256(methodFile.buffer);
  const digest = sha256(examFile.buffer);
  const { checks } = validatePhysicsPack(raw, digest, questions, methodDoc, methodSha256, methodCards, methodById);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 物理数据闸门未过：' + failed.join('、'), source: PHYSICS_EXAM_REL_PATH, checks };
  return {
    ok: true,
    source: PHYSICS_EXAM_REL_PATH,
    methodPath: PHYSICS_METHOD_REL_PATH,
    schema: raw.schema,
    subjectName: raw.subjectName,
    sourceTitle: raw.sourceTitle,
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    timeLimitSeconds: raw.timeLimitSeconds,
    questionCount: raw.questionCount,
    objectiveCount: raw.objectiveCount,
    subjectiveCount: raw.subjectiveCount,
    totalScore: raw.totalScore,
    objectiveScore: raw.objectiveScore,
    subjectiveScore: raw.subjectiveScore,
    questions,
    questionsSha256: digest,
    methodSha256,
    methodCardCount: methodCards.length,
    methodCards: methodById,
    sourceHashes: {
      questionsSha256: digest,
      sourceHtmlSha256: '',
      methodSha256,
      verifiedSha256: raw.sourceAudit.verifiedSha256,
      judgmentSha256: raw.sourceAudit.judgmentSha256,
      modelsSha256: raw.sourceAudit.modelsSha256,
      pdfSha256: raw.sourceAudit.pdfSha256
    },
    checks
  };
}

function validateChemistryPack(raw, digest, questions) {
  const methods = raw && raw.methodCards && typeof raw.methodCards === 'object' && !Array.isArray(raw.methodCards) ? raw.methodCards : {};
  const cards = Object.values(methods);
  const objective = questions.filter((item) => item && item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item && item.scoringMode === 'self-eval');
  const single = questions.filter((item) => item.scoringMode === 'single-exact');
  const figureItems = questions.flatMap((item) => (item && item.figure && Array.isArray(item.figure.items) ? item.figure.items : []));
  const rubricTotal = questions.reduce((sum, item) => sum + (Array.isArray(item.rubric) ? item.rubric.length : 0), 0);
  const expectedRubrics = { 'GK2026-HX-16': 6, 'GK2026-HX-17': 7, 'GK2026-HX-18': 6, 'GK2026-HX-19': 4 };
  const audit = raw && raw.sourceAudit && typeof raw.sourceAudit === 'object' ? raw.sourceAudit : {};
  const byN = new Map(questions.map((item) => [item.n, item]));
  const tableOk = [4, 13].every((n) => {
    const item = byN.get(n);
    return item && Array.isArray(item.options) && item.options.length === 4 && item.options.every((opt, index) => opt.key === 'ABCD'[index] && opt.text === opt.key) && !item.stem.includes('|');
  });
  const checks = {
    schema: raw.schema === 'p209-chemistry-exam-pack/v1',
    questionCount19: questions.length === EXPECTED_CHEMISTRY.questions && raw.questionCount === EXPECTED_CHEMISTRY.questions,
    score100: raw.totalScore === EXPECTED_CHEMISTRY.totalScore && raw.objectiveScore === EXPECTED_CHEMISTRY.objectiveScore && raw.subjectiveScore === EXPECTED_CHEMISTRY.subjectiveScore,
    objective15: objective.length === EXPECTED_CHEMISTRY.objectiveCount && raw.objectiveCount === EXPECTED_CHEMISTRY.objectiveCount,
    subjective4: subjective.length === EXPECTED_CHEMISTRY.subjectiveCount && raw.subjectiveCount === EXPECTED_CHEMISTRY.subjectiveCount,
    modes: single.length === EXPECTED_CHEMISTRY.singleCount && objective.every((item) => item.scoringMode === 'single-exact') && subjective.every((item) => item.scoringMode === 'self-eval'),
    idSequence: questions.every((item, index) => item.id === 'GK2026-HX-' + String(index + 1).padStart(2, '0') && item.n === index + 1),
    answersReady: questions.every((item) => item.quality !== '待核' && item.hasAnswer === true && item.hasSolution === true && String(item.answer || '').length > 0 && String(item.solution || '').length > 20),
    timeLimit75: raw.timeLimitSeconds === EXPECTED_CHEMISTRY.timeLimitSeconds,
    rubrics: subjective.every((item) => Array.isArray(item.rubric) && item.rubric.length >= 2 && item.rubric.every((line) => typeof line === 'string' && line.length > 1)) && objective.every((item) => Array.isArray(item.rubric) && item.rubric.length === 0) && rubricTotal === EXPECTED_CHEMISTRY.rubricCount && Object.entries(expectedRubrics).every(([id, count]) => {
      const target = questions.find((item) => item.id === id);
      return target && target.rubric.length === count;
    }),
    methodCards19: cards.length === EXPECTED_CHEMISTRY.methodCards && Object.keys(methods).length === EXPECTED_CHEMISTRY.methodCards && questions.every((item) => {
      const card = methods[item.id];
      return card && card.questionId === item.id && card.id === item.methodCardId && card.reviewStatus === 'draft' && Array.isArray(card.firstLook) && card.firstLook.length >= 2 && Array.isArray(card.toolChoices) && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && Array.isArray(card.thinking) && card.thinking.length >= 3 && Array.isArray(card.pitfalls) && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check;
    }),
    figures14x19: raw.figureDependentCount === EXPECTED_CHEMISTRY.figureDependent && raw.figureImageCount === EXPECTED_CHEMISTRY.figureImages && questions.filter((item) => item.figure && item.figure.dependent).length === EXPECTED_CHEMISTRY.figureDependent && figureItems.length === EXPECTED_CHEMISTRY.figureImages && questions.every((item) => item.figureDependent === item.figure.dependent),
    figuresEmbedded: figureItems.every((item) => typeof item.dataUri === 'string' && item.dataUri.startsWith('data:image/jpeg;base64,') && item.bytes > 5000 && item.label && sha256(Buffer.from(item.dataUri.split(',')[1], 'base64')) === item.sha256) && questions.every((item) => item.figure.pdfSha256 === EXPECTED_CHEMISTRY_AUDIT.pdfSha256),
    textCleaned: questions.every((item) => !/（见图|见图：/.test(item.stem) && !item.stem.includes('|') && Array.isArray(item.options) && item.options.every((opt) => !/（见图|见图：/.test(String(opt.text)) && !String(opt.text).includes('|'))) && tableOk && byN.get(17).stem.includes('结构简式如图'),
    sourceHash: digest === EXPECTED_CHEMISTRY_SHA256,
    sourceAudit: audit.questionsSha256 === EXPECTED_CHEMISTRY_AUDIT.questionsSha256 && audit.methodSha256 === EXPECTED_CHEMISTRY_AUDIT.methodSha256 && audit.judgmentSha256 === EXPECTED_CHEMISTRY_AUDIT.judgmentSha256 && audit.modelsSha256 === EXPECTED_CHEMISTRY_AUDIT.modelsSha256 && audit.pdfSha256 === EXPECTED_CHEMISTRY_AUDIT.pdfSha256
  };
  return { cards, checks };
}

export function loadChemistryPack(workspace) {
  const examFile = readJsonFile(path.join(workspace, CHEMISTRY_EXAM_REL_PATH));
  if (!examFile.ok) {
    const reason = examFile.missing
      ? 'M1 找不到 v25 化学整卷数据：' + CHEMISTRY_EXAM_REL_PATH
      : 'M1 解析 v25 化学整卷数据失败：' + examFile.error.message;
    return { ok: false, reason, source: CHEMISTRY_EXAM_REL_PATH };
  }
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const digest = sha256(examFile.buffer);
  const { cards, checks } = validateChemistryPack(raw, digest, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 化学数据闸门未过：' + failed.join('、'), source: CHEMISTRY_EXAM_REL_PATH, checks };
  const audit = raw.sourceAudit || {};
  return {
    ok: true,
    source: CHEMISTRY_EXAM_REL_PATH,
    methodPath: audit.methodPath || '',
    schema: raw.schema,
    subject: raw.subject,
    subjectName: raw.subjectName,
    sourceTitle: raw.sourceTitle,
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    timeLimitSeconds: raw.timeLimitSeconds,
    questionCount: raw.questionCount,
    objectiveCount: raw.objectiveCount,
    subjectiveCount: raw.subjectiveCount,
    totalScore: raw.totalScore,
    objectiveScore: raw.objectiveScore,
    subjectiveScore: raw.subjectiveScore,
    figureDependentCount: raw.figureDependentCount,
    figureImageCount: raw.figureImageCount,
    questions,
    questionsSha256: digest,
    methodSha256: audit.methodSha256 || '',
    methodCardCount: cards.length,
    methodCards: raw.methodCards,
    sourceHashes: {
      questionsSha256: digest,
      methodSha256: audit.methodSha256 || '',
      pdfSha256: audit.pdfSha256 || '',
      judgmentSha256: audit.judgmentSha256 || '',
      modelsSha256: audit.modelsSha256 || ''
    },
    checks
  };
}

function validateBiologyPack(raw, digest, questions) {
  const methods = raw && raw.methodCards && typeof raw.methodCards === 'object' && !Array.isArray(raw.methodCards) ? raw.methodCards : {};
  const cards = Object.values(methods);
  const objective = questions.filter((item) => item && item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item && item.scoringMode === 'self-eval');
  const single = questions.filter((item) => item.scoringMode === 'single-exact');
  const figureItems = questions.flatMap((item) => (item && item.figure && Array.isArray(item.figure.items) ? item.figure.items : []));
  const rubricTotal = questions.reduce((sum, item) => sum + (Array.isArray(item.rubric) ? item.rubric.length : 0), 0);
  const expectedRubrics = { 'GK2026-SW-19': 5, 'GK2026-SW-20': 4, 'GK2026-SW-21': 4, 'GK2026-SW-22': 5 };
  const audit = raw && raw.sourceAudit && typeof raw.sourceAudit === 'object' ? raw.sourceAudit : {};
  const byN = new Map(questions.map((item) => [item.n, item]));
  const tableFigures = [7, 15, 17].every((n) => {
    const item = byN.get(n);
    return item && item.figure && item.figure.dependent === true && Array.isArray(item.figure.items) && item.figure.items.length === 1 && !item.stem.includes('|') && item.options.every((opt) => !String(opt.text).includes('|'));
  });
  const checks = {
    schema: raw.schema === 'p209-biology-exam-pack/v1',
    questionCount22: questions.length === EXPECTED_BIOLOGY.questions && raw.questionCount === EXPECTED_BIOLOGY.questions,
    score100: raw.totalScore === EXPECTED_BIOLOGY.totalScore && raw.objectiveScore === EXPECTED_BIOLOGY.objectiveScore && raw.subjectiveScore === EXPECTED_BIOLOGY.subjectiveScore,
    objective18: objective.length === EXPECTED_BIOLOGY.objectiveCount && raw.objectiveCount === EXPECTED_BIOLOGY.objectiveCount,
    subjective4: subjective.length === EXPECTED_BIOLOGY.subjectiveCount && raw.subjectiveCount === EXPECTED_BIOLOGY.subjectiveCount,
    modes: single.length === EXPECTED_BIOLOGY.singleCount && objective.every((item) => item.scoringMode === 'single-exact') && subjective.every((item) => item.scoringMode === 'self-eval'),
    idSequence: questions.every((item, index) => item.id === 'GK2026-SW-' + String(index + 1).padStart(2, '0') && item.n === index + 1),
    answersReady: questions.every((item) => item.quality !== '待核' && item.hasAnswer === true && item.hasSolution === true && String(item.answer || '').length > 0 && String(item.solution || '').length > 20),
    timeLimit75: raw.timeLimitSeconds === EXPECTED_BIOLOGY.timeLimitSeconds,
    rubrics: subjective.every((item) => Array.isArray(item.rubric) && item.rubric.length >= 2 && item.rubric.every((line) => typeof line === 'string' && line.length >= 1)) && objective.every((item) => Array.isArray(item.rubric) && item.rubric.length === 0) && rubricTotal === EXPECTED_BIOLOGY.rubricCount && Object.entries(expectedRubrics).every(([id, count]) => {
      const target = questions.find((item) => item.id === id);
      return target && target.rubric.length === count;
    }),
    methodCards22: cards.length === EXPECTED_BIOLOGY.methodCards && Object.keys(methods).length === EXPECTED_BIOLOGY.methodCards && questions.every((item) => {
      const card = methods[item.id];
      return card && card.questionId === item.id && card.id === item.methodCardId && card.reviewStatus === 'draft' && Array.isArray(card.firstLook) && card.firstLook.length >= 3 && Array.isArray(card.toolChoices) && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && Array.isArray(card.thinking) && card.thinking.length >= 3 && Array.isArray(card.pitfalls) && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check;
    }),
    figures9x12: raw.figureDependentCount === EXPECTED_BIOLOGY.figureDependent && raw.figureImageCount === EXPECTED_BIOLOGY.figureImages && questions.filter((item) => item.figure && item.figure.dependent).length === EXPECTED_BIOLOGY.figureDependent && figureItems.length === EXPECTED_BIOLOGY.figureImages && questions.every((item) => item.figureDependent === item.figure.dependent),
    figuresEmbedded: figureItems.every((item) => typeof item.dataUri === 'string' && item.dataUri.startsWith('data:image/jpeg;base64,') && item.bytes > 1000 && item.label && sha256(Buffer.from(item.dataUri.split(',')[1], 'base64')) === item.sha256) && questions.every((item) => item.figure.pdfSha256 === EXPECTED_BIOLOGY_AUDIT.pdfSha256),
    textCleaned: questions.every((item) => !/（见图|见图：/.test(item.stem) && !item.stem.includes('|') && Array.isArray(item.options) && item.options.every((opt) => !/（见图|见图：/.test(String(opt.text)) && !String(opt.text).includes('|'))) && !byN.get(10).stem.includes('净光合速率') && /图\s*1/.test(byN.get(19).stem) && /图\s*2/.test(byN.get(19).stem) && /图\s*3/.test(byN.get(19).stem) && /图\s*1/.test(byN.get(22).stem) && /图\s*2/.test(byN.get(22).stem),
    tableFigures,
    sourceHash: digest === EXPECTED_BIOLOGY_SHA256,
    sourceAudit: audit.questionsSha256 === EXPECTED_BIOLOGY_AUDIT.questionsSha256 && audit.methodSha256 === EXPECTED_BIOLOGY_AUDIT.methodSha256 && audit.judgmentSha256 === EXPECTED_BIOLOGY_AUDIT.judgmentSha256 && audit.modelsSha256 === EXPECTED_BIOLOGY_AUDIT.modelsSha256 && audit.pdfSha256 === EXPECTED_BIOLOGY_AUDIT.pdfSha256,
    figureManifest: audit.figureManifestSha256 === '9259051a2e9de9597c8210e3a0dd36a1a5dc58d1978fbe7dd5ab50e5aed3f7b7'
  };
  return { cards, checks };
}

export function loadBiologyPack(workspace) {
  const examFile = readJsonFile(path.join(workspace, BIOLOGY_EXAM_REL_PATH));
  if (!examFile.ok) {
    const reason = examFile.missing
      ? 'M1 找不到 v27 生物整卷数据：' + BIOLOGY_EXAM_REL_PATH
      : 'M1 解析 v27 生物整卷数据失败：' + examFile.error.message;
    return { ok: false, reason, source: BIOLOGY_EXAM_REL_PATH };
  }
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const digest = sha256(examFile.buffer);
  const { cards, checks } = validateBiologyPack(raw, digest, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 生物数据闸门未过：' + failed.join('、'), source: BIOLOGY_EXAM_REL_PATH, checks };
  const audit = raw.sourceAudit || {};
  const cleanQuestions = questions.map((item) => {
    if (!item || !item.figure || typeof item.figure !== 'object') return item;
    const { pdfUrl, ...figure } = item.figure;
    return { ...item, figure };
  });
  return {
    ok: true,
    source: BIOLOGY_EXAM_REL_PATH,
    methodPath: audit.methodPath || '',
    schema: raw.schema,
    subject: raw.subject,
    subjectName: raw.subjectName,
    sourceTitle: raw.sourceTitle,
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    timeLimitSeconds: raw.timeLimitSeconds,
    questionCount: raw.questionCount,
    objectiveCount: raw.objectiveCount,
    subjectiveCount: raw.subjectiveCount,
    totalScore: raw.totalScore,
    objectiveScore: raw.objectiveScore,
    subjectiveScore: raw.subjectiveScore,
    figureDependentCount: raw.figureDependentCount,
    figureImageCount: raw.figureImageCount,
    questions: cleanQuestions,
    questionsSha256: digest,
    methodSha256: audit.methodSha256 || '',
    methodCardCount: cards.length,
    methodCards: raw.methodCards,
    sourceHashes: {
      questionsSha256: digest,
      methodSha256: audit.methodSha256 || '',
      pdfSha256: audit.pdfSha256 || '',
      judgmentSha256: audit.judgmentSha256 || '',
      modelsSha256: audit.modelsSha256 || '',
      figureManifestSha256: audit.figureManifestSha256 || ''
    },
    checks
  };
}

function validateEnglishPack(raw, digest, questions) {
  const methods = raw && raw.methodCards && typeof raw.methodCards === 'object' && !Array.isArray(raw.methodCards) ? raw.methodCards : {};
  const cards = Object.values(methods);
  const groups = raw && Array.isArray(raw.materialGroups) ? raw.materialGroups : [];
  const objective = questions.filter((item) => item && item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item && item.scoringMode === 'self-eval');
  const single = questions.filter((item) => item.scoringMode === 'single-exact');
  const fill = questions.filter((item) => item.scoringMode === 'fill-normalized');
  const audit = raw && raw.sourceAudit && typeof raw.sourceAudit === 'object' ? raw.sourceAudit : {};
  const byN = new Map(questions.map((item) => [item.n, item]));
  const sectionExpect = { listening: [20, 30], reading: [15, 37.5], 'seven-five': [5, 12.5], cloze: [15, 15], grammar: [10, 15], writing: [2, 40] };
  const sectionOk = Object.entries(sectionExpect).every(([section, [count, score]]) => {
    const list = questions.filter((item) => item.section === section);
    return list.length === count && Math.abs(list.reduce((sum, item) => sum + item.maxScore, 0) - score) < 1e-9;
  });
  const groupByQuestion = new Map();
  let duplicateGroupQuestion = false;
  for (const group of groups) {
    for (const id of (Array.isArray(group.questionIds) ? group.questionIds : [])) {
      if (groupByQuestion.has(id)) duplicateGroupQuestion = true;
      groupByQuestion.set(id, group);
    }
  }
  const materialOk = groups.length === EXPECTED_ENGLISH.materialGroups && !duplicateGroupQuestion && groups.every((group) => group.id && group.label && String(group.passage || '').length > 20 && Array.isArray(group.questionIds) && group.questionIds.length >= 1) && questions.every((item) => {
    if (item.scoringMode === 'self-eval') return !item.passageGroup && !item.materialFirst;
    const group = groupByQuestion.get(item.id);
    return group && item.passageGroup === group.id && item.sourcePassage === group.passage && Boolean(item.materialFirst) === (group.questionIds[0] === item.id);
  }) && questions.filter((item) => item.materialFirst).length === EXPECTED_ENGLISH.materialGroups;
  const transcriptOk = questions.filter((item) => item.section === 'listening').every((item) => item.audioDependent === true && item.passageGroup.startsWith('listening-')) && questions.filter((item) => item.section !== 'listening').every((item) => item.audioDependent === false);
  const rubricTotal = questions.reduce((sum, item) => sum + (Array.isArray(item.rubric) ? item.rubric.length : 0), 0);
  const checks = {
    schema: raw.schema === 'p209-english-exam-pack/v1',
    questionCount67: questions.length === EXPECTED_ENGLISH.questions && raw.questionCount === EXPECTED_ENGLISH.questions,
    score150: raw.totalScore === EXPECTED_ENGLISH.totalScore && raw.objectiveScore === EXPECTED_ENGLISH.objectiveScore && raw.subjectiveScore === EXPECTED_ENGLISH.subjectiveScore,
    objective65: objective.length === EXPECTED_ENGLISH.objectiveCount && raw.objectiveCount === EXPECTED_ENGLISH.objectiveCount,
    subjective2: subjective.length === EXPECTED_ENGLISH.subjectiveCount && raw.subjectiveCount === EXPECTED_ENGLISH.subjectiveCount,
    modes: single.length === EXPECTED_ENGLISH.singleCount && fill.length === EXPECTED_ENGLISH.fillCount && subjective.length === EXPECTED_ENGLISH.essayCount && raw.singleCount === EXPECTED_ENGLISH.singleCount && raw.fillCount === EXPECTED_ENGLISH.fillCount && raw.essayCount === EXPECTED_ENGLISH.essayCount && objective.every((item) => item.scoringMode === 'single-exact' || item.scoringMode === 'fill-normalized'),
    idSequence: questions.every((item, index) => item.id === 'GK2026-YY-' + String(index + 1).padStart(2, '0') && item.n === index + 1),
    answersReady: questions.every((item) => item.quality !== '待核' && item.hasAnswer === true && item.hasSolution === true && String(item.answer || '').length > 0 && String(item.solution || '').length > 20),
    timeLimit120: raw.timeLimitSeconds === EXPECTED_ENGLISH.timeLimitSeconds,
    sections: sectionOk,
    optionsReady: single.every((item) => Array.isArray(item.options) && item.options.length >= 3 && item.options.every((opt) => opt.key && String(opt.text || '').trim().length > 0)) && byN.get(36).options.length === 7 && byN.get(36).options.map((opt) => opt.key).join('') === 'ABCDEFG',
    fillAccepted: fill.every((item) => Array.isArray(item.acceptedAnswers) && item.acceptedAnswers.length >= 1 && item.acceptedAnswers.every((value) => typeof value === 'string' && value.length > 0)) && byN.get(63).acceptedAnswers.join(',') === 'that,which',
    rubrics: subjective.every((item) => Array.isArray(item.rubric) && item.rubric.length === 4 && item.rubric.every((line) => typeof line === 'string' && line.length >= 8)) && objective.every((item) => Array.isArray(item.rubric) && item.rubric.length === 0) && rubricTotal === EXPECTED_ENGLISH.rubricCount,
    materialGroups: materialOk && raw.materialGroupCount === EXPECTED_ENGLISH.materialGroups,
    listeningTranscripts: transcriptOk,
    methodCards67: cards.length === EXPECTED_ENGLISH.methodCards && Object.keys(methods).length === EXPECTED_ENGLISH.methodCards && questions.every((item) => {
      const card = methods[item.id];
      return card && card.questionId === item.id && card.id === item.methodCardId && card.reviewStatus === 'draft' && Array.isArray(card.firstLook) && card.firstLook.length >= 2 && Array.isArray(card.toolChoices) && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && Array.isArray(card.thinking) && card.thinking.length >= 3 && Array.isArray(card.pitfalls) && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check;
    }),
    noExternalUrl: !/https?:\/\//.test(JSON.stringify(raw)),
    sourceHash: digest === EXPECTED_ENGLISH_SHA256,
    sourceAudit: audit.questionsSha256 === EXPECTED_ENGLISH_AUDIT.questionsSha256 && audit.sourceHtmlSha256 === EXPECTED_ENGLISH_AUDIT.sourceHtmlSha256 && audit.methodSha256 === EXPECTED_ENGLISH_AUDIT.methodSha256 && audit.judgmentSha256 === EXPECTED_ENGLISH_AUDIT.judgmentSha256 && audit.modelsSha256 === EXPECTED_ENGLISH_AUDIT.modelsSha256
  };
  return { cards, checks };
}

export function loadEnglishPack(workspace) {
  const examFile = readJsonFile(path.join(workspace, ENGLISH_EXAM_REL_PATH));
  if (!examFile.ok) {
    const reason = examFile.missing
      ? 'M1 找不到 v28 英语整卷数据：' + ENGLISH_EXAM_REL_PATH
      : 'M1 解析 v28 英语整卷数据失败：' + examFile.error.message;
    return { ok: false, reason, source: ENGLISH_EXAM_REL_PATH };
  }
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const digest = sha256(examFile.buffer);
  const { cards, checks } = validateEnglishPack(raw, digest, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 英语数据闸门未过：' + failed.join('、'), source: ENGLISH_EXAM_REL_PATH, checks };
  const audit = raw.sourceAudit || {};
  return {
    ok: true,
    source: ENGLISH_EXAM_REL_PATH,
    methodPath: audit.methodPath || '',
    schema: raw.schema,
    subject: raw.subject,
    subjectName: raw.subjectName,
    sourceTitle: raw.sourceTitle,
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    timeLimitSeconds: raw.timeLimitSeconds,
    questionCount: raw.questionCount,
    objectiveCount: raw.objectiveCount,
    subjectiveCount: raw.subjectiveCount,
    totalScore: raw.totalScore,
    objectiveScore: raw.objectiveScore,
    subjectiveScore: raw.subjectiveScore,
    materialGroupCount: raw.materialGroupCount,
    materialGroups: raw.materialGroups,
    questions,
    questionsSha256: digest,
    methodSha256: audit.methodSha256 || '',
    methodCardCount: cards.length,
    methodCards: raw.methodCards,
    sourceHashes: {
      questionsSha256: digest,
      sourceHtmlSha256: audit.sourceHtmlSha256 || '',
      methodSha256: audit.methodSha256 || '',
      judgmentSha256: audit.judgmentSha256 || '',
      modelsSha256: audit.modelsSha256 || ''
    },
    checks
  };
}

function validateChinesePack(raw, digest, questions) {
  const methods = raw && raw.methodCards && typeof raw.methodCards === 'object' && !Array.isArray(raw.methodCards) ? raw.methodCards : {};
  const cards = Object.values(methods);
  const groups = raw && Array.isArray(raw.materialGroups) ? raw.materialGroups : [];
  const objective = questions.filter((item) => item && item.scoringMode !== 'self-eval');
  const subjective = questions.filter((item) => item && item.scoringMode === 'self-eval');
  const single = questions.filter((item) => item.scoringMode === 'single-exact');
  const duanju = questions.filter((item) => item.scoringMode === 'multi-exact');
  const short = subjective.filter((item) => item.kind === 'short');
  const essay = subjective.filter((item) => item.kind === 'essay');
  const audit = raw && raw.sourceAudit && typeof raw.sourceAudit === 'object' ? raw.sourceAudit : {};
  const byN = new Map(questions.map((item) => [item.n, item]));
  const sectionExpect = { 'info-reading': [5, 19], 'literary-reading': [4, 20], 'classical-reading': [5, 20], poetry: [3, 15], language: [4, 16], writing: [1, 60] };
  const sectionOk = Object.entries(sectionExpect).every(([section, [count, score]]) => {
    const list = questions.filter((item) => item.section === section);
    return list.length === count && Math.abs(list.reduce((sum, item) => sum + item.maxScore, 0) - score) < 1e-9;
  });
  const expectedRubrics = { 'GK2026-YW-04': 3, 'GK2026-YW-05': 3, 'GK2026-YW-08': 3, 'GK2026-YW-09': 4, 'GK2026-YW-13': 4, 'GK2026-YW-14': 3, 'GK2026-YW-16': 3, 'GK2026-YW-17': 4, 'GK2026-YW-18': 4, 'GK2026-YW-20': 4, 'GK2026-YW-21': 4, 'GK2026-YW-22': 4 };
  const rubricTotal = questions.reduce((sum, item) => sum + (Array.isArray(item.rubric) ? item.rubric.length : 0), 0);
  const groupByQuestion = new Map();
  let duplicateGroupQuestion = false;
  for (const group of groups) {
    for (const id of (Array.isArray(group.questionIds) ? group.questionIds : [])) {
      if (groupByQuestion.has(id)) duplicateGroupQuestion = true;
      groupByQuestion.set(id, group);
    }
  }
  const materialOk = groups.length === EXPECTED_CHINESE.materialGroups && !duplicateGroupQuestion && groups.every((group) => group.id && group.label && String(group.passage || '').length >= 60 && Array.isArray(group.questionIds) && group.questionIds.length >= 1) && questions.filter((item) => item.kind !== 'essay').every((item) => {
    const group = groupByQuestion.get(item.id);
    return group && item.passageGroup === group.id && item.sourcePassage === group.passage && Boolean(item.materialFirst) === (group.questionIds[0] === item.id);
  }) && questions.filter((item) => item.kind === 'essay').every((item) => item.passageGroup === '' && item.materialFirst === false) && questions.filter((item) => item.materialFirst).length === EXPECTED_CHINESE.materialGroups;
  const checks = {
    schema: raw.schema === 'p209-chinese-exam-pack/v1',
    questionCount22: questions.length === EXPECTED_CHINESE.questions && raw.questionCount === EXPECTED_CHINESE.questions,
    score150: raw.totalScore === EXPECTED_CHINESE.totalScore && raw.objectiveScore === EXPECTED_CHINESE.objectiveScore && raw.subjectiveScore === EXPECTED_CHINESE.subjectiveScore,
    objective10: objective.length === EXPECTED_CHINESE.objectiveCount && raw.objectiveCount === EXPECTED_CHINESE.objectiveCount,
    subjective12: subjective.length === EXPECTED_CHINESE.subjectiveCount && raw.subjectiveCount === EXPECTED_CHINESE.subjectiveCount,
    modes: single.length === EXPECTED_CHINESE.singleCount && duanju.length === EXPECTED_CHINESE.duanjuCount && short.length === EXPECTED_CHINESE.shortCount && essay.length === EXPECTED_CHINESE.essayCount && raw.singleCount === EXPECTED_CHINESE.singleCount && raw.duanjuCount === EXPECTED_CHINESE.duanjuCount && raw.shortCount === EXPECTED_CHINESE.shortCount && raw.essayCount === EXPECTED_CHINESE.essayCount && objective.every((item) => item.scoringMode === 'single-exact' || item.scoringMode === 'multi-exact') && subjective.every((item) => item.scoringMode === 'self-eval'),
    idSequence: questions.every((item, index) => item.id === 'GK2026-YW-' + String(index + 1).padStart(2, '0') && item.n === index + 1),
    answersReady: questions.every((item) => item.quality !== '待核' && item.hasAnswer === true && item.hasSolution === true && String(item.answer || '').length > 0 && String(item.solution || '').length > 20),
    timeLimit150: raw.timeLimitSeconds === EXPECTED_CHINESE.timeLimitSeconds,
    sections: sectionOk,
    optionsReady: single.every((item) => Array.isArray(item.options) && item.options.length === 4 && item.options.map((opt) => opt.key).join('') === 'ABCD' && item.options.every((opt) => String(opt.text || '').trim().length > 0)) && byN.get(10).options.length === 8 && byN.get(10).options.map((opt) => opt.key).join('') === 'ABCDEFGH',
    duanjuSemantics: byN.get(10).kind === 'duanju' && byN.get(10).scoringMode === 'multi-exact' && byN.get(10).answer.replace(/[^A-Z]/g, '') === 'BEH' && (byN.get(10).acceptedLetters || []).join('') === 'BEH',
    rubrics: subjective.every((item) => Array.isArray(item.rubric) && item.rubric.length >= 2 && item.rubric.every((line) => typeof line === 'string' && line.length >= 8)) && objective.every((item) => Array.isArray(item.rubric) && item.rubric.length === 0) && rubricTotal === EXPECTED_CHINESE.rubricCount && Object.entries(expectedRubrics).every(([id, count]) => {
      const target = questions.find((item) => item.id === id);
      return target && target.rubric.length === count;
    }) && byN.get(22).kind === 'essay',
    materialGroups: materialOk && raw.materialGroupCount === EXPECTED_CHINESE.materialGroups,
    methodCards22: cards.length === EXPECTED_CHINESE.methodCards && Object.keys(methods).length === EXPECTED_CHINESE.methodCards && questions.every((item) => {
      const card = methods[item.id];
      return card && card.questionId === item.id && card.id === item.methodCardId && card.reviewStatus === 'draft' && Array.isArray(card.firstLook) && card.firstLook.length >= 2 && Array.isArray(card.toolChoices) && card.toolChoices.length === 4 && card.toolChoices.filter((choice) => choice.correct).length === 1 && Array.isArray(card.thinking) && card.thinking.length >= 3 && Array.isArray(card.pitfalls) && card.pitfalls.length >= 1 && card.answer && card.answer.form && card.answer.check;
    }),
    noExternalUrl: !/https?:\/\//.test(JSON.stringify(raw)),
    sourceHash: digest === EXPECTED_CHINESE_SHA256,
    sourceAudit: audit.questionsSha256 === EXPECTED_CHINESE_AUDIT.questionsSha256 && audit.sourceHtmlSha256 === EXPECTED_CHINESE_AUDIT.sourceHtmlSha256 && audit.methodSha256 === EXPECTED_CHINESE_AUDIT.methodSha256 && audit.judgmentSha256 === EXPECTED_CHINESE_AUDIT.judgmentSha256 && audit.modelsSha256 === EXPECTED_CHINESE_AUDIT.modelsSha256
  };
  return { cards, checks };
}

export function loadChinesePack(workspace) {
  const examFile = readJsonFile(path.join(workspace, CHINESE_EXAM_REL_PATH));
  if (!examFile.ok) {
    const reason = examFile.missing
      ? 'M1 找不到 v29 语文整卷数据：' + CHINESE_EXAM_REL_PATH
      : 'M1 解析 v29 语文整卷数据失败：' + examFile.error.message;
    return { ok: false, reason, source: CHINESE_EXAM_REL_PATH };
  }
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const digest = sha256(examFile.buffer);
  const { cards, checks } = validateChinesePack(raw, digest, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 语文数据闸门未过：' + failed.join('、'), source: CHINESE_EXAM_REL_PATH, checks };
  const audit = raw.sourceAudit || {};
  return {
    ok: true,
    source: CHINESE_EXAM_REL_PATH,
    methodPath: audit.methodPath || '',
    schema: raw.schema,
    subject: raw.subject,
    subjectName: raw.subjectName,
    sourceTitle: raw.sourceTitle,
    baseDate: raw.baseDate,
    examDate: raw.examDate,
    reviewDueDate: raw.reviewDueDate,
    reviewNextDueAfterPass: raw.reviewNextDueAfterPass,
    timeLimitSeconds: raw.timeLimitSeconds,
    questionCount: raw.questionCount,
    objectiveCount: raw.objectiveCount,
    subjectiveCount: raw.subjectiveCount,
    totalScore: raw.totalScore,
    objectiveScore: raw.objectiveScore,
    subjectiveScore: raw.subjectiveScore,
    singleCount: raw.singleCount,
    duanjuCount: raw.duanjuCount,
    shortCount: raw.shortCount,
    essayCount: raw.essayCount,
    materialGroupCount: raw.materialGroupCount,
    materialGroups: raw.materialGroups,
    questions,
    questionsSha256: digest,
    methodSha256: audit.methodSha256 || '',
    methodCardCount: cards.length,
    methodCards: raw.methodCards,
    sourceHashes: {
      questionsSha256: digest,
      sourceHtmlSha256: audit.sourceHtmlSha256 || '',
      methodSha256: audit.methodSha256 || '',
      judgmentSha256: audit.judgmentSha256 || '',
      modelsSha256: audit.modelsSha256 || ''
    },
    checks
  };
}

export function loadHb016Sample(workspace) {
  const schemasDir = path.join(workspace, HB016_SCHEMAS_REL_DIR);
  const sampleDir = path.join(schemasDir, 'hb-016-2024-chem');
  const manifestPath = path.join(sampleDir, 'manifest.json');
  const checks = {};
  const readText = (absPath) => {
    if (!fs.existsSync(absPath)) return { ok: false, missing: true };
    try {
      return { ok: true, buffer: fs.readFileSync(absPath) };
    } catch (error) {
      return { ok: false, error };
    }
  };
  const readPinned = (relPath, expected) => {
    const absPath = path.join(schemasDir, relPath);
    const file = readText(absPath);
    if (!file.ok) return { ok: false, missing: Boolean(file.missing), error: file.error, absPath, text: null, json: null };
    const digest = sha256(file.buffer);
    const bytesOk = !expected || (file.buffer.length === expected.bytes && digest === expected.sha256);
    let json = null;
    try {
      json = JSON.parse(file.buffer.toString('utf8'));
    } catch (error) {
      return { ok: false, absPath, buffer: file.buffer, sha256: digest, bytes: file.buffer.length, bytesOk, parseError: error, json: null };
    }
    return { ok: true, absPath, buffer: file.buffer, sha256: digest, bytes: file.buffer.length, bytesOk, json, text: file.buffer.toString('utf8') };
  };
  const manifestFile = readText(manifestPath);
  checks.manifestPresent = manifestFile.ok;
  checks.manifestSha256 = manifestFile.ok && sha256(manifestFile.buffer) === EXPECTED_HB016_MANIFEST_SHA256;
  if (!manifestFile.ok) return { ok: false, reason: 'M1 找不到 HB-016 正式样板 manifest：' + HB016_SAMPLE_REL_DIR + '/manifest.json', checks };
  let manifest = null;
  try {
    manifest = JSON.parse(manifestFile.buffer.toString('utf8'));
  } catch (error) {
    return { ok: false, reason: 'M1 解析 HB-016 正式样板 manifest 失败：' + error.message, checks };
  }
  checks.manifestIdentity = manifest && manifest.schema === 'p209/hb-016-formal-sample/v1' && manifest.formalStatus === 'formal' && manifest.sampleId === 'HB-016-2024-chem' && manifest.stage === 'first-formal-sample-hb-016-only' && manifest.manifestVersion === '2.0.0-formal';
  const schemaSpecs = manifest && manifest.schemas ? manifest.schemas : {};
  const artifactSpecs = manifest && manifest.artifacts ? manifest.artifacts : {};
  const compatSpec = manifest && manifest.compatLayer ? manifest.compatLayer : {};
  const questionSchema = readPinned(schemaSpecs.questionSample ? schemaSpecs.questionSample.path : 'question-sample-v2.schema.json', schemaSpecs.questionSample);
  const examSchema = readPinned(schemaSpecs.examModel ? schemaSpecs.examModel.path : 'exam-model-v1.schema.json', schemaSpecs.examModel);
  const compatFile = readText(path.join(schemasDir, compatSpec.path || 'v1-compat.mjs'));
  const compatLayer = compatFile.ok ? { ok: true, sha256: sha256(compatFile.buffer), bytes: compatFile.buffer.length, bytesOk: compatFile.buffer.length === compatSpec.bytes && sha256(compatFile.buffer) === compatSpec.sha256 } : { ok: false, sha256: '', bytes: 0, bytesOk: false };
  checks.questionSchemaPinned = Boolean(questionSchema.ok && questionSchema.bytesOk);
  checks.examSchemaPinned = Boolean(examSchema.ok && examSchema.bytesOk);
  checks.compatLayerPinned = Boolean(compatLayer.ok && compatLayer.bytesOk);
  checks.questionSchemaIdentity = Boolean(questionSchema.json && questionSchema.json.$id === 'urn:p209:question-sample:v2:1' && questionSchema.json.properties && questionSchema.json.properties.schema && questionSchema.json.properties.schema.const === 'p209/question-sample/v2' && questionSchema.json.properties.version && questionSchema.json.properties.version.const === 'v2-formal-1' && questionSchema.json.properties.status && questionSchema.json.properties.status.const === 'formal' && questionSchema.json.$defs && questionSchema.json.$defs.schemaSpec && questionSchema.json.$defs.schemaSpec.properties && questionSchema.json.$defs.schemaSpec.properties.id && questionSchema.json.$defs.schemaSpec.properties.id.const === 'p209/question-sample/v2' && questionSchema.json.$defs.schemaSpec.properties.status && questionSchema.json.$defs.schemaSpec.properties.status.const === 'formal');
  checks.examSchemaIdentity = Boolean(examSchema.json && examSchema.json.$id === 'urn:p209:exam-model:v1:1' && examSchema.json.$defs && examSchema.json.$defs.source && examSchema.json.$defs.source.properties && examSchema.json.$defs.source.properties.schema && examSchema.json.$defs.source.properties.schema.const === 'p209/question-sample/v2' && examSchema.json.$defs.source.properties.version && examSchema.json.$defs.source.properties.version.const === 'v2-formal-1' && examSchema.json.$defs.source.properties.status && examSchema.json.$defs.source.properties.status.const === 'formal');
  const questionSample = readPinned(artifactSpecs.questionSample ? artifactSpecs.questionSample.path : '', artifactSpecs.questionSample);
  const v39 = readPinned(artifactSpecs.v39ExamModel ? artifactSpecs.v39ExamModel.path : '', artifactSpecs.v39ExamModel);
  const v40 = readPinned(artifactSpecs.v40ExamModel ? artifactSpecs.v40ExamModel.path : '', artifactSpecs.v40ExamModel);
  const sampleHtmlSpec = artifactSpecs.sampleHtml || {};
  const sampleHtmlFile = readText(path.join(schemasDir, sampleHtmlSpec.path || ''));
  const sampleHtmlDigest = sampleHtmlFile.ok ? sha256(sampleHtmlFile.buffer) : '';
  const sampleHtml = sampleHtmlFile.ok ? { ok: true, sha256: sampleHtmlDigest, bytes: sampleHtmlFile.buffer.length, bytesOk: sampleHtmlFile.buffer.length === sampleHtmlSpec.bytes && sampleHtmlDigest === sampleHtmlSpec.sha256, text: sampleHtmlFile.buffer.toString('utf8') } : { ok: false, sha256: '', bytes: 0, bytesOk: false, text: '' };
  checks.questionSamplePinned = Boolean(questionSample.ok && questionSample.bytesOk);
  checks.v39Pinned = Boolean(v39.ok && v39.bytesOk);
  checks.v40Pinned = Boolean(v40.ok && v40.bytesOk);
  checks.sampleHtmlPinned = Boolean(sampleHtml.ok && sampleHtml.bytesOk);
  const v2 = questionSample.json || {};
  const v39Doc = v39.json || {};
  const v40Doc = v40.json || {};
  const questions = Array.isArray(v2.questions) ? v2.questions : [];
  const objective = questions.filter((item) => item && item.answerKind === 'single-choice');
  const subjective = questions.filter((item) => item && item.answerKind === 'reference-answer');
  const answerSequence = objective.map((item) => String(item.answer || '')).join(',');
  const objectiveScore = objective.reduce((sum, item) => sum + Number(item.score || 0), 0);
  const subjectiveScore = subjective.reduce((sum, item) => sum + Number(item.score || 0), 0);
  const closure = manifest.closure || {};
  checks.questionSampleIdentity = v2.schema === 'p209/question-sample/v2' && v2.version === 'v2-formal-1' && v2.status === 'formal' && v2.schemaSpec && v2.schemaSpec.id === 'p209/question-sample/v2' && v2.schemaSpec.status === 'formal';
  checks.questionCounts = questions.length === 19 && questions.every((item, index) => item.question === index + 1) && objective.length === 15 && subjective.length === 4 && questions.reduce((sum, item) => sum + Number(item.score || 0), 0) === 100 && objectiveScore === 45 && subjectiveScore === 55;
  checks.answerKey = answerSequence === 'C,D,B,B,A,B,A,B,D,C,C,D,C,B,B' && answerSequence === closure.answerKey && v39Doc.exam && v39Doc.exam.answerKey === answerSequence && v40Doc.exam && v40Doc.exam.answerKey === answerSequence;
  checks.v39Closure = v39Doc.schema === 'p209/exam-model/v1' && v39Doc.source && v39Doc.source.schema === 'p209/question-sample/v2' && v39Doc.source.version === 'v2-formal-1' && v39Doc.source.status === 'formal' && v39Doc.source.dataSha256 === questionSample.sha256 && v39Doc.exam && v39Doc.exam.durationMinutes === 75 && v39Doc.exam.durationMs === 4500000 && v39Doc.exam.totalScore === 100 && v39Doc.exam.objectiveScore === 45 && v39Doc.exam.subjectiveScore === 55 && v39Doc.exam.objectiveCount === 15 && v39Doc.exam.subjectiveCount === 4 && Array.isArray(v39Doc.questions) && v39Doc.questions.length === 19;
  checks.v40Closure = v40Doc.schema === 'p209/exam-model/v1' && v40Doc.source && v40Doc.source.schema === 'p209/question-sample/v2' && v40Doc.source.version === 'v2-formal-1' && v40Doc.source.status === 'formal' && v40Doc.source.dataSha256 === questionSample.sha256 && v40Doc.exam && v40Doc.exam.durationMinutes === 75 && v40Doc.exam.durationMs === 4500000 && v40Doc.exam.totalScore === 100 && v40Doc.exam.objectiveScore === 45 && v40Doc.exam.subjectiveScore === 55 && v40Doc.exam.objectiveCount === 15 && v40Doc.exam.subjectiveCount === 4 && v40Doc.exam.review && v40Doc.exam.review.rule === 'R2_RELEARN' && v40Doc.exam.review.dueOffsetHours === 24 && v40Doc.exam.review.storage === 'localStorage-only' && Array.isArray(v40Doc.questions) && v40Doc.questions.length === 19;
  const htmlText = sampleHtml.text || '';
  checks.sampleHtmlFormal = Boolean(sampleHtml.ok && htmlText.includes('v2-split 正式样板') && htmlText.includes('R2_RELEARN') && htmlText.includes('回炉复测') && htmlText.includes('75:00') && !htmlText.includes('隔离') && !htmlText.includes('candidate') && htmlText.includes('p209/question-sample/v2 · v2-formal-1 · formal'));
  checks.sampleHtmlAssets = htmlText.includes('src="assets/001.jpg"') && htmlText.includes('src="assets/325.jpg"');
  const assetsDir = path.join(sampleDir, 'assets');
  let assetNames = [];
  try {
    assetNames = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).filter((name) => fs.statSync(path.join(assetsDir, name)).isFile()).sort() : [];
  } catch (error) {
    assetNames = [];
  }
  const assetLines = assetNames.map((name) => {
    const buffer = fs.readFileSync(path.join(assetsDir, name));
    return name + ':' + buffer.length + ':' + sha256(buffer);
  });
  const assetBytes = assetLines.reduce((sum, line) => sum + Number(line.split(':')[1]), 0);
  const assetDigest = sha256(Buffer.from(assetLines.join('\n'), 'utf8'));
  const assetSpec = artifactSpecs.assets || {};
  checks.assetsPinned = assetNames.length === 325 && assetNames.length === assetSpec.fileCount && assetBytes === assetSpec.totalBytes && assetBytes === 706475 && assetDigest === assetSpec.manifestSha256 && assetDigest === '44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0';
  checks.closureMetadata = closure.durationMinutes === 75 && closure.durationSeconds === 4500 && closure.totalScore === 100 && closure.objectiveScore === 45 && closure.subjectiveScore === 55 && closure.objectiveCount === 15 && closure.subjectiveCount === 4 && closure.timedMock === true && closure.relearn && closure.relearn.rule === 'R2_RELEARN' && closure.relearn.dueOffsetHours === 24 && closure.relearn.storage === 'localStorage-only' && closure.relearn.writeP204 === false;
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 HB-016 正式样板闸门未过：' + failed.join('、'), checks };
  return {
    ok: true,
    formalStatus: manifest.formalStatus,
    sampleId: manifest.sampleId,
    title: manifest.title,
    stage: manifest.stage,
    scope: manifest.scope,
    schemasDir: HB016_SCHEMAS_REL_DIR,
    manifestPath: HB016_SAMPLE_REL_DIR + '/manifest.json',
    manifestSha256: EXPECTED_HB016_MANIFEST_SHA256,
    questionSchemaId: questionSchema.json.$id,
    examSchemaId: examSchema.json.$id,
    compatLayerPath: HB016_SCHEMAS_REL_DIR + '/' + (compatSpec.path || 'v1-compat.mjs'),
    compatLayerSha256: compatLayer.sha256,
    questionSamplePath: HB016_SAMPLE_REL_DIR + '/question-sample-v2.json',
    questionSampleSha256: questionSample.sha256,
    v39Path: HB016_SAMPLE_REL_DIR + '/v39-exam-model-v1.json',
    v39Sha256: v39.sha256,
    v40Path: HB016_SAMPLE_REL_DIR + '/v40-exam-model-v1.json',
    v40Sha256: v40.sha256,
    sampleHtmlPath: HB016_SAMPLE_REL_DIR + '/sample.html',
    sampleHtmlSha256: sampleHtml.sha256,
    entry: HB016_SAMPLE_ENTRY_REL_PATH,
    assetCount: assetNames.length,
    questionCount: questions.length,
    objectiveCount: objective.length,
    subjectiveCount: subjective.length,
    totalScore: closure.totalScore,
    objectiveScore: closure.objectiveScore,
    subjectiveScore: closure.subjectiveScore,
    timeLimitSeconds: closure.durationSeconds,
    timedMock: true,
    relearn: closure.relearn,
    answerKey: answerSequence,
    checks
  };
}

export function loadExamPacks(workspace) {
  const empty = { math: null, physics: null, chemistry: null, biology: null, english: null, chinese: null };
  const math = loadExamPack(workspace);
  if (!math.ok) return { ok: false, reason: math.reason, packs: [], ...empty, math };
  const physics = loadPhysicsPack(workspace);
  if (!physics.ok) return { ok: false, reason: physics.reason, packs: [], ...empty, math, physics };
  const chemistry = loadChemistryPack(workspace);
  if (!chemistry.ok) return { ok: false, reason: chemistry.reason, packs: [], ...empty, math, physics, chemistry };
  const biology = loadBiologyPack(workspace);
  if (!biology.ok) return { ok: false, reason: biology.reason, packs: [], ...empty, math, physics, chemistry, biology };
  const english = loadEnglishPack(workspace);
  if (!english.ok) return { ok: false, reason: english.reason, packs: [], ...empty, math, physics, chemistry, biology, english };
  const chinese = loadChinesePack(workspace);
  if (!chinese.ok) return { ok: false, reason: chinese.reason, packs: [], ...empty, math, physics, chemistry, biology, english, chinese };
  return { ok: true, packs: [math, physics, chemistry, biology, english, chinese], math, physics, chemistry, biology, english, chinese };
}
