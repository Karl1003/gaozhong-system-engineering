/* shuli-lab-draw.js · 数理深潜画布绘制层（函数曲线 / 悬停读数 / 运动场景 + x–t + v–t）
   只负责画布；状态、DOM、事件与存储留在 shuli-lab-view.js。依赖 window.ShuliLab。 */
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
    function raw(n) { var x = cs ? cs.getPropertyValue(n) : ''; x = x ? x.trim() : ''; return x; }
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

  function fnGeom(w, h) {
    var padL = 42, padR = 16, padT = 20, padB = 28;
    var pw = Math.max(40, w - padL - padR), ph = Math.max(40, h - padT - padB);
    var scale = Math.min(pw / 12, ph / 10);
    var cx = padL + pw / 2, cy = padT + ph / 2;
    return { padL: padL, padR: padR, padT: padT, padB: padB, pw: pw, ph: ph, scale: scale, cx: cx, cy: cy,
      mx: function (x) { return cx + x * scale; }, my: function (y) { return cy - y * scale; } };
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
  function drawAxes(ctx, w, h, g, c) {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = withAlpha(c.line, 0.55);
    for (var gx = -6; gx <= 6; gx++) {
      if (gx === 0) continue;
      ctx.beginPath(); ctx.moveTo(g.mx(gx), g.padT); ctx.lineTo(g.mx(gx), g.padT + g.ph); ctx.stroke();
    }
    for (var gy = -5; gy <= 5; gy++) {
      if (gy === 0) continue;
      ctx.beginPath(); ctx.moveTo(g.padL, g.my(gy)); ctx.lineTo(g.padL + g.pw, g.my(gy)); ctx.stroke();
    }
    ctx.strokeStyle = c.muted; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(g.padL, g.my(0)); ctx.lineTo(g.padL + g.pw, g.my(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(g.mx(0), g.padT); ctx.lineTo(g.mx(0), g.padT + g.ph); ctx.stroke();
    // arrows
    ctx.beginPath(); ctx.moveTo(g.padL + g.pw, g.my(0)); ctx.lineTo(g.padL + g.pw - 7, g.my(0) - 4); ctx.lineTo(g.padL + g.pw - 7, g.my(0) + 4); ctx.closePath(); ctx.fillStyle = c.muted; ctx.fill();
    ctx.beginPath(); ctx.moveTo(g.mx(0), g.padT); ctx.lineTo(g.mx(0) - 4, g.padT + 7); ctx.lineTo(g.mx(0) + 4, g.padT + 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.muted; ctx.font = '11px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var tx = -6; tx <= 6; tx += 2) {
      if (tx === 0) continue;
      if (g.mx(tx) < g.padL || g.mx(tx) > g.padL + g.pw) continue;
      ctx.fillText(String(tx), g.mx(tx), g.my(0) + 5);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var ty = -4; ty <= 4; ty += 2) {
      if (ty === 0) continue;
      ctx.fillText(String(ty), g.mx(0) - 6, g.my(ty));
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('x', g.padL + g.pw - 4, g.my(0) - 8);
    ctx.fillText('y', g.mx(0) + 8, g.padT + 2);
    ctx.fillText('O', g.mx(0) + 5, g.my(0) + 12);
    ctx.restore();
  }
  function strokeFamily(ctx, g, id, p, color, progress, dash, lineWidth, c) {
    var n = 480, last = Math.max(0, Math.floor(n * clamp(progress, 0, 1)));
    ctx.save();
    ctx.beginPath(); ctx.rect(g.padL, g.padT, g.pw, g.ph); ctx.clip();
    ctx.beginPath();
    var started = false, prevY = null;
    for (var i = 0; i <= last; i++) {
      var x = -6 + 12 * i / n;
      var y = API.evalFamily(id, x, p);
      if (!isFinite(y) || Math.abs(y) > 80) { started = false; prevY = null; continue; }
      if (prevY !== null && Math.abs(y - prevY) > 5.5) started = false;
      var px = g.mx(x), py = g.my(y);
      if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      prevY = y;
    }
    ctx.strokeStyle = color; ctx.lineWidth = lineWidth || 2.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    if (!dash) { ctx.shadowColor = withAlpha(color, 0.34); ctx.shadowBlur = 9; }
    ctx.stroke();
    ctx.restore();
  }
  function drawFn(cv, opts) {
    if (!cv) return;
    var o = opts || {};
    var fit = fitCanvas(cv); if (!fit) return;
    var ctx = fit.ctx, w = fit.w, h = fit.h, c = colors(o.root);
    var g = fnGeom(w, h);
    var family = o.family, p = o.p, pair = !!o.pair, pairWith = o.pairWith || '';
    var progress = o.progress == null ? 1 : o.progress, hoverX = o.hoverX, targetP = o.targetP || p;
    var col = accentColor(c, family);
    drawAxes(ctx, w, h, g, c);
    if (pair && pairWith) {
      // y = x 对称轴
      ctx.save(); ctx.beginPath(); ctx.rect(g.padL, g.padT, g.pw, g.ph); ctx.clip();
      ctx.setLineDash([5, 5]); ctx.strokeStyle = withAlpha(c.muted, 0.7); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(g.mx(-6), g.my(-6)); ctx.lineTo(g.mx(6), g.my(6)); ctx.stroke();
      ctx.restore();
      var pairId = pairWith;
      strokeFamily(ctx, g, pairId, { a: p.a }, c.acc2, progress, [6, 4], 2.1, c);
    }
    strokeFamily(ctx, g, family, p, col, progress, null, 2.7, c);
    // 悬停读数
    var hx = hoverX;
    if (hx != null) {
      var hy = API.evalFamily(family, hx, targetP);
      var px = g.mx(hx);
      ctx.save();
      ctx.strokeStyle = withAlpha(c.muted, 0.8); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(px, g.padT); ctx.lineTo(px, g.padT + g.ph); ctx.stroke();
      if (isFinite(hy)) {
        var py = g.my(hy);
        ctx.beginPath(); ctx.moveTo(g.padL, py); ctx.lineTo(g.padL + g.pw, py); ctx.stroke();
      }
      ctx.setLineDash([]);
      if (isFinite(hy)) {
        ctx.beginPath(); ctx.arc(px, g.my(hy), 4.5, 0, PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = withAlpha(c.panel, 0.9); ctx.lineWidth = 1.5; ctx.stroke();
        var label = '(' + num(hx, 2) + ', ' + num(hy, 2) + ')';
        ctx.font = '12px "Microsoft YaHei", system-ui, sans-serif';
        var tw = ctx.measureText(label).width + 14;
        var tx = clamp(px + 10, g.padL + 4, g.padL + g.pw - tw - 4);
        var ty = clamp(g.my(hy) - 30, g.padT + 4, g.padT + g.ph - 26);
        ctx.fillStyle = withAlpha(c.panel, 0.94); ctx.fillRect(tx, ty, tw, 22);
        ctx.strokeStyle = withAlpha(col, 0.65); ctx.lineWidth = 1; ctx.strokeRect(tx, ty, tw, 22);
        ctx.fillStyle = c.text; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, tx + 7, ty + 11);
      }
      ctx.restore();
    }
    // 底部说明
    ctx.fillStyle = withAlpha(c.muted, 0.9); ctx.font = '11px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('x ∈ [-6, 6] · y ∈ [-5, 5] · 每格 1 单位 · 指针悬停可读点坐标', g.padL + 2, h - 8);
  }

  function drawBandFrame(ctx, x, y, w, h, c, title, cLabel) {
    ctx.save();
    ctx.fillStyle = withAlpha(c.panel2, 0.42); ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = withAlpha(c.line, 0.85); ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = withAlpha(c.line, 0.38);
    for (var i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x, y + h * i / 4); ctx.lineTo(x + w, y + h * i / 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w * i / 4, y); ctx.lineTo(x + w * i / 4, y + h); ctx.stroke();
    }
    ctx.fillStyle = c.muted; ctx.font = '11px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(title, x + 6, y + 4);
    if (cLabel) { ctx.textAlign = 'right'; ctx.fillText(cLabel, x + w - 6, y + 4); }
    ctx.restore();
  }
  function plotMap(x, y, w, h, tMax, lo, hi) {
    var left = x + 36, right = x + w - 8, top = y + 17, bottom = y + h - 15;
    var pw = Math.max(20, right - left), ph = Math.max(20, bottom - top);
    return {
      pl: left, pr: right, pt: top, pb: bottom, pw: pw, ph: ph,
      mt: function (t) { return left + (tMax > 0 ? t / tMax : 0) * pw; },
      my: function (v) { return top + ph - (hi - lo > 0 ? (v - lo) / (hi - lo) : 0) * ph; }
    };
  }
  function strokeMotionCurve(ctx, map, fn, n, tA, tB, color, dash, width, alpha) {
    if (tB <= tA + EPS) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(map.pl, map.pt, map.pw, map.ph); ctx.clip();
    ctx.beginPath();
    var first = true;
    for (var i = 0; i <= n; i++) {
      var t = tA + (tB - tA) * i / n;
      var v = fn(t);
      var px = map.mt(t), py = map.my(v);
      if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (dash) ctx.setLineDash(dash);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  function drawMv(cv, opts) {
    if (!cv) return;
    var o = opts || {};
    var fit = fitCanvas(cv); if (!fit) return;
    var ctx = fit.ctx, w = fit.w, h = fit.h, c = colors(o.root);
    var motion = o.motion, sm = o.summary || API.motionSummary(motion);
    var tMax = motion.tMax, tCur = clamp(o.t == null ? 0 : o.t, 0, tMax);
    var cur = API.motion(motion, tCur);
    var padL = 12, padR = 12, padT = 8, padB = 8;
    var sceneH = clamp(h * 0.21, 62, 98);
    var gap = 12;
    var rem = h - padT - padB - sceneH - gap * 2;
    var bandH = Math.max(56, rem / 2);
    var scene = { x: padL, y: padT, w: w - padL - padR, h: sceneH };
    var xt = { x: padL, y: scene.y + scene.h + gap, w: w - padL - padR, h: bandH };
    var vt = { x: padL, y: xt.y + xt.h + gap, w: w - padL - padR, h: bandH };
    var xrg = sm.xRange, vrg = sm.vRange;
    var xpad = Math.max(0.5, (xrg.max - xrg.min) * 0.08);
    var vpad = Math.max(0.5, (vrg.max - vrg.min) * 0.12);
    var loX = xrg.min - xpad, hiX = xrg.max + xpad;
    var loV = vrg.min - vpad, hiV = vrg.max + vpad;

    /* 运动场景 */
    ctx.save();
    ctx.fillStyle = withAlpha(c.panel2, 0.42); ctx.fillRect(scene.x, scene.y, scene.w, scene.h);
    ctx.strokeStyle = withAlpha(c.line, 0.85); ctx.lineWidth = 1; ctx.strokeRect(scene.x, scene.y, scene.w, scene.h);
    ctx.fillStyle = c.muted; ctx.font = '11px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('运动场景 · ' + sm.label, scene.x + 8, scene.y + 5);
    ctx.textAlign = 'right';
    ctx.fillText('t = ' + num(tCur, 2) + ' s / ' + num(tMax, 2) + ' s', scene.x + scene.w - 8, scene.y + 5);
    var railY = scene.y + scene.h - 20;
    var rx0 = scene.x + 22, rx1 = scene.x + scene.w - 22;
    ctx.strokeStyle = withAlpha(c.line, 0.95); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rx0, railY); ctx.lineTo(rx1, railY); ctx.stroke();
    ctx.strokeStyle = withAlpha(c.muted, 0.55); ctx.lineWidth = 1;
    for (var k = 0; k <= 4; k++) {
      var tk = tMax * k / 4, tx = rx0 + (rx1 - rx0) * k / 4;
      ctx.beginPath(); ctx.moveTo(tx, railY - 5); ctx.lineTo(tx, railY + 5); ctx.stroke();
      if (k === 0 || k === 4 || k === 2) {
        ctx.fillStyle = withAlpha(c.muted, 0.85); ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(num(tk, 1) + ' s', tx, railY - 8);
      }
    }
    var sceneMapX = function (xv) {
      var span = hiX - loX;
      return rx0 + (span > 0 ? (xv - loX) / span : 0) * (rx1 - rx0);
    };
    // 轨迹尾巴
    var trailN = 18;
    for (var ti = 0; ti < trailN; ti++) {
      var tt = tCur * ti / trailN;
      var pos = API.motion(motion, tt);
      var sx0 = sceneMapX(pos.x);
      ctx.beginPath(); ctx.arc(sx0, railY - 11, 2.2, 0, PI * 2);
      ctx.fillStyle = withAlpha(c.amber, 0.10 + 0.25 * ti / trailN);
      ctx.fill();
    }
    var ballX = sceneMapX(cur.x), ballY = railY - 11;
    ctx.beginPath(); ctx.arc(ballX, ballY, 7.5, 0, PI * 2);
    ctx.fillStyle = c.amber; ctx.fill();
    ctx.strokeStyle = withAlpha(c.panel, 0.95); ctx.lineWidth = 1.8; ctx.stroke();
    // 速度箭头
    if (Math.abs(cur.v) > 0.04) {
      var dir = cur.v > 0 ? 1 : -1;
      var len = Math.min(58, 16 + Math.abs(cur.v) * 4.5);
      var ax0 = ballX + dir * 10, ax1 = ax0 + dir * len;
      ctx.strokeStyle = c.acc2; ctx.fillStyle = c.acc2; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ax0, ballY); ctx.lineTo(ax1, ballY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax1 + dir * 6, ballY); ctx.lineTo(ax1, ballY - 4.5); ctx.lineTo(ax1, ballY + 4.5); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    /* x–t 图 */
    var xTitle = 'x–t 图像（' + sm.xtType + '）';
    drawBandFrame(ctx, xt.x, xt.y, xt.w, xt.h, c, xTitle, 'v = ' + num(cur.v, 2) + ' m/s');
    var xm = plotMap(xt.x, xt.y, xt.w, xt.h, tMax, loX, hiX);
    ctx.save(); ctx.beginPath(); ctx.rect(xm.pl, xm.pt, xm.pw, xm.ph); ctx.clip();
    ctx.strokeStyle = withAlpha(c.muted, 0.35); ctx.lineWidth = 1;
    // x=0 轴若在范围内
    if (loX <= 0 && hiX >= 0) { ctx.beginPath(); ctx.moveTo(xm.pl, xm.my(0)); ctx.lineTo(xm.pr, xm.my(0)); ctx.stroke(); }
    ctx.restore();
    strokeMotionCurve(ctx, xm, function (t) { return API.motion(motion, t).x; }, 90, 0, tMax, withAlpha(c.acc, 0.36), [4, 4], 1.6, 1);
    strokeMotionCurve(ctx, xm, function (t) { return API.motion(motion, t).x; }, 90, 0, tCur, c.acc, null, 2.6, 1);
    var pxCur = xm.mt(tCur), pyCur = xm.my(cur.x);
    // 切线（以像素斜率展示）
    ctx.save(); ctx.beginPath(); ctx.rect(xm.pl, xm.pt, xm.pw, xm.ph); ctx.clip();
    var pxPerT = tMax > 0 ? xm.pw / tMax : 1;
    var pxPerValue = hiX > loX ? xm.ph / (hiX - loX) : 1;
    var slopePx = cur.v * pxPerValue / pxPerT;
    var dxPix = 24;
    var dyPix = slopePx * dxPix;
    if (Math.abs(dyPix) > xm.ph * 1.8) { var k2 = xm.ph * 1.8 / Math.abs(dyPix); dxPix *= Math.abs(k2); dyPix *= Math.abs(k2) * Math.sign(dyPix); }
    ctx.strokeStyle = c.amber; ctx.lineWidth = 1.6; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(pxCur - dxPix, pyCur - dyPix); ctx.lineTo(pxCur + dxPix, pyCur + dyPix); ctx.stroke();
    // 速度与加速度的小三角形/斜率线已画
    ctx.restore();
    // 时间游标
    ctx.save(); ctx.strokeStyle = withAlpha(c.amber, 0.7); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(pxCur, xm.pt); ctx.lineTo(pxCur, xm.pb); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    ctx.beginPath(); ctx.arc(pxCur, pyCur, 4, 0, PI * 2); ctx.fillStyle = c.amber; ctx.fill();
    ctx.strokeStyle = withAlpha(c.panel, 0.9); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = c.muted; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('t', xm.pr + 3, xm.pb - 6);
    ctx.textAlign = 'right';
    ctx.fillText('x/m', xm.pl - 4, xm.pt - 12);

    /* v–t 图 */
    drawBandFrame(ctx, vt.x, vt.y, vt.w, vt.h, c, 'v–t 图像（' + sm.vtType + '）', '面积 = Δx = ' + num(cur.x, 2) + ' m');
    var vm = plotMap(vt.x, vt.y, vt.w, vt.h, tMax, loV, hiV);
    // 面积（有向）
    if (tCur > EPS) {
      var areaCur = API.areaUnderV(motion, tCur);
      var zeroY = vm.my(0);
      ctx.save(); ctx.beginPath(); ctx.rect(vm.pl, vm.pt, vm.pw, vm.ph); ctx.clip();
      ctx.beginPath();
      ctx.moveTo(vm.mt(0), zeroY);
      var samples = 60;
      for (var ai = 0; ai <= samples; ai++) {
        var ta = tCur * ai / samples;
        ctx.lineTo(vm.mt(ta), vm.my(API.motion(motion, ta).v));
      }
      ctx.lineTo(vm.mt(tCur), zeroY);
      ctx.closePath();
      var grad = ctx.createLinearGradient(0, vm.pt, 0, vm.pb);
      grad.addColorStop(0, withAlpha(c.acc, 0.34));
      grad.addColorStop(1, withAlpha(c.acc, 0.06));
      ctx.fillStyle = grad; ctx.fill();
      // 零轴
      ctx.strokeStyle = withAlpha(c.muted, 0.45); ctx.lineWidth = 1; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(vm.pl, zeroY); ctx.lineTo(vm.pr, zeroY); ctx.stroke();
      ctx.restore();
      // 位移标注跟随
      if (Math.abs(areaCur) > 0.01) {
        ctx.fillStyle = withAlpha(c.acc, 0.95); ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText('面积 = ' + num(areaCur, 2), vm.pl + 4, Math.max(vm.pt + 12, vm.pb - 4));
      }
    } else {
      var zeroY2 = vm.my(0);
      ctx.save(); ctx.beginPath(); ctx.rect(vm.pl, vm.pt, vm.pw, vm.ph); ctx.clip();
      ctx.strokeStyle = withAlpha(c.muted, 0.45); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(vm.pl, zeroY2); ctx.lineTo(vm.pr, zeroY2); ctx.stroke();
      ctx.restore();
    }
    strokeMotionCurve(ctx, vm, function (t) { return API.motion(motion, t).v; }, 90, 0, tMax, withAlpha(c.acc2, 0.34), [4, 4], 1.6, 1);
    strokeMotionCurve(ctx, vm, function (t) { return API.motion(motion, t).v; }, 90, 0, tCur, c.acc2, null, 2.6, 1);
    var vxCur = vm.mt(tCur), vyCur = vm.my(cur.v);
    ctx.save(); ctx.strokeStyle = withAlpha(c.amber, 0.7); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(vxCur, vm.pt); ctx.lineTo(vxCur, vm.pb); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    ctx.beginPath(); ctx.arc(vxCur, vyCur, 4, 0, PI * 2); ctx.fillStyle = c.amber; ctx.fill();
    ctx.strokeStyle = withAlpha(c.panel, 0.9); ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = c.muted; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('t', vm.pr + 3, vm.pb - 6);
    ctx.textAlign = 'right';
    ctx.fillText('v/(m·s⁻¹)', vm.pl - 4, vm.pt - 12);
    // 折返点标记
    if (sm.turnTime != null) {
      var txp = xm.mt(sm.turnTime), typ = xm.my(sm.turnX);
      ctx.beginPath(); ctx.arc(txp, typ, 3.2, 0, PI * 2); ctx.fillStyle = c.red; ctx.fill();
      ctx.fillStyle = c.red; ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('折返 t=' + num(sm.turnTime, 1) + 's', txp, typ + 6);
    }
    ctx.fillStyle = withAlpha(c.muted, 0.85); ctx.font = '10px "Microsoft YaHei", system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('拖动时间轴或点播放：x–t 切线斜率 = v · v–t 图线下方有向面积 = Δx', padL + 2, h - 11);
  }

  window.ShuliLabDraw = {
    VERSION: API.VERSION,
    colors: colors,
    withAlpha: withAlpha,
    accentColor: accentColor,
    fnGeom: fnGeom,
    plotMap: plotMap,
    drawFn: drawFn,
    drawMv: drawMv
  };
})();
