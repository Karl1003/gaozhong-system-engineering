/* module: map */
(function (WB) {
  'use strict';
  const manifest = { id: 'map', title: '图', route: '#map', kind: 'view', styleSlot: 'K1', version: '1.0.0' };
  function mount(root) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = viewMap();
  }
  function unmount(root) {
    if (!root) return;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
