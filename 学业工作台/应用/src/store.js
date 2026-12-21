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
const READER_SELECTOR = '#view .bibei-text p, #view .bibei-trans p, #view [data-reading] p, #view .card p, #view .sec-card p';
const readerState = { active: false, title: '', el: null, queue: [], index: 0, utter: null };

function allVoices(){
  try { return (window.speechSynthesis.getVoices() || []); } catch (e) { return []; }
}
function zhVoices(){
  const vs = allVoices();
  const zh = vs.filter(v => /^(zh|cmn|yue|wuu|zhs|zht)/i.test(v.lang || '') || /中文|普通话|国语|Chinese/i.test(v.name || ''));
  return zh.length ? zh : vs;
}
function isLocalVoice(v){ return !!v && v.localService !== false; }
function localFirst(vs){ return vs.slice().sort((a, b) => Number(!isLocalVoice(a)) - Number(!isLocalVoice(b))); }
function voiceName(){ try { return localStorage.getItem(VOICE_KEY) || ''; } catch (e) { return ''; } }
function voiceRate(){ try { return Number(localStorage.getItem(VOICE_RATE_KEY)) || 1; } catch (e) { return 1; } }
function pickVoice(lang){
  const want = voiceName();
  if (lang === 'en') {
    const en = allVoices().filter(v => /^en([-_]|$)/i.test(v.lang || ''));
    const vs = localFirst(en.length ? en : allVoices());
    return vs.find(isLocalVoice) || vs[0] || null;
  }
  const vs = localFirst(zhVoices());
  if (!vs.length) return null;
  return vs.find(v => v.name === want && isLocalVoice(v)) || vs.find(v => v.name === want) || vs.find(isLocalVoice) || vs[0];
}
function splitChunks(text){
  const clean = String(text || '').replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  return (clean.match(/[^。！？!?；;]+[。！？!?；;]?/g) || []).map(s => s.trim()).filter(Boolean);
}
function clearReaderHighlight(){
  document.querySelectorAll('.wb-is-speaking').forEach(x => x.classList.remove('wb-is-speaking'));
}
function signalNarration(on){
  try { window.dispatchEvent(new CustomEvent('wb:narration', { detail: { on: !!on } })); } catch (e) {}
}
function readText(text, opts){
  opts = opts || {};
  if (!('speechSynthesis' in window)) { toast('这个浏览器不支持朗读，可查看已有音频'); return false; }
  const queue = splitChunks(text);
  if (!queue.length) { toast('没有可朗读的文本'); return false; }
  const lang = opts.lang === 'en' ? 'en' : 'zh';
  stopSpeaking({ silent: true });
  readerState.active = true;
  readerState.title = opts.title || '';
  readerState.el = opts.el || null;
  readerState.lang = lang;
  readerState.queue = queue;
  readerState.index = 0;
  readerState.utter = null;
  signalNarration(true);
  speakNextChunk();
  return true;
}
function speakNextChunk(){
  if (!readerState.active) return;
  if (readerState.index >= readerState.queue.length) { finishReader(); return; }
  const en = readerState.lang === 'en';
  const v = pickVoice(readerState.lang);
  const u = new SpeechSynthesisUtterance(readerState.queue[readerState.index]);
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = en ? 'en-US' : 'zh-CN'; }
  if (en && !/^en([-_]|$)/i.test(u.lang || '')) u.lang = 'en-US';
  u.rate = voiceRate();
  u.onend = () => {
    readerState.index += 1;
    if (readerState.active) speakNextChunk();
  };
  u.onerror = () => {
    readerState.active = false;
    readerState.utter = null;
    clearReaderHighlight();
    signalNarration(false);
    toast('朗读中断：本机音色或浏览器中断');
  };
  readerState.utter = u;
  if (readerState.el) { clearReaderHighlight(); readerState.el.classList.add('wb-is-speaking'); }
  window.speechSynthesis.speak(u);
  const title = readerState.title ? readerState.title + ' · ' : '';
  toast(`${title}朗读中 ${readerState.index + 1}/${readerState.queue.length}`);
}
function finishReader(){
  readerState.active = false;
  readerState.utter = null;
  clearReaderHighlight();
  signalNarration(false);
  toast(readerState.title ? readerState.title + ' 朗读完成' : '朗读完成');
}
function stopSpeaking(opts){
  opts = opts || {};
  readerState.active = false;
  readerState.utter = null;
  try { window.speechSynthesis.cancel(); } catch (e) {}
  clearReaderHighlight();
  signalNarration(false);
  if (!opts.silent) toast('已停');
}
function readableText(el){ return String(el && el.textContent || '').replace(/\s+/g, ' ').trim(); }
function readElement(el){
  if (!el) return;
  const text = readableText(el);
  if (!text) { toast('这一段没有可朗读文字'); return; }
  readText(text, { el: el, title: el.getAttribute('aria-label') || '' });
}
function readSelection(){
  const sel = window.getSelection();
  const text = String(sel ? sel.toString() : '').trim();
  if (!text) { toast('先框选要朗读的文字'); return; }
  readText(text, { title: '选中内容' });
}
function initReaderClicks(){
  if (document.__wbReaderClicks) return;
  document.__wbReaderClicks = true;
  document.addEventListener('click', e => {
    const target = e.target;
    if (!target || !target.closest || target.closest('button, a, input, textarea, select, summary, [contenteditable]')) return;
    const el = target.closest(READER_SELECTOR);
    if (!el) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    readElement(el);
  });
  document.addEventListener('wb:apply', () => { stopSpeaking({ silent: true }); syncVoiceBars(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeaking({ silent: true }); });
  window.addEventListener('hashchange', () => stopSpeaking({ silent: true }));
  function closeVoicePops(){
    document.querySelectorAll('[data-vb-pop]').forEach(p => { p.hidden = true; });
    document.querySelectorAll('[data-vb-toggle]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  }
  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest) return;
    const trig = t.closest('[data-vb-toggle]');
    if (trig) {
      const bar = trig.closest('.bibei-voice');
      const pop = bar && bar.querySelector('[data-vb-pop]');
      if (!pop) return;
      const willOpen = pop.hidden;
      closeVoicePops();
      pop.hidden = !willOpen;
      trig.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      return;
    }
    const rateBtn = t.closest('[data-vb-rate]');
    if (rateBtn) { saveVoicePref({ voiceRate: Number(rateBtn.dataset.vbRate) || 1 }); syncVoiceBars(); speakSample(); return; }
    if (t.closest('[data-vb-try]')) { speakSample(); return; }
    if (!t.closest('[data-vb-pop]')) closeVoicePops();
  });
  document.addEventListener('change', e => {
    const sel = e.target && e.target.closest && e.target.closest('[data-vb-voice]');
    if (!sel) return;
    saveVoicePref({ voice: sel.value });
    syncVoiceBars();
    speakSample();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (document.querySelector('[data-vb-pop]:not([hidden])')) closeVoicePops();
  });
  if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = () => { if (typeof render === 'function') render(); syncVoiceBars(); };
  }
}
function speakTpl(t){
  const isEn = t.s === 'YY';
  let text = (t.text || []).join('\n');
  if (!text && isEn) {
    text = (t.items || []).map(item => {
      let s = String(item || '').trim();
      if (/[\u4e00-\u9fff]/.test(s)) {
        const m = s.match(/^[^:：]*[：:]\s*(.+)$/);
        if (m && /[A-Za-z]{2,}/.test(m[1])) s = m[1].trim(); else return '';
      }
      if (!/[A-Za-z]{3,}/.test(s)) return '';
      return s.replace(/…/g, '...').replace(/\s*\/\s*/g, ', ');
    }).filter(Boolean).join('\n');
  } else if (!isEn) {
    text = text.replace(/[（(][^）)]*[）)]/g, '');
  }
  if (!text) { toast('这篇还没补原文，先看抓手'); return; }
  readText(text, { title: t.title, lang: isEn ? 'en' : 'zh' });
}
const VOICE_RATES = [0.8, 1, 1.5, 2];
function saveVoicePref(patch){
  const api = window.WBSettings;
  if (api && typeof api.set === 'function') { api.set(patch, { quiet: true }); return; }
  try {
    if ('voice' in patch) localStorage.setItem(VOICE_KEY, patch.voice || '');
    if ('voiceRate' in patch) localStorage.setItem(VOICE_RATE_KEY, String(patch.voiceRate || 1));
  } catch (e) {}
}
function voiceLabel(){
  const v = pickVoice();
  return (v ? v.name : '系统默认') + ' · ' + voiceRate() + '×';
}
function speakSample(text, voiceOverride, rateOverride){
  if (!('speechSynthesis' in window)) { toast('这个浏览器不支持朗读'); return false; }
  signalNarration(false);
  try { window.speechSynthesis.cancel(); } catch (e) {}
  const u = new SpeechSynthesisUtterance(text || '先听这一句，再开始读。');
  const want = voiceOverride != null ? voiceOverride : voiceName();
  const vs = localFirst(zhVoices());
  const v = want ? (vs.find(x => x.name === want && isLocalVoice(x)) || vs.find(x => x.name === want)) : (vs.find(isLocalVoice) || vs[0]);
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'zh-CN'; }
  u.rate = Number(rateOverride) || voiceRate();
  u.onend = () => signalNarration(false);
  u.onerror = () => signalNarration(false);
  signalNarration(true);
  window.speechSynthesis.speak(u);
  return true;
}
window.WBSpeakSample = speakSample;
function voicePopHtml(){
  const vs = localFirst(zhVoices());
  const want = voiceName();
  const opts = ['<option value="">系统默认</option>'].concat(vs.map(v => `<option value="${esc(v.name)}"${v.name === want ? ' selected' : ''}>${esc(v.name)}（${esc(v.lang)}${v.localService === false ? ' · 远程' : ' · 本机'}）</option>`)).join('');
  const rates = VOICE_RATES.map(r => `<button type="button" class="vb-rate${Math.abs(voiceRate() - r) < 0.01 ? ' on' : ''}" data-vb-rate="${r}">${r}×</button>`).join('');
  const local = vs.filter(isLocalVoice).length;
  const status = vs.length ? `${local} 本机 · ${vs.length - local} 远程` : '点一下朗读再选，浏览器会异步加载音色';
  return `<div class="vb-pop" data-vb-pop hidden role="group" aria-label="朗读音色与语速">` +
    `<label class="vb-field"><span class="footnote">朗读音色</span><select data-vb-voice>${opts}</select></label>` +
    `<span class="vb-field"><span class="footnote">语速</span><span class="vb-rates">${rates}</span></span>` +
    `<span class="vb-field vb-field--end"><button type="button" class="btn ghost small" data-vb-try>▶ 试听</button><span class="footnote">${status}</span></span>` +
  `</div>`;
}
function syncVoiceBars(){
  document.querySelectorAll('.bibei-voice').forEach(bar => {
    const now = bar.querySelector('.vb-now'); if (now) now.textContent = voiceLabel();
    const sel = bar.querySelector('[data-vb-voice]'); if (sel) sel.value = voiceName();
    bar.querySelectorAll('[data-vb-rate]').forEach(b => b.classList.toggle('on', Math.abs(voiceRate() - Number(b.dataset.vbRate)) < 0.01));
  });
}
function voiceBarHtml(){
  return `<div class="bibei-voice"><button type="button" class="btn ghost small vb-trigger" data-vb-toggle aria-expanded="false" aria-haspopup="true">音色 · 语速 ▾</button>${voicePopHtml()}<button class="btn ghost small" data-action="speak-selection">读选中</button><button class="btn ghost small" data-action="stop-speak">停止</button><span class="footnote vb-now">${esc(voiceLabel())}</span></div>`;
}
if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', initReaderClicks); } else { initReaderClicks(); }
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

