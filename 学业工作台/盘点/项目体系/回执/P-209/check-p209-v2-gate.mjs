import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const workbench = path.resolve(dir, '..', '..', '..', '..');
const app = path.join(workbench, '应用');
const draft = JSON.parse(fs.readFileSync(path.join(dir, 'exam-modules-contract.v2-gate.draft.json'), 'utf8'));
const live = JSON.parse(fs.readFileSync(path.join(app, 'contracts', 'module-contract.json'), 'utf8'));
const errors = [];
const ok = (cond, label, detail = '') => { if (!cond) errors.push(detail || label); };

const REQUIRE = ['source', 'style', 'data', 'acceptance', 'owner', 'layer', 'slot', 'entry', 'failState', 'retire', 'version'];
const owners = Object.keys(live.owners);
const layers = Object.keys(live.layers);
ok(draft.targetContract === 'workbench/module-contract/v2', 'targetContract 应为 v2');
ok(Array.isArray(draft.modules) && draft.modules.length === 12, '应 12 模块');
const ids = draft.modules.map((m) => m.id);
ok(new Set(ids).size === ids.length, 'id 重复');
ok(new Set(draft.modules.map((m) => m.protoId)).size === 12, 'protoId 重复');
const views = draft.modules.filter((m) => m.kind === 'view');
const features = draft.modules.filter((m) => m.kind === 'feature');
ok(views.length === 1 && features.length === 11, 'kind 分布应为 1 view + 11 feature');
ok(views[0]?.id === 'view.exam' && views[0]?.protoId === 'exam.shell', 'view.exam 映射');
for (const m of draft.modules) {
  for (const f of REQUIRE) {
    ok(m[f] !== undefined && m[f] !== '' && !(Array.isArray(m[f]) && m[f].length === 0), `${m.id} 缺 ${f}`);
  }
  ok(owners.includes(m.owner), `${m.id} owner 非法 ${m.owner}`);
  ok(layers.includes(m.layer), `${m.id} layer 非法 ${m.layer}`);
  ok(m.source && m.source.startsWith('应用/src/exam/'), `${m.id} source 应在 应用/src/exam/`);
  ok(m.examSlice === 'P0' || m.examSlice === 'P1', `${m.id} examSlice 非法 ${m.examSlice}`);
  ok(m.slice === undefined, `${m.id} 仍残留旧 slice 字段`);
  if (m.kind === 'view') ok(m.id.startsWith('view.'), 'view id 前缀');
  if (m.kind === 'feature') ok(m.id.startsWith('feature.'), 'feature id 前缀');
}
const v = views[0] || {};
ok(v.title === '应试' && v.route === '#exam' && v.styleSlot === 'K1' && v.entry && v.staticRoute === false && v.order === 21, 'view.exam 元数据/顺序/staticRoute 不符');
const liveViews = live.modules.filter((m) => m.kind === 'view');
const liveStatic = liveViews.filter((m) => m.staticRoute);
const expectModules = live.modules.length + draft.modules.length;
const expectViews = liveViews.length + 1;
ok(draft.gateDelta.modules.after === expectModules && draft.gateDelta.modules.delta === 12, '模块总计数不对');
ok(draft.gateDelta.views.after === expectViews && draft.gateDelta.views.delta === 1, '视图计数不对');
ok(draft.gateDelta.staticViews.after === liveStatic.length && draft.gateDelta.staticViews.delta === 0, '静态视图计数不对');
ok(draft.gateDelta.kindsAfter.view === expectViews && draft.gateDelta.kindsAfter.feature === (live.modules.filter((m) => m.kind === 'feature').length + 11), 'kindsAfter 计数不对');
const existingSource = draft.modules.filter((m) => fs.existsSync(path.join(workbench, m.source)));
const missingSource = draft.modules.length - existingSource.length;
ok(draft.navRule.includes('#progress') && draft.navRule.includes('#/subject/<code>/exam'), 'navRule 入口口径应为 #progress + 学科页 exam tab');
ok(!draft.navRule.includes('解行相应子导航'), 'navRule 不应保留不存在的子导航应试');
ok(draft.sliceRename.from === 'slice' && draft.sliceRename.to === 'examSlice', 'slice 消歧记录');
console.log(`check-p209-v2-gate: ${errors.length ? 'FAIL' : 'PASS'}（模块=${draft.modules.length} view=${views.length} feature=${features.length}；预计总模块=${expectModules} 视图=${expectViews} 静态视图=${liveStatic.length}；source 未落文件=${missingSource}，属 P-300 前置）`);
if (errors.length) {
  for (const e of errors) console.log('  FAIL ' + e);
  process.exit(1);
}