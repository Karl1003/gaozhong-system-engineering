function subjectMethodsHtml(code){
  const pack = ((DATA.methods || {}).subjectMethods || []).find(p => p.code === code);
  if (!pack || !(pack.items || []).length) {
    return `<div class="card"><div class="kicker">本科方法</div><h3>本科应试方法待补</h3><p class="footnote">正在按《高中思想方法导引》分册抽取，到位一科上线一科；系统工程那套判定器留在「方法」总页，不占学科位置。</p></div>`;
  }
  return `
    <div class="grid g3">
      ${pack.items.map(m => `<div class="card">
        <div class="top"><span class="pill teal">应试</span>${m.type ? `<span class="pill">${esc(m.type)}</span>` : ''}<span class="pill">${esc(m.sourcePage || '出处待核')}</span></div>
        <h3>${esc(m.name)}</h3>
        <p class="footnote" style="margin:6px 0">${esc(m.oneLine || '')}</p>
        <div class="meta"><span>${(m.steps || []).slice(0, 4).map(esc).join(' · ')}</span></div>
        ${(m.decisionPoints || []).length ? `<p class="footnote" style="margin:8px 0 0">判据：${esc(m.decisionPoints.join('；'))}</p>` : ''}
        <p class="footnote" style="margin:8px 0 0;color:var(--amber)">用在：${esc((m.useIn || []).join('；'))}</p>
        <div style="margin-top:8px"><button type="button" class="btn ghost small" data-action="open-kn-method" data-code="${esc(code)}" data-id="${esc(m.id)}">方法详情 →</button></div>
      </div>`).join('')}
    </div>`;
}
function viewLogicSubject(){
  const all = DATA.methods.methods;
  const logic = all.filter(m => m.kind === 'logic');
  const think = all.filter(m => m.kind === 'thinking');
  const lc = (DATA.logicMethods || {}).counts || {};
  const card = m => `<div class="card">
    <div class="top"><span class="pill violet">${esc(m.kind === 'logic' ? '逻辑' : '思维')}</span><span class="pill">${esc(m.title)}</span></div>
    <h3>${esc(m.title)}</h3>
    <p class="footnote" style="margin:6px 0">用在：${esc(m.when || '')}</p>
    <div class="meta"><span>${(m.steps || []).slice(0, 5).map(esc).join(' · ')}</span></div>
    <p class="footnote" style="margin:8px 0 0;color:var(--amber)">失效：${esc(m.failure || '')}</p>
  </div>`;
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">知识库 · 学科</div><h1>逻辑与思维</h1><div class="sub">它不是第七门考试科目，是每科都要用的工具：${logic.length} 套逻辑方法＋${think.length} 套思维方式。本体属建设区（法依程式）的判据库，这里是平时的练法入口。</div></div>
      <div class="actions"><span class="pill violet">${logic.length} 逻辑</span><span class="pill teal">${think.length} 思维</span><button class="btn ghost small" data-nav="methods">方法总表 →</button><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div>
    </div>
    <div class="subject-tabs">${Object.entries(SUBJECT_CODE).map(([c,n]) => `<button class="${c==='LJ'?'on':''}" data-action="open-subject" data-subject="${c}">${n}</button>`).join('')}</div>
    <details class="card logic-four" open>
      <summary>
        <b>四级目录</b>
        <span>${COUNT.logicPanels} 板块 · ${lc.families || 0} 方法族 · ${lc.methodCards || 0} 方法卡 · 4 栏边界；就在这一面板里看，点板块名直接展开</span>
        <span class="fold-hint" aria-hidden="true"></span>
      </summary>
      ${logicFourLevelHtml('embed')}
    </details>
    <div class="section-title"><h2>三个动作</h2><p data-ex>想全 · 拆清 · 验收；任何一道题、任何一件活都先过这三问</p></div>
    <div class="grid g3">
      <div class="card"><div class="pill blue">想全</div><p style="margin:8px 0 0">还有没有别的可能、对立面、反例？</p></div>
      <div class="card"><div class="pill blue">拆清</div><p style="margin:8px 0 0">边界、结构、接口、瓶颈、反馈、权衡是什么？</p></div>
      <div class="card"><div class="pill blue">验收</div><p style="margin:8px 0 0">概念、判断、推理、证据站得住吗？</p></div>
    </div>
    <div class="section-title"><h2>逻辑方法</h2><p>${logic.length} 套 · 直接用于判断与证伪</p></div>
    <div class="grid g2">${logic.map(card).join('')}</div>
    <div class="section-title"><h2>思维方式</h2><p>${think.length} 套 · 用于看全与看变化</p></div>
    <div class="grid g2">${think.map(card).join('')}</div>
  </section>`;
}
const GEAR_NAME = {
  ticker:'打点计时器', ruler:'刻度尺', stand:'铁架台', cart:'小车', spring:'弹簧测力计',
  block:'木块', board:'长木板', weights:'钩码', beaker:'烧杯', tube:'试管', dropper:'胶头滴管',
  burner:'酒精灯', forceps:'镊子', cylinder:'量筒', flask:'容量瓶', laser:'激光笔',
  bulb:'小灯泡', battery:'电源', microscope:'显微镜', slide:'载玻片', balance:'天平',
  thermo:'温度计', funnel:'漏斗', track:'轨道'
};
function labsOf(code){ return ((window.WB_LABS || {}).labs || []).filter(x => x.s === code); }
function labById(id){ return ((window.WB_LABS || {}).labs || []).find(x => x.id === id); }
function tplExtra(t){
  const ex = (window.WB_RECITE_EXTRA || {})[t.title];
  if (!ex) return t;
  return Object.assign({}, t, ex, { todo: '' });
}
window.addEventListener('wb-recite-extra', () => {
  if (typeof state !== 'undefined' && (state.view === 'subject' || state.view === 'subview') && typeof render === 'function') render();
});
function tplsOf(code){ return ((window.WB_TEMPLATES || {}).list || []).filter(x => x.s === code).map(tplExtra); }
function gearRow(keys, gIcons){
  const icons = window.WB_LAB_ICONS || {};
  const ids = gIcons || [];
  return (keys || []).map((k, i) => {
    const ic = ids[i] ? `<img class="gear-img" src="assets/lab-icons/${esc(ids[i])}.svg" alt="" loading="lazy">` : (icons[k] || '');
    return `<span class="gear"><i>${ic}</i>${esc(GEAR_NAME[k] || k)}</span>`;
  }).join('');
}
function labFigId(l){ return l.fig || l.id; }
function figureBlock(id, fallbackAlt){
  const f = (window.WB_FIGURES || {})[id];
  if (!f) return '';
  return `<figure class="wb-figure" data-fig-slot data-fig-id="${esc(id)}">
      <img data-fig-img src="assets/figures/${esc(f.file)}" alt="${esc(fallbackAlt || f.title)}" loading="lazy" decoding="async">
      <figcaption><b>${esc(f.title)}</b>${f.shows ? `<span>${esc(f.shows)}</span>` : ''}<span class="footnote">${esc(f.attribution)}（${esc(f.license)}）${/BY-SA/i.test(f.license || '') ? ' · 相同方式共享' : ''}${f.source_url ? ` · <a href="${esc(f.source_url)}" target="_blank" rel="noopener">来源页 ↗</a>` : ''}</span></figcaption>
    </figure>`;
}
function labCardsHtml(code){
  const list = labsOf(code);
  if (!list.length) return '';
  return `<p class="footnote" data-ex>必修一实验卡（${list.length} 张）只收教材必做实验的器材、步骤、现象、结论与易错；百余条实验目录与物理／化学／生物交互演示台在 <a href="#labkit">实验目录与交互台</a>。</p><div class="grid g3">${list.map(l => `<button class="card hover lab-card" data-action="open-lab" data-id="${esc(l.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
      <div class="top"><span class="pill blue">实验卡 · 必修一</span></div>
      <h3>${esc(l.title)}</h3>
      <div class="footnote">${esc(l.ch)}</div>
      <div class="lab-gear">${gearRow(l.gear, l.gearIcons)}</div>
      <div class="meta"><span>看步骤与易错 →</span></div>
    </button>`).join('')}</div>`;
}
function glossify(text, notes, key){
  let out = esc(text);
  (notes || []).forEach((n, i) => {
    const w = esc(n.w);
    if (!w) return;
    const k = out.indexOf(w);
    if (k < 0) return;
    out = out.slice(0, k) + `<button type="button" class="gloss" data-action="gloss" data-k="${esc(key)}" data-i="${i}" title="点开注释">${w}</button>` + out.slice(k + w.length);
  });
  return out;
}
function reciteStatus(t){
  const r = reciteOf(t);
  if (!r) return { key: 'new', label: '未背' };
  if (reciteDue(t)) return { key: 'due', label: '今天该背' };
  return { key: 'done', label: '已背' };
}
function recitePaneHtml(t, selected, isEn, voice){
  const notes = t.notes || [];
  const trans = t.trans || [];
  const grams = t.gram || [];
  const items = t.items || [];
  const key = t.id;
  const tabs = [];
  if ((t.text || []).length) tabs.push({ k: 'text', label: isEn ? '句块' : '原文' });
  if (notes.length) tabs.push({ k: 'notes', label: `注释 ${notes.length}` });
  if (trans.length) tabs.push({ k: 'trans', label: '译文' });
  if (grams.length) tabs.push({ k: 'gram', label: `句式 ${grams.length}` });
  if (items.length) tabs.push({ k: 'items', label: isEn ? `句块 ${items.length}` : `抓手 ${items.length}` });
  if (!tabs.length) tabs.push({ k: 'items', label: '抓手' });
  const tabBtn = tabs.map((x, i) => `<button type="button" class="rtab${i === 0 ? ' on' : ''}" role="tab" aria-selected="${i === 0}" data-action="recite-tab" data-tab="${x.k}">${esc(x.label)}</button>`).join('');
  const body = tabs.map((x, i) => {
    const hidden = i === 0 ? '' : ' hidden';
    if (x.k === 'text') return `<section class="rtab-pane" data-rtab="text" role="tabpanel"${hidden}><div class="bibei-text">${t.text.map(p => `<p>${glossify(p, notes, key)}</p>`).join('')}</div></section>`;
    if (x.k === 'notes') return `<section class="rtab-pane" data-rtab="notes" role="tabpanel"${hidden}><ol class="note-list">${notes.map((n, ni) => `<li id="n-${esc(key)}-${ni}"><b>${esc(n.w)}</b>${esc(n.d)}</li>`).join('')}</ol></section>`;
    if (x.k === 'trans') return `<section class="rtab-pane" data-rtab="trans" role="tabpanel"${hidden}><div class="bibei-trans">${trans.map(p => `<p>${esc(p)}</p>`).join('')}</div></section>`;
    if (x.k === 'gram') return `<section class="rtab-pane" data-rtab="gram" role="tabpanel"${hidden}><div class="bibei-gram">${grams.map(g => `<div class="gram-row"><div class="gq">${esc(g.q)}</div><div class="gk">${esc(g.g)}</div><div class="gx">${esc(g.x)}</div></div>`).join('')}</div></section>`;
    return `<section class="rtab-pane" data-rtab="items" role="tabpanel"${hidden}><ul class="tpl-list">${items.length ? items.map(i => `<li>${esc(i)}</li>`).join('') : '<li>这一篇暂无抓手。</li>'}</ul></section>`;
  }).join('');
  return `<article class="card recite-pane" data-recite-pane data-title="${encodeURIComponent(t.title || '')}"${selected ? '' : ' hidden'}>
    <header class="recite-pane-head">
      <div class="recite-title">
        <div class="kicker">${isEn ? '必背句块' : '必背'}</div>
        <h2>${esc(t.title)}</h2>
        <p class="recite-hook">${esc(t.hook || '')}</p>
      </div>
      <div class="recite-actions">${recitePill(t)}${reciteBtn(t)}<button type="button" class="btn ghost small" data-action="speak-tpl" data-title="${encodeURIComponent(t.title || '')}">▶ 本机朗读</button></div>
    </header>
    ${t.audio ? `<div class="recite-audio" data-recite-audio>
      <div class="recite-audio-head"><span class="recite-audio-tag">朗读音频</span><span class="recite-audio-time" data-audio-time>00:00 / --:--</span></div>
      <div class="recite-audio-ctl">
        <button type="button" class="btn ghost small recite-audio-btn" data-action="recite-audio-toggle" aria-label="播放朗读音频" aria-pressed="false">▶ 播放</button>
        <input type="range" class="recite-audio-seek" data-audio-seek min="0" max="100" step="0.1" value="0" aria-label="朗读音频进度" disabled>
        <span class="recite-audio-pct" data-audio-pct>0%</span>
      </div>
      <audio preload="${selected ? 'metadata' : 'none'}" src="${esc(t.audio)}" data-recite-audio-el></audio>
    </div>` : ''}
    ${tabs.length > 1 ? `<div class="recite-tabs" role="tablist" aria-label="篇目内容">${tabBtn}</div>` : ''}
    <div class="recite-tabpanes reading" data-reading="recite:${esc(key)}">${body}</div>
  </article>`;
}
function recitePickHtml(t, selected, isEn){
  const st = reciteStatus(t);
  const search = (t.title + ' ' + (t.hook || '')).toLowerCase();
  return `<button type="button" class="recite-pick${selected ? ' on' : ''}" role="option" aria-selected="${selected}" data-action="recite-pick" data-title="${encodeURIComponent(t.title || '')}" data-search="${esc(search)}">
    <span class="rp-main"><b>${esc(t.title)}</b><small>${esc(t.hook || '')}</small></span>
    <span class="rp-state ${st.key}">${st.label}</span>
  </button>`;
}
function grammarHtml(){
  const g = (window.WB_GRAMMAR && window.WB_GRAMMAR.list) || [];
  if (!g.length) return '';
  return `<details class="bibei-card gram-card">
    <summary>
      <b>文言句式与活用总表</b>
      <span class="bc-hook">翻译采分点都在这 ${g.length} 类里</span>
      <span class="bc-meta">先扫表，再背篇</span>
    </summary>
    <div class="bc-body">
      <p class="footnote">高考文言翻译按点给分：句式、活用、通假、古今异义各占一点。表中每条给「标志词 · 本册例句 · 怎么译 · 常见失分」。</p>
      <div class="bibei-gram">${g.map(x => `<div class="gram-row">
        <div class="gq">${esc(x.k)}<span class="gk">${esc(x.mark)}</span></div>
        <div class="gx"><b>例</b>${esc(x.eg)}<span class="footnote">（${esc(x.from)}）</span><br><b>怎么译</b>${esc(x.tip)}<br><b>易错</b>${esc(x.lose)}</div>
      </div>`).join('')}</div>
    </div>
  </details>`;
}
function answerBankOf(code){ return ((window.WB_ANSWER || {})[code]) || []; }
function answerBankHtml(code){
  const list = answerBankOf(code);
  if (!list.length) return '';
  const groups = [...new Set(list.map(x => x.g))];
  return groups.map(g => {
    const items = list.filter(x => x.g === g);
    return `<div class="ans-group"><h3>${esc(g)}<small>${items.length} 个题型</small></h3>${items.map(x => `<details class="ans-card">
      <summary><b>${esc(x.t)}</b><span>三步 · 模板句 · 例题</span></summary>
      <ol class="ans-steps">${x.s.map(v => `<li>${esc(v)}</li>`).join('')}</ol>
      <div class="ans-block ans-tpl"><span>模板句</span><p>${esc(x.m)}</p></div>
      <div class="ans-block"><span>例题</span><p>${esc(x.e)}</p></div>
      <div class="ans-block ans-ans"><span>要点</span><p>${esc(x.a)}</p></div>
    </details>`).join('')}</div>`;
  }).join('');
}
function tplsHtml(code, kind){
  const list = tplsOf(code).filter(t => !kind || t.kind === kind || (kind === '应用文' && t.kind === '续写'));
  if (!list.length) return '';
  if (kind === '背诵') {
    const isEn = code === 'YY';
    const unit = isEn ? '组' : '篇';
    const filters = ['all', 'due', 'done'];
    const active = filters.includes(window.__bibeiFilter) ? window.__bibeiFilter : 'all';
    const due = list.filter(reciteDue);
    const done = list.filter(t => reciteOf(t));
    const total = list.length;
    const pct = total ? Math.round(done.length / total * 100) : 0;
    const shown = active === 'due' ? due : active === 'done' ? done : list;
    const ordered = shown.slice().sort((a, b) => (reciteDue(a) ? 0 : 1) - (reciteDue(b) ? 0 : 1));
    const focusTitle = decodeURIComponent(window.__reciteFocusTitle || '');
    let selTitle = focusTitle || window.__reciteSel || '';
    if (!shown.some(t => t.title === selTitle)) selTitle = ordered.length ? ordered[0].title : '';
    window.__reciteSel = selTitle;
    const voice = typeof voiceBarHtml === 'function' ? voiceBarHtml(isEn ? 'en' : 'zh') : '';
    const side = `<aside class="card recite-side">
      <div class="recite-side-head">
        <div class="recite-side-title"><b>${isEn ? '句块' : '篇目'}</b><span class="footnote" data-recite-count>共 ${total} ${unit}</span></div>
        <div class="recite-progress"><span style="width:${pct}%"></span></div>
        <div class="recite-side-sub"><span>已背 ${done.length} / ${total}</span><span>${due.length ? `今天该背 ${due.length}` : '今日已清'}</span></div>
      </div>
      <div class="recite-side-tools">
        <input type="search" class="recite-search" data-recite-search placeholder="搜${isEn ? '句块' : '篇名'}或首句" aria-label="搜索必背${isEn ? '句块' : '篇目'}" autocomplete="off">
        <div class="chip-row">
          <button type="button" class="chip ${active === 'all' ? 'on' : ''}" data-action="bibei-filter" data-filter="all">全部 ${total}</button>
          <button type="button" class="chip ${active === 'due' ? 'on' : ''}" data-action="bibei-filter" data-filter="due">今天该背 ${due.length}</button>
          <button type="button" class="chip ${active === 'done' ? 'on' : ''}" data-action="bibei-filter" data-filter="done">已背 ${done.length}</button>
        </div>
      </div>
      ${voice ? `<details class="recite-voice-fold"><summary>本机朗读设置</summary><div class="recite-voice">${voice}</div></details>` : ''}
      <div class="recite-list" data-recite-list role="listbox" aria-label="必背${isEn ? '句块' : '篇目'}">
        ${ordered.map(t => recitePickHtml(t, t.title === selTitle, isEn)).join('')}
        <div class="recite-empty" data-recite-empty${ordered.length ? ' hidden' : ''}><b>这个筛选下没有${isEn ? '句块' : '篇目'}</b><span>换个词，或切到「全部」。</span><button type="button" class="btn ghost small" data-recite-clear>清空筛选</button></div>
      </div>
    </aside>`;
    const panes = ordered.length
      ? ordered.map(t => recitePaneHtml(t, t.title === selTitle, isEn)).join('')
      : `<div class="card recite-pane"><b>没有可显示的${isEn ? '句块' : '篇目'}</b><p class="footnote">切到「全部」或清空搜索。</p></div>`;
    return `<div class="bibei-section" data-recite-total="${total}" data-recite-unit="${isEn ? '组' : '篇'}"><div class="recite-app">${side}<div class="recite-panes">${panes}</div></div>${!isEn ? grammarHtml() : ''}</div>`;
  }
  return `<div class="grid g2">${list.map(tplCardHtml).join('')}</div>`;
}
function tplCardHtml(t){
  const items = Array.isArray(t.items) ? t.items : [];
  return `<article class="card tpl-card">
    <div class="top"><span class="pill teal">${esc(t.kind || '模板')}</span></div>
    <h3>${esc(t.title || '')}</h3>
    ${t.hook ? `<p class="footnote" style="margin:4px 0 0">${esc(t.hook)}</p>` : ''}
    ${items.length ? `<ul class="tpl-list">${items.map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : ''}
  </article>`;
}
function openLabPage(id){
  if (!labById(id)) return;
  state.labPage = id;
  state.view = 'lab';
  if (location.hash !== '#/lab/' + id) location.hash = '#/lab/' + id;
  render();
}
function viewLab(){
  const arr = v => Array.isArray(v) ? v : (v ? [v] : []);
  const l = labById(state.labPage);
  if (!l) return `<section class="page"><div class="page-head"><div><div class="kicker">实验卡</div><h1>没有这张实验卡</h1><div class="sub">从学科页的实验卡列表进入。</div></div></div></section>`;
  const icons = window.WB_LAB_ICONS || {};
  const name = SUBJECT_CODE[l.s] || '';
  return `<section class="page lab-page">
    <div class="page-head">
      <div><div class="kicker">必修一实验卡 · ${esc(name)}</div><h1>${esc(l.title)}</h1>
        <div class="sub">${esc(l.ch)} · 只收必修一必做实验</div></div>
      <div class="actions"><span class="pill blue">${esc(name)}</span><button class="btn ghost small" data-action="open-subject" data-subject="${esc(l.s)}">← 回${esc(name)}</button></div>
    </div>
    ${figureBlock(labFigId(l), l.title) ? `<details class="lab-fig-more"><summary>实验装置图（按需展开）</summary>${figureBlock(labFigId(l), l.title)}</details>` : ''}
    <div class="card lab-gear-card">
      <div class="section-title"><h2>器材</h2><p>${arr(l.gear).length} 件 · 图标按器材特征画，认形状不认品牌</p></div>
      <div class="lab-gear-big">${arr(l.gear).map((k, i) => `<span class="gear-big"><i>${(l.gearIcons || [])[i] ? `<img class="gear-img" src="assets/lab-icons/${esc((l.gearIcons || [])[i])}.svg" alt="">` : (icons[k] || '')}</i><b>${esc(GEAR_NAME[k] || k)}</b></span>`).join('')}</div>
    </div>
    <div class="grid g2">
      <div class="card"><div class="section-title"><h2>步骤</h2><p>照做即可</p></div>
        <ol class="lab-steps">${arr(l.steps).map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
      <div class="card"><div class="section-title"><h2>现象</h2><p>先说要看到什么</p></div>
        <ul class="tpl-list">${arr(l.see).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <div class="section-title" style="margin-top:14px"><h2>结论</h2><p>为什么是这样</p></div>
        <p style="margin:0">${esc(l.why || '')}</p></div>
    </div>
    <div class="card lab-traps"><div class="section-title"><h2>易错</h2><p>考前只看这一块</p></div>
      <ul class="tpl-list">${arr(l.traps).map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>
  </section>`;
}
function sdSecTitle(sec, ci, si){
  const no = String(sec.no || ((ci + 1) + '.' + (si + 1)));
  const t = String(sec.title || '');
  const rest = t.startsWith(no) ? t.slice(no.length).replace(/^[\s·.、-]+/, '') : '';
  return rest || t;
}
function compulsoryOnlyCard(code, c){
  if (code === 'YY') return true;
  const bk = (window.__CARD_BOOK__ || {})[c.id];
  const vol = String((bk && bk.volume) || '');
  if (!vol) return false;
  if (code === 'YW') return /^必修上/.test(vol);
  return vol === '必修第一册';
}
function subjectBoardCardHtml(b){
  const total = (DATA.cards || []).filter(c => c.bid === b.id).length;
  const cards = state.onlyCompulsory ? boardPageCards(b.id).length : total;
  return `<button class="card hover board-card" data-action="open-board-page" data-id="${esc(b.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
    <div class="top"><span class="pill blue">${esc(b.subject)}</span>${state.onlyCompulsory ? '<span class="pill teal">必修一</span>' : ''}</div>
    <h3>${esc(b.title)}</h3>
    <div class="count"><b>${cards}</b> 卡${state.onlyCompulsory ? `<span class="footnote"> / 全板块 ${total}</span>` : ''}</div>
    <div class="meta"><span>${cards ? cards + ' 张卡' : (state.onlyCompulsory ? '本板块暂无必修一卡' : '本板块暂无卡')}</span><span>进入板块 →</span></div>
  </button>`;
}
function subjectDirectoryHtml(code){
  const name = SUBJECT_CODE[code] || code;
  const mapSub = (((window.WB_MAP || {}).subjects) || []).find(s => s.code === code) || null;
  const chapters = (mapSub && mapSub.chapters) || [];
  const boards = subjectBoards(code);
  const cards = boards.reduce((n, b) => n + (b.count || 0), 0);
  const secCount = chapters.reduce((n, c) => n + ((c.sections || []).length), 0);
  const LS = WB.learningState || null;
  const pos = LS ? LS.getPos(code) : { ci: 0, si: 0 };
  const desc = LS ? LS.describePos(code) : null;
  const isLang = code === 'YW' || code === 'YY';
  const secMap = {};
  let startCard = '';
  if (WB.LS && WB.LS.query) {
    const st = WB.LS.query.subjectState(code, {});
    (st.sections || []).forEach(x => { secMap[x.id] = x; });
    const cur = (st.sections || []).find(x => x.isCurrent) || (st.sections || []).find(x => x.state !== '未学') || (st.sections || [])[0];
    if (cur) {
      const pcls = cur.label === '已过关' ? 'teal' : cur.label === '待巩固' ? 'amber' : cur.label === '在学' ? 'blue' : '';
      startCard = `<div class="card sd-start"><div><span class="kicker">学习运行 · 当前起点</span><h2>${esc(cur.title)}</h2><small>${esc(cur.chapterTitle || '')} · 过关 ${cur.passed}/${cur.nodeCount} 节点 · ${cur.label}</small></div><div class="sd-start-acts"><span class="pill ${pcls}">${esc(cur.label)}</span><button class="btn small" data-action="ls-start-sec" data-sec="${esc(cur.id)}" data-mode="lesson">继续学习 →</button><button class="btn ghost small" data-action="ls-start-sec" data-sec="${esc(cur.id)}" data-mode="preview">先预习 10 分钟</button></div></div>`;
    }
  }
  const chHtml = chapters.map((ch, ci) => `<article class="card sd-ch${ci === pos.ci ? ' is-current' : ''}" data-px-id="subject-${esc(code)}-ch-${ci}" data-px-name="${esc(ch.title || ('第 ' + (ci + 1) + ' 章'))}">
    <div class="sd-ch-head"><span class="kicker">第 ${ci + 1} ${code === 'YW' || code === 'YY' ? '单元' : '章'}</span><h2>${esc(ch.title || '')}</h2><span class="pill">${(ch.sections || []).length} 节</span>${ci === pos.ci ? '<em class="sd-cur">在学</em>' : ''}</div>
    <div class="sd-secs">${(ch.sections || []).map((sec, si) => `<button type="button" class="sd-sec${ci === pos.ci && si === pos.si ? ' is-current' : ''}" data-action="open-kn-sec" data-code="${esc(code)}" data-ci="${ci}" data-si="${si}"><i>${esc(sec.no || ((ci + 1) + '.' + (si + 1)))}</i><b>${esc(sdSecTitle(sec, ci, si))}</b><span>${(sec.nodes || []).length} 节点${(sec.errors || []).length ? ' · ' + (sec.errors || []).length + ' 易错' : ''}${secMap[sec.id] && secMap[sec.id].label && secMap[sec.id].label !== '未学' ? ' · ' + secMap[sec.id].label : ''} →</span></button>`).join('')}</div>
  </article>`).join('');
  const mainAct = isLang
    ? `<button class="btn small" data-action="open-recite" data-code="${esc(code)}">先看必背与模板 →</button><button class="btn ghost small" data-action="open-kn-sec" data-code="${esc(code)}" data-ci="${pos.ci}" data-si="${pos.si}">当前${code === 'YW' ? '单元' : '单元'}：${esc(desc && desc.sectionTitle || desc && desc.chapterTitle || '继续这一节')} →</button>`
    : `<button class="btn small" data-action="open-kn-sec" data-code="${esc(code)}" data-ci="${pos.ci}" data-si="${pos.si}">继续在学：${esc(desc && (desc.sectionTitle || desc.chapterTitle) || '这一节')} →</button>`;
  return `<section class="page subject-dir">
    <div class="card subject-dir-hero">
      <div class="sd-lead"><div class="kicker">知识库 · 本科目录</div><h1>${esc(name)}</h1><div class="sub">${chapters.length} ${isLang ? '个单元' : '章'} · ${secCount} 节 · ${boards.length} 板块 · ${cards} 张卡；内容都挂在每一节里，选节进入学习运行台，方法、板块、配图与考法在节内按需调用。当前在学：${esc(desc && (desc.chapterTitle + (desc.sectionTitle ? ' · ' + desc.sectionTitle : '')) || '未定位')}。</div></div>
      <div class="actions">${mainAct}<button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div>
    </div>
    <div class="subject-dir-links card">
      <span class="kicker">本科资源</span>
      <a class="btn ghost small" href="#subject/${esc(code)}/logic">逻辑地图</a>
      <a class="btn ghost small" href="#subject/${esc(code)}/methods">思维方法</a>
      <a class="btn ghost small" href="#subject/${esc(code)}/topics">本科专题</a>
      <a class="btn ghost small" href="#subject/${esc(code)}/views">本科视图</a>
      <a class="btn ghost small" href="#subject/${esc(code)}/exam">考试资料</a>
      <a class="btn ghost small" href="#figures/${esc(code)}">配图库</a>
    </div>
    ${startCard}
    <div class="subject-dir-chaps">${chHtml || '<div class="card"><h3>目录待接入</h3><p class="footnote">这一科还没有章节目录。</p></div>'}</div>
  </section>`;
}
function viewSubject(){
  const code = state.subjectPage || 'SX';
  if (code === 'LJ') return viewLogicSubject();
  const dirFocus = state.secFocus && state.secFocus !== 'all' ? state.secFocus : 'all';
  if (dirFocus === 'all') return subjectDirectoryHtml(code);
  const name = SUBJECT_CODE[code] || '数学';
  const allBoards = subjectBoards(code).sort((a,b) => String(a.id).localeCompare(String(b.id)));
  const boards = allBoards;
  const cards = boards.reduce((n, b) => n + (b.count || 0), 0);
  if (!TAXONOMY[code]) loadTaxonomy(code);
  if (!window.__SUBJECT_SUBTABLE_INDEX__) loadSubjectSubtablesIndex();
  const mode = state.subjectMode === 'textbook' ? 'textbook' : 'knowledge';
  const focus = state.secFocus && state.secFocus !== 'all' ? state.secFocus : 'all';
  const only = key => focus === 'all' || focus === key;
  const labN = labsOf(code).length;
  const tplN = tplsOf(code);
  const writeKinds = ['作文', '应用文', '续写'];
  const reciteN = tplN.filter(t => t.kind === '背诵').length;
  const writeN = tplN.filter(t => writeKinds.includes(t.kind)).length;
  const readN = tplN.filter(t => t.kind === '阅读').length;
  const ansN = answerBankOf(code).length;
  const secs = [];
  const avail = [{k:'logic',n:'逻辑地图'},{k:'methods',n:'思维方法'},{k:'topics',n:'本科专题'},{k:'views',n:'本科视图'}];
  if (labN) avail.push({k:'labs',n:'实验卡（必修一）'});
  if (reciteN) avail.push({k:'recite',n:'必背'});
  if (writeN) avail.push({k:'write',n:code==='YW'?'作文':'应用文'});
  if (readN) avail.push({k:'read',n:'阅读模板'});
  if (ansN) avail.push({k:'answer',n:'答题模板'});
  avail.push({k:'tax',n:'目录与板块'});
  if (only('logic')) secs.push(secBlock(code, 'logic', '本科逻辑地图', SEC_CHAIN[code] || '', () => subjectLogicMapHtml(code), boards.length + ' 个板块 · ' + cards + ' 张卡'));
  if (only('methods')) secs.push(secBlock(code, 'methods', '本科在用的思维方法', '取自《高中思想方法导引》本科分册；每条写清考场上怎么用、出处哪一页；章节页会按节内联提示', () => subjectMethodsHtml(code), ''));
  if (only('topics')) secs.push(secBlock(code, 'topics', '本科专题', '专题不单独成线：从本科板块与章节里的真实对象出发，串逻辑链、方法与工具边', () => `<div class="subject-topics" data-subject-topics data-code="${esc(code)}"></div>`, ''));
  if (only('views')) secs.push(secBlock(code, 'views', '本科视图', '原六个独立台已拆进本页；点开只加载本科这一组数据', () => svEntryCards(code), ''));
  if (code !== 'YW' && code !== 'YY') {
    if (labN && only('labs')) secs.push(secBlock(code, 'labs', '必修一实验卡', labN + ' 张 · 器材、步骤、现象、结论、易错', () => labCardsHtml(code), ''));
  }
  if (code === 'YW' || code === 'YY') {
    const langPos = WB.learningState ? WB.learningState.getPos(code) : { ci: 0, si: 0 };
    const langDesc = WB.learningState ? WB.learningState.describePos(code) : null;
    const langChapter = ((window.WB_MAP || {}).subjects || []).find(x => x.code === code);
    const chTitle = langChapter && langChapter.chapters[langPos.ci] ? langChapter.chapters[langPos.ci].title : '';
    const tplBtns = [
      writeN ? `<button type="button" class="tpl-hub-btn" data-action="subject-focus" data-sec="write"><b>${code === 'YW' ? '作文' : '应用文与续写'}</b><span>${writeN} 类模板 →</span></button>` : '',
      readN ? `<button type="button" class="tpl-hub-btn" data-action="subject-focus" data-sec="read"><b>阅读题型模板</b><span>${readN} 类答法 →</span></button>` : '',
      ansN ? `<button type="button" class="tpl-hub-btn" data-action="subject-focus" data-sec="answer"><b>答题模板</b><span>${ansN} 个题型 →</span></button>` : ''
    ].join('');
    const tplHub = tplBtns ? `<div class="tpl-hub-bar"><b>模板速达</b><div class="tpl-hub-grid">${tplBtns}</div></div>` : '';
    if (reciteN && only('recite')) {
      const curUnit = esc(langDesc && langDesc.chapterTitle || chTitle || '当前单元');
      secs.push(secBlock(code, 'recite', '必背', reciteN + (code === 'YY' ? ' 组 · 应用文与读后续写句块' : ' 篇 · 原文、注释、译文、句式考点'), () => `${tplHub}<div class="tpl-hub-note" data-ex>当前在学：${curUnit}；必背之后接着用模板。</div>${tplsHtml(code, '背诵')}`, ''));
    }
    if (writeN && only('write')) secs.push(secBlock(code, 'write', code === 'YW' ? '作文' : '应用文与续写', writeN + ' 类 · 只收必修一考法', () => tplsHtml(code, code === 'YW' ? '作文' : '应用文'), ''));
    if (readN && only('read')) secs.push(secBlock(code, 'read', '阅读题型模板', readN + ' 类 · 先按题型看怎么答', () => tplsHtml(code, '阅读'), ''));
    if (ansN && only('answer')) secs.push(secBlock(code, 'answer', '答题模板', ansN + ' 个题型 · 三步、模板句、例题、要点', () => answerBankHtml(code), ''));
  }
  if (only('tax')) secs.push(secBlock(code, 'tax', mode === 'textbook' ? (code === 'YY' ? '按文章类型' : '按课本目录') : '知识板块', mode === 'textbook' ? '按册、章、节定位；点节看卡片或篇目' : boards.length + ' 个板块 · 点板块看卡片；右上角 ☆ 固定到总览；要看册次用「按课本目录」',
    () => `${mode === 'textbook' ? textbookTreeHtml(code) : `<div class="grid g4">${boards.length ? boards.map(subjectBoardCardHtml).join('') : `<div class="card"><h3>本科目板块待建</h3><p class="footnote">卡片尚未归入板块，先在解行相应看总台。</p></div>`}</div>`}
      <div class="taxonomy-switch">
        <button class="btn small ${mode==='knowledge'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="knowledge">按知识板块</button>
        <button class="btn small ${mode==='textbook'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="textbook">${code==='YY'?'按文章类型':'按课本目录'}</button>
        <span class="footnote">${mode==='knowledge' ? (code==='YY' ? '听力 / 阅读 / 七选五 / 完形 / 语法 / 应用文 / 读后续写' : '无机化学 / 有机化学、力学 / 电磁学这类分法') : (code==='YY' ? '记叙 / 说明 / 议论 / 应用文 / 读后续写，按语篇类型' : '人教A版 / 人教版 / 统编版，按册—章—节')}</span>
      </div>`, ''));
  return `
  <section class="page subject-page">
    <div class="subject-head">
      <div class="subject-head-lead"><div class="kicker">知识库 · 学科</div><h1>${esc(name)}</h1><span class="subject-sub" data-ex>${boards.length} 个知识板块 · ${cards} 张卡；以教材章节为骨架，方法挂到章节里用，专题把板块与题型串起来；考法与答题格式在考试资料栏。</span></div>
      <div class="subject-head-acts">${reciteN ? `<button class="btn small" data-action="subject-focus" data-sec="recite">必背 ${reciteN}</button>` : ''}<span class="pill teal">${boards.length} 板块</span><span class="pill violet">考试栏可查</span><button class="btn ghost small" data-action="subject-focus" data-sec="topics">本科专题</button><a class="btn ghost small" href="#subject/${esc(code)}/exam">考试资料 →</a><a class="btn ghost small" href="#figures/${esc(code)}">本科配图 →</a><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div>
    </div>
    <div class="subject-bar">
      <div class="subject-tabs">${Object.entries(SUBJECT_CODE).map(([c,n]) => `<button class="${c===code?'on':''}" data-action="open-subject" data-subject="${c}">${n}</button>`).join('')}</div>
      <div class="secbar">
        <span class="secbar-k">只看</span>
        <button class="chip ${focus==='all'?'on':''}" data-action="subject-focus" data-sec="all">全部</button>
        ${avail.map(x => `<button class="chip ${focus===x.k?'on':''}" data-action="subject-focus" data-sec="${x.k}">${esc(x.n)}</button>`).join('')}
      </div>
    </div>
    <div class="subject-secs">${secs.join('')}</div>
  </section>`;
}

(function (WB) {
  'use strict';
  const manifest = { id: 'subject', title: '学科', route: '#subject', kind: 'view', styleSlot: 'K1', version: '1.0.0' };
  function showReciteTab(pane, name){
    if (!pane) return;
    const btns = Array.from(pane.querySelectorAll('.rtab'));
    if (!btns.length) return;
    const target = btns.find(b => b.dataset.tab === name) || btns[0];
    btns.forEach(b => {
      const on = b === target;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    pane.querySelectorAll('.rtab-pane').forEach(p => { p.hidden = p.dataset.rtab !== target.dataset.tab; });
  }
  function fmtAudioTime(sec){
    if (!isFinite(sec) || sec < 0) return '--:--';
    const s = Math.floor(sec);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function syncAudio(box){
    if (!box) return;
    const audio = box.querySelector('[data-recite-audio-el]');
    if (!audio) return;
    const btn = box.querySelector('[data-action="recite-audio-toggle"]');
    const seek = box.querySelector('[data-audio-seek]');
    const time = box.querySelector('[data-audio-time]');
    const pct = box.querySelector('[data-audio-pct]');
    const dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const cur = Math.min(audio.currentTime || 0, dur || 0);
    const playing = !audio.paused && !audio.ended;
    const ratio = dur ? Math.min(1, cur / dur) : 0;
    if (btn) {
      const label = playing ? '⏸ 暂停' : '▶ 播放';
      if (btn.textContent !== label) btn.textContent = label;
      const al = playing ? '暂停朗读音频' : '播放朗读音频';
      if (btn.getAttribute('aria-label') !== al) btn.setAttribute('aria-label', al);
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    }
    box.classList.toggle('is-playing', playing);
    if (seek) {
      const canSeek = dur > 0 && audio.seekable && audio.seekable.length > 0 && audio.seekable.end(0) > 0;
      seek.disabled = !canSeek;
      const tip = canSeek ? '拖动调整朗读进度' : '当前静态服务不支持拖动，仅显示进度';
      if (seek.title !== tip) seek.title = tip;
      if (document.activeElement !== seek || !canSeek) seek.value = String(ratio * 100);
    }
    if (time) time.textContent = fmtAudioTime(cur) + ' / ' + (dur ? fmtAudioTime(dur) : '--:--');
    if (pct) pct.textContent = Math.round(ratio * 100) + '%';
  }
  function initReciteAudio(root){
    root.querySelectorAll('[data-recite-audio]').forEach(box => {
      const audio = box.querySelector('[data-recite-audio-el]');
      if (!audio || box.__audioBound) return;
      box.__audioBound = true;
      audio.addEventListener('loadedmetadata', () => syncAudio(box));
      audio.addEventListener('durationchange', () => syncAudio(box));
      audio.addEventListener('timeupdate', () => syncAudio(box));
      audio.addEventListener('play', () => syncAudio(box));
      audio.addEventListener('playing', () => syncAudio(box));
      audio.addEventListener('pause', () => syncAudio(box));
      audio.addEventListener('ended', () => { try { audio.currentTime = 0; } catch (e) {} syncAudio(box); });
      audio.addEventListener('error', () => syncAudio(box));
      syncAudio(box);
    });
  }
  function pauseAllReciteAudio(except){
    document.querySelectorAll('[data-recite-audio]').forEach(box => {
      const audio = box.querySelector('[data-recite-audio-el]');
      if (audio && audio !== except && !audio.paused) { try { audio.pause(); } catch (e) {} syncAudio(box); }
    });
  }
  function toggleAudio(el){
    const box = el && el.closest ? el.closest('[data-recite-audio]') : null;
    if (!box) return;
    const audio = box.querySelector('[data-recite-audio-el]');
    if (!audio) return;
    if (audio.paused) {
      pauseAllReciteAudio(audio);
      if (window.WBReader && typeof WBReader.state === 'function' && WBReader.state().active) {
        try { WBReader.stop({ silent: true }); } catch (e) {}
      }
      if (audio.ended || (isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - 0.05)) { try { audio.currentTime = 0; } catch (e) {} }
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => { syncAudio(box); if (typeof toast === 'function') toast('朗读音频无法播放：检查文件是否在本机'); });
    } else {
      try { audio.pause(); } catch (e) {}
    }
    syncAudio(box);
  }
  function pickRecite(el){
    const title = decodeURIComponent(el.dataset.title || '');
    const sec = el.closest('.bibei-section');
    if (!sec) return;
    window.__reciteSel = title;
    sec.querySelectorAll('.recite-pick').forEach(b => {
      const on = b === el;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    sec.querySelectorAll('.recite-pane').forEach(p => {
      const on = p.dataset.title === el.dataset.title;
      p.hidden = !on;
      if (!on) {
        p.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch (e) {} });
        p.querySelectorAll('[data-recite-audio]').forEach(syncAudio);
      }
      if (on) {
        const first = p.querySelector('.rtab');
        showReciteTab(p, first ? first.dataset.tab : 'text');
        const audio = p.querySelector('[data-recite-audio-el]');
        if (audio) {
          audio.preload = 'metadata';
          if (audio.readyState === 0) { try { audio.load(); } catch (e) {} }
        }
        p.querySelectorAll('[data-recite-audio]').forEach(syncAudio);
      }
    });
  }
  function applyReciteSearch(sec){
    if (!sec) return;
    const input = sec.querySelector('[data-recite-search]');
    const q = String(input ? input.value : '').trim().toLowerCase();
    const picks = Array.from(sec.querySelectorAll('.recite-pick'));
    let shown = 0;
    picks.forEach(p => {
      const ok = !q || String(p.dataset.search || '').includes(q);
      p.hidden = !ok;
      if (ok) shown += 1;
    });
    const count = sec.querySelector('[data-recite-count]');
    const unit = sec.dataset.reciteUnit || '篇';
    if (count) count.textContent = q ? `显示 ${shown} / ${picks.length} ${unit}` : `共 ${picks.length} ${unit}`;
    const empty = sec.querySelector('[data-recite-empty]');
    if (empty) empty.hidden = shown !== 0;
  }
  function clearRecite(sec, input){
    if (!sec) return;
    const allChip = sec.querySelector('[data-action="bibei-filter"][data-filter="all"]');
    if (allChip && !allChip.classList.contains('on')) { allChip.click(); return; }
    if (input) { input.value = ''; applyReciteSearch(sec); input.focus(); }
  }
  function bindRecite(root){
    if (!root || root.__reciteBound) return;
    root.__reciteBound = true;
    root.addEventListener('input', e => {
      const input = e.target && e.target.closest ? e.target.closest('[data-recite-search]') : null;
      if (input) applyReciteSearch(input.closest('.bibei-section'));
      const seek = e.target && e.target.closest ? e.target.closest('[data-audio-seek]') : null;
      if (seek) {
        const box = seek.closest('[data-recite-audio]');
        const audio = box && box.querySelector('[data-recite-audio-el]');
        if (audio && !seek.disabled && audio.seekable && audio.seekable.length > 0 && isFinite(audio.duration) && audio.duration > 0) {
          try { audio.currentTime = audio.duration * (Number(seek.value) || 0) / 100; } catch (e) {}
        }
        if (box) syncAudio(box);
      }
    });
    root.addEventListener('click', e => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-recite-clear]') : null;
      if (!btn) return;
      const sec = btn.closest('.bibei-section');
      clearRecite(sec, sec ? sec.querySelector('[data-recite-search]') : null);
    });
  }
  function mount(root) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    const focus = window.__reciteFocusTitle || '';
    root.innerHTML = viewSubject();
    bindRecite(root);
    initReciteAudio(root);
    if (typeof window.syncReaderButtons === 'function') window.syncReaderButtons();
    if (focus) {
      window.__reciteFocusTitle = '';
      const pane = root.querySelector('.recite-pane:not([hidden])');
      if (pane && typeof pane.scrollIntoView === 'function') pane.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }
  function unmount(root) {
    if (!root) return;
    root.querySelectorAll('audio').forEach(a => { try { a.pause(); } catch (e) {} });
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.reciteUi = { pick: pickRecite, tab: el => showReciteTab(el.closest('.recite-pane'), el.dataset.tab), showTab: showReciteTab, toggleAudio, syncAudio, pauseAllAudio: pauseAllReciteAudio };
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
