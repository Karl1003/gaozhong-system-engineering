(function () {
  'use strict';
  var mounted = {};
  var KEYS = { chem: ['cr', 'cc'], bio: ['enz'] };
  function mount(kind) {
    if (mounted[kind]) return;
    var box = document.getElementById(kind + '-planar');
    if (!box || !window.PlanarCsvPanel) return;
    var grid = box.querySelector('[data-planar-grid]');
    if (!grid) return;
    mounted[kind] = KEYS[kind].map(function (k) { return window.PlanarCsvPanel.mountCard(grid, k); });
  }
  function show(kind) {
    var box = document.getElementById(kind + '-planar');
    if (!box) return;
    mount(kind);
    (mounted[kind] || []).forEach(function (c) { try { c.redraw(); } catch (e) {} });
  }
  window.LabPlanarHost = {
    show: show,
    onShow: function () { show(document.getElementById('bio-planar') ? 'bio' : 'chem'); }
  };
})();