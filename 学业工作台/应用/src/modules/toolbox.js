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
  let ctxRef = null;
  let topicTools = null;
  let topicToolsLoading = false;

  function ensureTopicTools() {
    if (topicTools || topicToolsLoading) return;
    if (globalThis.WB_TOPIC_TOOLS) { topicTools = globalThis.WB_TOPIC_TOOLS; return; }
    topicToolsLoading = true;
    const d = globalThis.document;
    const s = d.createElement('script');
    s.src = 'data/topic-tools.js?v=' + encodeURIComponent(globalThis.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      topicToolsLoading = false;
      topicTools = globalThis.WB_TOPIC_TOOLS || { tools: {} };
      if (root && ctxRef) root.innerHTML = render(ctxRef);
    };
    s.onerror = function () { topicToolsLoading = false; };
    d.head.appendChild(s);
  }

  function topicUseHtml(t, esc) {
    const item = topicTools && topicTools.tools && topicTools.tools[t.id];
    if (!item || !Array.isArray(item.edges) || !item.edges.length) return '';
    return `<div class="tool-use tool-topic-use"><span class="tool-use-label">用于专题</span>${item.edges.map(function (e) {
      const at = (e.at || []).map(function (x) { return x.label; }).join(' / ');
      return `<a class="own-chip sm" href="#topic/${esc(e.topicId)}" title="${esc(at)}">${esc(e.topicTitle)} · ${esc(e.mode)} · ${esc(at)}</a>`;
    }).join('')}</div>`;
  }

  function mount(host, ctx) {
    root = host;
    ctxRef = ctx || null;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    ensureTopicTools();
  }

  function unmount(host) {
    const target = host || root;
    if (target) {
      target.innerHTML = '';
      delete target.dataset.wbModule;
      delete target.dataset.wbSlot;
    }
    root = null;
    ctxRef = null;
  }

  function defaultEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var TOOL_FOLD = {};

  function toolGroupSeq(groups) {
    var out = [];
    (Array.isArray(groups) ? groups : []).forEach(function (g) {
      if (g === 'logic') return;
      var k = TOOL_FOLD[g] || g;
      if (out.indexOf(k) === -1) out.push(k);
    });
    return out;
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
      <p>${esc(t.desc || (t.embed ? '交互实验与模型入口' : ((t.buttons || 0) + ' 控件' + (t.folds ? ' · ' + t.folds + ' 分区' : ''))))}</p>
      <div class="meta"><span>${esc(statusLabels[t.status] || t.status)}</span><span>打开 →</span></div>
    </button>
    ${topicUseHtml(t, esc)}
    <button class="pin-pin ${pinned ? 'on' : ''}" data-action="toggle-pin" data-pin="t:${esc(t.id)}" data-pin-icon="1" aria-pressed="${pinned ? 'true' : 'false'}" title="${pinned ? '取消总览固定' : '固定到总览'}">${pinned ? '★' : '☆'}</button>
    <button class="float-pin" data-action="float-tool" data-id="${esc(t.id)}" title="悬浮此工具" aria-label="悬浮 ${esc(t.title)}">⧉</button>
  </div>`;
  }

  function toolUseHtml(t, boards, cards, esc) {
    const used = (Array.isArray(boards) ? boards : []).filter(function (b) {
      return Array.isArray(b.tools) && b.tools.some(function (x) { return x.id === t.id; });
    });
    const usedCards = (Array.isArray(cards) ? cards : []).filter(function (c) {
      return Array.isArray(c.tools) && c.tools.some(function (x) { return x.id === t.id; });
    }).slice(0, 8);
    if (!used.length && !usedCards.length) return '';
    return `<div class="tool-use">${used.length ? `<span class="tool-use-label">用到的板块</span>${used.map(function (b) {
      return `<button class="own-chip sm" data-action="open-board" data-id="${esc(b.id)}">${esc(b.title)}</button>`;
    }).join('')}` : ''}${usedCards.length ? `<span class="tool-use-label">用到的卡</span>${usedCards.map(function (c) {
      return `<button class="own-chip sm" data-action="open-card-page" data-id="${esc(c.id)}">${esc(c.title)}</button>`;
    }).join('')}` : ''}</div>`;
  }

  function toolEmbedHtml(t, esc, tools, boards, cards) {
    const url = embedSrc(tools, t.id);
    return `<div class="tool-embed" id="toolEmbed">
      <div class="tool-embed-head">
        <div class="tool-embed-title"><button class="btn ghost small tool-back" data-action="close-tool-embed" title="返回工具列表">← 全部工具</button><b>${esc(t.title)}</b><span>工作台内使用 · 同步基底与昼夜</span></div>
        <div class="actions">
          <button class="btn ghost small" data-action="open-tool-window" data-id="${esc(t.id)}">悬浮窗</button>
          <button class="btn ghost small" data-action="close-tool-embed">收起</button>
        </div>
      </div>
      ${toolUseHtml(t, boards, cards, esc)}
      ${topicUseHtml(t, esc)}
      <iframe src="${esc(url)}" title="${esc(t.title)} · 工作台内嵌" loading="eager" allow="clipboard-read; clipboard-write" onload="syncToolFrame(this)" onerror="this.style.display='none';var n=this.nextElementSibling;if(n){n.style.display='flex';}"></iframe>
      <div class="tool-embed-fallback" style="display:none">
        <div class="tool-embed-fallback-inner">
          <p>内嵌页未加载成功。可能原因：工具页路径不可用或已移动。可改用悬浮窗打开。</p>
          <button class="btn small" data-action="open-tool-window" data-id="${esc(t.id)}">悬浮窗打开</button>
        </div>
      </div>
    </div>`;
  }

  function render(ctx) {
    const tools = (ctx && ctx.data && ctx.data.tools) || {};
    const esc = (ctx && ctx.helpers && ctx.helpers.esc) || defaultEsc;
    const list = Array.isArray(tools.list) ? tools.list : [];
        const currentGroup = tools.group || '全部';
    const toolCount = list.length;
    const groupLabels = tools.groupLabels || {};
    const statusLabels = tools.statusLabels || {};
    const pins = Array.isArray(tools.pins) ? tools.pins : [];
    const activeTool = tools.activeId
      ? ((tools.toolById && tools.toolById(tools.activeId)) || list.find(function (t) { return t.id === tools.activeId; }) || null)
      : null;

    const live = list.filter(function (t) { return t.id !== 'logic'; });
    const gOf = function (t) { return TOOL_FOLD[t.group] || t.group; };
    const groups5 = toolGroupSeq(tools.groups);
    const pinnedTools = live.filter(function (t) { return pins.indexOf('t:' + t.id) !== -1; });
    const common = pinnedTools.concat(live.filter(function (t) { return pinnedTools.indexOf(t) === -1; })).slice(0, 8);

    const groupTiles = groups5.map(function (g) {
      const items = live.filter(function (t) { return gOf(t) === g; });
      if (!items.length) return '';
      return `<button class="tool-tile ${currentGroup === g ? 'on' : ''}" data-action="filter-tool" data-group="${esc(g)}">
      <span class="tl-name">${esc(groupLabels[g] || g)}</span>
      <span class="tl-count">${items.length}</span>
      <span class="tl-list">${items.slice(0, 3).map(function (t) { return esc(t.title); }).join(' · ')}</span>
    </button>`;
    }).join('');

    const groupHtml = groups5.map(function (g) {
      const items = live.filter(function (t) { return gOf(t) === g; });
      if (!items.length) return '';
      return `<details class="tool-group" data-tool-group="${esc(g)}">
      <summary><b>${esc(groupLabels[g] || g)}</b><em>${items.length} 个工具</em><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="grid g4">${items.map(function (t) { return toolCard(t, esc, groupLabels, statusLabels, pins); }).join('')}</div>
    </details>`;
    }).join('');

    if (activeTool) {
      return `<section class="page toolbox-page is-tool-focus" data-tool="${esc(activeTool.id)}">
        ${toolEmbedHtml(activeTool, esc, tools, tools.boards, tools.cards)}
      </section>`;
    }
    const hasLab = groups5.indexOf('lab') !== -1;
    return `
  <section class="page toolbox-page">
    <div class="page-head">
      <div><div class="kicker">巧传成范 · 工具执行系统（调用机）</div><h1>巧传成范</h1><div class="sub">按组一屏看全，常用 8 个直接开；工具与实验室在本页内展开，不跳独立站。学在解行相应，治理在法依程式，三台并列协作。</div></div>
      <div class="actions"><span class="pill teal">${toolCount} 工具</span><span class="pill blue">${groups5.length} 组</span></div>
    </div>
    ${hasLab ? `<div class="card lab-banner">
      <div><span class="kicker">实验室与模型 · 成果接入</span><h2>从题目走到实验台，再走进模型</h2><p>物理、化学、生物交互实验台、实验目录、模型工具与元素周期表已进入能力目录，并挂到科学专题与学科入口。</p></div>
      <div class="actions"><a class="btn small" href="#labkit">进入实验室与模型</a></div>
    </div>` : ''}
    <div class="tool-group-row">${groupTiles}</div>
    ${activeTool ? toolEmbedHtml(activeTool, esc, tools, tools.boards, tools.cards) : ''}
    <div class="card tool-common-card">
      <div class="section-title"><h2>常用 8 个</h2><p data-ex>${pinnedTools.length ? '先放你固定的，再按顺序补满' : '按工具箱默认顺序取前 8 个'}</p></div>
      <div class="tool-common">${common.map(function (t) { return toolCard(t, esc, groupLabels, statusLabels, pins); }).join('')}</div>
    </div>
    <div class="card tool-rest-card">
      <div class="section-title"><h2>其余工具</h2><p data-ex>按业务组展开；「全部」时 ${groups5.length} 组依次列出</p></div>
      <div class="tool-group-stack">${groupHtml}</div>
    </div>
  </section>`;
  }

  WB.toolGroupSeq = toolGroupSeq;
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
