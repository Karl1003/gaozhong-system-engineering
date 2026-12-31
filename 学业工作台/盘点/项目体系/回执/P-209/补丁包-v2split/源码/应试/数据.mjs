import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
export const EXPECTED_SOURCE_HTML_SHA256 = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';
export const METHOD_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
export const EXPECTED_METHOD_SHA256 = '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3';

export function loadExamPack(workspace) {
  const abs = path.join(workspace, EXAM_REL_PATH);
  if (!fs.existsSync(abs)) {
    return { ok: false, reason: 'M1 找不到 v8 数学整卷数据：' + EXAM_REL_PATH, source: EXAM_REL_PATH };
  }
  let raw;
  let buf;
  try {
    buf = fs.readFileSync(abs);
    raw = JSON.parse(buf.toString('utf8'));
  } catch (err) {
    return { ok: false, reason: 'M1 解析 v8 数据失败：' + err.message, source: EXAM_REL_PATH };
  }
  const methodAbs = path.join(workspace, METHOD_REL_PATH);
  if (!fs.existsSync(methodAbs)) {
    return { ok: false, reason: 'M1 找不到 v7 方法卡数据：' + METHOD_REL_PATH, source: EXAM_REL_PATH };
  }
  let methodRaw;
  let methodBuf;
  try {
    methodBuf = fs.readFileSync(methodAbs);
    methodRaw = JSON.parse(methodBuf.toString('utf8'));
  } catch (err) {
    return { ok: false, reason: 'M1 解析 v7 方法卡失败：' + err.message, source: EXAM_REL_PATH };
  }
  const cards = Array.isArray(methodRaw.cards) ? methodRaw.cards : [];
  const methodById = {};
  for (const card of cards) {
    if (card && card.questionId && !methodById[card.questionId]) methodById[card.questionId] = card;
  }
  const methodSha256 = crypto.createHash('sha256').update(methodBuf).digest('hex');
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const checks = {
    questionCount19: questions.length === 19 && raw.questionCount === 19,
    score150: raw.totalScore === 150 && raw.objectiveScore === 73 && raw.subjectiveScore === 77,
    objective14: questions.filter((q) => q.scoringMode !== 'self-eval').length === 14 && raw.objectiveCount === 14,
    subjective5: questions.filter((q) => q.scoringMode === 'self-eval').length === 5 && raw.subjectiveCount === 5,
    sourceHtmlHash: questions.every((q) => q.sourceHtmlSha256 === EXPECTED_SOURCE_HTML_SHA256),
    answersReady: questions.every((q) => q.hasAnswer === true && q.hasSolution === true && q.quality !== '待核'),
    methodCards19: methodRaw.schema === 'p209/method-card/v0.2' && cards.length === 19 && Object.keys(methodById).length === 19 && questions.every((q) => !!methodById[q.id]),
    methodSha: methodSha256 === EXPECTED_METHOD_SHA256
  };
  const failed = Object.keys(checks).filter((k) => !checks[k]);
  if (failed.length) {
    return { ok: false, reason: 'M1 数据闸门未过：' + failed.join('、'), source: EXAM_REL_PATH, checks };
  }
  const questionsSha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return {
    ok: true,
    source: EXAM_REL_PATH,
    questionsSha256,
    methodPath: METHOD_REL_PATH,
    methodSha256,
    methodCardCount: cards.length,
    methodCards: methodById,
    sourceHashes: { questionsSha256, sourceHtmlSha256: EXPECTED_SOURCE_HTML_SHA256, methodSha256 },
    checks,
    ...raw
  };
}
