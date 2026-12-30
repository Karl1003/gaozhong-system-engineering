import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const REPO = path.resolve(PROJECT_SYSTEM, '..', '..', '..');
const WS = path.join(REPO, '学业工作台');
const QMAP = path.join(WS, 'content', 'learning', 'question-map.json');
const BANKS = path.join(WS, 'content', 'quiz', 'banks');
const JSON_PATH = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'proposals', '20261230-P210-needs-repair30-修复工单.json');
const MD_PATH = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'proposals', '20261230-P210-needs-repair30-修复工单.md');
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const norm = (p) => p.replace(/\\/g, '/');
const errors = [];
const must = (ok, msg) => { if (!ok) errors.push(msg); };
const doc = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const md = fs.readFileSync(MD_PATH, 'utf8');
must(doc.schema === 'shouzhong/p200/p210-needs-repair-workorder/v1', 'schema mismatch');
must(doc.entries.length === 30, 'entries != 30');
must(doc.summary.totalNeedsRepair === 30, 'summary total != 30');
const want = { 'SX-4-4': 9, 'WL-3-4': 7, 'HX-1-2': 9, 'SW-1-2': 5, 'YW-1-1': 0, 'YY-0-2': 0 };
for (const r of doc.summary.bySection) must(r.needsRepair === want[r.sectionId], `${r.sectionId} count ${r.needsRepair} != ${want[r.sectionId]}`);
for (const e of doc.entries) {
  must(e.questionMap.status === 'needs-repair', `${e.id} status=${e.questionMap.status}`);
  must(JSON.stringify([...e.questionMap.statusDefects].sort()) === JSON.stringify(['missing-answer', 'missing-solution']), `${e.id} defects=${JSON.stringify(e.questionMap.statusDefects)}`);
  must(e.bank.found === true, `${e.id} bank not found`);
  must(e.bank.duplicateMatches === 1, `${e.id} duplicateMatches=${e.bank.duplicateMatches}`);
  must(e.bank.hasAnswer === false && e.bank.hasSolution === false, `${e.id} bank flags not false`);
  must(typeof e.bank.stem === 'string' && e.bank.stem.trim().length > 0, `${e.id} stem empty`);
  must(typeof e.bank.sourceFile === 'string' && e.bank.sourceFile.trim().length > 0, `${e.id} sourceFile empty`);
  must(Array.isArray(e.bank.locatorMissing), `${e.id} locatorMissing not array`);
  must(typeof e.bank.hasSourceRef === 'boolean', `${e.id} hasSourceRef not boolean`);
  must(e.bank.hasSourceRef === (typeof e.bank.sourceRef === 'string' && e.bank.sourceRef.trim().length > 0), `${e.id} hasSourceRef inconsistent`);
  must(e.bank.sourcePathExists === true, `${e.id} sourcePath missing ${e.bank.sourcePath}`);
  must(md.includes(e.id), `MD missing id ${e.id}`);
}
must(doc.summary.locatorGapEntries === doc.entries.filter(e => e.bank.locatorMissing.length > 0).length, 'locatorGapEntries inconsistent');
must(doc.summary.missingSourceRefEntries === doc.entries.filter(e => !e.bank.hasSourceRef).length, 'missingSourceRefEntries inconsistent');
must(doc.summary.ocrTrueEntries === doc.entries.filter(e => e.bank.ocr === true).length, 'ocrTrueEntries inconsistent');
must(doc.summary.sourcePathExistsEntries === 30, 'sourcePathExistsEntries != 30');
must(doc.summary.sourceLineMatchedEntries === doc.entries.filter(e => e.bank.sourceLineHint !== null).length, 'sourceLineMatchedEntries inconsistent');
must(md.includes('定位元数据缺口直方'), 'MD missing locator gap warning');
must(doc.sources.questionMap.sha256 === shaFile(QMAP), 'question-map hash changed since workorder build');
const banksNow = fs.readdirSync(BANKS).filter(f => f.endsWith('.json')).sort();
must(banksNow.length === doc.sources.banks.length, 'bank file count changed');
const byFile = new Map(doc.sources.banks.map(b => [path.basename(b.file), b]));
for (const f of banksNow) {
  const full = path.join(BANKS, f);
  const rec = byFile.get(f);
  must(!!rec, `bank not in doc ${f}`);
  if (rec) must(rec.sha256 === shaFile(full), `bank hash changed ${f}`);
}
for (const k of ['## 汇总', '## 逐科逐题修复清单', '## owner 验收与边界', '## 五项原则验收表', '## 开源借鉴卡']) {
  must(md.includes(k), `MD missing section ${k}`);
}
const beforeJson = shaFile(JSON_PATH);
const beforeMd = shaFile(MD_PATH);
must(beforeJson === shaFile(JSON_PATH) && beforeMd === shaFile(MD_PATH), 'output hash changed during check');
if (errors.length) {
  console.error('FAIL: ' + errors.join(' ; '));
  process.exit(1);
}
console.log(`check-p210-needs-repair-workorder: PASS entries=${doc.entries.length} (SX 9 / WL 7 / HX 9 / SW 5) · 全部唯一命中 banks · flags missing answer+solution · locatorGap=${doc.summary.locatorGapEntries} / missingSourceRef=${doc.summary.missingSourceRefEntries} · question-map/banks hashes match`);
console.log(` - json sha256=${beforeJson}`);
console.log(` - md sha256=${beforeMd}`);
