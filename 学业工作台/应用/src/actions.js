
function planMinutes(start, end){
  const toMin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : -1; };
  const a = toMin(start), b = toMin(end);
  return b > a ? Math.max(5, Math.min(180, b - a)) : 15;
}
function planToTask(planId, deferSave){
  const plan = (window.WB?.dayPlan?.list?.() || []).find(x => x.id === planId);
  if (!plan) return { error: '这节安排不在今日课表里' };
  if (state.tasks.some(t => t.planId === plan.id)) return { error: '这节已经转成任务了' };
  const task = {
    id: 'u-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
    title: plan.title,
    subject: plan.subject,
    planId: plan.id,
    boardId: '',
    cardId: '',
    method: '',
    minutes: planMinutes(plan.start, plan.end),
    note: `${plan.start}–${plan.end} · 来自今日课表`,
    day: wbTodayKey(), startedAt: 0, doneAt: 0,
    done: false
  };
  state.tasks.push(task);
  if (!deferSave) saveTasks();
  return { task };
}

function handleAction(el){
  const action = el.dataset.action;
  if (action === 'close-drawer') return closeDrawer();
  if (action === 'ls-start') {
    if (!window.WB || !WB.LS) return;
    const res = WB.LS.command.startAction(el.dataset.id || '');
    if (!res.ok) { toast(res.error || '这一步暂时不能启动'); render(); return; }
    closeDrawer(); navigate('lesson'); toast((res.resumed ? '继续：' : '开始：') + res.block.title);
    return;
  }
  if (action === 'ls-start-sec') {
    if (!window.WB || !WB.LS) return;
    const res = WB.LS.command.startSection(el.dataset.sec || '', el.dataset.mode || 'lesson');
    if (!res.ok) { toast(res.error || '这一节暂时不能启动'); return; }
    closeDrawer(); navigate('lesson'); toast('开始：' + res.block.title);
    return;
  }
  if (action === 'ls-resume-block') {
    if (!window.WB || !WB.LS) return;
    const res = WB.LS.command.resumeBlock(el.dataset.id || '');
    if (!res.ok) { toast(res.error || '这个学习块暂时不能继续'); return; }
    closeDrawer(); navigate('lesson'); toast('继续：' + res.block.title);
    return;
  }
  if (action === 'ls-quick') {
    if (!window.WB || !WB.LS) return;
    const kind = el.dataset.kind || '';
    if (kind === 'resume' && !WB.LS.query.quickAction('resume')) {
      const last = WB.router && WB.router.last ? WB.router.last() : null;
      if (last && last.view && last.key !== 'today' && last.key !== 'lesson' && last.hash) { location.hash = last.key; toast('回到上次：' + (last.title || last.hash)); return; }
      toast('还没有上次的学习记录，先选上面一件开始');
      return;
    }
    const res = WB.LS.command.startQuick(kind);
    if (!res.ok) {
      if (kind === 'error') { closeDrawer(); navigate('practice'); toast('当前没有错题记录，先练几题'); return; }
      toast(res.error || '这一项暂时不能开始'); return;
    }
    closeDrawer(); navigate('lesson'); toast(res.block.title);
    return;
  }
  if (action === 'ls-review-only') {
    if (!window.WB || !WB.LS) return;
    const target = WB.LS.query.nextActions({ limit: 12 }).find(function (a) { return a.kind === 'review'; });
    if (!target) { toast('今天没有到期复习'); return; }
    const res = WB.LS.command.startBlock(target);
    if (!res.ok) { toast(res.error || '暂时不能开始复习'); return; }
    closeDrawer(); navigate('lesson'); toast(target.title);
    return;
  }
  if (action === 'ls-low') {
    if (!window.WB || !WB.LS) return;
    const res = WB.LS.command.startQuick('low');
    if (!res.ok) { toast(res.error || '暂时不能开始'); return; }
    closeDrawer(); navigate('lesson'); toast('低精力模式：' + res.block.title);
    return;
  }
  if (action === 'ls-minutes') {
    if (!window.WB || !WB.LS) return;
    WB.LS.command.setPrefs({ minutes: Number(el.dataset.value) || 25 }); render(); toast('可用时长：' + (el.dataset.value || 25) + ' 分钟');
    return;
  }
  if (action === 'ls-energy') {
    if (!window.WB || !WB.LS) return;
    WB.LS.command.setPrefs({ energy: el.dataset.value || 'mid' }); render(); toast('精力：' + ({ low: '低', mid: '一般', high: '好' }[el.dataset.value] || '一般'));
    return;
  }
  if (action === 'ls-shuffle') {
    if (!window.WB || !WB.LS) return;
    WB.LS.command.swap(); render();
    return;
  }
  if (action === 'ls-dismiss') {
    if (!window.WB || !WB.LS) return;
    const st = WB.LS.store(); if (!st) return;
    const day = st.localDateStr();
    const prefs = st.readPrefs();
    const map = Object.assign({}, prefs.dismissed || {});
    const list = (map[day] || []).slice();
    if (list.indexOf(el.dataset.id) < 0) list.push(el.dataset.id);
    map[day] = list.slice(-30);
    st.savePrefs({ dismissed: map }); render(); toast('今天先移除这一块');
    return;
  }
  if (action === 'ls-move') {
    if (!window.WB || !WB.LS) return;
    const ids = Array.from(document.querySelectorAll('[data-action-id]')).map(function (x) { return x.dataset.actionId; });
    const id = el.dataset.id || '';
    const i = ids.indexOf(id);
    const j = i + (Number(el.dataset.dir) || 0);
    if (i < 0 || j < 0 || j >= ids.length) return;
    const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
    WB.LS.command.setPrefs({ mainOrder: ids }); render();
    return;
  }
  if (action === 'ls-quick-note') {
    if (!window.WB || !WB.LS) return;
    const input = document.getElementById('lsQuickNote');
    const text = input ? String(input.value || '').trim() : '';
    if (!text) { toast('先写一句再记'); if (input) input.focus(); return; }
    WB.LS.command.quickNote(text, { source: 'quick' }, 'ALL');
    if (window.WB.quickNotes && WB.quickNotes.add) WB.quickNotes.add(text, 'ALL', 'point', []);
    if (input) input.value = '';
    render(); toast('已记到速记本');
    return;
  }
  if (action === 'ls-step') {
    if (!window.WB || !WB.LS) return;
    const res = WB.LS.command.step(Number(el.dataset.step) || 0);
    if (!res.ok) { toast(res.error || '不能切换步骤'); return; }
    render();
    return;
  }
  if (action === 'ls-node') {
    if (!window.WB || !WB.LS) return;
    const res = WB.LS.command.nodeCheck(el.dataset.node || '', el.dataset.state || '');
    if (!res.ok) { toast(res.error || '标记失败'); return; }
    render();
    return;
  }
  if (action === 'ls-card-recall') {
    if (!window.WB || !WB.LS) return;
    const id = el.dataset.card || '', value = el.dataset.value || '';
    const item = WB.LS.query.dueQueue({}).find(function (d) { return d.cardId === id; }) || {};
    const res = WB.LS.command.cardRecall(id, value, { secId: item.secId || '', subject: item.subjectCode || '' });
    if (!res.ok) { toast(res.error || '标记失败'); return; }
    render(); toast('已标：' + ({ remembered: '记住了', fuzzy: '模糊', forgot: '没记住' }[value] || value));
    return;
  }
  if (action === 'ls-practice' || action === 'ls-practice-review') {
    if (!window.WB) return;
    const block = WB.LS && WB.LS.query && WB.LS.query.current ? WB.LS.query.current() : null;
    const refs = block && block.targetRefs ? block.targetRefs : {};
    window.WB.practiceIntent = action === 'ls-practice-review'
      ? { mode: 'review' }
      : { mode: 'follow', secId: refs.secId || '', typeId: el.dataset.type || '' };
    navigate('practice');
    return;
  }
  if (action === 'ls-finish') {
    if (!window.WB || !WB.LS) return;
    const block = WB.LS.query.current();
    if (!block) { toast('没有进行中的学习'); return; }
    const closeEl = document.getElementById('lessonCloseNote');
    const qEl = document.getElementById('lessonQuestion');
    const q = qEl ? String(qEl.value || '').trim() : '';
    const note = (closeEl && String(closeEl.value || '').trim()) || q;
    const refs = block.targetRefs || {};
    if (q) {
      WB.LS.command.quickNote(q, { secId: refs.secId || '', source: 'question' }, refs.subject || 'ALL');
      if (window.WB.quickNotes && WB.quickNotes.add) WB.quickNotes.add(q, refs.subject || 'ALL', 'point', []);
    }
    if (note && block.kind === 'maintain' && window.WB.quickNotes && WB.quickNotes.add) WB.quickNotes.add(note, refs.subject || 'ALL', 'review', []);
    const res = WB.LS.command.finishBlock({ result: el.dataset.result || 'done', note: note });
    if (!res.ok) { toast(res.error || '收口失败'); return; }
    const nextLabel = res.next ? ' 下一步：' + res.next.title : '';
    navigate('today');
    toast((res.block.status === 'done' ? '已收口：' : '已记下：') + res.block.title + nextLabel);
    return;
  }
  if (action === 'toggle-focus') {
    document.body.classList.toggle('focus-mode');
    render();
    toast(document.body.classList.contains('focus-mode') ? '专注模式已开；按 Esc 退出' : '已退出专注模式');
    return;
  }
  if (action === 'open-global-note') {
    openDrawer('<button class="close" data-action="close-drawer">关闭</button><div class="kicker">快速记一笔</div><h2>一句话就够</h2><p class="footnote">记卡点、错因、待办或复盘；会同时写入速记本与学习证据。</p><textarea id="globalNoteText" class="ls-textarea" rows="4" maxlength="500" placeholder="例如：数学 4.1 分数指数幂互化总是颠倒位置" autocomplete="off"></textarea><div class="actions" style="margin-top:10px"><button class="btn" data-action="global-note-save">记下</button></div>');
    setTimeout(function () { const n = document.getElementById('globalNoteText'); if (n) n.focus(); }, 30);
    return;
  }
  if (action === 'global-note-save') {
    if (!window.WB || !WB.LS) return;
    const box = document.getElementById('globalNoteText');
    const text = box ? String(box.value || '').trim() : '';
    if (!text) { toast('先写一句再记'); if (box) box.focus(); return; }
    WB.LS.command.quickNote(text, { source: 'global' }, 'ALL');
    if (window.WB.quickNotes && WB.quickNotes.add) WB.quickNotes.add(text, 'ALL', 'point', []);
    closeDrawer();
    if (state.view === 'today' || state.view === 'progress') render();
    toast('已记到速记本');
    return;
  }
  if (action === 'exam-toggle') {
    if (!window.WB || !WB.LS) return;
    const before = WB.LS.store().readPrefs();
    WB.LS.command.setPrefs({ examOpen: !before.examOpen });
    render();
    if (!before.examOpen) {
      requestAnimationFrame(function () { const p = document.querySelector('[data-exam-panel]'); if (p) p.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    }
    return;
  }
  if (action === 'exam-save') {
    if (!window.WB || !WB.LS) return;
    const root = el.closest('[data-exam-panel]') || document;
    const dateEl = root.querySelector('#examDate');
    const date = dateEl ? String(dateEl.value || '').trim() : '';
    if (!date) { toast('先选考试日期'); if (dateEl) dateEl.focus(); return; }
    const subjects = Array.from(root.querySelectorAll('input[name="examSubject"]:checked')).map(function (x) { return x.value; });
    if (!subjects.length) { toast('至少选一科'); return; }
    const weights = {};
    subjects.forEach(function (c) {
      const sel = root.querySelector('select[name="examWeight-' + c + '"]');
      weights[c] = sel ? (Number(sel.value) || 1) : 1;
    });
    WB.LS.command.setPrefs({ examPlan: { date: date, subjects: subjects, weights: weights, scope: 'required' }, examOpen: true });
    render();
    const dl = WB.examMode && WB.examMode.daysLeft ? WB.examMode.daysLeft(date) : null;
    toast(dl != null ? (dl >= 0 ? '备考计划已保存：还有 ' + dl + ' 天' : '备考计划已保存') : '备考计划已保存');
    return;
  }
  if (action === 'exam-practice') {
    if (!window.WB) return;
    window.WB.practiceIntent = { mode: 'follow', secId: el.dataset.sec || '', typeId: el.dataset.type || '' };
    navigate('practice');
    return;
  }
  if (action === 'exam-paper') {
    if (!window.WB || !WB.LS) return;
    const limit = Math.max(1, Math.min(20, Number(el.dataset.limit) || 5));
    const res = WB.LS.query.examPaper({ limit: limit });
    if (!res || !res.ids || !res.ids.length) { toast('当前范围内没有可组成回炉卷的题：先做几题跟课练或错题'); return; }
    window.WB.practiceIntent = { mode: 'review', ids: res.ids, title: '备考回炉卷', paper: true, subject: '' };
    navigate('practice');
    return;
  }
  if (action === 'exam-checklist') {
    if (!window.WB || !WB.LS || !WB.LS.query) return;
    const res = WB.LS.query.examChecklist({});
    if (!res || !res.markdown) { toast('清单暂时生成失败'); return; }
    const blob = new Blob([res.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = res.filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
    toast('已导出 ' + res.filename);
    return;
  }
  if (action === 'exam-copy-checklist') {
    if (!window.WB || !WB.LS || !WB.LS.query) return;
    const res = WB.LS.query.examChecklist({});
    if (!res || !res.markdown) { toast('清单暂时生成失败'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(res.markdown).then(function () { toast('已复制考前清单 Markdown'); }, function () { toast('复制失败，请改用「导出清单」'); });
    } else {
      toast('当前环境不能直接复制，请改用「导出清单」');
    }
    return;
  }
  if (action === 'progress-tab') {
    if (window.WB && WB.LS) WB.LS.command.setPrefs({ progressTab: el.dataset.tab === 'archive' ? 'archive' : 'status' });
    render(); return;
  }
  if (action === 'progress-subject') {
    const code = el.dataset.code || 'SX';
    if (window.WB && WB.LS) WB.LS.command.setPrefs({ progressSubject: code });
    if (window.WB && WB.learningState) WB.learningState.setLastSubject(code);
    render(); return;
  }
  if (action === 'open-kn-sec') {
    const kCode = el.dataset.code || '';
    const kCi = Number(el.dataset.ci) || 0;
    const kSi = Number(el.dataset.si) || 0;
    window.__knState = { code: kCode, ci: kCi, si: kSi };
    if (WB.learningState) { WB.learningState.setPos(kCode, kCi, kSi, 'visit'); WB.learningState.setLastSubject(kCode); }
    if (state.view !== 'knowledge') {
      state.view = 'knowledge';
      try { if (location.hash !== '#knowledge') history.pushState(null, '', '#knowledge'); } catch (error) {}
    }
    render();
    return;
  }
  if (action === 'open-kn-method') {
    const code = el.dataset.code || '';
    const id = el.dataset.id || '';
    const pack = ((DATA.methods || {}).subjectMethods || []).find(p => p.code === code);
    const m = pack && (pack.items || []).find(x => x.id === id);
    if (!m) {
      const hit = ((DATA.methods || {}).methods || []).find(x => x.id === id);
      if (hit && typeof openMethod === 'function') openMethod(hit.id);
      return;
    }
    if (typeof openDrawer === 'function') {
      const r = m.recognition || {};
      const detailSteps = Array.isArray(m.stepsDetail) && m.stepsDetail.length ? m.stepsDetail : null;
      const stepsHtml = detailSteps
        ? `<ol>${detailSteps.map(x => `<li>${esc(x.action || '')}${x.key_point ? `<span class="footnote">（${esc(x.key_point)}）</span>` : ''}</li>`).join('')}</ol>`
        : ((m.steps || []).length ? `<ol>${m.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : '');
      const howTo = [m.type, r.force_pattern].filter(Boolean).join('；');
      openDrawer(`<button class="close" data-action="close-drawer">关闭</button>
        <div class="kicker">本科方法${SUBJECT_CODE[code] ? ' · ' + esc(SUBJECT_CODE[code]) : ''}</div>
        <h2>${esc(m.name || '')}</h2>
        <p>${esc(m.oneLine || '')}</p>
        ${(howTo || r.decision_rule) ? `<h3>怎么认</h3>${howTo ? `<p>${esc(howTo)}</p>` : ''}${r.decision_rule ? `<p class="footnote">判定：${esc(r.decision_rule)}</p>` : ''}` : ''}
        ${(m.useIn || []).length ? `<h3>什么时候用</h3><ul>${m.useIn.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${stepsHtml ? `<h3>照做步骤</h3>${stepsHtml}` : ''}
        ${(m.decisionPoints || []).length ? `<h3>判据</h3><ul>${m.decisionPoints.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${m.formula ? `<h3>公式</h3><p>${esc(m.formula)}</p>` : ''}
        ${(r.distinguish_from || []).length ? `<h3>易混</h3><ul>${r.distinguish_from.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${(m.pitfalls || []).length ? `<h3>避坑</h3><ul>${m.pitfalls.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : (m.failure ? `<h3>避坑</h3><p>${esc(m.failure)}</p>` : '')}
        ${m.sourcePage ? `<p class="footnote">出处：${esc(m.sourcePage)}${m.sourceAnchor ? ' · ' + esc(m.sourceAnchor) : ''}</p>` : ''}`);
    }
    return;
  }
  if (action === 'open-recite') {
    if (typeof closeDrawer === 'function') closeDrawer();
    const title = decodeURIComponent(el.dataset.title || '');
    const codeAttr = el.dataset.code || '';
    let code = ['YW', 'YY'].includes(codeAttr) ? codeAttr : 'YW';
    if (title && typeof tplsOf === 'function') {
      const hit = ['YW', 'YY'].find(c => tplsOf(c).some(t => t.title === title));
      if (hit) code = hit;
    }
    state.subjectPage = code;
    state.subject = SUBJECT_CODE[code];
    state.secFocus = 'recite';
    state.view = 'subject';
    if (WB.learningState) WB.learningState.setLastSubject(code);
    window.__reciteFocusTitle = title;
    window.__bibeiFilter = 'all';
    try { if (location.hash !== '#/subject/' + code + '/recite') history.pushState(null, '', '#/subject/' + code + '/recite'); } catch (error) {}
    render();
    window.scrollTo({ top: 0, behavior: motionBehavior() });
    return;
  }
  if (action === 'toggle-kn-browse') {
    const tri = el.closest('.kn-tri');
    const browse = tri && tri.querySelector('.kn-browse');
    if (!browse) return;
    const folded = browse.classList.toggle('is-nav-folded');
    if (tri) tri.classList.toggle('is-nav-folded', folded);
    el.textContent = folded ? '›' : '‹';
    el.setAttribute('aria-expanded', String(!folded));
    el.title = folded ? '展开目录' : '收起目录';
    try { localStorage.setItem('sz-prefs-kn-browse-fold-v1', folded ? '1' : '0'); } catch (error) {}
    return;
  }
  if (action === 'open-map') {
    const code = el.dataset.code || '';
    const ci = el.dataset.ci, si = el.dataset.si;
    location.hash = '#map' + (code ? '/' + code + (ci !== undefined && ci !== '' ? '/' + (Number(ci) + 1) + (si !== undefined && si !== '' ? '/' + (Number(si) + 1) : '') : '') : '');
    return;
  }
  if (action === 'open-settings') { closeDrawer(); openStyleSettings(); return; }
  if (action === 'element-open' || action === 'element-step') { openElement(el.dataset.z); return; }
  if (action === 'periodic-cat') {
    state.periodic.category = el.dataset.cat || 'all';
    render(); return;
  }
  if (action === 'periodic-focus') {
    state.periodic.focus = !state.periodic.focus;
    render(); return;
  }
  if (action === 'toggle-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (t) { t.done = !t.done; t.doneAt = t.done ? Date.now() : 0; if (t.done && !t.day) t.day = wbTodayKey(); if (t.planId && window.WB?.dayPlan?.setDone) window.WB.dayPlan.setDone(t.planId, t.done); saveTasks(); render(); }
    return;
  }
  if (action === 'add-task') { openTaskEditor(); return; }
  if (action === 'edit-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (t) openTaskEditor(t);
    return;
  }
  if (action === 'carry-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    t.day = wbTodayKey(); saveTasks(); render(); toast('已带入今天');
    return;
  }
  if (action === 'carry-all') {
    const day = wbTodayKey();
    const old = state.tasks.filter(t => !t.done && wbTaskDay(t) < day);
    if (!old.length) return toast('没有遗留任务');
    if (old.length > 10 && el.dataset.carryConfirm !== '1') {
      el.dataset.carryConfirm = '1';
      el.textContent = '确认带入全部 ' + old.length + ' 项';
      toast('遗留任务有 ' + old.length + ' 项，建议先挑 2–3 件；再点一次可全部带入');
      return;
    }
    old.forEach(t => { t.day = day; });
    saveTasks(); render(); toast('已带入今天的遗留任务 ' + old.length + ' 项');
    return;
  }
  if (action === 'rec-to-task') {
    const subject = el.dataset.subject || 'ALL';
    const title = (el.dataset.title || '').trim();
    if (!title) return toast('这条推荐没写可做的事');
    const key = subject + '|' + title;
    if (state.tasks.some(t => t.recKey === key && !t.done)) return toast('这条推荐已经在今日任务里');
    state.tasks.push({ id: 'r-' + Date.now().toString(36), title, subject, boardId: '', cardId: '', method: el.dataset.method || '', minutes: 15, note: '来自今日推进', recKey: key, day: wbTodayKey(), startedAt: 0, doneAt: 0, done: false });
    saveTasks(); render(); toast('已接到今日任务，点开始走对应方法');
    return;
  }
  if (action === 'qn-save') {
    const box = document.getElementById('qnText');
    const text = (box?.value || '').trim();
    const files = Array.from(document.getElementById('qnFiles')?.files || []);
    if (!text && !files.length) { toast('写一句学习速记，或先选要收录的文件'); if (box) box.focus(); return; }
    const subject = document.getElementById('qnSubject')?.value || 'ALL';
    const kind = document.getElementById('qnKind')?.value || 'point';
    const note = window.WB?.quickNotes ? window.WB.quickNotes.add(text, subject, kind, files) : null;
    if (!note) return toast('这条没存上，请再试一次');
    render();
    setTimeout(() => { const nextBox = document.getElementById('qnText'); if (nextBox) nextBox.focus(); }, 0);
    const nAtt = (note.attachments || []).length;
    toast(nAtt ? `已记下速记，收录 ${nAtt} 个文件` : '已记下这条速记');
    return;
  }
  if (action === 'qn-open-file') {
    const noteId = el.dataset.id || '';
    const fileId = el.dataset.file || '';
    if (!window.WB?.quickNotes?.getAttachment) return toast('附件读取没装载');
    window.WB.quickNotes.getAttachment(noteId, fileId).then(att => {
      if (!att) return toast('附件没找到');
      let url = '';
      let revoke = false;
      if (att.blob) { url = URL.createObjectURL(att.blob); revoke = true; }
      else if (att.preview) url = att.preview;
      else if (att.text) { url = URL.createObjectURL(new Blob([att.text], { type: 'text/plain;charset=utf-8' })); revoke = true; }
      if (!url) return toast('附件文件已不在本机，只剩文件名');
      const a = document.createElement('a');
      a.href = url;
      a.download = att.name || '附件';
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('已下载附件：' + (att.name || ''));
    }).catch(() => toast('读取附件失败'));
    return;
  }
  if (action === 'qn-toggle') {
    if (window.WB?.quickNotes?.toggle(el.dataset.id || '')) render();
    return;
  }
  if (action === 'qn-del') {
    const id = el.dataset.id || '';
    const notes = window.WB?.quickNotes ? window.WB.quickNotes.list() : [];
    if (!notes.some(n => n.id === id)) return;
    if (!confirm('删除这条速记？')) return;
    window.WB.quickNotes.remove(id);
    render();
    toast('已删除速记');
    return;
  }
  if (action === 'qn-copy') {
    const text = window.WB?.quickNotes ? window.WB.quickNotes.markdown(true) : '';
    if (!text) return toast('没有待补录的速记');
    const count = window.WB.quickNotes.list().filter(n => !n.done).length;
    const ok = () => toast('已复制 ' + count + ' 条待补录速记，粘贴给 AI 即可');
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const copied = document.execCommand('copy');
        ta.remove();
        return copied;
      } catch (e) { return false; }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(() => { if (fallback()) ok(); else toast('复制失败，请改用导出 JSON'); });
    } else if (fallback()) ok();
    else toast('复制失败，请改用导出 JSON');
    return;
  }
  if (action === 'qn-export') {
    const notes = window.WB?.quickNotes ? window.WB.quickNotes.list() : [];
    if (!notes.length) return toast('还没有速记可导出');
    const payload = { schema: 'workbench-study-notes/v1', exportedAt: new Date().toISOString(), notes };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '学习速记-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('已导出速记 JSON');
    return;
  }
  if (action === 'plan-to-task') {
    const res = planToTask(el.dataset.id || '');
    if (res.error) return toast(res.error);
    render();
    toast('已把这节转成今日任务，点开始进入对应学科');
    return;
  }
  if (action === 'plan-to-tasks') {
    const list = (window.WB?.dayPlan?.list?.() || []).filter(x => !x.done);
    let added = 0;
    list.forEach(x => { if (!state.tasks.some(t => t.planId === x.id) && planToTask(x.id, true).task) added += 1; });
    if (added) saveTasks();
    render();
    if (!list.length) toast('今日课表里还没有待学的安排');
    else if (!added) toast('课表里的安排都已经在今日任务里');
    else toast(`已按课表加入 ${added} 项今日任务`);
    return;
  }
  if (action === 'checkin-submit') {
    const LS = WB.learningState;
    if (!LS || typeof LS.checkin !== 'function') { toast('学习进度模块还没加载（请刷新页面）'); return; }
    const wrap = el.closest('[data-checkin-wrap]') || document;
    const input = wrap.querySelector('.checkin-input');
    const raw = (input?.value || '').trim();
    const res = LS.checkin(raw);
    if (!res || !res.ok) return toast('没记上，请再试一次');
    render();
    toast('已打卡：' + (LS.SUBJECT_NAMES[res.subject] || '') + ' · ' + res.pos + (res.marked ? '（今日课表已勾完成）' : ''));
    return;
  }
  if (action === 'plan-from-week') {
    const LS = WB.learningState;
    if (!LS) { toast('学习进度模块还没加载（请刷新页面）'); return; }
    const slots = LS.slotsForToday();
    if (!slots.length) { toast('每周课表今天还没有课；先到学情页上传课表'); return; }
    const res = LS.applySlotsToToday(slots);
    toast('已按每周课表排入今日 ' + res.added + ' 节' + (res.skipped ? '，跳过重复 ' + res.skipped + ' 节' : ''));
    render();
    return;
  }
  if (action === 'plan-add') {
    const start = document.getElementById('planStart')?.value || '';
    const end = document.getElementById('planEnd')?.value || '';
    const subject = document.getElementById('planSubject')?.value || 'ALL';
    const title = (document.getElementById('planTitle')?.value || '').trim();
    const res = window.WB?.dayPlan ? window.WB.dayPlan.add(start, end, subject, title) : null;
    if (!res || res.error) return toast(res?.error || '课表没加上');
    render();
    toast('已加入今日课表');
    return;
  }
  if (action === 'plan-toggle') {
    const id = el.dataset.id || '';
    const plan = (window.WB?.dayPlan?.list?.() || []).find(x => x.id === id);
    if (!plan || !window.WB?.dayPlan?.setDone) return;
    const done = !plan.done;
    window.WB.dayPlan.setDone(id, done);
    const t = state.tasks.find(x => x.planId === id);
    if (t) { t.done = done; t.doneAt = done ? Date.now() : 0; saveTasks(); }
    render();
    toast(done ? '课表与对应任务已同步完成' : '已撤回完成，对应任务同步撤回');
    return;
  }
  if (action === 'plan-copy-last') {
    const res = window.WB?.dayPlan?.copyLast ? window.WB.dayPlan.copyLast() : null;
    if (!res || res.error) return toast(res?.error || '课表没复制上');
    render();
    toast(`已沿用上次课表，复制 ${res.count} 节`);
    return;
  }
  if (action === 'plan-del') {
    const id = el.dataset.id || '';
    if (!window.WB?.dayPlan) return;
    if (!confirm('删除这节安排？')) return;
    if (window.WB.dayPlan.remove(id)) { render(); toast('已删除这节安排'); }
    return;
  }
  if (action === 'review-remember' || action === 'review-forget') { const remembered = action === 'review-remember'; if (window.WB && WB.LS && WB.LS.events) { try { WB.LS.events.append({ kind: 'card_recall', refs: { cardId: el.dataset.id }, value: { result: remembered ? 'remembered' : 'forgot' } }); } catch (e) {} } reviewCard(el.dataset.id, remembered); return; }
  if (action === 'review-skip') { if (!reviewSkip(el.dataset.id)) toast('这张卡不在今日复习队列里'); return; }
  if (action === 'review-again') { reviewAgain(el.dataset.id); return; }
  if (action === 'card-to-note') {
    const c = cardById(el.dataset.id);
    if (!c) return;
    const add = window.WB?.quickNotes?.add;
    if (!add) return toast('速记接口还没加载');
    const code = typeof SUBJECT_CODE_BY_NAME !== 'undefined' ? (SUBJECT_CODE_BY_NAME[c.subject] || 'ALL') : 'ALL';
    const text = `错题｜${c.subject}｜${c.title}｜错因：`;
    if (window.WB && WB.LS && WB.LS.command && WB.LS.command.quickNote) {
      try { WB.LS.command.quickNote(text, { source: 'card', cardId: c.id }, code); } catch (e) {}
    }
    add(text, code, 'wrong', []);
    toast('已记到速记，去总览可补录');
    return;
  }
  if (action === 'manage-pins') { openShortcutManager(); return; }
  if (action === 'unpin') { setPin(el.dataset.pin, false); toast('已从总览移除'); return; }
  if (action === 'toggle-pin') {
    const key = el.dataset.pin;
    const next = !state.pins.includes(key);
    setPin(key, next);
    toast(next ? '已固定到总览' : '已从总览移除');
    return;
  }
  if (action === 'reset-pins') {
    state.pins = [...DEFAULT_PINS];
    savePins(); refreshPinDock(); openShortcutManager(); toast('已恢复默认三项');
    return;
  }
  if (action === 'open-build-board') {
        const id = el.dataset.id || el.dataset.board || '';
    closeDrawer();
    if (state.view !== 'build') navigate('build');
    if (!id) { toast('法依程式'); return; }
    setTimeout(() => {
      const card = document.querySelector('.card[data-board="' + id.replace(/"/g, '') + '"]');
      if (!card) { toast('这一板块还没落到页内'); return; }
      const fold = card.querySelector('details.build-bt');
      if (fold) fold.open = true;
      card.scrollIntoView({ behavior: motionBehavior(), block: 'center' });
      card.classList.add('focus');
    }, 150);
    return;
  }
  if (action === 'save-task') {
    const title = (document.getElementById('taskTitle')?.value || '').trim();
    if (!title) return toast('先写任务标题');
    const minutes = Math.max(5, Number(document.getElementById('taskMinutes')?.value) || 15);
    const subject = document.getElementById('taskSubject')?.value || '';
    const boardId = document.getElementById('taskBoard')?.value || '';
    const cardId = document.getElementById('taskCard')?.value || '';
    const method = document.getElementById('taskMethod')?.value || '';
    const note = (document.getElementById('taskNote')?.value || '').trim();
    const id = document.getElementById('taskId')?.value || '';
    if (id) {
      const t = state.tasks.find(x => x.id === id);
      if (!t) return toast('这项任务已不存在');
      Object.assign(t, {title, subject, boardId, cardId, method, minutes, note});
      saveTasks(); closeDrawer(); render(); toast('已保存修改');
      return;
    }
    state.tasks.push({id:'u-'+Date.now(), title, subject, boardId, cardId, method, minutes, note, day: wbTodayKey(), startedAt: 0, doneAt: 0, done:false});
    saveTasks(); closeDrawer(); render(); toast('已加入今日');
    return;
  }
  if (action === 'delete-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    if (!confirm('删除「' + t.title + '」？')) return;
    state.tasks = state.tasks.filter(x => x.id !== t.id);
    saveTasks(); render(); toast('已删除');
    return;
  }
  if (action === 'focus-next') {
    if (window.WB && WB.LS && WB.LS.query) {
      var lsNext = WB.LS.query.nextActions({ limit: 4, swap: true });
      if (lsNext && lsNext.length) {
        var lsRes = WB.LS.command.startBlock(lsNext[0]);
        if (lsRes.ok) { closeDrawer(); navigate('lesson'); toast((lsRes.resumed ? '继续：' : '开始：') + lsRes.block.title); return; }
      }
    }
    const day = wbTodayKey(), t = state.tasks.find(x => !x.done && wbTaskDay(x) === day);
    if (!t) return toast(state.tasks.some(x => wbTaskDay(x) === day) ? '今日已收口' : '先加一项任务');
    if (t.method) { openMethod(t.method, t.id); return; }
    if (t.cardId) { closeDrawer(); openCardPage(t.cardId); return; }
    if (t.boardId) { closeDrawer(); openBoardPage(t.boardId); return; }
    if (t.subject && t.subject !== 'ALL') { openSubject(t.subject); return; }
    openTaskEditor(t);
    toast('先补一个关联，之后点开始就能直达');
    return;
  }
  if (action === 'resume-last') {
    const R = window.WB && window.WB.router;
    const last = R && R.last ? R.last() : null;
    if (!last || !last.hash) return toast('没有可继续的上次位置');
    const target = R.resolve ? R.resolve(last.hash) : null;
    if (!target || target.view === 'missing' || (R.VIEWS && R.VIEWS.indexOf(target.view) < 0)) {
      if (R.clearLast) R.clearLast();
      toast('上次位置已失效，已留在总览；请从下面重新进入');
      return;
    }
    location.hash = last.hash;
    return;
  }
  if (action === 'start-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    if (!t.startedAt) { t.startedAt = Date.now(); if (!t.day) t.day = wbTodayKey(); saveTasks(); }
    if (t.method) openMethod(t.method, t.id);
    else if (t.cardId) { closeDrawer(); openCardPage(t.cardId); }
    else if (t.boardId) { closeDrawer(); openBoardPage(t.boardId); }
    else if (t.subject && t.subject !== 'ALL') { closeDrawer(); openSubject(t.subject); }
    else { openTaskEditor(t); toast('先补一个关联，之后点开始就能直达'); return; }
    if (state.view === 'today') render();
    return;
  }
  if (action === 'open-card') { openBoard(el.dataset.board, el.dataset.card, el.dataset.task || ''); return; }
  if (action === 'task-done') {
    const t = state.tasks.find(x => x.id === el.dataset.task);
    if (!t) return;
    t.done = true; t.doneAt = Date.now(); if (!t.day) t.day = wbTodayKey(); if (t.planId && window.WB?.dayPlan?.setDone) window.WB.dayPlan.setDone(t.planId, true); saveTasks(); closeDrawer(); navigate('today'); toast('已完成：' + t.title);
    return;
  }
  if (action === 'back-today') { closeDrawer(); navigate('today'); return; }
  if (action === 'filter-method') { state.methodKind = el.dataset.kind; render(); return; }
  if (action === 'filter-subject') { state.subject = el.dataset.subject; render(); return; }
  if (action === 'open-subject') { openSubject(el.dataset.subject); return; }
  if (action === 'open-lab') { openLabPage(el.dataset.id); return; }
  if (action === 'sec-toggle') {
    const code = el.dataset.code, key = el.dataset.sec;
    if (!code || !key) return;
    const m = secOpenMap();
    const k = code + ':' + key;
    const secEl = el.closest ? el.closest('.sec') : null;
    const wasOpen = secEl ? secEl.classList.contains('is-open') : !!m[k];
    if (wasOpen) m[k] = 0; else m[k] = 1;
    try { localStorage.setItem('wb-sec-open', JSON.stringify(m)); } catch (e) {}
    if (state.secFocus === key && wasOpen) state.secFocus = 'all';
    render();
    return;
  }
  if (action === 'subject-focus') {
    const sec = el.dataset.sec || 'all';
    state.secFocus = sec;
    if (sec !== 'tax') state.onlyCompulsory = false;
    if (sec !== 'all') {
      const m = secOpenMap();
      m[(state.subjectPage || 'SX') + ':' + sec] = 1;
      try { localStorage.setItem('wb-sec-open', JSON.stringify(m)); } catch (e) {}
    }
    render();
    return;
  }
  if (action === 'subject-scope') {
    state.onlyCompulsory = !state.onlyCompulsory;
    if (state.onlyCompulsory) { state.secFocus = 'tax'; state.subjectMode = 'knowledge'; } else { state.secFocus = 'all'; }
    render();
    return;
  }
  if (action === 'gloss') {
    const card = el.closest('.bibei-card, .tpl-card, .recite-pane');
    if (!card) return;
    if (card.classList.contains('recite-pane') && window.WB && WB.reciteUi) WB.reciteUi.showTab(card, 'notes');
    else {
      const det = card.querySelector('details.bibei-notes');
      if (det) det.open = true;
    }
    card.querySelectorAll('.note-list li.on').forEach(x => x.classList.remove('on'));
    const li = card.querySelector('#n-' + el.dataset.k + '-' + el.dataset.i);
    if (li) { li.classList.add('on'); li.scrollIntoView({ block: 'nearest', behavior: motionBehavior() }); }
    return;
  }
  if (action === 'board-start') {
    const cid = el.dataset.card || '';
    if (!cid) return toast('这一块还没有卡片');
    closeDrawer();
    openCardPage(cid);
    return;
  }
  if (action === 'board-add-task') {
    const b = boardById(el.dataset.board || '');
    if (!b) return toast('板块不存在');
    const day = wbTodayKey();
    const exists = state.tasks.find(t => !t.done && t.boardId === b.id && wbTaskDay(t) === day);
    if (exists) { render(); return toast('这一块已在今日任务里'); }
    const subject = SUBJECT_CODE_BY_NAME[b.subject] || '';
    state.tasks.push({ id: 'b-' + Date.now().toString(36), title: '学「' + b.title + '」板块', subject: subject, boardId: b.id, cardId: '', method: '', minutes: (window.WBSettings && WBSettings.get().taskMinutes) || 15, note: '先过一遍知识卡，再决定是否看考法与工具', day: day, startedAt: 0, doneAt: 0, done: false });
    saveTasks();
    render();
    toast('已排进今日任务');
    return;
  }
  if (action === 'open-board-page') { openBoardPage(el.dataset.id); return; }
  if (action === 'start-review') {
    if (!reviewStart()) toast('今天没有到期卡，去解行相应挑一张卡回看');
    return;
  }
  if (action === 'topic-inspect') { const ui = window.WB && WB.topicUi; const html = ui && ui.inspectHtml(el.dataset); if (html) openDrawer(html); return; }
  if (action === 'open-card-page') { openCardPage(el.dataset.id); return; }
  if (action === 'bibei-mark') {
    const title = decodeURIComponent(el.dataset.title || '');
    if (!title) return;
    reciteMark({ title });
    return;
  }
  if (action === 'speak-tpl') {
    const title = decodeURIComponent(el.dataset.title || '');
    const all = ['YW', 'YY', 'SX', 'WL', 'HX', 'SW'].reduce((arr, code) => arr.concat(typeof tplsOf === 'function' ? tplsOf(code) : []), []);
    const t = all.find(x => x.title === title);
    if (!t) return;
    speakTpl(t);
    return;
  }
  if (action === 'speak-selection') {
    readSelection();
    return;
  }
  if (action === 'stop-speak') {
    stopSpeaking();
    return;
  }
  if (action === 'toggle-speak') {
    toggleSpeaking();
    return;
  }
  if (action === 'recite-audio-toggle') {
    const ui = window.WB && WB.reciteUi;
    if (ui && ui.toggleAudio) ui.toggleAudio(el);
    return;
  }
  if (action === 'recite-pick') {
    const ui = window.WB && WB.reciteUi;
    if (ui) ui.pick(el);
    return;
  }
  if (action === 'recite-tab') {
    const ui = window.WB && WB.reciteUi;
    if (ui) ui.tab(el);
    return;
  }
  if (action === 'bibei-filter') {
    window.__bibeiFilter = ['all', 'due', 'done'].includes(el.dataset.filter) ? el.dataset.filter : 'all';
    render();
    return;
  }
  if (action === 'export-board' || action === 'export-card') {
    const box = window.WB && window.WB.exportUi;
    if (!box || typeof box.buildModel !== 'function') { toast('取用器没装载，刷新一次再试'); return; }
    const opt = action === 'export-board'
      ? { subject: el.dataset.subject || '', scope: 'board', board: el.dataset.board || '', boardTitle: el.dataset.title || '' }
      : { scope: 'card', card: el.dataset.id || '' };
    toast('正在打包，稍等…');
    box.buildModel(opt).then(function (model) {
      if (!model.cards.length && !model.labs.length) { toast('这一块没有可导的内容'); return; }
      box.save(model);
      toast('已导出：' + model.title + '（' + model.cards.length + ' 卡）');
    }).catch(function (err) { toast('打包失败：' + (err && err.message ? err.message : '未知')); });
    return;
  }
  if (action === 'filter-tool') { state.toolGroup = el.dataset.group; render(); return; }
  if (action === 'open-method') return openMethod(el.dataset.id);
  if (action === 'open-board') return openBoard(el.dataset.id);
  if (action === 'rail-toggle') { const n = el.dataset.node; const cur = el.closest('.rail-node'); const open = cur ? !cur.classList.contains('is-open') : true; setRailOpen(n, open); return; }
  if (action === 'open-tool') return openTool(el.dataset.id);
  if (action === 'open-logic-full') return openLogicFull();
  if (action === 'toggle-tool-groups') {
    const open = el.dataset.open === '1';
    document.querySelectorAll('.tool-group-stack > details.tool-group').forEach(d => { d.open = open; });
    return;
  }
  if (action === 'toggle-logic-tree') {
    const open = el.dataset.open === '1';
    const scope = el.closest('.logic-card, .logic-four, .logic-embed') || document;
    scope.querySelectorAll('details.logic-chain, details.logic-panel, details.logic-family, details.logic-card-node').forEach(d => { d.open = open; });
    return;
  }
  if (action === 'logic-jump') {
        let scope = el.closest('.logic-card, .logic-four, .logic-embed');
    if (!scope || !scope.querySelector('details.logic-panel')) scope = el.closest('.page') || document;
    const key = el.dataset.panel || '';
    const panel = [...scope.querySelectorAll('details.logic-panel')].find(d => (d.dataset.panel || '') === key);
    if (!panel) { toast('这一板块没有内容'); return; }
    panel.open = true;
    scope.querySelectorAll('button.logic-dir').forEach(b => b.classList.toggle('is-on', b === el));
    panel.classList.add('logic-flash');
    setTimeout(() => panel.classList.remove('logic-flash'), 900);
    panel.scrollIntoView({ behavior: motionBehavior(), block: 'center' });
    return;
  }
  if (action === 'next-method') { state.methodCursor++; render(); return; }
  if (action === 'use-method') {
    const usage = safeParse(localStorage.getItem(METHOD_KEY), {});
    usage[el.dataset.id] = (usage[el.dataset.id] || 0) + 1;
    try { localStorage.setItem(METHOD_KEY, JSON.stringify(usage)); } catch(e){}
    toast('已记一次：' + (methodById(el.dataset.id)||{}).title);
    return;
  }
  if (action === 'method-to-task') {
    const m = methodById(el.dataset.id); if (!m) return;
    state.tasks.push({id:'m-'+Date.now(), title:'用「'+m.title+'」拆一件真事', boardId:'', method:m.id, minutes:(window.WBSettings&&WBSettings.get().taskMinutes)||15, note:'方法落地：先写输入，再写反例', day: wbTodayKey(), startedAt: 0, doneAt: 0, done:false});
    saveTasks(); closeDrawer(); navigate('today'); toast('已接到今日任务');
    return;
  }
  if (action === 'method-from-board') {
    const b = boardById(el.dataset.id); if (!b) return;
    closeDrawer();
    const methodId = METHOD_FOR_BOARD_OVERRIDE[b.id] || METHOD_FOR_BOARD[b.template] || 'se.five-step';
    openMethod(methodId);
    return;
  }
  if (action === 'open-knowledge') { closeDrawer(); navigate('knowledge', {subject:'全部'}); return; }
  if (action === 'open-build') { closeDrawer(); return navigate('build'); }
  if (action === 'open-toolbox') { closeDrawer(); return navigate('toolbox'); }
  if (action === 'open-tool-window') {
    const id = el.dataset.id || '';
    if (!id) return;
    openFloatTool(id);
    toast('已用悬浮窗打开；要浏览器窗口时点悬浮窗右上角 ↗');
    return;
  }
  if (action === 'open-url-raw') { const u = el.dataset.url || ''; if (u) window.open(u, '_blank', 'noopener'); return; }
  if (action === 'open-subview') { openSubjectView(el.dataset.code || 'SX', el.dataset.view || 'concept'); return; }
  if (action === 'sv-more') { svMore(el.dataset.group || ''); return; }
  if (action === 'close-tool-embed') { state.toolInline = null; render(); return; }
  if (action === 'copy-toolbox') {
    const p = toolboxBase();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(p).then(()=>toast('巧传成范路径已复制')).catch(()=>toast(p));
    } else toast(p);
    return;
  }
  if (action === 'taxonomy-mode') { state.subjectMode = el.dataset.mode === 'textbook' ? 'textbook' : 'knowledge'; if (state.subjectMode === 'textbook') state.onlyCompulsory = false; render(); return; }
  if (action === 'open-taxon-cards') { openTaxonCards(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'open-taxon-entries') { openTaxonEntries(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'taxon-card') { closeDrawer(); openCardPage(el.dataset.id); return; }
  if (action === 'float-tool') return openFloatTool(el.dataset.id);
  if (action === 'close-float') return closeFloatTool();
  if (action === 'open-url') return external(el.dataset.url, '外部资源');
  if (action === 'open-table') return openBuildTable(el.dataset.dom);
  const dead = el.dataset.action || '';
  (window.__deadActions = window.__deadActions || []).push(dead);
  if (window.console && console.warn) console.warn('[action] 未接上', dead, el);
  if (typeof toast === 'function') toast('这个按钮还没接上：' + dead);
}

