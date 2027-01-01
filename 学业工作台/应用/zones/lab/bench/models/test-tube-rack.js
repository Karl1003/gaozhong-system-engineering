
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var BASE = C.box(0.30, 0.012, 0.11), RAIL = C.box(0.30, 0.01, 0.014), STRIP = C.box(0.11, 0.014, 0.002), BAR = C.box(0.03, 0.01, 0.082);
  var BASE4 = C.box(0.39, 0.012, 0.11), RAIL4 = C.box(0.39, 0.01, 0.014), STRIP4 = C.box(0.17, 0.014, 0.002), BAR4 = C.box(0.03, 0.01, 0.082);
  var POST = C.box(0.012, 0.06, 0.012), COLLAR = G.torus(0.030, 0.0038, 16, 6);
  M.add('testTubeRack', '试管架', '试管架：放置和固定试管，防止滚落打碎。默认三孔，可摆四支试管做对照实验；试管用完后放回架上，取放时轻拿轻放，不要用手握管口。', [0.39, 0.1, 0.16], function (d) {
    d = d || {};
    var four = d.holes === 4, out = [], body = [210, 220, 226], dark = [52, 62, 70], accent = [86, 128, 164];
    var px = four ? 0.185 : 0.142, holes = four ? [-0.135, -0.045, 0.045, 0.135] : [-0.09, 0, 0.09];
    out.push(it(four ? BASE4 : BASE, [0, 0.006, 0], body, { spec: 0.25 }));
    out.push(it(four ? RAIL4 : RAIL, [0, 0.062, 0.048], body, { spec: 0.25 }));
    out.push(it(four ? RAIL4 : RAIL, [0, 0.062, -0.048], body, { spec: 0.25 }));
    var bars = four ? [-0.18, -0.09, 0, 0.09, 0.18] : [-0.135, -0.045, 0.045, 0.135];
    for (var b = 0; b < bars.length; b++) out.push(it(four ? BAR4 : BAR, [bars[b], 0.062, 0], body, { spec: 0.2 }));
    out.push(it(POST, [-px, 0.035, 0.042], body, {}));
    out.push(it(POST, [px, 0.035, 0.042], body, {}));
    out.push(it(POST, [-px, 0.035, -0.042], body, {}));
    out.push(it(POST, [px, 0.035, -0.042], body, {}));
    out.push(it(four ? STRIP4 : STRIP, [0, 0.03, 0.056], [238, 240, 236], {}));
    for (var i = 0; i < holes.length; i++) {
      out.push(it(COLLAR, [holes[i], 0.066, 0], accent, { spec: 0.35 }));
      out.push(it(C.cylinder(0.026, 0.026, 0.0022, 12, true), [holes[i], 0.060, 0], dark, { alpha: 0.35 }));
    }
    return out;
  }, [0, 0.11, 0]);
})();
