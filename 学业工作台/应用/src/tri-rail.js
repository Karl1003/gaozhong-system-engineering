/* 三位一体联动层（defer）：只读现有 ctx/DOM，在解行相应、巧传成范、法依程式之间补上具体可点的连接 */
(function () {
  'use strict';

  var WB = window.WB = window.WB || {};
  var last = { host: null, ctx: null };
  var timer = 0;
  var cache = { topicIndex: null, topicTools: null, loading: {} };
  var SUBJ_CODE = { '语文': 'YW', '数学': 'SX', '英语': 'YY', '物理': 'WL', '化学': 'HX', '生物': 'SW' };
  var SUBJ_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', LJ: '逻辑与思维' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arr(x) {
    if (Array.isArray(x)) return x;
    if (x && typeof x.length === 'number' && typeof x !== 'string') return Array.prototype.slice.call(x);
    return [];
  }
  function short(s, n) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  }
  function loadOnce(key, file, cb) {
    if (window[key === 'topicIndex' ? 'WB_TOPIC_INDEX' : 'WB_TOPIC_TOOLS'] && !cache[key]) {
      cache[key] = window[key === 'topicIndex' ? 'WB_TOPIC_INDEX' : 'WB_TOPIC_TOOLS'];
    }
    if (cache[key]) return cb(cache[key]);
    if (cache.loading[key]) { cache.loading[key].push(cb); return; }
    cache.loading[key] = [cb];
    var s = document.createElement('script');
    s.src = file + '?v=' + encodeURIComponent(window.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      cache[key] = key === 'topicIndex' ? (window.WB_TOPIC_INDEX || null) : (window.WB_TOPIC_TOOLS || null);
      var q = cache.loading[key] || [];
      cache.loading[key] = null;
      q.forEach(function (f) { f(cache[key]); });
      refresh(last.host, last.ctx);
    };
    s.onerror = function () {
      var q = cache.loading[key] || [];
      cache.loading[key] = null;
      q.forEach(function (f) { f(null); });
    };
    document.head.appendChild(s);
  }
  function ensureTopicIndex(cb) { loadOnce('topicIndex', 'data/topic-index.js', cb); }
  function ensureTopicTools(cb) { loadOnce('topicTools', 'data/topic-tools.js', cb); }
  function subjectTopics(code, cb) {
    ensureTopicIndex(function (idx) {
      var meta = idx && idx.subjects && idx.subjects[code];
      cb(arr(meta && meta.topics));
    });
  }
  function ensureEngineering(cb) {
    if (!cache.engineering && window.WB_ENGINEERING_LIBRARY) cache.engineering = window.WB_ENGINEERING_LIBRARY;
    if (cache.engineering) return cb(cache.engineering);
    if (cache.loading.engineering) { cache.loading.engineering.push(cb); return; }
    cache.loading.engineering = [cb];
    var s = document.createElement('script');
    s.src = 'data/engineering-library.js?v=' + encodeURIComponent(window.APP_VERSION || '0');
    s.async = true;
    s.onload = function () {
      cache.engineering = window.WB_ENGINEERING_LIBRARY || null;
      var q = cache.loading.engineering || [];
      cache.loading.engineering = null;
      q.forEach(function (f) { f(cache.engineering); });
    };
    s.onerror = function () { cache.loading.engineering = null; };
    document.head.appendChild(s);
  }
  function zoneLoopHtml(z, mod) {
    var layers = arr(z && z.layers);
    if (!layers.length) return '';
    var zoneName = mod === 'knowledge' ? '解行相应 · 学习运行系统（会话机）' : (mod === 'toolbox' ? '巧传成范 · 工具执行系统（调用机）' : '法依程式 · 治理控制机');
    var steps = layers.map(function (l, i) {
      return '<div class="v5-loop-step" title="' + esc(l.gate || '') + '"><i>0' + (i + 1) + '</i><b>' + esc(l.name || '') + '</b><span>' + esc(short(l.role || '', 42)) + '</span></div>';
    }).join('<em class="v5-loop-arrow">→</em>');
    return '<details class="v5-zone-loop tri-fold" data-v5-injected="1" data-zone="' + esc(z.id || '') + '">' +
      '<summary><span class="tri-fold-ico" aria-hidden="true">▸</span><b>五层闭环</b><span class="tri-fold-sub">' + esc(zoneName) + '</span><span class="tri-fold-hint">展开看链路</span></summary>' +
      '<div class="tri-fold-body"><div class="v5-loop-head"><div><span class="kicker">V5 · 三台并列 · ' + esc(zoneName) + '</span><b>与另外两台同层并列</b></div><span class="v5-loop-hint">靠三对双向桥与共享底座协作</span><a class="v5-loop-link" href="#build">看架构全图 →</a></div>' +
      '<div class="v5-loop-steps">' + steps + '</div></div>' +
      '</details>';
  }
  function injectZoneLoop(host, mod) {
    arr(host.querySelectorAll('[data-v5-injected]')).forEach(function (n) { n.remove(); });
    var page = host.querySelector('.page');
    if (!page || (mod !== 'knowledge' && mod !== 'toolbox' && mod !== 'build')) return;
    if (page.classList.contains('is-tool-focus')) return;
    var head = page.querySelector('.page-head');
    if (!head) return;
    var zoneId = mod === 'build' ? 'governance' : mod;
    ensureEngineering(function (lib) {
      if (!lib || !last.host || last.host.dataset.wbModule !== mod) return;
      var zones = arr(lib.architecture && lib.architecture.zones);
      var z = zones.find(function (x) { return x.id === zoneId; });
      var html = zoneLoopHtml(z, mod);
      if (!html) return;
      var pageNow = last.host.querySelector('.page');
      var headNow = pageNow && pageNow.querySelector('.page-head');
      if (!headNow) return;
      arr(last.host.querySelectorAll('[data-v5-injected]')).forEach(function (n) { n.remove(); });
      var wrap = document.createElement('div');
      wrap.innerHTML = html;
      headNow.insertAdjacentElement('afterend', wrap.firstChild);
    });
  }
  function topicMetaLine(t) {
    var c = (t && t.counts) || {};
    var bits = [];
    if (c.exam) bits.push(c.exam + ' 条考法');
    if (c.methods) bits.push(c.methods + ' 个方法');
    if (c.toolEdges) bits.push(c.toolEdges + ' 条工具边');
    if (c.cells) bits.push((c.filledCells || 0) + '/' + c.cells + ' 格已承接');
    return bits.slice(0, 3).join(' · ') || (t && t.volume) || '必修';
  }
  function topicCardsHtml(list) {
    return '<div class="topic-inline-grid">' + arr(list).map(function (t) {
      return '<a class="topic-inline-card" href="#topic/' + esc(t.id) + '">' +
        '<span class="pill teal">' + esc(t.title) + '</span>' +
        '<b>' + esc(short(t.summary || '', 64)) + '</b>' +
        '<em>' + esc(topicMetaLine(t)) + ' →</em></a>';
    }).join('') + '</div>';
  }
  function topicsForBoards(list, boardIds) {
    if (!arr(boardIds).length) return [];
    return arr(list).filter(function (t) {
      return arr(t && t.boardIds).some(function (id) { return boardIds.indexOf(id) !== -1; });
    });
  }
  function fillKnTopics(host, list, boardIds) {
    var box = host.querySelector('[data-kn-topics]');
    if (!box) return;
    var hits = topicsForBoards(list, boardIds);
    if (!hits.length) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    box.innerHTML = '<div class="kn-topics-head"><span class="kicker">本节专题</span><span class="footnote">把这一节放回题型与方法里看；点开看矩阵、承接与工具边</span></div>' + topicCardsHtml(hits);
  }
  function fillSubjectTopics(host, list) {
    var box = host.querySelector('[data-subject-topics]');
    if (!box) return;
    box.innerHTML = arr(list).length
      ? '<div class="subject-topics-head"><span class="footnote">' + list.length + ' 个专题 · 按本科板块与题型聚合，点开看逻辑链、方法与工具边</span><a class="pill" href="#subject/' + esc((box.dataset && box.dataset.code) || '') + '/topic">专题总览 →</a></div>' + topicCardsHtml(list)
      : '<p class="footnote">本科专题待建；先把章节、方法与板块学顺。</p>';
  }

  function boardsOf(ctx) { return arr(ctx && ctx.data && ctx.data.knowledge && ctx.data.knowledge.boards); }
  function cardsOf(ctx) { return arr(ctx && ctx.data && ctx.data.knowledge && ctx.data.knowledge.cards); }
  function toolsOf(ctx) { return arr(ctx && ctx.data && ctx.data.tools && ctx.data.tools.list); }
  function toolById(ctx, id) {
    return toolsOf(ctx).find(function (t) { return t.id === id; }) || null;
  }
  function boardTools(ctx, bid) {
    var b = boardsOf(ctx).find(function (x) { return x.id === bid; });
    return arr(b && b.tools);
  }
  function cardTools(ctx, cid) {
    var c = cardsOf(ctx).find(function (x) { return x.id === cid; });
    if (!c) return [];
    if (arr(c.tools).length) return arr(c.tools);
    return c.bid ? boardTools(ctx, c.bid) : [];
  }
  function dedupeTools(list) {
    var seen = {}, out = [];
    list.forEach(function (x) {
      if (!x || !x.id || seen[x.id]) return;
      seen[x.id] = 1;
      out.push(x);
    });
    return out;
  }
  function topicToolsFor(topicId) {
    var data = cache.topicTools || window.WB_TOPIC_TOOLS || {};
    var map = data.tools || {};
    var out = [];
    Object.keys(map).forEach(function (id) {
      arr(map[id].edges).forEach(function (e) {
        if (e && e.topicId === topicId) out.push({ id: id, title: map[id].title || id, mode: e.mode || '', why: e.why || '' });
      });
    });
    out.sort(function (a, b) { return (b.id.indexOf('lab-') === 0 ? 1 : 0) - (a.id.indexOf('lab-') === 0 ? 1 : 0); });
    return out;
  }
  function inferSubject(ctx, root) {
    var mod = root.dataset.wbModule || '';
    if (mod === 'knowledge') {
      var st = window.__knState || {};
      if (st.code) return st.code;
      var head = root.querySelector('.kn-node-head .pill.teal');
      var name = head ? head.textContent.trim() : '';
      if (SUBJ_CODE[name]) return SUBJ_CODE[name];
      var map = window.WB_MAP || { subjects: [] };
      return (arr(map.subjects)[0] || {}).code || '';
    }
    if (mod === 'subject') {
      var h = location.hash.replace(/^#\/?/, '');
      var m = h.match(/^subject\/([A-Z]{2})(?:\/[a-z]+)?$/);
      return m ? m[1] : '';
    }
    if (mod === 'card') {
      var c = ctx && ctx.data && ctx.data.card;
      return (c && c.subjectCode) || '';
    }
    if (mod === 'board') {
      var b = ctx && ctx.data && ctx.data.board;
      return (b && b.subjectCode) || '';
    }
    return '';
  }
  function knowState() {
    var st = window.__knState || {};
    var map = window.WB_MAP || { subjects: [] };
    var subs = arr(map.subjects);
    var subj = subs.find(function (s) { return s.code === st.code; }) || subs[0] || null;
    if (!subj) return null;
    var ci = st.code === subj.code && st.ci != null ? Number(st.ci) : 0;
    var chap = arr(subj.chapters)[ci] || arr(subj.chapters)[0] || null;
    if (!chap) return null;
    var si = st.code === subj.code && Number(st.ci) === ci && st.si != null ? Number(st.si) : 0;
    var sec = arr(chap.sections)[si] || arr(chap.sections)[0] || null;
    return { subj: subj, chap: chap, sec: sec, code: subj.code, ci: ci, si: si };
  }
  function currentTopic() {
    var m = location.hash.replace(/^#\/?/, '').match(/^topic\/([^/?#]+)/);
    if (!m) return null;
    var bag = window.WB_TOPICS || {};
    for (var code in bag) {
      if (!Object.prototype.hasOwnProperty.call(bag, code)) continue;
      var list = arr(bag[code] && bag[code].topics);
      var hit = list.find(function (t) { return t.id === m[1]; });
      if (hit) return { t: hit, code: code };
    }
    return null;
  }

  function clearInjected(root) {
    arr(root.querySelectorAll('[data-tri-injected]')).forEach(function (n) { n.remove(); });
    arr(root.querySelectorAll('.tri-rail')).forEach(function (n) { n.remove(); });
  }
  function toolButtons(ctx, tools, limit) {
    var list = dedupeTools(tools).slice(0, limit || 2);
    if (!list.length) return '';
    return list.map(function (t) {
      var meta = toolById(ctx, t.id);
      return '<button type="button" class="tri-link-btn" data-action="open-tool" data-id="' + esc(t.id) + '" title="' + esc(t.why || '') + '"><b>' + esc((meta && meta.title) || t.title || t.id) + '</b>' + (t.why ? '<small>' + esc(short(t.why, 26)) + '</small>' : '') + '</button>';
    }).join('');
  }
  function railHtml(k, t, g, chain) {
    function cell(type, label, data) {
      return '<div class="tri-cell tri-' + type + '">' +
        '<div class="tri-cell-top"><span class="tri-tag">' + esc(label) + '</span></div>' +
        '<b class="tri-title">' + data.title + '</b>' +
        '<div class="tri-desc">' + data.desc + '</div>' +
        (data.body || '') +
        '<div class="tri-acts">' + (data.acts || '') + '</div>' +
        '</div>';
    }
    return '<details class="tri-fold">' +
      '<summary><span class="tri-fold-ico" aria-hidden="true">◇</span><b>三台联动</b><span class="tri-fold-sub">学 · 用 · 依</span><span class="tri-fold-hint">展开看这一页怎么联动</span></summary>' +
      '<div class="tri-fold-body"><div class="tri-rail-head"><div><span class="kicker">三位一体 · 三台并列</span><b>' + esc(chain || '解行相应（学）· 巧传成范（用）· 法依程式（依）｜三台并列，按接口协作') + '</b></div><span class="tri-rail-hint">点开任一格直接去做</span></div>' +
      '<div class="tri-rail-grid">' +
      cell('k', '解行相应 · 学', k) +
      cell('t', '巧传成范 · 用', t) +
      cell('g', '法依程式 · 依', g) +
      '</div></div></details>';
  }
  function scrollBtn(sel, label) {
    return '<button type="button" class="tri-link-btn" data-tri-scroll="' + esc(sel) + '"><b>' + esc(label) + '</b></button>';
  }
  function boardsForSection(ctx, code, st, domIds) {
    if (arr(domIds).length) return domIds;
    if (!st || !st.sec) return [];
    var text = [st.sec.title || '', st.chap && st.chap.title || ''].concat(arr(st.sec.nodes).map(function (n) { return n.k || ''; })).join(' ');
    var subs = boardsOf(ctx).filter(function (b) { return SUBJ_CODE[b.subject] === code; });
    var scored = subs.map(function (b, idx) {
      var title = String(b.title || '');
      var toks = title.split(/[、，,\/与和及]/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length >= 2; });
      var sc = 0;
      toks.forEach(function (t) { if (text.indexOf(t) !== -1) sc += 4 + t.length; });
      var flat = title.replace(/[、，,\/与和及]/g, '');
      for (var i = 0; i + 2 <= flat.length; i++) {
        var bg = flat.slice(i, i + 2);
        if (/^[\u4e00-\u9fa5]{2}$/.test(bg) && text.indexOf(bg) !== -1) sc += 1;
      }
      return { id: b.id, sc: sc, idx: idx };
    }).filter(function (x) { return x.sc > 0; }).sort(function (a, b) { return b.sc - a.sc; });
    if (scored.length) return scored.slice(0, 2).map(function (x) { return x.id; });
    if (subs.length && ['SX', 'WL', 'HX', 'SW'].indexOf(code) !== -1) return [subs[0].id];
    return [];
  }
  function knowToolsFor(ctx, code, boardIds, cards) {
    var list = [];
    boardIds.forEach(function (bid) { list = list.concat(boardTools(ctx, bid)); });
    arr(cards).forEach(function (c) { list = list.concat(cardTools(ctx, c.id || c)); });
    if (!list.length) {
      boardsOf(ctx).filter(function (b) { return SUBJ_CODE[b.subject] === code; }).forEach(function (b) {
        list = list.concat(arr(b.tools));
      });
      return { tools: dedupeTools(list).slice(0, 2), fallback: true };
    }
    return { tools: dedupeTools(list).slice(0, 2), fallback: false };
  }

  function enhanceKnowledge(host, ctx) {
    var tri = host.querySelector('.kn-tri');
    if (!tri) return;
    var st = knowState(ctx);
    if (!st || !st.sec) return;
    var node = tri.querySelector('.kn-node');
    if (!node) return;
    clearInjected(host);
    var sec = st.sec;
    var domBoardIds = arr(node.querySelectorAll('.kn-board-links [data-action="open-board-page"]')).map(function (b) { return b.dataset.id; });
    var boardIds = domBoardIds.slice();
    var relCards = arr(node.querySelectorAll('.kn-related .kn-card[data-id]')).map(function (b) { return b.dataset.id; });
    relCards.forEach(function (cid) {
      var c = cardsOf(ctx).find(function (x) { return x.id === cid; });
      if (c && c.bid && boardIds.indexOf(c.bid) === -1) boardIds.push(c.bid);
    });
    var explicitBoards = boardsOf(ctx).filter(function (b) {
      return SUBJ_CODE[b.subject] === st.code && arr(b.sections).some(function (s) { return s && s.id === sec.id; });
    }).map(function (b) { return b.id; });
    var topicBoardIds = explicitBoards.length
      ? explicitBoards.concat(domBoardIds.filter(function (id) { return explicitBoards.indexOf(id) === -1; }))
      : domBoardIds.slice();
    boardIds = explicitBoards.length
      ? explicitBoards.concat(boardIds.filter(function (id) { return explicitBoards.indexOf(id) === -1; }))
      : boardsForSection(ctx, st.code, st, boardIds);
    var firstBoard = boardIds[0] || '';
    var info = knowToolsFor(ctx, st.code, boardIds, relCards);
    subjectTopics(st.code, function (list) {
      refreshTopicChip(host, list);
      fillKnTopics(host, list, topicBoardIds);
    });
    var methodName = ((node.querySelector('.kn-method-tip summary b') || {}).textContent || '').trim() || '本节的思维方法';
    var judgeEl = node.querySelector('.kn-judge');
    var judgeText = judgeEl ? judgeEl.textContent.replace(/^判据\s*/, '').trim() : '';
    var recBtn = node.querySelector('.kn-study [data-action="open-recite"]');
    var practiceBtn = recBtn
      ? '<button type="button" class="kn-step is-x" data-action="open-recite" data-title="' + esc(recBtn.dataset.title || '') + '"><i>② 行</i><b>先背本篇</b><span>背原文，再对照翻译与默写</span></button>'
      : (firstBoard
        ? '<button type="button" class="kn-step is-x" data-action="open-board-page" data-id="' + esc(firstBoard) + '"><i>② 行</i><b>看板块卡</b><span>对照板块卡与考法，卡住记速记</span></button>'
        : '<a class="kn-step is-x" href="#subject/' + esc(st.code) + '/exam"><i>② 行</i><b>查考试栏</b><span>看答题格式与考点辨析</span></a>');
    var path = document.createElement('div');
    path.className = 'kn-path';
    path.setAttribute('data-tri-injected', '1');
    path.innerHTML = '<details class="kn-path-fold"><summary><span class="kicker">这一节怎么学</span><b>四步走：解 → 行 → 相 → 应</b><span class="tri-fold-hint">展开步骤</span></summary><div class="kn-steps">' +
      '<button type="button" class="kn-step is-j" data-tri-scroll="[data-kn-map]"><i>① 解</i><b>看结构</b><span>先看本节结构图，知道谁先谁后</span></button>' +
      practiceBtn +
      '<button type="button" class="kn-step is-x2" data-tri-scroll="[data-kn-topics], .kn-board-links, .kn-related, .tri-rail"><i>③ 相</i><b>连板块、专题与卡</b><span>把这一节挂回板块、卡和专题</span></button>' +
      '<button type="button" class="kn-step is-y" data-tri-scroll=".kn-method-inline, .kn-ext"><i>④ 应</i><b>用方法与工具</b><span>看方法怎么用，再打开工具动手</span></button>' +
      '</div></details><div class="kn-path-foot" data-tri-foot></div>';
    var study = node.querySelector('.kn-study');
    var studyActs = study ? study.querySelector('.kn-study-acts') : null;
    var rail = document.createElement('section');
    rail.className = 'tri-rail tri-know-rail';
    rail.setAttribute('data-tri-rail', '1');
    rail.setAttribute('data-tri-injected', '1');
    var kTitle = esc(sec.title) + ' · ' + esc(st.subj.name);
    var kDesc = esc(st.chap.title) + ' · ' + arr(sec.nodes).length + ' 个节点' + (judgeText ? ' · 判据：' + esc(short(judgeText, 34)) : '');
    var kActs = (firstBoard ? '<button type="button" class="tri-link-btn" data-action="open-board-page" data-id="' + esc(firstBoard) + '"><b>看板块卡</b></button>' : '') +
      '<a class="tri-link-btn" href="#subject/' + esc(st.code) + '"><b>本科主页</b></a>';
    var toolTitle = info.tools.length ? esc(info.tools.map(function (t) { return (toolById(ctx, t.id) || t).title || t.id; }).join('、')) : '这一节还没挂具体工具';
    var toolDesc = info.tools.length
      ? (info.fallback ? '本节无专属板块工具，先给本科常用工具。' : (info.tools[0].why || '打开即用，结果可对照本节内容。'))
      : '模板：工具记录在 link-overrides 的板块→工具边，不硬配。';
    var toolActs = info.tools.length ? toolButtons(ctx, info.tools, 2) : '<a class="tri-link-btn" href="#toolbox"><b>去巧传成范</b></a>';
    var gTitle = esc(methodName);
    var gDesc = '方法、考试口径与规则缺口都在法依程式留痕；先照方法做，再用规则验。';
    var gActs = '<a class="tri-link-btn" href="#subject/' + esc(st.code) + '/methods"><b>看本科方法</b></a>' +
      '<a class="tri-link-btn" href="#subject/' + esc(st.code) + '/exam"><b>考试查阅</b></a>' +
      '<a class="tri-link-btn" href="#build"><b>法依程式</b></a>';
    rail.innerHTML = railHtml({ title: kTitle, desc: kDesc, acts: kActs }, { title: toolTitle, desc: toolDesc, acts: toolActs }, { title: gTitle, desc: gDesc, acts: gActs },
      '解行相应（学这一节）· 巧传成范（动手用工具）· 法依程式（依方法与口径）｜三台并列');
    node.insertBefore(path, study || node.children[1] || null);
    var foot = path.querySelector('[data-tri-foot]');
    if (studyActs && foot) foot.appendChild(studyActs.cloneNode(true));
    if (study) study.classList.add('tri-folded');
    var judge = node.querySelector('.kn-judge');
    if (judge) judge.insertAdjacentElement('afterend', rail);
    else node.insertBefore(rail, node.querySelector('[data-kn-map]') || null);
    var stepAttrs = [
      ['[data-kn-map]', '① 解 · 看结构'],
      ['.kn-lines', '① 解 · 三点读懂'],
      ['.kn-board-links', '③ 相 · 进板块'],
      ['.kn-related', '③ 相 · 相关卡'],
      ['.kn-method-inline', '④ 应 · 用方法']
    ];
    stepAttrs.forEach(function (pair) {
      arr(node.querySelectorAll(pair[0])).forEach(function (el) { el.setAttribute('data-tri-step', pair[1]); });
    });
  }

  function refreshTopicChip(host, list) {
    var step = host.querySelector('.kn-step.is-x2 span');
    if (step && list && list.length) step.textContent = '把这一节挂回板块、卡和 ' + list.length + ' 个专题';
  }

  function enhanceCard(host, ctx) {
    var page = host.querySelector('.page');
    var c = ctx && ctx.data && ctx.data.card;
    if (!page || !c || !c.card) return;
    var card = c.card, board = c.board || {};
    var tools = cardTools(ctx, card.id);
    var rail = document.createElement('section');
    rail.className = 'tri-rail';
    rail.setAttribute('data-tri-rail', '1');
    rail.setAttribute('data-tri-injected', '1');
    var code = c.subjectCode || SUBJ_CODE[card.subject] || '';
    rail.innerHTML = railHtml({
      title: esc(card.title || '这张卡'),
      desc: esc(card.subject || '') + (board.title ? ' · ' + esc(board.title) : '') + ' · 卡属于板块，先回板块看整组卡。',
      acts: (board.id ? '<button type="button" class="tri-link-btn" data-action="open-board-page" data-id="' + esc(board.id) + '"><b>回所属板块</b></button>' : '') +
        (code ? '<a class="tri-link-btn" href="#subject/' + esc(code) + '"><b>进学科</b></a>' : '')
    }, {
      title: tools.length ? esc(tools.slice(0, 2).map(function (t) { return (toolById(ctx, t.id) || t).title || t.id; }).join('、')) : '这张卡没挂工具',
      desc: tools.length ? '用工具把这张卡动手做一遍，比只看文字更稳。' : '卡的板块还没写工具边；可先去巧传成范找通用演算工具。',
      acts: tools.length ? toolButtons(ctx, tools, 2) : '<a class="tri-link-btn" href="#toolbox"><b>去巧传成范</b></a>'
    }, {
      title: '学法与口径',
      desc: '这张卡对应的方法、考试查法与规则都在这里。',
      acts: (code ? '<a class="tri-link-btn" href="#subject/' + esc(code) + '/methods"><b>本科方法</b></a><a class="tri-link-btn" href="#subject/' + esc(code) + '/exam"><b>考试查阅</b></a>' : '') +
        '<a class="tri-link-btn" href="#build"><b>法依程式</b></a>'
    }, '解行相应（学这张卡）· 巧传成范（用工具做）· 法依程式（按法与规）｜三台并列');
    var anchor = page.querySelector('.page-head');
    if (anchor) anchor.insertAdjacentElement('afterend', rail); else page.insertBefore(rail, page.firstChild);
  }

  function enhanceBoard(host, ctx) {
    var page = host.querySelector('.page');
    var bctx = ctx && ctx.data && ctx.data.board;
    if (!page || !bctx || !bctx.board) return;
    var b = bctx.board, tools = arr(b.tools);
    var rail = document.createElement('section');
    rail.className = 'tri-rail';
    rail.setAttribute('data-tri-rail', '1');
    rail.setAttribute('data-tri-injected', '1');
    var code = bctx.subjectCode || SUBJ_CODE[b.subject] || '';
    rail.innerHTML = railHtml({
      title: esc(b.title || '这个板块'),
      desc: esc(b.subject || '') + ' · ' + arr(bctx.cards).length + ' 张卡 · 点卡看正文与考法',
      acts: (code ? '<a class="tri-link-btn" href="#subject/' + esc(code) + '"><b>进学科</b></a>' : '') +
        '<button type="button" class="tri-link-btn" data-tri-scroll=".grid"><b>看板块卡</b></button>'
    }, {
      title: tools.length ? esc(tools.slice(0, 2).map(function (t) { return (toolById(ctx, t.id) || t).title || t.id; }).join('、')) : '这个板块没挂工具',
      desc: tools.length ? (tools[0].why || '工具反挂这个板块，学完卡可直接动手。') : '在 link-overrides 补板块→工具边后会自动出现在这里。',
      acts: tools.length ? toolButtons(ctx, tools, 2) : '<a class="tri-link-btn" href="#toolbox"><b>去巧传成范</b></a>'
    }, {
      title: '方法与口径',
      desc: '板块的判据、方法和考试口径都从这里进。',
      acts: (code ? '<a class="tri-link-btn" href="#subject/' + esc(code) + '/methods"><b>本科方法</b></a><a class="tri-link-btn" href="#subject/' + esc(code) + '/exam"><b>考试查阅</b></a>' : '') +
        '<a class="tri-link-btn" href="#build"><b>法依程式</b></a>'
    }, '解行相应（学整组卡）· 巧传成范（用工具动手）· 法依程式（照法验收）｜三台并列');
    var anchor = page.querySelector('.page-head');
    if (anchor) anchor.insertAdjacentElement('afterend', rail); else page.insertBefore(rail, page.firstChild);
  }

  function enhanceSubject(host, ctx) {
    var page = host.querySelector('.page');
    var hm = location.hash.replace(/^#\/?/, '').match(/^subject\/([A-Z]{2})(?:\/[a-z]+)?$/);
    if (!page || !hm) return;
    var code = hm[1];
    var name = SUBJ_NAME[code] || code;
    var subs = boardsOf(ctx).filter(function (b) { return SUBJ_CODE[b.subject] === code; });
    var tools = [];
    subs.forEach(function (b) { tools = tools.concat(arr(b.tools)); });
    tools = dedupeTools(tools).slice(0, 2);
    subjectTopics(code, function () {});
    var rail = document.createElement('section');
    rail.className = 'tri-rail tri-subject-rail';
    rail.setAttribute('data-tri-rail', '1');
    rail.setAttribute('data-tri-injected', '1');
    var labId = { WL: 'lab-phy', HX: 'lab-chem', SW: 'lab-bio' }[code] || '';
    var labAct = labId ? '<button type="button" class="tri-link-btn" data-action="open-tool" data-id="' + labId + '"><b>本科实验台</b></button><a class="tri-link-btn" href="#labkit"><b>实验室与模型</b></a>' : '';
    rail.innerHTML = railHtml({
      title: esc(name) + ' · 章节、方法、专题合一',
      desc: subs.length + ' 个板块 · ' + subs.reduce(function (n, b) { return n + (b.count || 0); }, 0) + ' 张卡；教材章节是骨架，方法挂到章节里用，专题把板块与题型串起来。',
      acts: '<a class="tri-link-btn" href="#knowledge"><b>进解行相应</b></a><button type="button" class="tri-link-btn" data-tri-scroll="[data-subject-topics]"><b>看本科专题</b></button>'
    }, {
      title: tools.length ? esc(tools.map(function (t) { return (toolById(ctx, t.id) || t).title || t.id; }).join('、')) : '本科暂未挂工具',
      desc: tools.length ? '从本科板块的工具边聚合，打开即用。' : '去巧传成范挑通用演算工具。',
      acts: (tools.length ? toolButtons(ctx, tools, 2) : '<a class="tri-link-btn" href="#toolbox"><b>去巧传成范</b></a>') + labAct
    }, {
      title: '方法、专题与考试口径',
      desc: '方法在章节里用，专题把章节与题型串起来，考试查阅只作规范参考。',
      acts: '<a class="tri-link-btn" href="#subject/' + esc(code) + '/methods"><b>本科方法</b></a><button type="button" class="tri-link-btn" data-tri-scroll="[data-subject-topics]"><b>本科专题</b></button><a class="tri-link-btn" href="#subject/' + esc(code) + '/exam"><b>考试查阅</b></a><a class="tri-link-btn" href="#build"><b>法依程式</b></a>'
    }, '解行相应（学本科）· 巧传成范（用工具）· 法依程式（依方法与口径）｜三台并列');
    var anchor = page.querySelector('.page-head');
    if (anchor) anchor.insertAdjacentElement('afterend', rail); else page.insertBefore(rail, page.firstChild);
    subjectTopics(code, function (list) {
      var box = host.querySelector('[data-subject-topics]');
      if (!box) return;
      box.dataset.code = code;
      fillSubjectTopics(host, list);
    });
  }

  function enhanceTopic(host, ctx) {
    var cur = currentTopic();
    if (!cur) return;
    var t = cur.t;
    var page = host.querySelector('.page');
    if (!page) return;
    ensureTopicTools(function () {});
    var cells = [];
    arr(t.entities).forEach(function (e) { cells = cells.concat(arr(e.cells)); });
    var filled = cells.filter(function (c) { return c && c.note && String(c.note).trim(); }).length;
    var toolList = topicToolsFor(t.id);
    var r = document.createElement('section');
    r.className = 'tri-rail tri-topic-rail';
    r.setAttribute('data-tri-rail', '1');
    r.setAttribute('data-tri-injected', '1');
    var gapPill = page.querySelector('.tp-meta .pill.amber');
    var gapText = gapPill ? gapPill.textContent.trim() : '缺口待核';
    r.innerHTML = railHtml({
      title: esc(t.title) + ' · ' + filled + '/' + cells.length + ' 格已有承接',
      desc: '先点有内容的格看考法与承接卡；空格只在需要时点开看缺口，不按空格海刷。',
      acts: '<button type="button" class="tri-link-btn" data-tri-scroll=".tp-matrix-card"><b>看对象矩阵</b></button><a class="tri-link-btn" href="#subject/' + esc(cur.code) + '"><b>回学科</b></a>'
    }, {
      title: toolList.length ? esc(toolList.slice(0, 3).map(function (x) { return x.title; }).join('、')) : '暂无显式工具边',
      desc: toolList.length ? '工具承接的是看图、试算、变形、解题；改正文仍回 content。' : '缺口已登记，不硬配工具。',
      acts: toolList.length ? toolList.slice(0, 3).map(function (x) { return '<button type="button" class="tri-link-btn" data-action="open-tool" data-id="' + esc(x.id) + '"><b>' + esc(x.title) + ' · ' + esc(x.mode) + '</b></button>'; }).join('') : '<a class="tri-link-btn" href="#toolbox"><b>去巧传成范</b></a>'
    }, {
      title: gapText + ' · 方法 ' + arr(t.methods).length + ' 条',
      desc: '缺口只登记不造内容；补格走内容线，补完再构建验收。',
      acts: '<button type="button" class="tri-link-btn" data-tri-scroll=".tp-gaps"><b>看缺口清单</b></button><a class="tri-link-btn" href="#subject/' + esc(cur.code) + '/methods"><b>本科方法</b></a><a class="tri-link-btn" href="#build"><b>法依程式</b></a>'
    }, '解行相应（按矩阵学）· 巧传成范（用承接工具）· 法依程式（登记缺口与验收）｜三台并列');
    var meta = page.querySelector('.tp-meta');
    if (meta) meta.insertAdjacentElement('afterend', r);
    else { var head = page.querySelector('.page-head'); if (head) head.insertAdjacentElement('afterend', r); }
    var gapCell = arr(page.querySelectorAll('.tp-cell.gap'));
    gapCell.forEach(function (el) {
      el.textContent = '·';
      el.setAttribute('aria-label', '待补格，点开看说明');
      el.title = '待补格：点开只看缺口提示';
    });
  }

  function enhanceToolbox(host, ctx) {
    var page = host.querySelector('.page');
    if (!page) return;
    var focus = page.classList.contains('is-tool-focus');
    if (!focus) {
      var rail = document.createElement('section');
      rail.className = 'tri-rail tri-tool-rail';
      rail.setAttribute('data-tri-rail', '1');
      rail.setAttribute('data-tri-injected', '1');
      var boards = boardsOf(ctx);
      var linked = 0;
      var toolList = toolsOf(ctx);
      var groupBag = {};
      toolList.forEach(function (t) {
        groupBag[t.group || 'other'] = 1;
        if (boards.some(function (b) { return arr(b.tools).some(function (x) { return x.id === t.id; }); })) linked++;
      });
      var groupCount = Object.keys(groupBag).length;
      rail.innerHTML = railHtml({
        title: boards.length + ' 个知识板块挂回 ' + linked + ' 个工具',
        desc: '工具不是孤岛：每个工具都反挂到板块与专题卡，用完回到知识验收。',
        acts: '<a class="tri-link-btn" href="#knowledge"><b>去解行相应</b></a>'
      }, {
        title: toolList.length + ' 个工具 · ' + groupCount + ' 组',
        desc: '常用工具按内容高度排开；点开在本页内嵌，不跳独立站。实验室与模型同时在专门入口与科学专题里出现。',
        acts: '<button type="button" class="tri-link-btn" data-tri-scroll=".tool-common-card"><b>看常用工具</b></button><a class="tri-link-btn" href="#labkit"><b>实验室与模型</b></a>'
      }, {
        title: '产出只落候选稿',
        desc: '工具产出经收件箱与主线审后并入 content；工具页不直接改事实源。',
        acts: '<a class="tri-link-btn" href="#build"><b>法依程式</b></a><a class="tri-link-btn" href="#status"><b>运行状态</b></a>'
      }, '解行相应（学）· 巧传成范（做）· 法依程式（依规则回写）｜三台并列');
      var head = page.querySelector('.page-head');
      if (head) head.insertAdjacentElement('afterend', rail);
      ensureTopicTools(function () {});
      arr(page.querySelectorAll('.tool-card')).forEach(function (card) {
        var btn = card.querySelector('[data-action="open-tool"]');
        if (!btn) return;
        var id = btn.dataset.id;
        var used = boards.filter(function (b) { return arr(b.tools).some(function (x) { return x.id === id; }); }).slice(0, 1);
        var tlist = (function () {
          var data = cache.topicTools || window.WB_TOPIC_TOOLS || {};
          var item = data.tools && data.tools[id];
          return arr(item && item.edges).slice(0, 1);
        })();
        if (!used.length && !tlist.length) return;
        var box = document.createElement('div');
        box.className = 'tool-use tool-k-chips';
        box.setAttribute('data-tri-injected', '1');
        if (used.length) {
          box.innerHTML += '<span class="tool-use-label">挂到板块</span>' + used.map(function (b) {
            return '<button type="button" class="own-chip sm" data-action="open-board-page" data-id="' + esc(b.id) + '">' + esc(b.title) + '</button>';
          }).join('');
        }
        if (tlist.length) {
          box.innerHTML += tlist.map(function (e) {
            return '<a class="own-chip sm" href="#topic/' + esc(e.topicId) + '" title="' + esc(e.mode) + '">专题 · ' + esc(e.topicTitle || e.mode) + '</a>';
          }).join('');
        }
        var pin = card.querySelector('.pin-pin');
        if (pin) card.insertBefore(box, pin); else card.appendChild(box);
      });
    }
  }

  function enhanceBuild(host, ctx) {
    var page = host.querySelector('.page');
    if (!page) return;
    var k = (ctx && ctx.data && ctx.data.knowledge && ctx.data.knowledge.counts) || {};
    var eng = (ctx && ctx.data && ctx.data.build && ctx.data.build.engineering) || window.WB_ENGINEERING || {};
    var gateList = arr(eng.gates);
    var live = gateList.filter(function (g) { return g.ok === true || g.ok === false; }).length;
    var pending = arr(eng.pending).length;
    var decisions = arr(eng.decisions).length;
    var tools = toolsOf(ctx).length;
    var ov = document.createElement('section');
    ov.className = 'tri-overview';
    ov.setAttribute('data-tri-rail', '1');
    ov.setAttribute('data-tri-injected', '1');
    ov.innerHTML = '<div class="tri-ov-head"><span class="kicker">V5 三位一体 · 三台同层并列子系统</span><b>解行相应（学）· 巧传成范（用）· 法依程式（依）｜三台互不隶属，按三对双向桥协作，共用一套底座</b></div>' +
      '<div class="tri-zone-grid">' +
      '<a class="tri-zone-card tri-k" href="#knowledge"><span>解行相应 · 学习运行系统（会话机）</span><b>' + esc(String(k.subjects != null ? k.subjects : '—')) + ' 科 · ' + esc(String(k.boards != null ? k.boards : '—')) + ' 板块 · ' + esc(String(k.cards != null ? k.cards : '—')) + ' 卡</b><small>五层闭环：内容事实 → 索引投影 → 会话编排 → 学习执行 → 证据回流。教材章节打底，专题、方法与配图回嵌到章节与学科。</small><em>进入解行相应 →</em></a>' +
      '<a class="tri-zone-card tri-t" href="#toolbox"><span>巧传成范 · 工具执行系统（调用机）</span><b>' + esc(String(tools || '—')) + ' 个工具 · 含实验室与模型</b><small>五层闭环：能力目录 → 调度编排 → 执行适配 → 回执回收 → 进化登记。工具与实验台反挂板块与专题，产出只作候选稿。</small><em>打开巧传成范 →</em></a>' +
      '<div class="tri-zone-card tri-g"><span>法依程式 · 治理控制机</span><b>' + gateList.length + ' 项闸门（构建期实测 ' + live + ' 项）</b><small>五层闭环：规则约束 → 证据感知 → 规划决策 → 变更闸门 → 方法回写。未完成 ' + pending + ' 条 · 最近决策 ' + decisions + ' 条。</small><em>本页即治理区</em></div>' +
      '</div>' +
      '<div class="tri-chain"><span>解行相应 · 学</span><i>⇄</i><span>巧传成范 · 用</span><i>⇄</i><span>法依程式 · 依</span><i>⇄</i><span>共享底座（身份 · 内容投影 · 契约 · 状态 · 证据）</span></div>';
    var anchor = page.querySelector('.page-head');
    if (anchor) anchor.insertAdjacentElement('afterend', ov); else page.insertBefore(ov, page.firstChild);
    var tri = window.WB_TRI_BRIDGE || null;
    if (tri && arr(tri.bridges).length) {
      arr(page.querySelectorAll('.build-tri-card')).forEach(function (card, i) {
        var b = arr(tri.bridges)[i];
        if (!b) return;
        var links = document.createElement('div');
        links.className = 'tri-bridge-acts';
        links.setAttribute('data-tri-injected', '1');
        var fromHref = b.from === 'toolbox' ? '#toolbox' : (b.from === 'governance' ? '#build' : '#knowledge');
        var toHref = b.to === 'toolbox' ? '#toolbox' : (b.to === 'governance' ? '#build' : '#knowledge');
        var fromLabel = b.from === 'toolbox' ? '巧传成范' : (b.from === 'governance' ? '法依程式' : '解行相应');
        var toLabel = b.to === 'toolbox' ? '巧传成范' : (b.to === 'governance' ? '法依程式' : '解行相应');
        links.innerHTML = '<a class="own-chip sm" href="' + fromHref + '">源 · ' + fromLabel + '</a>' +
          '<a class="own-chip sm" href="' + toHref + '">去 · ' + toLabel + '</a>';
        card.appendChild(links);
      });
    }
    var search = page.querySelector('.tp-meta');
    void search;
  }

  function enhance(host, ctx) {
    if (!host || !ctx) return;
    last.host = host;
    last.ctx = ctx;
    var mod = host.dataset.wbModule || '';
    if (!mod) return;
    var navTools = document.querySelector('.rail-sub-tools');
    if (navTools && !navTools.querySelector('[data-nav="labkit"]')) navTools.insertAdjacentHTML('afterbegin', '<button data-nav="labkit">实验室与模型</button>');
    if (!host.__triObs && window.MutationObserver) {
      host.__triObs = new MutationObserver(function () {
        if (timer) return;
        timer = setTimeout(function () {
          timer = 0;
          if (last.host && last.ctx && !last.host.querySelector('[data-tri-rail]') && last.host.querySelector('.page')) {
            enhance(last.host, last.ctx);
            if (window.WBSettings && window.WBSettings.reveal) window.WBSettings.reveal();
          }
        }, 80);
      });
      host.__triObs.observe(host, { childList: true, subtree: true });
    }
    if (mod === 'knowledge') enhanceKnowledge(host, ctx);
    else if (mod === 'card') { clearInjected(host); enhanceCard(host, ctx); }
    else if (mod === 'board') { clearInjected(host); enhanceBoard(host, ctx); }
    else if (mod === 'subject') { clearInjected(host); enhanceSubject(host, ctx); }
    else if (mod === 'topic') { clearInjected(host); enhanceTopic(host, ctx); }
    else if (mod === 'toolbox') { clearInjected(host); enhanceToolbox(host, ctx); }
    else if (mod === 'build') { clearInjected(host); enhanceBuild(host, ctx); }
    if (mod === 'knowledge' || mod === 'toolbox' || mod === 'build') injectZoneLoop(host, mod);
  }

  function refresh(host, ctx) {
    if (last.host && last.ctx) enhance(last.host, last.ctx);
    void host; void ctx;
  }

  document.addEventListener('click', function (event) {
    var btn = event.target && event.target.closest ? event.target.closest('[data-tri-scroll]') : null;
    if (!btn) return;
    var host = last.host || document.getElementById('view');
    if (!host) return;
    var sels = String(btn.dataset.triScroll || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var target = null;
    for (var i = 0; i < sels.length && !target; i++) target = host.querySelector(sels[i]);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.classList.remove('tri-flash');
    void target.offsetWidth;
    target.classList.add('tri-flash');
  });

  WB.triRail = { enhance: enhance, refresh: refresh };
  var bootHost = document.getElementById('view');
  if (bootHost && bootHost.dataset.wbModule && window.__wbCtx) {
    try { enhance(bootHost, window.__wbCtx); if (window.WBSettings && window.WBSettings.reveal) window.WBSettings.reveal(); } catch (e) {}
  }
})();