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

export const SCHEMA = 'shouzhong/p200/p209-method-interop/v0.1';
const DATE = '2026-12-30';
const JSON_NAME = '20261230-P200-P209做题方法论接口包.json';
const MD_NAME = '20261230-P200-P209做题方法论接口说明.md';

const stripBom = (s) => s.replace(/^\uFEFF/, '');
const listJsonFiles = (relDir) => fs.readdirSync(abs(relDir)).filter((n) => n.endsWith('.json')).sort().map((n) => `${relDir}/${n}`);

const sourceSpecs = [
  { path: 'content/knowledge/exam-structured/meta.json', role: 'P-206 考法结构化清单' },
  { path: 'content/knowledge/exam-structured/schema.v0.2.json', role: 'P-206 考法字段定义' },
  { path: 'content/knowledge/exam-structured/YW.json', role: 'P-206 语文分片' },
  { path: 'content/knowledge/exam-structured/SX.json', role: 'P-206 数学分片' },
  { path: 'content/knowledge/exam-structured/YY.json', role: 'P-206 英语分片' },
  { path: 'content/knowledge/exam-structured/WL.json', role: 'P-206 物理分片' },
  { path: 'content/knowledge/exam-structured/HX.json', role: 'P-206 化学分片' },
  { path: 'content/knowledge/exam-structured/SW.json', role: 'P-206 生物分片' },
  { path: 'content/knowledge/exam-structured/unassigned.json', role: 'P-206 未分科分片' },
  { path: 'content/schemas/exam-chain.schema.json', role: '应试链 schema（exam-chain/v1）' },
  ...listJsonFiles('content/exam/skills').map((p) => ({ path: p, role: '应试链技能示例（K-SK）' })),
  ...listJsonFiles('content/exam/paths').map((p) => ({ path: p, role: '应试链路径示例（K-PATH）' })),
  ...listJsonFiles('content/exam/intents').map((p) => ({ path: p, role: '应试链出题意图示例（X-INTENT）' }))
];

const p209EvidenceSnapshotSpecs = [
  { path: '回执/P-209/隔离试跑/v6-真实闭环/questions.json', role: 'P-209 隔离样板 v6 题目数据（只读探针，快照）' },
  { path: '回执/P-209/隔离试跑/v6-真实闭环/README.md', role: 'P-209 隔离样板说明（接口草约，快照）' },
  { path: '回执/P-209/20261230-六科应试覆盖与缺口账.md', role: 'P-209 六科覆盖与缺口账（163 题口径，快照）' }
];

const sourcePins = sourceSpecs.map((s) => ({
  path: s.path,
  role: s.role,
  bytes: fs.statSync(abs(s.path)).size,
  sha256: sha256(s.path)
}));
const p209EvidenceSnapshot = p209EvidenceSnapshotSpecs.map((s) => ({
  path: s.path,
  role: s.role,
  bytes: fs.statSync(abs(s.path)).size,
  sha256: sha256(s.path),
  note: '构建时快照；P-209 正在推进，实时文件可能已变，本项不作硬 pin'
}));

const meta = readJson('content/knowledge/exam-structured/meta.json');
const subjectFiles = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned'];
const subjectFileCounts = {};
const allRecords = [];
for (const code of subjectFiles) {
  const rel = `content/knowledge/exam-structured/${code}.json`;
  const j = readJson(rel);
  const recs = Array.isArray(j.records) ? j.records : [];
  subjectFileCounts[code] = recs.length;
  for (const r of recs) allRecords.push(r);
}

const sliceTexts = (arr) => (Array.isArray(arr) ? arr.map((x) => (typeof x === 'string' ? x : x && typeof x.text === 'string' ? x.text : '')).filter(Boolean) : []);
const reasonKeys = ['stepsMissingReason', 'pitfallsMissingReason', 'motherQuestionsMissingReason', 'examplesMissingReason'];
const compactRecords = allRecords.map((r) => {
  const f = r.fields || {};
  const missingReasons = {};
  for (const k of reasonKeys) {
    if (typeof f[k] === 'string' && f[k].length > 0) missingReasons[k] = f[k];
  }
  return {
    methodId: r.id,
    cardId: r.cardId,
    name: r.name,
    subject: r.subject,
    boardId: r.boardId,
    angles: sliceTexts(f.angles),
    steps: sliceTexts(f.steps),
    template: f.template && typeof f.template.text === 'string' ? f.template.text : null,
    templateParts: f.template && Array.isArray(f.template.parts) ? f.template.parts.slice() : [],
    pitfalls: sliceTexts(f.pitfalls),
    motherQuestions: sliceTexts(f.motherQuestions),
    examples: sliceTexts(f.examples),
    reviewStatus: r.reviewStatus,
    sourceFile: r.source && r.source.file ? r.source.file : null,
    sourceAnchor: r.source && r.source.anchor ? r.source.anchor : null,
    missingReasons
  };
});

const countBy = (items, fn) => {
  const out = {};
  for (const item of items) {
    const k = fn(item);
    out[k] = (out[k] || 0) + 1;
  }
  return out;
};
const fieldCoverage = {
  angles: compactRecords.filter((r) => r.angles.length > 0).length,
  steps: compactRecords.filter((r) => r.steps.length > 0).length,
  template: compactRecords.filter((r) => Boolean(r.template)).length,
  pitfalls: compactRecords.filter((r) => r.pitfalls.length > 0).length,
  motherQuestions: compactRecords.filter((r) => r.motherQuestions.length > 0).length,
  examples: compactRecords.filter((r) => r.examples.length > 0).length
};
const missingReasonCounts = {};
for (const k of reasonKeys) missingReasonCounts[k] = compactRecords.filter((r) => Boolean(r.missingReasons[k])).length;

const chainSchema = readJson('content/schemas/exam-chain.schema.json');
const chainFileGroups = [
  ['skills', listJsonFiles('content/exam/skills')],
  ['paths', listJsonFiles('content/exam/paths')],
  ['intents', listJsonFiles('content/exam/intents')]
];
const chainRecords = { skills: [], paths: [], intents: [] };
for (const [group, files] of chainFileGroups) {
  for (const f of files) {
    const obj = readJson(f);
    if (group === 'skills') {
      chainRecords.skills.push({
        skillId: obj.skillId,
        title: obj.title,
        subject: obj.subject,
        skillType: obj.skillType,
        boardRefs: obj.boardRefs || [],
        preconditions: obj.preconditions || [],
        goal: obj.goal,
        steps: obj.steps || [],
        failureModes: obj.failureModes || [],
        examples: obj.examples || [],
        relatedPaths: obj.relatedPaths || [],
        source: obj.source,
        status: obj.status,
        version: obj.version,
        file: f
      });
    } else if (group === 'paths') {
      chainRecords.paths.push({
        pathId: obj.pathId,
        title: obj.title,
        subject: obj.subject,
        questionType: obj.questionType,
        boardRefs: obj.boardRefs || [],
        skills: obj.skills || [],
        status: obj.status,
        version: obj.version,
        file: f
      });
    } else {
      chainRecords.intents.push({
        intentId: obj.intentId,
        questionId: obj.questionId,
        testedSkills: obj.testedSkills || [],
        traps: obj.traps || [],
        difficulty: obj.difficulty,
        dim: obj.dim,
        variantOf: obj.variantOf ?? null,
        note: obj.note,
        status: obj.status,
        version: obj.version,
        file: f
      });
    }
  }
}

const qdata = readJson('回执/P-209/隔离试跑/v6-真实闭环/questions.json');
const mathRecords = compactRecords.filter((r) => r.subject === '数学');
const probeQuestions = (qdata.questions || []).map((q) => {
  const knowledge = String(q.knowledge || '');
  const candidates = mathRecords
    .filter((r) => typeof r.name === 'string' && r.name.length >= 2 && knowledge.includes(r.name))
    .map((r) => ({ cardId: r.cardId, methodId: r.methodId, name: r.name }));
  return {
    questionId: q.id,
    n: q.n,
    kind: q.kind,
    knowledge,
    scoringMode: q.scoringMode,
    verifiedSkillRefs: [],
    nameSubstringCandidates: candidates,
    candidatesAccepted: false,
    note: candidates.length
      ? '仅名称子串包含，属于候选提示；未经 P-401/人工确认，不得写成正式题级映射'
      : '无名称候选；不得凭关键词强行匹配'
  };
});
const candidateHitQuestions = probeQuestions.filter((q) => q.nameSubstringCandidates.length > 0).length;
const coverageAccountText = stripBom(readText('回执/P-209/20261230-六科应试覆盖与缺口账.md'));
const bankTotalFromReceipt = /163\s*题/.test(coverageAccountText) ? 163 : null;

const sampleCard = compactRecords.find((r) => r.cardId === 'SX-GN-030') || null;

const conceptMapping = [
  {
    id: 'M1',
    p209Need: '先看什么判据（考什么、从哪切入、哪里会错）',
    p206Fields: ['angles（考察角度）', 'pitfalls（易错）'],
    examChainFields: ['preconditions（前置条件）', 'traps（出题陷阱）'],
    fit: '部分可用：P-206 825 条全部有 angles/pitfalls，但 reviewStatus 全为待核；exam-chain 只有 1 题示例，不能当全量规则库'
  },
  {
    id: 'M2',
    p209Need: '用什么工具或方法（思维方法、解题步骤、方法选择）',
    p206Fields: ['steps（解题步骤）', 'template（步骤模板）'],
    examChainFields: ['skillType（thinking/method）', 'goal', 'K-PATH.skills[].order/skillRef/input/output'],
    fit: '形状契合但规模不足：P-206 812 条有 steps/template；exam-chain 只有 2 个示例技能和 1 条示例路径；无“多方法择一”的决策树'
  },
  {
    id: 'M3',
    p209Need: '怎么想、怎么答（推理链与作答表达）',
    p206Fields: ['steps[]', 'motherQuestions（母题）', 'examples（示例）', 'template.text'],
    examChainFields: ['steps[]', 'examples[].note', 'X-INTENT.note'],
    fit: '部分可用：P-206 母题 825、示例 633；exam-chain 仅示例；主观题评分细则/答题模板仍缺，不能由 P-206 补造'
  },
  {
    id: 'M4',
    p209Need: '题目 → 方法/技能/工具挂载（信息检索入口）',
    p206Fields: ['cardId（知识卡）', 'boardId（板块）'],
    examChainFields: ['X-INTENT.questionId → testedSkills[] → K-PATH'],
    fit: '缺：P-206 是知识卡级，不是真题级；exam-chain 只覆盖 1 个示例 questionId；P-209 v6 9 道数学题已验证题级映射 0 个、163 题整库未挂载；须 P-401 正式映射或 P-209 自建题级标注'
  },
  {
    id: 'M5',
    p209Need: '判分、错因、回炉（与方法层联动）',
    p206Fields: [],
    examChainFields: [],
    fit: '不在方法层：使用 P-200 的 p209-interface-response 与 p209-interface-adapter；P-203 E04/E05 未实施前不写正式存储'
  }
];

const suggestedMethodCardDraft = {
  note: '建议草案，不是正式契约；字段名供 P-209 定义做题方法论条目时参考，不写 content/应用',
  shape: {
    methodId: 'string（P-209 自定，如 M-SX-...）',
    questionId: 'string（P-209 真题号，如 GK2026-SX-03）',
    methodType: 'method | thinking',
    criteria: ['先看什么：题型/条件/设问判据（可引 P-206 angles、exam-chain preconditions）'],
    tools: ['选什么工具/方法（可引 skillType、K-PATH.skills）'],
    steps: ['怎么想/怎么答的步骤（可引 P-206 steps）'],
    pitfalls: ['易错/边界（可引 P-206 pitfalls、X-INTENT.traps）'],
    answerTemplate: '作答模板（暂缺，需逐题/逐类核）',
    sourceRefs: ['P206-EXAM-xxxx 或 K-SK-xxxx（只读引用；reviewStatus=待核 须保留）']
  }
};

const pkg = {
  schema: SCHEMA,
  project: 'P-200',
  date: DATE,
  title: 'P-200→P-209 做题方法论只读接口资源包',
  boundary: {
    writeScope: '回执/P-200/p209-method-interop/',
    p209Write: false,
    p206ReadOnly: true,
    contentReadOnly: true,
    status: '只读参考包：不是正式题级映射，不是 P-401 题关系，不是 P-206 复审结论，不改 content/应用/法/D 盘，不写 P-209 状态/回执/产品'
  },
  currentP209DirectionObserved: {
    observedAt: '2026-12-30 20:22–20:26（Asia/Shanghai）',
    source: '应试专项会话只读观察（非正式回执；以磁盘接力入口/调度/回执为准）',
    summary: '先把已有试卷题目转化好，之后可再上网找题；重点是做题方法论：先看什么判据、用什么工具或方法、怎么想怎么答，思维方法也属于做题工具。'
  },
  sourcePins,
  p209EvidenceSnapshot,
  summary: {
    p206ExamStructured: {
      schema: meta.schema,
      version: meta.version,
      totalRecords: compactRecords.length,
      metaTotalRecords: meta.totalRecords,
      subjectFileCounts,
      bySubject: countBy(compactRecords, (r) => r.subject),
      fieldCoverage,
      missingReasonCounts,
      reviewStatuses: countBy(compactRecords, (r) => r.reviewStatus || '未标'),
      sourceHashesUnchanged: meta.sourceHashesUnchanged ?? null,
      caveat: '知识卡级考法结构化（825/1686 卡），不是真题库；reviewStatus 全为待核；不得当作六科应试覆盖或正式题级映射'
    },
    examChain: {
      schemaId: chainSchema.$id || 'exam-chain/v1',
      counts: {
        skills: chainRecords.skills.length,
        paths: chainRecords.paths.length,
        intents: chainRecords.intents.length
      },
      requiredFields: {
        skill: (chainSchema.$defs && chainSchema.$defs.skill && chainSchema.$defs.skill.required) || [],
        path: (chainSchema.$defs && chainSchema.$defs.path && chainSchema.$defs.path.required) || [],
        intent: (chainSchema.$defs && chainSchema.$defs.intent && chainSchema.$defs.intent.required) || []
      },
      statuses: countBy(
        [...chainRecords.skills.map((x) => x.status), ...chainRecords.paths.map((x) => x.status), ...chainRecords.intents.map((x) => x.status)],
        (x) => x
      ),
      questionIds: [...new Set(chainRecords.intents.map((x) => x.questionId))],
      caveat: '只有 1 个示例题（QJ-SX-FX-031-37）的 2 技能/1 路径/1 意图，是字段形状参考，不是全量方法库'
    },
    p209QuestionProbe: {
      source: '回执/P-209/隔离试跑/v6-真实闭环/questions.json',
      questionCount: probeQuestions.length,
      bankTotalFromReceipt,
      verifiedQuestionSkillMappings: 0,
      candidateOnlyHitQuestions: candidateHitQuestions,
      caveat: '按 knowledge 名称子串探针只用于证伪/提示；candidatesAccepted 全为 false，不自动挂载'
    }
  },
  conceptMapping,
  suggestedMethodCardDraft,
  lookupExamples: [
    {
      purpose: '按知识卡号查方法卡',
      command: 'node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --cardId SX-GN-030'
    },
    {
      purpose: '按学科+关键词查候选',
      command: 'node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --subject 数学 --keyword 交集 --limit 5'
    },
    {
      purpose: '查看 9 道数学题探针（候选均未确认）',
      command: 'node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --question GK2026-SX-03'
    }
  ],
  p206MethodIndex: compactRecords,
  examChainExamples: chainRecords,
  questionProbe: probeQuestions,
  sampleCard
};

function renderMarkdown(p) {
  const s = p.summary;
  const lines = [];
  lines.push('# 2026-12-30 P-200→P-209 做题方法论接口资源包');
  lines.push('');
  lines.push('> **边界**：本目录是 P-200 在只读边界内为 P-209 独立应试专项整理的**做题方法论参考资源索引**。只读 `content/knowledge/exam-structured/`、`content/exam/` 与 P-209 隔离样板；只写 `回执/P-200/p209-method-interop/`。不是正式题级映射、不是 P-401 题关系、不是 P-206 复审结论，不写 P-209/P-203/P-204/P-201/content/应用/契约。');
  lines.push('');
  lines.push('## 1. 背景（对接观察）');
  lines.push('');
  lines.push(`- 只读观察时间：${p.currentP209DirectionObserved.observedAt}；来源：${p.currentP209DirectionObserved.source}。`);
  lines.push(`- 观察到的当前方向：${p.currentP209DirectionObserved.summary}`);
  lines.push('- P-200 的落点：把现有可用的「考法/方法/判据」字段盘清楚、给出字段挂接建议、明确缺什么，供 P-209 做题目转化与做题方法论时直接取用；不替 P-209 写产品、不替 P-206/P-401 造题级映射。');
  lines.push('');
  lines.push('## 2. 现有方法资源总账');
  lines.push('');
  lines.push('| 资源 | 位置 | 规模 | 可用字段 | 状态 | 能做什么 / 不能做什么 |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  lines.push(`| P-206 考法结构化 | \`content/knowledge/exam-structured/\` | ${s.p206ExamStructured.totalRecords} 条知识卡（数学${s.p206ExamStructured.bySubject['数学']} / 物理${s.p206ExamStructured.bySubject['物理']} / 生物${s.p206ExamStructured.bySubject['生物']} / 英语${s.p206ExamStructured.bySubject['英语']} / 语文${s.p206ExamStructured.bySubject['语文']} / 化学${s.p206ExamStructured.bySubject['化学']} / 未分科${s.p206ExamStructured.bySubject['未分科']}） | angles ${s.p206ExamStructured.fieldCoverage.angles}、steps ${s.p206ExamStructured.fieldCoverage.steps}、template ${s.p206ExamStructured.fieldCoverage.template}、pitfalls ${s.p206ExamStructured.fieldCoverage.pitfalls}、motherQuestions ${s.p206ExamStructured.fieldCoverage.motherQuestions}、examples ${s.p206ExamStructured.fieldCoverage.examples} | reviewStatus 全为 \`待核\` | 可做方法卡**参考/候选**；不是真题库，不是六科应试覆盖，不是正式题级映射 |`);
  lines.push(`| 应试链 exam-chain | \`content/exam/{skills,paths,intents}\` | skills ${s.examChain.counts.skills} / paths ${s.examChain.counts.paths} / intents ${s.examChain.counts.intents}（仅示例题 ${s.examChain.questionIds.join('、')}） | \`preconditions/goal/steps/failureModes\`、\`K-PATH.skills[]\`、\`X-INTENT.testedSkills/traps\` | 全为 \`example\` | 可做「判据/工具/路径」字段形状参考；规模只有 1 题示例，不是全量库 |`);
  lines.push('| P-203/P-204 接口 | `回执/P-200/p209-interface-response/`、`p209-interface-adapter/` | 应答单 2 条应答、适配器自检 28/28、checker 41/41 | `quiz_attempt` 事件、`relearnTask`、todayPlan 投影 | 参考适配器 | 负责判分/回炉联动，不属方法层；P-203 E04/E05 未实施前不写正式存储 |');
  lines.push('');
  lines.push('## 3. 做题方法论需求 → 现成字段映射（建议草案）');
  lines.push('');
  lines.push('| P-209 需求 | P-206 可用字段 | exam-chain 可用字段 | 结论与缺口 |');
  lines.push('| --- | --- | --- | --- |');
  for (const m of p.conceptMapping) {
    lines.push(`| ${m.p209Need} | ${m.p206Fields.length ? m.p206Fields.join('、') : '—'} | ${m.examChainFields.length ? m.examChainFields.join('、') : '—'} | ${m.fit} |`);
  }
  lines.push('');
  lines.push('### 建议的方法条目形状（草案，非正式契约）');
  lines.push('');
  lines.push('```json');
  lines.push(JSON.stringify(p.suggestedMethodCardDraft.shape, null, 2));
  lines.push('```');
  lines.push('');
  lines.push('## 4. 样例：数学《交集运算》（P206-EXAM-0267 / SX-GN-030）');
  lines.push('');
  if (p.sampleCard) {
    lines.push(`- 考察角度（angles）：${p.sampleCard.angles.length} 条——${p.sampleCard.angles.map((x) => `「${x}」`).join('；')}`);
    lines.push(`- 解题步骤（steps）：${p.sampleCard.steps.length} 条——${p.sampleCard.steps.map((x) => `「${x}」`).join(' → ')}`);
    lines.push(`- 步骤模板（template.text）：${p.sampleCard.template}`);
    lines.push(`- 易错（pitfalls）：${p.sampleCard.pitfalls.length} 条——${p.sampleCard.pitfalls.map((x) => `「${x}」`).join('；')}`);
    lines.push(`- 母题（motherQuestions）：${p.sampleCard.motherQuestions.map((x) => `「${x}」`).join('；')}`);
    lines.push(`- 审核状态：${p.sampleCard.reviewStatus}（须保留，不得升格为已核）`);
  } else {
    lines.push('- 未找到 SX-GN-030，请检查源数据。');
  }
  lines.push('');
  lines.push('## 5. 题级探针：9 道 v6 数学题（只证伪，不硬配）');
  lines.push('');
  lines.push(`- 结果：${s.p209QuestionProbe.questionCount} 道题中，已确认题级映射 **${s.p209QuestionProbe.verifiedQuestionSkillMappings}** 个；名称子串候选命中 ${s.p209QuestionProbe.candidateOnlyHitQuestions} 道，全部 \`candidatesAccepted:false\`。`);
  lines.push('- 结论：P-206 不能按名称直接挂到 P-209 真题；例如「集合运算与三角函数求值」只包含通用词「函数」，命中的 `SX-GN-006 函数` 不是可靠题级映射。要挂题必须由 P-401 正式映射或 P-209 逐题人工/规则标注。');
  lines.push('');
  lines.push('| 题号 | knowledge | 名称子串候选（未确认） |');
  lines.push('| --- | --- | --- |');
  for (const q of p.questionProbe) {
    const c = q.nameSubstringCandidates.length ? q.nameSubstringCandidates.map((x) => `${x.cardId} ${x.name}`).join('、') : '—';
    lines.push(`| ${q.questionId} | ${q.knowledge} | ${c} |`);
  }
  lines.push('');
  lines.push('## 6. 使用方式（只读查询，不写盘）');
  lines.push('');
  lines.push('```powershell');
  lines.push('node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --stats');
  lines.push('node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --cardId SX-GN-030');
  lines.push('node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --subject 数学 --keyword 交集 --limit 5');
  lines.push('node 学业工作台/盘点/项目体系/回执/P-200/p209-method-interop/lookup-p200-p209-method.mjs --question GK2026-SX-03');
  lines.push('```');
  lines.push('');
  lines.push('## 7. 明确没做什么 / 留给 P-209');
  lines.push('');
  lines.push('- 没有新增/修改任何 P-209 题目、方法数据或 UI；没有改 `content/`、`学业工作台/应用/`、契约、`项目总表.json`。');
  lines.push('- 没有把 P-206 的 825 条知识卡算作 P-209 六科真题覆盖或方法覆盖率；没有替 P-401 给题级映射。');
  lines.push('- 没有补造「做题工具选择决策树」「主观题评分细则」「答题模板」；这些需要在 P-209 方法论层逐题/逐类建，P-206 只在有原文切片时提供候选片段。');
  lines.push('- 下一步请 P-209 在隔离样板中：① 用适配器把 `quiz_attempt`/`reviewTask` 自检跑通并回传结果；② 若采用本方法索引，在题目/方法数据中保留 `cardId`、`methodId`、`reviewStatus=待核` 和来源；③ 回传方法论条目字段草案与缺口，P-200 再更新接口应答与适配器。');
  lines.push('');
  return lines.join('\n');
}

export function buildPackage() {
  return { pkg, md: renderMarkdown(pkg) };
}

export function main() {
  const { pkg: built, md } = buildPackage();
  const jsonText = JSON.stringify(built, null, 2) + '\n';
  const mdText = md.endsWith('\n') ? md : md + '\n';
  fs.writeFileSync(path.join(here, JSON_NAME), jsonText, 'utf8');
  fs.writeFileSync(path.join(here, MD_NAME), mdText, 'utf8');
  console.log(`WROTE ${JSON_NAME} (${Buffer.byteLength(jsonText)} bytes, ${built.p206MethodIndex.length} method cards)`);
  console.log(`WROTE ${MD_NAME} (${Buffer.byteLength(mdText)} bytes)`);
  console.log(`SUMMARY p206=${built.summary.p206ExamStructured.totalRecords} examChain=${built.summary.examChain.counts.skills}/${built.summary.examChain.counts.paths}/${built.summary.examChain.counts.intents} probe=${built.summary.p209QuestionProbe.questionCount} verifiedMappings=${built.summary.p209QuestionProbe.verifiedQuestionSkillMappings}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
