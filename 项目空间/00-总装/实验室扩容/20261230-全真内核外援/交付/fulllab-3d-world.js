/* fulllab-3d-world.js — 全真实验室 3D 内核 · 三科 19 工位世界（P-316 · 工作包 A）
 * 作用：把 FullLabFPData 的平面坐标升成真 3D 场景：墙体（7 类）/ 地砖分区着色 / 吊顶灯 / 19 个工位的台体与设备网格，
 *       产出 items（渲染）、colliders（碰撞 AABB）、pickables（准星拾取）、dyn（设备形态接口：setVisual 由物理模型驱动）。
 * 只读依赖：FullLab3DCore、FullLabFPData（坐标常量沿用）、FullLab3DNotes（设备 id 一一对应）。
 * UMD：window.FullLab3DWorld / require()。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fulllab-3d-core.js'));
  else root.FullLab3DWorld = factory(root.FullLab3DCore);
})(typeof window !== 'undefined' ? window : this, function (C) {
  'use strict';
  var WALL_H = 3.0, TABLE_H = 0.85, PLAYER_R = 0.30;
  var PAL = { metal: [146, 156, 168], dark: [52, 60, 70], glass: [190, 222, 236], white: [236, 240, 244], wood: [168, 132, 92], red: [200, 52, 44], bench: [226, 232, 236] };
  var SUBJECTS = ['chem', 'bio', 'phy'];

  function build(subject, FD, D, Notes) {
    FD = FD || (typeof window !== 'undefined' && window.FullLabFPData); Notes = Notes || (typeof window !== 'undefined' && window.FullLab3DNotes) || { get: function () { return null; } };
    var def = FD.subjects[subject]; if (!def) return null;
    var w = { subject: subject, def: def, items: [], colliders: [], labels: [], dyn: {}, stations: [], bounds: { minX: 0.5, maxX: 14.5, minZ: 0.5, maxZ: 10.5 }, fog: { color: [7, 20, 28], near: 5, far: 30 } };
    w.lights = { ambient: 0.40, dir: [{ dir: C.norm([0.25, 1, 0.35]), i: 0.60 }], point: def.lights.map(function (L) { return { pos: [L.x, 2.8, L.y], i: 0.95, k: 0.16 }; }) };
    buildShell(w, def, subject, FD);
    def.stations.forEach(function (st) {
      var s = Object.assign({}, st, { z: st.y, devices: [], aimY: (st.kind === 'hood' || st.kind === 'culture') ? 1.3 : (st.kind === 'bench' || st.kind === 'instrument' || st.kind === 'prep' || st.kind === 'micro' || st.kind === 'mech' || st.kind === 'elec' || st.kind === 'optics' || st.kind === 'thermal' || st.kind === 'modern') ? TABLE_H + 0.12 : 1.0 }); w.stations.push(s);
      w.colliders.push({ min: [st.x - st.hx, 0, st.y - st.hy], max: [st.x + st.hx, WALL_H, st.y + st.hy], station: st.id });
      w.dyn[st.id] = { st: s, needles: {}, glows: {}, displays: {}, liquids: {}, precip: null, gas: [], sash: null, cart: null, stripes: [], colonies: [], thermo: null, slider: null, light: null, fan: null, polar: null };
      buildStation(w, s, subject, FD);
      var note = Notes.get(subject, st.kind), names = {};
      w.items.forEach(function (it) { if (it.pick && it.pick.indexOf(st.id + '.') === 0) { var id = it.pick.split('.')[1]; names[id] = true; } });
      Object.keys(names).forEach(function (id) { var dev = note && note.devices.filter(function (d) { return d.id === id; })[0]; s.devices.push({ id: id, name: dev ? dev.name : id, howTo: dev ? dev.howTo : '', readout: dev ? dev.readout : '' }); });
    });
    w.pickables = w.items.filter(function (it) { return !!it.pick; });
    return w;
  }

  /* ---------- 外壳：墙 / 地 / 顶 / 灯 ---------- */
  function add(w, mesh, pos, color, o) { o = o || {}; var it = { mesh: mesh, pos: pos, rot: o.rot || [0, 0, 0], color: color, alpha: o.alpha, emissive: o.emissive, double: o.double, dyn: !!o.dyn, lod: o.lod || 0, visible: o.visible !== false }; if (o.pick) it.pick = o.pick; w.items.push(it); return it; }
  function Bx(w, x, y, z, wd, h, d, color, o) { return add(w, C.box(wd, h, d), [x, y, z], color, o); }
  function Cy(w, x, y, z, r1, r2, h, color, o, n) { return add(w, C.cylinder(r1, r2, h, n || 10), [x, y, z], color, o); }
  function buildShell(w, def, subject, FD) {
    var g = def.walls, x, y, col = FD.colors[subject].accent;
    for (x = 0; x < 15; x++) { wallCell(w, x + 0.5, 0, g.top[x], 0, col); wallCell(w, x + 0.5, 11, g.bottom[x], 1, col); }
    for (y = 1; y < 11; y++) { wallCell(w, 0, y + 0.5, g.left[y], 2, col); wallCell(w, 15, y + 0.5, g.right[y], 3, col); }
    w.colliders.push({ min: [-1, 0, -1], max: [16, WALL_H, 0.12] }, { min: [-1, 0, 10.88], max: [16, WALL_H, 12] }, { min: [-1, 0, -1], max: [0.12, WALL_H, 12] }, { min: [14.88, 0, -1], max: [16, WALL_H, 12] });
    for (y = 0; y < 11; y++) for (x = 0; x < 15; x++) {
      var alt = ((x + y) & 1) === 0, base = alt ? [84, 96, 104] : [76, 88, 96], near = nearestStation(def.stations, x + 0.5, y + 0.5), c = base;
      if (near && near.d < 2.4) { var t = FD.zoneTints[near.i % FD.zoneTints.length], k = 0.18 * (1 - near.d / 2.8); c = [base[0] * (1 - k) + t[0] * k, base[1] * (1 - k) + t[1] * k, base[2] * (1 - k) + t[2] * k]; }
      Bx(w, x + 0.5, -0.011, y + 0.5, 1.01, 0.02, 1.01, c);
      Bx(w, x + 0.5, WALL_H + 0.01, y + 0.5, 1.01, 0.02, 1.01, alt ? [48, 60, 70] : [44, 56, 66], { lod: 2 });
    }
    def.lights.forEach(function (L) {
      Bx(w, L.x, WALL_H - 0.03, L.y, L.w, 0.06, L.d, [240, 248, 252], { emissive: 1 });
      Bx(w, L.x, WALL_H - 0.065, L.y, L.w + 0.06, 0.02, L.d + 0.06, [120, 130, 140]);
    });
    w.labels.push({ p: [7.5, 2.55, 0.4], text: def.name + ' · ' + def.kicker, size: 15, color: '#d9f3f1', bg: 'rgba(8,26,34,0.0)', maxDist: 20 });
  }
  function nearestStation(sts, x, y) { var best = null; sts.forEach(function (s, i) { var d = Math.hypot(s.x - x, s.y - y); if (!best || d < best.d) best = { d: d, i: i }; }); return best; }
  function wallCell(w, x, z, type, side, accent) {
    var along = side === 0 || side === 1, sz = along ? [1.0, WALL_H, 0.2] : [0.2, WALL_H, 1.0], rot = along ? [0, 0, 0] : [0, 0, 0];
    if (type !== 6) Bx(w, x, WALL_H / 2, z, sz[0], sz[1], sz[2], [98, 114, 126]);
    var off = side === 0 ? 0.14 : side === 1 ? -0.14 : side === 2 ? 0.14 : -0.14, ix = side >= 2 ? x + off : x, iz = side < 2 ? z + off : z;
    if (type === 1) { Bx(w, ix, 0.08, iz, along ? 1 : 0.04, 0.16, along ? 0.04 : 1, [62, 74, 84]); }
    else if (type === 2) {
      Bx(w, ix, 1.1, iz, along ? 0.9 : 0.3, 2.0, along ? 0.3 : 0.9, [92, 104, 118]);
      [0.5, 1.0, 1.5].forEach(function (h) { Bx(w, ix, h, iz + (along ? 0.16 : 0), along ? 0.86 : 0.32, 0.03, along ? 0.32 : 0.86, [70, 82, 96]); });
      [[0xc8b070, 0], [0x70a0c8, 1], [0xc87070, 2]].forEach(function (b, i) { var bx = along ? ix - 0.3 + i * 0.3 : ix, bz = along ? iz + 0.17 : iz - 0.3 + i * 0.3; Cy(w, bx, 1.625, bz, 0.05, 0.05, 0.22, hex(b[0]), null, 6); });
    } else if (type === 3) {
      Bx(w, ix, 0.45, iz, along ? 1 : 0.1, 0.9, along ? 0.1 : 1, [92, 104, 118]);
      Bx(w, x, 1.7, z, along ? 1.0 : 0.06, 1.6, along ? 0.06 : 1.0, PAL.glass, { alpha: 0.32, double: true, lod: 0 });
      Bx(w, ix, 0.92, iz, along ? 1 : 0.12, 0.06, along ? 0.12 : 1, [70, 82, 96]); Bx(w, ix, 2.5, iz, along ? 1 : 0.12, 0.06, along ? 0.12 : 1, [70, 82, 96]);
      Bx(w, ix, 2.78, iz, along ? 1 : 0.1, 0.44, along ? 0.1 : 1, [92, 104, 118]);
    } else if (type === 4) {
      Bx(w, ix, 1.45, iz, along ? 0.8 : 0.24, 0.9, along ? 0.24 : 0.8, [176, 56, 48]);
      Cy(w, along ? ix - 0.28 : ix + off * 1.3, 1.45, along ? iz + off * 1.3 : iz - 0.28, 0.07, 0.07, 0.5, [210, 60, 50], null, 8);
    } else if (type === 5) {
      Bx(w, x, 1.5, z, along ? 1.0 : 0.05, 3.0, along ? 0.05 : 1.0, PAL.glass, { alpha: 0.30, double: true });
      Bx(w, x, 0.05, z, along ? 1.0 : 0.08, 0.1, along ? 0.08 : 1.0, [80, 92, 104]);
    } else if (type === 6) {
      Bx(w, x, 2.75, z, along ? 1.0 : 0.2, 0.5, along ? 0.2 : 1.0, [92, 104, 118]);
      Bx(w, x, 1.25, z + (side === 1 ? -0.2 : 0.2), along ? 0.9 : 0.04, 2.5, along ? 0.04 : 0.9, [26, 34, 44]);
      w.labels.push({ p: [x, 2.2, z + (side === 1 ? -0.3 : 0.3)], text: '出入口', size: 12, color: '#9fc3cf', maxDist: 9 });
    } else if (type === 7) {
      Bx(w, ix, 1.8, iz, along ? 0.9 : 0.06, 0.9, along ? 0.06 : 0.9, accent, { emissive: 0.85 });
      w.labels.push({ p: [ix, 1.8, iz + (side === 0 ? 0.08 : side === 1 ? -0.08 : 0)], text: '信息看板', size: 11, color: '#08161c', bg: 'rgba(0,0,0,0)', maxDist: 8, bold: false });
    }
    void rot;
  }
  function hex(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }

  /* ---------- 工位：台体 + 设备 ---------- */
  function buildStation(w, st, subject, FD) {
    var cx = st.x, cz = st.z, hx = st.hx, hy = st.hy, d = w.dyn[st.id], acc = FD.colors[subject].accent;
    function A(mesh, lx, ly, lz, color, o) { return add(w, mesh, [cx + lx, ly, cz + lz], color, Object.assign({ pick: st.id }, o)); }
    function B(lx, ly, lz, wd, h, dp, color, o) { return A(C.box(wd, h, dp), lx, ly, lz, color, o); }
    function Cy2(lx, ly, lz, r1, r2, h, color, o, n) { return A(C.cylinder(r1, r2, h, n || 10), lx, ly, lz, color, o); }
    function table(T) {
      B(0, T - 0.03, 0, hx * 2, 0.06, hy * 2, PAL.bench); B(0, T - 0.08, 0, hx * 2 - 0.12, 0.04, hy * 2 - 0.12, [96, 106, 118]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { B(s[0] * (hx - 0.08), (T - 0.1) / 2, s[1] * (hy - 0.08), 0.07, T - 0.1, 0.07, [72, 82, 92]); });
      B(0, 0.28, 0, hx * 2 - 0.2, 0.03, hy * 2 - 0.3, [84, 94, 104]);
    }
    function cabinet(h, depth, color, pickId) {
      B(0, h / 2, -hy + depth / 2, hx * 2, h, depth, color, pickId ? { pick: st.id + '.' + pickId } : {});
      B(0, h - 0.02, -hy + depth / 2, hx * 2 + 0.04, 0.04, depth + 0.04, [60, 70, 80]);
    }
    function meter(lx, lz, key, pickId, color) {
      B(lx, TABLE_H + 0.07, lz, 0.18, 0.14, 0.09, PAL.white, { pick: st.id + '.' + pickId });
      Cy2(lx, TABLE_H + 0.075, lz + 0.046, 0.06, 0.06, 0.006, [236, 240, 230], { rot: [90, 0, 0], lod: 1 }, 12);
      var n = A(C.box(0.006, 0.05, 0.004), [cx + lx, TABLE_H + 0.075, cz + lz + 0.052], [200, 40, 40], { dyn: true, lod: 1 }); n.mesh = needleMesh(0.05); d.needles[key] = n;
      void color;
    }
    function display(lx, ly, lz, key, pickId, text) {
      B(lx, ly, lz, 0.14, 0.05, 0.012, [20, 40, 30], { emissive: 0.6, pick: st.id + '.' + pickId, lod: 1 });
      var lb = { p: [cx + lx, ly + 0.01, cz + lz + 0.03], text: text || '----', size: 10, color: '#9ff5c8', bg: 'rgba(0,0,0,0)', maxDist: 6, bold: false, hidden: false }; w.labels.push(lb); d.displays[key] = lb;
    }
    function beaker(lx, lz, key, pickId, color) {
      Cy2(lx, TABLE_H + 0.055, lz, 0.05, 0.05, 0.11, PAL.glass, { alpha: 0.42, double: true, pick: st.id + '.' + pickId, lod: 1 }, 12);
      d.liquids[key] = Cy2(lx, TABLE_H + 0.03, lz, 0.046, 0.046, 0.06, color || [200, 226, 238], { dyn: true, lod: 1 }, 12);
    }
    var k = st.kind, T = TABLE_H;
    if (k === 'ppe') {
      B(0, 0.05, 0, hx * 2, 0.1, hy * 2, [90, 100, 110]); B(0, 0.9, -hy + 0.04, 0.9, 1.8, 0.08, [70, 80, 92], { pick: st.id + '.mirror' });
      B(0, 1.0, -hy + 0.09, 0.6, 1.3, 0.02, [200, 224, 236], { alpha: 0.55, double: true, pick: st.id + '.mirror', emissive: 0.5 });
      B(-0.55, 0.5, 0.1, 0.3, 1.0, 0.22, [70, 80, 92]); B(-0.55, 1.1, 0.1, 0.22, 0.14, 0.16, PAL.white, { pick: st.id + '.goggles' }); B(-0.55, 1.0, 0.1, 0.18, 0.06, 0.14, [60, 150, 200], { alpha: 0.7, pick: st.id + '.goggles' });
      B(0.55, 0.55, 0.0, 0.4, 1.1, 0.3, [60, 70, 82]); B(0.55, 0.75, 0.16, 0.32, 0.5, 0.06, [236, 238, 240], { pick: st.id + '.coat' }); B(0.55, 1.12, 0.0, 0.24, 0.5, 0.24, [236, 238, 240], { pick: st.id + '.coat' });
      B(0.0, 0.14, 0.12, 0.3, 0.18, 0.22, [86, 170, 110], { pick: st.id + '.gloves' }); B(0.0, 0.24, 0.12, 0.26, 0.04, 0.18, [60, 120, 80], { pick: st.id + '.gloves' });
    } else if (k === 'bench') {
      table(T); beaker(-0.75, 0.05, 'A', 'beakerA', [200, 226, 238]); beaker(-0.42, -0.1, 'B', 'beakerB', [200, 226, 238]);
      Cy2(0.1, T + 0.07, 0.0, 0.075, 0.03, 0.14, PAL.glass, { alpha: 0.42, double: true, pick: st.id + '.flask', lod: 0 }, 12);
      d.liquids.mix = Cy2(0.1, T + 0.035, 0.0, 0.066, 0.045, 0.07, [200, 226, 238], { dyn: true, lod: 0 }, 12);
      d.precip = B(0.1, T + 0.008, 0.0, 0.09, 0.016, 0.09, [235, 235, 235], { dyn: true, visible: false, pick: st.id + '.flask' });
      [[0.07, 0.04], [0.12, 0.05], [0.1, 0.08]].forEach(function (p) { d.gas.push(Cy2(p[0], T + p[1], 0.02, 0.008, 0.008, 0.012, [230, 240, 245], { dyn: true, visible: false, lod: 1 }, 5)); });
      B(0.5, T + 0.05, 0.08, 0.008, 0.22, 0.008, PAL.glass, { rot: [0, 0, 38], pick: st.id + '.rod', lod: 1 });
      Cy2(0.82, T + 0.04, -0.05, 0.04, 0.04, 0.08, [90, 120, 160], { pick: st.id + '.burner' }, 10); Cy2(0.82, T + 0.1, -0.05, 0.016, 0.0, 0.05, [255, 170, 60], { emissive: 1, lod: 1 }, 6);
    } else if (k === 'hood' || k === 'culture') {
      var dep = hy * 2, isHood = k === 'hood', body = isHood ? [226, 230, 234] : [214, 226, 236];
      B(0, 0.44, 0, hx * 2, 0.88, dep, body, { pick: st.id + '.' + (isHood ? 'bottle' : 'cabinet') });
      B(0, 0.9, 0, hx * 2, 0.04, dep, PAL.bench); B(0, 2.2, 0, hx * 2, 0.08, dep, body); B(0, 1.55, -hy + 0.03, hx * 2, 1.3, 0.06, [200, 206, 214]);
      B(-hx + 0.03, 1.55, 0, 0.06, 1.3, dep, body); B(hx - 0.03, 1.55, 0, 0.06, 1.3, dep, body);
      var sh = isHood ? 0.3 : 0.2; d.sashW = hx * 2 - 0.14; d.sash = B(0, 0.94 + sh / 2, hy - 0.04, d.sashW, sh, 0.03, PAL.glass, { alpha: 0.38, double: true, dyn: true, pick: st.id + '.' + (isHood ? 'sash' : 'cabinet') });
      B(0, 0.94 + sh + 0.02, hy - 0.04, hx * 2 - 0.14, 0.04, 0.05, [90, 100, 112], { dyn: true });
      d.sashBar = w.items[w.items.length - 1];
      B(0, 2.1, hy - 0.05, 0.3, 0.12, 0.04, [40, 48, 58], { pick: st.id + '.' + (isHood ? 'gauge' : 'incubator') });
      d.glows.gauge = B(0.12, 2.1, hy - 0.03, 0.05, 0.05, 0.02, [80, 220, 120], { emissive: 1, dyn: true, lod: 1 });
      if (isHood) { d.fan = Cy2(-0.5, 2.26, 0, 0.14, 0.14, 0.04, [80, 90, 100], { pick: st.id + '.fan', lod: 1 }, 12); Cy2(-0.5, 2.29, 0, 0.03, 0.03, 0.02, [200, 50, 50], { emissive: 1, lod: 1 }, 6); beaker(0.3, 0.0, 'hood', 'bottle', [200, 226, 238]); }
      else {
        Cy2(0.45, 0.98, 0.1, 0.03, 0.03, 0.08, [90, 120, 160], { pick: st.id + '.burner' }, 8); Cy2(0.45, 1.03, 0.1, 0.014, 0, 0.04, [255, 170, 60], { emissive: 1, lod: 1 }, 6);
        B(-0.35, 0.96, 0.12, 0.006, 0.2, 0.006, [200, 180, 120], { rot: [0, 0, 60], pick: st.id + '.loop', lod: 1 });
        [[-0.2, -0.15], [0.05, -0.2], [-0.1, -0.05]].forEach(function (p) { Cy2(p[0], 0.925, p[1], 0.05, 0.05, 0.014, PAL.glass, { alpha: 0.55, double: true, pick: st.id + '.plates', lod: 1 }, 12); });
        for (var ci = 0; ci < 24; ci++) { var ang = ci * 2.4, rr = 0.012 + (ci % 5) * 0.008; d.colonies.push(Cy2(-0.1 + Math.cos(ang) * rr, 0.935, -0.05 + Math.sin(ang) * rr, 0.006, 0.006, 0.004, [236, 214, 150], { dyn: true, visible: false, lod: 1 }, 5)); }
        d.glows.incubator = B(0.2, 2.1, hy - 0.03, 0.12, 0.06, 0.02, [255, 120, 60], { emissive: 0.8, dyn: true, lod: 1 });
      }
    } else if (k === 'instrument') {
      table(T); B(-0.6, T + 0.03, 0, 0.24, 0.06, 0.22, [60, 70, 80], { pick: st.id + '.balance' }); Cy2(-0.6, T + 0.068, 0, 0.07, 0.07, 0.01, PAL.metal, { pick: st.id + '.balance', lod: 1 }, 12); display(-0.6, T + 0.1, -0.1, 'balance', 'balance', '0.00 g');
      B(0.1, T + 0.08, 0.05, 0.12, 0.16, 0.09, PAL.white, { pick: st.id + '.phmeter' }); display(0.1, T + 0.12, 0.1, 'ph', 'phmeter', 'CAL'); Cy2(0.1, T + 0.19, 0.05, 0.012, 0.012, 0.06, [70, 80, 90], { pick: st.id + '.phmeter', lod: 1 }, 8);
      beaker(0.1, 0.22, 'ph', 'phmeter', [200, 226, 238]); Cy2(0.1, T + 0.13, 0.22, 0.005, 0.005, 0.2, [200, 220, 230], { alpha: 0.6, double: true, pick: st.id + '.phmeter', lod: 1 }, 6);
      [[0.55, [120, 200, 120]], [0.7, [220, 160, 80]]].forEach(function (b) { Cy2(b[0], T + 0.05, -0.05, 0.03, 0.03, 0.1, b[1], { pick: st.id + '.buffer', lod: 1 }, 8); });
      Cy2(0.55, T + 0.05, 0.2, 0.035, 0.035, 0.1, [200, 226, 238], { alpha: 0.6, double: true, pick: st.id + '.bottle', lod: 1 }, 8);
    } else if (k === 'store') {
      B(0, 1.0, -hy + 0.08, hx * 2, 2.0, 0.16, [96, 108, 120], { pick: st.id + '.shelf' }); [0.5, 1.0, 1.5].forEach(function (h) { B(0, h, 0.0, hx * 2 - 0.1, 0.03, 0.5, [80, 92, 104], { pick: st.id + '.shelf' }); });
      [[0, [60, 110, 200]], [1, [150, 160, 170]], [2, [130, 80, 40]], [3, [220, 180, 60]]].forEach(function (b) { Cy2(-0.36 + b[0] * 0.24, 0.0, 0.22, 0.1, 0.1, 0.42, b[1], { pick: st.id + '.barrels', lod: 0 }, 10); Cy2(-0.36 + b[0] * 0.24, 0.22, 0.22, 0.11, 0.11, 0.03, [40, 48, 56], { pick: st.id + '.barrels', lod: 1 }, 10); });
      [[-0.3, [40, 110, 220]], [0, [200, 80, 60]], [0.3, [240, 200, 80]]].forEach(function (b, i) { Cy2(b[0], 0.585 + (i % 2) * 0.5, -0.1, 0.045, 0.045, 0.14, b[1], { pick: st.id + '.shelf', lod: 1 }, 6); });
      B(0.0, 1.85, 0.12, 0.7, 0.3, 0.02, [30, 40, 50], { emissive: 0.6, pick: st.id + '.label' });
    } else if (k === 'safety') {
      B(0, 0.9, -hy + 0.06, hx * 2, 1.8, 0.12, [190, 60, 50]);
      Cy2(-0.3, 0.45, 0.15, 0.02, 0.02, 0.9, PAL.metal, { pick: st.id + '.eyewash', lod: 1 }, 8); Cy2(-0.3, 0.92, 0.15, 0.12, 0.12, 0.04, PAL.white, { pick: st.id + '.eyewash', lod: 1 }, 12);
      Cy2(0.3, 1.4, 0.1, 0.02, 0.02, 2.8, PAL.metal, { pick: st.id + '.shower', lod: 1 }, 8); Cy2(0.3, 2.76, 0.1, 0.16, 0.05, 0.1, PAL.metal, { pick: st.id + '.shower', lod: 1 }, 10);
      Cy2(0.0, 0.55, 0.3, 0.07, 0.07, 0.46, PAL.red, { pick: st.id + '.extinguisher', lod: 0 }, 10); Cy2(0.0, 0.8, 0.3, 0.025, 0.025, 0.06, [40, 44, 50], { pick: st.id + '.extinguisher', lod: 1 }, 6);
      B(-0.35, 1.5, 0.15, 0.3, 0.22, 0.1, PAL.white, { pick: st.id + '.aid' }); B(-0.35, 1.5, 0.2, 0.12, 0.04, 0.02, PAL.red, { pick: st.id + '.aid', lod: 1 }); B(-0.35, 1.5, 0.2, 0.04, 0.12, 0.02, PAL.red, { pick: st.id + '.aid', lod: 1 });
    } else if (k === 'prep') {
      table(T); B(-0.5, T + 0.01, 0.0, 0.16, 0.01, 0.1, PAL.glass, { alpha: 0.6, double: true, pick: st.id + '.slide', lod: 1 }); B(-0.5, T + 0.02, 0.0, 0.1, 0.004, 0.1, PAL.glass, { alpha: 0.6, double: true, pick: st.id + '.slide', lod: 1 });
      [[-0.15, [150, 100, 30]], [0.02, [40, 70, 180]]].forEach(function (b) { Cy2(b[0], T + 0.04, -0.08, 0.025, 0.025, 0.08, b[1], { pick: st.id + '.dropper', lod: 1 }, 8); });
      B(0.25, T + 0.01, 0.1, 0.14, 0.006, 0.012, PAL.metal, { rot: [0, 0, 0], pick: st.id + '.forceps', lod: 1 });
      B(0.7, T + 0.02, -0.1, 0.1, 0.04, 0.1, [60, 70, 80], { pick: st.id + '.lamp' }); B(0.7, T + 0.2, -0.1, 0.02, 0.32, 0.02, PAL.metal, { pick: st.id + '.lamp', lod: 1 }); B(0.62, T + 0.36, -0.05, 0.14, 0.06, 0.1, [255, 245, 220], { emissive: 1, pick: st.id + '.lamp', lod: 1 });
    } else if (k === 'micro') {
      table(T); B(0, T + 0.015, 0, 0.16, 0.03, 0.22, [40, 46, 56], { pick: st.id + '.scope' }); B(0.02, T + 0.14, -0.07, 0.06, 0.22, 0.06, [40, 46, 56], { rot: [0, 0, -14], pick: st.id + '.scope' });
      Cy2(-0.03, T + 0.3, -0.05, 0.02, 0.02, 0.1, [40, 46, 56], { rot: [0, 0, -28], pick: st.id + '.scope', lod: 1 }, 8);
      Cy2(-0.02, T + 0.17, 0.0, 0.045, 0.045, 0.03, [60, 66, 78], { pick: st.id + '.turret', lod: 1 }, 10); [[-0.04, 0.02], [0.0, 0.03], [0.03, 0.02]].forEach(function (o) { Cy2(o[0], T + 0.15, 0.0 + o[1] * 0.5, 0.008, 0.008, 0.04, [200, 210, 220], { pick: st.id + '.turret', lod: 1 }, 6); });
      B(0, T + 0.09, 0.05, 0.14, 0.01, 0.1, [60, 66, 78], { pick: st.id + '.scope' }); B(0, T + 0.098, 0.05, 0.06, 0.004, 0.03, PAL.glass, { alpha: 0.7, double: true, pick: st.id + '.slide', lod: 1 });
      d.light = Cy2(0, T + 0.045, 0.05, 0.02, 0.02, 0.02, [255, 250, 230], { emissive: 1, dyn: true, pick: st.id + '.light', lod: 1 }, 8);
      d.glows.ring = B(0.07, T + 0.2, -0.04, 0.012, 0.012, 0.012, [80, 200, 120], { emissive: 1, dyn: true, lod: 1 });
    } else if (k === 'wash') {
      B(-0.35, 0.55, 0, 0.7, 1.1, 0.8, [206, 214, 222], { pick: st.id + '.autoclave' }); Cy2(-0.35, 0.6, 0.41, 0.26, 0.26, 0.03, [150, 160, 172], { rot: [90, 0, 0], pick: st.id + '.autoclave', lod: 1 }, 14);
      Cy2(-0.35, 0.98, 0.41, 0.06, 0.06, 0.015, PAL.white, { rot: [90, 0, 0], pick: st.id + '.gauge', lod: 1 }, 10); d.glows.gauge = B(-0.1, 0.98, 0.41, 0.05, 0.05, 0.02, [80, 220, 120], { emissive: 1, dyn: true, lod: 1 });
      d.needles.g = A(C.box(0.004, 0.045, 0.004), [cx - 0.35, 0.98, cz + 0.42], [200, 40, 40], { dyn: true, lod: 1 }); d.needles.g.mesh = needleMesh(0.045);
      B(0.45, 0.85, 0, 0.5, 0.06, 0.5, PAL.bench, { pick: st.id + '.sink' }); B(0.45, 0.84, 0, 0.36, 0.03, 0.36, [70, 80, 92], { pick: st.id + '.sink' }); Cy2(0.45, 0.98, -0.2, 0.012, 0.012, 0.2, PAL.metal, { rot: [90, 0, 0], pick: st.id + '.sink', lod: 1 }, 8);
      B(0.45, 0.15, 0.0, 0.7, 0.3, 0.5, [90, 100, 112]); B(0.0, 0.3, 0.22, 0.16, 0.22, 0.1, [220, 70, 50], { pick: st.id + '.sharps' });
    } else if (k === 'mech') {
      table(T); B(0, T + 0.08, 0, hx * 2 - 0.2, 0.03, 0.08, PAL.metal, { pick: st.id + '.track' }); [[-hx + 0.3], [hx - 0.3]].forEach(function (p) { B(p[0], T + 0.045, 0, 0.06, 0.05, 0.1, [80, 90, 100], { pick: st.id + '.track', lod: 1 }); });
      d.cart = B(-0.5, T + 0.13, 0, 0.1, 0.07, 0.06, acc, { dyn: true, pick: st.id + '.cart' }); B(0, T + 0.14, 0, 0.012, 0.05, 0.012, [30, 34, 40], { dyn: true, lod: 1 }); d.cartFlag = w.items[w.items.length - 1];
      [[hx - 0.55], [hx - 0.35]].forEach(function (p) { B(p[0], T + 0.14, -0.05, 0.02, 0.14, 0.02, [50, 58, 68], { pick: st.id + '.gate', lod: 1 }); B(p[0], T + 0.14, 0.05, 0.02, 0.14, 0.02, [50, 58, 68], { pick: st.id + '.gate', lod: 1 }); B(p[0], T + 0.21, 0, 0.02, 0.02, 0.12, [50, 58, 68], { pick: st.id + '.gate', lod: 1 }); });
      d.glows.gate = B(hx - 0.35, T + 0.16, -0.05, 0.01, 0.01, 0.01, [255, 60, 60], { emissive: 1, dyn: true, lod: 1 });
      B(-hx + 0.5, T + 0.01, 0.15, 0.5, 0.006, 0.03, [240, 236, 210], { pick: st.id + '.ruler', lod: 1 });
    } else if (k === 'elec') {
      table(T); B(-0.65, T + 0.06, -0.1, 0.22, 0.12, 0.16, [60, 70, 82], { pick: st.id + '.supply' }); display(-0.65, T + 0.08, -0.02, 'supply', 'supply', '3.0 V'); Cy2(-0.58, T + 0.13, -0.12, 0.02, 0.02, 0.02, [220, 220, 220], { pick: st.id + '.supply', lod: 1 }, 8);
      meter(-0.15, -0.05, 'A', 'ammeter', acc); meter(0.2, -0.05, 'V', 'voltmeter', acc);
      Cy2(0.6, T + 0.04, -0.1, 0.03, 0.03, 0.16, [220, 190, 120], { rot: [0, 0, 90], pick: st.id + '.resistor', lod: 1 }, 8); B(0.6, T + 0.04, -0.1, 0.02, 0.065, 0.065, [200, 60, 60], { pick: st.id + '.resistor', lod: 1 });
      Cy2(0.0, T + 0.03, 0.22, 0.025, 0.025, 0.5, PAL.metal, { rot: [0, 0, 90], pick: st.id + '.rheostat', lod: 1 }, 8); d.slider = B(0.0, T + 0.07, 0.22, 0.05, 0.05, 0.05, [60, 66, 76], { dyn: true, pick: st.id + '.rheostat', lod: 1 });
      B(0.65, T + 0.02, 0.15, 0.14, 0.04, 0.1, [80, 90, 100], { pick: st.id + '.switch' }); d.needles.sw = A(C.box(0.01, 0.1, 0.01), [cx + 0.65, T + 0.03, cz + 0.15], [220, 200, 120], { dyn: true, pick: st.id + '.switch', lod: 1 }); d.needles.sw.mesh = needleMesh(0.1);
      d.glows.led = B(0.6, T + 0.08, 0.05, 0.03, 0.03, 0.03, [255, 80, 40], { emissive: 0.3, dyn: true, lod: 1 });
    } else if (k === 'optics') {
      table(T); B(0, T + 0.03, 0, hx * 2 - 0.2, 0.02, 0.08, PAL.metal, { pick: st.id + '.bench' });
      B(-hx + 0.35, T + 0.09, 0, 0.16, 0.1, 0.08, [60, 70, 82], { pick: st.id + '.laser' }); Cy2(-hx + 0.44, T + 0.09, 0, 0.012, 0.012, 0.02, [255, 60, 60], { rot: [0, 0, 90], emissive: 1, pick: st.id + '.laser', lod: 1 }, 6);
      d.glows.beam = B(0, T + 0.09, 0, hx * 2 - 0.6, 0.006, 0.006, [255, 60, 60], { emissive: 1, dyn: true, alpha: 0.5, lod: 1 });
      B(-0.2, T + 0.1, 0, 0.06, 0.12, 0.006, [40, 44, 52], { pick: st.id + '.slit', lod: 1 });
      B(hx - 0.3, T + 0.14, 0, 0.3, 0.22, 0.012, PAL.white, { pick: st.id + '.screen' }); for (var si = 0; si < 7; si++) d.stripes.push(B(hx - 0.3, T + 0.14, 0.008, 0.006, 0.2, 0.004, [120, 40, 40], { dyn: true, lod: 1 }));
      Cy2(0.2, T + 0.12, 0.0, 0.06, 0.06, 0.01, [120, 160, 200], { alpha: 0.55, double: true, rot: [90, 0, 0], pick: st.id + '.polar', lod: 1 }, 12); d.polar = B(0.2, T + 0.12, 0.006, 0.11, 0.01, 0.004, [20, 20, 20], { dyn: true, lod: 1 });
    } else if (k === 'thermal') {
      table(T); Cy2(-0.4, T + 0.06, 0, 0.07, 0.07, 0.12, PAL.metal, { pick: st.id + '.calorimeter' }); Cy2(-0.4, T + 0.125, 0, 0.06, 0.06, 0.004, PAL.white, { lod: 1 });
      d.liquids.calo = Cy2(-0.4, T + 0.05, 0, 0.06, 0.06, 0.06, [200, 226, 238], { dyn: true, lod: 1 }, 12);
      Cy2(-0.25, T + 0.14, 0.05, 0.006, 0.006, 0.16, PAL.glass, { alpha: 0.6, double: true, pick: st.id + '.thermometer', lod: 1 }, 6); d.thermo = Cy2(-0.25, T + 0.08, 0.05, 0.004, 0.004, 0.04, [220, 60, 50], { dyn: true, lod: 1 }, 6);
      B(0.3, T + 0.03, 0.0, 0.2, 0.06, 0.2, [70, 80, 90], { pick: st.id + '.heater' }); d.glows.hot = B(0.3, T + 0.065, 0.0, 0.16, 0.006, 0.16, [255, 90, 40], { emissive: 0.2, dyn: true, lod: 1 }); beaker(0.3, 0.0, 'hot', 'heater', [200, 226, 238]);
      B(0.75, T + 0.07, 0.1, 0.008, 0.14, 0.008, PAL.glass, { rot: [0, 0, 20], pick: st.id + '.stirrer', lod: 1 });
    } else if (k === 'modern') {
      table(T); B(-0.6, T + 0.07, 0, 0.18, 0.14, 0.16, [60, 70, 82], { pick: st.id + '.source' }); d.glows.lamp = Cy2(-0.51, T + 0.07, 0, 0.04, 0.02, 0.03, [120, 90, 255], { rot: [0, 0, 90], emissive: 1, dyn: true, pick: st.id + '.source', lod: 1 }, 8);
      Cy2(0.0, T + 0.09, 0, 0.05, 0.05, 0.28, PAL.glass, { alpha: 0.4, double: true, rot: [0, 0, 90], pick: st.id + '.tube', lod: 0 }, 12); B(0.0, T + 0.09, 0, 0.2, 0.03, 0.03, [200, 170, 80], { pick: st.id + '.tube', lod: 1 });
      d.glows.electron = Cy2(0.08, T + 0.09, 0, 0.012, 0.012, 0.012, [120, 200, 255], { emissive: 1, dyn: true, lod: 1 }, 6);
      meter(0.6, -0.08, 'U', 'voltmeter', acc); meter(0.6, 0.18, 'G', 'galvanometer', acc);
    }
  }
  function needleMesh(h) { return C.box(0.006, h, 0.004); }

  /* ---------- 形态同步：物理模型 visual → 网格颜色 / 旋转 / 位置 / 显隐 ---------- */
  function setVisual(w, stId, v) {
    var d = w.dyn[stId]; if (!d || !v) return;
    function col(it, c, a) { if (!it) return; it.color = c; if (a != null) it.alpha = a; }
    function needle(key, frac) { var n = d.needles[key]; if (!n) return; n.rot[2] = -(C.clamp(frac, 0, 1.05) - 0.5) * 120; n.dyn = true; }
    if (v.liquid) col(d.liquids.mix, v.liquid);
    if (v.liquidA) col(d.liquids.A, v.liquidA); if (v.liquidB) col(d.liquids.B, v.liquidB);
    if (v.precip != null && d.precip) d.precip.visible = !!v.precip;
    if (v.gas != null) d.gas.forEach(function (g, i) { g.visible = !!v.gas && (Math.floor(now() / 160 + i) % 3) !== 0; });
    if (v.temp != null) { var hot = C.clamp((v.temp - 20) / 80, 0, 1); col(d.liquids.hot, [200 + 55 * hot, 226 - 120 * hot, 238 - 180 * hot]); if (d.liquids.mix && v.liquid) col(d.liquids.mix, [v.liquid[0] + 40 * hot, v.liquid[1] - 30 * hot, v.liquid[2] - 40 * hot]); }
    if (v.display && d.displays.default) d.displays.default.text = v.display;
    if (v.displays) Object.keys(v.displays).forEach(function (k) { if (d.displays[k]) d.displays[k].text = v.displays[k]; });
    if (v.sash != null && d.sash) { var sh = C.clamp(v.sash, 0.05, 1.0); d.sash.pos[1] = 0.94 + sh / 2; d.sash.mesh = C.box(d.sashW, sh, 0.03); d.sash.dyn = true; if (d.sashBar) d.sashBar.pos[1] = 0.94 + sh + 0.02; }
    if (v.cartS != null && d.cart) { var half = d.st.hx - 0.5; d.cart.pos[0] = d.st.x - half + 2 * half * C.clamp(v.cartS, 0, 1); if (d.cartFlag) d.cartFlag.pos[0] = d.cart.pos[0]; }
    if (v.needleA != null) needle('A', v.needleA); if (v.needleV != null) needle('V', v.needleV); if (v.needleU != null) needle('U', v.needleU); if (v.needleG != null) needle('G', v.needleG); if (v.needleGauge != null) needle('g', v.needleGauge);
    if (v.led != null && d.glows.led) { d.glows.led.emissive = 0.3 + v.led * 1.2; col(d.glows.led, [255, 120 - 60 * v.led, 40]); }
    if (v.glow != null && d.glows.lamp) { col(d.glows.lamp, v.glowColor || [255, 220, 120]); d.glows.lamp.emissive = 0.3 + v.glow * 1.2; if (d.glows.electron) d.glows.electron.emissive = 0.2 + v.glow * 1.3; }
    if (v.lightI != null && d.light) { d.light.emissive = 0.3 + v.lightI * 1.2; if (d.glows.ring) d.glows.ring.emissive = v.clarity >= 0.84 ? 1.3 : 0.25; }
    if (v.airflow != null && d.fan) d.fan.rot[1] = (performance.now() / 8) % 360;
    if (v.stripes != null) { var sp = C.clamp(v.stripes * 4, 0.012, 0.045); d.stripes.forEach(function (s, i) { s.pos[2] = (i - 3) * sp; s.visible = v.stripes > 0; }); }
    if (v.polarAngle != null && d.polar) d.polar.rot[2] = v.polarAngle;
    if (v.temp != null && d.thermo) { var h = 0.02 + 0.12 * C.clamp(v.temp / 100, 0, 1); d.thermo.mesh = C.cylinder(0.004, 0.004, h, 6); d.thermo.pos[1] = TABLE_H + 0.07 + h / 2; d.thermo.dyn = true; }
    if (v.pressure != null && d.needles.g) needle('g', C.clamp(v.pressure, 0, 1.05));
    if (v.colonies != null) d.colonies.forEach(function (c, i) { c.visible = i < v.colonies; if (v.colonyColor) c.color = v.colonyColor; });
    if (v.slider != null && d.slider) d.slider.pos[0] = d.st.x - 0.2 + 0.4 * C.clamp(v.slider, 0, 1);
  }
  function now() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }

  /* ---------- 碰撞：圆形玩家 vs AABB，分轴滑动 ---------- */
  function move(w, p, dx, dz, r) {
    r = r || PLAYER_R; var b = w.bounds, nx = C.clamp(p.x + dx, b.minX + r, b.maxX - r), nz;
    if (!hitAny(w, nx, p.z, r)) p.x = nx;
    nz = C.clamp(p.z + dz, b.minZ + r, b.maxZ - r);
    if (!hitAny(w, p.x, nz, r)) p.z = nz;
    return p;
  }
  function hitAny(w, x, z, r) { for (var i = 0; i < w.colliders.length; i++) { var c = w.colliders[i]; if (x + r > c.min[0] && x - r < c.max[0] && z + r > c.min[2] && z - r < c.max[2]) return true; } return false; }
  function inside(w, x, z, r) { return !hitAny(w, x, z, r == null ? 0.001 : r); }

  return { version: '1.0.0', WALL_H: WALL_H, TABLE_H: TABLE_H, PLAYER_R: PLAYER_R, SUBJECTS: SUBJECTS, build: build, setVisual: setVisual, move: move, hitAny: hitAny, inside: inside };
});
