/* module: pack-render | 板块包渲染：任意要素 → 单文件 HTML（浏览器与 Node 共用） */
(function (root) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var CSS = [
    ':root{--bg:#fbfaf6;--fg:#1b1a17;--dim:#6f6a60;--line:#e2ddd0;--acc:#2f6f5e;--card:#fff}',
    '@media (prefers-color-scheme:dark){:root{--bg:#14171a;--fg:#e8e6e1;--dim:#9a978f;--line:#2b3136;--acc:#48d6b0;--card:#1a1f23}}',
    '*{box-sizing:border-box}',
    'body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.75 "Noto Serif SC","Songti SC",serif}',
    '.wrap{max-width:860px;margin:0 auto;padding:40px 22px 80px}',
    'header{border-bottom:2px solid var(--acc);padding-bottom:18px;margin-bottom:26px}',
    'h1{font-size:26px;margin:0 0 6px}',
    '.sub{color:var(--dim);font-size:14px}',
    '.meta{margin-top:12px;display:flex;gap:18px;flex-wrap:wrap;color:var(--dim);font-size:13px}',
    'h2{font-size:17px;margin:34px 0 12px;padding-left:9px;border-left:4px solid var(--acc)}',
    '.card{background:var(--card);border:1px solid var(--line);border-radius:8px;margin:10px 0;overflow:hidden}',
    '.card summary{cursor:pointer;padding:12px 14px;display:flex;align-items:baseline;gap:10px;list-style:none}',
    '.card summary::-webkit-details-marker{display:none}',
    '.idx{color:var(--acc);font-size:12px;min-width:34px;font-variant-numeric:tabular-nums}',
    '.name{font-weight:600;flex:1}',
    '.tag{color:var(--dim);font-size:12px;border:1px solid var(--line);border-radius:99px;padding:1px 9px}',
    '.body{padding:2px 14px 14px;border-top:1px dashed var(--line)}',
    '.blk{margin:12px 0}',
    '.blk b{display:block;font-size:13px;color:var(--acc);letter-spacing:.04em}',
    '.blk p{margin:4px 0}',
    '.dim{color:var(--dim);font-size:13px}',
    '.src{color:var(--dim);font-size:12px;margin-top:14px}',
    '.chip{display:inline-block;border:1px solid var(--line);border-radius:6px;padding:1px 8px;margin:2px 6px 2px 0;font-size:13px}',
    'ol,ul{margin:4px 0;padding-left:22px}',
    '.opt{margin:4px 0;padding:4px 8px;border-left:2px solid var(--line)}',
    '.opt.ok{border-left-color:var(--acc);font-weight:600}',
    'footer{margin-top:44px;border-top:1px solid var(--line);padding-top:16px;color:var(--dim);font-size:12px}',
    '@media print{body{background:#fff;color:#000}.card{break-inside:avoid}details .body{display:block!important}}'
  ].join('\n');

  function cardBlock(c, i) {
    var rows = [];
    if (c.ex) rows.push('<div class="blk"><b>' + (c.kind && c.kind !== 'OK' ? '释义' : '教材原文') + '</b><p>' + esc(c.ex) + '</p></div>');
    if (c.pos) rows.push('<div class="blk"><b>在体系里的位置</b><p>' + esc(c.pos) + '</p></div>');
    if (c.term && (c.term.en || c.term.abbr)) {
      rows.push('<div class="blk"><b>术语</b><p>' + esc(c.term.en || '') +
        (c.term.abbr ? ' · ' + esc(c.term.abbr) : '') +
        (c.term.src ? '<br><span class="dim">' + esc(c.term.src) + '</span>' : '') + '</p></div>');
    }
    if (c.gaokao) rows.push('<div class="blk"><b>高考怎么考</b><p>' + esc(c.gaokao) + '</p></div>');
    if (c.traps) rows.push('<div class="blk"><b>易错</b><p>' + esc(c.traps) + '</p></div>');
    return '<details class="card"' + (i < 3 ? ' open' : '') + '><summary><span class="idx">' +
      String(i + 1).padStart(2, '0') + '</span><span class="name">' + esc(c.name) + '</span>' +
      (c.tag ? '<span class="tag">' + esc(c.tag) + '</span>' : '') + '</summary><div class="body">' +
      (rows.join('') || '<p class="dim">（本卡暂无正文）</p>') +
      (c.base ? '<p class="src">出处：' + esc(c.base) + '</p>' : '') + '</div></details>';
  }

  function labBlock(l, i) {
    var steps = (l.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var traps = (l.traps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var gear = (l.gear || []).map(function (g) { return '<span class="chip">' + esc(g) + '</span>'; }).join('');
    return '<details class="card"' + (i < 2 ? ' open' : '') + '><summary><span class="idx">实' +
      String(i + 1).padStart(2, '0') + '</span><span class="name">' + esc(l.title) + '</span>' +
      (l.ch ? '<span class="tag">' + esc(l.ch) + '</span>' : '') + '</summary><div class="body">' +
      '<div class="blk"><b>器材</b><p>' + (gear || '—') + '</p></div>' +
      '<div class="blk"><b>步骤</b><ol>' + steps + '</ol></div>' +
      '<div class="blk"><b>现象</b><p>' + esc(l.see) + '</p></div>' +
      '<div class="blk"><b>结论</b><p>' + esc(l.why) + '</p></div>' +
      '<div class="blk"><b>易错</b><ul>' + traps + '</ul></div></div></details>';
  }

  function quizBlock(q, i) {
    var opts = (q.opts || []).map(function (o, k) {
      var key = String.fromCharCode(65 + k);
      var ok = key === q.ans ? ' ok' : '';
      return '<div class="opt' + ok + '">' + key + '. ' + esc(o) + '</div>';
    }).join('');
    var pair = (!q.opts && (q.a || q.b))
      ? '<div class="opt' + (q.ans === 'A' ? ' ok' : '') + '">A. ' + esc(q.a) + '</div>' +
        '<div class="opt' + (q.ans === 'B' ? ' ok' : '') + '">B. ' + esc(q.b) + '</div>'
      : '';
    return '<details class="card"><summary><span class="idx">题' + String(i + 1).padStart(2, '0') +
      '</span><span class="name">' + esc(q.q) + '</span><span class="tag">' + esc(q.type || '') +
      '</span></summary><div class="body">' + (opts || pair) +
      '<div class="blk"><b>答案</b><p>' + esc(q.ans) + '</p></div>' +
      '<div class="blk"><b>解析</b><p>' + esc(q.exp) + '</p></div></div></details>';
  }

  function build(model) {
    var m = model || {};
    var cards = m.cards || [], labs = m.labs || [], quiz = m.quiz || [];
    var parts = [];
    if (cards.length) parts.push('<h2>知识卡 · ' + cards.length + ' 张</h2>' + cards.map(cardBlock).join(''));
    if (labs.length) parts.push('<h2>实验卡 · ' + labs.length + ' 张</h2>' + labs.map(labBlock).join(''));
    if (quiz.length) parts.push('<h2>练习 · ' + quiz.length + ' 题</h2>' + quiz.map(quizBlock).join(''));
    var meta = [];
    if (cards.length) meta.push('知识卡 ' + cards.length);
    if (labs.length) meta.push('实验卡 ' + labs.length);
    if (quiz.length) meta.push('题 ' + quiz.length);
    meta.push('导出 ' + (m.date || ''));
    return '<!doctype html>\n<html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>' + esc(m.title || '板块包') + '</title><style>' + CSS + '</style></head><body><div class="wrap">' +
      '<header><h1>' + esc(m.title || '板块包') + '</h1>' +
      '<div class="sub">' + esc(m.subtitle || '') + '</div>' +
      '<div class="meta">' + meta.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div></header>' +
      parts.join('') +
      '<footer>本页为单文件离线包：不联网、不引用外部字体与脚本，双击即可打开，可直接打印或转发。<br>' +
      '内容出自「高中系统工程 · 守中致通」学业工作台，按' + esc(m.unit || '板块') + '导出。</footer>' +
      '</div></body></html>';
  }

  var api = { build: build, esc: esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.WBPack = api;
})(typeof window !== 'undefined' ? window : globalThis);
