// 迷茫时入口原型生成器（build-misconception-entry.mjs）—— 读 02 / 05 / 心理卡数据，生成单文件离线 HTML。
// 用法：node build-misconception-entry.mjs  → 写同目录 07-迷茫入口-原型.html（自包含，无外部依赖，不联网）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLASSES = ['目标缺失', '意义感弱', '受挫', '疲惫', '比较', '信息过载'];
const PRIORITY = ['疲惫', '目标缺失', '信息过载', '受挫', '比较', '意义感弱'];

const md = fs.readFileSync(path.join(here, '02-迷茫自查6类.md'), 'utf8');
const classes = [];
for (const line of md.split(/\r?\n/)) {
  if (!line.startsWith('|')) continue;
  const cells = line.split('|').map((s) => s.trim());
  const cls = CLASSES.find((c) => line.includes(c));
  const m = line.match(/M-\d{2}/), p = line.match(/PSY-\d{2}/);
  if (!cls || !m || !p) continue;
  const qcell = cells.find((c) => c.includes('？') || c.includes('?'));
  const qs = qcell ? qcell.split(/(?=[①②③])/).map((s) => s.replace(/^[①②③]\s*/, '').trim()).filter(Boolean) : [];
  classes.push({ cls, questions: qs, card: m[0], psych: p[0] });
}
if (classes.length !== 6 || classes.some((c) => c.questions.length !== 3)) { console.error('02 表解析失败：' + JSON.stringify(classes.map((c) => [c.cls, c.questions.length]))); process.exit(1); }

const m05 = JSON.parse(fs.readFileSync(path.join(here, '05-方法卡数据.json'), 'utf8'));
const cards = {};
for (const c of m05.cards) cards[c.id] = { id: c.id, name: c.name, forClass: c.forClass, when: c.when, steps: c.steps, dose: c.dose, notFor: c.notFor, pitfalls: c.pitfalls, fallback: c.fallback, recordHint: c.recordHint, source: c.source, evidence: c.evidence };
const mPsych = JSON.parse(fs.readFileSync(path.join(here, '../治理信息与按键审计-20261229/04-计划卡与心理卡数据.json'), 'utf8'));
const psychs = {};
for (const p of mPsych.psychCards.cards) psychs[p.id] = { id: p.id, name: p.name, mechanism: p.mechanism, when: p.when, action: p.action, notFor: p.notFor };
const boundary = m05.boundary;

const data = { classes, cards, psychs, priority: PRIORITY, boundary, hotline: '12356 · 12355 · 120 · 110' };

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>迷茫时，先看这一句 · P-406 入口原型</title>
<style>
:root{--bg:#f6f7f9;--card:#fff;--ink:#1d2330;--mute:#5b6577;--line:#dfe3ea;--acc:#2f6feb;--warn:#b54708}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 "Microsoft YaHei","PingFang SC",system-ui,sans-serif}
.wrap{max-width:860px;margin:0 auto;padding:20px 16px 90px}
h1{font-size:22px;margin:6px 0 4px}.sub{color:var(--mute);margin:0 0 16px}
.panel{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:0 0 14px}
.panel h2{font-size:16px;margin:0 0 8px}
.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
label.q{display:flex;gap:8px;align-items:flex-start;padding:4px 0;cursor:pointer}
.grp{margin:8px 0 10px}.grp .t{font-weight:600;margin:0 0 2px}
.hint{color:var(--mute);font-size:13px}
select{padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:#fff}
button{background:var(--acc);color:#fff;border:0;border-radius:8px;padding:9px 16px;font-size:15px;cursor:pointer}
button.ghost{background:#fff;color:var(--ink);border:1px solid var(--line)}
#result .card{border:1px solid var(--acc);border-radius:10px;padding:12px 14px;background:#f3f7ff}
#result ol{margin:6px 0 6px 20px;padding:0}#result ul{margin:6px 0 6px 20px;padding:0}
.tag{display:inline-block;background:#e8eefc;color:#1f4bb8;border-radius:999px;padding:1px 9px;font-size:13px;margin-right:6px}
.foot{position:fixed;left:0;right:0;bottom:0;background:#fff7ed;border-top:1px solid #fed7aa;color:var(--warn);text-align:center;padding:8px 10px;font-size:13px}
.mute{color:var(--mute)} .warn{color:var(--warn)}
</style>
</head>
<body>
<div class="wrap">
  <h1>迷茫时，先看这一句</h1>
  <p class="sub">选最像现在的你（每类 ≥2 个「是」计 1 票），按编号做一件事（每件 5—20 分钟）。不是诊断，是自我整理。</p>

  <div class="panel">
    <h2>① 最近一条 state 的精力（可选）</h2>
    <div class="row"><label for="energy">精力 1—5：</label>
      <select id="energy"><option value="">没记 / 不想填</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select>
      <span class="hint">精力 ≤2 时先走「疲惫」卡（M-04）：累的时候其他方法效果差。</span></div>
  </div>

  <div class="panel">
    <h2>② 自查 6 类 · 18 问（哪几句最像现在的自己）</h2>
    <div id="qs"></div>
    <div class="row"><button id="btn-recommend">看建议</button><button class="ghost" id="btn-reset">清空</button></div>
  </div>

  <div class="panel" id="result" aria-live="polite"><span class="mute">还没有建议：勾完上面的问题后点「看建议」。</span></div>
</div>
<div class="foot">需要帮助时 · 心理援助热线 12356 · 青少年服务台 12355 · 紧急 120 / 110 ｜ ${boundary}</div>
<script>
const DATA = ${JSON.stringify(data)};
const PRIORITY = DATA.priority;
const el = (id) => document.getElementById(id);
const qBox = el('qs');
DATA.classes.forEach((c, ci) => {
  const d = document.createElement('div'); d.className = 'grp'; d.dataset.cls = c.cls;
  const t = document.createElement('div'); t.className = 't'; t.textContent = (ci + 1) + ' · ' + c.cls; d.appendChild(t);
  c.questions.forEach((q, qi) => {
    const lab = document.createElement('label'); lab.className = 'q';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.dataset.q = c.cls + '-' + (qi + 1);
    const sp = document.createElement('span'); sp.textContent = ['①', '②', '③'][qi] + ' ' + q;
    lab.appendChild(cb); lab.appendChild(sp); d.appendChild(lab);
  });
  qBox.appendChild(d);
});
function recommend(input) {
  const answers = input.answers.filter((c) => DATA.classes.some((x) => x.cls === c));
  const energy = input.energy === '' ? null : Number(input.energy);
  const raw = input.raw || 0;
  if (!answers.length && energy === null) {
    const reason = raw > 0 ? '只勾了 ' + raw + ' 句「是」：每类 ≥2 个「是」计 1 票（边缘仍可试，但不强推）' : '先记 1 条 state（情绪/精力/压力 1—5），再选自查句';
    return { cls: null, card: null, psych: null, reason, fallback: true };
  }
  let cls = null, reason = '';
  if (energy !== null && !isNaN(energy) && energy <= 2) { cls = '疲惫'; reason = '最近一条 state 精力 ' + energy + ' ≤2'; }
  else if (answers.length) {
    const count = {}; answers.forEach((a) => (count[a] = (count[a] || 0) + 1));
    const max = Math.max(...Object.values(count));
    cls = PRIORITY.find((c) => count[c] === max) || answers[0];
    reason = '自查命中 ' + answers.length + ' 票：' + Object.entries(count).map(([k, v]) => k + '×' + v).join('、');
  } else { return { cls: null, card: null, psych: null, reason: '精力未见低：再勾几句自查（每类 ≥2 个「是」计 1 票）', fallback: true }; }
  const hit = DATA.classes.find((x) => x.cls === cls);
  return { cls, card: hit ? hit.card : null, psych: hit ? hit.psych : null, reason, fallback: false };
}
function esc(s) { return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }
function render(r) {
  const box = el('result');
  if (r.fallback || !r.card) { box.innerHTML = '<div class="card"><b>先不出卡</b><p>' + esc(r.reason) + '</p></div>'; box.dataset.card = ''; box.dataset.psych = ''; return; }
  const c = DATA.cards[r.card], p = DATA.psychs[r.psych];
  const li = (arr) => '<ul>' + arr.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  box.dataset.card = r.card; box.dataset.psych = r.psych;
  box.innerHTML = '<div class="card" id="result-card">' +
    '<div><span class="tag">分型</span>' + esc(r.cls) + ' <span class="hint">· ' + esc(r.reason) + '</span></div>' +
    '<h2 style="margin:8px 0 2px">' + esc(c.id) + ' ' + esc(c.name) + '</h2>' +
    '<p class="hint">适用：' + esc(c.when) + ' ｜ 剂量：' + esc(c.dose) + '</p>' +
    '<div><b>按这 ' + c.steps.length + ' 步做一件事：</b><ol>' + c.steps.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol></div>' +
    '<div><b>常见坑：</b>' + li(c.pitfalls) + '</div>' +
    '<div><b>做不成时回退：</b>' + esc(c.fallback) + '</div>' +
    '<div><b>做完记 1 条：</b>' + esc(c.recordHint.type) + ' — ' + esc(c.recordHint.note) + '</div>' +
    '<div><b>不适用：</b>' + esc(c.notFor) + '</div>' +
    '<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">' +
    '<div><span class="tag">心理卡</span>' + esc(p.id) + ' ' + esc(p.name) + ' <span class="hint">— ' + esc(p.mechanism) + '</span></div>' +
    '<div><b>心理卡动作：</b>' + li(p.action) + '</div>' +
    '<p class="hint">来源：' + esc(c.source) + '</p></div>';
}
el('btn-recommend').addEventListener('click', () => {
  const answers = [];
  qBox.querySelectorAll('input[type=checkbox]:checked').forEach((cb) => answers.push(cb.dataset.q.split('-')[0]));
  const energy = el('energy').value;
  // 每类 ≥2 个「是」计票：票数 = 该类勾选数（0—3），≥2 才进 answers（与 02 表口径一致）
  const votes = [];
  DATA.classes.forEach((c) => { const n = answers.filter((a) => a === c.cls).length; if (n >= 2) for (let i = 0; i < n; i++) votes.push(c.cls); });
  window.__last = { answers: votes, energy, raw: answers.length };
  render(recommend({ answers: votes, energy, raw: answers.length }));
});
el('btn-reset').addEventListener('click', () => {
  qBox.querySelectorAll('input[type=checkbox]').forEach((cb) => (cb.checked = false));
  el('energy').value = ''; const box = el('result'); box.dataset.card = ''; box.innerHTML = '<span class="mute">还没有建议：勾完上面的问题后点「看建议」。</span>';
});
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(here, '07-迷茫入口-原型.html'), html);
console.log(JSON.stringify({ ok: true, out: '07-迷茫入口-原型.html', classes: classes.length, questions: classes.reduce((n, c) => n + c.questions.length, 0), cards: Object.keys(cards).length, psychs: Object.keys(psychs).length, bytes: Buffer.byteLength(html) }));
