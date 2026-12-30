#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(p, 'utf8');
const fail = [];
const ok = (cond, msg) => { if (!cond) fail.push(msg); };

const dataSrc = read(path.join(APP, 'src', 'data.js'));
const dataMatch = dataSrc.match(/const DATA = (\{[\s\S]*\});/);
ok(!!dataMatch, 'src/data.js 未找到 DATA');
const DATA = dataMatch ? JSON.parse(dataMatch[1]) : { boards: { boards: [] }, cards: [], tools: { tools: [] } };
const SUBJECT_CODE = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };
const GROUP_LABEL = { entry: '入口', lab: '实验室', learning: '学习', calculation: '计算', text: '文本', efficiency: '效率', logic: '逻辑', ai: 'AI' };

const ctx = { window: {}, console };
ctx.window.WB = {};
ctx.window.DATA = DATA;
ctx.window.SUBJECT_CODE = SUBJECT_CODE;
ctx.window.GROUP_LABEL = GROUP_LABEL;
vm.createContext(ctx);
for (const rel of ['src/view-registry.js', 'src/router.js', 'src/modules.index.js', 'data/labs.js', 'data/topic-tools.js', 'src/connect.js']) {
  vm.runInContext(read(path.join(APP, rel)), ctx, { filename: rel });
}
const WB = ctx.window.WB;
const connect = WB.connect;
ok(!!connect && typeof connect.groups === 'function', 'WB.connect 未暴露');

const groupOf = (hash, id) => connect.groups(hash).find((g) => g.id === id) || { items: [] };
const titles = (g) => g.items.map((x) => x.title);
const keys = (g) => g.items.map((x) => x.id || x.href || x.action);
// 六科 + 逻辑与思维：全学科交叉样本（M14；原样本只测 HX/WL）
for (const code of Object.keys(SUBJECT_CODE)) {
  const gs = connect.groups('#/subject/' + code);
  ok(gs.length >= 5, `学科 ${code} 全局连接分组不足（${gs.length}）`);
  ok(gs.some((g) => g.id === 'labs') && gs.some((g) => g.id === 'context-objects') && gs.some((g) => g.id === 'panels'), `学科 ${code} 缺少 labs/context-objects/panels 分组`);
  ok(groupOf('#/subject/' + code, 'labs').items.length >= 3, `学科 ${code} 本科连接不足 3 条`);
  ok(groupOf('#/subject/' + code, 'context-objects').items.some((x) => x.href === '#figures/' + code), `学科 ${code} 缺少本科配图库连接`);
  ok(groupOf('#/subject/' + code, 'context-objects').items.some((x) => x.href === '#map/' + code), `学科 ${code} 缺少本科逻辑地图连接`);
}

const subj = groupOf('#/subject/HX', 'labs');
ok(keys(subj).includes('lab-chem'), '学科 HX 缺少本科演示台 lab-chem');
ok(keys(subj).includes('lab-catalog'), '学科 HX 缺少实验目录 lab-catalog');
ok(keys(subj).includes('lab-model'), '学科 HX 缺少模型演示 lab-model');
ok(groupOf('#/subject/HX', 'context-objects').items.some((x) => x.href === '#figures/HX'), '学科 HX 缺少本科配图库连接');
ok(groupOf('#/subject/HX', 'context-objects').items.some((x) => x.href === '#map/HX'), '学科 HX 缺少本科逻辑地图连接');

const lesson = groupOf('#/lesson/HX-1-2', 'labs');
ok(lesson.items.some((x) => /电解质溶液/.test(x.title) && /zones\/lab\/化学演示\.html/.test(x.href || '')), '节 HX-1-2 未连接到绑定的化学实验室演示');
ok(lesson.items.some((x) => x.id === 'lab-chem'), '节 HX-1-2 缺少本科演示台入口');

const board = groupOf('#/board/HX-B01', 'labs');
ok(board.items.some((x) => /胶体/.test(x.title) || /zones\/lab\//.test(x.href || '')), '板块 HX-B01 缺少本章绑定实验');
const boardTools = groupOf('#/board/HX-B01', 'context-tools');
ok(['chem', 'formula', 'solve'].every((id) => keys(boardTools).includes(id)), '板块 HX-B01 缺少板块关联工具');
ok(keys(groupOf('#/card/HX-GN-001', 'context-tools')).includes('chem'), '知识卡 HX-GN-001 未继承板块工具');

const topicTools = groupOf('#/topic/HX-T-SY', 'context-tools');
ok(topicTools.items.some((x) => x.id === 'calc'), '专题 HX-T-SY 缺少专题工具边');

const labCard = groupOf('#/lab/WL-01', 'labs');
ok(labCard.items.some((x) => /物理演示\.html/.test(x.href || '')), '实验卡 WL-01 缺少实验台深链');
ok(labCard.items.some((x) => /分步演示\.html/.test(x.href || '')), '实验卡 WL-01 缺少分步演示深链');

const all = connect.groups('#/subject/HX');
ok(all.some((g) => g.id === 'panels') && all.some((g) => g.id === 'tools') && all.some((g) => g.id === 'subjects') && all.some((g) => g.id === 'actions'), '全局连接分组不完整');
ok(keys(all.find((g) => g.id === 'panels')).includes('#knowledge'), '视图与入口缺少解行相应');
ok(all.some((g) => g.items.some((x) => x.href === '#labkit')), '全局连接缺少 labkit');
ok(all.find((g) => g.id === 'tools').items.some((x) => /^lab-/.test(x.id || '')), '工具组缺实验室工具');

const seen = new Set();
const toolIds = new Set(DATA.tools.tools.map((t) => t.id));
const allowedActions = new Set(['open-tool', 'next-best', 'next-best-alt', 'next-best-dismiss', 'start-review', 'add-task', 'open-recite', 'manage-pins', 'open-settings', 'open-onboarding', 'open-onboarding-current']);
for (const g of all) {
  for (const item of g.items) {
    const k = item.action ? item.action + '|' + (item.id || item.title) : (item.href || item.title);
    ok(!seen.has(k), `连接重复：${k}`);
    seen.add(k);
    if (item.action === 'open-tool') ok(toolIds.has(item.id), `工具连接指向不存在的工具：${item.id}`);
    else if (item.action) ok(allowedActions.has(item.action), `连接动作未登记：${item.action}`);
    if (item.href && item.href.startsWith('#')) {
      const target = WB.router.resolve(item.href);
      ok(target.view !== 'missing', `连接路由无效：${item.href}`);
    }
    if (item.href && !item.href.startsWith('#') && !/^https?:/.test(item.href)) {
      const filePart = item.href.split(/[?#]/)[0];
      ok(fs.existsSync(path.join(APP, filePart)), `连接目标不存在：${item.href}`);
    }
  }
}

const labs = ctx.window.WB_LABS;
const sectionCount = Object.keys(labs.bySection || {}).length;
const boundCount = Object.values(labs.bySection || {}).reduce((n, list) => n + list.length, 0);
ok(sectionCount === 29, `data/labs.js 节绑定应覆盖 29 节，实际 ${sectionCount}`);
ok(boundCount === 46, `data/labs.js 节绑定条数应为 46，实际 ${boundCount}`);
const labIds = new Set(labs.labs.map((l) => l.id));
for (const list of Object.values(labs.bySection || {})) for (const id of list) ok(labIds.has(id), `节绑定指向不存在的实验卡：${id}`);
const catalog = labs.catalog || [];
ok(catalog.length === (labs.meta && labs.meta.experiments), `全量实验索引应派生自实验清单，实际 ${catalog.length}`);
for (const item of catalog) {
  const filePart = String(item.href || '').split(/[?#]/)[0];
  ok(!!filePart && fs.existsSync(path.join(APP, filePart)), `实验速查目标不存在：${item.href}`);
}
const modes = (labs.meta && labs.meta.examModes) || {};
ok(modes.total === (modes.phy || 0) + (modes.chem || 0) + (modes.bio || 0) && modes.total > 0, '教材实验模式计数未由清单派生');

const funcSrc = read(path.join(APP, 'src', 'func-catalog.js'));
ok(/WB\.connect\.open/.test(funcSrc), 'func-catalog.js 未委托给 WB.connect');
ok(!/fn-grid|collect\s*\(/.test(funcSrc), 'func-catalog.js 仍保留重复的静态功能目录');

const html = read(path.join(APP, 'index.html'));
ok(/id="connectBtn"/.test(html), 'index.html 缺少全局连接按钮');
ok(/src="src\/connect\.js\?v=/.test(html), 'index.html 未加载 connect.js');
ok(/aria-keyshortcuts="Alt\+L"/.test(html), 'index.html 连接按钮缺少 Alt+L 快捷键声明');
const dev = read(path.join(APP, 'src', 'device-input.js'));
ok(/Alt', 'L'/.test(dev), '快捷键说明未登记 Alt+L');


// 本体表 + 接口契约校验（低冲突队列 Q1 并入；契约与校验器随本补丁一并复制到 contracts/ 与 scripts/）
{
  const vo = path.join(APP, 'scripts', 'validate-ontology.mjs');
  const om = path.join(APP, 'contracts', 'ontology-map.json');
  const hi = path.join(APP, 'contracts', 'human-engineering-interface.json');
  if (!fs.existsSync(vo) || !fs.existsSync(om) || !fs.existsSync(hi)) {
    ok(false, '缺少本体表/接口契约或校验器（scripts/validate-ontology.mjs、contracts/ontology-map.json、contracts/human-engineering-interface.json）');
  } else {
    const r = spawnSync(process.execPath, [vo, om, hi], { encoding: 'utf8' });
    let last = String(r.stdout || '').trim().split('\n').pop() || '';
    if (last.length > 120) last = last.slice(0, 120) + '…';
    ok(r.status === 0, '本体表/接口契约校验未通过（validate-ontology）：' + last);
  }
}

if (fail.length) {
  console.error('FAIL check-connect：');
  for (const f of fail) console.error(' - ' + f);
  process.exit(1);
}
console.log(`PASS check-connect：全局连接层、${sectionCount} 个节绑定、上下文连接与目标校验全部通过`);