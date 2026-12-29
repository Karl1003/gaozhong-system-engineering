#!/usr/bin/env node
/* check-nextday-ready.mjs · P-204 第五棒前置：真实次日只读就绪扫描（草案）
 * 只读扫描 D:\Data\ShouzhongZhitong（可用环境变量 SZT_DATA_ROOT 覆盖），不写 D 盘、不改任何真实数据。
 * 输出：同目录 nextday-report.json；exit 0 仅表示脚本运行成功，就绪结论写在 report.readiness。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.SZT_DATA_ROOT || 'D:\\Data\\ShouzhongZhitong';
const REPORT_PATH = path.join(HERE, 'nextday-report.json');
const DAY_1227 = '2026-12-27';
const DAY_1228 = '2026-12-28';
const DAY_1229 = '2026-12-29';

const CACHE_OR_STARTUP_TOP = new Set([
  'Cache', 'Code Cache', 'GPUCache', 'GPUPersistentCache', 'GrShaderCache', 'ShaderCache',
  'DawnGraphiteCache', 'DawnWebGPUCache', 'Service Worker', 'Extension State', 'Network',
  'Dictionaries', 'tts-cache', 'Shared Dictionary', 'blob_storage'
]);
const STORAGE_EVIDENCE_ROOTS = ['Local Storage', 'IndexedDB', 'Session Storage', 'WebStorage', 'logs'];
const EVIDENCE_TOKENS = ['quiz_attempt', 'objective_attempt', 'relearn', 'attempt', 'duequeue', 'selfcount', '错题回炉'];

function pad2(n) { return String(n).length < 2 ? '0' + n : String(n); }
function localDay(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function localIso(d) {
  const tz = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return tz.toISOString().slice(0, 23) + (d.getTimezoneOffset() <= 0 ? '+' : '-') + pad2(Math.floor(Math.abs(d.getTimezoneOffset()) / 60)) + ':' + pad2(Math.abs(d.getTimezoneOffset()) % 60);
}
function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let n = 0;
  let i = 0;
  while ((i = haystack.indexOf(needle, i)) !== -1) { n += 1; i += needle.length; }
  return n;
}

const report = {
  schema: 'shouzhong/p204-nextday-readiness/v1',
  generatedAt: new Date().toISOString(),
  readOnly: true,
  root: ROOT,
  rootExists: false,
  scanScope: {
    allFiles: '递归 stat 全部文件，按本地时区 mtime 归日',
    evidenceContentDirs: STORAGE_EVIDENCE_ROOTS,
    excludedFromEvidence: [...CACHE_OR_STARTUP_TOP],
    evidenceTokens: EVIDENCE_TOKENS,
    note: '12-29 应用启动产生的 Cache/Code Cache/GPUCache/ShaderCache/logs 等只计入写入文件数，不计为学习证据；学习证据只从 Local Storage/IndexedDB/Session Storage/WebStorage/logs 内容读取。'
  },
  latestWrite: null,
  writesByDate: {},
  counts: { totalFiles: 0, on20261227: 0, on20261228: 0, on20261229: 0 },
  topLevelOn1229: [],
  startupCacheOn1229: { files: 0, note: '启动缓存/日志/运行时状态写入，不作为学习证据' },
  storageScan: { scannedFiles: [], files: [], dateHits: { [DAY_1227]: 0, [DAY_1228]: 0, [DAY_1229]: 0 }, evidenceHits: {}, attemptOrRelearnEvidence: false, filesWithEvidence: [] },
  readiness: { ready: false, conclusion: '未就绪', reasons: [] }
};

if (!fs.existsSync(ROOT)) {
  report.readiness.reasons.push('真实数据目录不存在：' + ROOT);
} else {
  report.rootExists = true;
  const all = [];
  function walk(dir, rel) {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_e) { return; }
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      const r = rel ? rel + '/' + ent.name : ent.name;
      let st;
      try { st = fs.statSync(full); } catch (_e) { continue; }
      if (st.isDirectory()) { walk(full, r); continue; }
      if (!st.isFile()) continue;
      all.push({ full, rel: r, size: st.size, mtimeMs: st.mtimeMs, mtime: st.mtime });
    }
  }
  walk(ROOT, '');
  all.sort((a, b) => b.mtimeMs - a.mtimeMs);

  report.counts.totalFiles = all.length;
  const dayCounts = {};
  for (const f of all) {
    const day = localDay(f.mtime);
    dayCounts[day] = (dayCounts[day] || 0) + 1;
  }
  report.writesByDate = Object.fromEntries(Object.entries(dayCounts).sort((a, b) => a[0] < b[0] ? -1 : 1));
  report.counts.on20261227 = dayCounts[DAY_1227] || 0;
  report.counts.on20261228 = dayCounts[DAY_1228] || 0;
  report.counts.on20261229 = dayCounts[DAY_1229] || 0;

  if (all.length) {
    const latest = all[0];
    report.latestWrite = { date: localDay(latest.mtime), mtime: localIso(latest.mtime), file: latest.full, rel: latest.rel, size: latest.size };
  }
  report.latestWriteDate = report.latestWrite ? report.latestWrite.date : '';

  const topMap = {};
  for (const f of all) {
    if (localDay(f.mtime) !== DAY_1229) continue;
    const top = f.rel.includes('/') ? f.rel.split('/')[0] : '(root)';
    topMap[top] = (topMap[top] || 0) + 1;
  }
  report.topLevelOn1229 = Object.entries(topMap).sort((a, b) => b[1] - a[1]).map(([top, count]) => ({ top, count, isStartupCacheOrLog: CACHE_OR_STARTUP_TOP.has(top) || top === 'logs' || top === '(root)' }));
  report.startupCacheOn1229.files = report.topLevelOn1229.filter((x) => x.isStartupCacheOrLog).reduce((n, x) => n + x.count, 0);
  report.startupCacheOn1229.note = '12-29 写入的 Cache/Code Cache/GPUCache/ShaderCache/Service Worker/Extension State/logs/根状态文件属于应用启动缓存或运行时状态，不计为 12-28 学习证据；Local Storage 等存储文件也需内容含 attempt/relearn 才计学习证据。';

  /* 只读扫描存储/日志内容（不读缓存目录，避免应用代码字符串造成假阳性） */
  const storageFiles = all.filter((f) => {
    const top = f.rel.includes('/') ? f.rel.split('/')[0] : '(root)';
    if (STORAGE_EVIDENCE_ROOTS.includes(top)) return true;
    return !f.rel.includes('/') && /\.json$/i.test(f.rel);
  });
  const evidenceHits = {};
  for (const t of EVIDENCE_TOKENS) evidenceHits[t] = 0;
  const dateHits = { [DAY_1227]: 0, [DAY_1228]: 0, [DAY_1229]: 0 };
  for (const f of storageFiles) {
    let buf;
    try {
      if (f.size > 16 * 1024 * 1024) {
        report.storageScan.files.push({ rel: f.rel, size: f.size, skipped: 'too-large' });
        continue;
      }
      buf = fs.readFileSync(f.full);
    } catch (e) {
      report.storageScan.files.push({ rel: f.rel, size: f.size, error: String(e && e.message || e) });
      continue;
    }
    const text = buf.toString('utf8') + '\n' + buf.toString('utf16le');
    const low = text.toLowerCase();
    const fileInfo = { rel: f.rel, size: f.size, mtimeDate: localDay(f.mtime), dateHits: {}, evidenceHits: {} };
    for (const d of [DAY_1227, DAY_1228, DAY_1229]) {
      const n = countOccurrences(text, d);
      if (n) { dateHits[d] += n; fileInfo.dateHits[d] = n; }
    }
    for (const t of EVIDENCE_TOKENS) {
      const n = countOccurrences(low, t.toLowerCase());
      if (n) { evidenceHits[t] += n; fileInfo.evidenceHits[t] = n; }
    }
    report.storageScan.scannedFiles.push(f.rel);
    report.storageScan.files.push(fileInfo);
  }
  report.storageScan.dateHits = dateHits;
  report.storageScan.evidenceHits = evidenceHits;
  const tokenHits = Object.values(evidenceHits).reduce((n, x) => n + x, 0);
  report.storageScan.attemptOrRelearnEvidence = tokenHits > 0;
  report.storageScan.filesWithEvidence = report.storageScan.files.filter((x) => x.evidenceHits && Object.keys(x.evidenceHits).length > 0).map((x) => x.rel);

  const storageHas1228 = dateHits[DAY_1228] > 0;
  const writesOn1228 = report.counts.on20261228;
  const reasons = [];
  if (writesOn1228 === 0) reasons.push('2026-12-28 真实数据目录 0 个文件写入');
  if (!report.storageScan.attemptOrRelearnEvidence) reasons.push('Local Storage/IndexedDB/Session Storage/WebStorage/logs 内容中未检出 attempt/relearn/quiz_attempt/objective_attempt 等学习证据');
  if (!storageHas1228) reasons.push('存储内容中 2026-12-28 出现 0 次（仅见 2026-12-27/2026-12-29 字样）');
  if (report.counts.on20261229 > 0) reasons.push('2026-12-29 有 ' + report.counts.on20261229 + ' 个写入文件，但属于应用启动缓存/运行时状态（不作为 12-28 学习证据）');
  const evidenceReady = report.storageScan.attemptOrRelearnEvidence && (writesOn1228 > 0 || storageHas1228);
  report.readiness = {
    ready: evidenceReady,
    conclusion: evidenceReady ? '就绪：已取到真实学习证据' : '未就绪：未取到 2026-12-28 真实学习证据',
    reasons,
    criteria: 'ready = 存储内容存在 attempt/relearn 学习证据 且（12-28 有写入 或 存储内容含 2026-12-28）；12-29 启动缓存不计入。'
  };
}

fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
console.log('P-204 nextday ready 扫描：root=' + ROOT);
console.log('总文件=' + report.counts.totalFiles + '；12-27写入=' + report.counts.on20261227 + '；12-28写入=' + report.counts.on20261228 + '；12-29写入=' + report.counts.on20261229);
console.log('最新写入：' + (report.latestWrite ? report.latestWrite.date + ' ' + report.latestWrite.rel + ' @ ' + report.latestWrite.mtime : '无'));
console.log('存储扫描：文件=' + report.storageScan.scannedFiles.length + '；attempt/relearn证据=' + report.storageScan.attemptOrRelearnEvidence + '；存储日期命中=' + JSON.stringify(report.storageScan.dateHits));
console.log('就绪结论：' + report.readiness.conclusion + '（ready=' + report.readiness.ready + '；exit 0 仅表示脚本运行成功）');
console.log('报告：' + REPORT_PATH);
process.exit(0);