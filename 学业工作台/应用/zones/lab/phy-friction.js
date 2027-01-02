(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PhyFrictionModel = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.0.0';
  var G = 9.8;
  var EPS = 1e-9;
  var DEFAULT = { m: 2.0, muS: 0.50, muK: 0.35, F: 6.0 };
  var RANGE = {
    mMin: 0.5, mMax: 5.0, mStep: 0.1,
    muSMin: 0.10, muSMax: 0.90, muSStep: 0.01,
    muKMin: 0.05, muKMax: 0.80, muKStep: 0.01,
    FMin: 0, FMax: 25, FStep: 0.1
  };
  var SURFACES = [
    { id: 'wood', name: '木板', muS: 0.50, muK: 0.35 },
    { id: 'rubber', name: '橡胶垫', muS: 0.80, muK: 0.65 },
    { id: 'ice', name: '冰面', muS: 0.12, muK: 0.08 },
    { id: 'steel', name: '钢板', muS: 0.30, muK: 0.22 }
  ];
  var STATE_LABELS = { static: '静止', critical: '临界', kinetic: '滑动' };

  function num(v, def) {
    if (v == null || v === '') return def;
    var n = Number(v);
    return isFinite(n) ? n : def;
  }
  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }
  function roundTo(v, step) {
    var q = Math.round(v / step) * step;
    var dec = step < 0.1 ? 2 : 1;
    return Number(q.toFixed(dec));
  }
  function fmt(v, d) {
    if (v == null || !isFinite(v)) return '—';
    return Number(v).toFixed(d == null ? 2 : d);
  }
  function normalize(st) {
    var s = st || {};
    var m = clamp(num(s.m, DEFAULT.m), RANGE.mMin, RANGE.mMax);
    var muS = clamp(num(s.muS, DEFAULT.muS), RANGE.muSMin, RANGE.muSMax);
    var muK = clamp(num(s.muK, DEFAULT.muK), RANGE.muKMin, RANGE.muKMax);
    var F = clamp(num(s.F, DEFAULT.F), RANGE.FMin, RANGE.FMax);
    m = roundTo(m, RANGE.mStep);
    muS = roundTo(muS, RANGE.muSStep);
    muK = roundTo(muK, RANGE.muKStep);
    if (muK >= muS) muK = roundTo(Math.max(RANGE.muKMin, muS - 0.02), RANGE.muKStep);
    if (muK >= muS) muK = roundTo(muS - RANGE.muKStep, RANGE.muKStep);
    F = roundTo(F, RANGE.FStep);
    return { m: m, muS: muS, muK: muK, F: F };
  }
  function surfaceById(id) {
    for (var i = 0; i < SURFACES.length; i++) if (SURFACES[i].id === id) return SURFACES[i];
    return null;
  }
  function surfaceOf(st) {
    var s = normalize(st);
    for (var i = 0; i < SURFACES.length; i++) {
      var x = SURFACES[i];
      if (Math.abs(x.muS - s.muS) < 1e-9 && Math.abs(x.muK - s.muK) < 1e-9) return x;
    }
    return { id: 'custom', name: '自定义', muS: s.muS, muK: s.muK };
  }
  function stateLabel(state) {
    return STATE_LABELS[state] || '静止';
  }
  function calcState(st) {
    var s = normalize(st);
    var N = s.m * G;
    var fMax = s.muS * N;
    var fK = s.muK * N;
    var state = s.F > fMax + EPS ? 'kinetic' : (Math.abs(s.F - fMax) <= EPS ? 'critical' : 'static');
    var sliding = state === 'kinetic';
    var f = sliding ? fK : (state === 'critical' ? fMax : s.F);
    var net = sliding ? Math.max(0, s.F - fK) : 0;
    var a = net / s.m;
    var ratio = fMax > 0 ? fK / fMax : 0;
    var gap = sliding ? s.F - fMax : fMax - s.F;
    var reachable = fMax <= RANGE.FMax + EPS;
    var yMax = Math.max(12, Math.ceil(Math.min(fMax, RANGE.FMax) * 1.2 / 2) * 2);
    return {
      m: s.m, muS: s.muS, muK: s.muK, F: s.F, g: G,
      N: N, fMax: fMax, fK: fK, f: f, ratio: ratio,
      state: state, stateLabel: stateLabel(state), sliding: sliding,
      atMax: state !== 'static', net: net, a: a, gap: gap,
      reachable: reachable, yMax: yMax, surface: surfaceOf(s)
    };
  }
  function frictionAt(F, st) {
    var s = normalize(st || {});
    s.F = clamp(num(F, 0), RANGE.FMin, RANGE.FMax);
    return calcState(s).f;
  }
  function stateText(res) {
    if (!res) return '';
    if (res.state === 'static') {
      return '静止 · 静摩擦力与拉力平衡：f = F = ' + fmt(res.f, 2) + ' N';
    }
    if (res.state === 'critical') {
      return '临界 · 拉力达到最大静摩擦：f_max = μ_s N = ' + fmt(res.fMax, 2) + ' N，物块即将滑动';
    }
    return '滑动 · 滑动摩擦力 f_k = μ_k N = ' + fmt(res.fK, 2) + ' N，a = (F − f_k) / m = ' + fmt(res.a, 2) + ' m·s⁻²';
  }
  function formulaText(res) {
    if (!res) return '';
    var base = 'N = mg = ' + fmt(res.m, 1) + ' × 9.8 = ' + fmt(res.N, 2) + ' N；f_max = μ_s N = ' + fmt(res.muS, 2) + ' × ' + fmt(res.N, 2) + ' = ' + fmt(res.fMax, 2) + ' N；f_k = μ_k N = ' + fmt(res.muK, 2) + ' × ' + fmt(res.N, 2) + ' = ' + fmt(res.fK, 2) + ' N';
    if (!res.reachable) base += '（f_max 超出 25 N 拉力范围，物块在量程内保持静止）';
    return base;
  }
  function conclusionText(res) {
    if (!res) return '';
    var now = res.state === 'static'
      ? ('当前 F = ' + fmt(res.F, 2) + ' N < f_max，物块静止，f = F = ' + fmt(res.f, 2) + ' N')
      : (res.state === 'critical'
        ? ('当前 F = f_max = ' + fmt(res.fMax, 2) + ' N，达到最大静摩擦、即将滑动')
        : ('当前 F = ' + fmt(res.F, 2) + ' N > f_max，物块滑动，f = f_k = ' + fmt(res.fK, 2) + ' N、a = ' + fmt(res.a, 2) + ' m·s⁻²'));
    var note = res.reachable ? '' : ('注意：当前 f_max = ' + fmt(res.fMax, 2) + ' N 超过 25 N 拉力范围，0–25 N 内物块始终静止。');
    return '结论：物块滑动前，静摩擦力随拉力增大而增大，且 f_s = F；当拉力达到最大静摩擦 f_max = μ_s N = ' + fmt(res.fMax, 2) + ' N 后物块开始滑动，此后滑动摩擦力 f_k = μ_k N = ' + fmt(res.fK, 2) + ' N 保持不变，略小于最大静摩擦（f_k / f_max = μ_k / μ_s = ' + fmt(res.ratio, 2) + '）。' + now + '。' + note;
  }
  function trialOf(st) {
    var r = calcState(st);
    return {
      m: r.m, muS: r.muS, muK: r.muK, F: r.F, N: r.N,
      fMax: r.fMax, fK: r.fK, f: r.f, a: r.a,
      state: r.state, stateLabel: r.stateLabel,
      surface: r.surface.name, verdict: stateText(r)
    };
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function csvOf(trials) {
    var lines = ['次数,拉力F/N,正压力N/N,最大静摩擦f_max/N,滑动摩擦f_k/N,摩擦力f/N,状态,加速度a/(m·s^-2),说明'];
    var list = Array.isArray(trials) ? trials : [];
    for (var i = 0; i < list.length; i++) {
      var t = list[i] || {};
      lines.push([
        i + 1,
        fmt(t.F, 2), fmt(t.N, 2), fmt(t.fMax, 2), fmt(t.fK, 2), fmt(t.f, 2),
        csvCell(t.stateLabel || stateLabel(t.state)),
        fmt(t.a, 2),
        csvCell(t.verdict || '')
      ].join(','));
    }
    return lines.join('\n');
  }
  function theoryCurve(st) {
    var r = calcState(st);
    if (!r.reachable) {
      return {
        fMax: r.fMax, fK: r.fK, FMax: RANGE.FMax, reachable: false,
        segments: [
          { kind: 'static', points: [{ x: 0, y: 0 }, { x: RANGE.FMax, y: RANGE.FMax }] }
        ]
      };
    }
    return {
      fMax: r.fMax, fK: r.fK, FMax: RANGE.FMax, reachable: true,
      segments: [
        { kind: 'static', points: [{ x: 0, y: 0 }, { x: r.fMax, y: r.fMax }] },
        { kind: 'drop', points: [{ x: r.fMax, y: r.fMax }, { x: r.fMax, y: r.fK }] },
        { kind: 'kinetic', points: [{ x: r.fMax, y: r.fK }, { x: RANGE.FMax, y: r.fK }] }
      ]
    };
  }
  function graphBox(Gr, narrow) {
    var padL = narrow ? 36 : 44, padR = narrow ? 10 : 14, padT = narrow ? 26 : 30, padB = narrow ? 28 : 30;
    return {
      x0: Gr.x + padL, x1: Gr.x + Gr.w - padR,
      y0: Gr.y + padT, y1: Gr.y + Gr.h - padB
    };
  }
  function FfromGraphX(cv, px, box) {
    if (!box || !(box.x1 > box.x0)) return DEFAULT.F;
    var frac = clamp((px - box.x0) / (box.x1 - box.x0), 0, 1);
    var raw = RANGE.FMin + frac * (RANGE.FMax - RANGE.FMin);
    return roundTo(clamp(raw, RANGE.FMin, RANGE.FMax), RANGE.FStep);
  }
  function layoutFor(W, H) {
    var w = Math.max(300, Number(W) || 760);
    var h = Math.max(300, Number(H) || 390);
    var narrow = w < 560;
    if (narrow) {
      var sy = 28, sh = 190, gy = sy + sh + 8;
      return {
        w: w, h: h, narrow: true,
        stage: { x: 8, y: sy, w: w - 16, h: sh },
        graph: { x: 8, y: gy, w: w - 16, h: Math.max(130, h - gy - 10) }
      };
    }
    var sw = Math.round(w * 0.5), sx = 10, sy2 = 38, sh2 = h - 52;
    var gx = sx + sw + 10;
    return {
      w: w, h: h, narrow: false,
      stage: { x: sx, y: sy2, w: sw, h: sh2 },
      graph: { x: gx, y: sy2, w: w - gx - 10, h: sh2 }
    };
  }

  return {
    VERSION: VERSION, G: G, DEFAULT: DEFAULT, RANGE: RANGE, SURFACES: SURFACES, STATE_LABELS: STATE_LABELS,
    clamp: clamp, num: num, roundTo: roundTo, fmt: fmt, normalize: normalize,
    surfaceById: surfaceById, surfaceOf: surfaceOf, stateLabel: stateLabel,
    calcState: calcState, calc: calcState, frictionAt: frictionAt,
    stateText: stateText, formulaText: formulaText, conclusionText: conclusionText,
    trialOf: trialOf, csvOf: csvOf, theoryCurve: theoryCurve,
    graphBox: graphBox, FfromGraphX: FfromGraphX, layoutFor: layoutFor
  };
});
