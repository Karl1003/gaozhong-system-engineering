
(function (root) {
  'use strict';
  var list = [], byId = {}, seq = 0;
  var K = { version: '1.0.0', list: list };
  K.add = function (def) {
    if (!def || !def.id) throw new Error('LabBenchRecipes.add: missing id');
    if (byId[def.id]) throw new Error('LabBenchRecipes.add: duplicate ' + def.id);
    ['title', 'station', 'subject', 'goal', 'setup', 'steps'].forEach(function (k) { if (def[k] == null) throw new Error('LabBenchRecipes.add: ' + def.id + ' missing ' + k); });
    if (!def.note) def.note = [];
    if (!def.safety) def.safety = [];
    if (!def.actions) def.actions = function () { return []; };
    if (!def.act) def.act = function () { return null; };
    if (!def.drop) def.drop = function () { return null; };
    if (!def.readouts) def.readouts = function () { return []; };
    if (!def.result) def.result = function () { return null; };
    if (!def.record) def.record = function (S) { var r = def.result(S); return r ? { exp: r.exp || def.title, sum: r.sum || def.title } : null; };
    if (!def.tag) def.tag = function () { return ''; };
    if (!def.target) def.target = function () { return null; };
    list.push(def); byId[def.id] = def; return def;
  };
  K.get = function (id) { return byId[id] || null; };
  K.byStation = function (stationId) { return list.filter(function (t) { return t.station === stationId; }); };
  K.ids = function () { return list.map(function (t) { return t.id; }); };
  K.D = function () { return root.FullLabData || {}; };
  K.FD = function () { return root.FullLabFPData || {}; };
  K.PHY = function () { return root.FullLabPhysics || null; };
  K.reagent = function (id) {
    var rs = (((root.FullLabData || {}).subjects || {}).chem || {}).reagents || [];
    for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
    return null;
  };
  K.reagentName = function (id) { var r = K.reagent(id); return r ? r.name : id; };
  K.wasteName = function (w) { return (((root.FullLabData || {}).wasteTypes) || {})[w] || w; };
  K.RCOL = { clear: [204, 228, 236], blue: [62, 146, 222], tealBlue: [58, 142, 178], brown: [182, 128, 52], orange: [236, 150, 54], purple: [138, 74, 178], paleGreen: [160, 206, 166], yellow: [228, 200, 92], black: [40, 44, 48], white: [236, 238, 238] };
  K.liquidColor = function (rid) { var r = K.reagent(rid); return (r && K.RCOL[r.color]) ? K.RCOL[r.color].slice() : [204, 228, 236]; };
  K.chemPh = function (rid) { var p = (root.FullLabFPData || {}).chemPh || {}; return p[rid] == null ? 7 : p[rid]; };
  K.g = function () { var P = K.PHY(); return P && P.getG ? P.getG() : 9.8; };
  K.gFmt = function (g) { var P = K.PHY(); return P && P.fmtG ? P.fmtG(g) : Number(g).toFixed(2); };
  K.gTag = function () { var P = K.PHY(); return P && P.tag ? P.tag() : '教材取值'; };
  K.hc = function () { var P = K.PHY(); return P && P.getHc ? P.getHc() : 1240; };
  K.sup = function (n) { var m = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' }, s = String(n), o = ''; for (var i = 0; i < s.length; i++) o += m[s[i]] || s[i]; return o; };
  K.pow2Str = function (n) {
    var v = Math.pow(2, n), e = 0, x = v;
    if (v >= 1000) { while (x >= 10) { x /= 10; e++; } return x.toFixed(2) + '×10' + K.sup(e); }
    return String(Math.round(v));
  };
  K.mk = function (S, spec) {
    seq = Math.max(seq, S.seq || 0) + 1;
    S.seq = (S.seq || 0) + 1;
    var o = { uid: spec.uid || ('o' + S.seq), model: spec.model, label: spec.label || '', x: spec.x == null ? 0 : spec.x, z: spec.z == null ? 0 : spec.z, data: spec.data || {}, fixed: !!spec.fixed, noPick: !!spec.noPick, noTag: !!spec.noTag, hidden: !!spec.hidden };
    o.homeX = o.x; o.homeZ = o.z;
    ['tagColor', 'note', 'kindTag'].forEach(function (k) { if (spec[k] != null) o[k] = spec[k]; });
    S.objs.push(o); return o;
  };
  K.obj = function (S, uid) { for (var i = 0; i < S.objs.length; i++) if (S.objs[i].uid === uid) return S.objs[i]; return null; };
  K.byModel = function (S, model) { return S.objs.filter(function (o) { return o.model === model; }); };
  K.home = function (o) { o.x = o.homeX; o.z = o.homeZ; return o; };
  K.near = function (a, b, r) { var dx = a.x - b.x, dz = a.z - b.z; r = r == null ? 0.2 : r; return dx * dx + dz * dz <= r * r; };
  K.reactionMatch = function (ids, allowHood) {
    var rs = (((root.FullLabData || {}).subjects || {}).chem || {}).reactions || [], best = null;
    for (var i = 0; i < rs.length; i++) {
      var rec = rs[i], need = rec.need || [], ok = true;
      for (var j = 0; j < need.length; j++) if (ids.indexOf(need[j]) < 0) { ok = false; break; }
      if (!ok) continue;
      if (rec.hood && !allowHood) continue;
      if (!best || need.length > best.need.length) best = rec;
    }
    return best;
  };
  K.pourBeaker = function (S, beaker, rid, allowHood) {
    var b = beaker.data, cs = b.contents || (b.contents = []), r = K.reagent(rid), rn = r ? r.name : rid;
    if (b.locked) return { ok: false, tone: 'warn', msg: '烧杯已取走/已清洗，请先复位。' };
    if (cs.indexOf(rid) >= 0) return { ok: false, tone: 'warn', msg: rn + '已经倒过了，再加入同一种试剂不会产生新现象。' };
    var rec = K.reactionMatch(cs.concat([rid]), allowHood);
    var raw = null, rs = (((root.FullLabData || {}).subjects || {}).chem || {}).reactions || [];
    for (var i = 0; i < rs.length; i++) { var rq = rs[i].need || [], all = true; for (var j = 0; j < rq.length; j++) if (cs.concat([rid]).indexOf(rq[j]) < 0) { all = false; break; } if (all && rq.length >= 2) { raw = rs[i]; break; } }
    if (raw && raw.hood && !allowHood) {
      return { ok: false, tone: 'bad', msg: '安全拦截：' + rn + ' 与 ' + cs.map(K.reagentName).join('、') + ' 会生成有毒/刺激性气体（' + raw.name + '），必须转到通风柜内操作，本次未倒入。' };
    }
    cs.push(rid);
    var tm = K.nowSec(), prevLv = b.level || 0, prevCol = Array.isArray(b.liquidColor) ? b.liquidColor.slice() : [204, 228, 236];
    b.levelFrom = prevLv; b.levelAt = tm; b.levelDur = 0.85; b.level = Math.min(0.8, prevLv + 0.17);
    if (rec) {
      b.reaction = rec.id; b.reactionName = rec.name; b.eq = rec.eq; b.obs = rec.obs;
      b.precip = rec.precip || null; b.gas = !!rec.gas; b.bubbles = !!rec.gas; b.steam = false; b.glow = rec.color === 'red';
      b.warm = (rec.temp || 0) >= 3; b.warmAt = tm; b.warmDur = 2.6;
      var map = { clear: [198, 224, 234], blue: [92, 164, 226], white: [220, 228, 230], brown: [158, 116, 88], green: [124, 178, 144], red: [218, 62, 62], black: [70, 74, 78] };
      b.liquidFrom = prevCol; b.liquidAt = tm; b.liquidDur = rec.precip ? 1.6 : 1.3;
      b.liquidColor = (map[rec.color] || [198, 224, 234]).slice();
      if (rec.precip) { delete b.precipFrom; b.precipAt = tm; b.precipDur = 2.0; }
      if (rec.gas) { b.gasAt = tm; b.gasDur = 2.6; b.gasIntensity = (rec.temp || 0) >= 3 ? 1.5 : 1; b.gasKind = rec.toxic ? 'cl2' : 'co2'; if (rec.toxic) { b.gasColor = [196, 214, 96]; b.fume = true; b.fumeAt = tm; b.fumeDur = 4.4; } else { delete b.gasColor; delete b.fume; } }
      b.contentsReaction = cs.slice();
      K.fx(S, 3.0);
      if (S.api && S.api.memory) S.api.memory.lastReaction = { id: rec.id, name: rec.name, eq: rec.eq, at: Date.now() };
      return { ok: true, tone: 'ok', msg: '【' + rec.name + '】' + rec.obs + '  ' + rec.eq, rec: rec };
    }
    var c = K.liquidColor(rid);
    if (c[0] < 215 || c[2] < 200 || b.level < 0.2) { b.liquidFrom = prevCol; b.liquidAt = tm; b.liquidDur = 1.0; b.liquidColor = c; }
    K.fx(S, 1.8);
    return { ok: true, tone: '', msg: '已倒入' + rn + '，振荡观察：暂未观察到明显现象。', rec: null };
  };
  K.nowSec = function () { return Date.now() / 1000; };
  K.fx = function (S, dur) { if (!S) return; S.fxUntil = Math.max(S.fxUntil || 0, K.nowSec() + (dur || 2.4)); };
  K.tween = function (d, key, val, dur, delay) {
    var t = K.nowSec();
    if (!d) return val;
    d[key + 'From'] = d[key] == null ? val : d[key];
    d[key + 'At'] = t + (delay || 0);
    d[key + 'Dur'] = dur || 1.1;
    d[key] = val;
    return val;
  };
  K.tint = function (d, key, val, dur, delay) {
    var t = K.nowSec(), ck = key === 'liquid' ? 'liquidColor' : key;
    if (!d) return val;
    d[ck + 'From'] = Array.isArray(d[ck]) ? d[ck].slice() : val;
    d[key + 'At'] = t + (delay || 0);
    d[key + 'Dur'] = dur || 1.1;
    d[ck] = val;
    return val;
  };
  K.lvl = function (d, val, dur, delay) { return K.tween(d, 'level', val, dur, delay); };
  K.grow = function (d, key, dur, delay) {
    if (!d) return;
    d[key + 'At'] = K.nowSec() + (delay || 0);
    d[key + 'Dur'] = dur || 1.4;
  };
  K.clearTw = function (d, keys) {
    if (!d) return;
    (keys || ['level', 'liquid', 'precip', 'tubeColor', 'oil', 'solid', 'solution', 'lift', 'pressure']).forEach(function (k) { delete d[k + 'At']; delete d[k + 'Dur']; delete d[k + 'From']; });
  };
  K.display = function (d, val, dur) {
    if (!d) return val;
    d.displayFrom = d.display == null ? val : d.display;
    d.displayAt = K.nowSec();
    d.displayDur = dur || 0.8;
    d.display = val;
    return val;
  };
  K.stirRod = function (S, rod, beaker, dur) {
    if (!rod || !beaker) return;
    var tm = K.nowSec(), dd = dur || 1.6;
    rod.x = beaker.x - 0.084; rod.z = beaker.z;
    rod.data.stirAt = tm; rod.data.stirDur = dd;
    beaker.data.swirlAt = tm; beaker.data.swirlDur = dd;
    if (S) K.fx(S, dd + 0.35);
  };
  K.color = K.liquidColor;
  root.LabBenchRecipes = K;
})(typeof window !== 'undefined' ? window : globalThis);
