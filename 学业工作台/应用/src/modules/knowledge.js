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

  function knMethodLinks(d, subj, m, allSubjects){
    const terms = knMethodTerms(m);
    const score = text => {
      let s = 0;
      terms.forEach((w, k) => { if (String(text || '').includes(k)) s += w; });
      return s;
    };
    const pool = (d.cards || []).filter(c => allSubjects || c.subject === subj.name);
    const hits = pool.map(c => ({ c, s: score(c.title) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
    const cards = hits.map(x => x.c);
    const boardCount = new Map();
    cards.forEach(c => { if (c.bid) boardCount.set(c.bid, (boardCount.get(c.bid) || 0) + 1); });
    const boards = [...boardCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => (d.boards || []).find(b => b.id === id)).filter(Boolean);
    return { boards, cards };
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
    const want = knNorm(sec.title).slice(0, 6);
    const hits = [];
    Object.keys(all).forEach(k => {
      const r = all[k];
      if (!r || !r.title) return;
      const t = knNorm(String(r.title).split('（')[0]);
      if (want && (t === want || t.includes(want) || want.includes(t.slice(0, 4)))) hits.push(r);
    });
    return hits.slice(0, 2);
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
    const mode = window.__knLine === 'method' ? 'method' : 'book';
    const order = (ctx.data.knowledge.subjectOrder || []);
    const orderedSubs = [...subs].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    const head = `<div class="kn-browse-head"><span class="kicker">${mode === 'method' ? '学科 · 思想方法' : '学科 · 章 · 节'}</span><button class="kn-fold" data-action="toggle-kn-browse" aria-expanded="true" title="收起或展开目录">‹</button></div>
      <div class="kn-line-tabs"><button class="kn-line ${mode === 'book' ? 'on' : ''}" data-action="switch-kn-line" data-line="book">课本线</button><button class="kn-line ${mode === 'method' ? 'on' : ''}" data-action="switch-kn-line" data-line="method">思想方法线</button></div>`;
    const boardMap = new Map((d.boards || []).map(b => [b.id, b]));

    if (mode === 'method') {
      const valid = new Set(orderedSubs.map(x => x.code));
      const activeCode = (window.__knMethodCode === 'LJ' || valid.has(window.__knMethodCode)) ? window.__knMethodCode : subj.code;
      const items = knMethodItems(d, ctx, activeCode);
      const active = items.find(x => x.id === window.__knMethodId) || items[0] || null;
      const chips = orderedSubs.map(x => `<button class="kn-msub ${x.code === activeCode ? 'on' : ''}" data-action="open-kn-method" data-code="${e(x.code)}" data-id=""><b>${e(x.name)}</b><em>${knMethodItems(d, ctx, x.code).length}</em></button>`).join('')
        + `<button class="kn-msub ${activeCode === 'LJ' ? 'on' : ''}" data-action="open-kn-method" data-code="LJ" data-id=""><b>逻辑与思维</b><em>${(ctx.data.methods || []).length}</em></button>`;
      const list = items.map(m => `<button class="kn-method-item ${active && m.id === active.id ? 'on' : ''}" data-action="open-kn-method" data-code="${e(activeCode)}" data-id="${e(m.id)}"><b>${e(m.name)}</b><span>${e(m.oneLine || '')}</span></button>`).join('');
      const methodSubj = subs.find(x => x.code === activeCode) || { name: '逻辑与思维', code: 'LJ' };
      let detail = '<div class="kn-node"><div class="kn-empty">这一科的思想方法还没入库，换一科或回课本线。</div></div>';
      if (active) {
        const links = knMethodLinks(d, methodSubj, active, activeCode === 'LJ');
        const useHtml = (active.useIn || []).length ? `<div class="kn-method-block"><div class="kicker">考场上怎么用</div><ul class="kn-use-list">${active.useIn.map(u => `<li>${e(u)}</li>`).join('')}</ul></div>` : '';
        const stepsHtml = (active.steps || []).length ? `<div class="kn-method-block"><div class="kicker">步骤</div><ol class="kn-msteps">${active.steps.map(x => `<li>${e(x)}</li>`).join('')}</ol></div>` : '';
        const boardHtml = links.boards.length ? `<div class="kn-board-links"><span class="kicker">相关板块</span>${links.boards.map(b => `<button class="kn-board-link" data-action="open-board-page" data-id="${e(b.id)}"><b>${e(b.title)}</b><em>${b.count || 0} 卡 →</em></button>`).join('')}</div>` : '';
        const cardHtml = links.cards.length ? `<div class="kn-related"><div class="kicker">相关卡</div><div class="kn-card-grid">${links.cards.map(c => `<button class="kn-card" data-action="open-card-page" data-id="${e(c.id)}"><b>${e(c.title)}</b><small>${e(c.subject || '')}${c.board ? ' · ' + e(c.board) : ''}</small><em>打开这张卡 →</em></button>`).join('')}</div></div>` : '';
        detail = `<div class="kn-node kn-method-detail">
          <div class="kn-node-head"><span class="pill teal">思想方法</span><span class="pill">${e(methodSubj.name)}</span><b>${e(active.name)}</b>${active.sourcePage ? `<span class="footnote">${e(active.sourcePage)}</span>` : ''}</div>
          <p class="kn-method-line">${e(active.oneLine || '')}</p>
          ${useHtml}
          ${stepsHtml}
          ${active.failure ? `<p class="footnote">避坑：${e(active.failure)}</p>` : ''}
          ${boardHtml}
          ${cardHtml}
          <div class="kn-method-foot"><button class="btn ghost small" data-action="switch-kn-line" data-line="book">回课本线 →</button><button class="btn ghost small" data-nav="methods">方法总表 →</button></div>
        </div>`;
      }
      return `<div class="kn-tri is-method">
      <div class="kn-browse">
        ${head}
        <div class="kn-method-subjs">${chips}</div>
        <div class="kn-methods">${list || '<p class="footnote">暂无条目</p>'}</div>
      </div>
      <div class="kn-resizer" id="knResizer" role="separator" aria-orientation="vertical" tabindex="0" title="拖动调整左栏宽度，双击复位"></div>
      <div class="kn-node">${detail}</div>
    </div>`;
    }

    const subjBtns = orderedSubs.map(x => {
      const st = ctx.helpers.subjectStats(x.name);
      return `<div class="kn-subj ${x.code === subj.code ? 'on' : ''}">
        <button class="kn-subj-main" data-action="open-kn-sec" data-code="${e(x.code)}" data-ci="0" data-si="0">
          <b>${e(x.name)}</b><em>${st.boards}板 · ${st.cards}卡 · ${st.questions}题</em>
        </button>
        <button class="kn-subj-go" data-action="open-subject" data-subject="${e(x.code)}" title="进入${e(x.name)}学科页">→</button>
      </div>`;
    }).join('');
    const chapHtml = subj.chapters.map((c, k) => `<details class="kn-ch ${k === ci ? 'on' : ''}"${k === ci ? ' open' : ''}>
      <summary class="kn-ch-head">${e(knClean(c.title))}<em>${c.sections.length}</em></summary>
      <div class="kn-secs">${c.sections.map((x, j) => `<button class="kn-sec ${k === ci && j === si ? 'on' : ''}" data-action="open-kn-sec" data-code="${e(subj.code)}" data-ci="${k}" data-si="${j}">${e(knClean(x.title))}</button>`).join('')}</div>
    </details>`).join('');

    const secTitle = knClean(sec.title);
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
    const secKey = secTitle;
    const nodeItems = sec.nodes
      .map(n => String(n.k || '').trim())
      .filter(label => label && knClean(label) !== secKey)
      .slice(0, 8)
      .map(label => ({ label, card: (knNodeCard(d, subj, label) || {}).id || '' }));
    const nodes = sec.nodes.slice(0, 3).map(n => n.k).join('、') || '这一节的结构节点还没抽出来';
    const line1 = `这一节讲：${nodes}。`;
    const line2 = `来路：${sec.up[0] ? sec.up[0].slice(0, 40).replace(/^\d+(?:\.\d+)*\s*/, '') : '（本节没写上游）'}；去向：${sec.down[0] ? sec.down[0].slice(0, 40).replace(/^\d+(?:\.\d+)*\s*/, '') : '（本节没写下游）'}。`;
    const line3 = `易错：${sec.errors[0] ? sec.errors[0].slice(0, 48) : '（本节没记易错）'}`;
    const judge = `合上地图能说出这一节 ${sec.nodes.length} 个节点谁先谁后，并各举一例，算学会。`;
    const figId = briefs.length ? [].concat(briefs[0].brief.figure)[0] : '';
    const figHtml = figId && window.WB_FIGURES && window.WB_FIGURES[figId] && typeof figureBlock === 'function'
      ? figureBlock(figId, secTitle)
      : (typeof mapGraph === 'function' ? mapGraph(secTitle, nodeItems, { code: subj.code, compact: true }) : '');
    const resHtml = res.length
      ? res.map(r => `<a class="kn-res" href="${e(r.url)}" target="_blank" rel="noopener"><b>${e(r.platform)}</b><span>${e(r.duration || '')}${r.startEnd ? ' · ' + e(r.startEnd) : ''}</span><em>${e(r.usage || '外链')}</em></a>`).join('')
      : '<p class="footnote">这一节还没有挂外部讲解；资源地图只收打开过的链接。</p>';
    const secMethods = knSectionMethods(d, ctx, subj, sec);
    const secMethodsHtml = secMethods.length
      ? `<div class="kn-board-links kn-method-links"><span class="kicker">这一节能用的思想方法</span>${secMethods.map(m => `<button class="kn-board-link" data-action="open-kn-method" data-code="${e(subj.code)}" data-id="${e(m.id)}"><b>${e(m.name)}</b><em>去方法线看 →</em></button>`).join('')}</div>`
      : '';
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
        <div class="kn-node-head"><span class="pill teal">${e(subj.name)}</span><b>${e(secTitle)}</b><a class="pill" href="#map/${e(subj.code)}/${ci}/${si}">这一节的图 →</a></div>
        <div class="kn-fig">${figHtml}</div>
        <ul class="kn-lines"><li>${e(line1)}</li><li>${e(line2)}</li><li>${e(line3)}</li></ul>
        <div class="kn-judge"><b>判据</b>${e(judge)}</div>
        ${secMethodsHtml}
        ${boardLinksHtml}
        ${relatedHtml}
        <div class="kn-ext"><div class="kicker">外部讲解</div>${resHtml}</div>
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
      <summary class="own-head"><span class="pill blue">归属 · 四层</span><span class="pill">工作台 › 区 › 学科 › 板块 › 卡与题</span><span class="fold-hint" aria-hidden="true"></span></summary>
      <p class="footnote" style="margin:8px 0 12px">从上往下看：一个总装面，管三个区；解行相应这个区里是学科，学科里是板块，板块里才是卡与题。从下往上走：任一课程页顶部的面包屑都能逐级退回这里。这里只管归属，不重复正文。</p>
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
    const counts = d.counts || {};
    const subjectCount = Math.max(0, subjectOrder.length - 1);
    const boardCount = (d.boards || []).length;
    const visibleCards = counts.cards ?? 0;
    const quizCount = counts.quiz ?? 0;
    const lm = d.logicCounts || {};

    return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">知识库</div><h1>解行相应</h1><div class="sub">两条线读同一套知识：课本线按学科—章—节，思想方法线按方法—用法—相关板块与卡。</div></div>
      <div class="actions"><span class="pill blue">${subjectCount} 学科</span><span class="pill teal">${boardCount} 板块</span><span class="pill amber">${visibleCards.toLocaleString('zh-CN')} 可见卡</span><span class="pill violet">${quizCount} 题</span></div>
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
      ${ctx.helpers.logicFourLevelHtml('knowledge')}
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
    <div class="card" style="border-color:var(--teal-line)">
      <div class="top"><span class="pill teal">练习分工</span><span class="pill">判分归守中致通 · 六科归解行相应</span></div>
      <p class="footnote" style="margin:8px 0 0">知识页负责数据与知识呈现：六科、两套分类、卡、术语、题库。${quizCount} 道题的判分、错题本、进度回写由「练习」视图负责；本科视图由六科归口，不再作为一级目录。</p>
    </div>
  </section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});

