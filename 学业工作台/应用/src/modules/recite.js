/* module: recite | 必背篇目独立视图：原文、注释、译文、句式、朗读与间隔复习 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'recite',
    title: '背诵',
    route: '#recite',
    kind: 'view',
    styleSlot: 'K1',
    data: ['templates'],
    version: '1.0.0'
  };

  let activeFilter = 'all';

  function esc(ctx, s) {
    return ctx && ctx.helpers && typeof ctx.helpers.esc === 'function' ? ctx.helpers.esc(s) : String(s == null ? '' : s);
  }

  function listOf() {
    const raw = ((window.WB_TEMPLATES || {}).list || []).filter(t => (t.kind || '') === '背诵');
    const extra = window.WB_RECITE_EXTRA || {};
    return raw.map(t => {
      const ex = extra[t.title];
      return ex ? Object.assign({}, t, ex, { todo: '' }) : t;
    });
  }

  function statusOf(t, reciteOf, reciteDue) {
    if (!reciteOf(t)) return 'due';
    return reciteDue(t) ? 'due' : 'done';
  }

  function stateLabel(t, reciteOf, reciteDue) {
    const r = reciteOf(t);
    if (!r) return '<span class="pill amber">未背</span>';
    if (reciteDue(t)) return '<span class="pill rose">今天该背</span>';
    return `<span class="pill teal">已背 ${r.n} 次</span>`;
  }

  function notesHtml(t, e) {
    const notes = t.notes || [];
    if (!notes.length) return '';
    return `<details class="bibei-notes"><summary>注释 ${notes.length} 条 · 点原文带下划线的词可跳到注释</summary>
      <ol class="note-list">${notes.map((n, i) => `<li id="n-${e(t.id)}-${i}"><b>${e(n.w)}</b>${e(n.d)}</li>`).join('')}</ol>
    </details>`;
  }

  function bodyHtml(t, e) {
    const text = t.text || [];
    if (!text.length) {
      return `<div class="recite-missing"><b>原文待补</b><span>先把下面的抓手背下来；原文补齐后会自动合并到本页。</span></div>
        <ul class="tpl-list">${(t.items || []).map(x => `<li>${e(x)}</li>`).join('')}</ul>`;
    }
    const notes = t.notes || [];
    const grams = t.gram || [];
    return `${notesHtml(t, e)}
      <div class="bibei-text">${text.map(p => `<p>${typeof glossify === 'function' ? glossify(p, notes, t.id) : e(p)}</p>`).join('')}</div>
      ${(t.trans || []).length ? `<details class="bibei-more"><summary>译文</summary><div class="bibei-trans">${t.trans.map(p => `<p>${e(p)}</p>`).join('')}</div></details>` : ''}
      ${grams.length ? `<details class="bibei-more"><summary>特殊句式与翻译考点 ${grams.length} 条</summary>
        <div class="bibei-gram">${grams.map(g => `<div class="gram-row"><div class="gq">${e(g.q)}</div><div class="gk">${e(g.g)}</div><div class="gx">${e(g.x)}</div></div>`).join('')}</div>
      </details>` : ''}
      ${(t.items || []).length ? `<details class="bibei-more"><summary>背诵抓手 ${t.items.length} 条</summary><ul class="tpl-list">${t.items.map(x => `<li>${e(x)}</li>`).join('')}</ul></details>` : ''}`;
  }

  function cardHtml(t, ctx, idx, reciteOf, reciteDue) {
    const e = s => esc(ctx, s);
    const state = statusOf(t, reciteOf, reciteDue);
    const notes = t.notes || [];
    const grams = t.gram || [];
    const r = reciteOf(t);
    const dueNow = reciteDue(t);
    const titleAttr = encodeURIComponent(t.title || '');
    const openAttr = dueNow && idx === 0 ? ' open' : '';
    return `<article class="bibei-card recite-item" data-rec-item data-rec-state="${state}" data-rec-title="${titleAttr}">
      <div class="recite-head">
        <div class="recite-title">
          ${stateLabel(t, reciteOf, reciteDue)}
          <h2>${e(t.title)}</h2>
          <p class="recite-hook">${e(t.hook || '')}</p>
          <span class="recite-meta">${(t.text || []).length ? (t.text || []).length + ' 段原文' : '原文待补'} · ${notes.length} 条注释 · ${grams.length} 条句式考点${r ? ` · 上次 ${e(r.seen || '')}` : ''}</span>
        </div>
        <div class="recite-actions">
          ${reciteBtn(t)}
          <button class="btn ghost small" data-action="speak-tpl" data-title="${titleAttr}">▶ 朗读</button>
        </div>
      </div>
      <details class="recite-full"${openAttr}>
        <summary>${(t.text || []).length ? '展开原文、注释、译文与考点' : '看抓手（原文待补）'}</summary>
        <div class="recite-full-body">${bodyHtml(t, e)}</div>
      </details>
    </article>`;
  }

  function render(ctx) {
    const e = s => esc(ctx, s);
    const list = listOf();
    const reciteOf = typeof window.reciteOf === 'function' ? window.reciteOf : function () { return null; };
    const reciteDue = typeof window.reciteDue === 'function' ? window.reciteDue : function () { return true; };
    const dueList = list.filter(t => reciteDue(t));
    const doneList = list.filter(t => !reciteDue(t));
    const shown = activeFilter === 'due' ? dueList : activeFilter === 'done' ? doneList : list;
    const voice = typeof voiceBarHtml === 'function' ? voiceBarHtml() : '';
    const focus = window.__reciteFocusTitle || '';
    if (focus) activeFilter = 'all';
    const shownSorted = shown.slice().sort((a, b) => {
      const da = reciteDue(a) ? 0 : 1;
      const db = reciteDue(b) ? 0 : 1;
      return da - db;
    });
    const cards = shownSorted.length
      ? shownSorted.map((t, i) => cardHtml(t, ctx, i, reciteOf, reciteDue)).join('')
      : `<div class="card recite-empty"><b>这个筛选下没有篇目</b><span>切到「全部」看所有必背篇目。</span></div>`;
    const total = list.length;
    const duePct = total ? Math.round(doneList.length / total * 100) : 0;
    return `<section class="page recite-page">
      <div class="page-head">
        <div>
          <div class="kicker">解行相应 · 背诵</div>
          <h1>必背篇目</h1>
          <div class="sub">先读原文，再点「已背」；系统按 1 / 2 / 4 / 7 / 15 天提醒你回来复习。已背状态与解行相应、语文必背共用。</div>
        </div>
        <div class="actions">
          <span class="pill ${dueList.length ? 'rose' : 'teal'}">今天该背 ${dueList.length} 篇</span>
          <span class="pill teal">已背 ${doneList.length} 篇</span>
          <button class="btn ghost small" data-nav="knowledge">← 解行相应</button>
        </div>
      </div>
      <div class="card recite-guide">
        <div class="recite-guide-steps">
          <div><b>① 先读顺</b><span>展开原文，点带下划线的词看注释，点「朗读」听一遍。</span></div>
          <div><b>② 合上复述</b><span>看一句译文或抓手，自己背出原文，卡住的地方再点开。</span></div>
          <div><b>③ 点我已背</b><span>能独立背下来后点「已背」，到期的篇目会自动排到最前。</span></div>
        </div>
        <div class="recite-progress"><span style="width:${duePct}%"></span></div>
        <div class="recite-guide-foot"><span>已背 ${doneList.length} / ${total} 篇</span><span>${dueList.length ? '先从「今天该背」开始' : '今天全部背过，明天再来'}</span></div>
      </div>
      ${voice ? `<div class="card recite-voice">${voice}</div>` : ''}
      <div class="recite-toolbar">
        <div class="chip-row">
          <button class="chip ${activeFilter === 'all' ? 'on' : ''}" data-rec-filter="all">全部 ${total}</button>
          <button class="chip ${activeFilter === 'due' ? 'on' : ''}" data-rec-filter="due">今天该背 ${dueList.length}</button>
          <button class="chip ${activeFilter === 'done' ? 'on' : ''}" data-rec-filter="done">已背 ${doneList.length}</button>
        </div>
        <button class="btn ghost small" data-nav="today">回总览</button>
      </div>
      <div class="recite-list" id="reciteList">${cards}</div>
    </section>`;
  }

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    if (!root.__reciteBound) {
      root.__reciteBound = true;
      root.addEventListener('click', event => {
        const b = event.target.closest('[data-rec-filter]');
        if (!b) return;
        activeFilter = b.dataset.recFilter || 'all';
        root.innerHTML = render(ctx);
      });
    }
    const focus = window.__reciteFocusTitle || '';
    if (focus) {
      window.__reciteFocusTitle = '';
      const key = encodeURIComponent(focus);
      const item = root.querySelector(`[data-rec-title="${key}"]`);
      if (item) {
        const det = item.querySelector('details.recite-full');
        if (det) det.open = true;
        if (typeof item.scrollIntoView === 'function') item.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    }
  }

  function unmount(root) {
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});