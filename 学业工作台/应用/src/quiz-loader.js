(function (WB) {
'use strict';

function create(env) {
  const data = env.data || {};
  const state = env.state || {};
  const quiz = env.quiz || [];
  const quizMap = env.quizMap || new Map();
  const toast = env.toast || function () {};
  const render = env.render || function () {};
  let manifest = null;
  let manifestPromise = null;
  const loaded = new Set();
  const loading = new Map();

  function chunks() {
    return (manifest && manifest.chunks) || (data.quiz && data.quiz.chunks) || {};
  }
  function allLoaded() {
    const keys = Object.keys(chunks());
    return keys.length > 0 && keys.every(function (s) { return loaded.has(s); });
  }
  function subjectLoaded(subject) {
    return !subject || loaded.has(subject) || !chunks()[subject];
  }
  function allReady() {
    return quiz.length > 0 && allLoaded();
  }
  function push(list) {
    (list || []).forEach(function (q) {
      if (!q || !q.no || quizMap.has(q.no)) return;
      quiz.push(q);
      quizMap.set(q.no, q);
    });
    if (window.WB_QUIZ_BANK && manifest) window.WB_QUIZ_BANK.questions = quiz;
  }
  function loadManifest() {
    if (manifest) return Promise.resolve(manifest);
    if (manifestPromise) return manifestPromise;
    manifestPromise = new Promise(function (resolve) {
      if (window.WB_QUIZ_BANK && window.WB_QUIZ_BANK.chunks) {
        manifest = window.WB_QUIZ_BANK;
        manifestPromise = null;
        resolve(manifest);
        return;
      }
      const s = document.createElement('script');
      s.src = (data.quiz && data.quiz.bank) || 'data/quiz-bank.js';
      s.onload = function () {
        manifest = window.WB_QUIZ_BANK || null;
        manifestPromise = null;
        if (!manifest) {
          toast('题库清单载入失败');
          resolve(null);
          return;
        }
        resolve(manifest);
      };
      s.onerror = function () {
        s.remove();
        manifestPromise = null;
        toast('题库清单载入失败，请确认 data/quiz-bank.js 存在');
        resolve(null);
      };
      document.head.appendChild(s);
    });
    return manifestPromise;
  }
  function loadChunk(subject) {
    if (loaded.has(subject)) return Promise.resolve(true);
    if (loading.has(subject)) return loading.get(subject);
    const p = loadManifest().then(function (m) {
      if (!m) return false;
      const src = (m.chunks || {})[subject];
      if (!src) {
        loaded.add(subject);
        return true;
      }
      return new Promise(function (resolve) {
        const s = document.createElement('script');
        s.src = src;
        s.onload = function () {
          push((window.WB_QUIZ_CHUNKS && window.WB_QUIZ_CHUNKS[subject]) || []);
          loaded.add(subject);
          loading.delete(subject);
          render();
          resolve(true);
        };
        s.onerror = function () {
          s.remove();
          loading.delete(subject);
          toast('题库分片载入失败：' + subject);
          resolve(false);
        };
        document.head.appendChild(s);
      });
    });
    loading.set(subject, p);
    p.then(function (ok) { if (!ok) loading.delete(subject); });
    return p;
  }
  function loadAll() {
    if (allLoaded()) return Promise.resolve(true);
    return loadManifest().then(function (m) {
      if (!m) return false;
      const keys = Object.keys(m.chunks || {});
      if (!keys.length) return false;
      return Promise.all(keys.map(loadChunk)).then(function (rs) { return rs.every(Boolean); });
    });
  }
  function subjectFor(opts) {
    opts = opts || {};
    if (opts.subject && opts.subject !== '全部') return opts.subject;
    if (opts.boardId) {
      const b = ((data.boards && data.boards.boards) || []).find(function (x) { return x.id === opts.boardId; });
      if (b && b.subject) return b.subject;
    }
    if (opts.cardId) {
      const c = (data.cards || []).find(function (x) { return x.id === opts.cardId; });
      if (c && c.subject) return c.subject;
    }
    return '';
  }
  function ensure(opts) {
    opts = opts || {};
    if (opts.all || opts.wrongOnly || opts.subjective) return loadAll();
    if (Array.isArray(opts.ids) && opts.ids.length) {
      return opts.ids.every(function (id) { return quizMap.has(id); }) ? Promise.resolve(true) : loadAll();
    }
    const subject = subjectFor(opts);
    return subject ? loadChunk(subject) : loadAll();
  }
  function ensureView(view, pageId) {
    if (view === 'practice') {
      loadManifest();
      const s = state.quiz || {};
      const session = s.session;
      if (session && !session.finished && Array.isArray(session.ids) && session.ids.length) {
        if (!quizMap.has(session.ids[session.idx])) {
          const o = session.opts || {};
          if (o.subject && o.subject !== '全部') ensure({ subject: o.subject });
          else if (o.boardId) ensure({ boardId: o.boardId });
          else loadAll();
        }
      }
      if (s.tab === 'wrong' || s.tab === 'progress') loadAll();
    } else if (view === 'board' && pageId) {
      const b = ((data.boards && data.boards.boards) || []).find(function (x) { return x.id === pageId; });
      if (b && b.subject) loadChunk(b.subject);
    } else if (view === 'card' && pageId) {
      const c = (data.cards || []).find(function (x) { return x.id === pageId; });
      if (c && c.subject) loadChunk(c.subject);
    }
  }
  return {
    loadManifest: loadManifest,
    loadChunk: loadChunk,
    loadAll: loadAll,
    ensure: ensure,
    allLoaded: allLoaded,
    subjectLoaded: subjectLoaded,
    allReady: allReady,
    subjectFor: subjectFor,
    ensureView: ensureView,
    manifest: function () { return manifest; }
  };
}

WB.quizLoader = { create: create };
})(window.WB = window.WB || {});