import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '../..');
const content = path.join(root, 'content');
const outDir = path.join(root, '应用-v2/shadow');
fs.mkdirSync(outDir, { recursive: true });

const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));

// 全量影子页：43 个板块，不再只取 7 个试点。
// 板块类型以源仓 board.template 为准；YY-B08 语言基础保留“语言型”语义。
const boardIndex = read(path.join(content, 'indexes/board-index.json'));
const TEMPLATE_KIND = {
  concept: '概念型',
  method: '方法型',
  problem: '题型型',
  reading: '阅读型',
  writing: '写作型',
  experiment: '实验型'
};
const KIND_OVERRIDE = { 'YY-B08': '语言型' };
const PILOT = boardIndex.boards.map(b => ({
  id: b.id,
  kind: KIND_OVERRIDE[b.id] || TEMPLATE_KIND[b.template] || b.template
}));

const METHOD_FOR_KIND = {
  '概念型': 'se.five-step',
  '方法型': 'se.three-knives',
  '题型型': 'se.six-questions',
  '阅读型': 'logic.eight-ring',
  '写作型': 'se.seven-elements',
  '实验型': 'se.v-model',
  '语言型': 'logic.four-laws'
};

const source = read(path.join(root, '学业工作台-数据-v3.8.11.json'));
const sourceCards = source.cards || {};

function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}
const sha = s => 'sha256:' + crypto.createHash('sha256').update(s).digest('hex');

const boards = [];
const parityBoards = [];
for (const p of PILOT) {
  const file = path.join(content, 'knowledge/boards', `${p.id}.json`);
  const b = read(file);
  const src = Object.values(sourceCards).filter(c => c && c.bid === p.id);
  const contentIds = new Set(b.cards.map(c => c.id));
  const sourceIds = new Set(src.map(c => c.id));
  const missing = [...sourceIds].filter(id => !contentIds.has(id));
  const extra = [...contentIds].filter(id => !sourceIds.has(id));
  const changed = [];
  const changedProv = [];
  const changedReal = [];
  for (const c of b.cards) {
    const s = sourceCards[c.id];
    if (!s) continue;
    if (stable(c) !== stable(s)) {
      changed.push(c.id);
      const c2 = { ...c }, s2 = { ...s };
      delete c2.prov; delete s2.prov;
      if (stable(c2) === stable(s2)) changedProv.push(c.id); else changedReal.push(c.id);
    }
  }
  const contentText = b.cards.map(c => stable(c)).sort().join('\n');
  const sourceText = src.map(c => stable(c)).sort().join('\n');
  const report = {
    id: p.id,
    kind: p.kind,
    title: b.board.title,
    subject: b.board.subject,
    contentCards: b.cards.length,
    sourceCards: src.length,
    missing,
    extra,
    changed,
    changedProv,
    changedReal,
    contentHash: sha(contentText),
    sourceHash: sha(sourceText),
    pass: missing.length === 0 && extra.length === 0 && changedReal.length === 0 && b.cards.length === src.length
  };
  parityBoards.push(report);
  boards.push({
    id: b.board.id,
    kind: p.kind,
    title: b.board.title,
    subject: b.board.subject,
    code: b.board.code || '',
    declaredCount: b.board.declaredCount,
    cardCount: b.cards.length,
    contentHash: b.contentHash,
    cards: b.cards
  });
}

const totals = {
  boards: parityBoards.length,
  cards: parityBoards.reduce((n, b) => n + b.contentCards, 0),
  changed: parityBoards.reduce((n, b) => n + b.changed.length, 0),
  changedProv: parityBoards.reduce((n, b) => n + b.changedProv.length, 0),
  changedReal: parityBoards.reduce((n, b) => n + b.changedReal.length, 0),
  missing: parityBoards.reduce((n, b) => n + b.missing.length, 0),
  extra: parityBoards.reduce((n, b) => n + b.extra.length, 0),
  pass: parityBoards.every(b => b.pass)
};
const report = {
  schemaVersion: 'shadow/v1',
  kind: 'm2-shadow-parity',
  generatedAt: new Date().toISOString(),
  source: 'content/knowledge/boards/*.json ↔ 学业工作台-数据-v3.8.11.json#cards',
  note: '本报告校验“源仓抽取是否与旧数据逐卡一致”，覆盖 43 个板块；changedProv 为新增 prov 字段，changedReal 为正文/元数据真实差异；不校验旧页面 DOM 的视觉呈现。',
  scope: 'all-43-boards',
  pilot: PILOT,
  boards: parityBoards,
  totals
};
fs.writeFileSync(path.join(content, 'reports/m2-shadow-parity.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');

const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const json = JSON.stringify(boards).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>知识库 · 全量影子页</title>
<style>
:root{--paper:#f5f1e8;--paper2:#fbf8f1;--ink:#1c2523;--ink2:#48534e;--ink3:#7d8782;--line:#d9d2c3;--teal:#0f766e;--teal2:#d9f0eb;--amber:#a16207;--amber2:#fdf0d5;--red:#9f3232;--blue:#2d5f8b;--shadow:0 16px 50px rgba(31,41,36,.08);--serif:"Noto Serif SC","Songti SC","SimSun",serif;--sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--sans);line-height:1.65}
a{color:var(--teal);text-decoration:none}.top{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 22px;background:rgba(245,241,232,.92);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:10px;min-width:0}.mark{width:28px;height:28px;border:1px solid var(--ink);border-radius:50%;display:grid;place-items:center;font-family:var(--serif);font-size:13px;background:var(--paper2)}
.brand b{font-family:var(--serif);letter-spacing:.06em;font-size:15px}.brand span{color:var(--ink3);font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.top .right{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pill{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);border-radius:999px;padding:3px 9px;font-size:10.5px;color:var(--ink2);background:var(--paper2);white-space:nowrap}
.pill.teal{border-color:#9fd3ca;background:var(--teal2);color:#0b5f58}.pill.amber{border-color:#e8c98b;background:var(--amber2);color:var(--amber)}.pill.red{border-color:#e0b0b0;background:#fbe8e8;color:var(--red)}.pill.blue{border-color:#b9cfe2;background:#e8f0f7;color:var(--blue)}
.layout{display:grid;grid-template-columns:250px minmax(0,1fr);max-width:1280px;margin:0 auto;gap:0;padding:0 22px}
aside{position:sticky;top:57px;align-self:start;height:calc(100vh - 57px);overflow:auto;padding:26px 18px 40px 0;border-right:1px solid var(--line)}
aside h2{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--ink3);margin:0 0 10px}
.nav{display:flex;flex-direction:column;gap:6px}.nav button{all:unset;cursor:pointer;display:flex;justify-content:space-between;gap:10px;padding:10px 11px;border-radius:10px;border:1px solid transparent;color:var(--ink2)}
.nav button:hover{background:var(--paper2);border-color:var(--line)}.nav button.on{background:var(--paper2);border-color:var(--ink);box-shadow:var(--shadow)}.nav b{font-size:12.5px;color:var(--ink);font-weight:650}.nav small{display:block;font-size:10px;color:var(--ink3);margin-top:2px}.nav .n{font-family:var(--serif);font-size:18px;color:var(--ink3);line-height:1}
.side-note{margin-top:22px;padding-top:16px;border-top:1px solid var(--line);font-size:11px;color:var(--ink3)}.side-note b{color:var(--ink2)}
main{padding:34px 0 80px 30px;min-width:0}
.hero{border-bottom:1px solid var(--line);padding-bottom:24px;margin-bottom:20px}
.kicker{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--teal);margin-bottom:8px}
h1{font-family:var(--serif);font-size:clamp(30px,4vw,48px);line-height:1.12;letter-spacing:.04em;margin:0 0 10px;font-weight:600}
.sub{max-width:760px;color:var(--ink2);font-size:13px}.meta{display:flex;gap:7px;flex-wrap:wrap;margin-top:14px}
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:18px 0 14px;flex-wrap:wrap}
.toolbar input{width:min(360px,100%);border:1px solid var(--line);border-radius:10px;background:var(--paper2);padding:9px 12px;color:var(--ink);font:inherit;font-size:12.5px;outline:none}
.toolbar input:focus{border-color:var(--teal);box-shadow:0 0 0 3px rgba(15,118,110,.12)}
.count{font-size:11px;color:var(--ink3)}
.cards{display:flex;flex-direction:column;gap:12px}
.card{background:var(--paper2);border:1px solid var(--line);border-radius:14px;padding:18px 20px;box-shadow:0 6px 20px rgba(31,41,36,.03)}
.card:hover{border-color:#bfb7a6}.card .head{display:flex;align-items:flex-start;gap:12px;justify-content:space-between}
.card .idx{font-family:var(--serif);font-size:11px;color:var(--ink3);min-width:34px;padding-top:2px}
.card h3{font-family:var(--serif);font-size:19px;line-height:1.35;margin:0;font-weight:600;letter-spacing:.02em;flex:1}
.card .tags{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
.card .body{margin:10px 0 0 46px;color:var(--ink2);font-size:13.5px;white-space:pre-wrap;word-break:break-word}
.card .body.empty{color:var(--ink3);font-style:italic}
.card .preview{display:block;margin-top:6px;font-style:normal;color:var(--ink2);font-size:12.5px;line-height:1.6}
.card details{margin:10px 0 0 46px;border-top:1px dashed var(--line);padding-top:8px}
.card summary{cursor:pointer;color:var(--teal);font-size:11.5px;list-style:none}.card summary::-webkit-details-marker{display:none}
.card summary:before{content:"＋ ";font-family:var(--serif)}.card details[open] summary:before{content:"－ "}
.kv{margin:8px 0 0;display:grid;grid-template-columns:74px minmax(0,1fr);gap:6px 10px;font-size:11.5px;color:var(--ink2)}
.kv dt{color:var(--ink3)}.kv dd{margin:0;word-break:break-word}
.empty-state{padding:40px;text-align:center;color:var(--ink3);border:1px dashed var(--line);border-radius:14px}
.foot{margin-top:28px;padding-top:14px;border-top:1px solid var(--line);color:var(--ink3);font-size:10.5px}
@media (max-width:860px){.layout{grid-template-columns:1fr;padding:0 14px}aside{position:static;height:auto;border-right:0;border-bottom:1px solid var(--line);padding:12px 0}.side-note{display:none}.nav{flex-direction:row;overflow:auto}.nav button{min-width:150px;padding:8px 10px}main{padding:16px 0 60px}.top{padding:10px 14px}.brand span{display:none}h1{font-size:34px}.hero{padding-bottom:18px;margin-bottom:14px}.card .body,.card details{margin-left:0}.card .head{flex-wrap:wrap}.card .tags{justify-content:flex-start}}
</style>
</head>
<body>
<header class="top">
  <div class="brand"><div class="mark">影</div><div><b>学业工作台 · 知识影子页</b><br><span>read-only / content → renderer</span></div></div>
  <div class="right"><span class="pill teal">源仓直出</span><span class="pill">${PILOT.length} 个板块</span><a class="pill blue" href="../index.html#knowledge">返回工作台</a></div>
</header>
<div class="layout">
  <aside>
    <h2>全部板块</h2>
    <div class="nav" id="nav"></div>
    <div class="side-note"><b>这一页证明什么</b><br>43 个板块、${totals.cards} 张卡都能从 <code>content/</code> 重新渲染，不依赖 10MB 旧页面；这是 M5D3 起的生产默认知识入口；仍保持只读语义，正文不在此编辑。</div>
    <div class="side-note"><b>未证明什么</b><br>已补 366 张主题卡/主干概念的 fuzzy 教材定位，仍未经逐句核对；28 道主观题已按 ref 整理参考答法（ref-derived），官方答案仍待核对；旧页 DOM 只做结构对照。</div>
  </aside>
  <main>
    <div class="hero">
      <div class="kicker" id="kicker"></div>
      <h1 id="title"></h1>
      <div class="sub" id="sub"></div>
      <div class="meta" id="meta"></div>
    </div>
    <div class="toolbar"><input id="q" placeholder="在本板块内搜索标题 / 正文 / 来源" autocomplete="off"><div class="count" id="count"></div></div>
    <div class="cards" id="cards"></div>
    <div class="foot">全量只读影子页 · 43 个板块 · 数据来自 <code>content/knowledge/boards/</code> · 生成于 <span id="gen"></span> · M5D3 起为默认知识入口</div>
  </main>
</div>
<script type="application/json" id="shadow-data">${json}</script>
<script>
const DATA = JSON.parse(document.getElementById('shadow-data').textContent);
const METHOD_FOR_KIND = ${JSON.stringify(METHOD_FOR_KIND)};
const state = { id: (location.hash || '').replace('#','') || DATA[0].id, q: '' };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt = n => n.toLocaleString('zh-CN');
const board = () => DATA.find(b => b.id === state.id) || DATA[0];
function provBadge(c){
  const st = c.prov && (c.prov.state || c.prov.st);
  if (!st) return '<span class="pill amber">无来源</span>';
  if (st === 'exact') return '<span class="pill teal">来源 exact</span>';
  if (st === 'none') return '<span class="pill amber">来源 none</span>';
  return '<span class="pill">来源 ' + esc(st) + '</span>';
}
function kindBadge(c){
  const k = String(c.kind || '');
  if (/FRAG|OCR/.test(k)) return '<span class="pill red">' + esc(k) + '</span>';
  if (/英语条目|语文条目/.test(k)) return '<span class="pill amber">条目型</span>';
  return '';
}
function cardHtml(c, i){
  const title = c.disp_name || c.c || c.id;
  const rawEx = c.ex && String(c.ex).trim();
  const isTextbook = /^【教材原文回查还原/.test(rawEx || '');
  const ex = (rawEx || '').replace(/^【教材原文回查还原[^】]*】\s*/, '');
  const hasEx = !!ex;
  const g = c.gsrc || {};
  const preview = !hasEx ? String(g.value || g.gaokao || '').slice(0, 120) : '';
  const body = hasEx ? esc(ex) : '本条为条目型：无独立正文。' + (preview ? '<span class="preview">' + esc(preview) + (preview.length >= 120 ? '…' : '') + '</span>' : '展开看考法与定位。');
  const kv = [];
  if (g.gaokao) kv.push(['考法', g.gaokao]);
  if (g.value) kv.push(['定位', g.value]);
  if (c.base) kv.push(['教材', c.base]);
  if (g.src_name) kv.push(['来源', g.src_name]);
  if (c.term && (c.term.en || c.term.abbr)) kv.push(['术语', [c.term.en, c.term.abbr].filter(Boolean).join(' · ')]);
  const details = kv.length ? '<details><summary>考法 / 定位 / 来源</summary><dl class="kv">' + kv.map(([k,v]) => '<dt>' + k + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl></details>' : '';
  return '<article class="card" data-search="' + esc([c.id,title,c.c,c.ex,g.gaokao,g.value,c.base].filter(Boolean).join(' ').toLowerCase()) + '">'
    + '<div class="head"><div class="idx">' + String(i+1).padStart(2,'0') + '</div><h3>' + esc(title) + '</h3><div class="tags">'
    + (isTextbook ? '<span class="pill teal">教材原文</span>' : '') + (c.kind ? '<span class="pill">' + esc(c.kind) + '</span>' : '') + kindBadge(c) + provBadge(c)
    + '</div></div><div class="body' + (hasEx?'':' empty') + '">' + body + '</div>' + details + '</article>';
}
function renderNav(){
  $('nav').innerHTML = DATA.map(b => '<button class="' + (b.id===state.id?'on':'') + '" data-id="' + esc(b.id) + '"><span><b>' + esc(b.title) + '</b><small>' + esc(b.subject) + ' · ' + esc(b.kind) + '</small></span><span class="n">' + fmt(b.cardCount) + '</span></button>').join('');
  $('nav').querySelectorAll('button').forEach(el => el.addEventListener('click', () => { location.hash = el.dataset.id; }));
}
function render(){
  const b = board();
  $('kicker').textContent = 'KNOWLEDGE SHADOW · ' + b.subject + ' · ' + b.kind;
  $('title').textContent = b.title;
  $('sub').textContent = '从 content/ 单板块源文件直接渲染；当前板块 ' + fmt(b.cardCount) + ' 张卡，全量 ' + fmt(DATA.length) + ' 个板块。只读全量影子页，M5D3 起为生产默认知识入口。';
  $('meta').innerHTML = '<span class="pill blue">' + esc(b.id) + '</span><span class="pill">' + fmt(b.cardCount) + ' 卡</span><span class="pill">' + esc(b.contentHash || '').slice(0,19) + '…</span><span class="pill teal">源仓直出</span><a class="pill blue" target="_blank" rel="noopener" href="../index.html?m=' + encodeURIComponent(METHOD_FOR_KIND[b.kind] || 'se.five-step') + '#methods">用方法拆</a>';
  $('gen').textContent = new Date().toLocaleString('zh-CN');
  renderNav();
  const q = state.q.trim().toLowerCase();
  const list = b.cards.filter(c => !q || [c.id,c.disp_name,c.c,c.ex,c.base,c.gsrc&&c.gsrc.gaokao,c.gsrc&&c.gsrc.value].filter(Boolean).join(' ').toLowerCase().includes(q));
  $('count').textContent = q ? '命中 ' + fmt(list.length) + ' / ' + fmt(b.cardCount) : fmt(b.cardCount) + ' 张卡';
  $('cards').innerHTML = list.length ? list.map(cardHtml).join('') : '<div class="empty-state">没有匹配的卡。</div>';
}
$('q').addEventListener('input', e => { state.q = e.target.value; render(); });
window.addEventListener('hashchange', () => { const id = location.hash.replace('#',''); if (DATA.some(b=>b.id===id)) { state.id=id; state.q=''; $('q').value=''; render(); } });
render();
</script>
</body>
</html>`;
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');

const readme = `# 知识库影子页（全量 43 板块）

- 打开：\`应用-v2/shadow/index.html\`（双击即可；无 fetch、无 CDN、无外部依赖）
- 数据：\`content/knowledge/boards/*.json\`
- 范围：43 个板块（概念 / 方法 / 题型 / 阅读 / 写作 / 实验 + 语言条目）
- 对照报告：\`content/reports/m2-shadow-parity.json\`

## 已证明

- ${PILOT.length} 个板块共 ${totals.cards} 张卡可从源仓单板块 JSON 直接渲染。
- 源仓卡与旧数据逐卡一致：changedReal ${totals.changedReal} / changedProv ${totals.changedProv} / missing ${totals.missing} / extra ${totals.extra}。
- 每张卡保留 \`id / c / disp_name / ex / gsrc / base / prov\`，并显示来源与内容债标记。

## 未证明

- 未做旧页面 DOM 的像素级/文本级对比；只核对了源数据。
- 未逐条核对已补 366 张主题卡/主干概念的教材定位是否逐句精确；当前是 fuzzy 节级定位。
- M5D3 起影子页为工作台默认知识入口；旧 \`legacy/解行相应.html\` 保留只读回退，已移入 \`legacy/\`。

## 重新生成

\`\`\`powershell
node content/scripts/render-shadow.mjs
\`\`\`

生成后看 \`content/reports/m2-shadow-parity.json\` 的 \`totals.pass\`。
`;
fs.writeFileSync(path.join(outDir, 'README.md'), readme, 'utf8');

console.log(JSON.stringify({ out: path.join(outDir, 'index.html'), bytes: Buffer.byteLength(html), totals }, null, 2));
if (!totals.pass) process.exitCode = 1;

