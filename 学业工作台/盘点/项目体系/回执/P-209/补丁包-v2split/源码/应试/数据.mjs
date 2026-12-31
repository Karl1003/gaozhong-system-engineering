import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
export const EXPECTED_SOURCE_HTML_SHA256 = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';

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
  const questions = Array.isArray(raw.questions) ? raw.questions : [];
  const checks = {
    questionCount19: questions.length === 19 && raw.questionCount === 19,
    score150: raw.totalScore === 150 && raw.objectiveScore === 73 && raw.subjectiveScore === 77,
    objective14: questions.filter((q) => q.scoringMode !== 'self-eval').length === 14 && raw.objectiveCount === 14,
    subjective5: questions.filter((q) => q.scoringMode === 'self-eval').length === 5 && raw.subjectiveCount === 5,
    sourceHtmlHash: questions.every((q) => q.sourceHtmlSha256 === EXPECTED_SOURCE_HTML_SHA256),
    answersReady: questions.every((q) => q.hasAnswer === true && q.hasSolution === true && q.quality !== '待核')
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
    sourceHashes: { questionsSha256, sourceHtmlSha256: EXPECTED_SOURCE_HTML_SHA256 },
    checks,
    ...raw
  };
}
