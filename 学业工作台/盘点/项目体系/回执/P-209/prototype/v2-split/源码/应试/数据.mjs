import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
export const METHOD_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
export const EXPECTED_SOURCE_HTML_SHA256 = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';
export const EXPECTED_METHOD_SHA256 = '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3';
export const PHYSICS_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v23-物理15题整卷/data/physics-exam-pack.json';
export const EXPECTED_PHYSICS_SHA256 = 'c984f5d1badb3ee552a0687f225d626b770b638482074d71fd8a39c24bdf1e22';
export const EXPECTED_PHYSICS_AUDIT = Object.freeze({
  verifiedSha256: '53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903',
  judgmentSha256: '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2',
  modelsSha256: '595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648',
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
  rubricCount: 17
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

function validatePhysicsPack(raw, digest, questions) {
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
  const raw = examFile.json && typeof examFile.json === 'object' ? examFile.json : {};
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const digest = sha256(examFile.buffer);
  const { checks } = validatePhysicsPack(raw, digest, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 物理数据闸门未过：' + failed.join('、'), source: PHYSICS_EXAM_REL_PATH, checks };
  return {
    ok: true,
    source: PHYSICS_EXAM_REL_PATH,
    methodPath: '',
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
    methodSha256: '',
    methodCardCount: 0,
    methodCards: {},
    sourceHashes: {
      questionsSha256: digest,
      sourceHtmlSha256: '',
      methodSha256: '',
      verifiedSha256: raw.sourceAudit.verifiedSha256,
      judgmentSha256: raw.sourceAudit.judgmentSha256,
      modelsSha256: raw.sourceAudit.modelsSha256,
      pdfSha256: raw.sourceAudit.pdfSha256
    },
    checks
  };
}

export function loadExamPacks(workspace) {
  const math = loadExamPack(workspace);
  if (!math.ok) return { ok: false, reason: math.reason, packs: [], math, physics: null };
  const physics = loadPhysicsPack(workspace);
  if (!physics.ok) return { ok: false, reason: physics.reason, packs: [], math, physics };
  return { ok: true, packs: [math, physics], math, physics };
}
