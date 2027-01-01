#!/usr/bin/env node
/* P-209 互通 v2 · P-206 考法记录 / P-401 题关系就绪 只读解析器
 * 读：data/考法接口桥-v2.json（P-206 825 记录索引 + 164 题关系就绪度）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V2 = path.resolve(HERE, '..');
const DATA = path.join(V2, 'data');
let cache = null;

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function load() {
  if (!cache) {
    const exam = readJson(path.join(DATA, '考法接口桥-v2.json'));
    cache = { exam, byRecord: new Map((exam.p206.entries || []).map((e) => [e.recordId, e])), byQ: new Map((exam.p401.readiness || []).map((r) => [r.questionId, r])) };
  }
  return cache;
}

export function resolveP206(recordId) {
  const { exam, byRecord } = load();
  const e = byRecord.get(recordId);
  if (!e) return { ok: false, code: 'E_UNKNOWN_RECORD', recordId, known: byRecord.size };
  return {
    ok: true, recordId, entry: e,
    recallUnitPointer: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json#judgmentRecallUnits[id=' + (e.recallUnitId || recordId) + ']',
    sourcePointer: e.sourcePointer || null,
    boundary: exam.boundary || {},
  };
}

export function resolveRelation(questionId) {
  const { exam, byQ } = load();
  const r = byQ.get(questionId);
  if (!r) return { ok: false, code: 'E_UNKNOWN_QUESTION', questionId, known: byQ.size };
  return {
    ok: true, questionId, subjectCode: r.subjectCode, scoringMode: r.scoringMode,
    live: r.live, candidate: r.candidate, effective: r.effective, evidenceReadyForObjective: r.evidenceReadyForObjective,
    rule: 'effective 只由 P-401 live question-map 的 status=active 决定（3/163）；P-200 候选 160 条标 candidate-not-official，不抬升 effective；evidenceReadyForObjective 另需 scoringMode=objective-auto（自评不计掌握）',
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, id] = process.argv.slice(2);
  if (!cmd || !id) { console.error('用法: node adapters/exam-resolver.mjs p206 <P206-EXAM-xxxx> | relation <GK2026-..>'); process.exit(2); }
  const res = cmd === 'p206' ? resolveP206(id) : cmd === 'relation' ? resolveRelation(id) : { ok: false, code: 'E_CMD' };
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok) process.exit(1);
}
