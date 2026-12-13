/* module: today | M2 总览页视图模块（一个文件一个模块）
   2026-12-11：加「今日推进」推荐窗口（必修一进度轮播）与可拖动 / 可收起的模块面板。 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'today',
    title: '总览',
    route: '#today',
    kind: 'view',
    styleSlot: 'K1',
    data: ['tasks', 'review', 'methodOfDay', 'pins'],
    version: '1.1.0'
  };

  const ORDER_KEY = 'wb-dash-today-order';
  const HIDE_KEY = 'wb-dash-today-hidden';
  const BLOCK_NAME = { tasks: '今日任务', dock: '总览快捷', method: '今日方法', practice: '继续练习', review: '今日复习' };
  const DEFAULT_ORDER = ['tasks', 'dock', 'method', 'practice', 'review'];
  const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };

  let recIdx = 0;
  let recTimer = 0;

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    initDash(root, ctx);
    recIdx = daySeed();
    clearInterval(recTimer);
    recTimer = setInterval(() => {
      const box = root.querySelector('#recCard');
      if (!box) return;
      recIdx += 1;
      box.innerHTML = recHtml(ctx, recIdx);
    }, 15000);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-rec-next]');
      if (!b) return;
      recIdx += 1;
      const box = root.querySelector('#recCard');
      if (box) box.innerHTML = recHtml(ctx, recIdx);
    });
  }

  function unmount(root) {
    clearInterval(recTimer);
    recTimer = 0;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  /* ---------- 今日推进：七科 + 系统，共 8 条；按日期换起始位置 ---------- */
  const SYS_ENTRY = {
    s: 'SYS',
    chap: '系统工程：把今天卡住的地方记成一条待办',
    todo: '挑一处不顺手的地方，写清「在哪页、点了什么、期望怎样」，进未完成清单',
    method: 'think.system'
  };
  function daySeed() {
    const d = new Date();
    return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  }
  function recPool() {
    const cur = window.WB_CURRICULUM;
    if (!cur || !cur.months) return [];
    const m = new Date().getMonth() + 1;
    const base = cur.months[m] || cur.months[9] || [];
    return base.concat([SYS_ENTRY]);
  }

  function recHtml(ctx, idx) {
    const pool = recPool();
    if (!pool.length) return '';
    const pos = ((idx % pool.length) + pool.length) % pool.length;
    const it = pool[pos];
    const method = ctx.data.methodById(it.method);
    const isSys = it.s === 'SYS';
    const name = isSys ? '系统' : (SUBJECT_NAME[it.s] || it.s);
    return `
      <div class="rec-head">
        <div><span class="pill blue">今日推进</span><span class="rec-date">${ctx.helpers.todayText()} · 必修一进度 · 第 ${pos + 1}/${pool.length} 条</span></div>
        <div class="rec-acts">
          <button class="btn ghost small" data-rec-next>换一个</button>
          ${isSys
            ? `<button class="btn small" data-nav="build">进建设区</button>`
            : `<button class="btn small" data-action="open-subject" data-subject="${it.s}">进入${ctx.helpers.esc(name)}</button>`}
        </div>
      </div>
      <div class="rec-body">
        <div class="rec-main">
          <div class="rec-sub">${ctx.helpers.esc(name)} · 现在大概在学</div>
          <div class="rec-chap">${ctx.helpers.esc(it.chap)}</div>
          <div class="rec-todo"><b>今天可做</b><span>${ctx.helpers.esc(it.todo)}</span></div>
        </div>
        <div class="rec-side">
          <div class="rec-sub">这一条配的方法</div>
          ${method ? `<button class="rec-method" data-action="open-method" data-id="${ctx.helpers.esc(method.id)}">
            <b>${ctx.helpers.esc(method.title)}</b>
            <small>${ctx.helpers.esc((method.when || '').slice(0, 46))}</small>
          </button>` : '<div class="rec-method is-empty"><b>未配方法</b><small>到方法页自选</small></div>'}
          <div class="rec-dots">${pool.map((x, i) => `<i class="${i === pos ? 'on' : ''}"></i>`).join('')}</div>
        </div>
      </div>`;
  }

  /* ---------- 模块面板：拖动排序 + 收起 / 恢复 ---------- */
  function readOrder() {
    try {
      const raw = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
      const got = raw.filter(k => DEFAULT_ORDER.includes(k));
      return got.concat(DEFAULT_ORDER.filter(k => !got.includes(k)));
    } catch (e) { return DEFAULT_ORDER.slice(); }
  }
  function readHidden() {
    try {
      const raw = JSON.parse(localStorage.getItem(HIDE_KEY) || '[]');
      return raw.filter(k => DEFAULT_ORDER.includes(k));
    } catch (e) { return []; }
  }
  function saveOrder(order) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) {} }
  function saveHidden(list) { try { localStorage.setItem(HIDE_KEY, JSON.stringify(list)); } catch (e) {} }

  function initDash(root, ctx) {
    const dash = root.querySelector('#wbDash');
    if (!dash) return;
    const order = readOrder();
    const hidden = readHidden();
    order.forEach(k => {
      const el = dash.querySelector(`.dash-block[data-block="${k}"]`);
      if (!el) return;
      if (hidden.includes(k)) el.remove();
      else dash.appendChild(el);
    });

    const bar = root.querySelector('#dashBar');
    if (!dash.querySelector('.dash-block[data-block="review"]')) dash.classList.add('no-review');
    const paintBar = () => {
      const now = readHidden();
      if (!bar) return;
      bar.innerHTML = now.length
        ? `<span class="dash-hint">已收起</span>${now.map(k => `<button class="btn ghost small" data-dash-restore="${k}">＋ ${BLOCK_NAME[k]}</button>`).join('')}`
        : '<span class="dash-hint">拖动块左上角手柄可换位置；点「收起」把它挪出第一屏</span>';
    };
    paintBar();

    /* 每块可自选皮肤：默认 / 冷光 / 台账 / 苏式，存 wb-dash-skin */
    const SKIN_KEY = 'wb-dash-skin';
    const SKINS = ['default', 'cold', 'ledger', 'soviet'];
    const readSkins = () => { try { return JSON.parse(localStorage.getItem(SKIN_KEY) || '{}') || {}; } catch (e) { return {}; } };
    const skins = readSkins();
    const applySkin = block => {
      const s = skins[block.dataset.block] || 'default';
      if (s === 'default') block.removeAttribute('data-skin');
      else block.dataset.skin = s;
    };

    dash.querySelectorAll('.dash-block').forEach(block => {
      applySkin(block);
      const skinBtn = block.querySelector('[data-dash-skin]');
      if (skinBtn) {
        skinBtn.title = '换这一块的风格：默认 / 冷光 / 台账 / 苏式';
        skinBtn.addEventListener('click', e => {
          e.stopPropagation();
          const cur = skins[block.dataset.block] || 'default';
          const next = SKINS[(SKINS.indexOf(cur) + 1) % SKINS.length];
          skins[block.dataset.block] = next;
          try { localStorage.setItem(SKIN_KEY, JSON.stringify(skins)); } catch (err) {}
          applySkin(block);
        });
      }
      block.setAttribute('draggable', 'true');
      block.addEventListener('dragstart', e => {
        if (e.target.closest('a,input,select,textarea,audio')) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', block.dataset.block);
        e.dataTransfer.effectAllowed = 'move';
        block.classList.add('is-dragging');
        document.body.classList.add('is-dragging-block');
      });
      block.addEventListener('dragend', () => {
        block.classList.remove('is-dragging');
        document.body.classList.remove('is-dragging-block');
        saveOrder([...dash.querySelectorAll('.dash-block')].map(el => el.dataset.block));
      });
      block.addEventListener('dragover', e => {
        e.preventDefault();
        const dragging = dash.querySelector('.is-dragging');
        if (!dragging || dragging === block) return;
        const r = block.getBoundingClientRect();
        const after = (e.clientY - r.top) > r.height / 2;
        dash.insertBefore(dragging, after ? block.nextSibling : block);
      });
      const hideBtn = block.querySelector('[data-dash-hide]');
      if (hideBtn) hideBtn.addEventListener('click', () => {
        const list = readHidden();
        if (!list.includes(block.dataset.block)) list.push(block.dataset.block);
        saveHidden(list);
        block.remove();
        paintBar();
      });
      if (block.querySelector('[data-dash-hide]')) block.querySelector('[data-dash-hide]').title = `收起「${BLOCK_NAME[block.dataset.block]}」`;
    });

    /* 空格处也能落：按指针位置找最近的面板，压在上半插前、下半插后 */
    dash.addEventListener('dragover', e => {
      const dragging = dash.querySelector('.is-dragging');
      if (!dragging) return;
      e.preventDefault();
      const others = [...dash.querySelectorAll('.dash-block:not(.is-dragging)')];
      if (!others.length) return;
      let target = others[0], best = Infinity;
      others.forEach(b => {
        const r = b.getBoundingClientRect();
        const d = Math.abs(e.clientY - (r.top + r.height / 2)) * 2 + Math.abs(e.clientX - (r.left + r.width / 2));
        if (d < best) { best = d; target = b; }
      });
      const r = target.getBoundingClientRect();
      const after = (e.clientY - r.top) > r.height / 2;
      dash.insertBefore(dragging, after ? target.nextSibling : target);
    });

    if (bar) bar.addEventListener('click', e => {
      const b = e.target.closest('[data-dash-restore]');
      if (!b) return;
      const k = b.dataset.dashRestore;
      saveHidden(readHidden().filter(x => x !== k));
      mount(root, ctx);
    });
  }

  function render(ctx){
    const p = ctx.data.progress(), m = ctx.data.methodOfDay;
    const next = ctx.data.tasks.find(t => !t.done);
    const due = ctx.data.reviewDue();
    const head = k => `<div class="dash-grip" draggable="true" title="拖动排序">⠿</div>
        <button class="dash-skin" data-dash-skin title="换这一块的风格">◐</button>
        <button class="dash-x" data-dash-hide title="收起">×</button>`;

    return `
  <section class="page overview">
    <div class="overview-hero">
      <svg class="hero-flow" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="flowA" x1="0" y1="0" x2="1" y2="0">
            <stop class="flow-stop-a" offset="0" stop-opacity="0"/>
            <stop class="flow-stop-a" offset=".28" stop-opacity=".62"/>
            <stop class="flow-stop-b" offset=".72" stop-opacity=".62"/>
            <stop class="flow-stop-b" offset="1" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path class="flow-line" d="M-10 170 C 90 130, 170 198, 275 158 S 440 80, 545 122 S 610 165, 660 138"/>
        <path class="flow-line flow-b" d="M-10 196 C 100 160, 200 210, 320 172 S 480 110, 580 146 S 625 176, 660 158"/>
      </svg>
      <div class="overview-copy">
        <div class="kicker">一体 · 总览 · ${ctx.helpers.esc(ctx.helpers.todayText())}</div>
        <h1>总览</h1>
        <p>今天只做三件事：把任务做完、把练习做一组、把到期卡复习掉。待办和常用工具都放在前面，其他入口在左侧栏。</p>
        <div class="overview-actions">
          <button class="btn" data-action="focus-next">开始下一件</button>
          <button class="btn ghost" data-nav="practice">继续练习</button>
          <button class="btn ghost" data-action="start-review">复习到期</button>
        </div>
      </div>
      <div class="overview-stats">
        <div class="overview-stat">
          <span>今日进度</span><b>${p.pct}%</b>
          <i class="progress-line"><em style="width:${p.pct}%"></em></i>
          <small>已完成 ${p.done} / ${p.total} 件</small>
        </div>
        <div class="overview-stat">
          <span>下一件</span><b class="stat-text">${next ? ctx.helpers.esc(next.title) : (ctx.data.tasks.length ? '今日已收口' : '先加一项')}</b>
          <small>${next ? (next.minutes || 15) + ' 分钟 · 点开始即计时' : '任务由你定'}</small>
        </div>
        <div class="overview-stat">
          <span>练习正确率</span><b>${p.practice.answered ? p.practice.pct + '%' : '待开始'}</b>
          <small>${p.practice.answered ? '做一组，自动回写任务' : '一组 5 题，先做再算'}</small>
        </div>
      </div>
    </div>

    <section class="rec-card" id="recCard">${recHtml(ctx, 0)}</section>

    <div class="dash-bar" id="dashBar"></div>
    <div class="dash" id="wbDash">
      <div class="dash-block" data-block="tasks">
        ${head('tasks')}
        <div class="card today-panel">
          <div class="section-title"><h2>今日任务</h2><p>数量由你定 · 只放日循环</p></div>
          <div class="progress"><i style="width:${p.pct}%"></i></div>
          <div class="progress-meta"><span>已完成 ${p.done} 件</span><span>${p.pct}%</span></div>
          <div class="tasks">
            ${ctx.data.tasks.length ? ctx.data.tasks.map(t => `
              <div class="task ${t.done ? 'done' : ''}">
                <button class="check" data-action="toggle-task" data-id="${ctx.helpers.esc(t.id)}" title="完成">✓</button>
                <div class="task-main"><b>${ctx.helpers.esc(t.title)}</b><span>${ctx.helpers.esc(t.note || '')}${t.cardId ? ' · 卡：' + ctx.helpers.esc(((ctx.data.cards || []).find(c => c.id === t.cardId) || {}).title || t.cardId) : ''} · ${t.minutes || 15} 分钟</span></div>
                <span class="tag">${ctx.helpers.esc(ctx.data.labels[(ctx.data.methodById(t.method)||{}).action] || '任务')}</span>
                <button class="btn ghost small" data-action="start-task" data-id="${ctx.helpers.esc(t.id)}">开始</button>
                <button class="del" data-action="delete-task" data-id="${ctx.helpers.esc(t.id)}" title="删除这项">×</button>
              </div>`).join('') : `<div class="empty"><b>今天还没有任务</b><span>先加一件十五分钟能收口的事，做完再添下一件。</span><button class="btn" data-action="add-task">＋ 新增第一项</button></div>`}
          </div>
          <div class="task-add"><button class="btn ghost small" data-action="add-task">＋ 新增任务</button><span class="footnote">想加几件就加几件，也可以随时删。</span></div>
        </div>
      </div>

      <div class="dash-block" data-block="dock">
        ${head('dock')}
        <div class="card shortcut-dock">
          <div class="section-title">
            <div><h2>总览快捷</h2><p>常用工具、本科视图与板块，固定后出现在最前面</p></div>
            <div class="section-actions"><span id="pinCountInline">${ctx.data.pins.length} 项</span><button class="btn ghost small" data-action="manage-pins">管理快捷</button></div>
          </div>
          <div class="pin-grid" id="pinDockInner">${ctx.helpers.pinGridHtml()}</div>
        </div>
      </div>

      <div class="dash-block" data-block="method">
        ${head('method')}
        <div class="card method-of-day">
          <div class="top"><span class="pill ${ctx.data.colors[m.action] || 'blue'}">${ctx.helpers.esc(ctx.data.labels[m.action] || m.action)}</span><span class="pill">今日方法</span></div>
          <div class="big">${ctx.helpers.esc(m.title)}</div>
          <p class="footnote">${ctx.helpers.esc(m.when)}</p>
          <div class="steps">${(m.steps || []).slice(0,3).map((s,i)=>`<div><i>0${i+1}</i><span>${ctx.helpers.esc(s)}</span></div>`).join('')}</div>
          <div class="hero-actions" style="margin-top:4px">
            <button class="btn small" data-action="open-method" data-id="${ctx.helpers.esc(m.id)}">展开</button>
            <button class="btn ghost small" data-action="next-method">换一个</button>
          </div>
        </div>
      </div>

      <div class="dash-block" data-block="practice">
        ${head('practice')}
        <div class="card status-mini">
          <div class="section-title"><h2>继续练习</h2><p>从错题或薄弱学科开始</p></div>
          <div class="mini">
            <div class="mini-row"><span>已做</span><b>${p.practice.answered} 题</b></div>
            <div class="mini-row"><span>正确率</span><b>${p.practice.answered ? p.practice.pct + '%' : '待开始'}</b></div>
            <div class="mini-row"><span>错题</span><b>${p.practice.wrong} 道</b></div>
          </div>
          <div class="hero-actions" style="margin-top:10px"><button class="btn small" data-nav="practice">开始一组</button></div>
        </div>
      </div>

      ${due.length ? `<div class="dash-block" data-block="review">
        ${head('review')}
        <div class="card review-panel">
          <div class="section-title"><h2>今日复习</h2><p>到期 ${due.length} 张 · 先看最该回看的</p></div>
          ${due.slice(0,5).map(x => `<div class="review-line"><span class="pill blue">${ctx.helpers.esc(x.card.subject)}</span><b>${ctx.helpers.esc(x.card.title)}</b><small>${ctx.helpers.esc(x.card.board)}</small><button class="btn ghost small" data-action="open-card-page" data-id="${ctx.helpers.esc(x.card.id)}">复习</button></div>`).join('')}
        </div>
      </div>` : ''}
    </div>

  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
