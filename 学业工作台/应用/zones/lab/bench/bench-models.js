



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
  M.screen = function (id, fn) {
    if (!list[id]) throw new Error('LabBenchModels.screen: unknown model ' + id);
    list[id].screen = typeof fn === 'function' ? fn : function () { return fn; };
    return list[id];
  };
  M.ids = function () { return order.slice(); };
  M.count = function () { return order.length; };
  M.it = function (mesh, pos, color, o) {
    var it = { mesh: mesh, pos: pos, color: color };
    if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) it[k] = o[k];
    return it;
  };
  M.sec = function (t) { return t == null ? Date.now() / 1000 : t; };
  M.clamp01 = function (p) { return p < 0 ? 0 : (p > 1 ? 1 : p); };
  M.ease = function (p) { p = M.clamp01(p); return p * p * (3 - 2 * p); };
  M.out = function (p) { p = M.clamp01(p); return 1 - Math.pow(1 - p, 3); };
  M.prog = function (d, t, key, defDur) {
    var at = d && d[key + 'At'];
    if (at == null) return 1;
    var dur = d[key + 'Dur'] || defDur || 1;
    return M.clamp01((M.sec(t) - at) / dur);
  };
  M.ramp = function (d, t, key, defDur) {
    var to = Number(d && d[key]) || 0;
    var from = d && d[key + 'From'] != null ? Number(d[key + 'From']) : to;
    return from + (to - from) * M.ease(M.prog(d, t, key, defDur));
  };
  M.mix = function (a, b, p) {
    p = M.clamp01(p);
    return [Math.round(a[0] + (b[0] - a[0]) * p), Math.round(a[1] + (b[1] - a[1]) * p), Math.round(a[2] + (b[2] - a[2]) * p)];
  };
  M.fade = function (d, t, key, fallback, defDur) {
    var to = Array.isArray(d && d[key]) ? d[key] : (Array.isArray(d && d[key + 'Color']) ? d[key + 'Color'] : fallback);
    var from = Array.isArray(d && d[key + 'From']) ? d[key + 'From'] : (Array.isArray(d && d[key + 'ColorFrom']) ? d[key + 'ColorFrom'] : to);
    if (!Array.isArray(to)) return from;
    return M.mix(from, to, M.ease(M.prog(d, t, key, defDur || 1.2)));
  };
  M.isAnimKey = function (k, d) {
    if (!/At$/.test(k) || !(k in d)) return false;
    var base = k.slice(0, -2);
    var dur = d[base + 'Dur'];
    if (base === 'drip' || base === 'flow') return true;
    return dur != null || d[base] != null || (base + 'Until') in d;
  };
  M.rgb = function (c, a, b) {
    if (typeof c === 'string') return c;
    return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')';
  };
  root.LabBenchModels = M;
})(typeof window !== 'undefined' ? window : globalThis);
