/* module: missing */
function viewMissing(){
  return `<section class="page" data-view="missing">
    <div class="page-head">
      <div><div class="kicker">地址栏 · 找不到</div><h1>这个地址没有对应页面</h1><div class="sub">${esc(state.missingWhy || '这个地址认不出')}</div></div>
      <div class="actions"><button class="btn ghost small" data-nav="knowledge">去解行相应</button><button class="btn ghost small" data-nav="practice">去练习</button><button class="btn ghost small" data-nav="today">回总览</button></div>
    </div>
    <div class="card"><div class="kicker">你输入的地址</div><p><code>${esc(state.missingHash || location.hash || '(空)')}</code></p>
    <p class="footnote">地址由三样东西决定：在左侧选学科、板块、卡片；或者用顶部搜索框输名称；或者从练习与巧传成范的入口进来。地址栏里出现的是这三条路径，不是编号。</p></div>
  </section>`;
}

                     

(function (WB) {
  'use strict';
  const manifest = { id: 'missing', title: '找不到', route: '#missing', kind: 'view', styleSlot: 'K1', version: '1.0.0' };
  function mount(root) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = viewMissing();
  }
  function unmount(root) {
    if (!root) return;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
