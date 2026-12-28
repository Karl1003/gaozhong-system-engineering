import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const portfolio = JSON.parse(fs.readFileSync(path.join(ROOT, '项目总表.json'), 'utf8'));
const convById = new Map(portfolio.conversations.map((c) => [c.id, c]));
const stateByProject = new Map();
for (const p of portfolio.projects) {
  let state = null;
  try {
    state = JSON.parse(fs.readFileSync(path.join(ROOT, '状态', p.id + '.json'), 'utf8'));
  } catch {}
  stateByProject.set(p.id, state);
}
const projects = portfolio.projects.map((p) => {
  const state = stateByProject.get(p.id);
  const work = new Map((state?.workItems || []).map((w) => [w.id, w]));
  const conv = convById.get(p.ownerConversation);
  return {
    ...p,
    status: state?.status || p.status,
    updatedAt: state?.updatedAt || '',
    nextAction: state?.nextAction || p.nextAction,
    launchWave: conv?.launchWave || '',
    ownerName: conv?.name || p.ownerConversation,
    ownerKind: conv?.kind || '',
    elements: (p.elements || []).map((el) => ({
      ...el,
      workStatus: work.get(el.id)?.status || '待启动'
    }))
  };
});
const projectById = new Map(projects.map((p) => [p.id, p]));
const ownedByConv = new Map();
for (const p of projects) {
  if (!ownedByConv.has(p.ownerConversation)) ownedByConv.set(p.ownerConversation, []);
  ownedByConv.get(p.ownerConversation).push({ id: p.id, name: p.name, level: p.level, status: p.status });
}
const conversations = portfolio.conversations.map((c) => ({
  ...c,
  projects: ownedByConv.get(c.id) || []
}));
const levelCounts = {};
const statusCounts = {};
for (const p of projects) {
  levelCounts[p.level] = (levelCounts[p.level] || 0) + 1;
  statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
}
const waveCounts = {};
const windowPolicyCounts = {};
for (const c of conversations) {
  waveCounts[c.launchWave] = (waveCounts[c.launchWave] || 0) + 1;
  windowPolicyCounts[c.windowPolicy] = (windowPolicyCounts[c.windowPolicy] || 0) + 1;
}
const elementCount = projects.reduce((n, p) => n + (p.elements || []).length, 0);
const data = {
  meta: {
    schema: portfolio.schema,
    version: portfolio.version,
    date: portfolio.date,
    triggerWord: portfolio.triggerWord,
    projectCount: projects.length,
    elementCount,
    conversationCount: conversations.length,
    levelCounts,
    statusCounts,
    waveCounts,
    windowPolicyCounts,
    generatedAt: portfolio.date
  },
  projects,
  conversations,
  waves: portfolio.waves,
  standards: portfolio.standards,
  conversationPolicy: portfolio.conversationPolicy
};

function treeMarkdown() {
  const byParent = new Map();
  for (const p of projects) {
    const key = p.parentId || 'ROOT';
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(p);
  }
  const lines = [];
  lines.push('# 守中致通 · 项目体系分级树（v' + portfolio.version + '）');
  lines.push('');
  lines.push('> 自动生成自 `项目总表.json`；不要手改。生成命令：`node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\build-mindmap.mjs"`。');
  lines.push('> 统计：' + projects.length + ' 个项目 / ' + elementCount + ' 个元素 / ' + conversations.length + ' 个对话槽位（常驻 ' + (windowPolicyCounts.resident || 0) + ' / 按需 ' + (windowPolicyCounts['on-demand'] || 0) + ' / 临时 ' + (windowPolicyCounts.ephemeral || 0) + '；W0 ' + (waveCounts.W0 || 0) + ' / W1 ' + (waveCounts.W1 || 0) + ' / W2 ' + (waveCounts.W2 || 0) + ' / W3 ' + (waveCounts.W3 || 0) + '）。');
  lines.push('');
  lines.push('## 分级树');
  lines.push('');
  const walk = (parentId, depth) => {
    for (const p of byParent.get(parentId) || []) {
      const pad = '  '.repeat(depth);
      const lv = p.level;
      const kind = p.id === 'P-310' ? ' · 项目群' : '';
      lines.push(pad + '- **' + p.id + ' ' + p.name + '** · ' + lv + kind + ' · owner `' + p.ownerConversation + '` · ' + p.status + ' · ' + p.priority + ' · ' + (p.elements || []).length + ' 元素');
      walk(p.id, depth + 1);
    }
  };
  walk('ROOT', 0);
  lines.push('');
  lines.push('## 说明');
  lines.push('');
  lines.push('- 元素（E）不单独展开成树节点，逐条列在各项目卡与右侧详情面板；共 ' + elementCount + ' 条。');
  lines.push('- 每个项目结项至少交付 1 项可复用 Skill / 工作流 / 自动化 / 清单，或登记复用现有 Skill 名与版本；先查开源借鉴与许可；新 Skill 命名 `sz-<domain>-<action>`；模板在 `模板/`。');
  lines.push('- 对话槽位分常驻大窗 / 按需窗 / 临时小窗：先开 5 个常驻大窗，以后只发「接力」；临时小窗有调度才开、做完关窗；重启或交接先读 `入口/交接总入口.md`，详见 `入口/开窗台.md`、`入口/对话入口索引.md` 与本页“开窗章法”页。');
  lines.push('- 文件目录保持“数据源平铺 + 生成视图集中”：`项目总表.json` 是唯一项目定义源，视图只读生成，不回写数据。');
  lines.push('');
  return lines.join('\n');
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>守中致通 · 项目体系分级树 v${portfolio.version}</title>
<style>
:root {
  --paper: #f4f0e8;
  --paper-2: #fbf9f4;
  --ink: #1f2937;
  --ink-2: #4b5563;
  --ink-3: #7a8494;
  --line: #d9d2c5;
  --line-soft: #e7e1d6;
  --root: #24303f;
  --c100: #b85c1e;
  --c100-soft: #fbf0e6;
  --c200: #1f6b85;
  --c200-soft: #e8f3f7;
  --c300: #6546ad;
  --c300-soft: #f0ebfa;
  --c400: #28734c;
  --c400-soft: #e9f4ee;
  --c500: #a63c55;
  --c500-soft: #f9e9ee;
  --white: #ffffff;
  --shadow: 0 2px 8px rgba(31, 41, 55, .07), 0 12px 32px rgba(31, 41, 55, .06);
  --radius: 16px;
  --radius-sm: 10px;
  --mono: ui-monospace, "SFMono-Regular", "Cascadia Mono", Consolas, monospace;
  --sans: "Noto Sans SC", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif;
  --serif: "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: var(--sans);
  color: var(--ink);
  background:
    radial-gradient(circle at 12% 8%, rgba(184, 92, 30, .07), transparent 28%),
    radial-gradient(circle at 88% 4%, rgba(31, 107, 133, .08), transparent 32%),
    var(--paper);
  min-height: 100vh;
  -webkit-font-smoothing: antialiased;
}
button, input { font: inherit; }
button { color: inherit; }
.app { height: 100vh; display: flex; flex-direction: column; padding: 14px 18px 16px; gap: 12px; }
.topbar {
  display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
  background: rgba(251, 249, 244, .93);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 10px 14px;
  box-shadow: 0 1px 0 rgba(255, 255, 255, .9) inset, 0 6px 18px rgba(31, 41, 55, .05);
}
.brand { display: flex; align-items: center; gap: 11px; min-width: 250px; }
.brand-mark {
  width: 42px; height: 42px; border-radius: 12px; background: var(--root); color: #f7f2e8;
  display: grid; place-items: center; font-family: var(--serif); font-weight: 700; font-size: 18px; letter-spacing: 1px;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, .12) inset;
}
.brand h1 { margin: 0; font-family: var(--serif); font-size: 20px; line-height: 1.1; letter-spacing: .5px; }
.brand p { margin: 4px 0 0; font-size: 12px; color: var(--ink-3); letter-spacing: .2px; }
.tabs { display: flex; gap: 4px; background: #ede7dc; border-radius: 12px; padding: 4px; }
.tab {
  border: 0; background: transparent; padding: 8px 13px; border-radius: 8px; cursor: pointer;
  font-size: 13px; font-weight: 600; color: var(--ink-2); white-space: nowrap;
}
.tab:hover { color: var(--ink); }
.tab.active { background: var(--white); color: var(--ink); box-shadow: 0 1px 4px rgba(31, 41, 55, .10); }
.top-stats { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }
.stat-pill {
  display: inline-flex; align-items: baseline; gap: 5px; padding: 6px 10px;
  border: 1px solid var(--line-soft); border-radius: 10px; background: var(--white);
  font-size: 12px; color: var(--ink-3);
}
.stat-pill b { color: var(--ink); font-size: 15px; font-family: var(--serif); }
.main { flex: 1; min-height: 0; }
.view { display: none; height: 100%; min-height: 0; }
.view.active { display: block; }
#view-tree.active { display: grid; grid-template-columns: minmax(0, 1fr) 350px; gap: 12px; }
.tree-shell {
  background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--radius);
  display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; box-shadow: var(--shadow);
}
.toolbar {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 10px 12px; border-bottom: 1px solid var(--line-soft); background: rgba(255, 255, 255, .65);
}
.search-wrap { position: relative; flex: 1 1 200px; max-width: 300px; }
.search-wrap svg { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 15px; height: 15px; color: var(--ink-3); }
#search {
  width: 100%; border: 1px solid var(--line); background: var(--white); border-radius: 9px;
  padding: 7px 10px 7px 31px; font-size: 13px; color: var(--ink); outline: none;
}
#search:focus { border-color: #8c9aac; box-shadow: 0 0 0 3px rgba(140, 154, 172, .18); }
.btn-group { display: flex; gap: 4px; padding: 3px; background: #ede7dc; border-radius: 9px; }
.btn {
  border: 0; background: transparent; cursor: pointer; padding: 5px 9px; border-radius: 6px;
  font-size: 12px; font-weight: 600; color: var(--ink-2); white-space: nowrap;
}
.btn:hover { color: var(--ink); background: rgba(255, 255, 255, .55); }
.btn.active { background: var(--white); color: var(--ink); box-shadow: 0 1px 3px rgba(31, 41, 55, .10); }
.tree-hint { margin-left: auto; font-size: 12px; color: var(--ink-3); white-space: nowrap; }
.legend { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; padding: 7px 14px; border-bottom: 1px solid var(--line-soft); font-size: 11px; color: var(--ink-3); }
.legend-item { display: inline-flex; align-items: center; gap: 5px; }
.legend-dot { width: 9px; height: 9px; border-radius: 3px; display: inline-block; }
.legend-dot.l0 { background: var(--root); }
.legend-dot.l1 { background: #b85c1e; }
.legend-dot.l2 { background: #1f6b85; }
.legend-dot.l3 { background: #6546ad; }
.legend-note { margin-left: auto; }
.canvas-wrap { position: relative; flex: 1; min-height: 0; overflow: auto; cursor: grab; }
.canvas-wrap.dragging { cursor: grabbing; user-select: none; }
.canvas {
  position: relative; min-width: 1080px; min-height: 100%;
  background-image: radial-gradient(rgba(31, 41, 55, .10) 1px, transparent 1px);
  background-size: 22px 22px;
}
.canvas-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.link { fill: none; stroke-width: 2; opacity: .5; }
.link.dim { opacity: .13; }
.link.hot { opacity: .95; stroke-width: 2.8; }
.node {
  position: absolute; border: 1px solid var(--line); border-radius: 14px; background: var(--white);
  box-shadow: 0 2px 7px rgba(31, 41, 55, .07); transition: box-shadow .16s ease, transform .16s ease, opacity .16s ease;
  display: flex; align-items: stretch; overflow: visible;
}
.node:hover { box-shadow: 0 5px 16px rgba(31, 41, 55, .14); transform: translateY(-1px); }
.node-main {
  flex: 1; min-width: 0; border: 0; background: transparent; text-align: left; padding: 9px 10px 8px 12px;
  cursor: pointer; display: flex; flex-direction: column; gap: 2px; border-radius: 13px;
}
.node.level-0 { background: var(--root); border-color: var(--root); color: #f8f4ec; }
.node.level-0 .node-meta, .node.level-0 .node-id { color: rgba(248, 244, 236, .72); }
.node.level-0 .node-lv { background: rgba(255, 255, 255, .14); color: #f8f4ec; }
.node.level-1 { border-left: 5px solid var(--branch); background: var(--branch-soft); }
.node.level-2 { border-left: 4px solid var(--branch); }
.node.level-3 { border-left: 4px dashed var(--branch); background: #fdfcfa; }
.node.selected { box-shadow: 0 0 0 2px var(--branch), 0 8px 22px rgba(31, 41, 55, .15); }
.node.level-0.selected { box-shadow: 0 0 0 2px #d7a65a, 0 8px 22px rgba(31, 41, 55, .2); }
.node.onpath:not(.selected):not(.level-0) { box-shadow: 0 0 0 1px var(--branch), 0 4px 12px rgba(31, 41, 55, .10); }
.node.match { box-shadow: 0 0 0 2px var(--branch), 0 0 0 5px rgba(215, 166, 90, .22); }
.node.dim { opacity: .24; }
.node-top { display: flex; align-items: center; gap: 5px; min-width: 0; }
.node-id { font-family: var(--mono); font-size: 10px; letter-spacing: .2px; color: var(--ink-3); }
.node-lv { margin-left: auto; font-size: 9px; padding: 1px 5px; border-radius: 5px; background: #efeae0; color: var(--ink-2); white-space: nowrap; }
.node-name {
  font-size: 12.5px; line-height: 1.25; font-weight: 700; color: var(--ink); letter-spacing: .1px;
  overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.node.level-0 .node-name { font-size: 17px; font-family: var(--serif); }
.node-meta {
  font-size: 10px; color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  display: flex; align-items: center; gap: 4px;
}
.status-dot { width: 6px; height: 6px; border-radius: 50%; background: #b8b0a3; display: inline-block; flex: 0 0 auto; }
.status-dot.active { background: #2f855a; box-shadow: 0 0 0 2px rgba(47, 133, 90, .15); }
.status-dot.standby { background: #9aa3af; }
.status-dot.done { background: #1f6b85; }
.toggle {
  position: absolute; right: -10px; top: 50%; transform: translateY(-50%);
  width: 20px; height: 20px; border-radius: 50%; border: 1px solid var(--line); background: var(--white);
  color: var(--ink-2); font-size: 14px; line-height: 1; display: grid; place-items: center; cursor: pointer;
  box-shadow: 0 1px 4px rgba(31, 41, 55, .12); padding: 0; z-index: 3;
}
.toggle:hover { background: var(--ink); color: var(--white); border-color: var(--ink); }
.toggle-label { position: absolute; right: -32px; top: 50%; transform: translateY(-50%); font-family: var(--mono); font-size: 9px; color: var(--ink-3); }
.node.level-0 .toggle { width: 24px; height: 24px; }

.inspector {
  background: var(--paper-2); border: 1px solid var(--line); border-radius: var(--radius);
  box-shadow: var(--shadow); min-height: 0; overflow: auto; padding: 16px;
}
.insp-top { display: flex; align-items: flex-start; gap: 8px; justify-content: space-between; }
.insp-id { font-family: var(--mono); font-size: 11px; color: var(--ink-3); letter-spacing: .3px; }
.insp-title { margin: 4px 0 0; font-family: var(--serif); font-size: 21px; line-height: 1.25; letter-spacing: .2px; }
.insp-close { display: none; border: 0; background: #e9e3d8; border-radius: 8px; width: 28px; height: 28px; cursor: pointer; font-size: 16px; color: var(--ink-2); }
.badge-row { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }
.badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px; border-radius: 6px; font-size: 11px; font-weight: 600; background: #ede7dc; color: var(--ink-2); white-space: nowrap; }
.badge.status-active { background: #e5f2eb; color: #23613f; }
.badge.status-standby { background: #eceff2; color: #5d6774; }
.badge.status-start { background: #fbf0e6; color: #8f4a17; }
.badge.prio-P0 { background: #f7e7ea; color: #98354d; }
.badge.prio-P1 { background: #eef2f8; color: #405878; }
.badge.prio-P2 { background: #f1eee8; color: #706a60; }
.badge.wave { background: #e8edf5; color: #3d5671; }
.insp-purpose { margin: 12px 0 0; font-size: 13.5px; line-height: 1.7; color: var(--ink-2); }
.meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-top: 13px; }
.meta-cell { background: var(--white); border: 1px solid var(--line-soft); border-radius: 8px; padding: 8px 9px; min-width: 0; }
.meta-k { font-size: 10px; color: var(--ink-3); margin-bottom: 2px; }
.meta-v { font-size: 12px; color: var(--ink); line-height: 1.35; overflow-wrap: anywhere; }
.sec { margin-top: 16px; }
.sec-h { display: flex; align-items: center; gap: 7px; margin: 0 0 7px; font-size: 11px; font-weight: 700; letter-spacing: .8px; color: var(--ink-3); text-transform: uppercase; }
.sec-h::after { content: ""; flex: 1; height: 1px; background: var(--line-soft); }
.next-box { background: #f6f1e7; border: 1px solid var(--line-soft); border-radius: 8px; padding: 9px 10px; font-size: 12px; line-height: 1.65; color: var(--ink-2); }
.elements { display: flex; flex-direction: column; gap: 6px; }
.el { background: var(--white); border: 1px solid var(--line-soft); border-radius: 8px; padding: 8px 9px; }
.el-top { display: flex; gap: 6px; align-items: flex-start; }
.el-dot { width: 7px; height: 7px; border-radius: 50%; background: #c8c1b5; margin-top: 4px; flex: 0 0 auto; }
.el-dot.done { background: #2f855a; }
.el-dot.progress { background: #d58b2c; }
.el-name { font-size: 12px; font-weight: 600; line-height: 1.45; color: var(--ink); flex: 1; }
.el-status { font-size: 10px; color: var(--ink-3); white-space: nowrap; }
.el-acc { margin: 4px 0 0 13px; font-size: 11px; line-height: 1.55; color: var(--ink-3); }
.chips { display: flex; flex-wrap: wrap; gap: 5px; }
.chip { font-size: 11px; padding: 3px 7px; background: var(--white); border: 1px solid var(--line-soft); border-radius: 6px; color: var(--ink-2); cursor: pointer; }
.chip:hover { border-color: #a9b3c1; }
.empty { color: var(--ink-3); font-size: 12px; }

#view-waves, #view-files, #view-standards { overflow: auto; padding-right: 3px; }
.section-lead { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; margin-bottom: 12px; flex-wrap: wrap; }
.section-lead h2 { margin: 0; font-family: var(--serif); font-size: 25px; letter-spacing: .4px; }
.section-lead p { margin: 5px 0 0; font-size: 13px; color: var(--ink-3); line-height: 1.55; }
.flow {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap; padding: 10px 12px; margin-bottom: 12px;
  background: var(--paper-2); border: 1px solid var(--line); border-radius: 12px; font-size: 12px; color: var(--ink-2);
}
.flow b { color: var(--ink); }
.flow-arrow { color: var(--ink-3); font-family: var(--mono); }
.waves-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; align-items: start; }
.wave-col { background: var(--paper-2); border: 1px solid var(--line); border-radius: 14px; padding: 11px; box-shadow: 0 4px 14px rgba(31, 41, 55, .04); min-width: 0; }
.wave-col.w0 { border-top: 4px solid #24303f; }
.wave-col.w1 { border-top: 4px solid #1f6b85; }
.wave-col.w2 { border-top: 4px solid #6546ad; }
.wave-col.w3 { border-top: 4px solid #9aa3af; }
.wave-head { display: flex; align-items: baseline; gap: 7px; margin-bottom: 3px; }
.wave-code { font-family: var(--mono); font-size: 12px; color: var(--ink-3); }
.wave-name { font-family: var(--serif); font-size: 18px; font-weight: 700; }
.wave-count { margin-left: auto; font-size: 11px; color: var(--ink-3); }
.wave-desc { font-size: 11.5px; line-height: 1.55; color: var(--ink-3); min-height: 36px; margin: 0 0 9px; }
.conv-list { display: flex; flex-direction: column; gap: 7px; }
.conv-card { background: var(--white); border: 1px solid var(--line-soft); border-radius: 9px; padding: 8px 9px; }
.conv-top { display: flex; gap: 6px; align-items: center; }
.conv-name { font-size: 12.5px; font-weight: 700; flex: 1; min-width: 0; }
.conv-kind { font-size: 9.5px; color: var(--ink-3); background: #f0ebe2; border-radius: 5px; padding: 2px 5px; white-space: nowrap; }
.conv-role { font-size: 11px; line-height: 1.5; color: var(--ink-3); margin: 4px 0 0; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.conv-projects { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.conv-proj { border: 0; cursor: pointer; text-align: left; font-size: 10.5px; color: var(--ink-2); background: #f4f0e7; border-radius: 5px; padding: 3px 5px; line-height: 1.35; }
.conv-proj:hover { background: #e8e0d2; color: var(--ink); }

.files-layout { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, .9fr); gap: 12px; align-items: start; }
.file-tree-card, .file-note-card {
  background: var(--paper-2); border: 1px solid var(--line); border-radius: 14px; padding: 14px; box-shadow: 0 4px 14px rgba(31, 41, 55, .04);
}
.file-tree-card h3, .file-note-card h3 { margin: 0 0 8px; font-family: var(--serif); font-size: 17px; }
.file-tree {
  margin: 0; padding: 12px; background: #202a36; color: #e8e2d5; border-radius: 8px; overflow: auto;
  font-family: var(--mono); font-size: 12px; line-height: 1.75; white-space: pre; tab-size: 2;
}
.file-tree .hl { color: #f0bc78; }
.file-tree .new { color: #8fd3a8; }
.file-tree .dim { color: #8a94a3; }
.note-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 9px; }
.note-item { background: var(--white); border: 1px solid var(--line-soft); border-radius: 8px; padding: 9px 10px; }
.note-item b { display: block; font-size: 12.5px; margin-bottom: 3px; }
.note-item span { display: block; font-size: 11.5px; line-height: 1.6; color: var(--ink-3); }
.file-table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11.5px; }
.file-table th, .file-table td { text-align: left; padding: 6px 5px; border-bottom: 1px solid var(--line-soft); vertical-align: top; }
.file-table th { color: var(--ink-3); font-weight: 600; font-size: 10.5px; }
.file-table td:first-child { font-family: var(--mono); font-size: 11px; color: var(--ink); white-space: nowrap; }
.muted { color: var(--ink-3); }
.std-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.std-card { background: var(--paper-2); border: 1px solid var(--line); border-radius: 14px; padding: 14px; box-shadow: 0 4px 14px rgba(31, 41, 55, .04); }
.std-card.wide { grid-column: 1 / -1; }
.std-card h3 { margin: 0 0 9px; font-family: var(--serif); font-size: 17px; }
.std-card p { margin: 0 0 8px; font-size: 12.5px; line-height: 1.7; color: var(--ink-2); }
.std-card ul { margin: 0; padding-left: 18px; font-size: 12.5px; line-height: 1.75; color: var(--ink-2); }
.std-code { display: inline-block; font-family: var(--mono); font-size: 11.5px; background: #202a36; color: #f0bc78; padding: 3px 7px; border-radius: 5px; }
.std-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
.std-chip { font-size: 11px; padding: 3px 7px; background: var(--white); border: 1px solid var(--line-soft); border-radius: 6px; color: var(--ink-2); }
.std-kv { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 6px 10px; font-size: 12px; line-height: 1.65; margin-top: 8px; }
.std-kv dt { color: var(--ink-3); }
.std-kv dd { margin: 0; color: var(--ink-2); overflow-wrap: anywhere; }
.std-loop { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 8px; font-size: 12px; color: var(--ink-2); }
.std-loop b { background: var(--white); border: 1px solid var(--line-soft); border-radius: 6px; padding: 4px 7px; }
.std-loop span { color: var(--ink-3); font-family: var(--mono); }

@media (max-width: 1120px) {
  #view-tree.active { grid-template-columns: minmax(0, 1fr) 310px; }
  .waves-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 860px) {
  .app { height: auto; min-height: 100vh; padding: 10px; }
  .topbar { gap: 10px; }
  .brand { min-width: 0; }
  .top-stats { margin-left: 0; width: 100%; }
  .tab { padding: 7px 10px; font-size: 12px; }
  #view-tree.active { display: flex; flex-direction: column; }
  .tree-shell { height: 68vh; min-height: 460px; }
  .inspector { max-height: none; }
  .insp-close { display: grid; place-items: center; }
  .files-layout { grid-template-columns: 1fr; }
  .std-grid { grid-template-columns: 1fr; }
  .tree-hint { display: none; }
  .legend-note { display: none; }
}
@media (max-width: 560px) {
  .waves-grid { grid-template-columns: 1fr; }
  .brand h1 { font-size: 17px; }
  .brand p { font-size: 11px; }
  .stat-pill { padding: 4px 7px; font-size: 11px; }
  .canvas { min-width: 920px; }
}
@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; scroll-behavior: auto !important; }
}
</style>
</head>
<body>
<div class="app">
  <header class="topbar">
    <div class="brand">
      <div class="brand-mark">守</div>
      <div>
        <h1>守中致通 · 项目体系分级树</h1>
        <p>v${portfolio.version} · ${portfolio.date} · 触发词「${portfolio.triggerWord}」· 由项目总表生成</p>
      </div>
    </div>
    <nav class="tabs" aria-label="视图切换">
      <button class="tab active" data-view="tree">项目树</button>
      <button class="tab" data-view="waves">对话批次</button>
      <button class="tab" data-view="launch">开窗章法</button>
      <button class="tab" data-view="files">文件目录</button>
      <button class="tab" data-view="standards">复用标准</button>
    </nav>
    <div class="top-stats">
      <span class="stat-pill"><b>${projects.length}</b>项目</span>
      <span class="stat-pill"><b>${windowPolicyCounts.resident || 0}</b>常驻窗</span>
      <span class="stat-pill"><b>${conversations.length}</b>对话槽位</span>
    </div>
  </header>
  <main class="main">
    <section id="view-tree" class="view active">
      <div class="tree-shell">
        <div class="toolbar">
          <div class="search-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>
            <input id="search" type="search" placeholder="搜项目 / 编号 / 元素…" autocomplete="off">
          </div>
          <div class="btn-group" role="group" aria-label="展开层级">
            <button class="btn active" data-preset="overview">总览</button>
            <button class="btn" data-preset="trunk">主干</button>
            <button class="btn" data-preset="all">全部</button>
          </div>
          <span class="tree-hint" id="treeHint">点 + 展开下级 · 点卡片看详情</span>
        </div>
        <div class="legend">
          <span class="legend-item"><i class="legend-dot l0"></i>L0 总装</span>
          <span class="legend-item"><i class="legend-dot l1"></i>L1 大项目</span>
          <span class="legend-item"><i class="legend-dot l2"></i>L2 小项目 / 项目群</span>
          <span class="legend-item"><i class="legend-dot l3"></i>L3 子项目</span>
          <span class="legend-note">元素（E）不画成节点，点项目在右侧查看</span>
        </div>
        <div class="canvas-wrap" id="canvasWrap">
          <div class="canvas" id="canvas">
            <svg class="canvas-svg" id="links" aria-hidden="true"></svg>
          </div>
        </div>
      </div>
      <aside class="inspector" id="inspector" aria-live="polite"></aside>
    </section>

    <section id="view-waves" class="view">
      <div class="section-lead">
        <div>
          <h2>对话不是按“线”分，是按“项目”开，而且只开少数常驻窗</h2>
          <p>常驻 ${windowPolicyCounts.resident || 0} 个 / 按需 ${windowPolicyCounts['on-demand'] || 0} 个 / 临时 ${windowPolicyCounts.ephemeral || 0} 个；先开 5 个常驻大窗，小项目有父级调度才开临时窗，做完关窗。</p>
        </div>
      </div>
      <div class="flow">
        <b>用户</b><span>发「${portfolio.triggerWord}」</span><span class="flow-arrow">→</span><b>项目对话</b><span>读入口 / 下一棒</span><span class="flow-arrow">→</span><b>大项目</b><span>写 调度/P-xxx.md</span><span class="flow-arrow">→</span><b>子项目</b><span>状态 + 回执</span><span class="flow-arrow">→</span><b>验收线</b><span>只读验收记录</span><span class="flow-arrow">→</span><b>总装</b><span>集成 / 发布闸门</span>
      </div>
      <div class="waves-grid" id="wavesGrid"></div>
    </section>

    <section id="view-launch" class="view">
      <div class="section-lead">
        <div>
          <h2>开窗章法：少开窗，只发「接力」，子智能体干活</h2>
          <p>常驻 5 窗长期留着；验收线与实验室按需；小项目有调度才开临时窗，做完关窗；重开只粘一次开工提示词。</p>
        </div>
      </div>
      <div class="std-grid" id="launchGrid"></div>
    </section>

    <section id="view-files" class="view">
      <div class="section-lead">
        <div>
          <h2>文件目录：数据源平铺，视图集中，入口单独一层</h2>
          <p>不把 40 张立项卡搬进 5 个文件夹——那会破坏脚本与生成入口的路径；分级由编号、父子字段和视图承担，开窗规则集中在 \`入口/\`。</p>
        </div>
      </div>
      <div class="files-layout">
        <div class="file-tree-card">
          <h3>项目体系目录（v${portfolio.version}）</h3>
          <pre class="file-tree">项目体系/
├─ 00-项目制与接力总案-20261227.md   <span class="dim">总案：五步三刀 + 工程方案</span>
├─ <span class="new">功能整合与后续拓展-20261228.md</span> <span class="new">初步路线：先整合后扩展</span>
├─ 看板.md · 项目总表.md             <span class="dim">人读视图（脚本生成）</span>
├─ 项目总表.json                     <span class="hl">唯一项目定义源</span>
├─ relay-dispatch.mjs                校验 / 生成状态与入口
├─ build-mindmap.mjs                 树视图生成器
├─ <span class="new">入口/</span>                            <span class="new">重启/交接与开窗总台（脚本生成）</span>
│  ├─ <span class="new">交接总入口.md</span>                    <span class="new">重启/交接先读：体系怎么搭、标准在哪</span>
│  ├─ <span class="new">开窗台.md</span>                       <span class="new">先开哪 5 个 + 当前可开临时窗</span>
│  └─ <span class="new">对话入口索引.md</span>                 <span class="new">全部 ${conversations.length} 个槽位入口与当前状态</span>
├─ 视图/                            只读生成视图
│  ├─ 项目体系思维导图.html
│  └─ 项目体系树.md
├─ 模板/                            SKILL · 工作流 · 子智能体任务书
├─ 立项卡/            40 份 P-xxx.md
├─ 接力入口/          ${conversations.length} 份 &lt;对话代号&gt;.md  <span class="hl">唯一指定入口</span>
├─ 开工提示词/        ${conversations.length} 份 &lt;对话代号&gt;.md  <span class="dim">只粘一次</span>
├─ 状态/              40 份 P-xxx.json
├─ 调度/ 回执/        运行时空位
└─ 归档-v0.1-20261227/  旧版只读追溯</pre>
          <p class="muted" style="font-size:11.5px;line-height:1.6;margin:10px 0 0;">绿色为 v0.3.0 新增入口层；现有脚本路径继续有效，不改变任何产品的运行文件。</p>
        </div>
        <div class="file-note-card">
          <h3>为什么这么调</h3>
          <ul class="note-list">
            <li class="note-item"><b>一个事实只有一个主人</b><span><code>项目总表.json</code> 是唯一数据源；HTML 与树 Markdown 都是只读生成物，改层级只改总表和状态，再重新生成视图。</span></li>
            <li class="note-item"><b>视图集中，不污染协议目录</b><span>新增 <code>视图/</code> 只放用来“看”的文件；立项卡、入口、提示词、状态仍平铺在各自固定目录，脚本和现有派单路径不用迁移。</span></li>
            <li class="note-item"><b>分级靠字段，不靠文件夹</b><span>父子关系由 <code>parentId + level</code> 表达，树可以按总览 / 主干 / 全部任意展开；如果按目录硬拆，同一个项目会在文件夹和卡里出现两套事实。</span></li>
            <li class="note-item"><b>可重生成</b><span>运行 <code>node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\build-mindmap.mjs"</code> 即可在总表/状态变更后刷新本页与树文档。</span></li>
          </ul>
          <table class="file-table">
            <thead><tr><th>文件</th><th>角色</th><th>写法</th></tr></thead>
            <tbody>
              <tr><td>项目总表.json</td><td>项目、元素、对话槽位、批次的唯一事实源</td><td>总装维护</td></tr>
              <tr><td>状态/P-xxx.json</td><td>项目进度与元素 workItems</td><td>项目对话写</td></tr>
              <tr><td>调度/P-xxx.md</td><td>父级给子项目的当前指派</td><td>大项目写</td></tr>
              <tr><td>回执/P-xxx/</td><td>项目交付证据</td><td>项目对话写</td></tr>
              <tr><td>验收记录/P-xxx.md</td><td>只读复核结论，不作终判</td><td>验收线写</td></tr>
              <tr><td>视图/</td><td>人看的树与导图</td><td>脚本生成，不手改</td></tr>
              <tr><td>模板/</td><td>SKILL 模板与工作流模板</td><td>只读模板，不改协议</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="view-standards" class="view">
      <div class="section-lead">
        <div>
          <h2>每个项目都留下可复用的东西</h2>
          <p>不是“写个总结就算完成”：每项目至少 1 项可复用 Skill / 工作流 / 自动化 / 清单，先查开源、写好元信息、按数据反馈自进化。</p>
        </div>
      </div>
      <div class="std-grid" id="stdGrid"></div>
    </section>
  </main>
</div>
<script id="data" type="application/json">__DATA__</script>
<script>
(function () {
  var DATA = JSON.parse(document.getElementById('data').textContent);
  var byId = {};
  var children = {};
  DATA.projects.forEach(function (p) {
    byId[p.id] = p;
    var key = p.parentId || 'ROOT';
    if (!children[key]) children[key] = [];
    children[key].push(p);
  });
  var COL_X = { 0: 34, 1: 300, 2: 574, 3: 842 };
  var NODE_W = { 0: 220, 1: 210, 2: 196, 3: 196 };
  var NODE_H = { 0: 84, 1: 64, 2: 58, 3: 58 };
  var GAP_Y = 12;
  var BRANCH = { 'P-100': ['#b85c1e', '#fbf0e6'], 'P-200': ['#1f6b85', '#e8f3f7'], 'P-300': ['#6546ad', '#f0ebfa'], 'P-400': ['#28734c', '#e9f4ee'], 'P-500': ['#a63c55', '#f9e9ee'] };
  var LEVEL_LABEL = { L0: 'L0 总装', L1: 'L1 大项目', L2: 'L2 小项目', L3: 'L3 子项目' };
  var KIND_LABEL = { assembly: '总装', 'program-lead': '大项目统筹', project: '项目负责人', verification: '独立验收', acceptance: '独立验收' };
  var POLICY_LABEL = { resident: '常驻大窗', 'on-demand': '按需窗', ephemeral: '临时小窗' };
  var expanded = new Set(['P-000']);
  var selectedId = 'P-000';
  var query = '';
  var canvas = document.getElementById('canvas');
  var linksSvg = document.getElementById('links');
  var inspector = document.getElementById('inspector');
  var canvasWrap = document.getElementById('canvasWrap');
  var treeHint = document.getElementById('treeHint');

  function kidsOf(id) { return children[id] || []; }
  function branchIdOf(id) {
    var cur = byId[id];
    while (cur && cur.parentId && cur.parentId !== 'P-000') cur = byId[cur.parentId];
    if (!cur) return 'P-000';
    if (cur.id === 'P-000') return 'P-000';
    return cur.id;
  }
  function branchColors(id) { return BRANCH[branchIdOf(id)] || ['#24303f', '#eef1f5']; }
  function statusClass(status) { if (status === '进行中') return 'active'; if (status === '待命') return 'standby'; if (status === '已完成') return 'done'; return 'start'; }
  function hasKids(id) { return kidsOf(id).length > 0; }
  function ancestorsOf(id) {
    var out = [];
    var cur = byId[id];
    while (cur && cur.parentId) { out.push(cur.parentId); cur = byId[cur.parentId]; }
    return out;
  }
  function visibleKids(id) { return expanded.has(id) ? kidsOf(id) : []; }
  function computePreset(name) {
    expanded = new Set(['P-000']);
    if (name === 'trunk' || name === 'all') {
      Object.keys(byId).forEach(function (id) {
        if (hasKids(id) && (name === 'all' || id !== 'P-310')) expanded.add(id);
      });
    }
  }
  function layout() {
    var positions = {};
    var cursor = 28;
    function place(id, depth, startY) {
      var h = NODE_H[depth] || 58;
      var w = NODE_W[depth] || 196;
      var x = COL_X[depth] || 34;
      var vk = visibleKids(id);
      if (!vk.length) {
        positions[id] = { x: x, y: startY, w: w, h: h, center: startY + h / 2 };
        return { center: startY + h / 2, cursor: startY + h + GAP_Y };
      }
      var y = startY;
      var centers = [];
      vk.forEach(function (kid) {
        var r = place(kid.id, depth + 1, y);
        centers.push(r.center);
        y = r.cursor;
      });
      var center = (centers[0] + centers[centers.length - 1]) / 2;
      var nodeY = Math.round(center - h / 2);
      positions[id] = { x: x, y: nodeY, w: w, h: h, center: center };
      return { center: center, cursor: Math.max(y, nodeY + h + GAP_Y) };
    }
    var rootResult = place('P-000', 0, cursor);
    return { positions: positions, height: rootResult.cursor + 28 };
  }
  function nodeHTML(p, pos, ctx) {
    var depth = Number(String(p.level).replace('L', '')) || 0;
    var bc = branchColors(p.id);
    var cls = ['node', 'level-' + depth];
    if (p.id === selectedId) cls.push('selected');
    if (ctx.pathIds.has(p.id)) cls.push('onpath');
    if (ctx.matches && ctx.matches.size) {
      if (ctx.matches.has(p.id)) cls.push('match');
      else if (!ctx.matchAnc.has(p.id)) cls.push('dim');
    }
    var kidsCount = visibleKids(p.id).length;
    var isOpen = expanded.has(p.id);
    var totalKids = kidsOf(p.id).length;
    var meta = '<span class="status-dot ' + statusClass(p.status) + '"></span>' + esc(p.status + ' · ' + p.priority + ' · ' + p.elements.length + ' 元素' + (p.launchWave ? ' · ' + p.launchWave : ''));
    var toggle = '';
    if (totalKids > 0) {
      toggle = '<button class="toggle" type="button" data-toggle="' + p.id + '" aria-label="' + (isOpen ? '收起' : '展开') + p.name + '">' + (isOpen ? '−' : '+') + '</button><span class="toggle-label">' + (isOpen ? '' : totalKids) + '</span>';
    }
    return '<div class="' + cls.join(' ') + '" data-id="' + p.id + '" style="left:' + pos.x + 'px;top:' + pos.y + 'px;width:' + pos.w + 'px;height:' + pos.h + 'px;--branch:' + bc[0] + ';--branch-soft:' + bc[1] + ';">' +
      '<button class="node-main" type="button" data-select="' + p.id + '">' +
      '<span class="node-top"><span class="node-id">' + p.id + '</span><span class="node-lv">' + (LEVEL_LABEL[p.level] || p.level) + '</span></span>' +
      '<span class="node-name">' + esc(p.name) + '</span>' +
      '<span class="node-meta">' + meta + '</span>' +
      '</button>' + toggle + '</div>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function matchesFor(q) {
    q = q.trim().toLowerCase();
    if (!q) return null;
    var set = new Set();
    DATA.projects.forEach(function (p) {
      var hay = [p.id, p.name, p.ownerConversation, p.purpose].concat((p.elements || []).map(function (e) { return e.id + ' ' + e.name + ' ' + e.acceptance; })).join(' ').toLowerCase();
      if (hay.indexOf(q) !== -1) set.add(p.id);
    });
    return set;
  }
  function renderTree() {
    var matches = matchesFor(query);
    var matchAnc = new Set();
    if (matches) {
      matches.forEach(function (id) {
        if (selectedId === id) return;
        ancestorsOf(id).forEach(function (a) { if (a === 'P-000') expanded.add(a); else expanded.add(a); });
      });
      matches.forEach(function (id) { ancestorsOf(id).forEach(function (a) { matchAnc.add(a); }); });
    }
    var lay = layout();
    var pathIds = new Set();
    if (selectedId) {
      pathIds.add(selectedId);
      ancestorsOf(selectedId).forEach(function (a) { pathIds.add(a); });
    }
    var ctx = { pathIds: pathIds, matches: matches, matchAnc: matchAnc };
    var nodesHtml = '';
    var linksHtml = '';
    Object.keys(lay.positions).forEach(function (id) {
      var pos = lay.positions[id];
      var p = byId[id];
      if (!p) return;
      nodesHtml += nodeHTML(p, pos, ctx);
      visibleKids(id).forEach(function (kid) {
        var cp = lay.positions[kid.id];
        if (!cp) return;
        var x1 = pos.x + pos.w;
        var y1 = pos.y + pos.h / 2;
        var x2 = cp.x;
        var y2 = cp.y + cp.h / 2;
        var mid = x1 + (x2 - x1) * 0.5;
        var d = 'M ' + x1 + ' ' + y1 + ' C ' + mid + ' ' + y1 + ', ' + mid + ' ' + y2 + ', ' + x2 + ' ' + y2;
        var hot = pathIds.has(id) && pathIds.has(kid.id) && (selectedId === id || selectedId === kid.id || pathIds.has(kid.id));
        var cold = (matches && matches.size && !matches.has(id) && !matches.has(kid.id) && !matchAnc.has(id) && !matchAnc.has(kid.id));
        var cls = 'link' + (cold ? ' dim' : '') + (hot && matches === null ? ' hot' : '');
        var bc = branchColors(kid.id);
        linksHtml += '<path class="' + cls + '" d="' + d + '" stroke="' + bc[0] + '"></path>';
      });
    });
    var oldNodes = canvas.querySelectorAll('.node');
    oldNodes.forEach(function (n) { n.remove(); });
    linksSvg.style.height = lay.height + 'px';
    linksSvg.style.width = '1080px';
    linksSvg.innerHTML = linksHtml;
    canvas.style.height = Math.max(lay.height, canvasWrap.clientHeight || 500) + 'px';
    canvas.insertAdjacentHTML('beforeend', nodesHtml);
    if (matches) {
      treeHint.textContent = matches.size ? ('匹配 ' + matches.size + ' 个项目 · 回车跳第一个') : '没有匹配项';
      if (matches.size) {
        var first = Array.from(matches)[0];
        var el = canvas.querySelector('.node[data-id="' + first + '"]');
        if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    } else {
      treeHint.textContent = '点 + 展开下级 · 点卡片看详情';
    }
    canvas.querySelectorAll('[data-select]').forEach(function (btn) {
      btn.addEventListener('click', function () { selectedId = btn.getAttribute('data-select'); renderTree(); renderInspector(); });
    });
    canvas.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-toggle');
        if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
        selectedId = id;
        renderTree();
        renderInspector();
      });
    });
    canvas.querySelectorAll('.node').forEach(function (el) {
      el.addEventListener('dblclick', function (e) {
        if (e.target.closest('[data-toggle]')) return;
        var id = el.getAttribute('data-id');
        if (!hasKids(id)) return;
        if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
        renderTree();
      });
    });
  }
  function renderInspector() {
    var p = byId[selectedId];
    if (!p) return;
    var depth = Number(String(p.level).replace('L', '')) || 0;
    var chain = [];
    ancestorsOf(p.id).reverse().forEach(function (a) { if (byId[a]) chain.push(byId[a]); });
    chain.push(p);
    var bc = branchColors(p.id);
    var done = 0, prog = 0;
    (p.elements || []).forEach(function (e) { if (e.workStatus === '已完成') done++; else if (e.workStatus === '进行中' || e.workStatus === '待验收') prog++; });
    var badges = '<span class="badge">' + (LEVEL_LABEL[p.level] || p.level) + '</span>' +
      '<span class="badge status-' + statusClass(p.status) + '">' + esc(p.status) + '</span>' +
      '<span class="badge prio-' + p.priority + '">' + p.priority + '</span>' +
      (p.launchWave ? '<span class="badge wave">' + p.launchWave + '</span>' : '');
    var chainHtml = chain.map(function (c) { return '<button class="chip" data-jump="' + c.id + '">' + c.id + '</button>'; }).join('') ;
    if (chain.length > 1) chainHtml = chain.map(function (c) { return esc(c.id); }).join(' → ');
    var scope = (p.scope || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var accept = (p.acceptance || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var els = (p.elements || []).map(function (e) {
      var dot = e.workStatus === '已完成' ? 'done' : (e.workStatus === '进行中' || e.workStatus === '待验收' ? 'progress' : '');
      return '<div class="el"><div class="el-top"><span class="el-dot ' + dot + '"></span><span class="el-name">' + esc(e.id) + ' · ' + esc(e.name) + '</span><span class="el-status">' + esc(e.workStatus) + '</span></div><div class="el-acc">' + esc(e.acceptance) + '</div></div>';
    }).join('');
    var deps = (p.dependsOn || []).concat(p.interfaces || []).map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('') || '<span class="empty">无显式跨项目接口</span>';
    inspector.innerHTML =
      '<div class="insp-top"><div><div class="insp-id">' + p.id + ' · ' + esc(p.ownerConversation) + '</div><h2 class="insp-title">' + esc(p.name) + '</h2></div><button class="insp-close" type="button" aria-label="关闭详情">×</button></div>' +
      '<div class="badge-row">' + badges + '</div>' +
      '<p class="insp-purpose">' + esc(p.purpose) + '</p>' +
      '<div class="meta-grid">' +
      '<div class="meta-cell"><div class="meta-k">负责对话</div><div class="meta-v">' + esc(p.ownerName || p.ownerConversation) + '</div></div>' +
      '<div class="meta-cell"><div class="meta-k">元素进度</div><div class="meta-v">' + done + ' / ' + p.elements.length + ' 完成' + (prog ? ' · ' + prog + ' 在途' : '') + '</div></div>' +
      '<div class="meta-cell"><div class="meta-k">所属层级</div><div class="meta-v">' + (LEVEL_LABEL[p.level] || p.level) + '</div></div>' +
      '<div class="meta-cell"><div class="meta-k">上级路径</div><div class="meta-v">' + (chainHtml || '根节点') + '</div></div>' +
      '</div>' +
      '<div class="sec"><div class="sec-h">下一棒</div><div class="next-box">' + esc(p.nextAction || '未指定') + '</div></div>' +
      '<div class="sec"><div class="sec-h">范围</div><div class="next-box"><ul style="margin:0;padding-left:18px;">' + (scope || '<li>未写范围</li>') + '</ul></div></div>' +
      '<div class="sec"><div class="sec-h">验收判据</div><div class="next-box"><ul style="margin:0;padding-left:18px;">' + (accept || '<li>未写验收</li>') + '</ul></div></div>' +
      '<div class="sec"><div class="sec-h">元素（' + p.elements.length + '）</div><div class="elements">' + (els || '<span class="empty">无元素</span>') + '</div></div>' +
      '<div class="sec"><div class="sec-h">依赖 / 接口</div><div class="chips">' + deps + '</div></div>';
    var close = inspector.querySelector('.insp-close');
    if (close) close.addEventListener('click', function () { inspector.classList.remove('open'); });
  }
  function renderWaves() {
    var order = ['W0', 'W1', 'W2', 'W3'];
    document.getElementById('wavesGrid').innerHTML = order.map(function (w) {
      var list = DATA.conversations.filter(function (c) { return c.launchWave === w; });
      var info = DATA.waves[w] || { name: '待命', desc: '' };
      var cards = list.map(function (c) {
        var projs = c.projects.map(function (p) { return '<button class="conv-proj" type="button" data-open="' + p.id + '">' + p.id + ' ' + esc(p.name) + '</button>'; }).join('') || '<span class="muted" style="font-size:10.5px;">跨项目独立验收，不占项目</span>';
        return '<article class="conv-card"><div class="conv-top"><span class="conv-name">' + esc(c.name) + '</span><span class="conv-kind">' + esc(KIND_LABEL[c.kind] || c.kind) + ' · ' + esc(POLICY_LABEL[c.windowPolicy] || c.windowPolicy) + '</span></div><p class="conv-role">' + esc(c.role) + '</p><div class="conv-projects">' + projs + '</div></article>';
      }).join('');
      return '<section class="wave-col ' + w.toLowerCase() + '"><div class="wave-head"><span class="wave-code">' + w + '</span><span class="wave-name">' + esc(info.name) + '</span><span class="wave-count">' + list.length + ' 槽</span></div><p class="wave-desc">' + esc(info.desc) + '</p><div class="conv-list">' + cards + '</div></section>';
    }).join('');
    document.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-open');
        selectedId = id;
        expanded.add('P-000');
        ancestorsOf(id).forEach(function (a) { expanded.add(a); });
        switchView('tree');
        renderTree();
        renderInspector();
        var el = canvas.querySelector('.node[data-id="' + id + '"]');
        if (el) el.scrollIntoView({ block: 'center', inline: 'nearest' });
      });
    });
  }
  function renderLaunch() {
    var cp = DATA.conversationPolicy || {};
    var sub = cp.subagents || {};
    var rules = cp.rules || {};
    var resident = DATA.conversations.filter(function (c) { return c.windowPolicy === 'resident'; });
    var onDemand = DATA.conversations.filter(function (c) { return c.windowPolicy === 'on-demand'; });
    var ephemeral = DATA.conversations.filter(function (c) { return c.windowPolicy === 'ephemeral'; });
    var steps = (cp.userSteps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var residentList = resident.map(function (c) {
      return '<li><b>' + esc(c.id) + '</b> · ' + esc(c.name) + ' <span class="std-chip">开工提示词/' + esc(c.id) + '.md</span></li>';
    }).join('');
    var onDemandList = onDemand.map(function (c) {
      var why = c.kind === 'verification' ? '待验收队列非空才开' : '巧传成范用子智能体覆盖不了时才开';
      return '<li><b>' + esc(c.id) + '</b> · ' + why + '</li>';
    }).join('');
    var subRules = (sub.rules || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var html = '';
    html += '<article class="std-card wide"><h3>01 · 用户只需做四步</h3><ol>' + steps + '</ol></article>';
    html += '<article class="std-card"><h3>02 · 常驻大窗（' + resident.length + ' 个，先开）</h3><p>第一次按顺序各开一个窗口，粘贴对应 <code>开工提示词</code> 一次；以后只发「' + esc(DATA.meta.triggerWord) + '」。</p><ul>' + residentList + '</ul><p class="muted">总装兼管 P-500 工程交付与改革，原“工程交付-大项目”窗口已并入总装。</p></article>';
    html += '<article class="std-card"><h3>03 · 按需窗与临时小窗</h3><p><b>按需窗（' + onDemand.length + '）</b>：满足条件才开，做完关窗。</p><ul>' + onDemandList + '</ul><p><b>临时小窗（' + ephemeral.length + '）</b>：不常驻；有父级调度或项目已在进行/验收才开，同一时间最多 1 个。</p><p>' + esc(rules.noDispatchNoWork || '') + '</p></article>';
    html += '<article class="std-card"><h3>04 · 子智能体默认要开</h3><p>拆得出 ' + esc(String(sub.minParallelTasks || 2)) + ' 个及以上只读/独立子任务就并行，最多 ' + esc(String(sub.maxConcurrent || 4)) + ' 并发。</p><ul>' + subRules + '</ul><p class="muted">任务书模板：<code>' + esc(sub.template || '模板/子智能体任务书模板.md') + '</code></p></article>';
    html += '<article class="std-card"><h3>05 · 关窗、重开与节流</h3><ul><li><b>关窗</b>：' + esc(rules.close || '') + '</li><li><b>重开</b>：' + esc(rules.reopen || '') + '</li><li><b>节流</b>：' + esc(rules.oneTemporaryAtATime || '') + '</li><li><b>继续</b>：' + esc(rules.continue || '') + '</li></ul></article>';
    html += '<article class="std-card"><h3>06 · 唯一入口与文件</h3><dl class="std-kv"><dt>重启/交接先读</dt><dd><code>入口/交接总入口.md</code></dd><dt>开窗总台</dt><dd><code>入口/开窗台.md</code></dd><dt>全部槽位索引</dt><dd><code>入口/对话入口索引.md</code></dd><dt>唯一指定入口</dt><dd><code>接力入口/&lt;对话代号&gt;.md</code></dd><dt>首次粘贴</dt><dd><code>开工提示词/&lt;对话代号&gt;.md</code></dd><dt>子智能体模板</dt><dd><code>模板/子智能体任务书模板.md</code></dd><dt>整合与拓展</dt><dd><code>功能整合与后续拓展-20261228.md</code></dd></dl></article>';
    document.getElementById('launchGrid').innerHTML = html;
  }
  function renderStandards() {
    var st = DATA.standards || {};
    var sections = (st.requiredSections || []).map(function (s) { return '<span class="std-chip">' + esc(s) + '</span>'; }).join('');
    var fields = (st.selfEvolutionFeedbackFields || []).map(function (s) { return '<b>' + esc(s) + '</b>'; }).join('<span>→</span>');
    var html = '';
    html += '<article class="std-card wide"><h3>01 · 每个项目结项必交的四件套</h3><ul>' +
      '<li><b>可复用资产</b>：每个项目至少 1 项 Skill / 工作流 / 自动化 / 清单；只复用也要登记复用 <code>&lt;skill-name&gt;</code> 与版本，不空手结项。</li>' +
      '<li><b>工作流</b>：写清「输入 → 步骤 → 输出 → 机检命令 → 人工闸门」，让 Flash 类执行者照单可跑。</li>' +
      '<li><b>自动化</b>：能写成命令、脚本、触发器的检查不写成文字要求；工作台能力按 <code>workflow-automation</code> 登记 <code>config/skills.json</code> 与 <code>config/workflows.json</code>。</li>' +
      '<li><b>数据反馈与自进化</b>：每次执行回传反馈字段；连续稳定 ≥3 次且验收通过才标「可交接」，按反馈修订版本再验收。</li>' +
      '</ul></article>';
    html += '<article class="std-card"><h3>02 · 先查开源，能借就借、合法逆向</h3><p>' + esc(st.openSourceRule || '') + '</p><dl class="std-kv"><dt>先查入口</dt><dd><code>platform-skill-router</code> · <code>本地AGENTS/.skills/</code> · <code>' + esc(st.openSourceReference || '') + '</code></dd><dt>sourceRefs</dt><dd>仓库 / URL · 版本或日期 · 许可 · 借用模块 · 改造边界</dd><dt>许可红线</dt><dd>无 LICENSE 只借思路；AGPL 不并入；CC BY-NC 不直接入产品；不绕过授权；无合适写「已查无合适」</dd></dl></article>';
    html += '<article class="std-card"><h3>03 · 名字要好找，元信息要写全</h3><p>新 Skill 命名：<span class="std-code">' + esc(st.naming || '') + '</span></p><p>例：<span class="std-code">sz-learning-data-linkage</span> <span class="std-code">sz-tool-layout-refactor</span> <span class="std-code">sz-lab-physics-demo</span></p><p>' + esc(st.descriptionRule || '') + '</p><div class="std-chips">' + sections + '</div></article>';
    html += '<article class="std-card"><h3>04 · 落盘、验收、登记</h3><dl class="std-kv"><dt>项目草案</dt><dd><code>' + esc(st.skillDraftDir || '') + '</code></dd><dt>验收后合入</dt><dd><code>' + esc(st.skillPromoteDir || '') + '</code></dd><dt>登记</dt><dd><code>' + esc(st.skillRegistry || '') + '</code></dd><dt>校验命令</dt><dd><code>' + esc(st.skillValidateCommand || '') + '</code></dd><dt>模板</dt><dd><code>模板/SKILL模板.md</code> · <code>模板/工作流模板.md</code></dd></dl></article>';
    html += '<article class="std-card"><h3>05 · 数据反馈与自进化</h3><p>每次执行回传：</p><div class="std-loop">' + fields + '</div><p style="margin-top:8px;">' + esc(st.maturityRule || '') + '；未验收的草案不得冒充正式 Skill，不直接改产品。</p></article>';
    html += '<article class="std-card"><h3>06 · 系统工程里的位置</h3><p>项目卡「每项目通用交付标准」与开工提示词已自动带本要求；<code>relay-dispatch.mjs --check</code> 校验 <code>standards</code>；<code>项目总表.json</code> 是唯一标准源。</p><p>先查已有 → 参考/借鉴/合法逆向 → 做最小可复用件 → 写 Skill 元信息 → 用反馈迭代 → 下个项目直接复用。</p></article>';
    document.getElementById('stdGrid').innerHTML = html;
  }
  function switchView(name) {
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-view') === name); });
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + name); });
  }
  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { switchView(t.getAttribute('data-view')); });
  });
  document.querySelectorAll('[data-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-preset]').forEach(function (x) { x.classList.remove('active'); });
      b.classList.add('active');
      computePreset(b.getAttribute('data-preset'));
      renderTree();
      renderInspector();
      canvasWrap.scrollTop = 0;
    });
  });
  var search = document.getElementById('search');
  search.addEventListener('input', function () {
    query = search.value;
    if (query.trim() && !expanded.has('P-000')) expanded.add('P-000');
    renderTree();
  });
  search.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && query.trim()) {
      var m = matchesFor(query);
      if (m && m.size) {
        var first = Array.from(m)[0];
        selectedId = first;
        ancestorsOf(first).forEach(function (a) { expanded.add(a); });
        renderTree();
        renderInspector();
        var el = canvas.querySelector('.node[data-id="' + first + '"]');
        if (el) el.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    }
    if (e.key === 'Escape') { search.value = ''; query = ''; renderTree(); }
  });
  var dragging = false, startX = 0, startY = 0, scrollL = 0, scrollT = 0;
  canvasWrap.addEventListener('mousedown', function (e) {
    if (e.target.closest('button')) return;
    dragging = true; canvasWrap.classList.add('dragging');
    startX = e.clientX; startY = e.clientY; scrollL = canvasWrap.scrollLeft; scrollT = canvasWrap.scrollTop;
  });
  window.addEventListener('mousemove', function (e) {
    if (!dragging) return;
    canvasWrap.scrollLeft = scrollL - (e.clientX - startX);
    canvasWrap.scrollTop = scrollT - (e.clientY - startY);
  });
  window.addEventListener('mouseup', function () { dragging = false; canvasWrap.classList.remove('dragging'); });
  window.addEventListener('resize', function () { renderTree(); });
  renderWaves();
  renderLaunch();
  renderStandards();
  renderTree();
  renderInspector();
  if (window.innerWidth < 860) {
    canvasWrap.scrollLeft = 0;
    canvasWrap.scrollTop = 0;
  }
})();
</script>
</body>
</html>`;

const outDir = path.join(ROOT, '视图');
fs.mkdirSync(outDir, { recursive: true });
const htmlOut = path.join(outDir, '项目体系思维导图.html');
const treeOut = path.join(outDir, '项目体系树.md');
fs.writeFileSync(htmlOut, html.replace('__DATA__', JSON.stringify(data).replace(/</g, '\\u003c')), 'utf8');
fs.writeFileSync(treeOut, treeMarkdown(), 'utf8');
console.log('已生成：' + path.relative(ROOT, htmlOut) + '；' + path.relative(ROOT, treeOut));
console.log('项目 ' + projects.length + ' 个 / 元素 ' + elementCount + ' 个 / 对话 ' + conversations.length + ' 个');