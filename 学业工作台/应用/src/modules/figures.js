(function (WB) {
'use strict';
const manifest = {
id: 'figures',
title: '配图库',
route: '#figures',
kind: 'view',
styleSlot: 'K1',
data: ['figures'],
version: '1.0.0'
};
const SUBJECT_ORDER = ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'];
const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };
const KIND_NAME = { structure: '结构', concept: '概念', lab: '实验', apparatus: '器材', photo: '实景' };
function esc(s) {
return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
});
}
function sectionIndex() {
const map = window.WB_MAP || { subjects: [] };
const out = {};
(map.subjects || []).forEach(function (subj) {
(subj.chapters || []).forEach(function (ch, ci) {
(ch.sections || []).forEach(function (sec, si) {
out[sec.id] = {
code: subj.code,
subject: subj.name || SUBJECT_NAME[subj.code] || subj.code,
ci: ci,
si: si,
chapter: ch.title || ch.name || '',
title: sec.title || sec.name || ''
};
});
});
});
return out;
}
function collectFigures() {
const figs = window.WB_FIGURES || {};
const secs = sectionIndex();
return Object.keys(figs).map(function (id) {
const f = figs[id] || {};
const sec = f.secId && secs[f.secId] ? secs[f.secId] : null;
return {
id: id,
file: f.file || '',
title: f.title || '',
subject: f.subject || '',
kind: f.kind || '',
shows: f.shows || '',
tags: Array.isArray(f.tags) ? f.tags : [],
secId: f.secId || '',
sec: sec,
license: f.license || '',
attribution: f.attribution || '',
source: f.source || '',
sourceUrl: f.source_url || '',
internalOnly: !!f.internalOnly
};
}).sort(function (a, b) {
const sa = SUBJECT_ORDER.indexOf(a.subject);
const sb = SUBJECT_ORDER.indexOf(b.subject);
if (sa !== sb) return (sa < 0 ? 99 : sa) - (sb < 0 ? 99 : sb);
const ca = a.sec ? a.sec.ci * 100 + a.sec.si : 9999;
const cb = b.sec ? b.sec.ci * 100 + b.sec.si : 9999;
if (ca !== cb) return ca - cb;
return String(a.title).localeCompare(String(b.title), 'zh-Hans-CN');
});
}
function matchQuery(f, q) {
if (!q) return true;
const hay = [f.title, f.shows, f.subject, SUBJECT_NAME[f.subject] || '', KIND_NAME[f.kind] || '', f.sec ? f.sec.title : '', (f.tags || []).join(' ')].join(' ').toLowerCase();
return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return hay.indexOf(w) >= 0; });
}
function cardHtml(f) {
const subj = SUBJECT_NAME[f.subject] || f.subject;
const kind = KIND_NAME[f.kind] || f.kind;
const sec = f.sec ? `<span class="pill blue">${esc(f.sec.title)}</span>` : '';
const rights = f.internalOnly ? '<span class="pill amber">仅内部学习</span>' : '';
return `<button type="button" class="fig-card" data-fig-id="${esc(f.id)}" title="点开看大图与出处">
<span class="fig-thumb"><img src="assets/figures/${esc(f.file)}" alt="${esc(f.title)}" loading="lazy" decoding="async"></span>
<span class="fig-meta"><span class="pill">${esc(subj)}</span><span class="pill teal">${esc(kind)}</span>${sec}${rights}</span>
<b>${esc(f.title)}</b>
<span class="fig-shows">${esc(f.shows || '')}</span>
</button>`;
}
function render(ctx) {
const code = (ctx && ctx.data && ctx.data.figures && ctx.data.figures.code) || '';
const all = collectFigures();
const counts = {};
all.forEach(function (f) { counts[f.subject] = (counts[f.subject] || 0) + 1; });
const subjects = SUBJECT_ORDER.filter(function (c) { return counts[c]; });
return `<section class="page fig-page">
<div class="page-head">
<div>
<div class="kicker">解行相应 · 配图库</div>
<h1>配图库</h1>
<div class="sub">按学科与章节找图：点图看大图、说明与许可，点节名回到解行相应对应节。共 <b id="figTotal">${all.length}</b> 张，覆盖 ${subjects.length} 科；卡片、实验卡和节详情里的图都来自这里。</div>
</div>
<div class="actions">
<span class="pill blue">${all.length} 张</span>
<button class="btn ghost small" type="button" data-nav="knowledge">← 解行相应</button>
</div>
</div>
<div class="fig-toolbar">
<div class="fig-filters" id="figFilters">
<button type="button" class="chip on" data-fig-filter="all">全部 ${all.length}</button>
${subjects.map(function (c) { return `<button type="button" class="chip" data-fig-filter="${c}">${esc(SUBJECT_NAME[c] || c)} ${counts[c]}</button>`; }).join('')}
</div>
<label class="fig-search"><span>搜图</span><input id="figSearch" type="search" placeholder="标题 / 说明 / 章节 / 标签" autocomplete="off"></label>
</div>
<div class="fig-grid" id="figGrid"></div>
<div class="fig-empty" id="figEmpty" hidden>没有匹配的配图；换个关键词或切到「全部」。</div>
<div class="fig-lightbox" id="figLightbox" hidden>
<div class="fig-lb-box" role="dialog" aria-modal="true" aria-label="配图预览">
<button type="button" class="fig-close" data-fig-close aria-label="关闭预览">×</button>
<div class="fig-lb-img"><img id="figLbImg" src="" alt=""></div>
<div class="fig-lb-info">
<div class="fig-meta" id="figLbMeta"></div>
<h3 id="figLbTitle"></h3>
<p id="figLbShows"></p>
<p class="footnote" id="figLbCredit"></p>
<div class="fig-lb-actions" id="figLbActions"></div>
</div>
</div>
</div>
</section>`;
}
function mount(root, ctx) {
root.dataset.wbModule = manifest.id;
root.dataset.wbSlot = manifest.styleSlot;
const all = collectFigures();
const initialCode = (ctx && ctx.data && ctx.data.figures && ctx.data.figures.code) || '';
const initialFilter = SUBJECT_ORDER.indexOf(initialCode) >= 0 ? initialCode : 'all';
let filter = initialFilter;
let q = '';
root.innerHTML = render(ctx);
const grid = root.querySelector('#figGrid');
const empty = root.querySelector('#figEmpty');
const search = root.querySelector('#figSearch');
const filters = root.querySelector('#figFilters');
const lb = root.querySelector('#figLightbox');
filters.querySelectorAll('[data-fig-filter]').forEach(function (b) { b.classList.toggle('on', (b.dataset.figFilter || 'all') === filter); });
function visible() {
return all.filter(function (f) {
if (filter !== 'all' && f.subject !== filter) return false;
return matchQuery(f, q);
});
}
function paintGrid() {
const list = visible();
grid.innerHTML = list.map(cardHtml).join('');
empty.hidden = list.length > 0;
const total = root.querySelector('#figTotal');
if (total) total.textContent = q || filter !== 'all' ? `${list.length} / ${all.length}` : String(all.length);
}
function byId(id) {
return all.find(function (f) { return f.id === id; }) || null;
}
function openLb(f) {
if (!f) return;
const img = lb.querySelector('#figLbImg');
img.src = 'assets/figures/' + f.file;
img.alt = f.title;
const subj = SUBJECT_NAME[f.subject] || f.subject;
const kind = KIND_NAME[f.kind] || f.kind;
lb.querySelector('#figLbMeta').innerHTML = `<span class="pill">${esc(subj)}</span><span class="pill teal">${esc(kind)}</span>${f.sec ? `<span class="pill blue">${esc(f.sec.title)}</span>` : ''}${f.internalOnly ? '<span class="pill amber">仅内部学习</span>' : ''}`;
lb.querySelector('#figLbTitle').textContent = f.title;
lb.querySelector('#figLbShows').textContent = f.shows || '';
const credit = [f.attribution ? '作者/署源：' + f.attribution : '', f.license ? '许可：' + f.license : '', /BY-SA/i.test(f.license || '') ? '相同方式共享（再分发须同许可）' : '', f.source ? '来源：' + f.source : '', f.internalOnly ? '仅限内部学习使用，不对外再分发' : ''].filter(Boolean).join(' · ');
lb.querySelector('#figLbCredit').textContent = credit;
const actions = [];
if (f.sec) actions.push(`<a class="btn ghost small" href="#map/${esc(f.sec.code)}/${Number(f.sec.ci) + 1}/${Number(f.sec.si) + 1}">这一节的图 →</a>`);
if (f.sourceUrl) actions.push(`<a class="btn ghost small" href="${esc(f.sourceUrl)}" target="_blank" rel="noopener">来源页 ↗</a>`);
lb.querySelector('#figLbActions').innerHTML = actions.join('');
lb.hidden = false;
root.ownerDocument.body.classList.add('fig-lb-open');
const close = lb.querySelector('[data-fig-close]');
if (close) close.focus();
}
function closeLb() {
lb.hidden = true;
root.ownerDocument.body.classList.remove('fig-lb-open');
}
root.addEventListener('click', function (ev) {
const t = ev.target.closest ? ev.target : ev.target.parentElement;
if (!t) return;
const filterBtn = t.closest('[data-fig-filter]');
if (filterBtn) {
filter = filterBtn.dataset.figFilter || 'all';
filters.querySelectorAll('[data-fig-filter]').forEach(function (b) { b.classList.toggle('on', b === filterBtn); });
paintGrid();
return;
}
if (t.closest('[data-fig-close]') || (ev.target === lb)) { closeLb(); return; }
const card = t.closest('[data-fig-id]');
if (card) openLb(byId(card.dataset.figId));
});
const onKey = function (ev) { if (ev.key === 'Escape' && !lb.hidden) closeLb(); };
root.ownerDocument.addEventListener('keydown', onKey);
if (search) search.addEventListener('input', function () { q = search.value.trim(); paintGrid(); });
paintGrid();
root.__figCleanup = function () { root.ownerDocument.removeEventListener('keydown', onKey); root.ownerDocument.body.classList.remove('fig-lb-open'); };
}
function unmount(root) {
if (!root) return;
if (typeof root.__figCleanup === 'function') root.__figCleanup();
delete root.__figCleanup;
root.innerHTML = '';
delete root.dataset.wbModule;
delete root.dataset.wbSlot;
}
WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});
