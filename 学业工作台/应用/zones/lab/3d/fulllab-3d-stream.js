(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fulllab-3d-core.js'));
  else root.FullLab3DStream = factory(root.FullLab3DCore);
})(typeof window !== 'undefined' ? window : this, function (C) {
  'use strict';
  var VERSION = '1.0.0';
  var COLD = 0, WARMING = 1, WARM = 2, LIVE = 3;
  var DEFAULTS = {
    cell: 1.25, nearRadius: 6.8, viewRadius: 12.5, prefetchMargin: 2.4, evictMargin: 3.2,
    prefetchFovDeg: 26, evictIdleMs: 1600, budgetMs: 0.85, maxPrepPerTick: 28,
    lookAhead: 0.8, resourceBudgetKb: 0
  };
  function nowMs() { return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now(); }
  function assign(a, b) { for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k]; return a; }

  function attach(world, opts) {
    if (world.stream) return world.stream;
    if (!world || !world.items) return null;
    var cfg = assign({}, DEFAULTS); if (opts) assign(cfg, opts);
    var map = {}, resident = [], residentPick = [], detail = [], i;
    for (i = 0; i < world.items.length; i++) {
      var it = world.items[i];
      if (it.detail === true && it.dyn !== true) {
        detail.push(it);
        var cxw = Math.floor(it.pos[0] / cfg.cell), czw = Math.floor(it.pos[2] / cfg.cell), key = cxw + ',' + czw;
        if (!map[key]) map[key] = { key: key, items: [], picks: [], faces: 0, sx: 0, sy: 0, sz: 0 };
        var m = map[key]; m.items.push(it); if (it.pick) m.picks.push(it); m.faces += it.mesh.faces.length; m.sx += it.pos[0]; m.sy += it.pos[1]; m.sz += it.pos[2];
      } else {
        resident.push(it);
        if (it.pick) residentPick.push(it);
      }
    }
    var chunks = [];
    Object.keys(map).forEach(function (key) {
      var m = map[key], n = m.items.length, cx = m.sx / n, cy = m.sy / n, cz = m.sz / n, r = 0;
      m.items.forEach(function (it) { var d = Math.hypot(it.pos[0] - cx, it.pos[2] - cz); if (d > r) r = d; });
      chunks.push({ key: key, items: m.items, picks: m.picks, faces: m.faces, cx: cx, cy: cy, cz: cz, radius: r + 0.45, state: COLD, prepIdx: 0, lastDesired: 0, dist: 0, inView: false, desiredLive: false, desiredWarm: false, priority: 0 });
    });
    chunks.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    var totalFaces = 0, residentFaces = 0, detailFaces = 0, residentItems = 0;
    for (i = 0; i < world.items.length; i++) totalFaces += world.items[i].mesh.faces.length;
    for (i = 0; i < resident.length; i++) { residentItems++; residentFaces += resident[i].mesh.faces.length; }
    for (i = 0; i < chunks.length; i++) detailFaces += chunks[i].faces;
    var S = {
      version: VERSION, enabled: true, cfg: cfg, world: world, chunks: chunks, resident: resident, residentPickables: residentPick,
      active: world.items.slice(), pickables: (world.pickables || []).slice(), dirty: false, clock: 0, initialized: false,
      updates: 0,
      stats: {
        mode: 'full', chunks: chunks.length, live: 0, warm: 0, warming: 0, cold: chunks.length,
        totalItems: world.items.length, residentItems: residentItems, detailItems: detail.length,
        totalFaces: totalFaces, residentFaces: residentFaces, detailFaces: detailFaces,
        activeItems: world.items.length, activeDetail: detail.length, activeDetailFaces: detailFaces, activeFaces: totalFaces,
        prepares: 0, syncLoads: 0, promotions: 0, demotions: 0, evictions: 0, warmed: 0,
        lastPrepItems: 0, lastPrepMs: 0, prepMsTotal: 0, lastUpdateMs: 0, budgetOverruns: 0, updates: 0
      }
    };
    world.stream = S;
    S.update = function (cam, dt, overhead) { update(S, cam, dt, overhead); return S; };
    S.configure = function (partial) {
      if (!partial) return cfg;
      Object.keys(partial).forEach(function (k) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, k) && isFinite(partial[k])) cfg[k] = +partial[k]; });
      return cfg;
    };
    S.warmAll = function () { for (var j = 0; j < chunks.length; j++) forceLive(S, chunks[j]); if (S.dirty) rebuildActive(S); refreshStats(S); return S; };
    S.reset = function () {
      for (var j = 0; j < chunks.length; j++) { var ch = chunks[j]; if (ch.state === LIVE) S.dirty = true; releaseChunk(ch); }
      if (S.dirty) rebuildActive(S); refreshStats(S); return S;
    };
    S.chunkAt = function (x, z) { var cx = Math.floor(x / cfg.cell), cz = Math.floor(z / cfg.cell), key = cx + ',' + cz; for (var j = 0; j < chunks.length; j++) if (chunks[j].key === key) return chunks[j]; return null; };
    S.stats.hasBudgetLimit = cfg.budgetMs > 0;
    return S;
  }

  function prepareItem(S, ch, it) {
    var need = !it._wv || it.dyn;
    C.prepare(it);
    if (need) S.stats.prepares++;
  }
  function forceLive(S, ch) {
    if (ch.state === LIVE) return;
    var was = ch.state;
    if (was === COLD || was === WARMING) S.stats.syncLoads++;
    for (; ch.prepIdx < ch.items.length; ch.prepIdx++) prepareItem(S, ch, ch.items[ch.prepIdx]);
    ch.state = LIVE; S.dirty = true;
    if (was === WARM) S.stats.promotions++;
  }
  function releaseChunk(ch) {
    if (ch.state !== COLD) { releaseItems(ch); ch.state = COLD; ch.prepIdx = 0; }
  }
  function releaseItems(ch) {
    for (var i = 0; i < ch.items.length; i++) {
      var it = ch.items[i];
      it._wv = null; it._fn = null; it._fc = null; it._min = null; it._max = null; it._c = null; it._r = null; it._rev = null;
    }
  }
  function evictChunk(S, ch) {
    if (ch.state === COLD) return;
    if (ch.state === LIVE) S.dirty = true;
    releaseChunk(ch);
    S.stats.evictions++;
  }
  function rebuildActive(S) {
    var act = S.resident.slice(), picks = S.residentPickables.slice(), i, j, ch;
    for (i = 0; i < S.chunks.length; i++) {
      ch = S.chunks[i];
      if (ch.state !== LIVE) continue;
      for (j = 0; j < ch.items.length; j++) act.push(ch.items[j]);
      for (j = 0; j < ch.picks.length; j++) picks.push(ch.picks[j]);
    }
    S.active = act; S.pickables = picks; S.dirty = false;
  }
  function refreshStats(S) {
    var st = S.stats, live = 0, warm = 0, warming = 0, cold = 0, ad = 0, adf = 0, i, ch;
    for (i = 0; i < S.chunks.length; i++) {
      ch = S.chunks[i];
      if (ch.state === LIVE) { live++; ad += ch.items.length; adf += ch.faces; }
      else if (ch.state === WARM) warm++;
      else if (ch.state === WARMING) warming++;
      else cold++;
    }
    st.live = live; st.warm = warm; st.warming = warming; st.cold = cold;
    st.activeItems = S.active.length; st.activeDetail = ad; st.activeDetailFaces = adf;
    st.activeFaces = st.residentFaces + adf;
  }
  function viewTest(ch, B, cam, marginDeg) {
    var dx = ch.cx - B.eye[0], dy = ch.cy - B.eye[1], dz = ch.cz - B.eye[2];
    var fx = B.fwd[0], fy = B.fwd[1], fz = B.fwd[2], rx = B.right[0], ry = B.right[1], rz = B.right[2], ux = B.up[0], uy = B.up[1], uz = B.up[2];
    var zc = dx * fx + dy * fy + dz * fz;
    if (zc < -ch.radius) return false;
    var xc = dx * rx + dy * ry + dz * rz, yc = dx * ux + dy * uy + dz * uz;
    var m = marginDeg > 0 ? Math.tan(marginDeg * Math.PI / 180) : 0;
    var th = B.tanH + m, tv = Math.tan(cam.fov * Math.PI / 360) + m, zz = zc > 0.05 ? zc : 0.05;
    return Math.abs(xc) <= zz * th + ch.radius * 1.4 && Math.abs(yc) <= zz * tv + ch.radius * 1.4;
  }
  function update(S, cam, dt, overhead) {
    var t0 = nowMs(), cfg = S.cfg, st = S.stats, i, ch, chunks = S.chunks;
    dt = dt == null ? 0 : Math.max(0, Math.min(0.25, dt));
    S.clock += dt * 1000; S.updates++;
    st.mode = overhead ? 'overhead' : 'walk';
    if (overhead) {
      for (i = 0; i < chunks.length; i++) forceLive(S, chunks[i]);
      if (S.dirty) rebuildActive(S);
      refreshStats(S); st.updates = S.updates; st.lastPrepItems = 0; st.lastPrepMs = 0; st.lastUpdateMs = +(nowMs() - t0).toFixed(2);
      S.initialized = true;
      return;
    }
    var B = C.cameraBasis(cam), fx = Math.cos(cam.yaw), fz = Math.sin(cam.yaw);
    var lookX = cam.x + fx * cfg.lookAhead, lookZ = cam.z + fz * cfg.lookAhead;
    var nearR = cfg.nearRadius, warmR = nearR + cfg.prefetchMargin, viewR = cfg.viewRadius, warmViewR = viewR + cfg.prefetchMargin;
    st.promotions = 0;
    for (i = 0; i < chunks.length; i++) {
      ch = chunks[i];
      var dx = ch.cx - cam.x, dz = ch.cz - cam.z, d = Math.hypot(dx, dz);
      var inView = viewTest(ch, B, cam, 0);
      var dl = Math.hypot(ch.cx - lookX, ch.cz - lookZ);
      var live = (inView && d <= viewR) || d <= nearR;
      var warm = live || d <= warmR || (viewTest(ch, B, cam, cfg.prefetchFovDeg) && d <= warmViewR) || dl <= nearR + cfg.prefetchMargin * 0.5;
      ch.dist = d; ch.inView = inView; ch.desiredLive = live; ch.desiredWarm = warm;
      if (warm) ch.lastDesired = S.clock;
      ch.priority = (live ? 0 : 1000) + (inView ? 0 : 400) + d + (warm ? 0 : 100);
    }
    for (i = 0; i < chunks.length; i++) {
      ch = chunks[i];
      if (ch.desiredLive) {
        if (ch.state !== LIVE) forceLive(S, ch);
      } else if (ch.state === LIVE) {
        ch.state = WARM; S.dirty = true; st.demotions++;
      }
    }
    for (i = 0; i < chunks.length; i++) {
      ch = chunks[i];
      if (ch.state === COLD) continue;
      if (!ch.desiredWarm && ch.dist > warmR && (S.clock - ch.lastDesired) > cfg.evictIdleMs) evictChunk(S, ch);
    }
    var cands = [];
    for (i = 0; i < chunks.length; i++) {
      ch = chunks[i];
      if (ch.state !== LIVE && ch.state !== WARM && ch.desiredWarm) cands.push(ch);
    }
    if (cands.length) cands.sort(function (a, b) { return a.priority - b.priority; });
    var budgetStart = nowMs(), prepItems = 0, prepMs = 0, over = false;
    for (i = 0; i < cands.length && !over; i++) {
      ch = cands[i];
      if (ch.state === COLD) ch.state = WARMING;
      while (ch.prepIdx < ch.items.length) {
        prepareItem(S, ch, ch.items[ch.prepIdx]);
        ch.prepIdx++; prepItems++;
        if ((prepItems & 3) === 0) {
          prepMs = nowMs() - budgetStart;
          if (cfg.budgetMs > 0 && prepMs >= cfg.budgetMs) { over = true; break; }
        }
        if (cfg.maxPrepPerTick > 0 && prepItems >= cfg.maxPrepPerTick) { over = true; break; }
      }
      if (ch.prepIdx >= ch.items.length) { ch.state = WARM; st.warmed++; }
      else if (over) { st.budgetOverruns++; }
    }
    st.lastPrepItems = prepItems;
    st.lastPrepMs = +(nowMs() - budgetStart).toFixed(2); st.prepMsTotal = +(st.prepMsTotal + st.lastPrepMs).toFixed(2);
    if (S.dirty) rebuildActive(S);
    refreshStats(S); st.updates = S.updates; st.lastUpdateMs = +(nowMs() - t0).toFixed(2);
    S.initialized = true;
  }
  function configure(stream, partial) { return stream.configure(partial); }
  return { version: VERSION, DEFAULTS: DEFAULTS, attach: attach, configure: configure, states: { COLD: COLD, WARMING: WARMING, WARM: WARM, LIVE: LIVE } };
});
