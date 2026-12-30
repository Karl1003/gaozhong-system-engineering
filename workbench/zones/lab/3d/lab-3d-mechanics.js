/* zones/lab/3d/lab-3d-mechanics.js — 全真实验室「3D 力学器材视窗」场景与模型（P-316）
 * 九个力学器材：斜面小车 / 打点计时器+纸带 / 弹簧+砝码（胡克定律）/ 单摆 / 自由落体 / 滑动摩擦力 / 平抛运动 / 向心力演示器 / 机械能守恒重物。
 * 只产出 scene items（交 lab-3d-core 绘制）与 compute/readout 数值；不保存任何会话状态（单一事实源是切片 Session）。
 * UMD：浏览器 window.Lab3DMechanics / Node require()。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./lab-3d-core.js'));
  else root.Lab3DMechanics = factory(root.Lab3DCore);
})(typeof window !== 'undefined' ? window : this, function (C) {
  'use strict';

  var G = 9.8, GP = 10, K_SPRING = 20, L_PEND = 0.9, TAPE_T = 0.02;
  function clampn(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  var DEVICES = [
    { id: 'incline', name: '斜面小车', note: '重力沿斜面分力 mg·sinθ 与加速度 a=g·sinθ（摩擦不计）', params: [
      { key: 'theta', label: '倾角 θ', min: 10, max: 40, step: 1, value: 30, unit: '°' }] },
    { id: 'tape', name: '打点计时器 · 纸带', note: '50 Hz 打点，纸带点距按 Δx = v₀T + ½aT² 递增（v₀=0.10 m/s）', params: [
      { key: 'a', label: '加速度 a', min: 0.2, max: 1.5, step: 0.05, value: 0.5, unit: 'm/s²' }] },
    { id: 'spring', name: '弹簧与砝码', note: '胡克定律 F = kx，k = 20 N/m', params: [
      { key: 'x', label: '形变量 x', min: 0, max: 15, step: 0.5, value: 6, unit: 'cm' }] },
    { id: 'pendulum', name: '单摆', note: '摆长 L = 0.90 m，T = 2π√(L/g)', params: [
      { key: 'theta', label: '摆角 θ', min: 2, max: 30, step: 1, value: 12, unit: '°' }] },
    { id: 'freefall', name: '自由落体', note: '释放后 h = ½gt²、v = gt（g = 9.8 m/s²）', params: [
      { key: 't', label: '下落时间 t', min: 0, max: 0.5, step: 0.02, value: 0.24, unit: 's' }] },
    { id: 'friction', name: '滑动摩擦力', note: 'f = μN，N = mg（g = 9.8 m/s²）', params: [
      { key: 'mu', label: '动摩擦因数 μ', min: 0.1, max: 0.6, step: 0.05, value: 0.3, unit: '' },
      { key: 'm', label: '物块质量 m', min: 0.2, max: 1.0, step: 0.1, value: 0.5, unit: 'kg' }] },
    { id: 'projectile', name: '平抛运动', note: '平抛：t = √(2h/g)、x = v₀t、vy = gt（g = 10 m/s²）', params: [
      { key: 'v0', label: '水平初速度 v₀', min: 0.5, max: 2.0, step: 0.1, value: 1.5, unit: 'm/s' },
      { key: 'h', label: '抛出高度 h', min: 0.2, max: 1.8, step: 0.05, value: 0.8, unit: 'm' }] },
    { id: 'centripetal', name: '向心力演示器', note: '向心力 F = mω²r、v = ωr（水平面匀速圆周）', params: [
      { key: 'm', label: '质量 m', min: 0.05, max: 0.2, step: 0.05, value: 0.1, unit: 'kg' },
      { key: 'r', label: '半径 r', min: 0.1, max: 0.3, step: 0.05, value: 0.2, unit: 'm' },
      { key: 'omega', label: '角速度 ω', min: 2, max: 6, step: 1, value: 4, unit: 'rad/s' }] },
    { id: 'energy', name: '机械能守恒（重物下落）', note: 'ΔEp = mgh、ΔEk = ½mv² = mgh(1−f)（g = 9.8 m/s²）', params: [
      { key: 'h', label: '下落高度 h', min: 0.1, max: 0.5, step: 0.05, value: 0.3, unit: 'm' },
      { key: 'm', label: '重物质量 m', min: 0.1, max: 0.5, step: 0.1, value: 0.2, unit: 'kg' },
      { key: 'drag', label: '阻力损失 f', min: 0, max: 0.1, step: 0.02, value: 0, unit: '' }] }
  ];

  function spec(id) { return DEVICES.filter(function (d) { return d.id === id; })[0] || null; }
  function paramSpecs(id) { var d = spec(id); return d ? d.params.map(function (p) { return { key: p.key, label: p.label, min: p.min, max: p.max, step: p.step, value: p.value, unit: p.unit }; }) : []; }
  function defaultParams(id) { var o = {}; paramSpecs(id).forEach(function (p) { o[p.key] = p.value; }); return o; }
  function normParams(id, p) {
    p = p || {}; var o = {};
    paramSpecs(id).forEach(function (s) {
      var v = p[s.key] == null ? s.value : +p[s.key];
      if (!isFinite(v)) v = s.value;
      o[s.key] = clampn(v, s.min, s.max);
    });
    return o;
  }
  function compute(id, params) {
    var p = normParams(id, params);
    if (id === 'incline') { var th = C.rad(p.theta); return { theta: p.theta, F: 0.5 * G * Math.sin(th), a: G * Math.sin(th) }; }
    if (id === 'tape') { return { a: p.a, v4: 0.10 + p.a * 0.08, ds5: p.a * 0.01 }; }
    if (id === 'spring') { var xm = p.x / 100; return { x: p.x, F: K_SPRING * xm }; }
    if (id === 'pendulum') { var T = 2 * Math.PI * Math.sqrt(L_PEND / G); return { theta: p.theta, L: L_PEND, T: T, gFromT: 4 * Math.PI * Math.PI * L_PEND / (T * T) }; }
    if (id === 'freefall') { return { t: p.t, h: 0.5 * G * p.t * p.t, v: G * p.t }; }
    if (id === 'friction') { var N = p.m * G; return { mu: p.mu, m: p.m, N: N, f: p.mu * N }; }
    if (id === 'projectile') { var T = Math.sqrt(2 * p.h / GP); return { t: T, x: p.v0 * T, vy: GP * T, v: Math.sqrt(p.v0 * p.v0 + GP * GP * T * T) }; }
    if (id === 'centripetal') { var F = p.m * p.omega * p.omega * p.r; return { m: p.m, r: p.r, omega: p.omega, F: F, v: p.omega * p.r, a: p.omega * p.omega * p.r }; }
    if (id === 'energy') { var ep = p.m * G * p.h; return { h: p.h, m: p.m, drag: p.drag, deltaEp: ep, deltaEk: ep * (1 - p.drag), v: Math.sqrt(2 * G * p.h * (1 - p.drag)) }; }
    return {};
  }
  function readout(id, params) {
    var c = compute(id, params);
    if (id === 'incline') return [{ label: '沿斜面分力 mg·sinθ（m=0.5 kg）', value: c.F.toFixed(2) + ' N' }, { label: '加速度 a = g·sinθ', value: c.a.toFixed(2) + ' m/s²' }];
    if (id === 'tape') return [{ label: '第 4 点速度 v₄（T=0.02 s）', value: c.v4.toFixed(3) + ' m/s' }, { label: 'n=5 相邻位移差 Δs=aT₀²', value: (c.ds5 * 1000).toFixed(2) + ' mm' }];
    if (id === 'spring') return [{ label: '弹簧弹力 F = kx', value: c.F.toFixed(3) + ' N' }, { label: '形变量 x', value: c.x.toFixed(1) + ' cm' }];
    if (id === 'pendulum') return [{ label: '周期 T = 2π√(L/g)', value: c.T.toFixed(3) + ' s' }, { label: '由 T 反算 g = 4π²L/T²', value: c.gFromT.toFixed(2) + ' m/s²' }];
    if (id === 'freefall') return [{ label: '下落高度 h = ½gt²', value: (c.h * 100).toFixed(1) + ' cm' }, { label: '瞬时速度 v = gt', value: c.v.toFixed(2) + ' m/s' }];
    if (id === 'friction') return [{ label: '正压力 N = mg', value: c.N.toFixed(2) + ' N' }, { label: '滑动摩擦力 f = μN', value: c.f.toFixed(2) + ' N' }];
    if (id === 'projectile') return [{ label: '运动时间 t = √(2h/g)', value: c.t.toFixed(3) + ' s' }, { label: '水平射程 x = v₀t', value: c.x.toFixed(3) + ' m' }, { label: '落地竖直分速度 vy = gt', value: c.vy.toFixed(2) + ' m/s' }];
    if (id === 'centripetal') return [{ label: '向心力 F = mω²r', value: c.F.toFixed(2) + ' N' }, { label: '线速度 v = ωr', value: c.v.toFixed(2) + ' m/s' }, { label: '向心加速度 a = ω²r', value: c.a.toFixed(1) + ' m/s²' }];
    if (id === 'energy') return [{ label: 'ΔEp = mgh', value: c.deltaEp.toFixed(3) + ' J' }, { label: 'ΔEk = mgh(1−f)', value: c.deltaEk.toFixed(3) + ' J' }, { label: '下落速度 v', value: c.v.toFixed(2) + ' m/s' }];
    return [];
  }

  function floor() { return { type: 'box', x: 0, y: -0.03, z: 0, w: 3.4, h: 0.06, d: 2.4, color: '#223243' }; }
  function stand(x) {
    return [
      { type: 'box', x: x, y: 0.03, z: 0, w: 0.5, h: 0.06, d: 0.42, color: '#5d7288' },
      { type: 'box', x: x, y: 0.9, z: 0, w: 0.06, h: 1.74, d: 0.06, color: '#8899aa' }
    ];
  }

  function inclineScene(p) {
    var th = C.rad(p.theta), L = 1.6, H = L * Math.tan(th), d = 0.35, items = [floor()];
    var zs = [-d, d];
    items.push({ type: 'poly', pts: [[-0.8, 0, zs[0]], [0.8, 0, zs[0]], [0.8, H, zs[0]]], color: '#5b6f85' });
    items.push({ type: 'poly', pts: [[-0.8, 0, zs[1]], [0.8, 0, zs[1]], [0.8, H, zs[1]]], color: '#5b6f85' });
    items.push({ type: 'poly', pts: [[-0.8, 0.006, zs[0]], [-0.8, 0.006, zs[1]], [0.8, H + 0.006, zs[1]], [0.8, H + 0.006, zs[0]]], color: '#93aec8' });
    items.push({ type: 'poly', pts: [[0.8, 0, zs[0]], [0.8, H, zs[0]], [0.8, H, zs[1]], [0.8, 0, zs[1]]], color: '#46607a' });
    var s = 1.05;
    var cx = -0.8 + s * Math.cos(th), cy = s * Math.sin(th);
    items.push({ type: 'box', x: cx, y: cy + 0.08, z: 0, w: 0.28, h: 0.14, d: 0.22, rz: p.theta, color: '#e0a04f' });
    return { items: items };
  }
  function tapeScene(p) {
    var items = [floor()];
    items.push({ type: 'box', x: 0, y: 0.02, z: 0, w: 1.9, h: 0.04, d: 0.5, color: '#7f93a8' });
    items.push({ type: 'box', x: -0.62, y: 0.07, z: 0, w: 0.26, h: 0.2, d: 0.3, color: '#c94f4f' });
    items.push({ type: 'box', x: 0.62, y: 0.07, z: 0, w: 0.26, h: 0.12, d: 0.26, color: '#64788d' });
    items.push({ type: 'box', x: 0.02, y: 0.052, z: 0, w: 1.44, h: 0.012, d: 0.14, color: '#f2ead6' });
    var n = 9, x0 = -0.62, scale = 4.5;
    for (var i = 0; i < n; i++) {
      var t = i * TAPE_T;
      var dx = (0.10 * t + 0.5 * p.a * t * t) * scale;
      items.push({ type: 'sphere', x: x0 + dx, y: 0.066, z: 0, r: 0.013, color: '#1a2430' });
    }
    return { items: items };
  }
  function springScene(p) {
    var items = [floor()];
    var st = stand(-0.55); items = items.concat(st);
    items.push({ type: 'box', x: -0.28, y: 1.6, z: 0, w: 0.56, h: 0.05, d: 0.05, color: '#8899aa' });
    var top = 1.57, len = 0.3 + p.x * 0.02, bot = top - len, r = 0.07, turns = 9, seg = 54;
    var pts = [];
    for (var i = 0; i <= seg; i++) {
      var u = i / seg, ang = u * turns * Math.PI * 2;
      pts.push([0 + r * Math.cos(ang), top - len * u, r * Math.sin(ang)]);
    }
    for (var k = 0; k < seg; k++) items.push({ type: 'line', a: pts[k], b: pts[k + 1], color: '#c9d6e3', width: 2.6 });
    items.push({ type: 'box', x: 0, y: bot - 0.1, z: 0, w: 0.2, h: 0.2, d: 0.2, color: '#e0a04f' });
    items.push({ type: 'line', a: [0, bot, 0], b: [0, bot - 0.02, 0], color: '#c9d6e3', width: 2 });
    return { items: items };
  }
  function pendulumScene(p) {
    var items = [floor()];
    items = items.concat(stand(-0.5));
    items.push({ type: 'box', x: -0.25, y: 1.59, z: 0, w: 0.5, h: 0.045, d: 0.045, color: '#8899aa' });
    var th = C.rad(p.theta);
    var bx = L_PEND * Math.sin(th), by = 1.57 - L_PEND * Math.cos(th);
    items.push({ type: 'line', a: [0, 1.57, 0], b: [bx, by, 0], color: '#c9d6e3', width: 2 });
    items.push({ type: 'sphere', x: bx, y: by, z: 0, r: 0.09, color: '#e0a04f' });
    return { items: items };
  }
  function freefallScene(p) {
    var items = [floor()];
    items = items.concat(stand(-0.55));
    items.push({ type: 'box', x: -0.25, y: 1.8, z: 0, w: 0.5, h: 0.045, d: 0.045, color: '#8899aa' });
    items.push({ type: 'box', x: -0.25, y: 0.06, z: 0, w: 0.4, h: 0.02, d: 0.4, color: '#3c5268' });
    var y = Math.max(0.14, 1.78 - 0.5 * G * p.t * p.t);
    items.push({ type: 'sphere', x: 0, y: y, z: 0, r: 0.08, color: '#58a6d6' });
    items.push({ type: 'line', a: [0, 1.78, 0], b: [0, y, 0], color: 'rgba(160,190,220,.5)', width: 1.2 });
    return { items: items };
  }
  function frictionScene(p) {
    var items = [floor()];
    items.push({ type: 'box', x: 0, y: 0.04, z: 0, w: 1.8, h: 0.06, d: 0.7, color: '#7f93a8' });
    items.push({ type: 'box', x: -0.25, y: 0.16, z: 0, w: 0.36, h: 0.18, d: 0.26, color: '#e0a04f' });
    items.push({ type: 'line', a: [0.0, 0.16, 0], b: [0.82, 0.16, 0], color: '#e05a4f', width: 2.6 });
    items.push({ type: 'box', x: 0.86, y: 0.16, z: 0, w: 0.08, h: 0.08, d: 0.08, color: '#e05a4f' });
    return { items: items };
  }
  function projectileScene(p) {
    var T = Math.sqrt(2 * p.h / GP), items = [floor()];
    items.push({ type: 'box', x: -1.45, y: p.h / 2 + 0.03, z: 0, w: 0.5, h: p.h, d: 0.5, color: '#5d7288' });
    var x0 = -1.2, y0 = p.h, xEnd = x0 + p.v0 * T, N = 24, prev = null;
    for (var i = 0; i <= N; i++) {
      var t = T * i / N, x = x0 + p.v0 * t, y = y0 - 0.5 * GP * t * t + 0.04;
      if (prev) items.push({ type: 'line', a: prev, b: [x, y, 0], color: '#58a6d6', width: 2.4 });
      prev = [x, y, 0];
    }
    items.push({ type: 'sphere', x: xEnd, y: 0.1, z: 0, r: 0.09, color: '#e0a04f' });
    items.push({ type: 'line', a: [x0, y0, 0.42], b: [x0, 0.06, 0.42], color: 'rgba(160,190,220,.55)', width: 1.4 });
    items.push({ type: 'sphere', x: x0, y: 0.1, z: 0.42, r: 0.08, color: '#93a8bd' });
    items.push({ type: 'line', a: [x0, 0.02, -0.42], b: [xEnd, 0.02, -0.42], color: '#c9d6e3', width: 2 });
    return { items: items };
  }
  function centripetalScene(p) {
    var items = [floor()];
    items.push({ type: 'box', x: 0, y: 0.08, z: 0, w: 1.8, h: 0.16, d: 1.5, color: '#3c5268' });
    items.push({ type: 'box', x: 0, y: 0.28, z: 0, w: 0.1, h: 0.28, d: 0.1, color: '#8899aa' });
    items.push({ type: 'box', x: 0, y: 0.44, z: 0, w: 1.5, h: 0.03, d: 1.5, color: '#46607a' });
    var R = 0.28 + p.r * 2.2, y = 0.5, seg = 36;
    var prev = [R, y, 0];
    for (var i = 1; i <= seg; i++) {
      var a = i / seg * Math.PI * 2, pt = [R * Math.cos(a), y, R * Math.sin(a)];
      items.push({ type: 'line', a: prev, b: pt, color: '#58a6d6', width: 1.8 });
      prev = pt;
    }
    items.push({ type: 'line', a: [0, y, 0], b: [R, y, 0], color: '#c9d6e3', width: 2 });
    items.push({ type: 'sphere', x: R, y: y, z: 0, r: 0.09, color: '#e0a04f' });
    items.push({ type: 'sphere', x: 0, y: y, z: 0, r: 0.055, color: '#8899aa' });
    return { items: items };
  }
  function energyScene(p) {
    var items = [floor()];
    items = items.concat(stand(-0.75));
    items.push({ type: 'box', x: -0.5, y: 1.74, z: 0, w: 0.56, h: 0.05, d: 0.05, color: '#8899aa' });
    items.push({ type: 'box', x: -0.36, y: 1.66, z: 0, w: 0.26, h: 0.14, d: 0.22, color: '#c94f4f' });
    var top = 1.45, yEnd = Math.max(0.18, top - p.h * 2.6);
    items.push({ type: 'line', a: [0, top + 0.16, 0], b: [0, yEnd + 0.12, 0], color: 'rgba(160,190,220,.55)', width: 1.4 });
    items.push({ type: 'line', a: [-0.06, top + 0.16, 0], b: [-0.06, yEnd + 0.12, 0], color: '#f2ead6', width: 1.6 });
    items.push({ type: 'box', x: 0, y: yEnd, z: 0, w: 0.26, h: 0.24, d: 0.26, color: '#e0a04f' });
    items.push({ type: 'sphere', x: 0, y: top + 0.2, z: 0, r: 0.05, color: '#93a8bd' });
    return { items: items };
  }
  function buildScene(id, params) {
    var p = normParams(id, params);
    if (id === 'incline') return inclineScene(p);
    if (id === 'tape') return tapeScene(p);
    if (id === 'spring') return springScene(p);
    if (id === 'pendulum') return pendulumScene(p);
    if (id === 'freefall') return freefallScene(p);
    if (id === 'friction') return frictionScene(p);
    if (id === 'projectile') return projectileScene(p);
    if (id === 'centripetal') return centripetalScene(p);
    if (id === 'energy') return energyScene(p);
    return { items: [floor()] };
  }

  return {
    DEVICES: DEVICES, spec: spec, paramSpecs: paramSpecs, defaultParams: defaultParams, normParams: normParams,
    compute: compute, readout: readout, buildScene: buildScene,
    G: G, GP: GP, K_SPRING: K_SPRING, L_PEND: L_PEND, TAPE_T: TAPE_T
  };
});