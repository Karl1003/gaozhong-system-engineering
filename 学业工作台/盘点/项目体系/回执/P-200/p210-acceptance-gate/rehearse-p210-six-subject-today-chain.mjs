import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const PATCH_PATH = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'subagents', 'P206回填源级方案-20261230', 'p210-today-five-subject-patch', 'p210-today-five-subject-patch.json');
const P208_DIR = path.join(PROJECT_SYSTEM, '回执', 'P-208');
const P201_DIR = path.join(PROJECT_SYSTEM, '回执', 'P-201');
const OUT_PATH = path.join(HERE, 'rehearse-p210-six-subject-today-chain.json');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

function hashTree(dir) {
  const entries = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else entries.push(path.relative(dir, p).split(path.sep).join('/') + ':' + shaFile(p));
    }
  };
  walk(dir);
  return sha(entries.join('\n'));
}
function copyDirRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDirRecursive(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}
function run(script, cwd) {
  const r = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  return { exit: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
}
const parseTokens = (p) => p.replace(/\[(\d+)\]/g, '.$1').split('.');
function getAt(obj, tokens) { return tokens.reduce((o, k) => (o == null ? undefined : o[/^\d+$/.test(k) ? Number(k) : k]), obj); }
function setAt(obj, tokens, value) {
  let cur = obj;
  for (let i = 0; i < tokens.length - 1; i++) {
    const k = /^\d+$/.test(tokens[i]) ? Number(tokens[i]) : tokens[i];
    if (cur[k] === undefined || cur[k] === null) cur[k] = /^\d+$/.test(tokens[i + 1]) ? [] : {};
    cur = cur[k];
  }
  const last = tokens[tokens.length - 1];
  cur[/^\d+$/.test(last) ? Number(last) : last] = value;
}

const failures = [];
const check = (ok, name, detail = '') => { if (!ok) failures.push(detail ? `${name}: ${detail}` : name); };
const patch = readJson(PATCH_PATH);
const before = {
  p208Tree: hashTree(P208_DIR),
  p201Tree: hashTree(P201_DIR),
  p208Target: shaFile(path.join(P208_DIR, 'stage-pack.example.v0.1.json')),
  p201Example: shaFile(path.join(P201_DIR, 'todayPlan.example.json')),
};
const baseline = {
  p208: run(path.join(P208_DIR, 'check-stage-pack-v01.mjs'), PROJECT_SYSTEM),
  p201: run(path.join(P201_DIR, 'check-today-plan.mjs'), PROJECT_SYSTEM),
};
check(baseline.p208.exit === 0, 'baseline P-208 check exit 0', baseline.p208.stdout);
check(baseline.p201.exit === 0, 'baseline P-201 check exit 0', baseline.p201.stdout);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-p210-six-today-'));
let tempCleaned = false;
let tempChecks = {};
let sixPlans = [];
try {
  const t208 = path.join(temp, 'P-208');
  copyDirRecursive(P208_DIR, t208);
  const stagePath = path.join(t208, 'stage-pack.example.v0.1.json');
  const stage = readJson(stagePath);
  for (const op of patch.p208Patch.operations) {
    const tokens = parseTokens(op.path);
    const cur = getAt(stage, tokens);
    if (op.op === 'replace') {
      check(JSON.stringify(cur) === JSON.stringify(op.oldValue), `P-208 op ${op.path} oldValue matches`, JSON.stringify(cur));
      setAt(stage, tokens, op.newValue);
    } else if (op.op === 'add') {
      check(cur === undefined, `P-208 op ${op.path} absent before add`, JSON.stringify(cur));
      setAt(stage, tokens, op.value);
    } else check(false, `unsupported op ${op.op}`);
  }
  fs.writeFileSync(stagePath, JSON.stringify(stage, null, 2) + '\n');
  check(JSON.stringify(Object.keys(stage.scope.sections).sort()) === JSON.stringify(['HX', 'SW', 'SX', 'WL', 'YW', 'YY']), 'patched scope sections six');
  check(JSON.stringify(stage.weekPlan[0].units) === JSON.stringify(['SX-4-4', 'WL-3-4', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2']), 'patched weekPlan six');
  const t208Check = run(path.join(t208, 'check-stage-pack-v01.mjs'), t208);
  tempChecks.p208 = t208Check;
  check(t208Check.exit === 0, 'temp patched P-208 official check exit 0', t208Check.stdout + ' ' + t208Check.stderr);

  const t201 = path.join(temp, 'P-201');
  copyDirRecursive(P201_DIR, t201);
  const source = { id: stage.id, version: stage.version };
  const plans = [];
  for (const tp of patch.todayPlans) {
    plans.push({ sectionId: tp.sectionId, projectId: tp.projectId || null, plan: tp.plan, origin: 'five-subject-patch' });
  }
  const sxPlan = {
    schema: 'workbench/today-plan/v0',
    date: '2026-12-30',
    capacityMin: 30,
    subjectName: '数学',
    sliceTitle: stage.slice.title,
    items: [
      { unitId: stage.slice.unitId, taskId: `${stage.slice.unitId}-read`, title: `读课本「${stage.slice.title}」+ 例题，梳理本节要点`, reasonCode: 'R3', minutes: 10, source: 'slice' },
      { unitId: stage.slice.unitId, taskId: `${stage.slice.unitId}-drill`, title: '遮答案重做例题 + 基础题 5—8 道', reasonCode: 'R3', minutes: 20, source: 'slice' }
    ],
    deferred: [],
    source
  };
  plans.push({ sectionId: stage.slice.unitId, projectId: 'P-212', plan: sxPlan, origin: 'rehearsal-generated-from-stage-slice' });
  for (const p of plans) {
    p.plan.source = { ...source };
    const f = path.join(t201, `todayPlan.${p.sectionId}.example.json`);
    fs.writeFileSync(f, JSON.stringify(p.plan, null, 2) + '\n');
    sixPlans.push({ sectionId: p.sectionId, file: path.basename(f), sha256: shaFile(f), date: p.plan.date, source: p.plan.source, items: p.plan.items.map(i => ({ taskId: i.taskId, minutes: i.minutes })) });
  }
  check(plans.length === 6, 'six plans prepared', String(plans.length));
  const t201CheckPath = path.join(t201, 'check-today-plan.mjs');
  const inject = "const sampleFiles = fs.readdirSync(dir).filter(f => /^todayPlan\\..+\\.example\\.json$/.test(f)).sort();\nfor (const f of sampleFiles) expectPass(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), f);\nconsole.log('P201_NEW_SAMPLES_VALIDATED=' + sampleFiles.length);\n";
  const originalCheck = fs.readFileSync(t201CheckPath, 'utf8');
  const marker = 'if (pooledErrors.length) {';
  check(originalCheck.includes(marker), 'temp P-201 check has injection point');
  fs.writeFileSync(t201CheckPath, originalCheck.replace(marker, inject + marker));
  const t201Check = run(t201CheckPath, t201);
  tempChecks.p201 = t201Check;
  check(t201Check.exit === 0, 'temp P-201 official check exit 0', t201Check.stdout + ' ' + t201Check.stderr);
  const validated = Number((t201Check.stdout.split('\n').find(l => l.startsWith('P201_NEW_SAMPLES_VALIDATED=')) || '').split('=')[1] || 0);
  tempChecks.p201ValidatedCount = validated;
  check(validated === 6, 'official validate() passed six plans', String(validated));
  tempChecks.p201OriginalExampleUnchanged = shaFile(path.join(t201, 'todayPlan.example.json')) === before.p201Example;
  check(tempChecks.p201OriginalExampleUnchanged, 'temp P-201 original example unchanged');
  tempChecks.sixPlans = sixPlans;
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
  tempCleaned = !fs.existsSync(temp);
}
check(tempCleaned, 'temp cleaned');
const after = {
  p208Tree: hashTree(P208_DIR),
  p201Tree: hashTree(P201_DIR),
  p208Target: shaFile(path.join(P208_DIR, 'stage-pack.example.v0.1.json')),
  p201Example: shaFile(path.join(P201_DIR, 'todayPlan.example.json')),
};
const unchanged = Object.keys(before).every(k => before[k] === after[k]);
check(unchanged, 'official P-208/P-201 trees unchanged');
const result = {
  schema: 'p200/p210-six-subject-today-chain-rehearsal/v1',
  generatedAt: new Date().toISOString(),
  verdict: failures.length === 0 ? 'PASS' : 'FAIL',
  failures,
  scopeNote: '隔离副本仅用于证明六科可在 P-208 补丁态 + P-201 官方 validate() 下同时生成有效 todayPlan；不是 owner 正式落盘，不关闭任何 TODAY 格，真实 P-208/P-201 未改。',
  baseline,
  tempChecks,
  hashes: { before, after, unchanged }
};
fs.writeFileSync(OUT_PATH, JSON.stringify(result, null, 2) + '\n');
console.log(`rehearse-p210-six-subject-today-chain: ${result.verdict}`);
console.log(` - P-208 official exit=${tempChecks.p208?.exit}; P-201 official exit=${tempChecks.p201?.exit}; six plans validated=${tempChecks.p201ValidatedCount}/6`);
console.log(` - official P-208/P-201 unchanged=${unchanged}; tempCleaned=${tempCleaned}`);
for (const p of sixPlans) console.log(` - ${p.sectionId}: ${p.items.map(i => i.taskId + ' ' + i.minutes + 'min').join(' | ')} | source=${p.source.id}@${p.source.version}`);
if (failures.length) { for (const f of failures) console.log('FAIL ' + f); process.exit(1); }
