(function () {
  'use strict';

  const DATA = window.__P209_DATA__;
  const STORAGE_KEY = 'p209-v8-full-exam-state-v1';
  const BY_ID = new Map(DATA.questions.map((q) => [q.id, q]));

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function addDays(dateStr, days) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  }
  function daysBetween(a, b) {
    const [ay, am, ad] = a.split('-').map(Number);
    const [by, bm, bd] = b.split('-').map(Number);
    return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
  }
  function fillNorm(s) {
    return String(s == null ? '' : s).trim()
      .replace(/^\$+|\$+$/g, '')
      .replace(/\\left|\\right/g, '')
      .replace(/\\dfrac|\\tfrac/g, '\\frac')
      .replace(/√/g, '\\sqrt')
      .replace(/÷/g, '/')
      .replace(/[{}\s]/g, '')
      .toLowerCase();
  }
  function sortLetters(s) {
    return Array.from(String(s || '').replace(/[^A-Za-z]/g, '').toUpperCase()).sort().join('');
  }

  function defaultState() {
    return {
      version: 1,
      baseDate: DATA.baseDate,
      attempt: null,
      errorTypes: {},
      reviewTask: null
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const obj = JSON.parse(raw);
      if (!obj || obj.version !== 1) return defaultState();
      return Object.assign(defaultState(), obj);
    } catch (e) {
      return defaultState();
    }
  }
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadState();
  let currentView = 'entry';
  let examDraft = { answers: {}, selfRating: '' };
  let reviewDraft = { answers: {} };
  let timer = { startedAt: null, elapsed: 0, status: 'idle', interval: null };

  function typeset(el) {
    if (!window.MathJax || !window.MathJax.typesetPromise) {
      setTimeout(() => typeset(el), 250);
      return;
    }
    window.MathJax.typesetPromise([el || document.body]).catch(() => {});
  }

  function switchView(name) {
    currentView = name;
    ['entry', 'exam', 'result', 'review'].forEach((v) => {
      const el = $('view-' + v);
      if (el) el.hidden = v !== name;
    });
    document.body.dataset.view = name;
    if (name === 'entry') renderEntry();
    if (name === 'result') renderResult();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function selfLabel(rating) {
    if (rating === 'full') return '完整（自评）';
    if (rating === 'partial') return '部分会（自评）';
    if (rating === 'none') return '不会（自评）';
    return '未自评';
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return mm + ':' + ss;
  }

  function questionMeta(q) {
    return `第 ${q.n} 题 · ${q.type} · ${q.scoreText} · 原卷 ${q.page} · ${q.knowledge}`;
  }

  function renderQuestionCard(q, draft, options) {
    options = options || {};
    const isReview = !!options.review;
    const prefix = isReview ? 'review' : 'exam';
    const card = document.createElement('article');
    card.className = 'question';
    card.dataset.qid = q.id;
    if (options.resultClass) card.classList.add(options.resultClass);

    let body = '';
    if (q.kind === 'choice') {
      const cur = draft.answers[q.id] || '';
      body = '<div class="options">' + q.options.map((o) => `
        <label class="option">
          <input type="radio" name="${prefix}_${q.id}" data-qid="${esc(q.id)}" data-kind="single" value="${esc(o.key)}" ${cur === o.key ? 'checked' : ''}>
          <span class="opt-key">${esc(o.key)}</span><span class="opt-text">${esc(o.text)}</span>
        </label>`).join('') + '</div>';
    } else if (q.kind === 'multi') {
      const cur = sortLetters(draft.answers[q.id] || '');
      body = '<div class="options">' + q.options.map((o) => `
        <label class="option">
          <input type="checkbox" name="${prefix}_${q.id}" data-qid="${esc(q.id)}" data-kind="multi" value="${esc(o.key)}" ${cur.includes(o.key) ? 'checked' : ''}>
          <span class="opt-key">${esc(o.key)}</span><span class="opt-text">${esc(o.text)}</span>
        </label>`).join('') + '</div><p class="muted">多选题：全部选对得满分；只选对部分且无错选按项给部分分（3 个正确项选 1 得 2、选 2 得 4；2 个正确项选 1 得 3）；有错选得 0 分。具体以本省当年评分细则为准。</p>';
    } else if (q.kind === 'fill') {
      const cur = draft.answers[q.id] || '';
      body = `<input class="fill-input" type="text" data-qid="${esc(q.id)}" data-kind="fill" value="${esc(cur)}" autocomplete="off" placeholder="输入最简结果，例如：√66/6 或 \\frac{\\sqrt{66}}{6}">`;
    } else if (q.kind === 'subjective') {
      const cur = (draft.answers[q.id] && draft.answers[q.id].text) || '';
      const rating = (draft.answers[q.id] && draft.answers[q.id].selfRating) || draft.selfRating || '';
      body = `<textarea class="subj-input" data-qid="${esc(q.id)}" data-kind="subjective" placeholder="写出你的答案要点（本原型不自动判分，提交后对照官方解析自评）">${esc(cur)}</textarea>
        <div class="self-eval" role="radiogroup" aria-label="主观题自评">
          <label><input type="radio" name="${prefix}_self_${q.id}" data-self-qid="${esc(q.id)}" value="full" ${rating === 'full' ? 'checked' : ''}> 各问都会（完整）</label>
          <label><input type="radio" name="${prefix}_self_${q.id}" data-self-qid="${esc(q.id)}" value="partial" ${rating === 'partial' ? 'checked' : ''}> 部分会</label>
          <label><input type="radio" name="${prefix}_self_${q.id}" data-self-qid="${esc(q.id)}" value="none" ${rating === 'none' ? 'checked' : ''}> 都不会</label>
        </div>
        <p class="muted">${esc(q.selfEvalNote || '')}</p>`;
    }

    const readonly = isReview ? '' : '';
    card.innerHTML = `
      <div class="q-head">
        <span class="q-title">第 ${q.n} 题 · ${esc(q.type)} · ${esc(q.scoreText)}</span>
        <span class="q-meta">${esc(q.knowledge)} · ${esc(q.page)} · ${esc(q.sourceTitle)}</span>
      </div>
      <div class="q-stem">${esc(q.stem)}</div>
      ${body}${readonly}`;
    return card;
  }

  function renderEntry() {
    const daysLeft = daysBetween(DATA.baseDate, DATA.examDate);
    $('days-left').textContent = String(daysLeft);

    const attempt = state.attempt;
    if (!attempt) {
      $('weakest-text').textContent = '尚未诊断';
      $('weakest-sub').textContent = `先完成本组 ${DATA.questionCount} 题，交卷后按客观未全对失分自动给出最弱知识点。`;
      $('today-first-text').textContent = `先做 2026 湖北高考数学真题整卷（${DATA.questionCount} 题）`;
      $('today-first-sub').textContent = `第一题：第 1 题 统计（中位数）；进入后限时 ${formatTime(DATA.timeLimitSeconds)} 作答。`;
      $('last-diagnosis').hidden = true;
    } else {
      $('weakest-text').textContent = '最该补：' + attempt.diagnosis.weakestKnowledge;
      $('weakest-sub').textContent = attempt.diagnosis.weakestDetail;
      $('today-first-text').textContent = attempt.diagnosis.nextText;
      $('today-first-sub').textContent = `来自 ${DATA.baseDate} 判分：客观 ${attempt.objectiveScore}/${DATA.objectiveScore}，未全对 ${attempt.wrongIds.length} 题。`;
      $('last-diagnosis').hidden = false;
      $('last-diagnosis-text').textContent = `上次判分：客观 ${attempt.objectiveScore}/${DATA.objectiveScore}，未全对 ${attempt.wrongIds.length} 题；最该补：${attempt.diagnosis.weakestKnowledge}；今日先做：${attempt.diagnosis.nextText}`;
    }

    const rt = state.reviewTask;
    const tag = $('review-status-tag');
    const summary = $('review-summary');
    const resultLine = $('review-result-line');
    const startBtn = $('btn-start-review');
    tag.className = 'tag tag-warn';
    if (!rt) {
      tag.textContent = '暂无任务';
      tag.classList.remove('tag-ok', 'tag-bad');
      summary.textContent = '还没有回炉任务。做完题交卷后，做错的客观题会在这里生成 2026-12-31 的次日复测入口。';
      resultLine.textContent = '';
      startBtn.hidden = true;
    } else if (rt.status === 'pending') {
      tag.textContent = '待回炉';
      tag.className = 'tag tag-warn';
      summary.textContent = `${rt.dueDate} 数学回炉：${rt.questionIds.length} 题（${rt.questionIds.map((id) => BY_ID.get(id).knowledge).join('、')}），原因码 ${rt.reasonCode}。`;
      resultLine.textContent = '由 2026-12-30 客观未全对题生成；主观题自评不进客观回炉队列。';
      startBtn.hidden = false;
    } else if (rt.status === 'passed') {
      tag.textContent = '已通过';
      tag.className = 'tag tag-ok';
      summary.textContent = `${rt.dueDate} 数学回炉已通过：${rt.questionIds.length} 题全部正确；下次复习 ${rt.nextDue}（+3 天）。`;
      resultLine.textContent = '次日复测入口已执行并留下结果。';
      startBtn.hidden = true;
    } else {
      tag.textContent = '仍需回炉';
      tag.className = 'tag tag-bad';
      summary.textContent = `${rt.dueDate} 数学回炉未通过：仍有未全对题，保持待回炉；建议再练。`;
      resultLine.textContent = '最近一次回炉判分未全部正确。';
      startBtn.hidden = false;
    }
  }

  function renderExam() {
    const list = $('question-list');
    list.innerHTML = '';
    DATA.questions.forEach((q) => list.appendChild(renderQuestionCard(q, examDraft)));
    updateExamProgress();
    updateTimerUI();
    typeset(list);
  }

  function answeredCount() {
    let n = 0;
    DATA.questions.forEach((q) => {
      if (q.kind === 'subjective') {
        const a = examDraft.answers[q.id];
        if (a && String(a.text || '').trim() && a.selfRating) n++;
      } else {
        const a = examDraft.answers[q.id];
        if (Array.isArray(a) ? a.length : String(a || '').trim()) n++;
      }
    });
    return n;
  }
  function updateExamProgress() {
    const el = $('answer-progress');
    if (el) el.textContent = `已作答 ${answeredCount()} / ${DATA.questions.length}`;
  }

  function updateTimerUI() {
    const timerEl = $('exam-timer');
    const stateEl = $('timer-state');
    const btn = $('btn-start');
    if (timer.status === 'running') {
      const elapsed = Math.floor((Date.now() - timer.startedAt) / 1000);
      timer.elapsed = elapsed;
      const remain = Math.max(0, DATA.timeLimitSeconds - elapsed);
      timerEl.textContent = formatTime(remain);
      stateEl.textContent = '计时中';
      stateEl.className = 'tag tag-ok';
      btn.disabled = true;
      btn.textContent = '计时中…';
    } else if (timer.status === 'timeup') {
      timerEl.textContent = '00:00';
      stateEl.textContent = '时间到';
      stateEl.className = 'tag tag-bad';
      btn.disabled = true;
      btn.textContent = '已自动交卷';
    } else {
      timerEl.textContent = formatTime(DATA.timeLimitSeconds - timer.elapsed);
      stateEl.textContent = timer.status === 'stopped' ? '已交卷' : '未开始';
      stateEl.className = 'tag';
    }
  }

  function startTimer() {
    if (timer.status === 'running' || timer.status === 'timeup') return;
    timer.status = 'running';
    timer.startedAt = Date.now() - timer.elapsed * 1000;
    if (timer.interval) clearInterval(timer.interval);
    timer.interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - timer.startedAt) / 1000);
      if (elapsed >= DATA.timeLimitSeconds) {
        timer.elapsed = DATA.timeLimitSeconds;
        timer.status = 'timeup';
        clearInterval(timer.interval);
        timer.interval = null;
        updateTimerUI();
        if (currentView === 'exam') submitExam(true);
      } else {
        updateTimerUI();
      }
    }, 250);
    updateTimerUI();
  }
  function stopTimer() {
    if (timer.interval) clearInterval(timer.interval);
    timer.interval = null;
    if (timer.status === 'running') {
      timer.elapsed = Math.min(DATA.timeLimitSeconds, Math.floor((Date.now() - timer.startedAt) / 1000));
      timer.status = 'stopped';
    }
    updateTimerUI();
  }

  function gradeOne(q, ans) {
    if (q.kind === 'choice') {
      const yours = ans || '';
      return { auto: true, correct: yours === q.answer, yours, correctAnswer: q.answer, points: yours === q.answer ? q.maxScore : 0 };
    }
    if (q.kind === 'multi') {
      const yours = sortLetters(ans || '');
      const expected = sortLetters(q.answer);
      const picked = yours.split('').filter(Boolean);
      const exp = expected.split('');
      const correct = yours === expected;
      const hasWrong = picked.some((x) => !exp.includes(x));
      let points = 0;
      let partial = false;
      if (correct) {
        points = q.maxScore;
      } else if (picked.length && !hasWrong) {
        points = Math.round(q.maxScore * picked.length / exp.length);
        partial = points > 0 && points < q.maxScore;
      }
      return { auto: true, correct, partial, yours, correctAnswer: q.answer, points };
    }
    if (q.kind === 'fill') {
      const yours = String(ans || '').trim();
      const accepted = (q.acceptedAnswers || [q.answer]).map(fillNorm);
      const correct = !!yours && accepted.includes(fillNorm(yours));
      return { auto: true, correct, yours, correctAnswer: q.answer, points: correct ? q.maxScore : 0 };
    }
    const a = ans && typeof ans === 'object' ? ans : { text: String(ans || ''), selfRating: '' };
    return {
      auto: false,
      correct: null,
      yours: a.text || '',
      correctAnswer: q.answer,
      points: null,
      selfRating: a.selfRating || '',
      selfLabel: selfLabel(a.selfRating || '')
    };
  }

  function computeDiagnosis(results) {
    const wrong = results.filter((r) => r.auto && !r.correct);
    if (wrong.length) {
      const byKnowledge = new Map();
      wrong.forEach((r) => {
        const q = BY_ID.get(r.id);
        const cur = byKnowledge.get(q.knowledge) || { knowledge: q.knowledge, lost: 0, ids: [] };
        cur.lost += q.maxScore - r.points;
        cur.ids.push(r.id);
        byKnowledge.set(q.knowledge, cur);
      });
      const ranked = Array.from(byKnowledge.values()).sort((a, b) => b.lost - a.lost || a.ids[0].localeCompare(b.ids[0]));
      const top = ranked[0];
      const firstQ = BY_ID.get(top.ids[0]);
      return {
        weakestKnowledge: top.knowledge,
        weakestDetail: `客观未全对 ${wrong.length} 题中失分最高：失 ${top.lost} 分（${top.ids.join('、')}）。`,
        nextQuestionId: firstQ.id,
        nextText: `先重做 ${firstQ.id} ${firstQ.knowledge}（第 ${firstQ.n} 题，${firstQ.scoreText}）`
      };
    }
    const subj = results.find((r) => !r.auto && r.selfRating && r.selfRating !== 'full');
    if (subj) {
      const q = BY_ID.get(subj.id);
      return {
        weakestKnowledge: q.knowledge + '（主观自评未完整）',
        weakestDetail: `客观题全对；主观题自评为「${subj.selfLabel}」，按自评继续回看，不伪造成客观错题。`,
        nextQuestionId: q.id,
        nextText: `回看 ${q.id} ${q.knowledge}（官方解析 + 自评细则）`
      };
    }
    return {
      weakestKnowledge: '本组未发现薄弱点',
      weakestDetail: '客观题全对；主观题自评完整。可进入下一组或按计划回炉。',
      nextQuestionId: null,
      nextText: '本组已过关；等待下一次诊断或回炉。'
    };
  }

  function submitExam(autoSubmitted) {
    stopTimer();
    const results = DATA.questions.map((q) => {
      const r = gradeOne(q, examDraft.answers[q.id]);
      r.id = q.id;
      r.kind = q.kind;
      return r;
    });
    const objectiveResults = results.filter((r) => r.auto);
    const objectiveScore = objectiveResults.reduce((s, r) => s + r.points, 0);
    const wrongIds = objectiveResults.filter((r) => !r.correct).map((r) => r.id);
    const partialIds = objectiveResults.filter((r) => r.partial).map((r) => r.id);
    const subjResults = results.filter((r) => !r.auto);
    const ratingFull = subjResults.filter((r) => r.selfRating === 'full').length;
    const ratingPartial = subjResults.filter((r) => r.selfRating === 'partial').length;
    const ratingNone = subjResults.filter((r) => r.selfRating === 'none').length;
    const ratingUnrated = subjResults.filter((r) => !r.selfRating).length;
    const subjectiveSelfParts = [];
    if (ratingFull) subjectiveSelfParts.push('完整 ' + ratingFull);
    if (ratingPartial) subjectiveSelfParts.push('部分会 ' + ratingPartial);
    if (ratingNone) subjectiveSelfParts.push('不会 ' + ratingNone);
    if (ratingUnrated) subjectiveSelfParts.push('未自评 ' + ratingUnrated);
    const subjectiveSelf = subjectiveSelfParts.length ? subjectiveSelfParts.join(' · ') : '未自评';
    const diagnosis = computeDiagnosis(results);
    const attempt = {
      submittedAt: new Date().toISOString(),
      elapsedSeconds: timer.elapsed,
      autoSubmitted: !!autoSubmitted,
      answers: JSON.parse(JSON.stringify(examDraft.answers)),
      results,
      objectiveScore,
      objectiveMax: DATA.objectiveScore,
      wrongIds,
      partialIds,
      subjectiveSelf,
      diagnosis
    };
    state.attempt = attempt;
    state.errorTypes = {};
    state.reviewTask = null;
    saveState();
    renderResult();
    switchView('result');
  }

  function resultYourAnswer(r) {
    if (!r.auto) {
      return r.yours ? r.yours : '（未填写作答）';
    }
    if (r.kind === 'multi') return r.yours ? r.yours : '（未选）';
    return r.yours ? r.yours : '（未作答）';
  }

  function renderResult() {
    const attempt = state.attempt;
    if (!attempt) {
      $('score-auto').textContent = '-- / ' + DATA.objectiveScore;
      $('wrong-count').textContent = '--';
      $('subjective-self').textContent = '未自评';
      $('result-weakest').textContent = '暂无判分记录。';
      $('result-next').textContent = '';
      $('result-detail-list').innerHTML = '';
      $('wrong-list').innerHTML = '';
      return;
    }
    $('score-auto').textContent = `${attempt.objectiveScore} / ${DATA.objectiveScore}`;
    $('wrong-count').textContent = String(attempt.wrongIds.length);
    $('subjective-self').textContent = attempt.subjectiveSelf || '未自评';
    $('result-weakest').textContent = `最该补：${attempt.diagnosis.weakestKnowledge} —— ${attempt.diagnosis.weakestDetail}`;
    $('result-next').textContent = `今天先做：${attempt.diagnosis.nextText}`;

    const detail = $('result-detail-list');
    detail.innerHTML = '';
    attempt.results.forEach((r) => {
      const q = BY_ID.get(r.id);
      const div = document.createElement('div');
      div.className = 'detail-item';
      div.dataset.qid = q.id;
      let pill;
      if (r.auto) {
        pill = r.correct
          ? `<span class="status-pill status-correct">正确 +${r.points} 分</span>`
          : r.partial
            ? `<span class="status-pill status-partial">部分正确 +${r.points} / ${q.maxScore} 分</span>`
            : `<span class="status-pill status-wrong">错误 0 / ${q.maxScore} 分</span>`;
      } else {
        pill = `<span class="status-pill status-self">${esc(r.selfLabel)} · 不自动判分</span>`;
      }
      const rubric = q.rubric ? `<p><b>自评细则（据官方答案整理）：</b></p><ul>${q.rubric.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
      div.innerHTML = `
        <div class="detail-head">
          <span class="q-title">第 ${q.n} 题 · ${esc(q.type)} · ${esc(q.scoreText)}</span>
          ${pill}
          <span class="q-meta">${esc(q.knowledge)} · ${esc(q.page)}</span>
        </div>
        <p class="your-answer"><b>你的作答：</b><span class="readonly-answer">${esc(resultYourAnswer(r))}</span></p>
        <details>
          <summary>看官方答案与解析</summary>
          <div class="solution-body">
            <p><b>答案：</b>${esc(q.answer)}</p>
            <p><b>解析（原卷解析版原文）：</b>${esc(q.solution)}</p>
            ${rubric}
          </div>
        </details>`;
      detail.appendChild(div);
    });

    const wrongList = $('wrong-list');
    wrongList.innerHTML = '';
    if (!attempt.wrongIds.length) {
      wrongList.innerHTML = '<p class="muted">本组客观题无未全对题，无错因归档；主观题自评仅作回看提醒，不进客观回炉队列。</p>';
    } else {
      attempt.wrongIds.forEach((id) => {
        const q = BY_ID.get(id);
        const r = attempt.results.find((x) => x.id === id);
        const item = document.createElement('div');
        item.className = 'wrong-item';
        item.dataset.qid = id;
        const cur = state.errorTypes[id] || '未归因';
        const options = ['未归因', '概念不清', '计算失误', '审题偏差', '方法不会', '漏选（部分得分）', '未作答'];
        item.innerHTML = `
          <div class="wrong-item-head">
            <b>${esc(id)} · 第 ${q.n} 题 · ${esc(q.knowledge)}</b>
            <label>错因：
              <select class="error-type" data-qid="${esc(id)}">
                ${options.map((o) => `<option value="${esc(o)}" ${cur === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}
              </select>
            </label>
          </div>
          <p class="your-answer">你的作答：<b>${esc(resultYourAnswer(r))}</b> ｜ 标准答案：<b>${esc(q.answer)}</b></p>`;
        wrongList.appendChild(item);
      });
    }

    const hint = $('review-action-hint');
    const makeBtn = $('btn-make-review');
    if (attempt.wrongIds.length) {
      hint.textContent = `将生成 ${DATA.reviewDueDate} 次日回炉任务（R2_RELEARN），包含本次客观未全对 ${attempt.wrongIds.length} 题（含部分得分）：${attempt.wrongIds.join('、')}。`;
      makeBtn.disabled = false;
    } else {
      hint.textContent = '本组无客观未全对题，不生成客观回炉任务。';
      makeBtn.disabled = true;
    }
    syncReviewCreatedUI();
    typeset($('view-result'));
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
      created.textContent = `${rt.dueDate} 回炉未通过：仍有未全对题，保持待回炉。`;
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
      id: 'p209-v8-review-' + DATA.reviewDueDate,
      dueDate: DATA.reviewDueDate,
      questionIds: attempt.wrongIds.slice(),
      reasonCode: 'R2_RELEARN',
      source: 'p209-v8-exam',
      status: 'pending',
      createdAt: new Date().toISOString(),
      reviewAttempts: [],
      passedAt: null,
      nextDue: null
    };
    saveState();
    syncReviewCreatedUI();
  }

  function renderReview() {
    const rt = state.reviewTask;
    if (!rt) return;
    $('review-title').textContent = `${rt.dueDate} 数学回炉 / 次日复测（${rt.reasonCode}）`;
    $('review-meta').textContent = `题目：${rt.questionIds.join('、')} · 来源：2026 湖北高考数学原卷 · 原因：2026-12-30 客观未全对 · 状态：${rt.status === 'passed' ? '已通过' : rt.status === 'failed' ? '未通过' : '待回炉'}`;
    const list = $('review-question-list');
    list.innerHTML = '';
    rt.questionIds.forEach((id) => list.appendChild(renderQuestionCard(BY_ID.get(id), reviewDraft, { review: true })));
    $('review-feedback').hidden = true;
    $('review-feedback').innerHTML = '';
    updateReviewProgress();
    typeset(list);
  }

  function updateReviewProgress() {
    const rt = state.reviewTask;
    if (!rt) return;
    const n = rt.questionIds.filter((id) => {
      const a = reviewDraft.answers[id];
      return Array.isArray(a) ? a.length > 0 : String(a || '').trim().length > 0;
    }).length;
    $('review-progress').textContent = `回炉已作答 ${n} / ${rt.questionIds.length}`;
  }

  function startReview() {
    if (!state.reviewTask) return;
    reviewDraft = { answers: {} };
    renderReview();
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
    const allCorrect = results.every((r) => r.correct);
    rt.reviewAttempts = rt.reviewAttempts || [];
    rt.reviewAttempts.push({
      at: new Date().toISOString(),
      answers: JSON.parse(JSON.stringify(reviewDraft.answers)),
      results,
      allCorrect
    });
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
      return `<li>${esc(r.id)} ${esc(q.knowledge)}：${r.correct ? '正确' : r.partial ? `部分正确 +${r.points}/${q.maxScore}` : '错误'}（你的作答：${esc(r.yours || '未作答')}；标准答案：${esc(q.answer)}）</li>`;
    }).join('');
    if (allCorrect) {
      fb.innerHTML = `<h3>回炉通过</h3><p>全部 ${results.length} 题正确。已从 R2_RELEARN 转回巩固，下次复习 ${rt.nextDue}（+3 天）。</p><ul>${detail}</ul>`;
    } else {
      fb.innerHTML = `<h3>回炉未通过</h3><p>仍有未全对题（部分正确也不通过），保持待回炉；建议今日再练。</p><ul>${detail}</ul>`;
    }
    typeset(fb);
    updateReviewProgress();
  }

  function onOptionChange(e) {
    const t = e.target;
    if (t.matches && t.matches('#view-exam input[type=radio][data-qid]')) {
      examDraft.answers[t.dataset.qid] = t.value;
      updateExamProgress();
    } else if (t.matches && t.matches('#view-exam input[type=checkbox][data-qid]')) {
      const qid = t.dataset.qid;
      const selected = Array.from(document.querySelectorAll(`#view-exam input[type=checkbox][data-qid="${qid}"]:checked`)).map((x) => x.value);
      examDraft.answers[qid] = selected.sort().join('');
      updateExamProgress();
    } else if (t.matches && t.matches('#view-exam input[type=radio][data-self-qid]')) {
      const qid = t.dataset.selfQid;
      const cur = examDraft.answers[qid] || { text: '', selfRating: '' };
      cur.selfRating = t.value;
      examDraft.answers[qid] = cur;
      updateExamProgress();
    } else if (t.matches && t.matches('select.error-type')) {
      state.errorTypes[t.dataset.qid] = t.value;
      saveState();
    } else if (t.matches && t.matches('#view-review input[type=radio][data-qid]')) {
      reviewDraft.answers[t.dataset.qid] = t.value;
      updateReviewProgress();
    } else if (t.matches && t.matches('#view-review input[type=checkbox][data-qid]')) {
      const qid = t.dataset.qid;
      const selected = Array.from(document.querySelectorAll(`#view-review input[type=checkbox][data-qid="${qid}"]:checked`)).map((x) => x.value);
      reviewDraft.answers[qid] = selected.sort().join('');
      updateReviewProgress();
    }
  }

  function onInput(e) {
    const t = e.target;
    if (t.matches && t.matches('#view-exam input.fill-input[data-qid]')) {
      examDraft.answers[t.dataset.qid] = t.value;
      updateExamProgress();
    } else if (t.matches && t.matches('#view-exam textarea[data-kind="subjective"]')) {
      const qid = t.dataset.qid;
      const cur = examDraft.answers[qid] || { text: '', selfRating: '' };
      cur.text = t.value;
      examDraft.answers[qid] = cur;
      updateExamProgress();
    } else if (t.matches && t.matches('#view-review input.fill-input[data-qid]')) {
      reviewDraft.answers[t.dataset.qid] = t.value;
      updateReviewProgress();
    }
  }

  function bindEvents() {
    $('cta-enter').addEventListener('click', () => {
      if (!timer.startedAt && timer.status === 'idle') examDraft = { answers: {}, selfRating: '' };
      renderExam();
      switchView('exam');
    });
    $('btn-start').addEventListener('click', startTimer);
    $('btn-submit').addEventListener('click', () => submitExam(false));
    $('btn-cancel-exam').addEventListener('click', () => { stopTimer(); switchView('entry'); });
    $('btn-back-entry-result').addEventListener('click', () => switchView('entry'));
    $('btn-open-last').addEventListener('click', () => { renderResult(); switchView('result'); });
    $('btn-make-review').addEventListener('click', makeReviewTask);
    $('btn-start-review').addEventListener('click', startReview);
    $('btn-start-review-result').addEventListener('click', startReview);
    $('btn-submit-review').addEventListener('click', submitReview);
    $('btn-back-entry-review').addEventListener('click', () => switchView('entry'));
    $('view-exam').addEventListener('change', onOptionChange);
    $('view-exam').addEventListener('input', onInput);
    $('view-result').addEventListener('change', onOptionChange);
    $('view-review').addEventListener('change', onOptionChange);
    $('view-review').addEventListener('input', onInput);
  }

  function boot() {
    bindEvents();
    renderEntry();
    switchView('entry');
    runSelftestIfNeeded();
  }

  async function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  function assert(cond, msg, fails) { if (!cond) fails.push(msg); return !!cond; }

  async function runSelftestStart() {
    const fails = [];
    const steps = [];
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState();
    examDraft = { answers: {}, selfRating: '' };
    renderEntry();
    switchView('entry');
    steps.push({ step: 'entry', daysLeft: $('days-left').textContent, weakest: $('weakest-text').textContent, first: $('today-first-text').textContent });
    assert($('days-left').textContent === '26', '入口倒计时应为 26 天', fails);
    assert($('weakest-text').textContent.includes('尚未诊断'), '首次入口应诚实显示尚未诊断', fails);
    assert($('today-first-text').textContent.includes('2026 湖北高考'), '首次入口应显示今天先做题组', fails);

    $('cta-enter').click();
    assert(document.body.dataset.view === 'exam', '点击 CTA 后应进入作答视图', fails);
    $('btn-start').click();
    await wait(1100);
    const timerText = $('exam-timer').textContent;
    const timerState = $('timer-state').textContent;
    steps.push({ step: 'exam', timerText, timerState, progress: $('answer-progress').textContent });
    assert(timerState === '计时中', '开始后计时应为进行中', fails);
    assert(timerText !== '30:00', '计时 1 秒后倒计时文本应减少', fails);

    const answers = {
      'GK2026-SX-01': 'B',
      'GK2026-SX-02': 'A',
      'GK2026-SX-03': 'A',
      'GK2026-SX-04': 'D',
      'GK2026-SX-05': 'D',
      'GK2026-SX-06': 'B'
    };
    Object.entries(answers).forEach(([qid, key]) => {
      const el = document.querySelector(`#view-exam input[type=radio][data-qid="${qid}"][value="${key}"]`);
      if (el) el.click(); else fails.push('找不到单选控件：' + qid + ' ' + key);
    });
    ['A', 'C', 'D'].forEach((key) => {
      const el = document.querySelector(`#view-exam input[type=checkbox][data-qid="GK2026-SX-09"][value="${key}"]`);
      if (el) el.click(); else fails.push('找不到多选控件：' + key);
    });
    const fillEl = document.querySelector('#view-exam input.fill-input[data-qid="GK2026-SX-12"]');
    fillEl.value = '√66/6';
    fillEl.dispatchEvent(new Event('input', { bubbles: true }));
    const subjEl = document.querySelector('#view-exam textarea[data-kind="subjective"][data-qid="GK2026-SX-17"]');
    subjEl.value = '第(1)问分布列；第(2)问写出 P(X>k)=(1-p)^k 并做条件概率证明。';
    subjEl.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#view-exam input[type=radio][data-self-qid="GK2026-SX-17"][value="partial"]').click();
    steps.push({ step: 'answered', progress: $('answer-progress').textContent });
    assert($('answer-progress').textContent === '已作答 9 / 9', '应统计已作答 9 / 9', fails);

    $('btn-submit').click();
    await wait(120);
    steps.push({ step: 'result', view: document.body.dataset.view, score: $('score-auto').textContent, wrong: $('wrong-count').textContent, subjective: $('subjective-self').textContent });
    assert(document.body.dataset.view === 'result', '提交后应进入结果视图', fails);
    assert($('score-auto').textContent === '36 / 41', '客观自动得分应为 36 / 41', fails);
    assert($('wrong-count').textContent === '1', '客观错题数应为 1', fails);
    assert($('subjective-self').textContent.includes('部分会'), '主观题应显示自评部分会', fails);
    assert($('result-weakest').textContent.includes('集合运算与三角函数求值'), '诊断应指向集合运算与三角函数求值', fails);

    const sel = document.querySelector('#wrong-list select.error-type[data-qid="GK2026-SX-03"]');
    sel.value = '概念不清';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    const beforeGen = JSON.parse(localStorage.getItem(STORAGE_KEY));
    assert(beforeGen.errorTypes['GK2026-SX-03'] === '概念不清', '错因应写入本地状态', fails);

    $('btn-make-review').click();
    await wait(80);
    const afterGen = JSON.parse(localStorage.getItem(STORAGE_KEY));
    steps.push({ step: 'review-created', reviewTask: afterGen.reviewTask, errorTypes: afterGen.errorTypes });
    assert(afterGen.reviewTask && afterGen.reviewTask.dueDate === '2026-12-31', '应生成 2026-12-31 回炉任务', fails);
    assert(afterGen.reviewTask && afterGen.reviewTask.reasonCode === 'R2_RELEARN', '回炉原因码应为 R2_RELEARN', fails);
    assert(afterGen.reviewTask && afterGen.reviewTask.questionIds.join(',') === 'GK2026-SX-03', '回炉任务应仅含客观错题 GK2026-SX-03', fails);

    sessionStorage.setItem('p209-v6-selftest-phase', 'reload');
    sessionStorage.setItem('p209-v6-selftest-start-steps', JSON.stringify(steps));
    location.reload();
  }

  async function runSelftestReload() {
    const fails = [];
    let steps = [];
    try { steps = JSON.parse(sessionStorage.getItem('p209-v6-selftest-start-steps') || '[]'); } catch (e) { steps = []; }
    await wait(250);
    const entryState = {
      view: document.body.dataset.view,
      weakest: $('weakest-text').textContent,
      first: $('today-first-text').textContent,
      lastVisible: !$('last-diagnosis').hidden,
      lastText: $('last-diagnosis-text').textContent,
      reviewTag: $('review-status-tag').textContent,
      reviewSummary: $('review-summary').textContent,
      reviewBtnVisible: !$('btn-start-review').hidden
    };
    steps.push({ step: 'after-reload-entry', ...entryState });
    assert(entryState.view === 'entry', '刷新后应回到入口视图', fails);
    assert(entryState.weakest.includes('集合运算与三角函数求值'), '刷新后入口应恢复最该补知识点', fails);
    assert(entryState.lastVisible && entryState.lastText.includes('36/41'), '刷新后应恢复上次判分摘要', fails);
    assert(entryState.reviewSummary.includes('2026-12-31') && entryState.reviewSummary.includes('1 题'), '刷新后应恢复待回炉任务', fails);
    assert(entryState.reviewBtnVisible, '刷新后应显示开始回炉按钮', fails);

    $('btn-open-last').click();
    assert(document.body.dataset.view === 'result', '查看上次判分应进入结果视图', fails);
    assert($('score-auto').textContent === '36 / 41', '刷新后判分结果应保持 36 / 41', fails);
    $('btn-start-review-result').click();
    await wait(80);
    assert(document.body.dataset.view === 'review', '应进入回炉视图', fails);
    const q3 = document.querySelector('#view-review input[type=radio][data-qid="GK2026-SX-03"][value="C"]');
    q3.click();
    $('btn-submit-review').click();
    await wait(120);
    const stateAfter = JSON.parse(localStorage.getItem(STORAGE_KEY));
    steps.push({ step: 'review-passed', feedback: $('review-feedback').innerText.slice(0, 200), reviewTask: stateAfter.reviewTask });
    assert(stateAfter.reviewTask.status === 'passed', '回炉答对后状态应为 passed', fails);
    assert(stateAfter.reviewTask.nextDue === '2027-01-02', '回炉通过后下次复习应为 2027-01-02', fails);
    $('btn-back-entry-review').click();
    await wait(80);
    assert($('review-status-tag').textContent === '已通过', '入口应显示回炉已通过', fails);

    const summary = { ok: fails.length === 0, fails, steps, finishedAt: new Date().toISOString() };
    document.body.dataset.selftest = summary.ok ? 'ok' : 'fail';
    const out = $('selftest-out');
    out.hidden = false;
    out.textContent = JSON.stringify(summary, null, 2);
    sessionStorage.removeItem('p209-v6-selftest-phase');
    sessionStorage.removeItem('p209-v6-selftest-start-steps');
    console.log('P209_V6_SELFTEST ' + (summary.ok ? 'PASS' : 'FAIL') + ' ' + JSON.stringify({ fails: summary.fails, steps: summary.steps.map((s) => s.step) }));
  }

  function runSelftestIfNeeded() {
    return;
  }

  boot();
})();
