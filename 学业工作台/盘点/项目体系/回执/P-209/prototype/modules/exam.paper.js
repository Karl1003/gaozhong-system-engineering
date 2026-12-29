/* exam.paper · 练习入口（module）：按节/题型看可抽题量并进入练习；不新建题库、不判卷（判分交 P-203） */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.paper',
    kind: 'module',
    name: '练习入口',
    failState: '无题可抽时显示缺题缺口与下一动作',
    retire: '从 exam.shell 挂载表摘除，其余块不塌',
    render: function (data, ctx) {
      var six = (data && data.six) || {};
      var subjects = (six.subjects || []).filter(Boolean);
      var rows = subjects.map(function (s) {
        var stats = s.sectionStats || {};
        var qm = stats.questionMap || {};
        var by = qm.byStatus || {};
        var active = by.active || 0;
        var nr = by['needs-repair'] || 0;
        var count = (qm.count === null || qm.count === undefined) ? 0 : qm.count;
        var typesCount = (stats.types && stats.types.count) ? stats.types.count : 0;
        var status, action;
        if (count === 0) {
          status = '<span class="paper-gap">缺题：question-map 0 条（题—节未挂接）→ 下一动作：P-402 挂接 / P-206 题型定义</span>';
          action = '<button type="button" class="btn" disabled>无题可抽</button>';
        } else if (active === 0) {
          status = '<span class="paper-gap">缺题：active 0 条，needs-repair ' + nr + ' 条 → 下一动作：P-402 修复答案/解析，P-401 准入</span>';
          action = '<button type="button" class="btn" disabled>无题可抽</button>';
        } else {
          status = '<span>可抽 active ' + active + ' 条 <span class="muted">（needs-repair ' + nr + ' 条）</span></span>';
          action = '<button type="button" class="btn btn-primary" data-action="draw-paper" data-section="' + ctx.esc(s.sectionId) + '">抽题去练</button>';
        }
        return '' +
          '<tr data-paper-row="1" data-subj="' + ctx.esc(s.sectionId) + '">' +
            '<td><b>' + ctx.esc(s.sectionId) + '</b> ' + ctx.esc(s.sectionTitle || '') + '</td>' +
            '<td>' + typesCount + '</td>' +
            '<td>' + active + '</td>' +
            '<td>' + nr + '</td>' +
            '<td>' + status + '</td>' +
            '<td>' + action + '</td>' +
          '</tr>';
      }).join('');
      return '' +
        '<div class="exam-paper" data-module="exam.paper" data-stage="prototype">' +
          '<div class="band-head"><span class="band-kicker">练习入口 · PAPER</span><h2>按节/题型进练习（不新建题库、不判答案）</h2><span class="src-note">数据源：六科九面样板数据 sectionStats.questionMap（content/learning/question-map.json 实测）· 样例态，非正式试卷结构</span></div>' +
          '<div class="table-wrap"><table class="paper-table">' +
            '<thead><tr><th>节</th><th>题型定义（个）</th><th>active</th><th>needs-repair</th><th>可抽/缺题状态</th><th>动作</th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table></div>' +
          '<p class="foot-note">按章/题型/难度抽题与判卷交 P-203；本原型不执行真实抽题，“抽题去练”只提示下一步，不伪造练习会话。</p>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);