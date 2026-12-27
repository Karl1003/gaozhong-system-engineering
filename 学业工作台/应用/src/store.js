const APP_VERSION = window.APP_VERSION || ((DATA.manifest.products || []).find(p => p.id === 'workbench') || {}).version || '0.0.0';
const APP_DISPLAY_VERSION = window.APP_DISPLAY_VERSION || ('v' + APP_VERSION.split('-')[0]);
document.title = '守中致通 · 学业工作台 · ' + APP_DISPLAY_VERSION;
const brandVer = document.getElementById('brandVersion');
if (brandVer) brandVer.textContent = APP_DISPLAY_VERSION;
/* 工具箱独立窗口的构建期字面量；运行时由 toolboxBase() 覆盖为 8090 */
const URLS = {
  toolbox: '../工具链/巧传成范/site/index.html'
};
const TASK_KEY = 'xy-v2-tasks-v1';
const METHOD_KEY = 'xy-method-usage-v1';
const PIN_KEY = 'xy-v2-overview-pins-v1';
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
function reciteSubjectOf(title){
  const list = (window.WB_TEMPLATES && window.WB_TEMPLATES.list) || [];
  const hit = list.find(x => x && x.title === title);
  return (hit && hit.s) || 'YW';
}
function reciteMark(t){
  const k = reciteKeyOf(t);
  const old = state.recite[k] || { n: 0, due: '', seen: '' };
  const n = Math.min(RECITE_INTERVALS.length, (old.n || 0) + 1);
  const days = RECITE_INTERVALS[Math.min(n, RECITE_INTERVALS.length) - 1];
  state.recite[k] = { n, due: shiftDate(localDateStr(), days), seen: localDateStr() };
  saveRecite();
  try {
    if (window.WB && WB.LearningStore && typeof WB.LearningStore.append === 'function') {
      WB.LearningStore.append({ kind: 'recite_done', refs: { subject: reciteSubjectOf(t.title || ''), sec: 'recite', title: t.title || '', reciteKey: k }, value: { n, days, due: state.recite[k].due } });
    }
  } catch (e) {}
  toast(`已记一篇，${days} 天后（${state.recite[k].due}）再背：${t.title}`);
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
  return `<span class="pill teal" title="下次复习 ${r.due || '待定'}">已背 ${r.n} 次</span>`;
}
function reciteBtn(t){
  const key = reciteKeyOf(t);
  const r = reciteOf(t);
  return `<button class="btn ghost small" data-action="bibei-mark" data-key="${key}" data-title="${encodeURIComponent(t.title || '')}">${r ? '再背一遍' : '已背'}</button>`;
}
let reviewQueue = [];
function reviewIntervalText(){ return REVIEW_INTERVALS.slice(1).join(' / '); }
function reviewCard(id, remembered){
  const old = state.review[id] || { box: 0, due: '', seen: '' };
  const box = remembered ? Math.min(5, (old.box || 0) + 1) : 0;
  const days = remembered ? REVIEW_INTERVALS[box] : 1;
  state.review[id] = { box, due: shiftDate(localDateStr(), days), seen: localDateStr(), again: '' };
  saveReview();
  toast(remembered ? `已记一次，${days} 天后复习` : '已放回明日复习');
  if (reviewQueue.includes(id)) {
    const i = reviewQueue.indexOf(id);
    reviewQueue.splice(i, 1);
    if (reviewQueue.length) { openCardPage(reviewQueue[Math.min(i, reviewQueue.length - 1)]); return; }
    reviewQueue = [];
  }
  render();
}
function reviewStart(){
  const due = reviewDue();
  if (!due.length) return false;
  reviewQueue = due.map(x => x.id);
  openCardPage(reviewQueue[0]);
  return true;
}
function reviewQueueInfo(id){
  const i = reviewQueue.indexOf(id);
  return i < 0 ? null : { index: i + 1, total: reviewQueue.length };
}
function reviewSkip(id){
  if (!reviewQueue.includes(id)) return false;
  const i = reviewQueue.indexOf(id);
  reviewQueue.splice(i, 1);
  if (reviewQueue.length) { openCardPage(reviewQueue[Math.min(i, reviewQueue.length - 1)]); return true; }
  reviewQueue = [];
  render();
  return true;
}
function reviewAgain(id){
  const old = state.review[id] || { box: 0, due: '', seen: '' };
  state.review[id] = { ...old, again: localDateStr() };
  saveReview();
  if (!reviewQueue.includes(id)) reviewQueue.push(id);
  toast('已加入今日再测，稍后还会遇到这张卡');
  render();
}
function reviewStatus(id){  const r = state.review[id];
  if (!r) return '未标记';
  const today = localDateStr();
  if (r.again === today) return `第 ${r.box} 盒 · 今日再测`;
  if (!r.due || r.due <= today) return `第 ${r.box} 盒 · 今日到期`;
  return `第 ${r.box} 盒 · ${r.due} 再复习`;
}
function reviewDue(){
  const today = localDateStr();
  return Object.keys(state.review)
    .filter(id => ((state.review[id].due && state.review[id].due <= today) || state.review[id].again === today) && cardById(id))
    .map(id => ({ id, card: cardById(id), rec: state.review[id] }))
    .sort((a, b) => String(a.rec.due).localeCompare(String(b.rec.due)));
}
function randomWeakCard(subject){
  const pool = (DATA.cards || []).filter(c => c.subject === subject && c.bid);
  if (!pool.length) return toast('这个学科还没有可打开的卡');
  const c = pool[Math.floor(Math.random() * pool.length)];
  openCardPage(c.id);
}

