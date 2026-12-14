(function (WB) {
  'use strict';

  const manifest = {
    id: 'card',
    title: '知识卡',
    route: '#card',
    kind: 'view',
    styleSlot: 'K1',
    data: ['card'],
    version: '1.0.0'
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

  function render(ctx) {
    const d = (ctx && ctx.data && ctx.data.card) || {};
    const c = d.card;
    const e = ctx.helpers.esc;
    if (!c) {
      return `<section class="page"><div class="page-head"><div><div class="kicker">知识库 · 卡片</div><h1>卡片未找到</h1><div class="sub">这个地址没有对应的卡片。</div></div><div class="actions"><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div></div></section>`;
    }
    const b = d.board;
    const qs = d.questions || [];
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
    <div class="grid g2 reading" data-reading="card:${esc(c.id)}">${ctx.helpers.cardBodyHtml(c, d.item, !!d.loaded)}</div>
    <div class="section-title"><h2>同板块题目</h2><p>${qs.length ? '前 8 道，可直接开练' : '本板块暂无题目'}</p></div>
    <div class="grid g4">${qs.length ? qs.map(q => `<button class="card hover" data-action="practice-one" data-id="${e(q.no)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${e((q.q || q.stem || '本题').slice(0, 38))}</h3><div class="meta"><span>${e(q.type || '')}</span><span>${e(q.lv || '')}</span><span>开始 →</span></div></button>`).join('') : `<div class="card"><h3>本板块暂无题目</h3><p class="footnote">不影响看卡与回板块。</p></div>`}</div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
