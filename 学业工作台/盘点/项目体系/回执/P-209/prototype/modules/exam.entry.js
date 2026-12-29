/* exam.entry · 应试入口注册（entry）：入口只做“拟挂现有导航位”的声明，不新增一级导航；真实注册与回退归 P-300 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.entry',
    kind: 'entry',
    name: '应试入口注册',
    failState: '入口不可用回退到 #knowledge 并在控制台留错',
    retire: '摘除入口注册，现有导航其余项正常',
    render: function (data, ctx) {
      return '' +
        '<header class="exam-entry" data-module="exam.entry" data-entry="#exam" data-entry-status="planned">' +
          '<div class="entry-path">' +
            '<span class="entry-tag">拟挂入口（未注册）</span>' +
            '<span class="entry-crumb">学情 › 状态 › 备考模式面板</span><span class="entry-sub">现役 #progress，默认折叠</span>' +
            '<span class="entry-or">｜</span>' +
            '<span class="entry-crumb">解行相应 › 节详情「查本节考法」→ 学科页「考试」tab</span><span class="entry-sub">现役 #/subject/&lt;code&gt;/exam · subtab.exam</span>' +
          '</div>' +
          '<div class="entry-note">本原型视图 <code>#exam</code> 仅为静态 DOM 锚点（未注册路由，访问需经 P-300 落地）；与现役 subtab.exam / exam-mode.js 的归并待总装裁定 · 不新增一级导航 · 入口注册与失败回退归 P-300</div>' +
        '</header>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);