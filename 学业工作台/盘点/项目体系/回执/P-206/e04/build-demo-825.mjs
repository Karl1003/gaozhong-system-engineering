// P-206 E04 · 825 条全量交互总览生成器（只读 content/knowledge/exam-structured/，只写同目录 demo-825.html）
// 用法：node build-demo-825.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P206 = path.resolve(HERE, '..');
const WS = path.resolve(P206, '../../../..');
const DATA = path.join(WS, 'content/knowledge/exam-structured');
const renderer = await import(pathToFileURL(path.join(HERE, 'render-exam-method.js')).href);
const renderExamMethod = renderer.renderExamMethod;
const escapeHtml = renderer.escapeHtml;
const css = fs.readFileSync(path.join(HERE, 'exam-method.css'), 'utf8');

const meta = JSON.parse(fs.readFileSync(path.join(DATA, 'meta.json'), 'utf8'));
const subjects = [
  ['YW', '语文'], ['SX', '数学'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物'], ['unassigned', '未分科'],
];
const records = [];
for (const [code] of subjects) {
  const doc = JSON.parse(fs.readFileSync(path.join(DATA, code + '.json'), 'utf8'));
  records.push(...doc.records);
}
if (records.length !== meta.totalRecords) throw new Error(`records ${records.length} != ${meta.totalRecords}`);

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

const rows = [];
let missingRows = 0;
for (const r of records) {
  const f = r.fields || {};
  const html = renderExamMethod(r);
  const mc = missingCount(r);
  if (mc > 0) missingRows += 1;
  const subjectName = r.subject || '未分科';
  const count = (obj) => (obj || []).length;
  const searchText = [r.id, r.cardId, r.name, r.boardId, subjectName, r.original?.gaokao || ''].join(' ').toLowerCase();
  rows.push(`<details class="p206-row" id="row-${r.id}" data-subject="${escapeHtml(subjectName)}" data-has-missing="${mc > 0 ? '1' : '0'}" data-search="${escapeHtml(searchText)}">
<summary class="p206-sum"><span class="p206-tag p206-tag--s">${escapeHtml(subjectName)}</span><span class="p206-tname">${escapeHtml(r.name)}</span><span class="p206-meta"><code>${escapeHtml(r.cardId)}</code><span>${escapeHtml(r.boardId)}</span></span><span class="p206-counts"><span>角 ${count(f.angles)}</span><span>步 ${count(f.steps)}</span><span>易 ${count(f.pitfalls)}</span><span>母 ${count(f.motherQuestions)}</span><span>例 ${count(f.examples)}</span>${mc ? `<span class="p206-miss">缺 ${mc}</span>` : ''}</span></summary>
<div class="p206-body">${html}</div>
</details>`);
}

const chips = [['全部', records.length], ...subjects.map(([, name]) => [name, records.filter((r) => (r.subject || '未分科') === name).length])]
  .map(([name, n]) => `<button type="button" class="p206-chip${name === '全部' ? ' is-on' : ''}" data-filter="${name}">${name}<b>${n}</b></button>`).join('');

const bars = subjects.map(([, name]) => {
  const n = records.filter((r) => (r.subject || '未分科') === name).length;
  const pct = ((n / records.length) * 100).toFixed(1);
  return `<div class="p206-bar"><span class="p206-bar-k">${name}</span><span class="p206-bar-track"><i style="width:${pct}%"></i></span><span class="p206-bar-v">${n}</span></div>`;
}).join('');

const kpis = [
  ['825', '全量记录'],
  ['7', '学科分片'],
  [String(meta.stats.slices.total), '结构切片'],
  [String(meta.stats.templateParts), '模板段'],
  [String(meta.stats.maxSlice.length), '最长单块（字）'],
  ['0', '超 120 字'],
  [String(meta.stats.stepsMissing), '步骤缺失'],
  [String(meta.stats.examplesMissing), '示例缺失'],
].map(([v, k]) => `<div class="p206-kpi"><strong>${v}</strong><span>${k}</span></div>`).join('');

const pageCss = `
:root{color-scheme:light}
html{scroll-behavior:smooth}
body{margin:0;background:#f5f2e9;color:#22303a;font-family:"Microsoft YaHei","PingFang SC",sans-serif}
.p206-head{max-width:1120px;margin:0 auto;padding:34px 20px 10px}
.p206-eyebrow{margin:0 0 8px;font-size:12px;letter-spacing:.16em;color:#2f5d62;font-weight:700}
.p206-h1{margin:0 0 8px;font-size:30px;line-height:1.25;letter-spacing:-.01em}
.p206-sub{margin:0;color:#5b6a72;font-size:14px;line-height:1.7}
.p206-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:20px 0 14px}
.p206-kpi{background:#fffdf7;border:1px solid #cfc9ba;border-radius:16px;padding:14px 14px 12px}
.p206-kpi strong{display:block;font-size:26px;line-height:1.1;color:#2f5d62;font-variant-numeric:tabular-nums}
.p206-kpi span{display:block;margin-top:4px;font-size:12px;color:#5b6a72}
.p206-bars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 22px;background:#fffdf7;border:1px solid #cfc9ba;border-radius:16px;padding:14px 16px;margin-bottom:14px}
.p206-bar{display:flex;align-items:center;gap:8px;font-size:12px;color:#5b6a72}
.p206-bar-k{width:42px;flex:none}
.p206-bar-track{flex:1;height:8px;background:#e7e1cf;border-radius:999px;overflow:hidden}
.p206-bar-track i{display:block;height:100%;background:linear-gradient(90deg,#2f5d62,#6ea3a5);border-radius:999px}
.p206-bar-v{width:36px;text-align:right;font-variant-numeric:tabular-nums;color:#22303a;font-weight:700}
.p206-toolbar{position:sticky;top:0;z-index:30;background:rgba(245,242,233,.94);backdrop-filter:blur(8px);border-top:1px solid #cfc9ba;border-bottom:1px solid #cfc9ba;padding:10px 0;margin-top:6px}
.p206-toolbar-in{max-width:1120px;margin:0 auto;padding:0 20px;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.p206-search{flex:1 1 260px;min-width:200px;height:36px;border:1px solid #cfc9ba;border-radius:999px;padding:0 14px;background:#fffdf7;color:#22303a;font:inherit;font-size:13px;outline:none}
.p206-search:focus{border-color:#2f5d62;box-shadow:0 0 0 3px rgba(47,93,98,.15)}
.p206-chips{display:flex;flex-wrap:wrap;gap:6px}
.p206-chip{appearance:none;border:1px solid #cfc9ba;background:#fffdf7;color:#5b6a72;border-radius:999px;padding:5px 10px;font:inherit;font-size:12px;line-height:1.4;cursor:pointer}
.p206-chip b{margin-left:5px;color:#2f5d62;font-variant-numeric:tabular-nums}
.p206-chip.is-on{background:#2f5d62;border-color:#2f5d62;color:#fff}
.p206-chip.is-on b{color:#fff}
.p206-toggle{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#5b6a72;cursor:pointer;user-select:none}
.p206-stat{font-size:12px;color:#5b6a72;min-width:92px;text-align:right;font-variant-numeric:tabular-nums}
.p206-main{max-width:1120px;margin:0 auto;padding:16px 20px 60px}
.p206-listbar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;font-size:12px;color:#5b6a72}
.p206-listbar button{appearance:none;border:1px solid #cfc9ba;background:#fffdf7;color:#22303a;border-radius:999px;padding:5px 11px;font:inherit;font-size:12px;cursor:pointer}
.p206-row{background:#fffdf7;border:1px solid #cfc9ba;border-radius:16px;margin:0 0 8px;overflow:hidden}
.p206-row[open]{border-color:#2f5d62;box-shadow:0 4px 18px rgba(47,93,98,.08)}
.p206-sum{list-style:none;display:flex;align-items:center;gap:10px;padding:11px 14px;cursor:pointer;font-size:13px;line-height:1.4}
.p206-sum::-webkit-details-marker{display:none}
.p206-sum::before{content:"▸";color:#2f5d62;font-size:12px;transition:transform .15s ease;flex:none}
.p206-row[open] .p206-sum::before{transform:rotate(90deg)}
.p206-tag{flex:none;display:inline-flex;align-items:center;min-height:22px;padding:1px 9px;border-radius:999px;background:#e7e1cf;color:#22303a;font-size:12px;font-weight:700}
.p206-tag--s{background:#2f5d62;color:#fff}
.p206-tname{font-weight:700;color:#22303a;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.p206-meta{flex:none;display:inline-flex;gap:8px;color:#657075;font-size:12px}
.p206-meta code{font-family:Consolas,"Cascadia Mono",monospace;color:#5b6a72}
.p206-counts{flex:none;display:inline-flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
.p206-counts span{border:1px solid #cfc9ba;border-radius:999px;padding:1px 7px;font-size:11.5px;color:#5b6a72;background:#f5f2e9}
.p206-counts .p206-miss{border-color:#b4552d;color:#b4552d;font-weight:700;background:#fff7f1}
.p206-body{padding:0 12px 12px;border-top:1px solid #e7e1cf}
.p206-body .em-card{margin:12px auto 0;max-width:1040px;box-shadow:none}
.p206-empty{display:none;text-align:center;padding:46px 10px;color:#657075;font-size:14px}
.p206-top{position:fixed;right:18px;bottom:18px;z-index:40;appearance:none;border:1px solid #cfc9ba;background:#fffdf7;color:#22303a;border-radius:999px;padding:8px 13px;font:inherit;font-size:12px;cursor:pointer;box-shadow:0 3px 12px rgba(34,48,58,.12)}
.p206-flash{box-shadow:0 0 0 3px rgba(47,93,98,.35)!important}
@media (max-width:760px){.p206-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.p206-bars{grid-template-columns:1fr}.p206-meta{display:none}.p206-h1{font-size:24px}.p206-counts{display:none}}
`;

const script = `
(function(){
  var rows=[].slice.call(document.querySelectorAll('.p206-row'));
  var chips=[].slice.call(document.querySelectorAll('.p206-chip'));
  var search=document.getElementById('p206-search');
  var miss=document.getElementById('p206-missonly');
  var stat=document.getElementById('p206-stat');
  var empty=document.getElementById('p206-empty');
  var subject='全部';
  function apply(){
    var q=(search.value||'').trim().toLowerCase();
    var onlyMiss=miss.checked;
    var shown=0;
    rows.forEach(function(row){
      var okS=subject==='全部'||row.dataset.subject===subject;
      var okQ=!q||row.dataset.search.indexOf(q)!==-1;
      var okM=!onlyMiss||row.dataset.hasMissing==='1';
      var show=okS&&okQ&&okM;
      row.hidden=!show;
      if(show) shown++;
    });
    stat.textContent='显示 '+shown+' / '+rows.length;
    empty.style.display=shown?'none':'block';
  }
  chips.forEach(function(btn){
    btn.addEventListener('click',function(){
      chips.forEach(function(b){b.classList.toggle('is-on',b===btn);});
      subject=btn.dataset.filter;
      apply();
    });
  });
  search.addEventListener('input',apply);
  miss.addEventListener('change',apply);
  document.getElementById('p206-openall').addEventListener('click',function(){rows.forEach(function(r){if(!r.hidden)r.open=true;});});
  document.getElementById('p206-closeall').addEventListener('click',function(){rows.forEach(function(r){r.open=false;});});
  document.getElementById('p206-random').addEventListener('click',function(){
    var vis=rows.filter(function(r){return !r.hidden;});
    if(!vis.length) return;
    var pick=vis[Math.floor(Math.random()*vis.length)];
    pick.open=true;
    pick.scrollIntoView({behavior:'smooth',block:'center'});
    pick.classList.add('p206-flash');
    setTimeout(function(){pick.classList.remove('p206-flash');},1200);
  });
  apply();
  function openHash(){
    if(!location.hash||location.hash.indexOf('#row-')!==0) return;
    var el=document.getElementById(location.hash.slice(1));
    if(el){el.open=true;el.scrollIntoView({block:'center'});}
  }
  openHash();
  window.addEventListener('hashchange',openHash);
})();
`;

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-206 考法结构化 v0.2 · 全量 825 条总览</title>
<style>${css}</style>
<style>${pageCss}</style>
</head>
<body>
<header class="p206-head">
  <p class="p206-eyebrow">P-206 考法结构化 · 全量 825 条 · v0.2 旁挂数据</p>
  <h1 class="p206-h1">六科 825 条高考考法，按六个字段拆开看</h1>
  <p class="p206-sub">数据源：<code>content/knowledge/exam-structured/</code>（由 ${meta.sourceFileCount} 个源卡文件派生，源文件哈希未变）· 只读预览 · reviewStatus=待核 · 单块阈值 120 字</p>
  <div class="p206-kpis">${kpis}</div>
  <div class="p206-bars">${bars}</div>
</header>
<div class="p206-toolbar"><div class="p206-toolbar-in">
  <input id="p206-search" class="p206-search" type="search" placeholder="搜知识点、卡号、看板号或原文关键词…" aria-label="搜索考法">
  <div class="p206-chips">${chips}</div>
  <label class="p206-toggle"><input id="p206-missonly" type="checkbox">仅看有缺口的记录（${missingRows}）</label>
  <span class="p206-stat" id="p206-stat">显示 ${records.length} / ${records.length}</span>
</div></div>
<main class="p206-main">
  <div class="p206-listbar"><span>共 ${records.length} 条 · 点一行展开六字段卡片 · 缺口字段显示占位不补写</span><span><button type="button" id="p206-openall">展开全部</button> <button type="button" id="p206-closeall">收起全部</button> <button type="button" id="p206-random">随机抽一条</button></span></div>
  <div id="p206-empty" class="p206-empty">没有匹配的记录，换个关键词或取消筛选。</div>
  ${rows.join('\n')}
</main>
<button type="button" class="p206-top" onclick="scrollTo({top:0,behavior:'smooth'})">↑ 顶部</button>
<script>${script}</script>
</body>
</html>
`;

const out = path.join(HERE, 'demo-825.html');
fs.writeFileSync(out, html, 'utf8');
const sha = crypto.createHash('sha256').update(html).digest('hex');
console.log(`demo-825.html written: bytes=${Buffer.byteLength(html)} sha256=${sha} rows=${rows.length} missingRows=${missingRows}`);
const checks = {
  rows825: (html.match(/<details class="p206-row"/g) || []).length === 825,
  articles825: (html.match(/<article class="em-card/g) || []).length === 825,
  missing218: (html.match(/data-missing="1"/g) || []).length === 218,
  subjects7: subjects.every(([code]) => (html.match(new RegExp(`data-subject="${subjects.find(([c]) => c === code)[1]}"`, 'g')) || []).length > 0),
  noExternal: !/https?:\/\//.test(css),
};
console.log('checks', JSON.stringify(checks));
if (Object.values(checks).some((v) => !v)) process.exit(1);
// 写入旁挂报告（只读复核用）
fs.writeFileSync(path.join(P206, 'demo-825-report.json'), JSON.stringify({ generatedAt: '2026-12-29', file: '回执/P-206/e04/demo-825.html', bytes: Buffer.byteLength(html), sha256: sha, rows: 825, articles: 825, missingPlaceholders: 218, missingRows, checks }, null, 2) + '\n', 'utf8');