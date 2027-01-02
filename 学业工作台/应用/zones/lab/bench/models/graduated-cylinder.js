(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, RD = window.LabBenchReadout, it = M.it;
  var SPEC = {
    100: { H: 0.252, r: 0.021, baseR: 0.033, baseH: 0.012, tick0: 0.022, span: 0.200, step: 10, longEvery: 20, labels: [20, 40, 60, 80, 100], labelSize: 0.009, maxW: 0.03, screenY: 0.262, screenSize: 0.014, screenMaxW: 0.07, gap: 0.014, tickW: 0.010, tickX: -0.0055, labelX: 0.0005 },
    10: { H: 0.170, r: 0.012, baseR: 0.022, baseH: 0.008, tick0: 0.014, span: 0.120, step: 0.5, longEvery: 1, labels: [2, 4, 6, 8, 10], labelSize: 0.0075, maxW: 0.024, screenY: 0.180, screenSize: 0.011, screenMaxW: 0.055, gap: 0.011, tickW: 0.007, tickX: -0.0035, labelX: 0.0002 }
  };
  function specOf(d) { return d && d.capacityMl === 10 ? SPEC[10] : SPEC[100]; }
  function liquidTint(c, k) { return [Math.min(255, Math.max(0, Math.round(c[0] + k))), Math.min(255, Math.max(0, Math.round(c[1] + k))), Math.min(255, Math.max(0, Math.round(c[2] + k)))]; }
  M.add('graduatedCylinder', '量筒', '量筒：100 mL 量筒分度 1 mL、估读到 0.1 mL；10 mL 量筒分度 0.1 mL。读数时视线与凹液面最低处相平：俯视读数偏大，仰视读数偏小；量筒不能加热，也不能作反应容器。', [0.075, 0.27, 0.075], function (d, t) {
    d = d || {};
    var sp = specOf(d), cap = sp === SPEC[10] ? 10 : 100, out = [];
    var vol = Math.max(0, Math.min(cap, Number(d.volumeMl) || 0));
    var vt = RD ? RD.tween(d, t, 'volume', vol, 1, 0.6) : vol;
    if (vt == null) vt = vol;
    var r = sp.r, H = sp.H, baseH = sp.baseH;
    out.push(it(C.cylinder(sp.baseR, r * 1.04, baseH, 18, true), [0, baseH / 2, 0], [176, 212, 226], { alpha: 0.44, double: true, spec: 0.6 }));
    out.push(it(C.cylinder(r, r, H - baseH, 18, false), [0, baseH + (H - baseH) / 2, 0], [192, 224, 236], { alpha: 0.2, double: true, spec: 0.85 }));
    out.push(it(C.cylinder(r + 0.0015, r + 0.0015, 0.004, 18, false), [0, H - 0.002, 0], [214, 236, 242], { alpha: 0.52, double: true }));
    out.push(it(C.box(r * 0.6, 0.004, 0.008), [r * 0.96, H - 0.001, 0], [206, 230, 238], { alpha: 0.55, double: true }));
    var innerR = r * 0.88;
    if (vt > 0.0005) {
      var lc = M.fade(d, t, 'liquid', [206, 228, 238], 1.0);
      var liqBottom = baseH + 0.002;
      var top = Math.min(H - 0.008, sp.tick0 + vt / cap * sp.span);
      var lh = Math.max(0.003, top - liqBottom);
      out.push(it(C.cylinder(innerR, innerR, lh, 16, true), [0, liqBottom + lh / 2, 0], lc, { alpha: 0.62, double: true, spec: 0.45 }));
      out.push(it(C.cylinder(innerR * 0.99, innerR * 0.99, 0.0022, 16, true), [0, liqBottom + lh - 0.0011, 0], liquidTint(lc, 24), { alpha: 0.55, double: true, spec: 0.5 }));
      out.push(it(C.cylinder(innerR * 0.56, innerR * 0.56, 0.0016, 14, true), [0, liqBottom + lh - 0.002, 0], liquidTint(lc, -12), { alpha: 0.72, double: true }));
    }
    var tickN = Math.round(cap / sp.step), shortMesh = C.box(sp.tickW * 0.55, 0.0009, 0.0012), longMesh = C.box(sp.tickW, 0.0012, 0.0014);
    for (var i = 1; i <= tickN; i++) {
      var val = i * sp.step, major = Math.abs(val / sp.longEvery - Math.round(val / sp.longEvery)) < 1e-6;
      var ty = sp.tick0 + val / cap * sp.span;
      out.push(it(major ? longMesh : shortMesh, [sp.tickX + (major ? 0 : sp.tickW * 0.12), ty, r + 0.0008], [38, 66, 88], { alpha: 0.84, double: true }));
    }
    return out;
  }, [0, 0.285, 0]);
  if (RD) {
    M.get('graduatedCylinder').screen = function (d, t) {
      d = d || {};
      var sp = specOf(d), cap = sp === SPEC[10] ? 10 : 100, rd = RD.read('graduatedCylinder', d, t);
      var textCol = rd.state === 'steady' ? [18, 72, 92] : (rd.state === 'off' ? [72, 92, 98] : (rd.state === 'tweening' ? [72, 92, 98] : [164, 88, 16]));
      var pos = [0, sp.screenY, 0], out = [];
      var lines = [
        { text: rd.text, size: sp.screenSize, maxW: sp.screenMaxW, color: textCol },
        { text: cap + ' mL 量筒 · 分度 ' + (cap === 10 ? '0.1' : '1') + ' mL', size: cap === 10 ? 0.006 : 0.0065, maxW: sp.screenMaxW, color: [62, 84, 94] },
        { text: rd.state === 'biased' ? (rd.parallax === 'down' ? '俯视：读数偏大' : '仰视：读数偏小') : (rd.state === 'over' ? '超量程：换大量筒' : (rd.state === 'off' ? '待倒入液体' : (rd.state === 'tweening' ? '液面变化中' : '平视读数'))), size: cap === 10 ? 0.006 : 0.0065, maxW: sp.screenMaxW, color: rd.state === 'steady' ? [62, 84, 94] : (rd.state === 'biased' || rd.state === 'over' ? [164, 88, 16] : [80, 96, 100]) }
      ];
      for (var i = 0; i < lines.length; i++) out.push({ pos: [pos[0], pos[1] + i * sp.gap, pos[2]], size: lines[i].size, maxW: lines[i].maxW, text: lines[i].text, color: lines[i].color, align: 'center', glow: false, halo: 'rgba(248,251,252,0.95)' });
      var ticks = RD.ticks({
        values: sp.labels, size: sp.labelSize, maxW: sp.maxW, align: 'left', color: [34, 60, 80], halo: 'rgba(246,250,252,0.92)',
        posOf: function (v) { return [sp.labelX, sp.tick0 + v / cap * sp.span, r0(sp) + 0.0012]; }
      });
      return out.concat(ticks);
    };
  }
  function r0(sp) { return sp.r; }
})();
