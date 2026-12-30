/* module: modules.index | 视图清单由 contracts/module-contract.json 生成，经 src/view-registry.js 提供，不手写清单 */
(function (WB) {
  'use strict';
  WB.modules = WB.modules || {};
  var views = (WB.ARCH && Array.isArray(WB.ARCH.views)) ? WB.ARCH.views : [];
  WB.modules.index = views.map(function (v) {
    return { id: v.id, title: v.title, route: v.route, kind: v.kind || 'view', styleSlot: v.styleSlot, version: v.version };
  });
})(window.WB = window.WB || {});