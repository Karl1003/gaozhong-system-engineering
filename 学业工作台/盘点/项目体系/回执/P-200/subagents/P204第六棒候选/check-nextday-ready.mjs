#!/usr/bin/env node
/* P-204 第五棒 · 真实次日只读就绪检查（只读 stat/扫描 D 盘，不写 D 盘；只写本目录结果 JSON）
   运行：node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-204\check-nextday-ready.mjs"（可加 --json / --day=YYYY-MM-DD）
   口径：
     - 目标「次日」默认 2026-12-28（SX-4-4 自评/练习日 2026-12-27 的次日）。
     - 就绪 = ① 目标日在 D:\Data\ShouzhongZhitong 有文件写入；且 ② 存储层（Local Storage / IndexedDB）出现目标日日期串
       并与学习关键词（quiz_attempt / relearn / attempt）同文件命中 → 才判「检测到真实次日学习证据（仍需人工只读复核）」。
     - 非目标日的后续写入（如 12-29 的 Cache / Code Cache / GPUCache / logs / window-state / leveldb 等）只作
       「应用启动/界面缓存写入」记录，不当作学习证据；不伪造、不用注入/受控结果替代真实次日。
   退出码：扫描成功即 0（就绪与否都 0，结论写在 ready 字段）；仅扫描异常时非 0。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REAL_DATA = 'D:\\Data\\ShouzhongZhitong';
const dayArg = (process.argv.find((a) => a.startsWith('--day=')) || '').split('=')[1];
const NEXT_DAY = /^\d{4}-\d{2}-\d{2}$/.test(dayArg || '') ? dayArg : '2026-12-28';
const PREV_DAY = (() => { const d = new Date(NEXT_DAY + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); })();

function pad(n) { return String(n).padStart(2, '0'); }
function localDay(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function localIso(d) { return localDay(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }

function walk(dir, out) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.isFile()) {
      try { const st = fs.statSync(full); out.push({ full, rel: path.relative(REAL_DATA, full), size: st.size, mtime: st.mtime, day: localDay(st.mtime), ms: st.mtimeMs }); } catch (e) { /* 只读跳过不可读项 */ }
    }
  }
}

const rootExists = fs.existsSync(REAL_DATA);
const files = [];
if (rootExists) walk(REAL_DATA, files);

const byDay = {};
for (const f of files) byDay[f.day] = (byDay[f.day] || 0) + 1;
const recentDays = Object.keys(byDay).filter((d) => d >= '2026-12-23').sort().map((d) => ({ day: d, files: byDay[d] }));
const filesOnNextDay = files.filter((f) => f.day === NEXT_DAY);
const filesAfterNextDay = files.filter((f) => f.day > NEXT_DAY);
const latest = files.slice().sort((a, b) => b.ms - a.ms)[0] || null;

function topFolder(rel) { const parts = rel.split(path.sep); return parts.length > 1 ? parts[0] : '(根目录文件)'; }
const afterByTop = {};
for (const f of filesAfterNextDay) { const k = topFolder(f.rel); afterByTop[k] = (afterByTop[k] || 0) + 1; }

/* 存储层扫描（只读）：Local Storage / IndexedDB / blob_storage */
const STORAGE_DIRS = ['Local Storage', 'IndexedDB', 'blob_storage'];
const storageFiles = [];
for (const sd of STORAGE_DIRS) {
  const dir = path.join(REAL_DATA, sd);
  if (fs.existsSync(dir)) walk(dir, storageFiles);
}
const KEY_SPLIT = { quiz_attempt: /quiz_attempt/gi, relearn: /relearn/gi, attempt: /attempt/gi };
function countRe(s, re) { const m = s.match(re); return m ? m.length : 0; }
const storageScan = {
  dirs: STORAGE_DIRS,
  files: storageFiles.length,
  recentFiles: [],
  dateHitsNextDay: 0,
  keywordHits: { quiz_attempt: 0, relearn: 0, attempt: 0 },
  evidenceFilesNextDay: [],
  evidenceHitCountNextDay: 0
};
for (const f of storageFiles) {
  if (f.day < PREV_DAY) continue;
  let buf = Buffer.alloc(0);
  try { buf = fs.readFileSync(f.full); } catch (e) { continue; }
  const text = buf.toString('utf16le') + '\n' + buf.toString('latin1');
  const dHit = countRe(text, new RegExp(NEXT_DAY, 'g'));
  const k = { quiz_attempt: countRe(text, KEY_SPLIT.quiz_attempt), relearn: countRe(text, KEY_SPLIT.relearn), attempt: countRe(text, KEY_SPLIT.attempt) };
  if (f.day === NEXT_DAY || dHit > 0 || (k.quiz_attempt + k.relearn) > 0) {
    storageScan.recentFiles.push({ file: f.rel, size: f.size, day: f.day, mtime: localIso(f.mtime), dateHitsNextDay: dHit, keywordHits: k });
  }
  if (f.day >= NEXT_DAY) {
    storageScan.dateHitsNextDay += dHit;
    storageScan.keywordHits.quiz_attempt += k.quiz_attempt;
    storageScan.keywordHits.relearn += k.relearn;
    storageScan.keywordHits.attempt += k.attempt;
    const learningHit = k.quiz_attempt + k.relearn + k.attempt;
    if (dHit > 0 && learningHit > 0) {
      storageScan.evidenceFilesNextDay.push({ file: f.rel, day: f.day, dateHitsNextDay: dHit, keywordHits: k });
      storageScan.evidenceHitCountNextDay += Math.min(dHit, learningHit);
    }
  }
}

const ready = rootExists && filesOnNextDay.length > 0 && storageScan.evidenceFilesNextDay.length > 0;
const reasons = [];
if (!rootExists) reasons.push('真实数据目录不存在：' + REAL_DATA);
if (rootExists && filesOnNextDay.length === 0) reasons.push(NEXT_DAY + ' 当日写入文件数=0（无真实次日落盘动作）');
if (storageScan.evidenceFilesNextDay.length === 0) reasons.push('存储层（Local Storage / IndexedDB / blob_storage）未见 ' + NEXT_DAY + ' 日期串与 quiz_attempt/relearn/attempt 同文件命中');
if (filesAfterNextDay.length > 0) reasons.push(NEXT_DAY + ' 之后有 ' + filesAfterNextDay.length + ' 个文件写入（' + Object.keys(afterByTop).sort().map((k) => k + '×' + afterByTop[k]).join('、') + '）：属桌面端启动/界面缓存与当日存储，不当作 ' + NEXT_DAY + ' 学习次日证据');

const summary = {
  schema: 'shouzhong/p204-nextday-ready/v1',
  at: new Date().toISOString(),
  root: REAL_DATA,
  rootExists,
  targetNextDay: NEXT_DAY,
  previousDay: PREV_DAY,
  totalFiles: files.length,
  latestWrite: latest ? { file: latest.rel, day: latest.day, mtime: localIso(latest.mtime), mtimeIso: latest.mtime.toISOString() } : null,
  latestWriteDay: latest ? latest.day : '',
  writesOnNextDay: filesOnNextDay.length,
  writesAfterNextDay: filesAfterNextDay.length,
  afterNextDayByTopFolder: afterByTop,
  recentDays,
  storageScan,
  ready,
  conclusion: ready
    ? '检测到 ' + NEXT_DAY + ' 真实写入且存储层有日期串 + attempt/relearn 同文件命中（仍需人工只读复核具体事件后才算真实次日确认）'
    : '未就绪（待核：未取到真实次日学习证据）——不得用 12-29 启动缓存或注入/受控复现替代',
  reasons,
  checks: {
    A_filesWrittenOnNextDay: filesOnNextDay.length > 0,
    B_storageHasNextDayDateAndLearningKeyword: storageScan.evidenceFilesNextDay.length > 0,
    C_laterWritesAreNotEvidence: filesAfterNextDay.length >= 0
  }
};
fs.writeFileSync(path.join(HERE, 'check-nextday-ready-result.json'), JSON.stringify(summary, null, 2), 'utf8');

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log('真实次日只读就绪检查（目标次日 ' + NEXT_DAY + '；只读 ' + REAL_DATA + '）');
  console.log('文件总数：' + summary.totalFiles + '；最新写入：' + (latest ? localIso(latest.mtime) + '（' + latest.day + '）' + latest.rel : '无'));
  console.log('按日文件数（12-23 起）：' + recentDays.map((x) => x.day + '=' + x.files).join(' '));
  console.log(NEXT_DAY + ' 写入数：' + filesOnNextDay.length + '；之后写入数：' + filesAfterNextDay.length + (filesAfterNextDay.length ? '（' + Object.keys(afterByTop).sort().map((k) => k + '×' + afterByTop[k]).join('、') + '）' : ''));
  console.log('存储层扫描：' + storageScan.files + ' 文件；' + NEXT_DAY + ' 日期串命中=' + storageScan.dateHitsNextDay + '；关键词命中 quiz_attempt=' + storageScan.keywordHits.quiz_attempt + ' relearn=' + storageScan.keywordHits.relearn + ' attempt=' + storageScan.keywordHits.attempt + '；同文件证据=' + storageScan.evidenceFilesNextDay.length);
  console.log('结论：' + (ready ? 'READY' : 'NOT_READY') + ' · ' + summary.conclusion);
  reasons.forEach((r) => console.log('  - ' + r));
  console.log('结果：已写 ' + path.join('回执', 'P-204', 'check-nextday-ready-result.json') + '（未写 D 盘）');
}
process.exitCode = 0;