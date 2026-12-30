(function () {
  'use strict';
  if (window.WBDeviceInput) return;

  var VERSION = '1.0.0';
  var NAV_KEYS = [
    { key: '1', view: 'today', label: '总览 · 今天' },
    { key: '2', view: 'progress', label: '学情 · 周报' },
    { key: '3', view: 'knowledge', label: '解行相应' },
    { key: '4', view: 'practice', label: '真实题库' },
    { key: '5', view: 'toolbox', label: '巧传成范' },
    { key: '6', view: 'build', label: '法依程式' }
  ];
  var SUBJECT_CODE_BY_NAME = { '语文': 'YW', '数学': 'SX', '英语': 'YY', '物理': 'WL', '化学': 'HX', '生物': 'SW' };
  var sheet = null;
  var menu = null;
  var sheetOpen = false;
  var menuOpen = false;
  var menuBtnList = [];
  var sheetReturnFocus = null;
  var menuReturnFocus = null;
  var enhanceScheduled = false;

  function notify(msg) {
    if (typeof window.toast === 'function') { window.toast(msg); return; }
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(notify._t);
    notify._t = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  function copyText(text) {
    var value = String(text == null ? '' : text);
    if (!value.trim()) { notify('没有可复制的内容'); return; }
    var fallback = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) { return false; }
    };
    var done = function () { notify('已复制'); };
    var fail = function () { if (fallback()) done(); else notify('复制失败，请手动选中后复制'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(done, fail);
    } else {
      fail();
    }
  }

  function isEditable(target) {
    if (!target) return false;
    if (target.nodeType !== 1) target = target.parentElement;
    if (!target || !target.closest) return false;
    return !!target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  }

  function currentModule() {
    var host = document.getElementById('view');
    return host ? (host.dataset.wbModule || '') : '';
  }

  function clickAction(selector) {
    var b = document.querySelector(selector);
    if (!b) return false;
    b.click();
    return true;
  }

  function injectCss() {
    if (document.getElementById('wbDeviceCss')) return;
    var style = document.createElement('style');
    style.id = 'wbDeviceCss';
    style.textContent = [
      '.wbd-ico{font:600 15px/1 var(--mono);letter-spacing:-1px}',
      '.wbd-menu{position:fixed;z-index:140;min-width:196px;max-width:300px;max-height:min(72vh,460px);overflow-y:auto;padding:6px;border:1px solid var(--line2);border-radius:12px;background:var(--panel);color:var(--tx);box-shadow:var(--shadow);font:13px/1.35 var(--body)}',
      '.wbd-menu[hidden]{display:none!important}',
      '.wbd-mhead{padding:5px 10px 7px;margin-bottom:4px;border-bottom:1px solid var(--line);color:var(--tx3);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.wbd-mi{display:flex;align-items:center;justify-content:space-between;gap:18px;width:100%;padding:8px 10px;border:0;border-radius:8px;background:transparent;color:var(--tx);font:inherit;text-align:left;cursor:pointer}',
      '.wbd-mi:hover,.wbd-mi:focus-visible{outline:none;background:var(--teal-weak);color:var(--tx)}',
      '.wbd-mi.is-danger{color:var(--rose)}',
      '.wbd-mi.is-danger:hover,.wbd-mi.is-danger:focus-visible{background:var(--rose-weak);color:var(--rose)}',
      '.wbd-mi kbd{padding:1px 5px;border:1px solid var(--line);border-radius:5px;background:var(--panel2);color:var(--tx3);font:10.5px/1.35 var(--mono)}',
      '.wbd-sep{height:1px;margin:4px 6px;background:var(--line)}',
      '.wbd-sheet{position:fixed;inset:0;z-index:130;display:flex;align-items:center;justify-content:center;padding:20px}',
      '.wbd-sheet[hidden]{display:none!important}',
      '.wbd-mask{position:absolute;inset:0;background:var(--scrim);backdrop-filter:blur(3px)}',
      '.wbd-panel{position:relative;width:min(780px,100%);max-height:min(88vh,820px);overflow:auto;padding:18px 22px;border:1px solid var(--line2);border-radius:16px;background:var(--panel);color:var(--tx);box-shadow:var(--shadow);outline:none}',
      '.wbd-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:6px}',
      '.wbd-kicker{font:600 11px var(--mono);letter-spacing:.12em;color:var(--teal);text-transform:uppercase}',
      '.wbd-panel h2{margin:4px 0 0;font-family:var(--display);font-size:24px;line-height:1.2}',
      '.wbd-x{width:32px;height:32px;flex:0 0 auto;border:1px solid var(--line);border-radius:9px;background:var(--panel2);color:var(--tx2);font-size:18px;line-height:1;cursor:pointer}',
      '.wbd-x:hover{color:var(--tx);border-color:var(--line2)}',
      '.wbd-sub{margin:0 0 12px;color:var(--tx2);font-size:13px;line-height:1.6}',
      '.wbd-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px;align-items:start}',
      '.wbd-group{padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--panel2)}',
      '.wbd-group h3{margin:0 0 4px;font:600 12px var(--mono);letter-spacing:.06em;color:var(--tx2)}',
      '.wbd-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:5px 0;border-top:1px dashed var(--line)}',
      '.wbd-row:first-of-type{border-top:0;padding-top:2px}',
      '.wbd-row span{color:var(--tx);font-size:13px;line-height:1.45}',
      '.wbd-keys{display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap;justify-content:flex-end;flex:0 0 auto}',
      '.wbd-keys kbd,.wbd-kbd-tip kbd,.wbd-card-tip kbd{display:inline-block;padding:2px 6px;border:1px solid var(--line2);border-bottom-width:2px;border-radius:6px;background:var(--panel);color:var(--tx);font:11.5px/1.35 var(--mono);white-space:nowrap}',
      '.wbd-plus{color:var(--tx3);font:10px var(--mono)}',
      '.wbd-foot{margin-top:14px;padding-top:12px;border-top:1px solid var(--line);color:var(--tx3);font-size:12px;line-height:1.7}',
      '.wbd-kbd-tip{margin-top:10px;padding-top:9px;border-top:1px dashed var(--line);color:var(--tx3);font-size:12px;line-height:1.9}',
      '.wbd-card-tip{margin-left:4px;color:var(--tx3);font-size:12px}',
      '@media (max-width:720px){.wbd-grid{grid-template-columns:1fr}.wbd-panel{padding:16px 16px 14px}.wbd-sheet{padding:10px}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function injectTopbar() {
    var anchor = document.getElementById('rightRailBtn');
    if (!anchor || !anchor.parentNode) return;
    if (document.getElementById('wbKbdBtn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'wbKbdBtn';
    btn.className = 'theme-btn wbd-kbd-btn';
    btn.title = '快捷键小抄（F1 / Ctrl+/）';
    btn.setAttribute('aria-label', '打开快捷键小抄');
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="wbd-ico" aria-hidden="true">⌨</span>';
    anchor.insertAdjacentElement('afterend', btn);
    btn.addEventListener('click', function () { toggleSheet(); });
  }

  function sheetGroups() {
    return [
      {
        name: '全局动作（任意页面）',
        rows: [
          { keys: ['Alt', 'N'], text: '一键下一步（自动选当前最该做的一件）' },
          { keys: ['Alt', 'Shift+N'], text: '换一个下一步（在可执行的建议间切换）' },
          { keys: ['Alt', 'F'], text: '打开全部功能（命令面板）' },
          { keys: ['Alt', 'L'], text: '打开连接面板（当前可用的工具 / 面板 / 实验室）' },
          { keys: ['Alt', 'H'], text: '回到今日总览' },
          { keys: ['Alt', 'M'], text: '快速记一笔（打开速记抽屉）' },
          { keys: ['Alt', 'Q'], text: '页内助手' },
          { keys: ['Alt', 'S'], text: '收起 / 展开左侧栏' },
          { keys: ['Alt', 'T'], text: '收起 / 展开顶栏' },
          { keys: ['Ctrl', ','], text: '打开设置' }
        ]
      },
      {
        name: '页内导航',
        rows: NAV_KEYS.map(function (x) { return { keys: ['Alt', x.key], text: x.label }; }).concat([
          { keys: ['Ctrl', 'K'], text: '聚焦搜索（/ 也行，输入框内不抢键）' }
        ])
      },
      {
        name: '真实题库（练习页）',
        rows: [
          { keys: ['1–4'], text: '选选项（A–D 也行）' },
          { keys: ['Enter'], text: '提交答案；已作答后 = 下一题' },
          { keys: ['←'], text: '上一题' },
          { keys: ['→'], text: '下一题' },
          { keys: ['Shift', 'Enter'], text: '上一题' }
        ]
      },
      {
        name: '知识卡与复习',
        rows: [
          { keys: ['1'], text: '记住了' },
          { keys: ['2'], text: '没记住' }
        ]
      },
      {
        name: '速记 · 课表 · 搜索',
        rows: [
          { keys: ['Alt', 'M'], text: '快速记一笔（打开速记抽屉）' },
          { keys: ['Ctrl', 'Enter'], text: '保存速记（输入框内）' },
          { keys: ['Enter'], text: '课表标题输入后加课' },
          { keys: ['Shift', 'Enter'], text: '输入框内换行；练习页 = 上一题' }
        ]
      },
      {
        name: '鼠标（左键 · 右键 · 中键）',
        rows: [
          { keys: ['左键'], text: '按钮、选项、菜单项；顶栏 ⌨ 打开本小抄' },
          { keys: ['右键'], text: '任务、速记、课表、题目、卡片、链接弹菜单' },
          { keys: ['中键'], text: '点链接在新标签页打开（浏览器原生）' },
          { keys: ['Shift', '右键'], text: '保留浏览器原生菜单' }
        ]
      },
      {
        name: '帮助与助手',
        rows: [
          { keys: ['F1'], text: '打开 / 关掉本小抄（Ctrl+/ 也行）' },
          { keys: ['?'], text: '显示 / 隐藏页面说明（顶栏 ? 同源）' },
          { keys: ['Esc'], text: '关闭菜单 / 小抄 / 取消搜索' }
        ]
      }
    ];
  }

  function keysHtml(keys) {
    return keys.map(function (k) {
      if (k === '+') return '<span class="wbd-plus">+</span>';
      return '<kbd>' + k + '</kbd>';
    }).join('<span class="wbd-plus">+</span>');
  }

  function buildSheet() {
    if (sheet) return;
    sheet = document.createElement('div');
    sheet.id = 'wbKbdSheet';
    sheet.className = 'wbd-sheet';
    sheet.hidden = true;
    var groupsHtml = sheetGroups().map(function (g) {
      var rows = g.rows.map(function (r) {
        return '<div class="wbd-row"><span>' + r.text + '</span><span class="wbd-keys">' + keysHtml(r.keys) + '</span></div>';
      }).join('');
      return '<section class="wbd-group"><h3>' + g.name + '</h3>' + rows + '</section>';
    }).join('');
    sheet.innerHTML = '<div class="wbd-mask" data-wbd-close></div>' +
      '<section class="wbd-panel" role="dialog" aria-modal="true" aria-labelledby="wbdSheetTitle" tabindex="-1">' +
      '<div class="wbd-head"><div><span class="wbd-kicker">真实设备 · 键盘与鼠标</span><h2 id="wbdSheetTitle">快捷键小抄</h2></div>' +
      '<button type="button" class="wbd-x" data-wbd-close aria-label="关闭">×</button></div>' +
      '<p class="wbd-sub">不是在记命令：把常用动作放到真实键盘和鼠标上。按钮、链接、输入框和中文输入法选词照旧，输入框内不抢键。</p>' +
      '<div class="wbd-grid">' + groupsHtml + '</div>' +
      '<div class="wbd-foot">输入框内 Enter / Shift+Enter 保留打字与换行习惯；右键在输入框与已选文字上仍是浏览器原生菜单；练习页先用 1–4 或 A–D 选，再按 Enter 提交。</div>' +
      '</section>';
    document.body.appendChild(sheet);
    sheet.addEventListener('click', function (e) {
      var hit = e.target && e.target.closest ? e.target.closest('[data-wbd-close]') : null;
      if (hit) closeSheet();
    });
    sheet.addEventListener('keydown', function (e) {
      if (!sheetOpen) return;
      if (e.key === 'Escape' || e.key === 'F1' || ((e.ctrlKey || e.metaKey) && e.key === '/')) {
        e.preventDefault();
        e.stopPropagation();
        closeSheet();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        var f = sheet.querySelector('.wbd-x');
        if (f) f.focus({ preventScroll: true });
      }
    });
  }

  function openSheet() {
    closeMenu(false);
    buildSheet();
    if (!sheet || sheetOpen) return;
    sheetReturnFocus = document.activeElement;
    sheet.hidden = false;
    sheet.classList.add('on');
    sheetOpen = true;
    var btn = document.getElementById('wbKbdBtn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    var panel = sheet.querySelector('.wbd-panel');
    if (panel) panel.focus({ preventScroll: true });
  }

  function closeSheet() {
    if (!sheet || !sheetOpen) return;
    sheet.hidden = true;
    sheet.classList.remove('on');
    sheetOpen = false;
    var btn = document.getElementById('wbKbdBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (sheetReturnFocus && sheetReturnFocus !== document.body && document.contains(sheetReturnFocus) && typeof sheetReturnFocus.focus === 'function') {
      try { sheetReturnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    sheetReturnFocus = null;
  }

  function toggleSheet() {
    if (sheetOpen) closeSheet(); else openSheet();
  }

  function buildMenu() {
    if (menu) return;
    menu = document.createElement('div');
    menu.id = 'wbCtxMenu';
    menu.className = 'wbd-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', '右键菜单');
    document.body.appendChild(menu);
    menu.addEventListener('keydown', function (e) {
      if (!menuOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeMenu(true);
        return;
      }
      if (e.key === 'Tab') { closeMenu(false); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        e.stopPropagation();
        var cur = menuBtnList.indexOf(document.activeElement);
        var n = cur;
        if (e.key === 'ArrowDown') n = cur < 0 ? 0 : (cur + 1) % menuBtnList.length;
        else if (e.key === 'ArrowUp') n = cur <= 0 ? menuBtnList.length - 1 : cur - 1;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = menuBtnList.length - 1;
        if (menuBtnList[n]) menuBtnList[n].focus({ preventScroll: true });
      }
    });
  }

  function openMenu(spec, x, y) {
    buildMenu();
    closeSheet();
    menu.innerHTML = '';
    menuBtnList = [];
    if (spec.title) {
      var head = document.createElement('div');
      head.className = 'wbd-mhead';
      head.textContent = spec.title;
      menu.appendChild(head);
    }
    spec.items.forEach(function (it) {
      if (!it) return;
      if (it.sep) {
        var sep = document.createElement('div');
        sep.className = 'wbd-sep';
        sep.setAttribute('role', 'separator');
        menu.appendChild(sep);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wbd-mi' + (it.danger ? ' is-danger' : '');
      b.setAttribute('role', 'menuitem');
      var span = document.createElement('span');
      span.textContent = it.label;
      b.appendChild(span);
      if (it.hint) {
        var hint = document.createElement('kbd');
        hint.textContent = it.hint;
        b.appendChild(hint);
      }
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        closeMenu(false);
        try { it.run(); } catch (err) { notify('操作没成功：' + ((err && err.message) || '未知错误')); }
      });
      menuBtnList.push(b);
      menu.appendChild(b);
    });
    menu.hidden = false;
    menu.classList.add('on');
    menuOpen = true;
    var w = menu.offsetWidth || 210;
    var h = menu.offsetHeight || 160;
    var pad = 8;
    var left = Math.max(pad, Math.min(x, window.innerWidth - w - pad));
    var top = Math.max(pad, Math.min(y, window.innerHeight - h - pad));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    if (menuBtnList[0]) menuBtnList[0].focus({ preventScroll: true });
  }

  function closeMenu(restoreFocus) {
    if (!menu || !menuOpen) return;
    menu.hidden = true;
    menu.classList.remove('on');
    menuOpen = false;
    menuBtnList = [];
    if (restoreFocus === true && menuReturnFocus && menuReturnFocus !== document.body && document.contains(menuReturnFocus) && typeof menuReturnFocus.focus === 'function') {
      try { menuReturnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    menuReturnFocus = null;
  }

  function anchorMenu(a) {
    var href = a.getAttribute('href') || '';
    var abs = '';
    try { abs = new URL(href, location.href).href; } catch (e) { abs = href; }
    var raw = (a.getAttribute('title') || a.textContent || '').replace(/\s+/g, ' ').trim();
    var title = raw.slice(0, 36) || '链接';
    return {
      title: '链接 · ' + title,
      items: [
        { label: '打开', hint: '左键', run: function () { a.click(); } },
        { label: '在新标签页打开', hint: '中键', run: function () { window.open(abs, '_blank', 'noopener'); } },
        { label: '复制链接', run: function () { copyText(abs); } },
        { label: '复制标题', run: function () { copyText(raw || title); } }
      ]
    };
  }

  function taskMenu(row) {
    var title = ((row.querySelector('.task-main b') || {}).textContent || '任务').trim();
    var done = row.classList.contains('done');
    var toggle = row.querySelector('[data-action="toggle-task"]');
    var start = row.querySelector('[data-action="start-task"]');
    var del = row.querySelector('[data-action="delete-task"]');
    return {
      title: '任务 · ' + title.slice(0, 30),
      items: [
        toggle ? { label: done ? '撤销完成' : '标记完成', hint: '✓', run: function () { toggle.click(); } } : null,
        start ? { label: '开始这项', run: function () { start.click(); } } : null,
        { sep: true },
        del ? { label: '删除任务', danger: true, run: function () { del.click(); } } : null
      ].filter(Boolean)
    };
  }

  function quickNoteMenu(row) {
    var p = row.querySelector('.qn-body p');
    var text = ((p ? p.textContent : '') || '').trim();
    var toggle = row.querySelector('[data-action="qn-toggle"]');
    var del = row.querySelector('[data-action="qn-del"]');
    var label = toggle ? (toggle.textContent || '').trim() || '已处理' : '';
    return {
      title: '速记 · ' + (text ? text.slice(0, 26) : '仅附件'),
      items: [
        toggle ? { label: label, run: function () { toggle.click(); } } : null,
        text ? { label: '复制文字', run: function () { copyText(text); } } : null,
        { sep: true },
        del ? { label: '删除这条', danger: true, run: function () { del.click(); } } : null
      ].filter(Boolean)
    };
  }

  function planMenu(row) {
    var title = ((row.querySelector('.plan-main b') || {}).textContent || '课表').trim();
    var done = row.classList.contains('is-done');
    var toggle = row.querySelector('[data-action="plan-toggle"]');
    var toTask = row.querySelector('[data-action="plan-to-task"]');
    var del = row.querySelector('[data-action="plan-del"]');
    return {
      title: '课表 · ' + title.slice(0, 30),
      items: [
        toggle ? { label: done ? '撤销完成' : '标记完成', hint: '✓', run: function () { toggle.click(); } } : null,
        (toTask && !toTask.disabled) ? { label: '转成今日任务', run: function () { toTask.click(); } } : null,
        { sep: true },
        del ? { label: '删除这节', danger: true, run: function () { del.click(); } } : null
      ].filter(Boolean)
    };
  }

  function practiceMenu(page) {
    var prev = page.querySelector('[data-pr-act="prev"]');
    var next = page.querySelector('[data-pr-act="next"]');
    var stemEl = page.querySelector('[data-pr-stem]');
    var numEl = page.querySelector('.pr-q-num');
    var subjEl = page.querySelector('.pr-chip.is-on');
    var stem = stemEl ? (stemEl.innerText || stemEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
    var num = numEl ? (numEl.textContent || '').trim() : '';
    var subj = subjEl ? (subjEl.textContent || '').trim() : '';
    var add = window.WB && window.WB.quickNotes && window.WB.quickNotes.add;
    return {
      title: '题目 · ' + (num || '当前题'),
      items: [
        (prev && !prev.disabled) ? { label: '上一题', hint: '←', run: function () { prev.click(); } } : null,
        (next && !next.disabled) ? { label: '下一题', hint: '→', run: function () { next.click(); } } : null,
        { sep: true },
        stem ? { label: '复制题干', run: function () { copyText((num ? num + '\n' : '') + stem); } } : null,
        (add && stem) ? {
          label: '记到速记',
          run: function () {
            var text = (num ? num + '｜' : '') + stem.slice(0, 300);
            var note = add(text, SUBJECT_CODE_BY_NAME[subj] || 'ALL', 'wrong', []);
            notify(note ? '已记到速记，去总览可补录' : '速记没存上');
          }
        } : null
      ].filter(Boolean)
    };
  }

  function knCardMenu(btn) {
    var id = btn.getAttribute('data-id') || '';
    var title = (btn.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 36) || '知识卡';
    var abs = new URL('#card/' + encodeURIComponent(id), location.href).href;
    return {
      title: '知识卡 · ' + title,
      items: [
        { label: '打开这张卡', hint: '左键', run: function () { btn.click(); } },
        { label: '在新标签页打开', hint: '中键', run: function () { window.open(abs, '_blank', 'noopener'); } },
        { label: '复制标题', run: function () { copyText(title); } }
      ]
    };
  }

  function buildMenuFor(target) {
    if (!target) return null;
    var t = target.nodeType === 1 ? target : target.parentElement;
    if (!t || !t.closest) return null;
    if (t.closest('.wbd-menu, .wbd-sheet')) return null;
    var task = t.closest('.task');
    if (task && task.closest('[data-block="tasks"]')) return taskMenu(task);
    var note = t.closest('.qn-note');
    if (note) return quickNoteMenu(note);
    var plan = t.closest('.plan-row');
    if (plan) return planMenu(plan);
    var question = t.closest('.pr-question');
    if (question) {
      var page = question.closest('.pr-page');
      if (page) return practiceMenu(page);
    }
    var knCard = t.closest('.kn-card');
    if (knCard) return knCardMenu(knCard);
    var a = t.closest('a[href^="#"]');
    if (a && (a.closest('#view') || a.closest('#rightRail') || a.closest('.drawer'))) return anchorMenu(a);
    return null;
  }

  function openMenuAt(target, x, y) {
    var spec = buildMenuFor(target);
    if (!spec || !spec.items || !spec.items.length) return false;
    menuReturnFocus = document.activeElement;
    openMenu(spec, x, y);
    return true;
  }

  function openFocusedOrHoverMenu() {
    var hovered = document.querySelector('.task:hover, .qn-note:hover, .plan-row:hover, .pr-question:hover, .kn-card:hover, a[href^="#"]:hover');
    if (hovered) {
      var r = hovered.getBoundingClientRect();
      return openMenuAt(hovered, r.left + 16, r.top + 16);
    }
    var a = document.activeElement;
    if (!a || a === document.body || !a.closest) return false;
    var t = a.closest('.task, .qn-note, .plan-row, .pr-question, .kn-card, a[href^="#"]');
    if (!t) return false;
    var rect = t.getBoundingClientRect();
    return openMenuAt(t, rect.left + 16, rect.top + 16);
  }

  function clickPractice(page, act) {
    var b = page.querySelector('[data-pr-act="' + act + '"]');
    if (b && !b.disabled) { b.click(); return true; }
    return true;
  }

  function handlePracticeKey(e) {
    var page = document.querySelector('#view[data-wb-module="practice"] .pr-page');
    if (!page) return false;
    var interactive = e.target && e.target.closest && e.target.closest('button, a, summary, input, select, textarea, [contenteditable]');
    if (e.key === 'Enter') {
      if (interactive && !e.shiftKey) return false;
      if (e.shiftKey) return clickPractice(page, 'prev');
      if (page.querySelector('.pr-question .pr-result')) return clickPractice(page, 'next');
      var submit = page.querySelector('[data-pr-act="submit"]');
      if (submit && !submit.disabled) { submit.click(); return true; }
      var reveal = page.querySelector('[data-pr-act="reveal"][data-key="answer"]');
      if (reveal) {
        if (!page.querySelector('.pr-answer')) { reveal.click(); return true; }
        return clickPractice(page, 'next');
      }
      return false;
    }
    if (e.shiftKey) return false;
    if (e.key === 'ArrowLeft') return clickPractice(page, 'prev');
    if (e.key === 'ArrowRight') return clickPractice(page, 'next');
    var opts = Array.prototype.slice.call(page.querySelectorAll('[data-pr-act="opt"]'));
    if (!opts.length) return false;
    var pick = null;
    if (/^[1-9]$/.test(e.key)) pick = opts[Number(e.key) - 1] || null;
    else if (/^[a-zA-Z]$/.test(e.key)) {
      var k = e.key.toUpperCase();
      pick = opts.find(function (b) { return String(b.getAttribute('data-key') || '').toUpperCase() === k; }) || null;
    }
    if (!pick) return false;
    if (!pick.disabled) pick.click();
    return true;
  }

  function handleCardKey(e) {
    var k = '';
    if (/^[12]$/.test(e.key)) k = e.key;
    else if (e.code === 'Digit1' || e.code === 'Numpad1') k = '1';
    else if (e.code === 'Digit2' || e.code === 'Numpad2') k = '2';
    if (!k) return false;
    var btn = document.querySelector('#view[data-wb-module="card"] [data-action="' + (k === '1' ? 'review-remember' : 'review-forget') + '"]');
    if (!btn) return false;
    btn.click();
    return true;
  }

  function goView(view) {
    if (!view) return;
    if (location.hash === '#' + view) return;
    location.hash = view;
  }

  function focusQuickNote() {
    var globalBtn = document.getElementById('quickNoteBtn');
    if (globalBtn) { globalBtn.click(); return; }
    var box = document.getElementById('qnText');
    if (box) {
      box.focus();
      if (box.scrollIntoView) box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (location.hash === '#today' || location.hash === '') {
      notify('速记面板被收起或不在当前视野；先在总览展开「学习速记」');
      return;
    }
    location.hash = 'today';
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      var next = document.getElementById('qnText');
      if (next) {
        clearInterval(timer);
        next.focus();
        if (next.scrollIntoView) next.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } else if (tries > 30) {
        clearInterval(timer);
        notify('速记面板被收起；先在总览展开「学习速记」');
      }
    }, 60);
  }

  function onDocumentKeydown(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (menuOpen || sheetOpen) return;
    if (document.querySelector('.wb-set.open, .drawer.show')) return;
    var t = e.target && e.target.nodeType === 1 ? e.target : document.activeElement;
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && e.key === 'Enter' && t && t.id) {
      if (t.id === 'planTitle') { e.preventDefault(); clickAction('[data-action="plan-add"]'); return; }
      if (t.id === 'taskTitle') { e.preventDefault(); clickAction('[data-action="save-task"]'); return; }
    }
    if (e.defaultPrevented) return;
    if (isEditable(t) || isEditable(document.activeElement)) return;
    if (e.key === 'F1' || ((e.ctrlKey || e.metaKey) && e.key === '/')) {
      e.preventDefault();
      toggleSheet();
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      var m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code || '');
      if (m) {
        e.preventDefault();
        var nav = NAV_KEYS[Number(m[1]) - 1];
        if (nav) goView(nav.view);
        return;
      }
      if (e.code === 'KeyM' || String(e.key || '').toLowerCase() === 'm') {
        e.preventDefault();
        focusQuickNote();
        return;
      }
    }
    if (e.shiftKey && e.key === 'F10') {
      if (openFocusedOrHoverMenu()) e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var mod = currentModule();
    if (mod === 'practice') {
      if (handlePracticeKey(e)) e.preventDefault();
      return;
    }
    if (mod === 'card') {
      if (handleCardKey(e)) e.preventDefault();
    }
  }

  function enhanceContext() {
    var host = document.getElementById('view');
    if (!host) return;
    var mod = host.dataset.wbModule || '';
    if (mod === 'practice') {
      var qbox = host.querySelector('.pr-question');
      if (qbox && !qbox.querySelector('.wbd-kbd-tip')) {
        var tip = document.createElement('div');
        tip.className = 'wbd-kbd-tip'; tip.setAttribute('data-ex', '');
        tip.innerHTML = '键盘：<kbd>1–4</kbd> / <kbd>A–D</kbd> 选选项 · <kbd>Enter</kbd> 提交 / 下一题 · <kbd>←</kbd><kbd>→</kbd> 切题 · <kbd>Shift</kbd>+<kbd>Enter</kbd> 上一题';
        qbox.appendChild(tip);
      }
    } else if (mod === 'card') {
      var mark = host.querySelector('.review-mark');
      if (mark && !mark.querySelector('.wbd-card-tip')) {
        var s = document.createElement('span');
        s.className = 'wbd-card-tip'; s.setAttribute('data-ex', '');
        s.innerHTML = '键盘：<kbd>1</kbd> 记住了 · <kbd>2</kbd> 没记住';
        mark.appendChild(s);
      }
    }
  }

  function scheduleEnhance() {
    if (enhanceScheduled) return;
    enhanceScheduled = true;
    requestAnimationFrame(function () {
      enhanceScheduled = false;
      enhanceContext();
    });
  }

  function onCaptureKeydown(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.code === 'Slash' || e.key === '/') && !isEditable(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      toggleSheet();
    }
  }

  function bindGlobal() {
    document.addEventListener('keydown', onCaptureKeydown, true);
    document.addEventListener('keydown', onDocumentKeydown);
    document.addEventListener('contextmenu', function (e) {
      if (e.shiftKey) return;
      var t = e.target;
      if (t && t.nodeType !== 1) t = t.parentElement;
      if (!t || !t.closest) return;
      if (t.closest('.wbd-menu, .wbd-sheet, #wbAssist, #wbAssistIn, input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      var sel = window.getSelection ? String(window.getSelection()).trim() : '';
      if (!sel && openMenuAt(t, e.clientX, e.clientY)) { e.preventDefault(); return; }
      if (window.WB && WB.glossary && typeof WB.glossary.handleContext === 'function'
        && WB.glossary.handleContext(t, e.clientX, e.clientY, sel)) { e.preventDefault(); return; }
    });
    document.addEventListener('pointerdown', function (e) {
      if (menuOpen && e.target && e.target.closest && !e.target.closest('#wbCtxMenu')) closeMenu(false);
    }, true);
    window.addEventListener('resize', function () { if (menuOpen) closeMenu(false); });
    window.addEventListener('blur', function () { if (menuOpen) closeMenu(false); });
    document.addEventListener('scroll', function (e) {
      if (!menuOpen) return;
      if (e.target && e.target.closest && e.target.closest('#wbCtxMenu')) return;
      closeMenu(false);
    }, true);
    window.addEventListener('hashchange', scheduleEnhance);
  }

  function init() {
    injectCss();
    injectTopbar();
    buildSheet();
    buildMenu();
    bindGlobal();
    var host = document.getElementById('view');
    if (host) new MutationObserver(scheduleEnhance).observe(host, { childList: true, subtree: true });
    scheduleEnhance();
    window.WBDeviceInput = {
      version: VERSION,
      openSheet: openSheet,
      closeSheet: closeSheet,
      toggleSheet: toggleSheet,
      openMenuFor: openMenuAt,
      closeMenu: closeMenu,
      groups: sheetGroups
    };
    if (document.readyState !== 'complete') window.addEventListener('load', injectTopbar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();