
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.30, 0.012, 0.11), TOP = C.box(0.30, 0.01, 0.11), RAIL = C.box(0.30, 0.008, 0.01), STRIP = C.box(0.11, 0.014, 0.002);
  var BASE4 = C.box(0.39, 0.012, 0.11), TOP4 = C.box(0.39, 0.01, 0.11), RAIL4 = C.box(0.39, 0.008, 0.01), STRIP4 = C.box(0.17, 0.014, 0.002);
  var POST = C.box(0.012, 0.06, 0.012);
  var HOLE = C.cylinder(0.029, 0.029, 0.003, 14, true), RING = C.cylinder(0.034, 0.034, 0.004, 14, true);
  M.add('testTubeRack', '试管架', '试管架：放置和固定试管，防止滚落打碎。默认三孔，可摆四支试管做对照实验；试管用完后放回架上，取放时轻拿轻放，不要用手握管口。', [0.39, 0.1, 0.16], function (d) {
    d = d || {};
    var four = d.holes === 4, out = [], body = [210, 220, 226], dark = [52, 62, 70], accent = [86, 128, 164];
    var px = four ? 0.185 : 0.142, holes = four ? [-0.135, -0.045, 0.045, 0.135] : [-0.09, 0, 0.09];
    out.push(it(four ? BASE4 : BASE, [0, 0.006, 0], body, { spec: 0.25 }));
    out.push(it(four ? TOP4 : TOP, [0, 0.062, 0], body, { spec: 0.25 }));
    out.push(it(POST, [-px, 0.035, 0.042], body, {}));
    out.push(it(POST, [px, 0.035, 0.042], body, {}));
    out.push(it(POST, [-px, 0.035, -0.042], body, {}));
    out.push(it(POST, [px, 0.035, -0.042], body, {}));
    out.push(it(four ? RAIL4 : RAIL, [0, 0.04, -0.047], accent, {}));
    out.push(it(four ? STRIP4 : STRIP, [0, 0.03, 0.056], [238, 240, 236], {}));
    for (var i = 0; i < holes.length; i++) {
      out.push(it(RING, [holes[i], 0.068, 0], accent, { spec: 0.2 }));
      out.push(it(HOLE, [holes[i], 0.0705, 0], dark, {}));
    }
    return out;
  }, [0, 0.11, 0]);
})();
