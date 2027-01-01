/* build-channel.mjs · P-209 互通 v2 · p203-evidence 通道可复现构建
 * 只读：v1 两份数据、P-203 候选实现（动态 import 仅做纯函数实测）、P-200 适配说明、
 *       P-203 两份交接/回执、P-203 状态、v2 口径、_基线-pins.json。
 * 只写：本目录 channel.json、README.md。不 git、不写任何其他路径。
 * 运行：node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p203-evidence/build-channel.mjs
 */
import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
let root = here;
while (!existsSync(join(root, '学业工作台', '盘点', '项目体系'))) root = dirname(root);
const SYS = join(root, '学业工作台', '盘点', '项目体系');
const P209 = join(SYS, '回执', 'P-209');
const V1 = join(P209, '互通', 'v1');
const V2 = join(P209, '互通', 'v2');
const rel = (p) => p.split(/[\\/]/).join('/');
const repoRel = (abs) => rel(abs.slice(root.length + 1));

function sha256(abs) {
  return createHash('sha256').update(readFileSync(abs)).digest('hex');
}
function source(relPath, role) {
  const abs = join(root, relPath);
  const bytes = statSync(abs).size;
  const sha = sha256(abs);
  return { path: relPath, bytes, sha256: sha, role };
}

/* ---------- 1. 基线 pins 校验（pinned 源必须逐字节一致） ---------- */
const pins = JSON.parse(readFileSync(join(V2, 'channels', '_基线-pins.json'), 'utf8'));
const pinMap = new Map(pins.files.map((f) => [f.path, f]));

const v1IndexPath = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json';
const v1LearnPath = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json';
const objAttemptPath = '学业工作台/盘点/项目体系/回执/P-203/candidates/objective-attempt.mjs';
const p200AdapterMdPath = '学业工作台/盘点/项目体系/回执/P-200/p209-interface-adapter/P209接口适配说明.md';
const p203Handoff5 = '学业工作台/盘点/项目体系/回执/P-203/20261229-第五棒-合入交接单.md';
const p203Receipt6 = '学业工作台/盘点/项目体系/回执/P-203/20261229-第六棒-候选参考实现-回执.md';
const p203StatusPath = '学业工作台/盘点/项目体系/状态/P-203.json';
const v2SpecPath = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/口径-互通扩展-v2.md';

const sources = [
  source(v1IndexPath, 'v1 数据互通索引（164 题/1234 卡/8 个 by* 索引）；题→模型/题型/复合归因与题→考点空链的事实源'),
  source(v1LearnPath, 'v1 学习吸收层（164 学习卡 + 1234 回忆单元正文唯一源；本通道只放指针不复制正文）'),
  source(objAttemptPath, 'P-203 E04/E05 候选参考实现：quiz_attempt 事件形状、G6 门槛 isObjectiveAttempt、21 个 REASON 拒绝码、自评隔离与 append 计数语义'),
  source(p200AdapterMdPath, 'P-200 侧 P-209 接口适配参考说明 §2.1 字段映射、§4 错误码（只读对齐，不重写适配器）'),
  source(p203Handoff5, 'P-203 第五棒合入交接单：G6 统一门槛、fill response 契约待决、E04/E05 应用接入归 P-401/主线（_基线-pins.json 未收录，现场只读哈希）'),
  source(p203Receipt6, 'P-203 第六棒候选实现回执：169/169 真测试、未合入项、P-204 宽门槛差异、learning-evidence.json 未登记（_基线-pins.json 未收录，现场只读哈希）'),
  source(p203StatusPath, '状态/P-203.json：项目归档待命、候选未合入 active、E04/E05 进行中但应用层未接入（_基线-pins.json 未收录，现场只读哈希）')
  /* v2/口径-互通扩展-v2.md 是 v2 自身说明文档且主窗持续增改，按主窗要求不入 sources[] 哈希；
     仅在 boundary.reads 与 proposals.evidence 中作文本路径引用。 */
];

const pinMatchMap = new Map();
for (const s of sources) {
  const pin = pinMap.get(s.path);
  if (pin) {
    if (pin.bytes !== s.bytes || pin.sha256 !== s.sha256) {
      throw new Error(`SOURCE_DRIFT 与基线不一致: ${s.path}\n pin=${pin.bytes}/${pin.sha256}\n now=${s.bytes}/${s.sha256}`);
    }
    pinMatchMap.set(s.path, true);
  } else {
    pinMatchMap.set(s.path, false);
  }
}

/* ---------- 2. 读 v1 数据并独立重算 ---------- */
const idx = JSON.parse(readFileSync(join(V1, 'data', '数据互通索引.json'), 'utf8'));
const learn = JSON.parse(readFileSync(join(V1, 'data', '学习吸收层.json'), 'utf8'));
const byQ = idx.indexes.byQuestionId;
const units = learn.judgmentRecallUnits;
const byLayer = {};
const promptKindsByLayer = {};
for (const u of units) {
  byLayer[u.layer] = (byLayer[u.layer] || 0) + 1;
  const set = new Set(promptKindsByLayer[u.layer] || []);
  for (const p of (u.prompts || [])) set.add(p.kind);
  promptKindsByLayer[u.layer] = [...set].sort();
}
const unitIdsByLayer = {};
for (const u of units) (unitIdsByLayer[u.layer] ||= []).push(u.id);

let modelLinks = 0, modelUnitMissing = 0;
let typeAttrQ = 0, compositeAttrQ = 0, compositeLinks = 0, knowledgeQuestionLinks = 0;
const typeReverseMismatch = [];
const compReverseMismatch = [];
const typeReverse = idx.indexes.byTypeCardId;
const compReverse = idx.indexes.byCompositeId;
const modelUnitIds = new Set(unitIdsByLayer.model);
const typeUnitIds = new Set(unitIdsByLayer.type);
const compUnitIds = new Set(unitIdsByLayer.composite);

for (const q of idx.questions) {
  const rec = byQ[q.questionId];
  const mids = rec?.links?.modelCardIds || [];
  modelLinks += mids.length;
  for (const mid of mids) if (!modelUnitIds.has(mid)) modelUnitMissing++;
  if (q.source?.typeCardId) {
    typeAttrQ++;
    if (!typeUnitIds.has(q.source.typeCardId)) throw new Error('typeCardId 不在 QT 单元集: ' + q.questionId);
  }
  const cids = q.source?.compositeIds || [];
  if (cids.length) { compositeAttrQ++; compositeLinks += cids.length; }
  for (const cid of cids) {
    if (!compUnitIds.has(cid)) throw new Error('compositeId 不在 CP 单元集: ' + q.questionId + ' ' + cid);
  }
  knowledgeQuestionLinks += (rec?.links?.p206KnowledgeCards || []).length;
}
/* 反向索引一致性：byTypeCardId[QT] 应恰为 source.typeCardId 命中的题号集合 */
for (const [tid, qids] of Object.entries(typeReverse)) {
  const expect = idx.questions.filter((q) => q.source?.typeCardId === tid).map((q) => q.questionId).sort();
  const actual = [...qids].sort();
  if (JSON.stringify(expect) !== JSON.stringify(actual)) typeReverseMismatch.push(tid);
}
for (const [cid, qids] of Object.entries(compReverse)) {
  const expect = idx.questions.filter((q) => (q.source?.compositeIds || []).includes(cid)).map((q) => q.questionId).sort();
  const actual = [...qids].sort();
  if (JSON.stringify(expect) !== JSON.stringify(actual)) compReverseMismatch.push(cid);
}
if (typeReverseMismatch.length || compReverseMismatch.length) {
  throw new Error('v1 反向索引与题级归因不一致: type=' + typeReverseMismatch + ' comp=' + compReverseMismatch);
}
const qlcModelMismatch = learn.questionLearningCards.filter((c) => {
  const a = JSON.stringify([...(c.modelCardIds || [])].sort());
  const b = JSON.stringify([...(byQ[c.questionId]?.links?.modelCardIds || [])].sort());
  return a !== b;
}).length;

/* ---------- 3. 动态导入 P-203 候选实现，实测门槛与拒绝码 ---------- */
const objMod = await import(pathToFileURL(join(root, objAttemptPath)).href);
const { isObjectiveAttempt, classifyQuizAttemptEvent, validateQuizAttemptEvent, REASON, SELF_RESULT_COPY } = objMod;
const reasonCodes = Object.keys(REASON);

const fixtureCorrect = {
  id: 'fixture-evt-auto-correct-001',
  ts: '2027-01-01T09:30:00+08:00',
  kind: 'quiz_attempt',
  sessionId: 'fixture-session-20270101-01',
  refs: {
    questionId: 'GK2026-SX-01',
    subject: 'SX',
    evidenceMode: 'auto',
    title: '统计·中位数（fixture 题面来自 v1 索引，作答为合成数据）'
  },
  value: { mode: 'practice', self: false, correct: true, result: 'correct', gradedBy: 'auto', answerRuleVersion: 'single-choice-v1', response: 'B' }
};
const fixtureWrong = {
  id: 'fixture-evt-auto-wrong-001',
  ts: '2027-01-01T09:31:00+08:00',
  kind: 'quiz_attempt',
  sessionId: 'fixture-session-20270101-01',
  refs: {
    questionId: 'GK2026-SX-01',
    subject: 'SX',
    evidenceMode: 'auto',
    errorTag: '错因未标',
    title: '统计·中位数（fixture 题面来自 v1 索引，作答为合成数据）'
  },
  value: { mode: 'practice', self: false, correct: false, result: 'wrong', gradedBy: 'auto', answerRuleVersion: 'single-choice-v1', response: 'A' }
};
const fixtureSelf = {
  id: 'fixture-evt-self-001',
  ts: '2027-01-01T09:32:00+08:00',
  kind: 'quiz_attempt',
  sessionId: 'fixture-session-20270101-01',
  refs: { questionId: 'GK2026-SX-01', subject: 'SX', evidenceMode: 'self', title: '统计·中位数（fixture 自评，非客观证据）' },
  value: { correct: null, result: 'self', selfVerdict: 'pass', mode: 'practice', self: true }
};
const fixtureAutoSelfConflict = {
  id: 'fixture-evt-auto-self-conflict-001',
  ts: '2027-01-01T09:33:00+08:00',
  kind: 'quiz_attempt',
  sessionId: 'fixture-session-20270101-01',
  refs: { questionId: 'GK2026-SX-01', subject: 'SX', evidenceMode: 'auto' },
  value: { self: true, correct: null, result: 'self', selfVerdict: 'pass', mode: 'practice' }
};

function observe(event) {
  const gate = isObjectiveAttempt(event);
  const cls = classifyQuizAttemptEvent(event);
  const val = validateQuizAttemptEvent(event);
  return {
    g6IsObjectiveAttempt: gate,
    classifyDerivedClass: cls.derivedClass,
    classifyIsSelfAttempt: cls.isSelfAttempt,
    validateValid: val.valid,
    validateDerivedClass: val.derivedClass,
    validateReason: val.reason
  };
}
const observed = {
  correct: observe(fixtureCorrect),
  wrong: observe(fixtureWrong),
  self: observe(fixtureSelf),
  autoSelfConflict: observe(fixtureAutoSelfConflict)
};
if (observed.correct.g6IsObjectiveAttempt !== true || observed.correct.validateValid !== true) throw new Error('correct fixture 应通过 G6');
if (observed.wrong.g6IsObjectiveAttempt !== true || observed.wrong.validateValid !== true) throw new Error('wrong fixture 应通过 G6');
if (observed.self.g6IsObjectiveAttempt !== false || observed.self.classifyDerivedClass !== 'self_report' || observed.self.validateDerivedClass !== 'self_report') throw new Error('self fixture 应被 G6 拒绝但归类 self_report');
if (observed.autoSelfConflict.validateReason !== 'EVIDENCE_MODE_AUTO_WITH_SELF_TRUE') throw new Error('auto+self:true 应报 EVIDENCE_MODE_AUTO_WITH_SELF_TRUE');

/* ---------- 4. 组装 channel.json ---------- */
const v1Baseline = {
  数据互通索引: { path: v1IndexPath, bytes: sources[0].bytes, sha256: sources[0].sha256 },
  学习吸收层: { path: v1LearnPath, bytes: sources[1].bytes, sha256: sources[1].sha256 }
};

const fields = [
  { path: 'id', type: 'string', required: true, note: '事件编号；deriveEvidenceEvent 从 eventId|id 读取，缺失报 MISSING_EVENT_ID。正式写库前由事件存储/调用方提供，候选实现不伪造。', sourceSymbol: 'deriveEvidenceEvent → event.id' },
  { path: 'ts', type: 'string(ISO 8601 含时区)', required: true, note: '作答时间；必须是字符串、含 T 且 Date.parse 可解析，否则 MISSING_TS/INVALID_TS。', sourceSymbol: 'deriveEvidenceEvent（ts 校验）' },
  { path: 'kind', type: "'quiz_attempt' 字面量", required: true, note: '事件 kind 只能是 quiz_attempt；objective_attempt 是派生类 derivedClass，不是事件 kind（P-200 适配器 E_KIND 同口径）。', sourceSymbol: 'validateQuizAttemptEvent（INVALID_EVENT_KIND）' },
  { path: 'sessionId', type: 'string', required: true, note: '练习场次；缺失报 MISSING_SESSION_ID，候选不伪造。', sourceSymbol: 'deriveEvidenceEvent → event.sessionId' },
  { path: 'refs', type: 'object', required: true, note: '事件引用块；必须为对象，至少含非空 questionId 与合法 evidenceMode。', sourceSymbol: 'validateQuizAttemptEvent / deriveEvidenceEvent' },
  { path: 'refs.questionId', type: 'string(非空)', required: true, note: '题号；G6 门槛第一条件，缺失/空白报 MISSING_QUESTION_ID。P-209 侧题号形如 GK2026-SX-01（v1 164 题）。', sourceSymbol: 'isObjectiveAttempt / validateQuizAttemptEvent / deriveEvidenceEvent' },
  { path: 'refs.evidenceMode', type: "'auto'|'self'（derive 另接受 'none' 但不产事件）", required: true, note: '证据模式单一来源（resolveEvidenceMode 兼容顶层 evidenceMode）。G6 要求严格等于 auto；self 走自评桶；none 返回 outcome:none、event:null；非法值 INVALID_EVIDENCE_MODE。', sourceSymbol: 'isObjectiveAttempt / resolveEvidenceMode / EVIDENCE_MODES' },
  { path: 'refs.subject', type: 'string', required: false, note: '学科码（P-200 适配示例用 SX 等）；derive 仅从 context/refs 原样拷贝；P-200 参考适配器要求由 P-401 questionRelations 注入，不伪造。', sourceSymbol: 'deriveEvidenceEvent 字段拷贝白名单' },
  { path: 'refs.source', type: 'string', required: false, note: '来源标识；derive 原样拷贝，不做枚举校验。', sourceSymbol: 'deriveEvidenceEvent 字段拷贝白名单' },
  { path: 'refs.secId', type: 'string', required: false, note: 'P-401 节 id（如 SX-4-4）；不是 v1 题型卡 QT-* id；须由 P-401 正式题关系注入，当前 live 仅 3/163 active，缺失时 P-200 适配器报 E_SEC_ID。', sourceSymbol: 'deriveEvidenceEvent 拷贝；P-200 适配器 context.questionRelations' },
  { path: 'refs.typeId', type: 'string', required: false, note: 'P-401 节内题型编码（P-200 示例 SX-4-4-T1）；与 v1 题型卡 id QT-* 不同命名空间，禁止把 QT-* 直接写入本字段；须等 P-401 正式关系。', sourceSymbol: 'deriveEvidenceEvent 拷贝；P209接口适配说明.md §2.1' },
  { path: 'refs.level', type: 'string', required: false, note: '难度/层级（如 A）；题关系有则带，不伪造。', sourceSymbol: 'deriveEvidenceEvent 拷贝；P209接口适配说明.md §2.1' },
  { path: 'refs.unitId', type: 'string', required: false, note: 'P-401 单元 id（P-200 示例与 secId 同形 SX-4-4）；P-204 relearnTask 按它分组；须 P-401 注入，P-200 适配器缺则 E_UNIT_ID。', sourceSymbol: 'deriveEvidenceEvent 拷贝；P209接口适配说明.md §2.1/§4' },
  { path: 'refs.taskId', type: 'string', required: false, note: '关联任务 id（如回炉任务）；derive 原样拷贝。', sourceSymbol: 'deriveEvidenceEvent（ctx.taskId）' },
  { path: 'refs.nodeIds', type: 'string[]', required: false, note: '关联知识节点；derive 复制数组，缺省不带。', sourceSymbol: 'deriveEvidenceEvent（Array.isArray(ctx.nodeIds)）' },
  { path: 'refs.title', type: 'string', required: false, note: '题目标题；derive 缺省回退为 questionId。', sourceSymbol: 'deriveEvidenceEvent（refs.title = ctx.title ?? questionId）' },
  { path: 'refs.errorTag', type: 'string', required: false, note: '错因标签；derive 对客观事件初始化为空串，答错置「错因未标」；P-209 错因门诊正文在 v1 学习吸收层，不写入本字段。', sourceSymbol: 'deriveEvidenceEvent（refs.errorTag）' },
  { path: 'value', type: 'object', required: true, note: '作答值块；auto 分支为客观判分结果，self 分支为严格 5 键自评形状。', sourceSymbol: 'deriveEvidenceEvent / validateQuizAttemptEvent' },
  { path: 'value.self', type: 'boolean', required: true, note: '自评标记；G6 要求严格 ===false 才是客观证据；===true 归 self_report 且不计掌握；既非 true 也非 false 报 SELF_FLAG_MISSING。', sourceSymbol: 'isObjectiveAttempt / isSelfAttempt / validateQuizAttemptEvent' },
  { path: 'value.correct', type: 'boolean|null', required: false, note: 'auto 分支必填布尔（INVALID_CORRECT）；self 分支固定 null。', sourceSymbol: 'validateQuizAttemptEvent / deriveEvidenceEvent' },
  { path: 'value.result', type: "'correct'|'wrong'|'self'", required: false, note: "auto 分支必须与 correct 一致（true↔'correct'，false↔'wrong'），矛盾报 CORRECT_RESULT_MISMATCH；self 固定 'self'。", sourceSymbol: 'validateQuizAttemptEvent / gradeObjectiveAttempt' },
  { path: 'value.selfVerdict', type: "'pass'|'keep'", required: false, note: "仅 self 分支：自评档「已掌握/待巩固」；非法报 INVALID_SELF_VERDICT；self 事件只显示该档，不显示对错与答对率。", sourceSymbol: 'SELF_VERDICTS / deriveEvidenceEvent / SELF_RESULT_COPY' },
  { path: 'value.mode', type: 'string', required: false, note: "练习模式；候选 derive 缺省 'follow'，P-200 参考适配器默认 'practice'（可用 context.mode 覆盖 relearn/review）；两默认值差异待契约统一。", sourceSymbol: 'deriveEvidenceEvent（默认 follow）；P209接口适配说明.md §2.1（默认 practice）' },
  { path: 'value.gradedBy', type: "'auto'（候选产出）", required: false, note: '候选 derive 对客观事件写 gradedBy:\'auto\'；P-200 适配说明 §5 标注为「建议可选、待登记」，learning-evidence.json 下一版未登记前不得作为正式派生依赖。', sourceSymbol: 'deriveEvidenceEvent；P209接口适配说明.md §5' },
  { path: 'value.answerRuleVersion', type: 'string', required: false, note: "判分规则版本（choice 为 single-choice-v1，fill 为 fill-v2）；待 learning-evidence.json 登记。", sourceSymbol: 'gradeObjectiveAttempt（ruleVersion）' },
  { path: 'value.response', type: 'string|string[]', required: false, note: '用户原答，保留不丢；单空字符串与单元素数组等价，多空为数组；多空 fill 数组判分口径契约待 P-401/主线确认（第五棒交接单 §1.C）；待登记字段。', sourceSymbol: 'gradeObjectiveAttempt / 第五棒合入交接单 §1.C' }
];

const rejectMeaning = {
  MISSING_QUESTION_ID: '缺少题号：validate 要求 refs.questionId 非空；derive 还接受顶层 questionId 回退，空白字符串同样拒绝。【validate/derive】',
  INVALID_EVIDENCE_MODE: '证据模式无法识别：refs.evidenceMode 不是 auto/self（validate）；derive 的 none 是合法「不产事件」分支而非错误；grade 对非法模式返回 invalid。【validate/derive/grade】',
  INVALID_SELF_VERDICT: "自评档非法：self 事件的 selfVerdict 必须是 pass 或 keep。【derive】",
  EVIDENCE_MODE_SELF_WITH_SELF_FALSE: "模式与自评标记矛盾：evidenceMode='self' 但 value.self===false，自评题不能按自动判分记录。【validate/derive】",
  EVIDENCE_MODE_AUTO_WITH_SELF_TRUE: "模式与自评标记矛盾：evidenceMode='auto' 但 value.self===true，自动判分题不能写成自评记录。【validate/derive】",
  SELF_SHAPE_VIOLATION: "自评记录形状违规：value 必须恰好是 {correct:null,result:'self',selfVerdict,mode,self:true} 五键，且枚举/类型正确。【validate】",
  CORRECT_RESULT_MISMATCH: "判分结果前后不一致：value.correct 与 value.result（correct/wrong）必须对应。【validate】",
  SELF_FLAG_MISSING: '缺少自评标记：value.self 既不是 true 也不是 false。【validate】',
  INVALID_EVENT: '事件本身不是对象或为空。【validate】',
  INVALID_EVENT_KIND: "不是作答类记录：event.kind 必须严格等于 'quiz_attempt'；objective_attempt 只是派生分类。【validate】",
  INVALID_CORRECT: '客观事件的 value.correct 不是布尔值。【validate】',
  MISSING_EVENT_ID: 'derive 信封缺少事件 id（eventId 或 id 均为空）。【derive envelope】',
  MISSING_TS: 'derive 信封缺少作答时间 ts。【derive envelope】',
  INVALID_TS: 'ts 不是字符串、不含 T 或 Date.parse 无法解析（要求 ISO 8601）。【derive envelope】',
  MISSING_SESSION_ID: 'derive 信封缺少练习场次 sessionId。【derive envelope】',
  INVALID_KIND: '判分题 kind 不是 choice/fill（或 answerRule.type 无法识别）。【grade/derive】',
  INVALID_ANSWER_RULE: '缺少可用 answerRule，或判分过程出现非「不支持归一化步骤」类异常。【grade/derive】',
  UNSUPPORTED_NORMALIZE_STEP: 'answerRule.normalize 含当前实现不支持的归一化步骤。【grade】',
  INVALID_STORE: 'appendQuizAttempt 的 store 不是对象。【append】',
  APPEND_FAILED: '事件写入失败（append 返回 false、storage 写入抛错或无写入器）；异常被捕获，事件不落盘、不改 pendingQuestionIds/dueQueue/计数。【append】',
  INTERNAL_ERROR: 'deriveEvidenceEvent 捕获到未知异常，返回结构化拒绝而不抛出。【derive】'
};
const rejectReasons = reasonCodes.map((code) => ({ code, meaning: rejectMeaning[code] }));

const eventShapeEntry = {
  id: 'eventShape',
  kind: 'quiz_attempt',
  from: objAttemptPath,
  sourceSymbols: {
    gate: 'isObjectiveAttempt (objective-attempt.mjs L104-L106)',
    validate: 'validateQuizAttemptEvent (L247-L270)',
    derive: 'deriveEvidenceEvent (L281-L354)',
    append: 'appendQuizAttempt (L363-L403)',
    reasonTable: 'REASON (L9-L31)',
    copy: 'ERROR_COPY / SELF_RESULT_COPY (L34-L66)'
  },
  fields,
  gate: {
    expression: "event.kind === 'quiz_attempt' && event.refs && event.refs.questionId && event.refs.evidenceMode === 'auto' && event.value && event.value.self === false",
    expressionCompact: "event.kind==='quiz_attempt' && refs.questionId && refs.evidenceMode==='auto' && value.self===false",
    meaning: 'G6 统一读侧门槛（第五棒 2026-12-29 收口）：只有同时满足「作答事件 + 有题号 + 自动判分模式 + 非自评」才是客观证据；缺任一条件一律不得计入掌握。',
    sourceSymbol: 'isObjectiveAttempt',
    note: 'classifyQuizAttemptEvent 据此把事件分为 objective_attempt / self_report / none；self_report 即使带 correct/result 旧字段也按自评归一（DR-01）。'
  },
  rejectReasons,
  envelope: {
    id: { path: 'id', required: true, note: '事件编号；derive 从 eventId|id 读取；正式存储或调用方提供，候选不伪造。' },
    sessionId: { path: 'sessionId', required: true, note: '练习场次；候选不伪造。' },
    ts: { path: 'ts', required: true, note: 'ISO 8601 带时区字符串。' },
    note: '候选实现产出的标准事件体为 {id, ts, kind:"quiz_attempt", refs, value, sessionId}（deriveEvidenceEvent L347）；envelope 完整性只在 derive 入口强制，validateQuizAttemptEvent 本身只校验 kind/questionId/evidenceMode/value（第六棒回执缺口 6）。'
  },
  runtimeObserved: {
    builtBy: 'build-channel.mjs 动态 import 候选实现实测（纯函数，无写入）',
    fixtures: observed
  }
};

const selfEventPolicyEntry = {
  id: 'selfEventPolicy',
  kind: 'policy',
  rule: '自评（value.self===true，或 refs.evidenceMode==="self"）不计掌握：不产生客观证据、不增加 objectiveAttempts/objectiveCorrectQuestions，只进 self 桶（appendQuizAttempt 仅增 selfCount）；P-209 学习卡（retrievalPrompts/calibration/fadeProtocol/errorClinic）与信心校准在自评/主观场景只作学习校准，不得作为掌握证据送 P-203。',
  source: [
    objAttemptPath + '#isObjectiveAttempt/isSelfAttempt/appendQuizAttempt',
    v1LearnPath + '#/design/masteryPolicy'
  ],
  v1MasteryPolicy: learn.design.masteryPolicy,
  uiCopy: {
    label: SELF_RESULT_COPY.label,
    showsSelfVerdict: SELF_RESULT_COPY.showsSelfVerdict,
    showsCorrectWrong: SELF_RESULT_COPY.showsCorrectWrong,
    showsObjectiveRatio: SELF_RESULT_COPY.showsObjectiveRatio,
    verdictText: SELF_RESULT_COPY.verdictText,
    note: 'E05-10 要求真实 UI 走查：自评结果区只显示自评档，不显示客观对错/答对率；该真实走查尚未做（第六棒回执缺口 2）。'
  },
  p209LearningCardUse: 'P-209 题目学习卡的 calibration.before/after 信心比较只用于发现过度自信/低信心；calibration.masteryNote 原文：「校准不是掌握；掌握只认 P-200/P-203 的客观证据。」',
  subjectiveQuestions: { total: idx.summary.subjectiveQuestions, note: 'v1 口径 51 道主观/自评题（scoringMode 非 objective-auto）不给 R2 回炉资格；P-401 live 关系中 GK2026-SX-13 被标 subjective-self-or-teacher，同样不能走客观证据。' }
};

const anchorRulesEntry = {
  id: 'anchorRules',
  kind: 'rule',
  byEventField: {
    'refs.questionId': {
      directEventAnchor: true,
      meaning: 'G6 通过的客观事件自带 refs.questionId；用它在 v1 数据互通索引中可直接、稳定地锚到 question 层与 model 层回忆单元（均为 v1 正式导出 ID，非候选关系）。',
      layers: {
        question: {
          unitId: '<refs.questionId>',
          idPattern: 'GK2026-*',
          unitCount: byLayer.question,
          match: 'judgmentRecallUnits 中 layer==="question" 的 id 与 questionId 逐题相等（构建实测 164/164）',
          learningCardPointer: '学习吸收层.json#/questionLearningCards[questionId]（retrievalPrompts/fadeProtocol/errorClinic/calibration/spacing/interleaving/fiveStepScaffold）',
          promptKinds: promptKindsByLayer.question
        },
        model: {
          unitIds: 'indexes.byQuestionId[questionId].links.modelCardIds → MD-*（学习卡 questionLearningCards[].modelCardIds 同值，构建实测不一致 0）',
          idPattern: 'MD-*',
          linkCount: modelLinks,
          questionsWithLink: Object.values(byQ).filter((r) => (r.links?.modelCardIds || []).length > 0).length,
          missingModelUnit: modelUnitMissing,
          promptKinds: promptKindsByLayer.model
        }
      },
      v1ContentAttributionJoinOnly: {
        caveat: '以下两层在 v1 索引里有题级内容归因字段，可在 P-209 读侧 join 到回忆单元；但它们不是 P-203 事件字段、不是 P-401 正式题关系，禁止回写进 refs.typeId/refs.secId/refs.unitId，也不得据此宣称事件自带题型/复合锚。',
        type: {
          via: 'indexes.byQuestionId[q].source.typeCardId → QT-*；反向索引 indexes.byTypeCardId[QT-*] = questionId[]（构建实测 164 题均有值、反向数组与题级字段完全一致、QT 单元 30 个）',
          unitCount: byLayer.type,
          questionsAttributed: typeAttrQ,
          promptKinds: promptKindsByLayer.type,
          namespaceWarning: 'QT-* 是 v1 题型判断卡 id（如 QT-SX-CHOICE）；P-203 refs.typeId 是 P-401 节内题型编码（P-200 适配示例 SX-4-4-T1），两者不同命名空间，禁止伪造映射。'
        },
        composite: {
          via: 'indexes.byQuestionId[q].source.compositeIds → CP-*；反向 indexes.byCompositeId[CP-*] = questionId[]（构建实测 99 题/99 条链、全部命中 CP 单元、反向一致；其余 65 题无复合归因）',
          unitCount: byLayer.composite,
          questionsAttributed: compositeAttrQ,
          linkCount: compositeLinks,
          promptKinds: promptKindsByLayer.composite,
          namespaceWarning: '复合卡归因来自 v1 判断逻辑库构建期关联（source.compositeIds），非 P-401 正式关系；不得写入 refs 或作为回炉分组 unitId。'
        }
      },
      unanchorable: {
        knowledge: {
          unitIdPattern: 'P206-EXAM-*（知识层回忆单元，带 knowledgeCardId=SX-GN-* 与 p206RecordId）',
          unitCount: byLayer.knowledge,
          reason: '题→考点无题号外键：indexes.byQuestionId[q].links.p206KnowledgeCards 全部为空数组（构建实测总链数 0），索引 summary.directQuestionKnowledgeLinks=0、pendingP401=true；知识层只能经 knowledgeCardId/p206RecordId 与 P-206 对齐，不能由 refs.questionId 直接锚定。',
          futurePath: '须等 P-401 正式题关系（secId/unitId/typeId）或 P-206/后续契约登记题→考点关系后，方可经关系间接锚定；P-200 候选合并包 160 条关系仅 candidate-not-official，不能当外键。',
          promptKinds: promptKindsByLayer.knowledge
        }
      }
    },
    'refs.typeId': {
      directEventAnchor: false,
      note: 'P-203 事件可携带的 refs.typeId 是 P-401 题关系字段（节内题型码，如 SX-4-4-T1），当前无正式来源（P-401 live 仅 3/163 active）。它不直接对应 v1 题型卡 id QT-*；禁止用 v1 source.typeCardId 反填或伪造映射。若未来 P-401 关系给出 typeId↔QT-* 对照表，再按正式契约增补。'
    },
    'refs.secId': {
      directEventAnchor: false,
      note: 'P-401 节 id（如 SX-4-4）；v1 索引无 secId 外键，不能从 GK2026 题号前缀臆造节归属。P-200 参考适配器要求由 context.questionRelations 注入，缺失报 E_SEC_ID。'
    },
    'refs.unitId': {
      directEventAnchor: false,
      note: 'P-401 单元 id，是 P-204 relearnTask 分组键；v1 无该外键。P-204 回炉桥按 questionIds 消费，单元分组以 P-401 正式关系为准。'
    },
    'refs.evidenceMode': {
      directEventAnchor: false,
      note: '模式判别字段而非内容锚点：auto 才进入客观证据；self 只进自评桶；none 不产事件。'
    },
    'value.self': {
      directEventAnchor: false,
      note: '布尔判别字段：false 且其余 G6 条件满足才是客观证据；true 触发自评隔离策略。'
    }
  },
  honestLimits: [
    'refs.questionId 作为 P-203 事件字段，可直接锚定的只有 question 层（单元 id=题号，164/164）与 model 层（links.modelCardIds→MD-*，164 链/164 题，0 缺失）。',
    'type（QT-*，164 题有 v1 内容侧归因）与 composite（CP-*，99 题/99 链）在 v1 索引内确有题级关联字段且反向索引一致，但它们是 v1 构建期内容归因，不是 P-203 事件 refs 字段、不是 P-401 正式题关系；只能在 P-209 读侧做内容 join，不得写入 refs.typeId/secId/unitId，也不得宣称事件直接携带这些层的锚。',
    'knowledge 层（P206-EXAM-* 825 个）没有任何题号外键（directQuestionKnowledgeLinks=0），questionId 不能直接锚定考点/考法层；题→考点保持 pending-official，等待 P-401 关系或后续契约。',
    'refs.typeId/refs.secId/refs.unitId/refs.level/subject 的正式来源是 P-401 questionRelations；live 仅 3/163 active（GK2026-SX-06/13/19），P-200 候选包 160 条一律 candidate-not-official，不得冒充正式关系或用于写 P-203/P-204。',
    'P-203 E04/E05 仍是归档待命的候选实现（169/169 真测试），应用层未接入、learning-evidence.json 未登记；本通道只给只读形状/门槛/锚指针，不提供正式写入路径，所有作答样例均 fixtureOnly。',
    'P-209 学习正文（提示句/渐隐/错因门诊/间隔建议）唯一源是 v1 学习吸收层.json；本通道只放 ID 与 JSON 路径指针，不复制正文、不直写 P-204 排期。',
    '客观证据资格还受题型范围约束：v1 113 题 scoringMode=objective-auto 可走 auto 判分；51 道主观/自评题（含 P-401 标 subjective-self-or-teacher 的 GK2026-SX-13）只做校准，不产生客观证据与 R2 回炉资格。'
  ]
};

const loopEntry = {
  id: 'evidenceToReviewLoop',
  kind: 'loop',
  chain: [
    { step: 1, actor: 'P-203', action: '客观作答产生 quiz_attempt：G6 门槛通过（kind=quiz_attempt + refs.questionId + refs.evidenceMode=auto + value.self===false）后派生 objective_attempt；自评事件只进 self_report。', source: objAttemptPath + '#isObjectiveAttempt' },
    { step: 2, actor: 'P-204', action: '客观错题进入 relearnTask（questionIds 保留题号，reasonCode=R2_RELEARN，按 P-401 unitId 分组；R2 只对客观错题，主观/自评不给资格）。P-204 relearn-path.mjs 候选未合入且现行门槛较宽，对齐见 proposals。', source: '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs（只读，本通道不修改）' },
    { step: 3, actor: 'P-209 v2 回炉接口桥', action: '按 questionIds/questionId 回查 v1 学习吸收层：question/model 层回忆单元、题目学习卡的 errorClinic 错因门诊、fadeProtocol 三阶段渐隐、spacing 间隔建议（1/3/7/14/30 天，仅建议，实际排期归 P-204 dueQueue）；正文不复制，指针指向 v1。', source: v1LearnPath + '#/questionLearningCards' },
    { step: 4, actor: 'P-203', action: '再次客观作答并通过 G6 门槛，形成新的客观证据；P-204 据证据判定状态变化（E06 做题后状态变化回归尚未启动）。', source: '状态/P-203.json（E06 待启动）' }
  ],
  note: '掌握只认客观证据（P-203/P-200 客观作答；教师签核如接入另计）；自评、信心校准、学习卡浏览、间隔建议均不计掌握。闭环中 P-209 只供给按题号的内容锚与学习支架，不拥有证据引擎、不写回炉/调度状态。',
  feedbackGate: 'G6 门槛是闭环唯一的客观证据入口；任何 self=true 或 evidenceMode!=auto 的事件不得触发 R2 错题回炉与掌握状态变化。'
};

const samples = {
  fixtureQuizAttemptAuto: {
    fixtureOnly: true,
    note: '合成样例：题号 GK2026-SX-01 来自 v1 真实索引（choice/objective-auto），但作答 id/sessionId/ts/response 均为 fixture，不代表任何真实作答或证据；不得写入正式事件存储。',
    correct: { fixtureOnly: true, event: fixtureCorrect, expected: 'G6 通过：isObjectiveAttempt=true，derivedClass=objective_attempt，validate valid=true；append 成功时增 objectiveAttempts，correct=true 再增 objectiveCorrectQuestions（本构建未调用 append）。', observed: observed.correct },
    wrong: { fixtureOnly: true, event: fixtureWrong, expected: 'G6 通过：isObjectiveAttempt=true，derivedClass=objective_attempt，correct=false/result=wrong；错题可作为 P-204 R2 relearnTask.questionIds 的输入候选（仍须 P-204/P-401 正式接线）。', observed: observed.wrong }
  },
  fixtureQuizAttemptSelf: {
    fixtureOnly: true,
    note: '合成自评样例：value 为 self 严格五键；预期被客观证据门槛拒绝（G6=false），但作为合法 self_report 被 validate 接受，仅进 self 桶。',
    event: fixtureSelf,
    expected: '客观证据门槛拒绝：isObjectiveAttempt=false、classifyQuizAttemptEvent.derivedClass=self_report；validateQuizAttemptEvent valid=true/reason=null；append 仅增 selfCount，不增客观计数、不产生 R2。UI 文案为「自评不计掌握」。',
    observed: observed.self
  },
  fixtureAutoWithSelfTrueRejected: {
    fixtureOnly: true,
    note: '合成反例：auto 模式却带 self=true，用于演示模式/标记矛盾拒绝码。',
    event: fixtureAutoSelfConflict,
    expected: 'validate 拒绝：valid=false、validateDerivedClass=none、reason=EVIDENCE_MODE_AUTO_WITH_SELF_TRUE，不写入；注意 classifyQuizAttemptEvent 因先判 isSelfAttempt 会把它标为 self_report（分类函数不做模式一致性校验），但该事件校验无效，不得进 self 桶计数。',
    observed: observed.autoSelfConflict
  }
};

const gaps = [
  { id: 'G-P203-EV-01', title: 'P-203 E04/E05 候选未合入、无正式写库与契约登记', detail: 'objective-attempt.mjs 为候选参考实现（169/169 真测试），P-203 状态为归档待命；应用层未接入，learning-evidence.json 未登记 refs.evidenceMode/value.gradedBy/answerRuleVersion/response。本通道仅只读消费形状，不构成正式证据通道。', severity: 'P1' },
  { id: 'G-P203-EV-02', title: 'P-204 现行门槛比 G6 宽，闭环第 2 步存在口径漂移', detail: '第六棒回执缺口 3 与 P-203 状态 notes 记载：回执/P-204/relearn-path.mjs 仍接受 kind==="objective_attempt"、value.evidenceMode 与缺 evidenceMode 的布尔放行；G6 严格门槛为 refs.evidenceMode==="auto" && value.self===false。P-203 未改 P-204，需 P-204/P-401 对齐，否则自评/旧形状可能误入 R2。', severity: 'P1' },
  { id: 'G-P203-EV-03', title: 'knowledge 考点层无题号外键（825 单元不可由 questionId 直锚）', detail: '164 题 links.p206KnowledgeCards 全空，directQuestionKnowledgeLinks=0；题→考点 pending-official，须等 P-401 正式关系或 P-206 后续契约。本通道不伪造 secId/typeId/unitId 与考点映射。', severity: 'P1' },
  { id: 'G-P203-EV-04', title: 'type/composite 仅 v1 内容侧归因，不能当 P-203 refs 或 P-401 关系', detail: 'source.typeCardId 覆盖 164 题、source.compositeIds 覆盖 99 题/99 链，反向索引自洽；但它们来自 v1 判断逻辑库构建期归因，与 P-401 节内题型码（SX-4-4-T1）不同命名空间，也不是事件字段，禁止写入 refs.typeId/secId/unitId。', severity: 'P2' },
  { id: 'G-P203-EV-05', title: 'P-401 live 题关系仅 3/163 active，候选 160 条不可当正式', detail: 'live 仅 GK2026-SX-06→SX-4-2/SX-4-2-T2、GK2026-SX-13→SX-5-4/SX-5-4-T2、GK2026-SX-19→SX-3-2/SX-3-2-T1；其中 SX-13 为主观自评。P-200 候选合并包 160 条标 candidate-not-official；refs.secId/unitId/typeId 与 P-204 分组在正式关系就位前不可接线。', severity: 'P1' },
  { id: 'G-P203-EV-06', title: 'P-209 113 道客观题的判分规则不在 P-203 题库，跨库判分未接线', detail: 'P-203 仅 25 道 SX-4-4 候选（choice 17/fill 8）未合入 active，active 自动可判题=0；P-209 题库（gk2026-hb-*.json）的 answerRule 与 P-203 判分引擎之间无正式适配/合入，P-200 适配器为参考实现且依赖 P-401 关系注入。', severity: 'P1' },
  { id: 'G-P203-EV-07', title: 'fill value.response 多空数组契约未定', detail: '第五棒交接单 §1.C：response 须明确接受 string|string[]（单空等价、多空数组），多空 fill 判分口径与验收向量未覆盖；正式登记前消费方需保留原答并按候选实现兼容。', severity: 'P2' },
  { id: 'G-P203-EV-08', title: '自评真实 UI 走查与 P-204 联动未做（E05-6/E05-10）', detail: '候选仅纯函数+mock/内存 store；真实写入失败注入、自评结果面板「自评不计掌握」DOM 走查、真实 localStorage 与 P-204 联动均未完成。本通道全部样例 fixtureOnly，不代表真实链路验证。', severity: 'P2' }
];

const proposals = [
  {
    id: 'P-P203-EV-01',
    to: 'P-203',
    title: '在证据读侧提供按 questionId 的只读 companion 锚点（或登记 refs.p209LearningUnit）',
    ask: '在 learning-evidence.json 下一版或 evidence 读侧 companion 中，允许（可选）携带 P-209 学习单元指针：questionId→question/model 回忆单元 id 与 v1 JSON 路径；若登记事件字段，建议命名 refs.p209LearningUnit（仅存 id/指针，不复制学习正文），未登记前由 P-209 侧只读桥按 questionId 关联，P-203 引擎不依赖 P-209 内容。',
    why: 'G6 客观证据落地后，P-204 回炉与 P-209 错因门诊/渐隐阶段需要按题号取回学习支架；当前事件体没有学习单元字段，消费方只能各自 join v1，易产生第二份映射。',
    evidence: [v1LearnPath + '#/questionLearningCards（164）', v1IndexPath + '#/indexes/byQuestionId', objAttemptPath + '#deriveEvidenceEvent'],
    priority: 'P1'
  },
  {
    id: 'P-P203-EV-02',
    to: 'P-203',
    title: '正式登记 evidenceMode/gradedBy/answerRuleVersion/response 字段并明确 response 形状',
    ask: '在 learning-evidence.json 下一版登记 refs.evidenceMode（auto/self/none 语义）、value.gradedBy、value.answerRuleVersion、value.response（string|string[]，单空等价、多空为数组），并把 G6 门槛原文写入契约，替代接口示例旧表述。',
    why: '候选实现与 P-200 适配包均把这些字段标为 pendingRegistrationUsed；不登记则正式写库与 P-204 宽门槛对齐都缺少唯一契约源。',
    evidence: [p203Handoff5 + ' §1.C/§1.D', p200AdapterMdPath + ' §5', objAttemptPath + ' L334-L342'],
    priority: 'P1'
  },
  {
    id: 'P-P204-EV-03',
    to: 'P-204',
    title: '回炉输入门槛对齐 G6：仅接受客观证据，拒绝旧 kind/value.evidenceMode 宽口径',
    ask: 'relearn-path.mjs 合入主线前将 R2 输入统一为 refs.evidenceMode==="auto" && value.self===false（并要求 refs.questionId 非空、correct/result 一致）；对 self_report、none、缺 evidenceMode、kind==="objective_attempt" 旧形状显式拒绝或归一，且 R2 仅对 objective-auto 客观错题开放（113 题口径），51 道主观/自评题不给 R2。',
    why: '第六棒回执已记录 P-204 现行宽门槛可能把自评或旧形状误纳入错题回炉，违反「自评不计掌握」红线；P-209 回炉接口桥只按 P-204 正式形状投影，不代改 P-204。',
    evidence: [p203Receipt6 + ' 未过项/缺口 3', '学业工作台/盘点/项目体系/回执/P-204/relearn-path.mjs（只读）', v1IndexPath + '#/summary.objectiveQuestions=113/subjectiveQuestions=51'],
    priority: 'P1'
  },
  {
    id: 'P-P401-EV-04',
    to: 'P-401',
    title: '正式题关系就位时区分 P-401 节内题型码与 v1 QT-* 题型卡，并补齐题→考点关系',
    ask: 'P-401 题关系（secId/typeId/unitId/level，含 evidenceMode 与客观判分可用性）正式化时，给出 typeId（如 SX-4-4-T1）↔ v1 QT-* 题型卡 id、unitId↔CP-* 复合卡、questionId↔P206-EXAM-* 考点记录的正式对照表；在此之前 P-209 的 source.typeCardId/compositeIds 仅标 v1 内容归因，不得写入 refs 或作为分组键。',
    why: 'live 仅 3/163 active、160 条候选 candidate-not-official；knowledge 层 825 单元无题号外键。没有正式关系，refs.typeId/secId/unitId 与 P-204 按单元分组、P-209 考点锚定都无法接线，且存在把两套题型命名空间混同的风险。',
    evidence: [v2SpecPath + ' §2.3', v1IndexPath + '#/summary.directQuestionKnowledgeLinks=0/pendingP401=true', p200AdapterMdPath + ' §2.1/§4'],
    priority: 'P1'
  },
  {
    id: 'P-P200-EV-05',
    to: 'P-200',
    title: '参考适配器注入题关系时隔离 v1 内容归因字段，避免 QT-* 误入 refs.typeId',
    ask: 'P-200 p209-interface-adapter 后续复核中，在 context.questionRelations 校验里显式区分「P-401 正式关系」与「v1 索引 source.typeCardId/compositeIds 内容归因」：后者只能进 localOnly/内容锚 companion，不得映射到 refs.typeId/secId/unitId；并在自检中保留一条反例（QT-SX-CHOICE 不得作为 typeId 接受）。',
    why: 'P-200 适配器是当前最接近接线的参考实现且自检 29/29；v1 题级归因字段齐全（164/99），最容易被误当成 P-401 关系注入，造成跨命名空间伪造映射。本通道不重写该适配器，只提此提案。',
    evidence: [p200AdapterMdPath + ' §2.1（context.questionRelations 示例与 fixture-only 声明）', v1IndexPath + '#/indexes/byQuestionId'],
    priority: 'P2'
  }
];

const channel = {
  schema: 'p209/interop-v2/channel-v1',
  channel: 'p203-evidence',
  title: 'P-203 客观题与学习证据接口侧只读消费与锚定规则（quiz_attempt/G6 门槛/自评隔离/按题号内容锚）',
  generatedAt: '2027-01-01T09:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项',
  v1Baseline,
  sources,
  summary: {
    eventFieldsCount: fields.length,
    rejectCodesCount: rejectReasons.length,
    anchorableLayers: ['question', 'model'],
    anchorableLayersMeaning: '可由 refs.questionId 直接锚定：question 层（单元 id=题号，164）与 model 层（links.modelCardIds→MD-*，164 链）',
    v1ContentAttributionJoinLayers: ['type', 'composite'],
    v1ContentAttributionJoinMeaning: 'v1 题级内容归因可只读 join（type 164 题、composite 99 题/99 链），但不是 P-203 事件字段、不是 P-401 正式关系，不得写入 refs.typeId/secId/unitId',
    unanchorableLayers: ['knowledge'],
    unanchorableLayersMeaning: 'knowledge 层 825 个 P206-EXAM-* 单元无题号外键（directQuestionKnowledgeLinks=0），待 P-401/P-206 正式关系',
    recallUnitsTotal: units.length,
    recallUnitsByLayer: byLayer,
    promptKindsByLayer,
    questionsTotal: idx.summary.questions,
    objectiveAutoQuestions: idx.summary.objectiveQuestions,
    subjectiveQuestions: idx.summary.subjectiveQuestions,
    modelCardLinks: modelLinks,
    modelUnitMissing: modelUnitMissing,
    typeAttributionQuestions: typeAttrQ,
    compositeAttributionQuestions: compositeAttrQ,
    compositeAttributionLinks: compositeLinks,
    knowledgeQuestionLinks: knowledgeQuestionLinks,
    questionLearningCards: learn.questionLearningCards.length,
    qlcModelCardMismatch: qlcModelMismatch,
    gate: "G6: kind==='quiz_attempt' && refs.questionId && refs.evidenceMode==='auto' && value.self===false",
    selfPolicy: '自评不计掌握；self_report 不产生客观证据、不增客观计数、不触发 R2',
    fixturesCount: 4,
    fixtureOnly: true,
    sourcesCount: sources.length,
    sourcesPinnedMatch: sources.filter((s) => pinMatchMap.get(s.path)).length,
    sourcesUnpinnedComputed: sources.filter((s) => !pinMatchMap.get(s.path)).length
  },
  entries: [eventShapeEntry, selfEventPolicyEntry, anchorRulesEntry, loopEntry],
  samples,
  howToConsume: {
    lookupKeys: [
      'event.kind（必须 quiz_attempt；objective_attempt 是派生类不是 kind）',
      'event.refs.questionId（G6 与内容锚的唯一题号键）',
      'event.refs.evidenceMode（auto/self；none 不产事件）',
      'event.value.self（false 才可能是客观证据；true 走自评隔离）',
      'event.id / event.sessionId / event.ts（信封必填，候选不伪造）',
      '禁止把 refs.typeId 当作 QT-* 题型卡 id；refs.secId/unitId 须来自 P-401 正式关系'
    ],
    pointerTo: [
      v1LearnPath + '#/judgmentRecallUnits（1234 单元；id 前缀 QT-/P206-EXAM-/CP-/GK2026-/MD-）',
      v1LearnPath + '#/questionLearningCards（164 张学习卡：retrievalPrompts/fadeProtocol/errorClinic/calibration/spacing）',
      v1IndexPath + '#/indexes/byQuestionId（题→modelCardIds/source.typeCardId/source.compositeIds/links.p206KnowledgeCards）',
      v1IndexPath + '#/indexes/byTypeCardId 与 #/indexes/byCompositeId（题型/复合反向题号数组，v1 内容归因）',
      objAttemptPath + '#isObjectiveAttempt（G6）/validateQuizAttemptEvent/deriveEvidenceEvent/appendQuizAttempt',
      p200AdapterMdPath + ' §2.1 字段映射、§4 错误码（只读对齐，勿重写）'
    ],
    examples: [
      '只读门槛判定（不写 store）：import { isObjectiveAttempt, classifyQuizAttemptEvent } from 回执/P-203/candidates/objective-attempt.mjs；对事件调 isObjectiveAttempt(event)，false 即不得计掌握/不得进 R2。',
      '按题号取内容锚：JSON.parse(v1 数据互通索引).indexes.byQuestionId["GK2026-SX-01"].links.modelCardIds → MD-*；question 层单元 id 即题号；type/composite 仅作 v1 读侧归因；knowledge 层留空。',
      '复现本通道：node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p203-evidence/build-channel.mjs（现场重算哈希并实测 fixtures，重写 channel.json/README.md）。'
    ]
  },
  boundary: {
    reads: [
      'P-209 v1 数据互通索引.json、学习吸收层.json（只读，正文不复制）',
      'P-203 candidates/objective-attempt.mjs（动态 import 纯函数实测；不执行 append 写入）',
      'P-203 第五/六棒交接与回执、状态/P-203.json（只读）',
      'P-200 p209-interface-adapter/P209接口适配说明.md（只读对齐）',
      'channels/_基线-pins.json（只读基线）；v2/口径-互通扩展-v2.md 仅作 v2 自身口径文本参考（主窗持续增改，按要求不入 sources[] 哈希，路径另见于 proposals.evidence）'
    ],
    doesNotDo: [
      '不写 P-203/P-204/P-200/P-401/P-206 任何目录、状态、契约、应用与 content；不 git',
      '不重写 P-200 接口适配器，不重建 P-203 证据引擎或 P-204 回炉/调度引擎',
      '不伪造 secId/typeId/unitId/level 与题→考点、题→题型的正式关系；不把 QT-* 映射进 refs.typeId',
      '不复制 v1 学习正文；不把 fixture 样例当作真实作答或证据；不发布正式写入路径（P-203 候选未合入）',
      '不改动 _基线-pins.json；发现源漂移只在 gaps 记 SOURCE_DRIFT（本次构建未发现）'
    ]
  },
  gaps,
  proposals
};

const outJson = JSON.stringify(channel, null, 2) + '\n';
writeFileSync(join(here, 'channel.json'), outJson, 'utf8');

/* ---------- 5. README.md（≤120 行） ---------- */
const readme = `# p203-evidence · P-203 客观证据接口只读消费与锚定规则

> 通道：\`p203-evidence\`｜schema \`p209/interop-v2/channel-v1\`｜生成时间固定 \`2027-01-01T09:30:00+08:00\`
> 唯一产物目录：\`回执/P-209/互通/v2/channels/p203-evidence/\`（channel.json / README.md / build-channel.mjs）

## 一句话结论

P-203 客观证据的唯一读侧门槛是 **G6**：\`kind==='quiz_attempt' && refs.questionId && refs.evidenceMode==='auto' && value.self===false\`；**自评（self=true）永不计掌握、不产客观证据、不进 R2**。按 \`refs.questionId\` 可直接锚定 v1 回忆单元的 **question 层（id=题号，164）与 model 层（MD-*，164 链）**；type/composite 仅有 v1 内容侧归因（164/99 题），**不是事件字段、不是 P-401 关系**；knowledge 层 825 个单元**无题号外键**，不得伪造。

## entries 结构

1. \`eventShape\`：quiz_attempt 信封与 26 个字段（path/type/required/note/sourceSymbol）、G6 门槛表达式、21 个 \`REASON.*\` 拒绝码（含阶段与中文含义）、envelope 说明；附构建时对 4 个 fixture 的实测结果。
2. \`selfEventPolicy\`：自评隔离策略、\`SELF_RESULT_COPY\`「自评不计掌握」、v1 \`masteryPolicy\`、51 道主观题口径。
3. \`anchorRules\`：按事件字段的锚定规则——\`refs.questionId\` 三层真伪分界、\`refs.typeId/secId/unitId\` 的 P-401 来源约束、7 条 honestLimits。
4. \`evidenceToReviewLoop\`：客观证据（P-203）→ 错题 R2（P-204 questionIds）→ v1 错因门诊/渐隐/间隔指针（P-209）→ 再次客观作答（P-203）。

## 怎么查

\`\`\`bash
# 复现：现场重算哈希、动态 import P-203 候选实现实测、重写本目录两文件
node 学业工作台/盘点/项目体系/回执/P-209/互通/v2/channels/p203-evidence/build-channel.mjs
\`\`\`

- 门槛判定（只读，不写 store）：\`isObjectiveAttempt(event)\` / \`classifyQuizAttemptEvent(event)\`，源 \`回执/P-203/candidates/objective-attempt.mjs\`。
- 题号内容锚：\`数据互通索引.json#/indexes/byQuestionId/<qid>\`（\`links.modelCardIds\`、\`source.typeCardId/compositeIds\`、空的 \`links.p206KnowledgeCards\`）；正文在 \`学习吸收层.json#/questionLearningCards/<qid>\` 与 \`#/judgmentRecallUnits\`，本通道不复制正文。
- 字段映射/错误码对齐 P-200 参考适配器 \`回执/P-200/p209-interface-adapter/P209接口适配说明.md\` §2.1/§4；**不重写该适配器**。

## 关键缺口（≤6）

1. **P1** P-203 E04/E05 候选未合入应用，\`learning-evidence.json\` 未登记 evidenceMode/gradedBy/response 等字段，无正式写库路径。
2. **P1** P-204 \`relearn-path.mjs\` 仍是较宽旧门槛（接受 \`kind==='objective_attempt'\`、\`value.evidenceMode\`、缺模式布尔放行），与 G6 不一致，自评/旧形状有误入 R2 风险。
3. **P1** knowledge 考点层 825 单元无题号外键（\`directQuestionKnowledgeLinks=0\`），题→考点 pending-official，等 P-401/P-206。
4. **P1** P-401 live 题关系仅 3/163 active（GK2026-SX-06/13/19，SX-13 为主观自评）；P-200 候选 160 条仅 \`candidate-not-official\`。
5. **P1** P-209 113 道客观题的判分规则未与 P-203 引擎接线；P-203 active 自动可判题仍为 0（25 道 SX-4-4 候选未合入）。
6. **P2** fill 多空 \`value.response\` 数组契约未定；E05-6/E05-10 真实写入失败注入与自评 UI 走查未做。

## 提案（≤5）

1. **P-203/P1**：evidence 读侧提供按 questionId 的只读 companion 锚点，或登记可选 \`refs.p209LearningUnit\`（仅指针）。
2. **P-203/P1**：正式登记 \`refs.evidenceMode\`、\`value.gradedBy/answerRuleVersion/response\`（string|string[]）并写入 G6 契约。
3. **P-204/P1**：R2 输入对齐 G6 严格门槛，仅客观错题；51 道主观/自评题不给 R2。
4. **P-401/P1**：正式题关系给出 P-401 题型码↔QT-*、unitId↔CP-*、questionId↔P206-EXAM-* 对照表；此前 v1 归因不得写入 refs。
5. **P-200/P2**：参考适配器隔离 v1 内容归因，禁止把 QT-* 当 \`refs.typeId\` 注入并补反例自检。

## 自检数字

- entries：${channel.entries.length}（eventShape / selfEventPolicy / anchorRules / evidenceToReviewLoop）；fields ${fields.length}；rejectReasons ${rejectReasons.length}。
- 锚定：直接 question ${byLayer.question} + model ${byLayer.model}（${modelLinks} 链/缺 ${modelUnitMissing}）；v1 归因 type ${typeAttrQ} 题、composite ${compositeAttrQ} 题/${compositeLinks} 链；不可锚 knowledge ${byLayer.knowledge}（题号外键 ${knowledgeQuestionLinks}）。
- 回忆单元合计 ${units.length}（type ${byLayer.type}/knowledge ${byLayer.knowledge}/composite ${byLayer.composite}/question ${byLayer.question}/model ${byLayer.model}）；学习卡 ${learn.questionLearningCards.length}；qlc↔索引 modelCardIds 不一致 ${qlcModelMismatch}。
- sources：${sources.length} 个，其中 ${sources.filter((s) => pinMatchMap.get(s.path)).length} 个与 \`_基线-pins.json\` 字节/SHA256 完全一致；${sources.filter((s) => !pinMatchMap.get(s.path)).length} 个 pins 未收录的只读消费源现场哈希（role 已标注）。
- fixtures：${channel.summary.fixturesCount} 个事件全部 \`fixtureOnly:true\`；构建实测 correct/wrong 过 G6、self 被 G6 拒（self_report）、auto+self:true 报 EVIDENCE_MODE_AUTO_WITH_SELF_TRUE。
- 写入边界：仅本目录 \`channel.json\` 与 \`README.md\`（构建脚本自身）；未改 P-203/v1/P-200/状态/content/应用，未 git。
`;
writeFileSync(join(here, 'README.md'), readme, 'utf8');

console.log('BUILD OK');
console.log('channel.json bytes:', statSync(join(here, 'channel.json')).size);
console.log('README.md bytes:', statSync(join(here, 'README.md')).size);
console.log('entries:', channel.entries.length, 'fields:', fields.length, 'reasons:', rejectReasons.length, 'gaps:', gaps.length, 'proposals:', proposals.length);
console.log('layers:', JSON.stringify(byLayer));
console.log('anchors: modelLinks', modelLinks, 'typeQ', typeAttrQ, 'compQ', compositeAttrQ, 'compLinks', compositeLinks, 'kLinks', knowledgeQuestionLinks, 'qlcMismatch', qlcModelMismatch);
console.log('pins match:', sources.filter((s) => s.pinMatch).length + '/' + sources.length);
console.log('observed:', JSON.stringify(observed));
