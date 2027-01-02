(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var KIND_LABEL = { task: '今日任务', lesson: '课次', preview: '预习', review: '复习', practice: '回炉', recite: '必背', maintain: '整理' };
  var SUBJECT_NAMES = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };
  var BLOCK_NAME = { exam: '期末作战台', notes: '学习速记', plan: '今日课表', tasks: '今日任务', dock: '总览快捷', method: '今日方法', status: '系统状态' };
  var HERO_MS = 20000;
  var HIDE_KEY = 'wb-dash-today-hidden';
  var heroIdx = 0;
  var heroTimer = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function minuteChips(cur) {
    return '<div class="lp-minis" role="group" aria-label="可用时长">' + [5, 15, 25, 45, 90].map(function (m) {
      return '<button type="button" class="lp-mini' + (Number(cur) === m ? ' on' : '') + '" data-action="ls-minutes" data-value="' + m + '">' + m + ' 分</button>';
    }).join('') + '</div>';
  }
  function energyChips(cur) {
    return '<div class="lp-minis" role="group" aria-label="当前精力">' + [['low', '低精力'], ['mid', '一般'], ['high', '状态好']].map(function (x) {
      return '<button type="button" class="lp-mini' + (cur === x[0] ? ' on' : '') + '" data-action="ls-energy" data-value="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  function head(k) {
    return '<div class="dash-head">' +
      '<span class="dash-name">' + BLOCK_NAME[k] + '</span>' +
      '<div class="dash-tools"><details class="dash-menu">' +
      '<summary title="面板设置" aria-label="面板设置：' + BLOCK_NAME[k] + '">⋯</summary>' +
      '<div class="dash-menu-pop">' +
      '<button type="button" class="dash-btn dash-size" data-dash-size title="面板大小：自适应 → 窄 → 半宽 → 整行">自适应</button>' +
      '<button type="button" class="dash-btn dash-skin" data-dash-skin title="面板版式：默认 → 轨道控制 → 台账 → 苏式">默认</button>' +
      '<button type="button" class="dash-btn dash-x" data-dash-hide title="收起成小条">收起</button>' +
      '<button type="button" class="dash-btn dash-reset" data-dash-reset title="恢复默认顺序、大小、版式并全部展开">重置</button>' +
      '</div></details></div></div>' +
      '<div class="dash-mini"><b>' + BLOCK_NAME[k] + '</b><button type="button" class="btn ghost small" data-dash-expand>展开</button></div>';
  }
  function readHidden() {
    try {
      var raw = JSON.parse(localStorage.getItem(HIDE_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function prefsHtml(pref) {
    var hidden = readHidden();
    var mins = [5, 10, 15, 25, 30, 45];
    var cur = Number(pref.taskMinutes) || 15;
    var panels = [['dock', '总览快捷'], ['method', '今日方法'], ['status', '系统状态']];
    return '<details class="today-pref" id="todayPref">' +
      '<summary>今日页设置</summary>' +
      '<div class="today-pref-panel">' +
        '<div class="tp-row"><b>新任务默认时长</b><div class="tp-chips">' +
          mins.map(function (m) { return '<button type="button" class="tp-chip' + (cur === m ? ' on' : '') + '" data-today-min="' + m + '" aria-pressed="' + (cur === m) + '">' + m + ' 分</button>'; }).join('') +
        '</div></div>' +
        '<div class="tp-row"><b>显示这些面板</b><div class="tp-chips">' +
          panels.map(function (x) {
            var on = hidden.indexOf(x[0]) < 0;
            return '<button type="button" class="tp-chip' + (on ? ' on' : '') + '" data-today-panel="' + x[0] + '" aria-pressed="' + on + '">' + x[1] + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="tp-note">面板还能在下方每块右上 ⋯ 拖动排序、切换大小与版式、重置；这里只做最快开关。</div>' +
      '</div></details>';
  }
  function slideHtml(o) {
    var e = o.esc || esc;
    
    var facts = (o.facts && o.facts.length)
      ? '<div class="lp-hero-facts">' + o.facts.filter(Boolean).map(function (x) { return '<span class="lp-hero-chip">' + e(x) + '</span>'; }).join('') + '</div>'
      : '';
    var lead = o.lead ? '<p class="lp-hero-lead">' + e(o.lead) + '</p>' : '';
    var more = o.more ? '<details class="lp-hero-more"><summary>' + e(o.moreSummary || '展开查看依据') + '</summary><div class="lp-hero-more-body">' + o.more + '</div></details>' : '';
    return '<div class="hero-slide-head">' +
        (o.pill ? '<span class="pill ' + e(o.tone || 'teal') + '">' + e(o.pill) + '</span>' : '') +
        '<span class="hero-slide-kicker">' + e(o.kicker || '') + '</span>' +
      '</div>' +
      '<div class="lp-hero-step"><b class="hero-slide-title">' + e(o.title || '') + '</b></div>' +
      facts + lead + more +
      (!facts && !lead && !more && o.meta ? '<p class="lp-hero-reason">' + e(o.meta) + '</p>' : '') +
      (o.method ? '<div class="hero-slide-method">' + o.method + '</div>' : '') +
      '<div class="overview-actions">' + o.actions + '</div>';
  }
  function pad2(n) { return String(n).length < 2 ? '0' + n : String(n); }
  function ledgerOf(pData) {
    var q = null;
    if (pData && typeof pData.activityCount === 'number' && typeof pData.eventsCount === 'number') q = pData;
    else {
      try { q = WB.LearningSelectors && WB.LearningSelectors.todayProgress ? WB.LearningSelectors.todayProgress({}) : null; } catch (e) { q = null; }
      if (!q) { try { q = WB.LS && WB.LS.query && WB.LS.query.summary ? WB.LS.query.summary({}) : null; } catch (e2) { q = null; } }
    }
    q = q || {};
    return {
      activityCount: Number(q.activityCount) || 0,
      objectiveCorrectQuestions: Number(q.objectiveCorrectQuestions) || 0,
      eventsCount: Number(q.eventsCount != null ? q.eventsCount : q.eventCount) || 0,
      blocksCount: Number(q.blocksCount) || 0,
      eventsToday: Number(q.eventsToday) || 0,
      blocksToday: Number(q.blocksToday) || 0
    };
  }
  function stepSlide(item, isPrimary, now, slot, ov, resume, escFn) {
    var e = escFn;
    var label = KIND_LABEL[item.kind] || item.kind || '下一步';
    var facts = ['约 ' + (item.minutes || now.minutes) + ' 分钟'];
    if (slot) facts.push(slot);
    var reason = item.reason || '';
    var acts = '<button class="btn lp-go" data-action="ls-start" data-id="' + e(item.id) + '">' + e(item.primaryLabel || '开始') + ' →</button>';
    if (isPrimary) {
      if (ov.alternates && ov.alternates.length) acts += '<button class="btn ghost" data-action="ls-shuffle">换一个</button>';
      if (item.id) acts += '<button class="btn ghost" data-action="ls-dismiss" data-id="' + e(item.id) + '" title="今天不再优先推荐这条，可在提示条撤销">今天先不做</button>';
      acts += '<button class="btn ghost" data-action="ls-review-only"' + (ov.counts.due ? '' : ' disabled') + '>' + (ov.counts.due ? '只复习 ' + ov.counts.due : '今天无到期复习') + '</button>' +
        '<button class="btn ghost" data-action="ls-low">低精力 5 分钟</button>' + (resume || '');
    }
    return slideHtml({
      esc: e, tone: isPrimary ? 'teal' : 'blue', pill: label,
      kicker: isPrimary ? '现在最该做' : '备选建议',
      title: item.title || '', facts: facts,
      lead: reason.length <= 46 ? reason : '',
      more: reason.length > 46 ? '<p>' + e(reason) + '</p>' : '',
      moreSummary: '为什么推荐这件', actions: acts
    });
  }
  function examData() {
    var fe = WB.finalExam;
    if (!fe || typeof fe.countdown !== 'function') return null;
    var cd = fe.countdown();
    if (!cd) return null;
    var list = fe.todayList ? fe.todayList() : [];
    var checked = fe.checkedCodes ? fe.checkedCodes() : [];
    var doneN = 0;
    list.forEach(function (x) { if (checked.indexOf(x.code) >= 0) doneN += 1; });
    return { cd: cd, list: list, done: doneN, checked: checked };
  }
  function stageSlide(e, now) {
    var sp = WB.StagePack;
    if (!sp || typeof sp.todayPlan !== 'function') return '';
    var p = null;
    try { p = sp.todayPlan({ minutes: now.minutes, energy: now.energy, today: now.day }); } catch (err) { p = null; }
    if (!p || !p.items || !p.items.length) return '';
    if (p.unitId && WB.learningState && WB.learningState.posSource && WB.learningState.posSource(String(p.unitId).slice(0, 2)) === 'saved') {
      var posNow = WB.learningState.getPos ? WB.learningState.getPos(String(p.unitId).slice(0, 2)) : null;
      var mapNow = window.WB_MAP || {};
      var subjNow = (mapNow.subjects || []).filter(function (s) { return s.code === String(p.unitId).slice(0, 2); })[0];
      var chNow = subjNow && posNow ? (subjNow.chapters || [])[posNow.ci] : null;
      var secNow = chNow && posNow ? (chNow.sections || [])[posNow.si] : null;
      if (secNow && secNow.id && secNow.id !== p.unitId) return '';
    }
    var j = p.judgement || {};
    var energyLabel = { low: '低精力', mid: '一般', high: '状态好' }[p.energy] || p.energy || '一般';
    var daysTxt = p.examDays == null ? '' : (p.examDays > 0 ? ('离估算考试日还有 ' + p.examDays + ' 天') : (p.examDays === 0 ? '今天就是估算考试日' : '估算考试日已过 ' + Math.abs(p.examDays) + ' 天'));
    var facts = ['容量 ' + p.capacityMin + ' 分钟', '精力 ' + energyLabel, daysTxt, '今日 ' + p.items.length + ' 件'].filter(Boolean);
    var listHtml = '<ol class="lp-hero-list">' + p.items.map(function (it, i) {
      return '<li><span class="lp-list-code">' + e(it.reasonCode || '') + '</span><b>' + e(it.title) + '</b><em>' + e(it.minutes) + ' 分钟</em></li>';
    }).join('') + '</ol>';
    var more = '<p><b>这一节：</b>' + e(p.range) + '</p>' +
      '<p><b>过关线：</b>' + e(p.passLine.text) + '</p>' +
      '<p><b>考试估算：</b>' + e(p.exam.date + ' · ' + (p.exam.note || '估算')) + '</p>' +
      '<p><b>今日清单：</b></p>' + listHtml +
      (p.deferred && p.deferred.length ? '<p class="footnote">顺延 ' + p.deferred.length + ' 件：不记失败、不改掌握。</p>' : '');
    var title = p.subjectName + ' ' + p.sliceTitle;
    var acts = p.items.map(function (it, i) {
      return '<button class="btn' + (i === 0 ? ' lp-go' : ' ghost') + '" data-action="ls-start-sec" data-sec="' + e(it.unitId || p.unitId) + '" data-stage-item="' + e(it.taskId) + '" data-stage-code="' + e(it.reasonCode) + '" data-stage-engine="' + e(p.engineSchema || '') + '">' +
        (i === 0 ? '开始：' : '第 ' + (i + 1) + ' 件：') + e(it.shortTitle || it.title) + ' →</button>';
    }).join('');
    var judgePassed = j.state === '已过关' || j.state === '会';
    var judgeRelearn = j.state === '需回炉' || j.state === '要回炉';
    acts += '<span class="pill ' + (judgePassed ? 'teal' : (judgeRelearn ? 'amber' : 'blue')) + '" data-stage-judge="' + e(j.state) + '" data-stage-reason="' + e(j.reasonCode) + '" data-stage-detail="' + e(j.detail) + '">判定：' + e(j.state) + '（自评不计）</span>';
    return slideHtml({
      esc: e,
      tone: judgePassed ? 'teal' : (judgeRelearn ? 'amber' : 'blue'),
      pill: '阶段包 · 调度引擎 v1',
      kicker: '高一上期末 · 当前判定：' + j.state + ' · ' + (j.detail || ''),
      title: title,
      facts: facts,
      more: more,
      moreSummary: '查看调度依据与今日清单（' + p.items.length + ' 项）',
      actions: acts
    });
  }
  function examSlide(e) {
    var x = examData();
    if (!x) return '';
    var cd = x.cd, d = WB.finalExam.data() || {};
    var rows = (d.progress && d.progress.rows) || [];
    var pick = ['SX', 'WL', 'HX', 'SW'].map(function (c) {
      var r = rows.filter(function (y) { return y.code === c; })[0];
      return r ? r.name + '：' + r.at : '';
    }).filter(Boolean).join(' · ');
    var days = cd.days == null ? '' : (cd.days > 0 ? '离估算考试日还有 ' + cd.days + ' 天' : (cd.days === 0 ? '今天是估算考试日' : '估算考试日已过 ' + Math.abs(cd.days) + ' 天'));
    var first = x.list[0] || {};
    var facts = ['考试日 ' + cd.date, '窗口 ' + (cd.window || '待定'), '今日六科 ' + x.done + '/' + x.list.length];
    var more = '<p><b>估算说明：</b>' + e(cd.note || '待学校通知') + '</p>' +
      (cd.official ? '<p><b>官方口径：</b>' + e(cd.official) + '</p>' : '') +
      (pick ? '<p><b>真实进度：</b>' + e(pick) + '</p>' : '') +
      (first.today ? '<p><b>今天（' + e(first.range || '') + '）：</b>' + e(first.today) + '</p>' : '');
    var acts = '<button class="btn lp-go" data-action="focus-dash" data-block="exam">看今天六科（已勾 ' + x.done + '/' + x.list.length + '）↓</button>' +
      '<button class="btn ghost" data-nav="progress">到学情备考模式</button>' +
      '<button class="btn ghost" data-action="open-subject" data-subject="' + e(first.code || 'SX') + '">进' + e(first.name || '数学') + '</button>';
    return slideHtml({
      esc: e, tone: 'amber', pill: '期末作战台',
      kicker: '高一上期末 · 数据截至 ' + ((d.progress && d.progress.asOf) || '—'),
      title: '期末作战台 · ' + (days || ('估算考试日 ' + cd.date)),
      facts: facts,
      more: more,
      moreSummary: '查看估算依据与真实进度',
      actions: acts
    });
  }
  function recSlide(ctx, item, pos, total) {
    var e = ctx.helpers.esc;
    var method = ctx.data.methodById ? ctx.data.methodById(item.method) : null;
    var isSys = item.s === 'SYS';
    var name = isSys ? '系统' : (SUBJECT_NAMES[item.s] || item.s);
    var acts = isSys
      ? '<button class="btn lp-go" data-nav="build">进法依程式 →</button>'
      : '<button class="btn lp-go" data-action="open-subject" data-subject="' + e(item.s) + '">进入' + e(name) + ' →</button>' +
        '<button class="btn ghost" data-action="rec-to-task" data-subject="' + e(item.s) + '" data-title="' + e(item.todo) + '" data-method="' + e(item.method || '') + '">加入今日</button>';
    var methodHtml = method ? '<button type="button" class="hero-method" data-action="open-method" data-id="' + e(method.id) + '" title="' + e(method.when || '') + '"><span>配方法</span><b>' + e(method.title) + '</b></button>' : '';
    
    var todo = String(item.todo || '');
    var bits = todo.split('；');
    var leadTxt = bits[0] || '';
    var restTxt = bits.slice(1).join('；');
    var moreRec = (leadTxt.length > 56 ? '<p>' + e(leadTxt) + '</p>' : '') + (restTxt ? '<p><b>本周继续：</b>' + e(restTxt) + '</p>' : '');
    return slideHtml({
      esc: e, tone: 'blue', pill: '期末推进',
      kicker: name + ' · 期末 · 第 ' + pad2(pos + 1) + ' / ' + pad2(total) + ' 条',
      title: item.chap || '',
      lead: leadTxt.length <= 56 ? leadTxt : '',
      more: moreRec,
      moreSummary: '查看本周进度与安排',
      method: methodHtml, actions: acts
    });
  }
  function tasksBlock(ctx, legacy, p) {
    var e = ctx.helpers.esc, day = legacy.wbTodayKey();
    var all = ctx.data.tasks || [];
    var todayTasks = all.filter(function (t) { return legacy.wbTaskDay(t) === day; });
    var carry = all.filter(function (t) { return legacy.wbTaskDay(t) < day && !t.done; });
    var oldDone = all.filter(function (t) { return legacy.wbTaskDay(t) < day && t.done; }).length;
    var rows = todayTasks.map(function (t) {
      return '<div class="task ' + (t.done ? 'done' : '') + '" data-task-id="' + e(t.id) + '">' +
        '<button class="check" data-action="toggle-task" data-id="' + e(t.id) + '" title="完成">✓</button>' +
        '<div class="task-main"><b>' + e(t.title) + '</b><span>' + e(t.note || '') + (t.cardId ? ' · 卡：' + e(((ctx.data.cards || []).find(function (c) { return c.id === t.cardId; }) || {}).title || '已归档的卡') : '') + ' · ' + (t.minutes || 15) + ' 分钟' + (t.startedAt ? ' · <em class="task-elapsed" data-task-started="' + t.startedAt + '" data-task-done="' + (t.doneAt || 0) + '">已学 ' + legacy.wbTaskSpent(t) + ' 分钟</em>' : '') + '</span></div>' +
        '<span class="tag">' + e(SUBJECT_NAMES[t.subject] || t.subject || '任务') + '</span>' +
        '<button class="btn ghost small" data-action="start-task" data-id="' + e(t.id) + '">' + (t.startedAt ? '继续' : '开始') + '</button>' +
        '<button class="btn ghost small" data-action="edit-task" data-id="' + e(t.id) + '">编辑</button>' +
        '<button class="del" data-action="delete-task" data-id="' + e(t.id) + '" title="删除这项">×</button></div>';
    }).join('');
    var carryHtml = carry.length ? '<div class="task-carry"><div class="progress-meta"><span>以前遗留 ' + carry.length + ' 项' + (carry.length > 10 ? ' · 先挑 2–3 件，其余留这里不会丢' : '') + '</span><button class="btn ghost small" data-action="carry-all">全部带入今天（' + carry.length + '）</button></div>' + carry.map(function (t) {
      return '<div class="task carry"><span class="tag">' + e(legacy.wbTaskDay(t).slice(5)) + '</span><div class="task-main"><b>' + e(t.title) + '</b><span>' + e(t.note || '') + ' · ' + (t.minutes || 15) + ' 分钟</span></div><button class="btn ghost small" data-action="carry-task" data-id="' + e(t.id) + '">带入今天</button><button class="del" data-action="delete-task" data-id="' + e(t.id) + '">×</button></div>';
    }).join('') + '</div>' : '';
    var fe = examData();
    var feHint = fe ? '<span>期末六科任务在「期末作战台」面板：今天已打勾 ' + fe.done + ' / ' + fe.list.length + '。</span> <button class="btn ghost small" data-action="focus-dash" data-block="exam">看期末作战台 ↓</button>' : '';
    return '<div class="dash-block" data-block="tasks">' + head('tasks') +
      '<div class="card today-panel"><div class="progress"><i style="width:' + p.pct + '%"></i></div><div class="progress-meta"><span>' + (oldDone ? '更早完成 ' + oldDone + ' 件 · ' : '') + '已完成 ' + p.done + ' 件</span><span>' + p.pct + '%</span></div>' + carryHtml +
      '<div class="tasks">' + (rows || '<div class="empty"><b>今天还没有任务</b><span>先加一件十五分钟能收口的事，做完再添下一件。</span>' + feHint + '</div>') + '</div>' +
      '<div class="task-add"><button class="btn ghost small" data-action="add-task">＋ 新增</button><span class="footnote">任务按天结算；没做完的留在「以前遗留」，可随时带入今天。</span></div></div></div>';
  }
  function subjectStripHtml(e) {
    var map = window.WB_MAP || { subjects: [] };
    var order = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'];
    var subs = (map.subjects || []).slice().sort(function (a, b) { return order.indexOf(a.code) - order.indexOf(b.code); });
    if (!subs.length) return '';
    var q = WB.LS && WB.LS.query && typeof WB.LS.query.subjectState === 'function' ? WB.LS.query : null;
    var LS = WB.learningState || null;
    var meta = {
      YW: ['文', 'amber', 'pen'], SX: ['数', 'teal', 'sigma'], YY: ['英', 'blue', 'globe'],
      WL: ['物', 'violet', 'atom'], HX: ['化', 'teal', 'flask'], SW: ['生', 'amber', 'dna']
    };
    var ico = function (name, cls) { return (window.WB && typeof window.WB.icon === 'function') ? window.WB.icon(name, cls) : ''; };
    var tiles = subs.map(function (s) {
      var m = meta[s.code] || [String(s.name || s.code).slice(0, 1), 'teal'];
      var st = null;
      try { st = q ? q.subjectState(s.code, {}) : null; } catch (err) { st = null; }
      var stats = (st && st.stats) || {};
      var passed = Number(stats.passed) || 0;
      var total = Number(stats.nodeTotal) || 0;
      var pct = total ? Math.max(0, Math.min(100, Math.round(passed / total * 100))) : 0;
      var desc = LS && LS.describePos ? LS.describePos(s.code) : null;
      var cur = (st && st.current) || null;
      var where = cur ? (cur.title || cur.chapterTitle || '') : (desc ? (desc.sectionTitle || desc.chapterTitle || '') : '');
      return '<div class="subject-tile-wrap tone-' + m[1] + '">' +
        '<a class="subject-tile" href="#/subject/' + e(s.code) + '" data-tile-subject="' + e(s.code) + '" title="进入' + e(s.name) + '目录（不直接进必背）">' +
          '<span class="subject-tile-glyph" aria-hidden="true">' + (ico(m[2], 'subject-ico') || e(m[0])) + '</span>' +
          '<span class="subject-tile-body"><b>' + e(s.name) + '</b><small>' + e(where || '进入目录查看') + '</small></span>' +
          '<span class="subject-tile-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
          '<span class="subject-tile-pct">' + (total ? pct + '%' : '目录') + '</span>' +
        '</a>' +
        '<a class="subject-tile-new" href="#/subject/' + e(s.code) + '" target="_blank" rel="noopener" title="在新窗口单独打开' + e(s.name) + '目录" aria-label="在新窗口打开' + e(s.name) + '目录">↗</a>' +
      '</div>';
    }).join('');
    return '<section class="subject-strip" aria-label="六科快捷入口">' +
      '<div class="subject-strip-head"><div class="subject-strip-titlewrap"><h2 class="title-with-insignia"><span class="title-insignia" aria-hidden="true">' + ico('medal-subjects') + '</span><span class="title-label">六科总览</span></h2><p class="title-sub">今天从哪一科继续？</p></div><span class="subject-strip-hint">点一科进它的目录 · 每个目录可单独开窗口</span></div>' +
      '<div class="subject-strip-grid">' + tiles + '</div>' +
    '</section>';
  }
  function render(ctx, legacy) {
    if (!WB.LS || !WB.LS.query) return '<section class="page overview"><div class="card ls-empty"><h1>学习运行层暂时不可用</h1><p class="footnote">本机存储可能被拦截或脚本未加载完；可重新加载，或先回总览。</p><div class="ls-link-row"><button class="btn small" data-action="reload-page">重新加载</button><button class="btn ghost small" data-nav="today">返回总览</button></div></div></section>';
    var ov = null;
    try { ov = WB.LS.query.overview({}); } catch (e) { ov = null; }
    if (!ov) return '<section class="page overview"><div class="card ls-empty"><h1>学习运行层暂时不可用</h1><p class="footnote">读取本机学习证据失败；可重新加载，原有数据不会被清空。</p><div class="ls-link-row"><button class="btn small" data-action="reload-page">重新加载</button><button class="btn ghost small" data-nav="knowledge">去解行相应</button></div></div></section>';
    var e = ctx.helpers.esc;
    var p = ov.primary, now = ov.now;
    if (ov.active && (!p || !(p.resume && p.blockId === ov.active.id))) {
      var activeResume = (ov.mainline || []).find(function (a) { return a.resume && a.blockId === ov.active.id; });
      if (activeResume) p = activeResume;
    }
    var pData = ctx.data.progress();
    var led = ledgerOf(pData);
    var slot = now.slot ? (now.slot.active ? '课表中：' + now.slot.title : '下一节 ' + now.slot.start + ' · ' + now.slot.title) : '今日课表未排';
    var last = window.WB && WB.router && WB.router.last ? WB.router.last() : null;
    var resume = last && last.hash && last.key !== 'today' ? '<button class="btn ghost" data-action="resume-last" title="回到上次离开的位置' + (last.title ? '：' + e(last.title) : '') + '">继续上次</button>' : '';
    var pref = (window.WBSettings && window.WBSettings.get && window.WBSettings.get()) || {};
    var slides = [];
    var stageHero = stageSlide(e, now);
    if (stageHero) slides.push({ type: 'stage', html: stageHero });
    var examHero = examSlide(e);
    if (examHero) slides.push({ type: 'step', html: examHero });
    var primarySlide = null;
    if (p) {
      primarySlide = { type: 'step', html: stepSlide(p, true, now, slot, ov, resume, e) };
      slides.push(primarySlide);
      var alts = ov.alternates || [];
      for (var ai = 0; ai < alts.length && ai < 2; ai++) {
        if (alts[ai] && alts[ai].id && (!p || alts[ai].id !== p.id)) slides.push({ type: 'step', html: stepSlide(alts[ai], false, now, slot, ov, '', e) });
      }
    } else {
      slides.push({ type: 'step', html: slideHtml({ esc: e, kicker: '今天从这里开始', title: '今天还没有下一步', lead: '先排一件十五分钟能收口的事，或者记一笔现在卡住的地方。', actions: '<button class="btn" data-action="add-task">＋ 加一件 15 分钟任务</button><button class="btn ghost" data-action="ls-low">低精力 5 分钟</button>' + resume }) });
    }
    if (!stageHero && primarySlide) slides = [primarySlide].concat(slides.filter(function (s) { return s !== primarySlide; }));
    if (legacy.recPool) {
      var pool = legacy.recPool();
      var seed = legacy.recSeed ? legacy.recSeed() : 0;
      for (var ri = 0; ri < pool.length; ri++) {
        var ridx = ((seed + ri) % pool.length + pool.length) % pool.length;
        slides.push({ type: 'rec', html: recSlide(ctx, pool[ridx], ri, pool.length) });
      }
    }
    var nSlides = slides.length;
    var curIdx = ((heroIdx % nSlides) + nSlides) % nSlides;
    var slidesHtml = slides.map(function (s, i) {
      return '<article class="hero-slide hero-slide--' + s.type + (i === curIdx ? ' is-active' : '') + '" data-hero-slide="' + i + '" role="group" aria-roledescription="slide" aria-label="第 ' + (i + 1) + ' / ' + nSlides + ' 条建议"' + (i === curIdx ? '' : ' inert aria-hidden="true"') + '>' + s.html + '</article>';
    }).join('');
    var ticksHtml = slides.map(function (s, i) {
      return '<button type="button" class="hero-tick' + (i === curIdx ? ' on' : '') + '" data-hero-dot="' + i + '" aria-label="第 ' + (i + 1) + ' 条建议" title="第 ' + (i + 1) + ' / ' + nSlides + ' 条" aria-current="' + (i === curIdx ? 'true' : 'false') + '"></button>';
    }).join('');
    var carousel = '<div class="hero-carousel is-playing" id="heroCarousel" data-type-scope="today.heroReel" data-type-label="总览建议" aria-roledescription="carousel" aria-label="今日建议，自动翻页">' +
      '<div class="hero-stage" id="heroStage">' + slidesHtml + '</div>' +
      '<div class="hero-reel" title="每 20 秒自动翻页；悬停或键盘聚焦暂停">' +
        '<span class="hero-count" id="heroCount"><b>' + pad2(curIdx + 1) + '</b><i>/ ' + pad2(nSlides) + '</i></span>' +
        '<div class="hero-reel-nav">' +
          '<button type="button" class="hero-ctrl" data-hero-prev title="上一条" aria-label="上一条建议">‹</button>' +
          '<div class="hero-ticks" role="group" aria-label="建议索引">' + ticksHtml + '</div>' +
          '<button type="button" class="hero-ctrl" data-hero-next title="下一条" aria-label="下一条建议">›</button>' +
        '</div>' +
        '<span class="hero-progress" aria-hidden="true"><i></i></span>' +
        '<button type="button" class="hero-ctrl hero-pause" data-hero-pause title="暂停/恢复自动翻页" aria-label="暂停自动翻页" aria-pressed="false">Ⅱ</button>' +
      '</div>' +
    '</div>';
    var dueCount = ov.counts.due || 0;
    var rDue = ov.counts.reciteDue || ((ov.recite && ov.recite.dueCount) || 0);
    var firstRecite = (ov.recite && ov.recite.due && ov.recite.due[0]) || null;
    var reviewAttr, reviewTitle, reviewBig, reviewSmall;
    if (dueCount) {
      reviewAttr = ' data-action="start-review"';
      reviewTitle = '开始今日到期复习' + (rDue ? '；另有必背 ' + rDue + ' 篇到期' : '');
      reviewBig = dueCount + ' 张';
      reviewSmall = '先复习再开新课' + (rDue ? ' · 必背 ' + rDue + ' 篇到期' : '');
    } else if (rDue && firstRecite) {
      reviewAttr = ' data-action="open-recite" data-code="' + e(firstRecite.subject || 'YW') + '" data-title="' + e(encodeURIComponent(firstRecite.title || '')) + '"';
      reviewTitle = '打开必背：' + firstRecite.title + (rDue > 1 ? '（另有 ' + (rDue - 1) + ' 篇）' : '');
      reviewBig = rDue + ' 篇';
      reviewSmall = '必背到期 · 点此复习';
    } else {
      reviewAttr = ' data-action="start-review"';
      reviewTitle = '今天没有到期卡';
      reviewBig = '无';
      reviewSmall = '今天没有到期卡';
    }
    var ico = function (name, cls) { return (window.WB && typeof window.WB.icon === 'function') ? window.WB.icon(name, cls) : ''; };
    var stats = '<div class="overview-stats">' +
      '<button type="button" class="overview-stat" data-nav="progress" title="打开学情" aria-label="今日进度：学习活动 ' + led.activityCount + ' 次，客观答对 ' + led.objectiveCorrectQuestions + ' 题，事件 ' + led.eventsCount + ' 条，学习块 ' + led.blocksCount + ' 块" data-today-activity="' + led.activityCount + '" data-today-objective="' + led.objectiveCorrectQuestions + '"><span>' + ico('target', 'stat-ico') + '今日进度</span><b class="stat-text">' + led.activityCount + ' 次学习活动</b><i class="progress-line"><em style="width:' + pData.pct + '%"></em></i><small>今日任务 ' + pData.done + ' / ' + pData.total + ' 件 · 客观答对 ' + led.objectiveCorrectQuestions + ' 题</small></button>' +
      '<button type="button" class="overview-stat"' + reviewAttr + ' title="' + e(reviewTitle) + '" aria-label="到期复习"><span>' + ico('clock', 'stat-ico') + '到期复习</span><b>' + e(reviewBig) + '</b><small>' + e(reviewSmall) + '</small></button>' +
      '<button type="button" class="overview-stat" data-action="ls-quick" data-kind="error" title="错题回炉" aria-label="错题回炉"><span>' + ico('loop', 'stat-ico') + '错题回炉</span><b>' + (ov.counts.errors ? ov.counts.errors + ' 题' : '无') + '</b><small>' + (ov.counts.errors ? '待再对一遍' : '暂无错题，去题库练几题') + '</small></button>' +
      '<button type="button" class="overview-stat" data-action="focus-dash" data-block="tasks" title="看下面的今日任务面板" aria-label="未完成任务"><span>' + ico('flag', 'stat-ico') + '未完成任务</span><b>' + ov.counts.tasks + ' 件</b><small>' + (ov.counts.tasks ? '在下面今日任务面板里' : '今天还没排任务') + '</small></button>' +
      '</div>';
    var ledgerHtml = '<div class="card today-ledger" data-today-ledger data-events-count="' + led.eventsCount + '" data-blocks-count="' + led.blocksCount + '" data-activity-count="' + led.activityCount + '" data-objective-count="' + led.objectiveCorrectQuestions + '">' +
      '<div class="section-title"><div class="title-wrap"><h2 class="title-with-insignia"><span class="title-insignia" aria-hidden="true">' + ico('medal-ledger') + '</span><span class="title-label">学习账本</span></h2><p class="title-sub">今日学习活动与掌握证据</p></div><p>本机账本 · 与旧任务分栏，不合并为掌握率</p></div>' +
      '<div class="mini">' +
        '<div class="mini-row"><span title="按本机学习事件计数：开始、步骤切换、答题、收口等每条操作算 1 次">学习活动</span><b data-ledger-activity>' + led.activityCount + ' 次</b></div>' +
        '<div class="mini-row"><span>客观答对（去重题号）</span><b data-ledger-objective>' + led.objectiveCorrectQuestions + ' 题</b></div>' +
        '<div class="mini-row"><span title="本机存储键：sz-learn-events-v1">事件账本</span><b data-ledger-events>' + led.eventsCount + ' 条</b></div>' +
        '<div class="mini-row"><span title="本机存储键：sz-learn-blocks-v1">学习块记录</span><b data-ledger-blocks>' + led.blocksCount + ' 块</b></div>' +
      '</div>' +
    '</div>';
    var m = ctx.data.methodOfDay;
    var methodHtml = m ? '<div class="card method-of-day"><div class="top"><span class="pill ' + (ctx.data.colors[m.action] || 'blue') + '">' + e(ctx.data.labels[m.action] || m.action) + '</span><span class="pill">今日方法</span></div><div class="big">' + e(m.title) + '</div><p class="footnote">' + e(m.when) + '</p><div class="steps">' + (m.steps || []).slice(0, 3).map(function (s) { return '<div><i aria-hidden="true">·</i><span>' + e(s) + '</span></div>'; }).join('') + '</div><div class="hero-actions" style="margin-top:4px"><button class="btn small" data-action="open-method" data-id="' + e(m.id) + '">展开</button><button class="btn ghost small" data-action="next-method">换一个</button></div></div>' : '';
    var used = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); used += (k.length + String(localStorage.getItem(k) || '').length); } } catch (e2) {}
    var statusRows = [
      ['本机存储', 'localStorage · ' + (used / 1024).toFixed(1) + ' KB'],
      ['卡片与任务', (pData.total || 0) + ' 项今日任务 · ' + (((window.COUNT || {}).cards || (ctx.data.cards || []).length) || 0).toLocaleString('zh-CN') + ' 张知识卡（板块内，全库 ' + (((window.COUNT || {}).cardsTotal) || 0).toLocaleString('zh-CN') + '）'],
      ['学习账本', '学习活动 ' + led.activityCount + ' 次 · 客观答对 ' + led.objectiveCorrectQuestions + ' 题 · 事件 ' + led.eventsCount + ' 条 · 块 ' + led.blocksCount + ' 块'],
      ['运行方式', window.WBDesktop ? '桌面版 · 关窗可驻托盘' : '网页版 · 仅当前浏览器'],
      ['下次课表', slot || '今日未排']
    ];
    var statusHtml = '<div class="card status-mini"><div class="section-title"><div><p>本机运行与数据状态；排查「没生效」时先看这里</p></div></div>' +
      statusRows.map(function (r) { return '<div class="mini-row"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') +
      '<div class="hero-actions" style="margin-top:6px"><button class="btn ghost small" data-nav="status">打开系统状态</button></div></div>';
    return '<section class="page overview" data-lp-start>' +
      '<div class="overview-hero">' +
        '<span class="hero-ghost" aria-hidden="true">ORBIT-07 // TRACK</span>' +
        ((WB.cosmosSvg && typeof WB.cosmosSvg.wall === 'function') ? WB.cosmosSvg.wall('today') : '') +
        '<svg class="hero-flow" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
          '<defs><linearGradient id="flowA" x1="0" y1="0" x2="1" y2="0"><stop class="flow-stop-a" offset="0" stop-opacity="0"/><stop class="flow-stop-a" offset=".28" stop-opacity=".62"/><stop class="flow-stop-b" offset=".72" stop-opacity=".62"/><stop class="flow-stop-b" offset="1" stop-opacity="0"/></linearGradient></defs>' +
          '<path class="flow-line" d="M-10 170 C 90 130, 170 198, 275 158 S 440 80, 545 122 S 610 165, 660 138"/>' +
          '<path class="flow-line flow-b" d="M-10 196 C 100 160, 200 210, 320 172 S 480 110, 580 146 S 625 176, 660 158"/>' +
        '</svg>' +
        '<svg class="hero-orbit" viewBox="0 0 1120 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
          '<defs><radialGradient id="orbitGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#8bfff2" stop-opacity=".55"/><stop offset="1" stop-color="#8bfff2" stop-opacity="0"/></radialGradient></defs>' +
          '<g class="orb-planes">' +
            '<path class="orb-ring orb-ring-outer" d="M 1353.82 1.94 C 1383.48 120.91 1141.66 283.64 813.71 365.41 C 485.75 447.17 195.84 417.02 166.18 298.06 C 136.52 179.09 378.34 16.36 706.29 -65.41 C 1034.25 -147.17 1324.16 -117.02 1353.82 1.94 Z"/>' +
            '<path class="orb-ring orb-ring-main" d="M 1256.79 26.14 C 1280.57 121.52 1077.43 254.3 803.06 322.71 C 528.69 391.12 286.99 369.25 263.21 273.86 C 239.43 178.48 442.57 45.7 716.94 -22.71 C 991.31 -91.12 1233.01 -69.25 1256.79 26.14 Z"/>' +
            '<path class="orb-ring orb-ring-cross" d="M 1173.34 268.52 C 1152.64 340.73 950.8 346.19 722.51 280.73 C 494.23 215.27 325.95 103.68 346.66 31.48 C 367.36 -40.73 569.2 -46.19 797.49 19.27 C 1025.77 84.73 1194.05 196.32 1173.34 268.52 Z"/>' +
            '<path class="orb-ring orb-ring-inner" d="M 1066.61 73.55 C 1078.91 122.85 951.59 197.05 782.26 239.27 C 612.92 281.49 465.68 275.75 453.39 226.45 C 441.09 177.15 568.41 102.95 737.74 60.73 C 907.08 18.51 1054.32 24.25 1066.61 73.55 Z"/>' +
            '<circle class="orb-core" cx="760" cy="150" r="48"/>' +
            '<circle class="orb-core-ring" cx="760" cy="150" r="68"/>' +
            '<path class="orb-axis" d="M 120 150 H 1090 M 760 5 V 295"/>' +
          '</g>' +
          '<g class="orb-stars">' +
            '<circle cx="72" cy="44" r="1.8"/><circle cx="148" cy="118" r="1.2"/><circle cx="232" cy="42" r="1.5"/><circle cx="318" cy="96" r="1.1"/><circle cx="402" cy="30" r="1.6"/><circle cx="486" cy="72" r="1.2"/><circle cx="566" cy="38" r="1.4"/><circle cx="646" cy="118" r="1.1"/><circle cx="108" cy="214" r="1.2"/><circle cx="286" cy="246" r="1.3"/><circle cx="438" cy="216" r="1.1"/><circle cx="602" cy="262" r="1.5"/><circle cx="986" cy="36" r="1.4"/><circle cx="1062" cy="178" r="1.2"/><circle cx="1014" cy="264" r="1.3"/><circle cx="908" cy="276" r="1.2"/>' +
          '</g>' +
          '<g class="orb-track">' +
            '<path class="orb-lane" d="M 392 300 C 560 284, 676 232, 790 170 S 968 74, 1140 96"/>' +
            '<path class="orb-lane orb-lane-dash" d="M 392 300 C 560 284, 676 232, 790 170 S 968 74, 1140 96"/>' +
            '<circle class="orb-node" cx="560" cy="270" r="4.5"/><circle class="orb-node" cx="790" cy="170" r="4.5"/><circle class="orb-node" cx="1016" cy="84" r="4.5"/>' +
            '<g class="orb-ship">' +
              '<circle class="orb-ship-glow" cx="1000" cy="254" r="39" fill="url(#orbitGlow)"/>' +
              '<path class="orb-ship-jet" d="M 968.21 260.76 L 938.96 266.97 M 967.67 258.21 L 948.33 261 M 968.75 263.3 L 949.95 268.63"/>' +
              '<path class="orb-ship-tail" d="M 973.22 253.05 L 964.51 249.58 L 968.13 254.13 Z M 975.92 265.76 L 969.37 272.47 L 970.83 266.84 Z"/>' +
              '<path class="orb-ship-wing" d="M 993.56 248.72 L 979.42 238.44 L 971.79 240.06 L 984.66 250.62 Z M 996.27 261.44 L 987.52 276.59 L 979.89 278.21 L 987.36 263.33 Z"/>' +
              '<path class="orb-ship-body" d="M 973.22 253.05 L 1008.82 245.48 L 1027.98 248.05 L 1011.52 258.2 L 975.92 265.76 Z"/>' +
              '<path class="orb-ship-nozzle" d="M 973.76 255.59 L 967.13 255.67 L 969.29 265.84 L 975.38 263.22 Z"/>' +
              '<path class="orb-ship-cockpit" d="M 1005.66 249.34 L 1016.53 250.49 L 1007.06 255.95 Z"/>' +
            '</g>' +
          '</g>' +
          ((WB.cosmosSvg && typeof WB.cosmosSvg.hero === 'function') ? WB.cosmosSvg.hero() : '') +
        '</svg>' +
        '<svg class="hero-construct" viewBox="0 0 1120 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
          '<g class="hc-posters">' +
            '<path class="hc-wedge" d="M 585 300 L 1120 48 L 1120 300 Z"/>' +
            '<path class="hc-wedge-gold" d="M 585 300 L 1120 48 L 1120 63 L 616 300 Z"/>' +
            '<path class="hc-slash" d="M 882 0 L 962 0 L 738 300 L 658 300 Z"/>' +
            '<circle class="hc-disc" cx="748" cy="152" r="128"/>' +
            '<circle class="hc-disc-inner" cx="748" cy="152" r="92"/>' +
            '<path class="hc-spoke" d="M 604 252 L 892 52"/>' +
            '<path class="hc-block-cream" d="M 928 34 L 1012 34 L 990 58 L 906 58 Z"/>' +
            '<path class="hc-block-gold" d="M 1012 34 L 1042 34 L 1020 58 L 990 58 Z"/>' +
            '<circle class="hc-disc-left" cx="86" cy="150" r="214"/>' +
            '<circle class="hc-ring-left" cx="86" cy="150" r="176"/>' +
          '</g>' +
        '</svg>' +
        '<div class="overview-copy">' +
          '<div class="overview-topline">' +
            '<div class="kicker">' + e(ctx.helpers.todayText()) + ' · ' + e(now.at) + '</div>' +
            prefsHtml(pref) +
          '</div>' +
          '<div class="hero-title" data-type-scope="today.heroTitle" data-type-label="总览主标题"><h1>这一步，做什么</h1></div>' + carousel +
          '<div class="lp-hero-prefs"><span>可用</span>' + minuteChips(now.minutes) + '<span>精力</span>' + energyChips(now.energy) + '</div>' +
        '</div>' + stats +
      '</div>' +
      subjectStripHtml(e) +
      ledgerHtml +
      '<div class="dash-bar" id="dashBar"></div>' +
      '<div class="dash" id="wbDash">' +
        (WB.finalExam && WB.finalExam.renderBlock ? WB.finalExam.renderBlock(ctx, head) : '') +
        legacy.quickNotesHtml(ctx, head) +
        legacy.planHtml(ctx, head) +
        tasksBlock(ctx, legacy, pData) +
        '<div class="dash-block" data-block="dock" data-type-scope="today.dock" data-type-label="常用工具">' + head('dock') +
          '<div class="card shortcut-dock"><div class="section-title"><div><p>常用工具、本科视图与板块，固定后出现在最前面</p></div><div class="section-actions"><span id="pinCountInline">' + ctx.data.pins.length + ' 项</span><button class="btn ghost small" data-action="manage-pins">管理</button></div></div><div class="pin-grid" id="pinDockInner">' + ctx.helpers.pinGridHtml() + '</div></div>' +
        '</div>' +
        '<div class="dash-block" data-block="method" data-type-scope="today.method" data-type-label="今日方法">' + head('method') + methodHtml + '</div>' +
        '<div class="dash-block" data-block="status" data-type-scope="today.status" data-type-label="本机状态">' + head('status') + statusHtml + '</div>' +
      '</div>' +
      '</section>';
  }
  function setupHero(root) {
    if (root.__heroStop) { try { root.__heroStop(); } catch (e) {} root.__heroStop = null; }
    var car = root.querySelector('#heroCarousel');
    if (!car) return;
    var stage = car.querySelector('#heroStage');
    var slides = Array.prototype.slice.call(car.querySelectorAll('.hero-slide'));
    if (!slides.length) return;
    var dots = Array.prototype.slice.call(car.querySelectorAll('[data-hero-dot]'));
    var n = slides.length;
    var cur = ((heroIdx % n) + n) % n;
    var paused = false, hover = false, focused = false, elapsed = 0;
    var doc = root.ownerDocument;
    var win = doc.defaultView;
    function syncPauseBtn() {
      var b = car.querySelector('[data-hero-pause]');
      if (!b) return;
      b.textContent = paused ? '▶' : 'Ⅱ';
      b.setAttribute('aria-pressed', paused ? 'true' : 'false');
      b.setAttribute('aria-label', paused ? '恢复自动翻页' : '暂停自动翻页');
    }
    function restartBar() {
      var bar = car.querySelector('.hero-progress i');
      if (!bar) return;
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
    }
    function fitStage() {
      if (!stage) return;
      var el = slides[cur];
      if (el) stage.style.height = Math.round(el.offsetHeight) + 'px';
    }
    function syncPlaying() {
      var playing = !paused && !hover && !focused && !doc.hidden;
      car.classList.toggle('is-playing', playing);
      car.classList.toggle('is-paused', !playing);
    }
    function go(i, dir) {
      var next = ((i % n) + n) % n;
      if (next === cur) return;
      var oldEl = slides[cur], newEl = slides[next];
      oldEl.classList.remove('is-active');
      oldEl.classList.add(dir < 0 ? 'is-leaving-back' : 'is-leaving');
      oldEl.setAttribute('inert', '');
      oldEl.setAttribute('aria-hidden', 'true');
      var oldIdx = cur;
      win.setTimeout(function () { oldEl.classList.remove('is-leaving', 'is-leaving-back'); if (oldIdx !== cur) slides[oldIdx] && slides[oldIdx].classList.remove('is-leaving', 'is-leaving-back'); }, 600);
      newEl.classList.remove('is-leaving', 'is-leaving-back');
      newEl.classList.add('is-active');
      newEl.removeAttribute('inert');
      newEl.removeAttribute('aria-hidden');
      cur = next; heroIdx = cur;
      dots.forEach(function (d, di) {
        d.classList.toggle('on', di === cur);
        d.setAttribute('aria-current', di === cur ? 'true' : 'false');
      });
      var cnt = car.querySelector('#heroCount b');
      if (cnt) cnt.textContent = pad2(cur + 1);
      elapsed = 0;
      restartBar();
      fitStage();
    }
    function onClick(ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var prev = t.closest('[data-hero-prev]');
      if (prev) { go(cur - 1, -1); return; }
      var next = t.closest('[data-hero-next]');
      if (next) { go(cur + 1, 1); return; }
      var dot = t.closest('[data-hero-dot]');
      if (dot) { var di = Number(dot.dataset.heroDot) || 0; go(di, di > cur ? 1 : -1); return; }
      var pause = t.closest('[data-hero-pause]');
      if (pause) { paused = !paused; syncPauseBtn(); syncPlaying(); if (!paused) { elapsed = 0; restartBar(); } return; }
      var recNext = t.closest('[data-rec-next]');
      if (recNext) { ev.preventDefault(); go(cur + 1, 1); }
    }
    function onEnter() { hover = true; syncPlaying(); }
    function onLeave() { hover = false; syncPlaying(); }
    function onFocusIn() { focused = true; syncPlaying(); }
    function onFocusOut(ev) { if (!ev.relatedTarget || !car.contains(ev.relatedTarget)) { focused = false; syncPlaying(); } }
    function onVisibility() { syncPlaying(); }
    function onResize() { fitStage(); }
    function onKey(ev) {
      if (!ev.target || !ev.target.closest || !ev.target.closest('#heroCarousel')) return;
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(cur - 1, -1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); go(cur + 1, 1); }
    }
    car.addEventListener('click', onClick);
    car.addEventListener('pointerenter', onEnter);
    car.addEventListener('pointerleave', onLeave);
    car.addEventListener('focusin', onFocusIn);
    car.addEventListener('focusout', onFocusOut);
    doc.addEventListener('visibilitychange', onVisibility);
    win.addEventListener('resize', onResize);
    root.addEventListener('keydown', onKey);
    fitStage();
    
    if (win.requestAnimationFrame) win.requestAnimationFrame(fitStage);
    win.setTimeout(fitStage, 80);
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) doc.fonts.ready.then(fitStage);
    var heroRO = null, heroRaf = 0;
    if (win.ResizeObserver) {
      heroRO = new win.ResizeObserver(function () {
        if (heroRaf) return;
        heroRaf = win.requestAnimationFrame(function () { heroRaf = 0; fitStage(); });
      });
      slides.forEach(function (s) { heroRO.observe(s); });
    }
    clearInterval(heroTimer);
    heroTimer = win.setInterval(function () {
      if (paused || hover || focused || doc.hidden) return;
      if (win.WB && WB.onboarding && WB.onboarding.isOpen && WB.onboarding.isOpen()) return;
      elapsed += 1;
      if (elapsed >= HERO_MS / 1000) go(cur + 1, 1);
    }, 1000);
    syncPauseBtn();
    syncPlaying();
    if (!car.classList.contains('is-playing')) {  }
    root.__heroStop = function () {
      clearInterval(heroTimer); heroTimer = 0;
      car.removeEventListener('click', onClick);
      car.removeEventListener('pointerenter', onEnter);
      car.removeEventListener('pointerleave', onLeave);
      car.removeEventListener('focusin', onFocusIn);
      car.removeEventListener('focusout', onFocusOut);
      doc.removeEventListener('visibilitychange', onVisibility);
      win.removeEventListener('resize', onResize);
      root.removeEventListener('keydown', onKey);
      if (heroRO) { heroRO.disconnect(); heroRO = null; }
      if (heroRaf) { win.cancelAnimationFrame(heroRaf); heroRaf = 0; }
    };
  }
  function setupPrefs(root) {
    function syncPanelButtons() {
      var dash = root.querySelector('#wbDash');
      var api = dash && dash.__dashApi;
      if (!api) return;
      root.querySelectorAll('[data-today-panel]').forEach(function (b) {
        var shown = api.isShown(b.dataset.todayPanel);
        b.classList.toggle('on', shown);
        b.setAttribute('aria-pressed', shown ? 'true' : 'false');
      });
    }
    var prefBox = root.querySelector('#todayPref');
    if (prefBox) prefBox.addEventListener('toggle', function () { if (prefBox.open) syncPanelButtons(); });
    if (root.__todayPrefClick) root.removeEventListener('click', root.__todayPrefClick);
    root.__todayPrefClick = function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var minBtn = t.closest('[data-today-min]');
      if (minBtn) {
        var m = Number(minBtn.dataset.todayMin) || 15;
        if (window.WBSettings && window.WBSettings.set) {
          try { window.WBSettings.set({ taskMinutes: m }, { quiet: true }); } catch (e) {}
        }
        root.querySelectorAll('[data-today-min]').forEach(function (b) {
          var on = Number(b.dataset.todayMin) === m;
          b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        return;
      }
      var panelBtn = t.closest('[data-today-panel]');
      if (panelBtn) {
        var k = panelBtn.dataset.todayPanel;
        var dash = root.querySelector('#wbDash');
        var api = dash && dash.__dashApi;
        if (api) {
          var nowShown = api.isShown(k);
          api.setShown(k, !nowShown);
          var shown = !nowShown;
          panelBtn.classList.toggle('on', shown);
          panelBtn.setAttribute('aria-pressed', shown ? 'true' : 'false');
        }
      }
    };
    root.addEventListener('click', root.__todayPrefClick);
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
    setupHero(root);
    setupPrefs(root);
  }
  WB.todayStart = { render: render, bind: bind };
})(window);
