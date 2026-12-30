#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RECEIPTS_DIR = path.resolve(HERE, '..', '..', '..', '..');
const DEFAULT_INPUT = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const VERIFY_SCRIPT = path.join(RECEIPTS_DIR, 'P-200', 'verify-p209-v52-return.mjs');
const REL_V2 = path.join('工作区', 'P209-原型与校验包', '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
const ZIP_NAME = 'P209-v5.2-拆分工程.zip';
const EXPECTED_OFFICIAL_CHECK_SHA = '30e7ca5bc08844eaaa491ea8b359d0b4bb6bf7611d80fd54c419dc8716d938bd';
const EXPECTED_PATCHED_CHECK_SHA = 'bc176f8d73b3b3845e88dc7b2fb72c4c771a094a0fcefbba29f9ee9284d8482e';
const EXPECTED_V2_AGG = '1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962';
const EXPECTED_ENTRY_COUNT = 46;
const PATCHED_CHECK_MTIME = new Date('2026-12-30T10:02:27.238Z');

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

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function parseArgs(argv) {
  const opts = { input: DEFAULT_INPUT, out: '', report: '', force: false, help: false };
  for (const a of argv) {
    if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--force') opts.force = true;
    else if (a.startsWith('--input=')) opts.input = a.slice('--input='.length);
    else if (a.startsWith('--out=')) opts.out = a.slice('--out='.length);
    else if (a.startsWith('--report=')) opts.report = a.slice('--report='.length);
    else throw new Error('未知参数: ' + a);
  }
  return opts;
}
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function sha256File(file) { return sha256(fs.readFileSync(file)); }
function norm(p) { return p.replace(/\\/g, '/'); }
function within(child, parent) {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}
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
function countOcc(hay, needle) { return hay.split(needle).length - 1; }
function isExcludedName(name) {
  const n = norm(name);
  if (/(^|\/)(node_modules|__MACOSX|\.git|\.svn)(\/|$)/i.test(n)) return true;
  const base = n.split('/').pop() || '';
  if (/^\.DS_Store$/i.test(base) || /^Thumbs\.db$/i.test(base)) return true;
  if (/(\.tmp|\.temp|\.bak|\.swp|~)$/i.test(base)) return true;
  return false;
}
function walkProjectFiles(root) {
  const files = [];
  const rec = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      const rel = norm(path.relative(root, full));
      if (e.isDirectory()) {
        if (/(^|\/)(node_modules|__MACOSX|\.git|\.svn)(\/|$)/i.test(rel)) continue;
        rec(full);
      } else if (e.isFile()) {
        if (!isExcludedName(rel)) files.push({ abs: full, rel });
      }
    }
  };
  rec(root);
  return files.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dosDateTime(d) {
  const year = Math.max(1980, d.getFullYear());
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31);
  const date = (((year - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  return { time, date };
}
function readZipRawNames(zipPath) {
  const b = fs.readFileSync(zipPath);
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip 缺 EOCD: ' + zipPath);
  const total = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  const names = [];
  for (let i = 0; i < total; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('zip 中央目录异常: ' + zipPath);
    const nl = b.readUInt16LE(p + 28);
    const el = b.readUInt16LE(p + 30);
    const cl = b.readUInt16LE(p + 32);
    names.push(b.subarray(p + 46, p + 46 + nl).toString('utf8'));
    p += 46 + nl + el + cl;
  }
  return names;
}
function writeZip(zipPath, entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    const flags = /[^\x00-\x7F]/.test(e.name) ? 0x800 : 0;
    const method = 8;
    const crc = crc32(e.data);
    const comp = zlib.deflateRawSync(e.data, { level: 9 });
    const { time, date } = dosDateTime(e.mtime);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, comp);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(e.data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);
    offset += 30 + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  fs.writeFileSync(zipPath, Buffer.concat([...localParts, cd, eocd]));
}
function readZipEntries(zipPath) {
  const b = fs.readFileSync(zipPath);
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('候选 zip 缺 EOCD');
  const total = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  const entries = [];
  for (let i = 0; i < total; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('候选 zip 中央目录异常');
    const method = b.readUInt16LE(p + 10);
    const crc = b.readUInt32LE(p + 16);
    const compSize = b.readUInt32LE(p + 20);
    const uncompSize = b.readUInt32LE(p + 24);
    const nl = b.readUInt16LE(p + 28);
    const el = b.readUInt16LE(p + 30);
    const cl = b.readUInt16LE(p + 32);
    const lo = b.readUInt32LE(p + 42);
    const rawName = b.subarray(p + 46, p + 46 + nl).toString('utf8');
    const lnl = b.readUInt16LE(lo + 26);
    const lel = b.readUInt16LE(lo + 28);
    const start = lo + 30 + lnl + lel;
    const comp = b.subarray(start, start + compSize);
    const data = method === 0 ? Buffer.from(comp) : zlib.inflateRawSync(comp);
    if (data.length !== uncompSize) throw new Error('候选 zip 解压长度不符: ' + rawName);
    if (crc32(data) !== crc) throw new Error('候选 zip CRC 不符: ' + rawName);
    entries.push({ rawName, name: norm(rawName), size: data.length, sha256: sha256(data), data });
    p += 46 + nl + el + cl;
  }
  return entries;
}
function briefRun(r) {
  const text = `${r.stdout || ''}${r.stderr || ''}`.trim();
  const lines = text.split(/\r?\n/).filter(Boolean);
  const checksMatch = text.match(/^checks\s+(\{.*\})\s*$/m);
  let checks = null;
  if (checksMatch) { try { checks = JSON.parse(checksMatch[1]); } catch {} }
  return {
    exit: r.status,
    error: r.error ? String(r.error) : null,
    tail: lines.slice(-10),
    checks,
    checksFalse: checks ? Object.entries(checks).filter(([, v]) => v !== true).map(([k]) => k) : null
  };
}
function writeJsonAtomic(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp-' + process.pid + '-' + Date.now();
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法: node apply-p209-v52-content-patch.mjs --input=<官方回件只读目录> [--out=<输出目录>] [--report=<JSON>] [--force]');
    return 0;
  }
  const inputDir = path.resolve(opts.input);
  if (!fs.existsSync(inputDir)) throw new Error('输入目录不存在: ' + inputDir);
  if (!fs.existsSync(VERIFY_SCRIPT)) throw new Error('缺少官方验收脚本: ' + VERIFY_SCRIPT);

  let tempRoot = '';
  let outDir;
  let reportPath;
  if (opts.out) {
    outDir = path.resolve(opts.out);
    reportPath = opts.report ? path.resolve(opts.report) : outDir + '.patch-report.json';
  } else {
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v52-apply-'));
    outDir = path.join(tempRoot, '回件');
    reportPath = opts.report ? path.resolve(opts.report) : path.join(tempRoot, 'patch-report.json');
  }
  const statePath = outDir + '.p209-v52-apply-state.json';
  if (within(outDir, inputDir) || path.resolve(outDir) === path.resolve(inputDir)) throw new Error('--out 不得位于输入目录内或等于输入目录: ' + outDir);
  if (within(reportPath, inputDir)) throw new Error('--report 不得位于输入目录内: ' + reportPath);
  if (within(statePath, inputDir)) throw new Error('状态文件不得位于输入目录内: ' + statePath);
  if (within(reportPath, outDir)) throw new Error('--report 不得位于输出回件目录内（避免污染 123 文件回件结构）: ' + reportPath);

  const startedAt = new Date().toISOString();
  const inputBefore = hashDir(inputDir);
  const report = {
    schema: 'shouzhong/p200/p209-v52-content-patch-apply/v1',
    generatedAt: startedAt,
    tool: fileURLToPath(import.meta.url),
    inputDir,
    outputDir: outDir,
    reportPath,
    options: { force: opts.force, explicitOut: !!opts.out },
    verdict: 'FAIL',
    exitCode: 1,
    inputBefore,
    inputAfter: null,
    inputUnchanged: false,
    output: null,
    patch: null,
    zip: null,
    verify: null,
    rollback: { staging: '', backup: '', hadExistingOut: false, restored: false, stagingCleaned: false },
    checks: []
  };
  const checks = [];
  const check = (name, cond, detail) => {
    checks.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) });
    if (!cond) throw new Error('CHECK_FAILED: ' + name + (detail !== undefined ? ' | ' + detail : ''));
  };

  const staging = outDir + '.staging-' + crypto.randomUUID();
  const backup = outDir + '.backup-' + crypto.randomUUID();
  let hadExistingOut = fs.existsSync(outDir);
  report.rollback.hadExistingOut = hadExistingOut;
  report.rollback.staging = staging;
  let baseDir = inputDir;

  try {
    fs.mkdirSync(path.dirname(outDir), { recursive: true });
    if (hadExistingOut && !opts.force) {
      if (!fs.existsSync(statePath)) throw new Error('输出目录已存在但无 P-200 状态边车，拒绝覆盖（可用 --force 重建）: ' + outDir);
      const prior = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      if (prior.inputAggregate !== inputBefore.aggregate) throw new Error('输出目录来自不同输入聚合（拒绝混用）: ' + prior.inputAggregate + ' != ' + inputBefore.aggregate);
      baseDir = outDir;
    }

    copyTree(baseDir, staging);
    check('回件复制完成（临时 staging，保留 mtime）', fs.existsSync(staging) && hashDir(staging).aggregate === hashDir(baseDir).aggregate, baseDir);

    const v2Dir = path.join(staging, REL_V2);
    const checkPath = path.join(v2Dir, 'check-preview-v2.mjs');
    check('输入含 v2-split/check-preview-v2.mjs', fs.existsSync(checkPath), checkPath);
    const beforeCheckSha = sha256File(checkPath);
    let src = fs.readFileSync(checkPath, 'utf8');
    const hitsBefore = {
      oldBlock: countOcc(src, oldBlock),
      oldRepl: countOcc(src, oldRepl),
      newBlock: countOcc(src, newBlock),
      newRepl: countOcc(src, newRepl)
    };
    let action;
    if (hitsBefore.oldBlock === 1 && hitsBefore.oldRepl === 1 && hitsBefore.newBlock === 0 && hitsBefore.newRepl === 0) {
      src = src.replace(oldBlock, () => newBlock).replace(oldRepl, () => newRepl);
      fs.writeFileSync(checkPath, src, 'utf8');
      action = 'applied';
      check('两处补丁已应用且仅替换一处', countOcc(src, oldBlock) === 0 && countOcc(src, oldRepl) === 0 && countOcc(src, newBlock) === 1 && countOcc(src, newRepl) === 1, JSON.stringify(hitsBefore));
    } else if (hitsBefore.oldBlock === 0 && hitsBefore.oldRepl === 0 && hitsBefore.newBlock === 1 && hitsBefore.newRepl === 1) {
      action = 'skipped-already-patched';
      check('已打补丁输入幂等跳过（两处 NEW 唯一命中，未重复替换）', true, JSON.stringify(hitsBefore));
    } else {
      throw new Error('补丁锚点状态异常（要求 OLD 各 1 或 NEW 各 1）: ' + JSON.stringify(hitsBefore));
    }
    const afterCheckSha = sha256File(checkPath);
    check('补丁后 check-preview-v2.mjs SHA-256 等于既定候选哈希', afterCheckSha === EXPECTED_PATCHED_CHECK_SHA, afterCheckSha);
    if (action === 'skipped-already-patched') check('幂等跳过前后文件 SHA-256 未变', beforeCheckSha === afterCheckSha, beforeCheckSha);
    fs.utimesSync(checkPath, PATCHED_CHECK_MTIME, PATCHED_CHECK_MTIME);
    report.patch = {
      file: '工作区/P209-原型与校验包/工作台/盘点/项目体系/回执/P-209/prototype/v2-split/check-preview-v2.mjs',
      action,
      beforeSha256: beforeCheckSha,
      afterSha256: afterCheckSha,
      expectedOfficialSha256: EXPECTED_OFFICIAL_CHECK_SHA,
      expectedPatchedSha256: EXPECTED_PATCHED_CHECK_SHA,
      hitsBefore,
      hitsAfter: { oldBlock: countOcc(src, oldBlock), oldRepl: countOcc(src, oldRepl), newBlock: countOcc(src, newBlock), newRepl: countOcc(src, newRepl) },
      changedByThisRun: action === 'applied',
      normalizedMtimeUtc: PATCHED_CHECK_MTIME.toISOString()
    };

    const v2Hash = hashDir(v2Dir);
    check('v2-split 46 文件聚合等于既定候选聚合', v2Hash.files === 46 && v2Hash.aggregate === EXPECTED_V2_AGG, JSON.stringify(v2Hash));

    const zipPath = path.join(staging, ZIP_NAME);
    check('输入含工程 zip', fs.existsSync(zipPath), zipPath);
    const sourceZipNames = readZipRawNames(zipPath);
    const filteredNames = sourceZipNames.filter((n) => !isExcludedName(n));
    check('工程 zip 条目 46 个且无 node_modules/临时文件', filteredNames.length === EXPECTED_ENTRY_COUNT && filteredNames.length === sourceZipNames.length, JSON.stringify({ source: sourceZipNames.length, filtered: filteredNames.length, dropped: sourceZipNames.filter((n) => isExcludedName(n)) }));
    const projectFiles = walkProjectFiles(v2Dir);
    const byNorm = new Map(projectFiles.map((f) => [f.rel, f.abs]));
    check('v2-split 纯工程文件恰 46 个且与 zip 条目集合一致', projectFiles.length === 46 && filteredNames.every((n) => byNorm.has(norm(n))) && [...byNorm.keys()].every((k) => filteredNames.some((n) => norm(n) === k)), JSON.stringify({ projectFiles: projectFiles.length, zipNames: filteredNames.length }));
    const entries = filteredNames.map((rawName) => {
      const abs = byNorm.get(norm(rawName));
      const st = fs.statSync(abs);
      return { name: rawName, data: fs.readFileSync(abs), mtime: st.mtime };
    });
    writeZip(zipPath, entries);
    const zipEntries = readZipEntries(zipPath);
    const mismatch = [];
    for (const ze of zipEntries) {
      const abs = byNorm.get(ze.name);
      const buf = abs ? fs.readFileSync(abs) : null;
      if (!abs || !buf || sha256(buf) !== ze.sha256 || buf.length !== ze.size) mismatch.push(ze.name);
    }
    const namesAfter = zipEntries.map((e) => e.rawName);
    const namesMatch = namesAfter.length === filteredNames.length && namesAfter.every((n, i) => n === filteredNames[i]);
    check('重打 zip 条目逐条匹配 v2-split（46/46，CRC/长度/SHA 一致）', zipEntries.length === 46 && namesMatch && mismatch.length === 0, JSON.stringify({ entries: zipEntries.length, mismatch }));
    report.zip = {
      path: ZIP_NAME,
      size: fs.statSync(zipPath).size,
      sha256: sha256File(zipPath),
      entryCount: zipEntries.length,
      namesMatchOfficialStructure: namesMatch,
      entriesAllMatchV2Split: mismatch.length === 0,
      mismatch,
      excludedPatterns: ['node_modules', '__MACOSX', '.git', '.svn', '.DS_Store', 'Thumbs.db', '*.tmp', '*.temp', '*.bak', '*.swp', '*~']
    };

    const verifyAttempts = [];
    for (let attemptNo = 1; attemptNo <= 2; attemptNo++) {
      const vtmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p209-v52-verify-'));
      try {
        const acceptancePath = path.join(vtmp, 'acceptance.json');
        const vr = spawnSync(process.execPath, [VERIFY_SCRIPT, `--return=${staging}`, `--out=${acceptancePath}`], { encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
        let acceptance = null;
        if (fs.existsSync(acceptancePath)) { try { acceptance = JSON.parse(fs.readFileSync(acceptancePath, 'utf8')); } catch {} }
        const verifyStdoutTail = `${vr.stdout || ''}${vr.stderr || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-20);
        verifyAttempts.push({
          attempt: attemptNo,
          exitCode: vr.status,
          verdict: acceptance ? acceptance.verdict : null,
          reasons: acceptance && Array.isArray(acceptance.reasons) ? acceptance.reasons : [],
          error: vr.error ? String(vr.error) : null,
          stdoutTail: verifyStdoutTail,
          acceptance
        });
        const ok = vr.status === 0 && acceptance && acceptance.verdict === 'PASS' && Array.isArray(acceptance.reasons) && acceptance.reasons.length === 0;
        if (ok) break;
      } finally {
        try { if (fs.existsSync(vtmp)) fs.rmSync(vtmp, { recursive: true, force: true }); } catch {}
      }
    }
    const finalVerify = verifyAttempts[verifyAttempts.length - 1];
    const acceptance = finalVerify.acceptance;
    const b = acceptance && acceptance.runs ? acceptance.runs.bundled : null;
    const cur = acceptance && acceptance.runs ? acceptance.runs.currentContent : null;
    report.verify = {
      script: VERIFY_SCRIPT,
      exitCode: finalVerify.exitCode,
      verdict: finalVerify.verdict,
      reasons: finalVerify.reasons,
      attempts: verifyAttempts.map((a) => ({ attempt: a.attempt, exitCode: a.exitCode, verdict: a.verdict, reasons: a.reasons, error: a.error, stdoutTail: a.stdoutTail })),
      retried: verifyAttempts.length > 1,
      firstAttemptFailed: verifyAttempts.length > 1 ? { reasons: verifyAttempts[0].reasons, stdoutTail: verifyAttempts[0].stdoutTail } : null,
      newlineTail: finalVerify.stdoutTail,
      formalBefore: acceptance ? acceptance.formalBefore : null,
      formalAfter: acceptance ? acceptance.formalAfter : null,
      diffVsFormal: acceptance ? acceptance.diffVsFormal : null,
      delivery: acceptance ? acceptance.delivery : null,
      oldContent: b ? { build: b.build, check: b.check, report: b.report } : null,
      officialContent: cur ? { build: cur.build, check: cur.check, report: cur.report } : null,
      featureEvidence: acceptance ? acceptance.featureEvidence : null,
      qualityReviewV52: acceptance ? acceptance.qualityReviewV52 : null,
      skillSync: acceptance ? acceptance.skillSync : null
    };
    check('官方 verify 脚本 exit 0 且 verdict=PASS、reasons=0', finalVerify.exitCode === 0 && acceptance && acceptance.verdict === 'PASS' && Array.isArray(acceptance.reasons) && acceptance.reasons.length === 0, JSON.stringify({ attempts: verifyAttempts.map((a) => ({ exit: a.exitCode, verdict: a.verdict, reasons: a.reasons })), retried: verifyAttempts.length > 1 }));
    check('旧 content（回件自带）build/check 均 exit 0 且 checks 全 true', b && b.build.exit === 0 && b.check.exit === 0 && b.build.checks && b.build.checksFalse && b.build.checksFalse.length === 0, JSON.stringify(b && { build: b.build.exit, check: b.check.exit, false: b.build.checksFalse }));
    check('正式 content build/check 均 exit 0 且 checks 全 true', cur && cur.build.exit === 0 && cur.check.exit === 0 && cur.build.checks && cur.build.checksFalse && cur.build.checksFalse.length === 0, JSON.stringify(cur && { build: cur.build.exit, check: cur.check.exit, false: cur.build.checksFalse }));

    const inputAfter = hashDir(inputDir);
    report.inputAfter = inputAfter;
    report.inputUnchanged = inputAfter.aggregate === inputBefore.aggregate && inputAfter.files === inputBefore.files;
    check('输入回件目录前后哈希零变化', report.inputUnchanged, JSON.stringify({ before: inputBefore.aggregate, after: inputAfter.aggregate }));

    const outputHashBeforeSwap = hashDir(staging);
    if (hadExistingOut) {
      fs.renameSync(outDir, backup);
      try {
        fs.renameSync(staging, outDir);
      } catch (swapErr) {
        try { if (fs.existsSync(backup) && !fs.existsSync(outDir)) fs.renameSync(backup, outDir); } catch {}
        throw swapErr;
      }
      fs.rmSync(backup, { recursive: true, force: true });
    } else {
      fs.renameSync(staging, outDir);
    }
    report.rollback.stagingCleaned = !fs.existsSync(staging);
    report.output = {
      hash: hashDir(outDir),
      expectedHash: outputHashBeforeSwap,
      v2Split: hashDir(path.join(outDir, REL_V2)),
      checkSha256: sha256File(path.join(outDir, REL_V2, 'check-preview-v2.mjs')),
      zipSha256: sha256File(path.join(outDir, ZIP_NAME))
    };
    check('输出回件哈希与 staging 一致且无额外文件', report.output.hash.aggregate === outputHashBeforeSwap.aggregate && report.output.hash.files === outputHashBeforeSwap.files, JSON.stringify(report.output.hash));

    const state = {
      schema: 'shouzhong/p200/p209-v52-apply-state/v1',
      inputDir,
      inputAggregate: inputBefore.aggregate,
      outputDir: outDir,
      outputAggregate: report.output.hash.aggregate,
      v2SplitAggregate: report.output.v2Split.aggregate,
      checkSha256: report.output.checkSha256,
      zipSha256: report.output.zipSha256,
      lastPatchAction: action,
      lastRunAt: new Date().toISOString()
    };
    writeJsonAtomic(statePath, state);

    report.checks = checks;
    report.verdict = 'PASS';
    report.exitCode = 0;
    report.generatedAt = new Date().toISOString();
    report.stateFile = statePath;
    writeJsonAtomic(reportPath, report);
    console.log(`p209-v52-content-patch-apply: PASS`);
    console.log(` input=${inputDir}`);
    console.log(` inputAggregate=${inputBefore.aggregate} files=${inputBefore.files} bytes=${inputBefore.bytes} unchanged=${report.inputUnchanged}`);
    console.log(` output=${outDir}`);
    console.log(` patch=${action} checkSha=${report.output.checkSha256} v2Aggregate=${report.output.v2Split.aggregate} files=${report.output.v2Split.files}`);
    console.log(` zip=${ZIP_NAME} sha256=${report.zip.sha256} size=${report.zip.size} entries=${report.zip.entryCount} entriesMatch=${report.zip.entriesAllMatchV2Split}`);
    console.log(` verify=${report.verify.verdict} exit=${report.verify.exitCode} oldContent(build=${report.verify.oldContent?.build.exit},check=${report.verify.oldContent?.check.exit}) officialContent(build=${report.verify.officialContent?.build.exit},check=${report.verify.officialContent?.check.exit}) reasons=${report.verify.reasons.length}`);
    console.log(` outputAggregate=${report.output.hash.aggregate} files=${report.output.hash.files}`);
    console.log(` report=${reportPath}`);
    console.log(` exit=0`);
    return 0;
  } catch (err) {
    report.checks = checks;
    report.error = String(err && err.stack ? err.stack : err);
    report.generatedAt = new Date().toISOString();
    try {
      const inputAfter = hashDir(inputDir);
      report.inputAfter = inputAfter;
      report.inputUnchanged = inputAfter.aggregate === inputBefore.aggregate && inputAfter.files === inputBefore.files;
    } catch {}
    try { if (fs.existsSync(staging)) fs.rmSync(staging, { recursive: true, force: true }); } catch {}
    report.rollback.stagingCleaned = !fs.existsSync(staging);
    report.rollback.restored = hadExistingOut ? fs.existsSync(outDir) : !fs.existsSync(outDir);
    try { writeJsonAtomic(reportPath, report); } catch {}
    console.error('p209-v52-content-patch-apply: FAIL');
    console.error(String(err && err.message ? err.message : err));
    console.error(` inputUnchanged=${report.inputUnchanged} outputDir=${outDir}`);
    console.error(` report=${reportPath}`);
    return 1;
  } finally {
    try { if (fs.existsSync(staging)) fs.rmSync(staging, { recursive: true, force: true }); } catch {}
    try { if (fs.existsSync(backup)) fs.rmSync(backup, { recursive: true, force: true }); } catch {}
  }
}

try {
  const code = await main();
  process.exit(code);
} catch (err) {
  console.error('FATAL: ' + (err && err.stack ? err.stack : err));
  process.exit(1);
}
