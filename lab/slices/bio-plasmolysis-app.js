/* slices/bio-plasmolysis-app.js — 生物质壁分离切片的页面接线（仅浏览器）
 * 职责：把内核会话接到 生物演示.html 的质壁分离演示上。动画与画布由演示负责；动画稳定后把状态同步进会话；
 *       刷新恢复时把会话状态投影回演示。面板上的操作按钮直接触发演示按钮，不复制演示的操作逻辑。
 */
(function () {
  'use strict';
  var K = window.LabKernel, KP = window.LabKernelPersistence, S = window.LabSlices && window.LabSlices.bioPlasmolysis, Demo = window.BioPlasmolysis;
  var host = document.getElementById('bio-plasmolysis');
  if (!host || !K || !KP || !S || !Demo || typeof Demo.applyState !== 'function') return;
  var store = KP.createStore(window.localStorage, KP.storageKey(S.definition));
  var kernel = K.mount(S, { store: store });
  var session = kernel.restore() || kernel.reset();
  function project() { var st = session.state; Demo.applyState({ p: st.p, medium: st.medium, conc: st.conc, dead: st.dead, recovered: st.recovered }); }
  function clickDemo(id) { return function () { var b = document.getElementById(id); if (b && !b.disabled) b.click(); }; }
  var panel = window.LabKernelPanel.mount(host, kernel, S, {
    controls: [
      { label: '用 0.3 g·mL⁻¹ 蔗糖', onClick: clickDemo('plasConcStd') }, { label: '用 0.5 g·mL⁻¹ 蔗糖', onClick: clickDemo('plasConcHigh') },
      { label: '引流加蔗糖', onClick: clickDemo('plasSucrose') }, { label: '引流加清水', onClick: clickDemo('plasWater') }
    ],
    onReset: project,
    onComplete: function () { window.LabKernelPanel.postToHost(kernel, panel.message); }
  });
  var timer = 0, waits = 0;
  function syncWhenSettled(flowDir) {
    if (timer) clearTimeout(timer);
    var d = Demo.state();
    /* 净流向只在动画期间可见：点击时记下方向，稳定后再随状态一起同步（稳定后演示本身回到 dir=0） */
    if (d.animating && d.dir) flowDir = d.dir;
    /* 视图隐藏时演示动画会暂停；等待上限 30 s，超时提示而不无限轮询 */
    if (d.animating && waits++ < 200) { timer = setTimeout(function () { syncWhenSettled(flowDir); }, 150); return; }
    waits = 0;
    if (d.animating) { panel.message('动画尚未稳定（视图可能被隐藏），稳定后再记录。', true); return; }
    try {
      kernel.dispatch({ type: 'plasmolysis/sync', payload: { p: d.p, medium: d.medium, conc: d.conc, dead: d.dead, recovered: d.recovered, dir: flowDir || 0, animating: false } });
      kernel.save();
    } catch (e) { panel.message(e.message, true); }
    panel.refresh();
  }
  /* 切回本视图时演示会恢复动画：恢复后重新等待稳定并同步 */
  var demoOnShow = Demo.onShow;
  Demo.onShow = function () { if (typeof demoOnShow === 'function') demoOnShow(); syncWhenSettled(0); };
  ['plasSucrose', 'plasWater', 'plasConcStd', 'plasConcHigh', 'plasReset'].forEach(function (id) {
    var b = document.getElementById(id); if (b) b.addEventListener('click', function () { var first = Demo.state(); setTimeout(function () { syncWhenSettled(first.animating ? first.dir : 0); }, 0); });
  });
  project(); kernel.save(); panel.refresh();
  window.BioPlasmolysisSlice = { kernel: function () { return kernel; }, session: function () { return session; }, refresh: panel.refresh };
})();
