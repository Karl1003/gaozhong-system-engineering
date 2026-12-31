import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
export const METHOD_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
export const EXPECTED_SOURCE_HTML_SHA256 = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';
export const EXPECTED_METHOD_SHA256 = '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3';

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

function readJsonFile(absPath) {
  if (!fs.existsSync(absPath)) return { ok: false, missing: true };
  try {
    const buffer = fs.readFileSync(absPath);
    return { ok: true, buffer, json: JSON.parse(buffer.toString('utf8')) };
  } catch (error) {
    return { ok: false, error };
  }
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
  const methodSha256 = crypto.createHash('sha256').update(methodFile.buffer).digest('hex');
  const { cards, methodById, checks } = validatePack(raw, methodFile.json, methodSha256, questions);
  const failed = Object.entries(checks).filter(([, value]) => !value).map(([key]) => key);
  if (failed.length) return { ok: false, reason: 'M1 数据闸门未过：' + failed.join('、'), source: EXAM_REL_PATH, checks };
  const questionsSha256 = crypto.createHash('sha256').update(examFile.buffer).digest('hex');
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
