
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.10, 0.052, 0.07), FOOT = C.box(0.112, 0.008, 0.082), FACE = C.box(0.086, 0.004, 0.062);
  var DIAL = C.cylinder(0.026, 0.026, 0.002, 20, true), RING = C.cylinder(0.029, 0.029, 0.0015, 20, true);
  var TICK = C.box(0.002, 0.006, 0.0012), TICKM = C.box(0.003, 0.008, 0.0014);
  var NEEDLE = C.box(0.003, 0.026, 0.0016), HUB = C.cylinder(0.006, 0.006, 0.004, 10, true);
  var BTN = C.cylinder(0.007, 0.007, 0.012, 10, true), CROWN = C.cylinder(0.008, 0.008, 0.012, 10, true), LED = C.sphere(0.0048, 8, 5);
  M.add('stopwatch', '秒表', '实验用秒表：开始反应时按下开始，出现明显现象（如溶液变浑浊）时立即停表，读数记为反应时间。读数时视线正对表盘，不估读到 0.1 s 以下；用后清零放回。', [0.12, 0.15, 0.1], function (d) {
    d = d || {}; var out = [], sec = Math.max(0, Number(d.seconds) || 0), max = Math.max(1, Number(d.max) || 20), a = (sec % max) / max * Math.PI * 2;
    var yC = 0.064, zC = 0.012, ct = Math.cos(38 * Math.PI / 180), st = Math.sin(38 * Math.PI / 180);
    out.push(it(FOOT, [0, 0.006, 0], [28, 34, 40], { spec: 0.2 }));
    out.push(it(BASE, [0, 0.032, 0], [46, 56, 68], { spec: 0.45 }));
    out.push(it(FACE, [0, yC - 0.003, zC - 0.012], [176, 190, 196], { rot: [-38, 0, 0], spec: 0.55 }));
    out.push(it(RING, [0, yC, zC - 0.001], [86, 128, 164], { rot: [-38, 0, 0], spec: 0.5 }));
    out.push(it(DIAL, [0, yC + 0.001, zC], [248, 246, 236], { rot: [-38, 0, 0], spec: 0.25 }));
    for (var i = 0; i < 12; i++) {
      var an = i * Math.PI / 6, sn = Math.sin(an), cs = Math.cos(an), major = i % 3 === 0;
      out.push(it(major ? TICKM : TICK, [sn * 0.021, yC + 0.002 + cs * 0.021 * ct, zC + 0.002 + cs * 0.021 * st], major ? [192, 44, 40] : [40, 46, 52], { rot: [-38, 0, -an], spec: 0.2 }));
    }
    var ox = Math.sin(a) * 0.010, oy = Math.cos(a) * 0.010;
    out.push(it(NEEDLE, [ox, yC + 0.003 + oy * ct, zC + 0.003 + oy * st], d.running ? [228, 60, 48] : [196, 52, 44], { rot: [-38, 0, -a], emissive: d.running ? 0.5 : 0.15 }));
    out.push(it(HUB, [0, yC + 0.004, zC + 0.003], [34, 40, 46], { rot: [-38, 0, 0], spec: 0.4 }));
    out.push(it(BTN, [-0.028, 0.07, -0.02], [214, 220, 224], { spec: 0.6 }));
    out.push(it(BTN, [0.028, 0.07, -0.02], [214, 220, 224], { spec: 0.6 }));
    out.push(it(CROWN, [0.054, 0.046, 0], [198, 206, 212], { rot: [0, 0, 90], spec: 0.6 }));
    out.push(it(LED, [0.038, 0.054, 0.02], d.running ? [78, 232, 142] : [42, 76, 64], { emissive: d.running ? 1.6 : 0.35 }));
    return out;
  }, [0, 0.13, 0]);
  var RD = window.LabBenchReadout;
  if (RD) RD.def('stopwatch', {
    pos: [0, 0.090, 0.000], tiltX: -38, gap: 0.013, size: 0.016, maxW: 0.084, align: 'center', halo: 'rgba(8,24,21,0.72)',
    lines: [
      { fn: function (d, t) { return RD.read('stopwatch', d, t).text; }, color: function (d) { return d.running ? RD.COLORS.hi : ((Number(d.seconds) || 0) > 0 ? RD.COLORS.hi : RD.COLORS.off); } },
      { fn: function () { return '秒表 · 分度 0.1 s'; }, size: 0.0075, maxW: 0.084, color: RD.COLORS.dim },
      { fn: function (d) { var s = RD.state('stopwatch', d); return s === 'tweening' && d.running ? '计时中' : ((Number(d.seconds) || 0) > 0 ? '已停表' : '未开始'); }, size: 0.0075, maxW: 0.084, color: RD.COLORS.dim }
    ]
  });
})();
