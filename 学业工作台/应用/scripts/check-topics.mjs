#!/usr/bin/env node
/* 专题闸门 v2：校验 content/topics/** 的结构、三层字段、引用、槽位、工具边与专题内指针；不改数据、不造内容。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.resolve(APP, '..', 'content');
const fails = [];
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));

const ID_RE = /^[A-Z]{2}-T-[A-Z0-9]+(-[A-Z]+[0-9]{2,}|-[0-9]{2,})?$/;
const ID_TEXT_RE = /(?<![A-Za-z0-9])(?:YW|SX|YY|WL|HX|SW|QJ|LG)-[A-Z0-9]{1,6}(?:-[A-Z0-9]{1,6})*(?![A-Za-z0-9])/;
const DEEP_KEYS = ['detail', 'algebra', 'graph', 'steps', 'pitfalls'];
const TYPES = {
  deep: { req: [], opt: DEEP_KEYS },
  dimension: { req: ['id', 'term', 'gloss', 'deep', 'refs'], opt: ['sym', 'level', 'gap'] },
  cell: { req: ['dim', 'line', 'refs'], opt: ['gloss', 'level', 'gap'] },
  entity: { req: ['id', 'term', 'role', 'sym', 'gloss', 'refs', 'cells'], opt: ['deep', 'level', 'gap'] },
  combo: { req: ['id', 'term', 'kind', 'gloss', 'deep', 'refs'], opt: ['sym', 'level', 'gap'] },
  exam: { req: ['id', 'term', 'form', 'gloss', 'deep', 'refs'], opt: ['level', 'gap'] },
  method: { req: ['id', 'term', 'gloss', 'steps', 'refs'], opt: ['deep', 'level', 'gap'] },
  toolEdge: { req: ['tool', 'mode', 'why', 'at'], opt: [] },
  openSlot: { req: ['id', 'kind', 'name', 'at', 'status', 'accept'], opt: [] }
};
const ROLES = new Set(['基本初等函数', '组合对象', '模型函数', '对象', '过程', '方法', '语篇', '文体']);
const ARCHETYPES = new Set(['object-dossier', 'object-matrix', 'process-condition', 'method-variant', 'text-item', 'writing-block']);
const FACES = new Set(['term-zh', 'term-en', 'term-symbol', 'term-text']);
const MODES = new Set(['看图', '试算', '变形', '解题']);
const SUBJECTS = new Set(['SX', 'WL', 'HX', 'SW', 'YW', 'YY']);
const REF_KEYS = new Set(['cards', 'quiz', 'figures', 'methods', 'tools', 'method']);
const TOPIC_KEYS = new Set(['schemaVersion', 'kind', 'id', 'subject', 'title', 'archetype', 'face', 'volume', 'boardIds', 'chapterIds', 'status', 'note', 'summary', 'revision', 'updated', 'openSlots', 'chain', 'dimensions', 'entities', 'combos', 'exam', 'methods', 'toolEdges']);
const TOPIC_REQ = ['schemaVersion', 'kind', 'id', 'subject', 'title', 'archetype', 'volume', 'boardIds', 'status', 'summary', 'chain', 'dimensions', 'entities', 'combos', 'exam', 'methods', 'toolEdges'];

if (!fs.existsSync(path.join(CONTENT, 'schemas', 'topic.schema.json'))) fails.push('缺 content/schemas/topic.schema.json');

const boardIds = new Set();
const cardIds = new Set();
const archivedCardIds = new Set();
for (const f of fs.existsSync(path.join(CONTENT, 'knowledge', 'boards')) ? fs.readdirSync(path.join(CONTENT, 'knowledge', 'boards')).filter(x => x.endsWith('.json')) : []) {
  const b = readJson(path.join(CONTENT, 'knowledge', 'boards', f));
  if (b.board && b.board.id) boardIds.add(b.board.id);
  for (const c of b.cards || []) if (c.id) cardIds.add(c.id);
}
for (const c of (readJson(path.join(CONTENT, 'knowledge', 'unassigned.json')).cards || [])) if (c.id) cardIds.add(c.id);
const archiveDir = path.join(CONTENT, 'knowledge', 'out-of-scope');
if (fs.existsSync(archiveDir)) {
  for (const f of fs.readdirSync(archiveDir).filter(x => x.endsWith('.json'))) {
    for (const c of (readJson(path.join(archiveDir, f)).cards || [])) if (c.id) { cardIds.add(c.id); archivedCardIds.add(c.id); }
  }
}
const figureIds = new Set((readJson(path.join(CONTENT, 'knowledge', 'figures.json')).items || []).map(f => f.id).filter(Boolean));
const methodIds = new Set();
const methods = readJson(path.join(CONTENT, 'methods', 'registry.json'));
for (const m of methods.methods || []) if (m.id) methodIds.add(m.id);
for (const g of methods.subjectMethods || []) for (const m of g.items || []) if (m.id) methodIds.add(m.id);
const toolIds = new Set((readJson(path.join(CONTENT, 'indexes', 'tool-index.json')).tools || []).map(t => t.id).filter(Boolean));

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.json')) out.push(p);
  }
  return out;
}
function keysCheck(obj, type, where) {
  const spec = TYPES[type];
  const allowed = new Set([...spec.req, ...spec.opt]);
  for (const k of spec.req) if (!(k in obj)) fails.push(`${where} 缺字段 ${k}`);
  for (const k of Object.keys(obj)) if (!allowed.has(k)) fails.push(`${where} 多出字段 ${k}`);
}
function checkGap(g, where) {
  if (g == null) return;
  if (!Array.isArray(g) || g.some(x => typeof x !== 'string' || !x.trim())) fails.push(`${where}.gap 必须是非空字符串数组`);
}
let archivedCardRefs = 0;
function checkRefs(refs, where) {
  if (!refs || typeof refs !== 'object' || Array.isArray(refs)) { fails.push(`${where}.refs 缺失或不是对象`); return; }
  for (const k of Object.keys(refs)) if (!REF_KEYS.has(k)) fails.push(`${where}.refs 含未知键 ${k}`);
  const sets = { cards: cardIds, figures: figureIds, methods: methodIds, tools: toolIds };
  for (const [k, set] of Object.entries(sets)) {
    if (refs[k] == null) continue;
    if (!Array.isArray(refs[k])) { fails.push(`${where}.refs.${k} 不是数组`); continue; }
    for (const id of refs[k]) {
      if (!set.has(id)) fails.push(`${where}.refs.${k} 悬空：${id}`);
      else if (k === 'cards' && archivedCardIds.has(id)) archivedCardRefs++;
    }
  }
  if (refs.quiz != null) {
    if (!Array.isArray(refs.quiz)) fails.push(`${where}.refs.quiz 不是数组`);
    else if (refs.quiz.length) fails.push(`${where}.refs.quiz 必须为空（自产题库已隔离）：${refs.quiz.join(',')}`);
  }
  if (refs.method != null && (typeof refs.method !== 'string' || !methodIds.has(refs.method))) fails.push(`${where}.refs.method 悬空：${refs.method}`);
}
function checkDeep(deep, gap, where) {
  if (!deep || typeof deep !== 'object' || Array.isArray(deep)) { fails.push(`${where}.deep 缺失或不是对象`); return false; }
  keysCheck(deep, 'deep', where);
  if (deep.detail != null && (typeof deep.detail !== 'string' || !deep.detail.trim())) fails.push(`${where}.deep.detail 必须是非空字符串`);
  for (const k of ['algebra', 'graph', 'steps', 'pitfalls']) {
    if (deep[k] == null) continue;
    if (!Array.isArray(deep[k]) || deep[k].some(x => typeof x !== 'string' || !x.trim())) fails.push(`${where}.deep.${k} 必须是非空字符串数组`);
  }
  const has = typeof deep.detail === 'string' && deep.detail.trim() || ['algebra', 'graph', 'steps', 'pitfalls'].some(k => Array.isArray(deep[k]) && deep[k].length);
  if (!has && !(Array.isArray(gap) && gap.length)) fails.push(`${where} deep 为空且 gap 为空`);
  return !!has;
}
function checkText(s, where, limit) {
  if (typeof s !== 'string' || !s.trim()) { fails.push(`${where} 不能为空`); return; }
  if (limit && s.length > limit) fails.push(`${where} 超过 ${limit} 字：${s.length}`);
  if (ID_TEXT_RE.test(s)) fails.push(`${where} 可见文本含内部编号`);
}
function checkLevel(x, where) {
  if (x.level != null && !['core', 'minor'].includes(x.level)) fails.push(`${where}.level 不合法：${x.level}`);
}
function hasCore(list) {
  return !list.length || list.some(x => (x.level || 'core') === 'core');
}

const files = walk(path.join(CONTENT, 'topics'));
const topicIds = new Set();
let cellCount = 0, gapCount = 0, slotCount = 0, active = 0;

for (const file of files) {
  const rel = path.relative(CONTENT, file).replace(/\\/g, '/');
  let t;
  try { t = readJson(file); } catch (e) { fails.push(`${rel} 不是合法 JSON：${e.message}`); continue; }
  if (!t || typeof t !== 'object') { fails.push(`${rel} 根节点不是对象`); continue; }
  for (const k of TOPIC_REQ) if (!(k in t)) fails.push(`${rel} 缺字段 ${k}`);
  for (const k of Object.keys(t)) if (!TOPIC_KEYS.has(k)) fails.push(`${rel} 多出字段 ${k}`);
  const where = rel;
  if (t.schemaVersion !== 2) fails.push(`${where} schemaVersion 必须为 2`);
  if (t.kind !== 'topic') fails.push(`${where} kind 必须为 topic`);
  if (typeof t.id !== 'string' || !ID_RE.test(t.id)) fails.push(`${where} id 不合法：${t.id}`);
  if (topicIds.has(t.id)) fails.push(`${where} 专题 id 重复：${t.id}`);
  topicIds.add(t.id);
  if (!SUBJECTS.has(t.subject)) fails.push(`${where} subject 不合法：${t.subject}`);
  if (!ARCHETYPES.has(t.archetype)) fails.push(`${where} archetype 不合法：${t.archetype}`);
  if (t.face != null && !FACES.has(t.face)) fails.push(`${where} face 不合法：${t.face}`);
  if (!['draft', 'active', 'archived'].includes(t.status)) fails.push(`${where} status 不合法：${t.status}`);
  if (t.status === 'active') active++;
  const dirSub = path.basename(path.dirname(file));
  if (dirSub !== t.subject) fails.push(`${where} 目录学科 ${dirSub} 与 subject ${t.subject} 不一致`);
  if (!Array.isArray(t.boardIds) || !t.boardIds.length) fails.push(`${where} boardIds 必须非空`);
  else for (const b of t.boardIds) if (!boardIds.has(b)) fails.push(`${where} boardIds 悬空：${b}`);
  for (const [k, lim] of [['title', 40], ['summary', 200]]) if (typeof t[k] === 'string') checkText(t[k], `${where}.${k}`, lim);
  if (t.revision != null && (!Number.isInteger(t.revision) || t.revision < 1)) fails.push(`${where}.revision 必须是正整数`);
  if (t.updated != null && (typeof t.updated !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.updated))) fails.push(`${where}.updated 必须是 YYYY-MM-DD`);
  if (!Array.isArray(t.chain) || t.chain.length < 3 || t.chain.length > 6) fails.push(`${where}.chain 必须是 3–6 步`);
  else t.chain.forEach((s, i) => checkText(s, `${where}.chain[${i}]`, 40));

  const own = new Set();
  const addOwn = (id, w) => {
    if (typeof id !== 'string' || !ID_RE.test(id)) { fails.push(`${w} id 不合法：${id}`); return; }
    if (own.has(id)) fails.push(`${w} 专题内 id 重复：${id}`);
    own.add(id);
  };
  const dims = Array.isArray(t.dimensions) ? t.dimensions : [];
  const ents = Array.isArray(t.entities) ? t.entities : [];
  const combos = Array.isArray(t.combos) ? t.combos : [];
  const exams = Array.isArray(t.exam) ? t.exam : [];
  const ms = Array.isArray(t.methods) ? t.methods : [];
  for (const [k, arr] of [['dimensions', dims], ['entities', ents], ['combos', combos], ['exam', exams], ['methods', ms]]) {
    if (!hasCore(arr)) fails.push(`${where}.${k} 至少要有 1 个 core 条目`);
  }

  const dimIds = new Set();
  dims.forEach((d, i) => {
    const w = `${where} dimensions[${i}]`;
    keysCheck(d, 'dimension', w); addOwn(d.id, w); dimIds.add(d.id); checkLevel(d, w);
    checkText(d.term, `${w}.term`, 20); checkText(d.gloss, `${w}.gloss`, 80);
    if (d.sym != null && typeof d.sym !== 'string') fails.push(`${w}.sym 必须是字符串`);
    checkDeep(d.deep, d.gap, w); checkRefs(d.refs, w); checkGap(d.gap, w); gapCount += Array.isArray(d.gap) ? d.gap.length : 0;
  });
  ents.forEach((e, i) => {
    const w = `${where} entities[${i}]`;
    keysCheck(e, 'entity', w); addOwn(e.id, w); checkLevel(e, w);
    if (!ROLES.has(e.role)) fails.push(`${w}.role 不合法：${e.role}`);
    checkText(e.term, `${w}.term`, 24); checkText(e.gloss, `${w}.gloss`, 80);
    if (typeof e.sym !== 'string') fails.push(`${w}.sym 必须是字符串`);
    if (e.deep != null) checkDeep(e.deep, e.gap, w);
    checkRefs(e.refs, w); checkGap(e.gap, w); gapCount += Array.isArray(e.gap) ? e.gap.length : 0;
    if (!Array.isArray(e.cells)) { fails.push(`${w}.cells 不是数组`); return; }
    const seenDims = new Set();
    e.cells.forEach((c, j) => {
      const cw = `${w}.cells[${j}]`;
      keysCheck(c, 'cell', cw); cellCount++; checkLevel(c, cw);
      if (!dimIds.has(c.dim)) fails.push(`${cw}.dim 未指向本专题维度：${c.dim}`);
      if (seenDims.has(c.dim)) fails.push(`${cw}.dim 在同一对象内重复：${c.dim}`);
      seenDims.add(c.dim);
      checkText(c.line, `${cw}.line`, 60);
      if (c.gloss != null) checkText(c.gloss, `${cw}.gloss`, 80);
      checkRefs(c.refs, cw); checkGap(c.gap, cw); gapCount += Array.isArray(c.gap) ? c.gap.length : 0;
    });
  });
  combos.forEach((c, i) => {
    const w = `${where} combos[${i}]`;
    keysCheck(c, 'combo', w); addOwn(c.id, w); checkLevel(c, w);
    checkText(c.term, `${w}.term`, 24); checkText(c.gloss, `${w}.gloss`, 80);
    if (typeof c.kind !== 'string' || !c.kind.trim()) fails.push(`${w}.kind 不能为空`);
    if (c.sym != null && typeof c.sym !== 'string') fails.push(`${w}.sym 必须是字符串`);
    checkDeep(c.deep, c.gap, w); checkRefs(c.refs, w); checkGap(c.gap, w); gapCount += Array.isArray(c.gap) ? c.gap.length : 0;
  });
  exams.forEach((x, i) => {
    const w = `${where} exam[${i}]`;
    keysCheck(x, 'exam', w); addOwn(x.id, w); checkLevel(x, w);
    checkText(x.term, `${w}.term`, 24); checkText(x.gloss, `${w}.gloss`, 80);
    if (typeof x.form !== 'string' || !x.form.trim()) fails.push(`${w}.form 不能为空`);
    checkDeep(x.deep, x.gap, w); checkRefs(x.refs, w); checkGap(x.gap, w); gapCount += Array.isArray(x.gap) ? x.gap.length : 0;
  });
  ms.forEach((m, i) => {
    const w = `${where} methods[${i}]`;
    keysCheck(m, 'method', w); addOwn(m.id, w); checkLevel(m, w);
    checkText(m.term, `${w}.term`, 24); checkText(m.gloss, `${w}.gloss`, 80);
    if (!Array.isArray(m.steps) || !m.steps.length || m.steps.length > 4) fails.push(`${w}.steps 必须为 1–4 步`);
    else m.steps.forEach((s, j) => checkText(s, `${w}.steps[${j}]`, 40));
    if (m.deep != null) checkDeep(m.deep, m.gap, w);
    checkRefs(m.refs, w); checkGap(m.gap, w); gapCount += Array.isArray(m.gap) ? m.gap.length : 0;
  });
  (Array.isArray(t.toolEdges) ? t.toolEdges : []).forEach((edge, i) => {
    const w = `${where} toolEdges[${i}]`;
    keysCheck(edge, 'toolEdge', w);
    if (!toolIds.has(edge.tool)) fails.push(`${w}.tool 不在 tool-index：${edge.tool}`);
    if (!MODES.has(edge.mode)) fails.push(`${w}.mode 不合法：${edge.mode}`);
    if (typeof edge.why !== 'string' || !edge.why.trim()) fails.push(`${w}.why 不能为空`);
    if (!Array.isArray(edge.at) || !edge.at.length) fails.push(`${w}.at 必须非空`);
    else for (const id of edge.at) if (!own.has(id)) fails.push(`${w}.at 未指向本专题内 id：${id}`);
  });
  const slotIds = new Set();
  (Array.isArray(t.openSlots) ? t.openSlots : []).forEach((s, i) => {
    const w = `${where} openSlots[${i}]`;
    keysCheck(s, 'openSlot', w); slotCount++;
    if (typeof s.id !== 'string' || !ID_RE.test(s.id)) fails.push(`${w}.id 不合法：${s.id}`);
    if (slotIds.has(s.id)) fails.push(`${w}.id 重复：${s.id}`);
    slotIds.add(s.id);
    if (!['card', 'figure', 'method', 'tool', 'quiz', 'text'].includes(s.kind)) fails.push(`${w}.kind 不合法：${s.kind}`);
    if (!['open', 'filled'].includes(s.status)) fails.push(`${w}.status 不合法：${s.status}`);
    checkText(s.name, `${w}.name`, 40);
    if (typeof s.accept !== 'string' || !s.accept.trim()) fails.push(`${w}.accept 不能为空`);
    if (!Array.isArray(s.at) || !s.at.length) fails.push(`${w}.at 必须非空`);
    else for (const id of s.at) if (!own.has(id)) fails.push(`${w}.at 未指向本专题内 id：${id}`);
  });
}

if (fails.length) {
  for (const f of fails) console.log('FAIL ' + f);
} else {
  console.log(`PASS 专题源：${files.length} 个专题（active ${active}） / ${cellCount} 格 / ${gapCount} 条缺口 / ${slotCount} 个具名槽位 / ${topicIds.size} 个专题 id；引用、深读字段与工具边全部可解析（另册卡引用 ${archivedCardRefs} 条，专题页不渲染）`);
}
console.log(`check-topics：FAIL ${fails.length}`);
process.exit(fails.length ? 1 : 0);