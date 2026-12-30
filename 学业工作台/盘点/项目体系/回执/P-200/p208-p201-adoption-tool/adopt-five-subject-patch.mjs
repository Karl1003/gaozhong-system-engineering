import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const SYS = path.join(ROOT, '学业工作台/盘点/项目体系');
const P208_DIR = path.join(SYS, '回执/P-208');
const P201_DIR = path.join(SYS, '回执/P-201');
const PATCH_PATH = path.join(SYS, '回执/P-200/subagents/P206回填源级方案-20261230/p210-today-five-subject-patch/p210-today-five-subject-patch.json');
const BACKUP_BASE = path.join(SYS, '回执/P-200/backups/p208-p201-adoption');
const MARKER = 'if (pooledErrors.length) {';
const INJECT = "const sampleFiles = fs.readdirSync(dir).filter(f => /^todayPlan\\..+\\.example\\.json$/.test(f)).sort();\nfor (const f of sampleFiles) expectPass(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), f);\nconsole.log('P201_NEW_SAMPLES_VALIDATED=' + sampleFiles.length);\n";
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const parseTokens = (p) => p.replace(/\[(\d+)\]/g, '.$1').split('.');
const getAt = (o, toks) => {
  let c = o;
  for (const t of toks) {
    if (c === null || c === undefined) return undefined;
    c = c[t];
  }
  return c;
};
const setAt = (o, toks, val) => {
  let c = o;
  for (let i = 0; i < toks.length - 1; i++) c = c[toks[i]];
  c[toks[toks.length - 1]] = val;
};

function hashTree(dir) {
  const h = crypto.createHash('sha256');
  const walk = (d) => {
    for (const n of fs.readdirSync(d).sort()) {
      const p = path.join(d, n);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else {
        h.update(path.relative(dir, p).replace(/\\/g, '/'));
        h.update(fs.readFileSync(p));
      }
    }
  };
  walk(dir);
  return h.digest('hex');
}

function runNode(script, cwd) {
  const r = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  return { exit: r.status, stdout: String(r.stdout || '').trim(), stderr: String(r.stderr || '').trim() };
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const n of fs.readdirSync(src)) {
    const s = path.join(src, n);
    const d = path.join(dst, n);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function inspectP208(dir, patch) {
  const target = path.join(dir, 'stage-pack.example.v0.1.json');
  if (!fs.existsSync(target)) return { status: 'CONFLICT', error: '缺少 stage-pack.example.v0.1.json' };
  const stage = readJson(target);
  let allNew = true;
  let anyOld = false;
  for (const op of patch.p208Patch.operations) {
    const toks = parseTokens(op.path);
    const cur = getAt(stage, toks);
    if (op.op === 'replace') {
      if (eq(cur, op.newValue)) continue;
      if (eq(cur, op.oldValue)) {
        allNew = false;
        anyOld = true;
      } else return { status: 'CONFLICT', error: `${op.path} 既不是 oldValue 也不是 newValue` };
    } else if (op.op === 'add') {
      if (cur === undefined) {
        allNew = false;
        anyOld = true;
      } else if (!eq(cur, op.value)) return { status: 'CONFLICT', error: `${op.path} 已存在且与补丁值不同` };
    } else return { status: 'CONFLICT', error: `不支持的 op ${op.op}` };
  }
  if (allNew) return { status: 'ALREADY-APPLIED', already: true };
  return { status: 'PENDING', already: false, target, stage };
}

function applyP208(dir, backupRoot, patch) {
  const ins = inspectP208(dir, patch);
  if (ins.status === 'CONFLICT') return { status: 'CONFLICT', exit: 1, error: ins.error };
  if (ins.status === 'ALREADY-APPLIED') return { status: 'ALREADY-APPLIED', exit: 0, changed: false };
  const target = ins.target;
  const original = fs.readFileSync(target);
  const backupDir = path.join(backupRoot, 'P-208');
  fs.mkdirSync(backupDir, { recursive: true });
  fs.writeFileSync(path.join(backupDir, 'stage-pack.example.v0.1.json'), original);
  fs.writeFileSync(path.join(backupDir, 'manifest.json'), JSON.stringify({ target: path.relative(ROOT, target), sha256Before: shaFile(target), backedUpAt: new Date().toISOString() }, null, 2) + '\n');
  const stage = JSON.parse(original.toString('utf8'));
  for (const op of patch.p208Patch.operations) {
    const toks = parseTokens(op.path);
    if (op.op === 'replace') setAt(stage, toks, op.newValue);
    else if (op.op === 'add') setAt(stage, toks, op.value);
  }
  try {
    fs.writeFileSync(target, JSON.stringify(stage, null, 2) + '\n');
    const chk = runNode(path.join(dir, 'check-stage-pack-v01.mjs'), dir);
    if (chk.exit !== 0) throw new Error(`official check exit ${chk.exit}: ${chk.stdout} ${chk.stderr}`);
    return { status: 'APPLIED', exit: 0, changed: true, check: chk, backupDir };
  } catch (e) {
    fs.writeFileSync(target, original);
    return { status: 'FAILED-ROLLED-BACK', exit: 1, error: String(e.message || e) };
  }
}

function inspectP201(dir, patch) {
  const files = patch.todayPlans.map((tp) => path.join(dir, `todayPlan.${tp.sectionId}.example.json`));
  const existing = files.filter((f) => fs.existsSync(f)).length;
  const checkPath = path.join(dir, 'check-today-plan.mjs');
  if (!fs.existsSync(checkPath)) return { status: 'CONFLICT', error: '缺少 check-today-plan.mjs' };
  const checkText = fs.readFileSync(checkPath, 'utf8');
  const injected = checkText.includes('P201_NEW_SAMPLES_VALIDATED=');
  const markerOk = checkText.includes(MARKER);
  let allMatch = existing === files.length;
  let conflict = null;
  for (let i = 0; i < patch.todayPlans.length; i++) {
    const tp = patch.todayPlans[i];
    const f = files[i];
    if (fs.existsSync(f)) {
      let cur;
      try { cur = readJson(f); } catch { conflict = `文件不是合法 JSON：${path.basename(f)}`; break; }
      if (!eq(cur, tp.plan)) { conflict = `已存在不同内容的 ${path.basename(f)}`; break; }
    }
  }
  if (conflict) return { status: 'CONFLICT', error: conflict };
  if (existing === 0 && !injected) {
    if (!markerOk) return { status: 'CONFLICT', error: 'check-today-plan.mjs 缺少注入口 ' + MARKER };
    return { status: 'PENDING', already: false, files, checkPath, checkText };
  }
  if (allMatch && existing === files.length && injected) return { status: 'ALREADY-APPLIED', already: true };
  return { status: 'CONFLICT', error: `部分应用或注入口不一致（已有样例 ${existing}/${files.length}，injected=${injected}）` };
}

function applyP201(dir, backupRoot, patch) {
  const ins = inspectP201(dir, patch);
  if (ins.status === 'CONFLICT') return { status: 'CONFLICT', exit: 1, error: ins.error };
  if (ins.status === 'ALREADY-APPLIED') return { status: 'ALREADY-APPLIED', exit: 0, changed: false };
  const backupDir = path.join(backupRoot, 'P-201');
  fs.mkdirSync(backupDir, { recursive: true });
  fs.writeFileSync(path.join(backupDir, 'check-today-plan.mjs'), ins.checkText);
  fs.writeFileSync(path.join(backupDir, 'manifest.json'), JSON.stringify({ target: path.relative(ROOT, ins.checkPath), sha256Before: shaFile(ins.checkPath), backedUpAt: new Date().toISOString() }, null, 2) + '\n');
  const created = [];
  try {
    for (let i = 0; i < patch.todayPlans.length; i++) {
      const tp = patch.todayPlans[i];
      const f = ins.files[i];
      if (!fs.existsSync(f)) {
        fs.writeFileSync(f, JSON.stringify(tp.plan, null, 2) + '\n');
        created.push(f);
      }
    }
    const injectedText = ins.checkText.replace(MARKER, INJECT + MARKER);
    fs.writeFileSync(ins.checkPath, injectedText);
    const chk = runNode(ins.checkPath, dir);
    const validatedLine = chk.stdout.split('\n').find((l) => l.startsWith('P201_NEW_SAMPLES_VALIDATED=')) || '';
    const validated = Number(validatedLine.split('=')[1] || 0);
    if (chk.exit !== 0 || validated !== patch.todayPlans.length) {
      throw new Error(`official check exit ${chk.exit}, validated=${validated}/${patch.todayPlans.length}`);
    }
    return { status: 'APPLIED', exit: 0, changed: true, check: chk, validated, backupDir };
  } catch (e) {
    for (const f of created) if (fs.existsSync(f)) fs.unlinkSync(f);
    fs.writeFileSync(ins.checkPath, ins.checkText);
    return { status: 'FAILED-ROLLED-BACK', exit: 1, error: String(e.message || e) };
  }
}

function parseArgs(argv) {
  const out = { apply: false, owner: null, selfTest: argv.includes('--self-test=1') || argv.includes('--self-test'), check: false };
  for (const a of argv) {
    if (a === '--apply') out.apply = true;
    if (a === '--check') out.check = true;
    const m = a.match(/^--owner=(p208|p201|all)$/);
    if (m) out.owner = m[1];
  }
  return out;
}

function selfTest() {
  const patch = readJson(PATCH_PATH);
  let ok = 0;
  let total = 0;
  const fails = [];
  const check = (cond, name) => {
    total += 1;
    if (cond) ok += 1;
    else fails.push(name);
  };
  const before = { p208: hashTree(P208_DIR), p201: hashTree(P201_DIR), patch: shaFile(PATCH_PATH) };
  const tempRoot = fs.mkdtempSync(path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-200/p208-p201-adoption-tool', '.selftest-'));
  let cleaned = false;
  try {
    const t208 = path.join(tempRoot, 'P-208');
    const t201 = path.join(tempRoot, 'P-201');
    const b = path.join(tempRoot, 'backups');
    copyDir(P208_DIR, t208);
    copyDir(P201_DIR, t201);
    check(inspectP208(t208, patch).status === 'PENDING', 'temp P-208 starts PENDING');
    check(inspectP201(t201, patch).status === 'PENDING', 'temp P-201 starts PENDING');
    const r208 = applyP208(t208, b, patch);
    check(r208.status === 'APPLIED' && r208.exit === 0, 'temp apply P-208');
    const r201 = applyP201(t201, b, patch);
    check(r201.status === 'APPLIED' && r201.exit === 0 && r201.validated === 5, 'temp apply P-201 validated=5');
    check(fs.existsSync(path.join(b, 'P-208', 'stage-pack.example.v0.1.json')), 'P-208 backup exists');
    check(fs.existsSync(path.join(b, 'P-201', 'check-today-plan.mjs')), 'P-201 backup exists');
    const h208 = hashTree(t208);
    const h201 = hashTree(t201);
    check(applyP208(t208, b, patch).status === 'ALREADY-APPLIED', 'P-208 idempotent');
    check(applyP201(t201, b, patch).status === 'ALREADY-APPLIED', 'P-201 idempotent');
    check(hashTree(t208) === h208 && hashTree(t201) === h201, 'idempotent hashes unchanged');
    const c208 = path.join(tempRoot, 'conflict-208');
    copyDir(P208_DIR, c208);
    const sp = path.join(c208, 'stage-pack.example.v0.1.json');
    const sj = readJson(sp);
    sj.scope.sections.HX.core = ['BOGUS'];
    fs.writeFileSync(sp, JSON.stringify(sj, null, 2) + '\n');
    const hc208 = hashTree(c208);
    const rc208 = applyP208(c208, path.join(tempRoot, 'b2'), patch);
    check(rc208.status === 'CONFLICT' && rc208.exit === 1 && hashTree(c208) === hc208, 'P-208 conflict no write');
    const c201 = path.join(tempRoot, 'conflict-201');
    copyDir(P201_DIR, c201);
    fs.writeFileSync(path.join(c201, 'todayPlan.YW-1-1.example.json'), JSON.stringify({ bogus: true }) + '\n');
    const hc201 = hashTree(c201);
    const rc201 = applyP201(c201, path.join(tempRoot, 'b3'), patch);
    check(rc201.status === 'CONFLICT' && rc201.exit === 1 && hashTree(c201) === hc201, 'P-201 conflict no write');
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
    cleaned = !fs.existsSync(tempRoot);
  }
  check(cleaned, 'temp cleaned');
  const after = { p208: hashTree(P208_DIR), p201: hashTree(P201_DIR), patch: shaFile(PATCH_PATH) };
  check(eq(before, after), 'official trees unchanged');
  console.log(`adopt-five-subject-patch self-test: ${fails.length ? 'FAIL' : 'PASS'} ${ok}/${total}`);
  if (fails.length) {
    console.log(fails.join('\n'));
    return 1;
  }
  return 0;
}

const args = parseArgs(process.argv.slice(2));
if (args.selfTest) process.exit(selfTest());

const patch = readJson(PATCH_PATH);
const is208 = inspectP208(P208_DIR, patch);
const is201 = inspectP201(P201_DIR, patch);
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupRoot = path.join(BACKUP_BASE, stamp);

if (!args.apply) {
  console.log(`P-208: ${is208.status}${is208.error ? ' | ' + is208.error : ''}`);
  console.log(`P-201: ${is201.status}${is201.error ? ' | ' + is201.error : ''}`);
  process.exit(is208.status === 'ALREADY-APPLIED' && is201.status === 'ALREADY-APPLIED' ? 0 : 2);
}

if (!args.owner) {
  console.error('用法：--check（默认）| --apply --owner=p208|p201|all | --self-test=1');
  process.exit(1);
}
let code = 0;
if (args.owner === 'p208' || args.owner === 'all') {
  const r = applyP208(P208_DIR, backupRoot, patch);
  console.log(`P-208: ${r.status}${r.error ? ' | ' + r.error : ''}`);
  if (r.exit) code = r.exit;
}
if (args.owner === 'p201' || args.owner === 'all') {
  const r = applyP201(P201_DIR, backupRoot, patch);
  console.log(`P-201: ${r.status}${r.error ? ' | ' + r.error : ''}${r.validated ? ` validated=${r.validated}` : ''}`);
  if (r.exit) code = r.exit;
}
if (code === 0 && fs.existsSync(backupRoot)) console.log(`backup: ${path.relative(ROOT, backupRoot)}`);
process.exit(code);
