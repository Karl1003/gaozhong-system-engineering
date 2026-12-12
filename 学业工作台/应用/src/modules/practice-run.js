/* module: practice-run | M4 练习运行层
 * 只负责题库池、作答、判分、错题、进度和任务回写；不渲染视图，不绑 DOM 事件。
 * app.js 在启动时 create() 一次，传入 state、题库、存储键和宿主回调。
 */
(function (WB) {
  'use strict';

  function create(env) {
    const state = env.state;
    const quiz = env.quiz || [];
    const quizMap = env.quizMap || new Map(quiz.map(q => [q.no, q]));
    const cards = env.cards || [];
    const boards = env.boards || [];
    const keys = env.keys || {};
    const storage = env.storage || window.localStorage;
    const safeParse = env.safeParse || ((raw, fallback) => {
      try { const v = JSON.parse(raw); return v == null ? fallback : v; } catch (e) { return fallback; }
    });
    const migrateLegacyProgress = env.migrateLegacyProgress || null;
    const legacyMap = env.legacyMap || null;
    const saveTasks = env.saveTasks || (() => {});
    const toast = env.toast || (() => {});
    const closeDrawer = env.closeDrawer || (() => {});
    const navigate = env.navigate || (() => {});
    const render = env.render || (() => {});
    const cardBid = Object.fromEntries(cards.map(c => [c.id, c.bid]));
    const boardById = id => boards.find(b => b.id === id) || null;

    function emptyQuizState() {
      return {
        tab: 'do', stats: { answered: 0, correct: 0 }, wrong: {}, history: [],
        session: null
      };
    }

    function loadQuiz() {
      try {
        if (typeof migrateLegacyProgress === 'function') {
          migrateLegacyProgress(storage, {
            map: legacyMap,
            knownIds: quiz.map(q => q.no)
          });
        }
      } catch (e) {
        console.warn('[P1-2] legacy migration skipped', e);
      }
      const base = emptyQuizState();
      const saved = safeParse(storage.getItem(keys.quiz), null);
      if (!saved || typeof saved !== 'object') {
        state.quiz = base;
        return base;
      }
      const out = { ...base, ...saved };
      out.stats = { ...base.stats, ...(saved.stats || {}) };
      out.wrong = saved.wrong && typeof saved.wrong === 'object' && !Array.isArray(saved.wrong) ? saved.wrong : {};
      out.history = Array.isArray(saved.history) ? saved.history.slice(0, 500) : [];
      if (!['do', 'wrong', 'progress'].includes(out.tab)) out.tab = 'do';
      if (out.session && (!Array.isArray(out.session.ids) || !out.session.ids.length)) out.session = null;
      if (out.session) {
        out.session.answers = out.session.answers || {};
        out.session.shown = out.session.shown || {};
        out.session.idx = Math.max(0, Math.min(out.session.idx || 0, out.session.ids.length - 1));
      }
      state.quiz = out;
      return out;
    }

    function saveQuiz() {
      try { storage.setItem(keys.quiz, JSON.stringify(state.quiz)); } catch (e) {}
    }

    function quizById(id) { return quizMap.get(id) || null; }

    function quizSubject(q) {
      if (!q) return '其他';
      if (q.s) return q.s;
      const prefix = String(q.no || '').split('-')[1] || '';
      return ({ HX: '化学', SW: '生物', SX: '数学', WL: '物理', YW: '语文', YY: '英语' })[prefix] || '其他';
    }

    function quizBid(q) { return (q && (q.bid || cardBid[q.src])) || ''; }

    function quizBoardName(q) {
      const b = boardById(quizBid(q));
      return (b && b.title) || (q && q.bn) || '跨板块';
    }

    function quizAnswerText(q) {
      if (!q) return '';
      if (q.type === '主观') return q.ans || '';
      const letter = String(q.ans || '');
      if (q.type === '判断') return letter + (letter === 'A' ? ' · ' + (q.a || '正确') : letter === 'B' ? ' · ' + (q.b || '错误') : '');
      const i = letter.charCodeAt(0) - 65;
      return letter + (Array.isArray(q.opts) && q.opts[i] ? ' · ' + q.opts[i] : '');
    }

    function shuffleList(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function quizPool(opts = {}) {
      let list = quiz.filter(q => opts.includeSubjective ? true : q.type !== '主观');
      if (opts.subject && opts.subject !== '全部') list = list.filter(q => quizSubject(q) === opts.subject);
      if (opts.boardId) list = list.filter(q => quizBid(q) === opts.boardId);
      if (opts.cardId) {
        const exact = list.filter(q => q.src === opts.cardId);
        if (exact.length) list = exact;
        else if (opts.boardId) list = list.filter(q => quizBid(q) === opts.boardId);
      }
      if (opts.wrongOnly) {
        const ids = new Set(Object.keys(state.quiz.wrong || {}));
        list = list.filter(q => ids.has(q.no));
      }
      return list;
    }

    function practiceStats() {
      const s = state.quiz || emptyQuizState();
      const answered = Number(s.stats?.answered) || 0;
      const correct = Number(s.stats?.correct) || 0;
      const wrong = Object.keys(s.wrong || {}).length;
      const start = new Date(); start.setHours(0, 0, 0, 0);
      const today = (s.history || []).filter(x => (x.at || 0) >= start.getTime()).length;
      return { answered, correct, wrong, pct: answered ? Math.round(correct / answered * 100) : 0, today, history: (s.history || []).length };
    }

    function startPractice(opts = {}) {
      let ids = Array.isArray(opts.ids) ? [...new Set(opts.ids.filter(id => quizById(id)))] : [];
      if (!ids.length) {
        const pool = quizPool({
          subject: opts.subject || '全部',
          boardId: opts.boardId || '',
          cardId: opts.cardId || '',
          includeSubjective: !!opts.subjective,
          wrongOnly: !!opts.wrongOnly
        });
        const limit = Math.max(1, Math.min(50, Number(opts.limit) || 10));
        if (!pool.length) { toast('这个范围暂时没有可判分的题'); return; }
        ids = shuffleList(pool).slice(0, limit).map(q => q.no);
      }
      state.quiz.session = {
        ids, idx: 0, answers: {}, shown: {}, startedAt: Date.now(),
        finished: false, taskId: opts.taskId || '', taskAwarded: false,
        opts: {
          subject: opts.subject || '全部', boardId: opts.boardId || '', cardId: opts.cardId || '',
          includeSubjective: !!opts.subjective, wrongOnly: !!opts.wrongOnly, limit: Number(opts.limit) || 10
        }
      };
      state.quiz.tab = 'do';
      saveQuiz();
      closeDrawer();
      navigate('practice');
    }

    function recordQuiz(q, rec) {
      const s = state.quiz;
      s.stats.answered = (Number(s.stats.answered) || 0) + 1;
      if (rec.correct) s.stats.correct = (Number(s.stats.correct) || 0) + 1;
      if (!rec.correct) {
        const old = s.wrong[q.no] || { count: 0, streak: 0, cause: '' };
        s.wrong[q.no] = { ...old, count: (old.count || 0) + 1, streak: 0, lastAt: rec.at, cause: old.cause || '' };
      } else if (s.wrong[q.no]) {
        const w = s.wrong[q.no];
        w.streak = (w.streak || 0) + 1;
        w.lastAt = rec.at;
        if (w.streak >= 2) delete s.wrong[q.no];
      }
      s.history.unshift({
        no: q.no, at: rec.at, correct: !!rec.correct, choice: rec.choice || '',
        subject: quizSubject(q), bid: quizBid(q), type: q.type
      });
      s.history = s.history.slice(0, 500);
    }

    function answerQuiz(choice) {
      const s = state.quiz.session;
      if (!s || s.finished) return;
      const q = quizById(s.ids[s.idx]);
      if (!q || q.type === '主观' || s.answers[q.no]) return;
      const rec = { choice: String(choice), correct: String(choice) === String(q.ans), at: Date.now() };
      s.answers[q.no] = rec;
      recordQuiz(q, rec);
      saveQuiz();
      render();
    }

    function showSubjectiveAnswer() {
      const s = state.quiz.session;
      if (!s) return;
      const q = quizById(s.ids[s.idx]);
      if (!q) return;
      s.shown[q.no] = true;
      saveQuiz();
      render();
    }

    function selfScoreQuiz(correct) {
      const s = state.quiz.session;
      if (!s || s.finished) return;
      const q = quizById(s.ids[s.idx]);
      if (!q || s.answers[q.no]) return;
      const rec = { choice: correct ? 'self-correct' : 'self-wrong', correct: !!correct, at: Date.now() };
      s.answers[q.no] = rec;
      recordQuiz(q, rec);
      saveQuiz();
      render();
    }

    function finishPractice() {
      const s = state.quiz.session;
      if (!s) return;
      if (!s.finished) {
        const entries = Object.values(s.answers || {});
        const correct = entries.filter(x => x.correct).length;
        s.finished = true;
        s.score = correct;
        s.total = s.ids.length;
        s.pct = s.ids.length ? Math.round(correct / s.ids.length * 100) : 0;
        if (s.taskId && s.pct >= 60 && !s.taskAwarded) {
          const task = state.tasks.find(t => t.id === s.taskId);
          if (task && !task.done) {
            task.done = true;
            saveTasks();
            s.taskAwarded = true;
            toast('正确率 ' + s.pct + '%，今日任务已自动完成');
          }
        }
      }
      saveQuiz();
      render();
    }

    function nextQuiz() {
      const s = state.quiz.session;
      if (!s) return;
      if (s.idx < s.ids.length - 1) { s.idx++; saveQuiz(); render(); return; }
      finishPractice();
    }

    return {
      load: loadQuiz,
      save: saveQuiz,
      empty: emptyQuizState,
      quizById,
      quizSubject,
      quizBid,
      quizBoardName,
      quizAnswerText,
      pool: quizPool,
      stats: practiceStats,
      start: startPractice,
      record: recordQuiz,
      answer: answerQuiz,
      showSubjective: showSubjectiveAnswer,
      selfScore: selfScoreQuiz,
      finish: finishPractice,
      next: nextQuiz
    };
  }

  WB.practiceRun = { create };
})(window.WB = window.WB || {});
