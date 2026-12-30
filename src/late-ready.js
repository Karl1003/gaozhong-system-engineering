(function(){
  if (window.__wbLateReady) return;
  window.__wbLateReady = true;
  var d = window.WB && WB.router ? WB.router.resolve(location.hash) : null;
  if (d && typeof applyRoute === 'function') applyRoute(d);
  if (typeof render === 'function') render();
  try { if (window.WB && WB.assistantBridge) WB.assistantBridge.install(); } catch (e) {}
})();
