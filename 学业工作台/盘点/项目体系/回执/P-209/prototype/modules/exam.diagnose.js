/* exam.diagnose · 诊断矩阵（module）：能力 / 错因 / 缺题三矩阵折叠，读现有证据，不补题、不编造 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.diagnose',
    kind: 'module',
    name: '诊断矩阵',
    failState: '证据为空显示空态与下一步',
    retire: '从 exam.shell 挂载表摘除，Hero 与地图仍可用',
    render: function (data, ctx) {
      var six = (data && data.six) || {};
      var subjects = (six.subjects || []).filter(Boolean);
      var summary = six.summary || {};
      var filter = ctx.state.diagSubject || 'all';
      var shown = subjects.filter(function (s) { return filter === 'all' || s.sectionId === filter; });
      var opts = '<option value="all"' + (filter === 'all' ? ' selected' : '') + '>全部六节</option>' + subjects.map(function (s) {
        return '<option value="' + ctx.esc(s.sectionId) + '"' + (filter === s.sectionId ? ' selected' : '') + '>' + ctx.esc((s.subjectName || s.subject) + ' · ' + s.sectionId) + '</option>';
      }).join('');

      var chainOk = subjects.filter(function (s) { var c = (s.sectionStats || {}).examChain || {}; return !!c.intentForSample; }).length;
      var gapTotal = subjects.reduce(function (a, s) { return a + ((s.gaps || []).length); }, 0);

      var abilityRows = shown.map(function (s) {
        var t = (s.sectionStats || {}).types || {};
        var c = (s.sectionStats || {}).examChain || {};
        return '<tr data-diag-row="ability" data-subj="' + ctx.esc(s.sectionId) + '"><td>' + ctx.esc(s.sectionId) + '</td><td>' + (t.defined ? (t.count || 0) : 0) + '（' + (t.defined ? '已定义' : '未定义') + '）</td><td>' + (c.intentForSample ? '已接入' : '未接入') + '</td></tr>';
      }).join('');
      var ability = '' +
        '<details class="diag-box" data-diag="ability">' +
          '<summary>能力矩阵 <span class="badge badge-gap">空态 · 证据未接入</span></summary>' +
          '<div class="diag-body">' +
            '<p class="diag-empty">能力维度证据未接入：P-203 作答证据与 P-206 能力枚举（理解/运算/推理/表达/建模/实验）均未落地 → 本矩阵不编造任何能力得分或掌握率。</p>' +
            '<p class="diag-note">下一步：P-206 落能力枚举 + P-203 交作答结果后再填；当前只列可核的真实覆盖数据（题型定义 / exam-chain，六节样板题 ' + chainOk + '/' + subjects.length + ' 节接入 intent；全库 exam-chain 仅 1 条，属 QJ-SX-FX-031-37 他节；content/exam 的 format/contrast/tables 为考试事实层，归 subtab.exam）。</p>' +
            '<div class="table-wrap"><table><thead><tr><th>节</th><th>题型定义</th><th>exam-chain</th></tr></thead><tbody>' + abilityRows + '</tbody></table></div>' +
          '</div>' +
        '</details>';

      var errorRows = shown.map(function (s) {
        var km = (s.sectionStats || {}).knowledgeMap || {};
        return '<tr data-diag-row="error" data-subj="' + ctx.esc(s.sectionId) + '"><td>' + ctx.esc(s.sectionId) + '</td><td>' + (km.errors === undefined ? '—' : km.errors) + '</td><td class="muted">' + (km.nodes === undefined ? '—' : ('节点 ' + km.nodes)) + '</td><td class="muted">本矩阵未接 P-204 dueQueue 正式契约 / P-203 证据台账；现役本机回炉入口：#progress「错题回炉」卡（ls-quick error）、start-review、#practice「回炉」tab —— 合入时深链复用、不另造</td></tr>';
      }).join('');
      var error = '' +
        '<details class="diag-box" data-diag="error">' +
          '<summary>错因矩阵 <span class="badge badge-filled">节级易错条目（非作答错因）</span></summary>' +
          '<div class="diag-body">' +
            '<p class="diag-note">口径：只读 content/knowledge/map.json 的节级 errors 条数（教材/知识图侧易错），<b>不是</b>用户作答错因；本矩阵未接 P-204 dueQueue 正式队列（候选稿未合入）与 P-203 正式证据台账 → 不编造个人错因分布；现役本机回炉/复习链已有（#progress「错题回炉」ls-quick error、start-review、#practice「回炉」tab、review-engine），合入时复用既有动作/深链，不另造。</p>' +
            '<div class="table-wrap"><table><thead><tr><th>节</th><th>节级易错条数</th><th>知识图节点（knowledge/map.json）</th><th>错题/回炉</th></tr></thead><tbody>' + errorRows + '</tbody></table></div>' +
          '</div>' +
        '</details>';

      var gapRows = shown.map(function (s) {
        var qm = (s.sectionStats || {}).questionMap || {};
        var by = qm.byStatus || {};
        var faces = s.faces || {};
        var gapFaces = 0, k;
        for (k in faces) if (faces[k] && faces[k].status === 'gap') gapFaces++;
        var count = (qm.count === null || qm.count === undefined) ? 0 : qm.count;
        return '<tr data-diag-row="gap" data-subj="' + ctx.esc(s.sectionId) + '"><td>' + ctx.esc(s.sectionId) + '</td><td>' + count + '</td><td>' + (by.active || 0) + '</td><td>' + (by['needs-repair'] || 0) + '</td><td>' + gapFaces + '</td><td>' + ((s.gaps || []).length) + '</td></tr>';
      }).join('');
      var gapList = shown.map(function (s) {
        return (s.gaps || []).map(function (g) {
          return '<li data-gap-id="' + ctx.esc(g.id) + '" data-subj="' + ctx.esc(s.sectionId) + '"><b>' + ctx.esc(g.id) + '</b> <span class="pill">' + ctx.esc(g.kind) + '</span> ' + ctx.esc(g.detail) + ' <span class="muted">→ 归还：' + ctx.esc(g.returnTo || '—') + '</span></li>';
        }).join('');
      }).join('');
      var summaryText = '共 ' + gapTotal + ' 条缺口 · 九面有据 ' + (summary.filledFaces === undefined ? '—' : summary.filledFaces) + ' 面 / 缺口 ' + (summary.gapFaces === undefined ? '—' : summary.gapFaces) + ' 面 · 六科卡 ' + subjects.length + ' 张（合计 ' + (summary.filledFaces === undefined || summary.gapFaces === undefined ? '—' : (summary.filledFaces + summary.gapFaces)) + ' 面）';
      var gap = '' +
        '<details class="diag-box" data-diag="gap" open>' +
          '<summary>缺题矩阵 <span class="badge badge-gap">' + ctx.esc(summaryText) + '</span></summary>' +
          '<div class="diag-body">' +
            '<p class="diag-note">口径：question-map 条数与 active / needs-repair 来自 content/learning/question-map.json 实测；九面缺口面与缺口条目来自 六科九面样板数据-v0.1.json 的 summary/gaps（无据不填，不补题）。</p>' +
            '<p class="diag-summary" data-summary="1">汇总：' + ctx.esc(summaryText) + '</p>' +
            '<div class="table-wrap"><table><thead><tr><th>节</th><th>question-map 条数</th><th>active</th><th>needs-repair</th><th>九面缺口面</th><th>缺口条目</th></tr></thead><tbody>' + gapRows + '</tbody></table></div>' +
            '<details class="gap-detail"><summary>缺口明细（当前显示 ' + shown.length + ' 节）</summary><ul class="gap-list">' + (gapList || '<li class="muted">无缺口条目</li>') + '</ul></details>' +
          '</div>' +
        '</details>';

      return '' +
        '<div class="exam-diagnose" data-module="exam.diagnose">' +
          '<div class="band-head"><span class="band-kicker">底带 · 诊断</span><h2>诊断矩阵（折叠）：能力 / 错因 / 缺题</h2>' +
            '<label class="diag-filter">按科目筛 <select data-action="diag-filter" aria-label="按科目筛诊断矩阵">' + opts + '</select></label>' +
          '</div>' +
          ability + error + gap +
          '<p class="foot-note">当前筛选：' + ctx.esc(filter === 'all' ? '全部六节' : filter) + ' · 证据为空时显示空态与下一步，不编造。</p>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);