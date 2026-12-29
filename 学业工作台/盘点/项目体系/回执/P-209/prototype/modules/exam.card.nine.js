/* exam.card.nine · 九面字段渲染（part）：逐面折叠；gap 字段显示缺口而非编造 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.card.nine',
    kind: 'part',
    name: '九面字段渲染',
    failState: '字段缺失显示空态与来源链接',
    retire: 'card 中移除九面渲染，card.source 仍显示来源状态',
    render: function (payload, ctx) {
      var p = payload || {};
      var faces = p.faces || (p.record && p.record.faces) || {};
      var order = (p.faceOrder && p.faceOrder.length) ? p.faceOrder : Object.keys(faces);
      var legacy = !!p.legacy;
      if (!Object.keys(faces).length) {
        return '<div class="nine nine-empty" data-module="exam.card.nine" data-exam="nine"><p class="muted">九面字段缺失（空态）：无该题九面记录。下一步：查 回执/P-209 六科九面样板数据-v0.1.json 或九面样板。</p></div>';
      }
      var rows = order.map(function (name, idx) {
        var f = faces[name];
        if (!f) {
          return '<details class="face face-missing" data-face="' + ctx.esc(name) + '" data-status="missing"><summary><span class="face-idx">' + (idx + 1) + '</span><span class="face-name">' + ctx.esc(name) + '</span><span class="face-badge badge-gap">字段缺失</span></summary><div class="face-body"><p class="muted">该面字段缺失（空态），不编造。</p></div></details>';
        }
        var status = legacy ? 'legacy' : (f.status || 'gap');
        var level = legacy ? '样板' : (f.evidenceLevel || '—');
        var badge;
        if (status === 'gap') badge = '缺口 · 无据不填';
        else if (status === 'legacy') badge = '样板 · 无 status/evidenceLevel';
        else badge = '有据 · ' + level;
        var body;
        if (status === 'gap') {
          body = '' +
            '<div class="face-gap">' +
              '<p class="gap-title">⚠ 缺口（status: gap；text 为空，refs 为空）</p>' +
              '<p class="gap-text">' + ctx.esc(f.gap || '未写明缺口说明') + '</p>' +
              '<p class="face-refs muted">refs：[]（无据不挂引用）</p>' +
            '</div>';
        } else {
          var refs = f.refs || [];
          body = '' +
            '<p class="face-text">' + ctx.esc(f.text || '') + '</p>' +
            '<p class="face-refs muted">refs（' + refs.length + '）：' + (refs.length ? refs.map(function (r) { return '<code>' + ctx.esc(r) + '</code>'; }).join('、') : '无') + '</p>';
        }
        return '' +
          '<details class="face" data-face="' + ctx.esc(name) + '" data-status="' + ctx.esc(status) + '" data-evidence="' + ctx.esc(level) + '"' + (status === 'gap' ? ' open' : '') + '>' +
            '<summary><span class="face-idx">' + (idx + 1) + '</span><span class="face-name">' + ctx.esc(name) + '</span><span class="face-badge badge-' + ctx.esc(status) + '">' + ctx.esc(badge) + '</span></summary>' +
            '<div class="face-body">' + body + '</div>' +
          '</details>';
      }).join('');
      var orderLabel = p.record && p.record.sectionId ? (p.record.sectionId + ' · ' + (p.record.questionId || '')) : ((p.record && p.record.questionId) || '');
      return '<div class="nine" data-module="exam.card.nine" data-exam="nine" data-legacy="' + (legacy ? '1' : '0') + '" data-order="' + ctx.esc(order.join('|')) + '">' +
        '<div class="nine-head">九面（' + order.length + ' 面）· ' + ctx.esc(orderLabel) + '</div>' +
        rows + '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);