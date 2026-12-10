/* ============================================================
   style-lib.js — 外观运行时（把配置变成页面状态）
   版本：A1.0 / 2026-12-08
   依赖：bases.css / increments.css
   ------------------------------------------------------------
   页面标记约定：
   <html data-base="paper" data-theme="day" data-inc="micro kinetic">
   <section data-wb-module="K1">        ← 由本脚本按配置自动套用
   配置来源：localStorage['cf-style-config']，缺省回落 registry 默认列。
   ============================================================ */
(function () {
  var KEY = 'cf-style-config';
  var DEFAULTS = {
    S1: ['coldlight', 'night'], S2: ['coldlight', 'night'],
    K1: ['paper', 'day'], K2: ['coldlight', 'day'], K3: ['coldlight', 'day'], K4: ['coldlight', 'night'],
    K5: ['paper', 'day'], K6: ['gpt', 'day'], K7: ['kraft', 'day'], K8: ['ledger', 'day'],
    T1: ['coldlight', 'night'], T2: ['deepseek', 'day'], T3: ['claude', 'day'], T4: ['coldlight', 'day'],
    B1: ['ledger', 'day'], B2: ['coldlight', 'night'], B3: ['paper', 'day']
  };
  var DEFAULT_INC = { micro: true, kinetic: true, parallax: false, cursor: false, voice: false };
  var READING = ['K1', 'K5', 'K6', 'B1', 'B3'];  // 阅读区：增量只留 micro

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function autoTheme() {
    var h = new Date().getHours();
    return (h >= 19 || h < 7) ? 'night' : 'day';
  }
  function resolveTheme(t) { return (!t || t === 'auto') ? autoTheme() : t; }

  function apply(el, base, theme, incs) {
    el.setAttribute('data-base', base);
    el.setAttribute('data-theme', resolveTheme(theme));
    var list = Object.keys(incs || {}).filter(function (k) { return incs[k]; });
    el.setAttribute('data-inc', list.join(' '));
  }

  /* 把配置套到整页 + 每个模块 */
  function init(root) {
    root = root || document.documentElement;
    var cfg = read();
    var g = cfg.global || {};
    if (cfg.base) apply(root, cfg.base, g.theme || cfg.theme || 'day', cfg.increments || DEFAULT_INC);
    if (g.fontSize) root.style.setProperty('--fs', g.fontSize + 'px');
    if (g.density === 'compact') root.style.setProperty('--sp4', '12px');
    if (g.density === 'loose') root.style.setProperty('--sp4', '24px');
    if (g.fx === false) root.classList.add('fx-off');
    if (g.wall) root.style.setProperty('--wall', 'url("' + g.wall + '")');

    (root.querySelectorAll ? root : document).querySelectorAll('[data-wb-module]').forEach(function (el) {
      var id = el.getAttribute('data-wb-module');
      var slot = el.getAttribute('data-wb-slot');
      var m = (cfg.modules || {})[id] || {};
      var d = DEFAULTS[slot] || DEFAULTS[id] || ['paper', 'day'];
      var incs = m.incs || DEFAULT_INC;
      if (READING.indexOf(slot) >= 0) incs = { micro: incs.micro !== false };
      apply(el, m.base || d[0], m.theme || d[1], incs);
    });

    observeEnter(root);
    bindParallax(root);
    bindCursor(root, cfg);
  }

  /* 进场动效：只播一次 */
  var io = null;
  function observeEnter(root) {
    if (!('IntersectionObserver' in window)) return;
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .12 });
    (root.querySelectorAll ? root : document).querySelectorAll('.ui-enter:not(.in)').forEach(function (el) { io.observe(el); });
  }

  /* 视差：指针驱动，节流到帧，尊重 reduced-motion */
  function bindParallax(root) {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    var scopes = (root.querySelectorAll ? root : document).querySelectorAll('[data-inc~="parallax"]');
    scopes.forEach(function (sc) {
      var raf = 0, nx = 0, ny = 0;
      sc.addEventListener('pointermove', function (e) {
        var r = sc.getBoundingClientRect();
        nx = (e.clientX - r.left) / r.width - .5;
        ny = (e.clientY - r.top) / r.height - .5;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          sc.style.setProperty('--px', nx.toFixed(3));
          sc.style.setProperty('--py', ny.toFixed(3));
        });
      }, { passive: true });
      sc.addEventListener('pointerleave', function () {
        sc.style.setProperty('--px', 0); sc.style.setProperty('--py', 0);
      });
    });
  }

  /* 光标：只在 data-inc 含 cursor 的作用域内启用 */
  function bindCursor(root, cfg) {
    if (window.matchMedia('(hover: none)').matches) return;
    var el = document.querySelector('.ui-cursor');
    if (!el) { el = document.createElement('div'); el.className = 'ui-cursor'; document.body.appendChild(el); }
    var on = false;
    document.addEventListener('pointermove', function (e) {
      var scope = e.target.closest && e.target.closest('[data-inc~="cursor"]');
      if (scope) { on = true; el.classList.add('on'); }
      else if (on) { on = false; el.classList.remove('on'); }
      el.style.left = e.clientX + 'px';
      el.style.top = e.clientY + 'px';
      var hit = e.target.closest && e.target.closest('a,button,[data-cursor]');
      el.classList.toggle('grow', !!hit);
    }, { passive: true });
  }

  window.WBStyle = {
    init: init, apply: apply, readConfig: read,
    save: function (cfg) { localStorage.setItem(KEY, JSON.stringify(cfg)); },
    theme: { auto: autoTheme, resolve: resolveTheme },
    setFx: function (on) { document.documentElement.classList.toggle('fx-off', !on); },
    defaults: DEFAULTS
  };
})();
