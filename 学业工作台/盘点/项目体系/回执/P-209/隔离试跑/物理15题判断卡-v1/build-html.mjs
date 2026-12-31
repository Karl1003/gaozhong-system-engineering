import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(DIR, 'data/物理15题判断卡-v1.json');
const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const json = JSON.stringify(data).replace(/</g, '\\u003c');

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
.tab{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:7px 14px;cursor:pointer;font-size:13px}
.tab.on{background:var(--blue);border-color:var(--blue);color:#fff}
.search{flex:1;min-width:200px;border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:14px;background:#fff}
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
.tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}
.tool{border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:13px}
.tool.ok{border-color:#86efac;background:var(--green2)}
.tool.no{background:#fff}
.tool b{display:block;font-size:13px;margin-bottom:2px}
.tool small{color:var(--muted)}
ul{margin:4px 0 0 18px;padding:0}li{margin:2px 0;font-size:14px}
details{margin-top:10px}summary{cursor:pointer;color:var(--blue);font-size:13px;font-weight:600}
.answer{background:#f8fafc;border:1px dashed #cbd5e1;border-radius:10px;padding:9px 11px;font-size:14px;margin-top:8px}
.foot{color:var(--muted);font-size:12px;margin-top:20px;text-align:center}
.empty{color:var(--muted);text-align:center;padding:40px 0}
@media print{body{background:#fff}.toolbar,.tab{display:none}.card{break-inside:avoid;box-shadow:none}}
`;

const js = `
const DATA = ${json};
const state = { tab: 'questions', q: '' };
const el = (id) => document.getElementById(id);
function esc(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function badge(text, cls) { return '<span class="badge ' + cls + '">' + esc(text) + '</span>'; }
function render() {
  const q = state.q.trim().toLowerCase();
  const listEl = el('list');
  let html = '';
  if (state.tab === 'questions') {
    const items = DATA.questionCards.filter(function(c) {
      if (!q) return true;
      const hay = [c.n, c.type, c.short, c.knowledge, c.toolName, c.answerForm, c.answerCheck, c.sentence].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    if (!items.length) { listEl.innerHTML = '<div class="empty">没有匹配的题目判断卡</div>'; return; }
    items.forEach(function(c) {
      const sp = c.sentenceParts;
      const lg = c.logic;
      const tools = c.toolChoices.map(function(t) {
        return '<div class="tool ' + (t.correct ? 'ok' : 'no') + '"><b>' + (t.correct ? '✓ ' : '✗ ') + esc(t.name) + '</b><small>' + esc(t.feedback) + '</small></div>';
      }).join('');
      html += '<section class="card" id="' + c.id + '">';
      html += '<h2>' + badge('第 ' + c.n + ' 题', 'b-gray') + badge(c.type, 'b-blue') + esc(c.short) + (c.compositeIds.length ? badge('复合 ' + c.compositeIds.join(' / '), 'b-purple') : badge('单点', 'b-gray')) + '</h2>';
      html += '<div class="body">';
      html += '<div class="kv"><b>知识点</b>：' + esc(c.knowledge) + '　<b>工具</b>：' + esc(c.toolName) + '</div>';
      html += '<div class="answer"><b>判后核对（官方答案页已核）</b>：' + esc(c.answerForm) + '<br><b>自检</b>：' + esc(c.answerCheck) + '</div>';
      html += '<div class="sec"><h3>三句判断</h3><div class="sent">';
      html += '<div class="s-rec">' + esc(sp.recognize) + '</div>';
      html += '<div class="s-jud">' + esc(sp.judge) + '</div>';
      html += '<div class="s-exc">' + esc(sp.exclude) + '</div>';
      html += '</div></div>';
      html += '<div class="sec"><h3>判定链</h3><div class="chain"><span>信号：' + esc(lg.signal) + '</span><i>→</i><span>模型：' + esc(lg.candidate) + '</span><i>→</i><span>工具：' + esc(lg.tool || c.toolName) + '</span><i>→</i><span>判据：' + esc(lg.criterion) + '</span><i>→</i><span>检查：' + esc(lg.check) + '</span></div></div>';
      html += '<div class="sec"><h3>四选一工具（只选一个）</h3><div class="tools">' + tools + '</div></div>';
      html += '<details><summary>展开步骤 / 易错点</summary>';
      html += '<div class="sec"><h3>步骤</h3><ul>' + c.steps.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
      html += '<div class="sec"><h3>易错点</h3><ul>' + c.pitfalls.map(function(s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul></div>';
      html += '</details></div></section>';
    });
  } else if (state.tab === 'composites') {
    const items = DATA.compositeCards.filter(function(c) {
      if (!q) return true;
      return [c.id, c.name, c.howCombine, c.interface, c.components.join(' '), c.questionIds.join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (!items.length) { listEl.innerHTML = '<div class="empty">没有匹配的复合考法卡</div>'; return; }
    items.forEach(function(c) {
      const sp = c.sentenceParts;
      const lg = c.logic;
      html += '<section class="card" id="' + c.id + '">';
      html += '<h2>' + badge(c.id, 'b-purple') + esc(c.name) + badge('挂 ' + c.questionIds.length + ' 题', 'b-gray') + '</h2>';
      html += '<div class="body">';
      html += '<div class="kv"><b>组件</b>：' + esc(c.components.join(' ＋ ')) + '<br><b>接口</b>：' + esc(c.interface) + '</div>';
      html += '<div class="sec"><h3>怎么复合</h3><p>' + esc(c.howCombine) + '</p></div>';
      html += '<div class="sec"><h3>三句判断</h3><div class="sent">';
      html += '<div class="s-rec">' + esc(sp.recognize) + '</div>';
      html += '<div class="s-jud">' + esc(sp.judge) + '</div>';
      html += '<div class="s-exc">' + esc(sp.exclude) + '</div>';
      html += '</div></div>';
      html += '<div class="sec"><h3>判定链</h3><div class="chain"><span>信号：' + esc(lg.signal) + '</span><i>→</i><span>模型：' + esc(lg.candidate) + '</span><i>→</i><span>接口：' + esc(lg.interface) + '</span><i>→</i><span>检查：' + esc(lg.check) + '</span></div></div>';
      html += '<div class="sec"><h3>边界 / 易错</h3><div class="kv"><b>边界</b>：' + esc(c.boundary) + '<br><b>易错</b>：' + esc(c.traps.join('；')) + '</div></div>';
      html += '</div></section>';
    });
  } else {
    const items = DATA.typeCards.filter(function(c) {
      if (!q) return true;
      return [c.id, c.name, c.scope, c.howTested, c.boundary].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (!items.length) { listEl.innerHTML = '<div class="empty">没有匹配的题型卡</div>'; return; }
    items.forEach(function(c) {
      const sp = c.sentenceParts;
      const lg = c.logic;
      html += '<section class="card" id="' + c.id + '">';
      html += '<h2>' + badge(c.id, 'b-blue') + esc(c.name) + badge('挂 ' + c.questionIds.length + ' 题', 'b-gray') + '</h2>';
      html += '<div class="body">';
      html += '<div class="kv"><b>范围</b>：' + esc(c.scope) + '<br><b>怎么考</b>：' + esc(c.howTested) + '<br><b>边界</b>：' + esc(c.boundary) + '</div>';
      html += '<div class="sec"><h3>三句判断</h3><div class="sent">';
      html += '<div class="s-rec">' + esc(sp.recognize) + '</div>';
      html += '<div class="s-jud">' + esc(sp.judge) + '</div>';
      html += '<div class="s-exc">' + esc(sp.exclude) + '</div>';
      html += '</div></div>';
      html += '<div class="sec"><h3>判定链</h3><div class="chain"><span>信号：' + esc(lg.signal) + '</span><i>→</i><span>模型：' + esc(lg.candidate) + '</span><i>→</i><span>判据：' + esc(lg.criterion) + '</span><i>→</i><span>边界：' + esc(lg.boundary) + '</span><i>→</i><span>检查：' + esc(lg.check) + '</span></div></div>';
      html += '</div></section>';
    });
  }
  listEl.innerHTML = html;
}
function setTab(tab) {
  state.tab = tab;
  ['questions','composites','types'].forEach(function(t) { el('tab-' + t).className = 'tab' + (t === tab ? ' on' : ''); });
  render();
}
el('tab-questions').onclick = function() { setTab('questions'); };
el('tab-composites').onclick = function() { setTab('composites'); };
el('tab-types').onclick = function() { setTab('types'); };
el('search').oninput = function(e) { state.q = e.target.value; render(); };
el('stat-q').textContent = DATA.stats.questionCards;
el('stat-t').textContent = DATA.stats.typeCards;
el('stat-c').textContent = DATA.stats.compositeCards;
el('stat-l').textContent = DATA.stats.compositeLinkedQuestions;
render();
`;

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>2026 湖北物理 15 题三层判断卡（草案 v1）</title>
<style>${css}</style></head>
<body>
<header><h1>2026 湖北物理 15 题三层判断卡</h1><p>隔离草案 v1 · 规则草案·未教师审定 · 答案已与 2026 湖北卷官方答案页交叉核对 · 看到→想什么→发现→就判什么→若→排除</p></header>
<div class="wrap">
  <div class="stats">
    <div class="stat"><b id="stat-q">15</b><span>真题判断卡</span></div>
    <div class="stat"><b id="stat-t">4</b><span>题型卡</span></div>
    <div class="stat"><b id="stat-c">7</b><span>复合考法卡</span></div>
    <div class="stat"><b id="stat-l">7</b><span>复合挂接题</span></div>
  </div>
  <div class="toolbar">
    <button id="tab-questions" class="tab on">真题判断卡</button>
    <button id="tab-composites" class="tab">复合考法卡</button>
    <button id="tab-types" class="tab">题型卡</button>
    <input id="search" class="search" placeholder="搜索题号 / 考法 / 工具 / 关键词">
  </div>
  <div id="list"></div>
  <div class="foot">数据：物理15题判断卡-v1.json · 只读离线单文件 · 不联网 · 不部署</div>
</div>
<script>${js}</script>
</body></html>
`;

fs.writeFileSync(path.join(DIR, 'index.html'), html, 'utf8');
const sha = crypto.createHash('sha256').update(Buffer.from(html, 'utf8')).digest('hex');
fs.writeFileSync(path.join(DIR, 'html-report.json'), JSON.stringify({ schema: 'p209-physics-cards-html/v1', bytes: Buffer.byteLength(html, 'utf8'), sha256: sha }, null, 2) + '\n', 'utf8');
console.log('PHYSICS_CARDS_HTML_PASS bytes=' + Buffer.byteLength(html, 'utf8') + ' sha=' + sha.slice(0, 12));
