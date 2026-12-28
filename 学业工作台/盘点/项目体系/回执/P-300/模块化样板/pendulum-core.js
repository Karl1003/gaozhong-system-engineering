/* 单摆测重力加速度 · 核心逻辑（无 DOM 依赖）
 * 来源：学业工作台/应用/zones/lab/phy-pendulum.js（calc/thetaNow/tick/finishRun/fitSeries 原样抽离）
 * 口径：小角周期 T₀=2π√(L/g)；非线性修正 factor=1+θ²/16+11θ⁴/3072+173θ⁶/737280；SPEED=8（原实现）
 */
(function (root) {
  'use strict';
  var SPEED = 8, TAU = Math.PI * 2;

  function calc(s) {
    var rad = s.angle * Math.PI / 180;
    var factor = 1 + rad * rad / 16 + 11 * Math.pow(rad, 4) / 3072 + 173 * Math.pow(rad, 6) / 737280;
    s.Tsmall = TAU * Math.sqrt(s.L / s.g);
    s.Ttrue = s.Tsmall * factor;
    s.total = s.n * s.Ttrue;
    s.tMeas = Math.round(s.total * 10) / 10;
    s.Tmeas = s.tMeas / s.n;
    s.gMeas = 4 * Math.PI * Math.PI * s.L / (s.Tmeas * s.Tmeas);
    s.error = (s.gMeas - s.g) / s.g * 100;
    s.smallErr = (factor - 1) * 100;
    return s;
  }

  function createState(over) {
    var s = { L: 1, angle: 4, mass: 50, g: 9.8, n: 30, simT: 0, running: false,
      rows: [], runId: 0, lastRun: null, Tsmall: 0, Ttrue: 0, total: 0,
      tMeas: 0, Tmeas: 0, gMeas: 0, error: 0, smallErr: 0 };
    if (over) for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) s[k] = over[k];
    return calc(s);
  }

  function thetaNow(s) {
    if (!s.running && s.simT === 0) return 0;
    return s.angle * Math.sin(TAU * s.simT / s.Ttrue) * Math.PI / 180;
  }

  function finishRun(s) {
    calc(s);
    s.runId++;
    var row = { id: s.runId, L: s.L, angle: s.angle, mass: s.mass, g: s.g, n: s.n,
      tMeas: s.tMeas, T: s.Tmeas, gMeas: s.gMeas, err: s.error, smallErr: s.smallErr };
    s.rows.push(row); s.lastRun = row;
    return row;
  }

  function step(s, dt) {
    if (!s.running) return false;
    s.simT += dt * SPEED;
    if (s.simT >= s.total) { s.simT = s.total; s.running = false; finishRun(s); return true; }
    return false;
  }

  function start(s) { if (s.running) return; calc(s); s.simT = 0; s.running = true; }

  function reset(s) { s.running = false; s.simT = 0; s.rows = []; s.lastRun = null; s.runId = 0; return s; }

  function fit(rows, g) {
    var ls = rows.map(function (r) { return r.L; });
    var unique = ls.filter(function (v, i, a) { return a.findIndex(function (x) { return Math.abs(x - v) < 0.006; }) === i; });
    if (unique.length < 2) return null;
    var n = rows.length, sx = 0, sy = 0;
    rows.forEach(function (r) { sx += r.L; sy += r.T * r.T; });
    var mx = sx / n, my = sy / n, num = 0, den = 0;
    rows.forEach(function (r) { var y = r.T * r.T; num += (r.L - mx) * (y - my); den += (r.L - mx) * (r.L - mx); });
    if (den < 1e-9) return null;
    var k = num / den, b = my - k * mx, ssr = 0, sst = 0;
    rows.forEach(function (r) { var y = r.T * r.T, pred = k * r.L + b; ssr += (y - pred) * (y - pred); sst += (y - my) * (y - my); });
    var r2 = sst > 1e-12 ? 1 - ssr / sst : 1;
    var gFit = 4 * Math.PI * Math.PI / k;
    return { k: k, b: b, g: gFit, r2: r2, count: rows.length, unique: unique.length, err: g ? (gFit - g) / g * 100 : 0 };
  }

  var api = { SPEED: SPEED, createState: createState, calc: calc, thetaNow: thetaNow,
    start: start, step: step, finishRun: finishRun, reset: reset, fit: fit };
  root.PendulumCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
