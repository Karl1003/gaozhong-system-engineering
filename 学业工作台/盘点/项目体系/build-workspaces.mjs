import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = path.dirname(fileURLToPath(import.meta.url));
const TABLE_PATH = path.join(BASE, '项目总表.json');
const STATE_DIR = path.join(BASE, '状态');
const CHECK_ONLY = process.argv.includes('--check');
const ROOT = path.resolve(BASE, '../../..');
const WS_ROOT = path.join(ROOT, '项目空间');

const table = JSON.parse(fs.readFileSync(TABLE_PATH, 'utf8'));
const projects = table.projects;
const conversations = table.conversations || [];
const byId = new Map(projects.map((p) => [p.id, p]));
const convById = new Map(conversations.map((c) => [c.id, c]));

const TOP_ORDER = ['P-000', 'P-100', 'P-200', 'P-300', 'P-400'];
const TOP_FOLDER = {
  'P-000': '00-总装',
  'P-100': '01-守中致通',
  'P-200': '02-解行相应',
  'P-300': '03-巧传成范',
  'P-400': '04-法依程式'
};
const TOP_PLATFORM = {
  'P-000': '豆包工作（当前主对话）',
  'P-100': '商汤小浣熊（已有首棒回执／确认窗口）',
  'P-200': '豆包工作（已开）',
  'P-300': '商汤小浣熊（已开）',
  'P-400': '商汤小浣熊（已开）'
};

function shortName(name) {
  return String(name).replace(/[（(].*?[）)]/g, '').replace(/[\\/:*?"<>|]/g, '').trim();
}
function folderName(p) {
  return `${p.id}-${shortName(p.name)}`;
}
function childrenOf(id) {
  return projects.filter((p) => p.parentId === id).sort((a, b) => a.id.localeCompare(b.id));
}
function workspaceChildrenOf(id) {
  return childrenOf(id).filter((p) => !(TOP_ORDER.includes(p.id) && p.id !== id));
}
function relTarget(fromDir, targetFile) {
  return path.relative(fromDir, targetFile).replace(/\\/g, '/');
}
function writeIfChanged(filePath, content) {
  if (fs.existsSync(filePath)) {
    const old = fs.readFileSync(filePath, 'utf8');
    if (old === content) return false;
  }
  if (CHECK_ONLY) {
    console.error(`MISSING/STALE: ${filePath}`);
    process.exitCode = 1;
    return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

const dirByProject = new Map();
function assignDir(p, parentDir) {
  const dir = parentDir ? path.join(parentDir, '子项目', folderName(p)) : path.join(WS_ROOT, TOP_FOLDER[p.id]);
  dirByProject.set(p.id, dir);
  for (const c of workspaceChildrenOf(p.id)) {
    if (!parentDir && TOP_ORDER.includes(c.id)) continue;
    assignDir(c, dir);
  }
}
for (const id of TOP_ORDER) {
  const p = byId.get(id);
  if (!p) continue;
  if (!dirByProject.has(id)) assignDir(p, null);
}
// 有些顶层项目可能不在 TOP_ORDER（防御）：挂到根下
for (const p of projects) {
  if (!dirByProject.has(p.id)) assignDir(p, null);
}

function lineageLine(p) {
  const chain = [];
  let cur = p;
  while (cur) {
    chain.unshift(`${cur.id} ${cur.name}`);
    cur = cur.parentId ? byId.get(cur.parentId) : null;
  }
  return chain.join(' → ');
}
function entryFileFor(p) {
  const c = convById.get(p.ownerConversation);
  return path.join(BASE, '接力入口', `${p.ownerConversation}.md`);
}
function stateOf(id) {
  const file = path.join(STATE_DIR, `${id}.json`);
  if (!fs.existsSync(file)) return null;
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
function agentDoc(p) {
  const dir = dirByProject.get(p.id);
  const kids = workspaceChildrenOf(p.id);
  const conv = convById.get(p.ownerConversation);
  const entry = entryFileFor(p);
  const st = stateOf(p.id);
  const topKey = TOP_ORDER.includes(p.id) ? p.id : null;
  const lines = [];
  lines.push(`# ${p.id} ${p.name} · 平台项目工作空间`);
  lines.push('');
  lines.push('> 本文件由 `学业工作台/盘点/项目体系/build-workspaces.mjs` 自动生成，不要手改；改项目总表后重跑生成器。');
  lines.push('> 本文件夹只是平台项目绑定入口；状态、调度、回执的唯一事实源仍是 `学业工作台/盘点/项目体系/`，不要在这里另建第二份。');
  lines.push('');
  lines.push('## 项目身份');
  lines.push('');
  lines.push('| 字段 | 内容 |');
  lines.push('| --- | --- |');
  lines.push(`| 项目号 | ${p.id} |`);
  lines.push(`| 项目名 | ${p.name} |`);
  lines.push(`| 层级 | ${p.level} |`);
  lines.push(`| 上级 | ${p.parentId ? `${p.parentId} ${byId.get(p.parentId)?.name || ''}` : '无（工程根）'} |`);
  lines.push(`| 所属对话 | ${p.ownerConversation}${conv ? `（${conv.name}）` : ''} |`);
  if (topKey) lines.push(`| 平台建议 | ${TOP_PLATFORM[topKey]} |`);
  lines.push(`| 平台项目名建议 | ${shortName(p.name)}（${p.id}） |`);
  lines.push(`| 工作空间目录 | \`${path.relative(ROOT, dir).replace(/\\/g, '/')}\` |`);
  if (st) lines.push(`| 当前状态（生成时） | ${st.status || '待启动'}${st.updatedBy ? `（${st.updatedBy}，${st.updatedAt || '日期未记'}）` : ''} |`);
  lines.push('');
  lines.push('## 开工只读这一个入口');
  lines.push('');
  lines.push(`- 唯一指定入口：\`${entry}\``);
  lines.push(`- 相对路径（从本目录）：\`${relTarget(dir, entry)}\``);
  lines.push(`- 接力触发词：\`${table.triggerWord}\`；首次读入口后先做开工自检，以后用户只发「${table.triggerWord}」。`);
  lines.push(`- 状态文件：\`${path.join(BASE, '状态', `${p.id}.json`)}\``);
  lines.push(`- 项目卡：\`${path.join(BASE, '立项卡', `${p.id}.md`)}\``);
  lines.push(`- 若本目录是项目群：可整体作为平台项目，也可进入下方子项目目录单独建项目。`);
  lines.push('');
  lines.push('## 职责边界');
  lines.push('');
  for (const s of (p.scope || [])) lines.push(`- 在内：${s}`);
  for (const s of (p.outOfScope || [])) lines.push(`- 在外：${s}`);
  const nextAction = st?.nextAction || p.nextAction;
  if (nextAction) lines.push(`- 当前下一步（以状态文件为准）：${nextAction}`);
  lines.push('');
  if (kids.length) {
    lines.push(`## 下级项目（可单独作为平台项目打开）`);
    lines.push('');
    lines.push('| 项目号 | 名称 | 层级 | 平台项目名建议 | 工作空间相对本目录 |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const k of kids) {
      const kd = dirByProject.get(k.id);
      lines.push(`| ${k.id} | ${k.name} | ${k.level} | ${shortName(k.name)}（${k.id}） | \`${path.relative(dir, kd).replace(/\\/g, '/')}\` |`);
    }
    lines.push('');
    lines.push('> 小项目默认由大项目用子智能体或调度推进；只有需要独立上下文/独立验收时才把对应子文件夹作为单独平台项目打开，一次只开 1 个，回执写完即关。');
  } else {
    lines.push('## 下级项目');
    lines.push('');
    lines.push('无（元素级直接在本项目下推进）。');
  }
  lines.push('');
  lines.push('## 工作空间纪律');
  lines.push('');
  lines.push('- 只读正式依据：项目体系 `接力入口/<对话代号>.md`、`状态/<项目号>.json`、`调度/<项目号>.md`、`回执/<项目号>/`。');
  lines.push('- 正式状态与回执写回项目体系，不写入本工作空间；不另建 `状态/`、`回执/`、`项目总表` 副本。');
  lines.push('- 不改 `项目总表.json`（只归总装）、不改他人项目产出、不改产品/content/法/安装版与 D 盘数据，除非接力入口明确授权。');
  lines.push(`- 结构路径：${lineageLine(p)}`);
  lines.push('');
  return lines.join('\n');
}

const TOP_PLATFORM_ROWS = TOP_ORDER.map((id) => {
  const p = byId.get(id);
  if (!p) return null;
  return `| ${TOP_PLATFORM[id]} | ${shortName(p.name)}（${p.id}） | \`项目空间/${TOP_FOLDER[id]}\` | ${TOP_FOLDER[id]} |`;
}).filter(Boolean);

const readme = [];
readme.push('# 项目空间 · 平台项目工作空间索引（自动生成）');
readme.push('');
readme.push('> 日期：2026-12-28｜版本：v' + table.version + '｜唯一源：`学业工作台/盘点/项目体系/项目总表.json`｜生成器：`学业工作台/盘点/项目体系/build-workspaces.mjs`。');
readme.push('> 本目录只解决“在智能体平台里把哪个文件夹绑成项目”；正式状态、调度、回执仍只在项目体系里。');
readme.push('');
readme.push('## 一、平台大项目绑定表');
readme.push('');
readme.push('| 当前状态/平台 | 平台项目名建议 | 工作空间文件夹 | 对应大项目 |');
readme.push('| --- | --- | --- | --- |');
readme.push(...TOP_PLATFORM_ROWS);
readme.push('| 按需：DSH／WorkBuddy（用户自定） | 独立验收服务（验收线） | `项目空间/06-验收线`（按需生成或直接使用入口） | 验收线（无固定项目号） |');
readme.push('');
readme.push('## 二、开法总则');
readme.push('');
readme.push('1. 大项目各自建一个平台项目，工作空间选本目录对应的大项目文件夹；不要把整个 `E:\\高中系统工程` 根目录反复绑成多个项目。');
readme.push('2. 平台项目名建议用“短名（项目号）”，如 `解行相应（P-200）`、`巧传成范（P-300）`、`法依程式（P-400）`；文件夹名是稳定路径，不改来改去。');
readme.push('3. 小项目默认由大项目用子智能体/调度推进，不单独建平台项目；确实需要独立上下文或独立验收时，才把 `子项目/P-xxx-...` 文件夹单独绑成平台项目，一次只开 1 个，回执写完即关。');
readme.push('4. 项目群（P-210 六科学习运行、P-310 实验室）可整体绑成项目；其下 L3（如 P-212 数学学习运行、P-312 物理实验演示）可再单独绑项目。');
readme.push('5. 详细步骤、平台差异与当前已开清单见 [`平台项目怎么开.md`](./平台项目怎么开.md)。');
readme.push('');
readme.push('## 三、目录树');
readme.push('');
function treeLines(id, indent) {
  const p = byId.get(id);
  if (!p) return [];
  const base = path.basename(dirByProject.get(id));
  const out = [`${indent}- ${base}/  （${p.id} ${p.name}）`];
  for (const k of workspaceChildrenOf(id)) out.push(...treeLines(k.id, indent + '  '));
  return out;
}
for (const id of TOP_ORDER) readme.push(...treeLines(id, ''));
readme.push('- 06-验收线/  （按需窗，非固定项目）');
readme.push('');
readme.push('## 四、刷新与校验');
readme.push('');
readme.push('- 生成/刷新：`node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\build-workspaces.mjs"`');
readme.push('- 只校验不写入：`node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\build-workspaces.mjs" --check`');
readme.push('- 项目体系总校验：`node "E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\relay-dispatch.mjs" --check`');
readme.push('');
writeIfChanged(path.join(WS_ROOT, 'README.md'), readme.join('\n') + '\n');

for (const p of projects) {
  const dir = dirByProject.get(p.id);
  writeIfChanged(path.join(dir, 'AGENTS.md'), agentDoc(p));
}

// 按需 06-验收线
const onDemandDir = path.join(WS_ROOT, '06-验收线');
const onDemandDoc = [
  '# 验收线 · 按需平台项目工作空间',
  '',
  '> 本文件自动生成。仅在有「待验收」项目且大项目明确请求独立复核时使用；空队列不开，回「空闲」即关。',
  '',
  '- 唯一指定入口：`' + path.join(BASE, '接力入口', '验收线.md') + '`',
  '- 平台：DSH／WorkBuddy（按需，由用户自定）',
  '- 项目名建议：独立验收服务（验收线）',
  '- 纪律：只读验收，不写产品；只按入口验收门给 PASS/FAIL 并写验收记录到项目体系 `回执/验收线/`。',
  ''
].join('\n');
writeIfChanged(path.join(onDemandDir, 'AGENTS.md'), onDemandDoc);

if (process.exitCode) {
  console.error('项目空间校验 FAIL：存在缺失或过期文件。请重跑 node build-workspaces.mjs');
  process.exit(1);
}
console.log(`项目空间${CHECK_ONLY ? '校验 PASS' : '已生成'}：${projects.length} 个项目工作空间 + 1 个按需验收线；根目录 ${WS_ROOT}`);