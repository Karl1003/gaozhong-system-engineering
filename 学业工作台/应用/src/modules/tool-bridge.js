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
  var TOPIC_BOARD = {
    '方程与不等式': 'SX-B02', '函数': 'SX-B02', '三角': 'SX-B04', '数列': 'SX-B03',
    '排列组合': 'SX-B09', '集合': 'SX-B01', '平面几何': 'SX-B05', '立体几何': 'SX-B05',
    '解析几何': 'SX-B06', '向量': 'SX-B04', '概率统计': 'SX-B07', '导数与积分': 'SX-B02',
    '不等式': 'SX-B08',
    '运动学': 'WL-B01', '力与运动': 'WL-B01', '万有引力': 'WL-B01', '功与能': 'WL-B01',
    '动量': 'WL-B01', '圆周运动': 'WL-B01', '振动与波': 'WL-B02', '光学': 'WL-B05',
    '热学': 'WL-B03', '电学': 'WL-B04', '磁场与电磁感应': 'WL-B04', '交流电': 'WL-B04',
    '近代物理': 'WL-B06',
    '化学计量': 'HX-B01', '溶液': 'HX-B03', '反应速率': 'HX-B03', '反应原理': 'HX-B03',
    '电化学': 'HX-B04', '物质结构': 'HX-B02', '有机化学': 'HX-B05', '流体与压强': 'WL-B01'
  };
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
    var direct = TOPIC_BOARD[query];
    if (direct) {
      var exact = boards.filter(function (b) { return b.id === direct; })[0];
      if (exact && typeof window.openBoardPage === 'function') {
        window.openBoardPage(exact.id);
        return;
      }
    }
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