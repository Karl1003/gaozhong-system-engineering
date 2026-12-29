/* exam.map.subject · 学科行（part）：一科一卡，六科同组件只换数据 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.map.subject',
    kind: 'part',
    name: '学科行',
    failState: '单科缺数据显示该科空态',
    retire: 'map 中移除单科行，其余五科仍显示',
    render: function (payload, ctx) {
      var subj = payload && payload.subject;
      if (!subj) {
        return '<article class="exam-subject exam-subject-empty" data-module="exam.map.subject" data-empty="1">该科数据缺失（空态）：不影响其他科。<br><span class="muted">下一步：回 回执/P-209 六科九面样板数据 补齐该节。</span></article>';
      }
      var faces = subj.faces || {};
      var filled = 0, gap = 0, k;
      for (k in faces) {
        if (faces[k] && faces[k].status === 'gap') gap++; else filled++;
      }
      var stats = subj.sectionStats || {};
      var qm = stats.questionMap || {};
      var byStatus = qm.byStatus || {};
      var active = byStatus.active || 0;
      var nr = byStatus['needs-repair'] || 0;
      var hasCount = qm.count !== null && qm.count !== undefined;
      var weak;
      if (gap > 0) weak = '九面有 ' + gap + ' 面缺口（无答案/解析 → 待 P-402 修复）';
      else if (hasCount && qm.count === 0) weak = 'question-map 0 条（题—节未挂接 → P-402/P-206）';
      else if (nr > 0) weak = 'needs-repair ' + nr + ' / ' + qm.count + ' 条（待 P-402）';
      else weak = '暂无显性缺口';
      var statusBadge = (gap > 0) ? 'badge-gap' : 'badge-filled';
      return '' +
        '<article class="exam-subject" data-module="exam.map.subject" data-subject-card="1" data-section="' + ctx.esc(subj.sectionId) + '" data-subject="' + ctx.esc(subj.subject) + '">' +
          '<header class="subj-head">' +
            '<div class="subj-title"><span class="subj-name">' + ctx.esc(subj.subjectName || subj.subject) + '</span><span class="subj-sec">' + ctx.esc(subj.sectionId) + ' · ' + ctx.esc(subj.sectionTitle || '') + '</span></div>' +
            '<div class="subj-badges"><span class="badge ' + statusBadge + '">九面 有据 ' + filled + ' / 缺口 ' + gap + '</span></div>' +
          '</header>' +
          '<div class="subj-book">' + ctx.esc(subj.book || '—') + ' · ' + ctx.esc(subj.chapter || '—') + '</div>' +
          '<dl class="subj-meta">' +
            '<div class="meta-row"><dt>权重</dt><dd class="muted">未接入（P-300 科目配置）</dd></div>' +
            '<div class="meta-row"><dt>作答进度</dt><dd class="muted">未接入（P-203 正式证据台账；本机 quiz_attempt 事件已在产）</dd></div>' +
            '<div class="meta-row"><dt>最薄弱信号（代理）</dt><dd>' + ctx.esc(weak) + '</dd></div>' +
            '<div class="meta-row"><dt>样板题</dt><dd><code>' + ctx.esc(subj.questionId || '—') + '</code> <span class="pill">' + ctx.esc(subj.questionStatus || '—') + '</span></dd></div>' +
            '<div class="meta-row"><dt>题量</dt><dd>' + (hasCount ? ('question-map ' + qm.count + ' 条（active ' + active + ' / needs-repair ' + nr + '）') : ctx.esc('—')) + '</dd></div>' +
          '</dl>' +
          '<div class="subj-actions">' +
            '<button type="button" class="btn btn-primary" data-action="view-card" data-section="' + ctx.esc(subj.sectionId) + '">看九面卡</button>' +
            '<button type="button" class="btn" data-action="practice-subject" data-section="' + ctx.esc(subj.sectionId) + '">去练</button>' +
          '</div>' +
          '<div class="subj-tree">' + ctx.renderChild('exam.map.tree', { subject: subj, faceOrder: payload.faceOrder || [] }) + '</div>' +
        '</article>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);