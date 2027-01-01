#!/usr/bin/env node
/* P-209 互通 v2 · P-203 quiz_attempt 只读解析器（客观证据事件 → 学习锚）
 * 门槛对齐 P-203 candidates/objective-attempt.mjs G6：
 *   event.kind==='quiz_attempt' && refs.questionId 非空 && refs.evidenceMode==='auto' && value.self===false
 * 自评（self===true）一律拒绝：自评永不计掌握
 * 不做：写证据事件、写掌握状态、改 P-203
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const V2 = path.resolve(HERE, '..');
const V1D = path.resolve(V2, '..', 'v1', 'data');
const DATA = path.join(V2, 'data');
let cache = null;

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function load() {
  if (!cache) cache = { bridge: readJson(path.join(DATA, '证据接口桥-v2.json')), learn: null };
  return cache;
}

export const CODES = ['E_SHAPE', 'E_KIND', 'E_QUESTION_ID', 'E_EVIDENCE_MODE', 'E_SELF_EVENT', 'E_UNKNOWN_QUESTION', 'E_NOT_OBJECTIVE', 'E_VALUE'];

export function resolveEvidenceEvent(event, opts = {}) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return { ok: false, code: 'E_SHAPE', message: 'event 必须是 JSON 对象' };
  if (event.kind !== 'quiz_attempt') return { ok: false, code: 'E_KIND', message: "kind 必须是 'quiz_attempt'", got: event.kind ?? null };
  const refs = event.refs || {};
  const val = event.value || {};
  if (!refs.questionId || typeof refs.questionId !== 'string') return { ok: false, code: 'E_QUESTION_ID', message: 'refs.questionId 必须是非空字符串' };
  if (val.self !== false) return { ok: false, code: 'E_SELF_EVENT', message: 'value.self 必须为 false；自评（self===true）永不计掌握、不产生客观证据，只可作校准' };
  if (refs.evidenceMode !== 'auto') return { ok: false, code: 'E_EVIDENCE_MODE', message: "refs.evidenceMode 必须为 'auto'（P-203 G6 门槛）", got: refs.evidenceMode ?? null };
  const { bridge } = load();
  const e = bridge.byQuestionId[refs.questionId];
  if (!e) return { ok: false, code: 'E_UNKNOWN_QUESTION', message: '未知题号（不在 P-209 164 题索引）', questionId: refs.questionId };
  if (!e.evidenceEligible) return { ok: false, code: 'E_NOT_OBJECTIVE', message: '该题 scoringMode 为 subjective-self-or-teacher：主观/自评题不产生客观证据（自评不计掌握）', questionId: refs.questionId, scoringMode: e.scoringMode };
  if (typeof val.correct !== 'boolean') return { ok: false, code: 'E_VALUE', message: 'value.correct 必须是布尔值（客观自动判分）' };
  if (val.correct === true && val.result !== 'correct') return { ok: false, code: 'E_VALUE', message: "value.correct===true 时 value.result 必须为 'correct'" };
  if (val.correct === false && val.result !== 'wrong') return { ok: false, code: 'E_VALUE', message: "value.correct===false 时 value.result 必须为 'wrong'" };

  const out = {
    ok: true, code: null,
    questionId: refs.questionId, subjectCode: e.subjectCode, scoringMode: e.scoringMode,
    correct: val.correct, result: val.result, evidenceMode: 'auto', self: false,
    gate: 'P-203 G6：quiz_attempt + refs.questionId + refs.evidenceMode=auto + value.self=false（通过）',
    anchors: e.anchors, anchoredDirectlyByEventQuestionId: e.anchoredDirectlyByEventQuestionId, linkedViaV1IndexQuestionFields: e.linkedViaV1IndexQuestionFields,
    knowledgeLayer: e.knowledgeLayer,
    nextStepHint: val.correct
      ? 'correct：客观证据成立（是否推进回炉档位由 P-204 dueQueue 决定）；本桥不写状态'
      : 'wrong：可进入 P-204 R2_RELEARN（questionIds 含本题）→ 用 回炉接口桥-v2.json#byQuestionId 取回忆单元/错因门诊/渐隐阶段（正文在 v1 学习吸收层）',
    masteryNote: '掌握只认 P-203 客观证据；自评不作数；本解析器不写证据、不写掌握',
    fixtureOnly: event.fixtureOnly === true,
  };
  if (opts.expand) {
    const L = cache.learn || (cache.learn = readJson(path.join(V1D, '学习吸收层.json')));
    const units = new Map(L.judgmentRecallUnits.map((u) => [u.id, u]));
    const card = L.questionLearningCards.find((c) => c.questionId === refs.questionId) || null;
    const ids = [...new Set([...(e.anchors.question || []), ...(e.anchors.model || []), ...(e.anchors.type || []), ...(e.anchors.composite || [])])];
    out.expanded = {
      contentSource: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json',
      learningCard: card, recallUnits: ids.map((id) => units.get(id)).filter(Boolean),
    };
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('用法: node adapters/evidence-resolver.mjs <quiz_attempt.json> [--expand]'); process.exit(2); }
  const ev = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), 'utf8'));
  const res = resolveEvidenceEvent(ev, { expand: process.argv.includes('--expand') });
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok) process.exit(1);
}
