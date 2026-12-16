/* module: subview */
(function (WB) {
  'use strict';
  const manifest = { id: 'subview', title: '学科视图', route: '#subject', kind: 'view', styleSlot: 'K1', version: '1.0.0' };
  function mount(root) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = viewSubView();
  }
  function unmount(root) {
    if (!root) return;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
