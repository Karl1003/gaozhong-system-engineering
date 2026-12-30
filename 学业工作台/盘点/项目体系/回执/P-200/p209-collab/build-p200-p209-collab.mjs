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

export const SCHEMA = 'shouzhong/p200/p209-collab/v0.1';
const DATE = '2026-12-30';
const JSON_NAME = '20261230-P200-P209对接协作台.json';
const MD_NAME = '20261230-P200-P209对接协作台.md';

const p200Method = readJson('回执/P-200/p209-method-interop/20261230-P200-P209做题方法论接口包.json');
const p206 = p200Method.p206MethodIndex;

const state209 = readJson('状态/P-209.json');
const dispatchText = readText('调度/P-209.md');
const convReportPath = '回执/P-209/题库转化/conversion-report.json';
const methodLibPath = '回执/P-209/题库转化/method-tool-library.json';
const questionsPath = '回执/P-209/题库转化/converted-questions.json';
const v7CardsPath = '回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
const v7ReportPath = '回执/P-209/隔离试跑/v7-做题方法论/build-report.json';
const convReport = readJson(convReportPath);
const methodLib = readJson(methodLibPath);
const converted = readJson(questionsPath);
const convItems = Array.isArray(converted) ? converted : converted.items || [];
const examItems = convItems.filter((x) => x.library === 'exam-paper');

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

const subjMap = { SX: '数学', SW: '生物', YW: '语文', YY: '英语', WL: '物理', HX: '化学', UNK: '未分科' };
let examWithCandidate = 0;
const examCandidateSamples = [];
const examNoKnowledge = [];
for (const x of examItems) {
  const k = String(x.knowledge || '').trim();
  if (!k) {
    examNoKnowledge.push(x.id);
    continue;
  }
  const recs = p206.filter((r) => r.subject === subjMap[x.subjectCode]);
  const cands = recs.filter((r) => r.name.length >= 2 && k.includes(r.name));
  if (cands.length > 0) {
    examWithCandidate += 1;
    if (examCandidateSamples.length < 8) {
      examCandidateSamples.push({
        id: x.id,
        subjectCode: x.subjectCode,
        knowledge: k,
        candidates: cands.slice(0, 3).map((r) => ({ cardId: r.cardId, name: r.name })),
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

const v7Cards = fs.existsSync(abs(v7CardsPath)) ? readJson(v7CardsPath) : null;
const v7Report = fs.existsSync(abs(v7ReportPath)) ? readJson(v7ReportPath) : null;
const v7CardList = v7Cards && Array.isArray(v7Cards.cards) ? v7Cards.cards : [];
const v7Methodology = v7Cards
  ? {
      snapshotNote: '快照；P-209 正在推进，实时文件可能已变，不作硬 pin',
      sourceFiles: [meta(v7CardsPath), meta(v7ReportPath)],
      schema: v7Cards.schema,
      title: v7Cards.title,
      cardCount: v7CardList.length,
      questionIds: v7CardList.map((c) => c.questionId),
      totalToolChoices: v7CardList.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0),
      cardFields: v7CardList[0] ? Object.keys(v7CardList[0]) : [],
      buildChecks: v7Report && v7Report.checks ? v7Report.checks : null,
      fieldMapping: [
        {
          v7Field: 'firstLook[]（先看什么判据/条件/出口）',
          p200Available: 'P-206 angles（考察角度）+ pitfalls（易错）；exam-chain preconditions + X-INTENT.traps',
          gap: 'P-206 为知识卡级、全待核；v7 逐题的“出口/选项特征”是 P-209 自有，不可由 P-206 直接生成'
        },
        {
          v7Field: 'tool{name,family} + toolChoices[]（选什么工具/干扰项反馈）',
          p200Available: 'P-206 steps/template；exam-chain skillType/ K-PATH.skills[]；P-209 方法工具库 283 方法名',
          gap: 'P-206 无“四个工具择一 + 每个干扰项反馈”；P-209 283 方法名与 P-206 仅 2 同名/18 子串候选；需 P-209 逐题写'
        },
        {
          v7Field: 'thinking[]（怎么想）',
          p200Available: 'P-206 steps[]/template；exam-chain steps[] + goal',
          gap: 'P-206 是知识卡通用步骤，不能直接当某道真题的个性化推理链；9 题探针 0 确认映射'
        },
        {
          v7Field: 'answer{form,check}（怎么答/怎么验）',
          p200Available: 'P-209 自身 answer/solution；P-206 motherQuestions/examples 仅作参考',
          gap: 'P-206 无逐题作答形式/检验式；主观题评分细则仍缺'
        },
        {
          v7Field: 'pitfalls[]（易错）',
          p200Available: 'P-206 pitfalls；exam-chain failureModes/traps',
          gap: '仅可作为候选提示；须逐题核对，不能照搬知识卡易错'
        },
        {
          v7Field: 'questionId（题级挂载）',
          p200Available: 'P-206 cardId/boardId（知识卡级）；exam-chain X-INTENT.questionId 仅 1 个示例',
          gap: 'P-206→真题题级映射 0 确认；P-401 题关系未给；v7 9 卡按 questionId 自建，方向正确但不可外推覆盖 163 题'
        }
      ]
    }
  : null;

const dispatchRuling = {
  hasInterfaceRuling: /总装接口裁决插记（2026-12-30 20:28/.test(dispatchText),
  nextOrder: [
    '① 修构建确定性并复验（build 两次 index.html/questions.json 哈希一致）',
    '② 按 P-200 协议改隔离样板接口草约并用适配器自检通过',
    '③ 数学 19 题整卷接入隔离样板（补齐 Q15/16/18/19 主观自评细则）',
    '④ 出可合入 v2-split 的最小补丁包（4 独立模块 + 总览/今日 1 张「今日应试」卡），未获验收前不覆盖正式 v2-split'
  ]
};

const pkg = {
  schema: SCHEMA,
  date: DATE,
  title: '2026-12-30 P-200 ↔ P-209 对接协作台（P-200 侧）',
  observationWindow: '2026-12-30 20:21–20:32（Asia/Shanghai）',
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
    questionConversion: {
      sourceFiles: [meta(convReportPath), meta(methodLibPath), meta(questionsPath)],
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
      examNoKnowledge: examNoKnowledge.length,
      itemsWithAnyNameSubstringCandidate: examWithCandidate,
      acceptedMappings: 0,
      samples: examCandidateSamples,
      note: '用 168 道 exam-paper 题的 knowledge 字段与同科 P-206 知识卡名做子串探针；只作候选提示，不是题级方法挂载。'
    }
  },
  p200Ready: [
    {
      id: 'R1',
      name: '接口需求应答单',
      md: '回执/P-200/p209-interface-response/20261230-P200-P209接口需求应答单.md',
      json: '回执/P-200/p209-interface-response/20261230-P200-P209接口需求应答单.json',
      check: '回执/P-200/p209-interface-response/check-p200-p209-interface-response.mjs',
      result: 'checker PASS 85/85',
      purpose: '逐字段应答 P-209→P-203 事件与 P-209→P-204 回炉草约（A-01—A-07、B-01—B-06）'
    },
    {
      id: 'R2',
      name: '接口适配参考器',
      md: '回执/P-200/p209-interface-adapter/P209接口适配说明.md',
      adapter: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs',
      selftest: '回执/P-200/p209-interface-adapter/selftest-p209-adapter.mjs',
      check: '回执/P-200/p209-interface-adapter/check-p200-p209-adapter.mjs',
      result: 'selftest PASS 28/28；checker PASS 41/41',
      purpose: 'adaptAttemptToP203 / validateP203Event / groupWrongQuestionsByUnit / toP204RelearnTask / toP201TodayPlanItem / projectP209ReviewTask'
    },
    {
      id: 'R3',
      name: '做题方法论只读接口包',
      md: '回执/P-200/p209-method-interop/20261230-P200-P209做题方法论接口说明.md',
      json: '回执/P-200/p209-method-interop/20261230-P200-P209做题方法论接口包.json',
      lookup: '回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs',
      check: '回执/P-200/p209-method-interop/check-p200-p209-method-interop.mjs',
      result: 'checker PASS 34/34',
      purpose: 'P-206 825 方法卡（angles/steps/template/pitfalls/motherQuestions/examples，全待核）+ exam-chain 示例 schema（2 技能/1 路径/1 意图）+ 9 题探针 0 确认映射'
    }
  ],
  p209NextActions: [
    {
      id: 'N1',
      priority: 1,
      action: '先修构建确定性并复验（总装 20:28 插记第一件）',
      detail: '隔离试跑 v6 的 build.mjs 不把 new Date() 写进嵌入数据；连续 build 两次核对 index.html/questions.json 哈希一致，重跑 verify.mjs 后更新回执哈希。P-200 不写 P-209 文件。'
    },
    {
      id: 'N2',
      priority: 2,
      action: '按 P-200 协议改接口草约并用适配器自检',
      detail: '复制/调用 p209-interface-adapter/adapter-p209-interface.mjs：顶层 evidenceMode→refs.evidenceMode=auto，at→ts，补信封 id/sessionId/value.mode/result，题关系由 context.questionRelations 注入；reviewTask 只留本地 UI 层，经 projectP209ReviewTask 按 unitId 拆 P-204 任务 + P-201 投影。'
    },
    {
      id: 'N3',
      priority: 3,
      action: '题目转化与方法论层并行推进时，用方法接口包做交叉参考但不并表',
      detail: 'P-209 已有 2738 条归一化题目、283 个方法名（导引例题，4 科），并于 20:32 产出 v7 做题方法论隔离样板（9 张方法卡，schema p209/method-card/v0.1，每卡 firstLook/tool/toolChoices/thinking/answer/pitfalls）；168 道 exam-paper 的 methodName 均空、methodologyStatus 均 pending-deep-card。P-206 方法卡 825（全待核）与其仅 2 个同名、18 个子串候选；只能作为参考/候选，须保留 reviewStatus=待核与来源，题级挂载需 P-401 或 P-209 自建人工标注。'
    },
    {
      id: 'N4',
      priority: 4,
      action: '整卷接入后出最小补丁包（4 模块 + 今日应试卡）并按科复制',
      detail: '数学 19 题补齐主观自评细则；正式合入前不覆盖 v2-split、不改应用/content；化学→生物→英语→语文→物理（先核答案）顺序不变；825 条知识卡不计入六科真题覆盖。'
    }
  ],
  requestsFromP200ToP209: [
    {
      id: 'Q1',
      request: '回传隔离样板接适配器的自检结果：命令、exit code、通过数、适配字段、被拒原因（如有）',
      where: 'P-209 回执/README 第四节或新回执，P-200 只读消费'
    },
    {
      id: 'Q2',
      request: '回传 168 道 exam-paper 题的题级方法挂载计划：methodologyStatus 由 pending-deep-card 如何推进、methodName 打算如何取值、需要 P-200/P-206/P-401 提供什么',
      where: 'P-209 回执或题库转化报告'
    },
    {
      id: 'Q3',
      request: '确认 283 个 methodName 与 P-206 825 方法卡的对账口径：是否要 P-200 出逐条候选表（当前 2 同名/18 子串候选，全待核）',
      where: 'P-209 回执；若需要，P-200 在下一次对接中生成独立候选表（不写 P-209）'
    },
    {
      id: 'Q4',
      request: '确认 v7 的 p209/method-card/v0.1 是否作为做题方法论正式草案，并回传字段定稿/缺口（firstLook/tool/toolChoices/thinking/answer/pitfalls）；P-200 据此出 P-206 字段交叉填表建议并更新接口应答/适配器/矩阵 R12 证据',
      where: 'P-209 回执；P-200 不替 P-209 定正式契约'
    }
  ],
  p200Commitments: [
    'P-200 每次接力先只读应试专项会话与 P-209 最新状态/回执/题库转化目录，再更新本协作台快照。',
    'P-209 回传适配器自检或方法论 schema 后，P-200 更新 p209-interface-response / p209-interface-adapter / p209-method-interop 并在本目录回记。',
    'P-200 不写 P-209 状态/回执/产品，不做 P-209 验收；正式端到端 0/2 与矩阵 R12 仍按实证记录，不因协作台文件升级为 ready。',
    'P-200 的 825 方法卡全为待核、9 题探针 0 确认映射、168 题探针只证伪：不替 P-401 造题级映射，不把 P-206 当六科真题覆盖。'
  ],
  openGaps: [
    'P-203 E04/E05 未实施，refs.evidenceMode/refs.taskId/refs.nodeIds/value.gradedBy/value.answerRuleVersion/value.response 待 P-401/主线登记',
    'P-204 relearn-path 候选未合入应用主线；真实次日回炉未取到',
    'P-401 题级关系/题级方法映射未给；P-206 知识卡与 P-209 真题之间 verified mapping = 0',
    'P-209 正式 v2-split 合入真题 0 行/0 题；隔离样板 v6 9 题；数学 19 题整卷与最小补丁包待 P-209 下一棒',
    'P-209 题库转化 2738 条中 C 级 666 条可用 0、暂定候选 26；exam-paper 168 条 methodName 全空、methodologyStatus 全 pending-deep-card',
    'P-209 方法库 283 条仅覆盖化学/数学/物理/英语，语文/生物待补'
  ]
};

function renderMarkdown(p) {
  const s = p.p209Snapshot;
  const c = s.questionConversion;
  const o = s.methodLibraryOverlapWithP206;
  const e = s.examKnowledgeProbe;
  const lines = [];
  lines.push('# 2026-12-30 P-200 ↔ P-209 对接协作台（P-200 侧）');
  lines.push('');
  lines.push(`> **观察窗**：${p.observationWindow}。**边界**：P-200 不写 P-209 状态/回执/产品；${p.boundary.handshake}`);
  lines.push('');
  lines.push('## 1. P-209 当前快照（只读）');
  lines.push('');
  lines.push(`- 状态文件：updatedAt=\`${s.state.updatedAt}\`，updatedBy=\`${s.state.updatedBy}\`，status=\`${s.state.status}\`，lastReceipt=\`${s.state.lastReceipt}\`。`);
  lines.push('- 调度：`调度/P-209.md` 已含 **20:28 总装接口裁决插记**；首棒 A/C/D 受理、B 数学 9 题只按隔离样板受理；正式端到端仍 0/2。');
  lines.push('- 会话只读观察（非正式回执）：应试专项会话 20:21 起进行新一轮，方向为「先把已有试卷题目转化好，之后可再上网找题；重点做题方法论：先看什么判据、用什么工具或方法、怎么想怎么答」。');
  lines.push('- 20:30 已落盘 `回执/P-209/题库转化/`：');
  lines.push(`  - 归一化题目 ${c.totals.allNormalized} 条：${Object.entries(c.byLibrary).map(([k, v]) => `${k} ${v}`).join('、')}；`);
  lines.push(`  - 可自动判分 ${c.totals.contentCanAutoGrade}、可练习 ${c.totals.contentCanPractice}、C 级可用 ${c.totals.cLevelUsable}（暂定候选 ${c.totals.cLevelProvisionalCandidates}）；`);
  lines.push(`  - 方法工具库 ${c.methodTools.totalMethods} 条（${Object.entries(c.methodTools.bySubject).map(([k, v]) => `${k} ${v}`).join(' / ')}；语文/生物待补）；`);
  lines.push(`  - 168 道 exam-paper 中 \`methodName\` 非空 ${c.examMethodNameNonNull} 条，\`methodologyStatus\`：${Object.entries(c.examMethodologyStatus).map(([k, v]) => `${k} ${v}`).join('、')}。`);
  const v7 = s.v7Methodology;
  if (v7) {
    lines.push('');
    lines.push('### P-209 v7 做题方法论隔离样板（20:32–20:33 快照）');
    lines.push('');
    lines.push(`- schema：\`${v7.schema}\`；${v7.cardCount} 张方法卡（题号 ${v7.questionIds.join('、')}）；每卡 4 个工具选项（9 卡合计 ${v7.totalToolChoices} 条选工具反馈）；build checks：${v7.buildChecks ? Object.entries(v7.buildChecks).map(([k, val]) => `${k} ${val ? '✓' : '✗'}`).join('、') : '未取到'}。`);
    lines.push('- 字段与 P-200 现有资源的关系（P-200 侧判断，不代表 P-209 契约）：');
    lines.push('');
    lines.push('| v7 字段 | P-200 可借资源 | 缺口 |');
    lines.push('| --- | --- | --- |');
    for (const m of v7.fieldMapping) {
      lines.push(`| ${m.v7Field} | ${m.p200Available} | ${m.gap} |`);
    }
  }
  lines.push('');
  lines.push('### 方法层对账（P-209 283 方法名 vs P-206 825 方法卡）');
  lines.push('');
  lines.push(`- 同名：**${o.exactNameMatches}** 条（${o.exactMatches.map((x) => `${x.subject}「${x.methodName}」→ ${x.p206Cards.map((c2) => `${c2.cardId} ${c2.name}`).join('/')}`).join('；')}）。`);
  lines.push(`- 子串候选：**${o.substringCandidateMatches}** 条，全部 \`accepted:false\`（仅参考，不并表）。`);
  lines.push(`- 168 道 exam-paper 的 \`knowledge\` 对 P-206 知识卡名做子串探针：${e.itemsWithAnyNameSubstringCandidate}/${e.examItems} 题有候选、已确认映射 0；126 题无候选。`);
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
  lines.push('## 3. 给 P-209 的下一步对接顺序');
  lines.push('');
  for (const n of p.p209NextActions) {
    lines.push(`${n.priority}. **${n.action}** — ${n.detail}`);
  }
  lines.push('');
  lines.push('## 4. P-200 想向 P-209 要的回执（对接问题）');
  lines.push('');
  for (const q of p.requestsFromP200ToP209) {
    lines.push(`- **${q.id}**：${q.request}（${q.where}）`);
  }
  lines.push('');
  lines.push('## 5. P-200 的对接承诺');
  lines.push('');
  for (const c2 of p.p200Commitments) {
    lines.push(`- ${c2}`);
  }
  lines.push('');
  lines.push('## 6. 仍未闭合的缺口');
  lines.push('');
  for (const g of p.openGaps) {
    lines.push(`- ${g}`);
  }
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
  console.log(`SNAPSHOT p209Conversion=${built.p209Snapshot.questionConversion.totals.allNormalized} methods=${built.p209Snapshot.methodLibraryOverlapWithP206.p209MethodLibraryTotal} exact=${built.p209Snapshot.methodLibraryOverlapWithP206.exactNameMatches} substr=${built.p209Snapshot.methodLibraryOverlapWithP206.substringCandidateMatches} examCandidate=${built.p209Snapshot.examKnowledgeProbe.itemsWithAnyNameSubstringCandidate}/${built.p209Snapshot.examKnowledgeProbe.examItems}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
