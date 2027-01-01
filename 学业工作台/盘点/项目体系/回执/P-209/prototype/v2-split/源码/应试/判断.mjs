import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const JUDGMENT_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json';
export const EXPECTED_JUDGMENT_SHA256 = '79f313a8523937016eb5d8a958b782545910e295c83cc3e5f54c9821928f9737';
export const EXPECTED_JUDGMENT_SCHEMA = 'p209/exam-judgment-library/v2.1';
export const EXPECTED_JUDGMENT_VERSION = 'v2.1.2';
export const PHYSICS_JUDGMENT_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json';
export const EXPECTED_PHYSICS_JUDGMENT_SHA256 = '88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537';
export const EXPECTED_PHYSICS_JUDGMENT_SCHEMA = 'p209-physics-judgment-cards/v1';
export const EXPECTED_PHYSICS_JUDGMENT_VERSION = 'v1.0.2';
export const MODEL_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v26-统一题目模型层/data/unified-model-cards.json';
export const EXPECTED_MODEL_SHA256 = 'f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7';
export const EXPECTED_MODEL_SCHEMA = 'p209/exam-model-card-layer/v2';
export const EXPECTED_MODEL_VERSION = 'v2.0-unified-164';
export const EXPECTED_MODEL_COUNT = 164;
export const EXPECTED_MODEL_FAMILY_COUNT = 86;

const SUBJECTS = Object.freeze({
  math: {
    code: 'SX',
    name: '数学',
    judgment: { relPath: JUDGMENT_REL_PATH, sha: EXPECTED_JUDGMENT_SHA256, schema: EXPECTED_JUDGMENT_SCHEMA, version: EXPECTED_JUDGMENT_VERSION, label: '' },
    types: 4,
    composites: 10
  },
  physics: {
    code: 'WL',
    name: '物理',
    judgment: { relPath: PHYSICS_JUDGMENT_REL_PATH, sha: EXPECTED_PHYSICS_JUDGMENT_SHA256, schema: EXPECTED_PHYSICS_JUDGMENT_SCHEMA, version: EXPECTED_PHYSICS_JUDGMENT_VERSION, label: '物理' },
    types: 4,
    composites: 7
  },
  chemistry: {
    code: 'HX',
    name: '化学',
    judgment: { relPath: JUDGMENT_REL_PATH, sha: EXPECTED_JUDGMENT_SHA256, schema: EXPECTED_JUDGMENT_SCHEMA, version: EXPECTED_JUDGMENT_VERSION, label: '化学' },
    types: 5,
    composites: 8,
    requireAllDraft: true
  },
  biology: {
    code: 'SW',
    name: '生物',
    judgment: { relPath: JUDGMENT_REL_PATH, sha: EXPECTED_JUDGMENT_SHA256, schema: EXPECTED_JUDGMENT_SCHEMA, version: EXPECTED_JUDGMENT_VERSION, label: '生物' },
    types: 3,
    composites: 14,
    requireAllDraft: true
  },
  english: {
    code: 'YY',
    name: '英语',
    judgment: { relPath: JUDGMENT_REL_PATH, sha: EXPECTED_JUDGMENT_SHA256, schema: EXPECTED_JUDGMENT_SCHEMA, version: EXPECTED_JUDGMENT_VERSION, label: '英语' },
    types: 7,
    composites: 6,
    requireAllDraft: true
  },
  chinese: {
    code: 'YW',
    name: '语文',
    judgment: { relPath: JUDGMENT_REL_PATH, sha: EXPECTED_JUDGMENT_SHA256, schema: EXPECTED_JUDGMENT_SCHEMA, version: EXPECTED_JUDGMENT_VERSION, label: '语文' },
    types: 7,
    composites: 6,
    requireAllDraft: true
  }
});

let modelCache = null;

function emptyJudgment(spec) {
  return {
    enabled: false,
    ok: true,
    reason: 'disabled',
    source: spec.judgment.relPath,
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
    modelSchema: '',
    modelVersion: '',
    modelLayerCount: 0,
    modelFamilyCount: 0,
    ids: [],
    cards: {},
    types: {},
    composites: {},
    models: {}
  };
}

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

function sentenceGate(parts) {
  return Boolean(parts && parts.recognize && parts.judge && parts.exclude);
}

function loadUnifiedModelLayer(workspace) {
  const cacheKey = path.resolve(workspace);
  if (modelCache && modelCache.workspace === cacheKey) return modelCache.value;
  const fail = (reason) => ({ ok: false, reason });
  const file = path.join(workspace, MODEL_REL_PATH);
  if (!fs.existsSync(file)) return fail('统一题目模型层不存在：' + MODEL_REL_PATH);
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    return fail('读取统一题目模型层失败：' + error.message);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    return fail('解析统一题目模型层失败：' + error.message);
  }
  const sha = crypto.createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex');
  if (sha !== EXPECTED_MODEL_SHA256) return fail('统一题目模型层哈希不匹配：' + sha);
  if (parsed.schema !== EXPECTED_MODEL_SCHEMA || parsed.version !== EXPECTED_MODEL_VERSION) return fail('统一题目模型层版本不匹配：' + parsed.schema + ' / ' + parsed.version);
  const cards = Array.isArray(parsed.modelCards) ? parsed.modelCards : [];
  const families = Array.isArray(parsed.families) ? parsed.families : [];
  if (cards.length !== EXPECTED_MODEL_COUNT) return fail('统一题目模型层卡数不匹配：' + cards.length + ' vs ' + EXPECTED_MODEL_COUNT);
  if (families.length !== EXPECTED_MODEL_FAMILY_COUNT) return fail('统一题目模型层族数不匹配：' + families.length + ' vs ' + EXPECTED_MODEL_FAMILY_COUNT);
  const familyById = new Map();
  const familyMembers = new Map();
  for (const family of families) {
    if (!family || !family.id || !Array.isArray(family.cardIds) || family.cardIds.length !== family.count || familyById.has(family.id)) return fail('统一题目模型层族定义无效：' + (family && family.id || 'unknown'));
    familyById.set(family.id, family);
    for (const id of family.cardIds) {
      if (familyMembers.has(id)) return fail('统一题目模型层卡族重复：' + id);
      familyMembers.set(id, family.id);
    }
  }
  if (familyMembers.size !== cards.length) return fail('统一题目模型层卡族覆盖不完整');
  const value = { ok: true, sha256: sha, schema: parsed.schema, version: parsed.version, cards, familyById, familyMembers, cardCount: cards.length, familyCount: families.length };
  modelCache = { workspace: cacheKey, value };
  return value;
}

function loadModelSlice(workspace, spec, expectedIds) {
  const layer = loadUnifiedModelLayer(workspace);
  if (!layer.ok) return layer;
  const subjectModels = layer.cards.filter((card) => card.subjectCode === spec.code);
  if (subjectModels.length !== expectedIds.length) return { ok: false, reason: spec.name + '题目模型卡数量不匹配：' + subjectModels.length + ' vs ' + expectedIds.length };
  const models = {};
  const covered = new Set();
  for (const card of subjectModels) {
    const logic = card.logic || {};
    const family = layer.familyById.get(card.familyId);
    const valid = card.id && card.modelKey && card.name && card.familyId && card.familyName
      && family && family.name === card.familyName && family.subjectCode === spec.code && layer.familyMembers.get(card.id) === family.id
      && sentenceGate(card.sentenceParts)
      && logic.signal && logic.model && logic.tool && logic.criterion && logic.boundary && logic.check
      && Array.isArray(card.questionIds) && card.questionIds.length === 1
      && (card.reviewStatus || 'draft') === 'draft';
    if (!valid) return { ok: false, reason: spec.name + '题目模型卡未过闸门：' + (card.id || 'unknown') };
    const questionId = card.questionIds[0];
    if (!expectedIds.includes(questionId) || covered.has(questionId) || models[questionId]) return { ok: false, reason: spec.name + '题目模型卡题号未对齐：' + card.id + ' / ' + questionId };
    covered.add(questionId);
    models[questionId] = compactModel(card);
  }
  if (expectedIds.some((id) => !covered.has(id))) return { ok: false, reason: spec.name + '题目模型卡未覆盖全部 ' + expectedIds.length + ' 题' };
  return {
    ok: true,
    modelCount: subjectModels.length,
    modelSourceSha256: layer.sha256,
    modelSchema: layer.schema,
    modelVersion: layer.version,
    modelLayerCount: layer.cardCount,
    modelFamilyCount: layer.familyCount,
    models
  };
}

function readJudgmentSource(workspace, config) {
  const file = path.join(workspace, config.relPath);
  if (!fs.existsSync(file)) return { ok: false, reason: config.label + '判断逻辑库不存在：' + config.relPath };
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    return { ok: false, reason: '读取' + config.label + '判断逻辑库失败：' + error.message };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    return { ok: false, reason: '解析' + config.label + '判断逻辑库失败：' + error.message };
  }
  const sourceSha256 = crypto.createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex');
  if (sourceSha256 !== config.sha) return { ok: false, reason: config.label + '判断逻辑库哈希不匹配：' + sourceSha256 };
  if (parsed.schema !== config.schema || parsed.version !== config.version) return { ok: false, reason: config.label + '判断逻辑库版本不匹配：' + parsed.schema + ' / ' + parsed.version };
  return { ok: true, parsed, sourceSha256 };
}

function loadSubjectJudgment(workspace, pack, spec) {
  if (process.env.P209_JUDGMENT_OFF === '1') return emptyJudgment(spec);
  const fail = (reason) => ({ ...emptyJudgment(spec), enabled: true, ok: false, reason });
  if (!pack || !pack.ok) return fail(spec.name + '考试数据未通过，判断逻辑卡不加载');
  const source = readJudgmentSource(workspace, spec.judgment);
  if (!source.ok) return fail(source.reason);
  const parsed = source.parsed;
  const match = (card) => card.subject === spec.name || card.subjectCode === spec.code;
  const questions = (Array.isArray(parsed.questionCards) ? parsed.questionCards : []).filter(match);
  const typesSource = (Array.isArray(parsed.typeCards) ? parsed.typeCards : []).filter(match);
  const compositesSource = (Array.isArray(parsed.compositeCards) ? parsed.compositeCards : []).filter(match);
  const expectedIds = pack.questions.map((question) => question.id);
  if (questions.length !== expectedIds.length) return fail(spec.name + '真题判断卡数量不匹配：' + questions.length + ' vs ' + expectedIds.length);
  if (typesSource.length !== spec.types) return fail(spec.name + '题型判断卡数量不匹配：' + typesSource.length + ' vs ' + spec.types);
  if (compositesSource.length !== spec.composites) return fail(spec.name + '复合考法卡数量不匹配：' + compositesSource.length + ' vs ' + spec.composites);
  const types = {};
  for (const card of typesSource) {
    const logic = card.logic || {};
    const valid = card.id && card.name && card.boundary && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && logic.criterion && logic.boundary && logic.check;
    if (!valid) return fail(spec.name + '题型判断卡未过闸门：' + (card.id || 'unknown'));
    types[card.id] = compactType(card);
  }
  const composites = {};
  for (const card of compositesSource) {
    const logic = card.logic || {};
    const valid = card.id && card.name && card.boundary && Array.isArray(card.components) && card.components.length >= 2
      && card.interface && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && Array.isArray(logic.components) && logic.criterion && logic.interface && logic.boundary && logic.check;
    if (!valid) return fail(spec.name + '复合考法卡未过闸门：' + (card.id || 'unknown'));
    composites[card.id] = compactComposite(card);
  }
  const byId = new Map(questions.map((card) => [card.id, card]));
  if (byId.size !== expectedIds.length) return fail(spec.name + '真题判断卡存在重复 id');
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
    if (!valid) return fail(spec.name + '真题判断卡未过闸门：' + id);
    for (const compositeId of compositeIds) {
      if (!composites[compositeId].questionIds.includes(id)) return fail(spec.name + '复合卡未回指真题：' + compositeId + ' / ' + id);
    }
    if (compositeIds.length) linkedCompositeQuestions += 1;
    const compact = compactQuestion(card);
    if (compact.reviewStatus === 'draft') draftCount += 1;
    cards[id] = compact;
  }
  const modelLayer = loadModelSlice(workspace, spec, expectedIds);
  if (!modelLayer.ok) return fail(modelLayer.reason);
  if (spec.requireAllDraft && draftCount !== questions.length) return fail(spec.name + '真题判断卡存在非草案状态：' + draftCount + ' / ' + questions.length);
  const reviewStatus = spec.requireAllDraft ? 'draft' : (draftCount === questions.length ? 'draft' : (draftCount === 0 ? 'reviewed' : 'mixed'));
  return {
    enabled: true,
    ok: true,
    reason: '',
    source: spec.judgment.relPath,
    sourceSha256: source.sourceSha256,
    schema: parsed.schema,
    version: parsed.version,
    count: questions.length,
    typeCount: typesSource.length,
    compositeCount: compositesSource.length,
    linkedCompositeQuestions,
    reviewStatus,
    modelCount: modelLayer.modelCount,
    modelSource: MODEL_REL_PATH,
    modelSourceSha256: modelLayer.modelSourceSha256,
    modelSchema: modelLayer.modelSchema,
    modelVersion: modelLayer.modelVersion,
    modelLayerCount: modelLayer.modelLayerCount,
    modelFamilyCount: modelLayer.modelFamilyCount,
    ids: expectedIds.slice(),
    cards,
    types,
    composites,
    models: modelLayer.models
  };
}

export function loadJudgment(workspace, pack) {
  return loadSubjectJudgment(workspace, pack, SUBJECTS.math);
}

export function loadPhysicsJudgment(workspace, pack) {
  return loadSubjectJudgment(workspace, pack, SUBJECTS.physics);
}

export function loadChemistryJudgment(workspace, pack) {
  return loadSubjectJudgment(workspace, pack, SUBJECTS.chemistry);
}

export function loadBiologyJudgment(workspace, pack) {
  return loadSubjectJudgment(workspace, pack, SUBJECTS.biology);
}

export function loadEnglishJudgment(workspace, pack) {
  return loadSubjectJudgment(workspace, pack, SUBJECTS.english);
}

export function loadChineseJudgment(workspace, pack) {
  return loadSubjectJudgment(workspace, pack, SUBJECTS.chinese);
}
