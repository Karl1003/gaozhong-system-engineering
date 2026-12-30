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

    const focusEls = elements.filter(x => x.focus);
    const tree = categories.filter(c => elements.some(x => x.cat === c.id && x.focus)).map(c => {
      const group = focusEls.filter(x => x.cat === c.id);
      const branch = group.map(x => {
        const species = (x.species || []).map(y => `<span class="ct-mol">${e(y.formula)}<small>${e(y.name)} · ${e(y.category)}</small></span>`).join('');
        const eqs = (x.equations || []).map(y => `<code class="ct-eq">${e(y.eq)}${y.ionic ? `<br>${e(y.ionic)}` : ''}</code>`).join('');
        const ionCount = (x.equations || []).filter(y => y.ionic).length;
        return `<details class="ct-el"><summary><b>${e(x.symbol)}</b> ${e(x.name)}<i>${(x.species || []).length} 物质 · ${ionCount} 离子式</i></summary>
          <div class="ct-branch"><div class="ct-layer"><span class="ct-tag">物质</span>${species || '<em>不要求</em>'}</div>
          <div class="ct-layer"><span class="ct-tag">方程式</span>${eqs || '<em>不要求</em>'}</div></div></details>`;
      }).join('');
      return `<details class="ct-cat"><summary><i class="ct-dot" style="--c:${c.color}"></i>${e(c.label)}<b>${group.length}</b></summary><div class="ct-els">${branch}</div></details>`;
    }).join('');
    const molCount = new Set(focusEls.flatMap(x => (x.species || []).map(y => y.formula))).size;
    const eqCount = focusEls.reduce((n, x) => n + (x.equations || []).length, 0);
    const ionCount = focusEls.reduce((n, x) => n + (x.equations || []).filter(y => y.ionic).length, 0);
    return `<section class="page periodic-page">
    <div class="periodic-head">
      <div class="periodic-head-lead">
        <div class="kicker">CHEMISTRY · 化学 · 本科工具</div>
        <div class="periodic-title-row"><h1>元素周期表</h1><button class="btn ghost small" data-action="open-subject" data-subject="HX">← 回化学</button></div>
        <p data-ex>118 种元素在一张表里。点任意元素看电子层与原子结构示意、常见化合价、物质分类和高中常见反应（含离子方程式）；带圆点的元素是高中重点卡。它是化学学科内的工具表，不单列解行相应一级门类。</p>
      </div>
      <div class="periodic-stats">
        <div class="periodic-stat"><span>元素</span><b>${total}</b></div>
        <div class="periodic-stat"><span>高中重点</span><b>${focusCount}</b></div>
        <div class="periodic-stat"><span>周期</span><b>7</b></div>
        <div class="periodic-stat"><span>族</span><b>18</b></div>
      </div>
    </div>
    <div class="periodic-toolbar card">
      <label class="periodic-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-4-4"></path></svg><input id="periodicSearch" value="${e(p.q || '')}" placeholder="搜元素 / 符号 / 化合价 / 物质 / 离子" autocomplete="off"></label>
      <div class="periodic-toolbar-row">
        <div class="kind-tabs">${chips}</div>
        <button class="focus-toggle ${p.focus ? 'on' : ''}" data-action="periodic-focus">${p.focus ? '✓ ' : ''}只看高中重点</button>
        <span class="periodic-count" id="periodicCount">${total} / ${total}</span>
      </div>
    </div>
    <div class="periodic-meta">
      <div class="periodic-legend">${legend}</div>
      <div class="periodic-featured"><span>快速打开</span>${featured}</div>
    </div>
    <div class="periodic-scroll">
      <div class="periodic-grid" id="periodicGrid">
        ${cells}
        <div class="periodic-series-label" style="grid-column:1 / span 2;grid-row:9">镧系</div>
        <div class="periodic-series-label" style="grid-column:1 / span 2;grid-row:10">锕系</div>
      </div>
    </div>
    <div class="periodic-note"><span>点击元素卡打开详情；上方搜索与分类会保留整张表的位置关系，只把不匹配的卡压暗。</span><span>基础数据：PubChem · 高中整理：本机</span></div>
    <details class="chem-tree card" id="chemTree">
      <summary>
        <div><span class="kicker">CHEMISTRY · 知识树</span><h3>从周期表往上长</h3></div>
        <div class="ct-ladder"><span>位置 ${total}</span><i>→</i><span>元素 ${focusCount}</span><i>→</i><span>物质 ${molCount}</span><i>→</i><span>方程 ${eqCount}</span><i>→</i><span>离子式 ${ionCount}</span></div>
        <span class="fold-hint" aria-hidden="true"></span>
      </summary>
      <p class="footnote" style="margin:6px 0 10px">层次只有一条：元素在周期表里的位置决定结构，结构决定化合价，化合价决定它能组成哪些物质，物质之间才有方程式。点元素展开它的物质与方程；物质按单质、氧化物、酸、碱、盐、其他六类给标签，水溶液中的离子反应都给出离子方程式，分子反应写明理由。</p>
      <div class="ct-cats">${tree || '<p class="footnote">重点元素数据未载入。</p>'}</div>
    </details>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
