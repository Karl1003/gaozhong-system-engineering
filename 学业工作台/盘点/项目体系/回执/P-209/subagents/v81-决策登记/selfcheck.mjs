// v81 决策登记自检：纯 Node、零依赖、只读仓库；用法 node selfcheck.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..', '..', '..', '..', '..', '..');
const jsonPath = path.join(__dirname, 'data', 'decision-registry-v1.json');

const errors = [];
const warn = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

const raw = fs.readFileSync(jsonPath, 'utf8');
let reg;
try { reg = JSON.parse(raw); } catch (e) { console.error('JSON_PARSE_FAIL', e.message); process.exit(2); }

ok(reg.schema === 'p209/decision-registry/v1', 'schema 不符: ' + reg.schema);
ok(reg.version === 'v1', 'version 不符');
ok(reg.generatedAt === '2027-01-02T00:00:00+08:00', 'generatedAt 非固定值: ' + reg.generatedAt);
ok(reg.round === '第81棒', 'round 不符: ' + reg.round);
ok(typeof reg.confirmedBy === 'string' && reg.confirmedBy.includes('第80棒'), 'confirmedBy 异常');
ok(Array.isArray(reg.decisions), 'decisions 非数组');

const required = [
  ['DR-01', '双形态过渡', '流程裁定'],
  ['DR-02', '化学样板先行', '流程裁定'],
  ['DR-03', '不批量升正式', '流程裁定'],
  ['DR-04', 'U-Time', '隔离练习假设'],
  ['DR-05', 'U-Fill', '隔离练习假设'],
  ['DR-06', 'U-Writing', '隔离练习假设'],
  ['DR-07', 'U-Multi', '隔离练习假设'],
  ['DR-08', 'U-Bio16', '隔离练习假设'],
  ['DR-09', 'YU-Q10', '排下一阶段'],
  ['DR-10', 'M17', '交并行窗'],
  ['DR-11', '听力', '不处理'],
  ['DR-12', '数学 120', '已裁依据登记'],
];
const validSubjects = new Set(['chem', 'bio', 'yuwen', 'wuli', 'shuxue', 'yingyu', 'all']);
const validLayers = new Set(['流程裁定', '隔离练习假设', '排下一阶段', '交并行窗', '不处理', '已裁依据登记']);

const byId = new Map(reg.decisions.map(d => [d.id, d]));
for (const [id, token, layer] of required) {
  const d = byId.get(id);
  ok(!!d, `缺 ${id}`);
  if (!d) continue;
  ok(d.topic && d.topic.includes(token), `${id} topic 缺 token「${token}」: ${d.topic}`);
  ok(d.layer === layer, `${id} layer=${d.layer} 期望 ${layer}`);
  ok(d.confirmed === true, `${id} confirmed 非 true`);
  ok(d.confirmedOn === '2027-01-02', `${id} confirmedOn 异常`);
  ok(Array.isArray(d.subjects) && d.subjects.length > 0 && d.subjects.every(s => validSubjects.has(s)), `${id} subjects 非法`);
  ok(typeof d.ruling === 'string' && d.ruling.trim().length >= 20, `${id} ruling 过短/空`);
  ok(Array.isArray(d.sourceRefs) && d.sourceRefs.length > 0, `${id} sourceRefs 空`);
  ok(typeof d.evidence === 'string' && d.evidence.trim().length > 0, `${id} evidence 空`);
  ok(Array.isArray(d.affects) && d.affects.length > 0, `${id} affects 空`);
  for (const r of d.sourceRefs || []) {
    ok(typeof r.path === 'string' && r.path.length > 0, `${id} 存在空 path`);
    ok('locator' in r && 'note' in r, `${id} sourceRef 缺 locator/note 键`);
    if (r.path) {
      const abs = path.join(repoRoot, r.path.replace(/\//g, path.sep));
      if (!fs.existsSync(abs)) errors.push(`${id} sourceRef 路径不存在: ${r.path}`);
    }
  }
}

// 追加项（DR-13 起）同字段校验
for (const d of reg.decisions) {
  if (/^DR-(0[1-9]|1[0-2])$/.test(d.id)) continue;
  ok(/^DR-\d{2,}$/.test(d.id), `非法 id: ${d.id}`);
  ok(validLayers.has(d.layer), `${d.id} 追加项 layer 非法: ${d.layer}`);
  ok(d.confirmed === true, `${d.id} confirmed 非 true`);
  ok(Array.isArray(d.sourceRefs) && d.sourceRefs.length > 0, `${d.id} sourceRefs 空`);
  ok(typeof d.evidence === 'string' && d.evidence.trim(), `${d.id} evidence 空`);
  for (const r of d.sourceRefs || []) {
    const abs = path.join(repoRoot, r.path.replace(/\//g, path.sep));
    if (!fs.existsSync(abs)) errors.push(`${d.id} 追加 sourceRef 路径不存在: ${r.path}`);
  }
}

// 强制 path 子串
const allRefs = reg.decisions.flatMap(d => d.sourceRefs.map(r => ({ id: d.id, p: r.path })));
const has = (id, sub) => allRefs.some(r => r.id === id && r.p.includes(sub));
ok(has('DR-12', '20261231-湖北高考六科考试时长官方核定.md'), 'DR-12 缺官方时长件 path');
ok(has('DR-09', 'v42-语文Q10口径对齐候选'), 'DR-09 缺 v42Q10 候选 path');
ok(has('DR-02', 'v44-化学2024正式化'), 'DR-02 缺 v44 化学正式化 path');

// totals 自洽
const confirmedCount = reg.decisions.filter(d => d.confirmed === true).length;
const layerCount = {};
for (const d of reg.decisions) layerCount[d.layer] = (layerCount[d.layer] || 0) + 1;
ok(reg.totals.decisions === reg.decisions.length, `totals.decisions=${reg.totals.decisions} != ${reg.decisions.length}`);
ok(reg.totals.confirmed === confirmedCount, `totals.confirmed=${reg.totals.confirmed} != ${confirmedCount}`);
const byLayerKeys = new Set([...Object.keys(reg.totals.byLayer), ...Object.keys(layerCount)]);
for (const k of byLayerKeys) {
  ok((reg.totals.byLayer[k] || 0) === (layerCount[k] || 0), `byLayer[${k}] 登记 ${reg.totals.byLayer[k]} != 实算 ${layerCount[k] || 0}`);
}
const layerSum = Object.values(reg.totals.byLayer).reduce((a, b) => a + b, 0);
ok(layerSum === reg.decisions.length, `byLayer 合计 ${layerSum} != decisions ${reg.decisions.length}`);

// 重复 id
const ids = reg.decisions.map(d => d.id);
ok(new Set(ids).size === ids.length, '存在重复 id');

const existCount = allRefs.filter(r => fs.existsSync(path.join(repoRoot, r.p.replace(/\//g, path.sep)))).length;

console.log('=== v81 decision-registry 自检 ===');
console.log('jsonPath      :', jsonPath);
console.log('repoRoot      :', repoRoot);
console.log('decisions     :', reg.decisions.length, '(confirmed', confirmedCount + ')');
console.log('byLayer 实算  :', JSON.stringify(layerCount));
console.log('byLayer 登记  :', JSON.stringify(reg.totals.byLayer));
console.log('sourceRefs    :', allRefs.length, '条；路径存在', existCount, '/', allRefs.length);
console.log('强制子串      : DR-12 官方时长件=' + has('DR-12', '20261231-湖北高考六科考试时长官方核定.md')
  + '；DR-09 v42Q10=' + has('DR-09', 'v42-语文Q10口径对齐候选')
  + '；DR-02 v44F=' + has('DR-02', 'v44-化学2024正式化'));
console.log('ids           :', ids.join(','));
if (warn.length) { console.log('--- WARN ---'); warn.forEach(w => console.log('W', w)); }
if (errors.length) {
  console.log('--- FAIL ' + errors.length + ' ---');
  errors.forEach(e => console.log('E', e));
  process.exit(1);
}
console.log('RESULT        : PASS');
