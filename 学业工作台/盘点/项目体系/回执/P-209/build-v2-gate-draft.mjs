import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const workbench = path.resolve(dir, '..', '..', '..', '..');
const app = path.join(workbench, '应用');
const draft = JSON.parse(fs.readFileSync(path.join(dir, 'exam-modules-contract.draft.json'), 'utf8'));
const live = JSON.parse(fs.readFileSync(path.join(app, 'contracts', 'module-contract.json'), 'utf8'));

const map = {
  'exam.shell': { v2Id: 'view.exam', kind: 'view' },
  'exam.hero': { v2Id: 'feature.exam.hero', kind: 'feature' },
  'exam.map': { v2Id: 'feature.exam.map', kind: 'feature' },
  'exam.paper': { v2Id: 'feature.exam.paper', kind: 'feature' },
  'exam.card': { v2Id: 'feature.exam.card', kind: 'feature' },
  'exam.diagnose': { v2Id: 'feature.exam.diagnose', kind: 'feature' },
  'exam.hero.countdown': { v2Id: 'feature.exam.hero.countdown', kind: 'feature' },
  'exam.hero.next': { v2Id: 'feature.exam.hero.next', kind: 'feature' },
  'exam.map.subject': { v2Id: 'feature.exam.map.subject', kind: 'feature' },
  'exam.map.tree': { v2Id: 'feature.exam.map.tree', kind: 'feature' },
  'exam.card.nine': { v2Id: 'feature.exam.card.nine', kind: 'feature' },
  'exam.entry': { v2Id: 'feature.exam.entry', kind: 'feature' },
};

const modules = draft.modules.map((m) => {
  const m2 = map[m.id];
  if (!m2) throw new Error(`未映射模块 ${m.id}`);
  const out = {};
  for (const k of ['id','kind','name','role','source','style','data','acceptance','owner','layer','slot','entry','failState','retire','version']) {
    if (k === 'id') out.id = m2.v2Id;
    else if (k === 'kind') out.kind = m2.kind;
    else out[k] = m[k];
  }
  out.source = `应用/src/exam/${m.id}.js`;
  if (m.id === 'exam.shell') {
    out.order = 21;
    out.staticRoute = false;
    out.title = '应试';
    out.styleSlot = 'K1';
    out.route = '#exam';
  }
  out.protoId = m.id;
  out.examSlice = m.slice;
  out.intakeStatus = 'planned';
  return out;
});

const beforeKinds = {};
for (const m of live.modules) beforeKinds[m.kind] = (beforeKinds[m.kind] || 0) + 1;
const afterKinds = { ...beforeKinds };
for (const m of modules) afterKinds[m.kind] = (afterKinds[m.kind] || 0) + 1;
const beforeViews = live.modules.filter((m) => m.kind === 'view');
const beforeStatic = beforeViews.filter((v) => v.staticRoute);
const out = {
  schema: 'shouzhong/exam-modules/v2-gate-draft',
  projectId: 'P-209',
  date: '2026-12-29',
  targetContract: 'workbench/module-contract/v2',
  mergePolicy: '仅草案，不改 应用/contracts/module-contract.json；合入归 P-300/主线',
  note: '按 v2 架构闸门重排：exam.shell→view.exam（view，order 21，staticRoute=false）；其余 11 块→feature.exam.*（feature）；原 slice 改名 examSlice 以避 stage-pack slice 同名；source 计划落 应用/src/exam/<protoId>.js，需 P-300 落文件后 check-architecture 才能真过。',
  entry: '#exam（拟挂：学情·状态·备考模式面板 #progress；学科页考试 tab #/subject/<code>/exam）',
  navRule: '不新增一级导航：入口挂 学情·状态·备考模式面板（#progress，默认折叠）与 学科页「考试」tab（#/subject/<code>/exam，subtab.exam）；原型 #exam 仅为待注册视图锚点',
  sliceRename: { from: 'slice', to: 'examSlice', reason: '避免与 stage-pack v0/v1 的 slice 字段同名冲突' },
  gateDelta: {
    modules: { before: live.modules.length, after: live.modules.length + modules.length, delta: modules.length },
    views: { before: beforeViews.length, after: beforeViews.length + 1, delta: 1 },
    staticViews: { before: beforeStatic.length, after: beforeStatic.length, delta: 0 },
    kindsBefore: beforeKinds,
    kindsAfter: afterKinds,
    hardcodedCountsInCheckArchitecture: { modules: 56, views: 20, staticViews: 15, mustUpdateIn: 'P-300/主线（本草案不改脚本）' },
  },
  preconditionsForP300: [
    '在 应用/contracts/module-contract.json 追加 12 模块并保留 v2 必填字段',
    '在 应用/src/exam/ 落 12 个源文件并新增 应用/styles/exam.css（或改用现有样式文件）',
    '将 check-architecture.mjs 硬计数 56→68、20→21、15→15（staticViews 不变）同步更新并重生成 data/architecture.js、data/module-contract.js',
    '裁定与现役 exam-mode.js / final-exam.js / subtab.exam / review-engine.js 归并；#exam 注册与非静态路由消费归 P-300',
  ],
  modules,
};
fs.writeFileSync(path.join(dir, 'exam-modules-contract.v2-gate.draft.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`已生成 v2 闸门草案：模块 ${modules.length}（view 1 + feature 11），预计总模块 ${out.gateDelta.modules.after}，视图 ${out.gateDelta.views.after}，静态视图 ${out.gateDelta.staticViews.after}`);