/* exam.shell · 应试总装页（view）：只装配应试页布局与挂载各块，不写业务、不存数据 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.shell',
    kind: 'view',
    name: '应试总装页',
    failState: '子块加载失败显示空态与返回入口，不白屏',
    retire: '从路由与入口摘除，旧深链回 #missing',
    render: function (data, ctx) {
      function band(name, id, label) {
        return '<section class="exam-band exam-band-' + name + '" id="band-' + name + '" data-band="' + name + '" aria-label="' + ctx.esc(label) + '">' +
          ctx.renderChild(id) + '</section>';
      }
      return '' +
        '<div class="exam-shell" id="exam" data-view="exam" data-module="exam.shell">' +
          '<div class="shell-entry" data-slot="entry">' + ctx.renderChild('exam.entry') + '</div>' +
          band('hero', 'exam.hero', '应试顶带') +
          band('map', 'exam.map', '六科同构作战图') +
          '<div class="exam-lower-band" data-lower-band="1" data-band-group="lower">' +
            band('card', 'exam.card', '一题九面解剖卡') +
            band('paper', 'exam.paper', '练习入口') +
            band('diagnose', 'exam.diagnose', '诊断矩阵') +
          '</div>' +
          '<footer class="exam-footer" data-slot="footer">P-209 第三棒静态原型 · 离线只读预览 · 数据源单一（回执/P-208 · P-201 · P-209）· 未改 应用/ content/ 法/ 项目总表.json</footer>' +
          '<div class="exam-toast" id="exam-toast" role="status" aria-live="polite" hidden></div>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);