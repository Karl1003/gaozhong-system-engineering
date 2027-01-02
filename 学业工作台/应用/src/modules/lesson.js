(function (WB) {
  'use strict';
  const manifest = { id: 'lesson', title: '学习会话', route: '#lesson', kind: 'view', styleSlot: 'K1', version: '1.0.0' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function findCard(ctx, id) { return ((ctx && ctx.data && ctx.data.cards) || []).find(function (c) { return c.id === id; }) || null; }
  const NODE_MARKS = [['seen', '见过'], ['fuzzy', '会一点'], ['known', '自评会了（待验证）'], ['stuck', '卡住']];
  const SUBJECT_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YY: '英语', YW: '语文' };
  var shardLoad = { code: '', status: 'idle', error: '' };
  var live = { root: null, ctx: null };
  function secCodeOf(secId) { return String(secId || '').slice(0, 2); }
  function qHasAnswer(q) {
    if (!q) return false;
    if (q.statusEvidence && q.statusEvidence.hasAnswer === true) return true;
    return q.status === 'needs-repair' && Array.isArray(q.statusDefects) && q.statusDefects.indexOf('missing-answer') < 0;
  }
  function qLookup(secId) {
    var code = secCodeOf(secId), shards = (window && window.WB_LEARNING_SHARDS) || {}, qById = {};
    ((shards[code] && shards[code].questions) || []).forEach(function (q) { if (q && q.id) qById[q.id] = q; });
    return qById;
  }
  function sectionFunnel(st, secId, totalQ) {
    var types = (st && st.types) || [], qById = qLookup(secId), seen = {}, indexed = 0, answers = 0;
    types.forEach(function (t) {
      var qids = Array.isArray(t.questionIds) ? t.questionIds : [];
      if (!qids.length) { indexed += Number(t.count) || 0; answers += Number(t.count) || 0; return; }
      qids.forEach(function (qid) { if (seen[qid]) return; seen[qid] = 1; indexed += 1; if (qHasAnswer(qById[qid])) answers += 1; });
    });
    answers = Math.max(answers, Number(totalQ) || 0);
    return { indexed: indexed, answers: indexed ? Math.min(answers, indexed) : answers, active: Number(totalQ) || 0 };
  }
  function typeFunnel(t, qById) {
    var qids = Array.isArray(t.questionIds) ? t.questionIds : [], active = Number(t.count) || 0;
    if (!qids.length) return { indexed: active, answers: active, active: active };
    var answers = 0;
    qids.forEach(function (qid) { if (qHasAnswer(qById[qid])) answers += 1; });
    answers = Math.max(answers, active);
    return { indexed: qids.length, answers: Math.min(answers, qids.length), active: active };
  }
  function shardReady(code) { var w = window; return !!(code && w.WB_LEARNING_SHARDS && w.WB_LEARNING_SHARDS[code]); }
  function shardMeta(code) { var w = window; return (w.WB_LEARNING_INDEX && w.WB_LEARNING_INDEX.subjects && w.WB_LEARNING_INDEX.subjects[code]) || null; }
  function refreshLesson() {
    if (live.root && live.ctx && live.root.isConnected && live.root.dataset.wbModule === manifest.id) {
      live.root.innerHTML = renderPage(live.ctx);
    }
  }
  function ensureShard(code) {
    if (!code) return 'ready';
    if (shardReady(code)) { if (shardLoad.code === code && shardLoad.status !== 'ready') shardLoad = { code: code, status: 'ready', error: '' }; return 'ready'; }
    if (shardLoad.code === code && (shardLoad.status === 'loading' || shardLoad.status === 'error')) return shardLoad.status;
    var meta = shardMeta(code);
    if (!meta || !meta.file) { shardLoad = { code: code, status: 'missing', error: '' }; return 'missing'; }
    if (!WB.practiceBank || !WB.practiceBank.ensureLearningIndex) { shardLoad = { code: code, status: 'error', error: '加载器尚未就绪' }; return 'error'; }
    shardLoad = { code: code, status: 'loading', error: '' };
    Promise.resolve().then(function () { return WB.practiceBank.ensureLearningIndex(document, code); }).then(function (shard) {
      if (!shard) throw new Error('分片未返回');
      shardLoad = { code: code, status: 'ready', error: '' };
      refreshLesson();
    }).catch(function (err) {
      shardLoad = { code: code, status: 'error', error: (err && err.message) || '网络或分片错误' };
      refreshLesson();
    });
    return 'loading';
  }
  function retryShard() {
    if (!shardLoad.code) return;
    shardLoad = { code: shardLoad.code, status: 'idle', error: '' };
    refreshLesson();
  }
  function gateFoot(btns, hasBlock) {
    var list = [];
    if (hasBlock) list.push('<button type="button" class="btn small" data-action="ls-finish" data-result="skipped">结束这块（不记完成）</button>');
    if (btns) list.push(btns);
    return '<div class="ls-link-row">' + list.join('') + '</div>';
  }
  function shardGate(secId, hasBlock) {
    var code = secCodeOf(secId);
    if (!code) return '';
    var state = ensureShard(code);
    if (state === 'ready') {
      var sel = WB.LearningSelectors;
      if (sel && sel.sectionSupport) {
        var ctx = sel.gather({});
        var sup = sel.sectionSupport(ctx, secId);
        if (sup && !sup.supported) {
          var rec = sel.sectionLookup(ctx).byId[secId] || {};
          var subName = SUBJECT_NAME[code] || code;
          if (sup.reason === 'subject') {
            return '<div class="card ls-empty"><span class="kicker">学习会话 · 按题型线</span><h2>' + esc(subName) + '不按教材节建学习块</h2><p class="ls-lead">' + esc(subName) + '的必背、模板和题型在学科目录里；在这里看课时拆解和节点即可，不要反复开教材节学习块。</p>' + gateFoot('<button type="button" class="btn small" data-action="open-subject" data-subject="' + esc(code) + '">去' + esc(subName) + '必背与模板</button><button type="button" class="btn ghost small" data-nav="practice">去题库自由练</button><button type="button" class="btn ghost small" data-nav="today">回总览</button>', hasBlock) + '</div>';
          }
          return '<div class="card ls-empty"><span class="kicker">学习会话 · 暂未接入索引</span><h2>这一节还没有可用的学习索引</h2><p class="ls-lead">' + esc(subName) + '目前只接入了部分节的题型与学习证据；这一节能看节点、卡片和实验，但不能按题型闭环。先按下面的拆解决定怎么学，不要硬开学习块。</p>' + gateFoot('<button type="button" class="btn small" data-action="open-kn-sec" data-code="' + esc(code) + '" data-ci="' + (rec.ci == null ? 0 : rec.ci) + '" data-si="' + (rec.si == null ? 0 : rec.si) + '">打开这一节卡片/板块</button><button type="button" class="btn ghost small" data-nav="practice">去题库自由练</button><button type="button" class="btn ghost small" data-nav="today">回总览</button>', hasBlock) + '</div>';
        }
      }
      return '';
    }
    var name = SUBJECT_NAME[code] || code;
    var lang = code === 'YW' || code === 'YY';
    if (state === 'missing') {
      if (lang) {
        return '<div class="card ls-empty"><span class="kicker">学习会话 · 按题型线</span><h2>' + esc(name) + '不按教材节走学习会话</h2><p class="ls-lead">' + esc(name) + '的学习走必背、模板与题型入口；教材节页面只用来定位和看节点，不记掌握，也不创建学习块。</p>' + gateFoot('<button type="button" class="btn small" data-action="open-subject" data-subject="' + esc(code) + '">去' + esc(name) + '必背与模板</button><button type="button" class="btn ghost small" data-nav="practice">去题库自由练</button><button type="button" class="btn ghost small" data-nav="today">回总览</button>', hasBlock) + '</div>';
      }
      return '<div class="card ls-empty"><span class="kicker">学习关系索引</span><h2>' + esc(name) + '的学习关系索引尚未接入</h2><p class="ls-lead">当前版本未接入这一学科的学习关系索引；这一节暂时显示不了题型与节点。可先看课时拆解，或回总览换一块。</p>' + gateFoot('<button type="button" class="btn ghost small" data-nav="practice">去题库自由练</button><button type="button" class="btn ghost small" data-nav="today">回总览</button>', hasBlock) + '</div>';
    }
    if (state === 'error') {
      return '<div class="card ls-empty"><span class="kicker">学习关系索引 · ' + esc(name) + '</span><h2>学习关系索引加载失败</h2><p class="ls-lead">没有拿到 ' + esc(name) + ' 的分片' + (shardLoad.error ? '（' + esc(shardLoad.error) + '）' : '') + '。可以检查网络后重试，或先用题库自由练。</p>' + gateFoot('<button type="button" class="btn small" data-ls-retry-shard="1">重新加载</button><button type="button" class="btn ghost small" data-nav="practice">去题库自由练</button><button type="button" class="btn ghost small" data-nav="today">回总览</button>', hasBlock) + '</div>';
    }
    return '<div class="card ls-empty" aria-busy="true"><span class="kicker">学习关系索引 · ' + esc(name) + '</span><h2>正在加载' + esc(name) + '的学习关系索引…</h2><p class="ls-lead">首屏只载数学索引；其他学科按需加载，加载完会自动显示这一节的题型与节点。</p>' + gateFoot('', hasBlock) + '</div>';
  }
  function roOf(secId) { return (WB.ReadingOnly && WB.ReadingOnly.of(secId)) || null; }
  function roSecOf(secId) {
    var ro = roOf(secId); if (!ro) return null;
    var sub = ((window.WB_MAP || {}).subjects || []).find(function (s) { return s.code === ro.code; }) || null;
    var ch = sub && sub.chapters ? sub.chapters[ro.ci] : null;
    return { ro: ro, subj: sub, chap: ch, sec: ch && ch.sections ? ch.sections[ro.si] : null };
  }
  function roResOf(secId) {
    var all = window.WB_RESOURCES || {}, out = [];
    Object.keys(all).forEach(function (k) { var r = all[k]; if (r && r.sectionId === secId) out.push(r); });
    return out;
  }
  function readingOnlyLessonHtml(secId) {
    var hit = roSecOf(secId); if (!hit || !hit.sec) return '';
    var ro = hit.ro, sec = hit.sec, RO = WB.ReadingOnly;
    var nodes = RO.nodes(sec), res = roResOf(secId);
    var nodesHtml = nodes.map(function (n) { return '<li><b>' + esc(n.label) + '</b>：' + esc(n.note) + '</li>'; }).join('');
    var resHtml = res.length ? '<div class="ls-ro-res"><span class="kicker">外部讲解</span>' + res.map(function (r) { return '<a class="btn ghost small" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.platform) + (r.duration ? ' · ' + esc(r.duration) : '') + '</a>'; }).join('') + '</div>' : '';
    return '<section class="page ls-page" data-lesson-reading="' + esc(secId) + '">' +
      '<div class="ls-top"><div><div class="kicker">学习会话 · 仅阅读</div><h1>' + esc(sec.title || secId) + ' ' + RO.badge(secId) + '</h1><p class="ls-sub">' + esc((hit.subj && hit.subj.name) || '') + ' · ' + esc((hit.chap && hit.chap.title) || '') + ' · ' + nodes.length + ' 个节点</p></div><div class="ls-top-acts"><button class="btn ghost small" data-nav="today">回总览</button></div></div>' +
      '<div class="card ls-empty"><h2>本节仅阅读：先读 ' + nodes.length + ' 个节点说明</h2><p class="ls-lead">' + esc(RO.NOTE) + '；不进入学习运行、不计过关。</p>' +
      '<ol class="ls-ro-list">' + nodesHtml + '</ol>' + resHtml +
      '<div class="ls-link-row"><button type="button" class="btn small" data-action="open-kn-sec" data-code="' + esc(ro.code) + '" data-ci="' + ro.ci + '" data-si="' + ro.si + '">打开解行相应这一节</button><a class="btn ghost small" href="#map/' + esc(ro.code) + '/' + (ro.ci + 1) + '/' + (ro.si + 1) + '">看逻辑地图</a><button class="btn ghost small" data-nav="today">回总览</button></div></div>' +
      (WB.SectionBrief ? WB.SectionBrief.html(secId, { inLesson: true }) : '') + '</section>';
  }
  function readingOnlyLegacyHtml(block, ro) {
    var hit = roSecOf(ro.id);
    var title = (hit && hit.sec && hit.sec.title) || block.title || ro.id;
    return '<section class="page ls-page" data-lesson-reading="' + esc(ro.id) + '" data-lesson-legacy="1">' +
      '<div class="ls-top"><div><div class="kicker">学习会话 · 仅阅读</div><h1>' + esc(title) + ' ' + WB.ReadingOnly.badge(ro.id) + '</h1><p class="ls-sub">这一节仅阅读，不进入学习运行；旧学习块请先结束（不记完成）。</p></div><div class="ls-top-acts"><button class="btn ghost small" data-nav="today">回总览</button></div></div>' +
      '<div class="card ls-empty"><h2>本节仅阅读：暂无挂节题</h2><p class="ls-lead">' + esc(WB.ReadingOnly.NOTE) + '。旧会话块不能继续按题型推进，请结束这块后改从解行相应读节点。</p>' +
      '<div class="ls-link-row"><button type="button" class="btn small" data-action="ls-finish" data-result="skipped">结束这块（不记完成）</button><button type="button" class="btn ghost small" data-action="open-kn-sec" data-code="' + esc(ro.code) + '" data-ci="' + ro.ci + '" data-si="' + ro.si + '">打开解行相应这一节</button><a class="btn ghost small" href="#map/' + esc(ro.code) + '/' + (ro.ci + 1) + '/' + (ro.si + 1) + '">看逻辑地图</a></div></div></section>';
  }
  function coldSecId() {
    var m = String((window.location && window.location.hash) || '').match(/^#lesson\/([A-Z]{2}-\d+-\d+)$/);
    return m ? m[1] : '';
  }
  function coldTitleOf(secId) {
    var pack = WB.LS && WB.LS.query && WB.LS.query.prepPack ? (WB.LS.query.prepPack(secId, {}) || {}) : {};
    return (pack.section && pack.section.title) || secId;
  }
  function coldLessonHtml(secId) {
    var roHtml = readingOnlyLessonHtml(secId);
    if (roHtml) return roHtml;
    var brief = WB.SectionBrief ? WB.SectionBrief.html(secId, { inLesson: true }) : '';
    var title = coldTitleOf(secId);
    var gate = shardGate(secId, false);
    if (gate) return '<section class="page ls-page" data-lesson-cold="' + esc(secId) + '"><div class="ls-top"><div><div class="kicker">学习会话 · 直达课节</div><h1>' + esc(title) + '</h1></div><div class="ls-top-acts"><button class="btn ghost small" data-nav="today">回总览</button></div></div>' + gate + brief + '</section>';
    var pack = WB.LS.query.prepPack(secId, {}) || {};
    var ss = WB.LS.query.sectionState(secId, {}) || {};
    return '<section class="page ls-page" data-lesson-cold="' + esc(secId) + '"><div class="ls-top"><div><div class="kicker">学习会话 · 直达课节</div><h1>' + esc(title) + '</h1><p class="ls-sub">' + esc((pack.subject && pack.subject.name) || '') + ' · ' + esc((pack.chapter && pack.chapter.title) || '') + ' · ' + (pack.nodes || []).length + ' 个节点 · ' + (ss.typeCount || 0) + ' 个题型</p></div><div class="ls-top-acts"><button class="btn ghost small" data-nav="today">回总览</button></div></div>' +
      '<div class="card ls-empty"><span class="kicker">这一节还没有进行中的学习</span><h2>' + esc(title) + '</h2><p class="ls-lead">索引已就绪：' + (ss.typeCount || 0) + ' 个题型、' + (pack.nodes || []).length + ' 个节点。先看下面的课时拆解，再决定开始这一节或先预习一遍。</p><div class="ls-link-row"><button type="button" class="btn small" data-action="ls-start-sec" data-sec="' + esc(secId) + '" data-mode="lesson">开始这一节</button><button type="button" class="btn ghost small" data-action="ls-start-sec" data-sec="' + esc(secId) + '" data-mode="preview">先预习一遍</button></div></div>' + brief + '</section>';
  }
  function boardOf(ctx, cardId) { var c = findCard(ctx, cardId); return c ? (c.bid || '') : ''; }
  function sectionHeader(block, ctx) {
    var refs = block.targetRefs || {};
    var secId = refs.secId;
    if (!secId) return '';
    var pack = WB.LS.query.prepPack(secId, {});
    var st = WB.LS.query.sectionState(secId, {});
    if (!pack || !pack.section) return '';
    var cards = (pack.cards || []).map(function (c) {
      return '<button type="button" class="ls-card-link" style="cursor:pointer;background:transparent;font:inherit" data-action="open-card" data-board="' + esc(boardOf(ctx, c.id)) + '" data-card="' + esc(c.id) + '">' + esc(c.title) + '</button>';
    }).join('');
    return '<div class="card ls-sec-head"><div><span class="kicker">' + esc((pack.subject && pack.subject.name) || '') + ' · ' + esc(pack.chapter && pack.chapter.title || '') + '</span><h2>' + esc(pack.section.title || secId) + '</h2>' +
      '<p class="footnote">' + ((pack.nodes || []).length) + ' 个节点' + (st && st.typeCount ? ' · 题型过关 ' + st.typePassed + '/' + st.typeCount : '') + ' · 状态 ' + esc(st ? st.label : '未学') + (pack.up && pack.up.length ? ' · 前置：' + esc(pack.up.join('、')) : '') + '</p></div>' +
      '<div class="ls-sec-acts"><button class="btn ghost small" data-action="prep-open" data-sec="' + esc(secId) + '" data-from="lesson">备课包</button><button class="btn ghost small" data-action="open-kn-sec" data-code="' + esc(refs.subject || '') + '" data-ci="' + (refs.ci == null ? 0 : refs.ci) + '" data-si="' + (refs.si == null ? 0 : refs.si) + '">打开这一节</button></div>' +
      (cards ? '<div class="ls-card-links"><span class="kicker">相关卡</span>' + cards + '</div>' : '') + '</div>';
  }
  function reciteTarget(block) {
    var refs = (block && block.targetRefs) || {};
    var code = (refs.subject === 'YY' || refs.subject === 'YW') ? refs.subject : 'YW';
    return { title: String(refs.title || ''), code: code };
  }
  function reciteOpenHtml(block, label) {
    var target = reciteTarget(block);
    var attrs = ' data-action="open-recite" data-code="' + esc(target.code) + '"' +
      (target.title ? ' data-title="' + esc(encodeURIComponent(target.title)) + '"' : '');
    return '<button class="btn small"' + attrs + '>' + esc(label || (target.title ? '打开《' + target.title + '》' : '打开必背')) + '</button>';
  }
  function renderOrient(block, ctx) {
    var refs = block.targetRefs || {};
    if (refs.secId) {
      var pack = WB.LS.query.prepPack(refs.secId, {});
      var focusType = refs.typeId ? (pack.types || []).filter(function (t) { return t.id === refs.typeId; })[0] : null;
      var stOrient = WB.LS.query.sectionState(refs.secId, {}) || {};
      var focusState = refs.typeId ? (stOrient.types || []).filter(function (t) { return t.id === refs.typeId; })[0] : null;
      var focusCan = !!(focusState && focusState.count > 0 && focusState.canPractice !== false);
      var brief = WB.SectionBrief ? WB.SectionBrief.html(refs.secId, { inLesson: true }) : '';
      var focusHtml = refs.typeId ? '<div class="ls-focus-box"><p class="footnote">备考重点：先练「' + esc(focusType ? focusType.name : '这一题型') + '」</p><div class="ls-link-row">' + (focusCan
          ? '<button type="button" class="btn small" data-action="ls-practice" data-type="' + esc(refs.typeId) + '">直接练：' + esc(focusType ? focusType.name : '这一题型') + ' →</button>'
          : '<button type="button" class="btn small" disabled aria-disabled="true">直接练：' + esc(focusType ? focusType.name : '这一题型') + '（可做 0 题）</button>') +
          '<button type="button" class="btn ghost small" data-action="ls-step" data-step="1">先过节点</button></div>' + (focusCan ? '' : '<p class="footnote">这个题型当前可做 0 题（索引题不等于可做题），不会进入空白练习；可先过节点或回题型列表。</p>') + '</div>' : '';
      return '<div class="ls-panel">' + (focusType ? '<h3>备考优先：先练「' + esc(focusType.name) + '」</h3>' : '') + sectionHeader(block, ctx) + brief + focusHtml +
        '<p class="footnote">只做一件事：知道这一节讲什么、连接哪一节；读完拆解再决定今天做到哪一步，不用现在就会。</p></div>';
    }
    if (block.kind === 'task' && refs.taskId) {
      var t = ((ctx && ctx.data && ctx.data.tasks) || []).find(function (x) { return x.id === refs.taskId; });
      var links = '';
      if (t) {
        if (refs.cardId) links += '<button class="btn ghost small" data-action="open-card" data-board="' + esc(boardOf(ctx, refs.cardId)) + '" data-card="' + esc(refs.cardId) + '">打开关联卡片</button>';
        if (refs.boardId) links += '<button class="btn ghost small" data-action="open-board" data-id="' + esc(refs.boardId) + '">打开关联板块</button>';
        if (refs.subject) links += '<button class="btn ghost small" data-action="open-subject" data-subject="' + esc(refs.subject) + '">看学科</button>';
      }
      return '<div class="ls-panel"><h3>' + esc(block.title) + '</h3><p class="ls-lead">' + esc((t && t.note) || block.reason || '把任务收口到看得见的产出。') + '</p>' + (links ? '<div class="ls-link-row">' + links + '</div>' : '') + '<p class="footnote">开始后进入专注；做完或只做一部分都能收口并留下证据。</p></div>';
    }
    if (block.kind === 'practice') {
      var errs2 = WB.LS.query.errorQueue({});
      return '<div class="ls-panel"><h3>回炉要打的位置</h3>' + (errs2.length ? '<div class="ls-err-list">' + errs2.slice(0, 8).map(function (x) { return '<div class="ls-err-row"><span class="pill rose">' + esc(x.tag || '错题') + '</span><b>' + esc(x.title) + '</b></div>'; }).join('') + '</div>' : '<p class="footnote">当前没有错题记录；可以先去题库自由练。</p>') + '<div class="ls-link-row"><button class="btn small" data-action="ls-practice-review">打开回炉队列</button><button class="btn ghost small" data-nav="practice">去题库</button></div></div>';
    }
    if (block.kind === 'recite') {
      var rt = reciteTarget(block);
      var rtTitle = rt.title ? '《' + rt.title + '》' : '一段必背';
      return '<div class="ls-panel"><h3>复习必背' + (rt.title ? '：' + esc(rt.title) : '') + '</h3><p class="ls-lead">打开' + esc(rtTitle) + '，读三遍再合上复述；背完点「已背」，系统会记下下次复习日期。</p><div class="ls-link-row">' + reciteOpenHtml(block, rt.title ? '打开' + rtTitle : '打开必背') + '</div></div>';
    }
    return '<div class="ls-panel"><h3>' + esc(block.title) + '</h3><p class="ls-lead">' + esc(block.reason || '按步骤往前走，最后收口。') + '</p></div>';
  }
  function renderNodes(block, ctx) {
    var st = WB.LS.query.sectionState(block.targetRefs && block.targetRefs.secId, {});
    if (!st) return '<div class="ls-panel"><p class="footnote">这一节缺少节点数据，可直接去收口。</p></div>';
    var marked = block.nodeStates || {};
    var refsN = block.targetRefs || {};
    var packN = WB.LS.query.prepPack(refsN.secId, {}) || {};
    var nodeCards = {};
    (packN.cards || []).forEach(function (c) { (c.nodes || []).forEach(function (nk) { (nodeCards[nk] = nodeCards[nk] || []).push(c); }); });
    var fallbackLink = '<button type="button" class="ls-card-link" style="cursor:pointer;background:transparent;font:inherit" data-action="open-kn-sec" data-code="' + esc(refsN.subject || String(refsN.secId || '').slice(0, 2)) + '" data-ci="' + (refsN.ci == null ? 0 : refsN.ci) + '" data-si="' + (refsN.si == null ? 0 : refsN.si) + '">看本节卡片/板块 →</button>';
    var total = st.nodes.length;
    var selfMarked = st.nodeSelfMarked || 0;
    var passed = st.nodePassed || 0;
    return '<div class="ls-panel"><div class="ls-panel-head"><h3>过一个节点，标一次真实状态</h3><span class="pill">节点自评 ' + selfMarked + '/' + total + '</span><span class="pill' + (passed ? ' teal' : '') + '">客观掌握 ' + passed + '/' + total + '</span></div>' +
      '<div class="ls-nodes">' + st.nodes.map(function (n) {
        var cur = marked[n.id] || '';
        return '<div class="ls-node-row' + (cur ? ' is-marked' : '') + '"><div class="ls-node-main"><b>' + esc(n.title) + '</b>' + (n.note ? '<small>' + esc(n.note) + '</small>' : '') + '<span class="pill ' + (n.state === '过关' ? 'teal' : n.state === '待复习' ? 'rose' : n.state === '会一点' ? 'amber' : n.state === '见过' || n.state === '待验证' ? 'blue' : '') + '">' + esc(n.label) + '</span>' +
            '<div class="ls-node-cards" style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">' + ((nodeCards[n.title] || nodeCards[n.id] || []).length ? (nodeCards[n.title] || nodeCards[n.id]).map(function (c) {
              return '<button type="button" class="ls-card-link" style="cursor:pointer;background:transparent;font:inherit" data-action="open-card" data-board="' + esc(boardOf(ctx, c.id)) + '" data-card="' + esc(c.id) + '">卡片：' + esc(c.title) + '</button>';
            }).join('') : fallbackLink) + '</div></div>' +
          '<div class="ls-node-acts">' + NODE_MARKS.map(function (x) {
            return '<button type="button" class="chip' + (cur === x[0] ? ' on' : '') + '" data-action="ls-node" data-node="' + esc(n.id) + '" data-state="' + x[0] + '">' + x[1] + '</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div><p class="footnote">图例：未学 · 见过 · 会一点 · 待验证（自评会了，未验证） · 待复习 · 过关。点「自评会了（待验证）」只记自评，不会变成过关；只有客观题答对、且没被更晚的答错或卡住覆盖，才显示「过关」。</p></div>';
  }
  function renderQuestion() {
    return '<div class="ls-panel"><h3>写下 1 个还没想明白的问题</h3><textarea id="lessonQuestion" class="ls-textarea" rows="3" maxlength="400" placeholder="例如：为什么偶次根号下不能是负数？"></textarea><p class="footnote">写不出来也没关系，直接收口；这题会作为速记与问题留存。</p></div>';
  }
  function renderTypes(block, ctx) {
    var refs = block.targetRefs || {};
    var st = refs.secId ? WB.LS.query.sectionState(refs.secId, {}) : null;
    if (!st || !st.typeCount) {
      return '<div class="ls-panel"><h3>过题型</h3><p class="ls-lead">这一节的题型关系还没接入索引；可以先去题库自由选题，不伪造题型数量。</p>' +
        '<div class="ls-empty-soft"><b>这一节要练的动作</b><span>把节点里的关键结论，拿一道题验证；做对 → 过关证据，做错 → 进错题回炉。</span></div>' +
        '<div class="ls-link-row"><button class="btn small" data-nav="practice">去题库自由练</button><button class="btn ghost small" data-action="ls-step" data-step="3">去实验/收口 →</button></div></div>';
    }
    var totalQ = st.types.reduce(function (n, t) { return n + (t.count > 0 ? t.count : 0); }, 0);
    var qById = qLookup(refs.secId);
    var cf = sectionFunnel(st, refs.secId, totalQ);
    return '<div class="ls-panel"><div class="ls-panel-head"><h3>按题型过，做完写回证据</h3><span class="pill teal">题型已对 ' + st.typePassed + '/' + st.typeCount + '</span></div>' +
      '<p class="ls-lead" data-section-funnel>本节索引题数 <b>' + cf.indexed + '</b> · 有答案数 <b>' + cf.answers + '</b> · 可做数 <b>' + cf.active + '</b>（按 Q4=A 严格 active；needs-repair / quarantined 不算可做，挂节数不等于可做题）。点一个题型直接进跟课练；答对写为题型证据，答错自动进回炉。</p>' +
      '<div class="ls-types">' + st.types.map(function (t) {
        var can = t.canPractice && t.count > 0;
        var tf = typeFunnel(t, qById);
        var act = can
          ? '<button type="button" class="btn small" data-action="ls-practice" data-type="' + esc(t.id) + '">' + (t.done ? '再练这型' : '练这个题型') + ' →</button>'
          : '<button type="button" class="btn small" disabled aria-disabled="true" title="这个题型当前可做 0 题">0 题不可练</button>';
        return '<div class="ls-type-row' + (t.done ? ' is-done' : '') + (can ? '' : ' is-empty') + '" data-type-funnel="' + esc(t.id) + '"><div class="ls-type-main"><b>' + esc(t.name) + '</b><small>索引 ' + tf.indexed + ' 题 · 有答案 ' + tf.answers + ' 题 · 可做 ' + tf.active + ' 题 · 已对 ' + t.passed + (t.attempted ? ' / 已练 ' + t.attempted : '') + (t.nodeIds.length ? ' · 对应节点：' + esc(t.nodeIds.join('、')) : '') + '</small>' + (can ? '' : '<p class="footnote">当前可做 0 题：题源尚未通过严格 active 准入（needs-repair / quarantined 不算可做），不会进入空白练习。</p>') + '</div>' +
          '<div class="ls-type-acts">' + act + '</div></div>';
      }).join('') + '</div>' +
      '<div class="ls-link-row">' + (totalQ > 0
        ? '<button type="button" class="btn ghost small" data-action="ls-practice" data-type="">本节全部跟课练（' + totalQ + '）</button>'
        : '<button type="button" class="btn ghost small" disabled aria-disabled="true" title="本节当前没有可做题">本节暂无可用题</button>') +
        '<button class="btn ghost small" data-action="ls-step" data-step="3">去实验/收口 →</button></div>' +
      '<p class="footnote">' + (totalQ === 0 ? '本节当前可做 0 题（索引题数 ' + cf.indexed + '，有答案数 ' + cf.answers + '）；标灰的题型不能点，也不会进入空白练习。可以去其他节或题库自由选题。' : '做题后才算证据；没做过的题型保持未过关，不自动标会。') + '</p></div>';
  }
  function renderLabs(block) {
    var labs = WB.LS.query.prepPack(block.targetRefs && block.targetRefs.secId, {}).labs || [];
    return '<div class="ls-panel"><h3>看实验</h3>' + (labs.length ? '<div class="ls-labs">' + labs.map(function (l) {
      return '<div class="ls-lab-row"><div><b>' + esc(l.title) + '</b><small>' + esc(l.scope || '本章') + (l.why ? ' · ' + esc(l.why) : '') + '</small></div><button class="btn ghost small" data-action="open-lab" data-id="' + esc(l.id) + '">打开实验</button></div>';
    }).join('') + '</div>' : '<div class="ls-empty-soft"><b>本节暂无绑定实验</b><span>按关系索引为空，不按章名猜；可以先跳过，直接去收口。</span></div>') + '</div>';
  }
  function renderClose(block, ctx) {
    var st = block.targetRefs && block.targetRefs.secId ? WB.LS.query.sectionState(block.targetRefs.secId, {}) : null;
    var marked = Object.keys(block.nodeStates || {}).length;
    var cards = Object.keys(block.cardResults || {}).length;
    var total = st ? st.nodes.length : 0;
    var selfMarked = st ? (st.nodeSelfMarked || 0) : marked;
    var passed = st ? (st.nodePassed || 0) : 0;
    var nodeFacts = st
      ? '<span>节点自评 <b>' + selfMarked + '</b>/' + total + '</span><span>客观掌握 <b>' + passed + '</b>/' + total + '</span>'
      : '<span>节点自评 <b>' + selfMarked + '</b></span>';
    return '<div class="ls-panel"><h3>收口：留一句真实状态</h3>' +
      '<div class="ls-close-facts">' + nodeFacts + (st && st.typeCount ? '<span>题型过关 <b>' + st.typePassed + '</b>/' + st.typeCount + '</span>' : '') + '<span>已标卡片 <b>' + cards + '</b></span><span>用时 <b>' + (block.minutes || 25) + ' 分钟计划</b></span></div>' +
      '<textarea id="lessonCloseNote" class="ls-textarea" rows="3" maxlength="500" placeholder="今天到哪了？哪里还卡？（可留空，直接收口）"></textarea>' +
      '<div class="ls-finish-row"><button class="btn" data-action="ls-finish" data-result="done">完成这一块</button><button class="btn ghost" data-action="ls-finish" data-result="partial">只做了一部分</button><button class="btn ghost" data-action="ls-finish" data-result="stuck">卡住了</button></div>' +
      '<p class="footnote">结束后会写入学习证据，并给出下一步；不会把没验证的说成掌握。</p></div>';
  }
  function renderRecall(block) {
    var due = WB.LS.query.dueQueue({});
    var ids = (block.targetRefs && block.targetRefs.cardIds) || [];
    var list = ids.length ? ids.map(function (id) { return due.find(function (d) { return d.cardId === id; }) || { cardId: id, title: id, subject: '' }; }) : due;
    var limit = Math.max(3, Math.min(list.length, Number(block.minutes) || 15));
    list = list.slice(0, limit);
    var results = block.cardResults || {};
    var done = Object.keys(results).length;
    return '<div class="ls-panel"><div class="ls-panel-head"><h3>逐张回忆，再标真实结果</h3><span class="pill teal">已标 ' + done + '/' + list.length + '</span></div>' +
      (list.length ? '<div class="ls-recall-list">' + list.map(function (d) {
        var cur = results[d.cardId] || '';
        return '<div class="ls-recall-row"><div class="ls-recall-main"><b>' + esc(d.title) + '</b><small>' + esc(d.subject || '') + (d.secTitle ? ' · ' + esc(d.secTitle) : '') + '</small></div><div class="ls-recall-acts">' +
          [['remembered', '记住了'], ['fuzzy', '模糊'], ['forgot', '没记住']].map(function (x) {
            return '<button type="button" class="chip' + (cur === x[0] ? ' on' : '') + '" data-action="ls-card-recall" data-card="' + esc(d.cardId) + '" data-value="' + x[0] + '">' + x[1] + '</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div>' : '<div class="ls-empty-soft"><b>今天没有到期卡</b><span>可以回总览，把时间给下一节或错题回炉。</span></div>') +
      '<div class="ls-finish-row"><button class="btn" data-action="ls-finish" data-result="done">复习收口</button><button class="btn ghost" data-action="ls-finish" data-result="partial">先做这些</button></div></div>';
  }
  function renderWork(block, ctx) {
    return '<div class="ls-panel"><h3>专注推进</h3><p class="ls-lead">' + esc(block.reason || '按自己的节奏完成；遇到卡点写进收口框。') + '</p>' +
      '<div class="ls-empty-soft"><b>把一个可见动作做完</b><span>做一题 / 读一段 / 整理一页都算；做到哪算哪，收口时选「完成 / 部分 / 卡住」。</span></div><textarea id="lessonCloseNote" class="ls-textarea" rows="2" maxlength="500" placeholder="记一句进展或卡点（可留空）"></textarea></div>';
  }
  function renderMaintain() {
    return '<div class="ls-panel"><h3>把刚才卡住的地方写下来</h3><textarea id="lessonCloseNote" class="ls-textarea" rows="4" maxlength="500" placeholder="一句话就够：卡在哪、当时怎么想的、下次先试什么"></textarea><p class="footnote">低精力也算学习：整理出的卡点会进入速记与后续复习。</p></div>';
  }
  function stepBody(block, idx) {
    var step = (block.steps || [])[idx] || {};
    var id = step.id || '';
    switch (id) {
      case 'orient': case 'open': case 'pick': case 'drill': return renderOrient(block, WB.__lessonCtx || {});
      case 'nodes': return renderNodes(block, WB.__lessonCtx || {});
      case 'question': return renderQuestion();
      case 'types': return renderTypes(block, WB.__lessonCtx || {});
      case 'labs': return renderLabs(block);
      case 'close': return renderClose(block, WB.__lessonCtx || {});
      case 'recall': return renderRecall(block);
      case 'work': return renderWork(block, WB.__lessonCtx || {});
      case 'note': return renderMaintain();
      case 'recite': {
      var stTarget = reciteTarget(block);
      var stTitle = stTarget.title ? '《' + stTarget.title + '》' : '必背';
      return '<div class="ls-panel"><h3>' + (stTarget.title ? '读背' + esc(stTitle) + '，再合上复述' : '读背 3 遍，再合上复述') + '</h3><p class="ls-lead">能说出大意就可以收口；背完点「已背」，下次复习日期会写入总览。</p><div class="ls-link-row">' + reciteOpenHtml(block, stTarget.title ? '打开' + stTitle : '打开必背') + '</div></div>';
    }
      default: return renderOrient(block, WB.__lessonCtx || {});
    }
  }
  function renderPage(ctx) {
    var block = WB.LS && WB.LS.query.current ? WB.LS.query.current() : null;
    var legacyRo = block && block.targetRefs && block.targetRefs.secId ? roOf(block.targetRefs.secId) : null;
    if (legacyRo) return readingOnlyLegacyHtml(block, legacyRo);
    if (!block) {
      var cold = coldSecId();
      if (cold) return coldLessonHtml(cold);
      return '<section class="page ls-page"><div class="ls-empty card"><span class="kicker">学习会话</span><h1>现在没有进行中的学习</h1><p class="ls-lead">从总览启动一块，或直接开始下一节预习；每次只做一块，结束必留证据。</p><div class="ls-link-row"><button class="btn" data-nav="today">回总览选一件</button><button class="btn ghost" data-action="ls-quick" data-kind="preview">预习下一节</button><button class="btn ghost" data-action="ls-quick" data-kind="resume">继续上次</button></div></div></section>';
    }
    var refs = block.targetRefs || {};
    var gate = refs.secId ? shardGate(refs.secId, true) : '';
    if (gate) {
      return '<section class="page ls-page" data-lesson-kind="' + esc(block.kind || '') + '"><div class="ls-top"><div><div class="kicker">学习会话</div><h1>' + esc(block.title) + '</h1><p class="ls-sub">' + esc(block.reason || '') + ' · 建议 ' + (block.minutes || 25) + ' 分钟</p></div><div class="ls-top-acts"><button class="btn ghost small" data-nav="today">回总览</button></div></div>' + gate + (refs.secId && WB.SectionBrief ? WB.SectionBrief.html(refs.secId, { inLesson: true }) : '') + '</section>';
    }
    var steps = block.steps || [];
    var idx = Math.max(0, Math.min(steps.length - 1, Number(block.stepIndex) || 0));
    var chips = steps.map(function (s, i) {
      return '<button type="button" class="ls-step-chip' + (i === idx ? ' is-now' : '') + (i < idx ? ' is-done' : '') + '" data-action="ls-step" data-step="' + i + '"><i>' + (i + 1) + '</i><span>' + esc(s.title || '步骤') + '</span><small>' + (s.minutes || 1) + '′</small></button>';
    }).join('');
    var prev = idx > 0 ? '<button class="btn ghost small" data-action="ls-step" data-step="' + (idx - 1) + '">← 上一步</button>' : '';
    var next = idx < steps.length - 1 ? '<button class="btn small" data-action="ls-step" data-step="' + (idx + 1) + '">下一步 →</button>' : '';
    var focusLabel = (document.body && document.body.classList.contains('focus-mode')) ? '退出专注（Esc）' : '专注模式';
    return '<section class="page ls-page" data-lesson-kind="' + esc(block.kind || '') + '">' +
      '<div class="ls-top"><div><div class="kicker">学习会话 · ' + esc(block.kind === 'preview' ? '预习' : block.kind === 'lesson' ? '课次' : block.kind === 'review' ? '复习' : block.kind === 'task' ? '任务' : block.kind === 'practice' ? '回炉' : block.kind === 'recite' ? '必背' : '整理') + '</div><h1>' + esc(block.title) + '</h1>' +
      '<p class="ls-sub">' + esc(block.reason || '') + ' · 建议 ' + (block.minutes || 25) + ' 分钟</p></div>' +
      '<div class="ls-top-acts"><button class="btn ghost small" data-action="toggle-focus">' + focusLabel + '</button><button class="btn ghost small" data-nav="today">回总览</button></div></div>' +
      '<div class="ls-steps" role="tablist" aria-label="学习步骤">' + chips + '</div>' +
      '<div class="ls-stage">' + stepBody(block, idx) + '</div>' +
      '<div class="ls-foot"><div class="ls-foot-nav">' + prev + next + '</div><div class="ls-foot-finish"><button class="btn ghost small" data-action="ls-finish" data-result="skipped">先放着（不记完成）</button><button class="btn small" data-action="ls-finish" data-result="done">收口完成</button></div></div>' +
      '</section>';
  }
  function render(root, ctx) { WB.__lessonCtx = ctx; return renderPage(ctx); }
  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id; root.dataset.wbSlot = manifest.styleSlot;
    live.root = root; live.ctx = ctx;
    if (root._lsRetryHandler) root.removeEventListener('click', root._lsRetryHandler);
    root._lsRetryHandler = function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-ls-retry-shard]') : null;
      if (!b) return;
      ev.preventDefault();
      retryShard();
    };
    root.addEventListener('click', root._lsRetryHandler);
    root.innerHTML = render(root, ctx);
  }
  function unmount(root) {
    if (!root) return;
    if (root._lsRetryHandler) { root.removeEventListener('click', root._lsRetryHandler); root._lsRetryHandler = null; }
    if (live.root === root) { live.root = null; live.ctx = null; }
    root.innerHTML = '';
    delete root.dataset.wbModule; delete root.dataset.wbSlot;
    root.querySelectorAll('[data-ls-refresh]').forEach(function (el) { el.remove(); });
  }
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});