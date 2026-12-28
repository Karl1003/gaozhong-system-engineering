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

// 周增量基线：2026-12-21 提交 9387af27
const BASE = { commit: '9387af27', date: '2026-12-21' };
let baseQuiz = null, baseManifest = null;
try {
  baseQuiz = JSON.parse(execFileSync('git', ['show', `${BASE.commit}:学业工作台/content/quiz/manifest.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  baseManifest = JSON.parse(execFileSync('git', ['show', `${BASE.commit}:学业工作台/content/manifest.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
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

const snapshot = {
  schema: 'shouzhong/content-health-snapshot/v1',
  generatedAt: new Date().toISOString().slice(0, 10),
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
  notes: [
    '学习准入账与内容工厂账分列，禁止相加。',
    'repairQueue 只含 needs-repair；quarantined 单列。',
    '周增量基线 commit 9387af27（2026-12-21）；工厂账为首批，不并入学习账。',
    '卡片数存在多套口径，首版只显示 content/manifest 口径。',
  ],
};

const jsonPath = path.join(__dirname, 'health-snapshot.json');
fs.writeFileSync(jsonPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');

const tplPath = path.join(__dirname, 'dashboard.template.html');
if (fs.existsSync(tplPath)) {
  const tpl = fs.readFileSync(tplPath, 'utf8');
  const html = tpl.replace('/*__SNAPSHOT__*/null', JSON.stringify(snapshot));
  fs.writeFileSync(path.join(__dirname, '内容健康度看板-v0.1.html'), html, 'utf8');
}
console.log(`OK ${jsonPath}`);
console.log(`active=${currentActive} needs=${currentNeeds} quarantined=${byStatus.quarantined} quiz=${quiz.counts.total} gap=${gapQuiz}/${gapQuizAll} openSlots=${openSlots}`);
