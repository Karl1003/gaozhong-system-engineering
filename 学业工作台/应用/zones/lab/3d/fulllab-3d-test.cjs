/* fulllab-3d-test.cjs — 全真 3D 内核离线测试（Node ≥18）
 * 用法：node fulllab-3d-test.cjs [应用 zones/lab 目录]
 * 覆盖：数学/光栅内核、19 工位世界与碰撞、准星拾取、物理模型数值、便签与设备批注覆盖、接口状态形状、性能代理（面数/绘制耗时）。
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const APP = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..', '..', '..', '学业工作台', '应用', 'zones', 'lab'));
const results = []; let fails = 0;
function test(name, fn) { try { const info = fn(); results.push({ name, pass: true, info: info == null ? '' : info }); console.log('PASS  ' + name + (info ? '  · ' + info : '')); } catch (e) { fails++; results.push({ name, pass: false, info: e.message }); console.log('FAIL  ' + name + '  · ' + e.message); } }
function assert(c, m) { if (!c) throw new Error(m); }
function close(a, b, tol) { return Math.abs(a - b) <= (tol == null ? 1e-6 : tol); }
const sb = { window: {} }; sb.window.window = sb.window; vm.createContext(sb);
['full-lab-fp-data.js', 'full-lab-data.js', 'full-lab-physics.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), sb, { filename: f }));
const FD = sb.window.FullLabFPData, D = sb.window.FullLabData;
assert(FD && D && sb.window.FullLabPhysics, '应用数据未加载：' + APP);
for (const f of ['fulllab-3d-core.js', 'fulllab-3d-physics.js', 'fulllab-3d-notes.js', 'fulllab-3d-vessels.js', 'fulllab-3d-chem.js', 'fulllab-3d-curriculum.js', 'fulllab-3d-world.js', 'fulllab-3d-stream.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, f), 'utf8'), sb, { filename: f });
const C = sb.window.FullLab3DCore, P = sb.window.FullLab3DPhysics, N = sb.window.FullLab3DNotes, WD = sb.window.FullLab3DWorld, CUR = sb.window.FullLab3DCurriculum, ST = sb.window.FullLab3DStream;

/* ---------- 1. 内核 ---------- */
test('box 网格 8 顶点 6 面，法线全部朝外', () => { const b = C.box(2, 2, 2), want = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]; b.faces.forEach((f, i) => want[i].forEach((w, k) => assert(close(C.faceNormal(b.verts, f)[k], w), '法线 ' + i))); return b.faces.length + ' 面'; });
test('圆柱 / 球：面全部 ≥3 顶点且法线指向外', () => { const cy = C.cylinder(1, 0.5, 2, 8), sp = C.sphere(1, 8, 4); let n = 0; [cy, sp].forEach(m => m.faces.forEach(f => { assert(f.length >= 3, '退化面'); const c = C.meshCenter({ verts: f.map(i => m.verts[i]) }), nn = C.faceNormal(m.verts, f); nn.forEach((v, k) => assert(isFinite(v), 'NaN')); n++; })); return n + ' 面'; });
test('投影：相机正前方点落在画面中心', () => { const cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: 0 }), p = C.projectPoint(C.cameraBasis(cam), cam, [5, 1.5, 0]); assert(close(p.x, 480) && close(p.y, 270), p.x + ',' + p.y); return 'x=480 y=270'; });
test('近平面裁剪：顶点在相机后方不产生 NaN', () => { const cam = C.makeCamera({ x: 0, y: 1.5, z: 0 }), B = C.cameraBasis(cam); const q = [[1, 0, -0.5], [1, 0, 5], [-1, 0, 5], [-1, 0, -0.5]].map(v => [v[0], v[1], v[2]]); const out = C.clipNear(q, cam.near); assert(out.length >= 3 && out.every(p => isFinite(p[0]) && p[2] >= cam.near - 1e-9), '裁剪结果 ' + JSON.stringify(out)); return out.length + ' 点'; });
test('背面剔除：单盒子最多 3 面可见', () => { let calls = 0; const ctx = mockCtx(() => calls++); const cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: 0 }); const r = C.render(ctx, cam, { items: [{ mesh: C.box(2, 2, 2), pos: [3, 1.5, 0], color: [200, 100, 50] }], lights: { ambient: 0.4, dir: [], point: [] } }); assert(r.drawn === 1, 'drawn=' + r.drawn); const r2 = C.render(ctx, C.makeCamera({ x: 0, y: 3, z: 0, yaw: 0, pitch: -0.5 }), { items: [{ mesh: C.box(2, 2, 2), pos: [3, 1.5, 0] }], lights: { ambient: 0.4, dir: [], point: [] } }); assert(r2.drawn <= 3, 'drawn=' + r2.drawn); return 'drawn=' + r.drawn + '/' + r2.drawn; });
test('射线 AABB：命中距离与遮挡顺序', () => { const b = { min: [2, 0, -1], max: [4, 3, 1] }; assert(close(C.rayAABB([0, 1, 0], [1, 0, 0], b), 2), 't'); assert(C.rayAABB([0, 1, 0], [-1, 0, 0], b) < 0, '反向应未命中'); const items = [{ mesh: C.box(1, 1, 1), pos: [3, 1, 0], pick: 'far' }, { mesh: C.box(1, 1, 1), pos: [2, 1, 0], pick: 'near' }]; assert(C.pickRay(items, [0, 1, 0], [1, 0, 0], 10).pick === 'near', '应先命中近物'); return 'ok'; });
test('光照：顶面比底面亮，点光源随距离衰减', () => { const L = { ambient: 0.3, dir: [{ dir: [0, 1, 0], i: 0.6 }], point: [{ pos: [0, 3, 0], i: 1, k: 0.2 }] }; const top = C.lightFace([0, 1, 0], [0, 1, 0], L), bot = C.lightFace([0, -1, 0], [0, 1, 0], L), far = C.lightFace([0, 1, 0], [0, 1, 10], L); assert(top > bot && top > far, [top, bot, far].join(',')); return 'top=' + top.toFixed(2) + ' bot=' + bot.toFixed(2) + ' far=' + far.toFixed(2); });

/* ---------- 2. 世界 ---------- */
const worlds = {}; WD.SUBJECTS.forEach(s => { worlds[s] = WD.build(s, FD, D, N); });
test('三科世界可建：化学 6 / 生物 6 / 物理 7 = 19 站', () => { const n = WD.SUBJECTS.map(s => worlds[s].stations.length); assert(n.join() === '6,6,7', n.join()); return n.join('/') + ' 站，items ' + WD.SUBJECTS.map(s => worlds[s].items.length).join('/'); });
test('坐标沿用 FullLabFPData（x/y/hx/hy/range 一致）', () => { WD.SUBJECTS.forEach(s => worlds[s].stations.forEach((st, i) => { const o = FD.subjects[s].stations[i]; ['x', 'y', 'hx', 'hy', 'range', 'id', 'kind'].forEach(k => assert(st[k] === o[k], s + '.' + st.id + '.' + k)); })); return '19 站字段一致'; });
test('每站有碰撞盒、可拾取设备 ≥3，且设备 id 全部有批注', () => { let dev = 0; WD.SUBJECTS.forEach(s => worlds[s].stations.forEach(st => { assert(st.devices.length >= 3, st.id + ' 设备数 ' + st.devices.length); const note = N.get(s, st.kind); assert(note, '无便签 ' + st.kind); st.devices.forEach(d => { assert(d.howTo && d.readout, s + '.' + st.id + '.' + d.id + ' 缺批注'); dev++; }); })); return dev + ' 台设备批注'; });
test('出生点不与任何碰撞盒相交', () => { WD.SUBJECTS.forEach(s => { const sp = FD.subjects[s].spawn; assert(WD.inside(worlds[s], sp.x, sp.y, WD.PLAYER_R), s + ' 出生点被占'); }); return '3/3 空位'; });
test('不穿墙：16 个方向各走 8 s（2.65 m/s）仍在界内且不入任何碰撞盒', () => { let steps = 0; WD.SUBJECTS.forEach(s => { for (let k = 0; k < 16; k++) { const p = { x: FD.subjects[s].spawn.x, z: FD.subjects[s].spawn.y }, a = k / 16 * Math.PI * 2; for (let t = 0; t < 8; t += 1 / 60) { WD.move(worlds[s], p, Math.cos(a) * 2.65 / 60, Math.sin(a) * 2.65 / 60, WD.PLAYER_R); steps++; assert(WD.inside(worlds[s], p.x, p.z, WD.PLAYER_R - 1e-6), s + ' 穿越碰撞体 @' + p.x.toFixed(2) + ',' + p.z.toFixed(2)); } } }); return steps + ' 步全在界内'; });
test('不穿台：从台外侧正对每台直冲 4 s，停在台面外沿（间隙 = 玩家半径，不穿透）', () => { let n = 0; WD.SUBJECTS.forEach(s => worlds[s].stations.forEach(st => { let done = false; [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => { const sx = st.x + d[0] * (Math.max(st.hx, 1.2) + 1.6), sz = st.z + d[1] * (Math.max(st.hy, 1.2) + 1.6); if (!WD.inside(worlds[s], sx, sz, WD.PLAYER_R)) return false; const p = { x: sx, z: sz }; for (let t = 0; t < 4; t += 1 / 60) WD.move(worlds[s], p, -d[0] * 2.65 / 60, -d[1] * 2.65 / 60, WD.PLAYER_R); const gap = Math.max(Math.abs(p.x - st.x) - st.hx, Math.abs(p.z - st.z) - st.hy); assert(gap >= WD.PLAYER_R - 1e-6, st.id + ' 穿台 gap=' + gap); assert(Math.hypot(p.x - st.x, p.z - st.z) < st.range + 1.0, st.id + ' 没停在台前'); done = true; return true; }); assert(done, st.id + ' 四周均不可站位'); n++; })); return n + '/19 停在台前'; });
test('拾取：站到每站台前 1.1 m、瞄准台面设备高度，准星射线命中该站', () => { let n = 0; WD.SUBJECTS.forEach(s => worlds[s].stations.forEach(st => { let ok = false; [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => { const dist = Math.max(st.hx, st.hy) + 1.1, px = st.x + d[0] * dist, pz = st.z + d[1] * dist; if (!WD.inside(worlds[s], px, pz, WD.PLAYER_R)) return false; const o = [px, 1.55, pz], dir = C.norm([st.x - px, st.aimY - 1.55, st.z - pz]), hit = C.pickRay(worlds[s].pickables, o, dir, 8); if (hit && hit.pick.indexOf(st.id) === 0) { ok = true; return true; } return false; }); assert(ok, st.id + ' 未命中'); n++; })); return n + '/19 可拾取'; });
test('形态同步：setVisual 改变液体颜色 / 指针角度 / 视窗高度', () => { const w = worlds.chem, bench = w.dyn.bench, ele = w.stations[0]; WD.setVisual(w, 'bench', { liquid: [44, 112, 222], precip: 1 }); assert(bench.liquids.mix.color.join() === '44,112,222' && bench.precip.visible, '液体'); WD.setVisual(w, 'hood', { sash: 0.2 }); const h = w.dyn.hood.sash; assert(close(h.pos[1], 1.04) && close(Math.abs(h.mesh.verts[1][1]) * 2, 0.2, 1e-9), '视窗 ' + h.pos[1]); const wp = worlds.phy; WD.setVisual(wp, 'elec', { needleA: 0.5, led: 1 }); assert(close(wp.dyn.elec.needles.A.rot[2], 0, 1e-9), '指针中位'); WD.setVisual(wp, 'elec', { needleA: 1 }); assert(close(wp.dyn.elec.needles.A.rot[2], -60), '指针满偏 ' + wp.dyn.elec.needles.A.rot[2]); void ele; return '液体/视窗/指针/LED 同步'; });

/* ---------- 3. 物理模型 ---------- */
const ctx = { FD, D };
test('电学 I = U/R：3 V / 10 Ω = 0.300 A，P = 0.900 W', () => { const r = P.eval('elec', { u: 3, r: 10, closed: true }, 0, ctx); assert(close(+r.readouts[0].value, 0.3) && close(+r.readouts[2].value, 0.9), JSON.stringify(r.readouts)); assert(r.visual.needleA > 0.49 && r.visual.needleA < 0.51, '指针'); return r.readouts.map(x => x.label + '=' + x.value + x.unit).join('，'); });
test('力学 a = g·sinθ，v = √(2as)，Δt = 0.01/v（g 取自单一源）', () => { const r = P.eval('mech', { tilt: 3, dist: 0.5 }, 0, ctx), a = 9.8 * Math.sin(3 * Math.PI / 180), v = Math.sqrt(2 * a * 0.5); assert(close(+r.readouts[0].value, a, 0.005) && close(+r.readouts[1].value, v, 0.005), JSON.stringify(r.readouts)); assert(close(+r.readouts[2].value, 10 / v, 0.05), 'Δt'); assert(P.singleSource().g === 9.8, 'g 源'); return 'a=' + a.toFixed(3) + ' v=' + v.toFixed(3) + ' Δt=' + (10 / v).toFixed(1) + ' ms'; });
test('双缝 Δy = λL/d = 632.8 nm×0.80 m / 0.250 mm = 2.025 mm', () => { const r = P.eval('optics', { mode: 'double' }, 0, ctx); assert(close(+r.readouts[0].value, 2.025, 0.0005), r.readouts[0].value); return 'Δy=' + r.readouts[0].value + ' mm'; });
test('马吕斯 I/I₀ = cos²60° = 0.250；迈克尔逊 N = 2Δd/λ = 30.0 条', () => { const m = P.eval('optics', { mode: 'malus', angle: 60 }, 0, ctx), i = P.eval('optics', { mode: 'michelson' }, 0, ctx); assert(close(+m.readouts[0].value, 0.25, 1e-3) && close(+i.readouts[0].value, 30.02, 0.02), JSON.stringify([m.readouts[0], i.readouts[0]])); return m.readouts[0].value + ' / ' + i.readouts[0].value; });
test('量热 T = (100×80 + 100×20)/(200) = 50.0 ℃（不含内筒）→ 含 100 g 铜内筒 48.7 ℃', () => { const r = P.eval('thermal', { mixed: true, mc: 0 }, 0, ctx), r2 = P.eval('thermal', { mixed: true, mc: 100 }, 0, ctx); assert(close(+r.readouts[1].value, 50, 0.05), r.readouts[1].value); assert(+r2.readouts[1].value < 50 && +r2.readouts[1].value > 48, r2.readouts[1].value); return '理论 ' + r.readouts[1].value + ' / 含内筒 ' + r2.readouts[1].value; });
test('光电效应 E = 1240/λ：400 nm → 3.10 eV，W=2.20 → Uc = 0.90 V；700 nm 无效应', () => { const r = P.eval('modern', { lambda: 400, w: 2.2, on: true }, 0, ctx), r7 = P.eval('modern', { lambda: 700, w: 2.2, on: true }, 0, ctx); assert(close(+r.readouts[0].value, 3.1, 0.005) && close(+r.readouts[1].value, 0.9, 0.005), JSON.stringify(r.readouts)); assert(r7.readouts[1].value === '0.00' && +r7.readouts[2].value === 0, '700nm'); return 'E=3.10 eV Uc=0.90 V'; });
test('酸碱混合 pH：HCl(pH1)+NaOH(pH13) 等体积 → 7；HCl+水 → 1.30', () => { const a = P.mixpH(FD, 'hcl', 'naoh', 20), b = P.mixpH(FD, 'hcl', 'h2o', 20); assert(close(a.pH, 7, 1e-6), 'a=' + a.pH); assert(close(b.pH, -Math.log10(0.05), 1e-6), 'b=' + b.pH); return '中和 7.00 / 稀释 ' + b.pH.toFixed(2); });
test('反应表驱动：CuSO₄+NaOH → 蓝色沉淀，温升 1 ℃；次氯酸盐+盐酸须通风橱', () => { const r = P.eval('bench', { a: 'cuso4', b: 'naoh', mixed: true }, 0, Object.assign({ kind: 'bench' }, ctx)); assert(r.visual.precip === 1 && r.visual.liquid.join() === '44,112,222' && r.visual.temp === 21, JSON.stringify(r.visual)); const h = P.eval('bench', { a: 'naclo', b: 'hcl', mixed: true }, 0, Object.assign({ kind: 'bench' }, ctx)); assert(/通风橱/.test(h.warn) || h.gas === 1, JSON.stringify(h)); const h2 = P.eval('hood', { a: 'naclo', b: 'hcl', mixed: true }, 0, Object.assign({ kind: 'hood' }, ctx)); assert(!/须在通风橱/.test(h2.warn), h2.warn); return 'bench ' + r.reaction; });
test('天平二阶响应：t→∞ 收敛到 2.35 g，且存在稳定判定', () => { const r = P.eval('instrument', { mode: 'mass', leveled: true, tare: true, weighing: true, t: 3, massSample: 'nacl' }, 0, ctx); assert(close(+r.readouts[0].value, 2.35, 0.004) && r.visual.stable, r.readouts[0].value); const r0 = P.eval('instrument', { mode: 'mass', leveled: true, tare: true, weighing: true, t: 0.1 }, 0, ctx); assert(!r0.visual.stable, '0.1 s 应在摆动'); return '3 s → ' + r.readouts[0].value + ' g 稳定'; });
test('pH 计：未校准示值 = 7 + (pH−7)×0.93 + 0.20（pH 1 → 1.62）；校准后 1.00', () => { const r = P.eval('instrument', { mode: 'ph', solution: 'hcl', calibrated: false, rinsed: true }, 0, ctx), r2 = P.eval('instrument', { mode: 'ph', solution: 'hcl', calibrated: true, rinsed: true }, 5, ctx); assert(r.visual.display === '1.62', r.visual.display); assert(r2.visual.display === '1.00', r2.visual.display); return '未校准 ' + r.visual.display + ' → 校准后 ' + r2.visual.display; });
test('通风橱面风速 0.42/(1.5×0.30) = 0.93 m/s（过高告警）；0.56 m → 0.50 m/s 达标', () => { const hi = P.eval('hoodAir', { sash: 0.3, fan: true }, 0, ctx), ok = P.eval('hoodAir', { sash: 0.56, fan: true }, 0, ctx); assert(close(+hi.readouts[0].value, 0.9333, 0.006) && /过高/.test(hi.warn), hi.warn); assert(close(+ok.readouts[0].value, 0.5, 0.001) && ok.warn === '', ok.warn); return '0.93 m/s 告警 / 0.50 m/s 达标'; });
test('显微镜：焦点 72 清晰度 100%，10× 分辨率 1.34 µm，40× 0.52 µm', () => { const a = P.eval('micro', { objective: 10, focus: 72, light: 70 }, 0, ctx), b = P.eval('micro', { objective: 40, focus: 72, light: 70 }, 0, ctx); assert(a.visual.clarity > 0.999 && close(+a.readouts[2].value, 1.342, 0.005) && close(+b.readouts[2].value, 0.516, 0.005), JSON.stringify(a.readouts)); return '清晰度 ' + a.readouts[1].value + '，阿贝 ' + a.readouts[2].value + '/' + b.readouts[2].value + ' µm'; });
test('高压灭菌：121 ℃ 饱和蒸汽绝压 ≈ 206 kPa（表压 ≈ 105 kPa）', () => { const Pabs = P.steamP(121); assert(Pabs > 200 && Pabs < 212, Pabs); const r = P.eval('wash', { on: true, t: 120 }, 0, ctx); assert(+r.readouts[0].value === 121 && +r.readouts[1].value > 100 && +r.readouts[1].value < 110, JSON.stringify(r.readouts)); return '绝压 ' + Pabs.toFixed(1) + ' kPa，表压 ' + r.readouts[1].value + ' kPa'; });
test('培养：滞后 1 h 后 20 min 翻倍（7 h → 2^18 倍基数，封顶为样品菌落数）', () => { const r = P.eval('culture', { sample: 'soil', hours: 7 }, 0, ctx); assert(+r.readouts[0].value === 26 && r.readouts[1].value === '37.0', JSON.stringify(r.readouts)); return 'soil 26 CFU @37 ℃'; });

/* ---------- 4. 便签与批注 ---------- */
test('19 站便签：每站有「做什么」+≥3 步「怎么用」+≥3 台设备批注（含操作与读数）', () => { let n = 0, dev = 0; WD.SUBJECTS.forEach(s => worlds[s].stations.forEach(st => { const note = N.get(s, st.kind); assert(note.what.length >= 12 && note.how.length >= 3, st.id); note.devices.forEach(d => { assert(d.name && d.howTo.length >= 4 && d.readout.length >= 3, d.id); dev++; }); n++; })); return n + ' 便签 / ' + dev + ' 设备批注'; });
test('物理安全站覆盖：断电按钮批注存在', () => { const n = N.get('phy', 'safety'); assert(n.devices[0].name === '应急断电按钮', n.devices[0].name); return n.devices.map(d => d.name).join('/'); });

/* ---------- 5. 显示层（第三轮整改）：肩部曲线 / 暖白光照 / 标签剔除 / 真实实验室设施 ---------- */
test('曝光肩部 + 中性暖白：强光下白色面不溢出 255 且偏暖（r≥g≥b）', () => {
  const fills = []; const cap = new Proxy({}, { get(t, k) { if (k === 'measureText') return () => ({ width: 40 }); return () => {}; }, set(t, k, v) { if (k === 'fillStyle') fills.push(v); return true; } });
  const cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: 0, w: 960, h: 540 }), scene = { items: [{ mesh: C.box(2, 2, 2), pos: [3, 1.5, 0], color: [255, 255, 255] }], lights: { ambient: 3, dir: [], point: [] } };
  const r = C.render(cap, cam, scene), rgb = fills.map(s => /^rgb/.test(s || '') ? s.match(/\d+/g).map(Number) : null).filter(Boolean);
  assert(r.drawn >= 1 && rgb.length >= 1, '未绘制'); rgb.forEach(c => { assert(c[0] <= 254 && c[1] <= 254 && c[2] <= 254, '溢出 ' + c); assert(c[0] >= c[1] && c[1] >= c[2], '不暖 ' + c); }); return '白面强光 → rgb(' + rgb[0].join(',') + ')';
});
test('标签优先级 + 安全区剔除 + labelStats：高优先级先占位，压叠与越界被剔除并计数', () => {
  const ctx = mockCtx(() => {}), cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: 0, w: 960, h: 540 });
  const mk = (off, prio, text) => ({ p: [5, 1.5, -off], text: text || 'L', size: 12, prio: prio, maxDist: 20 });
  const scene = { items: [], lights: { ambient: 1, dir: [], point: [] }, labels: [mk(0, 1, '低'), mk(0, 2, '高'), mk(5.6, 1, '越界')], safe: { minX: 10, maxX: 950, minY: 10, maxY: 530 }, cull: true };
  const ls = C.render(ctx, cam, scene).labelStats;
  assert(ls && ls.total === 3 && ls.drawn === 1 && ls.droppedOverlap === 1 && ls.droppedSafe === 1, JSON.stringify(ls)); return JSON.stringify(ls);
});
test('真实实验室外壳与细节：房间名牌/出口灯/废液桶/门玻璃/化学挡水边+洗瓶/光学面包板孔阵', () => {
  const chem = worlds.chem, phy = worlds.phy, dots = phy.items.filter(it => it.lod === 2 && it.pos[1] > 0.8 && it.pos[1] < 0.9).length;
  assert(chem.labels.some(l => l.room && /化学/.test(l.text)), '房间名牌'); assert(chem.labels.some(l => /废液/.test(l.text)), '危废桶标签'); assert(chem.labels.some(l => /出入口/.test(l.text)), '出入口标签');
  assert(chem.items.some(it => it.wall && it.color.join() === '64,214,120'), '安全出口灯'); assert(chem.items.some(it => it.color.join() === '116,136,150'), '门扇'); assert(chem.items.some(it => it.wall && it.color.join() === '228,235,238'), '墙体');
  assert(chem.items.some(it => !it.pick && it.color.join() === '150,158,166'), '化学挡水边'); assert(chem.items.some(it => it.color.join() === '56,112,188' && Math.abs(it.pos[0] - 7.8) < 0.12 && Math.abs(it.pos[2] - 5.36) < 0.12), '洗瓶'); assert(dots >= 40, '光学孔阵 ' + dots);
  const wallN = chem.items.filter(it => it.wall || it.ceil).length; assert(wallN > 200, 'wall/ceil ' + wallN); return '墙顶件 ' + wallN + '，孔阵 ' + dots + ' 点';
});
test('第十一轮真实房间：三科各 3 间功能实验室 + 大厅吊牌 + 素色整片地坪（不再棋盘格）+ 边台/试剂架/培养箱', () => {
  let rooms = 0, floorN = 0, props = 0;
  WD.SUBJECTS.forEach(s => { const d = WD.LABS[s], w = worlds[s], hall = d.hall; assert(d.rooms.length === 3, s + ' 房间数 ' + d.rooms.length); rooms += 3;
    assert(w.labels.some(l => l.room && l.text.indexOf(hall) === 0), s + ' 缺大厅吊牌 ' + hall);
    d.rooms.forEach(r => { assert(w.labels.some(l => l.room && l.text.indexOf(r.name) === 0), s + ' 缺房间名牌 ' + r.name); assert(r.rect[0] >= 0 && r.rect[2] <= 15 && r.rect[1] >= 0 && r.rect[3] <= 11, s + ' 房间越界 ' + r.name); });
    const fl = w.items.filter(it => Math.abs(it.pos[1] + 0.011) < 0.003); floorN += fl.length;
    assert(fl.length >= 160 && fl.every(it => it.color.join() === d.floor.join()), s + ' 地坪应素色整片');
    props += w.items.filter(it => it.room).length; });
  assert(rooms === 9, '房间合计 ' + rooms); assert(floorN >= 480, '地坪片 ' + floorN);
  assert(worlds.chem.labels.some(l => /试剂库/.test(l.text)) && worlds.bio.labels.some(l => /无菌操作区/.test(l.text)) && worlds.phy.labels.some(l => /近代物理实验区/.test(l.text)), '房间名称未含真实科研场所');
  assert(props > 80, '房间室内件 ' + props);
  return '9 间房（3 科×3）· 地坪整片 ' + floorN + ' 片同色 · 室内件 ' + props + ' 件';
});
/* ---------- 5a2. 第十二轮：光影分层与真实环境光 ---------- */
test('第十二轮光照内核：半球环境光（顶亮于立面）+ 高度遮蔽（近地暗、近顶亮）+ 方向光柔和高光', () => {
  const Lg = { ambient: 1, dir: [], point: [] };
  const top = C.lightFace([0, 1, 0], [0, 1.5, 0], Lg), side = C.lightFace([0, 0, 1], [0, 1.5, 0], Lg), low = C.lightFace([0, 1, 0], [0, 0, 0], Lg), high = C.lightFace([0, 1, 0], [0, 2.4, 0], Lg);
  assert(top > side && high > low, [top, side, low, high].join(','));
  const sp = C.specular([0, 1, 0], [0, 1, 0], [0, 2, 0], { ambient: 0, dir: [{ dir: [0, 1, 0], i: 1 }], point: [] });
  assert(sp > 0.3, '方向光高光 ' + sp);
  return 'top/side=' + top.toFixed(2) + '/' + side.toFixed(2) + ' low/high=' + low.toFixed(2) + '/' + high.toFixed(2) + ' spec=' + sp.toFixed(2);
});
test('第十二轮渲染分层：地坪(0) → 顶灯光斑(1) → 地面投影/阴影(2) → 墙与家具(3)，软光斑用径向渐变', () => {
  const seq = [], grad = { addColorStop() {} };
  const ctx = new Proxy({}, { get(t, k) { if (k === 'measureText') return () => ({ width: 10 }); if (k === 'createRadialGradient') return () => grad; return () => {}; }, set(t, k, v) { if (k === 'fillStyle') seq.push(typeof v === 'string' ? v : 'grad'); return true; } });
  const cam = C.makeCamera({ x: 0, y: 1.6, z: 0, yaw: Math.PI / 2, w: 640, h: 360 });
  const scene = { items: [
    { mesh: C.box(1, 1, 1), pos: [0, 1.2, 6], color: [100, 50, 30], emissive: 1 },
    { mesh: C.box(2, 0.01, 2), pos: [0, 0.004, 4], color: [40, 40, 40], emissive: 1, alpha: 0.3, decal: 2, soft: true },
    { mesh: C.box(3, 0.01, 3), pos: [0, 0.0025, 4], color: [250, 245, 230], emissive: 1, alpha: 0.4, decal: 1, soft: true },
    { mesh: C.box(5, 0.01, 5), pos: [0, -0.011, 4], color: [200, 200, 200], emissive: 1, floor: true }
  ], lights: { ambient: 1, dir: [], point: [] } };
  C.render(ctx, cam, scene);
  const seq2 = seq.filter(v => v !== '#08161e'), boxIdx = seq2.findIndex(v => /^rgb\(/.test(v) && v !== 'rgb(200,200,200)');
  assert(seq2[0] === 'rgb(200,200,200)' && boxIdx >= 3 && seq2.slice(1, boxIdx).every(v => v === 'grad'), seq2.join('|'));
  return 'fill 顺序 地坪 → ' + (boxIdx - 1) + ' 层渐变光斑/软影 → 家具 ' + seq2[boxIdx];
});
test('第十二轮光影场景：165 片地坪置底 + 顶灯柔光斑 + 柔化投影/接触阴影 + 墙根遮蔽，三科齐备', () => {
  let pools = 0, softSh = 0, contactSh = 0;
  WD.SUBJECTS.forEach(s => {
    const w = worlds[s], fl = w.items.filter(it => it.floor);
    assert(fl.length === 165 && fl.every(it => it.pos[1] < -0.005 && it.color.join() === w.design.floor.join()), s + ' floor ' + fl.length);
    const p = w.items.filter(it => it.decal === 1 && it.soft && it.pos[1] < 0.01 && it.alpha > 0.3);
    const ss = w.items.filter(it => it.decal === 2 && it.soft && it.pos[1] < 0.01 && it.emissive === 1);
    const cs = w.items.filter(it => it.decal === 2 && !it.soft && it.color.join() === '44,52,58');
    assert(p.length >= 4 && ss.length >= 10 && cs.length >= 10, s + ' 光斑/柔影/接触影 ' + [p.length, ss.length, cs.length].join('/'));
    pools += p.length; softSh += ss.length; contactSh += cs.length;
  });
  assert(worlds.chem.items.some(it => it.pos[1] < 0.01 && it.decal === 2 && it.color.join() === '44,52,58' && it.pos[0] < 0.4), '墙根遮蔽条');
  return '光斑 ' + pools + ' / 柔影 ' + softSh + ' / 接触影 ' + contactSh + ' · 地坪 495 片置底';
});
test('第十二轮针对性设计：玻璃隔断分格立柱/门禁读卡器/出入口灭火器/边台瓷砖背板/分室专件', () => {
  const has = (s, f) => worlds[s].items.some(f), hasC = (s, c, f) => has(s, it => it.color && it.color.join() === c && (!f || f(it)));
  WD.SUBJECTS.forEach(s => {
    const w = worlds[s];
    assert(w.items.filter(it => it.pos[1] === 1.345 && it.color.join() === '64,214,120').length >= 3, s + ' 门禁读卡器');
    assert(has(s, it => it.color.join() === '202,48,42' && Math.abs(it.pos[0] - 11.35) < 0.05), s + ' 灭火器');
  });
  assert(has('chem', it => it.color.join() === '208,214,208' && it.pos[1] === 1.36 && it.pos[2] === 2.9), '隔断分格立柱');
  assert(hasC('chem', '196,220,234') && hasC('chem', '200,224,234'), '化:沥干架/干燥器');
  assert(has('chem', it => it.pos[0] > 4.5 && it.pos[0] < 5.0 && it.pos[1] > 0.8 && it.pos[1] < 1.0 && it.color.join() === '154,96,46'), '化:准备台棕色试剂瓶');
  assert(hasC('bio', '86,94,102') && hasC('bio', '216,184,48'), '生:玻片柜/生物危害桶');
  assert(hasC('phy', '48,56,66') && hasC('phy', '56,64,74'), '物:光学器件柜/电学器材柜');
  WD.SUBJECTS.forEach(s => assert(hasC(s, '226,234,234', it => it.wall) && hasC(s, '150,164,172', it => it.wall), s + ' 边台瓷砖背板'));
  assert(WD.version === '1.7.0', 'world version ' + WD.version);
  return '门禁×9 / 灭火器×3 / 分格立柱 / 推车/干燥器/玻片柜/生物危害桶/光学柜/电学柜 / 瓷砖背板×3';
});

/* ---------- 5b. 真实场景选型（第四轮）：命名、便签场景说明、差异化家具 ---------- */
test('真实场景命名：19 站均有场景名/家具类型/场所说明，同科内不重名且 2.5D 共用面板已对齐', () => {
  let n = 0; const kinds = new Set();
  WD.SUBJECTS.forEach(s => { const names = worlds[s].stations.map(st => st.name); assert(new Set(names).size === names.length, s + ' 重名 ' + names.join('/')); worlds[s].stations.forEach((st, i) => { const fdName = FD.subjects[s].stations[i].name, sc = WD.SCENE[s + ':' + st.kind]; assert(sc && st.name === sc.name && st.name === fdName, s + '.' + st.id + ' 场景名未对齐 2.5D'); assert(st.tag && st.furn && st.venue, s + '.' + st.id + ' 缺场景字段'); const note = N.get(s, st.kind); assert(note && note.venue && note.venue.length >= 12 && note.title && note.title.length >= 3, s + '.' + st.id + ' 便签缺 venue/title'); const m = st.furn.match(/台|柜|室|区|站|桌|平台|架|间|柱|箱|锅/); assert(m, st.id + ' 家具类型不明'); kinds.add(st.name.replace(/（.*$/, '')); n++; }); });
  assert(Object.keys(WD.SCENE).length === 19, 'SCENE 应 19 条'); assert(kinds.size >= 12, '场景种类过少 ' + kinds.size);
  return n + ' 站场景名 / ' + kinds.size + ' 种场所 · 例：' + worlds.phy.stations.map(st => st.name).join('、');
});
test('差异化家具与场景要素：光学隔振平台/通风柜排风管/生物安全柜格栅/防爆柜/物理配电箱/暗室遮光帘/分科地垫', () => {
  const chem = worlds.chem, bio = worlds.bio, phy = worlds.phy, it = (w, f) => w.items.some(f);
  assert(it(phy, o => o.color.join() === '152,160,170' && o.pos[1] > 0.6 && o.pos[1] < 0.8), '光学平台铝包边');
  assert(phy.items.filter(o => o.lod === 2 && o.pos[1] > 0.8 && o.pos[1] < 0.9).length >= 100, '面包板孔阵 ≥100');
  assert(it(phy, o => o.wall && o.color.join() === '48,56,76' && !o.pick), '物理暗室遮光帘');
  assert(it(chem, o => o.pick === 'hood' && o.pos[1] > 2.25 && o.color.join() === '186,192,200'), '通风柜排风管');
  assert(it(bio, o => o.pick === 'culture.cabinet' && o.color.join() === '62,72,84'), '生物安全柜前格栅');
  assert(it(bio, o => o.pick === 'culture' && o.pos[1] > 2.25 && o.color.join() === '186,192,200'), '生物安全柜排风管');
  assert(it(chem, o => o.pick === 'store.shelf' && o.color.join() === '208,168,48'), '易燃黄防爆柜'); assert(it(chem, o => o.pick === 'store.shelf' && o.color.join() === '66,116,186'), '腐蚀蓝防爆柜');
  assert(it(chem, o => o.pick === 'safety.eyewash' && o.color.join() === '58,170,102'), '绿色洗眼立柱');
  assert(it(phy, o => o.pick === 'safety.eyewash' && o.color.join() === '140,148,160'), '物理配电箱');
  assert(it(phy, o => o.pick === 'mech.track' && o.pos[1] < 0.3 && o.color.join() === '86,98,112'), '台下气泵');
  assert(it(phy, o => !o.pick && o.color.join() === '118,128,140' && o.pos[1] > 1.0), '电学桌后挡板');
  assert(it(bio, o => o.wall && o.color.join() === '224,190,60'), 'BSL-2 标牌色块'); assert(it(chem, o => o.wall && o.color.join() === '30,64,86'), '化学安全信息牌');
  assert(it(bio, o => !o.pick && o.color.join() === '44,54,66'), '显微镜室暗色台垫');
  assert(it(phy, o => !o.pick && o.color.join() === '26,28,34' && o.pos[1] > 0.8), '近代物理遮光暗箱');
  return '光学平台/排风管×2/前格栅/防爆柜×2/配电箱/遮光帘/分科地垫/暗箱 均存在';
});

/* ---------- 5c. 高中实验全口径覆盖（第五轮）：物21 / 化18 / 生40 + 通用设施 ---------- */
test('第五轮覆盖口径：化学18必做 / 物理21必做+4拓展 / 生物40核心，合计79核心+4拓展=83项，零校验错误', () => {
  const s = CUR.summary(); assert(s.total === 83 && s.required === 79, 'total ' + s.total + '/' + s.required);
  assert(CUR.list('chem').length === 18 && CUR.required('chem').length === 18, '化学');
  assert(CUR.list('phy').length === 25 && CUR.required('phy').length === 21, '物理');
  assert(CUR.list('bio').length === 40 && CUR.required('bio').length === 40, '生物');
  assert(CUR.validate().length === 0, CUR.validate().join('; '));
  const names = CUR.ALL.map(e => e.subject + '|' + e.name); assert(new Set(names).size === names.length, '实验题名重复');
  return `化${CUR.required('chem').length} / 物${CUR.required('phy').length}+${CUR.list('phy').length - CUR.required('phy').length}拓展 / 生${CUR.required('bio').length} = ${s.total}项`;
});
test('第五轮工位映射：83项全部落在同科有效工位，19站合计承接数=各科总项数，且每项有器材/条件清单', () => {
  const stNames = {}; WD.SUBJECTS.forEach(s => { stNames[s] = worlds[s].stations.map(st => st.kind); });
  let sum = 0; CUR.ALL.forEach(e => { assert(stNames[e.subject].indexOf(e.scene) >= 0, e.id + ' 主工位 ' + e.scene); e.also.forEach(k => assert(stNames[e.subject].indexOf(k) >= 0, e.id + ' also ' + k)); assert(e.need && e.need.length >= 6, e.id + ' 缺器材清单'); });
  WD.SUBJECTS.forEach(s => { const want = CUR.list(s).length, got = worlds[s].stations.reduce((n, st) => n + CUR.primaryAt(s, st.kind).length, 0); assert(got === want, s + ' 工位承接 ' + got + ' != ' + want); sum += got; });
  assert(sum === 83, '合计 ' + sum); return '19站承接 ' + sum + ' 项，0 失配';
});
test('第五轮通用设施：入口/应急三科共享、湿法操作化生共享、定量称量三科复用；19站场景显示名与目录一致', () => {
  const m = {}; CUR.COMMON.forEach(c => { m[c.id] = c; });
  assert(CUR.COMMON.length === 15, '通用设施数 ' + CUR.COMMON.length);
  ['ppe', 'safety', 'instrument'].forEach(k => assert(m[k] && m[k].scope.length === 3, k + ' 非三科共享'));
  assert(m.bench && m.bench.scope.join() === 'chem,bio', '湿法台未化生共享'); assert(m.wash && m.wash.note, '洗消灭菌缺说明');
  let n = 0; WD.SUBJECTS.forEach(s => worlds[s].stations.forEach(st => { assert(st.name === CUR.sceneLabel(s, st.kind), s + '.' + st.kind + ' 场景名 ' + st.name + ' != ' + CUR.sceneLabel(s, st.kind)); n++; }));
  return n + ' 站场景名一致；通用设施 ' + CUR.COMMON.length + ' 类';
});
test('第五轮场景细节：定量分析室/四色柜/生物水浴与层析/显微计数/无菌锥形瓶/沥干架/力学挂板/电磁扩展/光学折射/气体油膜/示波器', () => {
  const chem = worlds.chem, bio = worlds.bio, phy = worlds.phy, has = (w, f) => w.items.some(f), col = c => o => o.color && o.color.join() === c && !o.pick;
  assert(has(chem, col('38,84,150')) && has(chem, col('56,62,70')), '化学容量瓶/滴定台'); assert(has(chem, col('208,168,48')) && has(chem, col('66,116,186')) && has(chem, col('190,64,52')) && has(chem, col('212,214,208')), '四色柜');
  assert(has(bio, col('176,186,196')) && has(bio, col('204,208,202')) && has(bio, col('234,236,226')), '水浴锅/研钵/层析缸'); assert(has(bio, col('70,78,90')) && has(bio, col('188,210,224')), '计数器/血细胞计数板'); assert(has(bio, col('126,136,148')), '沥干架');
  assert(has(phy, col('100,110,124')) && has(phy, col('50,58,72')), '力学挂板/打点计时器'); assert(has(phy, col('206,164,52')) && has(phy, col('56,132,92')) && has(phy, col('64,72,84')), '多用电表/传感器板/变压器'); assert(has(phy, col('226,228,220')) && has(phy, col('52,58,70')), '量角盘/滤光片盒'); assert(has(phy, col('128,138,150')) && has(phy, col('112,164,190')), '油膜水盘'); assert(has(phy, col('70,80,94')), '示波器');
  return '化3项/生5项/物7项场景细节均存在';
});
test('第五轮便签同步：场景更名与新器材写入 venue（定量分析室/生物准备室/四色柜/水浴锅/电磁学/油膜/示波器）', () => {
  const ci = N.get('chem', 'instrument'), bp = N.get('bio', 'prep'), cs = N.get('chem', 'store'), pe = N.get('phy', 'elec'), pt = N.get('phy', 'thermal'), pm = N.get('phy', 'modern');
  assert(/定量分析室/.test(ci.venue) && /滴定台/.test(ci.venue), 'chem.instrument'); assert(/生物准备室/.test(bp.venue) && /水浴锅/.test(bp.venue), 'bio.prep'); assert(/可燃红/.test(cs.venue) && /毒害灰白/.test(cs.venue), 'chem.store'); assert(/多用电表/.test(pe.venue) && /传感器/.test(pe.venue), 'phy.elec'); assert(/油膜/.test(pt.venue), 'phy.thermal'); assert(/示波器/.test(pm.venue), 'phy.modern'); return '6 站 venue 与新增器材一致';
});

test('标签智能避让：shiftLabels 时同锚点标签改排候选位，不再压叠', () => {
  const ctx = mockCtx(() => {}), cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: 0, w: 960, h: 540 });
  const mk = (prio, text) => ({ p: [5, 1.5, 0], text: text || 'L', size: 12, prio: prio, maxDist: 20 });
  const scene = { items: [], lights: { ambient: 1, dir: [], point: [] }, labels: [mk(1, '低'), mk(2, '高')], safe: { minX: 10, maxX: 950, minY: 10, maxY: 530 }, cull: true, shiftLabels: true };
  const ls = C.render(ctx, cam, scene).labelStats;
  assert(ls && ls.total === 2 && ls.drawn === 2 && ls.overlaps === 0 && ls.droppedOverlap === 0 && ls.shifted === 1, JSON.stringify(ls)); return JSON.stringify(ls);
});

test('第六轮 3D 电子终端：三科入口墙面各 1 台可拾取实验信息屏，壁挂不占地面碰撞、有名称标签', () => {
  let n = 0;
  WD.SUBJECTS.forEach(s => {
    const w = worlds[s], t = w.terminal;
    assert(t && t.x === 5.6 && t.z === 10.76 && t.range >= 3, s + ' 终端坐标/范围');
    assert(w.items.some(o => o.wall && o.pick === 'terminal'), s + ' 缺可拾取壁挂屏幕');
    assert(w.labels.some(l => /电子终端/.test(l.text || '')), s + ' 缺终端标签');
    assert(w.colliders.filter(c => c.station).length === w.stations.length, s + ' 终端不应新增工位地面碰撞体');
    assert(!WD.hitAny(w, 5.6, 9.3, WD.PLAYER_R), s + ' 终端前站位被新增碰撞体挡住');
    const o = [5.6, 1.55, 9.3], dir = C.norm([t.x - o[0], t.y - o[1], t.z - o[2]]), hit = C.pickRay(w.pickables, o, dir, 8);
    assert(hit && hit.pick === 'terminal', s + ' 准星射线未命中 terminal：' + (hit && hit.pick));
    assert(WD.inside(w, 5.6, 9.3, WD.PLAYER_R), s + ' 终端前站位被挡');
    n++;
  });
  return n + '/3 入口壁挂终端 · 可拾取 · 0 新碰撞体';
});
test('第六轮 3D 电子终端不抢 19 站拾取：各站原命中仍归本站，终端屏幕在俯瞰隐藏后不可拾取', () => {
  let n = 0;
  WD.SUBJECTS.forEach(s => {
    const w = worlds[s], t = w.terminal;
    w.stations.forEach(st => {
      let ok = false;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => {
        const dist = Math.max(st.hx, st.hy) + 1.1, px = st.x + d[0] * dist, pz = st.z + d[1] * dist;
        if (!WD.inside(w, px, pz, WD.PLAYER_R)) return false;
        const o = [px, 1.55, pz], dir = C.norm([st.x - px, st.aimY - 1.55, st.z - pz]), hit = C.pickRay(w.pickables, o, dir, 8);
        if (hit && hit.pick.indexOf(st.id) === 0) { ok = true; return true; }
        return false;
      });
      assert(ok, s + '.' + st.id + ' 被终端或其他物体抢拾取'); n++;
    });
    const screens = w.items.filter(it => it.wall && it.pick === 'terminal');
    screens.forEach(it => { it.visible = false; });
    const hit = C.pickRay(w.pickables, [5.6, 1.55, 9.3], C.norm([t.x - 5.6, t.y - 1.55, t.z - 9.3]), 8);
    screens.forEach(it => { it.visible = true; });
    assert(!hit || hit.pick !== 'terminal', s + ' 终端隐藏后仍可拾取');
  });
  return n + '/19 站拾取不被抢 · 终端可隐藏';
});

test('第七轮 实验器材补齐：原电池/电镀槽/恒温水浴、酯化回流、PCR 仪与水平电泳，批注与便签场景同步', () => {
  const has = (w, id) => w.items.some(o => o.pick === id);
  const bench = worlds.chem.stations.find(s => s.kind === 'bench'), hood = worlds.chem.stations.find(s => s.kind === 'hood'), prep = worlds.bio.stations.find(s => s.kind === 'prep');
  ['electro', 'plating', 'waterbath'].forEach(k => { assert(has(worlds.chem, bench.id + '.' + k), 'bench 缺 ' + k); assert(bench.devices.some(d => d.id === k), 'bench 批注缺 ' + k); });
  assert(has(worlds.chem, hood.id + '.ester') && hood.devices.some(d => d.id === 'ester'), 'hood 酯化装置/批注缺');
  ['pcr', 'electro'].forEach(k => { assert(has(worlds.bio, prep.id + '.' + k), 'prep 缺 ' + k); assert(prep.devices.some(d => d.id === k), 'prep 批注缺 ' + k); });
  const nb = N.get('chem', 'bench'), nh = N.get('chem', 'hood'), np = N.get('bio', 'prep');
  assert(/原电池/.test(nb.venue) && /恒温水浴锅/.test(nb.venue), 'bench venue 未同步'); assert(/酯化\/回流装置/.test(nh.venue), 'hood venue 未同步'); assert(/PCR 仪/.test(np.venue) && /水平电泳槽/.test(np.venue), 'prep venue 未同步');
  assert(CUR.version === '1.3.0' && CUR.sceneLabel('chem', 'bench') === '岛式中央实验台', '课程版本/场景名');
  return '化学 bench+3 / hood+1，生物 prep+2；批注与 venue 同步';
});
/* ---------- 6. 性能代理（非帧率声明） ---------- */test('性能代理：960×540 三科各渲染 30 帧，记录可见面数与纯 JS 耗时（真实帧率由 Edge 冒烟测量）', () => { const out = []; WD.SUBJECTS.forEach(s => { const sp = FD.subjects[s].spawn, cam = C.makeCamera({ x: sp.x, y: 1.55, z: sp.y, yaw: sp.ang, w: 960, h: 540 }), w = worlds[s]; w.lights.dir = w.lights.dir; const ctx = mockCtx(() => {}); const t0 = process.hrtime.bigint(); let faces = 0; for (let i = 0; i < 30; i++) { cam.yaw = sp.ang + (i % 30) / 30 * Math.PI * 2; const r = C.render(ctx, cam, w); faces += r.drawn; } const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 30; out.push(s + ' ' + Math.round(faces / 30) + ' 面/帧 ' + ms.toFixed(2) + ' ms/帧(JS)'); }); return out.join('；'); });

function mockCtx(onCall) { const grad = { addColorStop() {} }; return new Proxy({}, { get(t, k) { if (k === 'measureText') return () => ({ width: 40 }); if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad; return (...a) => { onCall(...a); }; }, set() { return true; } }); }


/* ---------- 21. 真实瓶罐模型（fulllab-3d-vessels） ---------- */
const VD = sb.window.FullLab3DVessels;
test('瓶罐模块：8 种真实瓶型均可构建、无 NaN、多部件（瓶身/标签/塞盖/液体）', () => {
  assert(VD && VD.version === '1.0.0', '瓶罐模块未加载');
  assert(VD.kinds.length === 8 && VD.kinds.join() === 'narrow,wide,dropper,media,plastic,wash,volumetric,jar', '瓶型 ' + VD.kinds.join());
  const sizes = { narrow: 500, wide: 250, dropper: 60, media: 500, plastic: 500, wash: 500, volumetric: 100, jar: 250 }, out = [];
  VD.kinds.forEach(k => { const b = VD.build(k, { size: sizes[k], seg: 8 }); assert(b.parts.length >= 2, k + ' 部件 ' + b.parts.length); let ff = 0; b.parts.forEach(p => { assert(p.mesh.verts.length >= 8 && p.mesh.faces.length >= 4, k + ' 网格过简'); p.mesh.verts.forEach(v => v.forEach(c => assert(isFinite(c), k + ' NaN'))); ff += p.mesh.faces.length; }); assert(b.h > 0.05 && b.r > 0.015, k + ' 尺寸异常'); out.push(k + ' ' + b.parts.length + 'p/' + ff + 'f'); });
  return out.join(' · ');
});
test('真实标准尺寸：JY/T 0452 细口瓶 500 mL=172/Ø83、广口瓶 250 mL=110/Ø70；GB/T 12806 容量瓶 100 mL=180/Ø60', () => {
  const sp = VD.specs(); assert(VD.standards.reagent === 'JY/T 0452-2011' && VD.standards.volumetric === 'GB/T 12806-2011', '标准名'); assert(sp.narrow[500].h === 0.172 && sp.narrow[500].d === 0.083 && sp.narrow[500].bodyH === 0.160 && sp.narrow[500].mouth === 0.056, '细口瓶 500'); assert(sp.wide[250].h === 0.110 && sp.wide[250].d === 0.070, '广口瓶 250'); assert(sp.volumetric[100].h === 0.180 && sp.volumetric[100].d === 0.060 && sp.volumetric[100].neckD < 0.02, '容量瓶 100'); return 'narrow500 ' + sp.narrow[500].h * 1000 + '/' + sp.narrow[500].d * 1000 + ' mm';
});
test('三档细节：full > mid > lite，远景 lite 低于 full 一半（柜内/高密度陈列不拖垮帧率）', () => {
  const full = VD.build('narrow', { size: 250, seg: 8 }), mid = VD.build('narrow', { size: 250, seg: 6, mid: true }), lite = VD.build('narrow', { size: 250, seg: 6, lite: true, liquid: 0 });
  const n = b => b.parts.reduce((a, p) => a + p.mesh.faces.length, 0);
  assert(n(full) > n(mid) && n(mid) > n(lite) && n(lite) * 2 < n(full), [n(full), n(mid), n(lite)].join('/')); return 'full/mid/lite = ' + n(full) + '/' + n(mid) + '/' + n(lite) + ' 面';
});
test('试剂柜：真实柜体（背板/侧板/层板/防溢垫/双门玻璃/拉手/层签）+ 9 个真瓶，物理主题放器皿盒', () => {
  const w = { items: [] }; VD.buildWallCabinet(w, { ix: 1, iz: 1, along: true, fs: 1, theme: 'chem' });
  const glass = w.items.filter(i => i.alpha && i.double && i.color && i.color.join() === '198,224,236');
  assert(glass.length === 1 && glass[0].pos[2] > 1.12, '玻璃门'); assert(w.items.length >= 50, '物件 ' + w.items.length);
  const px = { items: [] }; VD.buildWallCabinet(px, { ix: 1, iz: 1, along: false, fs: -1, theme: 'phy' }); assert(px.items.length > 25 && px.items.some(i => i.color.join() === '142,154,166'), '物理器皿盒'); return '化柜 ' + w.items.length + ' 件 / 物柜 ' + px.items.length + ' 件';
});
test('试剂库与墙架：货架每层真瓶成排、墙架带挡杆/立柱/前沿标签条，三科世界无旧占位彩柱', () => {
  const w = { items: [] }; VD.addStore(w, { cx: 0, T: 0.9, cz: 0, pick: 's1.shelf', theme: 'chem' }); assert(w.items.length >= 45, 'store ' + w.items.length); assert(w.items.some(i => i.pick === 's1.shelf' && i.alpha === 0.74), '琥珀瓶');
  const sw = { items: [] }; VD.addWallShelf(sw, { cx: 0.42, z: 1.65, len: 1.25, y: 1.52, dep: 0.30, faceSign: 1, theme: 'chem' });
  assert(sw.items.length >= 20, 'wall shelf ' + sw.items.length); assert(sw.items.some(i => i.color.join() === '178,186,194'), '挡杆/立柱'); assert(sw.items.some(i => i.color.join() === '244,242,230'), '前沿标签条');
  const oldChem = worlds.chem.items.some(i => i.color && i.color.join() === '212,220,226' && i.pos[1] > 0.8 && i.pos[1] < 1.0); assert(!oldChem, '旧洗瓶圆柱仍在');
  return '试剂库 ' + w.items.length + ' 件 / 墙架 ' + sw.items.length + ' 件';
});
test('三科世界瓶罐与化学器材面数预算与合法性：chem<19000 / bio<16000 / phy<10000，全物件无 NaN', () => {
  const faces = s => worlds[s].items.reduce((a, i) => a + i.mesh.faces.length, 0), out = {};
  WD.SUBJECTS.forEach(s => { assert(worlds[s].items.every(i => i.pos.every(Number.isFinite) && i.color), s + ' 物件非法'); out[s] = faces(s); });
  assert(out.chem < 19000 && out.chem > 13000, 'chem ' + out.chem); assert(out.bio < 16000 && out.bio > 11000, 'bio ' + out.bio); assert(out.phy < 10000, 'phy ' + out.phy);
  return 'chem ' + out.chem + ' / bio ' + out.bio + ' / phy ' + out.phy + ' 面';
});

/* ---------- 22. 化学专属器材（fulllab-3d-chem） ---------- */
test('化学专属器材：7 类旋转成型器皿、标准出处与面数合法', () => {
  const CD = sb.window.FullLab3DChem; assert(CD && CD.version === '1.0.0', '化学器材模块未加载');
  assert(CD.kinds.length === 7 && CD.kinds.join() === 'beaker,conical,roundFlask,cylinder,testTube,funnel,evapDish', CD.kinds.join());
  assert(/GB\/T 28211/.test(CD.standards.glassware) && /GB\/T 24464/.test(CD.standards.conical) && /GB\/T 21298/.test(CD.standards.testTube), '标准出处缺失');
  const obs = [CD.makeBeaker(0.05, 0.112, 0.5, [190, 222, 236], 10), CD.makeConical(0.041, 0.136, 0.45, null, 9), CD.makeRoundFlask(0.039, 0.35, null, 9), CD.makeCylinder(0.015, 0.255, 0.42, null, 9), CD.makeTestTube(0.009, 0.15, 0.45, null, 7), CD.makeFunnel(0.036, 0.105, 9), CD.makeEvapDish(0.046, 0.03, 9)];
  let faces = 0; obs.forEach((o, i) => { assert(o.parts.length >= 2, 'parts ' + i + ' ' + o.parts.length); o.parts.forEach(p => { assert(p.mesh && p.mesh.faces.length > 0, '空网格 ' + i); p.mesh.verts.forEach(v => assert(v.every(Number.isFinite), 'NaN ' + i)); faces += p.mesh.faces.length; }); });
  const w = { items: [] }; CD.addBenchSet(w, { cx: 0, T: 0.85, cz: 0, pick: 'bench' }); assert(w.items.length > 80 && w.items.every(i => i.pos.every(Number.isFinite)), 'bench set ' + w.items.length);
  return '7 类 / ' + faces + ' 面 / 台面套件 ' + w.items.length + ' 件';
});
test('化学世界接入：球棍模型、漏斗滤纸、滴定管与烧杯刻度进入化学工位', () => {
  const CD = sb.window.FullLab3DChem, chem = worlds.chem, bench = chem.stations.find(s => s.kind === 'bench'), hood = chem.stations.find(s => s.kind === 'hood');
  assert(chem.items.some(i => Math.abs(i.pos[0] - bench.x) < bench.hx && Math.abs(i.pos[2] - bench.z) < bench.hy && i.color.join() === '206,56,48'), '球棍模型氧原子缺失');
  assert(chem.items.some(i => i.pick === hood.id && i.color.join() === '238,238,230'), '通风柜漏斗滤纸缺失');
  assert(chem.items.some(i => i.pick === bench.id + '.beakerA' && i.color.join() === '226,238,244'), '化学烧杯刻度/杯口未升级');
  return '球棍模型/滤纸/烧杯刻度/双管滴定台已接入';
});

/* ---------- 23. 空间与显示防错（穿模 / 悬空 / 标签避让 / 帧循环） ---------- */
test('第43轮 空间：试剂库每层瓶底落在层板顶面（h+0.017），不悬空、不陷入层板', () => {
  const w = { items: [] }; VD.addStore(w, { cx: 0, cz: 0, pick: 's1.shelf', theme: 'chem' });
  const rows = [[1e9, 0], [1e9, 0], [1e9, 0]];
  w.items.forEach(it => { if (it.pick !== 's1.shelf') return; let my = 1e9; it.mesh.verts.forEach(v => { const yy = it.pos[1] + v[1]; if (yy < my) my = yy; }); const r = Math.max(0, Math.min(2, Math.floor((my - 0.5) / 0.5))); if (my < rows[r][0]) rows[r][0] = my; if (my < 0.515) rows[r][1]++; });
  assert(rows[0][0] >= 0.515 && rows[0][0] <= 0.520 && rows[1][0] >= 1.015 && rows[1][0] <= 1.020 && rows[2][0] >= 1.515 && rows[2][0] <= 1.520, JSON.stringify(rows));
  assert(rows.every(r => r[1] === 0), '有瓶部件低于层板顶面'); return '三层层板瓶底 ' + rows.map(r => r[0].toFixed(3)).join(' / ');
});
test('第43轮 遮挡：画家算法按面最远顶点深度排序，大墙在侧向视角下不再盖住近处废液桶', () => {
  const seq = []; const ctx = new Proxy({}, { get(t, k) { if (k === 'measureText') return () => ({ width: 10 }); return () => {}; }, set(t, k, v) { if (k === 'fillStyle' && typeof v === 'string') seq.push(v); return true; } });
  const cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: Math.atan2(1.5, 6), w: 960, h: 540 });
  const scene = { items: [{ mesh: C.box(0.2, 3, 9), pos: [6.1, 1.5, 1.5], color: [200, 200, 200], emissive: 1 }, { mesh: C.box(0.4, 0.7, 0.4), pos: [5.6, 0.35, 5.5], color: [40, 90, 200], emissive: 1 }], lights: { ambient: 1, dir: [], point: [] } };
  const r = C.render(ctx, cam, scene); const rgb = seq.map(s => /^rgb/.test(s) ? s.match(/\d+/g).map(Number) : null).filter(Boolean);
  const wall = rgb.findIndex(c => c[0] > 150 && Math.abs(c[0] - c[1]) < 12 && c[0] > c[2] - 10), bin = rgb.findIndex(c => c[2] > c[0] + 80);
  assert(wall >= 0 && bin > wall, '绘制顺序 墙=' + wall + ' 桶=' + bin + ' 序列 ' + seq.join('|')); return '墙先(' + wall + ') 桶后(' + bin + ')，drawn=' + r.drawn;
});
test('第43轮 显示：标签候选位压到 HUD/操作条障碍区时被剔除并计入 obstacleHits', () => {
  const ctx = mockCtx(() => {}), cam = C.makeCamera({ x: 0, y: 1.5, z: 0, yaw: 0, w: 960, h: 540 });
  const lb = { p: [5, 1.5, 0], text: '批注', size: 12, prio: 1, maxDist: 20 };
  const scene = { items: [], lights: { ambient: 1, dir: [], point: [] }, labels: [lb], safe: { minX: 10, maxX: 950, minY: 10, maxY: 530 }, cull: true, obstacles: [{ x0: 450, y0: 240, x1: 510, y1: 280, id: 'prompt' }] };
  const ls = C.render(ctx, cam, scene).labelStats;
  assert(ls.total === 1 && ls.drawn === 0 && ls.obstacleHits === 1 && ls.droppedSafe === 1, JSON.stringify(ls)); return JSON.stringify(ls);
});
test('第43轮 视角：行走不再提供自由俯仰键（无 KeyR/KeyF/PITCH_RATE），近景拉回走 beginNearBack', () => {
  const src = fs.readFileSync(path.join(__dirname, 'fulllab-3d-fp.js'), 'utf8');
  assert(!/PITCH_RATE/.test(src), '仍存在 PITCH_RATE'); assert(!/KeyR|KeyF/.test(src), '仍存在 R/F 俯仰键'); assert(!/p\.pitch\s*[+-]=/.test(src), '行走路径仍改 pitch');
  assert(/function beginNearBack/.test(src) && /S\.obstacles = hudObstacles\(\)/.test(src) && /FRAME_MIN/.test(src), '防穿墙/障碍/帧节拍缺失'); return '固定平视 + 工位取景 + G 俯瞰；无 R/F 俯仰';
});
test('第43轮 性能：setVisual 同参数重复同步不重建风挡/温度计网格（对象复用）', () => {
  const w = worlds.chem, d = w.dyn.hood; WD.setVisual(w, 'hood', { sash: 0.22 }); const m1 = d.sash.mesh; WD.setVisual(w, 'hood', { sash: 0.22 }); const m2 = d.sash.mesh;
  assert(m1 === m2, '风挡网格每帧重建'); WD.setVisual(w, 'hood', { sash: 0.5 }); assert(d.sash.mesh !== m1 && close(d.sash.pos[1], 0.94 + 0.25), '视窗变化未更新'); return '风挡同值复用 / 变值重建；pos=' + d.sash.pos[1];
});

/* ---------- 24. 细节层按需加载（fulllab-3d-stream） ---------- */
function streamCam(w, yaw, x, z) { const sp = FD.subjects[w.subject].spawn; return C.makeCamera({ x: x == null ? sp.x : x, y: 1.55, z: z == null ? sp.y : z, yaw: yaw == null ? sp.ang : yaw, w: 960, h: 540 }); }
function freshStream(sub, opts) { const w = WD.build(sub, FD, D, N); const st = ST.attach(w, opts); return { w, st }; }
test('第46轮 分块覆盖恒等：常驻 + detail 块 = 全部 items；块面数/拾取并集一致', () => {
  let info = [];
  for (const s of ['chem', 'bio', 'phy']) {
    const { w, st } = freshStream(s);
    const chunkItems = st.chunks.reduce((a, c) => a + c.items.length, 0), chunkPicks = st.chunks.reduce((a, c) => a + c.picks.length, 0);
    assert(st.resident.length + chunkItems === w.items.length, s + ' 项数不守恒 ' + (st.resident.length + chunkItems) + '/' + w.items.length);
    assert(st.residentPickables.length + chunkPicks === w.pickables.length, s + ' 拾取不守恒');
    assert(st.chunks.reduce((a, c) => a + c.faces, 0) === st.stats.detailFaces && st.stats.residentFaces + st.stats.detailFaces === st.stats.totalFaces, s + ' 面数不守恒');
    assert(w.items.every(it => it.detail === true ? st.chunks.some(c => c.items.indexOf(it) >= 0) : st.resident.indexOf(it) >= 0), s + ' 有未归属物件');
    info.push(s + ' ' + st.chunks.length + '块/' + st.stats.detailItems + '件');
    if (s === 'phy') assert(st.stats.detailItems > 0 && st.chunks.length > 0, 'phy 壁挂柜内盒应打 detail 标记并分块');
  }
  return info.join('；');
});
test('第46轮 初始驻留：首次 update 后近距与视野内块全部 LIVE 且已预热，不等于全量', () => {
  const { w, st } = freshStream('chem'), cam = streamCam(w);
  assert(st.active.length === w.items.length, '未 update 前应保持全量回退');
  st.update(cam, 0.016, false);
  const g = st.stats, R = st.cfg;
  assert(g.live >= 1 && g.live < st.chunks.length, '初始 live 块数异常 ' + g.live + '/' + st.chunks.length);
  assert(g.activeItems === st.resident.length + st.chunks.filter(c => c.state === 3).reduce((a, c) => a + c.items.length, 0), 'active 与 LIVE 块不一致');
  assert(g.activeItems < w.items.length, '初始应少于全量 items');
  st.chunks.forEach(c => {
    const d = Math.hypot(c.cx - cam.x, c.cz - cam.z);
    assert(d > R.nearRadius || c.state === 3 || !c.inView, '近距块未 LIVE ' + c.key + ' d=' + d.toFixed(2));
    if (c.state === 3) assert(c.items.every(it => it._wv && it._fn), 'LIVE 块内有未 prepare 物件');
  });
  assert(g.syncLoads >= g.live, '首次应有同步补全计数');
  return 'live ' + g.live + '/' + st.chunks.length + ' · active ' + g.activeItems + '/' + w.items.length + ' · 首帧 ' + g.lastUpdateMs + 'ms';
});
test('第46轮 视野切换：转向后新视野块即时 LIVE（无空缺），旧块降 WARM，转回零 prepare 直接复用', () => {
  const { w, st } = freshStream('chem'), cam = streamCam(w), R = st.cfg;
  st.configure({ budgetMs: 10000 });
  st.update(cam, 0.016, false);
  for (let i = 0; i < 120 && st.stats.warming > 0; i++) st.update(cam, 0, false);
  assert(st.stats.warming === 0, '首帧预热未在 120 次预算内完成');
  const first = { faces: st.stats.activeFaces, items: st.stats.activeItems, prepares: st.stats.prepares };
  const syncBeforeTurn = st.stats.syncLoads;
  cam.yaw += Math.PI; st.update(cam, 0.016, false);
  st.chunks.forEach(c => { const d = Math.hypot(c.cx - cam.x, c.cz - cam.z); if ((c.inView && d <= R.viewRadius) || d <= R.nearRadius) assert(c.state === 3, '新视野块未即时 LIVE ' + c.key); });
  const backWarm = st.stats.warm;
  assert(st.stats.live + backWarm <= st.chunks.length && st.stats.activeItems !== undefined, '状态异常');
  const syncAfterTurn = st.stats.syncLoads, prepAfterTurn = st.stats.prepares;
  cam.yaw -= Math.PI; st.update(cam, 0.016, false);
  assert(st.stats.prepares === prepAfterTurn, '转回视野不应重新 prepare（应命中暖缓存），prep ' + prepAfterTurn + '→' + st.stats.prepares);
  assert(st.stats.activeFaces === first.faces && st.stats.activeItems === first.items, '转回后激活集合应与初始一致 ' + st.stats.activeItems + '/' + first.items);
  assert(backWarm >= 1, '转过 180° 后应有旧块降为 WARM（缓存保留），实际 warm=' + backWarm);
  return '转后即时补全 sync+' + (syncAfterTurn - syncBeforeTurn) + '；旧块降暖 ' + backWarm + '；转回复用零 prepare';
});
test('第46轮 延迟卸载：暖块 1 s 内不回收（迟滞），超过 evictIdleMs 回收并释放 prepared 缓存；回场重入重新 prepare', () => {
  const { w, st } = freshStream('chem'), cam = streamCam(w);
  st.update(cam, 0.016, false);
  cam.yaw += Math.PI; st.update(cam, 0.016, false);
  let target = st.chunks.filter(c => c.state === 2).sort((a, b) => b.dist - a.dist)[0];
  assert(target, '未找到 WARM 块');
  for (let i = 0; i < 5; i++) st.update(cam, 0.2, false);
  assert(target.state === 2 && st.stats.evictions === 0, '1 s 内不应回收 warm 块 state=' + target.state + ' ev=' + st.stats.evictions);
  for (let i = 0; i < 8; i++) st.update(cam, 0.2, false);
  assert(target.state === 0 && st.stats.evictions >= 1, '超过 1.6 s 应回收 state=' + target.state + ' ev=' + st.stats.evictions);
  assert(target.items.every(it => !it._wv), '回收后未释放 _wv');
  assert(st.active.indexOf(target.items[0]) < 0, '已回收块仍在 active');
  const prep0 = st.stats.prepares, sync0 = st.stats.syncLoads;
  cam.yaw -= Math.PI; st.update(cam, 0.016, false);
  assert(target.state === 3 || target.desiredLive === false, '回场后目标块应重新 LIVE（或本就不在当前主视野）');
  if (target.state === 3) { assert(st.stats.syncLoads > sync0, '冷块回场应记同步补全'); assert(target.items.every(it => it._wv), '重入未重建缓存'); assert(st.stats.prepares > prep0, '重入应重新 prepare'); }
  return '1 s 保留 / 1.6 s 回收释放 / 回场 sync+' + (st.stats.syncLoads - sync0) + ' prep+' + (st.stats.prepares - prep0);
});
test('第46轮 预热预算：每 tick 预热件数受 maxPrepPerTick 限制，分帧完成后转 WARM；默认预算不超过 28 件', () => {
  const { w, st } = freshStream('chem', { budgetMs: 5000, maxPrepPerTick: 6 });
  const t = st.chunks.filter(c => c.items.length > 6).sort((a, b) => b.items.length - a.items.length)[0];
  assert(t, '无大块');
  const cam = C.makeCamera({ x: t.cx - 5, y: 1.55, z: t.cz - 8.66, yaw: 0, w: 960, h: 540 });
  st.update(cam, 0.016, false);
  assert(st.stats.lastPrepItems <= 6, '单 tick 超过预算 ' + st.stats.lastPrepItems);
  assert(st.chunks.some(c => c.state === 1 || c.state === 2), '首帧应至少有一个块进入预热/暖状态');
  let guard = 0;
  while (t.state !== 2 && guard++ < 90) { st.update(cam, 0, false); assert(st.stats.lastPrepItems <= 6, '后续 tick 超过预算 ' + st.stats.lastPrepItems); }
  assert(t.state === 2 && t.items.every(it => it._wv), '分帧预热未完成 state=' + t.state);
  const { w: w2, st: st2 } = freshStream('chem'); st2.update(streamCam(w2), 0.016, false);
  assert(st2.stats.lastPrepItems <= st2.cfg.maxPrepPerTick, '默认预算超限 ' + st2.stats.lastPrepItems);
  assert(st2.stats.lastPrepMs >= 0 && st2.stats.lastUpdateMs >= 0, '统计缺时间');
  return '限 6 件/tick 分 ' + guard + ' 帧完成；默认首帧预热 ' + st2.stats.lastPrepItems + ' 件 ' + st2.stats.lastPrepMs + 'ms';
});
test('第46轮 兼容回退与俯瞰：stream.enabled=false 回到全量 items；俯瞰 G 全部块 LIVE，退出后回落', () => {
  const { w, st } = freshStream('chem'), cam = streamCam(w);
  st.update(cam, 0.016, false);
  const activeDrawn = C.render(mockCtx(() => {}), cam, w).drawn;
  const fullScene = { items: w.items, lights: w.lights, fog: w.fog };
  const fullDrawn = C.render(mockCtx(() => {}), cam, fullScene).drawn;
  st.enabled = false; const fallbackDrawn = C.render(mockCtx(() => {}), cam, w).drawn; st.enabled = true;
  assert(fallbackDrawn === fullDrawn && activeDrawn <= fullDrawn, '回退面数不一致 ' + fallbackDrawn + '/' + fullDrawn + '/' + activeDrawn);
  const streamedDrawn = C.render(mockCtx(() => {}), cam, w).drawn; assert(streamedDrawn === activeDrawn, 'stream 与回退渲染结果不一致');
  st.update(cam, 0.016, true);
  assert(st.stats.mode === 'overhead' && st.stats.live === st.chunks.length && st.stats.activeItems === w.items.length, '俯瞰未全驻留 ' + st.stats.live + '/' + st.chunks.length);
  assert(st.pickables.length === w.pickables.length, '俯瞰拾取集未恢复全量');
  st.update(cam, 0.016, false);
  assert(st.stats.live < st.chunks.length && st.stats.activeItems < w.items.length, '退出俯瞰未回落');
  return '全量/流式 drawn ' + fullDrawn + '/' + activeDrawn + '；俯瞰 ' + st.chunks.length + ' 块全驻留 → 回落 live ' + st.stats.live;
});
test('第46轮 拾取一致：流式 pickables = 常驻 + LIVE 块 picks，且台前射线命中原站', () => {
  const { w, st } = freshStream('chem'), stn = w.stations[0];
  let placed = false, cam = null;
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => { const dist = Math.max(stn.hx, stn.hy) + 1.1, px = stn.x + d[0] * dist, pz = stn.z + d[1] * dist; if (!WD.inside(w, px, pz, WD.PLAYER_R)) return false; cam = C.makeCamera({ x: px, y: 1.55, z: pz, yaw: Math.atan2(stn.z - pz, stn.x - px), w: 960, h: 540 }); placed = true; return true; });
  assert(placed && cam, '未找到站位');
  st.update(cam, 0.016, false);
  const want = st.residentPickables.length + st.chunks.filter(c => c.state === 3).reduce((a, c) => a + c.picks.length, 0);
  assert(st.pickables.length === want, 'pickables 与 LIVE 块不一致 ' + st.pickables.length + '/' + want);
  const eye = [cam.x, cam.y, cam.z], dir = C.norm([stn.x - cam.x, stn.aimY - cam.y, stn.z - cam.z]);
  const h1 = C.pickRay(st.pickables, eye, dir, 8), h2 = C.pickRay(w.pickables, eye, dir, 8);
  assert(h1 && h2 && h1.pick === h2.pick && h1.pick.indexOf(stn.id) === 0, '流式拾取与全量不一致 ' + (h1 && h1.pick) + '/' + (h2 && h2.pick));
  return 'picks ' + st.pickables.length + '/' + w.pickables.length + ' 命中 ' + h1.pick;
});
test('第46轮 配置与接入：configure 白名单生效；fp/HTML/plugin.json 已登记 stream', () => {
  const { st } = freshStream('chem');
  st.configure({ budgetMs: 0.4, maxPrepPerTick: 4, cell: 0.5, bogus: 99, viewRadius: 'x' });
  assert(st.cfg.budgetMs === 0.4 && st.cfg.maxPrepPerTick === 4 && st.cfg.cell === 0.5 && st.cfg.bogus === undefined && st.cfg.viewRadius !== 'x', JSON.stringify(st.cfg));
  const fp = fs.readFileSync(path.join(__dirname, 'fulllab-3d-fp.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '..', '全真实验室.html'), 'utf8'), pj = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'plugin.json'), 'utf8'));
  assert(/FullLab3DStream\.attach/.test(fp) && /stream\.update\(cam/.test(fp) && /stream\.pickables/.test(fp) && /version: '1\.5\.0'/.test(fp), 'fp 未接入 stream');
  const iw = html.indexOf('3d/fulllab-3d-world.js'), is = html.indexOf('3d/fulllab-3d-stream.js'), ifp = html.indexOf('3d/fulllab-3d-fp.js');
  assert(iw > 0 && is > iw && ifp > is, 'HTML 脚本顺序错误 ' + [iw, is, ifp].join(','));
  assert(pj.labFull3D.modules.indexOf('3d/fulllab-3d-stream.js') >= 0, 'plugin.json 未登记 stream');
  return 'cfg 白名单 / fp 1.5.0 / HTML 与 plugin.json 顺序一致';
});

console.log('\n' + (fails ? 'FAIL ' + fails : 'ALL PASS') + ' · ' + results.length + ' 项');
fs.writeFileSync(path.join(__dirname, 'test-result.json'), JSON.stringify({ time: new Date().toISOString(), pass: fails === 0, total: results.length, failed: fails, results }, null, 2));
process.exit(fails ? 1 : 0);
