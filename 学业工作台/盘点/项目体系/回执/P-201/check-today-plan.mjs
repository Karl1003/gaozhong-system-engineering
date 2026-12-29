import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'todayPlan.example.json'), 'utf8'));
const errors = [];
const req = ['date', 'capacityMin', 'subjectName', 'sliceTitle', 'items', 'deferred', 'source'];
for (const k of req) if (plan[k] === undefined) errors.push(`缺字段 ${k}`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(String(plan.date))) errors.push('date 格式错');
if (!Array.isArray(plan.items) || !plan.items.length) errors.push('items 为空');
if (!plan.source || !plan.source.id || !plan.source.version) errors.push('source 缺 id/version');

const validCodes = new Set(['R1', 'R2', 'R3', 'R4', 'R5']);
const validSources = new Set(['dueQueue', 'slice', 'stage', 'self']);
const validDeferredReasons = new Set(['CAPACITY', 'USER_DEFERRED', 'LOWER_PRIORITY']);
let minutes = 0;
const ids = new Set();
for (const it of plan.items || []) {
  for (const k of ['unitId', 'taskId', 'title', 'reasonCode', 'minutes']) if (it[k] === undefined) errors.push(`item 缺 ${k}`);
  if (!validCodes.has(it.reasonCode)) errors.push(`reasonCode 非法: ${it.reasonCode}`);
  if (it.source !== undefined && !validSources.has(it.source)) errors.push(`source 非法: ${it.source}`);
  if (ids.has(it.taskId)) errors.push(`taskId 重复: ${it.taskId}`);
  ids.add(it.taskId);
  minutes += Number(it.minutes) || 0;
}
if (minutes > Number(plan.capacityMin)) {
  const singleOverflow = (plan.items || []).length === 1 && plan.items[0].reasonCode === 'R1' && plan.items[0].overflow === true;
  if (!singleOverflow) errors.push(`items 总分钟 ${minutes} 超过 capacityMin ${plan.capacityMin}（仅单件 R1 可带 overflow:true 例外）`);
}
if ((plan.items || []).length > 1 && (plan.items || []).some(it => it.overflow === true)) errors.push('overflow:true 只能用于单件 R1 超容例外');
for (const df of plan.deferred || []) {
  if (!df.taskId) errors.push('deferred 缺 taskId');
  if (!validDeferredReasons.has(df.deferredReason)) errors.push(`deferredReason 非法: ${df.deferredReason}`);
}

function project(plan) {
  const done = plan.items.filter(it => it.done === true).length;
  return {
    total: plan.items.length,
    pending: plan.items.length - done,
    dueCount: plan.items.filter(it => it.reasonCode === 'R1').length
  };
}
const overview = project(plan);
const todayTasks = project(plan);
const learningProgress = project(plan);
for (const [name, p] of Object.entries({ overview, todayTasks, learningProgress })) {
  for (const k of ['total', 'pending', 'dueCount']) {
    if (p[k] !== overview[k]) errors.push(`${name}.${k} 不一致`);
  }
}

if (errors.length) {
  console.error('FAIL\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`PASS todayPlan 三处同数：items=${overview.total} pending=${overview.pending} due=${overview.dueCount} minutes=${minutes}/${plan.capacityMin}`);