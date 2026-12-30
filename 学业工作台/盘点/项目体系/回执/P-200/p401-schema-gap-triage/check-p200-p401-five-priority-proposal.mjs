import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const CSV = path.join(here, '20261231-P401五题优先补关系建议.csv');
const JSONF = path.join(here, '20261231-P401五题优先补关系建议.json');
const TRIAGE = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES = path.join(root, 'content/learning/types.json');
const EXPECTED_WORKLIST_SHA = '7037f4e49f2a65493caa4ad17e62a77c468c5e89b462b5348bb62e640399224a';
const EXPECTED_TRIAGE_SOURCE_SHA = '107ec8d8389cb102ae1101699a2a356a9236cdf7e31650295ea86c6e5ed4b128';
const EXPECTED_TYPES_SHA = 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe';
const EXPECTED_QUESTION_MAP_SHA = 'ee3decb7a09c19968d52a92967acfefacce3ad53ebea13f511bd5c6e1c31153e';
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let pass = 0; let total = 0;
const check = (name, cond, detail = '') => {
  total += 1;
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
};

function parseCsv(text) {
  const rows = [];
  let row = []; let cur = ''; let inQuotes = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i += 1; } else inQuotes = false; } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (ch === '\r') { /* skip */ }
    else cur += ch;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c !== ''));
}

const rawCsv = fs.readFileSync(CSV);
const csvText = rawCsv.toString('utf8');
const table = parseCsv(csvText);
const head = table[0];
const idx = Object.fromEntries(head.map((h, i) => [h, i]));
const j = JSON.parse(fs.readFileSync(JSONF, 'utf8'));
const triage = JSON.parse(fs.readFileSync(TRIAGE, 'utf8'));
const types = JSON.parse(fs.readFileSync(TYPES, 'utf8'));

check('JSON schema v0.1 + advisory=true + writesP401=false + needsOwnerReview=true', j.schema === 'shouzhong/p200/p401-five-priority-proposal/v0.1' && j.advisory === true && j.writesP401 === false && j.needsOwnerReview === true, JSON.stringify({ s: j.schema, a: j.advisory, w: j.writesP401 }));
check('JSON count=5 且 rows 长度 5', j.count === 5 && Array.isArray(j.rows) && j.rows.length === 5, `count=${j.count} len=${j.rows?.length}`);
check('CSV：UTF-8 BOM + 15 列表头 + 5 数据行', rawCsv[0] === 0xEF && rawCsv[1] === 0xBB && rawCsv[2] === 0xBF && head.length === 15 && table.length === 6, `bom=${rawCsv.slice(0, 3).toString('hex')} cols=${head.length} rows=${table.length}`);
const csvRows = table.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
check('CSV 题号与 JSON 行逐项一致（5/5，无重无漏）', csvRows.length === 5 && csvRows.every((r, i) => r.questionId === j.rows[i].questionId) && new Set(csvRows.map((r) => r.questionId)).size === 5, JSON.stringify(csvRows.map((r) => r.questionId)));
const cands = triage.mappableCandidates || [];
check('5 题/候选对与 triage mappableCandidates 完全一致', cands.length === 5 && j.rows.every((r, i) => r.questionId === cands[i].questionId && r.candidateSecId === cands[i].candidateSecId && r.candidateTypeId === cands[i].candidateTypeId && r.subjectCode === cands[i].subjectCode), JSON.stringify(j.rows.map((r) => `${r.questionId}:${r.candidateSecId}/${r.candidateTypeId}`)));
check('candidateLevel 全部留空（CSV 与 JSON）', csvRows.every((r) => r.candidateLevel === '') && j.rows.every((r) => r.candidateLevel === '') && j.candidateLevelPolicy === 'leave-blank-for-P401-owner', JSON.stringify(csvRows.map((r) => r.candidateLevel)));
const liveBad = j.rows.filter((r) => {
  const sec = (types.sections || {})[r.candidateSecId];
  return !sec || (sec.subject && sec.subject !== r.subjectCode) || !(sec.types || []).some((t) => t.id === r.candidateTypeId);
});
check('5 个候选 secId/typeId 在 live types.json 存在且学科匹配（5/5）', liveBad.length === 0, JSON.stringify(liveBad.map((r) => r.questionId)));
check('候选列已填 / 原 existing 三列仍空 / p401Status 均为 unmapped-alias-miss', csvRows.every((r) => r.candidateSecId && r.candidateTypeId && r.existingSecId === '' && r.existingTypeId === '' && r.existingLevel === '' && r.p401Status === 'unmapped-alias-miss'), JSON.stringify(csvRows.map((r) => r.p401Status)));
check('每行 notes 含 advisory、level 留空声明与 triage 依据', csvRows.every((r) => /advisory/.test(r.notes) && /candidateLevel 留空由 P-401 owner 定级/.test(r.notes) && r.notes.includes('依据：')), csvRows[0]?.notes || '');
check('记录源哈希：工作表白名单 + 分诊 JSON + types + question-map', j.sourceWorklistSha256 === EXPECTED_WORKLIST_SHA && j.sourceTriageSha256 === EXPECTED_TRIAGE_SOURCE_SHA && j.sourceTypesSha256 === EXPECTED_TYPES_SHA && j.sourceQuestionMapSha256 === EXPECTED_QUESTION_MAP_SHA, JSON.stringify({ w: j.sourceWorklistSha256, t: j.sourceTriageSha256, y: j.sourceTypesSha256, q: j.sourceQuestionMapSha256 }));
check('CSV 行字段与 JSON rows 对应字段一致（subjectName/cardId/knowledge/questionType/notes）', csvRows.every((r, i) => {
  const x = j.rows[i];
  return r.subjectCode === x.subjectCode && r.subjectName === x.subjectName && r.cardId === x.cardId && r.sourceVersion === x.sourceVersion && r.knowledge === x.knowledge && r.questionType === x.questionType && r.notes === x.note;
}));
check('generatedAt 为 ISO 时间且 5 题来自 HX/SW/WL（2/2/1）', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(j.generatedAt) && JSON.stringify(j.rows.reduce((a, r) => { a[r.subjectCode] = (a[r.subjectCode] || 0) + 1; return a; }, {})) === JSON.stringify({ HX: 2, SW: 2, WL: 1 }), j.generatedAt);
check('分诊 JSON 当前仍为 5 条可直接映射候选且源 SHA 匹配', sha256(fs.readFileSync(TRIAGE)) === EXPECTED_TRIAGE_SOURCE_SHA && triage.summary?.byFit?.MAPPABLE_EXISTING === 5, sha256(fs.readFileSync(TRIAGE)));

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
