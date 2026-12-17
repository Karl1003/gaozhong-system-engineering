/* module: router | M1 hash ↔ 视图（唯一路由表；经典脚本，file:// 可用）
   一张表覆盖全部视图：静态页 + card/board/lab/subject/subview。
   认不出的 hash 返回 missing，由 app.js 渲染「找不到」页，不静默跳总览。 */
(function (WB) {
  'use strict';
  var VIEWS = ['today', 'progress', 'methods', 'practice', 'periodic', 'knowledge', 'figures', 'topic', 'board', 'toolbox', 'build', 'status', 'map'];
  var SECTIONS = ['logic', 'methods', 'views', 'labs', 'recite', 'write', 'read', 'answer', 'tax'];

  var ROUTES = VIEWS.map(function (id) {
    return { kind: 'static', view: id, re: new RegExp('^' + id + '$'), args: [] };
  }).concat([
    { kind: 'card', view: 'card', re: /^card\/([A-Z0-9][A-Z0-9-]*)$/, args: ['card'] },
    { kind: 'board', view: 'board', re: /^board\/([A-Z]{2}-B\d{2})$/, args: ['board'] },
    { kind: 'lab', view: 'lab', re: /^lab\/([A-Z]{2}-[A-Za-z0-9.-]+)$/, args: ['lab'] },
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
    if (view === 'board' && p.board) return '#board/' + p.board;
    if (view === 'lab' && p.lab) return '#lab/' + p.lab;
    if (view === 'subview' && p.subject && p.subview) return '#subject/' + p.subject + '/' + p.subview;
    if (view === 'subject' && p.subject) return '#subject/' + p.subject + (p.sec ? '/' + p.sec : '');
    if (view === 'figures') return '#figures' + (p.code ? '/' + p.code : '');
    if (view === 'map') return '#map' + (p.code ? '/' + p.code + (p.ci != null ? '/' + (Number(p.ci) + 1) + (p.si != null ? '/' + (Number(p.si) + 1) : '') : '') : '');
    return '#' + (view || 'today');
  }

  WB.router = {
    VIEWS: VIEWS,
    SECTIONS: SECTIONS,
    ROUTES: ROUTES,
    resolve: resolve,
    idFromHash: idFromHash,
    hashFor: hashFor
  };
})(window.WB = window.WB || {});
