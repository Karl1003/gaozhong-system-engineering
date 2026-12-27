#!/usr/bin/env node
/* ba1-regression.mjs — BA-1 学习回路复核回归测试（只读加载被测目录原件，夹具内存构造）
   用法：node ba1-regression.mjs <baseDir>
     <baseDir> 含 data/stage-pack.js 与 src/{schedule-engine,review-engine,stage-pack}.js
   对候选目录跑：应全 PASS；对产品目录跑：缺陷项 FAIL（证明反例真实存在）。
   退出码 0=全 PASS，1=有 FAIL。不修改任何被测文件。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const BASE = resolve(process.argv[2] || '.');
const root = {};
function load(rel) { new Function('window', readFileSync(resolve(BASE, rel), 'utf8'))(root); }
load('data/stage-pack.js');
load('src/schedule-engine.js');
load('src/review-engine.js');
load('src/stage-pack.js');
const WB = root.WB, PACK = root.WB_STAGE_PACK, SP = WB.StagePack, RE = WB.ReviewEngine;
const active = () => 'active';
let n = 0;
function ev(qid, ok, ts, extra) {
  n += 1;
  const e = { id: 'e' + String(n).padStart(4, '0'), kind: 'quiz_attempt', ts, refs: { secId: 'SX-4-4', questionId: qid }, value: { correct: ok } };
  if (extra) { Object.assign(e.value, extra.value || {}); Object.assign(e.refs, extra.refs || {}); if (extra.dropSecId) delete e.refs.secId; if (extra.dropQid) delete e.refs.questionId; }
  return e;
}
function rv(ok, ts, opts) {
  opts = opts || {}; n += 1;
  const refs = { questionId: 'rv' + n };
  if (opts.unitId) refs.unitId = 'SX-4-4';
  if (opts.secId !== false) refs.secId = 'SX-4-4';
  if (opts.dropQid) delete refs.questionId;
  return { id: 'r' + String(n).padStart(4, '0'), kind: 'quiz_attempt', ts, refs, value: { mode: opts.mode || 'review', correct: ok } };
}
function statsOf(events) { return SP.evidenceStats(events, 'SX-4-4', { itemStatus: active, relearnWindowHours: 48, minAttempts: 20, minRatio: 0.8, requireRelearnPass: true }); }
function judgeOf(events, ctx) { return SP.judge(statsOf(events), PACK.passLine.section, ctx); }
function planOf(events, today, minutes, pack) { return SP.plan(pack || PACK, { events, today, minutes: minutes == null ? 25 : minutes, energy: 'mid', itemStatus: active }); }
function qOf(events, today, state, passedAt) { return RE.buildQueue({ mastery: { 'SX-4-4': { state, passedAt } }, events, today, itemStatus: active }); }
const R = [];
function t(name, fn) { let pass = false, info = ''; try { const r = fn(); if (r && typeof r === 'object' && 'pass' in r) { pass = r.pass === true; info = JSON.stringify(r); } else { pass = r === true; info = typeof r === 'string' ? r : JSON.stringify(r); } } catch (e) { pass = false; info = 'ERR ' + (e && e.message || e); } R.push({ name, pass, info }); }

const ev20 = []; for (let i = 1; i <= 20; i++) ev20.push(ev('q' + i, true, '2026-12-20T10:00:00'));

t('T1_passedAt_firstPass_stable(F-A)', () => {
  const j1 = judgeOf(ev20);
  const ev2 = ev20.concat([ev('q21', true, '2026-12-26T10:00:00')]);
  const j2 = judgeOf(ev2);
  const q1 = qOf(ev20, '2026-12-21', j1.state, j1.passedAt);
  const q2 = qOf(ev2, '2026-12-27', j2.state, j2.passedAt);
  return { pass: j1.passedAt === '2026-12-20' && j2.passedAt === '2026-12-20' && q1.reviewQueue[0].due === '2026-12-21' && q2.reviewQueue[0].due === '2026-12-21', got: [j1.passedAt, j2.passedAt, q1.reviewQueue[0] && q1.reviewQueue[0].due, q2.reviewQueue[0] && q2.reviewQueue[0].due] };
});
t('T2_unpassed_not_in_due_queue(F-B)', () => {
  const e = []; for (let i = 1; i <= 16; i++) e.push(ev('q' + i, true, '2026-12-20T10:00:00')); for (let i = 17; i <= 20; i++) e.push(ev('q' + i, false, '2026-12-20T10:00:00'));
  const j = judgeOf(e); const q = qOf(e, '2026-12-21', j.state, j.passedAt); const p = planOf(e, '2026-12-21', 25);
  return { pass: j.state === '需回炉' && j.passedAt === '' && q.reviewQueue.length === 0 && !p.items.some(x => x.reasonCode === 'R1_DUE_REVIEW'), got: [j.state, j.passedAt, q.reviewQueue.length, p.items.map(x => x.reasonCode)] };
});
t('T3_relearn_reopen_on_later_wrong(F-C)', () => {
  const e = [ev('q1', false, '2026-12-20T10:00:00'), ev('q1', true, '2026-12-20T11:00:00'), ev('q1', false, '2026-12-23T10:00:00')];
  for (let i = 2; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-20T10:00:00'));
  const j = judgeOf(e);
  return { pass: j.state === '需回炉' && j.stats.relearnPending === 1, got: [j.state, j.stats.relearnPending] };
});
t('T4_STALE_idle_marks_and_R1(F-D)', () => {
  const e = []; for (let i = 1; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-01T10:00:00'));
  const p = planOf(e, '2026-12-20', 25);
  return { pass: p.judgement.state === '已过关' && p.judgement.reasonCode === 'STALE' && p.items.some(x => x.reasonCode === 'R1_DUE_REVIEW'), got: [p.judgement.reasonCode, p.items.map(x => x.reasonCode)] };
});
t('T5_interval_complete_then_idle_R1(F-D)', () => {
  const e = []; for (let i = 1; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-01T10:00:00'));
  const all = e.concat([rv(true, '2026-12-02T10:00:00', { unitId: true, secId: false }), rv(true, '2026-12-05T10:00:00', { unitId: true, secId: false }), rv(true, '2026-12-12T10:00:00', { unitId: true, secId: false }), rv(true, '2026-12-26T10:00:00', { unitId: true, secId: false })]);
  const p = planOf(all, '2027-01-20', 25);
  return { pass: p.stale.length === 1 && p.judgement.reasonCode === 'STALE' && p.items.some(x => x.reasonCode === 'R1_DUE_REVIEW'), got: [p.stale.length, p.judgement.reasonCode, p.items.map(x => x.reasonCode)] };
});
t('T6_wrong_after_complete_reopens(F-E)', () => {
  const e = []; for (let i = 1; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-01T10:00:00'));
  const all = e.concat([rv(true, '2026-12-02T10:00:00', { unitId: true }), rv(true, '2026-12-05T10:00:00', { unitId: true }), rv(true, '2026-12-12T10:00:00', { unitId: true }), rv(true, '2026-12-26T10:00:00', { unitId: true }), rv(false, '2026-12-27T10:00:00', { unitId: true })]);
  const j = judgeOf(all); const q = qOf(all, '2027-01-20', j.state, j.passedAt);
  return { pass: q.stale.length === 0 && q.reviewQueue.length === 1 && q.reviewQueue[0].kind === 'relearn', got: [q.stale.length, q.reviewQueue.map(x => x.kind)] };
});
t('T7_review_wrong_unitId_only_R2(F-F)', () => {
  const e = []; for (let i = 1; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-20T10:00:00'));
  const all = e.concat([rv(false, '2026-12-21T10:00:00', { unitId: true, secId: false })]);
  const p = planOf(all, '2026-12-21', 25);
  return { pass: p.items.some(x => x.reasonCode === 'R2_RELEARN') && !p.items.some(x => x.reasonCode === 'R1_DUE_REVIEW'), got: p.items.map(x => x.reasonCode) };
});
t('T8_deferred_CAPACITY_FULL(F-H)', () => {
  const p = planOf([], '2026-12-27', 15);
  return { pass: p.deferred.length > 0 && p.deferred.every(d => d.reason === 'CAPACITY_FULL'), got: p.deferred.map(d => d.reason) };
});
t('T9_examLabel_derived(F-G)', () => {
  const p2 = JSON.parse(JSON.stringify(PACK)); p2.window.examDate = '2027-02-01';
  const p = planOf([], '2026-12-27', 25, p2);
  return { pass: p.exam.label === '2027-02-01（周一）' && p.exam.date === '2027-02-01', got: [p.exam.label, p.exam.date] };
});
t('T10_note_schema(F-I)', () => {
  const p = planOf([], '2026-12-27', 25);
  return { pass: typeof PACK.window.note === 'string' && PACK.window.note.length > 0 && p.exam.note === PACK.window.note && PACK.window.examDateLabel == null, got: [PACK.window.note, p.exam.note, PACK.window.examDateLabel] };
});
t('T11_determinism_no_mutation', () => {
  const e = ev20.slice(); const snap = JSON.stringify(e);
  const a = planOf(e, '2026-12-21', 25), b = planOf(e, '2026-12-21', 25);
  return JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(e) === snap;
});
t('T12_ts_tiebreak_order_independent(L4)', () => {
  const e = [ev('q1', false, '2026-12-20T10:00:00'), ev('q1', true, '2026-12-20T10:00:00')];
  const a = statsOf(e), b = statsOf(e.slice().reverse());
  return a.correct === 1 && JSON.stringify(a) === JSON.stringify(b);
});
t('T13_anon_self_empty_inactive_filters', () => {
  const anon = []; for (let i = 1; i <= 20; i++) anon.push(ev('q' + i, true, '2026-12-20T10:00:00', { dropQid: true }));
  const self = []; for (let i = 1; i <= 20; i++) self.push(ev('q' + i, true, '2026-12-20T10:00:00', { value: { self: true } }));
  const ja = judgeOf(anon), js = judgeOf(self), je = judgeOf([]);
  const map = {}; for (let i = 1; i <= 20; i++) map['q' + i] = 'needs-repair';
  const si = SP.evidenceStats(ev20, 'SX-4-4', { itemStatus: map });
  return ja.state === '未学' && ja.stats.anonCount === 20 && js.state === '未学' && je.state === '未学' && je.reasonCode === 'EVIDENCE_MISSING' && si.attempts === 0 && si.inactiveCount === 20;
});
t('T14_explicit_relearn_pass', () => {
  const e = []; for (let i = 1; i <= 16; i++) e.push(ev('q' + i, true, '2026-12-20T10:00:00')); for (let i = 17; i <= 20; i++) e.push(ev('q' + i, false, '2026-12-20T10:00:00'));
  for (let i = 17; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-20T12:00:00', { value: { mode: 'relearn' } }));
  const j = judgeOf(e);
  return j.state === '已过关' && j.stats.relearnPending === 0;
});
t('T15_retry48_window_pass', () => {
  const e = []; for (let i = 1; i <= 16; i++) e.push(ev('q' + i, true, '2026-12-20T10:00:00')); for (let i = 17; i <= 20; i++) e.push(ev('q' + i, false, '2026-12-20T10:00:00'));
  for (let i = 17; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-20T11:00:00'));
  const j = judgeOf(e);
  return j.state === '已过关' && j.stats.relearnPending === 0;
});
t('T16_data_four_fields_present', () => {
  return Array.isArray(PACK.weeks) && Array.isArray(PACK.tripwires) && PACK.tripwires.length === 4 && PACK.contentRefs && typeof PACK.contentRefs === 'object' && PACK.frozen === false && PACK.window.milestoneKind === 'exam';
});
t('T17_realdevice_secId_bridge_advances(newP0)', () => {
  const e = []; for (let i = 1; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-01T10:00:00'));
  const all = e.concat([rv(true, '2026-12-02T10:00:00', {}), rv(true, '2026-12-05T10:00:00', {}), rv(true, '2026-12-12T10:00:00', {})]);
  const j = judgeOf(all); const q = qOf(all, '2026-12-12', j.state, j.passedAt);
  return { pass: q.reviewQueue.length === 1 && q.reviewQueue[0].times === 3 && q.reviewQueue[0].intervalIndex === 3, got: q.reviewQueue.map(x => [x.times, x.intervalIndex]) };
});
t('T18_C6_anonymous_review_rejected', () => {
  const e = []; for (let i = 1; i <= 20; i++) e.push(ev('q' + i, true, '2026-12-01T10:00:00'));
  const all = e.concat([rv(true, '2026-12-02T10:00:00', { dropQid: true })]);
  const j = judgeOf(all); const q = qOf(all, '2026-12-02', j.state, j.passedAt);
  return { pass: q.reviewQueue[0].times === 0, got: q.reviewQueue.map(x => x.times) };
});

let fail = 0;
for (const r of R) { if (!r.pass) fail++; console.log((r.pass ? 'PASS' : 'FAIL') + ' ' + r.name + (r.pass ? '' : '  ' + r.info)); }
console.log('SUMMARY: PASS ' + (R.length - fail) + ' / FAIL ' + fail + '  (base=' + BASE + ')');
process.exit(fail ? 1 : 0);
