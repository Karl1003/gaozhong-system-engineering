/* lab-atom-draw.js — 原子模型绘制（T-056 合入）：同一份数据，五种历史表征 + 可旋转 3D 投影。
 * 参考专业做法：3Dmol.js 把「球 / 棒 / 线 / 卡通 / 表面」作为风格而非模型（sphere, stick, line, cartoon, surface），
 * 这里同样把「表征」与「数据」分开：数据在 lab-atom-model，画法在本文件。
 * 不碰 DOM；签名 (ctx, w, h, state)。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabAtomDraw = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var P = {
    bg: '#f7f8f6', ink: '#20303d', muted: '#536476', soft: '#d5dde5',
    proton: '#d55e00', neutron: '#8a949e', electron: '#0072b2', shell: '#56b4e9',
    ball: '#9fb6c9', warm: '#e69f00', green: '#009e73', violet: '#cc79a7'
  };

  function proj(p, yaw, pitch, sc, cx, cy) {
    var cy1 = Math.cos(yaw), sy1 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x1 = p.x * cy1 - p.z * sy1, z1 = p.x * sy1 + p.z * cy1;
    var y2 = p.y * cp - z1 * sp, z2 = p.y * sp + z1 * cp;
    var k = 1 / (1 + z2 * 0.0016);
    return { x: cx + x1 * sc * k, y: cy + y2 * sc * k, d: z2, k: k };
  }

  function ball(ctx, x, y, r, color, alpha) {
    /* 小半径（核、电子）用实心：径向渐变在这么小的尺寸上会变成"甜甜圈" */
    if (r <= 11) {
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1;
      return;
    }
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    ctx.globalAlpha = 1;
  }

  function ring(ctx, cx, cy, r, sc, yaw, pitch, color, dash) {
    ctx.beginPath();
    for (var i = 0; i <= 72; i++) {
      var a = i / 72 * Math.PI * 2;
      var q = proj({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.52, z: Math.sin(a) * r }, yaw, pitch, sc, cx, cy);
      if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = dash ? 1 : 1.4;
    if (dash) ctx.setLineDash([4, 4]);
    ctx.stroke(); ctx.setLineDash([]);
  }

  function label(ctx, s, x, y, size, color, align) {
    ctx.font = (size || 12) + 'px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = color || P.muted; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  /* 压在轨道上的标注：先描一圈背景色，保证可读 */
  function labelH(ctx, s, x, y, size, color, align) {
    ctx.font = (size || 12) + 'px system-ui, -apple-system, sans-serif';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.strokeStyle = P.bg;
    ctx.strokeText(s, x, y);
    ctx.fillStyle = color || P.muted; ctx.fillText(s, x, y);
  }

  /* ---------- 五种表征 ---------- */
  function dalton(ctx, st, cx, cy, S) {
    ball(ctx, cx, cy, S * 0.42, P.ball);
    label(ctx, '不可再分的实心小球', cx, st.capY, 13, P.muted, 'center');
  }

  function thomson(ctx, st, cx, cy, S) {
    ball(ctx, cx, cy, S * 0.44, 'rgba(214,120,60,0.55)');
    /* 正电荷铺满：+ 号网格 */
    for (var i = -2; i <= 2; i++) {
      for (var j = -2; j <= 2; j++) {
        if (i * i + j * j > 5) continue;
        label(ctx, '+', cx + i * S * 0.16, cy + j * S * 0.16, 13, 'rgba(120,50,0,0.55)', 'center');
      }
    }
    /* 电子嵌入 */
    var es = st.shells.length ? st.shells.reduce(function (a, b) { return a + b.e; }, 0) : 1;
    for (var k = 0; k < Math.min(8, es); k++) {
      var a = k / Math.min(8, es) * Math.PI * 2;
      ball(ctx, cx + Math.cos(a) * S * 0.3, cy + Math.sin(a) * S * 0.3, 5, P.electron);
    }
    label(ctx, '正电球里嵌着电子', cx, st.capY, 13, P.muted, 'center');
  }

  function rutherford(ctx, st, cx, cy, S) {
    /* 核 */
    ball(ctx, cx, cy, 10, P.proton);
    /* 先量出全部轨道投影后的外接范围，再定缩放：层数多的元素也不会顶出画布 */
    var w = st.w || 600, h = st.h || 360, ext = 1;
    st.orbits.forEach(function (o, i) {
      for (var k = 0; k <= 72; k++) {
        var a = k / 72 * Math.PI * 2;
        var q = proj({ x: Math.cos(a) * o.r, y: Math.sin(a) * o.r * 0.52, z: Math.sin(a) * o.r },
          st.yaw + i * 0.55, st.pitch, 1, 0, 0);
        ext = Math.max(ext, Math.abs(q.x), Math.abs(q.y));
      }
    });
    var sc = Math.min(w * 0.46, (h - 76) * 0.5) / ext;
    /* 电子绕转：三条斜轨道 */
    st.orbits.forEach(function (o, i) {
      ring(ctx, cx, cy, o.r, sc, st.yaw + i * 0.55, st.pitch, P.shell, false);
      o.angles.forEach(function (a) {
        var q = proj({ x: Math.cos(a + i) * o.r, y: Math.sin(a + i) * o.r * 0.52, z: Math.sin(a + i) * o.r },
          st.yaw + i * 0.55, st.pitch, sc, cx, cy);
        ball(ctx, q.x, q.y, 4.5, P.electron);
      });
    });
    label(ctx, '电子绕核转（行星式）', cx, st.capY, 13, P.muted, 'center');
  }

  function bohr(ctx, st, cx, cy, S) {
    ball(ctx, cx, cy, 9, P.proton);
    st.orbits.forEach(function (o, i) {
      ctx.beginPath(); ctx.arc(cx, cy, o.r * S / 230, 0, Math.PI * 2);
      ctx.strokeStyle = P.shell; ctx.lineWidth = 1.4; ctx.stroke();
      o.angles.forEach(function (a) {
        /* 玻尔的圆环是正圆，电子就必须按同一个正圆摆位，不能走透视投影 */
        var ang = a + st.spin, R = o.r * S / 230;
        ball(ctx, cx + Math.cos(ang) * R, cy + Math.sin(ang) * R, 5, P.electron);
      });
      /* 画布上只留短标号，沿轨道 45° 方向由内向外排开 */
      var rr = o.r * S / 230, d = -Math.PI / 4;
      labelH(ctx, 'n=' + (i + 1), cx + Math.cos(d) * (rr + 9), cy + Math.sin(d) * (rr + 9), 11, P.muted, 'left');
    });
    label(ctx, '分层轨道：能级分立，跃迁发光', cx, st.capY, 13, P.muted, 'center');
  }

  function quantum(ctx, st, cx, cy, S) {
    var pts = st.cloud || [];
    /* 电子云按当前元素的采样范围整体缩放，避免点跑到画布外 */
    var maxr = 1;
    for (var j = 0; j < pts.length; j++) {
      var d = Math.sqrt(pts[j].x * pts[j].x + pts[j].y * pts[j].y + pts[j].z * pts[j].z);
      if (d > maxr) maxr = d;
    }
    var sc = S * 0.44 / maxr;
    var arr = pts.map(function (p) { return { q: proj(p, st.yaw, st.pitch, sc, cx, cy), p: p }; });
    arr.sort(function (a, b) { return a.q.d - b.q.d; });
    for (var i = 0; i < arr.length; i++) {
      var q = arr[i].q, p = arr[i].p;
      ctx.globalAlpha = 0.18 + 0.5 * (p.a || 0.4);
      ctx.beginPath(); ctx.arc(q.x, q.y, 1.6 + 1.4 * q.k, 0, Math.PI * 2);
      ctx.fillStyle = P.electron; ctx.fill();
    }
    ctx.globalAlpha = 1;
    ball(ctx, cx, cy, 6, P.proton);
    label(ctx, '电子云：点的疏密＝出现概率', cx, st.capY, 13, P.muted, 'center');
  }

  var FNS = { dalton: dalton, thomson: thomson, rutherford: rutherford, bohr: bohr, quantum: quantum };

  /* state: {model, z, yaw, pitch, shells, orbits, cloud, spin, scale} */
  function draw(ctx, w, h, st) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, w, h);
    var S = Math.min(w, h) * (st.scale || 1) * 0.78;
    var cx = w / 2, cy = h / 2;
    /* 坐标系提示 */
    label(ctx, '拖动画面可旋转', 12, 16, 11, P.muted);
    st.capY = h - 16; st.w = w; st.h = h;
    var fn = FNS[st.model] || FNS.dalton;
    fn(ctx, st, cx, cy, S);
  }

  return { draw: draw, P: P, proj: proj, ids: Object.keys(FNS) };
});
