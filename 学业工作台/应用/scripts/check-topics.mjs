#!/usr/bin/env node
/* 专题闸门：校验 content/topics/** 的结构、引用、工具边与专题内指针；不改数据、不造内容。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.resolve(APP, '..', 'content');
const fails = [];
const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const warn = msg => console.log('WARN ' + msg);

const ID_RE = /^[A-Z]{2}-T-[A-Z0-9]+(-[A-Z]+[0-9]{2,}|-[0-9]{2,})?$/;
const TYPES = {
  dimension: { req: ['id', 'name', 'question', 'algebra', 'graph', 'pitfall', 'refs'], opt: ['gap'] },
  cell: { req: ['dim', 'note', 'refs'], opt: ['gap'] },
  entity: { req: ['id', 'name', 'role', 'form', 'refs', 'cells'], opt: ['gap'] },
  combo: { req: ['id', 'name', 'kind', 'what', 'algebra', 'graph', 'refs'], opt: ['gap'] },
  exam: { req: ['id', 'name', 'form', 'what', 'steps', 'algebra', 'graph', 'refs'], opt: ['gap'] },
  method: { req: ['id', 'name', 'when', 'steps', 'refs'], opt: ['gap'] },
  toolEdge: { req: ['tool', 'mode', 'why', 'at'], opt: [] }
};
const ROLES = new Set(['基本初等函数', '组合对象', '模型函数', '对象', '过程', '方法', '语篇', '文体']);
const ARCHETYPES = new Set(['object-matrix', 'process-condition', 'method-variant', 'text-item', 'writing-block']);
const MODES = new Set(['看图', '试算', '变形', '解题']);
const SUBJECTS = new Set(['SX', 'WL', 'HX', 'SW', 'YW', 'YY']);
const REF_KEYS = new Set(['cards', 'quiz', 'figures', 'methods', 'tools', 'method']);
const TOPIC_KEYS = new Set(['schemaVersion', 'kind', 'id', 'subject', 'title', 'archetype', 'volume', 'boardIds', 'chapterIds', 'status', 'note', 'summary', 'dimensions', 'entities', 'combos', 'exam', 'methods', 'toolEdges']);

if (!fs.existsSync(path.join(CONTENT, 'schemas', 'topic.schema.json'))) fails.push('缺 content/schemas/topic.schema.json');

const boardIds = new Set();
for (const f of fs.existsSync(path.join(CONTENT, 'knowledge', 'boards')) ? fs.readdirSync(path.join(CONTENT, 'knowledge', 'boards')).filter(x => x.endsWith('.json')) : []) {
  const b = readJson(path.join(CONTENT, 'knowledge', 'boards', f));
  if (b.board && b.board.id) boardIds.add(b.board.id);
}
const cardIds = new Set();
for (const f of fs.readdirSync(path.join(CONTENT, 'knowledge', 'boards')).filter(x => x.endsWith('.json'))) {
  const b = readJson(path.join(CONTENT, 'knowledge', 'boards', f));
  for (const c of b.cards || []) if (c.id) cardIds.add(c.id);
}
for (const c of (readJson(path.join(CONTENT, 'knowledge', 'unassigned.json')).cards || [])) if (c.id) cardIds.add(c.id);
const quizIds = new Set((readJson(path.join(CONTENT, 'knowledge', 'quiz.json')).questions || []).map(q => q.no).filter(Boolean));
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
function checkRefs(refs, where) {
  if (!refs || typeof refs !== 'object' || Array.isArray(refs)) { fails.push(`${where}.refs 缺失或不是对象`); return; }
  for (const k of Object.keys(refs)) if (!REF_KEYS.has(k)) fails.push(`${where}.refs 含未知键 ${k}`);
  const sets = { cards: cardIds, quiz: quizIds, figures: figureIds, methods: methodIds, tools: toolIds };
  for (const [k, set] of Object.entries(sets)) {
    if (refs[k] == null) continue;
    if (!Array.isArray(refs[k])) { fails.push(`${where}.refs.${k} 不是数组`); continue; }
    for (const id of refs[k]) if (!set.has(id)) fails.push(`${where}.refs.${k} 悬空：${id}`);
  }
  if (refs.method != null && !methodIds.has(refs.method)) fails.push(`${where}.refs.method 悬空：${refs.method}`);
}

const files = walk(path.join(CONTENT, 'topics'));
const topicIds = new Set();
let cellCount = 0, gapCount = 0, active = 0;
const pushGap = g => { gapCount += Array.isArray(g) ? g.length : 0; };

for (const file of files) {
  const rel = path.relative(CONTENT, file).replace(/\\/g, '/');
  let t;
  try { t = readJson(file); } catch (e) { fails.push(`${rel} 不是合法 JSON：${e.message}`); continue; }
  if (!t || typeof t !== 'object') { fails.push(`${rel} 根节点不是对象`); continue; }
  for (const k of ['schemaVersion', 'kind', 'id', 'subject', 'title', 'archetype', 'volume', 'boardIds', 'status', 'summary', 'dimensions', 'entities', 'combos', 'exam', 'methods', 'toolEdges']) {
    if (!(k in t)) fails.push(`${rel} 缺字段 ${k}`);
  }
  for (const k of Object.keys(t)) if (!TOPIC_KEYS.has(k)) fails.push(`${rel} 多出字段 ${k}`);
  const where = rel;
  if (t.schemaVersion !== 1) fails.push(`${where} schemaVersion 必须为 1`);
  if (t.kind !== 'topic') fails.push(`${where} kind 必须为 topic`);
  if (typeof t.id !== 'string' || !ID_RE.test(t.id)) fails.push(`${where} id 不合法：${t.id}`);
  if (topicIds.has(t.id)) fails.push(`${where} 专题 id 重复：${t.id}`);
  topicIds.add(t.id);
  if (!SUBJECTS.has(t.subject)) fails.push(`${where} subject 不合法：${t.subject}`);
  if (!ARCHETYPES.has(t.archetype)) fails.push(`${where} archetype 不合法：${t.archetype}`);
  if (!['draft', 'active', 'archived'].includes(t.status)) fails.push(`${where} status 不合法：${t.status}`);
  if (t.status === 'active') active++;
  const dirSub = path.basename(path.dirname(file));
  if (dirSub !== t.subject) fails.push(`${where} 目录学科 ${dirSub} 与 subject ${t.subject} 不一致`);
  if (!Array.isArray(t.boardIds) || !t.boardIds.length) fails.push(`${where} boardIds 必须非空`);
  else for (const b of t.boardIds) if (!boardIds.has(b)) fails.push(`${where} boardIds 悬空：${b}`);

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
  if (!dims.length) fails.push(`${where} dimensions 不能为空`);
  if (!ents.length) fails.push(`${where} entities 不能为空`);

  const dimIds = new Set();
  dims.forEach((d, i) => {
    const w = `${where} dimensions[${i}]`;
    keysCheck(d, 'dimension', w); addOwn(d.id, w); dimIds.add(d.id);
    for (const k of ['name', 'question', 'algebra', 'graph', 'pitfall']) if (typeof d[k] !== 'string' || !d[k].trim()) fails.push(`${w}.${k} 不能为空`);
    checkRefs(d.refs, w); checkGap(d.gap, w); pushGap(d.gap);
  });
  ents.forEach((e, i) => {
    const w = `${where} entities[${i}]`;
    keysCheck(e, 'entity', w); addOwn(e.id, w);
    if (!ROLES.has(e.role)) fails.push(`${w}.role 不合法：${e.role}`);
    for (const k of ['name', 'form']) if (typeof e[k] !== 'string' || !e[k].trim()) fails.push(`${w}.${k} 不能为空`);
    checkRefs(e.refs, w); checkGap(e.gap, w); pushGap(e.gap);
    if (!Array.isArray(e.cells)) { fails.push(`${w}.cells 不是数组`); return; }
    const seenDims = new Set();
    e.cells.forEach((c, j) => {
      const cw = `${w}.cells[${j}]`;
      keysCheck(c, 'cell', cw); cellCount++;
      if (!dimIds.has(c.dim)) fails.push(`${cw}.dim 未指向本专题维度：${c.dim}`);
      if (seenDims.has(c.dim)) fails.push(`${cw}.dim 在同一对象内重复：${c.dim}`);
      seenDims.add(c.dim);
      if (typeof c.note !== 'string' || !c.note.trim()) fails.push(`${cw}.note 不能为空`);
      checkRefs(c.refs, cw); checkGap(c.gap, cw); pushGap(c.gap);
    });
  });
  combos.forEach((c, i) => {
    const w = `${where} combos[${i}]`;
    keysCheck(c, 'combo', w); addOwn(c.id, w);
    for (const k of ['name', 'kind', 'what', 'algebra', 'graph']) if (typeof c[k] !== 'string' || !c[k].trim()) fails.push(`${w}.${k} 不能为空`);
    checkRefs(c.refs, w); checkGap(c.gap, w); pushGap(c.gap);
  });
  exams.forEach((x, i) => {
    const w = `${where} exam[${i}]`;
    keysCheck(x, 'exam', w); addOwn(x.id, w);
    for (const k of ['name', 'form', 'what', 'algebra', 'graph']) if (typeof x[k] !== 'string' || !x[k].trim()) fails.push(`${w}.${k} 不能为空`);
    if (!Array.isArray(x.steps) || !x.steps.length) fails.push(`${w}.steps 必须非空`);
    checkRefs(x.refs, w); checkGap(x.gap, w); pushGap(x.gap);
  });
  ms.forEach((m, i) => {
    const w = `${where} methods[${i}]`;
    keysCheck(m, 'method', w); addOwn(m.id, w);
    for (const k of ['name', 'when']) if (typeof m[k] !== 'string' || !m[k].trim()) fails.push(`${w}.${k} 不能为空`);
    if (!Array.isArray(m.steps) || !m.steps.length) fails.push(`${w}.steps 必须非空`);
    checkRefs(m.refs, w); checkGap(m.gap, w); pushGap(m.gap);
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

  for (const [kind, arr] of [['dimension', dims], ['entity', ents], ['combo', combos], ['exam', exams], ['method', ms]]) {
    for (const x of arr) {
      const r = x.refs || {};
      for (const k of ['cards', 'quiz', 'figures', 'methods', 'tools']) if (r[k] && !Array.isArray(r[k])) fails.push(`${where} ${kind} ${x.id} refs.${k} 应为数组`);
    }
  }
}

if (fails.length) {
  for (const f of fails) console.log('FAIL ' + f);
} else {
  console.log(`PASS 专题源：${files.length} 个专题（active ${active}） / ${cellCount} 格 / ${gapCount} 条缺口登记；引用与工具边全部可解析`);
}
console.log(`check-topics：FAIL ${fails.length}`);
process.exit(fails.length ? 1 : 0);