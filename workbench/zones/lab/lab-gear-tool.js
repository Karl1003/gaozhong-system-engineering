/* lab-gear-tool.js — 工具与支架（4 件，T-054 合入）
 * 责任：镊子 / 药匙 / 铁架台 / 试管架。统一签名 (ctx, w, h, model, P)。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabGearTool = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function st(ctx, c, w) { ctx.strokeStyle = c; ctx.lineWidth = w || 1.6; ctx.stroke(); }
  function fl(ctx, c) { ctx.fillStyle = c; ctx.fill(); }
  function lab(ctx, s, x, y, size, c, P, al) {
    ctx.font = (size || 12) + 'px system-ui, sans-serif';
    ctx.fillStyle = c || P.muted; ctx.textAlign = al || 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  }

  /* 镊子：两片不锈钢，前端合拢、尾端弯折 */
  function forceps(ctx, w, h, m, P) {
    var cx = w / 2, top = h * 0.18, bot = h * 0.82, gap = 6 + (m && m.open ? m.open * 16 : 6);
    [-1, 1].forEach(function (s) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 4, top);
      ctx.quadraticCurveTo(cx + s * (gap + 12), (top + bot) / 2, cx + s * gap, bot - 26);
      ctx.lineTo(cx + s * 2, bot);
      ctx.lineTo(cx + s * 2, bot - 30);
      ctx.quadraticCurveTo(cx + s * 6, (top + bot) / 2, cx, top);
      ctx.closePath();
      fl(ctx, '#c8d0d8'); st(ctx, P.metalDark, 1.3);
    });
    ctx.beginPath(); ctx.moveTo(cx - 7, top + 6); ctx.lineTo(cx + 7, top + 6); st(ctx, P.metalDark, 3);
    lab(ctx, '镊子 · 夹取小块固体', cx - 66, h * 0.90, 12, P.muted, P);
  }

  /* 药匙：一端药勺、一端药刮 */
  function spoon(ctx, w, h, m, P) {
    var cx = w / 2;
    ctx.save(); ctx.translate(cx, h / 2); ctx.rotate(-0.5);
    rr(ctx, -6, -h * 0.30, 12, h * 0.52, 5); fl(ctx, '#e6e9ec'); st(ctx, P.metalDark, 1.3);
    ctx.beginPath(); ctx.ellipse(0, -h * 0.32, 15, 9, 0, 0, Math.PI * 2); fl(ctx, '#d5dbe1'); st(ctx, P.metalDark, 1.3);
    rr(ctx, -5, h * 0.22, 10, 16, 2); fl(ctx, '#c8d0d8'); st(ctx, P.metalDark, 1.3);
    ctx.restore();
    lab(ctx, '药匙 · 取粉末状固体', cx - 72, h * 0.90, 12, P.muted, P);
  }

  /* 铁架台：底座 + 立杆 + 铁夹 + 铁圈 */
  function stand(ctx, w, h, m, P) {
    var cx = w / 2 - 40, base = h * 0.86;
    rr(ctx, cx - 92, base - 16, 184, 18, 4); fl(ctx, P.metalDark); st(ctx, P.line, 1.4);
    rr(ctx, cx - 7, h * 0.12, 14, base - 16 - h * 0.12, 3); fl(ctx, P.metal); st(ctx, P.metalDark, 1.3);
    /* 铁圈 */
    var ry = h * 0.44;
    ctx.beginPath(); ctx.ellipse(cx + 74, ry, 40, 11, 0, 0, Math.PI * 2); st(ctx, P.metalDark, 4);
    ctx.beginPath(); ctx.moveTo(cx + 6, ry); ctx.lineTo(cx + 34, ry); st(ctx, P.metalDark, 4);
    /* 铁夹 */
    var cy = h * 0.26;
    ctx.beginPath(); ctx.moveTo(cx + 6, cy); ctx.lineTo(cx + 58, cy); st(ctx, P.metalDark, 5);
    ctx.beginPath(); ctx.arc(cx + 66, cy, 12, 0, Math.PI * 2); st(ctx, P.metalDark, 4);
    lab(ctx, '铁架台 · 铁夹 / 铁圈 / 底座', cx - 92, h * 0.94, 12, P.muted, P);
  }

  /* 试管架：横木 + 两排孔 */
  function tubeRack(ctx, w, h, m, P) {
    var bw = 260, x = w / 2 - bw / 2, top = h * 0.42, bh = 22, bot = h * 0.76;
    rr(ctx, x, top, bw, bh, 5); fl(ctx, '#c9a06a'); st(ctx, P.line, 1.5);
    rr(ctx, x, bot, bw, bh, 5); fl(ctx, '#b78b52'); st(ctx, P.line, 1.5);
    [-bw / 2 + 16, bw / 2 - 16].forEach(function (dx) {
      rr(ctx, x + bw / 2 + dx - 6, top, 12, bot - top + bh, 3); fl(ctx, '#a97c46'); st(ctx, P.line, 1.2);
    });
    for (var i = 0; i < 6; i++) {
      var hx = x + 26 + i * 42;
      ctx.beginPath(); ctx.ellipse(hx, top + bh / 2, 11, 6, 0, 0, Math.PI * 2); fl(ctx, '#5a4028');
      /* 插着的试管 */
      rr(ctx, hx - 9, top - 58, 18, 66, 3); fl(ctx, 'rgba(198,224,235,0.5)'); st(ctx, P.glassEdge, 1.2);
    }
    lab(ctx, '试管架 · 可放 6 支试管', x, h * 0.90, 12, P.muted, P);
  }

  var FNS = { forceps: forceps, spoon: spoon, stand: stand, tubeRack: tubeRack };

  var META = {
    forceps: { name: '镊子', subject: 'chem', refs: 16, spec: '夹取小块固体 / 取用试剂 · 不可夹热坩埚' },
    spoon:   { name: '药匙', subject: 'chem', refs: 10, spec: '取粉末或小颗粒固体 · 用后擦净' },
    stand:   { name: '铁架台', subject: 'chem', refs: 12, spec: '底座 + 立杆 + 铁夹 + 铁圈 · 夹持高度可调' },
    tubeRack:{ name: '试管架', subject: 'chem', refs: 11, spec: '可放 6 支试管 · 木制/塑料 · 竖放待用' }
  };

  var PORTS = {
    forceps:  [{ id: 'tip', role: 'tool', x: 0.5, y: 0.18 }, { id: 'grip', role: 'grip', x: 0.5, y: 0.82 }],
    spoon:    [{ id: 'tip', role: 'sample', x: 0.5, y: 0.26 }, { id: 'grip', role: 'grip', x: 0.5, y: 0.80 }],
    stand:    [{ id: 'base', role: 'bench', x: 0.5, y: 0.86 }, { id: 'clamp', role: 'clamp', x: 0.62, y: 0.26 },
               { id: 'ring', role: 'clamp', x: 0.72, y: 0.44 }, { id: 'rod', role: 'rod', x: 0.5, y: 0.12 }],
    tubeRack: [{ id: 'base', role: 'bench', x: 0.5, y: 0.80 }, { id: 'hole', role: 'clamp', x: 0.5, y: 0.44 }]
  };

  function install(Gear) {
    Object.keys(FNS).forEach(function (id) {
      Gear.register(id, META[id], FNS[id], PORTS[id]);
    });
  }

  return { FNS: FNS, META: META, PORTS: PORTS, install: install };
});
