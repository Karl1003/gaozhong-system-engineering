(function (WB) {
  'use strict';
  var VIEWS = (WB.ARCH && Array.isArray(WB.ARCH.staticViews)) ? WB.ARCH.staticViews.slice() : [];
  var SECTIONS = ['all', 'logic', 'methods', 'topics', 'views', 'labs', 'recite', 'write', 'read', 'answer', 'tax'];

  var ROUTES = VIEWS.map(function (id) {
    return { kind: 'static', view: id, re: new RegExp('^' + id + '$'), args: [] };
  }).concat([
    { kind: 'card', view: 'card', re: /^card\/([A-Z0-9][A-Z0-9-]*)$/, args: ['card'] },
    { kind: 'lesson', view: 'lesson', re: /^lesson\/([A-Z]{2}-\d+-\d+)$/, args: ['sec'] },
    { kind: 'board', view: 'board', re: /^board\/([A-Z]{2}-B\d{2})$/, args: ['board'] },
    { kind: 'lab', view: 'lab', re: /^lab\/([A-Z]{2}-[A-Za-z0-9.-]+)$/, args: ['lab'] },
    { kind: 'labkit', view: 'labkit', re: /^labkit\/(full-lab|[A-Z]{2}-[A-Za-z0-9.-]+)$/, args: ['lab'] },
    { kind: 'subject', view: 'subject', re: /^subject\/([A-Z]{2})$/, args: ['subject'] },
    { kind: 'topic', view: 'topic', re: /^subject\/([A-Z]{2})\/topic$/, args: ['subject'] },
    { kind: 'topic', view: 'topic', re: /^topic\/([A-Z0-9][A-Z0-9-]*)$/, args: ['topic'] },
    { kind: 'subject-section', view: 'subject', re: /^subject\/([A-Z]{2})\/([a-z]+)$/, args: ['subject', 'sec'] },
    { kind: 'subview', view: 'subview', re: /^subview\/([a-z]+)$/, args: ['subview'] },
    { kind: 'figures', view: 'figures', re: /^figures(?:\/([A-Z]{2}))?$/, args: ['code'] },
    { kind: 'map', view: 'map', re: /^map$/, args: [] },
    { kind: 'map', view: 'map', re: /^map\/([A-Z]{2})$/, args: ['code'] },
    { kind: 'map', view: 'map', re: /^map\/([A-Z]{2})\/(\d+)$/, args: ['code', 'ci'] },
    { kind: 'map', view: 'map', re: /^map\/([A-Z]{2})\/(\d+)\/(\d+)$/, args: ['code', 'ci', 'si'] }
  ]);

  /* 注意：不要再把 progress 别名为 today。学情·周报是独立视图（view-registry 有 progress，若干入口用 #/progress / data-nav=progress）；误并会让所有学情入口与学习闭环回退到今日页。 */

  function norm(hash) {
    return String(hash || '').replace(/^#\/?/, '').split('?')[0];
  }

  function resolve(hash) {
    var path = norm(hash);
    if (!path) return { view: 'today', kind: 'static' };
    if (path === 'recite') return { view: 'subject', kind: 'subject-section', subject: 'YW', sec: 'recite' };
    for (var i = 0; i < ROUTES.length; i++) {
      var r = ROUTES[i];
      var m = path.match(r.re);
      if (!m) continue;
      var out = { view: r.view, kind: r.kind };
      for (var j = 0; j < r.args.length; j++) out[r.args[j]] = m[j + 1];
      if (r.view === 'map') {
        if (out.ci != null) out.ci = String(Math.max(0, Number(out.ci) - 1));
        if (out.si != null) out.si = String(Math.max(0, Number(out.si) - 1));
      }
      return out;
    }
    return { view: 'missing', kind: 'unknown', hash: '#' + path };
  }

  function idFromHash(hash) { return resolve(hash).view; }

  function hashFor(view, params) {
    var p = params || {};
    if (view === 'card' && p.card) return '#card/' + p.card;
    if (view === 'lesson') return '#lesson' + (p.sec ? '/' + p.sec : '');
    if (view === 'board' && p.board) return '#board/' + p.board;
    if (view === 'lab' && p.lab) return '#lab/' + p.lab;
    if (view === 'labkit' && p.lab) return '#labkit/' + p.lab;
    if (view === 'subview' && p.subject && p.subview) return '#subject/' + p.subject + '/' + p.subview;
    if (view === 'subject' && p.subject) return '#subject/' + p.subject + (p.sec ? '/' + p.sec : '');
    if (view === 'figures') return '#figures' + (p.code ? '/' + p.code : '');
    if (view === 'map') return '#map' + (p.code ? '/' + p.code + (p.ci != null ? '/' + (Number(p.ci) + 1) + (p.si != null ? '/' + (Number(p.si) + 1) : '') : '') : '');
    return '#' + (view || 'today');
  }

  var MEM_KEY = 'sz-session-last-route-v1';
  var memCache = null;
  function mem() {
    if (memCache) return memCache;
    try { memCache = JSON.parse(localStorage.getItem(MEM_KEY) || '{}') || {}; } catch (e) { memCache = {}; }
    return memCache;
  }
  function saveMem() { try { localStorage.setItem(MEM_KEY, JSON.stringify(memCache || {})); } catch (e) {} }
  function routeKey(hash) { return norm(hash) || 'today'; }
  function saveScroll(hash) {
    var k = routeKey(hash), m = mem(), pos = m.pos || (m.pos = {});
    var y = Math.round(window.scrollY || window.pageYOffset || 0);
    if (y > 0) pos[k] = y; else delete pos[k];
    saveMem();
  }
  function restoreScroll(hash) {
    var k = routeKey(hash), m = mem(), target = resolve(hash);
    if (!target || VIEWS.indexOf(target.view) < 0) {
      if (m.pos) delete m.pos[k];
      saveMem();
      requestAnimationFrame(function () { window.scrollTo(0, 0); });
      return;
    }
    var y = (m.pos || {})[k] || 0;
    var apply = function () {
      var max = Math.max(0, (document.documentElement.scrollHeight || 0) - (window.innerHeight || 0));
      var safe = Math.max(0, Math.min(y, max));
      window.scrollTo(0, safe);
    };
    requestAnimationFrame(function () { requestAnimationFrame(apply); });
    if (y > 0) setTimeout(apply, 150);
  }
  function markLast(hash, view, title) {
    var h = hash || '#today', k = routeKey(h), m = mem();
    if (k !== 'today') m.last = { hash: h, key: k, view: view || idFromHash(h), title: title || '', at: Date.now() };
    saveMem();
    return m.last || null;
  }
  function last() { return mem().last || null; }
  function clearLast() { var m = mem(); delete m.last; saveMem(); }
  function resetMemory() { memCache = {}; saveMem(); }

  WB.router = {
    VIEWS: VIEWS,
    SECTIONS: SECTIONS,
    ROUTES: ROUTES,
    resolve: resolve,
    idFromHash: idFromHash,
    hashFor: hashFor,
    key: routeKey,
    saveScroll: saveScroll,
    restoreScroll: restoreScroll,
    markLast: markLast,
    last: last,
    clearLast: clearLast,
    resetMemory: resetMemory
  };
})(window.WB = window.WB || {});
