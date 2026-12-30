(function () {
  'use strict';
  var stamp = '?v=1.9.2';
  var groups = {
    words: {
      scripts: ['moju-english-data.js', 'moju-vocab-cards.js', 'modules/words.js'],
      badge: 'wordsDataBadge',
      loading: '词库载入中…',
      failed: '词库加载失败 · 再点重试',
      ready: function () { return !!(window.MOJ_WORDS && window.MOJU_ENGLISH_DATA); }
    },
    solve: {
      scripts: ['moju-solver-data.js', 'modules/chem.js', 'modules/solve.js'],
      badge: 'solveLocalBadge',
      loading: '本地拆解 · 载入中…',
      failed: '本地拆解 · 载入失败',
      ready: function () { return !!(window.MOJ_SOLVE && window.MOJU_SOLVER_DATA); }
    }
  };
  var states = {};
  var initialBadge = {};

  function byId(id) { return document.getElementById(id); }
  function badgeOf(name) { return byId(groups[name].badge); }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = src + stamp;
      el.async = false;
      el.onload = function () { resolve(); };
      el.onerror = function () { reject(new Error('无法加载 ' + src)); };
      document.head.appendChild(el);
    });
  }

  function setBadge(name, text) {
    var el = badgeOf(name);
    if (!el) return;
    if (!(name in initialBadge)) initialBadge[name] = el.textContent;
    el.textContent = text;
  }

  function restoreBadge(name) {
    var el = badgeOf(name);
    if (el && el.textContent === groups[name].loading) el.textContent = initialBadge[name] || '';
  }

  function ensure(name) {
    var group = groups[name];
    if (!group) return Promise.resolve();
    if (group.ready()) return Promise.resolve();
    if (states[name]) return states[name];
    setBadge(name, group.loading);
    states[name] = group.scripts.reduce(function (chain, src) {
      return chain.then(function () { return loadScript(src); });
    }, Promise.resolve()).then(function () {
      restoreBadge(name);
      return true;
    }).catch(function (err) {
      states[name] = null;
      setBadge(name, group.failed);
      throw err;
    });
    return states[name];
  }

  function toolNameOf(event) {
    var target = event && event.target;
    if (!target || !target.closest) return '';
    var el = target.closest('[data-tool]');
    var name = el && el.getAttribute('data-tool');
    return name && groups[name] ? name : '';
  }

  function onIntent(event) {
    var name = toolNameOf(event);
    if (!name) return;
    ensure(name).catch(function () {});
  }

  function wire() {
    document.addEventListener('click', onIntent, true);
    document.addEventListener('focusin', onIntent, true);
  }

  window.MOJU_LAZY = {
    ensure: ensure,
    groups: Object.keys(groups),
    version: '1.9.2'
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
}());