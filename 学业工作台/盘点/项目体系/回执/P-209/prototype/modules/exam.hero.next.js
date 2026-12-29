/* exam.hero.next · 今日一件事（part）：读 P-201 todayPlan，可换一个 / 先不做 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.hero.next',
    kind: 'part',
    name: '今日一件事',
    failState: '无到期任务显示空态与去选章入口',
    retire: 'hero 中移除本零件，hero 其余部分不塌',
    render: function (data, ctx) {
      var tp = (data && data.todayPlan) || {};
      var items = Array.isArray(tp.items) ? tp.items.slice() : [];
      var st = ctx.state;
      var label = '<div class="cell-label">今日一件事</div>';
      var gotoMap = '<a class="link" href="#band-map" data-action="goto-map">六科同构作战图选章 →</a>';
      if (st.nextDismissed) {
        return '' +
          '<div class="next next-dismissed" data-module="exam.hero.next" data-exam="next">' + label +
            '<div class="next-title">先不做：已收起今日推荐。</div>' +
            '<div class="next-sub">退路：<button type="button" class="btn btn-ghost" data-action="restore-next">恢复推荐</button> ' + gotoMap + '</div>' +
            '<div class="next-src">源：P-201 todayPlan.example.json（示例日期 ' + ctx.esc(tp.date || '—') + '，非今日实时）</div>' +
          '</div>';
      }
      if (!items.length) {
        return '' +
          '<div class="next next-empty" data-module="exam.hero.next" data-exam="next">' + label +
            '<div class="next-empty-text">无到期任务（空态）。</div>' +
            '<div class="next-sub">下一步：' + gotoMap + '</div>' +
          '</div>';
      }
      var idx = ((st.nextIndex % items.length) + items.length) % items.length;
      var it = items[idx] || {};
      return '' +
        '<div class="next" data-module="exam.hero.next" data-exam="next">' + label +
          '<div class="next-title">先做：' + ctx.esc(it.title || '（未命名任务）') + '</div>' +
          '<div class="next-meta">' +
            '<span class="pill">' + ctx.esc(it.unitId || '—') + '</span>' +
            '<span class="pill">' + ctx.esc((it.minutes || 0) + ' 分钟') + '</span>' +
            '<span class="pill">理由码 ' + ctx.esc(it.reasonCode || '—') + '</span>' +
            '<span class="pill">任务 ' + ctx.esc(it.taskId || '—') + '</span>' +
            '<span class="pill">第 ' + (idx + 1) + ' / ' + items.length + ' 条</span>' +
            '<span class="pill">示例日 ' + ctx.esc(tp.date || '—') + '</span>' +
          '</div>' +
          '<div class="next-actions">' +
            '<button type="button" class="btn btn-primary" data-action="start-next" data-task="' + ctx.esc(it.taskId || '') + '" data-unit="' + ctx.esc(it.unitId || '') + '">开始</button>' +
            '<button type="button" class="btn" data-action="next-cycle">换一个</button>' +
            '<button type="button" class="btn btn-ghost" data-action="dismiss-next">先不做</button>' +
          '</div>' +
          '<div class="next-src">源：P-201 todayPlan.example.json（date ' + ctx.esc(tp.date || '—') + '；示例数据，非今日实时）· 换一个按 items 顺序轮换（共 ' + items.length + ' 条）＝原型降级占位，契约“按权重→薄弱→到期重排”归 P-204 dueQueue / P-300（候选稿未合入）· 开始只定位到九面卡，不判卷（判分交 P-203）</div>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);