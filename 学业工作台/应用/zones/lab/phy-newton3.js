(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PhyNewton3Model = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.0.0';
  var EPS = 1e-9;
  var DEFAULT = { F: 6.0, mode: 'static' };
  var RANGE = { FMin: 0, FMax: 10, FStep: 0.1 };
  var STATES = [
    { id: 'static', name: '静止', a: 0, v: 0, motion: '保持静止' },
    { id: 'uniform', name: '匀速', a: 0, v: 0.6, motion: '整体匀速运动' },
    { id: 'accelerating', name: '加速', a: 2.0, v: 0, motion: '整体向右加速' }
  ];
  var PAIR_ITEMS = [
    { key: 'magnitude', label: '等大', text: 'F_A = F_B' },
    { key: 'direction', label: '反向', text: '方向相反' },
    { key: 'line', label: '共线', text: '同一直线' },
    { key: 'bodies', label: '异体', text: '分别作用 A、B' },
    { key: 'time', label: '同时', text: '同时产生、消失' },
    { key: 'nature', label: '同性质', text: '都是弹力' }
  ];

  function num(v, def) {
    if (v == null || v === '') return def;
    var n = Number(v);
    return isFinite(n) ? n : def;
  }
  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }
  function roundTo(v, step) {
    return Number((Math.round(v / step) * step).toFixed(1));
  }
  function fmt(v, d) {
    if (v == null || !isFinite(v)) return '—';
    return Number(v).toFixed(d == null ? 2 : d);
  }
  function stateById(id) {
    for (var i = 0; i < STATES.length; i++) if (STATES[i].id === id) return STATES[i];
    return null;
  }
  function normalize(st) {
    var s = st || {};
    var F = clamp(num(s.F, DEFAULT.F), RANGE.FMin, RANGE.FMax);
    F = roundTo(F, RANGE.FStep);
    var mode = stateById(s.mode) ? s.mode : DEFAULT.mode;
    return { F: F, mode: mode };
  }
  function calcState(st) {
    var s = normalize(st);
    var stt = stateById(s.mode);
    var F = s.F;
    var zero = F <= EPS;
    var readingA = F;
    var readingB = F;
    return {
      F: F, readingA: readingA, readingB: readingB, diff: Math.abs(readingA - readingB),
      mode: s.mode, state: s.mode, stateLabel: stt.name, a: stt.a, v: stt.v,
      zero: zero, collinear: true, opposite: true, differentBodies: true, simultaneous: true, sameNature: '弹力',
      directionA: '向右', directionB: '向左',
      pairAtoB: '向左', pairBtoA: '向右',
      relation: zero ? '无拉力，两示数同时为 0' : 'A 拉 B 向左，B 拉 A 向右，同一直线'
    };
  }
  function calc(st) {
    return calcState(st);
  }
  function stateText(res) {
    if (!res) return '';
    if (res.zero) return '无拉力 · 两测力计示数同时为 0 N；作用力与反作用力同时消失';
    return res.stateLabel + ' · 两测力计示数相等：F_A = F_B = ' + fmt(res.F, 2) + ' N；A 拉 B 向左、B 拉 A 向右，沿同一直线';
  }
  function formulaText(res) {
    if (!res) return '';
    if (res.zero) return 'F = 0 N：F_A = F_B = 0 N，差值 |F_A − F_B| = 0.00 N；两测力计同时归零，作用力与反作用力同时消失';
    var base = '钩间对拉拉力 F = ' + fmt(res.F, 2) + ' N；两示数 F_A = F_B = ' + fmt(res.F, 2) + ' N，差值 |F_A − F_B| = ' + fmt(res.diff, 2) + ' N；A 拉 B 向左、B 拉 A 向右，等大、反向、共线';
    if (res.mode === 'accelerating') base += '；轻质模型 a = ' + fmt(res.a, 2) + ' m·s⁻²，读数仍相等';
    return base;
  }
  function conclusionText(res) {
    if (!res) return '';
    var core = '结论：两只弹簧测力计挂钩相连对拉时，A 拉 B 与 B 拉 A 总是同时产生、同时消失，大小相等、方向相反、作用在同一直线上，分别作用在两个测力计上，性质相同（都是弹力）；它们是一对作用力与反作用力，不是同一物体上的平衡力。';
    var cur = res.zero
      ? '当前 F = 0 N，两示数同时为 0 N。'
      : ('当前' + res.stateLabel + '（a = ' + fmt(res.a, 2) + ' m·s⁻²）：F_A = F_B = ' + fmt(res.F, 2) + ' N，读数仍相等。');
    return core + cur + '轻质测力计模型忽略测力计质量；实际测力计有质量，极快加速时两示数会有极微小差异，高中阶段按理想轻质测力计处理。';
  }
  function trialOf(st) {
    var r = calcState(st);
    return {
      F: r.F, mode: r.mode, stateLabel: r.stateLabel, a: r.a,
      readingA: r.readingA, readingB: r.readingB, diff: r.diff,
      verdict: stateText(r)
    };
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function csvOf(trials) {
    var lines = ['次数,运动状态,加速度a/(m·s^-2),测力计A示数/N,测力计B示数/N,差值|F_A-F_B|/N,说明'];
    var list = Array.isArray(trials) ? trials : [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i] || {};
      lines.push([
        i + 1,
        csvCell(t.stateLabel || ''),
        fmt(t.a, 2),
        fmt(t.readingA, 2),
        fmt(t.readingB, 2),
        fmt(t.diff, 2),
        csvCell(t.verdict || '')
      ].join(','));
    }
    return lines.join('\n');
  }
  function stageTrack(stage) {
    var pad = Math.max(26, Math.min(56, stage.w * 0.1));
    return { x0: stage.x + pad, x1: stage.x + stage.w - pad };
  }
  function forceFromX(px, x0, x1) {
    if (!(x1 > x0)) return DEFAULT.F;
    var frac = clamp((px - x0) / (x1 - x0), 0, 1);
    var raw = RANGE.FMin + frac * (RANGE.FMax - RANGE.FMin);
    return roundTo(clamp(raw, RANGE.FMin, RANGE.FMax), RANGE.FStep);
  }
  function FfromStageX(px, stage) {
    var t = stageTrack(stage);
    return forceFromX(px, t.x0, t.x1);
  }
  function layoutFor(W, H) {
    var w = Math.max(300, Number(W) || 760);
    var h = Math.max(300, Number(H) || 390);
    var narrow = w < 560;
    if (narrow) {
      var sy = 26, sh = 184, py = sy + sh + 8;
      return {
        w: w, h: h, narrow: true,
        stage: { x: 8, y: sy, w: w - 16, h: sh },
        panel: { x: 8, y: py, w: w - 16, h: Math.max(150, h - py - 10) }
      };
    }
    var sw = Math.round(w * 0.56), sx = 10, sy2 = 38, sh2 = h - 52;
    var px = sx + sw + 10;
    return {
      w: w, h: h, narrow: false,
      stage: { x: sx, y: sy2, w: sw, h: sh2 },
      panel: { x: px, y: sy2, w: w - px - 10, h: sh2 }
    };
  }

  return {
    VERSION: VERSION, EPS: EPS, DEFAULT: DEFAULT, RANGE: RANGE, STATES: STATES, PAIR_ITEMS: PAIR_ITEMS,
    clamp: clamp, num: num, roundTo: roundTo, fmt: fmt, stateById: stateById, normalize: normalize,
    calcState: calcState, calc: calc, stateText: stateText, formulaText: formulaText, conclusionText: conclusionText,
    trialOf: trialOf, csvOf: csvOf, stageTrack: stageTrack, forceFromX: forceFromX, FfromStageX: FfromStageX, layoutFor: layoutFor
  };
});
