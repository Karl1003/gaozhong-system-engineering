/* slices/wl-mechanics-b4-app.js — 力学·运动学第四批切片（WL-09 平抛 / WL-10 向心力 / WL-11 机械能守恒）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为三个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-proj-host / #wl-circ-host / #wl-energy-host。
 * 会话操作按钮由本文件注入，实验数值全部由切片 runner 计算，本文件不保存任何读数。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Proj = LS.wlProjectile, Circ = LS.wlCentripetal, Mech = LS.wlMechanicalEnergy;
  if (!K || !KP || !P || !Proj || !Circ || !Mech) return;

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

  var proj = mountOne('wl-proj-host', Proj, [
    { label: '高度 h=0.20 m', action: { type: 'proj/set-height', payload: { h: 0.20 } } },
    { label: '高度 h=0.45 m', action: { type: 'proj/set-height', payload: { h: 0.45 } } },
    { label: '高度 h=0.80 m', action: { type: 'proj/set-height', payload: { h: 0.80 } } },
    { label: '高度 h=1.25 m', action: { type: 'proj/set-height', payload: { h: 1.25 } } },
    { label: '高度 h=1.80 m', action: { type: 'proj/set-height', payload: { h: 1.80 } } },
    { label: '初速度 v0=0.5 m/s', action: { type: 'proj/set-v0', payload: { v0: 0.5 } } },
    { label: '初速度 v0=1.0 m/s', action: { type: 'proj/set-v0', payload: { v0: 1.0 } } },
    { label: '初速度 v0=1.5 m/s', action: { type: 'proj/set-v0', payload: { v0: 1.5 } } },
    { label: '初速度 v0=2.0 m/s', action: { type: 'proj/set-v0', payload: { v0: 2.0 } } },
    { label: '对照：同时释放自由落体球', action: { type: 'proj/set-compare', payload: { mode: 'freefall' } } },
    { label: '对照：只研究平抛', action: { type: 'proj/set-compare', payload: { mode: 'none' } } }
  ]);
  var circ = mountOne('wl-circ-host', Circ, [
    { label: '质量 m=0.05 kg', action: { type: 'circ/set-mass', payload: { m: 0.05 } } },
    { label: '质量 m=0.10 kg', action: { type: 'circ/set-mass', payload: { m: 0.10 } } },
    { label: '质量 m=0.20 kg', action: { type: 'circ/set-mass', payload: { m: 0.20 } } },
    { label: '半径 r=0.10 m', action: { type: 'circ/set-radius', payload: { r: 0.10 } } },
    { label: '半径 r=0.20 m', action: { type: 'circ/set-radius', payload: { r: 0.20 } } },
    { label: '半径 r=0.30 m', action: { type: 'circ/set-radius', payload: { r: 0.30 } } },
    { label: '角速度 ω=2 rad/s', action: { type: 'circ/set-omega', payload: { omega: 2 } } },
    { label: '角速度 ω=4 rad/s', action: { type: 'circ/set-omega', payload: { omega: 4 } } },
    { label: '角速度 ω=6 rad/s', action: { type: 'circ/set-omega', payload: { omega: 6 } } },
    { label: '研究关系：F∝ω²', action: { type: 'circ/set-focus', payload: { focus: 'omega-squared' } } },
    { label: '研究关系：F∝r', action: { type: 'circ/set-focus', payload: { focus: 'radius-linear' } } },
    { label: '研究关系：F∝m', action: { type: 'circ/set-focus', payload: { focus: 'mass-linear' } } }
  ]);
  var energy = mountOne('wl-energy-host', Mech, [
    { label: '质量 m=0.10 kg', action: { type: 'mech/set-mass', payload: { m: 0.10 } } },
    { label: '质量 m=0.20 kg', action: { type: 'mech/set-mass', payload: { m: 0.20 } } },
    { label: '质量 m=0.50 kg', action: { type: 'mech/set-mass', payload: { m: 0.50 } } },
    { label: '高度 h=0.10 m', action: { type: 'mech/set-height', payload: { h: 0.10 } } },
    { label: '高度 h=0.20 m', action: { type: 'mech/set-height', payload: { h: 0.20 } } },
    { label: '高度 h=0.30 m', action: { type: 'mech/set-height', payload: { h: 0.30 } } },
    { label: '高度 h=0.40 m', action: { type: 'mech/set-height', payload: { h: 0.40 } } },
    { label: '高度 h=0.50 m', action: { type: 'mech/set-height', payload: { h: 0.50 } } },
    { label: '阻力损失 0%（理想）', action: { type: 'mech/set-drag', payload: { drag: 0 } } },
    { label: '阻力损失 2%（正常误差）', action: { type: 'mech/set-drag', payload: { drag: 0.02 } } },
    { label: '阻力损失 10%（异常偏大）', action: { type: 'mech/set-drag', payload: { drag: 0.10 } } }
  ]);

  window.WlMechanicsB4 = {
    proj: proj, circ: circ, energy: energy,
    kernel: function (key) { return key === 'circ' ? (circ && circ.kernel) : key === 'energy' ? (energy && energy.kernel) : (proj && proj.kernel); },
    refresh: function () { if (proj) proj.panel.refresh(); if (circ) circ.panel.refresh(); if (energy) energy.panel.refresh(); }
  };
})();