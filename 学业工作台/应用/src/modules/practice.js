/* module: practice | M4 练习视图模块
 * 只读 ctx.data.practice；渲染沿用旧 viewPractice 的结构与文案。
 * 交互仍由宿主现有 data-action 委托处理，模块不绑 document 级事件。
 * 旧 viewPractice fallback 已删除（2026-12-16），练习视图只走本模块；题库由宿主按需载入后重新挂载。
 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'practice',
    title: '练习',
    route: '#practice',
    kind: 'view',
    styleSlot: 'K1',
    data: ['practice'],
    version: '0.1.0'
  };

  let root = null;
  let P = null;

  function mount(host, ctx) {
    root = host;
    P = (ctx && ctx.data && ctx.data.practice) || {};
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = html();
  }

  function unmount(host) {
    const r = host || root;
    if (r) {
      r.innerHTML = '';
      delete r.dataset.wbModule;
      delete r.dataset.wbSlot;
    }
    root = null;
    P = null;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function S() { return P.state || {}; }
  function QUIZ() { return P.quiz || []; }
  function BOARDS() { return P.boards || []; }
  function qById(id) { return P.quizById ? P.quizById(id) : null; }
  function qSubject(q) { return P.quizSubject ? P.quizSubject(q) : '其他'; }
  function qBoard(q) { return P.quizBoardName ? P.quizBoardName(q) : '跨板块'; }
  function answerText(q) { return P.quizAnswerText ? P.quizAnswerText(q) : ''; }
  function stats() { return P.stats || {}; }
  function wrongCauses() { return P.wrongCauses || []; }
  function causeHint(c) { return (P.wrongCauseHints || {})[c] || ''; }

  function setupHtml() {
    const st = stats();
    const s = S();
    const all = QUIZ();
    const meta = P.quizCounts || {};
    const obj = meta.objective != null ? meta.objective : all.filter(q => q.type !== '主观').length;
    const sub = meta.subjective != null ? meta.subjective : all.filter(q => q.type === '主观').length;
    const resume = s.session && !s.session.finished
      ? `<div class="quiz-feedback"><b>上次练到第 ${s.session.idx + 1} / ${s.session.ids.length} 题</b><p>记录已保存在本机。继续做完，正确率会自动回写今日任务。</p><div class="quiz-actions"><button class="btn small" data-action="practice-resume">继续上次</button><button class="btn ghost small" data-action="practice-drop">放弃本组</button></div></div>`
      : '';
    const weak = Object.entries(s.wrong || {})
      .map(([id, w]) => ({ q: qById(id), w }))
      .filter(x => x.q)
      .sort((a, b) => (b.w.count || 0) - (a.w.count || 0))
      .slice(0, 4);
    const bySubject = P.quizBySubject || {};
    const subjects = ['语文', '数学', '英语', '物理', '化学', '生物'].filter(x => (bySubject[x] || 0) > 0);
    return `<div class="practice-grid">
      <div class="card">
        <div class="section-title"><h2>开始一组</h2><p>本机判分 · 不联网 · 记录可导出</p></div>
        ${resume}
        <div class="quiz-mini-stats">
          <div><span>客观题</span><b>${obj}</b></div>
          <div><span>主观题</span><b>${sub}</b></div>
          <div><span>累计正确率</span><b>${st.answered ? st.pct + '%' : '—'}</b></div>
        </div>
        <div class="quiz-actions">
          <button class="btn" data-action="practice-start" data-limit="10">混合 10 题</button>
          <button class="btn ghost" data-action="practice-start" data-limit="10" data-wrong="1">错题重练</button>
          <button class="btn ghost" data-action="practice-start" data-limit="5" data-subjective="1">主观专项</button>
        </div>
        <div class="section-title" style="margin-top:18px"><h2>按学科</h2><p>题库按学科分片，点到哪科才加载哪科</p></div>
        <div class="quiz-actions">
          ${subjects.map(x => `<button class="btn ghost small" data-action="practice-start" data-subject="${esc(x)}" data-limit="10">${esc(x)} · ${P.quizBySubject[x]} 题</button>`).join('')}
        </div>
        ${weak.length ? `<div class="section-title" style="margin-top:18px"><h2>薄弱点</h2><p>按错题次数排序</p></div><div class="chip-row">${weak.map(x => `<button class="chip" data-action="practice-wrong-retry" data-id="${esc(x.q.no)}">${esc(qBoard(x.q))} · ${x.w.count || 1}</button>`).join('')}</div>` : ''}
      </div>
      <div class="card">
        <div class="section-title"><h2>按板块</h2><p>${COUNT.boards} 个板块；无题的板块自动回退到学科</p></div>
        <label class="field"><span>选择板块</span><select id="practiceBoard">${BOARDS().map(b => `<option value="${esc(b.id)}">${esc(b.subject)} · ${esc(b.title)} · ${b.count} 卡</option>`).join('')}</select></label>
        <div class="quiz-actions"><button class="btn small" data-action="practice-start-board">练这个板块</button><button class="btn ghost small" data-action="practice-tab" data-tab="wrong">看错题本</button></div>
        <div class="mini" style="margin-top:14px">
          <div class="mini-row"><span>累计作答</span><b>${st.answered} 题</b></div>
          <div class="mini-row"><span>错题本</span><b>${st.wrong} 道</b></div>
          <div class="mini-row"><span>今日</span><b>${st.today} 题</b></div>
        </div>
      </div>
    </div>`;
  }

  function questionHtml() {
    const s = S().session;
    const q = s && qById(s.ids[s.idx]);
    if (!q) return `<div class="practice-empty">题目不存在，可能题库已更新。</div>`;
    const answered = s.answers[q.no];
    const shown = s.shown[q.no];
    const options = q.type === '判断'
      ? [['A', q.a || '正确'], ['B', q.b || '错误']]
      : (q.opts || []).map((text, i) => [String.fromCharCode(65 + i), text]);
    const pct = Math.round((s.idx + (answered ? 1 : 0)) / s.ids.length * 100);
    const optsHtml = options.map(([letter, text]) => {
      let cls = 'quiz-opt';
      if (answered) {
        if (String(letter) === String(q.ans)) cls += ' correct';
        else if (String(letter) === String(answered.choice)) cls += ' wrong';
      }
      return `<button class="${cls}" data-action="practice-answer" data-choice="${esc(letter)}" ${answered ? 'disabled' : ''}><span class="letter">${esc(letter)}</span><span>${esc(text)}</span></button>`;
    }).join('');
    let feedback = '';
    if (answered) {
      const good = answered.correct;
      feedback = `<div class="quiz-feedback ${good ? 'good' : 'bad'}">
        <b>${good ? '答对了' : '答错了'}${q.type === '主观' ? '' : ' · 正确答案 ' + esc(answerText(q))}</b>
        ${q.ans ? `<p class="ans-line">${esc(q.ans)}</p>` : ''}
        ${q.exp ? `<p>${esc(q.exp)}</p>` : ''}
      </div>`;
    } else if (q.type === '主观') {
      feedback = !shown
        ? `<div class="quiz-feedback"><b>主观题 · 先自己写要点</b><p>写完再对照参考答法自评。参考答法由原 ref 整理，不是官方标准答案。</p><div class="quiz-actions"><button class="btn small" data-action="practice-show-answer">对照参考答法</button></div></div>`
        : `<div class="quiz-feedback good"><b>参考答法 · ${esc(q.ansStatus || 'ref-derived')}</b><p class="ans-line">${esc(q.ans || q.ref || '')}</p><p>${esc(q.exp || '')}</p><div class="quiz-actions"><button class="btn small" data-action="practice-self" data-correct="1">答到要点</button><button class="btn ghost small" data-action="practice-self" data-correct="0">未答到</button></div></div>`;
    }
    return `<div class="quiz-head">
      <div class="meta"><span class="pill blue">${esc(q.type)}</span><span class="pill">${esc(qSubject(q))} · ${esc(qBoard(q))}</span></div>
      <div class="actions"><span class="pill">${s.idx + 1} / ${s.ids.length}</span><button class="btn ghost small" data-action="practice-drop">结束本组</button></div>
    </div>
    <div class="quiz-progress"><i style="width:${pct}%"></i></div>
    <h2 class="quiz-q">${esc(q.q)}</h2>
    ${options.length ? `<div class="quiz-opts">${optsHtml}</div>` : ''}
    ${feedback}
    <div class="quiz-actions">
      ${answered ? `<button class="btn" data-action="practice-next">${s.idx >= s.ids.length - 1 ? '看本组结果' : '下一题'}</button>` : ''}
      ${q.type === '主观' && !answered ? `<span class="footnote">主观题不自动判分，按要点自评。</span>` : ''}
    </div>`;
  }

  function summaryHtml() {
    const s = S().session;
    const total = s.ids.length;
    const score = s.score || 0;
    const pct = s.pct || 0;
    const entries = Object.entries(s.answers || {}).map(([id, rec]) => ({ q: qById(id), rec })).filter(x => x.q);
    const missed = entries.filter(x => !x.rec.correct);
    const task = s.taskId ? (P.tasks || []).find(t => t.id === s.taskId) : null;
    return `<div class="quiz-summary">
      <div class="kicker">本组完成 · ${esc(new Date().toLocaleString('zh-CN'))}</div>
      <div class="score">${score}<small> / ${total}</small></div>
      <div class="pill ${pct >= 60 ? 'teal' : 'amber'}">正确率 ${pct}%</div>
      <p>${pct >= 60 ? '达到 60% 阈值。' : '低于 60% 阈值，建议看错题后再来一组。'}${task ? (task.done ? ' 今日任务已标记完成。' : ' 今日任务尚未完成，达到 60% 会自动回写。') : ''}</p>
      ${missed.length ? `<div style="text-align:left;margin-top:14px"><div class="section-title"><h2>本组错题</h2><p>${missed.length} 道</p></div>${missed.slice(0, 8).map(x => `<div class="wrong-item"><div class="meta"><span class="pill">${esc(x.q.type)}</span><span class="pill">${esc(qBoard(x.q))}</span></div><div class="q">${esc(x.q.q)}</div></div>`).join('')}</div>` : `<p>本组没有错题。</p>`}
      <div class="quiz-actions" style="justify-content:center">
        <button class="btn" data-action="practice-retry">重练本组</button>
        <button class="btn ghost" data-action="practice-start" data-limit="10">换一组</button>
        <button class="btn ghost" data-action="practice-tab" data-tab="wrong">看错题本</button>
        <button class="btn ghost" data-action="practice-tab" data-tab="progress">看进度</button>
      </div>
    </div>`;
  }

  function wrongHtml() {
    const s = S();
    const rows = Object.entries(s.wrong || {})
      .map(([id, w]) => ({ q: qById(id), w }))
      .filter(x => x.q)
      .sort((a, b) => (b.w.lastAt || 0) - (a.w.lastAt || 0));
    if (!rows.length) return `<div class="practice-empty">错题本是空的。做一组题，答错会自动进来。</div>`;
    return `<div class="quiz-head"><div class="meta"><span class="pill amber">${rows.length} 道错题</span><span class="pill">连续答对 2 次自动移出</span></div><div class="actions"><button class="btn ghost small" data-action="practice-start" data-limit="10" data-wrong="1">全部重练</button></div></div>
      ${rows.map(({ q, w }) => `<div class="wrong-item">
        <div class="meta"><span class="pill blue">${esc(q.type)}</span><span class="pill">${esc(qSubject(q))} · ${esc(qBoard(q))}</span><span class="pill">错 ${w.count || 1} 次</span><span class="pill">${w.lastAt ? new Date(w.lastAt).toLocaleDateString('zh-CN') : ''}</span></div>
        <div class="q">${esc(q.q)}</div>
        <div class="chip-row">${wrongCauses().map(c => `<button class="chip ${w.cause === c ? 'on' : ''}" data-action="practice-cause" data-id="${esc(q.no)}" data-cause="${c}" title="${esc(causeHint(c))}">${c}</button>`).join('')}</div>
        ${w.cause && (w.trigger || causeHint(w.cause)) ? `<p class="footnote wrong-trigger">下一次触发条件：${esc(w.trigger || causeHint(w.cause))}</p>` : ''}
        <div class="quiz-actions"><button class="btn small" data-action="practice-wrong-retry" data-id="${esc(q.no)}">重练这题</button><button class="btn ghost small" data-action="practice-wrong-remove" data-id="${esc(q.no)}">移出错题</button></div>
      </div>`).join('')}`;
  }

  function progressHtml() {
    const st = stats();
    const s = S();
    const hist = s.history || [];
    const bySubject = {};
    hist.forEach(x => { const k = x.subject || '其他'; bySubject[k] = bySubject[k] || { n: 0, c: 0 }; bySubject[k].n++; if (x.correct) bySubject[k].c++; });
    const byBoard = {};
    hist.forEach(x => { const b = qBoard(qById(x.no)); if (!b) return; byBoard[b] = byBoard[b] || { n: 0, c: 0 }; byBoard[b].n++; if (x.correct) byBoard[b].c++; });
    const weakBoards = Object.entries(byBoard).map(([name, v]) => ({ name, ...v, pct: v.n ? Math.round(v.c / v.n * 100) : 0 })).filter(x => x.n >= 2).sort((a, b) => a.pct - b.pct).slice(0, 6);
    const causes = {};
    Object.values(s.wrong || {}).forEach(w => { if (w.cause) causes[w.cause] = (causes[w.cause] || 0) + 1; });
    return `<div class="quiz-mini-stats">
        <div><span>累计作答</span><b>${st.answered}</b></div>
        <div><span>正确率</span><b>${st.answered ? st.pct + '%' : '—'}</b></div>
        <div><span>错题本</span><b>${st.wrong}</b></div>
      </div>
      <div class="practice-grid">
        <div class="card">
          <div class="section-title"><h2>学科正确率</h2><p>只统计本机作答</p></div>
          <div class="progress-bars">${Object.entries(bySubject).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `<div class="progress-bar-row"><span>${esc(k)}</span><i><em style="width:${v.n ? Math.round(v.c / v.n * 100) : 0}%"></em></i><span>${v.n ? Math.round(v.c / v.n * 100) : 0}% · ${v.n}题</span></div>`).join('') || '<div class="practice-empty">还没有作答记录。</div>'}</div>
        </div>
        <div class="card">
          <div class="section-title"><h2>薄弱板块</h2><p>至少作答 2 题</p></div>
          ${weakBoards.length ? `<div class="progress-bars">${weakBoards.map(x => `<div class="progress-bar-row"><span title="${esc(x.name)}">${esc(x.name)}</span><i><em style="width:${x.pct}%"></em></i><span>${x.pct}%</span></div>`).join('')}</div>` : '<div class="practice-empty">样本还不够，再练几组。</div>'}
          ${Object.keys(causes).length ? `<div class="section-title" style="margin-top:12px"><h2>错因分布</h2><p>已标注的错题</p></div><div class="chip-row">${Object.entries(causes).map(([c, n]) => `<span class="chip on">${esc(c)} · ${n}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="card">
        <div class="section-title"><h2>最近作答</h2><p>最多显示 10 条</p></div>
        ${hist.slice(0, 10).map(x => { const q = qById(x.no); return `<div class="history-row"><b>${esc(q ? q.q : x.no)}</b><span class="pill ${x.correct ? 'teal' : 'rose'}">${x.correct ? '对' : '错'}</span><span>${new Date(x.at).toLocaleString('zh-CN')}</span></div>`; }).join('') || '<div class="practice-empty">还没有作答记录。</div>'}
        <div class="quiz-actions"><button class="btn ghost small" data-action="practice-export">导出练习记录</button><button class="btn ghost small" data-action="practice-tab" data-tab="do">回到做题</button></div>
      </div>`;
  }

  function html() {
    const st = stats();
    const s = S();
    const meta = P.quizCounts || {};
    const active = s.session && !s.session.finished ? s.session : null;
    const loadingCurrent = active && !qById(active.ids[active.idx]);
    const loadingList = (s.tab === 'wrong' || s.tab === 'progress') && !P.quizAllLoaded;
    const loading = !!(loadingCurrent || loadingList);
    const body = loading ? '<div class="card"><h3>题库正在载入</h3><p class="footnote">题目按学科分片按需读取，读完后自动出现。</p></div>'
      : s.tab === 'wrong' ? wrongHtml()
      : s.tab === 'progress' ? progressHtml()
      : (s.session ? (s.session.finished ? summaryHtml() : questionHtml()) : setupHtml());
    return `<section class="page">
      <div class="page-head">
        <div><div class="kicker">练习 · 本机</div><h1>练习</h1><div class="sub">${COUNT.quiz} 道题全部在本地。客观题即时判分，主观题对照 ref-derived 参考答法自评；错题、正确率、任务完成都写回本机。</div></div>
        <div class="actions"><span class="pill blue">${meta.objective != null ? meta.objective : '—'} 客观</span><span class="pill amber">${meta.subjective != null ? meta.subjective : '—'} 主观</span><span class="pill teal">正确率 ${st.answered ? st.pct + '%' : '—'}</span><span class="pill rose">错题 ${st.wrong}</span><button class="pill" data-action="open-toolbox">学科练习入口 ↗</button></div>
      </div>
      <div class="practice-tabs">
        <button class="${s.tab === 'do' ? 'on' : ''}" data-action="practice-tab" data-tab="do">做题</button>
        <button class="${s.tab === 'wrong' ? 'on' : ''}" data-action="practice-tab" data-tab="wrong">错题本 ${st.wrong ? `<span class="count">${st.wrong}</span>` : ''}</button>
        <button class="${s.tab === 'progress' ? 'on' : ''}" data-action="practice-tab" data-tab="progress">进度</button>
      </div>
      <div class="practice-shell">${body}</div>
    </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
