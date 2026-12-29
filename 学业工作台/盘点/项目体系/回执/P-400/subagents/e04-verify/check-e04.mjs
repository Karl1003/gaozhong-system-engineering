#!/usr/bin/env node
// P-400-E04 内容健康度看板 v0.1 独立只读复核脚本（子智能体 e04-verify）
// 只读：不写任何文件、不改 content/产品/法/状态；git 仅用 `git show`（只读）。
// 用法：node check-e04.mjs [--root <工程根>]   （任意目录可运行，脚本自行定位 学业工作台/）
// 末行固定输出：`N PASS / M FAIL`；M>0 时退出码 1。
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const probe = (d) => fs.existsSync(path.join(d, 'content', 'learning', 'admission-status.json'));
function findBase() {
  let cur = __dirname;
  for (let i = 0; i < 12; i++) {
    if (probe(cur)) return cur;
    const p = path.dirname(cur);
    if (p === cur) break;
    cur = p;
  }
  cur = process.cwd();
  for (let i = 0; i < 12; i++) {
    if (probe(cur)) return cur;
    if (probe(path.join(cur, '学业工作台'))) return path.join(cur, '学业工作台');
    const p = path.dirname(cur);
    if (p === cur) break;
    cur = p;
  }
  throw new Error('找不到 学业工作台/ 根（content/learning/admission-status.json）');
}
const argv = process.argv.slice(2);
const ri = argv.indexOf('--root');
const BASE = ri >= 0 ? path.join(argv[ri + 1], '学业工作台') : findBase();
const ROOT = path.dirname(BASE);

let pass = 0;
let fail = 0;
const failures = [];
const warns = [];
function ok(cond, label, detail = '') {
  if (cond) { pass++; return; }
  fail++;
  failures.push(label + (detail ? ` | ${detail}` : ''));
}
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(BASE, rel), 'utf8'));
const readJsonAbs = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
function gitShow(commit, rel) {
  try {
    return execFileSync('git', ['show', `${commit}:学业工作台/${rel}`], {
      cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (e) { return null; }
}
const gitShowJson = (c, rel) => { const t = gitShow(c, rel); return t === null ? null : JSON.parse(t); };
const gitDate = (c) => {
  try { return execFileSync('git', ['show', '-s', '--format=%cs', c], { cwd: ROOT, encoding: 'utf8' }).trim(); }
  catch (e) { return null; }
};
const sum = (arr) => arr.reduce((n, x) => n + x, 0);
const subjOf = (id) => String(id).split('-')[0];

// ---------- 0. 读入当前数据 ----------
const adm = readJson('content/learning/admission-status.json');
const qmap = readJson('content/learning/question-map.json');
const quiz = readJson('content/quiz/manifest.json');
const manifest = readJson('content/manifest.json');
const batch = readJson('content/content-factory/batch-20261227-A.json');
const debt = readJson('content/reports/content-debt.json');
const boardIndex = readJson('content/indexes/board-index.json');
const sectionLabs = readJson('content/learning/section-labs.json');
const snapPath = path.join(BASE, '盘点', '项目体系', '回执', 'P-400', 'deliverables', 'P-400-E04', 'health-snapshot.json');
const snap = readJsonAbs(snapPath);

const entries = qmap.entries || [];
const unmappedArr = qmap.unmapped || [];
const stCount = {};
for (const e of entries) stCount[e.status] = (stCount[e.status] || 0) + 1;
const admStCount = {};
for (const v of Object.values(adm.statuses || {})) admStCount[v.status] = (admStCount[v.status] || 0) + 1;

// 专题
let gapQuiz = 0, gapQuizAll = 0, openSlots = 0, filledSlots = 0, topicsActive = 0, topicsAll = 0;
const topicRoot = path.join(BASE, 'content', 'topics');
for (const sub of fs.readdirSync(topicRoot)) {
  const dir = path.join(topicRoot, sub);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const j = readJsonAbs(path.join(dir, f));
    topicsAll++;
    if (j.status === 'active') topicsActive++;
    const cnt = (a) => (Array.isArray(a) ? a.filter((x) => x === 'quiz').length : 0);
    for (const key of ['dimensions', 'entities', 'exam', 'methods']) {
      for (const x of j[key] || []) {
        const n = cnt(x.gap);
        gapQuiz += n;
        gapQuizAll += n;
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

const boardSum = sum((boardIndex.boards || []).map((b) => b.count));
const boardDir = path.join(BASE, 'content', 'knowledge', 'boards');
const boardFiles = fs.readdirSync(boardDir).filter((x) => x.endsWith('.json'));
const boardFilesSum = sum(boardFiles.map((f) => (readJsonAbs(path.join(boardDir, f)).cards || []).length));
const quizFilesSum = sum((quiz.files || []).map((f) => f.count));
const quizBySubjectSum = sum(Object.values(quiz.counts.bySubject || {}));
const factoryActiveItems = (batch.items || []).filter((i) => i.state === 'active').length;

const cur = {
  active: adm.counts.byStatus.active,
  needsRepair: adm.counts.byStatus['needs-repair'],
  quarantined: adm.counts.byStatus.quarantined,
  factoryActive: batch.counts.active,
  mapped: qmap.counts.mapped,
  unmapped: qmap.counts.unmapped,
  quizTotal: quiz.counts.total,
  cardsInBoards: manifest.counts.cardsInBoards,
  cardsTotal: manifest.counts.cardsTotal,
  gapQuiz, gapQuizAll, openSlots, filledSlots,
  silentMissed: quiz.counts.total - (qmap.counts.mapped + qmap.counts.unmapped),
};

// ---------- A. 11 组指标（12 个数值）复算 ----------
ok(cur.active === 32, 'A1 学习 active=32', `实际 ${cur.active}`);
ok(stCount.active === 32, 'A2 question-map entries 逐条 active=32', `实际 ${stCount.active}`);
ok(admStCount.active === 32, 'A3 admission.statuses 逐条 active=32', `实际 ${admStCount.active}`);
ok(cur.needsRepair === 771, 'A4 学习 needs-repair=771', `实际 ${cur.needsRepair}`);
ok(stCount['needs-repair'] === 771, 'A5 entries 逐条 needs-repair=771', `实际 ${stCount['needs-repair']}`);
ok(cur.quarantined === 12, 'A6 学习 quarantined=12', `实际 ${cur.quarantined}`);
ok(stCount.quarantined === 12, 'A7 entries 逐条 quarantined=12', `实际 ${stCount.quarantined}`);
ok(admStCount.quarantined === 12, 'A8 admission 逐条 quarantined=12', `实际 ${admStCount.quarantined}`);
ok(cur.active + cur.needsRepair + cur.quarantined === qmap.counts.mapped, 'A9 三态闭合 32+771+12=815');
ok(cur.factoryActive === 50, 'A10 工厂 active=50', `实际 ${cur.factoryActive}`);
ok((batch.items || []).length === 50 && factoryActiveItems === 50, 'A11 工厂批次 50 题且 state=active 50', `items=${(batch.items || []).length} activeItems=${factoryActiveItems}`);
ok(cur.mapped === 815 && entries.length === 815, 'A12 mapped=815（counts 与 entries 一致）', `counts=${cur.mapped} entries=${entries.length}`);
ok(cur.unmapped === 75 && unmappedArr.length === 75, 'A13 unmapped=75（counts 与数组一致）', `counts=${cur.unmapped} arr=${unmappedArr.length}`);
ok(cur.quizTotal === 2072, 'A14 quiz=2072', `实际 ${cur.quizTotal}`);
ok(quizFilesSum === 2072, 'A15 quiz.files 合计=2072', `实际 ${quizFilesSum}`);
ok(quizBySubjectSum === 2072, 'A16 quiz.bySubject 合计=2072', `实际 ${quizBySubjectSum}`);
ok(cur.cardsInBoards === 1670, 'A17 cardsInBoards=1670', `实际 ${cur.cardsInBoards}`);
ok(boardSum === 1670, 'A18 board-index 43 块合计=1670', `实际 ${boardSum}`);
ok(boardFiles.length === 43 && boardFilesSum === 1670, 'A19 43 个板块文件 cards 合计=1670', `files=${boardFiles.length} sum=${boardFilesSum}`);
ok(cur.cardsTotal === 1947, 'A20 cardsTotal=1947', `实际 ${cur.cardsTotal}`);
ok(cur.cardsInBoards + manifest.counts.unassigned + manifest.counts.cardsOutOfScope === 1947,
  'A21 1670+16(unassigned)+261(另册)=1947',
  `${cur.cardsInBoards}+${manifest.counts.unassigned}+${manifest.counts.cardsOutOfScope}`);
ok(cur.gapQuiz === 398, 'A22 topics gap(quiz)=398', `实际 ${cur.gapQuiz}`);
ok(cur.gapQuizAll === 466, 'A23 topics gap 全结构=466', `实际 ${cur.gapQuizAll}`);
ok(cur.openSlots + cur.filledSlots === 97, 'A24 openSlots 合计=97', `实际 ${cur.openSlots + cur.filledSlots}`);
ok(cur.openSlots === 85 && cur.filledSlots === 12, 'A25 openSlots 分态 open 85 / filled 12', `open=${cur.openSlots} filled=${cur.filledSlots}`);
ok(cur.silentMissed === 1182, 'A26 静默漏扫=1182（2072-890）', `实际 ${cur.silentMissed}`);
ok(topicsAll === 20 && topicsActive === 20, 'A27 专题文件 20 个且全 active', `all=${topicsAll} active=${topicsActive}`);

// 快照漂移核对（health-snapshot.json 的 current 与复算一致）
const sc = snap.current || {};
ok(sc.learning && sc.learning.active === cur.active && sc.learning.needsRepair === cur.needsRepair && sc.learning.quarantined === cur.quarantined,
  'A28 快照 learning 与复算一致');
ok(sc.factory && sc.factory.active === cur.factoryActive, 'A29 快照 factory.active 与复算一致');
ok(sc.questionMap && sc.questionMap.mapped === cur.mapped && sc.questionMap.unmapped === cur.unmapped, 'A30 快照 questionMap 与复算一致');
ok(sc.quiz && sc.quiz.total === cur.quizTotal, 'A31 快照 quiz.total 与复算一致');
ok(sc.cards && sc.cards.cardsInBoards === cur.cardsInBoards && sc.cards.cardsTotal === cur.cardsTotal, 'A32 快照 cards 与复算一致');
ok(sc.topics && sc.topics.gapQuiz === cur.gapQuiz && sc.topics.gapQuizAll === cur.gapQuizAll && sc.topics.openSlots === 97 && sc.topics.openSlotsOpen === 85 && sc.topics.filledSlots === 12,
  'A33 快照 topics 与复算一致');
ok(sc.gaps && sc.gaps.silentMissed === cur.silentMissed, 'A34 快照 gaps.silentMissed 与复算一致');
ok(sc.gaps && sc.gaps.noProv === debt.totals.noProv && sc.gaps.noBody === debt.totals.noBody && sc.gaps.noGsrc === debt.totals.noGsrc,
  'A35 快照 gaps 债务三数=content-debt.totals（122/143/113）',
  `${sc.gaps && sc.gaps.noProv}/${debt.totals.noProv} ${sc.gaps && sc.gaps.noBody}/${debt.totals.noBody} ${sc.gaps && sc.gaps.noGsrc}/${debt.totals.noGsrc}`);
ok(sc.gaps && sc.gaps.sectionLabs === (sectionLabs.links || []).length, 'A36 快照 sectionLabs=section-labs.links 长度（46）',
  `快照=${sc.gaps && sc.gaps.sectionLabs} links=${(sectionLabs.links || []).length}`);
if (sc.gaps && sc.gaps.sectionLabs === 46) warns.push('sectionLabs=46 在 build-health-snapshot.mjs 中是硬编码常量（数值恰与 links 长度 46 一致）');

// bySubject 六科逐字段
const SUBJECTS = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'];
const kMap = JSON.parse(gitShowJson && JSON.stringify(readJson('content/knowledge/map.json')));
let bySubjOk = true;
const bySubjDiff = [];
for (const code of SUBJECTS) {
  const subj = (kMap.subjects || []).find((s) => s.code === code) || {};
  const chapters = subj.chapters || subj.units || [];
  const sections = chapters.flatMap((c) => c.sections || []);
  const nodes = sum(sections.map((s) => (s.nodes || []).length));
  const es = entries.filter((e) => e.subject === code);
  const c = { active: 0, 'needs-repair': 0, quarantined: 0 };
  for (const e of es) c[e.status] = (c[e.status] || 0) + 1;
  const exp = {
    chapters: chapters.length, sections: sections.length, nodes,
    entries: es.length, active: c.active, needsRepair: c['needs-repair'], quarantined: c.quarantined,
    unmapped: unmappedArr.filter((u) => u.subject === code).length,
    quiz: (quiz.counts.bySubject || {})[code] || 0,
    factoryActive: (batch.items || []).filter((i) => i.subject === code).length,
  };
  const got = (sc.bySubject || {})[code] || {};
  for (const k of Object.keys(exp)) if (got[k] !== exp[k]) { bySubjOk = false; bySubjDiff.push(`${code}.${k} 快照=${got[k]} 复算=${exp[k]}`); }
}
ok(bySubjOk, 'A37 快照 bySubject 六科逐字段与复算一致', bySubjDiff.join('; '));

// 禁混算：工厂 50 题与学习 active 32 不重叠；50 题全在 unmapped 75 内
const idsQ = new Set(entries.map((e) => e.id));
const idsU = new Set(unmappedArr.map((u) => u.id));
const idsB = (batch.items || []).map((i) => i.id);
ok(idsB.every((id) => !idsQ.has(id)), 'A38 工厂 50 题与学习 entries 0 重叠（禁相加）');
ok(idsB.every((id) => idsU.has(id)), 'A39 工厂 50 题全在 question-map.unmapped 75 内');

// ---------- B. 双窗口周增量 ----------
ok(gitDate('9387af27') === '2026-12-21', 'B1 基线 9387af27 提交日=2026-12-21', String(gitDate('9387af27')));
ok(gitDate('3f23a8f9') === '2026-12-21', 'B2 基线 3f23a8f9 提交日=2026-12-21', String(gitDate('3f23a8f9')));
ok(gitDate('21ca94ed') === '2026-12-27', 'B3 基线 21ca94ed 提交日=2026-12-27', String(gitDate('21ca94ed')));
ok(gitDate('658bbe24') === '2026-12-27', 'B4 严格自然周基线 658bbe24 提交日=2026-12-27', String(gitDate('658bbe24')));
ok(gitDate('88526f7a') === '2026-12-21', 'B5 严格滚动基线 88526f7a 提交日=2026-12-21', String(gitDate('88526f7a')));

const m9387 = gitShowJson('9387af27', 'content/manifest.json');
const q9387 = gitShowJson('9387af27', 'content/quiz/manifest.json');
const m3f = gitShowJson('3f23a8f9', 'content/manifest.json');
const q3f = gitShowJson('3f23a8f9', 'content/quiz/manifest.json');
const m21 = gitShowJson('21ca94ed', 'content/manifest.json');
const q21 = gitShowJson('21ca94ed', 'content/quiz/manifest.json');
const b21 = gitShowJson('21ca94ed', 'content/indexes/board-index.json');
const a21 = gitShowJson('21ca94ed', 'content/learning/admission-status.json');
const qm21 = gitShowJson('21ca94ed', 'content/learning/question-map.json');
const b9387 = gitShowJson('9387af27', 'content/indexes/board-index.json');
const b3f = gitShowJson('3f23a8f9', 'content/indexes/board-index.json');
const bAb = gitShowJson('ab34bb61', 'content/indexes/board-index.json');
const mAb = gitShowJson('ab34bb61', 'content/manifest.json');
const m885 = gitShowJson('88526f7a', 'content/manifest.json');
const q885 = gitShowJson('88526f7a', 'content/quiz/manifest.json');
const b885 = gitShowJson('88526f7a', 'content/indexes/board-index.json');
const m658 = gitShowJson('658bbe24', 'content/manifest.json');
const q658 = gitShowJson('658bbe24', 'content/quiz/manifest.json');
const b658 = gitShowJson('658bbe24', 'content/indexes/board-index.json');
const a658 = gitShowJson('658bbe24', 'content/learning/admission-status.json');

// 窗口 A：自然周 2026-12-28 00:00 → 2026-12-29，基线 21ca94ed
ok(m21 && q21 && b21, 'B6 21ca94ed 的 manifest/quiz/board-index 可读');
ok(q21.counts.total === 2072 && cur.quizTotal === 2072, 'B7 自然周 quiz：2072→2072，delta 0', `from=${q21 && q21.counts.total}`);
ok(m21.counts.cardsInBoards === 1670 && cur.cardsInBoards === 1670, 'B8 自然周 cardsInBoards：1670→1670，delta 0', `from=${m21 && m21.counts.cardsInBoards}`);
ok(m21.counts.cardsTotal === 1947 && cur.cardsTotal === 1947, 'B9 自然周 cardsTotal：1947→1947，delta 0', `from=${m21 && m21.counts.cardsTotal}`);
ok(a21 === null, 'B10 21ca94ed 无 admission-status.json（学习三态无基线账）');
const qm21HasStatus = qm21 && (qm21.entries || []).some((e) => Object.prototype.hasOwnProperty.call(e, 'status'));
ok(qm21 && (qm21.entries || []).length === 815 && qm21HasStatus === false,
  'B11 21ca94ed question-map 815 条且 entries 无 status 字段（from 不可由该提交取得）', `hasStatus=${qm21HasStatus}`);
const dd = {};
for (const v of Object.values(adm.statuses || {})) {
  const d = v.statusUpdatedAt || 'unknown';
  dd[d] = dd[d] || { active: 0, 'needs-repair': 0, quarantined: 0 };
  dd[d][v.status] = (dd[d][v.status] || 0) + 1;
}
const backActive = (dd['2026-12-25'] || {}).active || 0;
const backAdded = (dd['2026-12-27'] || {}).active || 0;
const backNeeds = qmap.counts.mapped - backActive - cur.quarantined;
ok(backActive === 3 && backAdded === 29, 'B12 回填口径 statusUpdatedAt：12-25 active 3 条、12-27 新增 29 条', `3=${backActive} 29=${backAdded}`);
ok(backNeeds === 800, 'B13 回填口径基线 needs-repair=815-3-12=800', `实际 ${backNeeds}`);
ok(cur.active - backActive === 29 && cur.needsRepair - backNeeds === -29 && cur.quarantined - cur.quarantined === 0,
  'B14 回填口径 delta：active +29 / needs-repair -29 / quarantined 0');
ok(m658 && q658 && b658 && a658, 'B15 658bbe24（12-28 00:00 前最后提交）四文件可读');
ok(q658.counts.total === cur.quizTotal && m658.counts.cardsInBoards === cur.cardsInBoards && m658.counts.cardsTotal === cur.cardsTotal
  && sum(b658.boards.map((b) => b.count)) === boardSum && a658.counts.byStatus.active === cur.active
  && a658.counts.byStatus['needs-repair'] === cur.needsRepair && a658.counts.byStatus.quarantined === cur.quarantined,
  'B16 严格 2026-12-28 00:00 基线 658bbe24 四文件状态=当前（六项 delta 全 0）');

// 窗口 B：滚动 7 天 2026-12-22 00:00 → 2026-12-29，基线 3f23a8f9
ok(q3f.counts.total === 1332, 'B17 滚动 quiz from=1332', `实际 ${q3f.counts.total}`);
ok(cur.quizTotal - q3f.counts.total === 740, 'B18 滚动 quiz delta=+740', `实际 ${cur.quizTotal - q3f.counts.total}`);
const srcDelta = {};
for (const [k, v] of Object.entries(quiz.counts.bySource || {})) srcDelta[k] = v - ((q3f.counts.bySource || {})[k] || 0);
ok(srcDelta['textbook-b'] === 740 && Object.entries(srcDelta).filter(([k]) => k !== 'textbook-b').every(([, v]) => v === 0),
  'B19 滚动 quiz 增量仅来自 textbook-b +740', JSON.stringify(srcDelta));
ok(m3f.counts.cardsInBoards === 1919, 'B20 滚动 cardsInBoards from=1919', `实际 ${m3f.counts.cardsInBoards}`);
ok(cur.cardsInBoards - m3f.counts.cardsInBoards === -249, 'B21 滚动 cardsInBoards delta=-249', `实际 ${cur.cardsInBoards - m3f.counts.cardsInBoards}`);
ok(m3f.counts.cardsTotal === 1935 && cur.cardsTotal - m3f.counts.cardsTotal === 12, 'B22 滚动 cardsTotal 1935→1947 delta=+12', `from=${m3f.counts.cardsTotal}`);
ok(gitShow('3f23a8f9', 'content/learning/admission-status.json') === null && gitShow('3f23a8f9', 'content/learning/question-map.json') === null,
  'B23 3f23a8f9 无 content/learning 账（学习三态 from 无基线）');
ok(m885.counts.cardsInBoards === m3f.counts.cardsInBoards && m885.counts.cardsTotal === m3f.counts.cardsTotal
  && q885.counts.total === q3f.counts.total && sum(b885.boards.map((b) => b.count)) === sum(b3f.boards.map((b) => b.count)),
  'B24 88526f7a（12-22 00:00 前最后提交）三项与 3f23a8f9 状态相同');

// v0.1 快照自带的 9387af27 基线周增量
const wd = snap.weeklyDelta || {};
ok(snap.baseline && snap.baseline.commit === '9387af27', 'B25 快照 baseline.commit=9387af27', String(snap.baseline && snap.baseline.commit));
ok(m9387.counts.cardsInBoards === 1868 && q9387.counts.total === 1332 && m9387.counts.cardsTotal === 1884,
  'B26 9387af27 基线值 1868/1884/1332', `${m9387.counts.cardsInBoards}/${m9387.counts.cardsTotal}/${q9387.counts.total}`);
ok(wd.active && wd.active.from === 3 && wd.active.to === 32 && wd.active.delta === 29, 'B27 快照 active 3→32 +29');
ok(wd.needsRepair && wd.needsRepair.from === 800 && wd.needsRepair.to === 771 && wd.needsRepair.delta === -29, 'B28 快照 needsRepair 800→771 -29');
ok(wd.quarantined && wd.quarantined.from === 12 && wd.quarantined.to === 12 && wd.quarantined.delta === 0, 'B29 快照 quarantined 12→12 0');
ok(wd.quizTotal && wd.quizTotal.from === 1332 && wd.quizTotal.to === 2072 && wd.quizTotal.delta === 740, 'B30 快照 quizTotal 1332→2072 +740');
ok(wd.cardsInBoards && wd.cardsInBoards.from === 1868 && wd.cardsInBoards.to === 1670 && wd.cardsInBoards.delta === -198, 'B31 快照 cardsInBoards 1868→1670 -198');
ok(wd.cardsTotal && wd.cardsTotal.from === 1884 && wd.cardsTotal.to === 1947 && wd.cardsTotal.delta === 63, 'B32 快照 cardsTotal 1884→1947 +63');
ok(wd.factoryActive && wd.factoryActive.from === 0 && wd.factoryActive.to === 50 && wd.factoryActive.delta === 50, 'B33 快照 factoryActive 0→50 +50');

// ---------- C. cardsInBoards -198 逐板块归因（9387af27 → 当前）----------
const mapOf = (idx) => Object.fromEntries((idx.boards || []).map((b) => [b.id, b.count]));
const m0 = mapOf(b9387);
const m1 = mapOf(b3f);
const m2 = mapOf(bAb);
const mC = mapOf(boardIndex);
ok(b9387.boards.length === 43 && boardIndex.boards.length === 43, 'C1 基线与当前均 43 块');
ok(sum(Object.values(m0)) === 1868 && sum(Object.values(mC)) === 1670, 'C2 基线合计 1868、当前合计 1670', `${sum(Object.values(m0))}/${sum(Object.values(mC))}`);
ok(JSON.stringify(Object.keys(m0).sort()) === JSON.stringify(Object.keys(mC).sort()), 'C3 板块 id 集合一致');

const EXPECT = {
  'HX-B07': [13, 15], 'SW-B01': [120, 141], 'SW-B02': [36, 37], 'SW-B04': [83, 85], 'SW-B07': [33, 34],
  'WL-B01': [154, 189], 'SX-B01': [71, 63], 'SX-B02': [76, 63], 'SX-B03': [20, 0], 'SX-B04': [85, 41],
  'SX-B05': [42, 0], 'SX-B06': [50, 1], 'SX-B07': [57, 0], 'SX-B08': [33, 31], 'SX-B09': [26, 1],
};
const diffs = [];
for (const id of Object.keys(m0).sort()) {
  const f = m0[id], t = mC[id];
  const exp = EXPECT[id] || [f, f];
  if (f !== exp[0] || t !== exp[1]) diffs.push(`${id} 复算=${f}->${t} 预期=${exp[0]}->${exp[1]}`);
  if ((t - f) !== 0 && !EXPECT[id]) diffs.push(`${id} 非预期变动 ${t - f}`);
}
ok(diffs.length === 0, 'C4 逐板块 from/to 与预期表一致（15 块变动、28 块不变）', diffs.join('; '));
const perBoardDelta = sum(Object.keys(m0).map((id) => mC[id] - m0[id]));
ok(perBoardDelta === -198, 'C5 逐板块 delta 合计=-198', `实际 ${perBoardDelta}`);
ok(sum(Object.values(mC)) - sum(Object.values(m0)) === -198, 'C6 合计差 1670-1868=-198');

const grp = {};
for (const id of Object.keys(m0)) {
  const s = subjOf(id);
  grp[s] = grp[s] || { from: 0, to: 0, n: 0, changed: 0 };
  grp[s].from += m0[id]; grp[s].to += mC[id]; grp[s].n++;
  if (mC[id] !== m0[id]) grp[s].changed++;
}
ok(grp.SX.from === 460 && grp.SX.to === 200 && grp.SX.to - grp.SX.from === -260 && grp.SX.changed === 9,
  'C7 负向组 SX：460→200（-260），9 块', JSON.stringify(grp.SX));
ok(grp.WL.from === 529 && grp.WL.to === 564 && grp.WL.to - grp.WL.from === 35 && grp.WL.changed === 1,
  'C8 正向组 WL：529→564（+35），1 块（WL-B01）', JSON.stringify(grp.WL));
ok(grp.SW.from === 419 && grp.SW.to === 444 && grp.SW.to - grp.SW.from === 25 && grp.SW.changed === 4,
  'C9 正向组 SW：419→444（+25），4 块', JSON.stringify(grp.SW));
ok(grp.HX.from === 339 && grp.HX.to === 341 && grp.HX.to - grp.HX.from === 2 && grp.HX.changed === 1,
  'C10 正向组 HX：339→341（+2），1 块（HX-B07）', JSON.stringify(grp.HX));
ok(grp.YW.from === 46 && grp.YW.to === 46 && grp.YW.changed === 0 && grp.YY.from === 75 && grp.YY.to === 75 && grp.YY.changed === 0,
  'C11 YW 46→46、YY 75→75 无变动');
const posSum = Object.keys(m0).filter((id) => mC[id] > m0[id]).reduce((n, id) => n + (mC[id] - m0[id]), 0);
const negSum = Object.keys(m0).filter((id) => mC[id] < m0[id]).reduce((n, id) => n + (mC[id] - m0[id]), 0);
const posN = Object.keys(m0).filter((id) => mC[id] > m0[id]).length;
const negN = Object.keys(m0).filter((id) => mC[id] < m0[id]).length;
ok(posSum === 62 && posN === 6 && negSum === -260 && negN === 9 && posSum + negSum === -198,
  'C12 正负分组：正向 +62（6 块）+ 负向 -260（9 块）=-198', `pos=${posSum}/${posN} neg=${negSum}/${negN}`);

// 分步归因（按提交）
const step1 = sum(Object.keys(m0).map((id) => m1[id] - m0[id]));
const step2 = sum(Object.keys(m1).map((id) => m2[id] - m1[id]));
const step3 = sum(Object.keys(m2).map((id) => mC[id] - m2[id]));
ok(step1 === 51 && (m1['SW-B01'] - m0['SW-B01']) === 18 && (m1['WL-B01'] - m0['WL-B01']) === 33
  && Object.keys(m0).every((id) => id === 'SW-B01' || id === 'WL-B01' || m1[id] === m0[id]),
  'C13 步1 9387af27→3f23a8f9（M5D154）=+51：SW-B01 +18、WL-B01 +33', `step1=${step1}`);
ok(step2 === -249, 'C14 步2 3f23a8f9→ab34bb61（M5D163）= -249', `step2=${step2}`);
ok(step3 === 0 && JSON.stringify(m2) === JSON.stringify(mC), 'C15 步3 ab34bb61→当前 = 0（board-index 未再变动）', `step3=${step3}`);
ok(sum(Object.keys(m1).map((id) => m2[id] - m1[id])) === -249 && step1 + step2 + step3 === -198,
  'C16 51 + (-249) + 0 = -198');
ok(mAb.counts.cardsTotal === 1947 && mAb.counts.cardsInBoards === 1670 && mAb.counts.cardsOutOfScope === 261,
  'C17 ab34bb61 起 cardsOutOfScope=261、cardsTotal=1947');
ok(JSON.stringify(b21) === JSON.stringify(boardIndex), 'C18 21ca94ed 的 board-index=当前（-198 不在自然周窗口内）');

// 另册核对：归档 261 vs SX 板块净减 260
const oos = readJson('content/knowledge/out-of-scope/SX.json');
ok(oos.count === 261 && (oos.cards || []).length === 261 && sum(Object.values(oos.byBoard || {})) === 261,
  'C19 另册 out-of-scope/SX.json count=261、cards 261、byBoard 合计 261', `count=${oos.count}`);
ok((oos.byBoard || {})['SX-B02'] === 14 && (m0['SX-B02'] - mC['SX-B02']) === 13,
  'C20 SX-B02 归档 14 卡、板块净减 13（SX 同期新增 1 卡）',
  `archive=${(oos.byBoard || {})['SX-B02']} net=${m0['SX-B02'] - mC['SX-B02']}`);
ok(cur.cardsTotal - m9387.counts.cardsTotal === 63 && step1 + (mAb.counts.cardsTotal - m3f.counts.cardsTotal) === 63,
  'C21 新卡合计 +63 = 51（步1）+ 12（步2），与 cardsTotal 1884→1947 一致',
  `${step1}+${mAb.counts.cardsTotal - m3f.counts.cardsTotal}`);
ok(sum(Object.values(mC)) === m9387.counts.cardsInBoards + (mAb.counts.cardsTotal - m3f.counts.cardsTotal) + step1 - oos.count,
  'C22 1670 = 1868 + 63（新卡）- 261（归档）', `${1868 + 63 - oos.count}`);

// ---------- 工作区状态备注（不计 PASS/FAIL）----------
let wtDirty = false;
try {
  const out = execFileSync('git', ['status', '--porcelain', '--', '学业工作台/content'], { cwd: ROOT, encoding: 'utf8' });
  wtDirty = out.trim().length > 0;
  if (wtDirty) warns.push('工作区 content/ 存在未提交改动（非本脚本所改）：本次复算=工作区现状；如需对齐 HEAD 请另跑 git show HEAD:... 对照');
} catch (e) { warns.push('git status 不可用，未核对工作区干净度'); }
const headTopics = { gap: null };
try {
  // HEAD 版 topics 汇总（与工作区对照，仅提示）
  let gp = 0, ga = 0, op = 0, fl = 0;
  for (const sub of fs.readdirSync(topicRoot)) {
    const dir = path.join(topicRoot, sub);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
      const t = gitShow('HEAD', `content/topics/${sub}/${f}`);
      if (!t) continue;
      const j = JSON.parse(t);
      const cnt = (a) => (Array.isArray(a) ? a.filter((x) => x === 'quiz').length : 0);
      for (const key of ['dimensions', 'entities', 'exam', 'methods']) {
        for (const x of j[key] || []) {
          const n = cnt(x.gap); gp += n; ga += n;
          if (key === 'entities' && Array.isArray(x.cells)) for (const c of x.cells) ga += cnt(c.gap);
        }
      }
      for (const c of j.combos || []) ga += cnt(c.gap);
      for (const s of j.openSlots || []) { if (s.status === 'open') op++; else if (s.status === 'filled') fl++; }
    }
  }
  headTopics.gap = gp; headTopics.all = ga; headTopics.open = op; headTopics.filled = fl;
  if (gp !== gapQuiz || ga !== gapQuizAll || op !== openSlots || fl !== filledSlots) {
    warns.push(`HEAD 与工作区 topics 不一致：HEAD gap=${gp}/${ga} openSlots=${op}/${fl}；工作区 gap=${gapQuiz}/${gapQuizAll} openSlots=${openSlots}/${filledSlots}（v0.1 快照=工作区口径）`);
  }
} catch (e) { warns.push('HEAD topics 对照失败：' + String(e.message || e).slice(0, 80)); }

// ---------- 输出 ----------
for (const w of warns) console.log('WARN ' + w);
for (const f of failures) console.log('FAIL ' + f);
console.log(`${pass} PASS / ${fail} FAIL`);
process.exit(fail > 0 ? 1 : 0);
