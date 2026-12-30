(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  function attrSafe(v) { return String(v || '').replace(/["\\]/g, ''); }
  function focusTodayTarget(sel) {
    if (!sel) return;
    setTimeout(function () {
      var el = document.querySelector(sel);
      if (!el) return;
      var fold = el.closest('details');
      if (fold) fold.open = true;
      var behavior = typeof motionBehavior === 'function' ? motionBehavior() : 'smooth';
      try { el.scrollIntoView({ behavior: behavior, block: 'center' }); } catch (e) {}
      el.classList.add('focus');
      setTimeout(function () { el.classList.remove('focus'); }, 1800);
    }, 140);
  }
  function addTask(t) {
    if (!t || !String(t.title || '').trim()) return null;
    var item = {
      id: 'u-' + Date.now(),
      title: String(t.title).trim().slice(0, 80),
      subject: t.subject || '',
      boardId: '', cardId: '', method: '',
      minutes: Math.max(5, Math.min(240, +t.minutes || 15)),
      note: String(t.note || '').trim().slice(0, 240),
      day: wbTodayKey(), startedAt: 0, doneAt: 0, done: false
    };
    state.tasks.push(item);
    saveTasks();
    try { if (state.view === 'today' && typeof render === 'function') render(); } catch (e) {}
    return item;
  }
  root.attrSafe = attrSafe;
  root.focusTodayTarget = focusTodayTarget;
  WB.tasks = Object.assign(WB.tasks || {}, {
    add: addTask,
    list: function () { return state.tasks.slice(); }
  });
  WB.deepLink = {
    labkit: function (id, raw) {
      var h = '#labkit/' + encodeURIComponent(id || '');
      if (!raw) return h === '#labkit/' ? '#labkit' : h;
      return h + '?href=' + String(raw).replace(/\s/g, '%20').replace(/&/g, '%26').replace(/"/g, '%22');
    }
  };
  root.WB = WB;
})(typeof window !== 'undefined' ? window : globalThis);