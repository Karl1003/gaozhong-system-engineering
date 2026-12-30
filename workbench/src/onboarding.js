(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var DOC = root.document;
  var STORE_KEY = 'sz-prefs-onboarding-v1';
  var state = { open: false, mode: 'arch', steps: [], idx: 0, opener: null, appInert: false, appHidden: null, timers: [], scrolled: '', hotLocked: false };
  var ui = null;

  function readStore() {
    try { return JSON.parse(root.localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeStore(patch) {
    var cur = readStore();
    Object.keys(patch || {}).forEach(function (k) { cur[k] = patch[k]; });
    cur.updatedAt = new Date().toISOString();
    try { root.localStorage.setItem(STORE_KEY, JSON.stringify(cur)); } catch (e) {}
  }
  function markSeen(done) {
    var patch = { seen: true };
    if (done) patch.doneAt = new Date().toISOString();
    writeStore(patch);
  }
  function viewNow() {
    try {
      var r = WB.router && WB.router.resolve ? WB.router.resolve(root.location.hash) : null;
      return r && r.view ? r.view : '';
    } catch (e) { return ''; }
  }
  function boardOfView(view) {
    if (view === 'progress') return 'progress';
    if (view === 'toolbox' || view === 'labkit') return 'toolbox';
    if (view === 'build' || view === 'status') return 'build';
    if (['knowledge', 'subject', 'card', 'board', 'topic', 'practice', 'methods', 'figures', 'map', 'lab', 'lesson', 'periodic'].indexOf(view) >= 0) return 'knowledge';
    return 'today';
  }

  var BOARDS = {
    today: {
      name: '总览 · 今天', route: 'today', target: ['#heroCarousel .hero-slide.is-active .lp-go', '#heroCarousel'], prefer: 'bottom', try: '主卡按钮',
      title: '总览 · 今天：每天从这里开始',
      body: '先看主卡：它只告诉你这一刻最该做的一件事。点主卡按钮或顶栏「一键下一步」就能开始；下面的可用时长、精力可随手调整，再往下是今日任务、速记与各科推进。',
      tip: '每天只换内容，不换骨架；系统不会替你勾完成，收口仍由你确认。',
      tryNote: '点一下高亮的主卡按钮位置；真正使用时它才会开始这项任务。'
    },
    progress: {
      name: '学情 · 周报', route: 'progress', target: '#view .pg-tabs button[data-tab="archive"]', prefer: 'bottom', try: '计划与档案',
      title: '学情 · 周报：只看真实证据',
      body: '「状态」看六科掌握到哪、还欠什么、此刻先做哪件；「计划与档案」看周报、导入课表 / 课堂转写 / 周报、每周课表与打卡记录。',
      tip: '这里的数字来自本机学习记录；没有证据时只给出口，不编数据。',
      tryNote: '点一下右上角的「计划与档案」页签位置；真正使用时才切换内容。'
    },
    knowledge: {
      name: '解行相应', route: 'knowledge', target: '#view .knx-top .knx-sub', prefer: 'bottom', try: '学科页签',
      title: '解行相应：学什么、怎么学',
      body: '顶部先选学科：语文、英语先看必背与模板，理科从当前在学的一节继续。上部同一排还能进专题总览、模型联动和真实题库；每张知识卡点开即可读、标记、回炉。',
      tip: '从总览的「下一步」进来时，会自动落到当前该学的一节，不用自己找。',
      tryNote: '点一下第一排的学科页签位置；真正使用时才切换学科。'
    },
    toolbox: {
      name: '巧传成范', route: 'toolbox', target: '#toolboxSearch', prefer: 'bottom', try: '工具搜索框',
      title: '巧传成范：工具与实验都在这',
      body: '在搜索框找工具，或按分组筛选。点工具卡就在工作台内打开，不跳独立站；卡片右上角 ☆ 可固定到总览。需要动手实验时，去「实验目录与交互台」。',
      tip: '工具页的返回按钮会回到这里；悬浮窗可同时开着工具看别的页面。',
      tryNote: '点一下高亮的工具搜索框位置；真正使用时输入关键词就能筛工具。'
    },
    build: {
      name: '法依程式', route: 'build', target: '#view .build-bar', prefer: 'bottom', try: '治理控制台',
      title: '法依程式：规则、证据与治理',
      body: '这里放架构总览、五项原则、工程方法和决策表，用来查「为什么这样定」和「现在状态如何」。它不是每天必来的学习页，需要查规则或看工程账时再来。',
      tip: '页面上的数字来自构建期快照，只读展示，不在浏览器里改台账。',
      tryNote: '点一下高亮的治理总览区域，认一下入口就行。'
    }
  };

  function boardStep(key) {
    var b = BOARDS[key];
    return {
      kicker: '大板块 · ' + b.name,
      title: b.title,
      body: b.body,
      tip: b.tip,
      route: b.route,
      target: b.target,
      prefer: b.prefer,
      try: b.try,
      tryNote: b.tryNote
    };
  }
  function finalStep(route) {
    return {
      kicker: '新手引导 · 完成',
      title: '剩下的，可以自己探索了',
      body: '日常记住三件事就够：打开总览按「一键下一步」；找不到页面或功能按 Alt+F；想重看引导，去 设置 → 通用 → 新手引导。',
      tip: '遇到不懂的，按 Alt+Q 问页内助手，或按 ? 看当前页说明。',
      route: route || 'today',
      nextLabel: '完成，开始探索'
    };
  }
  var ARCH_STEPS = [
    {
      kicker: '新手引导 · 开始',
      title: '先认识守中致通',
      body: '这是你的高中学习工作台：一张桌面，三台并列——解行相应负责学，巧传成范负责用工具，法依程式管规则与进度。先用两分钟走一遍主架构；每一步都会高亮一个按键，点一下它就能继续。',
      tip: '随时可以点「跳过」或按 Esc 退出；以后在 设置 → 通用 → 新手引导 可以随时重看。',
      nextLabel: '开始看架构'
    },
    {
      kicker: '主架构 · 一条路线',
      title: '左边：一条路线，三台并列',
      body: '总览 · 今天 和 学情 · 周报 是每天的入口；下面三台分别是：解行相应（学什么、怎么学）、巧传成范（工具与实验）、法依程式（规则、证据与治理）。',
      tip: '侧栏可用左上 « 或 Alt+S 收起，再从左边「» 侧栏」展开。',
      target: '#nav .rail-main[data-nav="knowledge"]',
      prefer: 'right',
      try: '解行相应',
      tryNote: '点一下高亮的「解行相应」按钮位置；真正使用时才切换页面。'
    },
    {
      kicker: '主架构 · 零思考起步',
      title: '不知道先做什么？按「一键下一步」',
      body: '顶栏这个按钮会按真实状态自动挑一件并直接打开：今日任务 → 今日课表 → 到期复习 → 上次位置。旁边会给出这一行的依据，不会替你乱勾完成。',
      tip: 'Alt+N 执行；Alt+Shift+N 换一个；总览主卡也可以选「今天先不做」。',
      target: '#nextBestBtn',
      prefer: 'bottom',
      try: '下一步',
      tryNote: '按一下顶栏的「下一步」位置；引导里只演示，不会改动你的任务。'
    },
    {
      kicker: '主架构 · 今天做什么',
      title: '总览：只给这一刻最该做的一件事',
      body: '主卡会随日期、课表、复习与学习记录变化。主卡右下角的「›」换下一条建议，「Ⅱ」暂停自动翻页；主卡上方可调「可用时长 / 精力」，再往下是今日任务、速记与各科推进。',
      tip: '主卡上的「今天先不做」只会把当前建议移出今天优先，不会删除内容。',
      route: 'today',
      target: '#heroCarousel [data-hero-next]',
      prefer: 'left',
      try: '换一条',
      tryNote: '点一下主卡右下角的「›」位置；真正使用时才翻到下一条建议。'
    },
    {
      kicker: '主架构 · 找东西',
      title: '找东西：先看顶栏搜索',
      body: '顶栏搜索可以找任务、知识卡、板块、工具、方法和元素。输入关键词就会出结果，不用先想它属于哪一科。',
      tip: '搜索框是全局入口；找到后回车或点结果直接跳转。',
      target: '#globalSearch',
      prefer: 'bottom',
      try: '搜索框',
      tryNote: '点一下高亮的搜索框位置；真正使用时输入关键词即可搜索。'
    },
    {
      kicker: '主架构 · 找功能',
      title: '找功能：左下角「功能」是完整命令面板',
      body: '「功能」（Alt+F）能搜到所有页面和动作，打开后直接输入就能筛；不记得入口在哪时，用它最快。',
      tip: 'Alt+Q 打开页内助手；Alt+M 随时记一笔；? 显示或隐藏页面说明。',
      target: '#funcBtn',
      prefer: 'right',
      try: '功能',
      tryNote: '点一下左下角「功能」按钮的位置；真正使用时它会打开完整命令面板。'
    },
    {
      kicker: '主架构 · 由你决定',
      title: '架构认完了，接着往下看吗？',
      body: '接下来可以带你逐个看大板块：总览、学情、解行相应、巧传成范、法依程式。每个板块只说「这里做什么、怎么开始」，不耽误太久。',
      tip: '不想继续也可以直接离开；以后在 设置 → 通用 → 新手引导 可以随时重看。',
      decision: true
    }
  ];

  function buildSteps(mode) {
    if (mode === 'current') {
      var key = boardOfView(viewNow());
      return [boardStep(key), finalStep(BOARDS[key].route)];
    }
    if (String(mode || '').indexOf('board:') === 0) {
      var k = String(mode).slice(6);
      if (BOARDS[k]) return [boardStep(k), finalStep(BOARDS[k].route)];
    }
    return ARCH_STEPS.concat(['today', 'progress', 'knowledge', 'toolbox', 'build'].map(boardStep), [finalStep('today')]);
  }

  function ensureDom() {
    if (ui) return;
    var wrap = DOC.createElement('div');
    wrap.className = 'wb-onboard';
    wrap.id = 'wbOnboard';
    wrap.hidden = true;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'wbObTitle');
    wrap.setAttribute('aria-describedby', 'wbObBody wbObTip wbObTryText');
    wrap.innerHTML =
      '<div class="wb-ob-ring" id="wbObRing" aria-hidden="true"><span class="wb-ob-spot-tag">点一下试试</span></div>' +
      '<button type="button" class="wb-ob-hot" id="wbObHot" tabindex="-1" aria-hidden="true" hidden></button>' +
      '<section class="wb-ob-card" id="wbObCard" tabindex="-1">' +
        '<div class="wb-ob-top">' +
          '<span class="wb-ob-kicker" id="wbObKicker">新手引导</span>' +
          '<span class="wb-ob-stamp" aria-hidden="true"><i class="wb-ob-stamp-cold">TRACK // GUIDE</i><i class="wb-ob-stamp-sv">СОВЕТ · 引导</i></span>' +
          '<button type="button" class="wb-ob-skip" data-action="onboarding-skip">跳过</button>' +
        '</div>' +
        '<h2 class="wb-ob-title" id="wbObTitle"></h2>' +
        '<p class="wb-ob-body" id="wbObBody"></p>' +
        '<p class="wb-ob-tip" id="wbObTip"></p>' +
        '<div class="wb-ob-try" id="wbObTry" hidden>' +
          '<span class="wb-ob-try-k">试一下</span>' +
          '<span class="wb-ob-try-t" id="wbObTryText"></span>' +
        '</div>' +
        '<div class="wb-ob-progress" aria-hidden="true"><i id="wbObBar"></i></div>' +
        '<div class="wb-ob-choices" id="wbObChoices" hidden>' +
          '<button type="button" class="wb-ob-btn wb-ob-btn--pri" data-action="onboarding-continue">继续看大板块</button>' +
          '<button type="button" class="wb-ob-btn" data-action="onboarding-skip">先到这里，我自己探索</button>' +
        '</div>' +
        '<div class="wb-ob-foot" id="wbObFoot">' +
          '<button type="button" class="wb-ob-btn" data-action="onboarding-prev" id="wbObPrev">上一步</button>' +
          '<span class="wb-ob-count" id="wbObCount"></span>' +
          '<button type="button" class="wb-ob-btn wb-ob-btn--pri" data-action="onboarding-next" id="wbObNext">下一步</button>' +
        '</div>' +
      '</section>';
    DOC.body.appendChild(wrap);
    ui = {
      root: wrap,
      ring: wrap.querySelector('#wbObRing'),
      hot: wrap.querySelector('#wbObHot'),
      card: wrap.querySelector('#wbObCard'),
      kicker: wrap.querySelector('#wbObKicker'),
      title: wrap.querySelector('#wbObTitle'),
      body: wrap.querySelector('#wbObBody'),
      tip: wrap.querySelector('#wbObTip'),
      tryBox: wrap.querySelector('#wbObTry'),
      tryText: wrap.querySelector('#wbObTryText'),
      bar: wrap.querySelector('#wbObBar'),
      choices: wrap.querySelector('#wbObChoices'),
      foot: wrap.querySelector('#wbObFoot'),
      prev: wrap.querySelector('#wbObPrev'),
      count: wrap.querySelector('#wbObCount'),
      next: wrap.querySelector('#wbObNext'),
      skip: wrap.querySelector('.wb-ob-skip')
    };
    ui.hot.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      tryHot();
    });
  }

  function focusables() {
    if (!ui) return [];
    return Array.prototype.slice.call(ui.card.querySelectorAll('button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(function (x) {
      if (x.hidden || x.getAttribute('aria-hidden') === 'true') return false;
      var r = x.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }
  function clearTimers() {
    state.timers.forEach(function (t) { clearTimeout(t); });
    state.timers = [];
  }
  function later(fn, ms) {
    var t = setTimeout(fn, ms);
    state.timers.push(t);
    return t;
  }
  function closeOtherLayers() {
    try { if (window.WBDrawerClose) WBDrawerClose(); } catch (e) {}
    try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (e2) {}
    try { if (window.WBSettings && typeof WBSettings.close === 'function') WBSettings.close(); } catch (e3) {}
  }
  function centerCard() {
    if (!ui) return;
    ui.ring.className = 'wb-ob-ring is-center';
    ui.ring.removeAttribute('style');
    if (ui.hot) { ui.hot.hidden = true; ui.hot.classList.remove('is-hit'); ui.hot.removeAttribute('style'); }
    var vw = root.innerWidth, vh = root.innerHeight;
    var cw = ui.card.offsetWidth || 420, ch = ui.card.offsetHeight || 260;
    ui.card.style.left = Math.max(12, Math.round((vw - cw) / 2)) + 'px';
    ui.card.style.top = Math.max(12, Math.round((vh - ch) / 2)) + 'px';
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function findTarget(sel) {
    if (!sel) return null;
    try {
      var list = Array.isArray(sel) ? sel : [sel];
      for (var i = 0; i < list.length; i++) {
        var el = DOC.querySelector(list[i]);
        if (!el) continue;
        var r = el.getBoundingClientRect();
        if (r.width > 2 && r.height > 2) return el;
      }
    } catch (e) {}
    return null;
  }
  function place() {
    if (!state.open || !ui) return;
    var step = state.steps[state.idx] || {};
    var target = findTarget(step.target);
    if (!target) { centerCard(); return; }
    var vw = root.innerWidth, vh = root.innerHeight;
    var r = target.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) { centerCard(); return; }
    if (state.scrolled !== String(state.idx) && (r.top < 0 || r.bottom > vh || r.left < 0 || r.right > vw)) {
      state.scrolled = String(state.idx);
      try { target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' }); } catch (e) {}
      later(place, 60);
    }
    var pad = 8;
    var x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad);
    var w = Math.min(vw - 8, r.width + pad * 2), h = Math.min(vh - 8, r.height + pad * 2);
    ui.ring.className = 'wb-ob-ring' + (y < 46 ? ' tag-below' : '') + (state.hotLocked ? ' is-tryhit' : '');
    ui.ring.style.left = x + 'px';
    ui.ring.style.top = y + 'px';
    ui.ring.style.width = w + 'px';
    ui.ring.style.height = h + 'px';
    if (step.try && ui.hot) {
      ui.hot.hidden = false;
      ui.hot.style.left = x + 'px';
      ui.hot.style.top = y + 'px';
      ui.hot.style.width = w + 'px';
      ui.hot.style.height = h + 'px';
      ui.hot.setAttribute('aria-label', '试一下：' + step.try + '，然后进入下一步');
      ui.hot.title = '点一下「' + step.try + '」试试';
    } else if (ui.hot) {
      ui.hot.hidden = true;
    }
    var gap = 18, margin = 14;
    var cw = ui.card.offsetWidth || 420, ch = ui.card.offsetHeight || 260;
    var order = (step.prefer ? [step.prefer] : []).concat(['bottom', 'right', 'left', 'top']);
    var pos = null;
    for (var i = 0; i < order.length && !pos; i++) {
      var p = order[i];
      if (p === 'bottom' && vh - (y + h) >= ch + gap + margin) pos = { left: clamp(r.left, margin, Math.max(margin, vw - cw - margin)), top: y + h + gap };
      else if (p === 'right' && vw - (x + w) >= cw + gap + margin) pos = { left: x + w + gap, top: clamp(r.top, margin, Math.max(margin, vh - ch - margin)) };
      else if (p === 'left' && x >= cw + gap + margin) pos = { left: x - cw - gap, top: clamp(r.top, margin, Math.max(margin, vh - ch - margin)) };
      else if (p === 'top' && y >= ch + gap + margin) pos = { left: clamp(r.left, margin, Math.max(margin, vw - cw - margin)), top: y - ch - gap };
    }
    if (!pos) {
      var below = y + h + gap;
      if (below + ch <= vh - margin) pos = { left: clamp((vw - cw) / 2, margin, Math.max(margin, vw - cw - margin)), top: below };
      else pos = { left: clamp((vw - cw) / 2, margin, Math.max(margin, vw - cw - margin)), top: clamp((vh - ch) / 2, margin, Math.max(margin, vh - ch - margin)) };
    }
    ui.card.style.left = Math.round(clamp(pos.left, margin, Math.max(margin, vw - cw - margin))) + 'px';
    ui.card.style.top = Math.round(clamp(pos.top, margin, Math.max(margin, vh - ch - margin))) + 'px';
  }
  var placeRaf = 0;
  function queuePlace() {
    if (!state.open || placeRaf) return;
    placeRaf = root.requestAnimationFrame(function () { placeRaf = 0; place(); });
  }

  function show(i) {
    if (!state.open || !ui) return;
    if (i < 0 || i >= state.steps.length) return;
    state.idx = i;
    state.scrolled = '';
    state.hotLocked = false;
    var step = state.steps[i] || {};
    ui.card.classList.remove('is-ok');
    ui.card.dataset.num = (i + 1 < 10 ? '0' : '') + (i + 1);
    ui.kicker.textContent = step.kicker || ('新手引导 · 第 ' + (i + 1) + ' / ' + state.steps.length + ' 步');
    ui.title.textContent = step.title || '';
    ui.body.textContent = step.body || '';
    ui.tip.textContent = step.tip || '';
    ui.tip.hidden = !step.tip;
    ui.tryBox.hidden = !step.try;
    ui.tryText.textContent = step.try ? (step.tryNote || ('点一下高亮处的「' + step.try + '」位置，随后自动进入下一步。')) : '';
    if (!step.try && ui.hot) { ui.hot.hidden = true; ui.hot.classList.remove('is-hit'); }
    ui.ring.classList.remove('is-tryhit');
    ui.prev.hidden = i === 0;
    ui.next.hidden = !!step.decision;
    ui.next.textContent = step.nextLabel || (i === state.steps.length - 1 ? '完成，开始探索' : '下一步');
    ui.skip.textContent = i === state.steps.length - 1 ? '关闭' : '跳过';
    ui.choices.hidden = !step.decision;
    ui.count.textContent = (i + 1) + ' / ' + state.steps.length;
    var pct = state.steps.length > 1 ? Math.round((i / (state.steps.length - 1)) * 100) : 100;
    ui.bar.style.width = pct + '%';
    if (step.route && viewNow() !== step.route && typeof navigate === 'function') {
      try { navigate(step.route); } catch (e) {}
    }
    clearTimers();
    place();
    later(place, 140);
    later(place, 380);
    root.requestAnimationFrame(function () {
      if (!state.open) return;
      place();
      var focusEl = step.decision ? ui.choices.querySelector('[data-action="onboarding-continue"]') : ui.card;
      if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (e) {} }
    });
  }

  function start(mode) {
    ensureDom();
    if (state.open) closeNow(false);
    closeOtherLayers();
    state.mode = mode || 'arch';
    state.steps = buildSteps(state.mode);
    if (!state.steps.length) return;
    state.idx = 0;
    state.opener = DOC.activeElement && DOC.activeElement !== DOC.body ? DOC.activeElement : null;
    var app = DOC.querySelector('.app');
    state.appHidden = app ? app.getAttribute('aria-hidden') : null;
    state.appInert = !!(app && app.inert);
    if (app) { app.inert = true; app.setAttribute('aria-hidden', 'true'); }
    ui.root.hidden = false;
    ui.root.classList.add('open');
    state.open = true;
    root.addEventListener('resize', queuePlace);
    DOC.addEventListener('scroll', queuePlace, true);
    show(0);
  }
  function closeNow(restoreFocus) {
    if (!state.open) return;
    clearTimers();
    if (placeRaf) { root.cancelAnimationFrame(placeRaf); placeRaf = 0; }
    root.removeEventListener('resize', queuePlace);
    DOC.removeEventListener('scroll', queuePlace, true);
    state.open = false;
    if (ui) {
      ui.root.classList.remove('open');
      ui.root.hidden = true;
      ui.card.removeAttribute('style');
      ui.ring.removeAttribute('style');
      if (ui.hot) { ui.hot.hidden = true; ui.hot.removeAttribute('style'); ui.hot.classList.remove('is-hit'); }
    }
    var app = DOC.querySelector('.app');
    if (app) {
      app.inert = state.appInert;
      if (state.appHidden == null) app.removeAttribute('aria-hidden');
      else app.setAttribute('aria-hidden', state.appHidden);
    }
    if (restoreFocus) {
      var op = state.opener;
      var fallback = DOC.getElementById('nextBestBtn') || DOC.getElementById('view');
      root.requestAnimationFrame(function () {
        var canOp = op && op.isConnected && typeof op.focus === 'function' && op.getClientRects().length > 0;
        var el = canOp ? op : fallback;
        if (el) { try { el.focus({ preventScroll: true }); } catch (e) {} }
      });
    }
    state.opener = null;
  }
  function tryHot() {
    if (!state.open || state.hotLocked || !ui) return;
    var step = state.steps[state.idx] || {};
    if (!step.try) return;
    state.hotLocked = true;
    ui.hot.classList.add('is-hit');
    ui.ring.classList.add('is-tryhit');
    ui.card.classList.add('is-ok');
    later(function () {
      if (!state.open) return;
      next();
    }, 240);
  }
  function next() {
    if (!state.open) return;
    var step = state.steps[state.idx] || {};
    if (step.decision) return;
    if (state.idx < state.steps.length - 1) show(state.idx + 1);
    else finish();
  }
  function prev() {
    if (!state.open || state.idx <= 0) return;
    show(state.idx - 1);
  }
  function continueGuide() {
    if (!state.open) return;
    var step = state.steps[state.idx] || {};
    if (!step.decision) return;
    if (state.idx < state.steps.length - 1) show(state.idx + 1);
  }
  function finish() {
    markSeen(true);
    closeNow(true);
    if (typeof toast === 'function') toast('新手引导已完成，剩下的可以自己探索');
  }
  function skip() {
    if (state.open && state.idx === state.steps.length - 1) { finish(); return; }
    markSeen(false);
    closeNow(true);
    if (typeof toast === 'function') toast('新手引导已跳过，可在 设置 → 通用 → 新手引导 重看');
  }
  function action(name, el) {
    if (!name) return false;
    if (name === 'onboarding-next') { next(); return true; }
    if (name === 'onboarding-prev') { prev(); return true; }
    if (name === 'onboarding-continue') { continueGuide(); return true; }
    if (name === 'onboarding-skip') { skip(); return true; }
    return false;
  }

  function onKey(e) {
    if (!state.open) return;
    var key = e.key || '';
    if (key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); skip(); return; }
    if (key === 'ArrowRight') { e.preventDefault(); e.stopImmediatePropagation(); next(); return; }
    if (key === 'ArrowLeft') { e.preventDefault(); e.stopImmediatePropagation(); prev(); return; }
    if (key === 'Tab') {
      e.stopImmediatePropagation();
      var list = focusables();
      if (!list.length) { e.preventDefault(); ui.card.focus({ preventScroll: true }); return; }
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (DOC.activeElement === first || !ui.card.contains(DOC.activeElement))) { e.preventDefault(); last.focus({ preventScroll: true }); }
      else if (!e.shiftKey && (DOC.activeElement === last || !ui.card.contains(DOC.activeElement))) { e.preventDefault(); first.focus({ preventScroll: true }); }
      return;
    }
    if (key === 'Enter' || key === ' ' || key === 'Spacebar') { e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation();
  }
  DOC.addEventListener('keydown', onKey, true);

  function maybeAuto() {
    if (state.open) return;
    if (readStore().seen) return;
    if (DOC.querySelector('.wb-set.open, .drawer.show, .wbd-sheet:not([hidden]), #wbOnboard.open')) return;
    start('arch');
  }
  function scheduleAuto() {
    setTimeout(maybeAuto, 1500);
  }
  if (DOC.readyState === 'loading') DOC.addEventListener('DOMContentLoaded', scheduleAuto);
  else scheduleAuto();

  WB.onboarding = {
    start: start,
    action: action,
    next: next,
    prev: prev,
    tryNext: tryHot,
    skip: skip,
    finish: finish,
    isOpen: function () { return !!state.open; },
    current: function () { return state.open ? state.steps[state.idx] : null; },
    maybeAuto: maybeAuto,
    storageKey: STORE_KEY
  };
})(window);
