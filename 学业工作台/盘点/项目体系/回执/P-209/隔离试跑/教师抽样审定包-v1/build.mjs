import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../..');
const SRC = path.join(ROOT, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const EXPECTED_SHA = '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783';
const BASE_DATE = '2026-12-31';
const SUBJECTS = ['语文', '数学', '英语', '物理', '化学', '生物'];

const raw = fs.readFileSync(SRC);
const sha = crypto.createHash('sha256').update(raw).digest('hex');
if (sha !== EXPECTED_SHA) throw new Error('v19 数据 SHA 不符：' + sha);
const data = JSON.parse(raw.toString('utf8'));

function pickEvenly(arr, k) {
  if (arr.length <= k) return arr.slice();
  const out = [];
  for (let i = 0; i < k; i += 1) {
    const idx = Math.round((i * (arr.length - 1)) / (k - 1));
    out.push(arr[idx]);
  }
  return Array.from(new Set(out));
}

function pickStratified(cards, k) {
  const groups = new Map();
  for (const c of cards) {
    const key = c.boardName || '未分板块';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(c);
  }
  const boards = Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'zh-Hans-CN'));
  const out = [];
  let round = 0;
  while (out.length < k) {
    let added = false;
    for (const [, list] of boards) {
      if (list[round]) {
        out.push(list[round]);
        added = true;
        if (out.length === k) break;
      }
    }
    if (!added) break;
    round += 1;
  }
  return out;
}

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function textValue(value) {
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join('；');
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([k, v]) => k + '：' + textValue(v)).join('；');
  }
  return String(value == null ? '' : value);
}

const LOGIC_LABELS = {
  signal: '信号',
  candidate: '候选',
  criterion: '判据',
  boundary: '边界',
  check: '检查',
  contrast: '对比项',
  components: '组件',
  interface: '接口',
  type: '题型',
  tool: '工具'
};

function logicRows(card) {
  const logic = card.logic || {};
  const rows = [];
  for (const [key, value] of Object.entries(logic)) {
    if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) continue;
    rows.push('<tr><th>' + esc(LOGIC_LABELS[key] || key) + '</th><td>' + esc(textValue(value)) + '</td></tr>');
  }
  return rows.join('');
}

function sentenceBlock(card) {
  const parts = card.sentenceParts || {};
  return (
    '<div class="tri">' +
    '<div class="line recognize"><b>识别</b><span>' + esc(parts.recognize || '') + '</span></div>' +
    '<div class="line judge"><b>判定</b><span>' + esc(parts.judge || '') + '</span></div>' +
    '<div class="line exclude"><b>排除</b><span>' + esc(parts.exclude || '') + '</span></div>' +
    '</div>'
  );
}

function renderKnowledge(card) {
  const steps = (card.steps || []).map((s) => '<li>' + esc(s) + '</li>').join('');
  const pitfalls = (card.pitfalls || []).map((s) => '<li>' + esc(s) + '</li>').join('');
  return (
    '<div class="meta">板块：' + esc(card.boardName || '') + ' · 原卡：' + esc(card.cardId || '') + '</div>' +
    '<p class="how"><b>怎么考：</b>' + esc(card.howTested || '') + '</p>' +
    sentenceBlock(card) +
    '<details open><summary>判定链</summary><table class="logic">' + logicRows(card) + '</table></details>' +
    '<details open><summary>步骤与易错</summary><ol>' + steps + '</ol><ul>' + pitfalls + '</ul></details>' +
    '<p class="boundary"><b>边界：</b>' + esc(card.boundary || '') + '</p>'
  );
}

function renderType(card) {
  return (
    '<div class="meta">范围：' + esc(card.scope || '') + '</div>' +
    '<p class="how"><b>怎么考：</b>' + esc(card.howTested || '') + '</p>' +
    sentenceBlock(card) +
    '<details open><summary>判定链</summary><table class="logic">' + logicRows(card) + '</table></details>' +
    '<p class="boundary"><b>题型边界：</b>' + esc(card.boundary || '') + '</p>'
  );
}

function renderComposite(card) {
  const comps = (card.components || []).map((s) => '<li>' + esc(s) + '</li>').join('');
  return (
    '<div class="meta">组件：</div><ul>' + comps + '</ul>' +
    '<p class="how"><b>接口：</b>' + esc(card.interface || '') + '</p>' +
    '<p class="how"><b>怎么接：</b>' + esc(card.howCombine || '') + '</p>' +
    sentenceBlock(card) +
    '<details open><summary>判定链</summary><table class="logic">' + logicRows(card) + '</table></details>' +
    '<p class="boundary"><b>接口边界：</b>' + esc(card.boundary || '') + '</p>'
  );
}

function renderQuestion(card) {
  const tools = (card.toolChoices || []).map((t) => (
    '<li class="' + (t.correct ? 'ok' : 'no') + '">' + (t.correct ? '✓ ' : '✗ ') +
    '<b>' + esc(t.name) + '</b>：' + esc(t.feedback || '') + '</li>'
  )).join('');
  return (
    '<div class="meta">题型：' + esc(card.type || '') + ' · 关联题型卡：' + esc(card.typeCardId || '') + ' · 关联复合卡：' + esc((card.compositeIds || []).join('、') || '无（单点题）') + '</div>' +
    '<p class="how"><b>考法：</b>' + esc(card.knowledge || card.short || '') + '</p>' +
    sentenceBlock(card) +
    '<details open><summary>判定链</summary><table class="logic">' + logicRows(card) + '</table></details>' +
    '<details open><summary>四工具辨析（1 对 3 错）</summary><ul class="tools">' + tools + '</ul></details>'
  );
}

const LAYER_ORDER = [
  { key: 'knowledge', label: '考点考法卡', render: renderKnowledge },
  { key: 'type', label: '题型卡', render: renderType },
  { key: 'composite', label: '复合考法卡', render: renderComposite },
  { key: 'question', label: '真题判断卡', render: renderQuestion }
];

const selected = [];
for (const subject of SUBJECTS) {
  const knowledge = data.knowledgeCards.filter((c) => c.subject === subject);
  const types = data.typeCards.filter((c) => c.subject === subject);
  const composites = data.compositeCards.filter((c) => c.subject === subject);
  const questions = data.questionCards.filter((c) => c.subject === subject);
  const picked = [
    ...pickStratified(knowledge, subject === '物理' ? 6 : 4).map((c) => ({ layer: 'knowledge', card: c })),
    ...pickEvenly(types, 2).map((c) => ({ layer: 'type', card: c })),
    ...pickEvenly(composites, 2).map((c) => ({ layer: 'composite', card: c })),
    ...pickEvenly(questions, 2).map((c) => ({ layer: 'question', card: c }))
  ];
  if (picked.length !== 10) throw new Error(subject + ' 抽样数不是 10：' + picked.length);
  for (const item of picked) selected.push({ subject, ...item });
}

if (selected.length !== 60) throw new Error('抽样总数不是 60：' + selected.length);

const cardsHtml = [];
let seq = 0;
for (const subject of SUBJECTS) {
  const list = selected.filter((x) => x.subject === subject);
  cardsHtml.push('<section class="subject" data-subject="' + esc(subject) + '"><h2>' + esc(subject) + ' · 10 张</h2>');
  for (const item of list) {
    seq += 1;
    const def = LAYER_ORDER.find((l) => l.key === item.layer);
    const card = item.card;
    const name = item.layer === 'question' ? (card.short || card.knowledge || card.id) : (card.name || card.id);
    const rid = 'r-' + card.id;
    cardsHtml.push(
      '<article class="card" id="card-' + esc(card.id) + '" data-layer="' + esc(item.layer) + '" data-card-id="' + esc(card.id) + '">' +
      '<header><span class="seq">' + seq + '</span><span class="layer">' + esc(def.label) + '</span>' +
      '<h3>' + esc(name) + '</h3><code>' + esc(card.id) + '</code></header>' +
      def.render(card) +
      '<div class="review" data-review-id="' + esc(card.id) + '">' +
      '<span class="review-title">审阅结论：</span>' +
      '<label><input type="radio" name="' + rid + '" value="通过"> 通过</label>' +
      '<label><input type="radio" name="' + rid + '" value="修改"> 需修改</label>' +
      '<label><input type="radio" name="' + rid + '" value="退回"> 退回</label>' +
      '<input class="note" type="text" placeholder="修改意见（哪一句错、应改成什么）">' +
      '</div></article>'
    );
  }
  cardsHtml.push('</section>');
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>应试判断逻辑库 · 教师抽样审定包 v1（60 张）</title>
<style>
:root{--bg:#f6f7f9;--card:#fff;--ink:#1f2328;--muted:#5b6570;--line:#d8dde3;--green:#e8f6ec;--amber:#fff6e0;--red:#fdecec;--blue:#e8f0fe}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif;line-height:1.65}
.top{background:#17212b;color:#fff;padding:18px 24px;position:sticky;top:0;z-index:5}
.top h1{margin:0 0 4px;font-size:20px}
.top p{margin:0;color:#c8d3de;font-size:13px}
.toolbar{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
button{border:1px solid #6b7c8f;background:#243447;color:#fff;padding:6px 12px;border-radius:6px;cursor:pointer;font-size:13px}
button:hover{background:#314961}
.legend{max-width:1100px;margin:16px auto 0;padding:0 18px;font-size:13px;color:var(--muted)}
.legend b{color:var(--ink)}
.subject{max-width:1100px;margin:0 auto;padding:12px 18px 6px}
.subject h2{font-size:20px;border-left:5px solid #2f6feb;padding-left:10px;margin:18px 0 10px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:0 0 14px;break-inside:avoid}
.card header{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.seq{background:#17212b;color:#fff;border-radius:50%;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-size:12px}
.layer{background:var(--blue);color:#1a4f9c;border-radius:4px;padding:2px 7px;font-size:12px}
.card h3{font-size:16px;margin:0}
code{color:var(--muted);font-size:12px}
.meta{color:var(--muted);font-size:12px;margin-bottom:6px}
.how{margin:6px 0;font-size:14px}
.tri{margin:8px 0;display:grid;gap:5px}
.line{display:flex;gap:8px;border-radius:6px;padding:6px 9px;font-size:13.5px}
.line b{flex:0 0 auto;min-width:34px}
.recognize{background:var(--green)}.judge{background:var(--amber)}.exclude{background:var(--red)}
details{margin:6px 0;font-size:13px}
summary{cursor:pointer;color:#2f6feb;font-weight:600}
table.logic{border-collapse:collapse;width:100%;margin-top:4px}
table.logic th,table.logic td{border:1px solid var(--line);padding:4px 7px;vertical-align:top;text-align:left}
table.logic th{width:78px;background:#f2f4f7;color:var(--muted);font-weight:600}
.boundary{background:#f2f4f7;border-left:3px solid #98a3ae;padding:5px 8px;margin:6px 0;font-size:13px}
ul,ol{margin:4px 0 6px 20px;padding:0;font-size:13px}
.tools .ok{color:#146c2e}.tools .no{color:#a12a2a}
.review{display:flex;flex-wrap:wrap;align-items:center;gap:10px;border-top:1px dashed var(--line);margin-top:10px;padding-top:8px;font-size:13px}
.review-title{font-weight:600}
.review label{cursor:pointer}
.note{flex:1 1 260px;min-width:200px;border:1px solid var(--line);border-radius:5px;padding:4px 7px;font-size:13px}
@media print{.top{position:static}.toolbar{display:none}.card{page-break-inside:avoid}body{background:#fff}}
</style>
</head>
<body>
<div class="top">
  <h1>应试判断逻辑库 · 教师抽样审定包 v1</h1>
  <p>数据源：v19 应试判断逻辑库 v2.1（${BASE_DATE}）· 六科各 10 张共 60 张 · 选卡为分层代表样本，不代表全量</p>
  <div class="toolbar">
    <button type="button" id="btn-export">导出审阅结论 JSON</button>
    <button type="button" id="btn-print">打印 / 存 PDF</button>
    <button type="button" id="btn-clear">清空本机选择</button>
  </div>
</div>
<div class="legend">
  <p><b>审定口径</b>：<b>通过</b>＝这 3 句判据能让学生在真实题面前判对，且不误导；<b>需修改</b>＝方向对但某句依据/边界/示例/表述需改，请在输入框写明“哪句错、应改成什么”；<b>退回</b>＝该卡抓错考法或判据不成立。挑的是代表卡，用于先统一口径，不是 1,052 张全量逐条审。</p>
</div>
${cardsHtml.join('\n')}
<script>
(function(){
  var KEY = 'p209-teacher-review-v1';
  var state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { state = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var boxes = document.querySelectorAll('.review');
  boxes.forEach(function(box){
    var id = box.getAttribute('data-review-id');
    var radios = box.querySelectorAll('input[type=radio]');
    var note = box.querySelector('input.note');
    var cur = state[id] || {};
    radios.forEach(function(r){
      if (cur.verdict === r.value) r.checked = true;
      r.addEventListener('change', function(){ state[id] = { verdict: r.value, note: note.value }; save(); });
    });
    if (cur.note) note.value = cur.note;
    note.addEventListener('input', function(){
      var checked = box.querySelector('input[type=radio]:checked');
      state[id] = { verdict: checked ? checked.value : (state[id] && state[id].verdict) || '', note: note.value };
      save();
    });
  });
  document.getElementById('btn-export').addEventListener('click', function(){
    var rows = [];
    boxes.forEach(function(box){
      var id = box.getAttribute('data-review-id');
      var card = box.closest('.card');
      var subject = card && card.closest('.subject') ? card.closest('.subject').getAttribute('data-subject') : '';
      var layer = card ? card.getAttribute('data-layer') : '';
      var checked = box.querySelector('input[type=radio]:checked');
      var note = box.querySelector('input.note');
      rows.push({ id: id, subject: subject, layer: layer, verdict: checked ? checked.value : '', note: note ? note.value : '' });
    });
    var blob = new Blob([JSON.stringify({ schema: 'p209-teacher-review/v1', exportedAt: new Date().toISOString(), rows: rows }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'p209-teacher-review-v1.json';
    a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 500);
  });
  document.getElementById('btn-print').addEventListener('click', function(){ window.print(); });
  document.getElementById('btn-clear').addEventListener('click', function(){
    state = {}; save();
    boxes.forEach(function(box){
      box.querySelectorAll('input[type=radio]').forEach(function(r){ r.checked = false; });
      box.querySelector('input.note').value = '';
    });
  });
})();
</script>
</body>
</html>
`;

const csvHeader = ['序号', '科目', '层级', '卡ID', '名称', '审阅结论（通过/需修改/退回）', '修改意见'];
const layerLabel = { knowledge: '考点考法卡', type: '题型卡', composite: '复合考法卡', question: '真题判断卡' };
const csvLines = [csvHeader.join(',')];
selected.forEach((item, idx) => {
  const name = item.layer === 'question' ? (item.card.short || item.card.knowledge || item.card.id) : (item.card.name || item.card.id);
  const cols = [String(idx + 1), item.subject, layerLabel[item.layer], item.card.id, name, '', ''];
  csvLines.push(cols.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(','));
});

fs.writeFileSync(path.join(DIR, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(DIR, '抽样清单.csv'), '\ufeff' + csvLines.join('\r\n') + '\r\n', 'utf8');
const report = {
  schema: 'p209-teacher-sampling-pack/v1',
  baseDate: BASE_DATE,
  sourceSha256: sha,
  total: selected.length,
  bySubject: Object.fromEntries(SUBJECTS.map((s) => [s, selected.filter((x) => x.subject === s).map((x) => x.layer + ':' + x.card.id)])),
  htmlSha256: crypto.createHash('sha256').update(html).digest('hex'),
  htmlBytes: Buffer.byteLength(html, 'utf8')
};
fs.writeFileSync(path.join(DIR, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log('TEACHER_PACK_BUILD_PASS total=' + selected.length + ' htmlBytes=' + report.htmlBytes + ' sha256=' + report.htmlSha256);
