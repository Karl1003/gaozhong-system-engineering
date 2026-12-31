import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/topic-interop-console/v1.0';
const OUT_JSON = '20261230-P200专题互通能力查询台.json';
const OUT_MD = '20261230-P200专题互通能力查询台.md';
const MATRIX_JSON = '回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json';
const COLLAB_JSON = '回执/P-200/p209-collab/20261230-P200-P209对接协作台.json';
const PATCH_REVIEW_JSON = '回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.json';
const P401_COVERAGE_JSON = '回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json';
const P401_TRIAGE_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P200-P401题关系缺口分诊.json';
const P401_TRIAGE_MD = '回执/P-200/p401-schema-gap-triage/20261231-P200-P401题关系缺口分诊.md';
const P401_TRIAGE_CSV = '回执/P-200/p401-schema-gap-triage/20261231-P200-P401题关系缺口分诊.csv';
const P401_FIVE_CSV = '回执/P-200/p401-schema-gap-triage/20261231-P401五题优先补关系建议.csv';
const P401_FIVE_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P401五题优先补关系建议.json';
const P401_SCHEMA_DRAFT_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P401扩节schema草案.json';
const P401_SCHEMA_DRAFT_MD = '回执/P-200/p401-schema-gap-triage/20261231-P401扩节schema草案.md';
const P401_PARTIAL_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P401五题部分可用-归属决策单.json';
const P401_PARTIAL_MD = '回执/P-200/p401-schema-gap-triage/20261231-P401五题部分可用-归属决策单.md';
const P401_YWYY_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P401语文英语整科建节设计草案.json';
const P401_YWYY_MD = '回执/P-200/p401-schema-gap-triage/20261231-P401语文英语整科建节设计草案.md';
const P401_BOARD_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P401题关系补齐-owner总决策板.json';
const P401_BOARD_MD = '回执/P-200/p401-schema-gap-triage/20261231-P401题关系补齐-owner总决策板.md';
const P401_OPTIONA_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P401语文英语-map选项A结构模拟.json';
const P301_MAP_PROPOSAL_JSON = '回执/P-200/p401-schema-gap-triage/20261231-P301-map-exam域12节增补提案.json';
const P301_MAP_PROPOSAL_MD = '回执/P-200/p401-schema-gap-triage/20261231-P301-map-exam域12节增补提案.md';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const metaOf = (p) => ({ path: p, exists: fs.existsSync(rel(p)), bytes: fs.existsSync(rel(p)) ? fs.statSync(rel(p)).size : 0, sha256: fs.existsSync(rel(p)) ? crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex') : null });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const matrix = readJson(MATRIX_JSON);
const collab = readJson(COLLAB_JSON);
const patchReview = readJson(PATCH_REVIEW_JSON);
const p401Coverage = readJson(P401_COVERAGE_JSON);
const p401CoverageMeta = metaOf(P401_COVERAGE_JSON);
const p401Triage = readJson(P401_TRIAGE_JSON);
const p401TriageMeta = metaOf(P401_TRIAGE_JSON);
const p401Five = readJson(P401_FIVE_JSON);
const p401FiveMeta = metaOf(P401_FIVE_JSON);
const p401SchemaDraft = readJson(P401_SCHEMA_DRAFT_JSON);
const p401SchemaDraftMeta = metaOf(P401_SCHEMA_DRAFT_JSON);
const p401Partial = readJson(P401_PARTIAL_JSON);
const p401PartialMeta = metaOf(P401_PARTIAL_JSON);
const p401Ywyy = readJson(P401_YWYY_JSON);
const p401YwyyMeta = metaOf(P401_YWYY_JSON);
const p401Board = readJson(P401_BOARD_JSON);
const p401BoardMeta = metaOf(P401_BOARD_JSON);
const p401OptionA = readJson(P401_OPTIONA_JSON);
const p401OptionAMeta = metaOf(P401_OPTIONA_JSON);
const p301MapProposal = readJson(P301_MAP_PROPOSAL_JSON);
const p301MapProposalMeta = metaOf(P301_MAP_PROPOSAL_JSON);

const liveStates = matrix.topics.map((t) => {
  const exists = fs.existsSync(rel(t.stateFile));
  if (!exists) return { topicId: t.id, path: t.stateFile, exists: false };
  const s = readJson(t.stateFile);
  const lastReceipt = s.lastReceipt || null;
  return {
    topicId: t.id,
    path: t.stateFile,
    exists: true,
    updatedAt: s.updatedAt || null,
    status: s.status || null,
    lastReceipt,
    lastReceiptExists: lastReceipt ? fs.existsSync(rel(lastReceipt)) : null,
    nextActionHead: typeof s.nextAction === 'string' ? s.nextAction.slice(0, 220) : null
  };
});
const liveById = Object.fromEntries(liveStates.map((x) => [x.topicId, x]));

const sharedKeys = [
  { key: 'subject', meaning: '学科代码', values: ['SX', 'WL', 'HX', 'SW', 'YW', 'YY', 'unassigned', '(空串)'], producers: ['P-206 exam-structured 六科文件', 'P-209 题库转化', 'P-201/P-208 阶段包'], consumers: ['P-200 adapter SUBJECTS', 'P-203 证据信封 refs.subject', 'P-206 考法卡 subject'], constraint: 'P-200 adapter SUBJECTS 含空串；P-206 unassigned 6 条不当六科；P-203 refs.subject 必须是 SUBJECTS 内值', evidence: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs; content/knowledge/exam-structured/meta.json' },
  { key: 'unitId', meaning: '学习单元/节 ID（书→单元→节）', values: ['SX-4-4', 'SX-4-5', 'WL-3-4', 'YW-1-1', 'YY-0-2', 'HX-1-2', 'SW-1-2'], producers: ['P-205 unitId-targetId-map', 'P-208 stage-pack slice/nextUnit', 'P-201 todayPlan'], consumers: ['P-204 relearnTask.taskId=<unitId>-relearn', 'P-210 六科首学', 'P-200 adapter'], constraint: 'adapter 取 relation.unitId 或 relation.secId；P-204 taskId 必须 unitId + "-relearn"', evidence: '回执/P-205/unitId-targetId-map.v1.1.json; 回执/P-208/stage-pack.example.v0.1.json' },
  { key: 'questionId', meaning: '题号', values: ['SX-4-4 候选客观题ID', 'GK2026-SX-01 … GK2026-SX-19'], producers: ['P-203 客观题候选25', 'P-209 v8 19题整卷', 'P-401 题关系映射'], consumers: ['P-203 证据信封 refs.questionId', 'P-204 questionIds', 'P-209 reviewTask'], constraint: 'P-200 adapter 必须提供 P-401 关系（subject/secId/typeId/unitId/level）；fixture 3 条不是正式映射；缺关系 E_QUESTION_RELATION', evidence: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs; 回执/P-209/隔离试跑/v8-数学19题整卷/questions.json' },
  { key: 'examId', meaning: '试卷/整卷 ID', values: ['GK2026-SX', '其它 P-209 整卷'], producers: ['P-209 整卷'], consumers: ['P-209 本地状态 / P-200 adapter localOnly'], constraint: 'P-200 adapter 把 examId 放 localOnly，并列入 droppedUnregistered；不写入 P-203 信封 refs', evidence: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs' },
  { key: 'cardId', meaning: 'P-206 考法卡/知识卡 ID', values: ['SX-...', 'WL-...', 'SW-GN-130 等'], producers: ['P-206 exam-structured 825 条'], consumers: ['P-206→P-210 题卡映射提案（12 examId proposed）', 'P-200 R4 供给包候选（accepted:false）'], constraint: 'P-206 825 知识卡 ≠ P-209 163 真题覆盖；题卡映射 0 确认；候选卡不得直接当方法卡工具', evidence: 'content/knowledge/exam-structured/meta.json; 回执/P-200/p210-release-board/20261230-P210六科首学放行板.json' },
  { key: 'taskId', meaning: '学习任务 ID', values: ['<unitId>-relearn', 'P-201 todayPlan item.taskId'], producers: ['P-204 relearnTask', 'P-201 todayPlan'], consumers: ['P-201 todayPlan', 'P-204 回炉队列'], constraint: 'P-200 adapter 只投影 R2_RELEARN；P-204 source=relearn、P-201 source=dueQueue', evidence: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs' },
  { key: 'source', meaning: '任务/项目来源枚举（分域）', values: ['P-204: relearn', 'P-201: dueQueue / phasePack', 'P-209 本地: p209-v8-exam 仅 localOnly'], producers: ['P-204', 'P-201', 'P-209 本地'], consumers: ['P-201 todayPlan', 'P-204 回炉队列'], constraint: '禁止把 p209-v8-exam 写进 P-204/P-201 的 source 枚举；P-200 adapter 会投影为 relearn/dueQueue', evidence: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs; 回执/P-209/20261230-v2split最小补丁包-设计稿-v0.1.md §六' },
  { key: 'evidenceMode', meaning: '证据模式', values: ['auto', 'self'], producers: ['P-209 草约事件'], consumers: ['P-203 证据信封 refs.evidenceMode'], constraint: 'P-200 adapter 只接 auto；self:true 客观草约抛 E_SELF_FALSE；主观自评留本地，不走 P-203 auto', evidence: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs; 回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.json' },
  { key: 'methodologyStatus', meaning: 'P-209 真题方法卡状态词表', values: ['pending-deep-card', 'needs-answer-verification', 'method-card-drafted', 'method-card-reviewed', 'method-card-repair'], producers: ['P-209 题库转化 conversion-report'], consumers: ['P-209 方法卡/整卷', 'P-200 协作台只读快照'], constraint: '有卡≠已核：method-card-drafted 19 全 draft；禁止用 283 导引方法名/819 卡名子串自动填充', evidence: '回执/P-209/20261230-P209-P200对接回传-Q1-Q4与适配器自检.md' },
  { key: 'reviewStatus', meaning: '方法卡复核状态', values: ['draft', 'verified', 'needs-repair'], producers: ['P-209 方法卡 schema p209/method-card/v0.2 及 v13/v14 pack-yw/pack-yy v0.1'], consumers: ['P-209 v7/v9/v10/v13/v14 方法卡', 'P-200 p209-method-cards-bridge 只读投影桥'], constraint: '五版 149 卡全 draft、verified=0；v10/v13/v14 的 review 对象 status=draft 不等于 verified；P-200 不替 P-209 改状态', evidence: '回执/P-200/p209-method-cards-bridge/20261230-P200-P209方法卡回顾投影总桥.json' }
];

const busRoutes = {
  B1: ['R01', 'R02', 'R03', 'R10', 'R11'],
  B2: ['R08', 'R09', 'R13'],
  B3: ['R04', 'R05'],
  B4: ['R06', 'R07'],
  B5: ['R03', 'R11'],
  B6: ['R12']
};

const p209State = readJson('状态/P-209.json');
const p209ReceiptText = readText(p209State.lastReceipt);
const p209ReceiptMeta = metaOf(p209State.lastReceipt);
const P209_V10_RECEIPT = '回执/P-209/20261230-应试专项冲刺-生物22题方法卡与v8适配器.md';
const p209V10ReceiptText = fs.existsSync(rel(P209_V10_RECEIPT)) ? readText(P209_V10_RECEIPT) : '';
const P209_V7_RECEIPT = '回执/P-209/20261230-应试专项冲刺-v7第五步回顾校准交互.md';
const p209V7ReceiptText = fs.existsSync(rel(P209_V7_RECEIPT)) ? readText(P209_V7_RECEIPT) : '';
const P209_V9_RECEIPT = '回执/P-209/20261230-应试专项冲刺-化学19题五步方法卡.md';
const p209V9ReceiptText = fs.existsSync(rel(P209_V9_RECEIPT)) ? readText(P209_V9_RECEIPT) : '';
const p209V7Dir = '回执/P-209/隔离试跑/v7-做题方法论';
const p209V9Dir = '回执/P-209/隔离试跑/v9-化学19题方法卡';
const p209V10Dir = '回执/P-209/隔离试跑/v10-生物22题方法卡';
const p209V11Dir = '回执/P-209/隔离试跑/v11-生物22题整卷闭环';
const p209V11Questions = readJson(p209V11Dir + '/questions.json');
const p209V11Report = readJson(p209V11Dir + '/build-report.json');
const p209V11Evidence = readJson(p209V11Dir + '/evidence/runtime-evidence.json');
const p209V11AppText = readText(p209V11Dir + '/app.js');
const p209V11Cards = readJson(p209V11Dir + '/data/method-cards-bio.json').cards || [];
const p209V11State = p209V11Evidence.finalState || {};
const p209V11Assertions = Array.isArray(p209V11Evidence.assertions) ? p209V11Evidence.assertions : [];
const p209V11Checks = Object.keys(p209V11Report.checks || {});
const p209V11AllChecksTrue = p209V11Checks.length > 0 && p209V11Checks.every((k) => p209V11Report.checks[k] === true);
const p209V11StorageKey = (p209V11AppText.match(/const STORAGE_KEY = '([^']+)'/) || [])[1] || null;
const p209V11QuestionList = Array.isArray(p209V11Questions.questions) ? p209V11Questions.questions : [];
const p209V11ReviewTask = p209V11State.reviewTask || null;
const p209V11Attempt = p209V11State.attempt || null;
const p209V11SelfEval = p209V11State.selfEval || {};
const p209V11ReflectionKeys = p209V11State.reflection ? Object.keys(p209V11State.reflection) : [];
const p209V11CardEmbedded = p209V11QuestionList.filter((q) => q && q.method && typeof q.method === 'object').length;
const P209_V11_RECEIPT = '回执/P-209/20261230-应试专项冲刺-生物22题整卷闭环.md';
const p209V11ReceiptText = fs.existsSync(rel(P209_V11_RECEIPT)) ? readText(P209_V11_RECEIPT) : '';
const P209_V12_RECEIPT = '回执/P-209/20261230-应试专项冲刺-化学19题整卷闭环.md';
const p209V12ReceiptText = fs.existsSync(rel(P209_V12_RECEIPT)) ? readText(P209_V12_RECEIPT) : '';
const p209V12Dir = '回执/P-209/隔离试跑/v12-化学19题整卷闭环';
const p209V12Questions = readJson(p209V12Dir + '/questions.json');
const p209V12Report = readJson(p209V12Dir + '/build-report.json');
const p209V12Evidence = readJson(p209V12Dir + '/evidence/runtime-evidence.json');
const p209V12AppText = readText(p209V12Dir + '/app.js');
const p209V12Cards = readJson(p209V12Dir + '/data/method-cards-chem.json').cards || [];
const p209V12State = p209V12Evidence.finalState || {};
const p209V12Assertions = Array.isArray(p209V12Evidence.assertions) ? p209V12Evidence.assertions : [];
const p209V12Checks = Object.keys(p209V12Report.checks || {});
const p209V12AllChecksTrue = p209V12Checks.length > 0 && p209V12Checks.every((k) => p209V12Report.checks[k] === true);
const p209V12StorageKey = (p209V12AppText.match(/const STORAGE_KEY = '([^']+)'/) || [])[1] || null;
const p209V12QuestionList = Array.isArray(p209V12Questions.questions) ? p209V12Questions.questions : [];
const p209V12ReviewTask = p209V12State.reviewTask || null;
const p209V12Attempt = p209V12State.attempt || null;
const p209V12SelfEval = p209V12State.selfEval || {};
const p209V12SelfEvalSummary = Object.fromEntries(p209V12QuestionList.filter((q) => q.kind === 'subjective').map((q) => [q.id, p209V12SelfEval[q.id]?.rating || 'unrated']));
const p209V12ReflectionKeys = p209V12State.reflection ? Object.keys(p209V12State.reflection) : [];
const p209V12CardEmbedded = p209V12QuestionList.filter((q) => q && q.method && typeof q.method === 'object').length;
const P209_V13_RECEIPT = '回执/P-209/20261230-应试专项冲刺-语文22题方法卡.md';
const p209V13ReceiptText = fs.existsSync(rel(P209_V13_RECEIPT)) ? readText(P209_V13_RECEIPT) : '';
const p209V13Dir = '回执/P-209/隔离试跑/v13-语文22题方法卡';
const p209V13IndexText = readText(p209V13Dir + '/index.html');
const p209V13Data = readJson(p209V13Dir + '/data/method-cards-yw.json');
const p209V13Cards = p209V13Data.cards || [];
const p209V13Report = readJson(p209V13Dir + '/build-report.json');
const p209V13Evidence = readJson(p209V13Dir + '/evidence/runtime-evidence.json');
const p209V13AppText = readText(p209V13Dir + '/app.js');
const p209V13Checks = Object.keys(p209V13Report.checks || {});
const p209V13AllChecksTrue = p209V13Checks.length > 0 && p209V13Checks.every((k) => p209V13Report.checks[k] === true);
const P209_V14_RECEIPT = '回执/P-209/20261230-应试专项冲刺-英语67题方法卡.md';
const p209V14ReceiptText = fs.existsSync(rel(P209_V14_RECEIPT)) ? readText(P209_V14_RECEIPT) : '';
const p209V14Dir = '回执/P-209/隔离试跑/v14-英语67题方法卡';
const p209V14IndexText = readText(p209V14Dir + '/index.html');
const p209V14Data = readJson(p209V14Dir + '/data/method-cards-yy.json');
const p209V14Cards = p209V14Data.cards || [];
const p209V14Report = readJson(p209V14Dir + '/build-report.json');
const p209V14Evidence = readJson(p209V14Dir + '/evidence/runtime-evidence.json');
const p209V14AppText = readText(p209V14Dir + '/app.js');
const p209V14Checks = Object.keys(p209V14Report.checks || {});
const p209V14AllChecksTrue = p209V14Checks.length > 0 && p209V14Checks.every((k) => p209V14Report.checks[k] === true);
const P209_V15_RECEIPT = '回执/P-209/20261231-应试专项冲刺-英语67题整卷闭环.md';
const p209V15ReceiptText = fs.existsSync(rel(P209_V15_RECEIPT)) ? readText(P209_V15_RECEIPT) : '';
const p209V15Dir = '回执/P-209/隔离试跑/v15-英语67题整卷闭环';
const p209V15QuestionList = readJson(p209V15Dir + '/questions.json').questions || [];
const p209V15Report = readJson(p209V15Dir + '/build-report.json');
const p209V15Evidence = readJson(p209V15Dir + '/evidence/runtime-evidence.json');
const p209V15AppText = readText(p209V15Dir + '/app.js');
const p209V15Checks = Object.keys(p209V15Report.checks || {});
const p209V15AllChecksTrue = p209V15Checks.length > 0 && p209V15Checks.every((k) => p209V15Report.checks[k] === true);
const p209V15Assertions = (p209V15Evidence.assertions || []).length;
const p209V15AssertionsOk = (p209V15Evidence.assertions || []).filter((a) => a.ok === true).length;
const p209V15State = p209V15Evidence.finalState || {};
const p209V15Attempt = p209V15State.attempt || {};
const p209V15ReviewTask = p209V15State.reviewTask || {};
const p209V15SelfEvalSummary = Object.fromEntries(p209V15QuestionList.filter((q) => q.kind === 'short' || q.kind === 'essay').map((q) => [q.id, p209V15State.selfEval?.[q.id]?.rating || 'unrated']));
const p209V15Kinds = p209V15QuestionList.reduce((m, q) => { m[q.kind] = (m[q.kind] || 0) + 1; return m; }, {});
const p209V15CardEmbedded = p209V15QuestionList.filter((q) => q && q.method && typeof q.method === 'object').length;
const p209V15StorageKey = (p209V15AppText.match(/const STORAGE_KEY = '([^']+)'/) || [])[1] || null;
const P209_V16_RECEIPT = '回执/P-209/20261231-应试专项冲刺-语文22题整卷闭环.md';
const p209V16ReceiptText = fs.existsSync(rel(P209_V16_RECEIPT)) ? readText(P209_V16_RECEIPT) : '';
const p209V16Dir = '回执/P-209/隔离试跑/v16-语文22题整卷闭环';
const p209V16QuestionList = readJson(p209V16Dir + '/questions.json').questions || [];
const p209V16Report = readJson(p209V16Dir + '/build-report.json');
const p209V16Evidence = readJson(p209V16Dir + '/evidence/runtime-evidence.json');
const p209V16AppText = readText(p209V16Dir + '/app.js');
const p209V16Checks = Object.keys(p209V16Report.checks || {});
const p209V16AllChecksTrue = p209V16Checks.length > 0 && p209V16Checks.every((k) => p209V16Report.checks[k] === true);
const p209V16Assertions = (p209V16Evidence.assertions || []).length;
const p209V16AssertionsOk = (p209V16Evidence.assertions || []).filter((a) => a.ok === true).length;
const p209V16State = p209V16Evidence.finalState || {};
const p209V16Attempt = p209V16State.attempt || {};
const p209V16ReviewTask = p209V16State.reviewTask || {};
const p209V16SelfEvalSummary = Object.fromEntries(p209V16QuestionList.filter((q) => q.kind === 'short' || q.kind === 'essay').map((q) => [q.id, p209V16State.selfEval?.[q.id]?.rating || 'unrated']));
const p209V16Kinds = p209V16QuestionList.reduce((m, q) => { m[q.kind] = (m[q.kind] || 0) + 1; return m; }, {});
const p209V16CardEmbedded = p209V16QuestionList.filter((q) => q && q.method && typeof q.method === 'object').length;
const p209V16StorageKey = (p209V16AppText.match(/const STORAGE_KEY = '([^']+)'/) || [])[1] || null;
const P200_BRIDGE_DIR = '回执/P-200/p209-v15-v16-exam-bridge';
const P200_V15_PROBE_JSON = P200_BRIDGE_DIR + '/20261231-P200-P209v15英语整卷适配探针.json';
const P200_V15_PROBE_MD = P200_BRIDGE_DIR + '/20261231-P200-P209v15英语整卷适配探针.md';
const P200_V15_BASELINE_JSON = P200_BRIDGE_DIR + '/20261231-P200-P209v15安全投影演练基线.json';
const P200_V16_PROBE_JSON = P200_BRIDGE_DIR + '/20261231-P200-P209v16语文整卷适配探针.json';
const P200_V16_PROBE_MD = P200_BRIDGE_DIR + '/20261231-P200-P209v16语文整卷适配探针.md';
const P200_V16_BASELINE_JSON = P200_BRIDGE_DIR + '/20261231-P200-P209v16安全投影演练基线.json';
const p200V15Probe = readJson(P200_V15_PROBE_JSON);
const p200V15Baseline = readJson(P200_V15_BASELINE_JSON);
const p200V16Probe = readJson(P200_V16_PROBE_JSON);
const p200V16Baseline = readJson(P200_V16_BASELINE_JSON);
const bridgeSummary = (probe, baseline, probeJsonPath, probeMdPath, baselinePath) => ({
  verdict: probe.verdict,
  findings: probe.findings.length,
  objectiveDrafts: probe.extraction.counts.objectiveDrafts,
  objectiveCorrect: probe.extraction.counts.objectiveCorrect,
  objectiveWrong: probe.extraction.counts.objectiveWrong,
  objectiveKinds: probe.extraction.objectiveKinds,
  subjectiveSelfEval: probe.extraction.counts.subjectiveSelfEval,
  subjectiveRated: probe.extraction.counts.subjectiveRated,
  actionableReviewTasks: probe.extraction.counts.actionableReviewTasks,
  heldReviewTasks: probe.extraction.counts.heldReviewTasks,
  noRelationsFailed: probe.probes.adaptNoRelations.failed,
  noRelationsCode: (probe.probes.adaptNoRelations.failureCodes || [])[0] || null,
  fixtureOnly: probe.probes.adaptFixtureSingleRelation.fixtureOnly === true,
  fixtureOk: probe.probes.adaptFixtureSingleRelation.ok,
  fixtureBlocked: probe.probes.adaptFixtureSingleRelation.blocked,
  passedGuardCode: probe.probes.rawPassedReviewTaskProjection.rawAdapterWouldProject.code,
  pendingFixtureTasks: probe.probes.pendingReviewTaskProjection.fixtureSingleRelation.tasks,
  pendingFixtureMinutes: probe.probes.pendingReviewTaskProjection.fixtureSingleRelation.p204Task.minutes,
  safeBaselineVerdict: baseline.verdict,
  safeBaselineAttempted: baseline.objective.attempted,
  safeBaselineAdapted: baseline.objective.adapted,
  safeBaselineRejected: baseline.objective.rejected,
  safeBaselineSubjectiveCount: baseline.subjectiveSelfEval.count,
  probeJson: metaOf(probeJsonPath),
  probeMd: metaOf(probeMdPath),
  safeBaselineJson: metaOf(baselinePath)
});
const p200V15Bridge = bridgeSummary(p200V15Probe, p200V15Baseline, P200_V15_PROBE_JSON, P200_V15_PROBE_MD, P200_V15_BASELINE_JSON);
const p200V16Bridge = bridgeSummary(p200V16Probe, p200V16Baseline, P200_V16_PROBE_JSON, P200_V16_PROBE_MD, P200_V16_BASELINE_JSON);
const P200_P401_MERGE_DIR = '回执/P-200/p401-candidate-merge-pack-isolated';
const P200_P209_PATCH_REVIEW_JSON = '回执/P-200/p209-v2split-patch-isolated-review/20261231-P200-P209v2split隔离补丁包只读复核.json';
const P200_P209_PATCH_REVIEW_MD = '回执/P-200/p209-v2split-patch-isolated-review/20261231-P200-P209v2split隔离补丁包只读复核.md';
const p200P209PatchReview = readJson(P200_P209_PATCH_REVIEW_JSON);
const p200P209PatchReviewSummary = {
  verdict: p200P209PatchReview.summary.verdict,
  boundary: p200P209PatchReview.boundary,
  candidate: {
    relative: p200P209PatchReview.candidate.relative,
    files: p200P209PatchReview.candidate.files,
    readme: p200P209PatchReview.candidate.readme,
    readmeDeclaresPass: p200P209PatchReview.candidate.readmeDeclaresPass,
    readmeDeclaresNoMerge: p200P209PatchReview.candidate.readmeDeclaresNoMerge,
    readmeStaleAgainstEvidence: p200P209PatchReview.candidate.readmeStaleAgainstEvidence,
    readmeMatchesAssertionCount: p200P209PatchReview.candidate.readmeMatchesAssertionCount,
    readmeMatchesSandboxHash: p200P209PatchReview.candidate.readmeMatchesSandboxHash,
    readmeMatchesSandboxBytes: p200P209PatchReview.candidate.readmeMatchesSandboxBytes,
    evidencePatchVersion: p200P209PatchReview.candidate.evidencePatchVersion,
    evidenceGeneratedAt: p200P209PatchReview.candidate.evidenceGeneratedAt
  },
  requiredTotal: p200P209PatchReview.summary.requiredTotal,
  directFixed: p200P209PatchReview.summary.directFixed,
  boundaryDeferred: p200P209PatchReview.summary.boundaryDeferred,
  openRequired: p200P209PatchReview.summary.openRequired,
  advisoryTotal: p200P209PatchReview.summary.advisoryTotal,
  advisoryFixed: p200P209PatchReview.summary.advisoryFixed,
  extraFindingsTotal: p200P209PatchReview.summary.extraFindingsTotal,
  extraFindingsOpen: p200P209PatchReview.summary.extraFindingsOpen,
  readmeStaleAgainstEvidence: p200P209PatchReview.summary.readmeStaleAgainstEvidence,
  evidenceConsistent: p200P209PatchReview.summary.evidenceConsistent,
  baselineOk: p200P209PatchReview.summary.baselineOk,
  checks: p200P209PatchReview.checks.map((c) => ({ id: c.id, originalSeverity: c.originalSeverity, outcome: c.outcome })),
  extraFindings: p200P209PatchReview.extraFindings,
  evidence: {
    assertionTotal: p200P209PatchReview.evidence.assertionTotal,
    assertionPassed: p200P209PatchReview.evidence.assertionPassed,
    assertionFailed: p200P209PatchReview.evidence.assertionFailed,
    runtimeClean: p200P209PatchReview.evidence.runtimeClean,
    runtimeSteps: p200P209PatchReview.evidence.runtimeSteps,
    runtimeScreenshots: p200P209PatchReview.evidence.runtimeScreenshots,
    buildChecks48: p200P209PatchReview.evidence.buildChecks48,
    knockoutsOk: p200P209PatchReview.evidence.knockoutsOk,
    sandboxHashMatches: p200P209PatchReview.evidence.sandboxHashMatches,
    sandboxIndex: p200P209PatchReview.evidence.sandboxIndex,
    reportOk: p200P209PatchReview.evidence.reportOk,
    compare: p200P209PatchReview.evidence.compare
  },
  formalBaseline: {
    files: p200P209PatchReview.formalBaseline.files,
    noExamDirOrAcceptScript: p200P209PatchReview.formalBaseline.noExamDirOrAcceptScript,
    insertionHashesMatch: p200P209PatchReview.formalBaseline.insertionHashesMatch
  },
  boundaryFacts: p200P209PatchReview.boundaryFacts,
  nextRoundRequirements: p200P209PatchReview.nextRoundRequirements,
  reviewJson: metaOf(P200_P209_PATCH_REVIEW_JSON),
  reviewMd: metaOf(P200_P209_PATCH_REVIEW_MD)
};
const P200_P401_MERGE_REPORT = P200_P401_MERGE_DIR + '/20261231-P401候选合并包隔离试跑报告.json';
const p200P401MergeReport = readJson(P200_P401_MERGE_REPORT);
const p200P401MergePack = {
  status: p200P401MergeReport.status,
  boundary: p200P401MergeReport.boundary,
  targetQuestions: p200P401MergeReport.summary.targetQuestions,
  targetMapped: p200P401MergeReport.summary.targetMapped,
  targetBySource: p200P401MergeReport.summary.targetBySource,
  aliasRulesAdded: p200P401MergeReport.summary.aliasRulesAdded,
  aliasesAddedBySubject: p200P401MergeReport.summary.aliasesAddedBySubject,
  typesSections: p200P401MergeReport.summary.typesSections,
  typesTotal: p200P401MergeReport.summary.typesTotal,
  map: p200P401MergeReport.summary.map,
  candidateQuestionMap: p200P401MergeReport.summary.candidateQuestionMap,
  collateralEntries: p200P401MergeReport.summary.collateralEntries.length,
  changedExistingEntries: p200P401MergeReport.summary.changedExistingEntries.length,
  projection: {
    v15: p200P401MergeReport.p209.v15,
    v16: p200P401MergeReport.p209.v16
  },
  reportJson: metaOf(P200_P401_MERGE_REPORT),
  reportMd: metaOf(P200_P401_MERGE_DIR + '/20261231-P401候选合并包隔离试跑报告.md'),
  candidateTypesJson: metaOf(P200_P401_MERGE_DIR + '/candidate-types.json'),
  candidateMapJson: metaOf(P200_P401_MERGE_DIR + '/candidate-map.json'),
  candidateQuestionMapJson: metaOf(P200_P401_MERGE_DIR + '/candidate-question-map.json'),
  candidateRelationsJson: metaOf(P200_P401_MERGE_DIR + '/candidate-question-relations-163.json')
};
const p209V7Cards = readJson(p209V7Dir + '/data/method-cards-math.json').cards || [];
const p209V9Data = readJson(p209V9Dir + '/data/method-cards-chem.json');
const p209V9Cards = p209V9Data.cards || [];
const p209V10Data = readJson(p209V10Dir + '/data/method-cards-bio.json');
const p209V10Cards = p209V10Data.cards || [];
const p209V8Adapter = readJson('回执/P-209/隔离试跑/v8-数学19题整卷/evidence/p200-adapter-check.json');
const p209V8VerifyText = readText('回执/P-209/隔离试跑/v8-数学19题整卷/verify.mjs');
const p209V8Report = readJson('回执/P-209/隔离试跑/v8-数学19题整卷/build-report.json');
const p209V7Evidence = readJson(p209V7Dir + '/evidence/runtime-evidence.json');
const p209V9Evidence = readJson(p209V9Dir + '/evidence/runtime-evidence.json');
const p209V7Report = readJson(p209V7Dir + '/build-report.json');
const p209V9Report = readJson(p209V9Dir + '/build-report.json');
const p209V10Report = readJson(p209V10Dir + '/build-report.json');
const p209V10Evidence = readJson(p209V10Dir + '/evidence/runtime-evidence.json');
const p209V7AppText = readText(p209V7Dir + '/app.js');
const p209V9AppText = readText(p209V9Dir + '/app.js');
const p209V10AppText = readText(p209V10Dir + '/app.js');
const p209V8Assertions = (p209V8VerifyText.match(/addAssert\(/g) || []).length;
const p209MultiPartialRule = p209V8Report.checks?.multiPartialRule === true;
const p209V7Assertions = p209V7Evidence.totalAssertions || 0;
const p209V9Assertions = p209V9Evidence.totalAssertions || 0;
const p209V7Checks = Object.keys(p209V7Report.checks || {});
const p209V9Checks = Object.keys(p209V9Report.checks || {});
const p209V7AllChecksTrue = p209V7Checks.length > 0 && p209V7Checks.every((k) => p209V7Report.checks[k] === true);
const p209V9AllChecksTrue = p209V9Checks.length > 0 && p209V9Checks.every((k) => p209V9Report.checks[k] === true);
const p209V7ReviewKey = (p209V7AppText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const p209V9ReviewKey = (p209V9AppText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const p209V9ReviewKeyInPage = p209V9ReviewKey ? readText(p209V9Dir + '/index.html').includes(p209V9ReviewKey) || p209V9AppText.includes(p209V9ReviewKey) : false;
const p209V10Checks = Object.keys(p209V10Report.checks || {});
const p209V10AllChecksTrue = p209V10Checks.length > 0 && p209V10Checks.every((k) => p209V10Report.checks[k] === true);
const p209V10ProgressKey = (p209V10AppText.match(/const PROGRESS_KEY = '([^']+)'/) || [])[1] || null;
const p209V10ReviewKey = (p209V10AppText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const p209V10MetricsKey = (p209V10AppText.match(/const METRICS_KEY = '([^']+)'/) || [])[1] || null;
const p209V10DraftCount = p209V10Cards.filter((c) => c.reviewStatus === 'draft').length;
const p209V10VerifiedCount = p209V10Cards.filter((c) => c.reviewStatus === 'verified').length;
const p209V10ReviewObjCount = p209V10Cards.filter((c) => c && typeof c.review === 'object' && c.review !== null).length;
const p209V10ReviewDraftCount = p209V10Cards.filter((c) => c?.review?.status === 'draft').length;
const p209V10ToolChoices = p209V10Cards.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0);
const p209V13DraftCount = p209V13Cards.filter((c) => c.reviewStatus === 'draft').length;
const p209V13VerifiedCount = p209V13Cards.filter((c) => c.reviewStatus === 'verified').length;
const p209V13ToolChoices = p209V13Cards.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0);
const p209V13ReviewObjCount = p209V13Cards.filter((c) => c && typeof c.review === 'object' && c.review !== null).length;
const p209V13ReviewDraftCount = p209V13Cards.filter((c) => c?.review?.status === 'draft').length;
const p209V13PackSchema = (p209V13IndexText.match(/"schema":"([^"]+)"/) || [])[1] || null;
const p209V13ReviewKey = (p209V13AppText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const p209V13ProgressKey = (p209V13AppText.match(/const PROGRESS_KEY = '([^']+)'/) || [])[1] || null;
const p209V13MetricsKey = (p209V13AppText.match(/const METRICS_KEY = '([^']+)'/) || [])[1] || null;
const p209V14DraftCount = p209V14Cards.filter((c) => c.reviewStatus === 'draft').length;
const p209V14VerifiedCount = p209V14Cards.filter((c) => c.reviewStatus === 'verified').length;
const p209V14ToolChoices = p209V14Cards.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0);
const p209V14ReviewObjCount = p209V14Cards.filter((c) => c && typeof c.review === 'object' && c.review !== null).length;
const p209V14ReviewDraftCount = p209V14Cards.filter((c) => c?.review?.status === 'draft').length;
const p209V14PackSchema = (p209V14IndexText.match(/"schema":"([^"]+)"/) || [])[1] || null;
const p209V14ReviewKey = (p209V14AppText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const p209V14ProgressKey = (p209V14AppText.match(/const PROGRESS_KEY = '([^']+)'/) || [])[1] || null;
const p209V14MetricsKey = (p209V14AppText.match(/const METRICS_KEY = '([^']+)'/) || [])[1] || null;
const p209AllCards = [...p209V7Cards, ...p209V9Cards, ...p209V10Cards, ...p209V13Cards, ...p209V14Cards];
const p209DraftCount = p209AllCards.filter((c) => c.reviewStatus === 'draft').length;
const p209VerifiedCount = p209AllCards.filter((c) => c.reviewStatus === 'verified').length;
const p209V9DraftCount = p209V9Cards.filter((c) => c.reviewStatus === 'draft').length;
const p209V9VerifiedCount = p209V9Cards.filter((c) => c.reviewStatus === 'verified').length;
const p209V9ToolChoices = p209V9Cards.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0);
const p209V7FifthStep = /stepReview/.test(readText(p209V7Dir + '/index.html')) && /reviewErrorType/.test(readText(p209V7Dir + '/index.html'));
const p209PatchOnlyDesign = patchReview.design?.designOnly === true && (/设计稿已有，未写代码|未写 v2-split 补丁|正式 v2-split 接入仍 0 题|未合入正式 `v2-split`|最小补丁包仍只有设计稿/.test(p209ReceiptText + '\n' + p209V10ReceiptText + '\n' + p209V7ReceiptText) || /未写 v2-split 补丁代码/.test(p209ReceiptText + '\n' + p209V10ReceiptText));
const p209 = {
  status: p209State.status,
  stateUpdatedAt: p209State.updatedAt,
  lastReceipt: p209State.lastReceipt,
  lastReceiptMeta: p209ReceiptMeta,
  lastReceiptTitle: p209ReceiptText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  q1: 'closed', q2: 'answered', q3: 'answered', q4: 'closed', q5: 'closed',
  q6: p209PatchOnlyDesign ? 'open（仅剩 ④ 最小补丁包；v13/v14 方法卡与 v15 英语整卷回执未写补丁代码，正式 v2-split 接入仍 0 题）' : 'open（仅剩 ④ 最小补丁包）',
  q7: 'open（可选 CSV）', q8: 'open（draft→verified 复核计划）',
  methodCards: {
    total: p209AllCards.length,
    draft: p209DraftCount,
    verified: p209VerifiedCount,
    schema: 'p209/method-card/v0.2（v13 pack-yw/v0.1、v14 pack-yy/v0.1）',
    shapeConforming: `${p209AllCards.length}/${p209AllCards.length}`,
    math: { total: p209V7Cards.length, draft: p209V7Cards.filter((c) => c.reviewStatus === 'draft').length, verified: p209V7Cards.filter((c) => c.reviewStatus === 'verified').length },
    chem: { total: p209V9Cards.length, draft: p209V9DraftCount, verified: p209V9VerifiedCount, schema: p209V9Data.schema || null, toolChoices: p209V9ToolChoices },
    bio: { total: p209V10Cards.length, draft: p209V10DraftCount, verified: p209V10VerifiedCount, schema: p209V10Data.schema || null, toolChoices: p209V10ToolChoices, reviewObjectCards: p209V10ReviewObjCount },
    chinese: { total: p209V13Cards.length, draft: p209V13DraftCount, verified: p209V13VerifiedCount, schema: p209V13Data.schema || null, toolChoices: p209V13ToolChoices, reviewObjectCards: p209V13ReviewObjCount },
    english: { total: p209V14Cards.length, draft: p209V14DraftCount, verified: p209V14VerifiedCount, schema: p209V14Data.schema || null, toolChoices: p209V14ToolChoices, reviewObjectCards: p209V14ReviewObjCount }
  },
  p401RelationCoverage: {
    total: p401Coverage.summary.cards,
    mappedActive: p401Coverage.summary.mappedActive,
    unmappedAliasMiss: p401Coverage.summary.unmappedAliasMiss,
    absentNoSubjectSchema: p401Coverage.summary.absentNoSubjectSchema,
    pendingRelations: p401Coverage.summary.pendingRelations,
    coverage: p401Coverage.summary.coverage,
    liveProjectedTasks: p401Coverage.summary.liveProjectedTasks,
    examQuestionsCovered: p401Coverage.summary.examQuestionsCovered,
    allTotal: p401Coverage.allGk2026Coverage.totalQuestions,
    allCoverage: p401Coverage.allGk2026Coverage.coverage,
    allMappedActive: p401Coverage.allGk2026Coverage.mappedActive,
    allUnmappedAliasMiss: p401Coverage.allGk2026Coverage.unmappedAliasMiss,
    allAbsentNoSubjectSchema: p401Coverage.allGk2026Coverage.absentNoSubjectSchema,
    allPendingRelations: p401Coverage.allGk2026Coverage.pendingRelations,
    remainingNoMethodCard: p401Coverage.allGk2026Coverage.remainingNoMethodCard,
    remainingSubjectCode: p401Coverage.remainingSubject.subjectCode,
    missingQuestionNumbers: p401Coverage.allGk2026Coverage.missingQuestionNumbers,
    bankInventoryMatched: p401Coverage.bankInventory.allMatch,
    bankTotal: p401Coverage.bankInventory.totalBankQuestions,
    bankCounts: Object.fromEntries(p401Coverage.bankInventory.bySubject.map((b) => [b.subjectCode, b.bankCount])),
    unmappedTotalInQuestionMap: p401Coverage.questionMapUnmappedReconciliation.questionMapUnmappedTotal,
    unmappedOutsideGk2026: p401Coverage.questionMapUnmappedReconciliation.outsideGk2026Set,
    unmappedOutsideIds: p401Coverage.questionMapUnmappedReconciliation.outsideEntries.map((e) => e.id),
    worklistCsv: '回执/P-200/p209-p401-relation-coverage/20261230-P401补关系工作表-160题.csv',
    worklistRows: p401Coverage.allGk2026Coverage.pendingRelations,
    remainingCsv: '回执/P-200/p209-p401-relation-coverage/20261230-P200-P401题关系覆盖-物理剩余14题.csv',
    allBySubject: p401Coverage.allGk2026Coverage.bySubject,
    bySubject: p401Coverage.bySubject,
    source: P401_COVERAGE_JSON,
    sourceMeta: p401CoverageMeta
  },
  p401SchemaGap: {
    total: p401Triage.summary.total,
    byFit: p401Triage.summary.byFit,
    directCoverage: p401Triage.summary.directCoverage,
    notDirectlyMappable: p401Triage.summary.notDirectlyMappable,
    requiresSchemaWork: p401Triage.summary.requiresSchemaWork,
    mappableCount: p401Triage.summary.mappableCount,
    partialCount: p401Triage.summary.partialCount,
    needsNewSectionOrTypeCount: p401Triage.summary.needsNewSectionOrTypeCount,
    needsNewSubjectSchemaCount: p401Triage.summary.needsNewSubjectSchemaCount,
    existingSections: p401Triage.existingSchema.totalSections,
    existingTypes: p401Triage.existingSchema.totalTypes,
    bySubject: p401Triage.summary.bySubject,
    mappableCandidates: p401Triage.mappableCandidates.map((x) => ({ questionId: x.questionId, subjectCode: x.subjectCode, candidateSecId: x.candidateSecId, candidateTypeId: x.candidateTypeId })),
    partialQuestionIds: p401Triage.partialExisting.map((x) => x.questionId),
    csv: P401_TRIAGE_CSV,
    md: P401_TRIAGE_MD,
    source: P401_TRIAGE_JSON,
    sourceMeta: p401TriageMeta
  },
  p401FollowUps: {
    fivePriorityProposal: {
      count: p401Five.rows.length,
      questionIds: p401Five.rows.map((x) => x.questionId),
      candidateLevelPolicy: p401Five.candidateLevelPolicy,
      advisory: p401Five.advisory,
      writesP401: p401Five.writesP401,
      collectorProof: { filled: 5, unfilled: 0, errors: 0 },
      previewProof: { projected: 4, missingRelation: 145, blocked: 0, noMethodCard: 14, outOfScope: 0 },
      csv: P401_FIVE_CSV,
      json: P401_FIVE_JSON,
      source: P401_FIVE_JSON,
      sourceMeta: p401FiveMeta
    },
    expansionSchemaDraft: {
      draftSections: p401SchemaDraft.summary.draftSections,
      draftTypes: p401SchemaDraft.summary.draftTypes,
      afterDraftSections: p401SchemaDraft.summary.afterDraftSections,
      afterDraftTypes: p401SchemaDraft.summary.afterDraftTypes,
      potentialDirectAfterDraft: p401SchemaDraft.summary.potentialDirectAfterDraft,
      potentialDirectCoverage: p401SchemaDraft.summary.potentialDirectCoverage,
      wholeSubjectPrograms: p401SchemaDraft.summary.wholeSubjectPrograms,
      wholeSubjectQuestions: p401SchemaDraft.summary.wholeSubjectQuestions,
      wholeSubjectCoverage: p401SchemaDraft.summary.wholeSubjectCoverage,
      partialPending: p401SchemaDraft.summary.partialPending,
      advisory: p401SchemaDraft.advisory,
      writesP401: p401SchemaDraft.writesP401,
      md: P401_SCHEMA_DRAFT_MD,
      json: P401_SCHEMA_DRAFT_JSON,
      source: P401_SCHEMA_DRAFT_JSON,
      sourceMeta: p401SchemaDraftMeta
    },
    partialDecisionSheet: {
      count: p401Partial.rows.length,
      optionsTotal: p401Partial.summary.optionsTotal,
      bySubject: p401Partial.summary.bySubject,
      recommendations: Object.fromEntries(p401Partial.rows.map((r) => [r.questionId, r.recommendedOptionId])),
      optionCounts: Object.fromEntries(p401Partial.rows.map((r) => [r.questionId, r.options.length])),
      ownerDecisionPolicy: 'leave-blank-for-P401-owner',
      advisory: p401Partial.advisory,
      writesP401: p401Partial.writesP401,
      needsOwnerReview: p401Partial.needsOwnerReview,
      md: P401_PARTIAL_MD,
      json: P401_PARTIAL_JSON,
      source: P401_PARTIAL_JSON,
      sourceMeta: p401PartialMeta
    },
    ywyySchemaDesign: {
      sections: p401Ywyy.summary.totalSections,
      types: p401Ywyy.summary.totalTypes,
      questions: p401Ywyy.summary.totalQuestions,
      coverage: p401Ywyy.summary.coverage,
      bySubject: p401Ywyy.summary.subjects,
      mapLiveSectionsFound: p401Ywyy.mapPrerequisite.liveMapSectionsFound,
      mapRequiresSections: p401Ywyy.mapPrerequisite.requiresMapSections,
      mapOptions: p401Ywyy.mapPrerequisite.options.length,
      ownerDecisionPolicy: 'leave-blank-for-P401-owner',
      advisory: p401Ywyy.advisory,
      writesP401: p401Ywyy.writesP401,
      md: P401_YWYY_MD,
      json: P401_YWYY_JSON,
      source: P401_YWYY_JSON,
      sourceMeta: p401YwyyMeta
    },
    ownerDecisionBoard: {
      packages: p401Board.workPackages.map((x) => ({ packageId: x.packageId, questionCount: x.questionCount, ownerDecision: x.ownerDecision })),
      assignedTotal: p401Board.crossChecks.assignedTotal,
      uniqueAssigned: p401Board.crossChecks.uniqueAssigned,
      duplicate: p401Board.crossChecks.duplicateIds.length,
      missing: p401Board.crossChecks.missingIds.length,
      projectionActive: p401Board.projection.directPotentialActiveAfterAll,
      projectionBase: p401Board.projection.baseQuestionTotal,
      projectionRatio: p401Board.projection.directPotentialRatio,
      afterAllSections: p401Board.projection.afterAllSections,
      afterAllTypes: p401Board.projection.afterAllTypes,
      ownerDecisionPolicy: 'leave-blank-for-P401-owner',
      advisory: p401Board.advisory,
      writesP401: p401Board.writesP401,
      md: P401_BOARD_MD,
      json: P401_BOARD_JSON,
      source: P401_BOARD_JSON,
      sourceMeta: p401BoardMeta
    },
    optionASimulation: {
      conclusion: p401OptionA.conclusion,
      baselineOk: p401OptionA.baselineWithoutMapChange.ok,
      baselineErrors: p401OptionA.baselineWithoutMapChange.errors.length,
      baselineDraftSectionsOk: p401OptionA.baselineWithoutMapChange.draftSectionsOk,
      optionAOk: p401OptionA.optionAWithExamMapSections.ok,
      optionASectionsOk: p401OptionA.optionAWithExamMapSections.okSections,
      optionASectionsTotal: p401OptionA.optionAWithExamMapSections.sectionCount,
      optionATypesOk: p401OptionA.optionAWithExamMapSections.okTypes,
      optionATypesTotal: p401OptionA.optionAWithExamMapSections.typeCount,
      keywordTypesHit: p401OptionA.keywordSelfCoverage.typesWithAtLeastOneKeywordHit,
      keywordTypesTotal: p401OptionA.keywordSelfCoverage.typesTotal,
      keywordQuestionsHit: p401OptionA.keywordSelfCoverage.questionsWithIntendedTypeKeywordHit,
      keywordQuestionsTotal: p401OptionA.keywordSelfCoverage.questionsTotal,
      advisory: p401OptionA.advisory,
      writesP401: p401OptionA.writesP401,
      json: P401_OPTIONA_JSON,
      source: P401_OPTIONA_JSON,
      sourceMeta: p401OptionAMeta
    },
    mapExamSectionsProposal: {
      chapters: p301MapProposal.summary.chapters,
      sections: p301MapProposal.summary.sections,
      types: p301MapProposal.summary.types,
      questions: p301MapProposal.summary.questions,
      nodes: p301MapProposal.summary.nodes,
      nodeRefsResolved: p301MapProposal.summary.nodeRefsResolved,
      nodeRefsTotal: p301MapProposal.summary.nodeRefsTotal,
      strippedDraftCollisionCount: p301MapProposal.naming.strippedDraftCollisionCount,
      suggestedIdCollisionCount: p301MapProposal.naming.suggestedIdCollisionCount,
      chapterIds: p301MapProposal.target.chapters.map((x) => x.insertChapter.id),
      owners: p301MapProposal.owners,
      advisory: p301MapProposal.advisory,
      writesMap: p301MapProposal.writesMap,
      writesP401: p301MapProposal.writesP401,
      md: P301_MAP_PROPOSAL_MD,
      json: P301_MAP_PROPOSAL_JSON,
      source: P301_MAP_PROPOSAL_JSON,
      sourceMeta: p301MapProposalMeta
    }
  },
  v7: {
    verdict: 'P209_V7_METHOD_RUNTIME_PASS',
    packSchema: /p209\/method-pack\/v0\.5/.test(readText(p209V7Dir + '/index.html')) ? 'p209/method-pack/v0.5' : null,
    steps: 5,
    fifthStepImplemented: p209V7FifthStep,
    buildChecks: p209V7Checks.length,
    buildChecksAllTrue: p209V7AllChecksTrue,
    assertions: p209V7Assertions,
    stepsRun: Array.isArray(p209V7Evidence.steps) ? p209V7Evidence.steps.length : null,
    screenshots: Array.isArray(p209V7Evidence.screenshots) ? p209V7Evidence.screenshots.length : null,
    runtimeEvidence: { totalAssertions: p209V7Evidence.totalAssertions, passed: p209V7Evidence.passed, failed: p209V7Evidence.failed, pageErrors: p209V7Evidence.pageErrors?.length, consoleErrors: p209V7Evidence.consoleErrors?.length },
    reviewKey: p209V7ReviewKey,
    perCardReviewFieldsAdded: false
  },
  v8: { verdict: 'P209_V8_FULLPAPER_PASS', assertions: String(p209V8Assertions || '36'), assertionsFromVerifyScript: p209V8Assertions, questions: 19, totalScore: 150, objectiveScore: 73, subjectiveScore: 77, mergedIntoSplit: false, multiPartialRule: p209MultiPartialRule },
  v9: {
    verdict: p209V9Evidence.verdict || null,
    scope: 'P-209 隔离试跑 v9 化学 19 题五步方法卡（独立 localStorage 键）',
    packSchema: /p209\/method-pack\/v0\.5/.test(readText(p209V9Dir + '/index.html')) ? 'p209/method-pack/v0.5' : null,
    cards: p209V9Cards.length,
    toolChoices: p209V9ToolChoices,
    cardSchema: p209V9Data.schema || null,
    draft: p209V9DraftCount,
    verified: p209V9VerifiedCount,
    buildChecks: p209V9Checks.length,
    buildChecksAllTrue: p209V9AllChecksTrue,
    assertions: p209V9Assertions,
    passed: p209V9Evidence.passed,
    failed: p209V9Evidence.failed,
    stepsRun: Array.isArray(p209V9Evidence.steps) ? p209V9Evidence.steps.length : null,
    screenshots: Array.isArray(p209V9Evidence.screenshots) ? p209V9Evidence.screenshots.length : null,
    pageErrors: p209V9Evidence.pageErrors?.length ?? null,
    consoleErrors: p209V9Evidence.consoleErrors?.length ?? null,
    reviewKey: p209V9ReviewKey,
    reviewKeyInPage: p209V9ReviewKeyInPage,
    mhchem: p209V9Report.checks?.hasMhchem === true,
    autoGradingLoop: false,
    mergedIntoSplit: false,
    sourceFiles: {
      cards: metaOf(p209V9Dir + '/data/method-cards-chem.json'),
      index: metaOf(p209V9Dir + '/index.html'),
      report: metaOf(p209V9Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V9Dir + '/evidence/runtime-evidence.json')
    }
  },
  v10: {
    verdict: p209V10Evidence.verdict || null,
    scope: 'P-209 隔离试跑 v10 生物 22 题五步方法卡（独立 localStorage 键，含首点/计时埋点与逐卡 review 对象）',
    packSchema: /p209\/method-pack\/v0\.5/.test(readText(p209V10Dir + '/index.html')) ? 'p209/method-pack/v0.5' : null,
    cards: p209V10Cards.length,
    toolChoices: p209V10ToolChoices,
    cardSchema: p209V10Data.schema || null,
    draft: p209V10DraftCount,
    verified: p209V10VerifiedCount,
    reviewObjectCards: p209V10ReviewObjCount,
    reviewObjectDraft: p209V10ReviewDraftCount,
    buildChecks: p209V10Checks.length,
    buildChecksAllTrue: p209V10AllChecksTrue,
    assertions: p209V10Evidence.totalAssertions || 0,
    passed: p209V10Evidence.passed,
    failed: p209V10Evidence.failed,
    stepsRun: Array.isArray(p209V10Evidence.steps) ? p209V10Evidence.steps.length : null,
    screenshots: Array.isArray(p209V10Evidence.screenshots) ? p209V10Evidence.screenshots.length : null,
    pageErrors: p209V10Evidence.pageErrors?.length ?? null,
    consoleErrors: p209V10Evidence.consoleErrors?.length ?? null,
    progressKey: p209V10ProgressKey,
    reviewKey: p209V10ReviewKey,
    metricsKey: p209V10MetricsKey,
    metricsFields: ['firstToolMs', 'firstToolCorrect', 'firstToolName', 'attempts', 'wrongTools'],
    autoGradingLoop: false,
    mergedIntoSplit: false,
    sourceFiles: {
      cards: metaOf(p209V10Dir + '/data/method-cards-bio.json'),
      index: metaOf(p209V10Dir + '/index.html'),
      report: metaOf(p209V10Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V10Dir + '/evidence/runtime-evidence.json')
    }
  },
  v11: {
    verdict: /P209_V11_BIO_EXAM_PASS/.test(p209V11ReceiptText) ? 'P209_V11_BIO_EXAM_PASS' : null,
    scope: 'P-209 隔离试跑 v11 生物 22 题整卷闭环（限时作答→18 单选自动判→4 主观逐问自评→方法卡回看→错因→次日回炉→交卷后三问）',
    questions: p209V11QuestionList.length,
    choiceCount: p209V11QuestionList.filter((q) => q.kind === 'choice').length,
    subjectiveCount: p209V11QuestionList.filter((q) => q.kind === 'subjective').length,
    totalScore: p209V11Questions.totalScore,
    objectiveScore: p209V11Questions.objectiveScore,
    subjectiveScore: p209V11Questions.subjectiveScore,
    timeLimitSeconds: p209V11Questions.timeLimitSeconds,
    objectiveGrade: p209V11Attempt.objectiveScore ?? null,
    objectiveMax: p209V11Attempt.objectiveMax ?? null,
    wrongIds: Array.isArray(p209V11Attempt.wrongIds) ? p209V11Attempt.wrongIds.slice() : [],
    selfEvalSummary: Object.fromEntries(Object.entries(p209V11SelfEval).map(([k, v]) => [k, v?.rating || 'unrated'])),
    reviewTask: p209V11ReviewTask ? { id: p209V11ReviewTask.id, dueDate: p209V11ReviewTask.dueDate, status: p209V11ReviewTask.status, reasonCode: p209V11ReviewTask.reasonCode, source: p209V11ReviewTask.source, passedAt: p209V11ReviewTask.passedAt, nextDue: p209V11ReviewTask.nextDue } : null,
    reflectionKeys: p209V11ReflectionKeys,
    methodCardsEmbedded: p209V11CardEmbedded,
    methodCardsDraft: p209V11Cards.filter((c) => c.reviewStatus === 'draft').length,
    methodCardsVerified: p209V11Cards.filter((c) => c.reviewStatus === 'verified').length,
    storageKey: p209V11StorageKey,
    buildChecks: p209V11Checks.length,
    buildChecksAllTrue: p209V11AllChecksTrue,
    assertions: p209V11Assertions.length,
    assertionsOk: p209V11Assertions.filter((a) => a.ok === true).length,
    stepsRun: Array.isArray(p209V11Evidence.steps) ? p209V11Evidence.steps.length : null,
    screenshots: Array.isArray(p209V11Evidence.screenshots) ? p209V11Evidence.screenshots.length : null,
    pageErrors: Array.isArray(p209V11Evidence.pageErrors) ? p209V11Evidence.pageErrors.length : null,
    consoleErrors: Array.isArray(p209V11Evidence.consoleErrors) ? p209V11Evidence.consoleErrors.length : null,
    objectiveAutoJudge: true,
    subjectiveAutoJudge: false,
    autoGradingLoop: 'objective-only',
    mergedIntoSplit: false,
    p200AdapterProjectionDone: /未做 P-200 适配器投影/.test(p209V11ReceiptText) ? false : null,
    sourceFiles: {
      index: metaOf(p209V11Dir + '/index.html'),
      questions: metaOf(p209V11Dir + '/questions.json'),
      cards: metaOf(p209V11Dir + '/data/method-cards-bio.json'),
      report: metaOf(p209V11Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V11Dir + '/evidence/runtime-evidence.json')
    }
  },
  v12: {
    verdict: /P209_V12_CHEM_EXAM_PASS/.test(p209V12ReceiptText) ? 'P209_V12_CHEM_EXAM_PASS' : null,
    scope: 'P-209 隔离试跑 v12 化学 19 题整卷闭环（限时作答→15 单选自动判→4 解答逐问自评→MathJax/mhchem 排版→方法卡回看→错因→次日回炉→交卷后三问）',
    questions: p209V12QuestionList.length,
    choiceCount: p209V12QuestionList.filter((q) => q.kind === 'choice').length,
    subjectiveCount: p209V12QuestionList.filter((q) => q.kind === 'subjective').length,
    totalScore: p209V12Questions.totalScore,
    objectiveScore: p209V12Questions.objectiveScore,
    subjectiveScore: p209V12Questions.subjectiveScore,
    timeLimitSeconds: p209V12Questions.timeLimitSeconds,
    objectiveGrade: p209V12Attempt.objectiveScore ?? null,
    objectiveMax: p209V12Attempt.objectiveMax ?? null,
    wrongIds: Array.isArray(p209V12Attempt.wrongIds) ? p209V12Attempt.wrongIds.slice() : [],
    selfEvalSummary: p209V12SelfEvalSummary,
    reviewTask: p209V12ReviewTask ? { id: p209V12ReviewTask.id, dueDate: p209V12ReviewTask.dueDate, status: p209V12ReviewTask.status, reasonCode: p209V12ReviewTask.reasonCode, source: p209V12ReviewTask.source, passedAt: p209V12ReviewTask.passedAt, nextDue: p209V12ReviewTask.nextDue } : null,
    reflectionKeys: p209V12ReflectionKeys,
    methodCardsEmbedded: p209V12CardEmbedded,
    methodCardsDraft: p209V12Cards.filter((c) => c.reviewStatus === 'draft').length,
    methodCardsVerified: p209V12Cards.filter((c) => c.reviewStatus === 'verified').length,
    storageKey: p209V12StorageKey,
    buildChecks: p209V12Checks.length,
    buildChecksAllTrue: p209V12AllChecksTrue,
    assertions: p209V12Assertions.length,
    assertionsOk: p209V12Assertions.filter((a) => a.ok === true).length,
    stepsRun: Array.isArray(p209V12Evidence.steps) ? p209V12Evidence.steps.length : null,
    screenshots: Array.isArray(p209V12Evidence.screenshots) ? p209V12Evidence.screenshots.length : null,
    pageErrors: Array.isArray(p209V12Evidence.pageErrors) ? p209V12Evidence.pageErrors.length : null,
    consoleErrors: Array.isArray(p209V12Evidence.consoleErrors) ? p209V12Evidence.consoleErrors.length : null,
    objectiveAutoJudge: true,
    subjectiveAutoJudge: false,
    autoGradingLoop: 'objective-only',
    mergedIntoSplit: false,
    p200AdapterProjectionDone: /未做 P-200 适配器投影/.test(p209V12ReceiptText) ? false : null,
    sourceFiles: {
      index: metaOf(p209V12Dir + '/index.html'),
      questions: metaOf(p209V12Dir + '/questions.json'),
      cards: metaOf(p209V12Dir + '/data/method-cards-chem.json'),
      report: metaOf(p209V12Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V12Dir + '/evidence/runtime-evidence.json')
    }
  },
  v13: {
    verdict: /P209_V13_YW_METHOD_RUNTIME_PASS/.test(p209V13ReceiptText) ? 'P209_V13_YW_METHOD_RUNTIME_PASS' : null,
    scope: 'P-209 隔离试跑 v13 语文 22 题五步方法卡（独立 localStorage 键，21 题带原文材料，含逐卡 review 对象与首点/计时埋点）',
    packSchema: p209V13PackSchema,
    cards: p209V13Cards.length,
    toolChoices: p209V13ToolChoices,
    cardSchema: p209V13Data.schema || null,
    draft: p209V13DraftCount,
    verified: p209V13VerifiedCount,
    reviewObjectCards: p209V13ReviewObjCount,
    reviewObjectDraft: p209V13ReviewDraftCount,
    buildChecks: p209V13Checks.length,
    buildChecksAllTrue: p209V13AllChecksTrue,
    assertions: p209V13Evidence.totalAssertions ?? (p209V13Evidence.assertions || []).length,
    passed: p209V13Evidence.passed,
    failed: p209V13Evidence.failed,
    stepsRun: Array.isArray(p209V13Evidence.steps) ? p209V13Evidence.steps.length : null,
    screenshots: Array.isArray(p209V13Evidence.screenshots) ? p209V13Evidence.screenshots.length : null,
    pageErrors: p209V13Evidence.pageErrors?.length ?? null,
    consoleErrors: p209V13Evidence.consoleErrors?.length ?? null,
    progressKey: p209V13ProgressKey,
    reviewKey: p209V13ReviewKey,
    metricsKey: p209V13MetricsKey,
    autoGradingLoop: false,
    mergedIntoSplit: false,
    p200AdapterProjectionDone: /未做 P-200 适配器投影/.test(p209V13ReceiptText) ? false : null,
    sourceFiles: {
      index: metaOf(p209V13Dir + '/index.html'),
      app: metaOf(p209V13Dir + '/app.js'),
      cards: metaOf(p209V13Dir + '/data/method-cards-yw.json'),
      report: metaOf(p209V13Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V13Dir + '/evidence/runtime-evidence.json')
    }
  },
  v14: {
    verdict: /P209_V14_YY_METHOD_RUNTIME_PASS/.test(p209V14ReceiptText) ? 'P209_V14_YY_METHOD_RUNTIME_PASS' : null,
    scope: 'P-209 隔离试跑 v14 英语 67 题五步方法卡（独立 localStorage 键，65 题带阅读/录音原文，听力 1—20 无音频仅听后复盘，含逐卡 review 对象与首点/计时埋点）',
    packSchema: p209V14PackSchema,
    cards: p209V14Cards.length,
    toolChoices: p209V14ToolChoices,
    cardSchema: p209V14Data.schema || null,
    draft: p209V14DraftCount,
    verified: p209V14VerifiedCount,
    reviewObjectCards: p209V14ReviewObjCount,
    reviewObjectDraft: p209V14ReviewDraftCount,
    buildChecks: p209V14Checks.length,
    buildChecksAllTrue: p209V14AllChecksTrue,
    assertions: p209V14Evidence.totalAssertions ?? (p209V14Evidence.assertions || []).length,
    passed: p209V14Evidence.passed,
    failed: p209V14Evidence.failed,
    stepsRun: Array.isArray(p209V14Evidence.steps) ? p209V14Evidence.steps.length : null,
    screenshots: Array.isArray(p209V14Evidence.screenshots) ? p209V14Evidence.screenshots.length : null,
    pageErrors: p209V14Evidence.pageErrors?.length ?? null,
    consoleErrors: p209V14Evidence.consoleErrors?.length ?? null,
    progressKey: p209V14ProgressKey,
    reviewKey: p209V14ReviewKey,
    metricsKey: p209V14MetricsKey,
    audioCount: 20,
    audioHonestNotice: /无音频|录音原文/.test(p209V14ReceiptText),
    autoGradingLoop: false,
    mergedIntoSplit: false,
    p200AdapterProjectionDone: /未做 P-200 适配器投影/.test(p209V14ReceiptText) ? false : null,
    sourceFiles: {
      index: metaOf(p209V14Dir + '/index.html'),
      app: metaOf(p209V14Dir + '/app.js'),
      cards: metaOf(p209V14Dir + '/data/method-cards-yy.json'),
      report: metaOf(p209V14Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V14Dir + '/evidence/runtime-evidence.json')
    }
  },
  v15: {
    verdict: /P209_V15_EN_EXAM_PASS/.test(p209V15ReceiptText) ? 'P209_V15_EN_EXAM_PASS' : null,
    scope: 'P-209 隔离试跑 v15 英语 67 题整卷闭环（独立 localStorage 键，自动判分 65 题 110 分 + 2 篇作文 40 分自评，限时 7200 秒）',
    questions: p209V15QuestionList.length,
    kinds: p209V15Kinds,
    choiceCount: p209V15Kinds.choice || 0,
    fillCount: p209V15Kinds.fill || 0,
    essayCount: p209V15Kinds.essay || 0,
    objectiveScore: p209V15Report.objectiveScore,
    subjectiveScore: p209V15Report.subjectiveScore,
    totalScore: p209V15Report.totalScore,
    timeLimitSeconds: p209V15Report.timeLimitSeconds,
    assertions: p209V15Assertions,
    assertionsOk: p209V15AssertionsOk,
    passed: p209V15AssertionsOk,
    failed: p209V15Assertions - p209V15AssertionsOk,
    stepsRun: Array.isArray(p209V15Evidence.steps) ? p209V15Evidence.steps.length : null,
    screenshots: Array.isArray(p209V15Evidence.screenshots) ? p209V15Evidence.screenshots.length : null,
    pageErrors: p209V15Evidence.pageErrors?.length ?? null,
    consoleErrors: p209V15Evidence.consoleErrors?.length ?? null,
    buildChecks: p209V15Checks.length,
    buildChecksAllTrue: p209V15AllChecksTrue,
    objectiveGrade: p209V15Attempt.objectiveScore,
    objectiveMax: p209V15Attempt.objectiveMax,
    wrongIds: p209V15Attempt.wrongIds || [],
    selfEvalSummary: p209V15SelfEvalSummary,
    reviewTask: { status: p209V15ReviewTask.status, dueDate: p209V15ReviewTask.dueDate, passedAt: p209V15ReviewTask.passedAt, nextDue: p209V15ReviewTask.nextDue, reasonCode: p209V15ReviewTask.reasonCode, source: p209V15ReviewTask.source },
    storageKey: p209V15StorageKey,
    methodCardsEmbedded: p209V15CardEmbedded,
    autoGradingLoop: 'objective-only',
    mergedIntoSplit: false,
    p200AdapterProjectionDone: /未做 P-200 适配器投影/.test(p209V15ReceiptText) ? false : null,
    bridge: p200V15Bridge,
    sourceFiles: {
      index: metaOf(p209V15Dir + '/index.html'),
      questions: metaOf(p209V15Dir + '/questions.json'),
      cards: metaOf(p209V15Dir + '/data/method-cards-yy.json'),
      report: metaOf(p209V15Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V15Dir + '/evidence/runtime-evidence.json')
    }
  },
  v16: {
    verdict: /P209_V16_YW_EXAM_PASS/.test(p209V16ReceiptText) ? 'P209_V16_YW_EXAM_PASS' : null,
    scope: 'P-209 隔离试跑 v16 语文 22 题整卷闭环（独立 localStorage 键，自动判分 10 题 30 分 + 12 题 120 分自评，限时 9000 秒）',
    questions: p209V16QuestionList.length,
    kinds: p209V16Kinds,
    choiceCount: p209V16Kinds.choice || 0,
    duanjuCount: p209V16Kinds.duanju || 0,
    shortCount: p209V16Kinds.short || 0,
    essayCount: p209V16Kinds.essay || 0,
    objectiveScore: p209V16Report.objectiveScore,
    subjectiveScore: p209V16Report.subjectiveScore,
    totalScore: p209V16Report.totalScore,
    timeLimitSeconds: p209V16Report.timeLimitSeconds,
    assertions: p209V16Assertions,
    assertionsOk: p209V16AssertionsOk,
    passed: p209V16AssertionsOk,
    failed: p209V16Assertions - p209V16AssertionsOk,
    stepsRun: Array.isArray(p209V16Evidence.steps) ? p209V16Evidence.steps.length : null,
    screenshots: Array.isArray(p209V16Evidence.screenshots) ? p209V16Evidence.screenshots.length : null,
    pageErrors: p209V16Evidence.pageErrors?.length ?? null,
    consoleErrors: p209V16Evidence.consoleErrors?.length ?? null,
    buildChecks: p209V16Checks.length,
    buildChecksAllTrue: p209V16AllChecksTrue,
    objectiveGrade: p209V16Attempt.objectiveScore,
    objectiveMax: p209V16Attempt.objectiveMax,
    wrongIds: p209V16Attempt.wrongIds || [],
    selfEvalSummary: p209V16SelfEvalSummary,
    reviewTask: { status: p209V16ReviewTask.status, dueDate: p209V16ReviewTask.dueDate, passedAt: p209V16ReviewTask.passedAt, nextDue: p209V16ReviewTask.nextDue, reasonCode: p209V16ReviewTask.reasonCode, source: p209V16ReviewTask.source },
    storageKey: p209V16StorageKey,
    methodCardsEmbedded: p209V16CardEmbedded,
    autoGradingLoop: 'objective-only',
    mergedIntoSplit: false,
    p200AdapterProjectionDone: /未做 P-200 适配器投影/.test(p209V16ReceiptText) ? false : null,
    bridge: p200V16Bridge,
    sourceFiles: {
      index: metaOf(p209V16Dir + '/index.html'),
      questions: metaOf(p209V16Dir + '/questions.json'),
      cards: metaOf(p209V16Dir + '/data/method-cards-yw.json'),
      report: metaOf(p209V16Dir + '/build-report.json'),
      runtimeEvidence: metaOf(p209V16Dir + '/evidence/runtime-evidence.json')
    }
  },
  v8Adapter: {
    evidencePath: '回执/P-209/隔离试跑/v8-数学19题整卷/evidence/p200-adapter-check.json',
    schema: p209V8Adapter.schema || null,
    verdict: p209V8Adapter.verdict || null,
    passed: p209V8Adapter.passed,
    total: p209V8Adapter.total,
    objectiveCount: p209V8Adapter.objectiveCount,
    adaptedCount: Array.isArray(p209V8Adapter.adapted) ? p209V8Adapter.adapted.length : p209V8Adapter.adapted,
    rejectedCount: Array.isArray(p209V8Adapter.rejected) ? p209V8Adapter.rejected.length : p209V8Adapter.rejected,
    fullProjectionRejected: p209V8Adapter.fullProjectionRejected || null,
    fixtureOnly: true,
    fixtureNotice: p209V8Adapter.fixtureNotice || null,
    sourceFiles: { evidence: metaOf('回执/P-209/隔离试跑/v8-数学19题整卷/evidence/p200-adapter-check.json') }
  },
  p401CandidateMergePack: p200P401MergePack,
  patchPackageReview: p200P209PatchReviewSummary,
  docs: {
    outlineV02Exists: fs.existsSync(rel('回执/P-209/20261230-做题方法论总纲-v0.2.md')),
    quickCardV03Exists: fs.existsSync(rel('回执/P-209/20261230-做题方法论速查卡-v0.3.md')),
    wholePaperCallCardV04Exists: fs.existsSync(rel('回执/P-209/20261230-做题方法论整卷调用卡-v0.4.md')),
    wholePaperCallCardV05Exists: fs.existsSync(rel('回执/P-209/20261230-做题方法论整卷调用卡-v0.5.md')),
    evidenceV01Exists: fs.existsSync(rel('回执/P-209/20261230-应试方法论证据研究-v0.1.md')),
    fiveStepImplementedInPage: p209V7FifthStep
  },
  receiptFacts: {
    historicalV7FiveStep: /五步/.test(p209V7ReceiptText) && /回顾\/校准/.test(p209V7ReceiptText),
    historicalV7FifthStepPage: /由四步补齐为五步/.test(p209V7ReceiptText),
    historicalV7Remaining140: /其余 140 (?:道真题)?方法卡/.test(p209V7ReceiptText),
    historicalV9Chem: /化学 19 题五步方法卡/.test(p209V9ReceiptText),
    v9Chem19Cards: /19 张化学方法卡/.test(p209V9ReceiptText),
    v9NoChemAutoLoop: /尚未复制 v6 的自动判分\+错因\+次日回炉闭环|化学 19 题本轮只做方法卡/.test(p209V9ReceiptText),
    v9Mhchem: /tex-svg-full\.js/.test(p209V9ReceiptText) && /mhchem/.test(p209V9ReceiptText),
    historicalV10ReceiptIsBioMethod: /生物 22 题五步方法卡/.test(p209V10ReceiptText),
    v10Bio22Cards: /22\/22 卡/.test(p209V10ReceiptText) && /v10-生物22题方法卡/.test(p209V10ReceiptText),
    v10Metrics: /firstToolMs/.test(p209V10ReceiptText) && /p209-v10-bio-metrics-v1/.test(p209V10ReceiptText),
    v10ReviewObject: /逐卡结构化 `review` 字段/.test(p209V10ReceiptText) && /22 卡均含/.test(p209V10ReceiptText),
    v8Adapter14: /P209_V8_P200_ADAPTER_PASS/.test(p209V10ReceiptText) && /14\/14/.test(p209V10ReceiptText),
    v8AdapterFixtureOnly: /fixture-only/.test(p209V10ReceiptText),
    latestReceiptIsV11BioExam: /P209_V11_BIO_EXAM_PASS/.test(p209V11ReceiptText) && /生物 22 题整卷闭环/.test(p209V11ReceiptText),
    v11Bio22Exam: /22\/22 真题整卷/.test(p209V11ReceiptText) && /自动判/.test(p209V11ReceiptText) && /主观/.test(p209V11ReceiptText),
    v11Assertions51: /51\/51 断言/.test(p209V11ReceiptText),
    v11ExamWrapper: /交卷后三问/.test(p209V11ReceiptText) && /Exam Wrapper/.test(p209V11ReceiptText),
    v11MethodCardsEmbedded: /22 张 v10 方法卡构建时嵌入 v11/.test(p209V11ReceiptText) || /方法卡构建时嵌入/.test(p209V11ReceiptText),
    v11SubjectiveSelfOnly: /不自动判分/.test(p209V11ReceiptText) && /完整\/部分会\/不会/.test(p209V11ReceiptText),
    v11NoP200Projection: /未做 P-200 适配器投影/.test(p209V11ReceiptText),
    v12ChemExamReceipt: /P209_V12_CHEM_EXAM_PASS/.test(p209V12ReceiptText) && /化学 19 题整卷闭环/.test(p209V12ReceiptText),
    v12Chem19Exam: /19\/19 真题整卷/.test(p209V12ReceiptText) && /15 道单选/.test(p209V12ReceiptText) && /主观/.test(p209V12ReceiptText),
    v12Assertions52: /52\/52 断言/.test(p209V12ReceiptText),
    v12MathJax: /tex-svg-full\.js/.test(p209V12ReceiptText) && /mhchem/.test(p209V12ReceiptText),
    v12MethodCardsEmbedded: /19 张 v9 化学方法卡构建时嵌入 v12/.test(p209V12ReceiptText),
    v12SubjectiveSelfOnly: /不自动判分/.test(p209V12ReceiptText) && /完整\/部分会\/不会/.test(p209V12ReceiptText),
    v12NoP200Projection: /未做 P-200 适配器投影/.test(p209V12ReceiptText),
    v13ChineseMethodReceipt: /P209_V13_YW_METHOD_RUNTIME_PASS/.test(p209V13ReceiptText) && /语文 22 题五步方法卡/.test(p209V13ReceiptText),
    v13MethodCards22: /22 张方法卡/.test(p209V13ReceiptText),
    v13Assertions36: /36\/36 断言/.test(p209V13ReceiptText),
    v13BuildChecks18: /18 项构建检查/.test(p209V13ReceiptText),
    v13NoP200Projection: /未做 P-200 适配器投影/.test(p209V13ReceiptText),
    v14EnglishMethodReceipt: /P209_V14_YY_METHOD_RUNTIME_PASS/.test(p209V14ReceiptText) && /英语 67 题/.test(p209V14ReceiptText) && /67 张方法卡/.test(p209V14ReceiptText),
    v14Assertions41: /41\/41 断言/.test(p209V14ReceiptText),
    v14BuildChecks26: /26 项检查|26 项构建检查/.test(p209V14ReceiptText),
    v14ToolChoices268: /268 个工具选项|268 工具选项/.test(p209V14ReceiptText),
    v14AudioHonest: /无音频/.test(p209V14ReceiptText) && /录音原文/.test(p209V14ReceiptText),
    v14NoP200Projection: /未做 P-200 适配器投影/.test(p209V14ReceiptText),
    v15EnExamReceipt: /P209_V15_EN_EXAM_PASS/.test(p209V15ReceiptText) && /英语 67 题整卷闭环/.test(p209V15ReceiptText),
    v15Assertions62: /62\/62 断言/.test(p209V15ReceiptText),
    v15BuildChecks29: /29\/29 检查|29 项构建检查/.test(p209V15ReceiptText),
    v15Objective110: /110 分/.test(p209V15ReceiptText) && /不自动判分/.test(p209V15ReceiptText),
    v15NoP200Projection: /未做 P-200 适配器投影/.test(p209V15ReceiptText),
    v16YwExamReceipt: /P209_V16_YW_EXAM_PASS/.test(p209V16ReceiptText) && /语文 22 题整卷闭环/.test(p209V16ReceiptText),
    v16Assertions64: /64\/64 断言/.test(p209V16ReceiptText),
    v16BuildChecks26: /26\/26 检查|26 项构建检查/.test(p209V16ReceiptText),
    v16Objective30: /30\/30|27\+断句 3|30 分/.test(p209V16ReceiptText) && /不自动判分/.test(p209V16ReceiptText),
    v16NoP200Projection: /未做 P-200 适配器投影/.test(p209V16ReceiptText),
    multiPartialFixed: p209MultiPartialRule,
    multiPartialRule: p209MultiPartialRule,
    fiveStep: p209V7FifthStep,
    v7Assertions: p209V7Assertions,
    fifthStepPage: p209V7FifthStep,
    remaining140Cards: /其余 140 (?:道真题)?方法卡/.test(p209V7ReceiptText),
    remainingSubjects: ['物理 14（答案待核且缺第 7 题）'],
    noPatchCode: p209PatchOnlyDesign
  },
  patchDesign: { path: patchReview.design.path, bytes: patchReview.design.bytes, sha256: patchReview.design.sha256, designOnly: patchReview.design.designOnly, requiredFixCount: patchReview.verdict.requiredFixCount, findings: patchReview.findings.map((f) => ({ id: f.id, severity: f.severity, title: f.title })) },
  externalBoundary: 'P-209 为独立应试专项；P-200 只读索引与适配器协作，不写 P-209 文件，不做 P-209 验收'
};

const gaps = [];
for (const t of matrix.topics) {
  for (const g of t.gaps || []) gaps.push({ topic: t.id, scope: 'topic', text: g });
}
for (const r of matrix.routes) {
  for (const b of r.blockers || []) gaps.push({ topic: r.id, scope: 'route', text: b, from: r.from, to: r.to });
}
for (const b of matrix.buses) {
  for (const x of b.blockers || []) gaps.push({ topic: b.id, scope: 'bus', text: x });
}
gaps.push({ topic: 'P-209', scope: 'patch-review', text: '21:03 最小补丁包设计稿需修 8 条 required-fix：主审查 4 条（F-PATH-01 workspace 前缀缺失、F-V8-02 主观 5 题不得进 auto、F-ADAPTER-02 全量 19 题关系未给、F-ACCEPT-01 验收脚本未落盘）+ 子复核高优 4 条（F-RENDER-02 renderWorkbench 未解构 examCardHtml、F-ROOT-03 无 #p2-exam-root 锚点、F-EVENT-06 草约事件缺 id/sessionId/顶层 evidenceMode 约束、F-DUE-07 本地 dueDate 与 P-204 due=today 混淆）；另有 3 条子复核 advisory' });
gaps.push({ topic: 'P-209', scope: 'v9-review-bridge', text: '21:42 v9 化学 19 题方法卡：19/19 全 draft（0 verified）、仅隔离样板（独立 localStorage p209-v9-chem-progress-v1 / p209-v9-chem-review-v1）；化学自动判分+错因+次日回炉闭环未做，正式 v2-split 接入 0 题；生物 22 / 英语 67 / 语文 22 方法卡未做，物理 14 题答案待核且缺第 7 题；v9 回顾记录同样缺 P-401 正式题关系，投影前只留本地' });
gaps.push({ topic: 'P-209', scope: 'v10-bio-metrics', text: '21:52 历史 v10 生物 22 题方法卡：22/22 全 draft（0 verified）、22 卡已有 review 对象但 status=draft、首点/计时埋点只写本地 localStorage p209-v10-bio-metrics-v1（无正式 P-204/P-203 文本接口）；v10 当时尚未做生物判分/回炉闭环（已由 22:05 v11 补上）；v8 P-200 适配器 14/14 仅 fixture 3 条、其余 11 题 E_QUESTION_RELATION，正式 v2-split 仍未接' });
gaps.push({ topic: 'P-209', scope: 'v11-exam-bridge', text: '22:05 历史 v11 生物 22 题整卷闭环（隔离）：P209_V11_BIO_EXAM_PASS 51/51 断言、15/15 构建检查、18 单选自动判 36 分 + 4 主观逐问自评 64 分；P-200 提取器可出 18 条客观草约与 4 条主观自评（仅本地）；但无 P-401 正式题关系 → 18/18 客观草约 E_QUESTION_RELATION（fixture 单条仅 1/18 可适配）；passed 回炉任务原样进 projectP209ReviewTask 已由适配器 E_REVIEW_STATUS 拒绝（2026-12-30 22:12 加固），提取器亦先按 status 过滤（仅 pending/failed 可行动，held=1）；v11 未合入 v2-split；英语 67 / 语文 22 方法卡未做，物理 14 题答案待核且缺第 7 题' });
gaps.push({ topic: 'P-209', scope: 'v12-exam-bridge', text: '22:15 v12 化学 19 题整卷闭环（隔离）：P209_V12_CHEM_EXAM_PASS 52/52 断言、15/15 构建检查、15 单选自动判 45 分（42/45、错题 GK2026-HX-01）+ 4 解答逐问自评 55 分（16 partial/17 full/18 unrated/19 partial）、MathJax/mhchem；P-200 提取器可出 15 条客观草约与 4 条主观自评（仅本地）；但无 P-401 正式题关系 → 15/15 客观草约 E_QUESTION_RELATION（fixture 单条仅 1/15 可适配）；passed 回炉任务由适配器 E_REVIEW_STATUS 与提取器 heldReviewTasks 双层守住（held=1/可行动=0）；v12 未合入 v2-split；P-200 安全投影 CLI 实测 live verdict=BLOCKED_ON_P401_RELATIONS' });
gaps.push({ topic: 'P-209', scope: 'v13-method-bridge', text: '22:25 历史 v13 语文 22 题五步方法卡（隔离）：P209_V13_YW_METHOD_RUNTIME_PASS 36/36 断言、6 步/7 截图、18 项构建检查、22 卡/88 工具选项、review 对象 22/22 但 status=draft；无 P-401 正式题关系 → P-200 方法卡投影桥实测缺关系 E_QUESTION_RELATION、全 passed EMPTY_QUEUE、fixture 单条形状可投影；未接入整卷限时/自动判分、未合入 v2-split' });
gaps.push({ topic: 'P-209', scope: 'v14-method-bridge', text: '22:48 历史 v14 英语 67 题五步方法卡（隔离）：P209_V14_YY_METHOD_RUNTIME_PASS 41/41 断言、6 步/9 截图、26 项构建检查、67 卡/268 工具选项、review 对象 67/67 但 status=draft；听力 1—20 无音频仅录音原文复盘；无 P-401 正式题关系 → P-200 方法卡投影桥实测缺关系 E_QUESTION_RELATION、全 passed EMPTY_QUEUE、fixture 单条形状可投影；未接入整卷判分、未合入 v2-split' });
gaps.push({ topic: 'P-209', scope: 'v15-exam-bridge', text: '23:38 v15 英语 67 题整卷闭环（隔离）：P209_V15_EN_EXAM_PASS 62/62 断言、10 步/8 截图、29/29 构建检查；65 客观题自动判 110 分（终态 98.5/110、错题 6：GK2026-YY-01/21/35/40/41/56）+ 2 作文 40 分自评；P-200 通用提取器出 65 条客观草约（choice/fill）+ 2 主观自评（不进 P-203）；无 P-401 正式题关系 → 65/65 客观草约 E_QUESTION_RELATION（fixture 单条仅 1/65 可适配）；passed 回炉任务由 E_REVIEW_STATUS 与提取器 held=1/actionable=0 双层守住；安全投影基线 adapted 0/rejected 65；未做 P-200 适配器正式投影、未合入 v2-split；听力无真实音频、作文无教师评阅；P-200 P-401 候选合并包隔离实跑（checker 61/61）在候选关系下 v15 65/65 可适配（OBJECTIVE_PROJECTION_OK），但 160 题全 unmarked、live active 仍 3/163，候选未落库' });
gaps.push({ topic: 'P-209', scope: 'v16-exam-bridge', text: '23:47 v16 语文 22 题整卷闭环（隔离）：P209_V16_YW_EXAM_PASS 64/64 断言、12 步/9 截图、26/26 构建检查；10 客观题（9 单选 27 分 + 第 10 题断句 3 分）自动判 30 分（终态 18/30、错题 4：GK2026-YW-01/10/15/19）+ 12 主观题 120 分自评（已评 3、未评 9）；P-200 通用提取器按 r.auto===true 识别 choice/fill/duanju 出 10 条客观草约 + 12 主观自评（不进 P-203）；无 P-401 正式题关系 → 10/10 客观草约 E_QUESTION_RELATION（fixture 单条仅 1/10 可适配）；passed 回炉任务由 E_REVIEW_STATUS 与提取器 held=1/actionable=0 双层守住；安全投影基线 adapted 0/rejected 10；未做 P-200 适配器正式投影、未合入 v2-split；语文 150 分钟口径待核、主观题无教师评阅；P-200 P-401 候选合并包隔离实跑（checker 61/61）在候选关系下 v16 10/10 可适配（OBJECTIVE_PROJECTION_OK），但 160 题全 unmarked、live active 仍 3/163，候选未落库' });
gaps.push({ topic: 'P-209', scope: 'v2split-patch-v1-review', text: 'P-209 v2-split 最小补丁包隔离实现已更新至 v1.3（运行态证据生成 11:44，README 11:46 同步：69 文件、68/68 断言、10 步/6 截图、48 项构建检查、4 次拿掉模块构建均 exit 0、沙箱 index 12,083,109 B sha256 9b984cff…4764f）；P-200 只读复核（checker PASS 29/29）结论 PATCH_V1_SCOPE_CLOSED_5_DIRECT_3_BOUNDARY_DEFERRED：原 8 项 required-fix 中 5 项已直接关闭（F-PATH-01/F-V8-02/F-ACCEPT-01/F-RENDER-02/F-ROOT-03），3 项为 v1 边界推迟（F-ADAPTER-02/F-EVENT-06/F-DUE-07：不发 P-203 事件、不写 P-204/P-201、不伪造题关系，回炉/due 仅本机 localStorage localOnly），3 项 advisory 已处理；README 已与 v1.3 证据一致；正式 v2-split 45 文件 4 个接入文件哈希未改、未合入，本包不是正式题关系、不是验收/不是合入许可，下一轮接 P-203/P-204/P-201 前须走 P-200 adapter 契约（E_QUESTION_RELATION、六键信封、evidenceMode=auto、due=context.today/source=relearn/R2/dueQueue）；是否合入正式 v2-split 由总装/用户口令决定' });

const pkg = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 专题数据信息能力互通能力查询台（v0.7，P-209 扫描时 live state 快照）',
  boundary: '只读汇总：不写 P-201—P-210 正式状态/回执/产品/content/应用；P-209 为独立应试专项只读协作',
  baseMatrix: { ...metaOf(MATRIX_JSON), generatedAt: matrix.generatedAt, version: matrix.title, summary: matrix.summary },
  sourceSnapshots: { p209Collab: metaOf(COLLAB_JSON), p209PatchReview: metaOf(PATCH_REVIEW_JSON) },
  summary: {
    topicsTotal: matrix.summary.topicsTotal,
    busesTotal: matrix.summary.busesTotal,
    routesTotal: matrix.summary.routesTotal,
    routesEndToEndReady: matrix.summary.routesEndToEndReady,
    sixSubjectsReady: matrix.summary.sixSubjectsReady,
    sixSubjectsTotal: matrix.summary.sixSubjectsTotal,
    sharedKeysTotal: sharedKeys.length,
    gapsTotal: gaps.length,
    liveStatesMissing: liveStates.filter((x) => !x.exists).map((x) => x.topicId),
    liveStateReceiptMissing: liveStates.filter((x) => x.exists && x.lastReceipt && x.lastReceiptExists === false).map((x) => `${x.topicId}:${x.lastReceipt}`),
    p209StateUpdatedAt: p209.stateUpdatedAt,
    p209ReceiptBytes: p209ReceiptMeta.bytes
  },
  topics: matrix.topics.map((t) => ({
    id: t.id,
    name: t.name,
    ownership: t.ownership,
    role: t.role,
    status: liveById[t.id]?.status || t.status,
    stateUpdatedAt: liveById[t.id]?.updatedAt || null,
    stateLastReceipt: liveById[t.id]?.lastReceipt || null,
    stateLastReceiptExists: liveById[t.id]?.lastReceiptExists,
    nextActionHead: liveById[t.id]?.nextActionHead || null,
    canonical: t.canonical,
    provides: t.provides,
    consumes: t.consumes,
    gaps: t.gaps,
    outgoingRoutes: matrix.routes.filter((r) => r.from === t.id).map((r) => r.id),
    incomingRoutes: matrix.routes.filter((r) => (r.to || []).includes(t.id)).map((r) => r.id),
    relatedKeys: sharedKeys.filter((k) => k.producers.some((p) => p.includes(t.id)) || k.consumers.some((p) => p.includes(t.id))).map((k) => k.key)
  })),
  sharedKeys,
  buses: matrix.buses.map((b) => ({ ...b, relatedRoutes: busRoutes[b.id] || [] })),
  routes: matrix.routes,
  sixSubjects: matrix.sixSubjects,
  p209,
  gaps,
  lookupExamples: [
    'node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --stats',
    'node .../lookup-p200-topic-interconnect.mjs --topic P-209',
    'node .../lookup-p200-topic-interconnect.mjs --route R12',
    'node .../lookup-p200-topic-interconnect.mjs --key questionId',
    'node .../lookup-p200-topic-interconnect.mjs --bus B6',
    'node .../lookup-p200-topic-interconnect.mjs --gaps P-209',
    'node .../lookup-p200-topic-interconnect.mjs --search 回炉'
  ]
};

export function buildConsole() {
  return pkg;
}

export function renderMarkdown(p) {
  const lines = [];
  lines.push('# 2026-12-30 P-200 专题数据信息能力互通能力查询台（v0.7，P-209 扫描时 live state 快照）');
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）`);
  lines.push(`- 边界：${p.boundary}`);
  lines.push(`- 基础矩阵：${p.baseMatrix.path}（${p.baseMatrix.generatedAt}，${p.baseMatrix.version}）；P-209 协作台与设计审查快照见 sourceSnapshots。`);
  lines.push('');
  lines.push('## 0. 结论摘要');
  lines.push('');
  lines.push(`- 专题 **${p.summary.topicsTotal}** 个、能力总线 **${p.summary.busesTotal}** 条、互通路由 **${p.summary.routesTotal}** 条、**端到端 Ready ${p.summary.routesEndToEndReady}/${p.summary.routesTotal}**、六科 release READY ${p.summary.sixSubjectsReady}/${p.summary.sixSubjectsTotal}。`);
  lines.push(`- 共用键与口径 **${p.summary.sharedKeysTotal}** 条（subject/unitId/questionId/examId/cardId/taskId/source/evidenceMode/methodologyStatus/reviewStatus）；缺口记录 ${p.summary.gapsTotal} 条。`);
  lines.push(`- 实时状态文件缺失：${p.summary.liveStatesMissing.length ? p.summary.liveStatesMissing.join('、') : '无'}；状态指向回执缺失：${p.summary.liveStateReceiptMissing.length ? p.summary.liveStateReceiptMissing.join('、') : '无'}。`);
  lines.push(`- P-209 独立应试专项：state.updatedAt=${p.p209.stateUpdatedAt}（回读 \`状态/P-209.json\`），lastReceipt=《${p.p209.lastReceiptTitle}》；Q1/Q4/Q5 closed、Q2/Q3 answered、Q6 open（仅剩 ④ 最小补丁包，v13/v14 方法卡回执未写补丁代码，正式 v2-split 接入仍 0 题）；v7 方法教练页已补齐第五步（${p.p209.v7.packSchema}，${p.p209.v7.buildChecks} 项构建检查，P209_V7_METHOD_RUNTIME_PASS ${p.p209.v7.assertions} 断言/${p.p209.v7.stepsRun} 步/${p.p209.v7.screenshots} 截图）；v8 P209_V8_FULLPAPER_PASS ${p.p209.v8.assertions} 断言（verify 脚本 addAssert 计数）、multi-partial-v1 已落地=${p.p209.v8.multiPartialRule}；v9 化学 19 题方法卡 ${p.p209.v9.verdict || '—'} ${p.p209.v9.assertions} 断言/${p.p209.v9.stepsRun} 步/${p.p209.v9.screenshots} 截图、${p.p209.v9.buildChecks} 项构建检查、mhchem=${p.p209.v9.mhchem}；v10 生物 22 题方法卡 ${p.p209.v10.verdict || '—'} ${p.p209.v10.assertions} 断言/${p.p209.v10.stepsRun} 步/${p.p209.v10.screenshots} 截图、${p.p209.v10.buildChecks} 项构建检查、review 对象 ${p.p209.v10.reviewObjectCards}/22；v11 生物 22 题整卷闭环 ${p.p209.v11.verdict || '—'} ${p.p209.v11.assertions}/${p.p209.v11.assertions} 断言、${p.p209.v11.stepsRun} 步/${p.p209.v11.screenshots} 截图、${p.p209.v11.buildChecks} 项构建检查、客观 ${p.p209.v11.objectiveGrade}/${p.p209.v11.objectiveMax}、主观自评 ${Object.keys(p.p209.v11.selfEvalSummary).length}/4 条、回炉 ${p.p209.v11.reviewTask?.status}/${p.p209.v11.reviewTask?.nextDue}；v13 语文 22 题方法卡 ${p.p209.v13.verdict || '—'} ${p.p209.v13.assertions} 断言/${p.p209.v13.stepsRun} 步/${p.p209.v13.screenshots} 截图、${p.p209.v13.buildChecks} 项构建检查、review 对象 ${p.p209.v13.reviewObjectCards}/22；v14 英语 67 题方法卡 ${p.p209.v14.verdict || '—'} ${p.p209.v14.assertions} 断言/${p.p209.v14.stepsRun} 步/${p.p209.v14.screenshots} 截图、${p.p209.v14.buildChecks} 项构建检查、review 对象 ${p.p209.v14.reviewObjectCards}/67；v15 英语 67 题整卷 ${p.p209.v15.verdict || '—'} ${p.p209.v15.assertions} 断言/${p.p209.v15.stepsRun} 步/${p.p209.v15.screenshots} 截图、${p.p209.v15.buildChecks} 项构建检查、客观 ${p.p209.v15.objectiveGrade}/${p.p209.v15.objectiveMax}；v16 语文 22 题整卷 ${p.p209.v16.verdict || '—'} ${p.p209.v16.assertions} 断言/${p.p209.v16.stepsRun} 步/${p.p209.v16.screenshots} 截图、${p.p209.v16.buildChecks} 项构建检查、客观 ${p.p209.v16.objectiveGrade}/${p.p209.v16.objectiveMax}；v8 P-200 适配器 ${p.p209.v8Adapter.verdict} ${p.p209.v8Adapter.passed}/${p.p209.v8Adapter.total}（fixture-only 3 适配、11 拒绝）；方法卡合计 ${p.p209.methodCards.total} 张（数学 ${p.p209.methodCards.math.total} + 化学 ${p.p209.methodCards.chem.total} + 生物 ${p.p209.methodCards.bio.total} + 语文 ${p.p209.methodCards.chinese.total} + 英语 ${p.p209.methodCards.english.total}）draft=${p.p209.methodCards.draft}/verified=${p.p209.methodCards.verified}；设计稿需先修 ${p.p209.patchDesign.requiredFixCount} 条 required-fix。`);
  lines.push('');
  lines.push('## 1. 专题能力卡');
  lines.push('');
  for (const t of p.topics) {
    lines.push(`### ${t.id} ${t.name}（${t.status}）`);
    lines.push('');
    lines.push(`- 归属：${t.ownership}；角色：${t.role}；state.updatedAt：${t.stateUpdatedAt || '—'}`);
    lines.push(`- 提供：${(t.provides || []).join('；')}`);
    lines.push(`- 消费：${(t.consumes || []).join('；')}`);
    lines.push(`- 关键产物：${(t.canonical || []).map((c) => `\`${c.path}\``).join('、')}`);
    lines.push(`- 出路由：${t.outgoingRoutes.length ? t.outgoingRoutes.join('、') : '无'}；入路由：${t.incomingRoutes.length ? t.incomingRoutes.join('、') : '无'}；关联共用键：${t.relatedKeys.length ? t.relatedKeys.join('、') : '—'}`);
    lines.push(`- 互通缺口：${(t.gaps || []).join('；')}`);
    lines.push('');
  }
  lines.push('## 2. 跨专题共用键与口径表');
  lines.push('');
  lines.push('| 键 | 含义 | 典型值 | 生产方 | 消费方 | 约束 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const k of p.sharedKeys) lines.push(`| \`${k.key}\` | ${k.meaning} | ${k.values.join('、')} | ${k.producers.join('；')} | ${k.consumers.join('；')} | ${k.constraint} |`);
  lines.push('');
  lines.push('## 3. 六条能力总线');
  lines.push('');
  lines.push('| 总线 | 链路 | 状态 | 相关路由 | 阻塞/下一步 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const b of p.buses) lines.push(`| ${b.id} ${b.name} | ${b.path} | ${b.status} | ${b.relatedRoutes.join('、')} | ${b.next} |`);
  lines.push('');
  lines.push('## 4. 专题互通路由');
  lines.push('');
  lines.push('| ID | 从 → 到 | 能力/数据 | 阶段 | Ready | 阻塞 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const r of p.routes) lines.push(`| ${r.id} | ${r.from} → ${(r.to || []).join('/')} | ${r.capability} | ${r.stage} | ${r.endToEndReady ? 'YES' : 'NO'} | ${(r.blockers || []).join('；')} |`);
  lines.push('');
  lines.push('## 5. 六科首学互通矩阵');
  lines.push('');
  lines.push('| 项目/科/节 | 放行 | P-205 链接（总/可用/待修/待接/无配套） | P-208 scope | P-201 今日链 | P-203 客观 | P-206 题卡提案 |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const s of p.sixSubjects) lines.push(`| ${s.projectId} ${s.subjectName} ${s.sectionId} | ${s.releaseVerdict} | ${s.p205Links.total}/${s.p205Links.available}/${s.p205Links.repair}/${s.p205Links.waiting}/${s.p205Links.none} | ${JSON.stringify(s.p208StagePackScope)} | ${JSON.stringify(s.p201TodayChain)} | ${JSON.stringify(s.p203Evidence)} | ${JSON.stringify(s.p206QuestionCardProposal)} |`);
  lines.push('');
  lines.push('## 6. P-209 独立应试专项查询卡');
  lines.push('');
  lines.push(`- 状态：${p.p209.status}，state.updatedAt=${p.p209.stateUpdatedAt}，lastReceipt=\`${p.p209.lastReceipt}\`（${p.p209.lastReceiptMeta.bytes} B，sha256 \`${p.p209.lastReceiptMeta.sha256}\`，《${p.p209.lastReceiptTitle}》）。`);
  lines.push(`- 21:25 历史回执要点（v7 第五步）：v7 方法教练页由四步补齐为五步=${p.p209.v7.fifthStepImplemented}（第五步「回顾/校准」：场内检查、exam wrapper 四问、错因 8 类、回炉队列、遮住重做复测、localStorage ${p.p209.v7.reviewKey}）；pack schema=${p.p209.v7.packSchema}；构建检查 ${p.p209.v7.buildChecks} 项全 true=${p.p209.v7.buildChecksAllTrue}、verify ${p.p209.v7.assertions} 断言/${p.p209.v7.stepsRun} 步/${p.p209.v7.screenshots} 截图，0 页面异常/0 控制台错误；逐卡 review 字段未加=${p.p209.v7.perCardReviewFieldsAdded === false}；总纲 v0.2/速查卡 v0.3/证据研究 v0.1 存在=${p.p209.docs.outlineV02Exists}/${p.p209.docs.quickCardV03Exists}/${p.p209.docs.evidenceV01Exists}；其余 140 题方法卡未做=${p.p209.receiptFacts.historicalV7Remaining140}；仍未写 v2-split 补丁代码=${p.p209.receiptFacts.noPatchCode}。`);
  lines.push(`- 21:42 化学回执要点（v9 历史）：pack schema=${p.p209.v9.packSchema}；${p.p209.v9.cards} 卡/${p.p209.v9.toolChoices} 工具选项，schema ${p.p209.v9.cardSchema}，draft=${p.p209.v9.draft}/verified=${p.p209.v9.verified}；构建 ${p.p209.v9.buildChecks} 项全 true=${p.p209.v9.buildChecksAllTrue}；verify=${p.p209.v9.verdict} ${p.p209.v9.assertions}/${p.p209.v9.assertions} 断言、${p.p209.v9.stepsRun} 步/${p.p209.v9.screenshots} 截图、页面异常 ${p.p209.v9.pageErrors}/控制台错误 ${p.p209.v9.consoleErrors}；独立存储键 ${p.p209.v9.reviewKey}（reviewKeyInPage=${p.p209.v9.reviewKeyInPage}）；mhchem=${p.p209.v9.mhchem}；化学自动判分/回炉闭环=${p.p209.v9.autoGradingLoop}=false、并入正式 v2-split=${p.p209.v9.mergedIntoSplit}=false。`);
  lines.push(`- 21:52 历史回执要点（v10 生物 22 题 + v8 P-200 适配器）：pack schema=${p.p209.v10.packSchema}；${p.p209.v10.cards} 卡/${p.p209.v10.toolChoices} 工具选项（${p.p209.v10.cardSchema}），draft=${p.p209.v10.draft}/verified=${p.p209.v10.verified}；逐卡 review 对象 ${p.p209.v10.reviewObjectCards}/${p.p209.v10.cards}（其中 review.status=draft ${p.p209.v10.reviewObjectDraft}）；构建 ${p.p209.v10.buildChecks} 项全 true=${p.p209.v10.buildChecksAllTrue}；verify=${p.p209.v10.verdict} ${p.p209.v10.assertions}/${p.p209.v10.assertions} 断言、${p.p209.v10.stepsRun} 步/${p.p209.v10.screenshots} 截图、页面异常 ${p.p209.v10.pageErrors}/控制台错误 ${p.p209.v10.consoleErrors}；存储键 progress=${p.p209.v10.progressKey} / review=${p.p209.v10.reviewKey} / metrics=${p.p209.v10.metricsKey}（首点/计时字段 ${p.p209.v10.metricsFields.join('/')}，仅本地，无正式跨专题接口）；v10 当时自动判分闭环=false、并入正式 v2-split=${p.p209.v10.mergedIntoSplit}=false（生物闭环已由 v11 补上）；未做：${p.p209.receiptFacts.remainingSubjects.join('、')}。`);
  lines.push(`- 22:05 历史回执要点（v11 生物 22 题整卷闭环 + 整卷调用卡 v0.4）；${p.p209.v11.questions} 题（选择 ${p.p209.v11.choiceCount} / 主观 ${p.p209.v11.subjectiveCount}），满分 ${p.p209.v11.totalScore}（客观 ${p.p209.v11.objectiveScore} + 主观 ${p.p209.v11.subjectiveScore}），限时 ${p.p209.v11.timeLimitSeconds}s（待核）；${p.p209.v11.verdict} ${p.p209.v11.assertionsOk}/${p.p209.v11.assertions} 断言、${p.p209.v11.stepsRun} 步/${p.p209.v11.screenshots} 截图、页面异常 ${p.p209.v11.pageErrors}/控制台错误 ${p.p209.v11.consoleErrors}；构建 ${p.p209.v11.buildChecks} 项全 true=${p.p209.v11.buildChecksAllTrue}；终态客观 ${p.p209.v11.objectiveGrade}/${p.p209.v11.objectiveMax}，错题 ${JSON.stringify(p.p209.v11.wrongIds)}，主观自评 ${JSON.stringify(p.p209.v11.selfEvalSummary)}，回炉 ${p.p209.v11.reviewTask?.status}（due ${p.p209.v11.reviewTask?.dueDate}，passedAt ${p.p209.v11.reviewTask?.passedAt}，nextDue ${p.p209.v11.reviewTask?.nextDue}），交卷后三问字段 ${p.p209.v11.reflectionKeys.join('/')}；方法卡嵌入 ${p.p209.v11.methodCardsEmbedded}/${p.p209.v11.questions}（draft=${p.p209.v11.methodCardsDraft}/verified=${p.p209.v11.methodCardsVerified}）；存储键 ${p.p209.v11.storageKey}；客观自动判分=${p.p209.v11.objectiveAutoJudge}、主观自动判分=${p.p209.v11.subjectiveAutoJudge}、并入正式 v2-split=${p.p209.v11.mergedIntoSplit}；整卷调用卡 v0.4 存在=${p.p209.docs.wholePaperCallCardV04Exists}。`);
  lines.push(`- 22:15 历史回执要点（v12 化学 19 题整卷闭环 + 整卷调用卡 v0.5）：《2026-12-30 应试专项冲刺回执 · 化学 19 题整卷闭环（v12）》；${p.p209.v12.questions} 题（选择 ${p.p209.v12.choiceCount} / 主观 ${p.p209.v12.subjectiveCount}），满分 ${p.p209.v12.totalScore}（客观 ${p.p209.v12.objectiveScore} + 主观 ${p.p209.v12.subjectiveScore}），限时 ${p.p209.v12.timeLimitSeconds}s（待核）；${p.p209.v12.verdict} ${p.p209.v12.assertionsOk}/${p.p209.v12.assertions} 断言、${p.p209.v12.stepsRun} 步/${p.p209.v12.screenshots} 截图、页面异常 ${p.p209.v12.pageErrors}/控制台错误 ${p.p209.v12.consoleErrors}；构建 ${p.p209.v12.buildChecks} 项全 true=${p.p209.v12.buildChecksAllTrue}；终态客观 ${p.p209.v12.objectiveGrade}/${p.p209.v12.objectiveMax}，错题 ${JSON.stringify(p.p209.v12.wrongIds)}，主观自评 ${JSON.stringify(p.p209.v12.selfEvalSummary)}，回炉 ${p.p209.v12.reviewTask?.status}（due ${p.p209.v12.reviewTask?.dueDate}，passedAt ${p.p209.v12.reviewTask?.passedAt}，nextDue ${p.p209.v12.reviewTask?.nextDue}），交卷后三问字段 ${p.p209.v12.reflectionKeys.join('/')}；方法卡嵌入 ${p.p209.v12.methodCardsEmbedded}/${p.p209.v12.questions}（draft=${p.p209.v12.methodCardsDraft}/verified=${p.p209.v12.methodCardsVerified}）；存储键 ${p.p209.v12.storageKey}；客观自动判分=${p.p209.v12.objectiveAutoJudge}、主观自动判分=${p.p209.v12.subjectiveAutoJudge}、并入正式 v2-split=${p.p209.v12.mergedIntoSplit}；MathJax/mhchem；整卷调用卡 v0.5 存在=${p.p209.docs.wholePaperCallCardV05Exists}。`);
  lines.push(`- 22:25 历史回执要点（v13 语文 22 题方法卡 + 整卷调用卡 v0.6）：pack ${p.p209.v13.packSchema} / 卡 schema ${p.p209.v13.cardSchema}；${p.p209.v13.cards} 卡/${p.p209.v13.toolChoices} 工具选项，draft=${p.p209.v13.draft}/verified=${p.p209.v13.verified}；逐卡 review 对象 ${p.p209.v13.reviewObjectCards}/${p.p209.v13.cards}（status=draft ${p.p209.v13.reviewObjectDraft}）；构建 ${p.p209.v13.buildChecks} 项全 true=${p.p209.v13.buildChecksAllTrue}；${p.p209.v13.verdict} ${p.p209.v13.passed}/${p.p209.v13.assertions} 断言、${p.p209.v13.stepsRun} 步/${p.p209.v13.screenshots} 截图、页面异常 ${p.p209.v13.pageErrors}/控制台错误 ${p.p209.v13.consoleErrors}；键 progress=${p.p209.v13.progressKey} / review=${p.p209.v13.reviewKey} / metrics=${p.p209.v13.metricsKey}；自动判分闭环=${p.p209.v13.autoGradingLoop}、并入正式 v2-split=${p.p209.v13.mergedIntoSplit}、P-200 投影未做=${p.p209.v13.p200AdapterProjectionDone === false}。`);
  lines.push(`- 22:48 历史回执要点（v14 英语 67 题方法卡 + 整卷调用卡 v0.7）：pack ${p.p209.v14.packSchema} / 卡 schema ${p.p209.v14.cardSchema}；${p.p209.v14.cards} 卡/${p.p209.v14.toolChoices} 工具选项，draft=${p.p209.v14.draft}/verified=${p.p209.v14.verified}；逐卡 review 对象 ${p.p209.v14.reviewObjectCards}/${p.p209.v14.cards}（status=draft ${p.p209.v14.reviewObjectDraft}）；构建 ${p.p209.v14.buildChecks} 项全 true=${p.p209.v14.buildChecksAllTrue}；${p.p209.v14.verdict} ${p.p209.v14.passed}/${p.p209.v14.assertions} 断言、${p.p209.v14.stepsRun} 步/${p.p209.v14.screenshots} 截图、页面异常 ${p.p209.v14.pageErrors}/控制台错误 ${p.p209.v14.consoleErrors}；听力 1—20 无音频、录音原文复盘=${p.p209.v14.audioHonestNotice}；键 progress=${p.p209.v14.progressKey} / review=${p.p209.v14.reviewKey} / metrics=${p.p209.v14.metricsKey}；自动判分闭环=${p.p209.v14.autoGradingLoop}、并入正式 v2-split=${p.p209.v14.mergedIntoSplit}、P-200 投影未做=${p.p209.v14.p200AdapterProjectionDone === false}。`);
  lines.push(`- 23:38 v15 英语 67 题整卷闭环（隔离）：${p.p209.v15.verdict} ${p.p209.v15.assertionsOk}/${p.p209.v15.assertions} 断言、${p.p209.v15.stepsRun} 步/${p.p209.v15.screenshots} 截图、${p.p209.v15.buildChecks} 项构建检查全 true=${p.p209.v15.buildChecksAllTrue}、页面异常 ${p.p209.v15.pageErrors}/控制台错误 ${p.p209.v15.consoleErrors}；${p.p209.v15.questions} 题（${JSON.stringify(p.p209.v15.kinds)}）/满分 ${p.p209.v15.totalScore}（客观 ${p.p209.v15.objectiveScore}+主观 ${p.p209.v15.subjectiveScore}）/限时 ${p.p209.v15.timeLimitSeconds}s；终态客观 ${p.p209.v15.objectiveGrade}/${p.p209.v15.objectiveMax}、错题 ${p.p209.v15.wrongIds.join('、')}、作文自评 ${JSON.stringify(p.p209.v15.selfEvalSummary)}；回炉 ${p.p209.v15.reviewTask.status}（due ${p.p209.v15.reviewTask.dueDate}，passedAt ${p.p209.v15.reviewTask.passedAt}，nextDue ${p.p209.v15.reviewTask.nextDue}）；方法卡嵌入 ${p.p209.v15.methodCardsEmbedded}/${p.p209.v15.questions}；存储键 ${p.p209.v15.storageKey}；自动判分=${p.p209.v15.autoGradingLoop}、并入 v2-split=${p.p209.v15.mergedIntoSplit}、P-200 投影未做=${p.p209.v15.p200AdapterProjectionDone === false}。`);
  lines.push(`- 23:47 v16 语文 22 题整卷闭环（隔离）：${p.p209.v16.verdict} ${p.p209.v16.assertionsOk}/${p.p209.v16.assertions} 断言、${p.p209.v16.stepsRun} 步/${p.p209.v16.screenshots} 截图、${p.p209.v16.buildChecks} 项构建检查全 true=${p.p209.v16.buildChecksAllTrue}、页面异常 ${p.p209.v16.pageErrors}/控制台错误 ${p.p209.v16.consoleErrors}；${p.p209.v16.questions} 题（${JSON.stringify(p.p209.v16.kinds)}）/满分 ${p.p209.v16.totalScore}（客观 ${p.p209.v16.objectiveScore}+主观 ${p.p209.v16.subjectiveScore}）/限时 ${p.p209.v16.timeLimitSeconds}s；终态客观 ${p.p209.v16.objectiveGrade}/${p.p209.v16.objectiveMax}、错题 ${p.p209.v16.wrongIds.join('、')}、主观自评已评 ${Object.values(p.p209.v16.selfEvalSummary).filter((x) => x !== 'unrated').length}/12；回炉 ${p.p209.v16.reviewTask.status}（due ${p.p209.v16.reviewTask.dueDate}，passedAt ${p.p209.v16.reviewTask.passedAt}，nextDue ${p.p209.v16.reviewTask.nextDue}）；方法卡嵌入 ${p.p209.v16.methodCardsEmbedded}/${p.p209.v16.questions}；存储键 ${p.p209.v16.storageKey}；自动判分=${p.p209.v16.autoGradingLoop}、并入 v2-split=${p.p209.v16.mergedIntoSplit}、P-200 投影未做=${p.p209.v16.p200AdapterProjectionDone === false}。`);
  lines.push(`- P-200 × v15/v16 整卷适配桥（checker PASS 44/44）：\`回执/P-200/p209-v15-v16-exam-bridge/\` 通用提取器按 r.auto===true 识别 choice/fill/duanju 客观题——v15 出 ${p.p209.v15.bridge.objectiveDrafts} 条客观草约（对 ${p.p209.v15.bridge.objectiveCorrect}/错 ${p.p209.v15.bridge.objectiveWrong}）+ ${p.p209.v15.bridge.subjectiveSelfEval} 条作文自评（已评 ${p.p209.v15.bridge.subjectiveRated}）；v16 出 ${p.p209.v16.bridge.objectiveDrafts} 条客观草约（对 ${p.p209.v16.bridge.objectiveCorrect}/错 ${p.p209.v16.bridge.objectiveWrong}）+ ${p.p209.v16.bridge.subjectiveSelfEval} 条主观自评（已评 ${p.p209.v16.bridge.subjectiveRated}，p203Eligible=false）；空关系 ${p.p209.v15.bridge.noRelationsFailed}/${p.p209.v15.bridge.objectiveDrafts} 与 ${p.p209.v16.bridge.noRelationsFailed}/${p.p209.v16.bridge.objectiveDrafts} ${p.p209.v15.bridge.noRelationsCode}，单条 fixture 各 1 条可适配（v15 64 拒 / v16 9 拒，fixture-only）；passed 回炉任务由 ${p.p209.v15.bridge.passedGuardCode} 与提取器 held=1/actionable=0 双层守住，pending 形状模拟可投影 P-204 relearn（v15 ${p.p209.v15.bridge.pendingFixtureMinutes} 分钟 / v16 ${p.p209.v16.bridge.pendingFixtureMinutes} 分钟）+ P-201 R2/dueQueue；安全投影基线 verdict=${p.p209.v15.bridge.safeBaselineVerdict}（v15 0/${p.p209.v15.bridge.safeBaselineAttempted}、v16 0/${p.p209.v16.bridge.safeBaselineAttempted}）；只读演练，不写 P-201/P-203/P-204/P-209。`);
  lines.push(`- P-401 候选合并包隔离试跑（checker PASS 61/61）：\`回执/P-200/p401-candidate-merge-pack-isolated/\` 将 WP1 5 + WP2 61 + WP3 89 + WP4 5 = 160 题合并为候选 types 112 节/250 题型与 map 41 章/212 节/1034 节点，在 E 盘隔离沙箱实跑正式 \`build-relations.mjs\` exit 0 得 mapped 975/unmapped 5/active 32/needs-repair 771/quarantined 12/unmarked 160（新增 160 题全 unmarked，live 未改）；候选关系下 P-209 v15 65/65、v16 10/10 可适配（${p.p209.p401CandidateMergePack.projection.v15.candidate.verdict} / ${p.p209.p401CandidateMergePack.projection.v16.candidate.verdict}），已 passed 回炉仍 held=1/projected=0；候选包仅供 owner 审定，不是正式题关系，不写 live/P-401/P-301/P-209。`);
  lines.push(`- P-200 × v12 化学整卷适配探针（PASS 31/31）：\`回执/P-200/p209-v12-exam-bridge/\` 提取 15 条客观草约（14 对 1 错，仅 GK2026-HX-01）与 4 条主观自评（仅本地，p203Eligible=false；16 partial/17 full/18 unrated/19 partial）；空关系 15/15 E_QUESTION_RELATION，HX-01 单条 fixture 1/15 可适配（本题 localOnly 0/3，整卷 42/45 留提取器）；passed 回炉任务由适配器 E_REVIEW_STATUS 与提取器 held 双层守住（held=1/可行动=0）；真实产物 \`回执/P-200/p209-v12-exam-bridge/20261230-P200-P209v12整卷闭环适配探针.md\`。`);
  lines.push('- P-200 × 方法卡回顾投影总桥（checker PASS 31/31）：`回执/P-200/p209-method-cards-bridge/` 覆盖 v7/v9/v10/v13/v14 五版共 149 卡/596 工具选项/111 review 对象（全 draft、0 verified；170/170 运行断言）；cardId→questionId 绑定 5/5 一致；真实缺 P-401 关系 5/5 `E_QUESTION_RELATION`，全 passed 5/5 `EMPTY_QUEUE`；fixture 单条关系 5/5 可投影（fixture-only，不是正式关系）；v13 语文 22 卡与 v14 英语 67 卡已纳入只读桥，无正式投影写入；五版 sourceRefs 只指题库/题源，P-206 方法卡引用 0；P-206 名称字面审计仅 1 精确同名（v14「推理判断题」）+5 字面包含候选（v7 3+v10 2），全部 confirmed=false，不得当 P-206 已确认。');
  lines.push(`- P-209 v2-split 隔离补丁包 v1.3 P-200 只读复核（checker PASS 29/29）：\`${P200_P209_PATCH_REVIEW_MD}\` / \`.json\`；候选 \`回执/P-209/补丁包-v2split\` ${p.p209.patchPackageReview.candidate.files} 文件（README ${p.p209.patchPackageReview.candidate.readme.bytes} B，sha256 \`${p.p209.patchPackageReview.candidate.readme.sha256}\`，已与证据一致=${!p.p209.patchPackageReview.candidate.readmeStaleAgainstEvidence}；证据 ${p.p209.patchPackageReview.candidate.evidencePatchVersion}），结论 **${p.p209.patchPackageReview.verdict}**——原 8 项 required-fix：5 项直接关闭（${p.p209.patchPackageReview.checks.filter((c) => c.outcome === 'fixed').map((c) => c.id).join('/')}）+ 3 项边界推迟（${p.p209.patchPackageReview.checks.filter((c) => c.outcome === 'boundary-deferred').map((c) => c.id).join('/')}：v1 不发 P-203 事件、不写 P-204/P-201、不伪造题关系，回炉/due 仅本机 localStorage localOnly）+ 0 open；3 项 advisory 已处理；独立核对断言 ${p.p209.patchPackageReview.evidence.assertionPassed}/${p.p209.patchPackageReview.evidence.assertionTotal}、${p.p209.patchPackageReview.evidence.runtimeSteps} 步/${p.p209.patchPackageReview.evidence.runtimeScreenshots} 截图、0 页面异常/0 控制台错误=${p.p209.patchPackageReview.evidence.runtimeClean}、构建检查 48=${p.p209.patchPackageReview.evidence.buildChecks48}、4 次拿掉检验=${p.p209.patchPackageReview.evidence.knockoutsOk}、沙箱 index sha256 \`${p.p209.patchPackageReview.evidence.sandboxIndex.sha256}\`（${p.p209.patchPackageReview.evidence.sandboxIndex.bytes} B）与 evidence 一致=${p.p209.patchPackageReview.evidence.sandboxHashMatches}；check-preview 对比 newFailures=[]、失败 4→3、baselineUntouched=${p.p209.patchPackageReview.evidence.compare.baselineUntouched}；正式 v2-split ${p.p209.patchPackageReview.formalBaseline.files} 文件且 4 个接入文件哈希未改=${p.p209.patchPackageReview.formalBaseline.insertionHashesMatch}、未合入；**P-200 只读复核不是验收/不是合入许可**；下一轮接 P-203/P-204/P-201 前须走 P-200 adapter 契约（E_QUESTION_RELATION、六键信封、evidenceMode=auto、due=context.today/source=relearn/R2/dueQueue）；是否合入正式 v2-split 由总装/用户口令决定。`);
  lines.push(`- v8 P-200 适配器投影（P-209 21:45 自检）：${p.p209.v8Adapter.verdict} ${p.p209.v8Adapter.passed}/${p.p209.v8Adapter.total}；客观题 ${p.p209.v8Adapter.objectiveCount} 题中 fixture 适配 ${p.p209.v8Adapter.adaptedCount}、拒绝 ${p.p209.v8Adapter.rejectedCount}（E_QUESTION_RELATION）；全量错题投影被拒=${p.p209.v8Adapter.fullProjectionRejected}；fixture-only（仅 GK2026-SX-03/04/05，非 P-401 正式关系）；证据 \`${p.p209.v8Adapter.evidencePath}\`。P-200 确认该结果与参考适配器契约一致，不视为 P-209 验收。`);
  lines.push(`- 问题单：${Object.entries({ Q1: p.p209.q1, Q2: p.p209.q2, Q3: p.p209.q3, Q4: p.p209.q4, Q5: p.p209.q5, Q6: p.p209.q6, Q7: p.p209.q7, Q8: p.p209.q8 }).map(([k, v]) => `${k} ${v}`).join('；')}。`);
  lines.push(`- 方法卡：合计 ${p.p209.methodCards.total} 张，draft ${p.p209.methodCards.draft}、verified ${p.p209.methodCards.verified}，schema ${p.p209.methodCards.schema}，形状符合 ${p.p209.methodCards.shapeConforming}（数学 ${p.p209.methodCards.math.total} 张：draft ${p.p209.methodCards.math.draft}/verified ${p.p209.methodCards.math.verified}；化学 ${p.p209.methodCards.chem.total} 张：draft ${p.p209.methodCards.chem.draft}/verified ${p.p209.methodCards.chem.verified}，${p.p209.methodCards.chem.toolChoices} 工具选项；生物 ${p.p209.methodCards.bio.total} 张：draft ${p.p209.methodCards.bio.draft}/verified ${p.p209.methodCards.bio.verified}，${p.p209.methodCards.bio.toolChoices} 工具选项，review 对象 ${p.p209.methodCards.bio.reviewObjectCards}；语文 ${p.p209.methodCards.chinese.total} 张：draft ${p.p209.methodCards.chinese.draft}/verified ${p.p209.methodCards.chinese.verified}，${p.p209.methodCards.chinese.toolChoices} 工具选项，review 对象 ${p.p209.methodCards.chinese.reviewObjectCards}；英语 ${p.p209.methodCards.english.total} 张：draft ${p.p209.methodCards.english.draft}/verified ${p.p209.methodCards.english.verified}，${p.p209.methodCards.english.toolChoices} 工具选项，review 对象 ${p.p209.methodCards.english.reviewObjectCards}）；v8 整卷：${p.p209.v8.verdict} ${p.p209.v8.assertions} 断言，${p.p209.v8.questions} 题/${p.p209.v8.totalScore} 分，客观 ${p.p209.v8.objectiveScore}/主观 ${p.p209.v8.subjectiveScore}，并入正式 v2-split=${p.p209.v8.mergedIntoSplit}。`);
  lines.push('- P-200 投影协作：v7/v9/v10/v13/v14 回顾记录统一用 `回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs` 投影，方法卡总桥 `回执/P-200/p209-method-cards-bridge/` 已实测（PASS 31/31；五版 149 卡全 draft、0 verified；缺 P-401 正式题关系 5/5 E_QUESTION_RELATION，不送 P-203；v13 reviewKey `p209-v13-yw-review-v1`，v14 `p209-v14-yy-review-v1`；v10/v13/v14 metrics 仅本地，不进 P-203/P-204；P-206 方法卡引用 0，P-206 名称候选 1 精确同名+5 字面包含全 confirmed=false）。');
  lines.push('- P-200 × v11 整卷适配探针（22:14，PASS 31/31）：`回执/P-200/p209-v11-exam-bridge/extract-p209-v11-drafts.mjs` 从 v11 finalState 提取 18 条客观草约（17 对 1 错，仅 GK2026-SW-01）与 4 条主观自评（仅本地，p203Eligible=false）；空关系 18/18 E_QUESTION_RELATION，SW-01 单条 fixture 关系 1/18 可适配；已 passed 回炉任务原样进 `projectP209ReviewTask` 被 `E_REVIEW_STATUS` 拒绝（tasks=0；2026-12-30 22:12 适配器状态守卫加固），提取器亦按 status 先过滤（仅 pending/failed 可行动），当前 held=1、可行动=0；真实产物 `回执/P-200/p209-v11-exam-bridge/20261230-P200-P209v11整卷闭环适配探针.md`。');
  lines.push(`- P-401 题关系覆盖单（checker PASS 46/46）：\`回执/P-200/p209-p401-relation-coverage/\` 对五版 149 卡逐题只读核对 P-401 现状——已映射 active **${p.p209.p401RelationCoverage.coverage}**（仅 GK2026-SX-06 / SX-13 / SX-19），\`unmapped\` ${p.p209.p401RelationCoverage.unmappedAliasMiss} 题（SX 16 / HX 19 / SW 22，knowledge 未命中别名），\`absent\` ${p.p209.p401RelationCoverage.absentNoSubjectSchema} 题（YW 22 / YY 67，P-401 types.json 无语文/英语节定义）；**含物理剩余 14 题（WL-01—06、WL-08—15；原库缺 WL-07，答案待核）后全量 ${p.p209.p401RelationCoverage.allTotal} 题覆盖 ${p.p209.p401RelationCoverage.allCoverage}**（unmapped ${p.p209.p401RelationCoverage.allUnmappedAliasMiss} / absent ${p.p209.p401RelationCoverage.allAbsentNoSubjectSchema} / 待补 ${p.p209.p401RelationCoverage.allPendingRelations}；物理 14 题全 unmapped，另出物理 14 题 CSV），六科题库逐题对账 **${p.p209.p401RelationCoverage.bankTotal}=${p.p209.p401RelationCoverage.bankTotal} true=${p.p209.p401RelationCoverage.bankInventoryMatched}**（19/19/22/22/67/14）；question-map.unmapped 共 ${p.p209.p401RelationCoverage.unmappedTotalInQuestionMap} 条 = 163 题内 ${p.p209.p401RelationCoverage.allUnmappedAliasMiss} + 163 题外 ${p.p209.p401RelationCoverage.unmappedOutsideGk2026} 条（${p.p209.p401RelationCoverage.unmappedOutsideIds.join('/')}，GK2025 生物，不计入）；**补关系工作表 ${p.p209.p401RelationCoverage.worklistRows} 行**（\`${p.p209.p401RelationCoverage.worklistCsv}\`，空白 candidateSecId/TypeId/Level 列；配套 \`collect-p200-p401-relations-from-worklist.mjs\` 收集器 selftest 5/5，空白表 160 未填/0 错误）；3 条现有 active 关系实跑 v7 投影器 ${p.p209.p401RelationCoverage.liveProjectedTasks} 条 P-204+P-201（非 fixture），负对照 M-SX-01 仍 E_QUESTION_RELATION；附 \`preview-p200-p209-p401-relations.mjs\` 候选题关系预检器（v0.2，selftest 17/17，基线 PROJECTED 3 / MISSING 146；\`--scope all\` 可校验 163 题含物理 WL 关系字段；\`--strict-p401-types\` 额外校验 secId/typeId 存在于 P-401 types.json 且 subject 匹配）与 149 行 CSV + 物理 14 题 CSV 供 P-401 owner 补关系；v11 22 题、v12 19 题题号完全落在 v10/v9 方法卡内（41/41），补 P-401 关系可同步解锁；未写 P-401/P-209/content/应用。`);
  lines.push(`- P-401 题关系缺口分诊（checker PASS 27/27）：\`${P401_TRIAGE_MD}\` / \`.csv\` / \`.json\`；把 160 题待补关系工作表逐题对照 P-401 现有 ${p.p209.p401SchemaGap.existingSections} 节 / ${p.p209.p401SchemaGap.existingTypes} 题型分诊——**可直接用现有题型 ${p.p209.p401SchemaGap.mappableCount}/160**（${p.p209.p401SchemaGap.directCoverage}：${p.p209.p401SchemaGap.mappableCandidates.map((x) => `${x.questionId}→${x.candidateSecId}/${x.candidateTypeId}`).join('、')}），**部分可用 ${p.p209.p401SchemaGap.partialCount}**（${p.p209.p401SchemaGap.partialQuestionIds.join('、')}），**需扩学科内节/题型 ${p.p209.p401SchemaGap.needsNewSectionOrTypeCount}**，**需整科建节 ${p.p209.p401SchemaGap.needsNewSubjectSchemaCount}**（YW 22 / YY 67）；即 **${p.p209.p401SchemaGap.requiresSchemaWork} 题在现有词表下无法落关系**，P-401 首要前置是扩节—题型 schema 而非继续等表；P-200 只读建议，所有行 advisory=true / writesP401=false / needsOwnerReview=true，ownerDecision 留空由 P-401 owner 回填；未改工作表与 P-401。`);
  lines.push(`- P-401 五题优先补关系建议包（checker PASS 13/13）：\`${P401_FIVE_CSV}\` / \`.json\` 从 160 题工作表中取 5 条可直接用现有题型的候选，按同表头填 candidateSecId/candidateTypeId（candidateLevel 留空由 P-401 owner 定级）；收集器实跑 5 行全填/0 错误/可输出关系 5，预检器 --scope all --strict-p401-types 得 PROJECTED 4 / MISSING_RELATION 145 / BLOCKED 0 / NO_METHOD_CARD 14 / 范围外 0（物理 WL-05 关系字段齐备 1/非法 0，无方法卡不投影）；仅预检演练，不代表正式关系。`);
  lines.push(`- P-401 扩节 schema 草案（checker PASS 15/15）：\`${P401_SCHEMA_DRAFT_MD}\` / \`.json\` 为 42 个学科内扩节桶各出 1 节+1 题型 DRAFT-* 骨架（不写 P-401）；合并模拟 ${p.p209.p401SchemaGap.existingSections} 节/${p.p209.p401SchemaGap.existingTypes} 题型 → ${p.p209.p401FollowUps.expansionSchemaDraft.afterDraftSections} 节/${p.p209.p401FollowUps.expansionSchemaDraft.afterDraftTypes} 题型；现有直接 5 + 草案覆盖 61 = **${p.p209.p401FollowUps.expansionSchemaDraft.potentialDirectCoverage}** 潜在直接可映射；YW/YY 共 ${p.p209.p401FollowUps.expansionSchemaDraft.wholeSubjectQuestions} 题（${p.p209.p401FollowUps.expansionSchemaDraft.wholeSubjectCoverage}）仅列整科多节多题型设计包，不按 1 节 1 题型模拟；${p.p209.p401FollowUps.expansionSchemaDraft.partialPending} 条部分可用仍待 owner。`);
  lines.push(`- P-401 五题部分可用归属决策单（checker PASS 12/12）：\`${P401_PARTIAL_MD}\` / \`.json\` 为 5 条 PARTIAL_EXISTING（${p401Partial.rows.map((r) => r.questionId).join('/')}）逐题列 ${p401Partial.summary.optionsTotal} 个现有锚点或需扩题型选项（${p401Partial.rows.map((r) => `${r.questionId}=${r.options.length}`).join('、')}）；推荐 ${p401Partial.rows.map((r) => `${r.questionId} ${r.recommendedOptionId}`).join(' / ')}（仅 advisory），ownerDecision 留空由 P-401 owner 回填；不改 P-401。`);
  lines.push(`- P-401 语文/英语整科建节设计草案（checker PASS 15/15）：\`${P401_YWYY_MD}\` / \`.json\` 覆盖 89 条 NEEDS_NEW_SUBJECT_SCHEMA（YW 22 / YY 67）→ ${p.p209.p401FollowUps.ywyySchemaDesign.sections} 节 / ${p.p209.p401FollowUps.ywyySchemaDesign.types} 题型 DRAFT-*（YW 7 节/22 题型/22 题，YY 5 节/11 题型/67 题）；全部 ownerDecision 留空。**实测落库前置**：live map 只有教材节（YW 43 / YY 41），本草案 12 个 exam 域节在 map 中命中 ${p.p209.p401FollowUps.ywyySchemaDesign.mapLiveSectionsFound}/12；build-relations 要求 types.json 每节必须存在于 map 且 nodeIds 命中，正式落库须先选 A（map 增补 12 节）或 B（build-relations 支持 exam 域节）。`);
  lines.push(`- P-401 题关系补齐 owner 总决策板（checker PASS 15/15）：\`${P401_BOARD_MD}\` / \`.json\` 把 160 题分区为 4 个工作包（WP1 直接 5 / WP2 扩节 42 桶 61 题 / WP3 语文英语 12 节 33 题型 89 题 / WP4 部分可用 5 题 13 选项），分配合计 ${p.p209.p401FollowUps.ownerDecisionBoard.assignedTotal}/160、去重 ${p.p209.p401FollowUps.ownerDecisionBoard.uniqueAssigned}、重复 ${p.p209.p401FollowUps.ownerDecisionBoard.duplicate}、缺失 ${p.p209.p401FollowUps.ownerDecisionBoard.missing}；若 WP1+WP2+WP3 全采纳，投影 active ${p.p209.p401FollowUps.ownerDecisionBoard.projectionActive}/${p.p209.p401FollowUps.ownerDecisionBoard.projectionBase}（${p.p209.p401FollowUps.ownerDecisionBoard.projectionRatio}），节/题型 ${p.p209.p401FollowUps.ownerDecisionBoard.afterAllSections}/${p.p209.p401FollowUps.ownerDecisionBoard.afterAllTypes}；board.ownerDecision 与 4 包 ownerDecision 全空。`);
  lines.push(`- P-401 语文/英语 map 选项 A 结构模拟（checker PASS 10/10）：\`${P401_OPTIONA_JSON}\` 只在内存副本中按 build-relations 同口径校验——不改 map 时 ${p.p209.p401FollowUps.optionASimulation.baselineErrors} 条「节不存在」错误（草案节 ${p.p209.p401FollowUps.optionASimulation.baselineDraftSectionsOk}/12 通过）；模拟选项 A 在 map 增补 12 个 exam 域节后，全量 ${p.p209.p401FollowUps.optionASimulation.optionASectionsOk}/${p.p209.p401FollowUps.optionASimulation.optionASectionsTotal} 节、${p.p209.p401FollowUps.optionASimulation.optionATypesOk}/${p.p209.p401FollowUps.optionASimulation.optionATypesTotal} 题型 0 错，草案 12/12 节、33/33 题型通过；关键词自命中 ${p.p209.p401FollowUps.optionASimulation.keywordTypesHit}/${p.p209.p401FollowUps.optionASimulation.keywordTypesTotal} 题型、${p.p209.p401FollowUps.optionASimulation.keywordQuestionsHit}/${p.p209.p401FollowUps.optionASimulation.keywordQuestionsTotal} 题。`);
  lines.push(`- P-301 map exam 域 12 节增补提案（checker PASS 14/14）：\`${P301_MAP_PROPOSAL_MD}\` / \`.json\` 把选项 A 落成可审清单——在 YW/YY chapters 末尾各追加 \`YW-EXAM\` / \`YY-EXAM\` 1 章，共 ${p.p209.p401FollowUps.mapExamSectionsProposal.sections} 节 / ${p.p209.p401FollowUps.mapExamSectionsProposal.nodes} nodes（题型 nodeIds 并集）/ ${p.p209.p401FollowUps.mapExamSectionsProposal.types} 题型 / ${p.p209.p401FollowUps.mapExamSectionsProposal.questions} 题，节点引用 ${p.p209.p401FollowUps.mapExamSectionsProposal.nodeRefsResolved}/${p.p209.p401FollowUps.mapExamSectionsProposal.nodeRefsTotal} 解析；**关键发现**：直接去掉 \`DRAFT-\` 前缀会与 live map 教材节冲突 ${p.p209.p401FollowUps.mapExamSectionsProposal.strippedDraftCollisionCount}/12，故提案正式 ID 用 \`<学科>-EX-*\`（冲突 ${p.p209.p401FollowUps.mapExamSectionsProposal.suggestedIdCollisionCount}）；owner 分工 proposer P-200 / mapOwner P-301 / schemaOwner P-401 / coordinate P-206；advisory=true / writesMap=false / writesP401=false，待 P-301/P-401 审定。`);
lines.push('- P-200 × v11 安全投影 CLI（checker PASS 13/13）：`回执/P-200/p209-v11-exam-bridge/project-v11-safe.mjs` 将提取器 + 适配器串成只读演练（`--state` / `--questions` / `--relations` / `--today` / `--out`）；live 无关系 verdict=BLOCKED_ON_P401_RELATIONS（objective 0/18、review actionable=0/held=1/projected=0、主观 4 条仅本地）；SW-01 单条 fixture 1/18，全 fixture 18/18 verdict=OBJECTIVE_PROJECTION_OK；pending 形状可投影 P-204 relearn（due=today）+ P-201 R2/dueQueue；passed 原样任务被 E_REVIEW_STATUS 拒绝；不写 P-201/P-203/P-204/P-209；基线 `回执/P-200/p209-v11-exam-bridge/20261230-P200-P209v11安全投影演练基线.json`。');
  lines.push(`- 21:03 设计稿：\`${p.p209.patchDesign.path}\`，${p.p209.patchDesign.bytes} B，sha256 \`${p.p209.patchDesign.sha256}\`；designOnly=${p.p209.patchDesign.designOnly}；需先修 ${p.p209.patchDesign.requiredFixCount} 条：${p.p209.patchDesign.findings.filter((f) => f.severity === 'required-fix-before-patch').map((f) => `${f.id} ${f.title}`).join('；')}。`);
  lines.push(`- 边界：${p.p209.externalBoundary}。`);
  lines.push('');
  lines.push('## 7. 缺口清单（按专题/路由聚合）');
  lines.push('');
  for (const g of p.gaps) lines.push(`- [${g.scope}] ${g.topic}${g.from ? `（${g.from}→${(g.to || []).join('/')}）` : ''}：${g.text}`);
  lines.push('');
  lines.push('## 8. 查询方式');
  lines.push('');
  lines.push('- 本目录 `lookup-p200-topic-interconnect.mjs` 支持：`--stats`、`--topic P-209`、`--route R12`、`--bus B6`、`--key questionId`、`--gaps P-209`、`--search 回炉`、`--help`。');
  lines.push('- 只读查询、不写任何专题状态；本查询台是快照，不是各专题正式状态/验收。');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(pkg, null, 2) + '\n';
  const md = renderMarkdown(pkg);
  fs.writeFileSync(rel(path.join('回执/P-200/topic-interop-console', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/topic-interop-console', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT topics=${pkg.summary.topicsTotal} buses=${pkg.summary.busesTotal} routes=${pkg.summary.routesTotal} keys=${pkg.summary.sharedKeysTotal} gaps=${pkg.summary.gapsTotal} missingStates=${pkg.summary.liveStatesMissing.length}`);
}
