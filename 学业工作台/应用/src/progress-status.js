(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var CODE_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function statePillClass(label) { return label === '已过关' ? 'teal' : label === '待巩固' ? 'amber' : label === '在学' ? 'blue' : ''; }
  function pct(n, d) { return d ? Math.round(n / d * 100) : 0; }
  function dots(nodes) {
    var list = nodes.slice(0, 12);
    return '<span class="pg-dots" aria-hidden="true">' + list.map(function (n) {
      var cls = n.state === '过关' ? 'on' : (n.state === '待复习' || n.state === '会一点') ? 'warn' : n.state === '见过' ? 'seen' : '';
      return '<i class="' + cls + '"></i>';
    }).join('') + '</span>';
  }
  function render(ctx) {
    if (!WB.LS || !WB.LS.query) return '';
    var sum = WB.LS.query.summary({});
    var prefs = WB.LS.store().readPrefs();
    var code = prefs.progressSubject || (WB.learningState && WB.learningState.lastSubject ? WB.learningState.lastSubject() : 'SX');
    var st = WB.LS.query.subjectState(code, {});
    var actions = WB.LS.query.nextActions({ limit: 3 });
    var primary = actions[0];
    var due = WB.LS.query.dueQueue({});
    var errors = WB.LS.query.errorQueue({});
    var errorTags = {};
    errors.forEach(function (x) { var k = x.tag || '错因未标'; errorTags[k] = (errorTags[k] || 0) + 1; });
    var tags = Object.keys(errorTags).sort(function (a, b) { return errorTags[b] - errorTags[a]; }).slice(0, 3);
    var pendingNodes = [];
    (st.sections || []).forEach(function (s) {
      s.nodes.forEach(function (n) {
        if (n.state === '会一点' || n.state === '待复习') pendingNodes.push({ sec: s.title, node: n.title, state: n.state });
      });
    });
    var noneYet = !sum.eventCount;
    var dueText = due.length ? due.length + ' 张到期卡' : '暂无到期卡';
    var ask1 = '<div class="pg-ask-card"><span class="kicker">会了</span><b>' + (noneYet ? '还没有学习证据' : '过关节点 ' + sum.nodesPassed + ' 个') + '</b><small>' + (noneYet ? '做完第一块预习或课次，这里才开始计数。' : '见过 ' + sum.nodesSeen + ' / ' + sum.nodeTotal + ' 个节点 · 证据来自预习、课次、卡片与题目。') + '</small></div>';
    var ask2 = '<div class="pg-ask-card"><span class="kicker">还欠</span><b>' + dueText + ' · 错题 ' + errors.length + ' 题</b><small>' + (sum.nodesSeen - sum.nodesPassed > 0 ? '还有 ' + (sum.nodesSeen - sum.nodesPassed) + ' 个节点只到「见过 / 会一点」，没到过关。' : '目前没有「见过但未过关」的节点证据。') + '</small></div>';
    var ask3 = '<div class="pg-ask-card"><span class="kicker">先做</span><b>' + esc(primary ? primary.title : '从总览启动第一块') + '</b><small>' + esc(primary ? (primary.reason || '') + ' · 约 ' + primary.minutes + ' 分钟' : '用时与精力会在总览里裁剪这一步。') + '</small>' + (primary ? '<button class="btn small" data-action="ls-start" data-id="' + esc(primary.id) + '">' + esc(primary.primaryLabel || '开始') + ' →</button>' : '<button class="btn small" data-nav="today">去总览</button>') + '</div>';
    var chips = Object.keys(CODE_NAME).map(function (c) {
      return '<button type="button" class="chip' + (c === code ? ' on' : '') + '" data-action="progress-subject" data-code="' + c + '">' + CODE_NAME[c] + '</button>';
    }).join('');
    var rows = [];
    var lastChap = '';
    (st.sections || []).forEach(function (s) {
      if (s.chapterTitle && s.chapterTitle !== lastChap) { lastChap = s.chapterTitle; rows.push('<div class="kicker pg-chap-label">' + esc(s.chapterTitle) + '</div>'); }
      var mini = s.nodes.map(function (n) {
        var cls = n.state === '过关' ? 'ok' : (n.state === '待复习' || n.state === '会一点') ? 'warn' : '';
        return '<span class="' + cls + '">' + esc(n.title) + ' · ' + esc(n.label) + '</span>';
      }).join('');
      rows.push('<div class="pg-map-row' + (s.isCurrent ? ' is-current' : '') + '">' +
        '<span class="pg-map-no">' + esc(s.no) + '</span>' +
        '<div class="pg-map-main"><b>' + esc(s.title) + (s.isCurrent ? ' <span class="pill teal">在学</span>' : '') + '</b>' +
        '<small>过关 ' + s.passed + '/' + s.nodeCount + ' 节点 ' + dots(s.nodes) + '</small>' +
        '<details class="pg-sub-details"><summary>节点与证据</summary><div class="pg-node-mini">' + mini + '</div></details></div>' +
        '<div class="pg-map-acts">' + (s.due ? '<span class="pill amber">到期 ' + s.due + '</span>' : '') + (s.errors ? '<span class="pill rose">错 ' + s.errors + '</span>' : '') +
        '<span class="pill ' + statePillClass(s.label) + '">' + esc(s.label) + '</span>' +
        '<button class="btn ghost small" data-action="prep-open" data-sec="' + esc(s.id) + '" data-from="progress" title="这一节的备课包">备</button>' +
        '<button class="btn ' + (s.isCurrent ? '' : 'ghost') + ' small" data-action="ls-start-sec" data-sec="' + esc(s.id) + '" data-mode="' + (s.state === '未学' ? 'preview' : 'lesson') + '">' + (s.state === '未学' ? '预习' : '继续') + ' →</button></div></div>');
    });
    var weakHtml = '';
    if (tags.length) weakHtml += tags.map(function (t) { return '<div class="pg-weak-row"><span>错因 · ' + esc(t) + '</span><b>' + errorTags[t] + ' 题</b></div>'; }).join('');
    if (pendingNodes.length) weakHtml += pendingNodes.slice(0, 5).map(function (x) { return '<div class="pg-weak-row"><span>' + esc(x.sec) + ' · ' + esc(x.node) + '</span><b>' + esc(x.state) + '</b></div>'; }).join('');
    if (!weakHtml) weakHtml = '<div class="pg-empty-mini">还没有薄弱证据。做题或卡片标记错误后，这里会出现错因与待巩固节点。</div>';
    var recent = (sum.recentBlocks || []).map(function (b) {
      var statusText = ({ done: '完成', partial: '部分完成', stuck: '卡住', skipped: '先放着', active: '进行中', paused: '暂停' })[b.status] || b.status;
      var when = String(b.finishedAt || b.updatedAt || b.createdAt || '').slice(5, 16).replace('T', ' ');
      return '<div class="pg-recent-row"><div><b>' + esc(b.title || '学习块') + '</b><small> · ' + statusText + (when ? ' · ' + esc(when) : '') + '</small></div>' + (b.status === 'active' || b.status === 'paused' ? '<button class="btn ghost small" data-action="ls-resume-block" data-id="' + esc(b.id) + '">继续</button>' : '') + '</div>';
    }).join('');
    var weakCount = Math.max(0, sum.nodesSeen - sum.nodesPassed);
    var examDate = prefs.examPlan && prefs.examPlan.date;
    var examDl = WB.examMode && WB.examMode.daysLeft ? WB.examMode.daysLeft(examDate) : null;
    var examLabel = examDl == null ? '备考模式' : (examDl >= 0 ? '备考模式 · 剩 ' + examDl + ' 天' : '备考模式');
    return '<div class="pg-status">' +
      '<div class="pg-topline"><div><div class="kicker">学习决策台 · ' + esc(new Date().toLocaleDateString('zh-CN')) + '</div><h1>学情</h1><p>先回答三件事：会了什么、还欠什么、现在先做哪件。细账与导出在「计划与档案」。</p></div>' +
      '<div class="actions"><button class="btn ghost small" data-action="metrics-open">指标报告</button><button class="btn ghost small" data-action="exam-toggle">' + esc(examLabel) + '</button><button class="btn ghost small" data-nav="today">回今天</button></div></div>' +
      (prefs.examOpen && WB.examMode ? WB.examMode.renderPanel(ctx) : '') +
      '<div class="pg-ask">' + ask1 + ask2 + ask3 + '</div>' +
      '<div class="pg-status-grid">' +
      '  <div class="card pg-map-card"><div class="pg-map-head"><div><span class="kicker">掌握地图 · ' + esc(st.name || code) + '</span><h2>按章 / 节看证据，不编百分比</h2></div><div class="pg-map-subjects">' + chips + '</div></div>' +
      '    <div class="pg-map-list">' + (rows.length ? rows.join('') : '<div class="pg-empty-mini">这一科还没有章节数据。</div>') + '</div></div>' +
      '  <div class="pg-status-side">' +
      '    <div class="card pg-weak-card"><div class="section-title"><div><span class="kicker">薄弱与回炉</span><h2>先修最常错的地方</h2></div></div><div class="pg-weak-list">' + weakHtml + '</div>' +
      '      <div class="actions" style="margin-top:8px"><button class="btn ghost small" data-action="ls-quick" data-kind="error">错题回炉</button><button class="btn ghost small" data-nav="practice">去题库</button></div></div>' +
      '    <div class="card pg-rhythm-card"><div class="section-title"><div><span class="kicker">时间与节律</span><h2>这一周真的学了多少</h2></div></div>' +
      '      <div class="pg-rhythm-facts"><div><b>' + sum.blocksWeek + '</b><span>本周收口块</span></div><div><b>' + sum.studyMinutesWeek + '</b><span>本周分钟</span></div><div><b>' + weakCount + '</b><span>只到会一点</span></div></div>' +
      '      <small>学习证据 ' + sum.eventCount + ' 条' + (sum.firstEventAt ? ' · 最早 ' + esc(String(sum.firstEventAt).slice(0, 10)) : '') + '</small></div>' +
      '    <div class="card pg-recent-card"><div class="section-title"><div><span class="kicker">最近课次</span><h2>上次停在哪</h2></div></div><div class="pg-recent-list">' + (recent || '<div class="pg-empty-mini">还没有课次记录。从总览开始一块预习或课次。</div>') + '</div></div>' +
      '  </div>' +
      '</div></div>';
  }
  WB.progressStatus = { render: render };
})(window);