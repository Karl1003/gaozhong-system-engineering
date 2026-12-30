


function wbHmiEditable(target){ return !!(target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName || ''))); }
function wbHmiModalOpen(){ return !!document.querySelector('.wb-set.open, .drawer.show, .wbd-sheet:not([hidden]), #wbOnboard.open'); }

(function bindQuickToggles(){
  const btnRail = document.getElementById('railDensityBtn');
  const btnRight = document.getElementById('rightRailBtn');
  const btnTheme = document.getElementById('themeToggleBtn');
  const syncTheme = () => {
    if (!btnTheme) return;
    const dark = document.body.dataset.theme === 'dark';
    btnTheme.textContent = dark ? '☀' : '☾';
    btnTheme.title = dark ? '切到昼间' : '切到夜间';
    btnTheme.setAttribute('aria-label', dark ? '切到昼间' : '切到夜间');
    btnTheme.setAttribute('aria-pressed', dark ? 'true' : 'false');
  };
  const sync = () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (btnRail) {
      btnRail.textContent = s.railIcon ? '»' : '▤';
      btnRail.title = s.railIcon ? '展开侧栏（点击切回紧凑）' : '侧栏：紧凑（点击切图标）';
      btnRail.setAttribute('aria-pressed', s.railIcon ? 'true' : 'false');
      btnRail.setAttribute('aria-label', s.railIcon ? '展开侧栏' : '切换侧栏紧凑或图标');
    }
    if (btnRight) {
      const on = s.rightRail === true;
      btnRight.textContent = on ? '◫' : '◨';
      btnRight.title = on ? '右栏便签：已显示（点击收起）' : '右栏便签：已收起（点击打开）';
      btnRight.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };
  if (btnRail) btnRail.addEventListener('click', () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (window.WBSettings) window.WBSettings.set({ railIcon: !s.railIcon });
    sync();
  });
  if (btnRight) btnRight.addEventListener('click', () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (window.WBSettings) window.WBSettings.set({ rightRail: s.rightRail !== true });
    sync();
  });
  if (btnTheme) btnTheme.addEventListener('click', () => {
    if (window.WBSettings && typeof window.WBSettings.toggleTheme === 'function') window.WBSettings.toggleTheme();
    syncTheme();
  });
  const closeRail = () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (s.rightRail !== true) return;
    if (window.WBSettings) window.WBSettings.set({ rightRail: false });
    sync();
  };
  document.addEventListener('click', ev => {
    if (ev.target && ev.target.closest && ev.target.closest('#rightRail .right-close')) closeRail();
  });
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    const t = ev.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
    closeRail();
  });
  sync();
  syncTheme();
  window.addEventListener('wb:apply', syncTheme);
  setTimeout(() => { sync(); syncTheme(); }, 800);
})();

(function bindRailWidth(){
  const COMPACT = 156, ICON = 56, MIN = 144, MAX = 320;
  const KEY = 'sz-prefs-rail-w-v1';
  const root = document.documentElement;
  /* m5d114.css 在 body .app 上写死了 --rail-w:156px，只改 :root 的变量会被它遮住；
     故同步写到 .app 行内（行内样式优先级最高），拖动才会真正改变栅格列宽。 */
  const setRailW = v => {
    root.style.setProperty('--rail-w', v);
    const a = document.querySelector('.app');
    if (a) a.style.setProperty('--rail-w', v);
  };
  const handle = document.getElementById('railResizer');
  const clamp = w => Math.min(MAX, Math.max(MIN, Math.round(w)));
  const saved = () => {
    try {
      const n = Number(localStorage.getItem(KEY));
      return n ? clamp(n) : COMPACT;
    } catch (error) { return COMPACT; }
  };
  const paint = () => {
    const on = !!((window.WBSettings && window.WBSettings.get()) || {}).railIcon;
    setRailW((on ? ICON : saved()) + 'px');
    document.body.classList.toggle('rail-icon', on);
  };
  const save = w => {
    try { localStorage.setItem(KEY, String(clamp(w))); } catch (error) {}
  };
  if (handle) {
    let dragging = false, startX = 0, startW = 0;
    const onMove = event => {
      if (!dragging) return;
      setRailW(clamp(startW + event.clientX - startX) + 'px');
    };
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('rail-resizing');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', stop);
      document.removeEventListener('pointercancel', stop);
      const w = document.querySelector('.rail').getBoundingClientRect().width;
      setRailW(clamp(w) + 'px');
      save(w);
    };
    handle.addEventListener('pointerdown', event => {
      if (document.body.classList.contains('rail-icon')) return;
      dragging = true;
      startX = event.clientX;
      startW = document.querySelector('.rail').getBoundingClientRect().width;
      document.body.classList.add('rail-resizing');
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', stop);
      document.addEventListener('pointercancel', stop);
      event.preventDefault();
    });
    handle.addEventListener('dblclick', () => {
      save(COMPACT);
      setRailW(COMPACT + 'px');
    });
    handle.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const current = document.querySelector('.rail').getBoundingClientRect().width;
      const next = clamp(current + (event.key === 'ArrowRight' ? 16 : -16));
      save(next);
      setRailW(next + 'px');
      event.preventDefault();
    });
  }
  const rail = document.querySelector('.rail');
  if (rail) {
    rail.querySelectorAll('.nav button').forEach(button => {
      if (!button.title) button.title = (button.textContent || '').trim().replace(/\s+/g, ' ');
    });
    rail.addEventListener('dblclick', event => {
      if (event.target.closest('button')) return;
      if (!document.body.classList.contains('rail-icon')) return;
      if (window.WBSettings) window.WBSettings.set({ railIcon: false });
    });
  }
  window.addEventListener('wb:apply', paint);
  if (window.WBSettings && window.WBSettings.ready) paint();
  setTimeout(paint, 300);
})();
(function bindRailFold(){
  const KEY = 'wb-rail-hidden-v1';
  const hide = document.getElementById('railHideBtn');
  const restore = document.getElementById('railRestoreBtn');
  const body = document.body;
  if (!hide && !restore) return;
  const apply = on => {
    body.classList.toggle('rail-hidden', !!on);
    if (on) body.classList.remove('nav-open');
    if (hide) hide.setAttribute('aria-expanded', on ? 'false' : 'true');
    if (restore) restore.setAttribute('aria-expanded', on ? 'false' : 'true');
  };
  let on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch (error) {}
  apply(on);
  const set = next => {
    on = !!next;
    apply(on);
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (error) {}
  };
  if (hide) hide.addEventListener('click', () => set(true));
  if (restore) restore.addEventListener('click', () => set(false));
  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    if (String(event.key || '').toLowerCase() !== 's') return;
    if (wbHmiEditable(event.target) || wbHmiModalOpen()) return;
    set(!on);
    event.preventDefault();
  });
})();
(function bindTopbarFold(){
  const KEY = 'wb-topbar-fold-v1';
  const fold = document.getElementById('topbarFoldBtn');
  const restore = document.getElementById('topbarRestoreBtn');
  if (!fold && !restore) return;
  const apply = on => {
    document.body.classList.toggle('topbar-folded', !!on);
    if (fold) fold.setAttribute('aria-expanded', on ? 'false' : 'true');
  };
  let on = false;
  try { on = localStorage.getItem(KEY) === '1'; } catch (error) {}
  apply(on);
  const set = next => {
    on = !!next;
    apply(on);
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (error) {}
  };
  if (fold) fold.addEventListener('click', () => set(true));
  if (restore) restore.addEventListener('click', () => set(false));
  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    if (String(event.key || '').toLowerCase() !== 't') return;
    if (wbHmiEditable(event.target) || wbHmiModalOpen()) return;
    set(!on);
    event.preventDefault();
  });
})();
function backFallback(hash){
  const h = String(hash || location.hash || '');
  if (/^#?\/?(subject|board|card|lab)\//.test(h)) return 'knowledge';
  if (/^#?\/?(knowledge|toolbox|build)$/.test(h)) return 'today';
  return 'today';
}
(function bindBack(){
  const btn = document.getElementById('backBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const before = location.hash;
    if (history.length > 1) {
      history.back();
      setTimeout(() => {
        if (location.hash === before) navigate(backFallback(before));
      }, 220);
      return;
    }
    navigate(backFallback(before));
  });
})();

(function bindCardFold(){
  const KEY = 'wb-fold-titles';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  const titleOf = card => {
    const h = card.querySelector(':scope > .section-title h2, :scope > .section-title .section-title');
    return h ? h.textContent.trim().slice(0, 40) : '';
  };
  const apply = () => {
    const map = read();
    document.querySelectorAll('#view .card, #view .sec-card').forEach(card => {
      if (!card.querySelector(':scope > .section-title')) return;
      const k = titleOf(card);
      if (!k) return;
      card.classList.toggle('is-folded', !!map[k]);
      const h = card.querySelector(':scope > .section-title h2');
      if (h) { h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', card.classList.contains('is-folded') ? 'false' : 'true'); }
    });
  };
  document.addEventListener('click', e => {
    const h = e.target.closest('#view .section-title h2');
    if (!h) return;
    const card = h.closest('.card, .sec-card');
    if (!card || !card.querySelector(':scope > .section-title')) return;
    const k = titleOf(card);
    if (!k) return;
    const map = read();
    const next = !card.classList.contains('is-folded');
    card.classList.toggle('is-folded', next);
    if (h) h.setAttribute('aria-expanded', next ? 'false' : 'true');
    if (next) map[k] = 1; else delete map[k];
    save(map);
  });
  const view = document.getElementById('view');
  if (view && 'MutationObserver' in window) {
    new MutationObserver(() => requestAnimationFrame(apply)).observe(view, { childList: true, subtree: true });
  }
  apply();
})();

(function bindGlobalAssist(){
  const skip = document.getElementById('skipToMain');
  if (skip) skip.addEventListener('click', event => {
    event.preventDefault();
    const view = document.getElementById('view');
    if (!view) return;
    view.focus({ preventScroll: true });
    view.scrollIntoView({ block: 'start' });
  });
  const syncNext = () => {
    const btn = document.getElementById('nextBestBtn');
    if (!btn) return;
    const nb = window.WB && window.WB.nextBest;
    const pick = nb && nb.peek ? nb.peek() : null;
    const tip = pick && pick.label
      ? '一键下一步：' + pick.label + (pick.reason ? ' · 依据：' + pick.reason : '') + '（Alt+N 执行' + (pick.canSwap ? '，Alt+Shift+N 换一个' : '') + '）'
      : '一键下一步（Alt+N）：自动开始今日任务 / 今日课表 / 到期复习 / 上次位置';
    btn.title = tip;
    btn.setAttribute('aria-label', pick && pick.label ? '一键下一步：' + pick.label + (pick.reason ? '，依据：' + pick.reason : '') : '一键下一步（Alt+N）');
    const label = btn.querySelector('.next-best-label');
    if (label) label.textContent = pick && pick.label ? pick.label : '下一步';
    btn.classList.toggle('has-target', !!(pick && pick.label));
  };
  syncNext();
  window.addEventListener('hashchange', () => setTimeout(syncNext, 100));
  window.addEventListener('wb:apply', syncNext);
  document.addEventListener('click', event => {
    if (event.target && event.target.closest && event.target.closest('[data-action], [data-nav]')) setTimeout(syncNext, 140);
  });
  setInterval(syncNext, 5000);
  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey) return;
    const t = event.target;
    if (wbHmiEditable(t) || wbHmiModalOpen()) return;
    const k = String(event.key || '').toLowerCase();
    if (k === 'n') {
      event.preventDefault();
      const nb = window.WB && window.WB.nextBest;
      if (event.shiftKey && nb && typeof nb.cycle === 'function') nb.cycle();
      else if (nb && typeof nb.run === 'function') nb.run();
      else { const btn = document.getElementById('nextBestBtn'); if (btn) btn.click(); }
      setTimeout(syncNext, 140);
      return;
    }
    if (k === 'f') {
      event.preventDefault();
      if (window.WB && typeof window.WB.openFuncCatalog === 'function') window.WB.openFuncCatalog();
      else { const btn = document.getElementById('funcBtn'); if (btn) btn.click(); }
      return;
    }
    if (k === 'h') {
      event.preventDefault();
      if (typeof navigate === 'function') navigate('today');
      else location.hash = '#/today';
      return;
    }
    });
})();

(function bindLearningKeys(){
  function editable(t){ return !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))); }
  function modalOpen(){ return !!document.querySelector('.wb-set.open, .drawer.show, .wbd-sheet:not([hidden]), #wbOnboard.open'); }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || !event.altKey || event.ctrlKey || event.metaKey) return;
    if (String(event.key || '').toLowerCase() !== 'm') return;
    if (editable(event.target) || modalOpen()) return;
    event.preventDefault();
    const qb = document.getElementById('quickNoteBtn');
    if (qb) qb.click();
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.key !== 'Escape' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!document.body.classList.contains('focus-mode')) return;
    if (document.querySelector('.drawer.show')) return;
    event.preventDefault();
    document.body.classList.remove('focus-mode');
    if (typeof render === 'function') render();
    if (typeof toast === 'function') toast('已退出专注模式');
  });
})();

(function bindGlobalKeyboardAndDrawer(){
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;
    const t = event.target;
    if (!t || t.nodeType !== 1 || !t.matches) return;
    if (t.matches('button, a[href], input, select, textarea, summary, [contenteditable]')) return;
    const rb = t.closest('[role="button"]');
    if (!rb || rb !== t || t.getAttribute('aria-disabled') === 'true') return;
    event.preventDefault();
    rb.click();
  });
  const drawer = document.getElementById('drawer');
  const panel = document.getElementById('drawerPanel');
  if (!drawer || !panel) return;
  let open = false, opener = null;
  panel.setAttribute('tabindex', '-1');
  const focusables = () => Array.prototype.slice.call(panel.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(el => !el.disabled && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0);
  const sync = () => {
    const now = drawer.classList.contains('show');
    if (now === open) return;
    open = now;
    if (now) {
      opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
      drawer.removeAttribute('aria-hidden');
      requestAnimationFrame(() => {
        if (!drawer.classList.contains('show') || panel.contains(document.activeElement)) return;
        const first = panel.querySelector('input, select, textarea, button, a[href]');
        (first || panel).focus({ preventScroll: true });
      });
    } else {
      drawer.setAttribute('aria-hidden', 'true');
      if (opener && opener.isConnected && typeof opener.focus === 'function') {
        try { opener.focus({ preventScroll: true }); } catch (error) {}
      }
      opener = null;
    }
  };
  new MutationObserver(sync).observe(drawer, { attributes: true, attributeFilter: ['class'] });
  if (!drawer.hasAttribute('aria-hidden')) drawer.setAttribute('aria-hidden', 'true');
  document.addEventListener('keydown', event => {
    if (!drawer.classList.contains('show')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (typeof closeDrawer === 'function') closeDrawer();
      return;
    }
    if (event.key !== 'Tab') return;
    const list = focusables();
    if (!list.length) { event.preventDefault(); panel.focus({ preventScroll: true }); return; }
    const first = list[0], last = list[list.length - 1];
    if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
      event.preventDefault(); last.focus({ preventScroll: true });
    } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
      event.preventDefault(); first.focus({ preventScroll: true });
    }
  }, true);
})();

(function bindRouteFocusMeta(){
  const view = document.getElementById('view');
  if (!view) return;
  const keyOf = () => (location.hash || '#today').replace(/^#\/?/, '') || 'today';
  let lastKey = keyOf(), timer = 0;
  const sync = focus => {
    document.querySelectorAll('#nav button[aria-current], #railSys button[aria-current]').forEach(b => b.removeAttribute('aria-current'));
    const active = document.querySelector('#nav button.active, #railSys button.active');
    if (active) active.setAttribute('aria-current', 'page');
    const title = ((document.getElementById('crumbTitle') || {}).textContent || '').trim();
    const kicker = ((document.getElementById('crumbKicker') || {}).textContent || '').trim();
    document.title = (title ? title + ' · ' : '') + '守中致通 · 学业工作台';
    const live = document.getElementById('routeLive');
    if (live) live.textContent = (kicker && kicker !== title ? kicker + ' · ' : '') + (title || '学业工作台');
    if (focus) { try { view.focus({ preventScroll: true }); } catch (error) {} }
  };
  window.addEventListener('hashchange', () => {
    const key = keyOf();
    if (key === lastKey) return;
    lastKey = key;
    clearTimeout(timer);
    timer = setTimeout(() => sync(true), 60);
  });
  const crumb = document.getElementById('crumbTitle');
  if (crumb && 'MutationObserver' in window) new MutationObserver(() => sync(false)).observe(crumb, { childList: true, subtree: true, characterData: true });
  sync(false);
})();

/* ============================================================
   可拖动面板：右栏宽度、顶栏高度（左栏宽度由 bindRailWidth 管）
   所有值都存 localStorage，双击恢复默认；顶栏实时高度写入 --topbar-live-h 供右栏抽屉避让。
   ============================================================ */
(function bindPanelResize(){
  const RIGHT_KEY = 'sz-prefs-right-w-v1';
  const TOP_KEY = 'sz-prefs-topbar-h-v1';
  const RIGHT_MIN = 280, RIGHT_MAX = 640;
  const TOP_MIN = 48, TOP_MAX = 112;
  const clampR = w => Math.min(RIGHT_MAX, Math.max(RIGHT_MIN, Math.round(w)));
  const clampT = h => Math.min(TOP_MAX, Math.max(TOP_MIN, Math.round(h)));
  const app = document.querySelector('.app');
  const main = document.querySelector('.main');
  const topbar = document.querySelector('.main .topbar');
  const right = document.getElementById('rightRail');
  const savedRight = () => { try { const n = Number(localStorage.getItem(RIGHT_KEY)); return n ? clampR(n) : 0; } catch (e) { return 0; } };
  const savedTop = () => { try { const n = Number(localStorage.getItem(TOP_KEY)); return n ? clampT(n) : 0; } catch (e) { return 0; } };
  let rightDragging = false;

  function autoRightWidth(){
    if (!app) return 420;
    const cs = getComputedStyle(app);
    const gap = parseFloat(cs.columnGap) || 10;
    const padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    const railEl = document.querySelector('.rail');
    const railW = Math.round(railEl ? railEl.getBoundingClientRect().width : 156);
    const available = app.clientWidth - padL - padR - railW - gap * 2;
    return Math.max(RIGHT_MIN, Math.min(560, Math.round(available / 2.618)));
  }
  function paintRightWidth(){
    if (!app) return;
    const saved = savedRight();
    const w = saved || autoRightWidth();
    app.style.setProperty('--right-w', w + 'px');
    const h = document.getElementById('rightResizer');
    if (h) { h.setAttribute('aria-valuenow', String(w)); h.setAttribute('aria-valuemin', String(RIGHT_MIN)); h.setAttribute('aria-valuemax', String(RIGHT_MAX)); }
  }
  function setRightWidth(w, persist){
    if (!app) return;
    const val = clampR(w);
    app.style.setProperty('--right-w', val + 'px');
    if (persist) { try { localStorage.setItem(RIGHT_KEY, String(val)); } catch (e) {} }
    const h = document.getElementById('rightResizer');
    if (h) h.setAttribute('aria-valuenow', String(val));
  }
  function resetRightWidth(){ try { localStorage.removeItem(RIGHT_KEY); } catch (e) {} paintRightWidth(); }

  paintRightWidth();
  if (window.ResizeObserver && app) {
    try {
      /* 观察回调只排队到下一帧再写宽度变量，避免“改样式→再次触发观察”的 ResizeObserver 循环报错 */
      let rafRight = 0;
      const ro = new ResizeObserver(() => { if (savedRight() || rightDragging) return; cancelAnimationFrame(rafRight); rafRight = requestAnimationFrame(paintRightWidth); });
      ro.observe(app);
      const railEl = document.querySelector('.rail');
      if (railEl) ro.observe(railEl);
    } catch (e) {}
  }
  window.addEventListener('resize', () => { if (!savedRight() && !rightDragging) paintRightWidth(); });
  window.addEventListener('wb:apply', () => { if (!rightDragging) paintRightWidth(); });

  document.addEventListener('pointerdown', function (event) {
    const handle = event.target && event.target.closest ? event.target.closest('.right-resizer') : null;
    if (!handle) return;
    if (document.body.classList.contains('no-right')) return;
    const panel = document.querySelector('.app > .right');
    if (!panel) return;
    let dragging = true, startX = event.clientX, startW = panel.getBoundingClientRect().width;
    rightDragging = true;
    document.body.classList.add('right-resizing');
    const onMove = ev => {
      if (!dragging) return;
      setRightWidth(startW + (startX - ev.clientX), false);
    };
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      rightDragging = false;
      document.body.classList.remove('right-resizing');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', stop);
      document.removeEventListener('pointercancel', stop);
      const w = panel.getBoundingClientRect().width;
      if (w > 0) setRightWidth(w, true);
      event.preventDefault();
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', stop);
    document.addEventListener('pointercancel', stop);
    event.preventDefault();
  });
  document.addEventListener('dblclick', function (event) {
    const handle = event.target && event.target.closest ? event.target.closest('.right-resizer') : null;
    if (handle) { resetRightWidth(); event.preventDefault(); }
  });
  document.addEventListener('keydown', function (event) {
    const handle = event.target && event.target.closest ? event.target.closest('.right-resizer') : null;
    if (!handle) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const panel = document.querySelector('.app > .right');
      const cur = panel ? panel.getBoundingClientRect().width : (savedRight() || autoRightWidth());
      setRightWidth(cur + (event.key === 'ArrowLeft' ? 16 : -16), true);
      event.preventDefault();
    } else if (event.key === 'Home') { resetRightWidth(); event.preventDefault(); }
  });

  /* 顶栏高度拖动：把手在顶栏下边缘；双击复位 */
  function paintTopHeight(){
    if (!main) return;
    const saved = savedTop();
    if (saved) main.style.setProperty('--topbar-h', saved + 'px');
    else main.style.removeProperty('--topbar-h');
    const h = document.getElementById('topbarResizer');
    if (h && topbar) h.setAttribute('aria-valuenow', String(Math.round(topbar.getBoundingClientRect().height)));
  }
  function setTopHeight(h, persist){
    if (!main) return;
    const val = clampT(h);
    main.style.setProperty('--topbar-h', val + 'px');
    if (persist) { try { localStorage.setItem(TOP_KEY, String(val)); } catch (e) {} }
  }
  function resetTopHeight(){ try { localStorage.removeItem(TOP_KEY); } catch (e) {} paintTopHeight(); }

  paintTopHeight();
  const topHandle = document.getElementById('topbarResizer');
  if (topHandle && topbar) {
    let dragging = false, startY = 0, startH = 0;
    topHandle.addEventListener('pointerdown', function (event) {
      dragging = true; startY = event.clientY; startH = topbar.getBoundingClientRect().height;
      document.body.classList.add('topbar-resizing');
      event.preventDefault();
    });
    document.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      setTopHeight(startH + (event.clientY - startY), false);
    });
    const stopTop = () => {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('topbar-resizing');
      const h = topbar.getBoundingClientRect().height;
      if (h > 0) setTopHeight(h, true);
    };
    document.addEventListener('pointerup', stopTop);
    document.addEventListener('pointercancel', stopTop);
    topHandle.addEventListener('dblclick', function (event) { resetTopHeight(); event.preventDefault(); });
    topHandle.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      const cur = topbar.getBoundingClientRect().height;
      setTopHeight(cur + (event.key === 'ArrowDown' ? 8 : -8), true);
      event.preventDefault();
    });
  }

  /* 顶栏实时高度：供 ≤1280 右栏抽屉 top 避让（换行、拖动、缩放都会更新） */
  function publishTopLive(){
    if (!topbar) return;
    const h = Math.ceil(topbar.getBoundingClientRect().height || 0);
    if (h > 0) document.documentElement.style.setProperty('--topbar-live-h', h + 'px');
    if (main) main.classList.toggle('topbar-tight', main.clientWidth < 900);
  }
  publishTopLive();
  window.addEventListener('resize', publishTopLive);
  window.addEventListener('wb:apply', () => setTimeout(publishTopLive, 40));
  if (window.ResizeObserver && topbar) {
    try {
      /* 同上：顶栏折叠改 class 会改顶栏自身尺寸，排到下一帧再测量，避免 ResizeObserver 循环告警 */
      let rafTop = 0;
      new ResizeObserver(() => { cancelAnimationFrame(rafTop); rafTop = requestAnimationFrame(publishTopLive); }).observe(topbar);
    } catch (e) {}
  }
  setTimeout(publishTopLive, 300);
  document.addEventListener('click', function () { setTimeout(publishTopLive, 60); }, true);
})();
