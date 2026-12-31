(function (root) {
  'use strict';
  var C = root.LAB_CATALOG || null;
  var REL = { exact: '完整实现', variant: '变式实现', partial: '部分实现', related: '关联实验' };
  function labs() { return C && Array.isArray(C.labs) ? C.labs : []; }
  function extensions() { return C && C.bench3d && Array.isArray(C.bench3d.extensions) ? C.bench3d.extensions : []; }
  function cardsOf(recipeId) {
    var out = [];
    labs().forEach(function (x) {
      var b = x.bench3d;
      if (b && Array.isArray(b.recipeIds) && b.recipeIds.indexOf(recipeId) >= 0) {
        out.push({
          id: x.id, subject: x.s, book: x.book, ch: x.ch, title: x.title, type: x.type,
          relation: b.relation || 'related', note: b.note || ''
        });
      }
    });
    return out;
  }
  function extensionOf(recipeId) {
    var a = extensions();
    for (var i = 0; i < a.length; i++) if (a[i].recipeId === recipeId) return a[i];
    return null;
  }
  function info(recipeId) {
    var cards = cardsOf(recipeId);
    if (cards.length) {
      return { mapped: true, card: cards[0], cards: cards, relation: cards[0].relation, note: cards[0].note || '', extension: null };
    }
    var e = extensionOf(recipeId);
    if (e) return { mapped: false, card: null, cards: [], relation: '', note: e.note || '', extension: e };
    return { mapped: false, card: null, cards: [], relation: '', note: '', extension: null };
  }
  function relationLabel(r) { return REL[r] || r || ''; }
  function label(recipeId) {
    var i = info(recipeId);
    if (!i.card) return '';
    return i.card.id + ' · ' + i.card.title + ' · ' + relationLabel(i.relation);
  }
  function stats() {
    var mappedCards = 0;
    labs().forEach(function (x) { if (x.bench3d) mappedCards += 1; });
    return {
      cards: labs().length,
      mappedCards: mappedCards,
      extensions: extensions().length,
      demoDimension: C && C.channels && C.channels.demo ? C.channels.demo.dimension : '',
      bench3dDimension: C && C.channels && C.channels.bench3d ? C.channels.bench3d.dimension : ''
    };
  }
  root.LabBenchCatalog = {
    version: '1.0.0',
    source: C,
    channels: C && C.channels ? C.channels : null,
    cardsOf: cardsOf,
    info: info,
    label: label,
    relationLabel: relationLabel,
    stats: stats
  };
})(typeof window !== 'undefined' ? window : globalThis);
