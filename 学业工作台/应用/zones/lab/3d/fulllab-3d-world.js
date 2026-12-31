/* fulllab-3d-world.js — 全真实验室 3D 内核 · 三科 19 工位世界（P-316）
 * 把 FullLabFPData 平面坐标升成真 3D：7 类墙体 / 玻璃隔断实验室 / 素色地坪与光影分层 / 19 工位台体设备；产出 items/colliders/pickables/dyn。依赖 FullLab3DCore、FullLabFPData、FullLab3DNotes。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fulllab-3d-core.js'));
  else root.FullLab3DWorld = factory(root.FullLab3DCore);
})(typeof window !== 'undefined' ? window : this, function (C) {
  'use strict';
  var WALL_H = 3.0, TABLE_H = 0.85, PLAYER_R = 0.30;
  /* 真实实验室配色（第十一轮）：白墙 + 素色浅灰环氧/塑胶地面 + 浅色吊顶；深色只留给台面、暗室与设备 */
  var PAL = { metal: [156, 166, 178], dark: [52, 60, 70], glass: [196, 222, 236], white: [206, 214, 220], wood: [168, 132, 92], red: [200, 52, 44], bench: [192, 202, 210], trim: [150, 158, 168], wall: [228, 235, 238], wallTrim: [158, 170, 178], floorA: [206, 211, 210], floorB: [206, 211, 210], ceilA: [238, 241, 242], ceilB: [238, 241, 242], yellow: [208, 172, 62], door: [116, 136, 150], frame: [146, 158, 168], cab: [218, 224, 228], cabShelf: [174, 184, 192] };
  var BENCH = { chem: { top: [58, 64, 72], edge: [150, 158, 166], leg: [64, 72, 82], mat: [72, 80, 88] }, bio: { top: [138, 148, 158], edge: [146, 154, 162], leg: [72, 82, 92], mat: [168, 176, 184] }, phy: { top: [54, 62, 72], edge: [152, 160, 170], leg: [60, 68, 78], mat: [32, 38, 46] } };
  var SUBJECTS = ['chem', 'bio', 'phy'];
  /* 真实场景选型（第四轮）：场景名/家具类型按真实高校实验教学中心与科研平台通称选取，坐标与碰撞沿用 FullLabFPData，只覆盖显示名、标签、家具与场景说明。 */
  var SCENE = {
    'chem:ppe': { name: '入口缓冲区', tag: '入口缓冲', furn: '更衣镜 + 防护柜 + 手套盒', venue: '教学实验室入口缓冲区' },
    'chem:bench': { name: '岛式中央实验台', tag: '岛式实验台', furn: '岛式实验台（深色环氧台面 + 挡水边）+ 通用器材角', venue: '高校基础化学实验室 · 岛式中央实验台：深色环氧树脂台面与挡水边，配容量瓶/滴定台/过滤漏斗/球棍模型等通用器材角' },
    'chem:hood': { name: '通风柜', tag: '通风柜', furn: '通风柜（玻璃视窗 + 顶部排风管 + 柜内制气装置）', venue: '化学实验室通风柜：玻璃视窗 + 顶部排风管接至吊顶，柜内设制气/尾气吸收装置，挥发或有毒反应只在柜内做。' },
    'chem:instrument': { name: '定量分析室', tag: '称量与滴定', furn: '防震天平台 + 双管滴定台 + 容量瓶组', venue: '公共仪器平台 · 定量分析室：天平台、pH 计与双管滴定台分区，负责溶液配制、中和滴定与精密称量。' },
    'chem:store': { name: '试剂库', tag: '试剂暂存', furn: '试剂架 + 四色危化品柜 + 分类废液桶', venue: '试剂库 / 危化品暂存间：易燃黄、可燃红、腐蚀蓝白、毒害灰白四色危化柜，配试剂架与分类废液桶。' },
    'chem:safety': { name: '应急冲淋站', tag: '应急冲淋', furn: '绿色洗眼立柱 + 顶喷淋 + 灭火器', venue: '实验室应急冲淋洗眼站' },
    'bio:ppe': { name: '入口缓冲区', tag: '入口缓冲', furn: '更衣镜 + 防护柜 + 手套盒', venue: '教学实验室入口缓冲区' },
    'bio:prep': { name: '生物准备室', tag: '制片·提取', furn: '准备室操作台（恒温水浴锅 + 研钵/层析缸 + 制片染色盘）', venue: '生物实验室 · 生物准备室：标本制备、试剂配制与提取操作台，配水浴锅、研钵、层析缸与制片染色盘。' },
    'bio:micro': { name: '显微镜室', tag: '镜检观察', furn: '防振观察台（暗色台垫 + 显微镜 + 血细胞计数板）', venue: '生物实验室 · 显微镜室：暗色防振台垫 + 显微镜 + 玻片盒/镜头纸/香柏油瓶 + 血细胞计数板，弱光观察、先低倍后高倍。' },
    'bio:culture': { name: '无菌操作区', tag: '生物安全柜', furn: '生物安全柜 BSC（前格栅 + HEPA/排风管 + 培养锥形瓶）+ 37 ℃ 培养箱', venue: '微生物/细胞无菌操作区（BSL-2）：生物安全柜（前格栅回风 + 顶部 HEPA/排风管）配培养锥形瓶与 37 ℃ 培养箱。' },
    'bio:wash': { name: '洗消间', tag: '洗消灭菌', furn: '高压灭菌锅 + 不锈钢水槽 + 器皿沥干架 + 锐器盒', venue: '洗消间：高压蒸汽灭菌锅 + 不锈钢水槽 + 器皿沥干架 + 橙红锐器盒；培养基/玻璃器皿先灭菌再整理。' },
    'bio:safety': { name: '应急冲淋站', tag: '应急冲淋', furn: '绿色洗眼立柱 + 顶喷淋 + 灭火器', venue: '生物实验室应急冲淋洗眼站' },
    'phy:ppe': { name: '入口缓冲区', tag: '入口缓冲', furn: '更衣镜 + 防护柜 + 手套盒', venue: '教学实验室入口缓冲区' },
    'phy:mech': { name: '力学实验区', tag: '气垫导轨', furn: '气垫导轨实验桌（台底气泵 + 水平仪）+ 后侧力学仪器挂板', venue: '高校物理实验中心 · 力学实验区：气垫导轨实验桌 + 后侧仪器挂板（打点计时器/弹簧/单摆/平抛斜槽/向心力演示器）。' },
    'phy:elec': { name: '电磁学实验区', tag: '电学·电磁', furn: '电工电子实验桌（防静电台垫 + 后挡板 + 多用电表/传感器板）', venue: '电磁学实验区：防静电台垫 + 台后仪器挡板与电源条，配直流电路、感应线圈/磁铁、变压器、多用电表与传感器实验板。' },
    'phy:optics': { name: '光学平台', tag: '隔振面包板', furn: '光学隔振平台（面包板 + M6 孔阵）+ 玻璃砖量角盘/滤光片盒', venue: '光学实验区 · 光学隔振平台：黑色阳极氧化面包板（M6 孔阵）+ 隔振支腿，配光具座、激光器、双缝片、偏振片、玻璃砖量角盘与滤光片盒。' },
    'phy:thermal': { name: '热学实验区', tag: '量热·分子', furn: '隔热实验台（量热器 + 气体注射器/压力表 + 油膜水盘）', venue: '热学与分子动理论实验区：量热器 + 温度计 + 加热器 + 气体注射器/压力表 + 油膜实验水盘。' },
    'phy:modern': { name: '近代物理实验区', tag: '光电效应', furn: '遮光暗箱实验台 + 微电流放大/示波器', venue: '近代物理实验室 · 光电效应区：遮光暗箱（背板/顶板/侧板吸光）+ 光电管 + 单色光源 + 微电流计/电压表 + 示波器。' },
    'phy:safety': { name: '用电应急站', tag: '总闸消防', furn: '配电箱总闸/急停 + 应急喷淋 + 灭火器', venue: '物理实验室用电应急站' }
  };
  function sceneOf(subject, kind) { return SCENE[subject + ':' + kind] || SCENE[kind] || null; }
  /* 真实实验室建筑气质（第十一轮）：每科一层实验中心＝多间玻璃隔断实验室 + 公共大厅；各室独立归属/墙色/灯光/门牌，地坪整片素色；房间矩形沿用 15×11 坐标，开口均朝大厅且不挡工位拾取。 */
  var LABS = {
    chem: {
      hall: '基础化学实验教学中心', wall: [228, 235, 238], floor: [198, 204, 205], ceil: [238, 241, 242],
      sign: [7.5, 2.56, 4.15], tower: [48, 168, 158],
      rooms: [
        { id: 'synth', name: '有机合成室', base: '有机合成研究组', rect: [0, 0, 5.2, 2.9], open: [2.3, 4.5], wall: [234, 236, 230], frame: [208, 214, 208], signColor: [34, 78, 74], tint: [48, 168, 158], glass: [188, 214, 208] },
        { id: 'analysis', name: '定量分析室', base: '公共仪器平台', rect: [9.8, 0, 15, 2.9], open: [10.5, 12.6], wall: [228, 234, 240], frame: [198, 208, 218], signColor: [30, 64, 96], tint: [78, 146, 224], glass: [184, 212, 230] },
        { id: 'store', name: '试剂库', base: '危化品暂存间', rect: [0, 3.7, 2.9, 6.7], open: [0.9, 2.3], wall: [228, 232, 224], frame: [204, 208, 196], signColor: [92, 74, 30], tint: [206, 170, 64], glass: [214, 214, 196] }
      ],
      fixtures: [{ x: 3.4, z: 4.0, w: 2.0, d: 0.24, c: [248, 248, 244] }, { x: 11.6, z: 4.0, w: 2.0, d: 0.24, c: [248, 248, 244] }, { x: 7.5, z: 7.3, w: 2.4, d: 0.26, c: [248, 248, 244] }, { x: 2.6, z: 1.35, w: 1.4, d: 0.22, c: [246, 248, 242] }, { x: 12.4, z: 1.5, w: 1.6, d: 0.22, c: [240, 246, 250] }, { x: 1.45, z: 5.2, w: 0.9, d: 0.2, c: [246, 242, 226] }],
      points: [{ x: 7.5, z: 7.3, i: 0.40, k: 0.24 }, { x: 3.2, z: 4.4, i: 0.36, k: 0.26 }, { x: 11.8, z: 4.4, i: 0.36, k: 0.26 }, { x: 2.7, z: 1.6, i: 0.34, k: 0.30 }, { x: 12.4, z: 1.7, i: 0.34, k: 0.30 }, { x: 1.45, z: 5.2, i: 0.30, k: 0.34 }, { x: 13.6, z: 9.2, i: 0.30, k: 0.30 }]
    },
    bio: {
      hall: '生命科学实验教学中心', wall: [230, 238, 236], floor: [198, 205, 204], ceil: [238, 242, 241],
      sign: [7.5, 2.56, 4.85], tower: [76, 190, 128],
      rooms: [
        { id: 'wash', name: '洗消间', base: '清洗灭菌室', rect: [0, 0, 4.9, 2.9], open: [2.2, 4.4], wall: [224, 234, 236], frame: [190, 208, 212], signColor: [26, 72, 80], tint: [64, 176, 150], glass: [188, 218, 218], win: 'frost' },
        { id: 'micro', name: '显微镜室', base: '形态学实验室', rect: [5.3, 0, 9.3, 4.3], open: [6.3, 8.7], wall: [188, 196, 204], frame: [150, 162, 174], signColor: [26, 42, 56], tint: [64, 170, 168], glass: [176, 198, 208], win: 'blind' },
        { id: 'culture', name: '无菌操作区', base: 'BSL-2 无菌室', rect: [9.6, 0, 15, 3.2], open: [10.3, 13.1], wall: [230, 240, 234], frame: [190, 210, 200], signColor: [26, 76, 54], tint: [76, 190, 128], glass: [192, 222, 208], win: 'frost' }
      ],
      fixtures: [{ x: 3.6, z: 5.2, w: 2.0, d: 0.24, c: [246, 248, 244] }, { x: 11.4, z: 5.2, w: 2.0, d: 0.24, c: [246, 248, 244] }, { x: 7.5, z: 7.6, w: 2.4, d: 0.26, c: [246, 248, 244] }, { x: 2.5, z: 1.35, w: 1.3, d: 0.22, c: [236, 246, 244] }, { x: 7.3, z: 2.1, w: 1.3, d: 0.2, c: [148, 160, 174] }, { x: 12.4, z: 1.5, w: 1.6, d: 0.22, c: [236, 248, 236] }],
      points: [{ x: 7.5, z: 7.0, i: 0.38, k: 0.24 }, { x: 11.6, z: 7.2, i: 0.34, k: 0.26 }, { x: 2.6, z: 1.6, i: 0.32, k: 0.30 }, { x: 7.3, z: 2.4, i: 0.18, k: 0.34 }, { x: 12.4, z: 1.7, i: 0.32, k: 0.30 }, { x: 13.6, z: 9.1, i: 0.30, k: 0.30 }]
    },
    phy: {
      hall: '高校物理实验教学中心', wall: [230, 236, 238], floor: [196, 202, 207], ceil: [238, 241, 242],
      sign: [7.5, 2.56, 4.15], tower: [88, 156, 236],
      rooms: [
        { id: 'optics', name: '光学实验室', base: '光电实验中心', rect: [5.4, 0, 9.6, 3.0], open: [6.3, 8.7], wall: [112, 122, 136], frame: [92, 102, 116], signColor: [24, 32, 46], tint: [232, 172, 80], glass: [148, 164, 180], glassAlpha: 0.26, win: 'dark', dark: true },
        { id: 'elec', name: '电磁学实验室', base: '电工电子实验中心', rect: [9.9, 0, 15, 3.4], open: [10.2, 12.6], wall: [228, 235, 240], frame: [202, 212, 222], signColor: [28, 58, 94], tint: [88, 156, 236], glass: [186, 214, 232] },
        { id: 'modern', name: '近代物理实验区', base: '应用物理研究所', rect: [10.4, 4.5, 15, 7.3], open: [11.0, 13.4], wall: [92, 98, 112], frame: [78, 86, 100], signColor: [22, 26, 40], tint: [150, 132, 222], glass: [140, 150, 172], glassAlpha: 0.25, win: 'dark', dark: true }
      ],
      fixtures: [{ x: 3.6, z: 7.0, w: 2.0, d: 0.24, c: [248, 248, 244] }, { x: 7.4, z: 7.4, w: 2.2, d: 0.26, c: [248, 248, 244] }, { x: 11.4, z: 6.2, w: 1.8, d: 0.24, c: [248, 248, 244] }, { x: 7.5, z: 1.4, w: 1.2, d: 0.2, c: [104, 120, 148] }, { x: 12.5, z: 1.6, w: 1.6, d: 0.22, c: [240, 246, 250] }, { x: 12.6, z: 5.9, w: 1.2, d: 0.2, c: [112, 104, 138] }],
      points: [{ x: 7.5, z: 6.8, i: 0.40, k: 0.24 }, { x: 3.4, z: 6.0, i: 0.34, k: 0.26 }, { x: 11.4, z: 7.0, i: 0.34, k: 0.26 }, { x: 12.4, z: 1.7, i: 0.32, k: 0.30 }, { x: 7.2, z: 1.8, i: 0.14, k: 0.34 }, { x: 12.4, z: 5.8, i: 0.20, k: 0.34 }, { x: 1.4, z: 9.2, i: 0.30, k: 0.30 }]
    }
  };
  function labRoomAt(design, x, z) {
    for (var i = 0; i < design.rooms.length; i++) { var r = design.rooms[i].rect; if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return design.rooms[i]; }
    return null;
  }
  function build(subject, FD, D, Notes) {
    FD = FD || (typeof window !== 'undefined' && window.FullLabFPData); Notes = Notes || (typeof window !== 'undefined' && window.FullLab3DNotes) || { get: function () { return null; } };
    var def = FD.subjects[subject]; if (!def) return null;
    var design = LABS[subject] || LABS.chem;
    var w = { subject: subject, def: def, design: design, rooms: design.rooms, items: [], colliders: [], labels: [], dyn: {}, stations: [], bounds: { minX: 0.5, maxX: 14.5, minZ: 0.5, maxZ: 10.5 }, fog: { color: [206, 216, 222], near: 10, far: 40 }, bg: '#c9d5dc' };
    w.lights = { ambient: 0.60, dir: [{ dir: C.norm([0.30, 1, 0.42]), i: 0.33 }], point: design.points.map(function (L) { return { pos: [L.x, 2.72, L.z], i: L.i, k: L.k }; }) };
    buildShell(w, def, subject, FD);
    buildTerminal(w);
    def.stations.forEach(function (st) {
      var sc = sceneOf(subject, st.kind);
      var s = Object.assign({}, st, { z: st.y, devices: [], aimY: (st.kind === 'hood' || st.kind === 'culture') ? 1.3 : (st.kind === 'bench' || st.kind === 'instrument' || st.kind === 'prep' || st.kind === 'micro' || st.kind === 'mech' || st.kind === 'elec' || st.kind === 'optics' || st.kind === 'thermal' || st.kind === 'modern') ? TABLE_H + 0.12 : 1.0 });
      if (sc) { s.fpName = st.name; s.fpTag = st.tag; s.name = sc.name; s.tag = sc.tag; s.furn = sc.furn; s.venue = sc.venue; }
      w.stations.push(s);
      w.colliders.push({ min: [st.x - st.hx, 0, st.y - st.hy], max: [st.x + st.hx, WALL_H, st.y + st.hy], station: st.id });
      w.dyn[st.id] = { st: s, needles: {}, glows: {}, displays: {}, liquids: {}, precip: null, gas: [], sash: null, cart: null, stripes: [], colonies: [], thermo: null, slider: null, light: null, fan: null, polar: null };
      buildStation(w, s, subject, FD);
      var note = Notes.get(subject, st.kind), names = {};
      w.items.forEach(function (it) { if (it.pick && it.pick.indexOf(st.id + '.') === 0) { var id = it.pick.split('.')[1]; names[id] = true; } });
      Object.keys(names).forEach(function (id) { var dev = note && note.devices.filter(function (d) { return d.id === id; })[0]; s.devices.push({ id: id, name: dev ? dev.name : id, howTo: dev ? dev.howTo : '', readout: dev ? dev.readout : '' }); });
    });
    w.pickables = w.items.filter(function (it) { return !!it.pick; });
    w.terminal = TERMINAL;
    return w;
  }
  var TERMINAL = { x: 5.6, y: 1.52, z: 10.76, range: 3.6 };
  function buildTerminal(w) {
    var tx = TERMINAL.x, ty = TERMINAL.y, tz = TERMINAL.z;
    Bx(w, tx, ty, tz + 0.04, 1.02, 0.70, 0.05, [46, 58, 70], { wall: true });
    Bx(w, tx, ty, tz + 0.002, 0.92, 0.58, 0.03, [10, 20, 28], { wall: true, pick: 'terminal' });
    Bx(w, tx, ty, tz - 0.016, 0.84, 0.50, 0.006, [18, 92, 104], { wall: true, pick: 'terminal', emissive: 0.6 });
    Bx(w, tx, ty + 0.15, tz - 0.023, 0.86, 0.04, 0.004, [24, 126, 140], { wall: true, emissive: 0.7, lod: 1 });
    [0.05, -0.03, -0.11].forEach(function (dy, i) {
      Bx(w, tx - 0.10, ty + dy, tz - 0.024, 0.46 - i * 0.10, 0.024, 0.004, i === 0 ? [222, 242, 238] : [154, 204, 208], { wall: true, emissive: 0.8, lod: 1 });
      Bx(w, tx + 0.20, ty + dy, tz - 0.024, 0.10, 0.024, 0.004, [80, 190, 190], { wall: true, emissive: 0.6, lod: 1 });
    });
    Bx(w, tx, ty - 0.38, tz - 0.018, 0.30, 0.02, 0.012, [92, 204, 206], { wall: true, emissive: 0.8, lod: 1 });
    Bx(w, tx, ty - 0.47, tz - 0.09, 0.76, 0.035, 0.18, [62, 74, 86], { wall: true });
    w.labels.push({ p: [tx, 2.02, tz - 0.08], text: '电子终端 · 实验信息屏', size: 11, color: '#d9f3f1', bg: 'rgba(6,18,26,0.72)', maxDist: 9, prio: 1 });
  }
  /* ---------- 外壳：墙 / 地 / 顶 / 灯 ---------- */
  function add(w, mesh, pos, color, o) { o = o || {}; var it = { mesh: mesh, pos: pos, rot: o.rot || [0, 0, 0], color: color, alpha: o.alpha, emissive: o.emissive, double: o.double, dyn: !!o.dyn, lod: o.lod || 0, visible: o.visible !== false }; if (o.pick) it.pick = o.pick; if (o.spec != null) it.spec = o.spec; if (o.wall) it.wall = true; if (o.ceil) it.ceil = true; if (o.floor) it.floor = true; if (o.decal) it.decal = o.decal; if (o.soft) it.soft = true; w.items.push(it); return it; }
  function Bx(w, x, y, z, wd, h, d, color, o) { return add(w, C.box(wd, h, d), [x, y, z], color, o); }
  function Cy(w, x, y, z, r1, r2, h, color, o, n) { return add(w, C.cylinder(r1, r2, h, n || 10), [x, y, z], color, o); }
  /* 光影分层：0=整片地坪（先画） 1=顶灯地面光斑 2=落地投影/接触阴影/地垫 3=其余墙、家具与设备（后画） */
  function postList(a, b) { var n = Math.max(2, Math.round((b - a) / 1.5) + 1), r = []; for (var i = 0; i < n; i++) r.push(a + 0.035 + (b - a - 0.07) * i / (n - 1)); return r; }
  function groundShade(w, x, z, wd, dp, a) { return Bx(w, x, 0.0045, z, wd, 0.002, dp, [44, 52, 58], { emissive: 1, alpha: a, decal: 2, pick: null }); }
  function castShadow(w, x, z, wd, dp) { Bx(w, x, 0.0045, z, wd + 1.0, 0.002, dp + 0.9, [26, 32, 38], { emissive: 1, soft: true, alpha: 0.42, decal: 2, pick: null }); groundShade(w, x, z, wd + 0.05, dp + 0.05, 0.22); }
  function lightPool(w, x, z, r, c, a) { return Cy(w, x, 0.0025, z, r, r, 0.002, c, { emissive: 1, alpha: a, decal: 1, soft: true, pick: null, wall: true }, 18); }
  function buildShell(w, def, subject, FD) {
    var g = def.walls, x, y, i, design = w.design, col = FD.colors[subject].accent, wStart = w.items.length;
    for (x = 0; x < 15; x++) {
      wallCell(w, x + 0.5, 0, g.top[x], 0, col, subject, labRoomAt(design, x + 0.5, 0.1), design.wall);
      wallCell(w, x + 0.5, 11, g.bottom[x], 1, col, subject, null, design.wall);
    }
    for (y = 1; y < 11; y++) {
      var lt = g.left[y], rt = g.right[y]; if (lt === 4 && y > 7.6 && y < 10.6) lt = 1; if (rt === 4 && y > 7.6 && y < 10.6) rt = 1;
      wallCell(w, 0, y + 0.5, lt, 2, col, subject, labRoomAt(design, 0.1, y + 0.5), design.wall); wallCell(w, 15, y + 0.5, rt, 3, col, subject, labRoomAt(design, 14.9, y + 0.5), design.wall);
    }
    for (i = wStart; i < w.items.length; i++) w.items[i].wall = true;
    w.colliders.push({ min: [-1, 0, -1], max: [16, WALL_H, 0.12] }, { min: [-1, 0, 10.88], max: [16, WALL_H, 12] }, { min: [-1, 0, -1], max: [0.12, WALL_H, 12] }, { min: [14.88, 0, -1], max: [16, WALL_H, 12] });
    addTrunking(w);
    /* 地面：整片素色浅灰环氧/塑胶地坪。绘制仍按 1m 网格分块（避免画家算法大面遮挡），但所有块同色无缝，不再棋盘拼花、不按工位染色、无黄色通道线 */
    for (y = 0; y < 11; y++) for (x = 0; x < 15; x++) {
      Bx(w, x + 0.5, -0.011, y + 0.5, 1.004, 0.02, 1.004, design.floor, { emissive: 1, floor: true });
      Bx(w, x + 0.5, WALL_H + 0.01, y + 0.5, 1.004, 0.02, 1.004, design.ceil, { lod: 2, ceil: true, emissive: 1 });
    }
    /* 墙根环境遮蔽暗带（地坪与墙交界处压暗，消除漂浮感） */
    [[7.5, 0.19, 14.7, 0.16], [7.5, 10.81, 14.7, 0.16], [0.19, 5.5, 0.16, 10.4], [14.81, 5.5, 0.16, 10.4]].forEach(function (a) { groundShade(w, a[0], a[1], a[2], a[3], 0.15); });
    /* 入口地垫（唯一地面附着物） */
    Bx(w, 7.5, 0.009, 10.15, 1.2, 0.018, 0.72, [84, 94, 102], { decal: 2 });
    /* 墙边废液 / 危废分类桶 */
    [[9.55, [208, 168, 48]], [9.98, [66, 116, 186]]].forEach(function (b) { Cy(w, b[0], 0.21, 10.5, 0.14, 0.13, 0.42, b[1], null, 12); Cy(w, b[0], 0.43, 10.5, 0.145, 0.145, 0.03, [46, 54, 62], null, 12); });
    w.labels.push({ p: [9.76, 0.62, 10.42], text: '废液 · 危废分类', size: 10, color: '#d7e6ea', bg: 'rgba(6,18,26,0.6)', maxDist: 6, prio: 0 });
    /* 左墙气瓶（固定架内两只） */
    [[8.25, [122, 132, 142]], [8.58, [86, 124, 148]]].forEach(function (gb) { Cy(w, 0.36, 0.55, gb[0], 0.105, 0.105, 1.1, gb[1], { spec: 0.35 }, 10); Cy(w, 0.36, 1.13, gb[0], 0.04, 0.03, 0.08, PAL.metal, null, 8); });
    Bx(w, 0.22, 0.72, 8.42, 0.04, 0.05, 0.62, [70, 80, 92]);
    /* 多间玻璃隔断实验室：每室独立墙色、门牌、归属与推拉门 */
    design.rooms.forEach(function (room) { buildRoom(w, room, design); });
    /* 主大厅吊牌（实验中心 + 学科实验区，避开原后墙被房间遮挡的位置） */
    addHallSign(w, design, def);
    /* 顶灯（线性 LED 灯盘 + 铝边框；暗室只有低亮冷色/紫色灯盘） */
    design.fixtures.forEach(function (L) {
      Bx(w, L.x, WALL_H - 0.045, L.z, L.w + 0.40, 0.01, L.d + 0.52, L.c, { emissive: 1, alpha: 0.20, ceil: true, pick: null }); Bx(w, L.x, WALL_H - 0.03, L.z, L.w, 0.05, L.d, L.c, { emissive: 1, ceil: true });
      Bx(w, L.x, WALL_H - 0.06, L.z, L.w + 0.07, 0.02, L.d + 0.07, [150, 160, 168], { ceil: true });
      if (L.c[0] > 180) lightPool(w, L.x, L.z, Math.max(0.95, Math.min(1.75, L.w * 0.85)), L.c, 0.42);
    });
    /* 吊顶明装线槽桥架（主大厅，工业感但克制） */
    Bx(w, 7.5, 2.9, 6.25, 12.4, 0.05, 0.16, [184, 194, 201], { ceil: true, wall: true });
    [1.6, 5.0, 8.6, 12.4].forEach(function (hx) { Bx(w, hx, 2.93, 6.25, 0.025, 0.12, 0.025, [150, 160, 168], { ceil: true, wall: true, lod: 1 }); });
    /* 分科固定设施：BSL-2 标牌 / 化学安全信息牌 / 生物安全柜与通风柜由工位生成 */
    if (subject === 'bio') { Bx(w, 10.55, 1.96, 0.26, 0.54, 0.32, 0.03, [224, 190, 60], { wall: true, pick: null }); Bx(w, 10.55, 2.02, 0.285, 0.36, 0.07, 0.02, [30, 36, 44], { wall: true, pick: null, lod: 1 }); Bx(w, 10.55, 1.88, 0.285, 0.36, 0.07, 0.02, [30, 36, 44], { wall: true, pick: null, lod: 1 }); }
    if (subject === 'chem') { Bx(w, 8.66, 1.55, 10.76, 0.56, 0.64, 0.04, [30, 64, 86], { wall: true, pick: null }); Bx(w, 8.66, 1.78, 10.73, 0.42, 0.06, 0.02, [220, 228, 234], { wall: true, pick: null, lod: 1 }); Bx(w, 8.66, 1.56, 10.73, 0.42, 0.3, 0.02, [176, 198, 210], { wall: true, pick: null, lod: 1 }); }
    addLabProps(w, subject, design);
    addExtinguisher(w, 11.35, 10.89);
  }
  /* 出入口旁墙挂灭火器（红瓶 + 压力表/压把 + 喷管 + 墙面指示牌），每科实验室主出口标配 */
  function addExtinguisher(w, x, zf) {
    var cz = zf - 0.095;
    Bx(w, x, 1.54, zf - 0.012, 0.27, 0.32, 0.02, [198, 46, 40], { wall: true, pick: null }); Bx(w, x, 1.58, zf - 0.025, 0.19, 0.055, 0.008, [246, 246, 242], { wall: true, pick: null, lod: 1 });
    Bx(w, x, 0.88, zf - 0.17, 0.17, 0.032, 0.024, [58, 66, 76], { pick: null, lod: 1 }); Cy(w, x, 0.82, cz, 0.075, 0.075, 0.48, [202, 48, 42], { spec: 0.4, pick: null }, 12);
    Cy(w, x, 1.09, cz, 0.04, 0.028, 0.09, [50, 58, 66], { pick: null }, 8); Bx(w, x + 0.082, 0.89, cz + 0.01, 0.018, 0.34, 0.018, [36, 42, 50], { pick: null, lod: 1 }); Bx(w, x + 0.04, 1.055, cz, 0.12, 0.022, 0.03, [44, 50, 58], { pick: null, lod: 1 });
  }
  /* 墙边明装线槽 + 插座面板（实验室真实配电设施，不是装饰腰线） */
  function addTrunking(w) {
    var c = [184, 194, 201];
    Bx(w, 7.5, 1.05, 10.81, 13.4, 0.07, 0.035, c, { wall: true });
    Bx(w, 0.13, 1.05, 8.85, 0.035, 0.07, 3.2, c, { wall: true });
    Bx(w, 14.87, 1.05, 9.0, 0.035, 0.07, 3.0, c, { wall: true });
    [2.0, 4.2, 6.4, 8.6, 10.8, 13.0].forEach(function (sx) {
      Bx(w, sx, 1.05, 10.785, 0.11, 0.075, 0.02, [236, 240, 240], { wall: true, pick: null }); Bx(w, sx, 1.05, 10.772, 0.045, 0.035, 0.012, [70, 80, 90], { wall: true, pick: null, lod: 1 });
    });
    [7.4, 9.4].forEach(function (sz) { Bx(w, 0.108, 1.05, sz, 0.02, 0.075, 0.11, [236, 240, 240], { wall: true, pick: null }); });
  }
  function addCollider(w, minx, maxx, minz, maxz) { w.colliders.push({ min: [minx, 0, minz], max: [maxx, WALL_H, maxz] }); }
  /* 玻璃隔断：下部白色铝/木饰面矮墙 + 通透玻璃 + 铝合金边框与立柱；带碰撞 */
  function addPart(w, axis, fixed, a, b, room) {
    if (b - a < 0.08) return;
    var c = (a + b) / 2, L = b - a, fr = room.frame, th = 0.11, ga = room.glassAlpha != null ? room.glassAlpha : 0.22;
    if (axis === 'x') {
      Bx(w, c, 0.47, fixed, L, 0.94, th, fr, { wall: true }); Bx(w, c, 2.71, fixed, L, 0.17, th + 0.03, fr, { wall: true });
      Bx(w, c, 1.78, fixed, L, 1.62, 0.032, room.glass, { alpha: ga, double: true, spec: 0.35, wall: true }); Bx(w, c, 0.955, fixed, L, 0.04, 0.085, [154, 164, 172], { wall: true });
      postList(a, b).forEach(function (px) { Bx(w, px, 1.36, fixed, 0.07, 2.72, th + 0.035, fr, { wall: true, spec: 0.2 }); });
      groundShade(w, c, fixed, L, 0.28, 0.11); addCollider(w, a, b, fixed - 0.07, fixed + 0.07);
    } else {
      Bx(w, fixed, 0.47, c, th, 0.94, L, fr, { wall: true }); Bx(w, fixed, 2.71, c, th + 0.03, 0.17, L, fr, { wall: true });
      Bx(w, fixed, 1.78, c, 0.032, 1.62, L, room.glass, { alpha: ga, double: true, spec: 0.35, wall: true }); Bx(w, fixed, 0.955, c, 0.085, 0.04, L, [154, 164, 172], { wall: true });
      postList(a, b).forEach(function (pz) { Bx(w, fixed, 1.36, pz, th + 0.035, 2.72, 0.07, fr, { wall: true, spec: 0.2 }); });
      groundShade(w, fixed, c, 0.28, L, 0.11); addCollider(w, fixed - 0.07, fixed + 0.07, a, b);
    }
  }
  function buildRoom(w, room, design) {
    var r = room.rect, x0 = r[0], z0 = r[1], x1 = r[2], z1 = r[3], op = room.open, cx = (op[0] + op[1]) / 2;
    if (z0 > 0.2) addPart(w, 'x', z0, x0, x1, room);
    if (x0 > 0.2) addPart(w, 'z', x0, z0, z1, room);
    if (x1 < 14.75) addPart(w, 'z', x1, z0, z1, room);
    if (op[0] - x0 > 0.12) addPart(w, 'x', z1, x0, op[0], room);
    if (x1 - op[1] > 0.12) addPart(w, 'x', z1, op[1], x1, room);
    /* 门洞过梁 + 门楣挂牌 */
    Bx(w, cx, 2.71, z1, op[1] - op[0], 0.17, 0.11, room.frame, { wall: true });
    var pw = Math.min(op[1] - op[0] - 0.22, 2.65);
    Bx(w, cx, 2.73, z1 + 0.068, pw, 0.21, 0.06, room.signColor, { wall: true });
    Bx(w, cx, 2.612, z1 + 0.10, pw, 0.022, 0.012, room.tint, { wall: true, emissive: 0.35 });
    w.labels.push({ p: [cx, 2.73, z1 + 0.12], text: room.name + ' · ' + room.base, size: 10.5, color: '#eef7f6', bg: 'rgba(8,24,30,0.66)', maxDist: 13, prio: 0, room: true });
    /* 门洞地面金属压条与停靠在一侧的玻璃推拉门扇 */
    Bx(w, cx, 0.007, z1, op[1] - op[0] - 0.06, 0.008, 0.06, [168, 178, 186], { pick: null, decal: 2 });
    Bx(w, cx, 2.54, z1 - 0.07, op[1] - op[0], 0.045, 0.055, [158, 168, 178], { wall: true });
    var dw = Math.min(0.86, Math.max(0.42, op[0] - x0 - 0.08)), dx1 = op[0] - 0.05, dx0 = dx1 - dw;
    Bx(w, (dx0 + dx1) / 2, 1.28, z1 - 0.07, dw, 2.45, 0.028, room.glass, { alpha: room.glassAlpha != null ? room.glassAlpha : 0.22, double: true, spec: 0.35, wall: true });
    [dx0 + 0.025, dx1 - 0.025].forEach(function (ex) { Bx(w, ex, 1.28, z1 - 0.07, 0.05, 2.45, 0.045, [164, 174, 182], { wall: true }); });
    Bx(w, dx1 - 0.11, 1.12, z1 - 0.043, 0.028, 0.24, 0.03, [190, 198, 204], { wall: true, spec: 0.35 });
    /* 门侧门禁读卡器（真实实验楼层标配：白墙立柱上的深色读卡面板 + 绿色指示灯） */
    Bx(w, op[0] - 0.035, 1.32, z1 + 0.086, 0.085, 0.125, 0.028, [42, 50, 60], { wall: true, pick: null }); Bx(w, op[0] - 0.035, 1.345, z1 + 0.104, 0.026, 0.026, 0.008, [64, 214, 120], { wall: true, emissive: 0.85, pick: null, lod: 1 });
  }
  function addHallSign(w, design, def) {
    var s = design.sign, x = s[0], y = s[1], z = s[2], hgt = WALL_H - y - 0.17;
    Bx(w, x, y, z, 3.75, 0.34, 0.06, [28, 44, 54], { wall: true });
    Bx(w, x, y - 0.157, z + 0.006, 3.75, 0.03, 0.07, design.tower, { wall: true, emissive: 0.3 });
    [-1.56, 1.56].forEach(function (dx) { Bx(w, x + dx, y + 0.17 + hgt / 2, z, 0.026, hgt, 0.026, [130, 142, 154], { wall: true }); });
    w.labels.push({ p: [x, y, z + 0.06], text: design.hall + ' · ' + def.name, size: 12.5, color: '#eef7f5', bg: 'rgba(8,24,30,0.68)', maxDist: 19, prio: 0, room: true });
  }
  function addStool(w, x, z, seat) {
    Cy(w, x - 0.05, 0.0045, z - 0.04, 0.27, 0.27, 0.002, [44, 52, 58], { emissive: 1, alpha: 0.08, decal: 2, pick: null }, 14); Cy(w, x, 0.0048, z, 0.19, 0.19, 0.002, [42, 50, 56], { emissive: 1, alpha: 0.18, decal: 2, pick: null }, 14);
    Cy(w, x, 0.46, z, 0.17, 0.15, 0.045, seat || [62, 78, 88], null, 12); Cy(w, x, 0.245, z, 0.022, 0.024, 0.39, [148, 158, 168], { spec: 0.35 }, 8); Cy(w, x, 0.03, z, 0.19, 0.16, 0.035, [76, 86, 96], null, 12);
  }
  function addCabinet(w, x, z, wd, dp, h, body, face, o) {
    o = o || {}; castShadow(w, x, z, wd, dp);
    Bx(w, x, 0.05, z, wd - 0.04, 0.1, dp - 0.04, [104, 114, 122], { pick: null });
    Bx(w, x, 0.1 + (h - 0.1) / 2, z, wd, h - 0.1, dp, body, { pick: null }); Bx(w, x, h + 0.015, z, wd + 0.03, 0.03, dp + 0.03, o.top || [162, 172, 180], { pick: null });
    if (face === 'south') {
      Bx(w, x, h * 0.55, z + dp / 2 + 0.008, 0.014, h * 0.56, 0.012, [140, 150, 158], { lod: 1, pick: null });
      [-1, 0, 1].forEach(function (q) { Bx(w, x + q * wd * 0.33, h * 0.86, z + dp / 2 + 0.007, wd * 0.26, 0.014, 0.01, [176, 186, 194], { lod: 1, pick: null }); });
      [-1, 1].forEach(function (q) { Bx(w, x + q * wd * 0.17, h * 0.58, z + dp / 2 + 0.022, 0.10, 0.018, 0.024, [190, 198, 206], { lod: 1, spec: 0.4, pick: null }); });
    } else {
      var sg = face === 'west' ? -1 : 1; Bx(w, x + sg * (wd / 2 + 0.008), h * 0.55, z, 0.012, h * 0.56, 0.014, [140, 150, 158], { lod: 1, pick: null });
      [-1, 1].forEach(function (q) { Bx(w, x + sg * (wd / 2 + 0.022), h * 0.58, z + q * dp * 0.18, 0.024, 0.018, 0.10, [190, 198, 206], { lod: 1, spec: 0.4, pick: null }); });
    }
  }
  /* 墙上层架与试剂瓶（挂在侧墙，wall 标记随俯瞰隐藏） */
  function addWallShelfAt(w, cx, z, len, y, dep, bottles, faceSign) {
    Bx(w, cx, y, z, dep, 0.035, len, [226, 232, 234], { wall: true, pick: null }); Bx(w, cx + faceSign * (dep / 2), y - 0.05, z, 0.035, 0.06, len, [154, 164, 172], { wall: true, lod: 1, pick: null });
    [z - len / 2 + 0.12, z + len / 2 - 0.12].forEach(function (bz) { Bx(w, cx - faceSign * dep * 0.18, y - 0.1, bz, dep * 0.6, 0.16, 0.035, [146, 156, 166], { wall: true, lod: 1, pick: null }); });
    bottles.forEach(function (b, i) {
      var bz = z - len / 2 + 0.15 + i * (len - 0.3) / Math.max(1, bottles.length - 1), br = b[1] || 0.04, bh = b[2] || 0.12;
      Cy(w, cx + (b[3] || 0), y + 0.018 + bh / 2, bz, br, br, bh, b[0], { wall: true, spec: 0.25, lod: 1, pick: null }, 8);
      Cy(w, cx + (b[3] || 0), y + 0.018 + bh + 0.018, bz, br * 0.45, br * 0.45, 0.04, [58, 66, 74], { wall: true, lod: 1, pick: null }, 6);
    });
  }
  function addBoard(w, orient, x, y, z, width, height, tint) {
    if (orient === 'x') {
      Bx(w, x, y, z, 0.035, height + 0.08, width + 0.08, [146, 158, 168], { wall: true }); Bx(w, x + 0.024, y, z, 0.015, height, width, [242, 245, 243], { wall: true, emissive: 0.22 });
      [[-0.26, 0.56, [64, 116, 178]], [-0.08, 0.42, [190, 70, 62]], [0.09, 0.5, [64, 142, 110]], [0.25, 0.32, [80, 90, 100]]].forEach(function (ln) { Bx(w, x + 0.036, y + ln[0] * height, z - 0.08, 0.006, 0.018, width * ln[1], ln[2], { wall: true, lod: 1, emissive: 0.18 }); });
      Bx(w, x + 0.05, y - height * 0.45, z, 0.05, 0.022, width * 0.55, [178, 188, 196], { wall: true, lod: 1 });
    } else {
      Bx(w, x, y, z, width + 0.08, height + 0.08, 0.035, [146, 158, 168], { wall: true }); Bx(w, x, y, z - 0.024, width, height, 0.015, [242, 245, 243], { wall: true, emissive: 0.22 });
      Bx(w, x, y + height * 0.42, z - 0.036, width * 0.9, 0.028, 0.006, tint, { wall: true, lod: 1, emissive: 0.2 });
      [[-0.16, 0.68], [-0.02, 0.52], [0.12, 0.58], [0.26, 0.36]].forEach(function (ln, i) { Bx(w, x - width * 0.37 + width * ln[1] * 0.5, y + height * ln[0], z - 0.036, width * ln[1], 0.018, 0.006, i % 2 ? [96, 108, 118] : [66, 118, 178], { wall: true, lod: 1, emissive: 0.15 }); });
      Bx(w, x, y - height * 0.45, z - 0.05, width * 0.55, 0.022, 0.05, [178, 188, 196], { wall: true, lod: 1 });
    }
  }
  /* 墙边实验边台（带水槽/试剂托盘/器材箱），真实实验室沿墙操作面 */
  function addSideCounter(w, side, z, len, dep, topCol, bodyCol, subject, sinkDz) {
    var cx = side === 'left' ? 0.16 + dep / 2 : 14.84 - dep / 2, sg = side === 'left' ? 1 : -1; castShadow(w, cx, z, dep, len);
    Bx(w, cx - sg * 0.02, 0.045, z, dep - 0.08, 0.09, len - 0.08, [100, 110, 118], { pick: null }); Bx(w, cx, 0.46, z, dep, 0.74, len, bodyCol, { pick: null });
    Bx(w, cx, 0.86, z, dep + 0.04, 0.05, len + 0.04, topCol, { pick: null }); var fx = cx + sg * (dep / 2 + 0.008);
    var px = side === 'left' ? 0.115 : 14.885, pxf = px + sg * 0.018; Bx(w, px, 1.18, z, 0.03, 0.58, len, [226, 234, 234], { wall: true, pick: null }); for (var tg = z - len / 2 + 0.25; tg < z + len / 2 - 0.08; tg += 0.25) Bx(w, pxf, 1.18, tg, 0.006, 0.55, 0.011, [150, 164, 172], { wall: true, pick: null, lod: 1 }); Bx(w, pxf, 1.18, z, 0.006, 0.011, len, [150, 164, 172], { wall: true, pick: null, lod: 1 }); Bx(w, pxf, 1.442, z, 0.006, 0.011, len, [150, 164, 172], { wall: true, pick: null, lod: 1 }); Bx(w, px + sg * 0.008, 1.486, z, 0.054, 0.028, len + 0.04, [154, 164, 172], { wall: true, pick: null, lod: 1 });
    [-len * 0.30, 0, len * 0.30].forEach(function (dz) { Bx(w, fx, 0.52, z + dz, 0.012, 0.62, 0.012, [146, 156, 164], { lod: 1, pick: null }); }); [-len * 0.15, len * 0.15].forEach(function (hz) { Bx(w, fx + sg * 0.01, 0.69, z + hz, 0.02, 0.02, 0.12, [192, 200, 208], { lod: 1, spec: 0.4, pick: null }); });
    if (sinkDz != null) {
      var sz = z + sinkDz, wx = side === 'left' ? 0.16 : 14.84;
      Bx(w, cx, 0.889, sz, dep * 0.58, 0.012, 0.46, [178, 188, 196], { pick: null, spec: 0.35 }); Bx(w, cx, 0.897, sz, dep * 0.50, 0.004, 0.36, [92, 104, 114], { pick: null });
      Cy(w, wx - sg * 0.02, 1.0, sz, 0.014, 0.014, 0.24, [160, 170, 180], { spec: 0.4, pick: null }, 8); Cy(w, wx - sg * 0.02 + sg * 0.11, 1.11, sz, 0.014, 0.012, 0.22, [160, 170, 180], { rot: [0, 0, 90], spec: 0.4, pick: null }, 8);
    }
    var tx = cx + sg * 0.02, tz = z - len * 0.26;
    if (subject === 'chem') {
      Bx(w, tx, 0.895, tz, dep * 0.55, 0.018, 0.62, [204, 212, 218], { lod: 1, pick: null });
      [[[176, 124, 64], 0.05, 0.17, -0.18], [[92, 132, 186], 0.042, 0.13, 0.0], [[214, 220, 224], 0.048, 0.16, 0.09], [[206, 186, 110], 0.04, 0.12, 0.19]].forEach(function (b) { Cy(w, tx, 0.904 + b[2] / 2, tz + b[3], b[1], b[1], b[2], b[0], { spec: 0.3, lod: 1, pick: null }, 8); });
    } else if (subject === 'bio') {
      Bx(w, tx, 0.895, tz, dep * 0.55, 0.018, 0.62, [226, 232, 232], { lod: 1, pick: null });
      [[[214, 222, 226], 0.045, 0.17, -0.16], [[170, 126, 72], 0.04, 0.14, -0.02], [[196, 214, 204], 0.036, 0.12, 0.11], [[210, 216, 220], 0.03, 0.15, 0.19]].forEach(function (b) { Cy(w, tx, 0.904 + b[2] / 2, tz + b[3], b[1], b[1], b[2], b[0], { spec: 0.3, lod: 1, pick: null }, 8); });
      Bx(w, tx, 0.93, tz - 0.02, 0.05, 0.05, 0.34, [120, 184, 164], { alpha: 0.75, double: true, lod: 1, pick: null });
    } else {
      Bx(w, tx, 0.925, tz - 0.12, dep * 0.42, 0.11, 0.34, [92, 102, 114], { lod: 1, pick: null, spec: 0.25 }); Bx(w, tx, 0.925, tz + 0.24, dep * 0.36, 0.09, 0.28, [72, 82, 94], { lod: 1, pick: null, spec: 0.25 });
      Cy(w, tx, 0.918, tz + 0.06, 0.09, 0.09, 0.035, [36, 40, 48], { rot: [90, 0, 0], lod: 1, pick: null }, 10);
    }
  }
  function addIncubator(w, x, z, wd, dp, h) {
    castShadow(w, x, z, wd, dp);
    Bx(w, x, 0.05, z, wd - 0.04, 0.1, dp - 0.04, [100, 110, 118], { pick: null }); Bx(w, x, 0.1 + (h - 0.1) / 2, z, wd, h - 0.1, dp, [224, 230, 232], { pick: null });
    Bx(w, x, h + 0.012, z, wd + 0.02, 0.025, dp + 0.02, [166, 176, 184], { pick: null }); Bx(w, x, h * 0.61, z + dp / 2 + 0.008, wd * 0.72, h * 0.32, 0.014, [176, 204, 210], { alpha: 0.55, double: true, spec: 0.3, lod: 1, pick: null });
    Bx(w, x, h * 0.84, z + dp / 2 + 0.012, wd * 0.34, 0.07, 0.012, [38, 62, 54], { emissive: 0.55, lod: 1, pick: null }); Bx(w, x, h * 0.84, z + dp / 2 + 0.019, wd * 0.16, 0.028, 0.006, [112, 224, 172], { emissive: 0.85, lod: 1, pick: null });
    Bx(w, x + wd * 0.36, h * 0.55, z + dp / 2 + 0.026, 0.025, h * 0.18, 0.03, [186, 194, 202], { lod: 1, spec: 0.4, pick: null });
  }
  function addLabProps(w, subject, design) {
    var n0 = w.items.length;
    if (subject === 'chem') {
      addCabinet(w, 0.58, 0.62, 0.66, 0.56, 1.88, [210, 218, 222], 'south'); addCollider(w, 0.25, 0.91, 0.34, 0.90);
      addCabinet(w, 14.46, 0.62, 0.66, 0.56, 1.88, [216, 222, 226], 'south'); addCollider(w, 14.13, 14.79, 0.34, 0.90);
      addWallShelfAt(w, 0.42, 1.65, 1.25, 1.52, 0.30, [[[176, 124, 64], 0.045, 0.14], [[196, 204, 212], 0.05, 0.18], [[86, 132, 184], 0.038, 0.12], [[206, 180, 110], 0.04, 0.15]], 1);
      addWallShelfAt(w, 0.40, 7.42, 1.0, 1.5, 0.28, [[[196, 204, 212], 0.05, 0.16], [[64, 120, 176], 0.035, 0.12], [[176, 124, 64], 0.04, 0.14]], 1);
      addSideCounter(w, 'right', 9.3, 2.0, 0.62, [58, 64, 72], [226, 232, 235], 'chem', 0.38); addCollider(w, 14.16, 14.88, 8.24, 10.36);
      addStool(w, 6.85, 5.98, [56, 96, 104]); addStool(w, 8.15, 5.98, [56, 96, 104]);
      addBoard(w, 'x', 0.135, 1.86, 9.2, 1.15, 0.72, design.tower);
      /* 有机合成室墙角双层溶剂推车；右墙器皿沥干架；定量分析室干燥柜 + 玻璃干燥器 */
      castShadow(w, 4.76, 2.42, 0.44, 0.42); Bx(w, 4.76, 0.80, 2.42, 0.42, 0.035, 0.40, [150, 160, 170], { pick: null, spec: 0.25 }); Bx(w, 4.76, 0.36, 2.42, 0.42, 0.03, 0.40, [150, 160, 170], { pick: null });
      [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]].forEach(function (q) { Bx(w, 4.76 + q[0], 0.39, 2.42 + q[1], 0.028, 0.78, 0.028, [104, 114, 124], { pick: null, lod: 1 }); Cy(w, 4.76 + q[0], 0.065, 2.42 + q[1], 0.036, 0.036, 0.05, [44, 50, 58], { rot: [0, 0, 90], pick: null, lod: 1 }, 8); });
      [[-0.11, [176, 124, 64], 0], [0, [92, 132, 186], 0], [0.11, [214, 220, 224], 0], [0, [206, 186, 110], 0.08]].forEach(function (q, i) { Cy(w, 4.76 + q[0], 0.9 + (q[2] ? 0.02 : 0), 2.42 + q[2], i === 3 ? 0.04 : 0.048, i === 3 ? 0.04 : 0.048, i === 3 ? 0.15 : 0.17, q[1], { spec: 0.3, pick: null }, 8); });
      addCollider(w, 4.52, 5.00, 2.19, 2.65);
      Bx(w, 14.87, 1.62, 9.18, 0.035, 0.56, 1.16, [224, 232, 234], { wall: true, pick: null }); Bx(w, 14.79, 1.35, 9.18, 0.18, 0.035, 1.16, [164, 174, 184], { wall: true, pick: null });
      [-0.4, -0.2, 0, 0.2, 0.4].forEach(function (dz, i) { Cy(w, 14.80, 1.47, 9.18 + dz, 0.024, 0.062 - (i % 2) * 0.012, 0.18, [196, 220, 234], { wall: true, alpha: 0.5, double: true, spec: 0.45, pick: null, lod: 1 }, 10); Bx(w, 14.76, 1.565, 9.18 + dz, 0.09, 0.015, 0.015, [156, 166, 176], { wall: true, pick: null, lod: 1 }); });
      addCabinet(w, 14.30, 2.28, 0.60, 0.44, 1.02, [208, 216, 220], 'south'); addCollider(w, 13.98, 14.62, 2.04, 2.52);
      Bx(w, 14.22, 1.075, 2.28, 0.24, 0.03, 0.24, [236, 240, 242], { pick: null }); Cy(w, 14.22, 1.23, 2.28, 0.13, 0.13, 0.27, [200, 224, 234], { alpha: 0.42, double: true, spec: 0.45, pick: null, lod: 1 }, 12); Cy(w, 14.22, 1.385, 2.28, 0.145, 0.115, 0.045, [210, 232, 240], { alpha: 0.55, double: true, spec: 0.5, pick: null, lod: 1 }, 12);
    } else if (subject === 'bio') {
      addWallShelfAt(w, 0.42, 4.0, 1.55, 1.66, 0.30, [[[170, 126, 72], 0.045, 0.14], [[204, 212, 218], 0.05, 0.17], [[98, 150, 126], 0.038, 0.12], [[186, 198, 206], 0.04, 0.13]], 1);
      addWallShelfAt(w, 5.52, 1.55, 1.15, 1.78, 0.24, [[[210, 216, 220], 0.04, 0.10], [[120, 98, 78], 0.035, 0.09], [[160, 180, 196], 0.03, 0.11]], 1);
      addIncubator(w, 14.35, 0.92, 0.78, 0.72, 1.86); addCollider(w, 13.94, 14.76, 0.54, 1.30);
      addSideCounter(w, 'right', 9.2, 2.1, 0.62, [158, 168, 178], [228, 234, 234], 'bio', 0.38); addCollider(w, 14.16, 14.88, 8.11, 10.29);
      addStool(w, 2.22, 4.78, [70, 104, 108]);
      addBoard(w, 'x', 0.135, 1.9, 6.95, 1.3, 0.78, design.tower);
      /* 显微镜室：左墙玻片柜（带标签盒）；无菌操作区门侧：黄色生物危害废物桶 */
      addCabinet(w, 5.57, 2.55, 0.44, 0.64, 0.92, [86, 94, 102], 'east'); Bx(w, 5.575, 0.995, 2.55, 0.28, 0.10, 0.34, [58, 66, 74], { pick: null }); Bx(w, 5.725, 1.055, 2.55, 0.008, 0.022, 0.20, [200, 208, 214], { pick: null, lod: 1 }); addCollider(w, 5.35, 5.80, 2.22, 2.88);
      castShadow(w, 9.96, 2.82, 0.36, 0.36); Cy(w, 9.96, 0.23, 2.82, 0.155, 0.175, 0.42, [216, 184, 48], { spec: 0.25, pick: null }, 12); Cy(w, 9.96, 0.455, 2.82, 0.18, 0.18, 0.035, [54, 60, 66], { pick: null }, 12); Bx(w, 9.96, 0.27, 2.996, 0.11, 0.11, 0.012, [32, 36, 40], { pick: null, lod: 1 }); addCollider(w, 9.78, 10.14, 2.64, 3.00);
    } else {
      addSideCounter(w, 'left', 9.3, 2.0, 0.62, [54, 62, 72], [222, 228, 232], 'phy', null); addCollider(w, 0.12, 0.82, 8.24, 10.36);
      addCabinet(w, 14.44, 5.9, 0.62, 1.3, 1.8, [46, 54, 64], 'west'); addCollider(w, 14.10, 14.80, 5.20, 6.60);
      addBoard(w, 'x', 0.135, 1.86, 4.9, 1.25, 0.75, design.tower);
      addStool(w, 3.85, 5.55, [86, 98, 112]);
      Bx(w, 5.455, 2.18, 1.62, 0.03, 0.24, 0.34, [222, 178, 48], { wall: true, emissive: 0.25 });
      Cy(w, 5.48, 2.18, 1.62, 0.045, 0.045, 0.012, [36, 40, 48], { rot: [0, 0, 90], emissive: 0.1 }, 8);
      /* 光学实验室右墙光学器件柜；电磁学实验室右墙示波器/探头器材柜 */
      addCabinet(w, 9.30, 2.45, 0.44, 0.64, 1.12, [48, 56, 66], 'west'); Bx(w, 9.30, 1.20, 2.45, 0.30, 0.10, 0.34, [34, 40, 48], { pick: null }); Bx(w, 9.142, 1.26, 2.45, 0.008, 0.022, 0.16, [80, 190, 190], { emissive: 0.7, lod: 1, pick: null }); addCollider(w, 9.06, 9.54, 2.11, 2.79);
      addCabinet(w, 14.63, 2.55, 0.46, 0.70, 1.42, [56, 64, 74], 'west'); Bx(w, 14.63, 1.50, 2.55, 0.30, 0.12, 0.30, [64, 72, 82], { pick: null }); Bx(w, 14.472, 1.56, 2.55, 0.008, 0.04, 0.16, [112, 200, 160], { emissive: 0.65, lod: 1, pick: null }); addCollider(w, 14.38, 14.88, 2.18, 2.92);
    }
    for (var pi = n0; pi < w.items.length; pi++) w.items[pi].room = true;
  }
  function nearestStation(sts, x, y) { var best = null; sts.forEach(function (s, i) { var d = Math.hypot(s.x - x, s.y - y); if (!best || d < best.d) best = { d: d, i: i }; }); return best; }
  function wallCell(w, x, z, type, side, accent, subject, room, wallCol) {
    var along = side === 0 || side === 1, sz = along ? [1.0, WALL_H, 0.2] : [0.2, WALL_H, 1.0], wc = (room && room.wall) || wallCol || PAL.wall;
    if (type !== 6) Bx(w, x, WALL_H / 2, z, sz[0], sz[1], sz[2], wc);
    var off = side === 0 ? 0.14 : side === 1 ? -0.14 : side === 2 ? 0.14 : -0.14, ix = side >= 2 ? x + off : x, iz = side < 2 ? z + off : z;
    if (type === 0 || type === 1) {
      Bx(w, ix, 0.075, iz, along ? 1 : 0.035, 0.15, along ? 0.035 : 1, type === 1 ? PAL.wallTrim : [176, 186, 193], { pick: null });
    } else if (type === 2) {
      Bx(w, ix, 1.1, iz, along ? 0.9 : 0.3, 2.0, along ? 0.3 : 0.9, PAL.cab, { pick: null });
      [0.5, 1.0, 1.5].forEach(function (h) { Bx(w, ix, h, iz + (along ? 0.16 : 0), along ? 0.86 : 0.32, 0.03, along ? 0.32 : 0.86, PAL.cabShelf, { pick: null, lod: 1 }); });
      [[0xc8b070, 0], [0x70a0c8, 1], [0xc87070, 2]].forEach(function (b, i) { var bx = along ? ix - 0.3 + i * 0.3 : ix, bz = along ? iz + 0.17 : iz - 0.3 + i * 0.3; Cy(w, bx, 1.625, bz, 0.05, 0.05, 0.22, hex(b[0]), { spec: 0.3, pick: null }, 6); });
      if (along) Bx(w, ix, 1.1, iz + 0.158, 0.82, 1.82, 0.016, [206, 224, 232], { alpha: 0.28, double: true, spec: 0.35, lod: 1, pick: null });
      else Bx(w, ix + 0.158, 1.1, iz, 0.016, 1.82, 0.82, [206, 224, 232], { alpha: 0.28, double: true, spec: 0.35, lod: 1, pick: null });
    } else if (type === 3) {
      /* 窗：普通实验室为明亮日光窗；显微/无菌室为磨砂玻璃（可选半拉遮光卷帘）；物理暗室为深色遮光帘 */
      var win = room && room.win ? room.win : (subject === 'phy' && room && room.dark ? 'dark' : 'day');
      Bx(w, ix, 0.45, iz, along ? 1 : 0.1, 0.9, along ? 0.1 : 1, [188, 198, 206], { pick: null });
      if (win === 'dark') {
        Bx(w, ix, 1.7, iz, along ? 0.96 : 0.07, 1.72, along ? 0.07 : 0.96, [48, 56, 76], { pick: null });
        var ox = side === 2 ? 1 : side === 3 ? -1 : 0, oz = side === 0 ? 1 : side === 1 ? -1 : 0;
        [-0.28, 0, 0.28].forEach(function (k) {
          if (along) Bx(w, ix + k, 1.7, iz + oz * 0.045, 0.05, 1.7, 0.02, k === 0 ? [58, 66, 88] : [50, 58, 78], { lod: 1, pick: null });
          else Bx(w, ix + ox * 0.045, 1.7, iz + k, 0.02, 1.7, 0.05, k === 0 ? [58, 66, 88] : [50, 58, 78], { lod: 1, pick: null });
        });
      } else if (win === 'blind') {
        Bx(w, x, 1.7, z, along ? 1.0 : 0.06, 1.6, along ? 0.06 : 1.0, [176, 198, 210], { alpha: 0.5, double: true, spec: 0.4, pick: null });
        Bx(w, ix, 2.18, iz, along ? 0.92 : 0.08, 0.56, along ? 0.08 : 0.92, [76, 88, 102], { pick: null });
        if (along) Bx(w, ix, 1.89, iz + (side === 0 ? 0.04 : -0.04), 0.92, 0.03, 0.04, [194, 202, 210], { lod: 1, pick: null });
        else Bx(w, ix + (side === 2 ? 0.04 : -0.04), 1.89, iz, 0.04, 0.03, 0.92, [194, 202, 210], { lod: 1, pick: null });
      } else if (win === 'frost') {
        Bx(w, x, 1.7, z, along ? 1.0 : 0.06, 1.6, along ? 0.06 : 1.0, [214, 234, 234], { alpha: 0.58, double: true, spec: 0.3, pick: null });
        if (along) Bx(w, x, 1.7, z, 0.035, 1.6, 0.075, [150, 162, 172], { lod: 1, pick: null });
        else Bx(w, x, 1.7, z, 0.075, 1.6, 0.035, [150, 162, 172], { lod: 1, pick: null });
      } else {
        Bx(w, x, 1.7, z, along ? 1.0 : 0.06, 1.6, along ? 0.06 : 1.0, [190, 222, 240], { alpha: 0.22, double: true, spec: 0.5, pick: null });
        if (along) Bx(w, x, 1.7, z, 0.03, 1.6, 0.065, [150, 162, 172], { lod: 1, pick: null });
        else Bx(w, x, 1.7, z, 0.065, 1.6, 0.03, [150, 162, 172], { lod: 1, pick: null });
      }
      Bx(w, ix, 0.92, iz, along ? 1 : 0.12, 0.06, along ? 0.12 : 1, [150, 162, 172], { pick: null }); Bx(w, ix, 2.5, iz, along ? 1 : 0.12, 0.06, along ? 0.12 : 1, [150, 162, 172], { pick: null });
      Bx(w, ix, 2.78, iz, along ? 1 : 0.1, 0.44, along ? 0.1 : 1, wc, { pick: null });
    } else if (type === 4) {
      Bx(w, ix, 1.45, iz, along ? 0.8 : 0.24, 0.9, along ? 0.24 : 0.8, [186, 60, 52]);
      Cy(w, along ? ix - 0.28 : ix + off * 1.3, 1.45, along ? iz + off * 1.3 : iz - 0.28, 0.07, 0.07, 0.5, [216, 66, 54], { spec: 0.35 }, 8);
    } else if (type === 5) {
      Bx(w, x, 1.5, z, along ? 1.0 : 0.05, 3.0, along ? 0.05 : 1.0, PAL.glass, { alpha: 0.30, double: true, spec: 0.5 }); Bx(w, x, 0.05, z, along ? 1.0 : 0.08, 0.1, along ? 0.08 : 1.0, [88, 100, 112]);
    } else if (type === 6) {
      var dz0 = side === 1 ? -0.2 : 0.2, dz1 = side === 1 ? 0.03 : -0.03;
      Bx(w, x, 2.75, z, along ? 1.0 : 0.2, 0.5, along ? 0.2 : 1.0, [150, 162, 172]); Bx(w, x, 1.25, z + dz0, along ? 0.9 : 0.04, 2.5, along ? 0.04 : 0.9, PAL.door);
      Bx(w, x, 1.85, z + dz0 + dz1, along ? 0.34 : 0.03, 0.62, along ? 0.03 : 0.34, [150, 190, 210], { alpha: 0.42, spec: 0.45 }); Bx(w, x, 0.18, z + dz0 + dz1, along ? 0.86 : 0.05, 0.16, along ? 0.05 : 0.86, [188, 196, 204], { spec: 0.35, lod: 1 });
      Bx(w, x + (along ? 0.32 : 0), 1.08, z + dz0 + dz1 + (along ? 0 : 0.34 * Math.sign(dz1)), along ? 0.05 : 0.03, 0.16, along ? 0.03 : 0.05, [196, 204, 212], { spec: 0.4 });
      Bx(w, ix + (along ? 0.56 : 0), 2.22, iz + (along ? 0 : 0.56), along ? 0.28 : 0.05, 0.15, along ? 0.05 : 0.28, [64, 214, 120], { emissive: 0.85, wall: true });
      w.labels.push({ p: [x, 2.2, z + (side === 1 ? -0.3 : 0.3)], text: '出入口', size: 12, color: '#9fc3cf', maxDist: 9, prio: 0 });
    } else if (type === 7) {
      Bx(w, ix, 1.8, iz, along ? 0.9 : 0.06, 0.9, along ? 0.06 : 0.9, [238, 241, 242], { emissive: 0.25 }); Bx(w, ix, 2.2, iz + (along ? 0.024 : 0), along ? 0.86 : 0.06, 0.1, along ? 0.06 : 0.86, accent, { emissive: 0.35, pick: null });
      w.labels.push({ p: [ix, 1.8, iz + (side === 0 ? 0.08 : side === 1 ? -0.08 : 0)], text: '信息看板', size: 11, color: '#17313c', bg: 'rgba(0,0,0,0)', maxDist: 8, bold: false, prio: 0 });
    }
  }
  function hex(h) { return [(h >> 16) & 255, (h >> 8) & 255, h & 255]; }
  /* ---------- 工位：台体 + 设备 ---------- */
  function buildStation(w, st, subject, FD) {
    var cx = st.x, cz = st.z, hx = st.hx, hy = st.hy, d = w.dyn[st.id], acc = FD.colors[subject].accent; castShadow(w, cx, cz, hx * 2, hy * 2);
    function A(mesh, lx, ly, lz, color, o) { return add(w, mesh, [cx + lx, ly, cz + lz], color, Object.assign({ pick: st.id }, o)); }
    function B(lx, ly, lz, wd, h, dp, color, o) { return A(C.box(wd, h, dp), lx, ly, lz, color, o); }
    function Cy2(lx, ly, lz, r1, r2, h, color, o, n) { return A(C.cylinder(r1, r2, h, n || 10), lx, ly, lz, color, o); }
    function table(T) {
      var Bm = BENCH[subject] || BENCH.chem;
      B(0, T - 0.03, 0, hx * 2, 0.06, hy * 2, Bm.top); B(0, T - 0.065, 0, hx * 2 + 0.06, 0.022, hy * 2 + 0.06, Bm.edge);
      B(0, T - 0.09, 0, hx * 2 - 0.14, 0.05, hy * 2 - 0.14, [88, 98, 108]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { B(s[0] * (hx - 0.08), (T - 0.1) / 2, s[1] * (hy - 0.08), 0.07, T - 0.1, 0.07, Bm.leg); });
      B(0, 0.28, 0, hx * 2 - 0.2, 0.03, hy * 2 - 0.3, [84, 94, 104]);
      if (subject === 'chem') { B(0, T + 0.018, hy - 0.03, hx * 2 - 0.04, 0.036, 0.03, Bm.edge, { lod: 1, pick: null }); B(0, T + 0.018, -hy + 0.03, hx * 2 - 0.04, 0.036, 0.03, Bm.edge, { lod: 1, pick: null }); }
      var matC = (subject === 'phy' && st.kind === 'optics') ? [60, 67, 76] : (subject === 'phy' && st.kind === 'elec') ? [62, 84, 104] : (subject === 'bio' && st.kind === 'micro') ? [44, 54, 66] : Bm.mat;
      if (subject === 'phy') { B(0, T + 0.006, 0.02, hx * 2 - 0.34, 0.012, hy * 2 - 0.26, matC, { pick: null }); B(0, T + 0.013, -hy + 0.2, hx * 2 - 0.34, 0.006, 0.045, [164, 172, 182], { pick: null }); }
      else B(0, T + 0.004, 0.02, hx * 2 - 0.36, 0.008, hy * 2 - 0.28, matC, { pick: null });
    }
    /* 光学隔振平台（真实光学平台/面包板）：厚黑色阳极氧化台面 + 铝包边 + 4 条铝型材隔振支腿与脚垫 + 下横撑，不用普通桌柜 */
    function opticsTable(T) {
      B(0, T - 0.065, 0, hx * 2, 0.13, hy * 2, [30, 36, 44]); B(0, T - 0.136, 0, hx * 2 + 0.05, 0.026, hy * 2 + 0.05, [152, 160, 170]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
        B(s[0] * (hx - 0.13), (T - 0.15) / 2, s[1] * (hy - 0.13), 0.11, T - 0.15, 0.11, [150, 158, 168]);
        B(s[0] * (hx - 0.13), 0.03, s[1] * (hy - 0.13), 0.15, 0.06, 0.15, [34, 38, 44], { lod: 1 });
      });
      B(0, 0.17, hy - 0.16, hx * 2 - 0.26, 0.04, 0.05, [120, 128, 138], { lod: 1 }); B(0, 0.17, -hy + 0.16, hx * 2 - 0.26, 0.04, 0.05, [120, 128, 138], { lod: 1 });
    }
    function cabinet(h, depth, color, pickId) {
      B(0, h / 2, -hy + depth / 2, hx * 2, h, depth, color, pickId ? { pick: st.id + '.' + pickId } : {});
      B(0, h - 0.02, -hy + depth / 2, hx * 2 + 0.04, 0.04, depth + 0.04, [60, 70, 80]);
    }
    function meter(lx, lz, key, pickId, color) {
      B(lx, TABLE_H + 0.07, lz, 0.18, 0.14, 0.09, PAL.white, { pick: st.id + '.' + pickId });
      Cy2(lx, TABLE_H + 0.075, lz + 0.046, 0.06, 0.06, 0.006, [236, 240, 230], { rot: [90, 0, 0], lod: 1 }, 12);
      var n = A(C.box(0.006, 0.05, 0.004), lx, TABLE_H + 0.075, lz + 0.052, [200, 40, 40], { dyn: true, lod: 1 }); n.mesh = needleMesh(0.05); d.needles[key] = n;
      void color;
    }
    function display(lx, ly, lz, key, pickId, text) {
      B(lx, ly, lz, 0.14, 0.05, 0.012, [20, 40, 30], { emissive: 0.6, pick: st.id + '.' + pickId, lod: 1 });
      var lb = { p: [cx + lx, ly + 0.01, cz + lz + 0.03], text: text || '----', size: 10, color: '#9ff5c8', bg: 'rgba(0,0,0,0)', maxDist: 6, bold: false, hidden: false }; w.labels.push(lb); d.displays[key] = lb;
    }
    function wire(x1, z1, x2, z2, color) {
      var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz) || 0.02;
      B((x1 + x2) / 2, TABLE_H + 0.022, (z1 + z2) / 2, len, 0.012, 0.012, color, { rot: [0, -Math.atan2(dz, dx) * 180 / Math.PI, 0], lod: 1, pick: st.id + '.switch' });
    }
    function Dec(mesh, lx, ly, lz, color, o) { return A(mesh, lx, ly, lz, color, Object.assign({ pick: null }, o || {})); }
    function DB(lx, ly, lz, wd, h, dp, color, o) { return Dec(C.box(wd, h, dp), lx, ly, lz, color, o); }
    function DC(lx, ly, lz, r1, r2, h, color, o, n) { return Dec(C.cylinder(r1, r2, h, n || 10), lx, ly, lz, color, o); }
    function beaker(lx, lz, key, pickId, color) {
      Cy2(lx, TABLE_H + 0.055, lz, 0.05, 0.05, 0.11, PAL.glass, { alpha: 0.42, double: true, pick: st.id + '.' + pickId, lod: 1, spec: 0.5 }, 12);
      d.liquids[key] = Cy2(lx, TABLE_H + 0.03, lz, 0.046, 0.046, 0.06, color || [200, 226, 238], { dyn: true, lod: 1 }, 12);
    }
    var k = st.kind, T = TABLE_H;
    if (k === 'ppe') {
      B(0, 0.05, 0, hx * 2, 0.1, hy * 2, [90, 100, 110]); B(0, 0.9, -hy + 0.04, 0.9, 1.8, 0.08, [70, 80, 92], { pick: st.id + '.mirror' });
      B(0, 1.0, -hy + 0.09, 0.6, 1.3, 0.02, [200, 224, 236], { alpha: 0.55, double: true, pick: st.id + '.mirror', emissive: 0.5 });
      B(-0.55, 0.5, 0.1, 0.3, 1.0, 0.22, [70, 80, 92]); B(-0.55, 1.1, 0.1, 0.22, 0.14, 0.16, PAL.white, { pick: st.id + '.goggles' }); B(-0.55, 1.0, 0.1, 0.18, 0.06, 0.14, [60, 150, 200], { alpha: 0.7, pick: st.id + '.goggles' });
      B(0.55, 0.55, 0.0, 0.4, 1.1, 0.3, [60, 70, 82]); B(0.55, 0.75, 0.16, 0.32, 0.5, 0.06, [236, 238, 240], { pick: st.id + '.coat' }); B(0.55, 1.12, 0.0, 0.24, 0.5, 0.24, [236, 238, 240], { pick: st.id + '.coat' });
      B(0.0, 0.14, 0.12, 0.3, 0.18, 0.22, [86, 170, 110], { pick: st.id + '.gloves' }); B(0.0, 0.24, 0.12, 0.26, 0.04, 0.18, [60, 120, 80], { pick: st.id + '.gloves' });
    } else if (k === 'bench') {
      table(T); beaker(-0.75, 0.05, 'A', 'beakerA', [200, 226, 238]); beaker(-0.42, -0.1, 'B', 'beakerB', [200, 226, 238]);
      Cy2(0.1, T + 0.07, 0.0, 0.075, 0.03, 0.14, PAL.glass, { alpha: 0.42, double: true, pick: st.id + '.flask', lod: 0, spec: 0.5 }, 12);
      d.liquids.mix = Cy2(0.1, T + 0.035, 0.0, 0.066, 0.045, 0.07, [200, 226, 238], { dyn: true, lod: 0 }, 12);
      d.precip = B(0.1, T + 0.008, 0.0, 0.09, 0.016, 0.09, [235, 235, 235], { dyn: true, visible: false, pick: st.id + '.flask' });
      [[0.07, 0.04], [0.12, 0.05], [0.1, 0.08]].forEach(function (p) { d.gas.push(Cy2(p[0], T + p[1], 0.02, 0.008, 0.008, 0.012, [230, 240, 245], { dyn: true, visible: false, lod: 1 }, 5)); });
      B(0.5, T + 0.05, 0.08, 0.008, 0.22, 0.008, PAL.glass, { rot: [0, 0, 38], pick: st.id + '.rod', lod: 1 });
      Cy2(0.82, T + 0.04, -0.05, 0.04, 0.04, 0.08, [90, 120, 160], { pick: st.id + '.burner' }, 10); Cy2(0.82, T + 0.1, -0.05, 0.016, 0.0, 0.05, [255, 170, 60], { emissive: 1, lod: 1 }, 6);
      /* 铁架台 + 试管架（真实化学台常见小件，拾取 id 复用 .rod / .beakerB，不新增设备） */
      B(0.74, T + 0.02, -0.2, 0.2, 0.02, 0.14, [56, 62, 70], { pick: st.id + '.rod' });
      Cy2(0.74, T + 0.27, -0.2, 0.012, 0.012, 0.48, PAL.metal, { pick: st.id + '.rod', spec: 0.5, lod: 1 }, 8);
      B(0.65, T + 0.38, -0.2, 0.13, 0.014, 0.014, [62, 68, 78], { pick: st.id + '.rod', lod: 1 });
      B(-0.36, T + 0.02, 0.27, 0.3, 0.032, 0.11, [112, 88, 62], { pick: st.id + '.beakerB' });
      [[-0.45, [200, 226, 238]], [-0.36, [214, 226, 236]], [-0.27, [190, 220, 232]]].forEach(function (t) { Cy2(t[0], T + 0.1, 0.27, 0.017, 0.017, 0.14, t[1], { alpha: 0.5, double: true, pick: st.id + '.beakerB', spec: 0.45, lod: 1 }, 8); });
      /* 洗瓶（真实化学台小件；不新增设备 id） */
      Cy2(0.3, T + 0.06, 0.26, 0.03, 0.03, 0.1, [212, 220, 226], { spec: 0.35, pick: null, lod: 1 }, 8);
      Cy2(0.3, T + 0.122, 0.26, 0.022, 0.018, 0.026, [70, 122, 196], { pick: null, lod: 1 }, 8);
      B(0.318, T + 0.15, 0.26, 0.012, 0.06, 0.012, [70, 122, 196], { rot: [0, 0, 22], pick: null, lod: 1 });
      /* 第五轮：高中 18 实验通用器材角——容量瓶/滴定台/过滤漏斗/球棍模型（装饰不拾取，不新增设备 id） */
      [[-0.12, [30, 80, 140]], [-0.01, [180, 96, 36]]].forEach(function (vf) { DC(vf[0], T + 0.008, -0.33, 0.045, 0.045, 0.016, PAL.glass, { alpha: 0.42, double: true, spec: 0.5, lod: 1 }, 10); DC(vf[0], T + 0.048, -0.33, 0.036, 0.024, 0.064, PAL.glass, { alpha: 0.42, double: true, spec: 0.5, lod: 1 }, 10); DC(vf[0], T + 0.11, -0.33, 0.011, 0.011, 0.07, PAL.glass, { alpha: 0.48, double: true, spec: 0.5, lod: 1 }, 8); DC(vf[0], T + 0.152, -0.33, 0.014, 0.012, 0.02, vf[1], { lod: 1 }, 8); });
      DB(0.42, T + 0.008, -0.3, 0.23, 0.016, 0.15, [56, 62, 70], { lod: 1 }); DC(0.51, T + 0.2, -0.3, 0.009, 0.009, 0.4, PAL.metal, { spec: 0.5, lod: 1 }, 8); DB(0.4, T + 0.33, -0.3, 0.19, 0.012, 0.012, [62, 68, 78], { lod: 1 });
      [[0.33, [70, 122, 196]], [0.39, [176, 96, 36]]].forEach(function (br) { DC(br[0], T + 0.2, -0.3, 0.011, 0.011, 0.34, PAL.glass, { alpha: 0.5, double: true, spec: 0.55, lod: 1 }, 8); DC(br[0], T + 0.04, -0.3, 0.012, 0.012, 0.022, [70, 78, 90], { lod: 1 }, 8); DC(br[0], T + 0.092, -0.3, 0.002, 0.002, 0.045, br[1], { lod: 1 }, 5); });
      DC(-0.02, T + 0.035, -0.16, 0.06, 0.014, 0.06, PAL.glass, { alpha: 0.35, double: true, spec: 0.45, lod: 1 }, 10); DC(-0.02, T + 0.006, -0.16, 0.05, 0.05, 0.022, PAL.glass, { alpha: 0.3, double: true, lod: 1 }, 10);
      [[-0.08, 0.02, 0.02, [40, 44, 52]], [-0.02, 0.02, 0.02, [205, 58, 50]], [0.04, 0.02, 0.02, [205, 58, 50]], [-0.02, 0.065, 0.02, [52, 64, 82]], [-0.02, 0.11, 0.02, [228, 230, 232]]].forEach(function (ba) { A(C.sphere(ba[2], 7, 4), ba[0], T + ba[1] + 0.01, 0.27, ba[3], { lod: 1 }); });
      DB(-0.02, T + 0.04, 0.27, 0.008, 0.07, 0.008, [190, 198, 206], { lod: 1 }); DB(-0.05, T + 0.075, 0.27, 0.06, 0.008, 0.008, [190, 198, 206], { rot: [0, 0, 28], lod: 1 });
      /* 第七轮：电化学实验角（原电池 / 电镀槽）与恒温水浴锅——补齐化学能转电能、简单电镀、反应速率与糖类水浴等高中必做实验器材 */
      Cy2(-0.82, T + 0.06, -0.28, 0.058, 0.058, 0.11, PAL.glass, { alpha: 0.42, double: true, pick: st.id + '.electro', lod: 1, spec: 0.5 }, 12);
      Cy2(-0.82, T + 0.034, -0.28, 0.052, 0.052, 0.052, [206, 226, 236], { alpha: 0.72, pick: null, lod: 1 }, 12);
      B(-0.846, T + 0.1, -0.3, 0.014, 0.12, 0.042, [150, 158, 168], { pick: st.id + '.electro', lod: 1 });
      B(-0.794, T + 0.1, -0.3, 0.014, 0.12, 0.042, [188, 96, 64], { pick: st.id + '.electro', lod: 1 });
      B(-0.74, T + 0.16, -0.31, 0.12, 0.006, 0.006, [190, 50, 44], { pick: st.id + '.electro', lod: 1 });
      B(-0.652, T + 0.16, -0.31, 0.07, 0.006, 0.006, [42, 46, 54], { pick: st.id + '.electro', lod: 1 });
      meter(-0.66, -0.35, 'E', 'electro', [60, 70, 82]);
      Cy2(-0.86, T + 0.045, 0.33, 0.052, 0.052, 0.09, PAL.glass, { alpha: 0.42, double: true, pick: st.id + '.plating', lod: 1, spec: 0.5 }, 12);
      Cy2(-0.86, T + 0.027, 0.33, 0.047, 0.047, 0.048, [52, 132, 214], { alpha: 0.78, pick: null, lod: 1 }, 12);
      B(-0.885, T + 0.09, 0.31, 0.012, 0.11, 0.038, [194, 104, 66], { pick: st.id + '.plating', lod: 1 });
      B(-0.835, T + 0.09, 0.31, 0.012, 0.11, 0.038, [178, 184, 192], { pick: st.id + '.plating', lod: 1 });
      B(-0.68, T + 0.045, 0.35, 0.13, 0.07, 0.08, [58, 68, 80], { pick: st.id + '.plating', lod: 1 });
      B(-0.68, T + 0.086, 0.35, 0.1, 0.014, 0.05, [204, 62, 48], { pick: st.id + '.plating', lod: 1 });
      B(-0.755, T + 0.115, 0.335, 0.09, 0.005, 0.005, [190, 50, 44], { pick: st.id + '.plating', lod: 1 });
      B(-0.665, T + 0.085, 0.31, 0.09, 0.005, 0.005, [40, 44, 52], { pick: st.id + '.plating', lod: 1 });
      DB(0.84, T + 0.06, 0.29, 0.22, 0.12, 0.16, [176, 186, 196], { pick: st.id + '.waterbath', spec: 0.35 });
      DB(0.84, T + 0.123, 0.29, 0.17, 0.012, 0.11, [64, 140, 188], { pick: st.id + '.waterbath', lod: 1 });
      DB(0.82, T + 0.07, 0.372, 0.075, 0.034, 0.008, [22, 48, 44], { emissive: 0.4, lod: 1, pick: null });
      DB(0.8, T + 0.088, 0.377, 0.034, 0.012, 0.004, [120, 226, 178], { emissive: 0.8, lod: 1, pick: null });
      [[0.79, 0], [0.85, 0.02]].forEach(function (tb) { DC(tb[0], T + 0.135, 0.27 + tb[1], 0.016, 0.016, 0.11, PAL.glass, { alpha: 0.5, double: true, spec: 0.45, lod: 1 }, 8); });
    } else if (k === 'hood' || k === 'culture') {
      var dep = hy * 2, isHood = k === 'hood', body = isHood ? [226, 230, 234] : [214, 226, 236];
      B(0, 0.44, 0, hx * 2, 0.88, dep, body, { pick: st.id + '.' + (isHood ? 'bottle' : 'cabinet') });
      B(0, 0.9, 0, hx * 2, 0.04, dep, PAL.bench); B(0, 2.2, 0, hx * 2, 0.08, dep, body); B(0, 1.55, -hy + 0.03, hx * 2, 1.3, 0.06, [200, 206, 214]);
      B(-hx + 0.03, 1.55, 0, 0.06, 1.3, dep, body); B(hx - 0.03, 1.55, 0, 0.06, 1.3, dep, body);
      var sh = isHood ? 0.3 : 0.2; d.sashW = hx * 2 - 0.14; d.sash = B(0, 0.94 + sh / 2, hy - 0.04, d.sashW, sh, 0.03, PAL.glass, { alpha: 0.38, double: true, dyn: true, pick: st.id + '.' + (isHood ? 'sash' : 'cabinet') });
      B(0, 0.94 + sh + 0.02, hy - 0.04, hx * 2 - 0.14, 0.04, 0.05, [90, 100, 112], { dyn: true });
      d.sashBar = w.items[w.items.length - 1];
      B(0, 2.1, hy - 0.05, 0.3, 0.12, 0.04, [40, 48, 58], { pick: st.id + '.' + (isHood ? 'gauge' : 'incubator') });
      d.glows.gauge = B(0.12, 2.1, hy - 0.03, 0.05, 0.05, 0.02, [80, 220, 120], { emissive: 1, dyn: true, lod: 1 });
      if (isHood) {
        d.fan = Cy2(-0.5, 2.26, 0, 0.14, 0.14, 0.04, [80, 90, 100], { pick: st.id + '.fan', lod: 1 }, 12); Cy2(-0.5, 2.29, 0, 0.03, 0.03, 0.02, [200, 50, 50], { emissive: 1, lod: 1 }, 6); beaker(0.3, 0.0, 'hood', 'bottle', [200, 226, 238]);
        /* 第五轮：柜内制气/尾气吸收装置（不同价态含硫、卤素递变、乙酸乙酯等共用；纯装饰不拾取） */
        A(C.sphere(0.075, 9, 5), -0.5, 0.985, -0.08, PAL.glass, { alpha: 0.4, double: true, spec: 0.5, lod: 1 }); DC(-0.5, 0.985, -0.08, 0.055, 0.055, 0.02, [176, 204, 124], { alpha: 0.6, lod: 1 }, 10);
        DC(-0.5, 1.09, -0.08, 0.018, 0.018, 0.09, PAL.glass, { alpha: 0.45, double: true, lod: 1 }, 8); DC(-0.5, 1.16, -0.08, 0.011, 0.032, 0.075, PAL.glass, { alpha: 0.4, double: true, lod: 1 }, 8); DC(-0.5, 1.205, -0.08, 0.009, 0.009, 0.03, [70, 78, 90], { lod: 1 }, 6);
        DB(-0.38, 1.06, -0.08, 0.18, 0.008, 0.008, PAL.glass, { alpha: 0.6, rot: [0, 0, 8], lod: 1 }); DC(-0.25, 1.0, -0.05, 0.032, 0.032, 0.16, PAL.glass, { alpha: 0.4, double: true, spec: 0.45, lod: 1 }, 10); DC(-0.25, 0.94, -0.05, 0.03, 0.03, 0.04, [214, 226, 236], { alpha: 0.5, lod: 1 }, 10);
        /* 通风柜顶部排风管（接到吊顶）+ 视窗两侧限位刻度块 + 柜内导流板（装饰不拾取） */
        B(-0.45, 2.63, 0, 0.3, 0.78, 0.3, [186, 192, 200]);
        B(-0.45, 2.98, 0, 0.36, 0.04, 0.36, [150, 158, 168], { pick: null, lod: 1 });
        [-1, 1].forEach(function (sd) { [1.5, 1.68].forEach(function (yy) { B(sd * (hx - 0.05), yy, hy - 0.02, 0.05, 0.018, 0.02, sd < 0 ? [224, 178, 64] : [86, 96, 110], { pick: null, lod: 1 }); }); });
        B(0, 1.5, -hy + 0.1, hx * 2 - 0.26, 0.9, 0.02, [150, 162, 174], { pick: null, lod: 1 });
        /* 第七轮：柜内右侧酯化/回流装置（圆底烧瓶 + 斜置冷凝管 + 饱和碳酸钠接收烧杯） */
        B(0.52, 0.932, -0.18, 0.16, 0.024, 0.12, [56, 62, 70], { pick: st.id + '.ester', lod: 1 });
        Cy2(0.47, 1.16, -0.18, 0.012, 0.012, 0.48, PAL.metal, { pick: st.id + '.ester', spec: 0.5, lod: 1 }, 8);
        B(0.55, 1.11, -0.14, 0.14, 0.012, 0.012, [62, 68, 78], { pick: st.id + '.ester', lod: 1 });
        A(C.sphere(0.065, 10, 6), 0.6, 1.045, -0.08, PAL.glass, { alpha: 0.4, double: true, spec: 0.5, pick: st.id + '.ester' });
        A(C.sphere(0.045, 8, 5), 0.6, 1.03, -0.08, [232, 218, 178], { alpha: 0.55, pick: null, lod: 1 });
        DC(0.63, 1.13, -0.08, 0.017, 0.017, 0.08, PAL.glass, { alpha: 0.45, double: true, pick: st.id + '.ester', lod: 1, rot: [0, 0, -35] }, 8);
        DC(0.73, 1.22, -0.08, 0.028, 0.028, 0.36, PAL.glass, { alpha: 0.42, double: true, spec: 0.5, pick: st.id + '.ester', rot: [0, 0, -35] }, 10);
        DC(0.73, 1.22, -0.08, 0.012, 0.012, 0.42, PAL.glass, { alpha: 0.48, double: true, pick: st.id + '.ester', lod: 1, rot: [0, 0, -35] }, 8);
        DC(0.74, 0.965, 0.02, 0.04, 0.04, 0.09, PAL.glass, { alpha: 0.4, double: true, pick: st.id + '.ester', lod: 1 }, 10);
        DC(0.74, 0.945, 0.02, 0.036, 0.036, 0.045, [206, 226, 236], { alpha: 0.62, pick: null, lod: 1 }, 10);
      } else {
        /* 生物安全柜：前格栅回风口 + 顶部 HEPA 箱与排风管（区别于只保护样品的超净台） */
        B(0, 0.93, hy + 0.008, hx * 2 - 0.2, 0.055, 0.02, [62, 72, 84], { pick: st.id + '.cabinet', lod: 1 });
        B(0, 2.3, 0, hx * 2 - 0.22, 0.1, dep - 0.1, [196, 204, 212], { pick: null });
        B(0.4, 2.66, -0.02, 0.26, 0.62, 0.26, [186, 192, 200]);
        B(0.4, 2.98, -0.02, 0.32, 0.04, 0.32, [150, 158, 168], { pick: null, lod: 1 });
        B(0, 0.82, hy - 0.05, hx * 2 - 0.24, 0.05, 0.03, [96, 110, 124], { pick: null, lod: 1 });
        Cy2(0.45, 0.98, 0.1, 0.03, 0.03, 0.08, [90, 120, 160], { pick: st.id + '.burner' }, 8); Cy2(0.45, 1.03, 0.1, 0.014, 0, 0.04, [255, 170, 60], { emissive: 1, lod: 1 }, 6);
        B(-0.35, 0.96, 0.12, 0.006, 0.2, 0.006, [200, 180, 120], { rot: [0, 0, 60], pick: st.id + '.loop', lod: 1 });
        [[-0.2, -0.15], [0.05, -0.2], [-0.1, -0.05]].forEach(function (p) { Cy2(p[0], 0.925, p[1], 0.05, 0.05, 0.014, PAL.glass, { alpha: 0.55, double: true, pick: st.id + '.plates', lod: 1 }, 12); });
        for (var ci = 0; ci < 24; ci++) { var ang = ci * 2.4, rr = 0.012 + (ci % 5) * 0.008; d.colonies.push(Cy2(-0.1 + Math.cos(ang) * rr, 0.935, -0.05 + Math.sin(ang) * rr, 0.006, 0.006, 0.004, [236, 214, 150], { dyn: true, visible: false, lod: 1 }, 5)); }
        /* 第五轮：BSC 内培养/发酵锥形瓶与涂布棒（酵母菌纯化、脲细菌计数、果酒/果醋、乳酸发酵共用；不拾取） */
        [[-0.58, -0.16, [220, 188, 98], 0.07], [-0.48, -0.24, [198, 216, 196], 0.055], [-0.64, 0.0, [214, 164, 86], 0.05]].forEach(function (cf) { DC(cf[0], 0.985, cf[1], 0.038, 0.014, 0.17, PAL.glass, { alpha: 0.42, double: true, spec: 0.45, lod: 1 }, 10); DC(cf[0], 0.935, cf[1], 0.034, 0.03, cf[3] + 0.035, cf[2], { alpha: 0.55, lod: 1 }, 10); A(C.sphere(0.014, 6, 4), cf[0], 1.078, cf[1], [236, 230, 214], { lod: 1 }); });
        DB(-0.44, 0.928, 0.21, 0.14, 0.006, 0.014, [176, 186, 196], { lod: 1 }); DB(-0.36, 0.928, 0.21, 0.03, 0.012, 0.05, [86, 132, 196], { lod: 1 });
        d.glows.incubator = B(0.2, 2.1, hy - 0.03, 0.12, 0.06, 0.02, [255, 120, 60], { emissive: 0.8, dyn: true, lod: 1 });
      }
    } else if (k === 'instrument') {
      table(T); B(-0.6, T + 0.03, 0, 0.24, 0.06, 0.22, [60, 70, 80], { pick: st.id + '.balance' }); Cy2(-0.6, T + 0.068, 0, 0.07, 0.07, 0.01, PAL.metal, { pick: st.id + '.balance', lod: 1 }, 12); display(-0.6, T + 0.1, -0.1, 'balance', 'balance', '0.00 g');
      B(0.1, T + 0.08, 0.05, 0.12, 0.16, 0.09, PAL.white, { pick: st.id + '.phmeter' }); display(0.1, T + 0.12, 0.1, 'ph', 'phmeter', 'CAL'); Cy2(0.1, T + 0.19, 0.05, 0.012, 0.012, 0.06, [70, 80, 90], { pick: st.id + '.phmeter', lod: 1 }, 8);
      beaker(0.1, 0.22, 'ph', 'phmeter', [200, 226, 238]); Cy2(0.1, T + 0.13, 0.22, 0.005, 0.005, 0.2, [200, 220, 230], { alpha: 0.6, double: true, pick: st.id + '.phmeter', lod: 1 }, 6);
      [[0.55, [120, 200, 120]], [0.7, [220, 160, 80]]].forEach(function (b) { Cy2(b[0], T + 0.05, -0.05, 0.03, 0.03, 0.1, b[1], { pick: st.id + '.buffer', lod: 1 }, 8); });
      Cy2(0.55, T + 0.05, 0.2, 0.035, 0.035, 0.1, [200, 226, 238], { alpha: 0.6, double: true, pick: st.id + '.bottle', lod: 1 }, 8);
      /* 砝码盒 */
      B(0.55, T + 0.025, 0.1, 0.2, 0.05, 0.1, [78, 66, 52], { pick: st.id + '.balance' });
      [0.48, 0.55, 0.62].forEach(function (w, i) { Cy2(w, T + 0.06, 0.1, 0.018, 0.018, 0.04 + i * 0.006, [206, 172, 92], { pick: st.id + '.balance', spec: 0.45, lod: 1 }, 8); });
      /* 第五轮：定量分析室——容量瓶×2、双管滴定台、移液管与洗耳球（高中溶液配制/中和滴定/盐类水解共用；不拾取） */
      [[-0.32, [30, 80, 140]], [-0.2, [180, 96, 36]]].forEach(function (vf) { DC(vf[0], T + 0.008, -0.31, 0.042, 0.042, 0.015, PAL.glass, { alpha: 0.42, double: true, spec: 0.5, lod: 1 }, 10); DC(vf[0], T + 0.046, -0.31, 0.034, 0.022, 0.06, PAL.glass, { alpha: 0.42, double: true, spec: 0.5, lod: 1 }, 10); DC(vf[0], T + 0.105, -0.31, 0.01, 0.01, 0.066, PAL.glass, { alpha: 0.48, double: true, spec: 0.5, lod: 1 }, 8); DC(vf[0], T + 0.146, -0.31, 0.013, 0.011, 0.02, vf[1], { lod: 1 }, 8); });
      DB(0.38, T + 0.008, -0.3, 0.24, 0.016, 0.15, [56, 62, 70], { lod: 1 }); DC(0.48, T + 0.2, -0.3, 0.009, 0.009, 0.4, PAL.metal, { spec: 0.5, lod: 1 }, 8); DB(0.36, T + 0.34, -0.3, 0.2, 0.012, 0.012, [62, 68, 78], { lod: 1 });
      [[0.29, [70, 122, 196]], [0.35, [176, 96, 36]]].forEach(function (br) { DC(br[0], T + 0.2, -0.3, 0.011, 0.011, 0.34, PAL.glass, { alpha: 0.5, double: true, spec: 0.55, lod: 1 }, 8); DC(br[0], T + 0.04, -0.3, 0.012, 0.012, 0.022, [70, 78, 90], { lod: 1 }, 8); DC(br[0], T + 0.09, -0.3, 0.002, 0.002, 0.045, br[1], { lod: 1 }, 5); });
      DB(-0.25, T + 0.012, 0.26, 0.26, 0.006, 0.018, PAL.glass, { alpha: 0.55, rot: [0, 0, 12], lod: 1 }); A(C.sphere(0.032, 8, 5), -0.11, T + 0.03, 0.26, [188, 62, 54], { lod: 1 }); DB(0.7, T + 0.06, -0.32, 0.26, 0.1, 0.1, [188, 196, 204], { lod: 1 }); DB(0.7, T + 0.115, -0.32, 0.22, 0.012, 0.07, [118, 128, 140], { lod: 1 });
    } else if (k === 'store') {
      B(0, 1.0, -hy + 0.08, hx * 2, 2.0, 0.16, [96, 108, 120], { pick: st.id + '.shelf' }); [0.5, 1.0, 1.5].forEach(function (h) { B(0, h, 0.0, hx * 2 - 0.1, 0.03, 0.5, [80, 92, 104], { pick: st.id + '.shelf' }); });
      [[0, [60, 110, 200]], [1, [150, 160, 170]], [2, [130, 80, 40]], [3, [220, 180, 60]]].forEach(function (b) { Cy2(-0.36 + b[0] * 0.24, 0.0, 0.22, 0.1, 0.1, 0.42, b[1], { pick: st.id + '.barrels', lod: 0 }, 10); Cy2(-0.36 + b[0] * 0.24, 0.22, 0.22, 0.11, 0.11, 0.03, [40, 48, 56], { pick: st.id + '.barrels', lod: 1 }, 10); });
      [[-0.3, [40, 110, 220]], [0, [200, 80, 60]], [0.3, [240, 200, 80]]].forEach(function (b, i) { Cy2(b[0], 0.585 + (i % 2) * 0.5, -0.1, 0.045, 0.045, 0.14, b[1], { pick: st.id + '.shelf', lod: 1 }, 6); });
      B(0.0, 1.85, 0.12, 0.7, 0.3, 0.02, [30, 40, 50], { emissive: 0.6, pick: st.id + '.label' });
      /* 防爆危化品柜：易燃黄 / 腐蚀蓝白（分色语义，纯几何色块不描摹标准图形） */
      B(-0.21, 1.0, -0.45, 0.36, 1.5, 0.24, [208, 168, 48], { pick: st.id + '.shelf' });
      B(-0.21, 1.0, -0.32, 0.26, 0.95, 0.015, [186, 148, 40], { pick: st.id + '.shelf', lod: 1 });
      B(0.21, 1.0, -0.45, 0.36, 1.5, 0.24, [66, 116, 186], { pick: st.id + '.shelf' });
      B(0.21, 1.0, -0.32, 0.26, 0.95, 0.015, PAL.white, { pick: st.id + '.shelf', lod: 1 });
      B(-0.21, 1.63, -0.31, 0.02, 0.05, 0.03, [150, 158, 168], { pick: null, lod: 1 }); B(0.21, 1.63, -0.31, 0.02, 0.05, 0.03, [150, 158, 168], { pick: null, lod: 1 });
      /* 第五轮：四色危化品柜补齐——可燃红（上左）/ 毒害灰白（上右），与下层易燃黄/腐蚀蓝白构成四类色块语义（不描摹标准图形） */
      DB(-0.21, 1.96, -0.45, 0.36, 0.3, 0.24, [190, 64, 52], {}); DB(-0.21, 1.96, -0.32, 0.27, 0.17, 0.015, [208, 84, 68], { lod: 1 });
      DB(0.21, 1.96, -0.45, 0.36, 0.3, 0.24, [212, 214, 208], {}); DB(0.21, 1.96, -0.32, 0.27, 0.17, 0.015, [232, 234, 228], { lod: 1 });
      DB(-0.21, 1.96, -0.305, 0.018, 0.06, 0.03, [150, 158, 168], { lod: 1 }); DB(0.21, 1.96, -0.305, 0.018, 0.06, 0.03, [150, 158, 168], { lod: 1 });
      DB(-0.21, 1.96, -0.29, 0.12, 0.04, 0.012, [30, 36, 44], { lod: 1 }); DB(0.21, 1.96, -0.29, 0.12, 0.04, 0.012, [30, 36, 44], { lod: 1 });
    } else if (k === 'safety') {
      if (subject === 'phy') {
        /* 物理实验室用电应急站：配电箱总闸/急停（对应便签「应急断电按钮」）+ 喷淋 + 灭火器 + 急救箱 */
        B(0, 0.9, -hy + 0.06, hx * 2, 1.8, 0.12, [168, 176, 186]);
        B(0, 1.45, -hy + 0.14, 0.52, 0.72, 0.1, [140, 148, 160], { pick: st.id + '.eyewash' });
        B(0, 1.48, -hy + 0.2, 0.4, 0.5, 0.02, [60, 68, 80], { pick: st.id + '.eyewash', lod: 1 });
        B(0.1, 1.58, -hy + 0.22, 0.08, 0.2, 0.04, [212, 60, 48], { pick: st.id + '.eyewash', lod: 1 });
        Cy2(-0.1, 1.52, -hy + 0.22, 0.05, 0.05, 0.04, [232, 196, 64], { rot: [90, 0, 0], pick: st.id + '.eyewash', lod: 1 }, 10);
      } else {
        B(0, 0.9, -hy + 0.06, hx * 2, 1.8, 0.12, [190, 60, 50]);
        B(-hx + 0.16, 1.74, -hy + 0.13, 0.24, 0.24, 0.02, [56, 178, 96], { pick: null, lod: 1 });
        Cy2(-0.3, 0.45, 0.15, 0.02, 0.02, 0.9, [58, 170, 102], { pick: st.id + '.eyewash', lod: 1 }, 8); Cy2(-0.3, 0.92, 0.15, 0.12, 0.12, 0.04, PAL.white, { pick: st.id + '.eyewash', lod: 1 }, 12);
      }
      Cy2(0.3, 1.4, 0.1, 0.02, 0.02, 2.8, PAL.metal, { pick: st.id + '.shower', lod: 1 }, 8); Cy2(0.3, 2.76, 0.1, 0.16, 0.05, 0.1, PAL.metal, { pick: st.id + '.shower', lod: 1 }, 10);
      Cy2(0.0, 0.55, 0.3, 0.07, 0.07, 0.46, PAL.red, { pick: st.id + '.extinguisher', lod: 0 }, 10); Cy2(0.0, 0.8, 0.3, 0.025, 0.025, 0.06, [40, 44, 50], { pick: st.id + '.extinguisher', lod: 1 }, 6);
      B(-0.35, 1.5, 0.15, 0.3, 0.22, 0.1, PAL.white, { pick: st.id + '.aid' }); B(-0.35, 1.5, 0.2, 0.12, 0.04, 0.02, PAL.red, { pick: st.id + '.aid', lod: 1 }); B(-0.35, 1.5, 0.2, 0.04, 0.12, 0.02, PAL.red, { pick: st.id + '.aid', lod: 1 });
    } else if (k === 'prep') {
      table(T); B(-0.5, T + 0.01, 0.0, 0.16, 0.01, 0.1, PAL.glass, { alpha: 0.6, double: true, pick: st.id + '.slide', lod: 1 }); B(-0.5, T + 0.02, 0.0, 0.1, 0.004, 0.1, PAL.glass, { alpha: 0.6, double: true, pick: st.id + '.slide', lod: 1 });
      [[-0.15, [150, 100, 30]], [0.02, [40, 70, 180]]].forEach(function (b) { Cy2(b[0], T + 0.04, -0.08, 0.025, 0.025, 0.08, b[1], { pick: st.id + '.dropper', lod: 1 }, 8); });
      B(0.25, T + 0.01, 0.1, 0.14, 0.006, 0.012, PAL.metal, { rot: [0, 0, 0], pick: st.id + '.forceps', lod: 1 });
      B(0.7, T + 0.02, -0.1, 0.1, 0.04, 0.1, [60, 70, 80], { pick: st.id + '.lamp' }); B(0.7, T + 0.2, -0.1, 0.02, 0.32, 0.02, PAL.metal, { pick: st.id + '.lamp', lod: 1 }); B(0.62, T + 0.36, -0.05, 0.14, 0.06, 0.1, [255, 245, 220], { emissive: 1, pick: st.id + '.lamp', lod: 1 });
      /* 标本制备室常驻小件：染色盘 + 玻片盒（拾取复用 .slide，不新增设备） */
      B(-0.25, T + 0.02, 0.22, 0.3, 0.03, 0.14, [70, 92, 110], { pick: st.id + '.slide', lod: 1 });
      B(-0.25, T + 0.04, 0.22, 0.24, 0.01, 0.1, [88, 112, 132], { pick: st.id + '.slide', lod: 1 });
      B(0.42, T + 0.04, -0.2, 0.16, 0.08, 0.12, [206, 214, 222], { pick: st.id + '.slide', lod: 1 });
      B(0.42, T + 0.085, -0.2, 0.13, 0.008, 0.09, PAL.glass, { pick: st.id + '.slide', lod: 1 });
      /* 第五轮：生物准备室常驻通用设备——恒温水浴锅、研钵、层析缸、洋葱根尖培养皿（酶/色素提取/光合/呼吸/DNA 等共用；不拾取） */
      DB(-0.6, T + 0.085, -0.3, 0.4, 0.17, 0.22, [176, 186, 196], {}); DB(-0.6, T + 0.176, -0.3, 0.34, 0.012, 0.16, [54, 72, 84], { lod: 1 }); DB(-0.6, T + 0.184, -0.3, 0.06, 0.02, 0.012, [84, 220, 140], { emissive: 0.6, lod: 1 });
      [[-0.7, 0.0], [-0.62, 0.03], [-0.54, -0.02]].forEach(function (tb) { DC(tb[0], T + 0.23, -0.3 + tb[1], 0.016, 0.016, 0.12, PAL.glass, { alpha: 0.45, double: true, lod: 1 }, 8); DC(tb[0], T + 0.2, -0.3 + tb[1], 0.013, 0.013, 0.04, [214, 196, 120], { alpha: 0.65, lod: 1 }, 8); });
      DC(-0.08, T + 0.04, -0.31, 0.05, 0.072, 0.075, [204, 208, 202], { spec: 0.2, lod: 1 }, 10); DC(-0.08, T + 0.075, -0.31, 0.062, 0.062, 0.008, [176, 180, 172], { lod: 1 }, 10); B(-0.03, T + 0.095, -0.29, 0.02, 0.12, 0.02, [214, 216, 210], { rot: [24, 0, 26], lod: 1 });
      DB(0.18, T + 0.085, -0.31, 0.16, 0.17, 0.12, PAL.glass, { alpha: 0.28, double: true, spec: 0.5, lod: 1 }, {}); DB(0.18, T + 0.172, -0.31, 0.18, 0.012, 0.14, [88, 98, 112], { lod: 1 }); DB(0.18, T + 0.086, -0.31, 0.085, 0.15, 0.004, [234, 236, 226], { lod: 1 }); DB(0.18, T + 0.035, -0.31, 0.1, 0.025, 0.008, [86, 152, 76], { lod: 1 }); A(C.sphere(0.012, 6, 4), 0.17, T + 0.12, -0.305, [232, 186, 52], { lod: 1 });
      DC(0.7, T + 0.014, 0.22, 0.075, 0.075, 0.026, PAL.glass, { alpha: 0.35, double: true, spec: 0.45, lod: 1 }, 12); DC(0.7, T + 0.018, 0.22, 0.064, 0.064, 0.012, [198, 216, 220], { alpha: 0.5, lod: 1 }, 12);
      [[0.68, 0.21], [0.71, 0.23], [0.73, 0.2], [0.69, 0.24]].forEach(function (rt) { DC(rt[0], T + 0.028, rt[1], 0.007, 0.009, 0.035, [200, 170, 116], { rot: [0, 0, 38], lod: 1 }, 5); });
      /* 第七轮：分子生物学角——PCR 仪（0.47,0.06）与水平电泳槽/稳压电源（左前），补齐 DNA 提取、扩增与电泳鉴定器材 */
      DB(0.47, T + 0.045, 0.06, 0.16, 0.09, 0.14, [68, 76, 88], { pick: st.id + '.pcr', spec: 0.35 });
      DB(0.47, T + 0.102, 0.06, 0.15, 0.03, 0.13, [196, 204, 212], { pick: st.id + '.pcr', lod: 1 });
      DB(0.47, T + 0.155, 0.08, 0.07, 0.016, 0.02, [40, 50, 58], { pick: st.id + '.pcr', lod: 1 });
      DB(0.47, T + 0.054, 0.134, 0.085, 0.034, 0.006, [22, 48, 44], { emissive: 0.4, lod: 1, pick: null });
      DB(0.47, T + 0.07, 0.138, 0.05, 0.01, 0.003, [120, 226, 178], { emissive: 0.8, lod: 1, pick: null });
      DB(-0.68, T + 0.03, 0.28, 0.24, 0.055, 0.14, [188, 210, 224], { alpha: 0.55, spec: 0.35, pick: st.id + '.electro' });
      DB(-0.68, T + 0.058, 0.28, 0.2, 0.006, 0.1, [62, 74, 90], { pick: st.id + '.electro', lod: 1 });
      DB(-0.68, T + 0.026, 0.23, 0.2, 0.02, 0.014, [190, 50, 44], { pick: st.id + '.electro', lod: 1 });
      DB(-0.68, T + 0.026, 0.33, 0.2, 0.02, 0.014, [40, 44, 52], { pick: st.id + '.electro', lod: 1 });
      DB(-0.8, T + 0.06, 0.1, 0.12, 0.12, 0.1, [86, 98, 112], { pick: st.id + '.electro', spec: 0.3 });
      DB(-0.82, T + 0.075, 0.152, 0.055, 0.03, 0.006, [22, 48, 44], { emissive: 0.4, lod: 1, pick: null });
      DB(-0.8, T + 0.125, 0.1, 0.1, 0.01, 0.08, [60, 68, 80], { pick: st.id + '.electro', lod: 1 });
      B(-0.74, T + 0.09, 0.17, 0.09, 0.006, 0.006, [190, 50, 44], { pick: st.id + '.electro', lod: 1 });
      B(-0.74, T + 0.09, 0.17, 0.006, 0.006, 0.13, [40, 44, 52], { pick: st.id + '.electro', lod: 1 });
    } else if (k === 'micro') {
      table(T); B(0, T + 0.015, 0, 0.16, 0.03, 0.22, [40, 46, 56], { pick: st.id + '.scope' }); B(0.02, T + 0.14, -0.07, 0.06, 0.22, 0.06, [40, 46, 56], { rot: [0, 0, -14], pick: st.id + '.scope' });
      Cy2(-0.03, T + 0.3, -0.05, 0.02, 0.02, 0.1, [40, 46, 56], { rot: [0, 0, -28], pick: st.id + '.scope', lod: 1 }, 8);
      Cy2(-0.02, T + 0.17, 0.0, 0.045, 0.045, 0.03, [60, 66, 78], { pick: st.id + '.turret', lod: 1 }, 10); [[-0.04, 0.02], [0.0, 0.03], [0.03, 0.02]].forEach(function (o) { Cy2(o[0], T + 0.15, 0.0 + o[1] * 0.5, 0.008, 0.008, 0.04, [200, 210, 220], { pick: st.id + '.turret', lod: 1 }, 6); });
      B(0, T + 0.09, 0.05, 0.14, 0.01, 0.1, [60, 66, 78], { pick: st.id + '.scope' }); B(0, T + 0.098, 0.05, 0.06, 0.004, 0.03, PAL.glass, { alpha: 0.7, double: true, pick: st.id + '.slide', lod: 1 });
      d.light = Cy2(0, T + 0.045, 0.05, 0.02, 0.02, 0.02, [255, 250, 230], { emissive: 1, dyn: true, pick: st.id + '.light', lod: 1 }, 8);
      d.glows.ring = B(0.07, T + 0.2, -0.04, 0.012, 0.012, 0.012, [80, 200, 120], { emissive: 1, dyn: true, lod: 1 });
      /* 显微镜室常驻小件：玻片盒、镜头纸、香柏油瓶（装饰不拾取） */
      B(-0.45, T + 0.035, -0.11, 0.16, 0.06, 0.1, [64, 74, 86], { pick: null, lod: 1 });
      B(-0.45, T + 0.068, -0.11, 0.12, 0.006, 0.07, PAL.glass, { pick: null, lod: 1 });
      B(0.44, T + 0.012, 0.15, 0.16, 0.02, 0.12, [220, 226, 232], { pick: null, lod: 1 });
      Cy2(0.43, T + 0.05, -0.12, 0.022, 0.022, 0.075, [216, 190, 110], { pick: null, lod: 1, spec: 0.35 }, 8);
      /* 第五轮：血细胞计数板 + 盖玻片 + 手按计数器（酵母菌数量动态、显微计数共用；不拾取） */
      DB(-0.46, T + 0.01, 0.12, 0.17, 0.012, 0.085, [188, 210, 224], { alpha: 0.8, spec: 0.4, lod: 1 }); DB(-0.49, T + 0.017, 0.12, 0.075, 0.003, 0.05, [62, 74, 90], { lod: 1 }); DB(-0.42, T + 0.017, 0.12, 0.04, 0.003, 0.05, [62, 74, 90], { lod: 1 });
      DB(-0.46, T + 0.025, 0.155, 0.09, 0.003, 0.05, PAL.glass, { alpha: 0.65, double: true, lod: 1 });
      DC(0.56, T + 0.04, 0.02, 0.035, 0.035, 0.075, [70, 78, 90], { lod: 1 }, 10); DC(0.56, T + 0.085, 0.02, 0.022, 0.018, 0.02, PAL.metal, { lod: 1 }, 10); DB(0.56, T + 0.06, 0.052, 0.04, 0.032, 0.008, [226, 232, 236], { lod: 1 }); DB(0.56, T + 0.06, 0.057, 0.026, 0.018, 0.003, [24, 30, 38], { lod: 1 });
    } else if (k === 'wash') {
      B(-0.35, 0.55, 0, 0.7, 1.1, 0.8, [206, 214, 222], { pick: st.id + '.autoclave' }); Cy2(-0.35, 0.6, 0.41, 0.26, 0.26, 0.03, [150, 160, 172], { rot: [90, 0, 0], pick: st.id + '.autoclave', lod: 1 }, 14);
      Cy2(-0.35, 0.98, 0.41, 0.06, 0.06, 0.015, PAL.white, { rot: [90, 0, 0], pick: st.id + '.gauge', lod: 1 }, 10); d.glows.gauge = B(-0.1, 0.98, 0.41, 0.05, 0.05, 0.02, [80, 220, 120], { emissive: 1, dyn: true, lod: 1 });
      d.needles.g = A(C.box(0.004, 0.045, 0.004), [cx - 0.35, 0.98, cz + 0.42], [200, 40, 40], { dyn: true, lod: 1 }); d.needles.g.mesh = needleMesh(0.045);
      B(0.45, 0.85, 0, 0.5, 0.06, 0.5, PAL.bench, { pick: st.id + '.sink' }); B(0.45, 0.84, 0, 0.36, 0.03, 0.36, [70, 80, 92], { pick: st.id + '.sink' }); Cy2(0.45, 0.98, -0.2, 0.012, 0.012, 0.2, PAL.metal, { rot: [90, 0, 0], pick: st.id + '.sink', lod: 1 }, 8);
      B(0.45, 0.15, 0.0, 0.7, 0.3, 0.5, [90, 100, 112]); B(0.0, 0.3, 0.22, 0.16, 0.22, 0.1, [220, 70, 50], { pick: st.id + '.sharps' });
      /* 第五轮：洗消间不锈钢器皿沥干架 + 培养基三角瓶（器皿灭菌/培养后整理；不拾取） */
      DB(0.45, 1.46, -hy + 0.045, 0.6, 0.42, 0.05, [126, 136, 148], {}); DB(0.45, 1.67, -hy + 0.06, 0.64, 0.03, 0.09, [156, 166, 178], { lod: 1 });
      [0.25, 0.4, 0.55, 0.7].forEach(function (px2) { [1.55, 1.4].forEach(function (py) { DC(px2, py, -hy + 0.09, 0.008, 0.008, 0.09, PAL.metal, { rot: [90, 0, 0], lod: 1 }, 6); }); });
      [[0.28, 1.5], [0.45, 1.46], [0.62, 1.52]].forEach(function (gl) { DC(gl[0], gl[1], -hy + 0.1, 0.025, 0.03, 0.13, PAL.glass, { alpha: 0.45, double: true, rot: [62, 0, 0], lod: 1 }, 8); });
      [[-0.05, 0.74, -0.1], [-0.02, 0.72, 0.02]].forEach(function (mf) { DC(mf[0], mf[1], mf[2], 0.04, 0.016, 0.16, PAL.glass, { alpha: 0.42, double: true, spec: 0.45, lod: 1 }, 10); DC(mf[0], mf[1] - 0.035, mf[2], 0.036, 0.03, 0.08, [214, 198, 132], { alpha: 0.6, lod: 1 }, 10); A(C.sphere(0.014, 6, 4), mf[0], mf[1] + 0.09, mf[2], [236, 230, 214], { lod: 1 }); });
    } else if (k === 'mech') {
      table(T); B(0, T + 0.08, 0, hx * 2 - 0.2, 0.03, 0.08, PAL.metal, { pick: st.id + '.track' }); [[-hx + 0.3], [hx - 0.3]].forEach(function (p) { B(p[0], T + 0.045, 0, 0.06, 0.05, 0.1, [80, 90, 100], { pick: st.id + '.track', lod: 1 }); });
      d.cart = B(-0.5, T + 0.13, 0, 0.1, 0.07, 0.06, acc, { dyn: true, pick: st.id + '.cart' }); B(0, T + 0.14, 0, 0.012, 0.05, 0.012, [30, 34, 40], { dyn: true, lod: 1 }); d.cartFlag = w.items[w.items.length - 1];
      [[hx - 0.55], [hx - 0.35]].forEach(function (p) { B(p[0], T + 0.14, -0.05, 0.02, 0.14, 0.02, [50, 58, 68], { pick: st.id + '.gate', lod: 1 }); B(p[0], T + 0.14, 0.05, 0.02, 0.14, 0.02, [50, 58, 68], { pick: st.id + '.gate', lod: 1 }); B(p[0], T + 0.21, 0, 0.02, 0.02, 0.12, [50, 58, 68], { pick: st.id + '.gate', lod: 1 }); });
      d.glows.gate = B(hx - 0.35, T + 0.16, -0.05, 0.01, 0.01, 0.01, [255, 60, 60], { emissive: 1, dyn: true, lod: 1 });
      B(-hx + 0.5, T + 0.01, 0.15, 0.5, 0.006, 0.03, [240, 236, 210], { pick: st.id + '.ruler', lod: 1 });
      /* 台下气泵 + 送气口 + 水平仪（气垫导轨实验桌真实配件，拾取复用 .track） */
      B(0.62, 0.13, 0.3, 0.34, 0.22, 0.26, [86, 98, 112], { pick: st.id + '.track', lod: 1 });
      Cy2(0.62, 0.26, 0.16, 0.02, 0.02, 0.12, [60, 70, 82], { rot: [90, 0, 0], pick: null, lod: 1 }, 6);
      B(-0.62, T + 0.022, 0.2, 0.12, 0.024, 0.055, [176, 216, 176], { pick: null, lod: 1 });
      /* 第五轮：力学实验区后侧通用仪器挂板——打点计时器/弹簧钩码/单摆/平抛斜槽/向心力演示器（21 必做实验共用；不拾取） */
      DB(0, T + 0.28, -hy + 0.055, hx * 2 - 0.16, 0.5, 0.035, [100, 110, 124], {}); DB(0, T + 0.035, -hy + 0.07, hx * 2 - 0.16, 0.035, 0.08, [146, 154, 164], { lod: 1 }); DB(0, T + 0.525, -hy + 0.07, hx * 2 - 0.16, 0.03, 0.08, [146, 154, 164], { lod: 1 });
      DB(-0.58, T + 0.14, -hy + 0.15, 0.18, 0.095, 0.12, [50, 58, 72], {}); DC(-0.58, T + 0.15, -hy + 0.22, 0.034, 0.034, 0.014, [220, 224, 228], { rot: [90, 0, 0], lod: 1 }, 10); DC(-0.58, T + 0.15, -hy + 0.232, 0.006, 0.006, 0.02, [200, 60, 50], { rot: [90, 0, 0], lod: 1 }, 6); DB(-0.58, T + 0.06, -hy + 0.19, 0.036, 0.16, 0.006, [236, 230, 204], { rot: [12, 0, 0], lod: 1 });
      [[-0.3, [176, 184, 194]], [-0.22, [132, 150, 178]]].forEach(function (sp) { DC(sp[0], T + 0.32, -hy + 0.14, 0.011, 0.011, 0.18, sp[1], { spec: 0.35, lod: 1 }, 8); B(sp[0], T + 0.215, -hy + 0.14, 0.06, 0.06, 0.045, [72, 80, 92], { lod: 1 }); B(sp[0], T + 0.165, -hy + 0.14, 0.036, 0.026, 0.032, [186, 156, 92], { lod: 1 }); });
      DC(0.0, T + 0.43, -hy + 0.14, 0.024, 0.024, 0.035, [64, 72, 84], { rot: [0, 0, 90], lod: 1 }, 8); DB(0.0, T + 0.32, -hy + 0.14, 0.004, 0.24, 0.004, [206, 212, 218], { lod: 1 }); A(C.sphere(0.036, 9, 5), 0.0, T + 0.18, -hy + 0.14, [62, 72, 88], { lod: 1 }); DC(0.0, T + 0.3, -hy + 0.09, 0.05, 0.05, 0.012, [224, 214, 186], { rot: [90, 0, 0], lod: 1 }, 12);
      DB(0.34, T + 0.425, -hy + 0.14, 0.28, 0.024, 0.075, [156, 166, 178], { rot: [0, 0, -18], lod: 1 }); A(C.sphere(0.03, 8, 5), 0.48, T + 0.36, -hy + 0.14, [210, 210, 214], { lod: 1 }); DB(0.34, T + 0.32, -hy + 0.14, 0.03, 0.18, 0.03, [72, 80, 92], { lod: 1 });
      DB(0.68, T + 0.36, -hy + 0.14, 0.13, 0.026, 0.09, [146, 156, 168], { lod: 1 }); DC(0.68, T + 0.43, -hy + 0.14, 0.012, 0.012, 0.13, PAL.metal, { lod: 1 }, 8); A(C.sphere(0.028, 8, 5), 0.6, T + 0.46, -hy + 0.14, [202, 104, 60], { lod: 1 }); A(C.sphere(0.028, 8, 5), 0.76, T + 0.46, -hy + 0.14, [202, 104, 60], { lod: 1 }); DB(0.68, T + 0.25, -hy + 0.14, 0.12, 0.04, 0.08, [70, 78, 90], { lod: 1 });
    } else if (k === 'elec') {
      table(T); B(-0.65, T + 0.06, -0.1, 0.22, 0.12, 0.16, [60, 70, 82], { pick: st.id + '.supply' }); display(-0.65, T + 0.08, -0.02, 'supply', 'supply', '3.0 V'); Cy2(-0.58, T + 0.13, -0.12, 0.02, 0.02, 0.02, [220, 220, 220], { pick: st.id + '.supply', lod: 1 }, 8);
      meter(-0.15, -0.05, 'A', 'ammeter', acc); meter(0.2, -0.05, 'V', 'voltmeter', acc);
      Cy2(0.6, T + 0.04, -0.1, 0.03, 0.03, 0.16, [220, 190, 120], { rot: [0, 0, 90], pick: st.id + '.resistor', lod: 1 }, 8); B(0.6, T + 0.04, -0.1, 0.02, 0.065, 0.065, [200, 60, 60], { pick: st.id + '.resistor', lod: 1 });
      Cy2(0.0, T + 0.03, 0.22, 0.025, 0.025, 0.5, PAL.metal, { rot: [0, 0, 90], pick: st.id + '.rheostat', lod: 1 }, 8); d.slider = B(0.0, T + 0.07, 0.22, 0.05, 0.05, 0.05, [60, 66, 76], { dyn: true, pick: st.id + '.rheostat', lod: 1 });
      B(0.65, T + 0.02, 0.15, 0.14, 0.04, 0.1, [80, 90, 100], { pick: st.id + '.switch' }); d.needles.sw = A(C.box(0.01, 0.1, 0.01), [cx + 0.65, T + 0.03, cz + 0.15], [220, 200, 120], { dyn: true, pick: st.id + '.switch', lod: 1 }); d.needles.sw.mesh = needleMesh(0.1);
      d.glows.led = B(0.6, T + 0.08, 0.05, 0.03, 0.03, 0.03, [255, 80, 40], { emissive: 0.3, dyn: true, lod: 1 });
      /* 导线（红/黑/蓝，连接电源—电流表—变阻器—电阻—电压表—开关；拾取 id 复用 .switch） */
      wire(-0.55, -0.08, -0.24, -0.05, [194, 52, 46]); wire(-0.15, 0.01, -0.16, 0.2, [30, 34, 40]);
      wire(0.24, 0.22, 0.58, 0.12, [194, 52, 46]); wire(0.6, 0.02, 0.34, -0.05, [62, 112, 186]);
      wire(0.2, -0.095, 0.2, -0.26, [30, 34, 40]); wire(0.2, -0.26, -0.65, -0.26, [30, 34, 40]); wire(-0.65, -0.26, -0.65, -0.185, [30, 34, 40]);
      wire(0.25, 0.22, 0.6, 0.17, [194, 52, 46]); wire(0.65, 0.11, 0.61, 0.075, [30, 34, 40]);
      /* 后挡板 + 电源插座条 + 理线槽（电工电子实验桌特征，装饰不拾取） */
      B(0, T + 0.24, -hy + 0.07, hx * 2 - 0.16, 0.46, 0.05, [118, 128, 140], { pick: null });
      [0.58, 0.2, -0.2, -0.58].forEach(function (bx) { B(bx, T + 0.3, -hy + 0.105, 0.14, 0.1, 0.025, [212, 216, 222], { pick: null, lod: 1 }); });
      B(0, T + 0.06, -hy + 0.1, hx * 2 - 0.2, 0.05, 0.04, [70, 80, 92], { pick: null, lod: 1 });
      /* 第五轮：电磁学通用扩展——多用电表、传感器板挂后挡板；电容器、感应线圈+磁铁、变压器、卡尺在台面（不拾取） */
      DB(-0.38, T + 0.36, -hy + 0.145, 0.16, 0.11, 0.06, [206, 164, 52], {}); DC(-0.41, T + 0.36, -hy + 0.18, 0.034, 0.034, 0.012, [38, 44, 54], { rot: [90, 0, 0], lod: 1 }, 12); DB(-0.32, T + 0.395, -hy + 0.18, 0.07, 0.025, 0.008, [160, 214, 184], { emissive: 0.45, lod: 1 });
      DB(0.12, T + 0.4, -hy + 0.14, 0.21, 0.11, 0.02, [56, 132, 92], {}); DB(0.06, T + 0.415, -hy + 0.152, 0.055, 0.032, 0.012, [30, 36, 44], { lod: 1 }); DB(0.14, T + 0.4, -hy + 0.152, 0.07, 0.04, 0.012, [30, 36, 44], { lod: 1 }); [[0.21, 0.4, [210, 60, 52]], [0.21, 0.37, [230, 192, 64]], [0.17, 0.355, [90, 160, 220]]].forEach(function (ld) { B(ld[0], T + ld[1], -hy + 0.157, 0.018, 0.018, 0.012, ld[2], { emissive: 0.7, lod: 1 }); });
      DB(-0.34, T + 0.012, 0.28, 0.14, 0.02, 0.08, [56, 62, 70], { lod: 1 }); DB(-0.34, T + 0.075, 0.275, 0.016, 0.1, 0.075, [104, 124, 148], { lod: 1 }); DB(-0.29, T + 0.075, 0.275, 0.016, 0.1, 0.075, [104, 124, 148], { lod: 1 }); DC(-0.34, T + 0.13, 0.275, 0.012, 0.012, 0.03, [70, 78, 90], { lod: 1 }, 6); DC(-0.29, T + 0.13, 0.275, 0.012, 0.012, 0.03, [70, 78, 90], { lod: 1 }, 6);
      DB(0.38, T + 0.045, -0.25, 0.18, 0.02, 0.08, [56, 62, 70], { lod: 1 }); DC(0.38, T + 0.08, -0.25, 0.044, 0.044, 0.085, [176, 112, 52], { rot: [0, 0, 90], spec: 0.35, lod: 1 }, 12); DB(0.47, T + 0.07, -0.25, 0.035, 0.024, 0.024, [198, 56, 48], { lod: 1 }); DB(0.505, T + 0.07, -0.25, 0.035, 0.024, 0.024, [62, 108, 192], { lod: 1 });
      DB(0.82, T + 0.09, -0.27, 0.14, 0.18, 0.1, [64, 72, 84], {}); DC(0.82, T + 0.14, -0.27, 0.038, 0.038, 0.11, [176, 112, 52], { lod: 1 }, 10); DC(0.82, T + 0.04, -0.27, 0.038, 0.038, 0.1, [94, 132, 186], { lod: 1 }, 10);
      DB(-0.52, T + 0.014, 0.34, 0.2, 0.008, 0.022, PAL.metal, { rot: [0, 20, 0], lod: 1 }); DB(-0.57, T + 0.03, 0.32, 0.022, 0.024, 0.07, [126, 136, 148], { rot: [0, 20, 0], lod: 1 }); DB(-0.47, T + 0.02, 0.36, 0.012, 0.016, 0.04, [126, 136, 148], { rot: [0, 20, 0], lod: 1 });
    } else if (k === 'optics') {
      opticsTable(T); B(0, T + 0.03, 0, hx * 2 - 0.2, 0.02, 0.08, PAL.metal, { pick: st.id + '.bench' });
      /* 光学面包板 M6 孔阵（25 mm 节拍近似；15×7=105 点，仅近景 LOD2 绘制，纯装饰不参与拾取） */
      for (var hx2 = -0.49; hx2 <= 0.491; hx2 += 0.07) for (var hz2 = -0.15; hz2 <= 0.151; hz2 += 0.05) B(hx2, T + 0.0145, hz2, 0.016, 0.003, 0.016, [14, 17, 22], { lod: 2, pick: null });
      B(-hx + 0.35, T + 0.09, 0, 0.16, 0.1, 0.08, [60, 70, 82], { pick: st.id + '.laser' }); Cy2(-hx + 0.44, T + 0.09, 0, 0.012, 0.012, 0.02, [255, 60, 60], { rot: [0, 0, 90], emissive: 1, pick: st.id + '.laser', lod: 1 }, 6);
      d.glows.beam = B(0, T + 0.09, 0, hx * 2 - 0.6, 0.006, 0.006, [255, 60, 60], { emissive: 1, dyn: true, alpha: 0.5, lod: 1 });
      B(-0.2, T + 0.1, 0, 0.06, 0.12, 0.006, [40, 44, 52], { pick: st.id + '.slit', lod: 1 });
      B(hx - 0.3, T + 0.14, 0, 0.3, 0.22, 0.012, PAL.white, { pick: st.id + '.screen' }); for (var si = 0; si < 7; si++) d.stripes.push(B(hx - 0.3, T + 0.14, 0.008, 0.006, 0.2, 0.004, [120, 40, 40], { dyn: true, lod: 1 }));
      Cy2(0.2, T + 0.12, 0.0, 0.06, 0.06, 0.01, [120, 160, 200], { alpha: 0.55, double: true, rot: [90, 0, 0], pick: st.id + '.polar', lod: 1, spec: 0.5 }, 12); d.polar = B(0.2, T + 0.12, 0.006, 0.11, 0.01, 0.004, [20, 20, 20], { dyn: true, lod: 1 });
      /* 透镜架（光路中段，拾取 id 复用 .bench） */
      Cy2(0.46, T + 0.03, 0, 0.035, 0.035, 0.03, [60, 66, 76], { pick: st.id + '.bench', lod: 1 }, 8);
      Cy2(0.46, T + 0.095, 0, 0.008, 0.008, 0.12, PAL.metal, { pick: st.id + '.bench', spec: 0.5, lod: 1 }, 6);
      Cy2(0.46, T + 0.12, 0, 0.045, 0.045, 0.012, PAL.glass, { rot: [90, 0, 0], alpha: 0.55, double: true, pick: st.id + '.bench', spec: 0.6, lod: 1 }, 12);
      /* 中央光路立柱：带压圈镜架的光学支杆（拾取 id 复用 .bench；站在台前正中也可拾取） */
      Cy2(0, T + 0.025, 0.12, 0.045, 0.04, 0.03, [56, 62, 72], { pick: st.id + '.bench', lod: 1 }, 12);
      Cy2(0, T + 0.15, 0.12, 0.009, 0.009, 0.22, PAL.metal, { pick: st.id + '.bench', spec: 0.5, lod: 1 }, 8);
      Cy2(0, T + 0.245, 0.12, 0.048, 0.048, 0.014, [54, 60, 72], { rot: [90, 0, 0], pick: st.id + '.bench', lod: 1 }, 12);
      Cy2(0, T + 0.245, 0.126, 0.034, 0.034, 0.01, PAL.glass, { rot: [90, 0, 0], alpha: 0.55, double: true, pick: st.id + '.bench', spec: 0.6, lod: 1 }, 12);
      /* 第五轮：折射率实验角——量角圆盘 + 玻璃砖 + 大头针；滤光片盒（玻璃折射率/双缝滤光共用；不拾取） */
      DC(-0.34, T + 0.022, 0.285, 0.12, 0.12, 0.014, [226, 228, 220], { lod: 1 }, 18); DB(-0.34, T + 0.032, 0.285, 0.22, 0.003, 0.004, [86, 92, 98], { lod: 1 }); DB(-0.34, T + 0.032, 0.285, 0.004, 0.003, 0.22, [86, 92, 98], { lod: 1 }); DB(-0.34, T + 0.032, 0.285, 0.16, 0.003, 0.003, [86, 92, 98], { rot: [0, 45, 0], lod: 1 });
      DB(-0.34, T + 0.06, 0.285, 0.15, 0.06, 0.08, PAL.glass, { alpha: 0.45, double: true, spec: 0.55, rot: [0, 24, 0], lod: 1 });
      [[-0.48, 0.3], [-0.2, 0.27]].forEach(function (pin) { DC(pin[0], T + 0.06, pin[1], 0.004, 0.004, 0.07, [70, 76, 86], { lod: 1 }, 6); });
      DB(-0.72, T + 0.04, 0.29, 0.18, 0.06, 0.11, [52, 58, 70], {}); [[-0.77, [190, 52, 48]], [-0.72, [50, 150, 88]], [-0.67, [55, 92, 188]]].forEach(function (fl) { DB(fl[0], T + 0.073, 0.29, 0.04, 0.008, 0.055, fl[1], { lod: 1 }); });
    } else if (k === 'thermal') {
      table(T); Cy2(-0.4, T + 0.06, 0, 0.07, 0.07, 0.12, PAL.metal, { pick: st.id + '.calorimeter' }); Cy2(-0.4, T + 0.125, 0, 0.06, 0.06, 0.004, PAL.white, { lod: 1 });
      d.liquids.calo = Cy2(-0.4, T + 0.05, 0, 0.06, 0.06, 0.06, [200, 226, 238], { dyn: true, lod: 1 }, 12);
      Cy2(-0.25, T + 0.14, 0.05, 0.006, 0.006, 0.16, PAL.glass, { alpha: 0.6, double: true, pick: st.id + '.thermometer', lod: 1 }, 6); d.thermo = Cy2(-0.25, T + 0.08, 0.05, 0.004, 0.004, 0.04, [220, 60, 50], { dyn: true, lod: 1 }, 6);
      B(0.3, T + 0.03, 0.0, 0.2, 0.06, 0.2, [70, 80, 90], { pick: st.id + '.heater' }); d.glows.hot = B(0.3, T + 0.065, 0.0, 0.16, 0.006, 0.16, [255, 90, 40], { emissive: 0.2, dyn: true, lod: 1 }); beaker(0.3, 0.0, 'hot', 'heater', [200, 226, 238]);
      B(0.75, T + 0.07, 0.1, 0.008, 0.14, 0.008, PAL.glass, { rot: [0, 0, 20], pick: st.id + '.stirrer', lod: 1 });
      /* 铁架台 + 横夹 + 隔热垫（热学实验区配件，装饰不拾取） */
      B(0.55, T + 0.015, -0.16, 0.2, 0.02, 0.14, [56, 62, 70], { pick: null, lod: 1 });
      Cy2(0.55, T + 0.22, -0.16, 0.012, 0.012, 0.42, PAL.metal, { pick: null, spec: 0.5, lod: 1 }, 8);
      B(0.49, T + 0.34, -0.16, 0.14, 0.014, 0.014, [62, 68, 78], { pick: null, lod: 1 });
      B(0.3, T + 0.012, 0.22, 0.34, 0.016, 0.22, [150, 146, 138], { pick: null, lod: 1 });
      /* 第五轮：热学/分子动理论通用件——气体注射器+压力表（等温气体）、油膜实验水盘+痱子粉+滴瓶（不拾取） */
      DB(0.02, T + 0.012, -0.3, 0.36, 0.016, 0.075, [70, 78, 90], { lod: 1 }); DC(-0.03, T + 0.062, -0.3, 0.03, 0.03, 0.2, PAL.glass, { rot: [0, 0, 90], alpha: 0.42, double: true, spec: 0.5, lod: 1 }, 10);
      DC(0.1, T + 0.062, -0.3, 0.008, 0.008, 0.15, PAL.metal, { rot: [0, 0, 90], lod: 1 }, 6); DC(0.19, T + 0.062, -0.3, 0.036, 0.036, 0.014, [70, 78, 90], { rot: [0, 0, 90], lod: 1 }, 10);
      DB(-0.15, T + 0.066, -0.3, 0.065, 0.065, 0.04, [220, 226, 230], {}); DC(-0.15, T + 0.07, -0.278, 0.025, 0.025, 0.012, [238, 242, 232], { rot: [90, 0, 0], lod: 1 }, 12); DB(-0.15, T + 0.08, -0.27, 0.004, 0.03, 0.004, [200, 52, 46], { rot: [0, 0, -32], lod: 1 }); DB(-0.24, T + 0.062, -0.3, 0.04, 0.012, 0.018, [158, 168, 180], { lod: 1 });
      DC(-0.58, T + 0.012, 0.27, 0.105, 0.105, 0.024, [128, 138, 150], {}, 16); DC(-0.58, T + 0.022, 0.27, 0.092, 0.092, 0.007, [112, 164, 190], { alpha: 0.78, lod: 1 }, 16);
      [[-0.6, 0.29], [-0.55, 0.24], [-0.61, 0.23]].forEach(function (pw) { DC(pw[0], T + 0.031, pw[1], 0.012, 0.01, 0.004, [230, 230, 222], { lod: 1 }, 7); });
      DC(-0.7, T + 0.05, 0.08, 0.022, 0.022, 0.08, [206, 216, 224], { spec: 0.35, lod: 1 }, 8); DC(-0.7, T + 0.1, 0.08, 0.014, 0.01, 0.03, [60, 68, 80], { lod: 1 }, 8);
    } else if (k === 'modern') {
      table(T); B(-0.6, T + 0.07, 0, 0.18, 0.14, 0.16, [60, 70, 82], { pick: st.id + '.source' }); d.glows.lamp = Cy2(-0.51, T + 0.07, 0, 0.04, 0.02, 0.03, [120, 90, 255], { rot: [0, 0, 90], emissive: 1, dyn: true, pick: st.id + '.source', lod: 1 }, 8);
      Cy2(0.0, T + 0.09, 0, 0.05, 0.05, 0.28, PAL.glass, { alpha: 0.4, double: true, rot: [0, 0, 90], pick: st.id + '.tube', lod: 0, spec: 0.5 }, 12); B(0.0, T + 0.09, 0, 0.2, 0.03, 0.03, [200, 170, 80], { pick: st.id + '.tube', lod: 1, spec: 0.35 });
      d.glows.electron = Cy2(0.08, T + 0.09, 0, 0.012, 0.012, 0.012, [120, 200, 255], { emissive: 1, dyn: true, lod: 1 }, 6);
      /* 遮光暗箱：背板 + 局部顶板 + 左侧板（吸光黑，前/上方开口便于观察与准星拾取，不遮挡光电管） */
      B(0, T + 0.13, -0.17, 0.46, 0.28, 0.02, [26, 28, 34], { pick: null });
      B(0, T + 0.27, -0.1, 0.46, 0.02, 0.16, [26, 28, 34], { pick: null });
      B(-0.23, T + 0.13, -0.04, 0.02, 0.28, 0.26, [26, 28, 34], { pick: null });
      B(0.0, T + 0.02, 0.0, 0.34, 0.016, 0.28, [40, 44, 52], { pick: null, lod: 1 });
      meter(0.6, -0.08, 'U', 'voltmeter', acc); meter(0.6, 0.18, 'G', 'galvanometer', acc);
      /* 第五轮：近代物理实验台常驻微电流放大/示波器（光电效应与传感器拓展共用；不拾取） */
      DB(-0.4, T + 0.085, 0.24, 0.25, 0.17, 0.15, [70, 80, 94], {}); DB(-0.43, T + 0.105, 0.317, 0.12, 0.08, 0.008, [22, 48, 44], { emissive: 0.35, lod: 1 }); DB(-0.36, T + 0.105, 0.322, 0.07, 0.003, 0.003, [120, 226, 178], { emissive: 0.8, lod: 1 });
      [[-0.51, 0.05], [-0.47, 0.03], [-0.34, 0.045]].forEach(function (kn) { DC(kn[0], T + kn[1], 0.318, 0.018, 0.018, 0.014, [188, 196, 204], { rot: [90, 0, 0], lod: 1 }, 8); });
    }
  }
  function needleMesh(h) { return C.box(0.006, h, 0.004); }
  /* ---------- 形态同步：物理模型 visual → 网格颜色 / 旋转 / 位置 / 显隐 ---------- */
  function setVisual(w, stId, v) {
    var d = w.dyn[stId]; if (!d || !v) return;
    function col(it, c, a) { if (!it) return; it.color = c; if (a != null) it.alpha = a; }
    function needle(key, frac) { var n = d.needles[key]; if (!n) return; n.rot[2] = -(C.clamp(frac, 0, 1.05) - 0.5) * 120; n.dyn = true; }
    if (v.liquid) col(d.liquids.mix, v.liquid);
    if (v.liquidA) col(d.liquids.A, v.liquidA); if (v.liquidB) col(d.liquids.B, v.liquidB);
    if (v.precip != null && d.precip) d.precip.visible = !!v.precip;
    if (v.gas != null) d.gas.forEach(function (g, i) { g.visible = !!v.gas && (Math.floor(now() / 160 + i) % 3) !== 0; });
    if (v.temp != null) { var hot = C.clamp((v.temp - 20) / 80, 0, 1); col(d.liquids.hot, [200 + 55 * hot, 226 - 120 * hot, 238 - 180 * hot]); if (d.liquids.mix && v.liquid) col(d.liquids.mix, [v.liquid[0] + 40 * hot, v.liquid[1] - 30 * hot, v.liquid[2] - 40 * hot]); }
    if (v.display && d.displays.default) d.displays.default.text = v.display;
    if (v.displays) Object.keys(v.displays).forEach(function (k) { if (d.displays[k]) d.displays[k].text = v.displays[k]; });
    if (v.sash != null && d.sash) { var sh = C.clamp(v.sash, 0.05, 1.0); d.sash.pos[1] = 0.94 + sh / 2; d.sash.mesh = C.box(d.sashW, sh, 0.03); d.sash.dyn = true; if (d.sashBar) d.sashBar.pos[1] = 0.94 + sh + 0.02; }
    if (v.cartS != null && d.cart) { var half = d.st.hx - 0.5; d.cart.pos[0] = d.st.x - half + 2 * half * C.clamp(v.cartS, 0, 1); if (d.cartFlag) d.cartFlag.pos[0] = d.cart.pos[0]; }
    if (v.needleA != null) needle('A', v.needleA); if (v.needleV != null) needle('V', v.needleV); if (v.needleU != null) needle('U', v.needleU); if (v.needleG != null) needle('G', v.needleG); if (v.needleGauge != null) needle('g', v.needleGauge);
    if (v.led != null && d.glows.led) { d.glows.led.emissive = 0.3 + v.led * 1.2; col(d.glows.led, [255, 120 - 60 * v.led, 40]); }
    if (v.glow != null && d.glows.lamp) { col(d.glows.lamp, v.glowColor || [255, 220, 120]); d.glows.lamp.emissive = 0.3 + v.glow * 1.2; if (d.glows.electron) d.glows.electron.emissive = 0.2 + v.glow * 1.3; }
    if (v.lightI != null && d.light) { d.light.emissive = 0.3 + v.lightI * 1.2; if (d.glows.ring) d.glows.ring.emissive = v.clarity >= 0.84 ? 1.3 : 0.25; }
    if (v.airflow != null && d.fan) d.fan.rot[1] = (performance.now() / 8) % 360;
    if (v.stripes != null) { var sp = C.clamp(v.stripes * 4, 0.012, 0.045); d.stripes.forEach(function (s, i) { s.pos[2] = (i - 3) * sp; s.visible = v.stripes > 0; }); }
    if (v.polarAngle != null && d.polar) d.polar.rot[2] = v.polarAngle;
    if (v.temp != null && d.thermo) { var h = 0.02 + 0.12 * C.clamp(v.temp / 100, 0, 1); d.thermo.mesh = C.cylinder(0.004, 0.004, h, 6); d.thermo.pos[1] = TABLE_H + 0.07 + h / 2; d.thermo.dyn = true; }
    if (v.pressure != null && d.needles.g) needle('g', C.clamp(v.pressure, 0, 1.05));
    if (v.colonies != null) d.colonies.forEach(function (c, i) { c.visible = i < v.colonies; if (v.colonyColor) c.color = v.colonyColor; });
    if (v.slider != null && d.slider) d.slider.pos[0] = d.st.x - 0.2 + 0.4 * C.clamp(v.slider, 0, 1);
  }
  function now() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  /* ---------- 碰撞：圆形玩家 vs AABB，分轴滑动 ---------- */
  function move(w, p, dx, dz, r) {
    r = r || PLAYER_R; var b = w.bounds, nx = C.clamp(p.x + dx, b.minX + r, b.maxX - r), nz;
    if (!hitAny(w, nx, p.z, r)) p.x = nx;
    nz = C.clamp(p.z + dz, b.minZ + r, b.maxZ - r);
    if (!hitAny(w, p.x, nz, r)) p.z = nz;
    return p;
  }
  function hitAny(w, x, z, r) { for (var i = 0; i < w.colliders.length; i++) { var c = w.colliders[i]; if (x + r > c.min[0] && x - r < c.max[0] && z + r > c.min[2] && z - r < c.max[2]) return true; } return false; }
  function inside(w, x, z, r) { return !hitAny(w, x, z, r == null ? 0.001 : r); }
  return { version: '1.5.0', WALL_H: WALL_H, TABLE_H: TABLE_H, PLAYER_R: PLAYER_R, SUBJECTS: SUBJECTS, SCENE: SCENE, LABS: LABS, TERMINAL: TERMINAL, sceneOf: sceneOf, build: build, setVisual: setVisual, move: move, hitAny: hitAny, inside: inside };
});
