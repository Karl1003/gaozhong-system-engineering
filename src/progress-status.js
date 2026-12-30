(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var CODE_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
  var KIND_LABEL = { task: '今日任务', lesson: '课次', preview: '预习', review: '复习', practice: '回炉', recite: '必背', maintain: '整理' };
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
    var pData = ctx && ctx.data && ctx.data.progress ? ctx.data.progress() : { done: 0, total: 0, pct: 0 };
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
    var examDate = prefs.examPlan && prefs.examPlan.date;
    var examDl = WB.examMode && WB.examMode.daysLeft ? WB.examMode.daysLeft(examDate) : null;
    var examLabel = examDl == null ? '备考模式' : (examDl >= 0 ? '备考模式 · 剩 ' + examDl + ' 天' : '备考模式');

    var sugs = actions.length ? actions.map(function (a, i) {
      return '<div class="pg-sug' + (i === 0 ? ' is-first' : '') + '"><div><span class="tag">' + esc(KIND_LABEL[a.kind] || a.kind) + ' · ' + (a.minutes || 15) + ' 分钟</span><b>' + esc(a.title) + '</b><small>' + esc(a.reason || '') + '</small></div>' +
        '<button class="btn ' + (i === 0 ? '' : 'ghost ') + 'small" data-action="ls-start" data-id="' + esc(a.id) + '">' + esc(a.primaryLabel || '开始') + ' →</button></div>';
    }).join('') : '<div class="pg-empty">' + (noneYet ? '还没有学习证据。去总览启动第一块预习或课次，这里会按时间和证据自动给出下一步。' : '现在没有排进来的学习块。去总览添一件十五分钟能收口的事。') + '</div>';

    var weakHtml = '';
    if (tags.length) weakHtml += tags.map(function (t) { return '<div class="pg-weak-row"><span>错因 · ' + esc(t) + '</span><b>' + errorTags[t] + ' 题</b></div>'; }).join('');
    if (pendingNodes.length) weakHtml += pendingNodes.slice(0, 4).map(function (x) { return '<div class="pg-weak-row"><span>' + esc(x.sec) + ' · ' + esc(x.node) + '</span><b>' + esc(x.state) + '</b></div>'; }).join('');
    if (!weakHtml) weakHtml = '<div class="pg-empty">还没有薄弱证据。做题或卡片标记错误后，这里会出现错因与待巩固节点。</div>';

    var subjHtml = Object.keys(CODE_NAME).map(function (c) {
      var s = WB.LS.query.subjectState(c, {});
      var stats = s.stats || {};
      var cur = s.current;
      var hw = pct(stats.passed || 0, stats.nodeTotal || 0);
      var need = (stats.due || 0) + (stats.errors || 0);
      var badge = need ? '<em class="pg-badge warn">' + (stats.due ? '到期 ' + stats.due : '错题 ' + stats.errors) + '</em>' : (cur ? '<em class="pg-badge' + (cur.label === '已过关' ? '' : ' warn') + '">' + esc(cur.label) + '</em>' : '');
      var posHtml = '<div class="pg-pos"><span class="kicker">在学</span><b>' + esc(cur ? cur.title : '未定位') + '</b>' + (cur && cur.chapterTitle ? '<small>' + esc(cur.chapterTitle) + '</small>' : '') + '</div>';
      var roCur = WB.ReadingOnly && cur ? WB.ReadingOnly.of(cur.id) : null;
      var startBtn = cur ? (roCur ? '<button class="btn small" data-action="open-kn-sec" data-code="' + c + '" data-ci="' + roCur.ci + '" data-si="' + roCur.si + '">读这一节 →</button>' : '<button class="btn small" data-action="ls-start-sec" data-sec="' + esc(cur.id) + '" data-mode="' + (cur.state === '未学' ? 'preview' : 'lesson') + '">' + (cur.state === '未学' ? '预习这一节' : '继续这一节') + ' →</button>') : '';
      return '<article class="card pg-sub" data-subject="' + c + '">' +
        '<div class="pg-sub-head"><div><span class="kicker">' + CODE_NAME[c] + '</span><h2>' + (stats.passed || 0) + '<small>/' + (stats.nodeTotal || 0) + ' 节点过关</small></h2></div>' + badge + '</div>' +
        posHtml +
        '<div class="pg-meter" aria-hidden="true"><i style="width:' + hw + '%"></i></div>' +
        '<div class="pg-facts"><span><b>' + (stats.seen || 0) + '</b>只到见过</span><span><b>' + (stats.due || 0) + '</b>到期复习</span><span><b>' + (stats.errors || 0) + '</b>错题</span><span><b>' + (stats.sections || 0) + '</b>章节</span></div>' +
        '<div class="pg-sub-foot">' + startBtn + '<button class="btn ghost small" data-action="open-subject" data-subject="' + c + '">看全科</button></div>' +
        '</article>';
    }).join('');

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
      var sro = WB.ReadingOnly ? WB.ReadingOnly.of(s.id) : null;
      rows.push('<div class="pg-map-row' + (s.isCurrent ? ' is-current' : '') + '">' +
        '<span class="pg-map-no">' + esc(s.no) + '</span>' +
        '<div class="pg-map-main"><b>' + esc(s.title) + (s.isCurrent ? ' <span class="pill teal">在学</span>' : '') + '</b>' +
        '<small>过关 ' + s.passed + '/' + s.nodeCount + ' 节点 ' + dots(s.nodes) + '</small>' +
        '<details class="pg-sub-details"><summary>节点与证据</summary><div class="pg-node-mini">' + mini + '</div></details></div>' +
        '<div class="pg-map-acts">' + (s.due ? '<span class="pill amber">到期 ' + s.due + '</span>' : '') + (s.errors ? '<span class="pill rose">错 ' + s.errors + '</span>' : '') +
        '<span class="pill ' + statePillClass(s.label) + '">' + esc(s.label) + '</span>' +
        '<button class="btn ghost small" data-action="prep-open" data-sec="' + esc(s.id) + '" data-from="progress" title="这一节的备课包">备</button>' +
        '<button class="btn ' + (s.isCurrent ? '' : 'ghost') + ' small" data-action="' + (sro ? 'open-kn-sec' : 'ls-start-sec') + '" ' + (sro ? 'data-code="' + code + '" data-ci="' + sro.ci + '" data-si="' + sro.si + '"' : 'data-sec="' + esc(s.id) + '" data-mode="' + (s.state === '未学' ? 'preview' : 'lesson') + '"') + '>' + (sro ? '读' : (s.state === '未学' ? '预习' : '继续')) + ' →</button></div></div>');
    });
    var recent = (sum.recentBlocks || []).map(function (b) {
      var statusText = ({ done: '完成', partial: '部分完成', stuck: '卡住', skipped: '先放着', active: '进行中', paused: '暂停' })[b.status] || b.status;
      var when = String(b.finishedAt || b.updatedAt || b.createdAt || '').slice(5, 16).replace('T', ' ');
      return '<div class="pg-recent-row"><div><b>' + esc(b.title || '学习块') + '</b><small> · ' + statusText + (when ? ' · ' + esc(when) : '') + '</small></div>' + (b.status === 'active' || b.status === 'paused' ? '<button class="btn ghost small" data-action="ls-resume-block" data-id="' + esc(b.id) + '">继续</button>' : '') + '</div>';
    }).join('');

    return '<div class="pg-status">' +
      '<div class="pg-status-head"><div><div class="kicker">学情 · ' + esc(new Date().toLocaleDateString('zh-CN')) + '</div><h1>现在学得怎么样</h1><p>只报这一刻的动态：会了多少、还欠什么、下面先做哪一步。证据变了，这里就跟着变。</p></div>' +
      '<div class="actions"><button class="btn ghost small" data-action="metrics-open">指标报告</button><button class="btn ghost small" data-action="exam-toggle">' + esc(examLabel) + '</button><button class="btn ghost small" data-nav="today">回今天</button></div></div>' +
      (prefs.examOpen && WB.examMode ? WB.examMode.renderPanel(ctx) : '') +
      '<div class="pg-hero">' +
        '<button type="button" class="pg-metric card" data-nav="today"><span class="kicker">今日执行</span><b>' + pData.done + '<small>/' + (pData.total || 0) + '</small></b><span class="pg-meta">今日任务完成 · 收口 ' + sum.blocksClosedToday + ' 块</span></button>' +
        '<button type="button" class="pg-metric card" data-nav="progress"><span class="kicker">本周学习</span><b>' + sum.studyMinutesWeek + '<small> 分钟</small></b><span class="pg-meta">本周收口 ' + sum.blocksClosedWeek + ' 块 · 证据 ' + sum.eventCount + ' 条</span></button>' +
        '<button type="button" class="pg-metric card" data-action="start-review"><span class="kicker">到期复习</span><b>' + (due.length ? due.length + '<small> 张</small>' : '无') + '</b><span class="pg-meta">' + (due.length ? '先清到期卡，再开新的' : '今天没有到期卡') + '</span></button>' +
        '<button type="button" class="pg-metric card" data-action="ls-quick" data-kind="error"><span class="kicker">错题回炉</span><b>' + (errors.length ? errors.length + '<small> 题</small>' : '无') + '</b><span class="pg-meta">' + (errors.length ? '待再对一遍' : '暂无待回炉错题') + '</span></button>' +
      '</div>' +
      '<div class="pg-grid">' +
        '<div class="card pg-panel"><div class="section-title"><div><span class="kicker">下一步</span><h2>这一刻先做哪件</h2></div><p>按时间、课表、任务、到期与错题实时排</p></div><div class="pg-sugs">' + sugs + '</div></div>' +
        '<div class="card pg-panel"><div class="section-title"><div><span class="kicker">薄弱与回炉</span><h2>最该先修的地方</h2></div></div><div class="pg-weak-list">' + weakHtml + '</div><div class="actions" style="margin-top:8px"><button class="btn ghost small" data-action="ls-quick" data-kind="error">错题回炉</button><button class="btn ghost small" data-nav="practice">去题库</button></div></div>' +
      '</div>' +
      '<div class="section-title pg-sec-title"><div><span class="kicker">六科看板</span><h2>每科现在停在哪</h2></div><p>过关节点 / 在学小节 / 到期与错题，全部来自学习证据</p></div>' +
      '<div class="pg-subs">' + subjHtml + '</div>' +
      '<details class="pg-map-details"><summary>展开「' + esc(CODE_NAME[code] || code) + '」全部章节地图与最近课次（' + (st.sections || []).length + ' 节）</summary>' +
        '<div class="pg-map-head"><div class="pg-map-subjects">' + chips + '</div></div>' +
        '<div class="pg-map-list">' + (rows.length ? rows.join('') : '<div class="pg-empty">这一科还没有章节数据。</div>') + '</div>' +
        '<div class="section-title"><div><span class="kicker">最近课次</span><h2>上次停在哪</h2></div></div>' +
        '<div class="pg-recent-list">' + (recent || '<div class="pg-empty">还没有课次记录。从总览开始一块预习或课次。</div>') + '</div>' +
      '</details>' +
      '</div>';
  }
  WB.progressStatus = { render: render };
})(window);