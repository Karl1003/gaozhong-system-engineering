import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const JUDGMENT_REL_PATH = '盘点/项目体系/回执/P-209/隔离试跑/v18-应试判断逻辑库-v2/data/应试判断逻辑库.json';
export const EXPECTED_JUDGMENT_SHA256 = 'c16c7d712ece01cc1ee8a3b5e90a9e2019552688d22c1aac2605b1ac49081bb7';

const EMPTY = {
  enabled: false,
  ok: true,
  reason: 'pilot-off',
  source: JUDGMENT_REL_PATH,
  sourceSha256: '',
  count: 0,
  ids: [],
  cards: {}
};

function compactCard(card) {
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

export function loadJudgmentPilot(workspace, pack) {
  if (process.env.P209_JUDGMENT_PILOT !== '1') return { ...EMPTY };
  const blank = (ok, reason) => ({ ...EMPTY, enabled: true, ok, reason });
  if (!pack || !pack.ok) return blank(false, '考试数据未通过，判断逻辑试点不加载');
  const file = path.join(workspace, JUDGMENT_REL_PATH);
  if (!fs.existsSync(file)) return blank(false, 'v18 判断逻辑库不存在：' + JUDGMENT_REL_PATH);
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    return blank(false, '读取 v18 判断逻辑库失败：' + error.message);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    return blank(false, '解析 v18 判断逻辑库失败：' + error.message);
  }
  const sourceSha256 = crypto.createHash('sha256').update(Buffer.from(raw, 'utf8')).digest('hex');
  if (sourceSha256 !== EXPECTED_JUDGMENT_SHA256) return blank(false, 'v18 判断逻辑库哈希不匹配：' + sourceSha256);
  const sourceCards = Array.isArray(parsed.questionCards) ? parsed.questionCards : [];
  const mathCards = sourceCards.filter((card) => card.subject === '数学');
  const expectedIds = pack.questions.map((q) => q.id);
  if (mathCards.length !== expectedIds.length) return blank(false, '数学判断卡数量不匹配：' + mathCards.length + ' vs ' + expectedIds.length);
  const cards = {};
  for (const card of mathCards) {
    const parts = card.sentenceParts || {};
    const logic = card.logic || {};
    const choices = Array.isArray(card.toolChoices) ? card.toolChoices : [];
    const valid = expectedIds.includes(card.id)
      && parts.recognize && parts.judge && parts.exclude
      && logic.signal && logic.criterion
      && choices.length === 4 && choices.filter((item) => item.correct).length === 1;
    if (!valid) return blank(false, '数学判断卡字段未过闸门：' + (card.id || 'unknown'));
    cards[card.id] = compactCard(card);
  }
  if (expectedIds.some((id) => !cards[id])) return blank(false, '数学 19 题存在未匹配判断卡');
  return {
    enabled: true,
    ok: true,
    reason: '',
    source: JUDGMENT_REL_PATH,
    sourceSha256,
    count: mathCards.length,
    ids: expectedIds.slice(),
    cards
  };
}
