(function (WB) {
  'use strict';

  var KEYS = { pos: 'wb-learn-pos-v1', week: 'wb-week-plan-v1', classes: 'wb-class-log-v1' };
  var SUBJECT_NAMES = { SX: '数学', YW: '语文', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
  var SUBJECT_ALIASES = [
    ['数学', 'SX'], ['语文', 'YW'], ['英语', 'YY'], ['英文', 'YY'],
    ['物理', 'WL'], ['化学', 'HX'], ['生物', 'SW']
  ];
  var DEFAULT_POS = { SX: { ci: 3, si: 0 }, YW: { ci: 3, si: 0 }, YY: { ci: 4, si: 0 }, WL: { ci: 2, si: 0 }, HX: { ci: 2, si: 0 }, SW: { ci: 3, si: 0 } };
  var DAY_KEYS = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  var PERIOD_TIMES = [['08:00', '08:45'], ['08:55', '09:40'], ['10:00', '10:45'], ['10:55', '11:40'], ['14:00', '14:45'], ['14:55', '15:40'], ['16:00', '16:45'], ['16:55', '17:40'], ['19:00', '19:45'], ['19:55', '20:40']];
  var CN_NUM = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12, '十三': 13, '十四': 14, '十五': 15, '十六': 16, '十七': 17, '十八': 18, '十九': 19, '二十': 20 };

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function subjects() { return ((window.WB_MAP || {}).subjects || []); }
  function findSubject(code) { return subjects().find(function (s) { return s.code === code; }) || null; }
  function cnNumber(s) {
    var t = String(s || '').trim();
    if (/^\d+$/.test(t)) return Number(t);
    return CN_NUM[t] || -1;
  }
  function clampPos(code, ci, si) {
    var subj = findSubject(code);
    if (!subj || !subj.chapters || !subj.chapters.length) return { ci: 0, si: 0 };
    var c = Math.max(0, Math.min(subj.chapters.length - 1, Number(ci) || 0));
    var secs = subj.chapters[c].sections || [];
    var s = Math.max(0, Math.min(Math.max(0, secs.length - 1), Number(si) || 0));
    return { ci: c, si: s };
  }
  function loadPos() {
    var raw = readJson(KEYS.pos, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }
  function getPos(code) {
    var raw = loadPos();
    var saved = raw[code];
    var base = saved && saved.ci != null ? { ci: saved.ci, si: saved.si || 0 } : (DEFAULT_POS[code] || { ci: 0, si: 0 });
    return clampPos(code, base.ci, base.si);
  }
  function setPos(code, ci, si, source) {
    if (!SUBJECT_NAMES[code]) return null;
    var p = clampPos(code, ci, si);
    var raw = loadPos();
    raw[code] = { ci: p.ci, si: p.si, at: Date.now(), source: source || 'visit' };
    raw._last = code;
    raw._lastAt = Date.now();
    writeJson(KEYS.pos, raw);
    return p;
  }
  function lastSubject() {
    var raw = loadPos();
    return SUBJECT_NAMES[raw._last] ? raw._last : 'SX';
  }
  function setLastSubject(code) {
    if (!SUBJECT_NAMES[code]) return;
    var raw = loadPos();
    raw._last = code;
    raw._lastAt = Date.now();
    writeJson(KEYS.pos, raw);
  }
  function normText(s) {
    return String(s == null ? '' : s).replace(/[\u3000\s]+/g, '').replace(/[（）()【】「」]/g, '').toLowerCase();
  }
  function detectChapter(code, text) {
    var subj = findSubject(code);
    if (!subj) return -1;
    var raw = String(text || '');
    var low = raw.toLowerCase();
    var chapters = subj.chapters || [];
    for (var i = 0; i < chapters.length; i++) {
      var title = String(chapters[i].title || '');
      var bare = title.replace(/^第[一二三四五六七八九十百\d]+(章|单元)\s*/, '').replace(/^unit\s*\d+\s*/i, '').trim();
      if (title && (raw.includes(title) || (bare.length >= 4 && raw.includes(bare)))) return i;
    }
    var patterns = code === 'YY'
      ? [/unit\s*(\d{1,2})/ig, /第\s*([一二三四五六七八九十百\d]+)\s*单元/g]
      : [/第\s*([一二三四五六七八九十百\d]+)\s*章/g, /第\s*([一二三四五六七八九十百\d]+)\s*单元/g];
    for (var pi = 0; pi < patterns.length; pi++) {
      var m;
      patterns[pi].lastIndex = 0;
      while ((m = patterns[pi].exec(raw))) {
        var n = code === 'YY' && /unit/i.test(m[0]) ? Number(m[1]) : cnNumber(m[1]);
        if (n < 1 || n > chapters.length) continue;
        var expected = chapters[n - 1] && String(chapters[n - 1].title || '');
        if (code === 'YY' || code === 'SX' || code === 'SW' || code === 'WL' || code === 'HX') {
          if (code !== 'YY' && expected && !new RegExp('第\\s*(' + m[1] + '|' + n + ')\\s*章').test(expected) && !(code === 'YW')) {
            if (expected && !expected.includes(String(n))) continue;
          }
        }
        return n - 1;
      }
    }
    return -1;
  }
  function detectSection(code, ci, text) {
    var subj = findSubject(code);
    if (!subj || !subj.chapters[ci]) return -1;
    var secs = subj.chapters[ci].sections || [];
    var raw = String(text || '');
    var best = -1;
    for (var i = 0; i < secs.length; i++) {
      var title = String(secs[i].title || '');
      var no = String(secs[i].no || '');
      if (title && raw.includes(title)) return i;
      if (no && raw.includes(no)) return i;
    }
    return best;
  }
  function detectPosition(code, text) {
    var ci = detectChapter(code, text);
    if (ci < 0) return null;
    var si = detectSection(code, ci, text);
    return { ci: ci, si: si >= 0 ? si : 0 };
  }
  function detectSubject(text) {
    var s = String(text || '');
    var best = '', bestScore = 0;
    for (var i = 0; i < SUBJECT_ALIASES.length; i++) {
      var name = SUBJECT_ALIASES[i][0], code = SUBJECT_ALIASES[i][1];
      var hits = s.split(name).length - 1;
      if (!hits && code === 'YY' && /\bunit\s*\d/i.test(s)) hits = 1;
      if (hits > bestScore) { bestScore = hits; best = code; }
    }
    return bestScore > 0 ? best : '';
  }
  function describePos(code) {
    var subj = findSubject(code);
    if (!subj) return null;
    var p = getPos(code);
    var chap = (subj.chapters || [])[p.ci] || {};
    var sec = (chap.sections || [])[p.si] || {};
    return { code: code, name: SUBJECT_NAMES[code] || subj.name, ci: p.ci, si: p.si, chapterTitle: chap.title || '', sectionTitle: sec.title || '' };
  }
  function todayWeekday() { var d = new Date().getDay(); return d === 0 ? 7 : d; }
  function weekdayFromText(text) {
    var s = String(text || '');
    var zh = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    var en = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    for (var i = 0; i < zh.length; i++) if (s.includes(zh[i]) || s.includes('星期' + '一二三四五六日'[i]) || s.includes('礼拜' + '一二三四五六日'[i])) return i + 1;
    for (var j = 0; j < en.length; j++) if (new RegExp('\\b' + en[j] + '[a-z]*\\b', 'i').test(s)) return j + 1;
    return 0;
  }
  function periodTime(text) {
    var m = /第?\s*(\d{1,2})\s*节/.exec(String(text || ''));
    if (!m) return null;
    var idx = Number(m[1]) - 1;
    return PERIOD_TIMES[idx] ? { start: PERIOD_TIMES[idx][0], end: PERIOD_TIMES[idx][1] } : null;
  }
  function normalizeSlot(x) {
    if (!x || typeof x !== 'object') return null;
    var start = String(x.start || '').slice(0, 5), end = String(x.end || '').slice(0, 5);
    if (!/^\d{1,2}:\d{2}$/.test(start) || !/^\d{1,2}:\d{2}$/.test(end)) return null;
    var pad = function (t) { var a = t.split(':'); return String(Number(a[0])).padStart(2, '0') + ':' + a[1]; };
    start = pad(start); end = pad(end);
    if (start >= end) return null;
    return { start: start, end: end, subject: SUBJECT_NAMES[x.subject] ? x.subject : 'ALL', title: String(x.title || '').slice(0, 120) };
  }
  function getWeekPlan() {
    var raw = readJson(KEYS.week, {});
    var out = {};
    for (var d = 1; d <= 7; d++) {
      var list = raw && Array.isArray(raw[d]) ? raw[d] : [];
      out[d] = list.map(normalizeSlot).filter(Boolean);
    }
    return out;
  }
  function saveWeekPlan(plan) {
    var clean = {};
    for (var d = 1; d <= 7; d++) {
      var list = plan && Array.isArray(plan[d]) ? plan[d] : [];
      clean[d] = list.map(normalizeSlot).filter(Boolean);
    }
    writeJson(KEYS.week, clean);
    return clean;
  }
  function slotsForWeekday(weekday) { return getWeekPlan()[weekday] || []; }
  function slotsForToday() { return slotsForWeekday(todayWeekday()); }
  function applySlotsToToday(slots) {
    var plan = (WB.dayPlan && typeof WB.dayPlan.list === 'function') ? WB.dayPlan.list() : [];
    var have = new Set(plan.map(function (p) { return p.start + '|' + p.end + '|' + p.title; }));
    var added = 0, skipped = 0;
    (slots || []).forEach(function (s) {
      var slot = normalizeSlot(s);
      if (!slot) { skipped++; return; }
      var title = slot.title || ((SUBJECT_NAMES[slot.subject] || '学习') + '课');
      var key = slot.start + '|' + slot.end + '|' + title;
      if (have.has(key)) { skipped++; return; }
      if (!WB.dayPlan || typeof WB.dayPlan.add !== 'function') { skipped++; return; }
      var res = WB.dayPlan.add(slot.start, slot.end, slot.subject, title);
      if (res && res.item) { added++; have.add(key); } else skipped++;
    });
    return { added: added, skipped: skipped };
  }
  function listClasses() {
    var raw = readJson(KEYS.classes, []);
    return Array.isArray(raw) ? raw.filter(function (x) { return x && x.subject; }) : [];
  }
  function addClass(rec) {
    if (!rec || !SUBJECT_NAMES[rec.subject]) return null;
    var p = clampPos(rec.subject, rec.ci, rec.si);
    var item = {
      id: 'cls-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
      at: new Date().toISOString(),
      subject: rec.subject,
      ci: p.ci,
      si: p.si,
      title: String(rec.title || '').slice(0, 160),
      file: String(rec.file || '').slice(0, 200),
      chars: Math.max(0, Number(rec.chars) || 0),
      excerpt: String(rec.excerpt || '').slice(0, 240)
    };
    var list = listClasses().concat([item]);
    writeJson(KEYS.classes, list.slice(-120));
    setPos(item.subject, item.ci, item.si, 'class');
    return item;
  }
  function weekStartKey() {
    var d = new Date(); var off = (d.getDay() + 6) % 7; d.setDate(d.getDate() - off);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  WB.learningState = {
    KEYS: KEYS, SUBJECT_NAMES: SUBJECT_NAMES, DEFAULT_POS: DEFAULT_POS, PERIOD_TIMES: PERIOD_TIMES, DAY_KEYS: DAY_KEYS,
    getPos: getPos, setPos: setPos, lastSubject: lastSubject, setLastSubject: setLastSubject,
    describePos: describePos, detectSubject: detectSubject, detectChapter: detectChapter, detectPosition: detectPosition,
    todayWeekday: todayWeekday, weekdayFromText: weekdayFromText, periodTime: periodTime,
    getWeekPlan: getWeekPlan, saveWeekPlan: saveWeekPlan, slotsForWeekday: slotsForWeekday, slotsForToday: slotsForToday,
    applySlotsToToday: applySlotsToToday, listClasses: listClasses, addClass: addClass, weekStartKey: weekStartKey
  };
})(window.WB = window.WB || {});