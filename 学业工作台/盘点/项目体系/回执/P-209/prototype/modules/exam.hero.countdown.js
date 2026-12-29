/* exam.hero.countdown · 倒计时（part）：考试日读 P-208 阶段包；兼容 v0（examDate 对象）与现役 v1（window.examDate 字符串）只读适配 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  function readExamDate(sp) {
    var ed = sp && sp.examDate;
    if (typeof ed === 'string' && ed) {
      return {
        date: ed,
        status: sp.examDateStatus || '',
        estimated: sp.examDateStatus === 'estimate' || sp.examDateStatus === 'estimating',
        expectedRange: sp.expectedRange || (sp.window && sp.window.expectedRange),
        note: sp.note || (sp.window && sp.window.note)
      };
    }
    if (ed && typeof ed === 'object' && ed.date) return ed;
    var w = sp && sp.window;
    if (w && typeof w.examDate === 'string' && w.examDate) {
      return {
        date: w.examDate,
        status: w.examDateStatus || '',
        estimated: w.examDateStatus === 'estimate' || w.examDateStatus === 'estimating',
        expectedRange: w.expectedRange,
        note: w.note
      };
    }
    return {};
  }
  EXAM.register({
    id: 'exam.hero.countdown',
    kind: 'part',
    name: '倒计时',
    failState: '缺日期显示‘未设考试日’',
    retire: 'hero 中移除本零件，hero 其余部分不塌',
    render: function (data, ctx) {
      var sp = (data && data.stagePack) || {};
      var ed = readExamDate(sp);
      if (!ed.date) {
        return '' +
          '<div class="countdown countdown-empty" data-module="exam.hero.countdown" data-exam="countdown">' +
            '<div class="cell-label">倒计时</div>' +
            '<div class="cd-empty">未设考试日</div>' +
            '<div class="cd-note">失败态占位：请到 P-208 阶段包设置考试日（唯一源），或返回学情 › 状态 › 备考模式面板（#progress）。</div>' +
          '</div>';
      }
      var days = EXAM.daysBetween(ctx.state.today, ed.date);
      var head;
      if (days === null) head = '考试日格式无法解析';
      else if (days > 0) head = '还有 <b class="cd-num">' + days + '</b> 天';
      else if (days === 0) head = '就是<b class="cd-num">今天</b>';
      else head = '已过 <b class="cd-num">' + Math.abs(days) + '</b> 天';
      var statusText = (ed.status === 'estimating' || ed.status === 'estimate') ? '估算' : (ed.status || '未标状态');
      var dupSuffix = (ed.estimated && !(ed.status === 'estimating' || ed.status === 'estimate')) ? '（估算）' : '';
      var range = (ed.expectedRange && ed.expectedRange.length === 2) ? ed.expectedRange[0] + ' — ' + ed.expectedRange[1] : '—';
      return '' +
        '<div class="countdown" data-module="exam.hero.countdown" data-exam="countdown">' +
          '<div class="cell-label">倒计时 · ' + ctx.esc(sp.name || '考试') + '</div>' +
          '<div class="cd-main">' + head + '</div>' +
          '<div class="cd-meta">考试日 <code>' + ctx.esc(ed.date) + '</code> · 状态 <b>' + ctx.esc(statusText) + '</b>' + dupSuffix + '</div>' +
          '<div class="cd-meta">估算区间：' + ctx.esc(range) + '</div>' +
          (ed.note ? '<div class="cd-note">' + ctx.esc(ed.note) + '</div>' : '') +
          '<div class="cd-src">基准日：' + ctx.esc(ctx.state.today) + '（浏览器当日）· 源：P-208 stage-pack（示例 v0 examDate 对象；已兼容现役 v1 window.examDate 字符串）</div>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);