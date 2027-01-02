(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.ModelKitLatticeOverlay = factory();
    if (root.ModelKitLatticeOverlay && root.ModelKitLatticeOverlay.init) root.ModelKitLatticeOverlay.init(root);
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.0.0';
  var LATTICE = {
    'nacl-cell': {
      label: 'NaCl 晶胞', formula: 'NaCl', structure: '面心立方（NaCl 型）',
      coordination: '6 : 6', cnText: 'Na⁺ 周围有 6 个 Cl⁻；Cl⁻ 周围有 6 个 Na⁺，配位数 6 : 6',
      units: '每个晶胞均摊 4 个 NaCl',
      unitsShort: '4 个 NaCl', half: 1.32,
      ions: [
        { el: 'Na', name: 'Na⁺', color: '#a78bfa', modelRadius: 1.15, refRadius: '1.02', refCN: 6 },
        { el: 'Cl', name: 'Cl⁻', color: '#34b37a', modelRadius: 0.80, refRadius: '1.81', refCN: 6 }
      ],
      supercellText: '2×2×2 超胞：5×5×5 格点 · 125 离子（Na⁺ 62 / Cl⁻ 63）· 300 根最近邻球棍 · 均摊 8 个 NaCl'
    },
    'cscl-cell': {
      label: 'CsCl 晶胞', formula: 'CsCl', structure: '体心立方（CsCl 型）',
      coordination: '8 : 8', cnText: '体心 Cl⁻ 周围有 8 个 Cs⁺；每个 Cs⁺ 周围有 8 个 Cl⁻，配位数 8 : 8',
      units: '每个晶胞均摊 1 个 CsCl',
      unitsShort: '1 个 CsCl', half: 1.12,
      ions: [
        { el: 'Cs', name: 'Cs⁺', color: '#9f7aea', modelRadius: 1.45, refRadius: '1.67', refCN: 8 },
        { el: 'Cl', name: 'Cl⁻', color: '#34b37a', modelRadius: 0.80, refRadius: '1.81', refCN: 8 }
      ],
      supercellText: '2×2×2 超胞：3×3×3 Cs⁺ 顶点 + 8 个体心 Cl⁻ · 35 离子（Cs⁺ 27 / Cl⁻ 8）· 64 根球棍 · 均摊 8 个 CsCl'
    }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function info(key) { return LATTICE[key] || null; }
  function cellHalf(key) { var x = LATTICE[key]; return x ? x.half : 0; }
  function list() { return Object.keys(LATTICE).map(function (k) { return { key: k, label: LATTICE[k].label, formula: LATTICE[k].formula, coordination: LATTICE[k].coordination, unitsShort: LATTICE[k].unitsShort, half: LATTICE[k].half }; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }

  function cubeEdges() {
    var edges = [];
    for (var i = 0; i < 8; i++) {
      [1, 2, 4].forEach(function (bit) { if (!(i & bit)) edges.push([i, i | bit]); });
    }
    return edges;
  }
  function cubeCorners(half) {
    var pts = [];
    for (var k = 0; k < 8; k++) pts.push({ x: (k & 1 ? 1 : -1) * half, y: (k & 2 ? 1 : -1) * half, z: (k & 4 ? 1 : -1) * half });
    return pts;
  }
  function viewMetrics(w, h) {
    var ui = Math.min(w / 660, h / 420);
    ui = Math.max(0.58, Math.min(1.45, ui));
    return { w: w, h: h, cx: w / 2, cy: h / 2 + 8, ui: ui };
  }
  function modelCenter(model) {
    var atoms = (model && model.atoms) || [];
    if (!atoms.length) return { x: 0, y: 0, z: 0 };
    var cx = 0, cy = 0, cz = 0;
    atoms.forEach(function (a) { cx += a.x; cy += a.y; cz += (a.z || 0); });
    return { x: cx / atoms.length, y: cy / atoms.length, z: cz / atoms.length };
  }
  function projectCubeCorners(key, state, size, mk) {
    var a = LATTICE[key];
    if (!a) return [];
    var lib = mk || (typeof window !== 'undefined' && window.ModelKit);
    if (!lib || !lib.project) return [];
    var vm = viewMetrics(size.w, size.h);
    var k = vm.ui * (state.zoom || 1);
    var center = state.model ? modelCenter(state.model) : { x: 0, y: 0, z: 0 };
    return cubeCorners(a.half).map(function (p) {
      var rel = { x: p.x - center.x, y: p.y - center.y, z: p.z - center.z };
      var q = lib.project(rel, state.yaw || 0, state.pitch || 0);
      var r = lib.rotatePoint ? lib.rotatePoint(rel, state.yaw || 0, state.pitch || 0) : { z: q.z };
      return { x: vm.cx + q.x * 0.95 * k, y: vm.cy + q.y * 0.95 * k, z: r.z, depth: r.z };
    });
  }
  function legendHtml(key, supercell, showBox) {
    var a = LATTICE[key];
    if (!a) return '';
    var ions = a.ions.map(function (ion) {
      return '<span class="mkl-ion"><i class="mkl-swatch" style="background:' + esc(ion.color) + '"></i><b>' + esc(ion.name) + '</b><small>球半径 ' + esc(ion.modelRadius) + '（示意）</small><small>离子半径参考 ' + esc(ion.refRadius) + ' Å（CN ' + esc(ion.refCN) + '）</small></span>';
    }).join('');
    var modeNote = supercell
      ? '<b>超胞：</b>' + esc(a.supercellText) + '。青色框只标出中央 1 个晶胞，其余为三维重复。'
      : '<b>单胞：</b>点「超胞 2×2×2」观察晶胞如何在三维重复；青色虚线框为单胞边界。';
    return '<div class="mkl-head"><b>' + esc(a.label) + ' · 图例</b><span>' + esc(a.structure) + ' · 配位数 ' + esc(a.coordination) + ' · ' + esc(a.units) + '</span>'
      + '<button type="button" class="mkl-btn" id="mkLatticeBoxBtn" aria-pressed="' + (showBox ? 'true' : 'false') + '">' + (showBox ? '隐藏单胞框' : '显示单胞框') + '</button></div>'
      + '<div class="mkl-ions">' + ions + '</div>'
      + '<div class="mkl-notes"><p><b>配位数：</b>' + esc(a.cnText) + '。</p>'
      + '<p><b>均摊：</b>' + esc(a.units) + '。</p>'
      + '<p class="mkl-super">' + modeNote + '</p>'
      + '<p class="mkl-fine">注：球半径取模型元素库相对半径，仅作大小示意；离子半径参考值（Å）用于理解真实离子大小关系，二者口径不同。</p></div>';
  }

  function init(root) {
    if (typeof document === 'undefined') return;
    var doc = document;
    var panel = doc.getElementById('modelKit');
    var cv = doc.getElementById('mkCanvas');
    if (!panel || !cv) return;
    var mk = root.ModelKit;
    if (!mk || !mk.view) return;
    var wrap = cv.parentNode;
    if (!wrap) return;
    var overlay = doc.getElementById('mkLatticeOverlay');
    if (!overlay) {
      overlay = doc.createElement('canvas');
      overlay.id = 'mkLatticeOverlay';
      overlay.className = 'mk-lattice-overlay';
      overlay.setAttribute('aria-label', '晶格叠加示意层：晶胞连线与晶轴标注');
      wrap.appendChild(overlay);
    }
    var legend = doc.getElementById('mkLatticeLegend');
    if (!legend) {
      legend = doc.createElement('div');
      legend.id = 'mkLatticeLegend';
      legend.className = 'mk-lattice-legend';
      legend.hidden = true;
      wrap.insertAdjacentElement('afterend', legend);
    }
    var octx = overlay.getContext('2d');
    var showBox = true;
    var sig = '';
    var lastKey = null;
    var raf = 0;

    function syncLegend(key, supercell) {
      var nextSign = key + '|' + (supercell ? '1' : '0') + '|' + (showBox ? '1' : '0');
      if (nextSign === sig) return;
      sig = nextSign;
      legend.innerHTML = legendHtml(key, supercell, showBox);
      legend.hidden = false;
    }
    function clearOverlay() {
      var rect = cv.getBoundingClientRect();
      var dpr = Math.min(2, root.devicePixelRatio || 1);
      if (overlay.width !== Math.round(rect.width * dpr) || overlay.height !== Math.round(rect.height * dpr)) {
        overlay.width = Math.round(rect.width * dpr);
        overlay.height = Math.round(rect.height * dpr);
      }
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, rect.width, rect.height);
    }
    function drawCube(state, key) {
      var rect = cv.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var dpr = Math.min(2, root.devicePixelRatio || 1);
      var pw = Math.round(rect.width * dpr), ph = Math.round(rect.height * dpr);
      if (overlay.width !== pw || overlay.height !== ph) { overlay.width = pw; overlay.height = ph; }
      octx.setTransform(dpr, 0, 0, dpr, 0, 0);
      octx.clearRect(0, 0, rect.width, rect.height);
      if (!showBox) return;
      var pts = projectCubeCorners(key, state, { w: rect.width, h: rect.height }, mk);
      if (pts.length !== 8) return;
      var edges = cubeEdges().map(function (e) {
        var p = pts[e[0]], q = pts[e[1]];
        return { p: p, q: q, z: (p.z + q.z) / 2 };
      }).sort(function (a, b) { return a.z - b.z; });
      var supercell = !!(state.model && state.model.supercell);
      edges.forEach(function (e) {
        var near = e.z >= 0;
        octx.save();
        octx.strokeStyle = near ? 'rgba(95,224,255,.92)' : 'rgba(95,224,255,.42)';
        octx.lineWidth = supercell ? (near ? 2 : 1.2) : (near ? 1.5 : 1);
        if (!near || !supercell) octx.setLineDash(supercell ? [5, 5] : [4, 4]);
        octx.beginPath(); octx.moveTo(e.p.x, e.p.y); octx.lineTo(e.q.x, e.q.y); octx.stroke();
        octx.setLineDash([]);
        octx.restore();
      });
      if (supercell) {
        pts.forEach(function (p) {
          if (p.z >= 0) { octx.save(); octx.fillStyle = 'rgba(95,224,255,.9)'; octx.beginPath(); octx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); octx.fill(); octx.restore(); }
        });
      }
    }
    var reduceMq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var timer = 0;
    function isReduced() { return !!(reduceMq && reduceMq.matches); }
    function panelVisible() {
      if (panel.hidden || panel.style.display === 'none') return false;
      if (panel.getClientRects && !panel.getClientRects().length) return false;
      return true;
    }
    function drawOnce() {
      var state = mk.view && mk.view.state;
      if (!state || !state.model) return;
      var key = state.model.key;
      var a = LATTICE[key];
      if (!a || !state.model.lattice) {
        if (!legend.hidden) { legend.hidden = true; sig = ''; }
        if (lastKey !== null) { clearOverlay(); lastKey = null; }
        return;
      }
      lastKey = key;
      syncLegend(key, !!state.model.supercell);
      drawCube(state, key);
    }
    function stop() {
      if (raf) { root.cancelAnimationFrame(raf); raf = 0; }
    }
    function tick() {
      raf = 0;
      if (!panelVisible()) return;
      drawOnce();
      if (!isReduced()) raf = root.requestAnimationFrame(tick);
    }
    function wake() {
      if (!panelVisible()) { stop(); return; }
      if (isReduced()) {
        if (!timer) timer = root.setTimeout(function () { timer = 0; if (panelVisible()) drawOnce(); }, 0);
        return;
      }
      if (!raf) raf = root.requestAnimationFrame(tick);
    }
    legend.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('#mkLatticeBoxBtn') : null;
      if (!btn) return;
      showBox = !showBox;
      sig = '';
      var state = mk.view && mk.view.state;
      if (state && state.model) { syncLegend(state.model.key, !!state.model.supercell); drawCube(state, state.model.key); }
    });
    if (root.MutationObserver) {
      var mo = new root.MutationObserver(function () { wake(); });
      mo.observe(panel, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
      var view = doc.getElementById('view-model');
      if (view && view !== panel) mo.observe(view, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
    }
    doc.addEventListener('click', function () { if (panelVisible()) wake(); }, true);
    doc.addEventListener('keydown', function () { if (panelVisible()) wake(); }, true);
    root.addEventListener('resize', function () { wake(); });
    root.addEventListener('hashchange', function () { wake(); });
    wake();
  }

  return {
    version: VERSION,
    LATTICE: LATTICE,
    list: list,
    info: function (key) { var x = LATTICE[key]; return x ? clone(x) : null; },
    cellHalf: cellHalf,
    cubeCorners: cubeCorners,
    cubeEdges: cubeEdges,
    viewMetrics: viewMetrics,
    modelCenter: modelCenter,
    projectCubeCorners: projectCubeCorners,
    legendHtml: legendHtml,
    init: init
  };
});
