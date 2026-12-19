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

const text = 'window.WB_FACE = ' + JSON.stringify(payload, null, 2) + ';\n';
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
let layerCount = 0;
let moduleCount = 0;
let componentCount = 0;
let loopCount = 0;
for (const z of zones) {
  if (!nonEmpty(z.id) || !nonEmpty(z.name)) fail('architecture.zones[] 缺 id/name');
  need(z, 'mission', `architecture.zones[${z.id}]`);
  const sys = z.system || {};
  for (const k of ['kind', 'metaphor', 'input', 'output']) need(sys, k, `architecture.zones[${z.id}].system`);
  const comps = Array.isArray(sys.components) ? sys.components : [];
  if (!comps.length) fail(`architecture.zones[${z.id}].system.components 不能为空`);
  const seenC = new Set();
  for (const c of comps) {
    for (const k of ['id', 'name', 'type', 'role']) need(c, k, `architecture.zones[${z.id}].system.components[]`);
    for (const listKey of ['reads', 'writes', 'calls']) {
      if (!Array.isArray(c[listKey])) fail(`architecture.zones[${z.id}].system.components[${c.id}].${listKey} 必须是数组`);
    }
    if (seenC.has(c.id)) fail(`system 组件 id 重复：${z.id}.${c.id}`);
    seenC.add(c.id);
    componentCount += 1;
  }
  const stores = Array.isArray(sys.stores) ? sys.stores : [];
  if (!stores.length) fail(`architecture.zones[${z.id}].system.stores 不能为空`);
  for (const s of stores) for (const k of ['name', 'mode', 'owner', 'note']) need(s, k, `architecture.zones[${z.id}].system.stores[]`);
  const loops = Array.isArray(sys.loops) ? sys.loops : [];
  if (!loops.length) fail(`architecture.zones[${z.id}].system.loops 不能为空`);
  const seenL = new Set();
  for (const lp of loops) {
    for (const k of ['id', 'name', 'trigger', 'result', 'fail']) need(lp, k, `architecture.zones[${z.id}].system.loops[]`);
    if (!Array.isArray(lp.path) || lp.path.length < 2) fail(`architecture.zones[${z.id}].system.loops[${lp.id}].path 至少两步`);
    if (seenL.has(lp.id)) fail(`system 回路 id 重复：${z.id}.${lp.id}`);
    seenL.add(lp.id);
    loopCount += 1;
  }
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
const libText = 'window.WB_ENGINEERING_LIBRARY = ' + JSON.stringify(libDoc, null, 2) + ';\n';
const oldLib = fs.existsSync(LIB_OUT) ? fs.readFileSync(LIB_OUT, 'utf8') : '';
if (oldLib !== libText) fs.writeFileSync(LIB_OUT, libText, 'utf8');
console.log(`build-face：${dims.length} 个维度、${(doc.plan.queue || []).length} 项队列 → data/face.js；${zones.length} 区 / ${layerCount} 层 / ${moduleCount} 模块 / ${componentCount} 组件 / ${loopCount} 回路、${principles.length} 条原则 → data/engineering-library.js`);