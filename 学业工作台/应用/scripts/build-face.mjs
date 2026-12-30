import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKBENCH = path.resolve(APP, '..');
const SRC = path.join(WORKBENCH, 'content', 'face', 'engineering-face.json');
const LIB_SRC = path.join(WORKBENCH, 'content', 'face', 'engineering-library.json');
const OUT = path.join(APP, 'data', 'face.js');
const LIB_OUT = path.join(APP, 'data', 'engineering-library.js');

const fail = (msg) => {
  console.error('build-face：' + msg);
  process.exit(1);
};

if (!fs.existsSync(SRC)) fail('缺少源文件 content/face/engineering-face.json');
const doc = JSON.parse(fs.readFileSync(SRC, 'utf8'));

const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const need = (obj, key, where) => {
  if (!nonEmpty(obj && obj[key])) fail(`${where}.${key} 不能为空`);
};

for (const key of ['purpose', 'contradiction', 'plan', 'method', 'context']) {
  if (!doc[key] || typeof doc[key] !== 'object') fail(`缺少 section：${key}`);
}
need(doc.purpose, 'root', 'purpose');
need(doc.purpose, 'core', 'purpose');
need(doc.contradiction, 'principal', 'contradiction');
need(doc.contradiction, 'primary', 'contradiction');
need(doc.contradiction, 'secondary', 'contradiction');
need(doc.plan, 'horizon', 'plan');
need(doc.plan, 'now', 'plan');
need(doc.method, 'teacher', 'method');
need(doc.context, 'what', 'context');
need(doc.context, 'gates', 'context');

const dims = Array.isArray(doc.method.dimensions) ? doc.method.dimensions : [];
if (!dims.length) fail('method.dimensions 不能为空');
const seen = new Set();
for (const d of dims) {
  for (const k of ['id', 'name', 'metric', 'how']) need(d, k, 'method.dimensions[]');
  if (seen.has(d.id)) fail(`维度 id 重复：${d.id}`);
  seen.add(d.id);
}
for (const listKey of ['psychology', 'life']) {
  const list = doc.method[listKey];
  if (!Array.isArray(list) || !list.length) fail(`method.${listKey} 不能为空`);
}
for (const p of doc.method.psychology) {
  for (const k of ['name', 'mechanism', 'use']) need(p, k, 'method.psychology[]');
}
for (const item of (doc.plan.queue || [])) {
  for (const k of ['id', 'title']) need(item, k, 'plan.queue[]');
}
if (!Array.isArray(doc.sources) || !doc.sources.length) fail('sources 不能为空');

const payload = {
  schemaVersion: doc.schemaVersion,
  kind: doc.kind,
  updated: doc.updated,
  purpose: doc.purpose,
  contradiction: doc.contradiction,
  plan: doc.plan,
  method: doc.method,
  context: doc.context,
  sources: doc.sources
};

const text = 'window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["face"]={"schema":"workbench/face/v1","version":"1.0.0"};\n' + 'window.WB_FACE = ' + JSON.stringify(payload, null, 2) + ';\n';
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (old !== text) fs.writeFileSync(OUT, text, 'utf8');

if (!fs.existsSync(LIB_SRC)) fail('缺少源文件 content/face/engineering-library.json');
const libDoc = JSON.parse(fs.readFileSync(LIB_SRC, 'utf8'));
const arch = libDoc.architecture || {};
const zones = Array.isArray(arch.zones) ? arch.zones : [];
if (!arch.shell || !zones.length) fail('engineering-library.architecture 缺 shell/zones');
need(arch.protocol || {}, 'name', 'architecture.protocol');
if (!Array.isArray((arch.protocol || {}).rules) || !arch.protocol.rules.length) fail('architecture.protocol.rules 不能为空');
const whole = arch.system || {};
for (const k of ['name', 'definition', 'subject', 'essence', 'rootDefinition', 'structure', 'hierarchy', 'behavior', 'bottleneck', 'modelLimit']) need(whole, k, 'architecture.system');
for (const k of ['forWhom', 'outcome', 'enough', 'nonGoal']) need(whole.purpose || {}, k, 'architecture.system.purpose');
const wb = whole.boundary || {};
if (!Array.isArray(wb.inside) || !wb.inside.length || !Array.isArray(wb.outside) || !wb.outside.length) fail('architecture.system.boundary.inside/outside 不能为空');
for (const k of ['provides', 'receives', 'constraints']) need(wb.environment || {}, k, 'architecture.system.boundary.environment');
const wEls = Array.isArray(whole.elements) ? whole.elements : [];
if (wEls.length < 3) fail('architecture.system.elements 至少 3 个一级要素');
const wIds = new Set();
for (const e of wEls) {
  for (const k of ['id', 'name', 'class', 'contribution']) need(e, k, 'architecture.system.elements[]');
  if (wIds.has(e.id)) fail(`architecture.system.elements id 重复：${e.id}`);
  wIds.add(e.id);
}
const wRels = Array.isArray(whole.relations) ? whole.relations : [];
if (!wRels.length) fail('architecture.system.relations 不能为空');
for (const r of wRels) {
  for (const k of ['from', 'to', 'type', 'carries', 'effect']) need(r, k, 'architecture.system.relations[]');
  if (!wIds.has(r.from) || !wIds.has(r.to)) fail(`architecture.system.relations 端点不存在：${r.from}->${r.to}`);
}
const flows = Array.isArray(whole.flows) ? whole.flows : [];
if (flows.length < 3) fail('architecture.system.flows 至少 3 类');
for (const f of flows) for (const k of ['id', 'name', 'carrier', 'note']) need(f, k, 'architecture.system.flows[]');
const wLoops = Array.isArray(whole.loops) ? whole.loops : [];
if (wLoops.length < 3) fail('architecture.system.loops 至少 3 层');
for (const lp of wLoops) for (const k of ['id', 'name', 'cadence', 'owner', 'feedback', 'delay']) need(lp, k, 'architecture.system.loops[]');
for (const k of ['hard', 'soft']) if (!Array.isArray((whole.constraints || {})[k]) || !whole.constraints[k].length) fail(`architecture.system.constraints.${k} 不能为空`);
for (const k of ['verification', 'validation']) need(whole.verification || {}, k, 'architecture.system.verification');
const emers = Array.isArray(whole.emergence) ? whole.emergence : [];
if (!emers.length) fail('architecture.system.emergence 不能为空');
for (const e of emers) for (const k of ['name', 'why', 'test']) need(e, k, 'architecture.system.emergence[]');
const trades = Array.isArray(whole.tradeoffs) ? whole.tradeoffs : [];
if (!trades.length) fail('architecture.system.tradeoffs 不能为空');
for (const t of trades) for (const k of ['between', 'choice', 'costBearer', 'judge']) need(t, k, 'architecture.system.tradeoffs[]');
const resils = Array.isArray(whole.resilience) ? whole.resilience : [];
if (resils.length < 4) fail('architecture.system.resilience 四项潜力不能为空');
for (const r of resils) for (const k of ['potential', 'carrier', 'check']) need(r, k, 'architecture.system.resilience[]');
const cMap = Array.isArray(whole.conceptMap) ? whole.conceptMap : [];
if (!cMap.length) fail('architecture.system.conceptMap 不能为空');
for (const c of cMap) for (const k of ['id', 'concept', 'landing']) need(c, k, 'architecture.system.conceptMap[]');
const integ = arch.integration || {};
for (const k of ['statement', 'wholeType', 'rootPrinciple', 'summary']) need(integ, k, 'architecture.integration');
const layersI = Array.isArray(integ.layers) ? integ.layers : [];
if (layersI.length < 4) fail('architecture.integration.layers 至少 4 层');
for (const l of layersI) for (const k of ['id', 'name', 'owner', 'what', 'carrier']) need(l, k, 'architecture.integration.layers[]');
const dimsI = Array.isArray(integ.dimensions) ? integ.dimensions : [];
if (dimsI.length < 6) fail('architecture.integration.dimensions 至少 6 个集成维度');
const dimIds = new Set();
for (const d of dimsI) {
  for (const k of ['id', 'name', 'what', 'carrier', 'mechanism', 'failure', 'check']) need(d, k, 'architecture.integration.dimensions[]');
  if (dimIds.has(d.id)) fail(`integration.dimensions id 重复：${d.id}`);
  dimIds.add(d.id);
}
const triDoc = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'tri-bridge.json'), 'utf8'));
const triIds = new Set((triDoc.bridges || []).map((b) => b.id));
const bridgesI = Array.isArray(integ.bridges) ? integ.bridges : [];
if (!bridgesI.length) fail('architecture.integration.bridges 不能为空');
const seenB = new Set();
for (const b of bridgesI) {
  for (const k of ['id', 'pair', 'name', 'carrier', 'contract', 'gate', 'failure']) need(b, k, 'architecture.integration.bridges[]');
  const bIds = Array.isArray(b.ids) && b.ids.length ? b.ids : [b.id];
  for (const bid of bIds) {
    if (!triIds.has(bid)) fail(`integration.bridges 引用了 tri-bridge.json 中不存在的桥：${bid}`);
    if (seenB.has(bid)) fail(`integration.bridges id 重复：${bid}`);
    seenB.add(bid);
  }
}
for (const id of triIds) if (!seenB.has(id)) fail(`integration.bridges 未覆盖 tri-bridge.json 的桥：${id}`);
const e2e = Array.isArray(integ.endToEndLoops) ? integ.endToEndLoops : [];
if (e2e.length < 3) fail('architecture.integration.endToEndLoops 至少 3 条');
for (const lp of e2e) {
  for (const k of ['id', 'name', 'trigger', 'output', 'invariant', 'fail']) need(lp, k, 'architecture.integration.endToEndLoops[]');
  if (!Array.isArray(lp.steps) || lp.steps.length < 3) fail(`integration.endToEndLoops[${lp.id}].steps 至少 3 步`);
  const joined = lp.steps.join(' ');
  for (const zoneName of ['解行相应', '巧传成范', '法依程式']) if (!joined.includes(zoneName)) fail(`integration.endToEndLoops[${lp.id}] 未跨到 ${zoneName}`);
}
const traces = Array.isArray(integ.traces) ? integ.traces : [];
if (!traces.length) fail('architecture.integration.traces 不能为空');
for (const t of traces) {
  for (const k of ['id', 'title', 'oneLine']) need(t, k, 'architecture.integration.traces[]');
  if (!Array.isArray(t.steps) || t.steps.length < 3) fail(`integration.traces[${t.id}].steps 至少 3 步`);
}
const idsMap = Array.isArray(integ.identifiers) ? integ.identifiers : [];
if (idsMap.length < 4) fail('architecture.integration.identifiers 至少 4 类共享身份');
for (const x of idsMap) for (const k of ['id', 'name', 'source', 'usedBy', 'rule']) need(x, k, 'architecture.integration.identifiers[]');
const anti = Array.isArray(integ.antiPatterns) ? integ.antiPatterns : [];
if (anti.length < 3) fail('architecture.integration.antiPatterns 至少 3 条');
for (const a of anti) for (const k of ['name', 'sign', 'absence', 'repair']) need(a, k, 'architecture.integration.antiPatterns[]');
const ichecks = Array.isArray(integ.checks) ? integ.checks : [];
if (ichecks.length < 4) fail('architecture.integration.checks 至少 4 条');
for (const c of ichecks) for (const k of ['id', 'name', 'how', 'gate']) need(c, k, 'architecture.integration.checks[]');
let layerCount = 0;
let moduleCount = 0;
let elementCount = 0;
let relationCount = 0;
let loopCount = 0;
for (const z of zones) {
  if (!nonEmpty(z.id) || !nonEmpty(z.name)) fail('architecture.zones[] 缺 id/name');
  need(z, 'mission', `architecture.zones[${z.id}]`);
  const sys = z.system || {};
  for (const k of ['kind', 'what', 'essence', 'function', 'metaphor', 'input', 'output']) need(sys, k, `architecture.zones[${z.id}].system`);
  const zb = sys.boundary || {};
  for (const k of ['inside', 'outside']) need(zb, k, `architecture.zones[${z.id}].system.boundary`);
  for (const k of ['provides', 'receives', 'constraints']) need(zb.environment || {}, k, `architecture.zones[${z.id}].system.boundary.environment`);
  const comps = Array.isArray(sys.elements) ? sys.elements : [];
  if (!comps.length) fail(`architecture.zones[${z.id}].system.elements 不能为空`);
  const seenC = new Set();
  for (const c of comps) {
    for (const k of ['id', 'name', 'class', 'role']) need(c, k, `architecture.zones[${z.id}].system.elements[]`);
    for (const listKey of ['reads', 'writes', 'calls']) {
      if (!Array.isArray(c[listKey])) fail(`architecture.zones[${z.id}].system.elements[${c.id}].${listKey} 必须是数组`);
    }
    if (seenC.has(c.id)) fail(`system 要素 id 重复：${z.id}.${c.id}`);
    seenC.add(c.id);
    elementCount += 1;
  }
  const rels = Array.isArray(sys.relations) ? sys.relations : [];
  if (rels.length < 4) fail(`architecture.zones[${z.id}].system.relations 至少 4 条`);
  for (const r of rels) {
    for (const k of ['from', 'to', 'type', 'carries', 'effect']) need(r, k, `architecture.zones[${z.id}].system.relations[]`);
    if (!seenC.has(r.from) || !seenC.has(r.to)) fail(`system 关系端点不存在：${z.id} ${r.from}->${r.to}`);
    relationCount += 1;
  }
  const stores = Array.isArray(sys.stores) ? sys.stores : [];
  if (!stores.length) fail(`architecture.zones[${z.id}].system.stores 不能为空`);
  for (const s of stores) for (const k of ['name', 'mode', 'owner', 'note']) need(s, k, `architecture.zones[${z.id}].system.stores[]`);
  const loops = Array.isArray(sys.loops) ? sys.loops : [];
  if (!loops.length) fail(`architecture.zones[${z.id}].system.loops 不能为空`);
  const seenL = new Set();
  for (const lp of loops) {
    for (const k of ['id', 'name', 'trigger', 'result', 'fail', 'type', 'sensor', 'reference', 'effector', 'delay']) need(lp, k, `architecture.zones[${z.id}].system.loops[]`);
    if (!Array.isArray(lp.path) || lp.path.length < 2) fail(`architecture.zones[${z.id}].system.loops[${lp.id}].path 至少两步`);
    if (seenL.has(lp.id)) fail(`system 回路 id 重复：${z.id}.${lp.id}`);
    seenL.add(lp.id);
    loopCount += 1;
  }
  if (!Array.isArray(sys.emergence) || sys.emergence.length < 2) fail(`architecture.zones[${z.id}].system.emergence 至少 2 条`);
  for (const e of sys.emergence) if (!nonEmpty(e)) fail(`architecture.zones[${z.id}].system.emergence[] 不能为空`);
  if (!Array.isArray(sys.tradeoffs) || sys.tradeoffs.length < 2) fail(`architecture.zones[${z.id}].system.tradeoffs 至少 2 条`);
  for (const t of sys.tradeoffs) if (!nonEmpty(t)) fail(`architecture.zones[${z.id}].system.tradeoffs[] 不能为空`);
  const sc = sys.scenario || {};
  for (const k of ['title', 'fail']) need(sc, k, `architecture.zones[${z.id}].system.scenario`);
  if (!Array.isArray(sc.steps) || !sc.steps.length) fail(`architecture.zones[${z.id}].system.scenario.steps 不能为空`);
  for (const st of sc.steps) if (!nonEmpty(st)) fail(`architecture.zones[${z.id}].system.scenario.steps[] 不能为空`);
  if (!Array.isArray(sys.invariants) || !sys.invariants.length) fail(`architecture.zones[${z.id}].system.invariants 不能为空`);
  const layers = Array.isArray(z.layers) ? z.layers : [];
  if (!layers.length) fail(`architecture.zones[${z.id}].layers 不能为空`);
  for (const l of layers) {
    for (const k of ['id', 'name', 'role', 'owns', 'handoff']) need(l, k, `architecture.zones[${z.id}].layers[]`);
    for (const listKey of ['inputs', 'outputs', 'modules', 'gate']) {
      if (!Array.isArray(l[listKey]) || !l[listKey].length) fail(`architecture.zones[${z.id}].layers[${l.id}].${listKey} 不能为空`);
    }
    for (const m of l.modules) {
      for (const k of ['name', 'path', 'duty']) need(m, k, `architecture.zones[${z.id}].layers[${l.id}].modules[]`);
      moduleCount += 1;
    }
    layerCount += 1;
  }
  const flow = Array.isArray(z.flow) ? z.flow : [];
  if (!flow.length) fail(`architecture.zones[${z.id}].flow 不能为空`);
  for (const f of flow) for (const k of ['step', 'detail']) need(f, k, `architecture.zones[${z.id}].flow[]`);
  if (!Array.isArray(z.rules) || !z.rules.length) fail(`architecture.zones[${z.id}].rules 不能为空`);
}
const principles = Array.isArray(libDoc.principles) ? libDoc.principles : [];
if (!principles.length) fail('engineering-library.principles 不能为空');
const seenP = new Set();
for (const p of principles) {
  for (const k of ['id', 'domain', 'title', 'source', 'rule', 'apply', 'gate']) need(p, k, 'principles[]');
  if (seenP.has(p.id)) fail(`原则 id 重复：${p.id}`);
  seenP.add(p.id);
}
const fivePrinciples = Array.isArray(libDoc.fivePrinciples) ? libDoc.fivePrinciples : [];
if (fivePrinciples.length !== 5) fail(`engineering-library.fivePrinciples 必须正好 5 条，当前 ${fivePrinciples.length}`);
const FIVE_NAMES = ['实用性', '体系化', '模块化', '一体化', '工程化'];
fivePrinciples.forEach((p, i) => {
  for (const k of ['no', 'name', 'en', 'goal', 'what', 'how', 'fail', 'gate']) need(p, k, 'fivePrinciples[]');
  if (p.name !== FIVE_NAMES[i]) fail(`fivePrinciples[${i}] 名称应为 ${FIVE_NAMES[i]}，当前 ${p.name}`);
});
const libText = 'window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["engineering-library"]={"schema":"workbench/engineering-library/v1","version":"1.0.0"};\n' + 'window.WB_ENGINEERING_LIBRARY = ' + JSON.stringify(libDoc, null, 2) + ';\n';
const oldLib = fs.existsSync(LIB_OUT) ? fs.readFileSync(LIB_OUT, 'utf8') : '';
if (oldLib !== libText) fs.writeFileSync(LIB_OUT, libText, 'utf8');
console.log(`build-face：${dims.length} 个维度、${(doc.plan.queue || []).length} 项队列 → data/face.js；${zones.length} 区 / ${layerCount} 层 / ${moduleCount} 模块 / ${elementCount} 要素 / ${relationCount} 关系 / ${loopCount} 回路、${principles.length} 条方法原则 + ${fivePrinciples.length} 条产品原则 → data/engineering-library.js`);