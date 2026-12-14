/* 本科视图归属过滤：模型等视图六科共用一份数据，渲染前按学科切片。
   own = 本科目条目；cross = 跨科条目（subject 多值或未标），单独成组置底；
   其他学科的条目整条不展示 —— 这是「化学页点到物理模型」的根因，不能靠视觉隐藏。 */
(function () {
  var SPLIT = /[\/、,，+＋]/;

  function subjectOf(item) {
    return String((item && item.subject) || '').trim();
  }

  function partsOf(item) {
    var s = subjectOf(item);
    return s ? s.split(SPLIT).map(function (t) { return t.trim(); }).filter(Boolean) : [];
  }

  function split(items, name, known) {
    var knownList = known && known.length ? known : [];
    var own = [];
    var cross = [];
    (items || []).forEach(function (item) {
      var parts = partsOf(item);
      if (parts.length === 1) {
        if (parts[0] === name) own.push(item);
        else if (knownList.indexOf(parts[0]) === -1) cross.push(item);
      } else {
        cross.push(item);
      }
    });
    return { own: own, cross: cross };
  }

  function scopeGroups(groups, name, known) {
    var out = [];
    var cross = [];
    (groups || []).forEach(function (g) {
      var r = split(g.items, name, known);
      if (!r.own.length) return;
      var title = String(g.title || '').replace(/（\s*\d+\s*个\s*）\s*$/, '');
      out.push(Object.assign({}, g, { title: title + '（' + r.own.length + ' 个）', items: r.own }));
      r.cross.forEach(function (item) { cross.push(item); });
    });
    if (cross.length) {
      out.push({
        id: 'svg-cross',
        title: '跨科 · 多学科共用（' + cross.length + '）',
        note: '学科为多值或未标，单独归此组，不混进本科目主列表。',
        items: cross
      });
    }
    return out;
  }

  window.SVFilter = { subjectOf: subjectOf, partsOf: partsOf, split: split, scopeGroups: scopeGroups };
})();