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
const must = (p) => {
  if (!fs.existsSync(abs(p))) throw new Error(`缺少输入文件：${p}`);
};
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(abs(p))).digest('hex');
const stamp = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const base = '回执/P-200/p209-interface-response';
const outJson = `${base}/20261230-P200-P209接口需求应答单.json`;
const outMd = `${base}/20261230-P200-P209接口需求应答单.md`;

const sources = [
  { id: 'S01', path: '回执/P-209/隔离试跑/v6-真实闭环/README.md', role: 'P-209 给 P-203/P-204 的草约原文与本地状态样例' },
  { id: 'S02', path: '回执/P-209/20261230-六科应试覆盖与缺口账.md', role: 'P-209 首棒缺口账与接口协作诉求' },
  { id: 'S03', path: '回执/P-209/20261230-应试专项首棒-质量真相与数学真实闭环.md', role: 'P-209 独立专项首棒边界与隔离样板口径' },
  { id: 'S04', path: '回执/P-203/evidence-interface-suggestion.md', role: 'P-203 证据事件接口建议（建议稿，未合入）' },
  { id: 'S05', path: '回执/P-203/objective-attempt-接口示例.md', role: 'P-203 objective_attempt 接口示例与 G6 读侧门槛' },
  { id: 'S06', path: '回执/P-204/relearn-path.mjs', role: 'P-204 R2_RELEARN 回炉任务与今日计划投影候选实现' },
  { id: 'S07', path: '回执/P-201/todayPlan-contract-v0.3.md', role: 'P-201 todayPlan v0.3 的 R2/dueQueue 语义定稿' },
  { id: 'S08', path: '回执/P-201/todayPlan-contract-v0.4.md', role: 'P-201 todayPlan v0.4 继承关系' },
  { id: 'S09', path: '学业工作台/应用/contracts/learning-evidence.json', role: '学习证据契约 v1.1.1（quiz_attempt 必填字段、objective_attempt 证据类）' },
  { id: 'S10', path: `${base}/../topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json`, role: '20:06 P-200 专题互通矩阵（R12 P-200→P-209 路由）' }
];
for (const s of sources) must(s.path);

const sourcePins = sources.map((s) => ({
  id: s.id,
  path: s.path,
  role: s.role,
  bytes: fs.statSync(abs(s.path)).size,
  sha256: sha256(s.path)
}));

const has = (text, token, label) => {
  if (!text.includes(token)) throw new Error(`源文件缺少预期口径：${label}（${token}）`);
};
const p209Readme = readText(sources[0].path);
const p209Gap = readText(sources[1].path);
const p209First = readText(sources[2].path);
const p203Suggestion = readText(sources[3].path);
const p203Example = readText(sources[4].path);
const p204Code = readText(sources[5].path);
const p201v03 = readText(sources[6].path);
const p201v04 = readText(sources[7].path);
const contract = JSON.parse(readText(sources[8].path));
const matrix = JSON.parse(readText(sources[9].path));

has(p209Readme, "evidenceMode:'auto'", 'P-209 事件草约 evidenceMode 顶层');
has(p209Readme, 'score:number, maxScore:number', 'P-209 事件草约 score/maxScore');
has(p209Readme, 'refs:{questionId, examId}', 'P-209 事件草约 refs.examId');
has(p209Readme, "source:'p209-v6-exam'", 'P-209 回炉任务草约 source');
has(p209Readme, '"status": "pending | passed | failed"', 'P-209 回炉任务草约 status');
has(p203Suggestion, "value.self === false", 'P-203 objective_attempt 判据');
has(p203Example, "refs.evidenceMode==='auto' && value.self===false", 'P-203 G6 读侧门槛');
has(p204Code, "unitId + '-relearn'", 'P-204 taskId 规则');
has(p204Code, "source: 'relearn'", 'P-204 source');
has(p204Code, "reasonCode: 'R2_RELEARN'", 'P-204 reasonCode');
has(p204Code, "it.reasonCode === 'R2_RELEARN' ? 'R2'", 'P-204→P-201 R2 映射');
has(p201v03, "R2_RELEARN → reasonCode:'R2' + source:'dueQueue'", 'P-201 R2 语义');
has(p201v04, '同 v0.3', 'P-201 v0.4 继承');
if (contract.version !== '1.1.1') throw new Error(`学习证据契约版本变化：${contract.version}`);
has(p209First, '正式 v2-split 合入 0 行', 'P-209 正式基线未合入');
has(p209Gap, '163 题', 'P-209 真实真题库合计 163 题');
has(p209Gap, '不拿 825 条知识卡当六科应试覆盖', 'P-209 真题口径不混用 825 知识卡');
has(p209First, 'P209_V6_RUNTIME_PASS', 'P-209 隔离样板自跑通过');

const matrixR12 = matrix.routes?.find((r) => r.id === 'R12');
if (!matrixR12) throw new Error('矩阵缺少 R12 路由');

const eventSpec = [
  { key: 'id', level: 'contract', reason: '信封六键之一' },
  { key: 'ts', level: 'contract', reason: '信封六键之一；ISO 8601 时间，P-209 草约的 at 需改名为 ts' },
  { key: 'kind', level: 'contract', reason: "固定为 quiz_attempt" },
  { key: 'refs', level: 'contract', reason: '信封六键之一' },
  { key: 'value', level: 'contract', reason: '信封六键之一' },
  { key: 'sessionId', level: 'contract', reason: '信封六键之一' },
  { key: 'refs.questionId', level: 'contract', reason: '必填非空题号；缺失则 DR-01 不进入任何派生' },
  { key: 'refs.subject', level: 'contract', reason: '必填：SX|WL|HX|SW|YW|YY|""' },
  { key: 'refs.secId', level: 'contract', reason: '参与节级派生时必填' },
  { key: 'refs.typeId', level: 'contract', reason: '参与题型派生时必填' },
  { key: 'refs.level', level: 'example', reason: 'P-203 接口示例字段表沿用字段' },
  { key: 'refs.evidenceMode', level: 'gate', reason: "P-203 第五棒 G6 读侧门槛要求 === 'auto'；字段本身尚待 P-401/主线登记" },
  { key: 'value.mode', level: 'contract', reason: '必填非空字符串：practice/relearn/review' },
  { key: 'value.self', level: 'contract', reason: '客观题固定 false' },
  { key: 'value.correct', level: 'contract', reason: 'boolean' },
  { key: 'value.result', level: 'contract', reason: "correct|wrong，必须与 value.correct 一致" },
  { key: 'value.gradedBy', level: 'pending', reason: '建议可选扩展，待 P-401/主线登记' },
  { key: 'value.answerRuleVersion', level: 'pending', reason: '建议可选扩展，待 P-401/主线登记' },
  { key: 'value.response', level: 'pending', reason: '建议可选扩展，待 P-401/主线登记' },
  { key: 'refs.unitId', level: 'optional', reason: '可选；缺省读侧回退 refs.secId' },
  { key: 'refs.taskId', level: 'pending', reason: '建议可选扩展，待 P-401/主线登记' },
  { key: 'refs.nodeIds', level: 'pending', reason: '建议可选扩展，待 P-401/主线登记' }
];

const p209EventQuote = "每道客观题提交生成一条 quiz_attempt：{kind:'quiz_attempt', evidenceMode:'auto', value:{self:false, correct:boolean, score:number, maxScore:number}, refs:{questionId, examId}, at}。P-203 现有候选实现使用 objective_attempt 兼容 quiz_attempt；本样板不写 P-203 存储，仅保留同名字段以便接线。";
has(p209Readme, '每道客观题提交生成一条 `quiz_attempt`', 'P-209 事件草约原文入口');
const eventDraftKeys = ['kind', 'evidenceMode', 'at', 'refs.questionId', 'refs.examId', 'value.self', 'value.correct', 'value.score', 'value.maxScore'];
const eventContainers = ['refs', 'value'];
const eventPresentKeys = new Set([...eventDraftKeys, ...eventContainers]);
const eventMissing = eventSpec.filter((f) => f.level === 'contract' && !eventPresentKeys.has(f.key)).map((f) => ({ field: f.key, reason: f.reason }));
const eventMissingGate = eventSpec.filter((f) => f.level === 'gate' && !eventPresentKeys.has(f.key)).map((f) => ({ field: f.key, reason: f.reason }));
const eventMissingExample = eventSpec.filter((f) => f.level === 'example' && !eventPresentKeys.has(f.key)).map((f) => ({ field: f.key, reason: f.reason }));
const eventAudit = {
  draftKeys: eventDraftKeys,
  presentCanonical: eventSpec.filter((f) => f.level === 'contract' && eventPresentKeys.has(f.key)).map((f) => f.key),
  missingContract: eventMissing,
  missingGate: eventMissingGate,
  missingExample: eventMissingExample,
  misplaced: [
    { from: 'evidenceMode@topLevel', to: 'refs.evidenceMode', detail: '读侧门槛检查 refs.evidenceMode，不读取顶层字段' },
    { from: 'at@topLevel', to: 'ts', detail: '信封六键用 ts（ISO 8601），不接受 at' }
  ],
  unregisteredExtras: [
    { field: 'refs.examId', status: '未在 learning-evidence v1.1.1 或 P-203 建议字段表中登记；需 P-401/主线登记后才能作为正式派生依赖' },
    { field: 'value.score', status: '未登记；不得替代 value.correct/value.result 的必填一致性' },
    { field: 'value.maxScore', status: '未登记；不得替代 value.correct/value.result 的必填一致性' }
  ],
  semanticMismatch: [
    { issue: '草约称“objective_attempt 兼容 quiz_attempt”', correction: 'objective_attempt 不是事件 kind，而是 quiz_attempt 且证据门槛成立的派生证据类；实际写入 kind 只能是 quiz_attempt' },
    { issue: '草约未写 value.result / value.mode', correction: '必须补 value.result（correct|wrong，与 correct 一致）与 value.mode（practice/relearn/review）' },
    { issue: '草约 refs 只有 questionId / examId', correction: '真题要被节级/题型/回炉消费，须补 subject、secId、typeId（及示例 level）；需 P-401 题关系映射' }
  ],
  readyForFormalP203Store: false,
  verdict: '方向与 P-203 同轴，但草约事件缺 8 个契约必填字段、evidenceMode 位置不对、at 需改名，且引用未登记扩展；只能作为隔离草约，不能直接写 P-203 正式存储'
};

const p209TaskQuote = "客观错题生成 {taskId, dueDate, reasonCode:'R2_RELEARN', questionIds, source:'p209-v6-exam', status}；回炉通过后更新 status='passed' 与 nextDue。";
has(p209Readme, '客观错题生成 `{taskId, dueDate, reasonCode:', 'P-209 回炉任务草约原文入口');
const p209TaskStateQuote = "id: p209-v6-review-2026-12-31 / dueDate: 2026-12-31 / questionIds: [GK2026-SX-03] / reasonCode: R2_RELEARN / source: p209-v6-exam / status: pending|passed|failed / passedAt / nextDue";
has(p209Readme, '"id": "p209-v6-review-2026-12-31"', 'P-209 本地 reviewTask 样例 id');
has(p209Readme, '"dueDate": "2026-12-31"', 'P-209 本地 reviewTask 样例 dueDate');
has(p209Readme, '"nextDue": null', 'P-209 本地 reviewTask 样例 nextDue');

const p204Fields = [
  { key: 'taskId', reason: '固定格式 <unitId>-relearn' },
  { key: 'unitId', reason: '必填；P-204 按单元生成/消费' },
  { key: 'kind', reason: "固定 'relearn'" },
  { key: 'reasonCode', reason: "固定 'R2_RELEARN'" },
  { key: 'reasonLabel', reason: "固定 '错题回炉'" },
  { key: 'title', reason: '回炉任务标题' },
  { key: 'shortTitle', reason: '短标题' },
  { key: 'minutes', reason: 'max(5, min(20, 错题数×3))' },
  { key: 'questionIds', reason: '当前单元待回炉题号数组' },
  { key: 'source', reason: "固定 'relearn'" },
  { key: 'due', reason: 'P-204 任务项 due 字段（当天）' },
  { key: 'href', reason: '切片链接，可为空字符串' }
];
const taskDraftKeys = ['taskId', 'id', 'dueDate', 'questionIds', 'reasonCode', 'source', 'status', 'passedAt', 'nextDue'];
const taskPresent = new Set(taskDraftKeys);
const p204Missing = p204Fields.filter((f) => !taskPresent.has(f.key) && !(f.key === 'unitId' && false)).map((f) => ({ field: f.key, reason: f.reason }));
const taskAudit = {
  draftKeys: taskDraftKeys,
  presentCanonical: p204Fields.filter((f) => taskPresent.has(f.key)).map((f) => f.key),
  missingP204: p204Missing,
  mismatches: [
    { field: 'source', p209: "p209-v6-exam", canonicalP204: "relearn", canonicalP201: "dueQueue", detail: 'source 不在 P-204/P-201 可接受枚举；来源痕迹只能另放未登记扩展或本地层' },
    { field: 'taskId', p209: 'p209-v6-review-2026-12-31（样例 id，且同一稿混用 id/taskId）', canonicalP204: '<unitId>-relearn（如 SX-4-4-relearn）', canonicalP201: '原样保留 taskId', detail: '缺 unitId 无法组成规范 taskId；整卷跨单元任务须按单元拆分或等下一版接口定义' },
    { field: 'reasonCode', p209: 'R2_RELEARN', canonicalP204: 'R2_RELEARN', canonicalP201: "R2（source 同步为 dueQueue）", detail: 'P-204 原值与 P-201 投影值不同，不能原样透传' },
    { field: 'questionIds', p209: '整卷错题（样例 GK2026-SX-03）', canonicalP204: '当前 unitId 的 pending 题号数组', canonicalP201: 'toTodayPlanItems 不投影该字段（P-201 item 字段表无 questionIds）', detail: 'P-204 的 questionIds 按单元范围；跨节整卷题须按题关系映射到各自 unitId' },
    { field: 'dueDate', p209: '固定日期 2026-12-31', canonicalP204: '任务出现当天的 due（today）', canonicalP201: '不投影 dueDate；日期由 todayPlan.date 表示', detail: 'P-204 在 deriveDueQueue 内按当天计算，不把静态 dueDate 当契约字段' },
    { field: 'status/passedAt/nextDue', p209: '本地 status=pending|passed|failed、passedAt、nextDue', canonicalP204: '无外部写入 status 字段；状态由客观证据/判定派生，nextDue 由 ReviewEngine 计算', canonicalP201: '不投影这些字段', detail: 'P-209 应通过写入回炉 quiz_attempt（mode=relearn）让 P-204 重新判定，并读回 judgement/nextDue，不直接写 P-204 状态' }
  ],
  unregisteredLocalFields: [
    { field: 'dueDate', disposition: '保留在 P-209 本地 UI 层；不作为 P-204 item 字段' },
    { field: 'status', disposition: '保留在 P-209 本地 UI 层；正式状态从 P-204 judgement 派生' },
    { field: 'passedAt', disposition: '保留在 P-209 本地 UI 层；正式 passedAt 从 P-204 判定读取' },
    { field: 'nextDue', disposition: '保留在 P-209 本地 UI 层；正式 nextDue 由 ReviewEngine 计算' },
    { field: 'id', disposition: '与 taskId 二选一；对齐 P-204 时统一用 taskId' }
  ],
  readyForFormalP204Task: false,
  verdict: 'P-209 的 reviewTask 是本地整卷回炉 UI 模型，不是 P-204 relearnTask / P-201 todayPlan item；缺 unitId/kind/title/shortTitle/minutes/reasonLabel/due/href 8 项且 source、taskId、投影口径均不一致，不能直接写入 P-204 或 P-201'
};

const responseA = {
  id: 'A',
  code: 'A',
  direction: 'P-209 → P-203',
  requestTitle: '客观题提交写 quiz_attempt（evidenceMode=auto, value.self=false）',
  verdict: eventAudit.verdict,
  aligned: [
    "事件 kind 选 quiz_attempt，与 learning-evidence.json v1.1.1 eventKinds 对齐",
    'value.self=false 与 P-203 客观题判据同轴',
    "意图写 evidenceMode='auto'，与 P-203 第五棒 G6 读侧门槛方向一致（但位置需移到 refs）",
    '自评隔离口径（主观题只作 self_report、不写客观 quiz_attempt、不进 R2_RELEARN）与 Q6=A 一致'
  ],
  canonicalSpec: {
    contractVersion: contract.version,
    eventKind: 'quiz_attempt',
    envelope: ['id', 'ts', 'kind', 'refs', 'value', 'sessionId'],
    fields: eventSpec,
    objectiveConsistency: contract.quizAttemptFieldTable.objective.consistency,
    gate: "refs.evidenceMode==='auto' && value.self===false（P-203 G6 / P-204 消费门）",
    pendingRegistration: ['refs.evidenceMode', 'refs.taskId', 'refs.nodeIds', 'value.gradedBy', 'value.answerRuleVersion', 'value.response'],
    registryState: 'learning-evidence.json v1.1.1 现文 + P-203 objective-attempt 接口示例（建议稿/待 P-401/主线登记）；E04/E05 尚未实施'
  },
  audit: eventAudit,
  adapterTemplate: {
    note: '占位符 <...> 必须由 P-401 题关系表或答题会话补齐；不伪造值。',
    event: {
      id: '<P-203 事件存储 append 生成的 id>',
      ts: '<ISO 8601 带时区，如 2026-12-30T20:30:00+08:00>',
      kind: 'quiz_attempt',
      refs: {
        questionId: 'GK2026-SX-03',
        subject: 'SX',
        secId: '<P-401 题关系映射的 secId>',
        typeId: '<P-401 题关系映射的 typeId>',
        level: '<题条 level>',
        unitId: '<P-401 题关系映射的 unitId，缺省可回退 secId>',
        evidenceMode: 'auto',
        examId: 'GK2026-SX'
      },
      value: {
        mode: 'practice',
        self: false,
        correct: false,
        result: 'wrong',
        gradedBy: 'auto',
        answerRuleVersion: '<题条 answerRule 版本，如有>',
        response: '<归一化作答，如 C>',
        score: '<待 P-401/主线登记；未登记前勿作为派生依据>',
        maxScore: '<待 P-401/主线登记；未登记前勿作为派生依据>'
      },
      sessionId: '<答题会话 id>'
    },
    remainingPendingRegistration: '上面示例中的 refs.evidenceMode、refs.examId、value.gradedBy、value.answerRuleVersion、value.response、value.score/value.maxScore 在正式写库前均需登记或降级为本地字段；契约必填六键与 value.result/mode 不应等待登记。'
  },
  requiredFixes: [
    { code: 'A-01', owner: 'P-209', action: "把顶层 evidenceMode 移到 refs.evidenceMode:'auto'（G6 读侧门槛只读 refs）" },
    { code: 'A-02', owner: 'P-209', action: '把顶层 at 改为信封 ts，补齐信封六键：id、ts、kind、refs、value、sessionId' },
    { code: 'A-03', owner: 'P-209', action: '补 refs.subject、refs.secId、refs.typeId、refs.level；secId/typeId/unitId 需由 P-401 题关系映射真题' },
    { code: 'A-04', owner: 'P-209', action: "补 value.mode 与 value.result（correct|wrong）；确保 correct===true ⇔ result==='correct'" },
    { code: 'A-05', owner: 'P-203/P-401/主线', action: '在 learning-evidence.json 下一版登记可选字段（refs.evidenceMode/refs.taskId/refs.nodeIds/value.gradedBy/value.answerRuleVersion/value.response），并统一 G6 门槛' },
    { code: 'A-06', owner: 'P-203/P-401/主线', action: '对 refs.examId、value.score/maxScore 给出登记或拒绝结论；给真题 GK2026-* 提供正式题号与 secId/typeId/unitId/level 映射' },
    { code: 'A-07', owner: 'P-203/应用主线', action: 'E04/E05 落地前不开放正式写库；P-209 保留隔离样板并只通过适配层输出草约' }
  ]
};

const responseB = {
  id: 'B',
  code: 'B',
  direction: 'P-209 → P-204 → P-201',
  requestTitle: '客观错题生成 R2_RELEARN 回炉任务（dueDate/questionIds/reasonCode/status）',
  verdict: taskAudit.verdict,
  aligned: [
    "概念方向对齐：错题进 R2_RELEARN 回炉，reasonCode 名称与 P-204 候选实现一致",
    'questionIds 承载错题题号与 P-204 relearnTask.questionIds 方向一致',
    '自评不进回炉与 P-204 消费门一致',
    '回炉通过后下次复习由间隔复习引擎给 nextDue 的方向合理（具体日期由 ReviewEngine 计算）'
  ],
  canonicalSpec: {
    p204RelearnTask: {
      taskId: "<unitId>-relearn",
      unitId: '<unitId>',
      kind: 'relearn',
      reasonCode: 'R2_RELEARN',
      reasonLabel: '错题回炉',
      title: '回炉：重做 N 道客观错题（自动判分）',
      shortTitle: '错题回炉',
      minutes: 'max(5, min(20, pending.length * 3))',
      questionIds: ['<当前 unitId 待回炉题号>'],
      source: 'relearn',
      due: '<任务出现当天 today>',
      href: '<slice.href 或空字符串>'
    },
    p201TodayPlanItem: {
      unitId: '<unitId>',
      taskId: '<unitId>-relearn',
      title: '回炉：重做 N 道客观错题（自动判分）',
      reasonCode: 'R2',
      minutes: '<max(5,min(20,N*3))>',
      source: 'dueQueue'
    },
    p201ReasonSemantics: "v0.3 定稿：R2 名称“证据缺口”，包含当前节客观证据未过关/待回炉重做；R2_RELEARN → reasonCode:'R2' + source:'dueQueue'；v0.4 继承。",
    p204RegistryState: 'P-204 relearn-path.mjs 为候选实现（回执层），尚未合入应用主线；P-209 正式 v2-split 合入 0 行'
  },
  audit: taskAudit,
  adapterTemplate: {
    note: 'P-209 不应直接写 P-204 状态或 P-201 item；先按 P-401 题关系把真题映射到 unitId，再把每次作答作为 quiz_attempt 交给 P-203/P-204 候选链路派生。',
    steps: [
      '1. 每道客观题提交 -> 按 responseA 的 canonical quiz_attempt 写 P-203 事件（含 refs.questionId/subject/secId/typeId/level/unitId/evidenceMode=auto 与 value.mode/self/correct/result）。',
      '2. P-204 deriveDueQueue 按 unitId + events + judgement 派生当前单元 R2_RELEARN 回炉任务；跨单元整卷错题按 unitId 分组，不能塞进单一整卷 taskId。',
      '3. P-204 relearnTask 输出规范 taskId=<unitId>-relearn、kind=relearn、reasonCode=R2_RELEARN、source=relearn、minutes、due、href。',
      '4. 需要进 P-201 todayPlan 时，由 P-204 toTodayPlanItems 投影为 reasonCode=R2、source=dueQueue、taskId 原样保留。',
      '5. 回炉作答仍写 quiz_attempt（mode=relearn）；P-204 judgement 变为已过关/PASS_OBJECTIVE 才表示通过，nextDue 由 ReviewEngine 读取，不由 P-209 回写。'
    ]
  },
  requiredFixes: [
    { code: 'B-01', owner: 'P-209', action: '把本地 reviewTask 与 P-204 输出分开：本地 dueDate/status/passedAt/nextDue 只留 UI；对契约侧只发 quiz_attempt 事件并读取 P-204 派生任务' },
    { code: 'B-02', owner: 'P-209', action: '给每道真题补 P-401 题关系映射（unitId/secId/typeId/level）；整卷回炉按 unitId 分组，不生成无 unitId 的整卷 taskId' },
    { code: 'B-03', owner: 'P-204', action: '保持 taskId=<unitId>-relearn、source=relearn、minutes、due、href 字段表；在交接单中显式声明外部不得写 status/nextDue' },
    { code: 'B-04', owner: 'P-204/P-201', action: "确认 P-201 投影固定 reasonCode='R2' + source='dueQueue'；整卷跨单元任务是否登记新 taskId 规范留待下一版接口，不先改枚举" },
    { code: 'B-05', owner: 'P-209', action: "若需保留来源痕迹（p209-v6-exam/examId），放本地层或待登记可选扩展；不得写进 source 枚举字段" },
    { code: 'B-06', owner: 'P-204/应用主线', action: 'P-204 relearn-path 仍是候选未合入；待 P-401/主线合入并通过真实次日验收后，P-209 才能切正式接口' }
  ]
};

const boundaries = [
  {
    topic: 'P-206',
    finding: 'P-206 exam-structured 是 825 条知识卡与 40293 文本块的结构化考法资产；P-209 首棒真实真题库是 content/quiz 的 163 道 2026 湖北 A 级真题，P-209 自述正式 v2-split 合入 0 行、正式接入真题 0 题/0 科，且不拿 825 条知识卡当六科应试覆盖。',
    conclusion: 'P-206→P-209 的既有路由只供知识卡考法/节点索引，不充当真题覆盖或真题作答证据；两条账分开记。P-209 暂不消费 P-206，无需强行建接。'
  },
  {
    topic: 'P-208',
    finding: 'P-208 stage-pack v0.1 scope 仅 SX/WL，slice 为 SX-4-4、nextUnit SX-4-5；P-209 是整卷应试闭环，不是阶段包切片，也未声明消费 P-208。',
    conclusion: 'P-208 阶段包不能直接给整卷回炉提供切片边界；若 P-209 要做章节归因，须经 P-401 题关系把真题映射到 unitId，再按需读 P-208 slice。'
  },
  {
    topic: 'P-201',
    finding: 'P-201 todayPlan 只收 unitId/taskId/title/reasonCode(R1—R5)/minutes/source 枚举（dueQueue/slice/stage/self/phasePack）的条目；P-209 本地整卷 reviewTask 没有 unitId 且 source=p209-v6-exam、reasonCode=R2_RELEARN，不在 todayPlan 枚举内。',
    conclusion: 'P-209 不得直接往 todayPlan 写任务；必须经 P-204 relearnTask→toTodayPlanItems 映射为 reasonCode=R2、source=dueQueue。P-201 五科补丁采用仍 PENDING 0/2。'
  },
  {
    topic: 'P-205',
    finding: 'P-205 v1.1 是知识节→工具/实验/资源的接口映射（全量 64 条），不存真题，也不提供作答证据；P-209 首棒未声明消费 P-205。',
    conclusion: 'P-205 与 P-209 当前无直接数据流；如果后续要让应试错题跳到对应知识节的实验/工具，再以题关系映射为桥，不提前合表。'
  },
  {
    topic: 'P-210',
    finding: 'P-210 六科首学放行板当前 accepted 0/6、全 NOT_READY；P-209 应试闭环是独立专项，其 33 项隔离运行态断言与 163 题真题库不改变六科首学放行状态。',
    conclusion: 'P-209 隔离样板通过不作为 P-210 首学放行证据；P-210 落卡仍按原调度推进。'
  }
];

const ownerActions = [
  {
    owner: 'P-209（独立应试专项，仅建议，不归本窗写）',
    actions: [
      "按 A-01—A-04 修正隔离草约事件：证据模式移入 refs.evidenceMode:'auto'，at→ts，补齐信封六键、refs 派生字段与 value.mode/value.result。",
      '按 B-01/B-02/B-05 将 reviewTask 保留在本地 UI 层，补真题→unitId/secId/typeId/level 映射，按单元适配 P-204，不直接写 P-204/P-201。',
      '在 A-05/A-06 登记与 B-06 合入完成前，不接 P-203 正式存储、不覆盖正式 v2-split。'
    ]
  },
  {
    owner: 'P-203 / P-401 / 应用主线',
    actions: [
      'A-05：在 learning-evidence.json 下一版登记建议可选字段并统一 G6 读侧门槛。',
      'A-06：对 refs.examId、value.score/maxScore 给出登记或拒绝；给 GK2026 真题建正式题号与题关系映射。',
      'A-07：完成 E04/E05 与契约同步前，接口仍按建议稿对待。'
    ]
  },
  {
    owner: 'P-204',
    actions: [
      'B-03/B-04：交接单明确 relearnTask 字段表与不得外部写 status/nextDue；确认 P-201 投影 R2/dueQueue 不变。',
      'B-06：按主线计划合入 relearn-path 候选并补真实次日验收；在此之前 P-209 只可在隔离样板模拟。'
    ]
  },
  {
    owner: 'P-200',
    actions: [
      '只登记本应答单到 P-200 回执与状态；不改 P-209/P-203/P-204/P-201 正式文件、content、应用、契约。',
      '待任一 owner 回传修正/adapter 样例或合入后，复核本单并更新矩阵 R12 对应证据；不将端到端 Ready 从 0 改为 1，除非有正式落盘与验收。'
    ]
  }
];

const summary = {
  responsesTotal: 2,
  alignedTotal: responseA.aligned.length + responseB.aligned.length,
  requiredFixesTotal: responseA.requiredFixes.length + responseB.requiredFixes.length,
  p209EventContractRequired: eventSpec.filter((f) => f.level === 'contract').length,
  p209EventDraftPresent: eventAudit.presentCanonical.length,
  p209EventMissing: eventAudit.missingContract.length,
  p209EventGateMissing: eventAudit.missingGate.length,
  p209TaskP204FieldsRequired: p204Fields.length,
  p209TaskDraftPresent: taskAudit.presentCanonical.length,
  p209TaskMissing: taskAudit.missingP204.length,
  p209EventDraftReady: false,
  p209TaskDraftReady: false,
  formalEndToEndReady: 0,
  matrixRoute: 'R12',
  matrixRouteStage: matrixR12.stage,
  matrixRouteEndToEndReady: matrixR12.endToEndReady,
  p209FormalV2SplitRealQuestions: 0,
  p209IsolatedSampleClaimsPass: true,
  boundaryTopics: boundaries.length
};

const result = {
  schema: 'shouzhong/p200/p209-interface-response/v0.1',
  generatedAt: stamp(),
  title: '2026-12-30 P-200→P-209 接口需求应答单（首棒草约对齐：P-203 证据事件 + P-204 回炉任务）',
  ownershipNotice: 'P-209 自 2026-12-30 19:40 起为独立按需应试专项，由应试专项窗口负责；P-200 只读其 20:09—20:11 首棒回执与隔离样板 README，做接口应答、字段对齐与缺口清单，不写 P-209 状态/回执/正式 v2-split，不做 P-209 验收。',
  boundary: '本单只读 P-203/P-204/P-201/P-209 与学习证据契约；只在 P-200 回执目录写产物，不改 content/应用/法/契约/项目总表.json；不把 P-209 隔离样板自跑 33 项断言当作正式接口验收。',
  sourcePins,
  p209Ask: {
    receivedFrom: 'P-209 首棒回执（2026-12-30 20:09—20:11，独立提交 651b0894/dfe0749a/6a7f32ec）',
    askSummary: 'P-209 在隔离数学样板 v6 README 第四节给 P-203/P-204 写了接口草约：客观题提交写 quiz_attempt（evidenceMode=auto、value.self=false），客观错题生成 R2_RELEARN 回炉任务；并希望后续接正式接口。',
    eventDraftQuote: p209EventQuote,
    reviewTaskDraftQuote: p209TaskQuote,
    reviewTaskStateQuote: p209TaskStateQuote,
    p209Status: '首棒声明正式 v2-split 合入 0 行、正式接入真题 0 题/0 科、未合入 P-204 正式接口；当前只在隔离副本 localStorage 自跑'
  },
  responses: [responseA, responseB],
  boundaries,
  ownerActions,
  summary
};

const md = [];
const hr = '---';
md.push('# 2026-12-30 P-200→P-209 接口需求应答单');
md.push('');
md.push('> **所有权与边界**：' + result.ownershipNotice);
md.push('>');
md.push('> ' + result.boundary);
md.push('');
md.push('## 0. 结论先行');
md.push('');
md.push(`- P-209 首棒给 P-203/P-204 的两条接口草约**方向对齐但尚不能直接接线**：P-203 事件草约缺 **${summary.p209EventMissing}/${summary.p209EventContractRequired}** 个契约必填字段 + 1 个 G6 门槛字段位置不对；P-204 回炉任务草约缺 **${summary.p209TaskMissing}/${summary.p209TaskP204FieldsRequired}** 个候选字段且 taskId/source/投影口径不一致。`);
md.push(`- **P-203 线**：kind 选 \`quiz_attempt\`、\`value.self=false\`、自评隔离方向正确；但 \`evidenceMode\` 必须在 \`refs.evidenceMode\`，\`at\` 必须改为信封 \`ts\`，并补齐 \`id/sessionId/refs.subject/refs.secId/refs.typeId/refs.level/value.mode/value.result\`。\`refs.examId\`、\`value.score/maxScore\` 未登记，不能当正式派生依赖。`);
md.push('- **P-204 线**：P-209 的 `reviewTask` 是本地整卷 UI 模型（id/dueDate/status/passedAt/nextDue），不是 P-204 的 `relearnTask`（`<unitId>-relearn`、`kind=relearn`、`source=relearn`、minutes/due/href）也不是 P-201 item。应改为写 `quiz_attempt` 事件由 P-204 派生，经 `toTodayPlanItems` 投影为 `reasonCode=R2` + `source=dueQueue`。');
md.push('- **正式端到端仍 0/2**：P-203 E04/E05 未实施、建议字段未登记；P-204 relearn-path 未合入主线；P-209 只保留隔离样板。本单只做 P-200 侧应答，不改任何上游文件。');
md.push('');
md.push(hr);
md.push('');
md.push('## A. P-209 → P-203：客观题 `quiz_attempt` 事件');
md.push('');
md.push('**P-209 草约原文**（' + '`' + sources[0].path + '`）：');
md.push('');
md.push('> ' + p209EventQuote);
md.push('');
md.push('**对齐项**：');
for (const a of responseA.aligned) md.push(`- ${a}`);
md.push('');
md.push('**必须修正（草约 → 契约）**：');
md.push('');
md.push('| 项 | 草约现状 | 契约/门槛要求 | 结论 |');
md.push('| --- | --- | --- | --- |');
md.push('| `evidenceMode` | 顶层 `evidenceMode:\'auto\'` | `refs.evidenceMode===\'auto\'` + `value.self===false`（G6） | 移入 `refs` |');
md.push('| 时间 | 顶层 `at` | 信封 `ts`（ISO 8601 带时区） | 改名并补带时区 |');
md.push('| 信封 | 仅 `kind/refs/value` | 六键 `id/ts/kind/refs/value/sessionId` | 补齐 |');
md.push('| refs 派生字段 | 仅 `questionId/examId` | 必填 `questionId/subject`；节/题型派生需 `secId/typeId`（示例含 `level`） | 补齐，真题需 P-401 映射 |');
md.push('| value 判定 | `self:false, correct:boolean, score, maxScore` | 必填 `mode/self/correct/result`，`correct===true ⇔ result===\'correct\'` | 补 `mode/result` |');
md.push('| 未登记扩展 | `refs.examId`、`value.score/maxScore` | 不在 v1.1.1 必填表/P-203 建议字段表 | 待 P-401/主线登记或降级为本地字段 |');
md.push('| 事件类口径 | 称“objective_attempt 兼容 quiz_attempt” | `objective_attempt` 是派生证据类，不是事件 kind；写入只能 `kind:\'quiz_attempt\'` | 改口径 |');
md.push('');
md.push(`**自动字段审计**：契约必填 ${summary.p209EventContractRequired} 项，草约命中 ${summary.p209EventDraftPresent} 项，缺 ${summary.p209EventMissing} 项；G6 门槛缺 ${summary.p209EventGateMissing} 项；另有 ${eventAudit.misplaced.length} 个错位、${eventAudit.unregisteredExtras.length} 个未登记扩展、${eventAudit.semanticMismatch.length} 个语义口径问题。`);
md.push('');
md.push('**建议适配后的 canonical 事件模板**（`<...>` 由 P-401 题关系映射/答题会话补给，不伪造值）：');
md.push('');
md.push('```json');
md.push(JSON.stringify(responseA.adapterTemplate.event, null, 2));
md.push('```');
md.push('');
md.push('**待登记字段**：`' + responseA.canonicalSpec.pendingRegistration.join('`、`') + '`（P-203 示例明确标记为建议可选，待 P-401/主线在 `learning-evidence.json` 下一版登记）。');
md.push('');
md.push('**必须动作**：');
for (const f of responseA.requiredFixes) md.push(`- **${f.code}**（${f.owner}）${f.action}`);
md.push('');
md.push(hr);
md.push('');
md.push('## B. P-209 → P-204 → P-201：`R2_RELEARN` 回炉任务');
md.push('');
md.push('**P-209 草约原文**：');
md.push('');
md.push('> ' + p209TaskQuote);
md.push('> 本地状态样例：`' + p209TaskStateQuote + '`');
md.push('');
md.push('**对齐项**：');
for (const a of responseB.aligned) md.push(`- ${a}`);
md.push('');
md.push('**契约链对照**：');
md.push('');
md.push('| 层 | 规范形状/字段 | 说明 |');
md.push('| --- | --- | --- |');
md.push('| P-204 `relearnTask`（候选实现 `relearn-path.mjs`） | `taskId:<unitId>-relearn`、`unitId`、`kind:\'relearn\'`、`reasonCode:\'R2_RELEARN\'`、`reasonLabel:\'错题回炉\'`、`title`、`shortTitle`、`minutes:max(5,min(20,N×3))`、`questionIds`、`source:\'relearn\'`、`due:today`、`href` | 以单元为粒度；不接收外部 `status` 写入 |');
md.push('| P-201 todayPlan item（`toTodayPlanItems` 投影） | `unitId`、`taskId`、`title`、`reasonCode:\'R2\'`、`minutes`、`source:\'dueQueue\'` | v0.3 定稿 R2=证据缺口；v0.4 继承；`taskId` 原样保留 |');
md.push('| P-209 本地 `reviewTask` | `id/taskId`、`dueDate`、`questionIds`、`reasonCode:\'R2_RELEARN\'`、`source:\'p209-v6-exam\'`、`status`、`passedAt`、`nextDue` | 整卷 UI 模型，不在 P-204/P-201 契约内 |');
md.push('');
md.push(`**自动字段审计**：P-204 字段 ${summary.p209TaskP204FieldsRequired} 项，草约命中 ${summary.p209TaskDraftPresent} 项，缺 ${summary.p209TaskMissing} 项；不一致 ${taskAudit.mismatches.length} 项；本地未登记字段 ${taskAudit.unregisteredLocalFields.length} 项。`);
md.push('');
md.push('**主要不一致**：');
for (const m of taskAudit.mismatches) md.push(`- \`${m.field}\`：P-209=${m.p209} → P-204=${m.canonicalP204}；P-201=${m.canonicalP201}。${m.detail}`);
md.push('');
md.push('**正确接线步骤**：');
for (const s of responseB.adapterTemplate.steps) md.push(`- ${s}`);
md.push('');
md.push('**必须动作**：');
for (const f of responseB.requiredFixes) md.push(`- **${f.code}**（${f.owner}）${f.action}`);
md.push('');
md.push(hr);
md.push('');
md.push('## C. 与其它专题的数据/信息能力边界');
md.push('');
md.push('| 专题 | 事实依据 | 结论 |');
md.push('| --- | --- | --- |');
for (const b of boundaries) md.push(`| ${b.topic} | ${b.finding} | ${b.conclusion} |`);
md.push('');
md.push(hr);
md.push('');
md.push('## D. 分工动作清单');
md.push('');
for (const g of ownerActions) {
  md.push(`### ${g.owner}`);
  for (const a of g.actions) md.push(`- ${a}`);
  md.push('');
}
md.push(hr);
md.push('');
md.push('## E. 源文件指纹（只读 pin）');
md.push('');
md.push('| ID | 路径 | 字节 | SHA-256 |');
md.push('| --- | --- | ---: | --- |');
for (const p of sourcePins) md.push(`| ${p.id} | \`${p.path}\` | ${p.bytes} | \`${p.sha256}\` |`);
md.push('');
md.push(`> 生成时间：${result.generatedAt}；schema：\`${result.schema}\`。若任一源文件哈希变化，checker 会要求重新核对，不静默沿用。`);
md.push('');
md.push('**汇总**：应答 2 条；对齐项 ' + summary.alignedTotal + ' 条；必做修正 ' + summary.requiredFixesTotal + ' 条；P-209 事件草约 ready=' + summary.p209EventDraftReady + '；P-209 回炉任务草约 ready=' + summary.p209TaskDraftReady + '；正式端到端 Ready=' + summary.formalEndToEndReady + '/2；矩阵路由 ' + summary.matrixRoute + ' 仍为 `' + summary.matrixRouteStage + '` / endToEndReady=' + summary.matrixRouteEndToEndReady + '。');

fs.writeFileSync(path.join(here, path.basename(outJson)), JSON.stringify(result, null, 2) + '\n');
fs.writeFileSync(path.join(here, path.basename(outMd)), md.join('\n') + '\n');
console.log(`WROTE p209 interface response responses=${summary.responsesTotal} eventMissing=${summary.p209EventMissing}/${summary.p209EventContractRequired} taskMissing=${summary.p209TaskMissing}/${summary.p209TaskP204FieldsRequired} fixes=${summary.requiredFixesTotal} e2eReady=${summary.formalEndToEndReady}/2`);
console.log(`JSON ${outJson}`);
console.log(`MD ${outMd}`);
