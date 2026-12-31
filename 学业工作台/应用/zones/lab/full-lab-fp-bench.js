/* full-lab-fp-bench.js — 全真实验室第一人称 · 实验台 3D 近景沉浸层（P-316）
 * 作用：走到实验台按 E 时，在右侧精细面板旁展开「实验台 3D 近景」：该台负责的器材可切换、拖动旋转/滚轮缩放、实时读数与对应切片状态（只读）。
 * 边界：只读复用 Lab3DCore / Lab3DMechanics / Lab3DSliceLink；不改切片、不改 Session；没登记 3D 近景的实验台自动不弹（保留精细面板）。
 */
(function () {
  'use strict';
  var C = window.Lab3DCore, M = window.Lab3DMechanics, SL = window.Lab3DSliceLink;
  if (!C || !M) return;
  var MAP = {
    mech: { kicker: '力学实验区 · 3D 近景', title: '力学实验区（9 套器材）', devices: ['incline', 'tape', 'spring', 'pendulum', 'freefall', 'friction', 'projectile', 'centripetal', 'energy'] }
  };
  var DEFAULT_CAM = { yaw: -28, pitch: 24, dist: 5.6 };
  var S = { open: false, kind: null, device: 'incline', params: {}, cam: { yaw: DEFAULT_CAM.yaw, pitch: DEFAULT_CAM.pitch, dist: DEFAULT_CAM.dist }, drag: null, lastDrawn: 0 };
  var el = {};
  var bound = false;
  function $(id) { return document.getElementById(id); }
  function cam() { return C.makeCamera({ yaw: S.cam.yaw, pitch: S.cam.pitch, dist: S.cam.dist, target: [0, 0.75, 0], fov: 42, w: el.canvas.width, h: el.canvas.height }); }
  function sizeCanvas() {
    if (!el.stage || !el.canvas) return;
    var r = el.stage.getBoundingClientRect();
    var w = Math.max(300, Math.round(r.width)), h = Math.max(220, Math.round(r.height));
    if (el.canvas.width !== w || el.canvas.height !== h) { el.canvas.width = w; el.canvas.height = h; }
  }
  function draw() {
    if (!el.canvas || !el.canvas.width) return;
    var ctx = el.canvas.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, el.canvas.height);
    g.addColorStop(0, '#0d1723'); g.addColorStop(1, '#14263a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);
    var r = C.drawScene(ctx, cam(), M.buildScene(S.device, S.params));
    S.lastDrawn = r.drawn;
  }
  function refreshTabs() {
    var def = MAP[S.kind]; if (!def || !el.tabs) return;
    el.tabs.innerHTML = '';
    def.devices.forEach(function (id) {
      var sp = M.spec(id); if (!sp) return;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = sp.name; b.dataset.benchDevice = id;
      b.setAttribute('aria-pressed', id === S.device ? 'true' : 'false');
      el.tabs.appendChild(b);
    });
  }
  function refreshInfo() {
    var sp = M.spec(S.device); if (!sp) return;
    el.note.textContent = sp.note;
    el.readout.innerHTML = M.readout(S.device, S.params).map(function (r) { return '<li>' + r.label + '<b>' + r.value + '</b></li>'; }).join('');
    var lr = SL ? SL.read(window.localStorage, S.device) : null;
    el.link.textContent = lr ? ('对应切片 · ' + lr.text + '（只读投影）') : '该器材暂无对应切片';
  }
  function setDevice(id) {
    if (!MAP[S.kind] || MAP[S.kind].devices.indexOf(id) < 0) return false;
    S.device = id; S.params = M.defaultParams(id);
    refreshTabs(); refreshInfo(); draw();
    return true;
  }
  function setParam(k, v) {
    S.params[k] = +v;
    refreshInfo(); draw();
  }
  function open(st) {
    if (!st || !MAP[st.kind]) { close(); return false; }
    if (!el.root || !el.canvas) init();
    if (!el.root || !el.canvas) return false;
    S.kind = st.kind; S.open = true;
    var def = MAP[S.kind];
    if (def.devices.indexOf(S.device) < 0) { S.device = def.devices[0]; S.params = M.defaultParams(S.device); }
    if (el.kicker) el.kicker.textContent = def.kicker;
    if (el.title) el.title.textContent = def.title;
    if (el.root) { el.root.classList.add('open'); el.root.setAttribute('aria-hidden', 'false'); }
    refreshTabs(); refreshInfo(); sizeCanvas(); draw();
    return true;
  }
  function close() {
    S.open = false; S.kind = null;
    if (el.root) { el.root.classList.remove('open'); el.root.setAttribute('aria-hidden', 'true'); }
  }
  function bind() {
    if (el.closeBtn) el.closeBtn.addEventListener('click', function () { close(); });
    if (el.tabs) el.tabs.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-bench-device]') : null; if (b) setDevice(b.getAttribute('data-bench-device')); });
    if (el.canvas) {
      el.canvas.addEventListener('pointerdown', function (e) { S.drag = { x: e.clientX, y: e.clientY, yaw: S.cam.yaw, pitch: S.cam.pitch }; try { el.canvas.setPointerCapture(e.pointerId); } catch (_) {} });
      el.canvas.addEventListener('pointermove', function (e) {
        if (!S.drag) return;
        S.cam.yaw = S.drag.yaw + (e.clientX - S.drag.x) * 0.4;
        S.cam.pitch = Math.max(6, Math.min(80, S.drag.pitch - (e.clientY - S.drag.y) * 0.3));
        draw();
      });
      el.canvas.addEventListener('pointerup', function () { S.drag = null; });
      el.canvas.addEventListener('pointercancel', function () { S.drag = null; });
      el.canvas.addEventListener('wheel', function (e) { e.preventDefault(); S.cam.dist = Math.max(2.2, Math.min(14, S.cam.dist * (1 + e.deltaY * 0.001))); draw(); }, { passive: false });
      el.canvas.addEventListener('dblclick', function () { S.cam = { yaw: DEFAULT_CAM.yaw, pitch: DEFAULT_CAM.pitch, dist: DEFAULT_CAM.dist }; draw(); });
    }
    window.addEventListener('resize', function () { if (S.open) { sizeCanvas(); draw(); } });
  }
  function init() {
    if (el.root && el.canvas && document.body.contains(el.root)) return;
    el = { root: $('fpBench'), kicker: $('fpBenchKicker'), title: $('fpBenchTitle'), tabs: $('fpBenchTabs'), stage: $('fpBenchStage'), canvas: $('fpBenchCanvas'), note: $('fpBenchNote'), readout: $('fpBenchReadout'), link: $('fpBenchLink'), closeBtn: $('fpBenchClose') };
    if (!el.root || !el.canvas) return;
    if (!bound) { bind(); bound = true; }
  }
  window.FullLabFPBench = {
    open: open, close: close, setDevice: setDevice, setParam: setParam,
    isOpen: function () { return S.open; },
    state: function () { return { open: S.open, kind: S.kind, device: S.device, params: S.params, drawn: S.lastDrawn, cam: S.cam }; },
    nonBlank: function () { try { var d = el.canvas.getContext('2d').getImageData(0, 0, el.canvas.width, el.canvas.height).data, n = 0; for (var i = 0; i < d.length; i += 1600) { if (d[i + 3] > 0 && (d[i] > 40 || d[i + 1] > 40 || d[i + 2] > 40)) n++; } return n; } catch (e) { return -1; } },
    readout: function () { var rows = M.readout(S.device, S.params), o = {}; rows.forEach(function (r) { o[r.label] = r.value; }); return o; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();