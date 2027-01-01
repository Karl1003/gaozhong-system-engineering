#!/usr/bin/env node
/* P-209 跨项目互通与学习吸收扩展 v2 · 构建器
 * 读：v1 产出（只读）+ 4 个通道 channel.json（只读）+ P-401 live question-map + P-200 候选关系包（只读）
 * 写：data/*.json、reports/build-report.json（仅本目录内；不改任何源件）
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..', '..', '..');
const V1D = path.resolve(HERE, '..', 'v1', 'data');
const CH = path.join(HERE, 'channels');
const DATA = path.join(HERE, 'data');
const REP = path.join(HERE, 'reports');

export const GENERATED_AT = '2027-01-01T09:00:00+08:00';
export const PACKAGE_ID = 'p209-interop-v2';

const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const jstr = (o) => JSON.stringify(o, null, 2) + '\n';
function readJson(abs) { return JSON.parse(fs.readFileSync(abs, 'utf8')); }
function pinOf(abs, role) { const b = fs.readFileSync(abs); return { path: rel(abs), bytes: b.length, sha256: sha256(b), role }; }
function pinIfExists(abs, role) { if (!fs.existsSync(abs)) throw new Error('missing required input: ' + rel(abs)); return pinOf(abs, role); }

const P_REL = '学业工作台/content/learning/question-map.json';
const CHANNELS = ['p200-p201', 'p204-relearn', 'p203-evidence', 'p206-p401'];

export function buildAll(opts = { write: false }) {
  const problems = [];
  const v1IdxAbs = path.join(V1D, '数据互通索引.json');
  const v1LearnAbs = path.join(V1D, '学习吸收层.json');
  const idx = readJson(v1IdxAbs);
  const learn = readJson(v1LearnAbs);

  // ---- channels ----
  const ch = {};
  for (const id of CHANNELS) {
    const p = path.join(CH, id, 'channel.json');
    if (!fs.existsSync(p)) { problems.push('CHANNEL_MISSING ' + id); continue; }
    ch[id] = { json: readJson(p), pin: pinOf(p, 'channel:' + id) };
  }

  // ---- P-401 live + P-200 候选（只读）----
  const qmAbs = path.join(ROOT, P_REL);
  const qm = readJson(qmAbs);
  const candRel = (ch['p206-p401'] && ch['p206-p401'].json.p401Sources && ch['p206-p401'].json.p401Sources.candidate && ch['p206-p401'].json.p401Sources.candidate.path) || '';
  if (!candRel) problems.push('CANDIDATE_SOURCE_NOT_DECLARED_BY_CHANNEL_D');
  const candAbs = candRel ? path.join(ROOT, candRel) : '';
  const cand = candRel && fs.existsSync(candAbs) ? readJson(candAbs) : {};

  // ---- 回忆单元索引 ----
  const units = new Map(learn.judgmentRecallUnits.map((u) => [u.id, u]));
  const layerCount = {};
  for (const u of learn.judgmentRecallUnits) layerCount[u.layer] = (layerCount[u.layer] || 0) + 1;
  const learnCards = new Map(learn.questionLearningCards.map((c) => [c.questionId, c]));

  // ---- P-401 关系就绪度（build 独立复算）----
  const liveActive = new Map();
  for (const e of (qm.entries || [])) if (/^GK2026-/.test(e.id) && e.status === 'active') liveActive.set(e.id, e);
  const unmappedIds = new Set((qm.unmapped || []).map((u) => u.id));

  const readiness = [];
  const unresolved = [];
  const byQuestionId = {};
  const relCounts = { active: 0, unmapped: 0, absent: 0, candidateNotOfficial: 0, candidateOnly: 0, evidenceReady: 0, evidenceReadyForObjective: 0, blockedOnP401: 0 };
  let withType = 0, withComposite = 0, withModel = 0, objective = 0, subjective = 0;

  for (const q of idx.questions) {
    const qid = q.questionId;
    const src = q.source || {};
    const linkedModel = (q.links && q.links.modelCardIds) || [];
    const typeIds = (src.typeCardId ? [src.typeCardId] : []).filter((id) => units.has(id));
    const compIds = (src.compositeIds || []).filter((id) => units.has(id));
    const modelIds = [...new Set([src.modelCardId, ...linkedModel].filter(Boolean))].filter((id) => units.has(id));
    const questionIds = units.has(qid) ? [qid] : [];
    if (src.typeCardId && !units.has(src.typeCardId)) unresolved.push({ questionId: qid, layer: 'type', id: src.typeCardId });
    for (const c of (src.compositeIds || [])) if (!units.has(c)) unresolved.push({ questionId: qid, layer: 'composite', id: c });
    for (const m of [src.modelCardId, ...linkedModel].filter(Boolean)) if (!units.has(m)) unresolved.push({ questionId: qid, layer: 'model', id: m });
    const recallUnitIds = { type: typeIds, knowledge: [], composite: compIds, question: questionIds, model: modelIds };

    const la = liveActive.get(qid);
    let live;
    if (la) live = { state: 'active', secId: la.secId, typeId: la.typeId, level: la.level || null, unitId: la.unitId || la.secId || null, status: la.status };
    else if (unmappedIds.has(qid)) live = { state: 'unmapped', note: '在 P-401 live question-map.unmapped 中，尚无正式题关系' };
    else live = { state: 'absent', note: '不在 P-401 live question-map（entries/unmapped）中，无正式题关系' };

    const ce = cand[qid];
    const candidate = ce
      ? { state: 'candidate-not-official', secId: ce.secId || null, typeId: ce.typeId || null, level: ce.level || null, hasUnitId: !!(ce.unitId || ce.secId), source: rel(candAbs) }
      : { state: 'none' };
    const effective = live.state === 'active' ? 'evidence-ready' : 'blocked-on-p401';
    const evidenceReadyForObjective = effective === 'evidence-ready' && q.scoringMode === 'objective-auto';

    relCounts[live.state]++;
    if (live.state !== 'active') relCounts.blockedOnP401++;
    if (candidate.state === 'candidate-not-official') { relCounts.candidateNotOfficial++; if (live.state !== 'active') relCounts.candidateOnly++; }
    if (effective === 'evidence-ready') relCounts.evidenceReady++;
    if (evidenceReadyForObjective) relCounts.evidenceReadyForObjective++;
    if (typeIds.length) withType++;
    if (compIds.length) withComposite++;
    if (modelIds.length) withModel++;
    if (q.scoringMode === 'objective-auto') objective++; else subjective++;

    const readinessEntry = { questionId: qid, subjectCode: q.subjectCode, scoringMode: q.scoringMode, kind: q.kind, live, candidate, effective, evidenceReadyForObjective };
    readiness.push(readinessEntry);

    byQuestionId[qid] = {
      questionId: qid, subject: q.subject, subjectCode: q.subjectCode, n: q.n, type: q.type, kind: q.kind,
      scoringMode: q.scoringMode, maxScore: q.maxScore ?? null,
      knowledge: q.knowledge || '', short: q.short || '', toolName: q.toolName || '',
      modelFamilyId: src.modelFamilyId || null, methodCardId: src.methodCardId || null, methodCardMissing: !!src.methodCardMissing,
      typeCardId: src.typeCardId || null, compositeIds: src.compositeIds || [], modelCardId: src.modelCardId || null,
      recallUnitIds,
      learningCardPointer: rel(v1LearnAbs) + '#questionLearningCards[questionId=' + qid + ']',
      relation: { liveState: live.state, secId: live.secId ?? null, typeId: live.typeId ?? null, level: live.level ?? null, unitId: live.unitId ?? null,
        candidateState: candidate.state, candidateSecId: candidate.secId ?? null, candidateTypeId: candidate.typeId ?? null, candidateLevel: candidate.level ?? null,
        effective, evidenceReadyForObjective },
    };
  }

  // ---- P-206 考法记录（来自通道 D entries，build 对齐 v1 考点卡）----
  const dJson = ch['p206-p401'] ? ch['p206-p401'].json : {};
  const p206Entries = Array.isArray(dJson.entries) ? dJson.entries : [];
  const p206ById = new Map(p206Entries.map((e) => [e.recordId, e]));
  let joined = 0;
  const byP206RecordId = {};
  for (const k of idx.knowledgeCards) {
    const rid = k.judgmentCardId;
    const e = p206ById.get(rid);
    if (e) joined++;
    byP206RecordId[rid] = { recordId: rid, knowledgeCardId: k.knowledgeCardId, name: k.name, subjectCode: k.subjectCode || k.subjectCode, boardId: k.boardId || null, recallUnitId: e ? e.recallUnitId : null, inChannel: !!e };
  }

  // ---- 组装输出 ----
  const v1pins = { '数据互通索引': pinOf(v1IdxAbs, 'v1'), '学习吸收层': pinOf(v1LearnAbs, 'v1') };
  const channelManifest = CHANNELS.map((id) => ({
    channel: id,
    file: ch[id] ? ch[id].pin.path : null,
    bytes: ch[id] ? ch[id].pin.bytes : null,
    sha256: ch[id] ? ch[id].pin.sha256 : null,
    title: ch[id] ? ch[id].json.title : null,
    entries: ch[id] && Array.isArray(ch[id].json.entries) ? ch[id].json.entries.length : null,
    gaps: ch[id] && Array.isArray(ch[id].json.gaps) ? ch[id].json.gaps.length : null,
    proposals: ch[id] && Array.isArray(ch[id].json.proposals) ? ch[id].json.proposals.length : null,
  }));

  const bySubject = {};
  for (const q of idx.questions) {
    const s = (bySubject[q.subjectCode] = bySubject[q.subjectCode] || { questions: 0, objective: 0, subjective: 0, activeRelation: 0 });
    s.questions++;
    if (q.scoringMode === 'objective-auto') s.objective++; else s.subjective++;
    if (liveActive.has(q.questionId)) s.activeRelation++;
  }

  const index = {
    schema: 'p209/interop-ext-index/v2', version: '2.0.0', packageId: PACKAGE_ID, generatedAt: GENERATED_AT,
    status: 'available-for-consumption', candidateBaseline: false,
    ownership: {
      owner: 'P-209 应试专项（独立按需专项，归 P-200 解行相应域）',
      role: 'v1 数据互通与学习吸收层的跨项目接口扩展层：只放指针、映射、就绪度与契约；正文与卡片以 v1 与正式三源为唯一事实源',
      singleContentSource: rel(v1LearnAbs) + ' 与 ' + rel(v1IdxAbs),
      boundaryDoc: rel(path.join(HERE, '口径-互通扩展-v2.md')),
    },
    baseline: {
      v1: v1pins,
      channels: channelManifest,
      external: {
        'P-401 question-map（live 题关系）': pinOf(qmAbs, 'P-401 live question-map'),
        'P-200 候选题关系（隔离包，非正式）': candRel && fs.existsSync(candAbs) ? pinOf(candAbs, 'P-200 candidate relations') : null,
      },
    },
    consumption: {
      P204_P201: 'data/回炉接口桥-v2.json', P203: 'data/证据接口桥-v2.json', P206_P401: 'data/考法接口桥-v2.json',
      P200_P201_icd: 'data/接口契约-v2.json', proposals: 'data/提案-其他项目-v2.json', cli: 'lookup-v2.mjs',
    },
    summary: {
      questions: idx.questions.length, recallUnits: learn.judgmentRecallUnits.length,
      recallUnitsByLayer: layerCount,
      questionsWithTypeUnit: withType, questionsWithCompositeUnit: withComposite, questionsWithModelUnit: withModel,
      knowledgeLayerUnits: 0,
      knowledgeLayerNote: '题→考点/知识层回忆单元无正式外键（v1 pending-official）；v2 不伪造，留空',
      objectiveQuestions: objective, subjectiveQuestions: subjective,
      relation: relCounts,
      p206: { records: p206Entries.length, v1KnowledgeCards: idx.knowledgeCards.length, joinedToV1: joined },
      unresolvedUnitRefs: unresolved.length,
      bySubject,
    },
    byQuestionId,
    byP206RecordId,
    channels: channelManifest,
    howToConsume: {
      keys: ['byQuestionId[questionId]', 'byP206RecordId[recordId]', 'channels[]'],
      note: '消费方先读本索引拿到 recallUnitIds 与 relation；正文用 learningCardPointer 或 lookup-v2.mjs 回 v1 取，不复制',
    },
  };

  const retention = { stepsDays: [1, 3, 7, 14, 30], resetOnWrong: true, engineConsumer: 'P-204 dueQueue', note: '仅为学习层间隔建议；实际排期由 P-204 dueQueue / relearnTask 决定，本层不排期' };

  const relearnByQ = {};
  const evidenceByQ = {};
  for (const q of idx.questions) {
    const b = byQuestionId[q.questionId];
    relearnByQ[q.questionId] = {
      questionId: q.questionId, subjectCode: q.subjectCode, subject: q.subject, kind: q.kind, scoringMode: q.scoringMode,
      eligibleForObjectiveRelearn: q.scoringMode === 'objective-auto',
      objectiveRelearnNote: q.scoringMode === 'objective-auto' ? '可作为 P-204 R2_RELEARN 回炉候选的内容锚' : '主观/自评题不产生 P-203 客观证据，不给 R2 客观错题回炉资格；仅提供内容指针',
      recallUnitIds: b.recallUnitIds,
      learningCardPointer: b.learningCardPointer,
      retention,
    };
    evidenceByQ[q.questionId] = {
      questionId: q.questionId, subjectCode: q.subjectCode, scoringMode: q.scoringMode,
      evidenceEligible: q.scoringMode === 'objective-auto',
      evidenceEligibleNote: q.scoringMode === 'objective-auto' ? '可产生 P-203 客观证据（quiz_attempt，auto）' : '主观/自评题：自评永不计掌握，不产生客观证据（仍可作校准）',
      anchors: b.recallUnitIds,
      anchoredDirectlyByEventQuestionId: ['question', 'model'],
      linkedViaV1IndexQuestionFields: ['type', 'composite'],
      knowledgeLayer: 'unlinked-no-external-key',
    };
  }

  const chB = ch['p204-relearn'] ? ch['p204-relearn'].json : {};
  const relearnBridge = {
    schema: 'p209/relearn-bridge/v2', version: '2.0.0', packageId: PACKAGE_ID, generatedAt: GENERATED_AT, status: 'available-for-consumption',
    boundary: {
      contentSource: rel(v1LearnAbs), engineOwner: 'P-204（排期、relearnTask、dueQueue 归 P-204 候选实现；P-203/P-204 候选已归档待命未合入）',
      note: '本文件只给按 questionIds 的指针解析与 P-204 任务形状；不排期、不写 dueQueue/回炉任务/状态，不改 P-204',
    },
    contract: {
      consumer: ['P-204 relearnTask 消费方', 'P-201 todayPlan R2/dueQueue 投影', 'P-200 学习运行'],
      lookupKey: 'questionIds[] → byQuestionId[questionId]',
      expand: 'node lookup-v2.mjs relearn <task.json> 或 node adapters/relearn-resolver.mjs <task.json> [--expand]',
      fixturePolicy: 'samples 里凡标 fixtureOnly:true 的都是形状样例，不是 P-204 产出、不是排期、不是 P-401 正式关系',
    },
    shapes: chB.entries || [],
    samples: chB.samples || null,
    p204Boundary: chB.p204Boundary || null,
    byQuestionId: relearnByQ,
    summary: {
      questions: idx.questions.length,
      eligibleForObjectiveRelearn: keyCount(relearnByQ, (v) => v.eligibleForObjectiveRelearn === true),
      subjectiveNotEligible: keyCount(relearnByQ, (v) => v.eligibleForObjectiveRelearn !== true),
      withModelUnit: keyCount(relearnByQ, (v) => (v.recallUnitIds.model || []).length > 0),
      withTypeUnit: keyCount(relearnByQ, (v) => (v.recallUnitIds.type || []).length > 0),
      withCompositeUnit: keyCount(relearnByQ, (v) => (v.recallUnitIds.composite || []).length > 0),
      shapesFromChannel: (chB.entries || []).length,
    },
  };

  const chC = ch['p203-evidence'] ? ch['p203-evidence'].json : {};
  const evidenceBridge = {
    schema: 'p209/evidence-bridge/v2', version: '2.0.0', packageId: PACKAGE_ID, generatedAt: GENERATED_AT, status: 'available-for-consumption',
    boundary: {
      evidenceOwner: 'P-203（客观题与学习证据；objective-attempt.mjs 候选已归档待命未合入）', relationOwner: 'P-401（题关系 live 3/163 active）',
      note: '客观证据门槛以 P-203 契约为准；本文件只给按 questionId 的学习锚与事件形状，不写证据、不写掌握',
    },
    contract: {
      gate: "event.kind==='quiz_attempt' && refs.questionId 非空 && refs.evidenceMode==='auto' && value.self===false（P-203 G6 读侧门槛）",
      policy: '自评（value.self===true）永不计掌握；不产生客观证据；只作校准',
      lookupKey: 'event.refs.questionId → byQuestionId[questionId]',
      expand: 'node lookup-v2.mjs evidence <event.json> 或 node adapters/evidence-resolver.mjs <event.json> [--expand]',
    },
    shapes: chC.entries || [],
    samples: chC.samples || null,
    byQuestionId: evidenceByQ,
    summary: {
      questions: idx.questions.length,
      evidenceEligible: keyCount(evidenceByQ, (v) => v.evidenceEligible === true),
      evidenceNotEligible: keyCount(evidenceByQ, (v) => v.evidenceEligible !== true),
      anchoredLayers: ['question', 'model'],
      linkedViaV1IndexLayers: ['type', 'composite'],
      unlinkedLayers: ['knowledge'],
      shapesFromChannel: (chC.entries || []).length,
    },
  };

  const examBridge = {
    schema: 'p209/exam-bridge/v2', version: '2.0.0', packageId: PACKAGE_ID, generatedAt: GENERATED_AT, status: 'available-for-consumption',
    boundary: dJson.p206Boundary || {},
    sources: { p401: dJson.p401Sources || null, p401Live: pinOf(qmAbs, 'P-401 live question-map'), candidate: candRel && fs.existsSync(candAbs) ? pinOf(candAbs, 'P-200 candidate relations') : null },
    p206: { entries: p206Entries, fieldStats: dJson.p206FieldStats || null },
    p401: { readiness, counts: relCounts },
    summary: { p206Records: p206Entries.length, joinedToV1: joined, questions: idx.questions.length, readiness: relCounts },
  };

  const chA = ch['p200-p201'] ? ch['p200-p201'].json : {};
  const contract = {
    schema: 'p209/interop-contract/v2', version: '2.0.0', packageId: PACKAGE_ID, generatedAt: GENERATED_AT, status: 'available-for-consumption',
    purpose: 'P-209 跨项目互通与学习吸收扩展 v2 的机器可读契约：谁产什么、谁读什么、按哪个键、哪些不许做',
    interfaces: [
      { id: 'IF-V2-01', name: 'P-209 → P-204/P-201 回炉内容', producer: 'P-209', consumer: ['P-204', 'P-201（经 P-204 relearnTask）', 'P-200'], file: 'data/回炉接口桥-v2.json', lookupKey: 'questionIds[] → byQuestionId', shapeFrom: 'channels/p204-relearn/channel.json', status: 'available-readonly' },
      { id: 'IF-V2-02', name: 'P-209 ↔ P-203 客观证据锚', producer: 'P-209（内容锚）/ P-203（证据门槛）', consumer: ['P-203', 'P-200'], file: 'data/证据接口桥-v2.json', lookupKey: 'event.refs.questionId → byQuestionId', shapeFrom: 'channels/p203-evidence/channel.json', status: 'available-readonly' },
      { id: 'IF-V2-03', name: 'P-209 ↔ P-206/P-401 考法与题关系就绪', producer: 'P-209（索引）/ P-206（考法记录）/ P-401（题关系）', consumer: ['P-206', 'P-401', 'P-200'], file: 'data/考法接口桥-v2.json', lookupKey: 'recordId / questionId', shapeFrom: 'channels/p206-p401/channel.json', status: 'available-readonly；P-401 候选关系标 candidate-not-official' },
      { id: 'IF-V2-04', name: 'P-209 ↔ P-200/P-201 接口对齐（ICD）', producer: 'P-200/P-201/P-501', consumer: ['P-209', 'P-200', 'P-201'], file: 'data/接口契约-v2.json#icds', lookupKey: 'icd id / routeId / todayPlan', shapeFrom: 'channels/p200-p201/channel.json', status: 'available-readonly' },
    ],
    icds: chA.entries || [],
    p200Routes: chA.p200Routes || [],
    p200SharedKeys: chA.p200SharedKeys || null,
    p200Buses: chA.p200Buses || null,
    p200Inventory: chA.p200Inventory || {},
    todayPlan: chA.todayPlan || null,
    idNamespaces: [
      { id: 'questionId', pattern: 'GK2026-<SUBJ>-<NN>', count: idx.questions.length, source: 'v1 数据互通索引.questions / 题库 gk2026-hb-*.json' },
      { id: 'recallUnitId', pattern: 'QT-* / P206-EXAM-* / CP-* / GK2026-* / MD-*', count: learn.judgmentRecallUnits.length, source: 'v1 学习吸收层.judgmentRecallUnits' },
      { id: 'p206RecordId', pattern: 'P206-EXAM-<NNNN>', count: p206Entries.length, source: 'content/knowledge/exam-structured/*.json' },
      { id: 'knowledgeCardId', pattern: '<SUBJ>-GN-<NNN>', count: idx.knowledgeCards.length, source: 'v1 数据互通索引.knowledgeCards' },
      { id: 'modelCardId / familyId / methodCardId / typeCardId / compositeId', pattern: 'MD-* / FAM-* / M-* / QT-* / CP-*', count: null, source: 'v1 数据互通索引' },
      { id: 'p401SecId / typeId / unitId', pattern: 'SX-4-2 / SX-4-2-T2 / SX-4-2', count: null, source: 'content/learning/{types,question-map}.json（归 P-401）' },
    ],
    rules: [
      'R1 正文唯一源：学习内容/卡片正文只在 v1 与 P-209 正式三源；v2 文件只放指针与映射，禁止在此新增或改写正文。',
      'R2 不伪造：题→考点（knowledge 层）无正式外键时留空并注 pending-official；P-401 题关系只认 live question-map 中 status=active，P-200 候选一律标 candidate-not-official 且不抬升 effective。',
      'R3 自评不计掌握：subjective-self-or-teacher 题 evidenceEligible=false；P-203 客观证据只收 kind=quiz_attempt、evidenceMode=auto、self=false。',
      'R4 不排期不写状态：dueQueue/relearnTask/掌握状态/证据事件/题关系均由对应 owner 自己生成与验收；v2 只读。',
      'R5 源哈希钉死：verify 对基线 32 文件（v1 的 考标对齐审计.json 非 v2 消费源、不入 pins）+ 通道 sources + v1 产出重算 SHA-256；漂移即失败。',
      'R6 fixture 必须标 fixtureOnly:true，且不得进入任何正式写入路径。',
    ],
    nonGoals: ['不重造题库', '不重建回炉/调度引擎（P-204）', '不重建证据引擎（P-203）', '不写 P-401 题关系/知识图', '不重做 P-206 考法结构化', '不重写 P-200 已有适配器/覆盖单/查询台', '不碰 v33 回写/复合卡/pending62/正式三源/v2-split', '不部署、不打包'],
  };

  const allProposals = [];
  for (const id of CHANNELS) {
    const cj = ch[id] ? ch[id].json : null;
    if (!cj || !Array.isArray(cj.proposals)) continue;
    cj.proposals.forEach((p, i) => allProposals.push({ id: (p.id || (id + '-P' + (i + 1))), fromChannel: id, ...p }));
  }
  const byTarget = {};
  for (const p of allProposals) { const t = p.to || '未指定'; (byTarget[t] = byTarget[t] || []).push(p.id); }
  const proposals = {
    schema: 'p209/interop-proposals/v2', version: '2.0.0', packageId: PACKAGE_ID, generatedAt: GENERATED_AT, status: 'proposals-only',
    boundary: '只出提案，不代改任何其他项目文件；是否采纳由各项目 owner / 用户裁定',
    summary: { total: allProposals.length, byTarget },
    proposals: allProposals,
  };

  const files = [
    { path: 'data/互通扩展索引-v2.json', text: jstr(index) },
    { path: 'data/回炉接口桥-v2.json', text: jstr(relearnBridge) },
    { path: 'data/证据接口桥-v2.json', text: jstr(evidenceBridge) },
    { path: 'data/考法接口桥-v2.json', text: jstr(examBridge) },
    { path: 'data/接口契约-v2.json', text: jstr(contract) },
    { path: 'data/提案-其他项目-v2.json', text: jstr(proposals) },
  ];

  const inputs = [
    pinOf(v1IdxAbs, 'v1 数据互通索引'), pinOf(v1LearnAbs, 'v1 学习吸收层'), pinOf(qmAbs, 'P-401 live question-map'),
    ...(candRel && fs.existsSync(candAbs) ? [pinOf(candAbs, 'P-200 candidate relations')] : []),
    ...CHANNELS.filter((id) => ch[id]).map((id) => ch[id].pin),
  ];
  const report = {
    schema: 'p209/interop-v2-build-report', packageId: PACKAGE_ID, generatedAt: GENERATED_AT,
    inputs, outputs: files.map((f) => ({ path: rel(path.join(HERE, f.path)), bytes: Buffer.byteLength(f.text, 'utf8'), sha256: sha256(Buffer.from(f.text, 'utf8')) })),
    problems,
  };
  const reportText = jstr(report);

  if (opts.write) {
    fs.mkdirSync(DATA, { recursive: true });
    fs.mkdirSync(REP, { recursive: true });
    for (const f of files) fs.writeFileSync(path.join(HERE, f.path), f.text, 'utf8');
    fs.writeFileSync(path.join(REP, 'build-report.json'), reportText, 'utf8');
  }
  return { files, report, reportText, index, relearnBridge, evidenceBridge, examBridge, contract, proposals, problems };
}

function keyCount(obj, pred) { let n = 0; for (const k of Object.keys(obj)) if (pred(obj[k])) n++; return n; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = buildAll({ write: true });
  const p = r.problems;
  console.log('P209_INTEROP_V2_BUILD ' + (p.length ? 'PROBLEMS ' + p.length + ' ' + p.join('; ') : 'OK') + ' outputs=' + r.files.length + ' channels=' + r.index.channels.filter((c) => c.sha256).length + '/4');
  for (const o of r.report.outputs) console.log('  ' + o.bytes + '\t' + o.sha256.slice(0, 16) + '\t' + o.path);
  if (p.length) process.exitCode = 1;
}
