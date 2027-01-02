(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PhyNewtonTubeModel = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.0.0';
  var EPS = 1e-9;
  var G = 9.8;
  var H = 1.2;
  var RHO0 = 1.2;
  var P0 = 101.3;
  var DEFAULT = { evac: 0, paperMode: 'sheet' };
  var RANGE = { evacMin: 0, evacMax: 100, evacStep: 1 };
  var PAPER_MODES = [
    { id: 'sheet', name: '平展纸片', short: '纸片', m: 0.004, area: 0.02, cd: 1.3, note: '迎风面积大，空气中下落慢' },
    { id: 'ball', name: '揉成纸团', short: '纸团', m: 0.004, area: 0.0012, cd: 0.6, note: '迎风面积小，阻力小，下落明显变快' }
  ];
  var OBJECTS = [
    { id: 'metal', name: '金属片', short: '金属片', m: 0.02, area: 0.0004, cd: 1.1, color: '#cbd5e1', note: '质量大、面积小，空气阻力影响很小' },
    { id: 'feather', name: '羽毛', short: '羽毛', m: 0.0005, area: 0.003, cd: 1.4, color: '#f472b6', note: '质量小、面积大，空气中阻力影响最大' }
  ];

  function num(v, def) {
    if (v == null || v === '') return def;
    var n = Number(v);
    return isFinite(n) ? n : def;
  }
  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }
  function fmt(v, d) {
    if (v == null || !isFinite(v)) return '—';
    return Number(v).toFixed(d == null ? 2 : d);
  }
  function paperById(id) {
    for (var i = 0; i < PAPER_MODES.length; i++) if (PAPER_MODES[i].id === id) return PAPER_MODES[i];
    return null;
  }
  function normalize(st) {
    var s = st || {};
    var evac = Math.round(clamp(num(s.evac, DEFAULT.evac), RANGE.evacMin, RANGE.evacMax));
    var paperMode = paperById(s.paperMode) ? s.paperMode : DEFAULT.paperMode;
    return { evac: evac, paperMode: paperMode };
  }
  function objectsFor(paperMode) {
    var pm = paperById(paperMode) || PAPER_MODES[0];
    return [
      OBJECTS[0],
      OBJECTS[1],
      { id: 'paper', name: pm.name, short: pm.short, m: pm.m, area: pm.area, cd: pm.cd, color: '#60a5fa', note: pm.note, paperMode: pm.id }
    ];
  }
  function xOf(obj, rho, t) {
    if (rho <= EPS) return 0.5 * G * t * t;
    var vt = Math.sqrt(2 * obj.m * G / (rho * obj.cd * obj.area));
    var z = G * t / vt;
    return vt * vt / G * Math.log(Math.cosh(z));
  }
  function solveLanding(obj, rho) {
    if (rho <= EPS) {
      return { vt: Infinity, t: Math.sqrt(2 * H / G), v: Math.sqrt(2 * G * H) };
    }
    var vt = Math.sqrt(2 * obj.m * G / (rho * obj.cd * obj.area));
    var lo = 0, hi = 0.5;
    for (var k = 0; k < 20 && xOf(obj, rho, hi) < H; k++) hi *= 2;
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      if (xOf(obj, rho, mid) < H) lo = mid; else hi = mid;
    }
    var t = (lo + hi) / 2;
    var v = vt * Math.tanh(G * t / vt);
    return { vt: vt, t: t, v: v };
  }
  function calc(st) {
    var s = normalize(st);
    var rho = RHO0 * (1 - s.evac / 100);
    var pressureKPa = P0 * (1 - s.evac / 100);
    var objects = objectsFor(s.paperMode).map(function (o) {
      var r = solveLanding(o, rho);
      return { id: o.id, name: o.name, short: o.short, color: o.color, note: o.note, m: o.m, area: o.area, cd: o.cd, vt: r.vt, t: r.t, v: r.v, landed: false };
    });
    var first = objects[0], slowest = objects[0];
    for (var i = 1; i < objects.length; i++) {
      if (objects[i].t < first.t) first = objects[i];
      if (objects[i].t > slowest.t) slowest = objects[i];
    }
    var spread = slowest.t - first.t;
    var vacuum = s.evac >= 100;
    var nearVacuum = s.evac >= 95;
    var stateLabel = nearVacuum ? '接近真空' : (s.evac > 0 ? '部分抽气' : '空气中');
    var simultaneous = spread <= 0.02;
    var byId = {};
    for (var j = 0; j < objects.length; j++) byId[objects[j].id] = objects[j];
    return {
      evac: s.evac, paperMode: s.paperMode, rho: rho, pressureKPa: pressureKPa,
      objects: objects, metal: byId.metal, feather: byId.feather, paper: byId.paper,
      first: first, slowest: slowest, spread: spread, simultaneous: simultaneous,
      vacuum: vacuum, nearVacuum: nearVacuum, stateLabel: stateLabel,
      paperName: byId.paper.name, paperShort: byId.paper.short,
      h: H, g: G
    };
  }
  function fallAt(st, t, objId) {
    var res = calc(st);
    var obj = null;
    for (var i = 0; i < res.objects.length; i++) if (res.objects[i].id === objId) obj = res.objects[i];
    if (!obj) return null;
    var tt = Math.max(0, Number(t) || 0);
    var landT = obj.t;
    if (tt >= landT) {
      return { id: obj.id, x: H, frac: 1, v: obj.v, landed: true, t: tt, landT: landT };
    }
    var x = Math.min(H, Math.max(0, xOf(obj, res.rho, tt)));
    var v;
    if (res.rho <= EPS) v = G * tt;
    else v = obj.vt * Math.tanh(G * tt / obj.vt);
    return { id: obj.id, x: x, frac: x / H, v: v, landed: false, t: tt, landT: landT };
  }
  function stateText(res) {
    if (!res) return '';
    var base = res.stateLabel + '：p = ' + fmt(res.pressureKPa, 1) + ' kPa，ρ = ' + fmt(res.rho, 2) + ' kg·m⁻³；金属片 ' + fmt(res.metal.t, 2) + ' s、羽毛 ' + fmt(res.feather.t, 2) + ' s、' + res.paperShort + ' ' + fmt(res.paper.t, 2) + ' s';
    if (res.simultaneous) return base + '；三者几乎同时落地（时间差 ' + fmt(res.spread, 3) + ' s）';
    return base + '；' + res.first.name + '先落地，' + res.slowest.name + '最慢（时间差 ' + fmt(res.spread, 2) + ' s）';
  }
  function formulaText(res) {
    if (!res) return '';
    if (res.vacuum) return '接近真空（p ≈ 0）：空气阻力可忽略，a = g = 9.80 m·s⁻²；H = 1.20 m → t = √(2H/g) = ' + fmt(res.metal.t, 2) + ' s，落地速度 v = √(2gH) = ' + fmt(res.metal.v, 2) + ' m/s，与质量、形状无关。';
    if (res.evac === 0) return '空气中有阻力：a = g − (ρC_dA/2m)v²，ρ = 1.20 kg·m⁻³；终末速度 v_t = √(2mg/(ρC_dA))：金属片 ' + fmt(res.metal.vt, 1) + ' m/s、羽毛 ' + fmt(res.feather.vt, 2) + ' m/s、' + res.paperShort + ' ' + fmt(res.paper.vt, 2) + ' m/s，阻力使轻而面积大的物体下落明显变慢。';
    return '抽气 ' + res.evac + '%：ρ = ' + fmt(res.rho, 3) + ' kg·m⁻³，p = ' + fmt(res.pressureKPa, 1) + ' kPa；v_t = √(2mg/(ρC_dA))：金属片 ' + fmt(res.metal.vt, 1) + ' m/s、羽毛 ' + fmt(res.feather.vt, 1) + ' m/s、' + res.paperShort + ' ' + fmt(res.paper.vt, 1) + ' m/s；空气越稀薄，三者落地时间越接近。';
  }
  function conclusionText(res) {
    if (!res) return '';
    var core = '结论：空气中有阻力时，轻而面积大的羽毛、纸片下落明显慢，金属片先落地；把纸片揉成团后迎风面积减小、阻力减小，下落明显变快。抽气越充分，空气越稀薄，轻重物体的下落越接近同时；真空中一切物体自由下落的加速度都为 g，与质量无关。「重的落得快」是空气阻力造成的现象，不是重力规律。';
    var cur;
    if (res.simultaneous) cur = '当前' + res.stateLabel + '（抽气 ' + res.evac + '%）：三物体几乎同时落地，时间差仅 ' + fmt(res.spread, 3) + ' s，加速度均为 g。';
    else if (res.evac === 0) cur = '当前在空气中：' + res.first.name + '先落地，' + res.slowest.name + '最慢，时间差 ' + fmt(res.spread, 2) + ' s。';
    else cur = '当前抽气 ' + res.evac + '%：' + res.first.name + '先落地，' + res.slowest.name + '最慢，时间差缩小到 ' + fmt(res.spread, 2) + ' s。';
    return core + cur;
  }
  function trialOf(st) {
    var r = calc(st);
    return {
      evac: r.evac, paperMode: r.paperMode, paperShort: r.paperShort, paperName: r.paperName,
      pressureKPa: r.pressureKPa, rho: r.rho, stateLabel: r.stateLabel,
      metalT: r.metal.t, featherT: r.feather.t, paperT: r.paper.t,
      first: r.simultaneous ? '几乎同时' : r.first.name, spread: r.spread, simultaneous: r.simultaneous, verdict: stateText(r)
    };
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function csvOf(trials) {
    var lines = ['次数,抽气程度/%,管内压强/kPa,空气密度/(kg·m^-3),金属片时间/s,羽毛时间/s,纸片或纸团时间/s,先落者,说明'];
    var list = Array.isArray(trials) ? trials : [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i] || {};
      lines.push([
        i + 1, t.evac, fmt(t.pressureKPa, 1), fmt(t.rho, 2), fmt(t.metalT, 2), fmt(t.featherT, 2), fmt(t.paperT, 2),
        csvCell(t.first || ''), csvCell(t.verdict || '')
      ].join(','));
    }
    return lines.join('\n');
  }
  function stageTrack(stage) {
    var pad = Math.max(20, Math.min(44, stage.w * 0.08));
    return { x0: stage.x + pad, x1: stage.x + stage.w - pad, y: stage.y + stage.h - 20 };
  }
  function evacFromX(px, x0, x1) {
    if (!(x1 > x0)) return DEFAULT.evac;
    var frac = clamp((px - x0) / (x1 - x0), 0, 1);
    return Math.round(RANGE.evacMin + frac * (RANGE.evacMax - RANGE.evacMin));
  }
  function evacFromStageX(px, stage) {
    var t = stageTrack(stage);
    return evacFromX(px, t.x0, t.x1);
  }
  function layoutFor(W, Ht) {
    var w = Math.max(300, Number(W) || 760);
    var h = Math.max(300, Number(Ht) || 390);
    var narrow = w < 560;
    if (narrow) {
      var sy = 22, sh = Math.min(270, Math.max(244, Math.round(h * 0.52)));
      return {
        w: w, h: h, narrow: true,
        stage: { x: 8, y: sy, w: w - 16, h: sh },
        panel: { x: 8, y: sy + sh + 8, w: w - 16, h: Math.max(150, h - sy - sh - 8) }
      };
    }
    var sw = Math.round(w * 0.57), sx = 10, sy2 = 38, sh2 = h - 52;
    return {
      w: w, h: h, narrow: false,
      stage: { x: sx, y: sy2, w: sw, h: sh2 },
      panel: { x: sx + sw + 10, y: sy2, w: w - sx - sw - 20, h: sh2 }
    };
  }

  return {
    VERSION: VERSION, EPS: EPS, G: G, H: H, RHO0: RHO0, P0: P0, DEFAULT: DEFAULT, RANGE: RANGE,
    PAPER_MODES: PAPER_MODES, OBJECTS: OBJECTS,
    clamp: clamp, num: num, fmt: fmt, paperById: paperById, normalize: normalize, objectsFor: objectsFor,
    calc: calc, fallAt: fallAt, stateText: stateText, formulaText: formulaText, conclusionText: conclusionText,
    trialOf: trialOf, csvOf: csvOf, stageTrack: stageTrack, evacFromX: evacFromX, evacFromStageX: evacFromStageX, layoutFor: layoutFor
  };
});
