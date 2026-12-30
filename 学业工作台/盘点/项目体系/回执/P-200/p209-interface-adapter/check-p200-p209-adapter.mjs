import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../../..');
const workbench = path.resolve(projectRoot, '../..');
const repo = path.resolve(workbench, '..');
const abs = (p) => (p.startsWith('content/') || p.startsWith('学业工作台/') ? path.join(repo, p) : path.join(projectRoot, p));
const readText = (p) => fs.readFileSync(abs(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const exists = (p) => fs.existsSync(abs(p));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(abs(p))).digest('hex');

const lines = [];
const failures = [];
let passed = 0;
const log = (s) => lines.push(s);
const check = (label, cond, detail = '') => {
  if (cond) { passed += 1; log(`PASS ${label}${detail ? ` | ${detail}` : ''}`); }
  else { failures.push(label); log(`FAIL ${label}${detail ? ` | ${detail}` : ''}`); }
};

const base = '回执/P-200/p209-interface-adapter';
for (const f of ['adapter-p209-interface.mjs', 'selftest-p209-adapter.mjs', 'selftest-report.json', 'P209接口适配说明.md']) {
  check(`产物存在 ${f}`, exists(`${base}/${f}`), `${base}/${f}`);
}

const report = readJson(`${base}/selftest-report.json`);
check('自检报告 schema 正确', report.schema === 'shouzhong/p200/p209-adapter-selftest/v0.1', report.schema);
check('自检报告 PASS 29/29', report.result === 'PASS' && report.passed === 29 && report.total === 29 && report.assertions.length === 29 && report.assertions.every((a) => a.ok === true), `${report.passed}/${report.total}`);
check('自检报告标注 fixture-only 与边界', /fixture-only/.test(report.fixtureNotice || '') && /不是 P-401 正式题关系/.test(report.fixtureNotice || '') && /不写 P-209/.test(report.boundary || ''), '');

const selftest = spawnSync(process.execPath, [path.join(here, 'selftest-p209-adapter.mjs')], { cwd: repo, encoding: 'utf8', timeout: 60000 });
const stOut = `${selftest.stdout || ''}${selftest.stderr || ''}`.trim();
check('自检脚本现跑 exit 0', selftest.status === 0, `exit=${selftest.status}`);
check('自检脚本现跑 RESULT PASS 29/29', /RESULT PASS 29\/29/.test(stOut), stOut.split(/\r?\n/).filter((l) => /^RESULT/.test(l)).join(' '));

const { SCHEMA, ENVELOPE_KEYS, AdapterError, validateP203Event, adaptAttemptToP203, groupWrongQuestionsByUnit, toP204RelearnTask, toP201TodayPlanItem, projectP209ReviewTask } = await import('./adapter-p209-interface.mjs');
check('适配器 SCHEMA 固定', SCHEMA === 'shouzhong/p200/p209-adapter-reference/v0.1', SCHEMA);

const rels = {
  'GK2026-SX-03': { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' },
  'GK2026-SX-04': { questionId: 'GK2026-SX-04', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T1', level: 'A', unitId: 'SX-4-5' }
};
const draft = { kind: 'quiz_attempt', evidenceMode: 'auto', value: { self: false, correct: false, score: 36, maxScore: 41 }, refs: { questionId: 'GK2026-SX-03', examId: 'GK2026-SX' }, at: '2026-12-30T20:30:00+08:00' };
const out = adaptAttemptToP203(draft, { id: 'evt_check_1', sessionId: 'sess_check_1', questionRelations: rels, response: 'A' });
check('适配输出信封六键', JSON.stringify(Object.keys(out.event)) === JSON.stringify(ENVELOPE_KEYS), Object.keys(out.event).join(','));
check('适配输出 refs.evidenceMode=auto 且无顶层 evidenceMode/at', out.event.refs.evidenceMode === 'auto' && !('evidenceMode' in out.event) && !('at' in out.event), '');
check('适配输出 refs 五字段来自题关系', out.event.refs.subject === 'SX' && out.event.refs.secId === 'SX-4-4' && out.event.refs.typeId === 'SX-4-4-T1' && out.event.refs.level === 'A' && out.event.refs.unitId === 'SX-4-4', '');
check('适配输出 value result 自动补全且一致', out.event.value.self === false && out.event.value.correct === false && out.event.value.result === 'wrong' && out.event.value.mode === 'practice', '');
check('适配输出未登记字段只在 localOnly', out.localOnly.examId === 'GK2026-SX' && out.localOnly.score === 36 && out.localOnly.maxScore === 41 && !('examId' in out.event.refs) && !('score' in out.event.value) && !('maxScore' in out.event.value), '');
check('适配输出通过 validateP203Event', validateP203Event(out.event).ok === true, validateP203Event(out.event).errors.join(','));
check('旧草约直接校验被拒且列出缺字段/错位', (() => { const v = validateP203Event({ ...draft }); return v.ok === false && ['E_MISSING_TS', 'E_REF_EVIDENCEMODE', 'E_TOP_LEVEL_EVIDENCEMODE', 'E_TOP_LEVEL_AT', 'E_VALUE_RESULT', 'E_VALUE_MODE'].every((c) => v.errors.includes(c)); })(), '');
check('validateP203Event 拒绝 correct/result 矛盾', (() => { const bad = structuredClone(out.event); bad.value.correct = true; return validateP203Event(bad).errors.includes('E_VALUE_CONSISTENCY'); })(), '');
check('validateP203Event 拒绝 evidenceMode 非 auto', (() => { const bad = structuredClone(out.event); bad.refs.evidenceMode = 'self'; return validateP203Event(bad).errors.includes('E_REF_EVIDENCEMODE'); })(), '');
const errCode = (fn) => { try { fn(); return ''; } catch (e) { return e instanceof AdapterError ? e.code : `NOT_ADAPTER:${e.message}`; } };
check('缺题关系拒绝 E_QUESTION_RELATION', errCode(() => adaptAttemptToP203(draft, { id: 'x', sessionId: 's', questionRelations: {} })) === 'E_QUESTION_RELATION', '');
check('self=true 拒绝 E_SELF_FALSE', errCode(() => adaptAttemptToP203({ ...draft, value: { ...draft.value, self: true } }, { id: 'x', sessionId: 's', questionRelations: rels })) === 'E_SELF_FALSE', '');
check('evidenceMode=self 拒绝 E_SELF_EVENT_NOT_SUPPORTED', errCode(() => adaptAttemptToP203({ ...draft, evidenceMode: 'self' }, { id: 'x', sessionId: 's', questionRelations: rels })) === 'E_SELF_EVENT_NOT_SUPPORTED', '');
check('kind=objective_attempt 拒绝 E_KIND', errCode(() => adaptAttemptToP203({ ...draft, kind: 'objective_attempt' }, { id: 'x', sessionId: 's', questionRelations: rels })) === 'E_KIND', '');

const groups = groupWrongQuestionsByUnit({ wrongQuestionIds: ['GK2026-SX-03', 'GK2026-SX-04', 'GK2026-SX-04'], questionRelations: rels });
check('整卷错题按单元分组去重', JSON.stringify(groups) === JSON.stringify([{ unitId: 'SX-4-4', questionIds: ['GK2026-SX-03'] }, { unitId: 'SX-4-5', questionIds: ['GK2026-SX-04'] }]), JSON.stringify(groups));
const task = toP204RelearnTask({ unitId: 'SX-4-4', pendingQuestionIds: ['GK2026-SX-03'], today: '2026-12-31', href: 'h' });
check('P-204 参考任务字段/标题/minutes/source 正确', task.taskId === 'SX-4-4-relearn' && task.kind === 'relearn' && task.reasonCode === 'R2_RELEARN' && task.reasonLabel === '错题回炉' && task.title === '回炉：重做 1 道客观错题（自动判分）' && task.shortTitle === '错题回炉' && task.minutes === 5 && task.source === 'relearn' && task.due === '2026-12-31' && task.href === 'h', task.taskId);
check('P-204 minutes 上限 20、空题 null', toP204RelearnTask({ unitId: 'U', pendingQuestionIds: Array.from({ length: 10 }, (_, i) => `q${i}`), today: '2026-12-31' }).minutes === 20 && toP204RelearnTask({ unitId: 'U', pendingQuestionIds: [] }) === null, '');
const item = toP201TodayPlanItem(task);
check('P-201 投影 R2/dueQueue 且字段精确', JSON.stringify(item) === JSON.stringify({ unitId: 'SX-4-4', taskId: 'SX-4-4-relearn', title: '回炉：重做 1 道客观错题（自动判分）', reasonCode: 'R2', minutes: 5, source: 'dueQueue' }), JSON.stringify(item));
const projected = projectP209ReviewTask({ id: 'p209-v6-review-2026-12-31', dueDate: '2026-12-31', questionIds: ['GK2026-SX-03', 'GK2026-SX-04'], reasonCode: 'R2_RELEARN', source: 'p209-v6-exam', status: 'pending', passedAt: null, nextDue: null }, { today: '2026-12-31', questionRelations: rels });
check('本地整卷 reviewTask 拆 2 单元且本地字段只留 localOnly', projected.tasks.length === 2 && projected.tasks.every((t) => t.p204Task.source === 'relearn' && t.p204Task.due === '2026-12-31' && t.p201Item.reasonCode === 'R2' && t.p201Item.source === 'dueQueue' && !('status' in t.p204Task) && !('dueDate' in t.p204Task) && !('nextDue' in t.p204Task)) && projected.localOnly.status === 'pending' && projected.localOnly.source === 'p209-v6-exam', `tasks=${projected.tasks.length}`);
check('本地 reviewTask 缺题关系拒绝', errCode(() => projectP209ReviewTask({ reasonCode: 'R2_RELEARN', questionIds: ['UNKNOWN'], status: 'pending' }, { today: '2026-12-31', questionRelations: rels })) === 'E_QUESTION_RELATION', '');
check('本地 reviewTask 非 R2_RELEARN 拒绝', errCode(() => projectP209ReviewTask({ reasonCode: 'R1_DUE_REVIEW', questionIds: ['GK2026-SX-03'] }, { today: '2026-12-31', questionRelations: rels })) === 'E_LOCAL_REASON', '');

const responseJsonPath = '回执/P-200/p209-interface-response/20261230-P200-P209接口需求应答单.json';
const resp = readJson(responseJsonPath);
let pinsOk = 0;
for (const p of resp.sourcePins || []) {
  if (exists(p.path) && sha256(p.path) === p.sha256) pinsOk += 1;
}
check('应答单 10 个源文件 pin 未变', pinsOk === 10 && resp.sourcePins.length === 10, `${pinsOk}/10`);
check('应答单与适配器口径一致（14 必填/缺 8，12 字段/缺 8）', resp.summary.p209EventContractRequired === 14 && resp.summary.p209EventMissing === 8 && resp.summary.p209TaskP204FieldsRequired === 12 && resp.summary.p209TaskMissing === 8, '');

const md = readText(`${base}/P209接口适配说明.md`);
check('适配说明写明参考性质/边界/fixture-only', /不是 P-203\/P-204 的正式实现/.test(md) && /fixture-only/.test(md) && /不写 P-209/.test(md), '');
check('适配说明含 API/错误码/运行命令', /adaptAttemptToP203/.test(md) && /E_QUESTION_RELATION/.test(md) && /check-p200-p209-adapter\.mjs/.test(md), '');
check('适配说明含 29/29 与 E_REVIEW_STATUS 状态守卫', /29\/29/.test(md) && /E_REVIEW_STATUS/.test(md), '');

const matrix = readJson('回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json');
const r12 = matrix.routes.find((r) => r.id === 'R12');
check('矩阵 R12 仍 handoff-index-ready / ready=false', r12 && r12.stage === 'handoff-index-ready' && r12.endToEndReady === false, `${r12?.stage}/${r12?.endToEndReady}`);

const p200 = readJson('状态/P-200.json');
check('P-200 状态 lastReceipt 指向本轮适配回执', p200.lastReceipt === '回执/P-200/20261230-20点P209接口适配回执.md', p200.lastReceipt);
check('P-200 状态 nextAction 登记 P209 接口适配', /【P-200 20:22 P209接口适配】/.test(p200.nextAction || '') && /28\/28/.test(p200.nextAction || '') && /不写 P-209/.test(p200.nextAction || ''), '');
check('P-200 状态 notes 追加适配记录', /2026-12-30 20:22.*P209 接口适配|P209 接口适配.*2026-12-30 20:22/.test(p200.notes || '') && /不写 P-209/.test(p200.notes || ''), '');

const receipt = '回执/P-200/20261230-20点P209接口适配回执.md';
const outTxt = '回执/P-200/20261230-20点P209接口适配自检实跑输出.txt';
check('本轮适配回执存在且含关键结论', exists(receipt) && /28\/28/.test(readText(receipt)) && /fixture-only/.test(readText(receipt)) && /不写 P-209/.test(readText(receipt)), receipt);
check('本轮适配实跑输出已生成', exists(outTxt) && readText(outTxt).includes('P-200→P-209 接口适配参考包自检实跑输出'), outTxt);

console.log(lines.join('\n'));
console.log(`\nRESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${passed + failures.length}`);
if (failures.length) console.log('FAILED: ' + failures.join(' | '));
process.exit(failures.length === 0 ? 0 : 1);
