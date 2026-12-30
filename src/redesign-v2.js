/* 工作台体验层：只做交互增强与快捷键，不改业务数据。
   Alt+1..6：直接进入六科目录首页（不是必背）；Alt+P：学情·周报；Alt+0：总览·今天。 */
(function () {
  'use strict';
  var SUBJECTS = [
    ['YW', '语文'], ['SX', '数学'], ['YY', '英语'],
    ['WL', '物理'], ['HX', '化学'], ['SW', '生物']
  ];
  function typing(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }
  function goSubject(code) {
    if (typeof window.openSubject === 'function') { window.openSubject(code); return; }
    window.location.hash = '#/subject/' + code;
  }
  function goHash(hash) {
    if (window.location.hash === hash) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      return;
    }
    window.location.hash = hash;
  }
  document.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    if (typing(e.target)) return;
    var digit = /^Digit([1-6])$/.exec(e.code || '') || /^Numpad([1-6])$/.exec(e.code || '');
    if (digit) {
      var item = SUBJECTS[Number(digit[1]) - 1];
      if (item) { e.preventDefault(); goSubject(item[0]); }
      return;
    }
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); goHash('#progress'); return; }
    if (e.key === '0') { e.preventDefault(); goHash('#today'); }
  });
  try {
    var map = { YW: '1', SX: '2', YY: '3', WL: '4', HX: '5', SW: '6' };
    Array.prototype.forEach.call(document.querySelectorAll('[data-tile-subject]'), function (el) {
      var code = el.getAttribute('data-tile-subject');
      if (map[code]) el.title = '进入' + (el.textContent || '').trim() + '目录（Alt+' + map[code] + '）';
    });
  } catch (err) { void err; }
})();