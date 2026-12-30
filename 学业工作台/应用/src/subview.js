const SUBVIEW_DEFS = {
  exam: { name: '考试', kind: 'data', file: 'exam', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '答题格式、考点辨析、知识表与语文必背篇目清单；资料查阅，不进入今日推进。' },
  concept: { name: '概念', kind: 'concept', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '概念卡已并入板块与卡片体系：按知识板块或课本目录直达，不再单设一台。' },
  method: { name: '方法', kind: 'data', file: 'method', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '方法卡按学科归口，只保留可迁移动作与失效条件。' },
  model: { name: '模型', kind: 'rows', file: 'model', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '可视化模型按 A/B/C 三线归档；A 线离线可看，B/C 线为外部交互页；跨科模型单独成组。' },
  vocab: { name: '词汇', kind: 'data', file: 'vocab', scope: ['YY'], note: '高频词义项优先，底表全量可查。' },
  grammar: { name: '语法', kind: 'data', file: 'grammar', scope: ['YY'], note: '高考填空逐空、考点复现、结构锚点与语料计量同页可查。' },
  guwen: { name: '古文', kind: 'data', file: 'guwen', scope: ['YW'], note: '十八虚词、翻译规律、意象、词类活用与默写自查。' },
  writing: { name: '写作', kind: 'data', file: 'writing', scope: ['YW'], note: '写作逻辑六工序、七方法、素材、论证骨架与自查。' },
  experiment: { name: '实验', kind: 'data', file: 'experiment', scope: ['WL', 'HX', 'SW'], note: '标准用语、误差规则、必做实验目录与安全口径。' },
  textbook: { name: '教材', kind: 'data', file: 'textbook', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '必修一/必修上原文按节切分，页标 [p.N] 对应 PDF 页码。' },
  map: { name: '导图', kind: 'data', file: 'map', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '必修一逐节导图：要点链、上游、下游与易错点；节数与人教版目录对齐。' },
  teach: { name: '目的', kind: 'data', file: 'teach', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '必修一每节只留一句目的句：这一节为什么要学。不做讲义、不给步骤与例题，讲解交给外部名师微课。' },
  deepen: { name: '深化', kind: 'data', file: 'deepen', scope: ['YW', 'SX', 'YY', 'WL', 'HX', 'SW'], note: '必修一深化：实验、公式链、实词、词汇与易错要点，逐条给要点与出处。' }
};
const SUBVIEW_BY_SUBJECT = {
  YW: ['concept', 'exam', 'guwen', 'writing', 'map', 'teach', 'deepen', 'model', 'textbook'],
  SX: ['concept', 'exam', 'method', 'map', 'teach', 'deepen', 'model', 'textbook'],
  YY: ['concept', 'exam', 'vocab', 'grammar', 'map', 'teach', 'deepen', 'model', 'textbook'],
  WL: ['concept', 'exam', 'method', 'experiment', 'map', 'teach', 'deepen', 'model', 'textbook'],
  HX: ['concept', 'exam', 'method', 'experiment', 'map', 'teach', 'deepen', 'model', 'textbook'],
  SW: ['concept', 'exam', 'method', 'experiment', 'map', 'teach', 'deepen', 'model', 'textbook']
};
const SUBVIEW_DATA = {};
const SUBVIEW_LOADING = {};
const SUBVIEW_MISSING = {};
const SV_LIMIT = {};
const SV_QUERY = {};

function subviewIds(code) {
  return SUBVIEW_BY_SUBJECT[code] || ['concept'];
}
function subviewFile(id, code) {
  if (id === 'textbook' || id === 'map' || id === 'teach' || id === 'deepen' || id === 'exam') return id + '-' + code;
  return (SUBVIEW_DEFS[id] || {}).file;
}
function loadSubview(id) {
  if (SUBVIEW_DATA[id] || SUBVIEW_LOADING[id]) return;
  SUBVIEW_LOADING[id] = true;
  const s = document.createElement('script');
  s.src = 'data/subview/' + encodeURIComponent(id) + '.js';
  s.onload = () => {
    SUBVIEW_DATA[id] = (window.__SUBVIEW__ && window.__SUBVIEW__[id]) || null;
    SUBVIEW_LOADING[id] = false;
    if (state.view === 'subview') render();
  };
  s.onerror = () => {
    SUBVIEW_DATA[id] = null;
    SUBVIEW_MISSING[id] = true;
    SUBVIEW_LOADING[id] = false;
    if (state.view === 'subview') render();
  };
  document.head.appendChild(s);
}
const SV_SCOPED = {};
function svDataFor(code, id, file) {
  const raw = file ? SUBVIEW_DATA[file] : null;
  if (!raw || id !== 'model' || !window.SVFilter) return raw;
  const key = code + ':' + id;
  if (SV_SCOPED[key] && SV_SCOPED[key].src === raw) return SV_SCOPED[key].data;
  const name = SUBJECT_CODE[code] || '';
  const known = Object.values(SUBJECT_CODE);
  const groups = SVFilter.scopeGroups(raw.groups, name, known);
  const own = groups.reduce((n, g) => n + (g.id === 'svg-cross' ? 0 : g.items.length), 0);
  const cross = (groups.find((g) => g.id === 'svg-cross') || { items: [] }).items.length;
  const data = Object.assign({}, raw, { groups, stats: [['本科目', own], ['跨科', cross]] });
  SV_SCOPED[key] = { src: raw, data };
  return data;
}
function openSubjectView(code, id) {
  const list = subviewIds(code);
  state.subjectPage = code;
  state.subject = SUBJECT_CODE[code] || state.subject;
  state.subView = list.includes(id) ? id : list[0];
  state.view = 'subview';
  location.hash = '#/subject/' + code + '/' + state.subView;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function svRows(g, q, limit) {
  const cols = g.cols || [];
  const all = g.rows || [];
  const key = String(q || '').trim().toLowerCase();
  const hit = key ? all.filter((r) => r.join(' ').toLowerCase().includes(key)) : all;
  const shown = hit.slice(0, limit);
  return { cols, hit: hit.length, total: all.length, shown };
}
function svCell(s) {
  return String(s == null ? '' : s).replace(/（(?:YW|SX|YY|WL|HX|SW|QJ|LG)-[A-Z0-9]+(?:-[A-Z0-9]+)*）/g, '');
}
function svRowHtml(cols, r) {
  const text = r.join(' ').toLowerCase();
  return `<tr data-sv-row data-text="${esc(text)}">${cols.map((c, i) => `<td>${esc(svCell(r[i]))}</td>`).join('')}</tr>`;
}
function svBodyHtml(g, q, limit) {
  if (Array.isArray(g.rows)) {
    const { cols, shown } = svRows(g, q, limit);
    if (!shown.length) return '<tr><td class="sv-empty">没有匹配条目</td></tr>';
    return shown.map((r) => svRowHtml(cols, r)).join('');
  }
  const items = g.items || [];
  const key = String(q || '').trim().toLowerCase();
  const hit = key ? items.filter((x) => [x.title, x.text, x.ans, x.meta].join(' ').toLowerCase().includes(key)) : items;
  const shown = hit.slice(0, limit);
  if (!shown.length) return '<div class="sv-empty">没有匹配条目</div>';
  return shown.map((x) => svItemHtml(x)).join('');
}
function svLessonHtml(L) {
  const steps = (L.steps || []).map((s) => `<li>${esc(s)}</li>`).join('');
  const pit = (L.pit || []).map((p) => `<li>${esc(p)}</li>`).join('');
  return `<div class="sv-lesson">
    ${L.why ? `<div class="sv-lblock"><span class="sv-tag">为什么学</span><p>${esc(L.why)}</p></div>` : ''}
    ${L.judge ? `<div class="sv-lblock"><span class="sv-tag">学会的判据</span><p>${esc(L.judge)}</p></div>` : ''}
    ${steps ? `<div class="sv-lblock"><span class="sv-tag">讲解步骤</span><ol class="sv-steps">${steps}</ol></div>` : ''}
    ${L.demo ? `<div class="sv-lblock"><span class="sv-tag">例题</span><p>${esc(L.demo.q)}</p><details><summary>看解答</summary><p class="sv-ans">${esc(L.demo.a)}</p></details></div>` : ''}
    ${pit ? `<div class="sv-lblock"><span class="sv-tag warn">易错</span><ul class="sv-pit">${pit}</ul></div>` : ''}
  </div>`;
}
function svEmph(s) {
  return esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
/* 本科视图长文本排版：>140 字的说明不能整段平铺——
   · 带 ① ② ③ 的用编号列表；· 带 **标签**： 的分条用要点列表；· 其余按 。； 断句成分条 */
function svRichText(text) {
  const s = String(text || '').trim();
  if (s.length <= 90) return `<p>${svEmph(s)}</p>`;
  /* 英语导图：'"Listening and Speaking" → 话题：… / 地点：… / 活动：…' 按标签拆成要点，不再挤成 300 字一段 */
  if (s.includes('→') && /(?:话题|地点|活动|功能|语音|产出|语篇|结构|情绪|词汇|语法|句型|成分|事件|时态|读法)：/.test(s)) {
    const cleaned = s.replace(/^.*?→\s*/, '');
    const parts = cleaned.split(/(?=(?:话题|地点|活动|功能|语音|产出|语篇|结构|情绪|词汇|语法|句型|成分|事件|时态|读法)：)/).map((t) => t.replace(/[\/\s]+$/, '').trim()).filter(Boolean);
    if (parts.length >= 2) {
      return `<ul class="sv-bullets sv-bullets-label">${parts.map((t) => `<li>${svEmph(t)}</li>`).join('')}</ul>`;
    }
  }
  let parts = s.split(/(?=[①-⑳])/).map((t) => t.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return `<ol class="sv-bullets">${parts.map((t) => `<li>${svEmph(t.replace(/^[①-⑳]\s*/, ''))}</li>`).join('')}</ol>`;
  }
  if (/\*\*[^*]+\*\*：/.test(s)) {
    parts = s.split(/(?=\*\*[^*]+\*\*：)/).map((t) => t.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return `<ul class="sv-bullets sv-bullets-label">${parts.map((t) => `<li>${svEmph(t)}</li>`).join('')}</ul>`;
    }
  }
  if (s.length > 110) {
    parts = s.split(/(?<=。)|(?<=；)/).map((t) => t.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return `<ul class="sv-bullets">${parts.map((t) => `<li>${svEmph(t)}</li>`).join('')}</ul>`;
    }
  }
  return `<p>${svEmph(s)}</p>`;
}
function svBlocksHtml(blocks) {
  if (!Array.isArray(blocks) || !blocks.length) return '';
  return `<div class="sv-blocks">${blocks.filter((b) => b && b.text).map((b) => `<div class="sv-lblock"><span class="sv-tag">${esc(b.tag || '')}</span>${svRichText(b.text)}</div>`).join('')}</div>`;
}
/* 教材原文（OCR 未改、整节几千字）：默认折叠，只有点开才渲染分页原文，避免正文墙直接糊屏 */
function svTextbookHtml(text) {
  const raw = String(text || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const parts = raw.split(/(?=\[p\.\d+\])/).map((t) => t.trim()).filter(Boolean);
  const pages = parts.map((seg) => {
    const m = seg.match(/^\[p\.(\d+)\]\s*([\s\S]*)$/);
    return m ? { n: m[1], body: m[2] } : null;
  }).filter(Boolean);
  if (!pages.length) return `<p>${esc(raw)}</p>`;
  const chars = raw.replace(/\[p\.\d+\]/g, '').replace(/\s+/g, '').length;
  return `<details class="sv-tb"><summary>展开教材原文 · ${pages.length} 页 · 约 ${chars} 字</summary>
    <div class="sv-tb-pages">${pages.map((p) => `<div class="sv-tb-page"><span class="sv-tb-pn">p.${esc(p.n)}</span><div class="sv-tb-txt">${esc(p.body).replace(/\n/g, '<br>')}</div></div>`).join('')}</div>
  </details>`;
}
function svItemHtml(x) {
  const isModel = !!(x.svg || x.url);
  const figIds = Array.isArray(x.figure) ? x.figure : (x.figure ? [x.figure] : []);
  const figHtml = figIds.map((id) => {
    const fig = (window.WB_FIGURES || {})[id];
    if (!fig) return '';
    return `<figure class="wb-figure" data-fig-slot data-fig-id="${esc(id)}">
      <img data-fig-img src="assets/figures/${esc(fig.file)}" alt="${esc(x.title)}" loading="lazy" decoding="async">
      <figcaption><b>${esc(fig.title)}</b>${fig.shows ? `<span>${esc(fig.shows)}</span>` : ''}<span class="footnote">${esc(fig.attribution)}（${esc(fig.license)}）</span></figcaption>
    </figure>`;
  }).join('');
  const svg = x.svg ? `<img class="sv-model-svg" src="zones/model-svg/${encodeURIComponent(String(x.svg).split('/').pop())}" alt="${esc(x.title)}" loading="lazy">` : '';
  const link = x.url ? `<a class="btn ghost small" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">外部交互页</a>` : '';
  const blockText = Array.isArray(x.blocks) ? x.blocks.map((b) => [b.tag, b.text].join(' ')).join(' ') : '';
  return `<div class="sv-item" data-sv-row data-text="${esc([x.title, x.text, x.ans, x.meta, blockText, x.lesson ? JSON.stringify(x.lesson) : ''].join(' ').toLowerCase())}">
    ${svg}
    ${figHtml ? `<details class="sv-figs"><summary>配图 · ${figIds.length} 张（按需展开）</summary>${figHtml}</details>` : ''}
    <div class="sv-item-body">
      <b>${esc(x.title)}</b>
      ${x.text ? (x.kind === 'textbook' ? svTextbookHtml(x.text) : svRichText(x.text)) : ''}
      ${x.blocks ? svBlocksHtml(x.blocks) : ''}
      ${x.lesson ? svLessonHtml(x.lesson) : ''}
      ${x.ans ? (String(x.ans).length > 90 ? `<div class="sv-ans sv-ans-rich">${svRichText(x.ans)}</div>` : `<p class="sv-ans">${svEmph(x.ans)}</p>`) : ''}
      ${x.inter ? `<p class="sv-inter">交互：${esc(x.inter)}</p>` : ''}
      ${x.meta ? `<div class="meta">${esc(x.meta)}</div>` : ''}
      ${link}
    </div>
  </div>`;
}
function svMoreHtml(groupId, total, limit, shown, q) {
  if (q) return `<span class="footnote">${shown} 命中 / 共 ${total} 条；清空筛选看全部</span>`;
  if (total > limit) return `<button class="btn ghost small" data-action="sv-more" data-group="${esc(groupId)}">再显示 120 条</button><span class="footnote">已显示 ${shown} / ${total}</span>`;
  return `<span class="footnote">共 ${total} 条</span>`;
}
function svGroupHtml(g) {
  const limit = SV_LIMIT[g.id] || 60;
  const q = SV_QUERY[g.id] || '';
  const total = Array.isArray(g.rows) ? g.rows.length : (g.items || []).length;
  const body = svBodyHtml(g, q, limit);
  const isTable = Array.isArray(g.rows);
  const shown = Math.min(limit, total);
  const more = svMoreHtml(g.id, total, limit, shown, q);
  return `<details class="sv-group" ${g.collapsed ? '' : 'open'} data-sv-group="${esc(g.id)}" data-sv-title="${esc(g.title)}" data-sv-total="${total}">
    <summary><b>${esc(g.title)}</b><em>${esc(g.note || '')}</em><span class="fold-hint" aria-hidden="true"></span></summary>
    <div class="sv-filter"><input data-sv-search="${esc(g.id)}" placeholder="在本组内筛关键词" value="${esc(q)}" autocomplete="off"></div>
    <div class="sv-body" data-sv-body="${esc(g.id)}">
      ${isTable ? `<div class="sv-scroll"><table class="sv-table"><thead><tr>${(g.cols || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>` : `<div class="sv-list">${body}</div>`}
    </div>
    <div class="sv-more">${more}</div>
  </details>`;
}
function svConceptHtml(code) {
  const name = SUBJECT_CODE[code] || '';
  const boards = subjectBoards(code).length;
  const cards = subjectBoards(code).reduce((n, b) => n + (b.count || 0), 0);
  return `<div class="card">
    <div class="section-title"><h2>概念卡已并入板块与卡片</h2><p>${esc(name)} ${boards} 个板块 · ${cards} 张卡；不再单设概念台。</p></div>
    <p class="footnote">概念卡的字段（定义、内涵外延、判定、关系、反例）在卡片页与板块页里逐张看；按课本目录或知识板块两种方式都能进。</p>
    <div class="actions"><button class="btn small" data-action="taxonomy-mode" data-mode="knowledge">按知识板块</button><button class="btn ghost small" data-action="taxonomy-mode" data-mode="textbook">按课本目录</button><button class="btn ghost small" data-nav="knowledge">回解行相应</button></div>
  </div>`;
}
function viewSubView() {
  const code = state.subjectPage || 'SX';
  const name = SUBJECT_CODE[code] || '数学';
  const ids = subviewIds(code);
  const id = ids.includes(state.subView) ? state.subView : ids[0];
  const def = SUBVIEW_DEFS[id] || SUBVIEW_DEFS.concept;
  const file = subviewFile(id, code);
  if (file) loadSubview(file);
  const data = svDataFor(code, id, file);
  const tabs = ids.map((x) => `<button class="${x === id ? 'on' : ''}" data-action="open-subview" data-code="${code}" data-view="${x}">${esc((SUBVIEW_DEFS[x] || {}).name || x)}</button>`).join('');
  const pills = data && Array.isArray(data.stats) && data.stats.length
    ? data.stats.slice(0, 5).map((s, i) => `<span class="pill ${['teal', 'blue', 'amber', 'violet', ''][i % 5]}">${esc(s[0])} ${esc(s[1])}</span>`).join('')
    : '';
  let body = '';
  if (def.kind === 'concept') body = svConceptHtml(code);
  else if (!data && file && SUBVIEW_MISSING[file]) body = `<div class="card"><h3>本视图暂无条目</h3><p class="footnote">${esc(name)}的${esc(def.name)}数据还没回填；不伪造内容，等料并库后自动出现。</p></div>`;
  else if (!data) body = `<div class="card"><h3>正在读取${esc(def.name)}视图</h3><p class="footnote">只加载本视图数据，不搬整包；读完自动出现。</p></div>`;
  else body = (data.groups || []).map(svGroupHtml).join('') || `<div class="card"><h3>本视图暂无条目</h3><p class="footnote">数据源为空或尚未回填；不伪造内容。</p></div>`;
  return `<section class="page" data-sv-view="${esc(id)}">
    <nav class="own-crumb" aria-label="归属链" data-sv-crumb data-i01-crumb>
      <button class="own-step" data-nav="knowledge">解行相应</button><span class="own-sep">›</span>
      <button class="own-step" data-action="open-subject" data-subject="${code}">${esc(name)}</button><span class="own-sep">›</span>
      <button class="own-step" data-action="open-subject" data-subject="${code}">目录首页</button><span class="own-sep">›</span>
      <span class="own-here">${esc(def.name)}</span>${data && data.groups ? `<span class="own-sep">›</span>
      <button class="own-step" data-sv-crumb-group data-code="${code}" data-view="${id}">分组 · ${data.groups.length} 个</button>` : ''}
    </nav>
    <div class="page-head">
      <div><div class="kicker">解行相应 · ${esc(name)} · 本科视图</div><h1>${esc(def.name)}</h1><div class="sub">${esc((data && data.note) || def.note || '')}</div></div>
      <div class="actions">${pills}<button class="btn ghost small" data-action="open-subject" data-subject="${code}">← ${esc(name)}</button></div>
    </div>
    <div class="subject-tabs sv-tabs">${tabs}</div>
    <div class="reading" data-reading="sv:${esc(code)}:${esc(id)}">${body}</div>
  </section>`;
}
function svRefresh(groupId) {
  const code = state.subjectPage || 'SX';
  const file = subviewFile(state.subView, code);
  const data = svDataFor(code, state.subView, file);
  if (!data) return;
  const g = (data.groups || []).find((x) => x.id === groupId);
  const host = document.querySelector(`[data-sv-body="${groupId}"]`);
  if (!g || !host) return;
  const limit = SV_LIMIT[groupId] || 60;
  host.innerHTML = Array.isArray(g.rows)
    ? `<div class="sv-scroll"><table class="sv-table"><thead><tr>${(g.cols || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${svBodyHtml(g, SV_QUERY[groupId] || '', limit)}</tbody></table></div>`
    : `<div class="sv-list">${svBodyHtml(g, SV_QUERY[groupId] || '', limit)}</div>`;
  const total = Array.isArray(g.rows) ? g.rows.length : (g.items || []).length;
  const more = host.parentElement && host.parentElement.querySelector('.sv-more');
  if (more) {
    const shown = host.querySelectorAll('[data-sv-row]').length;
    more.innerHTML = svMoreHtml(groupId, total, limit, shown, SV_QUERY[groupId] || '');
  }
}
function svSearch(groupId, value) {
  SV_QUERY[groupId] = value;
  SV_LIMIT[groupId] = 60;
  svRefresh(groupId);
}
function svMore(groupId) {
  SV_LIMIT[groupId] = (SV_LIMIT[groupId] || 60) + 120;
  svRefresh(groupId);
}
document.addEventListener('input', (e) => {
  const gid = e.target && e.target.getAttribute && e.target.getAttribute('data-sv-search');
  if (gid) svSearch(gid, e.target.value);
});

const SV_FOCUS = {};
function svViewKey() { return (state.subjectPage || 'SX') + ':' + (state.subView || ''); }
document.addEventListener('click', (e) => {
  const sum = e.target && e.target.closest && e.target.closest('details[data-sv-group] > summary');
  if (!sum) return;
  const box = sum.parentElement;
  SV_FOCUS[svViewKey()] = { id: box.getAttribute('data-sv-group'), title: box.getAttribute('data-sv-title') || '' };
  const crumb = document.querySelector('[data-sv-crumb-group]');
  if (crumb) crumb.textContent = '分组 · ' + (SV_FOCUS[svViewKey()].title || '本组');
});
document.addEventListener('click', (e) => {
  const btn = e.target && e.target.closest && e.target.closest('[data-sv-crumb-group]');
  if (!btn) return;
  const f = SV_FOCUS[svViewKey()];
  const host = (f && document.querySelector('[data-sv-group="' + f.id + '"]')) || document.querySelector('[data-sv-group]');
  if (!host) return;
  if (!host.open) host.open = true;
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
