/* module: router | M1 hash ↔ 模块 id（经典脚本，file:// 可用） */
(function (WB) {
  'use strict';
  var ROUTES = {
    today: 'today',
    methods: 'methods',
    practice: 'practice',
    periodic: 'periodic',
    knowledge: 'knowledge',
    board: 'board',
    toolbox: 'toolbox',
    build: 'build',
    status: 'status'
  };

  function normalize(hash) {
    return String(hash || '#today').replace(/^#\/?/, '').split('?')[0].split('/')[0];
  }
  function idFromHash(hash) {
    var key = normalize(hash);
    return ROUTES[key] || 'today';
  }
  function hashFor(id) { return '#' + id; }

  WB.router = { idFromHash: idFromHash, hashFor: hashFor };
})(window.WB = window.WB || {});
