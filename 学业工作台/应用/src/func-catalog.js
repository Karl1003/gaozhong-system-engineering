(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function viewItem(href, title, meta) {
    return `<a class="fn-item" href="${href}" data-fn-item><b>${esc(title)}</b><span>${esc(meta)}</span></a>`;
  }

  function actItem(action, title, meta, attrs) {
    const extra = attrs ? ' ' + attrs : '';
    return `<button type="button" class="fn-item" data-action="${action}"${extra} data-fn-item><b>${esc(title)}</b><span>${esc(meta)}</span></button>`;
  }

  function collect() {
    const data = typeof DATA !== 'undefined' ? DATA : {};
    const tools = (data.tools && data.tools.tools) || [];
    const groupLabels = typeof GROUP_LABEL !== 'undefined' ? GROUP_LABEL : {};
    const subjectCodes = typeof SUBJECT_CODE !== 'undefined' ? Object.keys(SUBJECT_CODE) : [];
    const subjects = subjectCodes.map(function (code) {
      return viewItem('#/subject/' + encodeURIComponent(code), SUBJECT_CODE[code], '学科页');
    }).join('');
    const toolItems = tools.map(function (t) {
      return `<button type="button" class="fn-item" data-action="open-tool" data-id="${esc(t.id)}" data-fn-item><b>${esc(t.title)}</b><span>${esc(groupLabels[t.group] || t.group || '工具')}</span></button>`;
    }).join('');
    return `
      <div class="kicker">全局入口 · 任意页面可用</div>
      <h2>全部功能</h2>
      <div class="fn-search"><input id="fnSearch" type="search" placeholder="筛查功能…" aria-label="筛查功能" autocomplete="off"></div>
      <div class="fn-groups">
        <section class="fn-group">
          <h3>视图与入口</h3>
          <div class="fn-grid">
            ${viewItem('#today', '总览 · 今天', '任务、速记与今日方法')}
            ${viewItem('#progress', '学情 · 周报', '周报与六科看板')}
            ${viewItem('#knowledge', '解行相应', '学科、章节与板块卡')}
            ${viewItem('#toolbox', '巧传成范', '工具与实验室')}
            ${viewItem('#build', '法依程式', '工程治理与架构')}
            ${viewItem('#practice', '真实题库', '真题、例题与教材原题')}
            ${viewItem('#methods', '方法', '想全 · 拆清 · 验收')}
            ${viewItem('#periodic', '元素周期表', '化学本科工具')}
            ${viewItem('#topic', '专题总览', '跨科专题')}
            ${viewItem('#figures', '配图库', '按学科看图')}
            ${viewItem('#map', '逻辑地图', '章节先后结构')}
            ${viewItem('#labkit', '实验目录与交互台', '百余条实验目录与交互演示')}
            ${viewItem('#status', '系统状态', '健康与内容债')}
          </div>
        </section>
        <section class="fn-group">
          <h3>学习与设置</h3>
          <div class="fn-grid">
            <button type="button" class="fn-item" data-fn-act="next" data-fn-item><b>开始下一件</b><span>直达当前任务</span></button>
            <button type="button" class="fn-item" data-fn-act="review" data-fn-item><b>到期复习</b><span>开始今日复习卡</span></button>
            ${actItem('add-task', '新增任务', '排进今天')}
            ${actItem('open-recite', '语文必背', '篇目与朗读')}
            ${actItem('manage-pins', '管理快捷', '固定到总览')}
            ${actItem('open-settings', '设置', '主题、基底与显示')}
          </div>
        </section>
        <section class="fn-group">
          <h3>六科与逻辑与思维</h3>
          <div class="fn-grid fn-grid-3">${subjects}</div>
        </section>
        <section class="fn-group">
          <h3>巧传成范 · 工具</h3>
          <div class="fn-grid">${toolItems || '<p class="footnote">暂未载入工具。</p>'}</div>
        </section>
      </div>`;
  }

  function bindSearch() {
    const input = document.getElementById('fnSearch');
    if (!input) return;
    const items = Array.prototype.slice.call(document.querySelectorAll('#drawerPanel .fn-item'));
    const groups = Array.prototype.slice.call(document.querySelectorAll('#drawerPanel .fn-group'));
    input.addEventListener('input', function () {
      const q = String(input.value || '').trim().toLowerCase();
      items.forEach(function (item) {
        const text = (item.textContent || '').toLowerCase();
        item.classList.toggle('is-filtered', !!q && text.indexOf(q) === -1);
      });
      groups.forEach(function (group) {
        const any = Array.prototype.some.call(group.querySelectorAll('.fn-item'), function (item) {
          return !item.classList.contains('is-filtered');
        });
        group.classList.toggle('is-filtered', !any);
      });
    });
  }

  function openFunctions() {
    if (typeof openDrawer !== 'function') return;
    openDrawer(`<button type="button" class="close" data-action="close-drawer">关闭</button><div class="fn-catalog">${collect()}</div>`);
    bindSearch();
  }

  document.addEventListener('click', function (ev) {
    const target = ev.target && ev.target.closest ? ev.target : null;
    if (!target) return;
    const anchor = target.closest('.fn-catalog a[href]');
    if (anchor) {
      if (typeof closeDrawer === 'function') closeDrawer();
      return;
    }
    const act = target.closest('[data-fn-act]');
    if (!act) return;
    const kind = act.getAttribute('data-fn-act');
    if (typeof closeDrawer === 'function') closeDrawer();
    if (typeof handleAction !== 'function') return;
    if (kind === 'next') handleAction({ dataset: { action: 'focus-next' } });
    else if (kind === 'review') handleAction({ dataset: { action: 'start-review' } });
  });

  const btn = document.getElementById('funcBtn');
  if (btn) btn.addEventListener('click', openFunctions);
})();