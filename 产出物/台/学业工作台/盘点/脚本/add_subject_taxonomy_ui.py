from pathlib import Path
import re

FILES = [
    Path(r'E:\高中系统工程\产出物\台\学业工作台\应用\index.html'),
    Path(r'E:\高中系统工程\产出物\台\学业工作台\应用\守中致通-手机版.html'),
]

CSS = r'''
/* —— 学科双分类：课本目录 / 知识板块 / 本科子台 —— */
.taxonomy-switch{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}
.taxonomy-switch .btn.on{background:var(--clay);color:#fff;border-color:var(--clay)}
.taxonomy-meta{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:2px 0 10px}
.tb-books{display:grid;gap:8px}
.tb-book{border:1px solid var(--line);border-radius:12px;background:var(--panel2);overflow:hidden}
.tb-book>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;padding:10px 12px;font-weight:600}
.tb-book>summary::-webkit-details-marker{display:none}
.tb-book>summary b{font-family:var(--display);letter-spacing:.04em}
.tb-book>summary span{margin-left:auto;color:var(--tx2);font-size:12px}
.tb-chapter{border-top:1px solid var(--line);padding:8px 12px 10px}
.tb-chapter>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;color:var(--tx);font-size:13px}
.tb-chapter>summary::-webkit-details-marker{display:none}
.tb-chapter>summary span{margin-left:auto;color:var(--tx2);font-size:12px}
.tb-sections{display:flex;gap:6px;flex-wrap:wrap;padding:8px 0 0 4px}
.tb-sections button{border:1px solid var(--line);background:var(--panel);color:var(--tx2);border-radius:7px;padding:5px 8px;font-size:12px;cursor:pointer}
.tb-sections button:hover{border-color:var(--clay);color:var(--clay)}
.tb-sections button small{color:var(--tx2);margin-left:5px}
.subject-subtables{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px}
.subject-subtable-card{border:1px solid var(--line);border-radius:12px;background:var(--panel2);padding:11px 12px;text-align:left;cursor:pointer;color:inherit;font:inherit}
.subject-subtable-card:hover{border-color:var(--clay)}
.subject-subtable-card b{display:block;font-size:15px;margin-bottom:3px}
.subject-subtable-card span{color:var(--tx2);font-size:12px;line-height:1.5}
.subject-subtable-card i{color:var(--clay);font-style:normal;font-size:12px;float:right}
.subject-subtable-panel{margin-top:12px}
.subject-record{border-top:1px solid var(--line);padding:9px 0;display:flex;gap:9px;align-items:flex-start}
.subject-record:first-of-type{border-top:0}
.subject-record .type{flex:0 0 auto;font-size:11px;color:var(--tx2);border:1px solid var(--line);border-radius:5px;padding:2px 5px;margin-top:2px}
.subject-record .body{min-width:0}
.subject-record b{display:block;font-size:13px;margin-bottom:2px}
.subject-record p{margin:0;color:var(--tx2);font-size:12px;line-height:1.6;white-space:pre-wrap}
.subject-record .meta{color:var(--tx2);font-size:11px;margin-top:3px;opacity:.8}
'''

JS = r'''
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
  return ({'pending':'教材映射待建','chapter-mapped':'章级映射','source-mapped':'教材定位拆分'})[status] || '待核';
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
        <summary><b>${esc(b.title)}</b><span>${b.count || 0} 卡</span></summary>
        ${(b.chapters || []).length ? b.chapters.map(ch => `
          <details class="tb-chapter" open>
            <summary><b>${esc(ch.title)}</b><span>${ch.count || 0} 卡</span></summary>
            <div class="tb-sections">${(ch.sections || []).map(sec => `<button data-action="open-taxon-cards" data-code="${esc(code)}" data-book="${esc(b.id)}" data-ch="${esc(ch.id)}" data-sec="${esc(sec.id)}">${esc(sec.title)}<small>${sec.count || 0}</small></button>`).join('')}</div>
          </details>`).join('') : `<p class="footnote" style="padding:8px 0 0">本册目录待建；先按知识板块学。</p>`}
      </details>`).join('') : `<p class="footnote">教材册次尚未建立。</p>`}</div>
    ${unmapped.length ? `<p class="footnote" style="margin-top:10px">另有 ${unmapped.length} 张卡未归入教材目录；不伪造归属，先用板块视图。</p>` : ''}
  </div>`;
}
function subjectSubtableCards(code){
  const items = subjectSubtableItems(code);
  return `<div class="subject-subtables">${items.map(x => `<button class="subject-subtable-card" data-action="open-subject-subtable" data-code="${esc(code)}" data-id="${esc(x.id)}"><i>${x.count == null ? '待读取' : x.count + ' 条'}</i><b>${esc(x.name)}</b><span>${esc(x.desc || '')}</span></button>`).join('')}</div>`;
}
function subjectSubtableHtml(code){
  const id = state.subjectSubtable;
  if (!id) return '';
  const pack = SUBJECT_SUBTABLES[code];
  if (!pack) return `<div class="card subject-subtable-panel"><h3>正在读取本科子台</h3><p class="footnote">只加载本科数据，不把八台整包搬进来。</p></div>`;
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
'''

for p in FILES:
    s = p.read_text(encoding='utf-8')
    assert 'TAXONOMY' not in s[:s.find('function viewSubject')], p

    # CSS
    s = s.replace('/* —— 卡片复习闭环 —— */', CSS + '\n/* —— 卡片复习闭环 —— */', 1)
    # JS: insert globals/loaders after the CARD_CONTENT constants
    anchor = 'const CARD_CONTENT = {};\nconst CARD_CONTENT_LOADING = {};'
    assert anchor in s, p
    s = s.replace(anchor, anchor + JS, 1)

    # state fields
    s = s.replace("periodic: {category:'all', focus:false, q:''}, knowledgeSub: null, subjectPage: null, boardPage: null, cardPage: null, floatTool: null",
                  "periodic: {category:'all', focus:false, q:''}, knowledgeSub: null, subjectPage: null, boardPage: null, cardPage: null, floatTool: null, subjectMode: 'knowledge', subjectSubtable: ''", 1)

    # replace viewSubject
    start = s.index('function viewSubject(){')
    end = s.index('function boardPageCards(', start)
    new_view = r'''function viewSubject(){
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
      <div><div class="kicker">知识库 · 学科</div><h1>${esc(name)}</h1><div class="sub">${boards.length} 个知识板块 · ${cards} 张卡 · ${questions} 道题；本科固定两套分类：课本目录与知识板块，另有本科子台。原八台不再单列。</div></div>
      <div class="actions"><span class="pill blue">${code}</span><span class="pill teal">${boards.length} 板块</span><span class="pill amber">${questions} 题</span><button class="btn ghost small" data-nav="knowledge">← 解行相应</button></div>
    </div>
    <div class="subject-tabs">${Object.entries(SUBJECT_CODE).map(([c,n]) => `<button class="${c===code?'on':''}" data-action="open-subject" data-subject="${c}">${n}</button>`).join('')}</div>

    <div class="section-title"><h2>本科子台</h2><p>原八台按学科归口；点开只加载本科这一台</p></div>
    ${subjectSubtableCards(code)}
    ${subjectSubtableHtml(code)}

    <div class="taxonomy-switch">
      <button class="btn small ${mode==='knowledge'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="knowledge">按知识板块</button>
      <button class="btn small ${mode==='textbook'?'on':'ghost'}" data-action="taxonomy-mode" data-mode="textbook">按课本目录</button>
      <span class="footnote">${mode==='knowledge' ? '无机化学 / 有机化学、力学 / 电磁学这类分法' : '人教A版 / 人教版 / 统编版，按册—章—节'}</span>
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
'''
    s = s[:start] + new_view + s[end:]

    # replace knowledge header and remove global subtable blocks
    old_header = '<div class="sub">知识总台 + 八个子台：词汇、语法、方法、实验、模型、概念、写作、古文；总台下辖学科门类元素周期表，不单列一级入口。总台保留 43 个板块、1,901 张卡、616 条术语、970 道题与 80 件模型；每个子台直接加载自己的壳与数据。逻辑与思维是知识，不放在巧传成范。</div>'
    new_header = '<div class="sub">六科为一级；每科固定两套分类：课本目录（人教A版 / 人教版 / 统编版）与知识板块（无机/有机、力学/电磁学等）。原八台已拆入各科，不再单列；43 个知识板块、1,901 张卡、970 道题保留。</div>'
    s = s.replace(old_header, new_header, 1)
    s = s.replace('<div class="actions"><span class="pill blue">8 子台</span><span class="pill teal">1,901 卡</span><span class="pill amber">970 题</span><span class="pill violet">80 模型</span>', '<div class="actions"><span class="pill blue">6 学科</span><span class="pill teal">43 板块</span><span class="pill amber">1,901 卡</span><span class="pill violet">970 题</span>', 1)
    # remove spine + 八台 + inline subtable
    s = s.replace('    ${knowledgeSpine()}\n', '', 1)
    s = s.replace('    <div class="section-title"><h2>八台</h2><p>总台之下，每台管一类知识；进入后直接看该台壳内的视图 · 点卡上 ☆ 固定到总览</p></div>\n    <div class="subtable-grid">${SUBTABLES.map(subtableCard).join(\'\')}</div>\n    ${current ? subTableView(current) : \'\'}\n', '', 1)
    s = s.replace('<div class="section-title"><h2>学科</h2><p>一级学科 · 点进去看二级板块</p></div>', '<div class="section-title"><h2>六科</h2><p>一级学科 · 点进去看两套分类与本科子台</p></div>', 1)
    s = s.replace('<div class="section-title"><h2>总台 · 43 板块</h2><p>板块卡保留；子台负责专门知识，板块负责跨科索引 · 右上角 ☆ 固定到总览</p></div>', '<div class="section-title"><h2>全部知识板块</h2><p>43 板块保留，作为跨科索引；每科页内还有课本目录 · 右上角 ☆ 固定到总览</p></div>', 1)
    s = s.replace('<p class="footnote" style="margin:8px 0 0">知识页负责数据与知识呈现：总台板块、八台、卡、术语、题库、模型。970 道题的判分、错题本、进度回写由「练习」视图负责；词汇/语法/方法/实验/模型/概念/写作/古文八个知识子台只在解行相应出现，不再混进巧传成范。</p>', '<p class="footnote" style="margin:8px 0 0">知识页负责数据与知识呈现：六科、两套分类、卡、术语、题库。970 道题的判分、错题本、进度回写由「练习」视图负责；原八台已归口到各科，不再作为一级目录。</p>', 1)

    # handlers
    handler_anchor = "  if (action === 'open-subtable') {"
    assert handler_anchor in s, p
    new_handlers = '''  if (action === 'taxonomy-mode') { state.subjectMode = el.dataset.mode === 'textbook' ? 'textbook' : 'knowledge'; render(); return; }
  if (action === 'open-taxon-cards') { openTaxonCards(el.dataset.code, el.dataset.book, el.dataset.ch, el.dataset.sec || ''); return; }
  if (action === 'taxon-card') { closeDrawer(); openCardPage(el.dataset.id); return; }
  if (action === 'open-subject-subtable') { state.subjectSubtable = el.dataset.id || ''; loadSubjectSubtables(el.dataset.code || state.subjectPage); render(); return; }
  if (action === 'close-subject-subtable') { state.subjectSubtable = ''; render(); return; }
''' + handler_anchor
    s = s.replace(handler_anchor, new_handlers, 1)

    p.write_text(s, encoding='utf-8', newline='')
    print('patched', p)
