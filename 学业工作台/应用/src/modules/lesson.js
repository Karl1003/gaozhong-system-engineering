(function (WB) {
  'use strict';
  const manifest = { id: 'lesson', title: '学习会话', route: '#lesson', kind: 'view', styleSlot: 'K1', version: '1.0.0' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function findCard(ctx, id) { return ((ctx && ctx.data && ctx.data.cards) || []).find(function (c) { return c.id === id; }) || null; }
  function nodeStateLabel(s) { return ({ seen: '见过', fuzzy: '会一点', known: '过关', stuck: '卡住' })[s] || '未标'; }
  function nodePill(s) { var cls = s === 'known' ? 'teal' : s === 'stuck' ? 'rose' : s === 'fuzzy' ? 'amber' : s === 'seen' ? 'blue' : ''; return '<span class="pill ' + cls + '">' + nodeStateLabel(s) + '</span>'; }
  function boardOf(ctx, cardId) { var c = findCard(ctx, cardId); return c ? (c.bid || '') : ''; }
  function sectionHeader(block, ctx) {
    var refs = block.targetRefs || {};
    var secId = refs.secId;
    if (!secId) return '';
    var pack = WB.LS.query.prepPack(secId, {});
    var st = WB.LS.query.sectionState(secId, {});
    if (!pack || !pack.section) return '';
    var cards = (pack.cards || []).slice(0, 4).map(function (c) {
      return '<span class="ls-card-link">' + esc(c.title) + '</span>';
    }).join('');
    return '<div class="card ls-sec-head"><div><span class="kicker">' + esc((pack.subject && pack.subject.name) || '') + ' · ' + esc(pack.chapter && pack.chapter.title || '') + '</span><h2>' + esc(pack.section.title || secId) + '</h2>' +
      '<p class="footnote">' + ((pack.nodes || []).length) + ' 个节点' + (st && st.typeCount ? ' · 题型 ' + st.typePassed + '/' + st.typeCount + ' 已过关' : '') + ' · 状态 ' + esc(st ? st.label : '未学') + (pack.up && pack.up.length ? ' · 前置：' + esc(pack.up.join('、')) : '') + '</p></div>' +
      '<div class="ls-sec-acts"><button class="btn ghost small" data-action="prep-open" data-sec="' + esc(secId) + '" data-from="lesson">备课包</button><button class="btn ghost small" data-action="open-kn-sec" data-code="' + esc(refs.subject || '') + '" data-ci="' + (refs.ci == null ? 0 : refs.ci) + '" data-si="' + (refs.si == null ? 0 : refs.si) + '">打开这一节</button></div>' +
      (cards ? '<div class="ls-card-links"><span class="kicker">相关卡</span>' + cards + '</div>' : '') + '</div>';
  }
  function renderOrient(block, ctx) {
    var refs = block.targetRefs || {};
    if (refs.secId) {
      var pack = WB.LS.query.prepPack(refs.secId, {});
      var focusType = refs.typeId ? (pack.types || []).filter(function (t) { return t.id === refs.typeId; })[0] : null;
      var errs = (pack.errors || []).length ? '<ul class="ls-list ls-errors">' + pack.errors.slice(0, 3).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="footnote">本节暂无易错记录。</p>';
      return '<div class="ls-panel"><h3>' + (focusType ? '备考优先：先练「' + esc(focusType.name) + '」' : '先看清这一节要往哪走') + '</h3>' + sectionHeader(block, ctx) +
        '<div class="ls-orient-grid"><div><span class="kicker">节点</span><div class="ls-node-chips">' + (pack.nodes || []).map(function (n) { return '<span>' + esc(n.k) + '</span>'; }).join('') + '</div></div>' +
        '<div><span class="kicker">易错提醒</span>' + errs + '</div></div>' +
        (refs.typeId ? '<div class="ls-link-row"><button type="button" class="btn small" data-action="ls-practice" data-type="' + esc(refs.typeId) + '">直接练：' + esc(focusType ? focusType.name : '这一题型') + ' →</button><button type="button" class="btn ghost small" data-action="ls-step" data-step="1">先过节点</button></div>' : '') +
        '<p class="footnote">只做一件事：知道这一节讲什么、连接哪一节；不用现在就会。</p></div>';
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
      return '<div class="ls-panel"><h3>背 1 段，能复述就收口</h3><p class="ls-lead">打开必背，挑一段读三遍，再合上复述一遍。</p><div class="ls-link-row"><button class="btn small" data-action="open-recite" data-code="YW">打开必背</button></div></div>';
    }
    return '<div class="ls-panel"><h3>' + esc(block.title) + '</h3><p class="ls-lead">' + esc(block.reason || '按步骤往前走，最后收口。') + '</p></div>';
  }
  function renderNodes(block, ctx) {
    var st = WB.LS.query.sectionState(block.targetRefs && block.targetRefs.secId, {});
    if (!st) return '<div class="ls-panel"><p class="footnote">这一节缺少节点数据，可直接去收口。</p></div>';
    var marked = block.nodeStates || {};
    var known = st.nodes.filter(function (n) { return marked[n.id] === 'known' || n.state === '过关'; }).length;
    return '<div class="ls-panel"><div class="ls-panel-head"><h3>过一个节点，标一次真实状态</h3><span class="pill teal">过关 ' + known + '/' + st.nodes.length + '</span></div>' +
      '<div class="ls-nodes">' + st.nodes.map(function (n) {
        var cur = marked[n.id] || '';
        return '<div class="ls-node-row' + (cur ? ' is-marked' : '') + '"><div class="ls-node-main"><b>' + esc(n.title) + '</b>' + (n.note ? '<small>' + esc(n.note) + '</small>' : '') + '<span class="pill ' + (n.state === '过关' ? 'teal' : n.state === '待复习' ? 'rose' : n.state === '会一点' ? 'amber' : n.state === '见过' ? 'blue' : '') + '">' + esc(n.label) + '</span></div>' +
          '<div class="ls-node-acts">' + [['seen', '见过'], ['fuzzy', '会一点'], ['known', '过关'], ['stuck', '卡住']].map(function (x) {
            return '<button type="button" class="chip' + (cur === x[0] ? ' on' : '') + '" data-action="ls-node" data-node="' + esc(n.id) + '" data-state="' + x[0] + '">' + x[1] + '</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div><p class="footnote">「过关」需要以后有题目证据；现在先诚实标「会一点 / 卡住」，系统会留下这条证据。</p></div>';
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
    var totalQ = st.types.reduce(function (n, t) { return n + t.count; }, 0);
    return '<div class="ls-panel"><div class="ls-panel-head"><h3>按题型过，做完写回证据</h3><span class="pill teal">题型已对 ' + st.typePassed + '/' + st.typeCount + '</span></div>' +
      '<p class="ls-lead">本节共 <b>' + totalQ + '</b> 道可用题（A/B 版教材与导引方法挂节），点一个题型直接进跟课练；答对写为题型证据，答错自动进回炉。</p>' +
      '<div class="ls-types">' + st.types.map(function (t) {
        return '<div class="ls-type-row' + (t.done ? ' is-done' : '') + '"><div class="ls-type-main"><b>' + esc(t.name) + '</b><small>' + t.count + ' 题 · 已对 ' + t.passed + (t.attempted ? ' / 已练 ' + t.attempted : '') + (t.nodeIds.length ? ' · 对应节点：' + esc(t.nodeIds.join('、')) : '') + '</small></div>' +
          '<div class="ls-type-acts"><button type="button" class="btn small" data-action="ls-practice" data-type="' + esc(t.id) + '">' + (t.done ? '再练这型' : '练这个题型') + ' →</button></div></div>';
      }).join('') + '</div>' +
      '<div class="ls-link-row"><button type="button" class="btn ghost small" data-action="ls-practice" data-type="">本节全部跟课练</button><button class="btn ghost small" data-action="ls-step" data-step="3">去实验/收口 →</button></div>' +
      '<p class="footnote">做题后才算证据；没做过的题型保持未过关，不自动标会。</p></div>';
  }
  function renderLabs(block) {
    var labs = WB.LS.query.prepPack(block.targetRefs && block.targetRefs.secId, {}).labs || [];
    return '<div class="ls-panel"><h3>看实验</h3>' + (labs.length ? '<div class="ls-labs">' + labs.map(function (l) {
      return '<div class="ls-lab-row"><div><b>' + esc(l.title) + '</b><small>' + esc(l.scope || '本章') + (l.why ? ' · ' + esc(l.why) : '') + '</small></div><button class="btn ghost small" data-action="open-lab" data-id="' + esc(l.id) + '">打开实验</button></div>';
    }).join('') + '</div>' : '<div class="ls-empty-soft"><b>本节暂无绑定实验</b><span>按关系索引为空，不按章名猜；可以先跳过，直接去收口。</span></div>') + '</div>';
  }
  function renderClose(block, ctx) {
    var st = block.targetRefs && block.targetRefs.secId ? WB.LS.query.sectionState(block.targetRefs.secId, {}) : null;
    var marked = Object.keys(block.nodeStates || {}).filter(function (k) { return block.nodeStates[k] === 'known'; }).length;
    var cards = Object.keys(block.cardResults || {}).length;
    return '<div class="ls-panel"><h3>收口：留一句真实状态</h3>' +
      '<div class="ls-close-facts"><span>过关节点 <b>' + marked + '</b>' + (st ? '/' + st.nodes.length : '') + '</span>' + (st && st.typeCount ? '<span>题型过关 <b>' + st.typePassed + '</b>/' + st.typeCount + '</span>' : '') + '<span>已标卡片 <b>' + cards + '</b></span><span>用时 <b>' + (block.minutes || 25) + ' 分钟计划</b></span></div>' +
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
      case 'recite': return '<div class="ls-panel"><h3>读背 3 遍，再合上复述</h3><p class="ls-lead">能说出大意就可以收口；不必一次背到完美。</p><div class="ls-link-row"><button class="btn small" data-action="open-recite" data-code="YW">打开必背</button></div></div>';
      default: return renderOrient(block, WB.__lessonCtx || {});
    }
  }
  function renderPage(ctx) {
    var block = WB.LS && WB.LS.query.current ? WB.LS.query.current() : null;
    if (!block) {
      return '<section class="page ls-page"><div class="ls-empty card"><span class="kicker">学习会话</span><h1>现在没有进行中的学习</h1><p class="ls-lead">从总览启动一块，或直接开始下一节预习；每次只做一块，结束必留证据。</p><div class="ls-link-row"><button class="btn" data-nav="today">回总览选一件</button><button class="btn ghost" data-action="ls-quick" data-kind="preview">预习下一节</button><button class="btn ghost" data-action="ls-quick" data-kind="resume">继续上次</button></div></div></section>';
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
    root.innerHTML = render(root, ctx);
  }
  function unmount(root) {
    if (!root) return;
    root.innerHTML = '';
    delete root.dataset.wbModule; delete root.dataset.wbSlot;
    root.querySelectorAll('[data-ls-refresh]').forEach(function (el) { el.remove(); });
  }
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});