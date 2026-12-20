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
      s.onerror = function () { delete loading[bid]; s.remove(); rej(new Error('卡片正文加载失败：' + bid)); };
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
      s.onerror = function () { delete taxLoading[code]; s.remove(); rej(new Error('教材目录加载失败：' + code)); };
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

  function download(name, text, ext, mime) {
    ext = ext || 'html';
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name + '.' + ext;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function copyFallback(text) {
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      try {
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        if (ok) res(); else rej(new Error('copy rejected'));
      } catch (e) { try { ta.remove(); } catch (x) {} rej(e); }
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return copyFallback(text); });
    }
    return copyFallback(text);
  }

  function ctxInfo() {
    var h = String(location.hash || '').replace(/^#\/?/, '').split(/[?#]/)[0];
    var parts = h.split('/');
    var kind = parts[0] || '';
    var id = '';
    try { id = decodeURIComponent(parts[1] || ''); } catch (e) { id = parts[1] || ''; }
    if (kind === 'card' && id) {
      var c = (D().cards || []).filter(function (x) { return x.id === id; })[0];
      if (c) return { kind: 'card', subject: c.subject, id: c.id, title: c.title || c.name || '单卡', label: '单卡' };
    }
    if (kind === 'board' && id) {
      var b = boardsOf('').filter(function (x) { return x.id === id; })[0];
      if (b) return { kind: 'board', subject: b.subject, id: b.id, title: b.title || '板块', label: '板块' };
    }
    if (kind === 'subject' && id) {
      var names = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };
      if (names[id]) return { kind: 'subject', subject: names[id], id: id, title: names[id], label: '学科' };
    }
    return null;
  }

  function toMarkdown(m) {
    var cards = m.cards || [], labs = m.labs || [];
    var L = ['# ' + (m.title || '模块包'), ''];
    if (m.subtitle) L.push('> ' + m.subtitle, '');
    var meta = [];
    if (cards.length) meta.push('知识卡 ' + cards.length + ' 张');
    if (labs.length) meta.push('实验卡 ' + labs.length + ' 张');
    meta.push('导出 ' + (m.date || ''));
    L.push('- ' + meta.join(' · '), '');
    if (cards.length) {
      L.push('## 知识卡（' + cards.length + ' 张）', '');
      cards.forEach(function (c, i) {
        L.push('### ' + (i + 1) + '. ' + (c.name || ''));
        if (c.kind) L.push('- 类型：' + c.kind);
        if (c.tag) L.push('- 标签：' + c.tag);
        if (c.pos) L.push('- 位置：' + c.pos);
        if (c.ex) L.push('', c.kind && c.kind !== 'OK' ? '**释义**' : '**教材原文**', '', c.ex);
        if (c.term && (c.term.en || c.term.abbr)) L.push('- 术语：' + [c.term.en, c.term.abbr].filter(Boolean).join(' · '));
        if (c.gaokao) L.push('', '**高考怎么考**', '', c.gaokao);
        if (c.traps) L.push('', '**易错**', '', c.traps);
        if (c.base) L.push('', '出处：' + c.base);
        L.push('');
      });
    }
    if (labs.length) {
      L.push('## 实验卡（' + labs.length + ' 张）', '');
      labs.forEach(function (l, i) {
        L.push('### ' + (i + 1) + '. ' + (l.title || ''));
        if (l.ch) L.push('- 章节：' + l.ch);
        if ((l.gear || []).length) L.push('- 器材：' + l.gear.join('、'));
        if ((l.steps || []).length) L.push('- 步骤：', l.steps.map(function (s) { return '  ' + s; }).join('\n'));
        if (l.see) L.push('- 现象：' + l.see);
        if (l.why) L.push('- 结论：' + l.why);
        if ((l.traps || []).length) L.push('- 易错：' + l.traps.join('；'));
        L.push('');
      });
    }
    L.push('---', '内容出自「高中系统工程 · 守中致通」学业工作台，按' + (m.unit || '板块') + '导出。');
    return L.join('\n');
  }

  function assemble(cards, labs, subject, suffix, scope) {
    var title = [subject, suffix].filter(Boolean).join('·');
    var subs = [];
    if (cards.length) {
      var b = {}; cards.forEach(function (c) { if (c.base) b[book(c.base)] = 1; });
      subs.push(Object.keys(b)[0] || '');
    }
    var unit = '板块';
    if (scope === 'card') unit = '单卡';
    else if (scope === 'labs') unit = '实验卡';
    else if (scope === 'subject') unit = '整科';
    else if (scope === 'merge') unit = '合订';
    else if (scope === 'book') unit = '按册';
    return {
      title: title || '模块包',
      subtitle: subs.filter(Boolean).join(' · '),
      unit: unit,
      date: today(),
      cards: cards, labs: labs
    };
  }

  function buildModel(opt) {
    return buildModelNow(opt);
  }

  function buildModelNow(opt) {
    var slim = D().cards || [];
    var subject = opt.subject;
    var scope = opt.scope;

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
          return assemble(cards, labsOf(subject).slice(0, 6), subject, book.title + (chap ? ' · ' + chap.title : ''), 'book');
        });
      });
    }

    var picked, labs = [], suffix = '';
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
    }

    return fullCards(picked).then(function (cards) {
      if (opt.title) return assemble(cards, labs, '', opt.title, scope);
      return assemble(cards, labs, subject, scope === 'card' && cards[0] ? cards[0].name : suffix, scope);
    });
  }

  function pushedTitle(c) { return c.title || c.name || ''; }

  function currentOpt(el) {
    var $ = function (id) { return document.getElementById(id); };
    var scope = $('xp-scope').value;
    var board = $('xp-board').value;
    var boardTitle = $('xp-board').selectedOptions[0] ? $('xp-board').selectedOptions[0].textContent.split('（')[0] : '';
    var picks = [].map.call(el.querySelectorAll('.xp-picks input:checked'), function (x) { return x.value; });
    return {
      subject: $('xp-subject').value, scope: scope, board: board, boardTitle: boardTitle,
      card: $('xp-card').value, boards: picks, book: $('xp-book').value, chapter: $('xp-chap').value
    };
  }

  function fileName(model) {
    return String(model.title || '模块包').replace(/[\\/:*?"<>|\s]+/g, '') + '-' + String(model.date || today()).replace(/-/g, '');
  }
  function modelBrief(model) {
    return [model.cards.length ? '知识卡 ' + model.cards.length + ' 张' : '', model.labs.length ? '实验卡 ' + model.labs.length + ' 张' : ''].filter(Boolean).join(' · ');
  }
  function setOpen(on) {
    var el = document.getElementById('wb-export-panel');
    var fab = document.getElementById('wb-export-fab');
    if (el) el.classList.toggle('on', !!on);
    if (fab) fab.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function closePanel() { setOpen(false); }

  /* ---------- 模块零件库：取走 / 装回 / 克隆 / 按壳复制 ---------- */
  var KIT_KEY = 'wb-parts-kit-v1';
  var SHELL_KEY = 'wb-parts-shells-v1';
  var KIND_LABEL = { frame: '框架', zone: '区域', subtab: '子页签', tool: '工具', view: '视图', feature: '功能' };
  function contractModules() {
    var c = window.WB_MODULE_CONTRACT;
    return (c && Array.isArray(c.modules)) ? c.modules : [];
  }
  function readStore(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function writeStore(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function moduleDesc(m, extra) {
    var out = { schema: 'workbench/module-part/v1', id: m.id, kind: m.kind, name: m.name, role: m.role || '',
      source: m.source || '', entry: m.entry || '', style: m.style || '',
      config: m.config || [], data: m.data || '', acceptance: m.acceptance || [], exported: today() };
    if (m.cloneOf) out.cloneOf = m.cloneOf;
    if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  }
  function cloneOfModule(m, kit) {
    var n = 1;
    kit.concat(readStore(KIT_KEY)).forEach(function (x) {
      if (x && x.cloneOf === m.id && x.id && x.id.indexOf(m.id + '~copy') === 0) {
        var q = Number(x.id.split('~copy').pop());
        if (q >= n) n = q + 1;
      }
    });
    return Object.assign({}, m, {
      id: m.id + '~copy' + n,
      name: (m.name || m.id) + ' · 副本 ' + n,
      cloneOf: m.id
    });
  }
  function takeModuleIntoKit(m, clone) {
    var kit = readStore(KIT_KEY);
    if (clone) {
      var c = cloneOfModule(m, kit);
      kit.push(c);
      writeStore(KIT_KEY, kit);
      return c;
    }
    if (!kit.some(function (x) { return x.id === m.id; })) kit.push(m);
    writeStore(KIT_KEY, kit); return m; }
  function findModule(kw) {
    var q = String(kw || '').trim().toLowerCase();
    if (!q) return null;
    var list = contractModules();
    return list.filter(function (m) {
      return String(m.id).toLowerCase() === q || String(m.name).toLowerCase() === q;
    })[0] || list.filter(function (m) {
      return String(m.id).toLowerCase().indexOf(q) >= 0 || String(m.name).toLowerCase().indexOf(q) >= 0;
    })[0] || null;
  }
  function modulePack(m) {
    return JSON.stringify(moduleDesc(m), null, 2);
  }

  function panel() {
    var el = document.getElementById('wb-export-panel');
    if (el) {
      var opening = !el.classList.contains('on');
      if (opening) {
        if (window.WBAssist && typeof WBAssist.close === 'function') WBAssist.close();
        if (typeof el._applyCtx === 'function') el._applyCtx(el, true);
        if (typeof el._renderParts === 'function') el._renderParts();
      }
      setOpen(opening);
      return;
    }
    if (window.WBAssist && typeof WBAssist.close === 'function') WBAssist.close();
    el = document.createElement('div');
    el.id = 'wb-export-panel';
    el.className = 'on';
    var subs = subjects();
    var partKinds = ['frame', 'zone', 'view', 'subtab', 'tool', 'feature'];
    var contentHtml =
      '<div id="xp-ctx" class="xp-ctx off"></div>' +
      '<div class="xp-body">' +
      '<div class="xp-grid">' +
      '<label>学科<select id="xp-subject">' + subs.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></label>' +
      '<label>取法<select id="xp-scope">' +
      '<option value="board">整个板块</option><option value="merge">多个板块合订</option><option value="book">按教材册 / 章</option><option value="card">单独一张卡</option>' +
      '<option value="labs">实验卡</option><option value="subject">整科全部卡</option>' +
      '</select></label>' +
      '</div>' +
      '<label id="xp-board-row">板块<select id="xp-board"></select></label>' +
      '<label id="xp-book-row" class="off">教材册<select id="xp-book"></select></label>' +
      '<label id="xp-chap-row" class="off">章<select id="xp-chap"><option value="">全部章</option></select></label>' +
      '<div id="xp-merge-row" class="off"><span class="xp-lab">勾选要合订的板块</span><div class="xp-picks"></div></div>' +
      '<label id="xp-card-row" class="off">卡号<input id="xp-card" placeholder="在卡片页打开可自动带入"></label>' +
      '<label>格式<select id="xp-format"><option value="html">单文件 HTML（离线可开）</option><option value="md">Markdown（可继续编辑）</option></select></label>' +
      '<div class="xp-actions"><button type="button" class="xp-go" id="xp-go">生成并下载</button><button type="button" class="xp-copy" id="xp-copy">复制 Markdown</button></div>' +
      '<p class="xp-status" id="xp-status">在卡片、板块或学科页打开可一键取走当前内容；其他页直接按学科 / 板块 / 教材 / 卡号取。</p>' +
      '</div>';
    var partsHtml =
      '<div class="xp-part-tools">' +
      '<input id="xp-part-search" type="search" placeholder="搜模块名 / ID / 来源…（比如 view.map、取用、法依程式）" autocomplete="off">' +
      '<select id="xp-part-kind"><option value="">全部类型</option>' + partKinds.map(function (k) { return '<option value="' + k + '">' + KIND_LABEL[k] + '</option>'; }).join('') + '</select>' +
      '</div>' +
      '<div class="xp-part-list" id="xp-part-list"></div>' +
      '<div class="xp-kit">' +
      '<div class="xp-kit-head"><b>我的零件架</b><span id="xp-kit-count"></span></div>' +
      '<div class="xp-kit-list" id="xp-kit-list"></div>' +
      '<div class="xp-kit-actions">' +
      '<button type="button" id="xp-shell-save">生成壳子并下载</button>' +
      '<button type="button" id="xp-shell-clone">复制上一个壳子</button>' +
      '</div>' +
      '<p class="xp-status" id="xp-parts-status">模块是零件：取走存进本机零件架，可随时装回；克隆可得到同源副本，按壳复制可得到同样的一套装配清单。</p>' +
      '</div>';
    el.innerHTML =
      '<div class="xp-head"><div><b>取用器</b><span>模块零件 · 知识内容</span></div><button class="xp-x" type="button" title="关闭" aria-label="关闭">×</button></div>' +
      '<div class="xp-tabs"><button type="button" data-xp-tab="parts" class="on">模块零件</button><button type="button" data-xp-tab="content">知识内容</button></div>' +
      '<div id="xp-pane-parts">' + partsHtml + '</div>' +
      '<div id="xp-pane-content" class="off">' + contentHtml + '</div>';
    document.body.appendChild(el);

    var $ = function (id) { return document.getElementById(id); };
    var bindFlag = '__wbExportOutside';
    if (!document.body.dataset[bindFlag]) {
      document.body.dataset[bindFlag] = '1';
      document.addEventListener('pointerdown', function (e) {
        var panelEl = document.getElementById('wb-export-panel');
        if (!panelEl || !panelEl.classList.contains('on') || !e.target.closest) return;
        if (e.target.closest('#wb-export-panel') || e.target.closest('#wb-export-fab')) return;
        setOpen(false);
      }, true);
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var panelEl = document.getElementById('wb-export-panel');
        if (panelEl && panelEl.classList.contains('on')) setOpen(false);
      });
    }

    function setTab(name) {
      el.querySelectorAll('[data-xp-tab]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-xp-tab') === name); });
      $('xp-pane-parts').classList.toggle('off', name !== 'parts');
      $('xp-pane-content').classList.toggle('off', name !== 'content');
      if (name === 'parts') renderParts();
    }
    el.querySelectorAll('[data-xp-tab]').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.getAttribute('data-xp-tab')); });
    });

    function partStatus(msg, cls) {
      var s = $('xp-parts-status');
      if (!s) return;
      s.textContent = msg;
      s.className = 'xp-status' + (cls ? ' ' + cls : '');
    }
    function renderParts() {
      var listEl = $('xp-part-list');
      if (!listEl) return;
      var q = String(($('xp-part-search') || {}).value || '').trim().toLowerCase();
      var kind = String(($('xp-part-kind') || {}).value || '');
      var kit = readStore(KIT_KEY);
      var taken = {};
      kit.forEach(function (x) { if (x && x.id) taken[x.id] = 1; });
      var all = contractModules();
      var rows = all.filter(function (m) {
        if (kind && m.kind !== kind) return false;
        if (!q) return true;
        return [m.id, m.name, m.kind, m.source, m.role, m.entry].join(' ').toLowerCase().indexOf(q) >= 0;
      });
      listEl.innerHTML = rows.length ? rows.map(function (m) {
        var isClone = !!m.cloneOf;
        var baseTaken = !!taken[m.id];
        return '<div class="xp-part">' +
          '<div class="xp-part-main"><span class="xp-kind">' + esc(KIND_LABEL[m.kind] || m.kind) + '</span><b>' + esc(m.name) + '</b><small>' + esc(m.id) + ' · ' + esc(m.source || m.entry || '') + '</small></div>' +
          '<div class="xp-part-acts">' +
          (baseTaken
            ? '<span class="xp-taken">已取</span><button type="button" class="xp-mini" data-xp-put="' + esc(m.id) + '">装回</button>'
            : '<button type="button" class="xp-mini xp-mini-go" data-xp-take="' + esc(m.id) + '">取走</button>') +
          (isClone ? '' : '<button type="button" class="xp-mini" data-xp-clone="' + esc(m.id) + '">克隆</button>') +
          '</div></div>';
      }).join('') : '<p class="xp-empty">没有匹配的模块；换个词或切回全部类型。</p>';
      var kitEl = $('xp-kit-list');
      var cnt = $('xp-kit-count');
      if (cnt) cnt.textContent = kit.length + ' 件';
      if (kitEl) {
        kitEl.innerHTML = kit.length ? kit.map(function (x) {
          var isClone = !!x.cloneOf;
          var canPut = all.some(function (m) { return m.id === x.id; });
          return '<span class="xp-kit-chip' + (isClone ? ' is-clone' : '') + '" title="' + esc(x.id) + '">' + esc(x.name || x.id) +
            (isClone ? '（克隆）' : '') +
            '<button type="button" data-xp-put="' + esc(x.id) + '" title="从零件架装回库中">' + (canPut ? '装回' : '移除') + '</button></span>';
        }).join('') : '<span class="xp-kit-empty">零件架空着。点上面任一行「取走」或「克隆」。</span>';
      }
    }
    function kitAction(e) {
      var t = e.target.closest ? e.target.closest('[data-xp-take],[data-xp-put],[data-xp-clone]') : null;
      if (!t) return;
      var id = t.getAttribute('data-xp-take') || t.getAttribute('data-xp-put') || t.getAttribute('data-xp-clone');
      var mod = contractModules().filter(function (m) { return m.id === id; })[0] || readStore(KIT_KEY).filter(function (m) { return m.id === id; })[0];
      if (!mod) return;
      var kit = readStore(KIT_KEY);
      if (t.hasAttribute('data-xp-take')) {
        takeModuleIntoKit(mod, false);
        copyText(modulePack(mod)).catch(function () {});
        partStatus('已取走「' + mod.name + '」并复制零件描述；可随时装回。', 'ok');
      } else if (t.hasAttribute('data-xp-clone')) {
        var c = takeModuleIntoKit(mod, true);
        copyText(modulePack(c)).catch(function () {});
        partStatus('已克隆「' + c.name + '」并加入零件架；可与原件一起装壳。', 'ok');
      } else {
        writeStore(KIT_KEY, kit.filter(function (x) { return x.id !== id; }));
        partStatus('已把「' + mod.name + '」装回模块库（从零件架移除）。', 'ok');
      }
      renderParts();
    }
    $('xp-pane-parts').addEventListener('click', kitAction);
    $('xp-part-search').addEventListener('input', renderParts);
    $('xp-part-kind').addEventListener('change', renderParts);
    $('xp-shell-save').addEventListener('click', function () {
      var kit = readStore(KIT_KEY);
      if (!kit.length) { partStatus('零件架还空着：先取走或克隆至少一个模块。', 'err'); return; }
      var shells = readStore(SHELL_KEY);
      var sh = {
        schema: 'workbench/module-shell/v1', id: 'shell-' + Date.now(),
        name: '我的壳子 ' + (shells.length + 1), createdAt: today(),
        modules: kit.map(function (m) { return moduleDesc(m); })
      };
      shells.push(sh);
      writeStore(SHELL_KEY, shells);
      download(String(sh.name).replace(/\s+/g, '-') + '-', JSON.stringify(sh, null, 2), 'json', 'application/json;charset=utf-8');
      copyText(JSON.stringify(sh, null, 2)).catch(function () {});
      partStatus('已生成「' + sh.name + '」并下载 JSON（' + kit.length + ' 个模块）。', 'ok');
    });
    $('xp-shell-clone').addEventListener('click', function () {
      var shells = readStore(SHELL_KEY);
      if (!shells.length) { partStatus('还没有壳子：先取件，再点「生成壳子并下载」。', 'err'); return; }
      var last = shells[shells.length - 1];
      var copy = JSON.parse(JSON.stringify(last));
      copy.id = 'shell-' + Date.now();
      copy.name = last.name + ' 副本';
      copy.clonedFrom = last.id;
      copy.createdAt = today();
      copy.modules = (copy.modules || []).map(function (m, i) {
        m.id = String(m.id || ('part-' + i)) + '~shellcopy' + (shells.length + 1);
        m.name = (m.name || m.id) + ' · 壳副本';
        return m;
      });
      shells.push(copy);
      writeStore(SHELL_KEY, shells);
      download(String(copy.name).replace(/\s+/g, '-') + '-', JSON.stringify(copy, null, 2), 'json', 'application/json;charset=utf-8');
      copyText(JSON.stringify(copy, null, 2)).catch(function () {});
      partStatus('已按上一个壳子复制出「' + copy.name + '」并下载。', 'ok');
    });
    el._renderParts = renderParts;
    el._setTab = setTab;

    function fillBoards() {
      var list = boardsOf($('xp-subject').value);
      $('xp-board').innerHTML = list.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.title) + '（' + b.count + ' 张）</option>'; }).join('');
      el.querySelector('.xp-picks').innerHTML = list.map(function (b) {
        return '<label class="xp-pick"><input type="checkbox" value="' + esc(b.id) + '"><span>' + esc(b.title) + '</span><i>' + b.count + '</i></label>';
      }).join('');
    }
    function fillBooks() {
      loadTaxonomy($('xp-subject').value).then(function (tx) {
        var books = (tx && tx.textbook && tx.textbook.books) || [];
        $('xp-book').innerHTML = books.map(function (b) {
          return '<option value="' + esc(b.id) + '">' + esc(b.title) + '（' + (b.count || 0) + ' 张）</option>';
        }).join('');
        fillChaps();
      }).catch(function () { $('xp-book').innerHTML = ''; });
    }
    function fillChaps() {
      var books = booksOf($('xp-subject').value);
      var book = books.filter(function (b) { return b.id === $('xp-book').value; })[0];
      var chaps = (book && book.chapters) || [];
      $('xp-chap').innerHTML = '<option value="">全部章</option>' + chaps.map(function (c) {
        return '<option value="' + esc(c.id) + '">' + esc(c.title) + '（' + (c.count || 0) + ' 张）</option>';
      }).join('');
    }
    function scopeRows(v) {
      $('xp-board-row').classList.toggle('off', v !== 'board');
      $('xp-card-row').classList.toggle('off', v !== 'card');
      $('xp-merge-row').classList.toggle('off', v !== 'merge');
      $('xp-book-row').classList.toggle('off', v !== 'book');
      $('xp-chap-row').classList.toggle('off', v !== 'book');
      if (v === 'book') fillBooks();
    }
    function say(msg, cls) {
      var s = $('xp-status');
      s.textContent = msg;
      s.className = 'xp-status' + (cls ? ' ' + cls : '');
    }
    function run() {
      var scope = $('xp-scope').value;
      var fmt = $('xp-format').value;
      var go = $('xp-go'), cp = $('xp-copy');
      go.disabled = true; cp.disabled = true;
      go.textContent = '正在整理…';
      say('正在整理内容…', '');
      buildModel(currentOpt(el))
        .then(function (model) {
          if (!model.cards.length && !model.labs.length) {
            say(scope === 'merge' ? '先勾选至少两个板块。' : '这一取法没有匹配到内容，换个板块或卡号。', 'err');
            return;
          }
          var name = fileName(model);
          if (fmt === 'md') download(name, toMarkdown(model), 'md', 'text/markdown;charset=utf-8');
          else download(name, pack().build(model), 'html', 'text/html;charset=utf-8');
          say('已生成 ' + name + (fmt === 'md' ? '.md' : '.html') + (modelBrief(model) ? ' · ' + modelBrief(model) : ''), 'ok');
        })
        .catch(function (e) { say(e && e.message ? e.message : '打包失败', 'err'); })
        .then(function () { go.disabled = false; cp.disabled = false; go.textContent = '生成并下载'; });
    }
    function copyMd() {
      var go = $('xp-go'), cp = $('xp-copy');
      go.disabled = true; cp.disabled = true;
      say('正在整理 Markdown…', '');
      buildModel(currentOpt(el))
        .then(function (model) {
          if (!model.cards.length && !model.labs.length) {
            say('这一取法没有匹配到内容，换个板块或卡号。', 'err');
            return;
          }
          return copyText(toMarkdown(model)).then(function () {
            say('已复制 Markdown 到剪贴板' + (modelBrief(model) ? ' · ' + modelBrief(model) : ''), 'ok');
          });
        })
        .catch(function () { say('浏览器未允许写入剪贴板，请改用「生成并下载」获取 Markdown 文件。', 'err'); })
        .then(function () { go.disabled = false; cp.disabled = false; });
    }
    function applyCtx(box, prefill) {
      var c = ctxInfo();
      var ctxEl = box.querySelector('#xp-ctx');
      if (!ctxEl) return;
      if (!c) { ctxEl.classList.add('off'); ctxEl.innerHTML = ''; return; }
      ctxEl.classList.remove('off');
      ctxEl.innerHTML = '<span>当前页 · <b>' + esc(c.label) + '「' + esc(c.title) + '」</b></span><button type="button" data-xp-now>取走当前</button>';
      ctxEl.querySelector('[data-xp-now]').addEventListener('click', function () {
        var cur = ctxInfo();
        if (!cur) return;
        var sel = $('xp-subject');
        if ([].some.call(sel.options, function (o) { return o.value === cur.subject; })) sel.value = cur.subject;
        fillBoards(); fillBooks();
        if (cur.kind === 'card') { $('xp-scope').value = 'card'; $('xp-card').value = cur.id; }
        else if (cur.kind === 'board') { $('xp-scope').value = 'board'; if ($('xp-board')) $('xp-board').value = cur.id; }
        else { $('xp-scope').value = 'subject'; }
        scopeRows($('xp-scope').value);
        run();
      });
      if (prefill) {
        var s = $('xp-subject');
        if ([].some.call(s.options, function (o) { return o.value === c.subject; })) s.value = c.subject;
        fillBoards(); fillBooks();
        if (c.kind === 'card') { $('xp-scope').value = 'card'; $('xp-card').value = c.id; }
        else if (c.kind === 'board') { $('xp-scope').value = 'board'; if ($('xp-board')) $('xp-board').value = c.id; }
        else { $('xp-scope').value = 'subject'; }
        scopeRows($('xp-scope').value);
      }
    }

    el._applyCtx = applyCtx;
    fillBoards();
    scopeRows('board');
    applyCtx(el, true);
    renderParts();
    $('xp-subject').addEventListener('change', function () { fillBoards(); fillBooks(); applyCtx(el, false); });
    $('xp-book').addEventListener('change', fillChaps);
    $('xp-scope').addEventListener('change', function () { scopeRows(this.value); });
    $('xp-format').addEventListener('change', function () {
      $('xp-go').textContent = '生成并下载';
    });
    el.querySelector('.xp-x').addEventListener('click', function () { setOpen(false); });
    $('xp-go').addEventListener('click', run);
    $('xp-copy').addEventListener('click', copyMd);
  }

  function close() { closePanel(); }

  function save(model) {
    if (!model) return '';
    var name = fileName(model);
    download(name, pack().build(model), 'html', 'text/html;charset=utf-8');
    return name;
  }

  function mount() {
    if (document.getElementById('wb-export-fab')) return;
    var dock = document.getElementById('wbDock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'wbDock';
      dock.className = 'wb-dock';
      dock.setAttribute('role', 'group');
      dock.setAttribute('aria-label', '快捷操作');
      document.body.appendChild(dock);
    }
    var fab = document.createElement('button');
    fab.id = 'wb-export-fab';
    fab.type = 'button';
    fab.className = 'wb-dock-btn wb-dock-take';
    fab.title = '打开取用器：取走模块零件，或导出卡片 / 板块 / 实验卡';
    fab.setAttribute('aria-label', '打开取用器');
    fab.setAttribute('aria-expanded', 'false');
    fab.innerHTML = '<span class="dock-ico">⤓</span><span class="dock-tx">取用</span>';
    fab.addEventListener('click', panel);
    dock.insertBefore(fab, dock.firstChild);
    var syncFab = function () {
      var has = !!ctxInfo();
      fab.hidden = false;
      var tx = fab.querySelector('.dock-tx');
      if (tx) tx.textContent = has ? '取走本页' : '取用';
      fab.title = has ? '取走当前页内容，或打开模块零件库取走 / 装回 / 克隆' : '打开取用器：模块零件与知识内容都能取走';
      fab.setAttribute('aria-label', '打开取用器');
      var panelEl = document.getElementById('wb-export-panel');
      if (panelEl && panelEl.classList.contains('on') && typeof panelEl._applyCtx === 'function') panelEl._applyCtx(panelEl, true);
    };
    syncFab();
    window.addEventListener('hashchange', function () { setTimeout(syncFab, 120); setTimeout(syncFab, 600); });
    setTimeout(syncFab, 400);
  }

  function takeCard(id) {
    var c = (D().cards || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return Promise.reject(new Error('没有这张卡：' + id));
    return buildModelNow({ scope: 'card', subject: c.subject, card: c.id }).then(function (model) {
      if (!model.cards.length) throw new Error('这张卡没有可导出的正文');
      return save(model);
    });
  }

  function takeModule(kw) {
    var m = findModule(kw);
    if (!m) return Promise.reject(new Error('没有这个模块：' + kw));
    takeModuleIntoKit(m, false);
    if (!document.getElementById('wb-export-panel')) panel();
    setOpen(true);
    var el = document.getElementById('wb-export-panel');
    if (el && typeof el._setTab === 'function') el._setTab('parts');
    var s = document.getElementById('xp-parts-status');
    if (s) { s.textContent = '已取走「' + m.name + '」并复制零件描述，可在零件架里装回或继续装壳。'; s.className = 'xp-status ok'; }
    return copyText(modulePack(m)).then(function () { return m.name; }, function () { return m.name; });
  }
  function openParts(kw) {
    if (!document.getElementById('wb-export-panel')) panel();
    setOpen(true);
    var el = document.getElementById('wb-export-panel');
    if (el && typeof el._setTab === 'function') el._setTab('parts');
    var input = document.getElementById('xp-part-search');
    if (input && kw != null) { input.value = String(kw); }
    if (el && typeof el._renderParts === 'function') el._renderParts();
  }

  WB.exportUi = { mount: mount, open: panel, openParts: openParts, close: close, buildModel: buildModel, save: save, takeCard: takeCard, takeModule: takeModule, findModule: findModule, toMarkdown: toMarkdown };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})(window.WB = window.WB || {});
