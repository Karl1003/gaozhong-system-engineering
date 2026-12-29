/* exam.map.tree · 章节折叠树（part）：书 → 章 → 节 → 题型 → 题 / 知识点，全部来自节级实测 */
(function (root) {
  'use strict';
  var EXAM = root.ExamProto;
  EXAM.register({
    id: 'exam.map.tree',
    kind: 'part',
    name: '章节折叠树',
    failState: '无子节点显示空态，不报错',
    retire: 'map 中移除树零件，学科行与去练仍可用',
    render: function (payload, ctx) {
      var subj = payload && payload.subject;
      if (!subj) {
        return '<div class="tree tree-empty" data-module="exam.map.tree" data-exam="tree">无子节点（空态）</div>';
      }
      var stats = subj.sectionStats || {};
      var types = stats.types || {};
      var names = types.names || [];
      var qm = stats.questionMap || {};
      var byType = qm.byType || {};
      var labs = stats.labs || [];
      var chain = stats.examChain || {};
      var typeHtml;
      if (names.length) {
        typeHtml = '<ul class="type-list">' + names.map(function (n) {
          var code = String(n).split(' ')[0];
          return '<li>' + ctx.esc(n) + ' <span class="muted">· 题 ' + (byType[code] || 0) + '</span></li>';
        }).join('') + '</ul>';
      } else {
        typeHtml = '<span class="muted">未定义（types.json 无此节，待 P-206 / P-402）</span>';
      }
      return '' +
        '<details class="tree" data-module="exam.map.tree" data-exam="tree">' +
          '<summary>本节结构 · ' + ctx.esc(subj.sectionId) + '（书 → 章 → 节 → 题型 → 题；当前节单链，多章节树待接 应用/data/map.js）</summary>' +
          '<ol class="tree-levels">' +
            '<li><span class="tree-key">书</span> ' + ctx.esc(subj.book || '—') +
              '<ol><li><span class="tree-key">章</span> ' + ctx.esc(subj.chapter || '—') +
                '<ol><li><span class="tree-key">节</span> ' + ctx.esc(subj.sectionId + ' ' + (subj.sectionTitle || '')) +
                  '<ol>' +
                    '<li><span class="tree-key">题型</span> ' + typeHtml + '</li>' +
                    '<li><span class="tree-key">知识点</span> 节点位 ' + (stats.nodeCardNodes || 0) + ' 个（node-card.json；空卡情况见缺口条目）；实验挂接 ' + (labs.length ? ctx.esc(labs.join('、')) : '无') + '</li>' +
                    '<li><span class="tree-key">题</span> 样板题 <code>' + ctx.esc(subj.questionId || '—') + '</code>（' + ctx.esc(subj.questionStatus || '—') + '）；question-map ' + ((qm.count === null || qm.count === undefined) ? '—' : qm.count) + ' 条</li>' +
                  '</ol>' +
                '</li></ol>' +
              '</li></ol>' +
            '</li>' +
          '</ol>' +
          '<div class="tree-foot">exam-chain：' + (chain.intentForSample ? '已接入样板题 intent' : '未接入（待 P-206）') + ' · 节级易错 ' + ((stats.knowledgeMap && stats.knowledgeMap.errors !== undefined) ? stats.knowledgeMap.errors : '—') + ' 条</div>' +
        '</details>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);