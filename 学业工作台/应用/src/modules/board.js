
(function (WB) {
  'use strict';

  const manifest = {
    id: 'board',
    title: '板块',
    route: '#board',
    kind: 'view',
    styleSlot: 'K1',
    data: ['board'],
    version: '0.2.0'
  };

  const STATE_LABEL = { new: '未学', due: '今日到期', seen: '已学' };
  const BLANK_RE = /^(待核|待补|待补录|未登记|暂无|无)$/;

  let host = null;
  let B = null;
  let query = '';
  let filter = 'all';

  function fallbackEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function escOf(ctx) {
    const helpers = (ctx && ctx.helpers) || {};
    return typeof helpers.esc === 'function' ? helpers.esc : fallbackEsc;
  }

  function boardData(ctx) {
    const d = (ctx && ctx.data && ctx.data.board) || {};
    return {
      id: d.id || '',
      board: d.board || null,
      cards: Array.isArray(d.cards) ? d.cards : [],
      subjectCode: d.subjectCode || '',
      boards: Array.isArray(d.boards) ? d.boards : [],
      review: (d.review && typeof d.review === 'object') ? d.review : {},
      today: d.today || '',
      linkedTask: d.linkedTask || null,
      templateLabel: d.templateLabel || '知识板块',
      scopeOnly: !!d.scopeOnly
    };
  }

  function stateOf(id, d) {
    const r = d.review[id];
    if (!r) return 'new';
    if (r.again === d.today || (r.due && d.today && r.due <= d.today)) return 'due';
    return 'seen';
  }

  function pickStart(cards, d) {
    return cards.find(function (c) { return stateOf(c.id, d) === 'due'; })
      || cards.find(function (c) { return stateOf(c.id, d) === 'new'; })
      || cards[0] || null;
  }

  function isBlank(s) {
    const t = String(s == null ? '' : s).trim();
    return !t || BLANK_RE.test(t);
  }

  function normalizeExam(exam) {
    const x = exam || {};
    const how = (Array.isArray(x.how) ? x.how : (x.how ? [x.how] : []))
      .map(function (s) { return String(s == null ? '' : s).trim(); })
      .filter(function (s) { return !isBlank(s); });
    const what = isBlank(x.what) ? '' : String(x.what).trim();
    const trap = isBlank(x.trap) ? '' : String(x.trap).trim();
    const first = isBlank(x.first) ? '' : String(x.first).trim();
    return { what: what, how: how, trap: trap, first: first, has: !!(what || how.length || trap || first) };
  }

  function fallbackHtml() {
    return `<section class="page" data-board-page><div class="page-head"><div><div class="kicker">解行相应 · 板块</div><h1>板块未找到</h1><div class="sub">这个地址没有对应的板块。</div></div><div class="actions"><button type="button" class="btn ghost small" data-nav="knowledge">← 返回解行相应</button></div></div></section>`;
  }

  function overviewHtml(d, e) {
    const boards = d.boards || [];
    if (!boards.length) return fallbackHtml();
    const counts = {};
    try {
      if (typeof DATA !== 'undefined' && DATA && Array.isArray(DATA.cards)) {
        DATA.cards.forEach(function (c) { if (c && c.bid) counts[c.bid] = (counts[c.bid] || 0) + 1; });
      }
    } catch (err) {  }
    return `<section class="page board-page" data-board-overview>
      <div class="page-head"><div><div class="kicker">解行相应 · 板块</div><h1>板块总览</h1><div class="sub" data-ex>共 ${boards.length} 个板块 · 按学科分组，点一个进入板块看卡与考法。</div></div><div class="actions"><button type="button" class="btn ghost small" data-nav="knowledge">← 返回解行相应</button></div></div>
      <div class="grid g4">${boards.map(function (b) {
        const n = counts[b.id];
        return `<button type="button" class="card hover board-card" data-action="open-board-page" data-id="${e(b.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
          <div class="top"><span class="pill blue">${e(b.subject || '')}</span></div>
          <h3>${e(b.title || '板块')}</h3>
          <div class="meta"><span>${n != null ? n + ' 张卡' : '进入板块'}</span><span>打开 →</span></div>
        </button>`;
      }).join('')}</div>
    </section>`;
  }

  function cardHtml(c, d, e) {
    const st = stateOf(c.id, d);
    const title = String(c.title || '');
    return `<button type="button" class="bd-card" data-action="open-card-page" data-id="${e(c.id)}" data-card-item data-card-state="${st}" data-card-title="${e(title.toLowerCase())}">
      <span class="bd-card-title">${e(title)}</span>
      <span class="bd-card-foot"><span class="bd-state bd-state-${st}">${STATE_LABEL[st]}</span><span class="bd-card-go" aria-hidden="true">→</span></span>
    </button>`;
  }

  function cardsHtml(d, b, e) {
    const cards = d.cards;
    if (!cards.length) {
      return `<section class="card bd-panel bd-cards" data-board-cards aria-labelledby="bd-cards-title">
        <div class="section-title"><h2 id="bd-cards-title">知识卡</h2><p>${d.scopeOnly ? '只看必修一 · 本板块暂无命中卡' : '本板块暂无卡片'}</p></div>
        <p class="bd-empty">${d.scopeOnly ? '当前筛法下这张板块没有必修一卡；回学科页点「只看必修一」可取消筛选。' : '这张板块还没有归入知识卡；回学科页看其他板块，或到考试栏看答题格式。'}</p>
      </section>`;
    }
    const counts = { all: cards.length, new: 0, due: 0, seen: 0 };
    cards.forEach(function (c) { counts[stateOf(c.id, d)] += 1; });
    const filterBtn = function (key, label, n, on) {
      return `<button type="button"${on ? ' class="on"' : ''} data-board-filter="${key}" aria-pressed="${on ? 'true' : 'false'}">${label} <b>${n}</b></button>`;
    };
    const filters = [filterBtn('all', '全部', counts.all, true), filterBtn('new', '未学', counts.new, false)];
    if (counts.due) filters.push(filterBtn('due', '今日到期', counts.due, false));
    if (counts.seen) filters.push(filterBtn('seen', '已学', counts.seen, false));
    return `<section class="card bd-panel bd-cards" data-board-cards aria-labelledby="bd-cards-title">
      <div class="bd-panel-head bd-cards-head">
        <div class="section-title"><h2 id="bd-cards-title">知识卡</h2><p data-ex>${d.scopeOnly ? '只看必修一 · 非必修一卡已隐藏；回学科页点「只看必修一」可恢复全部' : '点一张卡打开正文；学习标记会自动进入复习队列'}</p></div>
        <label class="bd-search"><input type="search" class="bd-search-input" data-board-search placeholder="搜本板块 ${cards.length} 张卡…" aria-label="搜本板块卡片" autocomplete="off"></label>
      </div>
      <div class="bd-filter-row">
        <div class="kind-tabs bd-filters" role="group" aria-label="按学习状态筛选">${filters.join('')}</div>
        <span class="bd-showing" data-board-showing aria-live="polite">共 ${counts.all} 张</span>
      </div>
      <div class="bd-card-grid" data-board-grid>${cards.map(function (c) { return cardHtml(c, d, e); }).join('')}</div>
      <div class="bd-empty" data-board-empty hidden>没有匹配的卡片<br><button type="button" class="btn ghost small" data-board-clear>清空搜索和筛选</button></div>
    </section>`;
  }

  function examHtml(exam, e, code) {
    const x = normalizeExam(exam);
    if (!x.has) return '';
    const rows = [];
    if (x.what) rows.push(`<div class="bd-exam-item"><span>考什么</span><p>${e(x.what)}</p></div>`);
    if (x.how.length) rows.push(`<div class="bd-exam-item"><span>怎么考</span><ul>${x.how.map(function (i) { return `<li>${e(i)}</li>`; }).join('')}</ul></div>`);
    if (x.trap) rows.push(`<div class="bd-exam-item"><span>易错</span><p>${e(x.trap)}</p></div>`);
    if (x.first) rows.push(`<div class="bd-exam-item"><span>先做哪道</span><p>${e(x.first)}</p></div>`);
    return `<section class="card bd-panel bd-exam" aria-labelledby="bd-exam-title">
      <div class="bd-panel-head">
        <div class="section-title"><h2 id="bd-exam-title">考法速览</h2><p data-ex>这块考什么、怎么下手</p></div>
        <a class="btn ghost small" href="#/subject/${e(code)}/exam">完整考试栏 →</a>
      </div>
      <div class="bd-exam-grid">${rows.join('')}</div>
    </section>`;
  }

  function toolsHtml(tools, e) {
    if (!Array.isArray(tools) || !tools.length) return '';
    const items = tools.filter(function (t) { return t && !isBlank(t.title); });
    if (!items.length) return '';
    return `<details class="card bd-panel bd-tools" aria-labelledby="bd-tools-title">
      <summary class="bd-summary"><span class="bd-summary-main"><b id="bd-tools-title">这块能用的工具</b><small>${items.length} 个 · 点开直接用</small></span></summary>
      <div class="bd-tool-list">${items.map(function (t) {
        return `<button type="button" class="bd-tool" data-action="open-tool" data-id="${e(t.id)}">
          <span class="bd-tool-main"><b>${e(t.title)}</b>${t.why ? `<small>${e(t.why)}</small>` : ''}</span>
          <span class="bd-tool-go" aria-hidden="true">打开 →</span>
        </button>`;
      }).join('')}</div>
    </details>`;
  }

  function sectionsHtml(sections, e) {
    if (!Array.isArray(sections) || !sections.length) return '';
    const groups = [];
    sections.forEach(function (s) {
      const key = s.chapterTitle || '教材节';
      let g = groups.find(function (x) { return x.key === key; });
      if (!g) { g = { key: key, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    return `<details class="card bd-panel bd-sections">
      <summary class="bd-summary"><span class="bd-summary-main"><b>覆盖的教材节</b><small>${sections.length} 节</small></span></summary>
      <div class="bd-sec-groups">${groups.map(function (g) {
        return `<div class="bd-sec-group"><div class="bd-sec-title">${e(g.key)}</div><div class="chip-row">${g.items.map(function (s) {
          return `<button type="button" class="chip" data-action="open-kn-sec" data-code="${e(s.code)}" data-ci="${s.ci}" data-si="${s.si}">${e(s.title)}</button>`;
        }).join('')}</div></div>`;
      }).join('')}</div>
    </details>`;
  }

  function html(ctx) {
    const e = escOf(ctx);
    const d = boardData(ctx);
    const b = d.board;
    if (!b) return overviewHtml(d, e);

    const cards = d.cards;
    const code = d.subjectCode;
    const start = pickStart(cards, d);
    const startTitle = start ? String(start.title || '') : '';
    const counts = { seen: 0, due: 0 };
    cards.forEach(function (c) {
      const st = stateOf(c.id, d);
      if (st === 'seen') counts.seen += 1;
      if (st === 'due') counts.due += 1;
    });
    const subBits = [String(cards.length) + ' 张卡', d.templateLabel];
    if (counts.seen || counts.due) subBits.push('已学 ' + counts.seen + '/' + cards.length + (counts.due ? ' · 今日到期 ' + counts.due : ''));
    else if (!cards.length) subBits.push('卡片尚未归入');
    const exam = normalizeExam(b.exam);
    const tools = Array.isArray(b.tools) ? b.tools.filter(function (t) { return t && !isBlank(t.title); }) : [];
    const support = examHtml(b.exam, e, code) + toolsHtml(b.tools, e);
    const gapNote = (!support && cards.length) ? `<p class="bd-gap-note">这块还没登记考法或工具。先过知识卡；通用答题格式看 <a href="#/subject/${e(code)}/exam">学科考试栏 →</a></p>` : '';
    const taskBtn = d.linkedTask
      ? `<button type="button" class="btn ghost small" data-nav="today" title="${e(d.linkedTask.title || '')}">已在今日任务</button>`
      : `<button type="button" class="btn ghost small" data-action="board-add-task" data-board="${e(b.id)}" data-subject="${e(b.subject)}" data-title="${e(b.title)}">排进今日</button>`;

    return `
  <section class="page board-page" data-board-page="${e(b.id)}">
    <nav class="own-crumb" aria-label="归属链">
      <button type="button" class="own-step" data-nav="knowledge">解行相应</button><span class="own-sep">›</span>
      <button type="button" class="own-step" data-action="open-subject" data-subject="${e(code)}">${e(b.subject)}</button><span class="own-sep">›</span>
      <span class="own-here">${e(b.title)}</span><span class="own-sep">›</span>
      <span class="own-leaf">板块</span>
    </nav>
    <div class="page-head board-head">
      <div><div class="kicker">解行相应 · ${e(b.subject)} · 板块</div><h1>${e(b.title)}</h1><div class="sub" data-ex>${e(subBits.join(' · '))}</div></div>
      <div class="actions board-actions">
        ${start ? `<button type="button" class="btn small" data-action="board-start" data-card="${e(start.id)}" title="从「${e(startTitle)}」开始">开始学</button>` : ''}
        ${taskBtn}
        <button type="button" class="btn ghost small" data-action="export-board" data-board="${e(b.id)}" data-subject="${e(b.subject)}" data-title="${e(b.title)}">导出</button>
      </div>
    </div>
    ${(support || gapNote) ? `<div class="bd-panels">${support}${gapNote}</div>` : ''}
    ${cardsHtml(d, b, e)}
    ${sectionsHtml(b.sections, e)}
  </section>`;
  }

  function paint() {
    if (!host || !B) return;
    const d = boardData(B);
    const total = d.cards.length;
    let shown = 0;
    host.querySelectorAll('[data-card-item]').forEach(function (el) {
      const title = el.getAttribute('data-card-title') || '';
      const st = el.getAttribute('data-card-state') || 'new';
      const okQ = !query || title.indexOf(query) >= 0;
      const okF = filter === 'all' || st === filter;
      const show = okQ && okF;
      if (show) { el.removeAttribute('hidden'); shown += 1; } else { el.setAttribute('hidden', ''); }
    });
    host.querySelectorAll('[data-board-filter]').forEach(function (b) {
      const on = (b.getAttribute('data-board-filter') || 'all') === filter;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const out = host.querySelector('[data-board-showing]');
    if (out) out.textContent = (query || filter !== 'all') ? ('显示 ' + shown + ' / ' + total + ' 张') : ('共 ' + total + ' 张');
    const emp = host.querySelector('[data-board-empty]');
    if (emp) {
      if (shown === 0 && total > 0) emp.removeAttribute('hidden'); else emp.setAttribute('hidden', '');
    }
  }

  function onInput(ev) {
    const t = ev.target;
    if (!t || !t.matches || !t.matches('[data-board-search]')) return;
    query = String(t.value || '').trim().toLowerCase();
    paint();
  }

  function onRootClick(ev) {
    const t = ev.target;
    if (!t || !t.closest) return;
    const f = t.closest('[data-board-filter]');
    if (f) { filter = f.getAttribute('data-board-filter') || 'all'; paint(); return; }
    const c = t.closest('[data-board-clear]');
    if (c) {
      query = ''; filter = 'all';
      const input = host && host.querySelector('[data-board-search]');
      if (input) input.value = '';
      paint();
      if (input) input.focus();
    }
  }

  function mount(root, ctx) {
    if (!root) return;
    host = root;
    B = ctx || null;
    query = '';
    filter = 'all';
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = html(B);
    root.addEventListener('input', onInput);
    root.addEventListener('click', onRootClick);
  }

  function unmount(root) {
    const node = root || host;
    if (node) {
      node.removeEventListener('input', onInput);
      node.removeEventListener('click', onRootClick);
      node.innerHTML = '';
      delete node.dataset.wbModule;
      delete node.dataset.wbSlot;
    }
    host = null;
    B = null;
    query = '';
    filter = 'all';
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});