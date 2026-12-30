/* slices/wl-thermal-b8-app.js — 热学与传感第八批切片（WL-22 传感器与自动控制 / WL-24 气体定律与 p–V 图）在 物理演示.html 的挂载（仅浏览器）
 * 职责：为两条切片各建一个内核会话（独立存储键），用通用面板挂到 #wl-sensor-host / #wl-gas-host。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, P = window.LabKernelPanel, LS = window.LabSlices || {};
  var Sen = LS.wlSensorControl, Gas = LS.wlGasLaw;
  if (!K || !KP || !P || !Sen || !Gas) return;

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

  var sensor = mountOne('wl-sensor-host', Sen, [
    { label: '传感器：NTC 热敏电阻（温度升高 R 减小）', action: { type: 'sensor/set-sensor', payload: { sensor: 'ntc' } } },
    { label: '传感器：光敏电阻（光照增强 R 减小）', action: { type: 'sensor/set-sensor', payload: { sensor: 'ldr' } } },
    { label: 'NTC 温度 20 °C', action: { type: 'sensor/set-level', payload: { level: 20 } } },
    { label: 'NTC 温度 30 °C', action: { type: 'sensor/set-level', payload: { level: 30 } } },
    { label: 'NTC 温度 40 °C', action: { type: 'sensor/set-level', payload: { level: 40 } } },
    { label: 'NTC 温度 50 °C', action: { type: 'sensor/set-level', payload: { level: 50 } } },
    { label: 'NTC 温度 60 °C', action: { type: 'sensor/set-level', payload: { level: 60 } } },
    { label: 'NTC 温度 70 °C', action: { type: 'sensor/set-level', payload: { level: 70 } } },
    { label: 'NTC 温度 80 °C', action: { type: 'sensor/set-level', payload: { level: 80 } } },
    { label: '光照 5 lx', action: { type: 'sensor/set-level', payload: { level: 5 } } },
    { label: '光照 20 lx', action: { type: 'sensor/set-level', payload: { level: 20 } } },
    { label: '光照 50 lx', action: { type: 'sensor/set-level', payload: { level: 50 } } },
    { label: '光照 100 lx', action: { type: 'sensor/set-level', payload: { level: 100 } } },
    { label: '光照 200 lx', action: { type: 'sensor/set-level', payload: { level: 200 } } },
    { label: '光照 500 lx', action: { type: 'sensor/set-level', payload: { level: 500 } } },
    { label: '电位器 Rp=2.0 kΩ（2000 Ω）', action: { type: 'sensor/set-rp', payload: { rp: 2000 } } },
    { label: '电位器 Rp=3.0 kΩ（3000 Ω）', action: { type: 'sensor/set-rp', payload: { rp: 3000 } } },
    { label: '电位器 Rp=5.0 kΩ（5000 Ω）', action: { type: 'sensor/set-rp', payload: { rp: 5000 } } },
    { label: '电位器 Rp=10.0 kΩ（10000 Ω）', action: { type: 'sensor/set-rp', payload: { rp: 10000 } } }
  ]);
  var gas = mountOne('wl-gas-host', Gas, [
    { label: '温度 T=20 °C', action: { type: 'gas/set-temp', payload: { T: 20 } } },
    { label: '温度 T=40 °C', action: { type: 'gas/set-temp', payload: { T: 40 } } },
    { label: '温度 T=60 °C', action: { type: 'gas/set-temp', payload: { T: 60 } } },
    { label: '体积 V=3.0 mL', action: { type: 'gas/set-volume', payload: { V: 3 } } },
    { label: '体积 V=4.0 mL', action: { type: 'gas/set-volume', payload: { V: 4 } } },
    { label: '体积 V=5.0 mL', action: { type: 'gas/set-volume', payload: { V: 5 } } },
    { label: '体积 V=6.0 mL', action: { type: 'gas/set-volume', payload: { V: 6 } } },
    { label: '体积 V=8.0 mL', action: { type: 'gas/set-volume', payload: { V: 8 } } },
    { label: '体积 V=10.0 mL', action: { type: 'gas/set-volume', payload: { V: 10 } } },
    { label: '读数偏差 0%（理想）', action: { type: 'gas/set-error', payload: { err: 0 } } },
    { label: '读数偏差 3%（正常误差）', action: { type: 'gas/set-error', payload: { err: 0.03 } } },
    { label: '读数偏差 12%（偏差过大）', action: { type: 'gas/set-error', payload: { err: 0.12 } } }
  ]);

  window.WlThermalB8 = {
    sensor: sensor, gas: gas,
    kernel: function (key) {
      var m = { sensor: sensor, gas: gas }[key];
      return m && m.kernel;
    },
    refresh: function () {
      if (sensor) sensor.panel.refresh();
      if (gas) gas.panel.refresh();
    }
  };
})();
