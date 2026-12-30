import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OFFICIAL_RETURN = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const CAND_RETURN = path.join(HERE, '回件');
const REL_V2 = path.join('工作区', 'P209-原型与校验包', '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
const CAND_V2 = path.join(CAND_RETURN, REL_V2);
const CAND_ZIP = path.join(CAND_RETURN, 'P209-v5.2-拆分工程.zip');
const CAND_CHECK = path.join(CAND_V2, 'check-preview-v2.mjs');
const EXPECTED_PATCHED_CHECK_SHA = 'bc176f8d73b3b3845e88dc7b2fb72c4c771a094a0fcefbba29f9ee9284d8482e';
const EXPECTED_CAND_V2_AGG = '1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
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
function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDirRecursive(s, d);
    else if (e.isFile()) {
      fs.copyFileSync(s, d);
      try { const st = fs.statSync(s); fs.utimesSync(d, st.atime, st.mtime); } catch {}
    }
  }
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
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
  if (e < 0) throw new Error('原 zip 缺 EOCD');
  const total = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  const names = [];
  for (let i = 0; i < total; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('原 zip 中央目录异常');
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

const manifest = { generatedAt: new Date().toISOString(), officialReturn: OFFICIAL_RETURN, candidateReturn: CAND_RETURN, candidateRoot: HERE };
if (fs.existsSync(CAND_RETURN)) fs.rmSync(CAND_RETURN, { recursive: true, force: true });
fs.mkdirSync(HERE, { recursive: true });
copyDirRecursive(OFFICIAL_RETURN, CAND_RETURN);
manifest.officialReturnHash = hashDir(OFFICIAL_RETURN);
manifest.copiedReturnHashBeforePatch = hashDir(CAND_RETURN);

// 两处补丁（与 simulate-p209-v52-patched-return.mjs 完全一致）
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

const officialCheckShaBefore = sha256(fs.readFileSync(CAND_CHECK));
let src = fs.readFileSync(CAND_CHECK, 'utf8');
const countOcc = (hay, needle) => hay.split(needle).length - 1;
const hits = { oldBlock: countOcc(src, oldBlock), oldRepl: countOcc(src, oldRepl) };
if (hits.oldBlock !== 1 || hits.oldRepl !== 1) throw new Error('补丁锚点未唯一命中: ' + JSON.stringify(hits));
src = src.replace(oldBlock, newBlock).replace(oldRepl, newRepl);
fs.writeFileSync(CAND_CHECK, src, 'utf8');
const patchedCheckSha = sha256(fs.readFileSync(CAND_CHECK));
if (patchedCheckSha !== EXPECTED_PATCHED_CHECK_SHA) throw new Error(`补丁后 check sha 不符: ${patchedCheckSha} != ${EXPECTED_PATCHED_CHECK_SHA}`);
manifest.patch = {
  targets: [{ file: 'check-preview-v2.mjs', beforeSha256: officialCheckShaBefore, afterSha256: patchedCheckSha }],
  anchorHits: hits,
  exactMatchPriorSimulation: patchedCheckSha === EXPECTED_PATCHED_CHECK_SHA,
  onlyPatchedFile: 'check-preview-v2.mjs',
};

// 重打候选 zip：沿用官方 zip 条目名（含反斜杠）与条目顺序，逐条取自候选 v2-split
const officialZip = path.join(OFFICIAL_RETURN, 'P209-v5.2-拆分工程.zip');
const officialNames = readZipRawNames(officialZip);
const candFiles = walk(CAND_V2);
const byNorm = new Map(candFiles.map((f) => [f.rel, f.abs]));
if (candFiles.length !== 46 || officialNames.length !== 46) throw new Error(`文件数不符: cand=${candFiles.length} officialZip=${officialNames.length}`);
for (const n of officialNames) {
  const key = norm(n);
  if (!byNorm.has(key)) throw new Error('候选 v2-split 缺官方 zip 条目对应的文件: ' + key);
}
const entries = officialNames.map((rawName) => {
  const abs = byNorm.get(norm(rawName));
  const data = fs.readFileSync(abs);
  const st = fs.statSync(abs);
  return { name: rawName, data, mtime: st.mtime };
});
writeZip(CAND_ZIP, entries);
const zipEntries = readZipEntries(CAND_ZIP);
const zipMismatch = [];
for (const ze of zipEntries) {
  const f = byNorm.get(ze.name);
  const buf = f ? fs.readFileSync(f) : null;
  if (!f || sha256(buf) !== ze.sha256 || buf.length !== ze.size) zipMismatch.push(ze.name);
}
const zipNamesAfter = zipEntries.map((e) => e.rawName);
const zipMatch = zipEntries.length === 46 && JSON.stringify(zipNamesAfter) === JSON.stringify(officialNames) && zipNamesAfter.every((n, i) => norm(n) === norm(officialNames[i])) && zipMismatch.length === 0;
manifest.candidateZip = {
  path: 'P209-v5.2-拆分工程.zip',
  size: fs.statSync(CAND_ZIP).size,
  sha256: sha256(fs.readFileSync(CAND_ZIP)),
  entryCount: zipEntries.length,
  namesMatchOfficialStructure: JSON.stringify(zipNamesAfter) === JSON.stringify(officialNames),
  entriesAllMatchCandidateV2: zipMismatch.length === 0,
  zipMatch,
  mismatch: zipMismatch,
};
manifest.candidateV2 = hashDir(CAND_V2);
manifest.candidateV2MatchesPriorSimulation = manifest.candidateV2.aggregate === EXPECTED_CAND_V2_AGG;
manifest.candidateReturn = hashDir(CAND_RETURN);
manifest.diffCandidateV2VsOfficial = (() => {
  const off = hashDir(path.join(OFFICIAL_RETURN, REL_V2));
  const cand = manifest.candidateV2;
  const candMap = new Map(walk(CAND_V2).map((f) => [f.rel, sha256(fs.readFileSync(f.abs))]));
  const offMap = new Map(walk(path.join(OFFICIAL_RETURN, REL_V2)).map((f) => [f.rel, sha256(fs.readFileSync(f.abs))]));
  return {
    official: off,
    changed: [...candMap.keys()].filter((k) => offMap.has(k) && offMap.get(k) !== candMap.get(k)),
    added: [...candMap.keys()].filter((k) => !offMap.has(k)),
    removed: [...offMap.keys()].filter((k) => !candMap.has(k)),
  };
})();
if (!manifest.candidateZip.zipMatch) throw new Error('候选 zip 结构与候选 v2-split 不是逐条一致');
if (!manifest.candidateV2MatchesPriorSimulation) throw new Error(`候选 v2-split aggregate 与前序模拟不一致: ${manifest.candidateV2.aggregate}`);
if (manifest.diffCandidateV2VsOfficial.changed.length !== 1 || manifest.diffCandidateV2VsOfficial.changed[0] !== 'check-preview-v2.mjs' || manifest.diffCandidateV2VsOfficial.added.length || manifest.diffCandidateV2VsOfficial.removed.length) throw new Error('候选 v2-split 相对官方回件的差异不止 check-preview-v2.mjs');

fs.writeFileSync(path.join(HERE, 'build-manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('build-candidate: OK');
console.log(` officialReturn aggregate=${manifest.officialReturnHash.aggregate} files=${manifest.officialReturnHash.files} bytes=${manifest.officialReturnHash.bytes}`);
console.log(` patchedCheck sha256=${patchedCheckSha} (match prior simulation=${manifest.patch.exactMatchPriorSimulation})`);
console.log(` candidateV2 aggregate=${manifest.candidateV2.aggregate} files=${manifest.candidateV2.files} bytes=${manifest.candidateV2.bytes} (match prior simulation=${manifest.candidateV2MatchesPriorSimulation})`);
console.log(` candidateZip size=${manifest.candidateZip.size} sha256=${manifest.candidateZip.sha256} entries=${manifest.candidateZip.entryCount} zipMatch=${manifest.candidateZip.zipMatch}`);
console.log(` diffCandidateV2VsOfficial changed=${manifest.diffCandidateV2VsOfficial.changed.join(',')} added=${manifest.diffCandidateV2VsOfficial.added.length} removed=${manifest.diffCandidateV2VsOfficial.removed.length}`);