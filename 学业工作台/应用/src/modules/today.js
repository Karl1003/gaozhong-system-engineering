/* module: today | M2 总览页视图模块（一个文件一个模块）
   2026-12-11：加「今日推进」推荐窗口（必修一进度轮播）与可拖动 / 可收起的模块面板。
   2026-12-16：加「学习速记」即时记录块，支持复制给 AI 补录与导出。 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'today',
    title: '总览',
    route: '#today',
    kind: 'view',
    styleSlot: 'K1',
    data: ['tasks', 'review', 'methodOfDay', 'pins'],
    version: '1.2.0'
  };

  const ORDER_KEY = 'wb-dash-today-order';
  const HIDE_KEY = 'wb-dash-today-hidden';
  const QN_KEY = 'wb-quick-notes-v1';
  const BLOCK_NAME = { notes: '学习速记', tasks: '今日任务', dock: '总览快捷', method: '今日方法' };
  const DEFAULT_ORDER = ['notes', 'tasks', 'dock', 'method'];
  const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };
  const QN_SUBJECTS = [['SX', '数学'], ['YW', '语文'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物'], ['ALL', '通用']];
  const QN_KINDS = [['point', '要点'], ['wrong', '错题'], ['question', '疑问'], ['todo', '待办'], ['review', '复盘']];
  const QN_SUB_NAME = Object.fromEntries(QN_SUBJECTS);
  const QN_KIND_NAME = Object.fromEntries(QN_KINDS);
  let qnPrefs = { subject: 'SX', kind: 'point' };
  let recIdx = 0;
  let recTimer = 0;

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    initDash(root, ctx);
    recIdx = daySeed();
    clearInterval(recTimer);
    recTimer = setInterval(() => {
      const box = root.querySelector('#recCard');
      if (!box) return;
      recIdx += 1;
      box.innerHTML = recHtml(ctx, recIdx);
    }, 15000);
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-rec-next]');
      if (!b) return;
      recIdx += 1;
      const box = root.querySelector('#recCard');
      if (box) box.innerHTML = recHtml(ctx, recIdx);
    });
    if (root.__qnKeyHandler) root.removeEventListener('keydown', root.__qnKeyHandler);
    root.__qnKeyHandler = e => {
      if (!e.target || e.target.id !== 'qnText') return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const btn = root.querySelector('[data-action="qn-save"]');
        if (btn) btn.click();
      }
    };
    root.addEventListener('keydown', root.__qnKeyHandler);
  }

  function unmount(root) {
    clearInterval(recTimer);
    recTimer = 0;
    if (root.__qnKeyHandler) root.removeEventListener('keydown', root.__qnKeyHandler);
    delete root.__qnKeyHandler;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  /* ---------- 今日推进：七科 + 系统，共 8 条；按日期换起始位置 ---------- */
  const SYS_ENTRY = {
    s: 'SYS',
    chap: '系统工程：把今天卡住的地方记成一条待办',
    todo: '挑一处不顺手的地方，写清「在哪页、点了什么、期望怎样」，进未完成清单',
    method: 'think.system'
  };
  function daySeed() {
    const d = new Date();
    return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  }
  function recPool() {
    const cur = window.WB_CURRICULUM;
    if (!cur || !cur.months) return [];
    const m = new Date().getMonth() + 1;
    const base = cur.months[m] || cur.months[9] || [];
    return base.concat([SYS_ENTRY]);
  }

  function recHtml(ctx, idx) {
    const pool = recPool();
    if (!pool.length) return '';
    const pos = ((idx % pool.length) + pool.length) % pool.length;
    const it = pool[pos];
    const method = ctx.data.methodById(it.method);
    const isSys = it.s === 'SYS';
    const name = isSys ? '系统' : (SUBJECT_NAME[it.s] || it.s);
    return `
      <div class="rec-head">
        <div><span class="pill blue">今日推进</span><span class="rec-date">${ctx.helpers.todayText()} · 必修一进度 · 第 ${pos + 1}/${pool.length} 条</span></div>
        <div class="rec-acts">
          <button class="btn ghost small" data-rec-next>换一个</button>
          ${isSys
            ? `<button class="btn small" data-nav="build">进建设区</button>`
            : `<button class="btn small" data-action="open-subject" data-subject="${it.s}">进入${ctx.helpers.esc(name)}</button>`}
        </div>
      </div>
      <div class="rec-body">
        <div class="rec-main">
          <div class="rec-sub">${ctx.helpers.esc(name)} · 现在大概在学</div>
          <div class="rec-chap">${ctx.helpers.esc(it.chap)}</div>
          <div class="rec-todo"><b>今天可做</b><span>${ctx.helpers.esc(it.todo)}</span></div>
        </div>
        <div class="rec-side">
          <div class="rec-sub">这一条配的方法</div>
          ${method ? `<button class="rec-method" data-action="open-method" data-id="${ctx.helpers.esc(method.id)}">
            <b>${ctx.helpers.esc(method.title)}</b>
            <small>${ctx.helpers.esc((method.when || '').slice(0, 46))}</small>
          </button>` : '<div class="rec-method is-empty"><b>未配方法</b><small>到方法页自选</small></div>'}
          <div class="rec-dots">${pool.map((x, i) => `<i class="${i === pos ? 'on' : ''}"></i>`).join('')}</div>
        </div>
      </div>`;
  }

  /* ---------- 模块面板：拖动排序 + 收起 / 恢复 ---------- */
  function readOrder() {
    try {
      const raw = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
      const got = raw.filter(k => DEFAULT_ORDER.includes(k));
      if (!got.includes('notes')) got.unshift('notes');
      return got.concat(DEFAULT_ORDER.filter(k => !got.includes(k)));
    } catch (e) { return DEFAULT_ORDER.slice(); }
  }
  function readHidden() {
    try {
      const raw = JSON.parse(localStorage.getItem(HIDE_KEY) || '[]');
      return raw.filter(k => DEFAULT_ORDER.includes(k));
    } catch (e) { return []; }
  }
  function saveOrder(order) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) {} }
  function saveHidden(list) { try { localStorage.setItem(HIDE_KEY, JSON.stringify(list)); } catch (e) {} }

  /* ---------- 学习速记：本地即时记录，可复制给 AI 或导出 JSON ---------- */
  function noteStamp(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function readQuickNotes() {
    try {
      const raw = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem(QN_KEY) || '[]') : [];
      if (!Array.isArray(raw)) return [];
      return raw.filter(n => n && typeof n.text === 'string' && n.text.trim()).map((n, i) => ({
        id: String(n.id || ('qn-import-' + i)),
        text: String(n.text),
        subject: QN_SUB_NAME[n.subject] ? n.subject : 'ALL',
        kind: QN_KIND_NAME[n.kind] ? n.kind : 'point',
        createdAt: typeof n.createdAt === 'string' ? n.createdAt : new Date().toISOString(),
        done: !!n.done
      }));
    } catch (e) { return []; }
  }
  function saveQuickNotes(list) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(QN_KEY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }
  function setQuickPrefs(subject, kind) {
    if (QN_SUB_NAME[subject]) qnPrefs.subject = subject;
    if (QN_KIND_NAME[kind]) qnPrefs.kind = kind;
  }
  function addQuickNote(text, subject, kind) {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const note = {
      id: 'qn-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      text: clean.slice(0, 800),
      subject: QN_SUB_NAME[subject] ? subject : 'ALL',
      kind: QN_KIND_NAME[kind] ? kind : 'point',
      createdAt: new Date().toISOString(),
      done: false
    };
    setQuickPrefs(note.subject, note.kind);
    saveQuickNotes([note, ...readQuickNotes()].slice(0, 300));
    return note;
  }
  function toggleQuickNote(id) {
    const list = readQuickNotes();
    const hit = list.find(n => n.id === id);
    if (!hit) return false;
    hit.done = !hit.done;
    saveQuickNotes(list);
    return true;
  }
  function removeQuickNote(id) {
    const list = readQuickNotes();
    const next = list.filter(n => n.id !== id);
    if (next.length === list.length) return false;
    saveQuickNotes(next);
    return true;
  }
  function quickNotesMarkdown(pendingOnly) {
    const rows = readQuickNotes()
      .filter(n => !pendingOnly || !n.done)
      .slice()
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    if (!rows.length) return '';
    const lines = ['# 学习速记（待补录）', ''];
    rows.forEach(n => {
      const sm = QN_SUB_NAME[n.subject] || '通用';
      const km = QN_KIND_NAME[n.kind] || '要点';
      lines.push(`- [${noteStamp(n.createdAt)}][${sm}][${km}] ${n.text}`);
    });
    return lines.join('\n');
  }
  function quickNotesHtml(ctx, head) {
    const esc = ctx.helpers.esc;
    const notes = readQuickNotes();
    const pending = notes.filter(n => !n.done).length;
    const subOpts = QN_SUBJECTS.map(([v, l]) => `<option value="${v}"${v === qnPrefs.subject ? ' selected' : ''}>${l}</option>`).join('');
    const kindOpts = QN_KINDS.map(([v, l]) => `<option value="${v}"${v === qnPrefs.kind ? ' selected' : ''}>${l}</option>`).join('');
    return `
      <div class="dash-block" data-block="notes">
        ${head('notes')}
        <div class="card qn-card">
          <div class="section-title">
            <div><h2>学习速记</h2><p>学到哪记到哪：卡点、错因、要补的内容，一句就存；之后点「复制给 AI」整理补录。</p></div>
            <div class="section-actions qn-tools">
              <span class="qn-count">${pending} 条待补录</span>
              <button class="btn ghost small" data-action="qn-copy">复制给 AI</button>
              <button class="btn ghost small" data-action="qn-export">导出 JSON</button>
            </div>
          </div>
          <div class="qn-form">
            <textarea id="qnText" class="qn-input" maxlength="800" placeholder="例：数学 全称量词否定写反了，忘了改量词（Ctrl+Enter 保存）"></textarea>
            <div class="qn-controls">
              <label class="qn-field"><span>学科</span><select id="qnSubject" class="qn-select">${subOpts}</select></label>
              <label class="qn-field"><span>类型</span><select id="qnKind" class="qn-select">${kindOpts}</select></label>
              <span class="qn-hint">先记下来，不打断当前学习</span>
              <div class="qn-actions"><button class="btn small" data-action="qn-save">记下</button></div>
            </div>
          </div>
          ${notes.length ? `<div class="qn-list">${notes.slice(0, 40).map(n => {
            const sm = QN_SUB_NAME[n.subject] || '通用';
            const km = QN_KIND_NAME[n.kind] || '要点';
            return `<div class="qn-note ${n.done ? 'is-done' : ''}">
              <span class="qn-tag">${esc(sm)}</span>
              <span class="qn-kind">${esc(km)}</span>
              <div class="qn-body"><p>${esc(n.text)}</p><small>${esc(noteStamp(n.createdAt))}</small></div>
              <button class="btn ghost small" data-action="qn-toggle" data-id="${esc(n.id)}">${n.done ? '撤回' : '已处理'}</button>
              <button class="del" data-action="qn-del" data-id="${esc(n.id)}" title="删除这条">×</button>
            </div>`;
          }).join('')}</div>` : `<div class="qn-empty">还没有速记。哪怕只写半句，也比事后回想省力。</div>`}
        </div>
      </div>`;
  }

  function initDash(root, ctx) {
    const dash = root.querySelector('#wbDash');
    if (!dash) return;
    const order = readOrder();
    const hidden = readHidden();
    order.forEach(k => {
      const el = dash.querySelector(`.dash-block[data-block="${k}"]`);
      if (!el) return;
      if (hidden.includes(k)) el.remove();
      else dash.appendChild(el);
    });

    const bar = root.querySelector('#dashBar');
    dash.classList.add('no-review');
    const paintBar = () => {
      const now = readHidden();
      if (!bar) return;
      bar.innerHTML = now.length
        ? `<span class="dash-hint">已收起</span>${now.map(k => `<button class="btn ghost small" data-dash-restore="${k}">＋ ${BLOCK_NAME[k]}</button>`).join('')}`
        : '<span class="dash-hint">拖动块左上角手柄可换位置；点「收起」把它挪出第一屏</span>';
    };
    paintBar();

    /* 每块可自选皮肤：默认 / 冷光 / 台账 / 苏式，存 wb-dash-skin */
    const SKIN_KEY = 'wb-dash-skin';
    const SKINS = ['default', 'cold', 'ledger', 'soviet'];
    const readSkins = () => { try { return JSON.parse(localStorage.getItem(SKIN_KEY) || '{}') || {}; } catch (e) { return {}; } };
    const skins = readSkins();
    const applySkin = block => {
      const s = skins[block.dataset.block] || 'default';
      if (s === 'default') block.removeAttribute('data-skin');
      else block.dataset.skin = s;
    };

    dash.querySelectorAll('.dash-block').forEach(block => {
      applySkin(block);
      const skinBtn = block.querySelector('[data-dash-skin]');
      if (skinBtn) {
        skinBtn.title = '换这一块的风格：默认 / 冷光 / 台账 / 苏式';
        skinBtn.addEventListener('click', e => {
          e.stopPropagation();
          const cur = skins[block.dataset.block] || 'default';
          const next = SKINS[(SKINS.indexOf(cur) + 1) % SKINS.length];
          skins[block.dataset.block] = next;
          try { localStorage.setItem(SKIN_KEY, JSON.stringify(skins)); } catch (err) {}
          applySkin(block);
        });
      }
      block.setAttribute('draggable', 'true');
      block.addEventListener('dragstart', e => {
        if (e.target.closest('a,input,select,textarea,audio')) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', block.dataset.block);
        e.dataTransfer.effectAllowed = 'move';
        block.classList.add('is-dragging');
        ctx.dom.drag(true);
      });
      block.addEventListener('dragend', () => {
        block.classList.remove('is-dragging');
        ctx.dom.drag(false);
        saveOrder([...dash.querySelectorAll('.dash-block')].map(el => el.dataset.block));
      });
      block.addEventListener('dragover', e => {
        e.preventDefault();
        const dragging = dash.querySelector('.is-dragging');
        if (!dragging || dragging === block) return;
        const r = block.getBoundingClientRect();
        const after = (e.clientY - r.top) > r.height / 2;
        dash.insertBefore(dragging, after ? block.nextSibling : block);
      });
      const hideBtn = block.querySelector('[data-dash-hide]');
      if (hideBtn) hideBtn.addEventListener('click', () => {
        const list = readHidden();
        if (!list.includes(block.dataset.block)) list.push(block.dataset.block);
        saveHidden(list);
        block.remove();
        paintBar();
      });
      if (block.querySelector('[data-dash-hide]')) block.querySelector('[data-dash-hide]').title = `收起「${BLOCK_NAME[block.dataset.block]}」`;
    });

    /* 空格处也能落：按指针位置找最近的面板，压在上半插前、下半插后 */
    dash.addEventListener('dragover', e => {
      const dragging = dash.querySelector('.is-dragging');
      if (!dragging) return;
      e.preventDefault();
      const others = [...dash.querySelectorAll('.dash-block:not(.is-dragging)')];
      if (!others.length) return;
      let target = others[0], best = Infinity;
      others.forEach(b => {
        const r = b.getBoundingClientRect();
        const d = Math.abs(e.clientY - (r.top + r.height / 2)) * 2 + Math.abs(e.clientX - (r.left + r.width / 2));
        if (d < best) { best = d; target = b; }
      });
      const r = target.getBoundingClientRect();
      const after = (e.clientY - r.top) > r.height / 2;
      dash.insertBefore(dragging, after ? target.nextSibling : target);
    });

    if (bar) bar.addEventListener('click', e => {
      const b = e.target.closest('[data-dash-restore]');
      if (!b) return;
      const k = b.dataset.dashRestore;
      saveHidden(readHidden().filter(x => x !== k));
      mount(root, ctx);
    });
  }

  function render(ctx){
    const p = ctx.data.progress(), m = ctx.data.methodOfDay;
    const next = ctx.data.tasks.find(t => !t.done);
    const due = ctx.data.reviewDue();
    const head = k => `<div class="dash-grip" draggable="true" title="拖动排序">⠿</div>
        <button class="dash-x" data-dash-hide title="收起">×</button>`;

    return `
  <section class="page overview">
    <div class="overview-hero">
      <svg class="hero-flow" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="flowA" x1="0" y1="0" x2="1" y2="0">
            <stop class="flow-stop-a" offset="0" stop-opacity="0"/>
            <stop class="flow-stop-a" offset=".28" stop-opacity=".62"/>
            <stop class="flow-stop-b" offset=".72" stop-opacity=".62"/>
            <stop class="flow-stop-b" offset="1" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path class="flow-line" d="M-10 170 C 90 130, 170 198, 275 158 S 440 80, 545 122 S 610 165, 660 138"/>
        <path class="flow-line flow-b" d="M-10 196 C 100 160, 200 210, 320 172 S 480 110, 580 146 S 625 176, 660 158"/>
      </svg>
      <div class="overview-copy">
        <div class="kicker">一体 · 总览 · ${ctx.helpers.esc(ctx.helpers.todayText())}</div>
        <h1>今天先做这一件</h1>
        <p>做完下一件，再看练习和复习；其他入口在左侧栏。</p>
        <div class="overview-actions">
          <button class="btn" data-action="focus-next">开始下一件</button>
          <button class="btn ghost" data-nav="practice">开一组练习</button>
          <button class="btn ghost" data-nav="knowledge">解行相应</button>
          <button class="btn ghost" data-action="add-task">＋ 记一条任务</button>
        </div>
      </div>
      <div class="overview-stats">
        <div class="overview-stat">
          <span>今日进度</span><b>${p.pct}%</b>
          <i class="progress-line"><em style="width:${p.pct}%"></em></i>
          <small>已完成 ${p.done} / ${p.total} 件</small>
        </div>
        <div class="overview-stat">
          <span>下一件</span><b class="stat-text">${next ? ctx.helpers.esc(next.title) : (ctx.data.tasks.length ? '今日已收口' : '先加一项')}</b>
          <small>${next ? (next.minutes || 15) + ' 分钟 · 点开始即计时' : '任务由你定'}</small>
        </div>
        <div class="overview-stat">
          <span>练习正确率</span><b>${p.practice.answered ? p.practice.pct + '%' : '待开始'}</b>
          <small>${p.practice.answered ? '做一组，自动回写任务' : '一组 5 题，先做再算'}</small>
        </div>
        <div class="overview-stat">
          <span>到期复习</span><b>${due.length ? due.length + ' 张' : '无'}</b>
          <small>${due.length ? '先复习再开新题' : '今天没有到期卡'}</small>
        </div>
      </div>
    </div>

    <div class="dash-bar" id="dashBar"></div>
    <div class="dash" id="wbDash">
      ${quickNotesHtml(ctx, head)}

      <div class="dash-block" data-block="tasks">
        ${head('tasks')}
        <div class="card today-panel">
          <div class="section-title"><h2>今日任务</h2><p>数量由你定 · 只放日循环</p></div>
          <div class="progress"><i style="width:${p.pct}%"></i></div>
          <div class="progress-meta"><span>已完成 ${p.done} 件</span><span>${p.pct}%</span></div>
          <div class="tasks">
            ${ctx.data.tasks.length ? ctx.data.tasks.map(t => `
              <div class="task ${t.done ? 'done' : ''}">
                <button class="check" data-action="toggle-task" data-id="${ctx.helpers.esc(t.id)}" title="完成">✓</button>
                <div class="task-main"><b>${ctx.helpers.esc(t.title)}</b><span>${ctx.helpers.esc(t.note || '')}${t.cardId ? ' · 卡：' + ctx.helpers.esc(((ctx.data.cards || []).find(c => c.id === t.cardId) || {}).title || '已归档的卡') : ''} · ${t.minutes || 15} 分钟</span></div>
                <span class="tag">${ctx.helpers.esc(ctx.data.labels[(ctx.data.methodById(t.method)||{}).action] || '任务')}</span>
                <button class="btn ghost small" data-action="start-task" data-id="${ctx.helpers.esc(t.id)}">开始</button>
                <button class="del" data-action="delete-task" data-id="${ctx.helpers.esc(t.id)}" title="删除这项">×</button>
              </div>`).join('') : `<div class="empty"><b>今天还没有任务</b><span>先加一件十五分钟能收口的事，做完再添下一件。</span><button class="btn" data-action="add-task">＋ 新增第一项</button></div>`}
          </div>
          <div class="task-add"><button class="btn ghost small" data-action="add-task">＋ 新增任务</button><span class="footnote">想加几件就加几件，也可以随时删。</span></div>
          <div class="today-foot">
            <div class="mini-row"><span>练习</span><b>${p.practice.answered ? `已做 ${p.practice.answered} 题 · 正确率 ${p.practice.pct}%` : '还没开始'}</b><button class="btn ghost small" data-nav="practice">开始一组</button></div>
            ${due.length ? `<div class="mini-row"><span>复习</span><b>到期 ${due.length} 张</b><button class="btn ghost small" data-action="start-review">先复习</button></div>` : ''}
          </div>
        </div>
      </div>

      <div class="dash-block" data-block="dock">
        ${head('dock')}
        <div class="card shortcut-dock">
          <div class="section-title">
            <div><h2>总览快捷</h2><p>常用工具、本科视图与板块，固定后出现在最前面</p></div>
            <div class="section-actions"><span id="pinCountInline">${ctx.data.pins.length} 项</span><button class="btn ghost small" data-action="manage-pins">管理快捷</button></div>
          </div>
          <div class="pin-grid" id="pinDockInner">${ctx.helpers.pinGridHtml()}</div>
        </div>
      </div>

      <div class="dash-block" data-block="method">
        ${head('method')}
        <div class="card method-of-day">
          <div class="top"><span class="pill ${ctx.data.colors[m.action] || 'blue'}">${ctx.helpers.esc(ctx.data.labels[m.action] || m.action)}</span><span class="pill">今日方法</span></div>
          <div class="big">${ctx.helpers.esc(m.title)}</div>
          <p class="footnote">${ctx.helpers.esc(m.when)}</p>
          <div class="steps">${(m.steps || []).slice(0,3).map((s,i)=>`<div><i>0${i+1}</i><span>${ctx.helpers.esc(s)}</span></div>`).join('')}</div>
          <div class="hero-actions" style="margin-top:4px">
            <button class="btn small" data-action="open-method" data-id="${ctx.helpers.esc(m.id)}">展开</button>
            <button class="btn ghost small" data-action="next-method">换一个</button>
          </div>
        </div>
      </div>
    </div>

    <section class="rec-card" id="recCard">${recHtml(ctx, 0)}</section>

  </section>`;
  }

  WB.quickNotes = {
    list: readQuickNotes,
    add: addQuickNote,
    toggle: toggleQuickNote,
    remove: removeQuickNote,
    markdown: quickNotesMarkdown,
    setPrefs: setQuickPrefs
  };

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
