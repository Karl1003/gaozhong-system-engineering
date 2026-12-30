// P-200 只读演练：把六科采纳包 43 块补丁应用到隔离副本（不改正式项目体系）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)); // .../回执/P-200/adoption-pack-dryrun-20261230
const p200 = path.resolve(here, '..');
const projectSystem = path.resolve(p200, '../..');
const adoption = path.join(projectSystem, '回执/P-200/subagents/复核-P210六科首棒-20261230/adoption-pack');
const patchesDir = path.join(adoption, 'patches');
const runCardsCheck = path.join(projectSystem, '回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs');
const dryRoot = path.join(here, 'tree');
const nl = (s) => s.replace(/\r\n/g, '\n');
const stripEnd = (s) => s.replace(/\n+$/, '');
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

fs.rmSync(dryRoot, { recursive: true, force: true });
fs.mkdirSync(dryRoot, { recursive: true });

const blocks = [];
for (const pf of fs.readdirSync(patchesDir).filter((f) => /\.(md|txt)$/.test(f)).sort()) {
  const raw = nl(fs.readFileSync(path.join(patchesDir, pf), 'utf8'));
  const re = /===PATCH target=([^\s]+) mode=(replace|create)===\n([\s\S]*?)===END===/g;
  let m;
  while ((m = re.exec(raw))) {
    const [, target, mode, body] = m;
    if (mode === 'replace') {
      const iOld = body.indexOf('---OLD\n');
      const iNew = body.indexOf('\n---NEW\n');
      if (iOld !== 0 || iNew < 0) throw new Error(`格式错误 ${pf} ${target}`);
      blocks.push({ pf, target, mode, oldS: body.slice(7, iNew), newS: stripEnd(body.slice(iNew + 8)) });
    } else {
      if (!body.startsWith('---NEW\n')) throw new Error(`create 格式错误 ${pf} ${target}`);
      blocks.push({ pf, target, mode, oldS: null, newS: stripEnd(body.slice(7)) });
    }
  }
}
const targets = [...new Set(blocks.filter((b) => b.mode === 'replace').map((b) => b.target))];
const beforeOfficial = Object.fromEntries(targets.map((t) => [t, sha(path.join(projectSystem, t))]));

for (const t of targets) {
  const dst = path.join(dryRoot, t);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(projectSystem, t), dst);
}
for (const rel of ['回执/P-205/unitId-targetId-map.v1.1.json', '回执/P-209/六科九面样板数据-v0.1.json']) {
  const dst = path.join(dryRoot, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(projectSystem, rel), dst);
}

const applied = [];
for (const b of blocks) {
  const dst = path.join(dryRoot, b.target);
  if (b.mode === 'replace') {
    const txt = nl(fs.readFileSync(dst, 'utf8'));
    const first = txt.indexOf(b.oldS);
    const last = txt.lastIndexOf(b.oldS);
    if (first < 0 || first !== last) throw new Error(`OLD 非唯一命中 ${b.target} first=${first} last=${last} (${b.pf})`);
    const out = txt.slice(0, first) + b.newS + txt.slice(first + b.oldS.length);
    fs.writeFileSync(dst, out);
    applied.push({ target: b.target, mode: 'replace', pf: b.pf });
  } else {
    if (fs.existsSync(dst)) throw new Error(`create 目标已存在 ${b.target}`);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, b.newS + '\n');
    applied.push({ target: b.target, mode: 'create', pf: b.pf });
  }
}

function runNode(args) {
  try {
    const out = execFileSync(process.execPath, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, out: out.trim() };
  } catch (e) {
    return { ok: false, out: String(e.stdout || '').trim(), err: String(e.stderr || '').trim() };
  }
}

const checks = [];
const reconcileScript = path.join(dryRoot, '回执/P-210/check-p210-reconcile.mjs');
checks.push({ name: 'dryrun check-p210-reconcile', ...runNode([reconcileScript, dryRoot]) });

const conf = [
  ['P-212', 'SX-4-4', 'P-212-E01', 'P-212-E05'],
  ['P-214', 'WL-3-4', 'P-214-E01', 'P-214-E05'],
  ['P-211', 'YW-1-1', 'P-211-E01', 'P-211-E04'],
  ['P-213', 'YY-0-2', 'P-213-E01', 'P-213-E04'],
  ['P-215', 'HX-1-2', 'P-215-E01', 'P-215-E05'],
  ['P-216', 'SW-1-2', 'P-216-E01', 'P-216-E05']
];
for (const [proj, sec, e01, egap] of conf) {
  checks.push({ name: `dryrun run-card ${sec}`, ...runNode([runCardsCheck, path.join(dryRoot, '回执', proj), `--only=${sec}`]) });
  const st = JSON.parse(fs.readFileSync(path.join(dryRoot, '状态', proj + '.json'), 'utf8'));
  const byId = Object.fromEntries((st.workItems || []).map((w) => [w.id, w.status]));
  if (st.updatedAt !== '2026-12-30' || byId[e01] !== '进行中' || byId[egap] !== '进行中') {
    checks.push({ name: `dryrun state ${proj}`, ok: false, out: `updatedAt=${st.updatedAt} ${e01}=${byId[e01]} ${egap}=${byId[egap]}` });
  } else {
    checks.push({ name: `dryrun state ${proj}`, ok: true, out: `${e01}/${egap}=进行中 updatedAt=2026-12-30` });
  }
}
const st210 = JSON.parse(fs.readFileSync(path.join(dryRoot, '状态/P-210.json'), 'utf8'));
checks.push({ name: 'dryrun state P-210', ok: st210.updatedAt === '2026-12-30' && /links=52 可用21/.test(st210.nextAction || ''), out: `updatedAt=${st210.updatedAt} nextActionMatch=${/links=52 可用21/.test(st210.nextAction || '')}` });

const officialChanged = targets.filter((t) => sha(path.join(projectSystem, t)) !== beforeOfficial[t]);
const officialRunCards = conf.filter(([proj, sec]) => fs.existsSync(path.join(projectSystem, '回执', proj, `${sec}-学习节运行卡.md`)));

const result = {
  schema: 'shouzhong/p200/p210-adoption-pack-dryrun/v0.1',
  date: '2026-12-30',
  mode: 'Option B（全 43 块：34 replace + 6 create + 3 replace 属方案B对齐块）',
  counts: { blocks: applied.length, replace: applied.filter((a) => a.mode === 'replace').length, create: applied.filter((a) => a.mode === 'create').length, targets: targets.length },
  officialChanged,
  officialRunCards,
  checks,
  ok: checks.every((c) => c.ok) && officialChanged.length === 0 && officialRunCards.length === 0
};
fs.writeFileSync(path.join(here, 'dryrun-result.json'), JSON.stringify(result, null, 2) + '\n');
console.log(`dryrun: blocks=${applied.length} replace=${result.counts.replace} create=${result.counts.create} targets=${targets.length}`);
for (const c of checks) console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}: ${c.out || c.err || ''}`);
console.log(`officialChanged=${officialChanged.length} officialRunCards=${officialRunCards.length}`);
if (!result.ok) process.exit(1);