import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const adapterPath = path.resolve(here, '../p209-interface-adapter/adapter-p209-interface.mjs');
export const SCHEMA = 'shouzhong/p200/p209-v7-review-projector/v0.1';
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

export class V7ProjectionError extends Error {
  constructor(code, message, detail = undefined) {
    super(message);
    this.name = 'V7ProjectionError';
    this.code = code;
    if (detail !== undefined) this.detail = detail;
  }
}
const fail = (code, message, detail) => {
  throw new V7ProjectionError(code, message, detail);
};

export function normalizeV7ReviewRecords(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('E_REVIEW_RECORDS', 'reviewRecords 必须是 cardId 为键的对象（localStorage p209-v7-review-v1）');
  const out = [];
  for (const [cardId, rec] of Object.entries(raw)) {
    if (!nonEmpty(cardId)) fail('E_CARD_ID', 'cardId 不能为空');
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) fail('E_REVIEW_RECORD', `${cardId} 的回顾记录必须是对象`);
    if (rec.status !== 'relearn' && rec.status !== 'passed') fail('E_REVIEW_STATUS', `${cardId} 的 status 必须为 relearn 或 passed，收到：${String(rec.status)}`);
    if (!nonEmpty(rec.errorType)) fail('E_ERROR_TYPE', `${cardId} 缺 errorType`);
    if (!nonEmpty(rec.at) || !DATE_ONLY.test(rec.at)) fail('E_AT_FORMAT', `${cardId} 的 at 必须是 YYYY-MM-DD`);
    out.push({ cardId, status: rec.status, errorType: rec.errorType, thought: rec.thought ?? '', rule: rec.rule ?? '', nextAction: rec.nextAction ?? '', at: rec.at });
  }
  return out;
}

export function projectV7Review({ reviewRecords, cards, questionRelations, today, href = '' } = {}) {
  if (!nonEmpty(today) || !DATE_ONLY.test(today)) fail('E_TODAY', 'today 必须是 YYYY-MM-DD（P-204 due 取投影当天）');
  if (!Array.isArray(cards) || cards.length === 0) fail('E_CARDS', 'cards 必须是非空数组（v7 window.__METHOD_PACK__.cards）');
  const cardMap = new Map();
  for (const c of cards) {
    if (!nonEmpty(c?.id)) fail('E_CARD_ID', '方法卡缺 id');
    if (!nonEmpty(c?.questionId)) fail('E_CARD_QUESTION', `方法卡 ${c.id} 缺 questionId`);
    if (cardMap.has(c.id)) fail('E_CARD_DUPLICATE', `方法卡 id 重复：${c.id}`);
    cardMap.set(c.id, c.questionId);
  }
  if (!questionRelations || typeof questionRelations !== 'object' || Array.isArray(questionRelations)) fail('E_QUESTION_RELATION', '缺少 questionRelations（P-401 正式题关系映射）');
  const normalized = normalizeV7ReviewRecords(reviewRecords);
  const skippedPassed = normalized.filter((r) => r.status === 'passed');
  const relearn = normalized.filter((r) => r.status === 'relearn');
  if (relearn.length === 0) {
    return {
      schema: SCHEMA,
      today,
      considered: normalized.length,
      relearnCount: 0,
      passedSkipped: skippedPassed.length,
      tasks: [],
      localOnly: { records: normalized, passedCardIds: skippedPassed.map((r) => r.cardId), note: '无 relearn 记录：不生成 P-204/P-201 任务；passed 与标签仅留本地' },
      droppedForP203: ['errorType', 'thought', 'rule', 'nextAction', 'status', 'at'],
      status: 'EMPTY_QUEUE'
    };
  }
  const resolved = [];
  const unknownCards = [];
  for (const r of relearn) {
    const questionId = cardMap.get(r.cardId);
    if (!questionId) { unknownCards.push(r.cardId); continue; }
    resolved.push({ ...r, questionId });
  }
  if (unknownCards.length > 0) fail('E_CARD_UNKNOWN', `回顾记录引用了未知方法卡：${unknownCards.join(',')}`, { unknownCards });
  const qids = resolved.map((r) => r.questionId);
  const dup = qids.filter((q, i) => qids.indexOf(q) !== i);
  if (dup.length > 0) fail('E_DUPLICATE_QUESTION', `多个方法卡指向同一题号：${[...new Set(dup)].join(',')}`);
  const missing = qids.filter((q) => !questionRelations[q]);
  if (missing.length > 0) fail('E_QUESTION_RELATION', `缺少 ${missing.length} 道题的 P-401 正式题关系：${missing.join(',')}`, { missingQuestionIds: missing });
  const localTask = { id: 'p200-v7-review-' + today, taskId: 'p209-v7-review', reasonCode: 'R2_RELEARN', questionIds: qids, status: 'pending' };
  const projected = adapterModule.projectP209ReviewTask(localTask, { today, questionRelations, href });
  return {
    schema: SCHEMA,
    today,
    considered: normalized.length,
    relearnCount: relearn.length,
    passedSkipped: skippedPassed.length,
    tasks: projected.tasks,
    localOnly: {
      records: resolved.map((r) => ({ cardId: r.cardId, questionId: r.questionId, errorType: r.errorType, thought: r.thought, rule: r.rule, nextAction: r.nextAction, status: r.status, at: r.at })),
      passedCardIds: skippedPassed.map((r) => r.cardId),
      note: 'errorType/thought/rule/nextAction/at 与 passed/relearn 状态只留 P-209 本地；P-204 due 取 today，P-201 用 dueQueue'
    },
    contractNotes: projected.contractNotes,
    droppedForP203: ['errorType', 'thought', 'rule', 'nextAction', 'status', 'at'],
    status: 'PROJECTED'
  };
}

const adapterModule = await import(pathToFileURL(adapterPath).href);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log('USAGE import { projectV7Review } from this module; CLI selftest in selftest-v7-review-projector.mjs');
  let raw = '';
  try { raw = fs.readFileSync(0, 'utf8'); } catch {}
  if (raw.trim()) {
    try {
      const input = JSON.parse(raw);
      const out = projectV7Review(input);
      console.log(JSON.stringify(out, null, 2));
    } catch (e) {
      console.error(`${e.code || 'E_UNKNOWN'}: ${e.message}`);
      process.exit(1);
    }
  }
}
