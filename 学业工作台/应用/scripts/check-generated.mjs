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
runAndCompare('quiz', 'scripts/build-quiz.mjs', [
  ['data', (n) => n === 'quiz-index.js'],
  ['data/quiz', (n) => n.endsWith('.js')]
]);
runAndCompare('tri-bridge', 'scripts/build-tri-bridge.mjs', [
  ['data', (n) => n === 'tri-bridge.js']
]);
runAndCompare('subview', 'scripts/build-subview.mjs', [
  ['data/subview', (n) => n.endsWith('.js')]
]);
runAndCompare('face', 'scripts/build-face.mjs', [
  ['data', (n) => n === 'face.js' || n === 'engineering-library.js']
]);
runAndCompare('status', 'scripts/build-status.mjs', [
  ['', (n) => n === 'status.json']
]);
runAndCompare('engineering', 'scripts/build-engineering-status.mjs', [
  ['src', (n) => n === 'engineering.js']
]);
{
  const outs = ['src/view-registry.js', 'data/architecture.js', 'data/panel-slots.js', 'data/module-contract.js'];
  const before = outs.map((f) => sha(fs.readFileSync(path.join(APP, f))));
  const r = run(['scripts/build-architecture.mjs']);
  const changed = r.status === 0 ? outs.filter((f, i) => sha(fs.readFileSync(path.join(APP, f))) !== before[i]) : outs;
  rows.push({ name: 'architecture（契约单一源注册表）', pass: r.status === 0 && changed.length === 0, detail: r.status !== 0 ? lastLine(r) : changed.length ? `已按源重写 ${changed.length} 个，重跑即绿` : '与契约一致' });
}
runAndCompare('relations', 'scripts/build-relations.mjs', [
  ['../content/learning', (n) => n === 'question-map.json' || n === 'node-card.json'],
  ['data', (n) => n === 'learning-index.js' || /^learning-index-[A-Z]{2}\.js$/.test(n)]
]);

{
  const problems = [];
  const dag = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'build-dag.json'), 'utf8'));
  const rel = (dag.nodes || []).find((n) => n.id === 'relations');
  const outs = new Set((rel && rel.outputs) || []);
  for (const p of ['../content/learning/question-map.json', '../content/learning/node-card.json', 'data/learning-index.js']) {
    if (!outs.has(p)) problems.push(`DAG relations 未声明 ${p}`);
  }
  let manifest = null;
  const manifestPath = path.join(APP, 'data', 'learning-index.js');
  if (!fs.existsSync(manifestPath)) problems.push('缺 data/learning-index.js');
  else {
    const m = fs.readFileSync(manifestPath, 'utf8').match(/window\.WB_LEARNING_INDEX\s*=\s*(\{[\s\S]*\});/);
    if (!m) problems.push('data/learning-index.js 清单不可解析');
    else {
      try { manifest = JSON.parse(m[1]); } catch (e) { problems.push('data/learning-index.js JSON 解析失败'); }
    }
  }
  const codes = manifest ? Object.keys(manifest.subjects || {}) : [];
  for (const code of ['HX', 'SW', 'SX', 'WL']) {
    if (manifest && !codes.includes(code)) problems.push(`清单缺学科分片 ${code}`);
  }
  for (const code of codes) {
    const f = `data/learning-index-${code}.js`;
    if (!outs.has(f)) problems.push(`DAG relations 未声明 ${f}`);
    const full = path.join(APP, f);
    if (!fs.existsSync(full)) problems.push(`缺分片 ${f}`);
    else if (!fs.readFileSync(full, 'utf8').includes(`WB_LEARNING_SHARDS[${JSON.stringify(code)}]`)) problems.push(`${f} 与学科 ${code} 不匹配`);
  }
  for (const f of outs) {
    if (/^data\/learning-index-[A-Z]{2}\.js$/.test(f) && !codes.some((c) => f === `data/learning-index-${c}.js`)) {
      problems.push(`DAG 声明了清单里没有的分片 ${f}`);
    }
  }
  rows.push({ name: 'relations（清单、四学科分片与 DAG 声明）', pass: problems.length === 0, detail: problems.join('；') || `清单 ${codes.length} 学科（${codes.join('/')}）、分片与 DAG outputs 一致` });
}

{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-gen-'));
  const r = run(['scripts/build-data.mjs', '--out', tmp, '--quiet']);
  if (r.status !== 0) {
    rows.push({ name: 'data（data.js / card-content）', pass: false, detail: lastLine(r) });
  } else {
    const problems = [];
    const genData = path.join(tmp, 'src', 'data.js');
    if (!fs.existsSync(genData)) problems.push('未生成 src/data.js');
    else if (sha(fs.readFileSync(genData)) !== sha(fs.readFileSync(path.join(APP, 'src', 'data.js')))) problems.push('src/data.js 与源不一致');
    if (fs.existsSync(path.join(tmp, 'data', 'quiz-bank.js'))) problems.push('构建仍产出已隔离的 data/quiz-bank.js');
    if (fs.existsSync(path.join(tmp, 'data', 'quiz-bank'))) problems.push('构建仍产出已隔离的 data/quiz-bank/');
    const changed = diffTree(
      treeHash(path.join(APP, 'data', 'card-content')),
      treeHash(path.join(tmp, 'data', 'card-content'))
    );
    if (changed.length) problems.push(`card-content 差 ${changed.length} 个（${changed.slice(0, 2).join('、')}）`);
    rows.push({ name: 'data（data.js / card-content）', pass: problems.length === 0, detail: problems.join('；') || '与源一致，旧题库无残留' });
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

// M12-D：data 文件须带 schema/version（或生成器前置的 __DATA_META__）——依赖 M12A/M12B/M12C1/M12C2 已合入
{
  const dataDir = path.join(APP, 'data');
  const missing = [];
  let total = 0;
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.js') || name.endsWith('.json')) {
        total += 1;
        const body = fs.readFileSync(p, 'utf8');
        if (!/__DATA_META__|["']?schema["']?\s*:/.test(body)) missing.push(path.relative(dataDir, p));
      }
    }
  };
  walk(dataDir);
  rows.push({ name: 'data 文件含 schema/version（M12）', pass: missing.length === 0, detail: missing.length ? `缺 ${missing.length}/${total}：${missing.slice(0, 5).join('、')}` : `${total}/${total} 带 schema/version 或 __DATA_META__` });
}
for (const r of rows) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}：${r.detail}`);
const fails = rows.filter((r) => !r.pass).length;
console.log(`check-generated：${rows.length} 项生成物，FAIL ${fails}`);
process.exit(fails ? 1 : 0);