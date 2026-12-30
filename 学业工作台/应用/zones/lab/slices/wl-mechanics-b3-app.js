/* slices/wl-mechanics-b3-app.js — 力学·运动学第三批切片（WL-06 力的合成 / WL-07 牛顿第二定律 / WL-08 超重与失重）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为三个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-force-host / #wl-newton-host / #wl-overweight-host。
 * 会话操作按钮由本文件注入，实验数值全部由切片 runner 计算，本文件不保存任何读数。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Force = LS.wlForceComposition, Newton = LS.wlNewtonSecond, Over = LS.wlOverweight;
  if (!K || !KP || !P || !Force || !Newton || !Over) return;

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

  var force = mountOne('wl-force-host', Force, [
    { label: '夹角 0°（同向）', action: { type: 'force/set-theta', payload: { theta: 0 } } },
    { label: '夹角 30°', action: { type: 'force/set-theta', payload: { theta: 30 } } },
    { label: '夹角 60°', action: { type: 'force/set-theta', payload: { theta: 60 } } },
    { label: '夹角 90°（勾股 3-4-5）', action: { type: 'force/set-theta', payload: { theta: 90 } } },
    { label: '夹角 120°', action: { type: 'force/set-theta', payload: { theta: 120 } } },
    { label: '夹角 180°（反向）', action: { type: 'force/set-theta', payload: { theta: 180 } } }
  ]);
  var newton = mountOne('wl-newton-host', Newton, [
    { label: '拉力 F=0.4 N', action: { type: 'newton/set-force', payload: { F: 0.4 } } },
    { label: '拉力 F=0.8 N', action: { type: 'newton/set-force', payload: { F: 0.8 } } },
    { label: '拉力 F=1.2 N', action: { type: 'newton/set-force', payload: { F: 1.2 } } },
    { label: '拉力 F=0（对照）', action: { type: 'newton/set-force', payload: { F: 0 } } },
    { label: '质量 m=0.5 kg', action: { type: 'newton/set-mass', payload: { m: 0.5 } } },
    { label: '质量 m=1.0 kg', action: { type: 'newton/set-mass', payload: { m: 1.0 } } },
    { label: '质量 m=2.0 kg', action: { type: 'newton/set-mass', payload: { m: 2.0 } } }
  ]);
  var over = mountOne('wl-overweight-host', Over, [
    { label: '静止/匀速', action: { type: 'elevator/set-mode', payload: { mode: 'rest' } } },
    { label: '向上加速（超重）', action: { type: 'elevator/set-mode', payload: { mode: 'up-accel' } } },
    { label: '向下加速（失重）', action: { type: 'elevator/set-mode', payload: { mode: 'down-accel' } } },
    { label: 'a=0 m/s²', action: { type: 'elevator/set-a', payload: { a: 0 } } },
    { label: 'a=2 m/s²', action: { type: 'elevator/set-a', payload: { a: 2 } } },
    { label: 'a=4 m/s²', action: { type: 'elevator/set-a', payload: { a: 4 } } }
  ]);

  window.WlMechanicsB3 = {
    force: force, newton: newton, over: over,
    kernel: function (key) { return key === 'newton' ? (newton && newton.kernel) : key === 'over' ? (over && over.kernel) : (force && force.kernel); },
    refresh: function () { if (force) force.panel.refresh(); if (newton) newton.panel.refresh(); if (over) over.panel.refresh(); }
  };
})();