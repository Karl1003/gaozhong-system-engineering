(function () {
  'use strict';
  var root = window, C = root.FullLab3DCore, M = root.LabBenchModels, K = root.LabBenchRecipes;
  if (!C || !M || !K || !root.document) return;
  var TABLE_Y = 0.85;
  var DEF_VIEW = { yaw: -Math.PI / 2 + 0.36, pitch: -0.52, zoom: 1 };
  var SHADOW_MESH = C.cylinder(1, 1, 0.002, 22, true);
  var LIGHTS = {
    ambient: 0.6,
    dir: [{ dir: C.norm([-0.35, 0.82, 0.5]), i: 0.55 }, { dir: C.norm([0.55, 0.4, 0.45]), i: 0.2 }],
    point: [{ pos: [0.1, 1.55, 0.55], i: 0.42, k: 1.0 }, { pos: [-0.85, 1.45, 0.35], i: 0.28, k: 1.2 }]
  };
  var FOG = { color: [221, 230, 234], near: 20, far: 60 };
  var V = {
    open: false, mainOn: false, station: null, api: null, tasks: [], task: null, S: null,
    env: [], envSub: null, items: [], objs: [], labelEls: {}, sel: null,
    cam: null, cssW: 960, cssH: 560, dpr: 1, yaw: DEF_VIEW.yaw, pitch: DEF_VIEW.pitch, zoom: 1, fit: 1.54,
    press: null, drag: null, orbit: null, dirty: true, raf: 0, lastDraw: 0, toastTimer: 0,
    el: null, canvas: null, ctx: null, ro: null, keysBound: false
  };
  function $(id) { return root.document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function call(fn, ctx, args, fb) { if (typeof fn !== 'function') return fb; try { return fn.apply(ctx, args || []); } catch (e) { if (root.console && root.console.warn) root.console.warn('[LabBenchWork]', e); return fb; } }
  function findObj(S, uid) { if (!S || !S.objs) return null; for (var i = 0; i < S.objs.length; i++) if (S.objs[i].uid === uid) return S.objs[i]; return null; }
  function entry(uid) { for (var i = 0; i < V.objs.length; i++) if (V.objs[i].o.uid === uid) return V.objs[i]; return null; }
  function keyFor(def) { return V.station.id + ':' + def.id; }

  function handles(st) { return !!(st && K.byStation(st.id).length > 0 && M.count() > 0); }

  function ensureDom() {
    if (V.el) return;
    var o = root.document.createElement('div'); o.id = 'lbw'; o.className = 'lbw'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML =
      '<div class="lbw-top">' +
        '<div class="lbw-title"><span class="lbw-badge">台面操作模式</span><b class="lbw-station" id="lbwStation"></b><span class="lbw-sub" id="lbwSub"></span></div>' +
        '<div class="lbw-top-actions">' +
          '<button type="button" class="lbw-tbtn" data-lbw="cam-reset">复位视角</button>' +
          '<button type="button" class="lbw-tbtn" data-lbw="help">操作说明</button>' +
          '<button type="button" class="lbw-tbtn lbw-leave" data-lbw="leave">离开实验台 · Esc</button>' +
        '</div>' +
      '</div>' +
      '<div class="lbw-main" id="lbwMain">' +
        '<aside class="lbw-left">' +
          '<section class="lbw-card"><div class="lbw-ch">实验卡 <span id="lbwTaskCount"></span></div><div id="lbwTasks"></div></section>' +
          '<section class="lbw-card"><div class="lbw-ch">实验便签 <em id="lbwNoteBadge" hidden>已记录</em></div><div id="lbwNote"></div></section>' +
        '</aside>' +
        '<section class="lbw-stage" id="lbwStage">' +
          '<div class="lbw-wrap" id="lbwWrap">' +
            '<canvas class="lbw-canvas" id="lbwCanvas" tabindex="0"></canvas>' +
            '<div class="lbw-labels" id="lbwLabels"></div>' +
            '<div class="lbw-tip"><b>直接动手</b>：拖物件摆放；拖到另一件上松手（试剂瓶→烧杯、装片→显微镜）；空白拖动转视角，滚轮缩放</div>' +
            '<div class="lbw-toast" id="lbwToast"></div>' +
            '<div class="lbw-inset" id="lbwInset"><h5>目镜视野 <span id="lbwInsetSub"></span></h5><canvas id="lbwInsetCv" width="320" height="210"></canvas></div>' +
            '<div class="lbw-hint"><span class="num" id="lbwStepNum"></span><div class="txt"><b id="lbwStepText"></b><span id="lbwStepHint"></span></div></div>' +
          '</div>' +
          '<div class="lbw-modal" id="lbwHelp"><div class="lbw-modal-card">' +
            '<h3>台面操作说明</h3><ul>' +
              '<li><b>选实验：</b>左栏「实验卡」切换本工位承接的不同实验，每个实验独立保存进度。</li>' +
              '<li><b>直接拖：</b>按住台面上可移动的物件拖动摆放；拖到另一件上松手即执行操作（试剂瓶→烧杯倾倒、玻璃棒→烧杯搅拌、电极→烧杯、装片→显微镜、培养皿→培养箱/灭菌锅、烧杯→量热器）。</li>' +
              '<li><b>点选操作：</b>在台面上单击物件，右栏显示名称、用途与当前可执行的动作；点动作按钮即可调节参数或执行一步操作。固定仪器（导轨、电源、开关、激光器、动镜等）也能点选。</li>' +
              '<li><b>看结果：</b>右栏「读数与现象」实时刷新；完成步骤后出现实验结论，点「记入记录本」保存到实验记录本。</li>' +
              '<li><b>视角：</b>在空白处拖动旋转视角，滚轮缩放，双击空白处或点「复位视角」还原。</li>' +
              '<li><b>生物显微镜：</b>装片、对光后，右下角出现「目镜视野」，旋转准焦螺旋时清晰度实时变化。</li>' +
              '<li><b>离开：</b>按 Esc 或「离开实验台」返回 3D 漫游；台面操作期间不响应 WASD 行走。</li>' +
            '</ul><button type="button" data-lbw="close-help">知道了</button>' +
          '</div></div>' +
        '</section>' +
        '<aside class="lbw-right">' +
          '<section class="lbw-card"><div class="lbw-ch">选中物件 <span>点台面物件</span></div><div id="lbwSelBody"></div></section>' +
          '<section class="lbw-card"><div class="lbw-ch">读数与现象</div><div id="lbwReads"></div></section>' +
          '<section class="lbw-card"><div class="lbw-ch">实验结论与记录</div><div id="lbwResult"></div><button type="button" class="lbw-redo" data-lbw="redo">重做本实验（清空台面）</button></section>' +
        '</aside>' +
      '</div>' +
      '<div class="lbw-gate" id="lbwGate"><div class="lbw-gate-card"><h3><i>!</i>个人防护未就绪</h3><p id="lbwGateText"></p><div class="lbw-gate-items" id="lbwGateItems"></div><div class="lbw-gate-row"><button type="button" class="lbw-gbtn" data-lbw="gate-ppe">一键穿戴并进入</button><button type="button" class="lbw-gbtn ghost" data-lbw="gate-back">返回 3D 漫游</button></div></div></div>';
    root.document.body.appendChild(o);
    V.el = o;
    V.canvas = $('lbwCanvas'); V.ctx = V.canvas.getContext('2d');
    o.addEventListener('click', onClick);
    V.canvas.addEventListener('pointerdown', onDown);
    V.canvas.addEventListener('wheel', function (e) { if (!V.open) return; e.preventDefault(); V.zoom = clamp(V.zoom * Math.exp(e.deltaY * 0.0011), 0.55, 1.8); V.dirty = true; }, { passive: false });
    V.canvas.addEventListener('dblclick', function (e) { if (!V.open) return; resetView(); });
    V.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    if (root.ResizeObserver) { V.ro = new root.ResizeObserver(function () { if (V.open && V.mainOn) resize(); }); V.ro.observe($('lbwWrap')); }
    root.addEventListener('resize', function () { if (V.open && V.mainOn) resize(); });
  }

  function onClick(e) {
    if (!V.open) return;
    var b = e.target.closest ? e.target.closest('[data-lbw],[data-task],[data-act],[data-tag]') : null;
    if (!b) return;
    if (b.hasAttribute('data-task')) { var d = K.get(b.getAttribute('data-task')); if (d) selectTask(d); return; }
    if (b.hasAttribute('data-act')) { doAction(b.getAttribute('data-act')); return; }
    if (b.hasAttribute('data-tag')) { select(b.getAttribute('data-tag')); return; }
    var cmd = b.getAttribute('data-lbw');
    if (cmd === 'cam-reset') resetView();
    else if (cmd === 'help') $('lbwHelp').classList.add('on');
    else if (cmd === 'close-help') $('lbwHelp').classList.remove('on');
    else if (cmd === 'leave' || cmd === 'gate-back') leave();
    else if (cmd === 'gate-ppe') wearMissing();
    else if (cmd === 'record') recordResult();
    else if (cmd === 'redo') redoTask();
  }

  function stateFor(def) {
    if (!V.api.memory.labBench) V.api.memory.labBench = {};
    var key = keyFor(def), mem = V.api.memory.labBench, S = mem[key];
    if (!S) {
      S = { objs: [], flags: {}, recorded: false, seq: 0 };
      try { Object.defineProperty(S, 'api', { value: V.api, enumerable: false, writable: true, configurable: true }); } catch (e) { S.api = V.api; }
      call(def.setup, def, [S]);
      mem[key] = S;
    } else {
      try { Object.defineProperty(S, 'api', { value: V.api, enumerable: false, writable: true, configurable: true }); } catch (e2) { S.api = V.api; }
    }
    return S;
  }
  function peekState(def) { var lb = V.api && V.api.memory && V.api.memory.labBench; return lb ? lb[keyFor(def)] : null; }

  function envItems(sub) {
    var it = M.it, items = [];
    var accent = sub === 'chem' ? [58, 142, 132] : sub === 'bio' ? [76, 142, 92] : [70, 108, 188];
    items.push(it(C.box(12, 0.04, 9), [0, -0.02, -0.6], [166, 174, 178], { floor: true, rev: 1 }));
    items.push(it(C.box(12, 3.0, 0.06), [0, 1.5, -0.62], [214, 223, 228], { floor: true }));
    items.push(it(C.box(2.26, 0.4, 0.03), [0, 1.05, -0.485], [198, 211, 216], { floor: true }));
    items.push(it(C.box(2.26, 0.03, 0.034), [0, 1.262, -0.482], accent, { floor: true }));
    items.push(it(C.box(2.26, 0.012, 0.034), [0, 0.858, -0.482], [236, 240, 242], { floor: true }));
    items.push(it(C.box(1.36, 0.38, 0.02), [0, 1.56, -0.584], [248, 251, 252], { floor: true, emissive: 1.03 }));
    items.push(it(C.box(1.44, 0.03, 0.04), [0, 1.762, -0.574], [148, 160, 168], { floor: true }));
    items.push(it(C.box(1.44, 0.03, 0.04), [0, 1.358, -0.574], [148, 160, 168], { floor: true }));
    items.push(it(C.box(0.03, 0.42, 0.04), [-0.705, 1.56, -0.574], [148, 160, 168], { floor: true }));
    items.push(it(C.box(0.03, 0.42, 0.04), [0.705, 1.56, -0.574], [148, 160, 168], { floor: true }));
    items.push(it(C.box(0.024, 0.36, 0.035), [-0.235, 1.56, -0.572], [162, 174, 181], { floor: true }));
    items.push(it(C.box(0.024, 0.36, 0.035), [0.235, 1.56, -0.572], [162, 174, 181], { floor: true }));
    items.push(it(C.box(1.36, 0.022, 0.035), [0, 1.60, -0.572], [162, 174, 181], { floor: true }));
    items.push(it(C.box(1.86, 0.03, 0.16), [0, 1.355, -0.4], [226, 231, 233], { floor: true, spec: 0.18 }));
    items.push(it(C.box(0.03, 0.14, 0.14), [-0.72, 1.29, -0.41], [156, 166, 172], { floor: true }));
    items.push(it(C.box(0.03, 0.14, 0.14), [0.72, 1.29, -0.41], [156, 166, 172], { floor: true }));
    var shelfTop = 1.37;
    var glass = [190, 220, 230], amber = [170, 112, 48], white = [238, 240, 238], blue = [96, 156, 216], green = [110, 168, 130];
    [[-0.78, 0.058, 0.13, glass, 0.55], [-0.66, 0.045, 0.1, [130, 92, 54], 0.85], [-0.56, 0.062, 0.12, glass, 0.55], [-0.43, 0.04, 0.14, blue, 0.72], [-0.33, 0.052, 0.15, glass, 0.55], [-0.22, 0.042, 0.1, white, 0.82], [-0.1, 0.058, 0.13, glass, 0.55], [0.04, 0.048, 0.11, amber, 0.85], [0.16, 0.06, 0.14, glass, 0.55], [0.28, 0.045, 0.1, green, 0.7], [0.4, 0.058, 0.13, glass, 0.55], [0.52, 0.042, 0.12, blue, 0.65], [0.63, 0.056, 0.12, glass, 0.55], [0.76, 0.05, 0.14, amber, 0.8], [0.86, 0.06, 0.11, glass, 0.55]].forEach(function (g, gi) {
      items.push(it(C.cylinder(g[1], g[1] * 0.94, g[2], 12, true), [g[0], shelfTop + g[2] / 2, -0.4 + (gi % 3) * 0.02 - 0.02], g[3], { floor: true, alpha: g[4], spec: 0.5 }));
      items.push(it(C.cylinder(g[1] * 0.45, g[1] * 0.42, g[2] * 0.28, 10, true), [g[0], shelfTop + g[2] + g[2] * 0.1, -0.4 + (gi % 3) * 0.02 - 0.02], g[3], { floor: true, alpha: Math.min(0.9, g[4] + 0.15), spec: 0.4 }));
    });
    items.push(it(C.cylinder(0.085, 0.085, 0.018, 22, true), [0.86, 1.56, -0.585], [238, 240, 236], { rot: [90, 0, 0], floor: true }));
    items.push(it(C.cylinder(0.09, 0.09, 0.012, 22, true), [0.86, 1.56, -0.592], [64, 74, 82], { rot: [90, 0, 0], floor: true }));
    items.push(it(C.box(0.008, 0.06, 0.006), [0.86, 1.585, -0.57], [40, 48, 54], { floor: true }));
    items.push(it(C.box(0.045, 0.008, 0.006), [0.885, 1.56, -0.57], [40, 48, 54], { floor: true }));
    items.push(it(C.box(0.26, 0.32, 0.014), [-0.86, 1.55, -0.585], [246, 248, 248], { floor: true, spec: 0.1 }));
    items.push(it(C.box(0.26, 0.05, 0.018), [-0.86, 1.685, -0.58], accent, { floor: true }));
    items.push(it(C.box(0.2, 0.03, 0.018), [-0.86, 1.58, -0.578], accent, { floor: true }));
    items.push(it(C.box(0.2, 0.02, 0.018), [-0.86, 1.52, -0.578], [120, 136, 146], { floor: true }));
    items.push(it(C.box(0.2, 0.02, 0.018), [-0.86, 1.47, -0.578], [120, 136, 146], { floor: true }));
    items.push(it(C.box(2.2, 0.055, 0.94), [0, 0.8225, 0.01], [44, 50, 56], { floor: true, spec: 0.34 }));
    items.push(it(C.box(2.2, 0.012, 0.012), [0, 0.843, 0.475], [90, 100, 108], { floor: true, spec: 0.4 }));
    items.push(it(C.box(2.08, 0.76, 0.84), [0, 0.41, 0.02], [202, 211, 216], { floor: true, spec: 0.08 }));
    items.push(it(C.box(2.0, 0.07, 0.78), [0, 0.035, 0.02], [118, 128, 134], { floor: true }));
    [-0.68, 0, 0.68].forEach(function (x) {
      items.push(it(C.box(0.64, 0.14, 0.014), [x, 0.755, 0.446], [214, 222, 226], { floor: true, spec: 0.12 }));
      items.push(it(C.box(0.14, 0.016, 0.02), [x, 0.755, 0.46], [130, 140, 148], { floor: true, spec: 0.6 }));
      items.push(it(C.box(0.64, 0.54, 0.014), [x, 0.4, 0.446], [216, 224, 228], { floor: true, spec: 0.12 }));
      items.push(it(C.box(0.16, 0.016, 0.02), [x + 0.2, 0.64, 0.46], [130, 140, 148], { floor: true, spec: 0.6 }));
    });
    [-0.78, 0.78].forEach(function (x) {
      items.push(it(C.box(0.12, 0.075, 0.018), [x, 0.985, -0.464], [238, 240, 240], { floor: true, spec: 0.2 }));
      items.push(it(C.box(0.022, 0.028, 0.008), [x - 0.025, 0.985, -0.452], [70, 78, 84], { floor: true }));
      items.push(it(C.box(0.022, 0.028, 0.008), [x + 0.025, 0.985, -0.452], [70, 78, 84], { floor: true }));
    });
    items.push({ mesh: SHADOW_MESH, pos: [-0.25, 0.861, 0.0], scale: 1.05, color: [255, 236, 208], soft: true, alpha: 0.12, decal: 1.2 });
    items.push({ mesh: SHADOW_MESH, pos: [0.75, 0.861, 0.05], scale: 0.62, color: [206, 228, 246], soft: true, alpha: 0.08, decal: 1.2 });
    items.push({ mesh: SHADOW_MESH, pos: [0.0, 1.34, -0.12], scale: 0.9, color: [255, 244, 224], soft: true, alpha: 0.1, decal: 1.2 });
    return items;
  }

  function buildItems() {
    if (!V.task || !V.S) return;
    var S = V.S, def = V.task, t = (Date.now() % 100000) / 1000;
    if (V.envSub !== V.api.subject) { V.env = envItems(V.api.subject); V.envSub = V.api.subject; }
    var items = V.env.slice(), objs = [];
    for (var i = 0; i < S.objs.length; i++) {
      var o = S.objs[i]; if (o.hidden) continue;
      var md = M.get(o.model); if (!md) continue;
      var parts = call(md.build, null, [o.data || {}, t, true], []) || [];
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j]; if (!p || !p.mesh) continue;
        p.pos = [o.x + p.pos[0], TABLE_Y + p.pos[1], o.z + p.pos[2]];
        p.rev = (p.rev || 0) + 1;
        items.push(p);
        var b = C.itemBounds(p);
        for (var k = 0; k < 3; k++) { if (b.min[k] < mn[k]) mn[k] = b.min[k]; if (b.max[k] > mx[k]) mx[k] = b.max[k]; }
      }
      if (mn[0] > 1e8) { mn = [o.x - 0.1, TABLE_Y, o.z - 0.1]; mx = [o.x + 0.1, TABLE_Y + 0.2, o.z + 0.1]; }
      var rx = (mx[0] - mn[0]) / 2, rz = (mx[2] - mn[2]) / 2;
      var anchor = md.anchor || [0, 0.2, 0];
      objs.push({ o: o, def: md, min: mn, max: mx, r: Math.max(rx, rz), cx: (mn[0] + mx[0]) / 2, cz: (mn[2] + mx[2]) / 2, anchor: [o.x + anchor[0], TABLE_Y + anchor[1], o.z + anchor[2]] });
      var sh = Math.max(0.045, Math.max(md.hit[0], md.hit[2]) * 0.72);
      items.push({ mesh: SHADOW_MESH, pos: [o.x, TABLE_Y + 0.003, o.z], scale: sh, color: [18, 26, 34], soft: true, alpha: 0.22, decal: 2.0, rev: 1 });
    }
    function ring(uid, color, alpha, decal) {
      for (var q = 0; q < objs.length; q++) if (objs[q].o.uid === uid) {
        var md = objs[q].def, rr = Math.max(md.hit[0], md.hit[2]) * 1.08 + 0.02;
        items.push({ mesh: SHADOW_MESH, pos: [objs[q].o.x, TABLE_Y + 0.004, objs[q].o.z], scale: rr, color: color, soft: true, alpha: alpha, decal: decal, rev: 1 });
        return;
      }
    }
    var tg = call(def.target, def, [S], null);
    if (tg) ring(tg, [255, 180, 72], 0.3 + 0.09 * Math.sin(Date.now() / 280), 2.1);
    if (V.sel) ring(V.sel, [86, 190, 244], 0.24, 2.15);
    V.items = items; V.objs = objs;
  }

  function updateCam() {
    var aspect = V.cssW / Math.max(1, V.cssH);
    var tan = Math.tan(19 * Math.PI / 180);
    V.fit = Math.max(1.56, 1.02 / (tan * Math.max(0.55, aspect)));
    var dist = V.fit * V.zoom, tgt = [-0.07, 0.98, 0.0], cp = Math.cos(V.pitch);
    var fx = cp * Math.cos(V.yaw), fy = Math.sin(V.pitch), fz = cp * Math.sin(V.yaw);
    V.cam = C.makeCamera({ x: tgt[0] - fx * dist, y: tgt[1] - fy * dist, z: tgt[2] - fz * dist, yaw: V.yaw, pitch: V.pitch, fov: 38, w: V.cssW, h: V.cssH, near: 0.05, far: 40 });
  }

  function resize() {
    var wrap = $('lbwWrap'); if (!wrap || !V.canvas) return;
    var w = wrap.clientWidth, h = wrap.clientHeight; if (w < 10 || h < 10) return;
    V.cssW = Math.round(w); V.cssH = Math.round(h); V.dpr = Math.min(root.devicePixelRatio || 1, 2);
    V.canvas.width = Math.round(V.cssW * V.dpr); V.canvas.height = Math.round(V.cssH * V.dpr);
    V.canvas.style.width = V.cssW + 'px'; V.canvas.style.height = V.cssH + 'px';
    V.ctx = V.canvas.getContext('2d'); V.ctx.imageSmoothingEnabled = true;
    V.dirty = true;
  }

  function groundAt(cx, cy) {
    if (!V.cam) return null;
    var r = V.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var sx = (cx - r.left) / r.width * V.cam.w, sy = (cy - r.top) / r.height * V.cam.h;
    var d = C.rayFromScreen(V.cam, sx, sy), eye = [V.cam.x, V.cam.y, V.cam.z];
    if (Math.abs(d[1]) < 1e-5) return null;
    var t = (TABLE_Y + 0.035 - eye[1]) / d[1]; if (t <= 0) return null;
    return { x: eye[0] + d[0] * t, z: eye[2] + d[2] * t };
  }
  function pickAt(cx, cy, excludeUid) {
    if (!V.cam || !V.canvas) return null;
    var r = V.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var sx = (cx - r.left) / r.width * V.cam.w, sy = (cy - r.top) / r.height * V.cam.h;
    var d = C.rayFromScreen(V.cam, sx, sy), eye = [V.cam.x, V.cam.y, V.cam.z], best = null, bs = 1e9, bt = 1e9, B = C.cameraBasis(V.cam);
    for (var i = 0; i < V.objs.length; i++) {
      var e = V.objs[i]; if (e.o.noPick || (excludeUid && e.o.uid === excludeUid)) continue;
      var pad = e.o.fixed || e.def.hit ? 0.02 : 0.012;
      var t = C.rayAABB(eye, d, { min: [e.min[0] - pad, e.min[1] - 0.02, e.min[2] - pad], max: [e.max[0] + pad, e.max[1] + 0.03, e.max[2] + pad] });
      if (t < 0) continue;
      var cc = [(e.min[0] + e.max[0]) / 2, (e.min[1] + e.max[1]) / 2, (e.min[2] + e.max[2]) / 2];
      var p = C.projectPoint(B, V.cam, cc); if (!p) continue;
      var ds = (p.x - sx) * (p.x - sx) + (p.y - sy) * (p.y - sy);
      if (ds < bs - 4 || (Math.abs(ds - bs) <= 4 && t < bt)) { bs = ds; bt = t; best = e.o.uid; }
    }
    return best;
  }

  function onDown(e) {
    if (!V.open || !V.mainOn) return;
    if (e.target && e.target.closest && e.target.closest('.lbw-tag')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var uid = pickAt(e.clientX, e.clientY);
    try { V.canvas.setPointerCapture(e.pointerId); } catch (err) { }
    if (uid) { V.press = { uid: uid, sx: e.clientX, sy: e.clientY, g: groundAt(e.clientX, e.clientY) }; }
    else { V.orbit = { sx: e.clientX, sy: e.clientY, yaw: V.yaw, pitch: V.pitch }; V.canvas.classList.add('grabbing'); }
    e.preventDefault();
  }
  function onMove(e) {
    if (!V.open) return;
    if (V.drag) {
      var g = groundAt(e.clientX, e.clientY); if (!g) return;
      var o = findObj(V.S, V.drag.uid); if (!o) return;
      o.x = clamp(g.x + V.drag.ox, -0.88, 0.88); o.z = clamp(g.z + V.drag.oz, -0.30, 0.36);
      buildItems(); positionLabels(); V.dirty = true; return;
    }
    if (V.press) {
      var dx = e.clientX - V.press.sx, dy = e.clientY - V.press.sy;
      if (dx * dx + dy * dy <= 25) return;
      var p = V.press, po = findObj(V.S, p.uid); V.press = null;
      if (po && !po.fixed && !po.noPick && p.g) { V.drag = { uid: po.uid, ox: po.x - p.g.x, oz: po.z - p.g.z }; V.canvas.classList.add('grabbing'); }
      else { V.orbit = { sx: p.sx, sy: p.sy, yaw: V.yaw, pitch: V.pitch }; V.canvas.classList.add('grabbing'); }
    }
    if (V.orbit) {
      var ddx = e.clientX - V.orbit.sx, ddy = e.clientY - V.orbit.sy;
      V.yaw = clamp(V.orbit.yaw + ddx * 0.0055, -Math.PI / 2 - 0.95, -Math.PI / 2 + 0.95);
      V.pitch = clamp(V.orbit.pitch - ddy * 0.004, -1.08, -0.12);
      V.dirty = true; return;
    }
    if (!V.press && !V.drag && V.cam) V.canvas.classList.toggle('pointing', !!pickAt(e.clientX, e.clientY));
  }
  function onUp(e) {
    if (!V.open) return;
    if (V.drag) { var d = V.drag; V.drag = null; V.canvas.classList.remove('grabbing'); finishDrag(d, e ? e.clientX : null, e ? e.clientY : null); return; }
    if (V.press) { var p = V.press; V.press = null; select(p.uid); return; }
    if (V.orbit) { V.orbit = null; V.canvas.classList.remove('grabbing'); }
  }
  function finishDrag(d, cx, cy) {
    var o = findObj(V.S, d.uid), def = V.task; if (!o) return;
    var best = null;
    if (cx != null && cy != null) { var tu = pickAt(cx, cy, o.uid); if (tu) best = findObj(V.S, tu); }
    if (!best) {
      var bd = 1e9;
      for (var i = 0; i < V.objs.length; i++) {
        var e = V.objs[i]; if (e.o.uid === o.uid) continue;
        var dist = Math.sqrt((e.cx - o.x) * (e.cx - o.x) + (e.cz - o.z) * (e.cz - o.z));
        var lim = Math.max(e.r, 0.1) + 0.2;
        if (dist <= lim && dist < bd) { bd = dist; best = e.o; }
      }
    }
    if (best && typeof def.drop === 'function') {
      var res = call(def.drop, def, [V.S, o, best, Date.now()], null);
      if (res && res.handled) { finish(res); return; }
      if (res && res.msg) toast(res.msg, res.tone || '');
    }
    postChange();
  }
  function resetView() { V.yaw = DEF_VIEW.yaw; V.pitch = DEF_VIEW.pitch; V.zoom = DEF_VIEW.zoom; V.dirty = true; }

  function select(uid) {
    if (uid && !entry(uid)) uid = null;
    if (V.sel === uid) { renderSel(); return; }
    V.sel = uid || null; buildItems(); renderSel(); updateLabelDom(); V.dirty = true;
  }
  function doAction(id) {
    if (!V.task || !V.S || !V.sel) return;
    var o = findObj(V.S, V.sel); if (!o) return;
    var res = call(V.task.act, V.task, [V.S, o, id, Date.now()], null);
    finish(res);
  }
  function finish(res) {
    if (res && res.msg) toast(res.msg, res.tone || '');
    postChange();
  }
  function postChange() {
    if (!V.task || !V.S) return;
    if (V.sel) { var so = findObj(V.S, V.sel); if (!so || so.hidden) V.sel = null; }
    buildItems(); updateAll(); updateLabelDom(); positionLabels(); V.dirty = true;
  }
  function recordResult() {
    if (!V.task || !V.S) return;
    var r = call(V.task.result, V.task, [V.S], null); if (!r) return;
    V.S.recorded = true;
    if (V.api && typeof V.api.record === 'function') call(V.api.record, V.api, [V.station, r.exp, r.sum]);
    toast('已记入实验记录本：' + r.exp, 'ok');
    postChange();
  }
  function redoTask() {
    if (!V.task || !V.api || !V.api.memory) return;
    if (!V.api.memory.labBench) V.api.memory.labBench = {};
    delete V.api.memory.labBench[keyFor(V.task)];
    V.sel = null; V.press = null; V.drag = null; V.orbit = null;
    V.S = stateFor(V.task);
    postChange();
    toast('本实验已重置，台面恢复初始状态。', '');
  }

  function selectTask(def, silent) {
    if (!def) return;
    closeHelp();
    V.task = def; V.S = stateFor(def);
    var tgt = call(def.target, def, [V.S], null);
    V.sel = tgt && findObj(V.S, tgt) && !findObj(V.S, tgt).hidden ? tgt : null;
    V.press = null; V.drag = null; V.orbit = null;
    postChange();
    if (!silent) toast('已切换到「' + def.title + '」：' + def.goal, '');
  }
  function closeHelp() { var h = $('lbwHelp'); if (h) h.classList.remove('on'); }

  function renderTasks() {
    var mem = V.api.memory.labBench || {}, html = '';
    V.tasks.forEach(function (def) {
      var on = V.task && def.id === V.task.id, rec = !!(mem[keyFor(def)] && mem[keyFor(def)].recorded);
      html += '<button type="button" class="lbw-task' + (on ? ' on' : '') + (rec ? ' done' : '') + '" data-task="' + esc(def.id) + '"><span>' + esc(def.title) + '</span><span class="tb">' + (rec ? '已完成' : (on ? '进行中' : '待做')) + '</span></button>';
    });
    $('lbwTasks').innerHTML = html; $('lbwTaskCount').textContent = '本工位 ' + V.tasks.length + ' 项';
  }
  function renderNote() {
    var def = V.task, S = V.S;
    $('lbwNoteBadge').hidden = !S.recorded;
    var html = '<p class="lbw-goal">' + esc(def.goal || '') + '</p>';
    var notes = def.note || [], safety = def.safety || [];
    if (notes.length) html += '<div class="lbw-note-h">操作要点</div><ul class="lbw-list">' + notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (safety.length) html += '<div class="lbw-note-h safe">安全提示</div><ul class="lbw-list safe">' + safety.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    $('lbwNote').innerHTML = html;
  }
  function renderHint() {
    var def = V.task, S = V.S, steps = def.steps || [], idx = -1;
    for (var i = 0; i < steps.length; i++) { if (!call(steps[i].done, null, [S], false)) { idx = i; break; } }
    var num = $('lbwStepNum'), tx = $('lbwStepText'), hi = $('lbwStepHint');
    if (idx < 0) {
      num.textContent = '全部完成'; num.classList.add('all');
      tx.textContent = S.recorded ? '本实验已完成并记入记录本' : '全部步骤完成，核对结论并记入记录本';
      hi.textContent = '可点右栏「记入记录本」，或切换到左栏其他实验。';
    } else {
      num.textContent = '步骤 ' + (idx + 1) + '/' + steps.length; num.classList.remove('all');
      tx.textContent = steps[idx].text; hi.textContent = steps[idx].hint || '';
    }
  }
  function renderSel() {
    var el = $('lbwSelBody'), e = V.sel ? entry(V.sel) : null;
    if (!e) {
      el.innerHTML = '<div class="lbw-sel-none"><b>直接点台面上的物件</b>（标签只是名称，不拦截拖动）。右栏会显示这个物件是什么、现在能做什么。<br>可移动的物件还能拖动摆放；拖到另一件上松手就会执行对应操作。</div>';
      return;
    }
    var o = e.o, md = e.def, html = '';
    html += '<div class="lbw-sel-name">' + esc(o.label || md.name) + '</div>';
    html += '<div class="lbw-sel-kind">' + esc(md.name) + (o.fixed ? ' · 固定仪器' : ' · 可拖动') + '</div>';
    html += '<p class="lbw-sel-desc">' + esc(md.desc || '') + '</p>';
    var tg = call(V.task.tag, V.task, [V.S, o], '');
    if (tg) html += '<p class="lbw-note-line">当前：<b>' + esc(tg) + '</b></p>';
    var acts = call(V.task.actions, V.task, [V.S, o], []) || [];
    acts.forEach(function (a) {
      html += '<button type="button" class="lbw-act' + (a.primary && !a.disabled ? ' primary' : '') + '" data-act="' + esc(a.id) + '"' + (a.disabled ? ' disabled' : '') + '><span>' + esc(a.label) + (a.hint ? '<span class="hintline">' + esc(a.hint) + '</span>' : '') + '</span><span class="go">' + (a.disabled ? '不可用' : '点击 ▸') + '</span></button>';
    });
    if (!acts.length) html += '<p class="lbw-note-line">这个物件此刻没有单独的动作。可以把它拖到别的物件上试试（如装片→显微镜、培养皿→培养箱），或先点选其他物件。</p>';
    if (!o.fixed) html += '<p class="lbw-note-line">按住它在台面上拖动摆放；拖到目标物件上松手松开会触发倾倒、插入、放入等操作。</p>';
    el.innerHTML = html;
  }
  function renderReads() {
    var rd = call(V.task.readouts, V.task, [V.S], []) || [], html = '';
    if (!rd.length) html = '<p class="lbw-note-line">暂无读数。</p>';
    rd.forEach(function (x) { html += '<div class="lbw-read"><span>' + esc(x.label) + '</span><b>' + esc(x.value) + '</b></div>'; });
    $('lbwReads').innerHTML = html;
  }
  function renderResult() {
    var el = $('lbwResult'), r = call(V.task.result, V.task, [V.S], null), html = '';
    if (!r) {
      html = '<p class="lbw-note-line">按左侧步骤完成操作后，这里会出现实验结论；确认无误后点「记入记录本」。</p>';
    } else {
      html += '<div class="lbw-res' + (r.ok ? '' : ' bad') + '"><h4>' + esc(r.title) + '</h4><ul>' + (r.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>';
      if (!V.S.recorded) html += '<button type="button" class="lbw-rec" data-lbw="record">记入记录本</button>';
      else html += '<button type="button" class="lbw-rec again" disabled>✓ 已记入实验记录本</button>';
    }
    el.innerHTML = html;
  }
  function updateInset() {
    var box = $('lbwInset'); if (!box) return;
    var show = !!(V.task && typeof V.task.inset === 'function' && V.open && V.mainOn);
    box.classList.toggle('on', show);
    if (!show) return;
    var m = V.S.objs.filter(function (o) { return o.model === 'microscope'; })[0];
    var sub = $('lbwInsetSub'); if (sub) sub.textContent = m ? ((m.data.objective || 10) + '× 物镜 · ' + (m.data.light ? '对光' : '未对光')) : '';
  }
  function drawInset() {
    if (!V.task || typeof V.task.inset !== 'function') return;
    var cv = $('lbwInsetCv'), ctx = cv && cv.getContext('2d'); if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    try { ctx.save(); V.task.inset(ctx, cv.width, cv.height, V.S); ctx.restore(); } catch (e) { ctx.restore(); }
  }
  function updateAll() { renderTasks(); renderNote(); renderHint(); renderSel(); renderReads(); renderResult(); updateInset(); }
  function updateLabelDom() {
    var wrap = $('lbwLabels'); if (!wrap) return;
    wrap.innerHTML = ''; V.labelEls = {};
    V.objs.forEach(function (e) {
      if (e.o.noTag || !e.o.label) return;
      var b = root.document.createElement('button'); b.type = 'button'; b.className = 'lbw-tag'; b.setAttribute('data-tag', e.o.uid);
      wrap.appendChild(b); V.labelEls[e.o.uid] = b;
    });
  }
  function positionLabels() {
    if (!V.cam) return;
    var B = C.cameraBasis(V.cam), tg = call(V.task && V.task.target, V.task, [V.S], null);
    var order = [], i, e, el, p;
    for (i = 0; i < V.objs.length; i++) {
      e = V.objs[i]; el = V.labelEls[e.o.uid]; if (el) order.push(e);
    }
    order.sort(function (a, b) {
      var ra = (a.o.uid === V.sel ? 0 : (a.o.uid === tg ? 1 : 2)), rb = (b.o.uid === V.sel ? 0 : (b.o.uid === tg ? 1 : 2));
      return ra - rb;
    });
    var placed = [], W = V.cam.w, H = V.cam.h;
    for (i = 0; i < order.length; i++) {
      e = order[i]; el = V.labelEls[e.o.uid];
      p = C.projectPoint(B, V.cam, e.anchor);
      if (!p || p.x < -60 || p.x > W + 60 || p.y < -30 || p.y > H + 30) { el.style.display = 'none'; continue; }
      var tgO = call(V.task.tag, V.task, [V.S, e.o], '');
      el.style.display = 'block';
      el.style.maxWidth = Math.max(90, Math.min(176, W * 0.28)) + 'px';
      el.textContent = e.o.label + (tgO ? ' · ' + tgO : '');
      var w = el.offsetWidth || 80, h = el.offsetHeight || 22;
      var left = p.x - w / 2, top = p.y - 6 - h;
      for (var k = 0; k < 12; k++) {
        var hit = false;
        for (var j = 0; j < placed.length; j++) {
          var q = placed[j];
          if (left < q.x + q.w + 3 && left + w + 3 > q.x && top < q.y + q.h + 2 && top + h + 2 > q.y) { hit = true; break; }
        }
        if (!hit) break;
        top -= (h + 3);
      }
      left = Math.max(4, Math.min(W - w - 4, left)); top = Math.max(4, Math.min(H - h - 4, top));
      placed.push({ x: left, y: top, w: w, h: h });
      el.style.left = left + 'px'; el.style.top = top + 'px'; el.style.transform = 'none';
      el.classList.toggle('sel', V.sel === e.o.uid);
      el.classList.toggle('tgt', tg === e.o.uid);
    }
  }

  function needsAnim() {
    if (V.S && V.S.flags && V.S.flags.running) return true;
    var os = (V.S && V.S.objs) || [];
    for (var i = 0; i < os.length; i++) { var d = os[i].data; if (!d || os[i].hidden) continue; if (d.running || d.gas || d.bubbles || d.steam || d.boiling || d.flow || d.glowing) return true; }
    return false;
  }
  function loop(ts) {
    if (!V.open || !V.mainOn) { V.raf = 0; return; }
    V.raf = root.requestAnimationFrame(loop);
    if (V.task && typeof V.task.tick === 'function') {
      var r = call(V.task.tick, V.task, [V.S, Date.now()], null);
      if (r) { toast(r.msg, r.tone || ''); postChange(); }
    }
    var anim = needsAnim();
    if (!V.dirty && !(anim && ts - V.lastDraw >= 32)) return;
    if (anim) buildItems();
    V.lastDraw = ts; V.dirty = false;
    updateCam();
    var ctx = V.ctx; if (!ctx || !V.cam) return;
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    C.render(ctx, V.cam, { bg: '#dde6ea', items: V.items, lights: LIGHTS, fog: FOG, labels: [] });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    positionLabels();
    if (V.task && typeof V.task.inset === 'function') drawInset();
  }
  function startLoop() { if (!V.raf) V.raf = root.requestAnimationFrame(loop); }

  function toast(msg, tone) {
    var t = $('lbwToast'); if (!t) return;
    t.textContent = msg; t.className = 'lbw-toast on' + (tone ? ' tone-' + tone : '');
    clearTimeout(V.toastTimer);
    V.toastTimer = setTimeout(function () { t.className = 'lbw-toast'; }, 5200);
  }
  function onKey(e) {
    if (!V.open) return;
    if (e.code === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if ($('lbwHelp') && $('lbwHelp').classList.contains('on')) closeHelp(); else leave();
      return;
    }
    var block = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyG', 'KeyH', 'KeyN', 'KeyV', 'KeyL', 'KeyT', 'KeyP', 'KeyM', 'KeyC', 'Digit1', 'Digit2', 'Digit3'];
    if (block.indexOf(e.code) >= 0) { e.stopImmediatePropagation(); if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault(); }
  }
  function bindKeys() { if (V.keysBound) return; V.keysBound = true; root.addEventListener('keydown', onKey, true); }
  function unbindKeys() { if (!V.keysBound) return; V.keysBound = false; root.removeEventListener('keydown', onKey, true); }

  function showGate(miss) {
    V.mainOn = false;
    $('lbwMain').style.display = 'none'; var g = $('lbwGate'); g.classList.add('on');
    $('lbwGateText').textContent = '进入「' + (V.station.fpName || V.station.name) + '」开始台面操作前，必须先穿戴好下列个人防护装备：';
    $('lbwGateItems').innerHTML = miss.map(function (m) { return '<span>' + esc(m.name) + '</span>'; }).join('');
  }
  function wearMissing() {
    if (!V.api || !V.station) return;
    var req = V.station.requires || [], miss = V.api.missingPpe(req) || [];
    miss.forEach(function (m) { call(V.api.togglePpe, V.api, [m.id]); });
    var left = V.api.missingPpe(req) || [];
    if (left.length) { showGate(left); toast('还有防护装备未穿戴齐全：' + left.map(function (m) { return m.name; }).join('、'), 'warn'); return; }
    enterBench();
  }
  function enterBench() {
    var g = $('lbwGate'); g.classList.remove('on'); var m = $('lbwMain'); m.style.display = ''; V.mainOn = true;
    var first = V.tasks[0];
    for (var i = 0; i < V.tasks.length; i++) { var s = peekState(V.tasks[i]); if (!s || !s.recorded) { first = V.tasks[i]; break; } }
    if (!V.task || V.tasks.indexOf(V.task) < 0) selectTask(first, true); else postChange();
    resize(); updateCam(); startLoop();
    toast('已进入台面操作模式：直接拖动台面物件做实验，点选物件看它能做什么；Esc 离开。', 'ok');
  }

  function open(st, api) {
    if (!handles(st) || !api) return false;
    ensureDom();
    if (V.open) close();
    V.station = st; V.api = api; V.tasks = K.byStation(st.id);
    V.open = true; V.mainOn = false; V.task = null; V.S = null; V.sel = null; V.press = null; V.drag = null; V.orbit = null; V.env = []; V.envSub = null; V.objs = []; V.items = [];
    resetView();
    $('lbwStation').textContent = st.fpName || st.name || '实验台';
    $('lbwSub').textContent = (typeof api.subjectName === 'function' ? call(api.subjectName, api, [], '') : '') + ' · 台面操作模式 · 本工位 ' + V.tasks.length + ' 项实验';
    V.el.classList.add('on'); V.el.setAttribute('aria-hidden', 'false'); root.document.documentElement.classList.add('lbw-lock');
    bindKeys();
    var req = st.requires || [], miss = (req.length && typeof api.missingPpe === 'function') ? (call(api.missingPpe, api, [req], []) || []) : [];
    if (miss.length) showGate(miss); else enterBench();
    return true;
  }
  function close() {
    if (!V.open) return;
    V.open = false; V.mainOn = false;
    if (V.raf) root.cancelAnimationFrame(V.raf); V.raf = 0;
    unbindKeys(); clearTimeout(V.toastTimer);
    if (V.el) { V.el.classList.remove('on'); V.el.setAttribute('aria-hidden', 'true'); }
    root.document.documentElement.classList.remove('lbw-lock');
    V.press = null; V.drag = null; V.orbit = null; V.drag = null;
    if (V.canvas) V.canvas.classList.remove('grabbing', 'pointing');
    var box = $('lbwInset'); if (box) box.classList.remove('on');
    closeHelp();
  }
  function leave() {
    if (root.FullLabFPStations && typeof root.FullLabFPStations.isOpen === 'function' && root.FullLabFPStations.isOpen()) {
      if (root.FullLabFP3D && typeof root.FullLabFP3D.closeStation === 'function') { root.FullLabFP3D.closeStation(); return; }
      root.FullLabFPStations.close(); return;
    }
    close();
    if (V.api && typeof V.api.onPanelClosed === 'function') call(V.api.onPanelClosed, V.api, []);
  }

  root.LabBenchWork = {
    version: '1.0.0', handles: handles, open: open, close: close, leave: leave, isOpen: function () { return V.open; },
    select: select, act: function (uid, id) { select(uid); doAction(id); }, record: recordResult, redo: redoTask, resize: function () { if (V.open && V.mainOn) { resize(); updateCam(); V.dirty = true; } },
    state: function () {
      return {
        open: V.open, mainOn: V.mainOn, station: V.station ? V.station.id : null, subject: V.api ? V.api.subject : null,
        task: V.task ? V.task.id : null, sel: V.sel, recorded: V.S ? !!V.S.recorded : false,
        tasks: V.tasks.map(function (d) { var s = peekState(d); return { id: d.id, title: d.title, recorded: !!(s && s.recorded) }; }),
        objects: V.objs.map(function (e) { return { uid: e.o.uid, label: e.o.label, x: +e.o.x.toFixed(3), z: +e.o.z.toFixed(3), fixed: !!e.o.fixed }; }),
        steps: V.task && V.S ? V.task.steps.map(function (st, i) { return { i: i, done: !!call(st.done, null, [V.S], false), text: st.text }; }) : [],
        result: V.task && V.S ? call(V.task.result, V.task, [V.S], null) : null,
        geom: { w: V.cssW, h: V.cssH, cam: V.cam ? { x: +V.cam.x.toFixed(3), y: +V.cam.y.toFixed(3), z: +V.cam.z.toFixed(3) } : null, items: V.items.length, subjects: V.envSub },
        lastReaction: V.api && V.api.memory ? V.api.memory.lastReaction || null : null
      };
    },
    project: function (uid) {
      if (!V.cam) return null; var e = entry(uid); if (!e) return null;
      var B = C.cameraBasis(V.cam), p = C.projectPoint(B, V.cam, e.anchor); if (!p) return null;
      var r = V.canvas.getBoundingClientRect();
      return { x: r.left + p.x / V.cam.w * r.width, y: r.top + p.y / V.cam.h * r.height, cx: r.left + p.x / V.cam.w * r.width, cy: r.top + p.y / V.cam.h * r.height, r: r, z: p.z };
    },
    center: function (uid) {
      if (!V.cam) return null; var e = entry(uid); if (!e) return null;
      var c = [(e.min[0] + e.max[0]) / 2, (e.min[1] + e.max[1]) / 2, (e.min[2] + e.max[2]) / 2];
      var B = C.cameraBasis(V.cam), p = C.projectPoint(B, V.cam, c); if (!p) return null;
      var r = V.canvas.getBoundingClientRect();
      return { x: r.left + p.x / V.cam.w * r.width, y: r.top + p.y / V.cam.h * r.height };
    }
  };
})();
