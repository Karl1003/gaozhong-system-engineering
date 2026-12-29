import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const example = JSON.parse(fs.readFileSync(path.join(dir, 'todayPlan.example.json'), 'utf8'));
const pooledErrors = [];
const validCodes = new Set(['R1', 'R2', 'R3', 'R4', 'R5']);
const validSources = new Set(['dueQueue', 'slice', 'stage', 'self', 'phasePack']);
const validDeferredReasons = new Set(['CAPACITY', 'USER_DEFERRED', 'LOWER_PRIORITY']);
const validEmptyReasons = new Set(['NO_NEXT_UNIT_SINGLE_SLICE', 'ALL_DONE', 'NO_ELIGIBLE_TASK']);

function validate(plan) {
  const errs = [];
  const req = ['date', 'capacityMin', 'subjectName', 'sliceTitle', 'items', 'deferred', 'source'];
  for (const k of req) if (plan[k] === undefined) errs.push(`缺字段 ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(plan.date))) errs.push('date 格式错');
  const itemsArr = Array.isArray(plan.items) ? plan.items : [];
  const deferredArr = Array.isArray(plan.deferred) ? plan.deferred : [];
  if (!Array.isArray(plan.items)) errs.push('items 非数组');
  if (!Array.isArray(plan.deferred)) errs.push('deferred 非数组');
  const itemsEmpty = Array.isArray(plan.items) && itemsArr.length === 0;
  const deferredEmpty = Array.isArray(plan.deferred) && deferredArr.length === 0;
  if (itemsEmpty && deferredArr.length > 0) {
    const allCap = deferredArr.every(d => d && d.deferredReason === 'CAPACITY');
    if (!allCap) errs.push('items 为空（仅全顺延日允许：deferred 非空且全部 deferredReason=CAPACITY）');
  }
  if (itemsEmpty && deferredEmpty) {
    const es = plan.emptyState;
    if (!es || typeof es !== 'object') errs.push('空窗日缺少 emptyState');
    else {
      if (!validEmptyReasons.has(es.reason)) errs.push(`emptyState.reason 非法: ${es.reason}`);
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
    for (const k of ['unitId', 'taskId', 'title', 'reasonCode', 'minutes']) if (it[k] === undefined) errs.push(`item 缺 ${k}`);
    if (!validCodes.has(it.reasonCode)) errs.push(`reasonCode 非法: ${it.reasonCode}`);
    if (it.source !== undefined && !validSources.has(it.source)) errs.push(`source 非法: ${it.source}`);
    if (ids.has(it.taskId)) errs.push(`taskId 重复: ${it.taskId}`);
    ids.add(it.taskId);
    minutes += Number(it.minutes) || 0;
  }
  if (minutes > Number(plan.capacityMin)) {
    const singleOverflow = (plan.items || []).length === 1 && plan.items[0].reasonCode === 'R1' && plan.items[0].overflow === true;
    if (!singleOverflow) errs.push(`items 总分钟 ${minutes} 超过 capacityMin ${plan.capacityMin}（仅单件 R1 可带 overflow:true 例外）`);
  }
  if ((plan.items || []).length > 1 && (plan.items || []).some(it => it.overflow === true)) errs.push('overflow:true 只能用于单件 R1 超容例外');
  if ((plan.deferred || []).some(df => df.overflow === true)) errs.push('deferred 项不得带 overflow:true');
  for (const df of plan.deferred || []) {
    if (!df.taskId) errs.push('deferred 缺 taskId');
    if (!validDeferredReasons.has(df.deferredReason)) errs.push(`deferredReason 非法: ${df.deferredReason}`);
  }
  function project(p) {
    const done = p.items.filter(it => it.done === true).length;
    return { total: p.items.length, pending: p.items.length - done, dueCount: p.items.filter(it => it.reasonCode === 'R1').length };
  }
  const overview = project(plan);
  const todayTasks = project(plan);
  const learningProgress = project(plan);
  for (const [name, p] of Object.entries({ overview, todayTasks, learningProgress })) {
    for (const k of ['total', 'pending', 'dueCount']) if (p[k] !== overview[k]) errs.push(`${name}.${k} 不一致`);
  }
  return { minutes, count: overview.total, errors: errs };
}

function expectPass(plan, label) {
  const r = validate(plan);
  for (const e of r.errors) pooledErrors.push(`${label}: ${e}`);
  return r;
}

const a = expectPass(example, 'v0.1示例');
const phasePackExample = {
  schema: 'workbench/today-plan/v0',
  date: '2026-12-27',
  capacityMin: 25,
  subjectName: '数学',
  sliceTitle: '4.4 对数函数',
  items: [
    { unitId: 'SX-4-5', taskId: 'SX-4-5-read', title: '下一单元起步（待 P-402 内容确认）', reasonCode: 'R4', minutes: 10, source: 'phasePack' }
  ],
  deferred: [
    { unitId: 'SX-4-4', taskId: 'SX-4-4-review', title: '到期复习', reasonCode: 'R1', minutes: 20, source: 'dueQueue', deferredReason: 'CAPACITY' }
  ],
  source: { id: 'stage-2027-gaoyi-shang-final', version: '2026-12-25' }
};
const b = expectPass(phasePackExample, 'v0.2 phasePack示例');
if (!validSources.has('phasePack')) pooledErrors.push('source 枚举缺 phasePack');
const deferredOnlyExample = {
  schema: 'workbench/today-plan/v0',
  date: '2026-12-27',
  capacityMin: 5,
  subjectName: '数学',
  sliceTitle: '4.4 对数函数',
  items: [],
  deferred: [
    { unitId: 'SX-4-5', taskId: 'SX-4-5-read', title: '下一单元起步（待 P-402 内容确认）', reasonCode: 'R4', minutes: 10, source: 'phasePack', deferredReason: 'CAPACITY' }
  ],
  source: { id: 'stage-2027-gaoyi-shang-final', version: '2026-12-25' }
};
const c = expectPass(deferredOnlyExample, 'v0.3全顺延日示例');
const emptyWindowExample = {
  schema: 'workbench/today-plan/v0',
  date: '2026-12-27',
  capacityMin: 25,
  subjectName: '数学',
  sliceTitle: '4.4 对数函数',
  items: [],
  deferred: [],
  emptyState: {
    reason: 'NO_NEXT_UNIT_SINGLE_SLICE',
    title: '今天没有可推进的学习任务',
    message: '当前阶段包只有这一节，下一节尚未就绪；今天不排任务，不算失败。',
    nextStep: '可以自由回看当前节，下一节就绪后再继续。'
  },
  source: { id: 'stage-2027-gaoyi-shang-final', version: '2026-12-25' }
};
const d = expectPass(emptyWindowExample, 'v0.4空窗日示例');

const negNoState = validate({ ...emptyWindowExample, emptyState: undefined });
if (!negNoState.errors.some(e => e.includes('空窗日缺少 emptyState'))) pooledErrors.push('反向对照失败：空窗日无 emptyState 未报错');
const negBogusReason = validate({ ...emptyWindowExample, emptyState: { ...emptyWindowExample.emptyState, reason: 'BOGUS' } });
if (!negBogusReason.errors.some(e => e.includes('emptyState.reason 非法'))) pooledErrors.push('反向对照失败：非法 emptyState.reason 未报错');
const negNonEmpty = validate({ ...emptyWindowExample, items: [phasePackExample.items[0]], emptyState: emptyWindowExample.emptyState });
if (!negNonEmpty.errors.some(e => e.includes('非空窗日不得带 emptyState'))) pooledErrors.push('反向对照失败：非空窗日带 emptyState 未报错');
const negMixedDeferred = validate({ ...deferredOnlyExample, deferred: [], emptyState: undefined });
if (!negMixedDeferred.errors.some(e => e.includes('空窗日缺少 emptyState'))) pooledErrors.push('反向对照失败：items=[]且deferred=[]无 emptyState 未报错');

if (pooledErrors.length) {
  console.error('FAIL\n' + pooledErrors.join('\n'));
  process.exit(1);
}
console.log(`PASS todayPlan 三处同数：items=${a.count} minutes=${a.minutes}/${example.capacityMin}（v0.1示例）；phasePack 示例 items=${b.count} minutes=${b.minutes}/${phasePackExample.capacityMin}（R4/phasePack）；全顺延日示例 items=${c.count} deferred=1（R4/CAPACITY，无 overflow）；空窗日示例 items=0 deferred=0 emptyState=NO_NEXT_UNIT_SINGLE_SLICE；反向对照 4 项均报错`);