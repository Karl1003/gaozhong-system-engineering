/* exam.map · 六科同构作战图（module）：六科同一组件，只换数据 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.map',
    kind: 'module',
    name: '六科同构作战图',
    failState: '某科数据缺失显示该科空态，不影响其他科',
    retire: '从 exam.shell 挂载表摘除，Hero 与诊断仍可用',
    render: function (data, ctx) {
      var six = (data && data.six) || {};
      var subjects = six.subjects || [];
      var cards = subjects.map(function (subj) {
        return ctx.renderChild('exam.map.subject', { subject: subj, faceOrder: six.faceOrder || [] });
      }).join('');
      return '' +
        '<div class="exam-map" data-module="exam.map">' +
          '<div class="band-head"><span class="band-kicker">中带 · 六科同构</span><h2>六科同构卡 · 同一组件 × 六科数据</h2>' +
            '<span class="src-note">数据源：回执/P-209/六科九面样板数据-v0.1.json（' + subjects.length + ' 节）</span></div>' +
          '<div class="map-grid" data-count="' + subjects.length + '">' + cards + '</div>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);