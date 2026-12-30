(function (WB) {
  'use strict';

  const manifest = {
    id: 'knowledge',
    title: '解行相应',
    route: '#knowledge',
    kind: 'view',
    styleSlot: 'K1',
    data: ['knowledge'],
    version: '2.0.0'
  };

  function knMapHtml(items, e, title) {
    if (!items.length) return '';
    const W = 720, padX = 14, padTop = 10, rowGap = 54, boxH = 40, gap = 16;
    const cols = Math.min(4, items.length);
    const rows = Math.ceil(items.length / cols);
    const boxW = Math.floor((W - padX * 2 - gap * (cols - 1)) / cols);
    const H = padTop * 2 + (rows - 1) * rowGap + boxH;
    const pos = items.map((_, i) => ({
      x: padX + (i % cols) * (boxW + gap),
      y: padTop + Math.floor(i / cols) * rowGap
    }));
    let edges = '';
    for (let i = 0; i < pos.length - 1; i++) {
      const a = pos[i], b = pos[i + 1];
      const ay = a.y + boxH / 2, by = b.y + boxH / 2;
      if (a.y === b.y) {
        edges += `<line class="km-edge" x1="${a.x + boxW}" y1="${ay}" x2="${b.x - 10}" y2="${by}"/><path class="km-arrow" d="M${b.x - 12} ${by - 4} L${b.x - 4} ${by} L${b.x - 12} ${by + 4} Z"/>`;
      } else {
        const mx = W - 7;
        edges += `<path class="km-edge" d="M${a.x + boxW} ${ay} H${mx} V${by} H${b.x - 10}"/><path class="km-arrow" d="M${b.x - 12} ${by - 4} L${b.x - 4} ${by} L${b.x - 12} ${by + 4} Z"/>`;
      }
    }
    const boxes = items.map((it, i) => {
      const p = pos[i];
      const label = it.label.length > 9 ? it.label.slice(0, 9) + '…' : it.label;
      return `<g><title>${e(it.label)}</title><rect class="km-box${it.cardId ? ' has-card' : ''}" x="${p.x}" y="${p.y}" width="${boxW}" height="${boxH}"/><text class="km-label" x="${p.x + 10}" y="${p.y + 24}">${e(label)}</text></g>`;
    }).join('');
    return `<details class="knx-card knx-map-fold">
      <summary><span class="kicker">结构图</span><b>本节 ${items.length} 个节点怎么连起来</b><i>展开</i></summary>
      <div class="knx-map" data-kn-map>
        <svg class="knx-map-svg map-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(title)} 本节结构图">${edges}${boxes}</svg>
      </div>
    </details>`;
  }

  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
  }

  function unmount(root) {
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }

  function knNorm(s) {
    return String(s || '').replace(/\s+/g, '').replace(/^第[一二三四五六七八九十百\d]+[节章单元]/, '').replace(/^[\d.]+/, '').replace(/[（）()【】「」·—\-]/g, '');
  }

  function knClean(t) {
    return String(t || '').replace(/^第[一二三四五六七八九十百\d]+[章节单元]\s*/, '').replace(/^\d+(?:\.\d+)*\s*/, '').trim() || String(t || '');
  }

  function knReciteFor(subj, sec) {
    if (!subj || !['YW', 'YY'].includes(subj.code) || typeof tplsOf !== 'function') return null;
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

  function knMethodItems(d, ctx, code) {
    const pack = (d.subjectMethods || []).find(p => p.code === code);
    if (pack) return pack.items || [];
    if (code === 'LJ') return (ctx.data.methods || []).map(m => ({
      id: m.id, name: m.title, oneLine: m.when || '', useIn: [], steps: m.steps || [], failure: m.failure || '',
      sourcePage: m.kind === 'logic' ? '逻辑方法' : '思维方式'
    }));
    return [];
  }

  function knMethodTerms(m) {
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

  function knState() {
    const map = window.WB_MAP || { subjects: [] };
    const subs = map.subjects || [];
    const st = window.__knState || {};
    const LS = WB.learningState || null;
    const last = LS ? LS.lastSubject() : 'SX';
    const subj = subs.find(s => s.code === st.code) || subs.find(s => s.code === last) || subs[0] || null;
    if (!subj) return null;
    const saved = LS ? LS.getPos(subj.code) : { ci: 0, si: 0 };
    const ci = st.code === subj.code && st.ci != null ? Number(st.ci) : saved.ci;
    const safeCi = Math.max(0, Math.min(subj.chapters.length - 1, ci));
    const chap = subj.chapters[safeCi] || subj.chapters[0];
    const si = st.code === subj.code && Number(st.ci) === safeCi && st.si != null ? Number(st.si) : (safeCi === saved.ci ? saved.si : 0);
    const safeSi = Math.max(0, Math.min(Math.max(0, (chap.sections || []).length - 1), si));
    const sec = chap.sections[safeSi] || chap.sections[0];
    return { subs, subj, ci: safeCi, chap, si: safeSi, sec };
  }
  function knLangLanding(ctx, s) {
    const e = ctx.helpers.esc;
    const { subs, subj } = s;
    const order = (ctx.data.knowledge.subjectOrder || []);
    const orderedSubs = [...subs].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    const LS = WB.learningState || null;
    const saved = LS ? LS.getPos(subj.code) : { ci: 0, si: 0 };
    const desc = LS ? LS.describePos(subj.code) : null;
    const langName = subj.code === 'YW' ? '语文' : '英语';
    const writeName = subj.code === 'YW' ? '作文模板' : '应用文与续写';
    const posText = desc ? (desc.chapterTitle + (desc.sectionTitle ? ' · ' + desc.sectionTitle : '')) : '未定位';
    const RO = WB.ReadingOnly || null;
    const roList = RO ? RO.list().filter(x => x.code === subj.code) : [];
    const subjBtns = orderedSubs.map(x => {
      const st = ctx.helpers.subjectStats(x.name);
      const isLang = x.code === 'YW' || x.code === 'YY';
      const xp = LS ? LS.getPos(x.code) : { ci: 0, si: 0 };
      return isLang
        ? `<button type="button" class="knx-sub ${x.code === subj.code ? 'on' : ''}" data-action="open-subject" data-subject="${e(x.code)}" title="${e(x.name)} · 必背与模板优先">${e(x.name)}</button>`
        : `<button type="button" class="knx-sub ${x.code === subj.code ? 'on' : ''}" data-action="open-kn-sec" data-code="${e(x.code)}" data-ci="${xp.ci}" data-si="${xp.si}" title="${e(x.name)} · ${st.boards} 板块 · ${st.cards} 张卡">${e(x.name)}</button>`;
    }).join('');
    const pickIdx = subj.chapters.map((_, i) => i).filter(i => i === saved.ci || i === saved.ci + 1);
    if (saved.ci > 0 && pickIdx.length < 2) pickIdx.unshift(saved.ci - 1);
    const unitsHtml = pickIdx.map(i => {
      const ch = subj.chapters[i];
      const secs = (ch.sections || []).map((sec, j) => `<button type="button" class="kn-lang-sec ${i === saved.ci && j === saved.si ? 'on' : ''}" data-action="open-kn-sec" data-code="${e(subj.code)}" data-ci="${i}" data-si="${j}">${e(sec.title || ('第 ' + (j + 1) + ' 节'))} ${RO ? RO.badge(sec.id) : ''}</button>`).join('');
      return `<div class="kn-lang-unit"><div class="kn-lang-unit-head"><b>${e(ch.title || ('第 ' + (i + 1) + ' 单元'))}</b><span class="pill">${(ch.sections || []).length} 节</span>${i === saved.ci ? '<em class="sd-cur">在学</em>' : ''}</div><div class="kn-lang-secs">${secs}</div></div>`;
    }).join('');
    return `<div class="knx-page">
      <div class="page-tools knx-top">
        <div class="knx-subs" role="tablist" aria-label="选择学科">${subjBtns}</div>
        <div class="knx-qlinks">
          <button type="button" class="btn ghost small" data-action="open-recite" data-code="YW">语文必背</button>
          <button type="button" class="btn ghost small" data-action="open-recite" data-code="YY">英语必背</button>
          <a class="btn ghost small" href="#topic">专题总览</a>
          <a class="btn ghost small" href="#labkit">模型联动</a>
          <button type="button" class="btn ghost small" data-nav="practice">真实题库</button>
        </div>
      </div>
      <header class="knx-hero">
        <div class="knx-hero-top">
          <div class="knx-id"><span class="pill teal">${langName}</span><span class="knx-chap">必背优先</span></div>
        </div>
        <div class="knx-title-row"><h1>先背，再套模板</h1><span class="knx-pos">当前在学：${e(posText)}</span></div>
        <p class="knx-lead">${langName}打开解行相应时先展示必背篇目与模板；背完再按当前单元进节，把原文、注释、句式和写法带到题里。${roList.length ? '带「仅阅读」的节只有节点说明，读节点即可，暂无挂节题。' : ''}</p>
      </header>
      <div class="knx-grid">
        <main class="knx-main">
          <section class="knx-card knx-core">
            <div class="knx-card-head"><span class="kicker">优先入口</span><h2>必背与模板</h2></div>
            <div class="kn-lang-acts">
              <button type="button" class="btn small" data-action="open-recite" data-code="${e(subj.code)}">打开${langName}必背 →</button>
              <a class="btn ghost small" href="#/subject/${e(subj.code)}/write">${writeName} →</a>
              <a class="btn ghost small" href="#/subject/${e(subj.code)}/read">阅读题型模板 →</a>
              <a class="btn ghost small" href="#/subject/${e(subj.code)}/answer">答题模板 →</a>
            </div>
            <p class="knx-hint">当前进度：${e(posText)}。下面直接进在学单元；要改进度，可在学情页上传课堂转写或打开本科目录选节。</p>
          </section>
          <section class="knx-card">
            <div class="knx-card-head"><span class="kicker">当前单元</span><h2>从在学的这一节继续</h2></div>
            <div class="kn-lang-units">${unitsHtml || '<p class="knx-empty">这部教材的章节目录尚未接入。</p>'}</div>
          </section>
          ${roList.length ? `<section class="knx-card kn-ro-all">
            <div class="knx-card-head"><span class="kicker">仅阅读</span><h2>仅阅读 ${roList.length} 节</h2><span class="knx-hint">${e(RO.NOTE)} · 点开读节点说明</span></div>
            <div class="kn-lang-secs">${roList.map(x => `<button type="button" class="kn-lang-sec" data-action="open-kn-sec" data-code="${e(x.code)}" data-ci="${x.ci}" data-si="${x.si}">${e(x.title)} ${RO.badge(x.id)}</button>`).join('')}</div>
          </section>` : ''}
        </main>
        <aside class="knx-side">
          <section class="knx-card knx-do">
            <div class="knx-side-head"><span class="kicker">马上做</span><span class="knx-do-meta">${langName} · ${e(posText)}</span></div>
            <button type="button" class="btn small" data-action="open-recite" data-code="${e(subj.code)}">先过一遍必背</button>
            <p class="knx-hint">背完再打开模板，把当前单元的写法套进一道题。</p>
          </section>
        </aside>
      </div>
    </div>`;
  }

  function knBriefCards(subj, sec) {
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
    return out.slice(0, 2);
  }

  function knResources(subj, sec) {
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

  function knRelatedCards(d, subj, sec) {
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

  function knNodeCard(d, subj, label) {
    const key = String(label || '').replace(/^\d+(\.\d+)*\s*/, '').replace(/量词/g, '').trim();
    if (!key) return null;
    const pool = (d.cards || []).filter(c => c.subject === subj.name && String(c.title || '').trim().length >= 3);
    const hit = pool.find(c => String(c.title).trim() === key)
      || pool.find(c => String(c.title).replace(/量词/g, '').trim() === key)
      || pool.find(c => String(c.title).includes(key) || key.includes(String(c.title)));
    return hit || null;
  }

  function knSectionMethods(d, ctx, subj, sec) {
    const items = knMethodItems(d, ctx, subj.code);
    if (!items.length) return [];
    const text = [sec.title, (sec.nodes || []).map(n => n.k).join(' '), (sec.errors || []).join(' '), (sec.up || []).join(' '), (sec.down || []).join(' ')].join(' ');
    return items.map(m => {
      let s = 0;
      knMethodTerms(m).forEach((w, k) => { if (text.includes(k)) s += w; });
      return { m, s };
    }).sort((a, b) => b.s - a.s).slice(0, 4).map(x => x.m);
  }

  function knBoardsFor(d, subj, sec, related) {
    const boards = (d.boards || []).filter(b => b.subject === subj.name);
    const out = [];
    const add = (b) => { if (b && !out.some(x => x.id === b.id)) out.push(b); };
    boards.filter(b => (b.sections || []).some(x => (x && x.id || x) === sec.id)).forEach(add);
    related.forEach(c => { if (c.bid) add(boards.find(b => b.id === c.bid)); });
    if (!out.length) {
      const text = [sec.title, ...(sec.nodes || []).map(n => n.k)].join(' ');
      boards.map(b => {
        const title = String(b.title || '');
        let score = 0;
        title.split(/[、，,\/与和及]/).map(s => s.trim()).filter(s => s.length >= 2).forEach(tok => {
          if (text.includes(tok)) score += 4 + tok.length;
        });
        return { b, score };
      }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 2).forEach(x => add(x.b));
    }
    return out.slice(0, 4);
  }

  function knFlat(subj) {
    const flat = [];
    (subj.chapters || []).forEach((c, ci) => (c.sections || []).forEach((x, si) => flat.push({ ci, si, title: x.title })));
    return flat;
  }

  const SUBJ_HUB_META = {
    YW: { tone: 'amber', glyph: '文', tag: '课文 · 必背 · 作文', desc: '按单元看课文与知识卡，必背篇目、阅读模板、作文模板都在语文目录之下。' },
    SX: { tone: 'teal', glyph: '数', tag: '章节 · 专题 · 模型', desc: '按章—节推进，函数、几何与建模从学习台进入；专题、方法与模型联动随节调用。' },
    YY: { tone: 'blue', glyph: '英', tag: '必背 · 读写 · 模板', desc: '英语必背、应用文与续写、阅读模板都挂在英语目录下；先到目录看清层级，再选子目录。' },
    WL: { tone: 'violet', glyph: '物', tag: '力学 · 电磁 · 实验', desc: '按章—节学概念、规律与题型，实验卡、模型演示与真实题库在同一条学习线上。' },
    HX: { tone: 'teal', glyph: '化', tag: '反应 · 结构 · 实验', desc: '无机与有机按章推进，实验现象、方程式、计算与模型演示都在化学目录里按需打开。' },
    SW: { tone: 'amber', glyph: '生', tag: '细胞 · 遗传 · 生态', desc: '从分子与细胞到遗传、稳态与生态，概念图、实验卡和题型模板跟着章节走。' }
  };
  function knHubHtml(ctx) {
    const e = ctx.helpers.esc;
    const map = window.WB_MAP || { subjects: [] };
    const order = (ctx.data.knowledge.subjectOrder || []);
    const subs = (map.subjects || []).slice().sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    const LS = WB.learningState || null;
    const q = (WB.LS && WB.LS.query && typeof WB.LS.query.subjectState === 'function') ? WB.LS.query : null;
    const cards = subs.map(function (subj) {
      const meta = SUBJ_HUB_META[subj.code] || { tone: 'teal', glyph: String(subj.name || '学').slice(0, 1), tag: '学习目录', desc: '' };
      const st = ctx.helpers.subjectStats(subj.name);
      let pos = null;
      try { pos = LS ? LS.describePos(subj.code) : null; } catch (err) { pos = null; }
      let state = null;
      try { state = q ? q.subjectState(subj.code, {}) : null; } catch (err2) { state = null; }
      const stats = (state && state.stats) || {};
      const passed = Number(stats.passed) || 0;
      const total = Number(stats.nodeTotal) || 0;
      const pct = total ? Math.max(0, Math.min(100, Math.round(passed / total * 100))) : 0;
      const cur = (state && state.current) || null;
      const curText = cur ? String(cur.chapterTitle || '') + (cur.title ? ' · ' + cur.title : '') : (pos ? String(pos.chapterTitle || '') + (pos.sectionTitle ? ' · ' + pos.sectionTitle : '') : '尚未定位');
      return `<article class="card hub-subject-card tone-${e(meta.tone)}" data-hub-subject="${e(subj.code)}">
        <button type="button" class="hub-subject-main" data-action="open-subject" data-subject="${e(subj.code)}" aria-label="进入${e(subj.name)}目录">
          <span class="hub-subject-top"><span class="hub-glyph" aria-hidden="true">${e(meta.glyph)}</span><span class="hub-subject-id"><b>${e(subj.name)}</b><small>${e(meta.tag)}</small></span><span class="hub-go">进入目录 →</span></span>
          <span class="hub-subject-desc">${e(meta.desc)}</span>
          <span class="hub-subject-now"><em>在学</em> ${e(curText)}</span>
          <span class="hub-subject-foot"><span class="hub-bar"><i style="width:${pct}%"></i></span><span class="hub-pct">${total ? passed + '/' + total + ' 节点 · ' + pct + '%' : st.boards + ' 板块 · ' + st.cards + ' 卡'}</span></span>
        </button>
        <a class="hub-subject-new" href="#/subject/${e(subj.code)}" target="_blank" rel="noopener" title="在新窗口单独打开${e(subj.name)}目录">↗</a>
      </article>`;
    }).join('');
    const nodes = subs.map(function (s, i) {
      const x = 90 + i * 146;
      const st = ctx.helpers.subjectStats(s.name);
      return `<g class="hub-map-node"><circle cx="${x}" cy="118" r="34"></circle><text x="${x}" y="124" text-anchor="middle">${e(s.name)}</text><text x="${x}" y="176" text-anchor="middle" class="hub-map-sub">${e(st.boards)} 板块</text></g>`;
    }).join('');
    return `<section class="page knowledge-page kn-hub-page">
      <header class="hub-hero">
        <div class="hub-hero-copy"><span class="kicker">解行相应 · 六科学习地图</span><h1>先选学科，再进目录</h1><p>六个学科都在同一张学习地图里：点任意一科先到它的<b>学科目录</b>，必背、模板、专题、实验和模型都是目录下的子项，不再绕过目录直接跳进必背。</p></div>
        <div class="hub-hero-actions"><a class="btn ghost small" href="#labkit">实验与模型</a><a class="btn ghost small" href="#practice">真实题库</a><a class="btn ghost small" href="#progress">学情 · 周报</a></div>
      </header>
      <div class="card hub-map-card" data-kn-map>
        <div class="hub-map-head"><span class="kicker">六科结构图</span><h2>同一主线：学科 → 目录 → 节 → 学习台</h2><span class="footnote">点下方卡片进对应目录</span></div>
        <svg class="map-svg hub-svg-map" viewBox="0 0 900 210" role="img" aria-label="六科学习地图">
          <path class="hub-map-line" d="M 90 118 L 820 118"></path>
          ${nodes}
        </svg>
      </div>
      <div class="hub-subject-grid">${cards || '<div class="card"><h3>学科数据尚未生成</h3><p class="footnote">先运行 scripts/build-map.mjs 再回来。</p></div>'}</div>
      <div class="hub-bottom-grid">
        <section class="card hub-tools-card"><div class="section-title"><h2>全局工具</h2><p>跨学科常驻，进任何一科都能调用</p></div>
          <div class="hub-tool-links">
            <a href="#topic"><b>专题总览</b><span>跨章对象与方法链</span></a>
            <a href="#labkit"><b>实验与模型</b><span>3D 实验室与模型联动</span></a>
            <a href="#practice"><b>真实题库</b><span>按学科筛题与解析</span></a>
            <a href="#methods"><b>思维方法</b><span>想全、做对、写清</span></a>
            <a href="#periodic"><b>元素周期表</b><span>化学常用速查</span></a>
          </div>
        </section>
        <section class="card hub-path-card"><div class="section-title"><h2>怎么用这一页</h2><p>三步不迷路</p></div>
          <ol class="hub-path-list"><li><b>选学科</b><span>点上面六张卡片之一，进入该学科的目录首页。</span></li><li><b>选子目录</b><span>在目录里挑必背、模板、专题、实验或「继续学习」这一节。</span></li><li><b>进学习台</b><span>每次只做一件；结束回到「学情 · 周报」看证据与下一步。</span></li></ol>
          <div class="hub-key-hints"><span><kbd>Alt</kbd>+<kbd>1…6</kbd> 切学科</span><span><kbd>Alt</kbd>+<kbd>P</kbd> 学情</span><span><kbd>/</kbd> 搜索</span></div>
        </section>
      </div>
    </section>`;
  }

  function knPane(ctx, d) {
    const e = ctx.helpers.esc;
    const s = knState();
    if (!s) return '<div class="knx-card"><p>逻辑地图数据还没生成：跑 <code>node scripts/build-map.mjs</code>。</p></div>';
    const explicitKn = window.__knState && window.__knState.code === s.subj.code;
    if (!explicitKn) return knHubHtml(ctx);
    const { subs, subj, ci, chap, si, sec } = s;
    const RO = WB.ReadingOnly || null;
    const ro = RO ? RO.of(sec.id) : null;
    const order = (ctx.data.knowledge.subjectOrder || []);
    const orderedSubs = [...subs].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
    const secTitle = sec.title;
    const flat = knFlat(subj);
    const pos = flat.findIndex(x => x.ci === Number(ci) && x.si === Number(si));
    const prev = pos > 0 ? flat[pos - 1] : null;
    const next = pos >= 0 && pos < flat.length - 1 ? flat[pos + 1] : null;
    const boardMap = new Map((d.boards || []).map(b => [b.id, b]));
    const related = knRelatedCards(d, subj, sec);
    const boardList = knBoardsFor(d, subj, sec, related);
    const firstBoard = boardList[0] || null;
    const firstBoardCards = firstBoard ? (d.cards || []).filter(c => c.bid === firstBoard.id) : [];
    const secKey = knNorm(secTitle);
    const nodeItems = (sec.nodes || [])
      .map(n => {
        const rawK = String(n.k || '').trim();
        const rawV = String(n.v || '').trim();
        const placeholder = /^阶段\s*\d+$/.test(rawK);
        return { label: placeholder && rawV ? rawV : rawK, note: placeholder ? '' : rawV };
      })
      .filter(n => n.label && knNorm(n.label) !== secKey)
      .slice(0, 16)
      .map(n => {
        const card = knNodeCard(d, subj, n.label);
        return { label: n.label, note: n.note, cardId: card ? card.id : '', cardTitle: card ? card.title : '' };
      });
    const firstNodeCard = nodeItems.find(n => n.cardId);
    const firstCard = (firstNodeCard && (d.cards || []).find(c => c.id === firstNodeCard.cardId)) || related[0] || firstBoardCards[0] || null;
    const firstCardId = firstCard ? (firstCard.id || '') : '';
    const briefs = knBriefCards(subj, sec);
    const res = knResources(subj, sec);
    const secMethods = knSectionMethods(d, ctx, subj, sec);
    const reciteHit = knReciteFor(subj, sec);
    const nodeText = nodeItems.slice(0, 4).map(n => n.label).join('、');

    const LSx = WB.learningState || null;
    const subjBtns = orderedSubs.map(x => {
      const st = ctx.helpers.subjectStats(x.name);
      return `<button type="button" class="knx-sub ${x.code === subj.code ? 'on' : ''}" data-action="open-subject" data-subject="${e(x.code)}" title="进入${e(x.name)}目录 · ${st.boards} 板块 · ${st.cards} 张卡">${e(x.name)}</button>`;
    }).join('');

    const chapHtml = subj.chapters.map((c, k) => `<div class="knx-cat-ch ${k === Number(ci) ? 'on' : ''}">
      <div class="knx-cat-ch-head"><b>${e(c.title)}</b><span>${c.sections.length} 节</span></div>
      <div class="knx-cat-secs">${c.sections.map((x, j) => `<button type="button" class="knx-cat-sec ${k === Number(ci) && j === Number(si) ? 'on' : ''}" data-action="open-kn-sec" data-code="${e(subj.code)}" data-ci="${k}" data-si="${j}">${e(x.title)}</button>`).join('')}</div>
    </div>`).join('');

    const navBtns = [
      prev ? `<button type="button" class="btn ghost small" data-action="open-kn-sec" data-code="${e(subj.code)}" data-ci="${prev.ci}" data-si="${prev.si}" title="上一节：${e(prev.title)}">← 上一节</button>` : '<span class="knx-nav-ghost">已是第一节</span>',
      next ? `<button type="button" class="btn ghost small" data-action="open-kn-sec" data-code="${e(subj.code)}" data-ci="${next.ci}" data-si="${next.si}" title="下一节：${e(next.title)}">下一节 →</button>` : '<span class="knx-nav-ghost">已是最后一节</span>'
    ].join('');

    const nodesHtml = nodeItems.length
      ? nodeItems.map((n) => {
        const note = n.note ? `<small>${e(n.note)}</small>` : '';
        return n.cardId
          ? `<button type="button" class="knx-node has-card" data-action="open-card-page" data-id="${e(n.cardId)}" title="${e(n.cardTitle || n.label)}"><b>${e(n.label)}</b>${note}<em>打开卡 →</em></button>`
          : `<div class="knx-node"><b>${e(n.label)}</b>${note}</div>`;
      }).join('')
      : '<p class="knx-empty">这一节的结构节点还没抽出来。</p>';

    const errorsHtml = (sec.errors || []).length
      ? `<ol class="knx-list">${(sec.errors || []).map(x => `<li>${e(x)}</li>`).join('')}</ol>`
      : '<p class="knx-empty">本节暂未登记易错点。</p>';
    const linkCol = (label, list) => `<div class="knx-linkcol"><span class="kicker">${label}</span>${(list || []).length ? `<ul class="knx-list">${list.slice(0, 3).map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '<p class="knx-empty">本节没写。</p>'}</div>`;

    const methodsHtml = secMethods.length
      ? `<section class="knx-card knx-methods">
        <div class="knx-card-head"><span class="kicker">方法</span><h2>这一节能直接用的方法</h2></div>
        <div class="knx-method-list">${secMethods.map((m, i) => `<details class="knx-method"${i === 0 ? ' open' : ''}>
          <summary><b>${e(m.name)}</b><span>${e(m.oneLine || '')}</span><i>展开</i></summary>
          <div class="knx-method-body">
            ${(m.useIn || []).length ? `<div class="knx-method-sec"><span class="kicker">什么时候用</span><ul class="knx-list">${m.useIn.map(u => `<li>${e(u)}</li>`).join('')}</ul></div>` : ''}
            ${(m.steps || []).length ? `<div class="knx-method-sec"><span class="kicker">照做步骤</span><ol class="knx-list knx-steps">${m.steps.map(x => `<li>${e(x)}</li>`).join('')}</ol></div>` : ''}
            ${m.failure ? `<p class="knx-avoid"><b>避坑</b>${e(m.failure)}</p>` : ''}
            <button type="button" class="btn ghost small" data-action="open-kn-method" data-code="${e(subj.code)}" data-id="${e(m.id)}">方法详情 →</button>
          </div>
        </details>`).join('')}</div>
      </section>`
      : '';

    const relatedHtml = related.length
      ? `<section class="knx-card knx-related">
        <div class="knx-card-head"><span class="kicker">知识卡</span><h2>${ro ? '关键词相关卡（通用，非本节专属）' : '本节相关卡'}</h2><span class="knx-hint">${related.length} 张 · 点开看正文、考法与例题</span></div>
        <div class="knx-rel-grid">${related.map(c => `<button type="button" class="knx-rel" data-action="open-card-page" data-id="${e(c.id)}"><b>${e(c.title)}</b><span>${e(c.kind === 'OK' ? '知识卡' : (c.kind || '知识卡'))}${c.board ? ' · ' + e(c.board) : ''}</span><em>打开 →</em></button>`).join('')}</div>
      </section>`
      : '';

    const boardHtml = boardList.length
      ? `<section class="knx-card knx-board-links">
        <div class="knx-card-head"><span class="kicker">板块归属</span><h2>从这一节进板块</h2></div>
        <div class="knx-board-grid">${boardList.map(b => {
          const n = (d.cards || []).filter(c => c.bid === b.id).length;
          const bTitle = (boardMap.get(b.id) || b).title || b.id;
          return `<button type="button" class="knx-board" data-action="open-board-page" data-id="${e(b.id)}"><b>${e(bTitle)}</b><span>${n} 张卡 · 整组过一遍</span><em>进板块 →</em></button>`;
        }).join('')}</div>
      </section>`
      : '';

    const figIds = [];
    briefs.forEach(b => [].concat(b.brief.figure || []).forEach(id => { if (id && !figIds.includes(id) && window.WB_FIGURES && window.WB_FIGURES[id]) figIds.push(id); }));
    Object.keys(window.WB_FIGURES || {}).forEach(id => {
      const f = window.WB_FIGURES[id];
      if (f && f.secId === sec.id && !figIds.includes(id)) figIds.push(id);
    });
    const figSubjCount = Object.keys(window.WB_FIGURES || {}).filter(id => (window.WB_FIGURES[id] || {}).subject === subj.code).length;
    const figHtml = figIds.length
      ? `<details class="knx-side-card knx-figs"><summary><span class="kicker">配图</span><b>本节配图 · ${figIds.length} 张</b><i>展开</i></summary><div class="knx-fig-body">${figIds.slice(0, 2).map(id => figureBlock(id, secTitle)).join('')}</div></details>`
      : '';

    const resHtml = res.length
      ? `<section class="knx-side-card knx-ext"><div class="knx-side-head"><span class="kicker">外部讲解</span></div>${res.map(r => `<a class="knx-res" href="${e(r.url)}" target="_blank" rel="noopener"><b>${e(r.platform)}</b><span>${e(r.duration || '')}${r.startEnd ? ' · ' + e(r.startEnd) : ''}</span><em>${e(r.usage || '外链')}</em></a>`).join('')}</section>`
      : '';

    const briefHtml = briefs.length
      ? `<div class="knx-memo"><span class="kicker">一句话记住</span>${briefs.map(b => `<a href="#card/${e(b.id)}"><b>${e(b.brief.judge)}</b><span>${e((b.brief.lines || []).join(' / '))}</span></a>`).join('')}</div>`
      : '<div class="knx-memo knx-memo-pending"><span class="kicker">一句话记住</span><span class="footnote">本节暂无已整理的三行话摘要（摘要待补），可直接看相关卡原卡。</span></div>';

    const studyActs = ro
      ? [
          reciteHit ? `<button type="button" class="btn ghost small" data-action="open-recite" data-title="${encodeURIComponent(reciteHit.title)}">背《${e(reciteHit.title)}》</button>` : '',
          `<a class="btn ghost small" href="#subject/${e(subj.code)}/exam">看考试资料</a>`,
          `<a class="btn ghost small" href="#subject/${e(subj.code)}/textbook">教材原文</a>`,
          `<a class="btn ghost small" href="#map/${e(subj.code)}/${Number(ci) + 1}/${Number(si) + 1}">逻辑地图</a>`,
          res.length ? `<a class="btn ghost small" href="${e(res[0].url)}" target="_blank" rel="noopener">看外部讲解</a>` : ''
        ].filter(Boolean).join('')
      : [
          reciteHit ? `<button type="button" class="btn ghost small" data-action="open-recite" data-title="${encodeURIComponent(reciteHit.title)}">背《${e(reciteHit.title)}》</button>` : '',
          `<a class="btn ghost small" href="#subject/${e(subj.code)}/exam">查本节考法</a>`,
          firstBoard ? `<button type="button" class="btn ghost small" data-action="board-add-task" data-board="${e(firstBoard.id)}">排进今日任务</button>` : '',
          firstBoard ? `<button type="button" class="btn ghost small" data-action="open-board-page" data-id="${e(firstBoard.id)}">看板块卡</button>` : '',
          `<a class="btn ghost small" href="#subject/${e(subj.code)}/textbook">教材原文</a>`,
          `<a class="btn ghost small" href="#map/${e(subj.code)}/${Number(ci) + 1}/${Number(si) + 1}">逻辑地图</a>`
        ].filter(Boolean).join('');
    const primaryAct = ro ? '' : (firstCardId
      ? `<button type="button" class="btn primary knx-cta" data-action="board-start" data-card="${e(firstCardId)}">开始学：${e(firstCard.title || '第一张卡')} →</button>`
      : (reciteHit
        ? `<button type="button" class="btn primary knx-cta" data-action="open-recite" data-title="${encodeURIComponent(reciteHit.title)}">背《${e(reciteHit.title)}》 →</button>`
        : `<a class="btn primary knx-cta" href="#subject/${e(subj.code)}/exam">查本节考法 →</a>`));
    const studyHint = ro
      ? `本节仅阅读：先读 ${nodeItems.length} 个节点说明；暂无挂节题，不进入学习运行、不计过关。`
      : (firstCardId
        ? `先合上目录说清上面的 ${nodeItems.length} 个节点，再打开第一张卡对照考法与例题；卡住的地方记一句到速记。`
        : (reciteHit ? '先读原文，再把这篇必背背下来，最后对照考试栏查考法。' : '先看节点与判据，再查考法与教材原文；卡住的地方记进总览速记。'));

    const studyCard = `<section class="knx-side-card knx-do">
      <div class="knx-side-head"><span class="kicker">${ro ? '读这一节' : '马上做'}</span><span class="knx-do-meta">${e(subj.name)} · ${e(knClean(secTitle))}</span></div>
      ${primaryAct}
      <p class="knx-hint">${e(studyHint)}</p>
      <div class="knx-acts">${studyActs}</div>
    </section>`;

    const secCount = orderedSubs.reduce((n, x) => n + (x.chapters || []).reduce((m, c) => m + (c.sections || []).length, 0), 0);
    const chapCount = orderedSubs.reduce((n, x) => n + (x.chapters || []).length, 0);

    return `<div class="knx-page">
      <div class="page-tools knx-top">
        <div class="knx-subs" role="tablist" aria-label="选择学科">${subjBtns}</div>
        <div class="knx-qlinks">
          <button type="button" class="btn ghost small" data-action="open-recite" data-code="YW">语文必背</button>
          <button type="button" class="btn ghost small" data-action="open-recite" data-code="YY">英语必背</button>
          <a class="btn ghost small" href="#topic">专题总览</a>
          <a class="btn ghost small" href="#labkit">模型联动</a>
          <button type="button" class="btn ghost small" data-nav="practice">真实题库</button>
        </div>
      </div>

      <header class="knx-hero">
        <div class="knx-hero-top">
          <div class="knx-id"><span class="pill teal">${e(subj.name)}</span><span class="knx-chap">${e(chap.title)}</span></div>
          <div class="knx-nav">${navBtns}</div>
        </div>
        <div class="knx-title-row">
          <h1>${e(secTitle)} ${ro ? RO.badge(sec.id) : ''}</h1>
          <span class="knx-pos">第 ${Number(ci) + 1} 章 · 第 ${Number(si) + 1} 节 / 本章 ${chap.sections.length} 节</span>
        </div>
        <p class="knx-lead">这一节讲：<b>${e(nodeText || '（节点待抽）')}</b>${nodeItems.length > 4 ? ` 等 ${nodeItems.length} 个节点` : ''}。${ro ? `本节仅阅读：读完 ${nodeItems.length} 个节点说明即可；暂无挂节题，不进入学习运行、不计过关。` : '先在这里把结构说清楚，再打开卡与考法。'}</p>
      </header>

      <details class="knx-catalog">
        <summary><span class="kicker">目录</span><b>切换章节 · 切换学科</b><span class="knx-cat-meta">${subj.name} · ${subj.chapters.length} 章 ${flat.length} 节 ｜ 全科 ${chapCount} 章 ${secCount} 节</span><i>展开目录</i></summary>
        <nav class="knx-cat" aria-label="章节目录">${chapHtml}</nav>
      </details>

      <div class="knx-grid">
        <main class="knx-main">
          <section class="knx-card knx-core">
            <div class="knx-card-head"><span class="kicker">核心知识</span><h2>这一节要掌握的 ${nodeItems.length} 个节点</h2><span class="knx-hint">带「打开卡」的节点可直达知识卡</span></div>
            <div class="knx-nodes">${nodesHtml}</div>
            <div class="knx-judge"><span class="kicker">学会判据</span><p>${ro ? `能复述 ${nodeItems.length} 个节点说明即可；本节仅阅读，不记过关。` : `合上地图能说出这一节 ${nodeItems.length} 个节点谁先谁后，并各举一例，算学会。`}</p></div>
            ${briefHtml}
          </section>

          ${knMapHtml(nodeItems, e, secTitle)}

          <div class="knx-duo">
            <article class="knx-card knx-box"><div class="knx-card-head"><span class="kicker">易错点</span><h2>先避开这些坑</h2><span class="knx-hint">${(sec.errors || []).length} 条</span></div>${errorsHtml}</article>
            <article class="knx-card knx-box"><div class="knx-card-head"><span class="kicker">前后衔接</span><h2>来路与去向</h2></div><div class="knx-linkcols">${linkCol('前置', sec.up)}${linkCol('后续', sec.down)}</div></article>
          </div>

          ${methodsHtml}
          ${relatedHtml}
          ${boardHtml}
        </main>

        <aside class="knx-side">
          ${studyCard}
          <div class="knx-topics" data-kn-topics hidden></div>
          <div class="knx-rail" data-kn-rail-slot></div>
          
          ${resHtml}
          <div class="knx-figlib"><a class="knx-morelink" href="#labkit">本科模型联动 →</a></div>
        </aside>
      </div>

      <details class="knx-more">
        <summary><span class="kicker">备查</span><b>逻辑与思维 · 全科板块索引 · 归属四层</b><i>展开</i></summary>
        <div class="knx-more-body">
          <div class="logic-merge">
            <div class="logic-entry">
              <div class="logic-entry-text">
                <span class="kicker">逻辑与思维</span>
                <b>不是第七门考试科目，是每科都要用的工具</b>
                <small>${(d.logicCounts || {}).panels || 0} 板块 · ${(d.logicCounts || {}).families || 0} 方法族 · ${(d.logicCounts || {}).methodCards || 0} 张方法卡</small>
              </div>
              <button class="btn ghost small" data-action="open-subject" data-subject="LJ">进入学科 →</button>
            </div>
            <details class="logic-fold">
              <summary><span class="tri-fold-ico" aria-hidden="true">▸</span><b>逻辑与思维 · 四级速览</b><span class="tri-fold-hint">展开</span></summary>
              ${ctx.helpers.logicFourLevelHtml('knowledge')}
            </details>
          </div>
          ${ownershipHtml(d, ctx)}
          ${allBoardsHtml(d, ctx)}
        </div>
      </details>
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

  function allBoardsHtml(d, ctx) {
    const e = ctx.helpers.esc;
    const subjectOrder = d.subjectOrder || [];
    const subject = d.subject || '全部';
    const rank = Object.fromEntries(subjectOrder.map((s, i) => [s, i]));
    const boards = [...(d.boards || [])]
      .filter(b => subject === '全部' || b.subject === subject)
      .sort((a, b) => (rank[a.subject] ?? 99) - (rank[b.subject] ?? 99) || String(a.id).localeCompare(String(b.id)));
    return `<details class="kb-all-boards">
      <summary>全部知识板块（${(d.boards || []).length} 个 · 跨科索引，默认收起）</summary>
      <div class="card">
        <div class="subject-tabs">
          ${subjectOrder.map(s => `<button class="${subject === s ? 'on' : ''}" data-action="filter-subject" data-subject="${e(s)}">${e(s)}</button>`).join('')}
        </div>
        <div class="grid g4" style="margin-top:13px">${boards.map(b => ctx.helpers.boardCard(b)).join('')}</div>
      </div>
    </details>`;
  }

  function render(ctx) {
    const d = (ctx && ctx.data && ctx.data.knowledge) || {};
    return `<section class="page knowledge-page">${knPane(ctx, d)}</section>`;
  }

  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
