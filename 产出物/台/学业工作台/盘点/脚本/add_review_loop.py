from pathlib import Path

files = [
    Path(r'E:\高中系统工程\产出物\台\学业工作台\应用\index.html'),
    Path(r'E:\高中系统工程\产出物\台\学业工作台\应用\守中致通-手机版.html'),
]

CSS = '''
/* —— 卡片复习闭环 —— */
.review-panel{margin-top:14px}
.review-line{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line);flex-wrap:wrap}
.review-line:first-of-type{border-top:0}
.review-line b{flex:1;min-width:160px;font-size:14px}
.review-line small{color:var(--tx2);font-size:12px}
.review-empty{padding:12px 0;color:var(--tx2);font-size:13px;line-height:1.7}
.review-empty b{color:var(--tx);display:block;margin-bottom:2px}
.review-mark{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px}
.review-mark .state{font-size:12px;color:var(--tx2)}
'''

REVIEW_JS = r'''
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
'''

for p in files:
    s = p.read_text(encoding='utf-8')
    assert 'const REVIEW_KEY' not in s, p

    s = s.replace('/* —— 外观接入层 A1.1（冷光·夜 基底叠加，不改 M5E4 结构） —— */', CSS + '\n/* —— 外观接入层 A1.1（冷光·夜 基底叠加，不改 M5E4 结构） —— */', 1)
    s = s.replace("const QUIZ_KEY = 'xy-v2-quiz-v1';", "const QUIZ_KEY = 'xy-v2-quiz-v1';" + REVIEW_JS, 1)
    s = s.replace('quiz: loadQuiz(),', 'quiz: loadQuiz(), review: loadReview(),', 1)

    today_anchor = '    <div class="card shortcut-dock">'
    review_panel = '''    <div class="card review-panel">
      <div class="section-title"><h2>今日复习</h2><p>${Object.keys(state.review).length ? `复习中 ${Object.keys(state.review).length} 张 · 今日到期 ${reviewDue().length} 张` : '看卡后标记，自动排下次'}</p></div>
      ${reviewDue().length ? reviewDue().slice(0,5).map(x => `<div class="review-line"><span class="pill blue">${esc(x.card.subject)}</span><b>${esc(x.card.title)}</b><small>${esc(x.card.board)}</small><button class="btn ghost small" data-action="open-card-page" data-id="${esc(x.card.id)}">复习</button></div>`).join('') : `<div class="review-empty"><b>今天没有到期卡</b><span>去薄弱学科抽一张，看完点「记住了」或「没记住」，下次会自动排进来。</span><div class="actions" style="margin-top:8px">${['数学','物理','化学','语文','英语'].map(x => `<button class="btn ghost small" data-action="random-weak-card" data-subject="${x}">${x}</button>`).join('')}</div></div>`}
    </div>

'''
    assert today_anchor in s, p
    s = s.replace(today_anchor, review_panel + today_anchor, 1)

    card_anchor = '    <div class="grid g2">${cardBodyHtml(c, item, loaded)}</div>'
    review_bar = '''    <div class="review-mark">
      <span class="pill teal">复习</span>
      <button class="btn small" data-action="review-remember" data-id="${esc(c.id)}">记住了</button>
      <button class="btn ghost small" data-action="review-forget" data-id="${esc(c.id)}">没记住</button>
      <span class="state">${esc(reviewStatus(c.id))}</span>
    </div>
'''
    assert card_anchor in s, p
    s = s.replace(card_anchor, review_bar + card_anchor, 1)

    handler_anchor = "  if (action === 'add-task') { openTaskEditor(); return; }"
    review_handlers = handler_anchor + '''
  if (action === 'review-remember' || action === 'review-forget') { reviewCard(el.dataset.id, action === 'review-remember'); return; }
  if (action === 'random-weak-card') { randomWeakCard(el.dataset.subject || '数学'); return; }'''
    assert handler_anchor in s, p
    s = s.replace(handler_anchor, review_handlers, 1)

    p.write_text(s, encoding='utf-8', newline='')
    print('patched', p)
