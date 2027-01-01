
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var G1 = C.sphere(0.0105, 7, 4), G2 = C.sphere(0.008, 6, 4), G3 = C.box(0.016, 0.009, 0.012), G4 = C.box(0.013, 0.008, 0.011);
  M.add('zincGranules', '锌粒', '几粒银灰色锌粒：放入 FeCl₂ 溶液后锌粒逐渐溶解，表面析出深灰色铁，浅绿色溶液变浅（Zn + Fe²⁺ = Zn²⁺ + Fe）。', [0.095, 0.04, 0.07], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), gl = 0.66 + 0.1 * Math.sin(tm * 1.7);
    out.push(it(G1, [-0.022, 0.011, 0.002], [166, 174, 178], { scale: 1, spec: gl }));
    out.push(it(G3, [0.006, 0.009, 0.012], [176, 182, 186], { rot: [0.05, 0.55, 0.04], spec: gl }));
    out.push(it(G2, [-0.002, 0.023, -0.004], [154, 162, 168], { spec: gl - 0.08 }));
    out.push(it(G4, [0.026, 0.009, -0.006], [162, 170, 174], { rot: [0.04, -0.4, 0.1], spec: gl }));
    out.push(it(G2, [0.03, 0.022, 0.011], [180, 186, 190], { scale: 0.8, spec: gl }));
    return out;
  }, [0, 0.035, 0]);
})();
