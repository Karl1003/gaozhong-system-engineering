import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '../../../..');
const REPO = path.resolve(PROJECT, '../../..');
const P209 = path.join(PROJECT, '回执', 'P-209');
const LIB_PATH = path.join(P209, '隔离试跑', 'v19-应试判断逻辑库-v2.1', 'data', '应试判断逻辑库.json');
const PHYS_PATH = path.join(P209, '隔离试跑', '物理15题判断卡-v1', 'data', '物理15题判断卡-v1.json');
const MODELS_PATH = path.join(P209, '隔离试跑', 'v26-统一题目模型层', 'data', 'unified-model-cards.json');
const CURRICULUM_DIFF_PATH = path.join(P209, '数据采集', '20270101-课标2025对2020变化-v1', 'data', '课标2025对2020变化清单-v1.json');
const EXAM_ADVICE_DIFF_PATH = path.join(P209, '数据采集', '20270101-课标2025考试建议变化-v1', 'data', '考试建议变化-v1.json');
const TRIAL = path.join(P209, '隔离试跑');
const DATA_OUT = path.join(HERE, 'data');
const REPORT_OUT = path.join(HERE, 'reports');
const GENERATED_AT = '2026-12-31T21:21:10+08:00';
const VERSION = '1.0.0';

fs.mkdirSync(DATA_OUT, { recursive: true });
fs.mkdirSync(REPORT_OUT, { recursive: true });

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const sha256File = (p) => sha256(fs.readFileSync(p));
const rel = (p) => path.relative(REPO, p).replace(/\\/g, '/');
const writeJson = (p, obj) => {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n');
  return { path: rel(p), bytes: fs.statSync(p).size, sha256: sha256File(p) };
};
const sortedUnique = (arr) => [...new Set(arr)].sort((a, b) => String(a).localeCompare(String(b), 'zh-Hans-CN'));

const sourceLedger = [];
function track(p) {
  if (!fs.existsSync(p)) {
    sourceLedger.push({ path: rel(p), exists: false, bytes: null, sha256: null });
    return null;
  }
  const buf = fs.readFileSync(p);
  const info = { path: rel(p), exists: true, bytes: buf.length, sha256: sha256(buf) };
  sourceLedger.push(info);
  return info;
}

// ---------- 源数据 ----------
const libPath = LIB_PATH;
const physPath = PHYS_PATH;
const modelsPath = MODELS_PATH;
track(libPath);
track(physPath);
track(modelsPath);
const lib = readJson(libPath);
const phys = readJson(physPath);
const models = readJson(modelsPath);

// 合并口径：物理 v1.0.2 覆盖同名 CP-WL-01—04，并追加 CP-WL-05—07；题型卡按 id 去重，物理卡覆盖同 id。
const physCompositeIds = new Set(phys.compositeCards.map((c) => c.id));
const compositeCards = [
  ...lib.compositeCards.filter((c) => !physCompositeIds.has(c.id)),
  ...phys.compositeCards,
];
const typeMap = new Map();
for (const t of lib.typeCards) typeMap.set(t.id, t);
for (const t of phys.typeCards) typeMap.set(t.id, t);
const typeCards = [...typeMap.values()];
const questionCards = [...lib.questionCards, ...phys.questionCards];
const knowledgeCards = lib.knowledgeCards;
const modelCards = models.modelCards;
const allJudgmentCards = [...typeCards, ...knowledgeCards, ...compositeCards, ...questionCards];

const assert = (cond, msg) => {
  if (!cond) throw new Error('ASSERT: ' + msg);
};
assert(typeCards.length === 30, `typeCards merged expected 30, got ${typeCards.length}`);
assert(knowledgeCards.length === 825, `knowledgeCards expected 825, got ${knowledgeCards.length}`);
assert(compositeCards.length === 40, `compositeCards merged expected 40, got ${compositeCards.length}`);
assert(questionCards.length === 164, `questions expected 164, got ${questionCards.length}`);
assert(modelCards.length === 164, `modelCards expected 164, got ${modelCards.length}`);
assert(allJudgmentCards.length + modelCards.length === 1223, 'judgment+model total expected 1223');
const qidSet = new Set(questionCards.map((q) => q.id));
assert(qidSet.size === 164, 'question ids must be unique');

const typeById = new Map(typeCards.map((c) => [c.id, c]));
const compositeById = new Map(compositeCards.map((c) => [c.id, c]));
for (const q of questionCards) {
  assert(typeById.has(q.typeCardId), `missing typeCard ${q.typeCardId} for ${q.id}`);
  for (const cid of q.compositeIds || []) {
    assert(compositeById.has(cid), `missing composite ${cid} for ${q.id}`);
    assert((compositeById.get(cid).questionIds || []).includes(q.id), `composite ${cid} lacks ${q.id}`);
  }
  for (const field of ['sentenceParts', 'logic', 'see', 'think', 'basis', 'steps', 'answerCheck', 'pitfalls']) {
    assert(q[field] !== undefined && q[field] !== null, `question ${q.id} missing ${field}`);
  }
  for (const k of ['recognize', 'judge', 'exclude']) {
    assert(typeof q.sentenceParts[k] === 'string' && q.sentenceParts[k].trim(), `question ${q.id} missing sentenceParts.${k}`);
  }
}
for (const c of allJudgmentCards) {
  assert(c.sentenceParts && c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude, `card ${c.id} incomplete sentenceParts`);
  if (c.logic) assert(typeof c.logic === 'object', `card ${c.id} logic not object`);
}

// 方法卡（六科 164 张：五科 149 张既有 + 物理 15 张补齐草案 v32，均由本索引统一挂链）
const methodFiles = [
  ['SX', 'v7-做题方法论/data/method-cards-math.json'],
  ['HX', 'v9-化学19题方法卡/data/method-cards-chem.json'],
  ['SW', 'v10-生物22题方法卡/data/method-cards-bio.json'],
  ['YW', 'v13-语文22题方法卡/data/method-cards-yw.json'],
  ['YY', 'v14-英语67题方法卡/data/method-cards-yy.json'],
  ['WL', 'v32-物理方法卡补齐/data/物理15题方法卡-v1.json'],
];
const methodByQuestion = new Map();
const methodCards = [];
for (const [code, relPath] of methodFiles) {
  const p = path.join(TRIAL, relPath);
  track(p);
  const j = readJson(p);
  for (const c of j.cards || []) {
    assert(!methodByQuestion.has(c.questionId), `duplicate method card for ${c.questionId}`);
    methodByQuestion.set(c.questionId, c);
    methodCards.push({ ...c, subjectCode: code, sourceFile: relPath });
  }
}
assert(methodCards.length === 164, `methodCards expected 164, got ${methodCards.length}`);
for (const c of methodCards) assert(qidSet.has(c.questionId), `method card ${c.id} references unknown question ${c.questionId}`);

// 模型层: questionId -> modelCards
const modelsByQuestion = new Map();
const families = new Map();
for (const m of modelCards) {
  for (const qid of m.questionIds || []) {
    assert(qidSet.has(qid), `model card ${m.id} references unknown question ${qid}`);
    if (!modelsByQuestion.has(qid)) modelsByQuestion.set(qid, []);
    modelsByQuestion.get(qid).push(m);
  }
  const key = m.familyId || `UNFAMILY-${m.subjectCode}`;
  if (!families.has(key)) {
    families.set(key, {
      familyId: key,
      familyName: m.familyName || m.name,
      subject: m.subject,
      subjectCode: m.subjectCode,
      questionIds: [],
      modelCardIds: [],
    });
  }
  const f = families.get(key);
  f.modelCardIds.push(m.id);
  for (const qid of m.questionIds || []) if (!f.questionIds.includes(qid)) f.questionIds.push(qid);
}
for (const q of questionCards) {
  assert(modelsByQuestion.has(q.id), `question ${q.id} has no model card`);
}
const familyList = [...families.values()].map((f) => ({
  ...f,
  questionIds: [...new Set(f.questionIds)].sort(),
  modelCardIds: sortedUnique(f.modelCardIds),
  questionCount: new Set(f.questionIds).size,
})).sort((a, b) => a.subjectCode.localeCompare(b.subjectCode) || a.familyId.localeCompare(b.familyId));

// 六科题库（题目主键与得分口径）
const SUBJECTS = [
  ['SX', '数学'],
  ['WL', '物理'],
  ['HX', '化学'],
  ['SW', '生物'],
  ['YY', '英语'],
  ['YW', '语文'],
];
const bankByQuestion = new Map();
const bankLedger = {};
for (const [code, name] of SUBJECTS) {
  const p = path.join(REPO, '学业工作台', 'content', 'quiz', 'banks', `gk2026-hb-${code}.json`);
  track(p);
  const j = readJson(p);
  bankLedger[code] = { file: rel(p), count: (j.items || []).length, sha256: sha256File(p), subject: name };
  for (const item of j.items || []) {
    assert(!bankByQuestion.has(item.id), `duplicate bank question ${item.id}`);
    bankByQuestion.set(item.id, { item, code });
  }
}
assert(bankByQuestion.size === 164, `bank total expected 164, got ${bankByQuestion.size}`);
for (const q of questionCards) {
  assert(bankByQuestion.has(q.id), `question ${q.id} absent in content/quiz/banks`);
  const { code } = bankByQuestion.get(q.id);
  assert(code === q.subjectCode, `subject mismatch for ${q.id}: ${code} vs ${q.subjectCode}`);
}

// P-206 考法结构化（825 条）
const p206Dir = path.join(REPO, '学业工作台', 'content', 'knowledge', 'exam-structured');
track(path.join(p206Dir, 'meta.json'));
const p206Meta = readJson(path.join(p206Dir, 'meta.json'));
const p206Files = fs.readdirSync(p206Dir).filter((f) => f.endsWith('.json') && !['meta.json', 'schema.v0.2.json'].includes(f)).sort();
const p206ById = new Map();
const p206ByCardId = new Map();
const p206FileCounts = {};
for (const file of p206Files) {
  const p = path.join(p206Dir, file);
  track(p);
  const j = readJson(p);
  const records = j.records || [];
  p206FileCounts[file] = records.length;
  for (const r of records) {
    assert(!p206ById.has(r.id), `duplicate P206 id ${r.id}`);
    assert(!p206ByCardId.has(r.cardId), `duplicate P206 cardId ${r.cardId}`);
    const recRef = { ...r, _file: `学业工作台/content/knowledge/exam-structured/${file}` };
    p206ById.set(r.id, recRef);
    p206ByCardId.set(r.cardId, recRef);
  }
}
assert(p206ById.size === 825, `P206 records expected 825, got ${p206ById.size}`);
assert(p206ById.size === p206Meta.totalRecords, 'P206 totalRecords mismatch');

const knowledgeEntries = [];
let p206Linked = 0;
for (const k of knowledgeCards) {
  const src = (k.sourceRefs || []).find((r) => r.id && String(r.file || '').includes('exam-structured'));
  assert(src, `knowledge card ${k.id}/${k.cardId} lacks P206 sourceRef`);
  const rec = p206ById.get(src.id);
  assert(rec, `knowledge card ${k.id} P206 ref ${src.id} not found`);
  assert(rec.cardId === k.cardId, `knowledge card ${k.id} cardId mismatch with P206: ${rec.cardId} vs ${k.cardId}`);
  assert(p206ByCardId.get(k.cardId) === rec, `P206 cardId index mismatch ${k.cardId}`);
  p206Linked += 1;
  knowledgeEntries.push({
    judgmentCardId: k.id,
    knowledgeCardId: k.cardId,
    subject: k.subject,
    subjectCode: k.subjectCode,
    boardId: k.boardId,
    boardName: k.boardName,
    name: k.name,
    howTested: k.howTested,
    reviewStatus: k.reviewStatus,
    p206: {
      recordId: rec.id,
      cardId: rec.cardId,
      name: rec.name,
      file: rec._file,
      reviewStatus: rec.reviewStatus,
    },
    sourceRefs: k.sourceRefs,
  });
}
assert(p206Linked === 825, `P206 linked expected 825, got ${p206Linked}`);

// ---------- 外部项目接口引用 ----------
const extRefs = {
  P200: {
    project: 'P-200 解行相应-大项目',
    role: '学习运行主项目；P-209 的域归属与接口消费方；按用户 2026-12-31 指令不再重复 P-209 内容工作',
    adapterDoc: track(path.join(PROJECT, '回执', 'P-200', 'p209-interface-adapter', 'P209接口适配说明.md')),
    adapterScript: track(path.join(PROJECT, '回执', 'P-200', 'p209-interface-adapter', 'adapter-p209-interface.mjs')),
    adapterSelftestReport: track(path.join(PROJECT, '回执', 'P-200', 'p209-interface-adapter', 'selftest-report.json')),
    boundaryAgreement: '回执/P-209/20261231-P209-P200不重复劳动与数据互通协定.md',
    consumes: ['题库与题号（164）', '模型族与模型卡（86 族 / 164 张）', '判断卡与学习吸收提示', '回炉建议间隔（P-204 消费端）'],
    doesNotDo: ['不排 P-209 的工', '不对 P-209 新包做例行只读复核/验收', '不代写/代改/代审 P-209 内容'],
  },
  P201: {
    project: 'P-201 todayPlan',
    role: '今天计划契约（P-200 学习运行侧）',
    contract: track(path.join(PROJECT, '回执', 'P-201', 'todayPlan-contract-v0.4.md')),
    reading: 'P-209 只读引用；不重写今日计划引擎、不直写 todayPlan 状态',
  },
  P204: {
    project: 'P-204 回炉调度',
    role: '间隔回炉候选引擎（P-200 学习运行侧）',
    script: track(path.join(PROJECT, '回执', 'P-204', 'relearn-path.mjs')),
    reading: 'P-209 学习吸收层给出 stepsDays 建议；实际 dueQueue/回炉任务由 P-204 生成与验收',
  },
  P206: {
    project: 'P-206 考法结构化',
    role: '825 张考点卡的来源与稳定外键',
    dir: '学业工作台/content/knowledge/exam-structured/',
    totalRecords: p206ById.size,
    linkedKnowledgeCards: p206Linked,
    joinKey: 'cardId',
    fileCounts: p206FileCounts,
    reading: 'P-209 的 825 张考点卡逐张带 sourceRefs→P206 recordId/cardId；双向可查',
  },
  P208: {
    project: 'P-208 阶段包',
    role: '阶段与考试窗口（P-200 学习运行侧）',
    schema: track(path.join(PROJECT, '回执', 'P-208', 'stage-pack.schema.v0.1.json')),
    reading: '考试日期与阶段窗口以 P-208 阶段包为单一源；P-209 不另设倒计时事实源',
  },
  P401: {
    project: 'P-401 题关系',
    role: '题目与知识树/考点的正式关系映射归口',
    status: 'pending-official',
    knownSnapshot: {
      date: '2026-12-30',
      source: '回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.md',
      active: 3,
      unmapped: 71,
      absent: 89,
      total: 163,
      note: '该快照早于 GK2026-WL-07 加入；只作接口现状参考，P-209 不伪造 secId/typeId/unitId。',
    },
    reading: 'P-209 题卡与 825 考点卡无直接外键；题→考点正式关系待 P-401 正式映射，本索引保持 pending 不补造。',
  },
  P403: {
    project: 'P-403 数据表与接口契约',
    role: '数据表/契约/引用完整性/迁移兼容归口',
    status: 'reference',
    dir: '回执/P-403/',
    reading: 'P-209 导出遵循稳定 ID 与版本化目录约定；如需纳入总数据契约，由 P-403/总装决定。',
  },
};
for (const k of ['P200', 'P201', 'P204', 'P206', 'P208', 'P401', 'P403']) {
  if (extRefs[k].adapterDoc !== undefined) continue;
}

// ---------- 职责边界（机器可读） ----------
const ownershipBoundary = {
  schema: 'p209/ownership-boundary/v1',
  version: '1.0.0',
  effectiveFrom: '2026-12-31',
  authority: '用户 2026-12-31 直接指令（当前对话＝P-209 应试专项）',
  parties: {
    P209: { name: '应试专项', type: '独立按需专项', domain: 'P-200 解行相应域' },
    P200: { name: '解行相应-大项目', type: '大项目', relation: '域归属与接口消费；不重复 P-209 内容工作' },
    P000: { name: '守中致通总装', type: '总装', relation: '负责把 P-209 侧协定插记进 P-200 入口（本提案提请）' },
  },
  p209Owns: [
    '六科整卷与题目源数据（164 题，六卷）',
    '题目模型层与模型族（164 张模型卡，86 族）',
    '判断逻辑库（题型 30／考点 825／复合 40／真题 164 张判断卡）',
    '做题方法卡（M-*，164 张；物理 15 张 v32 正式源已入互通索引，规则草案待审定）',
    '考标对齐审计、学习吸收层、应试数据导出（互通/v1）',
  ],
  p200Owns: [
    '学习运行主线与直接子项目统筹（P-201/P-204/P-208/P-210 等）',
    'todayPlan 契约、回炉调度引擎、证据与阶段接口',
    'P-209 导出接口的消费与兼容性反馈（仅在 P-209 请求或字段变更时）',
  ],
  p200StopDoing: [
    '不把 P-209 新版本/候选包列入 P-200 冲刺队列、验收项或子项目看板待办',
    '不对 P-209 新包做例行只读复核/验收（P-209 自验报告是其验收证据）',
    '不代写、代改、代审 P-209 判断卡/模型卡/方法卡/整卷/学习吸收内容',
    '不复制 P-209 卡片正文另建第二份事实源',
  ],
  p200KeepsDoing: [
    '接收 P-209 接口协作请求时做接口兼容审查（只审接口消费，不审内容正确性）',
    '消费 回执/P-209/互通/v1 的稳定 ID 索引与学习吸收层',
    '继续负责 P-201/P-203/P-204/P-208/P-210 学习运行与接口契约',
  ],
  singleOwnerMatrix: [
    { item: '六科整卷/题目/答案/判定', owner: 'P-209' },
    { item: '题目模型层（MD-*）', owner: 'P-209' },
    { item: '判断逻辑库（题型/考点/复合/真题）', owner: 'P-209' },
    { item: '做题方法卡（M-*）', owner: 'P-209' },
    { item: '考标对齐、学习吸收层', owner: 'P-209' },
    { item: 'todayPlan/回炉引擎/证据存储/阶段包', owner: 'P-200 侧（P-201/P-203/P-204/P-208）' },
    { item: '题库与题关系正式映射', owner: 'P-401 等归口项目' },
    { item: '数据表与接口契约', owner: 'P-403 等归口项目' },
    { item: '应用落位与导航', owner: '主线/总装' },
  ],
  interop: {
    exportDir: '回执/P-209/互通/v1/',
    files: ['data/数据互通索引.json', 'data/学习吸收层.json', 'data/考标对齐审计.json', 'data/职责边界-v1.json'],
    queryCli: '回执/P-209/互通/v1/lookup.mjs',
    verify: '回执/P-209/互通/v1/verify.mjs',
    rule: '稳定 ID 引用、版本化目录、旧版保留；不复制第二份正文；不覆盖他项目文件',
  },
  pendingForTotal: '请总装在调度/解行相应-大项目.md 或接力入口插记；提案：项目体系/提案/P-209-20261231-P200停止重复P209与数据互通.md',
};

// ---------- 数据互通索引 ----------
const subjectCodes = SUBJECTS.map(([c]) => c);
const questionEntries = [];
for (const q of questionCards) {
  const item = bankByQuestion.get(q.id).item;
  const mtd = methodByQuestion.get(q.id) || null;
  const mods = modelsByQuestion.get(q.id) || [];
  const familyIds = sortedUnique(mods.map((m) => m.familyId));
  const objective = ['choice', 'multi'].includes(item.kind) || /选择|单选|多选/.test(q.type || '');
  questionEntries.push({
    questionId: q.id,
    subject: q.subject,
    subjectCode: q.subjectCode,
    n: q.n,
    type: q.type,
    kind: item.kind || null,
    scoringMode: objective ? 'objective-auto' : 'subjective-self-or-teacher',
    maxScore: q.maxScore ?? item.score ?? null,
    knowledge: q.knowledge,
    short: q.short,
    toolName: q.toolName,
    reviewStatus: q.reviewStatus,
    source: {
      bankFile: bankLedger[q.subjectCode].file,
      packSourceFile: q.sourceFile,
      judgmentCardId: q.id,
      modelCardId: mods[0]?.id || null,
      modelFamilyId: familyIds[0] || null,
      methodCardId: mtd?.id || null,
      methodCardMissing: !mtd,
      typeCardId: q.typeCardId,
      compositeIds: q.compositeIds || [],
    },
    links: {
      judgmentCard: q.subjectCode === 'WL'
        ? `回执/P-209/隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json#${q.id}`
        : `回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json#${q.id}`,
      modelCardIds: mods.map((m) => m.id),
      methodCardId: mtd?.id || null,
      p206KnowledgeCards: [],
      p401QuestionRelation: { status: 'pending-official', note: '正式题关系归 P-401；P-209 不伪造' },
    },
  });
}
const questionById = new Map(questionEntries.map((e) => [e.questionId, e]));

const typeEntries = typeCards.map((t) => ({
  id: t.id,
  subject: t.subject,
  subjectCode: t.subjectCode,
  name: t.name,
  questionIds: t.questionIds || [],
  reviewStatus: t.reviewStatus,
}));
const compositeEntries = compositeCards.map((c) => ({
  id: c.id,
  subject: c.subject,
  subjectCode: c.subjectCode,
  name: c.name || c.title || c.id,
  questionIds: c.questionIds || [],
  reviewStatus: c.reviewStatus,
}));
const modelEntries = modelCards.map((m) => ({
  id: m.id,
  subject: m.subject,
  subjectCode: m.subjectCode,
  name: m.name,
  familyId: m.familyId,
  familyName: m.familyName,
  questionIds: m.questionIds || [],
  knowledge: m.knowledge,
  toolName: m.toolName,
  typeCardId: m.typeCardId,
  compositeIds: m.compositeIds || [],
  reviewStatus: m.reviewStatus,
}));
const methodEntries = methodCards.map((c) => ({
  id: c.id,
  subjectCode: c.subjectCode,
  questionId: c.questionId,
  short: c.short,
  toolName: c.tool?.name || null,
  reviewStatus: c.reviewStatus,
  sourceFile: c.sourceFile,
}));

const bySubject = {};
for (const [code, name] of SUBJECTS) {
  const qs = questionEntries.filter((q) => q.subjectCode === code);
  bySubject[code] = {
    subject: name,
    questionCount: qs.length,
    objectiveCount: qs.filter((q) => q.scoringMode === 'objective-auto').length,
    subjectiveCount: qs.filter((q) => q.scoringMode !== 'objective-auto').length,
    typeCardCount: typeCards.filter((t) => t.subjectCode === code).length,
    knowledgeCardCount: knowledgeCards.filter((k) => k.subjectCode === code).length,
    compositeCardCount: compositeCards.filter((c) => c.subjectCode === code).length,
    modelCardCount: modelCards.filter((m) => m.subjectCode === code).length,
    modelFamilyCount: familyList.filter((f) => f.subjectCode === code).length,
    methodCardCount: methodEntries.filter((m) => m.subjectCode === code).length,
    methodCardMissing: qs.filter((q) => q.source.methodCardMissing).length,
    compositeLinkedQuestions: qs.filter((q) => q.source.compositeIds.length > 0).length,
  };
}

const allCardsWithModels = [...allJudgmentCards, ...modelCards];
const reviewStatusCounts = {};
for (const c of allCardsWithModels) {
  const s = c.reviewStatus || 'unknown';
  reviewStatusCounts[s] = (reviewStatusCounts[s] || 0) + 1;
}
const REVIEWED_STATES = new Set(['reviewed', 'active', '已审定', '审定通过', 'approved']);
const nonReviewedCount = allCardsWithModels.filter((c) => !REVIEWED_STATES.has(c.reviewStatus)).length;

const interopCatalog = {
  schema: 'p209/interop-catalog/v1',
  version: VERSION,
  generatedAt: GENERATED_AT,
  packageId: 'p209-interop-v1',
  status: 'available-for-consumption',
  candidateBaseline: false,
  ownership: ownershipBoundary,
  baseline: {
    note: '基于正式 v19 应试判断逻辑库 v2.1.4（v2.1.4，1,059 判断卡含复合 40；含 v33 72 条修订、v34 分层路由/联动/取整函数/语境分流与信号卡第 5 层独立层）+ 正式物理 15 题判断卡 v1.0.2 + 正式 v32 物理 15 题方法卡 v1.0（规则草案）+ v26 统一模型层（v33 6 条回写后）+ 六科 v1.13 整卷/题库 + P-206 v0.2 考法结构化只读汇总；未改任何源件。',
    v32PhysicsMethodCardPack: '隔离试跑/v32-物理方法卡补齐/data/物理15题方法卡-v1.json（正式源；15 张 draft；15/15 与题库答案逐题一致）',
    sourceFiles: sourceLedger,
  },
  summary: {
    subjects: 6,
    questions: questionEntries.length,
    judgmentCards: allJudgmentCards.length,
    modelCards: modelCards.length,
    totalCardsWithModels: allJudgmentCards.length + modelCards.length,
    typeCards: typeCards.length,
    knowledgeCards: knowledgeCards.length,
    compositeCards: compositeCards.length,
    questionJudgmentCards: questionCards.length,
    modelFamilies: familyList.length,
    methodCards: methodEntries.length,
    methodCardsMissing: questionEntries.filter((q) => q.source.methodCardMissing).length,
    p206Records: p206ById.size,
    p206LinkedKnowledgeCards: p206Linked,
    directQuestionKnowledgeLinks: 0,
    pendingP401: true,
    objectiveQuestions: questionEntries.filter((q) => q.scoringMode === 'objective-auto').length,
    subjectiveQuestions: questionEntries.filter((q) => q.scoringMode !== 'objective-auto').length,
    reviewStatusCounts,
  },
  externalProjects: extRefs,
  bySubject,
  questions: questionEntries,
  knowledgeCards: knowledgeEntries,
  typeCards: typeEntries,
  compositeCards: compositeEntries,
  modelCards: modelEntries,
  modelFamilies: familyList,
  methodCards: methodEntries,
  indexes: {
    byQuestionId: Object.fromEntries(questionEntries.map((q) => [q.questionId, q])),
    byKnowledgeCardId: Object.fromEntries(knowledgeEntries.map((k) => [k.knowledgeCardId, k.judgmentCardId])),
    byP206RecordId: Object.fromEntries(knowledgeEntries.map((k) => [k.p206.recordId, k.knowledgeCardId])),
    byModelCardId: Object.fromEntries(modelEntries.map((m) => [m.id, m.questionIds])),
    byMethodCardId: Object.fromEntries(methodEntries.map((m) => [m.id, m.questionId])),
    byFamilyId: Object.fromEntries(familyList.map((f) => [f.familyId, f.questionIds])),
    byTypeCardId: Object.fromEntries(typeEntries.map((t) => [t.id, t.questionIds])),
    byCompositeId: Object.fromEntries(compositeEntries.map((c) => [c.id, c.questionIds])),
  },
};

// ---------- 学习吸收层 ----------
const SPACING_DAYS = [1, 3, 7, 14, 30];
const LEARNING_REFS = [
  { key: 'retrieval-practice', text: 'Roediger & Karpicke (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science.' },
  { key: 'spacing', text: 'Cepeda et al. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. Psychological Bulletin.' },
  { key: 'interleaving', text: 'Rohrer & Taylor (2007). The shuffling of mathematics problems improves learning. Instructional Science.' },
  { key: 'worked-example-fading', text: 'Sweller & Cooper (1985). The use of worked examples as a substitute for problem solving in learning algebra. Cognition and Instruction; Renkl & Atkinson (2003) fading worked examples.' },
  { key: 'calibration', text: '自评校准：答题前报告信心、对答案后比较；自评只用于校准，不写掌握（掌握只认 P-200/P-203 客观证据）。' },
];

function pickText(...vals) {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (Array.isArray(v) && v.length) return v.map((x) => String(x).trim()).filter(Boolean);
  }
  return null;
}
function shortText(v, n = 140) {
  if (Array.isArray(v)) return v.map((x) => shortText(x, n)).join('；');
  const s = String(v ?? '').replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n) + '…' : s;
}

const familyByQuestion = new Map();
for (const q of questionCards) {
  const mods = modelsByQuestion.get(q.id) || [];
  for (const m of mods) {
    const key = `${m.familyId}|${q.id}`;
    if (!familyByQuestion.has(q.id)) familyByQuestion.set(q.id, m.familyId);
  }
}
const familyNameById = new Map(familyList.map((f) => [f.familyId, f.familyName]));

// 交错练习组：每科按模型族轮转抽取，每 5 题一组
const interleavedSets = [];
const setsByQuestion = new Map();
for (const [code, name] of SUBJECTS) {
  const qs = questionCards.filter((q) => q.subjectCode === code);
  const groups = new Map();
  for (const q of qs) {
    const fid = familyByQuestion.get(q.id) || `UNFAMILY-${code}`;
    if (!groups.has(fid)) groups.set(fid, []);
    groups.get(fid).push(q.id);
  }
  const keys = [...groups.keys()].sort();
  const pools = Object.fromEntries(keys.map((k) => [k, [...groups.get(k)]]));
  const remainingCount = () => keys.reduce((n, k) => n + pools[k].length, 0);
  const seq = [];
  while (remainingCount() > 0) {
    let prev = null;
    const chunk = [];
    for (let slot = 0; slot < 5 && remainingCount() > 0; slot += 1) {
      const available = keys
        .filter((k) => pools[k].length > 0 && k !== prev)
        .sort((a, b) => pools[b].length - pools[a].length || keys.indexOf(a) - keys.indexOf(b));
      if (!available.length) break;
      const k = available[0];
      chunk.push({ qid: pools[k].shift(), fid: k });
      prev = k;
    }
    seq.push(chunk);
  }
  for (let idx = 0; idx < seq.length; idx += 1) {
    const chunk = seq[idx];
    const setId = `INT-${code}-${String(idx + 1).padStart(2, '0')}`;
    const item = {
      setId,
      subject: name,
      subjectCode: code,
      size: chunk.length,
      mode: 'mixed-family',
      questionIds: chunk.map((x) => x.qid),
      familyIds: chunk.map((x) => x.fid),
      practiceNote: '一组内不连续做同一模型族；做完先对照判断句，再进入下一组。',
    };
    interleavedSets.push(item);
    for (const qid of item.questionIds) {
      if (!setsByQuestion.has(qid)) setsByQuestion.set(qid, []);
      setsByQuestion.get(qid).push(setId);
    }
  }
}

const questionLearningCards = [];
for (const q of questionCards) {
  const mtd = methodByQuestion.get(q.id) || null;
  const mods = modelsByQuestion.get(q.id) || [];
  const famId = familyByQuestion.get(q.id) || null;
  const firstLook = pickText(mtd?.firstLook, q.see) || [];
  const thinking = pickText(mtd?.thinking, q.steps) || [];
  const pitfalls = pickText(mtd?.pitfalls, q.pitfalls) || [];
  const check = pickText(mtd?.answer?.check, q.answerCheck, q.basisParts?.answerCheck, q.logic?.check) || '';
  const sp = q.sentenceParts || {};
  const judged = q.basisParts?.judge || q.basisParts?.criterion || q.logic?.criterion || '';
  const recall = [
    { kind: 'recognize', prompt: '看到什么信号，先判什么题型／考法？', answer: sp.recognize, sourceField: 'sentenceParts.recognize' },
    { kind: 'judge', prompt: '发现什么条件／结论，就锁定什么工具？', answer: sp.judge, sourceField: 'sentenceParts.judge' },
    { kind: 'exclude', prompt: '第一反应若是什么，就不是本题工具？', answer: sp.exclude, sourceField: 'sentenceParts.exclude' },
    { kind: 'check', prompt: '做完怎么检查？', answer: check, sourceField: 'answerCheck' },
  ];
  const fade = [
    { stage: 1, title: '看范例', show: ['sentenceParts', 'steps', 'answerCheck', 'pitfalls'], hide: [] },
    { stage: 2, title: '只看信号', show: ['logic.signal'], hide: ['sentenceParts.judge', 'sentenceParts.exclude', 'steps', 'answerCheck'] },
    { stage: 3, title: '空白复述', show: ['questionId'], hide: ['sentenceParts', 'logic', 'steps', 'answerCheck', 'pitfalls'] },
  ];
  const errorClinic = pitfalls.map((p, i) => ({
    index: i + 1,
    symptom: p,
    correction: check || judged || '回到判断句，重做关键一步。',
    cue: shortText(sp.exclude || sp.judge || '', 160),
  }));
  questionLearningCards.push({
    questionId: q.id,
    subject: q.subject,
    subjectCode: q.subjectCode,
    modelFamilyId: famId,
    modelFamilyName: famId ? familyNameById.get(famId) || '' : '',
    modelCardIds: mods.map((m) => m.id),
    methodCardId: mtd?.id || null,
    methodCardMissing: !mtd,
    judgmentCardId: q.id,
    fiveStepScaffold: {
      judge: { cue: firstLook, prompt: '看到这些信号，先判什么题型／考法？', reveal: sp.recognize || '' },
      route: { prompt: '看到什么就选什么工具？第一反应有哪些不是本题工具？', reveal: [sp.judge || '', sp.exclude || ''].filter(Boolean) },
      execute: { prompt: '按步骤做：第一步是什么？', reveal: thinking },
      check: { prompt: '做完怎么检查？', reveal: check },
      review: { prompt: '常见错因有哪些？错一个怎么改？', reveal: pitfalls },
    },
    retrievalPrompts: recall.map((r) => ({ ...r, answer: shortText(r.answer, 1000) })),
    fadeProtocol: fade,
    errorClinic,
    calibration: {
      beforeScale: [0, 1, 2, 3],
      beforeMeaning: '0 完全没思路／1 只认出部分信号／2 知道走哪条路但没把握／3 确定能做对',
      afterRule: '对答案后比较：错且信心≥2＝过度自信，回到识别句；对且信心≤1＝低信心，补一次口头复述。',
      masteryNote: '校准不是掌握；掌握只认 P-200/P-203 的客观证据。',
    },
    spacing: { stepsDays: SPACING_DAYS, resetOnWrong: true, engineConsumer: 'P-204 dueQueue' },
    interleaving: { setIds: setsByQuestion.get(q.id) || [], rule: '按交错组练，不在一次练习里连续刷同一模型族。' },
  });
}

const judgmentRecallUnits = [];
for (const c of allCardsWithModels) {
  let layer = 'unknown';
  if (modelCards.includes(c)) layer = 'model';
  else if (typeCards.includes(c)) layer = 'type';
  else if (knowledgeCards.includes(c)) layer = 'knowledge';
  else if (compositeCards.includes(c)) layer = 'composite';
  else if (questionCards.includes(c)) layer = 'question';
  assert(c.sentenceParts && c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude, `recall unit ${c.id} incomplete`);
  const isKnowledge = layer === 'knowledge';
  const sp = c.sentenceParts || {};
  const rawCheck = c.logic?.check || c.answerCheck || c.basisParts?.answerCheck || '';
  const checkPrompt = isKnowledge ? '这张考法卡的易错点／核查点是什么？' : '做完怎么检查？';
  const unit = {
    id: c.id,
    layer,
    subject: c.subject,
    subjectCode: c.subjectCode,
    name: c.name || c.short || c.id,
    ...(isKnowledge ? { knowledgeCardId: c.cardId, p206RecordId: c.id } : {}),
    prompts: [
      { kind: 'recognize', prompt: '看到什么先想？', answer: shortText(sp.recognize, 1200), sourceField: 'sentenceParts.recognize' },
      { kind: 'judge', prompt: '发现什么就判什么？', answer: shortText(sp.judge, 1200), sourceField: 'sentenceParts.judge' },
      { kind: 'exclude', prompt: '若第一反应是什么，就排除？', answer: shortText(sp.exclude, 1200), sourceField: 'sentenceParts.exclude' },
      { kind: isKnowledge ? 'pitfall-check' : 'check', prompt: checkPrompt, answer: shortText(rawCheck, 800), sourceField: 'logic.check', ...(isKnowledge ? { checkSemantics: 'pitfall-check' } : {}) },
    ],
  };
  judgmentRecallUnits.push(unit);
}

const learningAbsorption = {
  schema: 'p209/learning-absorption/v1',
  version: VERSION,
  generatedAt: GENERATED_AT,
  sourceBaseline: 'v19 应试判断逻辑库 v2.1.4 正式（含 v34 修订与 signalCards 独立层）+ 物理判断卡 v1.0.2 正式 + v32 物理方法卡 v1.0 正式源（15 张 draft） + v26 模型层（v33 回写后） + 六科整卷（v1.13）',
  design: {
    coreLoop: ['判读（识别信号）', '选路（工具与排除）', '执行（步骤）', '作答与检查', '回顾（错因→间隔→再测）'],
    principles: [
      { id: 'retrieval', name: '提取练习', how: '先合上卡片口头回答「看到什么→想什么→为什么」，再揭示原句；不做重复阅读。' },
      { id: 'fading', name: '范例渐隐', how: '三阶段：看范例 → 只看信号 → 空白复述；从扶着走过渡到自己走。' },
      { id: 'spacing', name: '间隔回炉', how: '按 1/3/7/14/30 天档回炉；答错回到 1 天档，不靠一次性突击。' },
      { id: 'interleaving', name: '交错练习', how: '同一组内混合不同模型族，练「识别该用哪条判断」而不只练「照着算」。' },
      { id: 'calibration', name: '信心校准', how: '答前报 0—3 信心，答后比较；自评不计掌握，只用于发现过度自信/低信心。' },
      { id: 'error-clinic', name: '错因门诊', how: '每条错因给出纠正检查句，把错因转成下一次可执行的动作。' },
    ],
    references: LEARNING_REFS,
    masteryPolicy: {
      selfReportIsNotMastery: true,
      masteryEvidenceSources: ['P-200/P-203 客观作答证据', '教师/审定人签核（如接入）'],
      note: '本层只给学习支架与排期建议，不写掌握状态、不替代 P-200 学习运行。',
    },
    spacingProtocol: {
      stepsDays: SPACING_DAYS,
      onWrong: '回到第 1 天档（1 天后回炉）',
      onCorrect: '进入下一档；到 30 天档后由 P-204 转长期间隔或阶段复盘',
      engineConsumer: 'P-204 dueQueue / relearnTask（由 P-200 侧生成与验收）',
      notMastery: true,
    },
    coverage: {
      questionLearningCards: questionLearningCards.length,
      judgmentRecallUnits: judgmentRecallUnits.length,
      judgmentOnlyUnits: judgmentRecallUnits.filter((u) => u.layer !== 'model').length,
      modelUnits: judgmentRecallUnits.filter((u) => u.layer === 'model').length,
      interleavedSets: interleavedSets.length,
      methodCardMissing: questionLearningCards.filter((c) => c.methodCardMissing).length,
    },
  },
  questionLearningCards,
  judgmentRecallUnits,
  interleavedSets,
};

// ---------- 考标对齐审计 ----------
const CURRICULUM_2025_DIR = path.join(P209, '数据采集', '20270101-课标2025与考情数据补采-v1');
const CURRICULUM_2025_INDEX_PATH = path.join(CURRICULUM_2025_DIR, 'data', '课程标准2025修订-六科索引.json');
const CURRICULUM_2025_TEXT_DIR = path.join(CURRICULUM_2025_DIR, '原始件', '课程标准2025修订', '文本');
track(CURRICULUM_2025_INDEX_PATH);
const curriculum2025 = readJson(CURRICULUM_2025_INDEX_PATH);
const standards2025ByCode = new Map(curriculum2025.subjects.map((x) => [x.code, x]));
assert(curriculum2025.subjects.length === 6 && SUBJECTS.every(([code]) => standards2025ByCode.has(code)), '2025 课标索引六科不齐');

const CURRICULUM = {
  YW: {
    subject: '语文',
    competencies: {
      语言建构与运用: ['语言', '词语', '成语', '病句', '衔接', '表达', '修辞', '句式', '翻译', '文言', '实词', '虚词', '语篇', '写作', '作文', '口语'],
      思维发展与提升: ['思路', '论证', '逻辑', '推断', '比较', '分析', '概括', '归纳', '判断', '推理', '评价', '质疑', '辩证', '梳理'],
      审美鉴赏与创造: ['形象', '意象', '意境', '鉴赏', '赏析', '审美', '艺术', '风格', '手法', '情感', '表现'],
      文化传承与理解: ['文化', '传统', '经典', '历史', '古人', '文言', '诗歌', '风俗', '民族', '典籍', '思想'],
    },
  },
  SX: {
    subject: '数学',
    competencies: {
      数学抽象: ['定义', '概念', '抽象', '函数', '集合', '数列', '表示', '符号'],
      逻辑推理: ['证明', '推理', '推导', '判断', '充分', '必要', '归纳', '类比', '命题', '逻辑'],
      数学建模: ['建模', '模型', '应用', '实际', '问题', '优化', '概率', '统计', '估计', '解三角形'],
      直观想象: ['图像', '图形', '几何', '空间', '直观', '向量', '曲线', '坐标系', '位置'],
      数学运算: ['计算', '化简', '求值', '方程', '不等式', '运算', '公式', '导数', '比值', '参数'],
      数据分析: ['数据', '统计', '概率', '分布', '样本', '中位数', '平均数', '方差', '回归', '随机'],
    },
  },
  YY: {
    subject: '英语',
    competencies: {
      语言能力: ['词', '句', '语法', '语篇', '阅读', '听', '写', '翻译', '表达', '填空', '选项', '段落', '语境'],
      文化意识: ['文化', '传统', '节日', '历史', '中外', '跨文化', '价值观', '习俗', '社会'],
      思维品质: ['推断', '主旨', '结构', '逻辑', '概括', '比较', '分析', '态度', '观点', '目的', '衔接'],
      学习能力: ['词义', '猜词', '策略', '上下文', '总结', '复盘', '方法', '语境'],
    },
  },
  WL: {
    subject: '物理',
    competencies: {
      物理观念: ['动量', '能量', '电场', '磁场', '感应', '机械能', '圆周运动', '牛顿', '引力', '原子核', '光电效应', '气体', '变压器', '机械波', '电阻率'],
      科学思维: ['模型', '推理', '受力', '分析', '临界', '条件', '图像', '几何', '方程', '守恒', '判断', '推导', '公式'],
      科学探究: ['实验', '测量', '读数', '误差', '方案', '器材', '步骤', '验证', '操作', '螺旋测微器', '光电门'],
      科学态度与责任: ['能源', '环境', '环保', '安全', '节能', '可持续发展', '科技', '社会', '责任', '核能', '太阳能'],
    },
  },
  HX: {
    subject: '化学',
    competencies: {
      宏观辨识与微观探析: ['物质', '元素', '离子', '分子', '原子', '结构', '性质', '颜色', '沉淀', '气体', '微粒', '晶体', '官能团'],
      变化观念与平衡思想: ['反应', '平衡', '速率', '转化', '条件', '电离', '水解', '氧化', '还原', '催化剂', '温度'],
      证据推理与模型认知: ['推理', '证据', '模型', '结构', '判断', '规律', '守恒', '计算', '图像', '分析', '关系'],
      科学探究与创新意识: ['实验', '装置', '操作', '方案', '探究', '检验', '分离', '提纯', '设计', '步骤', '现象'],
      科学态度与社会责任: ['能源', '环境', '污染', '绿色', '回收', '安全', '社会', '生活', '工业', '可持续', '健康'],
    },
  },
  SW: {
    subject: '生物',
    competencies: {
      生命观念: ['细胞', '基因', '蛋白质', '遗传', '进化', '稳态', '生态', '代谢', '光合', '呼吸', '结构', '功能', '激素', '免疫'],
      科学思维: ['推理', '分析', '判断', '模型', '遗传', '概率', '曲线', '实验', '比较', '归纳', '机制', '关系'],
      科学探究: ['实验', '探究', '步骤', '变量', '对照', '测量', '观察', '结果', '结论', '方案', '操作'],
      社会责任: ['生态', '环境', '健康', '疾病', '疫苗', '农业', '资源', '保护', '社会', '医疗', '伦理', '可持续发展'],
    },
  },
};
const FOUR_WINGS = {
  基础性: { proxy: '未挂复合卡的题（单点/基础练）', basis: '以 compositeIds 为空作为代理，非官方逐题编码' },
  综合性: { proxy: '挂了复合卡的题（多重复合考法）', basis: '以 compositeIds 非空作为代理，非官方逐题编码' },
  应用性: { proxy: '题卡/模型/方法文本命中应用情境词', keywords: ['应用', '生活', '生产', '实验', '情境', '工程', '工艺', '环境', '能源', '农业', '工业', '健康', '社会', '日常', '实际', '测量', '装置'], basis: '关键词代理，仅用于发现覆盖缺口' },
  创新性: { proxy: '题卡/模型/方法文本命中探究/开放/设计词', keywords: ['开放', '探究', '设计', '新定义', '创新', '推导', '证明', '论述', '评价', '方案', '误差分析', '实验设计', '多解', '探索'], basis: '关键词代理，仅用于发现覆盖缺口' },
};
const competencyPresence2025 = {};
for (const [code, name] of SUBJECTS) {
  const s = standards2025ByCode.get(code);
  const textPath = path.join(CURRICULUM_2025_TEXT_DIR, s.textFile);
  const text = fs.existsSync(textPath) ? fs.readFileSync(textPath, 'utf8') : '';
  const names = Object.keys(CURRICULUM[code].competencies);
  const missing = names.filter((x) => !text.includes(x));
  competencyPresence2025[code] = { subject: name, textFile: s.textFile, textExists: fs.existsSync(textPath), checked: names.length, present: names.length - missing.length, missing };
}
const HISTORY_2020 = {
  revision: '2017年版2020年修订',
  notice: '教育部关于印发普通高中课程方案和语文等学科课程标准（2017年版2020年修订）的通知（教材〔2020〕3号）',
  noticeUrl: 'http://www.moe.gov.cn/srcsite/A26/s8001/202006/t20200603_462199.html',
  status: 'historical',
  note: '2025 年日常修订版发布后作为历史口径保留，不再作为本审计现行基准。',
};
const OFFICIAL_FRAMEWORK = {
  notice: curriculum2025.notice.title + '（' + curriculum2025.notice.documentNumber + '）',
  noticeUrl: curriculum2025.notice.sourcePage,
  noticeDocumentNumber: curriculum2025.notice.documentNumber,
  noticeDate: curriculum2025.notice.date,
  noticeSourceNote: curriculum2025.notice.note,
  evaluationSystem: {
    name: '中国高考评价体系',
    core: '一核：立德树人、服务选才、引导教学',
    layers: '四层：核心价值、学科素养、关键能力、必备知识',
    wings: '四翼：基础性、综合性、应用性、创新性',
  },
  subjectStandards: Object.fromEntries(SUBJECTS.map(([code]) => [code, standards2025ByCode.get(code).title])),
  note: '自 2027-01-01 起以 2017 年版 2025 年修订版为现行考标审计口径；2020 修订版作为历史口径保留在 curriculumStandards.history。本审计只做框架对照，不冒充官方逐题编码。',
  historicalFramework: { notice: HISTORY_2020.notice, noticeUrl: HISTORY_2020.noticeUrl },
};

function questionCorpus(q) {
  const mtd = methodByQuestion.get(q.id);
  const mods = modelsByQuestion.get(q.id) || [];
  return [
    q.knowledge, q.short, q.type, q.toolName, q.sectionName,
    ...(q.see || []), q.think, q.basis, q.sentence, ...(q.steps || []),
    q.answerCheck, ...(q.pitfalls || []),
    ...(mtd ? [mtd.short, ...(mtd.firstLook || []), ...(mtd.thinking || [])] : []),
    ...mods.flatMap((m) => [m.name, m.short, m.knowledge, m.toolName, ...(m.see || []), m.think]),
  ].filter(Boolean).join(' ');
}

const alignmentBySubject = {};
let totalObj = 0, totalSubj = 0, totalComposite = 0, totalMethodMissing = 0;
for (const [code, name] of SUBJECTS) {
  const qs = questionCards.filter((q) => q.subjectCode === code);
  const qEntries = qs.map((q) => ({ q, text: questionCorpus(q) }));
  const competencies = Object.entries(CURRICULUM[code].competencies).map(([comp, words]) => {
    const hits = qEntries.filter(({ text }) => words.some((w) => text.includes(w)));
    return {
      competency: comp,
      keywordCount: words.length,
      hitQuestions: hits.length,
      hitRatio: Math.round((hits.length / qs.length) * 1000) / 1000,
      examples: hits.slice(0, 3).map(({ q }) => q.id),
    };
  });
  const appHits = qEntries.filter(({ text }) => FOUR_WINGS.应用性.keywords.some((w) => text.includes(w)));
  const innHits = qEntries.filter(({ text }) => FOUR_WINGS.创新性.keywords.some((w) => text.includes(w)));
  const noComp = qs.filter((q) => !(q.compositeIds || []).length);
  const hasComp = qs.filter((q) => (q.compositeIds || []).length > 0);
  const obj = qs.filter((q) => ['choice', 'multi'].includes(bankByQuestion.get(q.id).item.kind) || /选择|单选|多选/.test(q.type || ''));
  const subj = qs.filter((q) => !obj.includes(q));
  totalObj += obj.length;
  totalSubj += subj.length;
  totalComposite += hasComp.length;
  totalMethodMissing += qs.filter((q) => !methodByQuestion.has(q.id)).length;
  alignmentBySubject[code] = {
    subject: name,
    questionCount: qs.length,
    objectiveCount: obj.length,
    subjectiveCount: subj.length,
    typeCardCount: typeCards.filter((t) => t.subjectCode === code).length,
    knowledgeCardCount: knowledgeCards.filter((k) => k.subjectCode === code).length,
    compositeCardCount: compositeCards.filter((c) => c.subjectCode === code).length,
    compositeLinkedQuestions: hasComp.length,
    methodCardCount: methodEntries.filter((m) => m.subjectCode === code).length,
    methodCardMissing: qs.filter((q) => !methodByQuestion.has(q.id)).length,
    competencies,
    fourWingsProxy: {
      基础性: { proxyCount: noComp.length, ratio: Math.round((noComp.length / qs.length) * 1000) / 1000, basis: FOUR_WINGS.基础性.proxy },
      综合性: { proxyCount: hasComp.length, ratio: Math.round((hasComp.length / qs.length) * 1000) / 1000, basis: FOUR_WINGS.综合性.proxy },
      应用性: { proxyCount: appHits.length, ratio: Math.round((appHits.length / qs.length) * 1000) / 1000, basis: FOUR_WINGS.应用性.basis, examples: appHits.slice(0, 3).map(({ q }) => q.id) },
      创新性: { proxyCount: innHits.length, ratio: Math.round((innHits.length / qs.length) * 1000) / 1000, basis: FOUR_WINGS.创新性.basis, examples: innHits.slice(0, 3).map(({ q }) => q.id) },
    },
  };
}

const curriculumDiff = fs.existsSync(CURRICULUM_DIFF_PATH) ? readJson(CURRICULUM_DIFF_PATH) : null;
const assessmentLevelChanges = curriculumDiff
  ? Object.fromEntries(curriculumDiff.subjects.map((s) => [s.code, {
    subject: s.subject,
    levelCount2020to2025: curriculumDiff.crossSubject.levelCount2020to2025[s.subject],
    before: s.levelChange.before,
    after: s.levelChange.after,
    evidence: s.levelChange.evidence,
  }]))
  : null;
const examAdviceDiff = fs.existsSync(EXAM_ADVICE_DIFF_PATH) ? readJson(EXAM_ADVICE_DIFF_PATH) : null;
const examAdviceChanges = examAdviceDiff
  ? Object.fromEntries(examAdviceDiff.subjects.map((s) => [s.code, {
    subject: s.subject,
    chars2020: s.counts.chars2020,
    chars2025: s.counts.chars2025,
    sentenceLevelNewOrRewritten: s.counts.newOrRewrittenCount,
    sentenceLevelRemovedOrRewritten: s.counts.removedOrRewrittenCount,
    highlights: s.highlights.length,
    headline: s.highlights[0].claim,
  }]))
  : null;

const alignmentAudit = {
  schema: 'p209/assessment-alignment/v1',
  version: VERSION,
  generatedAt: GENERATED_AT,
  status: 'audit-draft-proxy',
  scope: '六科 164 题 × 1223 张判断/模型卡 × 825 张 P-206 考法卡',
  officialFramework: OFFICIAL_FRAMEWORK,
  curriculumStandards: {
    revision: '2017年版2025年修订',
    documentNumber: curriculum2025.notice.documentNumber,
    noticeDate: curriculum2025.notice.date,
    sourceUrl: curriculum2025.notice.sourcePage,
    sourceNote: curriculum2025.notice.note,
    evidenceDataPack: '学业工作台/盘点/项目体系/回执/P-209/数据采集/20270101-课标2025与考情数据补采-v1/data/课程标准2025修订-六科索引.json',
    subjects: CURRICULUM,
    perSubject: Object.fromEntries(SUBJECTS.map(([code]) => {
      const s = standards2025ByCode.get(code);
      return [code, {
        subject: s.subject,
        title: s.title,
        pdfSha256: s.pdfSha256,
        pdfBytes: s.pdfBytes,
        pdfPages: s.pdfPages,
        textChars: s.textChars,
        sourceUrl: s.sourceUrl,
        assessmentSection: s.assessmentSection,
        keyAssessmentRequirements: s.keyAssessmentRequirements,
        keyChanges: s.keyChanges,
        changeSource: s.changeSource,
        changeSourceTitle: s.changeSourceTitle,
        diffStatus: s.diffStatus,
      }];
    })),
    competencyNameCheck2025: competencyPresence2025,
    history: [HISTORY_2020],
    migration: {
      migratedAt: '2027-01-01',
      from: '2017年版2020年修订',
      to: '2017年版2025年修订',
      basis: '新取得教育部教材〔2025〕1号六科课标原件并核验哈希；六科核心素养名称均在 2025 修订版文本中检出，CURRICULUM 关键词映射沿用旧表作为审计代理。',
      competencyNamesUnchanged: Object.values(competencyPresence2025).every((x) => x.textExists && x.missing.length === 0),
      sentenceLevelDiffDone: false,
      assessmentLevelChanges,
      curriculumDiffPack: rel(CURRICULUM_DIFF_PATH),
      examAdviceChanges,
      examAdviceDiffPack: rel(EXAM_ADVICE_DIFF_PATH),
    },
  },
  fourWingsCodebook: FOUR_WINGS,
  summary: {
    subjects: 6,
    questions: questionCards.length,
    objectiveQuestions: totalObj,
    subjectiveQuestions: totalSubj,
    compositeLinkedQuestions: totalComposite,
    compositeCoverageRatio: Math.round((totalComposite / questionCards.length) * 1000) / 1000,
    methodCardsMissing: totalMethodMissing,
    cardsTotal: allCardsWithModels.length,
    cardsNonReviewed: nonReviewedCount,
    reviewStatusCounts,
    judgmentCards: allJudgmentCards.length,
    modelCards: modelCards.length,
    knowledgeCards: knowledgeCards.length,
    officialItemLevelCoding: false,
  },
  bySubject: alignmentBySubject,
  itemLevelOfficialCoding: {
    status: 'not-started',
    why: '当前卡片有知识主题、题型、考法与复合关系，但没有逐题官方课标/四翼编码；自动关键词只能做审计代理，不能冒充官方编码。',
    recommendedSchema: {
      questionId: 'GK2026-XX-NN',
      coreCompetencies: ['学科核心素养名称'],
      fourWings: ['基础性|综合性|应用性|创新性'],
      curriculumStandardRef: '课标条目/学业质量水平（如已核）',
      evidence: '题干/设问/解题关键步的证据摘录',
      codedBy: '审定人/AI 草案',
      reviewStatus: 'draft|reviewed|rejected',
    },
    nextAction: '下一轮先做六科各 3 题人工样标（共 18 题）验证编码表，再全量；本轮不伪造逐题标签。',
  },
  gaps: [
    { id: 'G-01', gap: '物理 15 题方法卡补齐草案已入（M-WL-01—15，draft），待逐题审定后才算正式清账', evidence: 'methodCards=164, questions=164, missing=0, reviewStatus=draft; 15/15 verifiedAnswer 与题库一致', owner: 'P-209', priority: 'P1' },
    { id: 'G-02', gap: `判断/模型卡 1223 张均未审定：draft 328（真题判断 164＋模型 164）、待核 825（考点）、未标状态 70（题型 30＋复合 40）`, evidence: `reviewStatusCounts=${JSON.stringify(reviewStatusCounts)}; nonReviewed=${nonReviewedCount}/${allCardsWithModels.length}`, owner: 'P-209', priority: 'P0' },
    { id: 'G-03', gap: '题→考点正式关系 pending：P-209 题卡与 825 考点卡无直接外键', evidence: 'P-401 2026-12-30 快照 3/149 active（不含 WL-07）；本索引不伪造', owner: 'P-401（P-209 出需求）', priority: 'P1' },
    { id: 'G-04', gap: '官方逐题考标编码未开始：本审计仅到学科×素养/四翼代理', evidence: 'itemLevelOfficialCoding.status=not-started', owner: 'P-209', priority: 'P1' },
    { id: 'G-05', gap: '化学考点卡仅 15 张，六科最薄', evidence: `HX knowledgeCards=${knowledgeCards.filter((k) => k.subjectCode === 'HX').length}`, owner: 'P-209', priority: 'P1' },
    { id: 'G-06', gap: '825 张考点卡 check 字段为易错点语义（check_semantics），待语义分层清理', evidence: 'v30/v31 记录；本索引已用 pitfall-check 提示区分', owner: 'P-209', priority: 'P1' },
    { id: 'G-07', gap: '主观题与作文需自评/教师评阅；英语听力真实音频按用户口径暂不做', evidence: '现有整卷闭环为客观自动判 + 主观自评；无教师评阅接入', owner: 'P-209/P-200 接口', priority: 'P2' },
    { id: 'G-08', gap: '2025 修订版与 2020 修订版逐句差异未比对；物理/化学/生物暂无已核公开修订解读', evidence: `六科 diffStatus=${SUBJECTS.map(([c]) => `${c}:${standards2025ByCode.get(c).diffStatus}`).join('；')}`, owner: 'P-209', priority: 'P2' },
  ],
  sources: [
    { title: OFFICIAL_FRAMEWORK.notice, url: OFFICIAL_FRAMEWORK.noticeUrl },
    { title: HISTORY_2020.notice + '（历史口径）', url: HISTORY_2020.noticeUrl },
    { title: '2025 修订课标六科索引（数据采集包）', url: curriculum2025.notice.sourcePage },
    { title: '中国高考评价体系（一核四层四翼）', url: '' },
  ],
};

const outputs = {};
outputs.ownership = writeJson(path.join(DATA_OUT, '职责边界-v1.json'), ownershipBoundary);
outputs.interop = writeJson(path.join(DATA_OUT, '数据互通索引.json'), interopCatalog);
outputs.learning = writeJson(path.join(DATA_OUT, '学习吸收层.json'), learningAbsorption);
outputs.alignment = writeJson(path.join(DATA_OUT, '考标对齐审计.json'), alignmentAudit);

const buildReport = {
  schema: 'p209/interop-build-report/v1',
  version: VERSION,
  generatedAt: GENERATED_AT,
  packageId: 'p209-interop-v1',
  sourceLedger,
  counts: {
    ...interopCatalog.summary,
    learningQuestionCards: questionLearningCards.length,
    learningRecallUnits: judgmentRecallUnits.length,
    interleavedSets: interleavedSets.length,
  },
  outputs,
};
writeJson(path.join(REPORT_OUT, 'build-report.json'), buildReport);
console.log(JSON.stringify({ ok: true, summary: buildReport.counts, outputs }, null, 2));
