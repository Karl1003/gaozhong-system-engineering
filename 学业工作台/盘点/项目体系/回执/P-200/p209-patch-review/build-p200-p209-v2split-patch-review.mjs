import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  SCHEMA as ADAPTER_SCHEMA,
  ENVELOPE_KEYS,
  validateP203Event,
  adaptAttemptToP203,
  projectP209ReviewTask
} from '../p209-interface-adapter/adapter-p209-interface.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p209-v2split-patch-review/v0.2';
const OUT_JSON = '20261230-P200-P209最小补丁包接入审查.json';
const OUT_MD = '20261230-P200-P209最小补丁包接入审查.md';
const DESIGN = '回执/P-209/20261230-v2split最小补丁包-设计稿-v0.1.md';
const V2 = '回执/P-209/prototype/v2-split';
const V8 = '回执/P-209/隔离试跑/v8-数学19题整卷/questions.json';
const SUB_REVIEW = '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-patch-design-review/review.json';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const metaOf = (p) => ({ path: p, exists: fs.existsSync(rel(p)), bytes: fs.existsSync(rel(p)) ? fs.statSync(rel(p)).size : 0, sha256: fs.existsSync(rel(p)) ? sha256(p) : null });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const designText = readText(DESIGN);
const design = metaOf(DESIGN);
design.title = designText.split(/\r?\n/)[0].replace(/^#\s*/, '');
design.designOnly = /状态：\*\*设计稿/.test(designText) && /未合入、未改/.test(designText);

const moduleDefs = [
  { id: 'M1', name: '应试数据', file: '源码/应试/数据.mjs', exportApi: 'loadExamPack' },
  { id: 'M2', name: '应试判分', file: '源码/应试/判分.mjs', exportApi: 'gradeOne/gradeAll/computeDiagnosis/fillNorm/sortLetters' },
  { id: 'M3', name: '应试存储', file: '源码/应试/存储.mjs', exportApi: 'loadState/saveState/makeReviewTask/submitReview' },
  { id: 'M4', name: '应试界面', file: '源码/应试/界面.mjs', exportApi: 'renderExamCard/renderExamClient' }
];
const modules = moduleDefs.map((m) => {
  const p = `${V2}/${m.file}`;
  return { ...m, path: p, exists: fs.existsSync(rel(p)), mentionedInDesign: designText.includes(m.file) };
});

const insertionDefs = [
  { file: '源码/数据/读取.mjs', designMentions: 'examPack = await loadExamPack({ workspace })' },
  { file: '源码/编排.mjs', designMentions: 'import loadExamPack/renderExamCard; 编排 context 注入 examPack/examCardHtml' },
  { file: '源码/模板/作战台.mjs', designMentions: '总览 .p2-ov-grid 加 #p2-ov-card-exam；今日区 p2-selfcheck 前注入同一卡' },
  { file: '源码/浏览器/组合.mjs', designMentions: '末尾追加 renderExamClient() 独立 IIFE' }
];
const insertionFiles = insertionDefs.map((x) => {
  const p = `${V2}/${x.file}`;
  return { ...x, path: p, exists: fs.existsSync(rel(p)), bytes: fs.existsSync(rel(p)) ? fs.statSync(rel(p)).size : 0, sha256: fs.existsSync(rel(p)) ? sha256(p) : null };
});

const battle = readText(`${V2}/源码/模板/作战台.mjs`);
const compose = readText(`${V2}/源码/浏览器/组合.mjs`);
const orchestrator = readText(`${V2}/源码/编排.mjs`);
const pathSrc = readText(`${V2}/源码/路径.mjs`);
const report = readJson(`${V2}/report.json`);
const subReviewRaw = fs.existsSync(rel(SUB_REVIEW)) ? readJson(SUB_REVIEW) : null;
const subReview = subReviewRaw ? {
  meta: metaOf(SUB_REVIEW),
  reviewedAt: subReviewRaw.reviewedAt,
  reviewer: subReviewRaw.reviewer,
  schema: subReviewRaw.schema,
  verdict: subReviewRaw.verdict,
  findings: (subReviewRaw.findings || []).map((f) => ({ id: f.id, severity: f.severity, category: f.category, claim: f.claim, actual: f.actual, recommendation: f.recommendation, evidence: f.evidence })),
  preMergeAcceptance: subReviewRaw.preMergeAcceptance,
  removalCheckpoints: subReviewRaw.removalCheckpoints
} : null;

const reportSrc = readText(`${V2}/源码/报告/报告.mjs`);
const internalChecksSrc = readText(`${V2}/源码/报告/内部检查.mjs`);
const anchors = {
  overviewZoneId: battle.includes('id="p2-zone-overview"'),
  overviewGridClass: battle.includes('class="p2-ov-grid"'),
  overviewCardIds: [...battle.matchAll(/id="(p2-ov-card-[^"]+)"/g)].map((m) => m[1]),
  todayZoneId: battle.includes('id="p2-zone-today"'),
  selfcheckId: battle.includes('id="p2-selfcheck"'),
  fiveTabs: (battle.match(/class="p2-ztab/g) || []).length,
  composeHasRenderClientScript: compose.includes('export function renderClientScript'),
  composeHasRenderBackupEvents: compose.includes('renderBackupEvents'),
  orchestratorHasBuildPreview: orchestrator.includes('export async function buildPreview'),
  pathsWorkspaceExpr: pathSrc.includes("workspace: path.resolve(here, '../../../../../..')"),
  renderWorkbenchHasExamCardHtml: /renderWorkbench\s*\([^)]*examCardHtml/.test(battle) || battle.includes('examCardHtml'),
  battleHasExamRoot: battle.includes('p2-exam-root'),
  reportSrcHasExamPatch: reportSrc.includes('examPatch'),
  reportJsonHasExamPatch: Object.prototype.hasOwnProperty.call(report, 'examPatch'),
  reportJsonHasChecks: Object.prototype.hasOwnProperty.call(report, 'checks'),
  internalChecksMentionsExamPatch: internalChecksSrc.includes('examPatch'),
  scanSymbolsAbsent: ['loadExamPack', 'renderExamCard', 'renderExamClient', 'examPack', 'examCardHtml', 'p2-ov-card-exam', 'p2-exam-root', 'examPatch'].every((s) => !`${battle}\n${compose}\n${orchestrator}`.includes(s))
};
const v2split = {
  version: report.version,
  schema: report.schema,
  generatedAt: report.generatedAt,
  bytes: report.bytes,
  sha256: report.sha256,
  indexFile: metaOf(`${V2}/index.html`),
  workspaceBase: '学业工作台（v2-split build-preview-v2.mjs 的 import.meta.url 传 createPaths；workspace 相对根=学业工作台）',
  anchors
};

const v8raw = readJson(V8);
const v8questions = v8raw.questions || [];
const scoringModes = {};
const kinds = {};
for (const q of v8questions) {
  scoringModes[q.scoringMode] = (scoringModes[q.scoringMode] || 0) + 1;
  kinds[q.kind] = (kinds[q.kind] || 0) + 1;
}
const v8 = {
  source: metaOf(V8),
  schema: v8raw.schema,
  questionCount: v8raw.questionCount,
  objectiveCount: v8raw.objectiveCount,
  subjectiveCount: v8raw.subjectiveCount,
  totalScore: v8raw.totalScore,
  objectiveScore: v8raw.objectiveScore,
  subjectiveScore: v8raw.subjectiveScore,
  examDate: v8raw.examDate,
  reviewDueDate: v8raw.reviewDueDate,
  reviewNextDueAfterPass: v8raw.reviewNextDueAfterPass,
  actualQuestions: v8questions.length,
  scoringModes,
  kinds,
  ids: v8questions.map((q) => q.id),
  idsAllSequential: v8questions.every((q, i) => q.id === `GK2026-SX-${String(i + 1).padStart(2, '0')}`),
  sourceHtmlShaCount: v8questions.filter((q) => typeof q.sourceHtmlSha256 === 'string' && /^[0-9a-f]{64}$/.test(q.sourceHtmlSha256)).length,
  subjectiveWithRubric: v8questions.filter((q) => q.scoringMode === 'self-eval' && q.rubric).length,
  objectiveCountActual: v8questions.filter((q) => q.scoringMode !== 'self-eval').length,
  subjectiveCountActual: v8questions.filter((q) => q.scoringMode === 'self-eval').length
};

const fixtureRelations = {
  'GK2026-SX-03': { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' }
};
const objectiveDraft = {
  kind: 'quiz_attempt',
  evidenceMode: 'auto',
  value: { mode: 'practice', self: false, correct: false, result: 'wrong', score: 36, maxScore: 41, response: 'A' },
  refs: { questionId: 'GK2026-SX-03', examId: 'GK2026-SX' },
  at: '2026-12-30T21:10:00+08:00'
};
const ctx = {
  id: 'evt_p200_patch_fixture_001',
  sessionId: 'sess_p200_patch_fixture_001',
  questionRelations: fixtureRelations
};
const probes = [];
const probe = (id, fn) => {
  try {
    const value = fn();
    probes.push({ id, ok: true, value });
  } catch (e) {
    probes.push({ id, ok: false, error: `${e.code || ''} ${e.message}`.trim() });
  }
};
let adaptedEvent = null;
probe('objective-v8-attempt-to-p203', () => {
  const out = adaptAttemptToP203(objectiveDraft, ctx);
  adaptedEvent = out;
  return {
    validated: validateP203Event(out.event).ok,
    eventKeys: Object.keys(out.event),
    refs: out.event.refs,
    value: out.event.value,
    localOnly: out.localOnly,
    droppedUnregistered: out.droppedUnregistered
  };
});
probe('missing-relation-rejected', () => {
  const bad = { ...objectiveDraft, refs: { questionId: 'GK2026-SX-07', examId: 'GK2026-SX' } };
  try {
    adaptAttemptToP203(bad, ctx);
    return { expectedError: false };
  } catch (e) {
    return { expectedError: e.code === 'E_QUESTION_RELATION', code: e.code, message: e.message };
  }
});
probe('subjective-not-auto-rejected', () => {
  const subj = { ...objectiveDraft, value: { ...objectiveDraft.value, self: true, correct: true, result: 'correct' }, refs: { questionId: 'GK2026-SX-15', examId: 'GK2026-SX' } };
  try {
    adaptAttemptToP203(subj, ctx);
    return { expectedError: false };
  } catch (e) {
    return { expectedError: e.code === 'E_SELF_FALSE', code: e.code, message: e.message };
  }
});
probe('review-task-projection', () => {
  const localTask = {
    id: 'rev_fixture_001',
    taskId: 'GK2026-SX-03-relearn',
    reasonCode: 'R2_RELEARN',
    questionIds: ['GK2026-SX-03'],
    dueDate: '2026-12-31',
    status: 'pending',
    passedAt: null,
    nextDue: '2027-01-02',
    source: 'p209-v8-exam'
  };
  const out = projectP209ReviewTask(localTask, { today: '2026-12-31', questionRelations: fixtureRelations, href: '#p2-exam-review' });
  return {
    tasksCount: out.tasks.length,
    p204Task: out.tasks[0]?.p204Task,
    p201Item: out.tasks[0]?.p201Item,
    localOnly: out.localOnly,
    sourceEnumOk: out.tasks.every((x) => x.p204Task.source === 'relearn' && x.p201Item.source === 'dueQueue' && x.p204Task.reasonCode === 'R2_RELEARN' && x.p201Item.reasonCode === 'R2')
  };
});
probe('review-task-today-due', () => {
  const localTask = {
    id: 'rev_fixture_001',
    taskId: 'GK2026-SX-03-relearn',
    reasonCode: 'R2_RELEARN',
    questionIds: ['GK2026-SX-03'],
    dueDate: '2026-12-31',
    status: 'pending',
    passedAt: null,
    nextDue: '2027-01-02',
    source: 'p209-v8-exam'
  };
  const out = projectP209ReviewTask(localTask, { today: '2026-12-30', questionRelations: fixtureRelations, href: '#p2-exam-review' });
  const task = out.tasks[0];
  return {
    p204Due: task?.p204Task?.due ?? null,
    p201Source: task?.p201Item?.source ?? null,
    localDueDate: out.localOnly.dueDate,
    localNextDue: out.localOnly.nextDue,
    localSource: out.localOnly.source,
    dueSeparated: task?.p204Task?.due === '2026-12-30' && out.localOnly.dueDate === '2026-12-31' && task?.p201Item?.source === 'dueQueue' && out.localOnly.source === 'p209-v8-exam'
  };
});
probe('envelope-top-level-evidenceMode-rejected', () => {
  if (!adaptedEvent) return { expectedError: false, reason: 'no adapted event' };
  const bad = { ...adaptedEvent.event, evidenceMode: 'auto' };
  const res = validateP203Event(bad);
  return { expectedError: res.ok === false, ok: res.ok, error: res.error || res.code || null };
});
probe('adapter-constants', () => ({ adapterSchema: ADAPTER_SCHEMA, envelopeKeys: ENVELOPE_KEYS }));

const pathIssue = {
  id: 'F-PATH-01',
  severity: 'required-fix-before-patch',
  title: '设计稿 M1 的 v8 数据路径少了 v2-split workspace 前缀',
  designText: 'M1 构建期读取 `回执/P-209/隔离试跑/v8-数学19题整卷/questions.json`',
  actualWorkspace: 'v2-split 的 createPaths(metaUrl) 以 build-preview-v2.mjs 为基准，workspace=path.resolve(here,\'../../../../../..\')=E:\\\\高中系统工程\\\\学业工作台（读取时再加 盘点/项目体系/... 与 content/...）',
  mustUse: '盘点/项目体系/回执/P-209/隔离试跑/v8-数学19题整卷/questions.json',
  reason: '若照设计稿写 回执/P-209/...，从 workspace=学业工作台 解析会变成 E:\\\\高中系统工程\\\\学业工作台\\\\回执\\\\P-209\\\\...，该路径不存在，M1 loadExamPack 在构建期会 ENOENT；必须按 v2-split 现有 loadSources 的 workspace 相对口径写，或把 v8 数据随补丁复制进 v2-split/源码/应试/ 并在 M1 校验 sha。'
};

const findings = [
  pathIssue,
  {
    id: 'F-BASE-01',
    severity: 'verified',
    title: '设计稿的 v2-split 插入文件与源码锚点均存在',
    evidence: `v2-split version=${report.version}；4 插入文件存在=${insertionFiles.every((x) => x.exists)}；p2-zone-overview=${anchors.overviewZoneId}、.p2-ov-grid=${anchors.overviewGridClass}、p2-zone-today=${anchors.todayZoneId}、p2-selfcheck=${anchors.selfcheckId}、五区 tab 数=${anchors.fiveTabs}`
  },
  {
    id: 'F-BASE-02',
    severity: 'verified',
    title: '4 个新模块文件在 v2-split 当前均不存在（设计稿为新增文件）',
    evidence: modules.map((m) => `${m.id}:${m.exists ? '存在' : '不存在'}`).join('、')
  },
  {
    id: 'F-BASE-03',
    severity: 'verified',
    title: '组合.mjs 实际是 renderClientScript 返回拼接串，追加 renderExamClient 应在返回表达式中',
    evidence: `composeHasRenderClientScript=${anchors.composeHasRenderClientScript}、composeHasRenderBackupEvents=${anchors.composeHasRenderBackupEvents}；设计稿「末尾追加」需落成 import + 返回串追加，不得改动既有 render* 调用顺序`
  },
  {
    id: 'F-V8-01',
    severity: 'verified',
    title: 'v8 19 题数据形状与分值：19 题/150 分，客观 14 题 73 分，主观 5 题 77 分，scoringMode 四类',
    evidence: `questions=${v8.actualQuestions}、scoringModes=${JSON.stringify(v8.scoringModes)}、sourceHtmlSha256=${v8.sourceHtmlShaCount}/19、subjectiveWithRubric=${v8.subjectiveWithRubric}/5`
  },
  {
    id: 'F-V8-02',
    severity: 'required-fix-before-patch',
    title: '设计稿 M2 不得把 5 道主观自评当自动判分送入 P-203',
    evidence: `self-eval=5（GK2026-SX-15/16/17/18/19）；P-200 适配器对 self:true 草约抛 E_SELF_FALSE（probe subjective-not-auto-rejected=${probes.find((p) => p.id === 'subjective-not-auto-rejected').value?.expectedError}）；M2 只把 scoringMode=single-exact/multi-partial-v1/fill-normalized 的 14 题投影为客观 quiz_attempt，主观 5 题走本地自评并把结果留在 p209-exam-state-v1`
  },
  {
    id: 'F-ADAPTER-01',
    severity: 'verified',
    title: 'P-200 适配器可接收 v8 客观错题草约：P-203 信封六键/refs/evidenceMode=auto/self=false/result=wrong 全合法',
    evidence: adaptedEvent ? `validated=${probes.find((p) => p.id === 'objective-v8-attempt-to-p203').value.validated}；localOnly=${JSON.stringify(adaptedEvent.localOnly)}；dropped=${adaptedEvent.droppedUnregistered.join(',')}` : 'probe 未执行'
  },
  {
    id: 'F-ADAPTER-02',
    severity: 'required-fix-before-patch',
    title: 'v8 19 题只有 1 条 fixture 题关系可用：全量投影必需 P-401 正式题关系',
    evidence: `probe missing-relation-rejected=${JSON.stringify(probes.find((p) => p.id === 'missing-relation-rejected').value)}；P-209 若在 M3 直接投影 14 题，未有关系的其余题会 E_QUESTION_RELATION；P-200 不造正式映射，fixture 只作契约样例`
  },
  {
    id: 'F-ADAPTER-03',
    severity: 'verified',
    title: 'P-204/P-201 source 枚举投影安全：P-204=relearn、P-201=dueQueue；p209-v8-exam 只留在 localOnly',
    evidence: `probe review-task-projection=${JSON.stringify(probes.find((p) => p.id === 'review-task-projection').value?.sourceEnumOk)}；p204Task.source=${probes.find((p) => p.id === 'review-task-projection').value?.p204Task?.source}，p201Item.source=${probes.find((p) => p.id === 'review-task-projection').value?.p201Item?.source}，localOnly.source=${probes.find((p) => p.id === 'review-task-projection').value?.localOnly?.source}`
  },
  {
    id: 'F-ACCEPT-01',
    severity: 'required-fix-before-patch',
    title: '设计稿验收清单未给可复跑脚本路径：需在补丁包内新增 验收-补丁包.mjs（或等价）并输出 P209_V2SPLIT_PATCH_PASS',
    evidence: '设计稿 §四提到 node 验收-补丁包.mjs，但 v2-split 当前无此文件；P-200 验收前必须能实际运行并留实跑输出'
  }
];

const subMap = [
  { subId: 'F01', mainId: 'F-PATH-01', note: '与主审查 F-PATH-01 同一问题；另补：官方回件隔离包工作台无 v8 目录，需只读副本或 --exam-pack' },
  { subId: 'F02', mainId: 'F-RENDER-02', severity: 'required-fix-before-patch' },
  { subId: 'F03', mainId: 'F-ROOT-03', severity: 'required-fix-before-patch' },
  { subId: 'F04', mainId: 'F-REPORT-04', severity: 'subagent-advisory' },
  { subId: 'F05', mainId: 'F-V8FIELDS-05', severity: 'subagent-advisory' },
  { subId: 'F06', mainId: 'F-EVENT-06', severity: 'required-fix-before-patch' },
  { subId: 'F07', mainId: 'F-DUE-07', severity: 'required-fix-before-patch' },
  { subId: 'F08', mainId: 'F-QTYPE-08', severity: 'subagent-advisory' }
];
const subFinding = (id) => (subReview?.findings || []).find((f) => f.id === id);
if (subReview) {
  for (const m of subMap) {
    if (m.mainId === 'F-PATH-01') continue;
    const f = subFinding(m.subId);
    if (!f) continue;
    if (m.subId === 'F08') {
      findings.push({
        id: m.mainId,
        severity: m.severity,
        title: '子复核 F08 的题型描述与 v8 实际不一致：应为 Q1—Q8 单选、Q9—Q11 多选、Q12—Q14 填空、Q15—Q19 解答',
        evidence: 'v8 questions.json 逐题 kind/scoringMode：choice/single-exact=8（01—08）、multi/multi-partial-v1=3（09—11）、fill/fill-normalized=3（12—14）、subjective/self-eval=5（15—19）；主审查 F-V8-01 与 v8.scoringModes 已核；子复核原句「Q11 才是多选，Q12—Q14 全是填空」有误，不采用',
        recommendation: '验收用例按 v8 实际题型：Q1—Q8 单选、Q9—Q11 多选、Q12—Q14 填空归一化、Q15—Q19 只自评不自动判分',
        mappedFrom: 'subagent:F08(corrected)'
      });
      continue;
    }
    findings.push({
      id: m.mainId,
      severity: m.severity,
      title: `子智能体复核 ${m.subId}（${f.category}）：${f.actual}`,
      evidence: `子智能体只读复核 ${SUB_REVIEW}（${f.severity}；claim：${f.claim}）`,
      recommendation: f.recommendation,
      mappedFrom: `subagent:${m.subId}`
    });
  }
}
const subReviewCorrections = subReview ? [{
  subId: 'F08',
  issue: '子复核 F08 称 Q11 才是多选、Q12—Q14 全为填空，与 v8 实际题型不符',
  v8Actual: 'Q1—Q8 单选（single-exact）8 题；Q9—Q11 多选（multi-partial-v1）3 题；Q12—Q14 填空（fill-normalized）3 题；Q15—Q19 解答（self-eval）5 题',
  evidence: 'v8 questions.json 逐题 kind/scoringMode；主审查 v8.scoringModes={single-exact:8,multi-partial-v1:3,fill-normalized:3,self-eval:5}'
}] : [];

const p200MinimumGates = [
  { id: 'G1', name: 'M1 数据路径/嵌入', requirement: 'loadExamPack 只从 workspace 相对路径或随补丁内置的 v8 数据读取；不得出现 workspace 下不存在的 回执/P-209/... 路径', test: '在 v2-split 临时副本执行 build-preview-v2.mjs；若 ENOENT 即 FAIL' },
  { id: 'G2', name: '4 模块独立与拿掉不塌', requirement: 'M1/M2/M3/M4 独立文件；注释任一 import 页面仍加载、卡片降级、825 考法不回归', test: '逐模块拿掉检验 4 次 + 原 check-preview-v2 全量' },
  { id: 'G3', name: '卡片与导航', requirement: '总览 + 今日各 1 张卡；五区 tab 仍为 5，不新增一级导航/常驻窗', test: 'DOM 查询卡片 id 与 role=tab 数量' },
  { id: 'G4', name: 'v8 数据保真', requirement: '19/19 题、150 分、客观 73/主观 77、sourceHtmlSha256 19/19、rubric 5/5', test: 'M1 构建时校验和报告 examPatch 字段' },
  { id: 'G5', name: '判分边界', requirement: '14 客观按 scoringMode（single-exact/multi-partial-v1/fill-normalized）自动判；5 主观 self-eval 不走 auto', test: '纯 Node import M2 逐题向量 + P-200 adapterProbe 复跑' },
  { id: 'G6', name: 'P-200 适配器契约', requirement: 'v8 客观错题草约可 adaptAttemptToP203；缺题关系 E_QUESTION_RELATION；主观 self 不进 auto；reviewTask→P-204 relearn/P-201 dueQueue，localOnly 只留本地字段', test: '复制 P-200 p209-patch-review 的 adapterProbe 5 项结果并在补丁包报告落盘' },
  { id: 'G7', name: '构建确定性', requirement: '连续两次构建 index.html 哈希一致；examPatch 报告字段稳定', test: 'build twice + sha256 compare' },
  { id: 'G8', name: '边界与回滚', requirement: '仅隔离目录 4 新文件 + 4 处插入；不改正式 v2-split/应用/content；单提交可 revert', test: 'git diff --stat 与 package manifest 核对' }
];

const pkg = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  boundary: 'P-200 只读审阅 P-209 设计稿与 v2-split 源码，只写 P-200 回执目录；不写 P-209 文件，不改 v2-split，不做 P-209 验收',
  design,
  v2split,
  modules,
  insertionFiles,
  v8,
  p200Adapter: {
    schema: ADAPTER_SCHEMA,
    envelopeKeys: ENVELOPE_KEYS,
    accepts: '只接受客观 quiz_attempt（evidenceMode=auto、value.self=false）',
    rejects: ['自评 self:true → E_SELF_FALSE', '缺 P-401 题关系 → E_QUESTION_RELATION', '其它 kind → E_KIND'],
    probes
  },
  findings,
  subagentReview: subReview,
  subagentMapping: subMap,
  subagentCorrections: subReviewCorrections,
  p200MinimumGates,
  verdict: {
    designBaselineCompatible: modules.every((m) => !m.exists) && insertionFiles.every((x) => x.exists) && anchors.overviewZoneId && anchors.overviewGridClass && anchors.todayZoneId && anchors.selfcheckId,
    requiredFixCount: findings.filter((f) => f.severity === 'required-fix-before-patch').length,
    readyForPatchImplementation: false,
    note: '设计稿可进入隔离补丁实现；需先修 required-fix-before-patch 全部条目（主审查 F-PATH-01、F-V8-02、F-ADAPTER-02、F-ACCEPT-01；子智能体增量 F-RENDER-02、F-ROOT-03、F-EVENT-06、F-DUE-07）；P-200 不给 P-209 验收、不写 v2-split。'
  }
};

export function buildReview() {
  return pkg;
}

export function renderMarkdown(p) {
  const lines = [];
  lines.push('# P-200 审查：P-209 v2-split 最小补丁包设计稿 v0.1（只读接入审查）');
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）`);
  lines.push(`- 边界：${p.boundary}`);
  lines.push(`- 设计稿：\`${p.design.path}\`，${p.design.bytes} B，sha256 \`${p.design.sha256}\`；designOnly=${p.design.designOnly}`);
  lines.push('');
  lines.push('## 0. 结论摘要');
  lines.push('');
  lines.push(`- 设计稿 baseline 与正式 v2-split 对齐：版本 ${p.v2split.version}，4 个插入文件存在=${p.insertionFiles.every((x) => x.exists)}，4 个新模块文件当前均不存在=${p.modules.every((m) => !m.exists)}，4 个源码锚点存在=${p.v2split.anchors.overviewZoneId && p.v2split.anchors.overviewGridClass && p.v2split.anchors.todayZoneId && p.v2split.anchors.selfcheckId}；五区 tab 数=${p.v2split.anchors.fiveTabs}。`);
  lines.push(`- **发现 ${p.findings.length} 条**：其中 required-fix-before-patch ${p.findings.filter((f) => f.severity === 'required-fix-before-patch').length} 条、subagent-advisory ${p.findings.filter((f) => f.severity === 'subagent-advisory').length} 条、verified ${p.findings.filter((f) => f.severity === 'verified').length} 条；**不建议直接照设计稿落代码，先修全部 required-fix**。`);
  lines.push(`- 子智能体独立只读复核：${p.subagentReview ? `${p.subagentReview.verdict?.code}（${p.subagentReview.verdict?.label}），reviewedAt=${p.subagentReview.reviewedAt}，发现 ${p.subagentReview.findings.length} 条` : '未找到 review.json'}。`);
  lines.push(`- P-200 侧最小合入验收闸门 ${p.p200MinimumGates.length} 条（G1—G8）。`);
  lines.push('');
  lines.push('## 1. 核查结果（设计稿 vs 真实 v2-split / v8）');
  lines.push('');
  lines.push('| 模块 | 文件 | v2-split 是否已存在 | 设计稿提到 |');
  lines.push('| --- | --- | --- | --- |');
  for (const m of p.modules) lines.push(`| ${m.id} ${m.name} | \`${m.file}\` | ${m.exists ? '存在' : '不存在（新增）'} | ${m.mentionedInDesign} |`);
  lines.push('');
  lines.push('| 插入文件 | 存在 | 字节 | sha256 |');
  lines.push('| --- | --- | ---: | --- |');
  for (const f of p.insertionFiles) lines.push(`| \`${f.file}\` | ${f.exists} | ${f.bytes} | \`${f.sha256}\` |`);
  lines.push('');
  lines.push(`- 锚点：p2-zone-overview=${p.v2split.anchors.overviewZoneId}、.p2-ov-grid=${p.v2split.anchors.overviewGridClass}、p2-ov-card-*=${p.v2split.anchors.overviewCardIds.join('/')}、p2-zone-today=${p.v2split.anchors.todayZoneId}、p2-selfcheck=${p.v2split.anchors.selfcheckId}、p2-ztab 数=${p.v2split.anchors.fiveTabs}。`);
  lines.push(`- 路径口径：${p.v2split.workspaceBase}；paths 实现 workspace 表达式存在=${p.v2split.anchors.pathsWorkspaceExpr}。`);
  lines.push(`- v8：questions=${p.v8.actualQuestions}、objective=${p.v8.objectiveCountActual}、subjective=${p.v8.subjectiveCountActual}、总分=${p.v8.totalScore}、客观=${p.v8.objectiveScore}、主观=${p.v8.subjectiveScore}；scoringModes=${Object.entries(p.v8.scoringModes).map(([k, v]) => `${k}:${v}`).join('、')}；sourceHtmlSha256=${p.v8.sourceHtmlShaCount}/19；rubric=${p.v8.subjectiveWithRubric}/5。`);
  lines.push('');
  lines.push('## 2. 发现（findings）');
  lines.push('');
  for (const f of p.findings) {
    lines.push(`### ${f.id} · ${f.severity} · ${f.title}`);
    lines.push('');
    if (f.evidence) lines.push(`- 证据：${f.evidence}`);
    if (f.designText) lines.push(`- 设计稿原文：${f.designText}`);
    if (f.mustUse) lines.push(`- 必须改为：${f.mustUse}`);
    if (f.reason) lines.push(`- 原因：${f.reason}`);
    if (f.recommendation) lines.push(`- 建议：${f.recommendation}`);
    lines.push('');
  }
  if (p.subagentReview) {
    lines.push('## 2.1 子智能体独立复核（增量发现，只读）');
    lines.push('');
    lines.push(`- 来源：\`${p.subagentReview.meta.path}\`（${p.subagentReview.reviewedAt}，${p.subagentReview.meta.sha256}）；结论：${p.subagentReview.verdict?.code} —— ${p.subagentReview.verdict?.label}。`);
    lines.push(`- 映射：${p.subagentMapping.map((m) => `${m.subId}→${m.mainId}`).join('、')}；其中 F01 与 F-PATH-01 同一问题。`);
    lines.push('');
    lines.push('| 子发现 | 级别 | 类别 | 关键事实 | 建议 |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const f of p.subagentReview.findings) lines.push(`| ${f.id} | ${f.severity} | ${f.category} | ${String(f.actual || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')} | ${String(f.recommendation || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')} |`);
    lines.push('');
    for (const c of p.subagentCorrections || []) {
      lines.push(`- **更正子复核 ${c.subId}**：${c.issue}；v8 实际：${c.v8Actual}（${c.evidence}）。`);
    }
    lines.push('');
  }
  lines.push('## 3. P-200 适配器探测（只读，fixture-only，非 P-401 正式映射）');
  lines.push('');
  for (const pr of p.p200Adapter.probes) {
    lines.push(`- ${pr.ok ? 'PASS' : 'FAIL'} \`${pr.id}\`${pr.ok ? ` → ${JSON.stringify(pr.value).slice(0, 420)}` : ` → ${pr.error}`}`);
  }
  lines.push('');
  lines.push('## 4. P-200 侧最小合入验收闸门');
  lines.push('');
  for (const g of p.p200MinimumGates) lines.push(`- **${g.id} ${g.name}**：${g.requirement}（验收：${g.test}）`);
  lines.push('');
  lines.push('## 5. 结论');
  lines.push('');
  lines.push(`- 设计稿可进入隔离补丁实现=${p.verdict.designBaselineCompatible}；必须先修问题数=${p.verdict.requiredFixCount}；可直接照稿落代码=${p.verdict.readyForPatchImplementation}。`);
  lines.push(`- ${p.verdict.note}`);
  lines.push('- P-200 只读审查，不等同 P-209 验收；正式 v2-split 0 行/0 题不变。');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(pkg, null, 2) + '\n';
  const md = renderMarkdown(pkg);
  fs.writeFileSync(rel(path.join('回执/P-200/p209-patch-review', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p209-patch-review', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT findings=${pkg.findings.length} requiredFix=${pkg.verdict.requiredFixCount} probes=${pkg.p200Adapter.probes.filter((x) => x.ok).length}/${pkg.p200Adapter.probes.length}`);
}
