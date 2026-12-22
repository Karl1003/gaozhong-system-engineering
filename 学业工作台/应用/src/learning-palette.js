(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var CODES = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
  var cache = { at: 0, sections: null, types: null, questions: null };
  var baseSearchHits = typeof root.searchHits === 'function' ? root.searchHits.bind(root) : null;
  var baseRunSearchHit = typeof root.runSearchHit === 'function' ? root.runSearchHit.bind(root) : null;

  function qs() { return WB.LS && WB.LS.query ? WB.LS.query : null; }
  function nameOf(code) {
    try { return (root.SUBJECT_CODE && root.SUBJECT_CODE[code]) || (typeof SUBJECT_CODE !== 'undefined' && SUBJECT_CODE[code]) || code; } catch (e) { return code; }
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
    cache = { at: now, sections: sections, types: types, questions: questions };
    return cache;
  }
  function ensureShards() {
    try {
      if (!WB.practiceBank || !WB.practiceBank.ensureLearningIndex) return;
      CODES.forEach(function (code) {
        if (root.WB_LEARNING_SHARDS && root.WB_LEARNING_SHARDS[code]) return;
        if (code === 'YW' || code === 'YY') return;
        WB.practiceBank.ensureLearningIndex(document, code).then(function () { cache.at = 0; refreshIfOpen(); });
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
          type: '节', title: secLabel(s), meta: s.subjectName + ' · ' + (s.state || '未学') + ' · Enter 开始/继续',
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
          type: '题型', title: t.name, meta: t.secTitle + ' · ' + t.count + ' 题 · Enter 跟课练', run: function () {
            root.WB.practiceIntent = { mode: 'follow', secId: t.secId, typeId: t.id };
            if (typeof navigate === 'function') navigate('practice');
          }
        });
      });
      var qHits = idx.questions.map(function (it) { return { it: it, score: score(it.id, it.id, q) }; }).filter(function (x) { return x.score < 99; }).sort(function (a, b) { return a.score - b.score; }).slice(0, 2);
      qHits.forEach(function (x) {
        var it = x.it;
        list.push({
          type: '题号', title: it.id, meta: it.secTitle + (it.typeName ? ' · ' + it.typeName : '') + ' · Enter 单题练习', run: function () {
            root.WB.practiceIntent = { mode: 'review', ids: [it.id], title: '单题练习', paper: false, subject: it.subjectCode || '' };
            if (typeof navigate === 'function') navigate('practice');
          }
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
  function allHits(q) {
    var qq = String(q || '').trim();
    if (!qq) return defaultActions();
    var mine = learningHits(qq);
    var base = [];
    try { base = baseSearchHits ? baseSearchHits(qq) : []; } catch (e) { base = []; }
    base.forEach(function (x, i) { x._baseIndex = i; });
    var merged = mine.concat(base);
    var seen = {}; var out = [];
    merged.forEach(function (x) {
      var key = (x.type || '') + '|' + (x.title || '');
      if (seen[key]) return;
      seen[key] = true;
      x._allBase = base;
      out.push(x);
    });
    return out.slice(0, 10);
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
    var hits = allHits(qq);
    if (typeof state !== 'undefined' && state) {
      state.searchHits = hits;
      if (state.searchIndex >= hits.length) state.searchIndex = hits.length - 1;
      if (qq && state.searchIndex < 0) state.searchIndex = 0;
    }
    if (!hits.length) {
      pop.innerHTML = '<div class="hit"><span class="type">空</span><b>没有命中内容或学习动作</b><span class="meta">换关键词，或清空看默认动作</span></div>';
      pop.classList.add('show');
      return;
    }
    var selIdx = (typeof state !== 'undefined' && state) ? state.searchIndex : -1;
    pop.innerHTML = '<div class="palette-head">' + (qq ? '搜索 · 节 / 题型 / 题号 / 卡片 / 动作' : '学习动作 · Enter 开始 / 继续') + '</div>' + hits.map(function (x, i) {
      return '<div class="hit ' + (i === selIdx ? 'sel' : '') + '" data-hit="' + i + '"><span class="type">' + esc(x.type || '') + '</span><b>' + esc(x.title || '') + '</b><span class="meta">' + esc(x.meta || '') + '</span></div>';
    }).join('');
    pop.classList.add('show');
    pop.querySelectorAll('[data-hit]').forEach(function (el) { el.onclick = function () { runHit(Number(el.dataset.hit)); }; });
  }
  function runHit(i) {
    var x = null;
    try { x = state.searchHits[i]; } catch (e) {}
    if (!x) return;
    if (typeof x._baseIndex === 'number') {
      var base = x._allBase || [];
      try {
        var keepHits = state.searchHits;
        state.searchHits = base;
        if (baseRunSearchHit) baseRunSearchHit(x._baseIndex);
        state.searchHits = keepHits;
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
  WB.palette = { defaultActions: defaultActions, learningHits: learningHits, allHits: allHits, buildIndex: buildIndex, render: render, runHit: runHit };
  install();
})(typeof window !== 'undefined' ? window : globalThis);