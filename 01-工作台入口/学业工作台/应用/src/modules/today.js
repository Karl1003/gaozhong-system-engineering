/* module: today | M2 今天页视图模块（一个文件一个模块） */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'today',
    title: '总览',
    route: '#today',
    kind: 'view',
    styleSlot: 'K1',
    data: ['tasks', 'review', 'methodOfDay', 'pins'],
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

function render(ctx){
  const p = ctx.data.progress(), m = ctx.data.methodOfDay;
  const next = ctx.data.tasks.find(t => !t.done);
  return `
  <section class="page overview">
    <div class="overview-hero">
      <svg class="hero-flow" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="heroFlowGrad" x1="0" y1="0" x2="1" y2="0">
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
        </div>
        <div class="overview-stat">
          <span>下一件</span><b class="stat-text">${next ? ctx.helpers.esc(next.title) : (ctx.data.tasks.length ? '今日已收口' : '先加一项')}</b>
          <small>${next ? `${next.minutes || 15} 分钟 · 从最小一步开始` : '任务由你定'}</small>
        </div>
        <div class="overview-stat">
          <span>练习正确率</span><b>${p.practice.answered ? p.practice.pct + '%' : '待开始'}</b>
          <small>${p.practice.answered ? `${p.practice.answered} 题 · 错题 ${p.practice.wrong} 道` : '做一组，自动回写任务'}</small>
        </div>
      </div>
    </div>

    <div class="overview-grid">
      <div class="card today-panel wb-soviet">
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

      <div class="stack">
        <div class="card shortcut-dock">
          <div class="section-title">
            <div><h2>总览快捷</h2><p>常用工具、本科视图与板块，固定后出现在最前面</p></div>
            <div class="section-actions"><span id="pinCountInline">${ctx.data.pins.length} 项</span><button class="btn ghost small" data-action="manage-pins">管理快捷</button></div>
          </div>
          <div class="pin-grid" id="pinDockInner">${ctx.helpers.pinGridHtml()}</div>
        </div>
        <div class="card method-of-day wb-soviet">
          <div class="top"><span class="pill ${ctx.data.colors[m.action] || 'blue'}">${ctx.helpers.esc(ctx.data.labels[m.action] || m.action)}</span><span class="pill">今日方法</span></div>
          <div class="big">${ctx.helpers.esc(m.title)}</div>
          <p class="footnote">${ctx.helpers.esc(m.when)}</p>
          <div class="steps">${(m.steps || []).slice(0,3).map((s,i)=>`<div><i>0${i+1}</i><span>${ctx.helpers.esc(s)}</span></div>`).join('')}</div>
          <div class="hero-actions" style="margin-top:4px">
            <button class="btn small" data-action="open-method" data-id="${ctx.helpers.esc(m.id)}">展开</button>
            <button class="btn ghost small" data-action="next-method">换一个</button>
          </div>
        </div>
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
    </div>

    ${ctx.data.reviewDue().length ? `<div class="card review-panel">
      <div class="section-title"><h2>今日复习</h2><p>到期 ${ctx.data.reviewDue().length} 张 · 先看最该回看的</p></div>
      ${ctx.data.reviewDue().slice(0,5).map(x => `<div class="review-line"><span class="pill blue">${ctx.helpers.esc(x.card.subject)}</span><b>${ctx.helpers.esc(x.card.title)}</b><small>${ctx.helpers.esc(x.card.board)}</small><button class="btn ghost small" data-action="open-card-page" data-id="${ctx.helpers.esc(x.card.id)}">复习</button></div>`).join('')}
    </div>` : ''}

  </section>`;
}

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
