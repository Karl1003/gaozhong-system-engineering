/* 工作台 → 巧传成范 外观桥：同源时直写变量，跨源时 postMessage。
   8090 与 8772/file 不同源，contentDocument 拿不到，必须两条路都留着。 */
(function () {
  'use strict';
  var MAP = {
    '--bg': '--bg', '--bg2': '--bg-soft', '--panel': '--card',
    '--tx': '--text', '--tx2': '--text-soft', '--tx3': '--text-soft',
    '--line': '--border', '--line2': '--border',
    '--clay': '--primary', '--clay-strong': '--primary-deep',
    '--amber': '--secondary', '--body': '--font-ui',
    '--radius': '--radius', '--duo': '--duo'
  };
  function payload() {
    var cs = getComputedStyle(document.body);
    var vars = {};
    Object.keys(MAP).forEach(function (src) {
      var v = cs.getPropertyValue(src);
      if (v) vars[MAP[src]] = v;
    });
    return { type: 'wb-theme', theme: document.body.dataset.theme === 'dark' ? 'dark' : 'light', vars: vars };
  }
  function syncToolFrame(frame) {
    if (!frame) return;
    var data = payload();
    try {
      var doc = frame.contentDocument;
      if (doc && doc.documentElement) {
        var root = doc.documentElement;
        root.setAttribute('data-theme', data.theme);
        Object.keys(data.vars).forEach(function (k) { root.style.setProperty(k, data.vars[k]); });
      }
    } catch (e) {}
    try { frame.contentWindow.postMessage(data, '*'); } catch (e2) {}
  }
  function syncToolFrames() {
    document.querySelectorAll('#toolEmbed iframe, #floatBound iframe').forEach(function (f) {
      if (!f.__wbBridge) {
        f.__wbBridge = 1;
        f.addEventListener('load', function () { syncToolFrame(f); });
      }
      syncToolFrame(f);
    });
  }
  window.syncToolFrame = syncToolFrame;
  window.syncToolFrames = syncToolFrames;
  if (window.MutationObserver) {
    new MutationObserver(syncToolFrames).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] });
    new MutationObserver(syncToolFrames).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  }
  document.addEventListener('wb-theme', syncToolFrames);

  var SUBJ = { math: 'SX', physics: 'WL', chemistry: 'HX', biology: 'SW', chinese: 'YY', english: 'YY' };
  var SUBJ_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YY: '语文' };
  function fromToolFrame(source) {
    var frames = document.querySelectorAll('#toolEmbed iframe, #floatBound iframe');
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === source) return true;
    }
    return false;
  }
  window.addEventListener('message', function (event) {
    var data = event.data || {};
    if (data.type !== 'wb-open-board') return;
    if (!fromToolFrame(event.source)) return;
    var query = String(data.query || data.name || '').trim();
    var code = SUBJ[data.cat] || '';
    var subject = SUBJ_NAME[code] || '';
    var boards = (window.DATA && DATA.boards && DATA.boards.boards) || [];
    var pool = subject ? boards.filter(function (b) { return b.subject === subject; }) : boards;
    var hit = null;
    if (query) {
      hit = pool.filter(function (b) {
        return b.title && (b.title.indexOf(query) >= 0 || query.indexOf(b.title) >= 0);
      })[0] || null;
    }
    if (hit && typeof window.openBoardPage === 'function') {
      window.openBoardPage(hit.id);
      return;
    }
    if (code && typeof window.openSubject === 'function') {
      window.openSubject(code);
      if (typeof window.toast === 'function') window.toast('没有同名板块，已到「' + subject + '」本科页');
      return;
    }
    if (typeof window.toast === 'function') window.toast('没找到对应板块');
  });
})();