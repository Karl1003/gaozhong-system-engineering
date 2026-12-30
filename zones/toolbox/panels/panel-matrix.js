/* 巧传成范面板片段：matrix（U-99 自 index.html 拆出，DOM 与 aria 原样保留） */
(function () {
  var slot = document.querySelector('[data-panel-slot="matrix"]');
  if (!slot) return;
  var tpl = document.createElement('template');
  tpl.innerHTML = "<section class=\"panel\" id=\"panel-matrix\" role=\"tabpanel\" aria-label=\"权衡矩阵\">\n    <div class=\"card\">\n      <div class=\"card-head\">\n        <div>\n          <h2>权衡矩阵</h2>\n          <p class=\"muted\">给准则加权、给方案打分，自动算加权得分与排名。</p>\n        </div>\n        <span class=\"pill\" id=\"matrixBadge\">1–5 分</span>\n      </div>\n\n      <div class=\"tool-actions\">\n        <button class=\"btn ghost\" id=\"matrixAddOption\" type=\"button\">添加方案</button>\n        <button class=\"btn ghost\" id=\"matrixAddCriteria\" type=\"button\">添加准则</button>\n        <button class=\"btn ghost\" id=\"matrixSample\" type=\"button\">填入示例</button>\n        <button class=\"btn ghost\" id=\"matrixClear\" type=\"button\">清空</button>\n      </div>\n\n      <div class=\"table-wrap\">\n        <table class=\"matrix\" id=\"matrixTable\"></table>\n      </div>\n      <p class=\"matrix-scroll-hint muted small\">窄屏可左右滑动表格，查看全部准则与总分。</p>\n\n      <div class=\"rank-list\" id=\"matrixRank\"></div>\n      <p class=\"muted small\">权重任意正数，自动归一；得分 1–5 或 0–10。</p>\n    </div>\n  </section>";
  slot.parentNode.replaceChild(tpl.content.firstElementChild, slot);
})();
