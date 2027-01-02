(function (root) {
  'use strict';
  var M = root.LabBenchModels;
  if (!M) throw new Error('LabBenchReadout: load bench-models.js first');
  var RD = { VERSION: '1.0.0' };
  var COLORS = { hi: [128, 255, 188], dim: [98, 134, 120], warn: [255, 196, 112], bad: [255, 120, 104], off: [86, 110, 100] };
  RD.COLORS = COLORS;

  function unitTail(unit) {
    if (!unit) return '';
    return /^(℃|%|°)$/.test(unit) ? unit : ' ' + unit;
  }
  RD.fmt = function (v, dec, unit, opt) {
    opt = opt || {};
    if (v == null || v === '' || !isFinite(Number(v))) return (opt.empty != null ? String(opt.empty) : '--') + unitTail(unit);
    var n = Number(v), s = dec == null ? String(n) : n.toFixed(dec);
    return s + unitTail(unit);
  };
  RD.time = function (sec) {
    var s = Number(sec);
    if (!isFinite(s) || s < 0) s = 0;
    var tenths = Math.round(s * 10);
    if (tenths > 59999) tenths = 59999;
    var m = Math.floor(tenths / 600), r = tenths % 600;
    var ss = Math.floor(r / 10), dd = r % 10;
    return (m < 10 ? '0' + m : String(m)) + ':' + (ss < 10 ? '0' + ss : String(ss)) + '.' + dd;
  };
  RD.tween = function (d, t, key, target, dec, defDur) {
    if (target == null || !isFinite(Number(target))) return null;
    target = Number(target);
    var at = d && d[key + 'At'];
    if (at == null) return target;
    var from = d && d[key + 'From'] != null && isFinite(Number(d[key + 'From'])) ? Number(d[key + 'From']) : target;
    var dur = Number(d && d[key + 'Dur']) || defDur || 1;
    var p = M.ease(M.prog(d, t, key, dur));
    var v = from + (target - from) * p;
    var q = dec == null ? 0 : Math.pow(10, dec);
    var thr = 0.5 / (q || 1);
    if (p >= 1 || Math.abs(target - v) < thr) return target;
    return dec == null ? v : Math.round(v * q) / q;
  };
  RD.text = function (d, t, line) {
    d = d || {}; line = line || {};
    if (typeof line.fn === 'function') {
      var s = line.fn(d, t);
      return s == null ? '' : String(s);
    }
    if (typeof line.when === 'function' && !line.when(d, t)) return '';
    var raw = d[line.key];
    if (raw == null || raw === '' || !isFinite(Number(raw))) {
      var em = line.empty != null ? line.empty : '--';
      var pre = typeof line.prefix === 'function' ? line.prefix(d, t) : (line.prefix || '');
      return pre + String(em) + unitTail(line.unit);
    }
    var target = Number(raw);
    if (line.scale != null) target *= Number(line.scale);
    var v = RD.tween(d, t, line.key, target, line.dec == null ? null : line.dec, line.tweenDur || line.dur);
    var pre2 = typeof line.prefix === 'function' ? line.prefix(d, t) : (line.prefix || '');
    return pre2 + RD.fmt(v, line.dec == null ? null : line.dec, line.unit) + (line.suffix || '');
  };
  function pickColor(c, d, t, fallback) {
    if (typeof c === 'function') c = c(d, t);
    if (c && !Array.isArray(c) && typeof c === 'object') {
      var k = typeof c.when === 'function' ? (c.when(d, t) ? 'on' : 'off') : 'on';
      c = c[k] || c.on || c.off;
    }
    return Array.isArray(c) ? c : fallback;
  }
  RD.def = function (modelId, spec) {
    if (!M.get(modelId)) throw new Error('LabBenchReadout.def: unknown model ' + modelId);
    spec = spec || {};
    M.screen(modelId, function (d, t) {
      d = d || {};
      var pos = typeof spec.pos === 'function' ? spec.pos(d, t) : (spec.pos || [0, 0.1, 0]);
      var gap = spec.gap == null ? 0.014 : spec.gap, out = [];
      var lines = spec.lines || [];
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i] || {};
        if (typeof ln.when === 'function' && !ln.when(d, t)) continue;
        var txt = RD.text(d, t, ln);
        if (txt === '') continue;
        out.push({
          pos: [pos[0], pos[1] + i * gap, pos[2]],
          size: ln.size != null ? ln.size : (spec.size == null ? 0.014 : spec.size),
          maxW: ln.maxW != null ? ln.maxW : (spec.maxW == null ? 0.07 : spec.maxW),
          text: txt,
          color: pickColor(ln.color != null ? ln.color : spec.color, d, t, COLORS.hi),
          align: ln.align || spec.align || 'center',
          glow: ln.glow != null ? ln.glow : spec.glow !== false,
          halo: ln.halo != null ? ln.halo : spec.halo,
          tiltX: ln.tiltX != null ? ln.tiltX : spec.tiltX
        });
      }
      return out;
    });
    return M.get(modelId);
  };
  RD.ticks = function (spec) {
    spec = spec || {};
    var vals = spec.values || [], out = [];
    for (var i = 0; i < vals.length; i++) {
      var v = vals[i];
      out.push({
        pos: spec.posOf(v),
        size: spec.size || 0.01,
        maxW: spec.maxW || 0.03,
        text: String(v),
        color: spec.color || COLORS.dim,
        align: spec.align || 'center',
        glow: spec.glow === true,
        halo: spec.halo != null ? spec.halo : 'rgba(246,250,250,0.92)',
        tick: true
      });
    }
    return out;
  };
  function active(d, t, key) {
    if (d[key + 'At'] == null) return false;
    var dur = Number(d[key + 'Dur']) || 1;
    return M.prog(d, t, key, dur) < 1;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function numText(v) {
    if (!isFinite(Number(v))) return '--';
    var s = String(Math.round(Number(v) * 1000) / 1000);
    return s;
  }
  function readGraduated(d, t) {
    d = d || {};
    var cap = d.capacityMl === 10 ? 10 : 100;
    var vol = Math.max(0, Number(d.volumeMl) || 0);
    var parallax = d.parallax === 'down' || d.parallax === 'up' ? d.parallax : 'level';
    var maxBias = cap === 10 ? 0.1 : 0.8;
    var biasTarget = d.biasMl != null && isFinite(Number(d.biasMl)) ? Number(d.biasMl) : (parallax === 'down' ? maxBias : (parallax === 'up' ? -maxBias : 0));
    var tweening = active(d, t, 'volume') || active(d, t, 'bias');
    var vt = RD.tween(d, t, 'volume', vol, 1, 0.6);
    var bt = RD.tween(d, t, 'bias', biasTarget, 1, 0.3);
    if (vt == null) vt = vol;
    if (bt == null) bt = biasTarget;
    var over = vol > cap + 1e-9 || vt > cap + 1e-9;
    var raw = Math.max(0, Math.min(cap, vt + bt));
    var state = tweening ? 'tweening' : (over ? 'over' : (vol <= 0.0001 && vt <= 0.0001 ? 'off' : (parallax !== 'level' ? 'biased' : 'steady')));
    var dec = 1;
    return { value: raw, text: RD.fmt(raw, dec, 'mL'), unit: 'mL', dec: dec, valid: state === 'steady', state: state, capacityMl: cap, parallax: parallax, volumeMl: vt };
  }
  function readStopwatch(d, t) {
    d = d || {};
    var sec = Math.max(0, Number(d.seconds) || 0);
    var v = d.secondsAt != null ? RD.tween(d, t, 'seconds', sec, 1, 0.1) : sec;
    if (v == null) v = sec;
    var running = !!d.running;
    var tweening = active(d, t, 'seconds');
    var state = tweening || running ? 'tweening' : (v <= 0.0001 ? 'off' : 'steady');
    return { value: v, text: RD.time(v), unit: '', dec: 1, valid: state === 'steady', state: state, running: running };
  }
  function readGalvanometer(d, t) {
    d = d || {};
    var target = Number(d.needle) || 0;
    var v = d.needleAt != null ? RD.tween(d, t, 'needle', target, 0, 1.35) : target;
    if (v == null) v = target;
    var tweening = active(d, t, 'needle');
    var zero = Math.abs(v) < 0.5;
    var state = tweening ? 'tweening' : (zero ? 'off' : 'steady');
    var txt = zero ? '不偏转 0°' : (v > 0 ? '右偏 ' : '左偏 ') + Math.round(Math.abs(v)) + '°';
    return { value: v, text: txt, unit: '°', dec: 0, valid: state === 'steady', state: state, needle: v };
  }
  function meterSpec(d) {
    d = d || {};
    var kind = d.kind === 'V' ? 'V' : 'A';
    var range = d.range != null && isFinite(Number(d.range)) ? Number(d.range) : (kind === 'V' ? 3 : 0.6);
    var dec = kind === 'V' ? (range >= 10 ? 1 : 2) : 2;
    var div = kind === 'V' ? (range >= 10 ? 0.5 : 0.1) : (range >= 3 ? 0.1 : 0.02);
    return { kind: kind, range: range, dec: dec, div: div };
  }
  function readMeter(d, t) {
    d = d || {};
    var ms = meterSpec(d), full = 60;
    var target = clamp(Number(d.angle) || 0, -62, 62);
    var angle = d.angleAt != null ? RD.tween(d, t, 'angle', target, 2, 0.45) : target;
    if (angle == null) angle = target;
    var over = Math.abs(angle) >= full - 0.2;
    var reverse = angle < -0.005;
    var value;
    if (d.reading != null && isFinite(Number(d.reading))) value = Number(d.reading);
    else if (ms.kind === 'V' && d.voltage != null && isFinite(Number(d.voltage))) value = Number(d.voltage);
    else value = angle / full * ms.range;
    if (over) value = (angle < 0 ? -1 : 1) * ms.range;
    if (Math.abs(value) > ms.range) value = (value < 0 ? -1 : 1) * ms.range;
    var tweening = active(d, t, 'angle');
    var state = tweening ? 'tweening' : (over ? 'over' : (reverse ? 'reverse' : (Math.abs(angle) < 0.005 ? 'off' : 'steady')));
    return {
      value: value, text: RD.fmt(value, ms.dec, ms.kind), unit: ms.kind, dec: ms.dec, valid: state === 'steady', state: state,
      kind: ms.kind, range: ms.range, div: ms.div, angle: angle, over: over, reverse: reverse
    };
  }
  RD.read = function (modelId, d, t) {
    if (modelId === 'graduatedCylinder') return readGraduated(d, t);
    if (modelId === 'stopwatch') return readStopwatch(d, t);
    if (modelId === 'galvanometer') return readGalvanometer(d, t);
    if (modelId === 'meterBox') return readMeter(d, t);
    return { value: null, text: '--', unit: '', dec: null, valid: false, state: 'off' };
  };
  RD.state = function (modelId, d, t) { return RD.read(modelId, d, t).state; };
  RD.meterLabel = function (d) {
    var ms = meterSpec(d);
    return '量程 ' + numText(ms.range) + ' ' + ms.kind + ' · 分度 ' + numText(ms.div) + ' ' + ms.kind;
  };
  root.LabBenchReadout = RD;
})(typeof window !== 'undefined' ? window : globalThis);
