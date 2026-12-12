/* module: toolbox | M6 工具箱页视图模块（一个文件一个模块） */
/* 依赖：宿主经 ctx 注入 data.tools 与 helpers.esc；不读 DATA / state，不绑 document 级事件。 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'toolbox',
    title: '工具箱',
    route: '#toolbox',
    kind: 'view',
    styleSlot: 'K2',
    data: ['tools'],
    version: '0.1.0'
  };

  let root = null;

  function mount(host, ctx) {
    root = host;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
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

  function defaultEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function embedSrc(tools, id) {
    const url = tools.embedUrl ? tools.embedUrl(id) : '';
    if (!url) return '';
    if (url.indexOf('?embed=1') !== -1) return url;
    return url.indexOf('?') !== -1 ? url + '&embed=1' : url + '?embed=1';
  }

  function toolCard(t, esc, groupLabels, statusLabels, pins) {
    const key = 't:' + t.id;
    const pinned = pins.indexOf(key) !== -1;
    return `<div class="card hover tool-card" style="position:relative">
    <button class="tool-open" data-action="open-tool" data-id="${esc(t.id)}">
      <div class="top"><span class="pill teal">${esc(groupLabels[t.group] || t.group)}</span></div>
      <h3>${esc(t.title)}</h3>
      <p>${t.folds ? t.folds + ' 个折叠区' : '单页工具'} · ${t.buttons || 0} 个按钮</p>
      <div class="meta"><span>${esc(t.id)}</span><span>${esc(statusLabels[t.status] || t.status)}</span><span>打开 →</span></div>
    </button>
    <button class="pin-pin ${pinned ? 'on' : ''}" data-action="toggle-pin" data-pin="t:${esc(t.id)}" data-pin-icon="1" aria-pressed="${pinned ? 'true' : 'false'}" title="${pinned ? '取消总览固定' : '固定到总览'}">${pinned ? '★' : '☆'}</button>
    <button class="float-pin" data-action="float-tool" data-id="${esc(t.id)}" title="悬浮此工具" aria-label="悬浮 ${esc(t.title)}">⧉</button>
  </div>`;
  }

  function toolEmbedHtml(t, esc, tools) {
    const url = embedSrc(tools, t.id);
    return `<div class="tool-embed" id="toolEmbed">
      <div class="tool-embed-head">
        <div class="tool-embed-title"><b>${esc(t.title)}</b><span>正在工作台内使用 · ${esc(t.id)}</span></div>
        <div class="actions">
          <button class="btn ghost small" data-action="open-tool-window" data-id="${esc(t.id)}">独立窗口</button>
          <button class="btn ghost small" data-action="close-tool-embed">收起</button>
        </div>
      </div>
      <iframe src="${esc(url)}" title="${esc(t.title)} · 工作台内嵌" loading="eager" allow="clipboard-read; clipboard-write" onload="syncToolFrame(this)" onerror="this.style.display='none';var n=this.nextElementSibling;if(n){n.style.display='flex';}"></iframe>
      <div class="tool-embed-fallback" style="display:none">
        <div class="tool-embed-fallback-inner">
          <p>内嵌页未加载成功。可能原因：工具页路径不可用或已移动。可改用独立窗口打开。</p>
          <button class="btn small" data-action="open-tool-window" data-id="${esc(t.id)}">独立窗口打开</button>
        </div>
      </div>
    </div>`;
  }

  function render(ctx) {
    const tools = (ctx && ctx.data && ctx.data.tools) || {};
    const esc = (ctx && ctx.helpers && ctx.helpers.esc) || defaultEsc;
    const list = Array.isArray(tools.list) ? tools.list : [];
    const groupDefs = Array.isArray(tools.groups) ? tools.groups.filter(function (g) { return g !== 'logic'; }) : [];
    const groups = ['全部'].concat(groupDefs);
    const currentGroup = tools.group || '全部';
    const groupKeys = currentGroup === '全部' ? groupDefs : [currentGroup].filter(function (g) { return g !== 'logic'; });
    const toolCount = list.length;
    const groupLabels = tools.groupLabels || {};
    const statusLabels = tools.statusLabels || {};
    const pins = Array.isArray(tools.pins) ? tools.pins : [];
    const activeTool = tools.activeId
      ? ((tools.toolById && tools.toolById(tools.activeId)) || list.find(function (t) { return t.id === tools.activeId; }) || null)
      : null;

    const groupHtml = groupKeys.map(function (g) {
      const items = list.filter(function (t) { return t.group === g && t.id !== 'logic'; });
      if (!items.length) return '';
      return `<details class="tool-group" open data-tool-group="${esc(g)}">
      <summary><b>${esc(groupLabels[g] || g)}</b><em>${items.length} 个工具</em><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="grid g4">${items.map(function (t) { return toolCard(t, esc, groupLabels, statusLabels, pins); }).join('')}</div>
    </details>`;
    }).join('');

    return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">巧传成范</div><h1>巧传成范</h1><div class="sub">${toolCount} 个工具按业务组折叠，先看组，再展开工具。工具卡右上角「☆」固定到总览、「⧉」悬浮在当前页面，点「打开 →」在本页内直接展开，不跳独立站；逻辑与思维属于知识，已从本页移出，只在解行相应。</div></div>
      <div class="actions"><span class="pill teal">${toolCount} 工具</span><span class="pill blue">${groupDefs.length} 业务组</span><span class="pill amber">页内嵌工具</span><button class="pill" data-action="toggle-tool-groups" data-open="1">展开全部</button><button class="pill" data-action="toggle-tool-groups" data-open="0">收起全部</button></div>
    </div>
    ${activeTool ? toolEmbedHtml(activeTool, esc, tools) : ''}
    <div class="card">
      <div class="group-tabs">
        ${groups.map(function (g) { return `<button class="${currentGroup === g ? 'on' : ''}" data-action="filter-tool" data-group="${g}">${g === '全部' ? '全部' : esc(groupLabels[g] || g)}</button>`; }).join('')}
      </div>
      <div class="tool-group-stack">${groupHtml}</div>
    </div>
    <div class="card" style="border-color:var(--teal-line)">
      <div class="top"><span class="pill teal">知识入口</span><span class="pill">六科 + 逻辑目录归解行相应</span></div>
      <p class="footnote" style="margin:8px 0 0">六科本科视图与逻辑与思维四级目录，统一放在「解行相应」；本页只保留可操作工具。</p>
      <div class="hero-actions" style="margin-top:10px"><button class="btn small" data-nav="knowledge">去解行相应</button></div>
    </div>
    <div class="card">
      <div class="section-title"><h2>巧传成范分工</h2><p>公式/模型正文归解行相应，巧传成范只读调用</p></div>
      <div class="mini">
        <div class="mini-row"><span>入口</span><b>控制台 / 使用说明</b></div>
        <div class="mini-row"><span>学习</span><b>解题台 / 词句镜 / 反应查询</b></div>
        <div class="mini-row"><span>计算</span><b>计算器 / 单位 / 公式 / 图像 / 矩阵</b></div>
        <div class="mini-row"><span>效率</span><b>待办 / 番茄钟 / 密码 / 记账</b></div>
        <div class="mini-row"><span>知识</span><b>六科 + 逻辑与思维 → 解行相应</b></div>
      </div>
    </div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
