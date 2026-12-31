import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(DIR, 'data/题目模型卡-v1.json');
const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const css = `
:root{--bg:#f5f7fb;--card:#fff;--ink:#1e293b;--muted:#64748b;--line:#e2e8f0;--blue:#1d4ed8;--blue2:#eff6ff;--green:#15803d;--green2:#f0fdf4;--amber:#b45309;--amber2:#fffbeb;--red:#b91c1c;--red2:#fef2f2;--purple:#6d28d9;--purple2:#f5f3ff;--r:14px}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.7 system-ui,-apple-system,"Microsoft YaHei",sans-serif}
header{background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fff;padding:22px 24px 18px}
header h1{margin:0 0 6px;font-size:22px;letter-spacing:.3px}
header p{margin:0;color:#c7d2fe;font-size:13px}
.wrap{max-width:1180px;margin:0 auto;padding:18px 18px 48px}
.stats{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 16px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 14px;min-width:118px}
.stat b{display:block;font-size:20px;color:var(--blue)}
.stat span{font-size:12px;color:var(--muted)}
.toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 16px}
.chip{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:7px 14px;cursor:pointer;font-size:13px}
.chip.on{background:var(--blue);border-color:var(--blue);color:#fff}
select{flex:1;min-width:150px;max-width:260px;border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:14px;background:#fff}
.search{flex:2;min-width:200px;border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:14px;background:#fff}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r);margin:0 0 14px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.card h2{margin:0;padding:13px 16px;font-size:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--line);background:#fbfcff}
.badge{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;line-height:1.7;font-weight:600}
.b-blue{background:var(--blue2);color:var(--blue)}.b-green{background:var(--green2);color:var(--green)}.b-amber{background:var(--amber2);color:var(--amber)}.b-purple{background:var(--purple2);color:var(--purple)}.b-gray{background:#f1f5f9;color:#475569}.b-red{background:var(--red2);color:var(--red)}
.body{padding:14px 16px 16px}
.kv{font-size:13px;color:var(--muted);margin:0 0 8px}
.kv b{color:var(--ink)}
.sec{margin:12px 0 0}
.sec h3{margin:0 0 6px;font-size:13px;color:var(--muted);letter-spacing:.4px}
.sent{display:grid;gap:8px}
.sent div{border-radius:10px;padding:9px 11px;font-size:14px}
.s-rec{background:var(--blue2);border-left:3px solid var(--blue)}
.s-jud{background:var(--green2);border-left:3px solid var(--green)}
.s-exc{background:var(--amber2);border-left:3px solid var(--amber)}
.chain{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;margin-top:4px}
.chain span{background:#f8fafc;border:1px solid var(--line);border-radius:8px;padding:4px 8px}
.chain i{color:#94a3b8;font-style:normal}
ul{margin:4px 0 0 18px;padding:0}li{margin:2px 0;font-size:14px}
details{margin-top:10px}summary{cursor:pointer;color:var(--blue);font-size:13px;font-weight:600}
.answer{background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:9px 11px;font-size:14px;margin-top:8px}
.src{color:var(--muted);font-size:12px;margin-top:10px;word-break:break-all}
.foot{color:var(--muted);font-size:12px;margin-top:20px;text-align:center}
.empty{color:var(--muted);text-align:center;padding:40px 0}
@media print{body{background:#fff}.toolbar,.chip{display:none}.card{break-inside:avoid;box-shadow:none}}
`;

const js = `
const DATA = ${json};
const state = { subject: 'all', family: 'all', q: '' };
const el = (id) => document.getElementById(id);
function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function badge(text, cls) { return '<span class="badge ' + cls + '">' + esc(text) + '</span>'; }
function hay(c) {
  return [c.id, c.modelKey, c.name, c.subject, c.familyName, c.questionIds.join(' '), c.questionNums.join(' '), c.knowledge, c.short, c.toolName, c.aliases.join(' '), c.sentenceParts.recognize, c.sentenceParts.judge, c.sentenceParts.exclude, c.logic.signal, c.logic.criterion, c.logic.boundary, c.answerForm, c.pitfalls.join(' ')].join(' ').toLowerCase();
}
function render() {
  const q = state.q.trim().toLowerCase();
  const items = DATA.modelCards.filter(function(c) {
    if (state.subject !== 'all' && c.subject !== state.subject) return false;
    if (state.family !== 'all' && c.familyId !== state.family) return false;
    if (q && hay(c).indexOf(q) < 0) return false;
    return true;
  });
  const listEl = el('list');
  if (!items.length) { listEl.innerHTML = '<div class="empty">没有匹配的题目模型卡</div>'; return; }
  let html = '';
  items.forEach(function(c) {
    const sp = c.sentenceParts;
    const lg = c.logic;
    const types = c.compositeIds.length ? badge('复合 ' + c.compositeIds.join(' / '), 'b-purple') : badge('单点模型', 'b-gray');
    html += '<section class="card" id="' + c.id + '">';
    html += '<h2>' + badge(c.id, 'b-gray') + badge(c.subject, 'b-blue') + badge(c.familyName, 'b-amber') + esc(c.name) + badge('第 ' + c.questionNums.join('、') + ' 题', 'b-green') + types + '</h2>';
    html += '<div class="body">';
    html += '<div class="kv"><b>题目</b>：' + esc(c.questionIds.join('、')) + '　<b>知识点</b>：' + esc(c.knowledge) + '　<b>工具</b>：' + esc(c.toolName) + '　<b>题型卡</b>：' + esc(c.typeCardId) + '</div>';
    html += '<div class="answer"><b>作答形态</b>：' + esc(c.answerForm) + '<br><b>判后核对</b>：' + esc(c.answerCheck) + '</div>';
    html += '<div class="sec"><h3>模型三句</h3><div class="sent">';
    html += '<div class="s-rec">' + esc(sp.recognize) + '</div>';
    html += '<div class="s-jud">' + esc(sp.judge) + '</div>';
    html += '<div class="s-exc">' + esc(sp.exclude) + '</div>';
    html += '</div></div>';
    html += '<div class="sec"><h3>判定链</h3><div class="chain"><span>信号：' + esc(lg.signal) + '</span><i>→</i><span>模型：' + esc(lg.model) + '</span><i>→</i><span>工具：' + esc(lg.tool) + '</span><i>→</i><span>判据：' + esc(lg.criterion) + '</span><i>→</i><span>边界：' + esc(lg.boundary) + '</span><i>→</i><span>检查：' + esc(lg.check) + '</span></div></div>';
    html += '<details><summary>展开看到 / 怎么想 / 判断依据 / 步骤 / 易错点</summary>';
    html += '<div class="sec"><h3>看到什么</h3><ul>' + c.see.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="sec"><h3>怎么想 / 依据</h3><div class="kv">' + esc(c.think) + '<br>' + esc(c.basis) + '</div></div>';
    html += '<div class="sec"><h3>步骤</h3><ul>' + c.steps.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="sec"><h3>易错点</h3><ul>' + c.pitfalls.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
    html += '<div class="src">来源：' + esc(c.source.sourceFile) + ' · 题卡 ' + esc(c.source.questionCardId) + ' · 规则草案·未教师审定</div>';
    html += '</details></div></section>';
  });
  listEl.innerHTML = html;
  el('shown').textContent = items.length;
}
el('search').oninput = function(e) { state.q = e.target.value; render(); };
el('family').onchange = function(e) { state.family = e.target.value; render(); };
Array.prototype.slice.call(document.querySelectorAll('[data-subject]')).forEach(function(btn) {
  btn.onclick = function() {
    state.subject = btn.dataset.subject;
    state.family = 'all';
    el('family').value = 'all';
    Array.prototype.slice.call(document.querySelectorAll('[data-subject]')).forEach(function(b) { b.className = 'chip' + (b === btn ? ' on' : ''); });
    render();
  };
});
(function init() {
  el('family').innerHTML = '<option value="all">全部模型族（' + DATA.families.length + '）</option>' + DATA.families.map(function(f) { return '<option value="' + f.id + '">' + esc(f.subject + '·' + f.name) + '（' + f.count + '）</option>'; }).join('');
  el('stat-m').textContent = DATA.stats.modelCards;
  el('stat-sub').textContent = Object.keys(DATA.stats.subjects).length;
  el('stat-f').textContent = DATA.stats.families;
  el('stat-c').textContent = DATA.stats.compositeLinkedQuestions;
  window.__modelCards = DATA;
  window.__modelState = state;
  render();
})();
`;

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>2026 湖北高考数学19题+物理15题 题目模型卡层（隔离草案 v1）</title>
<style>${css}</style></head>
<body>
<header><h1>题目模型卡层 · 数学 19 + 物理 15</h1><p>隔离草案 v1 · 规则草案·未教师审定 · 按具体题目模型反推 · 看到→先想模型→发现→就判什么→若→改走</p></header>
<div class="wrap">
  <div class="stats">
    <div class="stat"><b id="stat-m">34</b><span>模型卡</span></div>
    <div class="stat"><b id="stat-sub">2</b><span>学科</span></div>
    <div class="stat"><b id="stat-f">15</b><span>模型族</span></div>
    <div class="stat"><b id="stat-c">17</b><span>挂复合考法</span></div>
  </div>
  <div class="toolbar">
    <button class="chip on" data-subject="all">全部 34</button>
    <button class="chip" data-subject="数学">数学 19</button>
    <button class="chip" data-subject="物理">物理 15</button>
    <select id="family"></select>
    <input id="search" class="search" placeholder="搜索模型名 / 题号 / 知识点 / 工具 / 关键词">
    <span class="kv">当前显示 <b id="shown">34</b> 张</span>
  </div>
  <div id="list"></div>
  <div class="foot">数据：题目模型卡-v1.json · 只读离线单文件 · 不联网 · 不部署 · 不替代题型卡/考点卡/复合卡/真题卡</div>
</div>
<script>${js}</script>
</body></html>
`;

fs.writeFileSync(path.join(DIR, 'index.html'), html, 'utf8');
const htmlSha = sha256(Buffer.from(html, 'utf8'));
const report = {
  schema: 'p209-model-cards-html/v1',
  date: '2026-12-31',
  bytes: Buffer.byteLength(html, 'utf8'),
  sha256: htmlSha,
  dataSha256: sha256(fs.readFileSync(DATA_PATH)),
  cards: data.modelCards.length
};
fs.writeFileSync(path.join(DIR, 'html-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`MODEL_CARDS_HTML_BUILD_PASS bytes=${report.bytes} sha=${htmlSha.slice(0, 12)}`);
