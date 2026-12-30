import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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

const base = '回执/P-200/p209-interface-response';
const jsonPath = `${base}/20261230-P200-P209接口需求应答单.json`;
const mdPath = `${base}/20261230-P200-P209接口需求应答单.md`;
check('JSON 产物存在', exists(jsonPath), jsonPath);
check('Markdown 产物存在', exists(mdPath), mdPath);
if (!exists(jsonPath) || !exists(mdPath)) {
  console.log(lines.join('\n'));
  process.exit(1);
}
const j = readJson(jsonPath);
const md = readText(mdPath);

check('schema 正确', j.schema === 'shouzhong/p200/p209-interface-response/v0.1', j.schema);
check('标题含 P-200→P-209 接口需求应答', /P-200→P-209/.test(j.title) && /接口需求应答/.test(j.title), j.title);
check('generatedAt 为 +08:00 ISO 时间', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.generatedAt);
check('所有权声明保留 P-209 独立/不写/不验收边界', /独立按需应试专项/.test(j.ownershipNotice) && /不写 P-209/.test(j.ownershipNotice) && /不做 P-209 验收/.test(j.ownershipNotice), j.ownershipNotice.slice(0, 60));
check('边界声明只读且不写上游', /只读/.test(j.boundary) && /不改 content\/应用\/法\/契约/.test(j.boundary), '');

check('源文件 pin 共 10 项且 ID 唯一', Array.isArray(j.sourcePins) && j.sourcePins.length === 10 && new Set(j.sourcePins.map((p) => p.id)).size === 10, String(j.sourcePins?.length));
let livePinsOk = true;
for (const p of j.sourcePins || []) {
  const ok = exists(p.path) && /^[0-9a-f]{64}$/.test(p.sha256 || '') && sha256(p.path) === p.sha256 && fs.statSync(abs(p.path)).size === p.bytes;
  check(`源文件未变 ${p.id} ${p.path.split('/').pop()}`, ok, p.sha256.slice(0, 12));
  if (!ok) livePinsOk = false;
}
check('所有源文件指纹与当前一致', livePinsOk, '');

const tokens = [
  ['回执/P-209/隔离试跑/v6-真实闭环/README.md', "evidenceMode:'auto'"],
  ['回执/P-209/隔离试跑/v6-真实闭环/README.md', 'refs:{questionId, examId}'],
  ['回执/P-209/隔离试跑/v6-真实闭环/README.md', "source:'p209-v6-exam'"],
  ['回执/P-203/objective-attempt-接口示例.md', "refs.evidenceMode==='auto' && value.self===false"],
  ['回执/P-204/relearn-path.mjs', "unitId + '-relearn'"],
  ['回执/P-204/relearn-path.mjs', "source: 'relearn'"],
  ['回执/P-204/relearn-path.mjs', "it.reasonCode === 'R2_RELEARN' ? 'R2'"],
  ['回执/P-201/todayPlan-contract-v0.3.md', "R2_RELEARN → reasonCode:'R2' + source:'dueQueue'"],
  ['回执/P-204/relearn-path.mjs', "source = dueTask ? 'dueQueue'"],
  ['学业工作台/应用/contracts/learning-evidence.json', "kind='quiz_attempt'"],
  ['学业工作台/应用/contracts/learning-evidence.json', '"value.result"']
];
for (const [p, token] of tokens) check(`源口径仍存在 ${p.split('/').pop()} :: ${token.slice(0, 26)}`, exists(p) && readText(p).includes(token), '');

check('P-209 提问摘要含两条接口草约', /quiz_attempt/.test(j.p209Ask?.askSummary || '') && /R2_RELEARN/.test(j.p209Ask?.askSummary || ''), '');
check('P-209 事件草约原文记录 evidenceMode/at/examId', /evidenceMode:'auto'/.test(j.p209Ask?.eventDraftQuote || '') && /refs:\{questionId, examId\}/.test(j.p209Ask?.eventDraftQuote || '') && /, at\}/.test(j.p209Ask?.eventDraftQuote || ''), '');
check('P-209 回炉草约原文记录 source/status', /p209-v6-exam/.test(j.p209Ask?.reviewTaskDraftQuote || '') && /status='passed'/.test(j.p209Ask?.reviewTaskDraftQuote || ''), '');
check('P-209 状态写明正式 v2-split 合入 0 行', /正式 v2-split 合入 0 行/.test(j.p209Ask?.p209Status || '') && /隔离副本/.test(j.p209Ask?.p209Status || ''), '');

check('应答 2 条且顺序 A/B', Array.isArray(j.responses) && j.responses.length === 2 && j.responses[0].id === 'A' && j.responses[1].id === 'B', j.responses?.map((r) => r.id).join(','));
const A = j.responses[0];
const B = j.responses[1];
check('A 方向 P-209→P-203', A.direction === 'P-209 → P-203', A.direction);
check('B 方向 P-209→P-204→P-201', B.direction === 'P-209 → P-204 → P-201', B.direction);
check('A/B 结论均为不可直接接线', /不能直接写 P-203 正式存储/.test(A.verdict) && /不能直接写入 P-204 或 P-201/.test(B.verdict), '');
check('A/B 对齐项非空', A.aligned.length >= 4 && B.aligned.length >= 4, `${A.aligned.length}/${B.aligned.length}`);
check('A 必做修正含 A-01—A-07 且编号唯一', A.requiredFixes.length === 7 && new Set(A.requiredFixes.map((f) => f.code)).size === 7 && A.requiredFixes.every((f) => f.owner && f.action), A.requiredFixes.map((f) => f.code).join(','));
check('B 必做修正含 B-01—B-06 且编号唯一', B.requiredFixes.length === 6 && new Set(B.requiredFixes.map((f) => f.code)).size === 6 && B.requiredFixes.every((f) => f.owner && f.action), B.requiredFixes.map((f) => f.code).join(','));

const ev = A.audit;
check('事件草约命中 kind/refs.questionId/value.self/value.correct', ['kind', 'refs.questionId', 'value.self', 'value.correct'].every((x) => ev.presentCanonical.includes(x)), ev.presentCanonical.join(','));
check('事件缺 8 个契约必填字段', ev.missingContract.length === 8 && ['id', 'ts', 'sessionId', 'refs.subject', 'refs.secId', 'refs.typeId', 'value.mode', 'value.result'].every((x) => ev.missingContract.some((m) => m.field === x)), ev.missingContract.map((m) => m.field).join(','));
check('G6 门槛字段 refs.evidenceMode 缺失', ev.missingGate.length === 1 && ev.missingGate[0].field === 'refs.evidenceMode', ev.missingGate.map((m) => m.field).join(','));
check('事件错位 2 项 evidenceMode@topLevel/at@topLevel', ev.misplaced.length === 2 && ev.misplaced.some((m) => m.from === 'evidenceMode@topLevel' && m.to === 'refs.evidenceMode') && ev.misplaced.some((m) => m.from === 'at@topLevel' && m.to === 'ts'), ev.misplaced.map((m) => m.from).join(','));
check('事件未登记扩展 3 项 examId/score/maxScore', ev.unregisteredExtras.length === 3 && ['refs.examId', 'value.score', 'value.maxScore'].every((x) => ev.unregisteredExtras.some((m) => m.field === x)), ev.unregisteredExtras.map((m) => m.field).join(','));
check('事件语义纠偏 3 项（objective_attempt 非 kind 等）', ev.semanticMismatch.length === 3 && ev.semanticMismatch.some((m) => /objective_attempt/.test(m.correction)), '');
check('事件草约 ready=false', ev.readyForFormalP203Store === false, String(ev.readyForFormalP203Store));
check('A canonicalSpec 信封六键与 G6 门槛', JSON.stringify(A.canonicalSpec.envelope) === JSON.stringify(['id', 'ts', 'kind', 'refs', 'value', 'sessionId']) && /refs\.evidenceMode==='auto' && value\.self===false/.test(A.canonicalSpec.gate), '');
check('A 待登记字段 6 项', A.canonicalSpec.pendingRegistration.length === 6 && A.canonicalSpec.pendingRegistration.includes('refs.evidenceMode') && A.canonicalSpec.pendingRegistration.includes('value.gradedBy'), A.canonicalSpec.pendingRegistration.join(','));
check('A adapter 模板含信封/refs.evidenceMode/value.result/mode', A.adapterTemplate?.event?.kind === 'quiz_attempt' && A.adapterTemplate.event.refs?.evidenceMode === 'auto' && A.adapterTemplate.event.value?.self === false && typeof A.adapterTemplate.event.value?.result === 'string' && typeof A.adapterTemplate.event.value?.mode === 'string', '');
check('A adapter 模板标注占位符不伪造', /<\.\.\.>|<\w+/.test(JSON.stringify(A.adapterTemplate.event)) && /不伪造值/.test(A.adapterTemplate.note), '');

const ta = B.audit;
check('回炉草约命中 taskId/reasonCode/questionIds/source', ['taskId', 'reasonCode', 'questionIds', 'source'].every((x) => ta.presentCanonical.includes(x)), ta.presentCanonical.join(','));
check('回炉缺 8 个 P-204 字段', ta.missingP204.length === 8 && ['unitId', 'kind', 'reasonLabel', 'title', 'shortTitle', 'minutes', 'due', 'href'].every((x) => ta.missingP204.some((m) => m.field === x)), ta.missingP204.map((m) => m.field).join(','));
check('回炉不一致 6 项', ta.mismatches.length === 6 && ['source', 'taskId', 'reasonCode', 'questionIds', 'dueDate', 'status/passedAt/nextDue'].every((x) => ta.mismatches.some((m) => m.field === x)), ta.mismatches.map((m) => m.field).join(','));
check('所有不一致项含 P-204 与 P-201 两列', ta.mismatches.every((m) => m.canonicalP204 && m.canonicalP201), '');
check('回炉本地未登记字段 5 项', ta.unregisteredLocalFields.length === 5 && ['dueDate', 'status', 'passedAt', 'nextDue', 'id'].every((x) => ta.unregisteredLocalFields.some((m) => m.field === x)), ta.unregisteredLocalFields.map((m) => m.field).join(','));
check('回炉草约 ready=false', ta.readyForFormalP204Task === false, String(ta.readyForFormalP204Task));
check('B P-204 规范 taskId=<unitId>-relearn 且 source=relearn', B.canonicalSpec.p204RelearnTask.taskId === '<unitId>-relearn' && B.canonicalSpec.p204RelearnTask.source === 'relearn' && B.canonicalSpec.p204RelearnTask.kind === 'relearn' && B.canonicalSpec.p204RelearnTask.reasonCode === 'R2_RELEARN', '');
check('B P-201 投影 reasonCode=R2 且 source=dueQueue', B.canonicalSpec.p201TodayPlanItem.reasonCode === 'R2' && B.canonicalSpec.p201TodayPlanItem.source === 'dueQueue', '');
check('B 接线步骤 5 步含问卷事件与 R2 投影', B.adapterTemplate?.steps?.length === 5 && B.adapterTemplate.steps.some((s) => /quiz_attempt/.test(s)) && B.adapterTemplate.steps.some((s) => /reasonCode=R2、source=dueQueue/.test(s)), '');

check('其他专题边界覆盖 P-201/P-205/P-206/P-208/P-210', Array.isArray(j.boundaries) && ['P-206', 'P-208', 'P-201', 'P-205', 'P-210'].every((t) => j.boundaries.some((b) => b.topic === t)), j.boundaries.map((b) => b.topic).join(','));
check('每条边界有事实与结论', j.boundaries.every((b) => b.finding.length > 20 && b.conclusion.length > 10), '');
check('P-206 边界写明 825 知识卡 vs 163 真题、不混账', /825/.test(j.boundaries.find((b) => b.topic === 'P-206').finding) && /163/.test(j.boundaries.find((b) => b.topic === 'P-206').finding) && /分开记/.test(j.boundaries.find((b) => b.topic === 'P-206').conclusion), '');
check('P-201 边界写明不得直接写 todayPlan 与 PENDING 0/2', /不得直接往 todayPlan 写任务/.test(j.boundaries.find((b) => b.topic === 'P-201').conclusion) && /PENDING 0\/2/.test(j.boundaries.find((b) => b.topic === 'P-201').conclusion), '');
check('分工覆盖 P-209/P-203/P-204/P-200 四组', Array.isArray(j.ownerActions) && j.ownerActions.length === 4 && j.ownerActions.every((g) => g.owner && Array.isArray(g.actions) && g.actions.length > 0), j.ownerActions.map((g) => g.owner.slice(0, 8)).join(','));

const s = j.summary;
check('summary 应答 2 条/修正 13 条', s.responsesTotal === 2 && s.requiredFixesTotal === 13, `${s.responsesTotal}/${s.requiredFixesTotal}`);
check('summary 事件必填 14 命中 6 缺 8、门槛缺 1', s.p209EventContractRequired === 14 && s.p209EventDraftPresent === 6 && s.p209EventMissing === 8 && s.p209EventGateMissing === 1, `${s.p209EventDraftPresent}/${s.p209EventContractRequired} missing=${s.p209EventMissing}`);
check('summary 回炉字段 12 命中 4 缺 8', s.p209TaskP204FieldsRequired === 12 && s.p209TaskDraftPresent === 4 && s.p209TaskMissing === 8, `${s.p209TaskDraftPresent}/${s.p209TaskP204FieldsRequired} missing=${s.p209TaskMissing}`);
check('summary 两个草约 ready=false、正式端到端 0/2', s.p209EventDraftReady === false && s.p209TaskDraftReady === false && s.formalEndToEndReady === 0, `e2e=${s.formalEndToEndReady}/2`);
check('summary 标注矩阵 R12 且未改 ready', s.matrixRoute === 'R12' && s.matrixRouteEndToEndReady === false && s.matrixRouteStage === 'handoff-index-ready', `${s.matrixRoute}/${s.matrixRouteStage}/${s.matrixRouteEndToEndReady}`);
check('summary 边界 5 条且对齐项 8 条', s.boundaryTopics === 5 && s.alignedTotal === 8, `${s.boundaryTopics}/${s.alignedTotal}`);

check('MD 含 0/A/B/C/D/E 五段', /## 0\. 结论先行/.test(md) && /## A\. P-209 → P-203/.test(md) && /## B\. P-209 → P-204 → P-201/.test(md) && /## C\. 与其它专题/.test(md) && /## D\. 分工动作清单/.test(md) && /## E\. 源文件指纹/.test(md), '');
check('MD 含 8/14 与 8/12 审计数字', /8\/14/.test(md) && /8\/12/.test(md), '');
check('MD 含 A-01—A-07 与 B-01—B-06', ['A-01', 'A-07', 'B-01', 'B-06'].every((x) => md.includes(x)), '');
check('MD 含 P-209 独立/边界声明与 0/2', /不写 P-209/.test(md) && /0\/2/.test(md), '');
check('MD 含 10 条源文件 SHA 指纹', (md.match(/\b[0-9a-f]{64}\b/g) || []).length === 10, String((md.match(/\b[0-9a-f]{64}\b/g) || []).length));
check('MD 无 undefined 输出', !/undefined/.test(md), '');

const matrix = readJson('回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json');
const r12 = matrix.routes.find((r) => r.id === 'R12');
check('矩阵 R12 仍为 handoff-index-ready 且 ready=false', r12 && r12.stage === 'handoff-index-ready' && r12.endToEndReady === false, `${r12?.stage}/${r12?.endToEndReady}`);

const p200 = readJson('状态/P-200.json');
check('P-200 状态 lastReceipt 指向本轮应答回执', p200.lastReceipt === '回执/P-200/20261230-20点P209接口应答回执.md' && exists(p200.lastReceipt), p200.lastReceipt);
check('P-200 状态 nextAction 登记 P209 接口应答', /【P-200 20:18 P209接口应答】/.test(p200.nextAction || '') && /6\/14/.test(p200.nextAction || '') && /4\/12/.test(p200.nextAction || '') && /缺 8 项/.test(p200.nextAction || ''), '');
check('P-200 状态 notes 追加本接记录', /2026-12-30 20:18.*P209 接口需求应答|P209 接口需求应答.*2026-12-30 20:18/.test(p200.notes || '') && /不写 P-209/.test(p200.notes || ''), '');
check('P-200 状态 focus 未塞入 P-209', Array.isArray(p200.focus) && !p200.focus.includes('P-209'), (p200.focus || []).join(','));

const receipt = '回执/P-200/20261230-20点P209接口应答回执.md';
const outTxt = '回执/P-200/20261230-20点P209接口应答验收实跑输出.txt';
check('本轮回执存在且含关键结论', exists(receipt) && /6\/14/.test(readText(receipt)) && /4\/12/.test(readText(receipt)) && /0\/2/.test(readText(receipt)), receipt);
check('验收实跑输出已生成（由本轮命令落盘）', exists(outTxt) && readText(outTxt).includes('P-200→P-209 接口需求应答验收实跑输出'), outTxt);

console.log(lines.join('\n'));
console.log(`\nRESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${passed}/${passed + failures.length}`);
if (failures.length) console.log('FAILED: ' + failures.join(' | '));
process.exit(failures.length === 0 ? 0 : 1);
