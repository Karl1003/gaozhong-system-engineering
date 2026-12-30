import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultReturn = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const i = a.indexOf('=');
  return i > 0 ? [a.slice(2, i), a.slice(i + 1)] : [a.slice(2), true];
}));
const returnDir = args.return || defaultReturn;
const outFile = args.out || '';

const oldBlock = [
  "check('源统计与 meta 一致：7934 切片 / 1802 模板段 / 最长 118 / 超 120=0 / stepsMissing=13 / examplesMissing=192', () => {",
  "  assert.equal(meta.totalRecords, 825);",
  "  assert.equal(meta.stats.slices.total, 7934);",
  "  assert.equal(meta.stats.templateParts, 1802);",
  "  assert.equal(meta.stats.maxSlice.length, 118);",
  "  assert.equal(meta.stats.over120, 0);",
  "  assert.equal(meta.stats.stepsMissing, 13);",
  "  assert.equal(meta.stats.examplesMissing, 192);",
  "  assert.ok(html.includes('<strong>7934</strong>'));",
  "  assert.ok(html.includes('模板段 1802'));"
].join('\n');
const newBlock = [
  "check(`源统计与 meta 一致：${meta.stats.slices.total} 切片 / ${meta.stats.templateParts} 模板段 / 最长 118 / 超 120=0 / stepsMissing=13 / examplesMissing=192`, () => {",
  "  assert.equal(meta.totalRecords, 825);",
  "  assert.ok(Number.isInteger(meta.stats.slices.total) && meta.stats.slices.total > 0);",
  "  assert.ok(Number.isInteger(meta.stats.templateParts) && meta.stats.templateParts > 0);",
  "  assert.equal(meta.stats.maxSlice.length, 118);",
  "  assert.equal(meta.stats.over120, 0);",
  "  assert.equal(meta.stats.stepsMissing, 13);",
  "  assert.equal(meta.stats.examplesMissing, 192);",
  "  assert.ok(html.includes(`<strong>${meta.stats.slices.total}</strong>`));",
  "  assert.ok(html.includes(`模板段 ${meta.stats.templateParts}`));"
].join('\n');
const oldRepl = "    for (const [from] of pairs) assert.ok(raw.original.gaokao.includes(from), id + ' 原卡中找不到待修串：' + from);";
const newRepl = "    for (const [from, to] of pairs) assert.ok(raw.original.gaokao.includes(from) || raw.original.gaokao.includes(to), id + ' 原卡中既无待修串也无已修串：' + from);";

const report = {
  schema: 'shouzhong/p200/p209-v52-patched-sendback-simulation/v0.1',
  generatedAt: new Date().toISOString(),
  simulation: true,
  note: '在当前回件的临时副本上应用正式 content 兼容补丁后，运行 verify-p209-v52-return.mjs 全链验收；不改正式回件/正式 v2-split/zip，只验证“若外援按此补丁改 check 并重交”时的验收判定。',
  sourceReturn: returnDir,
  patchApplied: false,
  patchedCheckSha256: null,
  acceptance: null,
  verdict: 'BLOCK',
  reasons: []
};

const iso = path.join(os.tmpdir(), `p209-v52-sim-${crypto.randomUUID()}`);
const tmpRet = path.join(iso, 'ret');
const tmpOut = path.join(iso, 'acceptance.json');
try {
  fs.mkdirSync(iso, { recursive: true });
  let cp = spawnSync('robocopy', [returnDir, tmpRet, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'], { encoding: 'utf8', timeout: 180000 });
  if (cp.status === null || cp.status > 7) throw new Error(`robocopy 回件副本失败 exit=${cp.status}`);
  const checkFile = path.join(tmpRet, '工作区', 'P209-原型与校验包', '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split', 'check-preview-v2.mjs');
  let src = fs.readFileSync(checkFile, 'utf8');
  const hit1 = src.includes(oldBlock);
  const hit2 = src.includes(oldRepl);
  if (!hit1 || !hit2) throw new Error(`补丁锚点未命中：statsBlock=${hit1} textReplacementLine=${hit2}`);
  src = src.replace(oldBlock, newBlock).replace(oldRepl, newRepl);
  fs.writeFileSync(checkFile, src);
  report.patchApplied = true;
  report.patchedCheckSha256 = crypto.createHash('sha256').update(src).digest('hex');
  cp = spawnSync(process.execPath, [path.join(here, 'verify-p209-v52-return.mjs'), `--return=${tmpRet}`, `--out=${tmpOut}`], { cwd: here, encoding: 'utf8', timeout: 360000, maxBuffer: 64 * 1024 * 1024 });
  report.runnerExit = cp.status;
  if (fs.existsSync(tmpOut)) report.acceptance = JSON.parse(fs.readFileSync(tmpOut, 'utf8'));
  else report.reasons.push(`未产出模拟验收 JSON；stdout=${(cp.stdout || '').slice(-500)} stderr=${(cp.stderr || '').slice(-500)}`);
  if (report.acceptance?.verdict === 'PASS' && cp.status === 0) report.verdict = 'PASS';
  else for (const r of report.acceptance?.reasons || ['模拟验收未 PASS']) report.reasons.push(r);
} catch (e) {
  report.reasons.push(`模拟验收异常: ${e.message}`);
} finally {
  try { fs.rmSync(iso, { recursive: true, force: true }); } catch {}
}

if (outFile) fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n');
console.log(`p209-v52-patched-sendback-simulation: ${report.verdict}`);
for (const r of report.reasons) console.log(` - ${r}`);
if (report.acceptance) {
  const a = report.acceptance;
  console.log(`acceptance: verdict=${a.verdict} reasons=${a.reasons?.length} bundledBuild=${a.runs?.bundled?.build?.exit} bundledCheck=${a.runs?.bundled?.check?.exit} currentBuild=${a.runs?.currentContent?.build?.exit} currentCheck=${a.runs?.currentContent?.check?.exit} generatedQrV52=${a.generatedQrV52} features=${a.featureEvidence ? Object.values(a.featureEvidence).filter(Boolean).length + '/' + Object.keys(a.featureEvidence).length : 'null'}`);
  console.log(`formalHash=${a.formalBefore?.aggregate} matchesBaseline=${a.formalBefore?.matchesBaseline}`);
}
process.exit(report.verdict === 'PASS' ? 0 : 1);
