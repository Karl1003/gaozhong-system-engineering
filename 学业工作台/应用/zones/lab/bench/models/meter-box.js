
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.135, 0.07, 0.085), FACE = C.box(0.115, 0.004, 0.065), TICK = C.box(0.004, 0.007, 0.001);
  var NEEDLE = C.box(0.0035, 0.052, 0.0015), HUB = C.cylinder(0.008, 0.008, 0.004, 10, true);
  var POST = C.cylinder(0.009, 0.009, 0.018, 8, true), STRIP = C.box(0.07, 0.008, 0.003), FOOT = C.box(0.145, 0.01, 0.095);
  M.add('meterBox', '电流表 / 电压表', '学生用直流电表：电流表必须串联接入电路，电压表并联在待测电阻两端；注意量程、正负接线柱不要接反。', [0.16, 0.14, 0.11], function (d, t) {
    d = d || {}; var out = [], RD0 = window.LabBenchReadout, rawA = Math.max(-62, Math.min(62, d.angle || 0));
    var a = (RD0 && d.angleAt != null ? RD0.tween(d, t, 'angle', rawA, 2, 0.45) : rawA) * Math.PI / 180, k = d.kind === 'V' ? [58, 112, 194] : [196, 62, 52];
    out.push(it(FOOT, [0, 0.008, 0], [48, 54, 60], {}));
    out.push(it(BASE, [0, 0.045, 0], [230, 230, 220], { spec: 0.35 }));
    out.push(it(FACE, [0, 0.083, 0.004], [246, 244, 230], { rot: [-38, 0, 0], spec: 0.4 }));
    for (var i = 0; i < 9; i++) { var an = (-52 + i * 13) * Math.PI / 180; out.push(it(TICK, [Math.sin(an) * 0.043, 0.093 + Math.cos(an) * 0.02, 0.016 + Math.cos(an) * 0.032], [40, 46, 52], { rot: [-38, 0, 0] })); }
    out.push(it(NEEDLE, [-Math.sin(a) * 0.024, 0.093 + Math.cos(a) * 0.022, 0.018], [192, 44, 40], { rot: [-38, 0, -a] }));
    out.push(it(HUB, [0, 0.086, 0.026], [40, 44, 50], { rot: [-38, 0, 0] }));
    out.push(it(STRIP, [0, 0.012, 0.044], k, {}));
    out.push(it(POST, [-0.045, 0.06, 0.05], k, {}));
    out.push(it(POST, [0.0, 0.06, 0.05], [36, 40, 44], {}));
    out.push(it(POST, [0.045, 0.06, 0.05], k, {}));
    return out;
  }, [0, 0.15, 0]);
  var RD = window.LabBenchReadout;
  if (RD) RD.def('meterBox', {
    pos: [0, 0.056, 0.030], tiltX: -38, gap: 0.012, size: 0.0115, maxW: 0.10, align: 'center', halo: 'rgba(8,24,21,0.72)',
    lines: [
      { fn: function (d, t) { return RD.read('meterBox', d, t).text; }, color: function (d, t) { var r = RD.read('meterBox', d, t); return r.state === 'over' || r.state === 'reverse' ? RD.COLORS.warn : (r.state === 'steady' ? RD.COLORS.hi : RD.COLORS.dim); } },
      { fn: function (d) { return RD.meterLabel(d); }, size: 0.0065, maxW: 0.10, color: RD.COLORS.dim },
      { fn: function (d, t) { var r = RD.read('meterBox', d, t); return r.state === 'over' ? '超量程' : (r.state === 'reverse' ? '反接' : '正接'); }, size: 0.0065, maxW: 0.10, color: function (d, t) { var s = RD.state('meterBox', d, t); return s === 'over' || s === 'reverse' ? RD.COLORS.warn : RD.COLORS.dim; } }
    ]
  });
})();
