/* P1-2 旧库 → 新应用的一次性进度迁移。
 *
 * 旧键只读：dsh-wrong-quiz、v4prose
 * 新键只加不覆盖：xy-v2-quiz-v1
 * 标记：xy-migrated-v1（只在确实读到旧错题时写，避免“先开新应用、后做旧题”被永久跳过）
 *
 * 旧题的 key 与旧记录里的 no 不同：旧 key 形如 SW-GN-068，新题号形如
 * QJ-SW-YC-001-01。必须用 src/legacy-quiz-map.js 的映射，不能直接拿旧 key 当新题号。
 */
(function (global) {
  'use strict';

  var KEYS = {
    legacyWrong: 'dsh-wrong-quiz',
    legacyProse: 'v4prose',
    quiz: 'xy-v2-quiz-v1',
    flag: 'xy-migrated-v1'
  };

  function migrateLegacyProgress(storage, options) {
    options = options || {};
    if (storage === undefined) {
      try { storage = (typeof localStorage !== 'undefined') ? localStorage : null; }
      catch (e) { storage = null; }
    }

    var report = { migrated: false, wrongAdded: 0, skipped: 0, unmapped: 0, reason: '' };
    var notes = [];
    function done(reason) { report.reason = reason; return report; }

    if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
      return done('no-storage');
    }

    function safeGet(key) {
      try { return storage.getItem(key); } catch (e) { return null; }
    }
    function safeParse(raw, fallback) {
      try { var v = JSON.parse(raw); return v == null ? fallback : v; }
      catch (e) { return fallback; }
    }

    var flagRaw = safeGet(KEYS.flag);
    if (flagRaw !== null && flagRaw !== undefined) return done('already-migrated');

    var legacyRaw = safeGet(KEYS.legacyWrong);
    var legacyWrong = null;
    var legacyBadJson = false;
    if (legacyRaw !== null && legacyRaw !== undefined) {
      try { legacyWrong = JSON.parse(legacyRaw); }
      catch (e) { legacyBadJson = true; }
    }
    if (legacyBadJson || !legacyWrong || typeof legacyWrong !== 'object' || Array.isArray(legacyWrong)) {
      legacyWrong = {};
      if (legacyBadJson) notes.push('legacy-wrong-bad-json');
      else if (legacyRaw !== null && legacyRaw !== undefined) notes.push('legacy-wrong-invalid-shape');
    }

    var legacyEntries = Object.keys(legacyWrong);
    // 没有旧错题就不写标记：用户可能先打开新应用、之后才在旧库做错题。
    if (!legacyEntries.length) return done(notes.length ? notes.join(';') : 'no-legacy-data');

    var quizRaw = safeGet(KEYS.quiz);
    var quiz = safeParse(quizRaw, null);
    var quizInvalid = false;
    if (!quiz || typeof quiz !== 'object' || Array.isArray(quiz)) {
      quizInvalid = quizRaw !== null && quizRaw !== undefined;
      if (quizInvalid) notes.push('quiz-invalid-json-reset-to-base');
      quiz = { tab: 'do', stats: { answered: 0, correct: 0 }, wrong: {}, history: [], session: null };
    } else {
      if (!quiz.stats || typeof quiz.stats !== 'object') quiz.stats = { answered: 0, correct: 0 };
      if (!quiz.wrong || typeof quiz.wrong !== 'object' || Array.isArray(quiz.wrong)) quiz.wrong = {};
      if (!Array.isArray(quiz.history)) quiz.history = [];
      if (['do', 'wrong', 'progress'].indexOf(quiz.tab) < 0) quiz.tab = 'do';
      if (!('session' in quiz)) quiz.session = null;
    }

    var map = options.map || global.WB_LEGACY_QUIZ_MAP || null;
    var hasMap = map && typeof map === 'object' && Object.keys(map).length > 0;
    var knownIds = options.knownIds ? new Set(options.knownIds) : null;
    var duplicateCount = 0;

    for (var i = 0; i < legacyEntries.length; i++) {
      var legacyId = legacyEntries[i];
      var entry = legacyWrong[legacyId];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        report.skipped++;
        notes.push('invalid-entry:' + legacyId);
        continue;
      }
      var newId = hasMap ? map[legacyId] : legacyId;
      if (!newId) {
        report.unmapped++;
        notes.push('unmapped:' + legacyId);
        continue;
      }
      if (knownIds && !knownIds.has(newId)) {
        report.unmapped++;
        notes.push('not-in-current-quiz:' + legacyId);
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(quiz.wrong, newId)) {
        report.skipped++;
        duplicateCount++;
        continue;
      }
      var lastAt = '';
      if (typeof entry.at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.at)) {
        var t = Date.parse(entry.at + 'T12:00:00');
        if (!isNaN(t)) lastAt = t;
      }
      quiz.wrong[newId] = {
        count: 1,
        streak: 0,
        lastAt: lastAt,
        cause: (typeof entry.cause === 'string') ? entry.cause : ''
      };
      report.wrongAdded++;
    }

    if (safeGet(KEYS.legacyProse) === '1') notes.push('v4prose=1-recorded-only');

    try {
      if (report.wrongAdded > 0 || quizInvalid || quizRaw === null || quizRaw === undefined) {
        storage.setItem(KEYS.quiz, JSON.stringify(quiz));
      }
      // 只有读到旧错题且没有“未映射/坏条目”时才写标记；否则下次还能重试。
      var canFlag = legacyEntries.length > 0 && report.unmapped === 0 && !legacyBadJson &&
        notes.every(function (n) { return n.indexOf('invalid-entry:') !== 0; });
      if (canFlag) {
        storage.setItem(KEYS.flag, JSON.stringify({
          schema: 'xy-migrated/v1',
          at: new Date().toISOString(),
          wrongAdded: report.wrongAdded,
          skipped: report.skipped,
          notes: notes
        }));
      }
    } catch (e) {
      return done('write-failed');
    }

    report.migrated = true;
    return done(notes.length ? 'migrated:' + notes.join(';') : 'migrated');
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = migrateLegacyProgress;
  global.migrateLegacyProgress = migrateLegacyProgress;
})(typeof window !== 'undefined' ? window : globalThis);
