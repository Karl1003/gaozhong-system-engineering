/* 阅读条：教材正文、长文、代码/公式面板就地调字号、行距、字宽、对比度。
   全局默认值来自设置（--rd-* 令牌）；本面板的改动只记在这个面板上，刷新保留。 */
(function () {
  'use strict';
  var KEY = 'wb-reading-panels';
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  var D = { size: 0, line: 0, measure: 0, contrast: 0, font: 0 };
  var RD_FONTS = ['', 'var(--font-reading), "Libre Baskerville", "Noto Serif SC", Georgia, serif', '"LXGW WenKai", "Kaiti SC", KaiTi, serif', 'var(--body), "Noto Sans SC", "Microsoft YaHei UI", system-ui, sans-serif', '"Source Serif 4", "Newsreader", "Noto Serif SC", Georgia, serif', '"LXGW Neo XiHei", "Noto Sans SC", sans-serif', '"Playfair Display", "Noto Serif SC", Georgia, serif', '"Cormorant Garamond", "LXGW WenKai", Georgia, serif'];

  function globals() {
    var cs = getComputedStyle(document.documentElement);
    return {
      size: parseFloat(cs.getPropertyValue('--rd-size')) || 16,
      line: parseFloat(cs.getPropertyValue('--rd-line')) || 1.72,
      measure: parseFloat(cs.getPropertyValue('--rd-measure')) || 72,
      contrast: parseInt(cs.getPropertyValue('--rd-contrast'), 10) || 1
    };
  }
  function state(key) {
    var g = globals();
    var s = store[key] || {};
    return {
      size: s.size || g.size,
      line: s.line || g.line,
      measure: s.measure || g.measure,
      contrast: s.contrast || g.contrast,
      font: s.font || 0
    };
  }
  function save(key, s) {
    store[key] = s;
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
  }
  function paint(el, s) {
    el.style.setProperty('--rd-size', s.size + 'px');
    el.style.setProperty('--rd-line', String(s.line));
    el.style.setProperty('--rd-measure', String(s.measure));
    el.setAttribute('data-rd-contrast', s.contrast >= 2 ? 'strong' : 'normal');
    if (RD_FONTS[s.font || 0]) el.style.setProperty('--rd-font', RD_FONTS[s.font || 0]); else el.style.removeProperty('--rd-font');
  }
  function bar(el, key) {
    var s = state(key);
    var box = document.createElement('div');
    box.className = 'rd-bar';
    box.setAttribute('role', 'toolbar');
    box.setAttribute('aria-label', '阅读设置：只作用于本面板');
    var btn = function (label, title, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'rd-btn'; b.textContent = label; b.title = title;
      b.addEventListener('click', fn);
      return b;
    };
    var step = function (delta) {
      s.size = Math.max(13, Math.min(22, +(s.size + delta).toFixed(1)));
      save(key, s); paint(el, s);
    };
    var cycle = function (field, values) {
      var i = values.indexOf(s[field]);
      s[field] = values[(i + 1) % values.length];
      save(key, s); paint(el, s);
    };
    box.appendChild(btn('A−', '字号减一档', function () { step(-1); }));
    box.appendChild(btn('A＋', '字号加一档', function () { step(1); }));
    box.appendChild(btn('字族', '默认 / 文楷 / 黑体 / 西文衬线 / 新晰黑 / 编辑衬线 / 古典衬线', function () { s.font = ((s.font || 0) + 1) % RD_FONTS.length; save(key, s); paint(el, s); }));
    box.appendChild(btn('行距', '紧凑 / 标准 / 宽松', function () { cycle('line', [1.55, 1.72, 1.95]); }));
    box.appendChild(btn('字宽', '窄 / 中 / 宽', function () { cycle('measure', [56, 72, 96]); }));
    box.appendChild(btn('对比', '标准 / 加强', function () { cycle('contrast', [1, 2]); }));
    var reset = btn('复位', '恢复全局默认', function () {
      delete store[key];
      try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {}
      s = state(key); paint(el, s);
    });
    reset.className = 'rd-btn rd-btn--ghost';
    box.appendChild(reset);
    el.insertBefore(box, el.firstChild);
    paint(el, s);
  }
  function own(el) {
    var bar = el.querySelector('.rd-bar');
    return bar && bar.parentNode === el ? bar : null;
  }
  function scan() {
    var nodes = document.querySelectorAll('[data-reading]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var old = own(el);
      if (el.dataset.rdReady === '1' && old) continue;
      if (old) old.parentNode.removeChild(old);
      el.dataset.rdReady = '1';
      bar(el, el.getAttribute('data-reading') || 'panel');
    }
  }
  window.WBReading = { scan: scan, resetAll: function () { store = {}; try { localStorage.removeItem(KEY); } catch (e) {} } };
  var view = document.getElementById('view');
  if (view && window.MutationObserver) new MutationObserver(scan).observe(view, { childList: true, subtree: true });
  document.addEventListener('wb:apply', function () { setTimeout(scan, 30); });
  setTimeout(scan, 500);
  setInterval(scan, 1500);
})();
