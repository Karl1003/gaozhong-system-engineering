import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proj = path.resolve(here, '..', '..');
const patchPath = path.join(proj, '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json');
const outPath = path.join(here, '20261230-P210五科今日链补丁-隔离采用实跑.json');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
const hashTree = (dir) => {
  const files = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else files.push(path.relative(dir, p).split(path.sep).join('/') + ':' + shaFile(p));
    }
  };
  walk(dir);
  return sha(files.join('\n'));
};

const failures = [];
const check = (ok, name, detail = '') => { if (!ok) failures.push(detail ? `${name}: ${detail}` : name); };

const patch = JSON.parse(fs.readFileSync(patchPath, 'utf8'));
const p208Dir = path.join(proj, '回执', 'P-208');
const p201Dir = path.join(proj, '回执', 'P-201');
const p208Target = path.join(proj, patch.p208Patch.targetPath);
const p201Example = path.join(p201Dir, 'todayPlan.example.json');
const originalStage = JSON.parse(fs.readFileSync(p208Target, 'utf8'));

const before = {
  p208Tree: hashTree(p208Dir),
  p201Tree: hashTree(p201Dir),
  p208Target: shaFile(p208Target),
  p201Example: shaFile(p201Example),
  p208Check: shaFile(path.join(p208Dir, 'check-stage-pack-v01.mjs')),
  p201Check: shaFile(path.join(p201Dir, 'check-today-plan.mjs')),
};

const run = (script, cwd) => {
  const r = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  return { exit: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() };
};

const baseline = {
  p208: run(path.join(p208Dir, 'check-stage-pack-v01.mjs'), proj),
  p201: run(path.join(p201Dir, 'check-today-plan.mjs'), proj),
};
check(baseline.p208.exit === 0, 'baseline P-208 check exit 0', baseline.p208.stdout);
check(baseline.p201.exit === 0, 'baseline P-201 check exit 0', baseline.p201.stdout);

const parseTokens = (p) => p.replace(/\[(\d+)\]/g, '.$1').split('.');
const getAt = (obj, tokens) => tokens.reduce((o, k) => (o == null ? undefined : o[/^\d+$/.test(k) ? Number(k) : k]), obj);
const setAt = (obj, tokens, value) => {
  let cur = obj;
  for (let i = 0; i < tokens.length - 1; i++) {
    const k = /^\d+$/.test(tokens[i]) ? Number(tokens[i]) : tokens[i];
    if (cur[k] === undefined || cur[k] === null) cur[k] = /^\d+$/.test(tokens[i + 1]) ? [] : {};
    cur = cur[k];
  }
  const last = tokens[tokens.length - 1];
  cur[/^\d+$/.test(last) ? Number(last) : last] = value;
};

const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
};

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'p200-p210-today-adopt-'));
let tempCleaned = false;
let appliedOps = [];
let validatedCount = 0;
let tempChecks = {};
try {
  const t208 = path.join(temp, 'P-208');
  copyDir(p208Dir, t208);
  const t208Target = path.join(t208, 'stage-pack.example.v0.1.json');
  const stage = JSON.parse(fs.readFileSync(t208Target, 'utf8'));
  for (const op of patch.p208Patch.operations) {
    const tokens = parseTokens(op.path);
    const cur = getAt(stage, tokens);
    if (op.op === 'replace') {
      check(JSON.stringify(cur) === JSON.stringify(op.oldValue), `P-208 op ${op.path} oldValue matches`, JSON.stringify(cur));
      setAt(stage, tokens, op.newValue);
    } else if (op.op === 'add') {
      check(cur === undefined, `P-208 op ${op.path} target absent before add`, JSON.stringify(cur));
      setAt(stage, tokens, op.value);
    } else {
      check(false, `P-208 op ${op.path} unsupported op`, op.op);
    }
    appliedOps.push({ op: op.op, path: op.path, ok: true });
  }
  fs.writeFileSync(t208Target, JSON.stringify(stage, null, 2) + '\n');
  const patched = JSON.parse(fs.readFileSync(t208Target, 'utf8'));
  check(JSON.stringify(Object.keys(patched.scope.sections).sort()) === JSON.stringify(['HX', 'SW', 'SX', 'WL', 'YW', 'YY']), 'patched scope sections six subjects');
  check(JSON.stringify(patched.weekPlan[0].units) === JSON.stringify(['SX-4-4', 'WL-3-4', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2']), 'patched weekPlan[0].units six sections');
  check(JSON.stringify(patched.slice) === JSON.stringify(originalStage.slice), 'top-level slice kept');
  check(JSON.stringify(patched.units) === JSON.stringify(originalStage.units), 'top-level units kept');
  check(patched.nextUnit?.unitId === 'SX-4-5', 'nextUnit kept SX-4-5', patched.nextUnit?.unitId);
  check(JSON.stringify(patched.nextUnit) === JSON.stringify(originalStage.nextUnit), 'top-level nextUnit kept');
  const t208Check = run(path.join(t208, 'check-stage-pack-v01.mjs'), t208);
  tempChecks.p208 = t208Check;
  check(t208Check.exit === 0, 'patched temp P-208 official check exit 0', t208Check.stdout + ' ' + t208Check.stderr);

  const t201 = path.join(temp, 'P-201');
  copyDir(p201Dir, t201);
  const written = [];
  for (const tp of patch.todayPlans) {
    const planPath = path.join(t201, `todayPlan.${tp.sectionId}.example.json`);
    fs.writeFileSync(planPath, JSON.stringify(tp.plan, null, 2) + '\n');
    written.push({ sectionId: tp.sectionId, file: path.basename(planPath), sha256: shaFile(planPath) });
  }
  check(written.length === 5, 'five P-201 plans written to temp', String(written.length));
  const t201CheckPath = path.join(t201, 'check-today-plan.mjs');
  const inject = "const sampleFiles = fs.readdirSync(dir).filter(f => /^todayPlan\\..+\\.example\\.json$/.test(f)).sort();\nfor (const f of sampleFiles) expectPass(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), f);\nconsole.log('P201_NEW_SAMPLES_VALIDATED=' + sampleFiles.length);\n";
  const originalCheckText = fs.readFileSync(t201CheckPath, 'utf8');
  const marker = 'if (pooledErrors.length) {';
  check(originalCheckText.includes(marker), 'temp P-201 check has injection point');
  fs.writeFileSync(t201CheckPath, originalCheckText.replace(marker, inject + marker));
  const t201Check = run(t201CheckPath, t201);
  tempChecks.p201 = t201Check;
  check(t201Check.exit === 0, 'temp P-201 official check exit 0', t201Check.stdout + ' ' + t201Check.stderr);
  const sampleLine = t201Check.stdout.split('\n').find(l => l.startsWith('P201_NEW_SAMPLES_VALIDATED='));
  validatedCount = Number((sampleLine || '').split('=')[1] || 0);
  check(validatedCount === 5, 'temp P-201 official validate() passed five new plans', String(validatedCount));
  const t201ExampleSame = shaFile(path.join(t201, 'todayPlan.example.json')) === before.p201Example;
  check(t201ExampleSame, 'temp P-201 original example unchanged');
  tempChecks.p201NewPlansWritten = written;
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
  tempCleaned = !fs.existsSync(temp);
}
check(tempCleaned, 'temp cleaned');

const after = {
  p208Tree: hashTree(p208Dir),
  p201Tree: hashTree(p201Dir),
  p208Target: shaFile(p208Target),
  p201Example: shaFile(p201Example),
  p208Check: shaFile(path.join(p208Dir, 'check-stage-pack-v01.mjs')),
  p201Check: shaFile(path.join(p201Dir, 'check-today-plan.mjs')),
};
const unchanged = Object.keys(before).every(k => before[k] === after[k]);
check(unchanged, 'official P-208/P-201 trees unchanged');

const result = {
  schema: 'p200/p210-five-subject-isolated-adoption/v1',
  generatedAt: new Date().toISOString(),
  verdict: failures.length === 0 ? 'PASS' : 'FAIL',
  failures,
  patchJson: { path: path.relative(proj, patchPath).split(path.sep).join('/'), sha256: shaFile(patchPath) },
  scopeNote: '隔离副本仅用于验证补丁可被 P-208 官方校验脚本接受；未写入 P-208/P-201 正式文件，未改 P-211—P-216 状态/回执；提案仍待 owner 采用。',
  appliedOps,
  tempChecks,
  baseline,
  hashes: { before, after, unchanged },
  ownerNext: [
    'P-208 owner 按 p208Patch 落盘并回执 check-stage-pack-v01.mjs PASS',
    'P-201 owner 采用五份 todayPlan 样例并回执 v0.4 校验 PASS + check-today-plan.mjs 回归 PASS',
    'owner 回执前 5 个 TODAY 格保持 外部待闭，不得写已闭'
  ]
};
fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`isolate-adopt-p210-today: ${result.verdict}`);
console.log(` - ops applied=${appliedOps.length}/5; scope six=true; weekPlan six=true; slice/nextUnit kept`);
console.log(` - temp P-208 official check exit=${tempChecks.p208?.exit} PASS=${tempChecks.p208?.stdout?.startsWith('PASS') === true}`);
console.log(` - temp P-201 official check exit=${tempChecks.p201?.exit} PASS=${tempChecks.p201?.stdout?.includes('PASS todayPlan') === true}; new plans written=${tempChecks.p201NewPlansWritten?.length}; new plans validated by official validate()=${validatedCount}`);
console.log(` - official P-208/P-201 unchanged=${unchanged}; tempCleaned=${tempCleaned}`);
if (failures.length) {
  for (const f of failures) console.log('FAIL ' + f);
  process.exit(1);
}