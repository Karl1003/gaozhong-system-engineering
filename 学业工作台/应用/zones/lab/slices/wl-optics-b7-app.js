/* slices/wl-optics-b7-app.js — 光学与电磁第七批切片（WL-18 玻璃折射率 / WL-19 双缝干涉测波长 / WL-20 电磁感应方向 / WL-21 变压器电压比）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为四个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-refraction-host / #wl-doubleslit-host / #wl-induction-host / #wl-transformer-host。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Ref = LS.wlOpticsRefraction, Dbl = LS.wlOpticsDoubleSlit, Ind = LS.wlElectromagInduction, Trf = LS.wlElectromagTransformer;
  if (!K || !KP || !P || !Ref || !Dbl || !Ind || !Trf) return;

  function mountOne(hostId, S, controls) {
    var host = document.getElementById(hostId); if (!host) return null;
    var kernel = K.mount(S, { store: KP.createStore(window.localStorage, KP.storageKey(S.definition)) });
    if (!kernel.restore()) kernel.reset();
    var panel = P.mount(host, kernel, S, {
      controls: controls.map(function (c) { return { label: c.label, onClick: function () { return kernel.dispatch(c.action); } }; }),
      onComplete: function () { P.postToHost(kernel, panel.message); }
    });
    return { kernel: kernel, panel: panel };
  }

  var refraction = mountOne('wl-refraction-host', Ref, [
    { label: '玻璃砖：冕牌玻璃（n₀=1.52）', action: { type: 'optic/set-glass', payload: { glass: 'crown' } } },
    { label: '玻璃砖：火石玻璃（n₀=1.65）', action: { type: 'optic/set-glass', payload: { glass: 'flint' } } },
    { label: '玻璃砖：有机玻璃（n₀=1.49）', action: { type: 'optic/set-glass', payload: { glass: 'acrylic' } } },
    { label: '入射角 i=15°', action: { type: 'optic/set-angle', payload: { i: 15 } } },
    { label: '入射角 i=30°', action: { type: 'optic/set-angle', payload: { i: 30 } } },
    { label: '入射角 i=45°', action: { type: 'optic/set-angle', payload: { i: 45 } } },
    { label: '入射角 i=60°', action: { type: 'optic/set-angle', payload: { i: 60 } } },
    { label: '插针偏差 0°（理想）', action: { type: 'optic/set-error', payload: { dr: 0 } } },
    { label: '插针偏差 0.5°（正常误差）', action: { type: 'optic/set-error', payload: { dr: 0.5 } } },
    { label: '插针偏差 3°（偏离过大）', action: { type: 'optic/set-error', payload: { dr: 3 } } }
  ]);
  var doubleslit = mountOne('wl-doubleslit-host', Dbl, [
    { label: '单色光：红光 650 nm', action: { type: 'fringe/set-wavelength', payload: { lam: 650 } } },
    { label: '单色光：绿光 550 nm', action: { type: 'fringe/set-wavelength', payload: { lam: 550 } } },
    { label: '单色光：蓝光 450 nm', action: { type: 'fringe/set-wavelength', payload: { lam: 450 } } },
    { label: '双缝间距 d=0.10 mm', action: { type: 'fringe/set-separation', payload: { d: 0.10 } } },
    { label: '双缝间距 d=0.20 mm', action: { type: 'fringe/set-separation', payload: { d: 0.20 } } },
    { label: '双缝间距 d=0.30 mm', action: { type: 'fringe/set-separation', payload: { d: 0.30 } } },
    { label: '屏距 L=0.50 m', action: { type: 'fringe/set-screen', payload: { L: 0.50 } } },
    { label: '屏距 L=0.80 m', action: { type: 'fringe/set-screen', payload: { L: 0.80 } } },
    { label: '屏距 L=1.00 m', action: { type: 'fringe/set-screen', payload: { L: 1.00 } } },
    { label: '测量误差 0%（理想）', action: { type: 'fringe/set-error', payload: { err: 0 } } },
    { label: '测量误差 3%（正常误差）', action: { type: 'fringe/set-error', payload: { err: 0.03 } } },
    { label: '测量误差 12%（读数偏差过大）', action: { type: 'fringe/set-error', payload: { err: 0.12 } } }
  ]);
  var induction = mountOne('wl-induction-host', Ind, [
    { label: '磁极：N 极朝线圈', action: { type: 'ind/set-pole', payload: { pole: 'N' } } },
    { label: '磁极：S 极朝线圈', action: { type: 'ind/set-pole', payload: { pole: 'S' } } },
    { label: '运动：插入（靠近线圈）', action: { type: 'ind/set-motion', payload: { motion: 'insert' } } },
    { label: '运动：拔出（远离线圈）', action: { type: 'ind/set-motion', payload: { motion: 'pull' } } },
    { label: '运动：静止不动', action: { type: 'ind/set-motion', payload: { motion: 'rest' } } },
    { label: '线圈绕向：顺时针（A→B 顺时针）', action: { type: 'ind/set-winding', payload: { winding: 'cw' } } },
    { label: '线圈绕向：逆时针（A→B 逆时针）', action: { type: 'ind/set-winding', payload: { winding: 'ccw' } } },
    { label: '快慢：慢速 0.125 m/s', action: { type: 'ind/set-speed', payload: { speed: 'slow' } } },
    { label: '快慢：快速 0.5 m/s', action: { type: 'ind/set-speed', payload: { speed: 'fast' } } }
  ]);
  var transformer = mountOne('wl-transformer-host', Trf, [
    { label: '原线圈匝数 n1=100', action: { type: 'trans/set-n1', payload: { n1: 100 } } },
    { label: '原线圈匝数 n1=200', action: { type: 'trans/set-n1', payload: { n1: 200 } } },
    { label: '原线圈匝数 n1=400', action: { type: 'trans/set-n1', payload: { n1: 400 } } },
    { label: '副线圈匝数 n2=50', action: { type: 'trans/set-n2', payload: { n2: 50 } } },
    { label: '副线圈匝数 n2=100', action: { type: 'trans/set-n2', payload: { n2: 100 } } },
    { label: '副线圈匝数 n2=200', action: { type: 'trans/set-n2', payload: { n2: 200 } } },
    { label: '原线圈电压 U1=6 V', action: { type: 'trans/set-u1', payload: { U1: 6 } } },
    { label: '原线圈电压 U1=12 V', action: { type: 'trans/set-u1', payload: { U1: 12 } } },
    { label: '原线圈电压 U1=24 V', action: { type: 'trans/set-u1', payload: { U1: 24 } } },
    { label: '负载电阻 R=10 Ω', action: { type: 'trans/set-load', payload: { R: 10 } } },
    { label: '负载电阻 R=20 Ω', action: { type: 'trans/set-load', payload: { R: 20 } } },
    { label: '负载电阻 R=40 Ω', action: { type: 'trans/set-load', payload: { R: 40 } } }
  ]);

  window.WlOpticsB7 = {
    refraction: refraction, doubleslit: doubleslit, induction: induction, transformer: transformer,
    kernel: function (key) {
      var m = { refraction: refraction, doubleslit: doubleslit, induction: induction, transformer: transformer }[key];
      return m && m.kernel;
    },
    refresh: function () {
      if (refraction) refraction.panel.refresh();
      if (doubleslit) doubleslit.panel.refresh();
      if (induction) induction.panel.refresh();
      if (transformer) transformer.panel.refresh();
    }
  };
})();
