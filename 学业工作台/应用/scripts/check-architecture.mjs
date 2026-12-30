#!/usr/bin/env node
/* 架构层闸门：模块契约 v2、视图/面板槽位单一源、生成物一致、运行层无手写重复 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(APP, '..');
const read = (rel) => fs.readFileSync(path.join(APP, rel), 'utf8').replace(/^\uFEFF/, '');
const exists = (rel) => fs.existsSync(path.join(APP, rel));
const fails = [];
const oks = [];
const check = (cond, label, detail) => (cond ? oks.push(label) : fails.push(detail || label));

const contract = JSON.parse(read('contracts/module-contract.json'));
const slots = JSON.parse(read('contracts/panel-slots.json'));
const VERSION = read('VERSION').trim();
const REQUIRED = ['source', 'style', 'data', 'acceptance', 'owner', 'layer', 'slot', 'entry', 'failState', 'retire', 'version'];
const owners = Object.keys(contract.owners || {});
const layers = Object.keys(contract.layers || {});

check(contract.schema === 'workbench/module-contract/v2', '契约 schema=v2', `契约 schema=${contract.schema || '空'}`);
check(Array.isArray(contract.modules) && contract.modules.length === 56, '契约 56 模块', `模块数=${(contract.modules || []).length}`);
const ids = (contract.modules || []).map((m) => m.id);
check(new Set(ids).size === ids.length, '模块 id 唯一', '模块 id 重复');
const gaps = [];
for (const m of contract.modules || []) {
  for (const f of REQUIRED) if (!m[f] || (Array.isArray(m[f]) && !m[f].length)) gaps.push(`${m.id}:${f}`);
  if (owners.length && !owners.includes(m.owner)) gaps.push(`${m.id}:owner非法=${m.owner}`);
  if (layers.length && !layers.includes(m.layer)) gaps.push(`${m.id}:layer非法=${m.layer}`);
  const src = String(m.source || '').split('#')[0].replace(/^应用\//, '');
  const sourceAbs = String(m.source || '').startsWith('应用/') ? path.join(APP, src) : path.join(ROOT, String(m.source || '').split('#')[0]);
  if (!fs.existsSync(sourceAbs)) gaps.push(`${m.id}:source 不存在=${m.source}`);
}
check(gaps.length === 0, '契约字段/归属/来源齐全', gaps.slice(0, 8).join('；'));

const views = contract.modules.filter((m) => m.kind === 'view');
check(views.length === 20, '视图 20 项', `视图=${views.length}`);
const order = views.map((v) => v.order).sort((a, b) => a - b);
check(order.every((n, i) => n === i + 1), '视图排序 1..20', '视图 order 不连续');
check(views.every((v) => v.title && v.route && v.styleSlot && v.entry && v.staticRoute !== undefined), '视图元数据齐全', '视图缺 title/route/styleSlot/entry/staticRoute：' + views.filter((v) => !(v.title && v.route && v.styleSlot && v.entry && v.staticRoute !== undefined)).map((v) => v.id).join(','));
const staticViews = views.filter((v) => v.staticRoute).sort((a, b) => a.staticOrder - b.staticOrder);
check(staticViews.length === 15, '静态路由视图 15 项', `静态视图=${staticViews.length}`);

const gen = spawnSync(process.execPath, ['scripts/build-architecture.mjs', '--check'], { cwd: APP, encoding: 'utf8' });
check(gen.status === 0, '生成物与契约一致', (gen.stdout || gen.stderr || '').trim());

const viewRegistry = read('src/view-registry.js');
const modulesIndex = read('src/modules.index.js');
const router = read('src/router.js');
const dash = read('src/dash-layout.js');
const archData = read('data/architecture.js');
const slotsData = read('data/panel-slots.js');
const mcData = read('data/module-contract.js');
const html = read('index.html');
check(!/^\s*\{\s*id:\s*'/m.test(modulesIndex) && modulesIndex.includes('WB.ARCH.views') && modulesIndex.includes('WB.modules.index'), 'modules.index 只读注册表', 'modules.index.js 仍手写视图清单');
check(!/var\s+VIEWS\s*=\s*\[/.test(router) && router.includes('WB.ARCH.staticViews'), 'router 无手写 VIEWS', 'router.js 仍手写 VIEWS');
check(!/const\s+AUTO_GROUPS\s*=\s*\[/.test(dash) && dash.includes('WB_PANEL_SLOTS'), 'dash-layout 无手写 AUTO_GROUPS', 'dash-layout.js 仍手写 AUTO_GROUPS');
for (const v of staticViews) if (!viewRegistry.includes(`id: '${v.id.replace(/^view\./, '')}'`)) fails.push(`view-registry 缺 ${v.id}`);
check(!fails.some((f) => f.startsWith('view-registry 缺')), 'view-registry 覆盖静态视图', 'view-registry 视图缺失');

const overviewMatch = archData.match(/window\.WB_ARCH_OVERVIEW\s*=\s*(\{[\s\S]*\});/);
let overview = null;
try { overview = overviewMatch ? JSON.parse(overviewMatch[1]) : null; } catch (e) { overview = null; }
check(!!overview && overview.totals && overview.totals.modules === contract.modules.length && overview.completeness.missing === 0, '架构总览数据完整', 'data/architecture.js 不可解析或缺口非 0');
check(!!overview && overview.registry.views === 20 && overview.registry.staticViews === 15 && overview.panelSlots.groups === slots.groups.length, '架构总览计数与契约一致', '架构总览计数不一致');
const mcMatch = mcData.match(/window\.WB_MODULE_CONTRACT\s*=\s*(\{[\s\S]*\});/);
let mc = null;
try { mc = mcMatch ? JSON.parse(mcMatch[1]) : null; } catch (e) { mc = null; }
check(!!mc && mc.schema === 'workbench/module-contract/v2' && mc.version === VERSION && mc.modules && mc.modules.length === 56, '导出用 module-contract.js 为 v2 且版本同步', 'data/module-contract.js 过期或不可解析');

check(slots.schema === 'workbench/panel-slots/v1' && Array.isArray(slots.groups) && slots.groups.length === 16, '面板槽位契约 16 组', `槽位=${(slots.groups || []).length}`);
const slotKeys = (slots.groups || []).map((g) => g.key);
check(new Set(slotKeys).size === slotKeys.length && (slots.groups || []).every((g) => g.sel && g.item && g.owner), '槽位 key 唯一且字段齐全', '槽位 key 重复或缺 sel/item/owner');
const ownerSet = new Set([...owners, ...((mc && mc.modules) || []).map((m) => m.id)]);
check((slots.groups || []).every((g) => ownerSet.has(g.owner)), '槽位 owner 合法（属 module-contract owners 或模块 id）', '非法 owner：' + (slots.groups || []).filter((g) => !ownerSet.has(g.owner)).map((g) => g.key + ':' + g.owner).join(', '));
check(slotsData.includes('WB_PANEL_SLOTS') && slotsData.includes('progress.hero'), 'data/panel-slots.js 与契约同步', 'data/panel-slots.js 缺内容');

const scriptOrder = (name) => html.indexOf(name);
check(scriptOrder('data/panel-slots.js') > 0 && scriptOrder('data/architecture.js') > 0 && scriptOrder('src/view-registry.js') > 0, 'index.html 已加载架构生成物', 'index.html 缺架构生成物 script');
check(scriptOrder('src/view-registry.js') < scriptOrder('src/router.js'), 'view-registry 先于 router 加载', 'view-registry 脚本顺序错误');
check(scriptOrder('data/panel-slots.js') < scriptOrder('src/dash-layout.js'), 'panel-slots 先于 dash-layout 加载', 'panel-slots 脚本顺序错误');

const toolSite = path.join(ROOT, '工具链', '巧传成范', 'site');
const toolIndex = fs.readFileSync(path.join(toolSite, 'index.html'), 'utf8');
const toolPanelsDir = path.join(toolSite, 'panels');
const TOOL_PANEL_IDS = ['console', 'todo', 'pomodoro', 'calc', 'unit', 'formula', 'graph', 'solve', 'words', 'chem', 'password', 'convert', 'text', 'ledger', 'logic', 'matrix', 'ai', 'guide'];
const toolSlots = [...toolIndex.matchAll(/data-panel-slot="([^"]+)"/g)].map((m) => m[1]);
const toolPanelFiles = fs.existsSync(toolPanelsDir) ? fs.readdirSync(toolPanelsDir).filter((n) => /^panel-[a-z]+\.js$/.test(n)).sort() : [];
check((toolIndex.match(/<section class="panel/g) || []).length === 0, '巧传成范 index 壳化无内联 panel', '巧传成范 index.html 仍有内联 panel');
check(toolSlots.join(',') === TOOL_PANEL_IDS.join(',') && toolPanelFiles.length === TOOL_PANEL_IDS.length, '巧传成范 18 面板槽位与片段齐全', `槽位=${toolSlots.length} 片段=${toolPanelFiles.length}`);
const badPanels = TOOL_PANEL_IDS.filter((id) => {
  const f = path.join(toolPanelsDir, `panel-${id}.js`);
  if (!fs.existsSync(f)) return true;
  const js = fs.readFileSync(f, 'utf8');
  return !js.includes(`data-panel-slot="${id}"`) || !js.includes(`<section class=\\"panel`) && !js.includes(`<section class="panel`);
});
check(badPanels.length === 0, '巧传成范 18 片段含原 panel DOM', '缺失或内容异常：' + badPanels.join(','));
const toolScripts = [...toolIndex.matchAll(/<script src="panels\/panel-([a-z]+)\.js\?v=[^"]+"><\/script>/g)].map((m) => m[1]);
const corePos = toolIndex.indexOf('<script src="moju-core.js');
const lastPanelPos = toolIndex.lastIndexOf('<script src="panels/panel-');
check(toolScripts.join(',') === TOOL_PANEL_IDS.join(',') && lastPanelPos > 0 && corePos > lastPanelPos, '巧传成范面板片段先于原脚本按序装配', 'panels 片段 script 顺序或位置错误');
check(Buffer.byteLength(toolIndex, 'utf8') < 100 * 1024, '巧传成范 index.html 壳化小于 100KB', `index.html=${Buffer.byteLength(toolIndex, 'utf8')} bytes`);

const archDoc = exists('docs/架构总纲.md') ? read('docs/架构总纲.md') : '';
const modDoc = exists('docs/模块化框架.md') ? read('docs/模块化框架.md') : '';
check(archDoc.includes('module-contract/v2') && archDoc.includes('view-registry.js') && archDoc.includes('panel-slots.json'), '架构总纲已登记 v2 单一源', 'docs/架构总纲.md 未登记 v2 单一源');
check(modDoc.includes('failState') && modDoc.includes('owner') && modDoc.includes('slot'), '模块化框架已登记 v2 字段', 'docs/模块化框架.md 未登记 v2 字段');

console.log(`check-architecture：${fails.length ? 'FAIL' : 'PASS'}（通过 ${oks.length} / 失败 ${fails.length}）`);
for (const o of oks) console.log('  PASS ' + o);
for (const f of fails) console.log('  FAIL ' + f);
process.exit(fails.length ? 1 : 0);