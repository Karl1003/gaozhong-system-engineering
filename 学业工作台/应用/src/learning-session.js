(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var MODE_MINUTES = { preview: 10, review: 15, self: 45, lesson: 45, practice: 20, recite: 10, prep: 30, exam: 45 };
  var RESULTS = ['done', 'partial', 'stuck', 'skipped'];

  function store() { return WB.LearningStore || null; }
  function selectors() { return WB.LearningSelectors || null; }
  function nowIso() { return new Date().toISOString(); }
  function uid(prefix) { return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function clampInt(v, min, max, fallback) {
    var n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function actionSecId(action) {
    return action && action.targetRefs && action.targetRefs.secId ? String(action.targetRefs.secId) : '';
  }
  function sectionLocate(secId) {
    var sel = selectors();
    if (!sel || !secId) return null;
    var ctx = sel.gather({});
    var rec = sel.sectionLookup(ctx).byId[secId];
    return rec ? { code: rec.sub.code, ci: rec.ci, si: rec.si } : null;
  }
  function rememberSection(action) {
    var secId = actionSecId(action);
    if (!secId) return;
    var loc = sectionLocate(secId);
    if (loc && WB.learningState && typeof WB.learningState.setPos === 'function') {
      WB.learningState.setPos(loc.code, loc.ci, loc.si, 'learn');
    }
  }
  function sectionBlockMatch(a, b) {
    var sa = actionSecId(a);
    var sb = b && b.targetRefs ? String(b.targetRefs.secId || '') : '';
    if (!sa || sa !== sb) return false;
    var ka = a && a.kind, kb = b && b.kind;
    if (ka === kb) return true;
    return (ka === 'lesson' || ka === 'preview') && (kb === 'lesson' || kb === 'preview');
  }
  function findReusablePaused(action) {
    var st = store();
    if (!st) return null;
    var blocks = [];
    try { blocks = st.readBlocks() || []; } catch (e) { blocks = []; }
    var same = blocks.filter(function (b) {
      return b && (b.status === 'paused' || b.status === 'active') && sectionBlockMatch(action, b);
    }).sort(function (a, b) { return String(b.updatedAt || b.finishedAt || '').localeCompare(String(a.updatedAt || a.finishedAt || '')); });
    return same[0] || null;
  }
  function startBlock(action) {
    var st = store();
    if (!st || !action || !action.kind) return { ok: false, error: '缺少可开始的学习块' };
    var roSec = actionSecId(action);
    if (roSec && WB.ReadingOnly && WB.ReadingOnly.has(roSec)) return { ok: false, error: WB.ReadingOnly.BLOCKED };
    if (action.resume && action.blockId) return resumeBlock(action.blockId);
    if ((action.kind === 'lesson' || action.kind === 'preview') && roSec) {
      var sel = selectors();
      var support = sel && sel.sectionSupport ? sel.sectionSupport(sel.gather({}), roSec) : null;
      if (support && !support.supported) {
        return { ok: false, error: support.reason === 'subject' ? '语文和英语不按教材节建学习块，请从必背、模板和题型入口开始' : '这一节还没有接入可用的学习索引，先看课时拆解再决定学法' };
      }
    }
    var prefs = st.readPrefs();
    var active = st.getActiveBlock();
    var session = st.readSession();
    var iso = nowIso();
    if (active && active.id !== action.blockId) {
      if (sectionBlockMatch(action, active)) return resumeBlock(active.id);
      active.status = 'paused';
      active.updatedAt = iso;
      st.putBlock(active);
    }
    var steps = Array.isArray(action.steps) ? action.steps.map(function (s) { return Object.assign({}, s); }) : [];
    var block = {
      id: uid('blk'),
      kind: action.kind,
      title: action.title || '学习块',
      reason: action.reason || '',
      minutes: clampInt(action.minutes, 5, 180, prefs.minutes || 25),
      steps: steps,
      stepIndex: 0,
      targetRefs: Object.assign({}, action.targetRefs || {}),
      status: 'active',
      createdAt: iso,
      updatedAt: iso,
      startedAt: iso,
      finishedAt: '',
      spentMinutes: 0,
      nodeStates: {},
      cardResults: {},
      notes: [],
      sourceActionId: action.id || ''
    };
    if (!session) {
      session = { id: uid('ses'), startedAt: iso, stepIndex: 0 };
      st.saveSession({ id: session.id, blockId: block.id, startedAt: iso, stepIndex: 0 });
      st.append({ kind: 'session_start', refs: { subject: (block.targetRefs || {}).subject || '' }, value: { mode: prefs.mode || 'self' } });
    } else {
      session.blockId = block.id;
      session.stepIndex = 0;
      st.saveSession(session);
    }
    if (block.targetRefs && block.targetRefs.taskId) st.markLegacyTaskStarted(block.targetRefs.taskId);
    st.putBlock(block);
    st.savePrefs({ swap: 0 });
    rememberSection(action);
    st.append({ kind: 'block_start', refs: block.targetRefs || {}, value: { kind: block.kind, title: block.title, minutes: block.minutes, steps: block.steps.length, sourceId: action.id || '' } });
    return { ok: true, block: block, session: session };
  }

  function resumeBlock(blockId) {
    var st = store();
    if (!st) return { ok: false, error: '学习存储尚未就绪' };
    var block = st.getBlock(blockId);
    if (!block) return { ok: false, error: '这个学习块已经不在了' };
    var iso = nowIso();
    if (block.status !== 'active') {
      block.status = 'active';
      block.updatedAt = iso;
      block.finishedAt = '';
      st.putBlock(block);
    }
    var session = st.readSession() || { id: uid('ses'), startedAt: iso, stepIndex: 0 };
    session.blockId = block.id;
    session.stepIndex = Number(block.stepIndex) || 0;
    st.saveSession(session);
    st.savePrefs({ swap: 0 });
    st.append({ kind: 'block_start', refs: block.targetRefs || {}, value: { kind: block.kind, title: block.title, resumed: true } });
    return { ok: true, block: block, session: session, resumed: true };
  }

  function startAction(id) {
    var sel = selectors();
    if (!sel) return { ok: false, error: '学习选择器尚未就绪' };
    var list = sel.nextActions({ limit: 24 });
    var act = list.find(function (a) { return a.id === id; });
    if (!act) {
      var quick = sel.quickAction('low');
      if (quick && quick.id === id) act = quick;
    }
    if (!act) return { ok: false, error: '这一步已更新，请回总览重选' };
    return startBlock(act);
  }

  function startQuick(kind) {
    var sel = selectors();
    if (!sel) return { ok: false, error: '学习选择器尚未就绪' };
    var act = sel.quickAction(kind, {});
    if (!act) return { ok: false, error: kind === 'error' ? '目前没有待回炉的错题' : (kind === 'resume' ? '还没有上次的学习会话，先从总览开始一块' : '现在没有可启动的这一项') };
    return startBlock(act);
  }

  function startSection(secId, mode) {
    if (secId && WB.ReadingOnly && WB.ReadingOnly.has(secId)) return { ok: false, error: WB.ReadingOnly.BLOCKED };
    var sel = selectors();
    if (!sel) return { ok: false, error: '学习选择器尚未就绪' };
    var ctx = sel.gather({});
    var lookup = sel.sectionLookup(ctx);
    var rec = lookup.byId[secId];
    if (!rec) return { ok: false, error: '没有找到这一节' };
    var support = sel.sectionSupport ? sel.sectionSupport(ctx, secId) : { supported: true };
    if (!support.supported) {
      return { ok: false, error: support.reason === 'subject' ? '语文和英语不按教材节建学习块，请从必背、模板和题型入口开始' : '这一节还没有接入可用的学习索引，先看课时拆解再决定学法' };
    }
    var preview = mode === 'preview';
    var act = sel.sectionAction(rec, preview ? 'preview' : 'lesson', preview ? 10 : 45, preview ? '先看一遍，给上课与复习铺路' : '按节推进：目标、节点、题型、实验、收口');
    var reusable = findReusablePaused(act);
    if (reusable) return resumeBlock(reusable.id);
    return startBlock(act);
  }

  function activeOrFail() {
    var st = store();
    if (!st) return { error: '学习存储尚未就绪' };
    var block = st.getActiveBlock();
    if (!block) return { error: '没有进行中的学习，先回总览启动一块' };
    return { st: st, block: block };
  }

  function step(index) {
    var r = activeOrFail();
    if (r.error) return { ok: false, error: r.error };
    var steps = Array.isArray(r.block.steps) ? r.block.steps : [];
    var i = clampInt(index, 0, Math.max(0, steps.length - 1), 0);
    r.block.stepIndex = i;
    r.block.updatedAt = nowIso();
    r.st.putBlock(r.block);
    var session = r.st.readSession() || { id: uid('ses'), startedAt: r.block.startedAt || nowIso() };
    session.blockId = r.block.id;
    session.stepIndex = i;
    r.st.saveSession(session);
    var s = steps[i] || {};
    r.st.append({ kind: 'block_step', refs: r.block.targetRefs || {}, value: { step: i, stepId: s.id || '', stepTitle: s.title || '', action: 'step' } });
    return { ok: true, block: r.block };
  }

  function nodeCheck(nodeId, state) {
    var r = activeOrFail();
    if (r.error) return { ok: false, error: r.error };
    var allowed = ['seen', 'fuzzy', 'known', 'stuck'];
    if (!nodeId || allowed.indexOf(state) < 0) return { ok: false, error: '节点标记无效' };
    r.block.nodeStates = r.block.nodeStates || {};
    r.block.nodeStates[nodeId] = state;
    r.block.updatedAt = nowIso();
    r.st.putBlock(r.block);
    var refs = Object.assign({}, r.block.targetRefs || {}, { nodeId: nodeId, blockId: r.block.id });
    r.st.append({ kind: 'block_step', refs: refs, value: { step: 1, nodeId: nodeId, state: state } });
    return { ok: true, block: r.block };
  }

  function cardRecall(cardId, value, extraRefs) {
    var st = store();
    if (!st || !cardId) return { ok: false, error: '缺少卡片' };
    if (['remembered', 'fuzzy', 'forgot', 'known', 'stuck'].indexOf(value) < 0) return { ok: false, error: '卡片标记无效' };
    var refs = Object.assign({ cardId: cardId }, extraRefs || {});
    st.updateLegacyReview(cardId, value);
    st.append({ kind: 'card_recall', refs: refs, value: { result: value } });
    var active = st.getActiveBlock();
    if (active) {
      active.cardResults = active.cardResults || {};
      active.cardResults[cardId] = value;
      active.updatedAt = nowIso();
      st.putBlock(active);
    }
    return { ok: true };
  }

  function advanceAfterFinish(block, result) {
    if (result !== 'done' || !block || block.kind !== 'lesson') return;
    var refs = block.targetRefs || {};
    var secId = refs.secId ? String(refs.secId) : '';
    var code = refs.subject || '';
    if (!secId || !code) return;
    var loc = sectionLocate(secId);
    var LS = WB.learningState;
    if (!loc || !LS || !LS.getPos || !LS.setPos) return;
    var cur = LS.getPos(code);
    if (!cur || cur.ci !== loc.ci || cur.si !== loc.si) return;
    var subj = ((root.WB_MAP || {}).subjects || []).find(function (s) { return s && s.code === code; });
    var chapters = (subj && subj.chapters) || [];
    var ci = loc.ci, si = loc.si + 1;
    if (si >= ((chapters[ci] || {}).sections || []).length) { ci += 1; si = 0; }
    if (ci < chapters.length && ((chapters[ci] || {}).sections || []).length) LS.setPos(code, ci, si, 'learn');
  }
  function finishBlock(opts) {
    var r = activeOrFail();
    if (r.error) return { ok: false, error: r.error };
    opts = opts || {};
    var result = RESULTS.indexOf(opts.result) >= 0 ? opts.result : 'done';
    var block = r.block;
    var st = r.st;
    var iso = nowIso();
    var started = block.startedAt ? new Date(block.startedAt).getTime() : Date.now();
    var spent = Math.max(1, Math.round((Date.now() - started) / 60000));
    block.status = result;
    block.stepIndex = Math.min(Number(block.stepIndex) || 0, Math.max(0, (block.steps || []).length - 1));
    block.finishedAt = iso;
    block.updatedAt = iso;
    block.spentMinutes = spent;
    block.closeNote = String(opts.note || '').trim().slice(0, 500);
    st.putBlock(block);
    var refs = block.targetRefs || {};
    if (block.closeNote) {
      block.notes = (block.notes || []).concat([block.closeNote]);
      st.putBlock(block);
    }
    if (block.kind === 'preview') st.append({ kind: 'preview_done', refs: refs, value: { result: result, note: block.closeNote } });
    if (block.kind === 'lesson') st.append({ kind: 'lesson_close', refs: refs, value: { result: result, note: block.closeNote } });
    st.append({ kind: 'block_end', refs: refs, value: { result: result, note: block.closeNote, minutes: spent, kind: block.kind, title: block.title } });
    if (result === 'done' && refs.taskId) st.markLegacyTaskDone(refs.taskId);
    st.append({ kind: 'session_end', refs: { subject: refs.subject || '' }, value: { result: result, blockId: block.id } });
    st.saveSession(null);
    st.savePrefs({ swap: 0 });
    advanceAfterFinish(block, result);
    var next = null;
    try { next = selectors().nextActions({ limit: 1 })[0] || null; } catch (e) { next = null; }
    return { ok: true, block: block, next: next };
  }

  function quickNote(text, refs, subject) {
    var st = store();
    var clean = String(text || '').trim().slice(0, 1000);
    if (!st || !clean) return { ok: false, error: '先写一句再记' };
    var ev = st.append({ kind: 'note', refs: Object.assign({ subject: subject || '' }, refs || {}), value: { text: clean, subject: subject || '' } });
    return { ok: true, event: ev };
  }

  function setPrefs(patch) {
    var st = store();
    if (!st) return null;
    var p = {};
    Object.keys(patch || {}).forEach(function (k) {
      if (k === 'minutes') p.minutes = clampInt(patch.minutes, 5, 120, 25);
      else if (k === 'energy') p.energy = ['low', 'mid', 'high'].indexOf(patch.energy) >= 0 ? patch.energy : 'mid';
      else p[k] = patch[k];
    });
    return st.savePrefs(p);
  }
  function swap() {
    var st = store();
    if (!st) return null;
    var p = st.readPrefs();
    return st.savePrefs({ swap: (Number(p.swap) || 0) + 1 });
  }
  function switchMode(mode) {
    var st = store();
    if (!st) return null;
    var m = String(mode || '').trim();
    if (!m) return st.readPrefs();
    var patch = { mode: m };
    if (MODE_MINUTES[m]) patch.minutes = MODE_MINUTES[m];
    return st.savePrefs(patch);
  }
  function current() {
    var st = store();
    return st ? st.getActiveBlock() : null;
  }

  var query = {
    nextActions: function (opts) { return selectors() ? selectors().nextActions(opts) : []; },
    overview: function (opts) { return selectors() ? selectors().overview(opts) : null; },
    summary: function (opts) { return selectors() ? selectors().summary(opts) : null; },
    subjectState: function (code, opts) { return selectors() ? selectors().subjectState(code, opts) : null; },
    sectionState: function (secId, opts) { return selectors() ? selectors().sectionState(secId, opts) : null; },
    dueQueue: function (opts) { return selectors() ? selectors().dueQueue(opts) : []; },
    errorQueue: function (opts) { return selectors() ? selectors().errorQueue(opts) : []; },
    prepPack: function (secId, opts) { return selectors() ? selectors().prepPack(secId, opts) : null; },
    prepPackMarkdown: function (secId, opts) { return selectors() ? selectors().prepPackMarkdown(secId, opts) : null; },
    quickAction: function (kind, opts) { return selectors() ? selectors().quickAction(kind, opts) : null; },
    examState: function (opts) { return selectors() ? selectors().examState(opts) : null; },
    examChecklist: function (opts) { return selectors() ? selectors().examChecklist(opts) : null; },
    examPaper: function (opts) { return selectors() ? selectors().examPaper(opts) : null; },
    templateEvidence: function (opts) { return selectors() ? selectors().templateEvidence(opts) : null; },
    current: current
  };
  var command = {
    startBlock: startBlock,
    startAction: startAction,
    startQuick: startQuick,
    startSection: startSection,
    resumeBlock: resumeBlock,
    step: step,
    nodeCheck: nodeCheck,
    cardRecall: cardRecall,
    finishBlock: finishBlock,
    quickNote: quickNote,
    setPrefs: setPrefs,
    swap: swap,
    switchMode: switchMode
  };
  WB.LS = {
    store: function () { return store(); },
    events: { append: function (e) { return store().append(e); }, list: function () { return store() ? store().readEvents() : []; } },
    query: query,
    command: command,
    modes: MODE_MINUTES
  };
})(typeof window !== 'undefined' ? window : globalThis);