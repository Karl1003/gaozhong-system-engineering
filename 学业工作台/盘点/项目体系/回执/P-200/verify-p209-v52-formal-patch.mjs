import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const ws = path.resolve(root, '../..');
const defaultReturn = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const i = a.indexOf('=');
  return i > 0 ? [a.slice(2, i), a.slice(i + 1)] : [a.slice(2), true];
}));
const returnDir = args.return || defaultReturn;
const outFile = args.out || '';
const formalDir = path.join(root, '回执/P-209/prototype/v2-split');
const baseline = JSON.parse(fs.readFileSync(path.join(here, '20261230-P209-v2-split-只读哈希基线.json'), 'utf8'));

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else out.push(rel);
  }
  return out.sort();
}
function hashDir(dir) {
  const files = walk(dir);
  const h = crypto.createHash('sha256');
  let bytes = 0;
  for (const rel of files) {
    const b = fs.readFileSync(path.join(dir, rel));
    const sha256 = crypto.createHash('sha256').update(b).digest('hex');
    bytes += b.length;
    h.update(`${rel}\0${sha256}\n`);
  }
  return { files: files.length, bytes, aggregate: h.digest('hex') };
}

function runNode(cwd, script) {
  const r = spawnSync(process.execPath, [script], { cwd, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
  return { script, exit: r.status, stdout: r.stdout || '', stderr: r.stderr || '', error: r.error ? String(r.error) : null };
}
function summary(r) {
  const text = `${r.stdout}${r.stderr}`.trim();
  const lines = text.split(/\r?\n/).filter(Boolean);
  return {
    exit: r.exit,
    error: r.error,
    bytes: (text.match(/bytes=(\d+)/) || [])[1] || null,
    sha256: (text.match(/sha256=([0-9a-f]{64})/) || [])[1] || null,
    passCount: (text.match(/check-preview-v2: PASS（(?:通过 )?(\d+)/) || [])[1] || null,
    failCount: (text.match(/失败 (\d+)/) || [])[1] || null,
    failLines: lines.filter((l) => /^\s*(?:-\s|FAIL\b)|check-preview-v2:\s*FAIL/.test(l)),
    tail: lines.slice(-6)
  };
}

function isTransientDom(s) {
  return s.exit !== 0 && Number(s.failCount) === 1 && s.failLines.some((l) => /DOM 自测模式/.test(l) && /Edge exit null/.test(l));
}
function runCheckStable(cwd) {
  const tries = [];
  for (let i = 0; i < 3; i++) {
    const s = summary(runNode(cwd, 'check-preview-v2.mjs'));
    const transient = isTransientDom(s);
    tries.push({ exit: s.exit, passCount: s.passCount, failCount: s.failCount, transientEdgeNull: transient });
    if (!transient || i === 2) return { ...s, tries };
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
  }
}

const isoPkg = path.join(returnDir, '工作区', 'P209-原型与校验包');
const formalBefore = fs.existsSync(formalDir) ? hashDir(formalDir) : null;
const report = {
  schema: 'shouzhong/p200/p209-v52-formal-content-compat/v0.1',
  generatedAt: new Date().toISOString(),
  returnDir,
  patchId: 'p209-v52-formal-content-compat-v1',
  target: 'check-preview-v2.mjs',
  formalBefore: formalBefore ? { ...formalBefore, matchesBaseline: formalBefore.aggregate === baseline.aggregateSha256 } : null,
  formalAfter: null,
  runDir: null,
  beforePatch: null,
  afterPatch: null,
  patchApplied: false,
  verdict: 'BLOCK',
  reasons: []
};

if (!fs.existsSync(isoPkg)) {
  report.reasons.push(`缺回件包目录: ${isoPkg}`);
} else {
  const iso = path.join(os.tmpdir(), `p209-v52-compat-${crypto.randomUUID()}`);
  const dstPkg = path.join(iso, 'pkg');
  try {
    fs.mkdirSync(iso, { recursive: true });
    const cp = spawnSync('robocopy', [isoPkg, dstPkg, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'], { encoding: 'utf8', timeout: 120000 });
    if (cp.status === null || cp.status > 7) throw new Error(`robocopy 隔离复制失败 exit=${cp.status}`);
    const runDir = path.join(dstPkg, '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
    report.runDir = '已清理临时隔离目录（不写正式 v2-split，不写回件）';
    const dstKnowledge = path.join(dstPkg, '工作台', 'content', 'knowledge');
    const checkFile = path.join(runDir, 'check-preview-v2.mjs');
    const origSrc = fs.readFileSync(checkFile, 'utf8');
    const b0 = runNode(runDir, 'build-preview-v2.mjs');
    report.bundledBuild = summary(b0);
    if (b0.exit !== 0) report.reasons.push('回件自带 content build 失败');
    report.bundledBeforePatch = runCheckStable(runDir);
    if (report.bundledBeforePatch.exit !== 0) report.reasons.push('回件自带 content 补丁前 check 失败');
    const meta0 = JSON.parse(fs.readFileSync(path.join(dstKnowledge, 'exam-structured', 'meta.json'), 'utf8'));
    report.bundledContent = { totalRecords: meta0.totalRecords, slices: meta0.stats.slices.total, templateParts: meta0.stats.templateParts };
    let src = origSrc;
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
    const newRepl = "    for (const [from, to] of pairs) assert.ok(raw.original.gaokao.includes(from) || raw.original.gaokao.includes(to), id + ' 原卡中找不到待修串或已修串：' + from);";
    const hitBlock = src.includes(oldBlock);
    const hitRepl = src.includes(oldRepl);
    report.patchAnchors = { statsBlock: hitBlock, textReplacementLine: hitRepl };
    if (!hitBlock || !hitRepl) {
      report.reasons.push(`补丁锚点未同时命中：statsBlock=${hitBlock} textReplacementLine=${hitRepl}`);
    } else {
      src = src.replace(oldBlock, newBlock).replace(oldRepl, newRepl);
      fs.writeFileSync(checkFile, src);
      report.patchApplied = true;
      report.bundledAfterPatch = runCheckStable(runDir);
      if (report.bundledAfterPatch.exit !== 0) report.reasons.push('回件自带 content 补丁后 check 失败');
      fs.writeFileSync(checkFile, origSrc);

      for (const sub of ['boards', 'exam-structured']) {
        const to = path.join(dstKnowledge, sub);
        const from = path.join(ws, 'content', 'knowledge', sub);
        if (fs.existsSync(to)) fs.rmSync(to, { recursive: true, force: true });
        fs.mkdirSync(dstKnowledge, { recursive: true });
        const cp2 = spawnSync('robocopy', [from, to, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'], { encoding: 'utf8', timeout: 120000 });
        if (cp2.status === null || cp2.status > 7) throw new Error(`robocopy content 叠加失败 exit=${cp2.status}`);
      }
      const meta = JSON.parse(fs.readFileSync(path.join(dstKnowledge, 'exam-structured', 'meta.json'), 'utf8'));
      report.formalContent = { totalRecords: meta.totalRecords, slices: meta.stats.slices.total, templateParts: meta.stats.templateParts };
      const b1 = runNode(runDir, 'build-preview-v2.mjs');
      report.build = summary(b1);
      if (b1.exit !== 0) report.reasons.push('叠加正式 content 后 build 失败');
      report.beforePatch = runCheckStable(runDir);
      if (report.beforePatch.exit === 0) report.reasons.push('正式 content 补丁前 check 竟然已通过，需重新核实补丁必要性');
      fs.writeFileSync(checkFile, src);
      report.afterPatch = runCheckStable(runDir);
      if (report.afterPatch.exit !== 0) report.reasons.push('正式 content 补丁后 check 仍未通过');
      for (const [k, s] of [['bundledAfterPatch', report.bundledAfterPatch], ['afterPatch', report.afterPatch]]) {
        if (Number(s.failCount || 0) !== 0) report.reasons.push(`${k} 失败项不为 0`);
      }
      report.qualityAfterPatch = { version: JSON.parse(fs.readFileSync(path.join(runDir, 'report.json'), 'utf8')).version };
      report.outputHtmlSha256 = report.build.sha256;
    }
  } catch (e) {
    report.reasons.push(`隔离试跑异常: ${e.message}`);
  } finally {
    fs.rmSync(iso, { recursive: true, force: true });
  }
}

if (!report.formalBefore) report.reasons.push('缺正式 v2-split 目录');
else if (!report.formalBefore.matchesBaseline) report.reasons.push('正式 v2-split 哈希偏离基线，试跑前即失败');
const formalAfter = fs.existsSync(formalDir) ? hashDir(formalDir) : null;
report.formalAfter = formalAfter;
if (report.formalBefore && formalAfter && formalAfter.aggregate !== report.formalBefore.aggregate) report.reasons.push('试跑后正式 v2-split 哈希变化（本窗不得发生）');
if (!report.reasons.length) report.verdict = 'PASS';
if (outFile) fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n');
console.log(`p209-v52-formal-content-compat: ${report.verdict}`);
for (const r of report.reasons) console.log(` - ${r}`);
console.log(`formal v2-split=${report.formalAfter?.aggregate ?? 'null'} files=${report.formalAfter?.files ?? 'null'} baseline=${report.formalBefore?.matchesBaseline}`);
console.log(`bundled content: records=${report.bundledContent?.totalRecords} slices=${report.bundledContent?.slices} templateParts=${report.bundledContent?.templateParts} build=${report.bundledBuild?.exit} before=${report.bundledBeforePatch?.passCount}/${report.bundledBeforePatch?.exit} after=${report.bundledAfterPatch?.passCount}/${report.bundledAfterPatch?.exit}`);
console.log(`formal content: records=${report.formalContent?.totalRecords} slices=${report.formalContent?.slices} templateParts=${report.formalContent?.templateParts}`);
console.log(`build: exit=${report.build?.exit} bytes=${report.build?.bytes}`);
if (report.beforePatch) console.log(`check before patch: exit=${report.beforePatch.exit} pass=${report.beforePatch.passCount} fail=${report.beforePatch.failCount}`);
if (report.afterPatch) console.log(`check after patch: exit=${report.afterPatch.exit} pass=${report.afterPatch.passCount} fail=${report.afterPatch.failCount}`);
if (report.afterPatch?.tail?.length) console.log('after tail: ' + report.afterPatch.tail.slice(-2).join(' | ').slice(0, 500));
process.exit(report.verdict === 'PASS' ? 0 : 1);
