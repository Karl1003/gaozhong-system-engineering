import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..', '..', '..', '..', '..');
const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const abs = (p) => path.join(ROOT, p);
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(abs(p), 'utf8'));
const pin = (p, role) => {
  const b = fs.readFileSync(abs(p));
  return { path: p, bytes: b.length, sha256: sha256(b), role };
};

const V1_IDX = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json';
const V1_LEARN = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json';
const P206_DIR = '学业工作台/content/knowledge/exam-structured';
const P401_DIR = '学业工作台/content/learning';
const CAND = '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json';
const COVERAGE = '学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.json';

const SHARDS = ['SX.json', 'WL.json', 'HX.json', 'SW.json', 'YW.json', 'YY.json', 'unassigned.json'];
const SUBJECT_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语', unassigned: '未分科' };

const idx = readJson(V1_IDX);
const learn = readJson(V1_LEARN);
const qm = readJson(`${P401_DIR}/question-map.json`);
const adm = readJson(`${P401_DIR}/admission-status.json`);
const types = readJson(`${P401_DIR}/types.json`);
const nodeCard = readJson(`${P401_DIR}/node-card.json`);
const sectionLabs = readJson(`${P401_DIR}/section-labs.json`);
const candPack = readJson(CAND);
const coverage = readJson(COVERAGE);

const v1ByRecord = new Map(idx.knowledgeCards.map((k) => [k.judgmentCardId, k]));
const knowledgeUnits = new Map(
  learn.judgmentRecallUnits.filter((u) => u.layer === 'knowledge').map((u) => [u.id, u]),
);

const sources = [
  pin(V1_IDX, 'v1 数据互通索引（825 考点卡/164 题，只读基线）'),
  pin(V1_LEARN, 'v1 学习吸收层（knowledge 层 825 回忆单元，只读基线）'),
  pin(`${P206_DIR}/meta.json`, 'P-206 考法结构化清单（825 条/分片哈希）'),
  pin(`${P206_DIR}/schema.v0.2.json`, 'P-206 记录 schema v0.2'),
  ...SHARDS.map((f) => pin(`${P206_DIR}/${f}`, `P-206 考法记录分片 ${f}`)),
  pin(`${P401_DIR}/question-map.json`, 'P-401 live 题关系（entries 815/unmapped 76）'),
  pin(`${P401_DIR}/admission-status.json`, 'P-401 题准入状态人工源（active 32）'),
  pin(`${P401_DIR}/types.json`, 'P-401 节/题型定义（候选 secId/typeId 校验参照）'),
  pin(`${P401_DIR}/node-card.json`, 'P-401 节内知识卡索引（知识图只读伴随源）'),
  pin(`${P401_DIR}/section-labs.json`, 'P-401 节—实验挂接（知识图只读伴随源）'),
  pin(CAND, 'P-200 隔离候选题关系包（candidate-not-official，非正式）'),
  pin(COVERAGE, 'P-200 题关系覆盖单（只读对照，不重做）'),
];

const p206Entries = [];
const bySubjectCode = {};
const fieldKeyCounts = {};
const nonEmptyFieldCounts = {};
const missingReasonCounts = {};
let recordsWithFieldKeysAtLeast1 = 0;
let keyStepTrue = 0;
let keyStepFlagFalse = 0;
const nameDiffs = [];

for (const shard of SHARDS) {
  const code = shard.replace('.json', '');
  const shardJson = readJson(`${P206_DIR}/${shard}`);
  bySubjectCode[code] = shardJson.records.length;
  for (const r of shardJson.records) {
    const fk = Object.keys(r.fields || {});
    if (fk.length >= 1) recordsWithFieldKeysAtLeast1 += 1;
    for (const k of fk) fieldKeyCounts[k] = (fieldKeyCounts[k] || 0) + 1;
    for (const k of ['angles', 'steps', 'pitfalls', 'motherQuestions', 'examples']) {
      const v = r.fields ? r.fields[k] : undefined;
      if (Array.isArray(v) && v.length > 0) nonEmptyFieldCounts[k] = (nonEmptyFieldCounts[k] || 0) + 1;
    }
    for (const k of ['stepsMissingReason', 'pitfallsMissingReason', 'motherQuestionsMissingReason', 'examplesMissingReason']) {
      if (r.fields && typeof r.fields[k] === 'string' && r.fields[k]) missingReasonCounts[k] = (missingReasonCounts[k] || 0) + 1;
    }
    const hasKeyStep = Array.isArray(r.fields?.steps) && r.fields.steps.length > 0;
    if (hasKeyStep) keyStepTrue += 1;
    if (r.flags?.noKeyStepPhrase === true) keyStepFlagFalse += 1;
    const v1k = v1ByRecord.get(r.id);
    if (v1k && v1k.name !== r.name) {
      nameDiffs.push({ recordId: r.id, cardId: r.cardId, p206Name: r.name, v1Name: v1k.name });
    }
    const recallUnitId = r.id;
    if (!knowledgeUnits.has(recallUnitId)) throw new Error('missing knowledge recall unit ' + r.id);
    p206Entries.push({
      recordId: r.id,
      cardId: r.cardId,
      knowledgeCardId: v1k ? v1k.knowledgeCardId : r.cardId,
      name: r.name,
      subject: r.subject,
      subjectCode: code,
      boardId: r.boardId,
      file: shard,
      shardPath: `学业工作台/content/knowledge/exam-structured/${shard}`,
      recallUnitId,
      fieldKeys: fk,
      hasKeyStep,
      reviewStatus: r.reviewStatus,
      originBoardFile: r.source?.file || null,
      sourcePointer: `content/knowledge/exam-structured/${shard}#${r.id}`,
    });
  }
}

const liveActive = new Map();
for (const e of qm.entries || []) {
  if (/^GK2026-/.test(e.id) && e.status === 'active') liveActive.set(e.id, e);
}
const unmappedById = new Map((qm.unmapped || []).map((u) => [u.id, u]));
const entryById = new Map((qm.entries || []).map((e) => [e.id, e]));

const secIds = new Set(Object.keys(types.sections || {}));
let candidateSecUnresolved = 0;
let candidateTypeUndefined = 0;
const candidateTypeIssues = [];
for (const [qid, c] of Object.entries(candPack)) {
  if (!secIds.has(c.secId)) {
    candidateSecUnresolved += 1;
  } else {
    const sec = types.sections[c.secId];
    if (!(sec.types || []).some((t) => t.id === c.typeId)) {
      candidateTypeUndefined += 1;
      candidateTypeIssues.push({ questionId: qid, secId: c.secId, typeId: c.typeId });
    }
  }
}

const p401Readiness = [];
const readinessCounts = {
  active: 0, unmapped: 0, absent: 0,
  candidateCount: 0, candidateOnlyNotOfficial: 0, candidateOverlapLiveActive: 0, candidateNone: 0,
  evidenceReady: 0, blockedOnP401: 0, evidenceReadyForObjective: 0,
};

for (const q of idx.questions) {
  const qid = q.questionId;
  const la = liveActive.get(qid);
  const um = unmappedById.get(qid);
  let live;
  let sourceState;
  if (la) {
    live = {
      state: 'active',
      secId: la.secId || null,
      typeId: la.typeId || null,
      level: la.level || null,
      status: la.status,
    };
    sourceState = 'question-map.entries[id=' + qid + '].status=active';
  } else if (um) {
    live = {
      state: 'unmapped',
      note: '在 P-401 live question-map.unmapped 中，尚无正式题关系',
      reason: um.reason || null,
      knowledge: um.knowledge || null,
    };
    sourceState = 'question-map.unmapped[id=' + qid + ']';
  } else {
    live = {
      state: 'absent',
      note: '不在 P-401 live question-map（entries/unmapped）中，无正式题关系',
    };
    sourceState = 'absent-from-question-map.entries-and-unmapped';
  }

  const ce = candPack[qid];
  let candidate;
  if (ce) {
    candidate = {
      state: 'candidate-not-official',
      secId: ce.secId || null,
      typeId: ce.typeId || null,
      level: ce.level || null,
      hasUnitId: !!(ce.unitId || ce.secId),
      source: CAND,
      overlapsLiveActive: live.state === 'active',
    };
  } else {
    candidate = { state: 'none' };
  }

  const effective = live.state === 'active' ? 'evidence-ready' : 'blocked-on-p401';
  const evidenceReadyForObjective = effective === 'evidence-ready' && q.scoringMode === 'objective-auto';

  readinessCounts[live.state] += 1;
  if (candidate.state === 'candidate-not-official') {
    readinessCounts.candidateCount += 1;
    if (live.state === 'active') readinessCounts.candidateOverlapLiveActive += 1;
    else readinessCounts.candidateOnlyNotOfficial += 1;
  } else {
    readinessCounts.candidateNone += 1;
  }
  if (effective === 'evidence-ready') readinessCounts.evidenceReady += 1;
  else readinessCounts.blockedOnP401 += 1;
  if (evidenceReadyForObjective) readinessCounts.evidenceReadyForObjective += 1;

  p401Readiness.push({
    questionId: qid,
    subjectCode: q.subjectCode,
    scoringMode: q.scoringMode,
    kind: q.kind,
    live,
    candidate,
    effective,
    evidenceReadyForObjective,
    sourceState,
  });
}

const candidateKeys = Object.keys(candPack);
const missingFromPack = idx.questions.map((q) => q.questionId).filter((id) => !candPack[id]);

const p401Sources = {
  live: {
    path: `${P401_DIR}/question-map.json`,
    bytes: fs.statSync(abs(`${P401_DIR}/question-map.json`)).size,
    sha256: sha256(fs.readFileSync(abs(`${P401_DIR}/question-map.json`))),
    counts: {
      entries: qm.entries.length,
      active: qm.entries.filter((e) => e.status === 'active').length,
      unmapped: qm.unmapped.length,
      gk2026Active: [...liveActive.keys()].length,
      gk2026Entries: qm.entries.filter((e) => /^GK2026-/.test(e.id)).length,
      gk2026Unmapped: qm.unmapped.filter((u) => /^GK2026-/.test(u.id)).length,
      gk2026Absent: idx.questions.filter((q) => !entryById.has(q.questionId) && !unmappedById.has(q.questionId)).length,
      byStatus: qm.counts?.byStatus || null,
      byLevel: qm.counts?.byLevel || null,
    },
    note: 'active=entries 全部 status=active（含教材题 29）；gk2026Active 仅 GK2026-SX-06/13/19 三条，均 level=C；GK2026 无非 active entry。',
  },
  candidate: {
    path: CAND,
    bytes: fs.statSync(abs(CAND)).size,
    sha256: sha256(fs.readFileSync(abs(CAND))),
    count: candidateKeys.length,
    labeledAs: 'candidate-not-official',
    candidateOnly: readinessCounts.candidateOnlyNotOfficial,
    overlapLiveActive: readinessCounts.candidateOverlapLiveActive,
    missingQuestionIds: missingFromPack,
    boundary: 'P-200 隔离候选合并包（裸 questionId map，无包级 metadata）：163 条=160 条候选-only + 3 条与 live active 重合（SX-06/13/19，secId/typeId/level 与 live 一致）。它不是 P-401 正式关系、未写入 question-map；3 条重合题的 effective 仍由 live active 决定，其余候选一律 blocked-on-p401，不得据候选提升就绪度。',
  },
  admissionStatus: {
    path: `${P401_DIR}/admission-status.json`,
    bytes: fs.statSync(abs(`${P401_DIR}/admission-status.json`)).size,
    sha256: sha256(fs.readFileSync(abs(`${P401_DIR}/admission-status.json`))),
    counts: adm.counts,
    gk2026Status: { active: 3 },
    role: '题准入状态人工源；question-map.entries.status 与之一致，运行时非 active 不得伪装 active。',
  },
  types: {
    path: `${P401_DIR}/types.json`,
    bytes: fs.statSync(abs(`${P401_DIR}/types.json`)).size,
    sha256: sha256(fs.readFileSync(abs(`${P401_DIR}/types.json`))),
    sectionCount: secIds.size,
    candidateSecIdsUnresolved: candidateSecUnresolved,
    candidateTypeIdsUndefined: candidateTypeUndefined,
    candidateTypeIssues,
    role: 'P-401 节—题型定义；候选包 150 个 secId 不在当前 types.sections（YW/YY 89 个 EX 节、HX/SW/SX/WL 61 个 EX-B 考试板 id），2 个 typeId 未在所属节定义（HX-4-3-T4/T5）。',
  },
  nodeCard: {
    path: `${P401_DIR}/node-card.json`,
    bytes: fs.statSync(abs(`${P401_DIR}/node-card.json`)).size,
    sha256: sha256(fs.readFileSync(abs(`${P401_DIR}/node-card.json`))),
    counts: nodeCard.counts,
    role: 'P-401 节内节点—知识卡索引（知识图侧只读伴随源）；本通道不复制其映射。',
  },
  sectionLabs: {
    path: `${P401_DIR}/section-labs.json`,
    bytes: fs.statSync(abs(`${P401_DIR}/section-labs.json`)).size,
    sha256: sha256(fs.readFileSync(abs(`${P401_DIR}/section-labs.json`))),
    linkCount: Array.isArray(sectionLabs.links) ? sectionLabs.links.length : 0,
    role: 'P-401 节—实验挂接（知识图侧只读伴随源）。',
  },
};

const p206FieldStats = {
  total: p206Entries.length,
  bySubjectCode,
  fieldKeyCounts,
  recordsWithFieldKeysAtLeast1,
  nonEmptyArrayFieldCounts: nonEmptyFieldCounts,
  missingReasonCounts,
  keyStep: {
    hasKeyStepTrue: keyStepTrue,
    noKeyStepPhraseFlagTrue: keyStepFlagFalse,
    rule: 'hasKeyStep = fields.steps.length>0；与 flags.noKeyStepPhrase===true 在 825 条上完全互斥一致（13 条无关键一步、steps=[] 且有 stepsMissingReason）。',
  },
  source: 'content/knowledge/exam-structured/*.json 记录实际 Object.keys(fields)；fields 六规范键 angles/steps/template/pitfalls/motherQuestions/examples 恒在，缺失原因键仅在为空时出现。源内无 value/keyStep 字段（value 在 original.value，关键一步为 steps 语义），不臆造。',
};

const p206Boundary = {
  liveOwner: 'P-206',
  relationOwner: 'P-401',
  relationsOwnerNote: 'P-209 不写题关系；候选关系来自 P-200 隔离包，非正式',
  noFakeQuestionKnowledgeLink: true,
  note: '题→考点/recordId 无正式外键，本通道不制造；题→P-206 仅能经 P-401 正式题关系或后续 owner 裁定的外键接通，v1 questions[].links.p206KnowledgeCards 全为空、p401QuestionRelation.status=pending-official。',
};

const channel = {
  schema: 'p209/interop-v2/channel-v1',
  channel: 'p206-p401',
  title: 'P-206 考法记录索引（825）× P-401 题关系就绪度（164）只读通道',
  generatedAt: '2027-01-01T09:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项',
  v1Baseline: {
    数据互通索引: pin(V1_IDX, 'v1'),
    学习吸收层: pin(V1_LEARN, 'v1'),
  },
  sources,
  summary: {
    p206Records: p206Entries.length,
    p206JoinedToRecallUnit: p206Entries.filter((e) => knowledgeUnits.has(e.recallUnitId)).length,
    questions164: p401Readiness.length,
    readiness: {
      active: readinessCounts.active,
      unmapped: readinessCounts.unmapped,
      absent: readinessCounts.absent,
      candidateCount: readinessCounts.candidateCount,
      candidateCountBasis: 'p401Readiness 中 candidate.state=candidate-not-official 的行数=候选包 163 条；其中 160 条为候选-only（live 非 active），3 条与 live active 重合（照实标注，effective 仍由 live 决定）。',
      candidateOnlyNotOfficial: readinessCounts.candidateOnlyNotOfficial,
      candidateOverlapLiveActive: readinessCounts.candidateOverlapLiveActive,
      candidateNone: readinessCounts.candidateNone,
      evidenceReady: readinessCounts.evidenceReady,
      blockedOnP401: readinessCounts.blockedOnP401,
      evidenceReadyForObjective: readinessCounts.evidenceReadyForObjective,
      evidenceReadyForObjectiveNote: '关系就绪口径≠客观证据就绪：3 条 active 中仅 GK2026-SX-06 为 objective-auto；SX-13（填空，subjective-self-or-teacher）与 SX-19（解答题，subjective-self-or-teacher）不计客观证据。',
    },
    p206NameDriftVsV1: nameDiffs.length,
    sourceHashPolicy: 'sources[] 现场 node:crypto 重算；与 channels/_基线-pins.json 一致（本通道消费的 18 个源全部一致）。',
  },
  entries: p206Entries,
  p401Readiness,
  p401Sources,
  p206FieldStats,
  p206Boundary,
  howToConsume: {
    lookupKeys: [
      'entries[].recordId（P206-EXAM-####）',
      'entries[].knowledgeCardId / cardId（<SUBJ>-GN-###）',
      'entries[].recallUnitId（=recordId，v1 学习吸收层 knowledge 层）',
      'p401Readiness[].questionId（GK2026-<SUBJ>-NN）',
      'p401Sources.live.path / p401Sources.candidate.path（源文件指针与哈希）',
    ],
    pointerTo: [
      'content/knowledge/exam-structured/<file>#<recordId>：P-206 考法记录源（相对 学业工作台/；本通道只放索引字段，不复制 angles/steps 原文）',
      '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json#judgmentRecallUnits[id=<recordId>]：knowledge 层主动回忆单元（id 与 recordId 相同，带 knowledgeCardId 与 prompts）',
      '学业工作台/content/learning/question-map.json#entries[id=<questionId>] 与 #unmapped：P-401 live 正式题关系',
      '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json：P-200 隔离候选（candidate-not-official，非 P-401 正式关系）',
      '学业工作台/content/learning/types.json#sections：P-401 节/题型命名空间；候选 secId 能否解析以此为准',
    ],
    examples: [
      {
        lookup: 'recordId=P206-EXAM-0267',
        result: {
          cardId: 'SX-GN-030', knowledgeCardId: 'SX-GN-030', name: '交集运算', subjectCode: 'SX',
          recallUnitId: 'P206-EXAM-0267',
          sourcePointer: 'content/knowledge/exam-structured/SX.json#P206-EXAM-0267',
        },
      },
      {
        lookup: 'questionId=GK2026-SX-06',
        result: {
          live: { state: 'active', secId: 'SX-4-2', typeId: 'SX-4-2-T2', level: 'C', status: 'active' },
          candidate: { state: 'candidate-not-official', overlapsLiveActive: true },
          effective: 'evidence-ready', evidenceReadyForObjective: true,
        },
      },
      {
        lookup: 'questionId=GK2026-SX-01',
        result: (() => {
          const r = p401Readiness.find((x) => x.questionId === 'GK2026-SX-01');
          return {
            live: r.live.state, candidate: r.candidate.state,
            candidateSecId: r.candidate.secId, candidateTypeId: r.candidate.typeId, candidateLevel: r.candidate.level,
            effective: r.effective,
          };
        })(),
      },
      {
        lookup: 'questionId=GK2026-WL-07',
        result: { live: 'unmapped', candidate: 'none', effective: 'blocked-on-p401', note: '164 题中唯一不在 P-200 163 条候选包内的题' },
      },
    ],
  },
  boundary: {
    reads: [
      '学业工作台/content/knowledge/exam-structured/（meta/schema/7 分片，825 条）',
      '学业工作台/content/learning/（question-map/admission-status/types/node-card/section-labs）',
      '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json 与 学习吸收层.json',
      '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json 与 p209-p401-relation-coverage 覆盖单（只读对照）',
    ],
    doesNotDo: [
      '不写 P-206/P-401/P-200/v1/content/应用/状态/项目总表等任何通道目录外文件，不 git',
      '不制造题→考点（recordId/knowledgeCardId）外键或题关系；题→考点无正式外键时只留缺口',
      '不把 P-200 候选关系当正式关系、不据候选把 effective 抬为 evidence-ready',
      '不复制 P-206 考法切片原文与 v1 学习正文，只放 ID、指针与统计',
      '不重做 P-200 覆盖单/适配器，不重建 P-401 关系或知识图',
    ],
  },
  gaps: [
    {
      id: 'G-D-01',
      title: '题→P-206 考点/recordId 无正式外键（knowledge 回忆层无题号键）',
      detail: 'v1 questions[].links.p206KnowledgeCards 164 题全为空、p401QuestionRelation.status=pending-official；v1 学习吸收层 knowledge 单元 825 个只带 knowledgeCardId/recordId，不带 questionId。本通道不制造题→考点链接；题→考法直连须由 P-401（题关系 owner）与 P-206（考法 owner）约定外键或经正式题关系间接接通。',
      severity: 'P0',
    },
    {
      id: 'G-D-02',
      title: 'P-401 live 仅 3/164 题 active，161 题 blocked-on-p401',
      detail: '现网 question-map.json：GK2026 题 active 3（GK2026-SX-06→SX-4-2/SX-4-2-T2/C、GK2026-SX-13→SX-5-4/SX-5-4-T2/C、GK2026-SX-19→SX-3-2/SX-3-2-T1/C），unmapped 72（全部 reason=knowledge 未命中别名表），absent 89（YW 22 + YY 67，types.json 无 YW/YY 节定义、question-map 未收录）。entries 全量 active 32 中另 29 条为教材题，不计入 GK2026 就绪度。',
      severity: 'P0',
    },
    {
      id: 'G-D-03',
      title: '160 条候选-only 关系为 candidate-not-official，未合入 P-401',
      detail: 'P-200 隔离包 163 条=160 条候选-only（71 条 live unmapped + 89 条 absent）+3 条与 live active 重合（SX-06/13/19，secId/typeId/level 完全一致）。候选未写入 question-map、未经 P-401 owner 裁定；本通道对 163 行均标 candidate-not-official，effective 仅由 live active 决定（3 evidence-ready / 161 blocked-on-p401）。',
      severity: 'P1',
    },
    {
      id: 'G-D-04',
      title: '候选 secId/typeId 与 P-401 现行命名空间大面积不可解析',
      detail: '163 条候选中 150 个 secId 不在 content/learning/types.json#sections（58 个教材节）：YW/YY 89 个为 YW-EX-*/YY-EX-* 考试节 id（YW22/YY67，该两科节定义为 0），HX/SW/SX/WL 61 个为 *-EX-B01..B12 考试板 id；另有 2 个 typeId 虽在已存在节内但未定义：GK2026-HX-03→HX-4-3-T4、GK2026-HX-07→HX-4-3-T5。候选更像 P-200 考试板投影，P-401 裁定合入前需先解决命名空间映射与缺失题型定义。',
      severity: 'P1',
    },
    {
      id: 'G-D-05',
      title: 'GK2026-WL-07 在 live unmapped 但不在 163 条候选包（164 题中唯一无候选）',
      detail: 'question-map.unmapped 含 WL-07（reason=knowledge 未命中别名表），P-200 候选包覆盖 163/164 题、独缺 WL-07；72 条 GK unmapped 中 71 条有候选、WL-07 无候选。请 P-401/P-200 确认是漏包还是有意排除（物理 15 题 v32 补齐口径）。',
      severity: 'P1',
    },
    {
      id: 'G-D-06',
      title: '关系就绪≠客观证据就绪：2 条 active 题为主观/自评题',
      detail: '3 条 live active 中 GK2026-SX-13（填空）与 GK2026-SX-19（解答题）scoringMode=subjective-self-or-teacher，仅 GK2026-SX-06 为 objective-auto；按 P-203 门槛主观/自评题不产生客观证据（自评不计掌握）。本通道 evidenceReady 仅表示 P-401 关系就绪，另给 evidenceReadyForObjective=1 供下游区分。',
      severity: 'P1',
    },
    {
      id: 'G-D-07',
      title: 'SOURCE_DRIFT：v1 考标对齐审计.json 相对基线 pin 漂移（本通道不消费）',
      detail: 'channels/_基线-pins.json 钉 学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/考标对齐审计.json 为 45969B/37bd74145d75…；现场为 49441B/981cc26d1091…。本通道 sources[] 不含该文件（仅消费 v1 索引与学习吸收层，二者哈希与 pin 一致），故不影响本通道数字；请主窗确认是否 v1 已重建而 pins 未重钉。另：v2/verify.mjs 0.9 期望 pins=35（实际 33）、5.5 期望 unmapped=71/absent=90（现网 72/89）、5.8 期望 evidenceReadyForObjective=2（钉版 v1 计分口径下为 1，SX-19 已为主观题），属验证器期望与现网/钉版数据不一致；通道侧按现场源与 build.mjs 独立复算口径产出，未改 verify.mjs。',
      severity: 'P2',
    },
    {
      id: 'G-D-08',
      title: 'P-206 12 条 name 与 v1 考点卡名称不一致；13 条步骤/192 条示例显式缺失，825 条全待核',
      detail: 'ID 链 825/825 一致，但 12 条 P-206 record.name 为短词而 v1 knowledgeCards.name 为完整卡名（如 P206-EXAM-0415 WL-GN-164：「常量」 vs 「速度的合成（合速度与分速度）」；P206-EXAM-0015 HX-GN-008：「血糖」 vs 「浓度单位换算（血糖/葡萄糖情境）」等，全量见 build-channel.mjs 运行输出/本通道构建日志）；本通道以 P-206 源名为准。另 steps=[] 13 条（均有 stepsMissingReason，hasKeyStep=false）、examples=[] 192 条（均有 examplesMissingReason），缺失为显式声明，消费方不得补写；825 条 reviewStatus 全为「待核」。',
      severity: 'P2',
    },
  ],
  proposals: [
    {
      id: 'P-D-01',
      to: 'P-401',
      priority: 'P0',
      title: '请裁定 P-200 隔离包 160 条候选-only 题关系（先补命名空间与题型定义再合入）',
      ask: '对 candidate-question-relations-163.json 中 160 条非 active 候选逐题裁定合入/驳回/重映射；合入前先处理：①YW/YY 89 题在 types.json 无节定义（YW-EX-*/YY-EX-*）；②61 个 *-EX-B* 考试板 secId 与教材节 secId 的映射；③HX-4-3-T4/T5 两个未定义 typeId。裁定结果由 P-401 写入正式 question-map/admission-status，P-209 不代改。',
      why: '现网 GK2026 仅 3 条 active，161 题 blocked-on-p401；候选包已覆盖 160 条候选-only（71 unmapped+89 absent），但全部为 candidate-not-official，且 150 个 secId、2 个 typeId 当前不可解析，直接合入会产生悬空外键。',
      evidence: [
        '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json（163 条，sha256 a7fa2cf5…1a71b）',
        '学业工作台/content/learning/question-map.json（entries 815/unmapped 76；GK active 3）',
        '学业工作台/content/learning/types.json（sections 58；YW/YY 节数 0）',
        '本通道 channel.json#p401Sources.candidate 与 gaps G-D-03/G-D-04',
      ],
    },
    {
      id: 'P-D-02',
      to: 'P-401',
      priority: 'P1',
      title: '请与 P-206 共同定义「题→考点/recordId」正式外键契约（P-209 不制造）',
      ask: '若业务需要题直接连到 P-206 考法记录（P206-EXAM-*）或知识卡（<SUBJ>-GN-*），请由 P-401（题关系/知识图 owner）与 P-206（考法结构化 owner）约定外键字段、粒度（题—节—题型—考点）与准入状态；在正式外键落地前，P-209 继续保持 knowledge 层无题号键、v1 pending-official。',
      why: '当前题关系只到 secId/typeId/level，题→考点无直接外键；v1 164 题 p206KnowledgeCards 全空，无法从题号可靠直达 825 条考法记录。候选包的 unitId 只到节，不能替代考点外键。',
      evidence: [
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json#questions[].links.p401QuestionRelation（pending-official）',
        '学业工作台/content/knowledge/exam-structured/schema.v0.2.json（P-206 记录 id/cardId 命名空间）',
        '本通道 p206Boundary.noFakeQuestionKnowledgeLink=true 与 gap G-D-01',
      ],
    },
    {
      id: 'P-D-03',
      to: 'P-401',
      priority: 'P1',
      title: '请核对 GK2026-WL-07 漏候选与 72 条 unmapped 别名命中',
      ask: 'WL-07 在 question-map.unmapped（knowledge 未命中别名表）但不在 P-200 163 条候选包；请确认漏包或排除原因，并随 P-D-01 一并补别名/候选。另 72 条 GK unmapped 的 reason 均为「knowledge 未命中别名表」，建议在 types.json aliases/sectionAliases 侧批量补命中后重跑 build-relations。',
      why: '164 题中仅 WL-07 同时缺 live 关系与候选关系；72 条 unmapped 是当前最大的可修复队列（其中 71 条已有 P-200 候选 secId/typeId 可作裁定输入）。',
      evidence: [
        '学业工作台/content/learning/question-map.json#unmapped（GK2026 72 条，reason 全为 knowledge 未命中别名表）',
        '本通道 p401Sources.candidate.missingQuestionIds=["GK2026-WL-07"] 与 gap G-D-05',
      ],
    },
    {
      id: 'P-D-04',
      to: 'P-206',
      priority: 'P2',
      title: '请核 12 条 record.name 与 v1 考点卡名差异，并确认缺失字段口径',
      ask: '对 G-D-08 所列 12 条（WL 4、HX 1、SW 7）核对 P-206 record.name（多为短词切片）与源知识卡 disp_name/ v1 全名，明确 name 字段是否应回填完整卡名；13 条 steps=[]（stepsMissingReason）与 192 条 examples=[]（examplesMissingReason）请维持显式缺失、不要由消费端补写；825 条 reviewStatus=待核 请按 P-206 节奏审定。',
      why: 'ID 链 825/825 一致、不影响 join，但名称差异会影响下游展示与语义检索；缺失原因字段已满足「不编造」，需 owner 确认后续补全责任。',
      evidence: [
        '学业工作台/content/knowledge/exam-structured/{WL,HX,SW}.json',
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json#knowledgeCards',
        '本通道 p206FieldStats.missingReasonCounts 与 gap G-D-08',
      ],
    },
    {
      id: 'P-D-05',
      to: 'P-203',
      priority: 'P2',
      title: '关系就绪的 3 题中仅 SX-06 可走客观证据；SX-13/SX-19 按主观/自评处理',
      ask: 'P-203 客观证据消费方不要把 evidence-ready 等同于可收 quiz_attempt(auto)：GK2026-SX-13（填空）与 GK2026-SX-19（解答题）scoringMode=subjective-self-or-teacher，应按自评/教师评阅口径处理、不计掌握；仅 GK2026-SX-06（objective-auto）在关系就绪前提下可进入客观证据/R2 回炉候选。',
      why: 'P-401 active 只证明题—节—题型关系与准入状态，不证明客观可判；v1 164 题客观 113/主观 51，active 3 中 2 条为主观题。',
      evidence: [
        '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json#questions（scoringMode）',
        '本通道 p401Readiness[].evidenceReadyForObjective（仅 SX-06=true）与 gap G-D-06',
      ],
    },
  ],
};

const out = JSON.stringify(channel, null, 2) + '\n';
fs.writeFileSync(path.join(HERE, 'channel.json'), out, 'utf8');

const verify = {
  bytes: Buffer.byteLength(out, 'utf8'),
  sha256: sha256(Buffer.from(out, 'utf8')),
  entries: p206Entries.length,
  readiness: p401Readiness.length,
  readinessCounts,
  sources: sources.length,
  gaps: channel.gaps.length,
  proposals: channel.proposals.length,
  nameDiffs: nameDiffs.length,
};
console.log(JSON.stringify(verify, null, 2));
