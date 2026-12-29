/* 力的合成与分解 · 视图（Canvas 2D，无依赖；固定浅色科学图版）
 * 用法：ParallelogramView.draw(ctx, W, H, state, opts)；ParallelogramView.geometry(state)；hitHandle(state, px, py, W, H)
 * state = { mode:'compose'|'decompose', F1, F2, dir1, dir2, theta, R, alpha, beta, triangle:boolean }
 */
(function (root) {
  'use strict';
  var DEG = Math.PI / 180;
  var C = root.ParallelogramCore || (typeof require === 'function' ? require('./parallelogram-core.js') : null);

  function geometry(st) {
    if (st.mode === 'decompose') {
      var d = C.decompose(st.R, st.alpha, st.beta);
      var a = st.alpha * DEG, b = st.beta * DEG;
      return {
        O: [0, 0],
        A: [d.F1 * Math.cos(a), -d.F1 * Math.sin(a)],
        B: [d.F2 * Math.cos(b), d.F2 * Math.sin(b)],
        C: [st.R, 0],
        r: d, theta: st.alpha + st.beta, ok: true
      };
    }
    var r = C.resolveByDirs(st.F1, st.F2, st.dir1, st.dir2);
    return {
      O: [0, 0],
      A: [st.F1 * Math.cos(st.dir1 * DEG), st.F1 * Math.sin(st.dir1 * DEG)],
      B: [st.F2 * Math.cos(st.dir2 * DEG), st.F2 * Math.sin(st.dir2 * DEG)],
      C: [r.rx, r.ry],
      r: r, theta: r.theta, ok: true
    };
  }

  function fit(pts, W, H, pad) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var spanX = Math.max(0.5, maxX - minX), spanY = Math.max(0.5, maxY - minY);
    var s = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanY);
    s = Math.min(s, 60);
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    return {
      s: s,
      toPx: function (p) { return [W / 2 + (p[0] - cx) * s, H / 2 - (p[1] - cy) * s]; }
    };
  }

  function arrow(ctx, x1, y1, x2, y2, color, width) {
    var ang = Math.atan2(y2 - y1, x2 - x1), h = 11 + (width || 2) * 1.5;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 2;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - h * Math.cos(ang - 0.38), y2 - h * Math.sin(ang - 0.38));
    ctx.lineTo(x2 - h * Math.cos(ang + 0.38), y2 - h * Math.sin(ang + 0.38));
    ctx.closePath(); ctx.fill();
  }

  function dot(ctx, p, color, label, dx, dy) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    if (label) {
      ctx.fillStyle = '#1f2937'; ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(label, p[0] + (dx == null ? 10 : dx), p[1] + (dy == null ? -10 : dy));
    }
  }

  function draw(ctx, W, H, st) {
    var g = geometry(st);
    ctx.clearRect(0, 0, W, H);
    // 浅色科学图版底 + 网格
    ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#e6ebf0'; ctx.lineWidth = 1;
    for (var x = 0; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
    for (var y = 0; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }

    var pts = [g.O, g.A, g.B, g.C];
    if (st.triangle) pts.push([g.A[0] + g.B[0], g.A[1] + g.B[1]]);
    var F = fit(pts, W, H, 64);
    var O = F.toPx(g.O), A = F.toPx(g.A), B = F.toPx(g.B), Cc = F.toPx(g.C);

    // 平行四边形补线（虚线）
    ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5; ctx.strokeStyle = '#94a3b8';
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(Cc[0], Cc[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(B[0], B[1]); ctx.lineTo(Cc[0], Cc[1]); ctx.stroke();
    ctx.setLineDash([]);

    // 三角形定则：把 F2 平移到 F1 末端（首尾相接）
    if (st.triangle) {
      var T = F.toPx([g.A[0] + g.B[0], g.A[1] + g.B[1]]);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = '#E69F00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(T[0], T[1]); ctx.stroke();
      ctx.setLineDash([]);
      arrow(ctx, A[0], A[1], T[0], T[1], 'rgba(230,159,0,.55)', 2);
    }

    // 分力与合力
    arrow(ctx, O[0], O[1], A[0], A[1], '#0072B2', 3);
    arrow(ctx, O[0], O[1], B[0], B[1], '#E69F00', 3);
    arrow(ctx, O[0], O[1], Cc[0], Cc[1], '#D55E00', 3.5);

    // 夹角弧（F1 与 R 之间）
    var a1 = Math.atan2(g.A[1], g.A[0]), a2 = Math.atan2(g.C[1], g.C[0]);
    var rArc = 34;
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(O[0], O[1], rArc, -Math.max(a1, a2), -Math.min(a1, a2)); ctx.stroke();
    ctx.fillStyle = '#334155'; ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    var mid = (a1 + a2) / 2;
    var angR = Math.abs(g.r.angle != null ? g.r.angle : 0);
    var lx = O[0] + Math.cos(mid) * (rArc + 30) - 22, ly = O[1] - Math.sin(mid) * (rArc + 30) + 4;
    if (st.mode === 'decompose') { lx = O[0] + rArc + 24; ly = O[1] - 14; }
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(251,252,253,.95)'; ctx.strokeText('θR=' + C.round(angR, 1) + '°', lx, ly);
    ctx.fillStyle = '#334155'; ctx.fillText('θR=' + C.round(angR, 1) + '°', lx, ly);

    // 端点与标签
    var f1v = st.mode === 'decompose' ? g.r.F1 : st.F1, f2v = st.mode === 'decompose' ? g.r.F2 : st.F2;
    dot(ctx, A, '#0072B2', 'F1=' + C.round(f1v, 2), 8, 22);
    dot(ctx, B, '#E69F00', 'F2=' + C.round(f2v, 2), 8, -12);
    dot(ctx, Cc, '#D55E00', 'R=' + C.round(g.r.R != null ? g.r.R : g.r.rebuiltR, 2), 10, -10);

    // 图注
    ctx.fillStyle = '#475569'; ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    var cap = st.mode === 'decompose'
      ? '分解：R=' + C.round(st.R, 2) + '，α=' + C.round(st.alpha, 1) + '°，β=' + C.round(st.beta, 1) + '° → F1=' + C.round(g.r.F1, 2) + '，F2=' + C.round(g.r.F2, 2)
      : '合成：F1=' + C.round(st.F1, 2) + '，F2=' + C.round(st.F2, 2) + '，夹角=' + C.round(g.theta, 1) + '° → R=' + C.round(g.r.R, 2) + '，与 F1 夹角=' + C.round(g.r.angle, 1) + '°';
    ctx.fillText(cap, 16, H - 16);
    return { scale: F.s, origin: O, A: A, B: B, C: Cc };
  }

  function hitHandle(st, px, py, W, H) {
    var g = geometry(st);
    var pts = [g.O, g.A, g.B, g.C];
    var F = fit(pts, W, H, 64);
    var A = F.toPx(g.A), B = F.toPx(g.B), Cc = F.toPx(g.C);
    function near(p) { return Math.hypot(p[0] - px, p[1] - py) < 16; }
    if (st.mode === 'compose') {
      if (near(A)) return 'A';
      if (near(B)) return 'B';
    } else if (near(Cc)) return 'C';
    return null;
  }

  root.ParallelogramView = { draw: draw, geometry: geometry, hitHandle: hitHandle };
})(typeof window !== 'undefined' ? window : globalThis);
