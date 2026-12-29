#!/usr/bin/env node
/* P-204 验收脚本（只读产品代码，不写 应用/ content/；输出写本目录）
   运行：node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-204\check-relearn-path.mjs"
   覆盖：
   A 注入日期复现（原始 6.1 证据 + 本目录复跑 + 纯函数重放 2026-12-27 / 注入 2026-12-28）
   B 真实次日核对（真实数据目录无 12-28 写入 → 待核；受控临时目录＋系统日 2026-12-28 复现）
   C 错题回炉最小路径（自评不进回炉 / 答错进回炉 / 回炉通过回已过关 / 再错重开 / 空 dueQueue 原因 / 单 slice）
   D 静态证据（finishBlock 仍走 nextActions、阶段包单 slice、confirm-five 临时目录删除）
   E 第二棒·P-203 5 道客观题小样端到端（adapter / 自评不进回炉 / 5 题答错→R2 题号贯通 / 20 题过线→已过关→1/3/7/14→R1）
   F 第二棒补记·P-203 20plus 候选包 25 道端到端（替代夹具过线：全对/全错/错1→R2 带题号/回炉过→已过关→1/3/7/14→R1/复测再错重开/自评不进回炉）
   H 第四棒·G-04 多单元 R4_NEW_UNIT（P-208 v0.1 示例包 + P-201 v0.1 映射：H1 单 slice 等待期 / H2 两单元→R4 / H2b 无副作用 / H3 错题优先 R2 / H4 到期优先 R1 / H4b STALE 优先 R1 / H5 todayPlan 映射 / H5b 容量不足 deferred CAPACITY / H6 原 A—F 80/80 不回归）
   */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  INTERVALS, DUE_REASON, questionStates, objectiveAttempts, isObjectiveAttempt, attemptVerdict,
  deriveDueQueue, proposeNextDayPlan, intervalScheduleFromPass, toTodayPlanItems, toTodayPlan, addDays, dayOfTs, parseDay,
  isG6ObjectiveAttempt, migrateLegacyAttemptEvent, normalizeAttemptForRead, LEGACY_ATTEMPT_SHAPE, LEGACY_REJECT, EMPTY_STATE_REASONS
} from './relearn-path.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const IN_P204 = path.basename(HERE) === 'P-204';
const RECEIPTS_DIR = IN_P204 ? path.dirname(HERE) : path.resolve(HERE, '..', '..', '..');
const P204_DIR = IN_P204 ? HERE : path.join(RECEIPTS_DIR, 'P-204');
const APP = 'E:\\高中系统工程\\学业工作台\\应用';
const BASE = 'E:\\高中系统工程\\学业工作台\\盘点';
const CONFIRM_RESULT = path.join(BASE, '改革回执', '确认五步-6.1', 'confirm-five-result.json');
const CONFIRM_SCRIPT = path.join(BASE, '改革回执', '确认五步-6.1', 'confirm-five-step.cjs');
const REAL_DATA = 'D:\\Data\\ShouzhongZhitong';

globalThis.window = globalThis;
for (const rel of ['data/stage-pack.js', 'src/review-engine.js', 'src/schedule-engine.js', 'src/stage-pack.js']) {
  const full = path.join(APP, rel);
  vm.runInThisContext(fs.readFileSync(full, 'utf8'), { filename: full });
}
const WB = globalThis.WB;
const PACK = globalThis.WB_STAGE_PACK;
if (!WB || !WB.StagePack || !WB.ReviewEngine || !WB.ScheduleEngine || !PACK) {
  console.error('FAIL: 无法加载阶段包/复习引擎/调度引擎（只读）');
  process.exit(1);
}
const RULE = PACK.passLine.section;
const RULE_OPTS = { minAttempts: RULE.minAttempts, minRatio: RULE.minRatio, requireRelearnPass: RULE.requireRelearnPass, relearnWindowHours: RULE.relearnWindowHours };

const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: detail === undefined ? '' : detail });
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

/* ---------- 事件构造器 ---------- */
function selfEv(id, ts) {
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: 'TEXTBOOK-B-SX-412', subject: 'SX', source: 'textbook-b', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', title: 'TEXTBOOK-B-SX-412', errorTag: '', unitId: 'SX-4-4' },
    value: { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true }
  };
}
function objEv(id, qid, correct, ts, opts = {}) {
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: 'SX-4-4', unitId: 'SX-4-4', typeId: opts.typeId || 'SX-4-4-T1' },
    value: { correct: correct, result: correct ? 'correct' : 'wrong', self: false, mode: opts.mode || 'practice', evidenceMode: 'auto' }
  };
}

/* ================= A. 注入日期复现 ================= */
const orig = readJson(CONFIRM_RESULT);
check('A1 原始 6.1 证据 nextDayPreviewOnly=true / nextDayConfirmed=false', orig.nextDayPreviewOnly === true && orig.nextDayConfirmed === false, orig.nextDayNote);
check('A2 原始 6.1 证据 8 项检查全 PASS', Object.values(orig.checks).every(Boolean) && orig.pass === true, JSON.stringify(orig.checks));
const origNextItems = orig.evidence.nextDayPreview.plan.items.map((it) => [it.taskId, it.reasonCode]);
check('A3 原始注入预览：次日仍是同节两件 R3_NEXT_STEP', eq(origNextItems, [['SX-4-4-read', 'R3_NEXT_STEP'], ['SX-4-4-drill', 'R3_NEXT_STEP']]), JSON.stringify(origNextItems));
check('A4 原始注入预览：section 状态=在学，due=[]', orig.evidence.nextDayPreview.section.state === '在学' && Array.isArray(orig.evidence.nextDayPreview.due) && orig.evidence.nextDayPreview.due.length === 0, JSON.stringify(orig.evidence.nextDayPreview.section));

let rerun = null;
const rerunPath = fs.existsSync(path.join(HERE, 'repro-injected-result.json')) ? path.join(HERE, 'repro-injected-result.json') : path.join(P204_DIR, 'repro-injected-result.json');
if (fs.existsSync(rerunPath)) {
  rerun = readJson(rerunPath);
  check('A5 本目录 Electron 复跑（注入 2026-12-28）8 项 PASS', rerun.pass === true && Object.values(rerun.checks).every(Boolean), 'at=' + rerun.at);
  check('A6 本目录复跑：次日 items 与原始证据一致', eq(rerun.evidence.nextDayPreview.plan.items.map((it) => [it.taskId, it.reasonCode]), origNextItems), JSON.stringify(rerun.evidence.nextDayPreview.plan.items.map((it) => it.taskId)));
  check('A7 本目录复跑：section=在学、due=[]、预览标记仍为 previewOnly', rerun.evidence.nextDayPreview.section.state === '在学' && rerun.evidence.nextDayPreview.due.length === 0 && rerun.nextDayPreviewOnly === true && rerun.nextDayConfirmed === false, rerun.nextDayNote);
} else {
  check('A5 本目录 Electron 复跑（注入 2026-12-28）', false, '缺少 repro-injected-result.json');
}

const recordedEvents = []
  .concat(orig.evidence.doItem.after.tail || [])
  .concat(orig.evidence.finish.after.tail || [])
  .map((e, i) => ({ id: 'evt_cf_' + (i + 1), ts: e.ts, kind: e.kind, refs: e.refs || {}, value: e.value || null }));
const plan27 = WB.StagePack.plan(PACK, { events: recordedEvents, minutes: 120, energy: 'mid', today: '2026-12-27' });
const plan28 = WB.StagePack.plan(PACK, { events: recordedEvents, minutes: 120, energy: 'mid', today: '2026-12-28' });
check('A8 纯函数重放 12-27：两项 R3 + judgement=未学/EVIDENCE_MISSING + 自评 1 客观 0', eq(plan27.items.map((it) => [it.taskId, it.reasonCode]), [['SX-4-4-read', 'R3_NEXT_STEP'], ['SX-4-4-drill', 'R3_NEXT_STEP']]) && plan27.judgement.state === '未学' && plan27.judgement.reasonCode === 'EVIDENCE_MISSING' && plan27.judgement.stats.attempts === 0 && plan27.judgement.stats.selfCount === 1, JSON.stringify(plan27.judgement.detail));
check('A9 纯函数重放 注入 12-28：与 12-27 完全同两件（次日不变）', eq(plan28.items.map((it) => [it.taskId, it.reasonCode]), plan27.items.map((it) => [it.taskId, it.reasonCode])) && plan28.judgement.state === '未学' && plan28.judgement.stats.attempts === 0, 'today=' + plan28.today);
check('A10 纯函数重放 12-28：reviewQueue=[]（无 passedAt 未过关不入间隔队列）', Array.isArray(plan28.reviewQueue) && plan28.reviewQueue.length === 0 && Array.isArray(plan28.stale) && plan28.stale.length === 0, JSON.stringify(plan28.reviewQueue));
check('A11 dueQueue=[]：12-27 实测 due 为空，且自评事件不产生任何 due/relearn 项', Array.isArray(orig.evidence.nextDayPreview.due) && orig.evidence.nextDayPreview.due.length === 0 && objectiveAttempts(recordedEvents, 'SX-4-4').length === 0, 'objective attempts=0（自评被排除）');

/* ================= B. 真实次日核对 ================= */
let realMaxDay = '';
let realLatestWrite = '';
let realWriteOn1228 = false;
const lsDir = path.join(REAL_DATA, 'Local Storage', 'leveldb');
if (fs.existsSync(lsDir)) {
  const files = fs.readdirSync(lsDir).map((f) => path.join(lsDir, f));
  let maxMs = 0, maxFile = '';
  files.forEach((f) => {
    try {
      const st = fs.statSync(f);
      if (st.isFile() && st.mtimeMs > maxMs) { maxMs = st.mtimeMs; maxFile = f; }
    } catch (e) {}
  });
  if (maxMs) {
    realLatestWrite = maxFile + ' @ ' + new Date(maxMs).toISOString();
    realMaxDay = dayOfTs(new Date(maxMs).toISOString());
    realWriteOn1228 = files.some((f) => { try { return dayOfTs(fs.statSync(f).mtime.toISOString()) === '2026-12-28'; } catch (e) { return false; } });
  }
}
check('B1 真实数据目录 D:\\Data\\ShouzhongZhitong 在 2026-12-28 无写入（无真实次日证据）', fs.existsSync(REAL_DATA) ? realWriteOn1228 === false : true, '最后写入：' + (realLatestWrite || '目录不存在') + '；realMaxDay=' + realMaxDay);
check('B2 真实次日证据结论=待核：未取到真实次日证据', true, '待核：未取到真实次日证据（真实数据最后写入 ' + (realMaxDay || 'n/a') + '，非 2026-12-28）');
const confirmSrc = fs.readFileSync(CONFIRM_SCRIPT, 'utf8');
check('B3 confirm-five 用临时 profile 且在 finally 删除（注入结果不落真实数据）', confirmSrc.includes("fs.mkdtempSync(path.join(os.tmpdir(), 'szt-confirm-five-'))") && confirmSrc.includes('fs.rmSync(tempProfile'), 'confirm-five-step.cjs:14,248');

let controlled = null;
const ctrlPath = fs.existsSync(path.join(HERE, 'repro-nextday-controlled-result.json')) ? path.join(HERE, 'repro-nextday-controlled-result.json') : path.join(P204_DIR, 'repro-nextday-controlled-result.json');
if (fs.existsSync(ctrlPath)) {
  controlled = readJson(ctrlPath);
  const e = controlled.evidence.controlledNextDay;
  check('B4 受控临时目录＋系统日 2026-12-28（不注入日期）复现 PASS', controlled.pass === true && e.rendererDay === '2026-12-28', 'rendererDay=' + e.rendererDay + '；' + controlled.realUserNextDayNote.slice(0, 40));
  check('B5 受控次日：仍同节两件 R3 / judgement=未学 仅自评 1 / section=在学', eq(e.plan.items.map((it) => [it.taskId, it.reasonCode]), [['SX-4-4-read', 'R3_NEXT_STEP'], ['SX-4-4-drill', 'R3_NEXT_STEP']]) && e.plan.judgement.state === '未学' && e.plan.judgement.selfCount === 1 && e.section.state === '在学', JSON.stringify(e.plan.judgement));
  check('B6 受控次日：dueQueue=[] 且 errorQueue=[]（自评不产生错题）', e.dueQueue.length === 0 && e.errorQueue.length === 0, 'due=' + e.dueQueue.length + ' errors=' + e.errorQueue.length);
} else {
  check('B4 受控临时目录＋系统日 2026-12-28（不注入日期）复现', false, '缺少 repro-nextday-controlled-result.json');
}

/* ================= C. 错题回炉最小路径 ================= */
const UNIT = 'SX-4-4';
const T0 = '2026-12-27T08:14:59.475Z';

function statsOf(events) { return WB.StagePack.evidenceStats(events, UNIT, RULE_OPTS); }
function judgeOf(stats, ctx) { return WB.StagePack.judge(stats, RULE, ctx); }

/* C1 自评不进回炉 */
const evSelf = [selfEv('evt_s1', T0)];
const st1 = statsOf(evSelf);
const j1 = judgeOf(st1);
const qs1 = questionStates(evSelf, UNIT);
const dq1 = deriveDueQueue({ wb: WB, unitId: UNIT, events: evSelf, judgement: j1, stats: st1, today: '2026-12-28', slice: PACK.slice });
const cand1 = proposeNextDayPlan({ wb: WB, pack: PACK, events: evSelf, today: '2026-12-28', minutes: 120, energy: 'mid' });
check('C1a 自评不计掌握：attempts=0 selfCount=1，judgement=未学/EVIDENCE_MISSING', st1.attempts === 0 && st1.selfCount === 1 && j1.state === '未学' && j1.reasonCode === 'EVIDENCE_MISSING', j1.detail);
check('C1b 自评不进回炉：题目状态 total=0 pending=0，dueQueue 空且原因=DQ_EMPTY_SELF_ONLY', qs1.total === 0 && qs1.pendingCount === 0 && dq1.items.length === 0 && dq1.reasonCode === DUE_REASON.EMPTY_SELF_ONLY, dq1.reasonCode + ' / ' + dq1.reasonText);
check('C1c 自评后次日不再原地两件：候选只给 1 件补客观题（R3, SX-4-4-objective-check）', cand1.items.length === 1 && cand1.items[0].taskId === 'SX-4-4-objective-check' && cand1.items[0].reasonCode === 'R3_NEXT_STEP', JSON.stringify(cand1.items.map((it) => it.taskId)));
check('C1d 自评事件 isObjectiveAttempt=false（即使带布尔 correct 也排除 self）', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'q' }, value: { self: true, correct: true } }) === false, 'self 排除');
/* 第六棒改：原 C1e 期望「value.evidenceMode=auto（无 refs.evidenceMode、无 value.self）直接通过」与 P-203 G6 冲突，
   现按 G6 改为严格门槛：refs.evidenceMode=self/none 排除；refs.evidenceMode=auto + value.self=false 才通过；
   旧 value 写入方式只经 migrateLegacyAttemptEvent 迁移后计证据；缺 evidenceMode 一律不计。 */
const legacyValueModeEv = { kind: 'quiz_attempt', refs: { questionId: 'q' }, value: { correct: true, evidenceMode: 'auto', self: false } };
check('C1e G6 严格门槛（第六棒改写原宽门槛断言）：refs.evidenceMode=self/none 排除；refs.evidenceMode=auto+value.self=false 才通过；旧 value.evidenceMode=auto 须迁移；缺 evidenceMode 不计',
  isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'q', evidenceMode: 'self' }, value: { correct: true, self: false } }) === false &&
  isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'q', evidenceMode: 'none' }, value: { correct: true, self: false } }) === false &&
  isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'q', evidenceMode: 'auto' }, value: { correct: true, self: false } }) === true &&
  isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'q' }, value: { correct: true, self: false } }) === false &&
  isObjectiveAttempt(legacyValueModeEv) === false &&
  normalizeAttemptForRead(legacyValueModeEv).accepted === true &&
  normalizeAttemptForRead(legacyValueModeEv).migrated === true,
  'G6 strict; legacy value.evidenceMode=auto 仅经 migrateLegacyAttemptEvent→refs.evidenceMode=auto 后计入');

/* C2 客观答错进回炉 */
const Q_WRONG = 'candidate-SX44-01';
const evWrong = evSelf.concat([objEv('evt_w1', Q_WRONG, false, '2026-12-27T12:00:00+08:00')]);
const st2 = statsOf(evWrong);
const j2 = judgeOf(st2);
const qs2 = questionStates(evWrong, UNIT);
const dq2 = deriveDueQueue({ wb: WB, unitId: UNIT, events: evWrong, judgement: j2, stats: st2, today: '2026-12-28', slice: PACK.slice });
const cand2 = proposeNextDayPlan({ wb: WB, pack: PACK, events: evWrong, today: '2026-12-28', minutes: 120, energy: 'mid' });
const cur2 = WB.StagePack.plan(PACK, { events: evWrong, minutes: 120, energy: 'mid', today: '2026-12-28' });
check('C2a 客观答错→单元降为需回炉（KEEP_RELEARN，0/1）', st2.attempts === 1 && st2.wrong === 1 && j2.state === '需回炉' && j2.reasonCode === 'KEEP_RELEARN', j2.detail);
check('C2b 题目状态=q 需回炉，pendingQuestionIds=[candidate-SX44-01]', qs2.pendingCount === 1 && qs2.pending[0] === Q_WRONG && eq(dq2.pendingQuestionIds, [Q_WRONG]), JSON.stringify(dq2.pendingQuestionIds));
check('C2c dueQueue 非空路径：1 项 R2_RELEARN（taskId=SX-4-4-relearn）原因码 DQ_HAS_RELEARN', dq2.items.length === 1 && dq2.items[0].reasonCode === 'R2_RELEARN' && dq2.items[0].taskId === 'SX-4-4-relearn' && dq2.reasonCode === DUE_REASON.HAS_RELEARN, dq2.reasonCode + ' / ' + dq2.reasonText);
check('C2d 候选次日计划首项=R2 回炉客观错题，带 questionIds', cand2.items[0].taskId === 'SX-4-4-relearn' && cand2.items[0].reasonCode === 'R2_RELEARN' && eq(cand2.items[0].questionIds, [Q_WRONG]) && /客观错题/.test(cand2.items[0].title), cand2.items[0].title);
check('C2e 现 ScheduleEngine 的缺口证据：R2 落到 items[0]「读课本」而非回炉题', cur2.items[0].reasonCode === 'R2_RELEARN' && /^回炉：读课本/.test(cur2.items[0].title), '当前 R2 标题=' + cur2.items[0].title);

/* C3 回炉通过重回已过关 + 间隔 1/3/7/14 */
const evPass = evSelf.slice();
for (let i = 1; i <= 19; i += 1) {
  evPass.push(objEv('evt_p' + String(i).padStart(2, '0'), 'cand-q' + String(i).padStart(2, '0'), true, '2026-12-27T10:00:' + String(i).padStart(2, '0') + '+08:00'));
}
evPass.push(objEv('evt_p20', 'cand-q20', false, '2026-12-27T11:00:00+08:00'));
const st3before = statsOf(evPass);
const j3before = judgeOf(st3before);
check('C3a 19 对 1 错：未达回炉通过（pending=1，需回炉）', st3before.attempts === 20 && st3before.correct === 19 && st3before.relearnPending === 1 && j3before.state === '需回炉', j3before.detail);

const evPassed = evPass.concat([objEv('evt_r20', 'cand-q20', true, '2026-12-28T09:30:00+08:00', { mode: 'relearn' })]);
const st3 = statsOf(evPassed);
const j3 = judgeOf(st3);
const qs3 = questionStates(evPassed, UNIT);
check('C3b 回炉答对：pending=0，20/20 重回已过关，passedAt=2026-12-28（注：stats.relearnPassed=0 因最新判定已为对，通过题数由 C3c clearedCount 记）', st3.attempts === 20 && st3.correct === 20 && st3.relearnPending === 0 && st3.relearnPassed === 0 && j3.state === '已过关' && j3.reasonCode === 'PASS_OBJECTIVE' && st3.passedAt === '2026-12-28', j3.detail + ' / passedAt=' + st3.passedAt + ' / relearnPassed=' + st3.relearnPassed);
check('C3c 题目状态机：q20 需回炉→已过关（clearedCount=1）', qs3.questions['cand-q20'].state === '已过关' && qs3.questions['cand-q20'].clearedCount === 1 && qs3.pendingCount === 0, JSON.stringify(qs3.questions['cand-q20']));

const rq3 = WB.ReviewEngine.buildQueue({ mastery: { [UNIT]: { state: j3.state, passedAt: st3.passedAt } }, events: evPassed, today: '2026-12-28', itemStatus: null });
const rq3entry = rq3.reviewQueue[0] || null;
check('C3d 现 ReviewEngine 观察：回炉通过当日 relearn 事件被当首档复测→due=2026-12-31（跳过 +1 天档）', !!rq3entry && rq3entry.kind === 'due' && rq3entry.due === '2026-12-31' && rq3entry.intervalIndex === 1, JSON.stringify(rq3entry));
const dq3 = deriveDueQueue({ wb: WB, unitId: UNIT, events: evPassed, judgement: j3, stats: st3, today: '2026-12-28', slice: PACK.slice });
check('C3e 通过当天 dueQueue 空且原因=DQ_EMPTY_WAITING_INTERVAL（nextDue=2026-12-31）', dq3.items.length === 0 && dq3.reasonCode === DUE_REASON.EMPTY_WAITING && dq3.nextDue === '2026-12-31', dq3.reasonCode + ' / ' + dq3.reasonText);

const sched = intervalScheduleFromPass('2026-12-28');
check('C3f 候选间隔表 1/3/7/14：passDay 2026-12-28 → 到期 12-29 / 01-01 / 01-08 / 01-22', eq(sched.map((x) => x.intervalDays), [1, 3, 7, 14]) && eq(sched.map((x) => x.due), ['2026-12-29', '2027-01-01', '2027-01-08', '2027-01-22']), JSON.stringify(sched.map((x) => x.due)));

const evR1 = evPassed.concat([objEv('evt_rv1', 'cand-q01', true, '2026-12-31T10:00:00+08:00', { mode: 'review' })]);
const rq4 = WB.ReviewEngine.buildQueue({ mastery: { [UNIT]: { state: '已过关', passedAt: '2026-12-28' } }, events: evR1, today: '2026-12-31', itemStatus: null }).reviewQueue[0];
const evR2 = evR1.concat([objEv('evt_rv2', 'cand-q02', true, '2027-01-07T10:00:00+08:00', { mode: 'review' })]);
const rq5 = WB.ReviewEngine.buildQueue({ mastery: { [UNIT]: { state: '已过关', passedAt: '2026-12-28' } }, events: evR2, today: '2027-01-07', itemStatus: null }).reviewQueue[0];
const evR3 = evR2.concat([objEv('evt_rv3', 'cand-q03', true, '2027-01-21T10:00:00+08:00', { mode: 'review' })]);
const rq6 = WB.ReviewEngine.buildQueue({ mastery: { [UNIT]: { state: '已过关', passedAt: '2026-12-28' } }, events: evR3, today: '2027-01-21', itemStatus: null });
check('C3g 现引擎连续复测对：12-31→due 01-07→due 01-21→stale（3/7/14 档）', rq4 && rq4.due === '2027-01-07' && rq5 && rq5.due === '2027-01-21' && rq6.reviewQueue.length === 0 && rq6.stale.length === 1, 'due=' + [rq4 && rq4.due, rq5 && rq5.due].join('→') + '；stale=' + rq6.stale.length);

/* C4 到期日 R1 / 再错重开 */
const dqDue = deriveDueQueue({ wb: WB, unitId: UNIT, events: evPassed, judgement: j3, stats: st3, today: '2026-12-31', slice: PACK.slice });
const candDue = proposeNextDayPlan({ wb: WB, pack: PACK, events: evPassed, today: '2026-12-31', minutes: 120, energy: 'mid' });
check('C4a 到期日 12-31：dueQueue 非空 R1_DUE_REVIEW（taskId=SX-4-4-review）原因码 DQ_HAS_DUE_REVIEW', dqDue.items.length === 1 && dqDue.items[0].reasonCode === 'R1_DUE_REVIEW' && dqDue.items[0].taskId === 'SX-4-4-review' && dqDue.reasonCode === DUE_REASON.HAS_DUE_REVIEW, dqDue.items.map((x) => x.taskId + ':' + x.reasonCode).join(','));
check('C4b 候选次日计划在到期日给 R1 复测（不重复 read/drill）', candDue.items.length === 1 && candDue.items[0].reasonCode === 'R1_DUE_REVIEW' && candDue.items[0].taskId === 'SX-4-4-review', JSON.stringify(candDue.items.map((x) => x.taskId)));

const evReWrong = evPassed.concat([objEv('evt_rw1', 'cand-q01', false, '2026-12-31T10:00:00+08:00', { mode: 'review' })]);
const stRe = statsOf(evReWrong);
const jRe = judgeOf(stRe);
const qsRe = questionStates(evReWrong, UNIT);
const dqRe = deriveDueQueue({ wb: WB, unitId: UNIT, events: evReWrong, judgement: jRe, stats: stRe, today: '2026-12-31', slice: PACK.slice });
check('C4c 过关后复测答错→回炉重开（需回炉，q01 reopened=1）', jRe.state === '需回炉' && stRe.relearnPending === 1 && qsRe.questions['cand-q01'].state === '需回炉' && qsRe.questions['cand-q01'].reopenedCount === 1, jRe.detail);
check('C4d 重开后 dueQueue 非空=R2_RELEARN 原因码 DQ_HAS_RELEARN', dqRe.items.length === 1 && dqRe.items[0].reasonCode === 'R2_RELEARN' && dqRe.reasonCode === DUE_REASON.HAS_RELEARN && eq(dqRe.pendingQuestionIds, ['cand-q01']), dqRe.reasonCode);

/* C5 空 dueQueue 原因解释 */
const evNone = [];
const stN = statsOf(evNone);
const jN = judgeOf(stN);
const dqN = deriveDueQueue({ wb: WB, unitId: UNIT, events: evNone, judgement: jN, stats: stN, today: '2026-12-28', slice: PACK.slice });
check('C5a 无任何证据：dueQueue 空原因=DQ_EMPTY_NO_OBJECTIVE_EVIDENCE', dqN.items.length === 0 && dqN.reasonCode === DUE_REASON.EMPTY_NO_EVIDENCE, dqN.reasonCode);
const dqStale = deriveDueQueue({ wb: WB, unitId: UNIT, events: evR3, judgement: j3, stats: st3, today: '2027-01-22', slice: PACK.slice });
check('C5b 间隔走完进入 STALE：dueQueue 空原因=DQ_EMPTY_INTERVAL_COMPLETE（不给假任务）', dqStale.items.length === 0 && dqStale.reasonCode === DUE_REASON.EMPTY_INTERVAL_COMPLETE && dqStale.stale === true, dqStale.reasonCode);
const dqPartial = deriveDueQueue({ wb: WB, unitId: UNIT, events: [objEv('evt_half', 'cand-q01', true, '2026-12-27T10:00:00+08:00')], judgement: judgeOf(statsOf([objEv('evt_half', 'cand-q01', true, '2026-12-27T10:00:00+08:00')])), stats: statsOf([objEv('evt_half', 'cand-q01', true, '2026-12-27T10:00:00+08:00')]), today: '2026-12-28', slice: PACK.slice });
check('C5c 证据积累中（1/20 全对、无错题）：dueQueue 空原因=DQ_EMPTY_NOT_PASSED_NO_PENDING', dqPartial.items.length === 0 && dqPartial.reasonCode === DUE_REASON.EMPTY_NOT_PASSED_NO_PENDING, dqPartial.reasonCode);

/* C6 单 slice 缺口（P-208） */
const candPassed = proposeNextDayPlan({ wb: WB, pack: PACK, events: evPassed, today: '2026-12-28', minutes: 120, energy: 'mid' });
const curPassed = WB.StagePack.plan(PACK, { events: evPassed, minutes: 120, energy: 'mid', today: '2026-12-28' });
check('C6a 阶段包只有 1 个 slice：无下一节可去（noNextReason=NO_NEXT_UNIT_SINGLE_SLICE）', PACK.slice.unitId === 'SX-4-4' && !Array.isArray(PACK.units) && !Array.isArray(PACK.slices) && candPassed.items.length === 0 && candPassed.noNextReason === 'NO_NEXT_UNIT_SINGLE_SLICE', candPassed.notes.join(' | '));
check('C6b 现引擎已过关未到期无下一节：落到 R5_MIN_LOOP 兜底（空窗说明缺失）', curPassed.items.length === 1 && curPassed.items[0].reasonCode === 'R5_MIN_LOOP', curPassed.items.map((x) => x.taskId + ':' + x.reasonCode).join(','));

/* ================= D. 静态证据 ================= */
const lsSrc = fs.readFileSync(path.join(APP, 'src', 'learning-session.js'), 'utf8');
const nextLine = (lsSrc.match(/next = selectors\(\)\.nextActions\(\{ limit: 1 \}\)\[0\] \|\| null;/) || [''])[0];
check('D1 finishBlock 收口后仍走旧选择器 nextActions，不走阶段包 todayPlan', nextLine.length > 0 && !/StagePack\.todayPlan/.test(lsSrc.slice(lsSrc.indexOf('function finishBlock'), lsSrc.indexOf('function quickNote'))), 'learning-session.js:210 「' + nextLine + '」');
const selSrc = fs.readFileSync(path.join(APP, 'src', 'learning-selectors.js'), 'utf8');
check('D2 WB.LS.query.dueQueue 只读旧卡片盒（xy-v2-card-review-v1），与掌握级 reviewQueue 不同源', /function dueQueue\(opts\)/.test(selSrc) && /function readDue\(ctx\)/.test(selSrc) && /xy-v2-card-review-v1/.test(fs.readFileSync(path.join(APP, 'src', 'learning-store.js'), 'utf8')), 'learning-selectors.js:323-337,433-444');
check('D3 SX-4-4 题库现状：29 active 主观教材题 + 9 needs-repair（无 objective 题）', (() => {
  const qm = readJson('E:\\高中系统工程\\学业工作台\\content\\learning\\question-map.json');
  const rows = (qm.entries || []).filter((x) => x.secId === 'SX-4-4');
  const active = rows.filter((x) => x.status === 'active').length;
  const repair = rows.filter((x) => x.status === 'needs-repair').length;
  return rows.length === 38 && active === 29 && repair === 9;
})(), 'question-map.json SX-4-4 = 38');
check('D4 原始 6.1 实测「今日任务 0/0」与阶段包 2 件并存（P-201 账本不一致证据）', /今日任务 0 \/ 0 件/.test(orig.evidence.today.hero || '') && orig.evidence.today.plan.items.length === 2, 'hero 含「今日任务 0 / 0 件」+ plan.items=2');

/* ================= E. 第二棒：P-203 客观题小样端到端（候选口径） ================= */
const P203_PATH = path.join(RECEIPTS_DIR, 'P-203', 'sx44-objective-samples.json');
const p203 = fs.existsSync(P203_PATH) ? readJson(P203_PATH) : null;
const p203Items = p203 && Array.isArray(p203.items) ? p203.items : [];
const p203Ids = p203Items.filter((x) => x && typeof x.id === 'string').map((x) => x.id);
const p203TypeOf = {};
p203Items.forEach((x) => { if (x && x.id) p203TypeOf[x.id] = x.typeId; });
check('E1 P-203 小样 5 道、全部 evidenceMode=auto、secId=SX-4-4、题号 candidate-SX44-001…005 齐',
  !!p203 && p203.evidenceMode === 'auto' && p203Items.length === 5 &&
  eq(p203Ids, ['candidate-SX44-001', 'candidate-SX44-002', 'candidate-SX44-003', 'candidate-SX44-004', 'candidate-SX44-005']) &&
  p203Items.every((x) => x.evidenceMode === 'auto' && x.secId === UNIT && x.typeId && x.answer != null && x.answerRule),
  p203 ? (p203.title + '；ids=' + p203Ids.join(',')) : '缺少 ' + P203_PATH);

function typeOfQid(qid) {
  if (p203TypeOf[qid]) return p203TypeOf[qid];
  const m = /F(\d+)$/.exec(qid);
  if (m) return 'SX-4-4-T' + ((Number(m[1]) - 1) % 5 + 1);
  return 'SX-4-4-T1';
}
/* 按 P-203 evidence-interface-suggestion.md §4.3：kind 仍为 quiz_attempt，evidenceMode 放 refs，self=false */
function p203Evt(id, qid, correct, ts, mode) {
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: UNIT, typeId: typeOfQid(qid), level: 'A', unitId: UNIT, evidenceMode: 'auto' },
    value: { mode: mode || 'practice', self: false, correct: correct === true, result: correct === true ? 'correct' : 'wrong', gradedBy: 'auto', answerRuleVersion: 'fill-v1' }
  };
}
function p203SelfEvt(id, qid, ts) {
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: UNIT, typeId: typeOfQid(qid), unitId: UNIT },
    value: { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true }
  };
}

/* E2 adapter 对 P-203 建议事件形的识别 */
const probeEv = p203Evt('evt_e2e_probe', p203Ids[0] || 'candidate-SX44-001', false, '2026-12-27T10:00:00+08:00');
check('E2a P-203 建议事件形（kind=quiz_attempt + refs.evidenceMode=auto + value.self=false）被候选 adapter 识别为客观作答 wrong',
  isObjectiveAttempt(probeEv) === true && attemptVerdict(probeEv) === 'wrong', 'refs.evidenceMode=' + probeEv.refs.evidenceMode + ' result=' + probeEv.value.result);
const refSelfEv = {
  id: 'evt_e2e_refself', ts: '2026-12-27T10:00:00+08:00', kind: 'quiz_attempt',
  refs: { questionId: p203Ids[1] || 'candidate-SX44-002', secId: UNIT, unitId: UNIT, evidenceMode: 'self' },
  value: { self: false, correct: true, result: 'correct' }
};
check('E2b 纵深防御：refs.evidenceMode=self 即使 value.self=false 且 correct=true 也排除出客观池',
  isObjectiveAttempt(refSelfEv) === false, 'refs.evidenceMode=self 被排除');
const p203SelfOne = p203SelfEvt('evt_e2e_self_probe', p203Ids[0] || 'candidate-SX44-001', '2026-12-27T10:00:00+08:00');
check('E2c 自评事件引用 P-203 题号：isObjectiveAttempt=false 且 objectiveAttempts=0',
  isObjectiveAttempt(p203SelfOne) === false && objectiveAttempts([p203SelfOne], UNIT).length === 0, 'self 不计客观');
const prodRefSelfStats = WB.StagePack.evidenceStats([refSelfEv], UNIT, RULE_OPTS);
check('E2d 附带发现 O1：现产品 StagePack.evidenceStats 未过滤 refs.evidenceMode=self（该事件被计 1 次客观作答）；候选 adapter 已排除（E2b）',
  prodRefSelfStats.attempts === 1 && prodRefSelfStats.correct === 1 && isObjectiveAttempt(refSelfEv) === false,
  '现产品 attempts=' + prodRefSelfStats.attempts + '，候选=排除');

/* E3 场景 E2E-S1：5 道全自评 → 不进回炉、不写已过关、次日只补客观题 */
const e2eSelf = p203Ids.map((qid, i) => p203SelfEvt('evt_e2e_self_' + String(i + 1).padStart(2, '0'), qid, '2026-12-27T09:0' + i + ':00+08:00'));
const e2eSelfStats = statsOf(e2eSelf);
const e2eSelfJudge = judgeOf(e2eSelfStats);
const e2eSelfQs = questionStates(e2eSelf, UNIT);
const e2eSelfDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: e2eSelf, judgement: e2eSelfJudge, stats: e2eSelfStats, today: '2026-12-28', slice: PACK.slice });
const e2eSelfPlan = proposeNextDayPlan({ wb: WB, pack: PACK, events: e2eSelf, today: '2026-12-28', minutes: 120, energy: 'mid' });
check('E3a 5 道 P-203 题号全自评：attempts=0 selfCount=5，judgement=未学/EVIDENCE_MISSING，passedAt 空（不写已过关）',
  e2eSelfStats.attempts === 0 && e2eSelfStats.selfCount === 5 && e2eSelfJudge.state === '未学' && e2eSelfJudge.reasonCode === 'EVIDENCE_MISSING' && !e2eSelfStats.passedAt && !e2eSelfDq.passedAt,
  e2eSelfJudge.detail + ' / passedAt="' + e2eSelfStats.passedAt + '"');
check('E3b 自评不进回炉：题级 total=0 pending=0，dueQueue 空且 reason=DQ_EMPTY_SELF_ONLY',
  e2eSelfQs.total === 0 && e2eSelfQs.pendingCount === 0 && e2eSelfDq.items.length === 0 && e2eSelfDq.reasonCode === DUE_REASON.EMPTY_SELF_ONLY,
  e2eSelfDq.reasonCode + ' / ' + e2eSelfDq.reasonText);
check('E3c 自评后次日候选计划只给 1 件补客观题（SX-4-4-objective-check R3），无 R2 回炉、无同节两件',
  e2eSelfPlan.items.length === 1 && e2eSelfPlan.items[0].taskId === 'SX-4-4-objective-check' && e2eSelfPlan.items[0].reasonCode === 'R3_NEXT_STEP' && e2eSelfPlan.judgement.state === '未学',
  JSON.stringify(e2eSelfPlan.items.map((it) => it.taskId + ':' + it.reasonCode)));

/* E4 场景 E2E-S2：5 道 auto 小样，001 答错其余答对 → 12-28 R2 回炉任务带 P-203 题号（题号贯通） */
const e2eWrong5 = p203Ids.map((qid, i) => p203Evt('evt_e2e_w5_' + String(i + 1).padStart(2, '0'), qid, qid !== 'candidate-SX44-001', '2026-12-27T12:0' + i + ':00+08:00'));
const e2eW5Stats = statsOf(e2eWrong5);
const e2eW5Judge = judgeOf(e2eW5Stats);
const e2eW5Qs = questionStates(e2eWrong5, UNIT);
const e2eW5Dq = deriveDueQueue({ wb: WB, unitId: UNIT, events: e2eWrong5, judgement: e2eW5Judge, stats: e2eW5Stats, today: '2026-12-28', slice: PACK.slice });
const e2eW5Plan = proposeNextDayPlan({ wb: WB, pack: PACK, events: e2eWrong5, today: '2026-12-28', minutes: 120, energy: 'mid' });
const e2eW5Cur = WB.StagePack.plan(PACK, { events: e2eWrong5, minutes: 120, energy: 'mid', today: '2026-12-28' });
check('E4a 5 道 auto 小样答错 1 题（001）：attempts=5 correct=4 pending=1 → 需回炉/KEEP_RELEARN',
  e2eW5Stats.attempts === 5 && e2eW5Stats.correct === 4 && e2eW5Stats.wrong === 1 && e2eW5Stats.relearnPending === 1 && e2eW5Judge.state === '需回炉' && e2eW5Judge.reasonCode === 'KEEP_RELEARN',
  e2eW5Judge.detail);
check('E4b 题级状态：candidate-SX44-001 需回炉，其余 4 题已过关，pendingCount=1',
  e2eW5Qs.pendingCount === 1 && e2eW5Qs.pending[0] === 'candidate-SX44-001' && e2eW5Qs.questions['candidate-SX44-001'].state === '需回炉' &&
  ['candidate-SX44-002', 'candidate-SX44-003', 'candidate-SX44-004', 'candidate-SX44-005'].every((q) => e2eW5Qs.questions[q].state === '已过关'),
  JSON.stringify(e2eW5Qs.pending));
check('E4c 12-28 dueQueue 非空：1 项 R2_RELEARN（SX-4-4-relearn），questionIds=[candidate-SX44-001]，reason=DQ_HAS_RELEARN',
  e2eW5Dq.items.length === 1 && e2eW5Dq.items[0].taskId === 'SX-4-4-relearn' && e2eW5Dq.items[0].reasonCode === 'R2_RELEARN' &&
  eq(e2eW5Dq.items[0].questionIds, ['candidate-SX44-001']) && e2eW5Dq.reasonCode === DUE_REASON.HAS_RELEARN,
  e2eW5Dq.reasonCode + ' / ' + JSON.stringify(e2eW5Dq.items[0].questionIds));
check('E4d 端到端贯通：12-28 候选次日计划首项=R2 回炉且 questionIds[0]=candidate-SX44-001，仅 1 件（无同节两件）',
  e2eW5Plan.items.length === 1 && e2eW5Plan.items[0].taskId === 'SX-4-4-relearn' && e2eW5Plan.items[0].reasonCode === 'R2_RELEARN' &&
  e2eW5Plan.items[0].questionIds[0] === 'candidate-SX44-001' && e2eW5Plan.judgement.state === '需回炉',
  e2eW5Plan.items[0].title + ' | ' + JSON.stringify(e2eW5Plan.items[0].questionIds));
check('E4e 现产品 StagePack.plan 仍把 R2 落到读课本（首项「回炉：读课本…」且无 questionIds）；候选接管证据（G-06）',
  e2eW5Cur.items[0].reasonCode === 'R2_RELEARN' && /^回炉：读课本/.test(e2eW5Cur.items[0].title) && e2eW5Cur.items[0].questionIds === undefined,
  '现产品首项=' + e2eW5Cur.items[0].title);

/* E5 场景 E2E-S3：20 题（P-203 5 道 + 15 道 E2E 夹具）答错→回炉通过→已过关→1/3/7/14→R1 */
const E2E_FIXTURES = [];
for (let i = 1; i <= 15; i += 1) E2E_FIXTURES.push('E2E-SX44-F' + String(i).padStart(2, '0'));
const e2eDay1 = e2eWrong5.slice();
E2E_FIXTURES.forEach((qid, i) => {
  const mm = String(5 + i).padStart(2, '0');
  e2eDay1.push(p203Evt('evt_e2e_d1_f' + String(i + 1).padStart(2, '0'), qid, true, '2026-12-27T12:' + mm + ':00+08:00', 'practice'));
});
const e2eD1Stats = statsOf(e2eDay1);
const e2eD1Judge = judgeOf(e2eD1Stats);
const e2eD1Qs = questionStates(e2eDay1, UNIT);
check('E5a 20 题（P-203 5 道 + 15 夹具）答错 1 题：attempts=20 correct=19 pending=1 需回炉、passedAt 空；12-28 R2 仍带 candidate-SX44-001',
  e2eD1Stats.attempts === 20 && e2eD1Stats.correct === 19 && e2eD1Stats.relearnPending === 1 && e2eD1Judge.state === '需回炉' && !e2eD1Stats.passedAt &&
  e2eD1Qs.pendingCount === 1 && e2eD1Qs.pending[0] === 'candidate-SX44-001',
  e2eD1Judge.detail + ' / passedAt="' + e2eD1Stats.passedAt + '"');

const e2eRelearnEv = p203Evt('evt_e2e_r1', 'candidate-SX44-001', true, '2026-12-28T09:30:00+08:00', 'relearn');
const e2eDay2 = e2eDay1.concat([e2eRelearnEv]);
const e2eD2Stats = statsOf(e2eDay2);
const e2eD2Judge = judgeOf(e2eD2Stats);
const e2eD2Qs = questionStates(e2eDay2, UNIT);
const e2eD2Dq = deriveDueQueue({ wb: WB, unitId: UNIT, events: e2eDay2, judgement: e2eD2Judge, stats: e2eD2Stats, today: '2026-12-28', slice: PACK.slice });
const e2eD2Plan = proposeNextDayPlan({ wb: WB, pack: PACK, events: e2eDay2, today: '2026-12-28', minutes: 120, energy: 'mid' });
const e2eD2Rq = WB.ReviewEngine.buildQueue({ mastery: { [UNIT]: { state: e2eD2Judge.state, passedAt: e2eD2Stats.passedAt } }, events: e2eDay2, today: '2026-12-28', itemStatus: null });
const e2eD2Entry = e2eD2Rq.reviewQueue[0] || null;
check('E5b 12-28 回炉 candidate-SX44-001 答对（mode=relearn）→ 20/20 已过关/PASS_OBJECTIVE，passedAt=2026-12-28，q001 clearedCount=1',
  e2eD2Stats.attempts === 20 && e2eD2Stats.correct === 20 && e2eD2Stats.relearnPending === 0 && e2eD2Judge.state === '已过关' && e2eD2Judge.reasonCode === 'PASS_OBJECTIVE' && e2eD2Stats.passedAt === '2026-12-28' &&
  e2eD2Qs.questions['candidate-SX44-001'].state === '已过关' && e2eD2Qs.questions['candidate-SX44-001'].clearedCount === 1 && e2eD2Qs.pendingCount === 0,
  e2eD2Judge.detail + ' / passedAt=' + e2eD2Stats.passedAt + ' / cleared=' + e2eD2Qs.questions['candidate-SX44-001'].clearedCount);
check('E5c 回炉通过当日 dueQueue 空且 reason=DQ_EMPTY_WAITING_INTERVAL，nextDue=2026-12-31（现 ReviewEngine 首档跳过 +1 天，G-07 复现于 P-203 题号）',
  e2eD2Dq.items.length === 0 && e2eD2Dq.reasonCode === DUE_REASON.EMPTY_WAITING && e2eD2Dq.nextDue === '2026-12-31' && !!e2eD2Entry && e2eD2Entry.due === '2026-12-31' && e2eD2Entry.intervalIndex === 1 && e2eD2Plan.items.length === 0 && e2eD2Plan.noNextReason === 'NO_NEXT_UNIT_SINGLE_SLICE',
  e2eD2Dq.reasonCode + ' / nextDue=' + e2eD2Dq.nextDue + ' / entry=' + JSON.stringify(e2eD2Entry));
const e2eSched = intervalScheduleFromPass('2026-12-28');
check('E5d 候选口径到期 1/3/7/14 天：passedAt=2026-12-28 → 12-29 / 01-01 / 01-08 / 01-22',
  eq(e2eSched.map((x) => x.intervalDays), [1, 3, 7, 14]) && eq(e2eSched.map((x) => x.due), ['2026-12-29', '2027-01-01', '2027-01-08', '2027-01-22']),
  JSON.stringify(e2eSched.map((x) => x.due)));
const e2eD31Dq = deriveDueQueue({ wb: WB, unitId: UNIT, events: e2eDay2, judgement: e2eD2Judge, stats: e2eD2Stats, today: '2026-12-31', slice: PACK.slice });
const e2eD31Plan = proposeNextDayPlan({ wb: WB, pack: PACK, events: e2eDay2, today: '2026-12-31', minutes: 120, energy: 'mid' });
check('E5e 到期日 2026-12-31（现引擎口径）：dueQueue 给 R1_DUE_REVIEW（SX-4-4-review），reason=DQ_HAS_DUE_REVIEW；候选次日计划首项=R1',
  e2eD31Dq.items.length === 1 && e2eD31Dq.items[0].taskId === 'SX-4-4-review' && e2eD31Dq.items[0].reasonCode === 'R1_DUE_REVIEW' && e2eD31Dq.reasonCode === DUE_REASON.HAS_DUE_REVIEW &&
  e2eD31Plan.items.length === 1 && e2eD31Plan.items[0].reasonCode === 'R1_DUE_REVIEW',
  e2eD31Dq.reasonCode + ' / ' + JSON.stringify(e2eD31Dq.items.map((it) => it.taskId)));

/* E6 自评不能清回炉；过关后复测再错重开（P-203 题号） */
const e2eSelfAfterWrong = e2eWrong5.concat([p203SelfEvt('evt_e2e_self_after', 'candidate-SX44-001', '2026-12-28T08:00:00+08:00')]);
const e2eSawStats = statsOf(e2eSelfAfterWrong);
const e2eSawJudge = judgeOf(e2eSawStats);
const e2eSawQs = questionStates(e2eSelfAfterWrong, UNIT);
const e2eSawDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: e2eSelfAfterWrong, judgement: e2eSawJudge, stats: e2eSawStats, today: '2026-12-28', slice: PACK.slice });
check('E6a 回炉待办上追加自评 selfVerdict=pass：q001 仍待回炉、dueQueue 仍 R2 带 q001（自评清不掉回炉）',
  e2eSawStats.selfCount === 1 && e2eSawQs.pendingCount === 1 && e2eSawQs.pending[0] === 'candidate-SX44-001' &&
  e2eSawDq.items.length === 1 && e2eSawDq.items[0].reasonCode === 'R2_RELEARN' && eq(e2eSawDq.items[0].questionIds, ['candidate-SX44-001']) && e2eSawDq.reasonCode === DUE_REASON.HAS_RELEARN,
  'selfCount=' + e2eSawStats.selfCount + ' pending=' + JSON.stringify(e2eSawQs.pending));

const e2eReWrongEv = p203Evt('evt_e2e_rw', 'candidate-SX44-002', false, '2026-12-31T10:00:00+08:00', 'review');
const e2eDayReWrong = e2eDay2.concat([e2eReWrongEv]);
const e2eRwStats = statsOf(e2eDayReWrong);
const e2eRwJudge = judgeOf(e2eRwStats);
const e2eRwQs = questionStates(e2eDayReWrong, UNIT);
const e2eRwDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: e2eDayReWrong, judgement: e2eRwJudge, stats: e2eRwStats, today: '2026-12-31', slice: PACK.slice });
check('E6b 过关后复测再错（candidate-SX44-002, mode=review）→ 重开需回炉 reopened=1，dueQueue 给 R2 带 candidate-SX44-002',
  e2eRwJudge.state === '需回炉' && e2eRwStats.relearnPending === 1 && e2eRwQs.questions['candidate-SX44-002'].state === '需回炉' && e2eRwQs.questions['candidate-SX44-002'].reopenedCount === 1 &&
  e2eRwDq.items.length === 1 && e2eRwDq.items[0].reasonCode === 'R2_RELEARN' && eq(e2eRwDq.items[0].questionIds, ['candidate-SX44-002']) && e2eRwDq.reasonCode === DUE_REASON.HAS_RELEARN,
  e2eRwJudge.detail + ' / reopened=' + e2eRwQs.questions['candidate-SX44-002'].reopenedCount);

/* ================= F. 第二棒补记：P-203 20plus 候选包（25 道）端到端（无夹具） ================= */
const P25_PATH = path.join(RECEIPTS_DIR, 'P-203', 'sx44-objective-samples-20plus.json');
const p25 = fs.existsSync(P25_PATH) ? readJson(P25_PATH) : null;
const p25Items = p25 && Array.isArray(p25.items) ? p25.items : [];
const p25Ids = p25Items.filter((x) => x && typeof x.id === 'string').map((x) => x.id);
const p25TypeOf = {};
p25Items.forEach((x) => { if (x && x.id) p25TypeOf[x.id] = x.typeId; });
const p25ExpectedIds = [];
for (let i = 1; i <= 25; i += 1) p25ExpectedIds.push('candidate-SX44-' + String(i).padStart(3, '0'));
const p25TypeSet = new Set(p25Items.map((x) => x.typeId));

check('F1 P-203 20plus 候选包：schema v2、25 道 candidate-SX44-001…025、全部 evidenceMode=auto、secId=SX-4-4、T1—T5 全覆盖、001—005 与第一棒逐字段一致',
  !!p25 && p25.schema === 'shouzhong/objective-samples/v2' && p25Items.length === 25 && eq(p25Ids, p25ExpectedIds) &&
  p25Items.every((x) => x.evidenceMode === 'auto' && x.secId === UNIT && x.answer != null && x.answerRule) &&
  ['SX-4-4-T1', 'SX-4-4-T2', 'SX-4-4-T3', 'SX-4-4-T4', 'SX-4-4-T5'].every((t) => p25TypeSet.has(t)) &&
  p203Items.length === 5 && p203Items.every((x, i) => JSON.stringify(x) === JSON.stringify(p25Items[i])),
  p25 ? ('items=' + p25Items.length + '；types=' + JSON.stringify(p25Items.reduce((m, x) => { m[x.typeId] = (m[x.typeId] || 0) + 1; return m; }, {}))) : '缺少 ' + P25_PATH);

/* 按 P-203 接口建议 §5.1：refs.nodeIds 取自候选条目，answerRuleVersion 选择 single-choice-v1 / 填空 fill-v2，response 为作答 */
function p25Evt(id, qid, correct, ts, mode) {
  const it = p25Items.find((x) => x.id === qid) || {};
  return {
    id, ts, kind: 'quiz_attempt',
    refs: { questionId: qid, subject: 'SX', secId: it.secId || UNIT, typeId: it.typeId || 'SX-4-4-T1', level: it.level || 'A', unitId: UNIT, evidenceMode: 'auto', nodeIds: Array.isArray(it.nodeIds) ? it.nodeIds.slice() : [] },
    value: { mode: mode || 'practice', self: false, correct: correct === true, result: correct === true ? 'correct' : 'wrong', gradedBy: 'auto', answerRuleVersion: it.kind === 'choice' ? 'single-choice-v1' : 'fill-v2', response: correct === true ? String(it.answer) : 'WRONG' }
  };
}
const p25Probe = p25Items.map((x, i) => p25Evt('evt_f25_probe_' + String(i + 1).padStart(2, '0'), x.id, true, '2026-12-27T12:' + String(i).padStart(2, '0') + ':00+08:00'));
const p25ProbeAttempts = objectiveAttempts(p25Probe, UNIT);
const p25Kinds = p25Items.reduce((m, x) => { m[x.kind] = (m[x.kind] || 0) + 1; return m; }, {});
const p25VerOk = p25Probe.every((ev, i) => ev.value.answerRuleVersion === (p25Items[i].kind === 'choice' ? 'single-choice-v1' : 'fill-v2'));
check('F2 25 道 20plus 事件（含 refs.nodeIds 与 answerRuleVersion）全部被候选 adapter 识别：choice 17 / fill 8，qid 一一对应',
  p25ProbeAttempts.length === 25 && eq(p25ProbeAttempts.map((a) => a.qid), p25Ids) && p25Probe.every((ev) => isObjectiveAttempt(ev) && attemptVerdict(ev) === 'correct' && ev.refs.nodeIds.length > 0) &&
  p25Kinds.choice === 17 && p25Kinds.fill === 8 && p25VerOk,
  'attempts=' + p25ProbeAttempts.length + '；kinds=' + JSON.stringify(p25Kinds));

/* F3 25 道全答对 → 25≥20 直接过线（不再需要 E 段 15 道夹具） */
const f25Right = p25Items.map((x, i) => p25Evt('evt_f25_right_' + String(i + 1).padStart(2, '0'), x.id, true, '2026-12-27T12:' + String(i).padStart(2, '0') + ':00+08:00'));
const f25RightStats = statsOf(f25Right);
const f25RightJudge = judgeOf(f25RightStats);
const f25RightQs = questionStates(f25Right, UNIT);
check('F3 25 道候选用 25 道候选题号全答对：attempts=25 correct=25 ratio=1 → 已过关/PASS_OBJECTIVE，passedAt=2026-12-27，题级 25/25 已过关',
  f25RightStats.attempts === 25 && f25RightStats.correct === 25 && f25RightStats.wrong === 0 && f25RightStats.relearnPending === 0 &&
  f25RightJudge.state === '已过关' && f25RightJudge.reasonCode === 'PASS_OBJECTIVE' && f25RightStats.passedAt === '2026-12-27' &&
  f25RightQs.total === 25 && f25RightQs.passedCount === 25 && f25RightQs.pendingCount === 0,
  f25RightJudge.detail + ' / passedAt=' + f25RightStats.passedAt);

/* F4 25 道全答错 → pending=25，R2 回炉一次带全 25 题号、minutes=20 */
const f25WrongAll = p25Items.map((x, i) => p25Evt('evt_f25_wrong_' + String(i + 1).padStart(2, '0'), x.id, false, '2026-12-27T12:' + String(i).padStart(2, '0') + ':00+08:00'));
const f25WStats = statsOf(f25WrongAll);
const f25WJudge = judgeOf(f25WStats);
const f25WQs = questionStates(f25WrongAll, UNIT);
const f25WDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25WrongAll, judgement: f25WJudge, stats: f25WStats, today: '2026-12-28', slice: PACK.slice });
check('F4a 25 道全答错：attempts=25 wrong=25 pending=25 → 需回炉/KEEP_RELEARN，题级 25 题全部需回炉',
  f25WStats.attempts === 25 && f25WStats.wrong === 25 && f25WStats.relearnPending === 25 && f25WJudge.state === '需回炉' && f25WJudge.reasonCode === 'KEEP_RELEARN' &&
  f25WQs.pendingCount === 25 && f25WQs.passedCount === 0 && f25WQs.pending.every((q) => f25WQs.questions[q].state === '需回炉'),
  f25WJudge.detail);
check('F4b 25 道全错→12-28 dueQueue：1 项 SX-4-4-relearn（R2_RELEARN），questionIds=全 25 道，minutes=20，DQ_HAS_RELEARN',
  f25WDq.items.length === 1 && f25WDq.items[0].taskId === 'SX-4-4-relearn' && f25WDq.items[0].reasonCode === 'R2_RELEARN' &&
  eq(f25WDq.items[0].questionIds, p25ExpectedIds) && f25WDq.items[0].minutes === 20 && eq(f25WDq.items[0].title, '回炉：重做 25 道客观错题（自动判分）') && f25WDq.reasonCode === DUE_REASON.HAS_RELEARN,
  'questionIds=' + (f25WDq.items[0] ? f25WDq.items[0].questionIds.length : 0) + '，minutes=' + (f25WDq.items[0] ? f25WDq.items[0].minutes : 'n/a') + '，' + f25WDq.reasonCode);

/* F5 25 道错 1 题（001）→ 12-28 R2 题号贯通 → 回炉答对 → 已过关 → 1/3/7/14 → 12-31 R1 → 复测再错 006 重开 */
const f25Day1 = p25Items.map((x, i) => p25Evt('evt_f25_d1_' + String(i + 1).padStart(2, '0'), x.id, x.id !== 'candidate-SX44-001', '2026-12-27T12:' + String(i).padStart(2, '0') + ':00+08:00'));
const f25D1Stats = statsOf(f25Day1);
const f25D1Judge = judgeOf(f25D1Stats);
const f25D1Qs = questionStates(f25Day1, UNIT);
const f25D1Dq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25Day1, judgement: f25D1Judge, stats: f25D1Stats, today: '2026-12-28', slice: PACK.slice });
const f25D1Plan = proposeNextDayPlan({ wb: WB, pack: PACK, events: f25Day1, today: '2026-12-28', minutes: 120, energy: 'mid' });
check('F5a 25 道答错 1 题（candidate-SX44-001）：attempts=25 correct=24 ratio=96% pending=1 → 需回炉，passedAt 空，仅 q001 需回炉',
  f25D1Stats.attempts === 25 && f25D1Stats.correct === 24 && f25D1Stats.relearnPending === 1 && f25D1Judge.state === '需回炉' && !f25D1Stats.passedAt &&
  f25D1Qs.pendingCount === 1 && f25D1Qs.pending[0] === 'candidate-SX44-001' && f25D1Qs.passedCount === 24,
  f25D1Judge.detail + ' / passedAt="' + f25D1Stats.passedAt + '"');
check('F5b 12-28 题号贯通（无夹具）：dueQueue 1 项 SX-4-4-relearn R2 带 [candidate-SX44-001] minutes=5 DQ_HAS_RELEARN；候选次日计划首项为同一任务，仅 1 件',
  f25D1Dq.items.length === 1 && f25D1Dq.items[0].taskId === 'SX-4-4-relearn' && f25D1Dq.items[0].reasonCode === 'R2_RELEARN' &&
  eq(f25D1Dq.items[0].questionIds, ['candidate-SX44-001']) && f25D1Dq.items[0].minutes === 5 && f25D1Dq.reasonCode === DUE_REASON.HAS_RELEARN &&
  f25D1Plan.items.length === 1 && f25D1Plan.items[0].taskId === 'SX-4-4-relearn' && eq(f25D1Plan.items[0].questionIds, ['candidate-SX44-001']),
  f25D1Dq.reasonCode + ' / ' + JSON.stringify(f25D1Dq.items[0] && f25D1Dq.items[0].questionIds));

const f25RelearnEv = p25Evt('evt_f25_r1', 'candidate-SX44-001', true, '2026-12-28T09:30:00+08:00', 'relearn');
const f25Day2 = f25Day1.concat([f25RelearnEv]);
const f25D2Stats = statsOf(f25Day2);
const f25D2Judge = judgeOf(f25D2Stats);
const f25D2Qs = questionStates(f25Day2, UNIT);
const f25D2Dq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25Day2, judgement: f25D2Judge, stats: f25D2Stats, today: '2026-12-28', slice: PACK.slice });
const f25D2Rq = WB.ReviewEngine.buildQueue({ mastery: { [UNIT]: { state: f25D2Judge.state, passedAt: f25D2Stats.passedAt } }, events: f25Day2, today: '2026-12-28', itemStatus: null });
const f25D2Entry = f25D2Rq.reviewQueue[0] || null;
check('F5c 12-28 回炉 q001 答对（mode=relearn）→ 25/25 已过关/PASS_OBJECTIVE，passedAt=2026-12-28，q001 clearedCount=1，pending=0',
  f25D2Stats.attempts === 25 && f25D2Stats.correct === 25 && f25D2Stats.relearnPending === 0 && f25D2Judge.state === '已过关' && f25D2Judge.reasonCode === 'PASS_OBJECTIVE' &&
  f25D2Stats.passedAt === '2026-12-28' && f25D2Qs.questions['candidate-SX44-001'].state === '已过关' && f25D2Qs.questions['candidate-SX44-001'].clearedCount === 1 && f25D2Qs.pendingCount === 0,
  f25D2Judge.detail + ' / passedAt=' + f25D2Stats.passedAt + ' / cleared=' + f25D2Qs.questions['candidate-SX44-001'].clearedCount);
check('F5d 回炉通过当日 dueQueue 空且 reason=DQ_EMPTY_WAITING_INTERVAL，nextDue=2026-12-31（现引擎首档跳过 +1 天，G-07 于 25 道候选复现）；候选 1/3/7/14=12-29/01-01/01-08/01-22',
  f25D2Dq.items.length === 0 && f25D2Dq.reasonCode === DUE_REASON.EMPTY_WAITING && f25D2Dq.nextDue === '2026-12-31' && !!f25D2Entry && f25D2Entry.due === '2026-12-31' && f25D2Entry.intervalIndex === 1 &&
  eq(intervalScheduleFromPass('2026-12-28').map((x) => x.due), ['2026-12-29', '2027-01-01', '2027-01-08', '2027-01-22']),
  f25D2Dq.reasonCode + ' / nextDue=' + f25D2Dq.nextDue + ' / entry=' + JSON.stringify(f25D2Entry));
const f25D31Dq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25Day2, judgement: f25D2Judge, stats: f25D2Stats, today: '2026-12-31', slice: PACK.slice });
const f25D31Plan = proposeNextDayPlan({ wb: WB, pack: PACK, events: f25Day2, today: '2026-12-31', minutes: 120, energy: 'mid' });
check('F5e 12-31 到期日（现引擎口径）：dueQueue 1 项 SX-4-4-review R1_DUE_REVIEW，DQ_HAS_DUE_REVIEW；候选次日计划首项=R1',
  f25D31Dq.items.length === 1 && f25D31Dq.items[0].taskId === 'SX-4-4-review' && f25D31Dq.items[0].reasonCode === 'R1_DUE_REVIEW' && f25D31Dq.reasonCode === DUE_REASON.HAS_DUE_REVIEW &&
  f25D31Plan.items.length === 1 && f25D31Plan.items[0].reasonCode === 'R1_DUE_REVIEW',
  f25D31Dq.reasonCode + ' / ' + JSON.stringify(f25D31Dq.items.map((it) => it.taskId + ':' + it.reasonCode)));

const f25ReviewWrong = p25Evt('evt_f25_rw_006', 'candidate-SX44-006', false, '2026-12-31T10:00:00+08:00', 'review');
const f25DayReWrong = f25Day2.concat([f25ReviewWrong]);
const f25RwStats = statsOf(f25DayReWrong);
const f25RwJudge = judgeOf(f25RwStats);
const f25RwQs = questionStates(f25DayReWrong, UNIT);
const f25RwDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25DayReWrong, judgement: f25RwJudge, stats: f25RwStats, today: '2026-12-31', slice: PACK.slice });
check('F5f 过关后 12-31 复测再错（candidate-SX44-006, mode=review）→ 需回炉、q006 reopenedCount=1，dueQueue R2 questionIds=[candidate-SX44-006]，DQ_HAS_RELEARN',
  f25RwJudge.state === '需回炉' && f25RwStats.relearnPending === 1 && f25RwQs.questions['candidate-SX44-006'].state === '需回炉' && f25RwQs.questions['candidate-SX44-006'].reopenedCount === 1 &&
  f25RwDq.items.length === 1 && f25RwDq.items[0].reasonCode === 'R2_RELEARN' && eq(f25RwDq.items[0].questionIds, ['candidate-SX44-006']) && f25RwDq.reasonCode === DUE_REASON.HAS_RELEARN,
  f25RwJudge.detail + ' / reopened=' + f25RwQs.questions['candidate-SX44-006'].reopenedCount);

/* F6 25 道全自评 → 不进回炉、不写已过关；25 道全错后追加全自评也清不掉回炉 */
const f25Self = p25Ids.map((qid, i) => ({
  id: 'evt_f25_self_' + String(i + 1).padStart(2, '0'), ts: '2026-12-27T09:' + String(i).padStart(2, '0') + ':00+08:00', kind: 'quiz_attempt',
  refs: { questionId: qid, subject: 'SX', secId: UNIT, typeId: p25TypeOf[qid] || 'SX-4-4-T1', unitId: UNIT },
  value: { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true }
}));
const f25SelfStats = statsOf(f25Self);
const f25SelfJudge = judgeOf(f25SelfStats);
const f25SelfQs = questionStates(f25Self, UNIT);
const f25SelfDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25Self, judgement: f25SelfJudge, stats: f25SelfStats, today: '2026-12-28', slice: PACK.slice });
const f25SelfPlan = proposeNextDayPlan({ wb: WB, pack: PACK, events: f25Self, today: '2026-12-28', minutes: 120, energy: 'mid' });
check('F6a 25 道全自评：attempts=0 selfCount=25、未学/EVIDENCE_MISSING、passedAt 空、题级 total=0/pending=0、dueQueue DQ_EMPTY_SELF_ONLY、次日仅 1 件 objective-check（R3）',
  f25SelfStats.attempts === 0 && f25SelfStats.selfCount === 25 && f25SelfJudge.state === '未学' && f25SelfJudge.reasonCode === 'EVIDENCE_MISSING' && !f25SelfStats.passedAt &&
  f25SelfQs.total === 0 && f25SelfQs.pendingCount === 0 && f25SelfDq.items.length === 0 && f25SelfDq.reasonCode === DUE_REASON.EMPTY_SELF_ONLY &&
  f25SelfPlan.items.length === 1 && f25SelfPlan.items[0].taskId === 'SX-4-4-objective-check' && f25SelfPlan.items[0].reasonCode === 'R3_NEXT_STEP',
  f25SelfJudge.detail + ' / ' + f25SelfDq.reasonCode + ' / ' + JSON.stringify(f25SelfPlan.items.map((it) => it.taskId + ':' + it.reasonCode)));

const f25WrongPlusSelf = f25WrongAll.concat(p25Ids.map((qid, i) => ({
  id: 'evt_f25_self_after_' + String(i + 1).padStart(2, '0'), ts: '2026-12-28T08:' + String(i).padStart(2, '0') + ':00+08:00', kind: 'quiz_attempt',
  refs: { questionId: qid, subject: 'SX', secId: UNIT, typeId: p25TypeOf[qid] || 'SX-4-4-T1', unitId: UNIT },
  value: { correct: null, result: 'self', selfVerdict: 'pass', mode: 'follow', self: true }
})));
const f25WsStats = statsOf(f25WrongPlusSelf);
const f25WsJudge = judgeOf(f25WsStats);
const f25WsQs = questionStates(f25WrongPlusSelf, UNIT);
const f25WsDq = deriveDueQueue({ wb: WB, unitId: UNIT, events: f25WrongPlusSelf, judgement: f25WsJudge, stats: f25WsStats, today: '2026-12-28', slice: PACK.slice });
check('F6b 25 道全错后追加 25 条自评 pass：selfCount=25 但 pending 仍 25、dueQueue 仍 R2 全 25 题号（自评清不掉回炉）',
  f25WsStats.selfCount === 25 && f25WsStats.relearnPending === 25 && f25WsQs.pendingCount === 25 && f25WsJudge.state === '需回炉' &&
  f25WsDq.items.length === 1 && f25WsDq.items[0].reasonCode === 'R2_RELEARN' && eq(f25WsDq.items[0].questionIds, p25ExpectedIds) && f25WsDq.reasonCode === DUE_REASON.HAS_RELEARN,
  'selfCount=' + f25WsStats.selfCount + ' pending=' + f25WsQs.pendingCount + ' / ' + f25WsDq.reasonCode);

/* ================= H. 第四棒·G-04 多单元 R4_NEW_UNIT（P-208 v0.1 示例 + P-201 v0.1 映射） ================= */
const legacySnapshot = results.slice();
const legacyAllOk = legacySnapshot.length === 80 && legacySnapshot.every((r) => r.ok);
const P208_V01_EXAMPLE = path.join(RECEIPTS_DIR, 'P-208', 'stage-pack.example.v0.1.json');
const PACK2 = readJson(P208_V01_EXAMPLE);
const PACK2_BEFORE = JSON.stringify(PACK2);

/* H1 单 slice 等待期（现产品包 PACK 无 nextUnit）→ 维持空计划与 NO_NEXT_UNIT_SINGLE_SLICE */
const h1 = candPassed;
check('H1 单 slice 等待期：items=[]、noNextReason=NO_NEXT_UNIT_SINGLE_SLICE、nextUnitId=""、deferred=[]',
  !PACK.nextUnit && Array.isArray(h1.items) && h1.items.length === 0 && h1.noNextReason === 'NO_NEXT_UNIT_SINGLE_SLICE' && h1.nextUnitId === '' && Array.isArray(h1.deferred) && h1.deferred.length === 0,
  'items=' + JSON.stringify(h1.items.map((it) => it.taskId)) + ' / noNextReason=' + h1.noNextReason + ' / deferred=' + (h1.deferred || []).length);

/* H2 两单元等待期（P-208 v0.1 示例：slice=SX-4-4、nextUnit=SX-4-5；f25Day2=12-28 回炉通过已过关、12-31 才到期）→ R4 1 件 */
const h2 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-28', minutes: 25, energy: 'mid' });
const h2Item = h2.items[0] || {};
check('H2 两单元等待期（P-208 v0.1 示例）：1 件 SX-4-5-read，kind=new-unit、R4_NEW_UNIT、minutes=10、source=phasePack、nextUnitId=SX-4-5、noNextReason=""',
  PACK2.schema === 'workbench/stage-pack/v0.1' && PACK2.slice.unitId === 'SX-4-4' && PACK2.nextUnit && PACK2.nextUnit.unitId === 'SX-4-5' && PACK2.nextUnit.firstTask && PACK2.nextUnit.firstTask.taskId === 'SX-4-5-read' &&
  h2.judgement.state === '已过关' && h2.judgement.reasonCode === 'PASS_OBJECTIVE' && h2.dueQueue.items.length === 0 && h2.dueQueue.reasonCode === DUE_REASON.EMPTY_WAITING &&
  h2.items.length === 1 && h2Item.taskId === 'SX-4-5-read' && h2Item.unitId === 'SX-4-5' && h2Item.kind === 'new-unit' && h2Item.reasonCode === 'R4_NEW_UNIT' &&
  h2Item.minutes === 10 && h2Item.source === 'phasePack' && h2Item.title === PACK2.nextUnit.firstTask.title && /待 P-402 内容确认/.test(h2Item.title) &&
  h2.nextUnitId === 'SX-4-5' && h2.noNextReason === '' && Array.isArray(h2.deferred) && h2.deferred.length === 0 && h2.capacityMin === 25,
  JSON.stringify({ items: h2.items.map((it) => ({ taskId: it.taskId, unitId: it.unitId, kind: it.kind, reasonCode: it.reasonCode, minutes: it.minutes, source: it.source, title: it.title })), nextUnitId: h2.nextUnitId, noNextReason: h2.noNextReason, dq: h2.dueQueue.reasonCode, nextDue: h2.dueQueue.nextDue }));

/* H2b R4 无副作用：不改当前节掌握、不写回阶段包、不进 dueQueue、不写错题本（题级状态不变） */
const h2PackAfter = JSON.stringify(PACK2);
const h2Qs = questionStates(f25Day2, UNIT);
const h2DqCheck = deriveDueQueue({ wb: WB, unitId: 'SX-4-4', events: f25Day2, judgement: f25D2Judge, stats: f25D2Stats, today: '2026-12-28', slice: PACK2.slice });
check('H2b R4 无副作用：PACK2 未被改写、dueQueue 仍空且无 R4 条目（DQ_EMPTY_WAITING_INTERVAL）、题级 pending=0/25 已过关不变',
  h2PackAfter === PACK2_BEFORE && h2DqCheck.items.length === 0 && h2DqCheck.reasonCode === DUE_REASON.EMPTY_WAITING &&
  h2.dueQueue.items.length === 0 && h2.dueQueue.reasonCode === DUE_REASON.EMPTY_WAITING && h2.dueQueue.pendingQuestionIds.length === 0 &&
  h2Qs.pendingCount === 0 && h2Qs.passedCount === 25 && h2Qs.questions['candidate-SX44-001'].state === '已过关' && h2.judgement.state === '已过关',
  'packSame=' + (h2PackAfter === PACK2_BEFORE) + ' / dq=' + h2DqCheck.reasonCode + ' / pending=' + h2Qs.pendingCount);

/* H3 12-28 错 1 题（两单元）→ 只出 R2，不出 R4 */
const h3 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day1, today: '2026-12-28', minutes: 25, energy: 'mid' });
check('H3 12-28 错 1 题（两单元）：只出 R2 回炉 SX-4-4-relearn（questionIds=[candidate-SX44-001]），不出 R4',
  h3.judgement.state === '需回炉' && h3.items.length === 1 && h3.items[0].reasonCode === 'R2_RELEARN' && h3.items[0].taskId === 'SX-4-4-relearn' &&
  eq(h3.items[0].questionIds, ['candidate-SX44-001']) && h3.items.every((it) => it.reasonCode !== 'R4_NEW_UNIT') && h3.deferred.length === 0 && h3.nextUnitId === '',
  JSON.stringify({ items: h3.items.map((it) => it.taskId + ':' + it.reasonCode), nextUnitId: h3.nextUnitId, deferred: h3.deferred.length }));

/* H4 12-31 到期（两单元）→ 只出 R1，不出 R4 */
const h4 = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-31', minutes: 25, energy: 'mid' });
check('H4 12-31 到期（两单元）：只出 R1 到期复习 SX-4-4-review，不出 R4',
  h4.judgement.state === '已过关' && h4.dueQueue.items.length === 1 && h4.dueQueue.reasonCode === DUE_REASON.HAS_DUE_REVIEW &&
  h4.items.length === 1 && h4.items[0].reasonCode === 'R1_DUE_REVIEW' && h4.items[0].taskId === 'SX-4-4-review' &&
  h4.items.every((it) => it.reasonCode !== 'R4_NEW_UNIT') && h4.deferred.length === 0 && h4.nextUnitId === '',
  JSON.stringify({ items: h4.items.map((it) => it.taskId + ':' + it.reasonCode), dq: h4.dueQueue.reasonCode, nextUnitId: h4.nextUnitId }));

/* H4b STALE（两单元，间隔走完 >14 天未复测）→ 仍优先 R1，不出 R4 */
const h4s = proposeNextDayPlan({ wb: WB, pack: PACK2, events: evR3, today: '2027-02-15', minutes: 25, energy: 'mid' });
check('H4b STALE（两单元）：仍优先 R1 到期监控 SX-4-4-review（stale=true），不出 R4',
  h4s.judgement.reasonCode === 'STALE' && h4s.items.length === 1 && h4s.items[0].reasonCode === 'R1_DUE_REVIEW' && h4s.items[0].taskId === 'SX-4-4-review' && h4s.items[0].stale === true &&
  h4s.items.every((it) => it.reasonCode !== 'R4_NEW_UNIT') && h4s.deferred.length === 0 && h4s.nextUnitId === '',
  JSON.stringify({ judgement: h4s.judgement.state + '/' + h4s.judgement.reasonCode, items: h4s.items.map((it) => it.taskId + ':' + it.reasonCode + ':stale=' + !!it.stale), nextUnitId: h4s.nextUnitId }));

/* H5 两单元映射 todayPlan（P-201 v0.1）：R4 → reasonCode=R4 / source=phasePack；与 R1 项 taskId 不重复且同 taskId 去重 */
const h5R4Map = toTodayPlanItems(h2.items);
const h5R1Map = toTodayPlanItems(h4.items);
const h5Combined = toTodayPlanItems([].concat(h4.items, h2.items, h2.items));
const h5R4 = h5R4Map[0] || {};
const h5R1 = h5R1Map[0] || {};
check('H5 两单元映射 todayPlan：R4 项 reasonCode=R4、source=phasePack、taskId=SX-4-5-read；R1 项 reasonCode=R1、source=dueQueue、taskId=SX-4-4-review；两者 taskId 不重复且同 taskId 去重',
  h5R4Map.length === 1 && h5R4.taskId === 'SX-4-5-read' && h5R4.unitId === 'SX-4-5' && h5R4.reasonCode === 'R4' && h5R4.source === 'phasePack' && h5R4.minutes === 10 && /待 P-402 内容确认/.test(h5R4.title) &&
  h5R1Map.length === 1 && h5R1.taskId === 'SX-4-4-review' && h5R1.reasonCode === 'R1' && h5R1.source === 'dueQueue' &&
  h5R4.taskId !== h5R1.taskId && h5Combined.length === 2 && eq(h5Combined.map((x) => x.taskId).sort(), ['SX-4-4-review', 'SX-4-5-read']) &&
  h5Combined.some((x) => x.taskId === 'SX-4-5-read' && x.reasonCode === 'R4' && x.source === 'phasePack') &&
  h5Combined.filter((x) => x.taskId === 'SX-4-5-read').length === 1,
  JSON.stringify({ r4: h5R4, r1: h5R1, combined: h5Combined.map((x) => x.taskId + ':' + x.reasonCode + ':' + x.source) }));

/* H5b 容量不足：capacityMin=5 < 单件 R4 10min → deferred 标 CAPACITY，不套用单件 R1 的 overflow:true 例外 */
const h5Cap = proposeNextDayPlan({ wb: WB, pack: PACK2, events: f25Day2, today: '2026-12-28', minutes: 5, energy: 'mid', capacityMin: 5 });
const h5CapDef = h5Cap.deferred[0] || {};
check('H5b 容量不足（capacityMin=5 < R4 10min）：R4 进 deferred 标 deferredReason=CAPACITY、items=[]、无 overflow:true、nextUnitId 仍=SX-4-5',
  h5Cap.capacityMin === 5 && h5Cap.judgement.state === '已过关' && h5Cap.dueQueue.items.length === 0 &&
  h5Cap.items.length === 0 && Array.isArray(h5Cap.deferred) && h5Cap.deferred.length === 1 &&
  h5CapDef.taskId === 'SX-4-5-read' && h5CapDef.unitId === 'SX-4-5' && h5CapDef.reasonCode === 'R4_NEW_UNIT' && h5CapDef.minutes === 10 && h5CapDef.deferredReason === 'CAPACITY' && h5CapDef.source === 'phasePack' &&
  h5CapDef.overflow !== true && h5Cap.items.concat(h5Cap.deferred).every((it) => it.overflow !== true) && h5Cap.nextUnitId === 'SX-4-5' && h5Cap.noNextReason === '',
  JSON.stringify({ cap: h5Cap.capacityMin, items: h5Cap.items, deferred: h5Cap.deferred.map((x) => ({ taskId: x.taskId, deferredReason: x.deferredReason, overflow: x.overflow })), nextUnitId: h5Cap.nextUnitId }));

/* H6 原 A—F 段 80/80 不回归 */
check('H6 原 A—F 段 80/80 不回归（H 段前快照 80 条全部 PASS）', legacyAllOk && legacySnapshot.length === 80 && legacySnapshot.every((r) => r.ok),
  'legacy=' + legacySnapshot.filter((r) => r.ok).length + '/' + legacySnapshot.length);

/* ================= G. 第六棒：P-203 G6 严格门槛 + 旧记录一次性迁移 + 空窗日 emptyState ================= */
const g6Base = { id: 'evt_g6_ok', ts: '2026-12-27T10:00:00+08:00', kind: 'quiz_attempt', refs: { questionId: 'g6-q1', unitId: UNIT, evidenceMode: 'auto' }, value: { correct: true, result: 'correct', self: false, mode: 'practice' } };
const g6LegacyA = objEv('evt_g6_legacy_a', 'g6-q2', false, '2026-12-27T10:01:00+08:00');
const g6LegacyB = { id: 'evt_g6_legacy_b', ts: '2026-12-27T10:02:00+08:00', kind: 'objective_attempt', refs: { questionId: 'g6-q3', unitId: UNIT }, value: { correct: true, result: 'correct', self: false, evidenceMode: 'auto', mode: 'practice' } };
const g6NoMode = { id: 'evt_g6_nomode', ts: '2026-12-27T10:03:00+08:00', kind: 'quiz_attempt', refs: { questionId: 'g6-q4', unitId: UNIT }, value: { correct: true, result: 'correct', self: false, mode: 'practice' } };
const g6MissingSelf = { id: 'evt_g6_noself', ts: '2026-12-27T10:04:00+08:00', kind: 'quiz_attempt', refs: { questionId: 'g6-q5', unitId: UNIT, evidenceMode: 'auto' }, value: { correct: true, result: 'correct', mode: 'practice' } };
const g6LegacyBNoMode = { id: 'evt_g6_legacy_b_nomode', ts: '2026-12-27T10:05:00+08:00', kind: 'objective_attempt', refs: { questionId: 'g6-q6', unitId: UNIT }, value: { correct: true, result: 'correct', mode: 'practice' } };

check('G1 P-203 G6 严格门槛：canonical quiz_attempt+refs.questionId+refs.evidenceMode=auto+value.self=false 通过；kind=objective_attempt/缺 mode/缺 qid/缺 self/self=true 全部拒绝',
  isG6ObjectiveAttempt(g6Base) === true && isObjectiveAttempt(g6Base) === true &&
  isG6ObjectiveAttempt({ ...g6Base, kind: 'objective_attempt' }) === false && isObjectiveAttempt({ ...g6Base, kind: 'objective_attempt' }) === false &&
  isG6ObjectiveAttempt(g6NoMode) === false && isG6ObjectiveAttempt(g6MissingSelf) === false &&
  isG6ObjectiveAttempt({ ...g6Base, refs: { ...g6Base.refs, questionId: '' } }) === false &&
  isG6ObjectiveAttempt({ ...g6Base, refs: { ...g6Base.refs, evidenceMode: 'self' } }) === false &&
  isG6ObjectiveAttempt({ ...g6Base, refs: { ...g6Base.refs, evidenceMode: 'none' } }) === false &&
  isG6ObjectiveAttempt({ ...g6Base, value: { ...g6Base.value, self: true } }) === false,
  'G6 strict only; no wide fallback');

check('G2 旧 shape A（quiz_attempt + value.evidenceMode=auto + value.self=false + refs 无 mode）一次性迁移：accepted/migrated、归一后 refs.evidenceMode=auto 且通过 G6、原事件不被改写',
  normalizeAttemptForRead(g6LegacyA).accepted === true && normalizeAttemptForRead(g6LegacyA).migrated === true && normalizeAttemptForRead(g6LegacyA).shape === LEGACY_ATTEMPT_SHAPE.QUIZ_VALUE_MODE &&
  normalizeAttemptForRead(g6LegacyA).event.refs.evidenceMode === 'auto' && normalizeAttemptForRead(g6LegacyA).event.refs.questionId === 'g6-q2' && normalizeAttemptForRead(g6LegacyA).event.value.self === false &&
  isG6ObjectiveAttempt(normalizeAttemptForRead(g6LegacyA).event) === true && isObjectiveAttempt(g6LegacyA) === false && g6LegacyA.refs.evidenceMode === undefined,
  JSON.stringify({ shape: normalizeAttemptForRead(g6LegacyA).shape, reason: normalizeAttemptForRead(g6LegacyA).reason, origRefs: g6LegacyA.refs }));

check('G3 旧 shape B（kind=objective_attempt + 显式 evidenceMode=auto）迁移：归一为 quiz_attempt + refs.questionId + refs.evidenceMode=auto + value.self=false，且通过 G6；原事件不被改写',
  normalizeAttemptForRead(g6LegacyB).accepted === true && normalizeAttemptForRead(g6LegacyB).migrated === true && normalizeAttemptForRead(g6LegacyB).shape === LEGACY_ATTEMPT_SHAPE.OBJECTIVE_KIND &&
  normalizeAttemptForRead(g6LegacyB).event.kind === 'quiz_attempt' && normalizeAttemptForRead(g6LegacyB).event.refs.evidenceMode === 'auto' && normalizeAttemptForRead(g6LegacyB).event.value.self === false &&
  isG6ObjectiveAttempt(normalizeAttemptForRead(g6LegacyB).event) === true && g6LegacyB.kind === 'objective_attempt',
  JSON.stringify({ shape: normalizeAttemptForRead(g6LegacyB).shape, eventKind: normalizeAttemptForRead(g6LegacyB).event && normalizeAttemptForRead(g6LegacyB).event.kind }));

check('G4 宽门槛记录不再默许：缺 evidenceMode（quiz_attempt/objective_attempt）、缺 self、self=true、refs.evidenceMode=self/none、缺 questionId、旧形状缺布尔判定 → 一律拒绝且 objectiveAttempts=0',
  normalizeAttemptForRead(g6NoMode).accepted === false && normalizeAttemptForRead(g6NoMode).reason === LEGACY_REJECT.MISSING_EVIDENCE_MODE &&
  normalizeAttemptForRead(g6MissingSelf).accepted === false && normalizeAttemptForRead(g6MissingSelf).reason === LEGACY_REJECT.SELF_NOT_FALSE &&
  normalizeAttemptForRead(g6LegacyBNoMode).accepted === false && normalizeAttemptForRead(g6LegacyBNoMode).reason === LEGACY_REJECT.MISSING_EVIDENCE_MODE &&
  normalizeAttemptForRead({ ...g6Base, refs: { ...g6Base.refs, evidenceMode: 'self' } }).accepted === false &&
  normalizeAttemptForRead({ ...g6Base, refs: { ...g6Base.refs, evidenceMode: 'none' } }).accepted === false &&
  normalizeAttemptForRead({ ...g6Base, value: { ...g6Base.value, self: true } }).accepted === false &&
  normalizeAttemptForRead({ ...g6Base, refs: { ...g6Base.refs, questionId: '   ' } }).accepted === false &&
  normalizeAttemptForRead({ ...g6LegacyA, value: { evidenceMode: 'auto', self: false, mode: 'practice' } }).accepted === false &&
  normalizeAttemptForRead({ ...g6LegacyA, value: { evidenceMode: 'auto', self: false, mode: 'practice' } }).reason === LEGACY_REJECT.MISSING_VERDICT &&
  objectiveAttempts([g6NoMode, g6MissingSelf, g6LegacyBNoMode, { ...g6Base, refs: { ...g6Base.refs, evidenceMode: 'self' } }], UNIT).length === 0 &&
  questionStates([g6NoMode, g6MissingSelf, g6LegacyBNoMode], UNIT).total === 0,
  JSON.stringify({ noMode: normalizeAttemptForRead(g6NoMode).reason, noSelf: normalizeAttemptForRead(g6MissingSelf).reason, legacyBNoMode: normalizeAttemptForRead(g6LegacyBNoMode).reason, noVerdict: normalizeAttemptForRead({ ...g6LegacyA, value: { evidenceMode: 'auto', self: false, mode: 'practice' } }).reason }));

check('G5 兼容与计数：canonical G6 + 旧 shape A + 旧 shape B 混合 → objectiveAttempts 3 条（q1/q2/q3），宽门槛/自评不计；原旧 objEv 夹具仍由迁移层计入（89/89 基线不回退）',
  objectiveAttempts([g6Base, g6LegacyA, g6LegacyB, g6NoMode, selfEv('evt_g6_self', '2026-12-27T10:06:00+08:00')], UNIT).length === 3 &&
  eq(objectiveAttempts([g6Base, g6LegacyA, g6LegacyB], UNIT).map((a) => a.qid), ['g6-q1', 'g6-q2', 'g6-q3']) &&
  objectiveAttempts([g6LegacyA], UNIT).length === 1 && objectiveAttempts([g6LegacyA], UNIT)[0].wrong === true &&
  attemptVerdict(g6LegacyA) === 'wrong' && attemptVerdict(g6NoMode) === '' && attemptVerdict(g6Base) === 'correct',
  JSON.stringify(objectiveAttempts([g6Base, g6LegacyA, g6LegacyB], UNIT).map((a) => a.qid + ':' + a.ok)));

/* 空窗日 emptyState 候选映射与 deferredReason/overflow 语义（第六棒） */
const h1Today = toTodayPlan(h1, { date: '2026-12-28', capacityMin: 25, subjectName: '数学', sliceTitle: PACK.slice.title, source: { id: PACK.id, version: PACK.version } });
const h5CapToday = toTodayPlan(h5Cap, { date: '2026-12-28', capacityMin: 5, subjectName: '数学', sliceTitle: PACK2.slice.title, source: { id: PACK2.id, version: PACK2.version } });
check('G6 空窗日 H1：toTodayPlan 输出 items=[]/deferred=[]/emptyState.reason=NO_NEXT_UNIT_SINGLE_SLICE（由 noNextReason 映射）、title/message 非空、nextStep 可选；合法枚举 3 项',
  h1Today.items.length === 0 && h1Today.deferred.length === 0 && h1Today.emptyState && h1Today.emptyState.reason === 'NO_NEXT_UNIT_SINGLE_SLICE' && h1Today.emptyState.reason === h1.noNextReason &&
  typeof h1Today.emptyState.title === 'string' && h1Today.emptyState.title.trim().length > 0 && typeof h1Today.emptyState.message === 'string' && h1Today.emptyState.message.trim().length > 0 &&
  (h1Today.emptyState.nextStep === undefined || (typeof h1Today.emptyState.nextStep === 'string' && h1Today.emptyState.nextStep.trim().length > 0)) &&
  eq([...EMPTY_STATE_REASONS].sort(), ['ALL_DONE', 'NO_ELIGIBLE_TASK', 'NO_NEXT_UNIT_SINGLE_SLICE']),
  JSON.stringify({ noNextReason: h1.noNextReason, emptyState: h1Today.emptyState }));

check('G7 全顺延日 H5b：toTodayPlan 保留 deferred 项 deferredReason=CAPACITY、不套/不泄漏 overflow:true，且不产 emptyState（deferred 非空）',
  h5CapToday.items.length === 0 && h5CapToday.deferred.length === 1 && h5CapToday.deferred[0].deferredReason === 'CAPACITY' && h5CapToday.deferred[0].reasonCode === 'R4' && h5CapToday.deferred[0].source === 'phasePack' &&
  h5CapToday.deferred[0].overflow === undefined && h5CapToday.emptyState === undefined &&
  toTodayPlanItems(h5Cap.deferred).length === 1 && toTodayPlanItems(h5Cap.deferred)[0].deferredReason === 'CAPACITY' && toTodayPlanItems(h5Cap.deferred)[0].overflow === undefined,
  JSON.stringify({ h5CapToday, mappedDeferred: toTodayPlanItems(h5Cap.deferred) }));

check('G8 overflow 语义：单件 R1 带 overflow:true 保留（唯一例外）；R4/R2 或 deferred 项带 overflow:true 不泄漏到 todayPlan 项；deferredReason 不丢失',
  toTodayPlanItems([{ taskId: 'r1-only', unitId: UNIT, title: '到期复习', reasonCode: 'R1_DUE_REVIEW', minutes: 10, overflow: true }])[0].overflow === true &&
  toTodayPlanItems([{ taskId: 'r4-x', unitId: 'SX-4-5', title: '起步', reasonCode: 'R4_NEW_UNIT', minutes: 10, overflow: true }])[0].overflow === undefined &&
  toTodayPlanItems([{ taskId: 'r1-def', unitId: UNIT, title: '到期复习', reasonCode: 'R1_DUE_REVIEW', minutes: 10, overflow: true, deferredReason: 'CAPACITY' }])[0].overflow === undefined &&
  toTodayPlanItems([{ taskId: 'r1-def', unitId: UNIT, title: '到期复习', reasonCode: 'R1_DUE_REVIEW', minutes: 10, overflow: true, deferredReason: 'CAPACITY' }])[0].deferredReason === 'CAPACITY' &&
  toTodayPlanItems([{ taskId: 'r2-x', unitId: UNIT, title: '回炉', reasonCode: 'R2_RELEARN', minutes: 5, overflow: true }])[0].overflow === undefined,
  'single R1 overflow kept only when not deferred; deferredReason preserved');

check('G9 空窗日 only：非空窗日（H2/H4/H5b）不产 emptyState；空窗日才产 emptyState；空窗日三处视图 total=0/pending=0/dueCount=0（不塞假任务、不记失败）',
  toTodayPlan(h2, { date: '2026-12-28', capacityMin: 25, subjectName: '数学', sliceTitle: PACK2.slice.title, source: { id: PACK2.id, version: PACK2.version } }).emptyState === undefined &&
  toTodayPlan(h4, { date: '2026-12-31', capacityMin: 25, subjectName: '数学', sliceTitle: PACK2.slice.title, source: { id: PACK2.id, version: PACK2.version } }).emptyState === undefined &&
  h5CapToday.emptyState === undefined && !!h1Today.emptyState &&
  h1Today.items.filter((it) => it.done === true).length === 0 && h1Today.items.length === 0 && h1Today.deferred.length === 0,
  'emptyState only when items=[] && deferred=[]');

/* ================= 汇总输出 ================= */
const failed = results.filter((r) => !r.ok);
results.forEach((r) => console.log((r.ok ? 'PASS' : 'FAIL') + ' | ' + r.name + (r.detail ? ' | ' + String(r.detail).slice(0, 220) : '')));
const summary = {
  schema: 'shouzhong/p204-check-relearn-path/v1',
  at: new Date().toISOString(),
  passed: results.length - failed.length,
  failed: failed.length,
  total: results.length,
  realNextDay: { evidence: '待核：未取到真实次日证据', realMaxDay: realMaxDay || '', realLatestWrite: realLatestWrite || '', realWriteOn1228: realWriteOn1228 },
  keyObserved: {
    injectedNextDayItems: origNextItems,
    injectedNextDaySection: orig.evidence.nextDayPreview.section,
    injectedNextDayDue: orig.evidence.nextDayPreview.due,
    pureReplay1228: { items: plan28.items.map((it) => it.taskId + ':' + it.reasonCode), judgement: plan28.judgement.state + '/' + plan28.judgement.reasonCode, stats: { attempts: plan28.judgement.stats.attempts, selfCount: plan28.judgement.stats.selfCount } },
    controlledNextDayItems: controlled ? controlled.evidence.controlledNextDay.plan.items.map((it) => it.taskId + ':' + it.reasonCode) : [],
    relearnPassCurrentDue: rq3entry ? rq3entry.due : '',
    candidateIntervalSchedule: sched,
    currentScheduleAfterReviewPasses: [rq4 && rq4.due, rq5 && rq5.due, rq6.stale.length ? 'stale' : '?'].join(' → '),
    candidateRelearnPlanForWrong: { taskId: cand2.items[0].taskId, reasonCode: cand2.items[0].reasonCode, questionIds: cand2.items[0].questionIds, title: cand2.items[0].title },
    currentScheduleForWrong: cur2.items.map((it) => ({ taskId: it.taskId, title: it.title, reasonCode: it.reasonCode })),
    selfOnlyCandidatePlan: cand1.items.map((it) => ({ taskId: it.taskId, title: it.title, reasonCode: it.reasonCode })),
    dueQueueReasons: { selfOnly: dq1.reasonCode, wrong: dq2.reasonCode, passedWaiting: dq3.reasonCode, due: dqDue.reasonCode, stale: dqStale.reasonCode, none: dqN.reasonCode, partial: dqPartial.reasonCode }
  },
  e2eP203: {
    samplePath: '回执/P-203/sx44-objective-samples.json',
    sampleIds: p203Ids,
    selfOnly: { judgement: e2eSelfJudge.state + '/' + e2eSelfJudge.reasonCode, attempts: e2eSelfStats.attempts, selfCount: e2eSelfStats.selfCount, dueReason: e2eSelfDq.reasonCode, planItems: e2eSelfPlan.items.map((it) => it.taskId + ':' + it.reasonCode) },
    wrong5: { judgement: e2eW5Judge.state + '/' + e2eW5Judge.reasonCode, pending: e2eW5Qs.pending, dueReason: e2eW5Dq.reasonCode, dueItems: e2eW5Dq.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, questionIds: it.questionIds, title: it.title, minutes: it.minutes })), candidatePlanItems: e2eW5Plan.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, questionIds: it.questionIds, title: it.title })), currentPlanItems: e2eW5Cur.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, title: it.title })) },
    passed: { judgement: e2eD2Judge.state + '/' + e2eD2Judge.reasonCode, passedAt: e2eD2Stats.passedAt, cleared: e2eD2Qs.questions['candidate-SX44-001'], dueReason: e2eD2Dq.reasonCode, nextDueCurrentEngine: e2eD2Dq.nextDue, currentEngineEntry: e2eD2Entry, candidateSchedule: e2eSched, dueOn20261231: e2eD31Dq.items.map((it) => it.taskId + ':' + it.reasonCode), dueOn20261231Reason: e2eD31Dq.reasonCode },
    reopen: { judgement: e2eRwJudge.state + '/' + e2eRwJudge.reasonCode, reopened: e2eRwQs.questions['candidate-SX44-002'].reopenedCount, dueReason: e2eRwDq.reasonCode, dueItems: e2eRwDq.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, questionIds: it.questionIds })) }
  },
  e2eP203v2: {
    samplePath: '回执/P-203/sx44-objective-samples-20plus.json',
    sampleIds: p25Ids,
    kinds: p25Kinds,
    allRight: { judgement: f25RightJudge.state + '/' + f25RightJudge.reasonCode, passedAt: f25RightStats.passedAt, attempts: f25RightStats.attempts, correct: f25RightStats.correct },
    allWrong: { judgement: f25WJudge.state + '/' + f25WJudge.reasonCode, pending: f25WQs.pendingCount, taskId: f25WDq.items[0] && f25WDq.items[0].taskId, questionIdCount: f25WDq.items[0] ? f25WDq.items[0].questionIds.length : 0, minutes: f25WDq.items[0] && f25WDq.items[0].minutes, title: f25WDq.items[0] && f25WDq.items[0].title, dueReason: f25WDq.reasonCode },
    wrong1: { judgement: f25D1Judge.state + '/' + f25D1Judge.reasonCode, pending: f25D1Qs.pending, dueReason: f25D1Dq.reasonCode, dueItems: f25D1Dq.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, questionIds: it.questionIds, minutes: it.minutes, title: it.title })), candidatePlanItems: f25D1Plan.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, questionIds: it.questionIds })) },
    passed: { judgement: f25D2Judge.state + '/' + f25D2Judge.reasonCode, passedAt: f25D2Stats.passedAt, cleared: f25D2Qs.questions['candidate-SX44-001'], dueReason: f25D2Dq.reasonCode, nextDueCurrentEngine: f25D2Dq.nextDue, currentEngineEntry: f25D2Entry, candidateSchedule: intervalScheduleFromPass('2026-12-28'), dueOn20261231: f25D31Dq.items.map((it) => it.taskId + ':' + it.reasonCode), dueOn20261231Reason: f25D31Dq.reasonCode },
    reopen: { judgement: f25RwJudge.state + '/' + f25RwJudge.reasonCode, reopened: f25RwQs.questions['candidate-SX44-006'].reopenedCount, dueReason: f25RwDq.reasonCode, dueItems: f25RwDq.items.map((it) => ({ taskId: it.taskId, reasonCode: it.reasonCode, questionIds: it.questionIds })) },
    selfOnly: { judgement: f25SelfJudge.state + '/' + f25SelfJudge.reasonCode, attempts: f25SelfStats.attempts, selfCount: f25SelfStats.selfCount, dueReason: f25SelfDq.reasonCode, planItems: f25SelfPlan.items.map((it) => it.taskId + ':' + it.reasonCode) },
    selfAfterWrong: { selfCount: f25WsStats.selfCount, pending: f25WsQs.pendingCount, dueReason: f25WsDq.reasonCode }
  },
  r4NewUnit: {
    packV01: '回执/P-208/stage-pack.example.v0.1.json',
    packV01Sha: createHash('sha256').update(fs.readFileSync(P208_V01_EXAMPLE)).digest('hex').slice(0, 16),
    singleSliceWaiting: { items: h1.items.map((it) => it.taskId), noNextReason: h1.noNextReason, nextUnitId: h1.nextUnitId, deferred: (h1.deferred || []).length },
    twoUnitWaiting: { judgement: h2.judgement.state + '/' + h2.judgement.reasonCode, dueReason: h2.dueQueue.reasonCode, nextDue: h2.dueQueue.nextDue, capacityMin: h2.capacityMin, items: h2.items.map((it) => ({ taskId: it.taskId, unitId: it.unitId, kind: it.kind, reasonCode: it.reasonCode, minutes: it.minutes, source: it.source, title: it.title })), nextUnitId: h2.nextUnitId, noNextReason: h2.noNextReason, deferred: h2.deferred.length, packUnchanged: h2PackAfter === PACK2_BEFORE },
    wrong1On1228: { judgement: h3.judgement.state + '/' + h3.judgement.reasonCode, items: h3.items.map((it) => it.taskId + ':' + it.reasonCode), nextUnitId: h3.nextUnitId },
    dueOn1231: { judgement: h4.judgement.state + '/' + h4.judgement.reasonCode, dueReason: h4.dueQueue.reasonCode, items: h4.items.map((it) => it.taskId + ':' + it.reasonCode), nextUnitId: h4.nextUnitId },
    staleOn20270215: { judgement: h4s.judgement.state + '/' + h4s.judgement.reasonCode, items: h4s.items.map((it) => it.taskId + ':' + it.reasonCode + ':stale=' + !!it.stale), nextUnitId: h4s.nextUnitId },
    toTodayPlan: { r4: h5Combined.filter((x) => x.reasonCode === 'R4'), r1: h5R1 },
    capacityDeferred: { capacityMin: h5Cap.capacityMin, items: h5Cap.items.map((it) => it.taskId), deferred: h5Cap.deferred.map((it) => ({ taskId: it.taskId, unitId: it.unitId, reasonCode: it.reasonCode, minutes: it.minutes, source: it.source, deferredReason: it.deferredReason, overflow: it.overflow })), nextUnitId: h5Cap.nextUnitId, noNextReason: h5Cap.noNextReason },
    hSegmentCount: results.length - legacySnapshot.length,
    legacyPassed: legacySnapshot.filter((r) => r.ok).length,
    legacyTotal: legacySnapshot.length
  },
  results
};
fs.writeFileSync(path.join(HERE, 'check-relearn-path-result.json'), JSON.stringify(summary, null, 2), 'utf8');
console.log('---');
console.log('P-204 check-relearn-path: ' + (failed.length === 0 ? 'PASS' : 'FAIL') + ' (' + (results.length - failed.length) + '/' + results.length + ')');
console.log('真实次日：待核：未取到真实次日证据（真实数据最后写入 ' + (realLatestWrite || 'n/a') + '）');
process.exitCode = failed.length === 0 ? 0 : 1;