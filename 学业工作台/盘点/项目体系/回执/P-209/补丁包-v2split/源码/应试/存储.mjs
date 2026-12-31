export const EXAM_STORAGE_KEY = 'p209-v2split-exam-v1';

export function createExamStore(storage, key) {
  var storeKey = key || 'p209-v2split-exam-v1';
  function emptyState() {
    return {
      version: 1,
      answers: {},
      submitted: false,
      selfEval: {},
      review: { status: 'idle', attempts: 0, passedAt: null, nextDue: null, wrongIds: [] },
      timer: { startedAt: null, autoSubmitted: false }
    };
  }
  function isObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function normalize(raw) {
    var base = emptyState();
    if (!isObject(raw) || raw.version !== 1) return base;
    base.submitted = raw.submitted === true;
    if (isObject(raw.answers)) {
      Object.keys(raw.answers).forEach(function (k) {
        if (typeof raw.answers[k] === 'string') base.answers[k] = raw.answers[k];
      });
    }
    if (isObject(raw.selfEval)) {
      Object.keys(raw.selfEval).forEach(function (k) {
        if (Array.isArray(raw.selfEval[k])) base.selfEval[k] = raw.selfEval[k].map(function (x) { return x === true; });
      });
    }
    if (isObject(raw.timer)) {
      var startedAt = Number(raw.timer.startedAt);
      base.timer.startedAt = (Number.isFinite(startedAt) && startedAt > 0) ? Math.floor(startedAt) : null;
      base.timer.autoSubmitted = raw.timer.autoSubmitted === true;
    }
    if (isObject(raw.review)) {
      var status = raw.review.status;
      base.review.status = (status === 'due' || status === 'passed' || status === 'failed') ? status : 'idle';
      base.review.attempts = Number(raw.review.attempts) > 0 ? Math.floor(Number(raw.review.attempts)) : 0;
      base.review.passedAt = typeof raw.review.passedAt === 'string' ? raw.review.passedAt : null;
      base.review.nextDue = typeof raw.review.nextDue === 'string' ? raw.review.nextDue : null;
      if (Array.isArray(raw.review.wrongIds)) {
        base.review.wrongIds = raw.review.wrongIds.filter(function (x) { return typeof x === 'string'; });
      }
    }
    return base;
  }
  return {
    key: storeKey,
    empty: emptyState,
    load: function () {
      try {
        var text = storage.getItem(storeKey);
        if (!text) return emptyState();
        return normalize(JSON.parse(text));
      } catch (err) {
        return emptyState();
      }
    },
    save: function (next) {
      var clean = normalize(next);
      storage.setItem(storeKey, JSON.stringify(clean));
      return clean;
    },
    clear: function () {
      try { storage.removeItem(storeKey); } catch (err) {}
      return emptyState();
    }
  };
}

export function clientStorageSource() {
  return 'var EXAM_STORAGE_KEY=' + JSON.stringify(EXAM_STORAGE_KEY) + ';var createExamStore=' + createExamStore.toString() + ';';
}
