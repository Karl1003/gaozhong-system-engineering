(function () {
  'use strict';

  function openFunctions() {
    if (window.WB && window.WB.connect && typeof window.WB.connect.open === 'function') {
      window.WB.connect.open();
      return;
    }
    if (typeof openDrawer === 'function') {
      openDrawer('<button type="button" class="close" data-action="close-drawer">关闭</button><div class="fn-catalog"><div class="kicker">全部功能</div><h2>功能目录尚未就绪</h2><p class="footnote">请刷新页面后重试。</p></div>');
    }
  }

  const btn = document.getElementById('funcBtn');
  if (btn) btn.addEventListener('click', openFunctions);
  (window.WB = window.WB || {}).openFuncCatalog = openFunctions;
})();