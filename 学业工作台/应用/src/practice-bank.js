


(function (WB) {
  'use strict';

  const KATEX = { loaded: false, pending: false, queue: [] };
  const scriptLoads = new Map();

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

  function fillStemHtml(ctx, st, item, locked) {
    const esc = ctx.helpers.esc, blanks = fillBlankCount(item), vals = st.fillInputs || [];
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

  function ensureLearningIndex(doc, subjectCode) {
    const win = doc.defaultView || globalThis;
    win.WB_LEARNING_SHARDS = win.WB_LEARNING_SHARDS || {};
    if (win.WB_LEARNING_SHARDS[subjectCode]) return Promise.resolve(win.WB_LEARNING_SHARDS[subjectCode]);
    const meta = win.WB_LEARNING_INDEX && win.WB_LEARNING_INDEX.subjects && win.WB_LEARNING_INDEX.subjects[subjectCode];
    if (!meta || !meta.file) return Promise.resolve(null);
    return loadScript(doc, meta.file).then(function () {
      const shard = win.WB_LEARNING_SHARDS[subjectCode] || null;
      if (!shard) {
        const bad = doc.querySelector('script[data-pr-src="' + meta.file + '"]');
        if (bad) bad.remove();
        scriptLoads.delete(meta.file);
        throw new Error('学习关系索引分片未注册：' + subjectCode);
      }
      return shard;
    });
  }

  function inferSource(id) {
    const s = String(id || '');
    if (s.indexOf('TEXTBOOK-B-') === 0) return 'textbook-b';
    if (s.indexOf('TEXTBOOK-') === 0) return 'textbook';
    if (s.indexOf('GUIDE-') === 0) return 'guide';
    if (s.indexOf('GK2026-') === 0) return 'gk2026-hb';
    if (s.indexOf('GK2025-') === 0) return 'gk2025-hb';
    return '';
  }

  function inferSubject(id, fallback) {
    const m = String(id || '').match(/-([A-Z]{2})-/);
    return m ? m[1] : (fallback || 'SX');
  }

  function resolveItems(doc, entries) {
    const win = doc.defaultView || globalThis;
    if (!entries || !entries.length) return Promise.resolve([]);
    return ensureIndex(doc).then(function () {
      const groups = new Map();
      entries.forEach(function (e) {
        const source = e.source || inferSource(e.id);
        const subject = e.subject || inferSubject(e.id, 'SX');
        const key = source + '|' + subject;
        if (!groups.has(key)) groups.set(key, { source: source, subject: subject });
      });
      return Promise.all([...groups.values()].map(function (g) {
        return ensureBank(doc, g.source, g.subject).catch(function () { return null; });
      })).then(function () {
        const itemMap = new Map();
        for (const key of groups.keys()) {
          const bank = win.WB_QUIZ_BANKS && win.WB_QUIZ_BANKS[key];
          const items = (bank && (bank.items || bank)) || [];
          items.forEach(function (it) { if (it && it.id) itemMap.set(it.id, it); });
        }
        return entries.map(function (e) {
          const raw = itemMap.get(e.id);
          if (!raw) return null;
          const copy = Object.assign({}, raw);
          copy._rel = e._rel || e;
          if (e._err) copy._err = e._err;
          return copy;
        }).filter(Boolean);
      });
    });
  }

  function isActiveQuestion(q) {
    return !!(q && q.status === 'active' && !(Array.isArray(q.statusDefects) && q.statusDefects.length) && !q.statusQuarantineRef);
  }

  function findQuestionRel(win, qid) {
    const shards = win.WB_LEARNING_SHARDS || {};
    for (const code of Object.keys(shards)) {
      const hit = ((shards[code] && shards[code].questions) || []).find(function (q) { return q.id === qid; });
      if (hit) return hit;
    }
    return null;
  }

  function loadCustom(root, ctx, api) {
    const st = api.stateFor(root, ctx);
    const win = st.doc.defaultView || globalThis;
    const seq = (st.customSeq = (st.customSeq || 0) + 1);
    function alive() { return root.dataset.wbModule === 'practice' && root._pr === st && st.customSeq === seq; }
    st.customLoading = true; st.custom = null; st.customError = ''; st.loading = false;
    api.resetQuestion(st); st.idx = 0;
    api.paint(root, ctx);
    ensureIndex(st.doc).then(function (index) {
      if (!alive()) return;
      st.index = index;
      api.paint(root, ctx);
    }).catch(function () {  });
    const meta = st.customMeta || {};
    if (st.mode === 'review') {
      const LS = win.WB && win.WB.LS;
      const wantedIds = Array.isArray(meta.ids) ? meta.ids.slice() : [];
      const isPaper = !!meta.paper || wantedIds.length > 0;
      meta.ids = [];
      let queue = LS && LS.query && LS.query.errorQueue ? (LS.query.errorQueue(meta.subject ? { subject: meta.subject } : {}) || []) : [];
      if (wantedIds.length) {
        const byId = {};
        queue.forEach(function (x) { byId[x.questionId] = x; });
        queue = wantedIds.map(function (id) { return byId[id] || { questionId: id, subjectCode: meta.subject || '', source: '', tag: '', _paperNew: true }; });
      } else if (Number(meta.limit) > 0) {
        queue = queue.slice(0, Number(meta.limit));
      }
      st.customMeta = Object.assign({}, meta, { secId: '', title: meta.title || (isPaper ? '备考回炉卷' : '错题回炉'), typeId: '', types: [], ids: [], paper: isPaper, limit: 0 });
      st.paperSettled = null;
      if (!queue.length) {
        st.custom = []; st.customLoading = false; api.paint(root, ctx); return;
      }
      const entries = queue.map(function (x) {
        const rel = findQuestionRel(win, x.questionId) || {};
        return {
          id: x.questionId, source: x.source || rel.source || inferSource(x.questionId),
          subject: x.subjectCode || rel.subject || inferSubject(x.questionId, st.subject),
          secId: x.secId || rel.secId || '', typeId: x.typeId || rel.typeId || '', level: x.level || rel.level || '', reason: '',
          _err: x
        };
      }).map(function (e) { return Object.assign({}, e, { _rel: e }); });
      resolveItems(st.doc, entries).then(function (items) {
        if (!alive()) return;
        st.custom = items; st.customLoading = false;
        if (!items.length) st.customError = '回炉队列里的题目分片暂时找不到，可能题库已更新，请重新作答生成队列。';
        api.paint(root, ctx);
      }).catch(function (err) {
        if (!alive()) return;
        st.customLoading = false; st.custom = []; st.customError = (err && err.message) || '加载回炉题目失败'; api.paint(root, ctx);
      });
      return;
    }
    if (st.mode !== 'follow') { st.customLoading = false; api.paint(root, ctx); return; }
    const LS = win.WB && win.WB.LS;
    const block = LS && LS.query && LS.query.current ? LS.query.current() : null;
    const refs = (block && block.targetRefs) || {};
    const activeSec = refs.secId || '';
    const subject = activeSec ? String(activeSec).slice(0, 2) : (meta.subject || refs.subject || st.subject || 'SX');
    st.subject = subject;
    const secId = meta.secId || activeSec || '';
    const typeId = meta.typeId || '';
    ensureLearningIndex(st.doc, subject).then(function (shard) {
      if (!alive()) return null;
      if (!shard) {
        st.customLoading = false; st.custom = []; st.customMeta = { secId: secId, subject: subject, title: '', typeId: '', types: [], missing: true };
        st.customError = '这个学科的学习关系索引还没有接入；可以先用自由选题或真题浏览。';
        api.paint(root, ctx); return null;
      }
      const ids = Object.keys(shard.sections || {});
      if (secId && !(shard.sections && shard.sections[secId])) {
        st.customLoading = false; st.custom = []; st.customError = '';
        st.customMeta = { secId: secId, subject: subject, title: '', typeId: '', types: [], missing: true };
        api.paint(root, ctx); return null;
      }
      const pickSec = secId || ids[0] || '';
      if (!pickSec) {
        st.customLoading = false; st.custom = []; st.customMeta = { secId: '', subject: subject, title: '', typeId: '', types: [], missing: true };
        api.paint(root, ctx); return null;
      }
      const def = shard.sections[pickSec];
      const activeQ = (shard.questions || []).filter(function (q) { return q.secId === pickSec && isActiveQuestion(q); });
      const typeStats = (def.types || []).map(function (t) {
        const n = activeQ.filter(function (q) { return q.typeId === t.id; }).length;
        return Object.assign({}, t, { count: n, canPractice: n > 0 });
      });
      const typeMissing = !!(typeId && !typeStats.some(function (t) { return t.id === typeId; }));
      const activeType = typeId && !typeMissing ? typeId : '';
      st.customMeta = { secId: pickSec, subject: subject, title: def.title || pickSec, typeId: activeType || (typeMissing ? typeId : ''), typeMissing: typeMissing, types: typeStats, totalActive: activeQ.length, defaulted: !activeSec && !meta.secId };
      const typeOrder = (def.types || []).map(function (t) { return t.id; });
      const srcRank = { textbook: 0, 'textbook-b': 1, guide: 2, 'gk2026-hb': 3, 'gk2025-hb': 4 };
      const entries = typeMissing ? [] : activeQ.filter(function (q) { return !activeType || q.typeId === activeType; });
      entries.sort(function (a, b) {
        const ta = typeOrder.indexOf(a.typeId), tb = typeOrder.indexOf(b.typeId);
        if (ta !== tb) return ta - tb;
        const sa = srcRank[a.source] == null ? 9 : srcRank[a.source], sb = srcRank[b.source] == null ? 9 : srcRank[b.source];
        if (sa !== sb) return sa - sb;
        return String(a.id).localeCompare(String(b.id));
      });
      return resolveItems(st.doc, entries).then(function (items) {
        if (!alive()) return;
        st.custom = items; st.customLoading = false;
        if (!items.length && entries.length) st.customError = '关系索引里有题目映射，但题库分片暂未找到对应题目。';
        api.paint(root, ctx);
      });
    }).catch(function (err) {
      if (!alive()) return;
      st.customLoading = false; st.custom = []; st.customError = '学习关系索引加载失败（' + ((err && err.message) || '网络或分片错误') + '）。检查网络后点“重新加载”，或先去自由选题。'; api.paint(root, ctx);
    });
  }

  function reviewHead(st, meta, count, progressHtml) {
    const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
    const items = st.custom || [];
    const pending = meta.paper ? items : items.filter(function (it) { return (st.store && st.store.done && st.store.done[it.id]) !== 'right'; });
    const needCount = meta.paper ? items.length : pending.length;
    const tagCounts = {};
    pending.forEach(function (it) {
      const tag = it._err && it._err.tag;
      if (tag) tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
    const tagLine = Object.keys(tagCounts).length ? `<span class="pr-hint">错因分布：${Object.keys(tagCounts).map(function (k) { return esc(k) + ' ' + tagCounts[k]; }).join(' · ')}</span>` : '';
    const title = meta.title || (meta.paper ? '备考回炉卷' : '错题回炉');
    const settled = st.paperSettled;
    const settleHtml = meta.paper ? (settled ? `<span class="pill teal">已结算：对 ${settled.right} · 错 ${settled.wrong} · 未做 ${settled.unseen} · 还需回炉 ${settled.need}</span>` : '<button type="button" class="btn small" data-pr-act="paper-settle">结算本卷</button>') : '';
    const refreshHtml = (!meta.paper && count !== needCount) ? `<button type="button" class="btn small" data-pr-act="review-refresh">移出已对题 · 刷新队列（剩 ${needCount} 题）</button>` : '';
    return `<div class="pr-follow-head card">
        <div class="pr-follow-top"><div><span class="kicker">${meta.paper ? '备考回炉卷' : '错题回炉'}</span><b>${esc(title)} · ${needCount} 题待巩固</b><span class="pr-hint">最新一次答对即移出队列；做错就标错因。</span>${tagLine}</div><div class="pr-paper-act">${settleHtml}${refreshHtml}</div>${progressHtml}</div>
      </div>`;
  }

  function settlePaper(st) {
    const items = st.custom || [];
    const counts = { right: 0, wrong: 0, unseen: 0 };
    items.forEach(function (it) {
      const d = (st.store && st.store.done && st.store.done[it.id]) || '';
      if (d === 'right') counts.right += 1;
      else if (d === 'wrong') counts.wrong += 1;
      else counts.unseen += 1;
    });
    const win = st.doc.defaultView || globalThis;
    const LS = win.WB && win.WB.LS;
    const total = items.length;
    const answered = counts.right + counts.wrong;
    const need = total - counts.right;
    const summary = { total: total, right: counts.right, wrong: counts.wrong, unseen: counts.unseen, need: need, answered: answered, at: Date.now() };
    if (LS && LS.events && LS.events.append) {
      try {
        LS.events.append({
          kind: 'note', refs: { source: 'exam-paper', subject: st.subject || '' },
          value: { subject: '', text: '回炉卷结算：已做 ' + answered + '/' + total + '，答对 ' + counts.right + '，答错 ' + counts.wrong + '，还需回炉 ' + need, kind: 'exam_paper', total: total, right: counts.right, wrong: counts.wrong, unseen: counts.unseen }
        });
      } catch (e) {  }
    }
    st.paperSettled = summary;
    return summary;
  }

  function readStore(doc, key) {
    try {
      const raw = (doc.defaultView && doc.defaultView.localStorage || {}).getItem(key);
      const v = raw ? JSON.parse(raw) : {};
      return { done: v.done && typeof v.done === 'object' ? v.done : {}, last: v.last || null };
    } catch (e) {
      return { done: {}, last: null };
    }
  }

  function writeStore(doc, key, store) {
    try {
      const ls = doc.defaultView && doc.defaultView.localStorage;
      if (ls) ls.setItem(key, JSON.stringify(store));
    } catch (e) {  }
  }

  function normAnswer(s) {
    return String(s || '').toUpperCase().split('').filter(function (c) { return /[A-G]/.test(c); }).sort().join('');
  }

  function sourceCards(st, ctx, examOnly) {
    const esc = ctx.helpers.esc;
    const sources = ((st.index && st.index.sources) || []).filter(function (s) { return !examOnly || s.kind === 'exam'; });
    return sources.map(function (s) {
      const active = s.id === st.source;
      const kind = s.kind === 'exam' ? '真题' : s.kind === 'example' ? '方法例题' : '教材原题';
      return `<button class="pr-source${active ? ' is-on' : ''}" data-pr-act="source" data-source="${esc(s.id)}" aria-pressed="${active}">
        <span class="pr-source-top"><b>${esc(s.title)}</b><span class="pr-tag">${kind}</span></span>
        <span class="pr-source-meta">${esc(s.count)} 题 · ${esc(s.note || '')}</span>
      </button>`;
    }).join('');
  }

  function sourceSummary(st, ctx) {
    const esc = ctx.helpers.esc;
    const sources = (st.index && st.index.sources) || [];
    if (!sources.length) return '';
    return `<div class="pr-source-summary" aria-label="题库来源">${sources.map(function (s) {
      const kind = s.kind === 'exam' ? '高考真题' : s.kind === 'example' ? '方法例题' : '教材原题';
      return `<span class="pr-source-summary-item"><b>${esc(s.title)}</b> · ${kind} ${esc(s.count)} 题</span>`;
    }).join('')}</div>`;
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

  function figureWarning(item) {
    if (!item) return false;
    if (item.image || item.img || item.figure || item.figureId || item.figures || item.images || item.assets || item.svg) return false;
    const text = [item.stem, item.passage].concat((item.options || []).map(function (o) { return o && o.text; })).join(' ');
    return !!text && /如图|图示|图中|据图|见图|下图|上图|示意图|截面图|曲线图|图象如图/.test(text);
  }

  WB.practiceBank = {
    elText: elText,
    fillBlankCount: fillBlankCount,
    isSelfFill: isSelfFill,
    normFill: normFill,
    fillAcceptTexts: fillAcceptTexts,
    fillCorrect: fillCorrect,
    fillStemHtml: fillStemHtml,
    interleaveExam: interleaveExam,
    kindLabelOf: kindLabelOf,
    ensureKatex: ensureKatex,
    ensureIndex: ensureIndex,
    ensureBank: ensureBank,
    ensureLearningIndex: ensureLearningIndex,
    isActiveQuestion: isActiveQuestion,
    inferSource: inferSource,
    inferSubject: inferSubject,
    resolveItems: resolveItems,
    findQuestionRel: findQuestionRel,
    loadCustom: loadCustom, reviewHead: reviewHead, settlePaper: settlePaper,
    readStore: readStore,
    writeStore: writeStore,
    normAnswer: normAnswer,
    sourceCards: sourceCards,
    sourceSummary: sourceSummary,
    methodOptions: methodOptions,
    metaRow: metaRow,
    figureWarning: figureWarning
  };
})(window.WB = window.WB || {});