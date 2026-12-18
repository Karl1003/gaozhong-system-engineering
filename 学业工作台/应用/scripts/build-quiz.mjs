#!/usr/bin/env node
/* build-quiz.mjs — 真实题库内容源 → 按需加载的 data/quiz 分片
   原则：首屏不载题；每科/每来源单独分片；生成物只用相对路径与固定键序。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.resolve(APP, '..', 'content');
const SRC = path.join(CONTENT, 'quiz');
const OUT = path.join(APP, 'data', 'quiz');
const INDEX_OUT = path.join(APP, 'data', 'quiz-index.js');

function fail(msg) {
  console.error('build-quiz：FAIL ' + msg);
  process.exit(1);
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stable(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function writeFileIfChanged(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
  fs.writeFileSync(file, text);
}

const manifestPath = path.join(SRC, 'manifest.json');
if (!fs.existsSync(manifestPath)) fail('缺少 content/quiz/manifest.json');
const manifest = readJson(manifestPath);
if (manifest.schema !== 'quiz/manifest/v1') fail('manifest.schema 不是 quiz/manifest/v1');
if (!Array.isArray(manifest.files) || !manifest.files.length) fail('manifest.files 为空');

const banksDir = path.join(SRC, 'banks');
if (!fs.existsSync(banksDir)) fail('缺少 content/quiz/banks/');
const expectedFiles = new Set(manifest.files.map((f) => f.file));
const actualFiles = fs.readdirSync(banksDir).filter((f) => f.endsWith('.json'));
for (const f of actualFiles) {
  if (!expectedFiles.has(f)) fail(`未登记的题库分片：${f}`);
}

fs.mkdirSync(OUT, { recursive: true });
const keep = new Set();
let total = 0;
const subjects = {};
const sources = [];
const seenIds = new Set();

for (const entry of manifest.files) {
  const srcFile = path.join(banksDir, entry.file);
  if (!fs.existsSync(srcFile)) fail(`缺分片：${entry.file}`);
  const bank = readJson(srcFile);
  if (bank.schema !== 'quiz-bank/v1') fail(`${entry.file} schema 错误`);
  if (!Array.isArray(bank.items) || bank.items.length !== entry.count) fail(`${entry.file} 题数与 manifest 不一致`);
  for (const item of bank.items) {
    if (!item.id || seenIds.has(item.id)) fail(`重复或空 id：${item.id}`);
    seenIds.add(item.id);
  }
  total += bank.items.length;
  subjects[bank.subject] = (subjects[bank.subject] || 0) + bank.items.length;
  const key = `${entry.source}-${entry.subject}`;
  const outName = `${key}.js`;
  keep.add(outName);
  const payload = {
    schema: 'quiz-bank/v1',
    key: `${entry.source}|${entry.subject}`,
    source: entry.source,
    subject: entry.subject,
    subjectName: bank.subjectName,
    sourceTitle: bank.sourceTitle,
    count: bank.items.length,
    items: bank.items
  };
  const text = `/* 由 content/quiz/${entry.file} 生成，勿手改 */\nwindow.WB_QUIZ_BANKS=window.WB_QUIZ_BANKS||{};\nwindow.WB_QUIZ_BANKS[${JSON.stringify(payload.key)}]=${JSON.stringify(payload)};\n`;
  writeFileIfChanged(path.join(OUT, outName), text);
}

for (const f of fs.readdirSync(OUT)) {
  if (f.endsWith('.js') && !keep.has(f)) fs.unlinkSync(path.join(OUT, f));
}

const sourceList = (manifest.sources || []).map((s) => {
  const files = manifest.files.filter((f) => f.source === s.id);
  const bySubject = {};
  for (const f of files) bySubject[f.subject] = (bySubject[f.subject] || 0) + f.count;
  const clean = {};
  for (const k of Object.keys(bySubject).sort()) clean[k] = bySubject[k];
  return { id: s.id, title: s.title, kind: s.kind, authority: s.authority, note: s.note, count: s.count, bySubject: clean };
});

const index = {
  schema: 'quiz-index/v1',
  source: 'content/quiz/manifest.json',
  policy: manifest.policy,
  counts: { total, bySubject: subjects, bySource: manifest.counts.bySource, byKind: manifest.counts.byKind },
  sources: sourceList.map((s) => ({
    id: s.id,
    title: s.title,
    kind: s.kind,
    authority: s.authority,
    note: s.note,
    count: s.count,
    bySubject: s.bySubject,
    files: manifest.files.filter((f) => f.source === s.id).map((f) => ({ subject: f.subject, count: f.count, file: `data/quiz/${f.source}-${f.subject}.js` }))
  }))
};

writeFileIfChanged(INDEX_OUT, `/* 由 content/quiz/manifest.json 生成，勿手改 */\nwindow.WB_QUIZ_INDEX=${stable(index)};\n`);
console.log(`build-quiz：${manifest.files.length} 个分片 / ${total} 题 / index ${fs.statSync(INDEX_OUT).size} B`);
console.log(JSON.stringify(subjects));