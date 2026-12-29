#!/usr/bin/env node
// P-400-E04 内容健康度看板：只读生成快照 JSON 与静态 HTML。
// 用法：node build-health-snapshot.mjs [--root <工程根>]
// 边界：只读 content/ 与 git 基线；只写本目录 health-snapshot.json 与 内容健康度看板-v0.1.html。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let root = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--root') root = args[i + 1];
}
if (!root) {
  let cur = __dirname;
  for (let i = 0; i < 10; i++) {
    if (fs.existsSync(path.join(cur, '学业工作台', 'content', 'manifest.json'))) { root = cur; break; }
    const up = path.dirname(cur);
    if (up === cur) break;
    cur = up;
  }
}
if (!root) throw new Error('找不到工程根（需含 学业工作台/content/manifest.json），请用 --root 指定');
const wb = path.join(root, '学业工作台');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(wb, rel), 'utf8'));
const readJsonAbs = (abs) => JSON.parse(fs.readFileSync(abs, 'utf8'));

const map = readJson('content/knowledge/map.json');
const qmap = readJson('content/learning/question-map.json');
const admission = readJson('content/learning/admission-status.json');
const quiz = readJson('content/quiz/manifest.json');
const manifest = readJson('content/manifest.json');
const debt = readJson('content/reports/content-debt.json');
const batch = readJson('content/content-factory/batch-20261227-A.json');

const SUBJECTS = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
const entries = qmap.entries || [];
const unmapped = qmap.unmapped || [];
const byStatus = qmap.counts.byStatus;

const bySubject = {};
for (const [code, name] of Object.entries(SUBJECTS)) {
  const subj = (map.subjects || []).find((s) => s.code === code) || {};
  const chapters = subj.chapters || subj.units || [];
  const sections = chapters.flatMap((c) => c.sections || []);
  const nodes = sections.reduce((n, s) => n + ((s.nodes || []).length), 0);
  const es = entries.filter((e) => e.subject === code);
  const st = { active: 0, 'needs-repair': 0, quarantined: 0 };
  for (const e of es) st[e.status] = (st[e.status] || 0) + 1;
  bySubject[code] = {
    code, name,
    chapters: chapters.length,
    sections: sections.length,
    nodes,
    entries: es.length,
    active: st.active,
    needsRepair: st['needs-repair'],
    quarantined: st.quarantined,
    unmapped: unmapped.filter((u) => u.subject === code).length,
    quiz: (quiz.counts.bySubject || {})[code] || 0,
    factoryActive: (batch.items || []).filter((i) => i.subject === code).length,
  };
}

// 专题：gap.quiz 为数组，按「dimensions/entities/exam/methods」口径计 398；含 combos/cells 全量 466。
let gapQuiz = 0, gapQuizAll = 0, openSlots = 0, filledSlots = 0, topics = 0;
const topicRoot = path.join(wb, 'content', 'topics');
if (fs.existsSync(topicRoot)) {
  for (const sub of fs.readdirSync(topicRoot)) {
    const dir = path.join(topicRoot, sub);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const j = readJsonAbs(path.join(dir, f));
      if (j.status === 'active') topics++;
      const cnt = (arr) => Array.isArray(arr) ? arr.filter((x) => x === 'quiz').length : 0;
      for (const key of ['dimensions', 'entities', 'exam', 'methods']) {
        for (const x of j[key] || []) {
          const n = cnt(x.gap);
          gapQuiz += n; gapQuizAll += n;
          if (key === 'entities' && Array.isArray(x.cells)) for (const c of x.cells) gapQuizAll += cnt(c.gap);
        }
      }
      for (const c of j.combos || []) gapQuizAll += cnt(c.gap);
      for (const s of j.openSlots || []) {
        if (s.status === 'open') openSlots++;
        else if (s.status === 'filled') filledSlots++;
      }
    }
  }
}

const snapshotDate = new Date().toISOString().slice(0, 10);
// 周增量双窗口基线（总装 2026-12-29 拍板：自然周主口径，滚动 7 天并列参考）
const BASE = { commit: '9387af27', date: '2026-12-21' }; // 归因基线（v0.1 沿用的 -198 归因）
const BASE_NATURAL = { commit: '21ca94ed', date: '2026-12-28' }; // 周一 00:00 前最后提交
const BASE_ROLLING = { commit: '3f23a8f9', date: '2026-12-21' }; // 2026-12-22 00:00 前最后提交
let baseQuiz = null, baseManifest = null, baseBoardIndex = null, baseNaturalManifest = null, baseRollingManifest = null;
try {
  baseQuiz = JSON.parse(execFileSync('git', ['show', `${BASE.commit}:学业工作台/content/quiz/manifest.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  baseManifest = JSON.parse(execFileSync('git', ['show', `${BASE.commit}:学业工作台/content/manifest.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  baseBoardIndex = JSON.parse(execFileSync('git', ['show', `${BASE.commit}:学业工作台/content/indexes/board-index.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  baseNaturalManifest = JSON.parse(execFileSync('git', ['show', `${BASE_NATURAL.commit}:学业工作台/content/manifest.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  baseRollingManifest = JSON.parse(execFileSync('git', ['show', `${BASE_ROLLING.commit}:学业工作台/content/manifest.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
} catch (e) {
  // 基线不可得时保留 null，页面标待核
}

// admission-status 日期分布：2026-12-25 的 active 3 条为基线，2026-12-27 新增 29 条
const dateDist = {};
for (const st of Object.values(admission.statuses || {})) {
  const d = st.statusUpdatedAt || 'unknown';
  dateDist[d] = dateDist[d] || { active: 0, 'needs-repair': 0, quarantined: 0 };
  dateDist[d][st.status] = (dateDist[d][st.status] || 0) + 1;
}
const baseActive = (dateDist['2026-12-25'] || {}).active || 0;
const currentActive = byStatus.active;
const currentNeeds = byStatus['needs-repair'];
// 更直接：基线 needs-repair = 当前 mapped - 基线 active - quarantined
const baseNeeds = qmap.counts.mapped - baseActive - byStatus.quarantined;
const factoryCreated = (batch.createdAt || '').slice(0, 10);
const factoryWeek = factoryCreated >= BASE.date ? batch.counts.active : 0;

// 归因：9387af27 → 当前，逐板块对比 board-index count
const currentBoardIndex = readJson('content/indexes/board-index.json');
const attribution = [];
if (baseBoardIndex) {
  const bm = new Map((baseBoardIndex.boards || []).map((b) => [b.id, b.count]));
  const cm = new Map((currentBoardIndex.boards || []).map((b) => [b.id, b.count]));
  for (const id of new Set([...bm.keys(), ...cm.keys()])) {
    const from = bm.get(id) || 0, to = cm.get(id) || 0;
    if (from !== to) attribution.push({ id, from, to, delta: to - from });
  }
  attribution.sort((a, b) => a.delta - b.delta);
}
const attributionTotal = attribution.reduce((n, x) => n + x.delta, 0);
const attributionGroups = {};
for (const x of attribution) {
  const sub = x.id.slice(0, 2);
  attributionGroups[sub] = (attributionGroups[sub] || 0) + x.delta;
}

// 双窗口：自然周（周一 00:00 → 快照日）/ 滚动 7 天（2026-12-22 → 快照日）
const naturalStart = '2026-12-28';
const rollingStart = '2026-12-22';
const statusUpdatedSince = (d) => Object.values(admission.statuses || {}).filter((s) => (s.statusUpdatedAt || '') >= d);
const naturalUpdated = statusUpdatedSince(naturalStart);
const rollingUpdated = statusUpdatedSince(rollingStart);
const naturalQuiz = baseNaturalManifest ? baseNaturalManifest.counts.quiz : null;
const naturalCardsInBoards = baseNaturalManifest ? baseNaturalManifest.counts.cardsInBoards : null;
const naturalCardsTotal = baseNaturalManifest ? baseNaturalManifest.counts.cardsTotal : null;
const rollingQuiz = baseRollingManifest ? baseRollingManifest.counts.quiz : null;
const rollingCardsInBoards = baseRollingManifest ? baseRollingManifest.counts.cardsInBoards : null;
const rollingCardsTotal = baseRollingManifest ? baseRollingManifest.counts.cardsTotal : null;

const snapshot = {
  schema: 'shouzhong/content-health-snapshot/v1',
  generatedAt: snapshotDate,
  baseline: { ...BASE, note: '周增量基线；基线不可得时对应项为 null/待核' },
  current: {
    learning: {
      total: admission.counts.total,
      active: admission.counts.byStatus.active,
      needsRepair: admission.counts.byStatus['needs-repair'],
      quarantined: admission.counts.byStatus.quarantined,
    },
    factory: {
      batchId: batch.batchId,
      createdAt: factoryCreated,
      total: batch.counts.batch,
      active: batch.counts.active,
      withoutSecId: batch.counts.active,
    },
    questionMap: { mapped: qmap.counts.mapped, unmapped: qmap.counts.unmapped },
    quiz: { total: quiz.counts.total, bySubject: quiz.counts.bySubject, bySource: quiz.counts.bySource },
    cards: {
      boards: manifest.counts.boards,
      cardsInBoards: manifest.counts.cardsInBoards,
      cardsTotal: manifest.counts.cardsTotal,
      unassigned: manifest.counts.unassigned,
    },
    topics: { active: topics, gapQuiz, gapQuizAll, openSlots: openSlots + filledSlots, openSlotsOpen: openSlots, filledSlots },
    gaps: {
      silentMissed: quiz.counts.total - (qmap.counts.mapped + qmap.counts.unmapped),
      noProv: debt.totals.noProv,
      noBody: debt.totals.noBody,
      noGsrc: debt.totals.noGsrc,
      sectionLabs: 46,
    },
    bySubject,
  },
  weeklyDelta: {
    active: { from: baseActive, to: currentActive, delta: currentActive - baseActive, note: '按 statusUpdatedAt：2026-12-25 active 3 条；2026-12-27 H1 合入新增 29 条' },
    needsRepair: { from: baseNeeds, to: currentNeeds, delta: currentNeeds - baseNeeds },
    quarantined: { from: byStatus.quarantined, to: byStatus.quarantined, delta: 0 },
    quizTotal: baseQuiz ? { from: baseQuiz.counts.total, to: quiz.counts.total, delta: quiz.counts.total - baseQuiz.counts.total, note: '含 textbook-b 入题库 +740' } : null,
    cardsInBoards: baseManifest ? { from: baseManifest.counts.cardsInBoards, to: manifest.counts.cardsInBoards, delta: manifest.counts.cardsInBoards - baseManifest.counts.cardsInBoards, note: '口径/归档变化，非新增，不当作增长' } : null,
    cardsTotal: baseManifest ? { from: baseManifest.counts.cardsTotal, to: manifest.counts.cardsTotal, delta: manifest.counts.cardsTotal - baseManifest.counts.cardsTotal } : null,
    factoryActive: { from: 0, to: batch.counts.active, delta: factoryWeek, note: `工厂首批 ${factoryCreated}；基线无工厂账，不并入学习账` },
  },
  weeklyWindows: {
    naturalWeek: {
      label: '自然周（周一 00:00 → 快照日）',
      range: `${naturalStart} → ${snapshotDate}`,
      baseline: { ...BASE_NATURAL, note: '周一 00:00 前最后提交；admission-status 在该提交不存在，学习账变化按 statusUpdatedAt 计' },
      items: {
        active: { from: currentActive - naturalUpdated.filter((s) => s.status === 'active').length, to: currentActive, delta: naturalUpdated.filter((s) => s.status === 'active').length, note: `本周 statusUpdatedAt≥${naturalStart} 的 active ${naturalUpdated.filter((s) => s.status === 'active').length} 条` },
        needsRepair: { from: currentNeeds - naturalUpdated.filter((s) => s.status === 'needs-repair').length, to: currentNeeds, delta: naturalUpdated.filter((s) => s.status === 'needs-repair').length },
        quarantined: { from: byStatus.quarantined - naturalUpdated.filter((s) => s.status === 'quarantined').length, to: byStatus.quarantined, delta: naturalUpdated.filter((s) => s.status === 'quarantined').length },
        quiz: naturalQuiz === null ? null : { from: naturalQuiz, to: quiz.counts.total, delta: quiz.counts.total - naturalQuiz },
        cardsInBoards: naturalCardsInBoards === null ? null : { from: naturalCardsInBoards, to: manifest.counts.cardsInBoards, delta: manifest.counts.cardsInBoards - naturalCardsInBoards },
        cardsTotal: naturalCardsTotal === null ? null : { from: naturalCardsTotal, to: manifest.counts.cardsTotal, delta: manifest.counts.cardsTotal - naturalCardsTotal },
      },
    },
    rolling7d: {
      label: '滚动 7 天（2026-12-22 → 快照日）',
      range: `${rollingStart} → ${snapshotDate}`,
      baseline: { ...BASE_ROLLING, note: '2026-12-22 00:00 前最后提交；该提交无 content/learning/，学习账按 statusUpdatedAt 计' },
      items: {
        active: { from: null, to: currentActive, delta: null, note: `周内 statusUpdatedAt≥${rollingStart} 的 active ${rollingUpdated.filter((s) => s.status === 'active').length} 条（12-25 3 + 12-27 29）；基线账缺失` },
        needsRepair: { from: null, to: currentNeeds, delta: null, note: `周内 statusUpdatedAt≥${rollingStart} 的 needs-repair ${rollingUpdated.filter((s) => s.status === 'needs-repair').length} 条；基线账缺失` },
        quarantined: { from: null, to: byStatus.quarantined, delta: null },
        quiz: rollingQuiz === null ? null : { from: rollingQuiz, to: quiz.counts.total, delta: quiz.counts.total - rollingQuiz, note: '含 textbook-b 入题库 +740' },
        cardsInBoards: rollingCardsInBoards === null ? null : { from: rollingCardsInBoards, to: manifest.counts.cardsInBoards, delta: manifest.counts.cardsInBoards - rollingCardsInBoards, note: '含数学另册归档 -260 与 WL/SW/HX +62' },
        cardsTotal: rollingCardsTotal === null ? null : { from: rollingCardsTotal, to: manifest.counts.cardsTotal, delta: manifest.counts.cardsTotal - rollingCardsTotal },
      },
    },
  },
  attribution: {
    baseline: { ...BASE, note: '9387af27 → 当前，逐板块 board-index count 对比' },
    total: attributionTotal,
    groups: attributionGroups,
    boards: attribution,
  },
  notes: [
    '学习准入账与内容工厂账分列，禁止相加。',
    'repairQueue 只含 needs-repair；quarantined 单列。',
    '周增量双窗口：自然周（周一 00:00→快照日）为主口径，滚动 7 天并列参考；两栏各标口径，不混算。',
    'cardsInBoards -198 归因基线为 9387af27（2026-12-21），仅用于归因，不等同周增量。',
    '工厂账为首批 2026-12-27，不并入学习账；卡片数只显示 content/manifest 口径。',
  ],
};

const jsonPath = path.join(__dirname, 'health-snapshot.json');
fs.writeFileSync(jsonPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');

const tplPath = path.join(__dirname, 'dashboard.template.html');
if (fs.existsSync(tplPath)) {
  const tpl = fs.readFileSync(tplPath, 'utf8');
  const html = tpl.replace('/*__SNAPSHOT__*/null', JSON.stringify(snapshot));
  fs.writeFileSync(path.join(__dirname, '内容健康度看板-v0.2.html'), html, 'utf8');
}
console.log(`OK ${jsonPath}`);
console.log(`active=${currentActive} needs=${currentNeeds} quarantined=${byStatus.quarantined} quiz=${quiz.counts.total} gap=${gapQuiz}/${gapQuizAll} openSlots=${openSlots}`);
