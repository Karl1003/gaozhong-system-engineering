/* zones/lab/3d/test-3d.cjs — 全真 3D 器材视窗纯函数测试（P-316）
 * 覆盖：相机/投影数学、盒子几何、光照着色、画家算法深度排序、九器材场景与数值、切片只读联动。
 * 运行：node zones/lab/3d/test-3d.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var C = require('./lab-3d-core.js'), M = require('./lab-3d-mechanics.js'), SL = require('./lab-3d-slice-link.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function near(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }
function fakeCtx() {
  var log = [];
  return { log: log, globalAlpha: 1, fillStyle: '', strokeStyle: '', lineWidth: 1,
    beginPath: function () { log.push('beginPath'); }, moveTo: function () { }, lineTo: function () { }, closePath: function () { },
    fill: function () { log.push('fill'); }, stroke: function () { log.push('stroke'); }, arc: function () { log.push('arc'); },
    createRadialGradient: function () { return { addColorStop: function () { } }; },
    createLinearGradient: function () { return { addColorStop: function () { } }; } };
}

/* ---------- 1. 相机与投影 ---------- */
var cam0 = C.makeCamera();
check(cam0.yaw === 0 && cam0.pitch === 22 && cam0.dist === 6 && near(cam0.target[1], 0.8) && cam0.fov === 42, '默认相机：yaw 0 / pitch 22 / dist 6 / target y 0.8 / fov 42');
check(C.makeCamera({ pitch: 200 }).pitch === 85 && C.makeCamera({ pitch: -200 }).pitch === -85, '俯仰角钳制到 ±85°');
check(C.makeCamera({ dist: 0.01 }).dist === 0.8 && C.makeCamera({ dist: 999 }).dist === 60, '相机距离钳制 0.8–60');
var b0 = C.cameraBasis(C.makeCamera({ yaw: 0, pitch: 0, dist: 5, target: [0, 0, 0] }));
check(near(b0.eye[0], 0) && near(b0.eye[1], 0) && near(b0.eye[2], 5), 'yaw=0 pitch=0 时相机在 +z 轴 5 处');
var cam = C.makeCamera({ yaw: 30, pitch: 20, dist: 6, target: [0, 0.8, 0], w: 800, h: 500 });
var pt = C.project(cam, [0, 0.8, 0]);
check(pt.visible && near(pt.x, 400, 1e-6) && near(pt.y, 250, 1e-6) && near(pt.depth, 6, 1e-6), '目标点投影到画布中心，深度=dist');
var pa = C.project(cam, [0, 1.8, 0]);
check(pa.visible && pa.y < 250, '目标正上方的点投到中心上方');
var camY0 = C.makeCamera({ yaw: 0, pitch: 15, dist: 6, target: [0, 0, 0], w: 800, h: 500 });
var pr = C.project(camY0, [1, 0, 0]);
check(pr.visible && pr.x > 400, 'yaw=0 时 +x 方向点投在中心右侧');
check(C.project(camY0, [0, 0, 12]).visible === false, '相机身后的点不可见');
var far = C.project(camY0, [-1, 0, -10]), nearP = C.project(camY0, [-1, 0, 2]);
check(far.depth > nearP.depth, '远处点深度更大');

/* ---------- 2. 盒子几何 / 法线 / 着色 ---------- */
var g = C.boxGeometry({ x: 0, y: 0, z: 0, w: 2, h: 0, d: 1 });
check(g.verts.length === 8 && g.faces.length === 6, '盒子 8 顶点 6 面');
var g90 = C.boxGeometry({ x: 0, y: 0, z: 0, w: 2, h: 0, d: 1, rz: 90 });
check(near(g90.verts[0][0], 0) && near(g90.verts[0][1], -1) && near(g90.verts[0][2], -0.5), 'rz=90 把顶点 (-1,0,-0.5) 旋到 (0,-1,-0.5)');
var n = C.faceNormal([[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
check(near(Math.abs(n[2]), 1) && near(n[0], 0) && near(n[1], 0), '单位正方形法线沿 ±z、长度为 1');
check(C.shade('#ffffff', 0.5) === 'rgb(128,128,128)' && C.shade('#000', 1) === 'rgb(0,0,0)' && C.shade('#f00', 1) === 'rgb(255,0,0)', '着色：按系数缩放 RGB，支持 3 位简码');

/* ---------- 3. 画布绘制与深度排序 ---------- */
var ctx1 = fakeCtx();
var r1 = C.drawScene(ctx1, cam, { items: [{ type: 'box', x: 0, y: 0.8, z: 0, w: 0.6, h: 0.4, d: 0.6, color: '#b8c7d9' }] });
check(r1.drawn === 6 && ctx1.log.filter(function (x) { return x === 'fill'; }).length === 6, '单盒绘制 6 个面、6 次 fill');
var sorted = r1.order.every(function (v, i) { return i === 0 || r1.order[i - 1] >= v; });
check(sorted && r1.order.length === 6, '画家算法：图元按深度降序（远→近）绘制');
var ctx2 = fakeCtx();
var r2 = C.drawScene(ctx2, cam, { items: [
  { type: 'box', x: 0, y: 0.8, z: -3, w: 0.5, h: 0.5, d: 0.5, color: '#8899aa' },
  { type: 'box', x: 0, y: 0.8, z: 2, w: 0.5, h: 0.5, d: 0.5, color: '#e0a04f' }] });
check(r2.drawn === 12 && r2.order[0] > r2.order[11], '两个盒子共 12 面，远处盒子的面先画');
var ctx3 = fakeCtx();
var r3 = C.drawScene(ctx3, cam, { items: [{ type: 'sphere', x: 0, y: 0.8, z: 0, r: 0.1, color: '#e0a04f' }, { type: 'line', a: [-1, 0.8, 0], b: [1, 0.8, 0], color: '#c9d6e3' }] });
check(r3.drawn === 2 && ctx3.log.indexOf('arc') >= 0 && ctx3.log.indexOf('stroke') >= 0, '球与线图元分别走 arc/stroke 路径');
var ctx4 = fakeCtx();
var r4 = C.drawScene(ctx4, cam, { items: [{ type: 'poly', pts: [[-0.5, 0, 0], [0.5, 0, 0], [0, 0.8, 0]], color: '#93aec8' }] });
check(r4.drawn === 1 && ctx4.log.filter(function (x) { return x === 'fill'; }).length === 1, '多边形面图元可绘制');

/* ---------- 4. 九器材模型与数值 ---------- */
check(M.DEVICES.length === 9, '器材目录共 9 种（原 6 + 平抛/向心力/机械能）');
M.DEVICES.forEach(function (d) {
  var scene = M.buildScene(d.id, M.defaultParams(d.id));
  var ctx = fakeCtx();
  var rr = C.drawScene(ctx, cam, scene);
  check(scene.items.length >= 5 && rr.drawn > 6, '器材场景可绘制：' + d.id + '（items ' + scene.items.length + ' / prims ' + rr.drawn + '）');
  check(M.paramSpecs(d.id).length >= 1 && M.readout(d.id, M.defaultParams(d.id)).length >= 2, '参数规格与读数齐备：' + d.id);
});
check(near(M.compute('incline', { theta: 30 }).a, 9.8 * 0.5, 1e-9) && near(M.compute('incline', { theta: 999 }).theta, 40), '斜面：a=g·sinθ，θ 越界钳到 40°');
check(near(M.compute('tape', { a: 0.5 }).v4, 0.14, 1e-9) && near(M.compute('tape', { a: 0.5 }).ds5, 0.005, 1e-9), '纸带：v₄=0.140 m/s、Δs(n=5)=5.00 mm');
check(near(M.compute('spring', { x: 6 }).F, 1.2, 1e-9) && near(M.compute('spring', { x: 15 }).F, 3.0, 1e-9), '弹簧：F=kx（k=20 N/m，6 cm→1.20 N）');
var pend = M.compute('pendulum', { theta: 12 });
check(near(pend.T, 2 * Math.PI * Math.sqrt(0.9 / 9.8), 1e-9) && near(pend.gFromT, 9.8, 1e-6), '单摆：T=2π√(L/g)，反算 g=9.80');
var ff = M.compute('freefall', { t: 0.24 });
check(near(ff.h, 0.5 * 9.8 * 0.24 * 0.24, 1e-9) && near(ff.v, 9.8 * 0.24, 1e-9), '自由落体：h=½gt²、v=gt');
var fr = M.compute('friction', { mu: 0.3, m: 0.5 });
check(near(fr.N, 4.9, 1e-9) && near(fr.f, 1.47, 1e-9), '摩擦力：N=mg=4.90 N、f=μN=1.47 N');
check(near(M.normParams('friction', { mu: 99, m: -3 }).mu, 0.6) && near(M.normParams('friction', { mu: 99, m: -3 }).m, 0.2), '参数越界钳制到规格区间');
check(M.readout('spring', { x: 6 })[0].value.indexOf('1.200 N') >= 0, '读数文字带单位与三位小数：弹簧 F=1.200 N');
check(M.buildScene('pendulum', { theta: 30 }).items.some(function (it) { return it.type === 'sphere'; }) && M.buildScene('freefall', { t: 0 }).items.some(function (it) { return it.type === 'sphere' && it.y > 1.7; }), '单摆/自由落体带摆球与落体球，t=0 时球在最高处');
var pj = M.compute('projectile', { v0: 1.5, h: 0.8 });
check(near(pj.t, 0.4, 1e-9) && near(pj.x, 0.6, 1e-9) && near(pj.vy, 4.0, 1e-9), '平抛：t=√(2h/g)=0.400 s、x=v₀t=0.600 m、vy=gt=4.00 m/s（g=10）');
var cp = M.compute('centripetal', { m: 0.1, r: 0.2, omega: 4 });
check(near(cp.F, 0.32, 1e-9) && near(cp.v, 0.8, 1e-9) && near(cp.a, 3.2, 1e-9), '向心力：F=mω²r=0.32 N、v=ωr=0.80 m/s、a=3.2 m/s²');
var en = M.compute('energy', { m: 0.2, h: 0.3, drag: 0 }), en10 = M.compute('energy', { m: 0.2, h: 0.3, drag: 0.1 });
check(near(en.deltaEp, 0.588, 1e-9) && near(en.deltaEk, 0.588, 1e-9) && near(en10.deltaEk, 0.5292, 1e-9) && near(en.v, Math.sqrt(5.88), 1e-9), '机械能：ΔEp=ΔEk=0.588 J、f=10% 时 ΔEk=0.529 J、v=√(2gh)=2.425 m/s');
check(M.buildScene('projectile', { v0: 1.5, h: 0.8 }).items.filter(function (it) { return it.type === 'line'; }).length >= 20 && M.buildScene('centripetal', { r: 0.2 }).items.filter(function (it) { return it.type === 'line'; }).length >= 30, '平抛轨迹线 ≥20 段、向心力圆周 ≥30 段');

/* ---------- 5. 切片只读联动（localStorage 投影） ---------- */
check(Object.keys(SL.LINKS).length === 9 && SL.LINKS.projectile.key === 'wb-lab-slice-wl-projectile-v1' && SL.LINKS.pendulum.key === 'wb-lab-slice-wl-pendulum-g-v1', '联动表覆盖 9 器材，平抛与单摆均指向各自切片存储键');
var mem = {};
var fakeStorage = { getItem: function (k) { return mem[k] == null ? null : mem[k]; }, setItem: function (k, v) { mem[k] = v; } };
check(SL.read(fakeStorage, 'projectile').status === 'empty' && SL.read(fakeStorage, 'projectile').text.indexOf('未做') >= 0, '无会话时读取为未做');
mem['wb-lab-slice-wl-projectile-v1'] = JSON.stringify({ schema: 'lab/saved-session/v2', session: { state: {}, observations: [{}, {}], closure: { verdict: { code: 'same-time', pass: true } } } });
var lr = SL.read(fakeStorage, 'projectile');
check(lr.status === 'done' && lr.observations === 2 && lr.verdict === 'same-time' && lr.pass === true && lr.text.indexOf('观测 2') >= 0, '有会话时读取为已做：观测 2、结论 same-time（通过）');
mem['wb-lab-slice-wl-mechanical-energy-v1'] = '{bad json';
check(SL.read(fakeStorage, 'energy').status === 'empty', '坏 JSON 不抛错，按未做处理');
check(SL.read(fakeStorage, 'pendulum').status === 'empty' && SL.summarize(fakeStorage).length === 9, '单摆已接 WL-17 切片存储键；summarize 返回 9 条');

if (failures.length) {
  console.error('lab-3d：PASS ' + pass + ' / FAIL ' + failures.length);
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log(JSON.stringify({ pass: pass, fail: 0, failures: [], suite: 'lab-3d', devices: M.DEVICES.map(function (d) { return d.id; }) }, null, 2));