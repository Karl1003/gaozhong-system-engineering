#!/usr/bin/env node
/**
 * 把「AI 编程与智能工作产品 · 底层模型全景清单」Markdown
 * 生成与「AI 主题全景」同风格的静态 HTML。
 *
 * 用法：
 *   node build-model-landscape.mjs <input.md> <output.html>
 *
 * 只依赖 Node 内置模块，不引入运行时依赖。
 */
import fs from 'node:fs';
import path from 'node:path';

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('用法: node build-model-landscape.mjs <input.md> <output.html>');
  process.exit(2);
}

const raw = fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, '');
const meta = {};
const fm = raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n/);
if (fm) {
  for (const line of fm[1].split(/\r?\n/)) {
    const m = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (m) meta[m[1]] = m[2].trim();
  }
}

const body = fm ? raw.slice(fm[0].length) : raw;
const lines = body.split(/\r?\n/);

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inline(s) {
  let t = esc(s);
  // 行内代码先占位，避免其中的星号被误判为粗体
  const codes = [];
  t = t.replace(/`([^`]+)`/g, (_, code) => {
    const key = `@@CODE${codes.length}@@`;
    codes.push(`<code>${code}</code>`);
    return key;
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  codes.forEach((html, i) => {
    t = t.replace(`@@CODE${i}@@`, html);
  });
  return t;
}

function tagify(text) {
  const t = String(text).trim();
  if (/^(活跃|已核实)$/.test(t)) return `<span class="tag ok">${inline(t)}</span>`;
  if (/^(公测|开发者预览|预览|内测)$/.test(t)) return `<span class="tag warn">${inline(t)}</span>`;
  if (/^(未证实|需核实|易变|受限)$/.test(t)) return `<span class="tag bad">${inline(t)}</span>`;
  if (/^(免费|开源免费|免费 BYOK|个人免费)$/i.test(t)) return `<span class="tag info">${inline(t)}</span>`;
  return inline(t);
}

function splitTableRow(line) {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return s.split('|').map(x => x.trim());
}

function isTableStart(i) {
  return /^\s*\|/.test(lines[i] || '') &&
    /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i + 1] || '');
}

let sectionIndex = -1;
let h3Index = 0;
const sections = [];
let current = null;
let intro = [];

function pushBlock(block) {
  if (!current) {
    intro.push(block);
  } else {
    current.blocks.push(block);
  }
}

function startSection(title) {
  sectionIndex += 1;
  h3Index = 0;
  const id = `s${sectionIndex}`;
  current = { id, title, blocks: [] };
  sections.push(current);
}

function renderList(items, ordered = false) {
  const tag = ordered ? 'ol' : 'ul';
  const cls = ordered ? 'tight ordered' : 'tight';
  return `<${tag} class="${cls}">${items.map(x => `<li>${inline(x)}</li>`).join('')}</${tag}>`;
}

function renderTable(rows, header, separator) {
  const cols = header.length;
  const wide = cols >= 7 ? ' wide' : '';
  const th = header.map((x, idx) => idx === 0 ? `<th scope="col">${inline(x)}</th>` : `<th scope="col">${inline(x)}</th>`).join('');
  const trs = rows.map((r, ri) => {
    const cells = [];
    for (let c = 0; c < cols; c++) {
      const val = r[c] ?? '';
      const cls = c === 0 ? ' class="nm"' : '';
      cells.push(`<td${cls}>${c === 0 ? inline(val) : tagify(val)}</td>`);
    }
    return `<tr>${cells.join('')}</tr>`;
  }).join('');
  return `<div class="table-wrap${wide}"><table><thead><tr>${th}</tr></thead><tbody>${trs}</tbody></table></div>`;
}

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (/^\s*$/.test(line)) continue;

  if (/^##\s+/.test(line)) {
    startSection(line.replace(/^##\s+/, '').trim());
    continue;
  }
  if (/^###\s+/.test(line)) {
    h3Index += 1;
    const title = line.replace(/^###\s+/, '').trim();
    pushBlock(`<h3 id="${current ? current.id : 'intro'}-${h3Index}">${inline(title)}</h3>`);
    continue;
  }
  if (/^#\s+/.test(line)) {
    // 主标题由页面 hero 承担，不重复输出
    continue;
  }
  if (/^---+\s*$/.test(line)) {
    continue;
  }

  // 表格
  if (isTableStart(i)) {
    const header = splitTableRow(line);
    const separator = lines[i + 1];
    const rows = [];
    i += 2;
    while (i < lines.length && /^\s*\|/.test(lines[i])) {
      rows.push(splitTableRow(lines[i]));
      i++;
    }
    i -= 1;
    pushBlock(renderTable(rows, header, separator));
    continue;
  }

  // 引用块
  if (/^\s*>\s?/.test(line)) {
    const q = [];
    while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
      q.push(lines[i].replace(/^\s*>\s?/, ''));
      i++;
    }
    i -= 1;
    const nonEmpty = q.filter(Boolean);
    const numeric = nonEmpty.filter(x => /^\d+\.\s+/.test(x));
    if (nonEmpty.length && numeric.length === nonEmpty.length) {
      const items = nonEmpty.map(x => x.replace(/^\d+\.\s+/, ''));
      pushBlock(`<div class="note"><div class="note-title">使用说明</div>${renderList(items, true)}</div>`);
    } else if (numeric.length === nonEmpty.length - 1 && !/^\d+\.\s+/.test(nonEmpty[0])) {
      const items = nonEmpty.slice(1).map(x => x.replace(/^\d+\.\s+/, ''));
      pushBlock(`<div class="note"><div class="note-title">${inline(nonEmpty[0])}</div>${renderList(items, true)}</div>`);
    } else {
      const text = nonEmpty.join(' ');
      pushBlock(`<div class="note">${inline(text)}</div>`);
    }
    continue;
  }

  // 无序列表
  if (/^\s*-\s+/.test(line)) {
    const items = [];
    while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
      items.push(lines[i].replace(/^\s*-\s+/, ''));
      i++;
    }
    i -= 1;
    pushBlock(renderList(items));
    continue;
  }

  // 有序列表
  if (/^\s*\d+\.\s+/.test(line)) {
    const items = [];
    while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
      items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
      i++;
    }
    i -= 1;
    pushBlock(renderList(items, true));
    continue;
  }

  // 普通段落：合并相邻行
  const para = [line.trim()];
  while (i + 1 < lines.length) {
    const next = lines[i + 1];
    if (/^\s*$/.test(next) || /^#{1,3}\s+/.test(next) || /^\s*[-|>]\s?/.test(next) || /^\s*\d+\.\s+/.test(next) || /^---+\s*$/.test(next)) break;
    para.push(next.trim());
    i++;
  }
  pushBlock(`<p>${inline(para.join(' '))}</p>`);
}

const navLabels = sections.map((s, i) => {
  const label = s.title.replace(/^\d+\.\s*/, '');
  return { id: s.id, label: label.length > 14 ? label.slice(0, 14) + '…' : label };
});

const toc = sections.map((s, i) => {
  const label = s.title.replace(/^\d+\.\s*/, '');
  return `<a href="#${s.id}"><span>${String(i).padStart(2, '0')}</span>${inline(label)}</a>`;
}).join('');

const sectionHtml = sections.map((s) => {
  const label = s.title.replace(/^\d+\.\s*/, '');
  return `<section class="md-section" id="${s.id}">
    <div class="section-head"><span class="sec-no">${String(sections.indexOf(s)).padStart(2, '0')}</span><h2>${inline(label)}</h2></div>
    ${s.blocks.join('\n')}
  </section>`;
}).join('\n');

const introHtml = intro.length ? `<div class="intro">${intro.join('\n')}</div>` : '';

const version = meta.version || '1.0.0';
const updated = meta.updated || '2026-12-04';
const confidence = meta.data_confidence || '中高（多源交叉）';

const html = `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>底层模型全景 · 建设区</title>
<meta name="description" content="AI 编程与智能工作产品 · 底层模型全景清单。12 个编程产品、8 个办公产品、闭源与开源模型、共用关系、基准与定价。">
<style>
:root{
  color-scheme:light;
  --bg:#f4f6fb;--panel:#fff;--panel2:#f8faff;
  --ink:#1a2130;--ink2:#4c5668;--muted:#69758a;
  --line:#dfe5ef;--line-soft:#edf1f7;
  --brand:#3b52c4;--brand2:#6d4aff;--brand-deep:#26378f;
  --soft:#eef2ff;--soft2:#e4eaff;
  --ok:#0b6e3c;--ok-bg:#e7f6ed;
  --warn:#8f5200;--warn-bg:#fff4e3;
  --bad:#b42318;--bad-bg:#fff0ee;
  --info:#1556ad;--info-bg:#e8f1ff;
  --code:#f3f5fa;--mark:#fff0b8;
  --shadow:0 1px 2px rgba(20,30,60,.05),0 10px 30px rgba(20,30,60,.06);
  --shadow-sm:0 1px 3px rgba(20,30,60,.06);
  --r:10px;--r-lg:16px;--pill:999px;
}
html[data-theme="dark"]{
  color-scheme:dark;
  --bg:#0e1320;--panel:#151c2c;--panel2:#111827;
  --ink:#e8edf7;--ink2:#b3bfd4;--muted:#8795ad;
  --line:#2a3448;--line-soft:#202a3c;
  --brand:#8ea2ff;--brand2:#b49aff;--brand-deep:#c7d2ff;
  --soft:#1b2540;--soft2:#223054;
  --ok:#72d9a3;--ok-bg:#123326;
  --warn:#f3c26b;--warn-bg:#332611;
  --bad:#ff9b91;--bad-bg:#3a1d1b;
  --info:#8fc1ff;--info-bg:#122944;
  --code:#202a3c;--mark:#5a4a18;
  --shadow:0 1px 2px rgba(0,0,0,.2),0 12px 34px rgba(0,0,0,.28);
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--ink);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei UI","Microsoft YaHei",sans-serif;
  font-size:14px;line-height:1.78;-webkit-font-smoothing:antialiased}
a{color:var(--brand);text-decoration-thickness:1px;text-underline-offset:3px}
a:hover{text-decoration:underline}
strong,b{font-weight:800}
code{background:var(--code);padding:1px 6px;border-radius:6px;font-size:11.8px;color:#b02a63;border:1px solid var(--line-soft);white-space:nowrap}
html[data-theme="dark"] code{color:#ff9cc4}
.topbar{position:sticky;top:0;z-index:50;background:color-mix(in srgb,var(--panel) 94%,transparent);
  backdrop-filter:blur(12px);border-bottom:1px solid var(--line);box-shadow:0 2px 14px rgba(20,30,60,.05)}
.topbar .inner{max-width:1280px;margin:0 auto;padding:10px 22px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:8px;text-decoration:none;color:var(--brand-deep);font-weight:800;white-space:nowrap}
.brand .mark{width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 3px 10px rgba(59,82,196,.28)}
.crumb{color:var(--muted);font-size:12px;white-space:nowrap}
.topnav{display:flex;gap:3px;flex-wrap:wrap;max-width:720px}
.topnav a{padding:6px 10px;border-radius:8px;text-decoration:none;color:var(--ink2);font-size:12.5px;font-weight:650;white-space:nowrap}
.topnav a:hover{background:var(--soft);color:var(--brand);text-decoration:none}
.spacer{flex:1}
.iconbtn{border:1px solid var(--line);background:var(--panel);color:var(--ink2);border-radius:8px;width:32px;height:32px;cursor:pointer;font-size:15px}
.iconbtn:hover{border-color:var(--brand);color:var(--brand);background:var(--soft)}
.back{font-size:12.5px;font-weight:700;text-decoration:none;padding:6px 11px;border:1px solid var(--line);border-radius:8px;white-space:nowrap;background:var(--panel)}
.back:hover{background:var(--soft);text-decoration:none}
.wrap{max-width:1280px;margin:0 auto;padding:0 22px 80px}
.hero{position:relative;overflow:hidden;margin:24px 0 14px;padding:38px 42px 34px;border-radius:22px;color:#fff;
  background:linear-gradient(125deg,#1d2b68 0%,#313a9c 45%,#6d4aff 100%);box-shadow:var(--shadow)}
.hero::after{content:"";position:absolute;right:-80px;top:-120px;width:420px;height:420px;border-radius:50%;
  background:radial-gradient(circle,rgba(255,255,255,.2),transparent 66%);pointer-events:none}
.hero .eyebrow{font-size:11.5px;letter-spacing:.18em;text-transform:uppercase;opacity:.78;font-weight:700}
.hero h1{margin:10px 0 8px;font-size:34px;line-height:1.24;letter-spacing:.3px;font-weight:850}
.hero h1 em{font-style:normal;color:#d8d4ff}
.hero p{margin:0;max-width:880px;font-size:14.5px;line-height:1.8;opacity:.92}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.chips span{padding:5px 12px;border-radius:var(--pill);background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.2);font-size:12px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:16px 0 18px}
.stat{background:var(--panel);border:1px solid var(--line);border-radius:var(--r-lg);padding:15px 17px;box-shadow:var(--shadow-sm)}
.stat b{display:block;font-size:25px;line-height:1.15;color:var(--brand-deep);letter-spacing:-.3px}
.stat span{display:block;font-size:11.5px;color:var(--muted);margin-top:3px}
.intro{background:var(--panel);border:1px solid var(--line);border-radius:var(--r-lg);padding:20px 24px;margin:16px 0;box-shadow:var(--shadow-sm)}
.intro .note{margin:0}
.toc{background:var(--panel);border:1px solid var(--line);border-radius:var(--r-lg);padding:18px 22px;margin:16px 0 20px;box-shadow:var(--shadow-sm)}
.toc h2{margin:0 0 10px;font-size:13px;color:var(--muted);letter-spacing:.08em;text-transform:uppercase}
.toc-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.toc a{display:flex;gap:8px;align-items:baseline;text-decoration:none;color:var(--ink2);padding:7px 9px;border-radius:8px;font-size:12.5px;line-height:1.45}
.toc a:hover{background:var(--soft);color:var(--brand);text-decoration:none}
.toc a span{font-size:10px;color:var(--muted);font-variant-numeric:tabular-nums;flex:none}
.md-section{background:var(--panel);border:1px solid var(--line);border-radius:var(--r-lg);padding:24px 28px 26px;margin:16px 0;box-shadow:var(--shadow-sm);scroll-margin-top:74px}
.section-head{display:flex;align-items:flex-start;gap:12px;padding-bottom:12px;border-bottom:1px solid var(--line-soft);margin-bottom:14px}
.sec-no{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;border-radius:9px;background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;font-size:12px;font-weight:800;flex:none}
.md-section h2{margin:1px 0 0;font-size:20px;line-height:1.35;letter-spacing:.1px}
.md-section h3{margin:24px 0 9px;font-size:15.5px;line-height:1.5;color:var(--brand-deep);padding-left:10px;border-left:3px solid var(--brand)}
.md-section h3:first-of-type{margin-top:14px}
.md-section p{margin:10px 0;color:var(--ink2);font-size:13.8px;line-height:1.8}
.md-section p strong,.md-section li strong{color:var(--ink)}
.md-section ul.tight,.md-section ol.tight{margin:10px 0 14px;padding-left:22px}
.md-section ul.tight li,.md-section ol.tight li{margin:5px 0;color:var(--ink2);line-height:1.75}
.note{background:var(--warn-bg);border-left:4px solid var(--warn);border-radius:0 10px 10px 0;padding:12px 16px;margin:14px 0;color:var(--ink2);font-size:13px;line-height:1.75}
.note-title{font-size:11px;font-weight:800;letter-spacing:.1em;color:var(--warn);text-transform:uppercase;margin-bottom:4px}
.note ol{margin:7px 0 0;padding-left:20px}
.note li{margin:3px 0}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;margin:14px 0 18px;background:var(--panel);box-shadow:var(--shadow-sm)}
table{width:100%;border-collapse:collapse;font-size:12.6px;line-height:1.62;min-width:620px}
.table-wrap.wide table{min-width:980px;font-size:12.1px}
th,td{border-bottom:1px solid var(--line-soft);border-right:1px solid var(--line-soft);padding:8px 10px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
th:last-child,td:last-child{border-right:0}
th{position:sticky;top:0;background:var(--soft);color:var(--brand-deep);font-weight:800;white-space:nowrap;z-index:1}
td.nm{font-weight:750;color:var(--ink);background:var(--panel2)}
tbody tr:nth-child(even) td{background:color-mix(in srgb,var(--panel2) 72%,var(--panel))}
tbody tr:hover td{background:var(--soft)}
.tag{display:inline-block;padding:1px 7px;border-radius:6px;font-size:10.5px;font-weight:800;line-height:1.7;white-space:nowrap}
.tag.ok{background:var(--ok-bg);color:var(--ok)}
.tag.warn{background:var(--warn-bg);color:var(--warn)}
.tag.bad{background:var(--bad-bg);color:var(--bad)}
.tag.info{background:var(--info-bg);color:var(--info)}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:12px;line-height:1.8;text-align:center;padding:22px 10px 10px;margin-top:28px}
.to-top{position:fixed;right:22px;bottom:22px;width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:var(--panel);color:var(--brand);font-size:16px;cursor:pointer;box-shadow:var(--shadow);display:none;z-index:60}
.to-top.show{display:block}
@media(max-width:920px){
  .topnav{display:none}.hero{padding:28px 24px}.hero h1{font-size:27px}
  .stats{grid-template-columns:repeat(2,1fr)}.toc-grid{grid-template-columns:repeat(2,1fr)}
  .md-section{padding:20px 18px 22px}.wrap{padding:0 14px 60px}.topbar .inner{padding:9px 14px}
}
@media(max-width:520px){
  .crumb{display:none}.crop{display:none}.hero h1{font-size:24px}.hero p{font-size:13px}
  .stats{gap:7px}.stat{padding:11px 12px}.stat b{font-size:21px}
  .toc-grid{grid-template-columns:1fr}.md-section h2{font-size:18px}
}
@media print{.topbar,.to-top{display:none}.md-section{break-inside:avoid;box-shadow:none}}
</style>
</head>
<body>
<header class="topbar">
  <div class="inner">
    <a class="brand" href="AI主题全景.html"><span class="mark">◈</span><span>建设区</span></a>
    <span class="crumb">/ 元知识 · 底层模型全景</span>
    <nav class="topnav">${navLabels.map(n => `<a href="#${n.id}">${inline(n.label)}</a>`).join('')}</nav>
    <span class="spacer"></span>
    <button class="iconbtn" id="themeBtn" type="button" title="切换主题" aria-label="切换主题">◐</button>
    <a class="back" href="AI主题全景.html">← 返回全景</a>
  </div>
</header>
<main class="wrap">
  <section class="hero">
    <div class="eyebrow">Build Zone · Model Landscape</div>
    <h1>AI 编程与智能工作产品<br><em>底层模型全景</em></h1>
    <p>把产品、底层模型、共用关系、基准与定价放在同一张图上看。先看结论，再按产品、模型、开源生态和风险逐层下钻；所有数字都是 ${updated} 快照，不代替官方当期文档。</p>
    <div class="chips">
      <span>2026-12-04 快照</span><span>12 编程产品 · 8 办公产品</span><span>闭源 + 开源双清单</span><span>数据置信度：${inline(confidence)}</span><span>版本 ${version}</span>
    </div>
  </section>
  <div class="stats">
    <div class="stat"><b>12</b><span>编程类产品档案</span></div>
    <div class="stat"><b>8</b><span>智能工作产品档案</span></div>
    <div class="stat"><b>20+</b><span>闭源 / 开源模型条目</span></div>
    <div class="stat"><b>20</b><span>交叉核对来源</span></div>
  </div>
  ${introHtml}
  <nav class="toc"><h2>目录 · Contents</h2><div class="toc-grid">${toc}</div></nav>
  ${sectionHtml}
  <footer>建设区 · 元知识 / 底层模型全景 · 数据快照 ${updated} · 本页由 Markdown 清单生成，不构成采购或投资建议。<br>价格、模型代次、在售状态与榜单位次变动快，落地前请以厂商官方页复核。</footer>
</main>
<button class="to-top" id="toTop" type="button" title="返回顶部">↑</button>
<script>
(function(){
  var root=document.documentElement;
  var saved=null;
  try{saved=localStorage.getItem('model-landscape-theme')}catch(e){}
  if(saved){root.dataset.theme=saved}
  var btn=document.getElementById('themeBtn');
  if(btn){btn.addEventListener('click',function(){
    var next=root.dataset.theme==='dark'?'light':'dark';
    root.dataset.theme=next;
    try{localStorage.setItem('model-landscape-theme',next)}catch(e){}
  })}
  var top=document.getElementById('toTop');
  if(top){
    window.addEventListener('scroll',function(){top.classList.toggle('show',window.scrollY>640)},{passive:true});
    top.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
  }
})();
</script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, 'utf8');
console.log(`OK ${output}`);
console.log(`sections=${sections.length} chars=${html.length}`);
