(function (WB) {
  'use strict';
  const manifest = {
    id: 'practice',
    title: '真实题库',
    route: '#practice',
    kind: 'view',
    styleSlot: 'K1',
    version: '3.0.0',
    data: ['practice']
  };
  const SUBJECT_ORDER = ['SX', 'WL', 'HX', 'SW', 'YY', 'YW'];
  const SUBJECT_NAME = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YY: '英语', YW: '语文' };
  const MODES = [
    { id: 'follow', label: '跟课练' },
    { id: 'review', label: '回炉' },
    { id: 'paper', label: '真题浏览' },
    { id: 'free', label: '自由选题' }
  ];
  const STORE_KEY = 'wb-practice-v2';
  const KATEX = { loaded: false, pending: false, queue: [] };
  const PB = WB.practiceBank;
  const elText = PB.elText;
  const fillBlankCount = PB.fillBlankCount;
  const isSelfFill = PB.isSelfFill;
  const fillCorrect = PB.fillCorrect;
  const interleaveExam = PB.interleaveExam;
  const kindLabelOf = PB.kindLabelOf;
  const ensureKatex = PB.ensureKatex;
  const ensureIndex = PB.ensureIndex;
  const ensureBank = PB.ensureBank;
  const normAnswer = PB.normAnswer;
  const sourceCards = PB.sourceCards;
  const sourceSummary = PB.sourceSummary;
  const methodOptions = PB.methodOptions;
  const metaRow = PB.metaRow;
  function readStore(doc) { return PB.readStore(doc, STORE_KEY); }
  function writeStore(doc, store) { return PB.writeStore(doc, STORE_KEY, store); }
  function loadCustom(root, ctx) { PB.loadCustom(root, ctx, { stateFor: stateFor, resetQuestion: resetQuestion, paint: paint }); }
  function stateFor(root, ctx) {
    if (root._pr) return root._pr;
    const doc = root.ownerDocument;
    const store = readStore(doc);
    const quiz = (ctx && ctx.data && ctx.data.practice && ctx.data.practice.quiz) || {};
    const st = {
      doc: doc,
      quiz: quiz,
      store: store,
      index: null,
      bank: null,
      source: (store.last && store.last.source) || 'gk2026-hb',
      subject: (store.last && store.last.subject) || 'SX',
      method: '',
      filter: '',
      kindFilter: '',
      idx: (store.last && Number.isFinite(+store.last.idx)) ? Math.max(0, Math.floor(+store.last.idx)) : 0, loadSeq: 0,
      selected: [],
      phase: 'idle',
      revealed: {},
      fillInputs: [],
      fillResult: null,
      loading: true,
      error: '',
      mode: 'follow',
      custom: null,
      customSeq: 0,
      customLoading: false,
      customError: '',
      customMeta: { secId: '', title: '', typeId: '', types: [], ids: [], limit: 0, subject: '', paper: false },
      paperSettled: null,
      errTags: {}
    };
    root._pr = st;
    return st;
  }
  function saveLast(st) {
    st.store.last = { source: st.source, subject: st.subject, method: st.method, idx: st.idx };
    writeStore(st.doc, st.store);
  }
  function customMode(st) {
    return st.mode === 'follow' || st.mode === 'review';
  }

  function baseFiltered(st) {
    if (customMode(st)) {
      var list = st.custom || [];
      if (st.mode === 'follow' && st.customMeta && st.customMeta.typeId) {
        list = list.filter(function (x) { return x._rel && x._rel.typeId === st.customMeta.typeId; });
      }
      return list;
    }
    const items = (st.bank && st.bank.items) || [];
    if (st.source !== 'guide' || !st.method) return items;
    return items.filter(function (x) { return x.methodNo === st.method; });
  }

  function filtered(st) {
    if (customMode(st)) return baseFiltered(st);
    let items = baseFiltered(st);
    if (st.source === 'gk2026-hb' || st.source === 'gk2025-hb') {
      if (!st.kindFilter && !st.filter) items = interleaveExam(items);
    }
    if (st.kindFilter) {
      items = items.filter(function (x) {
        if (st.kindFilter === 'choice') return x.kind === 'choice' || x.kind === 'multi';
        return x.kind === st.kindFilter;
      });
    }
    if (!st.filter) return items;
    return items.filter(function (x) {
      const d = statusOf(st, x);
      if (st.filter === 'unseen') return !d;
      if (st.filter === 'wrong') return d === 'wrong';
      return true;
    });
  }
  function kindCounts(st) {
    const c = { all: 0, choice: 0, fill: 0, subjective: 0 };
    baseFiltered(st).forEach(function (x) {
      c.all += 1;
      if (x.kind === 'choice' || x.kind === 'multi') c.choice += 1;
      else if (x.kind === 'fill') c.fill += 1;
      else if (x.kind === 'subjective') c.subjective += 1;
    });
    return c;
  }

  function groupStats(st) {
    const counts = { right: 0, wrong: 0, self: 0, viewed: 0, unseen: 0 };
    baseFiltered(st).forEach(function (x) {
      const d = statusOf(st, x);
      if (d === 'right') counts.right += 1;
      else if (d === 'wrong') counts.wrong += 1;
      else if (d === 'self-pass' || d === 'self-keep') counts.self += 1;
      else if (d === 'viewed') counts.viewed += 1;
      else counts.unseen += 1;
    });
    const answered = counts.right + counts.wrong;
    counts.rate = answered ? Math.round(counts.right / answered * 100) + '%' : '—';
    return counts;
  }

  function current(st) {
    const list = filtered(st);
    if (!list.length) return null;
    st.idx = Math.max(0, Math.min(st.idx, list.length - 1));
    return { list: list, item: list[st.idx] };
  }

  function subjectList(st) {
    const meta = st.index && st.index.sources && st.index.sources.find(function (s) { return s.id === st.source; });
    const by = (meta && meta.bySubject) || {};
    return SUBJECT_ORDER.filter(function (c) { return by[c] > 0; });
  }

  function statusOf(st, item) { const d = st.store.done[item.id] || ''; const selfKind = item.kind === 'example' || item.kind === 'exercise' || item.kind === 'subjective' || (item.kind === 'fill' && isSelfFill(item)); return selfKind && (d === 'right' || d === 'wrong') ? 'self-' + (d === 'right' ? 'pass' : 'keep') : d; }
  function statusText(d) { return d === 'right' ? '已答对' : d === 'wrong' ? '待巩固' : d === 'self-pass' ? '自评：会了（未验证）' : d === 'self-keep' ? '自评：还需巩固（未验证）' : '已练'; }
  function selfHint(d) { return d === 'self-pass' || d === 'self-keep' ? '<span class="pr-hint">' + statusText(d) + '</span>' : ''; }
  function logAttempt(st, item, ok, self) {
    const win = st.doc.defaultView || globalThis;
    const LS = win.WB && win.WB.LS;
    if (!LS || !LS.events || !LS.events.append) return;
    const rel = item._rel || {};
    const followLike = st.mode === 'follow' || st.mode === 'review';
    const metaSec = followLike && st.customMeta ? (st.customMeta.secId || '') : '';
    const refs = {
      questionId: item.id, subject: rel.subject || item.subject || st.subject, source: item.source || st.source || '',
      secId: followLike ? (rel.secId || metaSec || '') : '',
      typeId: followLike ? (rel.typeId || '') : '', level: followLike ? (rel.level || '') : '',
      title: item.id, errorTag: ok || self ? '' : '错因未标'
    };
    if (followLike) { const uid = rel.secId || metaSec || ''; if (uid) refs.unitId = uid; }
    const value = self ? { correct: null, result: 'self', selfVerdict: ok ? 'pass' : 'keep', mode: st.mode, self: true } : { correct: !!ok, result: ok ? 'correct' : 'wrong', mode: st.mode, self: false };
    try { LS.events.append({ kind: 'quiz_attempt', refs: refs, value: value }); } catch (e) {  }
  }

  function tagError(st, item, tag) {
    const win = st.doc.defaultView || globalThis;
    const LS = win.WB && win.WB.LS;
    if (!LS || !LS.events || !LS.events.append || !item || !item.id) return false;
    const label = tag || '错因未标';
    try { LS.events.append({ kind: 'quiz_error_tag', refs: { questionId: item.id }, value: { tag: label } }); } catch (e) { return false; }
    st.errTags[item.id] = label;
    const hit = (st.custom || []).find(function (it) { return it && it.id === item.id; });
    if (hit) hit._err = Object.assign({}, hit._err || {}, { tag: label });
    return true;
  }

  function markDone(st, item, status) {
    st.store.done[item.id] = status;
    writeStore(st.doc, st.store);
    if (status === 'self-pass' || status === 'self-keep') logAttempt(st, item, status === 'self-pass', true);
    else if (status === 'right' || status === 'wrong') logAttempt(st, item, status === 'right', false);
  }

  function resetQuestion(st) {
    st.idx = 0; st.selected = []; st.phase = 'idle'; st.revealed = {}; st.fillInputs = []; st.fillResult = null;
  }

  function isAnswered(st) { return st.phase === 'right' || st.phase === 'wrong'; }

  function fillStemHtml(ctx, st, item) { return PB.fillStemHtml(ctx, st, item, isAnswered(st)); }

  function optionsHtml(st, ctx, item) {
    const esc = ctx.helpers.esc;
    const multi = item.kind === 'multi';
    const locked = isAnswered(st);
    return `<div class="pr-options" role="group" aria-label="选项">${(item.options || []).map(function (o) {
      const on = st.selected.indexOf(o.key) >= 0;
      const cls = 'pr-opt' + (on ? ' is-picked' : '') + (locked ? ' is-locked' : '');
      return `<button class="${cls}" data-pr-act="opt" data-key="${esc(o.key)}"${locked ? ' disabled' : ''} aria-pressed="${on}">
        <span class="pr-opt-key">${esc(o.key)}</span><span class="pr-opt-text">${elText(ctx, o.text)}</span>
      </button>`;
    }).join('')}</div>
    <div class="pr-actions">
      <button class="btn small" data-pr-act="submit"${(!st.selected.length || locked) ? ' disabled' : ''}>提交答案${multi ? '（多选）' : ''}</button>
      <span class="pr-hint" data-ex>${multi ? '可选多个选项，提交后判定。' : '选择后提交，立刻判定并给解析。'}</span>
    </div>`;
  }

  function errorTagRow(st, item) {
    const esc = (st.doc && st.doc.defaultView && st.doc.defaultView.WB && st.doc.defaultView.WB.helpers && st.doc.defaultView.WB.helpers.esc) || function (s) { return String(s == null ? '' : s); };
    const cur = (st.errTags && st.errTags[item.id]) || '';
    const tags = ['概念', '运算', '审题', '方法'];
    return `<div class="pr-errtags" data-pr-tags><span>错因</span>${tags.map(function (t) {
      return `<button type="button" class="chip${cur === t ? ' on' : ''}" data-pr-act="errtag" data-tag="${esc(t)}">${esc(t)}</button>`;
    }).join('')}${cur ? `<b>已记：${esc(cur)}</b>` : '<small>点一下记因，回炉时按因复习</small>'}</div>`;
  }

  function answerHtml(st, ctx, item) {
    const esc = ctx.helpers.esc;
    if (item.kind === 'example') {
      const idea = item.idea ? `<div class="pr-step"><button class="btn ghost small" data-pr-act="reveal" data-key="idea">${st.revealed.idea ? '收起思路' : '看思路'}</button>${st.revealed.idea ? `<div class="pr-rich">${elText(ctx, item.idea)}</div>` : ''}</div>` : '';
      const solution = item.solution ? `<div class="pr-step"><button class="btn ghost small" data-pr-act="reveal" data-key="solution">${st.revealed.solution ? '收起解答' : '看解答'}</button>${st.revealed.solution ? `<div class="pr-rich">${elText(ctx, item.solution)}</div>` : ''}</div>` : '';
      const reflection = item.reflection ? `<div class="pr-step"><button class="btn ghost small" data-pr-act="reveal" data-key="reflection">${st.revealed.reflection ? '收起反思' : '看反思'}</button>${st.revealed.reflection ? `<div class="pr-rich">${elText(ctx, item.reflection)}</div>` : ''}</div>` : '';
      const cur = statusOf(st, item);
      return `<div class="pr-steps">${idea}${solution}${reflection}</div>
        <p class="pr-note">${esc(item.note || '')}</p>
        <div class="pr-actions"><button class="btn small" data-pr-act="self" data-ok="1">看懂且会做</button><button class="btn ghost small" data-pr-act="self" data-ok="0">还需巩固</button>${selfHint(cur)}</div>
        ${cur === 'wrong' ? errorTagRow(st, item) : ''}`;
    }
    if (item.kind === 'exercise') {
      const cur = statusOf(st, item);
      return `<p class="pr-note">${esc(item.note || '教材原题摘录，无标准答案。')}</p>
        <div class="pr-actions"><button class="btn small" data-pr-act="self" data-ok="1">对照课本后会了</button><button class="btn ghost small" data-pr-act="self" data-ok="0">还需巩固</button>${selfHint(cur)}</div>
        ${cur === 'wrong' ? errorTagRow(st, item) : ''}`;
    }
    const done = isAnswered(st);
    if (item.kind === 'fill') {
      const self = isSelfFill(item);
      if (!self && done) {
        const ok = st.phase === 'right';
        const vals = (st.fillInputs || []).filter(function (v) { return v != null; });
        return `<div class="pr-result ${ok ? 'is-right' : 'is-wrong'}" role="status" aria-live="polite" tabindex="-1"><b>${ok ? '回答正确' : '回答有误'}</b><span>你的作答：${esc(vals.join(' / ') || '未填')}　参考答案：${esc(item.answer || '')}</span></div>
          ${!ok ? errorTagRow(st, item) : ''}
          ${item.solution ? `<div class="pr-answer"><div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div></div>` : ''}
          <div class="pr-actions"><button class="btn ghost small" data-pr-act="reset">再做一次</button><button class="btn ghost small" data-pr-act="note">记到速记</button><button class="btn small" data-pr-act="mark" data-status="viewed">标记已看解析</button>${(current(st).list.length > st.idx + 1) ? '<button class="btn ghost small" data-pr-act="next">下一题 →</button>' : ''}</div>`;
      }
      if (!self) {
        const blanks = fillBlankCount(item) || 1;
        const filled = (st.fillInputs || []).slice(0, blanks).filter(function (v) { return String(v || '').trim(); }).length;
        return `<div class="pr-actions">
            <button class="btn small" data-pr-act="fill-check"${filled < blanks ? ' disabled' : ''}>提交答案</button>
            <button class="btn ghost small" data-pr-act="reveal" data-key="answer">${st.revealed.answer ? '收起答案' : '查看答案'}</button>
            <span class="pr-hint" data-ex>${filled < blanks ? '填完所有空后提交，回车也可提交。' : '提交后立刻判定。'}</span>
          </div>
          ${st.revealed.answer ? `<div class="pr-answer"><div class="pr-answer-label">参考答案</div><div class="pr-rich">${elText(ctx, item.answer || '')}</div></div>` : ''}`;
      }
      const show = st.revealed.answer;
      return `<div class="pr-actions"><button class="btn small" data-pr-act="reveal" data-key="answer">${show ? '收起答案与解析' : '对照参考答案'}</button><span class="pr-hint" data-ex>先在横线上填写，再对照答案自评。</span></div>
        ${show ? `<div class="pr-answer"><div class="pr-answer-label">参考答案</div><div class="pr-rich">${elText(ctx, item.answer || '见解析')}</div>${item.solution ? `<div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div>` : ''}</div>
        <div class="pr-actions"><button class="btn small" data-pr-act="self" data-ok="1">会了</button><button class="btn ghost small" data-pr-act="self" data-ok="0">还需巩固</button>${selfHint(statusOf(st, item))}</div>
        ${statusOf(st, item) === 'wrong' ? errorTagRow(st, item) : ''}` : ''}`;
    }
    if (item.kind === 'subjective') {
      const show = st.revealed.answer;
      return `<div class="pr-actions"><button class="btn small" data-pr-act="reveal" data-key="answer">${show ? '收起答案与解析' : '查看答案与解析'}</button></div>
        ${show ? `<div class="pr-answer"><div class="pr-answer-label">参考答案</div><div class="pr-rich">${elText(ctx, item.answer || '见解析')}</div>${item.solution ? `<div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div>` : ''}</div>
        <div class="pr-actions"><button class="btn small" data-pr-act="self" data-ok="1">会了</button><button class="btn ghost small" data-pr-act="self" data-ok="0">还需巩固</button>${selfHint(statusOf(st, item))}</div>
        ${statusOf(st, item) === 'wrong' ? errorTagRow(st, item) : ''}` : ''}`;
    }
    if (!done) return optionsHtml(st, ctx, item);
    const ok = st.phase === 'right';
    const picked = st.selected.join('');
    return `<div class="pr-result ${ok ? 'is-right' : 'is-wrong'}" role="status" aria-live="polite" tabindex="-1"><b>${ok ? '回答正确' : '回答有误'}</b><span>你的选择：${esc(picked || '未选')}　正确答案：${esc(item.answer || '')}</span></div>
      ${ok ? '' : errorTagRow(st, item)}
      ${item.solution ? `<div class="pr-answer"><div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div></div>` : ''}
      <div class="pr-actions"><button class="btn ghost small" data-pr-act="reset">再做一次</button><button class="btn ghost small" data-pr-act="note">记到速记</button><button class="btn small" data-pr-act="mark" data-status="viewed">标记已看解析</button>${(current(st).list.length > st.idx + 1) ? '<button class="btn ghost small" data-pr-act="next">下一题 →</button>' : ''}</div>`;
  }

  function modeTabs(st, ctx) {
    const esc = ctx.helpers.esc;
    return `<div class="pr-modes" role="tablist" aria-label="练习模式">${MODES.map(function (m) {
      const on = st.mode === m.id;
      return `<button class="pr-mode${on ? ' is-on' : ''}" data-pr-act="mode" data-mode="${esc(m.id)}" role="tab" aria-selected="${on}">${esc(m.label)}</button>`;
    }).join('')}</div>`;
  }

  function questionLayout(st, ctx, item, list) {
    const esc = ctx.helpers.esc;
    const kindLabel = item.kind === 'fill' ? '填空题' : kindLabelOf(item);
    const metaBits = [kindLabel];
    if (item.score) metaBits.push(item.score);
    if (item.knowledge) metaBits.push(item.knowledge);
    const meta = metaBits.map(function (x) { return `<span class="pr-tag">${esc(x)}</span>`; }).join('');
    const passage = item.passage ? `<details class="pr-passage" open><summary>阅读材料</summary><div class="pr-rich">${elText(ctx, item.passage)}</div></details>` : '';
    const status = statusOf(st, item);
    const rel = item._rel || null;
    const src = item.source || st.source || '';
    let typeName = '';
    if (rel && st.customMeta && st.customMeta.types) {
      const hit = st.customMeta.types.find(function (t) { return t.id === rel.typeId; });
      if (hit) typeName = hit.name;
    }
    let secName = '';
    if (rel) {
      const win = (st.doc && st.doc.defaultView) || globalThis;
      if (st.customMeta && st.customMeta.secId === rel.secId && st.customMeta.title) secName = st.customMeta.title;
      else {
        const code = rel.subject || String(rel.secId || '').slice(0, 2);
        const shard = win.WB_LEARNING_SHARDS && win.WB_LEARNING_SHARDS[code];
        const def = shard && shard.sections && shard.sections[rel.secId];
        if (def && def.title) secName = def.title;
      }
    }
    const relVal = rel && (rel.secId || rel.typeId) ? [secName, typeName, rel.level ? rel.level + ' 级' : ''].filter(Boolean).join(' · ') : '';
    const side = `<aside class="pr-side">
      <div class="pr-side-card" data-px-id="practice-info" data-px-name="本题信息">
        <div class="pr-side-title">本题信息</div>
        ${metaRow(ctx, '来源', item.sourceTitle || '')}
        ${metaRow(ctx, '出处', item.sourceRef || '')}
        ${metaRow(ctx, '题号', item.qNo != null ? '第 ' + item.qNo + ' 题' + (item.block ? '（' + item.block + '）' : '') : (item.n ? '第 ' + item.n + ' 题' : ''))}
        ${metaRow(ctx, '题型', item.type || kindLabel)}
        ${relVal ? metaRow(ctx, '课次题型', relVal) : ''}
        ${item.score ? metaRow(ctx, '分值', item.score) : ''}
        ${item.page ? metaRow(ctx, '页码', item.page) : ''}
        ${item.knowledge && item.kind !== 'example' && item.kind !== 'exercise' ? metaRow(ctx, '考点', item.knowledge) : ''}
        ${item.methodName ? metaRow(ctx, '方法', item.methodName) : ''}
        ${status ? `<div class="pr-meta-row"><span>状态</span><b>${esc(statusText(status))}</b></div>` : ''}
      </div>
      <div class="pr-side-card pr-nav-card" data-px-id="practice-nav" data-px-name="题组导航">
        <div class="pr-side-title">题组导航</div>
        <div class="pr-nav-row">
          <button class="btn ghost small" data-pr-act="prev"${st.idx === 0 ? ' disabled' : ''}>上一题</button>
          <span>${st.idx + 1} / ${list.length}</span>
          <button class="btn ghost small" data-pr-act="next"${st.idx >= list.length - 1 ? ' disabled' : ''}>下一题</button>
        </div>
        <div class="pr-nav-row">
          <label class="pr-jump"><span>跳至</span><input type="number" min="1" max="${list.length}" value="${st.idx + 1}" data-pr-jump aria-label="跳至第几题"> / ${list.length}</label>
          <button class="btn ghost small" data-pr-act="jump">跳题</button>
        </div>
        <p class="pr-note">${src === 'guide' ? '导引例题为 OCR 转录，公式或图形以原页/原书为准。' : item.kind === 'exercise' ? '教材原题为 OCR 摘录，可能缺少公式或图形，答案以课本为准。' : '高考真题含原卷答案与解析，选择题可提交判定。'}</p>
      </div>
    </aside>`;
    const q = `<main class="pr-main reading" data-reading="practice:${esc(st.subject || '')}:${esc(item.id || item.n || '')}">
      <div class="card pr-question pr-q-${esc(item.kind || 'subjective')}">
        <div class="pr-q-head"><div class="pr-q-meta">${meta}</div><div class="pr-q-num">第 ${item.qNo != null ? esc(item.qNo) : esc(item.n)} 题</div></div>
        ${passage}
        ${PB.figureWarning(item) ? '<div class="pr-figwarn" role="note"><b>缺图提示</b><span>本题题干引用图形，但当前题库未附原图（题干里的「见图：」只是 OCR 文字摘要）。建议对照原卷或课本作答；手边没有原图就先跳过这题换一道，不要只凭文字转写硬做。</span></div>' : ''}
        ${item.kind === 'fill' ? fillStemHtml(ctx, st, item) : `<div class="pr-stem pr-rich" data-pr-stem>${elText(ctx, item.stem)}</div>`}
        ${answerHtml(st, ctx, item)}
      </div>
    </main>`;
    return `<div class="pr-layout">${q}${side}</div>`;
  }

  function renderCustom(st, ctx) {
    const esc = ctx.helpers.esc;
    const base = baseFiltered(st);
    const stats = groupStats(st);
    const cur = current(st);
    const item = cur && cur.item;
    const meta = st.customMeta || {};
    const types = meta.types || [];
    const fSeen = {}, fQ = {}, fc = { indexed: 0, answers: 0 };
    ((((st.doc && st.doc.defaultView) || {}).WB_LEARNING_SHARDS || {})[meta.subject || st.subject] || { questions: [] }).questions.forEach(function (q) { if (q && q.id) fQ[q.id] = q; });
    types.forEach(function (t) { const qids = t.questionIds || []; if (!qids.length) { fc.indexed += Number(t.count) || 0; fc.answers += Number(t.count) || 0; } qids.forEach(function (id) { if (fSeen[id]) return; fSeen[id] = 1; fc.indexed += 1; const q = fQ[id]; if (q && ((q.statusEvidence && q.statusEvidence.hasAnswer === true) || (q.status === 'needs-repair' && Array.isArray(q.statusDefects) && q.statusDefects.indexOf('missing-answer') < 0))) fc.answers += 1; }); });
    fc.answers = Math.max(fc.answers, types.reduce(function (n, t) { return n + Number(t.count || 0); }, 0));
    if (st.mode === 'follow' && meta.missing) return `<div class="card pr-loading pr-empty-note"><b>${meta.secId ? '这一节（' + esc(meta.secId) + '）还没有接入学习关系索引' : '当前没有可用的课次'}</b><span>不会用别节的题顶替，也不会把证据写到别节。可以回解行相应换一节，或先用自由选题。</span><div class="pr-empty-acts"><button class="btn small" data-pr-act="mode" data-mode="free">去自由选题</button><button class="btn ghost small" data-nav="knowledge">去解行相应选一节</button><button class="btn ghost small" data-nav="today">回总览</button></div></div>`;
    const progress = `<div class="pr-progress"><span>本组已练 <b>${stats.right + stats.wrong + stats.self}</b> / ${base.length}</span><span>答对 <b>${stats.right}</b> · 答错 <b>${stats.wrong}</b> · 自评（未验证）<b>${stats.self}</b> · 答对率 <b>${stats.rate}</b></span></div>`;
    const src = sourceSummary(st, ctx);
    let bar = '';
    if (st.mode === 'follow') {
      const total = types.reduce(function (n, t) { return n + Number(t.count || 0); }, 0);
      bar = `<div class="pr-follow-head card"><div class="pr-follow-top"><div><span class="kicker">跟课练${meta.defaulted ? ' · 默认第一节' : ''}</span><b>${esc(meta.title || '当前课次')}</b><span class="pr-hint">${meta.defaulted ? '当前没有进行中的课次，先展示这一节；可从总览或解行相应开始课次。答题会写回本节题型证据。' : '答题写回本节题型证据；答错自动进回炉。'}</span><span class="pr-hint" data-pr-funnel>索引题数 ${fc.indexed} · 有答案数 ${fc.answers} · 可做数 ${total}</span></div>${progress}</div>${types.length ? `<div class="pr-chips pr-type-chips"><button class="pr-chip${!meta.typeId ? ' is-on' : ''}" data-pr-act="ftype" data-type="">全部（${total}）</button>${types.map(function (t) { return `<button class="pr-chip${meta.typeId === t.id ? ' is-on' : ''}" data-pr-act="ftype" data-type="${esc(t.id)}"${Number(t.count) > 0 ? '' : ' disabled aria-disabled="true" title="当前可做 0 题"'}>${esc(t.name)}（${t.count}）</button>`; }).join('')}</div>` : ''}</div>`;
    } else if (st.mode === 'review') {
      bar = PB.reviewHead(st, meta, base.length, progress);
    }
    if (st.customLoading) return bar + src + `<div class="card pr-loading">正在按题型关系加载题目…</div>`;
    if (st.customError) return bar + src + `<div class="card"><div class="pr-result is-wrong"><b>加载失败</b><span>${esc(st.customError)}</span></div><div class="pr-empty-acts"><button class="btn small" data-pr-act="retry">重新加载</button><button class="btn ghost small" data-pr-act="mode" data-mode="free">去自由选题</button><button class="btn ghost small" data-nav="today">回总览</button></div></div>`;
    if (!item) {
      const msg = st.mode === 'review' ? '当前没有待巩固错题。先在跟课练或自由选题里做题，答错会自动进入回炉队列。'
        : meta.typeMissing ? '这个题型（' + esc(meta.typeId || '') + '）不在本节的题型关系里，暂时没有可显示的跟课练题目。'
        : meta.typeId ? '这个题型当前可做 0 题：题源还没有通过严格 active 准入（needs-repair / quarantined 不计入可做）。可以换一个题型，或去自由选题。'
        : !meta.totalActive ? '本节（' + esc(meta.title || meta.secId || '') + '）当前可做 0 题：题源还没有通过严格 active 准入，挂节题不算可做题（索引题数 ' + fc.indexed + ' · 有答案数 ' + fc.answers + ' · 可做数 0）。可以回解行相应换一节，或去自由选题。'
        : base.length ? '当前筛选下没有可显示的跟课练题目，换一个筛选看看。' : '当前没有可显示的跟课练题目。可以先从总览或解行相应开始一节，或去自由选题。';
      return bar + src + `<div class="card pr-loading pr-empty-note"><b>${msg}</b><div class="pr-empty-acts"><button class="btn small" data-pr-act="mode" data-mode="free">去自由选题</button><button class="btn ghost small" data-nav="knowledge">去解行相应选一节</button><button class="btn ghost small" data-nav="today">回总览</button></div></div>`;
    }
    return bar + src + questionLayout(st, ctx, item, base);
  }

  function render(st, ctx) {
    const esc = ctx.helpers.esc;
    if (st.error) {
      return `<section class="page pr-page"><div class="card"><div class="pr-result is-wrong"><b>题库加载失败</b><span>${esc(st.error)}</span></div><div class="pr-empty-acts"><button class="btn small" data-pr-act="retry">重新加载</button><button class="btn ghost small" data-nav="today">回总览</button></div></div></section>`;
    }
    const quiz = st.quiz || {};
    const index = st.index || { counts: {}, sources: [] };
    const counts = index.counts || {};
    const subjects = subjectList(st);
    const cur = current(st);
    const item = cur && cur.item;
    const doneVals = Object.keys(st.store.done).map(function (k) { return st.store.done[k]; });
    const totalPracticed = doneVals.filter(function (v) { return v === 'right' || v === 'wrong' || v === 'self-pass' || v === 'self-keep'; }).length;
    const base = baseFiltered(st);
    const list = cur ? cur.list : [];
    const stats = groupStats(st);
    const kc = kindCounts(st);
    const hasGuide = st.source === 'guide';
    const head = `<section class="page pr-page">
      <div class="pr-head">
        <div>
          <div class="kicker">练习 · 真实题库</div>
          <h1>做题，不背自造题</h1>
          <div class="sub" data-ex>只收高考真题、教材原题与教辅原题；跟课练按题型关系取题，做题即写学习证据。</div>
        </div>
        <div class="actions"><button class="btn ghost small" data-nav="knowledge">回解行相应</button><button class="btn ghost small" data-nav="progress">看学情</button></div>
      </div>
      ${modeTabs(st, ctx)}`;
    if (customMode(st)) return head + renderCustom(st, ctx) + '</section>';
    const toolbar = `<div class="pr-sources">${sourceCards(st, ctx, st.mode === 'paper')}</div>
      <div class="pr-toolbar">
        <div class="pr-chips" role="tablist" aria-label="学科">${subjects.map(function (c) {
          return `<button class="pr-chip${c === st.subject ? ' is-on' : ''}" data-pr-act="subject" data-subject="${c}" role="tab" aria-selected="${c === st.subject}">${esc(SUBJECT_NAME[c] || c)}</button>`;
        }).join('')}</div>
        ${hasGuide ? `<label class="pr-select"><span>方法</span><select data-pr-act="method">${methodOptions(st, ctx)}</select></label>` : ''}
        ${(kc.fill || kc.choice) ? `<label class="pr-select"><span>题型</span><select data-pr-act="kind"><option value=""${!st.kindFilter ? ' selected' : ''}>全部题型（${kc.all}）</option>${kc.fill ? `<option value="fill"${st.kindFilter === 'fill' ? ' selected' : ''}>填空题（${kc.fill}）</option>` : ''}${kc.choice ? `<option value="choice"${st.kindFilter === 'choice' ? ' selected' : ''}>选择题（${kc.choice}）</option>` : ''}${kc.subjective ? `<option value="subjective"${st.kindFilter === 'subjective' ? ' selected' : ''}>解答题（${kc.subjective}）</option>` : ''}</select></label>` : ''}
        <label class="pr-select"><span>状态</span><select data-pr-act="filter"><option value=""${!st.filter ? ' selected' : ''}>全部（${base.length}）</option><option value="unseen"${st.filter === 'unseen' ? ' selected' : ''}>只看未做（${stats.unseen}）</option><option value="wrong"${st.filter === 'wrong' ? ' selected' : ''}>只看待巩固（${stats.wrong}）</option></select></label>
        <div class="pr-progress"><span>本组已练 <b>${stats.right + stats.wrong + stats.self}</b> / ${base.length}${st.filter ? ' · 当前 ' + list.length + ' 题' : ''}</span><span>答对 <b>${stats.right}</b> · 答错 <b>${stats.wrong}</b> · 自评（未验证）<b>${stats.self}</b> · 答对率 <b>${stats.rate}</b></span><span>累计已练 <b>${totalPracticed}</b> / ${counts.total || quiz.count || 0}</span></div>
      </div>`;
    if (st.loading && !item) {
      return head + toolbar + `<div class="card pr-loading">正在加载 ${esc(SUBJECT_NAME[st.subject] || st.subject)} 题库…</div></section>`;
    }
    if (!item) {
      const msg = st.filter ? '当前筛选下没有题目，换一个筛选看看。' : '这个来源暂时没有可显示的题目。';
      return head + toolbar + `<div class="card pr-loading">${msg}<div class="sub" style="margin-top:8px">快捷键：1–4 / A–D 选选项，Enter 提交或下一题，← → 切题；按 ? 查看全部快捷键。</div></div></section>`;
    }
    return head + toolbar + questionLayout(st, ctx, item, list) + '</section>';
  }

  function renderMath(root) {
    const doc = root.ownerDocument;
    const win = doc && doc.defaultView;
    if (!win || typeof win.renderMathInElement !== 'function') return;
    const host = root.querySelector('.pr-page');
    if (!host) return;
    try {
      win.renderMathInElement(host, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false,
        ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
      });
    } catch (e) {  }
  }

  function paint(root, ctx) {
    const st = stateFor(root, ctx);
    root.innerHTML = render(st, ctx);
    renderMath(root);
  }

  function loadCurrent(root, ctx) {
    const st = stateFor(root, ctx);
    const seq = (st.loadSeq = (st.loadSeq || 0) + 1);
    function alive() { return root.dataset.wbModule === 'practice' && root._pr === st && st.loadSeq === seq; }
    st.loading = true; st.error = ''; st.bank = null;
    paint(root, ctx);
    ensureKatex(st.doc).then(function () { if (alive() && !st.loading) renderMath(root); });
    ensureIndex(st.doc).then(function (index) {
      if (!alive()) return null;
      st.index = index;
      const meta = index.sources.find(function (s) { return s.id === st.source; });
      const subjects = SUBJECT_ORDER.filter(function (c) { return meta && meta.bySubject && meta.bySubject[c] > 0; });
      if (!subjects.length) throw new Error('来源无可用学科');
      if (subjects.indexOf(st.subject) < 0) st.subject = subjects[0];
      if (st.source !== 'guide') st.method = '';
      return ensureBank(st.doc, st.source, st.subject);
    }).then(function (bank) {
      if (!alive() || bank === null) return;
      st.loading = false;
      st.bank = bank;
      if (!bank) st.error = '未找到对应题库分片';
      saveLast(st);
      paint(root, ctx);
    }).catch(function (err) {
      if (!alive()) return;
      st.loading = false;
      st.error = (err && err.message) || '网络或分片错误';
      paint(root, ctx);
    });
  }

  function handle(root, ctx, ev) {
    const st = stateFor(root, ctx);
    const t = ev.target && ev.target.closest ? ev.target.closest('[data-pr-act]') : null;
    const act = t && t.getAttribute('data-pr-act');
    if (act) {
      if (act === 'retry') {
        if (st.mode === 'follow' || st.mode === 'review') loadCustom(root, ctx); else loadCurrent(root, ctx);
        return;
      }
      if (act === 'review-refresh') { loadCustom(root, ctx); return; }
      if (act === 'mode') {
        const next = t.getAttribute('data-mode') || 'free';
        if (next === st.mode) return;
        st.mode = next; st.filter = ''; st.kindFilter = ''; st.method = ''; st.error = '';
        resetQuestion(st); st.customSeq = (st.customSeq || 0) + 1;
        if (next === 'follow' || next === 'review') {
          st.customMeta = { secId: next === 'follow' ? ((st.customMeta && st.customMeta.secId) || '') : '', typeId: '', types: [], title: '', ids: [], limit: 0, subject: '', paper: false };
          st.paperSettled = null;
          loadCustom(root, ctx); return;
        }
        if (next === 'paper') {
          st.custom = null;
          st.source = st.source || 'gk2026-hb';
          loadCurrent(root, ctx); return;
        }
        st.custom = null; loadCurrent(root, ctx); return;
      }
      if (act === 'ftype') {
        const ty = t.getAttribute('data-type') || '';
        st.customMeta = Object.assign({}, st.customMeta || {}, { typeId: ty });
        st.idx = 0; resetQuestion(st); paint(root, ctx); return;
      }
      if (act === 'paper-settle') {
        const s = PB.settlePaper(st); paint(root, ctx); if (typeof toast === 'function') toast('已结算：对 ' + s.right + ' · 错 ' + s.wrong + ' · 还需回炉 ' + s.need); return;
      }
      if (act === 'errtag') {
        const cur = current(st);
        if (!cur) return;
        const tag = t.getAttribute('data-tag') || '错因未标';
        if (tagError(st, cur.item, tag)) {
          paint(root, ctx); WB.practiceFocus.focus(root, 'errtag', 'data-tag', tag);
          if (typeof toast === 'function') toast('已记错因：' + tag);
        }
        return;
      }
      if (act === 'source') {
        st.source = t.getAttribute('data-source');
        st.method = '';
        st.filter = '';
        st.kindFilter = '';
        resetQuestion(st);
        loadCurrent(root, ctx);
        return;
      }
      if (act === 'subject') {
        st.subject = t.getAttribute('data-subject');
        st.filter = '';
        st.kindFilter = '';
        resetQuestion(st);
        loadCurrent(root, ctx);
        return;
      }
      if (act === 'opt') {
        if (isAnswered(st)) return;
        const key = t.getAttribute('data-key');
        const cur = current(st);
        const multi = cur && cur.item && cur.item.kind === 'multi';
        if (multi) {
          const i = st.selected.indexOf(key);
          if (i >= 0) st.selected.splice(i, 1); else st.selected.push(key);
        } else {
          st.selected = [key];
        }
        paint(root, ctx); WB.practiceFocus.focus(root, 'opt', 'data-key', key);
        return;
      }
      if (act === 'submit') {
        const cur = current(st);
        if (!cur) return;
        const ok = normAnswer(st.selected.join('')) === normAnswer(cur.item.answer);
        st.phase = ok ? 'right' : 'wrong';
        markDone(st, cur.item, ok ? 'right' : 'wrong');
        paint(root, ctx); WB.practiceFocus.result(root);
        return;
      }
      if (act === 'fill-check') {
        const cur = current(st);
        if (!cur || cur.item.kind !== 'fill') return;
        const blanks = fillBlankCount(cur.item) || 1;
        const vals = (st.fillInputs || []).slice(0, blanks);
        if (vals.filter(function (v) { return String(v || '').trim(); }).length < blanks) return;
        const checks = [];
        let allOk = true;
        for (let i = 0; i < blanks; i += 1) {
          const ok = fillCorrect(cur.item, vals[i], i);
          checks.push(ok);
          if (!ok) allOk = false;
        }
        st.fillResult = checks;
        st.phase = allOk ? 'right' : 'wrong';
        markDone(st, cur.item, allOk ? 'right' : 'wrong');
        paint(root, ctx); WB.practiceFocus.result(root);
        return;
      }
      if (act === 'reveal') {
        const key = t.getAttribute('data-key');
        st.revealed[key] = !st.revealed[key];
        paint(root, ctx); WB.practiceFocus.focus(root, 'reveal', 'data-key', key);
        return;
      }
      if (act === 'mark') {
        const cur = current(st);
        if (cur) markDone(st, cur.item, t.getAttribute('data-status') || 'viewed');
        paint(root, ctx); WB.practiceFocus.focus(root, 'next');
        return;
      }
      if (act === 'self') {
        const cur = current(st);
        if (cur) {
          const ok = t.getAttribute('data-ok') === '1';
          st.phase = ok ? 'right' : 'wrong';
          markDone(st, cur.item, ok ? 'self-pass' : 'self-keep');
        }
        paint(root, ctx);
        return;
      }
      if (act === 'note') {
        const cur = current(st);
        const win = st.doc.defaultView || globalThis;
        const qn = win.WB && win.WB.quickNotes;
        if (!cur) return;
        const item = cur.item || {};
        const title = item.id ? (SUBJECT_NAME[st.subject] || st.subject) + ' ' + item.id : ('第 ' + (st.idx + 1) + ' 题');
        const text = '错题｜' + title + '｜错因：';
        const rel = item._rel || {};
        if (win.WB && win.WB.LS && win.WB.LS.command && win.WB.LS.command.quickNote) {
          try { win.WB.LS.command.quickNote(text, { source: 'practice', questionId: item.id || '', secId: rel.secId || '' }, st.subject || 'ALL'); } catch (e) {}
        }
        if (qn && qn.add) qn.add(text, st.subject || 'ALL', 'wrong', []);
        if (typeof toast === 'function') toast('已记到速记，去总览可补录');
        return;
      }
      if (act === 'reset') {
        st.phase = 'idle';
        st.selected = [];
        st.fillInputs = [];
        st.fillResult = null;
        st.revealed = {};
        paint(root, ctx); WB.practiceFocus.first(root);
        return;
      }
      if (act === 'jump') {
        const inp = root.querySelector('[data-pr-jump]');
        const n = inp ? parseInt(inp.value, 10) : NaN;
        if (!isNaN(n)) {
          const cur = current(st);
          const total = cur ? cur.list.length : 0;
          st.idx = Math.max(0, Math.min(n - 1, total - 1));
          st.selected = [];
          st.phase = 'idle';
          st.revealed = {};
          st.fillInputs = [];
          st.fillResult = null;
          saveLast(st);
          paint(root, ctx);
        }
        return;
      }
      if (act === 'prev' || act === 'next') {
        if (act === 'next' && st.mode === 'review' && !(st.customMeta && st.customMeta.paper)) { const cur0 = current(st); if (cur0 && st.store.done[cur0.item.id] === 'right') { loadCustom(root, ctx); return; } }
        st.idx += act === 'next' ? 1 : -1;
        st.selected = [];
        st.phase = 'idle';
        st.revealed = {};
        st.fillInputs = [];
        st.fillResult = null;
        saveLast(st);
        paint(root, ctx);
        root.querySelector('.pr-page') && root.querySelector('.pr-page').scrollIntoView({ block: 'start', behavior: motionBehavior() }); WB.practiceFocus.first(root);
        return;
      }
    }
    if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pr-act') === 'method') {
      st.method = ev.target.value;
      resetQuestion(st);
      saveLast(st);
      paint(root, ctx);
    }
    if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pr-act') === 'filter') {
      st.filter = ev.target.value || '';
      resetQuestion(st);
      saveLast(st);
      paint(root, ctx);
    }
    if (ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pr-act') === 'kind') {
      st.kindFilter = ev.target.value || '';
      resetQuestion(st);
      saveLast(st);
      paint(root, ctx);
    }
    if (ev.target && ev.target.hasAttribute && ev.target.hasAttribute('data-pr-jump')) {
      const n = parseInt(ev.target.value, 10);
      const cur = current(st);
      if (!isNaN(n) && cur) {
        st.idx = Math.max(0, Math.min(n - 1, cur.list.length - 1));
        resetQuestion(st);
        saveLast(st);
        paint(root, ctx);
      }
    }
  }

  function mount(root, ctx) {
    const st = stateFor(root, ctx);
    const win = root.ownerDocument.defaultView || window;
    const intent = win.WB && win.WB.practiceIntent;
    if (intent) {
      delete win.WB.practiceIntent;
      st.mode = intent.mode || 'follow';
      st.customMeta = { secId: intent.secId || '', typeId: intent.typeId || '', types: [], title: intent.title || '', ids: Array.isArray(intent.ids) ? intent.ids.slice() : [], limit: Number(intent.limit) || 0, subject: intent.subject || '', paper: !!intent.paper };
      st.paperSettled = null;
      st.custom = null; st.customSeq = (st.customSeq || 0) + 1;
      st.filter = ''; st.kindFilter = ''; st.error = '';
      resetQuestion(st); st.idx = 0;
    }
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    if (root._prHandler) root.removeEventListener('click', root._prHandler);
    if (root._prChange) root.removeEventListener('change', root._prChange);
    if (root._prInput) root.removeEventListener('input', root._prInput);
    if (root._prKey) root.removeEventListener('keydown', root._prKey);
    root._prHandler = function (ev) { handle(root, ctx, ev); };
    root._prChange = function (ev) {
      const act = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-pr-act');
      if (act === 'method' || act === 'filter' || act === 'kind' || (ev.target && ev.target.hasAttribute && ev.target.hasAttribute('data-pr-jump'))) handle(root, ctx, ev);
    };
    root._prInput = function (ev) {
      const t = ev.target;
      if (!t || !t.hasAttribute || !t.hasAttribute('data-pr-fill')) return;
      const st = stateFor(root, ctx);
      const i = parseInt(t.getAttribute('data-pr-fill'), 10);
      if (isNaN(i)) return;
      st.fillInputs[i] = t.value;
      const cur = current(st);
      const blanks = cur && cur.item ? (fillBlankCount(cur.item) || 1) : 1;
      const vals = (st.fillInputs || []).slice(0, blanks);
      const ready = vals.filter(function (v) { return String(v || '').trim(); }).length >= blanks;
      const btn = root.querySelector('[data-pr-act="fill-check"]');
      if (btn) btn.disabled = !ready;
      const hint = root.querySelector('.pr-actions .pr-hint');
      if (hint && cur && cur.item && cur.item.kind === 'fill' && !isSelfFill(cur.item)) hint.textContent = ready ? '提交后立刻判定，回车也可提交。' : '填完所有空后提交，回车也可提交。';
    };
    root._prKey = function (ev) {
      const t = ev.target;
      if (ev.key !== 'Enter' || !t || !t.hasAttribute || !t.hasAttribute('data-pr-fill')) return;
      ev.preventDefault();
      const btn = root.querySelector('[data-pr-act="fill-check"]');
      if (btn && !btn.disabled) btn.click();
    };
    root.addEventListener('click', root._prHandler);
    root.addEventListener('change', root._prChange);
    root.addEventListener('input', root._prInput);
    root.addEventListener('keydown', root._prKey);
    if (customMode(st)) {
      loadCustom(root, ctx);
      return;
    }
    if (st.index) {
      st.loading = false;
      paint(root, ctx);
      renderMath(root);
    }
    loadCurrent(root, ctx);
  }

  function unmount(root) {
    if (!root) return;
    if (root._pr) { root._pr.loadSeq = (root._pr.loadSeq || 0) + 1; root._pr.customSeq = (root._pr.customSeq || 0) + 1; }
    if (root._prHandler) root.removeEventListener('click', root._prHandler);
    if (root._prChange) root.removeEventListener('change', root._prChange);
    if (root._prInput) root.removeEventListener('input', root._prInput);
    if (root._prKey) root.removeEventListener('keydown', root._prKey);
    root._prHandler = null;
    root._prChange = null;
    root._prInput = null;
    root._prKey = null;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});