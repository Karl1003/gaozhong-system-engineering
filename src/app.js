const DEFAULT_PINS = ['p:knowledge', 'p:toolbox', 'p:build'];
const DEFAULT_TASKS = [];
const SUBJECT_ORDER = ['全部','语文','数学','英语','物理','化学','生物'];
const SUBJECT_CODE = {YW:'语文',SX:'数学',YY:'英语',WL:'物理',HX:'化学',SW:'生物',LJ:'逻辑与思维'};
const SUBJECT_CODE_BY_NAME = Object.fromEntries(Object.entries(SUBJECT_CODE).map(([code,name]) => [name, code]));
const TEMPLATE_LABEL = {concept:'概念板',method:'方法板',problem:'题型板',experiment:'实验板',reading:'阅读板',writing:'写作板'};
const SUBTABLES = (DATA.subtables && DATA.subtables.subtables) || [];
const SUBTABLE_MASTER = (DATA.subtables && DATA.subtables.master) || {stats:[]};
const STATUS_LABEL = {active:'在用',reference:'参考',draft:'草稿',archived:'归档'};
const SHADOW = {};
const ROUTE_KEY = 'xy-knowledge-routes-v2';
const LEGACY_ROUTE_KEY = 'xy-knowledge-route-v1';
const PILOT_IDS = Object.keys(SHADOW);
const METHOD_FOR_BOARD = {concept:'se.five-step',method:'se.three-knives',problem:'se.six-questions',reading:'logic.eight-ring',writing:'se.seven-elements',experiment:'se.v-model'};
const METHOD_FOR_BOARD_OVERRIDE = {'YY-B08':'logic.four-laws'};
function defaultRoutes(){ return Object.fromEntries(PILOT_IDS.map(id => [id, 'canonical'])); }
function loadRoutes(){
  const routes = defaultRoutes();
  try {
    const raw = localStorage.getItem(ROUTE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        for (const id of PILOT_IDS) if (saved[id] === 'canonical' || saved[id] === 'legacy') routes[id] = saved[id];
      }
      return routes;
    }
    if (localStorage.getItem(LEGACY_ROUTE_KEY) === 'canonical') for (const id of PILOT_IDS) routes[id] = 'canonical';
  } catch(e){}
  return routes;
}
function saveRoutes(){ try { localStorage.setItem(ROUTE_KEY, JSON.stringify(state.routes)); } catch(e){} }
function routeOf(id){ return state.routes[id] === 'canonical' ? 'canonical' : 'legacy'; }
function routeSummary(){
  const vals = PILOT_IDS.map(id => routeOf(id));
  const canonical = vals.filter(v => v === 'canonical').length;
  return canonical === 0 ? '旧库' : canonical === vals.length ? '影子' : '混合';
}
const KIND_LABEL = {diverge:'想全',structure:'拆清',validate:'验收'};
const KIND_COLOR = {diverge:'violet',structure:'blue',validate:'teal'};
const GROUP_LABEL = {entry:'入口',lab:'实验室',learning:'学习',calculation:'计算',text:'文本',efficiency:'效率',logic:'逻辑',ai:'AI'};
const state = {
  view: 'today', subject: '全部', toolGroup: '全部', methodKind: '全部',
  q: '', searchIndex: -1, searchHits: [], boardFocus: '', tasks: loadTasks(), methodCursor: 0, routes: loadRoutes(), pins: loadPins(), review: loadReview(), recite: loadRecite(),
  periodic: {category:'all', focus:false, q:''}, knowledgeSub: null, subjectPage: null, boardPage: null, cardPage: null, floatTool: null, toolInline: null, toolGraphView: '', subjectMode: 'textbook', subView: null, labPage: null, secFocus: 'all', figuresCode: ''
};
function safeParse(raw, fallback){ try { const v = JSON.parse(raw); return v == null ? fallback : v; } catch(e){ return fallback; } }
function loadTasks(){
  const saved = safeParse(localStorage.getItem(TASK_KEY), null);
  if (Array.isArray(saved)) return saved.map(t => ({...t, day: t.day || wbTodayKey(), done: !!t.done}));
  return DEFAULT_TASKS.map(t => ({...t, done:false}));
}
function saveTasks(){ try { localStorage.setItem(TASK_KEY, JSON.stringify(state.tasks)); } catch(e){} }
const PERIODIC = DATA.periodic || {elements:[], categories:[]};
const PERIODIC_BY_Z = new Map((PERIODIC.elements || []).map(e => [e.z, e]));
const PERIODIC_CAT = Object.fromEntries((PERIODIC.categories || []).map(c => [c.id, c]));
function hexA(hex, a){
  const h = String(hex || '#94a3b8').replace('#','');
  const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  const v = parseInt(n, 16);
  return `rgba(${(v>>16)&255},${(v>>8)&255},${v&255},${a})`;
}
function periodicCat(e){
  return PERIODIC_CAT[e && e.cat] || {label:'其他', color:'#94a3b8'};
}
function periodicSearchText(e){
  return [e.z, e.symbol, e.name, e.config, e.shellText, (e.valence||[]).join(' '),
    (e.species||[]).map(c => c.formula + c.name + c.category).join(' '),
    (e.equations||[]).map(q => q.eq + (q.ionic || '')).join(' '), e.summary, (periodicCat(e).label || '')].join(' ').toLowerCase();
}
function periodicCell(e){
  const c = periodicCat(e);
  return `<button class="periodic-cell ${e.focus ? 'is-focus' : ''}" data-action="element-open" data-z="${e.z}" data-cat="${esc(e.cat)}" data-focus="${e.focus ? '1' : '0'}" data-search="${esc(periodicSearchText(e))}" style="--x:${e.x};--y:${e.y};--cat:${c.color};--soft:${hexA(c.color,.16)};--d:${(e.z % 36) * 8}ms" title="${esc(e.name + ' ' + e.symbol + ' · ' + e.z + ' 号' + (e.focus ? ' · 高中重点' : ''))}" aria-label="${esc(e.name + ' ' + e.symbol + '，原子序数 ' + e.z)}"><span class="pc-z">${e.z}</span><b>${esc(e.symbol)}</b><span class="pc-name">${esc(e.name)}</span></button>`;
}
function bohrSvg(e){
  const c = periodicCat(e).color;
  const shells = e.shells || [];
  const cx = 125, cy = 125, minR = 30, maxR = 106;
  const step = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;
  const groups = shells.map((n, i) => {
    const r = shells.length === 1 ? 74 : minR + step * i;
    let dots = '';
    for (let j = 0; j < n; j++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * j) / n;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      dots += `<circle class="electron" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n > 18 ? 1.7 : 2.3}"/>`;
    }
    return `<g class="shell-orbit" style="animation-duration:${18 + i * 5}s"><circle class="bohr-shell" cx="${cx}" cy="${cy}" r="${r.toFixed(1)}"/>${dots}</g>`;
  }).join('');
  return `<svg class="bohr-svg" viewBox="0 0 250 250" role="img" aria-label="${esc(e.name)}原子结构示意图" style="--cat:${c}"><circle class="bohr-nucleus" cx="125" cy="125" r="13"/><text class="bohr-nucleus-text" x="125" y="129">+${e.z}</text>${groups}</svg>`;
}
function elementFact(label, value){
  return `<div class="element-fact"><span>${esc(label)}</span><b>${esc(value || '—')}</b></div>`;
}
function openElement(z){
  const e = PERIODIC_BY_Z.get(Number(z));
  if (!e) return;
  const c = periodicCat(e);
  const idx = PERIODIC.elements.findIndex(x => x.z === e.z);
  const prev = PERIODIC.elements[(idx - 1 + PERIODIC.elements.length) % PERIODIC.elements.length];
  const next = PERIODIC.elements[(idx + 1) % PERIODIC.elements.length];
  const n = Math.max(0, Math.round(parseFloat(String(e.mass || '').replace(/[^0-9.]/g, '')) || e.z) - e.z);
  const temp = (k, cText) => k ? `${k} K${cText != null ? ' / ' + cText + ' ℃' : ''}` : '—';
  const year = e.year === 'Ancient' ? '古代' : (e.year ? e.year + ' 年' : '未知');
  const valences = (e.valence || []).length
    ? e.valence.map(v => `<span>${esc(v)}</span>`).join('')
    : '<span>无常见化合价</span>';
  const species = (e.species || []).length
    ? `<div class="element-compounds">${e.species.map(x => `<div class="element-compound"><b>${esc(x.formula)}</b><small>${esc(x.name)} · ${esc(x.category)}</small></div>`).join('')}</div>`
    : '<p class="footnote">高中阶段不要求掌握该元素的常见物质；这里不生成未核对的卡片。</p>';
  const equations = (e.equations || []).length
    ? `<div class="element-equations">${e.equations.map((q, i) => `<div class="equation-row"><i>${i + 1}</i><div><code>${esc(q.eq)}</code>${q.ionic ? `<em>${esc(q.ionic)}</em>` : `<small>${esc(q.ionicWhy)}</small>`}${q.pit ? `<small>${esc(q.pit)}</small>` : ''}</div></div>`).join('')}</div>`
    : '<p class="footnote">该元素在高中阶段不要求反应方程；这里不生成未核对的方程式。</p>';
  const relations = (e.relations || []).length
    ? `<h3>关联元素 / 化合物</h3><div class="element-chip-row">${e.relations.map(x => `<span>${esc(x)}</span>`).join('')}</div>`
    : '';
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="element-detail" style="--cat:${c.color};--soft:${hexA(c.color,.14)}">
      <div class="element-detail-head">
        <div class="element-symbol-box"><span>${e.z}</span><b>${esc(e.symbol)}</b><small>${esc(e.name)}</small></div>
        <div>
          <div class="kicker" style="color:${c.color}">${esc(c.label)} · 第 ${e.period} 周期 · ${esc(e.groupLabel)}</div>
          <h2>${esc(e.name)} <em>${esc(e.symbol)}</em></h2>
          <p>${esc(e.summary)}</p>
          <div class="hero-meta"><span class="pill">原子序数 ${e.z}</span><span class="pill">${esc(e.block)} 区</span>${e.radioactive ? '<span class="pill amber">放射性</span>' : ''}${e.focus ? '<span class="pill teal">高中重点</span>' : ''}</div>
        </div>
      </div>
      <h3>原子结构</h3>
      <div class="element-structure">
        ${bohrSvg(e)}
        <div class="shell-readout">
          <b>${esc(e.symbol)} · ${e.z} 个质子</b>
          <div class="footnote">中子约 ${n} 个 · ${esc(e.state || '状态未知')}</div>
          <code>电子层：${esc(e.shellText)}</code>
          <code>排布式：${esc(e.config || '—')}</code>
        </div>
      </div>
      <div class="element-facts">
        ${elementFact('相对原子质量', e.mass)}
        ${elementFact('电负性', e.electronegativity)}
        ${elementFact('熔点', temp(e.melting, e.meltingC))}
        ${elementFact('沸点', temp(e.boiling, e.boilingC))}
        ${elementFact('密度', e.density ? e.density + ' g/cm³' : '—')}
        ${elementFact('发现', year)}
      </div>
      <h3>高中重点</h3>
      <div class="element-callout">${esc(e.highSchool)}</div>
      <h3>常见化合价</h3>
      <div class="element-chip-row">${valences}</div>
      <h3>常见物质与分类</h3>
      ${species}
      <h3>常见反应与离子方程式</h3>
      ${equations}
      ${relations}
      <div class="element-nav">
        <button data-action="element-step" data-z="${prev.z}">← ${prev.z} ${esc(prev.symbol)}</button>
        <button data-action="element-step" data-z="${next.z}">${next.z} ${esc(next.symbol)} →</button>
      </div>
      <p class="footnote" style="margin-top:12px">基础数据：PubChem；高中整理：本机。未收录的反应不生成，避免编造。</p>
      <div class="actions"><button class="btn" data-action="close-drawer">回到周期表</button></div>
    </div>
  `);
}
function applyPeriodicFilter(){
  const q = (state.periodic.q || '').trim().toLowerCase();
  const cat = state.periodic.category || 'all';
  const focus = !!state.periodic.focus;
  let visible = 0;
  document.querySelectorAll('#periodicGrid .periodic-cell').forEach(el => {
    const ok = (!q || (el.dataset.search || '').includes(q))
      && (cat === 'all' || el.dataset.cat === cat)
      && (!focus || el.dataset.focus === '1');
    el.classList.toggle('is-dim', !ok);
    if (ok) visible++;
  });
  const out = document.getElementById('periodicCount');
  if (out) out.textContent = `${visible} / 118`;
}
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function todayText(){
  const d = new Date();
  return d.toLocaleDateString('zh-CN', {year:'numeric', month:'long', day:'numeric', weekday:'long'});
}
function nowMinutes(){ return new Date().getHours() * 60 + new Date().getMinutes(); }
function methodById(id){ return DATA.methods.methods.find(m => m.id === id); }
function boardById(id){ return DATA.boards.boards.find(b => b.id === id); }
function toolById(id){ return DATA.tools.tools.find(t => t.id === id); }
function buildBoardList(){
  const map = new Map();
  (DATA.sections.sections || []).forEach(s => { if (!map.has(s.boardId)) map.set(s.boardId, { id:s.boardId, name:s.boardName }); });
  return [...map.values()].sort((a,b) => a.id.localeCompare(b.id));
}
function pinMeta(key){
  if (!key || typeof key !== 'string') return null;
  const i = key.indexOf(':');
  if (i < 0) return null;
  const kind = key.slice(0, i), id = key.slice(i + 1);
  if (kind === 'p') {
    const products = {
      knowledge: { label:'产品入口', title:'解行相应', meta:`${COUNT.boards} 板块 · ${COUNT.cards.toLocaleString('zh-CN')} 张知识卡（全库 ${COUNT.cardsTotal.toLocaleString('zh-CN')}）· 题库 ${COUNT.quiz.toLocaleString('zh-CN')} 道`, action:'open-knowledge' },
      toolbox: { label:'产品入口', title:'巧传成范', meta:`${COUNT.tools} 工具 · 六科本科视图归解行相应`, action:'open-toolbox' },
      build: { label:'产品入口', title:'法依程式', meta:`${COUNT.buildPanes} 面板 · ${COUNT.buildTables} 表 · ${COUNT.buildBoards} 板块`, action:'open-build' }
    };
    return products[id] ? { ...products[id], kind, id, key } : null;
  }
  if (kind === 's') {
    const def = SUBVIEW_DEFS[id]; if (!def) return null;
    return { label:'解行相应 · 本科视图', title:def.name, meta:`${def.scope.length} 科可用 · 页内路由`, action:'open-subview', kind, id, key, code:SUBVIEW_HOME[id] || 'SX' };
  }
  if (kind === 'g' && id === 'periodic') {
    return null;
  }
  if (kind === 'b') {
    const b = boardById(id); if (!b) return null;
    return { label:'解行相应 · 板块', title:b.title, meta:`${b.subject} · ${b.count} 张卡`, action:'open-board', kind, id, key };
  }
  if (kind === 't') {
    if (id === 'logic') return null;
    const t = toolById(id); if (!t) return null;
    return { label:'巧传成范 · 工具', title:t.title, meta:`${GROUP_LABEL[t.group] || t.group} · ${STATUS_LABEL[t.status] || t.status}`, action:'open-tool', kind, id, key };
  }
  if (kind === 'd') {
    const b = buildBoardList().find(x => x.id === id); if (!b) return null;
    const secs = DATA.sections.sections.filter(x => x.boardId === id).length;
    const tabs = DATA.tables.tables.filter(x => x.boardId === id).length;
    return { label:'法依程式 · 板块', title:b.name, meta:`${secs} 节 · ${tabs} 表`, action:'open-build-board', kind, id, key };
  }
  return null;
}
function loadPins(){
  const saved = safeParse(localStorage.getItem(PIN_KEY), null);
  if (Array.isArray(saved)) return [...new Set(saved.filter(k => !!pinMeta(k)))];
  return [...DEFAULT_PINS];
}
function savePins(){ try { localStorage.setItem(PIN_KEY, JSON.stringify(state.pins)); } catch(e){} }
function pinTileHtml(key){
  const p = pinMeta(key); if (!p) return '';
  return `<div class="pin-tile" data-action="${p.action}" ${p.kind === 'p' || p.kind === 'g' ? '' : p.kind === 's' ? `data-code="${esc(p.code || 'SX')}" data-view="${esc(p.id)}"` : `data-id="${esc(p.id)}"`} role="button" tabindex="0">
    <div class="pin-top"><span>${esc(p.label)}</span><button class="pin-x" data-action="unpin" data-pin="${esc(key)}" title="从总览移除">×</button></div>
    <b>${esc(p.title)}</b>
    <small>${esc(p.meta)}</small>
  </div>`;
}
function pinGridHtml(){
  if (!state.pins.length) return `<div class="pin-empty"><b>总览快捷为空</b><span>从产品、本科视图、板块或工具里固定入口，只显示你常用的。</span><button class="btn ghost small" data-action="manage-pins">选择入口</button></div>`;
  return state.pins.map(pinTileHtml).join('');
}
function refreshPinDock(){
  const dock = document.getElementById('pinDockInner');
  if (dock) dock.innerHTML = pinGridHtml();
  const count = document.getElementById('pinCount');
  if (count) count.textContent = `${state.pins.length} 项`;
  const inline = document.getElementById('pinCountInline');
  if (inline) inline.textContent = `${state.pins.length} 项`;
  const managerCount = document.getElementById('pinManagerCount');
  if (managerCount) managerCount.textContent = state.pins.length;
}
function setPin(key, on){
  if (!pinMeta(key)) return;
  if (on && !state.pins.includes(key)) state.pins.push(key);
  if (!on) state.pins = state.pins.filter(k => k !== key);
  state.pins = [...new Set(state.pins)];
  savePins();
  refreshPinDock();
  document.querySelectorAll('[data-pin]').forEach(el => {
    const on = state.pins.includes(el.dataset.pin);
    if (el.matches('input[type="checkbox"]')) {
      el.checked = on;
      el.closest('.pin-row')?.classList.toggle('on', on);
    } else if (el.dataset.pinIcon === '1') {
      el.textContent = on ? '★' : '☆';
      el.classList.toggle('on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    } else if (el.dataset.action === 'toggle-pin') {
      el.textContent = el.dataset.pinShort ? (on ? '取消总览' : '固定总览') : (on ? '取消总览固定' : '固定到总览');
    }
  });
}
function pinToggleHtml(key){
  return `<button class="btn ghost" data-action="toggle-pin" data-pin="${esc(key)}">${state.pins.includes(key) ? '取消总览固定' : '固定到总览'}</button>`;
}
function methodOfDay(){
  const list = DATA.methods.methods;
  const day = Math.floor(Date.now() / 86400000);
  return list[(day + state.methodCursor) % list.length];
}
function progress(){
  const day = wbTodayKey(), list = state.tasks.filter(t => (t.day || day) === day), done = list.filter(t => t.done).length, base = {done, total: list.length, pct: list.length ? Math.round(done / list.length * 100) : 0};
  try { const q = WB.LearningSelectors && WB.LearningSelectors.todayProgress ? WB.LearningSelectors.todayProgress({}) : null; return q ? Object.assign(base, q) : base; } catch (e) { return base; }
}
function toast(msg, action){
  const el = document.getElementById('toast'); if (!el.hasAttribute('aria-live')) { el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); }
  el.textContent = msg;
  const canUndo = !!(action && action.label && typeof action.run === 'function');
  el.classList.toggle('has-act', canUndo);
  if (canUndo) { const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-act'; b.textContent = action.label; b.addEventListener('click', () => { clearTimeout(toast._t); el.classList.remove('show'); action.run(); }); el.appendChild(b); }
  el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.classList.remove('show', 'has-act'); }, canUndo ? 7200 : 2600);
}
function openPreview(url, label){
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">工作台内预览 · ${esc(label || '')}</div>
    <div class="card" style="padding:0;overflow:hidden"><iframe src="${esc(url)}" title="${esc(label || '页内预览')}" style="width:100%;height:70vh;border:0;background:var(--card)" loading="eager"></iframe></div>
    <p data-ex class="footnote">同一外壳内呈现；需要单独窗口时用下方按钮。</p>
    <div class="actions"><button class="btn ghost small" data-action="open-url-raw" data-url="${esc(url)}">单独打开</button></div>
  `);
}
const SUBTAB_FILE = { '词汇台':'vocab', '语法台':'grammar', '方法台':'method', '实验台':'experiment', '模型台':'model', '概念台':'concept', '写作台':'writing', '古文台':'guwen', '实验模型台-v1.0':'model' };
const SUBVIEW_HOME = { vocab:'YY', grammar:'YY', guwen:'YW', writing:'YW', experiment:'WL', model:'SX', method:'SX', concept:'SX' };
function routeInternal(url){
  const u = String(url || '');
  if (/建设区\/建设区\.html/.test(u)) { if (state.view !== 'build') navigate('build'); return true; }
  if (/巧传成范\/site\/index\.html/.test(u)) { if (state.view !== 'toolbox') navigate('toolbox'); return true; }
  if (/知识库\/index\.html/.test(u)) { if (state.view !== 'knowledge') navigate('knowledge'); return true; }
  const m = u.match(/子台\/([^\/]+?)\.html/);
  if (m) {
    const id = SUBTAB_FILE[m[1]];
    if (id) { openSubjectView(SUBVIEW_HOME[id] || 'SX', id); return true; }
  }
  return false;
}
function external(url, label){
  if (!url) return toast('该入口暂未配置');
  if (/^(https?:)?\/\//i.test(url)) { window.open(url, '_blank', 'noopener'); return; }
  if (routeInternal(url)) return;
  try { localStorage.setItem('xy-last-context', JSON.stringify({route:url, title:label || '', view:state.view, at:Date.now()})); } catch(e){}
  openPreview(url, label);
}
function openStyleSettings(){
  if (window.WBSettings && typeof window.WBSettings.open === 'function') { window.WBSettings.open(); return; }
    let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (window.WBSettings && typeof window.WBSettings.open === 'function') { clearInterval(timer); window.WBSettings.open(); return; }
    if (tries > 50) clearInterval(timer);
  }, 20);
}
function navigate(view, opts = {}){
  state.view = view;
  if (opts.subject) state.subject = opts.subject;
  if (opts.toolGroup) state.toolGroup = opts.toolGroup;
  if (opts.methodKind) state.methodKind = opts.methodKind;
  if (opts.boardFocus !== undefined) state.boardFocus = opts.boardFocus;
  location.hash = view;
  render();
}
function setActiveNav(){
  const navView = (state.view === 'periodic' || state.view === 'subject' || state.view === 'subview' || state.view === 'board' || state.view === 'card' || state.view === 'lab' || state.view === 'map' || state.view === 'figures' || state.view === 'topic' || state.view === 'missing') ? 'knowledge' : state.view;
  document.querySelectorAll('#nav button, #railSys button').forEach(b => b.classList.toggle('active', b.dataset.nav === navView));
  document.querySelectorAll('#nav .rail-group').forEach(g => {
    const on = !!g.querySelector('button.active');
    g.classList.toggle('has-active', on);
    if (on) g.open = true;
  });
  const titles = {today:['一体 · 总览','总览'],progress:['学习决策台','学情'],lesson:['学习运行 · 会话','学习会话'],recite:['解行相应 · 背诵','背诵'],methods:['方法层','方法'],practice:['练习 · 真实题库','真实题库'],periodic:['化学 · 本科工具','元素周期表'],subject:['解行相应 · 学科','学科'],subview:['解行相应 · 本科视图',(SUBVIEW_DEFS[state.subView]||{}).name || '本科视图'],board:['解行相应 · 板块','板块'],card:['解行相应 · 卡片','卡片'],lab:['解行相应 · 实验卡',(labById(state.labPage)||{}).title || '实验卡'],missing:['地址栏 · 找不到','找不到'],knowledge:['解行相应','解行相应'],figures:['解行相应 · 配图库','配图库'],topic:['解行相应 · 专题','专题'],toolbox:['巧传成范','巧传成范'],map:['解行相应 · 逻辑地图','逻辑地图'],build:['法依程式','法依程式'],status:['状态','状态']};
  const t = titles[state.view] || titles.today;
  document.getElementById('crumbKicker').textContent = t[0];
  document.getElementById('crumbTitle').textContent = t[1];
}
function applyTheme(){
    if (window.WBSettings) { window.WBSettings.apply(window.WBSettings.get()); return; }
  try {
    if (localStorage.getItem('wb-settings-v1')) {
      return;
    }
  } catch(e){}
  let theme = 'light';
  try { theme = localStorage.getItem('xy-theme') || 'light'; } catch(e){}
  document.body.dataset.theme = theme;
  try { localStorage.setItem('dsh-theme', theme); } catch(e){}
}
function toggleTheme(){
    if (window.WBSettings && typeof window.WBSettings.toggleTheme === 'function') { window.WBSettings.toggleTheme(); return; }
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  document.body.dataset.theme = next;
  try { localStorage.setItem('xy-theme', next); localStorage.setItem('dsh-theme', next); } catch(e){}
  if (state.knowledgeSub) render();
}
function boardCard(b){
  const pinned = state.pins.includes('b:'+b.id);
  return `<div class="card hover board-card ${state.boardFocus===b.id?'focus':''}" style="position:relative">
    <button class="board-open" data-action="open-board" data-id="${esc(b.id)}">
      <div class="top"><span class="pill blue">${esc(b.subject)}</span></div>
      <h3>${esc(b.title)}</h3>
      <div class="count">${esc(TEMPLATE_LABEL[b.template] || b.template)} · <b>${b.count}</b> 张卡</div>
      <div class="meta"><span>进入板块 →</span></div>
    </button>
    <button class="pin-pin ${pinned?'on':''}" data-action="toggle-pin" data-pin="b:${esc(b.id)}" data-pin-icon="1" aria-pressed="${pinned?'true':'false'}" title="${pinned?'取消总览固定':'固定到总览'}">${pinned?'★':'☆'}</button>
  </div>`;
}
function subjectBoards(code){
  const name = SUBJECT_CODE[code] || '';
  return (DATA.boards.boards || []).filter(b => b.subject === name);
}
function subjectStats(name){
  const boards = (DATA.boards.boards || []).filter(b => b.subject === name);
  return {
    boards: boards.length,
    cards: boards.reduce((n, b) => n + (b.count || 0), 0)
  };
}
function chemistryPeriodicCard(){
  return `<button class="subject-subtable-card" data-nav="periodic"><i>118 元素</i><b>元素周期表</b><span>36 个高中重点 · 原子结构 / 化合价 / 反应</span></button>`;
}
function svEntryCards(code){
  const idx = window.__SUBJECT_SUBTABLE_INDEX__;
  const items = (idx && idx.subjects && idx.subjects[code] && idx.subjects[code].items) || [];
  const periodic = code === 'HX' ? chemistryPeriodicCard() : '';
  const countOf = id => {
    const it = items.find(x => x.id === id);
    return it ? it.count : 0;
  };
  return `<div class="sv-entry-grid">${periodic}${subviewIds(code).map(id => {
    const def = SUBVIEW_DEFS[id];
    const n = countOf(id);
    const isChemExp = code === 'HX' && id === 'experiment';
    const title = isChemExp ? '化学实验卡' : def.name;
    if (!n && !isChemExp && id !== 'model' && id !== 'textbook' && id !== 'exam') {
      return `<span class="sv-entry off"><b>${esc(title)}</b><span>${esc(def.note)}</span><em>并入板块 · 不单独开</em></span>`;
    }
    const modelMeta = (typeof COUNT !== 'undefined' && COUNT.models) ? COUNT.models + ' 模型' : '模型';
    const meta = isChemExp ? (n ? n + ' 张 · 现象/操作/结论' : '待接入') : (id === 'model' ? modelMeta : (id === 'exam' ? '答题格式/辨析/知识表' : (id === 'textbook' ? '教材原文' : (n ? n + ' 条' : '并入板块'))));
    return `<button class="sv-entry" data-action="open-subview" data-code="${code}" data-view="${esc(id)}">
      <b>${esc(title)}</b>
      <span>${esc(def.note)}</span>
      <em>${esc(meta)} · 进入 →</em>
    </button>`;
  }).join('')}</div>`;
}
const LOGIC_STEP_LABEL = {
  concept: '立概念',
  method: '立方法',
  problem: '立题型',
  experiment: '立实验',
  reading: '立读法',
  writing: '立写法'
};
const LOGIC_STEP_NOTE = {
  concept: '先钉死定义与边界，后面才谈得上解题',
  method: '概念通了给套路，套路要带判据与失效条件',
  problem: '套路落成题型的识别信号与解法步骤',
  experiment: '现象—操作—结论三段，缺一段不算实验',
  reading: '文本结构先拆清，再谈理解与速度',
  writing: '框架与语料分开立，先能写再写好'
};
function subjectLogicMapHtml(code){
  const boards = subjectBoards(code);
  if (!boards.length) return '';
  const rows = boards.map(b => ({
    b: b,
    m: methodById(METHOD_FOR_BOARD_OVERRIDE[b.id] || METHOD_FOR_BOARD[b.template])
  }));
  const max = rows.reduce((n, r) => Math.max(n, r.b.count || 0), 1);
  return `
    <div class="card logic-table">
      <div class="logic-head"><span>板块</span><span>概念 · 卡片</span><span>方法</span><span>承载模板</span></div>
      ${rows.map(r => `<button class="logic-row" data-action="open-board-page" data-id="${esc(r.b.id)}">
        <span class="lb">${esc(r.b.title)}</span>
        <span class="lc"><i style="width:${Math.round((r.b.count || 0) / max * 100)}%"></i><b>${r.b.count || 0}</b></span>
        <span class="lm">${r.m ? esc(r.m.title) : '—'}</span>
        <span class="lq">${esc(TEMPLATE_LABEL[r.b.template] || r.b.template || '—')}</span>
      </button>`).join('')}
    </div>`;
}
const SEC_CHAIN = {
  SX: '定义 → 性质 → 运算 → 图象与不等式；一条主线：先立定义域，再谈变形',
  WL: '现象 → 模型 → 方程 → 检验；先判对象与过程，再列方程',
  HX: '宏观现象 → 微观粒子 → 符号表达；三重表征互为翻译',
  SW: '结构 → 功能 → 过程 → 实验；先看结构，再问它为什么这么工作',
  YW: '文本 → 结构 → 手法 → 表达；读先拆骨架，写先立框架',
  YY: '输入（读听）→ 规则（语法词汇）→ 输出（写说）；输出按题型套模板',
  LJ: '概念 → 判断 → 推理 → 论证；每一步都要能指出前提'
};
const SEC_NAME = { logic:'逻辑地图', methods:'思维方法', topics:'本科专题', views:'本科视图', labs:'实验卡（必修一）', recite:'必背', write:'作文', read:'阅读模板', answer:'答题模板', tax:'目录与板块' };
function secOpenMap(){
  try { return JSON.parse(localStorage.getItem('wb-sec-open') || '{}') || {}; } catch (e) { return {}; }
}
function secBlock(code, key, title, sub, bodyFn, meta){
  const m = secOpenMap();
  const k = code + ':' + key;
  const open = m[k] === 1 || (m[k] !== 0 && key === 'tax') || state.secFocus === key;
  return `<section class="sec${open ? ' is-open' : ''}" data-sec="${key}">
    <button class="sec-h" data-action="sec-toggle" data-code="${esc(code)}" data-sec="${key}">
      <span class="sec-t">${esc(title)}</span>
      ${meta ? `<span class="sec-m">${esc(meta)}</span>` : ''}
      <span class="sec-s">${esc(sub)}</span>
      <span class="sec-x">${open ? '收起' : '展开'}</span>
    </button>
    ${open ? `<div class="sec-b">${bodyFn()}</div>` : ''}
  </section>`;
}
function loadSubjectSubtablesIndex(){
  if (window.__SUBJECT_SUBTABLE_INDEX__ || window.__SUBJECT_SUBTABLE_INDEX_LOADING__) return;
  window.__SUBJECT_SUBTABLE_INDEX_LOADING__ = true;
  const s = document.createElement('script');
  s.src = 'data/subject-subtables/index.js';
  s.onload = () => { window.__SUBJECT_SUBTABLE_INDEX_LOADING__ = false; if (state.view === 'subject') render(); };
  s.onerror = () => { window.__SUBJECT_SUBTABLE_INDEX_LOADING__ = false; };
  document.head.appendChild(s);
}
function boardPageCards(id){
  const list = (DATA.cards || []).filter(c => c.bid === id); return state.onlyCompulsory ? list.filter(c => compulsoryOnlyCard(String(id || '').slice(0, 2), c)) : list;
}
function boardPageCard(b){
  const cards = boardPageCards(b.id).length;
  return `<button class="card hover board-card" data-action="open-board-page" data-id="${esc(b.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
    <div class="top"><span class="pill blue">${esc(b.subject)}</span></div>
    <h3>${esc(b.title)}</h3>
    <div class="count"><b>${cards}</b> 卡</div>
    <div class="meta"><span>${cards ? cards + ' 张卡' : '本板块暂无卡'}</span><span>进入板块 →</span></div>
  </button>`;
}
function cardById(id){ return (DATA.cards || []).find(c => c.id === id); }
const CARD_CONTENT = {};
const CARD_CONTENT_LOADING = {};
const TAXONOMY = {};
const TAXONOMY_LOADING = {};
function loadTaxonomy(code){
  if (TAXONOMY[code]) return;
  if (TAXONOMY_LOADING[code]) return;
  TAXONOMY_LOADING[code] = true;
  const s = document.createElement('script');
  s.src = 'data/taxonomy/' + encodeURIComponent(code) + '.js';
  s.onload = () => {
    TAXONOMY[code] = (window.__TAXONOMY__ && window.__TAXONOMY__[code]) || null;
    TAXONOMY_LOADING[code] = false;
    if (state.view === 'subject') render();
  };
  s.onerror = () => { TAXONOMY[code] = null; TAXONOMY_LOADING[code] = false; if (state.view === 'subject') render(); };
  document.head.appendChild(s);
}
function taxStatusLabel(status){
  return ({'pending':'教材映射待建','chapter-mapped':'章级映射','source-mapped':'教材定位拆分','catalog-ready':'篇目卡已立','mapped':'文章类型映射'})[status] || '待核';
}
function textbookTreeHtml(code){
  const tx = TAXONOMY[code];
  if (!tx) return `<div class="card"><div class="kicker">课本目录</div><h3>正在读取本科教材索引</h3><p data-ex class="footnote">按册、章、节懒加载；读完自动出现。</p></div>`;
  const tb = tx.textbook || {};
  const books = tb.books || [];
  const unmapped = tb.unmapped || [];
  const bookHtml = (b, open) => `
      <details class="tb-book"${open ? ' open' : ''}><summary><b>${esc(b.title)}</b><span>${b.count ? `${b.count} 卡` : ''}${b.entryCount ? `${b.count ? ' · ' : ''}${b.entryCount} 篇` : ''}</span></summary>${(b.chapters || []).length ? b.chapters.map(ch => `
          <details class="tb-chapter"${open ? ' open' : ''}>
            <summary><b>${esc(ch.title)}</b><span>${ch.count ? `${ch.count} 卡` : ''}${ch.entryCount ? `${ch.count ? ' · ' : ''}${ch.entryCount} 篇` : ''}</span></summary>
            <div class="tb-sections">${(ch.sections || []).map(sec => { const entryMode = (sec.entries || []).length && !(sec.cards || []).length; const act = entryMode ? "open-taxon-entries" : "open-taxon-cards"; const label = entryMode ? '篇' : (sec.count || 0); return `<button data-action="${act}" data-code="${esc(code)}" data-book="${esc(b.id)}" data-ch="${esc(ch.id)}" data-sec="${esc(sec.id)}">${esc(sec.title)}<small>${label}</small></button>`; }).join('')}</div>
          </details>`).join('') : `<p class="footnote" style="padding:8px 0 0">本册目录待建；先按知识板块学。</p>`}
      </details>`; const mainBooks = books.filter(b => !b.supplementary); const suppBooks = books.filter(b => b.supplementary);
  return `<div class="card">
    <div class="taxonomy-meta"><span class="pill blue">${esc(tb.system || '教材待定')}</span><span class="pill ${tb.status==='pending'?'amber':'teal'}">${esc(taxStatusLabel(tb.status))}</span><span class="footnote">${esc(tb.note || '')}</span></div>
    <div class="tb-books">${mainBooks.length ? mainBooks.map(b => bookHtml(b, true)).join('') : `<p class="footnote">教材册次尚未建立。</p>`}</div>
    ${suppBooks.length ? `<details class="tb-book tb-supp"><summary><b>另册（非必修上）</b><span>${suppBooks.reduce((n, b) => n + (b.entryCount || 0), 0)} 篇</span></summary><p class="footnote" style="margin:8px 0">保留源，不进入必修上日常视图；需要时点开查阅。</p>${suppBooks.map(b => bookHtml(b, false)).join('')}</details>` : ''}
    ${unmapped.length ? `<p class="footnote" style="margin-top:10px">另有 ${unmapped.length} 张卡未归入教材目录；不伪造归属，先用板块视图。</p>` : ''}
  </div>`;
}
function openTaxonCards(code, bookId, chId, secId){
  const tx = TAXONOMY[code]; if (!tx) return;
  const book = (tx.textbook.books || []).find(b => b.id === bookId);
  const ch = book && (book.chapters || []).find(c => c.id === chId);
  if (!ch) return;
  const secs = (ch.sections || []).filter(s => !secId || s.id === secId);
  const ids = [];
  secs.forEach(s => (s.cards || []).forEach(id => { if (!ids.includes(id)) ids.push(id); }));
  const title = [book.title, ch.title, secId ? (secs[0] || {}).title : ''].filter(Boolean).join(' · ');
  const rows = ids.slice(0, 160).map(id => {
    const c = cardById(id);
    return c ? `<button class="card hover" data-action="taxon-card" data-id="${esc(c.id)}" style="text-align:left;width:100%;font:inherit;color:inherit;margin:5px 0"><b>${esc(c.title)}</b><div class="meta"><span>${esc(c.subject)}</span><span>${esc(c.board)}</span></div></button>` : '';
  }).join('');
  openDrawer(`<div class="section-title"><h2>${esc(title)}</h2><p>${ids.length} 张卡 · 点卡进入</p><button class="btn ghost small" data-action="close-drawer">关闭</button></div><div style="max-height:65vh;overflow:auto">${rows || '<p class="footnote">这一节点暂无卡片。</p>'}</div>`);
}
function openTaxonEntries(code, bookId, chId, secId){
  const tx = TAXONOMY[code]; if (!tx) return;
  const book = (tx.textbook.books || []).find(b => b.id === bookId);
  const ch = book && (book.chapters || []).find(c => c.id === chId);
  const sec = ch && (ch.sections || []).find(s => s.id === secId);
  if (!sec) return;
  const entries = sec.entries || [];
  const title = [book.title, ch.title, sec.title].filter(Boolean).join(' · ');
  const rows = entries.map(e => { const canRecite = (window.WB_TEMPLATES && WB_TEMPLATES.list || []).some(t => t.s === 'YW' && t.title === e.title); return `<div class="card" style="margin:6px 0"><div class="kicker">篇目卡</div><h3>${esc(e.title || '')}</h3><div class="meta"><span>${esc(e.author || '')}</span><span>${esc(e.unit || '')}</span><span>${esc(e.genre || '')}</span></div><p>${esc(e.note || '')}</p>${canRecite ? `<button class="btn small" data-action="open-recite" data-title="${esc(e.title)}">去背诵</button>` : ''}</div>`; }).join('');
  openDrawer(`<div class="section-title"><h2>${esc(title)}</h2><p>${entries.length} 张篇目卡 · 先立目录与定位</p><button class="btn ghost small" data-action="close-drawer">关闭</button></div><div style="max-height:65vh;overflow:auto">${rows || '<p class="footnote">这一节点暂无篇目。</p>'}</div>`);
}
function cardContentKey(c){ return c.bid || 'UNASSIGNED'; }
function cardText(text){
  let s = text == null ? '' : String(text);
  s = s.replace(/^【[^】]{1,40}】\s*/, '');
  return s ? esc(s).replace(/\n/g, '<br>') : '<span class="footnote">暂无</span>';
}
function loadCardContent(key){
  if (Object.prototype.hasOwnProperty.call(CARD_CONTENT, key)) return;
  if (CARD_CONTENT_LOADING[key]) return;
  CARD_CONTENT_LOADING[key] = true;
  const s = document.createElement('script');
  s.src = 'data/card-content/' + encodeURIComponent(key) + '.js';
  s.onload = () => {
    CARD_CONTENT[key] = (window.__CARD_CONTENT__ && window.__CARD_CONTENT__[key]) || null;
    CARD_CONTENT_LOADING[key] = false;
    if (state.view === 'card') render();
  };
  s.onerror = () => {
    CARD_CONTENT[key] = null;
    CARD_CONTENT_LOADING[key] = false;
    if (state.view === 'card') render();
  };
  document.head.appendChild(s);
}
function cardBodyHtml(c, item, loaded){
  if(!loaded){
    return `<div class="card" style="grid-column:1/-1"><div class="kicker">正文</div><h3>正文加载中</h3><p class="footnote">正在读取本板块的只读卡片正文；离线与线上都应可用。</p></div>`;
  }
  const norm = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  if (!item) {
    return `<div class="card" style="grid-column:1/-1"><div class="kicker">正文</div><h3>正文待补</h3><p class="footnote">这张卡还没有进入本板块正文包；先用「查看原文」看教材条目，或回到板块页看其他卡与考试栏。</p></div>`;
  }
  const posRows = [
    ['学科', item.subject || c.subject],
    ['板块', item.board || c.board],
    ['上位', item.oldBig],
    ['中位', item.oldMid],
    ['层级', item.level]
  ].filter(r => norm(r[1]));
  const termRows = [
    ['英文', (item.term || {}).en],
    ['缩写', (item.term || {}).abbr],
    ['说明', (item.term || {}).src]
  ].filter(r => norm(r[1]));
  return `
    <div class="card" style="grid-column:1/-1">
      <div class="kicker">${norm(item.definition) ? '定义' : '卡片'}</div>
      <h3>${esc(item.title || c.title)}</h3>
      ${norm(item.definition) ? `<p style="line-height:1.9;color:var(--tx2);margin:0">${cardText(item.definition)}</p>` : ''}
      <p class="footnote" style="margin-top:10px">来源：${item.origin ? esc(item.origin) : '教材原文 · V5.1.4'} · ${esc(item.textbook || c.board)}</p>
    </div>
    ${posRows.length ? `<div class="card"><div class="kicker">知识位置</div><div class="mini">${posRows.map(r => `<div class="mini-row"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div></div>` : ''}
    ${termRows.length ? `<div class="card"><div class="kicker">术语</div><div class="mini">${termRows.map(r => `<div class="mini-row"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div></div>` : ''}
    ${norm(item.exam) ? `<div class="card" style="grid-column:1/-1"><div class="kicker">考法</div><p style="line-height:1.9;color:var(--tx2);margin:0">${cardText(item.exam)}</p></div>` : ''}
    ${norm(item.position) ? `<div class="card" style="grid-column:1/-1"><div class="kicker">知识位置说明</div><p style="line-height:1.9;color:var(--tx2);margin:0">${cardText(item.position)}</p></div>` : ''}`;
}
function openCardPage(id){
  if (!cardById(id)) return;
  state.cardPage = id;
  state.view = 'card';
  location.hash = '#/card/' + id;
  render();
}
function openBoardPage(id){
  if (!boardById(id)) return;
  state.boardPage = id;
  state.view = 'board';
  location.hash = '#/board/' + id;
  render();
}
function openSubject(code){
  if (!SUBJECT_CODE[code]) return;
  /* 点学科页签一律回到该学科的目录首页：必背、作文、阅读、专题、板块都是学科下的子目录，不再直接跳进英语必背。 */
  state.secFocus = '';
  window.__reciteFocusTitle = '';
  state.subjectPage = code; state.subject = SUBJECT_CODE[code]; state.view = 'subject';
  if (WB.learningState) WB.learningState.setLastSubject(code);
  location.hash = '#/subject/' + code;
  render();
}
function renderRight(){
  const p = progress(), m = methodOfDay();
  const map = {
    today: `<div class="card"><h3>今日</h3><div class="mini"><div class="mini-row"><span>任务进度</span><b>${p.pct}%</b></div><div class="mini-row"><span>学习活动</span><b>${p.activityCount || 0} 次</b></div><div class="mini-row"><span>客观答对</span><b>${p.objectiveCorrectQuestions || 0} 题</b></div><div class="mini-row"><span>事件 / 块</span><b>${p.eventsCount || 0} 条 / ${p.blocksCount || 0} 块</b></div><div class="mini-row"><span>到期复习</span><b>${reviewDue().length} 张</b></div><div class="mini-row"><span>下一件</span><b>${esc((state.tasks.find(t=>!t.done)||{}).title||(state.tasks.length?'已收口':'先加一项'))}</b></div></div></div>`,
    progress: `<div class="card"><h3>学情 · 本机</h3><div class="mini"><div class="mini-row"><span>任务进度</span><b>${p.pct}%</b></div><div class="mini-row"><span>学习活动</span><b>${p.activityCount || 0} 次</b></div><div class="mini-row"><span>客观答对</span><b>${p.objectiveCorrectQuestions || 0} 题</b></div><div class="mini-row"><span>事件 / 块</span><b>${p.eventsCount || 0} 条 / ${p.blocksCount || 0} 块</b></div><div class="mini-row"><span>未完成</span><b>${p.total - p.done} 项</b></div><div class="mini-row"><span>下一步</span><b>看六科看板</b></div></div></div>`,
    methods: `<div class="card"><h3>三动作</h3><div class="mini"><div class="mini-row"><span>想全</span><b>${DATA.methods.methods.filter(x=>x.action==='diverge').length} 条</b></div><div class="mini-row"><span>拆清</span><b>${DATA.methods.methods.filter(x=>x.action==='structure').length} 条</b></div><div class="mini-row"><span>验收</span><b>${DATA.methods.methods.filter(x=>x.action==='validate').length} 条</b></div></div></div>`,
    practice: `<div class="card"><h3>真实题库</h3><div class="mini"><div class="mini-row"><span>题目</span><b>${DATA.quiz.count} 题</b></div><div class="mini-row"><span>来源</span><b>${Object.keys(DATA.quiz.bySource || {}).length} 类真实题源</b></div><div class="mini-row"><span>自产题</span><b>隔离 · 不回流</b></div></div></div>`,
    knowledge: `<div class="card"><h3>解行相应</h3><div class="mini"><div class="mini-row"><span>本科视图</span><b>${COUNT.views}</b></div><div class="mini-row"><span>板块</span><b>${COUNT.boards}</b></div><div class="mini-row"><span>化学工具</span><b>元素周期 · ${PERIODIC.elements.length}</b></div><div class="mini-row"><span>考试栏</span><b>答题格式 · 考点辨析</b></div><div class="mini-row"><span>断链</span><b><span class="status-dot"></span> 0</b></div></div></div>`,
    subject: `<div class="card"><h3>${esc(SUBJECT_CODE[state.subjectPage]||'学科')}</h3><div class="mini"><div class="mini-row"><span>板块</span><b>${subjectBoards(state.subjectPage).length}</b></div><div class="mini-row"><span>卡片</span><b>${subjectBoards(state.subjectPage).reduce((n,b)=>n+(b.count||0),0)}</b></div><div class="mini-row"><span>考法</span><b>看考试栏</b></div></div></div>`,
    card: `<div class="card"><h3>${esc((cardById(state.cardPage)||{}).title||'卡片')}</h3><div class="mini"><div class="mini-row"><span>上属学科</span><b>${esc((cardById(state.cardPage)||{}).subject||'—')}</b></div><div class="mini-row"><span>所属板块</span><b>${esc((cardById(state.cardPage)||{}).board||'—')}</b></div><div class="mini-row"><span>所在区</span><b>解行相应</b></div></div></div>`,
    board: (() => { const b = boardById(state.boardPage) || {}; const cards = boardPageCards(state.boardPage); const rev = state.review || {}; const day = wbTodayKey(); const st = c => { const r = rev[c.id]; if (!r) return 'new'; return (r.again === day || (r.due && r.due <= day)) ? 'due' : 'seen'; }; const seen = cards.filter(c => st(c) === 'seen').length; const due = cards.filter(c => st(c) === 'due').length; const next = cards.find(c => st(c) === 'due') || cards.find(c => st(c) === 'new') || cards[0]; return `<div class="card"><h3>${esc(b.title || '板块')}</h3><div class="mini"><div class="mini-row"><span>已学</span><b>${seen}/${cards.length}</b></div><div class="mini-row"><span>今日到期</span><b>${due}</b></div><div class="mini-row"><span>建议起点</span><b>${esc((next || {}).title || '—')}</b></div><div class="mini-row"><span>上属学科</span><b>${esc(b.subject || '—')}</b></div></div></div>`; })(),
    missing: `<div class="card"><h3>找不到</h3><div class="mini"><div class="mini-row"><span>原因</span><b>${esc(state.missingWhy||'地址认不出')}</b></div><div class="mini-row"><span>地址</span><b>${esc(state.missingHash||'—')}</b></div></div></div>`,
    toolbox: `<div class="card"><h3>巧传成范</h3><div class="mini"><div class="mini-row"><span>工具</span><b>${COUNT.tools} · 可悬浮</b></div><div class="mini-row"><span>组</span><b>${(WB.toolGroupSeq ? WB.toolGroupSeq(DATA.tools && DATA.tools.groups).length : 0)} 业务组（含入口）</b></div><div class="mini-row"><span>知识</span><b>${COUNT.views} 本科视图归解行相应</b></div><div class="mini-row"><span>原则</span><b>只读调用</b></div></div></div>`,
    build: `<div class="card"><h3>法依程式</h3><div class="mini"><div class="mini-row"><span>面板</span><b>${COUNT.buildPanes}</b></div><div class="mini-row"><span>tab</span><b>3</b></div><div class="mini-row"><span>表</span><b>${COUNT.buildTables}</b></div></div></div>`,
    status: `<div class="card"><h3>健康</h3><div class="mini"><div class="mini-row"><span>断链</span><b><span class="status-dot"></span> 0</b></div><div class="mini-row"><span>计数</span><b>${COUNT.buildTables}</b></div><div class="mini-row"><span>内容债</span><b style="color:var(--amber)">剩余 ${DATA.contentDebt?.totals?.noProv ?? 0} 条</b></div></div></div>`,
    periodic: `<div class="card"><h3>元素周期</h3><div class="mini"><div class="mini-row"><span>元素</span><b>${PERIODIC.elements.length}</b></div><div class="mini-row"><span>高中重点</span><b>${PERIODIC.elements.filter(e=>e.focus).length}</b></div><div class="mini-row"><span>快速打开</span><b>H · C · O · Fe · Cu</b></div></div></div>`,
    topic: `<div class="card"><h3>专题</h3><div class="mini"><div class="mini-row"><span>组织</span><b>六科专题 · 按板块聚合</b></div><div class="mini-row"><span>内容</span><b>逻辑链 / 方法 / 工具边</b></div><div class="mini-row"><span>入口</span><b>点专题卡进入</b></div></div></div>`,
    labkit: `<div class="card"><h3>实验目录与交互台</h3><div class="mini"><div class="mini-row"><span>实验台</span><b>物理 · 化学 · 生物</b></div><div class="mini-row"><span>模型工具</span><b>函数 / 公式 / 几何</b></div><div class="mini-row"><span>实验目录</span><b>百余条目录 · 交互演示台</b></div></div></div>`,
    figures: `<div class="card"><h3>配图库</h3><div class="mini"><div class="mini-row"><span>筛选</span><b>学科 · 搜索</b></div><div class="mini-row"><span>使用</span><b>点图看大图与说明</b></div><div class="mini-row"><span>范围</span><b>按学科与章节归档</b></div></div></div>`,
    map: `<div class="card"><h3>逻辑地图</h3><div class="mini"><div class="mini-row"><span>层级</span><b>学科 · 章 · 节</b></div><div class="mini-row"><span>操作</span><b>点节点逐层展开</b></div><div class="mini-row"><span>对应</span><b>解行相应章节</b></div></div></div>`
  };
  const rail = document.getElementById('rightRail'), card = map[state.view];
  /* 黄金比例右栏：本页上下文卡 + 固定快捷入口，避免宽侧栏只有四行数据显得空。 */
  const quickCard = `<div class="card right-quick"><h3>快捷入口</h3><div class="right-quick-grid"><a class="right-quick-btn" href="#/today">总览 · 今天</a><a class="right-quick-btn" href="#/progress">学情 · 周报</a><a class="right-quick-btn" href="#/knowledge">解行相应</a><a class="right-quick-btn" href="#/toolbox">巧传成范</a><a class="right-quick-btn" href="#/labkit">实验目录</a><a class="right-quick-btn" href="#/labkit">模型联动</a></div><p class="right-ratio">主区 : 侧栏 = φ : 1（1.618 : 1）</p></div>`;
  rail.innerHTML = card ? `<div class="right-resizer" id="rightResizer" role="separator" aria-orientation="vertical" aria-label="拖动调整右栏宽度，双击恢复黄金比例" tabindex="0" title="拖动调整右栏宽度，双击恢复黄金比例"></div><button type="button" class="right-close" aria-label="收起右栏便签" title="收起右栏便签（Esc）">×</button>${card}${quickCard}` : '';
  rail.hidden = !card;
}
let lastRenderedView = null;
let lastRenderedSig = null;
let mountedModuleId = null;
function missingModuleHtml(id){
  return `<section class="page"><div class="page-head"><div><div class="kicker">模块</div><h1>${esc(id)}模块未安装</h1><div class="sub">模块文件缺失或未注册；已显示降级提示，不影响其他模块。</div></div><div class="actions"><button class="btn ghost small" data-nav="today">返回今日</button></div></div></section>`;
}
function unmountCurrentModule(host){
  if (!mountedModuleId) return;
  const item = (window.WB && WB.registry) ? WB.registry.get(mountedModuleId) : null;
  if (item && item.lifecycle && typeof item.lifecycle.unmount === 'function') item.lifecycle.unmount(host);
  host.removeAttribute('data-wb-module');
  host.removeAttribute('data-wb-slot');
  mountedModuleId = null;
}
function boardModuleCtx(){
  const id = state.boardPage || '';
  const b = boardById(id) || null;
  const cards = b ? boardPageCards(b.id) : [];
  const today = wbTodayKey();
  const linked = b ? state.tasks.find(t => !t.done && t.boardId === b.id && wbTaskDay(t) === today) : null;
  return { id, board: b, cards, subjectCode: b ? (SUBJECT_CODE_BY_NAME[b.subject] || '') : '', boards: DATA.boards.boards, review: state.review || {}, today, linkedTask: linked ? { id: linked.id, title: linked.title } : null, templateLabel: b ? (TEMPLATE_LABEL[b.template] || '') : '', scopeOnly: !!state.onlyCompulsory };
}
function moduleCtx(){
  const knowledgeCounts = ((DATA.manifest.products || []).find(p => p.id === 'knowledge') || {}).counts || {};
  const card = state.view === 'card' ? cardById(state.cardPage || '') : null;
  const cardBoard = card ? boardById(card.bid) : null;
  const cardKey = card ? cardContentKey(card) : '';
  const cardLoaded = !!cardKey && Object.prototype.hasOwnProperty.call(CARD_CONTENT, cardKey);
  const cardItem = cardLoaded ? ((CARD_CONTENT[cardKey] || []).find(x => x.id === card.id) || null) : null;
  return {
    route: window.WB.router.resolve(window.location.hash),
    data: {
      tasks: state.tasks,
      review: state.review,
      methodOfDay: methodOfDay(),
      methods: DATA.methods.methods,
      methodKind: state.methodKind,
      methodCursor: state.methodCursor,
      pins: state.pins,
      cards: DATA.cards || [],
      manifest: DATA.manifest,
      contentDebt: DATA.contentDebt,
      knowledge: {
        boards: DATA.boards.boards,
        cards: DATA.cards || [],
        subjectOrder: SUBJECT_ORDER,
        subject: state.subject,
        subtables: SUBTABLES,
        pins: state.pins,
        counts: {
          subjects: Math.max(0, SUBJECT_ORDER.length - 1),
          boards: DATA.boards.boards.length,
          cards: knowledgeCounts.visibleCards || 0
        },
        logicCounts: DATA.logicMethods.counts, subjectMethods: DATA.methods.subjectMethods
      },
      card: {
        card: card,
        board: cardBoard,
        subjectCode: cardBoard ? (SUBJECT_CODE_BY_NAME[cardBoard.subject] || '') : '',
        loaded: cardLoaded,
        item: cardItem,
        shadowUrl: card ? (SHADOW[card.bid] || '') : '',
        reviewStatus: card ? reviewStatus(card.id) : '',
        load: function(){ if (card) loadCardContent(cardKey); }
      },
      periodic: {
        elements: PERIODIC.elements,
        categories: PERIODIC.categories,
        focusCount: PERIODIC.elements.filter(e => e.focus).length,
        state: state.periodic,
        pins: state.pins
      },
      board: boardModuleCtx(),
      tools: {
        list: DATA.tools.tools.filter(t => t.id !== 'logic'),
        groups: DATA.tools.groups,
        group: state.toolGroup,
        groupLabels: GROUP_LABEL,
        statusLabels: STATUS_LABEL,
        pins: state.pins,
        activeId: state.toolInline,
        toolById: toolById, boards: DATA.boards.boards, cards: DATA.cards,
        embedUrl: toolEmbedUrl
      },
      build: {
        sections: DATA.sections.sections,
        tables: DATA.tables.tables,
        pins: state.pins,
        engineering: window.WB_ENGINEERING || null, face: window.WB_FACE || null
      },
      practice: { status: 'authentic', quiz: DATA.quiz }, quiz: DATA.quiz,
      labels: KIND_LABEL, figures: { code: state.figuresCode || '' },
      colors: KIND_COLOR,
      progress: progress,
      reviewDue: reviewDue,
      methodById: methodById
    },
    helpers: { esc: esc, todayText: todayText, pinGridHtml: pinGridHtml, subjectStats: subjectStats, boardCard: boardCard, logicFourLevelHtml: logicFourLevelHtml, cardBodyHtml: cardBodyHtml, periodicCell: periodicCell, subjectCode: function (n) { return SUBJECT_CODE_BY_NAME[n] || ''; } },
    dom: { drag: function(on){ document.body.classList.toggle('is-dragging-block', !!on); } },
    storage: {
      keys: { tasks: TASK_KEY, review: REVIEW_KEY, pins: PIN_KEY },
      saveTasks: saveTasks,
      saveReview: saveReview,
      savePins: savePins
    },
    emit: function(action, payload){
      if (action === 'open-method' && payload && payload.id) {
        openMethod(payload.id);
      } else if (action === 'filter-method' && payload && payload.kind) {
        state.methodKind = payload.kind;
      } else if (action === 'method-cursor' && payload && typeof payload.cursor === 'number') {
        state.methodCursor = payload.cursor;
      }
      return { action: action, payload: payload };
    }
  };
}
function captureFocusKey(host){ const a = document.activeElement; if (!a || !host.contains(a) || !a.dataset) return ''; const esc = v => (window.CSS && CSS.escape) ? CSS.escape(String(v)) : String(v).replace(/["\\]/g, '\\$&'); const at = (k, v) => '[' + k + '="' + esc(v) + '"]'; if (a.dataset.action) return at('data-action', a.dataset.action) + (a.dataset.id ? at('data-id', a.dataset.id) : ''); if (a.dataset.prAct) return at('data-pr-act', a.dataset.prAct) + (a.dataset.key ? at('data-key', a.dataset.key) : '') + (a.dataset.source ? at('data-source', a.dataset.source) : ''); return a.id ? '#' + esc(a.id) : ''; }
function motionBehavior(){ return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'; }
function render(){
  setActiveNav(); if (state.view !== 'toolbox') state.toolInline = '';
  document.querySelector('.app').classList.toggle('overview-mode', state.view === 'today');
  const host = document.getElementById('view');
  const routeSig = location.hash || state.view, routeChanged = lastRenderedView !== state.view || lastRenderedSig !== routeSig, refocus = routeChanged ? '' : captureFocusKey(host); if (routeChanged && lastRenderedSig && window.WB && WB.router && WB.router.saveScroll) WB.router.saveScroll(lastRenderedSig); if (!routeChanged) host.classList.remove('view-enter');
  const mod = (window.WB && WB.registry && WB.registry.has(state.view)) ? WB.registry.get(state.view) : null;
  if (mod && mod.lifecycle && typeof mod.lifecycle.mount === 'function') {
    unmountCurrentModule(host);
    host.innerHTML = '';
    const mctx = window.__wbCtx = moduleCtx();
    mod.lifecycle.mount(host, mctx);
    if (window.WB && window.WB.triRail) window.WB.triRail.enhance(host, mctx); if (window.WB.panelLayout) window.WB.panelLayout.initAll(host);
    mountedModuleId = state.view;
  } else {
    if (mountedModuleId) unmountCurrentModule(host);
    host.innerHTML = missingModuleHtml(state.view === 'today' ? '总览' : state.view);
  }
  if (routeChanged) {
    host.classList.remove('view-enter'); void host.offsetWidth; host.classList.add('view-enter');
    clearTimeout(host.__viewEnterTimer); host.__viewEnterTimer = setTimeout(() => host.classList.remove('view-enter'), 950); lastRenderedView = state.view; lastRenderedSig = routeSig;
    if (window.WB && WB.router && WB.router.markLast) WB.router.markLast(location.hash || '#today', state.view, (document.getElementById('crumbTitle') || {}).textContent || '');
    if (window.WB && WB.router && WB.router.restoreScroll) WB.router.restoreScroll(routeSig); else window.scrollTo(0, 0);
  }
  if (refocus) { const target = host.querySelector(refocus); if (target && typeof target.focus === 'function') target.focus({ preventScroll: true }); }
  renderRight();
  if (window.WBSettings && WBSettings.reveal) WBSettings.reveal();
  if (state.view === 'periodic') applyPeriodicFilter();
  document.getElementById('railStatus').textContent = `${APP_DISPLAY_VERSION} · 本机离线`;
  const railTaskCount = document.getElementById('railTaskCount');
  if (railTaskCount) railTaskCount.textContent = `${state.tasks.filter(t => !t.done).length} 待办`;
  const railCounts = {
    railCountSubjects: `${SUBJECT_ORDER.length} 科`,
    railCountTools: `${COUNT.tools} 工具`,
    railCountPanels: `${COUNT.buildPanes} 面板`
  };
  Object.keys(railCounts).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = railCounts[id];
  });
  hydrateRail();
}
function labelRail(){
  document.querySelectorAll('.nav button, .rail-sub button, .rail-foot').forEach(b => {
    if (b.title) return;
    const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) b.title = t;
  });
}
const RAIL_KEY = 'wb-rail-nodes';
function railState(){
  try { return JSON.parse(localStorage.getItem(RAIL_KEY) || '{}') || {}; } catch (e) { return {}; }
}
function setRailOpen(node, open){
  const s = railState(); s[node] = open ? 1 : 0;
  try { localStorage.setItem(RAIL_KEY, JSON.stringify(s)); } catch (e) {}
  applyRailState();
}
function applyRailState(){
  const s = railState();
  document.querySelectorAll('.rail-node').forEach(n => {
    const key = n.dataset.node;
    const open = s[key] === 1;
    n.classList.toggle('is-open', open);
    const caret = n.querySelector('.rail-caret');
    if (caret) caret.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}
function hydrateRail(){
  const toolsBox = document.querySelector('.rail-sub-tools');
  if (toolsBox && !toolsBox.dataset.filled) {
    const list = ((DATA.tools || {}).tools) || [];
    toolsBox.innerHTML = list.map(t => `<button data-action="open-tool" data-id="${esc(t.id)}">${esc(t.title)}</button>`).join('');
    toolsBox.dataset.filled = '1';
  }
  const buildBox = document.querySelector('.rail-sub-build');
  if (buildBox && !buildBox.dataset.filled) {
    const arr = ((DATA.sections || {}).sections) || [];
    const seen = new Map();
    arr.forEach(x => { if (x.boardId && x.boardName && !seen.has(x.boardId)) seen.set(x.boardId, x.boardName); });
    buildBox.innerHTML = [...seen.entries()].map(([id, n]) => `<button data-action="open-build-board" data-board="${esc(id)}">${esc(n)}</button>`).join('');
    buildBox.dataset.filled = '1';
  }
  applyRailState();
  labelRail();
}
function openDrawer(html){ document.getElementById('drawerPanel').innerHTML = html; document.getElementById('drawer').classList.add('show'); }
function closeDrawer(){ document.getElementById('drawer').classList.remove('show'); }
function openMethod(id, taskId){
  const m = methodById(id); if (!m) return;
  const usage = safeParse(localStorage.getItem(METHOD_KEY), {});
  const task = taskId ? state.tasks.find(t => t.id === taskId) : null;
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">方法 · ${esc(KIND_LABEL[m.action] || m.action)}</div>
    <h2>${esc(m.title)}</h2>
    <div class="hero-meta"><span class="pill ${KIND_COLOR[m.action] || 'blue'}">${esc(KIND_LABEL[m.action] || m.kind)}</span><span class="pill">用过 ${usage[m.id] || 0} 次</span></div>
    ${task ? `<div class="hit-card"><div class="kicker">当前任务 · ${task.done ? '已完成' : '进行中'}</div><b>${esc(task.title)}</b><small>${task.minutes || 15} 分钟 · 方法走完再回来收口</small><div class="actions" style="margin-top:6px"><button class="btn ghost small" data-action="back-today">返回今日</button>${task.done ? '' : `<button class="btn small" data-action="task-done" data-task="${esc(task.id)}">完成这项任务</button>`}</div></div>` : ''}
    <h3>什么时候用</h3><p>${esc(m.when)}</p>
    <h3>步骤</h3><ol>${(m.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${m.failure ? `<h3>失效条件</h3><p>${esc(m.failure)}</p>` : ''}
    <h3>出处 / 路由</h3><p>${esc(m.source || '本机方法注册表')}${m.route ? ` · <code>${esc(m.route)}</code>` : ''}</p>
    <div class="actions"><button class="btn" data-action="use-method" data-id="${esc(m.id)}">记一次</button><button class="btn ghost" data-action="method-to-task" data-id="${esc(m.id)}">接到今日任务</button>${task && !task.done ? `<button class="btn ghost" data-action="task-done" data-task="${esc(task.id)}">完成当前任务</button>` : ''}</div>
  `);
}
function openTaskEditor(task){ task = task || {};
  const boardOptions = DATA.boards.boards.map(b => `<option value="${esc(b.id)}" ${task.boardId===b.id?'selected':''}>${esc(b.subject)} · ${esc(b.title)}</option>`).join('');
  const methodOptions = DATA.methods.methods.map(m => `<option value="${esc(m.id)}" ${task.method===m.id?'selected':''}>${esc(KIND_LABEL[m.action] || m.action)} · ${esc(m.title)}</option>`).join('');
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <input type="hidden" id="taskId" value="${esc(task.id || '')}">
    <div class="kicker">今日任务 · 自定义</div>
    <h2>${task.id ? '编辑任务' : '新增一项'}</h2>
    <label class="field"><span>任务标题</span><input id="taskTitle" value="${esc(task.title || '')}" placeholder="例如：函数单调性 · 两道题" autocomplete="off"></label>
    <div class="grid g2">
      <label class="field"><span>预计分钟</span><input id="taskMinutes" type="number" min="5" step="5" value="${task.minutes || (window.WBSettings && WBSettings.get().taskMinutes) || 15}"></label>
      <label class="field"><span>关联学科（可选）</span><select id="taskSubject"><option value="">不关联</option>${Object.entries(SUBJECT_CODE).filter(([k]) => k !== 'LJ').map(([k,v]) => `<option value="${k}" ${task.subject===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label class="field"><span>关联板块（可选）</span><select id="taskBoard"><option value="">不关联</option>${boardOptions}</select></label>
    </div>
    <label class="field"><span>方法（可选）</span><select id="taskMethod"><option value="">不绑定</option>${methodOptions}</select></label>
    <label class="field"><span>关联知识卡（可选）</span><select id="taskCard"><option value="">不指定，进板块再选</option></select></label>
    <label class="field"><span>备注（可选）</span><textarea id="taskNote" placeholder="先做什么，做到什么算完成">${esc(task.note || '')}</textarea></label>
    <div class="actions"><button class="btn" data-action="save-task">${task.id ? '保存修改' : '加入今日'}</button><button class="btn ghost" data-action="close-drawer">取消</button></div>
  `);
  setTimeout(() => {
    const boardSel = document.getElementById('taskBoard');
    const cardSel = document.getElementById('taskCard');
    const fillCards = () => {
      if (!boardSel || !cardSel) return;
      const bid = boardSel.value;
      const list = (DATA.cards || []).filter(c => c.bid === bid);
      cardSel.innerHTML = '<option value="">不指定，进板块再选</option>' + list.map(c => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('');
      cardSel.value = task.cardId || '';
    };
    if (boardSel && cardSel) {
      boardSel.addEventListener('change', fillCards);
      fillCards();
    }
    document.getElementById('taskTitle')?.focus();
  }, 50);
}
function pinRowHtml(key, title, meta){
  const on = state.pins.includes(key);
  return `<label class="pin-row ${on ? 'on' : ''}">
    <input type="checkbox" data-pin="${esc(key)}" ${on ? 'checked' : ''}>
    <span class="pin-check" aria-hidden="true"></span>
    <span class="pin-row-main"><b>${esc(title)}</b><small>${esc(meta)}</small></span>
  </label>`;
}
function openShortcutManager(){
  const productRows = [
    ['p:knowledge', '解行相应', `${COUNT.boards} 板块 · 知识呈现`],
    ['p:toolbox', '巧传成范', `${COUNT.tools} 工具 · 悬浮窗`],
    ['p:build', '法依程式', `${COUNT.buildBoards} 板块 · ${COUNT.buildTables} 表`]
  ].map(([key,title,meta]) => pinRowHtml(key, title, meta)).join('');
  const subtableRows = SUBTABLES.map(s => pinRowHtml('s:'+s.id, s.name, `${(s.views || []).length} 视图 · ${s.role || s.head || ''}`)).join('');
  const knowledgeGroups = SUBJECT_ORDER.slice(1).map(subject => {
    const rows = DATA.boards.boards
      .filter(b => b.subject === subject)
      .sort((a,b) => String(a.id).localeCompare(String(b.id)))
      .map(b => pinRowHtml('b:'+b.id, b.title, `${b.id} · ${b.count} 张卡`)).join('');
    return rows ? `<div class="pin-group"><div class="pin-group-head"><h3>${esc(subject)}</h3><span>${DATA.boards.boards.filter(b => b.subject === subject).length} 个板块</span></div><div class="pin-group-grid">${rows}</div></div>` : '';
  }).join('');
  const toolGroups = DATA.tools.groups.filter(g => g !== 'logic').map(group => {
    const rows = DATA.tools.tools
      .filter(t => t.group === group && t.id !== 'logic')
      .map(t => pinRowHtml('t:'+t.id, t.title, `${t.id} · ${GROUP_LABEL[group] || group}`)).join('');
    return rows ? `<div class="pin-group"><div class="pin-group-head"><h3>${esc(GROUP_LABEL[group] || group)}</h3><span>${DATA.tools.tools.filter(t => t.group === group && t.id !== 'logic').length} 个工具</span></div><div class="pin-group-grid">${rows}</div></div>` : '';
  }).join('');
  const buildRows = buildBoardList().map(b => {
    const secs = DATA.sections.sections.filter(s => s.boardId === b.id).length;
    const tabs = DATA.tables.tables.filter(t => t.boardId === b.id).length;
    return pinRowHtml('d:'+b.id, b.name, `${b.id} · ${secs} 节 · ${tabs} 表`);
  }).join('');
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">总览 · 自定义</div>
    <h2>固定快捷</h2>
    <p data-ex>只把真正要用的入口放到总览。产品、六科、知识板块、工具和法依程式板块都可以单独开关，不改动原页面。</p>
    <div class="pin-manager-summary"><b id="pinManagerCount">${state.pins.length}</b> 项已固定在总览</div>
    <div class="pin-group"><div class="pin-group-head"><h3>三个产品</h3><span>产品级入口</span></div><div class="pin-group-grid">${productRows}</div></div>
    <div class="pin-group"><div class="pin-group-head"><h3>解行相应 · ${COUNT.boards} 板块</h3><span>知识板块 · ${COUNT.boards}</span></div>${knowledgeGroups}</div>
    <div class="pin-group"><div class="pin-group-head"><h3>巧传成范</h3><span>工具 · ${COUNT.tools}</span></div>${toolGroups}</div>
    <div class="pin-group"><div class="pin-group-head"><h3>法依程式</h3><span>建设板块 · 7</span></div><div class="pin-group-grid">${buildRows}</div></div>
    <div class="actions"><button class="btn ghost" data-action="reset-pins">恢复默认三项</button><button class="btn" data-action="close-drawer">完成</button></div>
  `);
}
function openBoard(id, hitCardId, taskId){
  const b = boardById(id); if (!b) return;
  const shadowUrl = SHADOW[id];
  const task = taskId ? state.tasks.find(t => t.id === taskId) : null;
  const hitCard = hitCardId ? (DATA.cards || []).find(c => c.id === hitCardId) : null;
  const boardCards = (DATA.cards || []).filter(c => c.bid === id);
  const cardChips = boardCards.slice(0, 12).map(c => `<button data-action="open-card" data-board="${esc(id)}" data-card="${esc(c.id)}" data-task="${esc(taskId || '')}">${esc(c.title)}</button>`).join('');
  const taskHtml = task ? `<div class="hit-card"><div class="kicker">当前任务 · ${task.done ? '已完成' : '进行中'}</div><b>${esc(task.title)}</b><small>${task.minutes || 15} 分钟 · 卡片看完后回到这里收口</small><div class="actions" style="margin-top:6px"><button class="btn ghost small" data-action="back-today">返回今日</button>${task.done ? '' : `<button class="btn small" data-action="task-done" data-task="${esc(task.id)}">完成这项任务</button>`}</div></div>` : '';
  const hitCardHtml = hitCard ? `<div class="hit-card"><div class="kicker">知识卡 · ${esc(hitCard.subject)}</div><b>${esc(hitCard.title)}</b><small>所属板块 · ${esc(hitCard.board)}</small><div class="actions" style="margin-top:6px"><button class="btn small" data-action="open-card-page" data-id="${esc(hitCard.id)}">打开这张卡</button>${task && !task.done ? `<button class="btn ghost small" data-action="task-done" data-task="${esc(task.id)}">完成当前任务</button>` : ''}</div></div>` : '';
  const primary = shadowUrl
    ? (route === 'canonical'
      ? `<button class="btn" data-action="open-url" data-url="${esc(shadowUrl)}">打开新版</button><button class="btn ghost" data-action="open-knowledge">在解行相应打开</button>`
      : `<button class="btn" data-action="open-knowledge">在解行相应打开</button><button class="btn ghost" data-action="open-url" data-url="${esc(shadowUrl)}">看新版</button>`)
    : `<button class="btn" data-action="open-knowledge">在解行相应打开</button>`;
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">知识板块 · ${esc(b.subject)}</div>
    <h2>${esc(b.title)}</h2>
    <div class="hero-meta"><span class="pill blue">${esc(b.subject)}</span><span class="pill">${esc(TEMPLATE_LABEL[b.template] || b.template)}</span><span class="pill">${b.count} 卡</span><span class="pill">${esc(STATUS_LABEL[b.status] || b.status)}</span></div>
    ${taskHtml}
    ${hitCardHtml}
    <h3>本板块知识卡</h3><p>先选一张卡，下方会出现「打开这张卡」直进正文；今日任务不会被切走。${boardCards.length > 12 ? `这里列前 12 张，完整列表与筛选进板块页（共 ${boardCards.length} 张）。` : `共 ${boardCards.length} 张。`}</p>
    <div class="kind-tabs">${cardChips || '<span class="footnote">本板块暂无可列卡片。</span>'}</div>
    <h3>承载方式</h3><p>${esc(TEMPLATE_LABEL[b.template] || b.template)}：${b.template==='concept'?'定义、内涵/外延、判定、关系、反例。':b.template==='reading'?'文本类型、结构、证据、题型。':b.template==='writing'?'审题、结构、论证、语言、修改。':b.template==='experiment'?'目的、原理、器材、步骤、现象、误差。':b.template==='problem'?'题型识别、解法、错因、变式。':'方法步骤、适用、失效、反例。'}</p>
    <div class="actions">${primary}<button class="btn ghost" data-action="open-board-page" data-id="${esc(b.id)}">进入板块页</button><button class="btn ghost" data-action="method-from-board" data-id="${esc(b.id)}">用方法拆这个板块</button>${pinToggleHtml('b:'+b.id)}</div>
    <details class="board-advanced">
      <summary>高级 · 内容版本</summary>
      <p data-ex class="footnote">内容版本已统一：同一份板块与卡片只有本页这一处，不再有影子副本可切。</p>
    </details>
  `);
}
function toolboxBase(){ if (window.WBDesktop && window.WBDesktop.isDesktop) return 'zones/toolbox/';
  const h = location.hostname;
  /* 本地一律走 8090：/api/* 只在那台服务上，嵌静态副本会把接口打到 8772 变 404 */
  if (h === '127.0.0.1' || h === 'localhost') return 'http://127.0.0.1:8090/';
  return URLS.toolbox;
}
function toolEmbedUrl(id){ const t = toolById(id); if (!t) return ''; const q = window.WB.graphView.query(id, state.toolGraphView); return t.embed ? t.embed + (q ? '?' + q + '&' : '?') + 'embed=1' : toolboxBase().replace(/\?.*$/, '') + '?embed=1' + (q ? '&' + q : '') + '#' + encodeURIComponent(id); }
function toolWindowUrl(id){ const t = toolById(id); if (!t) return ''; const theme = document.body.dataset.theme === 'dark' ? 'dark' : 'light'; const base = document.documentElement.dataset.base || 'coldlight'; const q = window.WB.graphView.query(id, state.toolGraphView); if (t.embed) { const raw = String(t.embed).replace(/([?&])embed=1&?/, '$1').replace(/[?&]$/, ''); return raw + (q ? (raw.indexOf('?') >= 0 ? '&' : '?') + q : ''); } return `${toolboxBase()}?theme=${theme}&base=${encodeURIComponent(base)}${q ? '&' + q : ''}#${encodeURIComponent(id)}`; }
if (window.WB) window.WB.toolWindowUrl = toolWindowUrl;
function openTool(id, opts){
  const t = toolById(id); if (!t) return toast('未找到该工具');
  closeDrawer();
  state.toolInline = id; state.toolGraphView = window.WB.graphView.normalize(id, opts && opts.view);
  if (state.view !== 'toolbox') state.view = 'toolbox';
  location.hash = 'toolbox';
  render();
  setTimeout(() => {
    const box = document.getElementById('toolEmbed');
    if (box) box.scrollIntoView({behavior:motionBehavior(), block:'start'});
  }, 60);
}
function floatToolUrl(id){ return toolEmbedUrl(id); }
function openFloatTool(id){
  const t = toolById(id); if (!t) return toast('未找到该工具');
  const root = document.getElementById('floatBound');
  if (!root) return toast('悬浮层未就绪');
  const url = floatToolUrl(id);
  root.innerHTML = `<div class="float-window" id="floatWindow">
    <div class="float-head" id="floatHead"><b>${esc(t.title)} · 悬浮</b><button data-action="open-url" data-url="${esc(toolWindowUrl(t.id))}" title="在浏览器新窗口打开">↗</button><button data-action="close-float" title="关闭悬浮窗">×</button></div>
    <iframe src="${esc(url)}" title="${esc(t.title)} 悬浮窗" loading="eager"></iframe>
  </div>`;
  state.floatTool = id;
  bindFloatDrag();
  if (window.syncToolFrames) window.syncToolFrames();
}
function closeFloatTool(){
  const root = document.getElementById('floatBound');
  if (root) root.innerHTML = '';
  state.floatTool = null;
}
function bindFloatDrag(){
  const win = document.getElementById('floatWindow');
  const head = document.getElementById('floatHead');
  if (!win || !head) return;
  let drag = false, sx = 0, sy = 0, sl = 0, st = 0;
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    drag = true; sx = e.clientX; sy = e.clientY;
    const r = win.getBoundingClientRect(); sl = r.left; st = r.top;
    win.style.left = sl + 'px'; win.style.top = st + 'px'; win.style.right = 'auto'; win.style.bottom = 'auto';
    try { head.setPointerCapture(e.pointerId); } catch(err){}
  });
  head.addEventListener('pointermove', e => {
    if (!drag) return;
    const left = Math.max(4, Math.min(window.innerWidth - win.offsetWidth - 4, sl + e.clientX - sx));
    const top = Math.max(4, Math.min(window.innerHeight - 80, st + e.clientY - sy));
    win.style.left = left + 'px'; win.style.top = top + 'px';
  });
  head.addEventListener('pointerup', () => { drag = false; });
  head.addEventListener('pointercancel', () => { drag = false; });
}
function openBuildTable(dom){
  closeDrawer();
  if (state.view !== 'build') navigate('build');
  if (!dom) return toast('法依程式');
  setTimeout(() => {
    const q = dom.replace(/"/g, '');
    let node = document.querySelector('.build-bt-list li[data-dom="' + q + '"]') || document.getElementById(dom);
    if (!node) { toast('这张表还没落到页内，先按板块名查'); return; }
    const fold = node.closest('details.build-bt');
    if (fold) fold.open = true;
    node.scrollIntoView({behavior:motionBehavior(), block:'center'});
    node.classList.add('focus');
  }, 90);
}
const SEARCH_TYPE_ORDER = {视图:0, 入口:0, 速记:2, 元素:1, 任务:2, 板块:3, 方法:4, 工具:5, 表:6, 知识卡:7};
const VIEW_SEARCH = [
  {type:'视图', title:'今日', meta:'任务与进度', view:'today'},
  {type:'视图', title:'方法', meta:`${COUNT.methods} 条方法`, view:'methods'},
  {type:'视图', title:'真实题库', meta:`${DATA.quiz.count} 题 · 真题 / 导引 / 教材原题`, view:'practice'},
  {type:'视图', title:'元素周期表', meta:'化学本科工具 · 118 元素 · 原子结构 / 化合价 / 反应', view:'periodic'},
  {type:'视图', title:'解行相应', meta:`解行相应 · 六科本科视图 · ${COUNT.boards} 板块`, view:'knowledge'},
  {type:'视图', title:'巧传成范', meta:`巧传成范 · ${COUNT.tools} 工具 + 悬浮窗`, view:'toolbox'},
  {type:'视图', title:'法依程式', meta:`法依程式 · ${COUNT.buildBoards} 板块 · ${COUNT.buildTables} 表`, view:'build'},
  {type:'视图', title:'状态', meta:'健康与内容债', view:'status'}
];
VIEW_SEARCH.push({type:'视图', title:'学情 · 周报', meta:'学习驾驶舱 · 周报导入 · 六科看板', view:'progress'}, {type:'视图', title:'速记', meta:'今日速记 · 待补录 · 复制给 AI', view:'today'}, {type:'入口', title:'必背', meta:'语文必背篇目 · 已背', action:'open-recite'});
function buildSearch(){
  const items = [];
  (DATA.cards || []).forEach(c => items.push({type:'知识卡', title:c.title, meta:`${c.subject} · ${c.board} · ${c.id}`, view:'knowledge', cardId:c.id, boardId:c.bid}));
  DATA.boards.boards.forEach(b => items.push({type:'板块', title:b.title, meta:`${b.subject} · ${b.count} 卡`, view:'knowledge', id:b.id}));
  DATA.tools.tools.filter(t => t.id !== 'logic').forEach(t => items.push({type:'工具', title:t.title, meta:`${GROUP_LABEL[t.group]||t.group} · ${t.id}`, view:'toolbox', id:t.id}));
  DATA.methods.methods.forEach(m => items.push({type:'方法', title:m.title, meta:`${KIND_LABEL[m.action]||m.action}`, view:'methods', id:m.id}));
  DATA.tables.tables.forEach(t => items.push({type:'表', title:t.title, meta:`${t.priority}${t.decisionKey?' · 决策':''}`, view:'build', id:t.id, dom:t.domSectionId}));
  PERIODIC.elements.forEach(e => items.push({type:'元素', title:`${e.name} ${e.symbol}`, meta:`${e.z} 号 · ${periodicCat(e).label} · 第 ${e.period} 周期`, view:'periodic', z:e.z, alias:`${e.symbol} ${e.name} ${e.config || ''}`, note:(e.valence||[]).join(' ') + ' ' + (e.species||[]).map(c=>c.formula+c.name+c.category).join(' ')}));
  return items;
}
const SEARCH = buildSearch();
function searchScore(x, q){
  const title = String(x.title || '').toLowerCase();
  const meta = String(x.meta || '').toLowerCase();
  const note = String(x.note || '').toLowerCase();
  const alias = String(x.alias || '').toLowerCase();
  if (title === q) return 0;
  if (title.startsWith(q)) return 1;
  if (x.type === '板块' && meta.startsWith(q + ' ·')) return 1;
  if (title.includes(q)) return 2;
  if (meta.includes(q) || note.includes(q) || alias.includes(q)) return x.type === '知识卡' ? 4 : 3;
  return 99;
}
function searchHits(q){
  const qq = q.trim().toLowerCase();
  if (!qq) return [];
  const items = [
    ...VIEW_SEARCH,
    ...state.tasks.map(t => ({type:'任务', title:t.title, meta:`${t.done?'已完成':'进行中'} · ${t.minutes||15} 分钟`, view:'today', taskId:t.id, note:t.note||''})),
    ...((window.WB && WB.quickNotes && WB.quickNotes.list) ? WB.quickNotes.list() : []).map(n => ({type:'速记', title:String(n.text||'').replace(/\s+/g,' ').slice(0,36), meta:`${n.done?'已补录':'待补录'} · 今日速记`, view:'today', note:String(n.text||''), noteId:n.id})),
    ...SEARCH
  ];
  return items
    .map(x => ({x, score: searchScore(x, qq)}))
    .filter(v => v.score < 99)
    .sort((a,b) => a.score - b.score || (SEARCH_TYPE_ORDER[a.x.type] ?? 9) - (SEARCH_TYPE_ORDER[b.x.type] ?? 9))
    .slice(0, 24)
    .map(v => v.x);
}
function renderSearch(q){
  const pop = document.getElementById('searchPop');
  const qq = q.trim();
  if (!qq) { pop.classList.remove('show'); pop.innerHTML = ''; state.searchHits = []; state.searchIndex = -1; return; }
  const hits = searchHits(qq);
  state.searchHits = hits;
  if (state.searchIndex >= hits.length) state.searchIndex = hits.length - 1;
  if (!hits.length) {
    pop.innerHTML = `<div class="hit"><span class="type">空</span><b>没有命中内容</b><span class="meta">换关键词</span></div>`;
    pop.classList.add('show');
    return;
  }
  pop.innerHTML = hits.map((x,i) => `<div class="hit ${i === state.searchIndex ? 'sel' : ''}" data-hit="${i}"><span class="type">${esc(x.type)}</span><b>${esc(x.title)}</b><span class="meta">${esc(x.meta)}</span></div>`).join('');
  pop.classList.add('show');
  pop.querySelectorAll('[data-hit]').forEach(el => el.onclick = () => runSearchHit(Number(el.dataset.hit)));
}
function moveSearch(delta){
  if (!state.searchHits.length) return;
  state.searchIndex = (state.searchIndex + delta + state.searchHits.length) % state.searchHits.length;
  renderSearch(state.q);
  const sel = document.querySelector('.search-pop .hit.sel');
  if (sel) sel.scrollIntoView({block:'nearest'});
}
function runSearchHit(i){
  const x = state.searchHits[i];
  if (!x) return;
  const input = document.getElementById('globalSearch');
  input.value = ''; state.q = ''; state.searchHits = []; state.searchIndex = -1;
  document.getElementById('searchPop').classList.remove('show');
  if (x.type === '视图') {
    navigate(x.view);
  } else if (x.type === '入口' && x.action === 'open-recite') {
    handleAction({dataset:{action:'open-recite', title:''}});
  } else if (x.type === '速记') {
    navigate('today'); if (x.noteId) focusTodayTarget('.qn-note[data-qn-id="' + attrSafe(x.noteId) + '"]');
  } else if (x.type === '元素') {
    navigate('periodic'); openElement(x.z);
  } else if (x.type === '任务') {
    navigate('today'); if (x.taskId) focusTodayTarget('.task[data-task-id="' + attrSafe(x.taskId) + '"]');
  } else if (x.type === '知识卡') {
    openCardPage(x.cardId);
  } else if (x.type === '板块') {
    openBoardPage(x.id);
  } else if (x.type === '工具') {
    navigate('toolbox'); openTool(x.id);
  } else if (x.type === '方法') {
    navigate('methods'); openMethod(x.id);
  } else { openBuildTable(x.dom); }
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-action]');
  if (a) { handleAction(a); return; }
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    if (nav.closest('#drawer')) closeDrawer();
    navigate(nav.dataset.nav); return;
  }
  if (e.target.id === 'drawer') closeDrawer();
});
document.getElementById('globalSearch').addEventListener('input', e => { state.q = e.target.value; state.searchIndex = -1; renderSearch(state.q); });
document.addEventListener('input', e => {
  if (e.target.id === 'periodicSearch') {
    state.periodic.q = e.target.value;
    applyPeriodicFilter();
  }
});
document.getElementById('globalSearch').addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.target.value=''; state.q=''; state.searchIndex=-1; renderSearch(''); e.target.blur(); return; }
  if (e.key === 'ArrowDown') { e.preventDefault(); moveSearch(1); return; }
  if (e.key === 'ArrowUp') { e.preventDefault(); moveSearch(-1); return; }
  if (e.key === 'Enter') { e.preventDefault(); runSearchHit(state.searchIndex >= 0 ? state.searchIndex : 0); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('checkin-input')) { e.preventDefault(); const w=e.target.closest('[data-checkin-wrap]'), b=w&&w.querySelector('[data-action="checkin-submit"]'); if (b) handleAction(b); return; }
  const modal = document.querySelector('.drawer.show, .wb-set.open, .wbd-sheet:not([hidden]), #wbOnboard.open'), ae = document.activeElement || {}, typing = ae.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName || '');
  if (!modal && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); const input = document.getElementById('globalSearch'); input.focus(); input.select(); return; }
  if (!modal && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/') { e.preventDefault(); document.getElementById('globalSearch').focus(); }
  if (e.key === 'Escape') closeDrawer();
});
document.addEventListener('click', e => {
  if (!e.target.closest('.search-wrap')) document.getElementById('searchPop').classList.remove('show');
});
document.addEventListener('change', e => {
  const box = e.target.closest('input[data-pin]');
  if (!box) return;
  setPin(box.dataset.pin, box.checked);
});
/* 路由：所有视图只经 WB.router.resolve；认不出的地址落到「找不到」页，不静默回总览 */
function markMissing(why){
  state.missingWhy = why || '这个地址不存在';
  state.missingHash = location.hash;
  state.view = 'missing';
  render();
}
function applyRoute(desc){
  const d = desc || { view: 'today' };
  if (d.view === 'missing') return markMissing('这个地址认不出：' + (d.hash || location.hash));
  if (d.kind === 'card') {
    if (!cardById(d.card)) return markMissing('没有这张知识卡：' + d.card);
    if (state.view === 'card' && state.cardPage === d.card) return;
    state.cardPage = d.card; state.view = 'card'; return render();
  }
  if (d.kind === 'board') {
    if (!boardById(d.board)) return markMissing('没有这个板块：' + d.board);
    if (state.view === 'board' && state.boardPage === d.board) return;
    state.boardPage = d.board; state.view = 'board'; return render();
  }
  if (d.kind === 'lab') {
    if (!labById(d.lab)) return markMissing('没有这张实验卡：' + d.lab);
    if (state.view === 'lab' && state.labPage === d.lab) return;
    state.labPage = d.lab; state.view = 'lab'; return render();
  }
  if (d.kind === 'subview') {
    if (!SUBVIEW_DEFS[d.subview]) return markMissing('没有这个本科视图：' + d.subview);
    state.subView = d.subview; state.view = 'subview'; return render();
  }
  if (d.kind === 'figures') {
    /* 配图库退场：静态配图不再单独成页，改由本科模型/交互台承接（旧书签仍可用）。 */
    if (d.code && !SUBJECT_CODE[d.code]) return markMissing('没有这个学科：' + d.code);
    const target = d.code ? '#/subject/' + d.code : '#/labkit';
    try { history.replaceState(null, '', location.pathname + location.search + target); } catch (e) {}
    if (d.code) { state.subjectPage = d.code; state.subject = SUBJECT_CODE[d.code]; state.secFocus = ''; state.view = 'subject'; }
    else state.view = 'labkit';
    return render();
  }
  if (d.kind === 'map') {
    const code = d.code || '';
    if (code && !(window.WB_MAP || { subjects: [] }).subjects.some(s => s.code === code)) return markMissing('没有这个学科的图：' + code);
    window.__mapState = { code, ci: d.ci, si: d.si };
    state.view = 'map'; return render();
  }
  if (d.kind === 'lesson') { /* 学节直达：仅阅读节不建块；无 active 块才自动开始该节；已有 active 块一律保留 */
    var curL = WB.LS && WB.LS.query && typeof WB.LS.query.current === 'function' ? WB.LS.query.current() : null;
    if (!(window.WB && WB.ReadingOnly && WB.ReadingOnly.has(d.sec)) && !curL && WB.LS && WB.LS.command && typeof WB.LS.command.startSection === 'function') { var lr = WB.LS.command.startSection(d.sec); if (lr && lr.ok === false) return markMissing('这一节现在无法进入：' + (lr.error || '没有可启动的学习块')); }
    state.view = 'lesson'; return render();
  }
  if (d.kind === 'subject' || d.kind === 'subject-section') {
    if (!SUBJECT_CODE[d.subject]) return markMissing('没有这个学科：' + d.subject);
    state.subjectPage = d.subject; state.subject = SUBJECT_CODE[d.subject];
    if (d.sec) {
      if (SUBVIEW_DEFS[d.sec] && subviewIds(d.subject).includes(d.sec)) { state.subView = d.sec; state.view = 'subview'; }
      else if ((window.WB.router.SECTIONS || []).includes(d.sec)) { state.secFocus = d.sec; state.view = 'subject'; }
      else return markMissing('没有这一栏：' + d.subject + '/' + d.sec);
    } else {
      state.secFocus = '';
      state.view = 'subject';
    }
    return render();
  }
  if (d.view === 'labkit') {
    if (state.view === 'labkit' && document.querySelector('#view').childElementCount) return window.dispatchEvent(new CustomEvent('wb-labkit-target', {detail:{lab: d.lab || ''}}));
    state.view = 'labkit'; return render();
  }
  /* 首屏必须画：state.view 的初值就是 today，只比 id 会在首屏直接早退，整页空白 */
  const hostNow = document.getElementById('view');
  if (state.view === d.view && hostNow && hostNow.childElementCount && d.kind !== 'topic') return;
  state.view = d.view;
  return render();
}
window.addEventListener('hashchange', () => applyRoute(window.WB.router.resolve(location.hash)));
function bootApp(){
  applyTheme(); applyRoute(window.WB.router.resolve(location.hash));
  const bootParams = new URLSearchParams(location.search), bootDone = bootParams.get('taskDone');
  if (bootDone) { const bt = state.tasks.find(t => t.id === bootDone); if (bt) { bt.done = true; saveTasks(); toast('已完成：' + bt.title); } bootParams.delete('taskDone'); const cleanSearch = bootParams.toString(); try { history.replaceState(null, '', location.pathname + (cleanSearch ? '?' + cleanSearch : '') + location.hash); } catch(e){} render(); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootApp); else bootApp();
/* 初始路由延后到依赖脚本就绪后执行；不依赖 late-ready 补救，late-ready 仅作幂等兜底 */
const qMethod = new URLSearchParams(location.search).get('m');
if (qMethod && methodById(qMethod)) openMethod(qMethod);
if (/^#\/?settings$/.test(location.hash)) {
  let settingsTries = 0; const settingsTimer = setInterval(() => {
    if (window.WBSettings && window.WBSettings.ready) {
      clearInterval(settingsTimer);
      try { history.replaceState(null, '', location.pathname + location.search + '#today'); } catch(e){}
      window.WBSettings.open();
      return;
    }
    if (++settingsTries > 100) clearInterval(settingsTimer);
  }, 20);
}
