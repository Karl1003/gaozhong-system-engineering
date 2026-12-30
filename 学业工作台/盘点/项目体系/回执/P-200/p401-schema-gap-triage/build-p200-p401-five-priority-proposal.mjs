import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p401-five-priority-proposal/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const WORKLIST = path.join(root, '盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P401补关系工作表-160题.csv');
const TRIAGE_JSON = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES_JSON = path.join(root, 'content/learning/types.json');
const QUESTION_MAP = path.join(root, 'content/learning/question-map.json');
const OUT_CSV = path.join(here, '20261231-P401五题优先补关系建议.csv');
const OUT_JSON = path.join(here, '20261231-P401五题优先补关系建议.json');
const EXPECTED_WORKLIST_SHA = '7037f4e49f2a65493caa4ad17e62a77c468c5e89b462b5348bb62e640399224a';
const EXPECTED_TYPES_SHA = 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe';
const EXPECTED_P401_QUESTION_MAP_SHA = 'ee3decb7a09c19968d52a92967acfefacce3ad53ebea13f511bd5c6e1c31153e';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cur += '"'; i += 1; } else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (ch === '\r') { /* skip */ }
    else cur += ch;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c !== ''));
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(rows) {
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

const workBuf = fs.readFileSync(WORKLIST);
const workSha = sha256(workBuf);
if (workSha !== EXPECTED_WORKLIST_SHA) {
  console.error(`原 160 题工作表 SHA 已变化：${workSha}（预期 ${EXPECTED_WORKLIST_SHA}）；请先核查再重跑分诊/建议包`);
  process.exit(2);
}

const typesBuf = fs.readFileSync(TYPES_JSON);
const typesSha = sha256(typesBuf);
if (typesSha !== EXPECTED_TYPES_SHA) {
  console.error(`P-401 types.json SHA 已变化：${typesSha}（预期 ${EXPECTED_TYPES_SHA}）；请先重跑分诊再生成建议包`);
  process.exit(2);
}

const qmBuf = fs.readFileSync(QUESTION_MAP);
const qmSha = sha256(qmBuf);
if (qmSha !== EXPECTED_P401_QUESTION_MAP_SHA) {
  console.error(`P-401 question-map.json SHA 已变化：${qmSha}（预期 ${EXPECTED_P401_QUESTION_MAP_SHA}）；可能 owner 已落关系，请先重跑分诊与覆盖单再决定是否重出建议包`);
  process.exit(2);
}

const triage = JSON.parse(fs.readFileSync(TRIAGE_JSON, 'utf8'));
const candidates = triage.mappableCandidates || [];
if (candidates.length !== 5) {
  console.error(`分诊 mappableCandidates 期望 5 条，实际 ${candidates.length}；请先重跑分诊`);
  process.exit(2);
}

const types = JSON.parse(typesBuf.toString('utf8'));
const sections = types.sections || {};
for (const c of candidates) {
  const sec = sections[c.candidateSecId];
  if (!sec) { console.error(`候选节不存在于 live types.json：${c.candidateSecId}`); process.exit(2); }
  if (sec.subject && sec.subject !== c.subjectCode) { console.error(`候选节学科不符：${c.questionId} ${c.candidateSecId}`); process.exit(2); }
  if (!(sec.types || []).some((t) => t.id === c.candidateTypeId)) { console.error(`候选题型不存在于 ${c.candidateSecId}：${c.candidateTypeId}`); process.exit(2); }
}

const table = parseCsv(workBuf.toString('utf8'));
const head = table[0].map((h) => h.trim());
const idx = Object.fromEntries(head.map((h, i) => [h, i]));
const need = ['subjectCode', 'subjectName', 'questionId', 'sourceVersion', 'cardId', 'knowledge', 'questionType', 'p401Status', 'existingSecId', 'existingTypeId', 'existingLevel', 'candidateSecId', 'candidateTypeId', 'candidateLevel', 'notes'];
for (const col of need) {
  if (!(col in idx)) { console.error(`工作表缺列：${col}`); process.exit(2); }
}

const byId = new Map();
for (let i = 1; i < table.length; i += 1) {
  const r = table[i];
  byId.set((r[idx.questionId] || '').trim(), r);
}

const outRows = [head];
const records = [];
for (const c of candidates) {
  const src = byId.get(c.questionId);
  if (!src) { console.error(`160 题工作表找不到：${c.questionId}`); process.exit(2); }
  const r = head.map((h) => src[idx[h]] ?? '');
  r[idx.candidateSecId] = c.candidateSecId;
  r[idx.candidateTypeId] = c.candidateTypeId;
  r[idx.candidateLevel] = '';
  const note = `P-200 分诊建议（advisory，非正式关系）；candidateLevel 留空由 P-401 owner 定级；依据：${c.note}`;
  r[idx.notes] = note;
  outRows.push(r);
  records.push({
    questionId: c.questionId,
    subjectCode: c.subjectCode,
    subjectName: r[idx.subjectName],
    cardId: r[idx.cardId],
    sourceVersion: r[idx.sourceVersion],
    knowledge: r[idx.knowledge],
    questionType: r[idx.questionType],
    p401Status: r[idx.p401Status],
    existingSecId: r[idx.existingSecId],
    existingTypeId: r[idx.existingTypeId],
    existingLevel: r[idx.existingLevel],
    candidateSecId: c.candidateSecId,
    candidateTypeId: c.candidateTypeId,
    candidateLevel: '',
    note,
  });
}

fs.writeFileSync(OUT_CSV, writeCsv(outRows), 'utf8');
const payload = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  advisory: true,
  writesP401: false,
  needsOwnerReview: true,
  sourceWorklist: '回执/P-200/p209-p401-relation-coverage/20261230-P401补关系工作表-160题.csv',
  sourceWorklistSha256: workSha,
  sourceTriage: '回执/P-200/p401-schema-gap-triage/20261231-P200-P401题关系缺口分诊.json',
  sourceTriageSha256: sha256(fs.readFileSync(TRIAGE_JSON)),
  sourceTypes: 'content/learning/types.json',
  sourceTypesSha256: typesSha,
  sourceQuestionMapSha256: qmSha,
  candidateLevelPolicy: 'leave-blank-for-P401-owner',
  count: records.length,
  rows: records,
};
fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`WROTE ${path.basename(OUT_CSV)} (${fs.statSync(OUT_CSV).size} bytes) / ${path.basename(OUT_JSON)} (${fs.statSync(OUT_JSON).size} bytes)`);
console.log(`SNAPSHOT candidates=${records.length} subjects=${[...new Set(records.map((r) => r.subjectCode))].join('/')} level=blank advisory=true writesP401=false`);
