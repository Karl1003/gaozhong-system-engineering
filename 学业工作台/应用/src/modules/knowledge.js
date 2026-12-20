(function (WB) {
  'use strict';

  const manifest = {
    id: 'knowledge',
    title: '解行相应',
    route: '#knowledge',
    kind: 'view',
    styleSlot: 'K1',
    data: ['knowledge'],
    version: '1.0.0'
  };

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    bindKnResize(root);
  }

  function unmount(root) {
    root.ownerDocument.body.classList.remove('kn-resizing');
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  function bindKnResize(root) {
    const doc = root.ownerDocument;
    const tri = root.querySelector('.kn-tri');
    const handle = root.querySelector('#knResizer');
    if (!tri || !handle) return;
    const key = 'sz-prefs-kn-nav-w-v1';
    const browse = root.querySelector('.kn-browse');
    const fold = root.querySelector('.kn-fold');
    if (browse && fold) {
      try {
        if (localStorage.getItem('sz-prefs-kn-browse-fold-v1') === '1') {
          browse.classList.add('is-nav-folded');
          tri.classList.add('is-nav-folded');
          fold.textContent = '›';
          fold.setAttribute('aria-expanded', 'false');
          fold.title = '展开目录';
        }
      } catch (error) {}
    }
    const clamp = (w) => Math.min(760, Math.max(320, Math.round(w)));
    const save = (w) => { try { localStorage.setItem(key, String(w)); } catch (error) {} };
    const apply = (w) => tri.style.setProperty('--kn-nav-w', clamp(w) + 'px');
    try {
      const saved = Number(localStorage.getItem(key));
      if (saved) apply(saved);
    } catch (error) {}
    let startX = 0;
    let startW = 0;
    let dragging = false;
    handle.addEventListener('pointerdown', (event) => {
      dragging = true;
      startX = event.clientX;
      startW = (tri.querySelector('.kn-browse') || tri).getBoundingClientRect().width;
      handle.setPointerCapture(event.pointerId);
      doc.body.classList.add('kn-resizing');
      event.preventDefault();
    });
    handle.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      apply(startW + event.clientX - startX);
    });
    const stop = () => {
      if (!dragging) return;
      dragging = false;
      doc.body.classList.remove('kn-resizing');
      const w = (tri.querySelector('.kn-browse') || tri).getBoundingClientRect().width;
      apply(w);
      save(clamp(w));
    };
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
    handle.addEventListener('dblclick', () => {
      tri.style.removeProperty('--kn-nav-w');
      try { localStorage.removeItem(key); } catch (error) {}
    });
    handle.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const current = (tri.querySelector('.kn-browse') || tri).getBoundingClientRect().width;
      apply(current + (event.key === 'ArrowRight' ? 20 : -20));
      save(clamp(current + (event.key === 'ArrowRight' ? 20 : -20)));
      event.preventDefault();
    });
  }

  function knNorm(s){ return String(s || '').replace(/\s+/g, '').replace(/^第[一二三四五六七八九十百\d]+[节章单元]/, '').replace(/^[\d.]+/, '').replace(/[（）()【】「」·—\-]/g, ''); }

  function knClean(t){
    return String(t || '').replace(/^第[一二三四五六七八九十百\d]+[章节单元]\s*/, '').replace(/^\d+(?:\.\d+)*\s*/, '').trim() || String(t || '');
  }

  function knReciteFor(subj, sec){
    if (!subj || !['YW','YY'].includes(subj.code) || typeof tplsOf !== 'function') return null;
    const list = tplsOf(subj.code).filter(t => t.kind === '背诵');
    if (!list.length) return null;
    const bare = s => knNorm(s).replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '');
    const key = bare((sec && sec.title) || '');
    if (!key) return null;
    if (subj.code === 'YW') {
      return list.find(t => {
        const k = bare(t.title || '');
        return k && (k === key || key.includes(k) || k.includes(key));
      }) || null;
    }
    const low = String((sec && sec.title) || '').toLowerCase();
    if (/writing|写作/.test(low)) return list.find(t => /应用文|开头/.test(t.title || '')) || list[0];
    if (/vocabulary|词汇/.test(low)) return list.find(t => /衔接|句型/.test(t.title || '')) || list[0];
    if (/structures|语法/.test(low)) return list.find(t => /句型|衔接/.test(t.title || '')) || list[0];
    if (/speaking|listening|听说/.test(low)) return list.find(t => /收尾|号召/.test(t.title || '')) || list[0];
    return null;
  }

  function knMethodItems(d, ctx, code){
    const pack = (d.subjectMethods || []).find(p => p.code === code);
    if (pack) return pack.items || [];
    if (code === 'LJ') return (ctx.data.methods || []).map(m => ({
      id: m.id, name: m.title, oneLine: m.when || '', useIn: [], steps: m.steps || [], failure: m.failure || '',
      sourcePage: m.kind === 'logic' ? '逻辑方法' : '思维方式'
    }));
    return [];
  }

  function knMethodTerms(m){
    const stop = new Set(['方法', '分析', '问题', '应用', '判断', '计算', '推断', '规律', '原理', '物质', '关系', '作用', '变化', '实验', '进行', '以及', '根据', '通过', '什么', '怎么', '一个', '可以', '这一', '这种', '用来', '用于']);
    const map = new Map();
    const add = (k, w) => { if (k.length >= 2 && !stop.has(k) && !map.has(k)) map.set(k, w); };
    const name = String(m.name || '').replace(/的/g, '').replace(/(方法|法)$/g, '');
    name.split(/[、，,与和及或\/]/).forEach(seg => {
      if (seg.length >= 2) add(seg, 10);
      for (let n = 2; n <= Math.min(4, seg.length); n++) {
        for (let i = 0; i + n <= seg.length; i++) add(seg.slice(i, i + n), n >= 3 ? 4 : 2);
      }
    });
    [m.oneLine || '', ...(m.useIn || [])].join(' ').split(/[、，,。；;：:（）()\s与和及或的\/]/).forEach(seg => {
      const w = seg.trim();
      if (w.length >= 2 && !stop.has(w)) add(w, 3);
      for (let n = 2; n <= Math.min(4, w.length); n++) {
        for (let i = 0; i + n <= w.length; i++) add(w.slice(i, i + n), 1);
      }
    });
    return map;
  }

  function knState(){
    const map = window.WB_MAP || { subjects: [] };
    const subs = map.subjects || [];
    const st = window.__knState || {};
    const subj = subs.find(s => s.code === st.code) || subs[0] || null;
    if (!subj) return null;
    const ci = st.code === subj.code && st.ci != null ? Number(st.ci) : 0;
    const chap = subj.chapters[ci] || subj.chapters[0];
    const si = st.code === subj.code && Number(st.ci) === ci && st.si != null ? Number(st.si) : 0;
    const sec = chap.sections[si] || chap.sections[0];
    return { subs, subj, ci, chap, si, sec };
  }

  function knBriefCards(subj, sec){
    const brief = window.WB_CARD_BRIEF || {};
    const book = window.__CARD_BOOK__ || {};
    const out = [];
    const want = knNorm(sec.title).slice(0, 6);
    Object.keys(brief).forEach(id => {
      const b = brief[id];
      if (b.secId) {
        if (b.secId === sec.id) out.push({ id, brief: b });
        return;
      }
      const meta = book[id];
      if (!meta || meta.code !== subj.code) return;
      const t = knNorm(meta.sec || '');
      if (want && t && (t.includes(want) || want.includes(t.slice(0, 6)))) out.push({ id, brief: b });
    });
    return out.slice(0, 3);
  }

  function knResources(subj, sec){
    const all = window.WB_RESOURCES || {};
    const out = [];
    Object.keys(all).forEach(k => { const r = all[k]; if (r && r.sectionId === sec.id) out.push(r); });
    if (!out.length) {
      const want = knNorm(sec.title).slice(0, 6);
      Object.keys(all).forEach(k => {
        const r = all[k];
        if (!r || !r.title) return;
        const t = knNorm(String(r.title).split('（')[0]);
        if (want && (t === want || t.includes(want) || want.includes(t.slice(0, 4)))) out.push(r);
      });
    }
    return out.sort((a, b) => (b.depth === '深链' ? 1 : 0) - (a.depth === '深链' ? 1 : 0)).slice(0, 3);
  }

  function knRelatedCards(d, subj, sec){
    const cards = (d.cards || []).filter(c => c.subject === subj.name);
    const keywords = [sec.title.replace(/^\d+(\.\d+)*\s*/, ''), ...(sec.nodes || []).map(n => n.k)]
      .map(x => String(x || '').replace(/^\d+(\.\d+)*\s*/, '').trim())
      .filter(x => x.length >= 2);
    const scored = [];
    cards.forEach(c => {
      const title = String(c.title || '').trim();
      if (!title || title.length < 3) return;
      let score = 0;
      keywords.forEach(k => {
        if (title === k) score = Math.max(score, 10 + k.length);
        else if (title.includes(k)) score = Math.max(score, 6 + k.length);
        else if (title.length >= 4 && k.includes(title)) score = Math.max(score, 4 + title.length);
      });
      if (score) scored.push({ card: c, score });
    });
    return scored
      .sort((a, b) => b.score - a.score || String(a.card.title).length - String(b.card.title).length)
      .slice(0, 6)
      .map(x => x.card);
  }

  function knNodeCard(d, subj, label){
    const key = String(label || '').replace(/^\d+(\.\d+)*\s*/, '').replace(/量词/g, '').trim();
    if (!key) return null;
    const pool = (d.cards || []).filter(c => c.subject === subj.name && String(c.title || '').trim().length >= 3);
    const hit = pool.find(c => String(c.title).trim() === key)
      || pool.find(c => String(c.title).replace(/量词/g, '').trim() === key)
      || pool.find(c => String(c.title).includes(key) || key.includes(String(c.title)));
    return hit || null;
  }

  function knSectionMethods(d, ctx, subj, sec){
    const items = knMethodItems(d, ctx, subj.code);
    if (!items.length) return [];
    const text = [sec.title, (sec.nodes || []).map(n => n.k).join(' '), (sec.errors || []).join(' '), (sec.up || []).join(' '), (sec.down || []).join(' ')].join(' ');
    return items.map(m => {
      let s = 0;
      knMethodTerms(m).forEach((w, k) => { if (text.includes(k)) s += w; });
      return { m, s };
    }).sort((a, b) => b.s - a.s).slice(0, 4).map(x => x.m);
  }

  function knPane(ctx, d){
    const e = ctx.helpers.esc;
    const s = knState();
    if (!s) return '<div class="card"><p>逻辑地图数据还没生成：跑 <code>node scripts/build-map.mjs</code>。</p></div>';
    const { subs, subj, ci, chap, si, sec } = s;
    const order = (ctx.data.knowledge.subjectOrder || []);
    const orderedSubs = [...subs].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    const head = `<div class="kn-browse-head"><span class="kicker">学科 · 章 · 节</span><button class="kn-fold" data-action="toggle-kn-browse" aria-expanded="true" title="收起或展开目录">‹</button></div>`;
    const boardMap = new Map((d.boards || []).map(b => [b.id, b]));

    const subjBtns = orderedSubs.map(x => {
      const st = ctx.helpers.subjectStats(x.name);
      return `<div class="kn-subj ${x.code === subj.code ? 'on' : ''}">
        <button class="kn-subj-main" data-action="open-kn-sec" data-code="${e(x.code)}" data-ci="0" data-si="0">
          <b>${e(x.name)}</b><em>${st.boards}板 · ${st.cards}卡</em>
        </button>
        <button class="kn-subj-go" data-action="open-subject" data-subject="${e(x.code)}" title="进入${e(x.name)}学科页">→</button>
      </div>`;
    }).join('');
    const chapHtml = subj.chapters.map((c, k) => `<details class="kn-ch ${k === ci ? 'on' : ''}"${k === ci ? ' open' : ''}>
      <summary class="kn-ch-head">${e(c.title)}<em>${c.sections.length} 节</em></summary>
      <div class="kn-secs">${c.sections.map((x, j) => `<button class="kn-sec ${k === ci && j === si ? 'on' : ''}" data-action="open-kn-sec" data-code="${e(subj.code)}" data-ci="${k}" data-si="${j}">${e(x.title)}</button>`).join('')}</div>
    </details>`).join('');

    const secTitle = sec.title;
    const briefs = knBriefCards(subj, sec);
    const res = knResources(subj, sec);
    const related = knRelatedCards(d, subj, sec);
    const relatedBoards = [...new Set(related.map(c => c.bid).filter(Boolean))].slice(0, 3);
    const boardLinksHtml = relatedBoards.length
      ? `<div class="kn-board-links"><span class="kicker">从这一节进板块</span>${relatedBoards.map(id => {
        const b = boardMap.get(id);
        const n = related.filter(c => c.bid === id).length;
        return `<button class="kn-board-link" data-action="open-board-page" data-id="${e(id)}"><b>${e((b && b.title) || id)}</b><em>${n} 张相关卡 →</em></button>`;
      }).join('')}</div>`
      : '';
    const relatedHtml = related.length
      ? `<div class="kn-related"><div class="kicker">本节相关卡</div><div class="kn-card-grid">${related.map(c => `<button class="kn-card" data-action="open-card-page" data-id="${e(c.id)}"><b>${e(c.title)}</b><small>${e(c.kind === 'OK' ? '知识卡' : (c.kind || '知识卡'))} · ${e(c.board || '')}</small><em>打开这张卡 →</em></button>`).join('')}</div></div>`
      : '';
    const secKey = knNorm(secTitle);
    const nodeItems = sec.nodes
      .map(n => String(n.k || '').trim())
      .filter(label => label && knNorm(label) !== secKey)
      .slice(0, 8)
      .map(label => ({ label, card: (knNodeCard(d, subj, label) || {}).id || '' }));
    const nodes = sec.nodes.slice(0, 3).map(n => n.k).join('、') || '这一节的结构节点还没抽出来';
    const line1 = `这一节讲：${nodes}。`;
    const line2 = `来路：${sec.up[0] ? sec.up[0].slice(0, 40).replace(/^\d+(?:\.\d+)*\s*/, '') : '（本节没写上游）'}；去向：${sec.down[0] ? sec.down[0].slice(0, 40).replace(/^\d+(?:\.\d+)*\s*/, '') : '（本节没写下游）'}。`;
    const line3 = `易错：${sec.errors[0] ? sec.errors[0].slice(0, 48) : '（本节没记易错）'}`;
    const judge = `合上地图能说出这一节 ${sec.nodes.length} 个节点谁先谁后，并各举一例，算学会。`;
    const figIds = [];
    briefs.forEach(b => [].concat(b.brief.figure || []).forEach(id => { if (id && !figIds.includes(id) && window.WB_FIGURES && window.WB_FIGURES[id]) figIds.push(id); }));
    Object.keys(window.WB_FIGURES || {}).forEach(id => {
      const f = window.WB_FIGURES[id];
      if (f && f.secId === sec.id && !figIds.includes(id)) figIds.push(id);
    });
    const figSubjCount = Object.keys(window.WB_FIGURES || {}).filter(id => (window.WB_FIGURES[id] || {}).subject === subj.code).length;
    const mapHtml = typeof mapSectionMindSvg === 'function'
      ? `<div class="kn-map" data-kn-map><div class="kn-map-head"><span class="kicker">本节思维导图</span><span class="footnote" data-ex>核心知识 · 易错考法 · 前后衔接</span></div>${mapSectionMindSvg(sec, { compact: true, nodes: nodeItems, width: 640, rootW: 124 })}</div>`
      : (typeof mapGraph === 'function'
        ? `<div class="kn-map" data-kn-map><div class="kn-map-head"><span class="kicker">本节结构图</span></div>${mapGraph(secTitle, nodeItems, { code: subj.code, compact: true })}</div>`
        : '');
    const figHtml = figIds.length
      ? `<details class="kn-figs-more"><summary>本节配图 · ${figIds.length} 张（按需展开）</summary><div class="kn-figs">${figIds.slice(0, 2).map(id => figureBlock(id, secTitle)).join('')}</div></details>`
      : '';
    const figLibHtml = `<div class="kn-figlib"><a class="pill" href="#figures/${e(subj.code)}">${e(subj.name)}配图库（${figSubjCount} 张）→</a>${figIds.length ? `<span class="footnote" data-ex>本节 ${figIds.length} 张收在下面，默认不展开</span>` : '<span class="footnote" data-ex>这一节暂无专属配图；要看图去本科配图库。</span>'}</div>`;
    const resHtml = res.length
      ? res.map(r => `<a class="kn-res" href="${e(r.url)}" target="_blank" rel="noopener"><b>${e(r.platform)}</b><span>${e(r.duration || '')}${r.startEnd ? ' · ' + e(r.startEnd) : ''}</span><em>${e(r.usage || '外链')}</em></a>`).join('')
      : '<p class="footnote" data-ex>这一节还没有挂外部讲解；资源地图只收打开过的链接。</p>';
    const secMethods = knSectionMethods(d, ctx, subj, sec);
    const secMethodsHtml = secMethods.length
      ? `<div class="kn-method-inline"><div class="kicker">这一节能直接用的方法</div><div class="kn-method-tips">${secMethods.map((m, i) => `<details class="kn-method-tip"${i === 0 ? ' open' : ''}>
          <summary><b>${e(m.name)}</b><span>${e(m.oneLine || '')}</span></summary>
          <div class="kn-method-tip-body">
            ${(m.useIn || []).length ? `<div class="kicker">什么时候用</div><ul>${m.useIn.map(u => `<li>${e(u)}</li>`).join('')}</ul>` : ''}
            ${(m.steps || []).length ? `<div class="kicker">照做步骤</div><ol class="kn-msteps">${m.steps.map(s => `<li>${e(s)}</li>`).join('')}</ol>` : ''}
            ${m.failure ? `<p class="footnote">避坑：${e(m.failure)}</p>` : ''}
            <button class="btn ghost small" data-action="open-kn-method" data-code="${e(subj.code)}" data-id="${e(m.id)}">方法 →</button>
          </div>
        </details>`).join('')}</div></div>`
      : '';
    const reciteHit = knReciteFor(subj, sec);
    const firstBoard = relatedBoards[0] || '';
    const studyActs = [
      reciteHit ? `<button class="btn small" data-action="open-recite" data-title="${encodeURIComponent(reciteHit.title)}">背《${e(reciteHit.title)}》</button>` : '',
      `<a class="btn ${reciteHit ? 'ghost' : ''} small" href="#subject/${e(subj.code)}/exam">查本节考法</a>`,
      firstBoard ? `<button class="btn ghost small" data-action="open-board-page" data-id="${e(firstBoard)}">板块卡</button>` : '',
      `<a class="btn ghost small" href="#subject/${e(subj.code)}/textbook">看教材原文</a>`
    ].filter(Boolean).join('');
    const studyHint = reciteHit
      ? '先读原文，再把这篇必背背下来，再对照考试栏查考法；卡住的地方记进总览「学习速记」。'
      : '先看结构图，再打开本节卡，对照考试栏查考法与答题格式；卡住的地方记进总览「学习速记」。';
    const studyHtml = `<div class="kn-study">
        <div class="kicker">这一节怎么学</div>
        <span class="kn-study-hint" data-ex>${e(studyHint)}</span>
        <div class="kn-study-acts">${studyActs}</div>
      </div>`;
    const briefHtml = briefs.length
      ? `<div class="kn-briefs">${briefs.map(b => `<a class="kn-brief" href="#card/${e(b.id)}"><b>${e(b.brief.judge)}</b><span>${e(b.brief.lines.join(' / '))}</span></a>`).join('')}</div>`
      : '';

    return `<div class="kn-tri">
      <div class="kn-browse">
        ${head}
        <nav class="kn-subjects">${subjBtns}</nav>
        <div class="kn-chapters">${chapHtml}</div>
      </div>
      <div class="kn-resizer" id="knResizer" role="separator" aria-orientation="vertical" tabindex="0" title="拖动调整左栏宽度，双击复位"></div>
      <div class="kn-node">
        <div class="kn-node-head"><span class="pill teal">${e(subj.name)}</span><span class="pill kn-chap-pill" title="${e(chap.title)}">${e(chap.title)}</span><b>${e(secTitle)}</b><a class="pill" href="#map/${e(subj.code)}/${Number(ci) + 1}/${Number(si) + 1}">逻辑地图 →</a></div>
        ${studyHtml}
        ${mapHtml}
        <div class="kn-judge"><b>学会判据</b>${e(judge)}</div>
        ${secMethodsHtml}
        <div class="kn-topics" data-kn-topics hidden></div>
        ${boardLinksHtml}
        ${relatedHtml}
        ${figHtml}
        <div class="kn-ext"><div class="kicker">外部讲解</div>${resHtml}</div>
        ${figLibHtml}
        ${briefHtml}
      </div>
    </div>`;
  }

  function ownershipHtml(d, ctx) {
    const e = ctx.helpers.esc;
    const order = (d.subjectOrder || []).slice(1);
    const boards = d.boards || [];
    const rows = order.map(s => {
      const own = boards.filter(b => b.subject === s);
      const cards = own.reduce((n, b) => n + (b.count || 0), 0);
      const code = ctx.helpers.subjectCode ? ctx.helpers.subjectCode(s) : '';
      return `<div class="own-row">
        <div class="own-line"><span class="own-lv">区</span><span class="own-fixed">解行相应</span><span class="own-sep">›</span><span class="own-lv">学科</span><button class="own-chip" data-action="open-subject" data-subject="${e(code)}">${e(s)}</button><span class="own-count">${own.length} 板块 · ${cards} 卡</span></div>
        <div class="own-boards">${own.length ? own.map(b => `<button class="own-chip sm" data-action="open-board-page" data-id="${e(b.id)}">${e(b.title)}<i>${b.count || 0}</i></button>`).join('') : '<span class="own-empty">暂无板块</span>'}</div>
      </div>`;
    }).join('');
    return `
    <details class="card own-map">
      <summary class="own-head"><span class="pill blue">归属 · 四层</span><span class="pill">工作台 › 区 › 学科 › 板块 › 卡与图</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <p class="footnote" data-ex style="margin:8px 0 12px">从上往下看：一个总装面，管三个区；解行相应这个区里是学科，学科里是板块，板块下是卡、配图与资源。从下往上走：任一课程页顶部的面包屑都能逐级退回这里。这里只管归属，不重复正文。</p>
      <div class="own-list">
        <div class="own-row own-root"><div class="own-line"><span class="own-lv">面板</span><b>守中致通 · 学业工作台</b><span class="own-count">3 区 · ${order.length} 学科 · ${boards.length} 板块</span></div></div>
        ${rows}
      </div>
    </details>`;
  }

  function render(ctx) {
    const d = (ctx && ctx.data && ctx.data.knowledge) || {};
    const e = ctx.helpers.esc;
    const subjectOrder = d.subjectOrder || [];
    const subject = d.subject || '全部';
    const rank = Object.fromEntries(subjectOrder.map((s, i) => [s, i]));
    const boards = [...(d.boards || [])]
      .filter(b => subject === '全部' || b.subject === subject)
      .sort((a, b) => (rank[a.subject] ?? 99) - (rank[b.subject] ?? 99) || String(a.id).localeCompare(String(b.id)));
    const boardCount = (d.boards || []).length;
    const lm = d.logicCounts || {};

    return `
  <section class="page knowledge-page">
    <div class="page-tools">
      <button type="button" class="btn ghost small" data-action="open-recite" data-code="YW">语文必背</button>
      <button type="button" class="btn ghost small" data-action="open-recite" data-code="YY">英语必背</button>
      <a class="btn ghost small" href="#topic">专题总览 →</a>
      <a class="btn ghost small" href="#figures">配图库 →</a>
      <button type="button" class="btn ghost small" data-nav="practice">真实题库 →</button>
    </div>
    ${knPane(ctx, d)}
    <div class="logic-merge">
      <div class="logic-entry">
        <div class="logic-entry-text">
          <span class="kicker">逻辑与思维</span>
          <b>不是第七门考试科目，是每科都要用的工具</b>
          <small>${lm.panels || 0} 板块 · ${lm.families || 0} 方法族 · ${lm.methodCards || 0} 张方法卡</small>
        </div>
        <button class="btn ghost small" data-action="open-subject" data-subject="LJ">进入学科 →</button>
      </div>
      <details class="logic-fold">
        <summary><span class="tri-fold-ico" aria-hidden="true">▸</span><b>逻辑与思维 · 四级速览</b><span class="tri-fold-hint">展开</span></summary>
        ${ctx.helpers.logicFourLevelHtml('knowledge')}
      </details>
    </div>
    ${ownershipHtml(d, ctx)}
    <details class="kb-all-boards">
      <summary>全部知识板块（${boardCount} 个 · 跨科索引，默认收起）</summary>
      <div class="card">
        <div class="subject-tabs">
          ${subjectOrder.map(s => `<button class="${subject === s ? 'on' : ''}" data-action="filter-subject" data-subject="${e(s)}">${e(s)}</button>`).join('')}
        </div>
        <div class="grid g4" style="margin-top:13px">${boards.map(b => ctx.helpers.boardCard(b)).join('')}</div>
      </div>
    </details>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});

