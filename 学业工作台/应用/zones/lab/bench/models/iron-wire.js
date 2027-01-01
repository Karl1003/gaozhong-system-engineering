
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var W1 = C.cylinder(0.0027, 0.0027, 0.095, 6, true), W2 = C.cylinder(0.0027, 0.0027, 0.05, 6, true), W3 = C.cylinder(0.0027, 0.0027, 0.042, 6, true);
  var COIL = G.torus(0.0085, 0.0026, 12, 5), TIP = C.sphere(0.0031, 6, 4);
  M.add('ironWire', '铁丝', '一段已用砂纸打磨光亮的铁丝：可放入 CuSO₄ 溶液观察置换反应，铁丝表面析出红色铜、蓝色溶液变浅绿；也可放入 FeCl₃ 溶液中观察。', [0.15, 0.045, 0.07], function (d, t) {
    d = d || {};
    var out = [], col = [108, 114, 120], tm = M.sec(t), glint = 0.72 + 0.18 * Math.sin(tm * 1.6);
    out.push(it(W1, [-0.008, 0.013, 0], col, { rot: [0, 0, 1.43], spec: glint }));
    out.push(it(TIP, [-0.054, 0.0125, -0.001], col, { spec: 0.8 }));
    out.push(it(W2, [0.038, 0.021, 0.004], col, { rot: [0.18, 0, 0.52], spec: glint }));
    out.push(it(COIL, [0.062, 0.024, 0.004], [116, 122, 128], { rot: [0.4, 0.2, 0.1], spec: 0.82 }));
    out.push(it(W3, [0.04, 0.031, -0.004], [98, 104, 110], { rot: [0, 0.2, -1.18], spec: 0.7 }));
    return out;
  }, [0, 0.04, 0]);
})();
