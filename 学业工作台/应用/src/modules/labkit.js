(function (WB) {
  'use strict';

  const manifest = {
    id: 'labkit',
    title: '实验目录与交互台',
    route: '#labkit',
    kind: 'view',
    styleSlot: 'K2',
    data: ['tools'],
    version: '1.0.0'
  };

  let root = null;
  const PORTAL = 'zones/lab/演示总台.html';
  const DESC = {
    'lab-catalog': '100 张实验卡与器材药品检索',
    'lab-phy': '斜面、弹簧、平抛、电路交互台',
    'lab-chem': '气体制取、溶液、滴定与天平',
    'lab-bio': '显微镜结构与高倍镜操作',
    'lab-model': '分子模型、反应式与周期表'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function labTools(ctx) {
    const tools = (ctx && ctx.data && ctx.data.tools && ctx.data.tools.list) || [];
    return tools.filter(function (t) { return t.group === 'lab'; });
  }

  function render(ctx) {
    const tools = labTools(ctx);
    const quick = tools.map(function (t) {
      return `<button type="button" class="lab-quick" data-action="open-tool" data-id="${esc(t.id)}" title="${esc(DESC[t.id] || t.desc || '工作台内直接打开')}">${esc(t.title)}</button>`;
    }).join('');
    const help = tools.map(function (t) { return `${t.title}：${DESC[t.id] || t.desc || '工作台内直接打开'}`; }).join('；');
    return `<section class="page labkit-page">
      <div class="card labkit-bar">
        <div class="labkit-bar-lead"><span class="pill teal">${tools.length} 个入口</span><b>实验目录与交互台</b><span class="labkit-sub" data-ex>点入口直达单个演示台；下方为演示总台。</span></div>
        <div class="labkit-quick-row">${quick || '<span class="footnote">实验室入口尚未登记</span>'}</div>
        <div class="labkit-bar-acts"><a class="btn ghost small" href="#toolbox">← 巧传成范</a><a class="btn ghost small" href="${PORTAL}" target="_blank" rel="noopener">新窗口 ↗</a></div>
      </div>
      <p class="labkit-help" data-ex>${esc(help)}。实验目录可检索上百张实验卡与器材药品；物理演示含斜面、弹簧、平抛与电路交互；化学演示含气体制取、溶液配制、滴定与天平；生物演示含显微镜结构与高倍镜操作；模型演示含分子模型、反应式与元素周期表。每个入口对应一个独立演示台，点开后可返回本页切换；实验卡适合查器材与步骤，交互台适合演示变量变化，模型台适合观察分子与反应式对应关系。物理、化学、生物交互演示台与实验目录、模型工具接入同一条工具链：从学科页、专题页或本页进入，都在工作台内打开，运行回执回到巧传成范。实验室开源包随应用分发，许可与来源保留在 zones/lab/LICENSE 与 zones/lab/README.md；若嵌入页没有加载，可点“新窗口 ↗”单独打开总台。</p>
      <div class="tool-embed lab-embed lab-embed-main">
        <iframe src="${PORTAL}?embed=1" title="高中虚拟演示 · 总台" loading="eager" allow="clipboard-read; clipboard-write"></iframe>
      </div>
    </section>`;
  }

  function mount(host, ctx) {
    root = host;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    let navBtn = document.querySelector('#nav [data-nav="labkit"]');
    if (!navBtn) {
      const box = document.querySelector('.rail-sub-tools');
      if (box) { box.insertAdjacentHTML('afterbegin', '<button data-nav="labkit">实验目录与交互台</button>'); navBtn = box.querySelector('[data-nav="labkit"]'); }
    }
    document.querySelectorAll('#nav button, #railSys button').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === 'labkit'); });
    const group = navBtn && navBtn.closest('.rail-group');
    if (group) { group.classList.add('has-active'); group.open = true; }
    const kicker = document.getElementById('crumbKicker');
    const title = document.getElementById('crumbTitle');
    if (kicker) kicker.textContent = '巧传成范 · 实验目录与交互台';
    if (title) title.textContent = '实验目录与交互台';
  }

  function unmount(host) {
    const target = host || root;
    if (target) {
      target.innerHTML = '';
      delete target.dataset.wbModule;
      delete target.dataset.wbSlot;
    }
    root = null;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });

  const hash = (globalThis.location && globalThis.location.hash) || '';
  if (WB.router && typeof globalThis.render === 'function') {
    const d = WB.router.resolve(hash);
    if (d.view === 'labkit') globalThis.render();
  }
})(window.WB = window.WB || {});