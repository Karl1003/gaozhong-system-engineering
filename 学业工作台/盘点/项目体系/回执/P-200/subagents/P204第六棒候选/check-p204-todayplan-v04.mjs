#!/usr/bin/env node
/* P-204 第六棒候选 · P-201 todayPlan 契约 v0.4 联调校验（只读应用引擎/P-208/P-203；只写本目录结果 JSON）
 * 运行：node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第六棒候选\check-p204-todayplan-v04.mjs"
 * 变化（相对第五棒 v0.2 脚本）：
 *   1) 按 P-201 v0.4 严格口径：空窗日（items=[] && deferred=[]）必须带顶层 emptyState（reason/title/message 合法），
 *      非空窗日不得带 emptyState；全顺延日（items=[] && deferred 非空全 CAPACITY）严格通过；不再用 allowEmptyItems 绕过。
 *   2) 删除 ADV-01 advisory（v0.4 已关闭）；advisories 恒为空数组。
 *   3) 由 candidate relearn-path.mjs 的 toTodayPlan 直接生成计划，验证 emptyState 由 noNextReason 映射。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { proposeNextDayPlan, toTodayPlanItems, toTodayPlan, EMPTY_STATE_REASONS } from './relearn-path.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RECEIPTS_DIR = path.resolve(HERE, '..', '..', '..');
const APP = 'E:\\高中系统工程\\学业工作台\\应用';
const P208_EXAMPLE = path.join(RECEIPTS_DIR, 'P-208', 'stage-pack.example.v0.1.json');
const P203_SAMPLES = path.join(RECEIPTS_DIR, 'P-203', 'sx44-objective-samples-20plus.json');

globalThis.window = globalThis;
for (const rel of ['data/stage-pack.js', 'src/review-engine.js', 'src/schedule-engine.js', 'src/stage-pack.js']) {
  const full = path.join(APP, rel);
  vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
}
const WB = globalThis.WB;
const PACK = globalThis.WB_STAGE_PACK;
if (!WB || !WB.StagePack || !WB.ReviewEngine || !WB.ScheduleEngine || !PACK) {
  console.error('FAIL: 无法只读加载产品引擎/阶段包');
  process.exit(1);
}
const PACK2 = JSON.parse(fs.readFileSync(P208_EXAMPLE, 'utf8'));
const SAMPLE = JSON.parse(fs.readFileSync(P203_SAMPLES, 'utf8'));
const sampleItems = Array.isArray(SAMPLE.items) ? SAMPLE.items : [];
const qids = sampleItems.length === 25 ? sampleItems.map((x) => x.id) : Array.from({ length: 25 }, (_, i) => 'candidate-SX44-' + String(i + 1).padStart(3, '0'));

function p25Evt(id, qid, correct, ts, mode) {
  const it = sampleItems.find((x) => x.id === qid) || {};
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: 'SX-4-4', typeId: it.typeId || 'SX-4-4-T1', level: it.level || 'A', unitId: 'SX-4-4', evidenceMode: 'auto' },
    value: { mode: mode || 'practice', self: false, correct: correct === true, result: correct === true ? 'correct' : 'wrong', gradedBy: 'auto', answerRuleVersion: it.kind === 'choice' ? 'single-choice-v1' : 'fill-v2', response: correct === true ? String(it.answer) : 'WRONG' }
  };
}
function objEv(id, qid, correct, ts, mode) {
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', unitId: 'SX-4-4', evidenceMode: 'auto' },
    value: { mode: mode || 'practice', self: false, correct: correct === true, result: correct === true ? 'correct' : 'wrong', gradedBy: 'auto', answerRuleVersion: 'single-choice-v1', response: correct === true ? 'C' : 'A' }
  };
}

const f25Day1 = qids.map((qid, i) => p25Evt('evt_v04_d1_' + String(i + 1).padStart(2, '0'), qid, qid !== 'candidate-SX44-001', '2026-12-27T12:' + String(i).padStart(2, '0') + ':00+08:00'));
const f25Day2 = f25Day1.concat([p25Evt('evt_v04_relearn_001', 'candidate-SX44-001', true, '2026-12-28T09:30:00+08:00', 'relearn')]);

const h1 = proposeNextDayPlan({ wb: WB, pack: PACK, events: f25Day2, today: '2026-12-28', minutes: 25, energy: 'mid' });
const h2 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-28', minutes: 25, energy: 'mid' });
const h3 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day1, today: '2026-12-28', minutes: 25, energy: 'mid' });
const h4 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-31', minutes: 25, energy: 'mid' });
const h5b = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-28', minutes: 5, energy: 'mid', capacityMin: 5 });

/* STALE 场景（12-28 过关 → 12-31/01-07/01-21 连续复测对 → 2027-02-15 间隔走完） */
const evPass = [objEv('evt_v04_p01', 'cand-q01', true, '2026-12-27T10:00:00+08:00', 'practice')];
for (let i = 2; i <= 19; i += 1) evPass.push(objEv('evt_v04_p' + String(i).padStart(2, '0'), 'cand-q' + String(i).padStart(2, '0'), true, '2026-12-27T10:00:' + String(i).padStart(2, '0') + '+08:00'));
evPass.push(objEv('evt_v04_p20', 'cand-q20', false, '2026-12-27T11:00:00+08:00'));
const evPassed = evPass.concat([objEv('evt_v04_r20', 'cand-q20', true, '2026-12-28T09:30:00+08:00', 'relearn')]);
const evR1 = evPassed.concat([objEv('evt_v04_rv1', 'cand-q01', true, '2026-12-31T10:00:00+08:00', 'review')]);
const evR2 = evR1.concat([objEv('evt_v04_rv2', 'cand-q02', true, '2027-01-07T10:00:00+08:00', 'review')]);
const evR3 = evR2.concat([objEv('evt_v04_rv3', 'cand-q03', true, '2027-01-21T10:00:00+08:00', 'review')]);
const h4b = proposeNextDayPlan({ wb: WB, pack: PACK2, events: evR3, today: '2027-02-15', minutes: 25, energy: 'mid' });

/* ===== P-201 check-today-plan.mjs v0.4 validate 同口径校验器（v0.4 严格：无 allowEmptyItems、无旧「items 为空」） ===== */
const validCodes = new Set(['R1', 'R2', 'R3', 'R4', 'R5']);
const validSources = new Set(['dueQueue', 'slice', 'stage', 'self', 'phasePack']);
const validDeferredReasons = new Set(['CAPACITY', 'USER_DEFERRED', 'LOWER_PRIORITY']);
const validEmptyReasons = new Set(['NO_NEXT_UNIT_SINGLE_SLICE', 'ALL_DONE', 'NO_ELIGIBLE_TASK']);

function validate(plan) {
  const errs = [];
  const req = ['date', 'capacityMin', 'subjectName', 'sliceTitle', 'items', 'deferred', 'source'];
  for (const k of req) if (plan[k] === undefined) errs.push('缺字段 ' + k);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(plan.date))) errs.push('date 格式错');
  const itemsArr = Array.isArray(plan.items) ? plan.items : [];
  const deferredArr = Array.isArray(plan.deferred) ? plan.deferred : [];
  if (!Array.isArray(plan.items)) errs.push('items 非数组');
  if (!Array.isArray(plan.deferred)) errs.push('deferred 非数组');
  const itemsEmpty = Array.isArray(plan.items) && itemsArr.length === 0;
  const deferredEmpty = Array.isArray(plan.deferred) && deferredArr.length === 0;
  if (itemsEmpty && deferredArr.length > 0) {
    const allCap = deferredArr.every((d) => d && d.deferredReason === 'CAPACITY');
    if (!allCap) errs.push('items 为空（仅全顺延日允许：deferred 非空且全部 deferredReason=CAPACITY）');
  }
  if (itemsEmpty && deferredEmpty) {
    const es = plan.emptyState;
    if (!es || typeof es !== 'object') errs.push('空窗日缺少 emptyState');
    else {
      if (!validEmptyReasons.has(es.reason)) errs.push('emptyState.reason 非法: ' + es.reason);
      if (typeof es.title !== 'string' || !es.title.trim()) errs.push('emptyState 缺 title');
      if (typeof es.message !== 'string' || !es.message.trim()) errs.push('emptyState 缺 message');
      if (es.nextStep !== undefined && (typeof es.nextStep !== 'string' || !es.nextStep.trim())) errs.push('emptyState.nextStep 非法');
    }
  } else if (plan.emptyState !== undefined) {
    errs.push('非空窗日不得带 emptyState');
  }
  if (!plan.source || !plan.source.id || !plan.source.version) errs.push('source 缺 id/version');
  let minutes = 0;
  const ids = new Set();
  for (const it of plan.items || []) {
    for (const k of ['unitId', 'taskId', 'title', 'reasonCode', 'minutes']) if (it[k] === undefined) errs.push('item 缺 ' + k);
    if (!validCodes.has(it.reasonCode)) errs.push('reasonCode 非法: ' + it.reasonCode);
    if (it.source !== undefined && !validSources.has(it.source)) errs.push('source 非法: ' + it.source);
    if (ids.has(it.taskId)) errs.push('taskId 重复: ' + it.taskId);
    ids.add(it.taskId);
    minutes += Number(it.minutes) || 0;
  }
  if (minutes > Number(plan.capacityMin)) {
    const singleOverflow = (plan.items || []).length === 1 && plan.items[0].reasonCode === 'R1' && plan.items[0].overflow === true;
    if (!singleOverflow) errs.push('items 总分钟 ' + minutes + ' 超过 capacityMin ' + plan.capacityMin + '（仅单件 R1 可带 overflow:true 例外）');
  }
  if ((plan.items || []).length > 1 && (plan.items || []).some((it) => it.overflow === true)) errs.push('overflow:true 只能用于单件 R1 超容例外');
  if ((plan.deferred || []).some((df) => df.overflow === true)) errs.push('deferred 项不得带 overflow:true');
  for (const df of plan.deferred || []) {
    if (!df.taskId) errs.push('deferred 缺 taskId');
    if (!validDeferredReasons.has(df.deferredReason)) errs.push('deferredReason 非法: ' + df.deferredReason);
    if (df.source !== undefined && !validSources.has(df.source)) errs.push('deferred source 非法: ' + df.source);
    if (df.reasonCode !== undefined && !validCodes.has(df.reasonCode)) errs.push('deferred reasonCode 非法: ' + df.reasonCode);
  }
  function project(p) {
    const done = p.items.filter((it) => it.done === true).length;
    return { total: p.items.length, pending: p.items.length - done, dueCount: p.items.filter((it) => it.reasonCode === 'R1').length };
  }
  const overview = project(plan);
  const todayTasks = project(plan);
  const learningProgress = project(plan);
  for (const [name, p] of Object.entries({ overview, todayTasks, learningProgress })) {
    for (const k of ['total', 'pending', 'dueCount']) if (p[k] !== overview[k]) errs.push(name + '.' + k + ' 不一致');
  }
  return { errors: errs, minutes, count: overview.total, pending: overview.pending, dueCount: overview.dueCount, views: overview };
}

const SUBJECT = '数学';
const metaPack2 = (date, capacityMin) => ({ date, capacityMin, subjectName: SUBJECT, sliceTitle: PACK2.slice.title, source: { id: PACK2.id, version: PACK2.version } });
const metaPack = (date, capacityMin) => ({ date, capacityMin, subjectName: SUBJECT, sliceTitle: PACK.slice.title, source: { id: PACK.id, version: PACK.version } });

const planH1 = toTodayPlan(h1, metaPack('2026-12-28', 25));
const planH2 = toTodayPlan(h2, metaPack2('2026-12-28', 25));
const planH3 = toTodayPlan(h3, metaPack2('2026-12-28', 25));
const planH4 = toTodayPlan(h4, metaPack2('2026-12-31', 25));
const planH4b = toTodayPlan(h4b, metaPack2('2027-02-15', 25));
const planH5b = toTodayPlan(h5b, metaPack2('2026-12-28', 5));
const planH5 = toTodayPlan({ today: '2026-12-28', capacityMin: 25, items: [].concat(h4.items, h2.items, h2.items) }, metaPack2('2026-12-28', 25));

const results = [];
function check(name, cond, detail) { results.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) }); }
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

/* ---------- 1. 契约与映射 ---------- */
check('C1 v0.4 严格校验器已移除 allowEmptyItems 与旧「items 为空」规则；合法合取枚举 3 项；无 ADV-01、advisories 为空',
  !/allowEmptyItems/.test(validate.toString()) && eq([...validEmptyReasons].sort(), ['ALL_DONE', 'NO_ELIGIBLE_TASK', 'NO_NEXT_UNIT_SINGLE_SLICE']) && eq([...EMPTY_STATE_REASONS].sort(), [...validEmptyReasons].sort()),
  JSON.stringify({ emptyReasons: [...EMPTY_STATE_REASONS] }));

const mapH2 = toTodayPlanItems(h2.items);
const mapH4 = toTodayPlanItems(h4.items);
const mapH3 = toTodayPlanItems(h3.items);
check('C2 toTodayPlanItems（H2）：R4_NEW_UNIT→R4/phasePack/SX-4-5-read/10min/待 P-402；H4→R1/dueQueue；H3→R2/dueQueue',
  mapH2.length === 1 && mapH2[0].reasonCode === 'R4' && mapH2[0].source === 'phasePack' && mapH2[0].taskId === 'SX-4-5-read' && mapH2[0].minutes === 10 && /待 P-402 内容确认/.test(mapH2[0].title) &&
  mapH4.length === 1 && mapH4[0].reasonCode === 'R1' && mapH4[0].source === 'dueQueue' && mapH3.length === 1 && mapH3[0].reasonCode === 'R2' && mapH3[0].source === 'dueQueue',
  JSON.stringify({ h2: mapH2, h4: mapH4, h3: mapH3 }));
check('C3 H5 混排同 taskId 去重为 2 件（R1 review + R4 read）；planH5 无 emptyState；validate 0 错 / 15min≤25 / total=2 / dueCount=1',
  planH5.items.length === 2 && eq(planH5.items.map((x) => x.taskId), ['SX-4-4-review', 'SX-4-5-read']) && planH5.emptyState === undefined &&
  validate(planH5).errors.length === 0 && validate(planH5).minutes === 15 && validate(planH5).count === 2 && validate(planH5).dueCount === 1,
  JSON.stringify({ items: planH5.items.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source), v: validate(planH5) }));

/* ---------- 2. 场景正例（全量走 v0.4 严格 validate） ---------- */
const rH2 = validate(planH2);
check('V1 H2：1 件 R4（10min/phasePack），validate 0 错，无 emptyState，三视图 total=1/pending=1/dueCount=0',
  rH2.errors.length === 0 && rH2.minutes === 10 && rH2.count === 1 && rH2.dueCount === 0 && planH2.emptyState === undefined,
  JSON.stringify(rH2));
const rH4 = validate(planH4);
check('V2 H4：1 件 R1（5min/dueQueue），validate 0 错，无 emptyState，total=1/dueCount=1',
  rH4.errors.length === 0 && rH4.count === 1 && rH4.dueCount === 1 && planH4.emptyState === undefined,
  JSON.stringify(rH4));
const rH3 = validate(planH3);
check('V3 H3：1 件 R2（SX-4-4-relearn/dueQueue），validate 0 错，total=1/dueCount=0',
  rH3.errors.length === 0 && rH3.count === 1 && rH3.dueCount === 0 && planH3.items[0].reasonCode === 'R2',
  JSON.stringify(rH3));
const rH4b = validate(planH4b);
check('V4 H4b STALE：1 件 R1（stale 保留在 proposal，不出 R4），validate 0 错，total=1/dueCount=1',
  rH4b.errors.length === 0 && rH4b.count === 1 && rH4b.dueCount === 1 && h4b.judgement.reasonCode === 'STALE' && planH4b.items.every((x) => x.reasonCode !== 'R4'),
  JSON.stringify({ j: h4b.judgement, v: rH4b }));
const rH5b = validate(planH5b);
check('V5 H5b 全顺延日严格通过（无 allowEmptyItems）：items=[]、deferred=[SX-4-5-read R4/phasePack/10min/CAPACITY]、无 overflow、无 emptyState、validate 0 错、三视图 0/0/0',
  rH5b.errors.length === 0 && planH5b.items.length === 0 && planH5b.deferred.length === 1 &&
  planH5b.deferred[0].taskId === 'SX-4-5-read' && planH5b.deferred[0].reasonCode === 'R4' && planH5b.deferred[0].source === 'phasePack' && planH5b.deferred[0].minutes === 10 && planH5b.deferred[0].deferredReason === 'CAPACITY' && planH5b.deferred[0].overflow === undefined &&
  planH5b.emptyState === undefined && eq(rH5b.views, { total: 0, pending: 0, dueCount: 0 }) && rH5b.minutes === 0,
  JSON.stringify({ r: rH5b, deferred: planH5b.deferred, emptyState: planH5b.emptyState }));
const rH1 = validate(planH1);
check('V6 H1 空窗日（PACK 单 slice + f25Day2，items=[] && deferred=[]）：toTodayPlan 产出 emptyState.reason=NO_NEXT_UNIT_SINGLE_SLICE（=noNextReason 映射），title/message 非空，validate 0 错，三视图 0/0/0',
  h1.items.length === 0 && h1.deferred.length === 0 && h1.noNextReason === 'NO_NEXT_UNIT_SINGLE_SLICE' &&
  planH1.emptyState && planH1.emptyState.reason === 'NO_NEXT_UNIT_SINGLE_SLICE' && planH1.emptyState.reason === h1.noNextReason &&
  typeof planH1.emptyState.title === 'string' && planH1.emptyState.title.trim().length > 0 &&
  typeof planH1.emptyState.message === 'string' && planH1.emptyState.message.trim().length > 0 &&
  (planH1.emptyState.nextStep === undefined || (typeof planH1.emptyState.nextStep === 'string' && planH1.emptyState.nextStep.trim().length > 0)) &&
  rH1.errors.length === 0 && eq(rH1.views, { total: 0, pending: 0, dueCount: 0 }),
  JSON.stringify({ h1: { items: h1.items.length, deferred: h1.deferred.length, noNextReason: h1.noNextReason }, emptyState: planH1.emptyState, v: rH1 }));

/* ---------- 3. H1 空窗日反向对照 + 其它反向对照 ---------- */
const noEmptyState = { ...planH1 };
delete noEmptyState.emptyState;
const rNoEmpty = validate(noEmptyState);
check('N1 空窗日缺 emptyState → 必报「空窗日缺少 emptyState」',
  rNoEmpty.errors.some((e) => e.includes('空窗日缺少 emptyState')),
  JSON.stringify(rNoEmpty.errors));
const bogusReason = { ...planH1, emptyState: { ...planH1.emptyState, reason: 'BOGUS_REASON' } };
const rBogusReason = validate(bogusReason);
check('N2 空窗日 emptyState.reason 非法（BOGUS_REASON）→ 必报「emptyState.reason 非法」',
  rBogusReason.errors.some((e) => e.includes('emptyState.reason 非法')),
  JSON.stringify(rBogusReason.errors));
const emptyTitle = { ...planH1, emptyState: { ...planH1.emptyState, title: '   ' } };
const rEmptyTitle = validate(emptyTitle);
check('N3 空窗日 emptyState.title 空白 → 必报「emptyState 缺 title」；message 空白同理',
  rEmptyTitle.errors.some((e) => e.includes('emptyState 缺 title')) &&
  validate({ ...planH1, emptyState: { ...planH1.emptyState, message: '' } }).errors.some((e) => e.includes('emptyState 缺 message')),
  JSON.stringify(rEmptyTitle.errors));
const nonEmptyWithEmpty = { ...planH2, emptyState: planH1.emptyState };
const rNonEmptyWithEmpty = validate(nonEmptyWithEmpty);
check('N4 非空窗日（H2 有 1 件）带 emptyState → 必报「非空窗日不得带 emptyState」；H5b 全顺延日带 emptyState 同样报错',
  rNonEmptyWithEmpty.errors.some((e) => e.includes('非空窗日不得带 emptyState')) &&
  validate({ ...planH5b, emptyState: planH1.emptyState }).errors.some((e) => e.includes('非空窗日不得带 emptyState')),
  JSON.stringify(rNonEmptyWithEmpty.errors));
const allDonePlan = toTodayPlan({ today: '2026-12-28', capacityMin: 25, items: [], deferred: [], noNextReason: 'ALL_DONE' }, metaPack('2026-12-28', 25));
const noEligiblePlan = toTodayPlan({ today: '2026-12-28', capacityMin: 25, items: [], deferred: [], noNextReason: 'NO_ELIGIBLE_TASK' }, metaPack('2026-12-28', 25));
check('V7 空窗日其余两个合法枚举：noNextReason=ALL_DONE / NO_ELIGIBLE_TASK 分别映射 emptyState.reason 并通过 validate 0 错',
  allDonePlan.emptyState && allDonePlan.emptyState.reason === 'ALL_DONE' && validate(allDonePlan).errors.length === 0 &&
  noEligiblePlan.emptyState && noEligiblePlan.emptyState.reason === 'NO_ELIGIBLE_TASK' && validate(noEligiblePlan).errors.length === 0,
  JSON.stringify({ allDone: allDonePlan.emptyState, noEligible: noEligiblePlan.emptyState }));

const badOverflowR4 = { ...planH2, capacityMin: 5, items: [{ ...planH2.items[0], overflow: true }] };
const rBadOverflowR4 = validate(badOverflowR4);
const badDeferredOverflow = { ...planH5b, deferred: [{ ...planH5b.deferred[0], overflow: true }] };
const rBadDeferredOverflow = validate(badDeferredOverflow);
const badDeferredReason = { ...planH5b, deferred: [{ ...planH5b.deferred[0], deferredReason: 'BOGUS' }] };
const rBadDeferredReason = validate(badDeferredReason);
check('N5 反向对照：R4 单件带 overflow:true 超容报错；deferred 带 overflow:true 报错；deferredReason 非法报错；全顺延日 deferred 非全 CAPACITY 报错',
  rBadOverflowR4.errors.some((e) => /overflow|超过 capacityMin/.test(e)) &&
  rBadDeferredOverflow.errors.some((e) => e.includes('deferred 项不得带 overflow:true')) &&
  rBadDeferredReason.errors.some((e) => e.includes('deferredReason 非法')) &&
  validate({ ...planH5b, deferred: [{ ...planH5b.deferred[0], deferredReason: 'USER_DEFERRED' }] }).errors.some((e) => e.includes('仅全顺延日允许')),
  JSON.stringify({ badOverflowR4: rBadOverflowR4.errors, badDeferredOverflow: rBadDeferredOverflow.errors, badDeferredReason: rBadDeferredReason.errors }));
const singleR1OverflowPlan = {
  schema: 'workbench/today-plan/v0', date: '2026-12-28', capacityMin: 5, subjectName: SUBJECT, sliceTitle: PACK2.slice.title,
  items: [{ unitId: 'SX-4-4', taskId: 'SX-4-4-review', title: '到期复习', reasonCode: 'R1', minutes: 10, source: 'dueQueue', overflow: true }],
  deferred: [], source: { id: PACK2.id, version: PACK2.version }
};
const rSingleR1 = validate(singleR1OverflowPlan);
check('V8 例外正例：单件 R1 超容带 overflow:true 通过（total=1/pending=1/dueCount=1）；多件 items 带 overflow 报错',
  rSingleR1.errors.length === 0 && eq(rSingleR1.views, { total: 1, pending: 1, dueCount: 1 }) &&
  validate({ ...planH5, items: [{ ...planH5.items[0], overflow: true }, planH5.items[1]] }).errors.some((e) => e.includes('overflow:true 只能用于单件 R1')),
  JSON.stringify(rSingleR1));

const mappedDeferred = toTodayPlanItems(h5b.deferred);
check('M1 toTodayPlanItems 保留 deferredReason=CAPACITY 且不泄漏 overflow:true；单件 R1 overflow 保留；R4/R2 带 overflow:true 被剥离',
  mappedDeferred.length === 1 && mappedDeferred[0].deferredReason === 'CAPACITY' && mappedDeferred[0].overflow === undefined &&
  toTodayPlanItems([{ taskId: 'r1-only', unitId: 'SX-4-4', title: '到期复习', reasonCode: 'R1_DUE_REVIEW', minutes: 10, overflow: true }])[0].overflow === true &&
  toTodayPlanItems([{ taskId: 'r4-x', unitId: 'SX-4-5', title: '起步', reasonCode: 'R4_NEW_UNIT', minutes: 10, overflow: true }])[0].overflow === undefined &&
  toTodayPlanItems([{ taskId: 'r2-x', unitId: 'SX-4-4', title: '回炉', reasonCode: 'R2_RELEARN', minutes: 5, overflow: true }])[0].overflow === undefined,
  JSON.stringify({ mappedDeferred }));

const failed = results.filter((r) => !r.ok);
const advisories = [];
const summary = {
  schema: 'shouzhong/p204-todayplan-v04/v1',
  at: new Date().toISOString(),
  passed: results.length - failed.length,
  failed: failed.length,
  total: results.length,
  contract: { path: '回执/P-201/todayPlan-contract-v0.4.md', version: 'v0.4', emptyStateDefined: true },
  scenarios: {
    H1_emptyWindow: { items: h1.items.length, deferred: h1.deferred.length, noNextReason: h1.noNextReason, plan: planH1, validate: rH1 },
    H2_waitingR4: { mapped: planH2.items, validate: rH2 },
    H3_wrongR2: { mapped: planH3.items, validate: rH3 },
    H4_dueR1: { mapped: planH4.items, validate: rH4 },
    H4b_stale: { mapped: planH4b.items, validate: rH4b },
    H5_mixed: { mapped: planH5.items, validate: validate(planH5) },
    H5b_capacityDeferred: { items: planH5b.items, deferred: planH5b.deferred, validate: rH5b, emptyState: planH5b.emptyState },
    negatives: {
      emptyStateMissing: rNoEmpty.errors,
      emptyStateBogusReason: rBogusReason.errors,
      emptyStateEmptyTitle: rEmptyTitle.errors,
      nonEmptyWithEmptyState: rNonEmptyWithEmpty.errors,
      badOverflowR4: rBadOverflowR4.errors,
      badDeferredOverflow: rBadDeferredOverflow.errors,
      badDeferredReason: rBadDeferredReason.errors
    }
  },
  advisories,
  results
};
fs.writeFileSync(path.join(HERE, 'check-p204-todayplan-v04-result.json'), JSON.stringify(summary, null, 2), 'utf8');
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  results.forEach((r) => console.log((r.ok ? 'PASS' : 'FAIL') + ' | ' + r.name + (r.detail ? ' | ' + String(r.detail).slice(0, 300) : '')));
  console.log('---');
  console.log('P-204 check-p204-todayplan-v04: ' + (failed.length === 0 ? 'PASS' : 'FAIL') + ' (' + (results.length - failed.length) + '/' + results.length + ')');
  console.log('advisories: ' + advisories.length);
}
process.exitCode = failed.length === 0 ? 0 : 1;