(function () {
  const PACK = window.__METHOD_PACK__;
  if (!PACK || !Array.isArray(PACK.cards)) {
    document.body.innerHTML = '<p style="padding:24px">方法卡数据缺失</p>';
    return;
  }
  const PROGRESS_KEY = 'p209-v14-yy-progress-v1';
  const REVIEW_KEY = 'p209-v14-yy-review-v1';
  const METRICS_KEY = 'p209-v14-yy-metrics-v1';
  const state = {
    idx: 0,
    lookRevealed: false,
    toolPicked: null,
    toolCorrect: false,
    thinkRevealed: false,
    answerRevealed: false,
    reviewRevealed: false,
    reviewMsg: null,
    reviewMsgType: '',
    reviewFormCard: null,
    cardEnteredAt: Date.now(),
    completed: loadCompleted(),
    reviews: loadReviews(),
    metrics: loadMetrics(),
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nl2br = (s) => esc(s).replace(/\n/g, '<br>');
  const isTableLine = (l) => /^\s*\|.*\|\s*$/.test(l);
  const mdTableToHtml = (lines) => {
    const rows = lines.map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    const sep = (r) => r.every(c => /^:?-{2,}:?$/.test(c));
    const trs = rows.filter(r => !sep(r)).map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('');
    return '<div class="tableWrap"><table class="qTable">' + trs + '</table></div>';
  };
  const renderStem = (s) => {
    const lines = String(s ?? '').split('\n');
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
  const renderPassage = (s, label = '阅读材料') => {
    const text = String(s ?? '').trim();
    if (!text) return '';
    return `<details class="passageBox" open><summary>${esc(label)}（约 ${text.length} 字）· 可滚动</summary><div class="passageText">${renderStem(text)}</div></details>`;
  };
  const typeset = (el) => {
    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([el]).catch(() => {});
    }
  };

  function loadCompleted() {
    try { return new Set(JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]')); } catch (e) { return new Set(); }
  }
  function saveCompleted() {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...state.completed])); } catch (e) {}
  }
  function loadReviews() {
    try { const v = JSON.parse(localStorage.getItem(REVIEW_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
  }
  function loadMetrics() {
    try { const v = JSON.parse(localStorage.getItem(METRICS_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
  }
  function saveMetrics() {
    try { localStorage.setItem(METRICS_KEY, JSON.stringify(state.metrics)); } catch (e) {}
  }
  function renderMetricsSummary() {
    const el = $('metricsSummary');
    if (!el) return;
    const vals = Object.values(state.metrics);
    if (!vals.length) { el.textContent = '暂无记录（点工具后自动记录首点正误与用时）'; return; }
    const firsts = vals.filter(m => m.firstToolCorrect === true).length;
    const wrongFirst = vals.filter(m => m.firstToolCorrect === false).length;
    const times = vals.map(m => m.firstToolMs).filter(t => typeof t === 'number');
    const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length / 1000) : 0;
    el.textContent = `已记录 ${vals.length} 题首点：首点选对 ${firsts} 题，首点选错 ${wrongFirst} 题；平均首点用时 ${avg} 秒`;
  }
  function saveReviews() {
    try { localStorage.setItem(REVIEW_KEY, JSON.stringify(state.reviews)); } catch (e) {}
  }
  function reviewStatus(c) { return state.reviews[c.id]?.status || ''; }
  function reviewLabel(rec) {
    if (!rec) return '';
    return rec.status === 'passed' ? '回顾通过' : `需回炉（${rec.errorType}）`;
  }

  function card() { return PACK.cards[state.idx]; }
  function question(c) { return PACK.questions[c.questionId]; }

  function renderSidebar() {
    $('cardCount').textContent = `${PACK.cards.length} 题`;
    const wrap = $('cardList');
    wrap.innerHTML = '';
    PACK.cards.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      const rs = reviewStatus(c);
      b.className = 'cardBtn' + (i === state.idx ? ' active' : '') + (state.completed.has(c.id) ? ' done' : '') + (rs === 'relearn' ? ' relearn' : '') + (rs === 'passed' ? ' mastered' : '');
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', i === state.idx ? 'true' : 'false');
      b.dataset.card = c.id;
      b.dataset.review = rs;
      b.innerHTML = `<span class="cardNo">${String(i + 1).padStart(2, '0')}</span><span class="cardShort">${esc(c.short)}</span>`;
      b.addEventListener('click', () => { state.idx = i; resetStep(); renderAll(); });
      wrap.appendChild(b);
    });
    renderReviewQueue();
    renderMetricsSummary();
  }

  function renderReviewQueue() {
    const box = $('reviewQueue');
    const queue = PACK.cards.filter(c => reviewStatus(c) === 'relearn');
    if (!queue.length) {
      box.innerHTML = '<p class="empty">暂无回炉题</p>';
      return;
    }
    box.innerHTML = `<p class="queueCount">待回炉 ${queue.length} 题</p>` + queue.map(c => {
      const i = PACK.cards.findIndex(x => x.id === c.id);
      return `<button type="button" class="queueBtn" data-jump="${esc(c.id)}"><span>${String(i + 1).padStart(2, '0')} ${esc(c.short)}</span><em>${esc(state.reviews[c.id].errorType)}</em></button>`;
    }).join('');
    box.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = PACK.cards.findIndex(x => x.id === btn.dataset.jump);
        if (idx >= 0) { state.idx = idx; resetStep(); renderAll(); window.scrollTo(0, 0); }
      });
    });
  }

  function resetStep() {
    state.cardEnteredAt = Date.now();
    state.lookRevealed = false;
    state.toolPicked = null;
    state.toolCorrect = false;
    state.thinkRevealed = false;
    state.answerRevealed = false;
    state.reviewRevealed = false;
    state.reviewMsg = null;
    state.reviewMsgType = '';
    state.reviewFormCard = null;
  }

  function renderQuestion() {
    const c = card();
    const q = question(c);
    const el = $('questionCard');
    if (!q) { el.innerHTML = '<p>题目数据缺失：' + esc(c.questionId) + '</p>'; return; }
    el.dataset.questionId = q.id;
    const opts = q.options ? `<ul class="qOptions">${q.options.map(o => `<li><strong>${esc(o.key)}.</strong> ${nl2br(o.text)}</li>`).join('')}</ul>` : '';
    el.innerHTML = `
      <div class="qTop">
        <span class="qId">${esc(q.id)}</span>
        <span class="chip">${esc(c.short)}</span>
        <span class="chip teal">${esc(q.type || q.kind || '真题')}${q.score ? ' · ' + esc(q.score) : ''}</span>
        ${c.figureDependent ? '<span class="chip warn">图依赖·以原卷图为准</span>' : ''}
        ${q.audioDependent ? '<span class="chip warn">需音频·本卡仅作听后复盘</span>' : ''}
        <span class="qId">${esc(q.knowledge || '')}</span>
      </div>
      <div class="qStem">${renderPassage(q.passage, q.audioDependent ? '录音原文（题库解析所附）' : '阅读材料')}${renderStem(q.displayStem || q.stem || '')}${opts}</div>`;
    typeset(el);
  }

  function fillReviewForm(c) {
    const rec = state.reviews[c.id] || null;
    $('reviewErrorType').value = rec ? rec.errorType : '';
    $('reviewThought').value = rec ? rec.thought || '' : '';
    $('reviewRule').value = rec ? rec.rule || '' : '';
    $('reviewNext').value = rec ? rec.nextAction || '' : '';
    state.reviewFormCard = c.id;
  }

  function renderReviewFeedback() {
    const c = card();
    const fb = $('reviewFeedback');
    if (state.reviewMsg) {
      fb.className = 'feedback ' + (state.reviewMsgType || 'ok');
      fb.textContent = state.reviewMsg;
      fb.classList.remove('hidden');
      return;
    }
    const rec = state.reviews[c.id];
    if (rec) {
      fb.className = 'feedback ' + (rec.status === 'passed' ? 'ok' : 'bad');
      fb.textContent = `上次回顾（${rec.at || ''}）：${reviewLabel(rec)}`;
      fb.classList.remove('hidden');
    } else {
      fb.className = 'feedback hidden';
      fb.textContent = '';
    }
  }

  function renderSteps() {
    const c = card();
    // step 1
    const lookBtn = $('btnRevealLook');
    const lookList = $('lookList');
    lookList.innerHTML = c.firstLook.map(x => `<li>${esc(x)}</li>`).join('');
    lookBtn.textContent = state.lookRevealed ? '已展开判据' : '我圈完了，展开判据';
    lookBtn.disabled = state.lookRevealed;
    lookList.classList.toggle('hidden', !state.lookRevealed);
    $('stepLook').classList.toggle('done', state.lookRevealed);
    $('stepLook').classList.toggle('unlocked', state.lookRevealed);

    // step 2
    const grid = $('toolGrid');
    grid.innerHTML = '';
    c.toolChoices.forEach((t, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toolBtn';
      b.dataset.toolIndex = String(i);
      b.dataset.correct = t.correct ? '1' : '0';
      b.innerHTML = `<span class="letter">${String.fromCharCode(65 + i)}</span><span>${esc(t.name)}</span>`;
      if (state.toolPicked === i) b.classList.add(t.correct ? 'correct' : 'wrong');
      if (state.toolCorrect && !t.correct) b.disabled = true;
      b.addEventListener('click', () => pickTool(i));
      grid.appendChild(b);
    });
    const fb = $('toolFeedback');
    if (state.toolPicked === null) {
      fb.classList.add('hidden'); fb.textContent = '';
    } else {
      const t = c.toolChoices[state.toolPicked];
      fb.classList.remove('hidden');
      fb.className = 'feedback ' + (t.correct ? 'ok' : 'bad');
      fb.textContent = (t.correct ? '✓ ' : '✗ ') + t.feedback;
    }
    $('stepTool').classList.toggle('done', state.toolCorrect);
    $('stepTool').classList.toggle('unlocked', state.toolCorrect);

    // step 3
    const thinkBtn = $('btnRevealThink');
    const thinkList = $('thinkList');
    thinkList.innerHTML = c.thinking.map(x => `<li>${esc(x)}</li>`).join('');
    thinkBtn.disabled = !state.toolCorrect || state.thinkRevealed;
    thinkBtn.textContent = state.thinkRevealed ? '已展开思考链' : '显示思考链';
    thinkList.classList.toggle('hidden', !state.thinkRevealed);
    $('stepThink').classList.toggle('locked', !state.toolCorrect);
    $('stepThink').classList.toggle('unlocked', state.toolCorrect);
    $('stepThink').classList.toggle('done', state.thinkRevealed);

    // step 4
    const ansBtn = $('btnRevealAnswer');
    const box = $('answerBox');
    ansBtn.disabled = !state.thinkRevealed || state.answerRevealed;
    ansBtn.textContent = state.answerRevealed ? '已展示作答规范' : '显示作答规范';
    box.classList.toggle('hidden', !state.answerRevealed);
    box.innerHTML = `
      <div class="ansRow"><strong>答案形态：</strong>${esc(c.answer.form)}</div>
      <div class="ansRow ansCheck"><strong>检查点：</strong>${esc(c.answer.check)}</div>
      <div class="ansRow ansPit"><strong>易错点：</strong><ul>${c.pitfalls.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
    $('stepAnswer').classList.toggle('locked', !state.thinkRevealed);
    $('stepAnswer').classList.toggle('unlocked', state.thinkRevealed);
    $('stepAnswer').classList.toggle('done', state.answerRevealed);

    // step 5
    const revBtn = $('btnRevealReview');
    const revBox = $('reviewBox');
    revBtn.disabled = !state.answerRevealed || state.reviewRevealed;
    revBtn.textContent = state.reviewRevealed ? '已展开回顾 / 校准' : '开始回顾 / 校准';
    revBox.classList.toggle('hidden', !state.reviewRevealed);
    $('stepReview').classList.toggle('locked', !state.answerRevealed);
    $('stepReview').classList.toggle('unlocked', state.answerRevealed);
    $('stepReview').classList.toggle('done', state.reviewRevealed);
    if (state.reviewFormCard !== c.id) fillReviewForm(c);
    $('reviewCheckList').innerHTML = `
      <li><strong>对齐问法：</strong>${esc(c.answer.form)}</li>
      <li><strong>检查点：</strong>${esc(c.answer.check)}</li>
      <li><strong>易错点：</strong>${esc(c.pitfalls.join('；'))}</li>
      <li><strong>通用检查：</strong>设问正反 / 要点齐全 / 回原文找依据 / 词数·拼写·时态 / 题号对齐。</li>`;
    renderReviewFeedback();

    // progress
    const segs = [
      ['① 判据', state.lookRevealed],
      ['② 工具', state.toolCorrect],
      ['③ 思考', state.thinkRevealed],
      ['④ 作答', state.answerRevealed],
      ['⑤ 回顾', state.reviewRevealed],
    ];
    const activeIdx = !state.lookRevealed ? 0 : !state.toolCorrect ? 1 : !state.thinkRevealed ? 2 : !state.answerRevealed ? 3 : 4;
    $('progressBar').innerHTML = segs.map(([label, done], i) =>
      `<span class="seg ${done ? 'done' : ''} ${i === activeIdx && !done ? 'active' : ''}">${label}${done ? ' ✓' : ''}</span>`).join('');
  }

  function saveReview() {
    const c = card();
    const errorType = $('reviewErrorType').value;
    if (!errorType) {
      state.reviewMsg = '请先选择第 1 问：这次错在哪类（无错也要选“无错（回顾通过）”）。';
      state.reviewMsgType = 'bad';
      renderReviewFeedback();
      return;
    }
    const status = errorType === '无错（回顾通过）' ? 'passed' : 'relearn';
    state.reviews[c.id] = {
      errorType,
      thought: $('reviewThought').value.trim(),
      rule: $('reviewRule').value.trim(),
      nextAction: $('reviewNext').value.trim(),
      status,
      at: new Date().toISOString().slice(0, 10),
    };
    saveReviews();
    state.reviewMsg = status === 'passed'
      ? '已保存：回顾通过 ✓ 不再留在回炉队列。'
      : `已保存：需回炉（${errorType}）。已加入侧栏回炉队列，明天先复测。`;
    state.reviewMsgType = status === 'passed' ? 'ok' : 'bad';
    renderSidebar();
    renderSteps();
  }

  function pickTool(i) {
    const c = card();
    const t = c.toolChoices[i];
    state.toolPicked = i;
    const m = state.metrics[c.id] || { firstToolMs: null, firstToolCorrect: null, firstToolName: null, wrongTools: [], attempts: 0 };
    if (m.attempts === 0) {
      m.firstToolMs = Math.max(0, Date.now() - state.cardEnteredAt);
      m.firstToolCorrect = !!t.correct;
      m.firstToolName = t.name;
    }
    m.attempts += 1;
    if (!t.correct && !m.wrongTools.includes(t.name)) m.wrongTools.push(t.name);
    m.lastAt = new Date().toISOString();
    state.metrics[c.id] = m;
    saveMetrics();
    if (t.correct) {
      state.toolCorrect = true;
      state.completed.add(c.id);
      saveCompleted();
      renderSidebar();
    }
    renderSteps();
    typeset($('stepTool'));
  }

  function renderAll() {
    renderSidebar();
    renderQuestion();
    renderSteps();
    $('packMeta').textContent = `${PACK.title.split('·')[0].trim()} · ${PACK.cards.length} 题`;
    window.__v14State = state;
  }

  $('btnRevealLook').addEventListener('click', () => {
    state.lookRevealed = true;
    renderSteps();
  });
  $('btnRevealThink').addEventListener('click', () => {
    if (!state.toolCorrect) return;
    state.thinkRevealed = true;
    renderSteps();
    typeset($('stepThink'));
  });
  $('btnRevealAnswer').addEventListener('click', () => {
    if (!state.thinkRevealed) return;
    state.answerRevealed = true;
    renderSteps();
    typeset($('stepAnswer'));
  });
  $('btnRevealReview').addEventListener('click', () => {
    if (!state.answerRevealed) return;
    state.reviewRevealed = true;
    renderSteps();
  });
  $('btnSaveReview').addEventListener('click', saveReview);
  $('btnRetest').addEventListener('click', () => {
    resetStep();
    renderAll();
    window.scrollTo(0, 0);
  });

  renderAll();
})();
