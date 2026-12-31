



(function (root) {
  'use strict';
  var list = {}, order = [];
  var M = { version: '1.0.0', list: list };
  M.add = function (id, name, desc, hit, build, anchor) {
    if (!id || typeof build !== 'function') throw new Error('LabBenchModels.add: bad model ' + id);
    if (list[id]) throw new Error('LabBenchModels.add: duplicate ' + id);
    var def = { id: id, name: name, desc: desc || '', hit: hit || [0.14, 0.16, 0.14], build: build, anchor: anchor || [0, (hit ? hit[1] : 0.16) + 0.035, 0] };
    list[id] = def; order.push(id);
    return def;
  };
  M.get = function (id) { return list[id] || null; };
  M.ids = function () { return order.slice(); };
  M.count = function () { return order.length; };
  M.it = function (mesh, pos, color, o) {
    var it = { mesh: mesh, pos: pos, color: color };
    if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) it[k] = o[k];
    return it;
  };
  M.rgb = function (c, a, b) {
    if (typeof c === 'string') return c;
    return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
  };
  root.LabBenchModels = M;
})(typeof window !== 'undefined' ? window : globalThis);
