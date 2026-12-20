/* 总览面板布局引擎：显性拖动/大小/版式/收放 + FLIP 即时重排 */
(function (WB) {
  'use strict';
  const SKIN_KEY = 'wb-dash-skin';
  const SIZE_KEY = 'wb-dash-today-size-v1';
  const SKINS = ['default', 'cold', 'ledger', 'soviet'];
  const SKIN_LABEL = { default: '默认', cold: '冷光', ledger: '台账', soviet: '苏式' };
  const SIZES = ['auto', 'third', 'half', 'full'];
  const SIZE_LABEL = { auto: '自适应', third: '窄', half: '半宽', full: '整行' };
  const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function readMap(key) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || '{}');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function writeMap(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function init(root, opts) {
    const dash = root.querySelector(opts.dashSelector || '#wbDash');
    if (!dash) return;
    const bar = root.querySelector(opts.barSelector || '#dashBar');
    const names = opts.names || {};
    const readOrder = opts.readOrder, saveOrder = opts.saveOrder, readHidden = opts.readHidden, saveHidden = opts.saveHidden;
    readOrder().forEach(k => {
      const el = dash.querySelector(`.dash-block[data-block="${k}"]`);
      if (el) dash.appendChild(el);
    });
    let skins = readMap(SKIN_KEY);
    let sizes = readMap(SIZE_KEY);
    const els = () => Array.from(dash.querySelectorAll('.dash-block'));
    const animate = mutate => {
      if (reduced()) { mutate(); return; }
      els().forEach(el => { if (el.getAnimations) el.getAnimations().forEach(a => a.cancel()); });
      const before = new Map(els().map(el => [el, el.getBoundingClientRect()]));
      mutate();
      els().forEach(el => {
        const a = before.get(el);
        if (!a) return;
        const b = el.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        if (el.animate) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      });
    };
    const persistOrder = () => saveOrder(els().map(el => el.dataset.block));
    const applySkin = block => {
      const s = SKINS.includes(skins[block.dataset.block]) ? skins[block.dataset.block] : 'default';
      if (s === 'default') block.removeAttribute('data-skin'); else block.dataset.skin = s;
      const b = block.querySelector('[data-dash-skin]');
      if (b) b.textContent = SKIN_LABEL[s];
    };
    const applySize = block => {
      const s = SIZES.includes(sizes[block.dataset.block]) ? sizes[block.dataset.block] : 'auto';
      if (s === 'auto') block.removeAttribute('data-size'); else block.dataset.size = s;
      const b = block.querySelector('[data-dash-size]');
      if (b) b.textContent = SIZE_LABEL[s];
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
      bar.innerHTML = `<span class="dash-hint">已收起 ${hidden.length} 块${hidden.map(k => `<button class="btn ghost small" data-dash-restore="${k}">＋ ${names[k] || k}</button>`).join('')}</span>`;
    };
    const setCollapsed = (block, on, doAnimate) => {
      const k = block.dataset.block;
      const list = readHidden();
      const next = on ? [...new Set(list.concat([k]))] : list.filter(x => x !== k);
      saveHidden(next);
      const run = () => {
        block.classList.toggle('is-collapsed', on);
        const x = block.querySelector('[data-dash-hide]');
        if (x) { x.textContent = on ? '展开' : '收起'; x.title = on ? `展开「${names[k]}」` : `收起「${names[k]}」`; }
      };
      if (doAnimate) animate(run); else run();
      paintBar();
    };
    const NO_DRAG = 'button,a,input,textarea,select,label,summary,[contenteditable],[role="button"],.dash-menu,.dash-name,.dash-mini';
    const TEXT_TAGS = /^(P|H1|H2|H3|H4|H5|H6|LI|TD|TH|BLOCKQUOTE|PRE|CODE|SPAN|B|STRONG|EM|SMALL|I|TIME)$/;
    const canStartDrag = e => {
      if (e.button && e.button !== 0) return false;
      const t = e.target && e.target.nodeType === 1 ? e.target : (e.target && e.target.parentElement);
      if (!t || t.closest(NO_DRAG)) return false;
      if (TEXT_TAGS.test(t.tagName)) return false;
      const sel = window.getSelection && window.getSelection();
      if (sel && String(sel).length) return false;
      return true;
    };
    const startDrag = (e, block, handle) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const pointerId = e.pointerId;
      let moved = false;
      block.classList.add('is-dragging');
      try { handle.setPointerCapture(pointerId); } catch (err) {}
      const move = ev => {
        if (ev.pointerId !== pointerId) return;
        const x = ev.clientX, y = ev.clientY;
        const others = els().filter(el => el !== block);
        if (!others.length) return;
        let target = null, best = Infinity;
        others.forEach(el => {
          const r = el.getBoundingClientRect();
          const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
          const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
          const d = dx * dx + dy * dy;
          if (d < best) { best = d; target = el; }
        });
        if (!target) return;
        const r = target.getBoundingClientRect();
        const ref = y > r.top + r.height / 2 ? target.nextSibling : target;
        if (block.nextSibling === ref || ref === block) return;
        moved = true;
        animate(() => dash.insertBefore(block, ref));
        persistOrder();
      };
      const end = ev => {
        if (ev && ev.pointerId !== pointerId) return;
        block.classList.remove('is-dragging');
        try { handle.releasePointerCapture(pointerId); } catch (err) {}
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', end);
        handle.removeEventListener('pointercancel', end);
        if (moved) persistOrder();
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', end);
      handle.addEventListener('pointercancel', end);
    };
    els().forEach(block => {
      const k = block.dataset.block;
      applySkin(block);
      applySize(block);
      if (readHidden().includes(k)) block.classList.add('is-collapsed');
      const hideBtn = block.querySelector('[data-dash-hide]');
      if (hideBtn) {
        hideBtn.textContent = block.classList.contains('is-collapsed') ? '展开' : '收起';
        hideBtn.addEventListener('click', e => { e.stopPropagation(); setCollapsed(block, !block.classList.contains('is-collapsed'), true); });
      }
      block.addEventListener('pointerdown', e => { if (canStartDrag(e)) startDrag(e, block, block); });
      const sizeBtn = block.querySelector('[data-dash-size]');
      if (sizeBtn) sizeBtn.addEventListener('click', e => {
        e.stopPropagation();
        const cur = SIZES.includes(sizes[k]) ? sizes[k] : 'auto';
        sizes[k] = SIZES[(SIZES.indexOf(cur) + 1) % SIZES.length];
        writeMap(SIZE_KEY, sizes);
        animate(() => applySize(block));
      });
      const skinBtn = block.querySelector('[data-dash-skin]');
      if (skinBtn) skinBtn.addEventListener('click', e => {
        e.stopPropagation();
        const cur = SKINS.includes(skins[k]) ? skins[k] : 'default';
        skins[k] = SKINS[(SKINS.indexOf(cur) + 1) % SKINS.length];
        writeMap(SKIN_KEY, skins);
        applySkin(block);
      });
      block.querySelectorAll('[data-dash-expand]').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); setCollapsed(block, false, true); }));
    });
    if (bar) bar.addEventListener('click', e => {
      const restore = e.target.closest('[data-dash-restore]');
      if (restore) {
        const block = dash.querySelector(`.dash-block[data-block="${restore.dataset.dashRestore}"]`);
        if (block) setCollapsed(block, false, true);
      }
    });
    root.addEventListener('click', e => {
      if (!e.target.closest('[data-dash-reset]')) return;
      e.stopPropagation();
      saveOrder(opts.defaultOrder || []);
      saveHidden([]);
      skins = {};
      sizes = {};
      writeMap(SKIN_KEY, {});
      writeMap(SIZE_KEY, {});
      if (typeof opts.onReset === 'function') opts.onReset();
    });
    paintBar();
  }
  WB.dashLayout = { init };
})(window.WB = window.WB || {});