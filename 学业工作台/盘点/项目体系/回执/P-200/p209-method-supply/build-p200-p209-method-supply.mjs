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

export const SCHEMA = 'shouzhong/p200/p209-method-supply/v0.1';
const DATE = '2026-12-30';
const JSON_NAME = '20261230-P200-P209方法卡素材供给包.json';
const MD_NAME = '20261230-P200-P209方法卡素材供给包.md';

const P200_METHOD_PATH = '回执/P-200/p209-method-interop/20261230-P200-P209做题方法论接口包.json';
const P209_CONV_PATH = '回执/P-209/题库转化/converted-questions.json';
const P209_METHOD_LIB_PATH = '回执/P-209/题库转化/method-tool-library.json';
const P209_V7_CARDS_PATH = '回执/P-209/隔离试跑/v7-做题方法论/data/method-cards-math.json';
const P209_METHOD_MASTER_PATH = '回执/P-209/20261230-做题方法论总纲-v0.1.md';
const P209_CONV_LEDGER_PATH = '回执/P-209/20261230-已有试卷题目转化总账.md';

const p200Method = readJson(P200_METHOD_PATH);
const p206 = p200Method.p206MethodIndex;
const converted = readJson(P209_CONV_PATH);
const convItems = Array.isArray(converted) ? converted : converted.items || [];
const examItems = convItems.filter((x) => x.library === 'exam-paper');
const methodLib = readJson(P209_METHOD_LIB_PATH);
const v7Doc = readJson(P209_V7_CARDS_PATH);
const v7Cards = v7Doc.cards || [];
const v7Title = v7Doc.title || '';
const methodMasterText = readText(P209_METHOD_MASTER_PATH);
const convLedgerText = readText(P209_CONV_LEDGER_PATH);

const SUBJECT_ORDER = [
  { code: 'SX', name: '数学', note: 'P-206 76 卡、knowledge 命中 8/19 题；v7 已有 9 张深卡，余 10 题待补；工具四选一与干扰反馈 P-206 不供。' },
  { code: 'WL', name: '物理', note: 'P-206 363 卡（六科最多）、命中 13/14 题（31 条候选）；但 14 题答案 pending-verification 且无深卡，须先核答案再写卡。' },
  { code: 'HX', name: '化学', note: 'P-206 仅 15 卡、命中 2/19 题（2 条候选）；导引方法名 72，但 P-206 考法内容供给缺口大。' },
  { code: 'SW', name: '生物', note: 'P-206 251 卡、命中 19/26 题（27 条候选）；无导引方法名，可把 P-206 卡名当候选种子（全部待核）。' },
  { code: 'YW', name: '语文', note: 'P-206 46 卡、knowledge 子串命中 0/23 题（卡名偏方法/文体，knowledge 是内容主题）；无导引方法名，46 卡名可当候选种子（待核）。' },
  { code: 'YY', name: '英语', note: 'P-206 68 卡、knowledge 子串命中 0/67 题（卡名偏方法，knowledge 是语篇主题）；导引方法名 67；需按总纲五类模板卡铺开。' }
];
const subjNameByCode = Object.fromEntries(SUBJECT_ORDER.map((s) => [s.code, s.name]));
const codeByName = Object.fromEntries(SUBJECT_ORDER.map((s) => [s.name, s.code]));

const p206BySubject = new Map();
for (const c of p206) {
  if (!p206BySubject.has(c.subject)) p206BySubject.set(c.subject, []);
  p206BySubject.get(c.subject).push(c);
}

const candidateCards = new Map();
const questionSupplies = [];
let withCandidate = 0;
let withoutCandidate = 0;
let totalLinks = 0;
let multiCandidate = 0;
let lowPrecisionLinks = 0;
const bySubjectCode = {};

for (const s of SUBJECT_ORDER) {
  const items = examItems.filter((x) => x.subjectCode === s.code);
  const kinds = {};
  for (const x of items) kinds[x.kind] = (kinds[x.kind] || 0) + 1;
  bySubjectCode[s.code] = { examQuestions: items.length, kinds };
}

for (const x of examItems) {
  const subject = x.subject || subjNameByCode[x.subjectCode];
  const recs = p206BySubject.get(subject) || [];
  const knowledge = String(x.knowledge || '').trim();
  const matched = knowledge
    ? recs.filter((r) => r.name && r.name.length >= 2 && knowledge.includes(r.name))
    : [];
  const candidates = matched.map((r) => {
    const lowPrecisionRisk = r.name.length <= 3;
    if (lowPrecisionRisk) lowPrecisionLinks += 1;
    if (!candidateCards.has(r.cardId)) {
      candidateCards.set(r.cardId, {
        cardId: r.cardId,
        methodId: r.methodId,
        name: r.name,
        subject: r.subject,
        boardId: r.boardId,
        angles: r.angles,
        steps: r.steps,
        template: r.template,
        templateParts: r.templateParts,
        pitfalls: r.pitfalls,
        motherQuestions: r.motherQuestions,
        examples: r.examples,
        reviewStatus: r.reviewStatus,
        sourceFile: r.sourceFile,
        sourceAnchor: r.sourceAnchor,
        missingReasons: r.missingReasons || {}
      });
    }
    return {
      cardId: r.cardId,
      name: r.name,
      matchType: 'knowledge_contains_card_name',
      nameLength: r.name.length,
      lowPrecisionRisk,
      accepted: false,
      reviewStatus: r.reviewStatus
    };
  });
  if (candidates.length > 0) {
    withCandidate += 1;
    totalLinks += candidates.length;
    if (candidates.length > 1) multiCandidate += 1;
  } else {
    withoutCandidate += 1;
  }
  questionSupplies.push({
    id: x.id,
    subjectCode: x.subjectCode,
    subject,
    year: x.year,
    kind: x.kind,
    type: x.type,
    knowledge,
    answerStatus: x.answerStatus,
    canAutoGrade: x.canAutoGrade,
    canPractice: x.canPractice,
    hasSolution: x.hasSolution,
    score: x.score,
    methodologyStatus: x.methodologyStatus,
    candidateCount: candidates.length,
    candidates,
    noCandidateNote: candidates.length === 0
      ? 'knowledge 中无同科 P-206 卡名子串命中；不得自动挂卡，待 P-209 逐题人工判断或等 P-401 题级映射。'
      : null
  });
}
questionSupplies.sort((a, b) => a.id.localeCompare(b.id));

const cardList = [...candidateCards.values()].sort((a, b) => a.cardId.localeCompare(b.cardId));

const subjectBoard = SUBJECT_ORDER.map((s) => {
  const items = examItems.filter((x) => x.subjectCode === s.code);
  const supplies = questionSupplies.filter((q) => q.subjectCode === s.code);
  const hit = supplies.filter((q) => q.candidateCount > 0);
  const links = hit.reduce((n, q) => n + q.candidateCount, 0);
  const distinct = new Set(hit.flatMap((q) => q.candidates.map((c) => c.cardId)));
  const lowRisk = hit.reduce((n, q) => n + q.candidates.filter((c) => c.lowPrecisionRisk).length, 0);
  const recs = p206BySubject.get(s.name) || [];
  const uniqueNames = new Set(recs.map((r) => r.name));
  const guideCount = (methodLib.methods || []).filter((m) => m.subjectCode === s.code || m.subject === s.name).length;
  const deep = v7Cards.filter((c) => String(c.questionId || '').includes(`-${s.code}-`)).length;
  const note = s.code === 'SX'
    ? `P-206 76 卡、knowledge 命中 8/19 题；v7 快照 ${deep} 张深卡，余 ${items.length - deep} 题待补；工具四选一与干扰反馈 P-206 不供。`
    : s.note;
  return {
    subjectCode: s.code,
    subject: s.name,
    examQuestions: items.length,
    kinds: bySubjectCode[s.code].kinds,
    p206Cards: recs.length,
    p206UniqueNames: uniqueNames.size,
    guideMethodNames: guideCount,
    deepCards: deep,
    deepCardGap: items.length - deep,
    candidateHitQuestions: hit.length,
    candidateLinkCount: links,
    distinctCandidateCards: distinct.size,
    lowPrecisionRiskLinks: lowRisk,
    noCandidateQuestions: items.length - hit.length,
    candidateCoverage: `${hit.length}/${items.length}`,
    note
  };
});

const nameSeedsBySubject = SUBJECT_ORDER.map((s) => {
  const recs = (p206BySubject.get(s.name) || []).slice().sort((a, b) => a.cardId.localeCompare(b.cardId));
  return {
    subjectCode: s.code,
    subject: s.name,
    count: recs.length,
    accepted: false,
    names: recs.map((r) => ({ cardId: r.cardId, name: r.name, reviewStatus: r.reviewStatus }))
  };
});

const p206ReviewStatus = p206.reduce((acc, c) => {
  const k = c.reviewStatus || '未标';
  acc[k] = (acc[k] || 0) + 1;
  return acc;
}, {});

const v7ShapeCards = v7Cards.map((c) => {
  const issues = [];
  const shortLen = Array.from(String(c.short || '')).length;
  if (!c.id) issues.push({ field: 'id', severity: 'error', rule: '非空', observed: '' });
  if (!c.questionId) issues.push({ field: 'questionId', severity: 'error', rule: '非空', observed: '' });
  if (shortLen > 8) issues.push({ field: 'short', severity: 'warn', rule: '≤8 字', observed: `${shortLen} 字：${c.short}` });
  if (!Array.isArray(c.firstLook) || c.firstLook.length < 3 || c.firstLook.some((x) => !String(x || '').trim())) issues.push({ field: 'firstLook', severity: 'error', rule: '≥3 条非空', observed: Array.isArray(c.firstLook) ? c.firstLook.length : 0 });
  if (!c.tool || !String(c.tool.name || '').trim() || !String(c.tool.family || '').trim()) issues.push({ field: 'tool', severity: 'error', rule: 'name/family 非空', observed: JSON.stringify(c.tool || null) });
  if (!Array.isArray(c.toolChoices) || c.toolChoices.length !== 4) {
    issues.push({ field: 'toolChoices', severity: 'error', rule: '恰 4 项', observed: Array.isArray(c.toolChoices) ? c.toolChoices.length : 0 });
  } else {
    const correct = c.toolChoices.filter((x) => x.correct);
    if (correct.length !== 1) issues.push({ field: 'toolChoices.correct', severity: 'error', rule: '恰 1 项正确', observed: correct.length });
    if (correct.length === 1 && c.tool && correct[0].name !== c.tool.name) issues.push({ field: 'toolChoices.correct.name', severity: 'error', rule: '与 tool.name 一致', observed: `${correct[0].name} != ${c.tool && c.tool.name}` });
    if (c.toolChoices.some((x) => !String(x.feedback || '').trim())) issues.push({ field: 'toolChoices.feedback', severity: 'error', rule: '每项非空', observed: '' });
    if (new Set(c.toolChoices.map((x) => x.name)).size !== 4) issues.push({ field: 'toolChoices.name', severity: 'error', rule: '4 项名称互异', observed: new Set(c.toolChoices.map((x) => x.name)).size });
  }
  if (!Array.isArray(c.thinking) || c.thinking.length < 3 || c.thinking.some((x) => !String(x || '').trim())) issues.push({ field: 'thinking', severity: 'error', rule: '≥3 步非空', observed: Array.isArray(c.thinking) ? c.thinking.length : 0 });
  if (!c.answer || !String(c.answer.form || '').trim() || !String(c.answer.check || '').trim()) issues.push({ field: 'answer', severity: 'error', rule: 'form/check 非空', observed: JSON.stringify(c.answer || null) });
  if (!Array.isArray(c.pitfalls) || c.pitfalls.length < 2 || c.pitfalls.some((x) => !String(x || '').trim())) issues.push({ field: 'pitfalls', severity: 'error', rule: '≥2 条非空', observed: Array.isArray(c.pitfalls) ? c.pitfalls.length : 0 });
  if (!String(c.reviewStatus || '').trim()) issues.push({ field: 'reviewStatus', severity: 'error', rule: 'v0.2 溯源字段非空', observed: String(c.reviewStatus || '') });
  if (!Array.isArray(c.sourceRefs) || c.sourceRefs.length === 0 || c.sourceRefs.some((r) => !r || !String(r.kind || '').trim() || !String(r.ref || '').trim())) issues.push({ field: 'sourceRefs', severity: 'error', rule: 'v0.2 溯源数组 ≥1 条且 kind/ref 非空', observed: Array.isArray(c.sourceRefs) ? c.sourceRefs.length : 0 });
  return {
    cardId: c.id,
    questionId: c.questionId,
    short: c.short,
    shortLength: shortLen,
    fullyConforming: issues.length === 0,
    hardErrors: issues.filter((x) => x.severity === 'error').length,
    warnings: issues.filter((x) => x.severity === 'warn').length,
    issues
  };
});
const v7ShapeCheck = {
  source: meta(P209_V7_CARDS_PATH),
  title: v7Title,
  schema: v7Doc.schema || null,
  fields: v7Cards[0] ? Object.keys(v7Cards[0]) : [],
  standard: 'P-209《做题方法论总纲 v0.1》§5 方法卡数据规范 + P-209 v7 schema v0.2 新增字段（reviewStatus/sourceRefs）',
  scope: '只读检查 P-209 v7 方法卡（构建时快照）的字段形状与约束；不是 P-209 验收，不改 P-209 文件。',
  reviewStatusCounts: v7Cards.reduce((acc, c) => { const k = c.reviewStatus || '（缺）'; acc[k] = (acc[k] || 0) + 1; return acc; }, {}),
  sourceRefsTotal: v7Cards.reduce((n, c) => n + (Array.isArray(c.sourceRefs) ? c.sourceRefs.length : 0), 0),
  totalCards: v7ShapeCards.length,
  fullyConformingCards: v7ShapeCards.filter((c) => c.fullyConforming).length,
  cardsWithHardErrors: v7ShapeCards.filter((c) => c.hardErrors > 0).length,
  cardsWithWarnings: v7ShapeCards.filter((c) => c.hardErrors === 0 && c.warnings > 0).length,
  warningSummary: v7ShapeCards.flatMap((c) => c.issues.filter((x) => x.severity === 'warn').map((x) => ({ cardId: c.cardId, ...x }))),
  cards: v7ShapeCards,
  note: '形状检查只覆盖总纲 §5 的字段/数量约束，不判断方法内容对错、不替代 P-209 的 build/verify 与验收。'
};

const summary = {
  examQuestions: examItems.length,
  examBySubject: Object.fromEntries(SUBJECT_ORDER.map((s) => [s.code, bySubjectCode[s.code].examQuestions])),
  examWithCandidate: withCandidate,
  examWithoutCandidate: withoutCandidate,
  candidateLinks: totalLinks,
  multiCandidateQuestions: multiCandidate,
  distinctCandidateCards: cardList.length,
  lowPrecisionRiskLinks: lowPrecisionLinks,
  higherPrecisionLinks: totalLinks - lowPrecisionLinks,
  acceptedMappings: 0,
  p206CardsTotal: p206.length,
  p206ReviewStatus,
  p206CardNameSeeds: nameSeedsBySubject.reduce((n, x) => n + x.count, 0),
  p206CardNameSeedsBySubject: Object.fromEntries(nameSeedsBySubject.map((x) => [x.subjectCode, x.count])),
  p209DeepCardsTotal: v7Cards.length,
  deepCardsBySubject: Object.fromEntries(SUBJECT_ORDER.map((s) => [s.code, subjectBoard.find((b) => b.subjectCode === s.code).deepCards])),
  v7ShapeFullyConforming: v7ShapeCheck.fullyConformingCards,
  v7ShapeWarnings: v7ShapeCheck.cardsWithWarnings,
  v7ShapeHardErrors: v7ShapeCheck.cardsWithHardErrors,
  methodLibraryTotal: (methodLib.methods || []).length,
  methodLibraryBySubject: (methodLib.methods || []).reduce((acc, m) => {
    const k = m.subjectCode || codeByName[m.subject] || m.subject;
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {})
};

const fieldCrosswalk = {
  note: '按 P-209《做题方法论总纲 v0.1》四关与 §5 方法卡字段逐项标注 P-200 可供给素材与不可代写部分；P-200 建议，不是 P-209 正式契约。',
  gates: [
    {
      gate: '① 判据（先看什么判据）',
      v01Fields: ['short（短名）', 'firstLook[]'],
      p200Materials: ['P-206 angles（考察角度，2 条左右）', 'P-206 pitfalls（易错点）', 'exam-chain skill preconditions / traps（仅示例）'],
      p200CandidateUse: 'angles/pitfalls 可作「先看什么」的候选提示；short 可由 knowledge 关键词提炼候选短名。',
      p200CannotSupply: '本题问法、否定词、对象范围、出口形态、题位时间都必须读原题干；firstLook 约束 ≥3 条，不能把知识卡通用角度直接当逐题判据。',
      fillOwner: 'P-209 逐题人工'
    },
    {
      gate: '② 工具（用什么工具、为什么不用别的）',
      v01Fields: ['tool{name,family}', 'toolChoices[]（4 选 1，恰 1 正确，3 个干扰项带反馈）'],
      p200Materials: ['P-206 cardId/name（知识卡名，可作候选名种子）', 'P-206 steps/template', 'P-209 方法工具库 283 方法名（P-209 自有）', 'p206CardNameSeeds（本包 819 个六科卡名候选，全部待核）'],
      p200CandidateUse: '卡名可作为工具/方法命名的候选种子；语文/生物无导引方法名时可用于补齐候选清单（须人工筛选，很多卡名是概念而非工具，如「二糖」）。',
      p200CannotSupply: 'P-206 没有四选一工具设计、没有干扰项反馈、没有 L0—L3 工具分层；不能自动决定本题正确工具。',
      fillOwner: 'P-209 逐题人工'
    },
    {
      gate: '③ 思考（怎么想）',
      v01Fields: ['thinking[]（≥3 步，每步有依据）'],
      p200Materials: ['P-206 steps[]（3 步左右，812/825 有）', 'P-206 template / templateParts', 'P-206 motherQuestions / examples（633/825 有）'],
      p200CandidateUse: 'steps/template 可作思考链骨架候选；motherQuestions/examples 可帮认题型。',
      p200CannotSupply: 'P-206 是知识卡级通用步骤，不是某道真题的个性化推理链；缺 steps 的 13 条无通用步骤可给。',
      fillOwner: 'P-209 逐题人工'
    },
    {
      gate: '④ 作答（怎么答、怎么验）',
      v01Fields: ['answer{form,check}', 'pitfalls[]（≥2 条）'],
      p200Materials: ['P-209 题卡 answer/solution/kind/type', 'P-206 pitfalls', 'P-206 motherQuestions/examples（仅参考）', '总纲 §2.4 题型作答表'],
      p200CandidateUse: '按 kind 给出作答形态候选：choice→选项字母+逐项核对；multi→选项集合+逐项判断；fill→最终值/表达式+单位/区间/多解；subjective→设—列—解—验—答分步书写。pitfalls 可作候选易错。',
      p200CannotSupply: '每题答案、检查点、步骤分要求需 P-209 对答案与解析核写；P-206 不供评分细则与检验式。',
      fillOwner: 'P-209 逐题人工'
    }
  ],
  kindAnswerFormHints: {
    choice: { form: '选项字母', check: '题号/选项行对齐；先看「正确/不正确」；可在选项旁写关键中间值' },
    multi: { form: '选项集合', check: '逐个选项独立判对错；不漏选/错选；按高考多选规则核对' },
    fill: { form: '最终值/表达式（化简到最简）', check: '单位、区间/集合形式、端点开闭、定义域、多解是否写全' },
    subjective: { form: '分步书写：设—列—解—验—答', check: '关键公式原式、步骤分点、结论句；概率题检查概率和为 1' }
  },
  schemaAdditionsCandidate: [
    {
      field: 'reviewStatus',
      suggestion: '待核 | 已核（与 P-206 的 reviewStatus 词表对齐）',
      why: 'v0.1 schema 目前无审核状态字段；P-206 素材与候选映射全部为待核，方法卡若无来源状态会被误读成已核。'
    },
    {
      field: 'sourceRefs',
      suggestion: '数组，每项含 type（p206-card / exam-chain / p209-guide-method / p209-question / human-authored）、id、sourceAnchor、reviewStatus',
      why: '保证 firstLook/thinking/pitfalls 等字段能回溯到具体 P-206 卡或人工撰写，防止候选素材被当作已确认题级映射。'
    }
  ],
  contractNote: 'P-209 v0.1 总纲 §5 已列 8 个基础字段（id/questionId、short、firstLook、tool、toolChoices、thinking、answer、pitfalls）；是否采用上述 2 个增补字段由 P-209 决定，P-200 不替 P-209 定契约。'
};

const sourceSnapshot = {
  note: '快照哈希仅用于标注本轮读取版本，不作硬 pin（P-209 仍在推进，实时文件可能已变）。',
  files: [
    meta(P200_METHOD_PATH),
    meta(P209_CONV_PATH),
    meta(P209_METHOD_LIB_PATH),
    meta(P209_V7_CARDS_PATH),
    meta(P209_METHOD_MASTER_PATH),
    meta(P209_CONV_LEDGER_PATH)
  ],
  p209MethodologyMaster: {
    path: P209_METHOD_MASTER_PATH,
    title: methodMasterText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
    version: 'v0.1',
    gates: ['判据', '工具', '思考', '作答'],
    sections: methodMasterText.split(/\r?\n/).filter((l) => /^##\s+/.test(l)).map((l) => l.replace(/^##\s+/, '').trim())
  },
  p209ConversionLedger: {
    path: P209_CONV_LEDGER_PATH,
    title: convLedgerText.split(/\r?\n/)[0].replace(/^#\s*/, ''),
    observedAt: '2026-12-30 20:36（Asia/Shanghai）'
  }
};

const pkg = {
  schema: SCHEMA,
  date: DATE,
  title: '2026-12-30 P-200→P-209 方法卡素材供给包（P-206 候选素材，不并表）',
  observationWindow: '2026-12-30 20:36 起；v7 方法卡为构建时快照（P-209 仍在扩充，实时文件可能已变）',
  boundary: {
    p209Write: false,
    p200WriteOnly: '回执/P-200/p209-method-supply/',
    acceptedMappings: 0,
    candidateOnly: true,
    note: '只读 P-209 题库转化/v7/总纲/总账；本包所有 P-206 候选链接、子串命中、卡名种子均为候选（accepted:false，reviewStatus=待核），不是题级方法挂载、不是 P-209 正式方法卡、不是验收。'
  },
  summary,
  subjectBoard,
  questionSupplies,
  p206CandidateCards: cardList,
  p206CandidateCardCount: cardList.length,
  p206CardNameSeeds: {
    note: '六科 P-206 卡名候选种子（819 条；不含 6 条未分科），全部 reviewStatus=待核、accepted:false。很多卡名是知识概念/考法名而非可执行工具名（如「二糖」「细胞」），不能直接当工具库，须 P-209 人工筛选/改写。',
    bySubject: nameSeedsBySubject
  },
  v7ShapeCheck,
  fieldCrosswalk,
  sourceSnapshot,
  useStepsForP209: [
    '按题号查 questionSupplies：有 candidateCount>0 先看 candidates 对应 p206CandidateCards 的 angles/steps/pitfalls 作为候选；candidateCount=0 时禁用邻近卡硬配。',
    '按总纲 v0.1 四关逐题人工写卡：firstLook 必须从原题干提炼问法/条件/出口；toolChoices 四个选项与干扰反馈由 P-209 自写；thinking 不能直接粘贴 P-206 通用步骤；answer.form/check 按 kind 与题卡答案核写。',
    '若采用 P-206 候选素材，建议在方法卡加 reviewStatus 与 sourceRefs（见 fieldCrosswalk.schemaAdditionsCandidate），以保留来源与待核状态。',
    '语文/生物无导引方法名：可从 p206CardNameSeeds 的 46/251 个卡名里人工筛选候选工具名，但概念词不等于工具，不能自动灌入方法工具库。',
    '物理 14 题答案仍 pending-verification：先核答案与缺图，再写深卡；候选命中 13/14 不代表可写卡。',
    'C 级 666 条仍可用 0、暂定候选 26；本包不把它们纳入候选。'
  ],
  openQuestionsForP209: [
    'Q4 续：总纲 v0.1 §5 已固定 8 个方法卡字段；是否接受 p209/method-card/v0.1 作为正式草案？是否采纳 reviewStatus/sourceRefs 两项溯源字段？',
    'Q2 续：168 道 exam-paper 的 methodologyStatus 推进词表与顺序由 P-209 定；本包只供候选素材，不回写状态。',
    'Q3 续：283 方法名逐条候选表已给出 2 同名/18 子串候选；本包另给 819 个卡名种子；是否需要 P-200 按科导出 CSV 供人工勾选？',
    'Q1 续：隔离样板接 P-200 适配器的自检结果仍未回传；P-200 不催验收、不写 P-209。',
    '语文/生物 0 个导引方法名：是否把 P-206 卡名种子作为候选来源之一，由 P-209 人工筛出 L1/L2 工具名？'
  ]
};

const lowRiskBySubject = Object.fromEntries(SUBJECT_ORDER.map((s) => [s.code, subjectBoard.find((b) => b.subjectCode === s.code).lowPrecisionRiskLinks]));

function renderMarkdown(p) {
  const s = p.summary;
  const lines = [];
  lines.push('# 2026-12-30 P-200→P-209 方法卡素材供给包（候选，不并表）');
  lines.push('');
  lines.push('> **观察窗**：2026-12-30 20:36 起；v7 方法卡为构建时快照（P-209 仍在扩充，实时文件可能已变）。**定性**：本包只读消费 P-209《做题方法论总纲 v0.1》《已有试卷题目转化总账》和 P-206 825 卡；所有候选链接 `accepted:false`、`reviewStatus=待核`、**已确认映射 0**。本包所有候选链接不是题级方法挂载、不是 P-209 正式方法卡、不是验收。P-200 不写 P-209、不做 P-209 验收。');
  lines.push('');
  lines.push('## 1. 一页结论');
  lines.push('');
  lines.push(`- 2026/2025 湖北真题 **${s.examQuestions} 道**（数学 ${s.examBySubject.SX} / 物理 ${s.examBySubject.WL} / 化学 ${s.examBySubject.HX} / 生物 ${s.examBySubject.SW} / 语文 ${s.examBySubject.YW} / 英语 ${s.examBySubject.YY}）；全部 \`methodologyStatus=pending-deep-card\`、\`methodName=null\`（P-209 20:30 口径）。`);
  lines.push(`- 用 \`knowledge\` 与同科 P-206 卡名做子串探针：**${s.examWithCandidate}/${s.examQuestions} 题有候选（${s.candidateLinks} 条候选链接，${s.multiCandidateQuestions} 题多候选，${s.distinctCandidateCards} 张不同 P-206 卡）**；${s.examWithoutCandidate} 题无候选；**已确认 0**。`);
  lines.push(`- 其中短名（≤3 字）低精度风险链接 **${s.lowPrecisionRiskLinks} 条**（如「细胞」「体液」「转录」「器官」），较长名链接仅 ${s.higherPrecisionLinks} 条；全部只作提示，不能直接当本题方法。`);
  lines.push(`- P-209 v7 方法卡快照：**${s.p209DeepCardsTotal} 张**（全为数学，schema \`p209/method-card/v0.1\`，源标题「${p.v7ShapeCheck.title}」）；按 19 道数学真题计尚缺 ${p.subjectBoard.find((b) => b.subjectCode === 'SX').deepCardGap} 题；其余 5 科 0 深卡。`);
  lines.push(`- 对 v7 方法卡按总纲 §5 做只读形状检查：**${s.v7ShapeFullyConforming}/${s.p209DeepCardsTotal} 张完全符合**、${s.v7ShapeWarnings} 张有非硬性告警（硬字段错误 ${s.v7ShapeHardErrors}）；只是只读提示，不是 P-209 验收。`);
  if (p.v7ShapeCheck.warningSummary.length > 0) {
    lines.push(`  - 告警：${p.v7ShapeCheck.warningSummary.map((w) => `\`${w.cardId}\` \`${w.field}\` ${w.observed}（规则 ${w.rule}）`).join('；')}。`);
  }
  lines.push(`- v7 schema：\`${p.v7ShapeCheck.schema}\`；字段：${p.v7ShapeCheck.fields.map((x) => `\`${x}\``).join(' / ')}；reviewStatus 分布：${Object.entries(p.v7ShapeCheck.reviewStatusCounts).map(([k, v]) => `${k} ${v}`).join('、')}；sourceRefs 共 ${p.v7ShapeCheck.sourceRefsTotal} 条（每卡 ≥1 条）。`);
  lines.push(`- P-206 素材：**${s.p206CardsTotal} 卡**（全部 \`reviewStatus=待核\`）；六科卡名候选种子 **${s.p206CardNameSeeds} 条**（数学 76 / 物理 363 / 化学 15 / 生物 251 / 语文 46 / 英语 68；不含 6 条未分科）。`);
  lines.push(`- P-209 方法工具库：**${s.methodLibraryTotal} 方法名**（化学 72 / 数学 72 / 物理 72 / 英语 67；语文、生物 0）；与 P-206 卡名仅 2 同名、18 子串候选、0 确认（见 \`p209-collab\`）。`);
  lines.push('');
  lines.push('## 2. 六科供给板（P-206 素材 vs 真题缺口）');
  lines.push('');
  lines.push('| 学科 | 真题 | 题型分布 | P-206 卡 | 导引方法名 | 深卡 | 深卡缺口 | knowledge 候选命中 | 候选链接 | 低精度风险链接 | P-206 供给判断 |');
  lines.push('|---|---:|---|---:|---:|---:|---:|---|---:|---:|---|');
  for (const b of p.subjectBoard) {
    const kinds = Object.entries(b.kinds).map(([k, v]) => `${k} ${v}`).join(' / ');
    lines.push(`| ${b.subject} | ${b.examQuestions} | ${kinds} | ${b.p206Cards} | ${b.guideMethodNames} | ${b.deepCards} | ${b.deepCardGap} | ${b.candidateCoverage} | ${b.candidateLinkCount} | ${b.lowPrecisionRiskLinks} | ${b.note} |`);
  }
  lines.push('');
  lines.push('## 3. 42 道有候选的真题（逐题候选，全部 accepted:false）');
  lines.push('');
  lines.push('| 题号 | 学科 | knowledge | P-206 候选卡（cardId 名称；*为 ≤3 字低精度风险） |');
  lines.push('|---|---|---|---|');
  for (const q of p.questionSupplies.filter((x) => x.candidateCount > 0)) {
    const cands = q.candidates.map((c) => `${c.cardId} ${c.name}${c.lowPrecisionRisk ? '*' : ''}`).join('；');
    lines.push(`| ${q.id} | ${q.subject} | ${q.knowledge.replace(/\|/g, '/')} | ${cands} |`);
  }
  lines.push('');
  lines.push(`> 其余 ${s.examWithoutCandidate} 题无候选：语文 23、英语 67、数学 11、化学 17、生物 7、物理 1（按学科无候选数：${p.subjectBoard.map((b) => `${b.subject} ${b.noCandidateQuestions}`).join('、')}）。完整逐题清单见 JSON \`questionSupplies\`。`);
  lines.push('');
  lines.push('## 4. 给 P-209 的四关素材对照（按总纲 v0.1）');
  lines.push('');
  lines.push('| 关 | v0.1 字段 | P-200 可给素材 | 可作候选 | P-200 不能代写 | 填写方 |');
  lines.push('|---|---|---|---|---|---|');
  for (const g of p.fieldCrosswalk.gates) {
    lines.push(`| ${g.gate} | ${g.v01Fields.join('；')} | ${g.p200Materials.join('；')} | ${g.p200CandidateUse} | ${g.p200CannotSupply} | ${g.fillOwner} |`);
  }
  lines.push('');
  lines.push('**按题型的作答形态候选（来自总纲 §2.4，P-200 按 `kind` 对齐）：**');
  lines.push('');
  lines.push('| kind | answer.form 候选 | answer.check 候选 |');
  lines.push('|---|---|---|');
  for (const [k, v] of Object.entries(p.fieldCrosswalk.kindAnswerFormHints)) {
    lines.push(`| ${k} | ${v.form} | ${v.check} |`);
  }
  lines.push('');
  lines.push('**建议 P-209 v0.1 schema 增补的两项溯源字段（P-200 建议，不是契约）：**');
  lines.push('');
  for (const a of p.fieldCrosswalk.schemaAdditionsCandidate) {
    lines.push(`- \`${a.field}\`：${a.suggestion} — ${a.why}`);
  }
  lines.push('');
  lines.push('## 5. 语文/生物无导引方法名：P-206 卡名种子（候选）');
  lines.push('');
  lines.push('| 学科 | 卡名种子数 | 前 12 个示例（全部待核，很多是概念不是工具） |');
  lines.push('|---|---:|---|');
  for (const x of p.p206CardNameSeeds.bySubject) {
    lines.push(`| ${x.subject} | ${x.count} | ${x.names.slice(0, 12).map((n) => `${n.name}（${n.cardId}）`).join('、')} |`);
  }
  lines.push('');
  lines.push('## 6. 给 P-209 的使用顺序（只读）');
  lines.push('');
  p.useStepsForP209.forEach((x, i) => lines.push(`${i + 1}. ${x}`));
  lines.push('');
  lines.push(`## 7. 对 P-209 v7 ${p.v7ShapeCheck.totalCards} 张方法卡的形状只读检查（按总纲 v0.1 §5）`);
  lines.push('');
  lines.push(`- 依据：\`${p.v7ShapeCheck.source.path}\`（sha256 \`${p.v7ShapeCheck.source.sha256}\`）；${p.v7ShapeCheck.scope}`);
  lines.push(`- 形状结果：${p.v7ShapeCheck.totalCards} 张卡，**${p.v7ShapeCheck.fullyConformingCards} 张完全符合**；硬字段错误卡 ${p.v7ShapeCheck.cardsWithHardErrors} 张；只有非硬性告警卡 ${p.v7ShapeCheck.cardsWithWarnings} 张。`);
  if (p.v7ShapeCheck.warningSummary.length > 0) {
    for (const w of p.v7ShapeCheck.warningSummary) lines.push(`  - 告警：\`${w.cardId}\` 字段 \`${w.field}\` 规则「${w.rule}」，实测 ${w.observed}`);
  }
  lines.push('- 已检查项：id/questionId 非空、short ≤8 字、firstLook ≥3 条、tool{name,family}、toolChoices 恰 4 项且恰 1 项正确且与 tool.name 一致且反馈非空、thinking ≥3 步、answer{form,check} 非空、pitfalls ≥2 条、reviewStatus 非空、sourceRefs ≥1 条且 kind/ref 非空。');
  lines.push(`- 结论：硬字段错误 ${p.v7ShapeCheck.cardsWithHardErrors} 张；非硬性告警 ${p.v7ShapeCheck.cardsWithWarnings} 张；schema=${p.v7ShapeCheck.schema}、19 张均已带 reviewStatus/sourceRefs（P-200 早先建议的两项溯源字段已在 P-209 v0.2 出现）。P-200 不修改 P-209 文件、不做验收。`);
  lines.push('');
  lines.push('## 8. 查询方式');
  lines.push('');
  lines.push('- `node 学业工作台/盘点/项目体系/回执/P-200/p209-method-supply/lookup-p200-p209-method-supply.mjs --stats`');
  lines.push('- `node .../lookup-p200-p209-method-supply.mjs --question GK2026-SX-03`（单题候选 + 对应 P-206 卡素材）');
  lines.push('- `node .../lookup-p200-p209-method-supply.mjs --subject 生物`（学科供给板 + 有候选题清单）');
  lines.push('- `node .../lookup-p200-p209-method-supply.mjs --card SW-GN-130`（单卡素材 + 关联真题）');
  lines.push('- `node .../lookup-p200-p209-method-supply.mjs --names 语文`（卡名种子清单）');
  lines.push('- `node .../lookup-p200-p209-method-supply.mjs --shape`（v7 9 卡形状只读检查结果）');
  lines.push('- 观察补充（20:54 构建时快照）：P-209 v7 已升 schema `p209/method-card/v0.2`（19 题方法卡，试跑 v0.4），19 张 short 全部 ≤8 字，并新增 `reviewStatus`（19 张 draft）与 `sourceRefs`（19 张×2 条）；P-209 自己的 build checks 增 `eachShortAtMost8`/`eachHasReviewStatus`/`eachHasSourceRefs` 全 true，evidence 18/18 PASS。时间上晚于 P-200 20:37 建议；P-200 只记快照，不宣称因果或验收。');
  lines.push('- 回执/状态：本包只读；P-209 的改法写回 P-209 自己的回执；P-200 不回写 P-209 文件。');
  lines.push('');
  lines.push('## 9. 源快照与边界');
  lines.push('');
  for (const f of p.sourceSnapshot.files) {
    lines.push(`- \`${f.path}\`：${f.bytes} B，sha256 \`${f.sha256}\``);
  }
  lines.push('');
  lines.push('> 快照不硬 pin（P-209 仍在推进）。本包不修改任何 P-209 文件，也不改 P-200 既有的接口应答/适配器/方法索引；它是新增的候选素材层。');
  lines.push('');
  lines.push('## 10. 待 P-209 回传/确认');
  lines.push('');
  for (const q of p.openQuestionsForP209) lines.push(`- ${q}`);
  lines.push('');
  lines.push('## 11. 开源借鉴卡');
  lines.push('');
  lines.push('- 本轮未引入外部仓库/代码；只读项目内 P-206 825 卡、P-209 题库转化/v7/总纲/总账；未复制外部题库。');
  lines.push('- 许可：仅项目自产数据；方法卡 v0.1 规范归 P-209 应试专项。');
  lines.push('');
  return lines.join('\n');
}

export function buildSupply() {
  return { pkg, md: renderMarkdown(pkg) };
}

export function main() {
  const { pkg: built, md } = buildSupply();
  const jsonText = JSON.stringify(built, null, 2) + '\n';
  const mdText = md.endsWith('\n') ? md : md + '\n';
  fs.writeFileSync(path.join(here, JSON_NAME), jsonText, 'utf8');
  fs.writeFileSync(path.join(here, MD_NAME), mdText, 'utf8');
  console.log(`WROTE ${JSON_NAME} (${Buffer.byteLength(jsonText)} bytes)`);
  console.log(`WROTE ${MD_NAME} (${Buffer.byteLength(mdText)} bytes)`);
  console.log(`SUMMARY exam=${built.summary.examQuestions} withCandidate=${built.summary.examWithCandidate} links=${built.summary.candidateLinks} distinctCards=${built.summary.distinctCandidateCards} noCandidate=${built.summary.examWithoutCandidate} lowPrecisionLinks=${built.summary.lowPrecisionRiskLinks}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
