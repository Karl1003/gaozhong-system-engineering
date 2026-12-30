(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var ACTION_LABELS = {
    open: '打开',
    start: '开始',
    filter: '筛选',
    note: '记速记',
    plan: '排今日',
    memory: '记住',
    take: '取用',
    export: '导出',
    undo: '撤回',
    alternate: '换一个',
    dismiss: '今天先不做'
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sourceLine(refs) {
    if (!Array.isArray(refs) || !refs.length) return '';
    return '<div class="wa-card-src">来源：' + refs.map(function (r) {
      return '<code>' + esc(r) + '</code>';
    }).join(' ') + '</div>';
  }
  function reasonLine(reason) {
    return reason ? '<div class="wa-card-reason" data-wa-reason>依据：' + esc(reason) + '</div>' : '';
  }
  function actionButtons(actions) {
    if (!Array.isArray(actions) || !actions.length) return '';
    return '<div class="wa-card-actions">' + actions.map(function (a, i) {
      var label = ACTION_LABELS[a.verb] || esc(a.label || a.verb);
      var extra = a.verb === 'alternate' ? ' data-wa-alt="1"'
        : (a.verb === 'dismiss' ? ' data-wa-dismiss="1"' : '');
      return '<button type="button" class="wa-btn' + (a.primary ? ' wa-btn-main' : '') +
        '" data-wa-act="' + esc(a.actionId || '') + '" data-wa-idx="' + i + '"' +
        ' aria-label="' + label + '"' + extra + '>' + label + '</button>';
    }).join('') + '</div>';
  }
  function renderCard(result, actions) {
    var r = result || {};
    if (r.status === 'REFUSE_NO_SOURCE' || r.status === 'REFUSE_NOT_ACTIVE') return renderRefusal(r);
    if (r.status === 'LOADING') return renderLoading(r);
    if (r.status === 'EMPTY') return renderEmpty(r);
    if (r.status === 'ERROR') return renderError(r);
    var title = r.title || (r.hits && r.hits[0] && (r.hits[0].title || r.hits[0].label)) || '已找到入口';
    var rows = Array.isArray(r.hits) ? r.hits.slice(0, 8).map(function (h, i) {
      return '<div class="wa-card-row" data-wa-ref="' + esc(h.ref || h.hash || '') + '">' +
        '<span class="wa-card-idx">' + (i + 1) + '</span>' +
        '<button type="button" class="wa-card-title" data-wa-ref="' + esc(h.ref || h.hash || '') + '">' +
        esc(h.title || h.label || h.text || '') + '</button>' +
        (h.ref ? '<span class="wa-card-link">' + esc(h.ref) + '</span>' : '') +
        '</div>';
    }).join('') : '';
    return '<div class="wa-card" data-wa-card role="group" aria-label="助手结果" aria-live="polite">' +
      '<div class="wa-card-t">' + esc(title) + '</div>' +
      reasonLine(r.reason) +
      (r.text ? '<div class="wa-card-b">' + esc(r.text) + '</div>' : '') +
      rows + sourceLine(r.sourceRefs) + actionButtons(actions) + '</div>';
  }
  function renderChoice(result) {
    var r = result || {};
    var choices = r.choices || [];
    return '<div class="wa-card" data-wa-choices role="group" aria-label="选择入口" aria-live="polite">' +
      '<div class="wa-card-t">找到多个入口，选一个：</div>' +
      reasonLine(r.reason) +
      choices.map(function (c, i) {
        return '<button type="button" class="wa-card-choice" data-wa-choice="' + (i + 1) +
          '" data-wa-ref="' + esc(c.ref || '') + '">' + (i + 1) + '. ' + esc(c.label || '') + '</button>';
      }).join('') + sourceLine(r.sourceRefs) + '</div>';
  }
  function renderRefusal(result) {
    var r = result || {};
    var sugg = Array.isArray(r.suggestions) ? r.suggestions.map(function (s) {
      return '<button type="button" class="wa-btn" data-wa-ref="' + esc(s) + '" aria-label="打开 ' + esc(s) + '">' + esc(s) + '</button>';
    }).join('') : '';
    return '<div class="wa-card wa-card-refuse" data-wa-refuse role="status" aria-live="polite">' +
      '<div class="wa-card-t">没有可核来源</div>' +
      reasonLine(r.reason) +
      '<div class="wa-card-b">' + esc(r.text || '没找到可核来源，不编答案。') + '</div>' +
      (sugg ? '<div class="wa-card-actions">' + sugg + '</div>' : '') + '</div>';
  }
  function renderLoading(result) {
    var r = result || {};
    return '<div class="wa-card wa-card-loading" data-wa-loading role="status" aria-live="polite">' +
      '<div class="wa-card-t">' + esc(r.title || '正在查找与核对来源…') + '</div>' +
      (r.text ? '<div class="wa-card-b">' + esc(r.text) + '</div>' : '') + '</div>';
  }
  function renderEmpty(result) {
    var r = result || {};
    var actions = Array.isArray(r.actions) ? r.actions : [{ verb: 'open', actionId: 'act.open', label: '回到总览', primary: true }];
    return '<div class="wa-card wa-card-empty" data-wa-empty role="status" aria-live="polite">' +
      '<div class="wa-card-t">' + esc(r.title || '当前还没有可核内容') + '</div>' +
      '<div class="wa-card-b">' + esc(r.text || '可以先开始今日主行动，或用更短的关键词再找。') + '</div>' +
      actionButtons(actions) + '</div>';
  }
  function renderError(result) {
    var r = result || {};
    return '<div class="wa-card wa-card-error" data-wa-error role="alert">' +
      '<div class="wa-card-t">' + esc(r.title || '这一步没完成') + '</div>' +
      '<div class="wa-card-b">' + esc(r.text || '可重试，或回到总览继续；不会自动改动学习数据。') + '</div>' +
      actionButtons([{ verb: 'open', actionId: 'act.open', label: '回到总览', primary: true }]) + '</div>';
  }
  WB.assistantCards = {
    ACTION_LABELS: ACTION_LABELS,
    esc: esc,
    renderCard: renderCard,
    renderChoice: renderChoice,
    renderRefusal: renderRefusal,
    renderLoading: renderLoading,
    renderEmpty: renderEmpty,
    renderError: renderError
  };
})(typeof window !== 'undefined' ? window : globalThis);
