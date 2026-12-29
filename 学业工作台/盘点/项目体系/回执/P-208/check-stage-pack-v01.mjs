import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const errors = [];
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

function validate(p, label, requireV01 = false) {
  const req = ['schema', 'id', 'name', 'phase', 'version', 'updatedAt', 'window', 'examDate', 'scope', 'passLine', 'budget', 'weekPlan', 'tripwires'];
  for (const k of req) if (p[k] === undefined) errors.push(`${label} 缺字段 ${k}`);
  if (requireV01 && p.schema !== 'workbench/stage-pack/v0.1') errors.push(`${label} schema 应为 workbench/stage-pack/v0.1`);
  if (!isDate(p.window?.start) || !isDate(p.window?.end) || p.window.start > p.window.end) errors.push(`${label} window 非法`);
  if (!p.scope || typeof p.scope.sections !== 'object') errors.push(`${label} scope.sections 缺失`);
  if (!(Number(p.budget?.capacityMinPerDay) > 0)) errors.push(`${label} budget 非法`);
  for (const id of ['TW-01', 'TW-02', 'TW-03', 'TW-04']) if (!p.tripwires?.some(t => t.id === id)) errors.push(`${label} 缺 ${id}`);
  if (p.slice !== undefined) {
    if (!p.slice.unitId || !p.slice.title) errors.push(`${label} slice 缺 unitId/title`);
  }
  if (p.units !== undefined) {
    if (!Array.isArray(p.units) || p.units.length === 0) errors.push(`${label} units 非非空数组`);
    const ids = new Set();
    for (const u of p.units || []) {
      if (!u.unitId || !u.title) errors.push(`${label} unit 缺 unitId/title`);
      if (ids.has(u.unitId)) errors.push(`${label} unit 重复 ${u.unitId}`);
      ids.add(u.unitId);
    }
    if (p.slice && !ids.has(p.slice.unitId)) errors.push(`${label} units 未含当前 slice ${p.slice.unitId}`);
  }
  if (p.nextUnit !== undefined) {
    if (!p.nextUnit.unitId || !p.nextUnit.title) errors.push(`${label} nextUnit 缺 unitId/title`);
    if (p.slice && p.nextUnit.unitId === p.slice.unitId) errors.push(`${label} nextUnit 不能等于当前 slice`);
    if (!p.nextUnit.firstTask || !p.nextUnit.firstTask.taskId || !p.nextUnit.firstTask.title || !(Number(p.nextUnit.firstTask.minutes) > 0)) errors.push(`${label} nextUnit.firstTask 不完整`);
    // 下一节应来自阶段包 scope 的 safe（或同科范围）
    const subj = Object.keys(p.scope?.sections || {}).find(k => (p.scope.sections[k].core || []).includes(p.slice?.unitId));
    if (subj) {
      const safe = p.scope.sections[subj].safe || [];
      if (!safe.includes(p.nextUnit.unitId)) errors.push(`${label} nextUnit ${p.nextUnit.unitId} 不在 ${subj}.scope.safe`);
    } else if (p.slice) errors.push(`${label} slice ${p.slice.unitId} 不在 scope.core`);
  }
  if (requireV01 && (!p.slice || !p.units || !p.nextUnit)) errors.push(`${label} v0.1 示例须含 slice/units/nextUnit`);
}

const p01 = read('stage-pack.example.v0.1.json');
const p0 = read('stage-pack.example.v0.json');
validate(p01, 'v0.1', true);
validate(p0, 'v0');
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS stage-pack v0.1：slice=${p01.slice.unitId}，units=${p01.units.length}，nextUnit=${p01.nextUnit.unitId}（firstTask=${p01.nextUnit.firstTask.taskId}），v0 旧例兼容`);