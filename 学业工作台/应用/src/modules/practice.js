/* module: practice | 真实题库练习视图
 * 只读 ctx.data.practice.quiz 清单；题目按来源+学科分片按需加载，首屏不载题。
 * 数据源只允许真实真题/导引例题/教材原题，自产题隔离区不读取。
 */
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
  const STORE_KEY = 'wb-practice-v2';
  const KATEX = { loaded: false, pending: false, queue: [] };

  function elText(ctx, text) {
    const esc = ctx.helpers.esc;
    return String(text == null ? '' : text)
      .split(/\n{2,}/)
      .map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; })
      .join('');
  }

  function fillBlankCount(item) {
    return (String(item.stem || '').match(/_{2,}/g) || []).length;
  }

  function isSelfFill(item) {
    const ans = String(item.answer || '');
    return item.fillMode === 'self' || fillBlankCount(item) > 1 || ans.length > 24 || /（\d+）|①|；/.test(ans);
  }

  function normFill(s) {
    return String(s || '')
      .trim()
      .toLowerCase()
      .replace(/[$\s]/g, '')
      .replace(/\\left|\\right/g, '')
      .replace(/\\[dt]?frac/g, 'frac')
      .replace(/\\sqrt\[3\]\{([^{}]+)\}/g, '∛($1)')
      .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
      .replace(/\\pi/g, 'π')
      .replace(/[（）]/g, function (c) { return c === '（' ? '(' : ')'; })
      .replace(/，/g, ',')
      .replace(/÷/g, '/')
      .replace(/／/g, '/')
      .replace(/√\((\d+)\)/g, '√$1')
      .replace(/∛\((\d+)\)/g, '∛$1')
      .replace(/\((√\d+|∛\d+)\)/g, '$1')
      .replace(/\((\d+)\)/g, '$1')
      .replace(/[.,。]$/g, '');
  }

  function fillAcceptTexts(item, value) {
    const base = normFill(value);
    const out = [base];
    const m = base.match(/^frac\{([^{}]+)\}\{([^{}]+)\}$/);
    if (m) out.push(m[1] + '/' + m[2]);
    return out;
  }

  function fillCorrect(item, input, blankIndex) {
    const got = normFill(input);
    if (!got) return false;
    const accept = (item.fillAccept && item.fillAccept[blankIndex]) || [];
    const pool = [item.answer].concat(accept);
    for (let i = 0; i < pool.length; i += 1) {
      const variants = fillAcceptTexts(item, pool[i]);
      for (let j = 0; j < variants.length; j += 1) if (variants[j] === got) return true;
    }
    return false;
  }

  function fillStemHtml(ctx, st, item) {
    const esc = ctx.helpers.esc, blanks = fillBlankCount(item), locked = isAnswered(st), vals = st.fillInputs || [];
    if (!blanks) {
      const prompt = /^\d+$/.test(String(item.stem || '').trim()) ? ('请填写第 ' + item.n + ' 空') : item.stem;
      return `<div class="pr-stem pr-rich" data-pr-stem><p>${esc(prompt)}</p><div class="pr-fill-single"><input class="pr-blank" data-pr-fill="0" type="text" autocomplete="off" placeholder="填入答案" value="${esc(vals[0] || '')}"${locked ? ' disabled' : ''} aria-label="第 1 空"></div></div>`;
    }
    const parts = String(item.stem || '').split(/_{2,}/g);
    let html = '';
    for (let i = 0; i < parts.length; i += 1) {
      html += esc(parts[i]).replace(/\n/g, '<br>');
      if (i < parts.length - 1) {
        html += `<input class="pr-blank" data-pr-fill="${i}" type="text" autocomplete="off" placeholder="第 ${i + 1} 空" value="${esc(vals[i] || '')}"${locked ? ' disabled' : ''} aria-label="第 ${i + 1} 空">`;
      }
    }
    return `<div class="pr-stem pr-rich" data-pr-stem><p>${html}</p></div>`;
  }

  function interleaveExam(items) {
    const buckets = { fill: [], choice: [], multi: [], subjective: [] };
    items.forEach(function (x) {
      const k = buckets[x.kind] ? x.kind : 'subjective';
      buckets[k].push(x);
    });
    const order = ['fill', 'choice', 'multi', 'subjective'];
    const out = [];
    let more = true;
    while (more) {
      more = false;
      for (let i = 0; i < order.length; i += 1) {
        const b = buckets[order[i]];
        if (b.length) { out.push(b.shift()); more = true; }
      }
    }
    return out;
  }

  function kindLabelOf(item) {
    return item.kind === 'choice' ? '单项选择' : item.kind === 'multi' ? '多项选择' : item.kind === 'fill' ? '填空题' : item.kind === 'subjective' ? (item.type || '解答题') : item.kind === 'example' ? '方法例题' : '教材习题';
  }

  const scriptLoads = new Map();

  function loadScript(doc, src) {
    const old = Array.prototype.find.call(doc.querySelectorAll('script[data-pr-src]'), function (s) { return s.getAttribute('data-pr-src') === src; });
    if (old && old.getAttribute('data-pr-loaded') === '1') return Promise.resolve();
    const pending = scriptLoads.get(src);
    if (pending) return pending;
    if (old && old.parentNode) old.parentNode.removeChild(old);

    const promise = new Promise(function (resolve, reject) {
      const s = doc.createElement('script');
      s.src = src + '?v=' + encodeURIComponent((doc.defaultView && doc.defaultView.APP_VERSION) || '0');
      s.async = true;
      s.setAttribute('data-pr-src', src);
      s.onload = function () {
        s.setAttribute('data-pr-loaded', '1');
        resolve();
      };
      s.onerror = function () {
        scriptLoads.delete(src);
        reject(new Error('load ' + src));
      };
      doc.head.appendChild(s);
    });
    scriptLoads.set(src, promise);
    return promise;
  }

  function ensureKatex(doc) {
    if (KATEX.loaded) return Promise.resolve();
    if (KATEX.pending) return new Promise(function (resolve) { KATEX.queue.push(resolve); });
    KATEX.pending = true;
    if (!doc.querySelector('link[data-pr-katex]')) {
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'vendor/katex/katex.min.css';
      link.setAttribute('data-pr-katex', '1');
      doc.head.appendChild(link);
    }
    return loadScript(doc, 'vendor/katex/katex.min.js')
      .then(function () { return loadScript(doc, 'vendor/katex/contrib/auto-render.min.js'); })
      .then(function () {
        KATEX.loaded = true;
        KATEX.pending = false;
        KATEX.queue.splice(0).forEach(function (f) { f(); });
      })
      .catch(function () {
        KATEX.pending = false;
        KATEX.queue.splice(0).forEach(function (f) { f(); });
      });
  }

  function ensureIndex(doc) {
    const win = doc.defaultView || globalThis;
    if (win.WB_QUIZ_INDEX) return Promise.resolve(win.WB_QUIZ_INDEX);
    return loadScript(doc, 'data/quiz-index.js').then(function () { return win.WB_QUIZ_INDEX; });
  }

  function ensureBank(doc, source, subject) {
    const win = doc.defaultView || globalThis;
    const key = source + '|' + subject;
    win.WB_QUIZ_BANKS = win.WB_QUIZ_BANKS || {};
    if (win.WB_QUIZ_BANKS[key]) return Promise.resolve(win.WB_QUIZ_BANKS[key]);
    const meta = win.WB_QUIZ_INDEX && win.WB_QUIZ_INDEX.sources && win.WB_QUIZ_INDEX.sources.find(function (s) { return s.id === source; });
    const f = meta && meta.files && meta.files.find(function (x) { return x.subject === subject; });
    if (!f) return Promise.resolve(null);
    return loadScript(doc, f.file).then(function () { return win.WB_QUIZ_BANKS[key] || null; });
  }

  function readStore(doc) {
    try {
      const raw = (doc.defaultView && doc.defaultView.localStorage || {}).getItem(STORE_KEY);
      const v = raw ? JSON.parse(raw) : {};
      return { done: v.done && typeof v.done === 'object' ? v.done : {}, last: v.last || null };
    } catch (e) {
      return { done: {}, last: null };
    }
  }

  function writeStore(doc, store) {
    try {
      const ls = doc.defaultView && doc.defaultView.localStorage;
      if (ls) ls.setItem(STORE_KEY, JSON.stringify(store));
    } catch (e) { /* 本地存储不可用时忽略，不影响练习 */ }
  }

  function normAnswer(s) {
    return String(s || '').toUpperCase().split('').filter(function (c) { return /[A-G]/.test(c); }).sort().join('');
  }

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
      error: ''
    };
    root._pr = st;
    return st;
  }

  function saveLast(st) {
    st.store.last = { source: st.source, subject: st.subject, method: st.method, idx: st.idx };
    writeStore(st.doc, st.store);
  }

  function baseFiltered(st) {
    const items = (st.bank && st.bank.items) || [];
    if (st.source !== 'guide' || !st.method) return items;
    return items.filter(function (x) { return x.methodNo === st.method; });
  }

  function filtered(st) {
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
      const d = st.store.done[x.id] || '';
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
    const counts = { right: 0, wrong: 0, viewed: 0, unseen: 0 };
    baseFiltered(st).forEach(function (x) {
      const d = st.store.done[x.id] || '';
      if (d === 'right') counts.right += 1;
      else if (d === 'wrong') counts.wrong += 1;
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

  function statusOf(st, item) {
    return st.store.done[item.id] || '';
  }

  function markDone(st, item, status) {
    st.store.done[item.id] = status;
    writeStore(st.doc, st.store);
  }

  function resetQuestion(st) {
    st.idx = 0; st.selected = []; st.phase = 'idle'; st.revealed = {}; st.fillInputs = []; st.fillResult = null;
  }

  function sourceCards(st, ctx) {
    const esc = ctx.helpers.esc;
    const sources = (st.index && st.index.sources) || [];
    return sources.map(function (s) {
      const active = s.id === st.source;
      const kind = s.kind === 'exam' ? '真题' : s.kind === 'example' ? '方法例题' : '教材原题';
      return `<button class="pr-source${active ? ' is-on' : ''}" data-pr-act="source" data-source="${esc(s.id)}" aria-pressed="${active}">
        <span class="pr-source-top"><b>${esc(s.title)}</b><span class="pr-tag">${kind}</span></span>
        <span class="pr-source-meta">${esc(s.count)} 题 · ${esc(s.note || '')}</span>
      </button>`;
    }).join('');
  }

  function methodOptions(st, ctx) {
    const esc = ctx.helpers.esc;
    const items = (st.bank && st.bank.items) || [];
    const seen = new Map();
    for (const x of items) {
      if (x.methodNo && !seen.has(x.methodNo)) seen.set(x.methodNo, x.methodName || '方法');
    }
    return '<option value="">全部方法（' + items.length + ' 例）</option>' + [...seen.entries()].map(function (kv) {
      return `<option value="${esc(kv[0])}"${st.method === kv[0] ? ' selected' : ''}>${esc(kv[0])} ${esc(kv[1])}</option>`;
    }).join('');
  }

  function metaRow(ctx, label, val) {
    if (!val) return '';
    return `<div class="pr-meta-row"><span>${ctx.helpers.esc(label)}</span><b>${ctx.helpers.esc(val)}</b></div>`;
  }

  function isAnswered(st) {
    return st.phase === 'right' || st.phase === 'wrong';
  }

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

  function answerHtml(st, ctx, item) {
    const esc = ctx.helpers.esc;
    if (item.kind === 'example') {
      const idea = item.idea ? `<div class="pr-step"><button class="btn ghost small" data-pr-act="reveal" data-key="idea">${st.revealed.idea ? '收起思路' : '看思路'}</button>${st.revealed.idea ? `<div class="pr-rich">${elText(ctx, item.idea)}</div>` : ''}</div>` : '';
      const solution = item.solution ? `<div class="pr-step"><button class="btn ghost small" data-pr-act="reveal" data-key="solution">${st.revealed.solution ? '收起解答' : '看解答'}</button>${st.revealed.solution ? `<div class="pr-rich">${elText(ctx, item.solution)}</div>` : ''}</div>` : '';
      const reflection = item.reflection ? `<div class="pr-step"><button class="btn ghost small" data-pr-act="reveal" data-key="reflection">${st.revealed.reflection ? '收起反思' : '看反思'}</button>${st.revealed.reflection ? `<div class="pr-rich">${elText(ctx, item.reflection)}</div>` : ''}</div>` : '';
      return `<div class="pr-steps">${idea}${solution}${reflection}</div>
        <p class="pr-note">${esc(item.note || '')}</p>
        <div class="pr-actions"><button class="btn small" data-pr-act="mark" data-status="viewed">${statusOf(st, item) === 'viewed' ? '已标记看懂' : '看懂这题'}</button></div>`;
    }
    if (item.kind === 'exercise') {
      return `<p class="pr-note">${esc(item.note || '教材原题摘录，无标准答案。')}</p>
        <div class="pr-actions"><button class="btn small" data-pr-act="mark" data-status="viewed">${statusOf(st, item) === 'viewed' ? '已对照课本' : '对照课本后标记'}</button></div>`;
    }
    const done = isAnswered(st);
    if (item.kind === 'fill') {
      const self = isSelfFill(item);
      if (!self && done) {
        const ok = st.phase === 'right';
        const vals = (st.fillInputs || []).filter(function (v) { return v != null; });
        return `<div class="pr-result ${ok ? 'is-right' : 'is-wrong'}"><b>${ok ? '回答正确' : '回答有误'}</b><span>你的作答：${esc(vals.join(' / ') || '未填')}　参考答案：${esc(item.answer || '')}</span></div>
          ${item.solution ? `<div class="pr-answer"><div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div></div>` : ''}
          <div class="pr-actions"><button class="btn ghost small" data-pr-act="reset">再做一次</button><button class="btn ghost small" data-pr-act="note">记到速记</button><button class="btn small" data-pr-act="mark" data-status="viewed">标记已看解析</button></div>`;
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
        <div class="pr-actions"><button class="btn small" data-pr-act="self" data-ok="1">会了</button><button class="btn ghost small" data-pr-act="self" data-ok="0">还需巩固</button></div>` : ''}`;
    }
    if (item.kind === 'subjective') {
      const show = st.revealed.answer;
      return `<div class="pr-actions"><button class="btn small" data-pr-act="reveal" data-key="answer">${show ? '收起答案与解析' : '查看答案与解析'}</button></div>
        ${show ? `<div class="pr-answer"><div class="pr-answer-label">参考答案</div><div class="pr-rich">${elText(ctx, item.answer || '见解析')}</div>${item.solution ? `<div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div>` : ''}</div>
        <div class="pr-actions"><button class="btn small" data-pr-act="self" data-ok="1">会了</button><button class="btn ghost small" data-pr-act="self" data-ok="0">还需巩固</button></div>` : ''}`;
    }
    if (!done) return optionsHtml(st, ctx, item);
    const ok = st.phase === 'right';
    const picked = st.selected.join('');
    return `<div class="pr-result ${ok ? 'is-right' : 'is-wrong'}"><b>${ok ? '回答正确' : '回答有误'}</b><span>你的选择：${esc(picked || '未选')}　正确答案：${esc(item.answer || '')}</span></div>
      ${item.solution ? `<div class="pr-answer"><div class="pr-answer-label">解析</div><div class="pr-rich">${elText(ctx, item.solution)}</div></div>` : ''}
      <div class="pr-actions"><button class="btn ghost small" data-pr-act="reset">再做一次</button><button class="btn ghost small" data-pr-act="note">记到速记</button><button class="btn small" data-pr-act="mark" data-status="viewed">标记已看解析</button></div>`;
  }

  function render(st, ctx) {
    const esc = ctx.helpers.esc;
    if (st.error) {
      return `<section class="page pr-page"><div class="card"><div class="pr-result is-wrong"><b>题库加载失败</b><span>${esc(st.error)}</span></div></div></section>`;
    }
    const quiz = st.quiz || {};
    const index = st.index || { counts: {}, sources: [] };
    const counts = index.counts || {};
    const subjects = subjectList(st);
    const cur = current(st);
    const item = cur && cur.item;
    const doneVals = Object.keys(st.store.done).map(function (k) { return st.store.done[k]; });
    const totalPracticed = doneVals.filter(function (v) { return v === 'right' || v === 'wrong'; }).length;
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
          <div class="sub" data-ex>只收高考真题、教材原题与教辅原题；自产题永久隔离、不回流。题目按来源与学科分片按需加载。</div>
        </div>
        <div class="actions"><button class="btn ghost small" data-nav="knowledge">回解行相应</button><button class="btn ghost small" data-nav="progress">看学情</button></div>
      </div>
      <div class="pr-sources">${sourceCards(st, ctx)}</div>
      <div class="pr-toolbar">
        <div class="pr-chips" role="tablist" aria-label="学科">${subjects.map(function (c) {
          return `<button class="pr-chip${c === st.subject ? ' is-on' : ''}" data-pr-act="subject" data-subject="${c}" role="tab" aria-selected="${c === st.subject}">${esc(SUBJECT_NAME[c] || c)}</button>`;
        }).join('')}</div>
        ${hasGuide ? `<label class="pr-select"><span>方法</span><select data-pr-act="method">${methodOptions(st, ctx)}</select></label>` : ''}
        ${(kc.fill || kc.choice) ? `<label class="pr-select"><span>题型</span><select data-pr-act="kind"><option value=""${!st.kindFilter ? ' selected' : ''}>全部题型（${kc.all}）</option>${kc.fill ? `<option value="fill"${st.kindFilter === 'fill' ? ' selected' : ''}>填空题（${kc.fill}）</option>` : ''}${kc.choice ? `<option value="choice"${st.kindFilter === 'choice' ? ' selected' : ''}>选择题（${kc.choice}）</option>` : ''}${kc.subjective ? `<option value="subjective"${st.kindFilter === 'subjective' ? ' selected' : ''}>解答题（${kc.subjective}）</option>` : ''}</select></label>` : ''}
        <label class="pr-select"><span>状态</span><select data-pr-act="filter"><option value=""${!st.filter ? ' selected' : ''}>全部（${base.length}）</option><option value="unseen"${st.filter === 'unseen' ? ' selected' : ''}>只看未做（${stats.unseen}）</option><option value="wrong"${st.filter === 'wrong' ? ' selected' : ''}>只看待巩固（${stats.wrong}）</option></select></label>
        <div class="pr-progress"><span>本组已练 <b>${stats.right + stats.wrong}</b> / ${base.length}${st.filter ? ' · 当前 ' + list.length + ' 题' : ''}</span><span>答对 <b>${stats.right}</b> · 答错 <b>${stats.wrong}</b> · 答对率 <b>${stats.rate}</b></span><span>累计已练 <b>${totalPracticed}</b> / ${counts.total || quiz.count || 0}</span></div>
      </div>`;

    if (st.loading && !item) {
      return head + `<div class="card pr-loading">正在加载 ${esc(SUBJECT_NAME[st.subject] || st.subject)} 题库…</div></section>`;
    }
    if (!item) {
      const msg = st.filter ? '当前筛选下没有题目，换一个筛选看看。' : '这个来源暂时没有可显示的题目。';
      return head + `<div class="card pr-loading">${msg}<div class="sub" style="margin-top:8px">快捷键：1–4 / A–D 选选项，Enter 提交或下一题，← → 切题；按 ? 查看全部快捷键。</div></div></section>`;
    }
    const kindLabel = item.kind === 'fill' ? '填空题' : kindLabelOf(item);
    const metaBits = [kindLabel];
    if (item.score) metaBits.push(item.score);
    if (item.knowledge) metaBits.push(item.knowledge);
    const meta = metaBits.map(function (x) { return `<span class="pr-tag">${esc(x)}</span>`; }).join('');
    const passage = item.passage ? `<details class="pr-passage" open><summary>阅读材料</summary><div class="pr-rich">${elText(ctx, item.passage)}</div></details>` : '';
    const status = statusOf(st, item);
    const side = `<aside class="pr-side">
      <div class="pr-side-card" data-px-id="practice-info" data-px-name="本题信息">
        <div class="pr-side-title">本题信息</div>
        ${metaRow(ctx, '来源', item.sourceTitle || '')}
        ${metaRow(ctx, '出处', item.sourceRef || '')}
        ${metaRow(ctx, '题号', item.qNo ? '第 ' + item.qNo + ' 题' + (item.block ? '（' + item.block + '）' : '') : (item.n ? '第 ' + item.n + ' 题' : ''))}
        ${metaRow(ctx, '题型', item.type || kindLabel)}
        ${item.score ? metaRow(ctx, '分值', item.score) : ''}
        ${item.page ? metaRow(ctx, '页码', item.page) : ''}
        ${item.knowledge && item.kind !== 'example' && item.kind !== 'exercise' ? metaRow(ctx, '考点', item.knowledge) : ''}
        ${item.methodName ? metaRow(ctx, '方法', item.methodName) : ''}
        ${status ? `<div class="pr-meta-row"><span>状态</span><b>${esc(status === 'right' ? '已答对' : status === 'wrong' ? '待巩固' : '已练')}</b></div>` : ''}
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
        <p class="pr-note">${hasGuide ? '导引例题为 OCR 转录，公式或图形以原页/原书为准。' : item.kind === 'exercise' ? '教材原题为 OCR 摘录，可能缺少公式或图形，答案以课本为准。' : '高考真题含原卷答案与解析，选择题可提交判定。'}</p>
      </div>
    </aside>`;
    const q = `<main class="pr-main reading" data-reading="practice:${esc(st.subject || '')}:${esc(item.id || item.n || '')}">
      <div class="card pr-question pr-q-${esc(item.kind || 'subjective')}">
        <div class="pr-q-head"><div class="pr-q-meta">${meta}</div><div class="pr-q-num">第 ${item.n} 题</div></div>
        ${passage}
        ${item.kind === 'fill' ? fillStemHtml(ctx, st, item) : `<div class="pr-stem pr-rich" data-pr-stem>${elText(ctx, item.stem)}</div>`}
        ${answerHtml(st, ctx, item)}
      </div>
    </main>`;
    return head + `<div class="pr-layout">${q}${side}</div></section>`;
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
    } catch (e) { /* 公式渲染失败时保留原文，不阻断练习 */ }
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
        paint(root, ctx);
        return;
      }
      if (act === 'submit') {
        const cur = current(st);
        if (!cur) return;
        const ok = normAnswer(st.selected.join('')) === normAnswer(cur.item.answer);
        st.phase = ok ? 'right' : 'wrong';
        markDone(st, cur.item, ok ? 'right' : 'wrong');
        paint(root, ctx);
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
        paint(root, ctx);
        return;
      }
      if (act === 'reveal') {
        const key = t.getAttribute('data-key');
        st.revealed[key] = !st.revealed[key];
        paint(root, ctx);
        return;
      }
      if (act === 'mark') {
        const cur = current(st);
        if (cur) markDone(st, cur.item, t.getAttribute('data-status') || 'viewed');
        paint(root, ctx);
        return;
      }
      if (act === 'self') {
        const cur = current(st);
        if (cur) markDone(st, cur.item, t.getAttribute('data-ok') === '1' ? 'right' : 'wrong');
        paint(root, ctx);
        return;
      }
      if (act === 'note') {
        const cur = current(st);
        const qn = window.WB && window.WB.quickNotes;
        if (!cur || !qn || !qn.add) return;
        const item = cur.item || {};
        const title = item.title || item.id || ('第 ' + (st.idx + 1) + ' 题');
        qn.add('错题｜' + (SUBJECT_NAME[st.subject] || st.subject) + '｜' + title + '｜错因：', st.subject || 'ALL', 'wrong', []);
        if (typeof toast === 'function') toast('已记到速记，去总览可补录');
        return;
      }
      if (act === 'reset') {
        st.phase = 'idle';
        st.selected = [];
        st.fillInputs = [];
        st.fillResult = null;
        st.revealed = {};
        paint(root, ctx);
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
        st.idx += act === 'next' ? 1 : -1;
        st.selected = [];
        st.phase = 'idle';
        st.revealed = {};
        st.fillInputs = [];
        st.fillResult = null;
        saveLast(st);
        paint(root, ctx);
        root.querySelector('.pr-page') && root.querySelector('.pr-page').scrollIntoView({ block: 'start', behavior: motionBehavior() });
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
    if (st.index) {
      st.loading = false;
      paint(root, ctx);
      renderMath(root);
    }
    loadCurrent(root, ctx);
  }

  function unmount(root) {
    if (!root) return;
    if (root._pr) root._pr.loadSeq = (root._pr.loadSeq || 0) + 1;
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