(function () {
  'use strict';

  var FAV = ['console', 'calc', 'formula', 'words', 'text', 'ledger', 'convert', 'ai'];
  var VIEW_KEY = 'ut.navView';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function init() {
    var nav = $('.tabs');
    var favList = $('#favList');
    var all = $('#tabsAll');
    var toggle = $('#favViewToggle');
    if (!nav || !favList || !all || !toggle) return;

    var byTool = {};
    $$('.tab[data-tool]', nav).forEach(function (tab) { byTool[tab.dataset.tool] = tab; });

    FAV.forEach(function (key) {
      var src = byTool[key];
      if (!src) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab-fav';
      btn.dataset.tool = key;
      var svg = src.querySelector('svg');
      var label = $('.tab-label', src);
      if (svg) btn.appendChild(svg.cloneNode(true));
      if (label) {
        var span = document.createElement('span');
        span.className = 'tab-label';
        span.textContent = label.textContent;
        btn.appendChild(span);
      }
      btn.addEventListener('click', function () { src.click(); });
      favList.appendChild(btn);
    });

    function syncActive() {
      $$('.tab-fav', favList).forEach(function (fav) {
        var src = byTool[fav.dataset.tool];
        var on = !!(src && src.classList.contains('active'));
        fav.classList.toggle('active', on);
        fav.hidden = !!(src && src.hidden);
        var srcLabel = src && $('.tab-label', src);
        var favLabel = $('.tab-label', fav);
        if (srcLabel && favLabel) favLabel.textContent = srcLabel.textContent;
      });
    }

    function applyView(view) {
      var showAll = view === 'all';
      nav.classList.toggle('nav-all', showAll);
      toggle.textContent = showAll ? '常用' : '全部';
      toggle.setAttribute('aria-pressed', showAll ? 'true' : 'false');
      try { localStorage.setItem(VIEW_KEY, showAll ? 'all' : 'fav'); } catch (e) {}
    }

    toggle.addEventListener('click', function () {
      applyView(nav.classList.contains('nav-all') ? 'fav' : 'all');
    });

    var saved = 'fav';
    try { saved = localStorage.getItem(VIEW_KEY) || 'fav'; } catch (e) {}
    applyView(saved === 'all' ? 'all' : 'fav');

    nav.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('.tab[data-tool]');
      if (t) setTimeout(syncActive, 0);
    });
    syncActive();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
