import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const p = JSON.parse(fs.readFileSync(path.join(dir, 'stage-pack.example.v0.json'), 'utf8'));
const errors = [];
const req = ['schema', 'id', 'name', 'phase', 'version', 'updatedAt', 'window', 'examDate', 'scope', 'passLine', 'budget', 'weekPlan', 'tripwires'];
for (const k of req) if (p[k] === undefined) errors.push(`缺字段 ${k}`);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
if (!isDate(p.window?.start) || !isDate(p.window?.end)) errors.push('window.start/end 非法');
if (p.window && !(p.window.start <= p.window.end)) errors.push('window 起止颠倒');
if (!p.examDate || p.examDate === null) errors.push('examDate 缺失');
else {
  if (typeof p.examDate.estimated !== 'boolean') errors.push('examDate.estimated 非布尔');
  if (p.examDate.date && !isDate(p.examDate.date)) errors.push('examDate.date 非法');
  if (p.examDate.status === 'estimating' && p.examDate.estimated !== true) errors.push('估算状态须 estimated=true');
}
if (!p.scope || typeof p.scope.sections !== 'object') errors.push('scope.sections 缺失');
for (const [subj, s] of Object.entries(p.scope?.sections || {})) {
  if (!Array.isArray(s.core) || !Array.isArray(s.safe)) errors.push(`${subj} core/safe 须为数组`);
}
if (!p.budget || !(Number(p.budget.capacityMinPerDay) > 0)) errors.push('budget.capacityMinPerDay 非法');
for (const id of ['TW-01', 'TW-02', 'TW-03', 'TW-04']) {
  if (!Array.isArray(p.tripwires) || !p.tripwires.some(t => t.id === id)) errors.push(`缺 tripwire ${id}`);
}
if (!Array.isArray(p.weekPlan)) errors.push('weekPlan 非数组');
for (const w of p.weekPlan || []) {
  if (!isDate(w.start) || !isDate(w.end) || w.start > w.end) errors.push(`week ${w.week} 起止非法`);
}

function activeOn(pack, today) {
  return isDate(today) && pack.window.start <= today && today <= pack.window.end;
}
function examDays(pack, today) {
  if (!pack.examDate?.date || !isDate(today)) return null;
  return Math.round((Date.parse(pack.examDate.date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000);
}
if (!activeOn(p, '2026-12-27')) errors.push('today 参数化：窗口内应 active');
if (activeOn(p, '2027-02-01')) errors.push('today 参数化：窗口外应 inactive');
if (examDays(p, '2026-12-27') !== 29) errors.push(`examDays 期望 29，实得 ${examDays(p, '2026-12-27')}`);

if (errors.length) {
  console.error('FAIL\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`PASS stage-pack schema v0：必填齐全、TW-01—04 存在、today 参数化读取（2026-12-27 active，距估算日 ${examDays(p, '2026-12-27')} 天）`);