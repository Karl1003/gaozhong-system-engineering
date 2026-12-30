#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const WB = path.resolve(ROOT, '../../..');
const P209 = path.join(ROOT, 'P-209');
const V2 = path.join(P209, 'prototype', 'v2-split');
const V8 = path.join(P209, '隔离试跑', 'v8-数学19题整卷');
const ADAPTER = path.join(ROOT, 'P-200', 'p209-interface-adapter');
const DESIGN = path.join(P209, '20261230-v2split最小补丁包-设计稿-v0.1.md');
const ISOLATED_WORKBENCH = 'E:/高中系统工程/项目空间/00-总装/外援任务/20261230-第二批/KimiK3.1Pro-P209-v5.2/回件/工作区/P209-原型与校验包/工作台';

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read = (p) => fs.readFileSync(p, 'utf8');
const lines = (p) => read(p).split(/\r?\n/);

const INPUTS = {
  design: DESIGN,
  v2_reading: path.join(V2, '源码', '数据', '读取.mjs'),
  v2_orchestration: path.join(V2, '源码', '编排.mjs'),
  v2_workbench: path.join(V2, '源码', '模板', '作战台.mjs'),
  v2_browser_compose: path.join(V2, '源码', '浏览器', '组合.mjs'),
  v2_report: path.join(V2, 'report.json'),
  v2_internal_checks: path.join(V2, '源码', '报告', '内部检查.mjs'),
  v2_report_builder: path.join(V2, '源码', '报告', '报告.mjs'),
  v8_questions: path.join(V8, 'questions.json'),
  v8_build_report: path.join(V8, 'build-report.json'),
  p200_adapter: path.join(ADAPTER, 'adapter-p209-interface.mjs'),
  p200_adapter_doc: path.join(ADAPTER, 'P209接口适配说明.md')
};

const before = Object.fromEntries(Object.entries(INPUTS).map(([k, p]) => [k, sha256File(p)]));
const report = JSON.parse(read(path.join(HERE, 'review.json')));
const findingsMd = read(path.join(HERE, 'findings.md'));
const design = read(DESIGN);

let passed = 0;
const failures = [];
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('  PASS ' + name);
  } catch (e) {
    failures.push(name + ' -> ' + (e && e.message ? e.message : String(e)));
    console.log('  FAIL ' + name + ' -> ' + (e && e.message ? e.message : String(e)));
  }
}

check('产物四件套存在且 review.json 可解析', () => {
  for (const n of ['findings.md', 'review.json', 'check-design-review.mjs', 'HANDOFF.md']) {
    assert.ok(fs.existsSync(path.join(HERE, n)), 'missing ' + n);
    assert.ok(fs.statSync(path.join(HERE, n)).size > 100, 'empty ' + n);
  }
  assert.equal(report.schema, 'p200/review/p209-v2split-patch-design/v0.1');
  assert.equal(report.boundary.scoresP209, false);
  assert.equal(report.boundary.writesOfficialP209, false);
});

check('输入哈希与 review.json 一致', () => {
  for (const [k, p] of Object.entries(INPUTS)) {
    assert.equal(report.inputHashes[k], before[k], k + ' hash mismatch');
  }
});

check('设计稿含 4 模块路径与 4 处插入点声明', () => {
  for (const s of ['源码/应试/数据.mjs', '源码/应试/判分.mjs', '源码/应试/存储.mjs', '源码/应试/界面.mjs', 'examPack', 'examCardHtml', 'p2-ov-card-exam', 'p2-exam-root', '原 43 项检查', 'quiz_attempt', 'p209-v8-exam']) {
    assert.ok(design.includes(s), 'design missing ' + s);
  }
  assert.equal(report.facts.adapter.designSaysOnlyQuizAttemptDraft, true);
  assert.equal(report.facts.adapter.designForbidsWritingP209V8ExamIntoSourceEnum, true);
});

check('4 个新模块当前不存在（设计稿标注合入时新增）', () => {
  assert.equal(fs.existsSync(path.join(V2, '源码', '应试')), false);
  for (const [m, f] of Object.entries(report.facts.v2split.moduleFiles)) {
    assert.equal(f.exists, false, m);
    assert.equal(fs.existsSync(path.join(V2, f.path)), false, m + ' unexpectedly exists');
  }
});

check('读取.mjs 插入锚点精确且无 examPack/loadExamPack', () => {
  const p = INPUTS.v2_reading;
  const L = lines(p);
  assert.ok(L[16].startsWith('export async function loadSources(paths) {'), 'line17');
  assert.ok(L[17].includes('const workspace = paths.workspace;'), 'line18');
  assert.ok(L[54].includes('return { six, stage, today, meta, e04Css, renderExamMethod, escapeHtml, records, curationStats, boardTitles, boardRowCounts, boardNamedCount, countBySubject, sourceHashes };'), 'line55');
  const text = read(p);
  assert.ok(!text.includes('loadExamPack'));
  assert.ok(!text.includes('examPack'));
});

check('编排.mjs 锚点精确且无 examPack/examCardHtml', () => {
  const L = lines(INPUTS.v2_orchestration);
  assert.ok(L[15].includes('const data = await loadSources(paths);'), 'line16');
  assert.ok(L[27].includes('const js = renderClientScript(LEVEL_QUIZ);'), 'line28');
  assert.ok(L[28].includes('const context = { paths, ...data'), 'line29');
  assert.ok(L[29].includes('const html = renderDocument(context);'), 'line30');
  const text = read(INPUTS.v2_orchestration);
  assert.ok(!text.includes('examPack'));
  assert.ok(!text.includes('examCardHtml'));
  assert.ok(!text.includes('./应试/'));
});

check('作战台.mjs 锚点/五区 tablist/网格/今日区精确，且未解构 examCardHtml', () => {
  const L = lines(INPUTS.v2_workbench);
  assert.ok(L[0].startsWith('export function renderWorkbench({'), 'line1 signature');
  assert.ok(!L[0].includes('examCardHtml'), 'examCardHtml not destructured yet');
  assert.ok(L[4].includes('id="p2-zone-tabs"') && L[4].includes('role="tablist"'), 'line5 tablist');
  for (let i = 5; i <= 9; i++) assert.ok(L[i].includes('role="tab"'), 'line' + (i + 1));
  assert.equal((read(INPUTS.v2_workbench).match(/role="tab"/g) || []).length, 5);
  assert.ok(L[13].includes('id="p2-zone-overview"'), 'line14');
  assert.ok(L[28].includes('class="p2-ov-grid"'), 'line29');
  assert.ok(L[29].includes('id="p2-ov-card-subjects"'), 'line30');
  assert.ok(L[33].includes('id="p2-ov-card-boards"'), 'line34');
  assert.ok(L[39].includes('id="p2-ov-card-review"'), 'line40');
  assert.ok(L[44].includes('id="p2-ov-card-borrow"'), 'line45');
  assert.ok(L[62].includes('id="p2-zone-today"'), 'line63');
  assert.ok(L[64].includes('class="p2-selfcheck"') && L[64].includes('id="p2-selfcheck"'), 'line65');
  const text = read(INPUTS.v2_workbench);
  assert.ok(!text.includes('p2-ov-card-exam'));
  assert.ok(!text.includes('examCardHtml'));
  assert.ok(!text.includes('p2-exam-root'));
});

check('组合.mjs 并列 renderBackupEvents 精确，且无 renderExamClient/#p2-exam-root', () => {
  const L = lines(INPUTS.v2_browser_compose);
  assert.ok(L[12].includes("import { renderBackupEvents } from './备份事件.mjs';"), 'line13');
  assert.ok(L[15].includes('export function renderClientScript(LEVEL_QUIZ) {'), 'line16');
  assert.ok(L[16].includes('renderBackupEvents()') && L[16].includes('renderSelftest()'), 'line17');
  const text = read(INPUTS.v2_browser_compose);
  assert.ok(!text.includes('renderExamClient'));
  assert.ok(!text.includes('p2-exam-root'));
});

check('源码树无新符号；report.json 无 checks/examPatch，内部检查恰 43 项', () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
  const codeFiles = walk(path.join(V2, '源码')).filter((f) => /\.(mjs|js|json|css)$/.test(f));
  const all = codeFiles.map(read).join('\n');
  for (const sym of ['loadExamPack', 'renderExamCard', 'renderExamClient', 'examPack', 'examCardHtml', 'p2-ov-card-exam', 'p2-exam-root', 'examPatch']) {
    assert.ok(!all.includes(sym), 'unexpected symbol in v2 split source: ' + sym);
  }
  const rj = JSON.parse(read(INPUTS.v2_report));
  assert.equal(Object.prototype.hasOwnProperty.call(rj, 'checks'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(rj, 'examPatch'), false);
  assert.deepEqual(Object.keys(rj), report.facts.v2split.buildChecks.reportKeys);
  const ic = read(INPUTS.v2_internal_checks);
  const block = ic.split('const checks = {')[1].split('\n};')[0];
  const keys = [...block.matchAll(/^  ([A-Za-z0-9_]+):/gm)].map((m) => m[1]);
  assert.equal(keys.length, 43);
  assert.equal(report.facts.v2split.buildChecks.internalChecksCount, 43);
  const rb = read(INPUTS.v2_report_builder);
  assert.ok(rb.includes('export function createReport(context)'));
  assert.ok(!rb.includes('examPatch'));
});

check('v8 questions.json 数/分/哈希/字段命名与复核一致', () => {
  const j = JSON.parse(read(INPUTS.v8_questions));
  const br = JSON.parse(read(INPUTS.v8_build_report));
  assert.equal(j.questions.length, 19);
  assert.equal(j.questionCount, 19);
  assert.equal(j.objectiveCount, 14);
  assert.equal(j.subjectiveCount, 5);
  assert.equal(j.totalScore, 150);
  assert.equal(j.objectiveScore, 73);
  assert.equal(j.subjectiveScore, 77);
  assert.equal(j.questions.reduce((s, q) => s + q.maxScore, 0), 150);
  assert.equal(j.questions.filter((q) => ['choice', 'multi', 'fill'].includes(q.kind)).reduce((s, q) => s + q.maxScore, 0), 73);
  assert.equal(j.questions.filter((q) => q.kind === 'subjective').reduce((s, q) => s + q.maxScore, 0), 77);
  const kinds = {};
  for (const q of j.questions) kinds[q.kind] = (kinds[q.kind] || 0) + 1;
  assert.deepEqual(kinds, { choice: 8, multi: 3, fill: 3, subjective: 5 });
  assert.equal(j.source, 'gk2026-hb');
  assert.equal(j.schema, 'p209-v6-real-exam-sample/v1');
  assert.equal(j.baseDate, '2026-12-30');
  assert.equal(j.examDate, '2027-01-25');
  assert.equal(j.reviewDueDate, '2026-12-31');
  assert.equal(j.reviewNextDueAfterPass, '2027-01-02');
  const hash = 'a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b';
  assert.equal(j.sourceAudit.sourceHtmlSha256, hash);
  assert.equal(j.sourceAudit.manifestSha256, hash);
  assert.equal(j.sourceAudit.match, true);
  assert.equal(j.questions.every((q) => q.sourceHtmlSha256 === hash), true);
  assert.equal(j.questions.every((q) => q.source === 'gk2026-hb'), true);
  assert.equal(Object.prototype.hasOwnProperty.call(j, 'meta'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(j, 'sourceHash'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(j, 'sourceHashes'), false);
  assert.equal(br.checks.figureDependentQuestionsDescribed, true);
  assert.equal(j.questions.find((q) => q.n === 11).kind, 'multi');
  for (const n of [12, 13, 14]) assert.equal(j.questions.find((q) => q.n === n).kind, 'fill');
  assert.equal(report.facts.v8.hasMetaKey, false);
  assert.equal(report.facts.v8.hasSourceHashField, false);
  assert.equal(report.facts.v8.hasSourceHashesField, false);
  assert.equal(report.facts.v8.totalScore, 150);
  assert.equal(report.facts.v8.objectiveScore, 73);
  assert.equal(report.facts.v8.subjectiveScore, 77);
});

check('workspace 路径核对：正式需盘点前缀，隔离包缺 v8', () => {
  const resolved = path.resolve(V2, '../../../../../..');
  assert.equal(resolved, WB);
  const designRel = '回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
  const actualRel = '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
  assert.equal(fs.existsSync(path.join(WB, designRel)), false);
  assert.equal(fs.existsSync(path.join(WB, actualRel)), true);
  assert.equal(fs.existsSync(ISOLATED_WORKBENCH), true);
  assert.equal(fs.existsSync(path.join(ISOLATED_WORKBENCH, '盘点/项目体系/回执/P-209/隔离试跑')), false);
  assert.equal(fs.existsSync(path.join(ISOLATED_WORKBENCH, '回执/P-209/隔离试跑')), false);
  assert.equal(report.facts.workspacePathCheck.designRelativePathExistsUnderFormalWorkspace, false);
  assert.equal(report.facts.workspacePathCheck.actualRelativePathExistsUnderFormalWorkspace, true);
  assert.equal(report.facts.workspacePathCheck.isolatedReturnHasP209IsolationRun, false);
});

const adapterUrl = pathToFileURL(INPUTS.p200_adapter).href;
const adapter = await import(adapterUrl);

check('P-200 adapter 信封必填字段/拒绝与隔离映射', () => {
  assert.deepEqual(adapter.ENVELOPE_KEYS, ['id', 'ts', 'kind', 'refs', 'value', 'sessionId']);
  const rel = { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' };
  const questionRelations = { 'GK2026-SX-03': rel };
  const draft = {
    kind: 'quiz_attempt',
    ts: '2026-12-30T20:00:00+08:00',
    refs: { questionId: 'GK2026-SX-03', evidenceMode: 'auto' },
    value: { mode: 'practice', self: false, correct: false, result: 'wrong' }
  };
  const context = { id: 'evt-fixture-1', sessionId: 'sess-fixture-1', questionRelations };
  const adapted = adapter.adaptAttemptToP203(draft, context);
  assert.equal(adapted.event.kind, 'quiz_attempt');
  assert.equal(adapted.event.refs.subject, 'SX');
  assert.equal(adapted.event.refs.secId, 'SX-4-4');
  assert.equal(adapted.event.refs.typeId, 'SX-4-4-T1');
  assert.equal(adapted.event.refs.evidenceMode, 'auto');
  assert.equal(adapted.event.value.self, false);
  assert.equal(adapted.event.value.correct, false);
  assert.equal(adapted.event.value.result, 'wrong');
  assert.equal(adapted.event.id, 'evt-fixture-1');
  assert.equal(adapted.event.sessionId, 'sess-fixture-1');
  assert.deepEqual(adapter.validateP203Event(adapted.event), { ok: true, errors: [] });

  assert.throws(() => adapter.adaptAttemptToP203(draft, { id: 'evt-fixture-2', sessionId: 'sess-fixture-1' }), (e) => e.code === 'E_QUESTION_RELATION');
  assert.throws(() => adapter.adaptAttemptToP203({ ...draft, value: { ...draft.value, self: true } }, context), (e) => e.code === 'E_SELF_FALSE');

  const localTask = { id: 'local-review-1', taskId: 'local-task-1', reasonCode: 'R2_RELEARN', questionIds: ['GK2026-SX-03'], dueDate: '2026-12-31', status: 'pending', passedAt: null, nextDue: '2027-01-02', source: 'p209-v8-exam' };
  const projected = adapter.projectP209ReviewTask(localTask, { today: '2026-12-30', questionRelations });
  assert.equal(projected.tasks.length, 1);
  assert.equal(projected.tasks[0].p204Task.reasonCode, 'R2_RELEARN');
  assert.equal(projected.tasks[0].p204Task.source, 'relearn');
  assert.equal(projected.tasks[0].p204Task.due, '2026-12-30');
  assert.deepEqual(projected.tasks[0].p204Task.questionIds, ['GK2026-SX-03']);
  assert.equal(projected.tasks[0].p201Item.reasonCode, 'R2');
  assert.equal(projected.tasks[0].p201Item.source, 'dueQueue');
  assert.equal(projected.localOnly.dueDate, '2026-12-31');
  assert.equal(projected.localOnly.nextDue, '2027-01-02');
  assert.equal(projected.localOnly.source, 'p209-v8-exam');
  assert.ok(!projected.tasks[0].p204Task.questionIds.includes('p209-v8-exam'));
  assert.ok(!('p209-v8-exam' in projected.tasks[0].p201Item));
  const doc = read(INPUTS.p200_adapter_doc);
  const adapterSource = read(INPUTS.p200_adapter);
  assert.ok(adapterSource.includes("P-204 relearnTask 的 due 取任务出现当天 today"));
  assert.ok(doc.includes('只进 `localOnly`'));
  assert.ok(doc.includes('不外写 P-204/P-201'));
  assert.ok(doc.includes("reasonCode:'R2'"));
  assert.ok(doc.includes("source:'dueQueue'"));
});

check('设计稿未写 sessionId/questionRelations/信封 id（缺口已记录）', () => {
  assert.equal(/sessionId/.test(design), false);
  assert.equal(/questionRelations/.test(design), false);
  assert.equal(/\bid\b/.test(design), true);
  assert.equal(report.facts.adapter.designMentionsSessionId, false);
  assert.equal(report.facts.adapter.designMentionsQuestionRelations, false);
  assert.equal(report.facts.adapter.designMentionsEnvelopeId, false);
});

check('review.json 发现清单齐全且 findings.md 含最小验收/拿掉不塌', () => {
  assert.equal(report.findings.length, 8);
  for (const id of ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08']) {
    assert.ok(report.findings.some((f) => f.id === id), id);
  }
  assert.equal(report.preMergeAcceptance.length, 10);
  assert.equal(report.removalCheckpoints.length, 6);
  assert.ok(findingsMd.includes('P-200 侧合入前必须全绿的最小验收清单'));
  assert.ok(findingsMd.includes('拿掉不塌'));
  assert.ok(findingsMd.includes('sourceHashes'));
  assert.ok(findingsMd.includes('a2cc2077e5c4f4a03336d8cc12383198c69cf01549bbed04834550f7c39e049b'));
  assert.ok(findingsMd.includes('2026-12-31'));
  assert.ok(findingsMd.includes('2026-12-30'));
  assert.ok(findingsMd.includes('只读复核'));
});

check('全部只读输入哈希前后不变', () => {
  for (const [k, p] of Object.entries(INPUTS)) {
    assert.equal(sha256File(p), before[k], k + ' changed during check');
  }
});

if (failures.length) {
  console.log('REVIEW FAIL ' + failures.length + ' failed / ' + passed + ' passed');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log('REVIEW PASS ' + passed + '/' + passed + ' checks');
process.exit(0);
