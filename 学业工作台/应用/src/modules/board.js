/* module: board | M5 知识库板块页视图模块（一个文件一个模块） */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'board',
    title: '板块',
    route: '#board',
    kind: 'view',
    styleSlot: 'K1',
    data: ['board'],
    version: '0.1.0'
  };

  const MAX_CARDS = 60;
  const MAX_QUESTIONS = 12;

  let host = null;
  let B = null;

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
      questions: Array.isArray(d.questions) ? d.questions : [],
      subjectCode: d.subjectCode || '',
      boards: Array.isArray(d.boards) ? d.boards : []
    };
  }

  function fallbackHtml() {
    return `<section class="page"><div class="page-head"><div><div class="kicker">知识库 · 板块</div><h1>板块未找到</h1><div class="sub">这个地址没有对应的板块。</div></div><div class="actions"><button class="btn ghost small" data-nav="knowledge">← 返回知识库</button></div></div></section>`;
  }

  function brief(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n) + '…' : s;
  }

  function examHtml(exam, e) {
    if (!exam) return '';
    const how = Array.isArray(exam.how) ? exam.how : (exam.how ? [exam.how] : []);
    return `<div class="section-title"><h2>应试</h2><p>这块考什么、怎么下手、先做哪道</p></div>
    <div class="grid g4">
      <div class="card"><h3>考什么</h3><p>${e(exam.what || '未登记')}</p></div>
      <div class="card"><h3>怎么考</h3>${how.length ? `<ul style="margin:0;padding-left:18px">${how.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '<p class="footnote">未登记</p>'}</div>
      <div class="card"><h3>易错</h3><p>${e(exam.trap || '未登记')}</p></div>
      <div class="card"><h3>先做哪道</h3><p>${e(exam.first || '未登记')}</p></div>
    </div>`;
  }

  function toolsHtml(tools, e) {
    if (!Array.isArray(tools) || !tools.length) return '';
    return `<div class="section-title"><h2>工具</h2><p>这块直接能用的工具，点开在本页内展开</p></div>
    <div class="grid g4">${tools.map(t => `<button class="card hover" data-action="open-tool" data-id="${e(t.id)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${e(t.title)}</h3><p>${e(t.why || '')}</p><div class="meta"><span>${e(t.id)}</span><span>打开 →</span></div></button>`).join('')}</div>`;
  }

  function sectionsHtml(sections, e) {
    if (!Array.isArray(sections) || !sections.length) return '';
    return `<details class="board-list board-sections">
      <summary class="section-title"><h2>覆盖的节</h2><p>${sections.length} 节 · 点开直达这一节的图与卡</p></summary>
      <div class="chip-row">${sections.map(s => `<button class="chip" data-action="open-kn-sec" data-code="${e(s.code)}" data-ci="${s.ci}" data-si="${s.si}">${e(s.title)}</button>`).join('')}</div>
    </details>`;
  }

  function html(ctx) {
    const e = escOf(ctx);
    const d = boardData(ctx);
    const b = d.board;
    if (!b) return fallbackHtml();

    const cards = d.cards;
    const questions = d.questions;
    const code = d.subjectCode;

    return `
  <section class="page">
    <nav class="own-crumb" aria-label="归属链">
      <button class="own-step" data-nav="knowledge">解行相应</button><span class="own-sep">›</span>
      <button class="own-step" data-action="open-subject" data-subject="${e(code)}">${e(b.subject)}</button><span class="own-sep">›</span>
      <span class="own-here">${e(b.title)}</span><span class="own-sep">›</span>
      <span class="own-leaf">板块</span>
    </nav>
    <div class="page-head">
      <div><div class="kicker">知识库 · ${e(b.subject)} · 板块</div><h1>${e(b.title)}</h1><div class="sub">${cards.length} 张可见卡 · ${questions.length} 道题；卡片点开抽屉，题目可单题开练。</div></div>
      <div class="actions"><span class="pill blue">${e(b.subject)}</span><span class="pill teal">${cards.length} 卡</span><span class="pill amber">${questions.length} 题</span><button class="btn small" data-action="export-board" data-board="${e(b.id)}" data-subject="${e(b.subject)}" data-title="${e(b.title)}">⤓ 导出这一块</button><button class="btn ghost small" data-action="practice-board" data-board="${e(b.id)}">开始本板块练习</button><button class="btn ghost small" data-action="open-subject" data-subject="${e(code)}">← ${e(b.subject)}</button></div>
    </div>
    ${examHtml(b.exam, e)}
    ${toolsHtml(b.tools, e)}
    ${sectionsHtml(b.sections, e)}
    <details class="board-list">
      <summary class="section-title"><h2>知识卡</h2><p>${cards.length > MAX_CARDS ? `列前 ${MAX_CARDS} 张，其余用顶部搜索直达` : '本板块全部可见卡'} · 点开</p></summary>
      <div class="grid g4">${cards.length ? cards.slice(0, MAX_CARDS).map(c => `<button class="card hover" data-action="open-card-page" data-id="${e(c.id)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${e(c.title)}</h3><div class="meta"><span>知识卡</span><span>打开 →</span></div></button>`).join('') : `<div class="card"><h3>本板块暂无卡片</h3><p class="footnote">卡片尚未归入这个板块，先在学科页看其他板块。</p></div>`}</div>
    </details>
    <details class="board-list">
      <summary class="section-title"><h2>题目</h2><p>${questions.length > MAX_QUESTIONS ? `列前 ${MAX_QUESTIONS} 道，其余进练习按板块筛` : '本板块全部题'} · 点开</p></summary>
      <div class="grid g4">${questions.length ? questions.slice(0, MAX_QUESTIONS).map(q => `<button class="card hover" data-action="practice-one" data-id="${e(q.no)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${e(brief(q.q || q.stem || q.type || '本题', 38))}</h3><div class="meta"><span>${e(q.type || '')}</span><span>${e(q.lv || '')}</span><span>开始 →</span></div></button>`).join('') : `<div class="card"><h3>本板块暂无题目</h3><p class="footnote">题库尚未归入这个板块，不影响其他板块练习。</p></div>`}</div>
    </details>
  </section>`;
  }

  function mount(root, ctx) {
    if (!root) return;
    host = root;
    B = ctx || null;
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = html(B);
  }

  function unmount(root) {
    const node = root || host;
    if (node) {
      node.innerHTML = '';
      delete node.dataset.wbModule;
      delete node.dataset.wbSlot;
    }
    host = null;
    B = null;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
