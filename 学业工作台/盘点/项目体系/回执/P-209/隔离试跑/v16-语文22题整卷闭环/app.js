(function () {
  'use strict';

  const DATA = window.__P209_DATA__;
  const STORAGE_KEY = 'p209-v16-yw-exam-state-v1';
  const BY_ID = new Map(DATA.questions.map((q) => [q.id, q]));
  const GROUPS = DATA.groups || [];
  const ERROR_TYPES = ['未归因', '信息比对错', '逻辑推断错', '筛选概括漏点', '作用效果分析偏', '语境补写不合', '文言断句错', '文言实词虚词错', '文言翻译错', '诗歌形象手法错', '默写错别字', '错别字辨析错', '病句辨析错', '语言衔接错', '审题偏差', '方法不会', '工具选错', '时间不足', '未作答'];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const isTableLine = (l) => /^\s*\|.*\|\s*$/.test(l);
  const mdTableToHtml = (lines) => {
    const rows = lines.map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
    const sep = (r) => r.every((c) => /^:?-{2,}:?$/.test(c));
    const trs = rows.filter((r) => !sep(r)).map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('');
    return '<div class="tableWrap"><table class="qTable">' + trs + '</table></div>';
  };
  const renderStem = (s) => {
    const lines = String(s == null ? '' : s).split('\n');
    const out = [];
    let table = [];
    const flush = () => { if (table.length) { out.push(mdTableToHtml(table)); table = []; } };
    for (const line of lines) {
      if (isTableLine(line)) { table.push(line); continue; }
      flush();
      if (line.trim()) out.push('<p>' + esc(line) + '</p>');
    }
    flush();
    return out.join('');
  };

  function daysBetween(a, b) {
    const [ay, am, ad] = a.split('-').map(Number);
    const [by, bm, bd] = b.split('-').map(Number);
    return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
  }
  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return mm + ':' + ss;
  }
  function formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso || '');
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  function fmtScore(n) {
    const v = Math.round(Number(n || 0) * 10) / 10;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }
  function normalizeLetters(s) {
    return String(s == null ? '' : s).toUpperCase().replace(/[^A-H]/g, '').split('').filter((v, i, a) => a.indexOf(v) === i).sort().join('');
  }

  function defaultState() {
    return {
      version: 1,
      baseDate: DATA.baseDate,
      examDraft: { answers: {} },
      timer: { status: 'idle', startedAt: null, elapsed: 0 },
      attempt: null,
      errorTypes: {},
      reviewTask: null,
      selfEval: {},
      reflection: { prep: '', errors: '', next: '' },
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const obj = JSON.parse(raw);
      if (!obj || obj.version !== 1) return defaultState();
      const s = Object.assign(defaultState(), obj);
      if (!s.examDraft || typeof s.examDraft !== 'object' || !s.examDraft.answers || typeof s.examDraft.answers !== 'object') s.examDraft = { answers: {} };
      if (!s.timer || typeof s.timer !== 'object' || !['idle', 'running', 'stopped', 'timeup'].includes(s.timer.status)) s.timer = { status: 'idle', startedAt: null, elapsed: 0 };
      if (!s.errorTypes || typeof s.errorTypes !== 'object') s.errorTypes = {};
      if (!s.selfEval || typeof s.selfEval !== 'object') s.selfEval = {};
      if (!s.reflection || typeof s.reflection !== 'object') s.reflection = { prep: '', errors: '', next: '' };
      return s;
    } catch (e) {
      return defaultState();
    }
  }
  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

  let state = loadState();
  let currentView = 'entry';
  let reviewDraft = { answers: {} };
  let timerInterval = null;

  function switchView(name) {
    currentView = name;
    ['entry', 'exam', 'result', 'review'].forEach((v) => {
      const el = $('view-' + v);
      if (el) el.hidden = v !== name;
    });
    document.body.dataset.view = name;
    if (name === 'entry') renderEntry();
    if (name === 'exam') renderExam();
    if (name === 'result') renderResult();
    if (name === 'review') renderReview();
    window.scrollTo(0, 0);
  }

  function ratingFor(qid) {
    const e = state.selfEval[qid];
    return e && e.rating ? e.rating : '';
  }
  function selfLabel(rating) {
    if (rating === 'full') return '完整';
    if (rating === 'partial') return '部分会';
    if (rating === 'none') return '不会';
    return '未自评';
  }
  function selfScoreFor(q) {
    const e = state.selfEval[q.id];
    if (!e || !e.rating || !Array.isArray(q.rubric)) return null;
    const arr = Array.isArray(e.parts) ? e.parts : [];
    const got = arr.filter(Boolean).length;
    return Math.round(q.maxScore * got / q.rubric.length * 10) / 10;
  }
  function selfEvalText(q) {
    const e = state.selfEval[q.id];
    if (!e || !e.rating) return '未自评（对照官方答案/解析与自评维度后勾选上方能写出的条目）';
    const arr = Array.isArray(e.parts) ? e.parts : [];
    const got = arr.filter(Boolean).length;
    return `自评：${selfLabel(e.rating)}（勾选 ${got} / ${q.rubric.length} 条 · 参考分 ${fmtScore(selfScoreFor(q))} / ${fmtScore(q.maxScore)}）`;
  }
  function subjectiveSummary() {
    const list = DATA.questions.filter((q) => q.scoringMode === 'self-eval');
    const counts = { full: 0, partial: 0, none: 0, unrated: 0 };
    list.forEach((q) => {
      const r = ratingFor(q.id);
      if (r === 'full' || r === 'partial' || r === 'none') counts[r]++;
      else counts.unrated++;
    });
    if (counts.full + counts.partial + counts.none === 0) return `未自评 ${list.length} 题`;
    const parts = [];
    if (counts.full) parts.push('完整 ' + counts.full);
    if (counts.partial) parts.push('部分会 ' + counts.partial);
    if (counts.none) parts.push('不会 ' + counts.none);
    if (counts.unrated) parts.push('未评 ' + counts.unrated);
    return parts.join(' · ');
  }
  function subjectiveScoreTotal() {
    let sum = 0;
    let rated = 0;
    DATA.questions.filter((q) => q.scoringMode === 'self-eval').forEach((q) => {
      const v = selfScoreFor(q);
      if (v != null) { sum += v; rated++; }
    });
    return { sum: Math.round(sum * 10) / 10, rated, total: DATA.subjectiveScore };
  }
  function updateSubjectiveUI() {
    const el = $('subjective-self');
    if (el) el.textContent = subjectiveSummary();
    const note = $('subjective-score-note');
    if (note) {
      const s = subjectiveScoreTotal();
      note.textContent = s.rated ? `自评参考分 ${fmtScore(s.sum)} / ${fmtScore(s.total)}（按勾选条数换算，非官方评分；已评 ${s.rated}/12）` : '简答 11 题 60 分＋作文 1 题 60 分；对照官方答案/解析逐条勾选';
    }
  }

  function answeredCount() {
    let n = 0;
    DATA.questions.forEach((q) => {
      const a = state.examDraft.answers[q.id];
      if (String(a == null ? '' : a).trim()) n++;
    });
    return n;
  }
  function updateExamProgress() {
    const el = $('answer-progress');
    if (el) el.textContent = `已作答 ${answeredCount()} / ${DATA.questions.length}`;
  }

  function elapsedNow() {
    if (state.timer.status === 'running' && state.timer.startedAt) return Math.floor((Date.now() - state.timer.startedAt) / 1000);
    return Number(state.timer.elapsed || 0);
  }
  function stopTimerLoop() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }
  function updateTimerUI() {
    const timerEl = $('exam-timer');
    const stateEl = $('timer-state');
    const btn = $('btn-start');
    if (!timerEl || !stateEl || !btn) return;
    if (state.timer.status === 'running') {
      const elapsed = elapsedNow();
      state.timer.elapsed = elapsed;
      const remain = Math.max(0, DATA.timeLimitSeconds - elapsed);
      timerEl.textContent = formatTime(remain);
      stateEl.textContent = '计时中';
      stateEl.className = 'tag tag-ok';
      btn.disabled = true;
      btn.textContent = '计时中…';
    } else if (state.timer.status === 'timeup') {
      timerEl.textContent = '00:00';
      stateEl.textContent = '时间到';
      stateEl.className = 'tag tag-bad';
      btn.disabled = true;
      btn.textContent = '已自动交卷';
    } else if (state.timer.status === 'stopped') {
      timerEl.textContent = formatTime(DATA.timeLimitSeconds - Number(state.timer.elapsed || 0));
      stateEl.textContent = '已交卷';
      stateEl.className = 'tag';
      btn.disabled = true;
      btn.textContent = '已交卷';
    } else {
      timerEl.textContent = formatTime(DATA.timeLimitSeconds);
      stateEl.textContent = '未开始';
      stateEl.className = 'tag';
      btn.disabled = false;
      btn.textContent = '开始计时作答';
    }
  }
  function startTimerLoop() {
    stopTimerLoop();
    timerInterval = setInterval(() => {
      if (state.timer.status !== 'running') return;
      const elapsed = elapsedNow();
      if (elapsed >= DATA.timeLimitSeconds) {
        state.timer.elapsed = DATA.timeLimitSeconds;
        state.timer.status = 'timeup';
        saveState();
        stopTimerLoop();
        updateTimerUI();
        if (!state.attempt) submitExam(true);
        return;
      }
      updateTimerUI();
    }, 250);
  }
  function startTimer() {
    if (state.timer.status === 'running' || state.attempt) return;
    if (state.timer.status !== 'idle') return;
    state.timer = { status: 'running', startedAt: Date.now(), elapsed: 0 };
    saveState();
    startTimerLoop();
    updateTimerUI();
  }
  function stopTimerForSubmit() {
    stopTimerLoop();
    if (state.timer.status === 'running') {
      state.timer.elapsed = Math.min(DATA.timeLimitSeconds, elapsedNow());
      state.timer.status = 'stopped';
    }
  }

  function renderQuestionBody(q, draft, prefix) {
    if (q.kind === 'choice') {
      const cur = String(draft.answers[q.id] || '');
      return `<div class="options">` + q.options.map((o) => `
        <label class="option" title="${esc(o.key)}. ${esc(o.text)}">
          <input type="radio" name="${prefix}_${q.id}" data-qid="${esc(q.id)}" data-kind="choice" value="${esc(o.key)}" ${cur === o.key ? 'checked' : ''}>
          <span class="opt-key">${esc(o.key)}</span><span class="opt-text">${esc(o.text)}</span>
        </label>`).join('') + '</div>';
    }
    if (q.kind === 'duanju') {
      const cur = normalizeLetters(draft.answers[q.id]);
      const opts = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((k) => `
        <label class="duanju-opt">
          <input type="checkbox" data-qid="${esc(q.id)}" data-kind="duanju" value="${k}" ${cur.includes(k) ? 'checked' : ''}>
          <span class="opt-key">${k}</span><small>断此处</small>
        </label>`).join('');
      return `<p class="muted">从 A—H 中选出三处断句位置（多选，按字母顺序自动判分；多选/少选/错选 0 分）：</p><div class="duanju-options">${opts}</div>`;
    }
    const cur = String(draft.answers[q.id] || '');
    if (q.kind === 'short') {
      return `<textarea class="subj-input short-input" data-qid="${esc(q.id)}" data-kind="short" placeholder="写出你的答案（不自动判分；交卷后对照官方答案、解析与自评维度逐条自评）">${esc(cur)}</textarea>
        <p class="muted">简答 ${esc(q.scoreText)}：不自动判分；交卷后逐条勾选自评，不计入 30 分自动总分。</p>`;
    }
    return `<textarea class="subj-input essay-input" data-qid="${esc(q.id)}" data-kind="essay" placeholder="写你的作文（不自动判分；交卷后对照官方解析与自评维度逐条自评）">${esc(cur)}</textarea>
      <p class="muted">作文 ${esc(q.scoreText)}：不自动判分；交卷后逐条勾选自评，不计入 30 分自动总分。</p>`;
  }

  function renderQuestionCard(q, draft, options) {
    options = options || {};
    const isReview = !!options.review;
    const prefix = isReview ? 'review' : 'exam';
    const card = document.createElement('article');
    card.className = 'question';
    card.dataset.qid = q.id;
    card.dataset.section = q.section;
    if (options.resultClass) card.classList.add(options.resultClass);

    let material = '';
    if (options.withPassage && q.passage) {
      material += `<details class="passage-panel review-material" open><summary>${esc('材料')}（约 ${String(q.passage).length} 字符）</summary><div class="passage-body">${renderStem(q.passage)}</div></details>`;
    }
    const stem = renderStem(q.displayStem || q.stem || '');
    card.innerHTML = `${material}
      <div class="q-head">
        <span class="q-title">第 ${q.n} 题 · ${esc(q.type)} · ${esc(q.scoreText)}</span>
        ${q.kind === 'duanju' ? '<span class="fig-tag">断句 · 客观</span>' : ''}
        ${q.scoringMode === 'self-eval' ? '<span class="fig-tag">主观 · 自评</span>' : ''}
        <span class="q-meta">${esc(q.sectionName)} · ${esc(q.knowledge)} · ${esc(q.page)}</span>
      </div>
      <div class="q-stem">${stem}</div>
      ${renderQuestionBody(q, draft, prefix)}`;
    return card;
  }

  function renderGroup(g) {
    const sec = document.createElement('section');
    sec.className = 'material-group';
    sec.dataset.group = g.id;
    sec.dataset.section = g.section;
    const head = document.createElement('div');
    head.className = 'group-head';
    head.innerHTML = `<span class="group-label">${esc(g.label)}</span><span class="group-meta">${g.questionIds.length} 题 · ${esc(g.passageKind === 'prompt' ? '作文自评' : '材料共享')}</span>`;
    sec.appendChild(head);
    if (g.passage) {
      const det = document.createElement('details');
      det.className = 'passage-panel';
      det.open = true;
      det.innerHTML = `<summary>${esc(g.passageLabel || '材料')}（约 ${String(g.passage).length} 字符）· 可折叠</summary><div class="passage-body">${renderStem(g.passage)}</div>`;
      sec.appendChild(det);
    }
    g.questionIds.forEach((id) => {
      const q = BY_ID.get(id);
      if (q) sec.appendChild(renderQuestionCard(q, state.examDraft, { review: false, withPassage: false }));
    });
    return sec;
  }

  function renderExam() {
    const list = $('question-list');
    if (!list) return;
    list.innerHTML = '';
    GROUPS.forEach((g) => list.appendChild(renderGroup(g)));
    updateExamProgress();
    updateTimerUI();
  }

  function gradeOne(q, val) {
    if (q.kind === 'choice') {
      const yours = String(val == null ? '' : val).trim().toUpperCase();
      const correct = yours === q.answer;
      return { auto: true, correct, yours, correctAnswer: q.answerDisplay, points: correct ? q.maxScore : 0 };
    }
    if (q.kind === 'duanju') {
      const yours = normalizeLetters(val);
      const correct = yours === q.acceptedLetters.join('');
      return { auto: true, correct, yours: yours || '', correctAnswer: q.answerDisplay, points: correct ? q.maxScore : 0 };
    }
    const text = String(val == null ? '' : val);
    return { auto: false, correct: null, yours: text, correctAnswer: q.answerDisplay, points: null };
  }

  function computeDiagnosis(results) {
    const wrong = results.filter((r) => r.auto && !r.correct);
    if (wrong.length) {
      const byKnowledge = new Map();
      wrong.forEach((r) => {
        const q = BY_ID.get(r.id);
        const cur = byKnowledge.get(q.knowledge) || { knowledge: q.knowledge, lost: 0, ids: [] };
        cur.lost += q.maxScore - Number(r.points || 0);
        cur.ids.push(r.id);
        byKnowledge.set(q.knowledge, cur);
      });
      const ranked = Array.from(byKnowledge.values()).sort((a, b) => b.lost - a.lost || a.ids[0].localeCompare(b.ids[0]));
      const top = ranked[0];
      const firstQ = BY_ID.get(top.ids[0]);
      return {
        weakestKnowledge: top.knowledge,
        weakestDetail: `自动判分错题/未答 ${wrong.length} 题中失分最高：失 ${fmtScore(top.lost)} 分（${top.ids.map((id) => '第 ' + BY_ID.get(id).n + ' 题').join('、')}）。`,
        nextQuestionId: firstQ.id,
        nextText: `先重做第 ${firstQ.n} 题（${firstQ.sectionName}），并看本题方法卡`,
      };
    }
    const subj = DATA.questions.filter((q) => q.scoringMode === 'self-eval').find((q) => ['partial', 'none'].includes(ratingFor(q.id)));
    if (subj) {
      return {
        weakestKnowledge: subj.sectionName + '（主观题自评未完整）',
        weakestDetail: `自动判分全对；第 ${subj.n} 题（${subj.knowledge}）自评为“${selfLabel(ratingFor(subj.id))}”，按自评继续回看，不伪造成客观错题。`,
        nextQuestionId: subj.id,
        nextText: `回看第 ${subj.n} 题（官方答案/解析 + 自评维度 + 方法卡）`,
      };
    }
    return {
      weakestKnowledge: '本卷未发现薄弱点',
      weakestDetail: '自动判分全对；主观题自评完整或尚未自评。',
      nextQuestionId: null,
      nextText: '自动判分部分已过关；主观题请先对照官方答案/解析完成自评。',
    };
  }

  function resultYourAnswer(r) {
    const t = String(r.yours == null ? '' : r.yours).trim();
    return t || '（未作答）';
  }

  function submitExam(autoSubmitted) {
    stopTimerForSubmit();
    const results = DATA.questions.map((q) => {
      const r = gradeOne(q, state.examDraft.answers[q.id]);
      r.id = q.id;
      r.kind = q.kind;
      r.section = q.section;
      return r;
    });
    const objectiveResults = results.filter((r) => r.auto);
    const objectiveScore = Math.round(objectiveResults.reduce((s, r) => s + Number(r.points || 0), 0) * 10) / 10;
    const wrongIds = objectiveResults.filter((r) => !r.correct).map((r) => r.id);
    const unansweredCount = objectiveResults.filter((r) => !String(r.yours || '').trim()).length;
    const diagnosis = computeDiagnosis(results);
    const attempt = {
      submittedAt: new Date().toISOString(),
      elapsedSeconds: Math.min(DATA.timeLimitSeconds, Number(state.timer.elapsed || 0)),
      autoSubmitted: !!autoSubmitted,
      answers: JSON.parse(JSON.stringify(state.examDraft.answers)),
      results,
      objectiveScore,
      objectiveMax: DATA.objectiveScore,
      wrongIds,
      unansweredCount,
      diagnosis,
    };
    state.attempt = attempt;
    state.errorTypes = {};
    state.reviewTask = null;
    state.selfEval = {};
    state.reflection = { prep: '', errors: '', next: '' };
    state.examDraft = { answers: {} };
    state.timer = { status: 'stopped', startedAt: null, elapsed: Math.min(DATA.timeLimitSeconds, Number(state.timer.elapsed || 0)) };
    saveState();
    switchView('result');
  }

  function methodBlock(q) {
    const m = q.method;
    const tools = m.toolChoices.map((t) => `<li class="${t.correct ? 'tool-right' : 'tool-wrong'}"><b>${t.correct ? '✓ 正解工具' : '× 干扰工具'}：${esc(t.name)}</b> —— ${esc(t.feedback)}</li>`).join('');
    return `
      <details class="method-details">
        <summary>看本题五步方法卡（判据→选工具→怎么想→怎么答→易错）</summary>
        <div class="method-body">
          <p><b>一句话方法：</b>${esc(m.short)} · ${esc(m.toolName)} <span class="draft-tag">draft · ${esc(m.methodLibrary)}</span></p>
          <p><b>① 先看判据：</b></p><ul>${m.firstLook.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p><b>② 选什么工具（四选一）：</b></p><ul>${tools}</ul>
          <p><b>③ 怎么想：</b></p><ol>${m.thinking.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
          <p><b>④ 怎么答：</b>${esc(m.answerForm)}</p>
          <p><b>检查：</b>${esc(m.answerCheck)}</p>
          <p><b>易错：</b></p><ul>${m.pitfalls.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="muted">方法卡状态：draft；${esc((m.review && m.review.notes) || '待教师审定')}</p>
        </div>
      </details>`;
  }

  function renderResult() {
    const attempt = state.attempt;
    if (!attempt) {
      $('result-meta').textContent = '';
      $('score-auto').textContent = '-- / ' + DATA.objectiveScore;
      $('wrong-count').textContent = '--';
      $('subjective-self').textContent = '未自评 12 题';
      $('result-weakest').textContent = '暂无判分记录。';
      $('result-next').textContent = '';
      $('result-detail-list').innerHTML = '';
      $('wrong-list').innerHTML = '';
      return;
    }
    const diagnosis = computeDiagnosis(attempt.results);
    $('result-meta').textContent = `交卷时间：${formatDateTime(attempt.submittedAt)} · 用时 ${formatTime(attempt.elapsedSeconds)} / 150:00${attempt.autoSubmitted ? '（时间到自动交卷）' : ''} · 共 22 题：客观 10 题 / 30 分自动判分，简答 11 题 60 分＋作文 1 题 60 分共 120 分逐条自评`;
    $('score-auto').textContent = `${fmtScore(attempt.objectiveScore)} / ${DATA.objectiveScore}`;
    $('wrong-count').textContent = String(attempt.wrongIds.length);
    updateSubjectiveUI();
    $('result-weakest').textContent = `最该补：${diagnosis.weakestKnowledge} —— ${diagnosis.weakestDetail}`;
    $('result-next').textContent = `今天先做：${diagnosis.nextText}`;
    $('reflect-prep').value = (state.reflection && state.reflection.prep) || '';
    $('reflect-errors').value = (state.reflection && state.reflection.errors) || '';
    $('reflect-next').value = (state.reflection && state.reflection.next) || '';

    const detail = $('result-detail-list');
    detail.innerHTML = '';
    attempt.results.forEach((r) => {
      const q = BY_ID.get(r.id);
      const div = document.createElement('div');
      div.className = 'detail-item';
      div.dataset.qid = q.id;
      let pill;
      if (r.auto) {
        if (r.correct) {
          pill = `<span class="status-pill status-correct">正确 +${fmtScore(r.points)} / ${fmtScore(q.maxScore)} 分</span>`;
        } else if (!String(r.yours || '').trim()) {
          pill = `<span class="status-pill status-wrong">未作答 0 / ${fmtScore(q.maxScore)} 分</span>`;
        } else {
          pill = `<span class="status-pill status-wrong">错误 0 / ${fmtScore(q.maxScore)} 分</span>`;
        }
      } else {
        pill = `<span class="status-pill status-self" id="self-pill-${q.id}">${esc(selfLabel(ratingFor(q.id)))}（自评）</span>`;
      }
      let selfCheck = '';
      if (Array.isArray(q.rubric) && q.rubric.length) {
        const ev = state.selfEval[q.id] || {};
        const arr = Array.isArray(ev.parts) ? ev.parts : [];
        const rows = q.rubric.map((item, idx) => `
          <li><label class="self-part">
            <input type="checkbox" data-self-qid="${esc(q.id)}" data-self-idx="${idx}" ${arr[idx] ? 'checked' : ''}>
            <span><b>${idx + 1}.</b> ${esc(item)}</span>
          </label></li>`).join('');
        selfCheck = `<div class="self-check">
          <p><b>${q.kind === 'essay' ? '作文自评（不自动判分）：' : '简答自评（不自动判分）：'}</b>对照官方答案/解析，勾选你能做到的条目。</p>
          <ul class="self-list">${rows}</ul>
          <p class="self-result" id="self-result-${q.id}">${esc(selfEvalText(q))}</p>
          <p class="muted">${esc(q.rubricSource || '')}</p>
        </div>`;
      }
      div.innerHTML = `
        <div class="detail-head">
          <span class="q-title">第 ${q.n} 题 · ${esc(q.type)} · ${esc(q.scoreText)}</span>
          ${q.kind === 'duanju' ? '<span class="fig-tag">断句 · 客观</span>' : ''}
          ${q.scoringMode === 'self-eval' ? '<span class="fig-tag">主观 · 自评</span>' : ''}
          ${pill}
          <span class="q-meta">${esc(q.sectionName)} · ${esc(q.knowledge)} · ${esc(q.page)}</span>
        </div>
        <p class="your-answer"><b>你的作答：</b><span class="readonly-answer">${esc(resultYourAnswer(r))}</span></p>
        ${selfCheck}
        <details class="solution-details">
          <summary>看官方答案与解析</summary>
          <div class="solution-body">
            <p><b>标准答案：</b>${esc(q.answerDisplay)}</p>
            <div><b>解析（原卷解析版原文）：</b>${renderStem(q.solution)}</div>
          </div>
        </details>
        ${methodBlock(q)}`;
      detail.appendChild(div);
    });

    const wrongList = $('wrong-list');
    wrongList.innerHTML = '';
    if (!attempt.wrongIds.length) {
      wrongList.innerHTML = '<p class="muted">本卷自动判分无错题，无错因归档；主观题自评仅作回看提醒，不进客观回炉队列。</p>';
    } else {
      attempt.wrongIds.forEach((id) => {
        const q = BY_ID.get(id);
        const r = attempt.results.find((x) => x.id === id);
        const item = document.createElement('div');
        item.className = 'wrong-item';
        item.dataset.qid = id;
        const cur = state.errorTypes[id] || '未归因';
        item.innerHTML = `
          <div class="wrong-item-head">
            <b>${esc(id)} · 第 ${q.n} 题 · ${esc(q.sectionName)} · ${esc(q.knowledge)}</b>
            <label>错因：
              <select class="error-type" data-qid="${esc(id)}">
                ${ERROR_TYPES.map((o) => `<option value="${esc(o)}" ${cur === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
              </select>
            </label>
          </div>
          <p class="your-answer">你的作答：<b>${esc(resultYourAnswer(r))}</b> ｜ 标准答案：<b>${esc(q.answerDisplay)}</b></p>`;
        wrongList.appendChild(item);
      });
    }

    const hint = $('review-action-hint');
    const makeBtn = $('btn-make-review');
    if (attempt.wrongIds.length) {
      hint.textContent = `将生成 ${DATA.reviewDueDate} 次日回炉任务（R2_RELEARN），包含本次自动判分错题/未答 ${attempt.wrongIds.length} 题：${attempt.wrongIds.map((id) => '第 ' + BY_ID.get(id).n + ' 题').join('、')}。`;
      makeBtn.disabled = false;
    } else {
      hint.textContent = '本卷自动判分无错题，不生成客观回炉任务。';
      makeBtn.disabled = true;
    }
    syncReviewCreatedUI();
  }

  function syncReviewCreatedUI() {
    const rt = state.reviewTask;
    const created = $('review-created');
    const startBtn = $('btn-start-review-result');
    if (!rt) {
      created.hidden = true;
      created.textContent = '';
      startBtn.hidden = true;
    } else if (rt.status === 'passed') {
      created.hidden = false;
      created.textContent = `回炉已通过：${rt.dueDate} 任务；下次复习 ${rt.nextDue}（+3 天）。`;
      startBtn.hidden = true;
    } else if (rt.status === 'failed') {
      created.hidden = false;
      created.textContent = `${rt.dueDate} 回炉未通过：仍有错题，保持待回炉。`;
      startBtn.hidden = false;
    } else {
      created.hidden = false;
      created.textContent = `已生成 ${rt.dueDate} 回炉任务：${rt.questionIds.length} 题（原因码 ${rt.reasonCode}）。`;
      startBtn.hidden = false;
    }
  }

  function makeReviewTask() {
    const attempt = state.attempt;
    if (!attempt || !attempt.wrongIds.length) return;
    state.reviewTask = {
      id: 'p209-v16-review-' + DATA.reviewDueDate,
      dueDate: DATA.reviewDueDate,
      questionIds: attempt.wrongIds.slice(),
      reasonCode: 'R2_RELEARN',
      source: 'p209-v16-yw-exam',
      status: 'pending',
      createdAt: new Date().toISOString(),
      reviewAttempts: [],
      passedAt: null,
      nextDue: null,
    };
    saveState();
    syncReviewCreatedUI();
  }

  function renderReview() {
    const rt = state.reviewTask;
    if (!rt) return;
    $('review-title').textContent = `${rt.dueDate} 语文回炉 / 次日复测（${rt.reasonCode}）`;
    $('review-meta').textContent = `题目：${rt.questionIds.map((id) => '第 ' + BY_ID.get(id).n + ' 题').join('、')} · 来源：2026 湖北高考语文原卷 · 原因：2026-12-30 自动判分错题/未答 · 状态：${rt.status === 'passed' ? '已通过' : rt.status === 'failed' ? '未通过' : '待回炉'}`;
    const list = $('review-question-list');
    list.innerHTML = '';
    rt.questionIds.forEach((id) => list.appendChild(renderQuestionCard(BY_ID.get(id), reviewDraft, { review: true, withPassage: true })));
    $('review-feedback').hidden = true;
    $('review-feedback').innerHTML = '';
    updateReviewProgress();
  }

  function updateReviewProgress() {
    const rt = state.reviewTask;
    if (!rt) return;
    const n = rt.questionIds.filter((id) => String(reviewDraft.answers[id] == null ? '' : reviewDraft.answers[id]).trim()).length;
    const el = $('review-progress');
    if (el) el.textContent = `回炉已作答 ${n} / ${rt.questionIds.length}`;
  }

  function startReview() {
    if (!state.reviewTask) return;
    reviewDraft = { answers: {} };
    switchView('review');
  }

  function submitReview() {
    const rt = state.reviewTask;
    if (!rt) return;
    const results = rt.questionIds.map((id) => {
      const q = BY_ID.get(id);
      const r = gradeOne(q, reviewDraft.answers[id]);
      r.id = id;
      return r;
    });
    const allCorrect = results.every((r) => r.correct === true);
    rt.reviewAttempts = rt.reviewAttempts || [];
    rt.reviewAttempts.push({ at: new Date().toISOString(), answers: JSON.parse(JSON.stringify(reviewDraft.answers)), results, allCorrect });
    if (allCorrect) {
      rt.status = 'passed';
      rt.passedAt = DATA.baseDate;
      rt.nextDue = DATA.reviewNextDueAfterPass;
    } else {
      rt.status = 'failed';
      rt.nextDue = rt.dueDate;
    }
    saveState();
    const fb = $('review-feedback');
    fb.hidden = false;
    fb.className = 'panel ' + (allCorrect ? 'review-pass' : 'review-fail');
    const detail = results.map((r) => {
      const q = BY_ID.get(r.id);
      return `<li>第 ${q.n} 题 ${esc(q.sectionName)}：${r.correct ? '正确' : '错误'}（你的作答：${esc(r.yours || '未作答')}；标准答案：${esc(q.answerDisplay)}）</li>`;
    }).join('');
    if (allCorrect) {
      fb.innerHTML = `<h3>回炉通过</h3><p>全部 ${results.length} 题正确。已从 R2_RELEARN 转回巩固，下次复习 ${rt.nextDue}（+3 天）。</p><ul>${detail}</ul>`;
    } else {
      fb.innerHTML = `<h3>回炉未通过</h3><p>仍有错题，保持待回炉；建议今日再练，并回看本题方法卡。</p><ul>${detail}</ul>`;
    }
    updateReviewProgress();
  }

  function updateSelfEval(qid) {
    const q = BY_ID.get(qid);
    if (!q || !Array.isArray(q.rubric)) return;
    const checks = Array.from(document.querySelectorAll(`#view-result input[type=checkbox][data-self-qid="${qid}"]`));
    const arr = checks.map((c) => !!c.checked);
    const got = arr.filter(Boolean).length;
    const rating = got === 0 ? 'none' : got === arr.length ? 'full' : 'partial';
    state.selfEval[qid] = { parts: arr, rating };
    if (state.attempt) state.attempt.diagnosis = computeDiagnosis(state.attempt.results);
    saveState();
    const et = $('self-result-' + qid);
    if (et) et.textContent = selfEvalText(q);
    const pill = $('self-pill-' + qid);
    if (pill) pill.textContent = selfLabel(rating) + '（自评）';
    updateSubjectiveUI();
    if (state.attempt) {
      const diagnosis = computeDiagnosis(state.attempt.results);
      $('result-weakest').textContent = `最该补：${diagnosis.weakestKnowledge} —— ${diagnosis.weakestDetail}`;
      $('result-next').textContent = `今天先做：${diagnosis.nextText}`;
    }
  }

  function renderEntry() {
    $('days-left').textContent = String(daysBetween(DATA.baseDate, DATA.examDate));
    $('last-date-tag').textContent = DATA.baseDate;
    const attempt = state.attempt;
    const firstQ = DATA.questions[0];
    if (!attempt) {
      $('weakest-text').textContent = '尚未诊断';
      $('weakest-sub').textContent = `先完成本卷 ${DATA.questionCount} 题整卷，交卷后按自动判分错题/未答的失分给出最弱知识点。`;
      $('today-first-text').textContent = `先做 2026 湖北高考语文真题整卷（${DATA.questionCount} 题）`;
      $('today-first-sub').textContent = `第一题：第 1 题 ${firstQ.knowledge}；进入后限时 ${formatTime(DATA.timeLimitSeconds)} 作答。`;
      $('last-diagnosis').hidden = true;
    } else {
      const diagnosis = computeDiagnosis(attempt.results);
      $('weakest-text').textContent = '最该补：' + diagnosis.weakestKnowledge;
      $('weakest-sub').textContent = diagnosis.weakestDetail;
      $('today-first-text').textContent = diagnosis.nextText;
      $('today-first-sub').textContent = `来自 ${DATA.baseDate} 判分：自动 ${fmtScore(attempt.objectiveScore)}/${DATA.objectiveScore}，错题/未答 ${attempt.wrongIds.length} 题；主观自评：${subjectiveSummary()}。`;
      $('last-diagnosis').hidden = false;
      $('last-diagnosis-text').textContent = `上次判分：自动 ${fmtScore(attempt.objectiveScore)}/${DATA.objectiveScore}，错题/未答 ${attempt.wrongIds.length} 题；主观自评：${subjectiveSummary()}；最该补：${diagnosis.weakestKnowledge}；今日先做：${diagnosis.nextText}`;
    }

    const rt = state.reviewTask;
    const tag = $('review-status-tag');
    const summary = $('review-summary');
    const resultLine = $('review-result-line');
    const startBtn = $('btn-start-review');
    if (!rt) {
      tag.textContent = '暂无任务';
      tag.className = 'tag tag-warn';
      summary.textContent = '还没有回炉任务。做完题交卷后，自动判分错题/未答会在这里生成 2026-12-31 的次日复测入口。';
      resultLine.textContent = '';
      startBtn.hidden = true;
    } else if (rt.status === 'pending') {
      tag.textContent = '待回炉';
      tag.className = 'tag tag-warn';
      summary.textContent = `${rt.dueDate} 语文回炉：${rt.questionIds.length} 题（${rt.questionIds.map((id) => '第 ' + BY_ID.get(id).n + ' 题').join('、')}），原因码 ${rt.reasonCode}。`;
      resultLine.textContent = '由 2026-12-30 自动判分错题/未答生成；主观题自评不进客观回炉队列。';
      startBtn.hidden = false;
    } else if (rt.status === 'passed') {
      tag.textContent = '已通过';
      tag.className = 'tag tag-ok';
      summary.textContent = `${rt.dueDate} 语文回炉已通过：${rt.questionIds.length} 题全部正确；下次复习 ${rt.nextDue}（+3 天）。`;
      resultLine.textContent = '次日复测入口已执行并留下结果。';
      startBtn.hidden = true;
    } else {
      tag.textContent = '仍需回炉';
      tag.className = 'tag tag-bad';
      summary.textContent = `${rt.dueDate} 语文回炉未通过：仍有错题，保持待回炉；建议再练。`;
      resultLine.textContent = '最近一次回炉判分未全部正确。';
      startBtn.hidden = false;
    }

    const hasDraft = Object.keys(state.examDraft.answers || {}).some((k) => String(state.examDraft.answers[k] == null ? '' : state.examDraft.answers[k]).trim() !== '');
    const running = state.timer.status === 'running';
    const cta = $('cta-enter');
    const retake = $('btn-retake');
    if (running) cta.textContent = '继续限时作答（计时中）';
    else if (hasDraft && !attempt) cta.textContent = '继续未交卷作答';
    else if (attempt) cta.textContent = '查看上次判分与回炉';
    else cta.textContent = '进入 22 题整卷（2026 湖北高考语文真题）';
    retake.hidden = !((attempt || hasDraft) && !running);
  }

  function collectDuanju(scope, qid) {
    const checks = Array.from(document.querySelectorAll(`${scope} input[type=checkbox][data-kind="duanju"][data-qid="${qid}"]:checked`));
    return checks.map((c) => c.value).sort().join('');
  }

  function bindEvents() {
    $('cta-enter').addEventListener('click', () => {
      if (state.timer.status === 'running') {
        switchView('exam');
        startTimerLoop();
        updateTimerUI();
        return;
      }
      const hasDraft = Object.keys(state.examDraft.answers || {}).some((k) => String(state.examDraft.answers[k] == null ? '' : state.examDraft.answers[k]).trim() !== '');
      if (state.attempt && !hasDraft) { switchView('result'); return; }
      switchView('exam');
    });
    $('btn-retake').addEventListener('click', () => {
      stopTimerLoop();
      state = defaultState();
      saveState();
      switchView('exam');
    });
    $('btn-start').addEventListener('click', startTimer);
    $('btn-submit').addEventListener('click', () => submitExam(false));
    $('btn-cancel-exam').addEventListener('click', () => { saveState(); switchView('entry'); });
    $('btn-back-entry-result').addEventListener('click', () => switchView('entry'));
    $('btn-open-last').addEventListener('click', () => switchView('result'));
    $('btn-make-review').addEventListener('click', makeReviewTask);
    $('btn-start-review').addEventListener('click', startReview);
    $('btn-start-review-result').addEventListener('click', startReview);
    $('btn-submit-review').addEventListener('click', submitReview);
    $('btn-back-entry-review').addEventListener('click', () => switchView('entry'));

    $('view-exam').addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches && t.matches('#view-exam input[type=radio][data-qid]')) {
        state.examDraft.answers[t.dataset.qid] = t.value;
        saveState();
        updateExamProgress();
      } else if (t.matches && t.matches('#view-exam input[type=checkbox][data-kind="duanju"][data-qid]')) {
        state.examDraft.answers[t.dataset.qid] = collectDuanju('#view-exam', t.dataset.qid);
        saveState();
        updateExamProgress();
      }
    });
    $('view-exam').addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches && t.matches('#view-exam [data-qid][data-kind="short"], #view-exam [data-qid][data-kind="essay"]')) {
        state.examDraft.answers[t.dataset.qid] = t.value;
        saveState();
        updateExamProgress();
      }
    });
    $('view-result').addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches && t.matches('#view-result input[type=checkbox][data-self-qid]')) {
        updateSelfEval(t.dataset.selfQid);
      } else if (t.matches && t.matches('#view-result select.error-type')) {
        state.errorTypes[t.dataset.qid] = t.value;
        saveState();
      }
    });
    $('view-result').addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches && t.matches('#view-result #reflect-prep, #view-result #reflect-errors, #view-result #reflect-next')) {
        state.reflection = state.reflection || { prep: '', errors: '', next: '' };
        if (t.id === 'reflect-prep') state.reflection.prep = t.value;
        if (t.id === 'reflect-errors') state.reflection.errors = t.value;
        if (t.id === 'reflect-next') state.reflection.next = t.value;
        saveState();
      }
    });
    $('view-review').addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches && t.matches('#view-review input[type=radio][data-qid]')) {
        reviewDraft.answers[t.dataset.qid] = t.value;
        updateReviewProgress();
      } else if (t.matches && t.matches('#view-review input[type=checkbox][data-kind="duanju"][data-qid]')) {
        reviewDraft.answers[t.dataset.qid] = collectDuanju('#view-review', t.dataset.qid);
        updateReviewProgress();
      }
    });
  }

  function boot() {
    bindEvents();
    if (state.timer.status === 'running' && !state.attempt) {
      switchView('exam');
      startTimerLoop();
      updateTimerUI();
    } else {
      switchView('entry');
    }
  }

  window.__v16 = {
    state: () => state,
    storageKey: STORAGE_KEY,
    data: DATA,
  };

  boot();
})();
