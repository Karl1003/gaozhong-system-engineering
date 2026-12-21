/* 面板布局引擎：总览专用入口 + 全站通用小面板布局（拖动排序 / 收起 / 大小 / 重置） */
(function (WB) {
  'use strict';
  const SKIN_KEY = 'wb-dash-skin';
  const SIZE_KEY = 'wb-dash-today-size-v1';
  const GROUP_KEY = 'wb-panel-layout-v1';
  const SKINS = ['default', 'cold', 'ledger', 'soviet'];
  const SKIN_LABEL = { default: '默认', cold: '轨道控制', ledger: '台账', soviet: '苏式' };
  const SIZES = ['auto', 'third', 'half', 'full'];
  const SIZE_LABEL = { auto: '自适应', third: '窄', half: '半宽', full: '整行' };
  const GSIZES = ['auto', 'narrow', 'half', 'full'];
  const GSIZE_LABEL = { auto: '自适应', narrow: '窄', half: '半宽', full: '整行' };
  const NO_DRAG = 'button,a,input,textarea,select,label,summary,[contenteditable],[role="button"],.dash-menu,.dash-name,.px-tools,.px-menu';
  const DASH_ROW_UNIT = 4;
  const DASH_GAP = 15;
  const TEXT_TAGS = /^(P|H1|H2|H3|H4|H5|H6|LI|TD|TH|BLOCKQUOTE|PRE|CODE|SPAN|B|STRONG|EM|SMALL|I|TIME)$/;
  const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function readMap(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || '{}');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function writeMap(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function animatePanels(panels, mutate) {
    if (reduced() || !panels.length) { mutate(); return; }
    panels.forEach(el => { if (el.getAnimations) el.getAnimations().forEach(a => a.cancel()); });
    const before = new Map(panels.map(el => [el, el.getBoundingClientRect()]));
    mutate();
    panels.forEach(el => {
      const a = before.get(el);
      if (!a) return;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      if (el.animate) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }
  function canStartDrag(e) {
    if (e.button && e.button !== 0) return false;
    const t = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
    if (!t || t.closest(NO_DRAG)) return false;
    if (TEXT_TAGS.test(t.tagName)) return false;
    const sel = window.getSelection && window.getSelection();
    if (sel && String(sel).length) return false;
    return true;
  }
  function columnsOf(el) {
    try {
      const cs = getComputedStyle(el);
      if (cs.display.indexOf('grid') === -1) return 0;
      const cols = cs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
      return cols.length;
    } catch (e) { return 0; }
  }
  function createGroup(dash, opts) {
    opts = opts || {};
    const generic = opts.mode === 'generic';
    const bar = opts.bar || null;
    const names = opts.names || {};
    const colClass = opts.collapsedClass || (generic ? 'is-px-collapsed' : 'is-collapsed');
    const readOrder = opts.readOrder || (() => []);
    const saveOrder = opts.saveOrder || (() => {});
    const readHidden = opts.readHidden || (() => []);
    const saveHidden = opts.saveHidden || (() => {});
    const getPanels = opts.getPanels || (() => Array.from(dash.children).filter(el => el.matches(opts.itemSelector || '.dash-block')));
    const idOf = opts.idOf || (el => el.dataset.block || el.dataset.pxId || '');
    const nameOf = id => names[id] || id;
    const panelOf = target => {
      const panel = target && target.closest ? target.closest(generic ? '.wb-px' : '.dash-block') : null;
      return panel && panel.parentElement === dash ? panel : null;
    };
    let skins = opts.skins ? readMap(SKIN_KEY) : {};
    let sizes = generic ? Object.assign({}, opts.readSizes ? opts.readSizes() : {}) : readMap(SIZE_KEY);
    const persistSize = () => { if (generic) { if (opts.saveSizes) opts.saveSizes(sizes); } else writeMap(SIZE_KEY, sizes); };
    const persistSkin = () => { if (opts.skins) writeMap(SKIN_KEY, skins); };
    const defaultOrder = opts.defaultOrder ? opts.defaultOrder.slice() : getPanels().map(idOf);
    const isTodayDash = !generic && opts.mode === 'today';
    let masonryRaf = 0;
    let masonrySpans = new Map();
    const masonryBase = block => {
      const w = dash.clientWidth || 0;
      const s = SIZES.includes(sizes[idOf(block)]) ? sizes[idOf(block)] : 'auto';
      if (block.classList.contains(colClass)) {
        return { span: w < 700 ? 12 : w < 1040 ? 6 : 4, flex: false };
      }
      if (block.classList.contains('is-collapsed')) return { span: w < 760 ? 12 : 4, flex: true };
      const key = block.dataset.block || '';
      if (s === 'full') return { span: 12, flex: false };
      if (s === 'half') return { span: 6, flex: false };
      if (s === 'third') return { span: 4, flex: false };
      if (key === 'notes' || w < 680) return { span: 12, flex: false };
      if (w < 1040) return { span: key === 'rec' ? 12 : 6, flex: true };
      return { span: key === 'rec' ? 8 : 4, flex: true };
    };
    const packMasonrySpans = blocks => {
      const w = dash.clientWidth || 0;
      const map = new Map();
      const visible = blocks.filter(b => !b.classList.contains('is-collapsed'));
      if (w < 760) {
        visible.forEach(b => map.set(b, 12));
        return map;
      }
      const rows = [];
      let cur = [];
      let used = 0;
      const flush = () => {
        if (!cur.length) return;
        let left = 12 - used;
        let flex = cur.filter(x => x.flex);
        let guard = 0;
        while (left > 0 && flex.length && guard < 48) {
          for (let i = 0; i < flex.length && left > 0; i += 1) {
            if (flex[i].span < 12) { flex[i].span += 1; left -= 1; }
          }
          guard += 1;
        }
        rows.push(cur);
        cur = [];
        used = 0;
      };
      blocks.forEach(block => {
        if (block.classList.contains('is-collapsed')) return;
        const base = masonryBase(block);
        let span = base.span;
        const flex = base.flex;
        if (used > 0 && used + span > 12) {
          const rem = 12 - used;
          if (flex && rem >= 4) span = rem;
          else flush();
        }
        if (span > 12) span = 12;
        cur.push({ block: block, span: span, flex: flex });
        used += span;
        if (used >= 12) flush();
      });
      flush();
      rows.forEach(row => row.forEach(x => map.set(x.block, x.span)));
      return map;
    };
    const layoutMasonryBlock = block => {
      if (!isTodayDash || !block) return;
      if (block.classList.contains('is-collapsed')) { block.style.gridColumn = ''; block.style.gridRowEnd = ''; block.__msCol = ''; block.__msRows = ''; return; }
      const span = masonrySpans.get(block) || masonryBase(block).span;
      const col = 'span ' + span + ' / span ' + span;
      if (block.__msCol !== col) { block.style.gridColumn = col; block.__msCol = col; }
      const h = block.getBoundingClientRect().height;
      if (!h) return;
      const rows = Math.max(1, Math.ceil((h + DASH_GAP) / DASH_ROW_UNIT));
      if (block.__msRows !== rows) { block.style.gridRowEnd = 'span ' + rows; block.__msRows = rows; }
    };
    const layoutMasonry = () => {
      if (!isTodayDash) return;
      const blocks = getPanels();
      masonrySpans = packMasonrySpans(blocks);
      blocks.forEach(layoutMasonryBlock);
    };
    const scheduleMasonry = () => {
      if (!isTodayDash || masonryRaf) return;
      masonryRaf = requestAnimationFrame(() => { masonryRaf = 0; layoutMasonry(); });
    };
    if (dash.__masonryRO) { dash.__masonryRO.disconnect(); dash.__masonryRO = null; }
    if (dash.__masonryRaf) { cancelAnimationFrame(dash.__masonryRaf); dash.__masonryRaf = 0; }

    const applySkin = block => {
      if (!opts.skins) return;
      const k = idOf(block);
      const s = SKINS.includes(skins[k]) ? skins[k] : 'default';
      if (s === 'default') block.removeAttribute('data-skin'); else block.dataset.skin = s;
      const b = block.querySelector('[data-dash-skin]');
      if (b) b.textContent = SKIN_LABEL[s];
    };
    const applyGenericSize = (block, s) => {
      const k = idOf(block);
      if (s === 'auto') {
        block.removeAttribute('data-px-size');
        block.style.gridColumn = '';
        block.style.flex = '';
        block.style.flexBasis = '';
        block.style.width = '';
      } else {
        block.dataset.pxSize = s;
        const cols = columnsOf(dash);
        if (cols >= 2) {
          if (s === 'full') block.style.gridColumn = '1 / -1';
          else {
            const n = s === 'half' ? Math.max(1, Math.ceil(cols / 2)) : 1;
            block.style.gridColumn = 'span ' + Math.min(cols, n) + ' / span ' + Math.min(cols, n);
          }
        } else if (cols === 0) {
          const cs = getComputedStyle(dash);
          if (cs.display.indexOf('flex') !== -1 && cs.flexDirection.indexOf('row') === 0) {
            block.style.gridColumn = '';
            if (s === 'full') { block.style.flex = '1 1 100%'; block.style.flexBasis = ''; }
            else if (s === 'half') { block.style.flex = '0 1 calc(50% - 10px)'; block.style.flexBasis = ''; }
            else { block.style.flex = '0 1 260px'; block.style.flexBasis = ''; }
          }
        }
      }
      const b = block.querySelector('[data-dash-size]');
      if (b) b.textContent = generic ? GSIZE_LABEL[s] : SIZE_LABEL[s];
    };
    const applySize = block => {
      const k = idOf(block);
      if (generic) {
        const raw = sizes[k];
        const s = GSIZES.includes(raw) ? raw : 'auto';
        applyGenericSize(block, s);
      } else {
        const s = SIZES.includes(sizes[k]) ? sizes[k] : 'auto';
        if (s === 'auto') block.removeAttribute('data-size'); else block.dataset.size = s;
        const b = block.querySelector('[data-dash-size]');
        if (b) b.textContent = SIZE_LABEL[s];
        layoutMasonryBlock(block);
        scheduleMasonry();
      }
    };
    const paintBar = () => {
      if (!bar) return;
      const hidden = readHidden();
      if (!hidden.length) {
        bar.hidden = true;
        bar.style.display = 'none';
        bar.innerHTML = '';
        return;
      }
      bar.hidden = false;
      bar.style.display = '';
      bar.innerHTML = `<span class="dash-hint">已收起 ${hidden.length} 块${hidden.map(k => `<button class="btn ghost small" data-dash-restore="${escHtml(k)}">＋ ${escHtml(nameOf(k))}</button>`).join('')}</span>`;
    };
    const updateHideControl = (block, on) => {
      const x = block.querySelector('[data-dash-hide]');
      if (x) { x.textContent = on ? '展开' : '收起'; x.title = on ? `展开「${nameOf(idOf(block))}」` : `收起「${nameOf(idOf(block))}」`; }
    };
    const setCollapsed = (block, on, doAnimate) => {
      const k = idOf(block);
      const list = readHidden();
      const next = on ? [...new Set(list.concat([k]))] : list.filter(x => x !== k);
      saveHidden(next);
      const run = () => {
        block.classList.toggle(colClass, on);
        updateHideControl(block, on);
        if (!generic) { layoutMasonryBlock(block); scheduleMasonry(); }
      };
      if (doAnimate) animatePanels(getPanels(), run); else run();
      paintBar();
    };
    const persistOrder = () => saveOrder(getPanels().map(idOf));
    const restoreOrder = list => {
      list.forEach(k => {
        const el = getPanels().find(x => idOf(x) === k);
        if (el) dash.appendChild(el);
      });
    };
    const movePanel = (block, dir) => {
      const list = getPanels();
      const i = list.indexOf(block);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= list.length) return;
      const ref = dir < 0 ? list[j] : list[j].nextSibling;
      animatePanels(list, () => dash.insertBefore(block, ref));
      persistOrder();
    };
    const startDrag = (e, block) => {
      const pointerId = e.pointerId;
      const sx = e.clientX, sy = e.clientY;
      let started = false, moved = false;
      const closeMenus = () => dash.querySelectorAll('.px-menu[open], .dash-menu[open]').forEach(d => { d.open = false; });
      const move = ev => {
        if (ev.pointerId !== pointerId) return;
        if (!started) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
          started = true;
          closeMenus();
          block.classList.add('is-dragging');
          document.body.classList.add('is-dragging-block');
          const sel = window.getSelection && window.getSelection();
          if (sel && sel.removeAllRanges) sel.removeAllRanges();
          try { dash.setPointerCapture(pointerId); } catch (err) {}
        }
        ev.preventDefault();
        const x = ev.clientX, y = ev.clientY;
        const panels = getPanels();
        const others = panels.filter(el => el !== block);
        if (!others.length) return;
        let target = null;
        const hit = document.elementFromPoint ? document.elementFromPoint(x, y) : null;
        const hitPanel = hit && hit.closest ? hit.closest(generic ? '.wb-px' : '.dash-block') : null;
        if (hitPanel && hitPanel !== block && hitPanel.parentElement === dash) target = hitPanel;
        if (!target) {
          let best = Infinity;
          others.forEach(el => {
            const r = el.getBoundingClientRect();
            const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
            const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
            const d = dx * dx + dy * dy;
            if (d < best) { best = d; target = el; }
          });
        }
        if (!target) return;
        const r = target.getBoundingClientRect();
        const horizontal = others.some((el, i) => {
          const a = el.getBoundingClientRect();
          return others.slice(i + 1).some(o => {
            const b = o.getBoundingClientRect();
            return Math.abs((a.top + a.height / 2) - (b.top + b.height / 2)) < 6 && Math.abs((a.left + a.width / 2) - (b.left + b.width / 2)) > 6;
          });
        });
        let ref;
        if (horizontal) {
          const sameRow = y >= r.top - 4 && y <= r.bottom + 4;
          if (sameRow) ref = x < r.left + r.width / 2 ? target : target.nextSibling;
          else ref = y < r.top + r.height / 2 ? target : target.nextSibling;
        } else {
          ref = y < r.top + r.height / 2 ? target : target.nextSibling;
        }
        if (block.nextSibling === ref || ref === block) return;
        moved = true;
        animatePanels(panels, () => dash.insertBefore(block, ref));
      };
      const end = ev => {
        if (ev && ev.pointerId !== pointerId) return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
        if (started) {
          block.classList.remove('is-dragging');
          document.body.classList.remove('is-dragging-block');
          try { dash.releasePointerCapture(pointerId); } catch (err) {}
        }
        if (moved) persistOrder();
      };
      window.addEventListener('pointermove', move, { passive: false });
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    };

    if (opts.applyOrder !== false) restoreOrder(readOrder());
    getPanels().forEach(block => {
      const k = idOf(block);
      applySkin(block);
      applySize(block);
      if (readHidden().includes(k)) block.classList.add(colClass);
      updateHideControl(block, block.classList.contains(colClass));
    });
    if (dash.__pxClick) dash.removeEventListener('click', dash.__pxClick);
    dash.__pxClick = e => {
      const t = e.target;
      if (!t || !t.closest || !dash.contains(t)) return;
      const hideBtn = t.closest('[data-dash-hide]');
      if (hideBtn) {
        e.stopPropagation();
        const block = panelOf(hideBtn); if (!block) return;
        const menu = hideBtn.closest('details'); if (menu) menu.open = false;
        setCollapsed(block, !block.classList.contains(colClass), true);
        return;
      }
      const expandBtn = t.closest('[data-dash-expand], .dash-mini');
      if (expandBtn) {
        e.stopPropagation();
        const block = panelOf(expandBtn); if (!block) return;
        setCollapsed(block, false, true);
        return;
      }
      const sizeBtn = t.closest('[data-dash-size]');
      if (sizeBtn) {
        e.stopPropagation();
        const block = panelOf(sizeBtn); if (!block) return;
        const k = idOf(block);
        const menu = sizeBtn.closest('details'); if (menu) menu.open = false;
        const cycle = generic ? GSIZES : SIZES;
        const cur = cycle.includes(sizes[k]) ? sizes[k] : 'auto';
        sizes[k] = cycle[(cycle.indexOf(cur) + 1) % cycle.length];
        persistSize();
        animatePanels(getPanels(), () => applySize(block));
        return;
      }
      const skinBtn = t.closest('[data-dash-skin]');
      if (skinBtn) {
        e.stopPropagation();
        const block = panelOf(skinBtn); if (!block) return;
        const k = idOf(block);
        const menu = skinBtn.closest('details'); if (menu) menu.open = false;
        const cur = SKINS.includes(skins[k]) ? skins[k] : 'default';
        skins[k] = SKINS[(SKINS.indexOf(cur) + 1) % SKINS.length];
        persistSkin();
        applySkin(block);
        return;
      }
      const moveBtn = t.closest('[data-px-move]');
      if (moveBtn) {
        e.stopPropagation();
        const block = panelOf(moveBtn); if (!block) return;
        const menu = moveBtn.closest('details'); if (menu) menu.open = false;
        movePanel(block, Number(moveBtn.dataset.pxMove) || 0);
        return;
      }
      const resetBtn = t.closest('[data-dash-reset]');
      if (resetBtn) {
        e.stopPropagation();
        const menu = resetBtn.closest('details'); if (menu) menu.open = false;
        if (generic) {
          if (opts.clearState) opts.clearState();
          saveHidden([]);
          sizes = {};
          persistSize();
          const ordered = defaultOrder.slice();
          restoreOrder(ordered);
          getPanels().forEach(block => {
            block.classList.remove(colClass);
            block.removeAttribute('data-px-size');
            block.style.gridColumn = ''; block.style.flex = ''; block.style.flexBasis = ''; block.style.width = '';
            updateHideControl(block, false);
          });
          saveOrder(ordered);
          if (typeof opts.onReset === 'function') opts.onReset();
        } else {
          saveOrder(opts.defaultOrder || []);
          saveHidden([]);
          skins = {};
          sizes = {};
          writeMap(SKIN_KEY, {});
          writeMap(SIZE_KEY, {});
          if (typeof opts.onReset === 'function') opts.onReset();
        }
      }
    };
    dash.addEventListener('click', dash.__pxClick);
    if (dash.__pxDown) dash.removeEventListener('pointerdown', dash.__pxDown);
    dash.__pxDown = e => {
      if (!canStartDrag(e)) return;
      const block = panelOf(e.target);
      if (!block) return;
      startDrag(e, block);
    };
    dash.addEventListener('pointerdown', dash.__pxDown);
    if (bar) {
      if (bar.__pxBarClick) bar.removeEventListener('click', bar.__pxBarClick);
      bar.__pxBarClick = e => {
        const restore = e.target.closest('[data-dash-restore]');
        if (!restore) return;
        const block = getPanels().find(x => idOf(x) === restore.dataset.dashRestore);
        if (block) setCollapsed(block, false, true);
      };
      bar.addEventListener('click', bar.__pxBarClick);
    }
    if (generic && typeof ResizeObserver === 'function') {
      if (dash.__pxRO) dash.__pxRO.disconnect();
      dash.__pxRO = new ResizeObserver(() => {
        if (!dash.isConnected) { dash.__pxRO.disconnect(); return; }
        if (dash.__pxRaf) return;
        dash.__pxRaf = requestAnimationFrame(() => { dash.__pxRaf = 0; getPanels().forEach(applySize); });
      });
      dash.__pxRO.observe(dash);
    }
    if (isTodayDash && typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(entries => {
        if (!dash.isConnected) { ro.disconnect(); dash.__masonryRO = null; return; }
        for (const entry of entries) {
          const el = entry.target;
          if (el === dash) scheduleMasonry();
          else if (el.classList && el.classList.contains('dash-block')) layoutMasonryBlock(el);
        }
      });
      ro.observe(dash);
      getPanels().forEach(block => ro.observe(block));
      dash.__masonryRO = ro;
      layoutMasonry();
      scheduleMasonry();
      setTimeout(scheduleMasonry, 180);
      setTimeout(scheduleMasonry, 520);
    }
    paintBar();
  }

  function init(root, opts) {
    const dash = root.querySelector(opts.dashSelector || '#wbDash');
    if (!dash) return;
    const bar = root.querySelector(opts.barSelector || '#dashBar');
    createGroup(dash, Object.assign({}, opts, { bar, mode: 'today', skins: true, itemSelector: '.dash-block', collapsedClass: 'is-collapsed' }));
  }

  const AUTO_GROUPS = [
    { key: 'progress.hero', sel: '.pg-hero', item: '.pg-metric' },
    { key: 'progress.grid', sel: '.pg-grid', item: '.pg-panel' },
    { key: 'progress.subjects', sel: '.pg-subs', item: '.pg-sub' },
    { key: 'status.kpis', sel: '.status-kpis', item: '.status-kpi' },
    { key: 'status.side', sel: '.status-side', item: '.card' },
    { key: 'knowledge.main', sel: '.knx-main', item: 'section.knx-card' },
    { key: 'knowledge.duo', sel: '.knx-duo', item: '.knx-card' },
    { key: 'knowledge.side', sel: '.knx-side', item: 'section.knx-side-card' },
    { key: 'practice.side', sel: '.pr-side', item: '.pr-side-card' },
    { key: 'topic.cols', sel: '.tp-cols', item: '.tp-col' },
    { key: 'subject.chapters', sel: '.subject-dir-chaps', item: '.sd-ch' },
    { key: 'build.faces', sel: '.build-page .grid.g2', item: '.face-card' },
    { key: 'build.bridges', sel: '.build-tri-grid', item: '.build-tri-card' },
    { key: 'build.human', sel: '.build-human-grid', item: '.build-human-item' },
    { key: 'build.boards', sel: '.build-page .grid.g4', item: '.card' },
    { key: 'board.panels', sel: '.bd-panels', item: '.bd-panel' }
  ];
  function readAll() { return readMap(GROUP_KEY); }
  function writeAll(all) { writeMap(GROUP_KEY, all); }
  function panelName(el, idx) {
    if (el.dataset.pxName) return el.dataset.pxName;
    const pick = el.querySelector(':scope > .section-title h2, :scope > .section-title b, :scope > summary b, :scope > .kicker, :scope > .sd-ch-head h2, :scope > .pr-side-title, :scope > .pg-sub-head .kicker, :scope > .status-kpi-head span:last-child, :scope > .build-tri-head b, :scope > .knx-card-head h2, :scope > .knx-side-head .kicker, :scope > span:first-child, :scope > h2, :scope > h3, :scope > b');
    const txt = pick && (pick.textContent || '').replace(/\s+/g, ' ').trim();
    return txt ? txt.slice(0, 18) : '面板 ' + (idx + 1);
  }
  function decoratePanel(panel, id, name, canResize) {
    panel.classList.add('wb-px');
    panel.dataset.pxId = id;
    if (!panel.querySelector(':scope > .px-tools')) {
      const tools = document.createElement('div');
      tools.className = 'px-tools';
      tools.innerHTML = `<details class="dash-menu px-menu"><summary title="面板设置：${escHtml(name)}" aria-label="面板设置：${escHtml(name)}">⋯</summary><div class="dash-menu-pop px-pop"><button type="button" class="dash-btn" data-px-move="-1" title="面板前移">前移</button><button type="button" class="dash-btn" data-px-move="1" title="面板后移">后移</button>${canResize ? '<button type="button" class="dash-btn" data-dash-size title="面板大小：自适应 → 窄 → 半宽 → 整行">自适应</button>' : ''}<button type="button" class="dash-btn" data-dash-hide title="收起成小条">收起</button><button type="button" class="dash-btn" data-dash-reset title="恢复本组默认顺序并展开">重置本组</button></div></details>`;
      panel.appendChild(tools);
    }
    if (!panel.querySelector(':scope > .px-mini')) {
      const mini = document.createElement('div');
      mini.className = 'px-mini';
      mini.innerHTML = `<b>${escHtml(name)}</b><button type="button" class="btn ghost small" data-dash-expand>展开</button>`;
      panel.appendChild(mini);
    }
  }
  function initGroup(container, cfg) {
    if (!container || container.dataset.pxReady === '1') return;
    if (container.__pxRO) { container.__pxRO.disconnect(); container.__pxRO = null; }
    const children = Array.from(container.children).filter(el => !el.matches('.px-tools,.px-mini') && !/^(SCRIPT|STYLE|TEMPLATE)$/.test(el.tagName) && el.tagName !== 'DETAILS');
    const panels = children.filter(el => !cfg.item || el.matches(cfg.item));
    if (panels.length < 2) return;
    container.dataset.pxGroup = cfg.key;
    panels.forEach((panel, idx) => {
      if (!panel.dataset.pxId) panel.dataset.pxId = cfg.key.replace(/[^a-z0-9]/gi, '-') + '-' + idx;
    });
    const names = {};
    panels.forEach((panel, idx) => { const id = panel.dataset.pxId; names[id] = panelName(panel, idx); });
    const canResize = columnsOf(container) >= 2 || (getComputedStyle(container).display.indexOf('flex') !== -1 && getComputedStyle(container).flexDirection.indexOf('row') === 0 && panels.length > 2);
    panels.forEach((panel, idx) => decoratePanel(panel, panel.dataset.pxId, names[panel.dataset.pxId], canResize));
    Object.keys(names).forEach(id => {
      const panel = panels.find(p => p.dataset.pxId === id);
      const sz = panel && panel.querySelector('[data-dash-size]');
      if (sz) sz.textContent = '自适应';
    });
    const groupState = () => readAll()[cfg.key] || {};
    const readOrder = () => { const s = groupState(); return Array.isArray(s.order) ? s.order : []; };
    const saveOrder = order => { const all = readAll(); const cur = all[cfg.key] || {}; cur.order = order; all[cfg.key] = cur; writeAll(all); };
    const readHidden = () => { const s = groupState(); return Array.isArray(s.hidden) ? s.hidden : []; };
    const saveHidden = hidden => { const all = readAll(); const cur = all[cfg.key] || {}; cur.hidden = hidden; all[cfg.key] = cur; writeAll(all); };
    const readSizes = () => { const s = groupState(); return (s.sizes && typeof s.sizes === 'object') ? s.sizes : {}; };
    const saveSizes = sizes => { const all = readAll(); const cur = all[cfg.key] || {}; cur.sizes = sizes; all[cfg.key] = cur; writeAll(all); };
    const clearState = () => { const all = readAll(); delete all[cfg.key]; writeAll(all); };
    createGroup(container, {
      mode: 'generic', names, itemSelector: cfg.item, defaultOrder: panels.map(p => p.dataset.pxId),
      getPanels: () => Array.from(container.children).filter(el => el.classList.contains('wb-px')),
      idOf: el => el.dataset.pxId || '', readOrder, saveOrder, readHidden, saveHidden, readSizes, saveSizes, clearState,
      collapsedClass: 'is-px-collapsed'
    });
    container.dataset.pxReady = '1';
  }
  let observedHost = null, observeRaf = 0;
  function watchHost(host) {
    if (!host || observedHost === host || typeof MutationObserver !== 'function') return;
    if (observedHost && observedHost.__pxObserver) observedHost.__pxObserver.disconnect();
    observedHost = host;
    const observer = new MutationObserver(() => {
      if (observeRaf) return;
      observeRaf = requestAnimationFrame(() => {
        observeRaf = 0;
        if (host.isConnected) initAll(host);
      });
    });
    observer.observe(host, { childList: true, subtree: true });
    host.__pxObserver = observer;
  }
  function initAll(root) {
    if (!root) return;
    const host = root.id === 'view' ? root : (root.closest && root.closest('#view'));
    if (host) watchHost(host);
    AUTO_GROUPS.forEach(cfg => {
      root.querySelectorAll(cfg.sel).forEach(container => {
        if (container.closest('.drawer, #rightRail')) return;
        initGroup(container, cfg);
      });
    });
  }
  if (!WB.panelLayoutDocBound) {
    WB.panelLayoutDocBound = true;
    document.addEventListener('click', e => {
      document.querySelectorAll('.px-menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      document.querySelectorAll('.px-menu[open]').forEach(d => { d.open = false; });
    });
  }
  WB.dashLayout = { init };
  WB.panelLayout = { initAll, refresh: initAll };
})(window.WB = window.WB || {});