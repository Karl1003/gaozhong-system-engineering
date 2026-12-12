/* module: export-ui | 任意要素导出：右下角取用器 */
(function (WB) {
  'use strict';

  function D() { return (typeof DATA !== 'undefined' && DATA) || window.DATA || {}; }
  function pack() { return (window.WBPack || WB.Pack); }

  function norm(s) {
    return String(s || '').replace(/（P\d+[^）]*）/g, '').replace(/_成品|_按节拆分_new|_按节拆分/g, '')
      .replace(/[\\/]+/g, ' / ').replace(/^\s*\d{2}_/, '').replace(/\s+/g, ' ').trim();
  }
  function sec(base) { var p = norm(base).split(' / '); return p.length > 1 ? p[p.length - 1] : ''; }
  function book(base) { return norm(base).split(' / ')[0]; }

  function toCard(c) {
    return {
      name: c.disp_name || c.c || c.name,
      ex: c.ex,
      term: c.term,
      gaokao: (c.gsrc && (c.gsrc.gaokao || c.gsrc.trap)) || '',
      traps: c.gsrc && c.gsrc.traps ? c.gsrc.traps.join('；') : '',
      base: norm(c.base),
      tag: sec(c.base)
    };
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function subjects() {
    var set = {};
    (D().cards || []).forEach(function (c) { if (c.s) set[c.s] = 1; });
    return Object.keys(set);
  }

  function boardsOf(subject) {
    var seen = {}, out = [];
    (D().boards || []).forEach(function (b) {
      if (!subject || b.subject === subject) {
        if (!seen[b.id]) { seen[b.id] = 1; out.push(b); }
      }
    });
    return out;
  }

  function labsOf(subject) {
    var all = (window.WB_LABS && window.WB_LABS.labs) || [];
    var map = { '物理': 'WL', '化学': 'HX', '生物': 'SW', '数学': 'SX' };
    var code = map[subject] || subject;
    return all.filter(function (l) { return !subject || l.s === code; });
  }

  function download(name, html) {
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name + '.html';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function buildModel(opt) {
    var cards = [], labs = [], quiz = [];
    var subject = opt.subject;
    var scope = opt.scope;
    var all = D().cards || [];

    if (scope === 'subject') {
      cards = all.filter(function (c) { return c.s === subject; }).map(toCard);
      labs = labsOf(subject).slice(0, 12);
    } else if (scope === 'board') {
      cards = all.filter(function (c) { return c.bid === opt.board; }).map(toCard);
      labs = labsOf(subject).slice(0, 6);
    } else if (scope === 'card') {
      var key = String(opt.card || '').trim();
      cards = all.filter(function (c) { return c.id === key || c.disp === key; }).map(toCard);
    } else if (scope === 'labs') {
      labs = labsOf(subject);
    } else if (scope === 'quiz') {
      var qs = (D().quiz && D().quiz.questions) || [];
      quiz = qs.filter(function (q) {
        if (!subject) return true;
        var byBoard = opt.board && (q.src || '').indexOf(opt.board) >= 0;
        return byBoard || (q.no || '').indexOf(subjectCode(subject)) >= 0;
      }).slice(0, 60);
    }

    var title = opt.title || [subject, scope === 'board' && opt.boardTitle, scope === 'card' && (cards[0] && cards[0].name), scope === 'labs' && '实验卡', scope === 'quiz' && '练习', scope === 'subject' && '全部卡片'].filter(Boolean).join('·');
    var subs = [];
    if (cards.length) {
      var b = {}; cards.forEach(function (c) { if (c.base) b[book(c.base)] = 1; });
      subs.push(Object.keys(b)[0] || '');
    }
    return {
      title: title || '板块包',
      subtitle: subs.filter(Boolean).join(' · '),
      unit: scope === 'card' ? '单卡' : scope === 'labs' ? '实验卡' : scope === 'quiz' ? '练习' : scope === 'subject' ? '整科' : '板块',
      date: today(),
      cards: cards, labs: labs, quiz: quiz
    };
  }

  function subjectCode(s) { return { '物理': 'WL', '化学': 'HX', '生物': 'SW', '数学': 'SX', '语文': 'YW', '英语': 'YY' }[s] || ''; }

  function panel() {
    var el = document.getElementById('wb-export-panel');
    if (el) { el.classList.toggle('on'); return; }
    el = document.createElement('div');
    el.id = 'wb-export-panel';
    el.className = 'on';
    var subs = subjects();
    el.innerHTML =
      '<div class="xp-head">取一件带走 <button class="xp-x" title="关闭">×</button></div>' +
      '<label>学科<select id="xp-subject">' + subs.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label>取法<select id="xp-scope">' +
      '<option value="board">整个板块</option><option value="card">单独一张卡</option>' +
      '<option value="labs">实验卡</option><option value="quiz">练习题</option><option value="subject">整科全部卡</option>' +
      '</select></label>' +
      '<label id="xp-board-row">板块<select id="xp-board"></select></label>' +
      '<label id="xp-card-row" class="off">卡号<input id="xp-card" placeholder="HX-GN-022 或 HX-YJ-001"></label>' +
      '<button class="xp-go">生成并下载</button>' +
      '<p class="xp-hint">单文件 HTML，离线可开，可直接转发。</p>';
    document.body.appendChild(el);

    var $ = function (id) { return document.getElementById(id); };
    function fillBoards() {
      var list = boardsOf($('xp-subject').value);
      $('xp-board').innerHTML = list.map(function (b) { return '<option value="' + b.id + '">' + b.title + '（' + b.id + '）</option>'; }).join('');
    }
    fillBoards();
    $('xp-subject').addEventListener('change', fillBoards);
    $('xp-scope').addEventListener('change', function () {
      var v = this.value;
      $('xp-board-row').classList.toggle('off', v !== 'board' && v !== 'quiz');
      $('xp-card-row').classList.toggle('off', v !== 'card');
    });
    el.querySelector('.xp-x').addEventListener('click', function () { el.classList.remove('on'); });
    el.querySelector('.xp-go').addEventListener('click', function () {
      var scope = $('xp-scope').value;
      var board = $('xp-board').value;
      var boardTitle = $('xp-board').selectedOptions[0] ? $('xp-board').selectedOptions[0].textContent.split('（')[0] : '';
      var model = buildModel({
        subject: $('xp-subject').value, scope: scope, board: board,
        boardTitle: boardTitle, card: $('xp-card').value
      });
      if (!model.cards.length && !model.labs.length && !model.quiz.length) {
        alert('这一取法没有匹配到内容，换个板块或卡号。');
        return;
      }
      var name = model.title.replace(/[\\/:*?"<>|\s]+/g, '') + '-' + model.date.replace(/-/g, '');
      download(name, pack().build(model));
    });
  }

  function mount() {
    if (document.getElementById('wb-export-fab')) return;
    var fab = document.createElement('button');
    fab.id = 'wb-export-fab';
    fab.className = 'wb-fab';
    fab.title = '取一件带走：板块 / 单卡 / 实验卡 / 题目';
    fab.innerHTML = '<span class="fab-ico">⤓</span><span class="fab-tx">取用</span>';
    fab.addEventListener('click', panel);
    document.body.appendChild(fab);
  }

  WB.exportUi = { mount: mount, open: panel, buildModel: buildModel };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})(window.WB = window.WB || {});
