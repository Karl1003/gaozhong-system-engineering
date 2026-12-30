/* 就地字体调节：悬停出现 Aa，也可点顶栏 Aa 进入“点字改字”，只改当前这一处并自动记住。 */
(function () {
  'use strict';
  var KEY = 'sz-prefs-type-local-v1';
  var FAMS = [
    ['', '默认', ''],
    ['neoxi', '新晰黑', '"LXGW Neo XiHei", "Noto Sans SC", sans-serif'],
    ['hei', '黑体', 'var(--font-body), "Noto Sans SC", "Microsoft YaHei UI", system-ui, sans-serif'],
    ['song', '宋体', 'var(--display), "Playfair Display", "Noto Serif SC", "Songti SC", "SimSun", serif'],
    ['kai', '文楷', '"LXGW WenKai", "Kaiti SC", KaiTi, serif'],
    ['smiley', '得意黑', '"Smiley Sans", "Oswald", "Noto Sans SC", sans-serif'],
    ['read', '阅读', 'var(--font-reading), "Libre Baskerville", "Noto Serif SC", Georgia, serif'],
    ['libre', '英文书', '"Libre Baskerville", "Noto Serif SC", Georgia, serif'],
    ['playfair', '编辑', '"Playfair Display", "Noto Serif SC", Georgia, serif'],
    ['cormorant', '古典', '"Cormorant Garamond", "LXGW WenKai", "Noto Serif SC", serif'],
    ['ui', '界面', 'var(--font-ui), "Inter", "LXGW Neo XiHei", "Noto Sans SC", sans-serif'],
    ['geo', '几何', '"Space Grotesk", "Manrope", "Noto Sans SC", sans-serif'],
    ['narrow', '窄体', '"Oswald", "Noto Sans SC", sans-serif'],
    ['bebas', '大数字', '"Bebas Neue", "Oswald", "Noto Sans SC", sans-serif'],
    ['mono', '等宽', 'var(--font-mono), "JetBrains Mono", "Noto Sans SC", monospace'],
    ['fira', '连字码', '"Fira Code", "JetBrains Mono", "Noto Sans SC", monospace']
  ];
  var FAMBY = {};
  FAMS.forEach(function (f) { FAMBY[f[0]] = f; });
  var WEIGHTS = [['', '默认'], ['400', '常规'], ['500', '中等'], ['700', '粗']];
  var LINES = [['', '默认'], ['1.35', '紧'], ['1.6', '标准'], ['1.85', '松']];
  var TRACKS = [['', '默认'], ['-0.02em', '紧'], ['0.02em', '松'], ['0.06em', '宽']];
  var PICKABLE = 'h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,figcaption,dt,dd,button,a,summary,strong,em,span,b,label';
  var PICK_BLOCK = 'h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,figcaption,dt,dd';
  var PICK_SEL = PICKABLE.split(',').map(function (s) { return '#view ' + s; }).join(',');
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  var pop = null, curScope = null, curTrigger = null, docBound = false, followBound = false;
  var picking = false, hoverEl = null, hintEl = null, moveTick = false, prevFocus = null;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function pageKey() { return (location.hash || '#today').replace(/^#\/?/, '').split(/[/?]/)[0] || 'today'; }
  function norm(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function hashText(t) {
    var h = 0; t = String(t || '');
    for (var i = 0; i < t.length && i < 80; i++) h = ((h << 5) - h + t.charCodeAt(i)) | 0;
    return Math.abs(h).toString(36);
  }
  function hasState(st) { return !!(st && (st.f || (st.z && st.z !== 1) || st.w || st.lh || st.ls)); }
  function apply(el, st) {
    el.classList.remove('tf-custom', 'tf-w', 'tf-lh', 'tf-ls', 'tf-zoom');
    el.style.removeProperty('--tf-family');
    el.style.removeProperty('--tf-weight');
    el.style.removeProperty('--tf-lh');
    el.style.removeProperty('--tf-ls');
    el.style.removeProperty('--tf-scale');
    el.removeAttribute('data-tf-active');
    if (!st) return;
    var fam = FAMBY[st.f];
    if (fam && fam[0]) { el.style.setProperty('--tf-family', fam[2]); el.classList.add('tf-custom'); }
    if (st.z && st.z !== 1) { el.style.setProperty('--tf-scale', String(st.z)); el.classList.add('tf-zoom'); }
    if (st.w) { el.style.setProperty('--tf-weight', String(st.w)); el.classList.add('tf-w'); }
    if (st.lh) { el.style.setProperty('--tf-lh', String(st.lh)); el.classList.add('tf-lh'); }
    if (st.ls) { el.style.setProperty('--tf-ls', String(st.ls)); el.classList.add('tf-ls'); }
    if (hasState(st)) el.setAttribute('data-tf-active', '1');
  }
  function stateOf(el) {
    var raw = store[el.dataset.typeScope];
    return raw ? { f: raw.f || '', z: raw.z || 1, w: raw.w || '', lh: raw.lh || '', ls: raw.ls || '' } : { f: '', z: 1, w: '', lh: '', ls: '' };
  }
  function writeState(el, st) {
    var clean = hasState(st) ? { f: st.f || '', z: st.z || 1, w: st.w || '', lh: st.lh || '', ls: st.ls || '' } : null;
    if (clean) store[el.dataset.typeScope] = clean; else delete store[el.dataset.typeScope];
    save(); apply(el, clean);
  }
  function tagScope(el, key, label) {
    if (!el || el.nodeType !== 1 || el.dataset.tfBound === '1') return;
    if (el.closest('.tf-pop')) return;
    el.dataset.tfBound = '1';
    el.setAttribute('data-type-scope', key);
    el.setAttribute('data-type-label', label || '这里');
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tf-trigger'; b.textContent = 'Aa';
    b.title = '调整这里字体（只作用这一处）';
    b.setAttribute('aria-label', '调整' + (label || '这里') + '的字体');
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      openPop(el, b);
    });
    el.appendChild(b);
    apply(el, stateOf(el));
  }
  function buildPickMap(root, pk) {
    var map = {}, counts = {}, nodes = root.querySelectorAll(PICK_SEL);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.closest('.tf-pop,.tf-trigger')) continue;
      var txt = norm(n.textContent);
      if (!txt || txt.length > 600) continue;
      var base = n.tagName.toLowerCase() + '.' + hashText(txt.slice(0, 120));
      var c = counts[base] || 0; counts[base] = c + 1;
      map['pick.' + pk + '.' + base + '.' + c] = n;
    }
    return map;
  }
  function reapplyPicked(doc) {
    var pk = pageKey(), prefix = 'pick.' + pk + '.', any = false;
    for (var k in store) if (k.indexOf(prefix) === 0) { any = true; break; }
    if (!any) return;
    var map = buildPickMap(doc, pk);
    for (var key in store) {
      if (key.indexOf(prefix) !== 0) continue;
      var el = map[key];
      if (!el) continue;
      el.setAttribute('data-type-scope', key);
      el.dataset.tfPick = '1'; el.dataset.tfBound = '1';
      el.setAttribute('data-type-label', '文字');
      apply(el, store[key]);
    }
  }
  function scan() {
    var doc = document;
    if (window.WB_TYPEFIT_SINGLE === true) {
      var root = document.querySelector('#view');
      if (root && root.dataset.tfBound !== '1') tagScope(root, pageKey() + '.page', '本页');
      reapplyPicked(doc);
      return;
    }
    doc.querySelectorAll('[data-type-scope]').forEach(function (el) {
      if (el.dataset.tfBound !== '1') tagScope(el, el.dataset.typeScope, el.dataset.typeLabel || '这里');
    });
    var pk = pageKey();
    doc.querySelectorAll('.page-head > div:first-child').forEach(function (el, i) {
      tagScope(el, pk + '.head' + (i ? '.' + i : ''), '页头文字');
    });
    doc.querySelectorAll('.dash-block[data-block]').forEach(function (el) {
      var k = el.dataset.block || 'x';
      tagScope(el, 'today.block.' + k, ({ notes: '速记', plan: '今日计划', tasks: '今日任务', dock: '常用工具', method: '今日方法', status: '本机状态' })[k] || '今日区块');
    });
    doc.querySelectorAll('.card, .wb-brief').forEach(function (el, i) {
      if (el.matches('button, a') || el.closest('.tf-pop')) return;
      if (el.dataset.tfBound === '1') return;
      if (el.tagName === 'DETAILS' && el.classList.contains('wb-detail')) return;
      var id = el.id || el.dataset.cardBrief || el.dataset.cardId || el.dataset.boardPage;
      var key = id ? pk + '.card.' + id : pk + '.card.i' + i + hashText(el.textContent.slice(0, 40));
      tagScope(el, key, el.querySelector('.section-title h2') ? el.querySelector('.section-title h2').textContent.trim().slice(0, 12) : '卡片');
    });
    doc.querySelectorAll('[data-reading]').forEach(function (el) {
      if (el.dataset.tfBound === '1') return;
      tagScope(el, 'reading.' + (el.getAttribute('data-reading') || hashText(el.textContent.slice(0, 40))), '阅读正文');
    });
    reapplyPicked(doc);
  }
  function btn(label, cls, onClick, title) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls || 'tf-chip'; b.textContent = label;
    if (title) b.title = title;
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); onClick(); });
    return b;
  }
  function row(label) {
    var r = document.createElement('div'); r.className = 'tf-row';
    var b = document.createElement('b'); b.textContent = label;
    r.appendChild(b);
    pop.appendChild(r);
    return r;
  }
  function renderPop() {
    if (!pop || !curScope) return;
    var st = stateOf(curScope);
    pop.innerHTML = '';
    var head = document.createElement('div'); head.className = 'tf-pop-head';
    var info = document.createElement('div');
    var title = document.createElement('b'); title.textContent = '字体 · ' + (curScope.dataset.typeLabel || '这一处');
    var sub = document.createElement('small'); sub.textContent = '只改这一处，不牵动全局；关闭后自动记住。';
    info.appendChild(title); info.appendChild(sub);
    head.appendChild(info);
    head.appendChild(btn('×', 'tf-pop-close', function () { close(true); }, '关闭'));
    pop.appendChild(head);

    var pv = document.createElement('div'); pv.className = 'tf-preview';
    pv.textContent = '永字八法 · Aa 123';
    var pf = FAMBY[st.f];
    if (pf && pf[0]) pv.style.fontFamily = pf[2];
    if (st.z && st.z !== 1) pv.style.fontSize = Math.round(16 * st.z) + 'px';
    if (st.w) pv.style.fontWeight = String(st.w);
    if (st.lh) pv.style.lineHeight = String(st.lh);
    if (st.ls) pv.style.letterSpacing = String(st.ls);
    pop.appendChild(pv);

    var famRow = row('字族');
    var grid = document.createElement('div'); grid.className = 'tf-fams';
    FAMS.forEach(function (f) {
      var chip = btn(f[1], 'tf-chip' + (st.f === f[0] ? ' on' : ''), function () {
        st.f = f[0]; writeState(curScope, st); renderPop();
      }, (f[0] ? '把这里改为' + f[1] : '恢复默认字族') + '（本按钮用该字族预览）');
      if (f[2]) chip.style.fontFamily = f[2];
      grid.appendChild(chip);
    });
    famRow.appendChild(grid);

    var szRow = row('字号');
    var step = document.createElement('div'); step.className = 'tf-step';
    var out = document.createElement('output'); out.textContent = (Number(st.z) || 1).toFixed(2) + '×';
    step.appendChild(btn('−', '', function () {
      st.z = Math.max(0.85, Math.round(((Number(st.z) || 1) - 0.05) * 100) / 100); writeState(curScope, st); renderPop();
    }, '缩小 5%'));
    step.appendChild(out);
    step.appendChild(btn('＋', '', function () {
      st.z = Math.min(1.35, Math.round(((Number(st.z) || 1) + 0.05) * 100) / 100); writeState(curScope, st); renderPop();
    }, '放大 5%'));
    szRow.appendChild(step);

    var wRow = row('字重');
    WEIGHTS.forEach(function (p) {
      wRow.appendChild(btn(p[1], 'tf-chip' + (String(st.w || '') === p[0] ? ' on' : ''), function () {
        st.w = p[0]; writeState(curScope, st); renderPop();
      }));
    });
    var lhRow = row('行距');
    LINES.forEach(function (p) {
      lhRow.appendChild(btn(p[1], 'tf-chip' + (String(st.lh || '') === p[0] ? ' on' : ''), function () {
        st.lh = p[0]; writeState(curScope, st); renderPop();
      }));
    });
    var lsRow = row('字距');
    TRACKS.forEach(function (p) {
      lsRow.appendChild(btn(p[1], 'tf-chip' + (String(st.ls || '') === p[0] ? ' on' : ''), function () {
        st.ls = p[0]; writeState(curScope, st); renderPop();
      }, p[0] ? '字距 ' + p[1] : '默认字距'));
    });

    var foot = document.createElement('div'); foot.className = 'tf-foot';
    var note = document.createElement('small'); note.textContent = '改完即生效，刷新仍保留。';
    var reset = btn('恢复本处默认', 'tf-reset', function () {
      var k = curScope.dataset.typeScope, wasPick = curScope.dataset.tfPick === '1';
      delete store[k]; save(); apply(curScope, null);
      if (wasPick) {
        curScope.removeAttribute('data-type-scope'); curScope.removeAttribute('data-type-label');
        curScope.removeAttribute('data-tf-pick'); curScope.removeAttribute('data-tf-bound');
        close();
      } else renderPop();
    });
    foot.appendChild(note); foot.appendChild(reset);
    pop.appendChild(foot);
    place();
  }
  function place() {
    if (!pop || !curTrigger) return;
    var r = curTrigger.getBoundingClientRect();
    var w = pop.offsetWidth || 322, h = pop.offsetHeight || 340;
    var left = Math.min(window.innerWidth - w - 8, Math.max(8, r.right - w));
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    pop.style.left = Math.round(left) + 'px';
    pop.style.top = Math.round(top) + 'px';
  }
  function virtualTrigger(rect) {
    return {
      getBoundingClientRect: function () { return rect; },
      classList: { add: function () {}, remove: function () {} },
      contains: function () { return false; }
    };
  }
  function onDocDown(ev) {
    if (!pop) return;
    if (pop.contains(ev.target)) return;
    if (curTrigger && curTrigger.contains(ev.target)) return;
    if (ev.target.closest && ev.target.closest('.tf-trigger')) return;
    close();
  }
  function onKey(ev) { if (ev.key === 'Escape' && pop) { ev.stopPropagation(); close(true); } }
  function close(restoreFocus) {
    if (!pop) return;
    var restore = restoreFocus ? prevFocus : null;
    prevFocus = null;
    if (curTrigger) curTrigger.classList.remove('is-on');
    pop.parentNode && pop.parentNode.removeChild(pop);
    pop = null; curScope = null; curTrigger = null;
    if (docBound) { document.removeEventListener('pointerdown', onDocDown, true); document.removeEventListener('keydown', onKey, true); docBound = false; }
    if (followBound) { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); followBound = false; }
    if (restore && restore.isConnected && restore.focus) { try { restore.focus({ preventScroll: true }); } catch (e) {} }
  }
  function openPop(el, trigger) {
    close();
    prevFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    curScope = el; curTrigger = trigger;
    trigger.classList.add('is-on');
    pop = document.createElement('div');
    pop.className = 'tf-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '调整' + (el.dataset.typeLabel || '这里') + '的字体');
    pop.tabIndex = -1;
    document.body.appendChild(pop);
    renderPop();
    try { pop.focus({ preventScroll: true }); } catch (e) {}
    document.addEventListener('pointerdown', onDocDown, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    docBound = true; followBound = true;
  }
  function clearHover() {
    if (hoverEl) hoverEl.classList.remove('tf-pick-hover');
    hoverEl = null;
  }
  function candidateAt(x, y) {
    var raw = document.elementFromPoint(x, y);
    if (!raw || raw.closest('.tf-pop,#tfPickHint,.topbar,.tf-trigger')) return null;
    if (raw.closest('svg')) raw = raw.closest('button,a,span,summary') || raw;
    var el = raw.closest(PICKABLE);
    if (el && el.closest('#view') && norm(el.textContent)) return el;
    var sc = raw.closest('#view [data-type-scope]');
    if (sc && sc.dataset.tfPick !== '1') return sc;
    return null;
  }
  function showHint() {
    if (hintEl) return;
    hintEl = document.createElement('div');
    hintEl.id = 'tfPickHint'; hintEl.className = 'tf-pick-hint';
    hintEl.setAttribute('role', 'status');
    var t = document.createElement('span'); t.textContent = '点文字，或 ↑↓ 选择后回车，改这一处字体';
    var k = document.createElement('kbd'); k.textContent = 'Esc 退出';
    hintEl.appendChild(t); hintEl.appendChild(k);
    document.body.appendChild(hintEl);
  }
  function hideHint() {
    if (hintEl && hintEl.parentNode) hintEl.parentNode.removeChild(hintEl);
    hintEl = null;
  }
  function pickBlocks() {
    var list = [], nodes = document.querySelectorAll(PICK_BLOCK);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.closest('#view') || el.closest('.tf-pop,.tf-trigger')) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      var t = norm(el.textContent);
      if (!t || t.length > 600) continue;
      list.push(el);
    }
    return list;
  }
  function cyclePick(step) {
    var list = pickBlocks();
    if (!list.length) return;
    var i = list.indexOf(hoverEl);
    i = i < 0 ? (step < 0 ? list.length - 1 : 0) : (i + step + list.length) % list.length;
    clearHover();
    hoverEl = list[i];
    hoverEl.classList.add('tf-pick-hover');
    if (hoverEl.scrollIntoView) hoverEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function setPicking(on) {
    if (picking === !!on) return;
    picking = !!on;
    document.body.classList.toggle('tf-picking', picking);
    var b = document.getElementById('typePickerBtn');
    if (b) { b.setAttribute('aria-pressed', picking ? 'true' : 'false'); b.classList.toggle('is-on', picking); }
    if (picking) { close(); showHint(); cyclePick(1); } else { hideHint(); clearHover(); }
  }
  function onPickMove(ev) {
    if (!picking || moveTick) return;
    moveTick = true;
    var x = ev.clientX, y = ev.clientY;
    requestAnimationFrame(function () {
      moveTick = false;
      if (!picking) return;
      var el = candidateAt(x, y);
      if (el === hoverEl) return;
      clearHover();
      if (el) { hoverEl = el; el.classList.add('tf-pick-hover'); }
    });
  }
  function choosePick(el) {
    if (!el || el.closest('.tf-pop')) return false;
    var trigger;
    if (el.dataset.typeScope && el.dataset.tfPick !== '1') {
      trigger = el.querySelector(':scope > .tf-trigger') || virtualTrigger(el.getBoundingClientRect());
    } else {
      var pk = pageKey(), map = buildPickMap(document, pk), key = null;
      for (var k in map) if (map[k] === el) { key = k; break; }
      if (!key) return false;
      el.setAttribute('data-type-scope', key);
      el.dataset.tfPick = '1'; el.dataset.tfBound = '1';
      el.setAttribute('data-type-label', '文字');
      apply(el, stateOf(el));
      trigger = virtualTrigger(el.getBoundingClientRect());
    }
    setPicking(false);
    openPop(el, trigger);
    return true;
  }
  function onPickClick(ev) {
    if (!picking) return;
    if (ev.target.closest && ev.target.closest('.tf-pop,#tfPickHint,.topbar')) return;
    var el = null;
    if (ev.detail === 0 && ev.target.closest && ev.target.closest('#view')) {
      el = ev.target.closest(PICKABLE) || ev.target.closest('#view [data-type-scope]');
    } else {
      el = candidateAt(ev.clientX, ev.clientY);
    }
    if (!el) return;
    if (!choosePick(el)) return;
    ev.preventDefault(); ev.stopPropagation();
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
  }
  function onGlobalKey(ev) {
    if (ev.key === 'Escape' && picking) { ev.stopPropagation(); setPicking(false); return; }
    if (picking && (ev.key === 'ArrowDown' || ev.key === 'ArrowRight')) { ev.preventDefault(); cyclePick(1); return; }
    if (picking && (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft')) { ev.preventDefault(); cyclePick(-1); return; }
    if (picking && ev.key === 'Enter' && hoverEl) {
      ev.preventDefault(); ev.stopPropagation();
      choosePick(hoverEl);
      return;
    }
    if (ev.altKey && (ev.key === 'g' || ev.key === 'G')) {
      var t = ev.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      ev.preventDefault();
      setPicking(!picking);
    }
  }
  window.WBTypeFit = {
    scan: scan,
    pick: function () { setPicking(true); },
    open: function (key) {
      var el = document.querySelector('[data-type-scope="' + key + '"]');
      if (el) { var t = el.querySelector(':scope > .tf-trigger'); if (t) openPop(el, t); }
    },
    resetAll: function () {
      store = {}; save();
      document.querySelectorAll('[data-type-scope]').forEach(function (el) {
        apply(el, null);
        if (el.dataset.tfPick === '1') {
          el.removeAttribute('data-type-scope'); el.removeAttribute('data-type-label');
          el.removeAttribute('data-tf-pick'); el.removeAttribute('data-tf-bound');
        }
      });
    }
  };
  var pickerBtn = document.getElementById('typePickerBtn');
  if (pickerBtn) pickerBtn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); setPicking(!picking); });
  document.addEventListener('pointermove', onPickMove, true);
  document.addEventListener('click', onPickClick, true);
  document.addEventListener('keydown', onGlobalKey, true);
  var view = document.getElementById('view');
  if (view && window.MutationObserver) new MutationObserver(function () { setTimeout(scan, 30); }).observe(view, { childList: true, subtree: true });
  document.addEventListener('wb:apply', function () { setTimeout(scan, 40); });
  window.addEventListener('hashchange', function () { setPicking(false); setTimeout(scan, 80); });
  document.addEventListener('DOMContentLoaded', scan);
  setTimeout(scan, 500);
  setTimeout(scan, 1500);
})();