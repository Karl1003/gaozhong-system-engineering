import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(__dirname, '../../../../..');
const WS = path.resolve(PROJ, '../..');
const SELF_JSON = path.join(__dirname, 'p210-today-five-subject-patch.json');
const SELF_MD = path.join(__dirname, 'p210-today-five-subject-patch.md');

let pass = 0;
let fail = 0;
const failures = [];

function check(cond, label, detail = '') {
  if (cond) {
    pass += 1;
    return true;
  }
  fail += 1;
  const msg = `${label}${detail ? ' :: ' + detail : ''}`;
  failures.push(msg);
  console.log(`FAIL ${msg}`);
  return false;
}

function resolvePath(p) {
  if (String(p).startsWith('content/')) return path.join(WS, p);
  return path.join(PROJ, p);
}

function exists(p) {
  return fs.existsSync(resolvePath(p));
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function getPath(obj, p) {
  const parts = p.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[part];
  }
  return cur;
}

function setPath(obj, p, value) {
  const parts = p.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    cur = cur[parts[i]];
    if (cur === null || cur === undefined) throw new Error(`path missing: ${p}`);
  }
  cur[parts[parts.length - 1]] = value;
}

function isDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));
}

function validateStagePack(p, requireV01 = true) {
  const errs = [];
  const req = ['schema', 'id', 'name', 'phase', 'version', 'updatedAt', 'window', 'examDate', 'scope', 'passLine', 'budget', 'weekPlan', 'tripwires'];
  for (const k of req) if (p[k] === undefined) errs.push(`缺字段 ${k}`);
  if (requireV01 && p.schema !== 'workbench/stage-pack/v0.1') errs.push('schema 应为 workbench/stage-pack/v0.1');
  if (!isDate(p.window?.start) || !isDate(p.window?.end) || p.window.start > p.window.end) errs.push('window 非法');
  if (!p.scope || typeof p.scope.sections !== 'object') errs.push('scope.sections 缺失');
  if (!(Number(p.budget?.capacityMinPerDay) > 0)) errs.push('budget 非法');
  for (const id of ['TW-01', 'TW-02', 'TW-03', 'TW-04']) if (!p.tripwires?.some(t => t.id === id)) errs.push(`缺 ${id}`);
  if (p.slice !== undefined) {
    if (!p.slice.unitId || !p.slice.title) errs.push('slice 缺 unitId/title');
  }
  if (p.units !== undefined) {
    if (!Array.isArray(p.units) || p.units.length === 0) errs.push('units 非非空数组');
    const ids = new Set();
    for (const u of p.units || []) {
      if (!u.unitId || !u.title) errs.push('unit 缺 unitId/title');
      if (ids.has(u.unitId)) errs.push(`unit 重复 ${u.unitId}`);
      ids.add(u.unitId);
    }
    if (p.slice && !ids.has(p.slice.unitId)) errs.push(`units 未含当前 slice ${p.slice.unitId}`);
  }
  if (p.nextUnit !== undefined) {
    if (!p.nextUnit.unitId || !p.nextUnit.title) errs.push('nextUnit 缺 unitId/title');
    if (p.slice && p.nextUnit.unitId === p.slice.unitId) errs.push('nextUnit 不能等于当前 slice');
    if (!p.nextUnit.firstTask || !p.nextUnit.firstTask.taskId || !p.nextUnit.firstTask.title || !(Number(p.nextUnit.firstTask.minutes) > 0)) errs.push('nextUnit.firstTask 不完整');
    const subj = Object.keys(p.scope?.sections || {}).find(k => (p.scope.sections[k].core || []).includes(p.slice?.unitId));
    if (subj) {
      const safe = p.scope.sections[subj].safe || [];
      if (!safe.includes(p.nextUnit.unitId)) errs.push(`nextUnit ${p.nextUnit.unitId} 不在 ${subj}.scope.safe`);
    } else if (p.slice) errs.push(`slice ${p.slice.unitId} 不在 scope.core`);
  }
  if (requireV01 && (!p.slice || !p.units || !p.nextUnit)) errs.push('v0.1 示例须含 slice/units/nextUnit');
  if (!Array.isArray(p.weekPlan) || p.weekPlan.length === 0) errs.push('weekPlan 非非空数组');
  for (const w of p.weekPlan || []) {
    if (!Number.isInteger(w.week) || w.week < 1) errs.push('weekPlan.week 非法');
    if (!isDate(w.start) || !isDate(w.end)) errs.push('weekPlan start/end 非法');
    if (!Array.isArray(w.units) || !w.units.every(u => typeof u === 'string' && u.length > 0)) errs.push('weekPlan.units 非法');
  }
  return errs;
}

function validateTodayPlan(plan) {
  const errs = [];
  const validCodes = new Set(['R1', 'R2', 'R3', 'R4', 'R5']);
  const validSources = new Set(['dueQueue', 'slice', 'stage', 'self', 'phasePack']);
  const validDeferredReasons = new Set(['CAPACITY', 'USER_DEFERRED', 'LOWER_PRIORITY']);
  const validEmptyReasons = new Set(['NO_NEXT_UNIT_SINGLE_SLICE', 'ALL_DONE', 'NO_ELIGIBLE_TASK']);
  const req = ['date', 'capacityMin', 'subjectName', 'sliceTitle', 'items', 'deferred', 'source'];
  for (const k of req) if (plan[k] === undefined) errs.push(`缺字段 ${k}`);
  if (plan.schema !== 'workbench/today-plan/v0') errs.push('schema 非 workbench/today-plan/v0');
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
  const hasEmptyState = Object.prototype.hasOwnProperty.call(plan, 'emptyState');
  if (itemsEmpty && deferredEmpty) {
    const es = plan.emptyState;
    if (!es || typeof es !== 'object') errs.push('空窗日缺少 emptyState');
    else {
      if (!validEmptyReasons.has(es.reason)) errs.push(`emptyState.reason 非法: ${es.reason}`);
      if (typeof es.title !== 'string' || !es.title.trim()) errs.push('emptyState 缺 title');
      if (typeof es.message !== 'string' || !es.message.trim()) errs.push('emptyState 缺 message');
      if (es.nextStep !== undefined && (typeof es.nextStep !== 'string' || !es.nextStep.trim())) errs.push('emptyState.nextStep 非法');
    }
  } else if (hasEmptyState) {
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
    if (!singleOverflow) errs.push(`items 总分钟 ${minutes} 超过 capacityMin ${plan.capacityMin}`);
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
  return { minutes, count: overview.total, views: overview, errors: errs };
}

const doc = readJson(SELF_JSON);
const base = readJson(resolvePath(doc.sources.stagePackExample));
const closeout = readJson(resolvePath(doc.sources.closeoutJson));
const sourceRefs = [];
for (const [k, v] of Object.entries(doc.sources)) {
  if (k === 'cards') {
    for (const [ck, cv] of Object.entries(v)) sourceRefs.push([`cards.${ck}`, cv]);
  } else {
    sourceRefs.push([k, v]);
  }
}

console.log(`INFO selfJson=${sha256(SELF_JSON)}`);
console.log(`INFO stagePackBase=${sha256(resolvePath(doc.sources.stagePackExample))}`);
console.log(`INFO closeout=${sha256(resolvePath(doc.sources.closeoutJson))}`);

check(doc.schema === 'shouzhong/p200/p210-today-five-subject-patch/v1', 'JSON schema exact');
check(doc.date === '2026-12-30', 'JSON date 2026-12-30');
check(doc.status.includes('提案样例') && doc.status.includes('待 owner 采用') && doc.status.includes('未落盘') && doc.status.includes('未闭'), 'JSON status is proposal only');
check(doc.notLanded === true, 'JSON notLanded=true');
check(doc.boundary.includes('只写本子目录') && doc.boundary.includes('不改'), 'JSON boundary explicit');

for (const [key, p] of sourceRefs) {
  check(exists(p), `source ${key} exists`, p);
}

for (const [key, p] of Object.entries(doc.sources.cards)) {
  const cardText = readText(resolvePath(p));
  const subject = (cardText.match(/^\|\s*subject\s*\|\s*(.+?)\s*\|$/m) || [])[1];
  const sectionId = (cardText.match(/^\|\s*sectionId\s*\|\s*(.+?)\s*\|$/m) || [])[1];
  const title = (cardText.match(/^\|\s*title\s*\|\s*(.+?)\s*\|$/m) || [])[1];
  check(Boolean(subject && sectionId && title), `card ${key} has subject/sectionId/title`, `${subject}/${sectionId}/${title}`);
  check(sectionId === key, `card ${key} sectionId matches filename key`, sectionId || '');
  if (key !== 'SX-4-4') {
    const entry = (doc.todayPlans || []).find(x => x.sectionId === key);
    if (entry) {
      check(subject === entry.subject, `card ${key} subject matches draft`, `${subject}/${entry.subject}`);
      check(title === entry.sliceTitle && title === entry.plan.sliceTitle, `card ${key} title matches draft`, `${title}/${entry.sliceTitle}`);
    }
  }
}

const baseId = base.id;
const baseVersion = base.version;
const baseUpdatedAt = base.updatedAt;
check(doc.stagePackBase.id === baseId && doc.stagePackBase.version === baseVersion && doc.stagePackBase.updatedAt === baseUpdatedAt, 'stagePackBase metadata matches official example', `${baseId}/${baseVersion}/${baseUpdatedAt}`);
check(doc.stagePackBase.path === doc.sources.stagePackExample, 'stagePackBase.path equals source path');
check(base.schema === 'workbench/stage-pack/v0.1', 'official stage pack schema v0.1');

const patch = doc.p208Patch;
check(patch.targetPath === doc.sources.stagePackExample, 'p208Patch target is official example');
check(isDeepStrictEqual(patch.old.scopeSections, base.scope.sections), 'p208Patch.old.scopeSections equals official base');
check(isDeepStrictEqual(patch.old.weekPlanWeek1Units, base.weekPlan[0].units), 'p208Patch.old.weekPlanWeek1Units equals official base');
check(Array.isArray(patch.operations) && patch.operations.length === 5, 'p208Patch has 5 operations');
const patched = JSON.parse(JSON.stringify(base));
for (const op of patch.operations) {
  const before = getPath(patched, op.path);
  if (op.op === 'replace') {
    check(isDeepStrictEqual(before, op.oldValue), `patch op ${op.path} oldValue matches`, JSON.stringify(before));
    setPath(patched, op.path, JSON.parse(JSON.stringify(op.newValue)));
  } else if (op.op === 'add') {
    check(before === undefined, `patch op ${op.path} target absent before add`);
    setPath(patched, op.path, JSON.parse(JSON.stringify(op.value)));
  } else {
    check(false, `unknown patch op`, op.op);
  }
}
check(isDeepStrictEqual(patched.scope.sections, patch.new.scopeSections), 'patched scope.sections equals p208Patch.new');
check(isDeepStrictEqual(patched.weekPlan[0].units, patch.new.weekPlanWeek1Units), 'patched weekPlan[0].units equals p208Patch.new');

const stageErrors = validateStagePack(patched, true);
check(stageErrors.length === 0, 'patched stage-pack passes v0.1 validator simulation', stageErrors.join('；'));

const expectedSections = {
  SX: {core: ['SX-4-4'], safe: ['SX-4-5']},
  WL: {core: ['WL-3-4'], safe: []},
  HX: {core: ['HX-1-2'], safe: []},
  SW: {core: ['SW-1-2'], safe: []},
  YW: {core: ['YW-1-1'], safe: []},
  YY: {core: ['YY-0-2'], safe: []}
};
const sectionKeys = Object.keys(patched.scope.sections).sort();
check(isDeepStrictEqual(sectionKeys, Object.keys(expectedSections).sort()), 'patched scope covers exactly six subjects', sectionKeys.join(','));
for (const [k, v] of Object.entries(expectedSections)) {
  check(isDeepStrictEqual(patched.scope.sections[k], v), `scope.sections.${k} exact`, JSON.stringify(patched.scope.sections[k]));
}
const expectedWeekUnits = ['SX-4-4', 'WL-3-4', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'];
const weekUnits = patched.weekPlan[0].units;
check(isDeepStrictEqual(weekUnits, expectedWeekUnits), 'weekPlan[0].units exact six units', JSON.stringify(weekUnits));
check(new Set(weekUnits).size === 6, 'weekPlan[0].units unique');
const allCore = Object.values(patched.scope.sections).flatMap(s => s.core);
check(weekUnits.every(u => allCore.includes(u)), 'weekPlan units all in scope.core');
check(isDeepStrictEqual(patched.scope.sections.SX, base.scope.sections.SX), 'SX scope preserved exactly');
check(isDeepStrictEqual(patched.scope.sections.WL, base.scope.sections.WL), 'WL scope preserved exactly');
for (const k of ['slice', 'units', 'nextUnit', 'id', 'version', 'updatedAt', 'window', 'examDate', 'passLine', 'budget', 'tripwires']) {
  check(isDeepStrictEqual(patched[k], base[k]), `patched preserves ${k}`);
}
for (const k of ['week', 'start', 'end', 'goal', 'outputs']) {
  check(isDeepStrictEqual(patched.weekPlan[0][k], base.weekPlan[0][k]), `weekPlan[0].${k} preserved`);
}
check(patch.preserved.slice === base.slice.unitId, 'preserved.slice matches base');
check(patch.preserved.nextUnit === base.nextUnit.unitId, 'preserved.nextUnit matches base');
check(isDeepStrictEqual(patch.preserved.SX, base.scope.sections.SX) && isDeepStrictEqual(patch.preserved.WL, base.scope.sections.WL), 'preserved SX/WL match base');

const expectedSubjects = [
  {sectionId: 'YW-1-1', subject: 'YW', subjectName: '语文', sliceTitle: '沁园春·长沙', ifId: 'IF-YW-TODAY-01'},
  {sectionId: 'YY-0-2', subject: 'YY', subjectName: '英语', sliceTitle: 'Reading and Thinking', ifId: 'IF-YY-TODAY-01'},
  {sectionId: 'WL-3-4', subject: 'WL', subjectName: '物理', sliceTitle: '4 力的合成和分解', ifId: 'IF-WL-TODAY-01'},
  {sectionId: 'HX-1-2', subject: 'HX', subjectName: '化学', sliceTitle: '第二节 离子反应', ifId: 'IF-HX-TODAY-01'},
  {sectionId: 'SW-1-2', subject: 'SW', subjectName: '生物', sliceTitle: '第2节 细胞的多样性和统一性', ifId: 'IF-SW-TODAY-01'}
];
check(Array.isArray(doc.todayPlans) && doc.todayPlans.length === 5, 'todayPlans length=5');
check(doc.todayPlans.map(x => x.sectionId).join(',') === expectedSubjects.map(x => x.sectionId).join(','), 'todayPlans order/sectionIds exact');
check(new Set(doc.todayPlans.map(x => x.sectionId)).size === 5, 'todayPlans sectionIds unique');

for (const exp of expectedSubjects) {
  const entry = (doc.todayPlans || []).find(x => x.sectionId === exp.sectionId);
  if (!check(Boolean(entry), `todayPlan entry exists ${exp.sectionId}`)) continue;
  const plan = entry.plan;
  const r = validateTodayPlan(plan);
  check(r.errors.length === 0, `${exp.sectionId} plan passes v0.4 validator`, r.errors.join('；'));
  check(entry.subject === exp.subject && plan.subjectName === exp.subjectName && entry.subjectName === exp.subjectName, `${exp.sectionId} subjectName exact`, `${plan.subjectName}/${exp.subjectName}`);
  check(entry.sliceTitle === exp.sliceTitle && plan.sliceTitle === exp.sliceTitle, `${exp.sectionId} sliceTitle exact`, `${plan.sliceTitle}/${exp.sliceTitle}`);
  check(entry.ifId === exp.ifId, `${exp.sectionId} ifId exact`, entry.ifId);
  check(entry.owner === 'P-201', `${exp.sectionId} entry owner P-201`);
  check(entry.status.includes('提案样例') && entry.status.includes('待 P-201 owner 采用'), `${exp.sectionId} entry status proposal only`);
  check(plan.schema === 'workbench/today-plan/v0', `${exp.sectionId} schema workbench/today-plan/v0`);
  check(plan.date === '2026-12-30', `${exp.sectionId} date 2026-12-30`, plan.date);
  check(plan.capacityMin === 30, `${exp.sectionId} capacityMin 30`, String(plan.capacityMin));
  check(Array.isArray(plan.items) && plan.items.length === 2, `${exp.sectionId} items length 2`);
  check(Array.isArray(plan.deferred) && plan.deferred.length === 0, `${exp.sectionId} deferred []`);
  check(!Object.prototype.hasOwnProperty.call(plan, 'emptyState'), `${exp.sectionId} no emptyState`);
  check(plan.source && plan.source.id === baseId && plan.source.version === baseVersion, `${exp.sectionId} source id/version matches P-208 stage pack`, `${plan.source?.id}/${plan.source?.version}`);
  const expectedTasks = [
    {taskId: `${exp.sectionId}-read`, minutes: 10},
    {taskId: `${exp.sectionId}-drill`, minutes: 20}
  ];
  for (let i = 0; i < expectedTasks.length; i += 1) {
    const it = plan.items?.[i];
    if (!it) continue;
    check(it.unitId === exp.sectionId, `${exp.taskId} unitId exact`, it.unitId);
    check(it.taskId === expectedTasks[i].taskId, `${exp.sectionId} item#${i + 1} taskId exact`, it.taskId);
    check(it.reasonCode === 'R3', `${expectedTasks[i].taskId} reasonCode R3`, it.reasonCode);
    check(it.minutes === expectedTasks[i].minutes, `${expectedTasks[i].taskId} minutes exact`, String(it.minutes));
    check(it.source === 'slice', `${expectedTasks[i].taskId} item source slice`, String(it.source));
    check(typeof it.title === 'string' && it.title.trim().length > 0, `${expectedTasks[i].taskId} title non-empty`);
    check(it.overflow === undefined, `${expectedTasks[i].taskId} no overflow`);
  }
  const totalMinutes = plan.items.reduce((a, it) => a + Number(it.minutes || 0), 0);
  check(totalMinutes === 30 && r.minutes === 30, `${exp.sectionId} minutes total 30`, `${totalMinutes}/${r.minutes}`);
  check(r.count === 2 && r.views.total === 2 && r.views.pending === 2 && r.views.dueCount === 0, `${exp.sectionId} three views same 2/2/0`, JSON.stringify(r.views));
  console.log(`INFO plan ${exp.sectionId} ${exp.subjectName} ${exp.sliceTitle} items=${r.count} minutes=${r.minutes}/${plan.capacityMin} views=${r.views.total}/${r.views.pending}/${r.views.dueCount}`);
}

const todayCells = [];
for (const s of closeout.subjects || []) {
  for (const [dim, cell] of Object.entries(s.interfaces || {})) {
    if (dim === 'today' && cell.status === '外部待闭') {
      todayCells.push({
        ifId: cell.minimalInterfaceOrders?.[0]?.id,
        sectionId: s.sectionId,
        subject: s.subject,
        subjectName: s.subjectName,
        projectId: s.projectId,
        status: cell.status
      });
    }
  }
}
check(todayCells.length === 5, 'closeout external today cells=5');
const closeoutTodayIfIds = todayCells.map(x => x.ifId).sort();
const expectedIfIds = expectedSubjects.map(x => x.ifId).sort();
check(isDeepStrictEqual(closeoutTodayIfIds, expectedIfIds), 'today IF ids match closeout external today cells', closeoutTodayIfIds.join(','));
for (const exp of expectedSubjects) {
  const co = todayCells.find(x => x.ifId === exp.ifId);
  check(Boolean(co), `closeout has ${exp.ifId}`);
  if (co) {
    check(co.status === '外部待闭', `${exp.ifId} closeout status 外部待闭`);
    check(co.sectionId === exp.sectionId && co.subject === exp.subject, `${exp.ifId} closeout section/subject match`, `${co.sectionId}/${co.subject}`);
  }
}

const cellMap = doc.cellMap || [];
check(cellMap.length === 10, 'cellMap length=10', String(cellMap.length));
check(new Set(cellMap.map(c => c.cellId)).size === 10, 'cellMap cellId unique');
check(new Set(cellMap.map(c => `${c.ifId}@${c.owner}`)).size === 10, 'cellMap ifId+owner unique');
const p208Cells = cellMap.filter(c => c.owner === 'P-208');
const p201Cells = cellMap.filter(c => c.owner === 'P-201');
check(p208Cells.length === 5 && p201Cells.length === 5, 'cellMap owner split 5 P-208 / 5 P-201');
check(cellMap.every(c => expectedIfIds.includes(c.ifId)), 'cellMap all IF ids known');
check(cellMap.every(c => c.closeoutStatus === '外部待闭'), 'cellMap closeoutStatus 外部待闭');
check(cellMap.every(c => c.adoptionStatus.includes('提案样例') && c.adoptionStatus.includes('待') && c.adoptionStatus.includes('owner 采用')), 'cellMap adoptionStatus proposal only');
for (const exp of expectedSubjects) {
  const rows = cellMap.filter(c => c.ifId === exp.ifId);
  check(rows.length === 2, `${exp.ifId} cellMap has two owner rows`, String(rows.length));
  const r208 = rows.find(c => c.owner === 'P-208');
  const r201 = rows.find(c => c.owner === 'P-201');
  check(Boolean(r208) && Boolean(r201), `${exp.ifId} has P-208 and P-201 cells`);
  if (r208) {
    check(r208.sectionId === exp.sectionId && r208.subject === exp.subject && r208.subjectName === exp.subjectName, `${exp.ifId} P-208 cell section/subject exact`);
    check(r208.patchRef === 'p208Patch', `${exp.ifId} P-208 patchRef p208Patch`);
    const scopePath = `scope.sections.${exp.subject}`;
    const scopeInBase = Boolean(base.scope.sections?.[exp.subject]?.core?.includes(exp.sectionId));
    const scopeCovered = r208.patchTargets.includes(scopePath) || scopeInBase;
    check(scopeCovered && r208.patchTargets.includes('weekPlan[0].units'), `${exp.ifId} P-208 patchTargets scope+weekPlan`, r208.patchTargets.join(','));
  }
  if (r201) {
    check(r201.sectionId === exp.sectionId && r201.subject === exp.subject && r201.subjectName === exp.subjectName, `${exp.ifId} P-201 cell section/subject exact`);
    check(r201.patchRef === `todayPlans.${exp.sectionId}`, `${exp.ifId} P-201 patchRef todayPlans.${exp.sectionId}`);
    check(Boolean(doc.todayPlans.find(x => x.sectionId === exp.sectionId)), `${exp.ifId} P-201 plan exists`);
  }
}

check(Array.isArray(doc.conflicts) && doc.conflicts.length === 3, 'conflicts recorded=3');
for (const id of ['C-01', 'C-02', 'C-03']) {
  const c = (doc.conflicts || []).find(x => x.id === id);
  check(Boolean(c) && typeof c.detail === 'string' && c.detail.length > 0, `conflict ${id} recorded`);
  if (c) check(Array.isArray(c.owners) && c.owners.length > 0 && typeof c.handling === 'string' && c.handling.length > 0, `conflict ${id} owners/handling`);
}
const c01 = (doc.conflicts || []).find(x => x.id === 'C-01');
if (c01) check(c01.detail.includes(baseId) && c01.detail.includes(baseVersion) && c01.detail.includes('2026-12-25'), 'C-01 records source id/version mismatch');
const c02 = (doc.conflicts || []).find(x => x.id === 'C-02');
if (c02) check(c02.detail.includes('回执/P-211') && c02.detail.includes('20261229'), 'C-02 records card landed claim vs receipt');
const c03 = (doc.conflicts || []).find(x => x.id === 'C-03');
if (c03) check(c03.detail.includes('slice/units/nextUnit') && c03.detail.includes('SX-4-4'), 'C-03 records top-level units unchanged');

check(doc.acceptance && doc.acceptance.p208OwnerCheck && doc.acceptance.p201OwnerCheck && doc.acceptance.rollback, 'acceptance and rollback present');

if (fs.existsSync(SELF_MD)) {
  const md = readText(SELF_MD);
  check(md.includes('提案样例，待 owner 采用'), 'MD declares proposal only');
  check(md.includes('未落盘') && md.includes('未闭'), 'MD states not landed / not closed');
  check(md.includes('P-208 精确补丁块') || md.includes('P-208 精确补丁'), 'MD has P-208 patch block heading');
  check(md.includes('P-201 五科 todayPlan'), 'MD has P-201 five-plan section');
  check(md.includes('回滚'), 'MD has rollback');
  check(md.includes('C-01') && md.includes('C-02') && md.includes('C-03'), 'MD records conflicts');
  for (const exp of expectedSubjects) {
    check(md.includes(exp.sectionId), `MD includes ${exp.sectionId}`);
    check(md.includes(exp.sliceTitle), `MD includes title ${exp.sliceTitle}`);
    check(md.includes(exp.ifId), `MD includes ${exp.ifId}`);
  }
  check(md.includes('g1-final-2027') && md.includes('2026-12-29.0'), 'MD references P-208 stage pack id/version');
  check(md.includes('check-p210-today-five-subject-patch.mjs'), 'MD references draft check command');
  check(md.includes('check-stage-pack-v01.mjs') && md.includes('check-today-plan.mjs'), 'MD references owner acceptance checks');
} else {
  check(false, 'MD exists', SELF_MD);
}

console.log(`SUMMARY pass=${pass} fail=${fail} subjects=5 plans=${doc.todayPlans.length} cellMap=${cellMap.length} patchOps=${patch.operations.length} conflicts=${doc.conflicts.length}`);
if (fail > 0) {
  console.log('RESULT FAIL');
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('RESULT PASS');