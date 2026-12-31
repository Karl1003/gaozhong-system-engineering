import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
export const METHOD_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
export const EXPECTED_SOURCE_HTML_SHA256 = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';
export const EXPECTED_METHOD_SHA256 = '8b4a3b04f7becf41c2b1b951b7e8ee712a55adf035d0c65f94a388cf936623e3';
export const PHYSICS_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v23-物理15题整卷/data/physics-exam-pack.json';
export const EXPECTED_PHYSICS_SHA256 = 'c984f5d1badb3ee552a0687f225d626b770b638482074d71fd8a39c24bdf1e22';
export const CHEMISTRY_EXAM_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v25-化学19题整卷/data/chemistry-exam-pack.json';
export const EXPECTED_CHEMISTRY_SHA256 = 'c2e97e7a6b615d76bac2186a79bad8ecc7e381fdc3c4dfb8a5e31759b7ccaef9';
export const EXPECTED_CHEMISTRY_AUDIT = Object.freeze({
  questionsSha256: 'f5ac13609497596d69404db00ab2aa5b4ee4353380b783e251b0a323e9325c5f',
  methodSha256: 'fd4b2014dc96c086614c639bda485ef7cb99e01b44fa3891caf2a7878ff061d5',
  judgmentSha256: '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783',
  modelsSha256: '5689d41e0683a10f2fb8c6c2a30df49798707bd3a0409626a5017ef9f520fe89',
  pdfSha256: 'e7ec049214094c425d3fafbdbe75b998da7743b0692d441bd437b73cb8118681'
});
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

export function loadExamPacks(workspace) {
  const math = loadExamPack(workspace);
  if (!math.ok) return { ok: false, reason: math.reason, packs: [], math, physics: null, chemistry: null };
  const physics = loadPhysicsPack(workspace);
  if (!physics.ok) return { ok: false, reason: physics.reason, packs: [], math, physics, chemistry: null };
  const chemistry = loadChemistryPack(workspace);
  if (!chemistry.ok) return { ok: false, reason: chemistry.reason, packs: [], math, physics, chemistry };
  return { ok: true, packs: [math, physics, chemistry], math, physics, chemistry };
}
