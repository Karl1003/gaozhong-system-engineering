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
    items.__drawer = { face: drawer, handle: handle, accent: cfg.accent || [58, 142, 132] };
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
  var DR_X = [-0.68, 0, 0.68], DR_Y = 0.712, DR_FACE_Z = 0.451, DR_PULL = 0.335, DR_TRAY_FRONT = 0.431, DR_TRAY_D = 0.585, DR_BASE_Y = 0.666;
  var DM = {
    tube: C.cylinder(0.011, 0.011, 0.16, 10, true), rim: C.cylinder(0.013, 0.013, 0.012, 10, true), rod: C.cylinder(0.0055, 0.0055, 0.27, 8, true),
    beaker: C.cylinder(0.046, 0.046, 0.07, 14, false), disc: C.cylinder(0.048, 0.048, 0.006, 14, true),
    dropTube: C.cylinder(0.006, 0.003, 0.125, 8, false), dropBulb: C.sphere(0.017, 10, 7),
    paper: C.box(0.15, 0.006, 0.15), book: C.box(0.115, 0.016, 0.075), strips: C.box(0.014, 0.002, 0.062),
    spat: C.box(0.16, 0.006, 0.012), blade: C.box(0.055, 0.003, 0.022),
    wood: C.box(0.03, 0.012, 0.17), prong: C.box(0.008, 0.008, 0.09), stopper: C.cylinder(0.013, 0.016, 0.024, 10, true),
    matches: C.box(0.095, 0.026, 0.058), matchLabel: C.box(0.06, 0.004, 0.02), brushH: C.box(0.18, 0.008, 0.012), brushB: C.box(0.045, 0.012, 0.025),
    slideBox: C.box(0.14, 0.03, 0.095), slide: C.box(0.075, 0.003, 0.026), coverBox: C.box(0.055, 0.018, 0.055),
    dish: C.cylinder(0.048, 0.048, 0.016, 16, true), agar: C.cylinder(0.043, 0.043, 0.004, 16, true),
    loopW: C.cylinder(0.003, 0.003, 0.14, 6, false), loopH: C.cylinder(0.008, 0.008, 0.09, 8, true),
    swab: C.cylinder(0.005, 0.005, 0.11, 8, true), bottle: C.cylinder(0.028, 0.024, 0.085, 12, true), cap: C.cylinder(0.022, 0.022, 0.022, 12, true),
    forceps: C.box(0.006, 0.008, 0.20), marker: C.cylinder(0.008, 0.008, 0.14, 8, true),
    wire: C.cylinder(0.006, 0.006, 0.28, 8, true), clip: C.box(0.028, 0.018, 0.04), jaw: C.box(0.018, 0.012, 0.03),
    weight: C.cylinder(0.035, 0.035, 0.034, 14, true), weightS: C.cylinder(0.025, 0.025, 0.026, 14, true), weightT: C.cylinder(0.008, 0.008, 0.014, 8, true),
    spring: C.cylinder(0.016, 0.016, 0.11, 10, true), driver: C.box(0.19, 0.012, 0.016), tip: C.box(0.085, 0.004, 0.005),
    lens: C.cylinder(0.035, 0.035, 0.008, 14, true), frame: C.cylinder(0.039, 0.039, 0.004, 14, true), cloth: C.box(0.12, 0.014, 0.11),
    bulb: C.sphere(0.022, 10, 7), bulbB: C.cylinder(0.014, 0.014, 0.022, 10, true), fuse: C.cylinder(0.011, 0.011, 0.06, 10, true),
    tape: C.cylinder(0.044, 0.044, 0.025, 16, true), tapeH: C.cylinder(0.02, 0.02, 0.027, 14, true),
    thermo: C.cylinder(0.006, 0.006, 0.24, 8, true), thermoB: C.sphere(0.012, 8, 6), stirrer: C.cylinder(0.005, 0.005, 0.22, 8, true),
    block: C.box(0.07, 0.03, 0.07), hookS: C.cylinder(0.005, 0.005, 0.05, 8, true)
  };
  function glass(a) { return { alpha: a, spec: 0.6 }; }
  function tubePair(parts, dx, depth, col) {
    parts.push({ m: DM.tube, dx: dx, depth: depth, dy: 0.012, col: col, o: { alpha: 0.55, spec: 0.6, rot: [0, 0, 90] } });
    parts.push({ m: DM.rim, dx: dx + 0.074, depth: depth, dy: 0.012, col: col, o: { alpha: 0.72, spec: 0.7, rot: [0, 0, 90] } });
    parts.push({ m: DM.rim, dx: dx - 0.074, depth: depth, dy: 0.012, col: col, o: { alpha: 0.72, spec: 0.7, rot: [0, 0, 90] } });
  }
  function slideParts(parts, dx, depth) {
    parts.push({ m: DM.slideBox, dx: dx, depth: depth, dy: 0.015, col: [72, 98, 126], o: { spec: 0.25 } });
    parts.push({ m: DM.slide, dx: dx - 0.02, depth: depth, dy: 0.032, col: [214, 236, 244], o: { alpha: 0.58, spec: 0.7, rot: [0, 14, 0] } });
    parts.push({ m: DM.slide, dx: dx + 0.025, depth: depth, dy: 0.032, col: [214, 236, 244], o: { alpha: 0.58, spec: 0.7, rot: [0, -9, 0] } });
  }
  function dishParts(parts, dx, depth, agarCol) {
    parts.push({ m: DM.dish, dx: dx, depth: depth, dy: 0.008, col: [204, 228, 236], o: { alpha: 0.45, spec: 0.6 } });
    parts.push({ m: DM.agar, dx: dx, depth: depth, dy: 0.014, col: agarCol });
    parts.push({ m: DM.dish, dx: dx + 0.012, depth: depth - 0.005, dy: 0.024, col: [204, 228, 236], o: { alpha: 0.42, spec: 0.6 } });
  }
  function wireParts(parts, dx, depth, col, rot) {
    parts.push({ m: DM.wire, dx: dx, depth: depth, dy: 0.008, col: col, o: { spec: 0.25, rot: [0, rot || 18, 90] } });
    parts.push({ m: DM.clip, dx: dx + 0.12, depth: depth + 0.035, dy: 0.01, col: [32, 36, 42], o: { spec: 0.35, rot: [0, rot || 18, 0] } });
    parts.push({ m: DM.jaw, dx: dx + 0.12, depth: depth + 0.01, dy: 0.01, col: [188, 156, 74], o: { rot: [0, rot || 18, 0] } });
    parts.push({ m: DM.clip, dx: dx - 0.12, depth: depth - 0.03, dy: 0.01, col: [32, 36, 42], o: { spec: 0.35, rot: [0, rot || 18, 0] } });
  }
  function weightParts(parts, dx, depth, small) {
    var m = small ? DM.weightS : DM.weight, h = small ? 0.026 : 0.034;
    parts.push({ m: m, dx: dx, depth: depth, dy: h / 2, col: [176, 146, 84], o: { spec: 0.75 } });
    parts.push({ m: DM.weightT, dx: dx, depth: depth, dy: h + 0.006, col: [196, 168, 102], o: { spec: 0.75 } });
  }
  function toolsParts(parts, dx, depth) {
    parts.push({ m: DM.driver, dx: dx, depth: depth, dy: 0.008, col: [164, 64, 52], o: { spec: 0.25, rot: [0, -14, 0] } });
    parts.push({ m: DM.tip, dx: dx + 0.135, depth: depth + 0.03, dy: 0.008, col: [186, 194, 200], o: { spec: 0.7, rot: [0, -14, 0] } });
  }
  function drawerSpec(sub, station) {
    var chem = [
      { label: '玻璃仪器', contents: [
        { name: '试管×2', parts: (function () { var p = []; tubePair(p, -0.12, 0.13, [196, 224, 236]); tubePair(p, -0.12, 0.25, [196, 224, 236]); return p; })() },
        { name: '玻璃棒', parts: [{ m: DM.rod, dx: 0.09, depth: 0.12, dy: 0.006, col: [206, 230, 238], o: { alpha: 0.62, spec: 0.65, rot: [0, 0, 90] } }] },
        { name: '小烧杯', parts: [{ m: DM.beaker, dx: -0.03, depth: 0.33, dy: 0.038, col: [204, 228, 238], o: glass(0.42) }, { m: DM.disc, dx: -0.03, depth: 0.33, dy: 0.004, col: [204, 228, 238], o: { alpha: 0.6, spec: 0.6 } }] },
        { name: '胶头滴管', parts: [{ m: DM.dropTube, dx: 0.17, depth: 0.30, dy: 0.008, col: [206, 230, 238], o: { alpha: 0.55, spec: 0.6, rot: [0, 0, -90] } }, { m: DM.dropBulb, dx: 0.17 + 0.072, depth: 0.30, dy: 0.018, col: [176, 62, 54], o: { spec: 0.25 } }] }
      ] },
      { label: '耗材与试纸', contents: [
        { name: '滤纸叠', parts: [{ m: DM.paper, dx: -0.12, depth: 0.13, dy: 0.004, col: [242, 240, 232], o: { rot: [0, 9, 0] } }, { m: DM.paper, dx: -0.12, depth: 0.13, dy: 0.011, col: [236, 233, 222], o: { rot: [0, -5, 0] } }] },
        { name: 'pH 试纸本', parts: [{ m: DM.book, dx: 0.11, depth: 0.13, dy: 0.009, col: [206, 170, 66], o: { spec: 0.12 } }, { m: DM.matchLabel, dx: 0.11, depth: 0.13, dy: 0.019, col: [244, 238, 214], o: { rot: [0, 0, 0] } }, { m: DM.strips, dx: 0.07, depth: 0.25, dy: 0.002, col: [226, 190, 72], o: { rot: [0, 32, 0] } }] },
        { name: '吸水纸', parts: [{ m: DM.paper, dx: 0.11, depth: 0.33, dy: 0.006, col: [226, 238, 246], o: { rot: [0, 4, 0] } }] },
        { name: '药匙', parts: [{ m: DM.spat, dx: -0.10, depth: 0.30, dy: 0.005, col: [190, 198, 204], o: { spec: 0.7 } }, { m: DM.blade, dx: 0.015, depth: 0.30, dy: 0.005, col: [190, 198, 204], o: { spec: 0.7 } }] }
      ] },
      { label: '工具与夹具', contents: [
        { name: '试管夹', parts: [{ m: DM.wood, dx: -0.15, depth: 0.15, dy: 0.008, col: [168, 118, 64], o: { rot: [0, 16, 0] } }, { m: DM.prong, dx: -0.095, depth: 0.11, dy: 0.008, col: [182, 190, 198], o: { spec: 0.65, rot: [0, 16, 0] } }, { m: DM.prong, dx: -0.062, depth: 0.10, dy: 0.008, col: [182, 190, 198], o: { spec: 0.65, rot: [0, 16, 0] } }] },
        { name: '橡胶塞×2', parts: [{ m: DM.stopper, dx: 0.05, depth: 0.12, dy: 0.012, col: [64, 68, 72], o: { spec: 0.2 } }, { m: DM.stopper, dx: 0.11, depth: 0.175, dy: 0.012, col: [64, 68, 72], o: { spec: 0.2 } }] },
        { name: '火柴盒', parts: [{ m: DM.matches, dx: 0.16, depth: 0.30, dy: 0.013, col: [176, 86, 62], o: { spec: 0.12 } }, { m: DM.matchLabel, dx: 0.16, depth: 0.30, dy: 0.028, col: [240, 226, 196] }] },
        { name: '小毛刷', parts: [{ m: DM.brushH, dx: -0.08, depth: 0.36, dy: 0.006, col: [168, 118, 64], o: { rot: [0, 6, 0] } }, { m: DM.brushB, dx: 0.035, depth: 0.37, dy: 0.008, col: [222, 218, 204], o: { rot: [0, 6, 0] } }] }
      ] }
    ];
    if (station === 'instrument') { chem[0].label = '量器与滴管'; chem[1].label = '称量与试纸'; chem[2].label = '配件与夹具'; }
    if (station === 'hood') { chem[2].label = '夹具与防护'; }
    if (sub === 'chem') return chem;
    if (sub === 'bio') {
      var bio = [
        { label: '载玻片与盖玻片', contents: [
          { name: '载玻片盒', parts: (function () { var p = []; slideParts(p, -0.12, 0.14); return p; })() },
          { name: '载玻片×3', parts: [{ m: DM.slide, dx: 0.03, depth: 0.12, dy: 0.004, col: [214, 236, 244], o: { alpha: 0.55, spec: 0.7, rot: [0, 8, 0] } }, { m: DM.slide, dx: 0.04, depth: 0.17, dy: 0.008, col: [214, 236, 244], o: { alpha: 0.55, spec: 0.7, rot: [0, -6, 0] } }, { m: DM.slide, dx: 0.035, depth: 0.22, dy: 0.012, col: [214, 236, 244], o: { alpha: 0.55, spec: 0.7, rot: [0, 4, 0] } }] },
          { name: '盖玻片盒', parts: [{ m: DM.coverBox, dx: -0.13, depth: 0.32, dy: 0.012, col: [176, 204, 220], o: { alpha: 0.5, spec: 0.55 } }, { m: DM.slide, dx: -0.13, depth: 0.32, dy: 0.024, col: [222, 240, 248], o: { alpha: 0.55, spec: 0.7, rot: [0, 20, 0] } }] },
          { name: '擦镜纸', parts: [{ m: DM.cloth, dx: 0.13, depth: 0.34, dy: 0.008, col: [178, 204, 214], o: { rot: [0, 10, 0] } }] }
        ] },
        { label: '取样与染色', contents: [
          { name: '培养皿×2', parts: (function () { var p = []; dishParts(p, -0.13, 0.15, [214, 192, 110]); return p; })() },
          { name: '染色液滴瓶', parts: [{ m: DM.bottle, dx: 0.11, depth: 0.14, dy: 0.044, col: [188, 110, 44], o: { alpha: 0.78, spec: 0.35 } }, { m: DM.cap, dx: 0.11, depth: 0.14, dy: 0.096, col: [64, 68, 72], o: { spec: 0.25 } }] },
          { name: '镊子', parts: [{ m: DM.forceps, dx: 0.08, depth: 0.32, dy: 0.006, col: [182, 190, 198], o: { spec: 0.7, rot: [0, -20, 0] } }, { m: DM.forceps, dx: 0.105, depth: 0.32, dy: 0.008, col: [182, 190, 198], o: { spec: 0.7, rot: [0, -20, 0] } }] },
          { name: '棉签', parts: [{ m: DM.swab, dx: -0.13, depth: 0.31, dy: 0.008, col: [236, 230, 214], o: { rot: [0, 0, 90] } }, { m: DM.swab, dx: -0.12, depth: 0.36, dy: 0.008, col: [236, 230, 214], o: { rot: [0, 12, 90] } }] }
        ] },
        { label: '接种与标记', contents: [
          { name: '接种环', parts: [{ m: DM.loopW, dx: -0.12, depth: 0.16, dy: 0.008, col: [184, 192, 198], o: { spec: 0.7, rot: [0, 12, 90] } }, { m: DM.loopH, dx: -0.03, depth: 0.19, dy: 0.01, col: [54, 104, 164], o: { rot: [0, 12, 90] } }] },
          { name: '记号笔', parts: [{ m: DM.marker, dx: 0.09, depth: 0.13, dy: 0.009, col: [46, 54, 62], o: { rot: [0, 0, 90] } }] },
          { name: '培养皿', parts: (function () { var p = []; dishParts(p, 0.06, 0.32, [196, 144, 120]); return p; })() },
          { name: '棉球盒', parts: [{ m: DM.block, dx: -0.13, depth: 0.34, dy: 0.015, col: [206, 222, 228], o: { alpha: 0.6, spec: 0.4 } }, { m: DM.agar, dx: -0.13, depth: 0.34, dy: 0.029, col: [244, 244, 238], o: { scale: 0.78 } }] }
        ] }
      ];
      if (station === 'culture') { bio[1].label = '培养皿与耗材'; bio[2].label = '消毒与接种'; }
      return bio;
    }
    if (station === 'optics') return [
      { label: '镜头与滤光片', contents: [
        { name: '凸透镜×2', parts: [{ m: DM.lens, dx: -0.12, depth: 0.14, dy: 0.036, col: [192, 228, 242], o: { alpha: 0.55, spec: 0.75, rot: [90, 0, 0] } }, { m: DM.lens, dx: 0.01, depth: 0.18, dy: 0.036, col: [192, 228, 242], o: { alpha: 0.55, spec: 0.75, rot: [90, 0, 0] } }] },
        { name: '滤光片×2', parts: [{ m: DM.frame, dx: 0.15, depth: 0.13, dy: 0.04, col: [92, 126, 182], o: { alpha: 0.6, spec: 0.5, rot: [90, 0, 0] } }, { m: DM.frame, dx: 0.15, depth: 0.22, dy: 0.04, col: [180, 92, 82], o: { alpha: 0.6, spec: 0.5, rot: [90, 0, 0] } }] }
      ] },
      { label: '光具座配件', contents: [
        { name: '滑块×2', parts: [{ m: DM.block, dx: -0.13, depth: 0.14, dy: 0.015, col: [84, 98, 118], o: { spec: 0.35 } }, { m: DM.block, dx: 0.03, depth: 0.18, dy: 0.015, col: [84, 98, 118], o: { spec: 0.35 } }] },
        { name: '遮光板', parts: [{ m: DM.board || C.box(0.14, 0.035, 0.012), dx: 0.13, depth: 0.30, dy: 0.018, col: [54, 62, 74], o: { spec: 0.2 } }] },
        { name: '白屏布', parts: [{ m: DM.cloth, dx: -0.1, depth: 0.34, dy: 0.008, col: [232, 234, 228], o: { rot: [0, 8, 0] } }] }
      ] },
      { label: '小工具与擦镜布', contents: [
        { name: '螺丝刀', parts: (function () { var p = []; toolsParts(p, -0.08, 0.16); return p; })() },
        { name: '擦镜布', parts: [{ m: DM.cloth, dx: 0.12, depth: 0.30, dy: 0.008, col: [104, 132, 168], o: { rot: [0, 12, 0] } }] },
        { name: '电工胶带', parts: [{ m: DM.tape, dx: -0.1, depth: 0.34, dy: 0.0125, col: [42, 46, 52], o: { spec: 0.15 } }, { m: DM.tapeH, dx: -0.1, depth: 0.34, dy: 0.0125, col: [212, 204, 178] }] }
      ] }
    ];
    if (station === 'elec') return [
      { label: '导线与夹子', contents: [
        { name: '导线×3', parts: (function () { var p = []; wireParts(p, -0.1, 0.12, [176, 58, 52], 12); wireParts(p, -0.1, 0.20, [38, 42, 48], -8); wireParts(p, -0.1, 0.28, [206, 162, 62], 18); return p; })() },
        { name: '鳄鱼夹×2', parts: [{ m: DM.clip, dx: 0.18, depth: 0.15, dy: 0.009, col: [36, 40, 46], o: { spec: 0.3 } }, { m: DM.clip, dx: 0.19, depth: 0.22, dy: 0.009, col: [176, 58, 52], o: { spec: 0.3 } }] }
      ] },
      { label: '灯泡与保险丝', contents: [
        { name: '小灯泡×2', parts: [{ m: DM.bulb, dx: -0.13, depth: 0.14, dy: 0.022, col: [212, 228, 234], o: { alpha: 0.55, spec: 0.7 } }, { m: DM.bulbB, dx: -0.13, depth: 0.14, dy: 0.011, col: [176, 152, 84], o: { spec: 0.7 } }, { m: DM.bulb, dx: 0.0, depth: 0.18, dy: 0.022, col: [212, 228, 234], o: { alpha: 0.55, spec: 0.7 } }, { m: DM.bulbB, dx: 0.0, depth: 0.18, dy: 0.011, col: [176, 152, 84], o: { spec: 0.7 } }] },
        { name: '保险丝×2', parts: [{ m: DM.fuse, dx: 0.14, depth: 0.13, dy: 0.008, col: [212, 226, 234], o: { alpha: 0.6, spec: 0.55, rot: [0, 0, 90] } }, { m: DM.fuse, dx: 0.14, depth: 0.2, dy: 0.008, col: [212, 226, 234], o: { alpha: 0.6, spec: 0.55, rot: [0, 10, 90] } }] }
      ] },
      { label: '小工具与胶带', contents: [
        { name: '螺丝刀', parts: (function () { var p = []; toolsParts(p, -0.08, 0.16); return p; })() },
        { name: '电工胶带', parts: [{ m: DM.tape, dx: 0.13, depth: 0.3, dy: 0.0125, col: [42, 46, 52], o: { spec: 0.15 } }, { m: DM.tapeH, dx: 0.13, depth: 0.3, dy: 0.0125, col: [212, 204, 178] }] },
        { name: '擦镜布', parts: [{ m: DM.cloth, dx: -0.12, depth: 0.34, dy: 0.008, col: [178, 196, 206] }] }
      ] }
    ];
    if (station === 'mech') return [
      { label: '砝码与挂钩', contents: [
        { name: '砝码×3', parts: (function () { var p = []; weightParts(p, -0.14, 0.13, false); weightParts(p, -0.04, 0.16, true); weightParts(p, 0.06, 0.14, true); return p; })() },
        { name: '挂钩×2', parts: [{ m: DM.hookS, dx: 0.16, depth: 0.13, dy: 0.005, col: [182, 190, 198], o: { spec: 0.7, rot: [0, 0, 90] } }, { m: DM.hookS, dx: 0.16, depth: 0.2, dy: 0.005, col: [182, 190, 198], o: { spec: 0.7, rot: [0, 0, 90] } }] }
      ] },
      { label: '弹簧与细线', contents: [
        { name: '弹簧×2', parts: [{ m: DM.spring, dx: -0.13, depth: 0.14, dy: 0.017, col: [166, 176, 184], o: { spec: 0.6, rot: [0, 0, 90] } }, { m: DM.spring, dx: -0.13, depth: 0.25, dy: 0.017, col: [166, 176, 184], o: { spec: 0.6, rot: [0, 0, 90] } }] },
        { name: '细线轴', parts: [{ m: DM.tape, dx: 0.12, depth: 0.15, dy: 0.0125, col: [226, 220, 196], o: { spec: 0.1 } }, { m: DM.tapeH, dx: 0.12, depth: 0.15, dy: 0.0125, col: [148, 130, 96] }] }
      ] },
      { label: '工具与胶带', contents: [
        { name: '螺丝刀', parts: (function () { var p = []; toolsParts(p, -0.08, 0.16); return p; })() },
        { name: '电工胶带', parts: [{ m: DM.tape, dx: 0.13, depth: 0.3, dy: 0.0125, col: [42, 46, 52], o: { spec: 0.15 } }, { m: DM.tapeH, dx: 0.13, depth: 0.3, dy: 0.0125, col: [212, 204, 178] }] },
        { name: '擦拭布', parts: [{ m: DM.cloth, dx: -0.12, depth: 0.34, dy: 0.008, col: [178, 196, 206] }] }
      ] }
    ];
    if (station === 'thermal') return [
      { label: '温度计与搅拌', contents: [
        { name: '温度计', parts: [{ m: DM.thermo, dx: -0.12, depth: 0.16, dy: 0.008, col: [206, 230, 238], o: { alpha: 0.62, spec: 0.65, rot: [0, 0, 90] } }, { m: DM.thermoB, dx: -0.24, depth: 0.16, dy: 0.013, col: [196, 58, 48], o: {} }] },
        { name: '玻璃搅拌器', parts: [{ m: DM.stirrer, dx: 0.09, depth: 0.18, dy: 0.006, col: [206, 230, 238], o: { alpha: 0.62, spec: 0.65, rot: [0, -8, 90] } }] }
      ] },
      { label: '砝码与量热配件', contents: [
        { name: '砝码×3', parts: (function () { var p = []; weightParts(p, -0.14, 0.13, false); weightParts(p, -0.04, 0.16, true); weightParts(p, 0.06, 0.14, true); return p; })() },
        { name: '隔热垫', parts: [{ m: DM.block, dx: 0.14, depth: 0.28, dy: 0.01, col: [92, 86, 78], o: { spec: 0.08 } }] }
      ] },
      { label: '工具与擦拭布', contents: [
        { name: '螺丝刀', parts: (function () { var p = []; toolsParts(p, -0.08, 0.16); return p; })() },
        { name: '擦拭布', parts: [{ m: DM.cloth, dx: 0.1, depth: 0.3, dy: 0.008, col: [178, 196, 206] }] },
        { name: '电工胶带', parts: [{ m: DM.tape, dx: -0.12, depth: 0.34, dy: 0.0125, col: [42, 46, 52], o: { spec: 0.15 } }, { m: DM.tapeH, dx: -0.12, depth: 0.34, dy: 0.0125, col: [212, 204, 178] }] }
      ] }
    ];
    return [
      { label: '导线与夹子', contents: [
        { name: '导线×3', parts: (function () { var p = []; wireParts(p, -0.1, 0.12, [176, 58, 52], 12); wireParts(p, -0.1, 0.20, [38, 42, 48], -8); wireParts(p, -0.1, 0.28, [206, 162, 62], 18); return p; })() },
        { name: '鳄鱼夹×2', parts: [{ m: DM.clip, dx: 0.18, depth: 0.15, dy: 0.009, col: [36, 40, 46], o: { spec: 0.3 } }, { m: DM.clip, dx: 0.19, depth: 0.22, dy: 0.009, col: [176, 58, 52], o: { spec: 0.3 } }] }
      ] },
      { label: '砝码与配件', contents: [
        { name: '砝码×3', parts: (function () { var p = []; weightParts(p, -0.14, 0.13, false); weightParts(p, -0.04, 0.16, true); weightParts(p, 0.06, 0.14, true); return p; })() },
        { name: '备用透镜', parts: [{ m: DM.lens, dx: 0.15, depth: 0.22, dy: 0.036, col: [192, 228, 242], o: { alpha: 0.55, spec: 0.75, rot: [90, 0, 0] } }] }
      ] },
      { label: '工具与镜头布', contents: [
        { name: '螺丝刀', parts: (function () { var p = []; toolsParts(p, -0.08, 0.16); return p; })() },
        { name: '擦镜布', parts: [{ m: DM.cloth, dx: 0.12, depth: 0.3, dy: 0.008, col: [104, 132, 168] }] },
        { name: '电工胶带', parts: [{ m: DM.tape, dx: -0.1, depth: 0.34, dy: 0.0125, col: [42, 46, 52], o: { spec: 0.15 } }, { m: DM.tapeH, dx: -0.1, depth: 0.34, dy: 0.0125, col: [212, 204, 178] }] }
      ] }
    ];
  }
  var SPEC_CACHE = {};
  function specFor(sub, station) { var k = sub + '|' + station; if (!SPEC_CACHE[k]) SPEC_CACHE[k] = drawerSpec(sub, station); return SPEC_CACHE[k]; }
  function drawerDefs(sub, station) {
    var sp = specFor(sub, station), out = [];
    for (var i = 0; i < 3; i++) {
      out.push({ id: i === 0 ? 'left' : (i === 1 ? 'mid' : 'right'), index: i, label: sp[i].label, x: DR_X[i], y: DR_Y, w: 0.62, h: 0.118, faceZ: DR_FACE_Z, pull: DR_PULL, contents: sp[i].contents.map(function (c) { return c.name; }) });
    }
    return out;
  }
  function drawerItems(style, sub, station, openMap, t) {
    var items = [], sp = specFor(sub, station), st = style || { face: [214, 222, 226], handle: [130, 140, 148], accent: [58, 142, 122] };
    for (var i = 0; i < 3; i++) {
      var x = DR_X[i], id = i === 0 ? 'left' : (i === 1 ? 'mid' : 'right');
      var p = openMap ? Number(openMap[id] || 0) : 0;
      var off = p * DR_PULL, zf = DR_FACE_Z + off, zb = DR_TRAY_FRONT + off, face = st.face, handle = st.handle, accent = st.accent;
      items.push(it(C.box(0.62, 0.118, 0.018), [x, DR_Y, zf], face, { floor: true, spec: 0.16 }));
      items.push(it(C.box(0.58, 0.006, 0.004), [x, DR_Y + 0.049, zf + 0.011], [236, 242, 244], { floor: true, spec: 0.35 }));
      items.push(it(C.box(0.20, 0.038, 0.004), [x - 0.10, DR_Y + 0.012, zf + 0.011], [244, 241, 228], { floor: true, spec: 0.06 }));
      items.push(it(C.box(0.025, 0.038, 0.005), [x - 0.198, DR_Y + 0.012, zf + 0.012], accent, { floor: true, spec: 0.1 }));
      items.push(it(C.box(0.11, 0.004, 0.005), [x - 0.105, DR_Y + 0.019, zf + 0.013], [72, 84, 92], { floor: true }));
      items.push(it(C.box(0.075, 0.004, 0.005), [x - 0.11, DR_Y + 0.006, zf + 0.013], [116, 128, 136], { floor: true }));
      items.push(it(C.box(0.17, 0.014, 0.022), [x, DR_Y - 0.036, zf + 0.020], handle, { floor: true, spec: 0.6 }));
      items.push(it(C.box(0.016, 0.016, 0.016), [x - 0.068, DR_Y - 0.036, zf + 0.010], handle, { floor: true, spec: 0.5 }));
      items.push(it(C.box(0.016, 0.016, 0.016), [x + 0.068, DR_Y - 0.036, zf + 0.010], handle, { floor: true, spec: 0.5 }));
      if (p <= 0.01) continue;
      var tc = [Math.round(face[0] * 0.8), Math.round(face[1] * 0.8), Math.round(face[2] * 0.8)];
      items.push(it(C.box(0.585, 0.012, DR_TRAY_D), [x, 0.658, zb - DR_TRAY_D / 2], tc, { floor: true, spec: 0.1 }));
      items.push(it(C.box(0.558, 0.003, 0.556), [x, 0.6655, zb - DR_TRAY_D / 2], [76, 88, 96], { floor: true, spec: 0.02 }));
      [-0.291, 0.291].forEach(function (dx) { items.push(it(C.box(0.012, 0.072, DR_TRAY_D), [x + dx, 0.692, zb - DR_TRAY_D / 2], tc, { floor: true, spec: 0.1 })); });
      items.push(it(C.box(0.585, 0.072, 0.012), [x, 0.692, zb - DR_TRAY_D + 0.006], tc, { floor: true, spec: 0.1 }));
      [-0.305, 0.305].forEach(function (dx) { items.push(it(C.box(0.010, 0.018, 0.50), [x + dx, 0.668, zb - 0.27], [146, 156, 164], { floor: true, spec: 0.55 })); });
      var set = sp[i];
      for (var ci = 0; ci < set.contents.length; ci++) {
        var parts = set.contents[ci].parts || [];
        for (var pi = 0; pi < parts.length; pi++) {
          var part = parts[pi], opts = { floor: true };
          if (part.o) for (var k in part.o) if (Object.prototype.hasOwnProperty.call(part.o, k)) opts[k] = part.o[k];
          items.push(it(part.m, [x + part.dx, DR_BASE_Y + part.dy, zb - part.depth], part.col, opts));
        }
      }
    }
    return items;
  }
  function build(sub, station) {
    station = station || '';
    var r;
    if (station === 'hood') r = hoodScene();
    else if (station === 'culture') r = cleanScene();
    else if (station === 'optics') r = opticsScene();
    else if (station === 'elec') r = elecScene();
    else if (station === 'mech') r = mechScene();
    else if (station === 'thermal') r = thermalScene();
    else if (station === 'modern') r = modernScene();
    else r = baseScene(sub, station);
    r.drawerStyle = r.items.__drawer || { face: [214, 222, 226], handle: [130, 140, 148], accent: [58, 142, 122] };
    r.drawers = drawerDefs(sub, station);
    r.version = '1.2.0';
    return r;
  }
  root.LabBenchEnv = { version: '1.2.0', build: build, drawerItems: drawerItems, drawerDefs: drawerDefs, stations: ['bench', 'hood', 'instrument', 'prep', 'micro', 'culture', 'wash', 'mech', 'elec', 'optics', 'thermal', 'modern'], lights: { bright: LIGHTS_BRIGHT, cool: LIGHTS_COOL, warm: LIGHTS_WARM, dim: LIGHTS_DIM, dark: LIGHTS_DARK } };
})(typeof window !== 'undefined' ? window : globalThis);
