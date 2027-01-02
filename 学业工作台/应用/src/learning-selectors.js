(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var DAY = 86400000;

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return (d || new Date()).getFullYear() + '-' + pad((d || new Date()).getMonth() + 1) + '-' + pad((d || new Date()).getDate()); }
  function timeMin(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); if (!m) return -1; var h = Number(m[1]), mi = Number(m[2]); return h > 23 || mi > 59 ? -1 : h * 60 + mi; }
  function norm(s) { return String(s || '').toLowerCase().replace(/[\s·・,，。.、:：;；()（）【】\[\]「」“”"'\-_/]/g, ''); }
  function toArray(v) { return Array.isArray(v) ? v : []; }
  function uid(prefix) { return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6); }
  function attemptRules() { return (WB.LearningStore && WB.LearningStore.attempt) || null; }
  function attemptQid(ev) { var R = attemptRules(); if (R) return R.qid(ev); var refs = (ev && ev.refs) || {}; return typeof refs.questionId === 'string' ? refs.questionId : ''; }
  function attemptSelf(ev) { var R = attemptRules(); if (R) return R.isSelf(ev); return !!(ev && ev.kind === 'quiz_attempt' && ev.value && ev.value.self === true); }
  function attemptVerdictOf(ev) {
    var R = attemptRules();
    if (R) return R.verdict(ev);
    if (!ev || ev.kind !== 'quiz_attempt' || !attemptQid(ev) || attemptSelf(ev)) return '';
    var v = ev.value || {};
    if (v.correct === true || v.result === 'correct') return 'correct';
    if (v.correct === false || v.result === 'wrong') return 'wrong';
    return '';
  }
  var STEP_STATES = { seen: 1, fuzzy: 1, known: 1, stuck: 1 };
  var ACTIVITY_KINDS = { block_start: 1, block_step: 1, block_end: 1, card_recall: 1, quiz_attempt: 1, note: 1, lab_seen: 1, lab_done: 1, recite_done: 1, preview_done: 1, lesson_close: 1 };
  function tsMs(ts) { var n = Date.parse(ts); return isNaN(n) ? 0 : n; }
  function questionActive(q) {
    if (!q || q.status !== 'active') return false;
    if (Array.isArray(q.statusDefects) && q.statusDefects.length) return false;
    if (q.statusQuarantineRef != null && String(q.statusQuarantineRef).trim()) return false;
    if (q.statusReason !== undefined && !String(q.statusReason || '').trim()) return false;
    if (q.statusUpdatedAt !== undefined && !/^\d{4}-\d{2}-\d{2}/.test(String(q.statusUpdatedAt || ''))) return false;
    if (q.statusEvidence !== undefined) {
      var se = q.statusEvidence;
      if (!se || typeof se !== 'object' || se.readable !== true || se.hasAnswer !== true || se.hasSolution !== true || se.attached !== true) return false;
    }
    return true;
  }
  function isCtx(o) { return !!(o && typeof o === 'object' && Array.isArray(o.events) && Array.isArray(o.subjects) && Array.isArray(o.blocks) && o.shards && typeof o.shards === 'object' && o.prefs && typeof o.prefs === 'object' && o.now && typeof o.now.getTime === 'function'); }
  function ctxOf(opts) {
    if (opts && opts._ctx && typeof opts._ctx === 'object') return opts._ctx;
    if (isCtx(opts)) return opts;
    return gather(opts);
  }
  function extraOpt(opts, key) { return opts && !isCtx(opts) ? opts[key] : undefined; }
  function nodeLabel(state) { return state === '待验证' ? '待验证（自评会了，未验证）' : state; }
  function qOf(ctx, idx, qid) { if (!idx.qRel) idx.qRel = {}; if (!(qid in idx.qRel)) idx.qRel[qid] = questionRelation(ctx, qid); return idx.qRel[qid]; }
  function activeQ(ctx, idx, qid) { if (!idx.qActive) idx.qActive = {}; if (!(qid in idx.qActive)) idx.qActive[qid] = questionActive(qOf(ctx, idx, qid)); return idx.qActive[qid]; }

  function gather(opts) {
    opts = opts || {};
    var store = opts.store || WB.LearningStore;
    var map = opts.map || root.WB_MAP || { subjects: [] };
    var dataRef = root.DATA || (typeof DATA !== 'undefined' ? DATA : null);
    var cards = opts.cards || (dataRef && dataRef.cards) || [];
    var labs = opts.labs || (root.WB_LABS && root.WB_LABS.labs) || toArray(opts.labsArr);
    var events = opts.events || (store ? store.readEvents() : []);
    var prefs = opts.prefs || (store ? store.readPrefs() : { minutes: 25, energy: 'mid', swap: 0 });
    var now = opts.now instanceof Date ? opts.now : (opts.now ? new Date(opts.now) : new Date());
    var tasks = opts.tasks || (store ? store.readLegacy('xy-v2-tasks-v1', []) : []);
    var planAll = opts.plan || (store ? store.readLegacy('wb-day-plan-v1', []) : []);
    var reviewRaw = opts.review || (store ? store.readLegacy('xy-v2-card-review-v1', {}) : {});
    var reciteRaw = opts.recite || (store ? store.readLegacy('wb-recite-v1', {}) : {});
    var notes = opts.notes || (store ? store.readLegacy('wb-quick-notes-v1', []) : []);
    var blocks = opts.blocks || (store ? store.readBlocks() : []);
    var active = opts.active || (store ? store.getActiveBlock() : null);
    var ls = root.WB && root.WB.learningState;
    var weekSlots = [];
    try { weekSlots = ls && typeof ls.slotsForToday === 'function' ? toArray(ls.slotsForToday()) : []; } catch (e) { weekSlots = []; }
    var shards = opts.shards || root.WB_LEARNING_SHARDS || {};
    var briefs = opts.cardBrief || root.WB_CARD_BRIEF || {};
    var methodsIn = toArray(opts.methods);
    var methodsAll = methodsIn.length ? methodsIn : toArray(dataRef && dataRef.methods && dataRef.methods.methods);
    var templates = opts.templates || (root.WB_TEMPLATES && Array.isArray(root.WB_TEMPLATES.list) ? root.WB_TEMPLATES : { list: [] });
    return {
      store: store, map: map, subjects: toArray(map && map.subjects), cards: toArray(cards), labs: toArray(labs), shards: shards,
      events: toArray(events), prefs: prefs, now: now, tasks: toArray(tasks),
      plan: toArray(planAll).filter(function (x) { return x && x.day === dateStr(now) && timeMin(x.start) >= 0 && timeMin(x.end) > timeMin(x.start); }).sort(function (a, b) { return timeMin(a.start) - timeMin(b.start); }),
      weekSlots: weekSlots, review: reviewRaw && typeof reviewRaw === 'object' && !Array.isArray(reviewRaw) ? reviewRaw : {},
      recite: reciteRaw && typeof reciteRaw === 'object' && !Array.isArray(reciteRaw) ? reciteRaw : {},
      notes: toArray(notes), blocks: toArray(blocks), active: active, ls: ls,
      cardBrief: briefs, methods: methodsAll, templates: templates,
      last: root.WB && root.WB.router && typeof root.WB.router.last === 'function' ? root.WB.router.last() : null
    };
  }

  function subjectName(sub) { return sub.name || sub.code || ''; }
  function subjectByCode(ctx, code) { return ctx.subjects.find(function (s) { return s.code === code; }) || null; }
  function cardById(ctx, id) { return ctx.cards.find(function (c) { return c.id === id; }) || null; }
  function shardFor(ctx, subjectCode) { return (ctx.shards && ctx.shards[subjectCode]) || null; }
  function relationFor(ctx, secId) {
    if (!secId) return null;
    var codes = Object.keys(ctx.shards || {});
    for (var i = 0; i < codes.length; i += 1) {
      var shard = ctx.shards[codes[i]];
      if (shard && shard.sections && shard.sections[secId]) return shard;
    }
    return null;
  }
  function sectionSupport(ctx, secId) {
    var out = function (ok, reason, code) { return { supported: ok, reason: reason, code: code || '', subjectCode: code || '' }; };
    if (!secId) return out(false, 'missing', '');
    var rec = sectionLookup(ctx).byId[secId];
    if (!rec) return out(false, 'missing', '');
    var code = rec.sub.code, idx = root.WB_LEARNING_INDEX, meta = idx && idx.subjects ? idx.subjects[code] : null;
    if (idx && idx.subjects) {
      if (!meta) return out(false, 'subject', code);
      if (meta.sections && meta.sections.indexOf(secId) < 0) return out(false, 'section', code);
      return out(true, '', code);
    }
    if (ctx.shards && Object.keys(ctx.shards).length) {
      var ok = Object.keys(ctx.shards).some(function (sc) { var s = ctx.shards[sc]; return s && s.sections && s.sections[secId]; });
      return ok ? out(true, '', code) : out(false, 'section', code);
    }
    return out(true, '', code);
  }
  function questionRelation(ctx, qid) {
    if (!qid) return null;
    var codes = Object.keys(ctx.shards || {});
    for (var i = 0; i < codes.length; i += 1) {
      var shard = ctx.shards[codes[i]];
      var hit = toArray(shard && shard.questions).find(function (q) { return q.id === qid; });
      if (hit) return hit;
    }
    return null;
  }
  function deriveIndex(c) {
    var ctx = isCtx(c) ? c : ctxOf(c);
    var idx = { node: {}, nodeQuiz: {}, nodeCard: {}, nodeSelf: {}, quiz: [], quizLatest: {}, quizByQid: {}, errTag: {}, card: {}, secBlocks: {}, secEvents: {}, errors: null, due: null, recite: [] };
    ctx.events.forEach(function (ev) {
      if (!ev || typeof ev !== 'object') return;
      var refs = ev.refs || {};
      if (ev.kind === 'recite_done') idx.recite.push(ev);
      if (ev.kind === 'block_step' && refs.nodeId) {
        var v = ev.value || {};
        var state = v.state || v.result || '';
        if (state && state !== 'paused' && STEP_STATES[state] && (!idx.node[refs.nodeId] || tsMs(ev.ts) >= tsMs(idx.node[refs.nodeId].ts))) idx.node[refs.nodeId] = { state: String(state), ts: ev.ts };
      }
      if (ev.kind === 'quiz_attempt') {
        idx.quiz.push(ev);
        var qid = attemptQid(ev);
        if (qid && attemptSelf(ev)) idx.nodeSelf[qid] = (idx.nodeSelf[qid] || 0) + 1;
        if (qid && !attemptSelf(ev)) {
          if (refs.nodeId) { (idx.nodeQuiz[refs.nodeId] = idx.nodeQuiz[refs.nodeId] || []).push(ev); }
          if (!idx.quizLatest[qid] || tsMs(ev.ts) >= tsMs(idx.quizLatest[qid].ts)) idx.quizLatest[qid] = ev;
          (idx.quizByQid[qid] = idx.quizByQid[qid] || []).push(ev);
        }
      }
      if (ev.kind === 'quiz_error_tag') {
        var tagQid = refs.questionId || (ev.value && ev.value.questionId) || '';
        var tag = ev.value && (ev.value.tag || ev.value.value);
        if (tagQid && tag) idx.errTag[tagQid] = String(tag);
      }
      if (ev.kind === 'card_recall' && refs.cardId) {
        var r = ev.value && (ev.value.result || ev.value.value);
        if (r && (!idx.card[refs.cardId] || tsMs(ev.ts) >= tsMs(idx.card[refs.cardId].ts))) idx.card[refs.cardId] = { result: String(r), ts: ev.ts };
        if (refs.nodeId) {
          var prevCard = idx.nodeCard[refs.nodeId];
          if (!prevCard || tsMs(ev.ts) >= tsMs(prevCard.ts)) idx.nodeCard[refs.nodeId] = { result: String(r || (prevCard && prevCard.result) || ''), ts: ev.ts, count: (prevCard ? prevCard.count : 0) + 1 };
          else prevCard.count += 1;
        }
      }
      if (refs.secId) {
        if (ev.kind === 'block_start' || ev.kind === 'block_end' || ev.kind === 'block_step') {
          idx.secBlocks[refs.secId] = idx.secBlocks[refs.secId] || [];
          idx.secBlocks[refs.secId].push(ev);
        }
        idx.secEvents[refs.secId] = idx.secEvents[refs.secId] || [];
        idx.secEvents[refs.secId].push(ev);
      }
    });
    return idx;
  }
  function sectionLookup(ctx) {
    var byId = {}, list = [];
    ctx.subjects.forEach(function (sub) {
      toArray(sub.chapters).forEach(function (ch, ci) {
        toArray(ch.sections).forEach(function (sec, si) {
          var rec = { sec: sec, sub: sub, ch: ch, ci: ci, si: si, id: sec.id || (sub.code + '-' + ci + '-' + si), nodes: toArray(sec.nodes) };
          byId[rec.id] = rec;
          list.push(rec);
        });
      });
    });
    return { byId: byId, list: list };
  }
  function findSectionByText(ctx, subjectCode, text) {
    var lookup = sectionLookup(ctx);
    var pool = lookup.list.filter(function (r) { return !subjectCode || r.sub.code === subjectCode; });
    var n = norm(text);
    if (!n) return null;
    var best = null, score = 0;
    pool.forEach(function (r) {
      var no = norm(r.sec.no || '');
      var title = norm(r.sec.title || '');
      var s = 0;
      if (no && n.indexOf(no) >= 0) s += 3;
      if (title && (n.indexOf(title) >= 0 || title.indexOf(n) >= 0)) s += 2;
      toArray(r.nodes).forEach(function (nd) {
        var k = norm(nd && nd.k);
        if (k.length >= 2 && n.indexOf(k) >= 0) s += 1;
      });
      if (s > score) { score = s; best = r; }
    });
    return score >= 2 ? best : null;
  }
  function matchCardSection(ctx, card, cache) {
    if (!card || !card.title) return null;
    var lookup = cache.lookup || (cache.lookup = sectionLookup(ctx));
    var sub = ctx.subjects.find(function (s) { return subjectName(s) === card.subject || s.code === card.subject; });
    var pool = lookup.list.filter(function (r) { return !sub || r.sub.code === sub.code; });
    var ct = norm(card.title);
    if (!ct) return null;
    var hit = null;
    pool.forEach(function (r) {
      if (hit) return;
      var inSec = toArray(r.nodes).some(function (nd) {
        var k = norm(nd && nd.k);
        return k.length >= 2 && (ct.indexOf(k) >= 0 || k.indexOf(ct) >= 0);
      });
      if (!inSec) {
        var st = norm(r.sec.title || '');
        inSec = st.length >= 2 && (ct.indexOf(st) >= 0 || st.indexOf(ct) >= 0);
      }
      if (inSec) hit = r;
    });
    return hit;
  }
  function nodeStateFor(nodeId, ctx, idx, relSec) {
    var step = idx.node[nodeId] || null;
    var stepState = step && STEP_STATES[step.state] ? step.state : '';
    var cardEv = idx.nodeCard[nodeId] || null;
    var cardResult = cardEv ? String(cardEv.result || '') : '';
    var linked = [];
    toArray(relSec && relSec.types).forEach(function (t) {
      if (toArray(t.nodeIds).indexOf(nodeId) < 0) return;
      toArray(t.questionIds).forEach(function (qid) { if (activeQ(ctx, idx, qid) && linked.indexOf(qid) < 0) linked.push(qid); });
    });
    var maxEv = null;
    linked.forEach(function (qid) {
      var ev = idx.quizLatest && idx.quizLatest[qid];
      if (ev && (!maxEv || tsMs(ev.ts) >= tsMs(maxEv.ts))) maxEv = ev;
    });
    var maxVerdict = maxEv ? attemptVerdictOf(maxEv) : '';
    var selfCount = 0, objAttempts = 0, objCorrect = 0, objWrong = 0;
    linked.forEach(function (qid) { selfCount += (idx.nodeSelf && idx.nodeSelf[qid]) || 0; });
    idx.quiz.forEach(function (ev) {
      if (attemptSelf(ev)) return;
      if (linked.indexOf(attemptQid(ev)) < 0) return;
      objAttempts += 1;
      var vd = attemptVerdictOf(ev);
      if (vd === 'correct') objCorrect += 1; else if (vd === 'wrong') objWrong += 1;
    });
    var cardCount = cardEv ? (cardEv.count || 0) : 0;
    var evidence = (step ? 1 : 0) + objAttempts + cardCount + selfCount;
    var detail = { objectiveCorrect: objCorrect, objectiveWrong: objWrong, selfAttempts: selfCount, cardRecalls: cardCount, stepMark: stepState };
    var state;
    if (!evidence) state = '未学';
    else if (maxVerdict === 'wrong' || stepState === 'stuck' || cardResult === 'forgot') state = '待复习';
    else if (maxVerdict === 'correct') state = '过关';
    else if (stepState === 'known') state = '待验证';
    else if (stepState === 'fuzzy' || cardResult === 'fuzzy') state = '会一点';
    else state = '见过';
    return { state: state, label: nodeLabel(state), evidence: evidence, evidenceDetail: detail };
  }
  function sectionSummary(ctx, rec, idx, cache) {
    var rel = relationFor(ctx, rec.id);
    var relSec = rel && rel.sections && rel.sections[rec.id];
    var relTypes = toArray(relSec && relSec.types);
    var nodes = rec.nodes.map(function (nd) {
      var ns = nodeStateFor(nd.k, ctx, idx, relSec);
      return { id: nd.k, title: nd.k, note: nd.v || '', state: ns.state, label: ns.label, evidence: ns.evidence, evidenceDetail: ns.evidenceDetail };
    });
    var passed = nodes.filter(function (n) { return n.state === '过关'; }).length;
    var seen = nodes.filter(function (n) { return n.state !== '未学'; }).length;
    var weak = nodes.filter(function (n) { return n.state === '待复习' || n.state === '会一点'; }).length;
    var selfMarked = nodes.filter(function (n) { return n.evidenceDetail.stepMark || n.evidenceDetail.selfAttempts > 0; }).length;
    var live = ctx.blocks.find(function (b) { return b && (b.status === 'active' || b.status === 'paused') && b.targetRefs && b.targetRefs.secId === rec.id; });
    var secEv = idx.secEvents[rec.id] || [];
    var types = relTypes.map(function (t) {
      var qids = toArray(t.questionIds);
      var activeIds = qids.filter(function (qid) { return activeQ(ctx, idx, qid); });
      var passedQ = 0, attempted = 0, wrong = 0;
      activeIds.forEach(function (qid) {
        var ev = idx.quizLatest && idx.quizLatest[qid];
        if (!ev) return;
        var refs = ev.refs || {};
        if (!refs.secId || refs.secId !== rec.id || !refs.typeId || refs.typeId !== t.id) return;
        attempted += 1;
        if (attemptVerdictOf(ev) === 'correct') passedQ += 1; else wrong += 1;
      });
      var count = activeIds.length;
      return { id: t.id, name: t.name, count: count, questionIds: qids, activeQuestionIds: activeIds, nodeIds: toArray(t.nodeIds), attempted: attempted, passed: passedQ, wrong: wrong, done: count > 0 && passedQ > 0, canPractice: count > 0, label: count === 0 ? '暂无可用题（不可过关）' : '' };
    });
    var typePassed = types.filter(function (t) { return t.done; }).length;
    var typesWithQuestions = types.filter(function (t) { return t.count > 0; }).length;
    var activityEvents = secEv.filter(function (e) { return ACTIVITY_KINDS[e.kind] && (e.kind !== 'quiz_attempt' || !!attemptQid(e)); });
    var activityCount = activityEvents.length;
    var objectiveCorrectCount = secEv.filter(function (e) { return !attemptSelf(e) && attemptVerdictOf(e) === 'correct' && activeQ(ctx, idx, attemptQid(e)); }).length;
    var anyTypeEvidence = types.some(function (t) { return t.attempted > 0 || t.passed > 0 || t.wrong > 0; });
    var allPassed = nodes.length > 0 && passed === nodes.length && typesWithQuestions > 0 && types.every(function (t) { return !(t.count > 0) || t.done; }) && objectiveCorrectCount > 0;
    var hasObjective = typePassed > 0 || (nodes.length > 0 && passed >= Math.ceil(nodes.length * 0.6));
    var state = '未学', label = '未学';
    if (live) { state = '在学'; label = '在学'; }
    else if (!activityEvents.length && !seen && !anyTypeEvidence) { state = '未学'; label = '未学'; }
    else if (allPassed) { state = '已过关'; label = '已过关'; }
    else if (hasObjective) { state = '待巩固'; label = '待巩固'; }
    else { state = '在学'; label = '在学'; }
    var due = (idx.due || []).filter(function (d) { return d.secId === rec.id; }).length;
    var errors = (idx.errors || []).filter(function (e) { return e.secId === rec.id; }).length;
    return { rec: rec, id: rec.id, no: rec.sec.no || (rec.ci + 1) + '.' + (rec.si + 1), title: rec.sec.title || rec.sec.no || '', state: state, label: label, nodes: nodes, nodeCount: nodes.length, passed: passed, nodePassed: passed, nodeSelfMarked: selfMarked, seen: seen, weak: weak, due: due, errors: errors, types: types, typeCount: types.length, typePassed: typePassed, typesWithQuestions: typesWithQuestions, activityCount: activityCount, objectiveCorrectCount: objectiveCorrectCount };
  }

  function readDue(ctx) {
    var today = dateStr(ctx.now);
    var out = [];
    Object.keys(ctx.review || {}).forEach(function (id) {
      var rec = ctx.review[id];
      if (!rec || typeof rec !== 'object') return;
      var due = String(rec.due || '');
      var again = String(rec.again || '');
      if (!((due && due <= today) || again === today)) return;
      var card = cardById(ctx, id);
      if (!card) return;
      out.push({ id: id, cardId: id, card: card, title: card.title || id, subject: card.subject || '', subjectCode: codeOfSubject(ctx, card.subject), box: Number(rec.box) || 0, due: due || today, again: again === today });
    });
    return out.sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
  }
  function codeOfSubject(ctx, nameOrCode) {
    var sub = ctx.subjects.find(function (s) { return s.name === nameOrCode || s.code === nameOrCode; });
    return sub ? sub.code : '';
  }
  function readErrors(ctx) {
    var latest = {}, tags = {};
    ctx.events.forEach(function (ev) {
      if (ev.kind === 'quiz_error_tag') {
        var tr = ev.refs || {};
        var tq = tr.questionId || (ev.value && ev.value.questionId) || '';
        var tval = ev.value && (ev.value.tag || ev.value.value);
        if (tq && tval) tags[tq] = String(tval);
        return;
      }
      if (ev.kind !== 'quiz_attempt') return;
      if (attemptSelf(ev)) return;
      var qid = attemptQid(ev);
      if (!qid) return;
      latest[qid] = ev;
    });
    var out = [];
    Object.keys(latest).forEach(function (qid) {
      var ev = latest[qid];
      var val = ev.value || {};
      if (attemptVerdictOf(ev) !== 'wrong') return;
      var refs = ev.refs || {};
      var rel = questionRelation(ctx, qid) || {};
      var secId = refs.secId || val.secId || rel.secId || '';
      var typeId = refs.typeId || val.typeId || rel.typeId || '';
      out.push({
        questionId: qid, title: refs.title || val.title || qid,
        subjectCode: refs.subject || val.subject || rel.subject || '',
        source: refs.source || val.source || rel.source || '',
        secId: secId, typeId: typeId, level: rel.level || refs.level || val.level || '',
        tag: tags[qid] || refs.errorTag || val.errorTag || '错因未标', ts: ev.ts
      });
    });
    out.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
    return out;
  }
  function withQueues(ctx) {
    var idx = deriveIndex(ctx);
    idx.due = readDue(ctx);
    idx.errors = readErrors(ctx);
    idx.lookup = sectionLookup(ctx);
    return idx;
  }

  function subjectState(code, opts) {
    var ctx = ctxOf(opts);
    if (!code) code = ctx.prefs.progressSubject || (ctx.ls && ctx.ls.lastSubject && ctx.ls.lastSubject()) || 'SX';
    var sub = subjectByCode(ctx, code);
    if (!sub) return { code: code, name: code, sections: [], stats: { sections: 0, passed: 0, seen: 0, due: 0, errors: 0 }, current: null };
    var idx = opts && opts._idx ? opts._idx : withQueues(ctx);
    var pos = ctx.ls && ctx.ls.getPos ? ctx.ls.getPos(code) : { ci: 0, si: 0 };
    var sections = [];
    toArray(sub.chapters).forEach(function (ch, ci) {
      toArray(ch.sections).forEach(function (sec, si) {
        var rec = { sec: sec, sub: sub, ch: ch, ci: ci, si: si, id: sec.id || (code + '-' + ci + '-' + si), nodes: toArray(sec.nodes) };
        var s = sectionSummary(ctx, rec, idx, idx);
        s.chapterTitle = ch.title || '';
        s.book = ch.book || ch.volume || '';
        s.isCurrent = ci === pos.ci && si === pos.si;
        sections.push(s);
      });
    });
    var stats = {
      sections: sections.length,
      passed: sections.reduce(function (n, s) { return n + s.passed; }, 0),
      seen: sections.reduce(function (n, s) { return n + s.seen; }, 0),
      nodeTotal: sections.reduce(function (n, s) { return n + s.nodeCount; }, 0),
      due: sections.reduce(function (n, s) { return n + s.due; }, 0),
      errors: sections.reduce(function (n, s) { return n + s.errors; }, 0)
    };
    var cur = sections.find(function (s) { return s.isCurrent; }) || sections[0] || null;
    return { code: code, name: subjectName(sub), subject: sub, sections: sections, stats: stats, current: cur };
  }
  function sectionState(secId, opts) {
    var ctx = ctxOf(opts);
    var idx = opts && opts._idx ? opts._idx : withQueues(ctx);
    var rec = (idx.lookup && idx.lookup.byId) ? idx.lookup.byId[secId] : sectionLookup(ctx).byId[secId];
    if (!rec) return null;
    var s = sectionSummary(ctx, rec, idx, idx);
    var packOpts = Object.assign({}, isCtx(opts) ? {} : (opts || {}), { _ctx: ctx, _idx: idx });
    var pack = prepPack(secId, packOpts);
    s.book = rec.ch.book || rec.ch.volume || '';
    s.chapterTitle = rec.ch.title || '';
    s.up = toArray(rec.sec.up);
    s.down = toArray(rec.sec.down);
    s.errorsList = toArray(rec.sec.errors);
    s.labs = pack.labs;
    s.cards = pack.cards;
    s.ci = rec.ci; s.si = rec.si; s.subjectCode = rec.sub.code; s.subjectName = subjectName(rec.sub);
    return s;
  }
  function dueQueue(opts) {
    var ctx = ctxOf(opts);
    var idx = (opts && opts._idx) || withQueues(ctx);
    var list = idx.due.map(function (d) {
      var m = matchCardSection(ctx, d.card, idx);
      return { cardId: d.cardId, title: d.title, subject: d.card.subject || '', subjectCode: d.subjectCode, secId: m ? m.id : '', secTitle: m ? (m.sec.title || m.sec.no || '') : '', box: d.box, due: d.due, again: d.again };
    });
    var fSubject = extraOpt(opts, 'subject'), fSec = extraOpt(opts, 'secId');
    if (fSubject) list = list.filter(function (x) { return x.subjectCode === fSubject; });
    if (fSec) list = list.filter(function (x) { return x.secId === fSec; });
    return list;
  }
  function errorQueue(opts) {
    var ctx = ctxOf(opts);
    var idx = (opts && opts._idx) || withQueues(ctx);
    var list = (idx.errors || readErrors(ctx)).slice();
    var fSubject = extraOpt(opts, 'subject'), fSec = extraOpt(opts, 'secId'), fLimit = Number(extraOpt(opts, 'limit'));
    if (fSubject) list = list.filter(function (x) { return x.subjectCode === fSubject; });
    if (fSec) list = list.filter(function (x) { return x.secId === fSec; });
    if (fLimit > 0) list = list.slice(0, fLimit);
    return list;
  }
  var SOURCE_NAMES = { 'textbook-b': '人教B版教材', textbook: '教材原题', guide: '思想方法导引', 'gk2026-hb': '2026 湖北高考', 'gk2025-hb': '2025 湖北高考' };
  function sourceName(code) { return SOURCE_NAMES[code] || code || '来源未标'; }
  function oneLine(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n || 120); }
  function inferSourceOf(id) {
    var s = String(id || '');
    if (s.indexOf('TEXTBOOK-B-') === 0) return 'textbook-b';
    if (s.indexOf('TEXTBOOK-') === 0) return 'textbook';
    if (s.indexOf('GUIDE-') === 0) return 'guide';
    if (s.indexOf('GK2026-') === 0) return 'gk2026-hb';
    if (s.indexOf('GK2025-') === 0) return 'gk2025-hb';
    return '';
  }
  function prepPack(secId, opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    var rec = (idx.lookup && idx.lookup.byId) ? idx.lookup.byId[secId] : sectionLookup(ctx).byId[secId];
    if (!rec) return { secId: secId, section: null, nodes: [], cards: [], labs: [], errors: [], up: [], down: [], types: [], methods: [], examples: [], exampleTotal: 0, selfTest: null, questionCount: 0 };
    var rel = relationFor(ctx, secId);
    var relSec = rel && rel.sections && rel.sections[secId];
    var briefs = extraOpt(opts, 'cardBrief') || ctx.cardBrief || {};
    var cards = [];
    function pushCard(c, node) {
      var existing = cards.find(function (x) { return x.id === c.id; });
      var brief = briefs[c.id] || {};
      if (!existing) {
        existing = { id: c.id, title: c.title || c.id, kind: c.kind || '', board: c.board || '', nodes: [], brief: toArray(brief.lines).slice(0, 3), judge: brief.judge || '', secId: brief.secId || '' };
        cards.push(existing);
      }
      if (node && existing.nodes.indexOf(node) < 0) existing.nodes.push(node);
    }
    if (relSec) {
      var nodeCards = relSec.nodeCards || {};
      Object.keys(nodeCards).forEach(function (node) {
        toArray(nodeCards[node]).forEach(function (id) {
          var c = cardById(ctx, id);
          if (c) pushCard(c, node);
        });
      });
    } else {
      var terms = [];
      toArray(rec.sec.nodes).forEach(function (nd) { var k = norm(nd && nd.k); if (k.length >= 2) terms.push(k); });
      var st = norm(rec.sec.title || '');
      if (st.length >= 2) terms.push(st);
      var matches = [];
      ctx.cards.forEach(function (c) {
        if (!c || !c.title) return;
        if (subjectName(rec.sub) !== c.subject && rec.sub.code !== c.subject) return;
        var ct = norm(c.title);
        var hit = terms.some(function (t) { return ct.indexOf(t) >= 0 || t.indexOf(ct) >= 0; });
        if (hit) matches.push({ card: c, score: ct.length });
      });
      matches.sort(function (a, b) { return a.score - b.score; });
      matches.slice(0, 8).forEach(function (m) { pushCard(m.card); });
    }
    var labs;
    if (relSec) {
      labs = toArray(relSec.labs).map(function (link) {
        var hit = ctx.labs.find(function (l) { return l && l.id === link.id; });
        return { id: link.id, title: (hit && hit.title) || link.id, scope: '本节', steps: (hit && hit.steps) || [], why: (hit && hit.why) || link.note || '', nodeIds: toArray(link.nodeIds) };
      });
    } else {
      labs = ctx.labs.filter(function (l) {
        if (!l) return false;
        if (l.s && l.s !== rec.sub.code) return false;
        var lc = norm(l.ch || '');
        var ch = norm(rec.ch.title || '');
        return lc && ch && (lc === ch || lc.indexOf(ch) >= 0 || ch.indexOf(lc) >= 0);
      }).map(function (l) { return { id: l.id, title: l.title || l.id, scope: '本章', steps: l.steps || [], why: l.why || '' }; });
    }
    var methodsAll = toArray(extraOpt(opts, 'methods'));
    if (!methodsAll.length) methodsAll = toArray(ctx.methods);
    var methodById = {};
    methodsAll.forEach(function (m) { if (m && m.id) methodById[m.id] = m; });
    var relTypes = toArray(relSec && relSec.types);
    var methods = [], seenMethod = {};
    var qMeta = {};
    var guideNo = {};
    var quizItems = toArray(extraOpt(opts, 'quizItems'));
    var itemById = {};
    Object.keys(ctx.shards || {}).forEach(function (code) {
      toArray(ctx.shards[code] && ctx.shards[code].questions).forEach(function (q) {
        if (!q) return;
        if (q.id) qMeta[q.id] = q;
      });
    });
    quizItems.forEach(function (it) {
      if (!it || !it.id) return;
      itemById[it.id] = it;
      if (it.source === 'guide' && it.methodNo && it.subject) {
        guideNo[it.subject] = guideNo[it.subject] || {};
        if (!guideNo[it.subject][it.methodNo]) guideNo[it.subject][it.methodNo] = it.methodName || ('方法 ' + it.methodNo);
      }
    });
    var subCode = rec.sub && rec.sub.code;
    var types = relTypes.map(function (t) {
      var refs = toArray(t.methodRefs);
      refs.forEach(function (mid) {
        if (seenMethod[mid]) return;
        var m = methodById[mid];
        var title = m ? (m.title || mid) : ((guideNo[subCode] && guideNo[subCode][mid]) || ('方法 ' + mid));
        seenMethod[mid] = true;
        methods.push({ id: mid, title: title, when: m ? (m.when || m.oneLine || '') : '导引方法' });
      });
      var qids = toArray(t.questionIds);
      return { id: t.id, name: t.name, count: qids.length, nodeIds: toArray(t.nodeIds), methodRefs: refs, exampleIds: qids.slice(0, 3) };
    });
    var examples = [];
    relTypes.forEach(function (t) {
      toArray(t.questionIds).forEach(function (qid) {
        var q = qMeta[qid] || {};
        var item = itemById[qid] || null;
        var source = q.source || (item && item.source) || inferSourceOf(qid);
        var level = q.level || (item && item.level) || '';
        var stem = item && item.stem ? oneLine(item.stem, 160) : '';
        var ref = item ? (item.sourceRef || item.sourceTitle || '') : '';
        examples.push({ id: qid, typeId: t.id, typeName: t.name, source: source, sourceName: sourceName(source), level: level, stem: stem, ref: ref });
      });
    });
    function exRank(x) { var b = x.source === 'textbook-b'; var a = x.level === 'A'; return a && b ? 0 : (b ? 1 : (a ? 2 : 3)); }
    examples.sort(function (a, b) { return exRank(a) - exRank(b); });
    var exampleTotal = examples.length;
    var selfTest = null;
    for (var i = 0; i < examples.length && !selfTest; i += 1) {
      if (examples[i].source !== 'gk2026-hb' && examples[i].source !== 'gk2025-hb') continue;
      var it = itemById[examples[i].id];
      if (it && (it.answer || it.solution)) {
        selfTest = { id: it.id, source: examples[i].source, sourceName: examples[i].sourceName, level: examples[i].level, typeName: examples[i].typeName, stem: oneLine(it.stem, 220), answer: it.answer || '', solution: oneLine(it.solution || it.idea || '', 260) };
      }
    }
    return {
      secId: secId, section: rec.sec, chapter: rec.ch, subject: rec.sub,
      nodes: toArray(rec.sec.nodes).map(function (n) { return { k: n.k, v: n.v || '' }; }),
      cards: cards, labs: labs, errors: toArray(rec.sec.errors), up: toArray(rec.sec.up), down: toArray(rec.sec.down),
      types: types, methods: methods, examples: examples.slice(0, 8), exampleTotal: exampleTotal, selfTest: selfTest,
      questionCount: relSec ? relTypes.reduce(function (n, t) { return n + toArray(t.questionIds).length; }, 0) : 0
    };
  }
  function prepPackMarkdown(secId, opts) {
    opts = opts || {};
    var pack = prepPack(secId, opts);
    if (!pack.section) return { secId: secId, filename: '备课包-' + secId + '.md', markdown: '# 备课包\n\n- 本节暂无（没有找到这一节）\n' };
    var subName = pack.subject ? subjectName(pack.subject) : '';
    var no = pack.section.no || '';
    var rawTitle = pack.section.title || secId;
    var title = (no && rawTitle.indexOf(no) !== 0) ? no + ' ' + rawTitle : rawTitle;
    var lines = [];
    lines.push('# ' + title + ' · 备课包');
    lines.push('');
    lines.push('> ' + subName + ' · ' + ((pack.chapter && pack.chapter.title) || '章节未标') + ' · 生成日期 ' + dateStr(new Date()));
    lines.push('> 由本地关系索引、节点卡与已有题库拼装；不新编事实、不编题，题源与答案以原书/原卷为准。');
    lines.push('');
    lines.push('## 1. 本节目标与前后衔接');
    if (pack.nodes.length) lines.push('- 核心节点：' + pack.nodes.map(function (n) { return n.k + (n.v ? '（' + n.v + '）' : ''); }).join('；'));
    else lines.push('- 本节暂无节点数据');
    lines.push('- 前置：' + (pack.up.length ? pack.up.join('、') : '本节暂无'));
    lines.push('- 后续：' + (pack.down.length ? pack.down.join('、') : '本节暂无'));
    lines.push('');
    lines.push('## 2. 核心概念卡');
    if (pack.cards.length) {
      pack.cards.forEach(function (c) {
        lines.push('- 《' + c.title + '》（卡号 ' + c.id + '）' + (c.brief && c.brief.length ? '：' + c.brief.join(' ') : '：摘要见原卡'));
        if (c.judge) lines.push('  - 判定：' + c.judge);
      });
    } else lines.push('- 本节暂无已关联的概念卡');
    lines.push('');
    lines.push('## 3. 易错点');
    if (pack.errors.length) pack.errors.forEach(function (e) { lines.push('- ' + e); });
    else lines.push('- 本节暂无易错记录');
    lines.push('');
    lines.push('## 4. 方法与题型');
    if (pack.types.length) {
      pack.types.forEach(function (t) {
        var mrefs = (t.methodRefs || []).map(function (id) { var m = pack.methods.find(function (x) { return x.id === id; }); return m ? m.title : id; });
        lines.push('- ' + t.name + '：' + t.count + ' 题' + (t.nodeIds.length ? ' · 节点 ' + t.nodeIds.join('、') : '') + (mrefs.length ? ' · 方法 ' + mrefs.join('、') : ''));
      });
      if (pack.methods.length) lines.push('- 本节方法：' + pack.methods.map(function (m) { return m.title + (m.when ? '（' + m.when + '）' : ''); }).join('；'));
    } else lines.push('- 本节暂无题型关系（关系索引尚未覆盖）');
    lines.push('');
    lines.push('## 5. 例题与练习题');
    if (pack.examples.length) {
      pack.examples.forEach(function (x, i) {
        lines.push((i + 1) + '. [' + x.sourceName + (x.level ? ' · ' + x.level + '级' : '') + '] ' + x.id + ' · ' + x.typeName + (x.stem ? '：' + x.stem : '（题干未载入，可在题库查看）') + (x.ref ? '（' + x.ref + '）' : ''));
      });
      if (pack.exampleTotal > pack.examples.length) lines.push('- 本节共 ' + pack.exampleTotal + ' 道关联题，其余见题库跟课练');
    } else lines.push('- 本节暂无已挂接题目');
    lines.push('');
    lines.push('## 6. 实验/模型');
    if (pack.labs.length) pack.labs.forEach(function (l) { lines.push('- ' + l.title + '（' + (l.scope || '本节') + '）' + (l.why ? '：' + l.why : '')); });
    else lines.push('- 本节暂无绑定实验或模型');
    lines.push('');
    lines.push('## 7. 30 秒自测');
    if (pack.selfTest) {
      lines.push('- 题：' + pack.selfTest.stem);
      if (pack.selfTest.answer) lines.push('- 答案：' + pack.selfTest.answer);
      if (pack.selfTest.solution) lines.push('- 解析：' + pack.selfTest.solution);
      lines.push('- 出处：' + pack.selfTest.sourceName + (pack.selfTest.level ? ' · ' + pack.selfTest.level + '级' : '') + ' · ' + pack.selfTest.id);
    } else lines.push('- 本节暂无带答案的自测题（不编答案；先用上面的例题自测）');
    lines.push('');
    lines.push('---');
    lines.push('备课包由守中致通本机生成；仅作给老师看/自己讲一遍的素材包。');
    var safeTitle = String(title).replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || secId;
    return { secId: secId, filename: '备课包-' + safeTitle + '.md', markdown: lines.join('\n') + '\n', pack: pack };
  }

  function examInfo(ctx) {
    var prefs = ctx.prefs || {};
    var plan = prefs.examPlan && typeof prefs.examPlan === 'object' ? prefs.examPlan : {};
    var raw = String(plan.date || '');
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    var date = '', daysLeft = null, active = false;
    if (m) {
      var target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (target.getFullYear() === Number(m[1]) && target.getMonth() === Number(m[2]) - 1 && target.getDate() === Number(m[3])) {
        date = raw;
        var today = new Date(ctx.now.getFullYear(), ctx.now.getMonth(), ctx.now.getDate());
        daysLeft = Math.round((target.getTime() - today.getTime()) / DAY);
        active = daysLeft >= 0 && daysLeft <= 60;
      }
    }
    return { plan: plan, date: date, daysLeft: daysLeft, active: active, hasPlan: !!date };
  }
  function examState(opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    var info = examInfo(ctx);
    var plan = info.plan || {};
    var weights = plan.weights || {};
    var configured = toArray(plan.subjects).filter(function (c) { return !!subjectByCode(ctx, c); });
    var subs = configured.length ? configured : ctx.subjects.map(function (s) { return s.code; });
    var shared = { _ctx: ctx, _idx: idx };
    var order = {};
    ctx.subjects.forEach(function (s, i) { order[s.code] = i; });
    var subjectRows = [], allSections = [], typeRows = [];
    var totals = { subjects: 0, sections: 0, unlearned: 0, learning: 0, passed: 0, due: 0, errors: 0, types: 0, typesPassed: 0, typesPending: 0 };
    subs.forEach(function (code) {
      var st = subjectState(code, shared);
      if (!st || !st.subject) return;
      totals.subjects += 1;
      var weight = Number(weights[code]) || 1;
      var rows = toArray(st.sections).map(function (s) {
        var pending = toArray(s.types).filter(function (t) { return !t.done; });
        var row = {
          subjectCode: code, subjectName: st.name, weight: weight,
          id: s.id, no: s.no, title: s.title, chapterTitle: s.chapterTitle, state: s.state, label: s.label,
          passed: s.passed, nodeCount: s.nodeCount, seen: s.seen, weak: s.weak, due: s.due, errors: s.errors,
          typeCount: s.typeCount, typePassed: s.typePassed, types: s.types, topType: pending[0] || null, pendingCount: pending.length,
          isCurrent: s.isCurrent
        };
        allSections.push(row);
        totals.sections += 1;
        totals.types += s.typeCount || 0;
        totals.typesPassed += s.typePassed || 0;
        if (s.state === '未学') totals.unlearned += 1;
        else if (s.state === '已过关') totals.passed += 1;
        else totals.learning += 1;
        pending.forEach(function (t) {
          typeRows.push({
            subjectCode: code, subjectName: st.name, weight: weight,
            secId: s.id, secTitle: s.title, chapterTitle: s.chapterTitle, state: s.state,
            typeId: t.id, typeName: t.name, count: t.count, passed: t.passed, attempted: t.attempted, wrong: t.wrong,
            errors: s.errors || 0, due: s.due || 0,
            score: weight * 10 + (t.wrong ? 4 : 0) + (s.errors ? 2 : 0) + (t.attempted ? 1 : 0)
          });
        });
        return row;
      });
      rows.sort(function (a, b) {
        var ra = a.state === '已过关' ? 1 : 0, rb = b.state === '已过关' ? 1 : 0;
        if (ra !== rb) return ra - rb;
        var sa = a.errors * 3 + a.weak * 2 + a.due + (a.state === '待巩固' ? 3 : a.state === '在学' ? 2 : 0);
        var sb = b.errors * 3 + b.weak * 2 + b.due + (b.state === '待巩固' ? 3 : b.state === '在学' ? 2 : 0);
        if (sa !== sb) return sb - sa;
        return 0;
      });
      subjectRows.push({
        code: code, name: st.name, weight: weight, sections: rows, stats: st.stats,
        typeCount: rows.reduce(function (n, r) { return n + r.typeCount; }, 0),
        typePassed: rows.reduce(function (n, r) { return n + r.typePassed; }, 0)
      });
    });
    totals.errors = (idx.errors || []).filter(function (e) { return subs.indexOf(e.subjectCode) >= 0; }).length;
    totals.due = (idx.due || []).filter(function (d) { return subs.indexOf(d.subjectCode) >= 0; }).length;
    totals.typesPending = Math.max(0, totals.types - totals.typesPassed);
    typeRows.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      var oa = order[a.subjectCode] == null ? 9 : order[a.subjectCode], ob = order[b.subjectCode] == null ? 9 : order[b.subjectCode];
      if (oa !== ob) return oa - ob;
      return String(a.typeId).localeCompare(String(b.typeId));
    });
    return {
      info: info, hasPlan: info.hasPlan, active: info.active, date: info.date, daysLeft: info.daysLeft,
      subjects: subjectRows, sections: allSections, types: typeRows, topTypes: typeRows.slice(0, 10), totals: totals
    };
  }
  function examChecklist(opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    var ex = examState({ _ctx: ctx, _idx: idx });
    var lines = [];
    lines.push('# 考前清单 · ' + (ex.date || '未设日期'));
    lines.push('');
    if (ex.hasPlan) {
      if (ex.daysLeft > 0) lines.push('- 还有 **' + ex.daysLeft + ' 天**');
      else if (ex.daysLeft === 0) lines.push('- **今天就是考试日**');
      else lines.push('- 考试日期已过（' + Math.abs(ex.daysLeft) + ' 天前），可在学情「备考模式」更新');
      lines.push('- 范围：当前册（必修一）· 学科：' + ex.subjects.map(function (s) { return s.name + '（权重 ' + s.weight + '）'; }).join('、'));
    } else {
      lines.push('- 尚未设置考试日期；以下按当前册全部学科汇总');
    }
    lines.push('- 总览：已过关 ' + ex.totals.passed + '/' + ex.totals.sections + ' 节 · 未学 ' + ex.totals.unlearned + ' 节 · 在学/待巩固 ' + ex.totals.learning + ' 节 · 未过关题型 ' + ex.totals.typesPending + ' 个 · 错题 ' + ex.totals.errors + ' 题 · 到期卡 ' + ex.totals.due + ' 张');
    lines.push('');
    ex.subjects.forEach(function (sub) {
      lines.push('## ' + sub.name + '（权重 ' + sub.weight + '）');
      lines.push('');
      var passedSec = sub.sections.filter(function (s) { return s.state === '已过关'; }).length;
      var unlearned = sub.sections.filter(function (s) { return s.state === '未学'; }).length;
      lines.push('- 节进度：已过关 ' + passedSec + '/' + sub.sections.length + ' · 未学 ' + unlearned + ' · 题型已过关 ' + sub.typePassed + '/' + sub.typeCount);
      lines.push('');
      lines.push('### 未过关题型');
      var pending = ex.types.filter(function (t) { return t.subjectCode === sub.code; });
      if (pending.length) {
        pending.slice(0, 12).forEach(function (t) {
          lines.push('- ' + t.secTitle + ' · ' + t.typeName + '：共 ' + t.count + ' 题，已对 ' + t.passed + '，已练 ' + t.attempted + (t.wrong ? '，错 ' + t.wrong + ' 题' : ''));
        });
        if (pending.length > 12) lines.push('- …另有 ' + (pending.length - 12) + ' 个，见学情掌握地图');
      } else {
        lines.push('- 暂无未过关题型（关系索引尚未覆盖或已全部过关）');
      }
      lines.push('');
      lines.push('### 易错与错题');
      var errList = (idx.errors || []).filter(function (e) { return e.subjectCode === sub.code; });
      if (errList.length) {
        var tagCounts = {};
        errList.forEach(function (e) { var tg = e.tag || '错因未标'; tagCounts[tg] = (tagCounts[tg] || 0) + 1; });
        lines.push('- 错因分布：' + Object.keys(tagCounts).sort(function (a, b) { return tagCounts[b] - tagCounts[a]; }).map(function (k) { return k + ' ' + tagCounts[k] + ' 题'; }).join(' · '));
        errList.slice(0, 12).forEach(function (e) {
          var rel = questionRelation(ctx, e.questionId) || {};
          var rec = idx.lookup && idx.lookup.byId ? idx.lookup.byId[e.secId || rel.secId || ''] : null;
          lines.push('- ' + ((rec && (rec.sec.title || rec.sec.no)) || '未归节') + ' · 错因：' + (e.tag || '错因未标'));
        });
        if (errList.length > 12) lines.push('- …另有 ' + (errList.length - 12) + ' 题在回炉队列');
      } else {
        lines.push('- 暂无错题证据');
      }
      lines.push('');
      if (sub.code === 'YW' || sub.code === 'YY') {
        var rvSub = reciteEvidence(ctx).titlesOf(sub.code);
        lines.push('### 必背篇目（背诵证据）');
        if (rvSub.length) rvSub.slice(0, 12).forEach(function (t) { lines.push('- ' + t.title + '：已背 ' + t.count + ' 次，最近 ' + (t.last || '—')); });
        else lines.push('- 暂无背诵证据（在必背页点「已背」后写入 recite_done）');
        lines.push('');
      }
      lines.push('### 公式与要点（只取本节节点与已关联卡片）');
      var pointCount = 0;
      var skipped = sub.sections.filter(function (s) { return s.state === '已过关'; });
      sub.sections.forEach(function (s) {
        if (s.state === '已过关' && sub.sections.length > 3) return;
        var rec = idx.lookup && idx.lookup.byId ? idx.lookup.byId[s.id] : null;
        var nodes = toArray(rec && rec.sec && rec.sec.nodes).map(function (n) { return n && n.k; }).filter(Boolean).slice(0, 6);
        var rel = relationFor(ctx, s.id);
        var relSec = rel && rel.sections && rel.sections[s.id];
        var cardTitles = [];
        if (relSec) {
          Object.keys(relSec.nodeCards || {}).forEach(function (node) {
            toArray(relSec.nodeCards[node]).forEach(function (cid) {
              var c = cardById(ctx, cid);
              if (c && c.title && cardTitles.indexOf(c.title) < 0 && cardTitles.length < 2) cardTitles.push(c.title);
            });
          });
        }
        if (!nodes.length && !cardTitles.length) return;
        pointCount += 1;
        if (pointCount <= 14) lines.push('- ' + s.title + '：' + (nodes.length ? '节点 ' + nodes.join('、') : '') + (cardTitles.length ? (nodes.length ? '；' : '') + '卡《' + cardTitles.join('》《') + '》' : ''));
      });
      if (!pointCount) lines.push('- 暂无节点或已关联卡片');
      if (skipped.length && pointCount > 14) lines.push('- …其余节点与卡片见解行相应');
      lines.push('');
      lines.push('### 还没碰 / 还没过');
      var notPassed = sub.sections.filter(function (s) { return s.state !== '已过关'; });
      if (notPassed.length) {
        lines.push('- ' + notPassed.slice(0, 24).map(function (s) { return s.title + '（' + s.state + '）'; }).join('；') + (notPassed.length > 24 ? '；…等 ' + notPassed.length + ' 节' : ''));
      } else {
        lines.push('- 全部节已过关');
      }
      lines.push('');
    });
    lines.push('---');
    lines.push('由本地学习证据生成；不编题、不补事实，题源与答案以原书/原卷为准。');
    var fname = '考前清单-' + (ex.date || dateStr(ctx.now)) + '.md';
    return { filename: fname, markdown: lines.join('\n') + '\n', state: ex };
  }
  function examPaper(opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    var info = examInfo(ctx);
    var wanted = toArray(extraOpt(opts, 'subjects'));
    if (!wanted.length) wanted = toArray(info.plan && info.plan.subjects);
    if (!wanted.length) wanted = ctx.subjects.map(function (s) { return s.code; });
    var limit = Math.max(1, Math.min(20, Number(extraOpt(opts, 'limit')) || 5));
    var picked = [], seen = {};
    function take(id, from, extra) {
      if (!id || seen[id] || picked.length >= limit) return;
      seen[id] = true;
      picked.push(Object.assign({ id: id, from: from }, extra || {}));
    }
    var errors = (idx.errors || []).filter(function (e) { return wanted.indexOf(e.subjectCode) >= 0; });
    errors.forEach(function (e) {
      take(e.questionId, 'error', { subjectCode: e.subjectCode, secId: e.secId, typeId: e.typeId, source: e.source, tag: e.tag });
    });
    var fromErrors = picked.length;
    if (picked.length < limit) {
      var shared = { _ctx: ctx, _idx: idx };
      var pool = [];
      wanted.forEach(function (code, ci) {
        var st = subjectState(code, shared);
        if (!st) return;
        toArray(st.sections).forEach(function (s) {
          toArray(s.types).forEach(function (t) {
            if (t.done) return;
            toArray(Array.isArray(t.activeQuestionIds) ? t.activeQuestionIds : t.questionIds).forEach(function (qid) {
              var rel = questionRelation(ctx, qid) || {};
              pool.push({
                id: qid, subjectCode: code, secId: s.id, typeId: t.id, source: rel.source || '', level: rel.level || '',
                score: (rel.level === 'A' ? 3 : rel.level === 'B' ? 2 : 1) + (rel.source === 'textbook-b' ? 1 : 0), ci: ci
              });
            });
          });
        });
      });
      pool.sort(function (a, b) { return (b.score - a.score) || (a.ci - b.ci) || String(a.id).localeCompare(String(b.id)); });
      pool.forEach(function (q) { take(q.id, 'type', q); });
    }
    return { limit: limit, ids: picked.map(function (x) { return x.id; }), items: picked, fromErrors: fromErrors, fromTypes: picked.length - fromErrors };
  }

  function sectionAction(rec, mode, minutes, reason) {
    var nodes = toArray(rec.sec.nodes).map(function (n) { return n.k; });
    var isPreview = mode === 'preview';
    var steps = isPreview ? [
      { id: 'orient', title: '定向：看本节位置与目标', minutes: 2 },
      { id: 'nodes', title: '看核心节点', minutes: 5 },
      { id: 'question', title: '写下 1 个问题', minutes: 2 },
      { id: 'close', title: '收口', minutes: 1 }
    ] : [
      { id: 'orient', title: '定向：本节目标', minutes: 3 },
      { id: 'nodes', title: '过节点', minutes: 18 },
      { id: 'types', title: '过题型', minutes: 14 },
      { id: 'labs', title: '看实验', minutes: 4 },
      { id: 'close', title: '收口', minutes: 6 }
    ];
    return {
      id: (isPreview ? 'preview:' : 'lesson:') + rec.id,
      kind: isPreview ? 'preview' : 'lesson',
      title: (isPreview ? '预习 ' : '学习 ') + (rec.sec.title || rec.sec.no || rec.id),
      reason: reason || (isPreview ? '先看一遍，降低上课阻力' : '按节推进，从目标到收口'),
      minutes: minutes || (isPreview ? 10 : 45),
      primaryLabel: isPreview ? '开始预习' : '开始这一节',
      steps: steps,
      targetRefs: { subject: rec.sub.code, secId: rec.id, ci: rec.ci, si: rec.si, nodes: nodes },
      priority: isPreview ? 40 : 15
    };
  }
  function previewActionFor(ctx, opts) {
    var code = extraOpt(opts, 'subject') || extraOpt(opts, 'code') || (ctx.ls && ctx.ls.lastSubject && ctx.ls.lastSubject()) || 'SX';
    var sub = subjectByCode(ctx, code) || ctx.subjects[0];
    if (!sub) return null;
    var idx = withQueues(ctx);
    var lookup = sectionLookup(ctx);
    var all = lookup.list.filter(function (r) { return r.sub.code === sub.code; });
    var pool = all.filter(function (r) { return sectionSupport(ctx, r.id).supported && !isReadingOnlyId(r.id); });
    if (!pool.length) return null;
    var pos = ctx.ls && ctx.ls.getPos ? ctx.ls.getPos(sub.code) : { ci: 0, si: 0 };
    var startIdx = all.findIndex(function (r) { return r.ci === pos.ci && r.si === pos.si; });
    if (startIdx < 0) startIdx = 0;
    var cur = all[startIdx];
    var curSupport = sectionSupport(ctx, cur.id);
    var curState = sectionSummary(ctx, cur, idx, idx);
    var after = pool.filter(function (r) { return (r.ci > cur.ci) || (r.ci === cur.ci && r.si > cur.si); });
    var pick = cur, reason = '';
    if (curSupport.supported && !isReadingOnlyId(cur.id) && curState.state === '未学') {
      pick = cur;
      reason = '当前这一节还没开始，用 10 分钟先看一遍';
    } else if (after.length) {
      pick = after[0];
      reason = curSupport.supported && !isReadingOnlyId(cur.id) ? '当前这一节已有进展，提前看下一节' : '当前起点先看下一节可学习内容';
    } else if (pool.indexOf(cur) >= 0) {
      pick = cur;
      reason = '当前这一节已有进展，回头再巩固一遍';
    } else {
      pick = pool[0];
      reason = '当前起点暂无可学习的挂节内容，从第一节可学习内容开始';
    }
    return sectionAction(pick, 'preview', 10, reason);
  }
  function errorAction(ctx, idx) {
    var list = idx.errors || [];
    if (!list.length) return null;
    var top = list.slice(0, 8);
    return {
      id: 'error:queue', kind: 'practice', title: '回炉错题 ' + list.length + ' 题',
      reason: '最近做错的题还没再对，先回炉再刷新题', minutes: Math.max(5, Math.min(20, top.length * 3)),
      primaryLabel: '开始回炉', steps: [{ id: 'drill', title: '逐题重做并标错因', minutes: Math.max(5, Math.min(20, top.length * 3)) }, { id: 'close', title: '收口', minutes: 2 }],
      targetRefs: { questionIds: top.map(function (e) { return e.questionId; }), subject: top[0].subjectCode || '' }, priority: 30
    };
  }
  function reciteTitleOfKey(key) {
    try { return decodeURIComponent(String(key || '')); } catch (e) { return String(key || ''); }
  }
  function reciteSubjectOfTitle(ctx, title) {
    var list = toArray(ctx && ctx.templates && ctx.templates.list);
    if (list.length) {
      var hit = list.find(function (x) { return x && x.title === title; });
      if (hit && hit.s) return hit.s;
    }
    return 'YW';
  }
  function templateEvidence(ctxOrOpts) {
    var ctx = ctxOf(ctxOrOpts);
    var latest = {};
    toArray(ctx.events).forEach(function (e) {
      if (!e || e.kind !== 'template_check') return;
      var r = e.refs || {};
      var id = String(r.tplId || '');
      if (!id) return;
      var v = e.value || {};
      if (v.reset === true) { delete latest[id]; return; }
      var idx = Number(v.index);
      if (!isFinite(idx) || idx < 0 || idx > 99) return;
      latest[id] = latest[id] || {};
      if (v.done === false) delete latest[id][idx];
      else latest[id][idx] = true;
    });
    var list = toArray(ctx.templates && ctx.templates.list);
    var byId = {};
    var checked = 0, total = 0, complete = 0;
    toArray(list).forEach(function (t) {
      var items = toArray(t && t.items);
      if (!t || !t.id || !items.length || t.kind === '背诵') return;
      var done = Object.keys(latest[t.id] || {}).map(Number).filter(function (i) { return i >= 0 && i < items.length; }).sort(function (a, b) { return a - b; });
      byId[t.id] = { id: t.id, subject: t.s || '', kind: t.kind || '', title: t.title || '', done: done, count: done.length, total: items.length, all: done.length === items.length };
      checked += done.length;
      total += items.length;
      if (done.length === items.length) complete += 1;
    });
    return { byId: byId, checked: checked, total: total, complete: complete };
  }
  function reciteEvidence(c) {
    var ctx = ctxOf(c);
    var list = toArray(ctx.events).filter(function (e) { return e && e.kind === 'recite_done'; });
    var today = dateStr(ctx.now);
    var byTitle = {};
    function rowFor(title, subject) {
      if (!byTitle[title]) {
        byTitle[title] = { title: title, subject: subject || reciteSubjectOfTitle(ctx, title), last: '', count: 0, n: 0, due: '', days: 0, source: '', eventCount: 0, legacy: false };
      } else if (subject && byTitle[title].subject === 'YW' && subject !== 'YW') {
        byTitle[title].subject = subject;
      }
      return byTitle[title];
    }
    list.forEach(function (e) {
      var r = e.refs || {};
      var title = String(r.title || '');
      if (!title) return;
      var row = rowFor(title, r.subject || reciteSubjectOfTitle(ctx, title));
      var d = e.ts ? dateStr(new Date(e.ts)) : '';
      var v = e.value || {};
      row.source = row.source || 'event';
      row.eventCount += 1;
      row.count = Math.max(row.count, row.eventCount);
      if (d && d >= row.last) row.last = d;
      row.n = Math.max(row.n, Number(v.n) || 0);
      if (v.days) row.days = Number(v.days) || row.days;
      if (v.due && String(v.due) >= row.due) row.due = String(v.due);
      row.count = Math.max(row.count, row.n);
    });
    var legacy = ctx.recite && typeof ctx.recite === 'object' && !Array.isArray(ctx.recite) ? ctx.recite : {};
    Object.keys(legacy).forEach(function (k) {
      var v = legacy[k];
      if (!v || typeof v !== 'object') return;
      var title = String(v.title || reciteTitleOfKey(k));
      if (!title) return;
      var row = rowFor(title, reciteSubjectOfTitle(ctx, title));
      row.legacy = true;
      row.source = row.source === 'event' ? 'event+legacy' : 'legacy';
      row.n = Math.max(row.n, Number(v.n) || 0);
      row.count = Math.max(row.count, Number(v.n) || 0, row.n);
      if (v.seen && String(v.seen) > row.last) row.last = String(v.seen);
      if (v.due && String(v.due) > row.due) row.due = String(v.due);
    });
    var titles = Object.keys(byTitle).map(function (k) {
      var row = byTitle[k];
      row.isDue = !row.due || row.due <= today;
      return row;
    }).sort(function (a, b) {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      if (String(a.due || '') !== String(b.due || '')) return String(a.due || '').localeCompare(String(b.due || ''));
      return String(b.last || '').localeCompare(String(a.last || ''));
    });
    var due = titles.filter(function (t) { return t.isDue; });
    var future = titles.filter(function (t) { return !t.isDue; }).sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
    var next = future[0] || null;
    var todayTitles = titles.filter(function (t) { return t.last === today; }).length;
    return {
      total: list.length,
      tracked: titles.length,
      countTotal: titles.reduce(function (n, t) { return n + (Number(t.count) || 0); }, 0),
      today: Math.max(list.filter(function (e) { return e.ts && dateStr(new Date(e.ts)) === today; }).length, todayTitles),
      todayTitles: todayTitles,
      titles: titles,
      due: due,
      dueCount: due.length,
      dueTitles: due.map(function (t) { return t.title; }),
      nextDue: next ? next.due : '',
      nextTitle: next ? next.title : '',
      titlesOf: function (code) { return titles.filter(function (t) { return t.subject === code; }); }
    };
  }
  function reciteAction(ctx) {
    var rv = reciteEvidence(ctx);
    if (rv.due.length) {
      var first = rv.due[0];
      var extra = rv.due.length > 1 ? '，另有 ' + (rv.due.length - 1) + ' 篇' : '';
      var detail = ['今天到期'];
      if (first.last) detail.push('上次 ' + first.last);
      if (first.count) detail.push('已背 ' + first.count + ' 次');
      return {
        id: 'recite:today', kind: 'recite',
        title: rv.due.length === 1 ? '复习必背：' + first.title : '复习必背 ' + rv.due.length + ' 篇：' + first.title,
        reason: detail.join(' · ') + extra,
        minutes: 10,
        primaryLabel: rv.due.length === 1 ? '去复习这篇' : '去复习必背',
        steps: [
          { id: 'pick', title: '打开《' + first.title + '》', minutes: 1 },
          { id: 'recite', title: '读背 3 遍，合书复述', minutes: 7 },
          { id: 'close', title: '收口，记下次复习', minutes: 2 }
        ],
        targetRefs: { subject: first.subject || 'YW', sec: 'recite', title: first.title },
        priority: 22
      };
    }
    var title = rv.today ? '再背 1 段' : '背 1 段';
    var reason;
    if (rv.today) reason = '今天已背 ' + rv.today + ' 次，再背一段就巩固';
    else if (rv.nextDue) reason = '下次复习 ' + rv.nextDue + (rv.nextTitle ? '：' + rv.nextTitle : '') + '；今天想多背一段也可以';
    else if (rv.countTotal) reason = '已有 ' + rv.countTotal + ' 次背诵证据，今天还没背';
    else reason = '低门槛进入语言记忆，5 分钟就能收口';
    return {
      id: 'recite:today', kind: 'recite', title: title, reason: reason, minutes: 10,
      primaryLabel: '去背一段', steps: [{ id: 'pick', title: '选一段必背', minutes: 2 }, { id: 'recite', title: '读背 3 遍', minutes: 6 }, { id: 'close', title: '收口', minutes: 2 }],
      targetRefs: { subject: 'YW', sec: 'recite' }, priority: 45
    };
  }
  function maintainAction(ctx, minutes, reason) {
    var min = Math.max(5, minutes || 5);
    return {
      id: 'maintain:note', kind: 'maintain', title: '记一笔今天卡住的地方', reason: reason || '低精力也能完成的整理，把卡点留给下一次',
      minutes: min, primaryLabel: '开始整理', steps: [{ id: 'orient', title: '回想刚才卡住的一处', minutes: 1 }, { id: 'note', title: '写一句话', minutes: Math.max(1, min - 2) }, { id: 'close', title: '收口', minutes: 1 }],
      targetRefs: { subject: '' }, priority: 60
    };
  }
  function nextActions(opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    var prefs = ctx.prefs;
    var energy = extraOpt(opts, 'energy') || prefs.energy || 'mid';
    var cap = Number(extraOpt(opts, 'minutes') || prefs.minutes) || 25;
    var nowMin = ctx.now.getHours() * 60 + ctx.now.getMinutes();
    var today = dateStr(ctx.now);
    var examNow = examInfo(ctx);
    var candidates = [];

    if (ctx.active) {
      var activeRefs = ctx.active.targetRefs || {};
      var activeKind = ctx.active.kind || 'lesson';
      var activeSupported = !((activeKind === 'lesson' || activeKind === 'preview') && activeRefs.secId) || sectionSupport(ctx, activeRefs.secId).supported;
      if (activeSupported) {
        var step = toArray(ctx.active.steps)[Number(ctx.active.stepIndex) || 0] || { title: '继续' };
        candidates.push({
          id: 'resume:' + ctx.active.id, kind: ctx.active.kind || 'lesson', resume: true, blockId: ctx.active.id,
          title: '继续：' + (ctx.active.title || '上次的学习'), reason: '上次停在「' + (step.title || '进行中') + '」，还没收口',
          minutes: Math.max(5, Math.min(Number(ctx.active.minutes) || 25, cap)), primaryLabel: '继续', steps: toArray(ctx.active.steps),
          targetRefs: ctx.active.targetRefs || {}, priority: 5, stepIndex: Number(ctx.active.stepIndex) || 0
        });
      }
    }
    ctx.tasks.forEach(function (t) {
      if (!t || t.done) return;
      if (t.day && t.day !== today) return;
      var mins = Math.max(5, Math.min(Number(t.minutes) || 15, cap));
      var sub = codeOfSubject(ctx, t.subject);
      candidates.push({
        id: 'task:' + t.id, kind: 'task', title: t.title || '今日任务', reason: t.startedAt ? '做到一半，接着收口' : '你今天排的任务',
        minutes: mins, primaryLabel: t.startedAt ? '继续' : '开始', steps: [
          { id: 'open', title: '打开关联并进入状态', minutes: Math.max(1, Math.min(5, mins - 4)) },
          { id: 'work', title: '专注完成', minutes: Math.max(3, mins - 6) },
          { id: 'close', title: '收口', minutes: 2 }
        ],
        targetRefs: { taskId: t.id, subject: sub, secId: '', cardId: t.cardId || '', boardId: t.boardId || '', methodId: t.methodId || '', planId: t.planId || '' },
        priority: t.startedAt ? 8 : 9
      });
    });
    ctx.plan.forEach(function (p) {
      if (!p || p.done) return;
      var a = timeMin(p.start), b = timeMin(p.end);
      var isNow = nowMin >= a && nowMin < b;
      var upcoming = a >= nowMin && a - nowMin <= 45;
      if (!isNow && !upcoming) return;
      var sub = p.subject === 'ALL' ? '' : p.subject;
      var hit = findSectionByText(ctx, sub, p.title || '');
      if (hit && isReadingOnlyId(hit.id)) return;
      if (hit) {
        var act = sectionAction(hit, isNow ? 'lesson' : 'preview', Math.max(5, Math.min(b - Math.max(a, nowMin), 45)), isNow ? '课表现在正在这一节' : '接下来 45 分钟有这一节');
        act.id = 'plan:' + p.id; act.targetRefs.planId = p.id; act.priority = isNow ? 6 : 12;
        candidates.push(act);
      } else {
        var mins = Math.max(5, Math.min(b - Math.max(a, nowMin), cap));
        candidates.push({
          id: 'plan:' + p.id, kind: 'lesson', title: p.title || ((sub || '学习') + ' 课表'),
          reason: isNow ? '课表现在正在这一段' : '接下来 45 分钟排了这一节', minutes: mins, primaryLabel: '开始',
          steps: [{ id: 'orient', title: '定向', minutes: 2 }, { id: 'work', title: '按课表推进', minutes: Math.max(3, mins - 4) }, { id: 'close', title: '收口', minutes: 2 }],
          targetRefs: { subject: sub, planId: p.id, secId: hit ? hit.id : '' }, priority: isNow ? 6 : 12
        });
      }
    });
    ctx.weekSlots.forEach(function (w) {
      if (!w) return;
      var a = timeMin(w.start), b = timeMin(w.end);
      var isNow = nowMin >= a && nowMin < b;
      var upcoming = a >= nowMin && a - nowMin <= 30;
      if (!isNow && !upcoming) return;
      if (candidates.some(function (c) { return c.targetRefs && c.targetRefs.planId && c.kind === 'lesson' && c.title.indexOf(w.title || '') >= 0; })) return;
      var sub = w.subject === 'ALL' ? '' : w.subject;
      var hit = findSectionByText(ctx, sub, w.title || '');
      if (hit && isReadingOnlyId(hit.id)) return;
      if (hit) {
        var act = sectionAction(hit, isNow ? 'lesson' : 'preview', Math.max(5, Math.min(b - Math.max(a, nowMin), 45)), isNow ? '本周课表现在正在这一节' : '接下来有一节安排好的课');
        act.id = 'slot:' + w.start + ':' + w.subject; act.priority = isNow ? 7 : 13;
        candidates.push(act);
      }
    });
    if (examNow.active) {
      var exNow = examState({ _ctx: ctx, _idx: idx });
      exNow.topTypes.slice(0, 2).forEach(function (top, i) {
        candidates.push({
          id: 'exam:type:' + top.typeId, kind: 'lesson', exam: true,
          title: '备考 · ' + top.subjectName + ' · ' + top.secTitle + ' · ' + top.typeName,
          reason: '离考试 ' + examNow.daysLeft + ' 天，先清未过关题型（权重 ' + top.weight + (top.wrong ? '，错过 ' + top.wrong + ' 题' : '') + '）',
          minutes: 15, primaryLabel: '练这个题型',
          steps: [
            { id: 'orient', title: '定向：看这一题型对应节点', minutes: 2 },
            { id: 'types', title: '练这个题型', minutes: 11 },
            { id: 'close', title: '收口', minutes: 2 }
          ],
          targetRefs: { subject: top.subjectCode, secId: top.secId, typeId: top.typeId, exam: true },
          priority: 14 + i
        });
      });
    }
    if (idx.due.length) {
      var dueMins = Math.max(5, Math.min(25, Math.ceil(idx.due.length * 1.5 / 5) * 5));
      candidates.push({
        id: 'review:due', kind: 'review', title: '复习到期 ' + idx.due.length + ' 张',
        reason: '今天到期的卡先清掉，再学新的', minutes: Math.min(dueMins, cap), primaryLabel: '开始复习',
        steps: [{ id: 'recall', title: '逐张回忆并标记', minutes: Math.min(dueMins, cap) }],
        targetRefs: { cardIds: idx.due.slice(0, 15).map(function (x) { return x.cardId; }) }, priority: 20
      });
    }
    var recentPartial = ctx.blocks.filter(function (b) {
      return b && b.status === 'partial' && b.finishedAt && (ctx.now.getTime() - new Date(b.finishedAt).getTime()) < 3 * DAY;
    }).sort(function (a, b) { return String(b.finishedAt).localeCompare(String(a.finishedAt)); })[0];
    if (recentPartial && !candidates.some(function (c) { return c.blockId === recentPartial.id; })) {
      var lastStep = toArray(recentPartial.steps)[Number(recentPartial.stepIndex) || 0] || { title: '继续' };
      candidates.push({
        id: 'resume:' + recentPartial.id, kind: recentPartial.kind || 'lesson', resume: true, blockId: recentPartial.id,
        title: '接着收口：' + (recentPartial.title || '上次的课次'), reason: '上次只做了一部分，续上比重新开始省力',
        minutes: Math.max(5, Math.min(Number(recentPartial.minutes) || 15, cap)), primaryLabel: '接着做', steps: toArray(recentPartial.steps),
        targetRefs: recentPartial.targetRefs || {}, priority: 25, stepIndex: Number(recentPartial.stepIndex) || 0
      });
    }
    var ea = errorAction(ctx, idx);
    if (ea) candidates.push(ea);
    var pa = previewActionFor(ctx, {});
    if (pa) candidates.push(pa);
    var rec = reciteAction(ctx);
    candidates.push(rec);
    if (examNow.active) {
      if (pa) pa.priority = 50;
      rec.priority = 40;
    }
    candidates.push(maintainAction(ctx, energy === 'low' ? Math.min(5, cap) : 10));

    if (energy === 'low') candidates = candidates.filter(function (c) {
      return c.resume || c.kind === 'review' || c.kind === 'recite' || c.kind === 'maintain' || c.kind === 'task';
    });
    var seen = {};
    var dismissed = (prefs.dismissed && Array.isArray(prefs.dismissed[today])) ? prefs.dismissed[today] : [];
    candidates = candidates.filter(function (c) {
      if (seen[c.id]) return false;
      if (dismissed.indexOf(c.id) >= 0 && !c.resume) return false;
      seen[c.id] = true; return true;
    }).sort(function (a, b) { return a.priority - b.priority; });

    candidates = candidates.map(function (c) {
      var out = {};
      Object.keys(c).forEach(function (k) { out[k] = c[k]; });
      var max = Math.max(5, Number(extraOpt(opts, 'minutes') || prefs.minutes) || 25);
      if (out.kind !== 'task' && out.kind !== 'resume') out.minutes = Math.min(out.minutes, max);
      if (out.kind === 'maintain' && energy === 'low') out.minutes = Math.min(5, out.minutes);
      out.steps = trimSteps(out.steps, out.minutes);
      return out;
    });
    var limit = Number(extraOpt(opts, 'limit')) || 8;
    var outList = candidates.slice(0, limit);
    if (extraOpt(opts, 'swap') && outList.length > 1) {
      var span = Math.min(3, outList.length);
      var off = (Number(prefs.swap) || 0) % span;
      if (off) outList = outList.slice(off, span).concat(outList.slice(0, off), outList.slice(span));
    }
    return outList;
  }
  function trimSteps(steps, minutes) {
    var list = toArray(steps);
    if (!list.length) return [];
    var total = list.reduce(function (n, s) { return n + (Number(s.minutes) || 0); }, 0);
    if (!minutes || total <= minutes) return list.map(function (s) { return Object.assign({}, s); });
    var out = [], used = 0;
    for (var i = 0; i < list.length; i++) {
      var s = Object.assign({}, list[i]);
      var m = Number(s.minutes) || 0;
      if (used + m > minutes) {
        if (!out.length) { s.minutes = Math.max(1, minutes); out.push(s); }
        break;
      }
      out.push(s); used += m;
      if (used >= minutes) break;
    }
    if (out.length < list.length) out[out.length - 1].trimmed = true;
    return out;
  }

  function overview(opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    var all = nextActions({ _ctx: ctx, _idx: idx, limit: 12 });
    var prefs = ctx.prefs;
    var span = Math.min(3, all.length);
    var off = span ? (Number(prefs.swap) || 0) % span : 0;
    var resumeCard = ctx.active ? all.find(function (a) { return a.resume && a.blockId === ctx.active.id; }) : null;
    var primary = resumeCard || (ctx.active ? null : (all.length ? all[off] : null));
    var alternates = all.filter(function (a) { return !primary || a.id !== primary.id; }).slice(0, Math.max(0, 3));
    var mainline = all.slice(0, 4);
    var nowMin = ctx.now.getHours() * 60 + ctx.now.getMinutes();
    var slotNow = ctx.plan.find(function (p) { return !p.done && nowMin >= timeMin(p.start) && nowMin < timeMin(p.end); });
    var slotNext = ctx.plan.find(function (p) { return !p.done && timeMin(p.start) > nowMin; });
    var weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    var undoneTasks = ctx.tasks.filter(function (t) { return t && !t.done && (!t.day || t.day === dateStr(ctx.now)); });
    var nextPa = previewActionFor(ctx, {});
    var rv = reciteEvidence(ctx);
    var tv = templateEvidence(ctx);
    return {
      now: {
        at: pad(ctx.now.getHours()) + ':' + pad(ctx.now.getMinutes()),
        weekday: weekdays[ctx.now.getDay()], day: dateStr(ctx.now),
        minutes: Number(prefs.minutes) || 25, energy: prefs.energy || 'mid', mode: prefs.mode || 'self',
        slot: slotNow ? { title: slotNow.title, subject: slotNow.subject, start: slotNow.start, end: slotNow.end, active: true } : (slotNext ? { title: slotNext.title, subject: slotNext.subject, start: slotNext.start, end: slotNext.end, active: false } : null)
      },
      primary: primary, alternates: alternates, mainline: mainline,
      counts: { due: idx.due.length, errors: idx.errors.length, tasks: undoneTasks.length, notes: ctx.notes.length, reciteDue: rv.dueCount, reciteTracked: rv.tracked, templateChecked: tv.checked, templateTotal: tv.total, templateComplete: tv.complete },
      recite: {
        dueCount: rv.dueCount, nextDue: rv.nextDue, nextTitle: rv.nextTitle,
        due: rv.due.slice(0, 3).map(function (x) { return { title: x.title, subject: x.subject, due: x.due, last: x.last, count: x.count }; })
      },
      nextSection: nextPa ? nextPa.targetRefs : null, nextPreview: nextPa,
      hasActive: !!ctx.active,
      active: ctx.active || null
    };
  }

  function eventDay(ts) {
    if (ts == null || ts === '') return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) {
      var m = /^(\d{4}-\d{2}-\d{2})/.exec(String(ts));
      return m ? m[1] : '';
    }
    return dateStr(d);
  }
  function objectiveCorrectEvent(ev) { return !!(ev && ev.kind === 'quiz_attempt' && !attemptSelf(ev) && attemptVerdictOf(ev) === 'correct' && attemptQid(ev)); }
  function objectiveCorrectQuestionCount(events, day) {
    var seen = {};
    events.forEach(function (ev) {
      if (!objectiveCorrectEvent(ev)) return;
      if (day && eventDay(ev.ts) !== day) return;
      seen[attemptQid(ev)] = 1;
    });
    return Object.keys(seen).length;
  }
  function closedBlock(b) {
    if (!b || !b.finishedAt) return false;
    if (!b.status) return true;
    return b.status === 'done' || b.status === 'partial' || b.status === 'stuck' || b.status === 'skipped';
  }
  function todayProgress(opts) {
    var ctx = ctxOf(opts);
    var day = dateStr(ctx.now);
    var evToday = ctx.events.filter(function (ev) { return eventDay(ev && ev.ts) === day; });
    var blocksToday = ctx.blocks.filter(function (b) { return eventDay(b && (b.finishedAt || b.createdAt)) === day; });
    var blocksClosedToday = ctx.blocks.filter(function (b) { return closedBlock(b) && eventDay(b.finishedAt) === day; });
    return {
      day: day,
      activityCount: evToday.length,
      objectiveCorrectQuestions: objectiveCorrectQuestionCount(ctx.events, day),
      eventsToday: evToday.length,
      blocksToday: blocksToday.length,
      blocksClosedToday: blocksClosedToday.length,
      eventsCount: ctx.events.length,
      blocksCount: ctx.blocks.length,
      activityCountTotal: ctx.events.length,
      objectiveCorrectQuestionsTotal: objectiveCorrectQuestionCount(ctx.events, '')
    };
  }
  function summary(opts) {
    var ctx = ctxOf(opts);
    var idx = (opts && opts._idx) || withQueues(ctx);
    var shared = Object.assign({}, isCtx(opts) ? {} : (opts || {}), { _ctx: ctx, _idx: idx });
    var states = ctx.subjects.map(function (s) { return subjectState(s.code, shared); });
    var weekStart = new Date(ctx.now.getTime());
    var off = (weekStart.getDay() + 6) % 7;
    weekStart.setDate(weekStart.getDate() - off);
    weekStart.setHours(0, 0, 0, 0);
    var weekEvents = ctx.events.filter(function (e) { return new Date(e.ts).getTime() >= weekStart.getTime(); });
    var weekBlocks = ctx.blocks.filter(function (b) { return b.finishedAt && new Date(b.finishedAt).getTime() >= weekStart.getTime(); });
    var weekClosedBlocks = ctx.blocks.filter(function (b) { return closedBlock(b) && b.finishedAt && new Date(b.finishedAt).getTime() >= weekStart.getTime(); });
    var recent = ctx.blocks.slice().sort(function (a, b) { return String(b.updatedAt || b.finishedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.finishedAt || a.createdAt || '')); }).slice(0, 5);
    var rvSummary = reciteEvidence(ctx);
    var tvSummary = templateEvidence(ctx);
    var tp = todayProgress({ _ctx: ctx });
    return {
      nodesPassed: states.reduce(function (n, s) { return n + s.stats.passed; }, 0),
      nodesSeen: states.reduce(function (n, s) { return n + s.stats.seen; }, 0),
      nodeTotal: states.reduce(function (n, s) { return n + s.stats.nodeTotal; }, 0),
      due: idx.due.length, errors: idx.errors.length,
      reciteDue: rvSummary.dueCount, reciteTracked: rvSummary.tracked, reciteNextDue: rvSummary.nextDue,
      templateChecked: tvSummary.checked, templateTotal: tvSummary.total, templateComplete: tvSummary.complete,
      blocksToday: tp.blocksToday, blocksClosedToday: tp.blocksClosedToday, blocksWeek: weekBlocks.length, blocksClosedWeek: weekClosedBlocks.length, eventsWeek: weekEvents.length, eventsToday: tp.eventsToday,
      studyMinutesWeek: weekClosedBlocks.reduce(function (n, b) { return n + (b.spentMinutes || 0); }, 0),
      recentBlocks: recent,
      activityCount: tp.activityCount, objectiveCorrectQuestions: tp.objectiveCorrectQuestions,
      eventsCount: tp.eventsCount, blocksCount: tp.blocksCount,
      activityCountTotal: tp.activityCountTotal, objectiveCorrectQuestionsTotal: tp.objectiveCorrectQuestionsTotal,
      eventCount: tp.eventsCount,
      firstEventAt: ctx.events.length ? ctx.events[0].ts : ''
    };
  }

  var RO_LABEL = '仅阅读';
  var RO_NOTE = '仅阅读 · 仅有节点说明，本节暂无挂节题';
  var RO_BLOCKED = '本节仅阅读，暂无挂节题';
  function roNorm(s) {
    return String(s || '').replace(/\s+/g, '').replace(/^第[一二三四五六七八九十百\d]+[节章单元]/, '').replace(/^[\d.]+/, '').replace(/[《》〈〉“”‘’（）()【】「」·—\-]/g, '');
  }
  function roNodes(sec) {
    var key = roNorm(sec && sec.title);
    return toArray(sec && sec.nodes).map(function (n) {
      var rawK = String((n && n.k) || '').trim(), rawV = String((n && n.v) || '').trim();
      var placeholder = /^阶段\s*\d+$/.test(rawK);
      return { label: placeholder && rawV ? rawV : rawK, note: placeholder ? '' : rawV };
    }).filter(function (n) { return n.label && roNorm(n.label) !== key; }).slice(0, 16);
  }
  function roIsRecite(code, sec) {
    var key = roNorm(sec && sec.title);
    if (!key) return false;
    var pol = code === 'YW' && root.WB_RECITATION_POLICY;
    var req = pol && Array.isArray(pol.required) ? pol.required : null;
    if (req && req.length) {
      return req.some(function (x) {
        var k = roNorm(x && x.title);
        return !!k && (k === key || key.indexOf(k) >= 0 || k.indexOf(key) >= 0);
      });
    }
    var list = (root.WB_TEMPLATES && root.WB_TEMPLATES.list) || [];
    return list.some(function (t) {
      if (!t || t.s !== code || t.kind !== '背诵') return false;
      var k = roNorm(t.title);
      return !!k && (k === key || key.indexOf(k) >= 0 || k.indexOf(key) >= 0);
    });
  }
  var roCache = null, roMapRef = null, roIdxRef = null, roTplRef = null, roReqRef = null;
  function readingOnlyList() {
    if (roCache && roMapRef === root.WB_MAP && roIdxRef === root.WB_LEARNING_INDEX && roTplRef === root.WB_TEMPLATES && roReqRef === root.WB_RECITATION_POLICY) return roCache;
    var out = [], subs = (root.WB_MAP && root.WB_MAP.subjects) || [], indexed = (root.WB_LEARNING_INDEX && root.WB_LEARNING_INDEX.subjects) || {};
    subs.forEach(function (sub) {
      if (indexed[sub.code]) return;
      toArray(sub.chapters).forEach(function (ch, ci) {
        toArray(ch.sections).forEach(function (sec, si) {
          if (roIsRecite(sub.code, sec)) return;
          var nodes = roNodes(sec);
          if (nodes.length && nodes.every(function (n) { return !!n.note; })) out.push({ id: sec.id, code: sub.code, ci: ci, si: si, title: sec.title || '', chapter: ch.title || '', count: nodes.length });
        });
      });
    });
    roCache = out; roMapRef = root.WB_MAP; roIdxRef = root.WB_LEARNING_INDEX; roTplRef = root.WB_TEMPLATES; roReqRef = root.WB_RECITATION_POLICY;
    return out;
  }
  function readingOnlyOf(secId) { return readingOnlyList().find(function (x) { return x.id === secId; }) || null; }
  function isReadingOnlyId(secId) { return !!readingOnlyOf(secId); }
  function readingOnlyBadge(secId) { return isReadingOnlyId(secId) ? '<span class="pill amber kn-ro-badge" title="' + RO_NOTE + '">' + RO_LABEL + '</span>' : ''; }

  function quickAction(kind, opts) {
    opts = opts || {};
    var ctx = ctxOf(opts);
    var idx = opts._idx || withQueues(ctx);
    if (kind === 'resume') {
      if (!ctx.active) return null;
      var all = nextActions(Object.assign({}, isCtx(opts) ? {} : opts, { _ctx: ctx, _idx: idx, limit: 4 }));
      return all.find(function (a) { return a.resume; }) || null;
    }
    if (kind === 'preview') return previewActionFor(ctx, {});
    if (kind === 'error') return errorAction(ctx, idx);
    if (kind === 'recite') return reciteAction(ctx);
    if (kind === 'low') {
      if (idx.due.length) {
        var mins = 5;
        return { id: 'review:low', kind: 'review', title: '5 分钟回炉 ' + Math.min(3, idx.due.length) + ' 张到期卡', reason: '低精力也能做完的最小复习', minutes: mins, primaryLabel: '开始 5 分钟', steps: [{ id: 'recall', title: '看 3 张到期卡', minutes: mins }], targetRefs: { cardIds: idx.due.slice(0, 3).map(function (x) { return x.cardId; }), low: true }, priority: 1 };
      }
      return maintainAction(ctx, 5, '低精力整理：写一句话就收口');
    }
    return null;
  }

  WB.ReadingOnly = { LABEL: RO_LABEL, NOTE: RO_NOTE, BLOCKED: RO_BLOCKED, list: readingOnlyList, of: readingOnlyOf, has: isReadingOnlyId, badge: readingOnlyBadge, nodes: roNodes };
  WB.LearningSelectors = {
    gather: gather, norm: norm, deriveIndex: deriveIndex, sectionLookup: sectionLookup,
    findSectionByText: findSectionByText, matchCardSection: matchCardSection,
    nextActions: nextActions, overview: overview, summary: summary,
    sectionSupport: sectionSupport,
    subjectState: subjectState, sectionState: sectionState, dueQueue: dueQueue,
    errorQueue: errorQueue, prepPack: prepPack, prepPackMarkdown: prepPackMarkdown, quickAction: quickAction, reciteEvidence: reciteEvidence, templateEvidence: templateEvidence,
    examState: examState, examChecklist: examChecklist, examPaper: examPaper,
    todayProgress: todayProgress, sectionAction: sectionAction
  };
})(typeof window !== 'undefined' ? window : globalThis);
