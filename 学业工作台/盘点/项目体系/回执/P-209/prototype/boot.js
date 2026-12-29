/*
 * P-209 第三棒静态原型引导：只负责把 state 交给 ExamProto.renderPage 并绑定事件委托，
 * 不含业务数据、不发网络请求、不引入任何外部资源。
 */
(function () {
  'use strict';
  var root = document.getElementById('exam-root');
  if (!root || !window.ExamProto) return;
  var data = window.__EXAM_DATA__ || {};
  var EP = window.ExamProto;
  var state = EP.withDefaults({ cardSection: 'SX-4-4' });

  function render() {
    root.innerHTML = EP.renderPage(data, state);
  }

  function toast(msg) {
    var el = document.getElementById('exam-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 3400);
  }

  function scrollTo(sel) {
    var el = document.querySelector(sel);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  root.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest('[data-action]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-action');
    if (act === 'next-cycle') {
      state.nextIndex = state.nextIndex + 1;
      state.nextDismissed = false;
      render();
      toast('已换一个（按 P-201 todayPlan.items 顺序轮换）');
    } else if (act === 'dismiss-next') {
      state.nextDismissed = true;
      render();
    } else if (act === 'restore-next') {
      state.nextDismissed = false;
      render();
    } else if (act === 'start-next') {
      state.cardFirstSample = false;
      state.cardSection = btn.getAttribute('data-unit') || state.cardSection;
      render();
      scrollTo('#band-card');
      toast('原型：已定位到九面卡；真实练习会话与判卷交 P-203');
    } else if (act === 'view-card') {
      state.cardFirstSample = false;
      state.cardSection = btn.getAttribute('data-section') || state.cardSection;
      render();
      scrollTo('#band-card');
    } else if (act === 'practice-subject') {
      render();
      scrollTo('#band-paper');
      toast('原型：去练只定位到练习入口（' + (btn.getAttribute('data-section') || '') + '）；抽题与判卷交 P-203');
    } else if (act === 'draw-paper') {
      toast('原型不执行真实抽题：按条件抽题与判卷交 P-203（不新建题库）');
    } else if (act === 'card-section') {
      state.cardFirstSample = false;
      state.cardSection = btn.getAttribute('data-section') || state.cardSection;
      render();
      scrollTo('#band-card');
    } else if (act === 'card-first') {
      state.cardFirstSample = true;
      render();
      scrollTo('#band-card');
    } else if (act === 'goto-map') {
      ev.preventDefault();
      scrollTo('#band-map');
    }
  });

  root.addEventListener('change', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('[data-action="diag-filter"]') : null;
    if (!el) return;
    state.diagSubject = el.value;
    render();
  });

  render();
})();