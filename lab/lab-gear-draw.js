/* lab-gear-draw.js — 器材绘制 v2（L3 装置层，T-054 合入）
 * 责任：把 lab-gear-geom 的模型画成可辨认的器材；只管像素，不算数。
 * v2 打磨：补关键部件（砝码落盘、游码在梁、指针分度盘、凹液面、复写纸与振针、灯帽与液面刻度、
 *          反光镜与转换器、弹簧螺旋与挂钩、斜面打点器与纸带、试管夹与火焰、容量瓶瓶塞）。
 * 画法对齐应用版 lab-sci.js：浅色图版底 #f7f8f6、墨线 #20303d、Okabe-Ito 语义色、玻璃高光。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabGearDraw = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var P = {
    bg: '#f7f8f6', line: '#20303d', soft: '#d5dde5', muted: '#536476', text: '#15212b',
    glass: 'rgba(198,224,235,0.42)', glassEdge: '#7fa8b8', hi: 'rgba(255,255,255,0.75)',
    metal: '#8a949e', metalDark: '#5b6672', steel: '#b9c2cc',
    water: '#56b4e9', acid: '#e69f00', base: '#0072b2',
    flameOuter: 'rgba(230,159,0,0.85)', flameInner: '#f0e442', flameCore: 'rgba(86,180,233,0.55)',
    ink: '#0072b2', warn: '#d55e00', ok: '#009e73', paper: '#fdf6e3', carbon: '#2b2b2b'
  };

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function stroke(ctx, c, w) { ctx.strokeStyle = c || P.line; ctx.lineWidth = w || 1.6; ctx.stroke(); }
  function fill(ctx, c) { ctx.fillStyle = c; ctx.fill(); }
  function label(ctx, s, x, y, size, c, align) {
    ctx.font = (size || 11) + 'px system-ui, -apple-system, "Noto Sans SC", sans-serif';
    ctx.fillStyle = c || P.muted; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }
  function glass(ctx) { fill(ctx, P.glass); stroke(ctx, P.glassEdge, 1.6); }
  function liquid(ctx, path, color) { ctx.save(); path(); ctx.clip(); fill(ctx, color); ctx.restore(); }
  function hi(ctx, x, y, w, h) { rr(ctx, x, y, w, h, w / 2); fill(ctx, P.hi); }

  /* ---------- 托盘天平 ---------- */
  function balance(ctx, w, h, m) {
    var cx = w * 0.5, base = h * 0.90, colTop = h * 0.28;
    ctx.beginPath(); ctx.moveTo(cx - 96, base); ctx.lineTo(cx + 96, base);
    ctx.lineTo(cx + 58, base - 26); ctx.lineTo(cx - 58, base - 26); ctx.closePath();
    fill(ctx, P.metalDark); stroke(ctx, P.line, 1.6);
    rr(ctx, cx - 8, colTop, 16, base - 26 - colTop, 5); fill(ctx, P.metal); stroke(ctx, P.metalDark, 1.4);
    /* 横梁 */
    var tilt = (m ? m.tilt || 0 : 0) * 0.05;
    ctx.save(); ctx.translate(cx, colTop); ctx.rotate(tilt);
    rr(ctx, -108, -7, 216, 12, 5); fill(ctx, P.metalDark);
    [-1, 1].forEach(function (s2) {
      var px = s2 * 92;
      ctx.beginPath(); ctx.moveTo(px, 5); ctx.lineTo(px, 30); stroke(ctx, P.metalDark, 1.3);
      ctx.beginPath(); ctx.ellipse(px, 36, 44, 9, 0, 0, Math.PI * 2); fill(ctx, P.steel); stroke(ctx, P.metalDark, 1.3);
    });
    var ws = (m && m.weights) || [];
    var BW = [42, 26, 18], BH = [12, 11, 10], DX = [-23, 1, 21], CO = ['#9aa6b2', '#c3ccd5', '#dfe5eb'];
    ws.slice(0, 3).forEach(function (g, i) {
      rr(ctx, -92 + DX[i] - BW[i] / 2, 36 - BH[i], BW[i], BH[i], 2);
      fill(ctx, CO[i]); stroke(ctx, P.metalDark, 1.2);
    });
    /* 游码标尺（梁右段） */
    var sx = 26, sw = 74;
    rr(ctx, sx, -12, sw, 6, 1); fill(ctx, '#e8edf2');
    for (var i = 0; i <= 10; i++) {
      ctx.beginPath(); ctx.moveTo(sx + i * sw / 10, -12); ctx.lineTo(sx + i * sw / 10, -17); stroke(ctx, P.muted, 0.9);
    }
    var rx = sx + ((m ? m.rider || 0 : 0) / 5) * sw;
    ctx.beginPath(); ctx.moveTo(rx, -12); ctx.lineTo(rx + 8, -24); ctx.lineTo(rx + 8, -8); ctx.lineTo(rx, -8);
    ctx.closePath(); fill(ctx, P.warn);
    ctx.restore();
    /* 分度盘：立柱前方的刻度板（画在立柱之上） */
    var py = colTop + 108;
    rr(ctx, cx - 30, py - 9, 60, 18, 3); fill(ctx, '#eef2f5'); stroke(ctx, P.metalDark, 1.2);
    for (var k = -3; k <= 3; k++) {
      ctx.beginPath(); ctx.moveTo(cx + k * 8, py - 9); ctx.lineTo(cx + k * 8, py - (k === 0 ? 17 : 14));
      stroke(ctx, k === 0 ? P.warn : P.muted, k === 0 ? 1.8 : 0.9);
    }
    /* 指针：从梁中心垂到刻度板 */
    ctx.save(); ctx.translate(cx, colTop); ctx.rotate(tilt);
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, 108 - 18);
    stroke(ctx, P.warn, 3);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx, py - 9); ctx.lineTo(cx - 5, py - 17); ctx.lineTo(cx + 5, py - 17);
    ctx.closePath(); fill(ctx, P.warn);
    label(ctx, '0', cx + 22, py + 2, 9, P.muted, 'center');
    label(ctx, '5 g', cx + sx + sw + 6, colTop - 16, 9, P.muted);
    label(ctx, '托盘天平 · 感量 0.2 g', cx - 118, h - 10, 12, P.muted);
  }

  /* ---------- 量筒 ---------- */
  function cylinder(ctx, w, h, m) {
    var bw = 86, x = w * 0.5 - bw / 2, top = h * 0.10, bh = h * 0.72, bot = top + bh;
    rr(ctx, x, top, bw, bh, 7); glass(ctx);
    var pct = m ? m.pct : 0, ly = bot - bh * pct;
    /* 凹液面：中间低（向下弯） */
    ctx.save(); rr(ctx, x, top, bw, bh, 7); ctx.clip();
    ctx.beginPath(); ctx.moveTo(x, ly - 8); ctx.lineTo(x, ly + 5);
    ctx.quadraticCurveTo(x + bw / 2, ly + 12, x + bw, ly + 5); ctx.lineTo(x + bw, ly - 8);
    ctx.lineTo(x + bw, bot + 10); ctx.lineTo(x, bot + 10); ctx.closePath();
    fill(ctx, 'rgba(86,180,233,0.55)');
    ctx.beginPath(); ctx.moveTo(x, ly + 5); ctx.quadraticCurveTo(x + bw / 2, ly + 12, x + bw, ly + 5); stroke(ctx, P.base, 1.8);
    ctx.restore();
    hi(ctx, x + 9, top + 12, 5, bh - 30);
    /* 底座 */
    ctx.beginPath(); ctx.ellipse(x + bw / 2, bot + 5, bw * 0.54, 7, 0, 0, Math.PI * 2); fill(ctx, 'rgba(198,224,235,0.5)'); stroke(ctx, P.glassEdge, 1.4);
    /* 刻度在筒外右侧 */
    for (var i = 0; i <= 10; i++) {
      var ty = bot - bh * i / 10;
      ctx.beginPath(); ctx.moveTo(x + bw, ty); ctx.lineTo(x + bw + (i % 2 ? 7 : 14), ty); stroke(ctx, P.line, 1);
      if (i % 2 === 0) label(ctx, String(i * 10), x + bw + 17, ty, 9, P.muted);
    }
    /* 倒液口 */
    ctx.beginPath(); ctx.moveTo(x + 4, top + 2); ctx.lineTo(x - 6, top - 8); stroke(ctx, P.glassEdge, 2);
    label(ctx, (m ? m.read : 0) + ' mL', x + bw + 17, ly - 12, 10, P.warn);
    label(ctx, '量筒 100 mL · 平视凹液面最低处', x - 30, h - 10, 12, P.muted);
  }

  /* ---------- 滴定管 ---------- */
  function burette(ctx, w, h, m) {
    var bw = 26, x = w * 0.5 - bw / 2 + 16, top = h * 0.10, bh = h * 0.60, bot = top + bh;
    rr(ctx, x, top, bw, bh, 5); glass(ctx);
    var pct = m ? m.pct : 0, ly = top + bh * pct;
    ctx.save(); rr(ctx, x, top, bw, bh, 5); ctx.clip();
    ctx.beginPath(); ctx.rect(x, top, bw, ly - top); fill(ctx, 'rgba(86,180,233,0.55)');
    ctx.beginPath(); ctx.moveTo(x, ly); ctx.quadraticCurveTo(x + bw / 2, ly - 6, x + bw, ly); stroke(ctx, P.base, 1.8);
    ctx.restore();
    hi(ctx, x + 7, top + 8, 4, bh - 20);
    /* 刻度：0 在上 */
    for (var i = 0; i <= 10; i++) {
      var ty = top + bh * i / 10;
      ctx.beginPath(); ctx.moveTo(x - 8, ty); ctx.lineTo(x + (i % 5 ? 3 : 8), ty); stroke(ctx, P.line, 1);
      if (i % 5 === 0) label(ctx, String(i * 5), x - 11, ty, 9, P.muted, 'right');
    }
    /* 液面读线 */
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(x + bw, ly); ctx.lineTo(x + bw + 26, ly); stroke(ctx, P.warn, 1.2);
    ctx.setLineDash([]);
    label(ctx, (m ? m.read.toFixed(2) : '0.00') + ' mL', x + bw + 30, ly, 10, P.warn);
    /* 活塞 + 尖嘴 */
    var sy = bot + 4;
    ctx.beginPath(); ctx.arc(x + bw / 2, sy + 7, 8, 0, Math.PI * 2); fill(ctx, P.glass); stroke(ctx, P.glassEdge, 1.4);
    ctx.beginPath(); ctx.moveTo(x + bw / 2, sy + 15); ctx.lineTo(x + bw / 2, sy + 34); stroke(ctx, P.glassEdge, 2);
    ctx.beginPath(); ctx.moveTo(x + bw / 2, sy + 4); ctx.lineTo(x + bw / 2 + 16, sy + 4); stroke(ctx, P.metalDark, 3);
    ctx.beginPath(); ctx.arc(x + bw / 2, sy + 42, 3, 0, Math.PI * 2); fill(ctx, P.water);
    label(ctx, '0 在上，往下读数增大', x - 10, top - 14, 10, P.warn);
    label(ctx, '滴定管 50 mL · 估读 0.01 mL', x - 26, h - 12, 11, P.muted);
  }

  /* ---------- 容量瓶 ---------- */
  function flask(ctx, w, h, m) {
    var cx = w * 0.5, top = h * 0.18, neck = h * 0.36, body = h * 0.86;
    ctx.beginPath();
    ctx.moveTo(cx - 14, top + 8); ctx.lineTo(cx - 14, neck);
    ctx.bezierCurveTo(cx - 14, neck + 26, cx - 64, neck + 20, cx - 64, body - 26);
    ctx.quadraticCurveTo(cx - 64, body, cx - 26, body);
    ctx.lineTo(cx + 26, body); ctx.quadraticCurveTo(cx + 64, body, cx + 64, body - 26);
    ctx.bezierCurveTo(cx + 64, neck + 20, cx + 14, neck + 26, cx + 14, neck);
    ctx.lineTo(cx + 14, top + 8); ctx.closePath();
    glass(ctx);
    var pct = m ? m.pct : 0;
    var ly = body - (body - neck) * Math.min(1, pct / 0.8);
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(cx - 70, ly); ctx.lineTo(cx + 70, ly); ctx.lineTo(cx + 70, body + 6); ctx.lineTo(cx - 70, body + 6);
    ctx.closePath(); fill(ctx, 'rgba(86,180,233,0.5)');
    ctx.restore();
    /* 瓶塞 */
    ctx.beginPath(); ctx.moveTo(cx - 15, top + 8); ctx.lineTo(cx - 11, top - 4); ctx.lineTo(cx + 11, top - 4); ctx.lineTo(cx + 15, top + 8);
    ctx.closePath(); fill(ctx, '#dfe5eb'); stroke(ctx, P.metalDark, 1.2);
    /* 刻度线 */
    var my = body - (body - neck) * (100 / 120);
    ctx.beginPath(); ctx.moveTo(cx - 15, my); ctx.lineTo(cx + 15, my); stroke(ctx, P.warn, 2);
    label(ctx, '100 mL 刻度', cx + 18, my, 10, P.warn);
    hi(ctx, cx - 52, neck + 26, 5, body - neck - 46);
    label(ctx, '容量瓶 · 定容到凹液面与刻度相切', cx - 70, h - 12, 11, P.muted);
  }

  /* ---------- 酒精灯 ---------- */
  function lamp(ctx, w, h, m) {
    var cx = w * 0.5 - 20, base = h * 0.86, bodyTop = h * 0.50, bw = 52;
    ctx.beginPath();
    ctx.moveTo(cx - bw, base); ctx.quadraticCurveTo(cx - bw - 4, base - 40, cx - bw * 0.52, bodyTop);
    ctx.lineTo(cx - bw * 0.32, bodyTop - 6); ctx.lineTo(cx + bw * 0.32, bodyTop - 6); ctx.lineTo(cx + bw * 0.52, bodyTop);
    ctx.quadraticCurveTo(cx + bw + 4, base - 40, cx + bw, base); ctx.closePath();
    glass(ctx);
    var l = m ? m.level : 0.6;
    /* 酒精液面 */
    var ly = base - 12 - (base - bodyTop - 20) * Math.min(1, l / 0.75);
    ctx.save(); ctx.clip();
    ctx.beginPath(); ctx.rect(cx - bw - 6, ly, bw * 2 + 12, base); fill(ctx, 'rgba(230,159,0,0.45)');
    ctx.beginPath(); ctx.moveTo(cx - bw, ly); ctx.lineTo(cx + bw, ly); stroke(ctx, '#b07a00', 1.2);
    ctx.restore();
    /* 1/4 与 2/3 刻度 */
    [0.25, 2 / 3].forEach(function (p) {
      var yy = base - 12 - (base - bodyTop - 20) * p;
      ctx.beginPath(); ctx.moveTo(cx - bw * 0.9, yy); ctx.lineTo(cx - bw * 0.55, yy); stroke(ctx, P.muted, 1);
    });
    label(ctx, '1/4', cx - bw * 0.95, base - 12 - (base - bodyTop - 20) * 0.25, 8, P.muted, 'right');
    label(ctx, '2/3', cx - bw * 0.95, base - 12 - (base - bodyTop - 20) * 0.66, 8, P.muted, 'right');
    /* 灯芯管 */
    rr(ctx, cx - 13, bodyTop - 26, 26, 22, 3); fill(ctx, P.metal); stroke(ctx, P.metalDark, 1.2);
    ctx.beginPath(); ctx.moveTo(cx, bodyTop - 26); ctx.lineTo(cx, bodyTop - 34); stroke(ctx, '#e8e2d0', 4);
    /* 灯帽（放在旁边） */
    ctx.beginPath(); ctx.moveTo(cx + 74, base - 26); ctx.lineTo(cx + 96, base - 26); ctx.lineTo(cx + 90, base - 2); ctx.lineTo(cx + 80, base - 2);
    ctx.closePath(); fill(ctx, P.glass); stroke(ctx, P.glassEdge, 1.4);
    label(ctx, '灯帽', cx + 86, base + 8, 9, P.muted, 'center');
    /* 双层火焰 */
    if (m && m.flame) {
      var by = bodyTop - 34, fh = 62;
      ctx.beginPath(); ctx.moveTo(cx, by - fh);
      ctx.bezierCurveTo(cx + 17, by - fh * 0.55, cx + 13, by - 4, cx, by);
      ctx.bezierCurveTo(cx - 13, by - 4, cx - 17, by - fh * 0.55, cx, by - fh);
      fill(ctx, P.flameOuter);
      ctx.beginPath(); ctx.moveTo(cx, by - fh * 0.66);
      ctx.bezierCurveTo(cx + 8, by - fh * 0.42, cx + 7, by - 4, cx, by);
      ctx.bezierCurveTo(cx - 7, by - 4, cx - 8, by - fh * 0.42, cx, by - fh * 0.66);
      fill(ctx, P.flameInner);
      ctx.beginPath(); ctx.moveTo(cx, by - fh * 0.30);
      ctx.bezierCurveTo(cx + 4, by - fh * 0.2, cx + 4, by - 4, cx, by);
      ctx.bezierCurveTo(cx - 4, by - 4, cx - 4, by - fh * 0.2, cx, by - fh * 0.30);
      fill(ctx, P.flameCore);
      label(ctx, '外焰', cx + 20, by - fh * 0.86, 9, P.warn);
      label(ctx, '焰心', cx + 12, by - 12, 9, P.ink);
    }
    label(ctx, '酒精灯 · 外焰加热', cx - bw - 10, h - 12, 11, P.muted);
  }

  /* ---------- 试管 ---------- */
  function tube(ctx, w, h, m) {
    var ang = -((m ? m.angle : 45) * Math.PI / 180);
    /* 铁架台底座 */
    ctx.beginPath(); ctx.moveTo(w * 0.14, h * 0.86); ctx.lineTo(w * 0.34, h * 0.86); ctx.lineTo(w * 0.30, h * 0.80);
    ctx.lineTo(w * 0.18, h * 0.80); ctx.closePath(); fill(ctx, P.metalDark);
    rr(ctx, w * 0.23, h * 0.30, 7, h * 0.50, 2); fill(ctx, P.metal);
    ctx.save(); ctx.translate(w * 0.52, h * 0.52); ctx.rotate(ang);
    var tw = 26, th = 150;
    ctx.beginPath();
    ctx.moveTo(-tw / 2, -th / 2); ctx.lineTo(-tw / 2, th / 2 - tw / 2);
    ctx.arc(0, th / 2 - tw / 2, tw / 2, Math.PI, 0, true);
    ctx.lineTo(tw / 2, -th / 2); ctx.closePath();
    glass(ctx);
    var f = (m ? m.fill : 0.3);
    ctx.save(); ctx.clip();
    var ly = th / 2 - (th - tw) * f;
    ctx.beginPath(); ctx.rect(-tw, ly, tw * 2, th); fill(ctx, 'rgba(86,180,233,0.55)');
    ctx.beginPath(); ctx.moveTo(-tw, ly); ctx.lineTo(tw, ly); stroke(ctx, P.base, 1.4);
    ctx.restore();
    ctx.restore();
    /* 试管夹 */
    ctx.save(); ctx.translate(w * 0.52, h * 0.52); ctx.rotate(ang);
    rr(ctx, -18, -th * 0.16, 36, 9, 3); fill(ctx, '#b07a4a'); stroke(ctx, P.line, 1);
    ctx.restore();
    /* 火焰在管底 */
    var fx = w * 0.52 + Math.cos(ang) * (150 / 2) * 0.75, fy = h * 0.52 + Math.sin(ang) * (150 / 2) * 0.75 + 34;
    ctx.beginPath(); ctx.moveTo(fx, fy - 26); ctx.bezierCurveTo(fx + 9, fy - 12, fx + 8, fy + 6, fx, fy + 8);
    ctx.bezierCurveTo(fx - 8, fy + 6, fx - 9, fy - 12, fx, fy - 26); fill(ctx, P.flameOuter);
    if (m && m.fill > 1 / 3) label(ctx, '液体超过 1/3', w * 0.60, h * 0.24, 10, P.warn);
    label(ctx, '试管 · 管口不对人', w * 0.14, h - 12, 11, P.muted);
  }

  /* ---------- 胶头滴管 ---------- */
  function dropper(ctx, w, h, m) {
    /* 烧杯口 */
    var bx = w * 0.30, by = h * 0.72;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 150, by); ctx.lineTo(bx + 138, by + 74); ctx.lineTo(bx + 12, by + 74);
    ctx.closePath(); glass(ctx);
    ctx.save(); ctx.beginPath(); ctx.rect(bx + 4, by + 26, 142, 60); fill(ctx, 'rgba(86,180,233,0.45)'); ctx.restore();
    ctx.beginPath(); ctx.moveTo(bx - 4, by); ctx.lineTo(bx + 154, by); stroke(ctx, P.glassEdge, 2);
    var cx = w * 0.52, top = h * 0.12, bot = h * 0.66;
    ctx.beginPath(); ctx.ellipse(cx, top + 12, 17, 21, 0, 0, Math.PI * 2); fill(ctx, '#b5352c');
    hi(ctx, cx - 8, top + 4, 5, 12);
    rr(ctx, cx - 5, top + 28, 10, bot - top - 28, 4); glass(ctx);
    ctx.beginPath(); ctx.moveTo(cx, bot); ctx.lineTo(cx, bot + 12); stroke(ctx, P.glassEdge, 2);
    var n = Math.min(5, m ? Math.ceil(m.drops / 5) : 0);
    for (var i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(cx, bot + 20 + i * 8, 3, 0, Math.PI * 2); fill(ctx, P.water); }
    label(ctx, '悬空垂直、不插入容器', cx + 26, top + 46, 10, P.warn);
    label(ctx, '胶头滴管', bx, h - 12, 11, P.muted);
  }

  /* ---------- 打点计时器 ---------- */
  function ticker(ctx, w, h, m) {
    var x = w * 0.13, y = h * 0.26, bw = w * 0.34, bh = h * 0.46;
    rr(ctx, x, y, bw, bh, 7); fill(ctx, '#dfe5eb'); stroke(ctx, P.metalDark, 1.8);
    /* 复写纸圆盘 */
    ctx.beginPath(); ctx.arc(x + bw * 0.46, y + bh * 0.38, Math.min(bw, bh) * 0.15, 0, Math.PI * 2);
    fill(ctx, '#2b2b2b');
    ctx.beginPath(); ctx.arc(x + bw * 0.46, y + bh * 0.38, Math.min(bw, bh) * 0.05, 0, Math.PI * 2); fill(ctx, P.steel);
    /* 振针 */
    ctx.beginPath(); ctx.moveTo(x + bw * 0.46, y + bh * 0.38); ctx.lineTo(x + bw * 0.46, y + bh * 0.60); stroke(ctx, P.warn, 2.4);
    /* 接线柱 */
    [[0.16, 0.80], [0.84, 0.80]].forEach(function (p, i) {
      ctx.beginPath(); ctx.arc(x + bw * p[0], y + bh * p[1], 6, 0, Math.PI * 2); fill(ctx, P.warn);
      ctx.beginPath(); ctx.arc(x + bw * p[0], y + bh * p[1], 2.4, 0, Math.PI * 2); fill(ctx, '#7a2a00');
    });
    label(ctx, '50 Hz · 4~6 V', x + 10, y + 16, 10, P.text);
    label(ctx, '复写纸', x + bw * 0.46 + 20, y + bh * 0.16, 9, P.muted);
    label(ctx, '振针', x + bw * 0.46 + 18, y + bh * 0.34, 9, P.warn);
    /* 纸带从限位孔穿出 */
    var ty = y + bh * 0.62;
    rr(ctx, x + bw - 22, ty - 7, Math.min(w * 0.46, w - (x + bw - 22) - 12), 14, 2); fill(ctx, P.paper); stroke(ctx, P.soft, 1.4);
    rr(ctx, x + bw - 26, ty - 10, 8, 20, 2); fill(ctx, P.metalDark);
    (m ? m.dots : []).forEach(function (d, i) {
      var dx = x + bw + 8 + i * Math.min(w * 0.40, w - (x + bw) - 40) / 9;
      ctx.beginPath(); ctx.arc(dx, ty, 2.6, 0, Math.PI * 2); fill(ctx, P.carbon);
      if (i % 2 === 0) label(ctx, String(i), dx, ty + 18, 9, P.muted, 'center');
    });
    label(ctx, '打点计时器 · 每 5 个间隔取计数点（0.1 s）', x, h - 12, 11, P.muted);
  }

  /* ---------- 斜面小车（含打点计时器与纸带） ---------- */
  function incline(ctx, w, h, m) {
    var th = (m ? m.theta : 20) * Math.PI / 180;
    var x0 = w * 0.10, y0 = h * 0.84;
    var L = Math.min(w * 0.78, (y0 - h * 0.16) / Math.max(0.18, Math.sin(th)));
    var x1 = x0 + L * Math.cos(th), y1 = y0 - L * Math.sin(th);
    /* 斜面体 */
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y0); ctx.closePath();
    fill(ctx, 'rgba(138,109,70,0.22)'); stroke(ctx, P.line, 1.8);
    /* 桌边 */
    ctx.beginPath(); ctx.moveTo(x0 - 24, y0); ctx.lineTo(w - 6, y0); stroke(ctx, P.metalDark, 3);
    /* 小车：底面贴合斜面 */
    var u = 0.40;
    var px = x0 + L * u * Math.cos(th), py = y0 - L * u * Math.sin(th);
    var nx = Math.sin(th), ny = -Math.cos(th);
    ctx.save(); ctx.translate(px, py); ctx.rotate(-th);
    rr(ctx, -36, -19, 72, 15, 3); fill(ctx, P.acid); stroke(ctx, P.line, 1.4);
    [-22, 22].forEach(function (dx) { ctx.beginPath(); ctx.arc(dx, -2, 5.5, 0, Math.PI * 2); fill(ctx, P.metalDark); });
    rr(ctx, -8, -22, 16, 10, 2); fill(ctx, '#c98a00');
    ctx.restore();
    /* 打点计时器：沿法向坐在斜面顶端 */
    var tu = 0.93;
    var tx = x0 + L * tu * Math.cos(th), tyy = y0 - L * tu * Math.sin(th);
    ctx.save(); ctx.translate(tx + nx * 17, tyy + ny * 17); ctx.rotate(-th);
    rr(ctx, -22, -13, 44, 26, 5); fill(ctx, '#eef2f5'); stroke(ctx, P.metalDark, 2);
    ctx.beginPath(); ctx.arc(-2, -2, 8, 0, Math.PI * 2); fill(ctx, P.carbon);
    [-12, 12].forEach(function (dx) { ctx.beginPath(); ctx.arc(dx, 7, 2.2, 0, Math.PI * 2); fill(ctx, P.warn); });
    ctx.restore();
    /* 纸带：沿斜面、距面 12px，从计时器到小车 */
    ctx.beginPath();
    ctx.moveTo(tx + nx * 14, tyy + ny * 14);
    ctx.lineTo(px + 30 * Math.cos(th) + nx * 14, py - 30 * Math.sin(th) + ny * 14);
    stroke(ctx, '#ffffff', 10);
    ctx.beginPath();
    ctx.moveTo(tx + nx * 14, tyy + ny * 14);
    ctx.lineTo(px + 30 * Math.cos(th) + nx * 14, py - 30 * Math.sin(th) + ny * 14);
    stroke(ctx, P.metalDark, 1.4);
    /* 角度弧 */
    ctx.beginPath(); ctx.arc(x0, y0, 54, -th, 0); stroke(ctx, P.ink, 1.6);
    label(ctx, (m ? m.theta : 20) + '°', x0 + 60, y0 - 14, 11, P.ink);
    label(ctx, '斜面小车 + 打点计时器 · a = g(sinθ − μcosθ)', x0, h - 10, 12, P.muted);
  }

  /* ---------- 弹簧测力计 ---------- */
  function spring(ctx, w, h, m) {
    var cx = w * 0.5, top = h * 0.16, bh = h * 0.56, bw = 40;
    rr(ctx, cx - bw / 2, top, bw, bh, 9); fill(ctx, '#fdf6e3'); stroke(ctx, P.metalDark, 1.8);
    /* 弹簧螺旋 */
    ctx.beginPath();
    var y1 = top + 10, y2 = top + bh - 12;
    for (var y = y1; y <= y2; y += 6) {
      var t = (y - y1) / 6;
      ctx.moveTo(cx - 12, y); ctx.lineTo(cx + 12, y + 3);
    }
    stroke(ctx, P.soft, 1.2);
    /* 刻度 */
    for (var i = 0; i <= 10; i++) {
      var ty = top + bh * (1 - i / 10);
      ctx.beginPath(); ctx.moveTo(cx + bw / 2 - 4, ty); ctx.lineTo(cx + bw / 2 - (i % 5 ? 3 : 13), ty); stroke(ctx, P.line, 0.9);
      if (i % 5 === 0) label(ctx, String(i / 2), cx + bw / 2 + 4, ty, 9, P.muted);
    }
    /* 指针 */
    var pct = m ? m.pct : 0, py = top + bh * (1 - pct);
    ctx.beginPath(); ctx.moveTo(cx - bw / 2 + 2, py); ctx.lineTo(cx + bw / 2 - 2, py); stroke(ctx, P.warn, 2.6);
    /* 提环与挂钩 */
    ctx.beginPath(); ctx.arc(cx, top - 12, 7, Math.PI * 0.15, Math.PI * 0.85, true); stroke(ctx, P.metalDark, 2.2);
    ctx.beginPath(); ctx.moveTo(cx, top + bh); ctx.lineTo(cx, top + bh + 14); stroke(ctx, P.metalDark, 2.2);
    ctx.beginPath(); ctx.arc(cx, top + bh + 20, 6, Math.PI * 0.1, Math.PI * 0.9); stroke(ctx, P.metalDark, 2.2);
    label(ctx, '弹簧测力计 0–5 N · 先校零', cx - 76, h - 12, 11, P.muted);
  }

  /* ---------- 温度计 ---------- */
  function thermo(ctx, w, h, m) {
    var cx = w * 0.5, top = h * 0.14, bh = h * 0.60, bw = 18;
    rr(ctx, cx - bw / 2, top, bw, bh, 7); glass(ctx);
    ctx.beginPath(); ctx.arc(cx, top + bh + 8, 12, 0, Math.PI * 2); glass(ctx);
    var pct = m ? m.pct : 0, my = top + bh * (1 - pct);
    ctx.beginPath(); ctx.moveTo(cx, top + bh); ctx.lineTo(cx, my); stroke(ctx, P.warn, 5);
    ctx.beginPath(); ctx.arc(cx, top + bh + 8, 9, 0, Math.PI * 2); fill(ctx, P.warn);
    for (var i = 0; i <= 10; i++) {
      var ty = top + bh - bh * i / 10;
      ctx.beginPath(); ctx.moveTo(cx - bw / 2, ty); ctx.lineTo(cx - bw / 2 + (i % 5 ? 5 : 11), ty); stroke(ctx, P.line, 0.9);
      if (i % 5 === 0) label(ctx, String(i * 10), cx - bw / 2 - 4, ty, 9, P.muted, 'right');
    }
    label(ctx, '温度计 0–100 ℃ · 水银球全浸', cx - 70, h - 12, 11, P.muted);
  }

  /* ---------- 显微镜 ---------- */
  function micro(ctx, w, h, m) {
    var cx = w * 0.42, base = h * 0.88;
    rr(ctx, cx - 58, base - 14, 116, 16, 6); fill(ctx, '#e8edf2'); stroke(ctx, P.metalDark, 1.6);
    /* 镜臂 */
    ctx.beginPath(); ctx.moveTo(cx + 30, base - 14);
    ctx.quadraticCurveTo(cx + 50, h * 0.52, cx + 14, h * 0.26); stroke(ctx, P.metalDark, 10);
    /* 载物台 + 压片夹 */
    rr(ctx, cx - 52, h * 0.62, 74, 8, 3); fill(ctx, P.metal); stroke(ctx, P.metalDark, 1.3);
    [-38, 8].forEach(function (dx) { rr(ctx, cx + dx, h * 0.62 - 6, 10, 6, 2); fill(ctx, P.steel); stroke(ctx, P.metalDark, 1); });
    /* 光圈与反光镜 */
    ctx.beginPath(); ctx.ellipse(cx - 16, h * 0.72, 16, 7, 0, 0, Math.PI * 2); fill(ctx, P.metal); stroke(ctx, P.metalDark, 1.2);
    ctx.save(); ctx.translate(cx - 16, h * 0.80); ctx.rotate(-0.35);
    rr(ctx, -14, -9, 28, 18, 4); fill(ctx, '#dff0f8'); stroke(ctx, P.metalDark, 1.3);
    ctx.restore();
    /* 镜筒与转换器 */
    ctx.beginPath(); ctx.moveTo(cx - 10, h * 0.52); ctx.lineTo(cx - 10, h * 0.20); stroke(ctx, P.metalDark, 12);
    rr(ctx, cx - 24, h * 0.50, 28, 10, 4); fill(ctx, P.metalDark);
    [[-20, 12], [2, 26]].forEach(function (p) {
      rr(ctx, cx + p[0], h * 0.54, 10, p[1], 2); fill(ctx, P.metal); stroke(ctx, P.metalDark, 1.2);
    });
    rr(ctx, cx - 22, h * 0.10, 24, 16, 5); fill(ctx, P.metal); stroke(ctx, P.metalDark, 1.3);
    /* 视野 */
    var fx = cx + 96, fy = h * 0.36, fr = 34;
    ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); fill(ctx, '#f4f8ec'); stroke(ctx, P.line, 1.8);
    var cells = Math.max(1, Math.min(9, m ? m.cells : 3));
    for (var i = 0; i < cells; i++) {
      var a = i / cells * Math.PI * 2, rr2 = fr * 0.48;
      ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * rr2, fy + Math.sin(a) * rr2, fr * 0.26, fr * 0.22, a, 0, Math.PI * 2);
      fill(ctx, 'rgba(204,121,167,0.32)'); stroke(ctx, '#9c5b7f', 1);
    }
    label(ctx, (m ? m.mag : 100) + '×', fx, fy + fr + 13, 11, P.text, 'center');
    label(ctx, '显微镜 · 先低倍后高倍', cx - 72, h - 12, 11, P.muted);
  }

  var FNS = {
    balance: balance, cylinder: cylinder, burette: burette, flask: flask, lamp: lamp,
    tube: tube, dropper: dropper, ticker: ticker, incline: incline, spring: spring,
    thermo: thermo, micro: micro
  };

  function draw(ctx, id, model, w, h) {
    var fn = FNS[id];
    if (!fn) throw new Error('未知器材：' + id);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, w, h);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    /* 虚拟画布 560×360：器材按同一坐标系绘制，再等比缩放居中，避免「画布变大、器材变小」 */
    var VW = 560, VH = 360;
    var sc = Math.min(w / VW, h / VH);
    ctx.save();
    ctx.translate((w - VW * sc) / 2, (h - VH * sc) / 2);
    ctx.scale(sc, sc);
    fn(ctx, VW, VH, model || {});
    ctx.restore();
  }

  return { P: P, draw: draw, ids: Object.keys(FNS), FNS: FNS };
});
