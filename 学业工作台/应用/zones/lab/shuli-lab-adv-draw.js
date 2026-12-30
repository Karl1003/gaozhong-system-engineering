/* shuli-lab-adv-draw.js · 数理进阶画布层（函数变换工坊 + 追及相遇 x–t / Δx–t）
   只负责画布；依赖 window.ShuliLab 纯模型。 */
(function () {
  'use strict';
  var API = window.ShuliLab;
  if (!API) return;
  var PI = Math.PI;
  var EPS = 1e-9;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v, d) { return API.formatNumber(v, d); }

  function colors(host) {
    var cs = host ? getComputedStyle(host) : null;
    function raw(n) { var x = cs ? cs.getPropertyValue(n) : ''; return x ? x.trim() : ''; }
    function stage(name, fallbackVar, fb) { return raw('--stage-' + name) || raw(fallbackVar) || fb; }
    return {
      text: stage('text', '--text', '#e6edf3'), muted: stage('muted', '--muted', '#8b9bb0'), line: stage('line', '--line', '#2a3644'),
      acc: stage('acc', '--acc', '#3fb6a8'), acc2: stage('acc2', '--acc2', '#4f9cf9'), amber: stage('amber', '--amber', '#e0a84f'),
      red: stage('red', '--red', '#ef6b6b'), green: stage('green', '--green', '#4ecb8f'), violet: stage('violet', '--violet', '#a78bfa'),
      panel: stage('panel', '--panel', '#151b24'), panel2: stage('panel2', '--panel2', '#1b2430'), teal: stage('acc', '--teal', '#3fb6a8')
    };
  }
  function withAlpha(col, a) {
    col = String(col || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(col)) {
      var r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
      return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
    }
    if (/^#[0-9a-f]{3}$/i.test(col)) {
      var r3 = parseInt(col[1] + col[1], 16), g3 = parseInt(col[2] + col[2], 16), b3 = parseInt(col[3] + col[3], 16);
      return 'rgba(' + r3 + ',' + g3 + ',' + b3 + ',' + a + ')';
    }
    if (/^rgba?\(/i.test(col)) return col.replace(/^rgba?\(([^)]+)\)$/i, function (_, p) {
      var parts = p.split(',').map(function (x) { return x.trim(); });
      return 'rgba(' + parts[0] + ',' + parts[1] + ',' + parts[2] + ',' + a + ')';
    });
    return col;
  }
  function accentColor(c, family) {
    var key = API.FAMILIES[family] && API.FAMILIES[family].accent;
    var map = { gold: c.amber, blue: c.acc2, green: c.green, violet: c.violet, cyan: c.acc, red: c.red };
    return map[key] || c.acc;
  }
  function fitCanvas(cv) {
    var rect = cv.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.round(rect.width * dpr), H = Math.round(rect.height * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var ctx = cv.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    return { ctx: ctx, w: rect.width, h: rect.height };
  }
  function fnGeom(w, h) {
    var padL = 42, padR = 16, padT = 22, padB = 28;
    var pw = Math.max(40, w - padL - padR), ph = Math.max(40, h - padT - padB);
    var scale = Math.min(pw / 12, ph / 10);
    var cx = padL + pw / 2, cy = padT + ph / 2;
    return { padL: padL, padR: padR, padT: padT, padB: padB, pw: pw, ph: ph, scale: scale, cx: cx, cy: cy,
      mx: function (x) { return cx + x * scale; }, my: function (y) { return cy - y * scale; } };
  }
  function drawAxes(ctx, w, h, g, c) {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = withAlpha(c.line, 0.55);
    for (var gx = -6; gx <= 6; gx++) { if (gx === 0) continue; ctx.beginPath(); ctx.moveTo(g.mx(gx), g.padT); ctx.lineTo(g.mx(gx), g.padT + g.ph); ctx.stroke(); }
    for (var gy = -5; gy <= 5; gy++) { if (gy === 0) continue; ctx.beginPath(); ctx.moveTo(g.padL, g.my(gy)); ctx.lineTo(g.padL + g.pw, g.my(gy)); ctx.stroke(); }
    ctx.strokeStyle = withAlpha(c.muted, 0.8); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(g.padL, g.my(0)); ctx.lineTo(g.padL + g.pw, g.my(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(g.mx(0), g.padT); ctx.lineTo(g.mx(0), g.padT + g.ph); ctx.stroke();
    ctx.fillStyle = withAlpha(c.muted, 0.9); ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var tx = -6; tx <= 6; tx += 2) { if (tx === 0) continue; ctx.fillText(String(tx), g.mx(tx), g.my(0) + 4); }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var ty = -4; ty <= 4; ty += 2) { if (ty === 0) continue; ctx.fillText(String(ty), g.mx(0) - 4, g.my(ty)); }
    ctx.textAlign = 'left'; ctx.fillStyle = withAlpha(c.muted, 0.9);
    ctx.fillText('x ∈ [-6, 6] · y ∈ [-5, 5] · 悬停读点', g.padL + 2, h - 9);
    ctx.restore();
  }
  function strokeCurve(ctx, g, pts, key, color, dash, width, alpha) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.padL, g.padT, g.pw, g.ph); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (dash) ctx.setLineDash(dash);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var open = false, prevY = null;
    for (var i = 0; i < pts.length; i++) {
      var y = pts[i][key];
      var ok = isFinite(y) && Math.abs(y) < 40 && (prevY == null || Math.abs(y - prevY) < 14);
      if (!ok) { open = false; prevY = isFinite(y) ? y : null; continue; }
      var px = g.mx(pts[i].x), py = g.my(y);
      if (!open) { ctx.moveTo(px, py); open = true; } else ctx.lineTo(px, py);
      prevY = y;
    }
    ctx.stroke();
    ctx.restore();
  }
  function drawFn(cv, opts) {
    if (!cv) return;
    var o = opts || {};
    var fit = fitCanvas(cv); if (!fit) return;
    var ctx = fit.ctx, w = fit.w, h = fit.h, c = colors(o.root);
    var g = fnGeom(w, h);
    drawAxes(ctx, w, h, g, c);
    var info = API.transformInfo(o.family, o.transform);
    var base = API.transformBase(o.family);
    if (!info || !base) return;
    var pts = API.transformCurve(o.family, o.transform, 320, -6, 6);
    strokeCurve(ctx, g, pts, 'base', c.muted, [5, 4], 1.7, 0.72);
    strokeCurve(ctx, g, pts, 'y', accentColor(c, o.family), null, 2.8, 1);
    ctx.save();
    ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textBaseline = 'top';
    ctx.textAlign = 'left'; ctx.fillStyle = c.muted; ctx.fillText('虚线：母函数 ' + base.formula.replace(/（.*?）/g, ''), g.padL + 4, 4);
    ctx.textAlign = 'right'; ctx.fillStyle = accentColor(c, o.family); ctx.fillText('实线：变换后 y = ' + API.transformFormula(o.family, o.transform), g.padL + g.pw - 2, 4);
    ctx.restore();
    if (o.hoverX != null) {
      var hx = clamp(o.hoverX, -6, 6);
      var hy = API.transformEval(o.family, o.transform, hx);
      if (isFinite(hy) && Math.abs(hy) <= 5.2) {
        var px = g.mx(hx), py = g.my(hy);
        ctx.save();
        ctx.strokeStyle = withAlpha(c.muted, 0.55); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, g.my(0)); ctx.moveTo(px, py); ctx.lineTo(g.mx(0), py); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(px, py, 4, 0, PI * 2); ctx.fillStyle = accentColor(c, o.family); ctx.fill();
        ctx.strokeStyle = withAlpha(c.panel, 0.95); ctx.lineWidth = 1.5; ctx.stroke();
        var label = 'x = ' + num(hx) + ' · y = ' + num(hy);
        ctx.font = '11px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        var tw = ctx.measureText(label).width + 14, tx = clamp(px + 10, g.padL, g.padL + g.pw - tw), ty = clamp(py - 22, g.padT + 2, g.padT + g.ph - 24);
        ctx.fillStyle = withAlpha(c.panel, 0.94); ctx.fillRect(tx, ty, tw, 22);
        ctx.strokeStyle = withAlpha(accentColor(c, o.family), 0.65); ctx.lineWidth = 1; ctx.strokeRect(tx, ty, tw, 22);
        ctx.fillStyle = c.text; ctx.fillText(label, tx + 7, ty + 11);
        ctx.restore();
      }
    }
  }

  function bandFrame(ctx, b, c, title, right) {
    ctx.save();
    ctx.fillStyle = withAlpha(c.panel2, 0.42); ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = withAlpha(c.line, 0.85); ctx.lineWidth = 1; ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = c.muted; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(title, b.x + 8, b.y + 5);
    if (right) { ctx.textAlign = 'right'; ctx.fillStyle = c.text; ctx.fillText(right, b.x + b.w - 8, b.y + 5); }
    ctx.restore();
  }
  function bandMap(b, tMax, lo, hi) {
    var left = b.x + 36, right = b.x + b.w - 12, top = b.y + 20, bottom = b.y + b.h - 14;
    var pw = Math.max(20, right - left), ph = Math.max(20, bottom - top);
    return { pl: left, pr: right, pt: top, pb: bottom, pw: pw, ph: ph,
      mt: function (t) { return left + (tMax > 0 ? t / tMax : 0) * pw; },
      my: function (v) { return top + ph - (hi - lo > 0 ? (v - lo) / (hi - lo) : 0) * ph; } };
  }
  function strokeSeries(ctx, m, tMax, fn, color, dash, width, alpha) {
    ctx.save(); ctx.beginPath(); ctx.rect(m.pl, m.pt, m.pw, m.ph); ctx.clip();
    ctx.beginPath();
    var n = 110, started = false;
    for (var i = 0; i <= n; i++) {
      var t = tMax * i / n, y = fn(t);
      if (!isFinite(y)) { started = false; continue; }
      var px = m.mt(t), py = m.my(y);
      if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (dash) ctx.setLineDash(dash);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
  }
  function drawPursuit(cv, opts) {
    if (!cv) return;
    var o = opts || {};
    var fit = fitCanvas(cv); if (!fit) return;
    var ctx = fit.ctx, w = fit.w, h = fit.h, c = colors(o.root);
    var p = o.params, sm = o.summary || API.pursuitSummary(p);
    var tMax = p.tMax, tCur = clamp(o.t == null ? 0 : o.t, 0, tMax);
    var cur = API.pursuitState(p, tCur);
    var pad = 12, gap = 10, captionH = 16;
    var sceneH = clamp(h * 0.21, 62, 92);
    var bandH = Math.max(48, (h - 16 - captionH - sceneH - gap * 2) / 2);
    var scene = { x: pad, y: 8, w: w - pad * 2, h: sceneH };
    var xt = { x: pad, y: scene.y + scene.h + gap, w: w - pad * 2, h: bandH };
    var gapB = { x: pad, y: xt.y + xt.h + gap, w: w - pad * 2, h: bandH };

    /* 追及场景 */
    ctx.save();
    ctx.fillStyle = withAlpha(c.panel2, 0.42); ctx.fillRect(scene.x, scene.y, scene.w, scene.h);
    ctx.strokeStyle = withAlpha(c.line, 0.85); ctx.lineWidth = 1; ctx.strokeRect(scene.x, scene.y, scene.w, scene.h);
    ctx.font = '11px "Microsoft YaHei", system-ui, sans-serif'; ctx.textBaseline = 'top';
    ctx.textAlign = 'left'; ctx.fillStyle = c.muted; ctx.fillText('追及场景 · ' + sm.label, scene.x + 8, scene.y + 5);
    ctx.textAlign = 'right'; ctx.fillStyle = c.muted; ctx.fillText('t = ' + num(tCur) + ' s / ' + num(tMax) + ' s', scene.x + scene.w - 8, scene.y + 5);
    var xr = sm.xRange;
    var span = Math.max(1, xr.max - xr.min);
    var loS = xr.min - span * 0.08, hiS = xr.max + span * 0.08;
    var railY = scene.y + scene.h - 24;
    var rx0 = scene.x + 26, rx1 = scene.x + scene.w - 26;
    var mapX = function (xv) { return rx0 + (xv - loS) / (hiS - loS) * (rx1 - rx0); };
    ctx.strokeStyle = withAlpha(c.line, 0.95); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rx0, railY); ctx.lineTo(rx1, railY); ctx.stroke();
    var ball = function (xv, color, label, v) {
      var bx = mapX(xv), by = railY - 10;
      ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, PI * 2); ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = withAlpha(c.panel, 0.95); ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = color; ctx.font = 'bold 10px "Microsoft YaHei", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(label, bx, by - 9);
      if (Math.abs(v) > 0.04) {
        var dir = v > 0 ? 1 : -1, len = Math.min(34, 8 + Math.abs(v) * 3.2);
        var ax0 = bx + dir * 10, ax1 = ax0 + dir * len;
        ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax0, by); ctx.lineTo(ax1, by); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ax1 + dir * 5, by); ctx.lineTo(ax1, by - 4); ctx.lineTo(ax1, by + 4); ctx.closePath(); ctx.fill();
      }
    };
    ball(cur.a.x, c.amber, 'A', cur.a.v);
    ball(cur.b.x, c.acc2, 'B', cur.b.v);
    var gapMid = (mapX(cur.a.x) + mapX(cur.b.x)) / 2;
    ctx.fillStyle = Math.abs(cur.gap) < 0.05 ? c.green : c.text;
    ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('Δx = ' + num(cur.gap) + ' m', clamp(gapMid, scene.x + 44, scene.x + scene.w - 44), scene.y + 20);
    ctx.restore();

    /* x–t 图 */
    var xrLo = sm.xRange.min - Math.max(0.5, (sm.xRange.max - sm.xRange.min) * 0.1);
    var xrHi = sm.xRange.max + Math.max(0.5, (sm.xRange.max - sm.xRange.min) * 0.1);
    bandFrame(ctx, xt, c, 'x–t 图像 · A / B 交点 = 相遇', 'x/m');
    var xm = bandMap(xt, tMax, xrLo, xrHi);
    ctx.save(); ctx.strokeStyle = withAlpha(c.muted, 0.32); ctx.lineWidth = 1;
    for (var i = 1; i < 4; i++) { var gy = xm.pt + xm.ph * i / 4; ctx.beginPath(); ctx.moveTo(xm.pl, gy); ctx.lineTo(xm.pr, gy); ctx.stroke(); }
    ctx.restore();
    strokeSeries(ctx, xm, tMax, function (t) { return API.pursuitState(p, t).a.x; }, c.amber, null, 2.4);
    strokeSeries(ctx, xm, tMax, function (t) { return API.pursuitState(p, t).b.x; }, c.acc2, null, 2.4);
    sm.meetTimes.forEach(function (tm) {
      var mx = xm.mt(tm), my = xm.my(API.pursuitState(p, tm).a.x);
      ctx.save(); ctx.strokeStyle = withAlpha(c.green, 0.7); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx, xm.pt); ctx.lineTo(mx, xm.pb); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, PI * 2); ctx.fillStyle = c.green; ctx.fill();
      ctx.fillStyle = c.green; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText('t=' + num(tm), mx, Math.max(xm.pt + 10, my - 6)); ctx.restore();
    });
    var pxA = xm.mt(tCur), pyA = xm.my(cur.a.x), pyB = xm.my(cur.b.x);
    ctx.save(); ctx.strokeStyle = withAlpha(c.amber, 0.75); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(pxA, xm.pt); ctx.lineTo(pxA, xm.pb); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(pxA, pyA, 3.6, 0, PI * 2); ctx.fillStyle = c.amber; ctx.fill();
    ctx.beginPath(); ctx.arc(pxA, pyB, 3.6, 0, PI * 2); ctx.fillStyle = c.acc2; ctx.fill(); ctx.restore();
    ctx.fillStyle = c.muted; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('0', xm.pl - 3, xm.pb + 2); ctx.textAlign = 'right'; ctx.fillText(num(tMax) + ' s', xm.pr, xm.pb + 2);

    /* Δx–t 图 */
    bandFrame(ctx, gapB, c, 'Δx–t 图像（Δx = xB − xA）· 零点 = 相遇时刻', 'Δx = ' + num(cur.gap) + ' m');
    var gr = gapRange(p, tMax);
    var gm = bandMap(gapB, tMax, gr.min, gr.max);
    var zeroY = gm.my(0);
    ctx.save(); ctx.strokeStyle = withAlpha(c.muted, 0.55); ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(gm.pl, zeroY); ctx.lineTo(gm.pr, zeroY); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    strokeSeries(ctx, gm, tMax, function (t) { return API.pursuitState(p, t).gap; }, c.green, null, 2.4);
    sm.meetTimes.forEach(function (tm) {
      var mx = gm.mt(tm);
      ctx.save(); ctx.strokeStyle = withAlpha(c.green, 0.55); ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(mx, gm.pt); ctx.lineTo(mx, gm.pb); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(mx, zeroY, 3.8, 0, PI * 2); ctx.fillStyle = c.green; ctx.fill(); ctx.restore();
    });
    var gx = gm.mt(tCur), gy2 = gm.my(cur.gap);
    ctx.save(); ctx.strokeStyle = withAlpha(c.amber, 0.75); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(gx, gm.pt); ctx.lineTo(gx, gm.pb); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(gx, gy2, 3.6, 0, PI * 2); ctx.fillStyle = c.amber; ctx.fill(); ctx.restore();
    ctx.fillStyle = c.muted; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('0', gm.pl - 3, gm.pb + 2); ctx.textAlign = 'right'; ctx.fillText(num(tMax) + ' s', gm.pr, gm.pb + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillStyle = withAlpha(c.muted, 0.92);
    ctx.fillText('拖动时间轴：Δx 穿过 0 即相遇；Δx > 0 时 B 在前', gm.pl + 2, h - 2);
  }
  function gapRange(p, tMax) {
    var vals = [0, API.pursuitState(p, 0).gap, API.pursuitState(p, tMax).gap];
    if (Math.abs(p.aA - p.aB) > EPS) {
      var tv = (p.vA0 - p.vB0) / (p.aB - p.aA);
      if (tv > 0 && tv < tMax) vals.push(API.pursuitState(p, tv).gap);
    }
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var pad = Math.max(0.5, (hi - lo) * 0.15);
    return { min: lo - pad, max: hi + pad };
  }

  window.ShuliLabAdvDraw = {
    VERSION: API.VERSION,
    colors: colors,
    withAlpha: withAlpha,
    fnGeom: fnGeom,
    drawFn: drawFn,
    drawPursuit: drawPursuit
  };
})();
