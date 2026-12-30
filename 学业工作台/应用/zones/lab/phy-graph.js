/* phy-graph.js — P-02 阶段 B 物理层自绘小画布与交互（选 B：不碰 math-lab.js、不复制 math 内核）
 * 只画物理四图需要的：轴/网格/刻度步长、分段曲线、正负面积双色阴影、切线与斜率标注、交点与物理含义标签。
 * 读数复用 window.WBExact（存在时给有理数精确值，缺则优雅回退为有效数字小数）。
 */
(function (root) {
  'use strict';
  var M = root.PhyGraphModel, CFG = root.PhyGraphPresets;
  var MINUS = '−';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function cleanNum(v) { return String(Number(v.toFixed(4))); }
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }

  function mountCard(container, presetKey, opts) {
    opts = opts || {};
    var p = CFG.PRESETS[presetKey], state = CFG.defaultState(presetKey);
    if (opts.stateOverride) Object.assign(state, opts.stateOverride);
    var rootEl = document.createElement('div');
    rootEl.className = 'phyg-card'; rootEl.setAttribute('data-phyg', presetKey);
    container.appendChild(rootEl);

    var html = '<div class="phyg-head"><div><b class="phyg-title">' + esc(p.title) + '</b>' +
      '<span class="phyg-badge phyg-b-' + p.basis + '">' + esc(p.basisText) + '</span></div>' +
      '<div class="phyg-head-btns"><button type="button" class="phyg-btn" data-act="sig" title="切换读数有效数字位数">2 位有效数字</button>' +
      '<button type="button" class="phyg-btn" data-act="csv">导出读数 CSV</button></div></div>';
    if (p.selects) {
      html += '<div class="phyg-selects">' + p.selects.map(function (s) {
        return '<label class="phyg-sel"><span>' + esc(s.label) + '</span><select data-sel="' + s.key + '">' +
          s.options.map(function (o) { return '<option value="' + o.v + '">' + esc(o.text) + '</option>'; }).join('') + '</select></label>';
      }).join('') + '</div>';
    }
    html += '<div class="phyg-ctrls"></div><div class="phyg-canvas-wrap"><canvas class="phyg-canvas" aria-label="' + esc(p.title) + '画布"></canvas></div>' +
      '<div class="phyg-legend"></div><div class="phyg-table-wrap"><table class="phyg-table"><thead><tr><th>物理量 / 读数项</th><th>读数与单位</th></tr></thead><tbody></tbody></table></div>' +
      '<ul class="phyg-notes"></ul><div class="phyg-trap"><b>防错提醒：</b>' + esc(p.trap) + '</div>';
    rootEl.innerHTML = html;

    var canvas = rootEl.querySelector('canvas'), ctx = canvas.getContext('2d');
    var lastView = null, ro = null;

    function sliderHtml(key, sp, val) {
      return '<label class="phyg-ctl" data-ctl="' + key + '"><span class="phyg-lab">' + esc(sp.label) + ' <b>' + cleanNum(val) + '</b> ' + esc(sp.unit) + '</span>' +
        '<input type="range" data-rkey="' + key + '" min="' + sp.min + '" max="' + sp.max + '" step="' + sp.step + '" value="' + val + '"></label>';
    }
    function buildCtrls() {
      var c = rootEl.querySelector('.phyg-ctrls'), h = '';
      p.params.forEach(function (sp) { h += sliderHtml('p:' + sp.key, sp, state.params[sp.key]); });
      Object.keys(p.ranges).forEach(function (k) { h += sliderHtml('r:' + k, p.ranges[k], state.ranges[k]); });
      if (p.showB) h += '<label class="phyg-chk"><input type="checkbox" data-flag="showB"' + (state.showB ? ' checked' : '') + '> 叠加对比线（乙）</label>';
      if (p.showTangent) h += '<label class="phyg-chk"><input type="checkbox" data-flag="showTangent"' + (state.showTangent ? ' checked' : '') + '> 显示切线</label>';
      c.innerHTML = h;
      Array.prototype.forEach.call(c.querySelectorAll('input[type=range]'), function (inp) {
        inp.addEventListener('input', function () {
          var rk = inp.getAttribute('data-rkey'), v = parseFloat(inp.value), lab = inp.parentNode.querySelector('b');
          if (rk.indexOf('p:') === 0) state.params[rk.slice(2)] = v; else state.ranges[rk.slice(2)] = v;
          if (lab) lab.textContent = cleanNum(v);
          update();
        });
      });
      Array.prototype.forEach.call(c.querySelectorAll('[data-flag]'), function (chk) {
        chk.addEventListener('change', function () { state[chk.getAttribute('data-flag')] = chk.checked; update(); });
      });
    }
    buildCtrls();

    Array.prototype.forEach.call(rootEl.querySelectorAll('[data-sel]'), function (sel) {
      var k = sel.getAttribute('data-sel'); sel.value = state[k];
      sel.addEventListener('change', function () {
        state[k] = sel.value;
        if (presetKey === 'ui' && k === 'axisOrder') {
          state.ranges.read = sel.value === 'IU' ? 3 : 0.3; /* 轴序切换时把读数点复位到合理工作点（3 V ↔ 0.3 A） */
        }
        if (presetKey === 'ui' && k === 'mode' && sel.value === 'diode') { state.axisOrder = 'IU'; state.ranges.read = 1; }
        var s2 = rootEl.querySelector('[data-sel="axisOrder"]'); if (s2 && state.axisOrder) s2.value = state.axisOrder;
        update();
      });
    });
    rootEl.querySelector('[data-act="sig"]').addEventListener('click', function (e) {
      state.sigDigits = state.sigDigits === 2 ? 3 : 2;
      e.target.textContent = state.sigDigits + ' 位有效数字';
      update();
    });
    rootEl.querySelector('[data-act="csv"]').addEventListener('click', function () {
      var blob = new Blob(['\ufeff' + csvText()], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'P02-物理图像读数-' + presetKey + '.csv';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    });

    function csvText() {
      var out = ['模块,量,精确值,近似值,参数,时间'], t = new Date().toLocaleString('zh-CN');
      (lastView ? lastView.rows : []).forEach(function (r) {
        out.push([p.title, r[0], r[1].indexOf('=') >= 0 ? r[1].split('=')[0].trim() : '', r[1], JSON.stringify({ params: state.params, ranges: state.ranges, axisOrder: state.axisOrder, mode: state.mode }), t].map(csvCell).join(','));
      });
      return out.join('\r\n');
    }

    function draw(view) {
      var box = canvas.getBoundingClientRect(), wCss = box.width || 640, hCss = box.height || 300;
      var dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
      if (canvas.width !== Math.round(wCss * dpr) || canvas.height !== Math.round(hCss * dpr)) { canvas.width = Math.round(wCss * dpr); canvas.height = Math.round(hCss * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, wCss, hCss);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, wCss, hCss);
      var L = 54, R = 22, T = 20, B = 42, pw = wCss - L - R, ph = hCss - T - B;
      var ax = view.axes.x, ay = view.axes.y, xmin = ax.min, xmax = ax.max, ymin = ay.min, ymax = ay.max;
      function X(x) { return L + (x - xmin) / (xmax - xmin) * pw; }
      function Y(y) { return T + (ymax - y) / (ymax - ymin) * ph; }

      /* 网格与刻度 */
      ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1; ctx.font = '11px system-ui,sans-serif'; ctx.fillStyle = '#4b5563';
      var xt = Mticks(xmin, xmax, ax.step), yt = Mticks(ymin, ymax, ay.step), i, gx, gy;
      function Mticks(lo, hi, st) { var arr = [], k0 = Math.ceil(lo / st - 1e-9), k1 = Math.floor(hi / st + 1e-9); for (var k = k0; k <= k1; k++) arr.push(Number((k * st).toFixed(6))); return arr; }
      for (i = 0; i < xt.length; i++) { gx = X(xt[i]); ctx.beginPath(); ctx.moveTo(gx, T); ctx.lineTo(gx, T + ph); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(cleanNum(xt[i]), gx, T + ph + 15); }
      for (i = 0; i < yt.length; i++) { gy = Y(yt[i]); ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(L + pw, gy); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(cleanNum(yt[i]), L - 6, gy + 4); }

      /* 面积阴影（轴上正、轴下负，分开着色） */
      if (view.areaRange && view.areaRange.b > view.areaRange.a) {
        var a = view.areaRange.a, b = view.areaRange.b, N = 240, dx = (b - a) / N, s0 = view.curves[0].segs;
        for (var j = 0; j < N; j++) {
          var x1 = a + j * dx, x2 = x1 + dx, y1 = M.evalAt(s0, x1), y2 = M.evalAt(s0, x2);
          if (y1 === null || y2 === null) continue;
          ctx.beginPath(); ctx.moveTo(X(x1), Y(0)); ctx.lineTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.lineTo(X(x2), Y(0)); ctx.closePath();
          ctx.fillStyle = ((y1 + y2) / 2 >= 0) ? 'rgba(37,99,235,0.20)' : 'rgba(220,38,38,0.22)'; ctx.fill();
        }
      }

      /* 主轴（x=0、y=0 加粗）与外框 */
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.4;
      var yAxisX = (xmin <= 0 && xmax >= 0) ? X(0) : L, xAxisY = (ymin <= 0 && ymax >= 0) ? Y(0) : T + ph;
      ctx.beginPath(); ctx.moveTo(yAxisX, T); ctx.lineTo(yAxisX, T + ph); ctx.moveTo(L, xAxisY); ctx.lineTo(L + pw, xAxisY); ctx.stroke();
      ctx.strokeRect(L, T, pw, ph);

      /* 裁剪绘图区画曲线与切线 */
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
      view.polylines.forEach(function (pl) {
        pl.parts.forEach(function (part) {
          ctx.beginPath(); ctx.strokeStyle = pl.color; ctx.lineWidth = 2.6;
          part.forEach(function (pt, k) { if (k === 0) ctx.moveTo(X(pt[0]), Y(pt[1])); else ctx.lineTo(X(pt[0]), Y(pt[1])); });
          ctx.stroke();
        });
      });
      if (view.points.tangent) {
        var tg = view.points.tangent, half = (xmax - xmin) * 0.25;
        ctx.beginPath(); ctx.setLineDash([5, 4]); ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 1.8;
        ctx.moveTo(X(tg.x0 - half), Y(tg.y0 - tg.k * half)); ctx.lineTo(X(tg.x0 + half), Y(tg.y0 + tg.k * half)); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 1;
        ctx.moveTo(X(tg.x0), Y(tg.y0)); ctx.lineTo(X(tg.x0 + half), Y(tg.y0)); ctx.lineTo(X(tg.x0 + half), Y(tg.y0 + tg.k * half)); ctx.stroke();
      }
      (view.points || []).forEach(function (pt) {
        if (!pt || pt.y === null || pt.x === undefined) return;
        ctx.beginPath(); ctx.arc(X(pt.x), Y(pt.y), pt.highlight ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = pt.highlight ? '#dc2626' : '#111827'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
        if (pt.label) {
          ctx.font = 'bold 11px system-ui,sans-serif'; ctx.fillStyle = pt.highlight ? '#b91c1c' : '#1f2937'; ctx.textAlign = 'left';
          ctx.fillText(pt.label + '(' + cleanNum(pt.x) + ', ' + cleanNum(pt.y) + ')', Math.max(L + 4, Math.min(L + pw - 118, X(pt.x) + 8)), Math.min(T + ph - 6, Math.max(T + 12, Y(pt.y) - 10)));
        }
      });
      ctx.restore();

      /* 轴标签与「1 格 = 多少」 */
      ctx.font = 'bold 12px system-ui,sans-serif'; ctx.fillStyle = '#111827'; ctx.textAlign = 'right';
      ctx.fillText(ax.label + ' / ' + ax.unit, L + pw, T + ph + 33);
      ctx.textAlign = 'left'; ctx.fillText(ay.label + ' / ' + ay.unit, 4, 14);
      ctx.font = '11px system-ui,sans-serif'; ctx.fillStyle = '#374151';
      ctx.fillText('1 格 = 横 ' + cleanNum(ax.step) + ' ' + ax.unit + ' × 纵 ' + cleanNum(ay.step) + ' ' + ay.unit, L, T + ph + 33);
    }

    function update() {
      var view = CFG.computeView(presetKey, state, M, (typeof window !== 'undefined' ? window.WBExact : null));
      lastView = view;
      if (presetKey === 'ui') {
        var rs = view.readSpec, inp = rootEl.querySelector('[data-rkey="r:read"]');
        if (inp) {
          if (state.ranges.read < rs.min || state.ranges.read > rs.max) state.ranges.read = rs.def || (view.axisOrder === 'IU' ? 3 : 0.3);
          inp.min = rs.min; inp.max = rs.max; inp.step = rs.step;
          if (parseFloat(inp.value) !== state.ranges.read) { inp.value = state.ranges.read; }
          var ctl = rootEl.querySelector('[data-ctl="r:read"]');
          if (ctl) { ctl.querySelector('.phyg-lab').innerHTML = esc(rs.label) + ' <b>' + cleanNum(state.ranges.read) + '</b> ' + esc(rs.unit); }
        }
        var aoSel = rootEl.querySelector('[data-sel="axisOrder"]'); if (aoSel && view.axisOrder) aoSel.value = view.axisOrder;
      }
      draw(view);
      if (presetKey === 'ui' && view.axisOrder) {
        rootEl.querySelector('.phyg-title').textContent = view.axisOrder === 'IU' ? 'I–U 伏安特性曲线（横 U 纵 I，斜率 = 1/R）' : 'U–I 图像（横 I 纵 U，斜率 = R）';
      }
      rootEl.querySelector('tbody').innerHTML = view.rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('');
      rootEl.querySelector('.phyg-notes').innerHTML = view.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
      var leg = view.polylines.map(function (pl) { return '<span class="phyg-chip"><i style="background:' + pl.color + '"></i>' + esc(pl.label) + '</span>'; });
      if (view.areaRange) leg.push('<span class="phyg-chip"><i style="background:rgba(37,99,235,0.5)"></i>轴上面积（正）</span><span class="phyg-chip"><i style="background:rgba(220,38,38,0.5)"></i>轴下面积（负）</span>');
      rootEl.querySelector('.phyg-legend').innerHTML = leg.join('');
    }

    update();
    if (typeof window !== 'undefined' && typeof window.ResizeObserver !== 'undefined') {
      ro = new window.ResizeObserver(function () { if (canvas.getBoundingClientRect().width > 0) update(); });
      ro.observe(canvas);
    }
    return { el: rootEl, canvas: canvas, update: update, redraw: update, getState: function () { return state; }, setState: function (patch) { Object.assign(state, patch || {}); update(); }, getView: function () { return lastView; }, csvText: csvText, destroy: function () { if (ro) ro.disconnect(); if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl); } };
  }

  function mountGrid(container) {
    var grid = document.createElement('div'); grid.className = 'phyg-grid';
    container.appendChild(grid);
    return ['xt', 'vt', 'it', 'ui'].map(function (k) { return mountCard(grid, k); });
  }

  /* 物理演示.html 专用：不改 phy-basics.js，靠 document 层 setTimeout 协调其写死 ID 的切换器 */
  function installPhyPage(hostId) {
    var host = document.getElementById(hostId || 'phy-graph');
    if (!host || host.getAttribute('data-phyg-ready')) return null;
    host.setAttribute('data-phyg-ready', '1');
    var cards = mountGrid(host);
    function syncTab() {
      var btn = document.querySelector('.subtab[data-phy="graph"]');
      var on = btn && (btn.classList.contains('on') || btn.getAttribute('aria-selected') === 'true');
      host.style.display = on ? '' : 'none';
      if (on) cards.forEach(function (c) { c.redraw(); });
    }
    document.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.subtab[data-phy]')) setTimeout(syncTab, 0);
    });
    if (location.hash && location.hash.indexOf('#graph') === 0) setTimeout(function () { var b = document.querySelector('.subtab[data-phy="graph"]'); if (b) b.click(); }, 50);
    return cards;
  }

  root.PhyGraph = { mountCard: mountCard, mountGrid: mountGrid, installPhyPage: installPhyPage };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { root.PhyGraph.installPhyPage('phy-graph'); });
    else root.PhyGraph.installPhyPage('phy-graph');
  }
})(typeof window !== 'undefined' ? window : this);
