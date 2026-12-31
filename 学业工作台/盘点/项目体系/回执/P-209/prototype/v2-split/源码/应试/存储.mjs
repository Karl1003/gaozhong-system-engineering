export const EXAM_STORAGE_KEY = 'p209-v2split-exam-v1';

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function cleanStringMap(value) {
  const out = {};
  if (!isObject(value)) return out;
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') out[key] = item;
  }
  return out;
}

function cleanSelfEval(value) {
  const out = {};
  if (!isObject(value)) return out;
  for (const [key, item] of Object.entries(value)) {
    if (Array.isArray(item)) out[key] = item.map((entry) => entry === true);
  }
  return out;
}

function emptyReview() {
  return { status: 'idle', attempts: 0, passedAt: null, nextDue: null, wrongIds: [], answers: {} };
}

export function createExamStore(storage, key) {
  const storeKey = key || EXAM_STORAGE_KEY;
  function emptyState() {
    return {
      version: 1,
      answers: {},
      submitted: false,
      selfEval: {},
      review: emptyReview(),
      timer: { startedAt: null, autoSubmitted: false }
    };
  }
  function normalize(raw) {
    const base = emptyState();
    if (!isObject(raw) || raw.version !== 1) return base;
    base.submitted = raw.submitted === true;
    base.answers = cleanStringMap(raw.answers);
    base.selfEval = cleanSelfEval(raw.selfEval);
    if (isObject(raw.timer)) {
      const startedAt = Number(raw.timer.startedAt);
      base.timer.startedAt = Number.isFinite(startedAt) && startedAt > 0 ? Math.floor(startedAt) : null;
      base.timer.autoSubmitted = raw.timer.autoSubmitted === true;
    }
    if (isObject(raw.review)) {
      const review = raw.review;
      base.review.status = ['due', 'passed', 'failed'].includes(review.status) ? review.status : 'idle';
      const attempts = Number(review.attempts);
      base.review.attempts = Number.isFinite(attempts) && attempts > 0 ? Math.floor(attempts) : 0;
      base.review.passedAt = typeof review.passedAt === 'string' ? review.passedAt : null;
      base.review.nextDue = typeof review.nextDue === 'string' ? review.nextDue : null;
      base.review.wrongIds = Array.isArray(review.wrongIds) ? review.wrongIds.filter((id) => typeof id === 'string') : [];
      base.review.answers = cleanStringMap(review.answers);
    }
    return base;
  }
  function load() {
    try {
      const text = storage.getItem(storeKey);
      if (!text) return emptyState();
      return normalize(JSON.parse(text));
    } catch (error) {
      return emptyState();
    }
  }
  function save(next) {
    const clean = normalize(next);
    try {
      storage.setItem(storeKey, JSON.stringify(clean));
    } catch (error) {}
    return clean;
  }
  function clear() {
    try {
      storage.removeItem(storeKey);
    } catch (error) {}
    return emptyState();
  }
  return { key: storeKey, empty: emptyState, load, save, clear };
}

export function clientStorageSource() {
  return [
    'const EXAM_STORAGE_KEY=' + JSON.stringify(EXAM_STORAGE_KEY) + ';',
    [isObject, cleanStringMap, cleanSelfEval, emptyReview, createExamStore].map((fn) => fn.toString()).join('\n')
  ].join('\n');
}
