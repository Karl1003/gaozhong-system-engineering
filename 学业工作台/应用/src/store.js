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
const VOICE_EN_KEY = 'wb-voice-en-v1';
const VOICE_RATE_KEY = 'wb-voice-rate-v1';
const READER_SELECTOR = '#view .bibei-text p, #view .bibei-trans p, #view [data-reading] p, #view .card p, #view .sec-card p';
const readerState = { active: false, paused: false, title: '', el: null, queue: [], index: 0, utter: null };

function allVoices(){
  try { return (window.speechSynthesis.getVoices() || []); } catch (e) { return []; }
}
function voiceFilter(lang, list){
  const vs = list || allVoices();
  if (lang === 'en') return vs.filter(v => /^en([-_]|$)/i.test(v.lang || '') || /English/i.test(v.name || ''));
  return vs.filter(v => /^(zh|cmn|yue|wuu|zhs|zht)/i.test(v.lang || '') || /中文|普通话|国语|Chinese/i.test(v.name || ''));
}
function voiceList(lang){ return voiceFilter(lang, allVoices()); }
function zhVoices(){
  const vs = allVoices();
  const zh = voiceFilter('zh', vs);
  return zh.length ? zh : vs;
}
function isLocalVoice(v){ return !!v && v.localService !== false; }
function localFirst(vs){ return vs.slice().sort((a, b) => Number(!isLocalVoice(a)) - Number(!isLocalVoice(b))); }
function voiceName(lang){
  const key = lang === 'en' ? VOICE_EN_KEY : VOICE_KEY;
  try {
    const api = window.WBSettings;
    if (api && typeof api.get === 'function') {
      const s = api.get() || {};
      const v = lang === 'en' ? s.voiceEn : s.voice;
      if (v) return v;
    }
  } catch (e) {}
  try { return localStorage.getItem(key) || ''; } catch (e) { return ''; }
}
function voiceRate(){ try { return Number(localStorage.getItem(VOICE_RATE_KEY)) || 1; } catch (e) { return 1; } }
function pickVoice(lang){
  const isEn = lang === 'en';
  const filtered = localFirst(voiceList(lang));
  const pool = filtered.length ? filtered : localFirst(isEn ? allVoices() : zhVoices());
  if (!pool.length) return null;
  const want = voiceName(lang);
  return (want && pool.find(v => v.name === want)) || pool.find(isLocalVoice) || pool[0];
}
function splitChunks(text, lang){
  const src = String(text || '').trim();
  if (!src) return [];
  if (lang === 'en') {
    return src.split(/\r?\n+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }
  const clean = src.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim();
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
  const lang = opts.lang === 'en' ? 'en' : 'zh';
  const queue = splitChunks(text, lang);
  if (!queue.length) { toast('没有可朗读的文本'); return false; }
  stopSpeaking({ silent: true });
  readerState.active = true;
  readerState.paused = false;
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
  if (v) {
    try { u.voice = v; u.lang = v.lang || (en ? 'en-US' : 'zh-CN'); }
    catch (e) { u.lang = v.lang || (en ? 'en-US' : 'zh-CN'); }
  } else { u.lang = en ? 'en-US' : 'zh-CN'; }
  if (en && !/^en([-_]|$)/i.test(u.lang || '')) u.lang = 'en-US';
  u.rate = voiceRate();
  u.onend = () => {
    readerState.index += 1;
    if (readerState.active) speakNextChunk();
  };
  u.onerror = () => {
    readerState.active = false;
    readerState.paused = false;
    readerState.utter = null;
    clearReaderHighlight();
    signalNarration(false);
    updateReaderButtons();
    toast('朗读中断：本机音色或浏览器中断');
  };
  readerState.utter = u;
  if (readerState.el) { clearReaderHighlight(); readerState.el.classList.add('wb-is-speaking'); }
  updateReaderButtons();
  try { window.speechSynthesis.speak(u); }
  catch (e) {
    readerState.active = false;
    readerState.paused = false;
    readerState.utter = null;
    clearReaderHighlight();
    signalNarration(false);
    updateReaderButtons();
    toast('朗读中断：本机音色不可用，可在设置里换一个音色');
    return;
  }
  const title = readerState.title ? readerState.title + ' · ' : '';
  toast(`${title}朗读中 ${readerState.index + 1}/${readerState.queue.length}`);
}
function finishReader(){
  readerState.active = false;
  readerState.paused = false;
  readerState.utter = null;
  clearReaderHighlight();
  signalNarration(false);
  updateReaderButtons();
  toast(readerState.title ? readerState.title + ' 朗读完成' : '朗读完成');
}
function stopSpeaking(opts){
  opts = opts || {};
  readerState.active = false;
  readerState.paused = false;
  readerState.utter = null;
  try { window.speechSynthesis.cancel(); } catch (e) {}
  clearReaderHighlight();
  signalNarration(false);
  updateReaderButtons();
  if (!opts.silent) toast('已停');
}
function pauseSpeaking(){
  if (!readerState.active || readerState.paused) return false;
  try { window.speechSynthesis.pause(); } catch (e) {}
  readerState.paused = true;
  signalNarration(false);
  updateReaderButtons();
  toast((readerState.title ? readerState.title + ' · ' : '') + '已暂停');
  return true;
}
function resumeSpeaking(){
  if (!readerState.active || !readerState.paused) return false;
  try { window.speechSynthesis.resume(); } catch (e) {}
  readerState.paused = false;
  signalNarration(true);
  updateReaderButtons();
  toast((readerState.title ? readerState.title + ' · ' : '') + '继续朗读');
  return true;
}
function toggleSpeaking(){
  if (!readerState.active) return false;
  return readerState.paused ? resumeSpeaking() : pauseSpeaking();
}
function updateReaderButtons(){
  document.querySelectorAll('[data-action="speak-tpl"]').forEach(btn => {
    const title = decodeURIComponent(btn.dataset.title || '');
    const mine = readerState.active && title && title === readerState.title;
    const label = mine ? (readerState.paused ? '▶ 继续' : '⏸ 暂停') : '▶ 本机朗读';
    if (btn.textContent !== label) btn.textContent = label;
    btn.classList.toggle('is-reading', !!mine && !readerState.paused);
    btn.classList.toggle('is-paused', !!mine && readerState.paused);
    const pressed = mine && !readerState.paused ? 'true' : 'false';
    if (btn.getAttribute('aria-pressed') !== pressed) btn.setAttribute('aria-pressed', pressed);
    const al = mine ? (readerState.paused ? '继续本机朗读' : '暂停本机朗读') : '本机朗读';
    if (btn.getAttribute('aria-label') !== al) btn.setAttribute('aria-label', al);
  });
  document.querySelectorAll('[data-reader-toggle]').forEach(btn => {
    const on = !!readerState.active;
    const label = on ? (readerState.paused ? '▶ 继续' : '⏸ 暂停') : '⏸ 暂停';
    if (btn.textContent !== label) btn.textContent = label;
    btn.disabled = !on;
    const pressed = on && !readerState.paused ? 'true' : 'false';
    if (btn.getAttribute('aria-pressed') !== pressed) btn.setAttribute('aria-pressed', pressed);
  });
}
window.syncReaderButtons = updateReaderButtons;
window.WBReader = {
  pause: pauseSpeaking,
  resume: resumeSpeaking,
  toggle: toggleSpeaking,
  stop: stopSpeaking,
  update: updateReaderButtons,
  state: () => ({ active: readerState.active, paused: readerState.paused, title: readerState.title, lang: readerState.lang, index: readerState.index, total: readerState.queue.length })
};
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
    if (rateBtn) {
      const bar = rateBtn.closest('.bibei-voice');
      const lang = bar && bar.dataset.vbLang === 'en' ? 'en' : 'zh';
      saveVoicePref({ voiceRate: Number(rateBtn.dataset.vbRate) || 1 });
      syncVoiceBars();
      speakSample(lang === 'en' ? 'Listen carefully, then start reading.' : undefined, undefined, undefined, lang);
      return;
    }
    const refreshBtn = t.closest('[data-vb-refresh]');
    if (refreshBtn) {
      const bar = refreshBtn.closest('.bibei-voice');
      const lang = bar && bar.dataset.vbLang === 'en' ? 'en' : 'zh';
      try { allVoices(); } catch (e) {}
      syncVoiceBars();
      toast(voiceList(lang).length ? '音色列表已刷新' : '浏览器还没返回音色，先在设置里刷新或稍后再试');
      return;
    }
    if (t.closest('[data-vb-try]')) {
      const bar = t.closest('.bibei-voice');
      const lang = bar && bar.dataset.vbLang === 'en' ? 'en' : 'zh';
      speakSample(lang === 'en' ? 'Listen carefully, then start reading.' : undefined, undefined, undefined, lang);
      return;
    }
    if (!t.closest('[data-vb-pop]')) closeVoicePops();
  });
  document.addEventListener('change', e => {
    const sel = e.target && e.target.closest && e.target.closest('[data-vb-voice]');
    if (!sel) return;
    const bar = sel.closest('.bibei-voice');
    const lang = bar && bar.dataset.vbLang === 'en' ? 'en' : 'zh';
    saveVoicePref(lang === 'en' ? { voiceEn: sel.value } : { voice: sel.value });
    syncVoiceBars();
    speakSample(lang === 'en' ? 'Listen carefully, then start reading.' : undefined, sel.value, undefined, lang);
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
  const title = t.title || '';
  if (readerState.active && title && readerState.title === title) { toggleSpeaking(); return; }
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
    if ('voiceEn' in patch) localStorage.setItem(VOICE_EN_KEY, patch.voiceEn || '');
    if ('voiceRate' in patch) localStorage.setItem(VOICE_RATE_KEY, String(patch.voiceRate || 1));
  } catch (e) {}
}
function voiceLabel(lang){
  const wantEn = lang === 'en';
  const v = pickVoice(wantEn ? 'en' : 'zh');
  return (v ? v.name : '系统默认') + ' · ' + voiceRate() + '×';
}
function voiceOptions(lang, want){
  const wantEn = lang === 'en';
  const vs = localFirst(voiceList(wantEn ? 'en' : 'zh'));
  const head = '<option value="">' + (wantEn ? '系统默认英语音色' : '系统默认中文音色') + '</option>';
  if (!vs.length) return '<option value="">' + (wantEn ? '暂无英语音色（点刷新）' : '暂无中文音色（点刷新）') + '</option>';
  return head + vs.map(v => `<option value="${esc(v.name)}"${v.name === (want || '') ? ' selected' : ''}>${esc(v.name)}（${esc(v.lang)}${v.localService === false ? ' · 远程' : ' · 本机'}）</option>`).join('');
}
function speakSample(text, voiceOverride, rateOverride, lang){
  if (!('speechSynthesis' in window)) { toast('这个浏览器不支持朗读'); return false; }
  const wantEn = lang === 'en';
  signalNarration(false);
  try { window.speechSynthesis.cancel(); } catch (e) {}
  const sample = text || (wantEn ? 'Listen carefully, then start reading.' : '先听这一句，再开始读。');
  const u = new SpeechSynthesisUtterance(sample);
  const want = voiceOverride != null ? voiceOverride : voiceName(wantEn ? 'en' : 'zh');
  const filtered = localFirst(voiceList(wantEn ? 'en' : 'zh'));
  const vs = filtered.length ? filtered : localFirst(wantEn ? allVoices() : zhVoices());
  const v = want ? (vs.find(x => x.name === want) || vs.find(x => x.name === want && isLocalVoice(x))) : (vs.find(isLocalVoice) || vs[0]);
  if (v) {
    try { u.voice = v; u.lang = v.lang || (wantEn ? 'en-US' : 'zh-CN'); }
    catch (e) { u.lang = v.lang || (wantEn ? 'en-US' : 'zh-CN'); }
  } else { u.lang = wantEn ? 'en-US' : 'zh-CN'; }
  if (wantEn && !/^en([-_]|$)/i.test(u.lang || '')) u.lang = 'en-US';
  u.rate = Number(rateOverride) || voiceRate();
  u.onend = () => signalNarration(false);
  u.onerror = () => signalNarration(false);
  signalNarration(true);
  window.speechSynthesis.speak(u);
  return true;
}
window.WBSpeakSample = speakSample;
function voicePopHtml(lang){
  const wantEn = lang === 'en';
  const vs = localFirst(voiceList(wantEn ? 'en' : 'zh'));
  const want = voiceName(wantEn ? 'en' : 'zh');
  const rates = VOICE_RATES.map(r => `<button type="button" class="vb-rate${Math.abs(voiceRate() - r) < 0.01 ? ' on' : ''}" data-vb-rate="${r}">${r}×</button>`).join('');
  const local = vs.filter(isLocalVoice).length;
  const status = vs.length ? `${local} 本机 · ${vs.length - local} 远程` : `暂无${wantEn ? '英语' : '中文'}音色，点刷新`;
  return `<div class="vb-pop" data-vb-pop hidden role="group" aria-label="${wantEn ? '英语' : '中文'}朗读音色与语速">` +
    `<label class="vb-field"><span class="footnote">${wantEn ? '英语' : '中文'}朗读音色</span><select data-vb-voice data-vb-count="${vs.length}">${voiceOptions(wantEn ? 'en' : 'zh', want)}</select></label>` +
    `<span class="vb-field"><span class="footnote">语速</span><span class="vb-rates">${rates}</span></span>` +
    `<span class="vb-field vb-field--end"><button type="button" class="btn ghost small" data-vb-try>▶ 试听</button><button type="button" class="btn ghost small" data-vb-refresh>↻ 刷新</button><span class="footnote vb-status">${status}</span></span>` +
  `</div>`;
}
function syncVoiceBars(){
  document.querySelectorAll('.bibei-voice').forEach(bar => {
    const lang = bar.dataset.vbLang === 'en' ? 'en' : 'zh';
    const wantEn = lang === 'en';
    const now = bar.querySelector('.vb-now'); if (now) now.textContent = voiceLabel(lang);
    const sel = bar.querySelector('[data-vb-voice]');
    const vs = localFirst(voiceList(lang));
    if (sel && sel.dataset.vbCount !== String(vs.length)) {
      sel.innerHTML = voiceOptions(lang, voiceName(lang));
      sel.dataset.vbCount = String(vs.length);
    }
    if (sel) sel.value = voiceName(lang);
    const status = bar.querySelector('.vb-status');
    if (status) {
      const local = vs.filter(isLocalVoice).length;
      status.textContent = vs.length ? `${local} 本机 · ${vs.length - local} 远程` : `暂无${wantEn ? '英语' : '中文'}音色，点刷新`;
    }
    bar.querySelectorAll('[data-vb-rate]').forEach(b => b.classList.toggle('on', Math.abs(voiceRate() - Number(b.dataset.vbRate)) < 0.01));
  });
  updateReaderButtons();
}
function voiceBarHtml(lang){
  const wantEn = lang === 'en';
  return `<div class="bibei-voice" data-vb-lang="${wantEn ? 'en' : 'zh'}"><button type="button" class="btn ghost small vb-trigger" data-vb-toggle aria-expanded="false" aria-haspopup="true">音色 · 语速 ▾</button>${voicePopHtml(wantEn ? 'en' : 'zh')}<div class="vb-actions"><button class="btn ghost small" data-action="toggle-speak" data-reader-toggle aria-pressed="false" disabled>⏸ 暂停</button><button class="btn ghost small" data-action="stop-speak">停止</button><button class="btn ghost small" data-action="speak-selection">读选中</button></div><span class="footnote vb-now">${esc(voiceLabel(wantEn ? 'en' : 'zh'))}</span></div>`;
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

