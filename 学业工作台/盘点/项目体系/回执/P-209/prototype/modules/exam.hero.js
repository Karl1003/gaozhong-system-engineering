/* exam.hero · 应试顶带：聚合倒计时、范围/过关线与今天先做一件事 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.hero',
    kind: 'module',
    name: '应试顶带',
    failState: '无考试日时显示设置/返回入口',
    retire: '从 exam.shell 挂载表摘除，其余两带正常显示',
    render: function (data, ctx) {
      var sp = (data && data.stagePack) || {};
      var scope = (sp.scope && sp.scope.sections) || {};
      var codes = Object.keys(scope);
      var scopeText = codes.length
        ? codes.map(function (code) {
            var s = scope[code] || {};
            var core = (s.core && s.core.length) ? s.core.join('、') : '待 P-208 补';
            var safe = (s.safe && s.safe.length) ? s.safe.join('、') : '待 P-208 补';
            return '<span class="scope-item"><b>' + ctx.esc(code) + '</b> 核心 ' + ctx.esc(core) + ' · 保险 ' + ctx.esc(safe) + '</span>';
          }).join('')
        : '<span class="muted">未设范围（P-208 stage-pack 无 scope）</span>';
      var pass = (sp.passLine && sp.passLine.section) || null;
      var budget = sp.budget || {};
      var capacity = budget.capacityMinPerDay || budget.defaultMin;
      var planBits = [];
      if (sp.name) planBits.push('阶段：' + sp.name + (sp.phase && sp.phase !== sp.name ? '（' + sp.phase + '）' : ''));
      if (sp.window && sp.window.start && sp.window.end) planBits.push('窗口：' + sp.window.start + ' → ' + sp.window.end);
      if (pass && pass.text) planBits.push('过关线：' + pass.text);
      if (capacity) planBits.push('每日容量：' + capacity + ' 分钟');
      if (budget.minViableMin) planBits.push('最小可行：' + budget.minViableMin + ' 分钟');
      return '' +
        '<div class="exam-hero" data-module="exam.hero">' +
          '<div class="hero-head"><span class="band-kicker">顶带 · HERO</span><h1>应试 · 备考模式</h1><span class="src-note">阶段包源：回执/P-208/stage-pack.example.v0.json（v' + ctx.esc(sp.version || '—') + '；已含现役 v1 defaultMin / window.examDate 只读适配）</span></div>' +
          '<div class="hero-grid">' +
            '<div class="hero-cell hero-cd">' + ctx.renderChild('exam.hero.countdown') + '</div>' +
            '<div class="hero-cell hero-plan">' +
              '<div class="cell-label">考试范围 / 过关线 / 预算</div>' +
              '<div class="plan-scope">' + scopeText + '</div>' +
              (planBits.length ? '<ul class="plan-list">' + planBits.map(function (x) { return '<li>' + ctx.esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="muted">阶段包字段缺失，显示空态。</p>') +
              '<p class="plan-note">口径：考试范围只来自 P-208 阶段包（示例仅列 SX/WL/HX/SW，HX/SW 待补，YW/YY 未列入）；六科卡表示九面样板覆盖，不代表 YW/YY 不考。</p>' +
            '</div>' +
            '<div class="hero-cell hero-next">' + ctx.renderChild('exam.hero.next') + '</div>' +
          '</div>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);