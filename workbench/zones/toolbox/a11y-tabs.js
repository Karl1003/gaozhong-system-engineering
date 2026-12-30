(function () {
  'use strict';

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function visible(list) {
    return list.filter(function (el) {
      return !el.hidden && el.getAttribute('data-module-hidden') !== '1' && el.offsetParent !== null;
    });
  }

  function bind() {
    var panels = {};
    $$('.panel[id^="panel-"]').forEach(function (panel) { panels[panel.id.slice(6)] = panel; });

    $$('.tab[data-tool]').forEach(function (tab) {
      var tool = tab.dataset.tool;
      if (!tool) return;
      if (!tab.id) tab.id = 'tab-' + tool;
      if (panels[tool]) {
        tab.setAttribute('aria-controls', 'panel-' + tool);
        if (!panels[tool].hasAttribute('aria-labelledby')) panels[tool].setAttribute('aria-labelledby', tab.id);
      }
    });

    $$('.tab-fav[data-tool]').forEach(function (btn) {
      var tool = btn.dataset.tool;
      if (!tool) return;
      if (!btn.id) btn.id = 'fav-tab-' + tool;
      if (panels[tool]) btn.setAttribute('aria-controls', 'panel-' + tool);
      if (!btn.hasAttribute('aria-label')) {
        var text = (btn.textContent || '').trim();
        if (text) btn.setAttribute('aria-label', '常用工具：' + text);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var cur = e.target && e.target.closest ? e.target.closest('.tab[data-tool], .tab-fav[data-tool]') : null;
      if (!cur) return;
      var key = e.key;
      if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'ArrowDown' && key !== 'ArrowUp' && key !== 'Home' && key !== 'End') return;
      var isFav = cur.classList.contains('tab-fav');
      var list = visible($$(isFav ? '.tab-fav[data-tool]' : '.tab[data-tool]'));
      if (list.length < 2) return;
      var i = list.indexOf(cur);
      if (i < 0) return;
      var next;
      if (key === 'Home') next = list[0];
      else if (key === 'End') next = list[list.length - 1];
      else if (key === 'ArrowRight' || key === 'ArrowDown') next = list[(i + 1) % list.length];
      else next = list[(i - 1 + list.length) % list.length];
      if (!next || next === cur) return;
      e.preventDefault();
      next.focus();
      next.click();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();