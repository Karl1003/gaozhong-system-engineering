const APP_VERSION = window.APP_VERSION || ((DATA.manifest.products || []).find(p => p.id === 'workbench') || {}).version || '0.0.0';
const APP_DISPLAY_VERSION = window.APP_DISPLAY_VERSION || ('v' + APP_VERSION.split('-')[0]);
document.title = '守中致通 · 学业工作台 · ' + APP_DISPLAY_VERSION;
const brandVer = document.getElementById('brandVersion');
if (brandVer) brandVer.textContent = APP_DISPLAY_VERSION;
const URLS = {
  knowledge: '../源/知识库/index.html',
  build: '../源/建设区/建设区.html',
  toolbox: '../工具链/巧传成范/site/index.html'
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

const RECITE_KEY = 'wb-recite-v1';
const RECITE_INTERVALS = [1, 2, 4, 7, 15];
function loadRecite(){
  const raw = safeParse(localStorage.getItem(RECITE_KEY), {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  Object.keys(raw).forEach(k => {
    const v = raw[k];
    if (!v || typeof v !== 'object') return;
    out[k] = { n: Math.max(0, Number(v.n) || 0), due: String(v.due || ''), seen: String(v.seen || '') };
  });
  return out;
}
function saveRecite(){ try { localStorage.setItem(RECITE_KEY, JSON.stringify(state.recite)); } catch(e){} }
function reciteKeyOf(t){ return encodeURIComponent(t.title || ''); }
function reciteOf(t){ return state.recite[reciteKeyOf(t)] || null; }
function reciteMark(t){
  const k = reciteKeyOf(t);
  const old = state.recite[k] || { n: 0, due: '', seen: '' };
  const n = Math.min(RECITE_INTERVALS.length, (old.n || 0) + 1);
  const days = RECITE_INTERVALS[Math.min(n, RECITE_INTERVALS.length) - 1];
  state.recite[k] = { n, due: shiftDate(localDateStr(), days), seen: localDateStr() };
  saveRecite();
  toast(`已记一篇，${days} 天后再背：${t.title}`);
  render();
}
function reciteDue(t){
  const r = reciteOf(t);
  if (!r) return true;
  return !r.due || r.due <= localDateStr();
}
function recitePill(t){
  const r = reciteOf(t);
  if (!r) return '<span class="pill amber">未背</span>';
  if (reciteDue(t)) return `<span class="pill rose">今天该背</span>`;
  return `<span class="pill teal">已背 ${r.n} 次</span>`;
}
function reciteBtn(t){
  const key = reciteKeyOf(t);
  const r = reciteOf(t);
  return `<button class="btn ghost small" data-action="bibei-mark" data-key="${key}" data-title="${encodeURIComponent(t.title || '')}">${r ? '再背一遍' : '已背'}</button>`;
}
const VOICE_KEY = 'wb-voice-v1';
const VOICE_RATE_KEY = 'wb-voice-rate-v1';
function allVoices(){
  try { return (window.speechSynthesis.getVoices() || []); } catch (e) { return []; }
}
function zhVoices(){
  const vs = allVoices();
  const zh = vs.filter(v => /^(zh|cmn)/i.test(v.lang || '') || /中文|Chinese|普通话/i.test(v.name || ''));
  return zh.length ? zh : vs;
}
function voiceName(){ try { return localStorage.getItem(VOICE_KEY) || ''; } catch (e) { return ''; } }
function voiceRate(){ try { return Number(localStorage.getItem(VOICE_RATE_KEY)) || 0.9; } catch (e) { return 0.9; } }
function pickVoice(){
  const want = voiceName();
  const vs = zhVoices();
  if (!vs.length) return null;
  return vs.find(v => v.name === want) || vs[0];
}
function speakTpl(t){
  if (!('speechSynthesis' in window)) { toast('这个浏览器不支持朗读，用卡片上的音频吧'); return; }
  const text = (t.text || []).join('\n').replace(/[（(].*?[）)]/g, '');
  if (!text) { toast('这篇还没补原文，先看抓手'); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'zh-CN'; }
  u.rate = voiceRate();
  window.speechSynthesis.speak(u);
  toast(`朗读中：${t.title}${v ? ' · ' + v.name : ''}`);
}
function voiceBarHtml(){
  const vs = zhVoices();
  const want = voiceName();
  const opts = ['<option value="">系统默认</option>'].concat(vs.map(v => `<option value="${esc(v.name)}"${v.name === want ? ' selected' : ''}>${esc(v.name)}（${esc(v.lang)}）</option>`)).join('');
  const rates = [0.7, 0.8, 0.9, 1, 1.1].map(r => `<option value="${r}"${Math.abs(voiceRate() - r) < 0.01 ? ' selected' : ''}>${r}×</option>`).join('');
  return `<div class="bibei-voice"><span class="footnote">朗读音色</span><select id="wb-voice" onchange="try{localStorage.setItem('wb-voice-v1',this.value)}catch(e){}">${opts}</select><span class="footnote">语速</span><select onchange="try{localStorage.setItem('wb-voice-rate-v1',this.value)}catch(e){}">${rates}</select><button class="btn ghost small" data-action="stop-speak">停止</button><span class="footnote">${vs.length ? vs.length + ' 个可用' : '点一下朗读再选，浏览器会异步加载音色'}</span></div>`;
}
function reviewCard(id, remembered){
  const old = state.review[id] || { box: 0, due: '', seen: '' };
  const box = remembered ? Math.min(5, (old.box || 0) + 1) : 0;
  const days = remembered ? REVIEW_INTERVALS[box] : 1;
  state.review[id] = { box, due: shiftDate(localDateStr(), days), seen: localDateStr() };
  saveReview();
  toast(remembered ? `已记一次，${days} 天后复习` : '已放回明日复习');
  render();
}
function reviewStatus(id){  const r = state.review[id];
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
const GROUP_LABEL = {entry:'入口',learning:'学习',calculation:'计算',text:'文本',efficiency:'效率',logic:'逻辑',ai:'AI'};
let practiceRun = null;
const state = {
  view: 'today', subject: '全部', toolGroup: '全部', methodKind: '全部',
  q: '', searchIndex: -1, searchHits: [], boardFocus: '', tasks: loadTasks(), methodCursor: 0, routes: loadRoutes(), pins: loadPins(), quiz: null, review: loadReview(), recite: loadRecite(),
  periodic: {category:'all', focus:false, q:''}, knowledgeSub: null, subjectPage: null, boardPage: null, cardPage: null, floatTool: null, toolInline: null, subjectMode: 'knowledge', subView: null, labPage: null, secFocus: 'all'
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
      <div class="section-title" style="margin-top:18px"><h2>按学科</h2><p>没有语文/英语客观题，语言类走本科视图</p></div>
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
      toolbox: { label:'产品入口', title:'巧传成范', meta:'17 工具 · 六科本科视图归解行相应', action:'open-toolbox' },
      build: { label:'产品入口', title:'法依程式', meta:'9 面板 · 64 表 · 12 决策表', action:'open-build' }
    };
    return products[id] ? { ...products[id], kind, id, key } : null;
  }
  if (kind === 's') {
    const def = SUBVIEW_DEFS[id]; if (!def) return null;
    return { label:'知识库 · 本科视图', title:def.name, meta:`${def.scope.length} 科可用 · 页内路由`, action:'open-subview', kind, id, key, code:SUBVIEW_HOME[id] || 'SX' };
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
  const done = state.tasks.filter(t => t.done).length;
  return {done, total: state.tasks.length, pct: state.tasks.length ? Math.round(done / state.tasks.length * 100) : 0, practice: practiceStats()};
}
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2600);
}
function openPreview(url, label){
  openDrawer(`
    <button class="close" data-action="close-drawer">关闭</button>
    <div class="kicker">工作台内预览 · ${esc(label || '')}</div>
    <div class="card" style="padding:0;overflow:hidden"><iframe src="${esc(url)}" title="${esc(label || '页内预览')}" style="width:100%;height:70vh;border:0;background:var(--card)" loading="eager"></iframe></div>
    <p class="footnote">同一外壳内呈现；需要单独窗口时用下方按钮。</p>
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
  const navView = (state.view === 'periodic' || state.view === 'subject' || state.view === 'subview' || state.view === 'board' || state.view === 'card' || state.view === 'lab') ? 'knowledge' : state.view;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.nav === navView));
  document.querySelectorAll('#nav .rail-group').forEach(g => {
    const on = !!g.querySelector('button.active');
    g.classList.toggle('has-active', on);
    if (on) g.open = true;
  });
  const titles = {today:['一体 · 总览','总览'],methods:['方法层','方法'],practice:['练习','练习'],periodic:['化学 · 本科工具','元素周期表'],subject:['知识库 · 学科','学科'],subview:['知识库 · 本科视图',(SUBVIEW_DEFS[state.subView]||{}).name || '本科视图'],board:['知识库 · 板块','板块'],card:['知识库 · 卡片','卡片'],lab:['知识库 · 实验卡',(labById(state.labPage)||{}).title || '实验卡'],knowledge:['解行相应','解行相应'],toolbox:['巧传成范','巧传成范'],build:['法依程式','法依程式'],status:['状态','状态']};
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
    const meta = isChemExp ? (n ? n + ' 张 · 现象/操作/结论' : '待接入') : (id === 'model' ? '80 模型' : (n ? n + ' 条' : '并入板块'));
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
  const qs = DATA.quiz.questions || [];
  const cardBid = {};
  (DATA.cards.cards || []).forEach(c => { cardBid[c.id] = c.bid; });
  const bidOf = q => (q && (q.bid || cardBid[q.src])) || '';
  const rows = boards.map(b => ({
    b: b,
    q: qs.filter(q => bidOf(q) === b.id).length,
    m: methodById(METHOD_FOR_BOARD_OVERRIDE[b.id] || METHOD_FOR_BOARD[b.template])
  }));
  const max = rows.reduce((n, r) => Math.max(n, r.b.count || 0), 1);
  return `
    <div class="card logic-table">
      <div class="logic-head"><span>板块</span><span>概念 · 卡片</span><span>方法</span><span>题型 · 题</span></div>
      ${rows.map(r => `<button class="logic-row" data-action="open-board-page" data-id="${esc(r.b.id)}">
        <span class="lb">${esc(r.b.title)}</span>
        <span class="lc"><i style="width:${Math.round((r.b.count || 0) / max * 100)}%"></i><b>${r.b.count || 0}</b></span>
        <span class="lm">${r.m ? esc(r.m.title) : '—'}</span>
        <span class="lq${r.q ? '' : ' is-zero'}">${r.q || '—'}</span>
      </button>`).join('')}
    </div>`;
}
function subjectMethodsHtml(code){
  const boards = subjectBoards(code);
  const ids = [];
  boards.forEach(b => {
    const id = METHOD_FOR_BOARD_OVERRIDE[b.id] || METHOD_FOR_BOARD[b.template];
    if (id && !ids.includes(id)) ids.push(id);
  });
  const list = ids.map(methodById).filter(Boolean);
  if (!list.length) return '';
  return `
    <div class="grid g3">
      ${list.map(m => `<div class="card">
        <div class="top"><span class="pill teal">${esc(m.action === 'diverge' ? '想全' : m.action === 'validate' ? '验收' : '拆清')}</span><span class="pill">${esc(m.id)}</span></div>
        <h3>${esc(m.title)}</h3>
        <p class="footnote" style="margin:6px 0">用在：${esc(m.when || '')}</p>
        <div class="meta"><span>${(m.steps || []).slice(0, 4).map(esc).join(' · ')}</span></div>
        <p class="footnote" style="margin:8px 0 0;color:var(--amber)">失效：${esc(m.failure || '')}</p>
      </div>`).join('')}
    </div>`;
}
function viewLogicSubject(){
  const all = DATA.methods.methods;
  const logic = all.filter(m => m.kind === 'logic');
  const think = all.filter(m => m.kind === 'thinking');
  const card = m => `<div class="card">
    <div class="top"><span class="pill violet">${esc(m.kind === 'logic' ? '逻辑' : '思维')}</span><span class="pill">${esc(m.id)}</span></div>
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
    <div class="section-title"><h2>三个动作</h2><p>想全 · 拆清 · 验收；任何一道题、任何一件活都先过这三问</p></div>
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
/* ---------- 必修一实验卡与模板（数据只认 data/labs.js、data/templates.js） ---------- */
const GEAR_NAME = {
  ticker:'打点计时器', ruler:'刻度尺', stand:'铁架台', cart:'小车', spring:'弹簧测力计',
  block:'木块', board:'长木板', weights:'钩码', beaker:'烧杯', tube:'试管', dropper:'胶头滴管',
  burner:'酒精灯', forceps:'镊子', cylinder:'量筒', flask:'容量瓶', laser:'激光笔',
  bulb:'小灯泡', battery:'电源', microscope:'显微镜', slide:'载玻片', balance:'天平',
  thermo:'温度计', funnel:'漏斗'
};
function labsOf(code){ return ((window.WB_LABS || {}).labs || []).filter(x => x.s === code); }
function labById(id){ return ((window.WB_LABS || {}).labs || []).find(x => x.id === id); }
function tplExtra(t){
  const ex = (window.WB_RECITE_EXTRA || {})[t.title];
  if (!ex) return t;
  return Object.assign({}, t, ex, { todo: '' });
}
function tplsOf(code){ return ((window.WB_TEMPLATES || {}).list || []).filter(x => x.s === code).map(tplExtra); }
function gearRow(keys, gIcons){
  const icons = window.WB_LAB_ICONS || {};
  const ids = gIcons || [];
  return (keys || []).map((k, i) => {
    const ic = ids[i] ? `<img class="gear-img" src="assets/lab-icons/${esc(ids[i])}.svg" alt="" loading="lazy">` : (icons[k] || '');
    return `<span class="gear"><i>${ic}</i>${esc(GEAR_NAME[k] || k)}</span>`;
  }).join('');
}
function labCardsHtml(code){
  const list = labsOf(code);
  if (!list.length) return '';
  return `<div class="grid g3">${list.map(l => `<button class="card hover lab-card" data-action="open-lab" data-id="${esc(l.id)}" style="text-align:left;width:100%;font:inherit;color:inherit">
      <div class="top"><span class="pill blue">${esc(l.id)}</span></div>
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
  return `<details class="bibei-card">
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
  return `<details class="bibei-card">
    <summary>
      <b>${esc(t.title)}</b>
      <span class="bc-hook">${esc(t.hook || '')}</span>
      <span class="bc-meta">${(t.items || []).length} 条抓手 · 待补原文</span>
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
  const list = tplsOf(code).filter(t => !kind || t.kind === kind);
  if (!list.length) return '';
  if (kind === '背诵') {
    const due = list.filter(reciteDue);
    const done = list.filter(t => reciteOf(t)).length;
    const bar = `<div class="bibei-bar"><span class="pill ${due.length ? 'rose' : 'teal'}">今天该背 ${due.length} 篇</span><span class="pill blue">已背 ${done}/${list.length}</span><span class="footnote">按 1 / 2 / 4 / 7 / 15 天推下一次；状态存在本机，清缓存会丢。</span><button class="btn ghost small" data-action="bibei-list-due">只看今天该背</button></div>`;
    const ordered = due.concat(list.filter(t => !reciteDue(t)));
    return grammarHtml() + bar + voiceBarHtml() + `<div class="bibei-list">${ordered.map(t => t.text ? tplFullHtml(t) : tplStubCard(t)).join('')}</div>`;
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
        <div class="sub">${esc(l.ch)} · ${esc(l.id)} · 只收必修一必做实验</div></div>
      <div class="actions"><span class="pill blue">${esc(l.s)}</span><button class="btn ghost small" data-action="open-subject" data-subject="${esc(l.s)}">← 回${esc(name)}</button></div>
    </div>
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
  const questions = subjectQuestionCount(name);
  if (!TAXONOMY[code]) loadTaxonomy(code);
  if (!window.__SUBJECT_SUBTABLE_INDEX__) loadSubjectSubtablesIndex();
  const mode = state.subjectMode === 'textbook' ? 'textbook' : 'knowledge';
  const focus = state.secFocus && state.secFocus !== 'all' ? state.secFocus : 'all';
  const only = key => focus === 'all' || focus === key;
  const labN = labsOf(code).length;
  const tplN = tplsOf(code);
  const reciteN = tplN.filter(t => t.kind === '背诵').length;
  const writeN = tplN.filter(t => t.kind === '作文').length;
  const readN = tplN.filter(t => t.kind === '阅读').length;
  const ansN = answerBankOf(code).length;
  const secs = [];
  const avail = [{k:'logic',n:'逻辑地图'},{k:'methods',n:'思维方法'},{k:'views',n:'本科视图'}];
  if (labN) avail.push({k:'labs',n:'实验卡'});
  if (reciteN) avail.push({k:'recite',n:'必背'});
  if (writeN) avail.push({k:'write',n:code==='YW'?'作文':'应用文'});
  if (readN) avail.push({k:'read',n:'阅读模板'});
  if (ansN) avail.push({k:'answer',n:'答题模板'});
  avail.push({k:'tax',n:'目录与板块'});
  if (only('logic')) secs.push(secBlock(code, 'logic', '本科逻辑地图', SEC_CHAIN[code] || '', () => subjectLogicMapHtml(code), boards.length + ' 个板块 · ' + cards + ' 张卡'));
  if (only('methods')) secs.push(secBlock(code, 'methods', '本科在用的思维方法', '由本科学科特点对上方法库；每张带失效条件，别只记名字', () => subjectMethodsHtml(code), ''));
  if (only('views')) secs.push(secBlock(code, 'views', '本科视图', '原六个独立台已拆进本页；点开只加载本科这一组数据', () => svEntryCards(code), ''));
  if (code !== 'YW' && code !== 'YY') {
    if (labN && only('labs')) secs.push(secBlock(code, 'labs', '必修一实验卡', labN + ' 张 · 器材、步骤、现象、结论、易错', () => labCardsHtml(code), ''));
  }
  if (code === 'YW' || code === 'YY') {
    if (reciteN && only('recite')) secs.push(secBlock(code, 'recite', '必背', reciteN + ' 篇 · 原文、注释、译文、句式考点', () => tplsHtml(code, '背诵'), ''));
    if (writeN && only('write')) secs.push(secBlock(code, 'write', code === 'YW' ? '作文' : '应用文与续写', writeN + ' 类 · 只收必修一考法', () => tplsHtml(code, code === 'YW' ? '作文' : '应用文'), ''));
    if (readN && only('read')) secs.push(secBlock(code, 'read', '阅读题型模板', readN + ' 类 · 先按题型看怎么答', () => tplsHtml(code, '阅读'), ''));
    if (ansN && only('answer')) secs.push(secBlock(code, 'answer', '答题模板', ansN + ' 个题型 · 三步、模板句、例题、要点', () => answerBankHtml(code), ''));
  }
  if (only('tax')) secs.push(secBlock(code, 'tax', mode === 'textbook' ? (code === 'YY' ? '按文章类型' : '按课本目录') : '知识板块', boards.length + ' 个板块 · 点板块看卡片；右上角 ☆ 固定到总览',
    () => `${mode === 'textbook' ? textbookTreeHtml(code) : `<div class="grid g4">${boards.length ? boards.map(boardPageCard).join('') : `<div class="card"><h3>本科目板块待建</h3><p class="footnote">卡片与题目尚未归入板块，先在解行相应看总台。</p></div>`}</div>`}
      <div class="taxonomy-switch">
        <button class="btn small ${mode==='knowledge'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="knowledge">按知识板块</button>
        <button class="btn small ${mode==='textbook'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="textbook">${code==='YY'?'按文章类型':'按课本目录'}</button>
        <span class="footnote">${mode==='knowledge' ? (code==='YY' ? '听力 / 阅读 / 七选五 / 完形 / 语法 / 应用文 / 读后续写' : '无机化学 / 有机化学、力学 / 电磁学这类分法') : (code==='YY' ? '记叙 / 说明 / 议论 / 应用文 / 读后续写，按语篇类型' : '人教A版 / 人教版 / 统编版，按册—章—节')}</span>
      </div>`, ''));
  return `
  <section class="page">
    <div class="page-head">
      <div><div class="kicker">知识库 · 学科</div><h1>${esc(name)}</h1><div class="sub">${boards.length} 个知识板块 · ${cards} 张卡 · ${questions} 道题；本科固定两套分类：${code==='YY'?'文章类型':'课本目录'}与知识板块。</div></div>
      <div class="actions"><span class="pill blue">${code}</span><span class="pill teal">${boards.length} 板块</span><span class="pill amber">${questions} 题</span><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div>
    </div>
    <div class="subject-tabs">${Object.entries(SUBJECT_CODE).map(([c,n]) => `<button class="${c===code?'on':''}" data-action="open-subject" data-subject="${c}">${n}</button>`).join('')}</div>
    <div class="secbar">
      <span class="secbar-k">只看</span>
      <button class="chip ${focus==='all'?'on':''}" data-action="subject-focus" data-sec="all">全部</button>
      ${avail.map(x => `<button class="chip ${focus===x.k?'on':''}" data-action="subject-focus" data-sec="${x.k}">${esc(x.n)}</button>`).join('')}
    </div>
    ${secs.join('')}
  </section>`;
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
const SEC_NAME = { logic:'逻辑地图', methods:'思维方法', views:'本科视图', labs:'实验卡', recite:'必背', write:'作文', read:'阅读模板', answer:'答题模板', tax:'目录与板块' };
function secOpenMap(){
  try { return JSON.parse(localStorage.getItem('wb-sec-open') || '{}') || {}; } catch (e) { return {}; }
}
function secBlock(code, key, title, sub, bodyFn, meta){
  const open = !!secOpenMap()[code + ':' + key] || state.secFocus === key;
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
  if (state.subjectPage !== code) state.secFocus = 'all';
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
      <div class="actions"><span class="pill teal">${toolCount} 工具</span><span class="pill blue">${groupDefs.length} 业务组</span><span class="pill amber">页内嵌工具</span><button class="pill" data-action="toggle-tool-groups" data-open="1">展开全部</button><button class="pill" data-action="toggle-tool-groups" data-open="0">收起全部</button></div>
    </div>
    ${activeTool ? `<div class="tool-embed" id="toolEmbed">
      <div class="tool-embed-head">
        <div class="tool-embed-title"><b>${esc(activeTool.title)}</b><span>正在工作台内使用 · ${esc(activeTool.id)}</span></div>
        <div class="actions">
          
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
      <p class="footnote" style="margin:8px 0 0">六科本科视图与逻辑与思维四级目录，统一放在「解行相应」；本页只保留可操作工具。</p>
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
      <div class="card"><div class="section-title"><h2>预检 / DOM</h2><p>已通过，已切换</p></div><p class="footnote">43 个板块可切换新版/原版；源仓 1,891，可见 1,871，隐藏 20。解行相应为总台 + 六科；本科视图由六科归口，每科保留知识板块与课本目录两套分类；43 板块保留；逻辑与思维归知识，只在解行相应；巧传成范 17 工具并支持悬浮窗。</p></div>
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
    knowledge: `<div class="card"><h3>解行相应</h3><div class="mini"><div class="mini-row"><span>本科视图</span><b>8</b></div><div class="mini-row"><span>板块</span><b>43</b></div><div class="mini-row"><span>化学工具</span><b>元素周期 · 118</b></div><div class="mini-row"><span>本机练习</span><b>970 题 · 归守中致通</b></div><div class="mini-row"><span>断链</span><b><span class="status-dot"></span> 0</b></div></div></div>`,
    subject: `<div class="card"><h3>${esc(SUBJECT_CODE[state.subjectPage]||'学科')}</h3><div class="mini"><div class="mini-row"><span>板块</span><b>${subjectBoards(state.subjectPage).length}</b></div><div class="mini-row"><span>卡片</span><b>${subjectBoards(state.subjectPage).reduce((n,b)=>n+(b.count||0),0)}</b></div><div class="mini-row"><span>题目</span><b>${subjectQuestionCount(SUBJECT_CODE[state.subjectPage]||'')}</b></div></div></div>`,
    card: `<div class="card"><h3>${esc((cardById(state.cardPage)||{}).title||'卡片')}</h3><div class="mini"><div class="mini-row"><span>编号</span><b>${esc((cardById(state.cardPage)||{}).id||'—')}</b></div><div class="mini-row"><span>板块</span><b>${esc((cardById(state.cardPage)||{}).board||'—')}</b></div><div class="mini-row"><span>学科</span><b>${esc((cardById(state.cardPage)||{}).subject||'—')}</b></div></div></div>`,
    board: `<div class="card"><h3>${esc((boardById(state.boardPage)||{}).title||'板块')}</h3><div class="mini"><div class="mini-row"><span>卡片</span><b>${boardPageCards(state.boardPage).length}</b></div><div class="mini-row"><span>题目</span><b>${boardPageQuestions(state.boardPage).length}</b></div><div class="mini-row"><span>学科</span><b>${esc((boardById(state.boardPage)||{}).subject||'—')}</b></div></div></div>`,
    toolbox: `<div class="card"><h3>巧传成范</h3><div class="mini"><div class="mini-row"><span>工具</span><b>17 · 可悬浮</b></div><div class="mini-row"><span>组</span><b>6 业务组（含入口）</b></div><div class="mini-row"><span>知识</span><b>8 本科视图归解行相应</b></div><div class="mini-row"><span>原则</span><b>只读调用</b></div></div></div>`,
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
  const views = {methods:viewMethods, practice:viewPractice, subject:viewSubject, subview:viewSubView, board:viewBoard, lab:viewLab, toolbox:viewToolbox, build:viewBuild, status:viewStatus};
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
    if (state.view === 'today') host.innerHTML = missingModuleHtml('总览');
    else {
      try { host.innerHTML = (views[state.view] || (() => missingModuleHtml(state.view)))(); }
      catch (e) {
        console.error('[view]', state.view, e);
        host.innerHTML = `<section class="page"><div class="card"><div class="kicker">渲染失败</div><h3>本页没画出来</h3><p class="footnote">${esc(String((e && e.stack) || e)).slice(0, 600)}</p></div></section>`;
      }
    }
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
  hydrateRail();
}

/* 图标态靠 title 说明去向：文字被 CSS 藏掉时仍可悬停辨认 */
function labelRail(){
  document.querySelectorAll('.nav button, .rail-sub button, .rail-foot').forEach(b => {
    if (b.title) return;
    const t = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) b.title = t;
  });
}

/* 侧栏节点：解行相应／巧传成范／法依程式 各自可收放，状态存本机 */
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
    const open = s[key] === undefined ? true : !!s[key];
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
    const names = [...new Set(arr.map(x => x.boardName).filter(Boolean))];
    buildBox.innerHTML = names.map(n => `<button data-nav="build">${esc(n)}</button>`).join('');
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
      <p class="footnote">内容版本已统一：同一份板块与卡片只有本页这一处，不再有影子副本可切。</p>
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
  closeDrawer();
  if (state.view !== 'build') navigate('build');
  if (!dom) return toast('法依程式');
  setTimeout(() => {
    const node = document.getElementById(dom);
    if (node) { node.scrollIntoView({behavior:'smooth', block:'center'}); node.classList.add('focus'); }
    else toast('该表在法依程式页内，按板块名查');
  }, 90);
}

                    
const SEARCH_TYPE_ORDER = {视图:0, 元素:1, 任务:2, 板块:3, 方法:4, 工具:5, 表:6, 知识卡:7, 题目:8};
const VIEW_SEARCH = [
  {type:'视图', title:'今日', meta:'任务与进度', view:'today'},
  {type:'视图', title:'方法', meta:'18 条方法', view:'methods'},
  {type:'视图', title:'练习', meta:'970 题 · 判分 / 错题 / 进度', view:'practice'},
  {type:'视图', title:'元素周期表', meta:'化学本科工具 · 118 元素 · 原子结构 / 化合价 / 反应', view:'periodic'},
  {type:'视图', title:'解行相应', meta:'解行相应 · 六科本科视图 · 43 板块', view:'knowledge'},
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
    closeDrawer();
    navigate('build');
    toast(b ? '法依程式 · ' + b.name : '法依程式');
    return;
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
  if (action === 'open-lab') { openLabPage(el.dataset.id); return; }
  if (action === 'sec-toggle') {
    const code = el.dataset.code, key = el.dataset.sec;
    if (!code || !key) return;
    const m = secOpenMap();
    const k = code + ':' + key;
    if (m[k]) delete m[k]; else m[k] = 1;
    try { localStorage.setItem('wb-sec-open', JSON.stringify(m)); } catch (e) {}
    if (state.secFocus === key && !m[k]) state.secFocus = 'all';
    render();
    return;
  }
  if (action === 'subject-focus') {
    const sec = el.dataset.sec || 'all';
    state.secFocus = sec;
    if (sec !== 'all') {
      const m = secOpenMap();
      m[(state.subjectPage || 'SX') + ':' + sec] = 1;
      try { localStorage.setItem('wb-sec-open', JSON.stringify(m)); } catch (e) {}
    }
    render();
    return;
  }
  if (action === 'gloss') {
    const card = el.closest('.tpl-card');
    if (!card) return;
    const det = card.querySelector('details.bibei-notes');
    if (det) det.open = true;
    card.querySelectorAll('.note-list li.on').forEach(x => x.classList.remove('on'));
    const li = card.querySelector('#n-' + el.dataset.k + '-' + el.dataset.i);
    if (li) { li.classList.add('on'); li.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    return;
  }
  if (action === 'open-board-page') { openBoardPage(el.dataset.id); return; }
  if (action === 'start-review') {
    const due = reviewDue();
    if (!due.length) { toast('今天没有到期卡，去练习里抽一组'); return; }
    openCardPage(due[0].card.id);
    return;
  }
  if (action === 'open-card-page') { openCardPage(el.dataset.id); return; }
  if (action === 'bibei-mark') {
    const title = decodeURIComponent(el.dataset.title || '');
    if (!title) return;
    reciteMark({ title });
    return;
  }
  if (action === 'speak-tpl') {
    const title = decodeURIComponent(el.dataset.title || '');
    const t = (typeof tplsOf === 'function' ? tplsOf(state.subjectPage || 'YW') : []).find(x => x.title === title);
    if (!t) return;
    speakTpl(t);
    return;
  }
  if (action === 'stop-speak') {
    try { window.speechSynthesis.cancel(); } catch (e) {}
    toast('已停');
    return;
  }
  if (action === 'bibei-list-due') {
    const code = state.subjectPage || 'YW';
    const list = (typeof tplsOf === 'function' ? tplsOf(code) : []).filter(t => (t.kind || '') === '背诵' && reciteDue(t));
    toast(list.length ? `今天该背 ${list.length} 篇：${list.slice(0, 4).map(t => t.title).join('、')}${list.length > 4 ? ' 等' : ''}` : '今天没有到期的篇目，明天再来');
    return;
  }
  if (action === 'export-board' || action === 'export-card') {
    const box = window.WB && window.WB.exportUi;
    if (!box || typeof box.buildModel !== 'function') { toast('取用器没装载，刷新一次再试'); return; }
    const opt = action === 'export-board'
      ? { subject: el.dataset.subject || '', scope: 'board', board: el.dataset.board || '', boardTitle: el.dataset.title || '' }
      : { scope: 'card', card: el.dataset.id || '' };
    toast('正在打包，稍等…');
    box.buildModel(opt).then(function (model) {
      if (!model.cards.length && !model.labs.length && !model.quiz.length) { toast('这一块没有可导的内容'); return; }
      box.save(model);
      toast('已导出：' + model.title + '（' + model.cards.length + ' 卡）');
    }).catch(function (err) { toast('打包失败：' + (err && err.message ? err.message : '未知')); });
    return;
  }
  if (action === 'practice-one') { startPractice({ids:[el.dataset.id]}); return; }
  if (action === 'toggle-route') {
    const allCanonical = PILOT_IDS.every(id => routeOf(id) === 'canonical');
    const next = allCanonical ? 'legacy' : 'canonical';
    PILOT_IDS.forEach(id => { state.routes[id] = next; });
    saveRoutes(); render();
    toast('全部板块内容版本：统一（无影子副本）' + (next === 'canonical' ? '新版' : '原版'));
    return;
  }
  if (action === 'route-board') {
    const id = el.dataset.id;
    const route = el.dataset.route;
    if (SHADOW[id] && (route === 'legacy' || route === 'canonical')) {
      state.routes[id] = route;
      saveRoutes(); render(); openBoard(id);
      toast('本板块内容版本：统一（无影子副本）' + (route === 'canonical' ? '新版' : '原版'));
    }
    return;
  }
  if (action === 'filter-tool') { state.toolGroup = el.dataset.group; render(); return; }
  if (action === 'open-method') return openMethod(el.dataset.id);
  if (action === 'open-board') return openBoard(el.dataset.id);
  if (action === 'rail-toggle') { const n = el.dataset.node; const cur = el.closest('.rail-node'); const open = cur ? !cur.classList.contains('is-open') : true; setRailOpen(n, open); return; }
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
  if (action === 'open-build') { closeDrawer(); return navigate('build'); }
  if (action === 'open-toolbox') { closeDrawer(); return navigate('toolbox'); }
  if (action === 'open-tool-window') { const id = el.dataset.id || ''; if (id) openTool(id); toast('巧传成范在页内工作区使用，不再跳独立窗口'); return; }
  if (action === 'open-url-raw') { const u = el.dataset.url || ''; if (u) window.open(u, '_blank', 'noopener'); return; }
  if (action === 'open-subview') { openSubjectView(el.dataset.code || 'SX', el.dataset.view || 'concept'); return; }
  if (action === 'sv-more') { svMore(el.dataset.group || ''); return; }
  if (action === 'close-tool-embed') { state.toolInline = null; render(); return; }
  if (action === 'copy-toolbox') {
    const p = '../工具链/巧传成范/site/index.html';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(p).then(()=>toast('巧传成范路径已复制')).catch(()=>toast(p));
    } else toast(p);
    return;
  }
  if (action === 'taxonomy-mode') { state.subjectMode = el.dataset.mode === 'textbook' ? 'textbook' : 'knowledge'; render(); return; }
  if (action === 'open-taxon-cards') { openTaxonCards(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'open-taxon-entries') { openTaxonEntries(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'taxon-card') { closeDrawer(); openCardPage(el.dataset.id); return; }
  if (action === 'open-subject-subtable') { openSubjectView(el.dataset.code || 'SX', el.dataset.id || 'concept'); return; }
  if (action === 'close-subject-subtable') { render(); return; }
  if (action === 'open-subtable') {
    const sid = el.dataset.subtable || '';
    if (!SUBVIEW_DEFS[sid]) return;
    openSubjectView(SUBVIEW_HOME[sid] || 'SX', sid);
    return;
  }
  if (action === 'close-subtable') { navigate('knowledge'); return; }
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

/* 顶栏直接调侧栏密度与右栏，不再绕设置面板 */
(function bindQuickToggles(){
  const btnRail = document.getElementById('railDensityBtn');
  const btnRight = document.getElementById('rightRailBtn');
  const sync = () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (btnRail) {
      btnRail.textContent = s.railIcon ? '▥' : '▤';
      btnRail.title = s.railIcon ? '侧栏：图标（点击切紧凑）' : '侧栏：紧凑（点击切图标）';
      btnRail.setAttribute('aria-pressed', s.railIcon ? 'true' : 'false');
    }
    if (btnRight) {
      const on = s.rightRail !== false;
      btnRight.textContent = on ? '◫' : '◨';
      btnRight.title = on ? '右栏：显示（点击隐藏）' : '右栏：隐藏（点击显示）';
      btnRight.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };
  if (btnRail) btnRail.addEventListener('click', () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (window.WBSettings) window.WBSettings.set({ railIcon: !s.railIcon });
    sync();
  });
  if (btnRight) btnRight.addEventListener('click', () => {
    const s = (window.WBSettings && window.WBSettings.get()) || {};
    if (window.WBSettings) window.WBSettings.set({ rightRail: s.rightRail === false });
    sync();
  });
  sync();
  setTimeout(sync, 800);
})();

/* 顶栏返回：有上一页就回上一页，没有就回总览 */
(function bindBack(){
  const btn = document.getElementById('backBtn');
  if (!btn) return;
  btn.addEventListener('click', () => {
    if (history.length > 1) history.back();
    else location.hash = '#today';
  });
})();

/* 面板折叠：点 section-title 里的标题收起 / 展开，状态按标题记住 */
(function bindCardFold(){
  const KEY = 'wb-fold-titles';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  const save = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  const titleOf = card => {
    const h = card.querySelector(':scope > .section-title h2, :scope > .section-title .section-title');
    return h ? h.textContent.trim().slice(0, 40) : '';
  };
  const apply = () => {
    const map = read();
    document.querySelectorAll('#view .card, #view .sec-card').forEach(card => {
      if (!card.querySelector(':scope > .section-title')) return;
      const k = titleOf(card);
      if (!k) return;
      card.classList.toggle('is-folded', !!map[k]);
    });
  };
  document.addEventListener('click', e => {
    const h = e.target.closest('#view .section-title h2');
    if (!h) return;
    const card = h.closest('.card, .sec-card');
    if (!card || !card.querySelector(':scope > .section-title')) return;
    const k = titleOf(card);
    if (!k) return;
    const map = read();
    const next = !card.classList.contains('is-folded');
    card.classList.toggle('is-folded', next);
    if (next) map[k] = 1; else delete map[k];
    save(map);
  });
  const view = document.getElementById('view');
  if (view && 'MutationObserver' in window) {
    new MutationObserver(() => requestAnimationFrame(apply)).observe(view, { childList: true, subtree: true });
  }
  apply();
})();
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
  const m = String(hash || '').match(/^#?\/?subject\/([A-Z]{2})\/?$/);
  return m && SUBJECT_CODE[m[1]] ? m[1] : null;
}
function hashSubview(hash){
  const m = String(hash || '').match(/^#?\/?subject\/([A-Z]{2})\/([a-z]+)\/?$/);
  if (!m || !SUBJECT_CODE[m[1]] || !SUBVIEW_DEFS[m[2]]) return null;
  if (!subviewIds(m[1]).includes(m[2])) return null;
  return { code: m[1], view: m[2] };
}
function hashBoard(hash){
  const m = String(hash || '').match(/^#?\/?board\/([A-Z]{2}-B\d{2})$/);
  return m && boardById(m[1]) ? m[1] : null;
}
function hashCard(hash){
  const m = String(hash || '').match(/^#?\/?card\/([A-Z0-9-]+)$/);
  return m && cardById(m[1]) ? m[1] : null;
}
function hashLab(hash){
  const m = String(hash || '').match(/^#?\/?lab\/([A-Z]{2}-\d{2})\/?$/);
  return m && labById(m[1]) ? m[1] : null;
}
const SEC_ROUTE = ['logic','methods','views','labs','recite','write','read','answer','tax'];
function hashSubjectFocus(hash){
  const m = String(hash || '').match(/^#?\/?subject\/([A-Z]{2})\/([a-z]+)\/?$/);
  if (!m || !SUBJECT_CODE[m[1]] || !SEC_ROUTE.includes(m[2])) return null;
  return { code: m[1], sec: m[2] };
}
window.addEventListener('hashchange', () => {
  const sf = hashSubjectFocus(location.hash);
  if (sf) { state.subjectPage = sf.code; state.subject = SUBJECT_CODE[sf.code]; state.secFocus = sf.sec; state.view = 'subject'; render(); return; }
  const sv = hashSubview(location.hash);
  if (sv) { state.subjectPage = sv.code; state.subject = SUBJECT_CODE[sv.code]; state.subView = sv.view; if (state.view !== 'subview') { state.view = 'subview'; render(); } else render(); return; }
  const code = hashSubject(location.hash);
  if (code) { state.subjectPage = code; state.subject = SUBJECT_CODE[code]; if (state.view !== 'subject') { state.view = 'subject'; render(); } return; }
  const bid = hashBoard(location.hash);
  if (bid) { state.boardPage = bid; if (state.view !== 'board') { state.view = 'board'; render(); } return; }
  const cid = hashCard(location.hash);
  if (cid) { state.cardPage = cid; if (state.view !== 'card') { state.view = 'card'; render(); } return; }
  const lid = hashLab(location.hash);
  if (lid) { state.labPage = lid; if (state.view !== 'lab') { state.view = 'lab'; render(); } else render(); return; }
  const rv = (window.WB && WB.router) ? WB.router.idFromHash(location.hash) : 'today';
  if (rv !== state.view) { state.view = rv; render(); }
});
applyTheme();
const initial = (window.WB && WB.router) ? WB.router.idFromHash(location.hash) : 'today';
const initialFocus = hashSubjectFocus(location.hash);
const initialSubview = hashSubview(location.hash);
const initialSubject = hashSubject(location.hash);
const initialBoard = hashBoard(location.hash);
const initialCard = hashCard(location.hash);
const initialLab = hashLab(location.hash);
if (initialFocus) { state.subjectPage = initialFocus.code; state.subject = SUBJECT_CODE[initialFocus.code]; state.secFocus = initialFocus.sec; state.view = 'subject'; }
else if (initialSubview) { state.subjectPage = initialSubview.code; state.subject = SUBJECT_CODE[initialSubview.code]; state.subView = initialSubview.view; state.view = 'subview'; }
else if (initialSubject) { state.subjectPage = initialSubject; state.subject = SUBJECT_CODE[initialSubject]; state.view = 'subject'; }
else if (initialBoard) { state.boardPage = initialBoard; state.view = 'board'; }
else if (initialCard) { state.cardPage = initialCard; state.view = 'card'; }
else if (initialLab) { state.labPage = initialLab; state.view = 'lab'; }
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
