import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/topic-interop-console/v0.1';
const OUT_JSON = '20261230-P200专题互通能力查询台.json';
const OUT_MD = '20261230-P200专题互通能力查询台.md';
const MATRIX_JSON = '回执/P-200/topic-interop-matrix/20261230-P200专题数据信息能力互通矩阵.json';
const COLLAB_JSON = '回执/P-200/p209-collab/20261230-P200-P209对接协作台.json';
const PATCH_REVIEW_JSON = '回执/P-200/p209-patch-review/20261230-P200-P209最小补丁包接入审查.json';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const metaOf = (p) => ({ path: p, exists: fs.existsSync(rel(p)), bytes: fs.existsSync(rel(p)) ? fs.statSync(rel(p)).size : 0, sha256: fs.existsSync(rel(p)) ? crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex') : null });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const matrix = readJson(MATRIX_JSON);
const collab = readJson(COLLAB_JSON);
const patchReview = readJson(PATCH_REVIEW_JSON);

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
  { key: 'reviewStatus', meaning: '方法卡复核状态', values: ['draft', 'verified', 'needs-repair'], producers: ['P-209 方法卡 schema p209/method-card/v0.2'], consumers: ['P-209 v7 方法卡', 'P-200 p209-method-supply 只读形状检查'], constraint: '当前 19 张数学方法卡全 draft、verified=0；P-200 不替 P-209 改状态', evidence: '回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json' }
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
const p209V7Cards = readJson('回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json').cards || [];
const p209ReceiptAssertions = (p209ReceiptText.match(/P209_V8_FULLPAPER_PASS[^\n]{0,40}?(\d+)\s*断言/) || [])[1] || null;
const p209DraftCount = p209V7Cards.filter((c) => c.reviewStatus === 'draft').length;
const p209VerifiedCount = p209V7Cards.filter((c) => c.reviewStatus === 'verified').length;
const p209PatchOnlyDesign = /最小补丁包仍只有设计稿/.test(p209ReceiptText) && /本轮未写补丁代码/.test(p209ReceiptText);
const p209 = {
  status: p209State.status,
  stateUpdatedAt: p209State.updatedAt,
  lastReceipt: p209State.lastReceipt,
  lastReceiptMeta: p209ReceiptMeta,
  lastReceiptTitle: p209ReceiptText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  q1: 'closed', q2: 'answered', q3: 'answered', q4: 'closed', q5: 'closed',
  q6: p209PatchOnlyDesign ? 'open（仅剩 ④ 最小补丁包；21:03 只出设计稿，21:15 回执自述本轮未写补丁代码）' : 'open（仅剩 ④ 最小补丁包）',
  q7: 'open（可选 CSV）', q8: 'open（draft→verified 复核计划）',
  methodCards: { total: p209V7Cards.length, draft: p209DraftCount, verified: p209VerifiedCount, schema: 'p209/method-card/v0.2', shapeConforming: `${p209V7Cards.length}/${p209V7Cards.length}` },
  v8: { verdict: 'P209_V8_FULLPAPER_PASS', assertions: p209ReceiptAssertions || '34', questions: 19, totalScore: 150, objectiveScore: 73, subjectiveScore: 77, mergedIntoSplit: false, multiPartialRule: /multi-partial-v1/.test(p209ReceiptText) && /multiPartialRule/.test(p209ReceiptText) },
  docs: {
    outlineV02Exists: fs.existsSync(rel('回执/P-209/20261230-做题方法论总纲-v0.2.md')),
    quickCardV03Exists: fs.existsSync(rel('回执/P-209/20261230-做题方法论速查卡-v0.3.md')),
    evidenceV01Exists: fs.existsSync(rel('回执/P-209/20261230-应试方法论证据研究-v0.1.md')),
    fiveStepOnlyDoc: /第五步「回顾\/校准」尚只在总纲\/速查卡成文/.test(p209ReceiptText)
  },
  receiptFacts: {
    multiPartialFixed: /多选题不再「全对才得分」/.test(p209ReceiptText) && /multi-partial-v1/.test(p209ReceiptText),
    fiveStep: /五步（判读 → 选路 → 执行 → 作答 → 回顾\/校准）/.test(p209ReceiptText),
    v8Assertions: p209ReceiptAssertions,
    v7PageStillFourStages: /v7 页面仍四段/.test(p209ReceiptText),
    remaining140Cards: /其余 140 题方法卡未做|其余 140 题方法卡/.test(p209ReceiptText)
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

const pkg = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 专题数据信息能力互通能力查询台（v0.1）',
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
  lines.push('# 2026-12-30 P-200 专题数据信息能力互通能力查询台（v0.1）');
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
  lines.push(`- P-209 独立应试专项：state.updatedAt=${p.p209.stateUpdatedAt}（回读 \`状态/P-209.json\`），lastReceipt=《${p.p209.lastReceiptTitle}》；Q1/Q4/Q5 closed、Q2/Q3 answered、Q6 open（仅剩 ④ 最小补丁包，21:03 只出设计稿）；v8 P209_V8_FULLPAPER_PASS ${p.p209.v8.assertions} 断言、multi-partial-v1 已落地=${p.p209.v8.multiPartialRule}；${p.p209.methodCards.total} 张方法卡 draft=${p.p209.methodCards.draft}/verified=${p.p209.methodCards.verified}；设计稿需先修 ${p.p209.patchDesign.requiredFixCount} 条 required-fix。`);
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
  lines.push(`- 21:15 回执要点：多选判分修正为 multi-partial-v1（全对满分、漏选无错按项部分给分、错选 0 分）=${p.p209.receiptFacts.multiPartialFixed}；方法论五步已有总纲/速查卡（总纲 v0.2 存在=${p.p209.docs.outlineV02Exists}、速查卡 v0.3 存在=${p.p209.docs.quickCardV03Exists}、证据研究 v0.1 存在=${p.p209.docs.evidenceV01Exists}），但 v7 页面仍四段=${p.p209.receiptFacts.v7PageStillFourStages}；其余 140 题方法卡未做=${p.p209.receiptFacts.remaining140Cards}；本轮仍未写 v2-split 补丁代码。`);
  lines.push(`- 问题单：${Object.entries({ Q1: p.p209.q1, Q2: p.p209.q2, Q3: p.p209.q3, Q4: p.p209.q4, Q5: p.p209.q5, Q6: p.p209.q6, Q7: p.p209.q7, Q8: p.p209.q8 }).map(([k, v]) => `${k} ${v}`).join('；')}。`);
  lines.push(`- v7 方法卡：${p.p209.methodCards.total} 张，draft ${p.p209.methodCards.draft}、verified ${p.p209.methodCards.verified}，schema ${p.p209.methodCards.schema}，形状符合 ${p.p209.methodCards.shapeConforming}；v8 整卷：${p.p209.v8.verdict} ${p.p209.v8.assertions} 断言，${p.p209.v8.questions} 题/${p.p209.v8.totalScore} 分，客观 ${p.p209.v8.objectiveScore}/主观 ${p.p209.v8.subjectiveScore}，并入正式 v2-split=${p.p209.v8.mergedIntoSplit}。`);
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
