(function (WB) {
  'use strict';

  const manifest = {
    id: 'labkit',
    title: '实验室与模型',
    route: '#labkit',
    kind: 'view',
    styleSlot: 'K2',
    data: ['tools'],
    version: '1.0.0'
  };

  let root = null;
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
    const cards = tools.map(function (t) {
      return `<button type="button" class="lab-entry" data-action="open-tool" data-id="${esc(t.id)}">
        <span class="pill teal">${esc(t.title)}</span>
        <b>${esc(t.title)}</b>
        <p>${esc(DESC[t.id] || t.desc || '工作台内直接打开')}</p>
        <span class="lab-entry-go">打开 →</span>
      </button>`;
    }).join('');

    return `<section class="page labkit-page">
      <div class="page-head">
        <div><div class="kicker">巧传成范 · 能力目录层 → 执行适配层</div><h1>实验室与模型</h1><div class="sub">物理、化学、生物交互实验台与实验目录、模型工具接入同一条工具链：从学科、专题或本页进入，都在工作台内打开，运行回执回到巧传成范。</div></div>
        <div class="actions"><span class="pill teal">${tools.length} 个入口</span><a class="btn ghost small" href="#toolbox">← 回巧传成范</a></div>
      </div>
      <div class="card lab-grid">${cards || '<p>实验室入口尚未登记，请检查工具索引。</p>'}</div>
      <div class="tool-embed lab-embed">
        <div class="tool-embed-head">
          <div class="tool-embed-title"><b>实验室总台</b><span>实验记录本 · 目录 · 三科实验台 · 模型</span></div>
          <div class="actions"><a class="btn ghost small" href="zones/lab/实验室总台.html" target="_blank" rel="noopener">新窗口打开</a></div>
        </div>
        <iframe src="zones/lab/实验室总台.html?embed=1" title="高中虚拟实验室 · 总台" loading="eager" allow="clipboard-read; clipboard-write"></iframe>
      </div>
      <p class="lab-note">实验室开源包随应用分发，许可与来源保留在 <code>zones/lab/LICENSE</code> 与 <code>zones/lab/README.md</code>；在物理、化学、生物学科页与相关专题页可直接打开对应实验台。</p>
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
      if (box) { box.insertAdjacentHTML('afterbegin', '<button data-nav="labkit">实验室与模型</button>'); navBtn = box.querySelector('[data-nav="labkit"]'); }
    }
    document.querySelectorAll('#nav button, #railSys button').forEach(function (b) { b.classList.toggle('active', b.dataset.nav === 'labkit'); });
    const group = navBtn && navBtn.closest('.rail-group');
    if (group) { group.classList.add('has-active'); group.open = true; }
    const kicker = document.getElementById('crumbKicker');
    const title = document.getElementById('crumbTitle');
    if (kicker) kicker.textContent = '巧传成范 · 实验室与模型';
    if (title) title.textContent = '实验室与模型';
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