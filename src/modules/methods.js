/* module: methods | M4 方法页视图模块（一个文件一个模块）
 * 数据只读 ctx.data.methods（JSON 方法数据经 ctx 注入），标签/颜色用 ctx.data.labels / ctx.data.colors；
 * 不直读 DATA，不访问 localStorage。
 * 事件：只在 root 上绑一个 click 委托（无 document 全局事件），unmount 移除。
 * 展开（open-method）经 ctx.emit 交还宿主抽屉，root 内 stopPropagation 防止宿主全局委托二次处理；
 * emit 契约需主助手确认/接线，见交付说明「需要补充」。
 * 标记与文案逐项对齐 app.js 旧 viewMethods / methodCard；旧 fallback 保留，由主助手验收后再删。
 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'methods',
    title: '方法',
    route: '#methods',
    kind: 'view',
    styleSlot: 'K1',
    data: ['methods'],
    version: '1.0.0'
  };

  const KINDS = ['全部', '想全', '拆清', '验收'];
  const FALLBACK_LABEL = { diverge: '想全', structure: '拆清', validate: '验收' };
  const FALLBACK_COLOR = { diverge: 'violet', structure: 'blue', validate: 'teal' };

  let root = null;
  let methods = [];
  let labels = FALLBACK_LABEL;
  let colors = FALLBACK_COLOR;
  let emit = null;
  let kind = '全部';   // 模块内筛选态（宿主 state.methodKind 的镜像，见交付说明）
  let cursor = 0;      // 「换一个」游标（对齐 state.methodCursor 语义）
  let onClick = null;

  function mount(host, ctx) {
    root = host;
    const data = (ctx && ctx.data) || {};
    // 兼容两种注入形状：数组本体，或 DATA.methods 同构的 { methods: [...] }
    methods = Array.isArray(data.methods) ? data.methods
      : (data.methods && Array.isArray(data.methods.methods) ? data.methods.methods : []);
    labels = data.labels || FALLBACK_LABEL;
    colors = data.colors || FALLBACK_COLOR;
    emit = (ctx && typeof ctx.emit === 'function') ? ctx.emit : null;
    kind = (data.methodKind && KINDS.indexOf(data.methodKind) >= 0) ? data.methodKind : '全部';
    cursor = Number(data.methodCursor) || 0;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render();
    onClick = handleClick;
    root.addEventListener('click', onClick);
  }

  function unmount(host) {
    const r = host || root;
    if (r && onClick) r.removeEventListener('click', onClick);
    onClick = null;
    if (r) {
      r.innerHTML = '';
      delete r.dataset.wbModule;
      delete r.dataset.wbSlot;
    }
    root = null; methods = []; emit = null;
    labels = FALLBACK_LABEL; colors = FALLBACK_COLOR;
    kind = '全部'; cursor = 0;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function labelOf(m) { return labels[m.action] || FALLBACK_LABEL[m.action] || m.action; }
  function colorOf(m) { return colors[m.action] || FALLBACK_COLOR[m.action] || 'blue'; }
  function methodById(id) { return methods.find(m => m.id === id) || null; }
  function filtered() { return methods.filter(m => kind === '全部' || labelOf(m) === kind); }

  /* 与旧 methodCard（app.js:870-877）逐字同构 */
  function methodCard(m) {
    return `<button class="card hover method-card" data-action="open-method" data-id="${esc(m.id)}" style="text-align:left">
    <div class="top"><span class="pill ${colorOf(m)}">${esc(labelOf(m))}</span><span class="pill">${esc(m.kind)}</span></div>
    <h3>${esc(m.title)}</h3>
    <p>${esc(m.when)}</p>
    <div class="foot"><span>${(m.steps || []).length} 步</span><span>展开 →</span></div>
  </button>`;
  }

  /* 与旧 viewMethods（app.js:878-898）同构；筛选态用模块内 kind；页头 actions 末尾多一个「换一个」按钮（新增，见交付说明） */
  function render() {
    const list = filtered();
    const meta = {
      '全部': '三动作看全部方法',
      '想全': '先生产候选，避免漏项',
      '拆清': '把问题拆到能动手',
      '验收': '用反例和证据收口'
    };
    const countOf = k => k === '全部' ? methods.length : methods.filter(m => labelOf(m) === k).length;
    const kindTiles = KINDS.map(k => `<button type="button" class="method-kind${kind === k ? ' on' : ''}" data-action="filter-method" data-kind="${k}" aria-pressed="${kind === k}">
      <span class="method-kind-head"><b>${k}</b><i>${countOf(k)} 条</i></span>
      <small>${meta[k] || ''}</small>
    </button>`).join('');
    return `
  <section class="page methods-page">
    <div class="method-top">
      ${kindTiles}
      <button type="button" class="btn ghost small method-next" data-action="next-method">换一个</button>
    </div>
    <div class="card method-board">
      <div class="method-board-head">
        <div><h2>${kind === '全部' ? '全部方法' : esc(kind) + ' · 方法'}</h2><span class="pill teal">${list.length} 条</span></div>
        <span class="method-board-tip" data-ex>点方法卡展开步骤；上方三动作可直接筛选，也可从任意页调起「全部功能」。</span>
      </div>
      <div class="grid g4 method-grid">${list.map(methodCard).join('')}</div>
    </div>
  </section>`;
  }

  function repaint() { if (root) root.innerHTML = render(); }

  /* ===== 三个行为处理函数（验收项） ===== */

  /* 三动作筛选：对齐 handleAction 'filter-method'（app.js:2138） */
  function onFilterMethod(el) {
    const k = el.dataset.kind;
    if (KINDS.indexOf(k) < 0) return;
    kind = k;
    repaint();
    if (emit) emit('filter-method', { kind: kind }); // 通知宿主同步 state.methodKind（契约待确认）
  }

  /* 方法卡展开：对齐 handleAction 'open-method' → openMethod（app.js:2169）。
   * 抽屉在 root 外（#drawer），本模块不自建全局 DOM，经 emit 交还宿主。 */
  function onOpenMethod(el) {
    const m = methodById(el.dataset.id);
    if (!m) return;
    if (emit) emit('open-method', { id: m.id });
  }

  /* 换一个：对齐 handleAction 'next-method'（app.js:2185）的游标语义。
   * 旧 methods 页无此按钮（现仅 today 页今日方法卡有）；本模块页头 actions 末尾已加同语义按钮，
   * 点击推进游标并展开对应方法（day+cursor 取模，与 methodOfDay 同式）；如不认可可删按钮与本函数，不影响其余行为。 */
  function onNextMethod() {
    if (!methods.length) return;
    cursor++;
    const day = Math.floor(Date.now() / 86400000);
    const m = methods[(day + cursor) % methods.length];
    if (emit) emit('method-cursor', { cursor: cursor });
    if (emit) emit('open-method', { id: m.id });
  }

  function handleClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el || !root || !root.contains(el)) return;
    const action = el.dataset.action;
    if (action !== 'filter-method' && action !== 'open-method' && action !== 'next-method') return;
    // 阻断宿主 document 级委托，避免同一动作被 handleAction 二次处理
    e.stopPropagation();
    if (action === 'filter-method') return onFilterMethod(el);
    if (action === 'open-method') return onOpenMethod(el);
    if (action === 'next-method') return onNextMethod();
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
