import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const metaOf = (p) => fs.existsSync(rel(p)) ? { path: p, bytes: fs.statSync(rel(p)).size, sha256: sha(p) } : { path: p, bytes: 0, sha256: null };
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';
const today = '2026-12-30';
const PROJECTOR = '回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs';
const projector = await import(pathToFileURL(rel(PROJECTOR)).href);

const CONFIGS = [
  { version: 'v7', subjectCode: 'SX', subjectName: '数学', label: 'v7 数学 19 题五步方法卡', dir: '回执/P-209/隔离试跑/v7-做题方法论', cardsFile: 'data/method-cards-math.json', p206File: '../../content/knowledge/exam-structured/SX.json', expected: { cards: 19, toolChoices: 76, reviewObjects: 0, buildChecks: 12, assertions: 29, screenshots: 5, p206Cards: 76 } },
  { version: 'v9', subjectCode: 'HX', subjectName: '化学', label: 'v9 化学 19 题五步方法卡', dir: '回执/P-209/隔离试跑/v9-化学19题方法卡', cardsFile: 'data/method-cards-chem.json', p206File: '../../content/knowledge/exam-structured/HX.json', expected: { cards: 19, toolChoices: 76, reviewObjects: 0, buildChecks: 14, assertions: 30, screenshots: 6, p206Cards: 15 } },
  { version: 'v10', subjectCode: 'SW', subjectName: '生物', label: 'v10 生物 22 题五步方法卡', dir: '回执/P-209/隔离试跑/v10-生物22题方法卡', cardsFile: 'data/method-cards-bio.json', p206File: '../../content/knowledge/exam-structured/SW.json', expected: { cards: 22, toolChoices: 88, reviewObjects: 22, buildChecks: 17, assertions: 34, screenshots: 8, p206Cards: 251 } },
  { version: 'v13', subjectCode: 'YW', subjectName: '语文', label: 'v13 语文 22 题五步方法卡', dir: '回执/P-209/隔离试跑/v13-语文22题方法卡', cardsFile: 'data/method-cards-yw.json', p206File: '../../content/knowledge/exam-structured/YW.json', expected: { cards: 22, toolChoices: 88, reviewObjects: 22, buildChecks: 18, assertions: 36, screenshots: 7, p206Cards: 46 } },
  { version: 'v14', subjectCode: 'YY', subjectName: '英语', label: 'v14 英语 67 题五步方法卡', dir: '回执/P-209/隔离试跑/v14-英语67题方法卡', cardsFile: 'data/method-cards-yy.json', p206File: '../../content/knowledge/exam-structured/YY.json', expected: { cards: 67, toolChoices: 268, reviewObjects: 67, buildChecks: 26, assertions: 41, screenshots: 9, p206Cards: 68 } }
];

const PACK_RE = /window\.__METHOD_PACK__\s*=\s*(\{[\s\S]*?\});\s*<\/script>/;
const keyOf = (text, name) => (text.match(new RegExp('const ' + name + " = '([^']+)'")) || [])[1] || null;
const SAMPLE_RECORD = { status: 'relearn', errorType: '审题偏差', thought: '样例：定位题干限制词', rule: '先圈限制词再比选项', nextAction: '明天复测同卡', at: today };

function probeVersion(cfg) {
  const index = cfg.dir + '/index.html';
  const app = cfg.dir + '/app.js';
  const cardsPath = cfg.dir + '/' + cfg.cardsFile;
  const reportPath = cfg.dir + '/build-report.json';
  const evidencePath = cfg.dir + '/evidence/runtime-evidence.json';
  const indexText = readText(index);
  const appText = readText(app);
  const data = readJson(cardsPath);
  const cards = Array.isArray(data.cards) ? data.cards : [];
  const report = readJson(reportPath);
  const evidence = readJson(evidencePath);
  const packMatch = indexText.match(PACK_RE);
  if (!packMatch) throw new Error(`${cfg.version} 未找到 window.__METHOD_PACK__`);
  const pack = JSON.parse(packMatch[1]);
  const packCards = Array.isArray(pack.cards) ? pack.cards : [];
  const assertions = Array.isArray(evidence.assertions) ? evidence.assertions : [];
  const checks = Object.keys(report.checks || {});
  const reportHashOk = report.hashes?.indexHtml === metaOf(index).sha256 && report.hashes?.cards === metaOf(cardsPath).sha256;
  const reviewKey = keyOf(appText, 'REVIEW_KEY');
  const progressKey = keyOf(appText, 'PROGRESS_KEY');
  const metricsKey = keyOf(appText, 'METRICS_KEY');
  const reviewObjectCards = cards.filter((c) => c && typeof c.review === 'object' && c.review !== null).length;
  const reviewObjectDraft = cards.filter((c) => c?.review?.status === 'draft').length;
  const sourceRefs = cards.flatMap((c) => Array.isArray(c.sourceRefs) ? c.sourceRefs : []);
  const sourceRefKinds = {};
  for (const r of sourceRefs) sourceRefKinds[r.kind] = (sourceRefKinds[r.kind] || 0) + 1;
  const p206SourceRefs = sourceRefs.filter((r) => /p206|exam-structured/i.test(JSON.stringify(r))).length;
  const distinctToolNames = new Set(cards.map((c) => c?.tool?.name).filter(Boolean)).size;
  const methodLibraries = [...new Set(cards.flatMap((c) => [c.methodLibrary, c.review?.methodLibrary]).filter(Boolean))];
  const p206Data = readJson(cfg.p206File);
  const p206Cards = Array.isArray(p206Data.records) ? p206Data.records : [];
  const normName = (s) => String(s).replace(/\s+/g, '').toLowerCase();
  const toolNames = [...new Set(cards.map((c) => c?.tool?.name).filter(Boolean))];
  const p206Names = [...new Set(p206Cards.map((c) => c?.name).filter(Boolean))];
  const nameExact = [];
  const nameSubstring = [];
  for (const n of toolNames) {
    for (const pn of p206Names) {
      const a = normName(n);
      const b = normName(pn);
      if (a === b) nameExact.push({ p209ToolName: n, p206Name: pn });
      else if (a.length >= 2 && b.length >= 2 && (a.includes(b) || b.includes(a))) nameSubstring.push({ p209ToolName: n, p206Name: pn });
    }
  }
  const p206NameOverlap = {
    basis: 'name-only-literal; unconfirmed; not a method mapping',
    p206Cards: p206Cards.length,
    p206DistinctNames: p206Names.length,
    exactCount: nameExact.length,
    substringCount: nameSubstring.length,
    exactMatches: nameExact,
    substringCandidates: nameSubstring
  };
  const cardIds = cards.map((c) => c.id);
  const questionIds = cards.map((c) => c.questionId);
  const sampleCard = cards[0];
  let missingRelationProbe;
  try {
    projector.projectV7Review({ reviewRecords: { [sampleCard.id]: SAMPLE_RECORD }, cards, questionRelations: {}, today });
    missingRelationProbe = { ok: true };
  } catch (e) {
    missingRelationProbe = { ok: false, code: e.code || null, message: e.message, missingQuestionIds: e.detail?.missingQuestionIds || null };
  }
  const passedProbe = projector.projectV7Review({
    reviewRecords: {
      [cards[0].id]: { ...SAMPLE_RECORD, errorType: '无错（回顾通过）', status: 'passed' },
      [cards[1].id]: { ...SAMPLE_RECORD, errorType: '无错（回顾通过）', status: 'passed' }
    },
    cards,
    questionRelations: {},
    today
  });
  const fixtureRelation = { questionId: sampleCard.questionId, subject: cfg.subjectCode, secId: 'FIXTURE-' + cfg.subjectCode + '-01', typeId: 'FIXTURE-TYPE', level: '待核', unitId: 'FIXTURE-' + cfg.subjectCode + '-UNIT' };
  const fixtureProjection = projector.projectV7Review({
    reviewRecords: { [sampleCard.id]: SAMPLE_RECORD },
    cards,
    questionRelations: { [sampleCard.questionId]: fixtureRelation },
    today
  });
  const fixtureTask = fixtureProjection.tasks[0] || null;
  const resolvedCount = cards.filter((c) => cardIds.includes(c.id) && questionIds.includes(c.questionId)).length;
  const facts = {
    packSchema: pack.schema || null,
    cards: packCards.length,
    questions: Object.keys(pack.questions || {}).length,
    cardIdRange: `${cardIds[0]}..${cardIds.at(-1)}`,
    questionIdRange: `${questionIds[0]}..${questionIds.at(-1)}`,
    cardSchema: data.schema || null,
    reviewKey,
    progressKey,
    metricsKey,
    draft: cards.filter((c) => c.reviewStatus === 'draft').length,
    verified: cards.filter((c) => c.reviewStatus === 'verified').length,
    reviewFieldOnPackCards: packCards.filter((c) => c && typeof c.review === 'object' && c.review !== null).length,
    reviewObjectDraft,
    dataCards: cards.length,
    distinctToolNames,
    methodLibraries,
    sourceRefKinds,
    p206SourceRefs,
    p206NameOverlap,
    toolChoices: cards.reduce((n, c) => n + (Array.isArray(c.toolChoices) ? c.toolChoices.length : 0), 0),
    runtimeVerdict: evidence.verdict || null,
    runtimeAssertions: evidence.totalAssertions ?? assertions.length,
    runtimePassed: evidence.passed ?? assertions.filter((a) => a.ok === true).length,
    runtimeFailed: evidence.failed ?? assertions.filter((a) => a.ok === false).length,
    steps: Array.isArray(evidence.steps) ? evidence.steps.length : null,
    screenshots: Array.isArray(evidence.screenshots) ? evidence.screenshots.length : null,
    pageErrors: Array.isArray(evidence.pageErrors) ? evidence.pageErrors.length : null,
    consoleErrors: Array.isArray(evidence.consoleErrors) ? evidence.consoleErrors.length : null,
    buildReportOk: report.ok === true,
    buildChecks: checks.length,
    buildChecksAllTrue: checks.length > 0 && checks.every((k) => report.checks[k] === true),
    reportHashesMatchLive: reportHashOk
  };
  const packBindingMap = new Map(packCards.map((c) => [c.id, c.questionId]));
  const dataBindingMap = new Map(cards.map((c) => [c.id, c.questionId]));
  const packCardBindingsMatchData = packBindingMap.size === dataBindingMap.size && [...packBindingMap].every(([id, qid]) => dataBindingMap.get(id) === qid);
  const shape = {
    cardIdToQuestionIdResolved: `${resolvedCount}/${cards.length}`,
    packCardsEqualDataCards: JSON.stringify(packCards) === JSON.stringify(cards),
    packCardBindingsMatchData,
    recordKeys: ['errorType', 'thought', 'rule', 'nextAction', 'status', 'at'],
    sampleCardId: sampleCard.id,
    sampleQuestionId: sampleCard.questionId,
    sampleReviewObject: sampleCard.review || null
  };
  const probes = {
    missingRelation: missingRelationProbe,
    allPassed: { status: passedProbe.status, tasks: passedProbe.tasks.length, passedSkipped: passedProbe.passedSkipped },
    fixtureSingleRelation: {
      fixtureOnly: true,
      relation: fixtureRelation,
      status: fixtureProjection.status,
      tasks: fixtureProjection.tasks.length,
      p204TaskId: fixtureTask?.p204Task?.taskId || null,
      p204Due: fixtureTask?.p204Task?.due || null,
      p204Minutes: fixtureTask?.p204Task?.minutes ?? null,
      p201ItemSource: fixtureTask?.p201Item?.source || null,
      p201ReasonCode: fixtureTask?.p201Item?.reasonCode || null,
      droppedForP203: fixtureProjection.droppedForP203
    }
  };
  const version = {
    schema: `shouzhong/p200/p209-${cfg.version}-method-review-probe/v0.1`,
    generatedAt: cstNow(),
    title: `2026-12-30 P-200 × P-209 ${cfg.label}「回顾/校准」投影只读探针（v0.1）`,
    boundary: `只读探针：读 P-209 ${cfg.version} 隔离样板与 P-200 投影器，不改 P-209/${cfg.version}/正式 v2-split；${cfg.subjectName} ${cards.length} 题无 P-401 正式题关系，未做任何真实投影写入；fixture 单条关系只用于形状验证`,
    sources: { index: metaOf(index), app: metaOf(app), cards: metaOf(cardsPath), report: metaOf(reportPath), evidence: metaOf(evidencePath), projector: metaOf(PROJECTOR) },
    p206Source: metaOf(cfg.p206File),
    p206NameOverlap,
    facts,
    shape,
    probes,
    verdict: missingRelationProbe.code === 'E_QUESTION_RELATION' && passedProbe.status === 'EMPTY_QUEUE' && fixtureProjection.status === 'PROJECTED' && packCardBindingsMatchData ? 'BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK' : 'SHAPE_OR_BOUNDARY_FAILED',
    findings: [
      `${cfg.version} 与 v7 回顾记录同构：cardId→questionId ${resolvedCount}/${cards.length} 可解析、pack 嵌入卡与 data 卡绑定一致=${packCardBindingsMatchData}，投影器可直接消费；reviewKey=${reviewKey}`,
      `${cfg.subjectName} ${cards.length} 题没有 P-401 正式题关系：真实 relearn 记录以 E_QUESTION_RELATION 原子失败并列出缺项（PV-02，blocker-before-projection）`,
      `全 passed 或无记录 → EMPTY_QUEUE、tasks=[]，passed 不进入 P-204/P-201（PV-03，boundary-ok）`,
      `fixture 单条关系（${sampleCard.questionId}）可生成 P-204 relearn + P-201 dueQueue，仅验证形状、不是正式题关系（PV-04，fixture-only）`,
      `${cfg.version} 方法卡 ${facts.draft} draft / ${facts.verified} verified；review 对象 ${reviewObjectCards} 卡，reviewStatus 不等于 verified；回顾记录与行为埋点仅留本地，不送 P-203（PV-05，info）`,
      `${cfg.version} sourceRefs 仅 ${JSON.stringify(sourceRefKinds)}，P-206 方法卡引用 ${p206SourceRefs}；methodLibrary=${methodLibraries.join(' / ') || 'none'}；${distinctToolNames} 个去重工具名均为 P-209 自拟草案，不能当 P-206 方法卡已确认（PV-06，info）`,
      `${cfg.version} 与 P-206 ${cfg.subjectName} 卡仅按名称做低置信字面审计：P-206 ${p206Cards.length} 卡 / 去重名 ${p206Names.length}，精确同名 ${nameExact.length} 对、字面包含候选 ${nameSubstring.length} 对，全部 unconfirmed，不是方法映射（PV-07，info）`
    ]
  };
  return { cfg, version, cards, facts, probes };
}

function renderProbeMd(p) {
  const lines = [];
  lines.push(`# ${p.title}`);
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）；判定：**${p.verdict}**`);
  lines.push(`- 边界：${p.boundary}`);
  lines.push('');
  lines.push('## 源文件与哈希');
  lines.push('');
  lines.push('| 源 | 路径 | 字节 | sha256 |');
  lines.push('| --- | --- | ---: | --- |');
  for (const [k, v] of Object.entries(p.sources)) lines.push(`| ${k} | \`${v.path}\` | ${v.bytes} | \`${v.sha256}\` |`);
  lines.push('');
  lines.push('## 方法卡与运行事实');
  lines.push('');
  for (const [k, v] of Object.entries(p.facts)) lines.push(`- ${k}：${typeof v === 'string' ? v : JSON.stringify(v)}`);
  lines.push('');
  lines.push('## 形状与探针');
  lines.push('');
  lines.push(`- 形状：${JSON.stringify(p.shape)}`);
  lines.push(`- 缺关系：${JSON.stringify(p.probes.missingRelation)}`);
  lines.push(`- 全 passed：${JSON.stringify(p.probes.allPassed)}`);
  lines.push(`- fixture 单条关系：${JSON.stringify(p.probes.fixtureSingleRelation)}`);
  lines.push('');
  lines.push('## 发现');
  lines.push('');
  for (const f of p.findings) lines.push(`- ${f}`);
  lines.push('');
  return lines.join('\n');
}

const built = CONFIGS.map(probeVersion);
for (const b of built.filter((x) => ['v13', 'v14'].includes(x.cfg.version))) {
  const stem = `20261230-P200-P209${b.cfg.version}方法卡回顾投影探针`;
  fs.writeFileSync(rel(`回执/P-200/p209-method-cards-bridge/${stem}.json`), JSON.stringify(b.version, null, 2) + '\n', 'utf8');
  fs.writeFileSync(rel(`回执/P-200/p209-method-cards-bridge/${stem}.md`), renderProbeMd(b.version), 'utf8');
}

const versions = built.map((b) => ({
  version: b.cfg.version,
  subjectCode: b.cfg.subjectCode,
  subjectName: b.cfg.subjectName,
  label: b.cfg.label,
  dir: b.cfg.dir,
  packSchema: b.facts.packSchema,
  cardSchema: b.facts.cardSchema,
  cards: b.facts.cards,
  questions: b.facts.questions,
  cardIdRange: b.facts.cardIdRange,
  distinctToolNames: b.facts.distinctToolNames,
  methodLibraries: b.facts.methodLibraries,
  sourceRefKinds: b.facts.sourceRefKinds,
  p206SourceRefs: b.facts.p206SourceRefs,
  p206Source: b.version.p206Source,
  p206NameOverlap: b.version.p206NameOverlap,
  toolChoices: b.facts.toolChoices,
  draft: b.facts.draft,
  verified: b.facts.verified,
  reviewObjects: b.facts.reviewFieldOnPackCards,
  reviewObjectDraft: b.facts.reviewObjectDraft,
  reviewKey: b.facts.reviewKey,
  progressKey: b.facts.progressKey,
  metricsKey: b.facts.metricsKey,
  buildChecks: b.facts.buildChecks,
  buildChecksAllTrue: b.facts.buildChecksAllTrue,
  reportHashesMatchLive: b.facts.reportHashesMatchLive,
  runtimeVerdict: b.facts.runtimeVerdict,
  runtimeAssertions: b.facts.runtimeAssertions,
  runtimePassed: b.facts.runtimePassed,
  runtimeFailed: b.facts.runtimeFailed,
  steps: b.facts.steps,
  screenshots: b.facts.screenshots,
  pageErrors: b.facts.pageErrors,
  consoleErrors: b.facts.consoleErrors,
  packCardsEqualDataCards: b.version.shape.packCardsEqualDataCards,
  packCardBindingsMatchData: b.version.shape.packCardBindingsMatchData,
  probeVerdict: b.version.verdict,
  missingRelation: b.probes.missingRelation,
  allPassed: b.probes.allPassed,
  fixtureSingleRelation: { ...b.probes.fixtureSingleRelation, relation: undefined },
  runtimes: b.version.sources,
  probeSha256: null
}));
for (const v of versions) {
  if (['v13', 'v14'].includes(v.version)) {
    const stem = `20261230-P200-P209${v.version}方法卡回顾投影探针.json`;
    v.probeSha256 = sha('回执/P-200/p209-method-cards-bridge/' + stem);
  }
}
const summary = {
  versions: versions.length,
  cards: versions.reduce((n, v) => n + v.cards, 0),
  questions: versions.reduce((n, v) => n + v.questions, 0),
  toolChoices: versions.reduce((n, v) => n + v.toolChoices, 0),
  draft: versions.reduce((n, v) => n + v.draft, 0),
  verified: versions.reduce((n, v) => n + v.verified, 0),
  reviewObjects: versions.reduce((n, v) => n + v.reviewObjects, 0),
  runtimeAssertions: versions.reduce((n, v) => n + v.runtimeAssertions, 0),
  fixtureProjected: versions.filter((v) => v.fixtureSingleRelation.status === 'PROJECTED').length,
  missingRelationBlocked: versions.filter((v) => v.missingRelation.code === 'E_QUESTION_RELATION').length,
  allPassedEmptyQueue: versions.filter((v) => v.allPassed.status === 'EMPTY_QUEUE').length,
  packBindingsMatch: versions.filter((v) => v.packCardBindingsMatchData).length,
  p206SourceRefs: versions.reduce((n, v) => n + v.p206SourceRefs, 0),
  versionsWithoutP206Refs: versions.filter((v) => v.p206SourceRefs === 0).length,
  p206NameExact: versions.reduce((n, v) => n + v.p206NameOverlap.exactCount, 0),
  p206NameSubstring: versions.reduce((n, v) => n + v.p206NameOverlap.substringCount, 0),
  p206NameConfirmed: 0
};
const matrix = {
  schema: 'shouzhong/p200/p209-method-cards-matrix/v0.1',
  generatedAt: cstNow(),
  title: `2026-12-30 P-200 × P-209 方法卡回顾投影总桥（v7/v9/v10/v13/v14，${summary.cards} 卡）`,
  boundary: '只读汇总：五版方法卡均缺 P-401 正式题关系，真实 relearn 原子 E_QUESTION_RELATION；fixture 单条关系只验证形状，不是正式映射；不写 P-201/P-203/P-204/P-209，不改正式 v2-split',
  projector: metaOf(PROJECTOR),
  summary,
  versions,
  findings: [
    `五版方法卡共 ${summary.cards} 卡 / ${summary.toolChoices} 工具选项 / ${summary.questions} 道对应真题：v7 数学 ${versions[0].cards} + v9 化学 ${versions[1].cards} + v10 生物 ${versions[2].cards} + v13 语文 ${versions[3].cards} + v14 英语 ${versions[4].cards}`,
    `全部 draft=${summary.draft} / verified=${summary.verified}；review 对象仅 v10/v13/v14（${summary.reviewObjects} 卡），但 status 均为 draft，不能反推 verified 或教师审定`,
    `五版与 v7 投影器同构：cardId→questionId 绑定 ${summary.packBindingsMatch}/5 与 data 卡一致（v7 嵌入顺序与 data 文件不同但绑定一致）；reviewKey 各自独立（${versions.map((v) => v.reviewKey).join(' / ')}）`,
    `真实记录均无 P-401 正式题关系：缺关系探针 ${summary.missingRelationBlocked}/5 返回 E_QUESTION_RELATION；全 passed ${summary.allPassedEmptyQueue}/5 返回 EMPTY_QUEUE`,
    `fixture 单条关系 ${summary.fixtureProjected}/5 可生成 P-204 relearn + P-201 dueQueue；只验证形状，不得当正式题关系或 P-209 验收`,
    `v13 语文 22 卡（${versions[3].runtimeVerdict} ${versions[3].runtimePassed}/${versions[3].runtimeAssertions} 断言、${versions[3].buildChecks} 项构建检查）与 v14 英语 67 卡（${versions[4].runtimeVerdict} ${versions[4].runtimePassed}/${versions[4].runtimeAssertions} 断言、${versions[4].buildChecks} 项构建检查）已纳入只读回顾投影桥`,
    `五版 sourceRefs 均只指向 question-bank / question-source，P-206 方法卡引用合计 ${summary.p206SourceRefs}（${summary.versionsWithoutP206Refs}/5 版为零）；方法名是 P-209 自拟草案，不能反推已挂载 P-206 方法卡或已确认`,
    `与 P-206 仅按名称做低置信字面审计：精确同名 ${summary.p206NameExact} 对（v14 英语「推理判断题」）、字面包含候选 ${summary.p206NameSubstring} 对（v7 数学 3 + v10 生物 2，含“函数/变量”类泛词）；全部 confirmed=false，不是方法映射或 P-206 复审`,
    '方法卡回顾记录不是 quiz_attempt，不送 P-203；进度/首点计时/错题工具等埋点只留本地 localStorage，不送 P-203/P-204'
  ]
};

function renderMatrixMd(m) {
  const lines = [];
  lines.push(`# ${m.title}`);
  lines.push('');
  lines.push(`- 生成：${m.generatedAt}（Asia/Shanghai）；边界：${m.boundary}`);
  lines.push(`- 汇总：版本 ${m.summary.versions} / 方法卡 ${m.summary.cards} / 工具选项 ${m.summary.toolChoices} / draft ${m.summary.draft} / verified ${m.summary.verified} / review 对象 ${m.summary.reviewObjects} / 运行断言 ${m.summary.runtimeAssertions}`);
  lines.push(`- 探针：缺关系 E_QUESTION_RELATION ${m.summary.missingRelationBlocked}/5；全 passed EMPTY_QUEUE ${m.summary.allPassedEmptyQueue}/5；fixture 单条可投影 ${m.summary.fixtureProjected}/5`);
  lines.push('');
  lines.push('| 版本 | 学科 | 方法卡 | 去重工具名 | 工具选项 | draft/verified | review 对象 | 构建检查 | 运行断言 | 步骤/截图 | 运行判定 | P-206 引用 | 缺关系 | 全 passed | fixture 单条 |');
  lines.push('| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | ---: | --- | --- | ---: | --- | --- | --- |');
  for (const v of m.versions) {
    lines.push(`| ${v.version} | ${v.subjectName} | ${v.cards} | ${v.distinctToolNames} | ${v.toolChoices} | ${v.draft}/${v.verified} | ${v.reviewObjects} | ${v.buildChecks} 全 true=${v.buildChecksAllTrue} | ${v.runtimePassed}/${v.runtimeAssertions} | ${v.steps}/${v.screenshots} | ${v.runtimeVerdict} | ${v.p206SourceRefs} | ${v.missingRelation.code} | ${v.allPassed.status} | ${v.fixtureSingleRelation.status}（${v.fixtureSingleRelation.p204TaskId}） |`);
  }
  lines.push('');
  lines.push('## P-206 名称候选审计（仅字面，不确认）');
  lines.push('');
  lines.push('| 版本 | 学科 | P-206 卡 | P-206 去重名 | 精确同名 | 字面包含候选 | 结论 |');
  lines.push('| --- | --- | ---: | ---: | ---: | ---: | --- |');
  for (const v of m.versions) {
    lines.push(`| ${v.version} | ${v.subjectName} | ${v.p206NameOverlap.p206Cards} | ${v.p206NameOverlap.p206DistinctNames} | ${v.p206NameOverlap.exactCount} | ${v.p206NameOverlap.substringCount} | confirmed=false，非方法映射 |`);
  }
  lines.push('');
  lines.push('> 口径：仅做名称字面比对（去空白、转小写），不带语义/题级/考法映射；精确同名亦未确认（如 v14「推理判断题」为通用题型名），字面包含含“函数/变量”类泛词，全部 `confirmed=false`。');
  lines.push('');
  lines.push('## 发现');
  lines.push('');
  for (const f of m.findings) lines.push(`- ${f}`);
  lines.push('');
  lines.push('## 文件');
  lines.push('');
  lines.push('- 单版探针 JSON/MD：`20261230-P200-P209v13方法卡回顾投影探针.json/.md`、`20261230-P200-P209v14方法卡回顾投影探针.json/.md`');
  lines.push('- 汇总矩阵 JSON/MD：`20261230-P200-P209方法卡回顾投影总桥.json/.md`');
  lines.push('- 复跑：`node 学业工作台/盘点/项目体系/回执/P-200/p209-method-cards-bridge/build-p200-p209-method-cards-matrix.mjs`');
  lines.push('');
  return lines.join('\n');
}

const stemMatrix = '20261230-P200-P209方法卡回顾投影总桥';
fs.writeFileSync(rel(`回执/P-200/p209-method-cards-bridge/${stemMatrix}.json`), JSON.stringify(matrix, null, 2) + '\n', 'utf8');
fs.writeFileSync(rel(`回执/P-200/p209-method-cards-bridge/${stemMatrix}.md`), renderMatrixMd(matrix), 'utf8');
console.log(`WROTE v13 probe / v14 probe / matrix (${matrix.summary.cards} cards, draft=${matrix.summary.draft}, verified=${matrix.summary.verified}, fixture=${matrix.summary.fixtureProjected}/5)`);
