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

