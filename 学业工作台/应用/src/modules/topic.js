/* module: topic | 解行相应 · 专题视图 v2：面/注/深三层、逻辑链、对象档案/矩阵、方法与工具承接 */
(function (WB) {
  'use strict';

  const manifest = {
    id: 'topic',
    title: '专题',
    route: '#topic',
    kind: 'view',
    styleSlot: 'K1',
    data: ['topic'],
    version: '0.2.0'
  };

  const SUBJECT_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };
  const ARCH_NAME = {
    'object-dossier': '对象档案',
    'object-matrix': '对象×维度矩阵',
    'process-condition': '过程×条件',
    'method-variant': '方法×变式',
    'text-item': '篇目×考点',
    'writing-block': '写作分块'
  };
  const GAP_NAME = { card: '知识卡', figure: '配图', methodRef: '方法条目', quiz: '题源（未接）', tool: '工具', text: '文段' };
  const SLOT_KIND = { card: '卡', figure: '图', method: '方法', tool: '工具', quiz: '题', text: '文段' };
  const DEEP_LABEL = { algebra: '代数写法', graph: '图像读法', steps: '步骤', pitfalls: '易错' };

  let root = null;
  let ctxRef = null;
  let gen = 0;
  let glossEl = null;
  let glossKeydown = null;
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
  function cardById(id) {
    return arr(ctxRef && ctxRef.data && ctxRef.data.cards).find(function (x) { return x.id === id; });
  }
  function cardTitle(id) {
    const c = cardById(id);
    return c ? (c.title || '知识卡') : '知识卡';
  }
  function boardTitle(id) {
    const b = arr(ctxRef && ctxRef.data && ctxRef.data.knowledge && ctxRef.data.knowledge.boards).find(function (x) { return x.id === id; });
    return b ? b.title : '知识板块';
  }
  function collectGaps(t) {
    const out = [];
    const add = function (where, gap) { arr(gap).forEach(function (g) { out.push({ where: where, text: gapText(g) }); }); };
    arr(t.dimensions).forEach(function (d) { add('维度 · ' + d.term, d.gap); });
    arr(t.entities).forEach(function (e) {
      add('对象 · ' + e.term, e.gap);
      arr(e.cells).forEach(function (c) {
        const d = arr(t.dimensions).find(function (x) { return x.id === c.dim; });
        add(e.term + ' × ' + (d ? d.term : '维度'), c.gap);
      });
    });
    arr(t.combos).forEach(function (c) { add('综合 · ' + c.term, c.gap); });
    arr(t.exam).forEach(function (x) { add('应试 · ' + x.term, x.gap); });
    arr(t.methods).forEach(function (m) { add('方法 · ' + m.term, m.gap); });
    return out;
  }
  function labelMap(t) {
    const map = {};
    arr(t.dimensions).forEach(function (x) { map[x.id] = x.term; });
    arr(t.entities).forEach(function (x) { map[x.id] = x.term; });
    arr(t.combos).forEach(function (x) { map[x.id] = x.term; });
    arr(t.exam).forEach(function (x) { map[x.id] = x.term; });
    arr(t.methods).forEach(function (x) { map[x.id] = x.term; });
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
  function slotsByAt(t) {
    const map = {};
    arr(t.openSlots).filter(function (s) { return s.status !== 'filled'; }).forEach(function (s) {
      arr(s.at).forEach(function (at) { (map[at] = map[at] || []).push(s); });
    });
    return map;
  }
  function slotsFor(slotsAt, ids) {
    const seen = {};
    const out = [];
    ids.forEach(function (id) {
      arr(slotsAt[id]).forEach(function (s) { if (!seen[s.id]) { seen[s.id] = 1; out.push(s); } });
    });
    return out;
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
  function slotChips(list) {
    if (!list.length) return '';
    return '<span class="tp-slots">' + list.map(function (s) {
      return '<span class="tp-slot">待补：' + esc(s.name) + '<i>' + esc(SLOT_KIND[s.kind] || s.kind) + '</i></span>';
    }).join('') + '</span>';
  }
  function refsHtml(refs, subject) {
    const r = refs || {};
    const out = [];
    arr(r.cards).forEach(function (id) {
      if (!cardById(id)) return;
      out.push('<button class="own-chip sm" data-action="open-card-page" data-id="' + esc(id) + '">卡 · ' + esc(cardTitle(id)) + '</button>');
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
    return out.length ? '<div class="tp-refs">' + out.join('') + '</div>' : '';
  }
  function gapHtml(gap) {
    const items = arr(gap).map(gapText);
    if (!items.length) return '';
    return '<div class="tp-gapbox"><b>待补</b><span>' + items.map(esc).join(' · ') + '</span></div>';
  }
  function toolBlock(list) {
    if (!list.length) return '';
    return '<div class="tp-toolbox"><b>承接工具</b><span class="tp-toolrow">' + list.map(function (x) {
      return '<span class="tp-toolitem"><b>' + esc(toolTitle(x.tool)) + '</b><i class="pill blue">' + esc(x.mode) + '</i><small>' + esc(x.why) + '</small><button class="btn small" data-action="open-tool" data-id="' + esc(x.tool) + '">打开工具</button></span>';
    }).join('') + '</span></div>';
  }
  function deepBlock(deep) {
    const d = deep || {};
    const out = [];
    if (typeof d.detail === 'string' && d.detail.trim()) out.push('<p>' + esc(d.detail) + '</p>');
    ['algebra', 'graph', 'steps', 'pitfalls'].forEach(function (k) {
      const list = arr(d[k]);
      if (!list.length) return;
      out.push('<div class="tp-deep-sec"><span class="tp-k">' + DEEP_LABEL[k] + '</span><ul>' + list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>');
    });
    return out.length ? '<div class="tp-deep">' + out.join('') + '</div>' : '';
  }
  function deepButton(kind, topicId, id, extra) {
    const ex = extra || {};
    let attrs = ' data-action="topic-inspect" data-topic="' + esc(topicId) + '" data-kind="' + esc(kind) + '"';
    if (kind === 'cell') attrs += ' data-entity="' + esc(ex.entity) + '" data-dim="' + esc(ex.dim) + '"';
    else attrs += ' data-id="' + esc(id) + '"';
    return '<button class="tp-more" ' + attrs + ' title="深读：定义、步骤与易错" aria-label="深读详情">⋯</button>';
  }
  function glossAttrs(text) {
    return text ? ' class="tp-has-gloss" data-gloss="' + esc(text) + '" tabindex="0"' : '';
  }

  function inspectHtml(ds) {
    const t = topicById(ds && ds.topic);
    if (!t) return '';
    const kind = ds.kind || 'cell';
    const subject = t.subject;
    const byAt = toolsByAt(t);
    const slotsAt = slotsByAt(t);
    let title = '', sub = '', gloss = '', body = '', ids = [];

    if (kind === 'dimension') {
      const d = arr(t.dimensions).find(function (x) { return x.id === ds.id; });
      if (!d) return '';
      title = d.term; sub = d.sym || ''; gloss = d.gloss || '';
      body = deepBlock(d.deep) + refsHtml(d.refs, subject) + gapHtml(d.gap);
      ids = [d.id];
    } else if (kind === 'entity') {
      const e = arr(t.entities).find(function (x) { return x.id === ds.id; });
      if (!e) return '';
      title = e.term; sub = (e.role || '') + (e.sym ? ' · ' + e.sym : ''); gloss = e.gloss || '';
      body = deepBlock(e.deep) + refsHtml(e.refs, subject) + gapHtml(e.gap);
      ids = [e.id];
    } else if (kind === 'cell') {
      const e = arr(t.entities).find(function (x) { return x.id === ds.entity; });
      const d = arr(t.dimensions).find(function (x) { return x.id === ds.dim; });
      if (!e || !d) return '';
      const c = arr(e.cells).find(function (x) { return x.dim === d.id; });
      title = e.term + ' × ' + d.term;
      sub = e.sym ? e.sym + ' · ' + d.term : d.term;
      gloss = (c && c.gloss) || d.gloss || '';
      body = (c ? '<p class="tp-deep-lead">' + esc(c.line) + '</p>' + refsHtml(c.refs, subject) + gapHtml(c.gap) : '<div class="tp-gapbox"><b>这一格待补</b><span>专题源只登记了对象与维度，未填该格。</span></div>') +
        (d.deep ? '<div class="tp-deep-sec"><span class="tp-k">维度深读 · ' + esc(d.term) + '</span>' + deepBlock(d.deep) + '</div>' : '') +
        (d.refs ? refsHtml(d.refs, subject) : '') + gapHtml(d.gap);
      ids = [e.id, d.id];
    } else if (kind === 'combo' || kind === 'exam' || kind === 'method') {
      const list = kind === 'combo' ? arr(t.combos) : (kind === 'exam' ? arr(t.exam) : arr(t.methods));
      const item = list.find(function (x) { return x.id === ds.id; });
      if (!item) return '';
      title = item.term;
      const label = kind === 'combo' ? '综合专项' : (kind === 'exam' ? '应试题型 · ' + (item.form || '') : '方法');
      sub = item.sym || (kind === 'combo' ? (item.kind || '') : (kind === 'exam' ? (item.form || '') : ''));
      gloss = item.gloss || '';
      body = '';
      if (kind === 'method' && arr(item.steps).length) body += '<div class="tp-deep-sec"><span class="tp-k">面层步骤</span><ol>' + arr(item.steps).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>';
      body += '<div class="tp-kicker-line">' + esc(label) + '</div>' + deepBlock(item.deep) + refsHtml(item.refs, subject) + gapHtml(item.gap);
      ids = [item.id];
    } else return '';

    const toolList = toolsForIds(ids, byAt);
    const slotList = slotsFor(slotsAt, ids);
    return '<button class="close" data-action="close-drawer">关闭</button>' +
      '<div class="kicker">专题 · ' + esc(subjectName(subject)) + '</div>' +
      '<h2>' + esc(title) + '</h2>' +
      (sub ? '<p class="tp-deep-sub">' + esc(sub) + '</p>' : '') +
      (gloss ? '<p class="tp-deep-gloss">' + esc(gloss) + '</p>' : '') +
      body + slotChips(slotList) + toolBlock(toolList);
  }

  function pageHead(t, code) {
    const cells = arr(t.entities).flatMap(function (e) { return arr(e.cells); });
    const gaps = collectGaps(t).length;
    const openSlots = arr(t.openSlots).filter(function (s) { return s.status !== 'filled'; }).length;
    const filled = cells.filter(function (c) { return c && c.line && String(c.line).trim(); }).length;
    return '<div class="page-head tp-head"><div><div class="kicker">解行相应 · 专题</div><h1>' + esc(t.title) + '</h1><div class="sub">' + esc(t.summary) + '</div></div>' +
      '<div class="actions"><span class="pill teal">' + esc(ARCH_NAME[t.archetype] || t.archetype) + '</span><span class="pill">' + esc(t.volume) + '</span>' +
      '<a class="btn ghost small" href="#subject/' + esc(code) + '/topic">← 本科专题</a><a class="btn ghost small" href="#subject/' + esc(code) + '">回学科</a></div></div>' +
      '<div class="tp-meta">' +
      (arr(t.entities).length ? '<span class="pill">' + arr(t.entities).length + ' 对象</span>' : '') +
      (arr(t.dimensions).length ? '<span class="pill">' + arr(t.dimensions).length + ' 维度</span>' : '') +
      (cells.length ? '<span class="pill">已填 ' + filled + '/' + cells.length + ' 格</span>' : '') +
      '<span class="pill">' + arr(t.combos).length + ' 综合</span><span class="pill">' + arr(t.exam).length + ' 应试</span><span class="pill">' + arr(t.methods).length + ' 方法</span>' +
      (arr(t.toolEdges).length ? '<span class="pill blue">' + arr(t.toolEdges).length + ' 工具边</span>' : '') +
      '<span class="pill amber">' + gaps + ' 缺口</span>' +
      (openSlots ? '<span class="pill amber">' + openSlots + ' 待补槽位</span>' : '') + '</div>';
  }

  function chainBar(t) {
    const chain = arr(t.chain);
    if (!chain.length) return '';
    return '<div class="card tp-chain-card"><div class="section-title"><h2>逻辑链</h2><p data-ex>从题面到结论的主推理顺序；点条目右上「⋯」或右键看深读。</p></div>' +
      '<ol class="tp-chain">' + chain.map(function (s, i) {
        return '<li><span class="tp-chain-n">' + (i + 1) + '</span><span class="tp-chain-t">' + esc(s) + '</span></li>';
      }).join('') + '</ol></div>';
  }

  function dimCard(t, d, byAt, slotsAt) {
    const toolList = toolsForIds([d.id], byAt);
    const slotList = slotsFor(slotsAt, [d.id]);
    return '<div class="card tp-dimcard" data-tp-deep data-topic="' + esc(t.id) + '" data-kind="dimension" data-id="' + esc(d.id) + '">' +
      '<div class="tp-dimhead"><span class="tp-term tp-has-gloss" data-gloss="' + esc(d.gloss || '') + '" tabindex="0">' + esc(d.term) + '</span>' +
      (d.sym ? '<code class="tp-sym">' + esc(d.sym) + '</code>' : '') + deepButton('dimension', t.id, d.id) + '</div>' +
      '<p class="tp-glossline">' + esc(d.gloss || '') + '</p>' +
      (toolList.length ? '<div class="tp-tool-dots">' + toolList.map(function (x) { return '<span class="tp-tool-dot">' + esc(x.mode) + '</span>'; }).join('') + '</div>' : '') +
      slotChips(slotList) + '</div>';
  }

  function dossierCard(t, e, dims, byAt, slotsAt) {
    const rows = dims.map(function (d) {
      const c = arr(e.cells).find(function (x) { return x.dim === d.id; });
      const slotList = slotsFor(slotsAt, [e.id, d.id]);
      const toolList = toolsForIds([e.id, d.id], byAt);
      const line = c ? c.line : '·';
      const gloss = (c && c.gloss) || d.gloss || '';
      return '<div class="tp-row ' + (c ? 'has' : 'gap') + '" data-tp-deep data-topic="' + esc(t.id) + '" data-kind="cell" data-entity="' + esc(e.id) + '" data-dim="' + esc(d.id) + '">' +
        '<span class="tp-row-k">' + esc(d.term) + (d.sym ? ' <code>' + esc(d.sym) + '</code>' : '') + '</span>' +
        '<span class="tp-row-v ' + (gloss ? 'tp-has-gloss' : '') + '"' + (gloss ? ' data-gloss="' + esc(gloss) + '" tabindex="0"' : '') + '>' + esc(line) + '</span>' +
        '<span class="tp-row-tools">' + toolList.map(function (x) { return '<i class="tp-tool-dot">' + esc(x.mode) + '</i>'; }).join('') + slotChips(slotList) + '</span>' +
        deepButton('cell', t.id, '', { entity: e.id, dim: d.id }) + '</div>';
    }).join('');
    return '<article class="card tp-dossier" data-tp-deep data-topic="' + esc(t.id) + '" data-kind="entity" data-id="' + esc(e.id) + '">' +
      '<header class="tp-dossier-head"><span class="tp-term tp-has-gloss" data-gloss="' + esc(e.gloss || '') + '" tabindex="0">' + esc(e.term) + '</span>' +
      (e.sym ? '<code class="tp-sym">' + esc(e.sym) + '</code>' : '') + '<span class="pill">' + esc(e.role) + '</span>' + deepButton('entity', t.id, e.id) + '</header>' +
      '<p class="tp-glossline">' + esc(e.gloss || '') + '</p>' +
      '<div class="tp-rows">' + rows + '</div></article>';
  }

  function matrixTable(t, dims, ents, byAt, slotsAt) {
    const head = dims.map(function (d) {
      return '<th><span class="tp-has-gloss" data-gloss="' + esc(d.gloss || '') + '" tabindex="0">' + esc(d.term) + '</span>' + (byAt[d.id] ? '<span class="tp-tool-dot" aria-label="有工具边">工</span>' : '') + '</th>';
    }).join('');
    const body = ents.map(function (e) {
      const cells = dims.map(function (d) {
        const c = arr(e.cells).find(function (x) { return x.dim === d.id; });
        const line = c ? c.line : '·';
        const gloss = (c && c.gloss) || d.gloss || '';
        return '<td><button class="tp-cell ' + (c ? 'has' : 'gap') + (gloss ? ' tp-has-gloss' : '') + '" data-tp-deep data-action="topic-inspect" data-topic="' + esc(t.id) + '" data-kind="cell" data-entity="' + esc(e.id) + '" data-dim="' + esc(d.id) + '"' + (gloss ? ' data-gloss="' + esc(gloss) + '"' : '') + '>' + esc(short(line, 22)) + '</button></td>';
      }).join('');
      return '<tr><th class="tp-ent" data-tp-deep data-topic="' + esc(t.id) + '" data-kind="entity" data-id="' + esc(e.id) + '"><span class="tp-ent-btn tp-has-gloss" data-gloss="' + esc(e.gloss || '') + '" tabindex="0">' + esc(e.term) + '</span><small>' + esc(e.role) + (e.sym ? ' · ' + esc(e.sym) : '') + '</small>' + deepButton('entity', t.id, e.id) + '</th>' + cells + '</tr>';
    }).join('');
    return '<div class="card tp-matrix-card"><div class="section-title"><h2>对象 × 维度矩阵</h2><p data-ex>悬停看白话注，点格或右键看深读；点右上「⋯」只看这一项的来源。</p></div>' +
      '<div class="tp-matrix-wrap"><table class="tp-matrix"><thead><tr><th class="tp-corner">对象 \\ 维度</th>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="tp-legend"><span><i class="tp-dot has"></i>已有承接</span><span><i class="tp-dot gap"></i>待补</span><span><i class="tp-dot tool"></i>有工具边</span></div></div>';
  }

  function itemCard(t, kind, item, byAt, slotsAt) {
    const tag = kind === 'combo' ? (item.kind || '综合') : (kind === 'exam' ? (item.form || '题型') : '方法');
    const toolList = toolsForIds([item.id], byAt);
    const slotList = slotsFor(slotsAt, [item.id]);
    const steps = kind === 'method' ? arr(item.steps) : [];
    return '<div class="tp-item tp-item-' + kind + '" data-tp-deep data-topic="' + esc(t.id) + '" data-kind="' + esc(kind) + '" data-id="' + esc(item.id) + '">' +
      '<div class="tp-item-head"><span class="tp-item-k">' + esc(tag) + '</span>' + deepButton(kind, t.id, item.id) + '</div>' +
      '<div class="tp-item-title"><span class="tp-term tp-has-gloss" data-gloss="' + esc(item.gloss || '') + '" tabindex="0">' + esc(item.term) + '</span>' + (item.sym ? '<code class="tp-sym">' + esc(item.sym) + '</code>' : '') + '</div>' +
      '<p class="tp-glossline">' + esc(item.gloss || '') + '</p>' +
      (steps.length ? '<ol class="tp-steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : '') +
      (toolList.length ? '<div class="tp-tool-dots">' + toolList.map(function (x) { return '<span class="tp-tool-dot">' + esc(x.mode) + '</span>'; }).join('') + '</div>' : '') +
      slotChips(slotList) + '</div>';
  }

  function renderDetail(t, code) {
    const dims = arr(t.dimensions);
    const ents = arr(t.entities);
    const byAt = toolsByAt(t);
    const slotsAt = slotsByAt(t);
    const labels = labelMap(t);
    const cells = ents.flatMap(function (e) { return arr(e.cells); });
    let body = '';

    if (ents.length && dims.length && t.archetype === 'object-matrix') {
      body += matrixTable(t, dims, ents, byAt, slotsAt);
    } else if (ents.length && dims.length) {
      const mainEntities = ents.filter(function (e) { return (e.level || 'core') === 'core'; });
      const minorEntities = ents.filter(function (e) { return e.level === 'minor'; });
      body += '<div class="card tp-card"><div class="section-title"><h2>对象档案</h2><p>' + esc(ARCH_NAME[t.archetype] || '对象档案') + '：每个对象纵向过维度；悬停看白话注，右键或「⋯」看深读。</p></div>' +
        '<div class="tp-dossiers">' + mainEntities.map(function (e) { return dossierCard(t, e, dims, byAt, slotsAt); }).join('') + '</div>' +
        (minorEntities.length ? '<details class="tp-minor"><summary><b>次要对象 ' + minorEntities.length + ' 个</b><span>一次、反比例、对勾等，默认收起</span></summary><div class="tp-dossiers">' + minorEntities.map(function (e) { return dossierCard(t, e, dims, byAt, slotsAt); }).join('') + '</div></details>' : '') +
        '</div>';
    } else if (dims.length) {
      const coreDims = dims.filter(function (d) { return (d.level || 'core') === 'core'; });
      const minorDims = dims.filter(function (d) { return d.level === 'minor'; });
      body += '<div class="card tp-card"><div class="section-title"><h2>' + esc(ARCH_NAME[t.archetype] || '维度') + '</h2><p data-ex>先看面层术语与一句话注；右键「⋯」看定义、步骤与易错。</p></div>' +
        '<div class="tp-dimgrid">' + coreDims.map(function (d) { return dimCard(t, d, byAt, slotsAt); }).join('') + '</div>' +
        (minorDims.length ? '<details class="tp-minor"><summary><b>次要维度 ' + minorDims.length + ' 个</b></summary><div class="tp-dimgrid">' + minorDims.map(function (d) { return dimCard(t, d, byAt, slotsAt); }).join('') + '</div></details>' : '') +
        '</div>';
    }

    if (t.archetype === 'method-variant') {
      body += '<div class="card tp-card"><div class="section-title"><h2>方法</h2><p>' + arr(t.methods).length + ' 条方法；先看适用信号，再按步骤做。</p></div><div class="tp-items tp-items-2">' + arr(t.methods).map(function (m) { return itemCard(t, 'method', m, byAt, slotsAt); }).join('') + '</div></div>';
    }

    const combos = arr(t.combos).map(function (c) { return itemCard(t, 'combo', c, byAt, slotsAt); }).join('');
    const exams = arr(t.exam).map(function (x) { return itemCard(t, 'exam', x, byAt, slotsAt); }).join('');
    const methods = t.archetype === 'method-variant' ? '' : arr(t.methods).map(function (m) { return itemCard(t, 'method', m, byAt, slotsAt); }).join('');
    if (combos || exams || methods) {
      body += '<div class="tp-cols' + (combos && exams && methods ? '' : ' tp-cols-2') + '">' +
        (combos ? '<div class="card tp-col" data-px-id="tp-col-combo" data-px-name="综合与专项"><div class="section-title"><h2>综合与专项</h2><p>' + arr(t.combos).length + ' 类组合考法</p></div><div class="tp-items">' + combos + '</div></div>' : '') +
        (exams ? '<div class="card tp-col" data-px-id="tp-col-exam" data-px-name="应试题型"><div class="section-title"><h2>应试题型</h2><p>' + arr(t.exam).length + ' 类题型</p></div><div class="tp-items">' + exams + '</div></div>' : '') +
        (methods ? '<div class="card tp-col" data-px-id="tp-col-method" data-px-name="方法"><div class="section-title"><h2>方法</h2><p>' + arr(t.methods).length + ' 条方法</p></div><div class="tp-items">' + methods + '</div></div>' : '') +
        '</div>';
    }

    const openSlots = arr(t.openSlots).filter(function (s) { return s.status !== 'filled'; });
    const slotsHtml = openSlots.length ? '<details class="card tp-gaps tp-slots-card"><summary><b>待补槽位 ' + openSlots.length + ' 个</b><span>内容 / 资源 / 方法 / 工具按栏目名回填</span><span class="fold-hint" aria-hidden="true"></span></summary><ul>' +
      openSlots.map(function (s) {
        const at = arr(s.at).map(function (id) { return labels[id] || '相关条目'; }).join('、');
        return '<li><span class="tp-gap-where">' + esc(SLOT_KIND[s.kind] || s.kind) + '</span><span>待补：' + esc(s.name) + '（' + esc(at) + '）</span></li>';
      }).join('') + '</ul></details>' : '';

    const gaps = collectGaps(t);
    const gapHtml = gaps.length ? '<details class="card tp-gaps"><summary><b>结构缺口 ' + gaps.length + ' 条</b><span>只登记不造内容；点开看还缺什么</span><span class="fold-hint" aria-hidden="true"></span></summary><ul>' +
      gaps.map(function (g) { return '<li><span class="tp-gap-where">' + esc(g.where) + '</span><span>' + esc(g.text) + '</span></li>'; }).join('') + '</ul></details>' : '';

    const toolEdgeHtml = arr(t.toolEdges).map(function (e) {
      const at = arr(e.at).map(function (id) { return labels[id] || '相关条目'; });
      return '<div class="tp-edge"><div class="tp-edge-head"><b>' + esc(toolTitle(e.tool)) + '</b><span class="pill blue">' + esc(e.mode) + '</span></div>' +
        '<p>' + esc(e.why) + '</p><div class="tp-edge-at">' + at.map(function (x) { return '<span class="own-chip sm">' + esc(x) + '</span>'; }).join('') + '</div>' +
        '<button class="btn small" data-action="open-tool" data-id="' + esc(e.tool) + '">打开工具</button></div>';
    }).join('');

    return '<section class="page topic-page">' + pageHead(t, code) +
      '<div class="tp-boards">' + arr(t.boardIds).map(function (id) { return '<button class="own-chip sm" data-action="open-board" data-id="' + esc(id) + '">板块 · ' + esc(boardTitle(id)) + '</button>'; }).join('') + '</div>' +
      chainBar(t) + body +
      '<div class="card tp-edges"><div class="section-title"><h2>工具承接</h2><p data-ex>知识—工具桥：工具只作看图、试算、变形、解题的承接，不改内容事实源。</p></div><div class="tp-edges-grid">' +
      (toolEdgeHtml || '<p class="footnote">暂无显式工具边。</p>') + '</div></div>' +
      slotsHtml + gapHtml +
      '<p class="footnote tp-source">结构、面/注/深字段、引用与缺口来自 content/topics；卡片、配图、方法正文仍归各自唯一源。共 ' + cells.length + ' 格。</p></section>';
  }

  function renderOverview() {
    const order = arr(cache.index.subjectOrder).filter(function (c) { return cache.index.subjects && cache.index.subjects[c]; });
    const total = cache.index.totals || {};
    const cards = order.map(function (code) {
      const s = cache.index.subjects[code];
      const topics = arr(s.topics);
      const gapSum = topics.reduce(function (n, t) { return n + Number((t.counts && t.counts.gaps) || 0); }, 0);
      const methodSum = topics.reduce(function (n, t) { return n + Number((t.counts && t.counts.methods) || 0); }, 0);
      const rows = topics.slice(0, 5).map(function (t) {
        const gap = Number((t.counts && t.counts.gaps) || 0);
        return '<span class="tp-mini-row"><i>' + esc(t.title) + '</i><em>' + gap + ' 缺口</em></span>';
      }).join('');
      const rest = topics.length > 5 ? '<span class="tp-mini-more">还有 ' + (topics.length - 5) + ' 个专题</span>' : '';
      return '<a class="card tp-subject-card" href="#subject/' + esc(code) + '/topic">' +
        '<span class="tp-subject-head"><b>' + esc(s.name) + '专题</b><span class="pill">' + topics.length + ' 专题</span></span>' +
        '<span class="tp-mini-list">' + (rows || '<span class="footnote">暂无专题</span>') + rest + '</span>' +
        '<span class="tp-subject-foot"><span>' + methodSum + ' 方法</span><span>' + gapSum + ' 缺口</span><b>进入专题 →</b></span></a>';
    }).join('');
    return '<section class="page topic-page"><div class="page-tools has-lead"><div class="page-tools-lead"><b>专题总览</b><span class="pill teal">' + (total.topics || 0) + ' 专题</span><span class="pill amber">' + (total.gaps || 0) + ' 缺口</span><span class="tp-intro" data-ex>专题把对象、维度、综合、应试、方法与工具边收进可点开的结构；面上只放术语与短句，白话注悬停看，深读右键看。</span></div></div>' +
      '<div class="tp-subjects">' + (cards || '<p class="footnote">暂无专题源；先用解行相应看板块与知识卡。</p>') + '</div></section>';
  }

  function renderList(code) {
    const meta = cache.index.subjects && cache.index.subjects[code];
    const name = subjectName(code);
    const list = meta ? arr(meta.topics) : [];
    const body = list.length ? '<div class="tp-subjects">' + list.map(function (t) {
      const c = t.counts || {};
      return '<a class="card tp-topic-card" href="#topic/' + esc(t.id) + '"><span class="tp-item-k">' + esc(ARCH_NAME[t.archetype] || t.archetype) + ' · ' + esc(t.volume || '') + '</span><b>' + esc(t.title) + '</b><small>' + esc(short(t.summary, 90)) + '</small>' +
        '<span class="tp-card-meta">' + (c.entities || 0) + ' 对象 · ' + (c.dimensions || 0) + ' 维度 · ' + (c.cells || 0) + ' 格 · ' + (c.methods || 0) + ' 方法 · ' + (c.gaps || 0) + ' 缺口</span></a>';
    }).join('') + '</div>' : '<div class="card"><h3>' + esc(name) + '专题待建</h3><p class="footnote">本科专题源还没建立；先在内容线按模板立源，页面不造空壳专题。</p></div>';
    return '<section class="page topic-page"><div class="page-head"><div><div class="kicker">解行相应 · ' + esc(name) + '</div><h1>' + esc(name) + ' · 专题</h1><div class="sub" data-ex>先看结构，再按条目补卡、图与方法；缺口只登记，不编内容。</div></div><div class="actions"><a class="btn ghost small" href="#subject/' + esc(code) + '">回' + esc(name) + '学科</a></div></div>' + body + '</section>';
  }
  function renderMissing(msg) {
    return '<section class="page topic-page"><div class="page-head"><div><div class="kicker">专题</div><h1>' + esc(msg) + '</h1><div class="sub" data-ex>从解行相应的学科页进入「专题」，或回到专题总览。</div></div><div class="actions"><a class="btn ghost small" href="#topic">专题总览</a><a class="btn ghost small" href="#knowledge">← 解行相应</a></div></div></section>';
  }
  function loadingHtml() {
    return '<section class="page topic-page"><div class="card"><p class="footnote">正在加载专题数据…</p></div></section>';
  }

  function ensureGloss() {
    if (glossEl) return glossEl;
    const d = globalThis.document;
    glossEl = d.createElement('div');
    glossEl.className = 'tp-gloss';
    glossEl.id = 'tpGloss';
    glossEl.setAttribute('role', 'tooltip');
    glossEl.hidden = true;
    d.body.appendChild(glossEl);
    return glossEl;
  }
  function hideGloss() {
    if (glossEl) { glossEl.hidden = true; glossEl.style.opacity = '0'; }
  }
  function showGloss(text, x, y) {
    if (!text) return;
    const el = ensureGloss();
    el.textContent = text;
    el.hidden = false;
    el.style.opacity = '1';
    const pad = 12;
    const vw = globalThis.innerWidth || 1024;
    const vh = globalThis.innerHeight || 768;
    const rect = el.getBoundingClientRect();
    const w = rect.width || 240;
    const h = rect.height || 44;
    let left = x + pad;
    let top = y - h - pad;
    if (left + w > vw - pad) left = Math.max(pad, vw - w - pad);
    if (top < pad) top = Math.min(vh - h - pad, y + pad + 8);
    el.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  }
  function bindInteractions(host) {
    let active = null;
    const showFromEl = function (el, x, y) {
      const text = el.getAttribute('data-gloss');
      if (!text) return;
      active = el;
      showGloss(text, x, y);
    };
    const onOver = function (ev) {
      const el = ev.target.closest && ev.target.closest('[data-gloss]');
      if (!el || !host.contains(el)) return;
      showFromEl(el, ev.clientX || 0, ev.clientY || 0);
    };
    const onMove = function (ev) {
      if (!active || !glossEl || glossEl.hidden) return;
      showGloss(active.getAttribute('data-gloss'), ev.clientX || 0, ev.clientY || 0);
    };
    const onOut = function (ev) {
      const el = ev.target.closest && ev.target.closest('[data-gloss]');
      if (!el) return;
      const to = ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest('[data-gloss]');
      if (to === el) return;
      active = null;
      hideGloss();
    };
    const onFocus = function (ev) {
      const el = ev.target.closest && ev.target.closest('[data-gloss]');
      if (!el || !host.contains(el)) return;
      const r = el.getBoundingClientRect();
      showFromEl(el, r.left + Math.min(r.width, 120), r.top);
    };
    const onBlur = function (ev) {
      if (!host.contains(ev.relatedTarget)) { active = null; hideGloss(); }
    };
    const onClick = function (ev) {
      const el = ev.target.closest && ev.target.closest('[data-gloss]');
      if (!el) return;
      if (glossEl && !glossEl.hidden && active === el) { active = null; hideGloss(); return; }
      showFromEl(el, ev.clientX || 0, ev.clientY || 0);
    };
    const onContext = function (ev) {
      const zone = ev.target.closest && ev.target.closest('[data-tp-deep]');
      if (!zone) return;
      const btn = zone.matches('[data-action="topic-inspect"]') ? zone : zone.querySelector('[data-action="topic-inspect"]');
      if (!btn) return;
      ev.preventDefault();
      hideGloss();
      btn.click();
    };
    host.addEventListener('pointerover', onOver);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerout', onOut);
    host.addEventListener('focusin', onFocus);
    host.addEventListener('focusout', onBlur);
    host.addEventListener('click', onClick);
    host.addEventListener('contextmenu', onContext);
    const onKey = function (ev) { if (ev.key === 'Escape') { active = null; hideGloss(); } };
    const d = globalThis.document;
    if (d) d.addEventListener('keydown', onKey);
    glossKeydown = onKey;
    host.__tpCleanup = function () {
      if (d) d.removeEventListener('keydown', onKey);
      host.removeEventListener('pointerover', onOver);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerout', onOut);
      host.removeEventListener('focusin', onFocus);
      host.removeEventListener('focusout', onBlur);
      host.removeEventListener('click', onClick);
      host.removeEventListener('contextmenu', onContext);
    };
  }

  function mount(host, ctx) {
    root = host;
    ctxRef = ctx || {};
    host.dataset.wbModule = manifest.id;
    host.dataset.wbSlot = manifest.styleSlot;
    host.innerHTML = loadingHtml();
    bindInteractions(host);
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
    if (target && target.__tpCleanup) target.__tpCleanup();
    hideGloss();
    if (glossEl && glossEl.parentNode) glossEl.parentNode.removeChild(glossEl);
    glossEl = null;
    if (glossKeydown && globalThis.document) globalThis.document.removeEventListener('keydown', glossKeydown);
    glossKeydown = null;
    const el = target || root;
    if (el) {
      el.innerHTML = '';
      delete el.dataset.wbModule;
      delete el.dataset.wbSlot;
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