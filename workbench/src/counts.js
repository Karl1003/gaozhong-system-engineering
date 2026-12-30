/* 计数单一源：所有门面数字（板块/卡片/工具/术语…）都从这里取，页面与卡片不许再写字面量。
   数据变了这里自动变；数据缺字段时回落 0 并在控制台提示，不静默造数。quiz 固定 0：自产题库已隔离。 */
window.COUNT = (function () {
  const D = (typeof DATA !== 'undefined' ? DATA : null) || window.DATA || {};
  const listLen = (x) => (Array.isArray(x) ? x.length : 0);
  const meta = (k) => {
    const v = D[k];
    return (v && typeof v.total === 'number') ? v.total : 0;
  };
  const product = (id) => ((D.manifest && D.manifest.products) || []).find((p) => p.id === id) || {};
  const counts = (id) => product(id).counts || {};
  const build = counts('build');
  const kw = counts('knowledge');
  const tb = counts('toolbox');
  const wb = counts('workbench');
  const out = {
    boards: meta('boards'),
    cards: listLen(D.cards),
    cardsTotal: kw.cardsTotal || listLen(D.cards),
    quiz: (D.quiz && (D.quiz.count || listLen(D.quiz.questions))) || 0,
    tools: meta('tools'),
    views: wb.views || 0,
    sections: meta('sections'),
    tables: meta('tables'),
    methods: listLen((D.methods || {}).methods),
    logicPanels: listLen((D.logicMethods || {}).panels),
    buildBoards: build.boards || 0,
    buildSections: build.contentSections || 0,
    buildTables: build.domTables || 0,
    buildPanes: build.panes || 0,
    terms: kw.terms || 0,
    models: kw.models || 0,
    toolUnits: tb.units || 0
  };
  const zero = Object.keys(out).filter((k) => k !== 'quiz' && !out[k]);
  if (zero.length && window.console) console.warn('[counts] 取自数据为空：', zero.join(', '));
  return out;
})();
