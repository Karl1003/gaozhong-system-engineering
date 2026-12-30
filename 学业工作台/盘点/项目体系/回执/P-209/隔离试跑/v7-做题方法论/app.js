(function () {
  const PACK = window.__METHOD_PACK__;
  if (!PACK || !Array.isArray(PACK.cards)) {
    document.body.innerHTML = '<p style="padding:24px">方法卡数据缺失</p>';
    return;
  }
  const PROGRESS_KEY = 'p209-v7-method-progress-v1';
  const state = {
    idx: 0,
    lookRevealed: false,
    toolPicked: null,
    toolCorrect: false,
    thinkRevealed: false,
    answerRevealed: false,
    completed: loadCompleted(),
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nl2br = (s) => esc(s).replace(/\n/g, '<br>');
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

  function card() { return PACK.cards[state.idx]; }
  function question(c) { return PACK.questions[c.questionId]; }

  function renderSidebar() {
    $('cardCount').textContent = `${PACK.cards.length} 题`;
    const wrap = $('cardList');
    wrap.innerHTML = '';
    PACK.cards.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cardBtn' + (i === state.idx ? ' active' : '') + (state.completed.has(c.id) ? ' done' : '');
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', i === state.idx ? 'true' : 'false');
      b.dataset.card = c.id;
      b.innerHTML = `<span class="cardNo">${String(i + 1).padStart(2, '0')}</span><span class="cardShort">${esc(c.short)}</span>`;
      b.addEventListener('click', () => { state.idx = i; resetStep(); renderAll(); });
      wrap.appendChild(b);
    });
  }

  function resetStep() {
    state.lookRevealed = false;
    state.toolPicked = null;
    state.toolCorrect = false;
    state.thinkRevealed = false;
    state.answerRevealed = false;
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
        <span class="qId">${esc(q.knowledge || '')}</span>
      </div>
      <div class="qStem"><p>${nl2br(q.stem || '')}</p>${opts}</div>`;
    typeset(el);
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

    // progress
    const segs = [
      ['① 判据', state.lookRevealed],
      ['② 工具', state.toolCorrect],
      ['③ 思考', state.thinkRevealed],
      ['④ 作答', state.answerRevealed],
    ];
    const activeIdx = !state.lookRevealed ? 0 : !state.toolCorrect ? 1 : !state.thinkRevealed ? 2 : 3;
    $('progressBar').innerHTML = segs.map(([label, done], i) =>
      `<span class="seg ${done ? 'done' : ''} ${i === activeIdx && !done ? 'active' : ''}">${label}${done ? ' ✓' : ''}</span>`).join('');
  }

  function pickTool(i) {
    const c = card();
    const t = c.toolChoices[i];
    state.toolPicked = i;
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
    window.__v7State = state;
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

  renderAll();
})();
