



(function (WB) {
  'use strict';
  var CHECK_KEY = 'wb-final-exam-check-v1';
  var SUBJECT_NAMES = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
  var DAY = 86400000;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad(n) { return String(n).length < 2 ? '0' + n : String(n); }
  function dayKey(d) { var x = d || new Date(); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]) ? d : null;
  }
  function data() { return window.WB_FINAL_EXAM || null; }
  function examDateOf() {
    var sp = window.WB_STAGE_PACK;
    var d = data();
    if (sp && sp.window && parseDay(sp.window.examDate)) return sp.window.examDate;
    return d && d.exam && parseDay(d.exam.date) ? d.exam.date : '';
  }
  function fmtMD(d) { return (d.getMonth() + 1) + '.' + pad(d.getDate()); }
  function fmtYMD(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function likelyText(dateStr) {
    var d = parseDay(dateStr);
    if (!d) return '';
    var e = new Date(d.getTime() + 2 * DAY);
    return '最可能 ' + fmtYMD(d) + '（周' + '日一二三四五六'.charAt(d.getDay()) + '）至 ' + pad(e.getMonth() + 1) + '-' + pad(e.getDate()) + '（周' + '日一二三四五六'.charAt(e.getDay()) + '）';
  }
  function weekBounds(w) {
    if (w && w.examWeek) {
      var s = parseDay(examDateOf());
      if (!s) return { start: null, end: null, range: '' };
      var e = new Date(s.getTime() + 4 * DAY);
      return { start: s, end: e, range: fmtMD(s) + '—' + fmtMD(e) };
    }
    return { start: parseDay(w && w.start), end: parseDay(w && w.end), range: (w && w.range) || '' };
  }
  function weekView(r) {
    if (!r.src.examWeek) return r.src;
    return { range: r.range, today: r.src.today, focus: r.src.focus, goal: r.src.goal, examWeek: true };
  }
  function stageExam(d) {
    var sp = window.WB_STAGE_PACK;
    var ex = (d && d.exam) || {};
    var w = sp && sp.window ? sp.window : null;
    if (!w) return ex;
    return {
      date: w.examDate || ex.date,
      dateLabel: (WB.StagePack && typeof WB.StagePack.examLabelOf === 'function') ? WB.StagePack.examLabelOf(w.examDate) : (w.examDate || ex.dateLabel || ex.date),
      confirmed: w.examDateStatus === 'confirmed',
      note: w.note || w.examDateNote || ex.dateNote,
      window: ex.window, likely: likelyText(w.examDate || ex.date) || ex.likely, official: ex.official, rule: ex.rule,
      sourceName: ex.sourceName, sourceUrl: ex.sourceUrl, updated: d.updated
    };
  }
  function countdown(now) {
    var d = data();
    if (!d || !d.exam) return null;
    var n = now || new Date();
    var today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    var days = null;
    var exam = stageExam(d);
    if (WB.examMode && typeof WB.examMode.daysLeft === 'function') days = WB.examMode.daysLeft(exam.date);
    if (days == null) { var t = parseDay(exam.date); days = t ? Math.round((t.getTime() - today.getTime()) / DAY) : null; }
    return {
      days: days, date: exam.date, dateLabel: exam.dateLabel, confirmed: !!exam.confirmed, note: exam.note,
      window: exam.window, likely: exam.likely, official: exam.official, rule: exam.rule,
      sourceName: exam.sourceName, sourceUrl: exam.sourceUrl, updated: exam.updated
    };
  }
  function weekFor(subject, now) {
    var weeks = (subject && subject.weekly) || [];
    if (!weeks.length) return null;
    var n = now || new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
    var resolved = weeks.map(function (w) {
      var b = weekBounds(w);
      return { src: w, range: b.range, start: b.start, end: b.end };
    });
    for (var i = 0; i < resolved.length; i++) {
      var r = resolved[i];
      if (r.start && r.end && t >= r.start.getTime() && t <= r.end.getTime()) return { week: weekView(r), idx: i, state: 'now' };
    }
    var first = resolved[0].start, last = resolved[resolved.length - 1].end;
    if (first && t < first.getTime()) return { week: weekView(resolved[0]), idx: 0, state: 'before' };
    if (last && t > last.getTime()) return { week: weekView(resolved[resolved.length - 1]), idx: resolved.length - 1, state: 'after' };
    return { week: weekView(resolved[0]), idx: 0, state: 'now' };
  }
  function todayList(now) {
    var d = data();
    if (!d || !Array.isArray(d.subjects)) return [];
    return d.subjects.map(function (s) {
      var w = weekFor(s, now) || {};
      var week = w.week || {};
      return {
        code: s.code, name: s.name || SUBJECT_NAMES[s.code] || s.code, subject: s.name || SUBJECT_NAMES[s.code] || s.code,
        range: week.range || '', today: week.today || '', focus: week.focus || '', goal: week.goal || '',
        pass: s.pass || '', safety: s.safety || '', weekState: w.state || 'now', weekIndex: w.idx || 0, links: s.links || []
      };
    });
  }
  function readAll() {
    try {
      var raw = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}');
      return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    } catch (e) { return {}; }
  }
  function writeAll(obj) {
    try {
      var days = Object.keys(obj).sort().slice(-21), out = {};
      days.forEach(function (k) { out[k] = obj[k]; });
      localStorage.setItem(CHECK_KEY, JSON.stringify(out));
      return true;
    } catch (e) { return false; }
  }
  function checkedCodes(now) {
    var list = readAll()[dayKey(now)];
    return Array.isArray(list) ? list.slice() : [];
  }
  function toggle(code, now) {
    var key = dayKey(now), all = readAll(), list = Array.isArray(all[key]) ? all[key].slice() : [];
    var i = list.indexOf(code);
    if (i >= 0) list.splice(i, 1); else list.push(code);
    all[key] = list;
    writeAll(all);
    return { done: i < 0, list: list };
  }
  
  function progressPool(now) {
    var d = data();
    if (!d) return [];
    var rows = {};
    ((d.progress && d.progress.rows) || []).forEach(function (r) { rows[r.code] = r; });
    return todayList(now).map(function (x) {
      var s = (d.subjects || []).filter(function (y) { return y.code === x.code; })[0] || {};
      return {
        s: x.code, chap: x.today || x.name, todo: '当前进度：' + ((rows[x.code] || {}).at || '') + (x.focus ? '；本周 ' + x.range + '：' + x.focus : ''),
        method: s.method || ''
      };
    });
  }
  function linkHtml(l) {
    var href = String(l && l.href || '');
    if (!/^#/.test(href)) return '';
    return '<a class="btn ghost small" href="' + esc(href) + '">' + esc(l.label || '打开') + '</a>';
  }
  function renderBlock(ctx, head) {
    var d = data();
    if (!d) return '';
    var e = ctx && ctx.helpers && ctx.helpers.esc ? ctx.helpers.esc : esc;
    var cd = countdown();
    var list = todayList();
    var done = checkedCodes();
    var doneCount = 0;
    list.forEach(function (x) { if (done.indexOf(x.code) >= 0) doneCount += 1; });
    var pct = list.length ? Math.round(doneCount / list.length * 100) : 0;
    var rows = ((d.progress && d.progress.rows) || []);
    var progByCode = {};
    rows.forEach(function (r) { if (r && r.code) progByCode[r.code] = r; });
    var progHtml = rows.map(function (r) {
      return '<div class="mini-row"><span>' + e(r.name) + '</span><b>' + e(r.at) +
        '<small class="footnote" style="display:block;font-weight:400">接下来：' + e(r.next) + '</small></b></div>';
    }).join('');
    var weekRange = (list[0] || {}).range || '';
    var weekState = (list[0] || {}).weekState || 'now';
    var weekNote = weekState === 'before' ? '计划从 ' + weekRange + ' 开始；今天先按第一周预习，打勾记在今天。' : (weekState === 'after' ? '计划周已结束：按 00 只做保温。' : '按 00 §3 排期；与上方当前进度不一致时，以当前进度为起点，本周计划作为目标参考。');
    var subjHtml = list.map(function (x) {
      var on = done.indexOf(x.code) >= 0;
      var links = (x.links || []).map(linkHtml).join('');
      var prow = progByCode[x.code];
      var origin = prow && prow.secId ? '<span class="footnote" style="display:block;margin-top:2px">当前起点（以调度引擎为准）：' + e(prow.at) + '</span>' : '';
      return '<div class="task fe-task' + (on ? ' done' : '') + '" data-fe-code="' + e(x.code) + '">' +
        '<button class="check' + (on ? ' on' : '') + '" data-action="fe-toggle" data-code="' + e(x.code) + '" title="标记今天这一科完成" aria-pressed="' + (on ? 'true' : 'false') + '">✓</button>' +
        '<div class="task-main"><b>' + e(x.name) + ' · ' + e(x.today) + '</b>' + origin +
        '<span>' + (x.focus ? '本周 ' + e(x.range) + '：' + e(x.focus) + ' · ' : '') + (x.goal ? '周目标：' + e(x.goal) : '') + '</span>' +
        '<span>过关线：' + e(x.pass) + '</span>' +
        (x.safety ? '<span>' + (x.code === 'WL' || x.code === 'HX' ? '安全值（算考）：' : (x.code === 'YY' ? '安全值（待学校确认）：' : (x.code === 'YW' ? '安全值（范围注记）：' : '安全值：'))) + e(x.safety) + '</span>' : '') + '</div>' +
        '<span class="tag">' + e(x.name) + '</span>' +
        '<div class="fe-links">' + links + '</div>' +
        '</div>';
    }).join('');
    var routine = (d.routine || []).map(function (r) {
      return '<div class="mini-row"><span>' + e(r.time) + '</span><b>' + e(r.what) + '</b></div>';
    }).join('');
    var cdText = cd && cd.days != null
      ? (cd.days > 0 ? '离估算考试日还有 <b>' + cd.days + '</b> 天' : (cd.days === 0 ? '<b>今天就是估算考试日</b>' : '估算考试日已过 <b>' + Math.abs(cd.days) + '</b> 天'))
      : '未设考试日期';
    return '<div class="dash-block" data-block="exam" data-type-scope="today.exam" data-type-label="期末作战台">' + head('exam') +
      '<div class="card exam-desk"><div class="section-title"><div>' +
        '<span class="kicker">期末作战台 · 高一上（数据源 00-先读我.md · ' + e(d.updated || '') + '）</span>' +
        '<h2>' + cdText + '</h2>' +
        '<details class="fe-estimate"><summary>估算依据：' + e(cd.dateLabel || cd.date || '待定') + (cd.window ? ' · 窗口 ' + e(cd.window) : '') + '（展开看说明与来源）</summary>' +
          '<p class="footnote">估算日 ' + e(cd.dateLabel || '') + '（' + e(cd.note || '') + '）· 窗口 ' + e(cd.window || '') + '，' + e(cd.likely || '') + '。' + e(cd.official || '') + (cd.rule ? '。' + e(cd.rule) : '') + '</p>' +
          '<p class="footnote">估算来源：' + e(cd.sourceName || '') + '；官方只说 2027-01-30 放寒假，考试日待学校通知。</p></details>' +
      '</div><div class="section-actions"><a class="btn ghost small" href="#progress">到学情看备考模式 →</a></div></div>' +
      '<div class="fe-sec"><div class="kicker">六科当前进度（00 §2 · ' + e((d.progress || {}).asOf || '') + ' ' + e((d.progress || {}).basis || '') + '）</div><div class="mini">' + progHtml + '</div></div>' +
      '<div class="fe-sec"><div class="kicker">今天六科各学什么（' + e(weekRange) + ' 周）· ' + weekNote + '</div>' +
        '<div class="progress"><i style="width:' + pct + '%"></i></div><div class="progress-meta"><span>今日打勾 ' + doneCount + ' / ' + list.length + '（本机保存，按天记账）</span><span>' + pct + '%</span></div>' +
        '<div class="tasks">' + subjHtml + '</div>' +
        '<div class="task-add"><span class="footnote">周五验证：按各科过关线闭卷做；不过关的进周末承接，不滚雪球。</span></div></div>' +
      '<details class="fe-routine"><summary>每天怎么走（00 §4 课表时段）</summary><div class="mini">' + routine + '</div>' +
        ((d.routineRules || []).length ? '<ul class="footnote">' + d.routineRules.map(function (t) { return '<li>' + e(t) + '</li>'; }).join('') + '</ul>' : '') +
      '</details>' +
      '</div></div>';
  }

  WB.finalExam = {
    data: data, dayKey: dayKey, countdown: countdown, todayList: todayList, weekFor: weekFor,
    checkedCodes: checkedCodes, toggle: toggle, progressPool: progressPool, renderBlock: renderBlock, CHECK_KEY: CHECK_KEY
  };
})(window.WB = window.WB || {});