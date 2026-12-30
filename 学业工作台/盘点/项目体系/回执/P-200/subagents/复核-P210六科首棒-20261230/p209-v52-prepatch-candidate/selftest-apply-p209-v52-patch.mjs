#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APPLIER = path.join(HERE, 'apply-p209-v52-content-patch.mjs');
const CAND_RETURN = path.join(HERE, '回件');
const OFFICIAL_RETURN = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const FORMAL_V2 = path.resolve(HERE, '..', '..', '..', '..', 'P-209', 'prototype', 'v2-split');
const REL_CHECK = path.join('工作区', 'P209-原型与校验包', '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split', 'check-preview-v2.mjs');
const WORK = path.join(HERE, 'selftest-work');
const REPORT = path.join(HERE, 'selftest-report.json');
const EXPECTED_OFFICIAL_AGG = 'fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c';
const EXPECTED_CAND_AGG = '83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668';
const EXPECTED_V2_AGG = '1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962';
const EXPECTED_CHECK_SHA = 'bc176f8d73b3b3845e88dc7b2fb72c4c771a094a0fcefbba29f9ee9284d8482e';
const EXPECTED_ZIP_SHA = '81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6';
const EXPECTED_FORMAL_V2_AGG = 'b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sha256File = (f) => sha256(fs.readFileSync(f));
const norm = (p) => p.replace(/\\/g, '/');
function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else if (e.isFile()) out.push({ abs: full, rel: norm(path.relative(base, full)) });
  }
  return out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}
function hashDir(dir) {
  const files = walk(dir);
  const h = crypto.createHash('sha256');
  let bytes = 0;
  for (const f of files) {
    const b = fs.readFileSync(f.abs);
    bytes += b.length;
    h.update(`${f.rel}\0${sha256(b)}\n`);
  }
  return { files: files.length, bytes, aggregate: h.digest('hex') };
}
function copyTree(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyTree(s, d);
    else if (e.isFile()) {
      fs.copyFileSync(s, d);
      try {
        const st = fs.statSync(s);
        fs.utimesSync(d, st.atime, st.mtime);
      } catch {}
    }
  }
}
function runApplier(args) {
  const r = spawnSync(process.execPath, [APPLIER, ...args], { encoding: 'utf8', timeout: 600000, maxBuffer: 64 * 1024 * 1024 });
  const text = `${r.stdout || ''}${r.stderr || ''}`.trim();
  return { exitCode: r.status, error: r.error ? String(r.error) : null, stdout: r.stdout || '', stderr: r.stderr || '', tail: text.split(/\r?\n/).filter(Boolean).slice(-16) };
}
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function countTempPrefix(prefix) {
  const base = process.env.TEMP || process.env.TMP || os.tmpdir();
  try {
    return fs.readdirSync(base).filter((n) => n.startsWith(prefix)).length;
  } catch {
    return -1;
  }
}

const startedAt = new Date().toISOString();
const checks = [];
function check(name, cond, detail) {
  const ok = !!cond;
  checks.push({ name, ok, detail: detail === undefined ? '' : String(detail) });
  if (!ok) throw new Error('CHECK_FAILED: ' + name + (detail !== undefined ? ' | ' + detail : ''));
}

const report = {
  schema: 'shouzhong/p200/p209-v52-patch-apply-selftest/v1',
  generatedAt: startedAt,
  verdict: 'FAIL',
  exitCode: 1,
  workDir: WORK,
  inputs: {
    official: OFFICIAL_RETURN,
    candidate: CAND_RETURN,
    formalV2: FORMAL_V2
  },
  before: null,
  after: null,
  runs: {},
  rollbackTest: null,
  tempCleanup: { prefixes: ['p209-v52-verify-', 'p209-v52-apply-'], before: null, after: null, workDirCleaned: false, stagingLeftovers: [] },
  checks
};
let exitCode = 1;

try {
  if (!fs.existsSync(APPLIER)) throw new Error('缺少 applier: ' + APPLIER);
  if (fs.existsSync(WORK)) fs.rmSync(WORK, { recursive: true, force: true });
  fs.mkdirSync(WORK, { recursive: true });

  report.before = {
    official: hashDir(OFFICIAL_RETURN),
    candidate: hashDir(CAND_RETURN),
    formalV2: hashDir(FORMAL_V2)
  };
  report.tempCleanup.before = {
    verify: countTempPrefix('p209-v52-verify-'),
    apply: countTempPrefix('p209-v52-apply-')
  };
  check('官方回件输入哈希为既定 123 文件基线', report.before.official.files === 123 && report.before.official.aggregate === EXPECTED_OFFICIAL_AGG, JSON.stringify(report.before.official));
  check('已存候选回件哈希为既定 123 文件基线', report.before.candidate.files === 123 && report.before.candidate.aggregate === EXPECTED_CAND_AGG, JSON.stringify(report.before.candidate));
  check('正式 v2-split 哈希为既定 45 文件基线', report.before.formalV2.files === 45 && report.before.formalV2.aggregate === EXPECTED_FORMAL_V2_AGG, JSON.stringify(report.before.formalV2));

  const outOfficial = path.join(WORK, 'out-official');
  const rep1Path = path.join(WORK, 'run1-report.json');
  const rep2Path = path.join(WORK, 'run2-report.json');
  const rep3Path = path.join(WORK, 'run3-report.json');
  const r1 = runApplier([`--input=${OFFICIAL_RETURN}`, `--out=${outOfficial}`, `--report=${rep1Path}`]);
  const rep1 = fs.existsSync(rep1Path) ? readJson(rep1Path) : null;
  report.runs.officialFirst = { command: ['--input=<official>', `--out=${outOfficial}`, `--report=${rep1Path}`], exitCode: r1.exitCode, tail: r1.tail, verdict: rep1 && rep1.verdict, patch: rep1 && rep1.patch, zip: rep1 && rep1.zip, verify: rep1 && rep1.verify && { verdict: rep1.verify.verdict, exitCode: rep1.verify.exitCode, reasons: rep1.verify.reasons, attempts: rep1.verify.attempts, retried: rep1.verify.retried, oldContentExit: rep1.verify.oldContent && [rep1.verify.oldContent.build.exit, rep1.verify.oldContent.check.exit], officialContentExit: rep1.verify.officialContent && [rep1.verify.officialContent.build.exit, rep1.verify.officialContent.check.exit] }, output: rep1 && rep1.output, inputUnchanged: rep1 && rep1.inputUnchanged };
  check('Run1 官方输入 exit 0 / PASS / patch=applied', r1.exitCode === 0 && rep1 && rep1.verdict === 'PASS' && rep1.patch.action === 'applied', JSON.stringify({ exit: r1.exitCode, verdict: rep1 && rep1.verdict, action: rep1 && rep1.patch && rep1.patch.action, tail: r1.tail }));
  check('Run1 输出回件聚合=既定候选 83f005… / v2=1f4d6f… / check=bc176f… / zip=81fe24…', rep1.output.hash.files === 123 && rep1.output.hash.aggregate === EXPECTED_CAND_AGG && rep1.output.v2Split.files === 46 && rep1.output.v2Split.aggregate === EXPECTED_V2_AGG && rep1.output.checkSha256 === EXPECTED_CHECK_SHA && rep1.zip.entryCount === 46 && rep1.zip.entriesAllMatchV2Split === true && rep1.zip.sha256 === EXPECTED_ZIP_SHA, JSON.stringify({ output: rep1.output.hash, v2: rep1.output.v2Split, check: rep1.output.checkSha256, zip: rep1.zip.sha256 }));
  check('Run1 verify PASS 且旧/正式 content 两套 build/check 均 exit 0', rep1.verify.verdict === 'PASS' && rep1.verify.exitCode === 0 && rep1.verify.reasons.length === 0 && rep1.verify.oldContent && rep1.verify.oldContent.build.exit === 0 && rep1.verify.oldContent.check.exit === 0 && rep1.verify.officialContent && rep1.verify.officialContent.build.exit === 0 && rep1.verify.officialContent.check.exit === 0, JSON.stringify({ attempts: rep1.verify.attempts.map((a) => ({ attempt: a.attempt, exit: a.exitCode, verdict: a.verdict, reasons: a.reasons })) }));
  check('Run1 输入回件哈希未变', rep1.inputUnchanged === true && rep1.inputAfter.aggregate === EXPECTED_OFFICIAL_AGG, JSON.stringify(rep1.inputAfter));

  const r2 = runApplier([`--input=${OFFICIAL_RETURN}`, `--out=${outOfficial}`, `--report=${rep2Path}`]);
  const rep2 = fs.existsSync(rep2Path) ? readJson(rep2Path) : null;
  report.runs.officialSecond = { command: ['--input=<official>', `--out=${outOfficial}`, `--report=${rep2Path}`], exitCode: r2.exitCode, tail: r2.tail, verdict: rep2 && rep2.verdict, patch: rep2 && rep2.patch, zip: rep2 && rep2.zip, verify: rep2 && rep2.verify && { verdict: rep2.verify.verdict, exitCode: rep2.verify.exitCode, reasons: rep2.verify.reasons, attempts: rep2.verify.attempts, retried: rep2.verify.retried }, output: rep2 && rep2.output, inputUnchanged: rep2 && rep2.inputUnchanged };
  check('Run2 同一输出目录 exit 0 / PASS / patch=skipped-already-patched（不重复替换）', r2.exitCode === 0 && rep2 && rep2.verdict === 'PASS' && rep2.patch.action === 'skipped-already-patched' && rep2.patch.changedByThisRun === false && rep2.patch.beforeSha256 === rep2.patch.afterSha256, JSON.stringify({ exit: r2.exitCode, verdict: rep2 && rep2.verdict, action: rep2 && rep2.patch && rep2.patch.action, tail: r2.tail }));
  check('Run2 输出聚合/zip 哈希与 Run1 相同且 verify PASS', rep2.output.hash.aggregate === rep1.output.hash.aggregate && rep2.output.v2Split.aggregate === rep1.output.v2Split.aggregate && rep2.output.checkSha256 === rep1.output.checkSha256 && rep2.zip.sha256 === rep1.zip.sha256 && rep2.verify.verdict === 'PASS' && rep2.verify.exitCode === 0 && rep2.verify.reasons.length === 0, JSON.stringify({ outputSame: rep2.output.hash.aggregate === rep1.output.hash.aggregate, zipSame: rep2.zip.sha256 === rep1.zip.sha256 }));

  const outCandidate = path.join(WORK, 'out-candidate');
  const r3 = runApplier([`--input=${CAND_RETURN}`, `--out=${outCandidate}`, `--report=${rep3Path}`]);
  const rep3 = fs.existsSync(rep3Path) ? readJson(rep3Path) : null;
  report.runs.candidateInput = { command: ['--input=<candidate>', `--out=${outCandidate}`, `--report=${rep3Path}`], exitCode: r3.exitCode, tail: r3.tail, verdict: rep3 && rep3.verdict, patch: rep3 && rep3.patch, zip: rep3 && rep3.zip, verify: rep3 && rep3.verify && { verdict: rep3.verify.verdict, exitCode: rep3.verify.exitCode, reasons: rep3.verify.reasons, attempts: rep3.verify.attempts, retried: rep3.verify.retried }, output: rep3 && rep3.output, inputUnchanged: rep3 && rep3.inputUnchanged };
  check('Run3 已存候选回件输入 exit 0 / PASS / patch=skipped-already-patched', r3.exitCode === 0 && rep3 && rep3.verdict === 'PASS' && rep3.patch.action === 'skipped-already-patched' && rep3.patch.changedByThisRun === false, JSON.stringify({ exit: r3.exitCode, verdict: rep3 && rep3.verdict, action: rep3 && rep3.patch && rep3.patch.action, tail: r3.tail }));
  check('Run3 输出与既定候选回件/zip 哈希一致且 verify PASS', rep3.output.hash.aggregate === EXPECTED_CAND_AGG && rep3.output.v2Split.aggregate === EXPECTED_V2_AGG && rep3.zip.sha256 === EXPECTED_ZIP_SHA && rep3.verify.verdict === 'PASS' && rep3.verify.exitCode === 0 && rep3.verify.reasons.length === 0, JSON.stringify({ output: rep3.output.hash, zip: rep3.zip.sha256 }));
  check('Run3 候选回件输入哈希未变', rep3.inputUnchanged === true && rep3.inputAfter.aggregate === EXPECTED_CAND_AGG, JSON.stringify(rep3.inputAfter));

  const badInput = path.join(WORK, 'bad-input');
  copyTree(OFFICIAL_RETURN, badInput);
  const badCheck = path.join(badInput, REL_CHECK);
  let badSrc = fs.readFileSync(badCheck, 'utf8');
  const anchor = 'check(\'源统计与 meta 一致：7934 切片 / 1802 模板段 / 最长 118 / 超 120=0 / stepsMissing=13 / examplesMissing=192\', () => {';
  if (!badSrc.includes(anchor)) throw new Error('坏输入构造失败：找不到 anchor');
  badSrc = badSrc.replace(anchor, anchor.replace('7934 切片', '7935 切片'));
  fs.writeFileSync(badCheck, badSrc, 'utf8');
  const outHashBeforeRollback = hashDir(outOfficial);
  const badBefore = hashDir(badInput);
  const rollbackReportPath = path.join(WORK, 'rollback-report.json');
  const r4 = runApplier([`--input=${badInput}`, `--out=${outOfficial}`, `--report=${rollbackReportPath}`, '--force']);
  const rep4 = fs.existsSync(rollbackReportPath) ? readJson(rollbackReportPath) : null;
  const outHashAfterRollback = hashDir(outOfficial);
  const stagingLeftovers = fs.readdirSync(WORK).filter((n) => n.includes('.staging-') || n.includes('.backup-'));
  report.rollbackTest = {
    command: ['--input=<bad-anchor-copy>', `--out=${outOfficial}`, `--report=${rollbackReportPath}`, '--force'],
    exitCode: r4.exitCode,
    verdict: rep4 && rep4.verdict,
    error: rep4 && rep4.error ? rep4.error.split('\n')[0] : null,
    rollback: rep4 && rep4.rollback,
    outputUnchangedBeforeAfter: outHashBeforeRollback.aggregate === outHashAfterRollback.aggregate,
    outputHashBefore: outHashBeforeRollback,
    outputHashAfter: outHashAfterRollback,
    badInputUnchanged: rep4 && rep4.inputUnchanged === true && rep4.inputAfter && rep4.inputAfter.aggregate === badBefore.aggregate,
    stagingLeftovers,
    stdoutTail: r4.tail
  };
  check('失败回滚测试：坏锚点 copy 应用失败（exit 1 / FAIL）', r4.exitCode === 1 && rep4 && rep4.verdict === 'FAIL' && /补丁锚点状态异常/.test(rep4.error || ''), JSON.stringify({ exit: r4.exitCode, verdict: rep4 && rep4.verdict, error: rep4 && rep4.error && rep4.error.split('\n')[0] }));
  check('失败回滚测试：既有输出目录哈希未变、staging 已清理、无 staging 残留', outHashBeforeRollback.aggregate === outHashAfterRollback.aggregate && outHashAfterRollback.aggregate === EXPECTED_CAND_AGG && rep4.rollback.stagingCleaned === true && rep4.rollback.restored === true && stagingLeftovers.length === 0 && rep4.inputUnchanged === true, JSON.stringify({ outputSame: outHashBeforeRollback.aggregate === outHashAfterRollback.aggregate, rollback: rep4.rollback, stagingLeftovers }));

  report.after = {
    official: hashDir(OFFICIAL_RETURN),
    candidate: hashDir(CAND_RETURN),
    formalV2: hashDir(FORMAL_V2)
  };
  check('官方回件目录前后哈希零变化', report.after.official.aggregate === report.before.official.aggregate && report.after.official.files === 123, JSON.stringify(report.after.official));
  check('已存候选回件目录前后哈希零变化', report.after.candidate.aggregate === report.before.candidate.aggregate, JSON.stringify(report.after.candidate));
  check('正式 v2-split 前后哈希零变化', report.after.formalV2.aggregate === report.before.formalV2.aggregate, JSON.stringify(report.after.formalV2));

  fs.rmSync(WORK, { recursive: true, force: true });
  report.tempCleanup.workDirCleaned = !fs.existsSync(WORK);
  report.tempCleanup.after = {
    verify: countTempPrefix('p209-v52-verify-'),
    apply: countTempPrefix('p209-v52-apply-')
  };
  check('自测工作目录已清理', report.tempCleanup.workDirCleaned === true, WORK);
  check('verify/apply 临时目录无新增残留', report.tempCleanup.after.verify <= report.tempCleanup.before.verify && report.tempCleanup.after.apply <= report.tempCleanup.before.apply, JSON.stringify(report.tempCleanup));

  report.verdict = checks.every((c) => c.ok) ? 'PASS' : 'FAIL';
  report.exitCode = report.verdict === 'PASS' ? 0 : 1;
  report.generatedAt = new Date().toISOString();
  report.checks = checks;
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log('p209-v52-patch-apply-selftest: ' + report.verdict);
  console.log(` officialHash=${report.after.official.aggregate} unchanged=${report.after.official.aggregate === report.before.official.aggregate}`);
  console.log(` run1=${report.runs.officialFirst.verdict} action=${report.runs.officialFirst.patch?.action} output=${report.runs.officialFirst.output?.hash.aggregate} zip=${report.runs.officialFirst.zip?.sha256} verifyAttempts=${report.runs.officialFirst.verify?.attempts?.length}`);
  console.log(` run2=${report.runs.officialSecond.verdict} action=${report.runs.officialSecond.patch?.action} output=${report.runs.officialSecond.output?.hash.aggregate} zip=${report.runs.officialSecond.zip?.sha256} verifyAttempts=${report.runs.officialSecond.verify?.attempts?.length}`);
  console.log(` run3=${report.runs.candidateInput.verdict} action=${report.runs.candidateInput.patch?.action} output=${report.runs.candidateInput.output?.hash.aggregate} zip=${report.runs.candidateInput.zip?.sha256} verifyAttempts=${report.runs.candidateInput.verify?.attempts?.length}`);
  console.log(` rollback=${report.rollbackTest.exitCode} outputUnchanged=${report.rollbackTest.outputUnchangedBeforeAfter} stagingLeftovers=${report.rollbackTest.stagingLeftovers.length}`);
  console.log(` tempCleaned=${report.tempCleanup.workDirCleaned} verifyTempDelta=${report.tempCleanup.after.verify - report.tempCleanup.before.verify} applyTempDelta=${report.tempCleanup.after.apply - report.tempCleanup.before.apply}`);
  console.log(` checks=${checks.filter((c) => c.ok).length}/${checks.length}`);
  console.log(' exit=0');
  exitCode = 0;
} catch (err) {
  try {
    if (fs.existsSync(WORK)) fs.rmSync(WORK, { recursive: true, force: true });
    report.tempCleanup.workDirCleaned = !fs.existsSync(WORK);
    report.tempCleanup.after = { verify: countTempPrefix('p209-v52-verify-'), apply: countTempPrefix('p209-v52-apply-') };
    report.after = {
      official: hashDir(OFFICIAL_RETURN),
      candidate: hashDir(CAND_RETURN),
      formalV2: hashDir(FORMAL_V2)
    };
  } catch {}
  report.verdict = 'FAIL';
  report.exitCode = 1;
  report.error = String(err && err.stack ? err.stack : err);
  report.generatedAt = new Date().toISOString();
  report.checks = checks;
  try { fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', 'utf8'); } catch {}
  console.error('p209-v52-patch-apply-selftest: FAIL');
  console.error(String(err && err.message ? err.message : err));
  console.error(` report=${REPORT}`);
  exitCode = 1;
}
process.exit(exitCode);
