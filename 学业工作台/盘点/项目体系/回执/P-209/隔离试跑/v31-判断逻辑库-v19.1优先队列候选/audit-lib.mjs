import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const CANDIDATE_FILES = {
  judgment: 'data/应试判断逻辑库.json',
  physics: 'data/物理15题判断卡-v1.json',
  models: 'data/unified-model-cards.json'
};

export const LAYER_LABEL = {
  type: '题型判断卡',
  knowledge: '考点考法卡',
  composite: '复合考法卡',
  question: '真题判断卡',
  model: '题目模型卡'
};
export const SUBJECT_ORDER = ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'];
export const LAYER_ORDER = ['type', 'knowledge', 'composite', 'question', 'model'];

export function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function readJson(file) {
  const raw = fs.readFileSync(file);
  return { data: JSON.parse(raw.toString('utf8')), sha256: sha256(raw), bytes: raw.length };
}

export function loadSources(baseDir) {
  return {
    judgment: readJson(path.join(baseDir, CANDIDATE_FILES.judgment)),
    physics: readJson(path.join(baseDir, CANDIDATE_FILES.physics)),
    models: readJson(path.join(baseDir, CANDIDATE_FILES.models))
  };
}

export function textOf(value) {
  if (Array.isArray(value)) return value.map(textOf).filter(Boolean).join('；');
  if (value && typeof value === 'object') return Object.entries(value).map(([k, v]) => k + '：' + textOf(v)).join('；');
  return String(value == null ? '' : value);
}

export function firstText(value) {
  return textOf(value).trim();
}

export function buildCardSet(sources) {
  const j = sources.judgment.data;
  const wl = sources.physics.data;
  const m = sources.models.data;
  const cards = [];
  const add = (layer, raw, origin) => {
    const subject = raw.subject || '未分科';
    const id = raw.id || '';
    const isQuestion = layer === 'question';
    const name = isQuestion ? (raw.short || raw.knowledge || raw.id) : (raw.name || raw.short || raw.id);
    cards.push({
      key: layer + ':' + id,
      layer,
      layerLabel: LAYER_LABEL[layer],
      origin,
      id,
      subject,
      name,
      card: raw
    });
  };
  for (const c of j.typeCards) if (c.subject !== '物理') add('type', c, 'v19');
  for (const c of j.knowledgeCards) add('knowledge', c, 'v19');
  for (const c of j.compositeCards) if (c.subject !== '物理') add('composite', c, 'v19');
  for (const c of j.questionCards) add('question', c, 'v19');
  for (const c of wl.typeCards) add('type', c, '物理15题判断卡');
  for (const c of wl.compositeCards) add('composite', c, '物理15题判断卡');
  for (const c of wl.questionCards) add('question', c, '物理15题判断卡');
  for (const c of m.modelCards) add('model', c, 'v26');
  return { cards };
}

const REQ_LOGIC = {
  type: ['signal', 'candidate', 'criterion', 'boundary', 'check'],
  knowledge: ['signal', 'candidate', 'criterion', 'boundary', 'check'],
  composite: ['signal', 'candidate', 'components', 'criterion', 'interface', 'boundary', 'check'],
  question: ['signal', 'candidate', 'tool', 'criterion', 'check'],
  model: ['signal', 'model', 'tool', 'criterion', 'boundary', 'check']
};

const LOGIC_LABEL = {
  signal: 'signal', candidate: 'candidate', criterion: 'criterion', boundary: 'boundary', check: 'check',
  components: 'components', interface: 'interface', tool: 'tool', model: 'model'
};

function hasCue(text, cues) {
  return cues.some((cue) => text.includes(cue));
}

function hasPlaceholder(text) {
  return /待补|待填|TODO|占位|（略）|\(略\)|省略号/.test(text) || /[.…]{2,}$/.test(text.trim());
}

const SAFE_PATTERNS = [
  /不一定/g,
  /是否一定/g,
  /有一定/g,
  /第一定律/g,
  /绝对值/g,
  /绝对误差/g,
  /绝对零度/g,
  /绝对黑体/g,
  /绝对化/g,
  /全称绝对词/g,
  /绝对项/g,
  /一定(?:条件|区域|地域|次序|天数|时|范围)/g
];

export function findAbsoluteCues(text) {
  let s = String(text == null ? '' : text);
  for (const re of SAFE_PATTERNS) s = s.replace(re, (m) => ' '.repeat(m.length));
  const out = [];
  const re = /绝对|一定|永远|所有都/g;
  let m;
  while ((m = re.exec(s))) {
    out.push({ word: m[0], context: s.slice(Math.max(0, m.index - 14), Math.min(s.length, m.index + m[0].length + 16)).replace(/\s+/g, ' ') });
  }
  return out;
}

export function autoAudit(cardItem, ctx = {}) {
  const { card, layer } = cardItem;
  const sp = card.sentenceParts || {};
  const lg = card.logic || {};
  const flags = [];
  const notes = [];
  const pass = [];
  const addFlag = (code, label, detail) => flags.push({ code, label, detail });
  const addPass = (code, label) => pass.push({ code, label });
  const addNote = (code, label) => notes.push({ code, label });

  const idOk = Boolean(cardItem.id && cardItem.name && cardItem.subject);
  idOk ? addPass('identity', '身份字段齐全') : addFlag('identity', '身份字段缺失', 'id/name/subject 有缺');
  if (ctx.duplicateKeys && ctx.duplicateKeys.has(cardItem.key)) addFlag('duplicate_key', '卡键重复', cardItem.key);

  const rec = firstText(sp.recognize), jud = firstText(sp.judge), exc = firstText(sp.exclude);
  const triOk = rec.length >= 10 && jud.length >= 10 && exc.length >= 10;
  if (!triOk) addFlag('tri_sentence', '三句判据不完整', 'recognize/judge/exclude 至少一段缺失或过短');
  else if (hasPlaceholder(rec + jud + exc)) addFlag('tri_placeholder', '三句疑似占位或截断', '命中占位/截断词');
  else addPass('tri_sentence', '识别/判定/排除三句齐全');

  const seeOk = firstText(card.see).length >= 4 && firstText(card.think).length >= 4 && firstText(card.basis).length >= 4;
  seeOk ? addPass('see_think_basis', '看到/思考/依据齐全') : addFlag('see_think_basis', '看到/思考/依据有缺', 'see/think/basis 至少一项缺失');

  const boundaryText = firstText(card.boundary || lg.boundary || sp.exclude);
  const excCue = hasCue(exc + ' ' + boundaryText, ['不是', '改走', '排除', '不走本卡', '不走此卡', '不走', '不适用', '不考', '不属于', '不能', '不判', '若', '相反', '区别', '对比']);
  const boundaryOk = boundaryText.length >= 8 && excCue;
  boundaryOk ? addPass('boundary', '边界/排除条件明确') : addFlag('boundary', '边界/排除条件偏弱', boundaryText ? '未命中排除/对比式表述' : '边界为空');

  const need = REQ_LOGIC[layer];
  const missing = need.filter((k) => {
    const v = lg[k];
    if (Array.isArray(v)) return v.length === 0 || v.some((x) => !firstText(x));
    return !firstText(v);
  });
  if (missing.length) addFlag('logic_chain', '判定链字段缺失', missing.map((k) => LOGIC_LABEL[k] || k).join('、'));
  else addPass('logic_chain', '判定链字段齐全');

  const steps = Array.isArray(card.steps) ? card.steps : (Array.isArray(card.order) ? card.order : []);
  const pitfalls = Array.isArray(card.pitfalls) ? card.pitfalls : (Array.isArray(card.traps) ? card.traps : []);
  const stepMin = layer === 'type' ? 2 : (layer === 'knowledge' ? 1 : 2);
  const stepOk = steps.length >= stepMin;
  stepOk ? addPass('steps', '步骤可执行') : addFlag('steps', '步骤偏少/为空', (layer === 'composite' ? 'order=' : 'steps=') + steps.length);

  const trapOk = pitfalls.length >= 1;
  trapOk ? addPass('pitfalls', '至少 1 条易错/陷阱') : addFlag('pitfalls', '缺少易错/陷阱', 'pitfalls/traps 为空');

  const needCheckText = layer === 'question' ? firstText(card.answerCheck || lg.check) : firstText(lg.check || card.answerCheck);
  if (!needCheckText) addFlag('check', '检查/核对缺失', 'check/answerCheck 为空');
  else {
    if (layer === 'knowledge') {
      addNote('check_semantics', '原库 logic.check 存的是易错点（如「' + needCheckText.slice(0, 26) + '」），看板按「易错/提醒」显示，不当作检查步骤');
    }
    addPass('check', '检查/核对字段存在');
  }

  const toolChoices = Array.isArray(card.toolChoices) ? card.toolChoices : null;
  if (layer === 'question') {
    if (!toolChoices || toolChoices.length !== 4 || toolChoices.filter((t) => t.correct).length !== 1) addFlag('tool_four', '四工具不合规', '需 4 选 1 正 3 错');
    else addPass('tool_four', '四工具 1 正 3 错');
    const ex = Array.isArray(card.toolExclusions) ? card.toolExclusions : [];
    if (ex.length !== 3 || ex.some((x) => x.correct)) addFlag('tool_exclusions', '错项排除不合规', '需 3 条错项');
    else addPass('tool_exclusions', '三错项排除齐全');
  }
  if (layer === 'model') {
    if (!firstText(card.toolName)) addFlag('tool_four', '工具名缺失', 'toolName 为空');
    else addPass('tool_four', '工具名存在');
  }

  const srcOk = layer === 'knowledge'
    ? Array.isArray(card.sourceRefs) && card.sourceRefs.length > 0
    : layer === 'question'
      ? Boolean(firstText(card.sourceFile) || firstText(card.source))
      : layer === 'model'
        ? Boolean(card.source && firstText(card.source.sourceFile || card.source.questionCardId))
        : Boolean(firstText(card.basis));
  srcOk ? addPass('source', '依据/出处可追溯') : addFlag('source', '缺少出处', layer + ' 出处链为空');

  if (ctx.links) {
    const link = ctx.links(cardItem);
    if (link.missing.length) addFlag('link', '互指断链', link.missing.join('；'));
    else addPass('link', '层级互指闭合');
  }

  if (ctx.duplicateSentenceKeys && ctx.duplicateSentenceKeys.has(cardItem.key)) {
    addFlag('duplicate_sentence', '三句与其他卡完全相同', '需人工判断是否复制粘贴');
  }

  const allText = [rec, jud, exc, firstText(card.think), firstText(card.basis), firstText(card.boundary || lg.boundary)].join(' ');
  const cues = findAbsoluteCues(allText);
  if (cues.length) addNote('absolute_words', '命中「' + cues[0].word + '」…请核对是否过强');
  if (layer === 'knowledge' && !firstText((card.basisParts || {}).keyStep)) addNote('key_step_missing', '原卡缺 keyStep，判定入口回退 steps[0]');

  return { flags, notes, pass, ok: flags.length === 0, passCount: pass.length, totalRules: pass.length + flags.length };
}

export function linkChecker(cards) {
  const idsByLayer = new Map();
  for (const layer of LAYER_ORDER) idsByLayer.set(layer, new Set(cards.filter((x) => x.layer === layer).map((x) => x.id)));
  const allIds = new Set(cards.map((x) => x.id));
  return (cardItem) => {
    const { layer, card } = cardItem;
    const missing = [];
    const need = (layerName, id, label) => {
      if (!id) return;
      if (!idsByLayer.get(layerName).has(id)) missing.push(label + '→' + id);
    };
    if (layer === 'question') {
      if (card.typeCardId) need('type', card.typeCardId, '题型卡');
      for (const cid of card.compositeIds || []) need('composite', cid, '复合卡');
    }
    if (layer === 'type') {
      for (const qid of card.questionIds || []) if (!allIds.has(qid)) missing.push('真题→' + qid);
    }
    if (layer === 'composite') {
      for (const qid of card.questionIds || []) if (!allIds.has(qid)) missing.push('真题→' + qid);
      if ((card.components || []).length < 2) missing.push('组件少于 2');
      if (!firstText(card.interface)) missing.push('接口为空');
    }
    if (layer === 'model') {
      if (card.typeCardId) need('type', card.typeCardId, '题型卡');
      for (const cid of card.compositeIds || []) need('composite', cid, '复合卡');
      for (const qid of card.questionIds || []) if (!allIds.has(qid)) missing.push('真题→' + qid);
      if (!card.familyId) missing.push('familyId 为空');
    }
    return { missing };
  };
}

export function auditAll(sources, cardSet) {
  const cards = cardSet.cards;
  const keyCounts = new Map();
  for (const c of cards) keyCounts.set(c.key, (keyCounts.get(c.key) || 0) + 1);
  const duplicateKeys = new Set([...keyCounts.entries()].filter(([, n]) => n > 1).map(([k]) => k));
  const links = linkChecker(cards);
  const items = cards.map((c) => ({ key: c.key, id: c.id, layer: c.layer, subject: c.subject, name: c.name, audit: autoAudit(c, { duplicateKeys, links }) }));
  const flaggedCards = items.filter((x) => x.audit.flags.length);
  const counts = (list, get) => {
    const out = {};
    for (const x of list) for (const y of get(x)) out[y.code] = (out[y.code] || 0) + 1;
    return out;
  };
  const notesByCode = counts(items, (x) => x.audit.notes);
  for (const code of ['check_semantics', 'absolute_words', 'key_step_missing']) if (!(code in notesByCode)) notesByCode[code] = 0;
  return {
    total: items.length,
    byLayer: Object.fromEntries(LAYER_ORDER.map((l) => [l, items.filter((x) => x.layer === l).length])),
    bySubject: Object.fromEntries(SUBJECT_ORDER.map((s) => [s, items.filter((x) => x.subject === s).length])),
    flagged: flaggedCards.length,
    flaggedCards: flaggedCards.map((x) => ({ key: x.key, id: x.id, subject: x.subject, flags: x.audit.flags })),
    notesByCode,
    flagsByCode: counts(items, (x) => x.audit.flags),
    items
  };
}
