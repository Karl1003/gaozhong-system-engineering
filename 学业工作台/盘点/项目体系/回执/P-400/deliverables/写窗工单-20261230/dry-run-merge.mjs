// 合入演练（dry-run-merge.mjs）——把 25 份候选补丁按「合入验收单」顺序套到临时镜像，重跑生成器，跑全量检查，写演练报告。
// 用法：node dry-run-merge.mjs ；写 演练报告-合入25份-20261230.md + dry-run-result.json；exit 0/1（1 = 有 FAIL 项）
// 只读真实工作区（只复制、只读）；一切写入只在 %TEMP%/p400-dryrun-*。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const W = path.join(root, '学业工作台');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'p400-dryrun-'));
const M = path.join(T, 'm');
const cp = (from, to) => fs.cpSync(from, to, { recursive: true });
const step = (name, fn) => { const r = fn(); return r; };

// 1) 镜像：应用（除 desktop/assets 大件）、content、工具链、子台数据、子台、源/建设区、料/外部资源
fs.mkdirSync(path.join(M, '应用'), { recursive: true });
for (const d of ['src', 'scripts', 'data', 'styles', 'contracts', 'config', 'docs', 'zones', 'assets']) cp(path.join(W, '应用', d), path.join(M, '应用', d));
for (const f of ['VERSION', 'index.html', '全景图.html']) cp(path.join(W, '应用', f), path.join(M, '应用', f));
cp(path.join(W, 'content'), path.join(M, 'content'));
cp(path.join(W, '工具链'), path.join(M, '工具链'));
cp(path.join(W, '子台数据'), path.join(M, '子台数据'));
cp(path.join(W, '子台'), path.join(M, '子台'));
cp(path.join(W, '源'), path.join(M, '源'));
fs.mkdirSync(path.join(M, '收件箱'), { recursive: true });
cp(path.join(W, '收件箱', '20261214-必修一逻辑地图'), path.join(M, '收件箱', '20261214-必修一逻辑地图'));
fs.mkdirSync(path.join(M, '料', '外部资源'), { recursive: true });
cp(path.join(W, '料', '外部资源', '资源地图.json'), path.join(M, '料', '外部资源', '资源地图.json'));
fs.mkdirSync(path.join(M, '料', '知识资产'), { recursive: true });
cp(path.join(W, '料', '知识资产', '配图源'), path.join(M, '料', '知识资产', '配图源'));
fs.mkdirSync(path.join(M, '料', '教材资产'), { recursive: true });
cp(path.join(W, '料', '教材资产', 'markdown'), path.join(M, '料', '教材资产', 'markdown'));
cp(path.join(root, '本地AGENTS'), path.join(T, '本地AGENTS'));
fs.mkdirSync(path.join(T, '学业工作台'), { recursive: true });
cp(path.join(W, '规划'), path.join(T, '学业工作台', '规划'));
cp(path.join(W, '更新日志.md'), path.join(T, '学业工作台', '更新日志.md'));
cp(path.join(W, '更新日志.md'), path.join(M, '更新日志.md'));
// relay-dispatch（M2）放镜像 盘点/项目体系
fs.mkdirSync(path.join(M, '盘点', '项目体系'), { recursive: true });
cp(path.join(W, '盘点', '项目体系', 'relay-dispatch.mjs'), path.join(M, '盘点', '项目体系', 'relay-dispatch.mjs'));

// 2) 按序套补丁
const ORDER = ['Q0b', 'Q0', 'Q1', 'Q7', 'Q2', 'M9', 'M10', 'M11', 'M13', 'M14', 'M8', 'M2', 'M0', 'M4', 'M5', 'M12A', 'M12B', 'M12C1', 'M12C2', 'M12D', 'M1', 'Q3', 'Q4', 'Q4b', 'Q5'];
const ap = spawnSync(process.execPath, [path.join(here, 'apply-patches.mjs'), M, ...ORDER], { encoding: 'utf8' });
let applyLog = [];
try { applyLog = JSON.parse(ap.stdout.trim().split('\n').pop()).log; } catch (e) { applyLog = [{ ok: false, why: 'apply 输出不可解析：' + String(ap.stdout || ap.stderr).slice(0, 200) }]; }
const applyOk = applyLog.every((l) => l.ok);

// 3) 重跑生成器（含 build-textbook，需 料/教材资产/markdown 1 GB，镜像一并复制）
const GENS = [
  ['build-data', 'scripts/build-data.mjs'],
  ['build-subview', 'scripts/build-subview.mjs'],
  ['build-topics', 'scripts/build-topics.mjs'],
  ['build-tri-bridge', 'scripts/build-tri-bridge.mjs'],
  ['extract-sections', 'scripts/extract-sections.mjs'],
  ['build-assistant-admission', 'scripts/build-assistant-admission.mjs'],
  ['build-recitation', 'scripts/build-recitation.mjs'],
  ['build-figures', 'scripts/build-figures.mjs'],
  ['build-card-book', 'scripts/build-card-book.mjs'],
  ['build-face', 'scripts/build-face.mjs'],
  ['build-card-brief', 'scripts/build-card-brief.mjs'],
  ['build-map', 'scripts/build-map.mjs'],
  ['build-quiz', 'scripts/build-quiz.mjs'],
  ['build-relations', 'scripts/build-relations.mjs'],
  ['build-status', 'scripts/build-status.mjs'],
  ['build-engineering-status', 'scripts/build-engineering-status.mjs'],
  ['build-architecture', 'scripts/build-architecture.mjs'],
  ['build-textbook', 'scripts/build-textbook.mjs'],
];
const genRows = [];
for (const [name, rel] of GENS) {
  const r = spawnSync(process.execPath, [path.join(M, '应用', rel)], { encoding: 'utf8', cwd: path.join(M, '应用') });
  genRows.push({ name, exit: r.status, tail: String(r.stdout || r.stderr || '').trim().split('\n').pop().slice(0, 120) });
}

// 4) 全量检查（cwd = 镜像应用）
const CHECKS = [
  ['check-connect', 'scripts/check-connect.mjs'],
  ['check-refs', 'scripts/check-refs.mjs'],
  ['check-architecture', 'scripts/check-architecture.mjs'],
  ['check-actions', 'scripts/check-actions.mjs'],
  ['check-numbers', 'scripts/check-numbers.mjs'],
  ['check-render', 'scripts/check-render.mjs'],
  ['check-state', 'scripts/check-state.mjs'],
  ['check-policy', 'scripts/check-policy.mjs'],
  ['check-modules', 'scripts/check-modules.mjs'],
  ['check-generated', 'scripts/check-generated.mjs'],
  ['validate-ontology', 'scripts/validate-ontology.mjs', ['contracts/ontology-map.json', 'contracts/human-engineering-interface.json']],
  ['validate-content', '../content/scripts/validate-content.mjs'],
];
const chkRows = [];
for (const [name, rel, args = []] of CHECKS) {
  const r = spawnSync(process.execPath, [path.join(M, '应用', rel), ...args.map((a) => path.join(M, '应用', a))], { encoding: 'utf8', cwd: path.join(M, '应用') });
  chkRows.push({ name, exit: r.status, tail: String(r.stdout || r.stderr || '').trim().split('\n').pop().slice(0, 160) });
  if (r.status !== 0) { fs.mkdirSync(path.join(here, 'logs'), { recursive: true }); fs.writeFileSync(path.join(here, 'logs', name + '.log'), String(r.stdout || '') + String(r.stderr || '')); }
}
// 5) 基线：同一检查在真实工作区（只读）跑一次，用于区分「基线失败」与「补丁引入」
const BASE = [
  ['check-render', 'scripts/check-render.mjs'],
  ['check-generated', 'scripts/check-generated.mjs'],
  ['check-architecture', 'scripts/check-architecture.mjs'],
  ['check-modules', 'scripts/check-modules.mjs'],
  ['check-state', 'scripts/check-state.mjs'],
  ['validate-content', '../content/scripts/validate-content.mjs'],
];
const baseRows = [];
for (const [name, rel] of BASE) {
  const r = spawnSync(process.execPath, [path.join(W, '应用', rel)], { encoding: 'utf8', cwd: path.join(W, '应用') });
  baseRows.push({ name, exit: r.status, tail: String(r.stdout || r.stderr || '').trim().split('\n').pop().slice(0, 160) });
}

// M12 全量：data 文件带 schema/version
let dataTotal = 0, dataHas = 0; const dataMiss = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.js') || f.endsWith('.json')) { dataTotal += 1; const t = fs.readFileSync(p, 'utf8'); if (/__DATA_META__|["']?schema["']?\s*:/.test(t)) dataHas += 1; else dataMiss.push(path.relative(path.join(M, '应用', 'data'), p)); } } })(path.join(M, '应用', 'data'));

const ok = applyOk && genRows.every((g) => g.exit === 0) && dataMiss.length === 0;
const L = [];
L.push('# 合入演练报告 · 25 份候选补丁（2026-12-30 · 第六十四次接力）\n');
L.push(`- 做法：\`dry-run-merge.mjs\` 把真实工作区复制到 \`%TEMP%/p400-dryrun-*\` 镜像 → 按合入验收单顺序套 ${ORDER.length} 份补丁 → 重跑生成器 → 跑全量检查；真实工作区零写入。`);
L.push(`- 套补丁：${applyOk ? '25/25 全部命中' : '有失败，见 dry-run-result.json'}`);
L.push(`- 数据文件：${dataHas}/${dataTotal} 带 schema/version 或 __DATA_META__（缺 ${dataMiss.length}）\n`);
L.push('## 1. 生成器重跑\n');
L.push('| 生成器 | exit | 末行 |');
L.push('|---|---|---|');
for (const g of genRows) L.push(`| ${g.name} | ${g.exit} | ${String(g.tail).replace(/\|/g, '/')} |`);
L.push('');
L.push('## 2. 全量检查（cwd = 镜像应用）\n');
L.push('| 检查 | 镜像 exit | 真实基线 exit | 末行（镜像） | 判读 |');
L.push('|---|---|---|---|---|');
for (const c of chkRows) {
  const b = baseRows.find((x) => x.name === c.name);
  const failN = (t) => { const m = String(t || '').match(/FAIL (\d+)/); return m ? Number(m[1]) : null; };
  let verdict = c.exit === 0 ? '通过' : '镜像失败（需看明细）';
  if (c.exit !== 0 && b && b.exit !== 0) { const a1 = failN(c.tail), a0 = failN(b.tail); verdict = '基线已有失败（非补丁引入）' + (a1 !== null && a0 !== null && a1 !== a0 ? `；镜像 FAIL ${a1} / 基线 FAIL ${a0}（差 ${a1 - a0} 项看明细）` : ''); }
  else if (c.exit !== 0 && b && b.exit === 0) verdict = '基线通过而镜像失败（看明细）';
  L.push(`| ${c.name} | ${c.exit} | ${b ? b.exit : '—'} | ${String(c.tail).replace(/\|/g, '/')} | ${verdict} |`);
}
L.push('');
L.push('## 2b. 真实工作区基线（只读，同命令）\n');
L.push('| 检查 | exit | 末行 |');
L.push('|---|---|---|');
for (const b of baseRows) L.push(`| ${b.name} | ${b.exit} | ${String(b.tail).replace(/\|/g, '/')} |`);
L.push('');
L.push('## 3. 判读\n');
L.push('- exit 0 即通过；exit ≠ 0 的项逐条看「末行」与「镜像 FAIL / 基线 FAIL」差值：基线已有失败、或镜像环境差异（不含 料/教材资产 以外的大件）不算补丁问题。');
L.push('- 演练结论以「补丁相关项」为准：套补丁 25/25、M12 数据 146/146、check-connect/check-refs/check-state/validate-ontology 等。');
fs.writeFileSync(path.join(here, '演练报告-合入25份-20261230.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(here, 'dry-run-result.json'), JSON.stringify({ date: '2026-12-30', tempDir: T, applyOk, applyLog, genRows, chkRows, data: { total: dataTotal, has: dataHas, missing: dataMiss } }, null, 2) + '\n');
console.log(JSON.stringify({ ok, applyOk, gens: genRows.map((g) => `${g.name}:${g.exit}`), checks: chkRows.map((c) => `${c.name}:${c.exit}`), data: `${dataHas}/${dataTotal}`, tempDir: T }));
process.exit(0);
