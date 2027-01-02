(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};

  function arr(v) { return Array.isArray(v) ? v : []; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function norm(s) {
    return String(s == null ? '' : s).replace(/[\s·・,，。.、:：;；()（）【】\[\]「」“”"'\-_/]/g, '').toLowerCase();
  }
  function round5(n) { return Math.max(5, Math.round((Number(n) || 0) / 5) * 5); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function firstTitles(list, n) {
    return arr(list).slice(0, n).map(function (x) { return typeof x === 'string' ? x : (x && (x.title || x.name || x.k)) || ''; }).filter(Boolean);
  }
  function resourceList(secId) {
    var all = root.WB_RESOURCES || {};
    var out = [];
    Object.keys(all).forEach(function (k) {
      var r = all[k];
      if (r && r.sectionId === secId && r.url) out.push(r);
    });
    return out.slice(0, 4);
  }
  function examRowOf(code) {
    var rows = ((root.WB_FINAL_EXAM || {}).progress || {}).rows || [];
    return rows.find(function (r) { return r && r.code === code; }) || null;
  }
  function linkedSectionId(title, lookup, subjectCode) {
    var n = norm(title);
    if (!n) return '';
    var hit = lookup.list.find(function (r) {
      if (r.sub.code !== subjectCode) return false;
      var t = norm(r.sec.title || '');
      return t && (t === n || t.indexOf(n) >= 0 || n.indexOf(t) >= 0);
    });
    return hit ? hit.id : '';
  }

  function compute(secId, opts) {
    opts = opts || {};
    var sel = WB.LearningSelectors;
    if (!sel || !secId) return null;
    var ctx = opts.ctx || sel.gather({});
    var lookup = sel.sectionLookup(ctx);
    var rec = lookup.byId[secId];
    if (!rec) return null;
    var pack = sel.prepPack(secId, { _ctx: ctx }) || {};
    var ss = sel.sectionState(secId, { _ctx: ctx }) || {};
    var support = sel.sectionSupport ? sel.sectionSupport(ctx, secId) : { supported: true, reason: '', code: rec.sub.code };
    var code = rec.sub.code;
    var sec = rec.sec || {};
    var subjectName = (rec.sub && rec.sub.name) || code;
    var chapterTitle = (pack.chapter && pack.chapter.title) || (rec.ch && rec.ch.title) || '';
    var title = sec.title || sec.no || '';
    var rawNodes = arr(pack.nodes).filter(function (n) {
      if (!n || !n.k) return false;
      var nk = norm(n.k);
      return nk && nk !== norm(title) && nk !== norm(sec.no || '');
    }).map(function (n) { return { k: String(n.k), v: String(n.v || '') }; });
    var cards = arr(pack.cards);
    var labs = arr(pack.labs);
    var labScope = labs.some(function (l) { return l && l.scope === '本节'; }) ? '本节' : (labs.length ? '本章' : '');
    var errors = arr(pack.errors);
    var up = arr(pack.up);
    var down = arr(pack.down);
    var methods = arr(pack.methods);
    var resources = resourceList(secId);
    var shardLoaded = support.supported && !!(ctx.shards && ctx.shards[code]);
    var indexPending = !!(support.supported && !shardLoaded);
    var types = arr(ss.types).map(function (t) {
      return { id: t.id, name: t.name, count: Number(t.count) || 0, passed: Number(t.passed) || 0, attempted: Number(t.attempted) || 0, done: !!t.done, canPractice: !!t.canPractice };
    });
    var activeCount = types.reduce(function (n, t) { return n + t.count; }, 0);
    var typeCount = types.length || arr(pack.types).length;
    var passedTypes = types.filter(function (t) { return t.done; }).length;
    var activeTypes = types.filter(function (t) { return t.count > 0; });
    var indexedCount = Number(pack.questionCount) || 0;
    var stateLabel = (ss && ss.label) || '未学';
    var examRow = examRowOf(code);
    var ls = WB.learningState;
    var pos = ls && ls.getPos ? ls.getPos(code) : null;
    var posSource = ls && ls.posSource ? ls.posSource(code) : '';
    var isBaseline = !!(examRow && examRow.secId === secId);
    var isAtPos = !!(pos && pos.ci === rec.ci && pos.si === rec.si);
    var posTitle = ls && ls.describePos ? ((ls.describePos(code) || {}).sectionTitle || '') : '';
    var isLanguage = support.reason === 'subject' && (code === 'YW' || code === 'YY');

    var nodeMinutes = rawNodes.length ? clamp(round5(rawNodes.length * 2.4), 5, 16) : 0;
    var cardMinutes = cards.length ? clamp(round5(cards.length * 1.5), 3, 8) : 0;
    var practiceMinutes = 0;
    if (!isLanguage) {
      if (activeCount > 0) practiceMinutes = activeCount <= 3 ? 5 : activeCount <= 8 ? 10 : activeCount <= 15 ? 12 : 15;
      else practiceMinutes = support.supported ? 5 : (shardLoaded ? 5 : 0);
    }
    var labMinutes = labs.length ? 5 : 0;
    var total = round5(3 + nodeMinutes + cardMinutes + practiceMinutes + labMinutes + 3);
    total = clamp(total, 15, 45);
    var preview = total <= 25 ? 8 : 10;

    var steps = [];
    steps.push({ key: 'orient', label: '定向', minutes: 3, text: '先看这一节在「' + (chapterTitle || subjectName) + '」里的位置，知道它接在哪一节后面；今天只处理这一节。' });
    if (isLanguage) {
      steps.push({ key: 'orient-line', label: '换线', minutes: 2, text: '语文和英语不按教材节建学习块；在这里看定位和节点，真正推进去必背、模板和题型线。' });
      if (nodeMinutes) steps.push({ key: 'nodes', label: '看节点', minutes: Math.min(nodeMinutes, 12), text: '逐个看 ' + rawNodes.length + ' 个节点' + (rawNodes[0] ? '（先抓「' + rawNodes[0].k + '」）' : '') + '，能合上书说出大意。' });
      steps.push({ key: 'close', label: '收口', minutes: 2, text: '写下今天要背的篇目或要练的题型，再选真实状态收口。' });
    } else {
      if (rawNodes.length) {
        steps.push({ key: 'nodes', label: '过节点', minutes: nodeMinutes, text: '逐个看 ' + rawNodes.length + ' 个节点，合上书能说出大意；说不出来的点记一句，不急着全记住。' });
      } else {
        steps.push({ key: 'nodes', label: '补节点', minutes: 3, text: '本节节点表为空：直接看教材对应小节或下方实验/卡片，不在这里空转。' });
      }
      if (cardMinutes) {
        steps.push({ key: 'cards', label: '看卡', minutes: cardMinutes, text: '先看 ' + cards.length + ' 张关联卡' + (cards.length ? '（' + firstTitles(cards, 3).join('、') + (cards.length > 3 ? ' 等' : '') + '）' : '') + '，每张只记一句判定。' });
      } else if (!isLanguage) {
        steps.push({ key: 'textbook', label: '补原文', minutes: 3, text: '暂无绑定卡：翻教材这一节，把黑体结论和例题各看一遍，圈出看不懂的一处。' });
      }
      if (activeCount > 0) {
        steps.push({ key: 'practice', label: '做题验证', minutes: practiceMinutes, text: '先做 ' + Math.min(activeCount, 8) + '–' + Math.min(activeCount, activeCount > 8 ? 12 : activeCount) + ' 道可判分题' + (activeTypes[0] ? '（先练「' + activeTypes[0].name + '」）' : '') + '；做错的题当场标错因，进回炉。' });
      } else if (support.supported) {
        steps.push({ key: 'practice', label: '替代练习', minutes: practiceMinutes, text: '当前 0 道可判分题：不进空白练习；独立重做教材例题或从题库挑 1 道同类题，遮住答案做对 1 道即可。' });
      } else {
        steps.push({ key: 'practice', label: '替代练习', minutes: 5, text: '这一节没有挂接可判分题：独立重做教材例题或从题库挑 1 道同类题；不要在这里反复点题型。' });
      }
      if (labMinutes) {
        var labLead = labScope === '本节' ? '本节有 ' + labs.length + ' 个绑定实验' : '本章有 ' + labs.length + ' 个相关实验（不一定都属这一节，按需看）';
        steps.push({ key: 'labs', label: '看实验', minutes: 5, text: labLead + (labs[0] && labs[0].title ? '（如「' + labs[0].title + '」）' : '') + '；先看演示或直接跳过，不占刷题时间。' });
      }
      steps.push({ key: 'close', label: '收口', minutes: 3, text: '写一句“能说清……，还卡在……”；在完成 / 部分 / 卡住里选真实状态。' });
    }

    var today = [];
    if (isLanguage) {
      today.push('看本节定位与节点，写下这一篇/这一单元要背的内容或要练的题型。');
      today.push(code === 'YW' ? '去必背/模板线完成 1 段背诵或 1 类题型的模板对照。' : '去必背/模板线完成 1 组句块或 1 类题型的模板对照。');
      today.push('留 1 句收口：今天真正会了什么，下一步缺什么。');
    } else {
      today.push(rawNodes.length ? '能说出本节至少 ' + Math.min(3, rawNodes.length) + ' 个节点的大意：' + firstTitles(rawNodes, 3).join('、') + (rawNodes.length > 3 ? ' 等' : '') + '。' : '对照教材找出本节 1–3 个核心结论，写在收口里。');
      today.push(activeCount > 0 ? '做 ' + Math.min(activeCount, 5) + '–' + Math.min(activeCount, 8) + ' 道可判分题，错题标错因。' : '独立做对 1 道教材例题或自由选题同类题（本节暂无可判分题）。');
      today.push('合上书留下 1 句收口：能说清什么、还卡在哪里。');
    }

    var avoid = [];
    if (isLanguage) avoid.push('语文/英语不要按教材节反复建学习块；那会卡在「索引尚未接入」并且挡住一键下一步。');
    if (support.supported && !indexPending && activeCount === 0) avoid.push('可做 0 题时，不要反复点「练这个题型」或重开学习块；空转不产生掌握证据。');
    if (!support.supported && !isLanguage) avoid.push('这一节还没接入学习索引：不要把它当成刷题节，目标定为「读节点 + 看卡 + 独立做 1 道例题」。');
    if (!rawNodes.length && !isLanguage) avoid.push('节点表为空：不要靠自评打勾造掌握，用教材、实验或题目来验证。');
    avoid.push('「自评会了」只算见过，不算过关；只有题答对且没被更晚的答错覆盖才显示客观掌握。');

    var feasible;
    if (isLanguage) {
      feasible = { level: 'language', label: '按题型线学', summary: '本节属于' + subjectName + '，系统没有按教材节挂接学习索引；在这里看定位和节点即可，真正推进走必背、模板和题型线。' };
    } else if (!support.supported) {
      feasible = { level: 'outline', label: '只能走轻量线', summary: '这一节有 ' + rawNodes.length + ' 个节点、' + cards.length + ' 张卡，但没有接入学习索引：能走「节点→卡片→收口」和替代练习，不能走完整的题型闭环。' };
    } else if (indexPending) {
      feasible = { level: 'pending', label: '题型索引载入中', summary: '节点与卡片已可用；题型与可做题数在进入这一节时自动载入，载入后本页会刷新建议。' };
    } else if (activeCount === 0) {
      feasible = { level: 'light', label: '轻量闭环', summary: '有 ' + rawNodes.length + ' 个节点、' + cards.length + ' 张卡、' + typeCount + ' 个题型，但可判分题 0 道；今天把目标定为「过节点 + 看卡 + 独立做对 1 道例题」，不要期待刷题反馈。' };
    } else if (activeCount <= 3) {
      feasible = { level: 'thin', label: '闭环刚够跑一轮', summary: '可做 ' + activeCount + ' 题，题量偏薄；把这 ' + activeCount + ' 题做透并标错因，比再开新块更有价值。' };
    } else {
      feasible = { level: 'full', label: '可走完整闭环', summary: '有 ' + activeCount + ' 道可判分题（' + typeCount + ' 个题型、' + passedTypes + ' 个已过关），可以按「节点→卡→做题→收口」完整走一遍。' };
    }

    var posNote = '';
    if (examRow || pos) {
      if (isAtPos) {
        if (isBaseline) posNote = '当前起点 · 期末基线：' + (examRow.at || '');
        else if (posSource === 'saved') posNote = '你上次学到的位置（本机记录）';
        else posNote = '当前起点：' + (posTitle || '未定');
      } else if (isBaseline) posNote = '期末基线起点：' + (examRow.at || '');
      else posNote = '当前起点：' + (posTitle || '未定') + '（这一节不是当前起点，可作为预习或补学）';
    } else {
      posNote = '按题型线推进，不按教材节排起点';
    }

    var upResolved = up.map(function (t) { return { title: String(t), id: linkedSectionId(String(t), lookup, code) }; });
    var downResolved = down.map(function (t) { return { title: String(t), id: linkedSectionId(String(t), lookup, code) }; });

    return {
      secId: secId, subjectCode: code, subjectName: subjectName, chapterTitle: chapterTitle,
      title: title, no: sec.no || '', ci: rec.ci, si: rec.si,
      nodes: rawNodes, nodeCount: rawNodes.length,
      cards: cards, cardCount: cards.length,
      labs: labs, labCount: labs.length, labScope: labScope,
      errors: errors, up: upResolved, down: downResolved,
      methods: methods, resources: resources, selfTest: pack.selfTest || null,
      supportReason: support.reason || '', supported: !!support.supported,
      shardLoaded: shardLoaded, indexPending: indexPending,
      indexedCount: indexedCount, activeCount: activeCount, typeCount: typeCount, passedTypes: passedTypes,
      types: types, activeTypes: activeTypes, stateLabel: stateLabel,
      examRow: examRow, isBaseline: isBaseline, isAtPos: isAtPos, posSource: posSource, posNote: posNote,
      time: { total: total, preview: preview, node: nodeMinutes, card: cardMinutes, practice: practiceMinutes, lab: labMinutes },
      steps: steps, today: today, avoid: avoid, feasible: feasible
    };
  }

  function factHtml(label, value, note) {
    return '<div class="sb-fact"><span>' + esc(label) + '</span><b>' + esc(value) + '</b>' + (note ? '<small>' + esc(note) + '</small>' : '') + '</div>';
  }

  function activeBlockFor(secId) {
    try {
      var LS = root.WB && WB.LS;
      var cur = LS && LS.query && LS.query.current ? LS.query.current() : null;
      if (cur && cur.targetRefs && String(cur.targetRefs.secId || '') === secId) return cur;
    } catch (e) {  }
    return null;
  }

  function actionsHtml(m, opts) {
    opts = opts || {};
    var btns = [];
    var cur = activeBlockFor(m.secId);
    if (m.supported && !m.indexPending) {
      if (cur) {
        if (!opts.inLesson) btns.push('<button type="button" class="btn small" data-action="ls-resume-block" data-id="' + esc(cur.id) + '">继续这一节（第 ' + ((Number(cur.stepIndex) || 0) + 1) + ' 步）</button>');
      } else {
        btns.push('<button type="button" class="btn small" data-action="ls-start-sec" data-sec="' + esc(m.secId) + '" data-mode="lesson">开始这一节（' + m.time.total + ' 分钟）</button>');
        btns.push('<button type="button" class="btn ghost small" data-action="ls-start-sec" data-sec="' + esc(m.secId) + '" data-mode="preview">先预习（' + m.time.preview + ' 分钟）</button>');
      }
    } else if (m.supported && m.indexPending) {
      btns.push('<span class="pill">题型索引载入中，稍后自动补全</span>');
    } else if (m.supportReason === 'subject') {
      btns.push('<button type="button" class="btn small" data-action="open-subject" data-subject="' + esc(m.subjectCode) + '">去' + (m.subjectCode === 'YW' ? '语文必背与模板' : '英语必背与模板') + '</button>');
    } else {
      btns.push('<button type="button" class="btn ghost small" data-action="open-kn-sec" data-code="' + esc(m.subjectCode) + '" data-ci="' + m.ci + '" data-si="' + m.si + '">打开这一节卡片/板块</button>');
    }
    if (!opts.inLesson) {
      btns.push('<button type="button" class="btn ghost small" data-action="open-section-brief" data-sec="' + esc(m.secId) + '">完整拆解</button>');
    }
    if (m.supportReason !== 'subject') btns.push('<button type="button" class="btn ghost small" data-nav="practice">去题库自由练</button>');
    return '<div class="sb-acts ls-link-row">' + btns.join('') + '</div>';
  }

  function teaserHtml(secId, opts) {
    opts = opts || {};
    var m = compute(secId, opts);
    if (!m) return '';
    var badgeCls = m.feasible.level === 'full' ? 'teal' : m.feasible.level === 'light' || m.feasible.level === 'thin' ? 'amber' : '';
    var focus = [];
    if (m.nodes.length) focus.push('先抓：' + firstTitles(m.nodes, 3).join('、') + (m.nodes.length > 3 ? ' 等 ' + m.nodes.length + ' 个节点' : ''));
    if (m.supportReason === 'subject') focus.push('走法：本节不建教材节学习块，去必背与模板线推进');
    else if (m.activeCount > 0) focus.push('可做：' + m.activeCount + ' 道可判分题，建议先做 ' + Math.min(m.activeCount, 8) + ' 道并标错因');
    else focus.push('可做：当前 0 道可判分题，今天改做 1 道教材例题/自由选题，不进空白练习');
    focus.push('建议用时：正式 ' + m.time.total + ' 分钟 · 预习 ' + m.time.preview + ' 分钟');
    return '<div class="sb-teaser" data-section-brief-teaser="' + esc(m.secId) + '">' +
      '<div class="sb-teaser-head"><div><span class="kicker">课时拆解 · 这一节怎么学</span><h3>' + esc(m.title) + '</h3><small>' + esc(m.subjectName + ' · ' + m.chapterTitle + ' · ' + m.posNote) + '</small></div>' +
      '<div class="sb-badges"><span class="pill ' + badgeCls + '">' + esc(m.feasible.label) + '</span><span class="pill">' + m.time.total + ' 分钟</span></div></div>' +
      '<p class="sb-summary">' + esc(m.feasible.summary) + '</p>' +
      '<ul class="sb-teaser-list">' + focus.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="sb-acts ls-link-row"><button type="button" class="btn ghost small" data-action="open-section-brief" data-sec="' + esc(m.secId) + '">打开完整拆解 →</button>' +
      (m.supported && !m.indexPending && !opts.subjectPage ? (activeBlockFor(m.secId) ? '<button type="button" class="btn small" data-action="ls-resume-block" data-id="' + esc(activeBlockFor(m.secId).id) + '">继续这一节</button>' : '<button type="button" class="btn small" data-action="ls-start-sec" data-sec="' + esc(m.secId) + '" data-mode="lesson">开始这一节</button>') : '') +
      (m.supportReason === 'subject' ? '<button type="button" class="btn small" data-action="open-subject" data-subject="' + esc(m.subjectCode) + '">去必背与模板</button>' : '') +
      '</div></div>';
  }

  function html(secId, opts) {
    opts = opts || {};
    if (opts.compact) return teaserHtml(secId, opts);
    var m = compute(secId, opts);
    if (!m) return '';
    var badgeCls = m.feasible.level === 'full' ? 'teal' : m.feasible.level === 'light' || m.feasible.level === 'thin' ? 'amber' : m.feasible.level === 'outline' ? 'rose' : '';
    var nodesHtml = m.nodes.length
      ? '<div class="sb-node-list">' + m.nodes.slice(0, 12).map(function (n) { return '<div class="sb-node"><b>' + esc(n.k) + '</b>' + (n.v ? '<span>' + esc(n.v) + '</span>' : '') + '</div>'; }).join('') + (m.nodes.length > 12 ? '<small>另有 ' + (m.nodes.length - 12) + ' 个节点，进入学习会话里逐个过。</small>' : '') + '</div>'
      : '<p class="footnote">本节节点表为空；不要在这里空转，按下方路径看教材、实验或卡片。</p>';
    var errorsHtml = m.errors.length ? '<ul class="sb-errors">' + m.errors.slice(0, 5).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="footnote">本节暂无易错记录。</p>';
    var linkLine = function (list, label) {
      if (!list.length) return '';
      return '<div class="sb-link-line"><span class="kicker">' + label + '</span>' + list.map(function (x) {
        return '<span class="sb-rel">' + esc(x.title) + '</span>';
      }).join('') + '</div>';
    };
    var typesHtml = '';
    if (m.supportReason === 'subject') {
      typesHtml = '<p class="footnote">' + esc(m.subjectName) + '按题型线推进，不按教材节统计题型与可做题。</p>';
    } else if (m.indexPending) {
      typesHtml = '<p class="footnote">题型索引尚未载入；进入这一节或稍等片刻后自动补全。</p>';
    } else if (m.types.length) {
      typesHtml = '<div class="sb-types">' + m.types.map(function (t) {
        return '<div class="sb-type' + (t.count > 0 ? '' : ' is-empty') + '"><b>' + esc(t.name) + '</b><small>' + (t.count > 0 ? '可做 ' + t.count + ' 题 · 已对 ' + t.passed : '可做 0 题') + '</small></div>';
      }).join('') + '</div>' + (m.indexedCount ? '<p class="footnote">本节索引题共 ' + m.indexedCount + ' 道，只有严格通过准入的题才算可做；可做题数不等于索引题数。</p>' : '');
    } else {
      typesHtml = '<p class="footnote">这一节还没有挂接题型；可做 0 题时不要反复进入空白练习。</p>';
    }
    var methodsHtml = m.methods.length ? '<div class="sb-methods">' + m.methods.slice(0, 4).map(function (x) { return '<span class="pill">' + esc(x.title) + '</span>'; }).join('') + '</div>' : '';
    var labsHtml = m.labs.length ? '<div class="sb-labs">' + m.labs.map(function (l) { return '<span class="sb-lab"><b>' + esc(l.title || '实验') + '</b><small>' + esc(l.scope || '') + '</small></span>'; }).join('') + '</div>' : '';
    var resHtml = m.resources.length ? '<div class="sb-res">' + m.resources.map(function (r) { return '<a class="btn ghost small" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.platform || '外部讲解') + (r.duration ? ' · ' + esc(r.duration) : '') + '</a>'; }).join('') + '</div>' : '';
    var selfTestHtml = m.selfTest ? '<details class="sb-selftest"><summary>30 秒自测（先自己答，再展开）</summary><p>' + esc(m.selfTest.stem || '') + '</p><p><b>答案：</b>' + esc(m.selfTest.answer || '') + '</p>' + (m.selfTest.solution ? '<p><b>解析：</b>' + esc(m.selfTest.solution) + '</p>' : '') + '</details>' : '';
    var stepHtml = m.steps.map(function (s, i) { return '<li><span class="sb-step-no" aria-hidden="true">' + (i + 1) + '</span><div class="sb-step-head"><b>' + esc(s.label) + '</b><i>' + s.minutes + ' 分钟</i></div><p>' + esc(s.text) + '</p></li>'; }).join('');
    var todayHtml = m.today.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var avoidHtml = m.avoid.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var acts = actionsHtml(m, opts);
    return '<section class="card sb-card' + (opts.drawer ? ' is-drawer' : '') + '" data-section-brief="' + esc(m.secId) + '">' +
      '<div class="sb-head"><div><span class="kicker">课时拆解 · 这一节怎么学</span><h3>' + esc(m.title) + '</h3>' +
      '<p class="sb-pos">' + esc(m.subjectName + ' · ' + m.chapterTitle) + '</p><p class="sb-pos-note">' + esc(m.posNote) + '</p></div>' +
      '<div class="sb-badges"><span class="pill ' + badgeCls + '">' + esc(m.feasible.label) + '</span><span class="pill">正式 ' + m.time.total + ' 分钟</span><span class="pill">预习 ' + m.time.preview + ' 分钟</span></div></div>' +
      '<p class="sb-summary">' + esc(m.feasible.summary) + '</p>' +
      '<div class="sb-facts">' +
        factHtml('节点', String(m.nodeCount), m.nodeCount ? '先抓大意' : '节点表为空') +
        factHtml('关联卡', String(m.cardCount), m.cardCount ? '用于回忆' : '暂无绑定') +
        factHtml('可做题', m.indexPending ? '载入中' : String(m.activeCount), m.indexPending ? '进入后补全' : (m.indexedCount ? '索引 ' + m.indexedCount + ' 题' : '暂无索引题')) +
        factHtml('题型', m.indexPending ? '载入中' : String(m.typeCount), m.typeCount ? '已过关 ' + m.passedTypes : '暂无题型关系') +
        factHtml('实验', String(m.labCount), m.labCount ? (m.labScope === '本章' ? '本章相关，按需看' : '可演示') : '暂无绑定') +
        factHtml('当前状态', m.stateLabel, m.passedTypes ? '题型已过关 ' + m.passedTypes + '/' + m.typeCount : '未产生掌握证据') +
      '</div>' +
      '<div class="sb-grid"><div class="sb-col"><h4>今天只做三件事</h4><ol class="sb-today">' + todayHtml + '</ol></div>' +
      '<div class="sb-col"><h4>建议路径 · 共 ' + m.time.total + ' 分钟</h4><ol class="sb-steps">' + stepHtml + '</ol></div></div>' +
      '<div class="sb-grid sb-grid-2"><div class="sb-col"><h4>先抓这些点</h4>' + nodesHtml + '</div>' +
      '<div class="sb-col"><h4>易错提醒</h4>' + errorsHtml + (m.up.length || m.down.length ? linkLine(m.up, '前置') + linkLine(m.down, '后续') : '') + '</div></div>' +
      '<div class="sb-extra"><h4>题型与可做检查</h4>' + typesHtml + (methodsHtml ? '<div class="sb-methods-wrap"><span class="kicker">可用方法</span>' + methodsHtml + '</div>' : '') + '</div>' +
      (labsHtml || resHtml ? '<div class="sb-extra"><h4>实验与外部讲解</h4>' + labsHtml + resHtml + '</div>' : '') +
      selfTestHtml +
      '<div class="sb-avoid"><b>现实提醒</b><ul>' + avoidHtml + '</ul></div>' +
      acts + '</section>';
  }

  function openBriefDrawer(secId) {
    var host = root.openDrawer;
    if (typeof host !== 'function') return false;
    var m = compute(secId);
    if (!m) return false;
    var body = html(secId, { drawer: true });
    host('<button type="button" class="close" data-action="close-drawer">关闭</button><div class="kicker">课时拆解</div><h2>' + esc(m.title) + '</h2><p class="footnote">' + esc(m.subjectName + ' · ' + m.chapterTitle) + '</p><div class="sb-drawer-body">' + body + '</div>');
    return true;
  }

  function openSubjectDrawer(code) {
    var host = root.openDrawer;
    var sel = WB.LearningSelectors;
    if (typeof host !== 'function' || !sel) return false;
    var ctx = sel.gather({});
    var lookup = sel.sectionLookup(ctx);
    var list = lookup.list.filter(function (r) { return r.sub.code === code; });
    if (!list.length) return false;
    var name = (list[0].sub && list[0].sub.name) || code;
    var chapter = '';
    var rows = [];
    list.forEach(function (r) {
      var chTitle = (r.ch && r.ch.title) || '未分章';
      if (chTitle !== chapter) {
        chapter = chTitle;
        rows.push('<div class="sb-dir-chapter">' + esc(chTitle) + '</div>');
      }
      var m = compute(r.id, { ctx: ctx });
      if (!m) return;
      var meta = m.supportReason === 'subject' ? '看定位与节点 · 不建学习块' : (m.indexPending ? '索引载入中' : (m.activeCount > 0 ? '可做 ' + m.activeCount + ' 题 · ' + m.time.total + ' 分钟' : '可做 0 题 · 轻量 ' + m.time.total + ' 分钟'));
      var cls = m.feasible.level === 'full' ? 'teal' : m.feasible.level === 'light' || m.feasible.level === 'thin' ? 'amber' : '';
      rows.push('<button type="button" class="sb-dir-row" data-action="open-section-brief" data-sec="' + esc(r.id) + '"><span class="sb-dir-main"><b>' + esc(m.title) + '</b><small>' + esc(meta) + '</small></span><span class="pill ' + cls + '">' + esc(m.feasible.label) + '</span><em>拆解 →</em></button>');
    });
    host('<button type="button" class="close" data-action="close-drawer">关闭</button><div class="kicker">课时拆解目录</div><h2>' + esc(name) + ' · 全部 ' + list.length + ' 节</h2><p class="footnote">先看每节「能怎么学、要几分钟、有没有题」，再点开拆解；不在无题节硬刷。</p><div class="sb-dir">' + rows.join('') + '</div>');
    return true;
  }

  WB.SectionBrief = { compute: compute, html: html, teaserHtml: teaserHtml, openDrawer: openBriefDrawer, openSubjectDrawer: openSubjectDrawer };
})(typeof window !== 'undefined' ? window : globalThis);
