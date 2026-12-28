/* 记录页（view 模块）：只读组合根 records，不依赖任何器材内部状态 */
(function (root) {
  'use strict';
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function render(state, opts) {
    opts = opts || {};
    var recs = opts.records || [];
    var rows = recs.length
      ? recs.map(function (r, i) { return '<li data-rec="' + i + '">' + esc(r.sectionId || '无来源节') + ' · ' + esc(r.targetId || '') + ' · g测=' + (r.row ? Number(r.row.gMeas).toFixed(2) : '—') + '</li>'; }).join('')
      : '<li class="note">暂无记录</li>';
    return '<div class="mod-notebook" data-mod-view="notebook"><h3>记录页</h3><ol>' + rows + '</ol></div>';
  }
  var api = { render: render };
  root.NotebookView = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
