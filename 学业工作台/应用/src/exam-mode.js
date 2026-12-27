(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var CODES = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
  var NAMES = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function daysLeft(dateStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!m) return null;
    var target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (target.getFullYear() !== Number(m[1]) || target.getMonth() !== Number(m[2]) - 1 || target.getDate() !== Number(m[3])) return null;
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }
  function statePillClass(label) { return label === '已过关' ? 'teal' : label === '待巩固' ? 'amber' : label === '在学' ? 'blue' : ''; }
  function defaultExamDate() {
    var sp = root.WB_STAGE_PACK;
    if (sp && sp.window && sp.window.examDate) return sp.window.examDate;
    var fe = root.WB_FINAL_EXAM;
    return fe && fe.exam && fe.exam.date ? fe.exam.date : '';
  }

  function setupHtml(plan) {
    var selected = Array.isArray(plan.subjects) && plan.subjects.length ? plan.subjects : CODES.slice();
    var weights = plan.weights || {};
    var picks = CODES.map(function (code) {
      var on = selected.indexOf(code) >= 0;
      var w = Number(weights[code]) || 1;
      var opts = [['0.8', '轻 0.8×'], ['1', '标准 1×'], ['1.5', '重点 1.5×'], ['2', '主攻 2×']].map(function (x) {
        return '<option value="' + x[0] + '"' + (Math.abs(w - Number(x[0])) < 0.01 ? ' selected' : '') + '>' + x[1] + '</option>';
      }).join('');
      return '<div class="exam-subj-pick' + (on ? ' is-on' : '') + '">' +
        '<label><input type="checkbox" name="examSubject" value="' + code + '"' + (on ? ' checked' : '') + '><span>' + NAMES[code] + '</span></label>' +
        '<select name="examWeight-' + code + '" aria-label="' + NAMES[code] + '权重">' + opts + '</select></div>';
    }).join('');
    return '<div class="exam-setup" data-exam-form>' +
      '<div class="exam-setup-row">' +
      '<label class="exam-field"><span>考试日期</span><input type="date" id="examDate" class="exam-input" value="' + esc(plan.date || defaultExamDate()) + '"></label>' +
      '<div class="exam-field exam-field-note"><span>范围</span><b>当前册 · 必修一（六科已入图章节）</b><small>默认按估算日 ' + esc(defaultExamDate()) + '（估算 · 待学校通知，见总览「期末作战台」）；学校通知后在这里改日期，只改本机计划。</small></div>' +
      '</div>' +
      '<div class="exam-field exam-field-wide"><span>参加学科与权重</span><div class="exam-subj-picks">' + picks + '</div></div>' +
      '<div class="exam-setup-foot"><button type="button" class="btn small" data-action="exam-save">保存并生成计划</button><span class="footnote">不选日期也能用回炉卷与清单；保存后总览的「下一步」会按考前顺序重排。</span></div>' +
      '</div>';
  }

  function renderPanel() {
    if (!WB.LS || !WB.LS.query || !WB.LS.query.examState) return '';
    var ex = WB.LS.query.examState({});
    var prefs = WB.LS.store().readPrefs();
    var plan = prefs.examPlan || {};
    var setup = setupHtml(plan);
    var dl = ex.daysLeft;
    var feExam = root.WB_FINAL_EXAM && root.WB_FINAL_EXAM.exam ? root.WB_FINAL_EXAM.exam : null;
    var feDate = defaultExamDate();
    var feDl = !ex.hasPlan && feDate ? daysLeft(feDate) : null;
    var countdown = '';
    if (ex.hasPlan) {
      if (dl > 0) countdown = '离考试还有 <b>' + dl + '</b> 天';
      else if (dl === 0) countdown = '<b>今天就是考试日</b>';
      else countdown = '考试日期已过 <b>' + Math.abs(dl) + '</b> 天';
    } else if (feDl != null) {
      if (feDl > 0) countdown = '未设日期，按估算日 ' + esc(feDate) + '（' + esc((feExam && feExam.dateNote) || '估算') + '）还有 <b>' + feDl + '</b> 天';
      else if (feDl === 0) countdown = '<b>今天是估算考试日</b>（' + esc((feExam && feExam.dateNote) || '估算') + '）';
      else countdown = '估算考试日已过 <b>' + Math.abs(feDl) + '</b> 天';
    }
    var head = '<div class="exam-head"><div><span class="kicker">备考模式 · 大考倒计时</span><h2>' +
      (ex.hasPlan ? esc(ex.date) + ' · ' + countdown : (feDl != null ? esc(feDate) + ' 估算 · ' + countdown : '先设考试日期，按当前册排出「先补哪」')) + '</h2>' +
      '<p class="footnote">只排本机计划与回炉顺序，不编题、不补事实；题与卡都来自已有题库、关系索引和节点卡。</p></div>' +
      '<div class="exam-head-acts">' +
      (ex.hasPlan ? '<button type="button" class="btn ghost small" data-action="exam-paper" data-limit="5">回炉卷 5 题</button><button type="button" class="btn ghost small" data-action="exam-paper" data-limit="10">10 题</button><button type="button" class="btn ghost small" data-action="exam-checklist">导出清单</button><button type="button" class="btn ghost small" data-action="exam-copy-checklist">复制清单</button>' : '') +
      '<button type="button" class="btn ghost small" data-action="exam-toggle">收起</button></div></div>';

    var facts = '<div class="exam-facts">' +
      '<div><b>' + ex.totals.unlearned + '</b><span>未学节</span></div>' +
      '<div><b>' + ex.totals.learning + '</b><span>在学 / 待巩固</span></div>' +
      '<div><b>' + ex.totals.passed + '</b><span>已过关节</span></div>' +
      '<div><b>' + ex.totals.typesPending + '</b><span>未过关题型</span></div>' +
      '<div><b>' + ex.totals.errors + '</b><span>错题回炉</span></div>' +
      '<div><b>' + ex.totals.due + '</b><span>到期卡</span></div>' +
      '</div>';

    var topHtml = '';
    if (ex.topTypes.length) {
      topHtml = '<div class="exam-top-list">' + ex.topTypes.slice(0, 6).map(function (t) {
        var meta = '共 ' + t.count + ' 题 · 已对 ' + t.passed + ' · 已练 ' + t.attempted + (t.wrong ? ' · 错 ' + t.wrong : '');
        return '<div class="exam-top-row"><div class="exam-top-main"><span class="pill ' + statePillClass(t.state) + '">' + esc(t.subjectName) + '</span><b>' + esc(t.secTitle) + ' · ' + esc(t.typeName) + '</b><small>权重 ' + t.weight + '× · ' + meta + '</small></div>' +
          '<button type="button" class="btn small" data-action="exam-practice" data-sec="' + esc(t.secId) + '" data-type="' + esc(t.typeId) + '">练这个题型 →</button></div>';
      }).join('') + '</div>';
    } else {
      topHtml = '<div class="exam-empty-soft"><b>当前没有已接入且未过关的题型</b><span>先按下面的学科地图逐节预习/继续；做完题或标卡片后，这里会按权重和错题排出优先次序。</span></div>';
    }

    var mapHtml = ex.subjects.map(function (sub, idx) {
      var passed = sub.sections.filter(function (s) { return s.state === '已过关'; }).length;
      var unlearned = sub.sections.filter(function (s) { return s.state === '未学'; }).length;
      var rows = sub.sections.map(function (s) {
        var acts = '';
        if (s.errors) acts += '<span class="pill rose">错 ' + s.errors + '</span>';
        if (s.due) acts += '<span class="pill amber">到期 ' + s.due + '</span>';
        acts += '<span class="pill ' + statePillClass(s.label) + '">' + esc(s.label) + '</span>';
        if (s.topType) acts += '<button type="button" class="btn ghost small" data-action="exam-practice" data-sec="' + esc(s.id) + '" data-type="' + esc(s.topType.id) + '">练题型</button>';
        acts += '<button type="button" class="btn ghost small" data-action="prep-open" data-sec="' + esc(s.id) + '" data-from="exam" title="这一节的备课包">备</button>';
        acts += '<button type="button" class="btn ' + (s.state === '未学' ? 'ghost' : '') + ' small" data-action="ls-start-sec" data-sec="' + esc(s.id) + '" data-mode="' + (s.state === '未学' ? 'preview' : 'lesson') + '">' + (s.state === '未学' ? '预习' : '继续') + ' →</button>';
        return '<div class="exam-sec-row"><div class="exam-sec-main"><b>' + esc(s.title) + '</b><small>' + esc(s.chapterTitle || '') + ' · 过关 ' + s.passed + '/' + s.nodeCount + ' 节点' + (s.typeCount ? ' · 题型 ' + s.typePassed + '/' + s.typeCount : '') + '</small></div>' +
          '<div class="exam-sec-acts">' + acts + '</div></div>';
      }).join('');
      return '<details class="exam-subj card"' + (idx === 0 ? ' open' : '') + '><summary><b>' + esc(sub.name) + '</b><span class="pill">权重 ' + sub.weight + '×</span><span class="exam-subj-stat">已过关 ' + passed + '/' + sub.sections.length + ' 节 · 未学 ' + unlearned + ' · 题型 ' + sub.typePassed + '/' + sub.typeCount + '</span></summary><div class="exam-sec-list">' + rows + '</div></details>';
    }).join('');

    return '<div class="card exam-panel" data-exam-panel>' +
      head +
      '<details class="exam-setup-fold"' + (ex.hasPlan ? '' : ' open') + '><summary>' + (ex.hasPlan ? '调整考试日期 / 范围 / 权重' : '设置考试日期与范围') + '</summary>' + setup + '</details>' +
      facts +
      '<div class="exam-order-hint">考前排序：未过关题型 → 到期卡 → 错题回炉 → 必背 → 未学预习；学科权重高的先排。</div>' +
      '<div class="card exam-top card-inset"><div class="section-title"><div><span class="kicker">今天先做</span><h3>未过关题型，按权重与错题排序</h3></div><span class="footnote">只列已接入关系索引的题型</span></div>' + topHtml + '</div>' +
      '<div class="exam-map-head"><span class="kicker">考试范围地图</span><span class="footnote">先看未过关的节；点开学科看全部节</span></div>' +
      '<div class="exam-subjects-map">' + mapHtml + '</div>' +
      '</div>';
  }

  WB.examMode = { renderPanel: renderPanel, setupHtml: setupHtml, daysLeft: daysLeft };
})(window);