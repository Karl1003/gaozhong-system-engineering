(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var CODES = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
  var SUBJ_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };
  var VIEW_NAME = { today: '今日', progress: '学情', methods: '方法', practice: '真实题库', periodic: '元素周期表', knowledge: '解行相应', figures: '配图库', topic: '专题', board: '板块', toolbox: '巧传成范', labkit: '实验目录与交互台', lab: '实验卡', build: '法依程式', status: '状态', map: '逻辑地图', lesson: '课次', subject: '学科页', subview: '本科视图' };
  var cache = { at: 0, sections: null, types: null, questions: null };
  var baseSearchHits = typeof root.searchHits === 'function' ? root.searchHits.bind(root) : null;
  var baseRunSearchHit = typeof root.runSearchHit === 'function' ? root.runSearchHit.bind(root) : null;

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function qs() { return WB.LS && WB.LS.query ? WB.LS.query : null; }
  function nameOf(code) {
    try { return (root.SUBJECT_CODE && root.SUBJECT_CODE[code]) || (typeof SUBJECT_CODE !== 'undefined' && SUBJECT_CODE[code]) || SUBJ_NAME[code] || code; } catch (e) { return SUBJ_NAME[code] || code; }
  }
  function inputEl() { return typeof document !== 'undefined' ? document.getElementById('globalSearch') : null; }
  function popEl() { return typeof document !== 'undefined' ? document.getElementById('searchPop') : null; }
  function closeSearch() {
    try {
      var input = inputEl(); var pop = popEl();
      if (input) { input.value = ''; }
      if (typeof state !== 'undefined' && state) { state.q = ''; state.searchHits = []; state.searchIndex = -1; state.__paletteKeep = false; }
      if (pop) { pop.classList.remove('show'); pop.innerHTML = ''; }
    } catch (e) {}
  }
  function secLabel(s) {
    var no = String(s.no || ''); var t = String(s.title || s.id || '');
    return (no && t.indexOf(no) !== 0) ? (no + ' ' + t).trim() : t.trim();
  }
  function hashRaw() {
    try { return String(root.location && root.location.hash || ''); } catch (e) { return ''; }
  }
  function hashPath() { return hashRaw().replace(/^#\/?/, '').split('?')[0]; }
  function routeNow() {
    try { return (WB.router && typeof WB.router.resolve === 'function') ? (WB.router.resolve(hashRaw()) || {}) : {}; } catch (e) { return {}; }
  }
  function panelContext() {
    var route = routeNow(); var path = hashPath(); var code = '';
    if (route.subject) code = route.subject;
    else if (route.code) code = route.code;
    if (!code) {
      var m = path.match(/^(?:subject|board|lab|labkit|figures|map)\/(WL|HX|SW|SX|YW|YY)/);
      if (m) code = m[1];
    }
    if (!code && /^subject\/(WL|HX|SW|SX|YW|YY)/.test(path)) code = path.split('/')[1];
    if (!code && /^board\/(WL|HX|SW|SX|YW|YY)-/.test(path)) code = path.split('/')[1].slice(0, 2);
    if (!code && /^labkit?\/(WL|HX|SW)-/.test(path)) code = path.split('/')[1].slice(0, 2);
    var title = '';
    try { title = String((document.getElementById('crumbTitle') || {}).textContent || '').trim(); } catch (e) {}
    if (!title) title = VIEW_NAME[route.view] || '当前页';
    var subj = code ? nameOf(code) : '';
    return { view: route.view || '', path: path, code: code, subjectName: subj, labId: route.lab || '', boardId: route.board || '', cardId: route.card || '', title: title, label: title + (subj && title.indexOf(subj) < 0 ? ' · ' + subj : '') };
  }
  function mapSections(code, limit) {
    var out = [];
    try {
      var subs = (root.WB_MAP && root.WB_MAP.subjects) || [];
      var subj = subs.filter(function (s) { return s.code === code; })[0];
      (subj && subj.chapters || []).forEach(function (ch) {
        (ch.sections || []).forEach(function (sec) {
          if (out.length < (limit || 4) && (sec.title || sec.name)) out.push(String(sec.title || sec.name).replace(/^\d+(\.\d+)*\s*/, '').trim());
        });
      });
    } catch (e) {}
    return out.filter(Boolean);
  }
  function panelSuggestions(ctx) {
    var c = ctx || panelContext();
    var list = []; var seen = {};
    function add() {
      for (var i = 0; i < arguments.length; i++) {
        var s = String(arguments[i] || '').trim();
        if (!s || seen[s] || list.length >= 6) continue;
        seen[s] = 1; list.push(s);
      }
    }
    var code = c.code; var subj = c.subjectName;
    if (c.view === 'today' || !c.view) add('今日任务', '学习速记', '错题回炉', '背 1 段', '下一步');
    if (c.view === 'lab' || c.view === 'labkit') {
      var cat = (root.WB_LABS && root.WB_LABS.catalog) || [];
      var cur = c.labId ? cat.filter(function (x) { return x.id === c.labId; })[0] : null;
      if (!cur && c.view === 'lab' && c.labId) cur = ((root.WB_LABS && root.WB_LABS.labs) || []).filter(function (x) { return x.id === c.labId; })[0];
      if (cur) { add(cur.title, (SUBJ_NAME[cur.s] || subj) + ' 实验卡', c.labId + ' 分步演示'); }
      else { add(subj ? subj + ' 实验' : '实验目录', '全真实验室', '分步演示', '化学 滴定', '生物 显微镜'); }
      if (subj && !cur) add(subj + ' 实验卡');
    }
    if (c.view === 'practice') add('错题回炉', subj ? subj + ' 选择题' : '单题练习', '物理 选择题', '数学 导数');
    if (c.view === 'progress') add('错题回炉', '今日任务', subj ? subj + ' 选择题' : '学情');
    if (c.view === 'methods') {
      try { ((root.DATA && root.DATA.methods && root.DATA.methods.methods) || []).slice(0, 3).forEach(function (m) { add(m.title); }); } catch (e) {}
      add('想全', '拆清', '验收');
    }
    if (c.view === 'knowledge') {
      try { ((root.DATA && root.DATA.boards && root.DATA.boards.boards) || []).slice(0, 3).forEach(function (b) { add(b.title); }); } catch (e) {}
      if (subj) add(subj + ' 概念');
    }
    if (c.view === 'toolbox') {
      try { ((root.DATA && root.DATA.tools && root.DATA.tools.tools) || []).slice(0, 3).forEach(function (t) { add(t.title); }); } catch (e) {}
    }
    if (c.view === 'figures') {
      try {
        var figs = root.WB_FIGURES || {};
        Object.keys(figs).forEach(function (k) {
          if (list.length >= 4) return;
          if (!code || k.indexOf(code) === 0) add(figs[k].title);
        });
      } catch (e) {}
    }
    if (c.view === 'build') {
      try { ((root.DATA && root.DATA.tables && root.DATA.tables.tables) || []).slice(0, 3).forEach(function (t) { add(t.title); }); } catch (e) {}
    }
    if (c.view === 'periodic') add('铁 元素', '钠 反应', '氯 元素');
    if (c.view === 'map') {
      if (code) mapSections(code, 4).slice(0, 4).forEach(function (t) { add(t); });
      else add('物理', '化学', '生物', '数学');
    }
    if (subj && c.view !== 'today' && c.view !== 'lab' && c.view !== 'labkit') {
      mapSections(code, 2).forEach(function (t) { add(t); });
      add(subj + ' 实验');
    }
    if (list.length < 3) add('今日任务', '错题回炉', '物理 实验');
    return list.slice(0, 6);
  }
  function buildIndex(force) {
    var now = Date.now();
    if (!force && cache.sections && now - cache.at < 15000) return cache;
    var q = qs();
    var sections = [];
    if (q) {
      CODES.forEach(function (code) {
        var st = null;
        try { st = q.subjectState(code, {}); } catch (e) { st = null; }
        if (!st) return;
        (st.sections || []).forEach(function (s) { sections.push({ id: s.id, no: s.no || '', title: s.title || s.id, subjectCode: code, subjectName: st.name || nameOf(code), state: s.state || '', ci: s.ci, si: s.si }); });
      });
    }
    var types = []; var questions = [];
    var shards = root.WB_LEARNING_SHARDS || {};
    Object.keys(shards).forEach(function (code) {
      var sh = shards[code] || {};
      var secs = sh.sections || {};
      Object.keys(secs).forEach(function (sid) {
        (secs[sid].types || []).forEach(function (t) {
          types.push({ id: t.id, name: t.name, secId: sid, secTitle: secs[sid].title || sid, subjectCode: code, count: (t.questionIds || []).length });
        });
      });
      (sh.questions || []).forEach(function (qq) {
        var sec = secs[qq.secId] || {};
        var ty = (sec.types || []).find(function (x) { return x.id === qq.typeId; }) || {};
        questions.push({ id: qq.id, secId: qq.secId || '', secTitle: sec.title || qq.secId || '', typeId: qq.typeId || '', typeName: ty.name || '', subjectCode: code, source: qq.source || '', level: qq.level || '' });
      });
    });
    var subviews = [];
    try {
      var defs = typeof SUBVIEW_DEFS !== 'undefined' ? SUBVIEW_DEFS : null;
      var bySub = typeof SUBVIEW_BY_SUBJECT !== 'undefined' ? SUBVIEW_BY_SUBJECT : null;
      if (defs && bySub) {
        Object.keys(bySub).forEach(function (code) {
          (bySub[code] || []).forEach(function (id) {
            var d = defs[id];
            if (!d) return;
            subviews.push({ id: id, code: code, name: d.name, note: d.note || '', hash: '#subject/' + code + '/' + id });
          });
        });
      }
    } catch (e) {}
    cache = { at: now, sections: sections, types: types, questions: questions, subviews: subviews };
    return cache;
  }
  function ensureShards() {
    try {
      if (!WB.practiceBank || !WB.practiceBank.ensureLearningIndex) return;
      CODES.forEach(function (code) {
        if (root.WB_LEARNING_SHARDS && root.WB_LEARNING_SHARDS[code]) return;
        if (code === 'YW' || code === 'YY') return;
        WB.practiceBank.ensureLearningIndex(document, code).then(function () { cache.at = 0; refreshIfOpen(); }).catch(function () { /* 分片加载失败保留已索引内容，不打断搜索 */ });
      });
    } catch (e) {}
  }
  function score(text, id, q) {
    var t = String(text || '').toLowerCase(); var i = String(id || '').toLowerCase(); var s = String(q || '').toLowerCase();
    if (!s) return 99;
    if (t === s || i === s) return 0;
    if (t.indexOf(s) === 0 || i.indexOf(s) === 0) return 1;
    if (t.indexOf(s) >= 0) return 2;
    if (i.indexOf(s) >= 0) return 3;
    return 99;
  }
  function currentSection() {
    var q = qs(); if (!q) return null;
    var code = 'SX';
    try {
      var prefs = WB.LS.store && WB.LS.store().readPrefs ? WB.LS.store().readPrefs() : {};
      code = prefs.progressSubject || (WB.learningState && WB.learningState.lastSubject && WB.learningState.lastSubject()) || code;
    } catch (e) {}
    var st = q.subjectState(code, {});
    if ((!st || !st.current) && code !== 'SX') { try { st = q.subjectState('SX', {}); } catch (e) {} }
    return st && st.current ? st.current : null;
  }
  function runAction(action, data) {
    if (typeof handleAction === 'function') handleAction({ dataset: Object.assign({ action: action }, data || {}) });
  }
  function openPrep(secId, from) {
    if (typeof openPrepDrawer === 'function') openPrepDrawer(secId, from || 'palette');
    else runAction('prep-open', { sec: secId, from: from || 'palette' });
  }
  function openCurrentSection() {
    var cur = currentSection();
    if (!cur || !cur.id) return;
    runAction('open-kn-sec', { code: cur.subjectCode || 'SX', ci: cur.ci || 0, si: cur.si || 0 });
  }
  function startSection(secId, stateText) {
    runAction('ls-start-sec', { sec: secId, mode: stateText === '未学' ? 'preview' : 'lesson' });
  }
  function defaultActions() {
    var list = [];
    var pick = typeof nextBestPick === 'function' ? nextBestPick() : null;
    list.push({
      type: '学习', title: '开始 / 继续', meta: (pick && pick.label ? pick.label + ' · ' : '') + '默认第一项 · Enter 直接开始下一件',
      run: function () { if (typeof runNextBest === 'function') runNextBest(); }
    });
    if (pick && pick.canSwap) {
      list.push({
        type: '学习', title: '换一个下一步', meta: (pick.label || '') + ' · 换成另一条可执行建议',
        run: function () { if (WB && WB.nextBest && typeof WB.nextBest.cycle === 'function') WB.nextBest.cycle(); }
      });
    }
    if (pick && pick.kind === 'ls') {
      list.push({
        type: '学习', title: '今天先不做这条建议', meta: (pick.label || '') + ' · 今天不再优先推荐，可撤销',
        run: function () { if (WB && WB.nextBest && typeof WB.nextBest.dismiss === 'function') WB.nextBest.dismiss(); }
      });
    }
    var cur = currentSection();
    if (cur && cur.id) {
      list.push({ type: '动作', title: '翻到当前节：' + secLabel(cur), meta: (cur.subjectName || '') + ' · 回到正在学的节', run: openCurrentSection });
      list.push({ type: '动作', title: '备课包：' + secLabel(cur), meta: '七段素材包 · 可复制 / 导出 / 打印', run: function () { openPrep(cur.id, 'palette'); } });
    }
    var active = null;
    try { active = WB.LS && WB.LS.query ? WB.LS.query.current() : null; } catch (e) {}
    if (active) list.push({ type: '动作', title: '继续上次块：' + (active.title || ''), meta: '恢复进行中的学习块（刷新/重开后仍可继续）', run: function () { runAction('ls-quick', { kind: 'resume' }); } });
    list.push({ type: '动作', title: '错题回炉', meta: '先处理错得最多 / 最近错的题', run: function () { runAction('ls-quick', { kind: 'error' }); } });
    list.push({ type: '动作', title: '背 1 段', meta: '必背篇目背诵，写背诵证据', run: function () { runAction('ls-quick', { kind: 'recite' }); } });
    CODES.forEach(function (code) {
      list.push({ type: '学科', title: '切学科：' + nameOf(code), meta: '打开' + nameOf(code) + '学科页', run: function () { openSubject(code); } });
    });
    list.push({ type: '动作', title: '学情与指标报告', meta: '六科看板 / 备考模式 / 本机指标', run: function () { if (typeof navigate === 'function') navigate('progress'); } });
    return list;
  }
  function learningHits(q) {
    var list = [];
    if (!q) return defaultActions();
    try {
      var idx = buildIndex(false);
      var sHits = idx.sections.map(function (s) { return { s: s, score: score(secLabel(s), s.id, q) }; }).filter(function (x) { return x.score < 99; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 4);
      sHits.forEach(function (x) {
        var s = x.s;
        list.push({
          type: '节', title: secLabel(s), meta: s.subjectName + ' · ' + (s.state || '未学') + ' · Enter 开始/继续', subjectCode: s.subjectCode,
          run: function () { startSection(s.id, s.state); }
        });
      });
      sHits.slice(0, 2).forEach(function (x) {
        var s = x.s;
        list.push({ type: '动作', title: '备课包：' + secLabel(s), meta: s.subjectName + ' · 导出/打印七段素材包', run: function () { openPrep(s.id, 'palette'); } });
      });
      var typeHits = idx.types.filter(function (t) { return t.count > 0; }).map(function (t) { return { t: t, score: score(t.name + ' ' + t.secTitle, t.id, q) }; }).filter(function (x) { return x.score < 99; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 2);
      typeHits.forEach(function (x) {
        var t = x.t;
        list.push({
          type: '题型', title: t.name, meta: t.secTitle + ' · ' + t.count + ' 题 · Enter 跟课练', subjectCode: t.subjectCode, run: function () {
            root.WB.practiceIntent = { mode: 'follow', secId: t.secId, typeId: t.id };
            if (typeof navigate === 'function') navigate('practice');
          }
        });
      });
      var qHits = idx.questions.map(function (it) { return { it: it, score: score(it.id, it.id, q) }; }).filter(function (x) { return x.score < 99; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 2);
      qHits.forEach(function (x) {
        var it = x.it;
        list.push({
          type: '题号', title: it.id, meta: it.secTitle + (it.typeName ? ' · ' + it.typeName : '') + ' · Enter 单题练习', subjectCode: it.subjectCode, run: function () {
            root.WB.practiceIntent = { mode: 'review', ids: [it.id], title: '单题练习', paper: false, subject: it.subjectCode || '' };
            if (typeof navigate === 'function') navigate('practice');
          }
        });
      });
      var clean = String(q || '').replace(/(的功能|的作用|怎么学|怎么理解|怎么用|是什么|是啥|怎么样|的|一下|帮我|请)/g, '').trim();
      var sQuery = clean && clean !== q ? clean : q;
      var svHits = (idx.subviews || []).map(function (v) {
        return { v: v, score: score(v.name + ' ' + v.note + ' ' + nameOf(v.code), v.id, sQuery) };
      }).filter(function (x) { return x.score < 99; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 3);
      svHits.forEach(function (x) {
        var v = x.v;
        list.push({
          type: '本科视图', title: v.name + ' · ' + nameOf(v.code),
          meta: (sQuery !== q ? '按「' + sQuery + '」降级 · ' : '') + v.hash + ' · Enter 打开',
          run: function () { root.location.hash = v.hash; }
        });
      });
      String(q || '').split(/\s+/).forEach(function (kw) {
        var k = kw.trim().toLowerCase();
        if (!k) return;
        defaultActions().forEach(function (a) {
          if (list.length >= 10) return;
          var hay = (a.title + ' ' + a.meta).toLowerCase();
          if (hay.indexOf(k) >= 0 && !list.some(function (x) { return x.title === a.title; })) list.push(a);
        });
      });
    } catch (e) {}
    return list;
  }
  function labHits(q) {
    var sq = String(q || '').trim().toLowerCase();
    if (!sq) return [];
    var cat = (root.WB_LABS && root.WB_LABS.catalog) || [];
    var tokens = sq.split(/\s+/).filter(Boolean);
    var scored = [];
    cat.forEach(function (it) {
      var title = String(it.title || '').toLowerCase(); var id = String(it.id || '').toLowerCase();
      var hay = String([it.title, it.id, it.ch, it.book, it.type, it.hay].join(' ')).toLowerCase();
      var s = 20;
      if (title === sq || id === sq) s = 0;
      else if (title.indexOf(sq) === 0 || id.indexOf(sq) === 0) s = 1;
      else if (title.indexOf(sq) >= 0 || id.indexOf(sq) >= 0) s = 2;
      else {
        var ok = tokens.length > 0;
        tokens.forEach(function (tk) { if (hay.indexOf(tk) < 0) ok = false; });
        if (ok) s = 3; else return;
        if (tokens.some(function (tk) { return title.indexOf(tk) >= 0; })) s = 2;
      }
      scored.push({ it: it, s: s });
    });
    scored.sort(function (a, b) { return a.s - b.s || String(a.it.title).localeCompare(String(b.it.title), 'zh-Hans-CN'); });
    return scored.slice(0, 4).map(function (x) {
      var it = x.it;
      return {
        type: '实验', title: it.title || it.id, labId: it.id, subjectCode: it.s, subjectName: SUBJ_NAME[it.s] || '',
        meta: [SUBJ_NAME[it.s] || '实验', it.ch || it.book || '', it.kind === 'catalog' ? '实验卡直达' : '交互演示直达'].filter(Boolean).join(' · '),
        run: function () { closeSearch(); root.location.hash = '#labkit/' + encodeURIComponent(it.id); }
      };
    });
  }
  function biasOf(x, ctx) {
    var b = 0;
    var hay = String([x.title, x.meta, x.type, x.id, x.boardId, x.cardId].join(' '));
    if (ctx.labId && hay.indexOf(ctx.labId) >= 0) b += 8;
    if (x.type === '实验' && (ctx.view === 'lab' || ctx.view === 'labkit')) b += 6;
    if (ctx.code) {
      var sn = ctx.subjectName || nameOf(ctx.code);
      if (x.subjectCode === ctx.code) b += 4;
      if (sn && hay.indexOf(sn) >= 0) b += 3;
    }
    if (ctx.title && ctx.title.length > 1 && x.title && String(x.title).indexOf(ctx.title) >= 0) b += 3;
    if (ctx.boardId && hay.indexOf(ctx.boardId) >= 0) b += 3;
    if (ctx.cardId && hay.indexOf(ctx.cardId) >= 0) b += 3;
    return b;
  }
  function allHits(q) {
    var qq = String(q || '').trim();
    if (!qq) return defaultActions();
    var mine = learningHits(qq);
    var base = [];
    try { base = baseSearchHits ? baseSearchHits(qq) : []; } catch (e) { base = []; }
    if (!mine.length && !base.length) {
      var short = qq.replace(/(的功能|的作用|怎么学|怎么理解|怎么用|是什么|是啥|怎么样|的|一下|帮我|请)/g, '').trim();
      if (short && short !== qq) {
        mine = learningHits(short);
        try { base = baseSearchHits ? baseSearchHits(short) : []; } catch (e) { base = []; }
        base.forEach(function (x) { x._fallbackFrom = short; });
      }
    }
    base.forEach(function (x, i) { x._baseIndex = i; });
    var merged = mine.concat(labHits(qq), base);
    var seen = {}; var out = [];
    merged.forEach(function (x) {
      var key = (x.type || '') + '|' + (x.title || '');
      if (seen[key]) return;
      seen[key] = true;
      out.push(x);
    });
    var ctx = panelContext();
    out = out.map(function (x, i) { return { x: x, i: i, b: biasOf(x, ctx) }; })
      .sort(function (a, b) { return b.b - a.b || a.i - b.i; })
      .map(function (o) { return o.x; });
    out.forEach(function (x) { if (x._baseIndex != null) x._allBase = base; });
    return out.slice(0, 12);
  }
  function setQuery(s) {
    var input = inputEl(); if (!input) return;
    var v = String(s || '');
    input.value = v;
    try { if (typeof state !== 'undefined' && state) { state.q = v; state.searchIndex = -1; state.__paletteKeep = true; } } catch (e) {}
    render(v);
    input.focus();
    try { input.setSelectionRange(v.length, v.length); } catch (e) {}
  }
  function takeFromSearch(q) {
    closeSearch();
    var ex = WB.exportUi;
    if (!ex) return;
    try {
      if (q && typeof ex.findModule === 'function' && ex.findModule(q) && typeof ex.takeModule === 'function') { ex.takeModule(q); return; }
      if (typeof ex.openParts === 'function') ex.openParts(q || '');
    } catch (e) {}
  }
  function askFromSearch(q) {
    closeSearch();
    var A = root.WBAssist;
    if (!A) return;
    try {
      if (typeof A.askOpen === 'function') { A.askOpen(q || ''); return; }
      if (typeof A.open === 'function') A.open(true);
      if (q && typeof A.ask === 'function') A.ask(q);
    } catch (e) {}
  }
  function quickRow(qq) {
    var shortQ = qq && qq.length > 10 ? qq.slice(0, 10) + '…' : qq;
    var label = shortQ ? '「' + shortQ + '」' : '';
    return '<div class="palette-quick">' +
      '<button type="button" class="pal-btn" data-pal-take>⤓ ' + (qq ? '取用' + label : '打开取用器') + '</button>' +
      '<button type="button" class="pal-btn pal-btn--ask" data-pal-ask>◉ ' + (qq ? '问一问' + label : '打开问一问') + '</button>' +
      '</div>';
  }
  function render(q) {
    var pop = popEl(); var input = inputEl();
    if (!pop) return;
    var raw = String(q == null ? '' : q);
    var qq = raw.trim();
    var keep = false;
    try { keep = !!(typeof state !== 'undefined' && state && state.__paletteKeep); } catch (e) {}
    if (!qq && !keep) {
      pop.classList.remove('show'); pop.innerHTML = '';
      if (typeof state !== 'undefined' && state) { state.searchHits = []; state.searchIndex = -1; }
      return;
    }
    var ctx = panelContext();
    var sugs = panelSuggestions(ctx);
    var hits = allHits(qq);
    if (typeof state !== 'undefined' && state) {
      state.searchHits = hits;
      if (state.searchIndex >= hits.length) state.searchIndex = hits.length - 1;
      if (qq && state.searchIndex < 0) state.searchIndex = 0;
    }
    var head = '<div class="palette-head">' + (qq ? '搜索' : '猜你想搜') + ' · 当前：' + escHtml(ctx.label) + '</div>' +
      (sugs.length ? '<div class="palette-sug" aria-label="根据当前面板猜你想搜">' + sugs.map(function (s) {
        return '<button type="button" class="palette-chip' + (s === qq ? ' on' : '') + '" data-sug="' + escHtml(s) + '">' + escHtml(s) + '</button>';
      }).join('') + '</div>' : '');
    if (!hits.length) {
      pop.innerHTML = head + '<div class="hit"><span class="type">空</span><b>没有命中内容或学习动作</b><span class="meta">点上面的猜测，或把问题交给问一问</span></div>' + quickRow(qq);
      pop.classList.add('show');
      bindPop(qq);
      return;
    }
    var selIdx = (typeof state !== 'undefined' && state) ? state.searchIndex : -1;
    pop.innerHTML = head + hits.map(function (x, i) {
      return '<div class="hit ' + (i === selIdx ? 'sel' : '') + '" data-hit="' + i + '"><span class="type">' + escHtml(x.type || '') + '</span><b>' + escHtml(x.title || '') + '</b><span class="meta">' + escHtml(x.meta || '') + '</span></div>';
    }).join('') + quickRow(qq);
    pop.classList.add('show');
    bindPop(qq);
  }
  function bindPop(qq) {
    var pop = popEl(); if (!pop) return;
    pop.querySelectorAll('[data-sug]').forEach(function (el) { el.onclick = function () { setQuery(el.getAttribute('data-sug')); }; });
    pop.querySelectorAll('[data-hit]').forEach(function (el) { el.onclick = function () { runHit(Number(el.dataset.hit)); }; });
    var take = pop.querySelector('[data-pal-take]');
    if (take) take.onclick = function () { takeFromSearch(qq); };
    var ask = pop.querySelector('[data-pal-ask]');
    if (ask) ask.onclick = function () { askFromSearch(qq); };
  }
  function runHit(i) {
    var x = null;
    try { x = state.searchHits[i]; } catch (e) {}
    if (!x) return;
    if (typeof x._baseIndex === 'number') {
      var base = x._allBase || [];
      try {
        state.searchHits = base;
        if (baseRunSearchHit) baseRunSearchHit(x._baseIndex);
        state.searchHits = [];
      } catch (e) { if (baseRunSearchHit) baseRunSearchHit(x._baseIndex); }
      return;
    }
    closeSearch();
    if (typeof x.run === 'function') { x.run(); return; }
  }
  function refreshIfOpen() {
    var input = inputEl();
    if (!input) return;
    try { if (document.activeElement === input || (popEl() && popEl().classList.contains('show'))) render(input.value || ''); } catch (e) {}
  }
  function install() {
    if (typeof document === 'undefined' || !inputEl()) return;
    root.renderSearch = render;
    root.runSearchHit = runHit;
    root.searchHits = allHits;
    var input = inputEl();
    input.addEventListener('focus', function () {
      try { if (typeof state !== 'undefined' && state) state.__paletteKeep = true; } catch (e) {}
      ensureShards();
      if (!input.value.trim()) render('');
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { try { if (typeof state !== 'undefined' && state) state.__paletteKeep = false; } catch (err) {} }
    }, true);
    input.addEventListener('input', function () {
      try { if (typeof state !== 'undefined' && state && input.value.trim()) state.__paletteKeep = true; } catch (e) {}
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest || !e.target.closest('.search-wrap')) {
        try { if (typeof state !== 'undefined' && state) state.__paletteKeep = false; } catch (err) {}
      }
    });
    var obsTimer = setInterval(function () {
      try { if (root.WB && WB.LS && WB.LS.query && WB.LS.query.subjectState) { clearInterval(obsTimer); cache.at = 0; refreshIfOpen(); } } catch (e) {}
    }, 800);
  }
  WB.palette = { defaultActions: defaultActions, learningHits: learningHits, labHits: labHits, allHits: allHits, buildIndex: buildIndex, render: render, runHit: runHit, context: panelContext, suggestions: panelSuggestions };
  install();
})(typeof window !== 'undefined' ? window : globalThis);