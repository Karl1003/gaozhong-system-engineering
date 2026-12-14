(function (WB) {
  'use strict';

  const manifest = {
    id: 'knowledge',
    title: '解行相应',
    route: '#knowledge',
    kind: 'view',
    styleSlot: 'K1',
    data: ['knowledge'],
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

  function ownershipHtml(d, ctx) {
    const e = ctx.helpers.esc;
    const order = (d.subjectOrder || []).slice(1);
    const boards = d.boards || [];
    const rows = order.map(s => {
      const own = boards.filter(b => b.subject === s);
      const cards = own.reduce((n, b) => n + (b.count || 0), 0);
      const code = ctx.helpers.subjectCode ? ctx.helpers.subjectCode(s) : '';
      return `<div class="own-row">
        <div class="own-line"><span class="own-lv">区</span><span class="own-fixed">解行相应</span><span class="own-sep">›</span><span class="own-lv">学科</span><button class="own-chip" data-action="open-subject" data-subject="${e(code)}">${e(s)}</button><span class="own-count">${own.length} 板块 · ${cards} 卡</span></div>
        <div class="own-boards">${own.length ? own.map(b => `<button class="own-chip sm" data-action="open-board-page" data-id="${e(b.id)}">${e(b.title)}<i>${b.count || 0}</i></button>`).join('') : '<span class="own-empty">暂无板块</span>'}</div>
      </div>`;
    }).join('');
    return `
    <div class="card own-map">
      <div class="top"><span class="pill blue">归属 · 四层</span><span class="pill">工作台 › 区 › 学科 › 板块 › 卡与题</span></div>
      <p class="footnote" style="margin:8px 0 12px">从上往下看：一个总装面，管三个区；解行相应这个区里是学科，学科里是板块，板块里才是卡与题。从下往上走：任一课程页顶部的面包屑都能逐级退回这里。这里只管归属，不重复正文。</p>
      <div class="own-list">
        <div class="own-row own-root"><div class="own-line"><span class="own-lv">面板</span><b>守中致通 · 学业工作台</b><span class="own-count">3 区 · ${order.length} 学科 · ${boards.length} 板块</span></div></div>
        ${rows}
      </div>
    </div>`;
  }

  function render(ctx) {
    const d = (ctx && ctx.data && ctx.data.knowledge) || {};
    const e = ctx.helpers.esc;
    const subjectOrder = d.subjectOrder || [];
    const subject = d.subject || '全部';
    const rank = Object.fromEntries(subjectOrder.map((s, i) => [s, i]));
    const boards = [...(d.boards || [])]
      .filter(b => subject === '全部' || b.subject === subject)
      .sort((a, b) => (rank[a.subject] ?? 99) - (rank[b.subject] ?? 99) || String(a.id).localeCompare(String(b.id)));
    const counts = d.counts || {};
    const subjectCount = Math.max(0, subjectOrder.length - 1);
    const boardCount = (d.boards || []).length;
    const visibleCards = counts.cards ?? 0;
    const quizCount = counts.quiz ?? 0;

    return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">解行相应</div><h1>解行相应</h1><div class="sub">六科为一级；每科固定两套分类：课本目录（人教A版 / 人教版 / 统编版）与知识板块（无机/有机、力学/电磁学等）。先选学科，再进板块；${boardCount} 个知识板块按现行教材口径保留。</div></div>
      <div class="actions"><span class="pill blue">${subjectCount} 学科</span><span class="pill teal">${boardCount} 板块</span><span class="pill amber">${visibleCards.toLocaleString('zh-CN')} 可见卡</span><span class="pill violet">${quizCount} 题</span></div>
    </div>
    <div class="section-title"><h2>七科</h2><p>六科为一级 · 逻辑与思维单独一门（本体属建设区，这里是练法入口）；元素周期表归化学</p></div>
    <div class="grid g4">${subjectOrder.slice(1).map(s => ctx.helpers.subjectCard(s)).join('')}
      <button class="card hover board-card subject-card" data-action="open-subject" data-subject="LJ" style="text-align:left;width:100%;font:inherit;color:inherit">
        <div class="top"><span class="pill violet">LJ</span></div>
        <h3>逻辑与思维</h3>
        <div class="count"><b>8</b> 套方法 · 想全 / 拆清 / 验收</div>
        <div class="meta"><span>进入学科 →</span></div>
      </button>
    </div>
    ${ctx.helpers.logicFourLevelHtml('full')}
    ${ownershipHtml(d, ctx)}
    <details class="kb-all-boards">
      <summary>全部知识板块（${boardCount} 个 · 跨科索引，默认收起）</summary>
      <div class="card">
        <div class="subject-tabs">
          ${subjectOrder.map(s => `<button class="${subject === s ? 'on' : ''}" data-action="filter-subject" data-subject="${e(s)}">${e(s)}</button>`).join('')}
        </div>
        <div class="grid g4" style="margin-top:13px">${boards.map(b => ctx.helpers.boardCard(b)).join('')}</div>
      </div>
    </details>
    <div class="card" style="border-color:var(--teal-line)">
      <div class="top"><span class="pill teal">练习分工</span><span class="pill">判分归守中致通 · 六科归解行相应</span></div>
      <p class="footnote" style="margin:8px 0 0">知识页负责数据与知识呈现：六科、两套分类、卡、术语、题库。${quizCount} 道题的判分、错题本、进度回写由「练习」视图负责；本科视图由六科归口，不再作为一级目录。</p>
    </div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
