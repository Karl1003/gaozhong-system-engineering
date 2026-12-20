function subjectMethodsHtml(code){
  const pack = ((DATA.methods || {}).subjectMethods || []).find(p => p.code === code);
  if (!pack || !(pack.items || []).length) {
    return `<div class="card"><div class="kicker">本科方法</div><h3>本科应试方法待补</h3><p class="footnote">正在按《高中思想方法导引》分册抽取，到位一科上线一科；系统工程那套判定器留在「方法」总页，不占学科位置。</p></div>`;
  }
  return `
    <div class="grid g3">
      ${pack.items.map(m => `<div class="card">
        <div class="top"><span class="pill teal">应试</span><span class="pill">${esc(m.sourcePage || '出处待核')}</span></div>
        <h3>${esc(m.name)}</h3>
        <p class="footnote" style="margin:6px 0">${esc(m.oneLine || '')}</p>
        <div class="meta"><span>${(m.steps || []).slice(0, 4).map(esc).join(' · ')}</span></div>
        <p class="footnote" style="margin:8px 0 0;color:var(--amber)">用在：${esc((m.useIn || []).join('；'))}</p>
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
      <div><div class="kicker">知识库 · 学科</div><h1>逻辑与思维</h1><div class="sub" data-ex>它不是第七门考试科目，是每科都要用的工具：${logic.length} 套逻辑方法＋${think.length} 套思维方式。本体属建设区（法依程式）的判据库，这里是平时的练法入口。</div></div>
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
  return `<div class="grid g3">${list.map(l => `<button class="card hover lab-card" data-action="open-lab" data-id="${esc(l.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
      <div class="top"><span class="pill blue">实验卡</span></div>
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
function tplFullHtml(t){
  const notes = t.notes || [];
  const key = t.id;
  const grams = t.gram || [];
  return `<details class="bibei-card" data-bibei-title="${encodeURIComponent(t.title || '')}">
    <summary>
      <b>${esc(t.title)}</b>
      <span class="bc-hook">${esc(t.hook || '')}</span>
      <span class="bc-meta">${notes.length} 注释 · ${grams.length} 句式${t.audio ? ' · 有朗读' : ''}</span>
      <span class="bc-state">${recitePill(t)}${reciteBtn(t)}<button class="btn ghost small" data-action="speak-tpl" data-title="${encodeURIComponent(t.title || '')}">▶ 朗读</button></span>
    </summary>
    <div class="bc-body">
      ${notes.length ? `<details class="bibei-notes">
        <summary>注释 ${notes.length} 条 · 点原文带下划线的词，会跳到这条</summary>
        <ol class="note-list">${notes.map((n, i) => `<li id="n-${esc(key)}-${i}"><b>${esc(n.w)}</b>${esc(n.d)}</li>`).join('')}</ol>
      </details>` : ''}
      <div class="bibei-text">${(t.text || []).map(p => `<p>${glossify(p, notes, key)}</p>`).join('')}</div>
      ${t.audio ? `<div class="bibei-audio"><audio controls preload="none" src="${esc(t.audio)}"></audio><span class="footnote">朗读样例（豆包 TTS，逐篇批量补）</span></div>` : ''}
      ${(t.trans || []).length ? `<details class="bibei-more"><summary>译文</summary><div class="bibei-trans">${t.trans.map(p => `<p>${esc(p)}</p>`).join('')}</div></details>` : ''}
      ${grams.length ? `<details class="bibei-more"><summary>特殊句式与翻译考点 ${grams.length} 条</summary>
        <div class="bibei-gram">${grams.map(g => `<div class="gram-row"><div class="gq">${esc(g.q)}</div><div class="gk">${esc(g.g)}</div><div class="gx">${esc(g.x)}</div></div>`).join('')}</div>
      </details>` : ''}
      ${(t.items || []).length ? `<ul class="tpl-list">${t.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
    </div>
  </details>`;
}
function tplStubHtml(t){
  const kind = t.kind || '';
  return `<div class="card tpl-card">
    <div class="top"><span class="pill ${kind === '背诵' ? 'amber' : 'teal'}">${esc(kind)}</span></div>
    <h3>${esc(t.title)}</h3>
    <p class="footnote">${esc(t.hook || '')}</p>
    <ul class="tpl-list">${(t.items || []).map(i => `<li>${esc(i)}</li>`).join('')}</ul>
    ${t.todo ? `<p class="footnote tpl-todo">${esc(t.todo)}</p>` : ''}
  </div>`;
}
function tplStubCard(t){
  return `<details class="bibei-card" data-bibei-title="${encodeURIComponent(t.title || '')}">
    <summary>
      <b>${esc(t.title)}</b>
      <span class="bc-hook">${esc(t.hook || '')}</span>
      <span class="bc-meta">${(t.items || []).length} 条抓手</span>
      <span class="bc-state">${recitePill(t)}${reciteBtn(t)}</span>
    </summary>
    <div class="bc-body">
      <ul class="tpl-list">${(t.items || []).map(i => `<li>${esc(i)}</li>`).join('')}</ul>
      ${t.todo ? `<p class="footnote tpl-todo">${esc(t.todo)}</p>` : ''}
    </div>
  </details>`;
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
    const subjName = (typeof SUBJECT_CODE !== 'undefined' && SUBJECT_CODE[code]) || code;
    const unit = isEn ? '组' : '篇';
    const filters = ['all', 'due', 'done'];
    const active = filters.includes(window.__bibeiFilter) ? window.__bibeiFilter : 'all';
    const due = list.filter(reciteDue);
    const done = list.filter(t => reciteOf(t));
    const total = list.length;
    const pct = total ? Math.round(done.length / total * 100) : 0;
    const shown = active === 'due' ? due : active === 'done' ? done : list;
    const ordered = shown.slice().sort((a, b) => (reciteDue(a) ? 0 : 1) - (reciteDue(b) ? 0 : 1));
    const voice = typeof voiceBarHtml === 'function' ? voiceBarHtml() : '';
    const guide = `<div class="card recite-guide">
      <div class="recite-guide-steps">
        <div><b>① 先读顺</b><span>${isEn ? '逐句朗读英文句块，注意语调与连读。' : '展开原文，点带下划线的词看注释，点「朗读」听一遍。'}</span></div>
        <div><b>② 合上复述</b><span>${isEn ? '看中文场景提示，自己说出对应英文句块。' : '看一句译文或抓手，自己背出原文，卡住的地方再点开。'}</span></div>
        <div><b>③ 点我已背</b><span>能独立背下来后点「已背」，到期的${isEn ? '句块' : '篇目'}会自动排到最前。</span></div>
      </div>
      <div class="recite-progress"><span style="width:${pct}%"></span></div>
      <div class="recite-guide-foot"><span>已背 ${done.length} / ${total} ${unit}（工作台已收录，完整必背清单见「考试」）</span><span>${due.length ? '先从「今天该背」开始' : '今天全部背过，明天再来'}</span></div>
    </div>`;
    const toolbar = `<div class="recite-toolbar">
      <div class="chip-row">
        <button class="chip ${active === 'all' ? 'on' : ''}" data-action="bibei-filter" data-filter="all">全部 ${total}</button>
        <button class="chip ${active === 'due' ? 'on' : ''}" data-action="bibei-filter" data-filter="due">今天该背 ${due.length}</button>
        <button class="chip ${active === 'done' ? 'on' : ''}" data-action="bibei-filter" data-filter="done">已背 ${done.length}</button>
      </div>
      <span class="footnote">按 1 / 2 / 4 / 7 / 15 天推下一次；状态存在本机。这一栏属于解行相应 · ${esc(subjName)}必背；高考必背清单见「考试」分栏。</span>
    </div>`;
    return `<div class="bibei-section">${guide}${voice ? `<div class="card recite-voice">${voice}</div>` : ''}${code === 'YW' ? grammarHtml() : ''}${toolbar}
      <div class="recite-list bibei-list">${ordered.length ? ordered.map(t => t.text ? tplFullHtml(t) : tplStubCard(t)).join('') : '<div class="card recite-empty"><b>这个筛选下没有篇目</b><span>切到「全部」看所有必背篇目。</span></div>'}</div></div>`;
  }
  return `<div class="grid g2">${list.map(tplStubHtml).join('')}</div>`;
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
        <div class="sub" data-ex>${esc(l.ch)} · 只收必修一必做实验</div></div>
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
function viewSubject(){
  const code = state.subjectPage || 'SX';
  if (code === 'LJ') return viewLogicSubject();
  const name = SUBJECT_CODE[code] || '数学';
  const boards = subjectBoards(code).sort((a,b) => String(a.id).localeCompare(String(b.id)));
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
  if (labN) avail.push({k:'labs',n:'实验卡'});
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
    if (reciteN && only('recite')) secs.push(secBlock(code, 'recite', '必背', reciteN + (code === 'YY' ? ' 组 · 应用文与读后续写句块' : ' 篇 · 原文、注释、译文、句式考点'), () => tplsHtml(code, '背诵'), ''));
    if (writeN && only('write')) secs.push(secBlock(code, 'write', code === 'YW' ? '作文' : '应用文与续写', writeN + ' 类 · 只收必修一考法', () => tplsHtml(code, code === 'YW' ? '作文' : '应用文'), ''));
    if (readN && only('read')) secs.push(secBlock(code, 'read', '阅读题型模板', readN + ' 类 · 先按题型看怎么答', () => tplsHtml(code, '阅读'), ''));
    if (ansN && only('answer')) secs.push(secBlock(code, 'answer', '答题模板', ansN + ' 个题型 · 三步、模板句、例题、要点', () => answerBankHtml(code), ''));
  }
  if (only('tax')) secs.push(secBlock(code, 'tax', mode === 'textbook' ? (code === 'YY' ? '按文章类型' : '按课本目录') : '知识板块', mode === 'textbook' ? '按册、章、节定位；点节看卡片或篇目' : boards.length + ' 个板块 · 点板块看卡片；右上角 ☆ 固定到总览',
    () => `${mode === 'textbook' ? textbookTreeHtml(code) : `<div class="grid g4">${boards.length ? boards.map(boardPageCard).join('') : `<div class="card"><h3>本科目板块待建</h3><p class="footnote">卡片尚未归入板块，先在解行相应看总台。</p></div>`}</div>`}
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
  function focusBibei(root){
    const title = window.__reciteFocusTitle || '';
    if (!title) return;
    window.__reciteFocusTitle = '';
    const item = root.querySelector(`details.bibei-card[data-bibei-title="${encodeURIComponent(title)}"]`);
    if (!item) return;
    item.open = true;
    const notes = item.querySelector('details.bibei-notes');
    if (notes) notes.open = true;
    if (typeof item.scrollIntoView === 'function') item.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function mount(root) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = viewSubject();
    focusBibei(root);
  }
  function unmount(root) {
    if (!root) return;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
