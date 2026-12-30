// P-200 只读校验：P-210 六节样板题→考法卡映射建议草案 与 九面样板数据/exam-structured 一致
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..'); // 项目体系
const ws = path.resolve(root, '../../..'); // 学业工作台? root=项目体系 -> ../../.. = 高中系统工程? compute below
// root = 学业工作台/盘点/项目体系; content = root/../../content
const content = path.resolve(root, '../../content');
const propPath = path.join(here, 'proposals/20261230-P210题卡映射建议-草案.json');
const ninePath = path.join(root, '回执/P-209/六科九面样板数据-v0.1.json');
const errors = [];
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const prop = json(propPath);
const nine = json(ninePath);
if (prop.schema !== 'shouzhong/p200/p210-question-card-map-proposal/v0.1') errors.push('schema mismatch');
if (!Array.isArray(prop.sections) || prop.sections.length !== 6) errors.push('sections != 6');
const sampleBySection = new Map((nine.subjects || []).map((s) => [s.sectionId, s]));
if (sampleBySection.size !== 6) errors.push('nine subjects != 6');

const exams = new Map();
for (const code of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned']) {
  const raw = json(path.join(content, 'knowledge/exam-structured', code + '.json'));
  const arr = Array.isArray(raw) ? raw : raw.records || [];
  for (const r of arr) exams.set(r.id, r);
}
if (exams.size !== 825) errors.push('exam records != 825');

let candidateCount = 0;
for (const sec of prop.sections || []) {
  const s = sampleBySection.get(sec.sectionId);
  if (!s) { errors.push('unknown section ' + sec.sectionId); continue; }
  if (sec.subject !== s.subjectName) errors.push(`${sec.sectionId} subject mismatch`);
  if (sec.sectionTitle !== s.sectionTitle) errors.push(`${sec.sectionId} sectionTitle mismatch`);
  if (sec.questionId !== s.questionId) errors.push(`${sec.sectionId} questionId mismatch`);
  if (sec.questionTitle !== s.questionTitle) errors.push(`${sec.sectionId} questionTitle mismatch`);
  if (sec.directHitNow !== false) errors.push(`${sec.sectionId} directHitNow must be false`);
  const cands = sec.candidates || [];
  if (!cands.length) errors.push(`${sec.sectionId} no candidates`);
  if (cands.filter((c) => c.role === 'primary').length !== 1) errors.push(`${sec.sectionId} primary candidate != 1`);
  for (const c of cands) {
    candidateCount += 1;
    const rec = exams.get(c.examId);
    if (!rec) { errors.push(`${sec.sectionId} missing exam ${c.examId}`); continue; }
    if (rec.subject !== sec.subject) errors.push(`${sec.sectionId} ${c.examId} subject=${rec.subject}`);
    if (rec.cardId !== c.cardId) errors.push(`${sec.sectionId} ${c.examId} cardId=${rec.cardId} expected ${c.cardId}`);
    if (rec.name !== c.name) errors.push(`${sec.sectionId} ${c.examId} name=${rec.name} expected ${c.name}`);
  }
}

// 直接命中验证：样例 questionId 在全区 records 原文/键中均无
let directHits = 0;
for (const s of nine.subjects || []) {
  const token = s.questionId;
  for (const rec of exams.values()) {
    if (JSON.stringify(rec).includes(token)) directHits += 1;
  }
}
if (directHits !== 0) errors.push(`sample questionId direct hits in records = ${directHits}, expected 0`);

if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log(`check-p210-question-card-map: PASS 6 节 / ${candidateCount} 个候选 / 直接命中 ${directHits}（全部为建议，不改 exam-structured）`);