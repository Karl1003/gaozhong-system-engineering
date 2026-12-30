// P-209 第二十七棒 · 应试作战台 v4.9（融合 P-206 考法 825 条）离线单文件原型生成器
// 用法：node build-preview-v2.mjs
// 只读：六科九面样板数据 v0.1、P-208 stage-pack.example.v0.json、P-201 todayPlan.example.json、content/knowledge/exam-structured/*
// 只写：本目录 index.html + report.json + quality-review-v48.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildEssence, summarizeEssence, buildLectureScript, summarizeLectures, levelOf, LEVEL_ORDER, LEVEL_CLASS, LEVEL_HINT, LEVEL_QUIZ } from './essence.mjs';
import { applyCuration, hasFieldFix, summarizeCuration, authorityCore } from './curation.mjs';
import { buildQualityReview, renderQualityReview } from './quality-review.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../..');
const WS = path.resolve(HERE, '../../../../../..'); // 学业工作台
const P217 = path.resolve(WS, '盘点/项目体系');
const READ = (rel) => fs.readFileSync(path.join(WS, rel), 'utf8');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(WS, rel), 'utf8'));

const six = readJson('盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json');
const stage = readJson('盘点/项目体系/回执/P-208/stage-pack.example.v0.json');
const today = readJson('盘点/项目体系/回执/P-201/todayPlan.example.json');
const meta = readJson('content/knowledge/exam-structured/meta.json');
const e04Css = READ('盘点/项目体系/回执/P-206/e04/exam-method.css');
const renderer = await import(pathToFileURL(path.join(WS, '盘点/项目体系/回执/P-206/e04/render-exam-method.js')).href);
const renderExamMethod = renderer.renderExamMethod;
const escapeHtml = renderer.escapeHtml;

const SUBJECT_CODES = [['YW', '语文'], ['SX', '数学'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物'], ['unassigned', '未分科']];
const rawRecords = [];
for (const [code] of SUBJECT_CODES) {
  const doc = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/exam-structured', code + '.json'), 'utf8'));
  rawRecords.push(...doc.records);
}
if (rawRecords.length !== meta.totalRecords) throw new Error('records mismatch ' + rawRecords.length);
const records = rawRecords.map(applyCuration);
const curationStats = summarizeCuration(rawRecords);
const boardTitles = { unassigned: '未分科板块' };
for (const f of fs.readdirSync(path.join(WS, 'content/knowledge/boards')).filter((x) => x.endsWith('.json'))) {
  const bj = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/boards', f), 'utf8'));
  if (bj.board && bj.board.id) boardTitles[bj.board.id] = bj.board.title || bj.board.name || bj.board.id;
}
const boardRowCounts = {};
for (const r of records) { const b = r.boardId || 'unassigned'; boardRowCounts[b] = (boardRowCounts[b] || 0) + 1; }
const boardNamedCount = Object.keys(boardRowCounts).filter((b) => b !== 'unassigned').length;

const countBySubject = {};
for (const r of records) countBySubject[r.subject || '未分科'] = (countBySubject[r.subject || '未分科'] || 0) + 1;
const essenceStats = summarizeEssence(records);
const lectureStats = summarizeLectures(records);

const coverageStats = { total: records.length, authored: 0, mustTotal: 0, mustAuthored: 0, remaining: 0, bySubject: {}, byLevel: {} };
for (const r of records) {
  const s = r.subject || '未分科';
  const lv = levelOf(r);
  const authored = Boolean(authorityCore(r));
  const b = (coverageStats.bySubject[s] ||= { total: 0, authored: 0, mustTotal: 0, mustAuthored: 0 });
  const lb = (coverageStats.byLevel[lv] ||= { total: 0, authored: 0 });
  b.total++;
  lb.total++;
  if (authored) { coverageStats.authored++; b.authored++; lb.authored++; }
  if (lv === '必掌握') {
    coverageStats.mustTotal++; b.mustTotal++;
    if (authored) { coverageStats.mustAuthored++; b.mustAuthored++; }
  }
}
coverageStats.remaining = coverageStats.total - coverageStats.authored;
const coveragePct = coverageStats.authored / coverageStats.total * 100;

const qualityStats = (() => {
  const cores = records.map((r) => authorityCore(r)).filter(Boolean);
  const lens = cores.map((c) => [...c].length).sort((a, b) => a - b);
  const at = (p) => lens[Math.min(lens.length - 1, Math.floor((lens.length - 1) * p))];
  const pairs = [['「', '」'], ['“', '”'], ['（', '）'], ['《', '》']];
  const unbalanced = cores.filter((c) => pairs.some(([a, b]) => [...c].filter((x) => x === a).length !== [...c].filter((x) => x === b).length)).length;
  const placeholders = cores.filter((c) => /待补|TODO|undefined|null|占位/.test(c)).length;
  const badEnd = cores.filter((c) => !/[。；;！!？?]$/.test(c)).length;
  const unique = new Set(cores).size;
  return {
    total: records.length,
    withCore: cores.length,
    unique,
    duplicates: cores.length - unique,
    empty: records.length - cores.length,
    minLen: lens[0],
    p25Len: at(0.25),
    medianLen: at(0.5),
    p75Len: at(0.75),
    maxLen: lens[lens.length - 1],
    avgLen: Number((lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(1)),
    over100: lens.filter((n) => n > 100).length,
    placeholders,
    badEnd,
    unbalanced
  };
})();

const qualityReview = buildQualityReview(records, levelOf);
const qualityReviewHtml = renderQualityReview(qualityReview, escapeHtml);
const qualityReviewFile = '回执/P-209/prototype/v2/quality-review-v48.json';

function daysBetween(a, b) {
  return Math.round((Date.UTC(...b.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n))) - Date.UTC(...a.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n)))) / 86400000);
}
const BASE_DATE = '2026-12-30';
const examDate = stage.examDate?.date || '';
const daysLeft = examDate ? daysBetween(BASE_DATE, examDate) : null;

function missingCount(r) {
  const f = r.fields || {};
  let n = 0;
  if (!(f.steps || []).length) n += 2;
  if (!(f.examples || []).length) n += 1;
  if (!(f.pitfalls || []).length) n += 1;
  if (!(f.motherQuestions || []).length) n += 1;
  if (!(f.angles || []).length) n += 1;
  return n;
}

function gapEssential(s) {
  const gaps = s.gaps || [];
  const answerGap = gaps.find((g) => /answer-solution|empty-node-card/.test(g.kind || ''));
  if ((s.coverage?.gap || 0) > 0) {
    const gapFaces = Object.entries(s.faces).filter(([, f]) => f.status === 'gap').map(([k]) => k);
    return { text: `补九面缺口：${gapFaces.join(' / ')}`, sub: answerGap ? answerGap.detail.slice(0, 56) : `归 ${answerGap?.returnTo || 'P-402'}`, level: 'gap' };
  }
  const qm = s.sectionStats?.questionMap;
  if (s.questionStatus && /隔离区/.test(s.questionStatus)) {
    return { text: '样板题待准入（隔离区）', sub: '归 P-400，本页只读展示，不冒充 active 题', level: 'warn' };
  }
  if (qm && qm.count > 0) {
    const active = qm.byStatus?.active || 0;
    return { text: `本节有题可练：${qm.count} 题（active ${active}）`, sub: '从题目九面卡进入，判卷归 P-203', level: active > 0 ? 'ok' : 'warn' };
  }
  return { text: '九面齐全 · 先用样板题走一遍九面', sub: '无本节题目挂接，待补 question-map', level: 'ok' };
}

const subjectCards = six.subjects.map((s, i) => {
  const ess = gapEssential(s);
  const fc = s.coverage.filled;
  const gc = s.coverage.gap;
  const methodCount = countBySubject[s.subjectName] || 0;
  return `<article class="p2-subject" data-subject="${s.subject}" data-section="${s.sectionId}">
<header class="p2-subject-head"><span class="p2-sname">${escapeHtml(s.subjectName)}</span><span class="p2-code">${escapeHtml(s.sectionId)}</span><span class="p2-coverage ${gc ? 'is-gap' : 'is-ok'}">九面 ${fc}/${fc + gc}</span></header>
<h3 class="p2-stitle">${escapeHtml(s.sectionTitle)}</h3>
<p class="p2-book">${escapeHtml(s.book)} · ${escapeHtml(s.chapter)}</p>
<div class="p2-priority p2-priority--${ess.level}"><span class="p2-priority-k">最该补 1 件事</span><strong>${escapeHtml(ess.text)}</strong><small>${escapeHtml(ess.sub)}</small></div>
<div class="p2-subject-meta"><span>样板题：${escapeHtml(s.questionTitle)}</span><span>考法方法：<b>${methodCount}</b> 条</span></div>
<div class="p2-subject-actions"><button type="button" class="p2-btn p2-btn--primary" data-act="nine" data-subject="${s.subject}">看九面卡</button><button type="button" class="p2-btn" data-act="methods" data-subject="${escapeHtml(s.subjectName)}">刷本节考法</button></div>
</article>`;
}).join('\n');

const ninePanels = six.subjects.map((s) => {
  const active = s.subject === 'SX';
  const faceOrder = six.faceOrder;
  const faceCards = faceOrder.map((name) => {
    const f = s.faces[name] || {};
    if (f.status === 'gap') {
      return `<article class="p2-face is-gap" data-face="${escapeHtml(name)}" data-status="gap"><header><h4>${escapeHtml(name)}</h4><span class="p2-fbadge p2-fbadge--gap">缺口</span></header><p class="p2-fatag">无据不补写</p><p class="p2-fexplain">本面缺来源，按样板数据留空；归 ${escapeHtml((s.gaps || []).find((g) => g.detail && g.detail.includes(name))?.returnTo || 'P-402')}。</p></article>`;
    }
    return `<article class="p2-face" data-face="${escapeHtml(name)}" data-status="${escapeHtml(f.status || 'filled')}"><header><h4>${escapeHtml(name)}</h4><span class="p2-fbadge">${escapeHtml(f.evidenceLevel || 'filled')}</span></header><p class="p2-ftext">${escapeHtml(f.text || '')}</p>${(f.refs || []).length ? `<p class="p2-frefs">来源 ${f.refs.length} 项 · ${escapeHtml(f.refs[0])}</p>` : ''}</article>`;
  }).join('');
  return `<section class="p2-nine-panel" data-nine-panel="${s.subject}"${active ? '' : ' hidden'}>
<div class="p2-nine-head"><div><span class="p2-kicker">${escapeHtml(s.subjectName)} · ${escapeHtml(s.sectionId)}</span><h3>${escapeHtml(s.sectionTitle)}</h3><p class="p2-sub">样板题：${escapeHtml(s.questionTitle)} · 状态：${escapeHtml(s.questionStatus)}</p></div><div class="p2-nine-count"><strong>${s.coverage.filled}/${s.coverage.filled + s.coverage.gap}</strong><span>九面有据</span></div></div>
<div class="p2-face-grid">${faceCards}</div>
<p class="p2-srcline">来源：${escapeHtml(s.questionSource)} · refs ${s.sourceRefs?.length || 0} 项 · ${escapeHtml(s.sourceStatus || '')}</p>
</section>`;
}).join('\n');

const nineTabs = six.subjects.map((s) => `<button type="button" class="p2-tab${s.subject === 'SX' ? ' is-on' : ''}" data-nine-tab="${s.subject}">${escapeHtml(s.subjectName)} <span>${s.sectionId}</span></button>`).join('');

function renderCoord(coord) {
  const rows = [
    ['loc', '在哪儿', coord.loc, ''],
    ['prior', '承上', coord.prior, ''],
    ['next', '启下', coord.next, ''],
    ['level', '层级', coord.level, ''],
    ['boundary', '边界', coord.boundary, ' p2-citem--wide']
  ].filter(([, , text]) => text);
  return `<div class="p2-coord" data-coord="1"><div class="p2-cchead"><span class="p2-clabel">知识坐标</span><span class="p2-chint">在体系里为什么考它 · 和谁划清边界</span></div><dl class="p2-cgrid">${rows.map(([key, label, text, cls]) => `<div class="p2-citem${cls}" data-ckey="${key}"><dt>${label}</dt><dd>${escapeHtml(text)}</dd></div>`).join('')}</dl></div>`;
}

function renderEssence(r) {
  const e = buildEssence(r);
  const core = e.core;
  const fixed = hasFieldFix(r);
  const pathHtml = e.path.map((s, i) => `<li><b>${i + 1}</b><span>${escapeHtml(s)}</span></li>`).join('');
  const anglesHtml = e.angles.map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  const trapsHtml = e.traps.map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  const mothersHtml = e.mothers.map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  const examplesHtml = e.examples.length
    ? `<p class="p2-esub">示例片段</p><ul>${e.examples.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>`
    : `<p class="p2-egap">原卡未给示例：先用母题题干走一遍判断主线，不补写假例。</p>`;
  const badge = e.pathSource === 'curated'
    ? `<span class="p2-ebadge p2-ebadge--curated">判断主线 · 原卡缺步骤，据考察方向与易错点整理</span>`
    : `<span class="p2-ebadge">破题主线 · 原卡解题步骤</span>`;
  const fixBadge = fixed ? `<span class="p2-ebadge p2-ebadge--fix">编校修 · 已按原卡原文合并，P-206 待回填</span>` : '';
  const note = [
    e.pathSource === 'curated'
      ? '由 P-206 原卡考察方向、易错点、母题重组；本页共 13 条原卡缺步骤，判断主线已显式标注为整理，不冒充原文。'
      : '破题主线逐字取 P-206 原卡步骤，不增造知识点；标「名师本质句」的为编者据原卡定位提炼，不冒充原文。',
    fixed ? '本页编校：该条原卡切片被顿号或括号误切，展示层按原卡原文合并，P-206/P-402 源文件未改。' : '',
    '知识坐标逐字取原卡 original.value（定位 / 前置 / 后继 / 边界 / 层级），用于讲清“为什么考它、和谁划界”；原卡本义逐字取 original.value 的边界原句，不换字、不编造。'
  ].filter(Boolean).join(' ');
  const lecture = buildLectureScript(r);
  const coordHtml = renderCoord(e.coord);
  const coordRow = [e.coord.loc, e.coord.prior, e.coord.next, e.coord.boundary, e.coord.level].filter(Boolean).join(' ');
  const lectureHtml = `<p class="p2-elecoord"><b>知识坐标</b>${escapeHtml(coordRow)}</p>` + lecture.paragraphs.map((p) => `<p><b>${escapeHtml(p.label)}</b>${escapeHtml(p.text)}</p>`).join('');
  const sourceBadge = e.sourceMeaningSource === 'boundary' ? '原卡本义 · 边界原句' : '原卡本义 · 原卡首句';
  const lv = levelOf(r);
  const lvhint = `<p class="p2-lvhint" data-level-hint="${escapeHtml(lv)}"><b>层级怎么用</b>${escapeHtml(LEVEL_HINT[lv] || '按原卡层级标注使用。')}</p>`;
  const sourceHtml = core
    ? `<p class="p2-srcquote" data-source-core="1"><span>${sourceBadge}</span>${escapeHtml(e.sourceMeaning)}</p>`
    : `<div class="p2-srcore" data-source-core="1"><span class="p2-sbadge">${sourceBadge}</span><p>${escapeHtml(e.sourceMeaning)}</p></div>`;
  return `<section class="p2-essence" data-essence="1" data-path-source="${e.pathSource}" data-authored="${core ? '1' : '0'}" data-field-fix="${fixed ? '1' : '0'}">
<header class="p2-ehead"><span class="p2-elabel">老师讲透</span>${badge}${fixBadge}<span class="p2-elen">口述稿 ${lecture.chars} 字</span></header>
${core ? `<div class="p2-acore" data-author-core="1"><span class="p2-abadge">名师本质句 · 编者提炼</span><p>${escapeHtml(core)}</p></div>${sourceHtml}` : sourceHtml}
${lvhint}
${coordHtml}
<div class="p2-egrid">
<div class="p2-eblock"><h4>题面怎么认</h4><ul>${anglesHtml}</ul></div>
<div class="p2-eblock"><h4>破题怎么走</h4><ol class="p2-osteps">${pathHtml}</ol></div>
<div class="p2-eblock"><h4>哪里会丢分</h4><ul>${trapsHtml}</ul></div>
<div class="p2-eblock"><h4>母题怎么问</h4><ul>${mothersHtml}</ul>${examplesHtml}</div>
</div>
<details class="p2-electure" data-lecture-block="1"><summary>老师口述稿 <span>点开照着讲一遍 · ${lecture.chars} 字</span></summary><div class="p2-elec-body" data-lecture-source="${lecture.pathSource}">${lectureHtml}</div></details>
<p class="p2-enote">${note}</p>
</section>`;
}

const methodRows = [];
let missingRows = 0;
for (const r of records) {
  const f = r.fields || {};
  const mc = missingCount(r);
  if (mc > 0) missingRows += 1;
  const sName = r.subject || '未分科';
  const html = renderExamMethod(r);
  const txt = [r.id, r.cardId, r.name, r.boardId, sName, r.original?.gaokao || ''].join(' ').toLowerCase();
  const cnt = (o) => (o || []).length;
  const lv = levelOf(r);
  const lvCls = LEVEL_CLASS[lv] || 'other';
  const boardId = r.boardId || 'unassigned';
  const boardName = boardTitles[boardId] || boardId;
  methodRows.push(`<details class="p2-mrow" id="m-${r.id}" data-msubject="${escapeHtml(sName)}" data-level="${escapeHtml(lv)}" data-mboard="${escapeHtml(boardId)}" data-boardname="${escapeHtml(boardName)}" data-has-missing="${mc > 0 ? '1' : '0'}" data-search="${escapeHtml(txt)}">
<summary class="p2-msum"><span class="p2-msubject">${escapeHtml(sName)}</span><span class="p2-lvbadge p2-lvbadge--${lvCls}">${escapeHtml(lv)}</span><span class="p2-mname">${escapeHtml(r.name)}</span><span class="p2-mmeta"><code>${escapeHtml(r.cardId)}</code><span>${escapeHtml(r.boardId)}</span></span><span class="p2-mcounts"><span class="p2-epill">讲透</span><span>角 ${cnt(f.angles)}</span><span>步 ${cnt(f.steps)}</span><span>易 ${cnt(f.pitfalls)}</span><span>母 ${cnt(f.motherQuestions)}</span><span>例 ${cnt(f.examples)}</span>${mc ? `<span class="p2-mmiss">缺 ${mc}</span>` : ''}</span></summary>
<div class="p2-mbody">${renderEssence(r)}${html}</div>
</details>`);
}

const methodChips = [['全部', records.length], ...SUBJECT_CODES.map(([, name]) => [name, countBySubject[name] || 0])]
  .map(([name, n]) => `<button type="button" class="p2-mchip${name === '数学' ? ' is-on' : ''}" data-mfilter="${name}">${name}<b>${n}</b></button>`).join('');
const levelChips = [['全部', '全部层级', records.length], ...LEVEL_ORDER.map((lv) => [lv, lv, coverageStats.byLevel[lv]?.total || 0])]
  .map(([val, label, n]) => `<button type="button" class="p2-lvchip${val === '全部' ? ' is-on' : ''}" data-lvfilter="${val}">${label}<b>${n}</b></button>`).join('');

const talkSeen = new Set();
const talkOptions = records.map((r) => {
  const key = (r.subject || '未分科') + '|' + r.name;
  if (talkSeen.has(key)) return '';
  talkSeen.add(key);
  return `<option value="${escapeHtml(r.name)}" label="${escapeHtml((r.subject || '未分科') + ' · ' + r.name)}"></option>`;
}).join('');

const todayItems = (today.items || []).map((it, i) => `<div class="p2-task${i === 0 ? ' is-on' : ''}" data-task-index="${i}"><div class="p2-task-title">${escapeHtml(it.title)}</div><div class="p2-task-meta"><span class="p2-tag p2-tag--unit">${escapeHtml(it.unitId)}</span><span class="p2-tag">${escapeHtml(it.reasonCode)}</span><span class="p2-tag">${escapeHtml(String(it.minutes))} 分钟</span></div></div>`).join('');

const stageScope = stage.scope?.sections || {};
const scopeChips = Object.entries(stageScope).map(([code, v]) => {
  const sName = (SUBJECT_CODES.find(([c]) => c === code) || [code, code])[1];
  const core = (v.core || []).join(' ');
  const safe = (v.safe || []).join(' ');
  return `<span class="p2-scope"><b>${escapeHtml(sName)}</b>${core || '—'}${safe ? ' · ' + safe : ''}</span>`;
}).join('');

const cssPage = `
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#070d18;color:#e8eefc;font-family:"Microsoft YaHei","PingFang SC",sans-serif;line-height:1.6}
.p2-top{border-bottom:1px solid #1b2c4a;background:linear-gradient(180deg,#0b1424,#070d18)}
.p2-wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.p2-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px;padding:22px 0 16px}
.p2-eyebrow{margin:0 0 6px;font-size:12px;letter-spacing:.14em;color:#5ad1e6;font-weight:700}
.p2-title{margin:0 0 6px;font-size:30px;line-height:1.2;letter-spacing:-.01em}
.p2-lead{margin:0;color:#93a6c8;font-size:13px}
.p2-src{font-size:11.5px;color:#6e84a8;text-align:right;line-height:1.8}
.p2-src code{color:#a9bcde;font-family:Consolas,"Cascadia Mono",monospace}
.p2-hero{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:4px 0 22px}
.p2-panel{background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:16px}
.p2-panel h2{margin:0 0 10px;font-size:13px;color:#93a6c8;font-weight:600;letter-spacing:.04em}
.p2-count-panel{background:radial-gradient(120% 90% at 10% 0%,rgba(90,209,230,.18),transparent 55%),#0f1a2d;border-color:#2a5470}
.p2-bigdays{display:flex;align-items:baseline;gap:8px;margin:2px 0 6px}
.p2-bigdays strong{font-size:52px;line-height:1;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-bigdays span{font-size:14px;color:#a9bcde}
.p2-dates{font-size:12px;color:#93a6c8;line-height:1.8}
.p2-dates b{color:#e8eefc;font-weight:600}
.p2-est{margin-top:8px;display:inline-block;padding:2px 8px;border:1px solid #7a5a2a;border-radius:999px;color:#f0c37e;font-size:11px;background:rgba(240,195,126,.08)}
.p2-task{display:none;background:#0a1526;border:1px solid #1f3558;border-radius:12px;padding:12px}
.p2-task.is-on{display:block}
.p2-task-title{font-size:15px;font-weight:700;margin-bottom:8px;line-height:1.5}
.p2-task-meta{display:flex;flex-wrap:wrap;gap:6px}
.p2-tag{font-size:11px;padding:1px 8px;border:1px solid #2a4470;border-radius:999px;color:#a9bcde}
.p2-tag--unit{border-color:#2c7a86;color:#5ad1e6}
.p2-task-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.p2-task-note{margin:9px 0 0;font-size:11.5px;color:#6e84a8}
.p2-scope-list{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.p2-scope{font-size:11.5px;background:#0a1526;border:1px solid #1f3558;border-radius:999px;padding:2px 9px;color:#a9bcde}
.p2-scope b{color:#e8eefc;margin-right:7px}
.p2-stage-meta{font-size:12px;color:#93a6c8;line-height:1.9}
.p2-stage-meta b{color:#e8eefc}
.p2-section{margin:0 0 26px}
.p2-sec-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px;margin:0 0 12px}
.p2-sec-head h2{margin:0;font-size:20px;letter-spacing:.01em}
.p2-sec-head p{margin:0;font-size:12px;color:#93a6c8}
.p2-subject-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.p2-subject{background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:9px;transition:border-color .15s ease,transform .15s ease}
.p2-subject:hover{border-color:#2a6a80;transform:translateY(-1px)}
.p2-subject-head{display:flex;align-items:center;gap:8px}
.p2-sname{font-size:16px;font-weight:800;color:#e8eefc}
.p2-code{font-family:Consolas,monospace;font-size:11.5px;color:#5ad1e6;background:rgba(90,209,230,.09);border:1px solid #24576a;border-radius:999px;padding:1px 8px}
.p2-coverage{margin-left:auto;font-size:11.5px;border-radius:999px;padding:1px 8px;border:1px solid #2b6a4f;color:#7fe0a8;background:rgba(127,353,168,.08)}
.p2-coverage.is-gap{border-color:#8a552a;color:#f0b37e;background:rgba(240,179,126,.08)}
.p2-stitle{margin:0;font-size:15px;line-height:1.4}
.p2-book{margin:0;font-size:11.5px;color:#8094b5}
.p2-priority{background:#0a1526;border:1px solid #1f3558;border-left:3px solid #3a7f8d;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
.p2-priority--gap{border-left-color:#e08a4f}
.p2-priority--warn{border-left-color:#e0c04f}
.p2-priority-k{font-size:10.5px;letter-spacing:.08em;color:#6e84a8}
.p2-priority strong{font-size:12.5px;font-weight:700;line-height:1.45}
.p2-priority small{font-size:11px;color:#8094b5;line-height:1.45}
.p2-subject-meta{display:flex;flex-direction:column;gap:2px;font-size:11.5px;color:#93a6c8}
.p2-subject-meta b{color:#5ad1e6}
.p2-subject-actions{display:flex;gap:8px;margin-top:2px}
.p2-btn{appearance:none;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-btn:hover{border-color:#4e8fa5}
.p2-btn--primary{background:#164e5e;border-color:#2c7a86;color:#e9fbff}
.p2-btn--ghost{background:transparent;color:#93a6c8}
.p2-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.p2-tab{appearance:none;border:1px solid #24395e;background:#0f1a2d;color:#93a6c8;border-radius:999px;padding:5px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-tab span{font-family:Consolas,monospace;font-size:10.5px;color:#5ad1e6;margin-left:4px}
.p2-tab.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-nine-panel{background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:16px}
.p2-nine-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
.p2-kicker{font-size:11.5px;color:#5ad1e6;letter-spacing:.04em}
.p2-nine-head h3{margin:2px 0 4px;font-size:20px}
.p2-nine-head .p2-sub{margin:0;font-size:11.5px;color:#93a6c8}
.p2-nine-count{text-align:right;flex:none}
.p2-nine-count strong{display:block;font-size:26px;line-height:1;color:#7fe0a8;font-variant-numeric:tabular-nums}
.p2-nine-count span{font-size:11px;color:#6e84a8}
.p2-face-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.p2-face{background:#0a1526;border:1px solid #1f3558;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:7px}
.p2-face header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.p2-face h4{margin:0;font-size:13px;color:#a9bcde;font-weight:600}
.p2-fbadge{font-size:10.5px;padding:1px 7px;border:1px solid #2b6a4f;color:#7fe0a8;border-radius:999px;white-space:nowrap}
.p2-fbadge--gap{border-color:#8a552a;color:#f0b37e}
.p2-ftext{margin:0;font-size:13px;line-height:1.75;color:#e8eefc}
.p2-frefs{margin:auto 0 0;font-size:10.5px;color:#637898;line-height:1.55;word-break:break-all}
.p2-face.is-gap{border-style:dashed;border-color:#5f4a2f;background:#15151a}
.p2-face.is-gap .p2-fatag{margin:0;font-size:12px;font-weight:700;color:#f0b37e}
.p2-face.is-gap .p2-fexplain{margin:0;font-size:11.5px;color:#a99a86;line-height:1.65}
.p2-srcline{margin:10px 0 0;font-size:10.5px;color:#5d7192;word-break:break-all}
.p2-methods{--bg:#0e192b;--panel:#131f36;--tx:#e8eefc;--tx2:#a9bcde;--tx3:#8599bb;--line:#29416c;--acc:#5ad1e6;--on:#06131f;background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:16px}
.p2-methods .em-card{box-shadow:none;background:#101c31;border-color:#29416c}
.p2-methods .em-block{background:#0c1627;border-color:#233a61}
.p2-methods .em-item{background:#101e35;border-color:#233a61}
.p2-mkpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-bottom:12px}
.p2-mkpi{background:#0a1526;border:1px solid #1f3558;border-radius:12px;padding:9px 10px}
.p2-mkpi strong{display:block;font-size:20px;line-height:1.15;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-mkpi span{font-size:10.5px;color:#8094b5}
.p2-mtool{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.p2-coverbar{margin:0 0 12px;padding:11px 13px 10px;border:1px solid #8a6430;border-radius:12px;background:radial-gradient(120% 140% at 0% 0%,rgba(240,195,126,.13),transparent 60%),#0d1727}
.p2-coverbar-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;margin-bottom:7px}
.p2-coverbar-head b{font-size:12.5px;color:#f0c37e;letter-spacing:.04em}
.p2-coverbar-head span{font-size:12px;color:#b9cbe8}
.p2-coverbar-head strong{color:#fff;font-size:14px}
.p2-coverbar-track{height:6px;border-radius:999px;background:#0a1526;border:1px solid #29416c;overflow:hidden;margin-bottom:8px}
.p2-coverbar-track i{display:block;height:100%;background:linear-gradient(90deg,#2c7a86,#5ad1e6 55%,#f0c37e)}
.p2-coverchips{display:flex;flex-wrap:wrap;gap:5px}
.p2-coverchip{font-size:11px;border:1px solid #2c7a86;border-radius:999px;padding:2px 9px;color:#cfeef5;background:rgba(90,209,230,.07);font-variant-numeric:tabular-nums}
.p2-coverchip.is-full{color:#9fe0b4;border-color:#2f7a52;background:rgba(88,196,130,.1)}
.p2-coverchip.is-must{color:#ffe7bd;border-color:#8a6430;background:rgba(240,195,126,.1)}
.p2-coverchip em{font-style:normal;color:#f0c37e;margin-left:5px}
.p2-coverbar-qual{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;margin-top:8px;padding-top:7px;border-top:1px dashed #29416c;font-size:11px;color:#93a6c8}
.p2-coverbar-qual b{color:#5ad1e6;font-size:11px;letter-spacing:.03em}
.p2-coverbar-qual strong{color:#e8eefc;font-variant-numeric:tabular-nums}
.p2-msearch{flex:1 1 240px;min-width:190px;height:34px;border:1px solid #29416c;border-radius:999px;background:#0a1526;color:#e8eefc;padding:0 13px;font:inherit;font-size:12px;outline:none}
.p2-msearch:focus{border-color:#5ad1e6}
.p2-mchips{display:flex;flex-wrap:wrap;gap:5px}
.p2-mchip{appearance:none;border:1px solid #29416c;background:#0a1526;color:#93a6c8;border-radius:999px;padding:4px 9px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-mchip b{margin-left:4px;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-mchip.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-mchip.is-on b{color:#fff}
.p2-lvchips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.p2-lvlabel{font-size:11px;color:#6f86aa}
.p2-lvchip{appearance:none;border:1px solid #4a3a24;background:#151320;color:#c8b590;border-radius:999px;padding:4px 9px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-lvchip b{margin-left:4px;color:#f0c37e;font-variant-numeric:tabular-nums}
.p2-lvchip.is-on{background:#3a2f14;border-color:#8a6430;color:#fff}
.p2-lvchip.is-on b{color:#ffe7bd}
.p2-lvbadge{flex:none;font-size:10.5px;border-radius:999px;padding:1px 7px;border:1px solid #4a3a24;color:#e9cf9c;background:rgba(240,195,126,.1)}
.p2-lvbadge--must{color:#ffe7bd;border-color:#8a6430;background:rgba(240,195,126,.16)}
.p2-lvbadge--master{color:#bfe6ff;border-color:#2c5c86;background:rgba(90,170,230,.12)}
.p2-lvbadge--know{color:#b8c7dc;border-color:#3d506c;background:rgba(140,160,190,.1)}
.p2-lvhint{margin:6px 0 9px;font-size:11.5px;color:#a9bcde;border-left:2px solid #8a6430;padding:4px 9px;background:rgba(240,195,126,.05)}
.p2-lvhint b{color:#f0c37e;margin-right:7px}
.p2-qual-review{margin-left:auto;color:#9edfea;font-size:11px;white-space:nowrap}
.p2-qual-review strong{color:#fff}
.p2-audit{margin:0 0 12px;border:1px solid #2a4470;border-radius:12px;background:linear-gradient(135deg,rgba(40,87,140,.18),rgba(10,24,40,.55)),#0b1628;padding:0 12px}
.p2-audit>summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;padding:10px 0;font-size:11.5px;color:#93a6c8}
.p2-audit>summary::-webkit-details-marker{display:none}
.p2-audit>summary::before{content:"▸";color:#8bb8e8}
.p2-audit[open]>summary::before{content:"▾"}
.p2-audit>summary b{font-size:12px;color:#8bb8e8;letter-spacing:.04em}
.p2-audit>summary strong{color:#e8eefc}
.p2-audit-body{padding:0 0 12px;border-top:1px dashed #29416c}
.p2-audit-scope{margin:9px 0 10px;font-size:11px;line-height:1.7;color:#93a6c8}
.p2-audit-sec{margin-top:10px}
.p2-audit-sec h4{margin:0 0 6px;font-size:12px;color:#5ad1e6}
.p2-audit-sec h4 small{margin-left:8px;font-weight:400;font-size:10.5px;color:#8094b5}
.p2-audit-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.p2-audit-item{border:1px solid #233a61;border-radius:10px;background:#081321;padding:8px 10px}
.p2-audit-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;color:#dbe6fb}
.p2-audit-row code{font-family:Consolas,monospace;font-size:10.5px;color:#6f86aa}
.p2-audit-len{color:#8094b5;font-size:10.5px}
.p2-audit-pass{color:#7fe0a8;font-size:10.5px}
.p2-audit-open{margin-left:auto;appearance:none;border:1px solid #2c6a7a;background:#102b3d;color:#9edfea;border-radius:999px;padding:1px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-audit-core{margin:6px 0 3px;font-size:12px;line-height:1.7;color:#dbe6fb}
.p2-audit-note{margin:0;font-size:11px;line-height:1.65;color:#9fe0b4}
.p2-lvprogress{color:#9edfea}
.p2-tlv{margin:8px 0 0;padding:7px 10px;border:1px solid #2a4470;border-radius:10px;background:rgba(40,87,140,.16);font-size:11.5px;line-height:1.65;color:#cfe0f7}
.p2-tlv b{color:#f0c37e;margin-right:7px}
.p2-moda-tags .p2-lvbadge{font-size:11px;padding:1px 8px}
.p2-mcheck{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:#93a6c8;cursor:pointer}
.p2-mstat{font-size:11.5px;color:#93a6c8;min-width:98px;text-align:right;font-variant-numeric:tabular-nums}
.p2-mbar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:11.5px;color:#8094b5}
.p2-mbar button{appearance:none;border:1px solid #29416c;background:#0a1526;color:#a9bcde;border-radius:999px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-mrow{background:#101c31;border:1px solid #233a61;border-radius:12px;margin-bottom:7px;overflow:hidden}
.p2-mrow[open]{border-color:#2c7a86}
.p2-msum{list-style:none;display:flex;align-items:center;gap:9px;padding:9px 12px;cursor:pointer;font-size:12.5px}
.p2-msum::-webkit-details-marker{display:none}
.p2-msum::before{content:"▸";color:#5ad1e6;font-size:11px;flex:none;transition:transform .15s ease}
.p2-mrow[open] .p2-msum::before{transform:rotate(90deg)}
.p2-msubject{flex:none;font-size:11px;font-weight:700;background:#164e5e;color:#e9fbff;border-radius:999px;padding:1px 8px}
.p2-mname{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.p2-mmeta{flex:none;display:inline-flex;gap:7px;color:#6f86aa;font-size:11px}
.p2-mmeta code{font-family:Consolas,monospace}
.p2-mcounts{flex:none;display:inline-flex;gap:4px}
.p2-mcounts span{font-size:10.5px;border:1px solid #29416c;border-radius:999px;padding:1px 6px;color:#93a6c8}
.p2-mcounts .p2-mmiss{border-color:#a05a31;color:#f0b37e}
.p2-mbody{padding:0 10px 10px;border-top:1px solid #1f3558}
.p2-mbody .em-card{margin:10px auto 0}
.p2-mempty{display:none;text-align:center;color:#8094b5;padding:28px 10px;font-size:13px}
.p2-mcounts .p2-epill{border-color:#2c7a86;color:#5ad1e6;background:rgba(90,209,230,.08)}
.p2-essence{border:1px solid #2c7a86;background:radial-gradient(110% 80% at 0% 0%,rgba(90,209,230,.13),transparent 55%),#0a1828;border-radius:12px;padding:12px;margin:10px auto 0}
.p2-ehead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}
.p2-elabel{font-size:11px;font-weight:800;letter-spacing:.12em;color:#06131f;background:#5ad1e6;border-radius:999px;padding:2px 9px}
.p2-ebadge{font-size:10.5px;color:#9edfea;border:1px solid #2c6a7a;border-radius:999px;padding:1px 8px}
.p2-ebadge--curated{color:#f0c37e;border-color:#8a6430;background:rgba(240,195,126,.08)}
.p2-eliner{margin:0 0 10px;font-size:15px;line-height:1.75;font-weight:700;color:#f2fbff;letter-spacing:.01em}
.p2-eliner span{display:inline-block;font-size:10.5px;font-weight:700;color:#5ad1e6;border:1px solid #2c6a7a;border-radius:999px;padding:1px 7px;margin-right:7px;vertical-align:2px;letter-spacing:.06em}
.p2-egrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.p2-eblock{background:#081321;border:1px solid #233a61;border-radius:10px;padding:10px}
.p2-eblock h4{margin:0 0 6px;font-size:11.5px;color:#5ad1e6;letter-spacing:.05em;font-weight:700}
.p2-eblock ul{margin:0;padding-left:16px;font-size:12px;line-height:1.7;color:#dbe6fb}
.p2-eblock li{margin-bottom:3px}
.p2-osteps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.p2-osteps li{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.65;color:#e8eefc}
.p2-osteps b{flex:none;width:18px;height:18px;border-radius:50%;background:#164e5e;border:1px solid #2c7a86;color:#9edfea;font-size:10.5px;display:inline-flex;align-items:center;justify-content:center;margin-top:2px}
.p2-esub{margin:7px 0 3px;font-size:10.5px;color:#6e84a8;letter-spacing:.04em}
.p2-egap{margin:7px 0 0;font-size:11px;line-height:1.6;color:#8a7a66;border-top:1px dashed #3a3227;padding-top:6px}
.p2-enote{margin:8px 0 0;font-size:10.5px;line-height:1.6;color:#6e84a8}
.p2-elen{margin-left:auto;font-size:10.5px;color:#6e84a8}
.p2-ebadge--fix{color:#9fe0b4;border-color:#2f7a52;background:rgba(88,196,130,.1)}
.p2-acore{position:relative;margin:0 0 10px;padding:11px 12px 10px;border:1px solid #8a6430;border-radius:10px;background:radial-gradient(120% 140% at 0% 0%,rgba(240,195,126,.18),transparent 60%),#101a23}
.p2-abadge{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.08em;color:#1d1204;background:#f0c37e;border-radius:999px;padding:1px 8px;margin-bottom:5px}
.p2-acore p{margin:0;font-size:15.5px;line-height:1.75;font-weight:800;color:#fff4df}
.p2-srcore{position:relative;margin:0 0 10px;padding:10px 12px 9px;border:1px solid #2f6d7a;border-radius:10px;background:linear-gradient(135deg,rgba(42,125,140,.25),rgba(8,24,34,.72))}
.p2-sbadge{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;color:#04222a;background:#7bdce8;border-radius:999px;padding:1px 8px;margin-bottom:5px}
.p2-srcore p{margin:0;font-size:14.5px;line-height:1.72;font-weight:700;color:#e8fbff}
.p2-srcquote{margin:-4px 0 10px;padding:7px 10px;border-left:3px solid #4f9eb5;background:rgba(18,44,60,.55);border-radius:0 8px 8px 0;font-size:11.5px;line-height:1.65;color:#a9cfe0}
.p2-srcquote span{font-weight:700;color:#7bdce8;margin-right:6px}
.p2-epill{display:inline-block;margin-left:7px;font-size:10px;font-style:normal;font-weight:600;color:#7ea0c6;border:1px solid #2a4470;border-radius:999px;padding:1px 6px;vertical-align:2px;white-space:nowrap}
.p2-coord{margin:0 0 10px;padding:10px 11px;border:1px solid #2a4470;border-radius:10px;background:linear-gradient(135deg,rgba(40,87,140,.26),rgba(10,24,40,.7))}
.p2-cchead{display:flex;align-items:center;gap:8px;margin-bottom:7px}
.p2-clabel{font-size:10.5px;font-weight:800;letter-spacing:.08em;color:#06131f;background:#8bb8e8;border-radius:999px;padding:1px 8px}
.p2-chint{font-size:10.5px;color:#8ea6c8}
.p2-cgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0}
.p2-citem{display:flex;gap:8px;align-items:flex-start;padding:5px 8px;border:1px solid #20385a;border-radius:8px;background:rgba(7,19,33,.62)}
.p2-citem--wide{grid-column:1 / -1;border-color:#825f31;background:rgba(40,29,14,.52)}
.p2-citem dt{flex:none;font-size:10.5px;font-weight:700;color:#8bb8e8;letter-spacing:.05em;line-height:1.65;white-space:nowrap}
.p2-citem--wide dt{color:#f0c37e}
.p2-citem dd{margin:0;font-size:12px;line-height:1.68;color:#dbe6fb}
.p2-elecoord{margin:0 0 4px!important;padding:6px 8px;border-left:2px solid #8bb8e8;background:rgba(40,87,140,.16);border-radius:0 6px 6px 0;font-size:11.5px!important;color:#cfe0f7!important}
.p2-electure{margin:9px 0 0;background:#081321;border:1px solid #233a61;border-radius:10px;padding:8px 10px}
.p2-electure summary{cursor:pointer;font-size:12px;font-weight:700;color:#9edfea;list-style:none}
.p2-electure summary::-webkit-details-marker{display:none}
.p2-electure summary::before{content:"▸ ";color:#5ad1e6}
.p2-electure[open] summary::before{content:"▾ "}
.p2-electure summary span{font-weight:400;color:#6e84a8;font-size:11px;margin-left:6px}
.p2-elec-body{margin-top:8px;display:flex;flex-direction:column;gap:6px}
.p2-elec-body p{margin:0;font-size:12px;line-height:1.75;color:#dbe6fb}
.p2-elec-body b{color:#5ad1e6;margin-right:6px}
.p2-talkbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;justify-content:space-between;margin:0 0 12px;padding:14px 16px;border:1px solid #2c7a86;border-radius:16px;background:radial-gradient(120% 160% at 0% 0%,rgba(90,209,230,.22),transparent 55%),radial-gradient(90% 120% at 100% 100%,rgba(240,195,126,.12),transparent 50%),#0b1a2c}
.p2-talkintro{display:flex;gap:10px;align-items:center;min-width:260px;flex:1 1 320px}
.p2-talkbadge{flex:none;width:36px;height:36px;border-radius:50%;background:#5ad1e6;color:#06131f;font-weight:900;font-size:18px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px rgba(90,209,230,.12)}
.p2-talkintro b{display:block;font-size:15px}
.p2-talkintro p{margin:2px 0 0;font-size:11.5px;color:#93a6c8;line-height:1.55}
.p2-talkcontrols{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1 1 380px}
.p2-talkq{flex:1 1 230px;min-width:200px;height:36px;border:1px solid #2c7a86;border-radius:999px;background:#071321;color:#e8eefc;padding:0 14px;font:inherit;font-size:12.5px;outline:none}
.p2-talkq:focus{border-color:#5ad1e6;box-shadow:0 0 0 3px rgba(90,209,230,.12)}
.p2-talkcontrols .p2-btn{appearance:none;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-talkcontrols .p2-btn--primary{background:#164e5e;border-color:#2c7a86;color:#e9fbff}
.p2-talkmeta{flex:1 0 100%;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;border-top:1px dashed #233a61;padding-top:8px;font-size:11px;color:#8094b5}
.p2-talkmeta button{appearance:none;border:1px solid #29416c;background:transparent;color:#6e84a8;border-radius:999px;padding:2px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-talkerr{color:#f0b37e}
body.p2-modal-open{overflow:hidden}
.p2-modal[hidden]{display:none}
.p2-modal{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:18px}
.p2-modal-backdrop{position:absolute;inset:0;background:rgba(2,7,15,.84);backdrop-filter:blur(3px)}
.p2-modal-dialog{position:relative;width:min(880px,96vw);max-height:88vh;overflow:auto;background:radial-gradient(110% 70% at 0% 0%,rgba(90,209,230,.12),transparent 55%),#0b1729;border:1px solid #2c7a86;border-radius:18px;padding:18px;box-shadow:0 24px 80px rgba(0,0,0,.55)}
.p2-modal-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:6px}
.p2-modal-head h3{margin:6px 0 0;font-size:21px;line-height:1.3}
.p2-moda-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.p2-moda-tools{display:flex;align-items:center;gap:8px;flex:none}
.p2-talkprog{font-size:11px;color:#93a6c8}
.p2-xbtn{width:32px;height:32px;border-radius:50%;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;font-size:20px;line-height:1;cursor:pointer}
.p2-xbtn:hover{border-color:#5ad1e6}
.p2-modal-tabs{display:flex;gap:6px;margin:10px 0 12px}
.p2-modal-tabs button{appearance:none;border:1px solid #29416c;background:#0a1526;color:#93a6c8;border-radius:999px;padding:5px 14px;font:inherit;font-size:12px;cursor:pointer}
.p2-modal-tabs button.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-talkpane[hidden],.p2-quizcard[hidden],.p2-markrow [hidden]{display:none}
.p2-talkscript{display:flex;flex-direction:column;gap:8px}
.p2-talkscript p{margin:0;background:#081321;border:1px solid #233a61;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.8;color:#e8eefc}
.p2-talkscript b{display:inline-block;color:#5ad1e6;font-size:11.5px;border:1px solid #2c6a7a;border-radius:999px;padding:0 8px;margin-right:8px;vertical-align:1px;white-space:nowrap}
.p2-moda-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.p2-moda-actions button,.p2-markrow button{appearance:none;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-moda-actions button:hover,.p2-markrow button:hover{border-color:#4e8fa5}
.p2-moda-actions .p2-btn--primary,.p2-markrow .p2-btn--primary{background:#164e5e;border-color:#2c7a86;color:#e9fbff}
.p2-moda-actions .p2-btn--ghost,.p2-markrow .p2-btn--ghost{background:transparent;color:#93a6c8}
.p2-talkmsg{font-size:11.5px;color:#7fe0a8}
.p2-quizcard{background:#081321;border:1px dashed #2c6a7a;border-radius:12px;padding:14px}
.p2-quizhint{margin:0 0 4px;color:#5ad1e6;font-weight:700;font-size:13px}
.p2-quizname{margin:0 0 8px;font-size:16px;font-weight:800}
.p2-quizprompts{margin:0 0 12px 18px;font-size:13px;line-height:1.9;color:#dbe6fb}
.p2-quizgoal{margin:0 0 8px;padding:5px 9px;border-left:2px solid #8a6430;background:rgba(240,195,126,.06);font-size:12px;line-height:1.65;color:#ffe7bd}
.p2-rubric{margin:0 0 12px;padding:10px 12px;border:1px solid #8a6430;border-radius:12px;background:rgba(240,195,126,.06)}
.p2-rubric-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;margin-bottom:7px;font-size:12px}
.p2-rubric-head b{color:#f0c37e}
.p2-rubric-head span{color:#cfe0f7}
.p2-rubric-head em{margin-left:auto;font-style:normal;color:#ffe7bd;font-variant-numeric:tabular-nums}
.p2-rubric-items{display:flex;flex-direction:column;gap:5px}
.p2-rubric-item{display:flex;gap:7px;align-items:flex-start;font-size:12.5px;line-height:1.6;color:#e8eefc;cursor:pointer}
.p2-rubric-item input{flex:none;margin-top:3px;accent-color:#f0c37e}
.p2-rubric-last{margin:7px 0 0;font-size:11px;color:#ffc9a3}
.p2-rubric-tip{margin:7px 0 0;font-size:10.5px;color:#93a6c8;line-height:1.6}
.p2-selfcheck{margin:0 0 18px;border:1px solid #1e3558;border-radius:14px;background:#0c1a2e;overflow:hidden}
.p2-selfcheck>summary{cursor:pointer;padding:10px 14px;font-size:12.5px;color:#cfe0f7;display:flex;flex-wrap:wrap;gap:8px;align-items:center;list-style:none}
.p2-selfcheck>summary::-webkit-details-marker{display:none}
.p2-selfcheck>summary:before{content:'▸';color:#5ad1e6}
.p2-selfcheck[open]>summary:before{content:'▾'}
.p2-selfcheck>summary b{color:#f0c37e}
.p2-gapstat{color:#ffe7bd;font-size:11.5px}
.p2-gaplist{padding:0 14px 12px;display:flex;flex-direction:column;gap:6px}
.p2-gapempty{margin:0;font-size:11.5px;color:#7d93b8;line-height:1.7}
.p2-gapitem{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid #233a61;border-radius:10px;background:#081321}
.p2-gapinfo{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:#e8eefc;min-width:0}
.p2-gapinfo b{font-size:12.5px}
.p2-gapinfo em{font-style:normal;color:#ffc9a3;font-size:11.5px}
.p2-gapopen{appearance:none;border:1px solid #2c7a86;background:#164e5e;color:#e9fbff;border-radius:999px;padding:4px 10px;font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap}
.p2-drillbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:4px 14px 10px;border-bottom:1px solid #1a3050}
.p2-drillbtn{appearance:none;border:1px solid #2c7a86;background:#0d2a36;color:#dff8ff;border-radius:999px;padding:5px 12px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-drillbtn:disabled{opacity:.4;cursor:not-allowed}
.p2-drillbtn.is-on{background:#1d6a7a;border-color:#5ad1e6;color:#fff}
.p2-drillinfo{font-size:11.5px;color:#8fb0d6}
.p2-gaptop{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:auto}
.p2-gaptoplab{font-size:10.5px;color:#6f87ad}
.p2-gaptop button{appearance:none;border:1px solid #8a5a2a;background:#2b1d0e;color:#ffe0b0;border-radius:999px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-gaptop button.is-on{background:#8a4b16;border-color:#ffc06b;color:#fff}
.p2-gapsubj{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 14px 8px;border-bottom:1px solid #17304f}
.p2-gapsubjlab{font-size:10.5px;color:#6f87ad}
.p2-gapsubj button{appearance:none;border:1px solid #2c5a86;background:#0f2438;color:#c9e2ff;border-radius:999px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-gapsubj button.is-on{background:#1d5a76;border-color:#5ad1e6;color:#fff}
.p2-gapsubj button.p2-gapclear{margin-left:auto;border-color:#8a4b2a;background:#2b150e;color:#ffd0bd}
.p2-gapsubj button.p2-gapclear.is-armed{border-color:#ff9b7a;background:#4a1e12;color:#fff}
.p2-gapconfirm{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 14px 8px;padding:5px 8px;border:1px solid #8a5a2a;border-radius:3px;background:#22150c;color:#ffd9b8;font-size:11px;line-height:1.6}
.p2-gapconfirm[hidden]{display:none}
.p2-gapconfirm button{appearance:none;border:1px solid #2c5a86;background:#0f2c45;color:#d8ecff;border-radius:2px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-gapconfirm button[data-gap-clear-yes]{border-color:#a4482e;background:#4a1c10;color:#ffe3d8}
.p2-gapmsg{margin:0 14px 8px;font-size:11px;color:#8fe0a4;line-height:1.6}
.p2-gapmsg[hidden]{display:none}
.p2-chainprog{padding:5px 14px 8px;font-size:11.5px;color:#9fc4ff;background:#0b1b30;border-bottom:1px solid #17304f}
.p2-chainprog.is-done{color:#8fe0a4}
.p2-chainprog.is-pending{color:#ffd58a}
.p2-drillbtn--resume{border-color:#8a5a2a;background:#2b1d0e;color:#ffe0b0}
.p2-today3{margin:10px 14px 4px;padding:8px;border:1px solid #6d5320;border-radius:12px;background:linear-gradient(180deg,#1d2338,#111a2c)}
.p2-todayhead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.p2-todayhead b{display:block;font-size:13px;color:#ffd98a}
.p2-todayhead span{display:block;font-size:10.5px;color:#8fa6c8;margin-top:2px}
.p2-todayactions{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.p2-todaymodes{display:inline-flex;gap:3px;padding:2px;border:1px solid #2c4468;border-radius:5px;background:#0b1729}
.p2-todaymodes button{appearance:none;border:0;background:transparent;color:#9fb8d9;border-radius:2px;padding:3px 8px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-todaymodes button.is-on{background:#244a76;color:#eaf4ff}
.p2-todaysubject{font-style:normal;font-size:10px;color:#7fb0e6;border:1px solid #2a4a70;border-radius:3px;padding:1px 4px}
.p2-todaychain{appearance:none;border:1px solid #a8621c;background:#3a220d;color:#ffe1b5;border-radius:3px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-todaylist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.p2-todayitem{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #253a5c;border-radius:3px;background:#0b1729}
.p2-todayrank{flex:0 0 20px;height:20px;line-height:20px;text-align:center;border-radius:50%;background:#8a4b16;color:#fff;font-size:11px;font-weight:700}
.p2-todayinfo{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.p2-todayinfo b{font-size:12px;color:#eaf3ff}
.p2-todayinfo em{font-size:10.5px;color:#b7c9e6;font-style:normal}
.p2-todayopen{appearance:none;border:1px solid #3b8f6a;background:#103626;color:#b9f4d2;border-radius:3px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-todaynotice{margin:0 0 8px;padding:5px 8px;border:1px solid #2f6a4c;border-radius:3px;background:#0e2a1d;color:#a6e8be;font-size:11px;line-height:1.6}
.p2-todaynew{font-style:normal;font-size:10px;font-weight:700;color:#0c2416;background:#8fe0a4;border-radius:3px;padding:1px 5px}
.p2-todaylog{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 14px 9px;font-size:11.5px;color:#a9c0e0;background:#0a1729;border-bottom:1px solid #17304f;line-height:1.6}
.p2-todaylog b{color:#8fe0a4}
.p2-todaylog em{font-style:normal;color:#ffd58a}
.p2-todaylogchip{font-size:10.5px;border:1px solid #2a4a70;border-radius:3px;padding:1px 5px;background:#0e2138;color:#d8e9ff}
.p2-todaylogtools{display:flex;flex-wrap:wrap;align-items:center;gap:7px;flex:1 0 100%}
.p2-todaylogcopy{appearance:none;border:1px solid #2c7a86;background:#0f2c3e;color:#dff8ff;border-radius:3px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-todaylogcopy:hover{border-color:#5ad1e6}
.p2-todaylogcopy--md{border-color:#3f6b9a;background:#10233d;color:#d9e9ff}
.p2-todaylogmsg{font-size:10.5px;color:#8fb0d6}
.p2-todaylogmsg.is-ok{color:#8fe0a4}
.p2-week{flex:1 0 100%;display:flex;gap:5px;align-items:flex-end;padding:5px 0 2px;border-top:1px dashed #1a3050}
.p2-weekcol{appearance:none;background:transparent;border:0;padding:2px 0 0;font:inherit;color:inherit;cursor:pointer;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:3px}
.p2-weekcol:hover{background:rgba(90,209,230,.08)}
.p2-weekcol:focus-visible{outline:2px solid #ffd58a;outline-offset:1px}
.p2-weekcol.is-on{box-shadow:inset 0 0 0 1px #5ad1e6;background:rgba(90,209,230,.10)}
.p2-weekhint{flex:1 0 100%;font-size:10px;color:#6f87ad;line-height:1.5;margin:0}
.p2-weekday{flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px;border:1px solid #2a4a70;border-radius:3px;background:#0c1e34;font-size:11px;color:#b8cdea;line-height:1.6}
.p2-weekday[hidden]{display:none}
.p2-weekday b{color:#ffd58a;font-size:11px}
.p2-weekday span{color:#8fe0a4;font-size:10.5px}
.p2-weekday em{font-style:normal;color:#a9c0e0;font-size:10.5px}
.p2-weekcol b{font-size:10px;color:#8fe0a4;line-height:1}
.p2-weekcol i{display:block;width:100%;max-width:28px;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#5ad1e6,#2a6f8a)}
.p2-weekcol.is-today i{background:linear-gradient(180deg,#ffd58a,#c47a2c)}
.p2-weekcol.is-zero i{background:#1a3050}
.p2-weekcol.is-zero b{color:#5b7195}
.p2-weekcol span{font-size:9.5px;color:#7f96b8;white-space:nowrap}
.p2-weekhist{flex:1 0 100%;font-size:11px;color:#9db6d9}
.p2-weekhist summary{cursor:pointer;color:#9fc4ff}
.p2-weekhist ul{list-style:none;margin:5px 0 0;padding:0;display:flex;flex-direction:column;gap:3px}
.p2-weekhist li{display:flex;flex-wrap:wrap;align-items:baseline;gap:5px;padding:3px 6px;border:1px solid #1d3658;border-radius:3px;background:#0a1a2c}
.p2-weekhist li.is-today{border-color:#8a6430;background:#1a1c2a}
.p2-weekhist li b{color:#d9ecff;font-size:10.5px}
.p2-weekhist li span{color:#8fe0a4;font-size:10.5px}
.p2-weekhist li em{font-style:normal;color:#9fb8d9;font-size:10.5px}
.p2-todaylogtext{margin:0 14px 8px}
.p2-todaylogtext[hidden]{display:none}
.p2-backupbar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:9px 14px 8px;border-top:1px solid #17304f;background:#081422}
.p2-backupbar button,.p2-backupfile{appearance:none;border:1px solid #2c5a86;background:#0f2c45;color:#d8ecff;border-radius:3px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-backupbar button:hover,.p2-backupfile:hover{border-color:#5ad1e6}
.p2-backupmsg{font-size:11px;color:#8fb0d6;line-height:1.6;flex:1;min-width:180px}
.p2-backupmsg.is-ok{color:#8fe0a4}
.p2-backupmsg.is-err{color:#ffb3a7}
.p2-backuptext{display:block;width:calc(100% - 28px);margin:0 14px 12px;min-height:52px;max-height:140px;border:1px solid #22406a;border-radius:3px;background:#06101d;color:#bcd2ef;font:11px/1.5 Consolas,monospace;padding:7px 8px;box-sizing:border-box}
.p2-markrow button:disabled{opacity:.45;cursor:not-allowed}
.p2-quizcard .p2-btn--primary{appearance:none;border:1px solid #2c7a86;background:#164e5e;color:#e9fbff;border-radius:999px;padding:6px 14px;font:inherit;font-size:12.5px;cursor:pointer}
.p2-markrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;font-size:12px;color:#93a6c8}
.p2-foot{border-top:1px solid #1b2c4a;margin-top:20px;padding:16px 0 34px;color:#6e84a8;font-size:11.5px;line-height:1.85}
.p2-foot code{color:#a9bcde;font-family:Consolas,monospace}
.p2-zonebar{position:sticky;top:8px;z-index:40;margin:0 0 14px;padding:8px;border:1px solid #1e3558;border-radius:16px;background:rgba(8,16,30,.94);box-shadow:0 10px 30px rgba(0,0,0,.28)}
.p2-zone-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.p2-ztab{appearance:none;border:1px solid #183150;border-radius:12px;background:#0b182b;color:#cfe0f7;padding:9px 11px 8px;text-align:left;font:inherit;cursor:pointer;min-width:0;transition:border-color .15s,background .15s}
.p2-ztab:hover{border-color:#3f6b9a;background:#10233d}
.p2-ztab b{display:flex;align-items:center;gap:5px;font-size:13.5px;color:#eaf5ff;font-weight:700;line-height:1.25}
.p2-ztab span{display:block;font-size:10.5px;color:#85a0c4;line-height:1.45;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p2-ztab .p2-zcount{font-style:normal;font-weight:600;font-size:10px;color:#ffd58a;border:1px solid #4b3d25;background:#231c10;border-radius:999px;padding:0 6px;line-height:1.65;margin-left:auto}
.p2-ztab.is-on{border-color:#4d86b8;background:linear-gradient(180deg,#173453,#0e2039);box-shadow:inset 0 0 0 1px rgba(90,209,230,.15)}
.p2-ztab.is-on b{color:#fff}
.p2-ztab.is-on span{color:#b5d3ef}
.p2-ztab:focus-visible{outline:2px solid #ffd58a;outline-offset:2px}
.p2-zonehint{font-size:10.5px;color:#7e98bc;padding:6px 4px 0;line-height:1.4}
.p2-zone[hidden]{display:none}
.p2-zone{scroll-margin-top:120px}
.p2-ov{padding:2px 0 4px}
.p2-ov-start{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}
.p2-ov-startlabel{font-size:11.5px;color:#8aa4c4;margin-right:2px}
.p2-ovbtn{appearance:none;border:1px solid #2a4d78;border-radius:999px;background:#0e2238;color:#d6e8fb;padding:5px 13px;font:inherit;font-size:12px;cursor:pointer}
.p2-ovbtn:hover{border-color:#5ad1e6;color:#fff}
.p2-ovbtn--primary{border-color:#8a6b3a;background:#2a2010;color:#ffe1ae}
.p2-ovbtn em{font-style:normal;color:#ffd58a;margin-left:3px}
.p2-ov-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 12px}
.p2-ovkpi{position:relative;border:1px solid #1e3558;border-radius:14px;background:linear-gradient(180deg,#0d1d33,#0b1729);padding:11px 14px 10px;min-width:0;overflow:hidden}
.p2-ovkpi:after{content:'';position:absolute;right:-18px;top:-18px;width:64px;height:64px;border-radius:50%;background:rgba(90,209,230,.06)}
.p2-ovkpi b{display:block;font-size:11.5px;color:#8aa4c4;font-weight:600;letter-spacing:.03em}
.p2-ovkpi strong{display:block;font-size:30px;line-height:1.15;color:#f0c37e;margin:2px 0 0;font-variant-numeric:tabular-nums}
.p2-ovkpi span{display:block;font-size:10.5px;color:#87a2c5;line-height:1.45}
.p2-ovkpi span em{font-style:normal;color:#f0c37e}
.p2-ovkpi--ok strong{color:#7de3b6}
.p2-ovkpi--stuck strong{color:#ffb36b}
.p2-ovkpi--due strong{color:#7fd7ee}
.p2-ov-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.p2-ovcard{border:1px solid #1e3558;border-radius:14px;background:#0c1a2e;padding:11px 14px 12px;min-width:0}
.p2-ovcard-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}
.p2-ovcard-head h3{margin:0;font-size:13.5px;color:#f0c37e;letter-spacing:.01em}
.p2-ovskey{font-size:10px;color:#7d97bb;border:1px solid #223f64;border-radius:999px;padding:1px 7px;white-space:nowrap}
.p2-ovsub{display:grid;grid-template-columns:44px minmax(0,1fr) 128px;gap:8px;align-items:center;width:100%;background:transparent;border:0;border-top:1px dashed #1a3152;padding:7px 2px;color:#cfe0f7;font:inherit;font-size:12px;text-align:left;cursor:pointer}
.p2-ovsub:first-child{border-top:0}
.p2-ovsub:hover{background:#10233b}
.p2-ovsub b{color:#e8f3ff;font-weight:600}
.p2-ovbar{display:flex;height:7px;border-radius:999px;background:#132842;overflow:hidden;margin:0 0 3px}
.p2-ovbar i{display:block;height:100%}
.p2-ovbar .ok{background:#38b98a}
.p2-ovbar .st{background:#e8964a}
.p2-ovsub em{display:block;font-style:normal;font-size:10px;color:#829dbf;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p2-ovboard{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;width:100%;background:transparent;border:0;border-top:1px dashed #1a3152;padding:7px 2px;color:#cfe0f7;font:inherit;text-align:left;cursor:pointer}
.p2-ovboard:first-child{border-top:0}
.p2-ovboard:hover{background:#10233b}
.p2-ovboard b{font-size:12.5px;color:#e8f3ff;font-weight:600}
.p2-ovboard span{font-size:10.5px;color:#829dbf}
.p2-ovboard strong{grid-row:1 / span 2;grid-column:2;font-size:12px;color:#ffb36b;white-space:nowrap;font-variant-numeric:tabular-nums}
.p2-ovempty{font-size:11.5px;color:#7e98bc;line-height:1.7;margin:2px 0 0}
.p2-ov-boardsbtns{display:flex;flex-wrap:wrap;gap:4px}
.p2-ovsubjbar{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}
#p2-ov-boardsubj .p2-obtn{font-size:9.5px;padding:1px 7px}
.p2-ovrevfuture{font-size:10.5px;color:#8fb0d6;line-height:1.7;margin:6px 0 0;padding-top:5px;border-top:1px dashed #1a3152}
.p2-ovrevfuture .p2-ovfut{display:inline-block;margin:2px 4px 0 0;padding:1px 6px;border:1px solid #254268;border-radius:999px;background:#0b1a2f;color:#bcd4f0;font-size:10px}
.p2-ovrevfuture .p2-ovfut.is-hard{border-color:#8a6b3a;background:#2a2010;color:#ffe1ae}
.p2-ovrevfuture em{font-style:normal;color:#7fd7ee}
.p2-obtn{appearance:none;border:1px solid #223f64;background:#0b1a2f;color:#8fb0d6;border-radius:999px;padding:1px 8px;font:inherit;font-size:10px;cursor:pointer;white-space:nowrap}
.p2-obtn:hover{border-color:#3f6e9c;color:#d6e8fb}
.p2-obtn.is-on{background:#123e4f;border-color:#2c7a86;color:#e9fbff}
#p2-ov-boards.is-all{max-height:360px;overflow:auto;padding-right:4px}
.p2-ovboard.is-zero strong{color:#6e89ab}
.p2-hardtag{font-style:normal;color:#ffb36b;font-weight:600}
.p2-reviewbanner{margin:6px 0 8px;padding:7px 10px;border:1px solid #2c6f86;border-radius:10px;background:#0d2c3a;color:#c9f3ff;font-size:11.5px;line-height:1.55}
.p2-reviewbanner b{color:#7fd7ee}
.p2-reviewbanner span{color:#9cc5d8}
.p2-reviewbanner.is-ok{border-color:#2b7a5c;background:#0c2a22;color:#c4f3df}
.p2-reviewbanner.is-ok b{color:#7de3b6}
.p2-markrow .p2-markhard{border-color:#8a6b3a;background:#2a2010;color:#ffe1ae}
.p2-ovnote{font-size:10.5px;color:#7e98bc;line-height:1.6;margin:0 0 8px}
.p2-ovrev{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px dashed #1a3152}
.p2-ovrev:first-child{border-top:0}
.p2-ovrev div{min-width:0}
.p2-ovrev b{display:block;font-size:12.5px;color:#e8f3ff;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p2-ovrev span{display:block;font-size:10px;color:#829dbf;margin-top:1px}
.p2-ovrev span em{font-style:normal;color:#7fd7ee}
.p2-ovrev button{appearance:none;flex:none;border:1px solid #2c6f86;background:#123e4f;color:#dff8ff;border-radius:999px;padding:3px 12px;font:inherit;font-size:11px;cursor:pointer}
.p2-ovrev button:hover{border-color:#5ad1e6;background:#165066}
.p2-ovrevmore{font-size:10px;color:#829dbf;margin:5px 0 0}
.p2-ovborrow{margin:0;padding:0;list-style:none}
.p2-ovborrow li{font-size:11.5px;color:#b7cdea;line-height:1.55;padding:5px 0;border-top:1px dashed #1a3152}
.p2-ovborrow li:first-child{border-top:0;padding-top:0}
.p2-ovborrow b{color:#e8f3ff;font-weight:600}
.p2-ovflow{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0 0;padding:9px 12px;border:1px solid #1b3557;border-radius:12px;background:#0a1526}
.p2-ovstep{font-size:11px;color:#d6e8fb;border:1px solid #294c77;background:#10233d;border-radius:8px;padding:2px 8px;white-space:nowrap}
.p2-ovflow i{font-style:normal;color:#5c7da6;font-size:11px}
.p2-ovflowtail{font-size:10px;color:#728cb0;margin-left:auto}
.p2-bchip{appearance:none;border:1px solid #8a6b3a;background:#2a2010;color:#ffe1ae;border-radius:999px;padding:2px 9px;font:inherit;font-size:11px;cursor:pointer;margin-left:2px}
.p2-bchip[hidden]{display:none}
.p2-talklink{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin:8px 0 2px;padding:7px 10px;border:1px solid #1d3a60;border-radius:10px;background:#0b1a2f;font-size:11px;color:#9db8d9;line-height:1.5}
.p2-talklink code{color:#d4e5fa;font-family:Consolas,monospace;font-size:10.5px}
.p2-talklink b{color:#f0c37e}
.p2-linkbtn{appearance:none;border:1px solid #2c5a86;background:#0f2c45;color:#d8ecff;border-radius:999px;padding:3px 10px;font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}
.p2-linkbtn:hover{border-color:#5ad1e6;color:#fff}
.p2-headmore{margin:8px 0 0;border:1px solid #1c3354;border-radius:10px;background:#0a1526;padding:6px 10px}
.p2-headmore summary{cursor:pointer;font-size:11.5px;color:#8fb0d6}
.p2-headmore .p2-lead{margin:8px 0 2px}
.p2-footmore{margin:6px 0}
.p2-footmore summary{cursor:pointer;font-size:11.5px;color:#8fb0d6}
@media (max-width:980px){.p2-hero{grid-template-columns:1fr}.p2-subject-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-face-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-mkpis{grid-template-columns:repeat(3,minmax(0,1fr))}.p2-mmeta,.p2-mcounts{display:none}.p2-ov-grid{grid-template-columns:1fr}.p2-zone-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:640px){.p2-subject-grid,.p2-face-grid,.p2-egrid,.p2-cgrid{grid-template-columns:1fr}.p2-src{text-align:left}.p2-modal{padding:8px}.p2-modal-dialog{padding:12px;max-height:94vh}.p2-talkbar{padding:12px}.p2-ov-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-zone-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-ovflowtail{margin-left:0;flex-basis:100%}}
`;

const js = `
(function(){
  'use strict';
  var taskIdx=0, taskDismissed=false;
  var tasks=[].slice.call(document.querySelectorAll('.p2-task'));
  var taskBtns=document.getElementById('p2-task-btns');
  function showTask(){
    tasks.forEach(function(t,i){t.classList.toggle('is-on',!taskDismissed&&i===taskIdx);});
    document.getElementById('p2-task-note').textContent=taskDismissed?'已选「先不做」：今日计划保留，随时可恢复。':'源：回执/P-201/todayPlan.example.json（示例数据，非今日实时）；1/2 可循环。';
    document.getElementById('p2-task-restore').hidden=!taskDismissed;
  }
  document.getElementById('p2-task-next').addEventListener('click',function(){taskDismissed=false;taskIdx=(taskIdx+1)%Math.max(1,tasks.length);showTask();});
  document.getElementById('p2-task-skip').addEventListener('click',function(){taskDismissed=true;showTask();});
  document.getElementById('p2-task-restore').addEventListener('click',function(){taskDismissed=false;showTask();});
  document.getElementById('p2-task-start').addEventListener('click',function(){
    var subject=document.getElementById('p2-nine-tabs').querySelector('.p2-tab.is-on');
    if(subject){subject.scrollIntoView({behavior:'smooth',block:'start'});}
    var n=document.querySelector('[data-nine-panel]:not([hidden])'); if(n) n.scrollIntoView({behavior:'smooth',block:'start'});
  });
  function openNine(subject){
    document.querySelectorAll('[data-nine-panel]').forEach(function(p){p.hidden=p.getAttribute('data-nine-panel')!==subject;});
    document.querySelectorAll('[data-nine-tab]').forEach(function(b){b.classList.toggle('is-on',b.getAttribute('data-nine-tab')===subject);});
  }
  document.getElementById('p2-nine-tabs').addEventListener('click',function(ev){
    var b=ev.target.closest('[data-nine-tab]'); if(!b) return; openNine(b.getAttribute('data-nine-tab'));
  });
  document.querySelectorAll('.p2-subject').forEach(function(card){
    card.addEventListener('click',function(ev){
      var b=ev.target.closest('[data-act]'); if(!b) return;
      if(b.getAttribute('data-act')==='nine'){openNine(b.getAttribute('data-subject'));document.getElementById('p2-sec-nine').scrollIntoView({behavior:'smooth',block:'start'});}
      if(b.getAttribute('data-act')==='methods'){setFilter(b.getAttribute('data-subject'));setZone('all');document.getElementById('p2-sec-methods').scrollIntoView({behavior:'smooth',block:'start'});}
    });
  });
  var rows=[].slice.call(document.querySelectorAll('.p2-mrow'));
  var LV_CLS={'必掌握':'must','掌握':'master','了解':'know'};
  var LEVEL_QUIZ=${JSON.stringify(LEVEL_QUIZ)};
  var chips=[].slice.call(document.querySelectorAll('.p2-mchip'));
  var lvChips=[].slice.call(document.querySelectorAll('.p2-lvchip'));
  var search=document.getElementById('p2-msearch');
  var onlyMiss=document.getElementById('p2-mmissonly');
  var stat=document.getElementById('p2-mstat');
  var empty=document.getElementById('p2-mempty');
  var cur='数学';
  var curLv='全部';
  var talkPool=[];
  var missingRows=rows.filter(function(r){return r.getAttribute('data-has-missing')==='1';}).length;
  var drillOn=false, drillChain=false, gapFilter=null, chainQueue=[], chainTotal=0, chainMode='', chainSummary='', filledIds={}, todayNotice='', todayMode='top3', gapSubject=null;
  var clearConfirm='', weekPick='';
  var zone='overview', curBoard='';
  var boardTop=5, boardSubj='';
  var VIEW_KEY='p209-lecture-view-v1';
  var ZONES=['overview','today','learn','all','audit'];
  var ZONE_LABELS={overview:'总览',today:'今日作战',learn:'开讲·自测',all:'全库 825',audit:'审校·档案'};
  var boardTitles={};
  rows.forEach(function(r){var b=r.getAttribute('data-mboard'); if(b&&!boardTitles[b]) boardTitles[b]=r.getAttribute('data-boardname')||b;});
  var emptyDefault='没有匹配的记录，换个关键词或取消筛选。';
  function stuckCount(subj){var n=0; rows.forEach(function(r){if(marks[r.id]==='stuck' && (!subj||r.getAttribute('data-msubject')===subj)) n++;}); return n;}
  function syncBoardChip(){
    var b=document.getElementById('p2-btfilter-clear'); if(!b) return;
    if(curBoard){b.hidden=false; b.textContent='板块：'+(boardTitles[curBoard]||curBoard)+' ×'; b.setAttribute('aria-label','清除板块筛选');}
    else {b.hidden=true; b.textContent='';}
  }
  function viewPayload(v){
    if(!v||typeof v!=='object'||Array.isArray(v)) return null;
    var subj=(typeof v.cur==='string'&&chips.some(function(c){return c.getAttribute('data-mfilter')===v.cur;}))?v.cur:'数学';
    var lv=(typeof v.curLv==='string'&&lvChips.some(function(c){return c.getAttribute('data-lvfilter')===v.curLv;}))?v.curLv:'全部';
    var board=(typeof v.curBoard==='string'&&v.curBoard&&boardTitles[v.curBoard])?v.curBoard:'';
    var bs=(typeof v.boardSubj==='string'&&['语文','数学','英语','物理','化学','生物','未分科'].indexOf(v.boardSubj)!==-1)?v.boardSubj:'';
    return {cur:subj,curLv:lv,curBoard:board,search:(typeof v.search==='string'?v.search.slice(0,120):''),onlyMiss:!!v.onlyMiss,boardSubj:bs};
  }
  function saveViewState(){
    try{localStorage.setItem(VIEW_KEY,JSON.stringify({cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||'',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}));}catch(e){}
  }
  function restoreViewState(){
    var v=null;
    try{var raw=localStorage.getItem(VIEW_KEY); if(raw) v=JSON.parse(raw);}catch(e){}
    var w=viewPayload(v);
    if(!w) return false;
    cur=w.cur; curLv=w.curLv; curBoard=w.curBoard; boardSubj=w.boardSubj;
    if(curBoard){var hit=null; rows.forEach(function(r){if(!hit&&r.getAttribute('data-mboard')===curBoard) hit=r;}); if(hit) cur=hit.getAttribute('data-msubject')||'未分科';}
    search.value=w.search;
    onlyMiss.checked=w.onlyMiss;
    chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===cur);});
    lvChips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-lvfilter')===curLv);});
    syncBoardChip(); applyMethods(); return true;
  }
  function applyMethods(){
    var q=(search.value||'').trim().toLowerCase();
    var om=onlyMiss.checked; var shown=0;
    rows.forEach(function(r){
      var okS=cur==='全部'||r.getAttribute('data-msubject')===cur;
      var okQ=!q||r.getAttribute('data-search').indexOf(q)!==-1;
      var okM=!om||r.getAttribute('data-has-missing')==='1';
      var okL=curLv==='全部'||r.getAttribute('data-level')===curLv;
      var okB=!curBoard||r.getAttribute('data-mboard')===curBoard;
      var okD=!drillOn||marks[r.id]==='stuck'; if(okD&&drillOn&&gapSubject&&r.getAttribute('data-msubject')!==gapSubject) okD=false;
      var ok=okS&&okQ&&okM&&okL&&okB&&okD; r.hidden=!ok; if(ok) shown++;
    });
    stat.textContent='显示 '+shown+' / '+rows.length+(curBoard?' · 板块 '+(boardTitles[curBoard]||curBoard):'')+(drillOn?' · 卡点训练':'');
    var dn=drillOn?(gapSubject?stuckCount(gapSubject):stuckCount()):0;
    empty.textContent=drillOn?(dn?'卡点训练中：只显示'+(gapSubject?'（'+gapSubject+'）':'')+'还卡住的 '+dn+' 条。':'卡点已清空！点「退出卡点训练」回到全部。'):emptyDefault;
    empty.style.display=shown?'none':'block';
    talkPool=rows.filter(function(r){return !r.hidden;});
  }
  window.setFilter=function(name){
    if(!chips.some(function(c){return c.getAttribute('data-mfilter')===name;})) name='全部';
    cur=name; curLv='全部'; curBoard=''; syncBoardChip();
    lvChips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-lvfilter')==='全部');}); chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===name);}); applyMethods(); saveViewState();
  };
  window.setBoardFilter=function(code){
    var hit=null; rows.forEach(function(r){if(!hit&&r.getAttribute('data-mboard')===code) hit=r;});
    if(!hit) return;
    cur=hit.getAttribute('data-msubject')||'未分科'; curBoard=code; curLv='全部';
    lvChips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-lvfilter')==='全部');});
    chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===cur);});
    syncBoardChip(); applyMethods(); setZone('all'); saveViewState();
  };
  function clearBoardFilter(){curBoard=''; syncBoardChip(); applyMethods(); saveViewState();}
  chips.forEach(function(c){c.addEventListener('click',function(){cur=c.getAttribute('data-mfilter'); curBoard=''; syncBoardChip(); chips.forEach(function(x){x.classList.toggle('is-on',x===c);});applyMethods(); saveViewState();});});
  lvChips.forEach(function(c){c.addEventListener('click',function(){curLv=c.getAttribute('data-lvfilter');lvChips.forEach(function(x){x.classList.toggle('is-on',x===c);});applyMethods(); saveViewState();});});
  var btClear=document.getElementById('p2-btfilter-clear'); if(btClear) btClear.addEventListener('click',clearBoardFilter);
  document.querySelectorAll('[data-audit-open]').forEach(function(b){b.addEventListener('click',function(){
    var row=document.getElementById('m-'+b.getAttribute('data-audit-open')); if(!row) return;
    if(drillOn){drillOn=false; stopChain(); syncDrillUI();}
    search.value=''; onlyMiss.checked=false; window.setFilter('全部'); row.open=true; setZone('all');
    try{row.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}
  })});
  search.addEventListener('input',function(){applyMethods(); saveViewState();}); onlyMiss.addEventListener('change',function(){applyMethods(); saveViewState();});
  document.getElementById('p2-openall').addEventListener('click',function(){rows.forEach(function(r){if(!r.hidden) r.open=true;});});
  document.getElementById('p2-closeall').addEventListener('click',function(){rows.forEach(function(r){r.open=false;});});
  document.getElementById('p2-random').addEventListener('click',function(){
    var vis=rows.filter(function(r){return !r.hidden;}); if(!vis.length) return;
    var pick=vis[Math.floor(Math.random()*vis.length)]; pick.open=true; pick.scrollIntoView({behavior:'smooth',block:'center'});
  });
  document.getElementById('p2-mmiss-label').textContent='仅看有缺口（'+missingRows+' 条）';
  showTask(); applyMethods();
  var STORE_KEY='p209-lecture-progress-v1';
  var GAP_KEY='p209-lecture-gaps-v1';
  var CHAIN_KEY='p209-lecture-chain-v1';
  var TODAY_KEY='p209-lecture-today-mode-v1';
  var LOG_KEY='p209-lecture-cleared-v1';
  var marks={}, gaps={}, savedSessions={}, clearedLog={version:1,days:{}};
  try{var rawMarks=localStorage.getItem(STORE_KEY); if(rawMarks){var parsed=JSON.parse(rawMarks); if(parsed&&typeof parsed==='object') marks=parsed;}}catch(e){}
  try{var rawGaps=localStorage.getItem(GAP_KEY); if(rawGaps){var parsedGaps=JSON.parse(rawGaps); if(parsedGaps&&typeof parsedGaps==='object') gaps=parsedGaps;}}catch(e){}
  try{var rawToday=localStorage.getItem(TODAY_KEY); if(rawToday==='top3'||rawToday==='bySubject') todayMode=rawToday;}catch(e){}
  try{var rawLog=localStorage.getItem(LOG_KEY); if(rawLog){var parsedLog=JSON.parse(rawLog); if(parsedLog&&parsedLog.version===1&&parsedLog.days&&typeof parsedLog.days==='object') clearedLog=parsedLog;}}catch(e){}
  function chainKindOf(mode){return mode==='bySubject'?'bySubject':(mode==='today'?'today':'recent');}
  function sessionLabel(kind){return kind==='bySubject'?'按科清单':(kind==='today'?'今日清单':'卡点连讲');}
  function nameOf(r){var nm=r?r.querySelector('.p2-mname'):null; return nm?nm.textContent:((r&&r.id)||'');}
  function pendingOf(sess){if(!sess||!sess.ids) return []; return sess.ids.map(function(id){return document.getElementById(id);}).filter(function(r){return r&&marks[r.id]==='stuck';});}
  function parseStoredSessions(raw){
    var out={};
    try{
      if(!raw) return out;
      var p=JSON.parse(raw);
      if(p&&p.sessions&&typeof p.sessions==='object'){
        Object.keys(p.sessions).forEach(function(k){
          var s=p.sessions[k]; if(!s||!Array.isArray(s.ids)||!s.ids.length) return;
          var still=s.ids.filter(function(id){return document.getElementById(id)&&marks[id]==='stuck';});
          if(still.length) out[k]={ids:s.ids.slice(),total:s.total||s.ids.length,mode:s.mode||k};
        });
      } else if(p&&Array.isArray(p.ids)&&p.ids.length){
        var stillOld=p.ids.filter(function(id){return document.getElementById(id)&&marks[id]==='stuck';});
        if(stillOld.length){var kOld=chainKindOf(p.mode||'today'); out[kOld]={ids:p.ids.slice(),total:p.total||p.ids.length,mode:p.mode||'today'};}
      }
    }catch(e){}
    return out;
  }
  try{var rawChain=localStorage.getItem(CHAIN_KEY); if(rawChain){savedSessions=parseStoredSessions(rawChain); if(!Object.keys(savedSessions).length) localStorage.removeItem(CHAIN_KEY);}}catch(e){}
  try{restoreViewState();}catch(e){}
  function saveMarks(){try{localStorage.setItem(STORE_KEY,JSON.stringify(marks));}catch(e){}}
  function saveGaps(){try{localStorage.setItem(GAP_KEY,JSON.stringify(gaps));}catch(e){}}
  function saveTodayMode(){try{localStorage.setItem(TODAY_KEY,todayMode);}catch(e){}}
  function saveLog(){try{localStorage.setItem(LOG_KEY,JSON.stringify(clearedLog));}catch(e){}}
  function dateKey(d){var m=d.getMonth()+1, y=d.getDate(); return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(y<10?'0':'')+y;}
  function todayKey(){return dateKey(new Date());}
  function logEntries(k){var a=clearedLog.days[k]; return Array.isArray(a)?a:[];}
  function todayCleared(){return logEntries(todayKey());}
  function pruneLog(){
    var keys=Object.keys(clearedLog.days).sort();
    if(keys.length>30) keys.slice(0,keys.length-30).forEach(function(k){delete clearedLog.days[k];});
  }
  function recordCleared(r,grade){
    if(!r) return;
    var k=todayKey(); var arr=logEntries(k).filter(function(x){return x.id!==r.id;});
    arr.push({id:r.id,name:nameOf(r),subject:r.getAttribute('data-msubject')||'未分科',level:r.getAttribute('data-level')||'',at:Date.now(),grade:grade==='hard'?'hard':'good'});
    clearedLog.days[k]=arr; pruneLog(); saveLog();
  }
  function unrecordCleared(id){
    var k=todayKey(); var arr=logEntries(k);
    if(!arr.some(function(x){return x.id===id;})) return;
    var left=arr.filter(function(x){return x.id!==id;});
    if(left.length) clearedLog.days[k]=left; else delete clearedLog.days[k];
    saveLog();
  }
  function last7Cleared(){
    var now=new Date(), total=0;
    for(var i=0;i<7;i++){total+=logEntries(dateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i))).length;}
    return total;
  }
  function weekDays(){
    var arr=[], now=new Date();
    for(var i=6;i>=0;i--){
      var d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);
      var k=dateKey(d), es=logEntries(k);
      arr.push({key:k,count:es.length,entries:es,label:(d.getMonth()+1)+'/'+d.getDate(),wd:'周'+'日一二三四五六'.charAt(d.getDay()),today:i===0});
    }
    return arr;
  }
  function clearedLabel(x){
    var h=clearedHistory()[x.id];
    var cnt=h?(' · 已清 '+h.days.length+' 次 / 达标 '+h.goodDays.length+' 次'):'';
    return (x.subject?x.subject+' · ':'')+x.name+(x.grade==='hard'?'（磕绊）':'')+cnt;
  }
  function buildTodaySummary(){
    var list=todayCleared(), week=last7Cleared(), stuck=sortStuck('today');
    var lines=['P-209 今日战报 · '+todayKey()];
    lines.push(list.length?('今日已清 '+list.length+' 条：'+list.map(clearedLabel).join('；')):'今日已清 0 条');
    lines.push('近 7 天共清 '+week+' 条 · 当前还卡住 '+stuck.length+' 条');
    if(stuck.length) lines.push('下一步先清：'+topForMode(todayMode).map(function(r,i){return (i+1)+'. '+(r.getAttribute('data-msubject')||'')+' · '+nameOf(r);}).join('；'));
    else if(list.length) lines.push('卡点已清空，今天可以收工。');
    return lines.join('\\n');
  }
  function buildTodaySummaryMarkdown(){
    var list=todayCleared(), week=last7Cleared(), stuck=sortStuck('today'), wd=weekDays();
    var rm=reviewModel();
    var subjects=[];
    list.forEach(function(x){var s=x.subject||'未分科'; if(subjects.indexOf(s)===-1) subjects.push(s);});
    stuck.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; if(subjects.indexOf(s)===-1) subjects.push(s);});
    var tags=['P-209','今日战报'].concat(subjects).join(', ');
    var lines=['---','type: p209-今日战报','date: '+todayKey(),'weekday: '+wd[wd.length-1].wd,'tags: ['+tags+']','cleared_today: '+list.length,'cleared_week: '+week,'stuck: '+stuck.length,'review_due: '+rm.due.length,'---','','## P-209 今日战报 · '+todayKey(),''];
    lines.push('- 今日已清 '+list.length+' 条'+(list.length?('：'+list.map(clearedLabel).join('；')):''));
    lines.push('- 近 7 天共清 '+week+' 条 · 当前还卡住 '+stuck.length+' 条');
    lines.push('- 今日回炉到期 '+rm.due.length+' 条（间隔 1 / 3 / 7 天，FSRS 思想简化；磕绊次日 +1 天复练）');
    lines.push('','### 近 7 天每日已清','','| 日期 | 星期 | 已清 |','| --- | --- | --- |');
    wd.forEach(function(d){lines.push('| '+d.key+' | '+d.wd+(d.today?'（今天）':'')+' | '+d.count+' |');});
    lines.push('');
    if(stuck.length){
      lines.push('### 下一步先清','');
      topForMode(todayMode).forEach(function(r){lines.push('- [ ] '+(r.getAttribute('data-msubject')||'')+' · '+nameOf(r)+'（'+r.getAttribute('data-level')+'）');});
      lines.push('');
      var by={}; stuck.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; by[s]=(by[s]||0)+1;});
      lines.push('### 卡点按科','');
      ['语文','数学','英语','物理','化学','生物','未分科'].forEach(function(s){if(by[s]) lines.push('- '+s+' '+by[s]);});
    } else {
      lines.push(list.length?'卡点已清空，今天可以收工。':'今天还没开清：先开讲一条，在「我先讲」里勾满三条达标线或标记「还卡住」。');
    }
    return lines.join('\\n');
  }
  function setTodayCopyMsg(t,ok){
    var el=document.getElementById('p2-todaylog-msg'); if(!el) return;
    el.textContent=t; el.classList.toggle('is-ok',!!ok);
  }
  function tryLegacyCopy(t,box){
    try{
      if(box){box.hidden=false; box.value=t; box.focus(); box.select();}
      var ok=false; try{ok=!!document.execCommand('copy');}catch(e){}
      return ok;
    }catch(e){return false;}
  }
  function copyTodaySummary(){
    var text=buildTodaySummary(), box=document.getElementById('p2-todaylog-text');
    function done(ok){
      if(ok){if(box) box.hidden=true; setTodayCopyMsg('已复制今日小结，可直接粘贴到学习记录。',true);}
      else {if(box){box.hidden=false; box.value=text; box.focus(); box.select();} setTodayCopyMsg('复制受限：小结已填入下方文本框，请手动复制。',false);}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){done(true);}).catch(function(){done(tryLegacyCopy(text,box));});}
      else done(tryLegacyCopy(text,box));
    }catch(e){done(tryLegacyCopy(text,box));}
  }
  function copyTodayMarkdown(){
    var text=buildTodaySummaryMarkdown(), box=document.getElementById('p2-todaylog-text');
    function done(ok){
      if(ok){if(box) box.hidden=true; setTodayCopyMsg('已复制 Markdown 小结，可直接粘贴到 Obsidian 等学习记录。',true);}
      else {if(box){box.hidden=false; box.value=text; box.focus(); box.select();} setTodayCopyMsg('复制受限：Markdown 小结已填入下方文本框，请手动复制。',false);}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){done(true);}).catch(function(){done(tryLegacyCopy(text,box));});}
      else done(tryLegacyCopy(text,box));
    }catch(e){done(tryLegacyCopy(text,box));}
  }
  function renderTodayLog(){
    var el=document.getElementById('p2-todaylog'); if(!el) return;
    var list=todayCleared(), week=last7Cleared();
    el.setAttribute('data-today-cleared',String(list.length));
    el.setAttribute('data-week-cleared',String(week));
    var head='<b>今日战报</b><span>今日已清 '+list.length+' 条 · 近 7 天 '+week+' 条</span>';
    var body=list.length?list.slice(0,8).map(function(x){return '<span class="p2-todaylogchip">'+escHtml(clearedLabel(x))+'</span>';}).join('')+(list.length>8?'<em>等 '+list.length+' 条</em>':''):'<em>清掉一条会记在这里，明天从 0 开始。</em>';
    var tools='<span class="p2-todaylogtools"><button type="button" class="p2-todaylogcopy" id="p2-todaylog-copy">复制今日小结</button><button type="button" class="p2-todaylogcopy p2-todaylogcopy--md" id="p2-todaylog-md">复制 Markdown 小结</button><span class="p2-todaylogmsg" id="p2-todaylog-msg" role="status"></span></span>';
    var wd=weekDays(), max=1; wd.forEach(function(d){if(d.count>max) max=d.count;});
    var pickKey=weekPick; if(!wd.some(function(d){return d.key===pickKey;})){pickKey=''; weekPick='';}
    var tabKey=pickKey||wd[wd.length-1].key;
    var bars=wd.map(function(d){
      var h=d.count?Math.max(4,Math.round(d.count/max*26)):2;
      return '<button type="button" class="p2-weekcol'+(d.today?' is-today':'')+(d.count?'':' is-zero')+(d.key===pickKey?' is-on':'')+'" data-week-day="'+d.key+'" data-week-count="'+d.count+'" tabindex="'+(d.key===tabKey?'0':'-1')+'" aria-pressed="'+(d.key===pickKey?'true':'false')+'" aria-label="'+d.key+' '+d.wd+(d.today?'（今天）':'')+'，已清 '+d.count+' 条" title="点这看当天明细"><b>'+d.count+'</b><i style="height:'+h+'px"></i><span>'+d.label+'</span></button>';
    }).join('');
    var picked=null; wd.forEach(function(d){if(d.key===pickKey) picked=d;});
    var dayHtml='<div class="p2-weekday" id="p2-weekday" hidden></div>';
    if(picked){
      var pn=picked.entries.slice(0,10).map(clearedLabel).join('；');
      if(picked.entries.length>10) pn+=' 等 '+picked.entries.length+' 条';
      dayHtml='<div class="p2-weekday" id="p2-weekday" data-week-picked="'+picked.key+'"><b>'+picked.key+' '+picked.wd+(picked.today?'（今天）':'')+'</b><span>已清 '+picked.count+' 条</span>'+(picked.count?'<em>'+escHtml(pn)+'</em>':'<em>这天没有清题记录。</em>')+'</div>';
    }
    var histRows=wd.slice().reverse().map(function(d){
      var nm=d.entries.length?d.entries.map(clearedLabel).join('；'):'';
      return '<li'+(d.today?' class="is-today"':'')+'><b>'+d.key+' '+d.wd+'</b><span>'+d.count+' 条</span>'+(nm?'<em>'+escHtml(nm)+'</em>':'')+'</li>';
    }).join('');
    el.innerHTML=head+body+tools+'<div class="p2-week" id="p2-week" data-week-max="'+max+'">'+bars+'</div><div class="p2-weekhint" id="p2-weekhint">点柱看当天明细 · 选中柱后可用 ← → / Home / End 切天，Esc 收起</div>'+dayHtml+'<details class="p2-weekhist" id="p2-weekhist"><summary>近 7 天战报明细（点开看每天清的条目）</summary><ul>'+histRows+'</ul></details>';
  }
  var todayLogEl=document.getElementById('p2-todaylog');
  if(todayLogEl) todayLogEl.addEventListener('click',function(ev){
    var b=ev.target.closest('#p2-todaylog-copy'); if(b){copyTodaySummary(); return;}
    var mb=ev.target.closest('#p2-todaylog-md'); if(mb){copyTodayMarkdown(); return;}
    var wb=ev.target.closest('[data-week-day]'); if(!wb) return;
    var k=wb.getAttribute('data-week-day'); weekPick=(weekPick===k)?'':k; renderTodayLog();
  });
  if(todayLogEl) todayLogEl.addEventListener('keydown',function(ev){
    var wb=ev.target.closest('[data-week-day]'); if(!wb) return;
    var wd=weekDays(), cur=wb.getAttribute('data-week-day'), i=-1;
    wd.forEach(function(d,idx){if(d.key===cur) i=idx;});
    if(i<0) return;
    if(ev.key==='Escape'){
      if(!weekPick) return;
      ev.preventDefault(); weekPick=''; renderTodayLog();
      var tb=document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]'); if(tb) tb.focus();
      return;
    }
    var to=-1;
    if(ev.key==='ArrowLeft') to=Math.max(0,i-1);
    else if(ev.key==='ArrowRight') to=Math.min(wd.length-1,i+1);
    else if(ev.key==='Home') to=0;
    else if(ev.key==='End') to=wd.length-1;
    else return;
    ev.preventDefault();
    if(to===i) return;
    weekPick=wd[to].key; renderTodayLog();
    var nb=document.querySelector('#p2-week [data-week-day="'+wd[to].key+'"]'); if(nb) nb.focus();
  });
  function buildBackup(){
    var sessOut={};
    Object.keys(savedSessions).forEach(function(k){
      var s=savedSessions[k];
      if(s&&s.ids&&pendingOf(s).length) sessOut[k]={ids:s.ids.slice(),total:s.total,mode:s.mode};
    });
    return {app:'p209-exam-fusion',version:'5.1',exportedAt:new Date().toISOString(),todayMode:todayMode,marks:marks,gaps:gaps,sessions:{version:2,sessions:sessOut},clearedLog:clearedLog,view:{version:1,cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||'',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}};
  }
  function applyBackup(obj){
    if(!obj||typeof obj!=='object'||Array.isArray(obj)) throw new Error('备份顶层不是对象');
    var res={marks:0,gaps:0,sessions:0,log:0,view:0};
    var mid={}; rows.forEach(function(r){mid[r.id]=1;});
    var bm=(obj.marks&&typeof obj.marks==='object'&&!Array.isArray(obj.marks))?obj.marks:{};
    Object.keys(bm).forEach(function(id){
      var v=bm[id]; if(!mid[id]||(v!=='ok'&&v!=='stuck')) return;
      marks[id]=v; res.marks++; if(v==='ok') delete gaps[id];
    });
    var bg=(obj.gaps&&typeof obj.gaps==='object'&&!Array.isArray(obj.gaps))?obj.gaps:{};
    Object.keys(bg).forEach(function(id){
      if(!mid[id]||marks[id]!=='stuck') return;
      var g=bg[id]; if(!g||LEVEL_QUIZ[g.level]===undefined||!Array.isArray(g.missing)) return;
      var miss=g.missing.filter(function(i){return typeof i==='number'&&i>=0&&i<3;});
      gaps[id]={level:g.level,missing:miss,at:(typeof g.at==='number'?g.at:Date.now())}; res.gaps++;
    });
    var imSess={};
    if(obj.sessions){try{imSess=parseStoredSessions(typeof obj.sessions==='string'?obj.sessions:JSON.stringify(obj.sessions));}catch(e){}}
    if(Object.keys(imSess).length){
      stopChain(true);
      Object.keys(imSess).forEach(function(k){savedSessions[k]=imSess[k]; res.sessions++;});
      saveChainSessions();
    }
    if(obj.todayMode==='top3'||obj.todayMode==='bySubject'){todayMode=obj.todayMode; saveTodayMode();}
    if(obj.clearedLog&&obj.clearedLog.days&&typeof obj.clearedLog.days==='object'){
      Object.keys(obj.clearedLog.days).forEach(function(k){
        if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(k)||!Array.isArray(obj.clearedLog.days[k])) return;
        var cur=Array.isArray(clearedLog.days[k])?clearedLog.days[k].slice():[];
        var idx={}; cur.forEach(function(x,i){if(x&&x.id) idx[x.id]=i;});
        obj.clearedLog.days[k].forEach(function(x){
          if(!x||!x.id||!mid[x.id]) return;
          var rowEl=document.getElementById(x.id);
          var rec={id:x.id,name:String(x.name||(rowEl?nameOf(rowEl):'')||''),subject:String(x.subject||''),level:String(x.level||''),at:(typeof x.at==='number'?x.at:Date.now()),grade:(x.grade==='hard'?'hard':'good')};
          if(idx[x.id]!==undefined) cur[idx[x.id]]=rec; else {idx[x.id]=cur.length; cur.push(rec);}
          res.log++;
        });
        if(cur.length) clearedLog.days[k]=cur;
      });
      pruneLog(); saveLog();
    }
    var vw=viewPayload(obj.view);
    if(vw){try{localStorage.setItem(VIEW_KEY,JSON.stringify(vw));}catch(e){} restoreViewState(); res.view=1;}
    saveMarks(); saveGaps(); weekPick=''; clearConfirm=''; gapSubject=null; updateProgress();
    return res;
  }
  function setBackupMsg(t,cls){
    var el=document.getElementById('p2-backup-msg'); if(!el) return;
    el.textContent=t; el.classList.remove('is-ok','is-err'); if(cls) el.classList.add(cls);
  }
  function currentSessionKind(){
    var mk=todayMode==='bySubject'?'bySubject':'today';
    if(savedSessions[mk]&&pendingOf(savedSessions[mk]).length) return mk;
    if(savedSessions.recent&&pendingOf(savedSessions.recent).length) return 'recent';
    return null;
  }
  function saveChainSessions(){
    try{
      var out={}, dead=[];
      Object.keys(savedSessions).forEach(function(k){
        var s=savedSessions[k];
        if(s&&s.ids&&pendingOf(s).length) out[k]={ids:s.ids.slice(),total:s.total,mode:s.mode};
        else dead.push(k);
      });
      dead.forEach(function(k){delete savedSessions[k];});
      if(Object.keys(out).length) localStorage.setItem(CHAIN_KEY,JSON.stringify({version:2,sessions:out}));
      else localStorage.removeItem(CHAIN_KEY);
    }catch(e){}
  }
  function persistActiveChain(){
    if(!drillChain) return;
    var k=chainKindOf(chainMode);
    savedSessions[k]={ids:chainQueue.map(function(r){return r.id;}),total:chainTotal,mode:chainMode};
    saveChainSessions();
  }
  function stopChain(all){
    if(all){savedSessions={};}
    else if(drillChain){delete savedSessions[chainKindOf(chainMode)];}
    else {var k=currentSessionKind(); if(k) delete savedSessions[k];}
    drillChain=false; chainQueue=[]; chainTotal=0; chainMode='';
    saveChainSessions();
  }
  function gapLabelList(g){
    var lq=(g&&g.level&&LEVEL_QUIZ[g.level])||LEVEL_QUIZ['必掌握'];
    var names=((g&&g.missing)||[]).map(function(i){var txt=lq.rubric[i]||''; return txt.split('：')[0]||txt;}).filter(Boolean);
    return names.length?names:['整体还不熟'];
  }
  var modal=document.getElementById('p2-modal');
  var progressEl=document.getElementById('p2-progress');
  var lvProgressEl=document.getElementById('p2-lvprogress');
  var talkCur=null, talkPos=0;
  var talkQ=document.getElementById('p2-talkq');
  var talkMsg=document.getElementById('p2-talkbar-msg');
  function countMarks(k){var n=0; rows.forEach(function(r){if(marks[r.id]===k)n++;});return n;}
  function rowGapNames(r){
    var g=gaps[r.id];
    return (g&&g.level&&LEVEL_QUIZ[g.level])?gapLabelList(g):['未记具体条（重讲后细化）'];
  }
  function escHtml(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function dateAddKey(key,n){var p=String(key).split('-'); return dateKey(new Date(+p[0],+p[1]-1,+p[2]+n));}
  function dayDiff(a,b){return Math.round((Date.parse(b+'T00:00:00')-Date.parse(a+'T00:00:00'))/86400000);}
  function setText(id,v){var el=document.getElementById(id); if(el) el.textContent=String(v);}
  function setZone(name,focusTab){
    if(ZONES.indexOf(name)===-1) name='overview';
    zone=name;
    [].slice.call(document.querySelectorAll('#p2-zone-tabs [data-zone]')).forEach(function(t){
      var on=t.getAttribute('data-zone')===name;
      t.classList.toggle('is-on',on);
      t.setAttribute('aria-selected',on?'true':'false');
      t.setAttribute('tabindex',on?'0':'-1');
    });
    [].slice.call(document.querySelectorAll('[data-zone-panel]')).forEach(function(p){p.hidden=p.getAttribute('data-zone-panel')!==name;});
    var hint=document.getElementById('p2-zonehint'); if(hint) hint.textContent='当前分区：'+(ZONE_LABELS[name]||name)+' · ← → / Home / End 切区';
    if(focusTab){var tb=document.querySelector('#p2-zone-tabs [data-zone="'+name+'"]'); if(tb){try{tb.focus();}catch(e){}}}
    if(name==='overview') renderOverview();
    if(name==='all') applyMethods();
  }
  window.setZone=setZone;
  function clearedHistory(){
    var idx={};
    Object.keys(clearedLog.days||{}).sort().forEach(function(k){
      var es=clearedLog.days[k]||[];
      es.forEach(function(e){
        if(!e||!e.id) return;
        var h=idx[e.id]||(idx[e.id]={days:[],last:'',goodDays:[],hardDays:[],gradeByDay:{},lastGrade:'good'});
        if(h.days.indexOf(k)===-1) h.days.push(k);
        h.gradeByDay[k]=e.grade==='hard'?'hard':'good';
        if(!h.last||k>h.last) h.last=k;
      });
    });
    Object.keys(idx).forEach(function(id){
      var h=idx[id]; h.lastGrade=h.gradeByDay[h.last]||'good';
      h.days.forEach(function(d){if(h.gradeByDay[d]==='hard') h.hardDays.push(d); else h.goodDays.push(d);});
    });
    return idx;
  }
  function reviewModel(){
    var tk=todayKey(), hist=clearedHistory(), due=[], future=[], upcoming=0, infos={};
    rows.forEach(function(r){
      var id=r.id, h=hist[id], info=null;
      if(marks[id]==='stuck'){ info={kind:'stuck',label:'还卡住 · 走今日先清'}; }
      else if(h){
        var n=h.goodDays.length, hardLast=h.lastGrade==='hard';
        var iv=hardLast?1:(n<=1?1:(n===2?3:7));
        var dueKey=dateAddKey(h.last,iv), gap=dayDiff(tk,dueKey);
        var lab=gap<0?('逾期 '+(-gap)+' 天 · 回炉'):(gap===0?('今天回炉'+(hardLast?'（磕绊复练）':'')):('+'+gap+' 天后'+(hardLast?'磕绊复练':'回炉')));
        info={kind:'scheduled',due:dueKey,iv:iv,clearedTimes:h.days.length,goodTimes:n,hard:hardLast,lastGrade:h.lastGrade,daysUntil:gap,isDue:gap<=0,label:lab};
        if(gap<=0) due.push(r); else {upcoming++; future.push(r);}
      }
      else if(marks[id]==='ok'){ info={kind:'okuntracked',label:'已讲出 · 暂无清题日'}; }
      if(info) infos[id]=info;
    });
    var lw={'必掌握':0,'掌握':1,'了解':2};
    due.sort(function(a,b){
      var A=infos[a.id], B=infos[b.id];
      if(A.daysUntil!==B.daysUntil) return A.daysUntil-B.daysUntil;
      var la=(lw[a.getAttribute('data-level')]!==undefined?lw[a.getAttribute('data-level')]:3);
      var lb=(lw[b.getAttribute('data-level')]!==undefined?lw[b.getAttribute('data-level')]:3);
      return la-lb;
    });
    future.sort(function(a,b){
      var A=infos[a.id], B=infos[b.id];
      if(A.daysUntil!==B.daysUntil) return A.daysUntil-B.daysUntil;
      var la=(lw[a.getAttribute('data-level')]!==undefined?lw[a.getAttribute('data-level')]:3);
      var lb=(lw[b.getAttribute('data-level')]!==undefined?lw[b.getAttribute('data-level')]:3);
      return la-lb;
    });
    return {hist:hist,infos:infos,due:due,future:future,upcoming:upcoming};
  }
  function renderOverview(){
    var bySub={}, ok=0, stuck=0;
    var subjOrder=['语文','数学','英语','物理','化学','生物','未分科'];
    subjOrder.forEach(function(s){bySub[s]={total:0,ok:0,stuck:0,must:0};});
    var boardStats={};
    rows.forEach(function(r){
      var s=r.getAttribute('data-msubject')||'未分科', lv=r.getAttribute('data-level'), st=marks[r.id];
      var o=bySub[s]||(bySub[s]={total:0,ok:0,stuck:0,must:0});
      o.total++; if(st==='ok'){o.ok++; ok++;} else if(st==='stuck'){o.stuck++; stuck++;} if(lv==='必掌握')o.must++;
      var b=r.getAttribute('data-mboard')||'unassigned';
      var bo=boardStats[b]||(boardStats[b]={id:b,name:r.getAttribute('data-boardname')||boardTitles[b]||b,subject:s,total:0,ok:0,stuck:0,must:0});
      bo.total++; if(st==='ok')bo.ok++; else if(st==='stuck')bo.stuck++; if(lv==='必掌握')bo.must++;
    });
    var rm=reviewModel(), tk=todayKey();
    setText('p2-ov-ok',ok); setText('p2-ov-stuck',stuck); setText('p2-ov-today',todayCleared().length); setText('p2-ov-week',last7Cleared()); setText('p2-ov-due',rm.due.length);
    var stuckSubjs=subjOrder.filter(function(s){return bySub[s].stuck>0;});
    setText('p2-ov-stuck-sub',stuck?stuckSubjs.length+' 科有卡点 · 去今日先清':'暂无卡点 · 保持');
    var startBtn=document.getElementById('p2-ov-start-today'); if(startBtn) startBtn.textContent=stuck?('卡点 '+stuck):'0';
    setText('p2-zbadge-today','卡点 '+stuck);
    var subEl=document.getElementById('p2-ov-subjects');
    if(subEl){
      subEl.innerHTML=subjOrder.map(function(s){
        var o=bySub[s], rest=Math.max(0,o.total-o.ok-o.stuck);
        var okPct=o.total?(o.ok/o.total*100):0, stPct=o.total?(o.stuck/o.total*100):0;
        return '<button type="button" class="p2-ovsub" data-ov-subject="'+escHtml(s)+'" aria-label="筛选 '+escHtml(s)+'：已讲 '+o.ok+'，还卡住 '+o.stuck+'，未讲 '+rest+'">'+
          '<b>'+escHtml(s)+'</b>'+
          '<span><span class="p2-ovbar"><i class="ok" style="width:'+okPct.toFixed(1)+'%"></i><i class="st" style="width:'+stPct.toFixed(1)+'%"></i></span><em>'+o.total+' 条 · 必掌握 '+o.must+'</em></span>'+
          '<em>已讲 '+o.ok+' · 卡 '+o.stuck+' · 未讲 '+rest+'</em></button>';
      }).join('');
    }
    var boardEl=document.getElementById('p2-ov-boards');
    if(boardEl){
      var allBoards=Object.keys(boardStats).map(function(k){return boardStats[k];}).sort(function(a,b){
        if(b.stuck!==a.stuck) return b.stuck-a.stuck;
        var ra=a.total?a.stuck/a.total:0, rb=b.total?b.stuck/b.total:0; if(rb!==ra) return rb-ra;
        if(b.must!==a.must) return b.must-a.must;
        return a.name.localeCompare(b.name,'zh');
      });
      var scopeBoards=boardSubj?allBoards.filter(function(o){return o.subject===boardSubj;}):allBoards;
      var withStuck=scopeBoards.filter(function(o){return o.stuck>0;});
      var list=boardTop===10?withStuck.slice(0,10):(boardTop===0?scopeBoards:withStuck.slice(0,5));
      var sumEl=document.getElementById('p2-ov-boardsum');
      if(sumEl){
        if(boardSubj){
          sumEl.textContent=boardTop===0?('全部 '+boardSubj+' '+scopeBoards.length+' 组 · 有卡点 '+withStuck.length+' 组 · 按卡点数排'):((boardTop===10?'Top 10':'Top 5')+' · '+boardSubj+' 有卡点 '+withStuck.length+' / '+scopeBoards.length+' 组 · 按卡点数排');
        } else {
          sumEl.textContent=boardTop===0?('全部 '+allBoards.length+' 组 · 有卡点 '+withStuck.length+' 组 · 按卡点数排'):((boardTop===10?'Top 10':'Top 5')+' · 有卡点 '+withStuck.length+' / '+allBoards.length+' 组 · 按卡点数排');
        }
      }
      var subjCounts={}; allBoards.forEach(function(o){subjCounts[o.subject]=(subjCounts[o.subject]||0)+1;});
      [].slice.call(document.querySelectorAll('#p2-ov-boardsubj [data-ov-board-subj]')).forEach(function(b){
        var sv=b.getAttribute('data-ov-board-subj')||'', on=sv===boardSubj;
        b.textContent=(sv||'全部')+' '+(sv?(subjCounts[sv]||0):allBoards.length);
        b.classList.toggle('is-on',on); b.setAttribute('aria-pressed',on?'true':'false');
      });
      [].slice.call(document.querySelectorAll('#p2-ov-card-boards [data-ov-boardtop]')).forEach(function(b){
        var v=b.getAttribute('data-ov-boardtop'), on=(v==='all'&&boardTop===0)||(v==='10'&&boardTop===10)||(v==='5'&&boardTop===5);
        b.classList.toggle('is-on',on); b.setAttribute('aria-pressed',on?'true':'false');
      });
      if(list.length){
        boardEl.classList.toggle('is-all',boardTop===0);
        boardEl.innerHTML=list.map(function(o){
          return '<button type="button" class="p2-ovboard'+(o.stuck?'':' is-zero')+'" data-ov-board="'+escHtml(o.id)+'" aria-label="筛选板块 '+escHtml(o.name)+'">'+
            '<b>'+escHtml(o.name)+'</b><span>'+escHtml(o.subject)+' · '+escHtml(o.id)+' · 共 '+o.total+' 条 · 必掌握 '+o.must+'</span><strong>卡 '+o.stuck+' / '+o.total+'</strong></button>';
        }).join('');
      } else {
        boardEl.classList.remove('is-all');
        boardEl.innerHTML=boardSubj?'<p class="p2-ovempty">'+escHtml(boardSubj)+' 暂无卡点板块；切到「全部 '+scopeBoards.length+' 组」可看该科所有板块。</p>':'<p class="p2-ovempty">还没有卡点。去「开讲·自测」标一条「还卡住」，这里会按卡点数排出最该补的前 5 个板块。</p>';
      }
    }
    var revEl=document.getElementById('p2-ov-review');
    if(revEl){
      var soon=(rm.future||[]).filter(function(r){var inf=rm.infos[r.id]; return inf&&inf.daysUntil>0&&inf.daysUntil<=7;});
      var futHtml='';
      if(soon.length){
        var futItems=soon.slice(0,5).map(function(r){
          var inf=rm.infos[r.id], when=inf.daysUntil===1?'明天':('+'+inf.daysUntil+' 天');
          return '<span class="p2-ovfut'+(inf.hard?' is-hard':'')+'">'+escHtml(when+' · '+(r.getAttribute('data-msubject')||'')+' · '+nameOf(r)+(inf.hard?' · 磕绊复练':''))+'</span>';
        }).join('');
        futHtml='<p class="p2-ovrevfuture">未来 7 天：'+futItems+(soon.length>5?'<em>等 '+soon.length+' 条</em>':'')+'</p>';
      }
      if(rm.due.length){
        var top=rm.due.slice(0,5).map(function(r){
          var info=rm.infos[r.id], b=r.getAttribute('data-mboard')||'unassigned';
          return '<div class="p2-ovrev"><div><b>'+escHtml(r.getAttribute('data-msubject')||'')+' · '+escHtml(nameOf(r))+'</b>'+
            '<span>'+escHtml((boardTitles[b]||b))+' · '+escHtml(r.getAttribute('data-level')||'')+' · 已清 '+info.clearedTimes+' 次 / 达标 '+info.goodTimes+' 次 · 下次 +'+info.iv+' 天'+(info.hard?' · <i class="p2-hardtag">磕绊复练</i>':'')+' · <em>'+escHtml(info.label)+'</em></span></div>'+
            '<button type="button" data-review-open="'+escHtml(String(r.id).replace(/^m-/,''))+'">回炉</button></div>';
        }).join('');
        revEl.innerHTML=top+(rm.due.length>5?'<p class="p2-ovrevmore">只列最急 5 条，共 '+rm.due.length+' 条到期 · 排队未到期 '+rm.upcoming+' 条</p>':(rm.upcoming?'<p class="p2-ovrevmore">另有 '+rm.upcoming+' 条未到期，按 1 / 3 / 7 天自动排期。</p>':''))+futHtml;
      } else {
        revEl.innerHTML='<p class="p2-ovempty">今天没有到期回炉。'+(rm.upcoming?('还有 '+rm.upcoming+' 条在排队，按 1 / 3 / 7 天自动到期。'):'先讲出一条，明天会进入回炉队列。')+'</p>'+futHtml;
      }
    }
  }
  function renderTalkLink(row){
    var el=document.getElementById('p2-talk-link'); if(!el) return;
    var board=row.getAttribute('data-mboard')||'unassigned';
    var bname=row.getAttribute('data-boardname')||boardTitles[board]||board;
    var total=0,okc=0,stuckc=0;
    rows.forEach(function(r){ if(r.getAttribute('data-mboard')===board){ total++; if(marks[r.id]==='ok')okc++; else if(marks[r.id]==='stuck')stuckc++; } });
    var rm=reviewModel(), info=rm.infos[row.id];
    el.innerHTML='<span class="p2-talkboard">板块：<b>'+escHtml(bname)+'</b> <code>'+escHtml(board)+'</code> · 同板块 '+total+' 条（已讲 '+okc+' · 卡住 '+stuckc+'）· 回炉：'+escHtml(info?info.label:'未讲出')+'</span>'+
      '<button type="button" class="p2-linkbtn" data-talk-board="'+escHtml(board)+'">看同板块考法</button>';
  }
  function reviewBanner(row,after){
    var el=document.getElementById('p2-review-banner'); if(!el) return;
    var info=row?reviewModel().infos[row.id]:null;
    if(!info){el.hidden=true; el.innerHTML=''; el.classList.remove('is-ok'); return;}
    if(after==='good'||after==='hard'){
      el.hidden=false; el.classList.remove('is-ok'); el.classList.toggle('is-ok',after==='good');
      el.innerHTML='<b>'+(after==='good'?'回炉通过':'讲得磕绊')+'</b> · 下次回炉 +'+info.iv+' 天（'+info.due+'）'+(after==='hard'?' · 明天先巩固一遍':'');
      return;
    }
    if(info.kind==='scheduled'&&info.isDue){
      el.hidden=false; el.classList.remove('is-ok');
      el.innerHTML='<b>今天回炉</b> · 第 '+info.clearedTimes+' 次清题 · 已达标 '+info.goodTimes+' 次'+(info.hard?' · 上次磕绊，今天再巩固':'')+'<span> · 讲清楚后按 +'+info.iv+' 天排下一次</span>';
    } else if(info.kind==='scheduled'){
      el.hidden=false; el.classList.remove('is-ok');
      el.innerHTML='<b>未到回炉日</b> · 下次 '+info.due+'（'+escHtml(info.label)+'）';
    } else {el.hidden=true; el.innerHTML=''; el.classList.remove('is-ok');}
  }
  function gapSeverity(r){var g=gaps[r.id]; return (g&&g.missing&&g.missing.length)?g.missing.length:3;}
  function sortStuck(mode){
    var list=rows.filter(function(r){return marks[r.id]==='stuck';});
    var w={'必掌握':3,'掌握':2,'了解':1};
    if(mode==='today') list.sort(function(a,b){
      var d=(w[b.getAttribute('data-level')]||0)-(w[a.getAttribute('data-level')]||0); if(d) return d;
      d=gapSeverity(b)-gapSeverity(a); if(d) return d;
      return ((gaps[b.id]&&gaps[b.id].at)||0)-((gaps[a.id]&&gaps[a.id].at)||0);
    });
    else list.sort(function(a,b){return ((gaps[b.id]&&gaps[b.id].at)||0)-((gaps[a.id]&&gaps[a.id].at)||0);});
    return list;
  }
  function sortStuckBySubject(){
    var sorted=sortStuck('today'); var seen={}, picks=[];
    sorted.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; if(!seen[s]){seen[s]=1; picks.push(r);}});
    return picks.slice(0,3);
  }
  function topForMode(mode){return mode==='bySubject'?sortStuckBySubject():sortStuck('today').slice(0,3);}
  function renderToday3(stuck){
    var el=document.getElementById('p2-today3'); if(!el) return;
    if(!stuck.length){el.innerHTML=''; el.hidden=true; return;}
    el.hidden=false;
    var bySubject=todayMode==='bySubject';
    var top=topForMode(todayMode);
    var title=bySubject?'今日按科先清 '+top.length+' 科':'今日先清 '+top.length+' 条';
    var subtitle=bySubject?'每科先清 1 条，再按：必掌握优先 → 缺口多优先 → 最近卡住优先':'排序：必掌握优先 → 缺口多优先 → 最近卡住优先';
    var chainLabel=bySubject?'按科连讲这 '+top.length+' 条':'按序连讲这 '+top.length+' 条';
    var modes='<div class="p2-todaymodes"><button type="button" data-today-mode="top3" class="'+(bySubject?'':'is-on')+'">全局 Top3</button><button type="button" data-today-mode="bySubject" class="'+(bySubject?'is-on':'')+'">按科各 1 条</button></div>';
    var notice=todayNotice?'<div class="p2-todaynotice" id="p2-todaynotice">'+escHtml(todayNotice)+'</div>':'';
    var html='<div class="p2-todayhead"><div><b>'+title+'</b><span>'+subtitle+'</span></div><div class="p2-todayactions">'+modes+'<button type="button" class="p2-todaychain" id="p2-today-chain">'+chainLabel+'</button></div></div>'+notice+'<ol class="p2-todaylist">';
    top.forEach(function(r,i){
      var title=nameOf(r);
      var lv=r.getAttribute('data-level'); var names=rowGapNames(r); var subj=r.getAttribute('data-msubject')||'';
      var isNew=!!filledIds[r.id];
      html+='<li class="p2-todayitem"><span class="p2-todayrank">'+(i+1)+'</span><div class="p2-todayinfo"><span class="p2-todaysubject">'+escHtml(subj)+'</span><b>'+escHtml(title)+'</b><span class="p2-lvbadge p2-lvbadge--'+(LV_CLS[lv]||'know')+'">'+escHtml(lv)+'</span>'+(isNew?'<span class="p2-todaynew">新补位</span>':'')+'<em>卡在：'+escHtml(names.join(' / '))+'</em></div><button type="button" class="p2-todayopen" data-today-open="'+r.id+'">先清</button></li>';
    });
    html+='</ol>';
    el.innerHTML=html;
  }
  function beginChain(mode,limit){
    var list;
    if(mode==='bySubject') list=sortStuckBySubject();
    else {list=sortStuck(mode); if(mode==='recent'&&gapSubject) list=list.filter(function(r){return r.getAttribute('data-msubject')===gapSubject;}); if(limit) list=list.slice(0,limit);}
    if(!list.length){setDrillMsg((mode==='today'||mode==='bySubject')?'今日清单已清空。':'还没有卡点：先开讲一条并标记「还卡住」。'); return;}
    drillChain=true; chainQueue=list; chainTotal=list.length; chainMode=mode; chainSummary=''; filledIds={}; todayNotice='';
    persistActiveChain(); syncDrillUI(); showTalk(list[0]); setTalkTab('quiz');
  }
  function resumeChain(){
    var kind,list,total,mode;
    if(drillChain){kind=chainKindOf(chainMode); list=chainQueue.filter(function(r){return marks[r.id]==='stuck';}); total=chainTotal; mode=chainMode;}
    else {kind=currentSessionKind(); if(!kind) return; var sess=savedSessions[kind]; list=pendingOf(sess); total=sess.total; mode=sess.mode||kind;}
    if(!list.length){
      if(total){chainSummary='上次连讲完成：'+total+' / '+total+' 条卡点已清';}
      stopChain(); updateGapsUI();
      return;
    }
    drillChain=true; chainQueue=list; chainTotal=total; chainMode=mode;
    savedSessions[kind]={ids:list.map(function(r){return r.id;}),total:total,mode:mode};
    saveChainSessions(); syncDrillUI(); showTalk(list[0]); setTalkTab('quiz');
  }
  function syncDrillUI(){
    var n=gapSubject?stuckCount(gapSubject):stuckCount();
    var sb=document.getElementById('p2-drill-start'); if(sb){sb.textContent=drillOn?'退出卡点训练':'只练卡点 '+n+' 条'; sb.classList.toggle('is-on',drillOn); sb.setAttribute('aria-pressed',drillOn?'true':'false'); sb.disabled=!drillOn&&n===0;}
    var cb=document.getElementById('p2-drill-chain'); if(cb) cb.disabled=n===0;
    var di=document.getElementById('p2-drillinfo'); var scope=gapSubject?('（'+gapSubject+'）'):'';
    if(di) di.textContent=n===0?'卡点训练：暂无卡点，先标记「还卡住」':(drillOn?'卡点训练中：当前只看'+scope+'还卡住的 '+n+' 条 · 点「重讲」逐条过':'卡点训练：'+scope+n+' 条待练，可只练卡点或直接连讲');
    var activeRem=drillChain?chainQueue.filter(function(r){return marks[r.id]==='stuck';}).length:0;
    var selKind=currentSessionKind();
    var selSess=selKind?savedSessions[selKind]:null;
    var svRem=selSess?pendingOf(selSess).length:0;
    var cp=document.getElementById('p2-chainprog');
    if(cp){
      cp.classList.remove('is-done','is-pending');
      if(drillChain){
        var done=Math.max(0,chainTotal-activeRem);
        cp.textContent='连讲进度：已清 '+done+' / '+chainTotal+' 条 · 还剩 '+activeRem+' 条'+(activeRem===0?' · 点「下一条」收尾':'');
        cp.classList.toggle('is-done',activeRem===0);
      } else if(selSess&&svRem>0){
        var sd=Math.max(0,selSess.total-svRem);
        cp.textContent=sessionLabel(selKind)+'未完成：已清 '+sd+' / '+selSess.total+' 条 · 还剩 '+svRem+' 条，可点「继续'+sessionLabel(selKind)+'」';
        cp.classList.add('is-pending');
      } else if(chainSummary){cp.textContent=chainSummary; cp.classList.add('is-done');}
      else {cp.textContent=n?('连讲进度：待清 '+n+' 条，可点「按序连讲」或「卡点连讲」'):'连讲进度：暂无卡点';}
    }
    var rb=document.getElementById('p2-chain-resume');
    if(rb){
      if(drillChain){rb.hidden=false; rb.disabled=false; rb.textContent=activeRem===0?'收尾上次连讲（已清完）':'继续'+sessionLabel(chainKindOf(chainMode))+'（剩 '+activeRem+' 条）';}
      else if(selSess&&svRem>0){rb.hidden=false; rb.disabled=false; rb.textContent='继续'+sessionLabel(selKind)+'（剩 '+svRem+' 条）';}
      else {rb.hidden=true; rb.disabled=true; rb.textContent='继续连讲';}
    }
  }
  function gapSubjectChips(allStuck){
    var cnt={}; allStuck.forEach(function(r){var s=r.getAttribute('data-msubject')||'未分科'; cnt[s]=(cnt[s]||0)+1;});
    var html='<span class="p2-gapsubjlab">按科看卡点</span><button type="button" class="'+(gapSubject?'':'is-on')+'" data-gap-subject="">全部 '+allStuck.length+'</button>';
    ['语文','数学','英语','物理','化学','生物','未分科'].forEach(function(s){
      if(cnt[s]) html+='<button type="button" class="'+(gapSubject===s?'is-on':'')+'" data-gap-subject="'+s+'">'+s+' '+cnt[s]+'</button>';
    });
    if(gapSubject) html+='<button type="button" class="p2-gapclear'+(clearConfirm===gapSubject?' is-armed':'')+'" data-gap-clear-subject="'+gapSubject+'">清空'+gapSubject+'卡点</button>';
    else if(allStuck.length) html+='<button type="button" class="p2-gapclear'+(clearConfirm==='*'?' is-armed':'')+'" data-gap-clear-all="1">清空全部卡点</button>';
    return html;
  }
  function setGapMsg(t){var el=document.getElementById('p2-gapmsg'); if(!el) return; el.textContent=t||''; el.hidden=!t;}
  function clearGapMsg(){setGapMsg('');}
  function clearSubjectStuck(subj){
    var ids=[];
    rows.forEach(function(r){
      if((r.getAttribute('data-msubject')||'未分科')===subj && marks[r.id]==='stuck'){delete marks[r.id]; delete gaps[r.id]; ids.push(r.id);}
    });
    if(!ids.length){clearConfirm=''; updateGapsUI(); return 0;}
    if(drillChain){chainSummary=''; stopChain();}
    gapFilter=null; gapSubject=null; clearConfirm=''; if(stuckCount()===0) drillOn=false;
    saveMarks(); saveGaps(); updateProgress();
    setGapMsg('已清空「'+subj+'」'+ids.length+' 条卡点；其他记录与今日战报不变。');
    return ids.length;
  }
  function clearAllStuck(){
    var ids=[];
    rows.forEach(function(r){
      if(marks[r.id]==='stuck'){delete marks[r.id]; delete gaps[r.id]; ids.push(r.id);}
    });
    if(!ids.length){clearConfirm=''; updateGapsUI(); return 0;}
    if(drillChain){chainSummary=''; stopChain();}
    gapFilter=null; gapSubject=null; clearConfirm=''; drillOn=false;
    saveMarks(); saveGaps(); updateProgress();
    setGapMsg('已清空全部 '+ids.length+' 条卡点；已讲出 '+countMarks('ok')+' 条、今日战报 '+todayCleared().length+' 条保留。');
    return ids.length;
  }
  function updateGapsUI(){
    clearGapMsg();
    var allStuck=rows.filter(function(r){return marks[r.id]==='stuck';});
    allStuck.sort(function(a,b){var ga=gaps[a.id],gb=gaps[b.id]; return ((gb&&gb.at)||0)-((ga&&ga.at)||0);});
    if(gapSubject&&!allStuck.some(function(r){return (r.getAttribute('data-msubject')||'未分科')===gapSubject;})){gapSubject=null; clearConfirm='';}
    var stuck=gapSubject?allStuck.filter(function(r){return (r.getAttribute('data-msubject')||'未分科')===gapSubject;}):allStuck;
    var subjEl=document.getElementById('p2-gapsubj'); if(subjEl) subjEl.innerHTML=gapSubjectChips(allStuck);
    var cfEl=document.getElementById('p2-gapconfirm');
    if(cfEl){
      var cfh='';
      if(gapSubject&&clearConfirm===gapSubject&&stuck.length) cfh='<span>确认清空「'+gapSubject+'」'+stuck.length+' 条卡点？只清该科「还卡住」标记，已讲出与今日战报保留。</span><button type="button" data-gap-clear-yes="1">确认清空</button><button type="button" data-gap-clear-no="1">取消</button>';
      else if(!gapSubject&&clearConfirm==='*'&&allStuck.length) cfh='<span>确认清空全部 '+allStuck.length+' 条卡点？只清「还卡住」标记，已讲出、自测记录与今日战报保留。</span><button type="button" data-gap-clear-yes="1">确认清空</button><button type="button" data-gap-clear-no="1">取消</button>';
      cfEl.innerHTML=cfh; cfEl.hidden=!cfh;
    }
    var cnt={};
    stuck.forEach(function(r){
      var g=gaps[r.id];
      var names=(g&&g.level&&LEVEL_QUIZ[g.level])?gapLabelList(g):['未记具体条'];
      names.forEach(function(n){cnt[n]=(cnt[n]||0)+1;});
    });
    var topKeys=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]||a.localeCompare(b);}).slice(0,3);
    var top=topKeys.map(function(k){return k+' ×'+cnt[k];});
    if(gapFilter&&topKeys.indexOf(gapFilter)===-1) gapFilter=null;
    var statEl=document.getElementById('p2-gapstat');
    if(statEl) statEl.textContent=stuck.length?('还卡住 '+stuck.length+' 条'+(gapSubject?'（'+gapSubject+'）':'')+' · 最多卡在：'+top.join(' · ')):'暂无卡点记录';
    var topEl=document.getElementById('p2-gaptop');
    if(topEl){
      topEl.innerHTML=stuck.length?('<span class="p2-gaptoplab">按卡点筛</span>'+topKeys.map(function(k){return '<button type="button" class="'+(gapFilter===k?'is-on':'')+'" data-gap-filter="'+k.replace(/"/g,'&quot;')+'">'+k+' ×'+cnt[k]+'</button>';}).join('')+(gapFilter?'<button type="button" data-gap-clear="1">看全部</button>':'')):'';
    }
    renderToday3(allStuck);
    syncDrillUI();
    var listEl=document.getElementById('p2-gaplist'); if(!listEl) return;
    listEl.innerHTML='';
    if(!stuck.length){
      var empty=document.createElement('p'); empty.className='p2-gapempty'; empty.textContent='先讲一条并标记「还卡住」，这里会记下卡在第几条 rubric，并可从卡点直接重讲。'; listEl.appendChild(empty);
      applyMethods();
      return;
    }
    var shownStuck=gapFilter?stuck.filter(function(r){return rowGapNames(r).indexOf(gapFilter)!==-1;}):stuck;
    if(!shownStuck.length){
      var fe=document.createElement('p'); fe.className='p2-gapempty'; fe.textContent='没有卡在「'+gapFilter+'」的条目了，点「看全部」或切换其他卡点。'; listEl.appendChild(fe);
      applyMethods();
      return;
    }
    shownStuck.forEach(function(r){
      var names=rowGapNames(r);
      var nm=r.querySelector('.p2-mname'); var title=nm?nm.textContent:r.id;
      var item=document.createElement('div'); item.className='p2-gapitem';
      var info=document.createElement('div'); info.className='p2-gapinfo';
      var t=document.createElement('b'); t.textContent=title; info.appendChild(t);
      var lv=document.createElement('span'); var lvName=r.getAttribute('data-level'); lv.className='p2-lvbadge p2-lvbadge--'+(LV_CLS[lvName]||'know'); lv.textContent=lvName; info.appendChild(lv);
      var miss=document.createElement('em'); miss.textContent='卡在：'+names.join(' / '); info.appendChild(miss);
      var btn=document.createElement('button'); btn.type='button'; btn.className='p2-gapopen'; btn.setAttribute('data-gap-open',r.id); btn.textContent='重讲';
      item.appendChild(info); item.appendChild(btn); listEl.appendChild(item);
    });
    applyMethods();
  }
  var gapListEl=document.getElementById('p2-gaplist');
  if(gapListEl) gapListEl.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-gap-open]'); if(!b) return;
    var r=document.getElementById(b.getAttribute('data-gap-open')); if(!r) return;
    chainSummary=''; stopChain(); syncDrillUI(); showTalk(r); setTalkTab('quiz');
  });
  var todayEl=document.getElementById('p2-today3');
  if(todayEl) todayEl.addEventListener('click',function(ev){
    var mb=ev.target.closest('[data-today-mode]');
    if(mb){todayMode=mb.getAttribute('data-today-mode')==='bySubject'?'bySubject':'top3'; filledIds={}; todayNotice=''; saveTodayMode(); updateGapsUI(); return;}
    var b=ev.target.closest('[data-today-open]');
    if(b){
      var r=document.getElementById(b.getAttribute('data-today-open')); if(!r) return;
      chainSummary=''; stopChain(); syncDrillUI(); showTalk(r); setTalkTab('quiz'); return;
    }
    if(ev.target.closest('#p2-today-chain')) beginChain(todayMode==='bySubject'?'bySubject':'today',3);
  });
  var gapTopEl=document.getElementById('p2-gaptop');
  if(gapTopEl) gapTopEl.addEventListener('click',function(ev){
    var b=ev.target.closest('button'); if(!b) return;
    if(b.getAttribute('data-gap-clear')==='1') gapFilter=null;
    else {var f=b.getAttribute('data-gap-filter'); gapFilter=gapFilter===f?null:f;}
    updateGapsUI();
  });
  var gapSubjEl=document.getElementById('p2-gapsubj');
  if(gapSubjEl) gapSubjEl.addEventListener('click',function(ev){
    var ca=ev.target.closest('[data-gap-clear-all]');
    if(ca){clearConfirm=clearConfirm==='*'?'':'*'; updateGapsUI(); return;}
    var cb=ev.target.closest('[data-gap-clear-subject]');
    if(cb){var cs=cb.getAttribute('data-gap-clear-subject'); clearConfirm=clearConfirm===cs?'':cs; updateGapsUI(); return;}
    var b=ev.target.closest('[data-gap-subject]'); if(!b) return;
    var s=b.getAttribute('data-gap-subject'); gapSubject=(!s||gapSubject===s)?null:s; clearConfirm='';
    updateGapsUI();
  });
  var gapConfirmEl=document.getElementById('p2-gapconfirm');
  if(gapConfirmEl) gapConfirmEl.addEventListener('click',function(ev){
    if(ev.target.closest('[data-gap-clear-yes]')){if(gapSubject) clearSubjectStuck(gapSubject); else if(clearConfirm==='*') clearAllStuck(); return;}
    if(ev.target.closest('[data-gap-clear-no]')){clearConfirm=''; updateGapsUI();}
  });
  var drillStartEl=document.getElementById('p2-drill-start');
  if(drillStartEl) drillStartEl.addEventListener('click',function(){
    if(!drillOn&&stuckCount()===0){setDrillMsg('还没有卡点：先开讲一条，在「我先讲」里点「还卡住，再看一遍」。'); return;}
    drillOn=!drillOn; if(!drillOn){stopChain(); chainSummary=''; filledIds={}; todayNotice='';}
    if(drillOn){search.value=''; onlyMiss.checked=false; window.setFilter('全部');}
    updateGapsUI();
  });
  var drillChainEl=document.getElementById('p2-drill-chain');
  if(drillChainEl) drillChainEl.addEventListener('click',function(){beginChain('recent',0);});
  var chainResumeEl=document.getElementById('p2-chain-resume');
  if(chainResumeEl) chainResumeEl.addEventListener('click',function(){resumeChain();});
  function setDrillMsg(t){var di=document.getElementById('p2-drillinfo'); if(di) di.textContent=t;}
  function updateProgress(){
    var ok=countMarks('ok'), stuck=countMarks('stuck');
    progressEl.textContent='自测记录：已讲出 '+ok+' · 还卡住 '+stuck+' · 未讲 '+(rows.length-ok-stuck);
    if(lvProgressEl){
      var tot={}, pass={};
      rows.forEach(function(r){var lv=r.getAttribute('data-level'); tot[lv]=(tot[lv]||0)+1; if(marks[r.id]==='ok') pass[lv]=(pass[lv]||0)+1;});
      lvProgressEl.textContent='分层进度：'+['必掌握','掌握','了解'].map(function(lv){return lv+' '+(pass[lv]||0)+' / '+(tot[lv]||0);}).join(' · ');
    }
    var tp=document.getElementById('p2-talk-progress'); if(tp) tp.textContent='已讲出 '+ok+' / '+rows.length;
    renderTodayLog();
    updateGapsUI();
    renderOverview();
  }
  function rubricItems(){return [].slice.call(document.querySelectorAll('#p2-rubric-items [data-rubric-item]'));}
  function updateRubric(){
    var items=rubricItems(); var done=items.filter(function(x){return x.checked;}).length;
    var scoreEl=document.getElementById('p2-rubric-score'); if(scoreEl) scoreEl.textContent=done+' / '+items.length+(items.length>0&&done===items.length?' · 达标':'');
    var btn=document.getElementById('p2-mark-ok'); if(btn) btn.disabled=items.length>0&&done<items.length;
    var hbtn=document.getElementById('p2-mark-hard'); if(hbtn) hbtn.disabled=items.length>0&&done<items.length;
    var tip=document.getElementById('p2-rubric-tip'); if(tip) tip.textContent=(items.length>0&&done===items.length)?'三条达标：流畅就点「我讲清楚了」；讲出来了但磕绊，点「讲得磕绊，明天再练」。':'三条都勾上，「我讲清楚了」才可点；只勾到一部分就先点「还卡住，再看一遍」。';
  }
  var rubricWrap=document.getElementById('p2-rubric-items'); if(rubricWrap) rubricWrap.addEventListener('change',updateRubric);
  function talkText(){
    return [].slice.call(document.querySelectorAll('#p2-talk-script p')).map(function(p){return p.textContent;}).join(String.fromCharCode(10));
  }
  function setTalkTab(name){
    document.querySelectorAll('[data-talk-tab]').forEach(function(b){b.classList.toggle('is-on',b.getAttribute('data-talk-tab')===name);});
    document.getElementById('p2-talk-teach').hidden=name!=='teach';
    document.getElementById('p2-talk-quiz').hidden=name!=='quiz';
  }
  function showTalk(row){
    if(!row) return;
    talkCur=row;
    var pool=rows.filter(function(r){return !r.hidden;});
    talkPool=pool.indexOf(row)!==-1?pool:rows;
    talkPos=talkPool.indexOf(row); if(talkPos<0) talkPos=0;
    var body=row.querySelector('.p2-elec-body');
    var html=body?body.innerHTML:'';
    document.getElementById('p2-talk-script').innerHTML=html;
    document.getElementById('p2-talk-script2').innerHTML=html;
    var nm=row.querySelector('.p2-mname');
    var name=nm?nm.textContent:'';
    document.getElementById('p2-talk-title').textContent=name;
    document.getElementById('p2-talk-subject').textContent=row.getAttribute('data-msubject');
    var lvEl=document.getElementById('p2-talk-level');
    var lvb=row.querySelector('.p2-lvbadge');
    if(lvEl){lvEl.textContent=lvb?lvb.textContent:row.getAttribute('data-level'); lvEl.className=lvb?lvb.className:('p2-lvbadge p2-lvbadge--'+(LV_CLS[row.getAttribute('data-level')]||'know'));}
    var hintEl=document.getElementById('p2-talk-levelhint');
    var hintSrc=row.querySelector('.p2-lvhint');
    if(hintEl) hintEl.innerHTML=hintSrc?hintSrc.innerHTML:'';
    renderTalkLink(row);
    reviewBanner(row,'');
    document.getElementById('p2-quiz-name').textContent=row.getAttribute('data-msubject')+' · '+name;
    var lv=row.getAttribute('data-level')||'必掌握'; var lq=LEVEL_QUIZ[lv]||LEVEL_QUIZ['必掌握'];
    document.getElementById('p2-quiz-goal').textContent=lq.line;
    document.getElementById('p2-quiz-prompts').innerHTML=lq.prompts.map(function(t){return '<li>'+t+'</li>';}).join('');
    var rt=document.getElementById('p2-rubric-title'); if(rt) rt.textContent=lv+'层 · 达标 '+lq.rubric.length+' 条';
    var ri=document.getElementById('p2-rubric-items'); if(ri) ri.innerHTML=lq.rubric.map(function(t,i){return '<label class="p2-rubric-item"><input type="checkbox" data-rubric-item="1" value="'+i+'"><span>'+t+'</span></label>';}).join('');
    var lastGap=gaps[row.id]; var lastEl=document.getElementById('p2-rubric-last');
    if(lastEl){lastEl.textContent=(lastGap&&lastGap.level)?('上次卡在：'+gapLabelList(lastGap).join(' / ')):''; lastEl.hidden=!(lastGap&&lastGap.level);}
    updateRubric();
    var srcEl=row.querySelector('.p2-essence');
    var src=srcEl?srcEl.getAttribute('data-path-source'):'steps';
    var badge=document.getElementById('p2-talk-source');
    badge.textContent=src==='curated'?'整理主线 · 原卡缺步骤':'原卡步骤 · 教师重组';
    badge.className='p2-ebadge'+(src==='curated'?' p2-ebadge--curated':'');
    document.getElementById('p2-talk-msg').textContent='';
    document.getElementById('p2-talk-quizcard').hidden=false;
    document.getElementById('p2-talk-answer').hidden=true;
    setTalkTab('teach');
    modal.hidden=false; document.body.classList.add('p2-modal-open');
    try{document.getElementById('p2-talk-close').focus();}catch(e){}
  }
  function closeTalk(){
    if(!modal||modal.hidden) return;
    try{if(window.speechSynthesis) window.speechSynthesis.cancel();}catch(e){}
    modal.hidden=true; document.body.classList.remove('p2-modal-open');
  }
  function setTalkMsg(t){document.getElementById('p2-talk-msg').textContent=t;}
  function nextTalk(){
    if(drillChain){
      var list=chainQueue.filter(function(r){return marks[r.id]==='stuck';});
      if(!list.length){var tot=chainTotal; chainSummary='上次连讲完成：'+tot+' / '+tot+' 条卡点已清'; stopChain(); updateGapsUI(); setTalkMsg('卡点已清空，退出卡点连讲。'); return;}
      var idx=list.indexOf(talkCur); var nxt=list[(idx+1)%list.length];
      showTalk(nxt); setTalkTab('quiz'); return;
    }
    if(!talkPool.length) return;
    var n=talkPool.length;
    for(var k=1;k<=n;k++){
      var cand=talkPool[(talkPos+k)%n];
      if(cand!==talkCur && marks[cand.id]!=='ok'){showTalk(cand);return;}
    }
    showTalk(talkPool[(talkPos+1)%n]);
  }
  function findTalk(q){
    var qq=q.trim(); if(!qq) return null;
    var exact=rows.filter(function(r){var nm=r.querySelector('.p2-mname');return nm&&nm.textContent===qq;});
    if(exact.length) return exact[0];
    var low=qq.toLowerCase();
    for(var i=0;i<rows.length;i++){if(rows[i].getAttribute('data-search').indexOf(low)!==-1) return rows[i];}
    return null;
  }
  document.getElementById('p2-talkgo').addEventListener('click',function(){
    var row=findTalk(talkQ.value||'');
    if(!row){talkMsg.textContent='没找到「'+((talkQ.value||'').trim()||'空')+'」——换个知识点名、关键词，或点「随机开讲」。';return;}
    talkMsg.textContent=''; showTalk(row);
  });
  talkQ.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();document.getElementById('p2-talkgo').click();}});
  document.getElementById('p2-talkrandom').addEventListener('click',function(){
    var pool=talkPool.length?talkPool:rows; if(!pool.length) return;
    showTalk(pool[Math.floor(Math.random()*pool.length)]);
  });
  document.getElementById('p2-talk-close').addEventListener('click',closeTalk);
  modal.addEventListener('click',function(ev){
    var tb=ev.target.closest('[data-talk-board]');
    if(tb){var code=tb.getAttribute('data-talk-board'); closeTalk(); window.setBoardFilter(code); return;}
    if(ev.target.closest('[data-talk-close]')) closeTalk();
  });
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!modal.hidden) closeTalk();});
  var zTabs=document.getElementById('p2-zone-tabs');
  if(zTabs){
    zTabs.addEventListener('click',function(ev){var b=ev.target.closest('[data-zone]'); if(b) setZone(b.getAttribute('data-zone'),false);});
    zTabs.addEventListener('keydown',function(ev){
      var b=ev.target.closest('[data-zone]'); if(!b) return;
      var i=ZONES.indexOf(b.getAttribute('data-zone')); if(i<0) return;
      var to=-1;
      if(ev.key==='ArrowLeft') to=(i-1+ZONES.length)%ZONES.length;
      else if(ev.key==='ArrowRight') to=(i+1)%ZONES.length;
      else if(ev.key==='Home') to=0;
      else if(ev.key==='End') to=ZONES.length-1;
      else return;
      ev.preventDefault(); setZone(ZONES[to],true);
    });
  }
  var ovZone=document.getElementById('p2-zone-overview');
  if(ovZone){
    ovZone.addEventListener('click',function(ev){
      var g=ev.target.closest('[data-ov-go]');
      if(g){var t=g.getAttribute('data-ov-go'); setZone(t,false); if(t==='today'){var sc=document.getElementById('p2-selfcheck'); if(sc) sc.open=true;} if(t==='learn'){var q=document.getElementById('p2-talkq'); if(q){try{q.focus();}catch(e){}}} return;}
      var bt=ev.target.closest('[data-ov-boardtop]');
      if(bt){var bv=bt.getAttribute('data-ov-boardtop'); boardTop=bv==='all'?0:(bv==='10'?10:5); renderOverview(); return;}
      var bs=ev.target.closest('[data-ov-board-subj]');
      if(bs){boardSubj=bs.getAttribute('data-ov-board-subj')||''; saveViewState(); renderOverview(); return;}
      var s=ev.target.closest('[data-ov-subject]');
      if(s){var subj=s.getAttribute('data-ov-subject'); if(window.setFilter) window.setFilter(subj); setZone('all'); return;}
      var b=ev.target.closest('[data-ov-board]');
      if(b){if(window.setBoardFilter) window.setBoardFilter(b.getAttribute('data-ov-board')); return;}
      var rv=ev.target.closest('[data-review-open]');
      if(rv){var id=rv.getAttribute('data-review-open'), rr=document.getElementById('m-'+id); if(rr){showTalk(rr); setTalkTab('quiz');} return;}
    });
  }
  document.querySelectorAll('[data-talk-tab]').forEach(function(b){b.addEventListener('click',function(){var name=b.getAttribute('data-talk-tab'); if(name==='quiz'){document.getElementById('p2-talk-quizcard').hidden=false;document.getElementById('p2-talk-answer').hidden=true;} setTalkTab(name);});});
  document.getElementById('p2-talk-toquiz').addEventListener('click',function(){document.getElementById('p2-talk-quizcard').hidden=false;document.getElementById('p2-talk-answer').hidden=true;setTalkTab('quiz');});
  document.getElementById('p2-talk-reveal').addEventListener('click',function(){document.getElementById('p2-talk-quizcard').hidden=true;document.getElementById('p2-talk-answer').hidden=false;});
  function markPassed(grade){
    if(!talkCur) return;
    var btn=document.getElementById(grade==='hard'?'p2-mark-hard':'p2-mark-ok'); if(btn&&btn.disabled) return;
    var row=talkCur, infoBefore=reviewModel().infos[row.id];
    var wasDue=!!(infoBefore&&infoBefore.kind==='scheduled'&&infoBefore.isDue);
    var fillMode=(drillChain&&(chainMode==='today'||chainMode==='bySubject'))?chainMode:todayMode;
    var beforeIds=topForMode(fillMode).map(function(r){return r.id;});
    marks[row.id]='ok'; delete gaps[row.id];
    recordCleared(row,grade==='hard'?'hard':'good');
    var afterTop=topForMode(fillMode);
    var newOnes=afterTop.filter(function(r){return r.id!==row.id&&beforeIds.indexOf(r.id)===-1;});
    filledIds={}; newOnes.forEach(function(r){filledIds[r.id]=1;});
    if(beforeIds.indexOf(row.id)!==-1){
      if(newOnes.length) todayNotice='已从剩余卡点自动补位 '+newOnes.length+' 条：'+newOnes.map(nameOf).join('、');
      else {
        var left=rows.filter(function(r){return marks[r.id]==='stuck';}).length;
        todayNotice=left?('已清 1 条；剩余卡点 '+left+' 条，当前排序下暂无新条目补位。'):'今日先清已清空，暂无更多卡点，明天继续。';
      }
    } else {todayNotice='';}
    if(drillChain&&(chainMode==='today'||chainMode==='bySubject')&&newOnes.length){
      var inQueue={}; chainQueue.forEach(function(r){inQueue[r.id]=1;});
      var added=0; newOnes.forEach(function(r){if(!inQueue[r.id]){chainQueue.push(r); inQueue[r.id]=1; added++;}});
      if(added){chainTotal+=added; persistActiveChain();}
    }
    saveMarks(); saveGaps(); updateProgress();
    var infoAfter=reviewModel().infos[row.id];
    reviewBanner(row,wasDue?(grade==='hard'?'hard':'good'):'');
    var rem=drillChain?chainQueue.filter(function(r){return marks[r.id]==='stuck';}).length:0;
    if(grade==='hard'){
      setTalkMsg((wasDue?'回炉记下了：':'记下了：')+'讲出来了但还有点磕绊，按 +1 天明天再巩固一遍（'+(infoAfter&&infoAfter.due?infoAfter.due:'明天')+'）。'+(drillChain?(rem===0?'这批卡点已清空，点「下一条」收尾。':'还剩 '+rem+' 条，点「下一条」继续。'):'点「下一条」继续。'));
      return;
    }
    if(wasDue&&infoAfter&&infoAfter.kind==='scheduled'){
      setTalkMsg('回炉通过：这条你已讲清楚，下次回炉 +'+infoAfter.iv+' 天（'+infoAfter.due+'）。'+(drillChain?(rem===0?'这批卡点已清空，点「下一条」收尾。':'还剩 '+rem+' 条，点「下一条」继续。'):'点「下一条」继续。'));
      return;
    }
    if(drillChain){
      setTalkMsg(rem===0?'记下了：这批卡点已清空，点「下一条」收尾。':'记下了：这条已讲清楚，还剩 '+rem+' 条，点「下一条」继续。');
    } else setTalkMsg('记下了：这条你已讲清楚。点「下一条」继续。');
  }
  document.getElementById('p2-mark-ok').addEventListener('click',function(){markPassed('good');});
  document.getElementById('p2-mark-hard').addEventListener('click',function(){markPassed('hard');});
  document.getElementById('p2-mark-stuck').addEventListener('click',function(){
    if(!talkCur)return;
    var missing=[]; rubricItems().forEach(function(x,i){if(!x.checked) missing.push(i);});
    gaps[talkCur.id]={level:talkCur.getAttribute('data-level')||'必掌握',missing:missing,at:Date.now()};
    marks[talkCur.id]='stuck'; if(!drillChain) chainSummary=''; filledIds={}; todayNotice=''; unrecordCleared(talkCur.id); saveMarks(); saveGaps(); updateProgress();
    setTalkMsg(missing.length?('记下了：还卡在「'+gapLabelList(gaps[talkCur.id]).join(' / ')+'」，下次优先再讲。'):'记下了：三条都勾了仍不熟，整体再讲一遍。');
  });
  document.getElementById('p2-talk-next').addEventListener('click',nextTalk);
  document.getElementById('p2-talk-read').addEventListener('click',function(){
    try{
      if(!('speechSynthesis' in window)){setTalkMsg('当前浏览器不支持语音朗读，照着文字讲即可。');return;}
      window.speechSynthesis.cancel();
      var u=new SpeechSynthesisUtterance(talkText()); u.lang='zh-CN'; u.rate=0.95;
      u.onend=function(){setTalkMsg('朗读结束。');};
      window.speechSynthesis.speak(u); setTalkMsg('正在朗读…点「停止」可中断。');
    }catch(e){setTalkMsg('朗读启动失败，照着文字讲即可。');}
  });
  document.getElementById('p2-talk-stop').addEventListener('click',function(){try{if(window.speechSynthesis)window.speechSynthesis.cancel();}catch(e){} setTalkMsg('已停止朗读。');});
  document.getElementById('p2-talk-copy').addEventListener('click',function(){
    var text=talkText(); var msg=document.getElementById('p2-talk-msg');
    function fallback(){
      try{
        var ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select(); var ok=document.execCommand('copy'); document.body.removeChild(ta);
        msg.textContent=ok?'已复制讲稿。':'复制失败：请手动选中讲稿文字复制。';
      }catch(e){msg.textContent='复制失败：请手动选中讲稿文字复制。';}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){msg.textContent='已复制讲稿。';},fallback);}
      else fallback();
    }catch(e){fallback();}
  });
  document.getElementById('p2-progress-reset').addEventListener('click',function(){
    if(!window.confirm('清空 825 条自测记录、卡点记录与今日已清流水？')) return;
    marks={}; gaps={}; clearedLog={version:1,days:{}}; drillOn=false; gapFilter=null; gapSubject=null; clearConfirm=''; weekPick=''; chainSummary=''; filledIds={}; todayNotice=''; stopChain(true); saveTodayMode(); saveMarks(); saveGaps(); saveLog(); updateProgress();
  });
  var backupExportEl=document.getElementById('p2-backup-export');
  if(backupExportEl) backupExportEl.addEventListener('click',function(){
    var txt; try{txt=JSON.stringify(buildBackup(),null,2);}catch(e){setBackupMsg('生成备份失败：'+e.message,'err'); return;}
    var ta=document.getElementById('p2-backup-text'); if(ta) ta.value=txt;
    try{
      var blob=new Blob([txt],{type:'application/json'});
      var url=URL.createObjectURL(blob);
      var a=document.createElement('a'); a.href=url; a.download='p209-backup-'+todayKey().replace(/-/g,'')+'.json';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function(){try{URL.revokeObjectURL(url);}catch(e){}},1000);
      setBackupMsg('已生成备份（'+txt.length+' 字符），下载已触发；也可复制下方文本保存。','ok');
    }catch(e){setBackupMsg('已填入下方文本框（浏览器未允许自动下载），请复制保存。','ok');}
  });
  var backupImportEl=document.getElementById('p2-backup-import');
  if(backupImportEl) backupImportEl.addEventListener('click',function(){
    var ta=document.getElementById('p2-backup-text'); var raw=(ta&&ta.value||'').trim();
    if(!raw){setBackupMsg('先把备份 JSON 粘贴到文本框，或点「选备份文件」载入。','err'); return;}
    try{
      var res=applyBackup(JSON.parse(raw));
      setBackupMsg('已导入合并：自测记录 '+res.marks+' 条 · 卡点 '+res.gaps+' 条 · 连讲会话 '+res.sessions+' 个 · 今日流水 '+res.log+' 条'+(res.view?' · 筛选记忆 已恢复':'')+'。','ok');
    }catch(e){setBackupMsg('导入失败：不是有效的 P-209 备份 JSON（'+e.message+'）。','err');}
  });
  var backupFileEl=document.getElementById('p2-backup-file');
  if(backupFileEl) backupFileEl.addEventListener('change',function(){
    var f=this.files&&this.files[0]; if(!f) return;
    var ta=document.getElementById('p2-backup-text');
    try{
      var rd=new FileReader();
      rd.onload=function(){
        var text=String(rd.result||''); if(ta) ta.value=text;
        try{var res=applyBackup(JSON.parse(text.trim())); setBackupMsg('已载入「'+f.name+'」并导入合并：自测记录 '+res.marks+' 条 · 卡点 '+res.gaps+' 条 · 连讲会话 '+res.sessions+' 个 · 今日流水 '+res.log+' 条'+(res.view?' · 筛选记忆 已恢复':'')+'。','ok');}
        catch(e){setBackupMsg('文件已载入文本框，但不是有效的备份 JSON（'+e.message+'）。','err');}
      };
      rd.onerror=function(){setBackupMsg('读取文件失败，请改用粘贴备份 JSON 的方式。','err');};
      rd.readAsText(f,'utf-8');
    }catch(e){setBackupMsg('当前浏览器不支持文件读取，请改用粘贴备份 JSON 的方式。','err');}
  });
  function runSelftest(){
    function dfsText(id){var el=document.getElementById(id); return el?el.textContent:'';}
    var old=JSON.stringify(marks), oldGaps=JSON.stringify(gaps), oldChain=localStorage.getItem(CHAIN_KEY), oldToday=localStorage.getItem(TODAY_KEY), oldLog=localStorage.getItem(LOG_KEY), oldView=localStorage.getItem(VIEW_KEY); var ok=true; var dbg='start'; var target=document.getElementById('m-P206-EXAM-0267')||rows[0];
    try{
      dbg='a1'; showTalk(target);
      dbg='a2'; ok=ok && !modal.hidden && document.querySelectorAll('#p2-talk-script p').length===7 && !!document.querySelector('#p2-talk-script .p2-elecoord');
      dbg='a3'; ok=ok && document.getElementById('p2-talk-level').textContent==='必掌握' && document.getElementById('p2-talk-levelhint').textContent.indexOf('必掌握层：必考核心')!==-1;
      dbg='a4'; ok=ok && document.querySelectorAll('#p2-talk-script p')[6].textContent.indexOf('必须会判断、会写步骤')!==-1;
      dbg='a5'; ok=ok && document.getElementById('p2-quiz-goal').textContent.indexOf('步骤写全')!==-1 && document.querySelectorAll('#p2-quiz-prompts li').length===3;
      dbg='a6'; ok=ok && document.querySelectorAll('#p2-rubric-items [data-rubric-item]').length===3 && document.getElementById('p2-mark-ok').disabled && document.getElementById('p2-rubric-title').textContent.indexOf('必掌握层')!==-1;
      dbg='a7'; setTalkTab('quiz');
      document.getElementById('p2-talk-reveal').click();
      dbg='a8'; ok=ok && !document.getElementById('p2-talk-answer').hidden && document.getElementById('p2-talk-quizcard').hidden && document.getElementById('p2-mark-ok').disabled;
      dbg='a9'; document.getElementById('p2-mark-stuck').click();
      dbg='a10'; ok=ok && marks[target.id]==='stuck' && gaps[target.id] && gaps[target.id].missing.length===3 && document.getElementById('p2-gapstat').textContent.indexOf('还卡住 1 条')!==-1 && document.getElementById('p2-gaplist').textContent.indexOf('本质说清')!==-1;
      dbg='a11'; [].slice.call(document.querySelectorAll('#p2-rubric-items [data-rubric-item]')).forEach(function(b){b.click();});
      dbg='a12'; ok=ok && !document.getElementById('p2-mark-ok').disabled && document.getElementById('p2-rubric-score').textContent.indexOf('3 / 3')!==-1;
      dbg='a13'; document.getElementById('p2-mark-ok').click();
      dbg='a14'; ok=ok && marks[target.id]==='ok' && !gaps[target.id] && progressEl.textContent.indexOf('已讲出 1')!==-1 && document.getElementById('p2-gapstat').textContent==='暂无卡点记录' && todayCleared().length===1 && todayCleared()[0].id===target.id && dfsText('p2-todaylog').indexOf('今日已清 1 条')!==-1 && dfsText('p2-todaylog').indexOf('交集运算')!==-1 && dfsText('p2-todaylog').indexOf('近 7 天 1 条')!==-1;
      dbg='a15'; ok=ok && document.getElementById('p2-lvprogress').textContent.indexOf('必掌握 1 / 572')!==-1;
      if(!ok) throw new Error('at a15');
      dbg='a16'; nextTalk(); ok=ok && talkCur!==target;
      dbg='a17'; closeTalk(); ok=ok && modal.hidden;
      dbg='a18'; document.querySelector('[data-lvfilter="了解"]').click();
      ok=ok && rows.filter(function(r){return !r.hidden;}).length===12 && stat.textContent.indexOf('显示 12 / 825')!==-1;
      dbg='a19'; document.querySelector('[data-lvfilter="掌握"]').click();
      ok=ok && rows.filter(function(r){return !r.hidden;}).length===16 && stat.textContent.indexOf('显示 16 / 825')!==-1;
      dbg='a20'; document.querySelector('[data-lvfilter="必掌握"]').click();
      ok=ok && rows.filter(function(r){return !r.hidden;}).length===48 && stat.textContent.indexOf('显示 48 / 825')!==-1;
      dbg='a21'; document.querySelector('[data-mfilter="全部"]').click();
      ok=ok && curLv==='必掌握' && rows.filter(function(r){return !r.hidden;}).length===572 && stat.textContent.indexOf('显示 572 / 825')!==-1;
      dbg='a22'; document.querySelector('[data-lvfilter="全部"]').click();
      ok=ok && rows.filter(function(r){return !r.hidden;}).length===825 && stat.textContent.indexOf('显示 825 / 825')!==-1;
      dbg='a23'; document.querySelector('[data-mfilter="数学"]').click();
      ok=ok && rows.filter(function(r){return !r.hidden;}).length===76 && stat.textContent.indexOf('显示 76 / 825')!==-1;
      dbg='a24'; talkQ.value='万有引力定律'; document.getElementById('p2-talkgo').click();
      dbg='a25'; ok=ok && !modal.hidden && document.getElementById('p2-talk-title').textContent==='万有引力定律' && document.querySelectorAll('#p2-talk-script p').length===7 && !!document.querySelector('#p2-talk-script .p2-elecoord');
      if(!ok) throw new Error('at a25');
      closeTalk();
      var knowRow=document.getElementById('m-P206-EXAM-0444');
      if(knowRow){
        dbg='b1'; showTalk(knowRow);
        ok=ok && document.getElementById('p2-quiz-goal').textContent.indexOf('不要求展开证明')!==-1 && document.querySelectorAll('#p2-rubric-items [data-rubric-item]').length===3 && document.getElementById('p2-mark-ok').disabled;
        setTalkTab('quiz'); document.getElementById('p2-talk-reveal').click();
        dbg='b2'; var kb=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); kb[0].click(); kb[1].click();
        document.getElementById('p2-mark-stuck').click();
        dbg='b3'; ok=ok && marks[knowRow.id]==='stuck' && gaps[knowRow.id] && gaps[knowRow.id].missing.length===1 && gaps[knowRow.id].missing[0]===2 && document.getElementById('p2-gapstat').textContent.indexOf('会辨析')!==-1 && document.getElementById('p2-gaplist').querySelector('[data-gap-open="'+knowRow.id+'"]')!==null;
        if(!ok) throw new Error('at b3');
        closeTalk();
      } else {ok=false; dbg='no-know';}
      dbg='c1'; var ab=document.querySelector('[data-audit-open]');
      if(ab){ab.click(); var ar=document.getElementById('m-'+ab.getAttribute('data-audit-open')); ok=ok && !!ar && !ar.hidden && ar.open && stat.textContent.indexOf('显示 825 / 825')!==-1;}
      else {ok=false; dbg='no-ab';}
      if(!ok) throw new Error('at c1');
      var ds=document.getElementById('p2-drill-start'); var dc=document.getElementById('p2-drill-chain');
      if(ds&&dc){
        dbg='gap-subject-prep'; ok=ok && !!document.querySelector('#p2-gapsubj [data-gap-subject="物理"]') && dfsText('p2-gapsubj').indexOf('全部 1')!==-1 && ds.textContent==='只练卡点 1 条';
        if(!ok) throw new Error('at gap-subject-prep');
        document.querySelector('#p2-gapsubj [data-gap-subject="物理"]').click();
        dbg='gap-subject-on'; ok=ok && gapSubject==='物理' && document.querySelectorAll('#p2-gaplist [data-gap-open]').length===1 && dfsText('p2-gapstat').indexOf('还卡住 1 条（物理）')!==-1 && dfsText('p2-drillinfo').indexOf('（物理）')!==-1;
        if(!ok) throw new Error('at gap-subject-on');
        document.querySelector('#p2-gapsubj [data-gap-subject=""]').click();
        dbg='gap-subject-off'; ok=ok && gapSubject===null && dfsText('p2-gapstat').indexOf('还卡住 1 条 ·')!==-1;
        if(!ok) throw new Error('at gap-subject-off');
        dbg='drill-pre'; ok=ok && !ds.disabled && dfsText('p2-gapstat').indexOf('还卡住 1 条')!==-1 && !!document.querySelector('#p2-gaptop [data-gap-filter="会辨析"]');
        dbg='drill-on'; ds.click();
        dbg='drill-on-check'; ok=ok && drillOn && ds.textContent==='退出卡点训练' && rows.filter(function(r){return !r.hidden;}).length===1 && stat.textContent.indexOf('显示 1 / 825 · 卡点训练')!==-1 && dfsText('p2-drillinfo').indexOf('卡点训练中')!==-1;
        if(!ok) throw new Error('at drill-on-check');
        dbg='filter'; document.querySelector('#p2-gaptop [data-gap-filter="会辨析"]').click();
        dbg='filter-check'; ok=ok && gapFilter==='会辨析' && document.querySelectorAll('#p2-gaplist [data-gap-open]').length===1;
        if(!ok) throw new Error('at filter-check');
        dbg='chain'; dc.click();
        dbg='chain-check'; ok=ok && drillChain && !modal.hidden && talkCur===knowRow && !document.getElementById('p2-talk-quiz').hidden && document.getElementById('p2-rubric-last').textContent.indexOf('上次卡在：')!==-1;
        if(!ok) throw new Error('at chain-check');
        dbg='chain-click'; var kb3=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); kb3[0].click(); kb3[1].click(); kb3[2].click();
        dbg='ok-click'; document.getElementById('p2-mark-ok').click();
        dbg='ok-check'; ok=ok && marks[knowRow.id]==='ok' && !gaps[knowRow.id] && rows.filter(function(r){return !r.hidden;}).length===0 && stat.textContent.indexOf('显示 0 / 825 · 卡点训练')!==-1 && document.getElementById('p2-mempty').textContent.indexOf('卡点已清空')!==-1 && dfsText('p2-drillinfo').indexOf('暂无卡点')!==-1 && dc.disabled;
        if(!ok) throw new Error('at ok-check');
        dbg='exit'; ds.click();
        dbg='exit-check'; ok=ok && !drillOn && rows.filter(function(r){return !r.hidden;}).length===825 && stat.textContent.indexOf('显示 825 / 825')!==-1 && dfsText('p2-gapstat')==='暂无卡点记录';
        if(!ok) throw new Error('at exit-check');
        dbg='close'; closeTalk();
      } else {ok=false; dbg='no-ds';}
      if(ok){
        var bestRow=document.getElementById('m-P206-EXAM-0267'); var midRow=document.getElementById('m-P206-EXAM-0475'); var extraRow=document.getElementById('m-P206-EXAM-0280');
        if(bestRow&&midRow&&extraRow){
          dbg='today-prep';
          showTalk(extraRow); setTalkTab('quiz'); document.getElementById('p2-mark-stuck').click(); closeTalk();
          showTalk(midRow); setTalkTab('quiz'); document.getElementById('p2-mark-stuck').click(); closeTalk();
          showTalk(knowRow); setTalkTab('quiz'); document.getElementById('p2-mark-stuck').click(); closeTalk();
          showTalk(bestRow); setTalkTab('quiz'); document.getElementById('p2-mark-stuck').click(); closeTalk();
          dbg='today-render';
          var tEl=document.getElementById('p2-today3');
          var tBtns=tEl?[].slice.call(tEl.querySelectorAll('[data-today-open]')):[];
          ok=ok && todayCleared().length===0 && !tEl.hidden && tBtns.length===3 && tBtns[0].getAttribute('data-today-open')===bestRow.id && tBtns[1].getAttribute('data-today-open')===extraRow.id && tBtns[2].getAttribute('data-today-open')===midRow.id && tEl.textContent.indexOf('今日先清 3 条')!==-1 && dfsText('p2-chainprog').indexOf('待清 4 条')!==-1;
          if(!ok) throw new Error('at today-render');
          dbg='today-gap-subject'; var gsb=document.querySelector('#p2-gapsubj [data-gap-subject="数学"]'); if(!gsb) throw new Error('no gap-subject-math'); gsb.click();
          ok=ok && gapSubject==='数学' && document.querySelectorAll('#p2-gaplist [data-gap-open]').length===2 && dfsText('p2-gapstat').indexOf('还卡住 2 条（数学）')!==-1 && dfsText('p2-gapsubj').indexOf('物理 2')!==-1;
          if(!ok) throw new Error('at today-gap-subject');
          document.querySelector('#p2-gapsubj [data-gap-subject=""]').click();
          ok=ok && gapSubject===null && document.querySelectorAll('#p2-gaplist [data-gap-open]').length===4;
          if(!ok) throw new Error('at today-gap-subject-off');
          dbg='today-subject-mode'; var byBtn=tEl.querySelector('[data-today-mode="bySubject"]'); if(!byBtn) throw new Error('no bySubject'); byBtn.click();
          var tBtns2=[].slice.call(tEl.querySelectorAll('[data-today-open]'));
          ok=ok && todayMode==='bySubject' && localStorage.getItem(TODAY_KEY)==='bySubject' && tEl.textContent.indexOf('今日按科先清 2 科')!==-1 && tBtns2.length===2 && tEl.textContent.indexOf('按科连讲这 2 条')!==-1 && tEl.textContent.indexOf('数学')!==-1 && tEl.textContent.indexOf('物理')!==-1 && !!tEl.querySelector('[data-today-mode="bySubject"].is-on');
          if(!ok) throw new Error('at today-subject-mode');
          var topBtn=tEl.querySelector('[data-today-mode="top3"]'); topBtn.click();
          ok=ok && todayMode==='top3' && tEl.textContent.indexOf('今日先清 3 条')!==-1;
          if(!ok) throw new Error('at today-subject-back');
          dbg='today-chain'; var tc=document.getElementById('p2-today-chain'); if(!tc) throw new Error('no today-chain'); tc.click();
          dbg='today-chain-check'; ok=ok && drillChain && talkCur===bestRow && !document.getElementById('p2-talk-quiz').hidden && dfsText('p2-chainprog').indexOf('已清 0 / 3 条 · 还剩 3 条')!==-1 && !!localStorage.getItem(CHAIN_KEY);
          if(!ok) throw new Error('at today-chain-check');
          dbg='today-clear1'; var b1=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); b1[0].click(); b1[1].click(); b1[2].click(); document.getElementById('p2-mark-ok').click();
          ok=ok && marks[bestRow.id]==='ok' && todayCleared().length===1 && todayCleared()[0].id===bestRow.id && dfsText('p2-todaylog').indexOf('今日已清 1 条')!==-1 && dfsText('p2-chainprog').indexOf('已清 1 / 4 条 · 还剩 3 条')!==-1 && !!tEl.querySelector('.p2-todaynew') && tEl.querySelector('.p2-todaynew').textContent==='新补位' && dfsText('p2-todaynotice').indexOf('自动补位 1 条')!==-1 && dfsText('p2-todaynotice').indexOf('火箭的质量比')!==-1 && tEl.querySelectorAll('[data-today-open]').length===3 && tEl.querySelectorAll('[data-today-open]')[2].getAttribute('data-today-open')===knowRow.id;
          if(!ok) throw new Error('at today-clear1');
          dbg='today-sessions';
          var pc=JSON.parse(localStorage.getItem(CHAIN_KEY)||'null');
          ok=ok && pc && pc.version===2 && pc.sessions && pc.sessions.today && pc.sessions.today.ids.length===4 && pc.sessions.today.total===4 && pc.sessions.today.mode==='today';
          if(!ok) throw new Error('at today-sessions');
          dbg='today-subject-chain'; todayMode='bySubject'; saveTodayMode(); updateGapsUI(); var tc2=document.getElementById('p2-today-chain'); if(!tc2) throw new Error('no today-chain-subject'); tc2.click();
          ok=ok && drillChain && chainMode==='bySubject' && talkCur===extraRow && dfsText('p2-chainprog').indexOf('已清 0 / 2 条 · 还剩 2 条')!==-1;
          if(!ok) throw new Error('at today-subject-chain');
          dbg='today-two-sessions';
          pc=JSON.parse(localStorage.getItem(CHAIN_KEY)||'null');
          ok=ok && pc && pc.sessions && pc.sessions.today && pc.sessions.today.ids.length===4 && pc.sessions.today.total===4 && pc.sessions.bySubject && pc.sessions.bySubject.ids.length===2 && pc.sessions.bySubject.total===2 && pc.sessions.bySubject.mode==='bySubject';
          if(!ok) throw new Error('at today-two-sessions');
          dbg='today-reload-subject';
          drillChain=false; chainQueue=[]; chainTotal=0; chainMode=''; savedSessions=parseStoredSessions(localStorage.getItem(CHAIN_KEY)); closeTalk(); updateGapsUI();
          var rb=document.getElementById('p2-chain-resume');
          ok=ok && savedSessions.bySubject && savedSessions.today && !!rb && !rb.hidden && !rb.disabled && rb.textContent.indexOf('继续按科清单（剩 2 条）')!==-1 && dfsText('p2-chainprog').indexOf('按科清单未完成：已清 0 / 2 条 · 还剩 2 条，可点「继续按科清单」')!==-1;
          if(!ok) throw new Error('at today-reload-subject');
          dbg='today-reload-top3'; var tb2=tEl.querySelector('[data-today-mode="top3"]'); if(!tb2) throw new Error('no top3-btn'); tb2.click();
          ok=ok && todayMode==='top3' && rb.textContent.indexOf('继续今日清单（剩 3 条）')!==-1 && dfsText('p2-chainprog').indexOf('今日清单未完成：已清 1 / 4 条 · 还剩 3 条，可点「继续今日清单」')!==-1 && tEl.textContent.indexOf('今日先清 3 条')!==-1;
          if(!ok) throw new Error('at today-reload-top3');
          dbg='today-resume-open'; rb.click();
          ok=ok && drillChain && !modal.hidden && talkCur===extraRow && !document.getElementById('p2-talk-quiz').hidden && dfsText('p2-chainprog').indexOf('已清 1 / 4 条 · 还剩 3 条')!==-1 && !document.getElementById('p2-rubric-last').hidden && document.getElementById('p2-rubric-last').textContent.indexOf('上次卡在：')!==-1;
          if(!ok) throw new Error('at today-resume-open');
          dbg='today-clear2'; var b2=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); b2[0].click(); b2[1].click(); b2[2].click(); document.getElementById('p2-mark-ok').click();
          ok=ok && marks[extraRow.id]==='ok' && dfsText('p2-chainprog').indexOf('已清 2 / 4 条 · 还剩 2 条')!==-1;
          if(!ok) throw new Error('at today-clear2');
          document.getElementById('p2-talk-next').click();
          dbg='today-next-mid'; ok=ok && talkCur===midRow && !document.getElementById('p2-talk-quiz').hidden;
          if(!ok) throw new Error('at today-next-mid');
          var b3=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); b3[0].click(); b3[1].click(); b3[2].click(); document.getElementById('p2-mark-ok').click();
          ok=ok && marks[midRow.id]==='ok' && dfsText('p2-chainprog').indexOf('已清 3 / 4 条 · 还剩 1 条')!==-1;
          if(!ok) throw new Error('at today-clear3');
          document.getElementById('p2-talk-next').click();
          dbg='today-next-know'; ok=ok && talkCur===knowRow && !document.getElementById('p2-talk-quiz').hidden;
          if(!ok) throw new Error('at today-next-know');
          var b4=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); b4[0].click(); b4[1].click(); b4[2].click(); document.getElementById('p2-mark-ok').click();
          ok=ok && marks[knowRow.id]==='ok' && todayCleared().length===4 && dfsText('p2-todaylog').indexOf('今日已清 4 条')!==-1 && dfsText('p2-chainprog').indexOf('已清 4 / 4 条 · 还剩 0 条')!==-1;
          if(!ok) throw new Error('at today-clear4');
          dbg='today-finish'; closeTalk(); updateGapsUI(); rb=document.getElementById('p2-chain-resume');
          ok=ok && !!rb && !rb.hidden && !rb.disabled && rb.textContent.indexOf('收尾上次连讲（已清完）')!==-1;
          if(!ok) throw new Error('at today-finish-btn');
          rb.click();
          ok=ok && !drillChain && !savedSessions.today && !savedSessions.bySubject && dfsText('p2-chainprog').indexOf('上次连讲完成：4 / 4 条卡点已清')!==-1 && tEl.hidden && !localStorage.getItem(CHAIN_KEY);
          if(!ok) throw new Error('at today-finish');
          dbg='backup-roundtrip';
          var bk=buildBackup(), sm=buildTodaySummary();
          ok=ok && bk.app==='p209-exam-fusion' && bk.version==='5.1' && bk.marks[bestRow.id]==='ok' && bk.marks[extraRow.id]==='ok' && bk.marks[midRow.id]==='ok' && bk.marks[knowRow.id]==='ok' && bk.clearedLog.days[todayKey()] && bk.clearedLog.days[todayKey()].length===4 && bk.sessions && bk.sessions.sessions && Object.keys(bk.sessions.sessions).length===0 && bk.view && bk.view.version===1 && bk.view.cur===cur && bk.view.curLv===curLv && bk.view.curBoard===curBoard && bk.view.search===(search.value||'') && bk.view.onlyMiss===!!onlyMiss.checked && bk.view.boardSubj===boardSubj;
          if(!ok) throw new Error('at backup-snapshot');
          var mdSm=buildTodaySummaryMarkdown();
          ok=ok && mdSm.indexOf('---\\ntype: p209-今日战报\\ndate: '+todayKey()+'\\n')===0 && mdSm.indexOf('tags: [P-209, 今日战报, 数学, 物理]')!==-1 && mdSm.indexOf('review_due: 0')!==-1 && sm.indexOf('今日已清 4 条')!==-1 && sm.indexOf('交集运算')!==-1 && sm.indexOf('交集运算 · 已清 1 次 / 达标 1 次')!==-1 && sm.indexOf('近 7 天共清 4 条')!==-1 && sm.indexOf('当前还卡住 0 条')!==-1 && sm.indexOf('卡点已清空')!==-1 && mdSm.indexOf('## P-209 今日战报 · '+todayKey())!==-1 && mdSm.indexOf('- 今日已清 4 条：数学 · 交集运算')!==-1 && mdSm.indexOf('- 近 7 天共清 4 条 · 当前还卡住 0 条')!==-1 && mdSm.indexOf('### 近 7 天每日已清')!==-1 && mdSm.indexOf('| 日期 | 星期 | 已清 |')!==-1 && mdSm.indexOf('| '+todayKey()+' | 周三（今天） | 4 |')!==-1 && mdSm.indexOf('卡点已清空，今天可以收工。')!==-1 && !!document.getElementById('p2-todaylog-md') && document.querySelectorAll('#p2-week .p2-weekcol').length===7 && document.querySelectorAll('#p2-week .p2-weekcol.is-today').length===1 && document.querySelectorAll('#p2-week .p2-weekcol[tabindex="0"]').length===1 && document.querySelector('#p2-week .p2-weekcol[tabindex="0"]').getAttribute('data-week-day')===todayKey() && dfsText('p2-weekhint').indexOf('← →')!==-1 && dfsText('p2-weekhist').indexOf(todayKey())!==-1 && !!document.getElementById('p2-todaylog-copy') && document.getElementById('p2-todaylog-text').hidden;
          if(!ok) throw new Error('at week-summary '+JSON.stringify(mdSm));
          dbg='week-pick'; setZone('today',false); var scDet=document.getElementById('p2-selfcheck'); if(scDet) scDet.open=true; document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]').click();
          ok=ok && weekPick===todayKey() && !document.getElementById('p2-weekday').hidden && dfsText('p2-weekday').indexOf('已清 4 条')!==-1 && dfsText('p2-weekday').indexOf('交集运算')!==-1 && dfsText('p2-weekday').indexOf('（今天）')!==-1 && document.querySelectorAll('#p2-week .p2-weekcol.is-on').length===1 && document.querySelector('#p2-week .p2-weekcol.is-on').getAttribute('aria-pressed')==='true';
          if(!ok) throw new Error('at week-pick');
          document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]').click();
          ok=ok && weekPick==='' && document.getElementById('p2-weekday').hidden && document.querySelectorAll('#p2-week .p2-weekcol.is-on').length===0;
          if(!ok) throw new Error('at week-pick-off');
          dbg='week-keys';
          document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]').click();
          var wdNow=weekDays();
          var keyEv=function(el,key){el.dispatchEvent(new KeyboardEvent('keydown',{key:key,bubbles:true,cancelable:true}));};
          keyEv(document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]'),'ArrowLeft');
          ok=ok && weekPick===wdNow[5].key && !document.getElementById('p2-weekday').hidden && dfsText('p2-weekday').indexOf('这天没有清题记录。')!==-1 && document.querySelector('#p2-week .p2-weekcol.is-on').getAttribute('data-week-day')===wdNow[5].key && document.activeElement===document.querySelector('#p2-week [data-week-day="'+wdNow[5].key+'"]') && document.querySelector('#p2-week [data-week-day="'+wdNow[5].key+'"]').getAttribute('tabindex')==='0';
          if(!ok) throw new Error('at week-key-left '+weekPick+' '+JSON.stringify(wdNow[5]));
          keyEv(document.querySelector('#p2-week [data-week-day="'+wdNow[5].key+'"]'),'ArrowRight');
          ok=ok && weekPick===todayKey() && dfsText('p2-weekday').indexOf('已清 4 条')!==-1;
          if(!ok) throw new Error('at week-key-right');
          keyEv(document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]'),'Home');
          ok=ok && weekPick===wdNow[0].key && document.querySelector('#p2-week .p2-weekcol.is-on').getAttribute('data-week-day')===wdNow[0].key;
          if(!ok) throw new Error('at week-key-home');
          keyEv(document.querySelector('#p2-week [data-week-day="'+wdNow[0].key+'"]'),'End');
          ok=ok && weekPick===todayKey() && dfsText('p2-weekday').indexOf('（今天）')!==-1;
          if(!ok) throw new Error('at week-key-end');
          keyEv(document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]'),'Escape');
          ok=ok && weekPick==='' && document.getElementById('p2-weekday').hidden && document.querySelectorAll('#p2-week .p2-weekcol.is-on').length===0 && document.querySelectorAll('#p2-week .p2-weekcol[tabindex="0"]').length===1 && document.activeElement===document.querySelector('#p2-week [data-week-day="'+todayKey()+'"]');
          if(!ok) throw new Error('at week-key-esc');
          marks={}; gaps={}; clearedLog={version:1,days:{}}; savedSessions={}; saveMarks(); saveGaps(); saveLog(); saveChainSessions(); localStorage.removeItem(VIEW_KEY); updateProgress();
          ok=ok && marks[bestRow.id]!=='ok' && todayCleared().length===0 && !localStorage.getItem(VIEW_KEY) && dfsText('p2-todaylog').indexOf('今日已清 0 条')!==-1 && document.querySelectorAll('#p2-week .p2-weekcol').length===7 && document.querySelector('#p2-week .p2-weekcol.is-today b').textContent==='0';
          if(!ok) throw new Error('at backup-wipe');
          var bta=document.getElementById('p2-backup-text'); if(!bta) throw new Error('no backup-text');
          bta.value=JSON.stringify(bk); document.getElementById('p2-backup-import').click();
          var vAfter=JSON.parse(localStorage.getItem(VIEW_KEY)||'null');
          ok=ok && marks[bestRow.id]==='ok' && marks[extraRow.id]==='ok' && marks[midRow.id]==='ok' && marks[knowRow.id]==='ok' && todayCleared().length===4 && dfsText('p2-backup-msg').indexOf('已导入合并')!==-1 && dfsText('p2-backup-msg').indexOf('今日流水 4 条')!==-1 && dfsText('p2-backup-msg').indexOf('筛选记忆 已恢复')!==-1 && vAfter && vAfter.cur===bk.view.cur && vAfter.curLv===bk.view.curLv && vAfter.curBoard===bk.view.curBoard && vAfter.search===bk.view.search && vAfter.onlyMiss===bk.view.onlyMiss && vAfter.boardSubj===bk.view.boardSubj && dfsText('p2-todaylog').indexOf('今日已清 4 条')!==-1 && dfsText('p2-todaylog').indexOf('近 7 天 4 条')!==-1 && dfsText('p2-progress').indexOf('已讲出 4')!==-1;
          if(!ok) throw new Error('at backup-import '+dfsText('p2-backup-msg')+' | '+JSON.stringify(vAfter));
          dbg='clear-subject-prep';
          [bestRow, extraRow, midRow].forEach(function(rr){showTalk(rr); setTalkTab('quiz'); document.getElementById('p2-talk-reveal').click(); document.getElementById('p2-mark-stuck').click(); closeTalk();});
          ok=ok && marks[bestRow.id]==='stuck' && marks[extraRow.id]==='stuck' && marks[midRow.id]==='stuck' && marks[knowRow.id]==='ok' && stuckCount('数学')===2 && stuckCount('物理')===1 && todayCleared().length===1;
          if(!ok) throw new Error('at clear-subject-prep '+marks[bestRow.id]+marks[extraRow.id]+marks[midRow.id]+marks[knowRow.id]+' '+todayCleared().length);
          dbg='clear-subject-arm'; document.querySelector('#p2-gapsubj [data-gap-subject="数学"]').click();
          ok=ok && gapSubject==='数学' && document.querySelectorAll('#p2-gaplist [data-gap-open]').length===2 && document.getElementById('p2-gapconfirm').hidden && !!document.querySelector('#p2-gapsubj [data-gap-clear-subject="数学"]');
          if(!ok) throw new Error('at clear-subject-filter');
          document.querySelector('#p2-gapsubj [data-gap-clear-subject="数学"]').click();
          ok=ok && clearConfirm==='数学' && gapSubject==='数学' && !document.getElementById('p2-gapconfirm').hidden && dfsText('p2-gapconfirm').indexOf('确认清空「数学」2 条卡点')!==-1 && dfsText('p2-gapconfirm').indexOf('已讲出与今日战报保留')!==-1 && document.querySelector('#p2-gapsubj [data-gap-clear-subject="数学"]').classList.contains('is-armed');
          if(!ok) throw new Error('at clear-subject-arm');
          document.querySelector('#p2-gapconfirm [data-gap-clear-no]').click();
          ok=ok && clearConfirm==='' && document.getElementById('p2-gapconfirm').hidden && gapSubject==='数学' && stuckCount('数学')===2;
          if(!ok) throw new Error('at clear-subject-cancel');
          document.querySelector('#p2-gapsubj [data-gap-clear-subject="数学"]').click();
          document.querySelector('#p2-gapconfirm [data-gap-clear-yes]').click();
          ok=ok && gapSubject===null && clearConfirm==='' && marks[bestRow.id]===undefined && marks[extraRow.id]===undefined && marks[midRow.id]==='stuck' && gaps[bestRow.id]===undefined && gaps[extraRow.id]===undefined && stuckCount()===1 && stuckCount('数学')===0 && dfsText('p2-gapstat').indexOf('还卡住 1 条')!==-1 && dfsText('p2-gapmsg').indexOf('已清空「数学」2 条卡点')!==-1 && !document.getElementById('p2-gapmsg').hidden && dfsText('p2-progress').indexOf('已讲出 1 · 还卡住 1')!==-1 && todayCleared().length===1 && !document.querySelector('#p2-gapsubj [data-gap-clear-subject]') && document.getElementById('p2-gapconfirm').hidden;
          if(!ok) throw new Error('at clear-subject-done '+dfsText('p2-gapstat')+' | '+dfsText('p2-progress')+' | '+todayCleared().length);
          document.querySelector('#p2-gapsubj [data-gap-subject="物理"]').click();
          ok=ok && dfsText('p2-gapstat').indexOf('还卡住 1 条（物理）')!==-1 && !!document.querySelector('#p2-gapsubj [data-gap-clear-subject="物理"]') && document.getElementById('p2-gapmsg').hidden;
          if(!ok) throw new Error('at clear-subject-msg-clear');
          document.querySelector('#p2-gapsubj [data-gap-subject=""]').click();
          ok=ok && gapSubject===null && dfsText('p2-gapstat').indexOf('还卡住 1 条')!==-1;
          if(!ok) throw new Error('at clear-subject-back');
          dbg='clear-all-arm';
          var cAll=document.querySelector('#p2-gapsubj [data-gap-clear-all]');
          ok=ok && !!cAll && cAll.textContent==='清空全部卡点' && !document.querySelector('#p2-gapsubj [data-gap-clear-subject]');
          if(!ok) throw new Error('at clear-all-btn');
          cAll.click();
          ok=ok && clearConfirm==='*' && !document.getElementById('p2-gapconfirm').hidden && dfsText('p2-gapconfirm').indexOf('确认清空全部 1 条卡点？')!==-1 && dfsText('p2-gapconfirm').indexOf('已讲出、自测记录与今日战报保留')!==-1 && document.querySelector('#p2-gapsubj [data-gap-clear-all]').classList.contains('is-armed') && document.getElementById('p2-gapmsg').hidden;
          if(!ok) throw new Error('at clear-all-arm '+clearConfirm);
          document.querySelector('#p2-gapconfirm [data-gap-clear-no]').click();
          ok=ok && clearConfirm==='' && document.getElementById('p2-gapconfirm').hidden && stuckCount()===1 && marks[midRow.id]==='stuck';
          if(!ok) throw new Error('at clear-all-cancel');
          document.querySelector('#p2-gapsubj [data-gap-clear-all]').click();
          document.querySelector('#p2-gapconfirm [data-gap-clear-yes]').click();
          ok=ok && clearConfirm==='' && gapSubject===null && marks[midRow.id]===undefined && gaps[midRow.id]===undefined && marks[knowRow.id]==='ok' && stuckCount()===0 && dfsText('p2-gapstat').indexOf('暂无卡点记录')!==-1 && dfsText('p2-gapmsg').indexOf('已清空全部 1 条卡点；已讲出 1 条、今日战报 1 条保留。')!==-1 && !document.getElementById('p2-gapmsg').hidden && dfsText('p2-progress').indexOf('已讲出 1 · 还卡住 0')!==-1 && todayCleared().length===1 && dfsText('p2-todaylog').indexOf('今日已清 1 条')!==-1 && !document.querySelector('#p2-gapsubj [data-gap-clear-all]') && !document.querySelector('#p2-gapsubj [data-gap-clear-subject]') && document.getElementById('p2-gapconfirm').hidden && drillOn===false;
          if(!ok) throw new Error('at clear-all-done '+dfsText('p2-gapstat')+' | '+dfsText('p2-gapmsg')+' | '+dfsText('p2-progress'));
          dbg='zone-layout';
          setZone('overview',false);
          ok=ok && zone==='overview' && !document.getElementById('p2-zone-overview').hidden && document.getElementById('p2-zone-today').hidden && document.getElementById('p2-ztab-overview').getAttribute('aria-selected')==='true' && document.getElementById('p2-ztab-today').getAttribute('tabindex')==='-1' && dfsText('p2-ov-ok')==='1' && dfsText('p2-ov-stuck')==='0' && dfsText('p2-ov-today')==='1' && dfsText('p2-ov-due')==='0';
          if(!ok) throw new Error('at zone-layout '+zone+' '+dfsText('p2-ov-ok'));
          dbg='zone-keys';
          setZone('overview',true);
          keyEv(document.getElementById('p2-ztab-overview'),'ArrowRight');
          ok=ok && zone==='today' && !document.getElementById('p2-zone-today').hidden && document.getElementById('p2-zone-overview').hidden && document.activeElement===document.getElementById('p2-ztab-today') && document.getElementById('p2-ztab-today').getAttribute('aria-selected')==='true';
          if(!ok) throw new Error('at zone-key-right '+zone+' '+document.activeElement.id);
          keyEv(document.getElementById('p2-ztab-today'),'End');
          ok=ok && zone==='audit' && !document.getElementById('p2-zone-audit').hidden;
          if(!ok) throw new Error('at zone-key-end '+zone);
          keyEv(document.getElementById('p2-ztab-audit'),'Home');
          ok=ok && zone==='overview';
          if(!ok) throw new Error('at zone-key-home '+zone);
          keyEv(document.getElementById('p2-ztab-overview'),'ArrowLeft');
          ok=ok && zone==='audit' && document.activeElement===document.getElementById('p2-ztab-audit');
          if(!ok) throw new Error('at zone-key-wrap '+zone);
          setZone('overview',false);
          dbg='review-due';
          var pastA=dateAddKey(todayKey(),-4), pastB=dateAddKey(todayKey(),-3);
          marks[bestRow.id]='ok';
          clearedLog.days[pastA]=[{id:bestRow.id,name:nameOf(bestRow),subject:'数学',level:'必掌握',at:1}];
          clearedLog.days[pastB]=[{id:bestRow.id,name:nameOf(bestRow),subject:'数学',level:'必掌握',at:2}];
          updateProgress();
          var bestEid=String(bestRow.id).replace(/^m-/,'');
          ok=ok && dfsText('p2-ov-ok')==='2' && dfsText('p2-ov-due')==='1' && dfsText('p2-ov-review').indexOf('数学 · 交集运算')!==-1 && dfsText('p2-ov-review').indexOf('今天回炉')!==-1 && !!document.querySelector('#p2-ov-review [data-review-open="'+bestEid+'"]');
          if(!ok) throw new Error('at review-due '+dfsText('p2-ov-due')+' '+dfsText('p2-ov-review').slice(0,160));
          document.querySelector('#p2-ov-review [data-review-open="'+bestEid+'"]').click();
          ok=ok && !modal.hidden && talkCur===bestRow && !document.getElementById('p2-talk-quizcard').hidden && dfsText('p2-talk-link').indexOf('集合、逻辑与数系')!==-1 && dfsText('p2-talk-link').indexOf('同板块 14 条')!==-1 && dfsText('p2-talk-link').indexOf('今天回炉')!==-1 && !!document.querySelector('#p2-talk-link [data-talk-board="SX-B01"]');
          if(!ok) throw new Error('at review-open '+bestRow.id+'|'+nameOf(bestRow)+'|'+cur+'|'+(talkCur?talkCur.id+'|'+nameOf(talkCur):'-')+'|'+dfsText('p2-talk-link').slice(0,160));
          dbg='talk-board-link';
          document.querySelector('#p2-talk-link [data-talk-board="SX-B01"]').click();
          ok=ok && modal.hidden && zone==='all' && cur==='数学' && curBoard==='SX-B01' && !document.getElementById('p2-zone-all').hidden && !document.getElementById('p2-btfilter-clear').hidden && dfsText('p2-btfilter-clear').indexOf('集合、逻辑与数系')!==-1 && dfsText('p2-mstat').indexOf('显示 14 / 825')!==-1 && rows.filter(function(r){return !r.hidden;}).length===14 && rows.filter(function(r){return !r.hidden;}).every(function(r){return r.getAttribute('data-mboard')==='SX-B01' && r.getAttribute('data-msubject')==='数学';});
          if(!ok) throw new Error('at talk-board-link '+zone+' '+cur+' '+curBoard+' '+dfsText('p2-mstat'));
          document.getElementById('p2-btfilter-clear').click();
          ok=ok && curBoard==='' && document.getElementById('p2-btfilter-clear').hidden && dfsText('p2-mstat').indexOf('显示 76 / 825')!==-1;
          if(!ok) throw new Error('at board-clear '+dfsText('p2-mstat'));
          dbg='overview-board';
          setZone('overview',false);
          marks[midRow.id]='stuck'; gaps[midRow.id]={level:midRow.getAttribute('data-level'),missing:[0,1,2],at:Date.now()};
          updateProgress();
          ok=ok && dfsText('p2-ov-stuck')==='1' && dfsText('p2-zbadge-today')==='卡点 1' && dfsText('p2-ov-boards').indexOf('振动与波')!==-1 && dfsText('p2-ov-boards').indexOf('卡 1 / 36')!==-1 && !!document.querySelector('#p2-ov-boards [data-ov-board="WL-B02"]');
          if(!ok) throw new Error('at overview-board '+dfsText('p2-ov-boards').slice(0,200));
          document.querySelector('#p2-ov-boards [data-ov-board="WL-B02"]').click();
          ok=ok && zone==='all' && cur==='物理' && curBoard==='WL-B02' && dfsText('p2-mstat').indexOf('显示 36 / 825')!==-1;
          if(!ok) throw new Error('at overview-board-click '+zone+' '+cur+' '+curBoard+' '+dfsText('p2-mstat'));
          document.getElementById('p2-btfilter-clear').click();
          dbg='overview-subject';
          setZone('overview',false);
          document.querySelector('#p2-ov-subjects [data-ov-subject="数学"]').click();
          ok=ok && zone==='all' && cur==='数学' && curBoard==='' && dfsText('p2-mstat').indexOf('显示 76 / 825')!==-1;
          if(!ok) throw new Error('at overview-subject '+zone+' '+cur+' '+curBoard+' '+dfsText('p2-mstat'));
          dbg='board-panorama';
          setZone('overview',false);
          ok=ok && dfsText('p2-ov-boardsum').indexOf('有卡点 1 / 36 组')!==-1 && document.querySelectorAll('#p2-ov-boards [data-ov-board]').length===1 && dfsText('p2-ov-boards').indexOf('振动与波')!==-1;
          if(!ok) throw new Error('at board-default '+dfsText('p2-ov-boardsum')+' '+document.querySelectorAll('#p2-ov-boards [data-ov-board]').length);
          document.querySelector('#p2-ov-card-boards [data-ov-boardtop="all"]').click();
          ok=ok && boardTop===0 && document.querySelectorAll('#p2-ov-boards [data-ov-board]').length===36 && dfsText('p2-ov-boardsum').indexOf('全部 36 组')!==-1 && document.querySelector('#p2-ov-boards [data-ov-board]').getAttribute('data-ov-board')==='WL-B02' && dfsText('p2-ov-boards').indexOf('卡 1 / 36')!==-1 && document.querySelector('#p2-ov-card-boards [data-ov-boardtop="all"]').getAttribute('aria-pressed')==='true' && !!document.querySelector('#p2-ov-boards [data-ov-board="SX-B01"]') && document.querySelectorAll('#p2-ov-boards .p2-ovboard.is-zero').length===35;
          if(!ok) throw new Error('at board-all '+dfsText('p2-ov-boardsum')+' '+document.querySelectorAll('#p2-ov-boards [data-ov-board]').length);
          dbg='board-subject';
          document.querySelector('#p2-ov-boardsubj [data-ov-board-subj="物理"]').click();
          var phyCount=document.querySelectorAll('#p2-ov-boards [data-ov-board]').length;
          ok=ok && boardSubj==='物理' && phyCount>0 && phyCount<36 && !!document.querySelector('#p2-ov-boards [data-ov-board="WL-B02"]') && !document.querySelector('#p2-ov-boards [data-ov-board="SX-B01"]') && document.querySelector('#p2-ov-boardsubj [data-ov-board-subj="物理"]').getAttribute('aria-pressed')==='true' && dfsText('p2-ov-boardsum').indexOf('物理')!==-1 && dfsText('p2-ov-boardsum').indexOf('全部 物理 '+phyCount+' 组')!==-1;
          if(!ok) throw new Error('at board-subject '+boardSubj+' '+phyCount+' '+dfsText('p2-ov-boardsum'));
          document.querySelector('#p2-ov-boardsubj [data-ov-board-subj=""]').click();
          ok=ok && boardSubj==='' && document.querySelectorAll('#p2-ov-boards [data-ov-board]').length===36 && dfsText('p2-ov-boardsum').indexOf('全部 36 组')!==-1;
          if(!ok) throw new Error('at board-subject-off '+boardSubj+' '+document.querySelectorAll('#p2-ov-boards [data-ov-board]').length);
          document.querySelector('#p2-ov-card-boards [data-ov-boardtop="10"]').click();
          ok=ok && boardTop===10 && document.querySelectorAll('#p2-ov-boards [data-ov-board]').length===1 && document.querySelector('#p2-ov-card-boards [data-ov-boardtop="10"]').getAttribute('aria-pressed')==='true' && dfsText('p2-ov-boardsum').indexOf('Top 10')!==-1;
          if(!ok) throw new Error('at board-10 '+dfsText('p2-ov-boardsum'));
          document.querySelector('#p2-ov-card-boards [data-ov-boardtop="5"]').click();
          ok=ok && boardTop===5 && dfsText('p2-ov-boardsum').indexOf('Top 5')!==-1 && dfsText('p2-ov-due')==='1';
          if(!ok) throw new Error('at board-5 '+dfsText('p2-ov-boardsum'));
          dbg='review-pass';
          document.querySelector('#p2-ov-review [data-review-open="'+bestEid+'"]').click();
          ok=ok && !modal.hidden && talkCur===bestRow && !document.getElementById('p2-review-banner').hidden && dfsText('p2-review-banner').indexOf('今天回炉')!==-1 && dfsText('p2-review-banner').indexOf('已达标 2 次')!==-1 && dfsText('p2-review-banner').indexOf('+3 天')!==-1 && document.getElementById('p2-mark-hard').disabled && document.getElementById('p2-mark-ok').disabled;
          if(!ok) throw new Error('at review-pass-open '+dfsText('p2-review-banner'));
          document.getElementById('p2-talk-reveal').click();
          var rp=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); rp[0].click(); rp[1].click(); rp[2].click();
          ok=ok && !document.getElementById('p2-mark-ok').disabled && !document.getElementById('p2-mark-hard').disabled;
          if(!ok) throw new Error('at review-pass-rubric');
          document.getElementById('p2-mark-ok').click();
          var rpInfo=reviewModel().infos[bestRow.id], rpToday=todayCleared().filter(function(x){return x.id===bestRow.id;});
          ok=ok && rpToday.length===1 && rpToday[0].grade==='good' && rpInfo && rpInfo.kind==='scheduled' && rpInfo.iv===7 && rpInfo.due===dateAddKey(todayKey(),7) && rpInfo.isDue===false && dfsText('p2-ov-due')==='0' && dfsText('p2-talk-msg').indexOf('回炉通过')!==-1 && dfsText('p2-talk-msg').indexOf('+7 天')!==-1 && dfsText('p2-review-banner').indexOf('回炉通过')!==-1 && dfsText('p2-review-banner').indexOf('+7 天')!==-1 && dfsText('p2-ov-review').indexOf('没有到期回炉')!==-1 && dfsText('p2-todaylog').indexOf('已清 3 次 / 达标 3 次')!==-1;
          if(!ok) throw new Error('at review-pass '+rpInfo.iv+' '+rpInfo.due+' '+dfsText('p2-talk-msg')+' | '+dfsText('p2-ov-review').slice(0,160));
          closeTalk();
          dbg='review-hard-prep';
          marks[extraRow.id]='ok';
          clearedLog.days[pastA].push({id:extraRow.id,name:nameOf(extraRow),subject:extraRow.getAttribute('data-msubject')||'未分科',level:extraRow.getAttribute('data-level')||'',at:3,grade:'good'});
          clearedLog.days[pastB].push({id:extraRow.id,name:nameOf(extraRow),subject:extraRow.getAttribute('data-msubject')||'未分科',level:extraRow.getAttribute('data-level')||'',at:4,grade:'good'});
          saveLog(); updateProgress();
          var extraEid=String(extraRow.id).replace(/^m-/,'');
          ok=ok && dfsText('p2-ov-due')==='1' && !!document.querySelector('#p2-ov-review [data-review-open="'+extraEid+'"]') && dfsText('p2-ov-review').indexOf('达标 2 次')!==-1 && dfsText('p2-ov-review').indexOf('磕绊')===-1 && dfsText('p2-ov-review').indexOf('下次 +3 天')!==-1;
          if(!ok) throw new Error('at review-hard-prep '+dfsText('p2-ov-due')+' '+dfsText('p2-ov-review').slice(0,220));
          dbg='review-hard';
          document.querySelector('#p2-ov-review [data-review-open="'+extraEid+'"]').click();
          document.getElementById('p2-talk-reveal').click();
          var hp=document.querySelectorAll('#p2-rubric-items [data-rubric-item]'); hp[0].click(); hp[1].click(); hp[2].click();
          document.getElementById('p2-mark-hard').click();
          var hrInfo=reviewModel().infos[extraRow.id], hrToday=todayCleared().filter(function(x){return x.id===extraRow.id;});
          ok=ok && marks[extraRow.id]==='ok' && hrToday.length===1 && hrToday[0].grade==='hard' && hrInfo && hrInfo.hard===true && hrInfo.iv===1 && hrInfo.due===dateAddKey(todayKey(),1) && hrInfo.isDue===false && hrInfo.goodTimes===2 && dfsText('p2-ov-due')==='0' && dfsText('p2-talk-msg').indexOf('磕绊')!==-1 && dfsText('p2-talk-msg').indexOf('明天')!==-1 && dfsText('p2-review-banner').indexOf('讲得磕绊')!==-1 && dfsText('p2-review-banner').indexOf('+1 天')!==-1 && dfsText('p2-todaylog').indexOf('（磕绊）')!==-1 && dfsText('p2-todaylog').indexOf('已清 3 次 / 达标 2 次')!==-1 && dfsText('p2-ov-review').indexOf('明天')!==-1 && dfsText('p2-ov-review').indexOf('磕绊复练')!==-1 && buildTodaySummaryMarkdown().indexOf('review_due: 0')!==-1 && buildTodaySummaryMarkdown().indexOf('（磕绊）')!==-1;
          if(!ok) throw new Error('at review-hard '+hrInfo.iv+' '+hrInfo.due+' '+dfsText('p2-talk-msg')+' | '+dfsText('p2-review-banner')+' | '+hrToday.length);
          closeTalk();
          dbg='hard-rollover';
          var hdRow=document.getElementById('m-P206-EXAM-0319');
          if(!hdRow) throw new Error('no hard-rollover row');
          var hdA=dateAddKey(todayKey(),-4), hdY=dateAddKey(todayKey(),-1), hdSubj=hdRow.getAttribute('data-msubject')||'未分科', hdLv=hdRow.getAttribute('data-level')||'';
          marks[hdRow.id]='ok';
          clearedLog.days[hdA]=clearedLog.days[hdA]||[];
          clearedLog.days[hdA]=clearedLog.days[hdA].filter(function(x){return x.id!==hdRow.id;});
          clearedLog.days[hdA].push({id:hdRow.id,name:nameOf(hdRow),subject:hdSubj,level:hdLv,at:5,grade:'good'});
          clearedLog.days[hdY]=clearedLog.days[hdY]||[];
          clearedLog.days[hdY]=clearedLog.days[hdY].filter(function(x){return x.id!==hdRow.id;});
          clearedLog.days[hdY].push({id:hdRow.id,name:nameOf(hdRow),subject:hdSubj,level:hdLv,at:6,grade:'hard'});
          saveLog(); updateProgress();
          var hdInfo=reviewModel().infos[hdRow.id], hdEid=String(hdRow.id).replace(/^m-/,'');
          ok=ok && hdInfo && hdInfo.hard===true && hdInfo.iv===1 && hdInfo.isDue===true && hdInfo.due===todayKey() && hdInfo.clearedTimes===2 && hdInfo.goodTimes===1 && dfsText('p2-ov-due')==='1' && !!document.querySelector('#p2-ov-review [data-review-open="'+hdEid+'"]') && dfsText('p2-ov-review').indexOf(nameOf(hdRow))!==-1 && dfsText('p2-ov-review').indexOf('磕绊复练')!==-1;
          if(!ok) throw new Error('at hard-rollover '+JSON.stringify(hdInfo)+' | '+dfsText('p2-ov-review').slice(0,220));
          dbg='view-memory';
          document.querySelector('#p2-ov-boardsubj [data-ov-board-subj="物理"]').click();
          window.setFilter('数学'); search.value='交集'; onlyMiss.checked=false; search.dispatchEvent(new Event('input',{bubbles:true}));
          var vRaw=JSON.parse(localStorage.getItem(VIEW_KEY)||'{}');
          ok=ok && vRaw.cur==='数学' && vRaw.curLv==='全部' && vRaw.curBoard==='' && vRaw.search==='交集' && vRaw.boardSubj==='物理';
          if(!ok) throw new Error('at view-save '+JSON.stringify(vRaw));
          var seen1=rows.filter(function(r){return !r.hidden;}).length;
          cur='英语'; curLv='全部'; curBoard=''; boardSubj='化学'; search.value=''; onlyMiss.checked=false; syncBoardChip(); applyMethods();
          ok=ok && restoreViewState()===true && cur==='数学' && curLv==='全部' && search.value==='交集' && boardSubj==='物理' && rows.filter(function(r){return !r.hidden;}).length===seen1 && rows.filter(function(r){return !r.hidden;}).every(function(r){return r.getAttribute('data-msubject')==='数学' && r.getAttribute('data-search').indexOf('交集')!==-1;});
          if(!ok) throw new Error('at view-restore '+cur+' '+search.value+' '+boardSubj+' '+seen1);
        } else {ok=false; dbg='no-today';}
      }
    }catch(e){ok=false; dbg='err:'+e.message;}
    document.documentElement.setAttribute('data-selftest-step',dbg);
    drillOn=false; drillChain=false; gapFilter=null; gapSubject=null; clearConfirm=''; weekPick=''; curBoard=''; boardTop=5; boardSubj=''; syncBoardChip(); chainQueue=[]; chainTotal=0; chainMode=''; chainSummary=''; filledIds={}; todayNotice=''; savedSessions={};
    if(modal){modal.hidden=true; document.body.classList.remove('p2-modal-open');}
    try{
      if(old==='{}'){localStorage.removeItem(STORE_KEY);marks={};} else {localStorage.setItem(STORE_KEY,old);marks=JSON.parse(old);}
      if(oldGaps==='{}'){localStorage.removeItem(GAP_KEY);gaps={};} else {localStorage.setItem(GAP_KEY,oldGaps);gaps=JSON.parse(oldGaps);}
      todayMode=(oldToday==='bySubject'||oldToday==='top3')?oldToday:'top3';
      if(oldToday===null) localStorage.removeItem(TODAY_KEY); else localStorage.setItem(TODAY_KEY,oldToday);
      if(oldChain===null) localStorage.removeItem(CHAIN_KEY); else localStorage.setItem(CHAIN_KEY,oldChain);
      savedSessions=parseStoredSessions(localStorage.getItem(CHAIN_KEY));
      if(oldLog===null){localStorage.removeItem(LOG_KEY); clearedLog={version:1,days:{}};} else {localStorage.setItem(LOG_KEY,oldLog); clearedLog=JSON.parse(oldLog);}
    }catch(e){}
    var cleanTa=document.getElementById('p2-backup-text'); if(cleanTa) cleanTa.value='';
    var cleanLogTa=document.getElementById('p2-todaylog-text'); if(cleanLogTa){cleanLogTa.hidden=true; cleanLogTa.value='';}
    setBackupMsg('备份含自测记录、卡点、连讲队列与今日流水，只存本机。',null);
    try{search.value=''; onlyMiss.checked=false;}catch(e){}
    window.setFilter('全部'); curBoard=''; boardTop=5; boardSubj=''; syncBoardChip();
    try{if(oldView===null) localStorage.removeItem(VIEW_KEY); else localStorage.setItem(VIEW_KEY,oldView);}catch(e){}
    updateProgress();
    setZone('overview',false);
    document.documentElement.setAttribute('data-selftest',ok?'ok':'fail');
  }
  updateProgress();
  if(location.search.indexOf('selftest=1')!==-1 || location.hash==='#selftest=1'){ setTimeout(runSelftest,30); }
})();
`;

const coverageHtml = (() => {
  const order = ['语文', '数学', '英语', '物理', '化学', '生物', '未分科'];
  const chips = order.map((s) => {
    const b = coverageStats.bySubject[s] || { total: 0, authored: 0, mustTotal: 0, mustAuthored: 0 };
    if (b.authored === b.total) return `<span class="p2-coverchip is-full">${s} ${b.authored}/${b.total} 全覆盖</span>`;
    const must = b.mustTotal ? `<em>必掌握 ${b.mustAuthored}/${b.mustTotal}</em>` : '';
    return `<span class="p2-coverchip is-must">${s} ${b.authored}/${b.total}${must}</span>`;
  }).join('');
  const coverTail = coverageStats.remaining === 0 ? '七科整科覆盖 · 全库无缺口' : `其余 ${coverageStats.remaining} 条掌握/了解/应用/拓展层由后续接力补齐`;
  return `<div class="p2-coverbar" id="p2-coverbar" data-cover-total="${coverageStats.total}" data-cover-authored="${coverageStats.authored}" data-must-total="${coverageStats.mustTotal}" data-must-authored="${coverageStats.mustAuthored}">
      <div class="p2-coverbar-head"><b>名师本质句覆盖</b><span><strong>${coverageStats.authored}</strong> / ${coverageStats.total} 条（${coveragePct.toFixed(1)}%）· 必掌握层 <strong>${coverageStats.mustAuthored} / ${coverageStats.mustTotal}</strong> 全覆盖 · ${coverTail}</span></div>
      <div class="p2-coverbar-track"><i style="width:${coveragePct.toFixed(1)}%"></i></div>
      <div class="p2-coverchips">${chips}</div>
      <div class="p2-coverbar-qual" id="p2-qualbar" data-qual-total="${qualityStats.total}" data-qual-unique="${qualityStats.unique}" data-qual-placeholder="${qualityStats.placeholders}" data-qual-unbalanced="${qualityStats.unbalanced}"><b>名师句质量体检</b><span>全检 <strong>${qualityStats.withCore}</strong> / ${qualityStats.total} · 去重 <strong>${qualityStats.unique}</strong> / ${qualityStats.total} · 引号括号配平 <strong>${qualityStats.total - qualityStats.unbalanced}</strong> / ${qualityStats.total} · 占位 <strong>${qualityStats.placeholders}</strong> · ${qualityStats.minLen}–${qualityStats.maxLen} 字（中位 ${qualityStats.medianLen}，均值 ${qualityStats.avgLen}）</span><span class="p2-qual-review">人工审校 <strong>${qualityReview.summary.factChecked}</strong> 条 · 缺陷 <strong>${qualityReview.summary.defects}</strong></span></div>
    </div>`;
})();

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 应试板块 · 六科作战台（考法 825 五区分层 v5.1）</title>
<meta name="p209-version" content="p209-exam-fusion/v5.1">
<style>${e04Css}</style>
<style>${cssPage}</style>
</head>
<body>
<div class="p2-top"><div class="p2-wrap">
  <header class="p2-head">
    <div>
      <p class="p2-eyebrow">P-209 应试板块 · 第二十九棒「回炉流水 · 板块按科 · 备份带筛选」v5.1 · 离线单文件</p>
      <h1 class="p2-title">应试 · 六科作战台 <span style="font-size:15px;font-weight:500;color:#5ad1e6;vertical-align:middle">考法 825 · 条条讲透 · 开口能讲</span></h1>
      <p class="p2-lead">五区分层作战台：总览四数 → 今日先清 → 开讲·自测 → 全库 825 → 审校·档案。每一条考法都带板块归属（36 个知识板块）、间隔回炉排期（达标 1 / 3 / 7 天，磕绊次日 +1 天）、薄弱板块 Top 5 / Top 10 / 全部 36 组 与筛选记忆，数字全部从本机数据实时派生。</p>
      <details class="p2-headmore"><summary>数据口径与 v4.8 基线说明（点开）</summary><p class="p2-lead">六科同构 · 每科九面卡 + P-206 考法 825 条「直击本质 v4.8」：原卡本义 825 条（逐字取 original.value 完整边界原句，含分号并列的多重边界整句）→ 名师本质句 825 条（全库 825/825 全覆盖；七科整科覆盖：语文 46/46、数学 76/76、英语 68/68、物理 363/363（必掌握 255/255）、化学 15/15、生物 251/251（必掌握 169/169）、未分科 6/6；编者据原卡提炼）→ 质量体检 825/825（去重 825、引号括号全配平、占位 0、33–129 字、中位 62 字、均值 64.9 字）→ 质量审校 244 条逐条通过（超 100 字长句 19 + 措辞变体 15 + 数值/定义抽查 10 + 第二批扩面 20 + 第三批扩面 20 + 第四批扩面 20 + 第五批扩面 20 + 第六批扩面 20 + 第七批扩面 20 + 第八批扩面 20 + 第九批扩面 20：数学三角函数/对数 10 + 物理力与圆周运动 10 + 第十批扩面 20：语文古诗文/语用/写作 10 + 英语听力/七选五/完形/写作 10 + 第十一批扩面 20：化学剩余 5 条全部补完 + 物理力学基础 15 条；0 缺陷）→ 按层级学：必掌握 572 / 掌握 149 / 了解 104 可一键筛选，每张卡写明「层级怎么用」→ 知识坐标 825（在哪儿 / 承上 / 启下 / 边界 / 层级）→ 题面怎么认 → 破题怎么走 → 哪里会丢分 → 母题怎么问 → 口述稿 825 条六段（收束段按层级讲清「这一条要学到什么程度」）/ 我先讲自测（按层级给 3 条达标线 + 3 条勾选 rubric，三条全勾才能点「我讲清楚了」；分层进度按 572/149/104 计数；「还卡住」把卡点细到具体 rubric 条目，写入本机「我的自测卡点」错因训练台：可按科看卡点（全部 / 语文 / 数学 / 英语 / 物理 / 化学 / 生物），按 Top 卡点筛选、只练卡点（按当前科限定）、卡点连讲（按当前科限定）、选科后两步确认「清空该科卡点」（只清该科还卡住标记，已讲出与今日战报保留）、全部视角两步确认「清空全部卡点」（只清全部还卡住标记，已讲出、自测记录与今日战报保留）、今日先清 3 条支持「全局 Top3 / 按科各 1 条」两种模式，清掉一条后自动从剩余卡点补位并在清单标「新补位」＋显示补位提示，新补位条目自动并入正在进行的连讲队列；今日清单与按科清单各自独立保存连讲队列，刷新后按当前模式分别续接，互不覆盖，重讲时显示上次卡在哪几条）；今日战报按本地日期记「今日已清 N 条 · 近 7 天 M 条」，展示近 7 天逐日柱状条（点任意一天柱，柱下展开当天已清明细；键盘 ← → / Home / End 切天、Esc 收起）与可折叠明细（保留 30 天流水），一键「复制今日小结」生成可粘贴的纯文本战报，另可一键「复制 Markdown 小结」带走带近 7 天表格、下一步先清与卡点按科分组的 Markdown 记录（标卡点即撤回该条）；学习档案可一键导出 JSON 备份（自测记录/卡点/连讲会话/今日流水）并可粘贴或选文件「导入合并」恢复；23 条字段编校 + 2 条引号修 + 4 条截断名修；不编题、不补写、不冒充应用已合入</p></details>
    </div>
    <div class="p2-src">阶段包 <code>回执/P-208/stage-pack.example.v0.json</code><br>今日计划 <code>回执/P-201/todayPlan.example.json</code><br>考法方法 <code>content/knowledge/exam-structured/</code></div>
  </header>
  <section class="p2-hero">
    <div class="p2-panel p2-count-panel">
      <h2>距期末考试</h2>
      <div class="p2-bigdays"><strong>${daysLeft === null ? '—' : daysLeft}</strong><span>天</span></div>
      <div class="p2-dates"><b>${escapeHtml(stage.name || '')}</b> · 考试日 ${escapeHtml(examDate)}（估计）<br>窗口 ${escapeHtml(stage.window?.start || '')} → ${escapeHtml(stage.window?.end || '')}<br>基准日 ${BASE_DATE} · 读 P-208 阶段包单一源</div>
      <span class="p2-est">估算 · 待学校通知</span>
    </div>
    <div class="p2-panel">
      <h2>今天先做（P-201 todayPlan 示例）</h2>
      <div id="p2-tasks">${todayItems}</div>
      <div class="p2-task-btns" id="p2-task-btns">
        <button type="button" class="p2-btn p2-btn--primary" id="p2-task-start">开始</button>
        <button type="button" class="p2-btn" id="p2-task-next">换一个</button>
        <button type="button" class="p2-btn p2-btn--ghost" id="p2-task-skip">先不做</button>
        <button type="button" class="p2-btn" id="p2-task-restore" hidden>恢复</button>
      </div>
      <p class="p2-task-note" id="p2-task-note"></p>
    </div>
    <div class="p2-panel">
      <h2>考试范围 / 过关线</h2>
      <div class="p2-scope-list">${scopeChips}</div>
      <div class="p2-stage-meta"><b>过关线</b>：${escapeHtml(stage.passLine?.section?.text || '')}<br><b>每日容量</b>：${escapeHtml(String(stage.budget?.capacityMinPerDay ?? '—'))} 分钟（最小可行 ${escapeHtml(String(stage.budget?.minViableMin ?? '—'))} 分钟）<br><b>口径</b>：范围只来自阶段包配置，不替学生补选科</div>
    </div>
  </section>
</div></div>
<main class="p2-wrap">
  <section class="p2-section" id="p2-sec-subjects">
    <div class="p2-sec-head"><div><h2>六科同构 · 每科最该补的 1 件事</h2><p>同一组件、同一套字段；六科九面共 ${six.summary.filledFaces} 面有据 / ${six.summary.gapFaces} 面缺口（缺口如实留空，不补写）</p></div><span class="p2-tag">数据源：六科九面样板数据 v0.1</span></div>
    <div class="p2-subject-grid">${subjectCards}</div>
  </section>
  <section class="p2-section" id="p2-sec-nine">
    <div class="p2-sec-head"><div><h2>题目九面解剖卡</h2><p>切科查看 · 每面标注来源/缺口 · 缺口面不给假内容</p></div></div>
    <div class="p2-tabs" id="p2-nine-tabs">${nineTabs}</div>
    ${ninePanels}
  </section>
<section class="p2-section" id="p2-sec-methods">
    <div class="p2-sec-head"><div><h2>考法方法库 · 825 条 · 五区作战台</h2><p>先看总览，再清今日卡点；要讲一条去「开讲·自测」，要查全库去「全库 825」，审校与备份在「审校·档案」。五区支持鼠标或 ← → / Home / End 切换。</p></div><span class="p2-tag">v5.1 · 五区分层 · 36 板块互联 · 回炉流水次数＋次日预告 · 板块按科过滤 · 筛选随备份迁移</span></div>
    <div class="p2-zonebar">
      <div class="p2-zone-tabs" id="p2-zone-tabs" role="tablist" aria-label="考法作战台分区">
        <button type="button" role="tab" class="p2-ztab is-on" id="p2-ztab-overview" data-zone="overview" aria-selected="true" aria-controls="p2-zone-overview" tabindex="0"><b>总览</b><span>四数 · 六科 · 薄弱板块 · 回炉</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-today" data-zone="today" aria-selected="false" aria-controls="p2-zone-today" tabindex="-1"><b>今日作战<em class="p2-zcount" id="p2-zbadge-today">卡点 0</em></b><span>先清 · 卡点 · 连讲 · 战报</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-learn" data-zone="learn" aria-selected="false" aria-controls="p2-zone-learn" tabindex="-1"><b>开讲·自测<em class="p2-zcount">825</em></b><span>老师讲 · 我先讲 · 3 条达标线</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-all" data-zone="all" aria-selected="false" aria-controls="p2-zone-all" tabindex="-1"><b>全库 825<em class="p2-zcount">825</em></b><span>筛选 · 层级 · 板块 · 原卡依据</span></button>
        <button type="button" role="tab" class="p2-ztab" id="p2-ztab-audit" data-zone="audit" aria-selected="false" aria-controls="p2-zone-audit" tabindex="-1"><b>审校·档案<em class="p2-zcount">244</em></b><span>244 条审校 · 备份恢复</span></button>
      </div>
      <div class="p2-zonehint" id="p2-zonehint">当前分区：总览 · ← → / Home / End 切区</div>
    </div>
    <section class="p2-zone" id="p2-zone-overview" role="tabpanel" aria-labelledby="p2-ztab-overview" data-zone-panel="overview">
      <div class="p2-ov">
        <div class="p2-ov-start" id="p2-ov-start">
          <span class="p2-ov-startlabel">从哪开始</span>
          <button type="button" class="p2-ovbtn p2-ovbtn--primary" data-ov-go="today">今日先清 <em id="p2-ov-start-today">0</em></button>
          <button type="button" class="p2-ovbtn" data-ov-go="learn">开讲一条</button>
          <button type="button" class="p2-ovbtn" data-ov-go="all">全库 825</button>
          <button type="button" class="p2-ovbtn" data-ov-go="audit">审校 244 条</button>
        </div>
        <div class="p2-ov-kpis">
          <div class="p2-ovkpi p2-ovkpi--ok"><b>已讲出</b><strong id="p2-ov-ok">0</strong><span>/ 825 · 开口讲清楚</span></div>
          <div class="p2-ovkpi p2-ovkpi--stuck"><b>还卡住</b><strong id="p2-ov-stuck">0</strong><span id="p2-ov-stuck-sub">暂无卡点 · 保持</span></div>
          <div class="p2-ovkpi"><b>今日已清</b><strong id="p2-ov-today">0</strong><span>条 · 近 7 天 <em id="p2-ov-week">0</em> 条</span></div>
          <div class="p2-ovkpi p2-ovkpi--due"><b>今日回炉</b><strong id="p2-ov-due">0</strong><span>条 · 间隔 1 / 3 / 7 天到期</span></div>
        </div>
        <div class="p2-ov-grid">
          <div class="p2-ovcard" id="p2-ov-card-subjects">
            <div class="p2-ovcard-head"><h3>六科进度分布</h3><span class="p2-ovskey">点一科 → 全库筛选</span></div>
            <div id="p2-ov-subjects"></div>
          </div>
          <div class="p2-ovcard" id="p2-ov-card-boards">
            <div class="p2-ovcard-head"><h3>薄弱板块</h3><div class="p2-ov-boardsbtns" id="p2-ov-boardtop" role="group" aria-label="薄弱板块显示范围"><button type="button" class="p2-obtn is-on" data-ov-boardtop="5" aria-pressed="true">Top 5</button><button type="button" class="p2-obtn" data-ov-boardtop="10" aria-pressed="false">Top 10</button><button type="button" class="p2-obtn" data-ov-boardtop="all" aria-pressed="false">全部 36 组</button></div></div>
            <p class="p2-ovnote" id="p2-ov-boardsum">按卡点数排名 · 点一板块 → 全库筛选</p>
            <div class="p2-ovsubjbar" id="p2-ov-boardsubj" role="group" aria-label="薄弱板块按科过滤"><button type="button" class="p2-obtn is-on" data-ov-board-subj="" aria-pressed="true">全部</button><button type="button" class="p2-obtn" data-ov-board-subj="语文" aria-pressed="false">语文</button><button type="button" class="p2-obtn" data-ov-board-subj="数学" aria-pressed="false">数学</button><button type="button" class="p2-obtn" data-ov-board-subj="英语" aria-pressed="false">英语</button><button type="button" class="p2-obtn" data-ov-board-subj="物理" aria-pressed="false">物理</button><button type="button" class="p2-obtn" data-ov-board-subj="化学" aria-pressed="false">化学</button><button type="button" class="p2-obtn" data-ov-board-subj="生物" aria-pressed="false">生物</button><button type="button" class="p2-obtn" data-ov-board-subj="未分科" aria-pressed="false">未分科</button></div>
            <div id="p2-ov-boards"></div>
          </div>
          <div class="p2-ovcard" id="p2-ov-card-review">
            <div class="p2-ovcard-head"><h3>间隔回炉队列</h3><span class="p2-ovskey">FSRS 思想 · 1 / 3 / 7 天 · 磕绊 +1 天</span></div>
            <p class="p2-ovnote">还卡住的走「今日先清」；已讲出的按达标次数排下一次回炉：首次 +1 天、第二次 +3 天、第三次起 +7 天。到期点「回炉」在弹层先讲一遍：讲清楚按新间隔排下一次、今日回炉数实时刷新；讲出来了但磕绊按 +1 天次日复练（本地流水派生，不引外部库，不冒充完整 FSRS 算法）。</p>
            <div id="p2-ov-review"></div>
          </div>
          <div class="p2-ovcard" id="p2-ov-card-borrow">
            <div class="p2-ovcard-head"><h3>开源借鉴 · 已消化</h3><span class="p2-ovskey">清单在 回执/P-209/开源借鉴/</span></div>
            <ul class="p2-ovborrow" id="p2-ov-borrow">
              <li><b>FSRS / 间隔重复</b>（MIT）→ 回炉间隔 1 / 3 / 7 天，自写轻量调度，不引依赖</li>
              <li><b>WAI-ARIA APG Tabs</b>（W3C）→ 五区分区 tablist + roving tabindex，← → / Home / End 切区</li>
              <li><b>Shneiderman 视觉信息检索箴言</b>（1996）→ 总览 → 筛选 → 按需细节</li>
              <li><b>Obsidian Daily Note 模板</b> → Markdown 战报 YAML frontmatter + 任务清单</li>
              <li><b>Anthropic Skills 规范</b>（Apache-2.0 示例）→ 产出 p209-selfcheck-coach/SKILL.md</li>
              <li><b>高考公开数据集</b>（GAOKAO-Bench 等）→ 只登记为 P-206 / P-402 题源线索，不内嵌版权题</li>
            </ul>
          </div>
        </div>
        <div class="p2-ov-flow" id="p2-ov-flow">
          <span class="p2-ovstep">自测标记</span><i>→</i><span class="p2-ovstep">卡点 / 已讲出（好 · 磕绊）</span><i>→</i><span class="p2-ovstep">今日先清</span><i>→</i><span class="p2-ovstep">今日战报（已清/达标次数）</span><i>→</i><span class="p2-ovstep">间隔回炉 · 未来 7 天预告</span><i>→</i><span class="p2-ovstep">薄弱板块 · 按科过滤</span>
          <span class="p2-ovflowtail">所有数字从本地 marks / gaps / clearedLog（含三档评分 grade）与 825 行板块属性实时派生；筛选条件（含薄弱板块按科）本机记忆并随备份迁移</span>
        </div>
      </div>
    </section>
    <section class="p2-zone" id="p2-zone-today" role="tabpanel" aria-labelledby="p2-ztab-today" data-zone-panel="today" hidden>
      <p class="p2-ovnote" style="margin:2px 0 10px">今日只做三件事：看「今日先清」→ 点一条开讲 → 清掉后战报自动记一笔；卡点、连讲、7 天战报都在这一区。</p>
      <details class="p2-selfcheck" id="p2-selfcheck" open>
        <summary><b>我的自测卡点</b><span id="p2-gapstat" class="p2-gapstat">暂无卡点记录</span></summary>
        <div class="p2-drillbar"><button type="button" class="p2-drillbtn" id="p2-drill-start" aria-pressed="false">只练卡点 0 条</button><button type="button" class="p2-drillbtn" id="p2-drill-chain">卡点连讲</button><button type="button" class="p2-drillbtn p2-drillbtn--resume" id="p2-chain-resume" hidden>继续连讲</button><span class="p2-drillinfo" id="p2-drillinfo">卡点训练：先标记「还卡住」</span><span class="p2-gaptop" id="p2-gaptop"></span></div>
        <div class="p2-gapsubj" id="p2-gapsubj"></div>
        <div class="p2-gapconfirm" id="p2-gapconfirm" hidden></div>
        <div class="p2-gapmsg" id="p2-gapmsg" role="status" hidden></div>
        <div class="p2-chainprog" id="p2-chainprog">连讲进度：暂无卡点</div>
        <div class="p2-todaylog" id="p2-todaylog" data-today-cleared="0" data-week-cleared="0"><b>今日战报</b><span>今日已清 0 条 · 近 7 天 0 条</span><em>清掉一条会记在这里，明天从 0 开始。</em></div>
        <textarea class="p2-backuptext p2-todaylogtext" id="p2-todaylog-text" hidden aria-label="今日小结文本" placeholder="复制受限时，今日小结会出现在这里，可手动复制。"></textarea>
        <div class="p2-today3" id="p2-today3" hidden></div>
        <div class="p2-gaplist" id="p2-gaplist"><p class="p2-gapempty">先讲一条并标记「还卡住」，这里会记下卡在第几条 rubric，并可从卡点直接重讲。</p></div>
      </details>
    </section>
    <section class="p2-zone" id="p2-zone-learn" role="tabpanel" aria-labelledby="p2-ztab-learn" data-zone-panel="learn" hidden>
      <div class="p2-talkbar" id="p2-talkbar">
        <div class="p2-talkintro"><span class="p2-talkbadge">讲</span><div><b>老师即刻开讲</b><p>输入任意考法 / 知识点，点「开讲」：本质、识别、破题、易错、母题，一次讲透；还能合上讲稿自己先讲一遍。</p></div></div>
        <div class="p2-talkcontrols"><input id="p2-talkq" class="p2-talkq" type="search" list="p2-talklist" placeholder="输入知识点：交集运算 / 万有引力定律 / 氧化还原反应…" aria-label="输入考法开讲"><datalist id="p2-talklist">${talkOptions}</datalist><button type="button" class="p2-btn p2-btn--primary" id="p2-talkgo">开讲</button><button type="button" class="p2-btn" id="p2-talkrandom">随机开讲</button></div>
        <div class="p2-talkmeta"><span id="p2-progress">自测记录：已讲出 0 · 还卡住 0 · 未讲 825</span><span id="p2-lvprogress" class="p2-lvprogress">分层进度：必掌握 0 / 572 · 掌握 0 / 149 · 了解 0 / 104</span><span id="p2-talkbar-msg" class="p2-talkerr" role="status"></span><button type="button" id="p2-progress-reset">清空自测记录</button></div>
      </div>
    </section>
    <section class="p2-zone" id="p2-zone-all" role="tabpanel" aria-labelledby="p2-ztab-all" data-zone-panel="all" hidden>
      ${coverageHtml}
      <div class="p2-methods">
        <div class="p2-mkpis"><div class="p2-mkpi"><strong>825</strong><span>全量记录</span></div><div class="p2-mkpi"><strong>${essenceStats.withPath}/825</strong><span>本质讲透（原卡步骤 ${essenceStats.fromSteps} + 整理主线 ${essenceStats.curatedFallback}）</span></div><div class="p2-mkpi"><strong>${meta.stats.slices.total}</strong><span>结构切片（模板段 ${meta.stats.templateParts}）</span></div><div class="p2-mkpi"><strong>${meta.stats.maxSlice.length}</strong><span>最长单块（字）</span></div><div class="p2-mkpi"><strong>0</strong><span>超 120 字</span></div><div class="p2-mkpi"><strong>${meta.stats.stepsMissing * 2 + meta.stats.examplesMissing}</strong><span>缺失占位（步骤 13 / 模板 13 / 示例 192）</span></div></div>
        <div class="p2-mtool"><input id="p2-msearch" class="p2-msearch" type="search" placeholder="搜知识点、卡号、看板号或原文关键词…" aria-label="搜索考法"><div class="p2-mchips">${methodChips}</div><div class="p2-lvchips" id="p2-lvchips"><span class="p2-lvlabel">按层级</span>${levelChips}</div><label class="p2-mcheck"><input id="p2-mmissonly" type="checkbox"><span id="p2-mmiss-label">仅看有缺口</span></label><button type="button" class="p2-bchip" id="p2-btfilter-clear" hidden></button><span class="p2-mstat" id="p2-mstat"></span></div>
        <div class="p2-mbar"><span>点一行展开「老师讲透」＋「老师口述稿」＋六字段原卡依据 · 默认显示数学（与今日任务同科），可切六科、按层级或从总览点板块进入</span><span><button type="button" id="p2-openall">展开全部</button> <button type="button" id="p2-closeall">收起全部</button> <button type="button" id="p2-random">随机抽一条</button></span></div>
        <div id="p2-mempty" class="p2-mempty">没有匹配的记录，换个关键词或取消筛选。</div>
        ${methodRows.join('\n')}
      </div>
    </section>
    <section class="p2-zone" id="p2-zone-audit" role="tabpanel" aria-labelledby="p2-ztab-audit" data-zone-panel="audit" hidden>
      ${qualityReviewHtml}
      <div class="p2-ovcard" id="p2-audit-archive" style="margin-top:12px">
        <div class="p2-ovcard-head"><h3>学习档案备份</h3><span class="p2-ovskey">只存本机 · 不上传</span></div>
        <div class="p2-backupbar" id="p2-backupbar">
          <button type="button" id="p2-backup-export">导出备份</button>
          <button type="button" id="p2-backup-import">导入合并</button>
          <label class="p2-backupfile">选备份文件<input type="file" id="p2-backup-file" accept=".json,application/json" hidden></label>
          <span class="p2-backupmsg" id="p2-backup-msg" role="status">备份含自测记录、卡点、连讲队列与今日流水，只存本机。</span>
        </div>
        <textarea class="p2-backuptext" id="p2-backup-text" aria-label="备份 JSON 文本框" placeholder="点「导出备份」会在这里生成备份 JSON；恢复时把备份 JSON 粘贴到这里，再点「导入合并」。"></textarea>
      </div>
    </section>
  </section>
  <footer class="p2-foot">
    <div>数据来源：<code>回执/P-209/六科九面样板数据-v0.1.json</code>（六科 54 面，有据 ${six.summary.filledFaces} / 缺口 ${six.summary.gapFaces}）· <code>回执/P-208/stage-pack.example.v0.json</code> · <code>回执/P-201/todayPlan.example.json</code> · <code>content/knowledge/exam-structured/</code>（825 条，P-206 正式首棒）。</div>
    <details class="p2-footmore"><summary>边界与口径（点开）</summary><div>边界：本页是 P-209 第二十九棒「回炉流水·板块按科·备份带筛选」v5.1 离线样板（在 v5.0 第二十八棒基础上：① 今日战报与 Markdown 每条显示「已清 N 次 / 达标 N 次」；② 总览回炉队列新增未来 7 天预告，磕绊次日自动回到今天回炉（磕绊复练）；③ 薄弱板块 Top 5 / Top 10 / 全部 36 组支持按科过滤；④ 筛选记忆新增 boardSubj 并随备份 JSON 导出/导入迁移；v5.0 基线：① 回炉闭环（到期条弹层顶部提示「今天回炉」，讲清楚点「我讲清楚了」按达标 1/3/7 天更新下一次到期并实时刷新今日回炉数）；② 三档评分「我讲清楚了 / 讲得磕绊，明天再练 / 还卡住，再看一遍」，磕绊后按 +1 天次日复练，流水新增 grade 字段，战报与 Markdown 标（磕绊）；③ 薄弱板块 Top 5 / Top 10 / 全部 36 组 全景切换；④ 全库筛选（科 + 层级 + 板块 + 搜索 + 仅看缺口）本机记忆、刷新后恢复；⑤ 新增经验 Skill p209-exam-workbench-evolution 与一键工作流 round-gate.mjs；v4.9 基线：① 五区分层信息布局 总览 / 今日作战 / 开讲·自测 / 全库 825 / 审校·档案；② 825 条考法接上 36 个知识板块，薄弱板块榜、板块筛选、弹层同板块联动；③ 间隔回炉 1 / 3 / 7 天；④ 开源借鉴：FSRS 间隔思想、WAI-ARIA APG Tabs、Shneiderman 视觉信息检索箴言、Obsidian Daily Note 模板、Anthropic Skills 规范、高考公开数据集题源线索；⑤ Markdown 战报加 YAML frontmatter 与任务清单。v4.8 基线：原卡本义 825 条逐字取原卡 original.value 完整边界原句（540 条含分号的多重边界已整句还原，原 v3.3 截到分号前）；名师本质句 825 条为编者据原卡定位提炼，不冒充原文，全库 825/825 全覆盖（其中必掌握层 572/572 全覆盖），质量体检 825/825 全检：去重 825、引号括号全配平、无占位、长度 ${qualityStats.minLen}–${qualityStats.maxLen} 字（中位 ${qualityStats.medianLen} 字）；人工事实审校 244 条（超 100 字长句 19 + v3.6 新增措辞变体 15 + 数值/定义抽查 10 + 第二批扩面 20 + 第三批扩面 20：化学公式/定义 10 + 英语语法/方法 10 + 第四批扩面 20：物理电磁学公式/概念 10 + 数学公式/定理/定义 10 + 第五批扩面 20：生物概念/结构 10 + 语文阅读方法 10 + 第六批扩面 20：物理力学概念/规律 10 + 英语阅读方法/语篇 10 + 第七批扩面 20：数学集合/函数/区间 10 + 生物分子/细胞 10 + 第八批扩面 20：数学函数/不等式 10 + 语文阅读与写作 10 + 第九批扩面 20：数学三角函数/对数 10 + 物理力与圆周运动 10 + 第十批扩面 20：语文古诗文/语用/写作 10 + 英语听力/七选五/完形/写作 10 + 第十一批扩面 20：化学剩余 5 条全部补完（0004/0009/0012/0013/0014）+ 物理力学基础 15 条）逐条通过、0 缺陷，其余 581 条为结构全检、未逐条专家复审；按层级学：必掌握 572 / 掌握 149 / 了解 104，可一键筛选，原卡层级为 必掌握/掌握/了解 三档；口述稿 825 条收束段按层级补「学到什么程度」，自测弹层按层级生成 3 条达标线 + 3 条 rubric，三条全勾才可标记已讲出，并带分层进度；标记「还卡住」会记录未勾的 rubric 条目，显示在「我的自测卡点」错因训练台，支持按科看卡点（全部 / 语文 / 数学 / 英语 / 物理 / 化学 / 生物，只练卡点与卡点连讲按当前科限定，选科后两步确认清空该科卡点、全部视角两步确认清空全部卡点并保留已讲出与自测记录）、按 Top 卡点筛选、只练卡点、卡点连讲、今日先清 3 条（全局 Top3 / 按科各 1 条两种模式，必掌握优先 → 缺口多优先 → 最近卡住优先），清掉一条后自动从剩余卡点补位并标「新补位」＋提示补位条目，新补位条目自动并入正在进行的连讲队列，今日清单与按科清单各自独立保存连讲队列、刷新后按当前模式分别续接互不覆盖，重讲时显示上次卡在哪几条；今日战报按本地日期记「今日已清 N 条 · 近 7 天 M 条」并列出今日已清条目，展示近 7 天逐日柱状条（点任意一天柱，柱下展开当天已清明细；键盘 ← → / Home / End 切天、Esc 收起）与可折叠明细（保留 30 天流水），一键「复制今日小结」生成可粘贴的纯文本战报，另可一键「复制 Markdown 小结」生成含近 7 天每日表格、下一步先清、卡点按科分组的 Markdown 学习记录，标「还卡住」会撤回该条；备份与恢复把自测记录、卡点、双会话队列、今日流水与筛选视图（view version 1，含 boardSubj）合成一份 JSON，可下载或复制文本框，并粘贴或选文件「导入合并」，只在本机读写、不上传；知识坐标 825 条逐字取原卡 original.value；21 条误切/丢项 + 2 条引号不配 + 4 条截断名在展示层编校修并逐项核源（共 29 条记录，其中 4 条截断名另计），P-206/P-402 源文件未改待回填），不改应用、不改题库、不代 P-400 准入；题源在隔离区的仍标隔离区；WL-3-4 的两面缺口如实留空；应用合入仍归 P-300/主线；自测记录与卡点只存本机浏览器，不上传。</div></details>
  </footer>
</main>
<div class="p2-modal" id="p2-modal" hidden>
  <div class="p2-modal-backdrop" data-talk-close="1"></div>
  <div class="p2-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="p2-talk-title">
    <header class="p2-modal-head">
      <div><div class="p2-moda-tags"><span id="p2-talk-subject" class="p2-msubject"></span><span id="p2-talk-level" class="p2-lvbadge p2-lvbadge--must"></span><span id="p2-talk-source" class="p2-ebadge"></span></div><h3 id="p2-talk-title"></h3></div>
      <div class="p2-moda-tools"><span id="p2-talk-progress" class="p2-talkprog"></span><button type="button" class="p2-xbtn" id="p2-talk-close" aria-label="关闭">×</button></div>
    </header>
    <p class="p2-tlv" id="p2-talk-levelhint"></p>
    <div class="p2-talklink" id="p2-talk-link"></div>
    <div class="p2-modal-tabs"><button type="button" data-talk-tab="teach" class="is-on">老师讲</button><button type="button" data-talk-tab="quiz">我先讲 · 自测</button></div>
    <div class="p2-reviewbanner" id="p2-review-banner" role="status" hidden></div>
    <div class="p2-talkpane" id="p2-talk-teach">
      <div class="p2-talkscript" id="p2-talk-script"></div>
      <div class="p2-moda-actions"><button type="button" id="p2-talk-read">朗读讲稿</button><button type="button" id="p2-talk-stop">停止朗读</button><button type="button" id="p2-talk-copy">复制讲稿</button><button type="button" class="p2-btn--primary" id="p2-talk-toquiz">我懂了，开始自测</button><span id="p2-talk-msg" class="p2-talkmsg" role="status"></span></div>
    </div>
    <div class="p2-talkpane" id="p2-talk-quiz" hidden>
      <div class="p2-quizcard" id="p2-talk-quizcard">
        <p class="p2-quizhint">合上讲稿，先自己开口讲 30 秒，再对答案。</p>
        <p class="p2-quizname" id="p2-quiz-name"></p>
        <p class="p2-quizgoal" id="p2-quiz-goal"></p>
        <ol class="p2-quizprompts" id="p2-quiz-prompts"><li>本质抓什么？用一句话说清。</li><li>题面出现什么信号，要想到它？</li><li>破题分几步？最容易丢分的是哪几步？</li></ol>
        <button type="button" class="p2-btn--primary" id="p2-talk-reveal">看老师讲透</button>
      </div>
      <div id="p2-talk-answer" hidden>
        <div class="p2-rubric" id="p2-rubric">
          <div class="p2-rubric-head"><b>本层达标线</b><span id="p2-rubric-title"></span><em id="p2-rubric-score">0 / 3</em></div>
          <div class="p2-rubric-items" id="p2-rubric-items"></div>
          <p class="p2-rubric-last" id="p2-rubric-last" hidden></p>
          <p class="p2-rubric-tip" id="p2-rubric-tip">三条都勾上，「我讲清楚了」才可点；只勾到一部分就先点「还卡住，再看一遍」；全勾后讲得磕绊可选「讲得磕绊，明天再练」。</p>
        </div>
        <div class="p2-talkscript" id="p2-talk-script2"></div>
        <div class="p2-markrow"><span>这一条你讲出来了吗？</span><button type="button" class="p2-btn--primary" id="p2-mark-ok">我讲清楚了</button><button type="button" id="p2-mark-hard" class="p2-markhard">讲得磕绊，明天再练</button><button type="button" id="p2-mark-stuck">还卡住，再看一遍</button><button type="button" class="p2-btn--ghost" id="p2-talk-next">下一条 →</button></div>
      </div>
    </div>
  </div>
</div>
<script>${js}</script>
</body>
</html>
`;

const out = path.join(HERE, 'index.html');
fs.writeFileSync(out, html, 'utf8');
fs.writeFileSync(path.join(HERE, 'quality-review-v48.json'), JSON.stringify(qualityReview, null, 2) + '\n', 'utf8');
const sha = crypto.createHash('sha256').update(html).digest('hex');
const report = {
  generatedAt: '2026-12-30',
  version: 'v5.1',
  schema: 'p209-exam-fusion/v5.1',
  review: {
    grades: ['good', 'hard'],
    gradeField: 'clearedLog.days[date][i].grade',
    ladder: [1, 3, 7],
    hardIntervalDays: 1,
    dueRule: 'latestGrade=hard → +1 天；否则按达标日数 1 / 3 / 7 天',
    flow: '今日回炉到期 → 弹层提示 → 我讲清楚了 / 讲得磕绊，明天再练 → 更新下次到期并实时刷新今日回炉数',
    flowCounts: '今日战报与 Markdown 战报每条追加「已清 N 次 / 达标 N 次」；总览回炉队列追加「未来 7 天」预告，昨天磕绊今天自动回到到期队列（磕绊复练）',
    flowRule: 'clearedLabel 从 clearedHistory 取 days.length / goodDays.length；reviewModel.future 按 daysUntil 升序；hard 最后档 +1 天'
  },
  boardPanorama: {
    ranges: ['5', '10', 'all'],
    allGroups: Object.keys(boardRowCounts).length,
    default: '5',
    subjectFilter: ['全部', '语文', '数学', '英语', '物理', '化学', '生物', '未分科'],
    note: '有卡点板块按卡点数→卡点率→必掌握数排名；全部 36 组含未分科 6 条；按科过滤可与 Top 5/Top 10/全部叠加'
  },
  filterMemory: {
    key: 'p209-lecture-view-v1',
    fields: ['cur', 'curLv', 'curBoard', 'search', 'onlyMiss', 'boardSubj'],
    restore: '刷新后恢复；无记忆时仍默认数学 76 条',
    backup: '备份 JSON 新增 view（version 1），导入合并时恢复筛选条件（res.view=1）'
  },
  workflow: {
    skill: 'p209-exam-workbench-evolution',
    gate: '回执/P-209/skills/p209-exam-workbench-evolution/scripts/round-gate.mjs',
    steps: ['读入口与状态', '只读源数据', '改构建器与校验', 'build + check-preview + 守卫 + relay --check', '截图验收、回执与提交']
  },
  layout: {
    zones: ['overview', 'today', 'learn', 'all', 'audit'],
    zoneLabels: { overview: '总览', today: '今日作战', learn: '开讲·自测', all: '全库 825', audit: '审校·档案' },
    defaultZone: 'overview',
    method: '五区 tablist（APG Tabs / roving tabindex）；总览 → 筛选 → 按需细节（Shneiderman）',
    boards: { named: boardNamedCount, total: Object.keys(boardRowCounts).length, rows: boardRowCounts }
  },
  dataLink: ['marks→六科进度/薄弱板块', 'marks+gaps→今日先清', 'clearedLog+marks→1/3/7 天回炉队列 + 未来 7 天预告', 'clearedHistory→今日战报已清/达标次数', 'boardId→薄弱板块榜（可按科过滤）/全库板块筛选', 'view→备份 JSON 迁移（cur/curLv/curBoard/search/onlyMiss/boardSubj）', 'talk 弹层↔同板块考法', 'todayCleared→Markdown 战报 YAML frontmatter'],
  borrow: [
    { name: 'FSRS 间隔重复', repo: 'open-spaced-repetition/fsrs4anki', license: 'MIT', stars: 4176, checkedAt: '2026-12-30', level: 'L3', adopted: '自写 1/3/7 天回炉队列，不引外部库，不冒充完整 FSRS' },
    { name: 'WAI-ARIA APG Tabs', repo: 'w3c/aria-practices', license: 'W3C 文档许可', checkedAt: '2026-12-30', level: 'L3', adopted: '五区 tablist + roving tabindex + ←→/Home/End' },
    { name: 'Shneiderman 视觉信息检索箴言', repo: '1996 IJHCS 论文', license: '学术引用', checkedAt: '2026-12-30', level: 'L2', adopted: '总览 → 缩放筛选 → 按需细节' },
    { name: 'Obsidian Daily Note 模板', repo: '社区模板惯例', license: '社区惯例（未复制模板文件）', checkedAt: '2026-12-30', level: 'L2', adopted: 'Markdown 战报 YAML frontmatter + 任务清单' },
    { name: 'Anthropic Skills 规范', repo: 'anthropics/skills', license: '多数子目录 Apache-2.0', checkedAt: '2026-12-30', level: 'L2', adopted: 'SKILL.md 规范产出 p209-selfcheck-coach 草案' },
    { name: '高考公开数据集（题源线索）', repo: 'OpenLMLab/GAOKAO-Bench 等', license: '见清单逐项', checkedAt: '2026-12-30', level: 'L1', adopted: '只登记为 P-206/P-402 题源线索，不内嵌版权题' }
  ],
  file: '回执/P-209/prototype/v2/index.html',
  bytes: Buffer.byteLength(html),
  sha256: sha,
  baseDate: BASE_DATE,
  examDate,
  daysLeft,
  subjects: six.subjects.map((s) => ({ subject: s.subjectName, section: s.sectionId, filled: s.coverage.filled, gap: s.coverage.gap, methods: countBySubject[s.subjectName] || 0 })),
  examMethods: { total: records.length, missingRows, missingPlaceholders: meta.stats.stepsMissing * 2 + meta.stats.examplesMissing, essence: essenceStats, lecture: lectureStats, curation: curationStats, coverage: coverageStats, quality: qualityStats, qualityReview: { schema: qualityReview.schema, file: qualityReviewFile, summary: qualityReview.summary } },
  sourceHashes: {
    six: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json'))).digest('hex'),
    stage: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, '盘点/项目体系/回执/P-208/stage-pack.example.v0.json'))).digest('hex'),
    today: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, '盘点/项目体系/回执/P-201/todayPlan.example.json'))).digest('hex'),
    p206Meta: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, 'content/knowledge/exam-structured/meta.json'))).digest('hex')
  }
};
fs.writeFileSync(path.join(HERE, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`P-209 v5.1 preview written: bytes=${report.bytes} sha256=${sha} daysLeft=${daysLeft} methods=${records.length} boards=${boardNamedCount} missingRows=${missingRows} essence=${JSON.stringify(essenceStats)} lecture=${JSON.stringify(lectureStats)} curation=${JSON.stringify(curationStats)} coverage=${JSON.stringify(coverageStats)} quality=${JSON.stringify(qualityStats)} review=${JSON.stringify(qualityReview.summary)}`);
const checks = {
  subjects6: (html.match(/class="p2-subject"/g) || []).length === 6,
  methodRows825: (html.match(/<details class="p2-mrow"/g) || []).length === 825,
  articles825: (html.match(/<article class="em-card/g) || []).length === 825,
  missingPlaceholders218: (html.match(/data-missing="1"/g) || []).length === 218,
  essence825: (html.match(/data-essence="1"/g) || []).length === 825,
  essencePath825: essenceStats.withPath === 825 && essenceStats.withEssence === 825 && essenceStats.gap === 0,
  essenceCurated13: essenceStats.curatedFallback === 13 && essenceStats.fromSteps === 812 && (html.match(/data-path-source="curated"/g) || []).length === 13,
  essenceBlocks825: essenceStats.withAngles === 825 && essenceStats.withTraps === 825 && essenceStats.withMothers === 825,
  lecture825: lectureStats.withScript === 825 && lectureStats.paragraphs6 === 825 && lectureStats.gap === 0 && (html.match(/data-lecture-block="1"/g) || []).length === 825,
  coord825: (html.match(/data-coord="1"/g) || []).length === 825 && essenceStats.coordBoundary === 825 && essenceStats.withCoord === 825,
  sourceMeaning825: (html.match(/data-source-core="1"/g) || []).length === 825 && essenceStats.withSourceMeaning === 825 && (html.match(/class="p2-srcore"/g) || []).length === 0 && (html.match(/class="p2-srcquote"/g) || []).length === 825,
  authored: (html.match(/data-author-core="1"/g) || []).length === 825 && essenceStats.authored === 825 && lectureStats.authored === 825,
  coverageAll825: coverageStats.total === 825 && coverageStats.authored === 825 && coverageStats.mustTotal === 572 && coverageStats.mustAuthored === 572 && coverageStats.remaining === 0 && Object.values(coverageStats.bySubject).every((b) => b.authored === b.total && b.mustAuthored === b.mustTotal) && html.includes('data-cover-authored="825"') && html.includes('data-must-authored="572"') && html.includes('全库 825/825 全覆盖') && html.includes('100.0%'),
  quality825: qualityStats.total === 825 && qualityStats.withCore === 825 && qualityStats.unique === 825 && qualityStats.duplicates === 0 && qualityStats.empty === 0 && qualityStats.placeholders === 0 && qualityStats.badEnd === 0 && qualityStats.unbalanced === 0 && qualityStats.minLen === 33 && qualityStats.maxLen === 129 && qualityStats.medianLen === 62 && html.includes('id="p2-qualbar"') && html.includes('data-qual-unique="825"') && html.includes('data-qual-placeholder="0"') && html.includes('data-qual-unbalanced="0"'),
  levelFilter825: coverageStats.byLevel['必掌握']?.total === 572 && coverageStats.byLevel['掌握']?.total === 149 && coverageStats.byLevel['了解']?.total === 104 && (html.match(/data-level="必掌握"/g) || []).length === 572 && (html.match(/data-level="掌握"/g) || []).length === 149 && (html.match(/data-level="了解"/g) || []).length === 104 && (html.match(/class="p2-lvchip( is-on)?"/g) || []).length === 4 && (html.match(/data-level-hint="/g) || []).length === 825,
  levelClosing825: lectureStats.withLevelClosing === 825 && lectureStats.closingByLevel['必掌握'] === 572 && lectureStats.closingByLevel['掌握'] === 149 && lectureStats.closingByLevel['了解'] === 104 && (html.match(/这一条在必掌握层：/g) || []).length === 572 && (html.match(/这一条在掌握层：/g) || []).length === 149 && (html.match(/这一条在了解层：/g) || []).length === 104,
  qualityReview244: qualityReview.summary.priorityChecked === 34 && qualityReview.summary.long === 19 && qualityReview.summary.wordingVariant === 15 && qualityReview.summary.spotChecked === 10 && qualityReview.summary.secondBatch === 20 && qualityReview.summary.thirdBatch === 20 && qualityReview.summary.fourthBatch === 20 && qualityReview.summary.fifthBatch === 20 && qualityReview.summary.sixthBatch === 20 && qualityReview.summary.seventhBatch === 20 && qualityReview.summary.eighthBatch === 20 && qualityReview.summary.ninthBatch === 20 && qualityReview.summary.tenthBatch === 20 && qualityReview.summary.eleventhBatch === 20 && qualityReview.summary.factChecked === 244 && qualityReview.summary.structuralOnly === 581 && qualityReview.summary.defects === 0 && qualityReview.schema === 'p209-quality-review/v11' && qualityReview.records.length === 825 && qualityReview.records.filter((x) => x.factReview === 'priority-checked').length === 34 && qualityReview.records.filter((x) => x.factReview === 'spot-checked').length === 10 && ['second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh'].every((b) => qualityReview.records.filter((x) => x.factReview === b + '-batch-checked').length === 20) && qualityReview.records.filter((x) => x.subject === '化学' && x.factReview !== 'structural-only').length === 15 && qualityReview.records.filter((x) => x.factReview === 'structural-only').length === 581 && (html.match(/data-audit-item="1"/g) || []).length === 244 && (html.match(/data-audit-kind="long"/g) || []).length === 19 && (html.match(/data-audit-kind="variant"/g) || []).length === 15 && (html.match(/data-audit-kind="spot"/g) || []).length === 10 && ['batch2','batch3','batch4','batch5','batch6','batch7','batch8','batch9','batch10','batch11'].every((b) => (html.match(new RegExp('data-audit-kind="' + b + '"', 'g')) || []).length === 20) && html.includes('id="p2-audit"') && html.includes('data-audit-fact="244"') && ['batch2','batch3','batch4','batch5','batch6','batch7','batch8','batch9','batch10','batch11'].every((b) => html.includes('data-audit-' + b + '="20"')) && html.includes('data-audit-defects="0"') && html.includes('data-audit-open="P206-EXAM-0368"') && html.includes('data-audit-open="P206-EXAM-0722"') && html.includes('data-audit-open="P206-EXAM-0803"') && html.includes('data-audit-open="P206-EXAM-0004"') && html.includes('data-audit-open="P206-EXAM-0388"') && html.includes('人工事实审校 <strong>244</strong> 条') && html.includes('发现缺陷 <strong>0</strong>'),
  quizRubric3: Object.values(LEVEL_QUIZ).every((x) => x.line && x.prompts.length === 3 && x.rubric.length === 3) && html.includes('id="p2-quiz-goal"') && html.includes('id="p2-quiz-prompts"') && html.includes('id="p2-rubric"') && html.includes('id="p2-rubric-score"') && html.includes('id="p2-rubric-items"') && html.includes('id="p2-rubric-title"') && html.includes('id="p2-rubric-last"') && html.includes('var LEVEL_QUIZ=') && html.includes('三条都勾上，「我讲清楚了」才可点') && html.includes("lv+'层 · 达标 '"),
  selfCheckUi: html.includes('id="p2-selfcheck"') && html.includes('id="p2-gapstat"') && html.includes('id="p2-gaplist"') && html.includes('p209-lecture-gaps-v1') && html.includes('data-gap-open') && html.includes('上次卡在：') && html.includes('updateGapsUI') && html.includes('我的自测卡点'),
  gapDrillUi: html.includes('id="p2-drill-start"') && html.includes('id="p2-drill-chain"') && html.includes('id="p2-drillinfo"') && html.includes('id="p2-gaptop"') && html.includes('data-gap-filter') && html.includes('var drillOn=false') && html.includes('function syncDrillUI') && html.includes('drillChain=true') && html.includes('卡点训练中'),
  today3Ui: html.includes('id="p2-today3"') && html.includes('id="p2-today-chain"') && html.includes('data-today-open') && html.includes('data-today-mode="top3"') && html.includes('data-today-mode="bySubject"') && html.includes('function sortStuck') && html.includes('function sortStuckBySubject') && html.includes('今日先清 ') && html.includes('今日按科先清 ') && html.includes('按科各 1 条') && html.includes('必掌握优先 → 缺口多优先 → 最近卡住优先') && html.includes('function renderToday3') && html.includes('beginChain(todayMode===\'bySubject\'?\'bySubject\':\'today\',3)') && html.includes('p2-todaynew') && html.includes('自动补位 ') && html.includes('function topForMode'),
  chainProgressUi: html.includes('id="p2-chainprog"') && html.includes('id="p2-chain-resume"') && html.includes('连讲进度：已清 ') && html.includes('未完成：已清 ') && html.includes('上次连讲完成：') && html.includes('var drillOn=false, drillChain=false, gapFilter=null') && html.includes('var CHAIN_KEY=\'p209-lecture-chain-v1\'') && html.includes('function saveChainSessions') && html.includes('function resumeChain') && html.includes('version:2,sessions:') && html.includes('function parseStoredSessions') && html.includes('继续今日清单（剩 ') && html.includes('继续按科清单（剩 ') && html.includes('收尾上次连讲（已清完）') && html.includes('persistActiveChain'),
  talkLevelUi: html.includes('id="p2-talk-level"') && html.includes('id="p2-talk-levelhint"') && html.includes('id="p2-lvprogress"') && html.includes('分层进度：必掌握 0 / 572 · 掌握 0 / 149 · 了解 0 / 104') && html.includes('id="p2-quiz-goal"') && html.includes('id="p2-rubric"') && html.includes('id="p2-selfcheck"'),
  fieldFix: (html.match(/data-field-fix="1"/g) || []).length === 25 && curationStats.fieldFixed === 23 && curationStats.textFixed === 2 && curationStats.nameFixed === 4,
  talkUi: html.includes('id="p2-talkq"') && html.includes('id="p2-modal"') && html.includes('id="p2-talklist"') && (html.match(/<option value=/g) || []).length >= 400,
  nineFaces54: (html.match(/class="p2-face( is-gap)?"/g) || []).length === 54,
  gapFaces2: (html.match(/class="p2-face is-gap"/g) || []).length === 2,
  todayLogUi: html.includes('id="p2-todaylog"') && html.includes('今日战报') && html.includes('近 7 天 ') && html.includes("LOG_KEY='p209-lecture-cleared-v1'") && html.includes('function recordCleared') && html.includes('function unrecordCleared') && html.includes('function renderTodayLog') && html.includes('今日已清 0 条 · 近 7 天 0 条'),
  backupUi: html.includes('id="p2-backup-export"') && html.includes('id="p2-backup-import"') && html.includes('id="p2-backup-file"') && html.includes('id="p2-backup-text"') && html.includes('function buildBackup') && html.includes('function applyBackup') && html.includes('已导入合并'),
  weekLogUi: html.includes('id="p2-week"') && html.includes('id="p2-weekhist"') && html.includes('id="p2-weekday"') && html.includes('id="p2-weekhint"') && html.includes('id="p2-todaylog-copy"') && html.includes('id="p2-todaylog-md"') && html.includes('id="p2-todaylog-text"') && html.includes('function weekDays()') && html.includes('function buildTodaySummary()') && html.includes('function buildTodaySummaryMarkdown()') && html.includes('function copyTodaySummary()') && html.includes('function copyTodayMarkdown()') && html.includes('近 7 天战报明细') && html.includes('复制今日小结') && html.includes('复制 Markdown 小结') && html.includes('### 近 7 天每日已清') && html.includes('| 日期 | 星期 | 已清 |') && html.includes('### 下一步先清') && html.includes('### 卡点按科') && html.includes('p2-weekcol') && html.includes('下一步先清：') && html.includes('data-week-picked') && html.includes('var clearConfirm=\'\', weekPick=\'\'') && html.includes('weekPick=(weekPick===k)?\'\':k') && html.includes('function setGapMsg(t)') && html.includes('function clearGapMsg()'),
  weekKeyUi: html.includes("ev.key==='ArrowLeft'") && html.includes("ev.key==='ArrowRight'") && html.includes("ev.key==='Home'") && html.includes("ev.key==='End'") && html.includes("ev.key==='Escape'") && html.includes('tabindex="') && html.includes('aria-label="') && html.includes('p2-weekhint'),
  gapSubjectUi: html.includes('id="p2-gapsubj"') && html.includes('data-gap-subject') && html.includes('function gapSubjectChips(allStuck)') && html.includes('var drillOn=false, drillChain=false, gapFilter=null') && html.includes('gapSubject=null') && html.includes('按科看卡点') && html.includes('卡点训练中：当前只看') && html.includes('mode===\'recent\'&&gapSubject'),
  gapClearUi: html.includes('id="p2-gapconfirm"') && html.includes('id="p2-gapmsg"') && html.includes('function clearSubjectStuck(subj)') && html.includes('function clearAllStuck()') && html.includes('data-gap-clear-subject') && html.includes('data-gap-clear-all') && html.includes('data-gap-clear-yes') && html.includes('data-gap-clear-no') && html.includes('确认清空') && html.includes('已讲出与今日战报保留') && html.includes('已清空「') && html.includes('已清空全部 ') && html.includes('已讲出、自测记录与今日战报保留') && html.includes("clearConfirm==='*'"),
  zoneLayout: ['overview', 'today', 'learn', 'all', 'audit'].every((z) => html.includes('data-zone="' + z + '"') && html.includes('data-zone-panel="' + z + '"')) && html.includes('role="tablist"') && html.includes('id="p2-zone-tabs"') && (html.match(/role="tab"/g) || []).length === 5 && (html.match(/data-zone-panel="/g) || []).length === 5 && html.includes('<section class="p2-zone" id="p2-zone-overview" role="tabpanel" aria-labelledby="p2-ztab-overview" data-zone-panel="overview">') && ['today', 'learn', 'all', 'audit'].every((z) => new RegExp('id="p2-zone-' + z + '"[^>]*data-zone-panel="' + z + '" hidden>').test(html)) && html.includes('id="p2-ov-ok"') && html.includes('id="p2-ov-subjects"') && html.includes('id="p2-ov-boards"') && html.includes('id="p2-ov-review"') && html.includes('data-ov-go="today"') && html.includes('function setZone(name,focusTab)') && html.includes("ev.key==='ArrowRight'") && html.includes('tabindex=\"-1\"') && html.includes('id="p2-zonehint"'),
  dataLink: (html.match(/data-mboard="/g) || []).length === 825 && (html.match(/data-boardname="/g) || []).length === 825 && boardNamedCount === 35 && boardRowCounts['SX-B01'] === 14 && boardRowCounts['WL-B01'] === 117 && Object.values(boardRowCounts).reduce((a, b) => a + b, 0) === 825 && html.includes('集合、逻辑与数系') && html.includes('data-boardname="力学"') && html.includes('function reviewModel()') && html.includes('n===2?3:7') && html.includes('function renderOverview()') && html.includes('data-ov-subject=') && html.includes('data-ov-board=') && html.includes('data-review-open=') && html.includes('data-talk-board=') && html.includes('id="p2-btfilter-clear"') && html.includes('window.setBoardFilter=function(code)') && html.includes('id="p2-talk-link"') && html.includes('function renderTalkLink(row)') && html.includes('curBoard') && html.includes('同板块 '),
  borrowDigest: html.includes('FSRS / 间隔重复') && html.includes('WAI-ARIA APG Tabs') && html.includes('Shneiderman') && html.includes('Obsidian Daily Note') && html.includes('Anthropic Skills') && html.includes('GAOKAO-Bench') && html.includes('type: p209-今日战报') && html.includes("'tags: ['+tags+']'") && html.includes("- [ ] ") && html.includes('review_due: ') && html.includes('id="p2-ov-borrow"') && html.includes('p2-headmore') && html.includes('p2-footmore'),
  v50Review: html.includes('id="p2-mark-hard"') && html.includes("class=\"p2-markhard\">讲得磕绊，明天再练") && html.includes('id="p2-review-banner"') && html.includes('function markPassed(grade)') && html.includes('function reviewBanner(row,after)') && html.includes("recordCleared(row,grade==='hard'?'hard':'good')") && html.includes('回炉通过：这条你已讲清楚，下次回炉 +') && html.includes('讲得磕绊') && html.includes("version:'5.1'") && html.includes('grade:(x.grade===\'hard\'?\'hard\':\'good\')') && html.includes("h.lastGrade==='hard'") && html.includes('磕绊次日 +1 天复练'),
  v50BoardTop: html.includes('id="p2-ov-boardtop"') && html.includes('data-ov-boardtop="5"') && html.includes('data-ov-boardtop="10"') && html.includes('data-ov-boardtop="all"') && html.includes('id="p2-ov-boardsum"') && html.includes('全部 36 组') && html.includes('boardTop===0?scopeBoards') && html.includes('is-zero'),
  v50ViewMemory: html.includes("VIEW_KEY='p209-lecture-view-v1'") && html.includes('function saveViewState()') && html.includes('function restoreViewState()') && html.includes('localStorage.setItem(VIEW_KEY') && html.includes('try{restoreViewState();}') && html.includes('oldView'),
  v51ReviewFlow: html.includes('function clearedLabel(x){') && html.includes("' · 已清 '+h.days.length+' 次 / 达标 '+h.goodDays.length+' 次'") && html.includes('future.push(r)') && html.includes('p2-ovrevfuture') && html.includes('磕绊复练') && html.includes('var hdRow=document.getElementById(\'m-P206-EXAM-0319\')'),
  v51BoardSubject: html.includes('var boardTop=5, boardSubj=\'\'') && html.includes('id="p2-ov-boardsubj"') && html.includes('data-ov-board-subj=""') && html.includes('data-ov-board-subj="物理"') && html.includes('scopeBoards=boardSubj?allBoards.filter') && html.includes("closest('[data-ov-board-subj]')") && html.includes('boardSubj=bs.getAttribute'),
  v51BackupView: html.includes('view:{version:1,cur:cur,curLv:curLv,curBoard:curBoard,search:search.value||\'\',onlyMiss:!!onlyMiss.checked,boardSubj:boardSubj}') && html.includes('function viewPayload(v)') && html.includes('var vw=viewPayload(obj.view)') && html.includes('res.view=1') && html.includes('筛选记忆 已恢复') && html.includes('boardSubj=w.boardSubj;'),
  noExternal: !/https?:\/\//.test(cssPage) && !/src="http/.test(html)
};
console.log('checks', JSON.stringify(checks));
if (Object.values(checks).some((v) => !v)) process.exit(1);