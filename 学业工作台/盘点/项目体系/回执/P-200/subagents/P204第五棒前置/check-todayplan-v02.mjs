#!/usr/bin/env node
/* check-todayplan-v02.mjs · P-204 第五棒前置：P-204 候选 → P-201 todayPlan v0.2 联调只读校验（草案）
 * 只读 import 回执/P-204/relearn-path.mjs 与只读加载 应用/ 引擎/P-208 v0.1/P-203 样本；不写 P-204/P-201/应用/D 盘。
 * 覆盖：H2/H3/H4/H4b/H5/H5b/H1 与 P-201 v0.2 字段/枚举/去重/容量/overflow/deferredReason/三处同数。
 * 运行：node check-todayplan-v02.mjs；exit 0 = 全部断言通过。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IN_P204 = path.basename(HERE) === 'P-204';
const RECEIPTS_DIR = IN_P204 ? path.dirname(HERE) : path.resolve(HERE, '..', '..', '..');
const P204_DIR = IN_P204 ? HERE : path.join(RECEIPTS_DIR, 'P-204');
const APP = 'E:\\高中系统工程\\学业工作台\\应用';
const P208_EXAMPLE = path.join(RECEIPTS_DIR, 'P-208', 'stage-pack.example.v0.1.json');
const P203_SAMPLES = path.join(RECEIPTS_DIR, 'P-203', 'sx44-objective-samples-20plus.json');

const RP = await import(pathToFileURL(path.join(P204_DIR, 'relearn-path.mjs')).href);
const { DUE_REASON, proposeNextDayPlan, deriveDueQueue, questionStates, toTodayPlanItems } = RP;

const checks = [];
function check(name, cond, detail, opts) { checks.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail), knownGap: !!(opts && opts.knownGap) }); }
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

globalThis.window = globalThis;
for (const rel of ['data/stage-pack.js', 'src/review-engine.js', 'src/schedule-engine.js', 'src/stage-pack.js']) {
  const full = path.join(APP, rel);
  vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
}
const WB = globalThis.WB;
const PACK = globalThis.WB_STAGE_PACK;
if (!WB || !WB.StagePack || !WB.ReviewEngine || !PACK) {
  console.error('FAIL: 无法只读加载应用引擎/阶段包');
  process.exit(1);
}
const PACK2 = JSON.parse(fs.readFileSync(P208_EXAMPLE, 'utf8'));
const SAMPLE = JSON.parse(fs.readFileSync(P203_SAMPLES, 'utf8'));
const sampleItems = Array.isArray(SAMPLE.items) ? SAMPLE.items : [];
const qids = sampleItems.length === 25 ? sampleItems.map((x) => x.id) : Array.from({ length: 25 }, (_, i) => 'candidate-SX44-' + String(i + 1).padStart(3, '0'));
const typeOf = {};
sampleItems.forEach((x) => { if (x && x.id) typeOf[x.id] = x.typeId; });
for (const qid of qids) if (!typeOf[qid]) typeOf[qid] = 'SX-4-4-T1';

function p25Evt(id, qid, correct, ts, mode) {
  const it = sampleItems.find((x) => x.id === qid) || {};
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: 'SX-4-4', typeId: it.typeId || typeOf[qid] || 'SX-4-4-T1', level: it.level || 'A', unitId: 'SX-4-4', evidenceMode: 'auto' },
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

/* ===== 构造与 H 段一致的 25 道 12-27→12-28 场景 ===== */
const f25Day1 = qids.map((qid, i) => p25Evt('evt_v02_d1_' + String(i + 1).padStart(2, '0'), qid, qid !== 'candidate-SX44-001', '2026-12-27T12:' + String(i).padStart(2, '0') + ':00+08:00'));
const f25Day2 = f25Day1.concat([p25Evt('evt_v02_relearn_001', 'candidate-SX44-001', true, '2026-12-28T09:30:00+08:00', 'relearn')]);

const h2 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-28', minutes: 25, energy: 'mid' });
const h3 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day1, today: '2026-12-28', minutes: 25, energy: 'mid' });
const h4 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-31', minutes: 25, energy: 'mid' });
const h5Cap = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-28', minutes: 5, energy: 'mid', capacityMin: 5 });
const h1 = proposeNextDayPlan({ wb: WB, pack: PACK, events: f25Day2, today: '2026-12-28', minutes: 25, energy: 'mid' });

/* STALE 场景：12-28 过关 → 12-31/01-07/01-21 连续复测对 → 2027-02-15 间隔走完 */
const evPass = [objEv('evt_v02_p01', 'cand-q01', true, '2026-12-27T10:00:00+08:00', 'practice')];
for (let i = 2; i <= 19; i += 1) evPass.push(objEv('evt_v02_p' + String(i).padStart(2, '0'), 'cand-q' + String(i).padStart(2, '0'), true, '2026-12-27T10:00:' + String(i).padStart(2, '0') + '+08:00'));
evPass.push(objEv('evt_v02_p20', 'cand-q20', false, '2026-12-27T11:00:00+08:00'));
const evPassed = evPass.concat([objEv('evt_v02_r20', 'cand-q20', true, '2026-12-28T09:30:00+08:00', 'relearn')]);
const evR1 = evPassed.concat([objEv('evt_v02_rv1', 'cand-q01', true, '2026-12-31T10:00:00+08:00', 'review')]);
const evR2 = evR1.concat([objEv('evt_v02_rv2', 'cand-q02', true, '2027-01-07T10:00:00+08:00', 'review')]);
const evR3 = evR2.concat([objEv('evt_v02_rv3', 'cand-q03', true, '2027-01-21T10:00:00+08:00', 'review')]);
const h4b = proposeNextDayPlan({ wb: WB, pack: PACK2, events: evR3, today: '2027-02-15', minutes: 25, energy: 'mid' });

/* ===== P-201 todayPlan v0.2 联调校验器（独立实现，不改 P-201 文件） ===== */
const VALID_CODES = new Set(['R1', 'R2', 'R3', 'R4', 'R5']);
const VALID_SOURCES = new Set(['dueQueue', 'slice', 'stage', 'self', 'phasePack']);
const VALID_DEFERRED_REASONS = new Set(['CAPACITY', 'USER_DEFERRED', 'LOWER_PRIORITY']);

function project(plan) {
  const items = Array.isArray(plan.items) ? plan.items : [];
  const done = items.filter((it) => it && it.done === true).length;
  return { total: items.length, pending: items.length - done, dueCount: items.filter((it) => it && it.reasonCode === 'R1').length };
}
function threeViews(plan) {
  const views = { overview: project(plan), todayTasks: project(plan), learningProgress: project(plan) };
  const errs = [];
  for (const [name, p] of Object.entries(views)) {
    for (const k of ['total', 'pending', 'dueCount']) if (p[k] !== views.overview[k]) errs.push(name + '.' + k + ' 不一致');
  }
  const done = (plan.items || []).filter((it) => it && it.done === true).length;
  if (views.learningProgress.total !== (plan.items || []).length) errs.push('learningProgress.total != items.length');
  if (views.learningProgress.pending !== (plan.items || []).length - done) errs.push('learningProgress.pending != items.length - done');
  return { views, errs };
}
function validatePlan(plan, label) {
  const errs = [];
  if (!plan || typeof plan !== 'object') return [`${label}: plan 非对象`];
  for (const k of ['date', 'capacityMin', 'subjectName', 'sliceTitle', 'items', 'deferred', 'source']) if (plan[k] === undefined) errs.push(`缺字段 ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(plan.date))) errs.push('date 格式错');
  if (!(typeof plan.capacityMin === 'number' && isFinite(plan.capacityMin) && plan.capacityMin > 0)) errs.push('capacityMin 非正数');
  if (!(typeof plan.subjectName === 'string' && plan.subjectName.trim())) errs.push('subjectName 为空');
  if (!(typeof plan.sliceTitle === 'string' && plan.sliceTitle.trim())) errs.push('sliceTitle 为空');
  if (!plan.source || !plan.source.id || !plan.source.version) errs.push('source 缺 id/version');
  if (!Array.isArray(plan.items)) errs.push('items 非数组');
  if (!Array.isArray(plan.deferred)) errs.push('deferred 非数组');
  const items = Array.isArray(plan.items) ? plan.items : [];
  const deferred = Array.isArray(plan.deferred) ? plan.deferred : [];
  if (!items.length && !deferred.length) errs.push('items 为空且 deferred 为空（P-201 v0.2 未定义空计划形态）');

  const seen = new Map();
  function checkItem(it, where, isDeferred) {
    if (!it || typeof it !== 'object') { errs.push(`${where}: item 非对象`); return; }
    for (const k of ['unitId', 'taskId', 'title', 'reasonCode', 'minutes']) if (it[k] === undefined) errs.push(`${where}: item 缺 ${k}`);
    if (typeof it.taskId !== 'string' || !it.taskId) errs.push(`${where}: taskId 非法`);
    if (typeof it.unitId !== 'string' || !it.unitId) errs.push(`${where}: unitId 非法`);
    if (typeof it.title !== 'string' || !it.title) errs.push(`${where}: title 非法`);
    if (!VALID_CODES.has(it.reasonCode)) errs.push(`${where}: reasonCode 非法 ${it.reasonCode}`);
    if (!(typeof it.minutes === 'number' && isFinite(it.minutes) && it.minutes >= 0)) errs.push(`${where}: minutes 非法 ${it.minutes}`);
    if (it.source !== undefined && !VALID_SOURCES.has(it.source)) errs.push(`${where}: source 非法 ${it.source}`);
    if (isDeferred && !VALID_DEFERRED_REASONS.has(it.deferredReason)) errs.push(`${where}: deferredReason 非法 ${it.deferredReason}`);
    if (it.reasonCode === 'R4' && it.overflow === true) errs.push(`${where}: R4 不得带 overflow:true（R4 不套用单件 R1 例外）`);
    if (it.overflow === true && !(where === 'items' && items.length === 1 && it.reasonCode === 'R1')) errs.push(`${where}: overflow:true 只能用于单件 R1 超容例外`);
    if (seen.has(it.taskId)) errs.push(`taskId 重复: ${it.taskId}（${seen.get(it.taskId)} 与 ${where}）`);
    else seen.set(it.taskId, where);
  }
  items.forEach((it) => checkItem(it, 'items', false));
  deferred.forEach((it) => checkItem(it, 'deferred', true));

  const minutes = items.reduce((n, it) => n + (Number(it.minutes) || 0), 0);
  if (minutes > Number(plan.capacityMin)) {
    const singleOverflow = items.length === 1 && items[0].reasonCode === 'R1' && items[0].overflow === true;
    if (!singleOverflow) errs.push(`items 总分钟 ${minutes} 超过 capacityMin ${plan.capacityMin}（仅单件 R1 可带 overflow:true 例外）`);
  }
  if (items.length > 1 && items.some((it) => it.overflow === true)) errs.push('overflow:true 只能用于单件 R1 超容例外（多件 items 不得带）');
  if (deferred.some((it) => it.overflow === true)) errs.push('deferred 不得带 overflow:true');
  const tv = threeViews(plan);
  tv.errs.forEach((e) => errs.push(e));
  return errs;
}

function rawByTask(proposal) {
  const m = new Map();
  for (const it of [...(proposal.items || []), ...(proposal.deferred || [])]) if (it && it.taskId) m.set(it.taskId, it);
  return m;
}
function mapProposal(proposal, opts = {}) {
  const raw = rawByTask(proposal);
  const mapped = (list) => toTodayPlanItems(list).map((it) => {
    const r = raw.get(it.taskId) || {};
    const out = { ...it };
    if (r.overflow === true) out.overflow = true;
    return out;
  });
  const items = mapped(proposal.items || []).map((it) => (opts.doneTaskIds && opts.doneTaskIds.includes(it.taskId) ? { ...it, done: true } : it));
  const deferred = mapped(proposal.deferred || []).map((it, i) => {
    const r = (proposal.deferred || [])[i] || {};
    return { ...it, deferredReason: r.deferredReason || 'CAPACITY' };
  });
  return { items, deferred };
}
function buildPlan(proposal, opts = {}) {
  const { items, deferred } = mapProposal(proposal, opts);
  return {
    schema: 'workbench/today-plan/v0',
    date: opts.date || proposal.today,
    capacityMin: opts.capacityMin != null ? opts.capacityMin : proposal.capacityMin,
    subjectName: '数学',
    sliceTitle: opts.sliceTitle || PACK2.slice.title,
    items,
    deferred,
    source: { id: PACK2.id, version: PACK2.version }
  };
}

/* ===== 断言 ===== */
check('基线：P-208 v0.1 示例包 nextUnit=SX-4-5 / firstTask=SX-4-5-read / capacityMinPerDay=25', PACK2.schema === 'workbench/stage-pack/v0.1' && PACK2.nextUnit && PACK2.nextUnit.unitId === 'SX-4-5' && PACK2.nextUnit.firstTask.taskId === 'SX-4-5-read' && PACK2.budget.capacityMinPerDay === 25);
check('基线：P-204 候选导出 toTodayPlanItems/proposeNextDayPlan/deriveDueQueue', typeof toTodayPlanItems === 'function' && typeof proposeNextDayPlan === 'function' && typeof deriveDueQueue === 'function');

/* H2 两单元等待期 → R4 phasePack → todayPlan v0.2 */
const h2Plan = buildPlan(h2);
const h2Errs = validatePlan(h2Plan, 'H2');
check('H2 两单元等待期：P-204 产出 1 件 R4_NEW_UNIT（SX-4-5-read, 10min, source=phasePack）', h2.judgement.state === '已过关' && h2.items.length === 1 && h2.items[0].reasonCode === 'R4_NEW_UNIT' && h2.items[0].taskId === 'SX-4-5-read' && h2.items[0].minutes === 10 && h2.capacityMin === 25, JSON.stringify(h2.items.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source)));
check('H2 todayPlan v0.2 校验 PASS（PASS 时 errs 应为空）', h2Errs.length === 0, h2Errs.join('；'));
check('H2 映射：R4 → reasonCode=R4 / source=phasePack / minutes=10 / title 保留待 P-402 确认', h2Plan.items.length === 1 && h2Plan.items[0].reasonCode === 'R4' && h2Plan.items[0].source === 'phasePack' && h2Plan.items[0].minutes === 10 && /待 P-402 内容确认/.test(h2Plan.items[0].title), JSON.stringify(h2Plan.items));
check('H2 容量：items 总分钟 10 ≤ capacityMin 25；deferred 空；三处同数 total=1 pending=1 dueCount=0', h2Plan.items.reduce((n, it) => n + it.minutes, 0) === 10 && h2Plan.deferred.length === 0 && eq(threeViews(h2Plan).views.overview, { total: 1, pending: 1, dueCount: 0 }));

/* H3 12-28 错 1 题 → R2 → R1 dueQueue */
const h3Plan = buildPlan(h3);
const h3Errs = validatePlan(h3Plan, 'H3');
check('H3 12-28 错 1 题：P-204 产出 R2_RELEARN（SX-4-4-relearn, 带 questionIds=[candidate-SX44-001]），不出 R4', h3.judgement.state === '需回炉' && h3.items.length === 1 && h3.items[0].reasonCode === 'R2_RELEARN' && h3.items[0].taskId === 'SX-4-4-relearn' && eq(h3.items[0].questionIds, ['candidate-SX44-001']) && h3.items.every((it) => it.reasonCode !== 'R4_NEW_UNIT'));
check('H3 todayPlan v0.2 校验 PASS', h3Errs.length === 0, h3Errs.join('；'));
check('H3 映射：R2_RELEARN → reasonCode=R2 / source=dueQueue / taskId=SX-4-4-relearn / minutes=5（P-201 v0.2 映射口径）', h3Plan.items.length === 1 && h3Plan.items[0].reasonCode === 'R2' && h3Plan.items[0].source === 'dueQueue' && h3Plan.items[0].taskId === 'SX-4-4-relearn' && h3Plan.items[0].minutes === 5, JSON.stringify(h3Plan.items));

/* H4 12-31 到期 → R1 review */
const h4Plan = buildPlan(h4);
const h4Errs = validatePlan(h4Plan, 'H4');
check('H4 12-31 到期：P-204 产出 R1_DUE_REVIEW（SX-4-4-review），不出 R4', h4.judgement.state === '已过关' && h4.dueQueue.reasonCode === DUE_REASON.HAS_DUE_REVIEW && h4.items.length === 1 && h4.items[0].reasonCode === 'R1_DUE_REVIEW' && h4.items[0].taskId === 'SX-4-4-review');
check('H4 todayPlan v0.2 校验 PASS', h4Errs.length === 0, h4Errs.join('；'));
check('H4 映射：R1_DUE_REVIEW → reasonCode=R1 / source=dueQueue / minutes=5', h4Plan.items.length === 1 && h4Plan.items[0].reasonCode === 'R1' && h4Plan.items[0].source === 'dueQueue' && h4Plan.items[0].minutes === 5, JSON.stringify(h4Plan.items));

/* H4b STALE → R1 stale=true */
const h4bPlan = buildPlan(h4b);
const h4bErrs = validatePlan(h4bPlan, 'H4b');
check('H4b STALE（2027-02-15，两单元）：P-204 仍只出 R1_DUE_REVIEW（stale=true），不出 R4', h4b.judgement.reasonCode === 'STALE' && h4b.items.length === 1 && h4b.items[0].reasonCode === 'R1_DUE_REVIEW' && h4b.items[0].stale === true && h4b.items.every((it) => it.reasonCode !== 'R4_NEW_UNIT'), JSON.stringify({ j: h4b.judgement.state + '/' + h4b.judgement.reasonCode, items: h4b.items.map((x) => x.taskId + ':' + x.reasonCode + ':stale=' + !!x.stale) }));
check('H4b todayPlan v0.2 校验 PASS（R1 source=dueQueue，无 R4）', h4bErrs.length === 0, h4bErrs.join('；'));

/* H5 混合映射 + 同 taskId 去重 + 总分钟/容量 */
const combinedRaw = toTodayPlanItems([].concat(h4.items, h2.items, h2.items, h3.items));
const combinedPlan = {
  schema: 'workbench/today-plan/v0',
  date: '2026-12-28',
  capacityMin: 25,
  subjectName: '数学',
  sliceTitle: PACK2.slice.title,
  items: combinedRaw,
  deferred: [],
  source: { id: PACK2.id, version: PACK2.version }
};
const combinedErrs = validatePlan(combinedPlan, 'H5');
check('H5 混合映射：R4（SX-4-5-read）+ R1 review（SX-4-4-review）+ R1 relearn（SX-4-4-relearn）共 3 条，重复 taskId 去重为 1', combinedRaw.length === 3 && eq(combinedRaw.map((x) => x.taskId).sort(), ['SX-4-4-relearn', 'SX-4-4-review', 'SX-4-5-read']) && combinedRaw.filter((x) => x.taskId === 'SX-4-5-read').length === 1, JSON.stringify(combinedRaw.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source)));
check('H5 混合 todayPlan v0.2 校验 PASS（去重、枚举、容量、三处同数）', combinedErrs.length === 0, combinedErrs.join('；'));
const combinedViews = threeViews(combinedPlan).views;
check('H5 总分钟 5+10+5=20 ≤ capacityMin 25；三处同数 total=3 pending=3 dueCount=1（只有 review 1 条 R1，relearn 为 R2）', combinedPlan.items.reduce((n, it) => n + it.minutes, 0) === 20 && combinedViews.overview.total === 3 && combinedViews.overview.pending === 3 && combinedViews.overview.dueCount === 1 && combinedViews.overview.dueCount === combinedPlan.items.filter((x) => x.reasonCode === 'R1').length && eq(combinedViews.todayTasks, combinedViews.overview) && eq(combinedViews.learningProgress, combinedViews.overview), JSON.stringify(combinedViews.overview));
const donePlan = { ...combinedPlan, items: combinedPlan.items.map((it) => it.taskId === 'SX-4-5-read' ? { ...it, done: true } : it) };
const doneViews = threeViews(donePlan).views;
check('H5 完成 1 件后三处同数：total 仍 3，pending=2，dueCount=1（不用 progress() 覆盖计划数）', doneViews.overview.total === 3 && doneViews.overview.pending === 2 && doneViews.overview.dueCount === 1 && eq(doneViews.todayTasks, doneViews.overview) && eq(doneViews.learningProgress, doneViews.overview), JSON.stringify(doneViews.overview));

/* H5b 容量不足 → R4 进 deferred CAPACITY，不套 overflow */
const h5CapPlan = buildPlan(h5Cap);
const h5CapErrs = validatePlan(h5CapPlan, 'H5b');
check('H5b 容量不足（capacityMin=5 < R4 10min）：P-204 items=[]，deferred 1 件 R4_NEW_UNIT 带 CAPACITY，无 overflow:true', h5Cap.capacityMin === 5 && h5Cap.items.length === 0 && h5Cap.deferred.length === 1 && h5Cap.deferred[0].taskId === 'SX-4-5-read' && h5Cap.deferred[0].deferredReason === 'CAPACITY' && h5Cap.deferred[0].overflow !== true && h5Cap.nextUnitId === 'SX-4-5', JSON.stringify(h5Cap.deferred));
check('H5b todayPlan v0.2 校验 PASS（items 空 + deferred 非空允许）', h5CapErrs.length === 0, h5CapErrs.join('；'));
check('H5b 映射：deferred 项 reasonCode=R4 / source=phasePack / deferredReason=CAPACITY / 无 overflow / units=10>cap5', h5CapPlan.items.length === 0 && h5CapPlan.deferred.length === 1 && h5CapPlan.deferred[0].reasonCode === 'R4' && h5CapPlan.deferred[0].source === 'phasePack' && h5CapPlan.deferred[0].deferredReason === 'CAPACITY' && h5CapPlan.deferred[0].overflow === undefined && h5CapPlan.deferred[0].minutes === 10 && h5CapPlan.deferred[0].minutes > h5CapPlan.capacityMin, JSON.stringify(h5CapPlan.deferred));

/* H1 单 slice 等待期：空计划不构成可提交 todayPlan（记录接口缺口） */
const h1Raw = toTodayPlanItems(h1.items);
check('H1 单 slice 等待期：P-204 items=[] / noNextReason=NO_NEXT_UNIT_SINGLE_SLICE / deferred=[]，映射后仍为空', h1.items.length === 0 && h1.deferred.length === 0 && h1.noNextReason === 'NO_NEXT_UNIT_SINGLE_SLICE' && h1Raw.length === 0, JSON.stringify({ items: h1.items, noNextReason: h1.noNextReason }));
const h1Plan = buildPlan(h1);
const h1Errs = validatePlan(h1Plan, 'H1');
check('H1 空计划：P-201 v0.2 校验器报「items 为空且 deferred 为空」（空计划形态未定义，不伪造任务）', h1Errs.some((e) => /items 为空且 deferred 为空/.test(e)), JSON.stringify(h1Errs));

/* 反例：validator 必须能拦住越界形态 */
const badR4Overflow = JSON.parse(JSON.stringify(h2Plan));
badR4Overflow.items[0].overflow = true;
check('反例：R4 带 overflow:true 被拒（即使 capacityMin 足够也不允许 R4 套 overflow）', validatePlan(badR4Overflow, 'badR4Overflow').some((e) => /R4 不得带 overflow:true/.test(e)));
const badDup = JSON.parse(JSON.stringify(combinedPlan));
badDup.items.push({ ...badDup.items[0] });
check('反例：同 taskId 重复被拒', validatePlan(badDup, 'badDup').some((e) => /taskId 重复/.test(e)));
const badSource = JSON.parse(JSON.stringify(combinedPlan));
badSource.items[0].source = 'unknown-source';
check('反例：source 非 v0.2 枚举被拒（phasePack 必须在枚举内）', validatePlan(badSource, 'badSource').some((e) => /source 非法/.test(e)));
const badDeferredReason = JSON.parse(JSON.stringify(h5CapPlan));
badDeferredReason.deferred[0].deferredReason = 'BECAUSE';
check('反例：deferredReason 非枚举被拒', validatePlan(badDeferredReason, 'badDeferredReason').some((e) => /deferredReason 非法/.test(e)));
const badCapacity = JSON.parse(JSON.stringify(combinedPlan));
badCapacity.capacityMin = 5;
check('反例：非单件 R1 超容（20>5）被拒', validatePlan(badCapacity, 'badCapacity').some((e) => /超过 capacityMin/.test(e)));
const badDeferredOverflow = JSON.parse(JSON.stringify(h5CapPlan));
badDeferredOverflow.deferred[0].overflow = true;
check('反例：deferred 带 overflow:true 被拒', validatePlan(badDeferredOverflow, 'badDeferredOverflow').some((e) => /deferred 不得带 overflow:true/.test(e)));
const singleR1Overflow = {
  schema: 'workbench/today-plan/v0', date: '2026-12-28', capacityMin: 5, subjectName: '数学', sliceTitle: '4.4 对数函数',
  items: [{ unitId: 'SX-4-4', taskId: 'SX-4-4-relearn', title: '回炉', reasonCode: 'R1', minutes: 10, source: 'dueQueue', overflow: true }],
  deferred: [], source: { id: PACK2.id, version: PACK2.version }
};
check('正例：单件 R1 超容带 overflow:true 被允许（唯一例外），三处仍 total=1/pending=1/dueCount=1', validatePlan(singleR1Overflow, 'singleR1Overflow').length === 0 && eq(threeViews(singleR1Overflow).views.overview, { total: 1, pending: 1, dueCount: 1 }));

/* source / reasonCode 静态一致性 */
const allMapped = combinedRaw.concat(h2Plan.items, h3Plan.items, h4Plan.items, h5CapPlan.deferred);
check('所有映射项 source 属于 v0.2 枚举（含 phasePack）且 reasonCode 属于 R1—R5', allMapped.every((it) => VALID_SOURCES.has(it.source) && VALID_CODES.has(it.reasonCode)));
check('P-204 原始 reasonCode 未泄漏到 todayPlan（无 R1_DUE_REVIEW / R2_RELEARN / R4_NEW_UNIT / R3_NEXT_STEP）', allMapped.every((it) => !/^R[1-5]_/.test(it.reasonCode)));

/* ===== 汇总 ===== */
const failed = checks.filter((c) => !c.ok);
for (const c of checks) console.log((c.ok ? 'PASS' : 'FAIL') + ' | ' + c.name + (c.detail ? ' | ' + c.detail.slice(0, 240) : ''));
console.log('---');
console.log('P-204→todayPlan v0.2 联调：' + (failed.length ? 'FAIL' : 'PASS') + ' (' + (checks.length - failed.length) + '/' + checks.length + ')');
console.log('场景摘要：' + JSON.stringify({
  h1: { items: h1.items.length, noNextReason: h1.noNextReason },
  h2: { items: h2Plan.items.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source), minutes: h2Plan.items.reduce((n, x) => n + x.minutes, 0), cap: h2Plan.capacityMin },
  h3: { items: h3Plan.items.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source), minutes: h3Plan.items.reduce((n, x) => n + x.minutes, 0) },
  h4: { items: h4Plan.items.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source), minutes: h4Plan.items.reduce((n, x) => n + x.minutes, 0) },
  h5: { items: combinedPlan.items.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source), minutes: combinedPlan.items.reduce((n, x) => n + x.minutes, 0), cap: combinedPlan.capacityMin },
  h5b: { items: h5CapPlan.items.length, deferred: h5CapPlan.deferred.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source + ':' + x.deferredReason), cap: h5CapPlan.capacityMin }
}));
process.exit(failed.length ? 1 : 0);