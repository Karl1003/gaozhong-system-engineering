/* exam.card · 一题九面解剖卡容器（module）：来源/状态可见，九面由 exam.card.nine 折叠渲染 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.card',
    kind: 'module',
    name: '一题九面解剖卡',
    failState: '字段缺失显示空态与来源链接',
    retire: '从 exam.shell 挂载表摘除，做题/回炉主链不塌',
    render: function (data, ctx) {
      var six = (data && data.six) || {};
      var subjects = six.subjects || [];
      var st = ctx.state;
      var showFirst = !!st.cardFirstSample && !!(data && data.firstSample);
      var current = null;
      for (var i = 0; i < subjects.length; i++) {
        if (subjects[i].sectionId === st.cardSection) current = subjects[i];
      }
      if (!current && subjects.length) current = subjects[0];
      var chips = subjects.map(function (s) {
        var on = !showFirst && current && s.sectionId === current.sectionId;
        return '<button type="button" class="chip' + (on ? ' chip-on' : '') + '" data-action="card-section" data-section="' + ctx.esc(s.sectionId) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          ctx.esc(s.subjectName || s.subject) + ' · ' + ctx.esc(s.sectionId) + '</button>';
      }).join('');
      if (data && data.firstSample) {
        chips += '<button type="button" class="chip' + (showFirst ? ' chip-on' : '') + '" data-action="card-first" aria-pressed="' + (showFirst ? 'true' : 'false') + '">首棒样板 · ' + ctx.esc(data.firstSample.questionId) + '</button>';
      }
      var head, body;
      if (showFirst) {
        var fs = data.firstSample || {};
        var refs = fs.sourceRefs || [];
        head = '' +
          '<div class="card-source">' +
            '<div class="cs-row"><span class="cs-key">样板题</span><code>' + ctx.esc(fs.questionId || '—') + '</code> <span class="pill">' + ctx.esc(fs.status || 'example') + '</span></div>' +
            '<div class="cs-row"><span class="cs-key">来源状态</span>' + ctx.esc(fs.sourceStatus || '未标来源（待核）') + '</div>' +
            '<div class="cs-row"><span class="cs-key">sourceRefs</span>' + (refs.length ? refs.map(function (r) { return '<code>' + ctx.esc(r) + '</code>'; }).join('、') : '<span class="muted">无（来源待核）</span>') + '</div>' +
            '<div class="cs-row"><span class="cs-key">字段说明</span>首棒样板只含九面 text/refs，无 status / evidenceLevel 标注 → 卡片如实标“样板”，不补造证据级别</div>' +
          '</div>';
        body = ctx.renderChild('exam.card.nine', { legacy: true, record: fs, faces: fs.faces || {}, faceOrder: Object.keys(fs.faces || {}) });
      } else if (current) {
        var refs2 = current.sourceRefs || [];
        head = '' +
          '<div class="card-source">' +
            '<div class="cs-row"><span class="cs-key">样板题</span><code>' + ctx.esc(current.questionId || '—') + '</code> <span class="pill">' + ctx.esc(current.questionStatus || '—') + '</span> <span class="pill">' + ctx.esc(current.questionIdKind || '—') + '</span></div>' +
            '<div class="cs-row"><span class="cs-key">节</span>' + ctx.esc(current.subjectName || current.subject) + ' · ' + ctx.esc(current.sectionId) + ' ' + ctx.esc(current.sectionTitle || '') + ' · ' + ctx.esc(current.book || '—') + '</div>' +
            '<div class="cs-row"><span class="cs-key">来源状态</span>' + ctx.esc(current.sourceStatus || '未标来源（待核）') + '</div>' +
            '<div class="cs-row"><span class="cs-key">sourceRefs</span>' + (refs2.length ? refs2.map(function (r) { return '<code>' + ctx.esc(r) + '</code>'; }).join('、') : '<span class="muted">无（来源待核）</span>') + '</div>' +
          '</div>';
        body = ctx.renderChild('exam.card.nine', { legacy: false, record: current, faces: current.faces || {}, faceOrder: six.faceOrder || [] });
      } else {
        head = '<div class="card-source"><span class="muted">九面样板数据缺失（空态）。</span></div>';
        body = '<p class="muted">无样板记录可展示。</p>';
      }
      return '' +
        '<div class="exam-card" data-module="exam.card">' +
          '<div class="band-head"><span class="band-kicker">一题九面 · 解剖卡</span><h2>一题九面折叠卡（九面逐面展开，不铺一堵墙）</h2><span class="src-note">九面：核心考察 / 考察方向 / 处理路径 / 核心判断依据 / 高中语境 / 涉及概念 / 备考提示 / 主导因素 / 影响因素</span></div>' +
          '<div class="card-chips" role="group" aria-label="选择题样">' + chips + '</div>' +
          head +
          '<div class="card-nine-slot">' + body + '</div>' +
          '<div class="card-legend">图例：有据 · question＝取自样板题本身（题干/答案/解析/meta 及 question-map 挂接元数据）；mixed＝题+节兼有；section＝节级知识图/题型/节点卡；缺口＝无据不填（text 为空、refs 为空，写明归还谁）。</div>' +
        '</div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);