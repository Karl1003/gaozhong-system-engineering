import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p209-v7-review-bridge/v0.1';
const OUT_JSON = '20261230-P200-P209v7回顾校准接口探针.json';
const OUT_MD = '20261230-P200-P209v7回顾校准接口探针.md';
const V7_DIR = '回执/P-209/隔离试跑/v7-做题方法论';
const V7_INDEX = V7_DIR + '/index.html';
const V7_APP = V7_DIR + '/app.js';
const V7_TEMPLATE = V7_DIR + '/template.html';
const V7_DATA = V7_DIR + '/data/method-cards-math.json';
const ADAPTER = '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs';
const UI_INDEX = '回执/P-209/隔离试跑/v8-数学19题整卷';
const ADAPTER_SELFTEST = '回执/P-200/p209-interface-adapter/selftest-p209-adapter.mjs';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const shaText = (s) => crypto.createHash('sha256').update(s).digest('hex');
const shaFile = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const metaOf = (p) => ({ path: p, bytes: fs.statSync(rel(p)).size, sha256: shaFile(p) });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const indexText = readText(V7_INDEX);
const appText = readText(V7_APP);
const templateText = readText(V7_TEMPLATE);
const dataJson = readJson(V7_DATA);
const packMatch = indexText.match(/window\.__METHOD_PACK__\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
if (!packMatch) throw new Error('v7 index.html 未找到 window.__METHOD_PACK__');
const pack = JSON.parse(packMatch[1]);
const reviewKey = (appText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const selectMatch = templateText.match(/<select id="reviewErrorType">([\s\S]*?)<\/select>/);
const errorTypeOptions = selectMatch ? [...selectMatch[1].matchAll(/<option value="([^"]*)">/g)].map((m) => m[1]).filter(Boolean) : [];
const passedLabel = '无错（回顾通过）';
const cards = Array.isArray(pack.cards) ? pack.cards : [];
const cardMap = new Map(cards.map((c) => [c.id, c]));
const reviewFieldOnPackCards = cards.filter((c) => Object.prototype.hasOwnProperty.call(c, 'review')).length;

const fixtureRelations = {
  'GK2026-SX-03': { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' },
  'GK2026-SX-04': { questionId: 'GK2026-SX-04', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T1', level: 'A', unitId: 'SX-4-5' },
  'GK2026-SX-05': { questionId: 'GK2026-SX-05', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T2', level: 'B', unitId: 'SX-4-5' }
};

const sampleCard = cards.find((c) => c.questionId === 'GK2026-SX-03') || cards[0];
const sampleRecord = {
  errorType: '计算失误',
  thought: '回顾时发现移项符号写错。',
  rule: '先确认符号方向，再代入。',
  nextAction: '明天重做同类 1 题。',
  status: 'relearn',
  at: '2026-12-30'
};
const sampleQuestionId = sampleCard ? sampleCard.questionId : null;
const sampleLocalTask = {
  id: 'p200-v7-probe-local-task',
  taskId: sampleQuestionId + '-v7-relearn',
  reasonCode: 'R2_RELEARN',
  questionIds: [sampleQuestionId],
  dueDate: '2026-12-31',
  status: 'pending',
  passedAt: null,
  nextDue: '2027-01-02',
  source: 'p209-v7-review-v1'
};

const adapter = await import(pathToFileURL(rel(ADAPTER)).href);
let fixtureProjection = null;
let fixtureError = null;
try {
  fixtureProjection = adapter.projectP209ReviewTask(sampleLocalTask, { today: '2026-12-30', questionRelations: fixtureRelations, href: 'p209://method/v7' });
} catch (e) {
  fixtureError = e.code || e.message;
}
let missingRelationError = null;
try {
  adapter.projectP209ReviewTask(sampleLocalTask, { today: '2026-12-30', questionRelations: {} });
} catch (e) {
  missingRelationError = e.code || e.message;
}
let passedExcluded = null;
try {
  passedExcluded = adapter.projectP209ReviewTask({ ...sampleLocalTask, questionIds: [] }, { today: '2026-12-30', questionRelations: fixtureRelations });
} catch (e) {
  passedExcluded = e.code || e.message;
}

const allRelearnRecords = cards.map((c) => ({ key: c.id, questionId: c.questionId, status: 'relearn', at: '2026-12-30' }));
const cardToQuestionResolved = allRelearnRecords.filter((r) => cardMap.has(r.key) && cardMap.get(r.key).questionId === r.questionId).length;
const relationResolved = allRelearnRecords.filter((r) => Boolean(fixtureRelations[r.questionId])).length;
const relationMissing = allRelearnRecords.length - relationResolved;

const findings = [
  {
    id: 'V7-KEY-01',
    severity: 'adapter-gap',
    title: 'v7 回顾记录以 cardId 为键，不直接带 questionId',
    detail: `localStorage ${reviewKey} 的对象键是方法卡 id（如 ${sampleCard?.id}），记录体内没有 questionId；需要先用 PACK.cards 的 cardId→questionId 映射（19/19 可解析）再投影。`,
    evidence: { sampleCardId: sampleCard?.id, sampleResolvedQuestionId: sampleQuestionId, recordKeys: Object.keys(sampleRecord) }
  },
  {
    id: 'V7-REL-02',
    severity: 'blocker-before-projection',
    title: '19/19 回顾记录都没有 P-401 正式题关系，无法直接生成 P-204 单元回炉任务',
    detail: `v7 回顾队列若有 ${allRelearnRecords.length} 条 relearn，cardId→questionId 可解析 ${cardToQuestionResolved}/${allRelearnRecords.length}，但带 P-401 unitId/secId 的只有 fixture ${relationResolved}/${allRelearnRecords.length}（仅测试样例），其余 ${relationMissing} 条会 E_QUESTION_RELATION。`,
    evidence: { total: allRelearnRecords.length, cardToQuestionResolved, relationResolved, relationMissing, missingRelationProbe: missingRelationError }
  },
  {
    id: 'V7-LOCAL-03',
    severity: 'boundary-ok',
    title: 'v7 的 passed/relearn 与 at 只应留在 P-209 本地',
    detail: `记录字段 status in {passed,relearn}、at=YYYY-MM-DD（无时区、无时分秒）、无 id/sessionId/evidenceMode；P-200 探针带 fixture 关系投影成功时，P-204 due 取 context.today、P-201 用 dueQueue，本地 dueDate/status/nextDue/source 进 localOnly。`,
    evidence: { fixtureProjection , passedExcludedProbe: passedExcluded }
  },
  {
    id: 'V7-SCORE-04',
    severity: 'boundary-ok',
    title: '「漏选（部分得分）」是回顾自评选项，不是客观判分证据',
    detail: `errorType 选项共 ${errorTypeOptions.length} 个（含 7 个失误标签 + 1 个通过标签）；「漏选（部分得分）」只驱动本地回炉队列，不得写入 P-203 auto 的 correct/score，也不得覆盖 v8 multi-partial-v1 的客观得分。`,
    evidence: { errorTypes: errorTypeOptions, passedLabel, statusRule: `${passedLabel} → passed；其余 → relearn` }
  },
  {
    id: 'V7-PACK-05',
    severity: 'info',
    title: 'v7 逐卡 review 字段仍未加，回顾状态只存在 localStorage',
    detail: `方法卡文件 schema=${dataJson.schema}，cards=${cards.length}，含 review 字段的 pack card=${reviewFieldOnPackCards}/${cards.length}；回顾状态只在浏览器 ${reviewKey}，跨设备/清缓存会丢，不能充当已核方法卡。`,
    evidence: { dataSchema: dataJson.schema, cards: cards.length, reviewFieldOnPackCards }
  }
];

const result = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 × P-209 v7 第五步「回顾/校准」接口只读探针（v0.1）',
  boundary: '只读探针：读 P-209 v7 隔离样板与 P-200 适配器，不写 P-209/不写 content/不写应用；fixture 关系仅测试样例，不是正式 P-401 映射',
  sources: {
    v7Index: metaOf(V7_INDEX),
    v7App: metaOf(V7_APP),
    v7Template: metaOf(V7_TEMPLATE),
    v7Data: metaOf(V7_DATA),
    adapter: metaOf(ADAPTER),
    adapterSelftest: metaOf(ADAPTER_SELFTEST)
  },
  v7Facts: {
    packSchema: pack.schema,
    cards: cards.length,
    questions: Object.keys(pack.questions || {}).length,
    reviewKey,
    reviewStorageShape: 'object keyed by cardId → {errorType, thought, rule, nextAction, status, at}',
    errorTypeOptions,
    passedLabel,
    errorTypeStatusRule: `${passedLabel}→passed；其余 ${errorTypeOptions.length - 1} 项→relearn`,
    reviewFieldOnPackCards,
    atFormat: 'YYYY-MM-DD（date-only，无时区）',
    hasQuestionIdInRecord: false,
    hasSessionIdInRecord: false,
    hasEvidenceModeInRecord: false,
    hasObjectiveScoreInRecord: false
  },
  recordShape: {
    key: sampleCard?.id,
    record: sampleRecord,
    resolvedQuestionId: sampleQuestionId,
    recordKeys: Object.keys(sampleRecord),
    atIsDateOnly: /^\d{4}-\d{2}-\d{2}$/.test(sampleRecord.at)
  },
  queueProjection: {
    totalCards: allRelearnRecords.length,
    cardToQuestionResolved,
    p401RelationResolvedUsingFixture: relationResolved,
    p401RelationMissingUsingFixture: relationMissing,
    fixtureOnly: true
  },
  probes: {
    withFixtureRelation: fixtureError ? { ok: false, error: fixtureError } : { ok: true, p204Task: fixtureProjection.tasks[0]?.p204Task, p201Item: fixtureProjection.tasks[0]?.p201Item, localOnly: fixtureProjection.localOnly },
    withoutRelation: { ok: false, error: missingRelationError },
    passedOrEmptyQueue: { ok: false, error: passedExcluded }
  },
  findings,
  summary: {
    verdict: 'CONDITIONAL_PASS_WITH_GAPS',
    findingsTotal: findings.length,
    blockers: findings.filter((f) => f.severity === 'blocker-before-projection').length,
    adapterGaps: findings.filter((f) => f.severity === 'adapter-gap').length,
    boundaryOk: findings.filter((f) => f.severity === 'boundary-ok').length,
    readyForProjection: false,
    safeLocalOnly: true,
    readyReason: '需 P-401 正式题关系（19/19 全缺，fixture 仅 3/19）并补 cardId→questionId 投影；在此之前 v7 回顾记录只留在 P-209 本地 localStorage'
  },
  projectionRules: [
    '只把 status=relearn 的记录送入回炉候选；passed 不进入 P-204/P-201。',
    '先用 PACK.cards.cardId→questionId 关联题号，再用 P-401 的 subject/secId/typeId/unitId 按 unitId 分组。',
    'P-204 relearnTask 的 due 取 context.today；v7 本地 dueDate/nextDue/status/at 只进 localOnly。',
    '回顾 errorType 只是本地反思标签，不能写 P-203 客观证据信封的 correct/result/score，也不能覆盖 v8 的 multi-partial-v1。',
    'v7 回顾记录不是 quiz_attempt：无 id/sessionId/ts/evidenceMode，不得伪装成 auto 证据送 P-203。'
  ]
};

export function buildProbe() {
  return result;
}

export function renderMarkdown(p) {
  const lines = [];
  lines.push('# 2026-12-30 P-200 × P-209 v7 第五步「回顾/校准」接口只读探针（v0.1）');
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）；状态：**${p.summary.verdict}**`);
  lines.push(`- 边界：${p.boundary}`);
  lines.push(`- 源：v7 index ${p.sources.v7Index.sha256.slice(0, 12)}… / app.js ${p.sources.v7App.sha256.slice(0, 12)}… / data ${p.sources.v7Data.sha256.slice(0, 12)}… / adapter ${p.sources.adapter.sha256.slice(0, 12)}…`);
  lines.push('');
  lines.push('## 1. 结论');
  lines.push('');
  lines.push(`- v7 pack：schema \`${p.v7Facts.packSchema}\`，${p.v7Facts.cards} 卡 / ${p.v7Facts.questions} 题；回顾存储键 \`${p.v7Facts.reviewKey}\`，对象以 **cardId 为键**，记录体无 questionId；记录字段 ${p.recordShape.recordKeys.join('/')}。`);
  lines.push(`- 回顾队列全为 relearn 时：cardId→questionId 可解析 **${p.queueProjection.cardToQuestionResolved}/${p.queueProjection.totalCards}**；但 P-401 正式关系仅 fixture **${p.queueProjection.p401RelationResolvedUsingFixture}/${p.queueProjection.totalCards}**，缺 **${p.queueProjection.p401RelationMissingUsingFixture}** 条，直接投影会 \`${p.probes.withoutRelation.error}\`。`);
  lines.push(`- 带 fixture 关系时探针可产出 P-204 \`source=${p.probes.withFixtureRelation.p204Task?.source}\`、\`due=${p.probes.withFixtureRelation.p204Task?.due}\`，P-201 \`reasonCode=${p.probes.withFixtureRelation.p201Item?.reasonCode}\`、\`source=${p.probes.withFixtureRelation.p201Item?.source}\`；本地 \`dueDate=${p.probes.withFixtureRelation.localOnly?.dueDate}\`、\`nextDue=${p.probes.withFixtureRelation.localOnly?.nextDue}\` 留在 localOnly。`);
  lines.push(`- 空 questionIds（passed/无回炉）探针结果：\`${p.probes.passedOrEmptyQueue.error}\`，即 passed 不应进入投影。`);
  lines.push(`- 结论：**${p.summary.verdict}**；readyForProjection=${p.summary.readyForProjection}，safeLocalOnly=${p.summary.safeLocalOnly}。`);
  lines.push('');
  lines.push('## 2. findings');
  lines.push('');
  lines.push('| 编号 | 级别 | 结论 |');
  lines.push('| --- | --- | --- |');
  for (const f of p.findings) lines.push(`| ${f.id} | ${f.severity} | ${f.title} |`);
  lines.push('');
  for (const f of p.findings) {
    lines.push(`### ${f.id} ${f.title}`);
    lines.push('');
    lines.push(f.detail);
    lines.push('');
  }
  lines.push('## 3. 投影规则（适配器已有行为 + 本次探针新增约束）');
  lines.push('');
  for (const r of p.projectionRules) lines.push(`- ${r}`);
  lines.push('');
  lines.push('## 4. 边界与下一步');
  lines.push('');
  lines.push('- 本探针只读；fixture 关系只是测试样例，不是正式 P-401 映射，不写 P-209 状态/回执。');
  lines.push('- 请 P-401/P-209 侧补正式题关系（至少 19 张 v7 数学卡对应题号）后，P-200 可复跑探针把 `readyForProjection` 升为 true；在此之前 P-209 只把回顾队列留在本地。');
  lines.push('- 回顾记录不是 quiz_attempt，不送 P-203；v8 客观判分继续走既有 `adaptAttemptToP203` 与 `multi-partial-v1`。');
  lines.push('');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(result, null, 2) + '\n';
  const md = renderMarkdown(result);
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v7-review-bridge', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v7-review-bridge', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT v7cards=${result.v7Facts.cards} reviewKey=${result.v7Facts.reviewKey} resolved=${result.queueProjection.cardToQuestionResolved}/${result.queueProjection.totalCards} fixtureRelations=${result.queueProjection.p401RelationResolvedUsingFixture} missing=${result.queueProjection.p401RelationMissingUsingFixture} verdict=${result.summary.verdict}`);
}
