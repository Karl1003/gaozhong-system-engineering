(function () {
  'use strict';

  const DATA = window.__P209_DATA__;
  const STORAGE_KEY = 'p209-v12-chem-exam-state-v1';
  const BY_ID = new Map(DATA.questions.map((q) => [q.id, q]));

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
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return mm + ':' + ss;
  }
  function typeset() {
    const mj = window.MathJax;
    if (!mj) return Promise.resolve();
    if (mj.startup && mj.startup.promise) {
      return mj.startup.promise.then(() => mj.typesetPromise && mj.typesetPromise()).catch(() => {});
    }
    return mj.typesetPromise ? mj.typesetPromise().catch(() => {}) : Promise.resolve();
  }

  function defaultState() {
    return { version: 1, baseDate: DATA.baseDate, attempt: null, errorTypes: {}, reviewTask: null, selfEval: {}, reflection: { prep: '', errors: '', next: '' } };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const obj = JSON.parse(raw);
      if (!obj || obj.version !== 1) return defaultState();
      const s = Object.assign(defaultState(), obj);
      if (!s.errorTypes || typeof s.errorTypes !== 'object') s.errorTypes = {};
      if (!s.selfEval || typeof s.selfEval !== 'object') s.selfEval = {};
      if (!s.reflection || typeof s.reflection !== 'object') s.reflection = { prep: '', errors: '', next: '' };
      return s;
    } catch (e) {
      return defaultState();
    }
  }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  let state = loadState();
  let currentView = 'entry';
  let examDraft = { answers: {} };
  let reviewDraft = { answers: {} };
  let timer = { startedAt: null, elapsed: 0, status: 'idle', interval: null };

  function switchView(name) {
    currentView = name;
    ['entry', 'exam', 'result', 'review'].forEach((v) => {
      const el = $('view-' + v);
      if (el) el.hidden = v !== name;
    });
    document.body.dataset.view = name;
    if (name === 'entry') renderEntry();
    if (name === 'result') renderResult();
    if (name === 'exam' || name === 'review') typeset();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function selfLabel(rating) {
    if (rating === 'full') return '完整';
    if (rating === 'partial') return '部分会';
    if (rating === 'none') return '不会';
    return '未自评';
  }
  function ratingFor(qid) {
    const e = state.selfEval[qid];
    return e && e.rating ? e.rating : '';
  }
  function subjectiveSummary() {
    const subs = DATA.questions.filter((q) => q.kind === 'subjective');
    const counts = { full: 0, partial: 0, none: 0, unrated: 0 };
    subs.forEach((q) => {
      const r = ratingFor(q.id);
      if (r === 'full' || r === 'partial' || r === 'none') counts[r]++;
      else counts.unrated++;
    });
    if (counts.full + counts.partial + counts.none === 0) return '未自评';
    const parts = [];
    if (counts.full) parts.push('完整 ' + counts.full);
    if (counts.partial) parts.push('部分会 ' + counts.partial);
    if (counts.none) parts.push('不会 ' + counts.none);
    if (counts.unrated) parts.push('未评 ' + counts.unrated);
    return parts.join(' · ');
  }
  function selfEvalText(q) {
    const e = state.selfEval[q.id];
    if (!e || !e.rating) return '未自评（对照官方答案后勾选上方能写出的问）';
    const arr = Array.isArray(e.parts) ? e.parts : [];
    const got = arr.filter(Boolean).length;
    return `自评：${selfLabel(e.rating)}（能写出 ${got} / ${q.rubric.length} 问）`;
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
    if (q.figureDependent) card.classList.add('is-figure');
    if (options.resultClass) card.classList.add(options.resultClass);

    let body = '';
    if (q.kind === 'choice') {
      const cur = draft.answers[q.id] || '';
      body = '<div class="options">' + q.options.map((o) => `
        <label class="option">
          <input type="radio" name="${prefix}_${q.id}" data-qid="${esc(q.id)}" data-kind="single" value="${esc(o.key)}" ${cur === o.key ? 'checked' : ''}>
          <span class="opt-key">${esc(o.key)}</span><span class="opt-text">${esc(o.text)}</span>
        </label>`).join('') + '</div>';
    } else {
      const cur = (draft.answers[q.id] && draft.answers[q.id].text) || '';
      body = `<textarea class="subj-input" data-qid="${esc(q.id)}" data-kind="subjective" placeholder="写出你的答案要点（本原型不自动判分；交卷后对照官方答案逐问自评）">${esc(cur)}</textarea>
        <p class="muted">主观题 ${esc(q.scoreText)}：不自动判分；交卷后对照官方答案逐问勾选自评。</p>`;
    }

    card.innerHTML = `
      <div class="q-head">
        <span class="q-title">第 ${q.n} 题 · ${esc(q.type)} · ${esc(q.scoreText)}</span>
        ${q.figureDependent ? '<span class="fig-tag">图依赖·以原卷图为准</span>' : ''}
        <span class="q-meta">${esc(q.knowledge)} · ${esc(q.page)} · ${esc(q.sourceTitle)}</span>
      </div>
      <div class="q-stem">${renderStem(q.stem)}</div>
      ${body}`;
    return card;
  }

  function renderEntry() {
    $('days-left').textContent = String(daysBetween(DATA.baseDate, DATA.examDate));
    const attempt = state.attempt;
    const firstQ = DATA.questions[0];
    if (!attempt) {
      $('weakest-text').textContent = '尚未诊断';
      $('weakest-sub').textContent = `先完成本组 ${DATA.questionCount} 题，交卷后按 ${DATA.objectiveCount} 道单选的失分自动给出最弱知识点。`;
      $('today-first-text').textContent = `先做 2026 湖北高考${DATA.subjectName}真题整卷（${DATA.questionCount} 题）`;
      $('today-first-sub').textContent = `第一题：第 1 题 ${firstQ.knowledge}；进入后限时 ${formatTime(DATA.timeLimitSeconds)} 作答。`;
      $('last-diagnosis').hidden = true;
    } else {
      $('weakest-text').textContent = '最该补：' + attempt.diagnosis.weakestKnowledge;
      $('weakest-sub').textContent = attempt.diagnosis.weakestDetail;
      $('today-first-text').textContent = attempt.diagnosis.nextText;
      $('today-first-sub').textContent = `来自 ${DATA.baseDate} 判分：客观 ${attempt.objectiveScore}/${DATA.objectiveScore}，错题 ${attempt.wrongIds.length} 题；主观自评 ${subjectiveSummary()}。`;
      $('last-diagnosis').hidden = false;
      $('last-diagnosis-text').textContent = `上次判分：客观 ${attempt.objectiveScore}/${DATA.objectiveScore}，错题 ${attempt.wrongIds.length} 题；主观自评：${subjectiveSummary()}；最该补：${attempt.diagnosis.weakestKnowledge}；今日先做：${attempt.diagnosis.nextText}`;
    }

    const rt = state.reviewTask;
    const tag = $('review-status-tag');
    const summary = $('review-summary');
    const resultLine = $('review-result-line');
    const startBtn = $('btn-start-review');
    if (!rt) {
      tag.textContent = '暂无任务';
      tag.className = 'tag tag-warn';
      summary.textContent = '还没有回炉任务。做完题交卷后，做错的单选题会在这里生成 2026-12-31 的次日复测入口。';
      resultLine.textContent = '';
      startBtn.hidden = true;
    } else if (rt.status === 'pending') {
      tag.textContent = '待回炉';
      tag.className = 'tag tag-warn';
      summary.textContent = `${rt.dueDate} ${DATA.subjectName}回炉：${rt.questionIds.length} 题（${rt.questionIds.map((id) => BY_ID.get(id).knowledge).join('、')}），原因码 ${rt.reasonCode}。`;
      resultLine.textContent = '由 2026-12-30 客观错题生成；主观题自评不进客观回炉队列。';
      startBtn.hidden = false;
    } else if (rt.status === 'passed') {
      tag.textContent = '已通过';
      tag.className = 'tag tag-ok';
      summary.textContent = `${rt.dueDate} ${DATA.subjectName}回炉已通过：${rt.questionIds.length} 题全部正确；下次复习 ${rt.nextDue}（+3 天）。`;
      resultLine.textContent = '次日复测入口已执行并留下结果。';
      startBtn.hidden = true;
    } else {
      tag.textContent = '仍需回炉';
      tag.className = 'tag tag-bad';
      summary.textContent = `${rt.dueDate} ${DATA.subjectName}回炉未通过：仍有错题，保持待回炉；建议再练。`;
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
    return typeset();
  }

  function answeredCount() {
    let n = 0;
    DATA.questions.forEach((q) => {
      const a = examDraft.answers[q.id];
      if (q.kind === 'subjective') {
        if (a && String(a.text || '').trim()) n++;
      } else if (String(a || '').trim()) n++;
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
      btn.disabled = timer.status === 'stopped';
      btn.textContent = timer.status === 'stopped' ? '已交卷' : '开始计时作答';
    }
  }

  function startTimer() {
    if (timer.status === 'running' || timer.status === 'timeup' || timer.status === 'stopped') return;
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
      } else updateTimerUI();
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
      const yours = String(ans || '').trim();
      const correct = yours === q.answer;
      return { auto: true, correct, yours, correctAnswer: q.answer, points: correct ? q.maxScore : 0 };
    }
    const text = ans && typeof ans === 'object' ? String(ans.text || '') : String(ans || '');
    return { auto: false, correct: null, yours: text, correctAnswer: q.answer, points: null };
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
        weakestDetail: `客观错题 ${wrong.length} 题中失分最高：失 ${top.lost} 分（${top.ids.join('、')}）。`,
        nextQuestionId: firstQ.id,
        nextText: `先重做 ${firstQ.id} ${firstQ.knowledge}（第 ${firstQ.n} 题，${firstQ.scoreText}），并看本题方法卡`
      };
    }
    const subj = DATA.questions.filter((q) => q.kind === 'subjective').find((q) => ['partial', 'none'].includes(ratingFor(q.id)));
    if (subj) {
      return {
        weakestKnowledge: subj.knowledge + '（主观自评未完整）',
        weakestDetail: `客观题全对；主观题自评为「${selfLabel(ratingFor(subj.id))}」，按自评继续回看，不伪造成客观错题。`,
        nextQuestionId: subj.id,
        nextText: `回看 ${subj.id} ${subj.knowledge}（官方答案 + 本题方法卡）`
      };
    }
    return {
      weakestKnowledge: '本组未发现薄弱点',
      weakestDetail: '客观题全对；主观题自评完整或尚未自评。',
      nextQuestionId: null,
      nextText: '本组客观题已过关；主观题请先对照官方答案完成自评。'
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
      diagnosis
    };
    state.attempt = attempt;
    state.errorTypes = {};
    state.reviewTask = null;
    state.selfEval = {};
    state.reflection = { prep: '', errors: '', next: '' };
    saveState();
    switchView('result');
  }

  function resultYourAnswer(r) {
    if (!r.auto) return r.yours ? r.yours : '（未填写作答）';
    return r.yours ? r.yours : '（未作答）';
  }

  function methodBlock(q) {
    const m = q.method;
    const tools = m.toolChoices.map((t) => `<li class="${t.correct ? 'tool-right' : 'tool-wrong'}"><b>${t.correct ? '✓ 正解工具' : '× 干扰工具'}：${esc(t.name)}</b> —— ${esc(t.feedback)}</li>`).join('');
    return `
      <details class="method-details">
        <summary>看本题方法卡（判据→选工具→怎么想→怎么答→易错）</summary>
        <div class="method-body">
          <p><b>一句话方法：</b>${esc(m.short)} · ${esc(m.toolName)} <span class="draft-tag">draft · ${esc(m.methodLibrary)}</span></p>
          <p><b>① 先看判据：</b></p><ul>${m.firstLook.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p><b>② 选什么工具（四选一）：</b></p><ul>${tools}</ul>
          <p><b>③ 怎么想：</b></p><ol>${m.thinking.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
          <p><b>④ 怎么答：</b>${esc(m.answerForm)}</p>
          <p><b>检查：</b>${esc(m.answerCheck)}</p>
          <p><b>易错：</b></p><ul>${m.pitfalls.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          <p class="muted">方法卡状态：draft；${esc((m.review && m.review.notes) || '待审定')}${q.figureDependent ? '；本题图依赖，须对照原卷图。' : ''}</p>
        </div>
      </details>`;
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
    $('subjective-self').textContent = subjectiveSummary();
    const diagnosis = computeDiagnosis(attempt.results);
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
        pill = r.correct
          ? `<span class="status-pill status-correct">正确 +${r.points} / ${q.maxScore} 分</span>`
          : `<span class="status-pill status-wrong">错误 0 / ${q.maxScore} 分</span>`;
      } else {
        pill = `<span class="status-pill status-self" id="self-pill-${q.id}">${esc(selfLabel(ratingFor(q.id)))}（自评）</span>`;
      }
      let selfCheck = '';
      if (!r.auto) {
        const ev = state.selfEval[q.id] || {};
        const arr = Array.isArray(ev.parts) ? ev.parts : [];
        const rows = q.rubric.map((p, idx) => `
          <li><label class="self-part">
            <input type="checkbox" data-self-qid="${esc(q.id)}" data-self-idx="${idx}" ${arr[idx] ? 'checked' : ''}>
            <span><b>第 ${p.n} 问：</b>${esc(p.text)}</span>
          </label></li>`).join('');
        selfCheck = `<div class="self-check">
          <p><b>主观题自评（不自动判分）：</b>对照官方答案，勾选你能写出的问。</p>
          <ul class="self-list">${rows}</ul>
          <p class="self-result" id="self-result-${q.id}">${esc(selfEvalText(q))}</p>
        </div>`;
      }
      div.innerHTML = `
        <div class="detail-head">
          <span class="q-title">第 ${q.n} 题 · ${esc(q.type)} · ${esc(q.scoreText)}</span>
          ${q.figureDependent ? '<span class="fig-tag">图依赖·以原卷图为准</span>' : ''}
          ${pill}
          <span class="q-meta">${esc(q.knowledge)} · ${esc(q.page)}</span>
        </div>
        <p class="your-answer"><b>你的作答：</b><span class="readonly-answer">${esc(resultYourAnswer(r))}</span></p>
        <details class="solution-details">
          <summary>看官方答案与解析</summary>
          <div class="solution-body">
            <p><b>答案：</b>${esc(q.answer)}</p>
            <p><b>解析（原卷解析版原文）：</b>${esc(q.solution)}</p>
            ${selfCheck}
          </div>
        </details>
        ${methodBlock(q)}`;
      detail.appendChild(div);
    });
    typeset();

    const wrongList = $('wrong-list');
    wrongList.innerHTML = '';
    if (!attempt.wrongIds.length) {
      wrongList.innerHTML = '<p class="muted">本组客观题无错题，无错因归档；主观题自评仅作回看提醒，不进客观回炉队列。</p>';
    } else {
      attempt.wrongIds.forEach((id) => {
        const q = BY_ID.get(id);
        const r = attempt.results.find((x) => x.id === id);
        const item = document.createElement('div');
        item.className = 'wrong-item';
        item.dataset.qid = id;
        const cur = state.errorTypes[id] || '未归因';
        const options = ['未归因', '概念不清', '审题偏差', '方法不会', '读图读表失误', '实验设计不清', '知识遗忘', '粗心/书写', '未作答'];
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
      hint.textContent = `将生成 ${DATA.reviewDueDate} 次日回炉任务（R2_RELEARN），包含本次客观错题 ${attempt.wrongIds.length} 题：${attempt.wrongIds.join('、')}。`;
      makeBtn.disabled = false;
    } else {
      hint.textContent = '本组无客观错题，不生成客观回炉任务。';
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
      id: 'p209-v12-review-' + DATA.reviewDueDate,
      dueDate: DATA.reviewDueDate,
      questionIds: attempt.wrongIds.slice(),
      reasonCode: 'R2_RELEARN',
      source: 'p209-v12-chem-exam',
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
    $('review-title').textContent = `${rt.dueDate} ${DATA.subjectName}回炉 / 次日复测（${rt.reasonCode}）`;
    $('review-meta').textContent = `题目：${rt.questionIds.join('、')} · 来源：2026 湖北高考${DATA.subjectName}原卷 · 原因：2026-12-30 客观错题 · 状态：${rt.status === 'passed' ? '已通过' : rt.status === 'failed' ? '未通过' : '待回炉'}`;
    const list = $('review-question-list');
    list.innerHTML = '';
    rt.questionIds.forEach((id) => list.appendChild(renderQuestionCard(BY_ID.get(id), reviewDraft, { review: true })));
    typeset();
    $('review-feedback').hidden = true;
    $('review-feedback').innerHTML = '';
    updateReviewProgress();
  }

  function updateReviewProgress() {
    const rt = state.reviewTask;
    if (!rt) return;
    const n = rt.questionIds.filter((id) => String(reviewDraft.answers[id] || '').trim()).length;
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
      return `<li>${esc(r.id)} ${esc(q.knowledge)}：${r.correct ? '正确' : '错误'}（你的作答：${esc(r.yours || '未作答')}；标准答案：${esc(q.answer)}）</li>`;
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
    $('subjective-self').textContent = subjectiveSummary();
    if (state.attempt) {
      $('result-weakest').textContent = `最该补：${state.attempt.diagnosis.weakestKnowledge} —— ${state.attempt.diagnosis.weakestDetail}`;
      $('result-next').textContent = `今天先做：${state.attempt.diagnosis.nextText}`;
    }
  }

  function onOptionChange(e) {
    const t = e.target;
    if (t.matches && t.matches('#view-exam input[type=radio][data-qid]')) {
      examDraft.answers[t.dataset.qid] = t.value;
      updateExamProgress();
    } else if (t.matches && t.matches('#view-result input[type=checkbox][data-self-qid]')) {
      updateSelfEval(t.dataset.selfQid);
    } else if (t.matches && t.matches('select.error-type')) {
      state.errorTypes[t.dataset.qid] = t.value;
      saveState();
    } else if (t.matches && t.matches('#view-review input[type=radio][data-qid]')) {
      reviewDraft.answers[t.dataset.qid] = t.value;
      updateReviewProgress();
    }
  }

  function onInput(e) {
    const t = e.target;
    if (t.matches && t.matches('#view-exam textarea[data-kind="subjective"]')) {
      const qid = t.dataset.qid;
      const cur = examDraft.answers[qid] || { text: '' };
      cur.text = t.value;
      examDraft.answers[qid] = cur;
      updateExamProgress();
    } else if (t.matches && t.matches('#view-result #reflect-prep, #view-result #reflect-errors, #view-result #reflect-next')) {
      state.reflection = state.reflection || { prep: '', errors: '', next: '' };
      if (t.id === 'reflect-prep') state.reflection.prep = t.value;
      if (t.id === 'reflect-errors') state.reflection.errors = t.value;
      if (t.id === 'reflect-next') state.reflection.next = t.value;
      saveState();
    }
  }

  function bindEvents() {
    $('cta-enter').addEventListener('click', () => {
      if (!timer.startedAt && timer.status === 'idle') examDraft = { answers: {} };
      renderExam();
      switchView('exam');
    });
    $('btn-start').addEventListener('click', startTimer);
    $('btn-submit').addEventListener('click', () => submitExam(false));
    $('btn-cancel-exam').addEventListener('click', () => { stopTimer(); switchView('entry'); });
    $('btn-back-entry-result').addEventListener('click', () => switchView('entry'));
    $('btn-open-last').addEventListener('click', () => { switchView('result'); });
    $('btn-make-review').addEventListener('click', makeReviewTask);
    $('btn-start-review').addEventListener('click', startReview);
    $('btn-start-review-result').addEventListener('click', startReview);
    $('btn-submit-review').addEventListener('click', submitReview);
    $('btn-back-entry-review').addEventListener('click', () => switchView('entry'));
    $('view-exam').addEventListener('change', onOptionChange);
    $('view-exam').addEventListener('input', onInput);
    $('view-result').addEventListener('change', onOptionChange);
    $('view-result').addEventListener('input', onInput);
    $('view-review').addEventListener('change', onOptionChange);
  }

  function boot() {
    bindEvents();
    renderEntry();
    switchView('entry');
  }

  window.__v12 = {
    state: () => state,
    storageKey: STORAGE_KEY
  };

  boot();
})();
