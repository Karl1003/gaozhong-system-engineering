/* module: topic | 解行相应 · 专题视图：对象×维度矩阵、综合/应试/方法、格详情抽屉与工具承接 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'topic',
    title: '专题',
    route: '#topic',
    kind: 'view',
    styleSlot: 'K1',
    data: ['topic'],
    version: '0.1.0'
  };

  const SUBJECT_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };
  const ARCH_NAME = {
    'object-matrix': '对象×维度矩阵',
    'process-condition': '过程×条件',
    'method-variant': '方法×变式',
    'text-item': '篇目×考点',
    'writing-block': '写作分块'
  };
  const GAP_NAME = { card: '知识卡', quiz: '练习题', figure: '配图', methodRef: '方法条目' };

  let root = null;
  let ctxRef = null;
  let gen = 0;
  const cache = { index: null, topics: {} };
  const pending = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function short(s, n) {
    const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  }
  function subjectName(code) {
    const s = cache.index && cache.index.subjects && cache.index.subjects[code];
    return (s && s.name) || SUBJECT_NAME[code] || code;
  }
  function gapText(g) {
    const raw = String(g || '');
    if (raw.indexOf('card:') === 0) return '知识卡：' + raw.slice(5);
    return GAP_NAME[raw] || raw;
  }
  function loadScript(key, rel, cb) {
    if (pending[key]) { pending[key].push(cb); return; }
    pending[key] = [cb];
    const d = globalThis.document;
    const s = d.createElement('script');
    s.src = rel + '?v=' + encodeURIComponent(globalThis.APP_VERSION || '0');
    s.async = true;
    s.onload = function () { const q = pending[key] || []; pending[key] = null; q.forEach(function (f) { f(null); }); };
    s.onerror = function () { const q = pending[key] || []; pending[key] = null; q.forEach(function (f) { f(new Error('load')); }); };
    d.head.appendChild(s);
  }
  function ensureIndex(cb) {
    if (cache.index) return cb(null);
    loadScript('topic-index', 'data/topic-index.js', function (err) {
      if (!err) cache.index = globalThis.WB_TOPIC_INDEX || { subjects: {}, subjectOrder: [], totals: {} };
      cb(err);
    });
  }
  function ensureSubject(code, cb) {
    if (cache.topics[code]) return cb(null);
    const meta = cache.index && cache.index.subjects && cache.index.subjects[code];
    if (!meta || !arr(meta.topics).length) { cache.topics[code] = { subject: code, name: subjectName(code), topics: [] }; return cb(null); }
    loadScript('topic-' + code, 'data/topic-' + code + '.js', function (err) {
      if (!err) {
        const bag = globalThis.WB_TOPICS || {};
        cache.topics[code] = bag[code] || { subject: code, name: subjectName(code), topics: [] };
      }
      cb(err);
    });
  }
  function findSubjectByTopic(topicId) {
    const subs = (cache.index && cache.index.subjects) || {};
    for (const code of Object.keys(subs)) {
      if (arr(subs[code].topics).some(function (t) { return t.id === topicId; })) return subs[code];
    }
    return null;
  }
  function topicById(topicId) {
    const subs = (cache.index && cache.index.subjects) || {};
    for (const code of Object.keys(subs)) {
      if (!arr(subs[code].topics).some(function (t) { return t.id === topicId; })) continue;
      const bag = cache.topics[code];
      return bag && arr(bag.topics).find(function (t) { return t.id === topicId; });
    }
    return null;
  }
  function toolTitle(id) {
    const list = (ctxRef && ctxRef.data && ctxRef.data.tools && ctxRef.data.tools.list) || [];
    const t = list.find(function (x) { return x.id === id; });
    return t ? t.title : '工具';
  }
  function methodInfo(id) {
    const ctx = ctxRef || {};
    const own = arr(ctx.data && ctx.data.methods).find(function (m) { return m.id === id; });
    if (own) return { name: own.title || own.name || '方法', openable: true };
    const groups = arr(ctx.data && ctx.data.knowledge && ctx.data.knowledge.subjectMethods);
    for (const g of groups) {
      const hit = arr(g.items).find(function (m) { return m.id === id; });
      if (hit) return { name: hit.name || hit.title || '方法', openable: false };
    }
    return { name: '方法', openable: false };
  }
  function cardTitle(id) {
    const cards = arr(ctxRef && ctxRef.data && ctxRef.data.cards);
    const c = cards.find(function (x) { return x.id === id; });
    return c ? (c.title || '知识卡') : '知识卡';
  }
  function collectGaps(t) {
    const out = [];
    const add = function (where, gap) { arr(gap).forEach(function (g) { out.push({ where: where, text: gapText(g) }); }); };
    arr(t.dimensions).forEach(function (d) { add('维度 · ' + d.name, d.gap); });
    arr(t.entities).forEach(function (e) {
      add('对象 · ' + e.name, e.gap);
      arr(e.cells).forEach(function (c) {
        const d = arr(t.dimensions).find(function (x) { return x.id === c.dim; });
        add(e.name + ' × ' + (d ? d.name : '维度'), c.gap);
      });
    });
    arr(t.combos).forEach(function (c) { add('综合 · ' + c.name, c.gap); });
    arr(t.exam).forEach(function (x) { add('应试 · ' + x.name, x.gap); });
    arr(t.methods).forEach(function (m) { add('方法 · ' + m.name, m.gap); });
    return out;
  }
  function labelMap(t) {
    const map = {};
    arr(t.dimensions).forEach(function (x) { map[x.id] = x.name; });
    arr(t.entities).forEach(function (x) { map[x.id] = x.name; });
    arr(t.combos).forEach(function (x) { map[x.id] = x.name; });
    arr(t.exam).forEach(function (x) { map[x.id] = x.name; });
    arr(t.methods).forEach(function (x) { map[x.id] = x.name; });
    return map;
  }
  function toolsByAt(t) {
    const map = {};
    arr(t.toolEdges).forEach(function (e) {
      arr(e.at).forEach(function (at) {
        (map[at] = map[at] || []).push({ tool: e.tool, mode: e.mode, why: e.why });
      });
    });
    return map;
  }

  function refsHtml(refs, subject) {
    const r = refs || {};
    const out = [];
    arr(r.cards).forEach(function (id) {
      out.push('<button class="own-chip sm" data-action="open-card-page" data-id="' + esc(id) + '">卡 · ' + esc(cardTitle(id)) + '</button>');
    });
    arr(r.quiz).forEach(function (id, i) {
      out.push('<button class="own-chip sm" data-action="practice-one" data-id="' + esc(id) + '">题 ' + (i + 1) + ' · 开始</button>');
    });
    arr(r.figures).forEach(function (id, i) {
      out.push('<a class="own-chip sm" href="#figures/' + esc(subject || '') + '">配图 ' + (i + 1) + ' · 去图库</a>');
    });
    arr(r.methods).forEach(function (id) {
      const m = methodInfo(id);
      if (m.openable) out.push('<button class="own-chip sm" data-action="open-method" data-id="' + esc(id) + '">方法 · ' + esc(m.name) + '</button>');
      else out.push('<a class="own-chip sm" href="#subject/' + esc(subject || '') + '/methods">方法 · ' + esc(m.name) + '</a>');
    });
    if (r.method) {
      const m = methodInfo(r.method);
      if (m.openable) out.push('<button class="own-chip sm" data-action="open-method" data-id="' + esc(r.method) + '">方法 · ' + esc(m.name) + '</button>');
      else out.push('<a class="own-chip sm" href="#subject/' + esc(subject || '') + '/methods">方法 · ' + esc(m.name) + '</a>');
    }
    arr(r.tools).forEach(function (id) {
      out.push('<button class="own-chip sm" data-action="open-tool" data-id="' + esc(id) + '">工具 · ' + esc(toolTitle(id)) + '</button>');
    });
    return out.length ? '<div class="tp-refs">' + out.join('') + '</div>' : '<p class="footnote">暂未挂接卡、题、图或方法。</p>';
  }
  function gapHtml(gap) {
    const items = arr(gap).map(gapText);
    if (!items.length) return '';
    return '<div class="tp-gapbox"><b>待补</b><span>' + items.map(esc).join(' · ') + '</span></div>';
  }
  function toolsForIds(ids, byAt) {
    const seen = {};
    const out = [];
    ids.forEach(function (id) {
      arr(byAt[id]).forEach(function (x) {
        const k = x.tool + '|' + x.mode;
        if (seen[k]) return;
        seen[k] = 1;
        out.push(x);
      });
    });
    return out;
  }
  function toolBlock(list) {
    if (!list.length) return '<div class="tp-toolbox"><b>承接工具</b><span class="footnote">暂无显式工具边；缺口已登记，不硬配。</span></div>';
    return '<div class="tp-toolbox"><b>承接工具</b>' + list.map(function (x) {
      return '<div class="tp-toolrow"><span><b>' + esc(toolTitle(x.tool)) + '</b><span class="pill blue">' + esc(x.mode) + '</span></span><small>' + esc(x.why) + '</small><button class="btn small" data-action="open-tool" data-id="' + esc(x.tool) + '">打开工具</button></div>';
    }).join('') + '</div>';
  }

  function inspectHtml(ds) {
    const t = topicById(ds && ds.topic);
    if (!t) return '';
    const kind = ds.kind || 'cell';
    const subject = t.subject;
    const labels = labelMap(t);
    const byAt = toolsByAt(t);
    let title = '';
    let body = '';

    if (kind === 'cell') {
      const e = arr(t.entities).find(function (x) { return x.id === ds.entity; });
      const d = arr(t.dimensions).find(function (x) { return x.id === ds.dim; });
      if (!e || !d) return '';
      const c = arr(e.cells).find(function (x) { return x.dim === d.id; });
      title = e.name + ' × ' + d.name;
      body = '<div class="tp-dim-grid">' +
        '<div><span class="tp-k">核心问题</span><p>' + esc(d.question) + '</p></div>' +
        '<div><span class="tp-k">代数</span><p>' + esc(d.algebra) + '</p></div>' +
        '<div><span class="tp-k">图象</span><p>' + esc(d.graph) + '</p></div>' +
        '<div><span class="tp-k">易错</span><p>' + esc(d.pitfall) + '</p></div></div>' +
        (c ? '<h3>这一格怎么考</h3><p>' + esc(c.note) + '</p>' + refsHtml(c.refs, subject) + gapHtml(c.gap) +
          toolBlock(toolsForIds([e.id, d.id], byAt))
          : '<div class="tp-gapbox"><b>这一格待补</b><span>专题源只登记了对象与维度，还没有例题、卡片或缺口记录。</span></div>' +
            toolBlock(toolsForIds([e.id, d.id], byAt)));
    } else if (kind === 'entity') {
      const e = arr(t.entities).find(function (x) { return x.id === ds.id; });
      if (!e) return '';
      title = e.name;
      body = '<p>' + esc(e.role) + ' · ' + esc(e.form) + '</p>' + refsHtml(e.refs, subject) + gapHtml(e.gap) + toolBlock(toolsForIds([e.id], byAt));
    } else if (kind === 'combo' || kind === 'exam' || kind === 'method') {
      const list = kind === 'combo' ? arr(t.combos) : (kind === 'exam' ? arr(t.exam) : arr(t.methods));
      const item = list.find(function (x) { return x.id === ds.id; });
      if (!item) return '';
      title = item.name;
      const label = kind === 'combo' ? '综合专项' : (kind === 'exam' ? '应试题型' : '方法');
      body = '<div class="tp-k">' + label + '</div>';
      if (kind === 'combo') body += '<p>' + esc(item.kind) + ' · ' + esc(item.what) + '</p><div class="tp-dim-grid"><div><span class="tp-k">代数</span><p>' + esc(item.algebra) + '</p></div><div><span class="tp-k">图象</span><p>' + esc(item.graph) + '</p></div></div>';
      else if (kind === 'exam') body += '<p>' + esc(item.form) + ' · ' + esc(item.what) + '</p><ol>' + arr(item.steps).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol><div class="tp-dim-grid"><div><span class="tp-k">代数</span><p>' + esc(item.algebra) + '</p></div><div><span class="tp-k">图象</span><p>' + esc(item.graph) + '</p></div></div>';
      else body += '<p>什么时候用：' + esc(item.when) + '</p><ol>' + arr(item.steps).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
      body += refsHtml(item.refs, subject) + gapHtml(item.gap) + toolBlock(toolsForIds([item.id], byAt));
    } else {
      return '';
    }
    return '<button class="close" data-action="close-drawer">关闭</button>' +
      '<div class="kicker">专题 · ' + esc(subjectName(subject)) + '</div>' +
      '<h2>' + esc(title) + '</h2>' + body;
  }

  function pageHead(t, code) {
    const cells = arr(t.entities).flatMap(function (e) { return arr(e.cells); });
    const gaps = collectGaps(t).length;
    const filled = cells.filter(function (c) { return c && c.note && String(c.note).trim(); }).length;
    return '<div class="page-head tp-head"><div><div class="kicker">解行相应 · 专题</div><h1>' + esc(t.title) + '</h1><div class="sub">' + esc(t.summary) + '</div></div>' +
      '<div class="actions"><span class="pill teal">' + esc(ARCH_NAME[t.archetype] || t.archetype) + '</span><span class="pill">' + esc(t.volume) + '</span>' +
      '<a class="btn ghost small" href="#subject/' + esc(code) + '/topic">← 本科专题</a><a class="btn ghost small" href="#subject/' + esc(code) + '">回学科</a></div></div>' +
      '<div class="tp-meta">' +
      '<span class="pill">' + arr(t.entities).length + ' 对象</span><span class="pill">' + arr(t.dimensions).length + ' 维度</span>' +
      '<span class="pill">已填 ' + filled + '/' + cells.length + ' 格</span><span class="pill">' + arr(t.combos).length + ' 综合</span>' +
      '<span class="pill">' + arr(t.exam).length + ' 应试</span><span class="pill">' + arr(t.methods).length + ' 方法</span>' +
      '<span class="pill blue">' + arr(t.toolEdges).length + ' 工具边</span><span class="pill amber">' + gaps + ' 缺口</span></div>';
  }

  function renderDetail(t, code) {
    const dims = arr(t.dimensions);
    const ents = arr(t.entities);
    const byAt = toolsByAt(t);
    const labels = labelMap(t);
    const cells = ents.flatMap(function (e) { return arr(e.cells); });
    const toolEdgeHtml = arr(t.toolEdges).map(function (e) {
      const at = arr(e.at).map(function (id) { return labels[id] || '相关格'; });
      return '<div class="tp-edge"><div class="tp-edge-head"><b>' + esc(toolTitle(e.tool)) + '</b><span class="pill blue">' + esc(e.mode) + '</span></div>' +
        '<p>' + esc(e.why) + '</p><div class="tp-edge-at">' + at.map(function (x) { return '<span class="own-chip sm">' + esc(x) + '</span>'; }).join('') + '</div>' +
        '<button class="btn small" data-action="open-tool" data-id="' + esc(e.tool) + '">打开工具</button></div>';
    }).join('');
    const matrixRows = ents.map(function (e) {
      const cellsHtml = dims.map(function (d) {
        const c = arr(e.cells).find(function (x) { return x.dim === d.id; });
        return '<td><button class="tp-cell ' + (c ? 'has' : 'gap') + '" data-action="topic-inspect" data-topic="' + esc(t.id) + '" data-kind="cell" data-entity="' + esc(e.id) + '" data-dim="' + esc(d.id) + '"' + (c ? '' : ' title="待补格：点开只看缺口提示"') + '>' +
          (c ? esc(short(c.note, 20)) : '·') + '</button></td>';
      }).join('');
      return '<tr><th class="tp-ent"><button class="tp-ent-btn" data-action="topic-inspect" data-topic="' + esc(t.id) + '" data-kind="entity" data-id="' + esc(e.id) + '">' + esc(e.name) + '</button><small>' + esc(e.role) + '</small></th>' + cellsHtml + '</tr>';
    }).join('');
    const comboHtml = arr(t.combos).map(function (c) {
      return '<button class="tp-item" data-action="topic-inspect" data-topic="' + esc(t.id) + '" data-kind="combo" data-id="' + esc(c.id) + '"><span class="tp-item-k">' + esc(c.kind) + '</span><b>' + esc(c.name) + '</b><small>' + esc(short(c.what, 56)) + '</small></button>';
    }).join('');
    const examHtml = arr(t.exam).map(function (x) {
      return '<button class="tp-item" data-action="topic-inspect" data-topic="' + esc(t.id) + '" data-kind="exam" data-id="' + esc(x.id) + '"><span class="tp-item-k">' + esc(x.form) + '</span><b>' + esc(x.name) + '</b><small>' + esc(short(x.what, 56)) + '</small></button>';
    }).join('');
    const methodHtml = arr(t.methods).map(function (m) {
      return '<button class="tp-item" data-action="topic-inspect" data-topic="' + esc(t.id) + '" data-kind="method" data-id="' + esc(m.id) + '"><span class="tp-item-k">方法</span><b>' + esc(m.name) + '</b><small>' + esc(short(m.when, 56)) + '</small></button>';
    }).join('');
    const gaps = collectGaps(t);
    const gapHtml = gaps.length ? '<details class="card tp-gaps"><summary><b>结构缺口 ' + gaps.length + ' 条</b><span>只登记不造内容；点开看还缺什么</span><span class="fold-hint" aria-hidden="true"></span></summary><ul>' +
      gaps.map(function (g) { return '<li><span class="tp-gap-where">' + esc(g.where) + '</span><span>' + esc(g.text) + '</span></li>'; }).join('') + '</ul></details>' : '';
    return '<section class="page topic-page">' + pageHead(t, code) +
      '<div class="tp-boards">' + arr(t.boardIds).map(function (id) { return '<button class="own-chip sm" data-action="open-board" data-id="' + esc(id) + '">板块 · ' + esc(boardTitle(id)) + '</button>'; }).join('') + '</div>' +
      '<div class="card tp-matrix-card"><div class="section-title"><h2>对象 × 维度矩阵</h2><p>点有内容的格看考法与承接卡题图；写「·」的是待补格，点开只看缺口提示，不按空格海刷。</p></div>' +
      '<div class="tp-matrix-wrap"><table class="tp-matrix"><thead><tr><th class="tp-corner">对象 \\ 维度</th>' +
      dims.map(function (d) { return '<th>' + esc(d.name) + (byAt[d.id] ? '<span class="tp-tool-dot" aria-label="有工具边">工</span>' : '') + '</th>'; }).join('') +
      '</tr></thead><tbody>' + matrixRows + '</tbody></table></div>' +
      '<div class="tp-legend"><span><i class="tp-dot has"></i>已有承接</span><span><i class="tp-dot gap"></i>待补</span><span><i class="tp-dot tool"></i>有工具边</span></div></div>' +
      '<div class="tp-cols">' +
      '<div class="card tp-col"><div class="section-title"><h2>综合与专项</h2><p>' + arr(t.combos).length + ' 类组合考法</p></div><div class="tp-items">' + (comboHtml || '<p class="footnote">暂无综合专项。</p>') + '</div></div>' +
      '<div class="card tp-col"><div class="section-title"><h2>应试题型</h2><p>' + arr(t.exam).length + ' 类题型</p></div><div class="tp-items">' + (examHtml || '<p class="footnote">暂无应试题型。</p>') + '</div></div>' +
      '<div class="card tp-col"><div class="section-title"><h2>方法</h2><p>' + arr(t.methods).length + ' 条方法</p></div><div class="tp-items">' + (methodHtml || '<p class="footnote">暂无方法条目。</p>') + '</div></div>' +
      '</div>' +
      '<div class="card tp-edges"><div class="section-title"><h2>工具承接</h2><p>知识—工具桥：工具只作看图、试算、变形、解题的承接，不改内容事实源。</p></div><div class="tp-edges-grid">' +
      (toolEdgeHtml || '<p class="footnote">暂无显式工具边。</p>') + '</div></div>' +
      gapHtml +
      '<p class="footnote tp-source">结构、字段说明、引用与缺口来自 content/topics；卡片、题目、配图、方法正文仍归各自唯一源。共 ' + cells.length + ' 格。</p></section>';
  }

  function boardTitle(id) {
    const b = arr(ctxRef && ctxRef.data && ctxRef.data.knowledge && ctxRef.data.knowledge.boards).find(function (x) { return x.id === id; });
    return b ? b.title : '知识板块';
  }

  function renderOverview() {
    const order = arr(cache.index.subjectOrder).filter(function (c) { return cache.index.subjects && cache.index.subjects[c]; });
    const total = cache.index.totals || {};
    const cards = order.map(function (code) {
      const s = cache.index.subjects[code];
      return '<a class="card tp-subject-card" href="#subject/' + esc(code) + '/topic"><span class="tp-item-k">' + esc(s.name) + '</span><b>' + esc(s.name) + '专题</b><small>' + arr(s.topics).length + ' 个专题</small></a>';
    }).join('');
    return '<section class="page topic-page"><div class="page-head"><div><div class="kicker">解行相应 · 专题</div><h1>专题总览</h1><div class="sub">专题把对象、维度、综合、应试、方法与工具边收进一张可点开的矩阵；先按学科进入。</div></div><div class="actions"><span class="pill teal">' + (total.topics || 0) + ' 专题</span><span class="pill amber">' + (total.gaps || 0) + ' 缺口</span></div></div>' +
      '<div class="tp-subjects">' + (cards || '<p class="footnote">暂无专题源；先用解行相应看板块与知识卡。</p>') + '</div></section>';
  }

  function renderList(code) {
    const meta = cache.index.subjects && cache.index.subjects[code];
    const name = subjectName(code);
    const list = meta ? arr(meta.topics) : [];
    const body = list.length ? '<div class="tp-subjects">' + list.map(function (t) {
      const c = t.counts || {};
      return '<a class="card tp-topic-card" href="#topic/' + esc(t.id) + '"><span class="tp-item-k">' + esc(ARCH_NAME[t.archetype] || t.archetype) + ' · ' + esc(t.volume || '') + '</span><b>' + esc(t.title) + '</b><small>' + esc(short(t.summary, 80)) + '</small>' +
        '<span class="tp-card-meta">' + (c.entities || 0) + ' 对象 · ' + (c.dimensions || 0) + ' 维度 · ' + (c.cells || 0) + ' 格 · ' + (c.methods || 0) + ' 方法 · ' + (c.gaps || 0) + ' 缺口</span></a>';
    }).join('') + '</div>' : '<div class="card"><h3>' + esc(name) + '专题待建</h3><p class="footnote">本科专题源还没建立；先在内容线按模板立源，页面不造空壳专题。</p></div>';
    return '<section class="page topic-page"><div class="page-head"><div><div class="kicker">解行相应 · ' + esc(name) + '</div><h1>' + esc(name) + ' · 专题</h1><div class="sub">先看矩阵，再按格补卡、题、图与方法；缺口只登记，不编内容。</div></div><div class="actions"><a class="btn ghost small" href="#subject/' + esc(code) + '">回' + esc(name) + '学科</a></div></div>' + body + '</section>';
  }
  function renderMissing(msg) {
    return '<section class="page topic-page"><div class="page-head"><div><div class="kicker">专题</div><h1>' + esc(msg) + '</h1><div class="sub">从解行相应的学科页进入「专题」，或回到专题总览。</div></div><div class="actions"><a class="btn ghost small" href="#topic">专题总览</a><a class="btn ghost small" href="#knowledge">← 解行相应</a></div></div></section>';
  }
  function loadingHtml() {
    return '<section class="page topic-page"><div class="card"><p class="footnote">正在加载专题数据…</p></div></section>';
  }

  function mount(host, ctx) {
    root = host;
    ctxRef = ctx || {};
    host.dataset.wbModule = manifest.id;
    host.dataset.wbSlot = manifest.styleSlot;
    host.innerHTML = loadingHtml();
    const my = ++gen;
    const route = ctxRef.route || {};
    const still = function () { return my === gen && root === host; };
    const fail = function () { if (still()) host.innerHTML = renderMissing('专题数据加载失败'); };
    if (route.kind === 'topic' && route.topic) {
      ensureIndex(function (err) {
        if (!still()) return;
        if (err) return fail();
        const sub = findSubjectByTopic(route.topic);
        if (!sub) { host.innerHTML = renderMissing('没有这个专题'); return; }
        ensureSubject(sub.code, function (err2) {
          if (!still()) return;
          if (err2) return fail();
          const t = topicById(route.topic);
          host.innerHTML = t ? renderDetail(t, sub.code) : renderMissing('没有这个专题');
        });
      });
      return;
    }
    if (route.kind === 'topic' && route.subject) {
      ensureIndex(function (err) {
        if (!still()) return;
        if (err) return fail();
        if (!SUBJECT_NAME[route.subject] && !(cache.index.subjects && cache.index.subjects[route.subject])) { host.innerHTML = renderMissing('没有这个学科'); return; }
        host.innerHTML = renderList(route.subject);
      });
      return;
    }
    ensureIndex(function (err) {
      if (!still()) return;
      if (err) return fail();
      host.innerHTML = renderOverview();
    });
  }

  function unmount(host) {
    gen++;
    const target = host || root;
    if (target) {
      target.innerHTML = '';
      delete target.dataset.wbModule;
      delete target.dataset.wbSlot;
    }
    root = null;
  }

  WB.topicUi = { inspectHtml: inspectHtml };
  WB.register(manifest, { mount: mount, unmount: unmount });

  const hash = (globalThis.location && globalThis.location.hash) || '';
  if (WB.router && typeof globalThis.render === 'function') {
    const d = WB.router.resolve(hash);
    if (d.view === 'topic') globalThis.render();
  }
})(window.WB = window.WB || {});