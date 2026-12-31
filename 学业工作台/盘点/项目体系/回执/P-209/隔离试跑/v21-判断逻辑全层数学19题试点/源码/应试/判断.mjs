import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const JUDGMENT_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json';
export const EXPECTED_JUDGMENT_SHA256 = '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783';
export const EXPECTED_JUDGMENT_SCHEMA = 'p209/exam-judgment-library/v2.1';
export const EXPECTED_JUDGMENT_VERSION = 'v2.1';

const EMPTY = {
  enabled: false,
  ok: true,
  reason: 'pilot-off',
  source: JUDGMENT_REL_PATH,
  sourceSha256: '',
  schema: '',
  version: '',
  count: 0,
  typeCount: 0,
  compositeCount: 0,
  linkedCompositeQuestions: 0,
  ids: [],
  cards: {},
  types: {},
  composites: {}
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
    compositeIds: card.compositeIds || []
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

function sentenceGate(parts) {
  return Boolean(parts && parts.recognize && parts.judge && parts.exclude);
}

export function loadJudgmentPilot(workspace, pack) {
  if (process.env.P209_JUDGMENT_PILOT !== '1') return { ...EMPTY };
  const blank = (ok, reason) => ({ ...EMPTY, enabled: true, ok, reason });
  if (!pack || !pack.ok) return blank(false, '考试数据未通过，判断逻辑试点不加载');
  const file = path.join(workspace, JUDGMENT_REL_PATH);
  if (!fs.existsSync(file)) return blank(false, 'v19 判断逻辑库不存在：' + JUDGMENT_REL_PATH);
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    return blank(false, '读取 v19 判断逻辑库失败：' + error.message);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    return blank(false, '解析 v19 判断逻辑库失败：' + error.message);
  }
  const sourceSha256 = crypto.createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex');
  if (sourceSha256 !== EXPECTED_JUDGMENT_SHA256) return blank(false, 'v19 判断逻辑库哈希不匹配：' + sourceSha256);
  if (parsed.schema !== EXPECTED_JUDGMENT_SCHEMA || parsed.version !== EXPECTED_JUDGMENT_VERSION) return blank(false, 'v19 判断逻辑库版本不匹配：' + parsed.schema + ' / ' + parsed.version);
  const sourceQuestions = Array.isArray(parsed.questionCards) ? parsed.questionCards : [];
  const sourceTypes = Array.isArray(parsed.typeCards) ? parsed.typeCards : [];
  const sourceComposites = Array.isArray(parsed.compositeCards) ? parsed.compositeCards : [];
  const mathQuestions = sourceQuestions.filter((card) => card.subject === '数学');
  const mathTypes = sourceTypes.filter((card) => card.subject === '数学');
  const mathComposites = sourceComposites.filter((card) => card.subject === '数学');
  const expectedIds = pack.questions.map((q) => q.id);
  if (mathQuestions.length !== expectedIds.length) return blank(false, '数学真题判断卡数量不匹配：' + mathQuestions.length + ' vs ' + expectedIds.length);
  if (mathTypes.length !== 4) return blank(false, '数学题型判断卡数量不匹配：' + mathTypes.length + ' vs 4');
  if (mathComposites.length !== 10) return blank(false, '数学复合考法卡数量不匹配：' + mathComposites.length + ' vs 10');
  const types = {};
  for (const card of mathTypes) {
    const logic = card.logic || {};
    const valid = card.id && card.name && card.boundary && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && logic.criterion && logic.boundary && logic.check;
    if (!valid) return blank(false, '数学题型判断卡未过闸门：' + (card.id || 'unknown'));
    types[card.id] = compactType(card);
  }
  const composites = {};
  for (const card of mathComposites) {
    const logic = card.logic || {};
    const valid = card.id && card.name && card.boundary && Array.isArray(card.components) && card.components.length >= 2
      && card.interface && sentenceGate(card.sentenceParts)
      && logic.signal && logic.candidate && Array.isArray(logic.components) && logic.interface && logic.check;
    if (!valid) return blank(false, '数学复合考法卡未过闸门：' + (card.id || 'unknown'));
    composites[card.id] = compactComposite(card);
  }
  const cards = {};
  let linkedCompositeQuestions = 0;
  for (const card of mathQuestions) {
    const logic = card.logic || {};
    const choices = Array.isArray(card.toolChoices) ? card.toolChoices : [];
    const compositeIds = Array.isArray(card.compositeIds) ? card.compositeIds : [];
    const valid = expectedIds.includes(card.id)
      && sentenceGate(card.sentenceParts)
      && logic.signal && logic.criterion
      && choices.length === 4 && choices.filter((item) => item.correct).length === 1
      && card.typeCardId && types[card.typeCardId]
      && compositeIds.every((id) => composites[id]);
    if (!valid) return blank(false, '数学真题判断卡未过闸门：' + (card.id || 'unknown'));
    for (const id of compositeIds) {
      if (!composites[id].questionIds.includes(card.id)) return blank(false, '复合卡未回指真题：' + id + ' / ' + card.id);
    }
    if (compositeIds.length) linkedCompositeQuestions++;
    cards[card.id] = compactQuestion(card);
  }
  if (expectedIds.some((id) => !cards[id])) return blank(false, '数学 19 题存在未匹配判断卡');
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
    ids: expectedIds.slice(),
    cards,
    types,
    composites
  };
}
