(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabDcEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var VERSION = 'dc-mna-1.0.0';
  function bad(code, message) { var e = new Error(message); e.code = code; throw e; }
  function num(m, k, d, lo, hi) {
    var v = m[k] == null ? d : m[k];
    if (typeof v !== 'number' || !isFinite(v) || v < lo || v > hi) bad('invalid_parameter', k + ' 超出范围或不是有限数');
    return v;
  }
  function linear(A, b) {
    var n = b.length, i, j, k, p, q, t;
    A = A.map(function (r, i) { return r.concat([b[i]]); });
    for (i = 0; i < n; i++) {
      p = i;
      for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      if (Math.abs(A[p][i]) < 1e-12) return null;
      t = A[i]; A[i] = A[p]; A[p] = t;
      q = A[i][i];
      for (k = i; k <= n; k++) A[i][k] /= q;
      for (j = 0; j < n; j++) {
        if (j === i) continue;
        q = A[j][i];
        for (k = i; k <= n; k++) A[j][k] -= q * A[i][k];
      }
    }
    return A.map(function (r) { return Math.abs(r[n]) < 1e-14 ? 0 : r[n]; });
  }
  function compile(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.gear) || !Array.isArray(snapshot.wires)) bad('invalid_snapshot', 'snapshot 缺 gear/wires');
    var gears = {}, ports = {}, parent = {}, wires = {}, branches = [], sources = [];
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) { a = find(a); b = find(b); if (a !== b) parent[b] = a; }
    function key(uid, port) { return uid + ':' + port; }
    function endpoint(r) {
      if (!r || typeof r.item !== 'string' || typeof r.port !== 'string') bad('invalid_wire', '导线端点格式错误');
      var k = key(r.item, r.port);
      if (!ports[k]) bad('invalid_port', '不存在的端口 ' + k);
      return k;
    }
    snapshot.gear.forEach(function (g) {
      if (!g || typeof g.uid !== 'string' || !g.uid || gears[g.uid] || !g.model || !Array.isArray(g.ports)) bad('invalid_gear', '器材 uid 重复或结构不完整');
      gears[g.uid] = g; ports[g.uid] = {};
      g.ports.forEach(function (p) {
        var k = key(g.uid, p.id);
        if (!p.id || ports[k]) bad('invalid_port', '端口重复 ' + k);
        ports[k] = p; parent[k] = k;
      });
    });
    snapshot.wires.forEach(function (w, i) {
      var a = endpoint(w.a), b = endpoint(w.b), pair = [a, b].sort().join('|');
      if (a === b || wires[pair]) bad('duplicate_wire', '导线自连或重复：' + pair);
      wires[pair] = true; union(a, b);
    });
    function port(g, id) { if (!ports[key(g.uid, id)]) bad('invalid_port', g.uid + ' 缺端口 ' + id); return key(g.uid, id); }
    function resistor(g, a, b, R, role, suffix) {
      if (!(R > 0)) bad('invalid_parameter', g.uid + ' 电阻必须为正');
      branches.push({ uid: g.uid, a: port(g, a), b: port(g, b), R: R, role: role || g.type,
        metricId: g.uid + '.' + (suffix || 'main') });
    }
    snapshot.gear.forEach(function (g) {
      var m = g.model, R, closed;
      if (g.type === 'battery') {
        var src = { uid: g.uid, a: port(g, 'pos'), b: port(g, 'neg'), E: num(m, 'U', 3, 0, 12),
          maxI: num(m, 'maxI', 3, 0.1, 20), index: -1 };
        var internalR = num(m, 'internalR', 0, 0, 10);
        if (internalR > 0) {
          var hidden = '@source:' + g.uid; parent[hidden] = hidden;
          src.idealB = hidden;
          branches.push({ uid: g.uid, a: hidden, b: src.b, R: internalR, role: 'internal', metricId: g.uid + '.internal' });
        }
        sources.push(src);
      } else if (g.type === 'resistor' || g.type === 'bulb') {
        resistor(g, 'a', 'b', num(m, 'R', 10, 0.001, 100000), g.type);
      } else if (g.type === 'ammeter') {
        R = num(m, 'range', 0.6, 0.6, 3);
        if (R !== 0.6 && R !== 3) bad('invalid_range', '电流表只支持 0.6/3 A');
        resistor(g, 'pos', 'neg', num(m, 'internalR', 0.01, 0.000001, 10), 'ammeter');
      } else if (g.type === 'voltmeter') {
        R = num(m, 'range', 3, 3, 15);
        if (R !== 3 && R !== 15) bad('invalid_range', '电压表只支持 3/15 V');
        resistor(g, 'pos', 'neg', num(m, 'internalR', 1000000, 1000, 1000000000), 'voltmeter');
      } else if (g.type === 'switch') {
        closed = m.closed === true || m.on === true || m.state === 'on';
        if (closed) resistor(g, 'a', 'b', 1e-9, 'switch');
      } else if (g.type === 'rheostat') {
        var total = num(m, 'totalR', 20, 0.01, 100000), at = num(m, 'position', 0.5, 0, 1);
        resistor(g, 'A', 'W', Math.max(1e-6, total * at), 'rheostat', 'AW');
        resistor(g, 'W', 'B', Math.max(1e-6, total * (1 - at)), 'rheostat', 'WB');
      } else if (g.type === 'lead') {
        resistor(g, 'a', 'b', 1e-9, 'lead');
      } else bad('unsupported_type', '不支持的器材类型：' + g.type);
    });
    return { gears: gears, parent: parent, find: find, branches: branches, sources: sources };
  }
  function solve(snapshot) {
    var c;
    try { c = compile(snapshot); }
    catch (e) { return { ok: false, status: 'invalid', engineVersion: VERSION, metrics: [], nodeV: {},
      diagnostics: [{ code: e.code || 'invalid_snapshot', severity: 'error', message: e.message }] }; }
    var nodes = [], index = {}, adj = {}, all = c.branches.concat(c.sources);
    Object.keys(c.parent).forEach(node);
    function node(k) {
      var r = c.find(k);
      if (index[r] == null) { index[r] = nodes.length; adj[nodes.length] = []; nodes.push(r); }
      return index[r];
    }
    all.forEach(function (b) {
      b.na = node(b.a); b.nb = node(b.idealB || b.b);
      if (b.na !== b.nb) { adj[b.na].push(b.nb); adj[b.nb].push(b.na); }
    });
    var component = {}, components = [];
    nodes.forEach(function (_, i) {
      if (component[i] != null) return;
      var id = components.length, stack = [i], list = [];
      component[i] = id;
      while (stack.length) {
        var n = stack.pop(); list.push(n);
        adj[n].forEach(function (j) { if (component[j] == null) { component[j] = id; stack.push(j); } });
      }
      components.push({ nodes: list, branches: [], sources: [] });
    });
    c.branches.forEach(function (b) { components[component[b.na]].branches.push(b); });
    c.sources.forEach(function (s) { components[component[s.na]].sources.push(s); });
    var voltage = {}, maxResidual = 0, singular = false;
    components.forEach(function (cp) {
      var local = {}, names = cp.nodes.filter(function (n) { local[n] = -1; return false; });
      cp.nodes.forEach(function (n, i) { if (i > 0) { local[n] = names.length; names.push(n); } });
      var ground = cp.nodes[0]; voltage[ground] = 0;
      var n = names.length, m = cp.sources.length, size = n + m;
      if (!size) return;
      var A = Array.from({ length: size }, function () { return Array(size).fill(0); }), z = Array(size).fill(0);
      function conduct(a, b, R) {
        var g = 1 / R, ia = local[a], ib = local[b];
        if (ia >= 0) A[ia][ia] += g;
        if (ib >= 0) A[ib][ib] += g;
        if (ia >= 0 && ib >= 0) { A[ia][ib] -= g; A[ib][ia] -= g; }
      }
      cp.branches.forEach(function (b) { conduct(b.na, b.nb, b.R); });
      cp.sources.forEach(function (s, j) {
        s.index = n + j; var ia = local[s.na], ib = local[s.nb];
        if (ia >= 0) { A[ia][s.index] += 1; A[s.index][ia] += 1; }
        if (ib >= 0) { A[ib][s.index] -= 1; A[s.index][ib] -= 1; }
        z[s.index] = s.E;
      });
      if (!m) { names.forEach(function (i) { voltage[i] = 0; }); return; }
      var x = linear(A, z);
      if (!x) { singular = true; return; }
      names.forEach(function (i) { voltage[i] = x[local[i]]; });
      cp.sources.forEach(function (s) { s.current = x[s.index]; });
      for (var r = 0; r < size; r++) {
        var sum = 0;
        for (var q = 0; q < size; q++) sum += A[r][q] * x[q];
        maxResidual = Math.max(maxResidual, Math.abs(sum - z[r]));
      }
    });
    if (singular) return { ok: false, status: 'invalid', engineVersion: VERSION, metrics: [], nodeV: {},
      diagnostics: [{ code: 'singular_or_inconsistent', severity: 'error', message: '电路含矛盾电源约束或无法求解的拓扑' }] };
    function v(k) { var i = index[c.find(k)]; return i == null ? 0 : (voltage[i] || 0); }
    var metrics = [], diagnostics = [], active = false;
    c.branches.forEach(function (b) {
      b.voltage = v(b.a) - v(b.b); b.current = b.voltage / b.R;
      if (Math.abs(b.current) > 1e-9 && b.role !== 'internal') active = true;
      if (b.role !== 'internal') {
        metrics.push({ id: b.metricId + '.current', componentUid: b.uid, quantity: 'current', value: b.current, unit: 'A', role: b.role });
        metrics.push({ id: b.metricId + '.voltage', componentUid: b.uid, quantity: 'voltage', value: b.voltage, unit: 'V', role: b.role });
      }
    });
    c.sources.forEach(function (s) {
      s.terminalU = v(s.a) - v(s.b); s.externalI = -(s.current || 0);
      if (Math.abs(s.externalI) > 1e-9) active = true;
      metrics.push({ id: s.uid + '.terminal.voltage', componentUid: s.uid, quantity: 'voltage', value: s.terminalU, unit: 'V', role: 'battery' });
      metrics.push({ id: s.uid + '.external.current', componentUid: s.uid, quantity: 'current', value: s.externalI, unit: 'A', role: 'battery' });
      if (Math.abs(s.externalI) > s.maxI) diagnostics.push({ code: 'source_short', severity: 'error', componentUid: s.uid,
        message: s.uid + ' 电流超过安全演示上限，按电源短路处理' });
    });
    snapshot.gear.forEach(function (g) {
      var mine = metrics.filter(function (x) { return x.componentUid === g.uid; });
      if (g.type === 'ammeter' || g.type === 'voltmeter') {
        var read = mine.filter(function (x) { return x.quantity === (g.type === 'ammeter' ? 'current' : 'voltage'); })[0];
        if (!read) return;
        read.range = g.model.range == null ? (g.type === 'ammeter' ? 0.6 : 3) : g.model.range;
        read.reversed = read.value < -1e-9; read.overRange = Math.abs(read.value) > read.range + 1e-9;
        if (read.reversed) diagnostics.push({ code: 'reversed_meter', severity: 'warning', componentUid: g.uid, message: g.uid + ' 正负接线柱反接' });
        if (read.overRange) diagnostics.push({ code: 'over_range', severity: 'warning', componentUid: g.uid, message: g.uid + ' 超过所选量程' });
      }
    });
    var short = diagnostics.some(function (d) { return d.code === 'source_short'; });
    if (!c.sources.length) diagnostics.push({ code: 'no_source', severity: 'error', message: '没有电源' });
    else if (!active && !short) diagnostics.push({ code: 'open_circuit', severity: 'info', message: '没有闭合工作回路' });
    var status = short || !c.sources.length ? 'invalid' : (active ? 'ok' : 'open');
    var nodeV = {};
    Object.keys(index).forEach(function (k) { nodeV[k] = voltage[index[k]] || 0; });
    return { ok: status !== 'invalid', status: status, engineVersion: VERSION, metrics: metrics,
      nodeV: nodeV, diagnostics: diagnostics, residual: maxResidual,
      observationEligible: status === 'ok', model: 'ideal-dc-steady-state' };
  }
  function metric(result, id) { return result.metrics.filter(function (m) { return m.id === id; })[0] || null; }
  return { VERSION: VERSION, solve: solve, metric: metric };
});
