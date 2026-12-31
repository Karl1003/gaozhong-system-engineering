import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const JUDGMENT_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json';
export const EXPECTED_JUDGMENT_SHA256 = '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783';
export const EXPECTED_JUDGMENT_SCHEMA = 'p209/exam-judgment-library/v2.1';
export const EXPECTED_JUDGMENT_VERSION = 'v2.1';
export const MODEL_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v22-题目模型卡-v1/data/题目模型卡-v1.json';
export const EXPECTED_MODEL_SHA256 = '595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648';
export const EXPECTED_MODEL_SCHEMA = 'p209/exam-model-card-layer/v1';
export const EXPECTED_MODEL_VERSION = 'v1.0';

const EMPTY = {
  enabled: false,
  ok: true,
  reason: 'disabled',
  source: JUDGMENT_REL_PATH,
  sourceSha256: '',
  schema: '',
  version: '',
  count: 0,
  typeCount: 0,
  compositeCount: 0,
  linkedCompositeQuestions: 0,
  reviewStatus: '',
  modelCount: 0,
  modelSource: MODEL_REL_PATH,
  modelSourceSha256: '',
  ids: [],
  cards: {},
  types: {},
  composites: {},
  models: {}
};

function compactQuestion(card) {
  return {
    id: card.id,
    n: card.n,
    type: card.type,
    short: card.short || '',
    knowledge: card.knowledge || '',
    toolName: card.toolName || '',
    toolChoices: (card.toolChoices || []).map((item) => ({ name: item.name, correct: Boolean(item.correct), feedback: item.feedback || '' })),
    toolExclusions: card.toolExclusions || [],
    sentenceParts: card.sentenceParts || {},
    logic: card.logic || {},
    steps: card.steps || [],
    pitfalls: card.pitfalls || [],
    answerForm: card.answerForm || '',
    answerCheck: card.answerCheck || '',
    typeCardId: card.typeCardId || '',
    compositeIds: card.compositeIds || [],
    reviewStatus: card.reviewStatus || 'draft'
  };
}

function compactType(card) {
  return {
    id: card.id,
    name: card.name,
    boundary: card.boundary || '',
    sentenceParts: card.sentenceParts || {},
    logic: card.logic || {},
    questionIds: card.questionIds || []
  };
}

function compactComposite(card) {
  return {
    id: card.id,
    name: card.name,
    components: card.components || [],
    interface: card.interface || '',
    boundary: card.boundary || '',
    sentenceParts: card.sentenceParts || {},
    logic: card.logic || {},
    questionIds: card.questionIds || []
  };
}

function compactModel(card) {
  return {
    id: card.id,
    modelKey: card.modelKey || '',
    name: card.name || '',
    familyName: card.familyName || '',
    questionIds: card.questionIds || [],
    sentenceParts: card.sentenceParts || {},
    logic: card.logic || {},
    reviewStatus: card.reviewStatus || 'draft'
  };
}

function loadModelCards(workspace, expectedIds) {
  const file = path.join(workspace, MODEL_REL_PATH);
  if (!fs.existsSync(file)) return { ok: false, reason: '题目模型卡不存在：' + MODEL_REL_PATH };
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    return { ok: false, reason: '读取题目模型卡失败：' + error.message };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    return { ok: false, reason: '解析题目模型卡失败：' + error.message };
  }
  const modelSourceSha256 = crypto.createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex');
  if (modelSourceSha256 !== EXPECTED_MODEL_SHA256) return { ok: false, reason: '题目模型卡哈希不匹配：' + modelSourceSha256 };
  if (parsed.schema !== EXPECTED_MODEL_SCHEMA || parsed.version !== EXPECTED_MODEL_VERSION) return { ok: false, reason: '题目模型卡版本不匹配：' + parsed.schema + ' / ' + parsed.version };
  const sourceModels = Array.isArray(parsed.modelCards) ? parsed.modelCards : [];
  const mathModels = sourceModels.filter((card) => card.subjectCode === 'SX' || card.subject === '数学');
  if (mathModels.length !== expectedIds.length) return { ok: false, reason: '数学题目模型卡数量不匹配：' + mathModels.length + ' vs ' + expectedIds.length };
  const models = {};
  const covered = new Set();
  for (const card of mathModels) {
    const logic = card.logic || {};
    const valid = card.id && card.modelKey && card.name && card.familyName && sentenceGate(card.sentenceParts)
      && logic.signal && logic.model && logic.tool && logic.criterion && logic.boundary && logic.check
      && Array.isArray(card.questionIds) && card.questionIds.length === 1
      && (card.reviewStatus || 'draft') === 'draft';
    if (!valid) return { ok: false, reason: '数学题目模型卡未过闸门：' + (card.id || 'unknown') };
    const questionId = card.questionIds[0];
    if (!expectedIds.includes(questionId) || covered.has(questionId) || models[questionId]) return { ok: false, reason: '数学题目模型卡题号未对齐：' + card.id + ' / ' + questionId };
    covered.add(questionId);
    models[questionId] = compactModel(card);
  }
  if (expectedIds.some((id) => !covered.has(id))) return { ok: false, reason: '数学题目模型卡未覆盖全部 19 题' };
  return { ok: true, modelCount: mathModels.length, modelSourceSha256, models };
}

function sentenceGate(parts) {
  return Boolean(parts && parts.recognize && parts.judge && parts.exclude);
}

export function loadJudgment(workspace, pack) {
  if (process.env.P209_JUDGMENT_OFF === '1') return { ...EMPTY };
  const fail = (reason) => ({ ...EMPTY, enabled: true, ok: false, reason });
  if (!pack || !pack.ok) return fail('考试数据未通过，判断逻辑卡不加载');
  const file = path.join(workspace, JUDGMENT_REL_PATH);
  if (!fs.existsSync(file)) return fail('判断逻辑库不存在：' + JUDGMENT_REL_PATH);
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    return fail('读取判断逻辑库失败：' + error.message);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    return fail('解析判断逻辑库失败：' + error.message);
  }
  const sourceSha256 = crypto.createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex');
  if (sourceSha256 !== EXPECTED_JUDGMENT_SHA256) return fail('判断逻辑库哈希不匹配：' + sourceSha256);
  if (parsed.schema !== EXPECTED_JUDGMENT_SCHEMA || parsed.version !== EXPECTED_JUDGMENT_VERSION) return fail('判断逻辑库版本不匹配：' + parsed.schema + ' / ' + parsed.version);
  const sourceQuestions = Array.isArray(parsed.questionCards) ? parsed.questionCards : [];
  const sourceTypes = Array.isArray(parsed.typeCards) ? parsed.typeCards : [];
  const sourceComposites = Array.isArray(parsed.compositeCards) ? parsed.compositeCards : [];
  const mathQuestions = sourceQuestions.filter((card) => card.subject === '数学');
  const mathTypes = sourceTypes.filter((card) => card.subject === '数学');
  const mathComposites = sourceComposites.filter((card) => card.subject === '数学');
  const expectedIds = pack.questions.map((question) => question.id);
  if (mathQuestions.length !== expectedIds.length) return fail('数学真题判断卡数量不匹配：' + mathQuestions.length + ' vs ' + expectedIds.length);
  if (mathTypes.length !== 4) return fail('数学题型判断卡数量不匹配：' + mathTypes.length + ' vs 4');
  if (mathComposites.length !== 10) return fail('数学复合考法卡数量不匹配：' + mathComposites.length + ' vs 10');
  const types = {};
  for (const card of mathTypes) {
    const logic = card.logic || {};
    const valid = card.id && card.name && card.boundary && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && logic.criterion && logic.boundary && logic.check;
    if (!valid) return fail('数学题型判断卡未过闸门：' + (card.id || 'unknown'));
    types[card.id] = compactType(card);
  }
  const composites = {};
  for (const card of mathComposites) {
    const logic = card.logic || {};
    const valid = card.id && card.name && card.boundary && Array.isArray(card.components) && card.components.length >= 2
      && card.interface && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && Array.isArray(logic.components) && logic.interface && logic.check;
    if (!valid) return fail('数学复合考法卡未过闸门：' + (card.id || 'unknown'));
    composites[card.id] = compactComposite(card);
  }
  const byId = new Map(mathQuestions.map((card) => [card.id, card]));
  if (byId.size !== expectedIds.length) return fail('数学真题判断卡存在重复 id');
  const cards = {};
  let linkedCompositeQuestions = 0;
  let draftCount = 0;
  for (const id of expectedIds) {
    const card = byId.get(id);
    const logic = card && card.logic ? card.logic : {};
    const choices = card && Array.isArray(card.toolChoices) ? card.toolChoices : [];
    const compositeIds = card && Array.isArray(card.compositeIds) ? card.compositeIds : [];
    const valid = Boolean(card)
      && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && logic.tool && logic.criterion && logic.check
      && choices.length === 4 && choices.filter((item) => item.correct).length === 1
      && card.typeCardId && types[card.typeCardId]
      && compositeIds.every((compositeId) => composites[compositeId]);
    if (!valid) return fail('数学真题判断卡未过闸门：' + id);
    for (const compositeId of compositeIds) {
      if (!composites[compositeId].questionIds.includes(id)) return fail('复合卡未回指真题：' + compositeId + ' / ' + id);
    }
    if (compositeIds.length) linkedCompositeQuestions += 1;
    const compact = compactQuestion(card);
    if (compact.reviewStatus === 'draft') draftCount += 1;
    cards[id] = compact;
  }
  const modelLayer = loadModelCards(workspace, expectedIds);
  if (!modelLayer.ok) return fail(modelLayer.reason);
  return {
    enabled: true,
    ok: true,
    reason: '',
    source: JUDGMENT_REL_PATH,
    sourceSha256,
    schema: parsed.schema,
    version: parsed.version,
    count: mathQuestions.length,
    typeCount: mathTypes.length,
    compositeCount: mathComposites.length,
    linkedCompositeQuestions,
    reviewStatus: draftCount === mathQuestions.length ? 'draft' : (draftCount === 0 ? 'reviewed' : 'mixed'),
    modelCount: modelLayer.modelCount,
    modelSource: MODEL_REL_PATH,
    modelSourceSha256: modelLayer.modelSourceSha256,
    ids: expectedIds.slice(),
    cards,
    types,
    composites,
    models: modelLayer.models
  };
}
