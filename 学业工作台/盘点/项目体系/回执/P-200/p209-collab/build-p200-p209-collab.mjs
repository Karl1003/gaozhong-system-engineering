import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../../..');
const workbench = path.resolve(projectRoot, '../..');
const repo = path.resolve(workbench, '..');
const abs = (p) => (p.startsWith('content/') ? path.join(workbench, p) : p.startsWith('学业工作台/') ? path.join(repo, p) : path.join(projectRoot, p));
const readText = (p) => fs.readFileSync(abs(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(abs(p))).digest('hex');
const meta = (p) => ({ path: p, bytes: fs.statSync(abs(p)).size, sha256: sha256(p) });
const mtimeCst = (p) => new Date(fs.statSync(abs(p)).mtimeMs + 8 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);

export const SCHEMA = 'shouzhong/p200/p209-collab/v0.3';
const DATE = '2026-12-30';
const JSON_NAME = '20261230-P200-P209对接协作台.json';
const MD_NAME = '20261230-P200-P209对接协作台.md';

const P200_METHOD_PATH = '回执/P-200/p209-method-interop/20261230-P200-P209做题方法论接口包.json';
const P200_SUPPLY_PATH = '回执/P-200/p209-method-supply/20261230-P200-P209方法卡素材供给包.json';
const P209_CONV_REPORT_PATH = '回执/P-209/题库转化/conversion-report.json';
const P209_METHOD_LIB_PATH = '回执/P-209/题库转化/method-tool-library.json';
const P209_QUESTIONS_PATH = '回执/P-209/题库转化/converted-questions.json';
const P209_V7_CARDS_PATH = '回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
const P209_V7_REPORT_PATH = '回执/P-209/隔离试跑/v7-做题方法论/build-report.json';
const P209_V7_EVIDENCE_PATH = '回执/P-209/隔离试跑/v7-做题方法论/evidence/runtime-evidence.json';
const P209_V6_ADAPTER_CHECK_PATH = '回执/P-209/隔离试跑/v6-真实闭环/p200-adapter-check.mjs';
const P209_Q1Q4_REPLY_PATH = '回执/P-209/20261230-P209-P200对接回传-Q1-Q4与适配器自检.md';
const P209_ADAPTER_EVIDENCE_PATH = '回执/P-209/隔离试跑/v6-真实闭环/evidence/p200-adapter-check.json';
const P209_METHOD_MASTER_PATH = '回执/P-209/20261230-做题方法论总纲-v0.1.md';
const P209_CONV_LEDGER_PATH = '回执/P-209/20261230-已有试卷题目转化总账.md';
const P209_RECEIPT_PATH = '回执/P-209/20261230-应试专项冲刺-已有题目转化与方法论样板.md';
const P209_PATCH_DESIGN_PATH = '回执/P-209/20261230-v2split最小补丁包-设计稿-v0.1.md';
const V2SPLIT_PREFIX = '回执/P-209/prototype/v2-split/';

const p200Method = readJson(P200_METHOD_PATH);
const p206 = p200Method.p206MethodIndex;
const p200Supply = readJson(P200_SUPPLY_PATH);
const state209 = readJson('状态/P-209.json');
const dispatchText = readText('调度/P-209.md');
const convReport = readJson(P209_CONV_REPORT_PATH);
const methodLib = readJson(P209_METHOD_LIB_PATH);
const converted = readJson(P209_QUESTIONS_PATH);
const convItems = Array.isArray(converted) ? converted : converted.items || [];
const examItems = convItems.filter((x) => x.library === 'exam-paper');
const methodMasterText = readText(P209_METHOD_MASTER_PATH);
const convLedgerText = readText(P209_CONV_LEDGER_PATH);
const oldReceiptText = readText(P209_RECEIPT_PATH);
const v7Evidence = readJson(P209_V7_EVIDENCE_PATH);
const stateDeclaredReceiptExists = fs.existsSync(abs(state209.lastReceipt));
const stateDeclaredReceiptText = stateDeclaredReceiptExists ? readText(state209.lastReceipt) : '';
const stateDeclaredCst = stateDeclaredReceiptExists ? mtimeCst(state209.lastReceipt) : null;
const v6AdapterCheckExists = fs.existsSync(abs(P209_V6_ADAPTER_CHECK_PATH));
const v6AdapterCheckText = v6AdapterCheckExists ? readText(P209_V6_ADAPTER_CHECK_PATH) : '';
const q1q4ReplyExists = fs.existsSync(abs(P209_Q1Q4_REPLY_PATH));
const q1q4ReplyText = q1q4ReplyExists ? readText(P209_Q1Q4_REPLY_PATH) : '';
const adapterEvidenceExists = fs.existsSync(abs(P209_ADAPTER_EVIDENCE_PATH));
const adapterEvidence = adapterEvidenceExists ? readJson(P209_ADAPTER_EVIDENCE_PATH) : null;
const patchDesignExists = fs.existsSync(abs(P209_PATCH_DESIGN_PATH));
const patchDesignText = patchDesignExists ? readText(P209_PATCH_DESIGN_PATH) : '';
const v2splitBattle = fs.existsSync(abs(V2SPLIT_PREFIX + '源码/模板/作战台.mjs')) ? readText(V2SPLIT_PREFIX + '源码/模板/作战台.mjs') : '';
const patchDesign = patchDesignExists ? {
  ...meta(P209_PATCH_DESIGN_PATH),
  title: patchDesignText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  designOnly: /状态：\*\*设计稿/.test(patchDesignText) && /未合入、未改/.test(patchDesignText),
  modules: [
    { id: 'M1', name: '应试数据', file: '源码/应试/数据.mjs', purpose: '构建期读取 v8 19题整卷/可选 v7 方法卡，校验 sha/题数/分值', exportApi: 'loadExamPack' },
    { id: 'M2', name: '应试判分', file: '源码/应试/判分.mjs', purpose: '纯函数判分/归一化/主观自评/诊断', exportApi: 'gradeOne/gradeAll/computeDiagnosis/fillNorm/sortLetters' },
    { id: 'M3', name: '应试存储', file: '源码/应试/存储.mjs', purpose: 'localStorage p209-exam-state-v1 attempt/errorTypes/reviewTask', exportApi: 'loadState/saveState/makeReviewTask/submitReview' },
    { id: 'M4', name: '应试界面', file: '源码/应试/界面.mjs', purpose: '服务端卡片 HTML + 浏览器作答层挂载/事件绑定', exportApi: 'renderExamCard/renderExamClient' }
  ].map((x) => ({ ...x, existsInV2Split: fs.existsSync(abs(V2SPLIT_PREFIX + x.file)), mentionedInDesign: patchDesignText.includes(x.file) })),
  insertionFiles: ['源码/数据/读取.mjs', '源码/编排.mjs', '源码/模板/作战台.mjs', '源码/浏览器/组合.mjs'].map((x) => ({ file: x, existsInV2Split: fs.existsSync(abs(V2SPLIT_PREFIX + x)) })),
  anchors: {
    overviewGridInSource: /class="p2-ov-grid"/.test(v2splitBattle),
    overviewZoneIdInSource: /id="p2-zone-overview"/.test(v2splitBattle),
    todayZoneInSource: /id="p2-zone-today"/.test(v2splitBattle),
    selfcheckInSource: /id="p2-selfcheck"/.test(v2splitBattle),
    designNamesOverviewSelector: /#p2-zone-overview \.p2-ov-grid/.test(patchDesignText),
    designSaysFiveTabs: /五区 tab/.test(patchDesignText) && /不新增 tab/.test(patchDesignText)
  },
  v8SourceReferenced: /v8-数学19题整卷\/questions\.json/.test(patchDesignText),
  mentionsQuizAttemptDraft: /quiz_attempt/.test(patchDesignText),
  mentionsP209SourceEnumForbidden: /p209-v8-exam/.test(patchDesignText) && /不写进|不把/.test(patchDesignText),
  acceptanceChecklistItems: (patchDesignText.match(/^- \[ \]/gm) || []).length,
  nextHopIsolationDir: /补丁包-v2split/.test(patchDesignText),
  statesNotMerged: /未合入/.test(patchDesignText) && /未改 `prototype\/v2-split\/`/.test(patchDesignText)
} : null;
const q6DesignOnly = Boolean(patchDesign && patchDesign.designOnly && patchDesign.modules.every((m) => !m.existsInV2Split));

const exactMatches = [];
const substringCandidates = [];
for (const m of methodLib.methods || []) {
  const recs = p206.filter((r) => r.subject === m.subject);
  const exact = recs.filter((r) => r.name === m.methodName);
  if (exact.length > 0) {
    exactMatches.push({
      subject: m.subject,
      subjectCode: m.subjectCode,
      methodName: m.methodName,
      count: m.count,
      p206Cards: exact.map((r) => ({ cardId: r.cardId, methodId: r.methodId, name: r.name }))
    });
  } else {
    const cands = recs.filter((r) => r.name.length >= 2 && (m.methodName.includes(r.name) || r.name.includes(m.methodName)));
    if (cands.length > 0) {
      substringCandidates.push({
        subject: m.subject,
        subjectCode: m.subjectCode,
        methodName: m.methodName,
        count: m.count,
        p206Cards: cands.slice(0, 3).map((r) => ({ cardId: r.cardId, methodId: r.methodId, name: r.name })),
        accepted: false
      });
    }
  }
}

const examStatuses = {};
for (const x of examItems) {
  const k = x.methodologyStatus || '未标';
  examStatuses[k] = (examStatuses[k] || 0) + 1;
}
const examMethodNonNull = examItems.filter((x) => x.methodName !== null && x.methodName !== undefined && x.methodName !== '').length;

const v7Cards = readJson(P209_V7_CARDS_PATH);
const v7Report = readJson(P209_V7_REPORT_PATH);
const v7CardList = Array.isArray(v7Cards.cards) ? v7Cards.cards : [];
const v7Methodology = {
  snapshotNote: '快照；P-209 正在推进，实时文件可能已变，不作硬 pin',
  sourceFiles: [meta(P209_V7_CARDS_PATH), meta(P209_V7_REPORT_PATH), meta(P209_V7_EVIDENCE_PATH)],
  schema: v7Cards.schema,
  title: v7Cards.title,
  cardCount: v7CardList.length,
  questionIds: v7CardList.map((c) => c.questionId),
  totalToolChoices: v7CardList.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0),
  cardFields: v7CardList[0] ? Object.keys(v7CardList[0]) : [],
  buildChecks: v7Report && v7Report.checks ? v7Report.checks : null,
  buildReportSummary: v7Report ? {
    ok: v7Report.ok,
    questions: v7Report.questions,
    cards: v7Report.cards,
    toolChoices: v7Report.toolChoices,
    allChecksTrue: Object.values(v7Report.checks || {}).every(Boolean)
  } : null,
  runtimeEvidence: {
    verdict: v7Evidence.verdict || null,
    totalAssertions: v7Evidence.totalAssertions,
    passed: v7Evidence.passed,
    failed: v7Evidence.failed,
    finishedAt: v7Evidence.finishedAt,
    allPass: v7Evidence.failed === 0 && v7Evidence.totalAssertions === v7Evidence.passed
  },
  p200ShapeCheck: {
    note: 'P-200 按总纲 v0.1 §5 + v7 schema v0.2 字段做的只读形状检查；不是 P-209 验收，不改 P-209 文件',
    schema: p200Supply.v7ShapeCheck.schema,
    fields: p200Supply.v7ShapeCheck.fields,
    reviewStatusCounts: p200Supply.v7ShapeCheck.reviewStatusCounts,
    sourceRefsTotal: p200Supply.v7ShapeCheck.sourceRefsTotal,
    totalCards: p200Supply.v7ShapeCheck.totalCards,
    fullyConformingCards: p200Supply.v7ShapeCheck.fullyConformingCards,
    cardsWithWarnings: p200Supply.v7ShapeCheck.cardsWithWarnings,
    cardsWithHardErrors: p200Supply.v7ShapeCheck.cardsWithHardErrors,
    warningSummary: p200Supply.v7ShapeCheck.warningSummary
  },
  fieldMapping: [
    {
      v7Field: 'firstLook[]（先看什么判据/条件/出口）',
      p200Available: 'P-206 angles（考察角度）+ pitfalls（易错）；exam-chain preconditions + X-INTENT.traps；本包四关对照表给出候选素材边界',
      gap: 'P-206 为知识卡级、全待核；v7 逐题的“出口/选项特征”是 P-209 自有，不可由 P-206 直接生成'
    },
    {
      v7Field: 'tool{name,family} + toolChoices[]（选什么工具/干扰项反馈）',
      p200Available: 'P-206 steps/template；exam-chain skillType/ K-PATH.skills[]；P-209 方法工具库 283 方法名；P-200 六科卡名候选种子 819 条（待核）',
      gap: 'P-206 无“四个工具择一 + 每个干扰项反馈”；P-209 283 方法名与 P-206 仅 2 同名/18 子串候选；需 P-209 逐题写'
    },
    {
      v7Field: 'thinking[]（怎么想）',
      p200Available: 'P-206 steps[]/template；exam-chain steps[] + goal',
      gap: 'P-206 是知识卡通用步骤，不能直接当某道真题的个性化推理链；9 题探针 0 确认映射'
    },
    {
      v7Field: 'answer{form,check}（怎么答/怎么验）',
      p200Available: 'P-209 自身 answer/solution；P-206 motherQuestions/examples 仅作参考；本包按 kind 对齐作答形态候选',
      gap: 'P-206 无逐题作答形式/检验式；主观题评分细则仍缺'
    },
    {
      v7Field: 'pitfalls[]（易错）',
      p200Available: 'P-206 pitfalls；exam-chain failureModes/traps',
      gap: '仅可作为候选提示；须逐题核对，不能照搬知识卡易错'
    },
    {
      v7Field: 'questionId（题级挂载）',
      p200Available: 'P-206 cardId/boardId（知识卡级）；exam-chain X-INTENT.questionId 仅 1 个示例；本包 168 题 knowledge 子串候选 42 题/69 链接/0 确认',
      gap: `P-206→真题题级映射 0 确认；P-401 题关系未给；v7 构建时快照 ${v7CardList.length} 张卡按 questionId 自建，方向正确，但不可外推为覆盖其余 ${examItems.length - v7CardList.length} 题`
    }
  ]
};

const dispatchRuling = {
  hasInterfaceRuling: /总装接口裁决插记（2026-12-30 20:28/.test(dispatchText),
  nextOrder: [
    '① 修构建确定性并复验（build 两次 index.html/questions.json 哈希一致）',
    '② 按 P-200 协议改隔离样板接口草约并用适配器自检通过',
    '③ 数学 19 题整卷接入隔离样板（补齐 Q15/16/18/19 主观自评细则）',
    '④ 出可合入 v2-split 的最小补丁包（4 独立模块 + 总览/今日 1 张「今日应试」卡），未获验收前不覆盖正式 v2-split'
  ]
};

const methodMaster = {
  source: meta(P209_METHOD_MASTER_PATH),
  title: methodMasterText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  version: 'v0.1',
  status: /v0\.1 试跑/.test(methodMasterText) ? '试跑' : '未标',
  schemaMentioned: /p209\/method-card\/v0\.2/.test(methodMasterText) ? 'p209/method-card/v0.2' : 'v0.1',
  adoptsReviewStatusAndSourceRefs: /reviewStatus/.test(methodMasterText) && /sourceRefs/.test(methodMasterText),
  gates: ['判据', '工具', '思考', '作答'],
  sections: methodMasterText.split(/\r?\n/).filter((l) => /^##\s+/.test(l)).map((l) => l.replace(/^##\s+/, '').trim()),
  methodCardFields: ['id', 'questionId', 'short', 'firstLook', 'tool', 'toolChoices', 'thinking', 'answer', 'pitfalls'],
  constraints: {
    firstLookMinItems: 3,
    toolChoicesCount: 4,
    toolChoicesCorrectCount: 1,
    thinkingMinSteps: 3,
    pitfallsMinItems: 2,
    answerParts: ['form', 'check']
  },
  coverage: {
    deepCards: 19,
    examQuestions: examItems.length,
    deepCardGap: examItems.length - 19,
    initialDeclaredDeepCards: 9,
    liveV7DeepCards: v7CardList.length,
    liveV7DeepCardGap: examItems.length - v7CardList.length,
    subjectsWithDeepCards: ['数学'],
    noGuideMethodSubjects: ['语文', '生物'],
    note: `总纲 v0.1 文本 20:55 更新为「已扩至 19/19 数学方法卡并升 schema v0.2」；其余 ${examItems.length - 19} 道真题只有题面/答案入账、没有深卡；六科扩展顺序为数学收尾→物理→化学/生物→语文/英语→找题前置。构建时 v7 数据快照 ${v7CardList.length} 张（全数学；${v7Cards.title}），以 v7Methodology 快照为准。`
  },
  schemaAdditionsRecommendedByP200: p200Supply.fieldCrosswalk.schemaAdditionsCandidate,
  p200SuggestedFieldsAdoptedByP209: true,
  p200SuggestedFieldsAdoptionNote: 'P-200 于 20:37 建议 reviewStatus/sourceRefs；P-209 20:55 回传 Q4 确认采纳并写入 schema p209/method-card/v0.2（19 张 draft；sourceRefs 38 条）。只记时间先后，不宣称因果，不替代 P-209 契约。'
};

const conversionLedger = {
  source: meta(P209_CONV_LEDGER_PATH),
  title: convLedgerText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  observedAt: '2026-12-30 20:36（Asia/Shanghai）',
  keyFacts: {
    unifiedQuestions: 2738,
    examPaper: 168,
    contentCanAutoGrade: 130,
    contentCanPractice: 1051,
    cLevelUsable: 0,
    cLevelProvisionalCandidates: 26,
    methodToolNames: 283,
    noGuideMethodSubjects: ['语文', '生物'],
    cLevelRepairNote: 'C 级 666 条需原 PDF 重 OCR/重切才可用；仓库当前没有 C 级原 PDF，B 级 34 卷结构化文件未找到。'
  }
};

const stateDeclaredReceipt = stateDeclaredReceiptExists ? {
  ...meta(state209.lastReceipt),
  mtimeObservedCst: stateDeclaredCst,
  title: stateDeclaredReceiptText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  v7Cards19: /19\/19|19 卡 \/ 76 个工具选项/.test(stateDeclaredReceiptText),
  v8FullPaperPass: /P209_V8_FULLPAPER_PASS/.test(stateDeclaredReceiptText) && /v8/.test(stateDeclaredReceiptText) && /34/.test(stateDeclaredReceiptText),
  v8Details: {
    questions: /19\/19 题整卷/.test(stateDeclaredReceiptText),
    fullScore150: /150 分/.test(stateDeclaredReceiptText),
    objective73: /73 分/.test(stateDeclaredReceiptText),
    subjective77: /77 分/.test(stateDeclaredReceiptText)
  },
  determinismFix: /构建不确定性/.test(stateDeclaredReceiptText) && /两次构建哈希一致/.test(stateDeclaredReceiptText),
  draftOnly: /19 张方法卡全部 `reviewStatus:'draft'`/.test(stateDeclaredReceiptText) && /verified/.test(stateDeclaredReceiptText),
  indicatesNoFormalMerge: /未并入正式 v2-split/.test(stateDeclaredReceiptText),
  minimalPatchPending: /未做可合入 v2-split 最小补丁包/.test(stateDeclaredReceiptText)
} : null;
const q5Closed = stateDeclaredReceiptExists;
const v8Delivered = Boolean(stateDeclaredReceipt && stateDeclaredReceipt.v8FullPaperPass);

const latestReceipt = {
  fallbackReadPath: P209_RECEIPT_PATH,
  oldReceipt: meta(P209_RECEIPT_PATH),
  stateDeclaredPath: state209.lastReceipt || null,
  stateDeclaredExists: stateDeclaredReceiptExists,
  stateDeclaredReceipt,
  stateDeclaredUpdatedAt: state209.updatedAt,
  oldReceiptUpdatedAtObservation: '2026-12-30 20:51:43 文件 mtime（构建时观察）',
  title: oldReceiptText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
  firstRoundNineCardV7Pass: /P209_V7_METHOD_RUNTIME_PASS/.test(oldReceiptText) && /18 项断言/.test(oldReceiptText),
  hasSecondRound19CardAddendum: /第二轮更正/.test(oldReceiptText) && /19 卡 \/ 76 个工具选项/.test(oldReceiptText),
  indicatesNoFormalMerge: /未合入正式学业工作台/.test(oldReceiptText),
  commitMentioned: (oldReceiptText.match(/[0-9a-f]{8}/g) || []).find((h) => /64fe5a3b/.test(h)) || null,
  note: stateDeclaredReceiptExists
    ? `状态文件 ${stateDeclaredCst} 前后已对齐（缺失回执已补齐）：lastReceipt 指向的「${state209.lastReceipt}」已于 ${stateDeclaredCst} 补落（${stateDeclaredReceipt.bytes} B），state updatedAt=${state209.updatedAt}；回执自报 v8 19题整卷 P209_V8_FULLPAPER_PASS 34 断言、v7 19/19 卡 schema v0.2 全 draft、构建确定性修复；P-200 只读记录，不作 P-209 验收。`
    : `状态文件 20:51:55 改写后 lastReceipt 指向「${state209.lastReceipt}」，但构建时该文件不存在；旧 20:42 回执文件于 20:51:43 被追加「第二轮更正」段，指向新回执且声明 v7 扩为 19 卡/76 选项；P-200 只读记录该不一致，不猜测缺失回执内容，不作 P-209 验收。`
};

const adapterWorkObservation = {
  observedAt: '2026-12-30 20:53（构建时；Asia/Shanghai）',
  path: P209_V6_ADAPTER_CHECK_PATH,
  exists: v6AdapterCheckExists,
  source: v6AdapterCheckExists ? meta(P209_V6_ADAPTER_CHECK_PATH) : null,
  importsP200Adapter: /P-200\/p209-interface-adapter\/adapter-p209-interface\.mjs/.test(v6AdapterCheckText),
  usesValidateP203Event: /validateP203Event/.test(v6AdapterCheckText),
  usesAdaptAttemptToP203: /adaptAttemptToP203/.test(v6AdapterCheckText),
  mentionsFixtureRelations: /fixture-only/.test(v6AdapterCheckText) && /3 条/.test(v6AdapterCheckText),
  mentionsEQuestionRelationRejected: /E_QUESTION_RELATION/.test(v6AdapterCheckText) && /5 题/.test(v6AdapterCheckText),
  resultReceipt: q1q4ReplyExists ? P209_Q1Q4_REPLY_PATH : null,
  note: 'P-209 在隔离 v6 目录写 p200-adapter-check.mjs 并直接 import P-200 参考适配器；20:55:08 已在回传文件 Q1 段给出实跑结果 12/12 PASS、evidence 落盘。P-200 只读记录，不是 P-200 验收。'
};

const p209ReplyToP200 = {
  exists: q1q4ReplyExists,
  source: q1q4ReplyExists ? meta(P209_Q1Q4_REPLY_PATH) : null,
  path: P209_Q1Q4_REPLY_PATH,
  title: q1q4ReplyExists ? q1q4ReplyText.split(/\r?\n/)[0].replace(/^#\s*/, '') : null,
  observedAt: '2026-12-30 20:55:08（文件 mtime，构建时观察）',
  boundaryRespected: /只写 `回执\/P-209\/`/.test(q1q4ReplyText) && /未改 P-200\/P-203\/P-204\/P-201/.test(q1q4ReplyText),
  q1: {
    status: 'closed',
    command: 'node p200-adapter-check.mjs',
    exitCode: 0,
    verdict: 'P209_V6_P200_ADAPTER_PASS',
    passed: 12,
    total: 12,
    adapterSelftest: 'PASS 28/28',
    fixtureQuestionIds: ['GK2026-SX-03', 'GK2026-SX-04', 'GK2026-SX-05'],
    rejectedCount: 5,
    rejectedCode: 'E_QUESTION_RELATION',
    rejectedQuestionIds: ['GK2026-SX-01', 'GK2026-SX-02', 'GK2026-SX-06', 'GK2026-SX-09', 'GK2026-SX-12'],
    evidencePath: P209_ADAPTER_EVIDENCE_PATH,
    evidence: adapterEvidence ? {
      verdict: adapterEvidence.verdict,
      passed: adapterEvidence.passed,
      total: adapterEvidence.total,
      adaptedCount: Array.isArray(adapterEvidence.adapted) ? adapterEvidence.adapted.length : null,
      rejectedCount: Array.isArray(adapterEvidence.rejected) ? adapterEvidence.rejected.length : null
    } : null,
    noFormalStorage: /未写正式存储/.test(q1q4ReplyText),
    fixtureBoundary: /fixture-only/.test(q1q4ReplyText) && /不是 P-401 正式题关系/.test(q1q4ReplyText)
  },
  q2: {
    status: 'answered',
    planGiven: /methodologyStatus 状态词表/.test(q1q4ReplyText),
    statusVocabulary: ['pending-deep-card', 'needs-answer-verification', 'method-card-drafted', 'method-card-reviewed', 'method-card-repair'],
    currentCounts: { 'pending-deep-card': 140, 'needs-answer-verification': 14, 'method-card-drafted': 19, 'method-card-reviewed': 0, 'method-card-repair': 0 },
    draftedIsNotVerified: /有卡 ≠ 已核/.test(q1q4ReplyText) && /verified=0|0 条确认|19 张数学卡目前全部 `draft`/.test(q1q4ReplyText),
    methodNameRule: '有方法卡时 methodName = 方法卡正确工具的 tool.name；无卡时保持空并标 pending-deep-card / needs-answer-verification；禁止用 283 导引方法名或 P-206 819 卡名种子子串自动填充',
    needsP401FormalRelations: /P-401（关键路径）/.test(q1q4ReplyText)
  },
  q3: {
    status: 'answered',
    fullCsvNeeded: false,
    optionalCandidateCsvCount: 20,
    noAutomaticMerge: /不直接挂题/.test(q1q4ReplyText) && /accepted:false/.test(q1q4ReplyText)
  },
  q4: {
    status: 'closed',
    schema: 'p209/method-card/v0.2',
    formalDraftConfirmed: /正式草案/.test(q1q4ReplyText) && /p209\/method-card\/v0\.2/.test(q1q4ReplyText),
    adoptedFields: ['reviewStatus', 'sourceRefs'],
    reviewStatusEnum: ['draft', 'verified', 'needs-repair'],
    draftedCount: 19,
    verifiedCount: 0,
    shortMaxLength: 8,
    buildChecks: 11,
    v7IndexSha256: 'f37d098650a92d286308b9998036455c8a9871463d65d14bbc5f663b2d53da22',
    runtimeVerdict: 'P209_V7_METHOD_RUNTIME_PASS 18/18'
  }
};

const p200MethodSupplySnapshot = {
  source: meta(P200_SUPPLY_PATH),
  md: '回执/P-200/p209-method-supply/20261230-P200-P209方法卡素材供给包.md',
  lookup: '回执/P-200/p209-method-supply/lookup-p200-p209-method-supply.mjs',
  check: '回执/P-200/p209-method-supply/check-p200-p209-method-supply.mjs',
  result: 'checker PASS 60/60（v7 schema v0.2：19/19 完全符合、0 告警、0 硬错误；reviewStatus=draft 19、sourceRefs 38）',
  summary: p200Supply.summary,
  subjectBoard: p200Supply.subjectBoard,
  v7ShapeCheck: {
    source: p200Supply.v7ShapeCheck.source,
    title: p200Supply.v7ShapeCheck.title,
    schema: p200Supply.v7ShapeCheck.schema,
    fields: p200Supply.v7ShapeCheck.fields,
    reviewStatusCounts: p200Supply.v7ShapeCheck.reviewStatusCounts,
    sourceRefsTotal: p200Supply.v7ShapeCheck.sourceRefsTotal,
    totalCards: p200Supply.v7ShapeCheck.totalCards,
    fullyConformingCards: p200Supply.v7ShapeCheck.fullyConformingCards,
    cardsWithWarnings: p200Supply.v7ShapeCheck.cardsWithWarnings,
    cardsWithHardErrors: p200Supply.v7ShapeCheck.cardsWithHardErrors,
    warningSummary: p200Supply.v7ShapeCheck.warningSummary
  }
};

const pkg = {
  schema: SCHEMA,
  date: DATE,
  title: '2026-12-30 P-200 ↔ P-209 对接协作台（P-200 侧 · v0.3）',
  observationWindow: '2026-12-30 20:21 起（v7 为 20:50 构建时快照；21:00 补落回执；21:03 最小补丁包设计稿；21:04 状态快照；构建时快照；Asia/Shanghai）',
  boundary: {
    p209Write: false,
    p200WriteOnly: '回执/P-200/p209-collab/',
    noDirectChatSendTool: true,
    handshake: '对话间直接发消息工具不可用；采用项目体系共享文件握手：P-200 写本目录，P-209 的接力入口/调度/回执是其正式写区；P-200 只读观察应试专项会话与 P-209 回执，不把会话观察写成 P-209 正式状态。'
  },
  p209Snapshot: {
    state: {
      updatedAt: state209.updatedAt,
      updatedBy: state209.updatedBy,
      status: state209.status,
      lastReceipt: state209.lastReceipt,
      nextAction: state209.nextAction,
      source: meta('状态/P-209.json')
    },
    dispatch: {
      source: meta('调度/P-209.md'),
      interfaceRuling: dispatchRuling
    },
    activeConversationObservation: {
      observedAt: '2026-12-30 20:22–20:30（Asia/Shanghai）',
      conversationTitle: '应试专项开工自检',
      status: 'in_progress',
      directionSummary: '先把已有试卷题目转化好，之后再上网找题；重点转向做题方法论：先看什么判据、用什么工具或方法、怎么想怎么答（思维方法也属于做题工具）。',
      notFormalReceipt: true
    },
    latestReceipt,
    adapterWorkObservation,
    p209ReplyToP200,
    questionConversion: {
      sourceFiles: [meta(P209_CONV_REPORT_PATH), meta(P209_METHOD_LIB_PATH), meta(P209_QUESTIONS_PATH)],
      schema: convReport.schema,
      generatedAt: convReport.generatedAt,
      totals: convReport.totals,
      byLibrary: convReport.byLibrary,
      bySubject: convReport.bySubject,
      byAnswerStatus: convReport.byAnswerStatus,
      examPaperBySubject: convReport.examPaperBySubject,
      methodTools: convReport.methodTools,
      cLevel: convReport.cLevel,
      examItemsObserved: examItems.length,
      examMethodNameNonNull: examMethodNonNull,
      examMethodologyStatus: examStatuses
    },
    methodologyMaster: methodMaster,
    patchDesignObservation: patchDesign,
    conversionLedger,
    v7Methodology,
    methodLibraryOverlapWithP206: {
      p209MethodLibraryTotal: (methodLib.methods || []).length,
      p209MethodLibraryBySubject: (methodLib.methods || []).reduce((acc, m) => { acc[m.subject] = (acc[m.subject] || 0) + 1; return acc; }, {}),
      p206MethodCardsTotal: p206.length,
      exactNameMatches: exactMatches.length,
      exactMatches,
      substringCandidateMatches: substringCandidates.length,
      substringCandidates,
      acceptedMappings: 0,
      note: '仅按同科 methodName 与 P-206 知识卡名做名称对账；exact=同名，substring=子串候选（全部 accepted=false）。P-206 全部 reviewStatus=待核；不得自动合并成正式方法库。'
    },
    examKnowledgeProbe: {
      examItems: examItems.length,
      examNoKnowledge: 0,
      itemsWithAnyNameSubstringCandidate: p200Supply.summary.examWithCandidate,
      candidateLinks: p200Supply.summary.candidateLinks,
      lowPrecisionRiskLinks: p200Supply.summary.lowPrecisionRiskLinks,
      higherPrecisionLinks: p200Supply.summary.higherPrecisionLinks,
      acceptedMappings: 0,
      note: '用 168 道 exam-paper 题的 knowledge 字段与同科 P-206 知识卡名做子串探针；只作候选提示，不是题级方法挂载。详细逐题候选见 p209-method-supply。'
    }
  },
  p200MethodSupplySnapshot,
  p200Ready: [
    {
      id: 'R1',
      name: '接口需求应答单',
      md: '回执/P-200/p209-interface-response/20261230-P200-P209接口需求应答单.md',
      json: '回执/P-200/p209-interface-response/20261230-P200-P209接口需求应答单.json',
      check: '回执/P-200/p209-interface-response/check-p200-p209-interface-response.mjs',
      result: 'checker 81/85（P-209 README/源 pin 与历史 lastReceipt 快照失配，非新回归）',
      purpose: '逐字段应答 P-209→P-203 事件与 P-209→P-204 回炉草约（A-01—A-07、B-01—B-06）'
    },
    {
      id: 'R2',
      name: '接口适配参考器',
      md: '回执/P-200/p209-interface-adapter/P209接口适配说明.md',
      adapter: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs',
      selftest: '回执/P-200/p209-interface-adapter/selftest-p209-adapter.mjs',
      check: '回执/P-200/p209-interface-adapter/check-p200-p209-adapter.mjs',
      result: 'selftest PASS 28/28；checker 39/41（应答单源 pin 与历史 lastReceipt 快照失配，非新回归）',
      purpose: 'adaptAttemptToP203 / validateP203Event / groupWrongQuestionsByUnit / toP204RelearnTask / toP201TodayPlanItem / projectP209ReviewTask'
    },
    {
      id: 'R3',
      name: '做题方法论只读接口包',
      md: '回执/P-200/p209-method-interop/20261230-P200-P209做题方法论接口说明.md',
      json: P200_METHOD_PATH,
      lookup: '回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs',
      check: '回执/P-200/p209-method-interop/check-p200-p209-method-interop.mjs',
      result: 'checker PASS 34/34',
      purpose: 'P-206 825 方法卡（angles/steps/template/pitfalls/motherQuestions/examples，全待核）+ exam-chain 示例 schema（2 技能/1 路径/1 意图）+ 9 题探针 0 确认映射'
    },
    {
      id: 'R4',
      name: '方法卡素材候选供给包（新增）',
      md: p200MethodSupplySnapshot.md,
      json: P200_SUPPLY_PATH,
      lookup: p200MethodSupplySnapshot.lookup,
      check: p200MethodSupplySnapshot.check,
      result: p200MethodSupplySnapshot.result,
      purpose: '168 道 exam-paper 逐题 P-206 候选素材（42 题有候选、69 链接/52 卡/0 确认；低精度 53、较长名 16）+ 六科供给板 + 819 卡名种子 + 四关对照 + 建议 reviewStatus/sourceRefs 溯源字段'
    }
  ],
  p209NextActions: [
    {
      id: 'N1',
      priority: 1,
      action: `数学 19 题深卡已落成 schema \`p209/method-card/v0.2\`（${v7CardList.length}/19，${v7CardList.length * 4} 工具选项，11 项 build checks 全 true、运行态 ${v7Evidence.passed}/${v7Evidence.totalAssertions} PASS）；P-209 20:55 回传 Q4 确认 19 张均 reviewStatus=draft、verified=0，Q2 给出题级挂载计划；下一步由 P-209 复核/推进物理先核 14 题答案→化学→生物→英语→语文`,
      detail: `P-200 R4 按总纲 §5 + v0.2 字段做只读形状检查（不是验收）：${p200Supply.v7ShapeCheck.fullyConformingCards}/${p200Supply.v7ShapeCheck.totalCards} 张完全符合、硬字段错误 ${p200Supply.v7ShapeCheck.cardsWithHardErrors}、short 告警 ${p200Supply.v7ShapeCheck.cardsWithWarnings} 张；reviewStatus=draft 19、sourceRefs 38 条。P-209 回传 Q2：methodName=方法卡正确 tool.name，禁止用 283 导引方法名或 P-206 819 卡名子串自动填充；其余 ${examItems.length - v7CardList.length} 题无深卡。数学候选链接 9 条全待核、多为基础概念卡，不能直接当本题工具四选一。`
    },
    {
      id: 'N2',
      priority: 2,
      action: '物理先核 14 题答案与第 7 题题干，再写深卡；化学/生物/英语/语文按题型分批',
      detail: '物理 14 题 pending-verification、第 7 题缺、无深卡；P-206 363 卡、13/14 题有候选（31 链接，26 条低精度风险）——先核答案，候选不能代替人工。化学 P-206 仅 15 卡（2/19 题候选），供给缺口大；语文/生物先建方法工具名（可参考 P-200 819 卡名种子中语文 46/生物 251，但概念词不等于工具）。'
    },
    {
      id: 'N3',
      priority: 3,
      action: 'C 级 666 条/B 级 34 卷/物理缺图源核；已有题可用化后再上网找题',
      detail: 'C 级可用 0、26 条仅复核队列，需原 PDF 重 OCR/重切；B 级 34 卷结构化文件未找到；物理第 7 题/缺图需源核。P-200 不代写 P-209，不把候选当成品。'
    },
    {
      id: 'N4',
      priority: 4,
      action: v8Delivered
        ? '接口裁决剩余：v2-split 最小补丁包（构建确定性、适配器自检、数学 19 题整卷隔离样板、21:03 最小补丁包设计稿均已回传；设计稿≠补丁包）'
        : '接口裁决剩余待回传：数学 19 题整卷接入隔离样板 + v2-split 最小补丁包（适配器自检 Q1 已闭合 12/12；构建确定性 v7 README 声明已固定）',
      detail: v8Delivered
        ? `20:28 裁决四项：①构建确定性——P-209 21:00 回执称 v6/v7 去掉 new Date，generatedAt 固定，连续两次构建哈希一致；②适配器自检 Q1 20:55 回传 12/12 PASS；③数学 19 题整卷 v8 隔离样板 21:00 回传：19/19 题、150 分、客观 73 / 主观 77、P209_V8_FULLPAPER_PASS 34 断言、4 截图，尚未并入正式 v2-split；④20:03–21:03 只出了《v2-split 最小补丁包设计稿 v0.1》（4 模块 M1 数据/M2 判分/M3 存储/M4 界面 + 总览/今日同卡；只是设计稿，补丁代码未写、未改 v2-split）；P-209 回执 §四仍自述未做可合入补丁包。正式 v2-split 0 行/0 题。P-200 只读记录、不做 P-209 验收、不写 v2-split。`
        : `20:28 裁决四项：①构建确定性 v7 README 声明 generatedAt 固定且两次哈希一致；②适配器自检 P-209 20:55 回传 Q1：p200-adapter-check.mjs 12/12 PASS；③数学 19 题整卷、④v2-split 最小补丁包仍未回传；正式 v2-split 0 行/0 题。P-200 不做 P-209 验收、不写 v2-split。`
    },
    {
      id: 'N5',
      priority: 5,
      action: '消费 P-200 R4 方法卡素材供给包时按候选边界使用',
      detail: '先按题号查 p209-method-supply：有候选可看对应的 P-206 angles/steps/pitfalls 作素材；无候选（126 题）禁用邻近卡硬配；四个工具选项与干扰反馈须 P-209 自写；若采用 P-206 素材建议加 reviewStatus/sourceRefs 溯源。'
    }
  ],
  requestsFromP200ToP209: [
    {
      id: 'Q1',
      status: 'closed',
      request: '隔离样板接 P-200 适配器自检结果：P-209 20:55 回传已闭合——node p200-adapter-check.mjs exit 0、P209_V6_P200_ADAPTER_PASS 12/12、P-200 selftest 28/28；3 条 fixture 题关系适配、5 题 E_QUESTION_RELATION 拒绝、evidence json 落盘、未写正式存储',
      where: `已回：\`${P209_Q1Q4_REPLY_PATH}\` §Q1；P-200 只读消费`
    },
    {
      id: 'Q2',
      status: 'answered',
      request: `题级方法挂载计划：P-209 20:55 回传已给 5 个状态词表（pending-deep-card 140 / needs-answer-verification 14 / method-card-drafted 19 / method-card-reviewed 0 / method-card-repair 0）；methodName=方法卡正确 tool.name、禁止 283/819 子串自动填充；需 P-401 正式题关系（fixture 不够）与 P-200 在 P-203 E04/E05 登记后回传适配器版本`,
      where: `已回：\`${P209_Q1Q4_REPLY_PATH}\` §Q2；P-200 只读消费`
    },
    {
      id: 'Q3',
      status: 'answered',
      request: '283 方法名 vs P-206 825 卡对账口径：P-209 20:55 答复不需要全量 819 CSV/283×825 矩阵；可选导出 20 条同名/子串候选对账 CSV（不阻塞）；283 仅作 L1 种子不直接挂题、P-206 仅候选 accepted:false/待核',
      where: `已回：\`${P209_Q1Q4_REPLY_PATH}\` §Q3；P-200 下一次可按需导出 20 条候选 CSV`
    },
    {
      id: 'Q4',
      status: 'closed',
      request: '方法卡 schema v0.1→v0.2：P-209 20:55 回传已定稿为正式草案 `p209/method-card/v0.2`，采纳 P-200 建议的 reviewStatus/sourceRefs，6 张短名统一缩到 ≤8 字（19/19）；19 张均为 draft、verified=0；后续只做兼容性增补',
      where: `已回：\`${P209_Q1Q4_REPLY_PATH}\` §Q4；P-200 不替 P-209 定正式契约`
    },
    {
      id: 'Q5',
      status: q5Closed ? 'closed' : 'open',
      request: q5Closed
        ? `状态回执补齐：P-209 已补落 \`${state209.lastReceipt}\`（${stateDeclaredReceipt.bytes} B，mtime ${stateDeclaredCst} CST），state updatedAt=${state209.updatedAt} 对齐；回执自报 v8 数学19题整卷隔离样板 P209_V8_FULLPAPER_PASS 34 断言、v7 19/19 深卡 schema v0.2 全 draft、构建确定性修复；P-200 已只读复核（不验收）`
        : `状态回执补齐：\`状态/P-209.json\` 的 lastReceipt 指向「${state209.lastReceipt}」，构建时该文件不存在；请补齐该回执或把 lastReceipt 改指向实际存在的回传/回执，并对齐自报 \`updatedAt=${state209.updatedAt}\` 与真实落盘时间`,
      where: q5Closed ? `已回：\`${state209.lastReceipt}\`；P-200 只读消费` : 'P-209 状态/回执，P-200 下一轮只读复核'
    },
    {
      id: 'Q6',
      status: 'open',
      request: v8Delivered
        ? `20:28 接口裁决剩余项：③ 数学 19 题整卷已由 v8 隔离样板回传（P209_V8_FULLPAPER_PASS 34 断言、21:00 回执；未并入正式 v2-split）；④ 可合入 v2-split 的最小补丁包（4 独立模块 + 总览/今日 1 张今日应试卡，不新增一级导航）：P-209 21:03 已出《v2-split 最小补丁包设计稿 v0.1》（${patchDesign ? patchDesign.bytes + ' B，sha256 ' + patchDesign.sha256.slice(0, 8) + '…；4 模块均为新增未落盘、4 插入文件存在=' + patchDesign.insertionFiles.every((x) => x.existsInV2Split) + '；只是设计稿，不是补丁包）' : '设计稿未见'}；仍待 P-209 下一棒在隔离目录交可运行补丁包与验收，正式 v2-split 仍 0 行/0 题`
        : '20:28 接口裁决剩余两项：③ 数学 19 题整卷接入隔离样板（含 Q15/16/18/19 主观自评细则）；④ 可合入 v2-split 的最小补丁包（4 独立模块 + 总览/今日 1 张今日应试卡，不新增一级导航）；正式 v2-split 仍 0 行/0 题',
      where: v8Delivered ? `已回 ③：\`${state209.lastReceipt}\` §一/§四；④设计稿 \`${P209_PATCH_DESIGN_PATH}\`（${patchDesignExists ? '存在，仅设计稿' : '未见'}）；补丁包仍 open` : 'P-209 回执 / 隔离样板 README'
    },
    {
      id: 'Q7',
      status: 'open',
      request: 'Q3 可选事项确认：20 条同名/子串候选对账 CSV 是否需要 P-200 下一次导出？不回复则 P-200 不导出（不阻塞）',
      where: 'P-209 回执；可选'
    },
    {
      id: 'Q8',
      status: 'open',
      request: '19 张数学方法卡目前全部 reviewStatus=draft、verified=0；请回传独立复核计划/状态（何时从 draft 进 verified）。在此之前 P-200 矩阵 R12 保持 handoff-index-ready，不把 19/19 深卡说成已打通',
      where: 'P-209 回执 / 方法卡 reviewStatus'
    }
  ],
  p200Commitments: [
    'P-200 每次接力先只读应试专项会话与 P-209 最新状态/回执/题库转化目录，再更新本协作台快照。',
    'P-209 回传适配器自检或方法论 schema 后，P-200 更新 p209-interface-response / p209-interface-adapter / p209-method-interop / p209-method-supply 并在本目录回记。',
    'P-200 不写 P-209 状态/回执/产品，不做 P-209 验收；正式端到端 0/2 与矩阵 R12 仍按实证记录，不因协作台文件升级为 ready。',
    'P-200 的 825 方法卡全为待核、9 题探针 0 确认映射、168 题探针只证伪：不替 P-401 造题级映射，不把 P-206 当六科真题覆盖。',
    'P-200 R4 供给包的 69 条候选链接全部 accepted:false，不写回 P-209 方法卡或 methodologyStatus。'
  ],
  openGaps: [
    'P-203 E04/E05 未实施，refs.evidenceMode/refs.taskId/refs.nodeIds/value.gradedBy/value.answerRuleVersion/value.response 待 P-401/主线登记',
    'P-204 relearn-path 候选未合入应用主线；真实次日回炉未取到',
    'P-401 题级关系/题级方法映射未给；P-206 知识卡与 P-209 真题之间 verified mapping = 0；P-209 Q1 的 3 条题关系仅 fixture、5 题仍 E_QUESTION_RELATION 拒绝',
    `${v8Delivered ? `P-209 21:00 回执已回传 v8 数学 19 题整卷隔离样板（P209_V8_FULLPAPER_PASS 34 断言、19 题/150 分/客观 73/主观 77）；21:03 只出《v2-split 最小补丁包设计稿 v0.1》（4 模块/4 插入文件${patchDesign && patchDesign.insertionFiles.every((x) => x.existsInV2Split) ? '存在' : '待核'}，设计稿不是补丁包）；可运行最小补丁包仍待 P-209 下一棒` : 'P-209 回执仍待数学 19 题整卷隔离样板与 v2-split 最小补丁包'}；正式 v2-split 合入真题 0 行/0 题；隔离样板 v6 9 题、v7 19 张方法卡 schema v0.2（19/19 形状完全符合，但全为 draft、verified=0）`,
    'P-209 题库转化 2738 条中 C 级 666 条可用 0、暂定候选 26；exam-paper 168 条 methodName 全空、methodologyStatus 仍 pending-deep-card；已有深卡 19/168（全数学），其余 149 道无深卡（物理 14 需先核答案）；P-209 回传 Q2 的状态词表/挂载规则尚未回写题库转化数据',
    'P-209 方法库 283 条仅覆盖化学/数学/物理/英语，语文/生物待补；P-206 六科卡名种子 819 条全待核且多为概念名；Q3 已答不并表，可选 20 条候选对账 CSV 尚未导出',
    'P-200 R4 候选：42/168 题有候选、69 链接/52 卡，但 53 条为 ≤3 字低精度风险、较长名仅 16 条，已确认 0；不能自动挂卡',
    `P-209 回传 Q1/Q4 closed、Q2/Q3 answered（20261230-P209-P200对接回传-Q1-Q4与适配器自检.md）；Q5 状态回执缺失 ${q5Closed ? 'closed（21:00 补落新回执并对齐）' : 'open'}；Q6 的 ③数学 19 题整卷隔离样板 ${v8Delivered ? '已由 v8 回传（P209_V8_FULLPAPER_PASS 34 断言）' : '待回传'}，④v2-split 最小补丁包仍 open`,
    q5Closed
      ? `P-209 状态指向回执已于 21:00 补齐：\`${state209.lastReceipt}\`（${stateDeclaredReceipt.bytes} B，mtime ${stateDeclaredCst} CST），state updatedAt=${state209.updatedAt} 对齐；旧 20:42 回执 20:51:43 的「第二轮更正」段保留为历史；21:00 Q5 closed`
      : `P-209 状态文件 lastReceipt 指向「${state209.lastReceipt}」，但构建时该回执文件不存在；旧 20:42 回执 20:51:43 仅追加「第二轮更正」段指向新回执；P-209 另有 20:55 Q1—Q4 回传与总纲 20:55 更新`
  ]
};

function renderMarkdown(p) {
  const s = p.p209Snapshot;
  const c = s.questionConversion;
  const o = s.methodLibraryOverlapWithP206;
  const e = s.examKnowledgeProbe;
  const m = s.methodologyMaster;
  const lines = [];
  lines.push('# 2026-12-30 P-200 ↔ P-209 对接协作台（P-200 侧 · v0.3）');
  lines.push('');
  lines.push(`> **观察窗**：${p.observationWindow}。**边界**：P-200 不写 P-209 状态/回执/产品；${p.boundary.handshake}`);
  lines.push('');
  lines.push('## 1. P-209 当前快照（只读）');
  lines.push('');
  lines.push(`- 状态文件：updatedAt=\`${s.state.updatedAt}\`，updatedBy=\`${s.state.updatedBy}\`，status=\`${s.state.status}\`，lastReceipt=\`${s.state.lastReceipt}\`。`);
  lines.push(`- 旧冲刺回执（20:42 首轮）：\`${s.latestReceipt.fallbackReadPath}\`；首轮 v7 9 卡 PASS=${s.latestReceipt.firstRoundNineCardV7Pass}；未合入正式=${s.latestReceipt.indicatesNoFormalMerge}；20:51:43 追加「第二轮更正」段=${s.latestReceipt.hasSecondRound19CardAddendum}。`);
  if (s.latestReceipt.stateDeclaredExists && s.latestReceipt.stateDeclaredReceipt) {
    const nr = s.latestReceipt.stateDeclaredReceipt;
    lines.push(`- **21:00 现役冲刺回执（状态指向，已补齐）**：\`${nr.path}\`，${nr.bytes} B，sha256 \`${nr.sha256}\`，mtime ${nr.mtimeObservedCst} CST；标题「${nr.title}」；v7 19/19 卡=${nr.v7Cards19}、构建确定性修复=${nr.determinismFix}、v8 数学19题整卷 P209_V8_FULLPAPER_PASS 34 断言=${nr.v8FullPaperPass}（19/19 题=${nr.v8Details.questions}、150 分=${nr.v8Details.fullScore150}、客观 73=${nr.v8Details.objective73}、主观 77=${nr.v8Details.subjective77}）、19 卡全 draft=${nr.draftOnly}、未并入正式 v2-split=${nr.indicatesNoFormalMerge}、最小补丁包仍待=${nr.minimalPatchPending}。`);
    lines.push(`- **状态回执对齐（只读记录）**：P-209 于 ${nr.mtimeObservedCst} CST 补落状态指向回执，state updatedAt=\`${s.state.updatedAt}\`（构建时读写对齐）；20:51:55 曾出现的「lastReceipt 指向缺失」已由 P-209 自行补齐（Q5 closed）。P-200 不写 P-209、不作验收。`);
  } else {
    lines.push(`- **状态回执不一致（只读记录）**：lastReceipt 指向 \`${s.latestReceipt.stateDeclaredPath}\`，构建时该文件存在=${s.latestReceipt.stateDeclaredExists}；P-200 不猜测缺失回执内容、不写 P-209。`);
  }
  lines.push(`- **构建时新观察（20:47–20:53，非正式回执）**：P-209 已把 v7 方法卡从 9 张扩到 **${s.v7Methodology.cardCount} 张**（「${s.v7Methodology.title}」；v7 README 20:50:59 已更新；build-report：questions ${s.v7Methodology.buildReportSummary.questions}/cards ${s.v7Methodology.buildReportSummary.cards}/toolChoices ${s.v7Methodology.buildReportSummary.toolChoices}/checks全true=${s.v7Methodology.buildReportSummary.allChecksTrue}；运行态 evidence：${s.v7Methodology.runtimeEvidence.verdict} ${s.v7Methodology.runtimeEvidence.passed}/${s.v7Methodology.runtimeEvidence.totalAssertions} PASS；README 声明构建确定性 generatedAt 固定、两次哈希一致）。P-200 只记构建时快照，不作验收。`);
  if (s.p209ReplyToP200.exists) {
    lines.push(`- **P-209 → P-200 回传（20:55:08，Q1—Q4）**：\`${s.p209ReplyToP200.path}\`，${s.p209ReplyToP200.source.bytes} B，sha256 \`${s.p209ReplyToP200.source.sha256}\`；边界（只写 P-209、不写 P-200/203/204/201）=${s.p209ReplyToP200.boundaryRespected}。`);
    lines.push(`  - **Q1 closed**：\`node p200-adapter-check.mjs\` exit 0，\`P209_V6_P200_ADAPTER_PASS 12/12\`；P-200 selftest 28/28；3 条 fixture 题关系（GK2026-SX-03/04/05）适配、5 题以 E_QUESTION_RELATION 拒绝；evidence \`${P209_ADAPTER_EVIDENCE_PATH}\`（${s.p209ReplyToP200.q1.evidence ? `${s.p209ReplyToP200.q1.evidence.verdict} ${s.p209ReplyToP200.q1.evidence.passed}/${s.p209ReplyToP200.q1.evidence.total}，adapted ${s.p209ReplyToP200.q1.evidence.adaptedCount}/rejected ${s.p209ReplyToP200.q1.evidence.rejectedCount}` : '未取到'}）；未写正式存储。`);
    lines.push(`  - **Q2 answered**：5 个状态词表（pending-deep-card 140 / needs-answer-verification 14 / method-card-drafted 19 / method-card-reviewed 0 / method-card-repair 0）；有卡≠已核（19 draft、verified=0）；methodName=方法卡正确 tool.name，禁止 283/819 子串自动填充；关键路径待 P-401 正式题关系。`);
    lines.push(`  - **Q3 answered**：不需要全量 819 CSV 或 283×825 矩阵；可不阻塞地导出 20 条同名/子串候选对账 CSV；283 只作 L1 种子不直接挂题，P-206 只作 accepted:false 候选。`);
    lines.push(`  - **Q4 closed**：\`p209/method-card/v0.2\` 为正式草案，采纳 reviewStatus/sourceRefs；19/19 short ≤8；build 11 项全 true、运行态 18/18 PASS；19 张仍 draft、verified=0；sourceRefs 未到逐页/逐题图源核验。`);
  }
  const pd = s.patchDesignObservation;
  if (pd) {
    lines.push('');
    lines.push('### 21:03 最小补丁包设计稿（只读观察，非代码/非合入）');
    lines.push('');
    lines.push(`- 设计稿：\`${pd.path}\`，${pd.bytes} B，sha256 \`${pd.sha256}\`；标题「${pd.title}」；只是设计稿=${pd.designOnly}、未合入=${pd.statesNotMerged}、下一棒隔离目录=${pd.nextHopIsolationDir}。`);
    lines.push(`- 4 模块（新增，v2-split 当前均存在=${pd.modules.every((x) => x.existsInV2Split)}）：${pd.modules.map((x) => `${x.id} ${x.name} \`${x.file}\`（${x.purpose}）`).join('；')}。`);
    lines.push(`- 插入文件（均在正式 v2-split 存在=${pd.insertionFiles.every((x) => x.existsInV2Split)}）：${pd.insertionFiles.map((x) => `\`${x.file}\`=${x.existsInV2Split}`).join('、')}；源码锚点：p2-ov-grid=${pd.anchors.overviewGridInSource}、p2-zone-overview id=${pd.anchors.overviewZoneIdInSource}、p2-zone-today=${pd.anchors.todayZoneInSource}、p2-selfcheck=${pd.anchors.selfcheckInSource}。`);
    lines.push(`- 验收清单条目=${pd.acceptanceChecklistItems}（构建/卡片/数据/引擎/浏览器/拿掉检验/回滚/边界）；引用 v8 questions.json=${pd.v8SourceReferenced}、提到 quiz_attempt 草约事件=${pd.mentionsQuizAttemptDraft}、不把 p209-v8-exam 写进 source 枚举=${pd.mentionsP209SourceEnumForbidden}。`);
    lines.push('- P-200 只读观察：设计稿不是补丁代码，v2-split 0 行改动；P-200 的 P-200 侧接入审查/验收清单见 `回执/P-200/p209-patch-review/`（本轮）与子智能体草案，P-209 Q6 ④ 仍 open。');
  }
  lines.push(`- **P-209 正在接 P-200 适配器**：\`${s.adapterWorkObservation.path}\`，${s.adapterWorkObservation.source.bytes} B，sha256 \`${s.adapterWorkObservation.source.sha256}\`；import P-200 适配器=${s.adapterWorkObservation.importsP200Adapter}、validateP203Event=${s.adapterWorkObservation.usesValidateP203Event}、3 条 fixture 题关系=${s.adapterWorkObservation.mentionsFixtureRelations}、5 题 E_QUESTION_RELATION 拒绝=${s.adapterWorkObservation.mentionsEQuestionRelationRejected}；Q1 已于 20:55 回传闭合。`);
  lines.push(`- 20:38 nextAction：${s.state.nextAction}`);
  lines.push('- 调度：`调度/P-209.md` 已含 **20:28 总装接口裁决插记**；首棒 A/C/D 受理、B 数学 9 题只按隔离样板受理；正式端到端仍 0/2。');
  lines.push('- 会话只读观察（非正式回执）：应试专项会话 20:21 起进行新一轮，方向为「先把已有试卷题目转化好，之后可再上网找题；重点做题方法论：先看什么判据、用什么工具或方法、怎么想怎么答」。');
  lines.push('- 20:30 已落盘 `回执/P-209/题库转化/`：');
  lines.push(`  - 归一化题目 ${c.totals.allNormalized} 条：${Object.entries(c.byLibrary).map(([k, v]) => `${k} ${v}`).join('、')}；`);
  lines.push(`  - 可自动判分 ${c.totals.contentCanAutoGrade}、可练习 ${c.totals.contentCanPractice}、C 级可用 ${c.totals.cLevelUsable}（暂定候选 ${c.totals.cLevelProvisionalCandidates}）；`);
  lines.push(`  - 方法工具库 ${c.methodTools.totalMethods} 条（${Object.entries(c.methodTools.bySubject).map(([k, v]) => `${k} ${v}`).join(' / ')}；语文/生物待补）；`);
  lines.push(`  - 168 道 exam-paper 中 \`methodName\` 非空 ${c.examMethodNameNonNull} 条，\`methodologyStatus\`：${Object.entries(c.examMethodologyStatus).map(([k, v]) => `${k} ${v}`).join('、')}。`);
  lines.push('');
  lines.push('### 新增：P-209《做题方法论总纲 v0.1》与《已有试卷题目转化总账》（20:36–20:37 落盘）');
  lines.push('');
  lines.push(`- 总纲：\`${m.source.path}\`，${m.source.bytes} B，sha256 \`${m.source.sha256}\`；${m.title}，状态 **${m.status}**。`);
  lines.push(`- 四关：**${m.gates.join(' → ')}**；方法卡字段：${m.methodCardFields.map((x) => `\`${x}\``).join(' / ')}；约束：firstLook ≥${m.constraints.firstLookMinItems}、toolChoices ${m.constraints.toolChoicesCount} 选 ${m.constraints.toolChoicesCorrectCount}、thinking ≥${m.constraints.thinkingMinSteps}、pitfalls ≥${m.constraints.pitfallsMinItems}。`);
  lines.push(`- 覆盖：深卡 ${m.coverage.deepCards}/${m.coverage.examQuestions}（其余 ${m.coverage.deepCardGap} 道无深卡）；有深卡科目：${m.coverage.subjectsWithDeepCards.join('、')}；无导引方法名科目：${m.coverage.noGuideMethodSubjects.join('、')}；总纲文本提及 schema=${m.schemaMentioned}，已含 reviewStatus/sourceRefs=${m.adoptsReviewStatusAndSourceRefs}。`);
  lines.push(`- 总账：\`${s.conversionLedger.source.path}\`，${s.conversionLedger.source.bytes} B，sha256 \`${s.conversionLedger.source.sha256}\`；统一入账 ${s.conversionLedger.keyFacts.unifiedQuestions}、exam-paper ${s.conversionLedger.keyFacts.examPaper}、C 级可用 ${s.conversionLedger.keyFacts.cLevelUsable}、待修复候选 ${s.conversionLedger.keyFacts.cLevelProvisionalCandidates}。`);
  lines.push('');
  lines.push('### P-209 v7 做题方法论隔离样板（快照）');
  lines.push('');
  const sh = s.v7Methodology.p200ShapeCheck;
  lines.push(`- schema：\`${s.v7Methodology.schema}\`；${s.v7Methodology.cardCount} 张方法卡（「${s.v7Methodology.title}」，题号 ${s.v7Methodology.questionIds.join('、')}）；每卡 4 个工具选项（${s.v7Methodology.cardCount} 卡合计 ${s.v7Methodology.totalToolChoices} 条选工具反馈）；build checks：${s.v7Methodology.buildChecks ? Object.entries(s.v7Methodology.buildChecks).map(([k, val]) => `${k} ${val ? '✓' : '✗'}`).join('、') : '未取到'}。`);
  lines.push(`- P-200 只读形状检查（总纲 §5 + v0.2 字段，不是 P-209 验收）：**${sh.fullyConformingCards}/${sh.totalCards} 张完全符合**、硬字段错误 ${sh.cardsWithHardErrors} 张、short 告警 ${sh.cardsWithWarnings} 张${sh.warningSummary.length > 0 ? `（${sh.warningSummary.map((w) => `${w.cardId} ${w.observed}`).join('；')}）` : '（无）'}；schema=\`${sh.schema}\`，reviewStatus=${Object.entries(sh.reviewStatusCounts || {}).map(([k, v]) => `${k} ${v}`).join('、')}，sourceRefs ${sh.sourceRefsTotal} 条。`);
  lines.push('- 字段与 P-200 现有资源的关系（P-200 侧判断，不代表 P-209 契约）：');
  lines.push('');
  lines.push('| v7 字段 | P-200 可借资源 | 缺口 |');
  lines.push('| --- | --- | --- |');
  for (const x of s.v7Methodology.fieldMapping) {
    lines.push(`| ${x.v7Field} | ${x.p200Available} | ${x.gap} |`);
  }
  lines.push('');
  lines.push('### 方法层对账（P-209 283 方法名 vs P-206 825 方法卡）');
  lines.push('');
  lines.push(`- 同名：**${o.exactNameMatches}** 条（${o.exactMatches.map((x) => `${x.subject}「${x.methodName}」→ ${x.p206Cards.map((c2) => `${c2.cardId} ${c2.name}`).join('/')}`).join('；')}）。`);
  lines.push(`- 子串候选：**${o.substringCandidateMatches}** 条，全部 \`accepted:false\`（仅参考，不并表）。`);
  lines.push(`- 168 道 exam-paper 的 \`knowledge\` 对 P-206 知识卡名做子串探针：${e.itemsWithAnyNameSubstringCandidate}/${e.examItems} 题有候选（${e.candidateLinks} 条链接、52 张不同卡；低精度风险 ${e.lowPrecisionRiskLinks}、较长名 ${e.higherPrecisionLinks}）、已确认映射 0；126 题无候选。`);
  lines.push('- 结论：P-209 的 283 方法名（导引例题）与 P-206 考法卡（知识卡级、全待核）是两套不同粒度/来源的数据，不能按名称自动合并；P-206 只能作为方法卡参考/候选。');
  lines.push('');
  lines.push('## 2. P-200 已交付的对接包');
  lines.push('');
  lines.push('| 编号 | 包 | 结果 | 用途 |');
  lines.push('| --- | --- | --- | --- |');
  for (const r of p.p200Ready) {
    lines.push(`| ${r.id} | ${r.name} | ${r.result} | ${r.purpose} |`);
  }
  lines.push('');
  lines.push('路径：');
  lines.push('');
  for (const r of p.p200Ready) {
    lines.push(`- ${r.id}：\`${r.md}\`（说明）；\`${r.check}\`（校验）。`);
  }
  lines.push('');
  lines.push('### R4 方法卡素材供给包（本棒新增，候选）');
  lines.push('');
  const rs = p.p200MethodSupplySnapshot.summary;
  lines.push(`- 覆盖 ${rs.examQuestions} 道 exam-paper；**${rs.examWithCandidate} 题有候选（${rs.candidateLinks} 条链接、${rs.distinctCandidateCards} 张不同卡、17 题多候选）**、${rs.examWithoutCandidate} 题无候选、已确认 **0**；低精度风险 ${rs.lowPrecisionRiskLinks} 条、较长名 ${rs.higherPrecisionLinks} 条。`);
  lines.push(`- 六科供给板：数学 76 卡/候选 8-19 题；物理 363 卡/13-14 题但答案待核；化学 15 卡/2-19 题；生物 251 卡/19-26 题；语文 46 卡/0-23 题；英语 68 卡/0-67 题；v7 快照深卡 ${rs.p209DeepCardsTotal}/19 张（全数学）；按总纲 §5 只读形状检查 ${p200Supply.v7ShapeCheck.fullyConformingCards}/${p200Supply.v7ShapeCheck.totalCards} 完全符合、${p200Supply.v7ShapeCheck.cardsWithWarnings} 张 short 告警、硬错误 ${p200Supply.v7ShapeCheck.cardsWithHardErrors}。`);
  lines.push(`- P-206 六科卡名种子 ${rs.p206CardNameSeeds} 条（待核，很多是概念不是工具）；建议 P-209 方法卡 v0.1 增补 \`reviewStatus\` 与 \`sourceRefs\` 两项溯源字段（只是建议，不是契约）。`);
  lines.push(`- 查询：\`node ${p.p200MethodSupplySnapshot.lookup} --stats\`；\`--question GK2026-SX-03\`；\`--subject 生物\`；\`--card SW-GN-130\`；\`--names 语文\`；\`--shape\`（v7 形状检查）。`);
  lines.push('');
  lines.push('## 3. 给 P-209 的下一步对接顺序');
  lines.push('');
  for (const n of p.p209NextActions) {
    lines.push(`${n.priority}. **${n.action}** — ${n.detail}`);
  }
  lines.push('');
  lines.push('## 4. P-200 想向 P-209 要的回执（对接问题）');
  lines.push('');
  for (const q of p.requestsFromP200ToP209) {
    lines.push(`- **${q.id}（${q.status}）**：${q.request}（${q.where}）`);
  }
  lines.push('');
  lines.push('## 5. P-200 的对接承诺');
  lines.push('');
  for (const c2 of p.p200Commitments) lines.push(`- ${c2}`);
  lines.push('');
  lines.push('## 6. 仍未闭合的缺口');
  lines.push('');
  for (const g of p.openGaps) lines.push(`- ${g}`);
  lines.push('');
  lines.push('## 7. 对接方式说明');
  lines.push('');
  lines.push('- 当前工具没有向另一个用户对话直接发消息的能力；本协作台通过共享文件握手：P-200 把问题与资源放本目录，P-209 在其接力/回执中回传，P-200 下一轮只读消费并回记。');
  lines.push('- 用户可把本文件路径转给应试专项，或让应试专项下一棒直接读 `回执/P-200/p209-interface-adapter/` 下的 `下一站-P209对接条.md`；两处都指向本协作台。');
  lines.push('- 本文件是快照，不是 P-209 正式状态/验收；正式依据仍是 P-209 的状态、调度、回执与 P-200 的实测包。');
  lines.push('');
  return lines.join('\n');
}

export function buildCollab() {
  return { pkg, md: renderMarkdown(pkg) };
}

export function main() {
  const { pkg: built, md } = buildCollab();
  const jsonText = JSON.stringify(built, null, 2) + '\n';
  const mdText = md.endsWith('\n') ? md : md + '\n';
  fs.writeFileSync(path.join(here, JSON_NAME), jsonText, 'utf8');
  fs.writeFileSync(path.join(here, MD_NAME), mdText, 'utf8');
  console.log(`WROTE ${JSON_NAME} (${Buffer.byteLength(jsonText)} bytes)`);
  console.log(`WROTE ${MD_NAME} (${Buffer.byteLength(mdText)} bytes)`);
  console.log(`SNAPSHOT p209Conversion=${built.p209Snapshot.questionConversion.totals.allNormalized} methods=${built.p209Snapshot.methodLibraryOverlapWithP206.p209MethodLibraryTotal} exact=${built.p209Snapshot.methodLibraryOverlapWithP206.exactNameMatches} substr=${built.p209Snapshot.methodLibraryOverlapWithP206.substringCandidateMatches} examCandidate=${built.p209Snapshot.examKnowledgeProbe.itemsWithAnyNameSubstringCandidate}/${built.p209Snapshot.examKnowledgeProbe.examItems} supply=${built.p200MethodSupplySnapshot.result}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
