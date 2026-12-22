(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var KIND_LABEL = { task: '今日任务', lesson: '课次', preview: '预习', review: '复习', practice: '回炉', recite: '必背', maintain: '整理' };
  var SUBJECT_NAMES = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function minuteChips(cur) {
    return [5, 15, 25, 45, 90].map(function (m) {
      return '<button type="button" class="chip lp-chip' + (Number(cur) === m ? ' on' : '') + '" data-action="ls-minutes" data-value="' + m + '">' + m + ' 分</button>';
    }).join('');
  }
  function energyChips(cur) {
    return [['low', '低精力'], ['mid', '一般'], ['high', '状态好']].map(function (x) {
      return '<button type="button" class="chip lp-chip' + (cur === x[0] ? ' on' : '') + '" data-action="ls-energy" data-value="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
  }
  function orderedMainline(items, prefs) {
    var order = Array.isArray(prefs.mainOrder) ? prefs.mainOrder : [];
    if (!order.length) return items || [];
    var byId = {};
    (items || []).forEach(function (it) { byId[it.id] = it; });
    var out = [];
    order.forEach(function (id) { if (byId[id]) { out.push(byId[id]); delete byId[id]; } });
    (items || []).forEach(function (it) { if (byId[it.id]) { out.push(it); delete byId[it.id]; } });
    return out;
  }
  function actionCard(a, index, total) {
    var label = KIND_LABEL[a.kind] || a.kind;
    var extra = a.kind === 'task' && a.targetRefs && a.targetRefs.taskId
      ? '<button class="btn ghost small" data-action="edit-task" data-id="' + esc(a.targetRefs.taskId) + '">编辑</button>' + (a.targetRefs.taskId ? '' : '')
      : '';
    var move = (total > 1)
      ? '<button type="button" class="lp-icon" data-action="ls-move" data-id="' + esc(a.id) + '" data-dir="-1" title="上移" aria-label="上移">↑</button><button type="button" class="lp-icon" data-action="ls-move" data-id="' + esc(a.id) + '" data-dir="1" title="下移" aria-label="下移">↓</button>'
      : '';
    return '<article class="card lp-line' + (index === 0 ? ' is-first' : '') + '" data-action-id="' + esc(a.id) + '">' +
      '<div class="lp-line-no">' + (index + 1) + '</div>' +
      '<div class="lp-line-main"><div class="lp-line-kicker"><span class="tag">' + esc(label) + '</span><span>' + esc(a.minutes || 25) + ' 分钟</span></div>' +
      '<b>' + esc(a.title) + '</b><small>' + esc(a.reason || '') + '</small></div>' +
      '<div class="lp-line-acts"><button class="btn small" data-action="ls-start" data-id="' + esc(a.id) + '">' + esc(a.primaryLabel || '开始') + ' →</button>' + extra +
      '<button type="button" class="lp-icon danger" data-action="ls-dismiss" data-id="' + esc(a.id) + '" title="今天先移除" aria-label="移除">×</button>' + move + '</div></article>';
  }
  function taskFoldHtml(ctx, legacy) {
    var e = ctx.helpers.esc, day = legacy.wbTodayKey();
    var all = ctx.data.tasks || [];
    var todayTasks = all.filter(function (t) { return legacy.wbTaskDay(t) === day; });
    var carry = all.filter(function (t) { return legacy.wbTaskDay(t) < day && !t.done; });
    var oldDone = all.filter(function (t) { return legacy.wbTaskDay(t) < day && t.done; }).length;
    var p = ctx.data.progress();
    var rows = todayTasks.map(function (t) {
      return '<div class="task ' + (t.done ? 'done' : '') + '">' +
        '<button class="check" data-action="toggle-task" data-id="' + e(t.id) + '" title="完成">✓</button>' +
        '<div class="task-main"><b>' + e(t.title) + '</b><span>' + e(t.note || '') + (t.cardId ? ' · 卡：' + e(((ctx.data.cards || []).find(function (c) { return c.id === t.cardId; }) || {}).title || '已归档的卡') : '') + ' · ' + (t.minutes || 15) + ' 分钟' + (t.startedAt ? ' · <em class="task-elapsed" data-task-started="' + t.startedAt + '" data-task-done="' + (t.doneAt || 0) + '">已学 ' + legacy.wbTaskSpent(t) + ' 分钟</em>' : '') + '</span></div>' +
        '<span class="tag">' + e(SUBJECT_NAMES[t.subject] || t.subject || '任务') + '</span>' +
        '<button class="btn ghost small" data-action="start-task" data-id="' + e(t.id) + '">' + (t.startedAt ? '继续' : '开始') + '</button>' +
        '<button class="btn ghost small" data-action="edit-task" data-id="' + e(t.id) + '">编辑</button>' +
        '<button class="del" data-action="delete-task" data-id="' + e(t.id) + '" title="删除这项">×</button></div>';
    }).join('');
    var carryHtml = carry.length ? '<div class="task-carry"><div class="progress-meta"><span>以前遗留 ' + carry.length + ' 项</span><button class="btn ghost small" data-action="carry-all">全部带入今天（' + carry.length + '）</button></div>' + carry.map(function (t) {
      return '<div class="task carry"><span class="tag">' + e(legacy.wbTaskDay(t).slice(5)) + '</span><div class="task-main"><b>' + e(t.title) + '</b><span>' + e(t.note || '') + ' · ' + (t.minutes || 15) + ' 分钟</span></div><button class="btn ghost small" data-action="carry-task" data-id="' + e(t.id) + '">带入今天</button><button class="del" data-action="delete-task" data-id="' + e(t.id) + '">×</button></div>';
    }).join('') + '</div>' : '';
    return '<div class="card today-panel"><div class="progress"><i style="width:' + p.pct + '%"></i></div><div class="progress-meta"><span>' + (oldDone ? '更早完成 ' + oldDone + ' 件 · ' : '') + '已完成 ' + p.done + ' 件</span><span>' + p.pct + '%</span></div>' + carryHtml +
      '<div class="tasks">' + (rows || '<div class="empty"><b>今天还没有任务</b><span>先加一件十五分钟能收口的事。</span><button class="btn ghost small" data-action="add-task">＋ 加一件 15 分钟任务</button></div>') + '</div>' +
      '<div class="task-add"><button class="btn ghost small" data-action="add-task">＋ 新增</button><span class="footnote">任务按天结算；没做完的留在「以前遗留」，可随时带入今天。</span></div></div>';
  }

  function render(ctx, legacy) {
    if (!WB.LS || !WB.LS.query) return '<section class="page overview"><div class="card ls-empty"><h1>学习运行层暂时不可用</h1><p class="footnote">本机存储可能被拦截或脚本未加载完；可重新加载，或先回总览。</p><div class="ls-link-row"><button class="btn small" data-action="reload-page">重新加载</button><button class="btn ghost small" data-nav="today">返回总览</button></div></div></section>';
    var ov = null;
    try { ov = WB.LS.query.overview({}); } catch (e) { ov = null; }
    if (!ov) return '<section class="page overview"><div class="card ls-empty"><h1>学习运行层暂时不可用</h1><p class="footnote">读取本机学习证据失败；可重新加载，原有数据不会被清空。</p><div class="ls-link-row"><button class="btn small" data-action="reload-page">重新加载</button><button class="btn ghost small" data-nav="knowledge">去解行相应</button></div></div></section>';
    var prefs = WB.LS.store().readPrefs();
    var e = ctx.helpers.esc;
    var p = ov.primary;
    var now = ov.now;
    var slot = now.slot ? (now.slot.active ? '正在课表：' + now.slot.title : '下一节：' + now.slot.start + ' ' + now.slot.title) : '今日课表未排';
    var mainline = orderedMainline(ov.mainline, prefs);
    var mainHtml = mainline.length ? mainline.map(function (a, i) { return actionCard(a, i, mainline.length); }).join('') : '<div class="card lp-empty">现在没有排进来的学习块；点下方「＋ 添一块」或右侧轻入口开始。</div>';
    var activeLine = ov.active ? '<span class="pill teal">进行中：' + e(ov.active.title) + '</span>' : '<span class="pill">未开始学习块</span>';
    var primaryHtml = p ? '<div class="lp-primary-main"><div class="lp-primary-tags"><span class="pill teal">' + e(KIND_LABEL[p.kind] || p.kind) + '</span>' + activeLine + '<span class="lp-plan-note">' + e(slot) + '</span></div>' +
      '<h2>' + e(p.title) + '</h2><p>' + e(p.reason || '') + ' · 建议 ' + (p.minutes || now.minutes) + ' 分钟 · ' + ((p.steps || []).length || 1) + ' 步</p>' +
      '<div class="lp-primary-acts"><button class="btn lp-go" data-action="ls-start" data-id="' + e(p.id) + '">' + e(p.primaryLabel || '开始') + ' →</button>' +
      (ov.alternates && ov.alternates.length ? '<button class="btn ghost" data-action="ls-shuffle">换一个</button>' : '') +
      '<button class="btn ghost" data-action="ls-review-only"' + (ov.counts.due ? '' : ' disabled') + ' title="' + (ov.counts.due ? '只做过期复习' : '今天没有到期复习') + '">只复习' + (ov.counts.due ? ' ' + ov.counts.due : '') + '</button>' +
      '<button class="btn ghost" data-action="ls-low">低精力 5 分钟</button></div></div>' : '<div class="lp-primary-main"><h2>今天想先做哪一件？</h2><p>先选可用时长，下面会给出下一步。</p></div>';
    var sideHtml = '<div class="lp-now-side"><div><span>今天</span><b>' + now.at + '</b><small>' + e(now.weekday) + '</small></div><div class="lp-side-facts">' +
      '<button type="button" class="lp-fact" data-action="ls-review-only" title="' + (ov.counts.due ? '只看到期复习' : '今天没有到期复习') + '">到期复习 <b>' + ov.counts.due + '</b></button>' +
      '<button type="button" class="lp-fact" data-action="ls-quick" data-kind="error" title="错题回炉">错题待回炉 <b>' + ov.counts.errors + '</b></button>' +
      '<button type="button" class="lp-fact" data-action="ls-open-fold" data-fold="tasks" title="展开全部任务与遗留">未完成任务 <b>' + ov.counts.tasks + '</b></button>' +
      '<button type="button" class="lp-fact" data-action="ls-open-fold" data-fold="notes" title="展开学习速记本">速记 <b>' + ov.counts.notes + ' 条</b></button>' +
      '</div><button class="btn ghost small" data-nav="progress">看学情 →</button></div>';
    var notes = legacy.readQuickNotes();
    var lastNote = notes.length ? notes[notes.length - 1] : null;
    var quickEntries = [
      ['resume', '继续上次', ov.active ? '停在：' + ov.active.title : (WB.router && WB.router.last() ? '回到：' + (WB.router.last().title || WB.router.last().hash) : '从上次离开的地方续上')],
      ['preview', '预习下一节', ov.nextSection ? '10 分钟先看一遍' : '先定位当前在学'],
      ['error', '错题回炉', ov.counts.errors ? ov.counts.errors + ' 题待再对' : '暂无错题，去题库练几题'],
      ['recite', '背 1 段', '5–10 分钟能收口']
    ].map(function (x) { return '<button type="button" class="card lp-entry" data-action="ls-quick" data-kind="' + x[0] + '"><span class="kicker">' + x[1] + '</span><b>' + e(x[2]) + '</b><span class="lp-entry-go">进入 →</span></button>'; }).join('');
    var m = ctx.data.methodOfDay;
    var methodHtml = m ? '<div class="card method-of-day"><div class="top"><span class="pill ' + (ctx.data.colors[m.action] || 'blue') + '">' + e(ctx.data.labels[m.action] || m.action) + '</span><span class="pill">今日方法</span></div><div class="big">' + e(m.title) + '</div><p class="footnote">' + e(m.when) + '</p><div class="steps">' + (m.steps || []).slice(0, 3).map(function (s) { return '<div><i aria-hidden="true">·</i><span>' + e(s) + '</span></div>'; }).join('') + '</div><div class="hero-actions" style="margin-top:4px"><button class="btn small" data-action="open-method" data-id="' + e(m.id) + '">展开</button><button class="btn ghost small" data-action="next-method">换一个</button></div></div>' : '';
    var recHtml = legacy.recHtml ? legacy.recHtml(ctx, legacy.recSeed()) : '';
    var dockHtml = '<div class="card shortcut-dock"><div class="section-title"><div><p>常用工具、本科视图与板块，固定后出现在最前面</p></div><div class="section-actions"><span id="pinCountInline">' + ctx.data.pins.length + ' 项</span><button class="btn ghost small" data-action="manage-pins">管理</button></div></div><div class="pin-grid" id="pinDockInner">' + ctx.helpers.pinGridHtml() + '</div></div>';
    return '<section class="page overview lp-start" data-lp-start>' +
      '<div class="card lp-now">' +
      '  <div class="lp-now-head"><div><div class="kicker">启动台 · ' + e(now.weekday) + ' ' + e(now.day.slice(5)) + '</div><h1>现在做这一件</h1></div>' +
      '  <div class="lp-prefs"><div class="lp-chiprow"><span>可用</span>' + minuteChips(now.minutes) + '</div><div class="lp-chiprow"><span>精力</span>' + energyChips(now.energy) + '</div></div></div>' +
      '  <div class="lp-primary">' + primaryHtml + sideHtml + '</div>' +
      '</div>' +
      '<div class="lp-section-head"><div><h2>今日主线</h2><p>最多 4 块，按现在最该做的自动排；可换序、移除、添一块。</p></div><button class="btn ghost small" data-action="add-task">＋ 添一块</button></div>' +
      '<div class="lp-lines">' + mainHtml + '</div>' +
      '<div class="lp-quick-grid">' + quickEntries +
      '<div class="card lp-capture"><div class="kicker">快速记一笔</div><div class="lp-capture-row"><input id="lsQuickNote" maxlength="300" placeholder="一句卡点 / 错因 / 待办，回车就记" autocomplete="off" aria-label="快速记一笔"><button class="btn small" type="button" data-action="ls-quick-note">记下</button></div><small>' + (lastNote ? '最近：' + e(String(lastNote.text || '').slice(0, 60)) : '记下来会放进速记本，也会成为学习证据') + '</small></div>' +
      '</div>' +
      '<div class="lp-fold">' +
      '  <p class="lp-fold-tip">下面的旧面板默认收起，不再占首屏；需要时点开，原有功能都在。</p>' +
      '  <details class="lp-details" data-fold="plan"><summary>今日课表与时段</summary>' + legacy.planHtml(ctx, function () { return ''; }) + '</details>' +
      '  <details class="lp-details" data-fold="notes"><summary>学习速记本（' + notes.length + ' 条）</summary>' + legacy.quickNotesHtml(ctx, function () { return ''; }) + '</details>' +
      '  <details class="lp-details" data-fold="method"><summary>今日推进与今日方法</summary><section class="rec-card" id="recCard">' + recHtml + '</section>' + methodHtml + '</details>' +
      '  <details class="lp-details" data-fold="tasks"><summary>全部任务与遗留（' + ov.counts.tasks + ' 项未完成）</summary>' + taskFoldHtml(ctx, legacy) + '</details>' +
      '  <details class="lp-details" data-fold="dock"><summary>常用工具坞</summary>' + dockHtml + '</details>' +
      '</div>' +
      '</section>';
  }

  function bind(root, ctx) {
    if (root.__lsKey) root.removeEventListener('keydown', root.__lsKey);
    root.__lsKey = function (e) {
      if (e.target && e.target.id === 'lsQuickNote' && e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        var btn = root.querySelector('[data-action="ls-quick-note"]');
        if (btn) btn.click();
        return;
      }
      if (e.target && e.target.id === 'lsQuickNote' && e.key === 'Escape') { e.target.blur(); }
    };
    root.addEventListener('keydown', root.__lsKey);
  }

  WB.todayStart = { render: render, bind: bind, orderedMainline: orderedMainline };
})(window);