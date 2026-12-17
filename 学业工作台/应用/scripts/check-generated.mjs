import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const rows = [];

function run(args) {
  return spawnSync(process.execPath, args, { cwd: APP, encoding: 'utf8', maxBuffer: 1 << 28 });
}

function treeHash(dir, filter) {
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const name of fs.readdirSync(dir)) {
    if (filter && !filter(name)) continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isFile()) map.set(name, sha(fs.readFileSync(full)));
  }
  return map;
}

function diffTree(before, after) {
  const out = [];
  for (const [k, v] of after) if (before.get(k) !== v) out.push(k);
  for (const k of before.keys()) if (!after.has(k)) out.push(k + '（多余）');
  return out;
}

function lastLine(r) {
  return (r.stdout || r.stderr || '').trim().split('\n').filter(Boolean).slice(-1)[0] || `退出码 ${r.status}`;
}

function runAndCompare(name, script, targets) {
  const before = targets.map(([dir, filter]) => treeHash(path.join(APP, dir), filter));
  const r = run([script]);
  const changed = [];
  targets.forEach(([dir, filter], i) => {
    const after = treeHash(path.join(APP, dir), filter);
    for (const f of diffTree(before[i], after)) changed.push(path.join(dir, f));
  });
  if (r.status !== 0) {
    rows.push({ name, pass: false, detail: lastLine(r) });
    return;
  }
  rows.push({ name, pass: changed.length === 0, detail: changed.length ? `已按源重写 ${changed.length} 个（${changed.slice(0, 2).join('、')}），重跑即绿` : '与源一致' });
}

runAndCompare('card-brief + resources', 'scripts/build-card-brief.mjs', [
  ['data', (n) => n === 'card-brief.js' || n === 'resources.js']
]);
runAndCompare('figures', 'scripts/build-figures.mjs', [
  ['data', (n) => n === 'figures.js'],
  ['assets/figures', () => true]
]);
runAndCompare('map', 'scripts/build-map.mjs', [
  ['content/knowledge', (n) => n === 'map.json'],
  ['data', (n) => n === 'map.js']
]);
runAndCompare('card-book', 'scripts/build-card-book.mjs', [
  ['data', (n) => n === 'card-book.js']
]);
runAndCompare('topics', 'scripts/build-topics.mjs', [
  ['data', (n) => /^topic-(?:index|tools|[A-Z]{2})\.js$/.test(n)]
]);
runAndCompare('tri-bridge', 'scripts/build-tri-bridge.mjs', [
  ['data', (n) => n === 'tri-bridge.js']
]);
runAndCompare('subview', 'scripts/build-subview.mjs', [
  ['data/subview', (n) => n.endsWith('.js')]
]);
runAndCompare('face', 'scripts/build-face.mjs', [
  ['data', (n) => n === 'face.js']
]);
runAndCompare('status', 'scripts/build-status.mjs', [
  ['', (n) => n === 'status.json']
]);
runAndCompare('engineering', 'scripts/build-engineering-status.mjs', [
  ['src', (n) => n === 'engineering.js']
]);

{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-gen-'));
  const r = run(['scripts/build-data.mjs', '--out', tmp, '--quiet']);
  if (r.status !== 0) {
    rows.push({ name: 'data（data.js / quiz-bank / card-content）', pass: false, detail: lastLine(r) });
  } else {
    const problems = [];
    const genData = path.join(tmp, 'src', 'data.js');
    if (!fs.existsSync(genData)) problems.push('未生成 src/data.js');
    else if (sha(fs.readFileSync(genData)) !== sha(fs.readFileSync(path.join(APP, 'src', 'data.js')))) problems.push('src/data.js 与源不一致');
    const genBank = path.join(tmp, 'data', 'quiz-bank.js');
    if (!fs.existsSync(genBank)) problems.push('未生成 data/quiz-bank.js');
    else if (sha(fs.readFileSync(genBank)) !== sha(fs.readFileSync(path.join(APP, 'data', 'quiz-bank.js')))) problems.push('data/quiz-bank.js 与源不一致');
    const chunkDiff = diffTree(
      treeHash(path.join(APP, 'data', 'quiz-bank')),
      treeHash(path.join(tmp, 'data', 'quiz-bank'))
    );
    if (chunkDiff.length) problems.push(`quiz-bank 分片差 ${chunkDiff.length} 个（${chunkDiff.slice(0, 2).join('、')}）`);
    const changed = diffTree(
      treeHash(path.join(APP, 'data', 'card-content')),
      treeHash(path.join(tmp, 'data', 'card-content'))
    );
    if (changed.length) problems.push(`card-content 差 ${changed.length} 个（${changed.slice(0, 2).join('、')}）`);
    rows.push({ name: 'data（data.js / quiz-bank / card-content）', pass: problems.length === 0, detail: problems.join('；') || '与源一致' });
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

{
  const version = fs.readFileSync(path.join(APP, 'VERSION'), 'utf8').trim();
  const docs = [
    ['本地AGENTS/现在.md', '../../本地AGENTS/现在.md', 24],
    ['学业工作台/更新日志.md', '../更新日志.md', 24],
    ['本地AGENTS/工程现状.md', '../../本地AGENTS/工程现状.md', 16]
  ];
  const drift = [];
  for (const [label, rel, lines] of docs) {
    const file = path.resolve(APP, rel);
    if (!fs.existsSync(file)) { drift.push(`${label} 缺失`); continue; }
    const head = fs.readFileSync(file, 'utf8').split(/\r?\n/).slice(0, lines).join('\n');
    if (!head.includes(version)) drift.push(`${label} 前 ${lines} 行未含当前版本 ${version}`);
  }
  rows.push({ name: 'status 与现行文档一致', pass: drift.length === 0, detail: drift.join('；') || `version ${version}` });
}

for (const r of rows) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}：${r.detail}`);
const fails = rows.filter((r) => !r.pass).length;
console.log(`check-generated：${rows.length} 项生成物，FAIL ${fails}`);
process.exit(fails ? 1 : 0);