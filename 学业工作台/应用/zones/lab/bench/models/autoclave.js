
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.36, 0.09, 0.32), VESSEL = C.cylinder(0.14, 0.14, 0.26, 22, true), BAND = C.cylinder(0.148, 0.148, 0.018, 22, true);
  var LID = C.cylinder(0.152, 0.13, 0.055, 22, true), WHEEL = C.cylinder(0.062, 0.062, 0.014, 16, true), SPOKE = C.box(0.1, 0.008, 0.012), HUB = C.cylinder(0.022, 0.022, 0.034, 12, true);
  var PANEL = C.box(0.13, 0.06, 0.006), SCR = C.box(0.105, 0.034, 0.003), GLO = C.box(0.09, 0.024, 0.002);
  var GAUGE = C.cylinder(0.036, 0.036, 0.018, 18, true), GNEEDLE = C.box(0.004, 0.03, 0.002), BTN = C.box(0.022, 0.022, 0.01);
  var PIPE = C.cylinder(0.012, 0.012, 0.14, 8, true);
  function deg(r) { return r * 180 / Math.PI; }
  M.add('autoclave', '高压蒸汽灭菌锅', '立式高压蒸汽灭菌锅：培养物先装入、关紧密封门，设定 121 ℃ / 20 min，压力升至 0.1 MPa 保压灭菌；结束后等压力自然降到零再开舱，严禁带压开门。', [0.46, 0.5, 0.42], function (d, t) {
    d = d || {}; var out = [], tt = t || 0, closed = !!d.doorClosed, run = !!d.running;
    var ox = closed ? 0 : 0.25, oy = closed ? 0.385 : 0.325, orot = closed ? 0 : 36;
    out.push(it(BASE, [0, 0.045, 0], [202, 208, 210], { spec: 0.35 }));
    out.push(it(VESSEL, [0, 0.22, 0], [204, 212, 216], { spec: 0.75 }));
    out.push(it(BAND, [0, 0.105, 0], [138, 148, 154], { spec: 0.6 }));
    out.push(it(BAND, [0, 0.335, 0], [138, 148, 154], { spec: 0.6 }));
    out.push(it(LID, [ox, oy, closed ? 0 : 0.03], [112, 122, 130], { rot: [0, 0, orot], spec: 0.65 }));
    out.push(it(WHEEL, [ox + (closed ? 0 : 0.07), oy + (closed ? 0.07 : 0.045), closed ? 0 : 0.055], [58, 64, 70], { rot: [0, 0, closed ? 0 : orot], spec: 0.5 }));
    out.push(it(SPOKE, [ox + (closed ? 0 : 0.07), oy + (closed ? 0.07 : 0.045), closed ? 0 : 0.06], [88, 96, 102], { rot: [0, 0, closed ? 30 : orot + 30] }));
    out.push(it(HUB, [ox + (closed ? 0 : 0.07), oy + (closed ? 0.09 : 0.065), closed ? 0 : 0.055], [40, 46, 52], {}));
    out.push(it(PIPE, [0.1, 0.3, 0.03], [150, 160, 166], { spec: 0.6 }));
    out.push(it(GAUGE, [0.1, 0.33, 0.075], [238, 238, 228], { rot: [70, 0, 0] }));
    var na = (run ? 0.6 : 0) * Math.PI, pv = [0.1, 0.33, 0.09];
    out.push(it(GNEEDLE, [pv[0] - Math.sin(na) * 0.012, pv[1] + Math.cos(na) * 0.012, pv[2]], [196, 48, 40], { rot: [0, 0, deg(na)] }));
    out.push(it(PANEL, [0, 0.185, 0.142], [186, 196, 202], {}));
    out.push(it(SCR, [0, 0.195, 0.146], [14, 26, 30], {}));
    out.push(it(GLO, [0, 0.195, 0.149], run ? [224, 156, 48] : d.set ? [50, 150, 110] : [32, 52, 56], { emissive: run || d.set ? 1.2 : 0.5 }));
    out.push(it(BTN, [-0.045, 0.155, 0.148], [196, 62, 52], {}));
    out.push(it(BTN, [0, 0.155, 0.148], [64, 148, 112], {}));
    out.push(it(BTN, [0.045, 0.155, 0.148], [58, 66, 74], {}));
    if (run) {
      for (var s = 0; s < 6; s++) {
        var fr = ((tt * 0.3) + s * 0.19) % 1;
        out.push(it(C.sphere(0.02 + fr * 0.022, 8, 4), [0.09 + Math.sin(s * 1.7) * 0.04, 0.36 + fr * 0.14, 0.03 + Math.cos(s) * 0.03], [244, 248, 250], { soft: true, alpha: 0.28 * (1 - fr) }));
      }
    }
    return out;
  }, [0, 0.5, 0]);
})();
