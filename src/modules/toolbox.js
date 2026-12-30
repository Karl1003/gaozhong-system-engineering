(function (WB) {
  'use strict';

  const manifest = {
    id: 'toolbox',
    title: '巧传成范',
    route: '#toolbox',
    kind: 'view',
    styleSlot: 'K2',
    data: ['tools'],
    version: '0.2.0'
  };

  let root = null;
  let ctxRef = null;
  let topicTools = null;
  let topicToolsLoading = false;
  /* 工具卡只写人话用途，不把“多少控件/几个分区”这种实现数字端给用户 */
  const TOOL_BLURBS = {
    todo: ['✓', '把今天要做的事排成清单，逐项计时收口。'],
    pomodoro: ['◷', '专注计时 + 休息提醒，一次只做一件事。'],
    calc: ['±', '科学计算、函数与单位换算，算完可回看步骤。'],
    formula: ['ƒ', '按章节查公式、定理与适用条件。'],
    words: ['Aa', '近义词、搭配与例句速查，写句子时随用随查。'],
    text: ['✎', '长文改写、分段、摘要，只在本机处理。'],
    convert: ['⇄', '格式与文本整理：分段、去空行、转列表。'],
    ai: ['AI', '让页内助手帮你读材料、出题或整理笔记。'],
    graph: ['∿', '函数图像与参数联动，拖动看变化。'],
    periodic: ['元素', '元素周期表与常见元素性质速查。'],
    geometry: ['△', '几何作图与定理演示，边拖边看。'],
    molecule: ['⚗', '分子模型与结构简式切换观察。'],
    timeline: ['⏱', '任务与复习时间线，看今天怎么安排。'],
    mindmap: ['☍', '把章节对象与关系画成一张结构图。'],
    matrix: ['▦', '一屏对照概念、题型与方法。'],
    labnotes: ['✎', '实验记录：现象、数据、结论写在一起。']
  };

  function ensureTopicTools() {
    if (topicTools || topicToolsLoading) return;
    if (globalThis.WB_TOPIC_TOOLS) { topicTools = globalThis.WB_TOPIC_TOOLS; return; }
    if (!root) return;
    topicToolsLoading = true;
    const doc = root.ownerDocument;
    if (!doc) { topicToolsLoading = false; return; }
    const s = doc.createElement('script');
    s.src = 'data/topic-tools.js?v=' + encodeURIComponent(globalThis.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      topicToolsLoading = false;
      topicTools = globalThis.WB_TOPIC_TOOLS || { tools: {} };
      paint();
    };
    s.onerror = function () { topicToolsLoading = false; };
    doc.head.appendChild(s);
  }

  function topicUseHtml(t, esc) {
    const item = topicTools && topicTools.tools && topicTools.tools[t.id];
    if (!item || !Array.isArray(item.edges) || !item.edges.length) return '';
    return `<div class="tool-use tool-topic-use"><span class="tool-use-label">相关专题</span>${item.edges.map(function (e) {
      const at = (e.at || []).map(function (x) { return x.label; }).join(' / ');
      return `<a class="own-chip sm" href="#topic/${esc(e.topicId)}" title="${esc(at)}">${esc(e.topicTitle)} · ${esc(e.mode)}</a>`;
    }).join('')}</div>`;
  }

  function paint() {
    if (!root) return;
    root.innerHTML = render(ctxRef);
    if (!ctxRef || !ctxRef.data || !ctxRef.data.tools || !ctxRef.data.tools.activeId) bindToolSearch(root);
  }

  function bindToolSearch(host) {
    const input = host.querySelector('#toolboxSearch');
    const grid = host.querySelector('#toolGrid');
    const empty = host.querySelector('#toolNoHit');
    const count = host.querySelector('#toolShowCount');
    if (!input || !grid) return;
    const cards = Array.prototype.slice.call(grid.querySelectorAll('.tool-card'));
    const total = cards.length;
    const title = host.querySelector('#toolListTitle');
    const toggle = host.querySelector('#toolShowAll');
    const commonCount = cards.filter(function (c) { return c.getAttribute('data-common') === '1'; }).length;
    let expanded = !grid.classList.contains('is-preview');
    const isSearching = function () { return !!String(input.value || '').trim(); };
    const refreshCount = function (visible) {
      if (!count) return;
      if (isSearching()) { count.textContent = '显示 ' + visible + ' / ' + total; return; }
      if (!toggle) { count.textContent = visible + ' 个'; return; }
      count.textContent = expanded ? '共 ' + total + ' 个' : '常用 ' + commonCount + ' 个 · 共 ' + total + ' 个';
      if (title) title.textContent = expanded ? '全部工具' : '常用工具';
      toggle.textContent = expanded ? '先看常用 ↑' : '展开全部 ' + total + ' 个 ↓';
      toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    };
    const apply = function () {
      const q = String(input.value || '').trim().toLowerCase();
      const searching = !!q;
      grid.classList.toggle('is-searching', searching);
      let shown = 0;
      cards.forEach(function (card) {
        const hay = String(card.getAttribute('data-search') || '').toLowerCase();
        const ok = !q || hay.indexOf(q) !== -1;
        card.classList.toggle('is-filtered', !ok);
        const foldedOut = !searching && !expanded && card.getAttribute('data-common') !== '1';
        if (ok && !foldedOut) shown += 1;
      });
      if (empty) empty.hidden = shown !== 0;
      if (toggle) toggle.hidden = searching;
      if (title && searching) title.textContent = '搜索结果';
      else if (title) title.textContent = expanded ? '全部工具' : '常用工具';
      refreshCount(shown);
    };
    input.addEventListener('input', apply);
    if (toggle) toggle.addEventListener('click', function () {
      expanded = !expanded;
      grid.classList.toggle('is-preview', !expanded);
      apply();
    });
    apply();
  }

  function mount(host, ctx) {
    root = host;
    ctxRef = ctx || null;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    paint();
    const tools = (ctx && ctx.data && ctx.data.tools) || {};
    if (tools.activeId) ensureTopicTools();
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

  function toolCard(t, esc, groupLabels, statusLabels, pins, isCommon) {
    const key = 't:' + t.id;
    const pinned = pins.indexOf(key) !== -1;
    const group = groupLabels[t.group] || t.group;
    const blurb = TOOL_BLURBS[t.id];
    const desc = blurb ? blurb[1] : (t.desc || '打开即用');
    const glyph = blurb ? blurb[0] : (t.title || '·').slice(0, 1);
    const titleText = desc ? `${t.title}（${desc}）` : t.title;
    return `<div class="card hover tool-card" data-tool-id="${esc(t.id)}" data-tool-group="${esc(t.group || '')}" data-common="${isCommon ? '1' : '0'}" data-search="${esc(t.title + ' ' + group + ' ' + desc)}" style="position:relative">
    <button type="button" class="tool-open" data-action="open-tool" data-id="${esc(t.id)}">
      <span class="tool-card-top"><span class="tool-glyph" aria-hidden="true">${esc(glyph)}</span><span class="pill teal">${esc(group)}</span>${isCommon ? '<span class="tool-common-tag">常用</span>' : ''}</span>
      <h3 title="${esc(titleText)}">${esc(t.title)}</h3>
      <p class="tool-blurb">${esc(desc)}</p>
      <div class="meta"><span>${esc(statusLabels[t.status] || t.status)}</span><span class="tool-open-label">打开 →</span></div>
    </button>
    <button type="button" class="pin-pin ${pinned ? 'on' : ''}" data-action="toggle-pin" data-pin="t:${esc(t.id)}" data-pin-icon="1" aria-pressed="${pinned ? 'true' : 'false'}" title="${pinned ? '取消总览固定' : '固定到总览'}" aria-label="${pinned ? '取消总览固定' : '固定到总览'}">${pinned ? '★' : '☆'}</button>
    <button type="button" class="float-pin" data-action="float-tool" data-id="${esc(t.id)}" title="悬浮此工具" aria-label="悬浮 ${esc(t.title)}">⧉</button>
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
      return `<button type="button" class="own-chip sm" data-action="open-board" data-id="${esc(b.id)}">${esc(b.title)}</button>`;
    }).join('')}` : ''}${usedCards.length ? `<span class="tool-use-label">用到的卡</span>${usedCards.map(function (c) {
      return `<button type="button" class="own-chip sm" data-action="open-card-page" data-id="${esc(c.id)}">${esc(c.title)}</button>`;
    }).join('')}` : ''}</div>`;
  }

  function toolEmbedHtml(t, esc, tools, boards, cards) {
    const url = embedSrc(tools, t.id);
    const useHtml = toolUseHtml(t, boards, cards, esc);
    const topicHtml = topicUseHtml(t, esc);
    const linksHtml = (useHtml || topicHtml)
      ? `<details class="tool-links"><summary>关联板块与专题</summary><div class="tool-links-body">${useHtml}${topicHtml}</div></details>`
      : '';
    const standalone = (window.WB && typeof WB.toolWindowUrl === 'function') ? WB.toolWindowUrl(t.id) : '';
    return `<div class="tool-embed" id="toolEmbed">
      <div class="tool-embed-head">
        <div class="tool-embed-title"><button type="button" class="btn ghost small tool-back" data-action="close-tool-embed" title="返回工具列表">← 全部工具</button><b>${esc(t.title)}</b></div>
        <div class="actions">
          ${standalone ? `<a class="btn ghost small" href="${esc(standalone)}" target="_blank" rel="noopener" title="在新窗口单独打开这个工具">新窗口 ↗</a>` : ''}
          <button type="button" class="btn ghost small" data-action="open-tool-window" data-id="${esc(t.id)}">悬浮窗</button>
          <button type="button" class="btn ghost small" data-action="close-tool-embed">收起</button>
        </div>
      </div>
      ${linksHtml}
      <iframe src="${esc(url)}" title="${esc(t.title)} · 工作台内嵌" loading="eager" allow="clipboard-read; clipboard-write" onload="syncToolFrame(this)" onerror="this.style.display='none';var n=this.nextElementSibling;if(n){n.style.display='flex';}"></iframe>
      <div class="tool-embed-fallback" style="display:none">
        <div class="tool-embed-fallback-inner">
          <p>内嵌页未加载成功，可改用悬浮窗打开。</p>
          <button type="button" class="btn small" data-action="open-tool-window" data-id="${esc(t.id)}">悬浮窗打开</button>
        </div>
      </div>
    </div>`;
  }

  function render(ctx) {
    const tools = (ctx && ctx.data && ctx.data.tools) || {};
    const esc = (ctx && ctx.helpers && ctx.helpers.esc) || defaultEsc;
    const list = Array.isArray(tools.list) ? tools.list : [];
    const groupLabels = tools.groupLabels || {};
    const statusLabels = tools.statusLabels || {};
    const pins = Array.isArray(tools.pins) ? tools.pins : [];
    const activeTool = tools.activeId
      ? ((tools.toolById && tools.toolById(tools.activeId)) || list.find(function (t) { return t.id === tools.activeId; }) || null)
      : null;

    if (activeTool) {
      return `<section class="page toolbox-page is-tool-focus" data-tool="${esc(activeTool.id)}">
        ${toolEmbedHtml(activeTool, esc, tools, tools.boards, tools.cards)}
      </section>`;
    }

    const live = list.filter(function (t) { return t.id !== 'logic'; });
    const gOf = function (t) { return TOOL_FOLD[t.group] || t.group; };
    const groups5 = toolGroupSeq(tools.groups);
    const wanted = tools.group && tools.group !== '全部' ? tools.group : '全部';
    const currentGroup = wanted !== '全部' && groups5.indexOf(wanted) !== -1 ? wanted : '全部';
    const pinnedTools = live.filter(function (t) { return pins.indexOf('t:' + t.id) !== -1; });
    const fallbackQuick = ['todo', 'pomodoro', 'calc', 'formula', 'words', 'text', 'convert', 'ai']
      .map(function (id) { return live.find(function (t) { return t.id === id; }); })
      .filter(Boolean);
    const common = pinnedTools
      .concat(fallbackQuick.filter(function (t) { return pinnedTools.indexOf(t) === -1; }))
      .concat(live.filter(function (t) { return pinnedTools.indexOf(t) === -1 && fallbackQuick.indexOf(t) === -1; }))
      .slice(0, 8);
    const commonIds = common.map(function (t) { return t.id; });
    /* 「全部」不再一次性摊开所有工具卡：先展示常用 8 个，其余按上方分组筛选或点「展开全部」。 */
    const shown = currentGroup === '全部' ? live : live.filter(function (t) { return gOf(t) === currentGroup; });
    const folded = currentGroup === '全部';
    const filterChips = [`<button type="button" class="tool-chip ${currentGroup === '全部' ? 'on' : ''}" data-action="filter-tool" data-group="全部">全部 <i>${live.length}</i></button>`]
      .concat(groups5.map(function (g) {
        const items = live.filter(function (t) { return gOf(t) === g; });
        if (!items.length) return '';
        return `<button type="button" class="tool-chip ${currentGroup === g ? 'on' : ''}" data-action="filter-tool" data-group="${esc(g)}">${esc(groupLabels[g] || g)} <i>${items.length}</i></button>`;
      })).join('');
    const quickHtml = currentGroup === '全部'
      ? `<div class="card tool-quick-bar">
          <span class="tool-quick-label">常用</span>
          <div class="tool-quick">${common.map(function (t) {
            return `<button type="button" class="tool-quick-item" data-action="open-tool" data-id="${esc(t.id)}" title="${esc(groupLabels[t.group] || t.group)}"><b>${esc(t.title)}</b></button>`;
          }).join('')}</div>
        </div>`
      : '';
    const hasLab = groups5.indexOf('lab') !== -1;
    const listTitle = currentGroup === '全部' ? '常用工具' : (groupLabels[currentGroup] || currentGroup);
    const countText = currentGroup === '全部' ? `${common.length} 个常用 · 共 ${live.length} 个` : `${shown.length} 个`;

    return `
  <section class="page toolbox-page">
    <header class="toolbox-hero">
      <div><span class="kicker">巧传成范 · 工具台</span><h1>要用什么，一点就开</h1><p>常用工具先摆在前面，其余按用途分组或直接搜名称；每个工具都能当前窗口用，也能单独开新窗口。</p></div>
      <div class="toolbox-hero-stats"><span><b>${live.length}</b><small>全部工具</small></span><span><b>${common.length}</b><small>常用</small></span><span><b>${groups5.length}</b><small>用途分组</small></span></div>
    </header>
    <div class="card tb-toolbar">
      <label class="tb-search"><input id="toolboxSearch" type="search" placeholder="搜工具名或用途，比如：计算、公式、专注…" aria-label="搜索工具" autocomplete="off"></label>
      <div class="tb-chips" role="group" aria-label="按组筛选工具">${filterChips}</div>
    </div>
    ${quickHtml}
    <div class="card tool-list-card">
      <div class="section-title"><h2 id="toolListTitle">${esc(listTitle)}</h2><span class="pill teal" id="toolShowCount">${esc(countText)}</span>${currentGroup === '全部' ? `<button type="button" class="btn ghost small" id="toolShowAll" aria-expanded="false">展开全部 ${live.length} 个 ↓</button>` : ''}</div>
      <p class="tool-list-hint" data-ex>点卡片直接打开；卡片右上 ☆ 可固定到总览，⧉ 可悬浮在旁边对照使用。</p>
      <div class="grid g4 tool-grid${folded ? ' is-preview' : ''}" id="toolGrid">${shown.map(function (t) { return toolCard(t, esc, groupLabels, statusLabels, pins, commonIds.indexOf(t.id) !== -1); }).join('')}</div>
      <div class="empty tool-no-hit" id="toolNoHit" hidden><b>没有匹配的工具</b><span>换个词，或切到「全部」</span></div>
    </div>
    ${hasLab ? `<div class="card lab-banner lab-banner-slim">
      <div class="lab-banner-text"><span class="pill teal">实验目录与交互台</span><b>物理 · 化学 · 生物交互实验台与实验目录</b></div>
      <div class="actions"><a class="btn ghost small" href="#labkit">打开实验目录与交互台 →</a></div>
    </div>` : ''}
  </section>`;
  }

  WB.toolGroupSeq = toolGroupSeq;
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
