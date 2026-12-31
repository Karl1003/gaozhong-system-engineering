import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256, loadSources, buildCardSet, auditAll, textOf, firstText } from './audit-lib.mjs';
import { PACKAGE_ID, BASE_DATE, BASE_FILES, BASE_SHA, KEYSTEP_IDS, V19_REPLACEMENTS, WL_COMPOSITE_FIX, WL_REPLACEMENTS } from './patch-spec.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const clone = (x) => JSON.parse(JSON.stringify(x));
const writeJson = (file, obj) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n', 'utf8'); };

function readBase(key) {
  const file = path.join(P209, BASE_FILES[key]);
  const raw = fs.readFileSync(file);
  const actual = sha256(raw);
  if (actual !== BASE_SHA[key]) throw new Error('基线 SHA 不符：' + key + ' ' + actual);
  return { data: JSON.parse(raw.toString('utf8')), raw, sha256: actual, bytes: raw.length };
}

function diffValues(before, after, p = '') {
  if (before === after) return [];
  const isObj = (v) => v !== null && typeof v === 'object';
  if (!isObj(before) || !isObj(after)) return [{ path: p, before: before === undefined ? null : before, after: after === undefined ? null : after }];
  const out = [];
  if (Array.isArray(before) && Array.isArray(after)) {
    const n = Math.max(before.length, after.length);
    for (let i = 0; i < n; i++) out.push(...diffValues(before[i], after[i], p ? p + '[' + i + ']' : '[' + i + ']'));
    return out;
  }
  if (Array.isArray(before) !== Array.isArray(after)) return [{ path: p, before, after }];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const k of keys) out.push(...diffValues(before[k], after[k], p ? p + '.' + k : k));
  return out;
}

function replaceDeep(value, pairs, counts) {
  if (typeof value === 'string') {
    let s = value;
    for (const [from, to] of pairs) {
      const parts = s.split(from);
      if (parts.length > 1) {
        counts.push({ from, to, count: parts.length - 1 });
        s = parts.join(to);
      }
    }
    return s;
  }
  if (Array.isArray(value)) return value.map((v) => replaceDeep(v, pairs, counts));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = replaceDeep(v, pairs, counts);
    return out;
  }
  return value;
}

function naiveCues(card) {
  const sp = card.sentenceParts || {};
  const lg = card.logic || {};
  const fields = [
    ['sentenceParts.recognize', sp.recognize], ['sentenceParts.judge', sp.judge], ['sentenceParts.exclude', sp.exclude],
    ['think', card.think], ['basis', card.basis], ['boundary', card.boundary], ['logic.boundary', lg.boundary]
  ];
  const out = [];
  const re = /绝对|一定|永远|所有都/g;
  for (const [name, value] of fields) {
    const s = textOf(value);
    if (!s) continue;
    for (const m of s.matchAll(re)) {
      out.push({ field: name, word: m[0], context: s.slice(Math.max(0, m.index - 18), Math.min(s.length, m.index + m[0].length + 22)) });
    }
  }
  return out;
}

function falsePositiveReasons(allText) {
  const reasons = [];
  if (/绝对化|全称绝对词|绝对项/.test(allText)) reasons.push('元语言/对象词（描述选项或方法，不是自身下断言）');
  if (/不一定|是否一定|有一定/.test(allText)) reasons.push('让步或设问/不定指（“不一定/是否一定/有一定”）');
  if (/第一定律/.test(allText)) reasons.push('专名（“第一定律”含“一定”字串）');
  if (/绝对值|绝对误差|绝对零度|绝对黑体/.test(allText)) reasons.push('学科术语（数学/物理专名）');
  if (/一定(?:条件|区域|地域|次序|天数|时|范围)|同一定义|这一定性/.test(allText)) reasons.push('固定搭配/跨词字串');
  return reasons;
}

const base = { judgment: readBase('judgment'), physics: readBase('physics'), models: readBase('models') };
const baseSources = { judgment: { data: base.judgment.data }, physics: { data: base.physics.data }, models: { data: base.models.data } };
const baseCardSet = buildCardSet(baseSources);
const baseAudit = auditAll(baseSources, baseCardSet);

const jNew = clone(base.judgment.data);
const wlNew = clone(base.physics.data);
const changes = [];

const v19Changed = new Map();
for (const spec of V19_REPLACEMENTS) {
  const idx = jNew.knowledgeCards.findIndex((c) => c.id === spec.id);
  if (idx < 0) throw new Error('找不到 v19 卡：' + spec.id);
  const before = clone(jNew.knowledgeCards[idx]);
  const counts = [];
  const after = replaceDeep(before, spec.pairs, counts);
  if (!counts.length) throw new Error('替换未命中：' + spec.id);
  jNew.knowledgeCards[idx] = after;
  const fieldDiffs = diffValues(before, after, '');
  v19Changed.set(spec.id, { spec, fieldDiffs });
  changes.push({ layer: 'knowledge', id: spec.id, category: spec.category, reason: spec.reason, appliedReplacements: counts, fieldDiffs });
}

const keyStepChanges = [];
for (const id of KEYSTEP_IDS) {
  const idx = jNew.knowledgeCards.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('找不到 keyStep 卡：' + id);
  const before = clone(jNew.knowledgeCards[idx]);
  if (firstText(before.basisParts?.keyStep)) throw new Error('keyStep 原本非空：' + id);
  const criterion = firstText(before.basisParts?.criterion);
  if (!criterion) throw new Error('criterion 为空：' + id);
  const after = clone(before);
  after.basisParts.keyStep = criterion;
  const oldBasis = firstText(after.basis);
  after.basis = '关键一步：' + criterion + '；' + oldBasis;
  jNew.knowledgeCards[idx] = after;
  const fieldDiffs = diffValues(before, after, '');
  keyStepChanges.push({ layer: 'knowledge', id, name: after.name, subject: after.subject, criterion, fieldDiffs });
  changes.push({ layer: 'knowledge', id, category: '补全 keyStep', reason: '原卡 basisParts.keyStep 为空；按全库 812 张既有口径取 basisParts.criterion 并回填 basis 的「关键一步」。', fieldDiffs });
}

jNew.version = 'v2.1.1-priority-candidate';
jNew.generatedAt = BASE_DATE;
jNew.candidateMeta = { packageId: PACKAGE_ID, baseVersion: base.judgment.data.version, baseSha256: BASE_SHA.judgment, note: '优先队列候选修订：7 张物理复合卡 logic 补键、53 条绝对化提示复核、13 条 keyStep 补全；未改正式 v19/v1.0 源件。' };

const wlChanged = new Map();
for (const id of Object.keys(WL_COMPOSITE_FIX)) {
  const idx = wlNew.compositeCards.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('找不到物理复合卡：' + id);
  const before = clone(wlNew.compositeCards[idx]);
  const fix = WL_COMPOSITE_FIX[id];
  const old = before.logic || {};
  before.logic = {
    signal: old.signal,
    candidate: old.candidate,
    components: old.components,
    criterion: fix.criterion,
    interface: old.interface,
    boundary: fix.boundary,
    check: old.check
  };
  const counts = [];
  let after = before;
  const wlSpec = WL_REPLACEMENTS.find((x) => x.id === id);
  if (wlSpec) after = replaceDeep(after, wlSpec.pairs, counts);
  wlNew.compositeCards[idx] = after;
  const fieldDiffs = diffValues(wlNew.compositeCards[idx] ? clone(base.physics.data.compositeCards[idx]) : before, after, '');
  wlChanged.set(id, { fix, fieldDiffs });
  changes.push({
    layer: 'composite', id, name: after.name, subject: after.subject, category: '判定链补键',
    reason: '原卡 logic 对象缺 criterion 与 boundary；从 howCombine/sentenceParts/boundary 收束出判据句与排除边界，补齐复合层 7 个必填键。',
    addedLogic: { criterion: fix.criterion, boundary: fix.boundary },
    appliedReplacements: counts, fieldDiffs
  });
}

wlNew.version = 'v1.0.1-priority-candidate';
wlNew.generatedAt = '2026-12-31';
wlNew.candidateMeta = { packageId: PACKAGE_ID, baseVersion: base.physics.data.version, baseSha256: BASE_SHA.physics, note: '优先队列候选修订：7 张复合判断卡 logic 补 criterion/boundary；CP-WL-03 think 去“一定”。未改正式物理15题判断卡-v1。' };

// Write data files
fs.mkdirSync(path.join(HERE, 'data'), { recursive: true });
const judgmentText = JSON.stringify(jNew, null, 2) + '\n';
const physicsText = JSON.stringify(wlNew, null, 2) + '\n';
fs.writeFileSync(path.join(HERE, 'data/应试判断逻辑库.json'), judgmentText, 'utf8');
fs.writeFileSync(path.join(HERE, 'data/物理15题判断卡-v1.json'), physicsText, 'utf8');
fs.copyFileSync(path.join(P209, BASE_FILES.models), path.join(HERE, 'data/unified-model-cards.json'));

// Re-audit candidate
const candLoad = loadSources(HERE);
const candCards = buildCardSet(candLoad);
const candAudit = auditAll(candLoad, candCards);

// Triage all 53 naive absolute flags
const baseKeyToCard = new Map(baseCardSet.cards.map((c) => [c.key, c]));
const triage = [];
for (const item of baseAudit.items) {
  const cardItem = baseKeyToCard.get(item.key);
  const cues = naiveCues(cardItem.card);
  if (!cues.length) continue;
  const allText = textOf([cardItem.card.sentenceParts, cardItem.card.think, cardItem.card.basis, cardItem.card.boundary, cardItem.card.logic?.boundary]);
  const v19 = v19Changed.get(item.id);
  const wl = item.layer === 'composite' && item.subject === '物理' ? wlChanged.get(item.id) : null;
  const wlSpec = WL_REPLACEMENTS.find((x) => x.id === item.id);
  if (v19) {
    triage.push({ key: item.key, id: item.id, layer: item.layer, subject: item.subject, name: item.name, classification: '已改写', category: v19.spec.category, reason: v19.spec.reason, cueSamples: [...new Set(cues.map((c) => c.field + '：…' + c.context + '…'))].slice(0, 4), fieldDiffs: v19.fieldDiffs });
  } else if (wlSpec) {
    triage.push({ key: item.key, id: item.id, layer: item.layer, subject: item.subject, name: item.name, classification: '已改写', category: wlSpec.category, reason: wlSpec.reason, cueSamples: [...new Set(cues.map((c) => c.field + '：…' + c.context + '…'))].slice(0, 4), fieldDiffs: wl ? wl.fieldDiffs : [] });
  } else {
    const reasons = falsePositiveReasons(allText);
    if (!reasons.length) throw new Error('53 条中有未分类项：' + item.key + ' cues=' + JSON.stringify(cues.slice(0, 2)));
    triage.push({ key: item.key, id: item.id, layer: item.layer, subject: item.subject, name: item.name, classification: '误报排除', reasons, category: '检测口径复核', reason: '命中词属于学科术语、专名、固定搭配、元语言或让步/设问，并非自身下绝对化断言；不改原文。', cueSamples: [...new Set(cues.map((c) => c.field + '：…' + c.context + '…'))].slice(0, 3), fieldDiffs: [] });
  }
}

const summary = {
  totalCards: candAudit.total,
  hardFix: { cards: Object.keys(WL_COMPOSITE_FIX).length, hardFlagsBeforeV2: baseAudit.flagged, hardFlagsAfter: candAudit.flagged },
  absolute: {
    naiveFlaggedCards: triage.length,
    rewordedCards: triage.filter((x) => x.classification === '已改写').length,
    falsePositiveCards: triage.filter((x) => x.classification === '误报排除').length,
    v2Before: baseAudit.notesByCode.absolute_words || 0,
    v2After: candAudit.notesByCode.absolute_words || 0
  },
  keyStep: { cards: keyStepChanges.length, beforeMissing: baseAudit.notesByCode.key_step_missing || 0, afterMissing: candAudit.notesByCode.key_step_missing || 0 },
  touchedCards: [...new Set(changes.map((c) => c.layer + ':' + c.id))].length,
  changesTotal: changes.length
};

const report = {
  schema: 'p209/priority-patch-report/v1',
  packageId: PACKAGE_ID,
  generatedAt: BASE_DATE,
  baseSources: {
    judgment: { path: BASE_FILES.judgment, sha256: base.judgment.sha256, bytes: base.judgment.bytes },
    physics: { path: BASE_FILES.physics, sha256: base.physics.sha256, bytes: base.physics.bytes },
    models: { path: BASE_FILES.models, sha256: base.models.sha256, bytes: base.models.bytes }
  },
  candidateSources: {
    judgment: { path: 'data/应试判断逻辑库.json', sha256: candLoad.judgment.sha256, bytes: candLoad.judgment.bytes },
    physics: { path: 'data/物理15题判断卡-v1.json', sha256: candLoad.physics.sha256, bytes: candLoad.physics.bytes },
    models: { path: 'data/unified-model-cards.json', sha256: candLoad.models.sha256, bytes: candLoad.models.bytes }
  },
  summary,
  before: { total: baseAudit.total, byLayer: baseAudit.byLayer, bySubject: baseAudit.bySubject, flagged: baseAudit.flagged, flagsByCode: baseAudit.flagsByCode, notesByCode: baseAudit.notesByCode },
  after: { total: candAudit.total, byLayer: candAudit.byLayer, bySubject: candAudit.bySubject, flagged: candAudit.flagged, flagsByCode: candAudit.flagsByCode, notesByCode: candAudit.notesByCode },
  triage,
  changes,
  keyStepChanges,
  hardFixes: Object.keys(WL_COMPOSITE_FIX).map((id) => {
    const c = wlChanged.get(id);
    const card = candLoad.physics.data.compositeCards.find((x) => x.id === id);
    return { key: 'composite:' + id, id, subject: '物理', name: card.name, addedLogic: { criterion: c.fix.criterion, boundary: c.fix.boundary }, fieldDiffs: c.fieldDiffs };
  }),
  composition: {
    v19Edits: V19_REPLACEMENTS.length,
    physicsCompositeEdits: Object.keys(WL_COMPOSITE_FIX).length,
    physicsTextEdits: WL_REPLACEMENTS.length,
    keyStepEdits: KEYSTEP_IDS.length,
    modelsChanged: 0
  }
};

writeJson(path.join(HERE, 'changes.json'), report);
writeJson(path.join(HERE, 'reports/priority-before-after.json'), {
  schema: 'p209/priority-before-after/v1',
  packageId: PACKAGE_ID,
  generatedAt: BASE_DATE,
  before: report.before,
  after: report.after,
  summary
});

const templatePath = path.join(HERE, 'template.html');
if (!fs.existsSync(templatePath)) throw new Error('缺少 template.html，无法生成离线审阅页');
const template = fs.readFileSync(templatePath, 'utf8');
if (!template.includes('__P19_1_PAYLOAD__')) throw new Error('template.html 缺少载荷占位符');
const subjectOrder = ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'];
const absSubjects = subjectOrder.filter((s) => triage.some((x) => x.subject === s));
const payload = {
  packageId: PACKAGE_ID,
  summary,
  before: report.before,
  after: report.after,
  formPassBefore: report.before.total - report.before.flagged,
  formPassAfter: report.after.total - report.after.flagged,
  hardFixes: report.hardFixes,
  triage: report.triage,
  keyStepChanges: report.keyStepChanges,
  absSubjects
};
const payloadJson = JSON.stringify(payload)
  .replace(/</g, '\\u003c')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029');
fs.writeFileSync(path.join(HERE, 'index.html'), template.replace('__P19_1_PAYLOAD__', () => payloadJson), 'utf8');

console.log(JSON.stringify({
  build: 'P19_1_CANDIDATE_BUILD_OK',
  packageId: PACKAGE_ID,
  total: candAudit.total,
  beforeFlagged: baseAudit.flagged,
  afterFlagged: candAudit.flagged,
  beforeAbsolute: baseAudit.notesByCode.absolute_words || 0,
  afterAbsolute: candAudit.notesByCode.absolute_words || 0,
  beforeKeyStepMissing: baseAudit.notesByCode.key_step_missing || 0,
  afterKeyStepMissing: candAudit.notesByCode.key_step_missing || 0,
  triage: triage.length,
  reworded: summary.absolute.rewordedCards,
  falsePositive: summary.absolute.falsePositiveCards,
  changes: changes.length,
  hashes: {
    judgment: candLoad.judgment.sha256,
    physics: candLoad.physics.sha256,
    models: candLoad.models.sha256,
    changes: sha256(fs.readFileSync(path.join(HERE, 'changes.json'))),
    review: sha256(fs.readFileSync(path.join(HERE, 'index.html')))
  }
}, null, 2));
