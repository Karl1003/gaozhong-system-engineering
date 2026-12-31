
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.30, 0.012, 0.11), TOP = C.box(0.30, 0.01, 0.11), POST = C.box(0.012, 0.06, 0.012);
  var HOLE = C.cylinder(0.029, 0.029, 0.003, 14, true), RING = C.cylinder(0.034, 0.034, 0.004, 14, true);
  var RAIL = C.box(0.30, 0.008, 0.01), STRIP = C.box(0.11, 0.014, 0.002);
  M.add('testTubeRack', '试管架', '三孔试管架：放置和固定试管，防止滚落打碎。试管用完后放回架上；取放时轻拿轻放，不要用手握管口。', [0.34, 0.1, 0.16], function (d) {
    d = d || {};
    var out = [], body = [210, 220, 226], dark = [52, 62, 70], accent = [86, 128, 164];
    out.push(it(BASE, [0, 0.006, 0], body, { spec: 0.25 }));
    out.push(it(TOP, [0, 0.062, 0], body, { spec: 0.25 }));
    out.push(it(POST, [-0.142, 0.035, 0.042], body, {}));
    out.push(it(POST, [0.142, 0.035, 0.042], body, {}));
    out.push(it(POST, [-0.142, 0.035, -0.042], body, {}));
    out.push(it(POST, [0.142, 0.035, -0.042], body, {}));
    out.push(it(RAIL, [0, 0.04, -0.047], accent, {}));
    out.push(it(STRIP, [0, 0.03, 0.056], [238, 240, 236], {}));
    for (var i = -1; i <= 1; i++) {
      var x = i * 0.09;
      out.push(it(RING, [x, 0.068, 0], accent, { spec: 0.2 }));
      out.push(it(HOLE, [x, 0.0705, 0], dark, {}));
    }
    return out;
  }, [0, 0.11, 0]);
})();
