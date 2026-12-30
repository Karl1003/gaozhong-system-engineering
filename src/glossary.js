/* glossary | 知识卡便签：正文术语点按或右键，就地调取知识卡，像便签一样悬浮 */
(function (WB) {
  'use strict';

  var MAX_TERM = 24;
  var CONTENT_SEL = '#view, #rightRail, .drawer-panel, #wbAssistOut';
  var SKIP_SEL = '#wbGlossPop, #wbAssist .wa-head, #wbAssist .wa-in, #wbAssist .wa-chips, #wbDock, #wb-export-panel, .wbd-menu, .wbd-sheet, button, a, input, textarea, select, summary, label, [contenteditable], [role="button"], [data-action], [data-tp-deep], .tp-term, script, style, noscript';

  var byFirst = Object.create(null);
  var byKey = Object.create(null);
  var built = false;
  var loading = {};

  var pop = null;
  var popEntry = null;
  var popCards = [];
  var popIndex = 0;
  var popSeq = 0;
  var popX = 0;
  var popY = 0;
  var popError = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getData() {
    try { return DATA; } catch (e) { return window.DATA || {}; }
  }

  function ensureIndex() {
    if (built) return;
    built = true;
    (getData().cards || []).forEach(function (c) {
      var title = String(c.title || '').trim();
      if (title.length < 2) return;
      var key = title.toLowerCase();
      var entry = byKey[key];
      if (!entry) {
        entry = { key: key, title: title, cards: [] };
        byKey[key] = entry;
        var ch = key.charAt(0);
        (byFirst[ch] = byFirst[ch] || []).push(entry);
      }
      entry.cards.push(c);
    });
    Object.keys(byFirst).forEach(function (ch) {
      byFirst[ch].sort(function (a, b) { return b.key.length - a.key.length; });
    });
  }

  function asciiWord(ch) {
    return /[a-z0-9]/i.test(ch || '');
  }

  function matchAtOffset(text, offset) {
    if (!text || !text.trim()) return null;
    var idx = offset;
    if (idx >= text.length) idx = text.length - 1;
    if (idx < 0) return null;
    var best = null;
    var stop = Math.max(0, idx - MAX_TERM);
    for (var pos = idx; pos >= stop; pos--) {
      var list = byFirst[text.charAt(pos).toLowerCase()];
      if (!list) continue;
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        var len = entry.key.length;
        if (pos + len <= idx) continue;
        if (pos + len > text.length) continue;
        if (best && len <= best.key.length) continue;
        if (text.substr(pos, len).toLowerCase() !== entry.key) continue;
        if (asciiWord(entry.key.charAt(0)) && pos > 0 && asciiWord(text.charAt(pos - 1))) continue;
        if (asciiWord(entry.key.charAt(entry.key.length - 1)) && pos + len < text.length && asciiWord(text.charAt(pos + len))) continue;
        best = entry;
      }
    }
    return best;
  }

  function matchInNode(node, offset) {
    var text = node.nodeValue || '';
    return matchAtOffset(text, offset) || matchAtOffset(text, offset - 1);
  }

  function pointInfo(x, y) {
    if (document.caretRangeFromPoint) {
      var r = document.caretRangeFromPoint(x, y);
      if (r) return { node: r.startContainer, offset: r.startOffset };
    }
    if (document.caretPositionFromPoint) {
      var p = document.caretPositionFromPoint(x, y);
      if (p) return { node: p.offsetNode, offset: p.offset };
    }
    return null;
  }

  function eligible(node) {
    if (!node || node.nodeType !== 3) return null;
    var el = node.parentElement;
    if (!el || !el.closest) return null;
    if (!el.closest(CONTENT_SEL)) return null;
    if (el.closest(SKIP_SEL)) return null;
    return el;
  }

  function hitAtPoint(x, y) {
    var info = pointInfo(x, y);
    if (!info || !info.node || info.node.nodeType !== 3) return null;
    if (!eligible(info.node)) return null;
    var entry = matchInNode(info.node, info.offset);
    return entry ? { entry: entry } : null;
  }

  function lookupExact(text) {
    ensureIndex();
    return byKey[String(text || '').trim().toLowerCase()] || null;
  }

  function findCards(query) {
    ensureIndex();
    var q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    if (byKey[q]) return byKey[q].cards.slice();
    var exact = [];
    var partial = [];
    Object.keys(byKey).forEach(function (key) {
      if (key.indexOf(q) >= 0 || (q.indexOf(key) >= 0 && key.length >= 2)) {
        var cards = byKey[key].cards;
        if (key === q) exact = exact.concat(cards);
        else partial = partial.concat(cards);
      }
    });
    return exact.concat(partial).slice(0, 30);
  }

  function contentOf(bid) {
    var store = window.__CARD_CONTENT__;
    return store && store[bid] ? store[bid] : null;
  }

  function loadBoard(bid) {
    var have = contentOf(bid);
    if (have) return Promise.resolve(have);
    if (loading[bid]) return loading[bid];
    loading[bid] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'data/card-content/' + encodeURIComponent(bid) + '.js';
      s.onload = function () {
        var arr = contentOf(bid) || [];
        if (!contentOf(bid)) {
          delete loading[bid];
          reject(new Error('卡片正文包为空：' + bid));
          return;
        }
        resolve(arr);
      };
      s.onerror = function () {
        delete loading[bid];
        s.remove();
        reject(new Error('卡片正文加载失败：' + bid));
      };
      document.head.appendChild(s);
    });
    return loading[bid];
  }

  function itemOf(card) {
    var arr = contentOf(card.bid);
    if (!arr) return null;
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === card.id) return arr[i];
    return null;
  }

  function cleanText(s) {
    return String(s == null ? '' : s).replace(/^【[^】]{1,40}】\s*/, '').replace(/\s+/g, ' ').trim();
  }

  function snippet(s, max) {
    var t = cleanText(s);
    if (t.length <= max) return t;
    return t.slice(0, max).replace(/[，。；、,.!?！？]+$/, '') + '…';
  }

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'wbGlossPop';
    pop.className = 'glp';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '知识卡便签');
    pop.hidden = true;
    document.body.appendChild(pop);
    pop.addEventListener('click', onPopClick);
    return pop;
  }

  function positionPop(x, y) {
    if (!pop || pop.hidden) return;
    popX = x; popY = y;
    var w = pop.offsetWidth || 332;
    var h = pop.offsetHeight || 210;
    var pad = 12;
    var left = x + 14;
    if (left + w > window.innerWidth - pad) left = x - w - 14;
    left = Math.max(pad, Math.min(left, window.innerWidth - w - pad));
    var top = y + 12;
    if (top + h > window.innerHeight - pad) top = y - h - 12;
    top = Math.max(pad, Math.min(top, window.innerHeight - h - pad));
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }

  function cardHtml(card, item) {
    var label = [card.subject, card.board].filter(Boolean).join(' · ');
    var alt = popCards.length > 1
      ? '<div class="glp-alts">' + popCards.map(function (c, i) {
          return '<button type="button" class="glp-alt' + (i === popIndex ? ' on' : '') + '" data-glp-alt="' + i + '">' + esc(c.subject || '') + ' · ' + esc(c.board || '') + '</button>';
        }).join('') + '</div>'
      : '';
    var term = item && item.term && item.term.en ? String(item.term.en) : '';
    var def;
    if (popError) {
      def = '<div class="glp-def is-err">' + esc(popError) + '</div>';
    } else if (!item) {
      def = '<div class="glp-def is-loading">正在调取知识卡…</div>';
    } else {
      var full = cleanText(item.definition || item.ex || '');
      if (!full) full = cleanText(item.exam || item.position || '');
      def = full
        ? '<div class="glp-def">' + esc(snippet(full, 190)) + '</div>'
        : '<div class="glp-def is-empty">这张卡的正文待补；可打开卡片页看教材原文与其他信息。</div>';
    }
    var status = '<div class="glp-status" data-glp-status aria-live="polite"></div>';
    return '<div class="glp-head"><span class="glp-kind">知识卡 · ' + esc(label || '解行相应') + '</span>' +
      '<button type="button" class="glp-x" data-glp-close aria-label="关闭知识卡便签">×</button></div>' +
      alt +
      '<div class="glp-title">' + esc(card.title) + '</div>' +
      (term ? '<div class="glp-term">' + esc(term) + '</div>' : '') +
      def +
      '<div class="glp-foot"><button type="button" class="glp-open" data-glp-open>打开卡片 →</button>' +
      '<button type="button" class="glp-take" data-glp-take title="生成单卡 HTML 下载">取走</button></div>' +
      status;
  }

  function renderPop() {
    if (!pop || !popEntry) return;
    var card = popCards[popIndex];
    if (!card) { closePop(); return; }
    var item = itemOf(card);
    pop.innerHTML = cardHtml(card, item);
    pop.hidden = false;
    pop.classList.add('on');
  }

  function loadSelected() {
    var seq = popSeq;
    var card = popCards[popIndex];
    popError = '';
    if (!card) return;
    if (contentOf(card.bid)) {
      renderPop();
      if (popEntry) positionPop(popX, popY);
      return;
    }
    loadBoard(card.bid).then(function () {
      if (seq !== popSeq) return;
      renderPop();
      positionPop(popX, popY);
    }).catch(function (err) {
      if (seq !== popSeq) return;
      popError = (err && err.message) || '卡片正文加载失败；点「打开这张卡」直接看';
      renderPop();
      positionPop(popX, popY);
    });
  }

  function openEntry(entry, x, y) {
    ensurePop();
    popSeq += 1;
    popEntry = entry;
    popCards = entry.cards.slice(0, 6);
    popIndex = 0;
    popError = '';
    popX = x;
    popY = y;
    renderPop();
    positionPop(x, y);
    loadSelected();
  }

  function closePop() {
    if (!pop) return;
    popSeq += 1;
    pop.classList.remove('on');
    pop.hidden = true;
    popEntry = null;
    popCards = [];
    popError = '';
  }

  function selectAlt(i) {
    if (!popCards[i]) return;
    popIndex = i;
    popError = '';
    renderPop();
    positionPop(popX, popY);
    loadSelected();
  }

  function onPopClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var card = popCards[popIndex];
    if (!card) return;
    if (t.closest('[data-glp-close]')) { ev.preventDefault(); closePop(); return; }
    var alt = t.closest('[data-glp-alt]');
    if (alt) { ev.preventDefault(); selectAlt(Number(alt.getAttribute('data-glp-alt')) || 0); return; }
    if (t.closest('[data-glp-open]')) {
      ev.preventDefault();
      var hash = (WB.router && WB.router.hashFor) ? WB.router.hashFor('card', { card: card.id }) : ('#/card/' + card.id);
      closePop();
      location.hash = hash;
      return;
    }
    if (t.closest('[data-glp-take]')) {
      ev.preventDefault();
      var status = pop.querySelector('[data-glp-status]');
      var btn = t.closest('[data-glp-take]');
      if (btn) btn.disabled = true;
      if (status) status.textContent = '正在整理这张卡…';
      var api = WB.exportUi;
      if (!api || typeof api.takeCard !== 'function') {
        if (status) status.textContent = '取用器没装载，刷新一次再试';
        if (btn) btn.disabled = false;
        return;
      }
      api.takeCard(card.id).then(function (name) {
        if (status) { status.textContent = '已生成 ' + name + '.html'; status.className = 'glp-status ok'; }
        if (btn) btn.disabled = false;
      }).catch(function (err) {
        if (status) { status.textContent = (err && err.message) || '取走失败'; status.className = 'glp-status err'; }
        if (btn) btn.disabled = false;
      });
    }
  }

  function handleContext(target, x, y, selectedText) {
    if (selectedText) {
      var selEntry = lookupExact(selectedText);
      if (!selEntry) return false;
      openEntry(selEntry, x, y);
      return true;
    }
    var t = target && target.nodeType !== 1 ? target.parentElement : target;
    if (!t || !t.closest) return false;
    if (t.closest(SKIP_SEL)) return false;
    var hit = hitAtPoint(x, y);
    if (!hit) return false;
    openEntry(hit.entry, x, y);
    return true;
  }

  function explain(term, x, y) {
    var text = String(term || '').trim();
    if (!text) return null;
    var entry = lookupExact(text);
    if (!entry) {
      var cards = findCards(text);
      if (cards.length) entry = byKey[String(cards[0].title || '').toLowerCase()] || { key: '', title: cards[0].title, cards: cards };
    }
    if (!entry) return null;
    var px = typeof x === 'number' ? x : Math.round(window.innerWidth / 2 - 160);
    var py = typeof y === 'number' ? y : Math.round(window.innerHeight / 3);
    openEntry(entry, px, py);
    return entry;
  }

  document.addEventListener('click', function (e) {
    if (e.button !== 0 || e.defaultPrevented) return;
    if (e.target && e.target.closest && e.target.closest('#wbGlossPop')) return;
    var sel = window.getSelection ? String(window.getSelection()).trim() : '';
    if (sel) return;
    var hit = hitAtPoint(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    e.stopPropagation();
    openEntry(hit.entry, e.clientX, e.clientY);
  }, true);

  document.addEventListener('pointerdown', function (e) {
    if (!pop || pop.hidden) return;
    if (e.target && e.target.closest && e.target.closest('#wbGlossPop')) return;
    closePop();
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && pop && !pop.hidden) closePop();
  }, true);

  window.addEventListener('resize', function () {
    if (pop && !pop.hidden) positionPop(popX, popY);
  });

  window.addEventListener('hashchange', closePop);

  WB.glossary = {
    lookup: lookupExact,
    find: findCards,
    explain: explain,
    close: closePop,
    handleContext: handleContext,
    openAt: openEntry,
    cardItem: itemOf
  };
})(window.WB = window.WB || {});