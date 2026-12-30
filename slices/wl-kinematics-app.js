/* slices/wl-kinematics-app.js — 力学·运动学第一批切片（WL-01 纸带测速度 / WL-02 小车速度随时间变化 / WL-03 自由落体测 g）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为三个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-tape-host / #wl-cart-host / #wl-fall-host。
 * 会话操作按钮由本文件注入（选段/选计数间隔/选点/频率），实验数值全部由切片 runner 计算，本文件不保存任何读数。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Tape = LS.wlTapeSpeed, Cart = LS.wlCartAcceleration, Fall = LS.wlFreeFall;
  if (!K || !KP || !P || !Tape || !Cart || !Fall) return;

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

  var tape = mountOne('wl-tape-host', Tape, [
    { label: '拉纸带（50 Hz）', action: { type: 'tape/pull' } },
    { label: '选段 2→6 · 点 4（中点）', action: { type: 'tape/set-segment', payload: { from: 2, to: 6, point: 4 } } },
    { label: '选段 2→8 · 点 4（非中点）', action: { type: 'tape/set-segment', payload: { from: 2, to: 8, point: 4 } } }
  ]);
  var cart = mountOne('wl-cart-host', Cart, [
    { label: '拉纸带（50 Hz）', action: { type: 'tape/pull' } },
    { label: '计数间隔 n=5（0.10 s）', action: { type: 'tape/set-count-interval', payload: { n: 5 } } },
    { label: '计数间隔 n=2（0.04 s）', action: { type: 'tape/set-count-interval', payload: { n: 2 } } },
    { label: '计数间隔 n=1（0.02 s）', action: { type: 'tape/set-count-interval', payload: { n: 1 } } }
  ]);
  var fall = mountOne('wl-fall-host', Fall, [
    { label: '释放纸带（50 Hz，打 15 个点）', action: { type: 'fall/drop' } },
    { label: '选点 k=6', action: { type: 'fall/set-point', payload: { k: 6 } } },
    { label: '选点 k=4', action: { type: 'fall/set-point', payload: { k: 4 } } },
    { label: '电源频率 50 Hz（正确）', action: { type: 'fall/set-frequency', payload: { hz: 50 } } },
    { label: '电源频率 60 Hz（误设）', action: { type: 'fall/set-frequency', payload: { hz: 60 } } }
  ]);

  window.WlKinematicsSlice = {
    tape: tape, cart: cart, fall: fall,
    kernel: function (key) { return key === 'cart' ? (cart && cart.kernel) : key === 'fall' ? (fall && fall.kernel) : (tape && tape.kernel); },
    refresh: function () { if (tape) tape.panel.refresh(); if (cart) cart.panel.refresh(); if (fall) fall.panel.refresh(); }
  };
})();