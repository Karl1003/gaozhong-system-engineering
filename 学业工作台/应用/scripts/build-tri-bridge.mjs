#!/usr/bin/env node
/* 三区三桥只读投影：contracts/tri-bridge.json + 各区唯一源 → data/tri-bridge.js
   不写时间戳、不估算：空样本写 n/a 的原料（null/0/empty）；读不到的文件按 0/null 记，不编数。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRODUCT = path.resolve(APP, '..');
const ROOT = path.resolve(PRODUCT, '..');
const CONTENT = path.join(PRODUCT, 'content');
const readText = p => fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '') : '';
const readJson = (p, fallback = null) => { try { return JSON.parse(readText(p)); } catch (e) { return fallback; } };
const readWindow = (rel, key) => {
  const file = path.join(APP, rel);
  if (!fs.existsSync(file)) return null;
  try {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx);
    return ctx.window[key] || null;
  } catch (e) { return null; }
};
const countLines = p => { const t = readText(p).trim(); return t ? t.split(/\r?\n/).filter(l => l.trim()).length : 0; };

const contract = readJson(path.join(APP, 'contracts', 'tri-bridge.json'), { bridges: [] });
const status = readJson(path.join(APP, 'status.json'), {});
const manifest = readJson(path.join(CONTENT, 'manifest.json'), { counts: {} });
const quarantine = readJson(path.join(CONTENT, 'quarantine', 'quiz', 'summary.json'), {});
const topicIndex = readWindow('data/topic-index.js', 'WB_TOPIC_INDEX') || { totals: {} };
const topicTools = readWindow('data/topic-tools.js', 'WB_TOPIC_TOOLS') || { stats: {} };
const toolIndex = readJson(path.join(CONTENT, 'indexes', 'tool-index.json'), { tools: [] });
const skills = readJson(path.join(APP, 'config', 'skills.json'), { skills: [] });
const workflows = readJson(path.join(APP, 'config', 'workflows.json'), { workflows: [] });
const gates = readJson(path.join(APP, 'contracts', 'gate-catalog.json'), { gates: [] });
const policy = readJson(path.join(APP, 'contracts', 'curriculum-policy.json'), {});
const taskLines = readText(path.join(PRODUCT, '工作台账', '未完成.md')).split(/\r?\n/);
const openTasks = taskLines.filter(l => /^### \[开\]/.test(l)).length;
const closedTasks = taskLines.filter(l => /^### \[已关\]/.test(l)).length;

const logFile = path.join(PRODUCT, '工作台账', '工作流运行.jsonl');
const runs = readText(logFile).split(/\r?\n/).filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const lastRun = runs.length ? runs[runs.length - 1] : null;

const recordFile = path.join(PRODUCT, '工作台账', '学习记录', '记录.jsonl');
const records = readText(recordFile).split(/\r?\n/).filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
const v2 = records.filter(r => r && r.schema === 'study-note/v2');
const recordDates = v2.map(r => r.date).filter(Boolean).sort();
const subjectsRecorded = [...new Set(v2.map(r => r.subject).filter(Boolean))].sort();

const counts = status.counts || manifest.counts || {};
const knowledge = {
  boards: counts.boards || 0,
  cardsInBoards: counts.cardsInBoards || 0,
  cardsTotal: counts.cardsTotal || 0,
  quiz: counts.quiz || 0,
  quizQuarantined: (quarantine.quiz && quarantine.quiz.questions) || 0,
  topics: topicIndex.totals.topics || 0,
  topicCells: topicIndex.totals.cells || 0,
  topicFilledCells: topicIndex.totals.filledCells || 0,
  topicGaps: topicIndex.totals.gaps || 0
};
const toolbox = {
  tools: (toolIndex.tools || []).length,
  toolsWithTopicEdges: topicTools.stats.toolsWithEdges || 0,
  topicEdges: topicTools.stats.toolEdges || 0,
  topicNeeds: topicTools.stats.toolNeeds || 0,
  skills: (skills.skills || []).length,
  workflows: (workflows.workflows || []).length
};
const governance = {
  gates: (gates.gates || []).length,
  openTasks,
  closedTasks,
  workflowRuns: runs.length,
  workflowFailed: runs.filter(r => r && r.ok === false).length,
  records: records.length,
  recordV2: v2.length
};

const metricMap = {
  'knowledge-tool': [
    ['专题', knowledge.topics], ['专题格', knowledge.topicCells], ['有卡题的格', knowledge.topicFilledCells],
    ['结构缺口', knowledge.topicGaps], ['工具边', toolbox.topicEdges], ['待补工具', toolbox.topicNeeds]
  ],
  'tool-knowledge': [
    ['工具', toolbox.tools], ['已挂专题的工具', toolbox.toolsWithTopicEdges], ['显式工具边', toolbox.topicEdges]
  ],
  'knowledge-governance': [
    ['板块', knowledge.boards], ['知识卡', knowledge.cardsTotal], ['隔离题', knowledge.quizQuarantined],
    ['学习记录', governance.records], ['v2 记录', governance.recordV2], ['结构缺口', knowledge.topicGaps]
  ],
  'governance-knowledge': [
    ['未完成', governance.openTasks], ['已关闭', governance.closedTasks], ['专题', knowledge.topics],
    ['教材口径', policy.region ? `${policy.region.province || ''}${policy.region.city || ''}` : null],
    ['数学主教材', policy.math ? policy.math.primary : null]
  ],
  'tool-governance': [
    ['工具', toolbox.tools], ['能力', toolbox.skills], ['工作流', toolbox.workflows],
    ['运行记录', governance.workflowRuns], ['失败运行', governance.workflowFailed]
  ],
  'governance-tool': [
    ['闸门', governance.gates], ['工作流', toolbox.workflows], ['能力', toolbox.skills]
  ]
};

const bridges = (contract.bridges || []).map(b => ({
  id: b.id, name: b.name, from: b.from, to: b.to,
  carrier: b.carrier || [], projection: b.projection || '', gate: b.gate || [], rule: b.rule || '',
  metrics: (metricMap[b.id] || []).map(([label, value]) => ({ label, value: value == null ? null : value }))
}));

const data = {
  schemaVersion: 1,
  kind: 'tri-bridge',
  generatedFrom: 'contracts/tri-bridge.json + content/ + config/ + 工作台账/',
  sources: [
    'content/manifest.json', 'content/indexes/tool-index.json', '应用/status.json',
    '应用/data/topic-index.js', '应用/data/topic-tools.js', '应用/config/skills.json',
    '应用/config/workflows.json', '应用/contracts/gate-catalog.json', '工作台账/未完成.md',
    '工作台账/工作流运行.jsonl', '工作台账/学习记录/记录.jsonl'
  ],
  bridges,
  projections: { knowledge, toolbox, governance },
  humanSystem: {
    records: {
      count: records.length, v2: v2.length, empty: records.length === 0,
      firstDate: recordDates[0] || null, lastDate: recordDates[recordDates.length - 1] || null,
      subjects: subjectsRecorded
    },
    workflow: {
      count: runs.length, ok: runs.filter(r => r && r.ok === true).length,
      failed: runs.filter(r => r && r.ok === false).length,
      lastAt: lastRun ? lastRun.ts || null : null,
      lastOk: lastRun ? lastRun.ok === true : null
    },
    tasks: { open: openTasks, closed: closedTasks }
  },
  gaps: {
    toolNeeds: (topicTools.needs || []).map(n => ({ topicId: n.topicId, subject: n.subject, topicTitle: n.topicTitle, label: n.label, kind: n.kind, why: n.why })),
    note: '空样本保持 null/0；不把估算写成事实。'
  }
};

const outFile = path.join(APP, 'data', 'tri-bridge.js');
fs.writeFileSync(outFile, `/* 自动生成，勿手改：scripts/build-tri-bridge.mjs · 源 contracts/tri-bridge.json 与各区唯一源 */\nwindow.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["tri-bridge"]={"schema":"workbench/tri-bridge/v1","version":"1.0.0"};\nwindow.WB_TRI_BRIDGE = ${JSON.stringify(data, null, 2)};\n`, 'utf8');
console.log(JSON.stringify({ bridges: bridges.length, knowledge, toolbox, governance, records: records.length, runs: runs.length }, null, 2));