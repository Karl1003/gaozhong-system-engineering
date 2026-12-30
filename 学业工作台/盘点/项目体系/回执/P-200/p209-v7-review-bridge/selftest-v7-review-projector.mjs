import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const mod = await import(pathToFileURL(path.join(here, 'project-p209-v7-review.mjs')).href);
const { projectV7Review, V7ProjectionError, SCHEMA } = mod;

const cards = [
  { id: 'SX-C1', questionId: 'GK2026-SX-03' },
  { id: 'SX-C2', questionId: 'GK2026-SX-04' },
  { id: 'SX-C3', questionId: 'GK2026-SX-05' }
];
const relations = {
  'GK2026-SX-03': { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' },
  'GK2026-SX-04': { questionId: 'GK2026-SX-04', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T1', level: 'A', unitId: 'SX-4-5' },
  'GK2026-SX-05': { questionId: 'GK2026-SX-05', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T2', level: 'B', unitId: 'SX-4-5' }
};
const rec = (errorType, status, at = '2026-12-30') => ({ errorType, thought: 't', rule: 'r', nextAction: 'n', status, at });
let pass = 0;
let fail = 0;
const ok = (name, cond, detail = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
};
const errCode = (fn) => {
  try { fn(); return 'NO_THROW'; } catch (e) { return e instanceof V7ProjectionError ? e.code : ('WRONG_ERROR:' + (e.code || e.message)); }
};

const raw = { 'SX-C1': rec('计算失误', 'relearn'), 'SX-C2': rec('题意不清', 'relearn'), 'SX-C3': rec('无错（回顾通过）', 'passed') };
const before = JSON.stringify(raw);
const out = projectV7Review({ reviewRecords: raw, cards, questionRelations: relations, today: '2026-12-30', href: 'p209://v7/review' });
ok('SCHEMA + status PROJECTED + considered 3/relearn 2/passed 1', out.schema === SCHEMA && out.status === 'PROJECTED' && out.considered === 3 && out.relearnCount === 2 && out.passedSkipped === 1, JSON.stringify({ s: out.status, c: out.considered }));
ok('两组 unit：SX-4-4 [Q3]（1 题）、SX-4-5 [Q4]（1 题）', out.tasks.length === 2 && out.tasks[0].p204Task.unitId === 'SX-4-4' && out.tasks[0].p204Task.questionIds.join() === 'GK2026-SX-03' && out.tasks[1].p204Task.unitId === 'SX-4-5' && out.tasks[1].p204Task.questionIds.join() === 'GK2026-SX-04', JSON.stringify(out.tasks.map((t) => t.p204Task)));
ok('P-204 due=today、source=relearn、reasonCode=R2_RELEARN；P-201 reasonCode=R2/source=dueQueue', out.tasks.every((t) => t.p204Task.due === '2026-12-30' && t.p204Task.source === 'relearn' && t.p204Task.reasonCode === 'R2_RELEARN' && t.p201Item.reasonCode === 'R2' && t.p201Item.source === 'dueQueue'));
ok('P-204 不外带 status/passedAt/nextDue/dueDate', out.tasks.every((t) => !('status' in t.p204Task) && !('passedAt' in t.p204Task) && !('nextDue' in t.p204Task) && !('dueDate' in t.p204Task)));
ok('passed 不进入 tasks；localOnly.passedCardIds=[SX-C3]', !JSON.stringify(out.tasks).includes('GK2026-SX-05') && out.localOnly.passedCardIds.join() === 'SX-C3');
ok('localOnly 保留 errorType/at/thought/rule/nextAction（2 条 relearn）', out.localOnly.records.length === 2 && out.localOnly.records[0].errorType === '计算失误' && out.localOnly.records[0].at === '2026-12-30' && out.localOnly.records[0].thought === 't' && out.localOnly.records[0].rule === 'r' && out.localOnly.records[0].nextAction === 'n');
ok('不送 P-203：输出无 quiz_attempt/evidenceMode/correct/result/self/ts', !/quiz_attempt|evidenceMode|"correct"|"result"|"self"|"ts"/.test(JSON.stringify(out)));
ok('输入 reviewRecords 未被修改', JSON.stringify(raw) === before);

const empty = projectV7Review({ reviewRecords: {}, cards, questionRelations: relations, today: '2026-12-30' });
ok('空回顾记录 → EMPTY_QUEUE、tasks=[]、不抛错', empty.status === 'EMPTY_QUEUE' && empty.tasks.length === 0 && empty.considered === 0);
const allPassed = projectV7Review({ reviewRecords: { 'SX-C1': rec('无错（回顾通过）', 'passed'), 'SX-C3': rec('无错（回顾通过）', 'passed') }, cards, questionRelations: relations, today: '2026-12-30' });
ok('全部 passed → EMPTY_QUEUE、passedSkipped=2', allPassed.status === 'EMPTY_QUEUE' && allPassed.passedSkipped === 2 && allPassed.relearnCount === 0);

const sameUnit = projectV7Review({ reviewRecords: { 'SX-C2': rec('计算失误', 'relearn'), 'SX-C3': rec('审题偏差', 'relearn') }, cards, questionRelations: relations, today: '2026-12-31' });
ok('同单元两题合并：SX-4-5 [Q4,Q5]、minutes=6、due=2026-12-31', sameUnit.tasks.length === 1 && sameUnit.tasks[0].p204Task.questionIds.join() === 'GK2026-SX-04,GK2026-SX-05' && sameUnit.tasks[0].p204Task.minutes === 6 && sameUnit.tasks[0].p204Task.due === '2026-12-31', JSON.stringify(sameUnit.tasks));

let missingDetail = null;
try { projectV7Review({ reviewRecords: { 'SX-C1': rec('计算失误', 'relearn'), 'SX-C2': rec('计算失误', 'relearn') }, cards, questionRelations: { 'GK2026-SX-03': relations['GK2026-SX-03'] }, today: '2026-12-30' }); } catch (e) { missingDetail = e; }
ok('缺 P-401 关系 → 原子报错 E_QUESTION_RELATION 并列出缺项 [GK2026-SX-04]', missingDetail instanceof V7ProjectionError && missingDetail.code === 'E_QUESTION_RELATION' && Array.isArray(missingDetail.detail?.missingQuestionIds) && missingDetail.detail.missingQuestionIds.join() === 'GK2026-SX-04' && missingDetail.detail.missingQuestionIds.length === 1);
ok('未知 cardId → E_CARD_UNKNOWN', errCode(() => projectV7Review({ reviewRecords: { 'SX-C9': rec('计算失误', 'relearn') }, cards, questionRelations: relations, today: '2026-12-30' })) === 'E_CARD_UNKNOWN');
ok('非法 status → E_REVIEW_STATUS', errCode(() => projectV7Review({ reviewRecords: { 'SX-C1': rec('计算失误', 'open') }, cards, questionRelations: relations, today: '2026-12-30' })) === 'E_REVIEW_STATUS');
ok('at 非 YYYY-MM-DD → E_AT_FORMAT', errCode(() => projectV7Review({ reviewRecords: { 'SX-C1': rec('计算失误', 'relearn', '2026-12-30T10:00:00+08:00') }, cards, questionRelations: relations, today: '2026-12-30' })) === 'E_AT_FORMAT');
ok('缺 today 或非日期 → E_TODAY', errCode(() => projectV7Review({ reviewRecords: raw, cards, questionRelations: relations })) === 'E_TODAY' && errCode(() => projectV7Review({ reviewRecords: raw, cards, questionRelations: relations, today: '2026/12/30' })) === 'E_TODAY');
ok('方法卡 id 重复 → E_CARD_DUPLICATE；缺 questionId → E_CARD_QUESTION', errCode(() => projectV7Review({ reviewRecords: raw, cards: [{ id: 'A', questionId: 'GK2026-SX-03' }, { id: 'A', questionId: 'GK2026-SX-04' }], questionRelations: relations, today: '2026-12-30' })) === 'E_CARD_DUPLICATE' && errCode(() => projectV7Review({ reviewRecords: raw, cards: [{ id: 'A' }], questionRelations: relations, today: '2026-12-30' })) === 'E_CARD_QUESTION');
ok('两卡指向同一题 → E_DUPLICATE_QUESTION', errCode(() => projectV7Review({ reviewRecords: { 'A': rec('计算失误', 'relearn'), 'B': rec('计算失误', 'relearn') }, cards: [{ id: 'A', questionId: 'Q1' }, { id: 'B', questionId: 'Q1' }], questionRelations: { Q1: relations['GK2026-SX-03'], 'GK2026-SX-03': relations['GK2026-SX-03'] }, today: '2026-12-30' })) === 'E_DUPLICATE_QUESTION');
ok('缺 questionRelations → E_QUESTION_RELATION；reviewRecords 非对象 → E_REVIEW_RECORDS', errCode(() => projectV7Review({ reviewRecords: raw, cards, today: '2026-12-30' })) === 'E_QUESTION_RELATION' && errCode(() => projectV7Review({ reviewRecords: [], cards, questionRelations: relations, today: '2026-12-30' })) === 'E_REVIEW_RECORDS');
ok('V7ProjectionError instanceOf Error 且 code 可读', missingDetail instanceof Error && missingDetail.name === 'V7ProjectionError' && missingDetail.code === 'E_QUESTION_RELATION');

console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
