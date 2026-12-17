/* module: practice */
(function (WB) {
  'use strict';
  const manifest = { id: 'practice', title: '练习说明', route: '#practice', kind: 'view', styleSlot: 'K1', version: '2.0.0', data: ['practice'] };

  function render(ctx) {
    const e = ctx.helpers.esc;
    return `<section class="page" data-quarantine-notice>
      <nav class="own-crumb" aria-label="归属链"><button class="own-step" data-nav="today">总览</button><span class="own-sep">›</span><span class="own-here">练习说明</span></nav>
      <div class="page-head">
        <div><div class="kicker">练习 · 已隔离</div><h1>自产习题已整体隔离</h1><div class="sub">原自产题库和板块题组与高考真题、湖北卷的命题方式不适配，已移出工作台：不再判分、不再推荐、不再进入搜索和学习进度。</div></div>
        <div class="actions"><button class="btn small" data-nav="knowledge">回解行相应</button><button class="btn ghost small" data-nav="progress">看学情</button></div>
      </div>
      <div class="card-grid">
        <div class="card">
          <div class="kicker">为什么隔离</div>
          <h3>宁可不练，也不拿错题感练手</h3>
          <p class="footnote">自产题覆盖面不均、题干模板化，和湖北新高考的题感有差距。继续展示会误导复习方向，也会让错题本与正确率显得比实际可靠。</p>
        </div>
        <div class="card">
          <div class="kicker">现在用什么</div>
          <h3>教材习题、学校试卷、历年真题</h3>
          <p class="footnote">正式练习以人教 A 版教材例题与课后习题、学校试卷、湖北历年真题和调考卷为准。工作台只保留知识卡、考试资料、方法、资源和必背清单，不代替纸质练习。</p>
        </div>
        <div class="card">
          <div class="kicker">工作台里做什么</div>
          <h3>查卡、查考法、查资源、做复盘</h3>
          <p class="footnote">去解行相应按节看结构图与知识卡；去学科「考试」栏看答题格式与考点辨析；去「巧传成范」用工具；练习后的收获取记进总览「学习速记」。</p>
        </div>
      </div>
      <div class="card">
        <div class="kicker">原先的题去哪了</div>
        <p>原题保留在隔离区作资料与统计参考，不面向练习；其中的分科、题型覆盖统计可作为内容盘点对照，引用前须回到教材、课标或真题核验。</p>
        <div class="actions">
          <button class="btn small" data-nav="knowledge">解行相应 · 看知识卡</button>
          <button class="btn ghost small" data-action="open-subject" data-subject="SX">数学 · 考试栏</button>
          <button class="btn ghost small" data-action="open-subject" data-subject="YW">语文 · 必背</button>
          <button class="btn ghost small" data-nav="toolbox">巧传成范</button>
        </div>
      </div>
      <p class="footnote">隔离说明：${e('自产习题不进入构建、搜索、判分、导出与学习进度。')}</p>
    </section>`;
  }

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
  }

  function unmount(root) {
    if (!root) return;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});