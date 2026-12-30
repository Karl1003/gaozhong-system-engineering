/* 守中致通 · 双基底深改装饰层（2026-12-30）
   只做视觉挂件：不改路由、不改数据、不拦截点击。 */
(function () {
  'use strict';
  var HERO = [
    ['.overview-hero', '01', '总览 · 今日部署'],
    ['.hub-hero', '02', '解行相应 · 学习地图'],
    ['.toolbox-hero', '03', '巧传成范 · 工具甲板'],
    ['.subject-head', '04', '解行相应 · 学科目录']
  ];
  var busy = false;

  function frameFor(el, no, label) {
    if (!el || el.querySelector(':scope > .mfx-frame')) return;
    var f = document.createElement('div');
    f.className = 'mfx-frame';
    f.setAttribute('aria-hidden', 'true');
    f.innerHTML =
      '<i class="mfx-c tl"></i><i class="mfx-c tr"></i><i class="mfx-c bl"></i><i class="mfx-c br"></i>' +
      '<span class="mfx-code">' + no + ' / ' + label + '</span>' +
      '<span class="mfx-seal"></span>' +
      '<span class="mfx-ruler"></span>' +
      '<span class="mfx-scan"></span>';
    el.insertBefore(f, el.firstChild);
  }

  function decorate() {
    busy = false;
    var view = document.getElementById('view');
    if (!view) return;
    HERO.forEach(function (row) {
      var el = view.querySelector(row[0]);
      if (el) frameFor(el, row[1], row[2]);
    });
    /* 六科快捷卡：模块编号（只作视觉编号，不是学科代码） */
    view.querySelectorAll('.subject-strip-grid').forEach(function (grid) {
      Array.prototype.forEach.call(grid.children, function (card, i) {
        if (card.classList && /subject-tile/.test(card.className)) {
          card.setAttribute('data-mfx-code', 'M-0' + (i + 1));
        }
      });
    });
    /* 解行相应六科卡：01–06 阵地编号 */
    view.querySelectorAll('.hub-subject-grid, .hub-subject-cards').forEach(function (grid) {
      var n = 0;
      Array.prototype.forEach.call(grid.children, function (card) {
        if (!card.querySelector) return;
        n += 1;
        card.setAttribute('data-mfx-code', (n < 10 ? '0' : '') + n);
      });
    });
  }

  function schedule() {
    if (busy) return;
    busy = true;
    (window.requestAnimationFrame || window.setTimeout)(decorate, 16);
  }

  function boot() {
    var view = document.getElementById('view');
    if (view && window.MutationObserver) {
      new MutationObserver(schedule).observe(view, { childList: true });
    }
    window.addEventListener('hashchange', schedule);
    window.addEventListener('wb:apply', schedule);
    document.addEventListener('wb-route-rendered', schedule);
    schedule();
    setTimeout(schedule, 260);
    setTimeout(schedule, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();