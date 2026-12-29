// P-209 第六棒 · 应试作战台 v2（融合 P-206 考法 825 条）离线单文件原型生成器
// 用法：node build-preview-v2.mjs
// 只读：六科九面样板数据 v0.1、P-208 stage-pack.example.v0.json、P-201 todayPlan.example.json、content/knowledge/exam-structured/*
// 只写：本目录 index.html + report.json
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildEssence, summarizeEssence } from './essence.mjs';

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
const records = [];
for (const [code] of SUBJECT_CODES) {
  const doc = JSON.parse(fs.readFileSync(path.join(WS, 'content/knowledge/exam-structured', code + '.json'), 'utf8'));
  records.push(...doc.records);
}
if (records.length !== meta.totalRecords) throw new Error('records mismatch ' + records.length);

const countBySubject = {};
for (const r of records) countBySubject[r.subject || '未分科'] = (countBySubject[r.subject || '未分科'] || 0) + 1;
const essenceStats = summarizeEssence(records);

function daysBetween(a, b) {
  return Math.round((Date.UTC(...b.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n))) - Date.UTC(...a.split('-').map((n, i) => i === 1 ? Number(n) - 1 : Number(n)))) / 86400000);
}
const BASE_DATE = '2026-12-29';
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

function renderEssence(r) {
  const e = buildEssence(r);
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
  const note = e.pathSource === 'curated'
    ? '由 P-206 原卡考察方向、易错点、母题重组；本页共 13 条原卡缺步骤，判断主线已显式标注为整理，不冒充原文。'
    : '由 P-206 原卡六字段重组：本质句＝原卡步骤链压缩，题面/易错/母题均逐字取自原卡，不增造知识点。';
  return `<section class="p2-essence" data-essence="1" data-path-source="${e.pathSource}">
<header class="p2-ehead"><span class="p2-elabel">老师讲透</span>${badge}</header>
<p class="p2-eliner"><span>本质一句话</span>${escapeHtml(e.essence)}</p>
<div class="p2-egrid">
<div class="p2-eblock"><h4>题面怎么认</h4><ul>${anglesHtml}</ul></div>
<div class="p2-eblock"><h4>破题怎么走</h4><ol class="p2-osteps">${pathHtml}</ol></div>
<div class="p2-eblock"><h4>哪里会丢分</h4><ul>${trapsHtml}</ul></div>
<div class="p2-eblock"><h4>母题怎么问</h4><ul>${mothersHtml}</ul>${examplesHtml}</div>
</div>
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
  methodRows.push(`<details class="p2-mrow" id="m-${r.id}" data-msubject="${escapeHtml(sName)}" data-has-missing="${mc > 0 ? '1' : '0'}" data-search="${escapeHtml(txt)}">
<summary class="p2-msum"><span class="p2-msubject">${escapeHtml(sName)}</span><span class="p2-mname">${escapeHtml(r.name)}</span><span class="p2-mmeta"><code>${escapeHtml(r.cardId)}</code><span>${escapeHtml(r.boardId)}</span></span><span class="p2-mcounts"><span class="p2-epill">讲透</span><span>角 ${cnt(f.angles)}</span><span>步 ${cnt(f.steps)}</span><span>易 ${cnt(f.pitfalls)}</span><span>母 ${cnt(f.motherQuestions)}</span><span>例 ${cnt(f.examples)}</span>${mc ? `<span class="p2-mmiss">缺 ${mc}</span>` : ''}</span></summary>
<div class="p2-mbody">${renderEssence(r)}${html}</div>
</details>`);
}

const methodChips = [['全部', records.length], ...SUBJECT_CODES.map(([, name]) => [name, countBySubject[name] || 0])]
  .map(([name, n]) => `<button type="button" class="p2-mchip${name === '数学' ? ' is-on' : ''}" data-mfilter="${name}">${name}<b>${n}</b></button>`).join('');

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
.p2-coverage{margin-left:auto;font-size:11.5px;border-radius:999px;padding:1px 8px;border:1px solid #2b6a4f;color:#7fe0a8;background:rgba(127,224,168,.08)}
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
.p2-msearch{flex:1 1 240px;min-width:190px;height:34px;border:1px solid #29416c;border-radius:999px;background:#0a1526;color:#e8eefc;padding:0 13px;font:inherit;font-size:12px;outline:none}
.p2-msearch:focus{border-color:#5ad1e6}
.p2-mchips{display:flex;flex-wrap:wrap;gap:5px}
.p2-mchip{appearance:none;border:1px solid #29416c;background:#0a1526;color:#93a6c8;border-radius:999px;padding:4px 9px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-mchip b{margin-left:4px;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-mchip.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-mchip.is-on b{color:#fff}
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
.p2-foot{border-top:1px solid #1b2c4a;margin-top:20px;padding:16px 0 34px;color:#6e84a8;font-size:11.5px;line-height:1.85}
.p2-foot code{color:#a9bcde;font-family:Consolas,monospace}
@media (max-width:980px){.p2-hero{grid-template-columns:1fr}.p2-subject-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-face-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-mkpis{grid-template-columns:repeat(3,minmax(0,1fr))}.p2-mmeta,.p2-mcounts{display:none}}
@media (max-width:640px){.p2-subject-grid,.p2-face-grid,.p2-egrid{grid-template-columns:1fr}.p2-src{text-align:left}}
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
      if(b.getAttribute('data-act')==='methods'){setFilter(b.getAttribute('data-subject'));document.getElementById('p2-sec-methods').scrollIntoView({behavior:'smooth',block:'start'});}
    });
  });
  var rows=[].slice.call(document.querySelectorAll('.p2-mrow'));
  var chips=[].slice.call(document.querySelectorAll('.p2-mchip'));
  var search=document.getElementById('p2-msearch');
  var onlyMiss=document.getElementById('p2-mmissonly');
  var stat=document.getElementById('p2-mstat');
  var empty=document.getElementById('p2-mempty');
  var cur='数学';
  var missingRows=rows.filter(function(r){return r.getAttribute('data-has-missing')==='1';}).length;
  function applyMethods(){
    var q=(search.value||'').trim().toLowerCase();
    var om=onlyMiss.checked; var shown=0;
    rows.forEach(function(r){
      var okS=cur==='全部'||r.getAttribute('data-msubject')===cur;
      var okQ=!q||r.getAttribute('data-search').indexOf(q)!==-1;
      var okM=!om||r.getAttribute('data-has-missing')==='1';
      var ok=okS&&okQ&&okM; r.hidden=!ok; if(ok) shown++;
    });
    stat.textContent='显示 '+shown+' / '+rows.length;
    empty.style.display=shown?'none':'block';
  }
  window.setFilter=function(name){
    if(!chips.some(function(c){return c.getAttribute('data-mfilter')===name;})) name='全部';
    cur=name; chips.forEach(function(c){c.classList.toggle('is-on',c.getAttribute('data-mfilter')===name);}); applyMethods();
  };
  chips.forEach(function(c){c.addEventListener('click',function(){cur=c.getAttribute('data-mfilter');chips.forEach(function(x){x.classList.toggle('is-on',x===c);});applyMethods();});});
  search.addEventListener('input',applyMethods); onlyMiss.addEventListener('change',applyMethods);
  document.getElementById('p2-openall').addEventListener('click',function(){rows.forEach(function(r){if(!r.hidden) r.open=true;});});
  document.getElementById('p2-closeall').addEventListener('click',function(){rows.forEach(function(r){r.open=false;});});
  document.getElementById('p2-random').addEventListener('click',function(){
    var vis=rows.filter(function(r){return !r.hidden;}); if(!vis.length) return;
    var pick=vis[Math.floor(Math.random()*vis.length)]; pick.open=true; pick.scrollIntoView({behavior:'smooth',block:'center'});
  });
  document.getElementById('p2-mmiss-label').textContent='仅看有缺口（'+missingRows+' 条）';
  showTask(); applyMethods();
})();
`;

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-209 应试板块 · 六科作战台（考法 825 讲透版）</title>
<meta name="p209-version" content="p209-exam-fusion/v2.1">
<style>${e04Css}</style>
<style>${cssPage}</style>
</head>
<body>
<div class="p2-top"><div class="p2-wrap">
  <header class="p2-head">
    <div>
      <p class="p2-eyebrow">P-209 应试板块 · 第七棒讲透版 · 离线单文件</p>
      <h1 class="p2-title">应试 · 六科作战台 <span style="font-size:15px;font-weight:500;color:#5ad1e6;vertical-align:middle">考法 825 · 条条讲透</span></h1>
      <p class="p2-lead">六科同构 · 每科九面卡 + P-206 考法 825 条「老师讲透」（本质一句话 → 题面怎么认 → 破题怎么走 → 哪里会丢分 → 母题怎么问）· 不编题、不补写、不冒充应用已合入</p>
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
    <div class="p2-sec-head"><div><h2>考法方法库 · 825 条 · 讲透版</h2><p>展开任一条先看「老师讲透」：本质一句话、识别信号、破题主线、易错点、母题；下面再挂 P-206 E04 六字段原卡依据</p></div><span class="p2-tag">825/825 讲透 · 单块阈值 120 字</span></div>
    <div class="p2-methods">
      <div class="p2-mkpis"><div class="p2-mkpi"><strong>825</strong><span>全量记录</span></div><div class="p2-mkpi"><strong>${essenceStats.withPath}/825</strong><span>本质讲透（原卡步骤 ${essenceStats.fromSteps} + 整理主线 ${essenceStats.curatedFallback}）</span></div><div class="p2-mkpi"><strong>${meta.stats.slices.total}</strong><span>结构切片（模板段 ${meta.stats.templateParts}）</span></div><div class="p2-mkpi"><strong>${meta.stats.maxSlice.length}</strong><span>最长单块（字）</span></div><div class="p2-mkpi"><strong>0</strong><span>超 120 字</span></div><div class="p2-mkpi"><strong>${meta.stats.stepsMissing * 2 + meta.stats.examplesMissing}</strong><span>缺失占位（步骤 13 / 模板 13 / 示例 192）</span></div></div>
      <div class="p2-mtool"><input id="p2-msearch" class="p2-msearch" type="search" placeholder="搜知识点、卡号、看板号或原文关键词…" aria-label="搜索考法"><div class="p2-mchips">${methodChips}</div><label class="p2-mcheck"><input id="p2-mmissonly" type="checkbox"><span id="p2-mmiss-label">仅看有缺口</span></label><span class="p2-mstat" id="p2-mstat"></span></div>
      <div class="p2-mbar"><span>点一行展开「老师讲透」+ 六字段原卡依据 · 默认显示数学（与今日任务同科），可切六科或全部</span><span><button type="button" id="p2-openall">展开全部</button> <button type="button" id="p2-closeall">收起全部</button> <button type="button" id="p2-random">随机抽一条讲透</button></span></div>
      <div id="p2-mempty" class="p2-mempty">没有匹配的记录，换个关键词或取消筛选。</div>
      ${methodRows.join('\n')}
    </div>
  </section>
  <footer class="p2-foot">
    <div>数据来源：<code>回执/P-209/六科九面样板数据-v0.1.json</code>（六科 54 面，有据 ${six.summary.filledFaces} / 缺口 ${six.summary.gapFaces}）· <code>回执/P-208/stage-pack.example.v0.json</code> · <code>回执/P-201/todayPlan.example.json</code> · <code>content/knowledge/exam-structured/</code>（825 条，P-206 正式首棒）。</div>
    <div>边界：本页是 P-209 第七棒讲透版离线样板（讲透层由 P-206 原卡六字段重组，13 条原卡缺步骤用显式标注的整理主线），不改应用、不改题库、不代 P-400 准入；题源在隔离区的仍标隔离区；WL-3-4 的两面缺口如实留空；应用合入仍归 P-300/主线。</div>
  </footer>
</main>
<script>${js}</script>
</body>
</html>
`;

const out = path.join(HERE, 'index.html');
fs.writeFileSync(out, html, 'utf8');
const sha = crypto.createHash('sha256').update(html).digest('hex');
const report = {
  generatedAt: '2026-12-29',
  schema: 'p209-exam-fusion/v2.1',
  file: '回执/P-209/prototype/v2/index.html',
  bytes: Buffer.byteLength(html),
  sha256: sha,
  baseDate: BASE_DATE,
  examDate,
  daysLeft,
  subjects: six.subjects.map((s) => ({ subject: s.subjectName, section: s.sectionId, filled: s.coverage.filled, gap: s.coverage.gap, methods: countBySubject[s.subjectName] || 0 })),
  examMethods: { total: records.length, missingRows, missingPlaceholders: meta.stats.stepsMissing * 2 + meta.stats.examplesMissing, essence: essenceStats },
  sourceHashes: {
    six: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, '盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json'))).digest('hex'),
    stage: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, '盘点/项目体系/回执/P-208/stage-pack.example.v0.json'))).digest('hex'),
    today: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, '盘点/项目体系/回执/P-201/todayPlan.example.json'))).digest('hex'),
    p206Meta: crypto.createHash('sha256').update(fs.readFileSync(path.join(WS, 'content/knowledge/exam-structured/meta.json'))).digest('hex')
  }
};
fs.writeFileSync(path.join(HERE, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`P-209 v2.1 preview written: bytes=${report.bytes} sha256=${sha} daysLeft=${daysLeft} methods=${records.length} missingRows=${missingRows} essence=${JSON.stringify(essenceStats)}`);
const checks = {
  subjects6: (html.match(/class="p2-subject"/g) || []).length === 6,
  methodRows825: (html.match(/<details class="p2-mrow"/g) || []).length === 825,
  articles825: (html.match(/<article class="em-card/g) || []).length === 825,
  missingPlaceholders218: (html.match(/data-missing="1"/g) || []).length === 218,
  essence825: (html.match(/data-essence="1"/g) || []).length === 825,
  essencePath825: essenceStats.withPath === 825 && essenceStats.withEssence === 825 && essenceStats.gap === 0,
  essenceCurated13: essenceStats.curatedFallback === 13 && essenceStats.fromSteps === 812 && (html.match(/data-path-source="curated"/g) || []).length === 13,
  essenceBlocks825: essenceStats.withAngles === 825 && essenceStats.withTraps === 825 && essenceStats.withMothers === 825,
  nineFaces54: (html.match(/class="p2-face( is-gap)?"/g) || []).length === 54,
  gapFaces2: (html.match(/class="p2-face is-gap"/g) || []).length === 2,
  noExternal: !/https?:\/\//.test(cssPage) && !/src="http/.test(html)
};
console.log('checks', JSON.stringify(checks));
if (Object.values(checks).some((v) => !v)) process.exit(1);