/* slices/wl-electro-b6-app.js — 电学第六批切片（WL-12 电容器与电容 / WL-13 导体电阻率测量 / WL-14 多用电表 / WL-15 电池电动势与内阻）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为四个切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-capacitor-host / #wl-resistivity-host / #wl-multimeter-host / #wl-emf-host。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Cap = LS.wlCapacitor, Res = LS.wlResistivity, Met = LS.wlMultimeter, Emf = LS.wlEmfInternal;
  if (!K || !KP || !P || !Cap || !Res || !Met || !Emf) return;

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

  var capacitor = mountOne('wl-capacitor-host', Cap, [
    { label: '正对面积 S=0.005 m²', action: { type: 'cap/set-area', payload: { S: 0.005 } } },
    { label: '正对面积 S=0.01 m²', action: { type: 'cap/set-area', payload: { S: 0.01 } } },
    { label: '正对面积 S=0.02 m²', action: { type: 'cap/set-area', payload: { S: 0.02 } } },
    { label: '板间距 d=1 mm', action: { type: 'cap/set-distance', payload: { d: 0.001 } } },
    { label: '板间距 d=2 mm', action: { type: 'cap/set-distance', payload: { d: 0.002 } } },
    { label: '板间距 d=4 mm', action: { type: 'cap/set-distance', payload: { d: 0.004 } } },
    { label: '电介质：空气（εr=1）', action: { type: 'cap/set-dielectric', payload: { diel: 'air' } } },
    { label: '电介质：玻璃（εr=4）', action: { type: 'cap/set-dielectric', payload: { diel: 'glass' } } },
    { label: '电介质：云母（εr=6）', action: { type: 'cap/set-dielectric', payload: { diel: 'mica' } } },
    { label: '电压 U=10 V', action: { type: 'cap/set-voltage', payload: { U: 10 } } },
    { label: '电压 U=20 V', action: { type: 'cap/set-voltage', payload: { U: 20 } } },
    { label: '电压 U=50 V', action: { type: 'cap/set-voltage', payload: { U: 50 } } }
  ]);
  var resistivity = mountOne('wl-resistivity-host', Res, [
    { label: '材料：镍铬合金', action: { type: 'wire/set-material', payload: { mat: 'nichrome' } } },
    { label: '材料：康铜', action: { type: 'wire/set-material', payload: { mat: 'constantan' } } },
    { label: '材料：锰铜', action: { type: 'wire/set-material', payload: { mat: 'manganin' } } },
    { label: '长度 L=0.20 m', action: { type: 'wire/set-length', payload: { L: 0.20 } } },
    { label: '长度 L=0.40 m', action: { type: 'wire/set-length', payload: { L: 0.40 } } },
    { label: '长度 L=0.60 m', action: { type: 'wire/set-length', payload: { L: 0.60 } } },
    { label: '直径 d=0.20 mm', action: { type: 'wire/set-diameter', payload: { d: 0.20 } } },
    { label: '直径 d=0.30 mm', action: { type: 'wire/set-diameter', payload: { d: 0.30 } } },
    { label: '直径 d=0.40 mm', action: { type: 'wire/set-diameter', payload: { d: 0.40 } } },
    { label: '直径 d=0.60 mm', action: { type: 'wire/set-diameter', payload: { d: 0.60 } } },
    { label: '测量误差 0%（理想）', action: { type: 'wire/set-error', payload: { err: 0 } } },
    { label: '测量误差 2%（正常误差）', action: { type: 'wire/set-error', payload: { err: 0.02 } } },
    { label: '测量误差 10%（异常偏大）', action: { type: 'wire/set-error', payload: { err: 0.10 } } }
  ]);
  var multimeter = mountOne('wl-multimeter-host', Met, [
    { label: '倍率 ×1', action: { type: 'meter/set-range', payload: { range: 'x1' } } },
    { label: '倍率 ×10', action: { type: 'meter/set-range', payload: { range: 'x10' } } },
    { label: '倍率 ×100', action: { type: 'meter/set-range', payload: { range: 'x100' } } },
    { label: '待测电阻 15 Ω', action: { type: 'meter/set-rx', payload: { Rx: 15 } } },
    { label: '待测电阻 50 Ω', action: { type: 'meter/set-rx', payload: { Rx: 50 } } },
    { label: '待测电阻 150 Ω', action: { type: 'meter/set-rx', payload: { Rx: 150 } } },
    { label: '待测电阻 500 Ω', action: { type: 'meter/set-rx', payload: { Rx: 500 } } },
    { label: '待测电阻 1500 Ω', action: { type: 'meter/set-rx', payload: { Rx: 1500 } } },
    { label: '待测电阻 5000 Ω', action: { type: 'meter/set-rx', payload: { Rx: 5000 } } },
    { label: '待测电阻 15000 Ω', action: { type: 'meter/set-rx', payload: { Rx: 15000 } } },
    { label: '短接红黑表笔调零', action: { type: 'meter/zero' } }
  ]);
  var emf = mountOne('wl-emf-host', Emf, [
    { label: '内阻 r=0.5 Ω', action: { type: 'emf/set-r', payload: { r: 0.5 } } },
    { label: '内阻 r=1.0 Ω', action: { type: 'emf/set-r', payload: { r: 1.0 } } },
    { label: '内阻 r=2.0 Ω', action: { type: 'emf/set-r', payload: { r: 2.0 } } },
    { label: '外电阻 R=1.0 Ω', action: { type: 'emf/set-load', payload: { R: 1.0 } } },
    { label: '外电阻 R=2.0 Ω', action: { type: 'emf/set-load', payload: { R: 2.0 } } },
    { label: '外电阻 R=5.0 Ω', action: { type: 'emf/set-load', payload: { R: 5.0 } } },
    { label: '外电阻 R=10.0 Ω', action: { type: 'emf/set-load', payload: { R: 10.0 } } },
    { label: '电压表误差 0%（理想）', action: { type: 'emf/set-error', payload: { err: 0 } } },
    { label: '电压表误差 3%（正常误差）', action: { type: 'emf/set-error', payload: { err: 0.03 } } },
    { label: '电压表误差 12%（异常偏大）', action: { type: 'emf/set-error', payload: { err: 0.12 } } }
  ]);

  window.WlElectroB6 = {
    capacitor: capacitor, resistivity: resistivity, multimeter: multimeter, emf: emf,
    kernel: function (key) {
      var m = { capacitor: capacitor, resistivity: resistivity, multimeter: multimeter, emf: emf }[key];
      return m && m.kernel;
    },
    refresh: function () {
      if (capacitor) capacitor.panel.refresh();
      if (resistivity) resistivity.panel.refresh();
      if (multimeter) multimeter.panel.refresh();
      if (emf) emf.panel.refresh();
    }
  };
})();
