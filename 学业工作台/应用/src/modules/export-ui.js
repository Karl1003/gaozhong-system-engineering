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

  function boardList() {
    var b = D().boards;
    if (Array.isArray(b)) return b;
    return (b && b.boards) || [];
  }

  function boardsOf(subject) {
    var seen = {}, out = [];
    boardList().forEach(function (b) {
      if (!subject || b.subject === subject) {
        if (!seen[b.id]) { seen[b.id] = 1; out.push(b); }
      }
    });
    return out;
  }

  var loading = {};
  function loadBoard(bid) {
    var store = window.__CARD_CONTENT__;
    if (store && store[bid]) return Promise.resolve(store[bid]);
    if (loading[bid]) return loading[bid];
    loading[bid] = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'data/card-content/' + bid + '.js';
      s.onload = function () {
        var m = (window.__CARD_CONTENT__ || {})[bid] || [];
        res(m);
      };
      s.onerror = function () { rej(new Error('卡片正文加载失败：' + bid)); };
      (document.head || document.body).appendChild(s);
    });
    return loading[bid];
  }

  function toCard(c) {
    var bk = (window.__CARD_BOOK__ || {})[c.id] || null;
    var pos = c.position || '';
    if (bk) {
      var line = [bk.book, bk.chap, bk.sec].filter(Boolean).join(' · ');
      pos = pos ? line + '（' + pos + '）' : line;
    }
    return {
      name: c.title || c.disp_name || c.name || '',
      ex: c.definition || c.ex || '',
      pos: pos,
      kind: c.kind || '',
      term: c.term,
      gaokao: c.exam || (c.gsrc && c.gsrc.gaokao) || '',
      base: norm(c.textbook || c.base),
      tag: sec(c.textbook || c.base)
    };
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function subjects() {
    var set = {};
    (D().cards || []).forEach(function (c) { if (c.subject) set[c.subject] = 1; });
    return Object.keys(set);
  }

  function labsOf(subject) {
    var all = (window.WB_LABS && window.WB_LABS.labs) || [];
    var code = subjectCode(subject);
    return all.filter(function (l) { return !subject || l.s === code; });
  }

  function subjectCode(s) { return { '物理': 'WL', '化学': 'HX', '生物': 'SW', '数学': 'SX', '语文': 'YW', '英语': 'YY' }[s] || ''; }

  var taxLoading = {};
  function loadTaxonomy(subject) {
    var code = subjectCode(subject);
    if (!code) return Promise.resolve(null);
    var store = window.__TAXONOMY__;
    if (store && store[code]) return Promise.resolve(store[code]);
    if (taxLoading[code]) return taxLoading[code];
    taxLoading[code] = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'data/taxonomy/' + code + '.js';
      s.onload = function () { res((window.__TAXONOMY__ || {})[code] || null); };
      s.onerror = function () { rej(new Error('教材目录加载失败：' + code)); };
      (document.head || document.body).appendChild(s);
    });
    return taxLoading[code];
  }

  function booksOf(subject) {
    var store = window.__TAXONOMY__ || {};
    var tx = store[subjectCode(subject)];
    var books = (tx && tx.textbook && tx.textbook.books) || [];
    return books;
  }

  function bookCards(book, chapterId) {
    var ids = [];
    (book.chapters || []).forEach(function (ch) {
      if (chapterId && ch.id !== chapterId) return;
      (ch.sections || []).forEach(function (sec) {
        (sec.cards || []).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
      });
    });
    return ids;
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

  function assemble(cards, labs, quiz, subject, suffix, scope) {
    var title = [subject, suffix].filter(Boolean).join('·');
    var subs = [];
    if (cards.length) {
      var b = {}; cards.forEach(function (c) { if (c.base) b[book(c.base)] = 1; });
      subs.push(Object.keys(b)[0] || '');
    }
    var unit = '板块';
    if (scope === 'card') unit = '单卡';
    else if (scope === 'labs') unit = '实验卡';
    else if (scope === 'quiz') unit = '练习';
    else if (scope === 'subject') unit = '整科';
    else if (scope === 'merge') unit = '合订';
    else if (scope === 'book') unit = '按册';
    return {
      title: title || '模块包',
      subtitle: subs.filter(Boolean).join(' · '),
      unit: unit,
      date: today(),
      cards: cards, labs: labs, quiz: quiz
    };
  }

  function buildModel(opt) {
    var wait = typeof WB.quizEnsure === 'function' ? WB.quizEnsure() : Promise.resolve(true);
    return wait.then(function () { return buildModelNow(opt); });
  }

  function buildModelNow(opt) {
    var slim = D().cards || [];
    var subject = opt.subject;
    var scope = opt.scope;
    var qs = (window.WB_QUIZ_BANK && window.WB_QUIZ_BANK.questions) || [];

    function fullCards(list) {
      var bids = [];
      list.forEach(function (c) { if (c.bid && bids.indexOf(c.bid) < 0) bids.push(c.bid); });
      return Promise.all(bids.map(loadBoard)).then(function (groups) {
        var map = {};
        groups.forEach(function (g) { (g || []).forEach(function (c) { map[c.id] = c; }); });
        return list.map(function (c) { return map[c.id] || c; });
      }).then(function (merged) { return merged.map(toCard); });
    }

    if (scope === 'book') {
      return loadTaxonomy(subject).then(function (tx) {
        var books = (tx && tx.textbook && tx.textbook.books) || [];
        var book = books.filter(function (b) { return b.id === opt.book; })[0];
        if (!book) throw new Error('没有这本教材：' + (opt.book || ''));
        var chap = (book.chapters || []).filter(function (c) { return c.id === opt.chapter; })[0];
        var ids = bookCards(book, opt.chapter || '');
        var set = {};
        ids.forEach(function (id) { set[id] = 1; });
        var list = slim.filter(function (c) { return set[c.id]; });
        return fullCards(list).then(function (cards) {
          return assemble(cards, labsOf(subject).slice(0, 6), [], subject, book.title + (chap ? ' · ' + chap.title : ''), 'book');
        });
      });
    }

    var picked, labs = [], quiz = [], suffix = '';
    if (scope === 'subject') {
      picked = slim.filter(function (c) { return c.subject === subject; });
      labs = labsOf(subject).slice(0, 12);
      suffix = '全部卡片';
    } else if (scope === 'board') {
      picked = slim.filter(function (c) { return c.bid === opt.board; });
      labs = labsOf(subject).slice(0, 6);
      suffix = opt.boardTitle || '';
    } else if (scope === 'merge') {
      var ids = opt.boards || [];
      picked = slim.filter(function (c) { return ids.indexOf(c.bid) >= 0; });
      labs = labsOf(subject).slice(0, 6);
      suffix = ids.length + ' 个板块合订';
    } else if (scope === 'card') {
      var key = String(opt.card || '').trim();
      picked = slim.filter(function (c) { return c.id === key || c.title === key; });
      suffix = (picked[0] && pushedTitle(picked[0])) || '';
    } else if (scope === 'labs') {
      picked = [];
      labs = labsOf(subject);
      suffix = '实验卡';
    } else if (scope === 'quiz') {
      picked = [];
      var code = subjectCode(subject);
      quiz = qs.filter(function (q) {
        if (!subject) return true;
        var hit = code && String(q.no || '').indexOf('-' + code + '-') >= 0;
        return hit || q.subject === subject;
      }).slice(0, 60);
      suffix = '练习';
    }

    return fullCards(picked).then(function (cards) {
      if (opt.title) return assemble(cards, labs, quiz, '', opt.title, scope);
      return assemble(cards, labs, quiz, subject, scope === 'card' && cards[0] ? cards[0].name : suffix, scope);
    });
  }

  function pushedTitle(c) { return c.title || c.name || ''; }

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
      '<option value="board">整个板块</option><option value="merge">多个板块合订</option><option value="book">按教材册 / 章</option><option value="card">单独一张卡</option>' +
      '<option value="labs">实验卡</option><option value="quiz">练习题</option><option value="subject">整科全部卡</option>' +
      '</select></label>' +
      '<label id="xp-board-row">板块<select id="xp-board"></select></label>' +
      '<label id="xp-book-row" class="off">教材册<select id="xp-book"></select></label>' +
      '<label id="xp-chap-row" class="off">章<select id="xp-chap"><option value="">全部章</option></select></label>' +
      '<div id="xp-merge-row" class="off"><span class="xp-lab">勾选要合订的板块</span><div class="xp-picks"></div></div>' +
      '<label id="xp-card-row" class="off">卡号<input id="xp-card" placeholder="HX-GN-022 或 HX-YJ-001"></label>' +
      '<button class="xp-go">生成并下载</button>' +
      '<p class="xp-hint">单文件 HTML，离线可开，可直接转发。</p>';
    document.body.appendChild(el);

    var $ = function (id) { return document.getElementById(id); };
    function fillBoards() {
      var list = boardsOf($('xp-subject').value);
      $('xp-board').innerHTML = list.map(function (b) { return '<option value="' + b.id + '">' + b.title + '（' + b.count + ' 张）</option>'; }).join('');
      el.querySelector('.xp-picks').innerHTML = list.map(function (b) {
        return '<label class="xp-pick"><input type="checkbox" value="' + b.id + '"><span>' + b.title + '</span><i>' + b.count + '</i></label>';
      }).join('');
    }
    function fillBooks() {
      loadTaxonomy($('xp-subject').value).then(function (tx) {
        var books = (tx && tx.textbook && tx.textbook.books) || [];
        $('xp-book').innerHTML = books.map(function (b) {
          return '<option value="' + b.id + '">' + b.title + '（' + (b.count || 0) + ' 张）</option>';
        }).join('');
        fillChaps();
      }).catch(function () { $('xp-book').innerHTML = ''; });
    }
    function fillChaps() {
      var books = booksOf($('xp-subject').value);
      var book = books.filter(function (b) { return b.id === $('xp-book').value; })[0];
      var chaps = (book && book.chapters) || [];
      $('xp-chap').innerHTML = '<option value="">全部章</option>' + chaps.map(function (c) {
        return '<option value="' + c.id + '">' + c.title + '（' + (c.count || 0) + ' 张）</option>';
      }).join('');
    }
    fillBoards();
    $('xp-subject').addEventListener('change', function () { fillBoards(); fillBooks(); });
    $('xp-book').addEventListener('change', fillChaps);
    $('xp-scope').addEventListener('change', function () {
      var v = this.value;
      $('xp-board-row').classList.toggle('off', v !== 'board' && v !== 'quiz');
      $('xp-card-row').classList.toggle('off', v !== 'card');
      $('xp-merge-row').classList.toggle('off', v !== 'merge');
      $('xp-book-row').classList.toggle('off', v !== 'book');
      $('xp-chap-row').classList.toggle('off', v !== 'book');
      if (v === 'book') fillBooks();
    });
    el.querySelector('.xp-x').addEventListener('click', function () { el.classList.remove('on'); });
    el.querySelector('.xp-go').addEventListener('click', function () {
      var btn = el.querySelector('.xp-go');
      var scope = $('xp-scope').value;
      var board = $('xp-board').value;
      var boardTitle = $('xp-board').selectedOptions[0] ? $('xp-board').selectedOptions[0].textContent.split('（')[0] : '';
      var picks = [].map.call(el.querySelectorAll('.xp-picks input:checked'), function (x) { return x.value; });
      btn.disabled = true;
      btn.textContent = '正在打包…';
      buildModel({ subject: $('xp-subject').value, scope: scope, board: board, boardTitle: boardTitle, card: $('xp-card').value, boards: picks, book: $('xp-book').value, chapter: $('xp-chap').value })
        .then(function (model) {
          if (!model.cards.length && !model.labs.length && !model.quiz.length) {
            alert(scope === 'merge' ? '先勾选至少两个板块。' : '这一取法没有匹配到内容，换个板块或卡号。');
            return;
          }
          var name = model.title.replace(/[\\/:*?"<>|\s]+/g, '') + '-' + model.date.replace(/-/g, '');
          download(name, pack().build(model));
        })
        .catch(function (e) { alert(e && e.message ? e.message : '打包失败'); })
        .then(function () { btn.disabled = false; btn.textContent = '生成并下载'; });
    });
  }

  function save(model) {
    if (!model) return '';
    var name = String(model.title || '模块包').replace(/[\\/:*?"<>|\s]+/g, '') + '-' + String(model.date || today()).replace(/-/g, '');
    download(name, pack().build(model));
    return name;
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

  WB.exportUi = { mount: mount, open: panel, buildModel: buildModel, save: save };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})(window.WB = window.WB || {});
