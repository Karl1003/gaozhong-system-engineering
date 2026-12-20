(function () {
  'use strict';
  if (window.__wbExplainInit) return;
  window.__wbExplainInit = true;
  var AUTO = '.page-head .sub, .wbd-kbd-tip, .wbd-card-tip';

  function isOn() { return document.body.classList.contains('show-explain'); }

  function syncBtn() {
    var btn = document.getElementById('explainBtn');
    if (!btn) return;
    var on = isOn();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? '隐藏说明（快捷键 ?）' : '显示说明（快捷键 ?）';
  }

  function setMode(on) {
    document.body.classList.toggle('show-explain', !!on);
    syncBtn();
  }

  function toggleMode() { setMode(!isOn()); }

  function mark(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(AUTO) && !root.hasAttribute('data-ex')) root.setAttribute('data-ex', '');
    if (!root.querySelectorAll) return;
    root.querySelectorAll(AUTO).forEach(function (el) {
      if (!el.hasAttribute('data-ex')) el.setAttribute('data-ex', '');
    });
  }

  function scan(root) {
    mark(root);
    if (root && root.parentElement) mark(root.parentElement);
  }

  function boot() {
    scan(document.body);
    var btn = document.getElementById('explainBtn');
    if (btn) btn.addEventListener('click', toggleMode);
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === 'Escape' && isOn()) { e.preventDefault(); setMode(false); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '?' || (e.shiftKey && (e.code === 'Slash' || e.key === '/'))) {
        e.preventDefault();
        toggleMode();
      }
    });
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var nodes = list[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) {
          if (nodes[j].nodeType === 1) scan(nodes[j]);
        }
      }
    });
    var view = document.getElementById('view');
    var right = document.getElementById('rightRail');
    if (view) mo.observe(view, { childList: true, subtree: true });
    if (right) mo.observe(right, { childList: true, subtree: true });
    window.addEventListener('hashchange', function () { setTimeout(function () { scan(document.body); }, 60); });
    syncBtn();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();