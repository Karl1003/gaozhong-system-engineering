/* 巧传成范面板片段：guide（U-99 自 index.html 拆出，DOM 与 aria 原样保留） */
(function () {
  var slot = document.querySelector('[data-panel-slot="guide"]');
  if (!slot) return;
  var tpl = document.createElement('template');
  tpl.innerHTML = "<section class=\"panel active\" id=\"panel-guide\" role=\"tabpanel\" aria-label=\"使用说明\">\n    <div class=\"card guide-card\">\n      <div class=\"card-head\">\n        <div>\n          <h2>使用说明</h2>\n          <p class=\"muted\">先按任务找最短路径；需要时再查面板细节。</p>\n        </div>\n        <span class=\"pill\" id=\"guideUpdated\">—</span>\n      </div>\n      <div id=\"guideContent\" class=\"guide-content\"></div>\n    </div>\n  </section>";
  slot.parentNode.replaceChild(tpl.content.firstElementChild, slot);
})();
