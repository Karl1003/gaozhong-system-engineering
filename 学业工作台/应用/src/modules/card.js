(function (WB) {
  'use strict';

  const manifest = {
    id: 'card',
    title: '知识卡',
    route: '#card',
    kind: 'view',
    styleSlot: 'K1',
    data: ['card'],
    version: '1.1.0'
  };

  function mount(root, ctx) {
    const d = (ctx && ctx.data && ctx.data.card) || {};
    if (typeof d.load === 'function') d.load();
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
  }

  function unmount(root) {
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  function briefHtml(c, e) {
  const b = (window.WB_CARD_BRIEF || {})[c.id];
  if (!b) return '';
  const figIds = Array.isArray(b.figure) ? b.figure : (b.figure ? [b.figure] : []);
  const figHtml = figIds.map((id) => (typeof figureBlock === 'function' ? figureBlock(id, c.title) : '')).join('');
  const figs = figHtml ? `<details class="wb-brief-figs"><summary>配图 · ${figIds.length} 张（按需展开）</summary>${figHtml}</details>` : '';
  const lines = (b.lines || []).map((t) => `<li>${e(t)}</li>`).join('');
  const res = (b.resources || []).map((no) => {
    const r = (window.WB_RESOURCES || {})[no];
    if (!r) return '';
    const span = r.startEnd ? ` · 看 ${e(r.startEnd)}` : '';
    return `<li><a href="${e(r.url)}" target="_blank" rel="noopener noreferrer">${e(r.title)}</a><span class="footnote">${e(r.platform)} · ${e(r.duration)}${span} · ${e(r.usage)} · ${e(r.license)}</span></li>`;
  }).join('');
  return `<div class="card wb-brief" data-card-brief="${e(c.id)}">
      <div class="section-title"><h2>这张卡在说什么</h2><p>三行话，读完能复述</p></div>
      <ul class="brief-lines">${lines}</ul>
      <div class="brief-judge"><span class="pill teal">判据</span><p>${e(b.judge)}</p></div>
      ${figs}
      ${res ? `<div class="section-title"><h2>外部讲解</h2><p>看别人怎么讲，不在本卡复述</p></div><ul class="brief-res">${res}</ul>` : ''}
    </div>`;
}

function render(ctx) {
    const d = (ctx && ctx.data && ctx.data.card) || {};
    const c = d.card;
    const e = ctx.helpers.esc;
    if (!c) {
      return `<section class="page"><div class="page-head"><div><div class="kicker">知识库 · 卡片</div><h1>卡片未找到</h1><div class="sub">这个地址没有对应的卡片。</div></div><div class="actions"><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div></div></section>`;
    }
    const b = d.board;
    const qs = d.questions || [];
    const ownTools = Array.isArray(c.tools) && c.tools.length ? c.tools : null;
    const tools = ownTools || (b && Array.isArray(b.tools) ? b.tools : []);
    const toolsWhy = ownTools ? '这张卡专用的工具，点开在本页内展开' : '这张卡所在板块要用到的工具，点开在本页内展开';
    const shadowUrl = d.shadowUrl || '';
    const bk = (window.__CARD_BOOK__ || {})[c.id] || null;
    const bkLine = bk ? [bk.book, bk.sec || bk.chap].filter(Boolean).join(' · ') : '';
    const bkPill = bk ? `<span class="pill amber" title="${e([bk.book, bk.chap, bk.sec].filter(Boolean).join(' · '))}">${e(bkLine)}</span>` : '';
    return `
  <section class="page">
    <nav class="own-crumb" aria-label="归属链">
      <button class="own-step" data-nav="knowledge">解行相应</button><span class="own-sep">›</span>
      <button class="own-step" data-action="open-subject" data-subject="${e(d.subjectCode || '')}">${e(c.subject)}</button><span class="own-sep">›</span>
      ${b ? `<button class="own-step" data-action="open-board-page" data-id="${e(b.id)}">${e(c.board)}</button>` : `<span class="own-step">${e(c.board)}</span>`}
      <span class="own-sep">›</span>
      <span class="own-here">${e(c.title)}</span><span class="own-sep">›</span>
      <span class="own-leaf">知识卡</span>
    </nav>
    <div class="page-head">
      <div><div class="kicker">知识库 · ${e(c.subject)} · 卡片</div><h1>${e(c.title)}</h1><div class="sub">${e(c.board)} · 知识卡</div></div>
      <div class="actions"><span class="pill blue">${e(c.subject)}</span><span class="pill teal">${e(c.board)}</span>${bkPill}<button class="btn small" data-action="export-card" data-id="${e(c.id)}">⤓ 导出这张卡</button>${b ? `<button class="btn ghost small" data-action="open-board-page" data-id="${e(b.id)}">进入板块</button>` : ''}${shadowUrl ? `<button class="btn ghost small" data-action="open-url" data-url="${e(shadowUrl)}">查看原文</button>` : ''}<button class="btn ghost small" data-action="open-card" data-board="${e(c.bid)}" data-card="${e(c.id)}">在抽屉中看</button></div>
    </div>
    <div class="review-mark">
      <span class="pill teal">复习</span>
      <button class="btn small" data-action="review-remember" data-id="${e(c.id)}">记住了</button>
      <button class="btn ghost small" data-action="review-forget" data-id="${e(c.id)}">没记住</button>
      <span class="state">${e(d.reviewStatus || '')}</span>
    </div>
    ${briefHtml(c, e)}
    ${tools.length ? `<div class="section-title"><h2>工具</h2><p>${toolsWhy}</p></div><div class="grid g4">${tools.map(t => `<button class="card hover" data-action="open-tool" data-id="${e(t.id)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${e(t.title)}</h3><p>${e(t.why || '')}</p><div class="meta"><span>${e(t.id)}</span><span>打开 →</span></div></button>`).join('')}</div>` : ''}
    <details class="wb-detail"><summary>详述（题面级材料，平时收起）</summary>
      <div class="grid g2 reading" data-reading="card:${esc(c.id)}">${ctx.helpers.cardBodyHtml(c, d.item, !!d.loaded)}</div>
    </details>
    <div class="section-title"><h2>同板块题目</h2><p>${qs.length ? '前 8 道，可直接开练' : '本板块暂无题目'}</p></div>
    <div class="grid g4">${qs.length ? qs.map(q => `<button class="card hover" data-action="practice-one" data-id="${e(q.no)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${e((q.q || q.stem || '本题').slice(0, 38))}</h3><div class="meta"><span>${e(q.type || '')}</span><span>${e(q.lv || '')}</span><span>开始 →</span></div></button>`).join('') : `<div class="card"><h3>本板块暂无题目</h3><p class="footnote">不影响看卡与回板块。</p></div>`}</div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
