import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p209-v10-review-probe/v0.1';
const OUT_JSON = '20261230-P200-P209v10回顾投影探针.json';
const OUT_MD = '20261230-P200-P209v10回顾投影探针.md';
const V10 = '回执/P-209/隔离试跑/v10-生物22题方法卡';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const meta = (p) => ({ path: p, bytes: fs.statSync(rel(p)).size, sha256: sha(p) });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const projector = await import(pathToFileURL(rel('回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs')).href);

const indexText = readText(V10 + '/index.html');
const appText = readText(V10 + '/app.js');
const dataJson = readJson(V10 + '/data/method-cards-bio.json');
const evidence = readJson(V10 + '/evidence/runtime-evidence.json');
const report = readJson(V10 + '/build-report.json');
const packMatch = indexText.match(/window\.__METHOD_PACK__\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
if (!packMatch) throw new Error('v10 index.html 未找到 window.__METHOD_PACK__');
const pack = JSON.parse(packMatch[1]);
const cards = Array.isArray(pack.cards) ? pack.cards : [];
const reviewKey = (appText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const progressKey = (appText.match(/const PROGRESS_KEY = '([^']+)'/) || [])[1] || null;
const metricsKey = (appText.match(/const METRICS_KEY = '([^']+)'/) || [])[1] || null;
const packQuestionIds = Object.keys(pack.questions || {});
const cardIds = cards.map((c) => c.id);
const resolved = cards.filter((c) => c.id && c.questionId && packQuestionIds.includes(c.questionId)).length;
const reviewFieldOnPackCards = cards.filter((c) => Object.prototype.hasOwnProperty.call(c, 'review')).length;
const reviewObjectDraft = cards.filter((c) => c.review && c.review.status === 'draft').length;
const draft = cards.filter((c) => c.reviewStatus === 'draft').length;
const verified = cards.filter((c) => c.reviewStatus === 'verified').length;
const dataCards = Array.isArray(dataJson.cards) ? dataJson.cards : [];

const sampleCard = cards[0];
const sampleRecord = { errorType: '计算失误', thought: '回顾测试', rule: '先看条件', nextAction: '明日重做', status: 'relearn', at: '2026-12-30' };
let missingRelationProbe = null;
try {
  projector.projectV7Review({ reviewRecords: { [sampleCard.id]: sampleRecord }, cards, questionRelations: {}, today: '2026-12-30' });
  missingRelationProbe = { ok: true };
} catch (e) {
  missingRelationProbe = { ok: false, code: e.code || null, message: e.message, missingQuestionIds: e.detail?.missingQuestionIds || null };
}
const passedProbe = projector.projectV7Review({
  reviewRecords: { [cards[0].id]: { ...sampleRecord, errorType: '无错（回顾通过）', status: 'passed' }, [cards[1].id]: { ...sampleRecord, errorType: '无错（回顾通过）', status: 'passed' } },
  cards,
  questionRelations: {},
  today: '2026-12-30'
});
const result = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 × P-209 v10 生物 22 题「回顾/校准」投影只读探针（v0.1）',
  boundary: '只读探针：读 P-209 v10 隔离样板与 P-200 投影器，不改 P-209/v10/正式 v2-split；生物 22 题无 P-401 正式题关系，未做任何真实投影写入；metrics 仅本地行为统计',
  sources: {
    v10Index: meta(V10 + '/index.html'),
    v10App: meta(V10 + '/app.js'),
    v10Cards: meta(V10 + '/data/method-cards-bio.json'),
    v10Report: meta(V10 + '/build-report.json'),
    v10Evidence: meta(V10 + '/evidence/runtime-evidence.json'),
    projector: meta('回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs')
  },
  v10Facts: {
    packSchema: pack.schema,
    cards: cards.length,
    questions: packQuestionIds.length,
    cardIdRange: cardIds.length ? `${cardIds[0]}..${cardIds[cardIds.length - 1]}` : null,
    reviewKey,
    progressKey,
    metricsKey,
    draft,
    verified,
    reviewFieldOnPackCards,
    reviewObjectDraft,
    dataCards: dataCards.length,
    runtimeVerdict: evidence.verdict,
    runtimeAssertions: evidence.totalAssertions,
    runtimePassed: evidence.passed,
    runtimeFailed: evidence.failed,
    steps: Array.isArray(evidence.steps) ? evidence.steps.length : null,
    screenshots: Array.isArray(evidence.screenshots) ? evidence.screenshots.length : null,
    buildReportSchema: report.schema || null
  },
  shape: { cardIdToQuestionIdResolved: `${resolved}/${cards.length}`, recordKeys: Object.keys(sampleRecord), sampleCardId: sampleCard.id, sampleQuestionId: sampleCard.questionId, sampleReviewObject: sampleCard.review || null },
  probes: {
    missingRelation: missingRelationProbe,
    allPassed: { status: passedProbe.status, tasks: passedProbe.tasks.length, passedSkipped: passedProbe.passedSkipped }
  },
  verdict: 'BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK',
  findings: [
    'v10 与 v7 同构：cardId→questionId 22/22 可解析，投影器可直接消费；传 v10 cards 与 localStorage 键 p209-v10-bio-review-v1（PV-01，bridge-ready）',
    '生物 22 题没有 P-401 正式题关系：真实 relearn 记录以 E_QUESTION_RELATION 原子失败并列出缺项（PV-02，blocker-before-projection）',
    '全 passed 或无记录 → EMPTY_QUEUE、tasks=[]，passed 不进入 P-204/P-201（PV-03，boundary-ok）',
    'v10 回顾记录不是 quiz_attempt，不送 P-203；metrics p209-v10-bio-metrics-v1 的 firstToolMs/attempts/wrongTools 仅本地学习行为统计，也不送 P-203/P-204（PV-04，boundary-ok）',
    'v10 22/22 卡已有结构化 review 对象但 status=draft、reviewer=null，不等于 verified；22/22 draft、verified=0（PV-05，info）'
  ]
};

function renderMd(p) {
  const lines = [];
  lines.push(`# ${p.title}`);
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）；结论：**${p.verdict}**`);
  lines.push(`- ${p.boundary}`);
  lines.push(`- 源：v10 index \`${p.sources.v10Index.sha256}\`（${p.sources.v10Index.bytes} B）、cards \`${p.sources.v10Cards.sha256}\`（${p.sources.v10Cards.bytes} B）、evidence \`${p.sources.v10Evidence.sha256}\`（${p.sources.v10Evidence.bytes} B）`);
  lines.push('');
  lines.push('## 事实');
  lines.push('');
  lines.push(`- pack schema \`${p.v10Facts.packSchema}\`，${p.v10Facts.cards} 卡 / ${p.v10Facts.questions} 题（${p.v10Facts.cardIdRange}）；review 键 \`${p.v10Facts.reviewKey}\`，progress 键 \`${p.v10Facts.progressKey}\`，metrics 键 \`${p.v10Facts.metricsKey}\`。`);
  lines.push(`- cardId→questionId 可解析 **${p.shape.cardIdToQuestionIdResolved}**；记录字段 ${p.shape.recordKeys.join('/')}；pack 卡 review 对象 ${p.v10Facts.reviewFieldOnPackCards}/${p.v10Facts.cards}（status=draft ${p.v10Facts.reviewObjectDraft}），data 卡 ${p.v10Facts.dataCards}。`);
  lines.push(`- 运行证据：${p.v10Facts.runtimeVerdict} ${p.v10Facts.runtimePassed}/${p.v10Facts.runtimeAssertions} 断言，${p.v10Facts.steps} 步 / ${p.v10Facts.screenshots} 截图；方法卡 draft=${p.v10Facts.draft}/verified=${p.v10Facts.verified}。`);
  lines.push('');
  lines.push('## 投影探针');
  lines.push('');
  lines.push(`- 缺 P-401 关系（真实 v10 cards，空 relations）：ok=${p.probes.missingRelation.ok}，code=\`${p.probes.missingRelation.code}\`，缺项=${JSON.stringify(p.probes.missingRelation.missingQuestionIds)}。`);
  lines.push(`- 全 passed 探针：status=\`${p.probes.allPassed.status}\`，tasks=${p.probes.allPassed.tasks}，passedSkipped=${p.probes.allPassed.passedSkipped}。`);
  lines.push('');
  lines.push('## findings');
  lines.push('');
  for (const f of p.findings) lines.push(`- ${f}`);
  lines.push('');
  lines.push('## 边界');
  lines.push('');
  lines.push('- P-200 只读探针，不改 P-209 v10 / 正式 v2-split / content / 应用；未做正式关系补齐，未生成任何真实 P-204/P-201 任务。');
  lines.push('- 待 P-401 补生物 22 题正式关系后，用同目录投影器直接投影；在此之前 v10 回顾队列与 metrics 只留 P-209 localStorage。');
  lines.push('');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(result, null, 2) + '\n';
  const md = renderMd(result);
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v7-review-bridge', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v7-review-bridge', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT v10cards=${result.v10Facts.cards} resolved=${result.shape.cardIdToQuestionIdResolved} reviewKey=${result.v10Facts.reviewKey} metricsKey=${result.v10Facts.metricsKey} missingRelation=${result.probes.missingRelation.code} missing=${JSON.stringify(result.probes.missingRelation.missingQuestionIds)} allPassed=${result.probes.allPassed.status} verdict=${result.verdict}`);
}
