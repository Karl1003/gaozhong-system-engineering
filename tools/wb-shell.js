(function () {
  'use strict';

  var NAME = '巧传成范';
  var TAGLINE = '工具链 · 本机运行 · 数据不出设备';
  var THEME_KEY = 'ut.theme';

  function $(sel, root) { return (root || document).querySelector(sel); }

  function setText(el, value) {
    if (el && el.textContent !== value) el.textContent = value;
  }

  function applyBrand() {
    setText($('#siteName'), NAME);
    setText($('#siteTagline'), TAGLINE);
    setText($('#footerBrand'), NAME);
    if (document.title !== NAME) document.title = NAME;

    var footP = $('.footer p');
    if (footP) {
      footP.innerHTML = footP.innerHTML
        .replace(/MoJu KitSet\s*·?\s*/g, '')
        .replace(/墨以立思，?\s*矩以立度，?\s*器以成事，?\s*集以汇用/g, TAGLINE);
    }

    var desc = $('meta[name="description"]');
    if (desc) desc.setAttribute('content', '巧传成范：效率、计算、文本、格式、逻辑与 AI 工具，全部在本机运行，数据不出设备。');
  }

  function readTheme() {
    try { return JSON.parse(localStorage.getItem(THEME_KEY) || 'null'); } catch (e) { return null; }
  }

  function initTheme() {
    var q = '';
    try { q = new URLSearchParams(location.search); } catch (e) {}
    var qt = q && q.get ? q.get('theme') : '';
    if (qt === 'dark' || qt === 'light') {
      document.documentElement.setAttribute('data-theme', qt);
      try { localStorage.setItem(THEME_KEY, JSON.stringify(qt)); } catch (e) {}
    } else {
      var saved = readTheme();
      if (saved === 'dark' || saved === 'light') {
        document.documentElement.setAttribute('data-theme', saved === 'dark' ? 'dark' : 'light');
      }
    }
    var qb = q && q.get ? q.get('base') : '';
    if (qb) document.documentElement.setAttribute('data-base', qb);
  }

  function applyEmbed() {
    var query = /[?&]embed=1(?:&|$)/.test(location.search || '');
    var attr = document.documentElement.getAttribute('data-embed') === '1';
    var inFrame = false;
    try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
    if (query || attr || inFrame) document.body.classList.add('embed');
  }

  function exposeShell() {
    function clickId(id) { var el = $(id); if (el) el.click(); }
    var missing = ['#paletteBtn', '#profileBtn', '#appearanceBtn', '#themeToggle']
      .filter(function (id) { return !$(id); });
    if (missing.length) console.warn('[wb-shell] 缺少控件：', missing.join(', '));
    window.WB_SHELL = {
      openPalette: function () { clickId('#paletteBtn'); },
      openProfile: function () { clickId('#profileBtn'); },
      openAppearance: function () { clickId('#appearanceBtn'); },
      toggleTheme: function () { clickId('#themeToggle'); }
    };
  }

  function applyThemeData(data) {
    if (!data || data.type !== 'wb-theme') return;
    var root = document.documentElement;
    if (data.theme) root.setAttribute('data-theme', data.theme);
    if (data.base) root.setAttribute('data-base', data.base);
    if (data.vars) {
      Object.keys(data.vars).forEach(function (k) {
        if (data.vars[k]) root.style.setProperty(k, data.vars[k]);
      });
    }
    document.body.classList.add('wb-embed');
  }

  window.addEventListener('message', function (event) {
    var data = event.data || {};
    if (data.type === 'wb-theme') applyThemeData(data);
  });

  function init() {
    applyBrand();
    initTheme();
    applyEmbed();
    exposeShell();
    if (!document.documentElement.getAttribute('data-base')) document.documentElement.setAttribute('data-base', 'coldlight');
    try {
      if (window.parent && window.parent !== window) window.parent.postMessage({ type: 'wb-ready' }, '*');
    } catch (e) {}

    var targets = ['#siteName', '#siteTagline', '#footerBrand']
      .map(function (s) { return $(s); })
      .filter(Boolean);
    if (window.MutationObserver && targets.length) {
      var mo = new MutationObserver(applyBrand);
      targets.forEach(function (el) { mo.observe(el, { childList: true, characterData: true }); });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
