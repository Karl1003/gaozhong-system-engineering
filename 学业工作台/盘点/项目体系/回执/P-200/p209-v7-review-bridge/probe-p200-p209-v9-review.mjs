import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
export const SCHEMA = 'shouzhong/p200/p209-v9-review-probe/v0.1';
const OUT_JSON = '20261230-P200-P209v9回顾投影探针.json';
const OUT_MD = '20261230-P200-P209v9回顾投影探针.md';
const V9 = '回执/P-209/隔离试跑/v9-化学19题方法卡';
const rel = (p) => path.join(root, p);
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(rel(p))).digest('hex');
const meta = (p) => ({ path: p, bytes: fs.statSync(rel(p)).size, sha256: sha(p) });
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const projector = await import(pathToFileURL(rel('回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs')).href);

const indexText = readText(V9 + '/index.html');
const appText = readText(V9 + '/app.js');
const dataJson = readJson(V9 + '/data/method-cards-chem.json');
const evidence = readJson(V9 + '/evidence/runtime-evidence.json');
const packMatch = indexText.match(/window\.__METHOD_PACK__\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
if (!packMatch) throw new Error('v9 index.html 未找到 window.__METHOD_PACK__');
const pack = JSON.parse(packMatch[1]);
const cards = Array.isArray(pack.cards) ? pack.cards : [];
const reviewKey = (appText.match(/const REVIEW_KEY = '([^']+)'/) || [])[1] || null;
const progressKey = (appText.match(/const PROGRESS_KEY = '([^']+)'/) || [])[1] || null;
const packQuestionIds = Object.keys(pack.questions || {});
const cardIds = cards.map((c) => c.id);
const resolved = cards.filter((c) => c.id && c.questionId && packQuestionIds.includes(c.questionId)).length;
const reviewFieldOnPackCards = cards.filter((c) => Object.prototype.hasOwnProperty.call(c, 'review')).length;
const draft = cards.filter((c) => c.reviewStatus === 'draft').length;
const verified = cards.filter((c) => c.reviewStatus === 'verified').length;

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
  title: '2026-12-30 P-200 × P-209 v9 化学 19 题「回顾/校准」投影只读探针（v0.1）',
  boundary: '只读探针：读 P-209 v9 隔离样板与 P-200 投影器，不改 P-209/v9/正式 v2-split；化学 19 题无 P-401 正式题关系，未做任何真实投影写入',
  sources: {
    v9Index: meta(V9 + '/index.html'),
    v9App: meta(V9 + '/app.js'),
    v9Cards: meta(V9 + '/data/method-cards-chem.json'),
    v9Evidence: meta(V9 + '/evidence/runtime-evidence.json'),
    projector: meta('回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs')
  },
  v9Facts: {
    packSchema: pack.schema,
    cards: cards.length,
    questions: packQuestionIds.length,
    cardIdRange: cardIds.length ? `${cardIds[0]}..${cardIds[cardIds.length - 1]}` : null,
    reviewKey,
    progressKey,
    draft,
    verified,
    reviewFieldOnPackCards,
    runtimeVerdict: evidence.verdict,
    runtimeAssertions: evidence.totalAssertions,
    runtimePassed: evidence.passed,
    runtimeFailed: evidence.failed,
    steps: Array.isArray(evidence.steps) ? evidence.steps.length : null,
    screenshots: Array.isArray(evidence.screenshots) ? evidence.screenshots.length : null
  },
  shape: { cardIdToQuestionIdResolved: `${resolved}/${cards.length}`, recordKeys: Object.keys(sampleRecord), sampleCardId: sampleCard.id, sampleQuestionId: sampleCard.questionId },
  probes: {
    missingRelation: missingRelationProbe,
    allPassed: { status: passedProbe.status, tasks: passedProbe.tasks.length, passedSkipped: passedProbe.passedSkipped }
  },
  verdict: 'BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK',
  findings: [
    'v9 与 v7 同构：cardId→questionId 19/19 可解析，投影器可直接消费；只需改传 v9 cards 与 localStorage 键 p209-v9-chem-review-v1（PV-01，bridge-ready）',
    '化学 19 题没有 P-401 正式题关系：真实 relearn 记录以 E_QUESTION_RELATION 原子失败并列出缺项（PV-02，blocker-before-projection）',
    '全 passed 或无记录 → EMPTY_QUEUE、tasks=[]，passed 不进入 P-204/P-201（PV-03，boundary-ok）',
    'v9 回顾记录不是 quiz_attempt，不送 P-203；「漏选（部分得分）」自评标签不得覆盖化学客观分（当前化学尚无自动判分闭环）（PV-04，boundary-ok）',
    'v9 19/19 方法卡 draft、verified=0；review 字段未加（PV-05，info）'
  ]
};

function renderMd(p) {
  const lines = [];
  lines.push(`# ${p.title}`);
  lines.push('');
  lines.push(`- 生成：${p.generatedAt}（Asia/Shanghai）；结论：**${p.verdict}**`);
  lines.push(`- ${p.boundary}`);
  lines.push(`- 源：v9 index \`${p.sources.v9Index.sha256}\`（${p.sources.v9Index.bytes} B）、cards \`${p.sources.v9Cards.sha256}\`（${p.sources.v9Cards.bytes} B）、evidence \`${p.sources.v9Evidence.sha256}\`（${p.sources.v9Evidence.bytes} B）`);
  lines.push('');
  lines.push('## 事实');
  lines.push('');
  lines.push(`- pack schema \`${p.v9Facts.packSchema}\`，${p.v9Facts.cards} 卡 / ${p.v9Facts.questions} 题（${p.v9Facts.cardIdRange}）；review 键 \`${p.v9Facts.reviewKey}\`，progress 键 \`${p.v9Facts.progressKey}\`。`);
  lines.push(`- cardId→questionId 可解析 **${p.shape.cardIdToQuestionIdResolved}**；记录字段 ${p.shape.recordKeys.join('/')}；pack 卡 review 字段 ${p.v9Facts.reviewFieldOnPackCards}/${p.v9Facts.cards}。`);
  lines.push(`- 运行证据：${p.v9Facts.runtimeVerdict} ${p.v9Facts.runtimePassed}/${p.v9Facts.runtimeAssertions} 断言，${p.v9Facts.steps} 步 / ${p.v9Facts.screenshots} 截图；方法卡 draft=${p.v9Facts.draft}/verified=${p.v9Facts.verified}。`);
  lines.push('');
  lines.push('## 投影探针');
  lines.push('');
  lines.push(`- 缺 P-401 关系（真实 v9 cards，空 relations）：ok=${p.probes.missingRelation.ok}，code=\`${p.probes.missingRelation.code}\`，缺项=${JSON.stringify(p.probes.missingRelation.missingQuestionIds)}。`);
  lines.push(`- 全 passed 探针：status=\`${p.probes.allPassed.status}\`，tasks=${p.probes.allPassed.tasks}，passedSkipped=${p.probes.allPassed.passedSkipped}。`);
  lines.push('');
  lines.push('## findings');
  lines.push('');
  for (const f of p.findings) lines.push(`- ${f}`);
  lines.push('');
  lines.push('## 边界');
  lines.push('');
  lines.push('- P-200 只读探针，不改 P-209 v9 / 正式 v2-split / content / 应用；未做正式关系补齐，未生成任何真实 P-204/P-201 任务。');
  lines.push('- 待 P-401 补化学 19 题正式关系后，用同目录投影器直接投影；在此之前 v9 回顾队列只留 P-209 localStorage。');
  lines.push('');
  return lines.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(result, null, 2) + '\n';
  const md = renderMd(result);
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v7-review-bridge', OUT_JSON)), json, 'utf8');
  fs.writeFileSync(rel(path.join('回执/P-200/p209-v7-review-bridge', OUT_MD)), md, 'utf8');
  console.log(`WROTE ${OUT_JSON} (${Buffer.byteLength(json)} bytes) / ${OUT_MD} (${Buffer.byteLength(md)} bytes)`);
  console.log(`SNAPSHOT v9cards=${result.v9Facts.cards} resolved=${result.shape.cardIdToQuestionIdResolved} reviewKey=${result.v9Facts.reviewKey} missingRelation=${result.probes.missingRelation.code} missing=${JSON.stringify(result.probes.missingRelation.missingQuestionIds)} allPassed=${result.probes.allPassed.status} verdict=${result.verdict}`);
}
