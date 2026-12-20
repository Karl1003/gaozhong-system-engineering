/* 工作台 → 巧传成范 外观桥：同源时直写变量，跨源时 postMessage。
   8090 与 8772/file 不同源，contentDocument 拿不到，必须两条路都留着。 */
(function () {
  'use strict';
  function payload() {
    var app = document.querySelector('.app');
    var cs = getComputedStyle(app || document.body);
    var base = (app && app.dataset.base) || document.documentElement.dataset.base || 'coldlight';
    var rawTheme = (document.body.dataset.theme || document.documentElement.dataset.theme || '').toLowerCase();
    var dark = rawTheme === 'night' || rawTheme === 'dark';
    function pick(name, fb) {
      var v = cs.getPropertyValue(name);
      v = v ? v.trim() : '';
      return v || fb || '';
    }
    var bg = pick('--bg', dark ? '#0d1117' : '#eff3f7');
    var bg2 = pick('--bg2', 'color-mix(in srgb, ' + bg + ' 82%, ' + pick('--panel', bg) + ')');
    var panel = pick('--panel', dark ? '#151a22' : '#ffffff');
    var tx = pick('--tx', dark ? '#f0f3f7' : '#1c2026');
    var tx2 = pick('--tx2', tx);
    var tx3 = pick('--tx3', tx2);
    var line = pick('--line', dark ? '#2a323d' : '#c9d2dc');
    var line2 = pick('--line2', line);
    var acc = pick('--acc', base === 'soviet' ? '#c92b1f' : '#48d6b0');
    var acc2 = pick('--acc2', base === 'soviet' ? '#f4c84a' : '#7fb8ff');
    var on = pick('--on', base === 'soviet' ? '#f7f0dd' : (dark ? '#06110f' : '#ffffff'));
    var gold = base === 'soviet' ? pick('--sv-gold', '#c9952c') : acc2;
    var goldHi = base === 'soviet' ? pick('--sv-gold-hi', '#f9dd86') : acc2;
    var radius = base === 'soviet' ? '0px' : (base === 'paper' ? '2px' : pick('--radius', pick('--r', '4px')));
    var vars = {
      '--bg': bg,
      '--bg-soft': bg2,
      '--panel': panel,
      '--card': panel,
      '--tx': tx,
      '--text': tx,
      '--tx2': tx2,
      '--text-soft': tx2,
      '--tx3': tx3,
      '--text-soft2': tx3,
      '--line': line,
      '--border': line,
      '--line2': line2,
      '--border-strong': line2,
      '--acc': acc,
      '--acc2': acc2,
      '--on': on,
      '--primary': acc,
      '--primary-deep': acc,
      '--primary-fill': acc,
      '--primary-fill-deep': acc,
      '--primary-fill-end': acc2,
      '--primary-soft': 'color-mix(in srgb, ' + acc + ' 14%, transparent)',
      '--primary-ink': on,
      '--badge-text': on,
      '--secondary': acc2,
      '--secondary-deep': acc2,
      '--secondary-fill': acc2,
      '--secondary-fill-deep': acc2,
      '--secondary-fill-end': acc2,
      '--secondary-soft': 'color-mix(in srgb, ' + acc2 + ' 14%, transparent)',
      '--gold': gold,
      '--gold-hi': goldHi,
      '--sv-gold': gold,
      '--sv-gold-hi': goldHi,
      '--clay': acc,
      '--clay-strong': acc,
      '--amber': acc2,
      '--duo': 'linear-gradient(135deg, ' + acc + ', ' + acc2 + ')',
      '--duo-deep': 'linear-gradient(135deg, ' + acc + ', ' + acc2 + ')',
      '--duo-soft': 'color-mix(in srgb, ' + acc + ' 12%, transparent)',
      '--danger': acc,
      '--success': acc,
      '--bw': base === 'soviet' ? '2px' : '1px',
      '--radius': radius,
      '--radius-card': 'calc(' + radius + ' * 1.1)',
      '--radius-panel': 'calc(' + radius + ' * 1.35)',
      '--radius-control': 'calc(' + radius + ' * .8)',
      '--radius-chip': 'calc(' + radius + ' * .65)',
      '--radius-pill': base === 'soviet' ? '0px' : '999px',
      '--r': radius,
      '--r-card': 'calc(' + radius + ' * 1.1)',
      '--r-panel': 'calc(' + radius + ' * 1.35)',
      '--r-control': 'calc(' + radius + ' * .8)',
      '--r-chip': 'calc(' + radius + ' * .65)',
      '--r-pill': base === 'soviet' ? '0px' : '999px',
      '--card-2': 'color-mix(in srgb, ' + panel + ' 78%, ' + bg + ')',
      '--card-soft': 'color-mix(in srgb, ' + panel + ' 85%, ' + bg + ')',
      '--card-pure': panel,
      '--shadow': base === 'soviet' ? 'none' : pick('--shadow', '0 8px 24px rgba(0,0,0,.25)'),
      '--shadow-soft': '0 2px 10px rgba(0,0,0,.14)',
      '--ring-track': 'color-mix(in srgb, ' + line + ' 60%, transparent)',
      '--font-ui': pick('--body', pick('--font-body', cs.fontFamily || 'system-ui, sans-serif')),
      '--font-display': pick('--display', pick('--fd', pick('--body', cs.fontFamily || 'system-ui, sans-serif'))),
      '--font-mono': pick('--mono', pick('--f-mono', 'ui-monospace, monospace')),
      '--f-sans': pick('--body', cs.fontFamily || 'system-ui, sans-serif'),
      '--f-serif': pick('--display', pick('--fd', cs.fontFamily || 'serif')),
      '--f-mono': pick('--mono', pick('--f-mono', 'ui-monospace, monospace')),
      '--type-base': '14px',
      '--type-leading': '1.65'
    };
    return { type: 'wb-theme', theme: dark ? 'dark' : 'light', base: base, vars: vars };
  }
  function syncToolFrame(frame) {
    if (!frame) return;
    var data = payload();
    try {
      var doc = frame.contentDocument;
      if (doc && doc.documentElement) {
        var root = doc.documentElement;
        root.setAttribute('data-theme', data.theme);
        root.setAttribute('data-base', data.base);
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
    new MutationObserver(syncToolFrames).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-base'] });
    new MutationObserver(syncToolFrames).observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'style'] });
  }
  document.addEventListener('wb-theme', syncToolFrames);
  window.addEventListener('wb:apply', function () { setTimeout(syncToolFrames, 60); });

  var SUBJ = { math: 'SX', physics: 'WL', chemistry: 'HX', biology: 'SW', chinese: 'YW', english: 'YY' };
  var SUBJ_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };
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
    if (data.type === 'wb-ready') {
      var frames = document.querySelectorAll('#toolEmbed iframe, #floatBound iframe');
      for (var i = 0; i < frames.length; i++) {
        if (frames[i].contentWindow === event.source) { syncToolFrame(frames[i]); break; }
      }
      return;
    }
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