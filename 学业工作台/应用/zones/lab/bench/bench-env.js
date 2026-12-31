(function (root) {
  'use strict';
  var M = root.LabBenchModels, C = root.FullLab3DCore, V = root.FullLab3DVessels;
  if (!M || !C) return;
  var it = M.it;
  var POOL = C.cylinder(1, 1, 0.002, 22, true);
  var LIGHTS_BRIGHT = {
    ambient: 0.62,
    dir: [{ dir: C.norm([-0.35, 0.82, 0.5]), i: 0.55 }, { dir: C.norm([0.55, 0.4, 0.45]), i: 0.2 }],
    point: [{ pos: [0.1, 1.55, 0.55], i: 0.42, k: 1.0 }, { pos: [-0.85, 1.45, 0.35], i: 0.28, k: 1.2 }]
  };
  var LIGHTS_COOL = {
    ambient: 0.64,
    dir: [{ dir: C.norm([-0.25, 0.85, 0.45]), i: 0.5 }, { dir: C.norm([0.6, 0.35, 0.4]), i: 0.24 }],
    point: [{ pos: [0.05, 1.6, 0.55], i: 0.46, k: 1.0 }, { pos: [-0.8, 1.5, 0.3], i: 0.26, k: 1.3 }]
  };
  var LIGHTS_WARM = {
    ambient: 0.5,
    dir: [{ dir: C.norm([-0.4, 0.8, 0.45]), i: 0.42 }, { dir: C.norm([0.5, 0.35, 0.4]), i: 0.16 }],
    point: [{ pos: [0.12, 1.5, 0.55], i: 0.55, k: 1.1 }, { pos: [-0.85, 1.4, 0.3], i: 0.22, k: 1.3 }]
  };
  var LIGHTS_DIM = {
    ambient: 0.44,
    dir: [{ dir: C.norm([-0.3, 0.82, 0.45]), i: 0.34 }, { dir: C.norm([0.55, 0.4, 0.4]), i: 0.14 }],
    point: [{ pos: [0.12, 1.5, 0.55], i: 0.5, k: 1.2 }, { pos: [-0.85, 1.38, 0.28], i: 0.2, k: 1.4 }]
  };
  var LIGHTS_DARK = {
    ambient: 0.36,
    dir: [{ dir: C.norm([-0.3, 0.82, 0.45]), i: 0.18 }],
    point: [{ pos: [0.0, 1.32, 0.55], i: 0.5, k: 1.3 }, { pos: [-0.85, 1.45, 0.22], i: 0.16, k: 1.5 }]
  };
  var FOG_LIGHT = { color: [221, 230, 234], near: 20, far: 60 };
  var FOG_DARK = { color: [22, 27, 34], near: 16, far: 42 };

  function pool(items, x, z, scale, color, alpha) {
    items.push({ mesh: POOL, pos: [x, 0.861, z], scale: scale, color: color, soft: true, alpha: alpha, decal: 1.2 });
  }
  function addWindow(items, cfg) {
    var kind = cfg.window || 'normal';
    if (kind === 'none') return;
    var winCol = cfg.winColor || [248, 251, 252], glow = kind === 'dark' ? 0.5 : (cfg.winGlow == null ? 1.03 : cfg.winGlow);
    items.push(it(C.box(1.36, 0.38, 0.02), [0, 1.56, -0.584], winCol, { floor: true, emissive: glow }));
    items.push(it(C.box(1.44, 0.03, 0.04), [0, 1.762, -0.574], cfg.frame || [148, 160, 168], { floor: true }));
    items.push(it(C.box(1.44, 0.03, 0.04), [0, 1.358, -0.574], cfg.frame || [148, 160, 168], { floor: true }));
    items.push(it(C.box(0.03, 0.42, 0.04), [-0.705, 1.56, -0.574], cfg.frame || [148, 160, 168], { floor: true }));
    items.push(it(C.box(0.03, 0.42, 0.04), [0.705, 1.56, -0.574], cfg.frame || [148, 160, 168], { floor: true }));
    items.push(it(C.box(0.024, 0.36, 0.035), [-0.235, 1.56, -0.572], cfg.mullion || [162, 174, 181], { floor: true }));
    items.push(it(C.box(0.024, 0.36, 0.035), [0.235, 1.56, -0.572], cfg.mullion || [162, 174, 181], { floor: true }));
    items.push(it(C.box(1.36, 0.022, 0.035), [0, 1.60, -0.572], cfg.mullion || [162, 174, 181], { floor: true }));
    if (kind === 'blinds') {
      for (var x = -0.64; x <= 0.65; x += 0.08) items.push(it(C.box(0.062, 0.35, 0.012), [x, 1.56, -0.55], cfg.blindColor || [232, 236, 238], { floor: true, spec: 0.12 }));
      items.push(it(C.box(1.38, 0.02, 0.024), [0, 1.745, -0.548], cfg.frame || [148, 160, 168], { floor: true }));
    } else if (kind === 'curtain') {
      items.push(it(C.box(0.34, 0.48, 0.03), [-0.55, 1.54, -0.555], cfg.curtainColor || [80, 92, 112], { floor: true, spec: 0.08 }));
      items.push(it(C.box(0.34, 0.48, 0.03), [0.55, 1.54, -0.555], cfg.curtainColor || [80, 92, 112], { floor: true, spec: 0.08 }));
      items.push(it(C.box(0.66, 0.36, 0.018), [0, 1.56, -0.575], cfg.winColor || [212, 224, 234], { floor: true, emissive: 0.72 }));
    }
  }
  function addShelf(props, items, cfg) {
    var kind = cfg.props || 'glass';
    if (kind === 'none') return;
    items.push(it(C.box(1.86, 0.03, 0.16), [0, 1.355, -0.4], cfg.shelf || [226, 231, 233], { floor: true, spec: 0.18 }));
    items.push(it(C.box(0.03, 0.14, 0.14), [-0.72, 1.29, -0.41], cfg.bracket || [156, 166, 172], { floor: true }));
    items.push(it(C.box(0.03, 0.14, 0.14), [0.72, 1.29, -0.41], cfg.bracket || [156, 166, 172], { floor: true }));
    var top = 1.37, zs = -0.4;
    function vput(x, kind, opts, yaw) { if (V) V.place(items, it, x, top, zs, kind, Object.assign({ seg: 8, mid: true }, opts), { floor: true, yaw: yaw || 0 }); }
    if (kind === 'glass') {
      var gs = [
        [-0.79, 'narrow', { size: 250, glass: 'amber', liquid: 0.62, liquidColor: [112, 70, 30], tag: [206, 70, 52] }],
        [-0.5925, 'media', { size: 250, capColor: [46, 104, 186], liquid: 0.66, liquidColor: [190, 222, 232], tag: [54, 108, 186] }],
        [-0.395, 'narrow', { size: 250, glass: 'clear', liquid: 0.55, liquidColor: [84, 140, 200], tag: [58, 122, 170] }],
        [-0.1975, 'wide', { size: 250, glass: 'clear', liquid: 0, fillColor: [236, 236, 228], fill: 0.46, tag: [206, 160, 52] }],
        [0, 'volumetric', { size: 100, stopperColor: [38, 84, 150], liquid: 0.55, liquidColor: [70, 126, 190] }],
        [0.1975, 'dropper', { size: 60, glass: 'amber', teatColor: [188, 62, 54], liquid: 0.55, tag: [206, 70, 52] }],
        [0.395, 'wash', { capColor: [56, 112, 188], liquid: 0.52, liquidColor: [198, 226, 238] }],
        [0.5925, 'media', { size: 500, capColor: [220, 116, 56], liquid: 0.6, liquidColor: [204, 224, 196], tag: [206, 118, 52] }],
        [0.79, 'narrow', { size: 500, glass: 'amber', liquid: 0.58, liquidColor: [112, 70, 30], tag: [206, 70, 52] }]
      ];
      gs.forEach(function (g) { vput(g[0], g[1], g[2], g[1] === 'wash' ? 0 : (g[0] > 0 ? -8 : 8)); });
      items.push(it(C.box(1.86, 0.012, 0.012), [0, 1.392, -0.315], [172, 182, 190], { floor: true, spec: 0.5 }));
      items.push(it(C.box(0.014, 0.075, 0.014), [-0.923, 1.36, -0.315], [172, 182, 190], { floor: true, spec: 0.4 }));
      items.push(it(C.box(0.014, 0.075, 0.014), [0.923, 1.36, -0.315], [172, 182, 190], { floor: true, spec: 0.4 }));
      items.push(it(C.box(1.86, 0.026, 0.004), [0, 1.348, -0.318], [244, 242, 230], { floor: true, spec: 0.06 }));
      items.push(it(C.box(0.42, 0.008, 0.006), [-0.62, 1.348, -0.315], cfg.accent || [58, 142, 132], { floor: true }));
    } else if (kind === 'volumetric') {
      var vs = [[-0.78, 'volumetric', { size: 50, stopperColor: [58, 116, 190], liquid: 0.6, liquidColor: [70, 126, 190] }], [-0.62, 'volumetric', { size: 100, stopperColor: [172, 96, 42], liquid: 0.6, liquidColor: [206, 138, 62] }], [-0.46, 'volumetric', { size: 50, stopperColor: [172, 96, 42], liquid: 0.6, liquidColor: [206, 138, 62] }], [-0.3, 'volumetric', { size: 100, stopperColor: [58, 116, 190], liquid: 0.6, liquidColor: [70, 126, 190] }], [-0.14, 'volumetric', { size: 50, stopperColor: [58, 116, 190], liquid: 0.6, liquidColor: [70, 126, 190] }], [0.2, 'narrow', { size: 250, glass: 'amber', liquid: 0.58, liquidColor: [112, 70, 30], tag: [206, 70, 52] }], [0.44, 'narrow', { size: 250, glass: 'clear', liquid: 0.55, liquidColor: [84, 140, 200], tag: [58, 122, 170] }], [0.68, 'wash', { capColor: [56, 112, 188], liquid: 0.5, liquidColor: [198, 226, 238] }]];
      vs.forEach(function (g) { vput(g[0], g[1], g[2], 0); });
      items.push(it(C.box(1.86, 0.012, 0.012), [0, 1.392, -0.315], [172, 182, 190], { floor: true, spec: 0.5 }));
      items.push(it(C.box(1.86, 0.026, 0.004), [0, 1.348, -0.318], [240, 244, 242], { floor: true, spec: 0.06 }));
    } else if (kind === 'specimen') {
      for (var s = 0; s < 4; s++) {
        var sx = -0.78 + s * 0.2, sc = s % 2 ? [96, 118, 146] : [182, 150, 92];
        items.push(it(C.box(0.17, 0.06, 0.12), [sx, top + 0.03, -0.4], sc, { floor: true, spec: 0.2 }));
        items.push(it(C.box(0.13, 0.018, 0.004), [sx, top + 0.035, -0.338], [238, 236, 224], { floor: true }));
      }
      var jars = [[0.10, 250, [214, 226, 232], 0.55, [64, 72, 80]], [0.30, 125, [206, 150, 150], 0.5, [92, 58, 64]], [0.50, 250, [180, 210, 170], 0.55, [52, 78, 62]], [0.70, 125, [226, 214, 180], 0.5, [86, 76, 58]]];
      jars.forEach(function (j) { vput(j[0], 'jar', { size: j[1], glass: 'clear', contentColor: j[2], fill: Math.max(0.42, j[3]), fill_: 1, capColor: j[4], labelColor: [242, 240, 230], tag: [92, 132, 84] }, 0); });
    } else if (kind === 'tools') {
      var cols = [[72, 98, 134], [88, 102, 114], [176, 128, 72], [86, 126, 104], [118, 92, 140], [150, 156, 160]];
      for (var k = 0; k < 6; k++) {
        var tx = -0.78 + k * 0.27, cc = cols[k];
        items.push(it(C.box(0.2, 0.12, 0.13), [tx, top + 0.06, -0.4], cc, { floor: true, spec: 0.24 }));
        items.push(it(C.box(0.13, 0.05, 0.005), [tx, top + 0.075, -0.332], [36, 44, 52], { floor: true, spec: 0.5 }));
        items.push(it(C.cylinder(0.014, 0.014, 0.012, 10, true), [tx - 0.04, top + 0.04, -0.33], [226, 190, 110], { floor: true, rot: [90, 0, 0] }));
        items.push(it(C.cylinder(0.01, 0.01, 0.01, 8, true), [tx + 0.04, top + 0.04, -0.33], [196, 84, 72], { floor: true, rot: [90, 0, 0] }));
      }
    } else if (kind === 'thermal') {
      for (var h = 0; h < 4; h++) {
        var hx = -0.78 + h * 0.3;
        items.push(it(C.cylinder(0.06, 0.062, 0.11, 14, true), [hx, top + 0.055, -0.4], h % 2 ? [188, 194, 198] : [206, 202, 190], { floor: true, spec: 0.5 }));
        items.push(it(C.cylinder(0.065, 0.065, 0.014, 14, true), [hx, top + 0.117, -0.4], [92, 98, 104], { floor: true, spec: 0.4 }));
        items.push(it(C.box(0.014, 0.06, 0.004), [hx, top + 0.13, -0.392], [236, 238, 238], { floor: true }));
        items.push(it(C.box(0.004, 0.05, 0.004), [hx, top + 0.13, -0.39], [196, 58, 48], { floor: true }));
      }
      for (var t2 = 0; t2 < 3; t2++) {
        var qx = 0.48 + t2 * 0.16;
        items.push(it(C.cylinder(0.036, 0.036, 0.12, 12, true), [qx, top + 0.06, -0.39], t2 === 1 ? [150, 196, 224] : [214, 222, 226], { floor: true, alpha: 0.62, spec: 0.6 }));
        items.push(it(C.cylinder(0.03, 0.03, 0.02, 10, true), [qx, top + 0.13, -0.39], [52, 86, 148], { floor: true }));
      }
    }
  }
  function addPoster(items, cfg) {
    var accent = cfg.accent || [58, 142, 132];
    if (cfg.poster === 'laser') {
      items.push(it(C.box(0.26, 0.3, 0.014), [-0.86, 1.55, -0.585], [246, 208, 64], { floor: true, spec: 0.1 }));
      items.push(it(C.box(0.2, 0.035, 0.018), [-0.86, 1.65, -0.58], [28, 30, 34], { floor: true }));
      items.push(it(C.box(0.035, 0.035, 0.018), [-0.86, 1.57, -0.58], [28, 30, 34], { floor: true }));
      items.push(it(C.box(0.16, 0.022, 0.018), [-0.86, 1.48, -0.58], [28, 30, 34], { floor: true }));
      items.push(it(C.box(0.1, 0.018, 0.018), [-0.86, 1.43, -0.58], [28, 30, 34], { floor: true }));
    } else if (cfg.poster === 'biohazard') {
      items.push(it(C.box(0.28, 0.3, 0.014), [0.86, 1.55, -0.585], [246, 206, 62], { floor: true, spec: 0.1 }));
      items.push(it(C.cylinder(0.035, 0.035, 0.016, 16, true), [0.86, 1.56, -0.578], [32, 34, 36], { floor: true, rot: [90, 0, 0] }));
      [[0, 0.058], [-0.05, -0.03], [0.05, -0.03]].forEach(function (p) { items.push(it(C.cylinder(0.034, 0.034, 0.016, 16, true), [0.86 + p[0], 1.55 + p[1], -0.578], [32, 34, 36], { floor: true, rot: [90, 0, 0] })); });
    } else if (cfg.poster !== false) {
      items.push(it(C.box(0.26, 0.32, 0.014), [-0.86, 1.55, -0.585], [246, 248, 248], { floor: true, spec: 0.1 }));
      items.push(it(C.box(0.26, 0.05, 0.018), [-0.86, 1.685, -0.58], accent, { floor: true }));
      items.push(it(C.box(0.2, 0.03, 0.018), [-0.86, 1.58, -0.578], accent, { floor: true }));
      items.push(it(C.box(0.2, 0.02, 0.018), [-0.86, 1.52, -0.578], [120, 136, 146], { floor: true }));
      items.push(it(C.box(0.2, 0.02, 0.018), [-0.86, 1.47, -0.578], [120, 136, 146], { floor: true }));
    }
  }
  function addClock(items, cfg) {
    if (cfg.clock === false) return;
    items.push(it(C.cylinder(0.085, 0.085, 0.018, 22, true), [cfg.clockX || 0.86, 1.56, -0.585], [238, 240, 236], { rot: [90, 0, 0], floor: true }));
    items.push(it(C.cylinder(0.09, 0.09, 0.012, 22, true), [cfg.clockX || 0.86, 1.56, -0.592], [64, 74, 82], { rot: [90, 0, 0], floor: true }));
    items.push(it(C.box(0.008, 0.06, 0.006), [cfg.clockX || 0.86, 1.585, -0.57], [40, 48, 54], { floor: true }));
    items.push(it(C.box(0.045, 0.008, 0.006), [(cfg.clockX || 0.86) + 0.025, 1.56, -0.57], [40, 48, 54], { floor: true }));
  }
  function addBase(items, cfg) {
    items.push(it(C.box(12, 0.04, 9), [0, -0.02, -0.6], cfg.floor || [166, 174, 178], { floor: true, rev: 1 }));
    items.push(it(C.box(12, 3.0, 0.06), [0, 1.5, -0.62], cfg.wall || [214, 223, 228], { floor: true }));
    items.push(it(C.box(2.26, 0.4, 0.03), [0, 1.05, -0.485], cfg.wainscot || [198, 211, 216], { floor: true }));
    if (cfg.tiles) {
      for (var gx = -1.0; gx <= 1.01; gx += 0.25) items.push(it(C.box(0.006, 0.4, 0.01), [gx, 1.05, -0.468], cfg.grout || [176, 186, 190], { floor: true }));
      items.push(it(C.box(2.26, 0.006, 0.01), [0, 1.05, -0.468], cfg.grout || [176, 186, 190], { floor: true }));
    }
    items.push(it(C.box(2.26, 0.03, 0.034), [0, 1.262, -0.482], cfg.accent || [58, 142, 132], { floor: true }));
    items.push(it(C.box(2.26, 0.012, 0.034), [0, 0.858, -0.482], cfg.trim || [236, 240, 242], { floor: true }));
    addWindow(items, cfg);
    addShelf(cfg.props || 'glass', items, cfg);
    addPoster(items, cfg);
    addClock(items, cfg);
    items.push(it(C.box(2.2, 0.055, 0.94), [0, 0.8225, 0.01], cfg.top || [44, 50, 56], { floor: true, spec: cfg.topSpec == null ? 0.34 : cfg.topSpec }));
    items.push(it(C.box(2.2, 0.012, 0.012), [0, 0.843, 0.475], cfg.edge || [90, 100, 108], { floor: true, spec: 0.4 }));
    items.push(it(C.box(2.08, 0.76, 0.84), [0, 0.41, 0.02], cfg.cab || [202, 211, 216], { floor: true, spec: 0.08 }));
    items.push(it(C.box(2.0, 0.07, 0.78), [0, 0.035, 0.02], cfg.kick || [118, 128, 134], { floor: true }));
    var drawer = cfg.drawer || [214, 222, 226], handle = cfg.handle || [130, 140, 148];
    [-0.68, 0, 0.68].forEach(function (x) {
      items.push(it(C.box(0.64, 0.14, 0.014), [x, 0.755, 0.446], drawer, { floor: true, spec: 0.12 }));
      items.push(it(C.box(0.14, 0.016, 0.02), [x, 0.755, 0.46], handle, { floor: true, spec: 0.6 }));
      items.push(it(C.box(0.64, 0.54, 0.014), [x, 0.4, 0.446], drawer, { floor: true, spec: 0.12 }));
      items.push(it(C.box(0.16, 0.016, 0.02), [x + 0.2, 0.64, 0.46], handle, { floor: true, spec: 0.6 }));
    });
    [-0.78, 0.78].forEach(function (x) {
      items.push(it(C.box(0.12, 0.075, 0.018), [x, 0.985, -0.464], [238, 240, 240], { floor: true, spec: 0.2 }));
      items.push(it(C.box(0.022, 0.028, 0.008), [x - 0.025, 0.985, -0.452], [70, 78, 84], { floor: true }));
      items.push(it(C.box(0.022, 0.028, 0.008), [x + 0.025, 0.985, -0.452], [70, 78, 84], { floor: true }));
    });
    pool(items, -0.25, 0.0, 1.05, cfg.poolWarm || [255, 236, 208], cfg.poolWarmA == null ? 0.12 : cfg.poolWarmA);
    pool(items, 0.75, 0.05, 0.62, cfg.poolCool || [206, 228, 246], 0.08);
  }

  function hoodScene() {
    var items = [], cfg = { wall: [208, 218, 222], wainscot: [188, 198, 204], accent: [58, 142, 132], props: 'none', window: 'none', clock: false, poster: false, top: [40, 46, 52], cab: [196, 206, 212], poolWarmA: 0.1 };
    addBase(items, cfg);
    items.push(it(C.box(1.9, 0.42, 0.02), [0, 1.12, -0.50], [190, 200, 206], { floor: true }));
    [1.0, 1.1, 1.2, 1.3].forEach(function (y) { items.push(it(C.box(1.5, 0.014, 0.012), [0, y, -0.486], [140, 152, 160], { floor: true })); });
    items.push(it(C.box(1.98, 0.07, 0.9), [0, 1.82, 0.0], [176, 186, 192], { floor: true, spec: 0.2 }));
    items.push(it(C.box(0.34, 0.32, 0.34), [0, 2.0, -0.1], [172, 182, 188], { floor: true, spec: 0.2 }));
    items.push(it(C.box(0.4, 0.05, 0.4), [0, 1.86, -0.1], [150, 160, 168], { floor: true }));
    items.push(it(C.box(0.02, 0.86, 0.86), [-0.975, 1.3, -0.02], [176, 210, 224], { floor: true, alpha: 0.16, double: true, spec: 0.7 }));
    items.push(it(C.box(0.02, 0.86, 0.86), [0.975, 1.3, -0.02], [176, 210, 224], { floor: true, alpha: 0.16, double: true, spec: 0.7 }));
    items.push(it(C.box(0.035, 0.98, 0.04), [-0.955, 1.4, 0.40], [142, 152, 160], { floor: true, spec: 0.4 }));
    items.push(it(C.box(0.035, 0.98, 0.04), [0.955, 1.4, 0.40], [142, 152, 160], { floor: true, spec: 0.4 }));
    items.push(it(C.box(1.94, 0.035, 0.04), [0, 1.79, 0.40], [142, 152, 160], { floor: true, spec: 0.4 }));
    items.push(it(C.box(1.86, 0.62, 0.012), [0, 1.45, 0.40], [190, 220, 232], { floor: true, alpha: 0.13, double: true, spec: 0.85 }));
    items.push(it(C.box(1.88, 0.045, 0.05), [0, 1.13, 0.405], [132, 142, 150], { floor: true, spec: 0.4 }));
    items.push(it(C.box(0.18, 0.022, 0.03), [0, 1.13, 0.436], [86, 94, 102], { floor: true }));
    items.push(it(C.box(1.4, 0.025, 0.06), [0, 1.75, -0.2], [250, 250, 238], { floor: true, emissive: 1.08 }));
    [-0.86, 0.86].forEach(function (x) { for (var k = 0; k < 3; k++) items.push(it(C.box(0.1, 0.014, 0.006), [x, 1.14 + k * 0.03, 0.39], [228, 156, 64], { floor: true, emissive: 1.02 })); });
    return { items: items, bg: '#d7e1e5', lights: LIGHTS_WARM, fog: FOG_LIGHT };
  }

  function cleanScene() {
    var items = [], cfg = { wall: [228, 235, 232], wainscot: [218, 226, 224], accent: [76, 142, 92], props: 'specimen', window: 'none', clock: false, poster: false, top: [146, 156, 160], topSpec: 0.5, edge: [108, 118, 124], cab: [214, 222, 220], poolWarmA: 0.1, poolCool: [214, 236, 232] };
    addBase(items, cfg);
    items.push(it(C.box(1.92, 0.05, 0.04), [0, 1.78, 0.28], [146, 156, 162], { floor: true, spec: 0.4 }));
    items.push(it(C.box(1.86, 0.56, 0.02), [0, 1.46, 0.29], [204, 230, 234], { floor: true, alpha: 0.18, double: true, spec: 0.85 }));
    items.push(it(C.box(1.88, 0.035, 0.05), [0, 1.17, 0.30], [142, 152, 158], { floor: true, spec: 0.4 }));
    items.push(it(C.box(1.4, 0.025, 0.05), [0, 1.75, 0.0], [252, 252, 242], { floor: true, emissive: 1.06 }));
    for (var j = 0; j < 9; j++) items.push(it(C.box(0.02, 0.2, 0.02), [-0.8 + j * 0.2, 1.1, -0.48], [116, 128, 136], { floor: true }));
    items.push(it(C.box(0.28, 0.3, 0.014), [-0.86, 1.55, -0.585], [246, 206, 62], { floor: true, spec: 0.1 }));
    items.push(it(C.cylinder(0.035, 0.035, 0.016, 16, true), [-0.86, 1.56, -0.578], [32, 34, 36], { floor: true, rot: [90, 0, 0] }));
    [[0, 0.058], [-0.05, -0.03], [0.05, -0.03]].forEach(function (p) { items.push(it(C.cylinder(0.034, 0.034, 0.016, 16, true), [-0.86 + p[0], 1.55 + p[1], -0.578], [32, 34, 36], { floor: true, rot: [90, 0, 0] })); });
    return { items: items, bg: '#dfe8e4', lights: LIGHTS_COOL, fog: FOG_LIGHT };
  }

  function opticsScene() {
    var items = [], cfg = { floor: [44, 48, 54], wall: [46, 52, 62], wainscot: [38, 44, 52], accent: [70, 108, 188], trim: [84, 94, 108], props: 'tools', window: 'curtain', curtainColor: [34, 38, 46], winColor: [26, 32, 42], frame: [84, 94, 108], mullion: [70, 80, 94], shelf: [62, 70, 82], bracket: [70, 80, 92], top: [24, 28, 33], topSpec: 0.12, edge: [62, 70, 80], cab: [62, 70, 80], kick: [36, 42, 48], drawer: [74, 84, 96], handle: [148, 158, 168], poster: 'laser', clock: false, poolWarm: [255, 222, 168], poolWarmA: 0.1, poolCool: [120, 162, 255] };
    addBase(items, cfg);
    for (var x = -0.84; x <= 0.85; x += 0.21) for (var z = -0.28; z <= 0.39; z += 0.22) items.push(it(C.box(0.016, 0.003, 0.016), [x, 0.851, z], [12, 15, 18], { floor: true }));
    items.push(it(C.box(0.02, 0.02, 0.9), [0.0, 0.858, 0.02], [70, 80, 92], { floor: true, alpha: 0.55 }));
    items.push(it(C.box(1.9, 0.03, 0.02), [0, 1.78, -0.56], [96, 108, 124], { floor: true }));
    return { items: items, bg: '#161b22', lights: LIGHTS_DARK, fog: FOG_DARK };
  }

  function elecScene() {
    var items = [], cfg = { wall: [206, 216, 226], wainscot: [190, 200, 210], accent: [70, 108, 188], props: 'tools', window: 'blinds', top: [38, 44, 50], topSpec: 0.22, cab: [198, 208, 216], drawer: [210, 220, 228], poster: true };
    addBase(items, cfg);
    items.push(it(C.box(1.94, 0.008, 0.84), [0, 0.854, 0.02], [38, 86, 68], { floor: true, spec: 0.1 }));
    items.push(it(C.box(1.46, 0.52, 0.02), [0, 1.53, -0.586], [224, 210, 188], { floor: true, spec: 0.1 }));
    for (var px = -0.6; px <= 0.61; px += 0.12) for (var py = 1.34; py <= 1.73; py += 0.1) items.push(it(C.box(0.012, 0.012, 0.012), [px, py, -0.574], [138, 126, 108], { floor: true }));
    [[-0.42, 1.58, 0.05, 0.26, [64, 72, 82]], [-0.16, 1.54, 0.12, 0.12, [176, 72, 62]], [0.08, 1.58, 0.06, 0.24, [58, 66, 76]], [0.33, 1.53, 0.16, 0.14, [86, 126, 104]], [0.52, 1.56, 0.05, 0.2, [186, 140, 76]]].forEach(function (t) {
      items.push(it(C.box(t[2], t[3], 0.035), [t[0], t[1], -0.555], t[4], { floor: true, spec: 0.3 }));
      items.push(it(C.box(0.012, t[3] * 0.5, 0.04), [t[0], t[1] + t[3] * 0.35, -0.55], [228, 232, 234], { floor: true }));
    });
    items.push(it(C.box(0.04, 0.34, 0.035), [0.27, 1.55, -0.556], [156, 166, 174], { floor: true }));
    items.push(it(C.box(0.2, 0.04, 0.035), [0.27, 1.72, -0.556], [156, 166, 174], { floor: true }));
    pool(items, -0.3, -0.05, 0.9, [240, 246, 255], 0.1);
    return { items: items, bg: '#dde6ea', lights: LIGHTS_COOL, fog: FOG_LIGHT };
  }

  function mechScene() {
    var items = [], cfg = { wall: [214, 220, 224], wainscot: [196, 204, 210], accent: [70, 108, 188], props: 'tools', window: 'blinds', top: [46, 52, 58], cab: [200, 210, 216], poster: true };
    addBase(items, cfg);
    items.push(it(C.box(1.5, 0.035, 0.025), [0, 1.62, -0.58], [156, 166, 174], { floor: true, spec: 0.5 }));
    items.push(it(C.box(1.5, 0.025, 0.025), [0, 1.36, -0.58], [156, 166, 174], { floor: true, spec: 0.5 }));
    [[-0.52, 0.055, 0.09, 1.49], [-0.34, 0.045, 0.075, 1.49], [-0.16, 0.05, 0.11, 1.49], [0.04, 0.06, 0.08, 1.49], [0.24, 0.045, 0.1, 1.49], [0.44, 0.05, 0.07, 1.49]].forEach(function (s) {
      items.push(it(C.cylinder(s[1], s[1], s[2], 12, true), [s[0], s[3], -0.565], [86, 96, 106], { floor: true, spec: 0.5 }));
      items.push(it(C.box(0.018, 0.11, 0.02), [s[0], 1.555, -0.565], [156, 166, 174], { floor: true }));
    });
    items.push(it(C.box(0.24, 0.12, 0.03), [0.62, 1.48, -0.565], [196, 138, 74], { floor: true, spec: 0.25 }));
    items.push(it(C.box(0.64, 0.012, 0.8), [0.0, 0.853, 0.02], [82, 88, 94], { floor: true, spec: 0.2 }));
    return { items: items, bg: '#dde6ea', lights: LIGHTS_BRIGHT, fog: FOG_LIGHT };
  }

  function thermalScene() {
    var items = [], cfg = { wall: [220, 222, 216], wainscot: [204, 206, 198], accent: [70, 108, 188], props: 'thermal', window: 'normal', winColor: [252, 246, 226], winGlow: 1.04, top: [46, 50, 54], cab: [208, 210, 204], poster: true, poolWarm: [255, 228, 178], poolWarmA: 0.16 };
    addBase(items, cfg);
    items.push({ mesh: POOL, pos: [0.52, 1.67, -0.56], scale: 0.5, color: [255, 226, 160], soft: true, alpha: 0.18, decal: 0.5 });
    return { items: items, bg: '#e4e6dd', lights: LIGHTS_WARM, fog: FOG_LIGHT };
  }

  function modernScene() {
    var items = [], cfg = { wall: [196, 204, 214], wainscot: [178, 186, 198], accent: [70, 108, 188], props: 'tools', window: 'blinds', blindColor: [212, 218, 226], top: [34, 40, 48], cab: [188, 196, 206], poster: true, poolWarmA: 0.08 };
    addBase(items, cfg);
    items.push(it(C.box(0.26, 0.24, 0.014), [0.86, 1.55, -0.585], [242, 244, 246], { floor: true }));
    items.push(it(C.cylinder(0.075, 0.075, 0.016, 18, true), [0.86, 1.55, -0.578], [52, 64, 82], { floor: true, rot: [90, 0, 0] }));
    items.push(it(C.box(0.15, 0.008, 0.006), [0.86, 1.55, -0.566], [120, 190, 230], { floor: true, emissive: 1.05 }));
    items.push(it(C.box(0.008, 0.12, 0.006), [0.86, 1.55, -0.566], [120, 190, 230], { floor: true, emissive: 1.05 }));
    return { items: items, bg: '#cfd6de', lights: LIGHTS_DIM, fog: FOG_LIGHT };
  }

  var SUBJ = {
    chem: { accent: [58, 142, 132], wall: [214, 223, 228], wainscot: [198, 211, 216], cab: [202, 211, 216] },
    bio: { accent: [76, 142, 92], wall: [216, 224, 222], wainscot: [200, 212, 208], cab: [204, 214, 210] },
    phy: { accent: [70, 108, 188], wall: [212, 220, 230], wainscot: [196, 206, 218], cab: [200, 210, 220] }
  };
  function baseScene(sub, station) {
    var s = SUBJ[sub] || SUBJ.chem, cfg = {
      wall: s.wall, wainscot: s.wainscot, accent: s.accent, cab: s.cab, props: 'glass', window: 'normal', poster: true,
      top: [44, 50, 56]
    };
    if (sub === 'bio' && station === 'micro') {
      cfg = Object.assign({}, cfg, { wall: [196, 202, 202], wainscot: [178, 186, 188], accent: [104, 118, 146], props: 'specimen', window: 'curtain', winColor: [190, 204, 218], curtainColor: [82, 92, 106], top: [40, 44, 48], cab: [186, 194, 196], drawer: [200, 208, 210], poolWarmA: 0.16 });
      var it1 = []; addBase(it1, cfg);
      it1.push(it(C.box(0.72, 0.012, 0.62), [0.02, 0.854, 0.0], [70, 60, 52], { floor: true, spec: 0.1 }));
      return { items: it1, bg: '#cfd7d7', lights: LIGHTS_WARM, fog: FOG_LIGHT };
    }
    if (sub === 'bio' && station === 'prep') cfg = Object.assign({}, cfg, { top: [42, 48, 52], props: 'glass', glassPal: [[190, 220, 230, 0.55], [190, 220, 230, 0.55], [206, 226, 232, 0.55], [238, 240, 238, 0.82], [110, 168, 130, 0.7], [170, 112, 48, 0.85]] });
    if (sub === 'bio' && station === 'wash') cfg = Object.assign({}, cfg, { tiles: true, props: 'glass', wall: [212, 224, 222], wainscot: [222, 232, 230], grout: [178, 192, 190], top: [148, 158, 162], topSpec: 0.45, edge: [108, 118, 124], cab: [212, 222, 220] });
    if (sub === 'chem' && station === 'instrument') cfg = Object.assign({}, cfg, { tiles: true, props: 'volumetric', window: 'blinds', wall: [230, 236, 236], wainscot: [228, 235, 235], grout: [192, 202, 204], accent: [62, 126, 146], top: [46, 54, 60], cab: [224, 230, 232], drawer: [234, 239, 240], poster: true });
    if (sub === 'chem' && station === 'bench') cfg = Object.assign({}, cfg, { props: 'glass' });
    var items = []; addBase(items, cfg);
    return { items: items, bg: '#dde6ea', lights: sub === 'chem' && station === 'instrument' ? LIGHTS_COOL : LIGHTS_BRIGHT, fog: FOG_LIGHT };
  }
  function build(sub, station) {
    station = station || '';
    if (station === 'hood') return hoodScene();
    if (station === 'culture') return cleanScene();
    if (station === 'optics') return opticsScene();
    if (station === 'elec') return elecScene();
    if (station === 'mech') return mechScene();
    if (station === 'thermal') return thermalScene();
    if (station === 'modern') return modernScene();
    var r = baseScene(sub, station); r.version = '1.1.0';
    return r;
  }
  root.LabBenchEnv = { version: '1.1.0', build: build, stations: ['bench', 'hood', 'instrument', 'prep', 'micro', 'culture', 'wash', 'mech', 'elec', 'optics', 'thermal', 'modern'], lights: { bright: LIGHTS_BRIGHT, cool: LIGHTS_COOL, warm: LIGHTS_WARM, dim: LIGHTS_DIM, dark: LIGHTS_DARK } };
})(typeof window !== 'undefined' ? window : globalThis);
