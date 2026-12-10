const APP_VERSION = window.APP_VERSION || ((DATA.manifest.products || []).find(p => p.id === 'workbench') || {}).version || '0.0.0';
const APP_DISPLAY_VERSION = window.APP_DISPLAY_VERSION || ('v' + APP_VERSION.split('-')[0]);
document.title = '守中致通 · 学业工作台 · ' + APP_DISPLAY_VERSION;
const brandVer = document.getElementById('brandVersion');
if (brandVer) brandVer.textContent = APP_DISPLAY_VERSION;
const URLS = {
  knowledge: '../源/知识库/index.html',
  build: '../源/建设区/建设区.html',
  toolbox: '../工具链/墨矩器集/site/index.html',
  subtabs: {
    vocab: '../子台/词汇台.html', grammar: '../子台/语法台.html', method: '../子台/方法台.html',
    experiment: '../子台/实验台.html', model: '../子台/模型台.html', concept: '../子台/概念台.html',
    writing: '../子台/写作台.html', guwen: '../子台/古文台.html'
  }
};
const TASK_KEY = 'xy-v2-tasks-v1';
const METHOD_KEY = 'xy-method-usage-v1';
const PIN_KEY = 'xy-v2-overview-pins-v1';
const QUIZ_KEY = 'xy-v2-quiz-v1';
const REVIEW_KEY = 'xy-v2-card-review-v1';
const REVIEW_INTERVALS = [1, 1, 3, 7, 21, 60];

function localDateStr(d = new Date()){
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 10);
}
function shiftDate(dateStr, days){
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return localDateStr(d);
}
function loadReview(){
  const raw = safeParse(localStorage.getItem(REVIEW_KEY), {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.keys(raw).forEach(id => {
    const v = raw[id];
    if (!v || typeof v !== 'object') return;
    const box = Math.max(0, Math.min(5, Number(v.box) || 0));
    out[id] = { box, due: String(v.due || ''), seen: String(v.seen || '') };
  });
  return out;
}
function saveReview(){ try { localStorage.setItem(REVIEW_KEY, JSON.stringify(state.review)); } catch(e){} }
function reviewCard(id, remembered){
  const old = state.review[id] || { box: 0, due: '', seen: '' };
  const box = remembered ? Math.min(5, (old.box || 0) + 1) : 0;
  const days = remembered ? REVIEW_INTERVALS[box] : 1;
  state.review[id] = { box, due: shiftDate(localDateStr(), days), seen: localDateStr() };
  saveReview();
  toast(remembered ? `已记一次，${days} 天后复习` : '已放回明日复习');
  render();
}
function reviewStatus(id){
  const r = state.review[id];
  if (!r) return '未标记 · 看过就记一次';
  const today = localDateStr();
  if (!r.due || r.due <= today) return `第 ${r.box} 盒 · 今日到期`;
  return `第 ${r.box} 盒 · ${r.due} 再复习`;
}
function reviewDue(){
  const today = localDateStr();
  return Object.keys(state.review)
    .filter(id => state.review[id].due && state.review[id].due <= today && cardById(id))
    .map(id => ({ id, card: cardById(id), rec: state.review[id] }))
    .sort((a, b) => String(a.rec.due).localeCompare(String(b.rec.due)));
}
function randomWeakCard(subject){
  const pool = (DATA.cards || []).filter(c => c.subject === subject && c.bid);
  if (!pool.length) return toast('这个学科还没有可打开的卡');
  const c = pool[Math.floor(Math.random() * pool.length)];
  openCardPage(c.id);
}

const DEFAULT_PINS = ['p:knowledge', 'p:toolbox', 'p:build'];
const DEFAULT_TASKS = [];
const SUBJECT_ORDER = ['全部','语文','数学','英语','物理','化学','生物'];
const SUBJECT_CODE = {YW:'语文',SX:'数学',YY:'英语',WL:'物理',HX:'化学',SW:'生物'};
const SUBJECT_CODE_BY_NAME = Object.fromEntries(Object.entries(SUBJECT_CODE).map(([code,name]) => [name, code]));
const TEMPLATE_LABEL = {concept:'概念板',method:'方法板',problem:'题型板',experiment:'实验板',reading:'阅读板',writing:'写作板'};
const SUBTABLES = (DATA.subtables && DATA.subtables.subtables) || [];
const SUBTABLE_MASTER = (DATA.subtables && DATA.subtables.master) || {stats:[]};
const STATUS_LABEL = {active:'在用',reference:'参考',draft:'草稿',archived:'归档'};
const SHADOW = {"HX-B01":"shadow/index.html#HX-B01","HX-B02":"shadow/index.html#HX-B02","HX-B03":"shadow/index.html#HX-B03","HX-B04":"shadow/index.html#HX-B04","HX-B05":"shadow/index.html#HX-B05","HX-B06":"shadow/index.html#HX-B06","HX-B07":"shadow/index.html#HX-B07","SW-B01":"shadow/index.html#SW-B01","SW-B02":"shadow/index.html#SW-B02","SW-B03":"shadow/index.html#SW-B03","SW-B04":"shadow/index.html#SW-B04","SW-B05":"shadow/index.html#SW-B05","SW-B06":"shadow/index.html#SW-B06","SW-B07":"shadow/index.html#SW-B07","SX-B01":"shadow/index.html#SX-B01","SX-B02":"shadow/index.html#SX-B02","SX-B03":"shadow/index.html#SX-B03","SX-B04":"shadow/index.html#SX-B04","SX-B05":"shadow/index.html#SX-B05","SX-B06":"shadow/index.html#SX-B06","SX-B07":"shadow/index.html#SX-B07","SX-B08":"shadow/index.html#SX-B08","SX-B09":"shadow/index.html#SX-B09","WL-B01":"shadow/index.html#WL-B01","WL-B02":"shadow/index.html#WL-B02","WL-B03":"shadow/index.html#WL-B03","WL-B04":"shadow/index.html#WL-B04","WL-B05":"shadow/index.html#WL-B05","WL-B06":"shadow/index.html#WL-B06","YW-B01":"shadow/index.html#YW-B01","YW-B02":"shadow/index.html#YW-B02","YW-B03":"shadow/index.html#YW-B03","YW-B04":"shadow/index.html#YW-B04","YW-B05":"shadow/index.html#YW-B05","YW-B06":"shadow/index.html#YW-B06","YY-B01":"shadow/index.html#YY-B01","YY-B02":"shadow/index.html#YY-B02","YY-B03":"shadow/index.html#YY-B03","YY-B04":"shadow/index.html#YY-B04","YY-B05":"shadow/index.html#YY-B05","YY-B06":"shadow/index.html#YY-B06","YY-B07":"shadow/index.html#YY-B07","YY-B08":"shadow/index.html#YY-B08"};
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
const GROUP_LABEL = {entry:'入口',learning:'学习',calculation:'计算',text:'文本',efficiency:'效率',logic:'逻辑',ai:'AI'};
let practiceRun = null;
const state = {
  view: 'today', subject: '全部', toolGroup: '全部', methodKind: '全部',
  q: '', searchIndex: -1, searchHits: [], boardFocus: '', tasks: loadTasks(), methodCursor: 0, routes: loadRoutes(), pins: loadPins(), quiz: null, review: loadReview(),
  periodic: {category:'all', focus:false, q:''}, knowledgeSub: null, subjectPage: null, boardPage: null, cardPage: null, floatTool: null, toolInline: null, subjectMode: 'knowledge', subjectSubtable: ''
};

function safeParse(raw, fallback){ try { const v = JSON.parse(raw); return v == null ? fallback : v; } catch(e){ return fallback; } }
function loadTasks(){
  const saved = safeParse(localStorage.getItem(TASK_KEY), null);
  if (Array.isArray(saved)) return saved.map(t => ({...t, done: !!t.done}));
  return DEFAULT_TASKS.map(t => ({...t, done:false}));
}
function saveTasks(){ try { localStorage.setItem(TASK_KEY, JSON.stringify(state.tasks)); } catch(e){} }

                                        
const QUIZ = (DATA.quiz && DATA.quiz.questions) || [];
const QUIZ_MAP = new Map(QUIZ.map(q => [q.no, q]));
const PERIODIC = DATA.periodic || {elements:[], categories:[]};
const PERIODIC_BY_Z = new Map((PERIODIC.elements || []).map(e => [e.z, e]));
const PERIODIC_CAT = Object.fromEntries((PERIODIC.categories || []).map(c => [c.id, c]));
const WRONG_CAUSES = ['知识点缺失','审题失误','计算失误','表述不规范'];
practiceRun = WB.practiceRun.create({
  state: state,
  quiz: QUIZ,
  quizMap: QUIZ_MAP,
  cards: DATA.cards || [],
  boards: DATA.boards.boards,
  keys: { quiz: QUIZ_KEY, tasks: TASK_KEY },
  storage: localStorage,
  safeParse: safeParse,
  migrateLegacyProgress: typeof migrateLegacyProgress === 'function' ? migrateLegacyProgress : null,
  legacyMap: window.WB_LEGACY_QUIZ_MAP,
  saveTasks: saveTasks,
  toast: toast,
  closeDrawer: closeDrawer,
  navigate: navigate,
  render: render
});
state.quiz = practiceRun.load();

/* 运行层委托：实现已移入 src/modules/practice-run.js；此处只保留宿主接口。 */
function saveQuiz(){ return practiceRun.save(); }
function quizById(id){ return practiceRun.quizById(id); }
function quizSubject(q){ return practiceRun.quizSubject(q); }
function quizBid(q){ return practiceRun.quizBid(q); }
function quizBoardName(q){ return practiceRun.quizBoardName(q); }
function quizAnswerText(q){ return practiceRun.quizAnswerText(q); }
function practiceStats(){ return practiceRun.stats(); }
function startPractice(opts){ return practiceRun.start(opts); }
function answerQuiz(choice){ return practiceRun.answer(choice); }
function showSubjectiveAnswer(){ return practiceRun.showSubjective(); }
function selfScoreQuiz(correct){ return practiceRun.selfScore(correct); }
function finishPractice(){ return practiceRun.finish(); }
function nextQuiz(){ return practiceRun.next(); }

function practiceSetupHtml(){
  const st = practiceStats();
  const obj = QUIZ.filter(q => q.type !== '主观').length;
  const sub = QUIZ.filter(q => q.type === '主观').length;
  const resume = state.quiz.session && !state.quiz.session.finished
    ? `<div class="quiz-feedback"><b>上次练到第 ${state.quiz.session.idx + 1} / ${state.quiz.session.ids.length} 题</b><p>记录已保存在本机。继续做完，正确率会自动回写今日任务。</p><div class="quiz-actions"><button class="btn small" data-action="practice-resume">继续上次</button><button class="btn ghost small" data-action="practice-drop">放弃本组</button></div></div>`
    : '';
  const weak = Object.entries(state.quiz.wrong || {})
    .map(([id, w]) => ({q: quizById(id), w}))
    .filter(x => x.q)
    .sort((a,b) => (b.w.count || 0) - (a.w.count || 0))
    .slice(0, 4);
  return `<div class="practice-grid">
    <div class="card">
      <div class="section-title"><h2>开始一组</h2><p>本机判分 · 不联网 · 记录可导出</p></div>
      ${resume}
      <div class="quiz-mini-stats">
        <div><span>客观题</span><b>${obj}</b></div>
        <div><span>主观题</span><b>${sub}</b></div>
        <div><span>累计正确率</span><b>${st.answered ? st.pct + '%' : '—'}</b></div>
      </div>
      <div class="quiz-actions">
        <button class="btn" data-action="practice-start" data-limit="10">混合 10 题</button>
        <button class="btn ghost" data-action="practice-start" data-limit="10" data-wrong="1">错题重练</button>
        <button class="btn ghost" data-action="practice-start" data-limit="5" data-subjective="1">主观专项</button>
      </div>
      <div class="section-title" style="margin-top:18px"><h2>按学科</h2><p>没有语文/英语客观题，语言类走原子台</p></div>
      <div class="quiz-actions">
        ${['化学','生物','数学','物理'].map(s => `<button class="btn ghost small" data-action="practice-start" data-subject="${s}" data-limit="10">${s}</button>`).join('')}
      </div>
      ${weak.length ? `<div class="section-title" style="margin-top:18px"><h2>薄弱点</h2><p>按错题次数排序</p></div><div class="chip-row">${weak.map(x => `<button class="chip" data-action="practice-wrong-retry" data-id="${esc(x.q.no)}">${esc(quizBoardName(x.q))} · ${x.w.count || 1}</button>`).join('')}</div>` : ''}
    </div>
    <div class="card">
      <div class="section-title"><h2>按板块</h2><p>43 个板块；无题的板块自动回退到学科</p></div>
      <label class="field"><span>选择板块</span><select id="practiceBoard">${DATA.boards.boards.map(b => `<option value="${esc(b.id)}">${esc(b.subject)} · ${esc(b.title)} · ${b.count} 卡</option>`).join('')}</select></label>
      <div class="quiz-actions"><button class="btn small" data-action="practice-start-board">练这个板块</button><button class="btn ghost small" data-action="practice-tab" data-tab="wrong">看错题本</button></div>
      <div class="mini" style="margin-top:14px">
        <div class="mini-row"><span>累计作答</span><b>${st.answered} 题</b></div>
        <div class="mini-row"><span>错题本</span><b>${st.wrong} 道</b></div>
        <div class="mini-row"><span>今日</span><b>${st.today} 题</b></div>
      </div>
    </div>
  </div>`;
}
function quizQuestionHtml(){
  const s = state.quiz.session;
  const q = quizById(s.ids[s.idx]);
  if (!q) return `<div class="practice-empty">题目不存在，可能题库已更新。</div>`;
  const answered = s.answers[q.no];
  const shown = s.shown[q.no];
  const options = q.type === '判断'
    ? [['A', q.a || '正确'], ['B', q.b || '错误']]
    : (q.opts || []).map((text, i) => [String.fromCharCode(65 + i), text]);
  const pct = Math.round((s.idx + (answered ? 1 : 0)) / s.ids.length * 100);
  const optsHtml = options.map(([letter, text]) => {
    let cls = 'quiz-opt';
    if (answered) {
      if (String(letter) === String(q.ans)) cls += ' correct';
      else if (String(letter) === String(answered.choice)) cls += ' wrong';
    }
    return `<button class="${cls}" data-action="practice-answer" data-choice="${esc(letter)}" ${answered ? 'disabled' : ''}><span class="letter">${esc(letter)}</span><span>${esc(text)}</span></button>`;
  }).join('');
  let feedback = '';
  if (answered) {
    const good = answered.correct;
    feedback = `<div class="quiz-feedback ${good ? 'good' : 'bad'}">
      <b>${good ? '答对了' : '答错了'}${q.type === '主观' ? '' : ' · 正确答案 ' + esc(quizAnswerText(q))}</b>
      ${q.ans ? `<p class="ans-line">${esc(q.ans)}</p>` : ''}
      ${q.exp ? `<p>${esc(q.exp)}</p>` : ''}
    </div>`;
  } else if (q.type === '主观') {
    feedback = !shown
      ? `<div class="quiz-feedback"><b>主观题 · 先自己写要点</b><p>写完再对照参考答法自评。参考答法由原 ref 整理，不是官方标准答案。</p><div class="quiz-actions"><button class="btn small" data-action="practice-show-answer">对照参考答法</button></div></div>`
      : `<div class="quiz-feedback good"><b>参考答法 · ${esc(q.ansStatus || 'ref-derived')}</b><p class="ans-line">${esc(q.ans || q.ref || '')}</p><p>${esc(q.exp || '')}</p><div class="quiz-actions"><button class="btn small" data-action="practice-self" data-correct="1">答到要点</button><button class="btn ghost small" data-action="practice-self" data-correct="0">未答到</button></div></div>`;
  }
  return `<div class="quiz-head">
    <div class="meta"><span class="pill blue">${esc(q.type)}</span><span class="pill">${esc(quizSubject(q))} · ${esc(quizBoardName(q))}</span><span class="pill">${esc(q.no)}</span></div>
    <div class="actions"><span class="pill">${s.idx + 1} / ${s.ids.length}</span><button class="btn ghost small" data-action="practice-drop">结束本组</button></div>
  </div>
  <div class="quiz-progress"><i style="width:${pct}%"></i></div>
  <h2 class="quiz-q">${esc(q.q)}</h2>
  ${options.length ? `<div class="quiz-opts">${optsHtml}</div>` : ''}
  ${feedback}
  <div class="quiz-actions">
    ${answered ? `<button class="btn" data-action="practice-next">${s.idx >= s.ids.length - 1 ? '看本组结果' : '下一题'}</button>` : ''}
    ${q.type === '主观' && !answered ? `<span class="footnote">主观题不自动判分，按要点自评。</span>` : ''}
  </div>`;
}
function practiceSummaryHtml(){
  const s = state.quiz.session;
  const total = s.ids.length;
  const score = s.score || 0;
  const pct = s.pct || 0;
  const entries = Object.entries(s.answers || {}).map(([id, rec]) => ({q: quizById(id), rec})).filter(x => x.q);
  const missed = entries.filter(x => !x.rec.correct);
  const task = s.taskId ? state.tasks.find(t => t.id === s.taskId) : null;
  return `<div class="quiz-summary">
    <div class="kicker">本组完成 · ${esc(new Date().toLocaleString('zh-CN'))}</div>
    <div class="score">${score}<small> / ${total}</small></div>
    <div class="pill ${pct >= 60 ? 'teal' : 'amber'}">正确率 ${pct}%</div>
    <p>${pct >= 60 ? '达到 60% 阈值。' : '低于 60% 阈值，建议看错题后再来一组。'}${task ? (task.done ? ' 今日任务已标记完成。' : ' 今日任务尚未完成，达到 60% 会自动回写。') : ''}</p>
    ${missed.length ? `<div style="text-align:left;margin-top:14px"><div class="section-title"><h2>本组错题</h2><p>${missed.length} 道</p></div>${missed.slice(0,8).map(x => `<div class="wrong-item"><div class="meta"><span class="pill">${esc(x.q.type)}</span><span class="pill">${esc(quizBoardName(x.q))}</span></div><div class="q">${esc(x.q.q)}</div></div>`).join('')}</div>` : `<p>本组没有错题。</p>`}
    <div class="quiz-actions" style="justify-content:center">
      <button class="btn" data-action="practice-retry">重练本组</button>
      <button class="btn ghost" data-action="practice-start" data-limit="10">换一组</button>
      <button class="btn ghost" data-action="practice-tab" data-tab="wrong">看错题本</button>
      <button class="btn ghost" data-action="practice-tab" data-tab="progress">看进度</button>
    </div>
  </div>`;
}
function practiceWrongHtml(){
  const rows = Object.entries(state.quiz.wrong || {})
    .map(([id, w]) => ({q: quizById(id), w}))
    .filter(x => x.q)
    .sort((a,b) => (b.w.lastAt || 0) - (a.w.lastAt || 0));
  if (!rows.length) return `<div class="practice-empty">错题本是空的。做一组题，答错会自动进来。</div>`;
  return `<div class="quiz-head"><div class="meta"><span class="pill amber">${rows.length} 道错题</span><span class="pill">连续答对 2 次自动移出</span></div><div class="actions"><button class="btn ghost small" data-action="practice-start" data-limit="10" data-wrong="1">全部重练</button></div></div>
    ${rows.map(({q,w}) => `<div class="wrong-item">
      <div class="meta"><span class="pill blue">${esc(q.type)}</span><span class="pill">${esc(quizSubject(q))} · ${esc(quizBoardName(q))}</span><span class="pill">错 ${w.count || 1} 次</span><span class="pill">${w.lastAt ? new Date(w.lastAt).toLocaleDateString('zh-CN') : ''}</span></div>
      <div class="q">${esc(q.q)}</div>
      <div class="chip-row">${WRONG_CAUSES.map(c => `<button class="chip ${w.cause === c ? 'on' : ''}" data-action="practice-cause" data-id="${esc(q.no)}" data-cause="${c}">${c}</button>`).join('')}</div>
      <div class="quiz-actions"><button class="btn small" data-action="practice-wrong-retry" data-id="${esc(q.no)}">重练这题</button><button class="btn ghost small" data-action="practice-wrong-remove" data-id="${esc(q.no)}">移出错题</button></div>
    </div>`).join('')}`;
}
function practiceProgressHtml(){
  const st = practiceStats();
  const hist = state.quiz.history || [];
  const bySubject = {};
  hist.forEach(x => { const s = x.subject || '其他'; bySubject[s] = bySubject[s] || {n:0, c:0}; bySubject[s].n++; if (x.correct) bySubject[s].c++; });
  const byBoard = {};
  hist.forEach(x => { const b = quizBoardName(quizById(x.no)); if (!b) return; byBoard[b] = byBoard[b] || {n:0, c:0}; byBoard[b].n++; if (x.correct) byBoard[b].c++; });
  const weakBoards = Object.entries(byBoard).map(([name,v]) => ({name, ...v, pct: v.n ? Math.round(v.c/v.n*100) : 0})).filter(x => x.n >= 2).sort((a,b) => a.pct - b.pct).slice(0, 6);
  const causes = {};
  Object.values(state.quiz.wrong || {}).forEach(w => { if (w.cause) causes[w.cause] = (causes[w.cause] || 0) + 1; });
  return `<div class="quiz-mini-stats">
      <div><span>累计作答</span><b>${st.answered}</b></div>
      <div><span>正确率</span><b>${st.answered ? st.pct + '%' : '—'}</b></div>
      <div><span>错题本</span><b>${st.wrong}</b></div>
    </div>
    <div class="practice-grid">
      <div class="card">
        <div class="section-title"><h2>学科正确率</h2><p>只统计本机作答</p></div>
        <div class="progress-bars">${Object.entries(bySubject).sort((a,b)=>b[1].n-a[1].n).map(([s,v]) => `<div class="progress-bar-row"><span>${esc(s)}</span><i><em style="width:${v.n?Math.round(v.c/v.n*100):0}%"></em></i><span>${v.n?Math.round(v.c/v.n*100):0}% · ${v.n}题</span></div>`).join('') || '<div class="practice-empty">还没有作答记录。</div>'}</div>
      </div>
      <div class="card">
        <div class="section-title"><h2>薄弱板块</h2><p>至少作答 2 题</p></div>
        ${weakBoards.length ? `<div class="progress-bars">${weakBoards.map(x => `<div class="progress-bar-row"><span title="${esc(x.name)}">${esc(x.name)}</span><i><em style="width:${x.pct}%"></em></i><span>${x.pct}%</span></div>`).join('')}</div>` : '<div class="practice-empty">样本还不够，再练几组。</div>'}
        ${Object.keys(causes).length ? `<div class="section-title" style="margin-top:12px"><h2>错因分布</h2><p>已标注的错题</p></div><div class="chip-row">${Object.entries(causes).map(([c,n]) => `<span class="chip on">${esc(c)} · ${n}</span>`).join('')}</div>` : ''}
      </div>
    </div>
    <div class="card">
      <div class="section-title"><h2>最近作答</h2><p>最多显示 10 条</p></div>
      ${hist.slice(0,10).map(x => { const q = quizById(x.no); return `<div class="history-row"><b>${esc(q ? q.q : x.no)}</b><span class="pill ${x.correct?'teal':'rose'}">${x.correct?'对':'错'}</span><span>${new Date(x.at).toLocaleString('zh-CN')}</span></div>`; }).join('') || '<div class="practice-empty">还没有作答记录。</div>'}
      <div class="quiz-actions"><button class="btn ghost small" data-action="practice-export">导出练习记录</button><button class="btn ghost small" data-action="practice-tab" data-tab="do">回到做题</button></div>
    </div>`;
}
function viewPractice(){
  const st = practiceStats();
  const s = state.quiz;
  const body = s.tab === 'wrong' ? practiceWrongHtml()
    : s.tab === 'progress' ? practiceProgressHtml()
    : (s.session ? (s.session.finished ? practiceSummaryHtml() : quizQuestionHtml()) : practiceSetupHtml());
  return `<section class="page">
    <div class="page-head">
      <div><div class="kicker">练习 · 本机</div><h1>练习</h1><div class="sub">970 道题全部在本地。客观题即时判分，主观题对照 ref-derived 参考答法自评；错题、正确率、任务完成都写回本机。</div></div>
      <div class="actions"><span class="pill blue">${QUIZ.filter(q=>q.type!=='主观').length} 客观</span><span class="pill amber">${QUIZ.filter(q=>q.type==='主观').length} 主观</span><span class="pill teal">正确率 ${st.answered ? st.pct+'%' : '—'}</span><span class="pill rose">错题 ${st.wrong}</span><button class="pill" data-action="open-toolbox">学科练习入口 ↗</button></div>
    </div>
    <div class="practice-tabs">
      <button class="${s.tab==='do'?'on':''}" data-action="practice-tab" data-tab="do">做题</button>
      <button class="${s.tab==='wrong'?'on':''}" data-action="practice-tab" data-tab="wrong">错题本 ${st.wrong ? `<span class="count">${st.wrong}</span>` : ''}</button>
      <button class="${s.tab==='progress'?'on':''}" data-action="practice-tab" data-tab="progress">进度</button>
    </div>
    <div class="practice-shell">${body}</div>
  </section>`;
}

                              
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
    (e.compounds||[]).map(c => c.formula + c.name).join(' '),
    (e.equations||[]).join(' '), e.summary, (periodicCat(e).label || '')].join(' ').toLowerCase();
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
  const compounds = (e.compounds || []).length
    ? `<div class="element-compounds">${e.compounds.map(x => `<div class="element-compound"><b>${esc(x.formula)}</b><small>${esc(x.name)}</small></div>`).join('')}</div>`
    : '<p class="footnote">高中阶段不要求掌握该元素的常见化合物；这里不生成未核对的卡片。</p>';
  const equations = (e.equations || []).length
    ? `<div class="element-equations">${e.equations.map((eq, i) => `<div class="equation-row"><i>${i + 1}</i><code>${esc(eq)}</code></div>`).join('')}</div>`
    : '<p class="footnote">该元素在高中阶段不要求反应方程；这里不生成未核对的方程式。</p>';
  const relations = (e.relations || []).length
    ? `<div class="element-chip-row">${e.relations.map(x => `<span>${esc(x)}</span>`).join('')}</div>`
    : '<p class="footnote">暂无关联卡片。</p>';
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
      <h3>常见化合物</h3>
      ${compounds}
      <h3>常见反应</h3>
      ${equations}
      <h3>关联元素 / 化合物</h3>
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
      knowledge: { label:'产品入口', title:'解行相应', meta:`${DATA.boards.boards.length} 板块 · ${(DATA.cards||[]).length.toLocaleString('zh-CN')} 张知识卡`, action:'open-knowledge' },
      toolbox: { label:'产品入口', title:'巧传成范', meta:'17 工具 · 六科本科子台归解行相应', action:'open-toolbox' },
      build: { label:'产品入口', title:'法依程式', meta:'9 面板 · 64 表 · 12 决策表', action:'open-build' }
    };
    return products[id] ? { ...products[id], kind, id, key } : null;
  }
  if (kind === 's') {
    const s = SUBTABLES.find(x => x.id === id); if (!s) return null;
    return { label:'解行相应 · 子台', title:s.name, meta:`${(s.views || []).length} 视图 · ${s.role || s.head || ''}`, action:'open-subtable', kind, id, key };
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
  return `<div class="pin-tile" data-action="${p.action}" ${p.kind === 'p' || p.kind === 'g' ? '' : p.kind === 's' ? `data-subtable="${esc(p.id)}"` : `data-id="${esc(p.id)}"`} role="button" tabindex="0">
    <div class="pin-top"><span>${esc(p.label)}</span><button class="pin-x" data-action="unpin" data-pin="${esc(key)}" title="从总览移除">×</button></div>
    <b>${esc(p.title)}</b>
    <small>${esc(p.meta)}</small>
  </div>`;
}
function pinGridHtml(){
  if (!state.pins.length) return `<div class="pin-empty"><b>总览快捷为空</b><span>从产品、子台、板块或工具里固定入口，只显示你常用的。</span><button class="btn ghost small" data-action="manage-pins">选择入口</button></div>`;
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
  const done = state.tasks.filter(t => t.done).length;
  return {done, total: state.tasks.length, pct: state.tasks.length ? Math.round(done / state.tasks.length * 100) : 0, practice: practiceStats()};
}
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2600);
}
function external(url, label){
  if (!url) return toast('该入口暂未配置');
  if (location.protocol === 'http:' && url.indexOf('../../..') === 0) {
    toast('该入口是本地文件路径；请用本地文件模式打开守中致通。');
    return;
  }
  let target = url;
  if (url === URLS.toolbox) {
    try {
      const u = new URL(url, location.href);
      u.searchParams.set('return', location.href.split('#')[0] + '#today');
      target = u.href;
    } catch(e){}
  }
  try { localStorage.setItem('xy-last-context', JSON.stringify({route:target, title:label || '', view:state.view, at:Date.now()})); } catch(e){}
  window.open(target, '_blank', 'noopener');
}
function openStyleSettings(){
  if (window.WBSettings && typeof window.WBSettings.open === 'function') { window.WBSettings.open(); return; }
  /* settings.js 在本文件之后加载：只等待，不再跳外部原型页（挂载点已移入 config/settings.js） */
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
  window.scrollTo({top:0, behavior:'smooth'});
}
function setActiveNav(){
  const navView = (state.view === 'periodic' || state.view === 'subject' || state.view === 'board' || state.view === 'card') ? 'knowledge' : state.view;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === navView));
  document.querySelectorAll('#nav .rail-group').forEach(g => {
    const on = !!g.querySelector('button.active');
    g.classList.toggle('has-active', on);
    if (on) g.open = true;
  });
  const titles = {today:['一体 · 总览','总览'],methods:['方法层','方法'],practice:['练习','练习'],periodic:['化学 · 本科工具','元素周期表'],subject:['知识库 · 学科','学科'],board:['知识库 · 板块','板块'],card:['知识库 · 卡片','卡片'],knowledge:['解行相应','解行相应'],toolbox:['巧传成范','巧传成范'],build:['法依程式','法依程式'],status:['状态','状态']};
  const t = titles[state.view] || titles.today;
  document.getElementById('crumbKicker').textContent = t[0];
  document.getElementById('crumbTitle').textContent = t[1];
}
function applyTheme(){
  /* 单一真相源：有设置中心时，主题只由 WBSettings 决定 */
  if (window.WBSettings) { window.WBSettings.apply(window.WBSettings.get()); return; }
  try {
    if (localStorage.getItem('wb-settings-v1')) {
      const night = document.body.dataset.theme === 'dark';
      const tb = document.getElementById('themeBtn');
      if (tb) tb.textContent = night ? '☾' : '☀';
      return;
    }
  } catch(e){}
  let theme = 'light';
  try { theme = localStorage.getItem('xy-theme') || 'light'; } catch(e){}
  document.body.dataset.theme = theme;
  try { localStorage.setItem('dsh-theme', theme); } catch(e){}
  const tb = document.getElementById('themeBtn');
  if (tb) { tb.textContent = theme === 'dark' ? '☾' : '☀'; tb.title = theme === 'dark' ? '当前夜间，点击切昼' : '当前昼间，点击切夜'; }
}
function toggleTheme(){
  /* 顶栏与设置里的「昼/夜」是同一套状态，切换即写成明确昼/夜 */
  if (window.WBSettings && typeof window.WBSettings.toggleTheme === 'function') { window.WBSettings.toggleTheme(); return; }
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  document.body.dataset.theme = next;
  try { localStorage.setItem('xy-theme', next); localStorage.setItem('dsh-theme', next); } catch(e){}
  const tb = document.getElementById('themeBtn');
  if (tb) tb.textContent = next === 'dark' ? '☾' : '☀';
  if (state.knowledgeSub) render();
}

                       

function methodCard(m){
  return `<button class="card hover method-card" data-action="open-method" data-id="${esc(m.id)}" style="text-align:left">
    <div class="top"><span class="pill ${KIND_COLOR[m.action] || 'blue'}">${esc(KIND_LABEL[m.action] || m.action)}</span><span class="pill">${esc(m.kind)}</span></div>
    <h3>${esc(m.title)}</h3>
    <p>${esc(m.when)}</p>
    <div class="foot"><span>${(m.steps || []).length} 步</span><span>展开 →</span></div>
  </button>`;
}
function viewMethods(){
  const list = DATA.methods.methods.filter(m => state.methodKind === '全部' || KIND_LABEL[m.action] === state.methodKind);
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">方法层 · 想全 / 拆清 / 验收</div><h1>方法</h1><div class="sub">不是第四位产品，是守中致通的认知元层：把“想全、拆清、验收”变成可执行的动作。</div></div>
      <div class="actions"><span class="pill teal">18 条</span><span class="pill blue">三动作</span><span class="pill amber">可路由</span></div>
    </div>
    <div class="flow">
      <div class="step"><b>想全</b><span>DIVERGE</span><em>系统 / 辩证 / 创新 / 模型：先生产候选，避免漏项。</em></div>
      <div class="step"><b>拆清</b><span>STRUCTURE</span><em>五步 / 三刀 / 七要素 / N²：把问题拆到能动手。</em></div>
      <div class="step"><b>验收</b><span>VALIDATE</span><em>四律 / 谬误 / 证据 / V&V：用反例和证据收口。</em></div>
    </div>
    <div class="card">
      <div class="kind-tabs">
        ${['全部','想全','拆清','验收'].map(k => `<button class="${state.methodKind===k?'on':''}" data-action="filter-method" data-kind="${k}">${k}</button>`).join('')}
      </div>
      <div class="grid g3" style="margin-top:13px">${list.map(methodCard).join('')}</div>
    </div>
  </section>`;
}

                       
function boardCard(b){
  const pinned = state.pins.includes('b:'+b.id);
  return `<div class="card hover board-card ${state.boardFocus===b.id?'focus':''}" style="position:relative">
    <button class="board-open" data-action="open-board" data-id="${esc(b.id)}">
      <div class="top"><span class="pill blue">${esc(b.subject)}</span></div>
      <h3>${esc(b.title)}</h3>
      <div class="count">${esc(TEMPLATE_LABEL[b.template] || b.template)} · <b>${b.count}</b> 张卡</div>
      <div class="meta"><span>${esc(b.id)}</span></div>
    </button>
    <button class="pin-pin ${pinned?'on':''}" data-action="toggle-pin" data-pin="b:${esc(b.id)}" data-pin-icon="1" aria-pressed="${pinned?'true':'false'}" title="${pinned?'取消总览固定':'固定到总览'}">${pinned?'★':'☆'}</button>
  </div>`;
}

function subjectBoards(code){
  const name = SUBJECT_CODE[code] || '';
  return (DATA.boards.boards || []).filter(b => b.subject === name);
}
function subjectQuestionCount(name){
  return (DATA.quiz.questions || []).filter(q => quizSubject(q) === name).length;
}
function subjectCard(name){
  const code = SUBJECT_CODE_BY_NAME[name] || '';
  const boards = (DATA.boards.boards || []).filter(b => b.subject === name);
  const cards = boards.reduce((n, b) => n + (b.count || 0), 0);
  const questions = subjectQuestionCount(name);
  return `<button class="card hover board-card subject-card" data-action="open-subject" data-subject="${code}" style="text-align:left;width:100%;font:inherit;color:inherit">
    <div class="top"><span class="pill blue">${code}</span></div>
    <h3>${esc(name)}</h3>
    <div class="count"><b>${boards.length}</b> 板块 · <b>${cards}</b> 卡 · <b>${questions}</b> 题</div>
    <div class="meta"><span>进入学科 →</span></div>
  </button>`;
}
function chemistryPeriodicCard(){
  return `<button class="subject-subtable-card" data-nav="periodic"><i>118 元素</i><b>元素周期表</b><span>36 个高中重点 · 原子结构 / 化合价 / 反应</span></button>`;
}
function viewSubject(){
  const code = state.subjectPage || 'SX';
  const name = SUBJECT_CODE[code] || '数学';
  const boards = subjectBoards(code).sort((a,b) => String(a.id).localeCompare(String(b.id)));
  const cards = boards.reduce((n, b) => n + (b.count || 0), 0);
  const questions = subjectQuestionCount(name);
  if (!TAXONOMY[code]) loadTaxonomy(code);
  const idx = window.__SUBJECT_SUBTABLE_INDEX__;
  if (!idx) loadSubjectSubtablesIndex();
  const mode = state.subjectMode === 'textbook' ? 'textbook' : 'knowledge';
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">知识库 · 学科</div><h1>${esc(name)}</h1><div class="sub">${boards.length} 个知识板块 · ${cards} 张卡 · ${questions} 道题；本科固定两套分类：${code==='YY'?'文章类型':'课本目录'}与知识板块，另有本科子台。</div></div>
      <div class="actions"><span class="pill blue">${code}</span><span class="pill teal">${boards.length} 板块</span><span class="pill amber">${questions} 题</span><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div>
    </div>
    <div class="subject-tabs">${Object.entries(SUBJECT_CODE).map(([c,n]) => `<button class="${c===code?'on':''}" data-action="open-subject" data-subject="${c}">${n}</button>`).join('')}</div>

    <div class="section-title"><h2>本科子台</h2><p>本科子台按六科归口；点开只加载本科这一台</p></div>
    ${subjectSubtableCards(code)}
    ${subjectSubtableHtml(code)}

    <div class="taxonomy-switch">
      <button class="btn small ${mode==='knowledge'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="knowledge">按知识板块</button>
      <button class="btn small ${mode==='textbook'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="textbook">${code==='YY'?'按文章类型':'按课本目录'}</button>
      <span class="footnote">${mode==='knowledge' ? (code==='YY' ? '听力 / 阅读 / 七选五 / 完形 / 语法 / 应用文 / 读后续写' : '无机化学 / 有机化学、力学 / 电磁学这类分法') : (code==='YY' ? '记叙 / 说明 / 议论 / 应用文 / 读后续写，按语篇类型' : '人教A版 / 人教版 / 统编版，按册—章—节')}</span>
    </div>

    ${mode==='textbook' ? textbookTreeHtml(code) : `
      <div class="section-title"><h2>知识板块</h2><p>二级目录 · 点板块看卡片；右上角 ☆ 固定到总览</p></div>
      <div class="grid g4">${boards.length ? boards.map(boardPageCard).join('') : `<div class="card"><h3>本科目板块待建</h3><p class="footnote">卡片与题目尚未归入板块，先在解行相应看总台。</p></div>`}</div>`}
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
  return (DATA.cards || []).filter(c => c.bid === id);
}
function boardPageQuestions(id){
  return QUIZ.filter(q => quizBid(q) === id);
}
function boardPageCard(b){
  const cards = boardPageCards(b.id).length;
  const questions = boardPageQuestions(b.id).length;
  return `<button class="card hover board-card" data-action="open-board-page" data-id="${esc(b.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
    <div class="top"><span class="pill blue">${esc(b.subject)}</span></div>
    <h3>${esc(b.title)}</h3>
    <div class="count"><b>${cards}</b> 卡 · <b>${questions}</b> 题</div>
    <div class="meta"><span>${esc(b.id)}</span><span>进入板块 →</span></div>
  </button>`;
}
function viewBoard(){
  const b = boardById(state.boardPage || '');
  if (!b) return `<section class="page"><div class="page-head"><div><div class="kicker">知识库 · 板块</div><h1>板块未找到</h1><div class="sub">这个地址没有对应的板块。</div></div><div class="actions"><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div></div></section>`;
  const cards = boardPageCards(b.id);
  const questions = boardPageQuestions(b.id);
  const code = SUBJECT_CODE_BY_NAME[b.subject] || '';
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">知识库 · ${esc(b.subject)} · 板块</div><h1>${esc(b.title)}</h1><div class="sub">${esc(b.id)} · ${cards.length} 张可见卡 · ${questions.length} 道题；卡片点开抽屉，题目可单题开练。</div></div>
      <div class="actions"><span class="pill blue">${esc(b.subject)}</span><span class="pill teal">${cards.length} 卡</span><span class="pill amber">${questions.length} 题</span><button class="btn ghost small" data-action="practice-board" data-board="${esc(b.id)}">开始本板块练习</button><button class="btn ghost small" data-action="open-subject" data-subject="${code}">← ${esc(b.subject)}</button></div>
    </div>
    <div class="section-title"><h2>知识卡</h2><p>${cards.length > 60 ? '列前 60 张，其余用顶部搜索直达' : '本板块全部可见卡'}</p></div>
    <div class="grid g4">${cards.length ? cards.slice(0,60).map(c => `<button class="card hover" data-action="open-card-page" data-id="${esc(c.id)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${esc(c.title)}</h3><div class="meta"><span>${esc(c.id)}</span><span>知识卡</span><span>打开 →</span></div></button>`).join('') : `<div class="card"><h3>本板块暂无卡片</h3><p class="footnote">卡片尚未归入这个板块，先在学科页看其他板块。</p></div>`}</div>
    <div class="section-title"><h2>题目</h2><p>${questions.length > 12 ? '列前 12 道，其余进练习按板块筛' : '本板块全部题'}</p></div>
    <div class="grid g4">${questions.length ? questions.slice(0,12).map(q => `<button class="card hover" data-action="practice-one" data-id="${esc(q.no)}" style="text-align:left;width:100%;font:inherit;color:inherit"><h3>${esc(q.no)}</h3><div class="meta"><span>${esc(q.type || '')}</span><span>${esc(q.lv || '')}</span><span>开始 →</span></div></button>`).join('') : `<div class="card"><h3>本板块暂无题目</h3><p class="footnote">题库尚未归入这个板块，不影响其他板块练习。</p></div>`}</div>
  </section>`;
}

function cardById(id){ return (DATA.cards || []).find(c => c.id === id); }

const CARD_CONTENT = {};
const CARD_CONTENT_LOADING = {};
const TAXONOMY = {};
const TAXONOMY_LOADING = {};
const SUBJECT_SUBTABLES = {};
const SUBJECT_SUBTABLES_LOADING = {};
const SUBJECT_SUBTABLE_CONFIG = {
  YW: [['concept','概念'],['guwen','古文'],['writing','写作']],
  SX: [['concept','概念'],['method','方法']],
  YY: [['concept','概念'],['vocab','词汇'],['grammar','语法']],
  WL: [['concept','概念'],['method','方法'],['experiment','实验']],
  HX: [['concept','概念'],['method','方法'],['experiment','实验']],
  SW: [['concept','概念'],['method','方法'],['experiment','实验']]
};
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
function loadSubjectSubtables(code){
  if (SUBJECT_SUBTABLES[code]) return;
  if (SUBJECT_SUBTABLES_LOADING[code]) return;
  SUBJECT_SUBTABLES_LOADING[code] = true;
  const s = document.createElement('script');
  s.src = 'data/subject-subtables/' + encodeURIComponent(code) + '.js';
  s.onload = () => {
    SUBJECT_SUBTABLES[code] = (window.__SUBJECT_SUBTABLES__ && window.__SUBJECT_SUBTABLES__[code]) || null;
    SUBJECT_SUBTABLES_LOADING[code] = false;
    if (state.view === 'subject') render();
  };
  s.onerror = () => { SUBJECT_SUBTABLES[code] = null; SUBJECT_SUBTABLES_LOADING[code] = false; if (state.view === 'subject') render(); };
  document.head.appendChild(s);
}
function subjectSubtableItems(code){
  const idx = (window.__SUBJECT_SUBTABLE_INDEX__ && window.__SUBJECT_SUBTABLE_INDEX__.subjects && window.__SUBJECT_SUBTABLE_INDEX__.subjects[code]) || null;
  const config = SUBJECT_SUBTABLE_CONFIG[code] || [];
  return (idx ? idx.items : config.map(x => ({id:x[0], name:x[1], count:null, desc:''}))).map(x => ({...x, code}));
}
function taxStatusLabel(status){
  return ({'pending':'教材映射待建','chapter-mapped':'章级映射','source-mapped':'教材定位拆分','catalog-ready':'篇目卡已立','mapped':'文章类型映射'})[status] || '待核';
}
function textbookTreeHtml(code){
  const tx = TAXONOMY[code];
  if (!tx) return `<div class="card"><div class="kicker">课本目录</div><h3>正在读取本科教材索引</h3><p class="footnote">按册、章、节懒加载；读完自动出现。</p></div>`;
  const tb = tx.textbook || {};
  const books = tb.books || [];
  const unmapped = tb.unmapped || [];
  return `<div class="card">
    <div class="taxonomy-meta"><span class="pill blue">${esc(tb.system || '教材待定')}</span><span class="pill ${tb.status==='pending'?'amber':'teal'}">${esc(taxStatusLabel(tb.status))}</span><span class="footnote">${esc(tb.note || '')}</span></div>
    <div class="tb-books">${books.length ? books.map(b => `
      <details class="tb-book" open>
        <summary><b>${esc(b.title)}</b><span>${b.count ? `${b.count} 卡` : ''}${b.entryCount ? `${b.count ? ' · ' : ''}${b.entryCount} 篇` : ''}</span></summary>
        ${(b.chapters || []).length ? b.chapters.map(ch => `
          <details class="tb-chapter" open>
            <summary><b>${esc(ch.title)}</b><span>${ch.count ? `${ch.count} 卡` : ''}${ch.entryCount ? `${ch.count ? ' · ' : ''}${ch.entryCount} 篇` : ''}</span></summary>
            <div class="tb-sections">${(ch.sections || []).map(sec => { const entryMode = (sec.entries || []).length && !(sec.cards || []).length; const act = entryMode ? "open-taxon-entries" : "open-taxon-cards"; const label = entryMode ? '篇' : (sec.count || 0); return `<button data-action="${act}" data-code="${esc(code)}" data-book="${esc(b.id)}" data-ch="${esc(ch.id)}" data-sec="${esc(sec.id)}">${esc(sec.title)}<small>${label}</small></button>`; }).join('')}</div>
          </details>`).join('') : `<p class="footnote" style="padding:8px 0 0">本册目录待建；先按知识板块学。</p>`}
      </details>`).join('') : `<p class="footnote">教材册次尚未建立。</p>`}</div>
    ${unmapped.length ? `<p class="footnote" style="margin-top:10px">另有 ${unmapped.length} 张卡未归入教材目录；不伪造归属，先用板块视图。</p>` : ''}
  </div>`;
}
function subjectSubtableCards(code){
  const items = subjectSubtableItems(code);
  const periodic = code === 'HX' ? chemistryPeriodicCard() : '';
  return `<div class="subject-subtables">${periodic}${items.map(x => `<button class="subject-subtable-card" data-action="open-subject-subtable" data-code="${esc(code)}" data-id="${esc(x.id)}"><i>${x.count == null ? '待读取' : x.count + ' 条'}</i><b>${esc(x.name)}</b><span>${esc(x.desc || '')}</span></button>`).join('')}</div>`;
}
function subjectSubtableHtml(code){
  const id = state.subjectSubtable;
  if (!id) return '';
  const pack = SUBJECT_SUBTABLES[code];
  if (!pack) return `<div class="card subject-subtable-panel"><h3>正在读取本科子台</h3><p class="footnote">只加载本科数据，不搬整包。</p></div>`;
  const item = (pack.items || []).find(x => x.id === id);
  if (!item) return '';
  if (item.id === 'concept') {
    return `<div class="card subject-subtable-panel"><div class="section-title"><h2>${esc(item.name)}</h2><p>${esc(item.desc || '')} · ${item.count || 0} 条</p><button class="btn ghost small" data-action="close-subject-subtable">收起</button></div><p class="footnote">概念卡已经在本页两套分类里：按知识板块或按课本目录都能进卡片页。这里不再重复铺一遍。</p><div class="actions"><button class="btn small" data-action="taxonomy-mode" data-mode="knowledge">看知识板块</button><button class="btn ghost small" data-action="taxonomy-mode" data-mode="textbook">看课本目录</button></div></div>`;
  }
  const recs = (item.records || []).slice(0, 120);
  return `<div class="card subject-subtable-panel">
    <div class="section-title"><h2>${esc(item.name)}</h2><p>${esc(item.desc || '')} · 共 ${item.count || recs.length} 条${item.count > recs.length ? `，先列前 ${recs.length} 条` : ''}</p><button class="btn ghost small" data-action="close-subject-subtable">收起</button></div>
    ${recs.length ? `<input id="subjectRecordFilter" placeholder="在本科${esc(item.name)}中筛关键词" style="width:100%;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);color:var(--tx);margin:4px 0 8px" oninput="filterSubjectRecords(this.value)">` : ''}
    <div>${recs.length ? recs.map(r => `<div class="subject-record" data-subject-record data-text="${esc((r.type||'')+' '+(r.title||'')+' '+(r.text||'')+' '+(r.meta||''))}"><span class="type">${esc(r.type || '条目')}</span><div class="body"><b>${esc(r.title || '')}</b><p>${esc(r.text || '')}</p>${r.meta ? `<div class="meta">${esc(r.meta)}</div>` : ''}</div></div>`).join('') : `<p class="footnote">这一台在本科暂无已拆条目。</p>`}</div>
  </div>`;
}
function filterSubjectRecords(q){
  const key = String(q || '').trim().toLowerCase();
  document.querySelectorAll('[data-subject-record]').forEach(el => {
    el.style.display = !key || (el.dataset.text || '').toLowerCase().includes(key) ? '' : 'none';
  });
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
    return c ? `<button class="card hover" data-action="taxon-card" data-id="${esc(c.id)}" style="text-align:left;width:100%;font:inherit;color:inherit;margin:5px 0"><b>${esc(c.title)}</b><div class="meta"><span>${esc(c.subject)}</span><span>${esc(c.board)}</span><span>${esc(c.id)}</span></div></button>` : '';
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
  const rows = entries.map(e => `<div class="card" style="margin:6px 0"><div class="kicker">篇目卡</div><h3>${esc(e.title || '')}</h3><div class="meta"><span>${esc(e.author || '')}</span><span>${esc(e.unit || '')}</span><span>${esc(e.genre || '')}</span></div><p>${esc(e.note || '')}</p></div>`).join('');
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
  if(!item){
    return `<div class="card" style="grid-column:1/-1"><div class="kicker">正文</div><h3>正文待补</h3><p class="footnote">这张卡还没有进入本板块正文包；先用「查看原文」看教材条目，或在板块页做同板块题目。</p></div>`;
  }
  return `
    <div class="card" style="grid-column:1/-1">
      <div class="kicker">定义</div>
      <h3>${esc(item.title || c.title)}</h3>
      <p style="line-height:1.9;color:var(--tx2);margin:0">${cardText(item.definition)}</p>
      <p class="footnote" style="margin-top:10px">来源：教材原文 · V5.1.4 · ${esc(item.textbook || c.board)}</p>
    </div>
    <div class="card"><div class="kicker">知识位置</div><div class="mini"><div class="mini-row"><span>学科</span><b>${esc(item.subject || c.subject)}</b></div><div class="mini-row"><span>板块</span><b>${esc(item.board || c.board)}</b></div><div class="mini-row"><span>上位</span><b>${esc(item.oldBig || '—')}</b></div><div class="mini-row"><span>中位</span><b>${esc(item.oldMid || '—')}</b></div><div class="mini-row"><span>层级</span><b>${esc(item.level || '—')}</b></div></div></div>
    <div class="card"><div class="kicker">术语</div><div class="mini"><div class="mini-row"><span>英文</span><b>${esc((item.term||{}).en || '—')}</b></div><div class="mini-row"><span>缩写</span><b>${esc((item.term||{}).abbr || '—')}</b></div><div class="mini-row"><span>说明</span><b>${esc((item.term||{}).src || '—')}</b></div></div></div>
    <div class="card" style="grid-column:1/-1"><div class="kicker">考法</div><p style="line-height:1.9;color:var(--tx2);margin:0">${cardText(item.exam)}</p></div>
    <div class="card" style="grid-column:1/-1"><div class="kicker">知识位置说明</div><p style="line-height:1.9;color:var(--tx2);margin:0">${cardText(item.position)}</p></div>`;
}

function openCardPage(id){
  if (!cardById(id)) return;
  state.cardPage = id;
  state.view = 'card';
  location.hash = '#/card/' + id;
  render();
  window.scrollTo({top:0, behavior:'smooth'});
}
function openBoardPage(id){
  if (!boardById(id)) return;
  state.boardPage = id;
  state.view = 'board';
  location.hash = '#/board/' + id;
  render();
  window.scrollTo({top:0, behavior:'smooth'});
}
function openSubject(code){
  if (!SUBJECT_CODE[code]) return;
  state.subjectPage = code;
  state.subject = SUBJECT_CODE[code];
  state.view = 'subject';
  location.hash = '#/subject/' + code;
  render();
  window.scrollTo({top:0, behavior:'smooth'});
}
function logicMetaRow(label, value){
  const v = value && String(value).trim() ? String(value).trim() : '';
  if (!v) return '';
  return `<div class="logic-meta-row"><b>${esc(label)}</b><span>${esc(v)}</span></div>`;
}
function logicCardNode(card, kind){
  return `<details class="logic-card-node">
    <summary><b>${esc(card.name || '未命名卡')}</b>${card.tag ? `<span class="logic-tag">${esc(card.tag)}</span>` : ''}<span class="fold-hint" aria-hidden="true"></span></summary>
    <div class="logic-card-body">
      ${logicMetaRow('是什么', card.what)}
      ${logicMetaRow('怎么做', card.how)}
      ${logicMetaRow('题里怎么用', card.exam)}
      ${logicMetaRow('失效条件', card.fail)}
    </div>
  </details>`;
}
function logicFamilyNode(family, kind){
  const cards = family.cards || [];
  return `<details class="logic-family">
    <summary><b>${esc(family.name || '未命名方法族')}</b><span>${cards.length} 张${kind === 'method' ? '方法卡' : '工作卡'}</span><span class="fold-hint" aria-hidden="true"></span></summary>
    ${family.note ? `<p>${esc(family.note)}</p>` : ''}
    ${cards.length ? `<div class="logic-card-list">${cards.map(card => logicCardNode(card, kind)).join('')}</div>` : '<p class="logic-note">本族暂无卡片。</p>'}
  </details>`;
}
function logicPanelNode(panel, open){
  const cards = (panel.families || []).reduce((n, family) => n + (family.cards || []).length, 0);
  return `<details class="logic-panel"${open ? ' open' : ''}>
    <summary><span class="logic-panel-index">${esc(panel.index || '')}</span><b>${esc(panel.name)}</b><em>${(panel.families || []).length} 族 · ${cards} 张${panel.kind === 'method' ? '方法卡' : '工作卡'}</em><span class="fold-hint" aria-hidden="true"></span></summary>
    <p class="logic-panel-lead">${esc(panel.tagline || '')}</p>
    <div class="logic-family-list">${(panel.families || []).map(family => logicFamilyNode(family, panel.kind)).join('')}</div>
  </details>`;
}
function logicChainMapHtml(compact){
  return `<details class="logic-chain"${compact ? '' : ' open'}>
    <summary><b>逻辑链条 × 知识地图</b><span>先看全，再验收；一张图看完三个环节</span><span class="fold-hint" aria-hidden="true"></span></summary>
    <div class="logic-chain-grid">
      <div class="logic-chain-node"><span>01 知识地图</span><b>六科的概念与模型</b><p>数学命题、物理模型、化学守恒、生物层级、语文论证、英语语篇，提供可用的概念与关系。</p></div>
      <div class="logic-chain-arrow" aria-hidden="true">→</div>
      <div class="logic-chain-node is-core"><span>02 逻辑链</span><b>概念 → 判断 → 推理 → 论证</b><p>先钉死概念，再判断关系，再查推理形式，最后用证据验收；谬误表负责排错。</p></div>
      <div class="logic-chain-arrow" aria-hidden="true">→</div>
      <div class="logic-chain-node"><span>03 输出</span><b>解题 / 写作 / 研究</b><p>解题走“解码—结构—表征—回检”；写作走“选择—位体—布局—脉注—举要—验效”；研究走“定题—拆解—找证据—做验证—再迭代”。</p></div>
    </div>
    <div class="logic-chain-base"><b>共同底座</b><span>定义清晰 · 证据可查 · 反例可验 · 边界可说</span></div>
  </details>`;
}
function logicFourLevelHtml(mode){
  const M = DATA.logicMethods || {};
  if(!M.panels || !M.panels.length) return `<div class="card logic-card"><p class="footnote">四级目录数据暂未载入；先构建 content/knowledge/logic-methods.json。</p></div>`;
  const counts = M.counts || {};
  const full = mode !== 'compact';
  const levels = M.levels || [];
  const rail = levels.map(x => `<div class="logic-step"><span class="lv">L${x.level}</span><b>${esc(x.label)}</b><small>${esc(x.role)}</small><em>${x.count}${x.level === 1 ? ' 个板块' : x.level === 2 ? ' 族' : x.level === 3 ? ' 张' : ' 栏'}</em></div>`).join('');
  const panels = (M.panels || []).map(panel => logicPanelNode(panel, false)).join('');
  return `<div class="card logic-card" data-logic-scope="${esc(mode)}"${full ? ' id="logicFourFull" data-logic-full="1"' : ''}>
    <div class="logic-head">
      <div>
        <div class="kicker">逻辑 · 四级目录</div>
        <h2>${full ? '逻辑与思维 · 四级目录' : '逻辑与思维 · 四级速览'}</h2>
        <p>一级 7 个板块 → 二级 ${counts.families || 0} 个方法族 → 三级 ${counts.methodCards || 0} 张方法卡（学科 ${counts.subjectCards || 0} + 通用 ${counts.generalCards || 0}）→ 四级 4 栏操作与边界。每一级都能展开，也能随时收起。</p>
      </div>
      <div class="actions"><span class="pill teal">7 板块</span><span class="pill blue">${counts.families || 0} 方法族</span><span class="pill amber">${counts.methodCards || 0} 方法卡</span><span class="pill">4 栏边界</span></div>
    </div>
    ${logicChainMapHtml(!full)}
    <div class="logic-rail logic-rail-4">${rail}</div>
    <div class="logic-actions">
      <button class="btn ghost small" data-action="toggle-logic-tree" data-open="1">展开全部层级</button>
      <button class="btn ghost small" data-action="toggle-logic-tree" data-open="0">收起全部层级</button>
      ${full ? '' : '<button class="btn small" data-action="open-logic-full">在解行相应展开</button>'}
    </div>
    <div class="logic-panels">${panels}</div>
    <div class="logic-legend"><span><b>${counts.methodCards || 0}</b> 张方法卡 = 学科 ${counts.subjectCards || 0} + 通用 ${counts.generalCards || 0}</span><span><b>${counts.workspaceCards || 0}</b> 张工作卡另计，不混入 68</span><span>68 张方法卡四栏齐全</span></div>
    <details class="logic-extra">
      <summary>另两套层级：四层资料目录 / 五级研究图谱（备查，不是本页四级）</summary>
      <p class="logic-note">四层资料目录回答“文件放在哪里”：references 规则与理论、applications 学科应用、sources 原始资料、prints 打印速查。五级研究图谱是另一份 86 节点图谱：L1 总根 → L2 逻辑/思维 → L3 学科 → L4 40 条核心方法 → L5 330 条方法清单。它与本页“7 板块 → 方法族 → 方法卡 → 操作与边界”不是同一套，不能互相替代。</p>
    </details>
  </div>`;
}

function openLogicDrawer(){
  const M = DATA.logicMethods || {};
  const c = M.counts || {};
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">工具 · 逻辑</div>
    <h2>逻辑与思维 · 四级目录</h2>
    <div class="hero-meta"><span class="pill teal">7 板块</span><span class="pill">${c.families || 0} 方法族</span><span class="pill blue">${c.methodCards || 0} 方法卡</span><span class="pill amber">4 栏边界</span></div>
    ${logicFourLevelHtml('compact')}
    <div class="actions"><button class="btn" data-action="open-logic-full">在解行相应展开</button><button class="btn ghost" data-action="close-drawer">关闭</button></div>
  `);
}
function openLogicFull(){
  closeDrawer();
  navigate('knowledge');
  setTimeout(() => {
    const el = document.getElementById('logicFourFull');
    if (el) {
      el.querySelectorAll('details.logic-chain').forEach(d => { d.open = true; });
      el.querySelectorAll('details.logic-panel').forEach(d => { d.open = true; });
      el.scrollIntoView({behavior:'smooth', block:'start'});
    }
  }, 120);
}
function subtableCard(s){
  const color = s.color || 'blue';
  const stats = (s.stats || []).map(x => `<span>${esc(x[0])} ${esc(x[1])}</span>`).join('');
  const views = (s.views || []).map(v => `<span>${esc(v)}</span>`).join('');
  const pinned = state.pins.includes('s:'+s.id);
  return `<div class="card hover subtable-card" data-subtable-card="${esc(s.id)}">
    <div class="subtable-head"><span class="pill ${esc(color)}">${esc(s.head)}</span><span class="pill">${esc(s.role)}</span><span class="pill teal">${esc(s.status || 'ready')}</span></div>
    <h3>${esc(s.name)}<small>${esc(s.en)}</small></h3>
    <p>${esc(s.summary)}</p>
    <div class="subtable-stats">${stats}</div>
    <div class="subtable-views">${views}</div>
    <div class="hero-actions"><button class="btn small" data-action="open-subtable" data-subtable="${esc(s.id)}">进入此台</button><button class="btn ghost small pin-inline ${pinned?'on':''}" data-action="toggle-pin" data-pin="s:${esc(s.id)}" data-pin-icon="1" aria-pressed="${pinned?'true':'false'}" title="${pinned?'取消总览固定':'固定到总览'}">${pinned?'★':'☆'}</button><button class="btn ghost small" data-action="open-url" data-url="${esc(s.src)}">新窗口</button></div>
  </div>`;
}
function subTableView(s){
  if (!s) return '';
  const stats = (s.stats || []).map(x => `<span>${esc(x[0])} ${esc(x[1])}</span>`).join('');
  const views = (s.views || []).map(v => `<span>${esc(v)}</span>`).join('');
  return `<section class="card subtable-detail" id="subtableDetail">
    <div class="subtable-detail-head">
      <div class="s-title"><span class="pill ${esc(s.color || 'blue')}">${esc(s.head)}</span><h2>${esc(s.name)}</h2><span class="s-en">${esc(s.en)}</span><span class="pill">${esc(s.role)}</span></div>
      <div class="hero-actions"><button class="btn ghost small" data-action="toggle-pin" data-pin="s:${esc(s.id)}" data-pin-short="1">${state.pins.includes('s:'+s.id)?'取消总览':'固定总览'}</button><button class="btn small" data-action="open-url" data-url="${esc(s.src)}">新窗口打开</button><button class="btn ghost small" data-action="close-subtable">收起</button></div>
    </div>
    <div class="subtable-detail-body">
      <p>${esc(s.summary)}</p>
      <div class="subtable-stats">${stats}</div>
      <div class="subtable-views" style="margin-top:7px">${views}</div>
      <div class="subtable-frame"><iframe src="${esc(s.src)}?embed=1" title="${esc(s.name)}" loading="eager"></iframe></div>
      <p class="footnote" style="margin:9px 0 0">本机加载 · ${(s.views || []).length} 个视图 · 数据 ${esc(s.data || '壳内联')}</p>
    </div>
  </section>`;
}
function knowledgeSpine(){
  const stats = (SUBTABLE_MASTER.stats || []).map(x => `<span class="pill">${esc(x[0])} ${esc(x[1])}</span>`).join('');
  return `<div class="card knowledge-spine">
    <div class="spine-master"><b>${esc(SUBTABLE_MASTER.name || '知识总台')}</b><span>${esc(SUBTABLE_MASTER.summary || '')}</span></div>
    <div class="spine-arrow">→</div>
    <div class="spine-nodes">${SUBTABLES.map(s => `<button data-action="open-subtable" data-subtable="${esc(s.id)}">${esc(s.name)}</button>`).join('')}</div>
    <div class="hero-actions" style="margin:0">${stats}</div>
  </div>`;
}
function toolCard(t){
  return `<div class="card hover tool-card" style="position:relative">
    <button class="tool-open" data-action="open-tool" data-id="${esc(t.id)}">
      <div class="top"><span class="pill teal">${esc(GROUP_LABEL[t.group] || t.group)}</span></div>
      <h3>${esc(t.title)}</h3>
      <p>${t.folds ? t.folds + ' 个折叠区' : '单页工具'} · ${t.buttons || 0} 个按钮</p>
      <div class="meta"><span>${esc(t.id)}</span><span>${esc(STATUS_LABEL[t.status] || t.status)}</span><span>打开 →</span></div>
    </button>
    <button class="pin-pin ${state.pins.includes('t:'+t.id)?'on':''}" data-action="toggle-pin" data-pin="t:${esc(t.id)}" data-pin-icon="1" aria-pressed="${state.pins.includes('t:'+t.id)?'true':'false'}" title="${state.pins.includes('t:'+t.id)?'取消总览固定':'固定到总览'}">${state.pins.includes('t:'+t.id)?'★':'☆'}</button>
    <button class="float-pin" data-action="float-tool" data-id="${esc(t.id)}" title="悬浮此工具" aria-label="悬浮 ${esc(t.title)}">⧉</button>
  </div>`;
}
function viewToolbox(){
  const groupDefs = DATA.tools.groups.filter(g => g !== 'logic');
  const groups = ['全部', ...groupDefs];
  const groupKeys = state.toolGroup === '全部' ? groupDefs : [state.toolGroup].filter(g => g !== 'logic');
  const toolCount = DATA.tools.tools.filter(t => t.id !== 'logic').length;
  const activeTool = state.toolInline ? toolById(state.toolInline) : null;
  const groupHtml = groupKeys.map(g => {
    const items = DATA.tools.tools.filter(t => t.group === g && t.id !== 'logic');
    if (!items.length) return '';
    return `<details class="tool-group" open data-tool-group="${esc(g)}">
      <summary><b>${esc(GROUP_LABEL[g] || g)}</b><em>${items.length} 个工具</em><span class="fold-hint" aria-hidden="true"></span></summary>
      <div class="grid g4">${items.map(toolCard).join('')}</div>
    </details>`;
  }).join('');
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">巧传成范</div><h1>巧传成范</h1><div class="sub">${toolCount} 个工具按业务组折叠，先看组，再展开工具。工具卡右上角「☆」固定到总览、「⧉」悬浮在当前页面，需要独立窗口时点「新窗口」；逻辑与思维属于知识，已从本页移出，只在解行相应。</div></div>
      <div class="actions"><span class="pill teal">${toolCount} 工具</span><span class="pill blue">${groupDefs.length} 业务组</span><span class="pill amber">6 本科子台</span><button class="pill" data-action="toggle-tool-groups" data-open="1">展开全部</button><button class="pill" data-action="toggle-tool-groups" data-open="0">收起全部</button></div>
    </div>
    ${activeTool ? `<div class="tool-embed" id="toolEmbed">
      <div class="tool-embed-head">
        <div class="tool-embed-title"><b>${esc(activeTool.title)}</b><span>正在工作台内使用 · ${esc(activeTool.id)}</span></div>
        <div class="actions">
          <button class="btn ghost small" data-action="open-tool-window" data-id="${esc(activeTool.id)}">独立窗口</button>
          <button class="btn ghost small" data-action="close-tool-embed">收起</button>
        </div>
      </div>
      <iframe src="${esc(toolEmbedUrl(activeTool.id))}" title="${esc(activeTool.title)} · 工作台内嵌" loading="eager" allow="clipboard-read; clipboard-write" onload="syncToolFrame(this)"></iframe>
    </div>` : ''}
    <div class="card">
      <div class="group-tabs">
        ${groups.map(g => `<button class="${state.toolGroup===g?'on':''}" data-action="filter-tool" data-group="${g}">${g==='全部'?'全部':esc(GROUP_LABEL[g]||g)}</button>`).join('')}
      </div>
      <div class="tool-group-stack">${groupHtml}</div>
    </div>
    <div class="card" style="border-color:var(--teal-line)">
      <div class="top"><span class="pill teal">知识入口</span><span class="pill">六科 + 逻辑目录归解行相应</span></div>
      <p class="footnote" style="margin:8px 0 0">六科本科子台与逻辑与思维四级目录，统一放在「解行相应」；本页只保留可操作工具。</p>
      <div class="hero-actions" style="margin-top:10px"><button class="btn small" data-nav="knowledge">去解行相应</button></div>
    </div>
    <div class="card">
      <div class="section-title"><h2>巧传成范分工</h2><p>公式/模型正文归解行相应，巧传成范只读调用</p></div>
      <div class="mini">
        <div class="mini-row"><span>入口</span><b>控制台 / 使用说明</b></div>
        <div class="mini-row"><span>学习</span><b>解题台 / 词句镜 / 反应查询</b></div>
        <div class="mini-row"><span>计算</span><b>计算器 / 单位 / 公式 / 图像 / 矩阵</b></div>
        <div class="mini-row"><span>效率</span><b>待办 / 番茄钟 / 密码 / 记账</b></div>
        <div class="mini-row"><span>知识</span><b>六科 + 逻辑与思维 → 解行相应</b></div>
      </div>
    </div>
  </section>`;
}
                       
function buildBoardCard(id, name, sections, tables){
  return `<div class="card hover">
    <div class="top"><span class="pill">${sections} 节</span></div>
    <h3 style="font-size:19px;font-weight:700;line-height:1.35;margin:7px 0 3px">${esc(name)}</h3>
    <div class="count" style="font-family:var(--body);font-size:12.5px;line-height:1.5;color:var(--tx2)"><b style="font-weight:600;color:var(--tx2)">${tables}</b> 张表 · ${tables ? '含决策表' : '词典动态'}</div>
    <div class="hero-actions" style="margin-top:10px;align-items:center"><button class="btn ghost small" data-action="open-build">打开法依程式</button><button class="btn ghost small" data-action="toggle-pin" data-pin="d:${esc(id)}" data-pin-short="1">${state.pins.includes('d:'+id) ? '取消总览' : '固定总览'}</button><span style="margin-left:auto;color:var(--tx3);font-size:11.5px">${esc(id)}</span></div>
  </div>`;
}
function viewBuild(){
  const boardMap = new Map();
  DATA.sections.sections.forEach(s => { if (!boardMap.has(s.boardId)) boardMap.set(s.boardId, { id: s.boardId, name: s.boardName }); });
  const boardDefs = [...boardMap.values()].sort((a,b) => a.id.localeCompare(b.id));
  const decisionTables = DATA.tables.tables.filter(t => t.decisionKey);
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">法依程式</div><h1>法依程式</h1><div class="sub">AI 生产力与系统工程元层：平台/工具/模型接入、决策表、框架优化与用户洞察；不是学科知识正文。7 板块 / 52 节 / 64 表。</div></div>
      <div class="actions"><span class="pill violet">7 板块</span><span class="pill blue">52 节</span><span class="pill amber">64 表</span><span class="pill teal">12 决策表</span></div>
    </div>
    <div class="grid g4">
      ${boardDefs.map(b => {
        const secs = DATA.sections.sections.filter(s => s.boardId === b.id).length;
        const tabs = DATA.tables.tables.filter(t => t.boardId === b.id).length;
        return buildBoardCard(b.id, b.name, secs, tabs);
      }).join('')}
    </div>
    <div class="card">
      <div class="section-title"><h2>决策关键表</h2><p>B2 对比与融合 8 + B6 决策与执行 4</p></div>
      <div>
        ${decisionTables.map((t,i) => `<div class="table-row">
          <span class="idx">${String(i+1).padStart(2,'0')}</span>
          <b title="${esc(t.title)}">${esc(t.title)}</b>
          <span class="tag">${esc(t.boardId)}</span>
          <span class="pill ${t.priority==='P0'?'amber':'blue'}">${esc(t.priority)}</span>
          <button class="btn ghost small" data-action="open-table" data-dom="${esc(t.domSectionId||'')}">打开</button>
        </div>`).join('')}
      </div>
    </div>
  </section>`;
}

                       
function viewStatus(){
  const h = DATA.manifest.knownIssues || {};
  const cd = (DATA.contentDebt && DATA.contentDebt.totals) || {};
  const bd = cd.noProvBreakdown || {};
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">状态 · 实时快照</div><h1>状态</h1><div class="sub">入口体检通过；这里看断链、计数、内容债与当前阶段。计数来自 content/ 生成数据；内容债报告更新至 2026-12-07。</div></div>
      <div class="actions"><span class="pill teal">SVG 0</span><span class="pill teal">本机练习 970</span><span class="pill teal">DOM 43</span><span class="pill amber">内容债已分级</span></div>
    </div>
    <div class="grid g2">
      <div class="card"><div class="pill teal">已修复</div><div class="metric-label">SVG 引用</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">24</div><p class="footnote">解行相应被引 SVG：文件存在 + 临时静态服务 HTTP 200。</p></div>
      <div class="card"><div class="pill teal">已接通</div><div class="metric-label">本机练习闭环</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">${QUIZ.length}</div><p class="footnote">客观题即时判分，主观题对照 ref-derived 参考答法自评；错题、正确率、任务完成写回本机 localStorage。</p></div>
      <div class="card"><div class="pill blue">已归一</div><div class="metric-label">法依程式表</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">64</div><p class="footnote">法依程式页头按 DOM 实测归一为 64；64 张表 ID/标题已抽取。</p></div>
      <div class="card"><div class="pill teal">已通过</div><div class="metric-label">旧页 DOM</div><div class="count" style="font-family:var(--display);font-size:38px;line-height:1.2">43</div><p class="footnote">旧页概念视图 DOM 对照：1,871 张可见卡，0 缺失、0 多余、0 标题不一致；20 张 noncon 按设计隐藏。</p></div>
    </div>
    <div class="card">
      <div class="section-title"><h2>内容债</h2><p>字段级复核，不凭记忆定稿</p></div>
      <div class="mini">
        <div class="mini-row"><span>无 prov 卡</span><b>${cd.noProv ?? h.cardsWithoutProv ?? 122}</b></div>
        <div class="mini-row"><span>其中：B·教学主题卡待补</span><b style="color:var(--amber)">${bd.themeNoProv ?? 0}</b></div>
        <div class="mini-row"><span>其中：语文/英语条目型（本不设正文）</span><b>${bd.language ?? 121}</b></div>
        <div class="mini-row"><span>其中：主干概念有正文但无来源</span><b>${bd.mainRealNoProv ?? 0}</b></div>
        <div class="mini-row"><span>其中：OK 卡无来源</span><b>${bd.otherNoProv ?? 1}</b></div>
        <div class="mini-row"><span>主观题参考答法（ref-derived）</span><b>${cd.subjectiveRefDerived ?? 0}</b></div>
        <div class="mini-row"><span>主观题官方答案待核对</span><b style="color:var(--amber)">${cd.subjectiveOfficialPending ?? 28}</b></div>
        <div class="mini-row"><span>质量标记</span><b>FRAG ${cd.qualityFlags?.FRAG ?? 71} · OCR ${cd.qualityFlags?.OCR ?? 35} · LONG ${cd.qualityFlags?.LONG ?? 3} · FIXED ${cd.qualityFlags?.FIXED ?? 7}</b></div>
      </div>
      <p class="footnote" style="margin:10px 0 0">M5D3 起沿用 366 张主题卡/主干概念 fuzzy 来源；剩余 ${cd.noProv ?? 122} 条为 121 条语言条目 + 1 张 OK 卡；28 道主观题已按原 ref 整理参考答法，标注 ref-derived，不冒充官方标准答案。</p>
    </div>
    <div class="grid g3">
      <div class="card"><div class="section-title"><h2>内容入口</h2><p>已完成</p></div><p class="footnote">24 SVG + 5 个练习入口本地化；解行相应备份保留（20261206-subtabs）。</p></div>
      <div class="card"><div class="section-title"><h2>表索引</h2><p>完成，内容债已分级</p></div><p class="footnote">64 表标题/ID/decisionKey 已完成；64 项计数已归一；内容债已按字段拆到板块。</p></div>
      <div class="card"><div class="section-title"><h2>预检 / DOM</h2><p>已通过，已切换</p></div><p class="footnote">43 个板块可切换新版/原版；源仓 1,891，可见 1,871，隐藏 20。解行相应为总台 + 六科；本科子台由六科归口，每科保留知识板块与课本目录两套分类；43 板块保留；逻辑与思维归知识，只在解行相应；巧传成范 17 工具并支持悬浮窗。</p></div>
    </div>
    <div class="card"><div class="section-title"><h2>下一步</h2><p>不跳步</p></div><p class="footnote">当前版本把工具箱源、知识库源、建设区源收回学业工作台；后续新产物先投「收件箱」，由三位一体统一接入。线上部署只在用户明确要求时出包，不自动部署；手机版只在用户明确要求时更新。下一步：内容债 122 条等源题/教材或裁决。</p></div>
  </section>`;
}

                     
function renderRight(){
  const p = progress(), m = methodOfDay();
  const map = {
    today: `<div class="card"><h3>今日</h3><div class="mini"><div class="mini-row"><span>任务进度</span><b>${p.pct}%</b></div><div class="mini-row"><span>练习</span><b>${p.practice.answered ? p.practice.pct + '% · ' + p.practice.answered + ' 题' : '待开始'}</b></div><div class="mini-row"><span>下一件</span><b>${esc((state.tasks.find(t=>!t.done)||{}).title||(state.tasks.length?'已收口':'先加一项'))}</b></div></div></div>`,
    methods: `<div class="card"><h3>三动作</h3><div class="mini"><div class="mini-row"><span>想全</span><b>6 条</b></div><div class="mini-row"><span>拆清</span><b>6 条</b></div><div class="mini-row"><span>验收</span><b>6 条</b></div></div></div>`,
    practice: `<div class="card"><h3>练习</h3><div class="mini"><div class="mini-row"><span>题库</span><b>${QUIZ.length} 题</b></div><div class="mini-row"><span>正确率</span><b>${p.practice.answered ? p.practice.pct + '%' : '—'}</b></div><div class="mini-row"><span>错题本</span><b>${p.practice.wrong} 道</b></div></div></div>`,
    knowledge: `<div class="card"><h3>解行相应</h3><div class="mini"><div class="mini-row"><span>子台</span><b>8</b></div><div class="mini-row"><span>板块</span><b>43</b></div><div class="mini-row"><span>化学工具</span><b>元素周期 · 118</b></div><div class="mini-row"><span>本机练习</span><b>970 题 · 归守中致通</b></div><div class="mini-row"><span>断链</span><b><span class="status-dot"></span> 0</b></div></div></div>`,
    subject: `<div class="card"><h3>${esc(SUBJECT_CODE[state.subjectPage]||'学科')}</h3><div class="mini"><div class="mini-row"><span>板块</span><b>${subjectBoards(state.subjectPage).length}</b></div><div class="mini-row"><span>卡片</span><b>${subjectBoards(state.subjectPage).reduce((n,b)=>n+(b.count||0),0)}</b></div><div class="mini-row"><span>题目</span><b>${subjectQuestionCount(SUBJECT_CODE[state.subjectPage]||'')}</b></div></div></div>`,
    card: `<div class="card"><h3>${esc((cardById(state.cardPage)||{}).title||'卡片')}</h3><div class="mini"><div class="mini-row"><span>编号</span><b>${esc((cardById(state.cardPage)||{}).id||'—')}</b></div><div class="mini-row"><span>板块</span><b>${esc((cardById(state.cardPage)||{}).board||'—')}</b></div><div class="mini-row"><span>学科</span><b>${esc((cardById(state.cardPage)||{}).subject||'—')}</b></div></div></div>`,
    board: `<div class="card"><h3>${esc((boardById(state.boardPage)||{}).title||'板块')}</h3><div class="mini"><div class="mini-row"><span>卡片</span><b>${boardPageCards(state.boardPage).length}</b></div><div class="mini-row"><span>题目</span><b>${boardPageQuestions(state.boardPage).length}</b></div><div class="mini-row"><span>学科</span><b>${esc((boardById(state.boardPage)||{}).subject||'—')}</b></div></div></div>`,
    toolbox: `<div class="card"><h3>巧传成范</h3><div class="mini"><div class="mini-row"><span>工具</span><b>17 · 可悬浮</b></div><div class="mini-row"><span>组</span><b>6 业务组（含入口）</b></div><div class="mini-row"><span>知识</span><b>8 子台归解行相应</b></div><div class="mini-row"><span>原则</span><b>只读调用</b></div></div></div>`,
    build: `<div class="card"><h3>法依程式</h3><div class="mini"><div class="mini-row"><span>面板</span><b>9</b></div><div class="mini-row"><span>tab</span><b>3</b></div><div class="mini-row"><span>表</span><b>64</b></div></div></div>`,
    status: `<div class="card"><h3>健康</h3><div class="mini"><div class="mini-row"><span>断链</span><b><span class="status-dot"></span> 0</b></div><div class="mini-row"><span>计数</span><b>64</b></div><div class="mini-row"><span>内容债</span><b style="color:var(--amber)">剩余 ${DATA.contentDebt?.totals?.noProv ?? 122} 条</b></div></div></div>`,
    periodic: `<div class="card"><h3>元素周期</h3><div class="mini"><div class="mini-row"><span>元素</span><b>118</b></div><div class="mini-row"><span>高中重点</span><b>${PERIODIC.elements.filter(e=>e.focus).length}</b></div><div class="mini-row"><span>快速打开</span><b>H · C · O · Fe · Cu</b></div></div></div>`
  };
  document.getElementById('rightRail').innerHTML = `
    ${map[state.view] || map.today}
    <div class="card"><h3>快捷</h3><div class="quick">
      <button data-action="practice-tab" data-tab="do"><span>练习</span><span>✎</span></button>
      <button data-action="open-knowledge"><span>解行相应</span><span>↗</span></button>
      <button data-action="open-toolbox"><span>巧传成范</span><span>↗</span></button>
      <button data-action="open-build"><span>法依程式</span><span>↗</span></button>
      <button data-action="copy-toolbox"><span>复制巧传成范路径</span><span>⧉</span></button>
      <button data-action="manage-pins"><span>管理总览快捷</span><span>☆</span></button>
    </div></div>
    <div class="card"><h3>原则</h3><p class="footnote">一个事实一个读取口；一个动作一个入口；一个状态一个 owner。接口和契约要硬，目标和策略要软。</p></div>`;
}

let lastRenderedView = null;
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
  return {
    id: id,
    board: b,
    cards: b ? boardPageCards(b.id) : [],
    questions: b ? boardPageQuestions(b.id) : [],
    subjectCode: b ? (SUBJECT_CODE_BY_NAME[b.subject] || '') : '',
    boards: DATA.boards.boards
  };
}
function moduleCtx(){
  const knowledgeCounts = ((DATA.manifest.products || []).find(p => p.id === 'knowledge') || {}).counts || {};
  const card = state.view === 'card' ? cardById(state.cardPage || '') : null;
  const cardBoard = card ? boardById(card.bid) : null;
  const cardKey = card ? cardContentKey(card) : '';
  const cardLoaded = !!cardKey && Object.prototype.hasOwnProperty.call(CARD_CONTENT, cardKey);
  const cardItem = cardLoaded ? ((CARD_CONTENT[cardKey] || []).find(x => x.id === card.id) || null) : null;
  return {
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
      quizCount: QUIZ.length,
      knowledge: {
        boards: DATA.boards.boards,
        subjectOrder: SUBJECT_ORDER,
        subject: state.subject,
        subtables: SUBTABLES,
        pins: state.pins,
        counts: {
          subjects: Math.max(0, SUBJECT_ORDER.length - 1),
          boards: DATA.boards.boards.length,
          cards: knowledgeCounts.visibleCards || 0,
          quiz: QUIZ.length
        }
      },
      card: {
        card: card,
        board: cardBoard,
        questions: cardBoard ? boardPageQuestions(cardBoard.id).slice(0, 8) : [],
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
        toolById: toolById,
        embedUrl: toolEmbedUrl
      },
      build: {
        sections: DATA.sections.sections,
        tables: DATA.tables.tables,
        pins: state.pins
      },
      practice: {
        state: state.quiz,
        quiz: QUIZ,
        boards: DATA.boards.boards,
        tasks: state.tasks,
        stats: practiceStats(),
        wrongCauses: WRONG_CAUSES,
        quizById: quizById,
        quizSubject: quizSubject,
        quizBoardName: quizBoardName,
        quizAnswerText: quizAnswerText
      },
      labels: KIND_LABEL,
      colors: KIND_COLOR,
      progress: progress,
      reviewDue: reviewDue,
      methodById: methodById
    },
    helpers: { esc: esc, todayText: todayText, pinGridHtml: pinGridHtml, subjectCard: subjectCard, boardCard: boardCard, logicFourLevelHtml: logicFourLevelHtml, cardBodyHtml: cardBodyHtml, periodicCell: periodicCell },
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
function render(){
  setActiveNav();
  const views = {methods:viewMethods, practice:viewPractice, subject:viewSubject, board:viewBoard, toolbox:viewToolbox, build:viewBuild, status:viewStatus};
  document.querySelector('.app').classList.toggle('overview-mode', state.view === 'today');
  const host = document.getElementById('view');
  const mod = (window.WB && WB.registry && WB.registry.has(state.view)) ? WB.registry.get(state.view) : null;
  if (mod && mod.lifecycle && typeof mod.lifecycle.mount === 'function') {
    unmountCurrentModule(host);
    host.innerHTML = '';
    mod.lifecycle.mount(host, moduleCtx());
    mountedModuleId = state.view;
  } else {
    if (mountedModuleId) unmountCurrentModule(host);
    if (state.view === 'today') host.innerHTML = missingModuleHtml('今天');
    else host.innerHTML = (views[state.view] || (() => missingModuleHtml(state.view)))();
  }
  if (lastRenderedView !== state.view) {
    host.classList.remove('view-enter');
    void host.offsetWidth;
    host.classList.add('view-enter');
    lastRenderedView = state.view;
  }
  renderRight();
  if (state.view === 'periodic') applyPeriodicFilter();
  document.getElementById('railStatus').textContent = `${APP_DISPLAY_VERSION} · 本机离线`;
  const railTaskCount = document.getElementById('railTaskCount');
  if (railTaskCount) railTaskCount.textContent = `${state.tasks.filter(t => !t.done).length} 待办`;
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
    <div class="hero-meta"><span class="pill ${KIND_COLOR[m.action] || 'blue'}">${esc(m.kind)}</span><span class="pill">${esc(m.id)}</span><span class="pill">用过 ${usage[m.id] || 0} 次</span></div>
    ${task ? `<div class="hit-card"><div class="kicker">当前任务 · ${task.done ? '已完成' : '进行中'}</div><b>${esc(task.title)}</b><small>${task.minutes || 15} 分钟 · 方法走完再回来收口</small><div class="actions" style="margin-top:6px"><button class="btn ghost small" data-action="back-today">返回今日</button>${task.done ? '' : `<button class="btn small" data-action="task-done" data-task="${esc(task.id)}">完成这项任务</button>`}</div></div>` : ''}
    <h3>什么时候用</h3><p>${esc(m.when)}</p>
    <h3>步骤</h3><ol>${(m.steps || []).map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <h3>失效条件</h3><p>${esc(m.failure || '未登记；使用时补一条反例。')}</p>
    <h3>出处 / 路由</h3><p>${esc(m.source || '本机方法注册表')} · <code>${esc(m.route || '')}</code></p>
    <div class="actions"><button class="btn" data-action="use-method" data-id="${esc(m.id)}">记一次</button><button class="btn ghost" data-action="method-to-task" data-id="${esc(m.id)}">接到今日任务</button>${task && !task.done ? `<button class="btn ghost" data-action="task-done" data-task="${esc(task.id)}">完成当前任务</button>` : ''}</div>
  `);
}
function openTaskEditor(){
  const boardOptions = DATA.boards.boards.map(b => `<option value="${esc(b.id)}">${esc(b.subject)} · ${esc(b.title)}</option>`).join('');
  const methodOptions = DATA.methods.methods.map(m => `<option value="${esc(m.id)}">${esc(KIND_LABEL[m.action] || m.action)} · ${esc(m.title)}</option>`).join('');
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">今日任务 · 自定义</div>
    <h2>新增一项</h2>
    <label class="field"><span>任务标题</span><input id="taskTitle" placeholder="例如：函数单调性 · 两道题" autocomplete="off"></label>
    <div class="grid g2">
      <label class="field"><span>预计分钟</span><input id="taskMinutes" type="number" min="5" step="5" value="${(window.WBSettings && WBSettings.get().taskMinutes) || 15}"></label>
      <label class="field"><span>关联板块（可选）</span><select id="taskBoard"><option value="">不关联</option>${boardOptions}</select></label>
    </div>
    <label class="field"><span>方法（可选）</span><select id="taskMethod"><option value="">不绑定</option>${methodOptions}</select></label>
    <label class="field"><span>关联知识卡（可选）</span><select id="taskCard"><option value="">不指定，进板块再选</option></select></label>
    <label class="field"><span>备注（可选）</span><textarea id="taskNote" placeholder="先做什么，做到什么算完成"></textarea></label>
    <div class="actions"><button class="btn" data-action="save-task">加入今日</button><button class="btn ghost" data-action="close-drawer">取消</button></div>
  `);
  setTimeout(() => {
    const boardSel = document.getElementById('taskBoard');
    const cardSel = document.getElementById('taskCard');
    const fillCards = () => {
      if (!boardSel || !cardSel) return;
      const bid = boardSel.value;
      const list = (DATA.cards || []).filter(c => c.bid === bid);
      cardSel.innerHTML = '<option value="">不指定，进板块再选</option>' + list.map(c => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('');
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
    ['p:knowledge', '解行相应', '43 板块 · 知识呈现'],
    ['p:toolbox', '巧传成范', '17 工具 · 悬浮窗'],
    ['p:build', '法依程式', '7 板块 · 64 表']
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
    <p>只把真正要用的入口放到总览。产品、六科、知识板块、工具和法依程式板块都可以单独开关，不改动原页面。</p>
    <div class="pin-manager-summary"><b id="pinManagerCount">${state.pins.length}</b> 项已固定在总览</div>
    <div class="pin-group"><div class="pin-group-head"><h3>三个产品</h3><span>产品级入口</span></div><div class="pin-group-grid">${productRows}</div></div>
    
    <div class="pin-group"><div class="pin-group-head"><h3>解行相应 · 43 板块</h3><span>知识板块 · 43</span></div>${knowledgeGroups}</div>
    <div class="pin-group"><div class="pin-group-head"><h3>巧传成范</h3><span>工具 · 17</span></div>${toolGroups}</div>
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
  const taskHtml = task ? `<div class="hit-card"><div class="kicker">当前任务 · ${task.done ? '已完成' : '进行中'}</div><b>${esc(task.title)}</b><small>${task.minutes || 15} 分钟 · 卡片或练习完成后回到这里收口</small><div class="actions" style="margin-top:6px"><button class="btn ghost small" data-action="back-today">返回今日</button>${task.done ? '' : `<button class="btn small" data-action="task-done" data-task="${esc(task.id)}">完成这项任务</button>`}</div></div>` : '';
  const hitCardHtml = hitCard ? `<div class="hit-card"><div class="kicker">知识卡 · ${esc(hitCard.subject)}</div><b>${esc(hitCard.title)}</b><small>${esc(hitCard.id)} · ${esc(hitCard.board)}</small><div class="actions" style="margin-top:6px"><button class="btn small" data-action="practice-card" data-board="${esc(id)}" data-card="${esc(hitCard.id)}" data-task="${esc(taskId || '')}">开始本机练习</button>${task && !task.done ? `<button class="btn ghost small" data-action="task-done" data-task="${esc(task.id)}">完成当前任务</button>` : ''}</div></div>` : '';
  const primary = shadowUrl
    ? (route === 'canonical'
      ? `<button class="btn" data-action="open-url" data-url="${esc(shadowUrl)}">打开新版</button><button class="btn ghost" data-action="open-knowledge">在解行相应打开</button>`
      : `<button class="btn" data-action="open-knowledge">在解行相应打开</button><button class="btn ghost" data-action="open-url" data-url="${esc(shadowUrl)}">看新版</button>`)
    : `<button class="btn" data-action="open-knowledge">在解行相应打开</button>`;
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">知识板块 · ${esc(b.subject)}</div>
    <h2>${esc(b.title)}</h2>
    <div class="hero-meta"><span class="pill blue">${esc(b.id)}</span><span class="pill">${esc(TEMPLATE_LABEL[b.template] || b.template)}</span><span class="pill">${b.count} 卡</span><span class="pill">${esc(STATUS_LABEL[b.status] || b.status)}</span></div>
    ${taskHtml}
    ${hitCardHtml}
    <h3>本板块知识卡</h3><p>先选一张卡，再把它送进巧传成范；今日任务不会被切走。${boardCards.length > 12 ? `这里列前 12 张，其余用顶部搜索直达（共 ${boardCards.length} 张）。` : `共 ${boardCards.length} 张。`}</p>
    <div class="kind-tabs">${cardChips || '<span class="footnote">本板块暂无可列卡片。</span>'}</div>
    <h3>承载方式</h3><p>${esc(TEMPLATE_LABEL[b.template] || b.template)}：${b.template==='concept'?'定义、内涵/外延、判定、关系、反例。':b.template==='reading'?'文本类型、结构、证据、题型。':b.template==='writing'?'审题、结构、论证、语言、修改。':b.template==='experiment'?'目的、原理、器材、步骤、现象、误差。':b.template==='problem'?'题型识别、解法、错因、变式。':'方法步骤、适用、失效、反例。'}</p>
    <div class="actions">${primary}<button class="btn ghost" data-action="practice-board" data-board="${esc(id)}" data-task="${esc(taskId || '')}">开始本机练习</button><button class="btn ghost" data-action="method-from-board" data-id="${esc(b.id)}">用方法拆这个板块</button>${pinToggleHtml('b:'+b.id)}</div>
    <details class="board-advanced">
      <summary>高级 · 内容版本</summary>
      <p class="footnote">只影响本机预览，不改变已发布页面；默认原版，需要对照新版时再切。</p>
      <button class="btn ghost small" data-action="toggle-route">内容版本：${routeSummary()==='影子'?'新版':routeSummary()==='混合'?'混合':'原版'}</button>
    </details>
  `);
}
function toolEmbedUrl(id){
  return `${URLS.toolbox}?embed=1#${encodeURIComponent(id)}`;
}
function syncToolFrame(frame){
  if (!frame || !frame.contentDocument) return;
  const root = frame.contentDocument.documentElement;
  const cs = getComputedStyle(document.body);
  const map = {
    '--bg':'--bg', '--bg2':'--bg-soft', '--panel':'--card',
    '--tx':'--text', '--tx2':'--text-soft', '--tx3':'--text-soft',
    '--line':'--border', '--line2':'--border',
    '--clay':'--primary', '--clay-strong':'--primary-deep',
    '--amber':'--secondary', '--body':'--font-ui',
    '--radius':'--radius', '--duo':'--duo'
  };
  root.setAttribute('data-theme', document.body.dataset.theme === 'dark' ? 'dark' : 'light');
  Object.keys(map).forEach(src => {
    const value = cs.getPropertyValue(src);
    if (value) root.style.setProperty(map[src], value);
  });
}
function syncToolFrames(){
  document.querySelectorAll('#toolEmbed iframe').forEach(syncToolFrame);
}
if (window.MutationObserver) {
  new MutationObserver(syncToolFrames).observe(document.documentElement, {attributes:true, attributeFilter:['style','data-theme']});
  new MutationObserver(syncToolFrames).observe(document.body, {attributes:true, attributeFilter:['data-theme']});
}
function openTool(id){
  const t = toolById(id); if (!t) return toast('未找到该工具');
  closeDrawer();
  state.toolInline = id;
  if (state.view !== 'toolbox') state.view = 'toolbox';
  location.hash = 'toolbox';
  render();
  setTimeout(() => {
    const box = document.getElementById('toolEmbed');
    if (box) box.scrollIntoView({behavior:'smooth', block:'start'});
  }, 60);
}
function floatToolUrl(id){
  return toolEmbedUrl(id);
}
function openFloatTool(id){
  const t = toolById(id); if (!t) return toast('未找到该工具');
  const root = document.getElementById('floatBound');
  if (!root) return toast('悬浮层未就绪');
  const url = floatToolUrl(id);
  root.innerHTML = `<div class="float-window" id="floatWindow">
    <div class="float-head" id="floatHead"><b>${esc(t.title)} · 悬浮</b><button data-action="open-url" data-url="${esc(url)}" title="在新窗口打开">↗</button><button data-action="close-float" title="关闭悬浮窗">×</button></div>
    <iframe src="${esc(url)}" title="${esc(t.title)} 悬浮窗" loading="eager"></iframe>
  </div>`;
  state.floatTool = id;
  bindFloatDrag();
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
  if (!dom) return external(URLS.build, '法依程式');
  external(URLS.build + '#' + encodeURIComponent(dom), '法依程式');
}

                    
const SEARCH_TYPE_ORDER = {视图:0, 元素:1, 任务:2, 板块:3, 方法:4, 工具:5, 表:6, 知识卡:7, 题目:8};
const VIEW_SEARCH = [
  {type:'视图', title:'今日', meta:'任务与进度', view:'today'},
  {type:'视图', title:'方法', meta:'18 条方法', view:'methods'},
  {type:'视图', title:'练习', meta:'970 题 · 判分 / 错题 / 进度', view:'practice'},
  {type:'视图', title:'元素周期表', meta:'化学本科工具 · 118 元素 · 原子结构 / 化合价 / 反应', view:'periodic'},
  {type:'视图', title:'解行相应', meta:'解行相应 · 总台 + 8 子台 · 43 板块', view:'knowledge'},
  {type:'视图', title:'巧传成范', meta:'巧传成范 · 17 工具 + 悬浮窗', view:'toolbox'},
  {type:'视图', title:'法依程式', meta:'法依程式 · 7 板块 · 64 表', view:'build'},
  {type:'视图', title:'状态', meta:'健康与内容债', view:'status'}
];
function buildSearch(){
  const items = [];
  (DATA.cards || []).forEach(c => items.push({type:'知识卡', title:c.title, meta:`${c.subject} · ${c.board} · ${c.id}`, view:'knowledge', cardId:c.id, boardId:c.bid}));
  DATA.boards.boards.forEach(b => items.push({type:'板块', title:b.title, meta:`${b.subject} · ${b.count} 卡`, view:'knowledge', id:b.id}));
  DATA.tools.tools.filter(t => t.id !== 'logic').forEach(t => items.push({type:'工具', title:t.title, meta:`${GROUP_LABEL[t.group]||t.group} · ${t.id}`, view:'toolbox', id:t.id}));
  DATA.methods.methods.forEach(m => items.push({type:'方法', title:m.title, meta:`${KIND_LABEL[m.action]||m.action} · ${m.id}`, view:'methods', id:m.id}));
  DATA.tables.tables.forEach(t => items.push({type:'表', title:t.title, meta:`${t.boardId} · ${t.priority}${t.decisionKey?' · 决策':''}`, view:'build', id:t.id, dom:t.domSectionId}));
  QUIZ.forEach(q => items.push({type:'题目', title:String(q.q||'').slice(0, 70), meta:`${q.type} · ${quizSubject(q)} · ${quizBoardName(q)} · ${q.no}`, view:'practice', quizId:q.no, note:(q.q||'') + ' ' + (q.ref||'')}));
  PERIODIC.elements.forEach(e => items.push({type:'元素', title:`${e.name} ${e.symbol}`, meta:`${e.z} 号 · ${periodicCat(e).label} · 第 ${e.period} 周期`, view:'periodic', z:e.z, alias:`${e.symbol} ${e.name} ${e.config || ''}`, note:(e.valence||[]).join(' ') + ' ' + (e.compounds||[]).map(c=>c.formula+c.name).join(' ')}));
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
    ...SEARCH
  ];
  return items
    .map(x => ({x, score: searchScore(x, qq)}))
    .filter(v => v.score < 99)
    .sort((a,b) => a.score - b.score || (SEARCH_TYPE_ORDER[a.x.type] ?? 9) - (SEARCH_TYPE_ORDER[b.x.type] ?? 9))
    .slice(0, 10)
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
  } else if (x.type === '元素') {
    navigate('periodic'); openElement(x.z);
  } else if (x.type === '任务') {
    navigate('today');
    const t = state.tasks.find(v => v.id === x.taskId);
    if (t) { if (t.method) openMethod(t.method); else if (t.boardId) openBoard(t.boardId); }
  } else if (x.type === '知识卡') {
    openCardPage(x.cardId);
  } else if (x.type === '板块') {
    openBoardPage(x.id);
  } else if (x.type === '工具') {
    navigate('toolbox'); openTool(x.id);
  } else if (x.type === '题目') {
    startPractice({ids:[x.quizId]});
  } else if (x.type === '方法') {
    navigate('methods'); openMethod(x.id);
  } else {
    openBuildTable(x.dom);
  }
}

                    
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    if (nav.closest('#drawer')) closeDrawer();
    /* [data-nav="settings"] 的挂载已移到 config/settings.js（含 stopPropagation），此处不再重复接管 */
    navigate(nav.dataset.nav); return;
  }
  const a = e.target.closest('[data-action]');
  if (a) { handleAction(a); return; }
  if (e.target.id === 'drawer') closeDrawer();
});
function handleAction(el){
  const action = el.dataset.action;
  if (action === 'close-drawer') return closeDrawer();
  if (action === 'open-settings') { closeDrawer(); openStyleSettings(); return; }
  if (action === 'element-open' || action === 'element-step') { openElement(el.dataset.z); return; }
  if (action === 'periodic-cat') {
    state.periodic.category = el.dataset.cat || 'all';
    render(); return;
  }
  if (action === 'periodic-focus') {
    state.periodic.focus = !state.periodic.focus;
    render(); return;
  }
  if (action === 'practice-tab') {
    state.quiz.tab = ['do','wrong','progress'].includes(el.dataset.tab) ? el.dataset.tab : 'do';
    saveQuiz();
    if (state.view !== 'practice') navigate('practice'); else render();
    return;
  }
  if (action === 'practice-start') {
    startPractice({
      subject: el.dataset.subject || '全部',
      limit: Number(el.dataset.limit) || 10,
      wrongOnly: el.dataset.wrong === '1',
      subjective: el.dataset.subjective === '1'
    });
    return;
  }
  if (action === 'practice-start-board') {
    const boardId = document.getElementById('practiceBoard')?.value || '';
    startPractice({boardId, limit: 10});
    return;
  }
  if (action === 'practice-resume') { state.quiz.tab = 'do'; navigate('practice'); return; }
  if (action === 'practice-drop') {
    if (state.quiz.session && !state.quiz.session.finished && !confirm('结束本组？已作答的记录会保留，未作答的题目不会计入。')) return;
    state.quiz.session = null;
    saveQuiz(); render(); return;
  }
  if (action === 'practice-answer') { answerQuiz(el.dataset.choice); return; }
  if (action === 'practice-show-answer') { showSubjectiveAnswer(); return; }
  if (action === 'practice-self') { selfScoreQuiz(el.dataset.correct === '1'); return; }
  if (action === 'practice-next') { nextQuiz(); return; }
  if (action === 'practice-finish') { finishPractice(); return; }
  if (action === 'practice-retry') {
    const s = state.quiz.session;
    if (s) startPractice({ids: s.ids, taskId: s.taskId});
    return;
  }
  if (action === 'practice-wrong-retry') {
    startPractice({ids: [el.dataset.id]});
    return;
  }
  if (action === 'practice-wrong-remove') {
    delete state.quiz.wrong[el.dataset.id];
    saveQuiz(); render(); toast('已移出错题本'); return;
  }
  if (action === 'practice-cause') {
    const w = state.quiz.wrong[el.dataset.id];
    if (w) { w.cause = w.cause === el.dataset.cause ? '' : el.dataset.cause; saveQuiz(); render(); }
    return;
  }
  if (action === 'practice-export') {
    const payload = {schema:'workbench-practice/v1', exportedAt:new Date().toISOString(), stats:state.quiz.stats, wrong:state.quiz.wrong, history:state.quiz.history};
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '守中致通-练习记录-' + new Date().toISOString().slice(0,10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('练习记录已导出'); return;
  }
  if (action === 'toggle-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (t) { t.done = !t.done; saveTasks(); render(); }
    return;
  }
  if (action === 'add-task') { openTaskEditor(); return; }
  if (action === 'review-remember' || action === 'review-forget') { reviewCard(el.dataset.id, action === 'review-remember'); return; }
  if (action === 'random-weak-card') { randomWeakCard(el.dataset.subject || '数学'); return; }
  if (action === 'manage-pins') { openShortcutManager(); return; }
  if (action === 'navigate-periodic') { navigate('periodic'); return; }
  if (action === 'unpin') { setPin(el.dataset.pin, false); toast('已从总览移除'); return; }
  if (action === 'toggle-pin') {
    const key = el.dataset.pin;
    const next = !state.pins.includes(key);
    setPin(key, next);
    toast(next ? '已固定到总览' : '已从总览移除');
    return;
  }
  if (action === 'reset-pins') {
    state.pins = [...DEFAULT_PINS];
    savePins(); refreshPinDock(); openShortcutManager(); toast('已恢复默认三项');
    return;
  }
  if (action === 'open-build-board') {
    const b = buildBoardList().find(x => x.id === el.dataset.id);
    return external(URLS.build + '#' + encodeURIComponent(el.dataset.id), b ? '法依程式 · ' + b.name : '法依程式');
  }
  if (action === 'save-task') {
    const title = (document.getElementById('taskTitle')?.value || '').trim();
    if (!title) return toast('先写任务标题');
    const minutes = Math.max(5, Number(document.getElementById('taskMinutes')?.value) || 15);
    const boardId = document.getElementById('taskBoard')?.value || '';
    const cardId = document.getElementById('taskCard')?.value || '';
    const method = document.getElementById('taskMethod')?.value || '';
    const note = (document.getElementById('taskNote')?.value || '').trim();
    state.tasks.push({id:'u-'+Date.now(), title, boardId, cardId, method, minutes, note, done:false});
    saveTasks(); closeDrawer(); render(); toast('已加入今日');
    return;
  }
  if (action === 'delete-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    if (!confirm('删除「' + t.title + '」？')) return;
    state.tasks = state.tasks.filter(x => x.id !== t.id);
    saveTasks(); render(); toast('已删除');
    return;
  }
  if (action === 'reset-tasks') { state.tasks.forEach(t => t.done = false); saveTasks(); render(); toast('今日完成状态已重置'); return; }
  if (action === 'focus-next') {
    const t = state.tasks.find(x => !x.done);
    if (!t) return toast(state.tasks.length ? '今日已收口' : '先加一项任务');
    if (t.method) { openMethod(t.method, t.id); return; }
    if (t.boardId) { startPractice({boardId:t.boardId, cardId:t.cardId || '', taskId:t.id, limit:t.cardId ? 1 : 5}); return; }
    toast('这项任务未关联板块或方法；先编辑关联');
    return;
  }
  if (action === 'start-task') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    if (t.method) openMethod(t.method, t.id);
    else if (t.boardId) startPractice({boardId:t.boardId, cardId:t.cardId || '', taskId:t.id, limit:t.cardId ? 1 : 5});
    else toast('这项任务未关联板块或方法；先编辑关联');
    return;
  }
  if (action === 'open-card') { openBoard(el.dataset.board, el.dataset.card, el.dataset.task || ''); return; }
  if (action === 'practice-board' || action === 'practice-card') {
    const boardId = el.dataset.board || '';
    const cardId = el.dataset.card || '';
    const taskId = el.dataset.task || '';
    startPractice({boardId, cardId, taskId, limit: cardId ? 1 : 5});
    return;
  }
  if (action === 'task-done') {
    const t = state.tasks.find(x => x.id === el.dataset.task);
    if (!t) return;
    t.done = true; saveTasks(); closeDrawer(); navigate('today'); toast('已完成：' + t.title);
    return;
  }
  if (action === 'back-today') { closeDrawer(); navigate('today'); return; }
  if (action === 'filter-method') { state.methodKind = el.dataset.kind; render(); return; }
  if (action === 'filter-subject') { state.subject = el.dataset.subject; render(); return; }
  if (action === 'open-subject') { openSubject(el.dataset.subject); return; }
  if (action === 'open-board-page') { openBoardPage(el.dataset.id); return; }
  if (action === 'start-review') {
    const due = reviewDue();
    if (!due.length) { toast('今天没有到期卡，去练习里抽一组'); return; }
    openCardPage(due[0].card.id);
    return;
  }
  if (action === 'open-card-page') { openCardPage(el.dataset.id); return; }
  if (action === 'practice-one') { startPractice({ids:[el.dataset.id]}); return; }
  if (action === 'toggle-route') {
    const allCanonical = PILOT_IDS.every(id => routeOf(id) === 'canonical');
    const next = allCanonical ? 'legacy' : 'canonical';
    PILOT_IDS.forEach(id => { state.routes[id] = next; });
    saveRoutes(); render();
    toast('全部板块内容版本：' + (next === 'canonical' ? '新版' : '原版'));
    return;
  }
  if (action === 'route-board') {
    const id = el.dataset.id;
    const route = el.dataset.route;
    if (SHADOW[id] && (route === 'legacy' || route === 'canonical')) {
      state.routes[id] = route;
      saveRoutes(); render(); openBoard(id);
      toast('本板块内容版本：' + (route === 'canonical' ? '新版' : '原版'));
    }
    return;
  }
  if (action === 'filter-tool') { state.toolGroup = el.dataset.group; render(); return; }
  if (action === 'open-method') return openMethod(el.dataset.id);
  if (action === 'open-board') return openBoard(el.dataset.id);
  if (action === 'open-tool') return openTool(el.dataset.id);
  if (action === 'open-logic') return openLogicDrawer();
  if (action === 'open-logic-full') return openLogicFull();
  if (action === 'toggle-tool-groups') {
    const open = el.dataset.open === '1';
    document.querySelectorAll('.tool-group-stack > details.tool-group').forEach(d => { d.open = open; });
    return;
  }
  if (action === 'toggle-logic-tree') {
    const open = el.dataset.open === '1';
    const scope = el.closest('.logic-card');
    if (scope) scope.querySelectorAll('details.logic-chain, details.logic-panel, details.logic-family, details.logic-card-node').forEach(d => { d.open = open; });
    return;
  }
  if (action === 'next-method') { state.methodCursor++; render(); return; }
  if (action === 'use-method') {
    const usage = safeParse(localStorage.getItem(METHOD_KEY), {});
    usage[el.dataset.id] = (usage[el.dataset.id] || 0) + 1;
    try { localStorage.setItem(METHOD_KEY, JSON.stringify(usage)); } catch(e){}
    toast('已记一次：' + (methodById(el.dataset.id)||{}).title);
    return;
  }
  if (action === 'method-to-task') {
    const m = methodById(el.dataset.id); if (!m) return;
    state.tasks.push({id:'m-'+Date.now(), title:'用「'+m.title+'」做一次小练习', boardId:'', method:m.id, minutes:(window.WBSettings&&WBSettings.get().taskMinutes)||15, note:'方法落地：先写输入，再写反例', done:false});
    saveTasks(); closeDrawer(); navigate('today'); toast('已接到今日任务');
    return;
  }
  if (action === 'method-from-board') {
    const b = boardById(el.dataset.id); if (!b) return;
    closeDrawer();
    const methodId = METHOD_FOR_BOARD_OVERRIDE[b.id] || METHOD_FOR_BOARD[b.template] || 'se.five-step';
    openMethod(methodId);
    return;
  }
  if (action === 'open-knowledge') { closeDrawer(); navigate('knowledge', {subject:'全部'}); return; }
  if (action === 'open-build') return external(URLS.build, '法依程式');
  if (action === 'open-toolbox') { closeDrawer(); return navigate('toolbox'); }
  if (action === 'open-tool-window') { const id = el.dataset.id || ''; return external(id ? URLS.toolbox + '#' + encodeURIComponent(id) : URLS.toolbox, '巧传成范'); }
  if (action === 'close-tool-embed') { state.toolInline = null; render(); return; }
  if (action === 'copy-toolbox') {
    const p = '../工具链/墨矩器集/site/index.html';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(p).then(()=>toast('巧传成范路径已复制')).catch(()=>toast(p));
    } else toast(p);
    return;
  }
  if (action === 'taxonomy-mode') { state.subjectMode = el.dataset.mode === 'textbook' ? 'textbook' : 'knowledge'; render(); return; }
  if (action === 'open-taxon-cards') { openTaxonCards(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'open-taxon-entries') { openTaxonEntries(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'taxon-card') { closeDrawer(); openCardPage(el.dataset.id); return; }
  if (action === 'open-subject-subtable') { state.subjectSubtable = el.dataset.id || ''; loadSubjectSubtables(el.dataset.code || state.subjectPage); render(); return; }
  if (action === 'close-subject-subtable') { state.subjectSubtable = ''; render(); return; }
  if (action === 'open-subtable') {
    const sid = el.dataset.subtable || '';
    const s = SUBTABLES.find(x => x.id === sid);
    if (!s) return;
    state.knowledgeSub = sid;
    state.view = 'knowledge';
    location.hash = 'knowledge';
    render();
    setTimeout(() => { const node = document.getElementById('subtableDetail'); if (node) node.scrollIntoView({behavior:'smooth', block:'start'}); }, 70);
    return;
  }
  if (action === 'close-subtable') { state.knowledgeSub = null; render(); return; }
  if (action === 'float-tool') return openFloatTool(el.dataset.id);
  if (action === 'close-float') return closeFloatTool();
  if (action === 'open-url') return external(el.dataset.url, '练习入口');
  if (action === 'copy-path') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(el.dataset.path).then(()=>toast('路径已复制')).catch(()=>toast(el.dataset.path));
    } else toast(el.dataset.path);
    return;
  }
  if (action === 'open-table') return openBuildTable(el.dataset.dom);
}

                    
document.getElementById('themeBtn').addEventListener('click', toggleTheme);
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
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const input = document.getElementById('globalSearch');
    input.focus(); input.select();
    return;
  }
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); document.getElementById('globalSearch').focus(); }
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
function hashSubject(hash){
  const m = String(hash || '').match(/^#?\/?subject\/([A-Z]{2})$/);
  return m && SUBJECT_CODE[m[1]] ? m[1] : null;
}
function hashBoard(hash){
  const m = String(hash || '').match(/^#?\/?board\/([A-Z]{2}-B\d{2})$/);
  return m && boardById(m[1]) ? m[1] : null;
}
function hashCard(hash){
  const m = String(hash || '').match(/^#?\/?card\/([A-Z0-9-]+)$/);
  return m && cardById(m[1]) ? m[1] : null;
}
window.addEventListener('hashchange', () => {
  const code = hashSubject(location.hash);
  if (code) { state.subjectPage = code; state.subject = SUBJECT_CODE[code]; if (state.view !== 'subject') { state.view = 'subject'; render(); } return; }
  const bid = hashBoard(location.hash);
  if (bid) { state.boardPage = bid; if (state.view !== 'board') { state.view = 'board'; render(); } return; }
  const cid = hashCard(location.hash);
  if (cid) { state.cardPage = cid; if (state.view !== 'card') { state.view = 'card'; render(); } return; }
  const rv = (window.WB && WB.router) ? WB.router.idFromHash(location.hash) : 'today';
  if (rv !== state.view) { state.view = rv; render(); }
});
applyTheme();
const initial = (window.WB && WB.router) ? WB.router.idFromHash(location.hash) : 'today';
const initialSubject = hashSubject(location.hash);
const initialBoard = hashBoard(location.hash);
const initialCard = hashCard(location.hash);
if (initialSubject) { state.subjectPage = initialSubject; state.subject = SUBJECT_CODE[initialSubject]; state.view = 'subject'; }
else if (initialBoard) { state.boardPage = initialBoard; state.view = 'board'; }
else if (initialCard) { state.cardPage = initialCard; state.view = 'card'; }
else if (['today','methods','practice','periodic','knowledge','toolbox','build','status'].includes(initial)) state.view = initial;
render();
const bootParams = new URLSearchParams(location.search);
const bootDone = bootParams.get('taskDone');
if (bootDone) {
  const bt = state.tasks.find(t => t.id === bootDone);
  if (bt) { bt.done = true; saveTasks(); toast('已完成：' + bt.title); }
  bootParams.delete('taskDone');
  const cleanSearch = bootParams.toString();
  try { history.replaceState(null, '', location.pathname + (cleanSearch ? '?' + cleanSearch : '') + location.hash); } catch(e){}
  render();
}
const qMethod = new URLSearchParams(location.search).get('m');
if (qMethod && methodById(qMethod)) openMethod(qMethod);

/* #settings 直达：settings.js 在本文件之后加载，等 WBSettings 就绪再打开，不白屏、不跳原型页 */
if (/^#\/?settings$/.test(location.hash)) {
  let settingsTries = 0;
  const settingsTimer = setInterval(() => {
    if (window.WBSettings && window.WBSettings.ready) {
      clearInterval(settingsTimer);
      try { history.replaceState(null, '', location.pathname + location.search + '#today'); } catch(e){}
      window.WBSettings.open();
      return;
    }
    if (++settingsTries > 100) clearInterval(settingsTimer);
  }, 20);
}
