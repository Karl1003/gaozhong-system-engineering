


(function bindQuickToggles(){
  const btnRail = document.getElementById('railDensityBtn');
  const btnRight = document.getElementById('rightRailBtn');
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
  setTimeout(sync, 800);
})();

(function bindRailWidth(){
  const COMPACT = 156, ICON = 56, MIN = 144, MAX = 320;
  const KEY = 'sz-prefs-rail-w-v1';
  const root = document.documentElement;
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
    root.style.setProperty('--rail-w', (on ? ICON : saved()) + 'px');
    document.body.classList.toggle('rail-icon', on);
  };
  const save = w => {
    try { localStorage.setItem(KEY, String(clamp(w))); } catch (error) {}
  };
  if (handle) {
    let dragging = false, startX = 0, startW = 0;
    const onMove = event => {
      if (!dragging) return;
      root.style.setProperty('--rail-w', clamp(startW + event.clientX - startX) + 'px');
    };
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove('rail-resizing');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', stop);
      document.removeEventListener('pointercancel', stop);
      const w = document.querySelector('.rail').getBoundingClientRect().width;
      root.style.setProperty('--rail-w', clamp(w) + 'px');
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
      root.style.setProperty('--rail-w', COMPACT + 'px');
    });
    handle.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const current = document.querySelector('.rail').getBoundingClientRect().width;
      const next = clamp(current + (event.key === 'ArrowRight' ? 16 : -16));
      save(next);
      root.style.setProperty('--rail-w', next + 'px');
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
    if (next) map[k] = 1; else delete map[k];
    save(map);
  });
  const view = document.getElementById('view');
  if (view && 'MutationObserver' in window) {
    new MutationObserver(() => requestAnimationFrame(apply)).observe(view, { childList: true, subtree: true });
  }
  apply();
})();

(function bindLearningKeys(){
  function editable(t){ return !!(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))); }
  function modalOpen(){ return !!document.querySelector('.wb-set.open, .drawer.show, .wbd-sheet:not([hidden])'); }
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
