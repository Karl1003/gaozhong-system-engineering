#!/usr/bin/env node
/* P-209 互通 v2 · P-204 relearnTask 只读解析器（回炉内容指针）
 * 输入：P-204 relearn-path.mjs 产出的 relearnTask 形状（taskId/unitId/kind/reasonCode/questionIds/...）
 * 输出：按 questionId 解析到 v1 学习吸收层的回忆单元 id 与指针；--expand 才从 v1 取正文
 * 不做：排期、写回炉任务、写 dueQueue、写状态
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
  if (!cache) cache = { bridge: readJson(path.join(DATA, '回炉接口桥-v2.json')), learn: null };
  return cache;
}

export const CODES = ['E_SHAPE', 'E_KIND', 'E_QUESTION_IDS', 'E_UNKNOWN_QUESTION'];

export function resolveRelearnTask(task, opts = {}) {
  if (!task || typeof task !== 'object' || Array.isArray(task)) return { ok: false, code: 'E_SHAPE', message: 'task 必须是 JSON 对象' };
  if (task.kind != null && task.kind !== 'relearn') return { ok: false, code: 'E_KIND', message: '只解析 kind=relearn 的 P-204 回炉任务（R2_RELEARN）', got: task.kind };
  if (!Array.isArray(task.questionIds) || task.questionIds.length === 0) return { ok: false, code: 'E_QUESTION_IDS', message: '缺少非空 questionIds 数组（P-204 relearnTask 的错题题号）' };
  const { bridge } = load();
  const byQ = bridge.byQuestionId || {};
  const unknown = task.questionIds.filter((id) => !Object.prototype.hasOwnProperty.call(byQ, id));
  const resolved = task.questionIds.filter((id) => Object.prototype.hasOwnProperty.call(byQ, id)).map((id) => {
    const e = byQ[id];
    return {
      questionId: id, subjectCode: e.subjectCode, subject: e.subject, kind: e.kind, scoringMode: e.scoringMode,
      eligibleForObjectiveRelearn: e.eligibleForObjectiveRelearn, objectiveRelearnNote: e.objectiveRelearnNote,
      recallUnitIds: e.recallUnitIds, learningCardPointer: e.learningCardPointer, retention: e.retention,
    };
  });
  const out = {
    ok: unknown.length === 0, code: unknown.length ? 'E_UNKNOWN_QUESTION' : null,
    taskId: task.taskId ?? null, unitId: task.unitId ?? null, reasonCode: task.reasonCode ?? 'R2_RELEARN', minutes: task.minutes ?? null,
    questionIds: task.questionIds.slice(), resolvedCount: resolved.length, resolved, unknownQuestionIds: unknown,
    contentOnly: true, note: '只读解析：只回内容指针；不写回炉任务/dueQueue/状态，排期与状态归 P-204（relearn-path）',
    fixtureOnly: task.fixtureOnly === true,
  };
  if (opts.expand && resolved.length) {
    const L = cache.learn || (cache.learn = readJson(path.join(V1D, '学习吸收层.json')));
    const cards = new Map(L.questionLearningCards.map((c) => [c.questionId, c]));
    const units = new Map(L.judgmentRecallUnits.map((u) => [u.id, u]));
    const unitIds = new Set(resolved.flatMap((r) => Object.values(r.recallUnitIds || {}).flat()));
    out.expanded = {
      contentSource: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json',
      learningCards: task.questionIds.map((id) => cards.get(id)).filter(Boolean),
      recallUnits: [...unitIds].map((id) => units.get(id)).filter(Boolean),
    };
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('用法: node adapters/relearn-resolver.mjs <relearnTask.json> [--expand]'); process.exit(2); }
  const task = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), 'utf8'));
  const res = resolveRelearnTask(task, { expand: process.argv.includes('--expand') });
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok) process.exit(1);
}
