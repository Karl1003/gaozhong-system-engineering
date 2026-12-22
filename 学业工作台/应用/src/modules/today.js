/* module: today | M2 总览页视图模块（一个文件一个模块）
   2026-12-16：学习速记支持文件/图片收录；新增今日课表与课间提示；
   面板改为自适应弹性布局，收起即缩小成条并保留展开，今日推进可拖动。
   2026-12-19：今日任务按天结算、遗留可带入、可编辑、开始即计时。 */
function wbTodayKey(d){ const x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
function wbTaskDay(t){ return (t && t.day) || wbTodayKey(); }
function wbTaskSpent(t){ if (!t || !t.startedAt) return 0; return Math.max(0, Math.floor(((t.doneAt || Date.now()) - t.startedAt) / 60000)); }
(function (WB) {
  'use strict';
  const manifest = {
    id: 'today',
    title: '总览',
    route: '#today',
    kind: 'view',
    styleSlot: 'K1',
    data: ['tasks', 'review', 'methodOfDay', 'pins'],
    version: '1.5.1'
  };
  const ORDER_KEY = 'wb-dash-today-order';
  const HIDE_KEY = 'wb-dash-today-hidden';
  const QN_KEY = 'wb-quick-notes-v1';
  const PLAN_KEY = 'wb-day-plan-v1';
  const BLOCK_NAME = { notes: '学习速记', plan: '今日课表', rec: '今日推进', tasks: '今日任务', dock: '总览快捷', method: '今日方法' };
  const DEFAULT_ORDER = ['notes', 'plan', 'rec', 'dock', 'tasks', 'method'];
  const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };
  const QN_SUBJECTS = [['SX', '数学'], ['YW', '语文'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物'], ['ALL', '通用']];
  const QN_KINDS = [['point', '要点'], ['wrong', '错题'], ['question', '疑问'], ['todo', '待办'], ['review', '复盘']];
  const QN_SUB_NAME = Object.fromEntries(QN_SUBJECTS);
  const QN_KIND_NAME = Object.fromEntries(QN_KINDS);
  const QN_SLASH_ITEMS = [
    { key: 'wrong', group: '块模板', label: '错题', hint: '题干 / 错因 / 正解', kind: 'wrong', template: '题目：\n错因：\n正解：' },
    { key: 'question', group: '块模板', label: '疑问', hint: '卡点 / 已试 / 想问', kind: 'question', template: '卡点：\n已试：\n想问：' },
    { key: 'point', group: '块模板', label: '要点', hint: '结论 / 例子', kind: 'point', template: '要点：\n例子：' },
    { key: 'todo', group: '块模板', label: '待办', hint: '下一步 / 截止', kind: 'todo', template: '待办：\n截止：' },
    { key: 'review', group: '块模板', label: '复盘', hint: '收获 / 改进', kind: 'review', template: '复盘：\n改进：' },
    ...QN_SUBJECTS.map(([code, name]) => ({ key: code.toLowerCase(), group: '切学科', label: name, hint: '把学科切到' + name, subject: code }))
  ];
  const FILE_MAX = 20 * 1024 * 1024;
  const TEXT_PREVIEW_MAX = 8000;
  let qnPrefs = { subject: 'SX', kind: 'point' };
  let recIdx = 0;
  let recTimer = 0;
  let taskTimer = 0;
  let fileDbPromise = null;
  let qnRoot = null;
function mount(root, ctx) {
    const doc = root.ownerDocument, win = doc.defaultView;
    root.dataset.wbModule = manifest.id; root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx); root.__qnEsc = ctx.helpers.esc; root.__qnFiles = []; qnRoot = root;
    initDash(root, ctx);
    clearInterval(taskTimer);
    taskTimer = setInterval(() => { root.querySelectorAll('.task-elapsed').forEach(el => { const s = Number(el.dataset.taskStarted) || 0; if (!s) return; const end = Number(el.dataset.taskDone) || Date.now(); el.textContent = '已学 ' + Math.max(0, Math.floor((end - s) / 60000)) + ' 分钟'; }); }, 30000);
    recIdx = recSeed(); clearInterval(recTimer);
    recTimer = setInterval(() => { const box = root.querySelector('#recCard'); if (!box) return; recIdx += 1; box.innerHTML = recHtml(ctx, recIdx); }, 15000);
    if (!root.__recClickHandler) {
      root.__recClickHandler = e => { const b = e.target.closest('[data-rec-next]'); if (!b) return; recIdx += 1; const box = root.querySelector('#recCard'); if (box) box.innerHTML = recHtml(ctx, recIdx); };
      root.addEventListener('click', root.__recClickHandler);
    }
    if (root.__qnKeyHandler) root.removeEventListener('keydown', root.__qnKeyHandler);
    const slash = { open: false, start: -1, items: [], idx: 0 }; root.__qnSlash = slash;
    root.__qnKeyHandler = e => {
      if (!e.target || e.target.id !== 'qnText') return;
      if (slash.open) {
        if (e.key === 'ArrowDown') { e.preventDefault(); slash.idx = (slash.idx + 1) % slash.items.length; renderQnSlash(root, slash); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); slash.idx = (slash.idx - 1 + slash.items.length) % slash.items.length; renderQnSlash(root, slash); return; }
        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); applyQnSlash(root, slash); return; }
        if (e.key === 'Escape') { e.preventDefault(); closeQnSlash(root, slash); return; }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); const btn = root.querySelector('[data-action="qn-save"]'); if (btn) btn.click(); }
    };
    root.addEventListener('keydown', root.__qnKeyHandler);
    if (root.__qnInputHandler) root.removeEventListener('input', root.__qnInputHandler);
    root.__qnInputHandler = e => {
      if (!e.target || e.target.id !== 'qnText') return;
      const ta = e.target, pos = ta.selectionStart ?? ta.value.length, m = /(^|\s)\/([^\s/]{0,8})$/.exec(ta.value.slice(0, pos));
      if (!m) { closeQnSlash(root, slash); return; }
      const q = m[2].toLowerCase(), items = QN_SLASH_ITEMS.filter(it => it.label.includes(q) || it.key.includes(q));
      if (!items.length) { closeQnSlash(root, slash); return; }
      slash.open = true; slash.start = pos - m[2].length - 1; slash.items = items; if (slash.idx >= items.length) slash.idx = 0;
      renderQnSlash(root, slash);
    };
    root.addEventListener('input', root.__qnInputHandler);
    if (root.__qnDocClick) doc.removeEventListener('click', root.__qnDocClick, true);
    root.__qnDocClick = e => { if (!slash.open) return; if (e.target.closest('#qnSlash') || (e.target && e.target.id === 'qnText')) return; closeQnSlash(root, slash); };
    doc.addEventListener('click', root.__qnDocClick, true);
    if (root.__qnScroll) win.removeEventListener('scroll', root.__qnScroll, true);
    root.__qnScroll = () => { if (!slash.open) return; const box = doc.getElementById('qnSlash'); if (box) placeQnSlash(root, box); };
    win.addEventListener('scroll', root.__qnScroll, true);
    if (root.__qnChangeHandler) root.removeEventListener('change', root.__qnChangeHandler);
    root.__qnChangeHandler = e => {
      if (!e.target || e.target.id !== 'qnFiles') return;
      const files = Array.from(e.target.files || []); root.__qnFiles = files.filter(f => f && f.size <= FILE_MAX);
      const list = root.querySelector('#qnFileList'); if (!list) return;
      const esc = ctx.helpers.esc, skipped = files.length - root.__qnFiles.length;
      list.innerHTML = root.__qnFiles.map(f => `<span class="qn-file-pending">${esc(f.name)} <small>${formatSize(f.size)}</small></span>`).join('') + (skipped ? `<span class="qn-file-skip">${skipped} 个文件超过 20 MB，已跳过</span>` : '');
    };
    root.addEventListener('change', root.__qnChangeHandler);
  }
  function placeQnSlash(root, box) {
    const ta = root.querySelector('#qnText'); if (!ta || !box) return;
    const win = root.ownerDocument.defaultView, r = ta.getBoundingClientRect();
    const w = Math.min(360, Math.max(240, r.width)), left = Math.min(win.innerWidth - w - 12, Math.max(12, r.left));
    const below = win.innerHeight - r.bottom - 16, h = Math.min(292, box.scrollHeight || 292);
    box.style.position = 'fixed'; box.style.width = w + 'px'; box.style.left = left + 'px'; box.style.right = 'auto'; box.style.bottom = 'auto';
    box.style.top = Math.round(below >= h ? r.bottom + 6 : Math.max(12, r.top - h - 6)) + 'px';
  }
  function renderQnSlash(root, slash) {
    const doc = root.ownerDocument, box = doc.getElementById('qnSlash'); if (!box) return;
    if (!slash.open) { box.hidden = true; box.innerHTML = ''; return; }
    const esc = root.__qnEsc || (s => String(s)); let html = '', last = '';
    slash.items.forEach((it, i) => {
      if (it.group !== last) { html += `<div class="qn-slash-group">${esc(it.group)}</div>`; last = it.group; }
      html += `<button type="button" class="qn-slash-item${i === slash.idx ? ' sel' : ''}" data-slash-idx="${i}" role="option" aria-selected="${i === slash.idx}"><b>${esc(it.label)}</b><small>${esc(it.hint)}</small></button>`;
    });
    box.innerHTML = html; box.hidden = false;
    if (box.parentElement !== doc.body) doc.body.appendChild(box);
    box.onclick = e => { const b = e.target.closest('[data-slash-idx]'); if (!b) return; slash.idx = Number(b.dataset.slashIdx) || 0; applyQnSlash(root, slash); };
    placeQnSlash(root, box);
  }
  function closeQnSlash(root, slash) {
    slash.open = false; slash.items = []; slash.idx = 0;
    const box = root.ownerDocument.getElementById('qnSlash'); if (!box) return;
    box.hidden = true; box.innerHTML = ''; box.onclick = null; box.style.cssText = '';
    const wrap = root.querySelector('.qn-input-wrap'); if (wrap && box.parentElement !== wrap) wrap.appendChild(box);
  }
  function applyQnSlash(root, slash) {
    const it = slash.items[slash.idx], ta = root.querySelector('#qnText'); if (!it || !ta) return;
    const pos = ta.selectionStart ?? ta.value.length, val = ta.value, tpl = it.template || '';
    ta.value = val.slice(0, slash.start) + tpl + val.slice(pos);
    if (it.kind) { const k = root.querySelector('#qnKind'); if (k) k.value = it.kind; }
    if (it.subject) { const s = root.querySelector('#qnSubject'); if (s) s.value = it.subject; }
    const caret = slash.start + tpl.length; ta.focus();
    try { ta.setSelectionRange(caret, caret); } catch (e) {}
    closeQnSlash(root, slash);
  }
  function unmount(root) {
    clearInterval(recTimer); recTimer = 0; clearInterval(taskTimer); taskTimer = 0;
    const doc = root.ownerDocument, win = doc.defaultView, sl = root.__qnSlash;
    if (sl) closeQnSlash(root, sl);
    const stray = doc.getElementById('qnSlash');
    if (stray && stray.parentElement === doc.body) stray.remove();
    if (root.__qnDocClick) doc.removeEventListener('click', root.__qnDocClick, true);
    if (root.__qnScroll) win.removeEventListener('scroll', root.__qnScroll, true);
    if (root.__qnKeyHandler) root.removeEventListener('keydown', root.__qnKeyHandler);
    if (root.__qnInputHandler) root.removeEventListener('input', root.__qnInputHandler);
    if (root.__qnSlashClick) root.removeEventListener('click', root.__qnSlashClick);
    if (root.__qnChangeHandler) root.removeEventListener('change', root.__qnChangeHandler);
    if (root.__recClickHandler) root.removeEventListener('click', root.__recClickHandler);
    for (const k of ['__qnKeyHandler', '__qnInputHandler', '__qnSlashClick', '__qnChangeHandler', '__qnDocClick', '__qnScroll', '__recClickHandler', '__qnFiles', '__qnSlash', '__qnEsc']) delete root[k];
    root.innerHTML = ''; delete root.dataset.wbModule; delete root.dataset.wbSlot;
  }
  /* ---------- 今日推进：按日期换起始位置 ---------- */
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
  function planBrief() {
    const list = readPlan();
    if (!list.length) return null;
    const now = new Date(), n = now.getHours() * 60 + now.getMinutes();
    const open = list.filter(x => !x.done);
    const pool = open.length ? open : list;
    return pool.find(x => toMin(x.start) <= n && n < toMin(x.end)) || pool.find(x => toMin(x.start) > n) || pool[0];
  }
  function recSeed() {
    const plan = planBrief();
    if (plan && plan.subject !== 'ALL') {
      const idx = recPool().findIndex(x => x.s === plan.subject);
      if (idx >= 0) return idx;
    }
    return daySeed();
  }
  function recHtml(ctx, idx) {
    const esc = ctx.helpers.esc;
    const pool = recPool();
    if (!pool.length) return '';
    const pos = ((idx % pool.length) + pool.length) % pool.length;
    const it = pool[pos];
    const method = ctx.data.methodById(it.method);
    const isSys = it.s === 'SYS';
    const name = isSys ? '系统' : (SUBJECT_NAME[it.s] || it.s);
    const plan = planBrief();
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
          ${plan ? `<div class="rec-plan">今日课表 ${ctx.helpers.esc(plan.start)}–${ctx.helpers.esc(plan.end)} · ${ctx.helpers.esc(SUBJECT_NAME[plan.subject] || '通用')} · ${ctx.helpers.esc(plan.title)}</div>` : ''}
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
          ${isSys ? '' : `<button class="btn ghost small rec-task-btn" data-action="rec-to-task" data-subject="${esc(it.s)}" data-title="${esc(it.todo)}" data-method="${esc(it.method || '')}">加入今日</button>`}
          <div class="rec-dots">${pool.map((x, i) => `<i class="${i === pos ? 'on' : ''}"></i>`).join('')}</div>
        </div>
      </div>`;
  }
  /* ---------- 模块面板：拖动排序 + 就地收起（缩小成条） ---------- */
  function readOrder() {
    let got = [];
    try {
      const raw = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
      got = Array.isArray(raw) ? raw.filter(k => DEFAULT_ORDER.includes(k)) : [];
    } catch (e) { got = []; }
    if (!got.length) return DEFAULT_ORDER.slice();
    const out = got.slice();
    if (!out.includes('notes')) out.unshift('notes');
    if (!out.includes('plan')) out.splice(out.indexOf('notes') + 1, 0, 'plan');
    if (!out.includes('rec')) out.splice(out.indexOf('plan') + 1, 0, 'rec');
    return out.concat(DEFAULT_ORDER.filter(k => !out.includes(k)));
  }
  function readHidden() {
    try {
      const raw = JSON.parse(localStorage.getItem(HIDE_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(k => DEFAULT_ORDER.includes(k)) : [];
    } catch (e) { return []; }
  }
  function saveOrder(order) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) {} }
  function saveHidden(list) { try { localStorage.setItem(HIDE_KEY, JSON.stringify(list)); } catch (e) {} }
  /* ---------- 附件：元数据进 localStorage，文件本体进 IndexedDB ---------- */
  function formatSize(n) {
    const num = Number(n) || 0;
    if (num >= 1024 * 1024) return (num / 1024 / 1024).toFixed(1) + ' MB';
    if (num >= 1024) return Math.round(num / 1024) + ' KB';
    return num + ' B';
  }
  function quickDB() {
    if (fileDbPromise) return fileDbPromise;
    fileDbPromise = new Promise(resolve => {
      try {
        if (typeof window.indexedDB === 'undefined') return resolve(null);
        const req = window.indexedDB.open('wb-quick-files', 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return fileDbPromise;
  }
  function idbPut(id, blob) {
    return quickDB().then(db => new Promise(resolve => {
      if (!db) return resolve(false);
      try {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put({ id, blob, savedAt: Date.now() });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    }));
  }
  function idbGet(id) {
    return quickDB().then(db => new Promise(resolve => {
      if (!db) return resolve(null);
      try {
        const tx = db.transaction('files', 'readonly');
        const req = tx.objectStore('files').get(id);
        req.onsuccess = () => resolve((req.result && req.result.blob) || null);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    }));
  }
  function idbDelete(ids) {
    if (!ids || !ids.length) return;
    quickDB().then(db => {
      if (!db) return;
      try {
        const tx = db.transaction('files', 'readwrite');
        ids.forEach(id => tx.objectStore('files').delete(id));
      } catch (e) {}
    });
  }
  function readFileText(file) {
    return new Promise((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('read failed'));
        reader.readAsText(file);
      } catch (e) { reject(e); }
    });
  }
  function readFileDataUrl(file) {
    return new Promise((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('read failed'));
        reader.readAsDataURL(file);
      } catch (e) { reject(e); }
    });
  }
  function updateAttachment(noteId, attId, patch) {
    const list = readQuickNotes(), note = list.find(n => n.id === noteId), att = note && (note.attachments || []).find(a => a.id === attId);
    if (!att) return;
    Object.assign(att, patch || {}); saveQuickNotes(list); syncAttachmentDom(noteId, attId, att);
  }
  function syncAttachmentDom(noteId, attId, att) {
    const btn = qnRoot && Array.from(qnRoot.querySelectorAll('[data-action="qn-open-file"]')).find(b => b.dataset.id === noteId && b.dataset.file === attId);
    const wrap = btn && btn.closest('.qn-att'); if (!wrap) return;
    if (att.preview) {
      let img = wrap.querySelector('.qn-thumb'); if (!img) { img = wrap.ownerDocument.createElement('img'); img.className = 'qn-thumb'; img.alt = ''; const ico = wrap.querySelector('.qn-file-ico'); if (ico) ico.replaceWith(img); }
      if (img.getAttribute('src') !== att.preview) img.src = att.preview;
    }
    let det = wrap.querySelector('.qn-file-text'); if (!att.text) return det && det.remove();
    if (!det) { const d = wrap.ownerDocument; det = d.createElement('details'); det.className = 'qn-file-text'; const s = d.createElement('summary'); s.textContent = '看文本摘录'; det.append(s, d.createElement('pre')); wrap.appendChild(det); }
    const pre = det.querySelector('pre'); if (pre && pre.textContent !== att.text) pre.textContent = att.text;
  }
  function storeQuickFile(noteId, att, file) {
    if (!att || !file) return;
    idbPut(att.id, file);
    if (att.kind === 'text' && file.size <= 200 * 1024) readFileText(file).then(txt => updateAttachment(noteId, att.id, { text: txt.slice(0, TEXT_PREVIEW_MAX) })).catch(() => {});
    if (att.kind === 'image' && file.size <= 350 * 1024) readFileDataUrl(file).then(url => { if (url && url.length <= 480000) updateAttachment(noteId, att.id, { preview: url }); }).catch(() => {});
  }
  /* ---------- 学习速记 ---------- */
  function noteStamp(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function normAttachments(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(a => a && a.id && a.name).map(a => ({
      id: String(a.id),
      name: String(a.name).slice(0, 180),
      type: String(a.type || '').slice(0, 80),
      size: Number(a.size) || 0,
      kind: ['image', 'text', 'file'].includes(a.kind) ? a.kind : 'file',
      text: typeof a.text === 'string' ? a.text.slice(0, TEXT_PREVIEW_MAX) : '',
      preview: typeof a.preview === 'string' ? a.preview : ''
    }));
  }
  function readQuickNotes() {
    try {
      const raw = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem(QN_KEY) || '[]') : [];
      if (!Array.isArray(raw)) return [];
      return raw.map((n, i) => {
        if (!n) return null;
        const attachments = normAttachments(n.attachments);
        const text = typeof n.text === 'string' ? n.text : '';
        if (!text.trim() && !attachments.length) return null;
        return {
          id: String(n.id || ('qn-import-' + i)),
          text,
          subject: QN_SUB_NAME[n.subject] ? n.subject : 'ALL',
          kind: QN_KIND_NAME[n.kind] ? n.kind : 'point',
          createdAt: typeof n.createdAt === 'string' ? n.createdAt : new Date().toISOString(),
          done: !!n.done,
          attachments
        };
      }).filter(Boolean);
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
  function addQuickNote(text, subject, kind, files) {
    const clean = String(text || '').trim().slice(0, 800);
    const fileList = Array.isArray(files) ? files.filter(f => f && f.name && f.size <= FILE_MAX).slice(0, 8) : [];
    if (!clean && !fileList.length) return null;
    const noteId = 'qn-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    const attachments = fileList.map((f, i) => {
      const type = String(f.type || '');
      const isText = /^text\//i.test(type) || /\.(txt|md|markdown|csv|json|log)$/i.test(f.name || '');
      const isImage = /^image\//i.test(type) || /\.(png|jpe?g|gif|webp|bmp)$/i.test(f.name || '');
      return {
        id: 'qa-' + Date.now().toString(36) + '-' + i,
        name: String(f.name).slice(0, 180),
        type: type.slice(0, 80),
        size: Number(f.size) || 0,
        kind: isImage ? 'image' : isText ? 'text' : 'file',
        text: '',
        preview: ''
      };
    });
    const note = {
      id: noteId,
      text: clean,
      subject: QN_SUB_NAME[subject] ? subject : 'ALL',
      kind: QN_KIND_NAME[kind] ? kind : 'point',
      createdAt: new Date().toISOString(),
      done: false,
      attachments
    };
    setQuickPrefs(note.subject, note.kind);
    saveQuickNotes([note, ...readQuickNotes()].slice(0, 300));
    fileList.forEach((f, i) => storeQuickFile(noteId, attachments[i], f));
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
    const hit = list.find(n => n.id === id);
    const next = list.filter(n => n.id !== id);
    if (next.length === list.length) return false;
    saveQuickNotes(next);
    if (hit) idbDelete((hit.attachments || []).map(a => a.id));
    return true;
  }
  function getAttachment(noteId, fileId) {
    const note = readQuickNotes().find(n => n.id === noteId);
    const att = note && (note.attachments || []).find(a => a.id === fileId);
    if (!att) return Promise.resolve(null);
    return idbGet(att.id).then(blob => ({ name: att.name, type: att.type, blob, text: att.text || '', preview: att.preview || '' }));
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
      lines.push(`- [${noteStamp(n.createdAt)}][${sm}][${km}] ${n.text || '（仅附件）'}`);
      (n.attachments || []).forEach(a => {
        lines.push(`  - 附件：${a.name}（${a.type || '未知类型'}，${formatSize(a.size)}）`);
        if (a.text) lines.push('    ```text\n' + a.text.slice(0, 1500).replace(/```/g, "'''") + '\n    ```');
      });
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
            <div><p data-ex>记下卡点、错题或疑问；Ctrl+Enter 保存，输入 / 可切学科或模板。</p></div>
            <div class="section-actions qn-tools">
              <span class="qn-count">${pending} 条待补录</span>
              <button class="btn ghost small" data-action="qn-copy">复制</button>
              <button class="btn ghost small" data-action="qn-export">导出</button>
            </div>
          </div>
          <div class="qn-form">
            <div class="qn-input-wrap">
              <textarea id="qnText" class="qn-input" maxlength="800" aria-autocomplete="list" aria-controls="qnSlash" placeholder="记下刚才卡住的地方…"></textarea>
              <div class="qn-slash" id="qnSlash" role="listbox" aria-label="速记块命令" hidden></div>
            </div>
            <div class="qn-controls">
              <label class="qn-field"><span>学科</span><select id="qnSubject" class="qn-select">${subOpts}</select></label>
              <label class="qn-field"><span>类型</span><select id="qnKind" class="qn-select">${kindOpts}</select></label>
              <label class="btn ghost small qn-attach-btn">＋ 收录文件<input id="qnFiles" type="file" multiple hidden></label>
              <span class="qn-hint" data-ex>图片 / PDF / Word / TXT 等，单个 ≤ 20 MB</span>
              <div class="qn-actions"><button class="btn small" data-action="qn-save">记下</button></div>
            </div>
            <div class="qn-pending" id="qnFileList"></div>
          </div>
          ${notes.length ? `<div class="qn-list">${notes.slice(0, 40).map(n => {
            const sm = QN_SUB_NAME[n.subject] || '通用';
            const km = QN_KIND_NAME[n.kind] || '要点';
            const atts = n.attachments || [];
            const attHtml = atts.length ? `<div class="qn-atts">${atts.map(a => `<div class="qn-att">
              ${a.preview ? `<img class="qn-thumb" src="${esc(a.preview)}" alt="">` : `<span class="qn-file-ico">${a.kind === 'image' ? '图' : a.kind === 'text' ? '文' : '件'}</span>`}
              <span class="qn-file-name">${esc(a.name)} <small>${esc(formatSize(a.size))}</small></span>
              <button class="btn ghost small" data-action="qn-open-file" data-id="${esc(n.id)}" data-file="${esc(a.id)}">下载</button>
              ${a.text ? `<details class="qn-file-text"><summary>看文本摘录</summary><pre>${esc(a.text)}</pre></details>` : ''}
            </div>`).join('')}</div>` : '';
            return `<div class="qn-note ${n.done ? 'is-done' : ''}">
              <span class="qn-tag">${esc(sm)}</span>
              <span class="qn-kind">${esc(km)}</span>
              <div class="qn-body">${n.text ? `<p>${esc(n.text)}</p>` : '<p class="qn-only-files">仅附件</p>'}${attHtml}<small>${esc(noteStamp(n.createdAt))}</small></div>
              <button class="btn ghost small" data-action="qn-toggle" data-id="${esc(n.id)}">${n.done ? '撤回' : '已处理'}</button>
              <button class="del" data-action="qn-del" data-id="${esc(n.id)}" title="删除这条">×</button>
            </div>`;
          }).join('')}</div>` : `<div class="qn-empty">还没有速记。<span data-ex>哪怕只写半句，或者把错题拍照/文档传进来，也比事后回想省力。</span></div>`}
        </div>
      </div>`;
  }
  /* ---------- 今日课表：按自己排的课表显示进行中/下一节/课间 ---------- */
  function toMin(t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
    if (!m) return -1;
    const h = Number(m[1]), mi = Number(m[2]);
    if (h > 23 || mi > 59) return -1;
    return h * 60 + mi;
  }
  function dayKey() { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; }
  function readPlan() {
    try {
      const raw = JSON.parse(localStorage.getItem(PLAN_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      const today = dayKey();
      return raw.filter(x => x && x.day === today && toMin(x.start) >= 0 && toMin(x.end) > toMin(x.start)).map((x, i) => ({
        id: String(x.id || ('pl-' + i)),
        day: today,
        start: String(x.start),
        end: String(x.end),
        subject: QN_SUB_NAME[x.subject] ? x.subject : 'ALL',
        title: String(x.title || '').slice(0, 120),
        done: !!x.done
      })).sort((a, b) => toMin(a.start) - toMin(b.start));
    } catch (e) { return []; }
  }
  function savePlan(list) {
    try {
      const raw = JSON.parse(localStorage.getItem(PLAN_KEY) || '[]'), today = dayKey();
      const old = Array.isArray(raw) ? raw.filter(x => x && x.day && x.day !== today) : [];
      const days = [...new Set(old.map(x => x.day))].sort().slice(-7);
      localStorage.setItem(PLAN_KEY, JSON.stringify(old.filter(x => days.includes(x.day)).concat(list)));
    } catch (e) {}
  }
  function addPlan(start, end, subject, title) {
    const a = toMin(start), b = toMin(end);
    if (a < 0 || b < 0) return { error: '先填开始和结束时间' };
    if (b <= a) return { error: '结束时间要晚于开始时间' };
    const subj = QN_SUB_NAME[subject] ? subject : 'ALL';
    const clean = String(title || '').trim().slice(0, 120) || (QN_SUB_NAME[subj] || '学习') + '学习';
    const item = { id: 'pl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5), day: dayKey(), start: String(start), end: String(end), subject: subj, title: clean, done: false };
    const list = readPlan().concat([item]).sort((x, y) => toMin(x.start) - toMin(y.start));
    savePlan(list);
    return { item };
  }
  function copyLastPlan() {
    try {
      const raw = JSON.parse(localStorage.getItem(PLAN_KEY) || '[]');
      const today = dayKey();
      const prev = Array.isArray(raw) ? raw.filter(x => x && x.day && x.day !== today && toMin(x.start) >= 0 && toMin(x.end) > toMin(x.start)) : [];
      if (!prev.length) return { error: '没有可沿用的上次课表' };
      const latest = prev.reduce((a, x) => x.day > a ? x.day : a, '');
      const src = prev.filter(x => x.day === latest);
      const list = readPlan();
      const have = new Set(list.map(x => x.start + '|' + x.end + '|' + x.title));
      const add = src.filter(x => !have.has(x.start + '|' + x.end + '|' + x.title)).map((x, i) => ({ id: 'pl-' + Date.now().toString(36) + '-' + i, day: today, start: String(x.start), end: String(x.end), subject: QN_SUB_NAME[x.subject] ? x.subject : 'ALL', title: String(x.title || '').slice(0, 120), done: false }));
      if (!add.length) return { error: '上次课表今天已经在了' };
      savePlan(list.concat(add).sort((a, b) => toMin(a.start) - toMin(b.start)));
      return { count: add.length };
    } catch (e) { return { error: '读取上次课表失败' }; }
  }
  function togglePlan(id) {
    const list = readPlan();
    const hit = list.find(x => x.id === id);
    if (!hit) return false;
    hit.done = !hit.done;
    savePlan(list);
    return true;
  }
  function setPlanDone(id, done) {
    const list = readPlan();
    const hit = list.find(x => x.id === id);
    if (!hit) return false;
    hit.done = !!done;
    savePlan(list);
    return true;
  }
  function removePlan(id) {
    const list = readPlan();
    const next = list.filter(x => x.id !== id);
    if (next.length === list.length) return false;
    savePlan(next);
    return true;
  }
  function schoolTime(sec) { return String(sec).padStart(2, '0'); }
  function planHtml(ctx, head) {
    const esc = ctx.helpers.esc;
    const list = readPlan();
    const linked = new Set((ctx.data.tasks || []).map(t => t.planId).filter(Boolean));
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const nowText = `${schoolTime(now.getHours())}:${schoolTime(now.getMinutes())}`;
    const subOpts = QN_SUBJECTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    const lastEnd = list.length ? list[list.length - 1].end : '';
    const nowRounded = schoolTime(now.getHours()) + ':' + schoolTime(Math.min(55, Math.floor(now.getMinutes() / 5) * 5));
    const defStart = lastEnd || (nowMin >= 480 && nowMin <= 1320 ? nowRounded : '08:00');
    const dm = toMin(defStart);
    const defEndMin = dm >= 0 ? Math.min(1439, dm + 45) : 525;
    const defEnd = schoolTime(Math.floor(defEndMin / 60)) + ':' + schoolTime(defEndMin % 60);
    const rows = [];
    list.forEach((it, i) => {
      const a = toMin(it.start), b = toMin(it.end);
      const state = it.done ? 'done' : nowMin >= a && nowMin < b ? 'now' : nowMin >= b ? 'past' : 'todo';
      const stateText = it.done ? '已完成' : state === 'now' ? `进行中 · 还剩 ${b - nowMin} 分钟` : state === 'past' ? '已结束' : `待开始 · ${a - nowMin} 分钟后`;
      rows.push(`<div class="plan-row is-${state}">
        <span class="plan-time">${esc(it.start)}–${esc(it.end)}</span>
        <span class="pill ${state === 'now' ? 'teal' : state === 'done' ? 'blue' : 'amber'}">${esc(QN_SUB_NAME[it.subject] || '通用')}</span>
        <div class="plan-main"><b>${esc(it.title)}</b><small>${esc(stateText)}</small></div>
        <button class="btn ghost small plan-task-btn" data-action="plan-to-task" data-id="${esc(it.id)}" title="${linked.has(it.id) ? '已生成今日任务' : '把这节加到今日任务，开始后进入对应学科'}" ${linked.has(it.id) ? 'disabled' : ''}>${linked.has(it.id) ? '✓' : '＋'}</button>
        <button class="check ${it.done ? 'on' : ''}" data-action="plan-toggle" data-id="${esc(it.id)}" title="标记完成">✓</button>
        <button class="del" data-action="plan-del" data-id="${esc(it.id)}" title="删除这节">×</button>
      </div>`);
      if (i < list.length - 1) {
        const gap = toMin(list[i + 1].start) - b;
        if (gap >= 5 && gap <= 180) rows.push(`<div class="plan-break">课间休息 ${gap} 分钟</div>`);
      }
    });
    const LS = WB.learningState || null, weekSlots = (LS ? LS.slotsForToday() : []).filter(s => s && s.kind !== 'buffer'), hasWeekPlan = !!(LS && Object.keys(LS.getWeekPlan()).some(k => (LS.getWeekPlan()[k] || []).length));
    return `
      <div class="dash-block" data-block="plan">
        ${head('plan')}
        <div class="card plan-card">
          <div class="section-title">
            <div><p data-ex>按自己的节奏排课；每节可转成今日任务，课间自动标出。</p></div>
            <div class="plan-head-acts">${hasWeekPlan ? `<button class="btn ghost small" data-action="plan-from-week" title="按每周课表把今天星期${'一二三四五六日'[(new Date().getDay() + 6) % 7]}的课排进今日课表">按周课表${weekSlots.length ? ' +' + weekSlots.length : ''}</button>` : ''}<button class="btn ghost small" data-action="plan-to-tasks" title="把今天课表里还没转任务的节，一次加到今日任务">转任务</button><button class="btn ghost small" data-action="plan-copy-last" title="把最近一天排过的课复制到今天">沿用</button><span class="plan-now">现在 ${nowText}</span></div>
          </div>
          <div class="plan-list">${rows.length ? rows.join('') : '<div class="plan-empty">今天还没排课。<span data-ex>先加一节 45 分钟的，把要学的内容写清楚。</span></div>'}</div>
          <div class="checkin-bar" data-checkin-wrap><input class="checkin-input" id="wbCheckinInput" type="text" maxlength="80" placeholder="输入打卡：数学 4.1 指数；只写「打卡」按当前课表" autocomplete="off" aria-label="输入打卡内容"><button class="btn small" type="button" data-action="checkin-submit">打卡</button></div>
          <div class="plan-form">
            <input type="time" id="planStart" value="${defStart}" title="开始时间">
            <span class="plan-dash">至</span>
            <input type="time" id="planEnd" value="${defEnd}" title="结束时间">
            <select id="planSubject">${subOpts}</select>
            <input type="text" id="planTitle" maxlength="120" placeholder="学什么">
            <button class="btn small" data-action="plan-add">＋ 加课</button>
          </div>
        </div>
      </div>`;
  }
  function initDash(root, ctx) {
    WB.dashLayout.init(root, {
      dashSelector: '#wbDash', barSelector: '#dashBar', names: BLOCK_NAME, defaultOrder: DEFAULT_ORDER,
      readOrder, saveOrder, readHidden, saveHidden,
      onReset: () => mount(root, ctx)
    });
  }
  function render(ctx){
    const p = ctx.data.progress(), m = ctx.data.methodOfDay;
    const day = wbTodayKey();
    const allTasks = ctx.data.tasks || [];
    const todayTasks = allTasks.filter(t => wbTaskDay(t) === day);
    const carryTasks = allTasks.filter(t => wbTaskDay(t) < day && !t.done);
    const oldDone = allTasks.filter(t => wbTaskDay(t) < day && t.done).length;
    const next = todayTasks.find(t => !t.done);
    const due = ctx.data.reviewDue();
    const head = k => `<div class="dash-head">
        <span class="dash-name">${BLOCK_NAME[k]}</span>
        <div class="dash-tools">
          <details class="dash-menu">
            <summary title="面板设置" aria-label="面板设置：${BLOCK_NAME[k]}">⋯</summary>
            <div class="dash-menu-pop">
              <button type="button" class="dash-btn dash-size" data-dash-size title="面板大小：自适应 → 窄 → 半宽 → 整行">自适应</button>
              <button type="button" class="dash-btn dash-skin" data-dash-skin title="面板版式：默认 → 轨道控制 → 台账 → 苏式">默认</button>
              <button type="button" class="dash-btn dash-x" data-dash-hide title="收起成小条">收起</button>
              <button type="button" class="dash-btn dash-reset" data-dash-reset title="恢复默认顺序、大小、版式并全部展开">重置</button>
            </div>
          </details>
        </div>
      </div>
      <div class="dash-mini"><b>${BLOCK_NAME[k]}</b><button type="button" class="btn ghost small" data-dash-expand>展开</button></div>`;
    const last = window.WB && WB.router && WB.router.last ? WB.router.last() : null;
    const best = window.WB && WB.nextBest && WB.nextBest.peek ? WB.nextBest.peek() : null;
    const heroNext = next ? next.title : (best ? best.label : (todayTasks.length ? '今日已收口' : '先加一项'));
    const heroNextSmall = next ? (next.startedAt ? '已学 ' + wbTaskSpent(next) + ' 分钟 · 点继续' : (next.minutes || 15) + ' 分钟 · 点开始即计时') : (best ? '点一下自动继续' : '任务由你定');
    const resume = last && last.hash && last.key !== 'today' ? `<button class="btn ghost" data-action="resume-last" title="回到上次离开的位置${last.title ? '：' + ctx.helpers.esc(last.title) : ''}">继续上次</button>` : '';
    return `
  <section class="page overview">
    <div class="overview-hero">
      <span class="hero-ghost" aria-hidden="true">COLD //</span>
      <svg class="hero-flow" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="flowA" x1="0" y1="0" x2="1" y2="0">
            <stop class="flow-stop-a" offset="0" stop-opacity="0"/><stop class="flow-stop-a" offset=".28" stop-opacity=".62"/><stop class="flow-stop-b" offset=".72" stop-opacity=".62"/><stop class="flow-stop-b" offset="1" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path class="flow-line" d="M-10 170 C 90 130, 170 198, 275 158 S 440 80, 545 122 S 610 165, 660 138"/>
        <path class="flow-line flow-b" d="M-10 196 C 100 160, 200 210, 320 172 S 480 110, 580 146 S 625 176, 660 158"/>
      </svg>
      <div class="overview-copy">
        <div class="kicker">一体 · 总览 · ${ctx.helpers.esc(ctx.helpers.todayText())}</div>
        <h1>今天先做这一件</h1>
        <p data-ex>把今天的课表排好，卡点记进速记；完成下一件，再看复习和必背。</p>
        <div class="overview-actions">
          <button class="btn" data-action="focus-next">开始下一件</button><button class="btn ghost" data-nav="progress">周报</button><button class="btn ghost" data-action="open-recite">背诵</button>${resume}
        </div>
      </div>
      <div class="overview-stats">
        <button type="button" class="overview-stat" data-nav="progress" title="打开学情周报" aria-label="打开学情周报"><span>今日进度</span><b>${p.pct}%</b><i class="progress-line"><em style="width:${p.pct}%"></em></i><small>已完成 ${p.done} / ${p.total} 件</small></button>
        <button type="button" class="overview-stat" data-action="focus-next" title="${ctx.helpers.esc(best ? '一键下一步：' + best.label : (next ? '开始或继续下一件' : '查看下一件'))}" aria-label="${ctx.helpers.esc(best ? '一键下一步：' + best.label : (next ? '开始或继续下一件' : '查看下一件'))}"><span>下一件</span><b class="stat-text">${ctx.helpers.esc(heroNext)}</b><small>${ctx.helpers.esc(heroNextSmall)}</small></button>
        <button type="button" class="overview-stat" data-action="start-review" title="${due.length ? '开始今日到期复习' : '查看今日复习状态'}" aria-label="${due.length ? '开始今日到期复习' : '查看今日复习状态'}"><span>到期复习</span><b>${due.length ? due.length + ' 张' : '无'}</b><small>${due.length ? '先复习再开新课' : '今天没有到期卡'}</small></button>
        <button type="button" class="overview-stat" data-nav="practice" title="打开真实题库" aria-label="打开真实题库"><span>真实题库</span><b class="stat-text">${(ctx.data.quiz && ctx.data.quiz.count) || 0} 题</b><small data-ex>真题 / 导引 / 教材原题 · 自产题隔离</small></button>
      </div>
    </div>
    <div class="dash-bar" id="dashBar"></div>
    <div class="dash" id="wbDash">
      ${quickNotesHtml(ctx, head)}
      ${planHtml(ctx, head)}
      <div class="dash-block" data-block="rec">
        ${head('rec')}
        <section class="rec-card" id="recCard">${recHtml(ctx, recSeed())}</section>
      </div>
      <div class="dash-block" data-block="tasks">
        ${head('tasks')}
        <div class="card today-panel">
          <div class="section-title"><p data-ex>数量由你定 · 只放日循环</p></div>
          <div class="progress"><i style="width:${p.pct}%"></i></div>
          <div class="progress-meta"><span>${oldDone ? '更早完成 ' + oldDone + ' 件 · ' : ''}已完成 ${p.done} 件</span><span>${p.pct}%</span></div>
          ${carryTasks.length ? `<div class="task-carry"><div class="progress-meta"><span>以前遗留 ${carryTasks.length} 项${carryTasks.length > 10 ? ' · 建议先挑 2–3 件，其余留这里不会丢' : ''}</span><button class="btn ghost small" data-action="carry-all">全部带入今天（${carryTasks.length}）</button></div>${carryTasks.map(t => `
            <div class="task carry" style="opacity:.78">
              <span class="tag">${ctx.helpers.esc(wbTaskDay(t).slice(5))}</span>
              <div class="task-main"><b>${ctx.helpers.esc(t.title)}</b><span>${ctx.helpers.esc(t.note || '')} · ${t.minutes || 15} 分钟</span></div>
              <button class="btn ghost small" data-action="carry-task" data-id="${ctx.helpers.esc(t.id)}">带入今天</button>
              <button class="del" data-action="delete-task" data-id="${ctx.helpers.esc(t.id)}" title="删除这项">×</button>
            </div>`).join('')}</div>` : ''}
          <div class="tasks">
            ${todayTasks.length ? todayTasks.map(t => `
              <div class="task ${t.done ? 'done' : ''}">
                <button class="check" data-action="toggle-task" data-id="${ctx.helpers.esc(t.id)}" title="完成">✓</button>
                <div class="task-main"><b>${ctx.helpers.esc(t.title)}</b><span>${ctx.helpers.esc(t.note || '')}${t.cardId ? ' · 卡：' + ctx.helpers.esc(((ctx.data.cards || []).find(c => c.id === t.cardId) || {}).title || '已归档的卡') : ''} · ${t.minutes || 15} 分钟${t.startedAt ? ` · <em class="task-elapsed" data-task-started="${t.startedAt}" data-task-done="${t.doneAt || 0}">已学 ${wbTaskSpent(t)} 分钟</em>` : ''}</span></div>
                <span class="tag">${ctx.helpers.esc(SUBJECT_NAME[t.subject] || ctx.data.labels[(ctx.data.methodById(t.method)||{}).action] || '任务')}</span>
                <button class="btn ghost small" data-action="start-task" data-id="${ctx.helpers.esc(t.id)}">${t.startedAt ? '继续' : '开始'}</button>
                <button class="btn ghost small" data-action="edit-task" data-id="${ctx.helpers.esc(t.id)}" title="编辑任务">编辑</button>
                <button class="del" data-action="delete-task" data-id="${ctx.helpers.esc(t.id)}" title="删除这项">×</button>
              </div>`).join('') : `<div class="empty"><b>今天还没有任务</b><span data-ex>先加一件十五分钟能收口的事，做完再添下一件。</span></div>`}
          </div>
          <div class="task-add"><button class="btn ghost small" data-action="add-task">＋ 新增</button><span class="footnote" data-ex>任务按天结算；没做完的会留在「以前遗留」，可随时带入今天。</span></div>
          <div class="today-foot">
            ${due.length ? `<div class="mini-row"><span>复习</span><b>到期 ${due.length} 张</b><button class="btn ghost small" data-action="start-review">先复习</button></div>` : ''}
          </div>
        </div>
      </div>
      <div class="dash-block" data-block="dock">
        ${head('dock')}
        <div class="card shortcut-dock">
          <div class="section-title">
            <div><p data-ex>常用工具、本科视图与板块，固定后出现在最前面</p></div>
            <div class="section-actions"><span id="pinCountInline">${ctx.data.pins.length} 项</span><button class="btn ghost small" data-action="manage-pins">管理</button></div>
          </div>
          <div class="pin-grid" id="pinDockInner">${ctx.helpers.pinGridHtml()}</div>
        </div>
      </div>
      <div class="dash-block" data-block="method">
        ${head('method')}
        <div class="card method-of-day">
          <div class="top"><span class="pill ${ctx.data.colors[m.action] || 'blue'}">${ctx.helpers.esc(ctx.data.labels[m.action] || m.action)}</span><span class="pill">今日方法</span></div>
          <div class="big">${ctx.helpers.esc(m.title)}</div>
          <p class="footnote" data-ex>${ctx.helpers.esc(m.when)}</p>
          <div class="steps">${(m.steps || []).slice(0,3).map((s)=>`<div><i aria-hidden="true">·</i><span>${ctx.helpers.esc(s)}</span></div>`).join('')}</div>
          <div class="hero-actions" style="margin-top:4px">
            <button class="btn small" data-action="open-method" data-id="${ctx.helpers.esc(m.id)}">展开</button>
            <button class="btn ghost small" data-action="next-method">换一个</button>
          </div>
        </div>
      </div>
    </div>
  </section>`;
  }
  WB.quickNotes = { list: readQuickNotes, add: addQuickNote, toggle: toggleQuickNote, remove: removeQuickNote, markdown: quickNotesMarkdown, setPrefs: setQuickPrefs, getAttachment };
  WB.dayPlan = { list: readPlan, add: addPlan, copyLast: copyLastPlan, toggle: togglePlan, setDone: setPlanDone, remove: removePlan };
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
