
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var BAR = C.box(0.03, 0.01, 0.082), POST = C.box(0.012, 0.06, 0.012), COLLAR = G.torus(0.030, 0.0038, 16, 6);
  var BASE3 = C.box(0.30, 0.012, 0.11), RAIL3 = C.box(0.30, 0.01, 0.014), STRIP3 = C.box(0.11, 0.014, 0.002);
  var BASE4 = C.box(0.39, 0.012, 0.11), RAIL4 = C.box(0.39, 0.01, 0.014), STRIP4 = C.box(0.17, 0.014, 0.002);
  var BASE5 = C.box(0.48, 0.012, 0.11), RAIL5 = C.box(0.48, 0.01, 0.014), STRIP5 = C.box(0.22, 0.014, 0.002);
  var RACKS = {
    3: { base: BASE3, rail: RAIL3, strip: STRIP3, px: 0.142, holes: [-0.09, 0, 0.09], bars: [-0.135, -0.045, 0.045, 0.135] },
    4: { base: BASE4, rail: RAIL4, strip: STRIP4, px: 0.185, holes: [-0.135, -0.045, 0.045, 0.135], bars: [-0.18, -0.09, 0, 0.09, 0.18] },
    5: { base: BASE5, rail: RAIL5, strip: STRIP5, px: 0.232, holes: [-0.18, -0.09, 0, 0.09, 0.18], bars: [-0.225, -0.135, -0.045, 0.045, 0.135, 0.225] }
  };
  M.add('testTubeRack', '试管架', '试管架：放置和固定试管，防止滚落打碎。默认三孔，可摆四支或五支试管做对照实验；试管用完后放回架上，取放时轻拿轻放，不要用手握管口。', [0.48, 0.1, 0.16], function (d) {
    d = d || {};
    var cfg = RACKS[d.holes] || RACKS[3], out = [], body = [210, 220, 226], dark = [52, 62, 70], accent = [86, 128, 164];
    out.push(it(cfg.base, [0, 0.006, 0], body, { spec: 0.25 }));
    out.push(it(cfg.rail, [0, 0.062, 0.048], body, { spec: 0.25 }));
    out.push(it(cfg.rail, [0, 0.062, -0.048], body, { spec: 0.25 }));
    for (var b = 0; b < cfg.bars.length; b++) out.push(it(BAR, [cfg.bars[b], 0.062, 0], body, { spec: 0.2 }));
    out.push(it(POST, [-cfg.px, 0.035, 0.042], body, {}));
    out.push(it(POST, [cfg.px, 0.035, 0.042], body, {}));
    out.push(it(POST, [-cfg.px, 0.035, -0.042], body, {}));
    out.push(it(POST, [cfg.px, 0.035, -0.042], body, {}));
    out.push(it(cfg.strip, [0, 0.03, 0.056], [238, 240, 236], {}));
    for (var i = 0; i < cfg.holes.length; i++) {
      out.push(it(COLLAR, [cfg.holes[i], 0.066, 0], accent, { spec: 0.35 }));
      out.push(it(C.cylinder(0.026, 0.026, 0.0022, 12, true), [cfg.holes[i], 0.060, 0], dark, { alpha: 0.35 }));
    }
    return out;
  }, [0, 0.11, 0]);
})();
