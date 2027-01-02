'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const benchDir = path.resolve(__dirname, '../../../../../应用/zones/lab/bench');
const outFile = path.join(benchDir, 'bench-demo-plans.js');

global.window = global;
global.FullLab3DCore = require(path.join(benchDir, '..', '3d', 'fulllab-3d-core.js'));
global.FullLab3DVessels = require(path.join(benchDir, '..', '3d', 'fulllab-3d-vessels.js'));
function load(rel) { vm.runInThisContext(fs.readFileSync(path.join(benchDir, rel), 'utf8'), { filename: rel }); }
load('bench-models.js');
load('bench-readout.js');
load('bench-geom.js');
load('../full-lab-data.js');
load('../full-lab-fp-data.js');
try { load('../full-lab-physics.js'); } catch (e) {}
for (const f of fs.readdirSync(path.join(benchDir, 'models')).filter(x => x.endsWith('.js')).sort()) load('models/' + f);
const recipeFiles = fs.readdirSync(path.join(benchDir, 'recipes')).filter(x => x.endsWith('.js') && x !== 'recipe-kit.js').sort();
load('recipes/recipe-kit.js');
for (const f of recipeFiles) load('recipes/' + f);
const K = global.LabBenchRecipes;

const testSrc = fs.readFileSync(path.join(benchDir, 'bench-test.cjs'), 'utf8');
const a = testSrc.indexOf('const solvers = {');
const b = testSrc.indexOf('const solveFails = [];', a);
if (a < 0 || b < 0) throw new Error('solvers block not found');
const solverSrc = testSrc.slice(a, b);

const ctx = { trace: null, explicitNow: null, smallNow: 1000 };

function maybeExplicitWait(now) {
  if (now == null || !ctx.trace) return;
  if (ctx.explicitNow != null && now > ctx.explicitNow) {
    const d = now - ctx.explicitNow;
    if (d >= 250 && d <= 3000) ctx.trace.push({ k: 'wait', ms: Math.round(d) });
  }
  ctx.explicitNow = now;
}
function okAct(r) { return r && r.tone !== 'warn' && r.tone !== 'bad' && r.handled !== false; }
function okDrop(r) { return r && r.handled !== false && r.tone !== 'warn' && r.tone !== 'bad'; }

const A = (def, S, uid, id, now) => {
  const r = def.act(S, K.obj(S, uid), id, now == null ? 1000 : now);
  if (ctx.trace && okAct(r)) {
    if (now != null && now < 1e11) ctx.smallNow = now;
    maybeExplicitWait(now);
    ctx.trace.push({ k: 'act', uid, id });
  }
  return r;
};
const D = (def, S, srcUid, dstUid) => {
  const r = def.drop(S, K.obj(S, srcUid), K.obj(S, dstUid));
  if (ctx.trace && okDrop(r)) ctx.trace.push({ k: 'drop', src: srcUid, dst: dstUid });
  return r;
};
const rec = (def, S) => {
  const r = def.result(S);
  if (!r) throw new Error('result null before record');
  S.recorded = true;
  if (ctx.trace) ctx.trace.push({ k: 'record' });
  return r;
};
const O = (S, uid) => K.obj(S, uid);
const solvers = new Function('A', 'D', 'rec', 'O', 'K', solverSrc + '\nreturn solvers;')(A, D, rec, O, K);

function newState(def) {
  const S = { objs: [], flags: {}, recorded: false, seq: 0, api: { memory: {} } };
  def.setup(S);
  return S;
}

const plans = {};
const fails = [];
for (const def of K.list) {
  const fn = solvers[def.id];
  if (!fn) { fails.push(def.id + ': no solver'); continue; }
  const S = newState(def);
  ctx.trace = []; ctx.explicitNow = null; ctx.smallNow = 1000;
  const origTick = def.tick;
  let tickWrapped = false;
  if (typeof origTick === 'function') {
    def.tick = function (st, now) {
      const r = origTick.call(def, st, now);
      if (ctx.trace) {
        let raw = 0;
        if (now >= 1e11) raw = now - Date.now() + 150;
        else { raw = now - ctx.smallNow + 150; ctx.smallNow = now; }
        if (raw > 300) {
          const ms = Math.round(Math.max(300, Math.min(9500, raw)));
          const last = ctx.trace[ctx.trace.length - 1];
          if (last && last.k === 'wait') last.ms = Math.max(last.ms, ms);
          else ctx.trace.push({ k: 'wait', ms });
        }
      }
      return r;
    };
    tickWrapped = true;
  }
  try {
    fn(def, S);
    const allDone = def.steps.every(st => st.done(S));
    if (!allDone) throw new Error('steps not done');
    const tr = ctx.trace;
    const clean = [];
    for (const t of tr) {
      if (t.k === 'wait') {
        const prev = clean[clean.length - 1];
        if (!prev) continue;
        const ms = Math.max(300, Math.min(9500, t.ms));
        if (prev.k === 'wait') { prev.ms = Math.max(prev.ms, ms); continue; }
        clean.push({ k: 'wait', ms });
      } else clean.push(t);
    }
    if (clean.length && clean[clean.length - 1].k === 'wait') clean.pop();
    plans[def.id] = clean;
  } catch (e) {
    fails.push(def.id + ': ' + e.message);
  } finally {
    if (tickWrapped) def.tick = origTick;
    ctx.trace = null;
  }
}
const ordered = {};
for (const id of K.ids()) if (plans[id]) ordered[id] = plans[id];
const js = 'window.LabBenchDemoPlans = ' + JSON.stringify(ordered) + ';\n';
fs.writeFileSync(outFile, js, 'utf8');
const lens = Object.keys(ordered).map(k => [k, ordered[k].length]);
console.log(JSON.stringify({ out: outFile, plans: Object.keys(ordered).length, total: K.list.length, fails, min: Math.min(...lens.map(x => x[1])), max: Math.max(...lens.map(x => x[1])), empty: lens.filter(x => x[1] < 2).map(x => x[0]), sample: ordered[K.ids()[0]] }, null, 2));
