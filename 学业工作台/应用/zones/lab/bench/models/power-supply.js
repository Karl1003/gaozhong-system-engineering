
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var CASE = C.box(0.235, 0.095, 0.18), TOPBEV = C.box(0.225, 0.012, 0.17);
  var SCREEN = C.box(0.092, 0.052, 0.004), GLOW = C.box(0.082, 0.044, 0.002);
  var KNOB = C.cylinder(0.022, 0.026, 0.02, 14, true), KNOBMARK = C.box(0.004, 0.022, 0.004);
  var JACK = C.cylinder(0.011, 0.011, 0.02, 10, true), JIN = C.cylinder(0.005, 0.005, 0.022, 8, true);
  var SWITCH = C.box(0.03, 0.022, 0.016), LED = C.sphere(0.0075, 8, 5), VENT = C.box(0.05, 0.002, 0.006);
  M.add('powerSupply', '直流低压电源', '学生直流电源：接线柱红正黑负，旋钮调压（2–3 V 用于电镀）。通电前先检查电路，先接线后合开关，实验结束先断电源。', [0.27, 0.16, 0.2], function (d) {
    d = d || {}; var out = [], on = !!d.on;
    out.push(it(CASE, [0, 0.056, 0], [204, 210, 212], { spec: 0.35 }));
    out.push(it(TOPBEV, [0, 0.108, 0], [190, 198, 202], { spec: 0.35 }));
    for (var i = 0; i < 4; i++) out.push(it(VENT, [-0.06 + i * 0.04, 0.115, -0.03], [110, 118, 122], {}));
    out.push(it(SCREEN, [-0.062, 0.074, 0.091], [18, 28, 34], {}));
    out.push(it(GLOW, [-0.062, 0.074, 0.094], on ? [34, 132, 100] : [24, 46, 46], { emissive: on ? 1.15 : 0.5 }));
    out.push(it(KNOB, [0.035, 0.07, 0.095], [48, 54, 60], { rot: [90, 0, 0], spec: 0.4 }));
    out.push(it(KNOBMARK, [0.035, 0.082, 0.106], [236, 236, 230], {}));
    out.push(it(JACK, [-0.075, 0.042, 0.095], [186, 48, 42], { rot: [90, 0, 0] }));
    out.push(it(JACK, [-0.025, 0.042, 0.095], [30, 34, 38], { rot: [90, 0, 0] }));
    out.push(it(JIN, [-0.075, 0.042, 0.107], [226, 190, 72], { rot: [90, 0, 0], spec: 0.8 }));
    out.push(it(JIN, [-0.025, 0.042, 0.107], [226, 190, 72], { rot: [90, 0, 0], spec: 0.8 }));
    out.push(it(SWITCH, [0.075, 0.066, 0.094], [42, 48, 54], {}));
    out.push(it(SWITCH, [0.075, 0.066 + (on ? 0.012 : -0.004), 0.103], [196, 60, 50], {}));
    out.push(it(LED, [0.105, 0.085, 0.091], on ? [255, 84, 60] : [92, 48, 44], { emissive: on ? 1.6 : 0.4 }));
    return out;
  }, [0, 0.19, 0]);
  M.screen('powerSupply', function (d, t) {
    d = d || {};
    var on = !!d.on, v = d.voltage == null ? 2.5 : Number(d.voltage), want = d.current == null ? 0.18 : Number(d.current);
    var cur = 0;
    if (on) {
      var p = M.ease(M.prog(d, t, 'on', 1.15));
      cur = want * p;
    }
    var dim = [116, 168, 152], hi = [152, 255, 202];
    return [
      { pos: [-0.062, 0.0845, 0.0946], size: 0.0135, maxW: 0.076, text: on ? v.toFixed(2) + ' V' : '-- V', color: on ? hi : dim, align: 'center', glow: on },
      { pos: [-0.062, 0.0635, 0.0946], size: 0.0125, maxW: 0.076, text: on ? cur.toFixed(2) + ' A' : '0.00 A', color: on ? hi : dim, align: 'center', glow: on }
    ];
  });
})();
