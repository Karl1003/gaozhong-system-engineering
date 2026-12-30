import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(HERE, '../../../../..');
const WS = path.resolve(PROJ, '../..');
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const norm = (p) => p.replace(/\\/g, '/');

const SOURCES = {
  questionMap: 'content/learning/question-map.json',
  admissionStatus: 'content/learning/admission-status.json',
  types: 'content/learning/types.json',
  quizBanksDir: 'content/quiz/banks/',
  closeoutProposal: '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md',
  closeoutJson: '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.json',
};
const absWs = (rel) => path.join(WS, rel);
const absProj = (rel) => path.join(PROJ, rel);

const q = readJson(absWs(SOURCES.questionMap));
const admission = readJson(absWs(SOURCES.admissionStatus));
const types = readJson(absWs(SOURCES.types));
const closeout = readJson(absProj(SOURCES.closeoutJson));

const banks = new Map();
for (const f of fs.readdirSync(absWs(SOURCES.quizBanksDir)).filter((x) => x.endsWith('.json')).sort()) {
  const j = readJson(absWs(SOURCES.quizBanksDir + f));
  for (const item of j.items || []) {
    if (!banks.has(item.id)) banks.set(item.id, { bankFile: f, ...item });
  }
}

const META = [
  { projectId: 'P-211', sectionId: 'YW-1-1', subjectCode: 'YW', subjectName: '语文' },
  { projectId: 'P-213', sectionId: 'YY-0-2', subjectCode: 'YY', subjectName: '英语' },
  { projectId: 'P-212', sectionId: 'SX-4-4', subjectCode: 'SX', subjectName: '数学' },
  { projectId: 'P-214', sectionId: 'WL-3-4', subjectCode: 'WL', subjectName: '物理' },
  { projectId: 'P-215', sectionId: 'HX-1-2', subjectCode: 'HX', subjectName: '化学' },
  { projectId: 'P-216', sectionId: 'SW-1-2', subjectCode: 'SW', subjectName: '生物' },
];
const OBJECTIVE_KINDS = new Set(['choice', 'multi']);

const unlockSpecific = {
  'YW-1-1': {
    repairOwner: 'P-400 / P-402 / P-401',
    repairRequest: 'P-400 先裁定隔离样例题 deepen-KK.v1.json#items[57]（沁园春长沙名句默写）准入；P-402/P-401 将其挂入 question-map（status=active、结构化字段齐全）并补 YW-1-1 题型定义（types.json 当前无本节）；当前 needs-repair 0 条可修、question-map 条目 0。',
    repairMissing: '无 needs-repair 条目；缺口为 question-map 0 条/无 active、types.json 无 YW-1-1、样例题在隔离区未准入',
    repairAcceptance: 'node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs',
    objectiveOwner: 'P-400 / P-401 / P-402',
    objectiveRequest: '准入/补齐 YW-1-1 至少 1 道可判客观题并写入 question-map active（当前 0 条；隔离样例题待准入）；P-401/主线合入 objective_attempt 写入并回传真实 attempt。',
    objectiveAcceptance: 'question-map YW-1-1 active 客观≥1；node 回执/P-210/check-four-subjects.mjs；node 回执/P-203/check-samples.mjs',
    nodeCardNote: '无独立节点卡缺口记录（types.json 无 YW-1-1 本节定义）',
  },
  'YY-0-2': {
    repairOwner: 'P-400 / P-402 / P-401',
    repairRequest: 'P-400 先裁定隔离样例题 QJ-YY-YD-002-01（First Impressions — Han Jing 第一天结束时的感受）准入；P-402/P-401 将其挂入 question-map（status=active、结构化字段齐全）并补 YY-0-2 题型定义（types.json 当前无本节）；当前 needs-repair 0 条可修、question-map 条目 0。',
    repairMissing: '无 needs-repair 条目；缺口为 question-map 0 条/无 active、types.json 无 YY-0-2、样例题在隔离区未准入',
    repairAcceptance: 'node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs',
    objectiveOwner: 'P-400 / P-401 / P-402',
    objectiveRequest: '准入/补齐 YY-0-2 至少 1 道可判客观题（当前 0 条；隔离样例题待准入）；P-401/主线合入 objective_attempt 并回传真实 attempt。',
    objectiveAcceptance: 'question-map YY-0-2 active 客观≥1；node 回执/P-210/check-four-subjects.mjs；node 回执/P-203/check-samples.mjs',
    nodeCardNote: '无独立节点卡缺口记录（types.json 无 YY-0-2 本节定义）',
  },
  'SX-4-4': {
    repairOwner: 'P-402 / P-401',
    repairRequest: 'P-402 修复 SX-4-4 的 9 条 needs-repair（均缺 missing-answer + missing-solution：答案与解析；题号见本清单）；P-401 复核准入后 question-map status 转 active。',
    repairMissing: 'missing-answer、missing-solution（9 条，缺答案与解析）',
    repairAcceptance: '9 条 needs-repair 转 active 且 hasAnswer/hasSolution 齐全；node 回执/P-210/check-four-subjects.mjs',
    objectiveOwner: 'P-401 / 主线 / P-203',
    objectiveRequest: '按 P-203 归档候选回执/P-203/sx44-objective-samples-20plus.json（25 道：choice 17 / fill 8；status=candidate-pending-review、reviewStatus=待核）合入 SX-4-4 active 并写 question-map；或补足可判客观题使 active 客观≥1。',
    objectiveAcceptance: 'node 回执/P-203/check-samples.mjs；node 回执/P-210/check-four-subjects.mjs',
    nodeCardNote: '无节点卡缺口记录；active 29 条均为教材习题（exercise），非可判客观题',
  },
  'WL-3-4': {
    repairOwner: 'P-402 / P-401',
    repairRequest: 'P-402 修复 WL-3-4 的 7 条 needs-repair（均缺 missing-answer + missing-solution：答案与解析，先 TEXTBOOK-WL-143）；补 WL-3-4 节点卡（当前无节点卡）；P-401 复核后转 active。',
    repairMissing: 'missing-answer、missing-solution（7 条，缺答案与解析）+ WL-3-4 无节点卡',
    repairAcceptance: 'node 回执/P-214/check-physics-sample.mjs；node 回执/P-210/check-four-subjects.mjs',
    objectiveOwner: 'P-402 / P-401',
    objectiveRequest: '修复 7 条 needs-repair 转 active≥1 或补物理可判客观题；P-401/主线合入 objective_attempt 并回传真实 attempt。',
    objectiveAcceptance: 'question-map WL-3-4 active 客观≥1；node 回执/P-214/check-physics-sample.mjs；node 回执/P-210/check-four-subjects.mjs',
    nodeCardNote: 'WL-3-4 无节点卡（closeout gaps WL-3-4-G02，owner P-402 / P-206）',
  },
  'HX-1-2': {
    repairOwner: 'P-400 / P-402 / P-401',
    repairRequest: 'P-400 裁定隔离样例题 deepen-KK.v1.json#items[28]（离子大量共存判断）准入，或由 P-402 修复 9 条 needs-repair（均缺 missing-answer + missing-solution）；并补 HX-1-2 三张空节点卡（电离方程式、自由移动的离子、原子守恒与电荷守恒）；P-401 复核转 active。',
    repairMissing: 'missing-answer、missing-solution（9 条，缺答案与解析）或隔离样例题待准入；三张空节点卡',
    repairAcceptance: 'node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs',
    objectiveOwner: 'P-400 / P-402 / P-401',
    objectiveRequest: '准入隔离样例题或修复 9 条 needs-repair，使 HX-1-2 question-map active 客观≥1；P-401/主线合入 objective_attempt 并回传真实 attempt。',
    objectiveAcceptance: 'question-map HX-1-2 active 客观≥1；node 回执/P-210/check-four-subjects.mjs',
    nodeCardNote: 'HX-1-2 三张空节点卡：电离方程式、自由移动的离子、原子守恒与电荷守恒（closeout HX-1-2-G04）',
  },
  'SW-1-2': {
    repairOwner: 'P-400 / P-402 / P-401',
    repairRequest: 'P-400 裁定隔离样例题 deepen-KK.v1.json#items[40]（原核生物判断）准入，或由 P-402 修复 5 条 needs-repair（均缺 missing-answer + missing-solution）；并补 SW-1-2 节点卡（当前无节点卡）；P-401 复核转 active。',
    repairMissing: 'missing-answer、missing-solution（5 条，缺答案与解析）或隔离样例题待准入；SW-1-2 无节点卡',
    repairAcceptance: 'node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs',
    objectiveOwner: 'P-400 / P-402 / P-401',
    objectiveRequest: '准入隔离样例题或修复 5 条 needs-repair，使 SW-1-2 question-map active 客观≥1；P-401/主线合入 objective_attempt 并回传真实 attempt。',
    objectiveAcceptance: 'question-map SW-1-2 active 客观≥1；node 回执/P-210/check-four-subjects.mjs',
    nodeCardNote: 'SW-1-2 无节点卡（closeout SW-1-2-G03，owner P-402 / P-206）',
  },
};

function bankKindGroups(entries) {
  const m = new Map();
  for (const e of entries) {
    const b = banks.get(e.id);
    const key = b ? `${b.kind}|${b.type || ''}|${!!b.hasAnswer}|${!!b.hasSolution}` : 'NOT_IN_BANK||||';
    if (!m.has(key)) m.set(key, { kind: b ? b.kind : 'NOT_IN_BANK', type: b ? (b.type || '') : '', hasAnswer: b ? !!b.hasAnswer : null, hasSolution: b ? !!b.hasSolution : null, count: 0 });
    m.get(key).count += 1;
  }
  return [...m.values()].sort((a, b) => `${a.kind}|${a.type}`.localeCompare(`${b.kind}|${b.type}`));
}

const subjects = META.map((meta) => {
  const closeSubj = closeout.subjects.find((s) => s.sectionId === meta.sectionId);
  if (!closeSubj) throw new Error(`closeout 缺 ${meta.sectionId}`);
  const entries = q.entries.filter((e) => e.secId === meta.sectionId).sort((a, b) => a.id.localeCompare(b.id));
  const active = entries.filter((e) => e.status === 'active');
  const needsRepair = entries.filter((e) => e.status === 'needs-repair');
  const quarantined = entries.filter((e) => e.status === 'quarantined');
  const other = entries.filter((e) => !['active', 'needs-repair', 'quarantined'].includes(e.status));
  const statusCounts = { active: active.length, 'needs-repair': needsRepair.length, quarantined: quarantined.length };
  if (other.length) statusCounts.other = other.length;

  const defectMap = new Map();
  for (const e of needsRepair) {
    const defects = [...new Set(e.statusDefects || [])].sort();
    const key = defects.length ? defects.join('+') : '(none)';
    if (!defectMap.has(key)) defectMap.set(key, { defectKey: key, defects, count: 0, questionIds: [] });
    const g = defectMap.get(key);
    g.count += 1;
    g.questionIds.push(e.id);
  }
  const needsRepairDefects = [...defectMap.values()].sort((a, b) => a.defectKey.localeCompare(b.defectKey));

  let admissionMismatch = 0;
  for (const e of entries) {
    const st = admission.statuses[e.id];
    if (!st || st.status !== e.status || JSON.stringify([...(st.statusDefects || [])].sort()) !== JSON.stringify([...(e.statusDefects || [])].sort())) admissionMismatch += 1;
  }

  const activeBankKinds = bankKindGroups(active);
  const needsRepairBankKinds = bankKindGroups(needsRepair);
  const activeObjectiveCount = active.filter((e) => {
    const b = banks.get(e.id);
    return !!b && OBJECTIVE_KINDS.has(b.kind);
  }).length;
  const activeNonObjectiveCount = active.length - activeObjectiveCount;
  const kindReviewStatus = active.length === 0
    ? '无 active 条目，无需 kind 判定（question-map 计数 active=0 → active 客观=0）'
    : activeObjectiveCount === 0
      ? '待核（question-map 本身无 kind 字段；已引既有 closeout 结论：SX-4-4 active 29 全为教材主观题；banks 交叉核对 item.kind=exercise/教材习题，非 choice/multi 客观题 → 按既有口径 active 客观=0；若改“教材习题内可判客观子问”口径需另核）'
      : '待核（question-map 无 kind 字段；按 banks item.kind 初判存在客观条目，需 owner 复核）';

  const typesDefined = !!types.sections[meta.sectionId];
  const exam = closeSubj.examChain;
  const specific = unlockSpecific[meta.sectionId];
  const primary = exam.primary;
  const candidates = exam.candidates || [];
  const sample = closeSubj.sample || null;

  const unlockPath = {
    repairOrAdmit: {
      owner: specific.repairOwner,
      request: specific.repairRequest,
      missing: specific.repairMissing,
      nodeCardNote: specific.nodeCardNote,
      acceptance: specific.repairAcceptance,
      status: '待核（外部 owner 动作，未关闭）',
    },
    objectiveAdmission: {
      owner: specific.objectiveOwner,
      request: specific.objectiveRequest,
      acceptance: specific.objectiveAcceptance,
      status: '待核（外部 owner 动作，未关闭）',
    },
    questionCardMap: {
      owner: 'P-206 / P-300 / P-401',
      request: `在 content/knowledge/exam-structured/question-card-map.json 登记 ${meta.sectionId} 的题级 questionId 映射（当前文件不存在）；候选主卡 ${primary}（reviewStatus=待核；候选 ${candidates.join('、') || '无'}）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。`,
      primaryCandidate: primary,
      candidates,
      acceptance: 'question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs',
      status: '待核（题卡映射未确认）',
    },
    runtimeAttempt: {
      owner: 'P-401 / 主线',
      request: '主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。',
      acceptance: '应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭',
      status: '待核（主线运行态未合入）',
    },
    relearnDependency: {
      owner: 'P-201 / P-204',
      request: '待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。',
      acceptance: 'node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner）',
      status: '待闭（外部依赖，未关闭）',
    },
  };

  return {
    projectId: meta.projectId,
    sectionId: meta.sectionId,
    subjectCode: meta.subjectCode,
    subjectName: meta.subjectName,
    sectionTitle: closeSubj.sectionTitle,
    book: closeSubj.book,
    questionMap: {
      source: SOURCES.questionMap,
      secIdKeyPresentInCountsBySection: Object.prototype.hasOwnProperty.call(q.counts.bySection || {}, meta.sectionId),
      total: entries.length,
      active: active.length,
      needsRepair: needsRepair.length,
      quarantined: quarantined.length,
      statusCounts,
      activeIds: active.map((e) => e.id),
      needsRepairIds: needsRepair.map((e) => e.id),
      quarantinedIds: quarantined.map((e) => e.id),
      needsRepairDefects,
      needsRepairBankEvidence: needsRepairBankKinds,
      admissionStatusConsistent: admissionMismatch === 0,
      admissionMismatchCount: admissionMismatch,
    },
    objectiveActive: {
      count: activeObjectiveCount,
      activeTotal: active.length,
      nonObjectiveActiveCount: activeNonObjectiveCount,
      objectiveEligibleKinds: [...OBJECTIVE_KINDS],
      mapHasKindField: false,
      bankKinds: activeBankKinds,
      closeoutFact: closeSubj.interfaces?.evidence?.statusReason || '',
      reviewStatus: kindReviewStatus,
    },
    typesDefined,
    typesCount: typesDefined ? (types.sections[meta.sectionId].types || []).length : 0,
    sample,
    closeoutGaps: closeSubj.gaps || [],
    examChain: {
      status: '外部待闭（未通）',
      confirmed: false,
      usableAfterBackfill: false,
      directHitNow: false,
      questionIdMapping: false,
      primary: exam.primary,
      candidates,
      reviewStatus: '待核',
      questionCardMapPath: 'content/knowledge/exam-structured/question-card-map.json',
      questionCardMapExists: false,
      note: `${exam.note}；无 questionId 映射，本清单不写成已通`,
    },
    unlockPath,
    closureEffect: '不关闭任何格；仅供 owner 解锁排程，所有动作仍待核/待闭',
  };
});

const totalQuestions = subjects.reduce((n, s) => n + s.questionMap.total, 0);
const totalActive = subjects.reduce((n, s) => n + s.questionMap.active, 0);
const totalNeedsRepair = subjects.reduce((n, s) => n + s.questionMap.needsRepair, 0);
const totalQuarantined = subjects.reduce((n, s) => n + s.questionMap.quarantined, 0);
const totalActiveObjective = subjects.reduce((n, s) => n + s.objectiveActive.count, 0);
const totalActiveNonObjective = subjects.reduce((n, s) => n + s.objectiveActive.nonObjectiveActiveCount, 0);

const unmappedBySubject = {};
for (const e of q.unmapped || []) unmappedBySubject[e.subject || '?'] = (unmappedBySubject[e.subject || '?'] || 0) + 1;

const inventory = {
  schema: 'shouzhong/p200/p210-evidence-unlock-inventory/v1',
  date: '2026-12-30',
  title: 'P-210 六科证据链解锁清单（只读）',
  nature: '只读清单；不关闭任何格',
  boundary: '只读 question-map / admission-status / types / quiz banks / P-200 关闭清单提案；只写本子目录；不改 content、状态、回执、应用。',
  closure: {
    readonlyInventory: true,
    closesAnyCell: false,
    closedCells: [],
    note: '只读清单，不关闭任何格；六科证据/回炉仍为外部待闭，owner 动作全部标待核/待闭，不得把本清单写成已闭或 exam chain 已通。',
  },
  pathRoots: { workspace: '学业工作台', projectSystem: '盘点/项目体系' },
  sources: SOURCES,
  sourceHashes: {
    questionMap: sha256(absWs(SOURCES.questionMap)),
    admissionStatus: sha256(absWs(SOURCES.admissionStatus)),
    types: sha256(absWs(SOURCES.types)),
    closeoutProposal: sha256(absProj(SOURCES.closeoutProposal)),
    closeoutJson: sha256(absProj(SOURCES.closeoutJson)),
  },
  globalFacts: {
    questionMapCounts: q.counts,
    admissionStatusCounts: admission.counts,
    entriesCount: q.entries.length,
    unmappedBySubject,
    questionCardMapPath: 'content/knowledge/exam-structured/question-card-map.json',
    questionCardMapExists: fs.existsSync(absWs('content/knowledge/exam-structured/question-card-map.json')),
    examChainConclusion: '六科 exam chain 0/6 未通；无 questionId 映射；12 条候选全部待核；本清单不写成已通。',
    objectiveMetricNote: '可判客观题 active = 目标节 question-map active 条目中 banks item.kind ∈ {choice, multi} 的题目；question-map 本身无 kind 字段，SX-4-4 以既有 closeout 结论 + banks kind=exercise 交叉核对记 0，kind 口径标待核。',
  },
  summary: {
    sections: subjects.length,
    totalQuestions,
    active: totalActive,
    needsRepair: totalNeedsRepair,
    quarantined: totalQuarantined,
    activeObjective: totalActiveObjective,
    activeNonObjective: totalActiveNonObjective,
    closedCells: 0,
    allCellsClosed: false,
  },
  subjects,
};

function mdEscape(s) { return String(s ?? '').replace(/\|/g, '\\|'); }
function idList(ids) { return ids.length ? ids.map((x) => `\`${x}\``).join('、') : '无'; }
function defectLine(s) {
  if (!s.questionMap.needsRepairDefects.length) return '无（0 条）';
  return s.questionMap.needsRepairDefects.map((d) => `\`${d.defectKey}\` × ${d.count}`).join('；');
}
function bankKindLine(groups) {
  if (!groups.length) return '无';
  return groups.map((g) => `\`${g.kind}\`/${g.type || '—'} × ${g.count}（hasAnswer=${g.hasAnswer}，hasSolution=${g.hasSolution}）`).join('；');
}

const md = [];
md.push('# P-210 六科证据链解锁清单（只读）');
md.push('');
md.push('- 日期：2026-12-30');
md.push('- 性质：**只读清单，不关闭任何格**；六科证据/回炉仍外部待闭，owner 动作全部标待核/待闭。');
md.push('- 边界：只读 `content/learning/question-map.json`、`admission-status.json`、`types.json`、`content/quiz/banks/*` 与 `回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、既有 closeout；只写本目录；不改 content、状态、回执、应用。');
md.push('- 口径：`question-map` 本身**无 kind 字段**；可判客观题 active 按 `banks item.kind ∈ {choice, multi}` 交叉核对；SX-4-4 active 29 条按既有 closeout 结论 + banks `kind=exercise` 记为 active 客观 0，kind 口径标 **待核**，不臆断。');
md.push('');
md.push('## 0. 总盘（逐科计数；源：question-map.json）');
md.push('');
md.push('| 节 | 科 | 项目 | 挂题总数 | active | needs-repair | quarantined | active 客观 | active 非客观 |');
md.push('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const s of subjects) {
  md.push(`| ${s.sectionId} | ${s.subjectName} | ${s.projectId} | ${s.questionMap.total} | ${s.questionMap.active} | ${s.questionMap.needsRepair} | ${s.questionMap.quarantined} | ${s.objectiveActive.count} | ${s.objectiveActive.nonObjectiveActiveCount} |`);
}
md.push(`| **合计** | — | — | **${totalQuestions}** | **${totalActive}** | **${totalNeedsRepair}** | **${totalQuarantined}** | **${totalActiveObjective}** | **${totalActiveNonObjective}** |`);
md.push('');
md.push(`- 全局只读事实：question-map 条目 ${q.entries.length}（active ${q.counts.byStatus.active} / needs-repair ${q.counts.byStatus['needs-repair']} / quarantined ${q.counts.byStatus.quarantined}）；unmapped ${q.counts.unmapped}（无 YW/YY 条目）。`);
md.push(`- question-card-map.json 存在=\`${inventory.globalFacts.questionCardMapExists}\`；六科 exam chain 均**未通**、候选全部**待核**；本清单不关闭任何格。`);
md.push('');
md.push('## 1. 逐科证据链与解锁路径');
md.push('');
subjects.forEach((s, idx) => {
  md.push(`### 1.${idx + 1} ${s.sectionId} ${s.subjectName}（${s.projectId}）`);
  md.push('');
  md.push(`- 节标题：${s.sectionTitle}（${s.book}）`);
  md.push(`- question-map：total=${s.questionMap.total}｜active=${s.questionMap.active}｜needs-repair=${s.questionMap.needsRepair}｜quarantined=${s.questionMap.quarantined}（源：\`${s.questionMap.source}\`，secId=${s.sectionId}）`);
  md.push(`- needs-repair 缺陷分布：${defectLine(s)}`);
  md.push(`- needs-repair 具体题号（全部 ${s.questionMap.needsRepairIds.length} 条）：${idList(s.questionMap.needsRepairIds)}`);
  md.push(`- needs-repair 题库缺项证据（banks）：${bankKindLine(s.questionMap.needsRepairBankEvidence)}`);
  md.push(`- 可判客观题 active：${s.objectiveActive.count}（activeTotal=${s.objectiveActive.activeTotal}；active 题库 kind：${bankKindLine(s.objectiveActive.bankKinds)}；${s.objectiveActive.reviewStatus}）`);
  md.push(`- types 定义：${s.typesDefined ? `有（${s.typesCount} 型）` : '无（types.json 无本节）'}；样例：${s.sample?.questionId || '—'}（${s.sample?.status || '—'}）`);
  md.push(`- exam chain：${s.examChain.status}｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 \`${s.examChain.primary}\`（候选：${s.examChain.candidates.map((x) => `\`${x}\``).join('、')}；reviewStatus=${s.examChain.reviewStatus}）`);
  md.push(`- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。`);
  md.push('');
  md.push('| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |');
  md.push('| --- | --- | --- | --- | --- |');
  const u = s.unlockPath;
  md.push(`| 修复/准入 | ${mdEscape(u.repairOrAdmit.owner)} | ${mdEscape(u.repairOrAdmit.request)} ｜缺：${mdEscape(u.repairOrAdmit.missing)} | ${mdEscape(u.repairOrAdmit.acceptance)} | ${mdEscape(u.repairOrAdmit.status)} |`);
  md.push(`| 客观题准入 | ${mdEscape(u.objectiveAdmission.owner)} | ${mdEscape(u.objectiveAdmission.request)} | ${mdEscape(u.objectiveAdmission.acceptance)} | ${mdEscape(u.objectiveAdmission.status)} |`);
  md.push(`| 题卡映射 | ${mdEscape(u.questionCardMap.owner)} | ${mdEscape(u.questionCardMap.request)} | ${mdEscape(u.questionCardMap.acceptance)} | ${mdEscape(u.questionCardMap.status)} |`);
  md.push(`| 真实 attempt | ${mdEscape(u.runtimeAttempt.owner)} | ${mdEscape(u.runtimeAttempt.request)} | ${mdEscape(u.runtimeAttempt.acceptance)} | ${mdEscape(u.runtimeAttempt.status)} |`);
  md.push(`| 回炉依赖 | ${mdEscape(u.relearnDependency.owner)} | ${mdEscape(u.relearnDependency.request)} | ${mdEscape(u.relearnDependency.acceptance)} | ${mdEscape(u.relearnDependency.status)} |`);
  md.push('');
  md.push(`- 本清单对 ${s.sectionId} 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。`);
  md.push('');
});
md.push('## 2. 口径与未决（不得提前写已闭）');
md.push('');
md.push('- **不关闭任何格**：本清单为只读证据链解锁清单，六科证据/回炉外部待闭状态不变。');
md.push('- **SX-4-4 active 29 条**：question-map 仅给状态，无 kind 字段；既有 closeout 结论为“全为教材主观题”，banks 交叉核对 29 条均 `kind=exercise`（24 人教B版 + 5 教材习题），故 active 客观=0；若主线另定“教材习题内可判客观子问”口径，需另行待核。');
md.push('- **YW-1-1 / YY-0-2**：question-map 条目 0（无 active/needs-repair/quarantined 条目），不是“needs-repair 已修完”；样例题仍在隔离区，需 P-400/P-401/P-402 准入并补挂。');
md.push('- **needs-repair 30 条**：SX 9 + WL 7 + HX 9 + SW 5，缺陷均为 `missing-answer+missing-solution`（banks 对应 hasAnswer=false、hasSolution=false）；修复由 P-402/P-400、复核准入由 P-401，未完成前不得写成 active。');
md.push('- **exam chain**：六科 0/6 未通，无 questionId 映射，12 条候选全部 `reviewStatus=待核`；P-206/P-300 落 question-card-map 前不得写成已通。');
md.push('- **SX 25 道候选**：`回执/P-203/sx44-objective-samples-20plus.json` 为 `candidate-pending-review / reviewStatus=待核`，未合入 active；P-401/主线合入前不计为 active 客观题。');
md.push('- **回炉**：P-201/P-204 依赖 active 客观题 + P-401/主线真实 attempt；当前均未具备，回炉仍外部待闭。');
md.push('');

const mdText = md.join('\n');
const jsonPath = path.join(HERE, 'p210-evidence-unlock-inventory.json');
const mdPath = path.join(HERE, 'p210-evidence-unlock-inventory.md');
fs.writeFileSync(jsonPath, JSON.stringify(inventory, null, 2) + '\n', 'utf8');
fs.writeFileSync(mdPath, mdText, 'utf8');
console.log('built inventory:', JSON.stringify({ jsonPath, mdPath, summary: inventory.summary }));
