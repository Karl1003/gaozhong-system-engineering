/* slices/chem-titration-app.js — 化学中和滴定切片的页面接线（仅浏览器）
 * 职责：把内核会话接到 化学演示.html 的滴定演示上。演示仍是画布与操作入口；本文件把演示的稳定状态同步进会话，
 *       并把会话状态投影回演示（刷新恢复时）。待测浓度来自演示会话，通过 runner.configure 注入，不写入持久化状态。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, S = window.LabSlices && window.LabSlices.chemTitration, Demo = window.ChemTitration;
  var host = document.getElementById('chem-titration');
  if (!host || !K || !KP || !S || !Demo || typeof Demo.applyState !== 'function') return;
  function demoConcentration() {
    var raw = null;
    try { raw = JSON.parse(sessionStorage.getItem('lab-titration-session') || 'null'); } catch (e) { raw = null; }
    var src = (window.LabTitrationSession && Number(window.LabTitrationSession.cNaOH) > 0) ? window.LabTitrationSession : raw;
    return src && Number(src.cNaOH) > 0 ? Number(src.cNaOH) : 0.1040;
  }
  S.runner.configure({ cNaOH: demoConcentration() });
  var store = KP.createStore(window.localStorage, KP.storageKey(S.definition));
  var kernel = K.mount(S, { store: store });
  var session = kernel.restore() || kernel.reset();
  function project() { Demo.applyState({ V: session.state.V, started: session.state.started, finished: session.state.finished }); }
  function add(dV) { return function () { return kernel.dispatch({ type: 'titration/add', payload: { dV: dV } }); }; }
  var panel = window.LabKernelPanel.mount(host, kernel, S, {
    controls: [
      { label: '开始滴定·记录初读数', onClick: function () { return kernel.dispatch({ type: 'titration/start' }); } },
      { label: '滴加 5.00 mL', onClick: add(5) }, { label: '滴加 1.00 mL', onClick: add(1) },
      { label: '加半滴 0.02 mL', onClick: add(0.02) }, { label: '判定终点·计算浓度', onClick: function () { return kernel.dispatch({ type: 'titration/finish' }); } }
    ],
    after: project,
    onComplete: function () { window.LabKernelPanel.postToHost(kernel, panel.message); }
  });
  /* 演示自带按钮：操作后把演示的稳定状态同步进同一会话（演示与面板共享一份真值） */
  function syncFromDemo() {
    try { var d = Demo.state(); kernel.dispatch({ type: 'titration/sync', payload: { V: d.V, started: d.started, finished: d.finished } }); kernel.save(); }
    catch (e) { panel.message(e.message, true); }
    panel.refresh();
  }
  ['titStart', 'titDrop5', 'titDrop1', 'titDropHalf', 'titFinish', 'titReset'].forEach(function (id) {
    var b = document.getElementById(id); if (b) b.addEventListener('click', function () { setTimeout(syncFromDemo, 0); });
  });
  project(); kernel.save(); panel.refresh();
  window.ChemTitrationSlice = { kernel: function () { return kernel; }, session: function () { return session; }, refresh: panel.refresh };
})();
