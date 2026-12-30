import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RECEIPT = 'E:\\高中系统工程\\项目空间\\00-总装\\外援任务\\20261230-第二批\\KimiK3.1Pro-P209-v5.2\\回件';
const V2_DIR = path.join(RECEIPT, '工作区', 'P209-原型与校验包', '工作台', '盘点', '项目体系', '回执', 'P-209', 'prototype', 'v2-split');
const PACKAGE_ROOT = path.join(RECEIPT, '工作区', 'P209-原型与校验包');
const ZIP_PATH = path.join(RECEIPT, 'P209-v5.2-拆分工程.zip');
const DOC_PATH = path.join(RECEIPT, '交付说明.md');
const FORMAL_DIR = 'E:\\高中系统工程\\学业工作台\\盘点\\项目体系\\回执\\P-209\\prototype\\v2-split';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const norm = (p) => p.replace(/\\/g, '/').replace(/^\.\//, '');
const readText = (p) => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else if (e.isFile()) out.push(full);
  }
  return out;
}

function collect(dir) {
  const map = new Map();
  for (const full of walk(dir)) {
    const rel = norm(path.relative(dir, full));
    const buf = fs.readFileSync(full);
    map.set(rel, { size: buf.length, sha256: sha256(buf), mtime: fs.statSync(full).mtime.toISOString() });
  }
  return map;
}

function treeHash(map) {
  const lines = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `${k}\0${v.size}\0${v.sha256}\n`);
  return sha256(Buffer.from(lines.join(''), 'utf8'));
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

function readZip(zipPath) {
  const buf = fs.readFileSync(zipPath);
  const eocdSig = 0x06054b50;
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) {
    if (buf.readUInt32LE(i) === eocdSig) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('未找到 ZIP EOCD');
  const total = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  const entries = [];
  const bad = [];
  let p = cdOffset;
  for (let idx = 0; idx < total; idx++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('中央目录签名异常 @' + p);
    const flags = buf.readUInt16LE(p + 8);
    const method = buf.readUInt16LE(p + 10);
    const crcExpected = buf.readUInt32LE(p + 16);
    const compSize = buf.readUInt32LE(p + 20);
    const uncompSize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const rawName = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
    const name = norm(rawName);
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) {
      entries.push({ name, isDir: true, size: 0, sha256: null });
      continue;
    }
    try {
      if (buf.readUInt32LE(localOffset) !== 0x04034b50) throw new Error('本地头签名异常');
      const ln = buf.readUInt16LE(localOffset + 26);
      const le = buf.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + ln + le;
      const comp = buf.subarray(start, start + compSize);
      let data;
      if (method === 0) data = Buffer.from(comp);
      else if (method === 8) data = zlib.inflateRawSync(comp);
      else throw new Error('不支持的压缩方法 ' + method);
      if (data.length !== uncompSize) throw new Error(`解压长度不符 ${data.length} != ${uncompSize}`);
      const crc = crc32(data);
      if (crc !== crcExpected) throw new Error(`CRC 不符 ${crc.toString(16)} != ${crcExpected.toString(16)}`);
      entries.push({ name, isDir: false, flags, method, size: data.length, uncompSize, crc: crcExpected, sha256: sha256(data) });
    } catch (e) {
      bad.push({ name, error: String(e.message || e) });
      entries.push({ name, isDir: false, error: String(e.message || e) });
    }
  }
  return { entries, bad, total };
}

const result = { auditAt: new Date().toISOString(), target: { receipt: RECEIPT, v2Dir: V2_DIR, zip: ZIP_PATH, doc: DOC_PATH, formalBaseline: FORMAL_DIR }, checks: [], errors: [], warnings: [], notes: [] };
const addCheck = (id, expected, actual, ok, note) => {
  result.checks.push({ id, expected, actual, ok: !!ok, ...(note ? { note } : {}) });
  if (!ok) result.errors.push(`${id}: expected=${JSON.stringify(expected)} actual=${JSON.stringify(actual)}${note ? ' · ' + note : ''}`);
};

const dirMap = collect(V2_DIR);
const zipBuf = fs.readFileSync(ZIP_PATH);
const zip = readZip(ZIP_PATH);
const zipFiles = new Map(zip.entries.filter((e) => !e.isDir).map((e) => [norm(e.name), e]));
const zipDirs = zip.entries.filter((e) => e.isDir).map((e) => e.name);
const onlyInZip = [...zipFiles.keys()].filter((k) => !dirMap.has(k)).sort();
const onlyInDir = [...dirMap.keys()].filter((k) => !zipFiles.has(k)).sort();
const mismatches = [];
for (const [k, d] of dirMap) {
  const z = zipFiles.get(k);
  if (!z) continue;
  if (z.size !== d.size || z.sha256 !== d.sha256) {
    mismatches.push({ path: k, zip: { size: z.size, sha256: z.sha256 }, dir: { size: d.size, sha256: d.sha256 } });
  }
}
const sameCount = [...dirMap.keys()].filter((k) => zipFiles.has(k) && zipFiles.get(k).sha256 === dirMap.get(k).sha256 && zipFiles.get(k).size === dirMap.get(k).size).length;

result.zip = {
  file: ZIP_PATH,
  size: zipBuf.length,
  sha256: sha256(zipBuf),
  entryCount: zip.entries.length,
  fileEntryCount: zipFiles.size,
  dirEntryCount: zipDirs.length,
  badEntries: zip.bad,
  duplicateNames: zip.entries.map((e) => e.name).filter((n, i, a) => a.indexOf(n) !== i),
  suspiciousPaths: [...zipFiles.keys()].filter((k) => /(^|\/)(node_modules|验证临时|\.git)\//.test(k) || /\.(log|tmp|bak)$/i.test(k)),
};
result.dir = {
  fileCount: dirMap.size,
  treeSha256: treeHash(dirMap),
  files: [...dirMap.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([p, v]) => ({ path: p, size: v.size, sha256: v.sha256 })),
};
result.zipVsDir = {
  identical: onlyInZip.length === 0 && onlyInDir.length === 0 && mismatches.length === 0 && zip.bad.length === 0 && sameCount === dirMap.size && sameCount === zipFiles.size,
  identicalCount: sameCount,
  onlyInZip,
  onlyInDir,
  mismatches,
  zipDirs,
};
addCheck('zip_vs_dir_identical', true, result.zipVsDir.identical, result.zipVsDir.identical);
addCheck('zip_entry_count', 46, zip.entries.length, zip.entries.length === 46);
addCheck('zip_file_entry_count_equals_dir', dirMap.size, zipFiles.size, zipFiles.size === dirMap.size);
addCheck('zip_size_doc_claim_1291831', 1291831, zipBuf.length, zipBuf.length === 1291831);
addCheck('zip_no_bad_entries', 0, zip.bad.length, zip.bad.length === 0);
addCheck('zip_no_suspicious_paths', 0, result.zip.suspiciousPaths.length, result.zip.suspiciousPaths.length === 0);
addCheck('zip_no_duplicate_names', 0, result.zip.duplicateNames.length, result.zip.duplicateNames.length === 0);
addCheck('zip_no_dir_entries', 0, zipDirs.length, zipDirs.length === 0);

const formalMap = collect(FORMAL_DIR);
const added = [...dirMap.keys()].filter((k) => !formalMap.has(k)).sort();
const removed = [...formalMap.keys()].filter((k) => !dirMap.has(k)).sort();
const modified = [];
const unchanged = [];
for (const [k, d] of dirMap) {
  const f = formalMap.get(k);
  if (!f) continue;
  if (f.sha256 !== d.sha256 || f.size !== d.size) modified.push(k);
  else unchanged.push(k);
}
modified.sort(); unchanged.sort();
const docExpectedModified = [
  'check-preview-v2.mjs', 'curation.mjs', 'quality-review.mjs', 'index.html', 'report.json',
  '拆分映射表.md', '验证日志.md',
  'skill/p209-split-maintain/SKILL.md', 'skill/p209-split-maintain/workflow.md', 'skill/p209-split-maintain/pitfalls.md', 'skill/p209-split-maintain/scripts/重建并校验.mjs',
  '源码/报告/内部检查.mjs', '源码/报告/写出.mjs', '源码/报告/报告.mjs',
  '源码/样式/页面.mjs', '源码/模板/作战台.mjs', '源码/模板/页头.mjs',
  '源码/浏览器/分区事件.mjs', '源码/浏览器/回炉.mjs', '源码/浏览器/备份.mjs', '源码/浏览器/备份事件.mjs', '源码/浏览器/学习操作.mjs', '源码/浏览器/自测.mjs', '源码/浏览器/讲弹层.mjs', '源码/浏览器/运行时.mjs',
].sort();
const missingFromExpectedModified = docExpectedModified.filter((x) => !modified.includes(x));
const extraModified = modified.filter((x) => !docExpectedModified.includes(x));
result.diffVsFormalV51 = {
  formalFileCount: formalMap.size,
  formalTreeSha256: treeHash(formalMap),
  deliveryFileCount: dirMap.size,
  addedCount: added.length,
  added,
  removedCount: removed.length,
  removed,
  modifiedCount: modified.length,
  modified,
  unchangedCount: unchanged.length,
  unchanged,
  docClaim: { modified: 25, added: 1, removed: 0, total: 46 },
  docExpectedModified,
  missingFromExpectedModified,
  extraModified,
};
addCheck('formal_baseline_files_45', 45, formalMap.size, formalMap.size === 45);
addCheck('diff_modified_count_matches_doc', 25, modified.length, modified.length === 25);
addCheck('diff_added_only_quality_v52', ['quality-review-v52.json'], added, JSON.stringify(added) === JSON.stringify(['quality-review-v52.json']));
addCheck('diff_removed_none', 0, removed.length, removed.length === 0);
addCheck('diff_modified_set_matches_doc_list', 0, missingFromExpectedModified.length + extraModified.length, missingFromExpectedModified.length === 0 && extraModified.length === 0, JSON.stringify({ missingFromExpectedModified, extraModified }));
addCheck('unchanged_key_files_claim', ['build-preview-v2.mjs', 'essence.mjs', 'quality-review-v48.json', '源码/编排.mjs', '源码/浏览器/组合.mjs'].sort(), ['build-preview-v2.mjs', 'essence.mjs', 'quality-review-v48.json', '源码/编排.mjs', '源码/浏览器/组合.mjs'].filter((k) => unchanged.includes(k)).sort(), ['build-preview-v2.mjs', 'essence.mjs', 'quality-review-v48.json', '源码/编排.mjs', '源码/浏览器/组合.mjs'].every((k) => unchanged.includes(k)));

const indexBuf = fs.readFileSync(path.join(V2_DIR, 'index.html'));
const indexText = indexBuf.toString('utf8');
const reportBuf = fs.readFileSync(path.join(V2_DIR, 'report.json'));
const qualityBuf = fs.readFileSync(path.join(V2_DIR, 'quality-review-v52.json'));
const q48Buf = fs.readFileSync(path.join(V2_DIR, 'quality-review-v48.json'));
const report = JSON.parse(reportBuf.toString('utf8'));
const quality = JSON.parse(qualityBuf.toString('utf8'));

result.artifacts = {
  index: { size: indexBuf.length, sha256: sha256(indexBuf) },
  report: { size: reportBuf.length, sha256: sha256(reportBuf) },
  qualityV52: { size: qualityBuf.length, sha256: sha256(qualityBuf) },
  qualityV48: { size: q48Buf.length, sha256: sha256(q48Buf) },
};
addCheck('index_bytes_doc_11648100', 11648100, indexBuf.length, indexBuf.length === 11648100);
addCheck('index_sha_doc', 'f8547d7c83f675a21efcbfcd21d192bf7798c929a2aa9c57a8758c1b6097c684', sha256(indexBuf), sha256(indexBuf) === 'f8547d7c83f675a21efcbfcd21d192bf7798c929a2aa9c57a8758c1b6097c684');
addCheck('report_bytes_doc_11107', 11107, reportBuf.length, reportBuf.length === 11107);
addCheck('report_sha_doc', 'a65b54be920c788b36f01f74b4b8fd75c87fb10bf8bc56c7fd8685d262127980', sha256(reportBuf), sha256(reportBuf) === 'a65b54be920c788b36f01f74b4b8fd75c87fb10bf8bc56c7fd8685d262127980');
addCheck('quality_v52_bytes_doc_330491', 330491, qualityBuf.length, qualityBuf.length === 330491);
addCheck('quality_v52_sha_doc', '74971ff0ea80b4f351ae7350bce744fe33f6451ebe6569fe0df8a2e1510b7ab9', sha256(qualityBuf), sha256(qualityBuf) === '74971ff0ea80b4f351ae7350bce744fe33f6451ebe6569fe0df8a2e1510b7ab9');
addCheck('quality_v48_unchanged_vs_formal', formalMap.get('quality-review-v48.json')?.sha256, sha256(q48Buf), formalMap.get('quality-review-v48.json')?.sha256 === sha256(q48Buf));
addCheck('report_bytes_equals_index', indexBuf.length, report.bytes, report.bytes === indexBuf.length);
addCheck('report_sha_equals_index', sha256(indexBuf), report.sha256, report.sha256 === sha256(indexBuf));

const expectedQ = { total: 825, withCore: 825, unique: 825, duplicates: 0, empty: 0, minLen: 33, p25Len: 56, medianLen: 62, p75Len: 71, maxLen: 129, avgLen: 64.9, over100: 19, placeholders: 0, badEnd: 0, unbalanced: 0 };
addCheck('report_version_v52', 'v5.2', report.version, report.version === 'v5.2');
addCheck('report_schema_v52', 'p209-exam-fusion/v5.2', report.schema, report.schema === 'p209-exam-fusion/v5.2');
addCheck('report_review_futureClickable', true, report.review?.futureClickable, report.review?.futureClickable === true);
addCheck('report_review_futureModeRule', '提前自测按今天重排，不覆盖原排期字段；只写 clearedLog 一处', report.review?.futureModeRule, report.review?.futureModeRule === '提前自测按今天重排，不覆盖原排期字段；只写 clearedLog 一处');
addCheck('report_board_keyboard', 'toolbar-roving+scroll-region', report.boardPanorama?.keyboard, report.boardPanorama?.keyboard === 'toolbar-roving+scroll-region');
addCheck('report_board_focusReturn', '按 data-ov-board-subj 回焦当前项', report.boardPanorama?.focusReturn, report.boardPanorama?.focusReturn === '按 data-ov-board-subj 回焦当前项');
addCheck('report_board_allGroups_36', 36, report.boardPanorama?.allGroups, report.boardPanorama?.allGroups === 36);
addCheck('report_backup_includeViewOption', true, report.filterMemory?.backup?.includeViewOption, report.filterMemory?.backup?.includeViewOption === true);
addCheck('report_backup_defaultIncludeView', true, report.filterMemory?.backup?.defaultIncludeView, report.filterMemory?.backup?.defaultIncludeView === true);
addCheck('report_backup_noViewBehavior_has_whole_key_and_old_compat', true, /view 键不出现/.test(report.filterMemory?.backup?.noViewBehavior || '') && /旧备份/.test(report.filterMemory?.backup?.noViewBehavior || ''), /view 键不出现/.test(report.filterMemory?.backup?.noViewBehavior || '') && /旧备份/.test(report.filterMemory?.backup?.noViewBehavior || ''));
addCheck('report_quality_obj_matches_doc', JSON.stringify(expectedQ), JSON.stringify(report.examMethods?.quality), JSON.stringify(report.examMethods?.quality) === JSON.stringify(expectedQ));
addCheck('report_qualityReview_schema', 'p209-quality-review/v12', report.examMethods?.qualityReview?.schema, report.examMethods?.qualityReview?.schema === 'p209-quality-review/v12');
addCheck('report_qualityReview_file', '回执/P-209/prototype/v2-split/quality-review-v52.json', report.examMethods?.qualityReview?.file, report.examMethods?.qualityReview?.file === '回执/P-209/prototype/v2-split/quality-review-v52.json');
const expectedSummary = { structureChecked: 825, long: 19, wordingVariant: 15, priorityChecked: 34, spotChecked: 10, secondBatch: 20, thirdBatch: 20, fourthBatch: 20, fifthBatch: 20, sixthBatch: 20, seventhBatch: 20, eighthBatch: 20, ninthBatch: 20, tenthBatch: 20, eleventhBatch: 20, twelfthBatch: 20, factChecked: 264, structuralOnly: 561, defects: 0, verdictCounts: { pass: 264 } };
const canonical = (o) => JSON.stringify(Object.keys(o).sort().reduce((a, k) => (a[k] = o[k], a), {}));
addCheck('report_qualityReview_summary', canonical(expectedSummary), canonical(report.examMethods?.qualityReview?.summary || {}), canonical(report.examMethods?.qualityReview?.summary || {}) === canonical(expectedSummary));
addCheck('report_correctedIds', ['P206-EXAM-0289', 'P206-EXAM-0292', 'P206-EXAM-0302', 'P206-EXAM-0308', 'P206-EXAM-0177'], report.examMethods?.qualityReview?.twelfthBatchCorrectedIds, JSON.stringify(report.examMethods?.qualityReview?.twelfthBatchCorrectedIds) === JSON.stringify(['P206-EXAM-0289', 'P206-EXAM-0292', 'P206-EXAM-0302', 'P206-EXAM-0308', 'P206-EXAM-0177']));
addCheck('report_file_path_same_as_formal_legacy', JSON.parse(readText(path.join(FORMAL_DIR, 'report.json'))).file, report.file, report.file === JSON.parse(readText(path.join(FORMAL_DIR, 'report.json'))).file);
addCheck('index_title_v52', true, /<title>[^<]*v5\.2[^<]*<\/title>/.test(indexText), /<title>[^<]*v5\.2[^<]*<\/title>/.test(indexText));
addCheck('index_meta_version_v52', true, indexText.includes('<meta name="p209-version" content="p209-exam-fusion/v5.2">'), indexText.includes('<meta name="p209-version" content="p209-exam-fusion/v5.2">'));
addCheck('index_no_old_schema_v51', 0, (indexText.match(/p209-exam-fusion\/v5\.1/g) || []).length, (indexText.match(/p209-exam-fusion\/v5\.1/g) || []).length === 0);
const markers = {
  A: ['data-ov-rev-future', '提前练', 'reviewMode'],
  B: ['p2-ov-boardsubj', 'data-ov-board-subj', 'p2-ov-boards'],
  C: ['p2-bk-withview', '不含筛选条件', '含筛选条件', 'buildBackup(opts)'],
  D: ['data-audit-kind="batch12"', 'data-audit-fact="264"', 'data-audit-batch12="20"', '第十二批'],
};
result.indexMarkers = {};
for (const [sec, keys] of Object.entries(markers)) {
  result.indexMarkers[sec] = {};
  for (const k of keys) result.indexMarkers[sec][k] = (indexText.match(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  addCheck(`index_markers_${sec}`, true, Object.values(result.indexMarkers[sec]).every((n) => n > 0), Object.values(result.indexMarkers[sec]).every((n) => n > 0));
}

result.qualityReview = {
  schema: quality.schema,
  generatedAt: quality.generatedAt,
  topKeys: Object.keys(quality),
  total: quality.total,
  summary: quality.summary,
  twelfthBatchCount: quality.twelfthBatch?.length,
  twelfthBatchKeys: [...new Set((quality.twelfthBatch || []).flatMap((x) => Object.keys(x)))].sort(),
  twelfthBatchCategories: [...new Set((quality.twelfthBatch || []).map((x) => x.category))].sort(),
  twelfthBatchVerdicts: [...new Set((quality.twelfthBatch || []).map((x) => x.verdict))].sort(),
  twelfthBatchHasFactReviewField: (quality.twelfthBatch || []).some((x) => 'factReview' in x),
  recordsCount: quality.records?.length,
  recordsStructure: (quality.records || []).reduce((a, r) => (a[r.structure] = (a[r.structure] || 0) + 1, a), {}),
  recordsFactReview: (quality.records || []).reduce((a, r) => (a[r.factReview || 'none'] = (a[r.factReview || 'none'] || 0) + 1, a), {}),
  twelfthBatchRecordIds: (quality.records || []).filter((r) => r.factReview === 'twelfth-batch-checked').map((r) => r.id).sort(),
  twelfthBatchIds: (quality.twelfthBatch || []).map((x) => x.id).sort(),
  correctedEntries: Object.fromEntries(['P206-EXAM-0289', 'P206-EXAM-0292', 'P206-EXAM-0302', 'P206-EXAM-0308', 'P206-EXAM-0177'].map((id) => {
    const e = (quality.twelfthBatch || []).find((x) => x.id === id);
    return [id, e ? { verdict: e.verdict, note: e.note } : null];
  })),
};
addCheck('quality_schema_v12', 'p209-quality-review/v12', quality.schema, quality.schema === 'p209-quality-review/v12');
addCheck('quality_summary_equals_report', canonical(report.examMethods?.qualityReview?.summary || {}), canonical(quality.summary || {}), canonical(report.examMethods?.qualityReview?.summary || {}) === canonical(quality.summary || {}));
addCheck('quality_summary_equals_expected', canonical(expectedSummary), canonical(quality.summary || {}), canonical(quality.summary || {}) === canonical(expectedSummary));
addCheck('quality_twelfthBatch_len_20', 20, quality.twelfthBatch?.length, quality.twelfthBatch?.length === 20);
addCheck('quality_twelfthBatch_all_category', ['twelfth-batch'], [...new Set((quality.twelfthBatch || []).map((x) => x.category))], (quality.twelfthBatch || []).every((x) => x.category === 'twelfth-batch'));
addCheck('quality_twelfthBatch_all_verdict_pass', ['pass'], [...new Set((quality.twelfthBatch || []).map((x) => x.verdict))], (quality.twelfthBatch || []).every((x) => x.verdict === 'pass'));
addCheck('quality_records_len_825', 825, quality.records?.length, quality.records?.length === 825);
addCheck('quality_records_all_structure_pass', ['pass'], Object.keys(result.qualityReview.recordsStructure), Object.keys(result.qualityReview.recordsStructure).length === 1 && result.qualityReview.recordsStructure.pass === 825);
const factChecked = Object.entries(result.qualityReview.recordsFactReview).filter(([k]) => k !== 'structural-only').reduce((s, [, n]) => s + n, 0);
const structuralOnly = result.qualityReview.recordsFactReview['structural-only'] || 0;
addCheck('quality_records_factChecked_264', 264, factChecked, factChecked === 264);
addCheck('quality_records_structuralOnly_561', 561, structuralOnly, structuralOnly === 561);
addCheck('quality_records_twelfthIds_match', JSON.stringify(result.qualityReview.twelfthBatchIds), JSON.stringify(result.qualityReview.twelfthBatchRecordIds), JSON.stringify(result.qualityReview.twelfthBatchIds) === JSON.stringify(result.qualityReview.twelfthBatchRecordIds));
addCheck('quality_corrected_5_have_notes', 5, Object.values(result.qualityReview.correctedEntries).filter((e) => e && e.verdict === 'pass' && typeof e.note === 'string' && e.note.length > 10).length, Object.values(result.qualityReview.correctedEntries).every((e) => e && e.verdict === 'pass' && typeof e.note === 'string' && e.note.length > 10));
result.checks.push({ id: 'quality_twelfthBatch_factReview_field_location', expected: '交付说明称 twelfthBatch 20 条 category=twelfth-batch、factReview=twelfth-batch-checked', actual: { twelfthBatchHasFactReviewField: result.qualityReview.twelfthBatchHasFactReviewField, twelfthBatchKeys: result.qualityReview.twelfthBatchKeys, recordsWithTwelfthFactReview: result.qualityReview.twelfthBatchRecordIds.length }, ok: false, severity: 'DOC_FIELD_LOCATION_WARN', note: '事实正确但字段落点表述错位：twelfthBatch 条目无 factReview 字段；factReview=twelfth-batch-checked 位于 records 的 20 条上，category=twelfth-batch 位于 twelfthBatch 条目上。' });
result.warnings.push('交付说明第 78 行把 twelfthBatch 条目与 factReview=twelfth-batch-checked 写在同一句，易读成 twelfthBatch 条目自带 factReview 字段；实际 twelfthBatch 条目字段为 id/subject/level/name/len/core/category/verdict/note，factReview 在 records 上且 20 条 ID 与 twelfthBatch 完全一致。');

const hashFile = path.join(PACKAGE_ROOT, '原始文件哈希.txt');
let hashAudit = { exists: fs.existsSync(hashFile), rows: 0, mismatches: [], missing: [] };
if (hashAudit.exists) {
  const rows = readText(hashFile).split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  hashAudit.rows = rows.length;
  for (const row of rows) {
    const pos = row.indexOf('  ');
    const expected = row.slice(0, pos).trim();
    const rel = norm(row.slice(pos + 2).trim());
    const full = path.join(PACKAGE_ROOT, rel);
    if (!fs.existsSync(full)) { hashAudit.missing.push(rel); continue; }
    if (sha256(fs.readFileSync(full)) !== expected) hashAudit.mismatches.push(rel);
  }
}
result.originalHashAudit = hashAudit;
addCheck('original_hash_rows_74', 74, hashAudit.rows, hashAudit.rows === 74);
addCheck('original_hash_mismatches_0', 0, hashAudit.mismatches.length + hashAudit.missing.length, hashAudit.mismatches.length === 0 && hashAudit.missing.length === 0);

const anchors = {
  A: [
    ['源码/浏览器/回炉.mjs', ['futItems', 'reviewMode']],
    ['源码/浏览器/讲弹层.mjs', ['showTalk', 'closeTalk']],
    ['源码/浏览器/学习操作.mjs', ['earlyFuture']],
    ['源码/浏览器/分区事件.mjs', ['data-ov-rev-future']],
    ['源码/浏览器/自测.mjs', ['future-click']],
  ],
  B: [
    ['源码/模板/作战台.mjs', ['p2-ov-boardsubj', 'p2-ov-boards']],
    ['源码/浏览器/回炉.mjs', ['aria-label']],
    ['源码/浏览器/分区事件.mjs', ['p2-ov-boardsubj', 'p2-ov-boards']],
    ['源码/样式/页面.mjs', ['.p2-bkview']],
  ],
  C: [
    ['源码/浏览器/备份.mjs', ['buildBackup(opts)', 'includeView']],
    ['源码/浏览器/备份事件.mjs', ['不含筛选条件']],
    ['源码/模板/作战台.mjs', ['p2-bk-withview']],
    ['源码/样式/页面.mjs', ['.p2-bkview']],
  ],
  D: [
    ['源码/浏览器/自测.mjs', ['backup-view-option', 'board-keyboard']],
    ['源码/报告/报告.mjs', ['twelfthBatchCorrectedIds']],
    ['源码/报告/写出.mjs', ['quality-review-v52.json']],
    ['源码/报告/内部检查.mjs', ['qualityReview264']],
  ],
};
result.rollbackAnchors = {};
for (const [sec, list] of Object.entries(anchors)) {
  result.rollbackAnchors[sec] = [];
  for (const [rel, needles] of list) {
    const full = path.join(V2_DIR, rel);
    const text = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
    for (const n of needles) {
      const found = text != null && text.includes(n);
      result.rollbackAnchors[sec].push({ file: rel, needle: n, found });
      if (!found) result.errors.push(`rollback_anchor_missing: ${sec} ${rel} :: ${n}`);
    }
  }
}
result.missingInCheck = {
  mainGuardOrRoundGate: ['check-p209-prototype.mjs', 'round-gate.mjs'].filter((n) => zipFiles.has(n) || [...zipFiles.keys()].some((k) => k.endsWith('/' + n))),
};
addCheck('main_guard_and_round_gate_not_in_package', 0, result.missingInCheck.mainGuardOrRoundGate.length, result.missingInCheck.mainGuardOrRoundGate.length === 0);

const internalSrc = readText(path.join(V2_DIR, '源码/报告/内部检查.mjs'));
const icStart = internalSrc.indexOf('const checks = {');
const icEnd = internalSrc.indexOf('\n};', icStart);
const internalKeys = icStart >= 0 && icEnd > icStart ? [...internalSrc.slice(icStart, icEnd).matchAll(/^  ([A-Za-z0-9_]+):/gm)].map((x) => x[1]) : [];
const v52InternalKeys = internalKeys.filter((k) => k.startsWith('v52'));
result.internalCheckStatic = { count: internalKeys.length, v52Keys: v52InternalKeys, hasQualityReview244: internalKeys.includes('qualityReview244'), hasQualityReview264: internalKeys.includes('qualityReview264') };
addCheck('internal_check_keys_47', 47, internalKeys.length, internalKeys.length === 47);
addCheck('internal_check_v52_new_4', ['v52BackupOption', 'v52BoardKeyboard', 'v52FutureClick', 'v52QualityReview'], [...v52InternalKeys].sort(), v52InternalKeys.length === 4);
addCheck('internal_check_qualityReview264_replaced_244', true, { has264: internalKeys.includes('qualityReview264'), has244: internalKeys.includes('qualityReview244') }, internalKeys.includes('qualityReview264') && !internalKeys.includes('qualityReview244'));

const selftestSrc = readText(path.join(V2_DIR, '源码/浏览器/自测.mjs'));
result.selftestMarkers = { futureClick: selftestSrc.includes('future-click'), boardKeyboard: selftestSrc.includes('board-keyboard'), backupViewOption: selftestSrc.includes('backup-view-option') };
addCheck('selftest_three_v52_segments', true, result.selftestMarkers, Object.values(result.selftestMarkers).every(Boolean));

const publicCheckSrc = readText(path.join(V2_DIR, 'check-preview-v2.mjs'));
const publicV52Labels = ['v5.2 未来预告直达回炉', 'v5.2 薄弱板块键盘', 'v5.2 备份筛选可选', 'v5.2 质量事实审校 244→264', 'v5.2 维护 Skill 与一键门禁同步'];
result.publicCheckStatic = Object.fromEntries(publicV52Labels.map((l) => [l, publicCheckSrc.includes(l)]));
addCheck('public_check_five_v52_static_labels_present', 5, Object.values(result.publicCheckStatic).filter(Boolean).length, Object.values(result.publicCheckStatic).every(Boolean));

const notesWithPreReview = (quality.twelfthBatch || []).filter((x) => /预审/.test(x.note || '')).map((x) => x.id).sort();
result.qualityReview.preReviewNoteIds = notesWithPreReview;
addCheck('quality_five_corrected_notes_have_pre_review', ['P206-EXAM-0177', 'P206-EXAM-0289', 'P206-EXAM-0292', 'P206-EXAM-0302', 'P206-EXAM-0308'], notesWithPreReview, JSON.stringify(notesWithPreReview) === JSON.stringify(['P206-EXAM-0177', 'P206-EXAM-0289', 'P206-EXAM-0292', 'P206-EXAM-0302', 'P206-EXAM-0308']));
addCheck('quality_total_825', 825, quality.total, quality.total === 825);
addCheck('index_backup_version_5_2', 1, (indexText.match(/version:'5\.2'/g) || []).length, (indexText.match(/version:'5\.2'/g) || []).length === 1);

result.doc = {
  size: fs.statSync(DOC_PATH).size,
  sha256: sha256(fs.readFileSync(DOC_PATH)),
  keyClaims: {
    zipFiles: 46, zipBytes: 1291831, version: 'v5.2', schema: 'p209-exam-fusion/v5.2',
    internalChecks: 47, publicChecks: 44, changedFiles: 25, addedFiles: 1, totalFiles: 46,
    qualitySchema: 'p209-quality-review/v12', factChecked: 264, structuralOnly: 561, defects: 0, twelfthBatch: 20,
  },
};
result.verdict = result.errors.length === 0 ? 'PASS' : 'FAIL';
result.errorCount = result.errors.length;
result.warningCount = result.warnings.length;
result.summary = {
  zipVsDir: result.zipVsDir.identical ? '一致（46/46 逐文件 SHA-256 相同）' : `不一致（同 ${sameCount}；仅zip ${onlyInZip.length}；仅dir ${onlyInDir.length}；内容异 ${mismatches.length}）`,
  diffVsFormal: `相对正式 v5.1（45 文件）实际：改 ${modified.length}、增 ${added.length}、删 ${removed.length}、未变 ${unchanged.length}；交付说明声明 25 改/1 增/0 删/46 合计。`,
  report: { version: report.version, schema: report.schema, shaOk: report.sha256 === sha256(indexBuf), bytesOk: report.bytes === indexBuf.length },
  quality: { schema: quality.schema, factChecked: quality.summary?.factChecked, structuralOnly: quality.summary?.structuralOnly, twelfthBatch: quality.twelfthBatch?.length, summaryOk: canonical(quality.summary || {}) === canonical(expectedSummary) },
  originalHash: { rows: hashAudit.rows, mismatches: hashAudit.mismatches.length, missing: hashAudit.missing.length },
};

fs.writeFileSync(path.join(HERE, 'audit.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
console.log(result.verdict, 'errors=' + result.errorCount, 'warnings=' + result.warningCount);
console.log('zip vs dir:', result.summary.zipVsDir);
console.log('diff vs v5.1:', result.summary.diffVsFormal);
if (result.errors.length) for (const e of result.errors) console.log(' - ERROR', e);
if (result.warnings.length) for (const w of result.warnings) console.log(' - WARN', w);
process.exit(result.errors.length ? 1 : 0);