(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : globalThis;
  var WB = root.WB = root.WB || {};
  var providers = [];
  var seq = 0;

  var PANEL_LABEL = {
    today: '总览 · 今天',
    progress: '学情 · 周报',
    knowledge: '解行相应',
    toolbox: '巧传成范',
    build: '法依程式',
    practice: '真实题库',
    methods: '方法',
    periodic: '元素周期表',
    topic: '专题总览',
    figures: '配图库',
    map: '逻辑地图',
    labkit: '实验目录与交互台',
    status: '系统状态'
  };

  var PANEL_META = {
    today: '任务、速记与今日方法',
    progress: '周报与六科看板',
    knowledge: '学科、章节与板块卡',
    toolbox: '工具与实验室',
    build: '工程治理与架构',
    practice: '真题、例题与教材原题',
    methods: '想全 · 拆清 · 验收',
    periodic: '化学本科工具',
    topic: '跨科专题',
    figures: '按学科看图',
    map: '章节先后结构',
    labkit: '百余条实验目录与交互演示',
    status: '健康与内容债'
  };

  var SUBJECT_LAB_TOOL = { WL: 'lab-phy', HX: 'lab-chem', SW: 'lab-bio' };
  var SUBJECT_LAB_PAGE = {
    WL: 'zones/lab/物理演示.html',
    HX: 'zones/lab/化学演示.html',
    SW: 'zones/lab/生物演示.html',
    SX: 'zones/lab/数学演示.html'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getData() {
    return typeof DATA !== 'undefined' ? DATA : (root.DATA || null);
  }

  function getSubjects() {
    return typeof SUBJECT_CODE !== 'undefined' ? SUBJECT_CODE : (root.SUBJECT_CODE || {});
  }

  function getGroupLabels() {
    return typeof GROUP_LABEL !== 'undefined' ? GROUP_LABEL : (root.GROUP_LABEL || {});
  }

  function getLabs() {
    var l = root.WB_LABS || null;
    if (!l) return { labs: [], bySection: {} };
    return l;
  }

  function getTopics() {
    return root.WB_TOPIC_TOOLS || null;
  }

  function getBoards() {
    var d = getData();
    return (d && d.boards && d.boards.boards) || [];
  }

  function getCards() {
    var d = getData();
    return (d && d.cards) || [];
  }

  function getTools() {
    var d = getData();
    return (d && d.tools && d.tools.tools) || [];
  }

  function boardById(id) {
    var list = getBoards();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function cardById(id) {
    var list = getCards();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function toolById(id) {
    var list = getTools();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function labById(id) {
    var list = getLabs().labs || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }

  function resolveContext(hash) {
    var h = hash || (typeof location !== 'undefined' ? location.hash : '') || '#today';
    var r = WB.router && WB.router.resolve ? WB.router.resolve(h) : { view: 'today', kind: 'static' };
    var ctx = { route: r, hash: h, view: r.view || 'today', subject: '', sectionIds: [] };
    if (r.subject) ctx.subject = r.subject;
    if (r.view === 'board') {
      ctx.board = boardById(r.board);
      if (ctx.board) {
        ctx.subject = String(ctx.board.id || '').slice(0, 2);
        ctx.sectionIds = (ctx.board.sections || []).map(function (s) { return s && s.id; }).filter(Boolean);
      }
    } else if (r.view === 'card') {
      ctx.card = cardById(r.card);
      if (ctx.card) {
        ctx.board = boardById(ctx.card.bid);
        ctx.subject = String(ctx.card.bid || '').slice(0, 2);
        if (ctx.board) ctx.sectionIds = (ctx.board.sections || []).map(function (s) { return s && s.id; }).filter(Boolean);
      }
    } else if (r.view === 'lesson') {
      ctx.section = r.sec;
      ctx.subject = String(r.sec || '').slice(0, 2);
      if (r.sec) ctx.sectionIds = [r.sec];
    } else if (r.view === 'lab') {
      ctx.labId = r.lab;
      ctx.lab = labById(r.lab);
      ctx.subject = String(r.lab || '').slice(0, 2);
    } else if (r.view === 'topic') {
      ctx.topicId = r.topic;
      ctx.subject = r.subject || String(r.topic || '').slice(0, 2);
    } else if ((r.view === 'figures' || r.view === 'map') && r.code) {
      ctx.subject = r.code;
    }
    return ctx;
  }

  function contextLabel(ctx) {
    var name = getSubjects()[ctx.subject] || ctx.subject || '';
    if (ctx.lab && ctx.lab.title) return '实验卡 · ' + ctx.lab.title;
    if (ctx.card && ctx.card.title) return '知识卡 · ' + ctx.card.title;
    if (ctx.board && ctx.board.title) return '板块 · ' + ctx.board.title;
    if (ctx.section) return '节 · ' + ctx.section;
    if (ctx.topicId) return '专题 · ' + ctx.topicId;
    if (ctx.view === 'figures' && ctx.subject) return '配图库 · ' + name;
    if (ctx.view === 'map' && ctx.subject) return '逻辑地图 · ' + name;
    if (ctx.view === 'subject' && name) return '学科 · ' + name;
    return name || '全局';
  }

  function labkitHref(id, raw) {
    if (!id) return '#labkit';
    var h = '#labkit/' + encodeURIComponent(id);
    if (!raw) return h;
    return h + '?href=' + String(raw).replace(/\s/g, '%20').replace(/&/g, '%26').replace(/"/g, '%22');
  }
  function subjectLabItems(ctx) {
    var items = [];
    var code = ctx.subject;
    var seen = {};
    var addTool = function (id, why) {
      if (!id || seen[id]) return;
      var t = toolById(id);
      if (!t) return;
      seen[id] = true;
      items.push({
        title: t.title,
        meta: why || ((getGroupLabels()[t.group] || '实验室') + ' · 在本页内展开'),
        action: 'open-tool',
        id: t.id
      });
    };
    addTool(SUBJECT_LAB_TOOL[code], '本科演示台 · 在本页内展开');
    addTool('lab-catalog', '实验目录与器材药品检索');
    addTool('lab-model', '模型、反应与周期表');
    if (SUBJECT_LAB_PAGE[code]) {
      items.push({
        title: getSubjects()[code] ? getSubjects()[code] + '演示总台' : '独立实验室页面',
        meta: '工作台内实验总台 · 再选具体实验',
        href: '#labkit'
      });
    }
    items.push({ title: '实验目录与交互台', meta: '工作台内嵌实验室总台', href: '#labkit' });
    return items;
  }

  function boundLabItems(ctx) {
    var labs = getLabs();
    var map = labs.bySection || {};
    var ids = [];
    (ctx.sectionIds || []).forEach(function (sec) {
      (map[sec] || []).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    });
    if (!ids.length && ctx.view === 'subject') {
      (labs.labs || []).forEach(function (l) { if (l && l.s === ctx.subject && ids.length < 3) ids.push(l.id); });
    }
    var items = [];
    ids.forEach(function (id) {
      var l = labById(id);
      if (!l) return;
      var b = l.lab || {};
      var visual = b.visual || null;
      var demo = b.demo || null;
      var href = (visual && visual.href) || (demo && demo.href) || '';
      if (!href) return;
      items.push({
        title: l.title,
        meta: (l.ch ? l.ch + ' · ' : '') + ((visual && visual.label) || '实验室演示'),
        href: labkitHref(id, href)
      });
    });
    return items;
  }

  function labCardItems(ctx) {
    if (!ctx.lab) return [];
    var b = ctx.lab.lab || {};
    var items = [];
    var seen = {};
    var add = function (obj, meta) {
      if (!obj || !obj.href || seen[obj.href]) return;
      seen[obj.href] = true;
      items.push({ title: obj.label || ctx.lab.title, meta: obj.note || meta || '实验室', href: labkitHref(ctx.lab.id, obj.href) });
    };
    add(b.visual, '教材核心实验台');
    (b.related || []).forEach(function (r) { add(r, '相关演示'); });
    add(b.demo, '分步演示');
    add(b.catalog, '实验目录');
    return items;
  }

  function contextTools(ctx) {
    var items = [];
    var seen = {};
    var add = function (t, why) {
      if (!t || !t.id || seen[t.id]) return;
      seen[t.id] = true;
      var known = toolById(t.id);
      items.push({
        title: t.title || (known && known.title) || t.id,
        meta: why || t.why || ((known && getGroupLabels()[known.group]) || '关联工具'),
        action: 'open-tool',
        id: t.id
      });
    };
    if (ctx.board && ctx.board.tools) ctx.board.tools.forEach(function (t) { add(t); });
    if (ctx.card && ctx.card.tools) ctx.card.tools.forEach(function (t) { add(t, '本卡专用工具'); });
    var topics = getTopics();
    if (ctx.topicId && topics && topics.tools) {
      Object.keys(topics.tools).forEach(function (id) {
        var t = topics.tools[id];
        var edges = (t && t.edges || []).filter(function (e) { return e && e.topicId === ctx.topicId; });
        if (edges.length) add(t, edges[0].why || edges[0].mode || '本专题工具');
      });
    }
    return items;
  }

  function contextObjectItems(ctx) {
    var items = [];
    var names = getSubjects();
    var name = names[ctx.subject] || ctx.subject || '';
    var add = function (title, meta, href) {
      if (!href) return;
      items.push({ title: title, meta: meta, href: href });
    };
    if (ctx.subject) {
      if (ctx.view !== 'subject') add((name || ctx.subject) + ' · 学科页', '解行相应', '#/subject/' + ctx.subject);
      add('配图库 · ' + (name || ctx.subject), '本科配图', '#figures/' + ctx.subject);
      add('逻辑地图 · ' + (name || ctx.subject), '教材章节结构', '#map/' + ctx.subject);
      add((name || ctx.subject) + ' · 本科专题', '专题总览', '#subject/' + ctx.subject + '/topic');
      add((name || ctx.subject) + ' · 教材目录', '教材章节', '#subject/' + ctx.subject + '/textbook');
      add((name || ctx.subject) + ' · 深化视图', '模型与深化', '#subject/' + ctx.subject + '/deepen');
    }
    if (ctx.view === 'card' && ctx.card) add('返回板块 · ' + (ctx.card.board || ''), '同板块知识卡', '#board/' + ctx.card.bid);
    if (ctx.view === 'lesson' && ctx.section) add('本节地图', '回到章节结构', '#map/' + ctx.subject);
    if (ctx.view === 'lab' && ctx.subject) add('在交互台打开本实验', '直达当前实验卡对应的那一项', ctx.labId ? '#labkit/' + encodeURIComponent(ctx.labId) : '#labkit');
    if (ctx.view === 'lab' && ctx.subject) add('实验目录与交互台', '全部实验入口', '#labkit');
    if (ctx.view === 'topic') {
      add('专题总览', '跨科专题', '#topic');
      if (ctx.subject) add((name || ctx.subject) + ' · 本科专题', '同科专题', '#subject/' + ctx.subject + '/topic');
    }
    if ((ctx.view === 'figures' || ctx.view === 'map') && ctx.subject) add((name || ctx.subject) + ' · 学科页', '解行相应', '#/subject/' + ctx.subject);
    return items;
  }

  function panelItems() {
    var idx = (WB.modules && WB.modules.index) || [];
    var valid = (WB.router && WB.router.VIEWS) || [];
    var skip = { board: 1, card: 1, subject: 1, subview: 1, lesson: 1, lab: 1, missing: 1 };
    var seen = {};
    var items = [];
    idx.forEach(function (m) {
      if (!m || !m.id || seen[m.id] || skip[m.id]) return;
      if (valid.indexOf(m.id) < 0) return;
      seen[m.id] = true;
      items.push({
        title: PANEL_LABEL[m.id] || m.title || m.id,
        meta: PANEL_META[m.id] || '面板',
        href: '#' + m.id
      });
    });
    return items;
  }

  function toolItems() {
    var labels = getGroupLabels();
    return getTools().map(function (t) {
      return {
        title: t.title,
        meta: labels[t.group] || t.group || '工具',
        action: 'open-tool',
        id: t.id
      };
    });
  }

  function subjectItems() {
    var names = getSubjects();
    return Object.keys(names).map(function (code) {
      return {
        title: names[code],
        meta: '学科页 · ' + code,
        href: '#/subject/' + encodeURIComponent(code)
      };
    });
  }

  function actionItems() {
    return [
      { title: '一键下一步', meta: '自动：今日任务 → 课表 → 复习 → 上次位置', action: 'next-best' },
      { title: '换一个下一步', meta: '在可执行的下一步之间切换 · Alt+Shift+N', action: 'next-best-alt' },
      { title: '今天先不做这条建议', meta: '暂时跳过当前下一步，今天不再优先推荐（可撤销）', action: 'next-best-dismiss' },
      { title: '到期复习', meta: '开始今日复习卡', action: 'start-review' },
      { title: '新增任务', meta: '排进今天', action: 'add-task' },
      { title: '语文必背', meta: '篇目与背诵', action: 'open-recite' },
      { title: '管理快捷', meta: '固定到总览', action: 'manage-pins' },
      { title: '新手引导', meta: '从整个架构开始，随时可跳过', action: 'open-onboarding' },
      { title: '当前板块引导', meta: '只看你现在所在的大板块', action: 'open-onboarding-current' },
      { title: '设置', meta: '主题、基底与显示', action: 'open-settings' }
    ];
  }

  function register(id, collect, opts) {
    if (!id || typeof collect !== 'function') return;
    for (var i = 0; i < providers.length; i++) if (providers[i].id === id) {
      providers[i].collect = collect;
      if (opts) providers[i].opts = opts;
      return;
    }
    providers.push({ id: id, collect: collect, order: opts && typeof opts.order === 'number' ? opts.order : 100 + (seq++), opts: opts || {} });
  }

  register('labs', function (ctx) {
    var items = [];
    if (ctx.lab) items = items.concat(labCardItems(ctx));
    if (ctx.subject) {
      items = items.concat(boundLabItems(ctx));
      items = items.concat(subjectLabItems(ctx));
    }
    if (!items.length) return null;
    return { title: ctx.lab ? '实验卡联动' : '实验室 · 当前相关', items: items, context: true };
  }, { order: 10 });

  register('context-tools', function (ctx) {
    var items = contextTools(ctx);
    if (!items.length) return null;
    return { title: '本页关联工具', items: items, context: true };
  }, { order: 20 });

  register('context-objects', function (ctx) {
    var items = contextObjectItems(ctx);
    if (!items.length) return null;
    return { title: '相关面板', items: items, context: true };
  }, { order: 30 });

  register('panels', function () {
    var items = panelItems();
    return items.length ? { title: '视图与入口', items: items } : null;
  }, { order: 40 });

  register('subjects', function () {
    var items = subjectItems();
    return items.length ? { title: '六科与逻辑与思维', items: items } : null;
  }, { order: 50 });

  register('tools', function () {
    var items = toolItems();
    return items.length ? { title: '巧传成范 · 工具', items: items } : null;
  }, { order: 60 });

  register('actions', function () {
    return { title: '学习与设置', items: actionItems() };
  }, { order: 70 });

  function itemKey(item) {
    if (!item) return '';
    if (item.action) return item.action + '|' + (item.id || item.title || '');
    return String(item.href || item.title || '');
  }

  function groupsFor(ctx) {
    var list = providers.slice().sort(function (a, b) { return a.order - b.order; });
    var groups = [];
    var seen = {};
    list.forEach(function (p) {
      var out = p.collect(ctx);
      if (!out) return;
      var items = Array.isArray(out) ? out : out.items;
      if (!items || !items.length) return;
      var unique = [];
      items.forEach(function (item) {
        if (!item) return;
        var key = itemKey(item);
        if (!key || seen[key]) return;
        seen[key] = true;
        unique.push(item);
      });
      if (!unique.length) return;
      var title = typeof out.title === 'function' ? out.title(ctx) : (out.title || p.id);
      groups.push({ id: p.id, title: title, items: unique, context: !!(out.context || (Array.isArray(out) ? false : out.context)) });
    });
    return groups;
  }

  function itemHtml(item) {
    var meta = item.meta ? '<span>' + esc(item.meta) + '</span>' : '';
    if (item.action) {
      var attrs = ' data-action="' + esc(item.action) + '"';
      if (item.id) attrs += ' data-id="' + esc(item.id) + '"';
      return '<button type="button" class="fn-item"' + attrs + ' data-fn-item><b>' + esc(item.title) + '</b>' + meta + '</button>';
    }
    var target = item.target ? ' target="' + esc(item.target) + '" rel="noopener"' : '';
    return '<a class="fn-item" href="' + esc(item.href || '#') + '"' + target + ' data-fn-item><b>' + esc(item.title) + '</b>' + meta + '</a>';
  }

  function collectHtml(ctx) {
    var groups = groupsFor(ctx);
    var groupsHtml = groups.map(function (g) {
      return '<section class="fn-group' + (g.context ? ' fn-group-ctx' : '') + '">' +
        '<h3>' + esc(g.title) + '</h3>' +
        '<div class="fn-grid' + (g.id === 'subjects' ? ' fn-grid-3' : '') + '">' +
        g.items.map(itemHtml).join('') +
        '</div></section>';
    }).join('');
    var total = groups.reduce(function (n, g) { return n + g.items.length; }, 0);
    if (!groupsHtml) groupsHtml = '<p class="footnote conn-empty">暂无可用连接。</p>';
    return '' +
      '<div class="kicker">连接 · 任意页面可用</div>' +
      '<h2>连接与全部功能</h2>' +
      '<p class="conn-now">当前：<b>' + esc(contextLabel(ctx)) + '</b></p>' +
      '<div class="fn-search-row"><div class="fn-search"><input id="fnSearch" type="search" placeholder="输入即筛工具、实验室、面板，↑↓ 选择，Enter 执行…" aria-label="筛查连接：上下键选择，回车执行" autocomplete="off"></div><span class="fn-count" id="fnCount" aria-live="polite">共 ' + total + ' 项</span></div>' +
      '<div class="fn-empty" id="fnEmpty" hidden><b>没有匹配的功能</b><span>换个词再试，或清空后按分组找。</span><button type="button" class="btn ghost small" id="fnClear">清空搜索</button></div>' +
      '<div class="fn-keys" aria-label="全局快捷键">快捷键：<kbd>Alt+L</kbd> 连接 · <kbd>Alt+F</kbd> 全部功能 · <kbd>Ctrl+K</kbd> / <kbd>/</kbd> 搜索 · <kbd>Alt+N</kbd> 下一步 · <kbd>Alt+H</kbd> 总览 · <kbd>Alt+Q</kbd> 助手 · <kbd>Alt+S</kbd> 侧栏 · <kbd>Alt+T</kbd> 顶栏 · <kbd>↑↓</kbd> 选择 · <kbd>Enter</kbd> 执行</div>' +
      '<div class="fn-groups">' + groupsHtml + '</div>';
  }

  function bindSearch() {
    var input = document.getElementById('fnSearch');
    if (!input) return;
    var items = Array.prototype.slice.call(document.querySelectorAll('#drawerPanel .fn-item'));
    var groups = Array.prototype.slice.call(document.querySelectorAll('#drawerPanel .fn-group'));
    var countEl = document.getElementById('fnCount');
    var emptyEl = document.getElementById('fnEmpty');
    var clearBtn = document.getElementById('fnClear');
    var total = items.length;
    var visible = function () { return items.filter(function (item) { return !item.classList.contains('is-filtered'); }); };
    var active = 0;
    var paint = function () {
      items.forEach(function (item) { item.classList.remove('is-active'); });
      var list = visible();
      if (!list.length) return;
      active = Math.max(0, Math.min(active, list.length - 1));
      list[active].classList.add('is-active');
    };
    var applyFilter = function (q) {
      items.forEach(function (item) {
        var text = (item.textContent || '').toLowerCase();
        item.classList.toggle('is-filtered', !!q && text.indexOf(q) === -1);
      });
      groups.forEach(function (group) {
        var any = Array.prototype.some.call(group.querySelectorAll('.fn-item'), function (item) {
          return !item.classList.contains('is-filtered');
        });
        group.classList.toggle('is-filtered', !any);
      });
      var shown = visible().length;
      if (countEl) countEl.textContent = q ? ('显示 ' + shown + ' / ' + total + ' 项') : ('共 ' + total + ' 项');
      if (emptyEl) emptyEl.hidden = !(q && shown === 0);
      active = 0;
      paint();
    };
    var reset = function () {
      input.value = '';
      applyFilter('');
      input.focus();
    };
    input.addEventListener('input', function () {
      applyFilter(String(input.value || '').trim().toLowerCase());
    });
    if (clearBtn) clearBtn.addEventListener('click', reset);
    input.addEventListener('keydown', function (ev) {
      var list = visible();
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (list.length) { active = (active + 1) % list.length; paint(); } return; }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); if (list.length) { active = (active - 1 + list.length) % list.length; paint(); } return; }
      if (ev.key === 'Enter') { ev.preventDefault(); var item = list[active] || list[0]; if (item) item.click(); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); if (typeof closeDrawer === 'function') closeDrawer(); }
    });
    applyFilter('');
  }

  function openPalette(opts) {
    if (typeof openDrawer !== 'function') return;
    var ctx = resolveContext(opts && opts.hash ? opts.hash : (typeof location !== 'undefined' ? location.hash : ''));
    openDrawer('<button type="button" class="close" data-action="close-drawer">关闭</button><div class="fn-catalog conn-palette">' + collectHtml(ctx) + '</div>');
    bindSearch();
    requestAnimationFrame(function () {
      var input = document.getElementById('fnSearch');
      if (!input) return;
      input.focus();
      input.select();
    });
  }

  function bindUi() {
    document.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target : null;
      if (!target) return;
      var anchor = target.closest('.fn-catalog a[href]');
      if (anchor && typeof closeDrawer === 'function') closeDrawer();
    });
    var btn = document.getElementById('connectBtn');
    if (btn) btn.addEventListener('click', function () { openPalette({ contextFirst: true }); });
    document.addEventListener('keydown', function (ev) {
      if (!ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (String(ev.key || '').toLowerCase() !== 'l') return;
      var t = ev.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
      if (document.querySelector('.wb-set.open, .drawer.show, .wbd-sheet:not([hidden])')) return;
      ev.preventDefault();
      openPalette({ contextFirst: true });
    });
  }

  if (typeof document !== 'undefined') bindUi();

  WB.connect = {
    register: register,
    resolve: resolveContext,
    context: resolveContext,
    groups: function (ctxOrHash) { return groupsFor(typeof ctxOrHash === 'string' ? resolveContext(ctxOrHash) : (ctxOrHash || resolveContext())); },
    label: contextLabel,
    open: openPalette
  };
})();