#!/usr/bin/env node
/* 专题数据构建：content/topics → data/topic-index.js、data/topic-<学科>.js、data/topic-tools.js
   只读专题源与工具索引；输出确定性，不写时间戳，保证 build-all -VerifyIdempotent 可比哈希。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.resolve(APP, '..', 'content');
const TOPICS_DIR = path.join(CONTENT, 'topics');
const OUT = path.join(APP, 'data');
const SUBJECT_ORDER = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
const SUBJECT_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };
const NEED_RE = /图象|图像|变换|对称|周期|作图|轨迹/;

const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.json')) out.push(p);
  }
  return out;
}

function gapList(g) {
  if (!g) return [];
  return Array.isArray(g) ? g.filter(Boolean) : [g].filter(Boolean);
}

function statsOf(t) {
  const cells = (t.entities || []).flatMap(e => e.cells || []);
  const gaps = [];
  [...(t.dimensions || []), ...(t.entities || []), ...cells, ...(t.combos || []), ...(t.exam || []), ...(t.methods || [])]
    .forEach(x => gaps.push(...gapList(x.gap)));
  return {
    dimensions: (t.dimensions || []).length,
    entities: (t.entities || []).length,
    combos: (t.combos || []).length,
    exam: (t.exam || []).length,
    methods: (t.methods || []).length,
    toolEdges: (t.toolEdges || []).length,
    cells: cells.length,
    filledCells: cells.filter(c => typeof c.line === 'string' && c.line.trim()).length,
    gaps: gaps.length
  };
}

function sourcesOf(t) {
  const out = [];
  (t.toolEdges || []).forEach(e => (e.at || []).forEach(id => out.push(id)));
  return out;
}

const topics = walk(TOPICS_DIR).map(p => {
  const t = readJson(p);
  if (!t || t.kind !== 'topic') throw new Error(`专题文件不是 topic：${path.relative(CONTENT, p)}`);
  if (!Array.isArray(t.dimensions) || !Array.isArray(t.entities)) throw new Error(`专题缺 dimensions/entities：${t.id}`);
  return { ...t, _file: path.relative(CONTENT, p).replace(/\\/g, '/') };
});
topics.sort((a, b) => `${a.subject}:${a.id}`.localeCompare(`${b.subject}:${b.id}`));

const toolIndex = readJson(path.join(CONTENT, 'indexes', 'tool-index.json'));
const toolMeta = Object.fromEntries((toolIndex.tools || []).map(t => [t.id, { id: t.id, title: t.title, group: t.group }]));

const index = {
  schemaVersion: 2,
  kind: 'topic-index',
  generatedFrom: 'content/topics',
  subjectOrder: SUBJECT_ORDER,
  subjects: Object.fromEntries(SUBJECT_ORDER.map(code => [code, { code, name: SUBJECT_NAME[code], topics: [] }])),
  totals: { topics: topics.length, active: 0, drafts: 0, cells: 0, filledCells: 0, gaps: 0, toolsWithEdges: 0, toolEdges: 0, toolNeeds: 0 }
};

const bySubject = Object.fromEntries(SUBJECT_ORDER.map(code => [code, []]));
for (const t of topics) {
  if (!bySubject[t.subject]) throw new Error(`未知学科：${t.subject}（${t.id}）`);
  const st = statsOf(t);
  bySubject[t.subject].push(t);
  index.subjects[t.subject].topics.push({
    id: t.id, title: t.title, subject: t.subject, archetype: t.archetype, volume: t.volume, status: t.status,
    summary: t.summary, boardIds: t.boardIds, counts: st
  });
  if (t.status === 'active') index.totals.active++;
  if (t.status === 'draft') index.totals.drafts++;
  index.totals.cells += st.cells;
  index.totals.filledCells += st.filledCells;
  index.totals.gaps += st.gaps;
}
for (const code of SUBJECT_ORDER) if (!bySubject[code].length) delete index.subjects[code];

const tools = {};
const needs = [];
for (const t of topics) {
  const labels = new Map();
  (t.dimensions || []).forEach(x => labels.set(x.id, { label: x.term || x.name, kind: '维度' }));
  (t.entities || []).forEach(x => labels.set(x.id, { label: x.term || x.name, kind: '对象' }));
  (t.combos || []).forEach(x => labels.set(x.id, { label: x.term || x.name, kind: '综合' }));
  (t.exam || []).forEach(x => labels.set(x.id, { label: x.term || x.name, kind: '应试' }));
  (t.methods || []).forEach(x => labels.set(x.id, { label: x.term || x.name, kind: '方法' }));
  const covered = new Set();
  (t.toolEdges || []).forEach(edge => {
    const tool = toolMeta[edge.tool] || { id: edge.tool, title: edge.tool, group: '' };
    const bucket = tools[tool.id] || (tools[tool.id] = { ...tool, edges: [] });
    const at = (edge.at || []).map(id => {
      covered.add(id);
      const hit = labels.get(id) || { label: id, kind: '其他' };
      return { id, label: hit.label, kind: hit.kind };
    });
    bucket.edges.push({ topicId: t.id, subject: t.subject, topicTitle: t.title, mode: edge.mode, why: edge.why, at });
  });
  const candidates = [...(t.dimensions || []).map(x => ['维度', x]), ...(t.combos || []).map(x => ['综合', x]), ...(t.exam || []).map(x => ['应试', x]), ...(t.methods || []).map(x => ['方法', x])];
  for (const [kind, item] of candidates) {
    if (covered.has(item.id) || !NEED_RE.test(item.term || item.name || '')) continue;
    needs.push({ topicId: t.id, subject: t.subject, topicTitle: t.title, at: item.id, label: item.term || item.name, kind, why: `${item.term || item.name}暂无承接工具，可扩展 graph 或另立工具边` });
  }
}

const topicTools = {
  schemaVersion: 1,
  kind: 'topic-tools',
  generatedFrom: 'content/topics + content/indexes/tool-index.json',
  tools: Object.fromEntries(Object.entries(tools).sort(([a], [b]) => a.localeCompare(b))),
  needs,
  stats: {
    toolsWithEdges: Object.keys(tools).length,
    toolEdges: Object.values(tools).reduce((n, t) => n + t.edges.length, 0),
    toolNeeds: needs.length
  }
};
index.totals.toolsWithEdges = Object.keys(tools).length;
index.totals.toolEdges = topicTools.stats.toolEdges;
index.totals.toolNeeds = needs.length;

fs.mkdirSync(OUT, { recursive: true });
const writeJs = (file, body) => fs.writeFileSync(path.join(OUT, file), body, 'utf8');
writeJs('topic-index.js', `/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics */\nwindow.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-index"]={"schema":"workbench/topic-index/v1","version":"1.0.0"};\nwindow.WB_TOPIC_INDEX = ${JSON.stringify(index, null, 2)};\n`);
for (const code of SUBJECT_ORDER) {
  if (!bySubject[code].length) continue;
  const clean = bySubject[code].map(({ _file, ...rest }) => rest);
  const data = { schemaVersion: 2, subject: code, name: SUBJECT_NAME[code], topics: clean };
  writeJs(`topic-${code}.js`, `/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/${code} */\nwindow.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-${code}"]={"schema":"workbench/topics/v1","version":"1.0.0"};\nwindow.WB_TOPICS = window.WB_TOPICS || {};\nwindow.WB_TOPICS[${JSON.stringify(code)}] = ${JSON.stringify(data, null, 2)};\n`);
}
writeJs('topic-tools.js', `/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics + content/indexes/tool-index.json */\nwindow.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-tools"]={"schema":"workbench/topic-tools/v1","version":"1.0.0"};\nwindow.WB_TOPIC_TOOLS = ${JSON.stringify(topicTools, null, 2)};\n`);

console.log(JSON.stringify({ topics: topics.length, subjects: Object.keys(index.subjects).length, tools: topicTools.stats.toolsWithEdges, edges: topicTools.stats.toolEdges, needs: topicTools.stats.toolNeeds, gaps: index.totals.gaps }, null, 2));