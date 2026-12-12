/* 巧传成范 · 控制台模块宿主
 * 只做三件事：
 * 1. 把模块清单渲染成可勾选的编排面板；
 * 2. 按「全部 / 教学台 / 计算台 / 日常台」组合模块；
 * 3. 把停用模块从标签、面板、快捷入口中一起隐藏，并把偏好写进当前档案。
 * 面板业务逻辑仍留在 app.js，后续新增模块只需在 moju-modules.js 登记。
 */
(function (global) {
  'use strict';

  var MODULES = global.MOJ_MODULES;
  var STORAGE_KEY = 'ut.modulesOff';
  var mounted = false;
  var root = null;
  var store = null;
  var toast = null;

  if (!MODULES) return;

  function text(value) {
    return String(value == null ? '' : value);
  }

  function moduleIds() {
    return MODULES.allIds();
  }

  function normalizeOff(value) {
    var allowed = moduleIds();
    var core = MODULES.list().filter(function (item) { return item.core; }).map(function (item) { return item.id; });
    var result = [];
    (Array.isArray(value) ? value : []).forEach(function (id) {
      id = text(id);
      if (allowed.indexOf(id) >= 0 && core.indexOf(id) < 0 && result.indexOf(id) < 0) result.push(id);
    });
    return result;
  }

  function readOff() {
    return normalizeOff(store ? store.get(STORAGE_KEY, []) : []);
  }

  function writeOff(off) {
    if (store) store.set(STORAGE_KEY, normalizeOff(off));
  }

  function isOff(id, off) {
    return (off || readOff()).indexOf(text(id)) >= 0;
  }

  function markHidden(el, hidden) {
    if (!el || el.nodeType !== 1) return;
    if (hidden) {
      el.setAttribute('data-module-hidden', '1');
      el.setAttribute('aria-hidden', 'true');
    } else {
      el.removeAttribute('data-module-hidden');
      el.removeAttribute('aria-hidden');
    }
  }

  function targetElements(id) {
    var selector = '[data-tool="' + id + '"], [data-console-go="' + id + '"], [data-module-dep~="' + id + '"]';
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function panelElement(id) {
    return document.getElementById('panel-' + id);
  }

  function applyVisibility(off) {
    off = off || readOff();
    var mods = MODULES.list();
    mods.forEach(function (mod) {
      var hidden = off.indexOf(mod.id) >= 0 && !mod.core;
      var panel = panelElement(mod.id);
      markHidden(panel, hidden);
      targetElements(mod.id).forEach(function (el) {
        // 标签和面板本身用同一套 data-module-hidden 规则；
        // 不在模块宿主里直接改 display，避免破坏原有布局。
        markHidden(el, hidden);
      });
    });

    var activeTab = document.querySelector('.tab.active');
    if (activeTab) {
      var activeId = activeTab.getAttribute('data-tool');
      if (activeId && isOff(activeId, off)) {
        var consoleTab = document.querySelector('.tab[data-tool="console"]');
        if (consoleTab && typeof consoleTab.click === 'function') consoleTab.click();
      }
    }

    try {
      document.dispatchEvent(new CustomEvent('moju:modules-changed', { detail: { off: off.slice() } }));
    } catch (err) { /* 旧浏览器忽略自定义事件 */ }
  }

  function activeBundleId(off) {
    if (!off.length) return 'all';
    var onIds = MODULES.list().filter(function (item) { return off.indexOf(item.id) < 0; }).map(function (item) { return item.id; });
    var found = '';
    (MODULES.bundles || []).forEach(function (bundle) {
      if (found || !bundle.ids) return;
      if (onIds.length === bundle.ids.length && bundle.ids.every(function (id) { return onIds.indexOf(id) >= 0; })) found = bundle.id;
    });
    return found;
  }

  function bundleMarkup() {
    var off = readOff();
    var current = activeBundleId(off);
    return (MODULES.bundles || []).map(function (bundle) {
      return '<button class="module-bundle' + (bundle.id === current ? ' is-active' : '') + '" type="button" data-bundle="' + text(bundle.id) + '">' +
        '<b>' + text(bundle.label) + '</b><span>' + text(bundle.note) + '</span></button>';
    }).join('');
  }

  function moduleSummary(mod) {
    var summary = text(mod.summary);
    if (mod.id === 'formula' && global.MOJ_APP && typeof global.MOJ_APP.formulas === 'function') {
      var formulas = global.MOJ_APP.formulas();
      if (Array.isArray(formulas)) summary = summary.replace(/\d+\s*条/, formulas.length + ' 条');
    }
    if (mod.id === 'unit' && global.MOJU_UNITS_FULL) {
      var cats = Object.keys(global.MOJU_UNITS_FULL);
      var units = 0;
      cats.forEach(function (key) {
        var cat = global.MOJU_UNITS_FULL[key];
        if (cat && Array.isArray(cat.units)) units += cat.units.length;
      });
      summary = summary.replace(/\d+\s*类\s*·\s*\d+\s*个单位/, cats.length + ' 类 · ' + units + ' 个单位');
    }
    return summary;
  }

  function gridMarkup() {
    var off = readOff();
    return MODULES.list().map(function (mod) {
      var on = mod.core || off.indexOf(mod.id) < 0;
      return '<button class="module-toggle' + (on ? ' is-on' : '') + (mod.core ? ' is-core' : '') + '" type="button" role="switch" data-module="' + text(mod.id) + '" aria-checked="' + (on ? 'true' : 'false') + '"' + (mod.core ? ' disabled' : '') + '>' +
        '<span class="module-copy"><b>' + text(mod.label) + '</b><small>' + text(mod.group) + ' · ' + text(moduleSummary(mod)) + '</small></span>' +
        '<span class="module-switch" aria-hidden="true"><i></i></span></button>';
    }).join('');
  }

  function syncCount() {
    var count = document.getElementById('moduleCount');
    if (!count) return;
    var off = readOff();
    var total = MODULES.list().length;
    count.textContent = (total - off.length) + ' / ' + total + ' 启用';
  }

  function syncControls() {
    var off = readOff();
    var bundles = document.getElementById('moduleBundles');
    var grid = document.getElementById('moduleGrid');
    if (bundles) {
      var current = activeBundleId(off);
      Array.prototype.slice.call(bundles.querySelectorAll('[data-bundle]')).forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-bundle') === current);
      });
    }
    if (grid) {
      Array.prototype.slice.call(grid.querySelectorAll('[data-module]')).forEach(function (btn) {
        var id = btn.getAttribute('data-module');
        var on = !isOff(id, off);
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
    syncCount();
  }

  function render() {
    var bundles = document.getElementById('moduleBundles');
    var grid = document.getElementById('moduleGrid');
    if (bundles) bundles.innerHTML = bundleMarkup();
    if (grid) grid.innerHTML = gridMarkup();
    syncControls();
  }

  function applyBundle(bundleId) {
    var bundle = null;
    (MODULES.bundles || []).some(function (item) {
      if (item.id === bundleId) { bundle = item; return true; }
      return false;
    });
    if (!bundle) return;

    var coreIds = MODULES.list().filter(function (item) { return item.core; }).map(function (item) { return item.id; });
    var enabled = bundle.ids ? bundle.ids.slice() : moduleIds();
    coreIds.forEach(function (id) { if (enabled.indexOf(id) < 0) enabled.push(id); });
    var off = moduleIds().filter(function (id) { return enabled.indexOf(id) < 0; });

    writeOff(off);
    applyVisibility(off);
    syncControls();
    if (toast) toast('已切换为「' + text(bundle.label) + '」');
  }

  function toggleModule(id) {
    var mod = MODULES.get(id);
    if (!mod || mod.core) return;
    var off = readOff();
    var index = off.indexOf(id);
    if (index >= 0) off.splice(index, 1);
    else off.push(id);
    writeOff(off);
    applyVisibility(off);
    syncControls();
    if (toast) toast(mod.label + (index >= 0 ? ' 已启用' : ' 已停用'));
  }

  function bindEvents() {
    var bundles = document.getElementById('moduleBundles');
    var grid = document.getElementById('moduleGrid');
    if (bundles && !bundles.getAttribute('data-bound')) {
      bundles.setAttribute('data-bound', '1');
      bundles.addEventListener('click', function (event) {
        var btn = event.target.closest ? event.target.closest('[data-bundle]') : null;
        if (btn) applyBundle(btn.getAttribute('data-bundle'));
      });
    }
    if (grid && !grid.getAttribute('data-bound')) {
      grid.setAttribute('data-bound', '1');
      grid.addEventListener('click', function (event) {
        var btn = event.target.closest ? event.target.closest('[data-module]') : null;
        if (btn) toggleModule(btn.getAttribute('data-module'));
      });
    }
  }

  function mount(options) {
    if (mounted) return;
    options = options || {};
    root = options.root || document;
    store = options.store || null;
    toast = options.toast || null;
    if (!store) return;

    mounted = true;
    render();
    bindEvents();
    applyVisibility();
  }

  global.MOJ_CONSOLE_MODULE = {
    mount: mount,
    refresh: function () {
      if (!mounted) return;
      render();
      applyVisibility();
    },
    getOff: readOff,
    applyVisibility: applyVisibility
  };
}(window));
