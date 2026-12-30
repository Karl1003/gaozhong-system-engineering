/* slices/wl-mechanics-b5-app.js — 力学·运动学第五批切片（WL-16 验证动量守恒 / WL-17 用单摆测 g）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为两个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-momentum-host / #wl-pendulum-host。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Mom = LS.wlMomentumConservation, Pend = LS.wlPendulumG;
  if (!K || !KP || !P || !Mom || !Pend) return;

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

  var momentum = mountOne('wl-momentum-host', Mom, [
    { label: '滑块 A 质量 m1=0.20 kg', action: { type: 'momentum/set-m1', payload: { m1: 0.20 } } },
    { label: '滑块 A 质量 m1=0.30 kg', action: { type: 'momentum/set-m1', payload: { m1: 0.30 } } },
    { label: '滑块 A 质量 m1=0.40 kg', action: { type: 'momentum/set-m1', payload: { m1: 0.40 } } },
    { label: '滑块 B 质量 m2=0.10 kg', action: { type: 'momentum/set-m2', payload: { m2: 0.10 } } },
    { label: '滑块 B 质量 m2=0.20 kg', action: { type: 'momentum/set-m2', payload: { m2: 0.20 } } },
    { label: '滑块 B 质量 m2=0.40 kg', action: { type: 'momentum/set-m2', payload: { m2: 0.40 } } },
    { label: '碰前速度 v1=0.40 m/s', action: { type: 'momentum/set-v1', payload: { v1: 0.40 } } },
    { label: '碰前速度 v1=0.60 m/s', action: { type: 'momentum/set-v1', payload: { v1: 0.60 } } },
    { label: '碰前速度 v1=0.80 m/s', action: { type: 'momentum/set-v1', payload: { v1: 0.80 } } },
    { label: '碰撞类型：碰后粘合', action: { type: 'momentum/set-mode', payload: { mode: 'stick' } } },
    { label: '碰撞类型：弹性碰撞', action: { type: 'momentum/set-mode', payload: { mode: 'elastic' } } },
    { label: '阻力损失 0%（理想）', action: { type: 'momentum/set-loss', payload: { loss: 0 } } },
    { label: '阻力损失 3%（正常误差）', action: { type: 'momentum/set-loss', payload: { loss: 0.03 } } },
    { label: '阻力损失 10%（异常偏大）', action: { type: 'momentum/set-loss', payload: { loss: 0.10 } } }
  ]);
  var pendulum = mountOne('wl-pendulum-host', Pend, [
    { label: '摆长 L=0.50 m', action: { type: 'pendulum/set-length', payload: { L: 0.50 } } },
    { label: '摆长 L=0.80 m', action: { type: 'pendulum/set-length', payload: { L: 0.80 } } },
    { label: '摆长 L=1.00 m', action: { type: 'pendulum/set-length', payload: { L: 1.00 } } },
    { label: '全振动次数 n=20', action: { type: 'pendulum/set-count', payload: { n: 20 } } },
    { label: '全振动次数 n=30', action: { type: 'pendulum/set-count', payload: { n: 30 } } },
    { label: '全振动次数 n=40', action: { type: 'pendulum/set-count', payload: { n: 40 } } },
    { label: '计时误差 0%（理想）', action: { type: 'pendulum/set-error', payload: { err: 0 } } },
    { label: '计时误差 2%（正常误差）', action: { type: 'pendulum/set-error', payload: { err: 0.02 } } },
    { label: '计时误差 10%（异常偏大）', action: { type: 'pendulum/set-error', payload: { err: 0.10 } } }
  ]);

  window.WlMechanicsB5 = {
    momentum: momentum, pendulum: pendulum,
    kernel: function (key) { return key === 'pendulum' ? (pendulum && pendulum.kernel) : (momentum && momentum.kernel); },
    refresh: function () { if (momentum) momentum.panel.refresh(); if (pendulum) pendulum.panel.refresh(); }
  };
})();
