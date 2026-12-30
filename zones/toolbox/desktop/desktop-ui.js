/* 巧传成范 · 桌面增强（只在 WebView2 桌面壳里加载）
   主窗口：顶部「桌面」面板、板块投到桌面、标签拖拽排序、剪贴板直取、番茄同步
   悬浮窗：?float=<panel> 只保留一个板块，顶部提供拖动 / 置顶 / 回主窗 / 关闭 */
(function () {
  'use strict';

  var bridge = window.mojuDesktop;
  if (!bridge || !bridge.available) return;

  var floatMatch = /[?&]float=([^&]+)/.exec(location.search || '');
  var floatPanel = floatMatch ? decodeURIComponent(floatMatch[1]) : '';
  var isFloat = !!floatPanel;
  var toastTimer = null;
  var suppressClick = false;
  var layoutUnlocked = false;
  var dragState = null;

  window.MOJ_DESKTOP = bridge;
  document.documentElement.setAttribute('data-desktop', '1');

  function $(id) { return document.getElementById(id); }
  function all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

  /* ---------- 外观同步 ----------
     主窗把解析后的 CSS 变量、主题、字体写成 ut.appearanceSnapshot；
     其它 WebView2 窗口监听 storage，已打开的悬浮窗立即换色，不需要重开。 */
  function applyAppearanceSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return;
    var root = document.documentElement;
    if (snapshot.theme) root.setAttribute('data-theme', snapshot.theme);
    var vars = snapshot.vars || {};
    Object.keys(vars).forEach(function (name) {
      if (vars[name]) root.style.setProperty(name, vars[name]);
    });
    var typo = snapshot.typo || {};
    if (typo.font) root.setAttribute('data-font', typo.font);
    if (typo.latin) root.setAttribute('data-latin', typo.latin);
    if (typo.size) root.style.setProperty('--type-base', typo.size);
    if (typo.leading) root.style.setProperty('--type-leading', typo.leading);
    if (snapshot.fontFamily) root.style.setProperty('--font-ui', snapshot.fontFamily);
  }

  function initAppearanceSync() {
    try {
      var saved = JSON.parse(localStorage.getItem('ut.appearanceSnapshot') || 'null');
      if (saved) applyAppearanceSnapshot(saved);
    } catch (err) {}
    window.addEventListener('storage', function (event) {
      if (event.key !== 'ut.appearanceSnapshot' || !event.newValue) return;
      try { applyAppearanceSnapshot(JSON.parse(event.newValue)); } catch (err) {}
    });
    window.addEventListener('moju:appearance', function (event) {
      applyAppearanceSnapshot(event.detail);
    });
  }

  function toast(message) {
    var el = $('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function fail(error) {
    var text = error && error.message ? error.message : '桌面功能没有响应';
    toast(text);
    if (window.console && console.warn) console.warn('[桌面]', error);
  }

  function moduleInfo(id) {
    try {
      if (window.MOJ_MODULES && window.MOJ_MODULES.get) return window.MOJ_MODULES.get(id);
    } catch (err) {}
    return null;
  }

  function moduleLabel(id) {
    var info = moduleInfo(id);
    return info && info.label ? info.label : id;
  }

  function activePanel() {
    var panel = document.querySelector('.panel.active');
    return panel ? panel.id.replace(/^panel-/, '') : 'console';
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function waitForApp(fn) {
    var tries = 0;
    (function check() {
      if (window.MOJ_APP) { fn(); return; }
      tries += 1;
      if (tries > 80) { toast('应用脚本没有就绪，桌面增强未启用'); return; }
      setTimeout(check, 100);
    })();
  }

  function openFloat(panel) {
    if (!panel) return;
    bridge.openFloat(panel).then(function () {
      toast('已投到桌面：' + moduleLabel(panel));
    }).catch(fail);
  }

  function insertIntoField(field, text) {
    var start = typeof field.selectionStart === 'number' ? field.selectionStart : field.value.length;
    var end = typeof field.selectionEnd === 'number' ? field.selectionEnd : field.value.length;
    field.value = field.value.slice(0, start) + text + field.value.slice(end);
    var caret = start + text.length;
    try { field.selectionStart = field.selectionEnd = caret; } catch (err) {}
    try { field.dispatchEvent(new Event('input', { bubbles: true })); } catch (err) {}
    try { field.focus(); } catch (err) {}
  }

  function openPalette(text) {
    var palette = $('palette');
    var input = $('paletteInput');
    if (!palette || !input) return;
    if (palette.hidden) {
      var trigger = $('paletteBtn');
      if (trigger) trigger.click();
      else palette.hidden = false;
    }
    input.value = text;
    try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (err) {}
    input.focus();
    try { input.select(); } catch (err) {}
  }

  function pasteText(text, fromHotkey) {
    text = String(text == null ? '' : text);
    if (!text.trim()) { toast('剪贴板是空的'); return; }

    var field = document.activeElement;
    var isField = field && (field.tagName === 'TEXTAREA' || (field.tagName === 'INPUT' &&
      /^(text|search|url|email|number|password|tel)$/i.test(field.type || 'text')));
    if (!fromHotkey && isField && !field.disabled && !field.readOnly) {
      insertIntoField(field, text);
      toast('已粘贴到当前输入框');
      return;
    }

    var items = null;
    try {
      if (window.MOJ_QUICK && window.MOJ_QUICK.detect) items = window.MOJ_QUICK.detect(text);
    } catch (err) { items = null; }

    if (items && items.length) {
      var item = items[0];
      var label = item.kind || item.label || item.name || '已识别内容';
      try {
        if (typeof item.run === 'function') item.run();
        else if (typeof item.apply === 'function') item.apply();
      } catch (err) {
        openPalette(text);
        toast('直取执行失败，已放入面板');
        return;
      }
      toast('剪贴板直取：' + label);
      bridge.notify('巧传成范', '已直取：' + label);
      return;
    }

    openPalette(text);
    if (fromHotkey) bridge.showMain('');
    toast('已放入直取面板，按 Enter 或选择工具');
    bridge.notify('巧传成范', '已放入直取面板');
  }

  function bindClipboard() {
    bridge.onClipboardText(function (text, meta) {
      pasteText(text, !!(meta && meta.hotkey));
    });
  }

  function initPomodoroBridge() {
    bridge.onPomodoroCommand(function (command) {
      if (!window.MOJ_POMO) return;
      if (command === 'start') window.MOJ_POMO.start();
      else if (command === 'stop') window.MOJ_POMO.stop();
      else if (command === 'reset') window.MOJ_POMO.reset();
      else if (command.indexOf('mode:') === 0) window.MOJ_POMO.selectMode(command.slice(5));
      else window.MOJ_POMO.toggle();
    });
    bridge.onPomodoroConfig(function (config) {
      if (!config || !window.MOJ_POMO || typeof window.MOJ_POMO.configure !== 'function') return;
      window.MOJ_POMO.configure(config.focus, config.rest);
    });
    bridge.onShowPanel(function (panel) {
      if (panel && window.MOJ_APP) window.MOJ_APP.navigate(panel);
    });
    if (window.MOJ_POMO) bridge.publishPomodoro(window.MOJ_POMO.snapshot());
  }

  /* ---------- 主窗口顶部入口 ---------- */
  function addTopbarButton() {
    var actions = document.querySelector('.topbar-actions');
    if (!actions || $('desktopBtn')) return;
    var btn = document.createElement('button');
    btn.id = 'desktopBtn';
    btn.type = 'button';
    btn.className = 'icon-btn desktop-trigger';
    btn.setAttribute('data-tip', '桌面悬浮');
    btn.setAttribute('aria-label', '打开桌面悬浮面板');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M8 9h8M8 12h5"/></svg>';
    actions.insertBefore(btn, actions.firstChild);
    actions.classList.add('has-desktop');
    var topbar = actions.closest ? actions.closest('.topbar') : null;
    if (topbar) topbar.classList.add('has-desktop');
    btn.addEventListener('click', function (event) {
      event.stopPropagation();
      toggleDesktopPop();
    });
  }

  function toggleDesktopPop(force) {
    var pop = $('desktopPop');
    var btn = $('desktopBtn');
    if (!pop || !btn) return;
    var show = typeof force === 'boolean' ? force : pop.hidden;
    pop.hidden = !show;
    btn.setAttribute('aria-expanded', show ? 'true' : 'false');
    btn.classList.toggle('is-on', show);
    if (show) {
      var layout = $('desktopLayout');
      if (layout) {
        layout.classList.toggle('is-on', layoutUnlocked);
        var hint = layout.querySelector('em');
        if (hint) hint.textContent = layoutUnlocked ? '已解锁：拖动标签换位；拖出窗口即悬浮' : '拖动标签可换位，拖出窗口可悬浮';
      }
    }
  }

  function addDesktopPop() {
    if ($('desktopPop')) return;
    var pop = document.createElement('div');
    pop.id = 'desktopPop';
    pop.className = 'desktop-pop';
    pop.hidden = true;
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '桌面悬浮');
    pop.innerHTML = '' +
      '<div class="desktop-pop-head">' +
        '<div><b>桌面悬浮</b><span>关掉网页后，番茄钟仍留在桌面</span></div>' +
        '<button class="icon-btn desktop-pop-close" id="desktopPopClose" type="button" aria-label="关闭桌面面板">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="desktop-action-grid">' +
      '<button class="desktop-action" id="desktopDetach" type="button">' +
        '<span class="desktop-action-icon">▣</span><span class="desktop-action-text"><b>当前板块投到桌面</b><em>置顶小窗，单独使用，不占主窗口</em></span>' +
      '</button>' +
      '<button class="desktop-action" id="desktopPomodoro" type="button">' +
        '<span class="desktop-action-icon">◷</span><span class="desktop-action-text"><b>番茄悬浮窗</b><em>数字时钟、快捷时长与进度条，常驻不退出</em></span><kbd>Ctrl+Alt+P</kbd>' +
      '</button>' +
      '<button class="desktop-action" id="desktopPaste" type="button">' +
        '<span class="desktop-action-icon">⌘</span><span class="desktop-action-text"><b>剪贴板直取</b><em>自动识别算式、单词、单位、JSON 并送入对应工具</em></span><kbd>Ctrl+Alt+V</kbd>' +
      '</button>' +
      '<button class="desktop-action" id="desktopLayout" type="button">' +
        '<span class="desktop-action-icon">↔</span><span class="desktop-action-text"><b>解锁板块排序</b><em>拖动标签可换位，拖出窗口可悬浮</em></span>' +
      '</button>' +
      '</div>' +
      '<p class="desktop-pop-note">板块标题右侧也有「投到桌面」按钮；番茄钟可单独常驻，关闭主窗不会退出。</p>';
    document.body.appendChild(pop);

    $('desktopPopClose').addEventListener('click', function () { toggleDesktopPop(false); });
    $('desktopDetach').addEventListener('click', function () {
      openFloat(activePanel());
      toggleDesktopPop(false);
    });
    $('desktopPomodoro').addEventListener('click', function () {
      openFloat('pomodoro');
      toggleDesktopPop(false);
    });
    $('desktopPaste').addEventListener('click', function () {
      bridge.readClipboard().then(function (text) { pasteText(text, false); }).catch(fail);
    });
    $('desktopLayout').addEventListener('click', function () {
      setLayoutUnlocked(!layoutUnlocked);
      toggleDesktopPop(false);
      toast(layoutUnlocked ? '已解锁板块排序：拖动标签换位，拖出窗口即悬浮' : '已锁定板块位置');
    });
    document.addEventListener('click', function (event) {
      var popEl = $('desktopPop');
      var btn = $('desktopBtn');
      if (!popEl || popEl.hidden) return;
      if (popEl.contains(event.target) || (btn && btn.contains(event.target))) return;
      toggleDesktopPop(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') toggleDesktopPop(false);
    });
  }

  function addDetachButtons() {
    all('.panel').forEach(function (panel) {
      var id = panel.id.replace(/^panel-/, '');
      if (id === 'guide') return;
      var head = panel.querySelector('.card-head');
      if (!head || head.querySelector('.desktop-detach')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-btn desktop-detach' + (id === 'console' ? ' desktop-detach-console' : '');
      btn.title = '在桌面单独打开「' + moduleLabel(id) + '」';
      btn.setAttribute('aria-label', '在桌面单独打开' + moduleLabel(id));
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
      btn.addEventListener('click', function (event) {
        event.stopPropagation();
        openFloat(id);
      });
      head.appendChild(btn);
    });
  }

  /* ---------- 标签解锁拖拽 ---------- */
  function saveTabOrder(tabs) {
    try {
      localStorage.setItem('ut.desktopTabOrder', JSON.stringify(tabs.map(function (tab) { return tab.getAttribute('data-tool'); })));
    } catch (err) {}
  }

  function applyTabOrder() {
    var tabsEl = document.querySelector('.tabs');
    if (!tabsEl) return;
    var order = [];
    try { order = JSON.parse(localStorage.getItem('ut.desktopTabOrder') || '[]'); } catch (err) { order = []; }
    if (!order || !order.length) return;
    order.forEach(function (id) {
      var tab = tabsEl.querySelector('.tab[data-tool="' + id + '"]');
      if (tab) tabsEl.appendChild(tab);
    });
  }

  function setLayoutUnlocked(value) {
    layoutUnlocked = !!value;
    document.body.classList.toggle('layout-unlocked', layoutUnlocked);
    var layout = $('desktopLayout');
    if (layout) {
      layout.classList.toggle('is-on', layoutUnlocked);
      var hint = layout.querySelector('em');
      if (hint) hint.textContent = layoutUnlocked ? '已解锁：拖动标签换位；拖出窗口即悬浮' : '拖动标签可换位，拖出窗口可悬浮';
    }
  }

  function resetDrag() {
    if (dragState && dragState.tab) {
      dragState.tab.classList.remove('is-dragging');
      try { dragState.tab.releasePointerCapture(dragState.pointerId); } catch (err) {}
    }
    dragState = null;
    document.body.classList.remove('is-tab-dragging');
  }

  function initTabDrag() {
    var tabsEl = document.querySelector('.tabs');
    if (!tabsEl) return;
    applyTabOrder();

    tabsEl.addEventListener('pointerdown', function (event) {
      if (!layoutUnlocked || event.button !== 0) return;
      var tab = event.target.closest ? event.target.closest('.tab') : null;
      if (!tab) return;
      dragState = {
        tab: tab,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        pointerId: event.pointerId,
        active: false
      };
      try { tab.setPointerCapture(event.pointerId); } catch (err) {}
    });

    document.addEventListener('pointermove', function (event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      var dx = event.clientX - dragState.startX;
      var dy = event.clientY - dragState.startY;
      if (!dragState.active && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!dragState.active) {
        dragState.active = true;
        dragState.tab.classList.add('is-dragging');
        document.body.classList.add('is-tab-dragging');
      }
      event.preventDefault();

      if (event.clientX <= 6 || event.clientY <= 6 ||
          event.clientX >= window.innerWidth - 6 || event.clientY >= window.innerHeight - 6) {
        var panel = dragState.tab.getAttribute('data-tool');
        resetDrag();
        suppressClick = true;
        openFloat(panel);
        return;
      }

      var target = document.elementFromPoint(event.clientX, event.clientY);
      while (target && target !== tabsEl && !(target.classList && target.classList.contains('tab'))) {
        target = target.parentNode;
      }
      if (target && target !== tabsEl && target !== dragState.tab && target.parentNode === tabsEl) {
        var rect = target.getBoundingClientRect();
        if (event.clientX < rect.left + rect.width / 2) tabsEl.insertBefore(dragState.tab, target);
        else tabsEl.insertBefore(dragState.tab, target.nextSibling);
      }
    }, { passive: false });

    document.addEventListener('pointerup', function (event) {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      var wasActive = dragState.active;
      var tab = dragState.tab;
      resetDrag();
      if (wasActive) {
        suppressClick = true;
        saveTabOrder(all('.tabs .tab'));
      } else if (tab) {
        try { tab.releasePointerCapture(event.pointerId); } catch (err) {}
      }
    });

    document.addEventListener('pointercancel', function () {
      if (!dragState) return;
      resetDrag();
    });

    document.addEventListener('click', function (event) {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  /* ---------- 主窗口 ---------- */
  function initMain() {
    waitForApp(function () {
      document.body.classList.add('desktop-shell');
      addTopbarButton();
      addDesktopPop();
      addDetachButtons();
      initTabDrag();
      bindClipboard();
      initPomodoroBridge();
      setLayoutUnlocked(false);
      if (window.MOJ_POMO) bridge.publishPomodoro(window.MOJ_POMO.snapshot());
    });
  }

  /* ---------- 悬浮窗 ---------- */
  function addFloatBar(label) {
    if (document.querySelector('.desktop-float-bar')) return;
    var bar = document.createElement('div');
    bar.className = 'desktop-float-bar';
    bar.innerHTML = '<span class="desktop-float-grip" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
      '<span class="desktop-float-dot" aria-hidden="true"></span>' +
      '<b class="desktop-float-title">' + escapeHtml(label) + '</b>' +
      '<span class="desktop-float-grow"></span>' +
      '<button type="button" class="desktop-float-btn" data-act="main" title="回到主窗口" aria-label="回到主窗口">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/></svg>' +
      '</button>' +
      '<button type="button" class="desktop-float-btn desktop-float-pin" data-act="pin" title="置顶" aria-label="置顶" aria-pressed="false">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 5 4 3v2H6v-2l4-3z"/><path d="M12 14v6"/></svg>' +
      '</button>' +
      '<button type="button" class="desktop-float-btn desktop-float-close" data-act="close" title="关闭悬浮窗" aria-label="关闭悬浮窗">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>' +
      '</button>';
    document.body.insertBefore(bar, document.body.firstChild);

    var pin = bar.querySelector('[data-act="pin"]');
    function renderPin(pinned) {
      pin.classList.toggle('is-on', !!pinned);
      pin.setAttribute('aria-pressed', pinned ? 'true' : 'false');
      pin.title = pinned ? '取消置顶' : '置顶';
      pin.setAttribute('aria-label', pin.title);
    }
    bridge.isPinned().then(renderPin).catch(function () {});

    bar.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('button[data-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'close') bridge.closeSelf();
      else if (act === 'main') bridge.showMain(floatPanel);
      else if (act === 'pin') {
        bridge.togglePin().then(renderPin).catch(fail);
      }
    });

    bar.addEventListener('dblclick', function (event) {
      if (event.target.closest('button') || event.target.closest('.float-opacity-pop')) return;
      bridge.showMain(floatPanel);
    });

    var drag = { active: false, x: 0, y: 0 };
    bar.addEventListener('pointerdown', function (event) {
      if (event.button !== 0 || event.target.closest('button')) return;
      drag.active = true;
      drag.x = event.screenX;
      drag.y = event.screenY;
      try { bar.setPointerCapture(event.pointerId); } catch (err) {}
      document.body.classList.add('is-float-dragging');
    });
    bar.addEventListener('pointermove', function (event) {
      if (!drag.active) return;
      var dx = event.screenX - drag.x;
      var dy = event.screenY - drag.y;
      if (!dx && !dy) return;
      drag.x = event.screenX;
      drag.y = event.screenY;
      bridge.moveWindow(dx, dy);
    });
    function stopDrag() {
      drag.active = false;
      document.body.classList.remove('is-float-dragging');
    }
    bar.addEventListener('pointerup', stopDrag);
    bar.addEventListener('pointercancel', stopDrag);
    if (window.MOJ_FLOAT_CONTROLS) window.MOJ_FLOAT_CONTROLS.init(bar);
  }

  /* ---------- 悬浮窗：只留主工具 ----------
     悬浮窗不是缩小的整页；数据目录、索引、说明、统计这类可后置内容在浮窗里隐藏，
     输入、选择、画布、开始/计算按钮和当前结果保持在第一屏。 */
  function hideFloatBlocks(selector) {
    all(selector).forEach(function (el) { el.classList.add('float-core-hidden'); });
  }

  function initFloatCore(panel) {
    document.body.setAttribute('data-float-core', panel || '');
    hideFloatBlocks('.panel > .card > .card-head');
    if (panel === 'formula') {
      hideFloatBlocks('.formula-mark-filters, #formulaDirectory, .formula-box');
      var search = $('formulaSearch');
      var searchRow = search && search.closest ? search.closest('.formula-pick') : null;
      if (searchRow) searchRow.classList.add('float-core-hidden');
    } else if (panel === 'graph') {
      hideFloatBlocks('.graph-model-shelf, .graph-study-card, .graph-chem-equation, .graph-path-block, .graph-view-card, #graphViewTabs, #graphProToolbar, .graph-inspector-card');
    } else if (panel === 'console') {
      hideFloatBlocks('.console-today-grid, .console-status-grid, .console-chain-section, .console-modules, .console-bottom-grid, .console-footnote');
    } else if (panel === 'logic') {
      hideFloatBlocks('.logic-hierarchy');
      var logicTool = document.querySelector('#logicViewTabs [data-logic-view="proposition"]');
      if (logicTool) logicTool.click();
    } else if (panel === 'ai') {
      hideFloatBlocks('#aiPromptFold .console-block > h3');
    } else if (panel === 'ledger') {
      hideFloatBlocks('.ledger-sum, .ledger-toolbar, .ledger-list, #ledgerEmpty');
    }
  }

  function initFloat() {
    waitForApp(function () {
      document.body.classList.add('desktop-float');
      document.body.setAttribute('data-float-panel', floatPanel);
      initFloatCore(floatPanel);
      var label = moduleLabel(floatPanel);
      var setTitle = function () { document.title = label + ' · 巧传成范'; };
      try { if (window.MOJ_APP && window.MOJ_APP.navigate) window.MOJ_APP.navigate(floatPanel); } catch (err) {}
      setTitle();
      addFloatBar(label);
      setTimeout(function () {
        try { if (window.MOJ_APP && window.MOJ_APP.navigate) window.MOJ_APP.navigate(floatPanel); } catch (err) {}
        setTitle();
      }, 120);
      setTimeout(setTitle, 900);
    });
  }

  initAppearanceSync();

  if (isFloat) initFloat();
  else initMain();
})();
