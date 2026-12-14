/* check-subview-attribution.mjs — 本科视图归属机检
   判据：模型视图六科共用 data/subview/model.js，渲染前必须按学科切片（src/subview-filter.js）。
   本闸门直接跑过滤器：① 各科 own 条目 subject 必须等于本科目；
   ② 六科 own 之和 + 跨科数 = 模型总数（不许漏条目、不许串科）；
   ③ src/subview.js 必须真的调用 SVFilter（不只在文件里躺一份工具）。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const APP = process.cwd();
const NAMES = ['语文', '数学', '英语', '物理', '化学', '生物'];

const ctx = { window: {} };
vm.createContext(ctx);
const load = (p) => vm.runInContext(fs.readFileSync(path.join(APP, p), 'utf8'), ctx);
load('src/subview-filter.js');
load('data/subview/model.js');

const filter = ctx.window.SVFilter;
const data = (ctx.window.__SUBVIEW__ || {}).model;
const fails = [];

if (!filter) fails.push('src/subview-filter.js 未挂载 window.SVFilter');
if (!data) {
  console.log('check-subview-attribution：FAIL 未读到 data/subview/model.js');
  process.exit(1);
}

const items = (data.groups || []).reduce((all, g) => all.concat(g.items || []), []);
const known = NAMES.concat(['逻辑与思维']);
let ownTotal = 0;
const rows = [];
const seen = new Set();
for (const name of NAMES) {
  const r = filter.split(items, name, known);
  const bad = r.own.filter((x) => filter.subjectOf(x) !== name);
  if (bad.length) fails.push(`${name} 页混入他科条目 ${bad.length} 条：${bad.slice(0, 3).map((x) => x.title + '/' + filter.subjectOf(x)).join(' ')}`);
  r.own.forEach((x) => seen.add(x));
  ownTotal += r.own.length;
  rows.push([name, r.own.length]);
}
const trueCross = items.filter((x) => {
  const parts = filter.partsOf(x);
  return !(parts.length === 1 && known.indexOf(parts[0]) !== -1);
});
rows.push(['跨科', trueCross.length]);
if (ownTotal + trueCross.length !== items.length) {
  fails.push(`条目对不上：六科 own ${ownTotal} + 跨科 ${trueCross.length} = ${ownTotal + trueCross.length}，实有 ${items.length}`);
}
const single = items.filter((x) => {
  const parts = filter.partsOf(x);
  return parts.length === 1 && known.indexOf(parts[0]) !== -1;
});
if (single.length !== seen.size) fails.push(`单科条目 ${single.length} 条，只有 ${seen.size} 条进了本科目列表`);
const crossKeys = new Set(trueCross.map((x) => x.title));
const showCross = filter.split(items, NAMES[0], known).cross;
if (showCross.length !== crossKeys.size) fails.push(`跨科组展示 ${showCross.length} 条，应为 ${crossKeys.size}`);
const unknownSubjects = items.filter((x) => !filter.subjectOf(x)).length;
console.log(`模型条目：${items.length}；${rows.map((r) => r[0] + '=' + r[1]).join(' ')}；未标学科 ${unknownSubjects} 条（进跨科组）`);

const subviewSrc = fs.readFileSync(path.join(APP, 'src/subview.js'), 'utf8');
if (!/SVFilter\.scopeGroups/.test(subviewSrc)) fails.push('src/subview.js 未把 SVFilter.scopeGroups 接进渲染');

if (fails.length) {
  console.log(`check-subview-attribution：FAIL ${fails.length}\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('check-subview-attribution：PASS');