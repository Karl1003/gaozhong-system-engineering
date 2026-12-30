/* lab-gear-glass.js — 玻璃器皿与导管（8 件，T-054 合入）
 * 责任：烧杯 / 圆底烧瓶 / 锥形瓶 / 漏斗 / 分液漏斗 / 集气瓶 / 玻璃棒 / 导管。
 * 统一签名 (ctx, w, h, model, P)：坐标按 560×360 虚拟画布，由注册表等比缩放。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabGearGlass = factory();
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
  function glass(ctx, P) { fl(ctx, P.glass); st(ctx, P.glassEdge, 1.6); }

  function beaker(ctx, w, h, m, P) {
    var bw = 150, x = w / 2 - bw / 2, top = h * 0.26, bh = h * 0.50;
    rr(ctx, x, top, bw, bh, 8); glass(ctx, P);
    var lv = m && m.level != null ? m.level : 0.4;
    ctx.save(); rr(ctx, x, top, bw, bh, 8); ctx.clip();
    var ly = top + bh * (1 - lv);
    ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x + bw, ly); ctx.lineTo(x + bw, top + bh + 4); ctx.lineTo(x, top + bh + 4);
    ctx.closePath(); fl(ctx, 'rgba(86,180,233,0.5)');
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x + 2, top + 2); ctx.lineTo(x - 10, top - 8); st(ctx, P.glassEdge, 2);
    /* 刻度 */
    for (var i = 1; i <= 5; i++) {
      var ty = top + bh - bh * i / 5.5;
      ctx.beginPath(); ctx.moveTo(x + bw - 6, ty); ctx.lineTo(x + bw - 22, ty); st(ctx, P.line, 1);
    }
    lab(ctx, '烧杯 100 mL', x, h * 0.84, 12, P.muted, P);
  }

  function flaskRB(ctx, w, h, m, P) {
    var cx = w / 2, r = 86, cy = h * 0.56, neck = h * 0.26;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); glass(ctx, P);
    rr(ctx, cx - 15, neck, 30, cy - neck, 3); glass(ctx, P);
    rr(ctx, cx - 19, neck - 10, 38, 12, 3); glass(ctx, P);
    var lv = m && m.level != null ? m.level : 0.35;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, Math.PI * 2); ctx.clip();
    var ly = cy + r - 2 * r * lv;
    ctx.beginPath(); ctx.moveTo(cx - r, ly); ctx.lineTo(cx + r, ly); ctx.lineTo(cx + r, cy + r + 4); ctx.lineTo(cx - r, cy + r + 4);
    ctx.closePath(); fl(ctx, 'rgba(86,180,233,0.45)');
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(cx - 46, cy - 52); ctx.quadraticCurveTo(cx - 56, cy - 20, cx - 40, cy + 6);
    st(ctx, 'rgba(255,255,255,0.8)', 4);
    lab(ctx, '圆底烧瓶', cx - 46, h * 0.90, 12, P.muted, P);
  }

  function erlenmeyer(ctx, w, h, m, P) {
    var cx = w / 2, top = h * 0.22, bot = h * 0.82, half = 78;
    ctx.beginPath();
    ctx.moveTo(cx - 13, top); ctx.lineTo(cx - 13, top + 26);
    ctx.lineTo(cx - half, bot); ctx.lineTo(cx + half, bot); ctx.lineTo(cx + 13, top + 26); ctx.lineTo(cx + 13, top);
    glass(ctx, P);
    var lv = m && m.level != null ? m.level : 0.4;
    ctx.save(); ctx.clip();
    var ly = bot - (bot - top - 26) * lv;
    ctx.beginPath(); ctx.moveTo(cx - half, ly); ctx.lineTo(cx + half, ly); ctx.lineTo(cx + half, bot + 4); ctx.lineTo(cx - half, bot + 4);
    ctx.closePath(); fl(ctx, 'rgba(86,180,233,0.45)');
    ctx.restore();
    for (var i = 1; i <= 4; i++) {
      var ty = bot - (bot - top - 26) * i / 4.6;
      var halfW = half - (bot - ty) * 0.32;
      ctx.beginPath(); ctx.moveTo(cx - halfW + 4, ty); ctx.lineTo(cx - halfW + 20, ty); st(ctx, P.line, 1);
    }
    lab(ctx, '锥形瓶', cx - 34, h * 0.88, 12, P.muted, P);
  }

  function funnel(ctx, w, h, m, P) {
    var cx = w / 2, top = h * 0.24, bot = h * 0.52, half = 92;
    ctx.beginPath(); ctx.moveTo(cx - half, top); ctx.lineTo(cx + half, top); ctx.lineTo(cx + 8, bot); ctx.lineTo(cx - 8, bot);
    ctx.closePath(); glass(ctx, P);
    /* 滤纸 */
    ctx.beginPath(); ctx.moveTo(cx - half + 6, top + 4); ctx.lineTo(cx + half - 6, top + 4); ctx.lineTo(cx + 7, bot - 6);
    ctx.lineTo(cx - 7, bot - 6); ctx.closePath(); fl(ctx, 'rgba(253,246,227,0.9)'); st(ctx, P.soft, 1);
    /* 颈 */
    ctx.beginPath(); ctx.moveTo(cx - 8, bot); ctx.lineTo(cx - 8, bot + 74); ctx.lineTo(cx + 8, bot + 74); ctx.lineTo(cx + 8, bot);
    glass(ctx, P);
    /* 液滴 */
    ctx.beginPath(); ctx.arc(cx, bot + 84, 4, 0, Math.PI * 2); fl(ctx, P.water);
    lab(ctx, '漏斗（过滤）', cx - 52, h * 0.92, 12, P.muted, P);
  }

  function sepFunnel(ctx, w, h, m, P) {
    var cx = w / 2, top = h * 0.18, bot = h * 0.62, half = 62;
    rr(ctx, cx - 12, top, 24, 26, 2); glass(ctx, P);          /* 上口塞 */
    ctx.beginPath(); ctx.moveTo(cx - half, top + 30); ctx.lineTo(cx + half, top + 30);
    ctx.lineTo(cx + 10, bot); ctx.lineTo(cx - 10, bot); ctx.closePath(); glass(ctx, P);
    /* 两层液体 */
    ctx.save(); ctx.clip();
    var mid = top + 30 + (bot - top - 30) * 0.55;
    ctx.beginPath(); ctx.rect(cx - half, mid, half * 2, bot - mid + 6); fl(ctx, 'rgba(230,159,0,0.5)');
    ctx.beginPath(); ctx.rect(cx - half, top + 32, half * 2, mid - top - 32); fl(ctx, 'rgba(86,180,233,0.35)');
    ctx.restore();
    /* 活塞与下管 */
    ctx.beginPath(); ctx.moveTo(cx - 9, bot); ctx.lineTo(cx - 9, bot + 40); ctx.lineTo(cx + 9, bot + 40); ctx.lineTo(cx + 9, bot);
    glass(ctx, P);
    ctx.beginPath(); ctx.arc(cx, bot + 46, 9, 0, Math.PI * 2); fl(ctx, P.glass); st(ctx, P.glassEdge, 1.4);
    ctx.beginPath(); ctx.moveTo(cx, bot + 46); ctx.lineTo(cx + 18, bot + 46); st(ctx, P.metalDark, 3);
    lab(ctx, '分液漏斗', cx - 48, h * 0.90, 12, P.muted, P);
  }

  function gasJar(ctx, w, h, m, P) {
    var bw = 116, x = w / 2 - bw / 2, top = h * 0.22, bh = h * 0.56;
    rr(ctx, x, top, bw, bh, 6); glass(ctx, P);
    /* 玻璃片 */
    rr(ctx, x - 8, top - 10, bw + 16, 10, 2); fl(ctx, 'rgba(198,224,235,0.8)'); st(ctx, P.glassEdge, 1.3);
    lab(ctx, '集气瓶', x, h * 0.86, 12, P.muted, P);
  }

  function rod(ctx, w, h, m, P) {
    var cx = w / 2;
    ctx.save(); ctx.translate(cx, h / 2); ctx.rotate(-0.18);
    rr(ctx, -7, -h * 0.32, 14, h * 0.64, 7); glass(ctx, P);
    ctx.beginPath(); ctx.moveTo(-4, -h * 0.28); ctx.lineTo(-4, h * 0.24); st(ctx, 'rgba(255,255,255,0.85)', 3);
    ctx.restore();
    lab(ctx, '玻璃棒', cx - 34, h * 0.90, 12, P.muted, P);
  }

  function tubeElbow(ctx, w, h, m, P) {
    var x0 = w * 0.22, x1 = w * 0.78, y = h * 0.44;
    ctx.beginPath();
    ctx.moveTo(x0, y - 12); ctx.lineTo(x1 - 40, y - 12);
    ctx.quadraticCurveTo(x1, y - 12, x1, y + 28); ctx.lineTo(x1, y + 74);
    ctx.lineTo(x1 - 22, y + 74); ctx.lineTo(x1 - 22, y + 28);
    ctx.quadraticCurveTo(x1 - 22, y + 10, x1 - 40, y + 10); ctx.lineTo(x0, y + 10);
    ctx.closePath(); glass(ctx, P);
    lab(ctx, '导管（弯管）', x0, h * 0.80, 12, P.muted, P);
  }

  var FNS = { beaker: beaker, flaskRB: flaskRB, erlenmeyer: erlenmeyer, funnel: funnel,
              sepFunnel: sepFunnel, gasJar: gasJar, rod: rod, tubeElbow: tubeElbow };

  var META = {
    beaker:    { name: '烧杯', subject: 'chem', refs: 18, spec: '100 mL · 可加热垫陶土网 · 刻度不精确' },
    flaskRB:   { name: '圆底烧瓶', subject: 'chem', refs: 4, spec: '250 mL · 垫陶土网加热 · 口接塞与导管' },
    erlenmeyer:{ name: '锥形瓶', subject: 'chem', refs: 3, spec: '150 mL · 摇匀方便 · 滴定常用' },
    funnel:    { name: '漏斗', subject: 'chem', refs: 4, spec: '过滤用 · 滤纸三折 · 漏斗颈靠烧杯壁' },
    sepFunnel: { name: '分液漏斗', subject: 'chem', refs: 3, spec: '两层液体 · 下层从下口放 · 上层从上口倒' },
    gasJar:    { name: '集气瓶', subject: 'chem', refs: 3, spec: '向上/向下排空气 · 玻璃片盖口' },
    rod:       { name: '玻璃棒', subject: 'chem', refs: 7, spec: '搅拌 / 引流 / 蘸取 · 每次用完洗净' },
    tubeElbow: { name: '导管', subject: 'chem', refs: 3, spec: '弯管 · 一端接发生器口、一端伸到集气瓶底' }
  };

  var PORTS = {
    beaker:    [{ id: 'mouth', role: 'mouth', x: 0.5, y: 0.28 }, { id: 'base', role: 'bench', x: 0.5, y: 0.76 }],
    flaskRB:   [{ id: 'neck', role: 'neck', x: 0.5, y: 0.28 }, { id: 'base', role: 'bench', x: 0.5, y: 0.78 }],
    erlenmeyer:[{ id: 'neck', role: 'neck', x: 0.5, y: 0.22 }, { id: 'base', role: 'bench', x: 0.5, y: 0.82 }],
    funnel:    [{ id: 'cup', role: 'mouth', x: 0.5, y: 0.24 }, { id: 'stem', role: 'funnel-stem', x: 0.5, y: 0.78 }],
    sepFunnel: [{ id: 'neck', role: 'stopper', x: 0.5, y: 0.18 }, { id: 'stem', role: 'funnel-stem', x: 0.5, y: 0.72 }],
    gasJar:    [{ id: 'mouth', role: 'mouth', x: 0.5, y: 0.22 }, { id: 'base', role: 'bench', x: 0.5, y: 0.78 }],
    rod:       [{ id: 'tip', role: 'tool', x: 0.5, y: 0.2 }, { id: 'tip2', role: 'tool', x: 0.5, y: 0.8 }],
    tubeElbow: [{ id: 'left', role: 'tube-end', x: 0.22, y: 0.44 }, { id: 'right', role: 'tube-end', x: 0.78, y: 0.70 }]
  };

  function install(Gear) {
    Object.keys(FNS).forEach(function (id) {
      Gear.register(id, META[id], FNS[id], PORTS[id]);
    });
  }

  return { FNS: FNS, META: META, PORTS: PORTS, install: install };
});
