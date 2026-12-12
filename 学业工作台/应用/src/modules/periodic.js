(function (WB) {
  'use strict';

  const manifest = {
    id: 'periodic',
    title: '元素周期表',
    route: '#periodic',
    kind: 'view',
    styleSlot: 'K1',
    data: ['periodic'],
    version: '1.0.0'
  };

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
  }

  function unmount(root) {
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  function render(ctx) {
    const d = (ctx && ctx.data && ctx.data.periodic) || {};
    const e = ctx.helpers.esc;
    const p = d.state || {};
    const elements = d.elements || [];
    const categories = d.categories || [];
    const cats = [{ id: 'all', label: '全部', color: '#5b93ff' }, ...categories]
      .filter(c => c.id === 'all' || elements.some(x => x.cat === c.id));
    const countOf = id => id === 'all' ? elements.length : elements.filter(x => x.cat === id).length;
    const chips = cats.map(c => `<button class="${p.category === c.id ? 'on' : ''}" data-action="periodic-cat" data-cat="${e(c.id)}">${e(c.label)} <small>${countOf(c.id)}</small></button>`).join('');
    const legend = categories.filter(c => elements.some(x => x.cat === c.id)).map(c => `<span><i style="--c:${c.color}"></i>${e(c.label)}</span>`).join('');
    const featured = ['H', 'C', 'N', 'O', 'Na', 'Al', 'Si', 'S', 'Cl', 'Fe']
      .map(sym => elements.find(x => x.symbol === sym)).filter(Boolean)
      .map(x => `<button data-action="element-open" data-z="${x.z}">${e(x.symbol)} · ${e(x.name)}</button>`).join('');
    const cells = elements.map(x => ctx.helpers.periodicCell(x)).join('');
    const focusCount = d.focusCount ?? elements.filter(x => x.focus).length;
    const total = elements.length || 118;
    return `<section class="page periodic-page">
    <div class="periodic-hero">
      <div class="periodic-hero-copy">
        <div class="kicker">CHEMISTRY · 化学 · 本科工具</div>
        <h1>元素周期表</h1>
        <p>118 种元素在一张表里。点任意元素看电子层与原子结构示意、常见化合价、化合物和高中常见反应；带圆点的元素是高中重点卡。它是化学学科内的工具表，不单列解行相应一级门类。</p>
        <div class="hero-actions" style="margin-top:10px"><button class="btn ghost small" data-action="open-subject" data-subject="HX">← 回化学</button></div>
      </div>
      <div class="periodic-stats">
        <div class="periodic-stat"><span>元素</span><b>${total}</b><small>周期表全量</small></div>
        <div class="periodic-stat"><span>高中重点</span><b>${focusCount}</b><small>有反应卡片</small></div>
        <div class="periodic-stat"><span>周期</span><b>7</b><small>含镧系/锕系</small></div>
        <div class="periodic-stat"><span>族</span><b>18</b><small>含第Ⅷ族</small></div>
      </div>
    </div>
    <div class="periodic-toolbar card">
      <label class="periodic-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg><input id="periodicSearch" value="${e(p.q || '')}" placeholder="搜元素 / 符号 / 化合价 / 化合物" autocomplete="off"></label>
      <div class="kind-tabs">${chips}</div>
      <button class="focus-toggle ${p.focus ? 'on' : ''}" data-action="periodic-focus">${p.focus ? '✓ ' : ''}只看高中重点</button>
      <span class="periodic-count" id="periodicCount">${total} / ${total}</span>
    </div>
    <div class="periodic-legend">${legend}</div>
    <div class="periodic-featured"><span>快速打开</span>${featured}</div>
    <div class="periodic-scroll">
      <div class="periodic-grid" id="periodicGrid">
        ${cells}
        <div class="periodic-series-label" style="grid-column:1 / span 2;grid-row:9">镧系</div>
        <div class="periodic-series-label" style="grid-column:1 / span 2;grid-row:10">锕系</div>
      </div>
    </div>
    <div class="periodic-note"><span>点击元素卡打开详情；上方搜索与分类会保留整张表的位置关系，只把不匹配的卡压暗。</span><span>基础数据：PubChem · 高中整理：本机</span></div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
