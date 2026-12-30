/* slices/wl-mechanics-b2-app.js — 力学·第二批切片（WL-04 弹簧弹力与形变量·胡克定律 / WL-05 滑动摩擦力）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为两个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-spring-host / #wl-friction-host。
 * 会话操作按钮由本文件注入（安装校零/挂钩码/换接触面/改正压力/拉动方式），实验数值全部由切片 runner 计算，本文件不保存任何读数。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Spring = LS.wlSpringHooke, Friction = LS.wlFriction;
  if (!K || !KP || !P || !Spring || !Friction) return;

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

  var spring = mountOne('wl-spring-host', Spring, [
    { label: '安装弹簧并记下原长（校零）', action: { type: 'spring/setup' } },
    { label: '挂 2 个钩码（F=1.0 N）', action: { type: 'spring/set-weight', payload: { n: 2 } } },
    { label: '挂 3 个钩码（F=1.5 N）', action: { type: 'spring/set-weight', payload: { n: 3 } } },
    { label: '挂 6 个钩码（F=3.0 N，超弹性限度）', action: { type: 'spring/set-weight', payload: { n: 6 } } }
  ]);
  var friction = mountOne('wl-friction-host', Friction, [
    { label: '放上木块并校零弹簧测力计', action: { type: 'friction/place' } },
    { label: '接触面：木板（μ=0.40）', action: { type: 'friction/set-surface', payload: { surface: 'wood' } } },
    { label: '接触面：玻璃（μ=0.25）', action: { type: 'friction/set-surface', payload: { surface: 'glass' } } },
    { label: '接触面：毛巾（μ=0.60）', action: { type: 'friction/set-surface', payload: { surface: 'towel' } } },
    { label: '砝码 n=2（N=1.0 N）', action: { type: 'friction/set-normal', payload: { n: 2 } } },
    { label: '砝码 n=4（N=2.0 N）', action: { type: 'friction/set-normal', payload: { n: 4 } } },
    { label: '拉动方式：匀速直线（T=f）', action: { type: 'friction/set-pull', payload: { pull: 'uniform' } } },
    { label: '拉动方式：加速（示数偏大）', action: { type: 'friction/set-pull', payload: { pull: 'accelerating' } } }
  ]);

  window.WlMechanicsB2 = {
    spring: spring, friction: friction,
    kernel: function (key) { return key === 'friction' ? (friction && friction.kernel) : (spring && spring.kernel); },
    refresh: function () { if (spring) spring.panel.refresh(); if (friction) friction.panel.refresh(); }
  };
})();