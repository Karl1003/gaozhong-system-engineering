(function () {
  'use strict';
  var VERSION = '1.0.0';
  var M = window.PhyFrictionModel;
  if (!M) return;
  var root = document.getElementById('phy-friction');
  var cv = document.getElementById('frCanvas');
  if (!root || !cv) return;
  var T = window.LabTools || {};
  var S = window.LabSci || {};
  var V = S.viewport || {};
  var O = S.okabeIto || {};
  var FONT = '"Microsoft YaHei",sans-serif';
  var MONO = 'Consolas,monospace';
  var ctx = cv.getContext('2d');
  var state = {
    m: M.DEFAULT.m, muS: M.DEFAULT.muS, muK: M.DEFAULT.muK, F: M.DEFAULT.F,
    visible: false, sweeping: false, blockX: 0, blockV: 0,
    raf: 0, lastTs: 0, trials: [], saveMsg: ''
  };
  var els = null, bound = false, reducedCache = null;
  var geom = { layout: null, box: null };
  var drag = { down: false, id: 0 };

  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function isVisible() { return !!(els && state.visible && root.style.display !== 'none'); }
  function isReduced() {
    if (reducedCache == null) {
      try { reducedCache = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      catch (e) { reducedCache = false; }
    }
    return reducedCache;
  }
  function resNow() { return M.calcState(state); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function cacheEls() {
    els = {
      root: root,
      F: $('frF'), m: $('frM'), muS: $('frMuS'), muK: $('frMuK'),
      FVal: $('frFVal'), mVal: $('frMVal'), muSVal: $('frMuSVal'), muKVal: $('frMuKVal'),
      state: $('frState'), hint: $('frHint'), formula: $('frFormula'), conclusion: $('frConclusion'),
      caption: $('frCaption'), saveMsg: $('frSaveMsg'), count: $('frCount'), rows: $('frRows'),
      run: $('frRun'), reset: $('frReset'), record: $('frRecord'), csv: $('frCsv'), save: $('frSave'),
      mF: $('frMF'), mN: $('frMN'), mFmax: $('frMFmax'), mFk: $('frMFk'), mFric: $('frMFric'),
      mA: $('frMA'), mState: $('frMState'), mSurface: $('frMSurface'),
      surfBtns: root.querySelectorAll('[data-fr-surface]')
    };
  }
  function setSlider(el, v) { if (el && document.activeElement !== el) el.value = String(v); }
  function syncSliders() {
    if (!els) return;
    setSlider(els.F, state.F.toFixed(1));
    setSlider(els.m, state.m.toFixed(1));
    setSlider(els.muS, state.muS.toFixed(2));
    setSlider(els.muK, state.muK.toFixed(2));
  }
  function syncSurfaces(res) {
    if (!els) return;
    var sid = res.surface.id;
    els.surfBtns.forEach(function (b) {
      var on = b.getAttribute('data-fr-surface') === sid;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateFlow(res) {
    if (!T.setFlow) return;
    var active = state.trials.length >= 2 ? 5 : (res.state === 'kinetic' ? 4 : (res.state === 'critical' ? 3 : (res.F > 0 ? 2 : 1)));
    T.setFlow('frFlow', active, active);
  }
  function renderTrials() {
    if (!els) return;
    els.count.textContent = state.trials.length + ' 组';
    if (!state.trials.length) {
      els.rows.innerHTML = '<tr><td colspan="6" class="note">缓慢增大拉力，在静止段、接近 f_max 与滑动段分别点击“记录一组数据”，再比较 f 随 F 的变化。</td></tr>';
      return;
    }
    els.rows.innerHTML = state.trials.map(function (t, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + t.F.toFixed(2) + '</td><td>' + esc(t.stateLabel) + '</td><td>' + t.f.toFixed(2) + '</td><td>' + t.a.toFixed(2) + '</td><td>' + esc(t.verdict) + '</td></tr>';
    }).join('');
  }
  function updateDom(res) {
    if (!els) return;
    els.FVal.textContent = res.F.toFixed(2) + ' N';
    els.mVal.textContent = res.m.toFixed(1) + ' kg';
    els.muSVal.textContent = res.muS.toFixed(2);
    els.muKVal.textContent = res.muK.toFixed(2);
    els.mF.textContent = res.F.toFixed(2) + ' N';
    els.mN.textContent = res.N.toFixed(2) + ' N';
    els.mFmax.textContent = res.fMax.toFixed(2) + ' N';
    els.mFk.textContent = res.fK.toFixed(2) + ' N';
    els.mFric.textContent = res.f.toFixed(2) + ' N';
    els.mA.textContent = res.a.toFixed(2) + ' m·s⁻²';
    els.mState.textContent = res.stateLabel;
    els.mSurface.textContent = res.surface.name;
    els.state.textContent = res.stateLabel;
    els.formula.textContent = M.formulaText(res);
    els.conclusion.textContent = M.conclusionText(res);
    els.caption.textContent = res.state === 'static'
      ? ('f = F = ' + res.F.toFixed(2) + ' N（静摩擦平衡）')
      : (res.state === 'critical'
        ? ('f = f_max = ' + res.fMax.toFixed(2) + ' N，即将滑动')
        : ('f = f_k = ' + res.fK.toFixed(2) + ' N，a = ' + res.a.toFixed(2) + ' m·s⁻²'));
    var atEnd = state.F >= M.RANGE.FMax - 1e-9;
    els.run.textContent = state.sweeping ? '⏸ 暂停扫描' : (atEnd ? '↻ 重新扫描' : '▶ 自动扫描');
    els.run.setAttribute('aria-pressed', state.sweeping ? 'true' : 'false');
    els.saveMsg.textContent = state.saveMsg;
    syncSliders();
    syncSurfaces(res);
    updateFlow(res);
  }
  function renderAll(res) {
    updateDom(res);
    renderTrials();
    draw();
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function txt(text, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(text, x, y);
  }
  function arrow(x1, y1, x2, y2, color, width) {
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var head = Math.min(9, Math.max(5, width * 2.6));
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  }
  function stateColor(res) {
    return res.state === 'kinetic' ? '#fb923c' : (res.state === 'critical' ? '#fbbf24' : '#22d3ee');
  }
  function boardColor(sid) {
    if (sid === 'wood') return '#6b4f3a';
    if (sid === 'rubber') return '#3f3f4a';
    if (sid === 'ice') return '#2f6278';
    if (sid === 'steel') return '#4b5b6b';
    return '#4b5563';
  }

  function drawStage(L, res) {
    var R = L.stage, narrow = L.narrow;
    ctx.fillStyle = '#141b23'; ctx.strokeStyle = '#263442'; ctx.lineWidth = 1;
    roundRect(R.x, R.y, R.w, R.h, 12); ctx.fill(); ctx.stroke();
    var col = stateColor(res);
    ctx.fillStyle = col; roundRect(R.x + 12, R.y + 12, 50, 20, 10); ctx.fill();
    txt(res.stateLabel, R.x + 37, R.y + 26, '700 11px ' + FONT, '#07131c', 'center');
    txt('接触面：' + res.surface.name, R.x + 12, R.y + 48, '10.5px ' + FONT, '#9fb6c9');
    if (R.w > 300) txt('μ_s ' + res.muS.toFixed(2) + ' · μ_k ' + res.muK.toFixed(2), R.x + R.w - 12, R.y + 48, '10px ' + MONO, '#9fb6c9', 'right');
    var pad = 38;
    var bw = Math.round(54 + (res.m / M.RANGE.mMax) * 24), bh = 44;
    var baseY = R.y + Math.min(R.h * 0.66, R.h - 74);
    var travel = Math.max(22, R.w * 0.48 - pad - bw);
    var bx = R.x + pad + state.blockX * travel;
    var by = baseY - bh;
    var boardX = R.x + 16, boardW = R.w - 32;
    ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(R.x + 1, baseY + 10, R.w - 2, 1);
    ctx.fillStyle = boardColor(res.surface.id);
    ctx.strokeStyle = '#8ba0b5'; ctx.lineWidth = 1;
    roundRect(boardX, baseY, boardW, 11, 3); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(230,244,255,.22)'; ctx.lineWidth = 1;
    for (var hx = boardX + 12; hx < boardX + boardW - 6; hx += 26) {
      ctx.beginPath(); ctx.moveTo(hx, baseY + 3); ctx.lineTo(hx + 7, baseY + 8); ctx.stroke();
    }
    if (res.state === 'kinetic') {
      ctx.strokeStyle = 'rgba(251,146,60,.45)'; ctx.lineWidth = 1.5;
      for (var k = 0; k < 3; k++) {
        var ly = by + 10 + k * 10;
        ctx.beginPath(); ctx.moveTo(Math.max(R.x + 6, bx - 20 - k * 5), ly); ctx.lineTo(bx - 5, ly); ctx.stroke();
      }
    }
    ctx.save();
    ctx.shadowColor = 'rgba(59,130,246,.35)'; ctx.shadowBlur = 10;
    var grd = ctx.createLinearGradient(bx, by, bx, by + bh);
    grd.addColorStop(0, '#60a5fa'); grd.addColorStop(1, '#2563eb');
    ctx.fillStyle = grd; ctx.strokeStyle = '#bfdbfe'; ctx.lineWidth = 1.5;
    roundRect(bx, by, bw, bh, 5); ctx.fill(); ctx.stroke();
    ctx.restore();
    txt(res.m.toFixed(1) + ' kg', bx + bw / 2, by + bh / 2 + 4, '700 10.5px ' + MONO, '#f8fafc', 'center');
    var cy = by + bh / 2;
    var sx = bx + bw + 10, sw = Math.min(88, Math.max(64, R.w * 0.24)), sh = 26;
    var sy = cy - sh / 2;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx + bw, cy); ctx.lineTo(sx, cy); ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
    roundRect(sx, sy, sw, sh, 6); ctx.fill(); ctx.stroke();
    var slotX = sx + 8, slotW = sw - 16, slotY = sy + sh - 8;
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(slotX, slotY, slotW, 3);
    var fracF = clamp(res.F / M.RANGE.FMax, 0, 1);
    var px = slotX + slotW * fracF;
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, sy + 4); ctx.lineTo(px, slotY + 5); ctx.stroke();
    txt(res.F.toFixed(1) + ' N', sx + sw / 2, sy + 13, '700 10px ' + MONO, '#0f172a', 'center');
    var handleX = sx + sw + 20;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sx + sw, cy); ctx.lineTo(handleX, cy); ctx.stroke();
    ctx.beginPath(); ctx.arc(handleX + 4, cy, 5, 0, Math.PI * 2); ctx.stroke();
    var arrowY = Math.max(R.y + 42, by - 22);
    var startX = bx + bw / 2;
    var lenF = 8 + 56 * fracF;
    if (res.F > 0.001) arrow(startX, arrowY, startX + lenF, arrowY, '#22d3ee', 2.2);
    else { ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(startX, arrowY, 3, 0, Math.PI * 2); ctx.fill(); }
    txt('F = ' + res.F.toFixed(2) + ' N', clamp(startX + lenF / 2, R.x + 50, R.x + R.w - 52), arrowY - 8, '700 10.5px ' + MONO, '#67e8f9', 'center');
    var fy = baseY + 31;
    var lenf = 8 + 56 * clamp(res.f / M.RANGE.FMax, 0, 1);
    if (res.f > 0.001) arrow(startX, fy, startX - lenf, fy, col, 2.2);
    else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(startX, fy, 3, 0, Math.PI * 2); ctx.fill(); }
    txt('f = ' + res.f.toFixed(2) + ' N', clamp(startX - lenf / 2, R.x + 50, R.x + R.w - 52), fy + 16, '700 10.5px ' + MONO, col, 'center');
    if (res.state === 'kinetic' && R.w <= 300) txt('滑动示意', R.x + R.w - 12, R.y + R.h - 8, '9.5px ' + FONT, '#fdba74', 'right');
  }

  function drawGraph(L, res) {
    var G = L.graph, narrow = L.narrow;
    ctx.fillStyle = '#141b23'; ctx.strokeStyle = '#263442'; ctx.lineWidth = 1;
    roundRect(G.x, G.y, G.w, G.h, 12); ctx.fill(); ctx.stroke();
    txt('f–F 图像', G.x + 12, G.y + 19, '700 12px ' + FONT, '#e6f4ff');
    if (G.w > 310) {
      txt('F=' + res.F.toFixed(1) + ' → f=' + res.f.toFixed(2) + ' N', G.x + G.w - 12, G.y + 19, '10px ' + MONO, stateColor(res), 'right');
    }
    var box = M.graphBox(G, narrow);
    geom.layout = L; geom.box = box;
    var x0 = box.x0, x1 = box.x1, y0 = box.y0, y1 = box.y1;
    var yMax = res.yMax;
    function mx(F) { return x0 + (clamp(F, 0, M.RANGE.FMax) / M.RANGE.FMax) * (x1 - x0); }
    function my(v) { return y1 - (clamp(v, 0, yMax) / yMax) * (y1 - y0); }
    var yStep = yMax <= 12 ? 3 : (yMax <= 20 ? 5 : (yMax <= 30 ? 6 : 10));
    ctx.strokeStyle = 'rgba(148,180,210,.16)'; ctx.lineWidth = 1;
    for (var tx = 0; tx <= M.RANGE.FMax; tx += 5) {
      ctx.beginPath(); ctx.moveTo(mx(tx), y0); ctx.lineTo(mx(tx), y1); ctx.stroke();
    }
    for (var ty = 0; ty <= yMax + 1e-6; ty += yStep) {
      ctx.beginPath(); ctx.moveTo(x0, my(ty)); ctx.lineTo(x1, my(ty)); ctx.stroke();
    }
    ctx.strokeStyle = '#6b8199'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    for (var tx2 = 0; tx2 <= M.RANGE.FMax; tx2 += 5) {
      ctx.beginPath(); ctx.moveTo(mx(tx2), y1); ctx.lineTo(mx(tx2), y1 + 4); ctx.stroke();
      txt(tx2 === M.RANGE.FMax ? '25 N' : String(tx2), mx(tx2), y1 + 15, '9.5px ' + MONO, '#9fb6c9', tx2 === 0 ? 'left' : (tx2 === M.RANGE.FMax ? 'right' : 'center'));
    }
    for (var ty2 = 0; ty2 <= yMax + 1e-6; ty2 += yStep) {
      ctx.beginPath(); ctx.moveTo(x0, my(ty2)); ctx.lineTo(x0 - 4, my(ty2)); ctx.stroke();
      txt(ty2.toFixed(0), x0 - 7, my(ty2) + 3, '9.5px ' + MONO, '#9fb6c9', 'right');
    }
    txt('f / N', x0 + 2, y0 - 8, '10px ' + FONT, '#9fb6c9');
    if (G.w > 280) txt('F / N', x1, y0 - 8, '10px ' + FONT, '#9fb6c9', 'right');

    var reach = res.reachable;
    var staticEnd = reach ? res.fMax : M.RANGE.FMax;
    ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(mx(0), my(0)); ctx.lineTo(mx(staticEnd), my(staticEnd)); ctx.stroke();
    if (reach) {
      ctx.save();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(mx(res.fMax), my(res.fMax)); ctx.lineTo(mx(res.fMax), my(res.fK)); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(mx(res.fMax), my(res.fK)); ctx.lineTo(mx(M.RANGE.FMax), my(res.fK)); ctx.stroke();
      ctx.save();
      ctx.strokeStyle = 'rgba(251,191,36,.45)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(x0, my(res.fMax)); ctx.lineTo(mx(res.fMax), my(res.fMax)); ctx.stroke();
      ctx.strokeStyle = 'rgba(251,146,60,.45)';
      ctx.beginPath(); ctx.moveTo(x0, my(res.fK)); ctx.lineTo(x1, my(res.fK)); ctx.stroke();
      ctx.restore();
      txt('f_max ' + res.fMax.toFixed(2), x1 - 3, my(res.fMax) - 4, '10px ' + MONO, '#fcd34d', 'right');
      txt('f_k ' + res.fK.toFixed(2), x1 - 3, my(res.fK) + 12, '10px ' + MONO, '#fdba74', 'right');
    } else {
      txt('f_max ' + res.fMax.toFixed(2) + ' N > 25 N', x1 - 3, y0 + 12, '10px ' + MONO, '#fcd34d', 'right');
    }
    for (var i = 0; i < state.trials.length; i++) {
      var tr = state.trials[i];
      if (tr.F <= M.RANGE.FMax && tr.f <= yMax) {
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f1318'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(mx(tr.F), my(tr.f), 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    var cx = mx(res.F), cy2 = my(Math.min(res.f, yMax));
    ctx.save();
    ctx.strokeStyle = 'rgba(248,250,252,.22)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(cx, cy2 + 6); ctx.lineTo(cx, y1); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = stateColor(res); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy2, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (narrow) txt('拖动图像改拉力', x0, G.y + G.h - 5, '9.5px ' + FONT, '#7c93a8', 'left');
  }

  function draw() {
    if (!isVisible()) return;
    var size;
    if (T.fitCanvas) size = T.fitCanvas(cv);
    else {
      var r = cv.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = { w: r.width, h: r.height };
    }
    if (!size || !size.w || !size.h) return;
    ctx.clearRect(0, 0, size.w, size.h);
    ctx.fillStyle = V.bg || '#0f1318';
    ctx.fillRect(0, 0, size.w, size.h);
    var L = M.layoutFor(size.w, size.h);
    var res = resNow();
    drawStage(L, res);
    drawGraph(L, res);
  }

  function stopRaf() {
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    state.lastTs = 0;
  }
  function ensureLoop() {
    if (!isVisible()) { stopRaf(); return; }
    var res = resNow();
    var need = state.sweeping || (res.sliding && !isReduced());
    if (need && !state.raf) {
      state.lastTs = 0;
      state.raf = requestAnimationFrame(tick);
    } else if (!need && state.raf) {
      stopRaf();
    }
  }
  function tick(ts) {
    state.raf = 0;
    if (!isVisible()) return;
    var dt = state.lastTs ? Math.min(0.05, (ts - state.lastTs) / 1000) : 0.016;
    state.lastTs = ts;
    if (state.sweeping) {
      if (isReduced()) state.sweeping = false;
      else {
        state.F = Math.min(M.RANGE.FMax, Math.round((state.F + M.RANGE.FMax * dt / 8) * 10) / 10);
        if (state.F >= M.RANGE.FMax) { state.F = M.RANGE.FMax; state.sweeping = false; }
      }
    }
    var res = resNow();
    if (res.sliding && !isReduced()) {
      state.blockV = Math.min(0.05 + res.a * 0.035, 0.42);
      state.blockX += state.blockV * dt;
      if (state.blockX >= 1) state.blockX = 0;
    } else {
      state.blockX = 0; state.blockV = 0;
    }
    updateDom(res);
    draw();
    var need = state.sweeping || (res.sliding && !isReduced());
    if (need) state.raf = requestAnimationFrame(tick);
    else state.lastTs = 0;
  }

  function applyChange(patch, stopSweep) {
    if (stopSweep) state.sweeping = false;
    var merged = { m: state.m, muS: state.muS, muK: state.muK, F: state.F };
    for (var k in patch) if (patch.hasOwnProperty(k)) merged[k] = patch[k];
    var n = M.normalize(merged);
    state.m = n.m; state.muS = n.muS; state.muK = n.muK; state.F = n.F;
    var res = resNow();
    if (res.state !== 'kinetic') { state.blockX = 0; state.blockV = 0; }
    state.saveMsg = '';
    updateDom(res);
    draw();
    ensureLoop();
  }
  function toggleRun() {
    state.saveMsg = '';
    if (isReduced()) {
      state.sweeping = false;
      var next = state.F >= M.RANGE.FMax - 1e-9 ? 0 : M.RANGE.FMax;
      applyChange({ F: next }, true);
      updateDom(resNow());
      return;
    }
    if (state.sweeping) {
      state.sweeping = false;
      els.run.textContent = '▶ 自动扫描';
      els.run.setAttribute('aria-pressed', 'false');
      draw();
      ensureLoop();
      return;
    }
    if (state.F >= M.RANGE.FMax - 1e-9) {
      state.F = 0; state.blockX = 0; state.blockV = 0;
    }
    state.sweeping = true;
    els.run.textContent = '⏸ 暂停扫描';
    els.run.setAttribute('aria-pressed', 'true');
    updateDom(resNow());
    ensureLoop();
  }
  function resetAll() {
    state.sweeping = false;
    state.m = M.DEFAULT.m; state.muS = M.DEFAULT.muS; state.muK = M.DEFAULT.muK; state.F = M.DEFAULT.F;
    state.blockX = 0; state.blockV = 0; state.saveMsg = '';
    stopRaf();
    renderAll(resNow());
  }
  function recordTrial() {
    if (state.trials.length >= 40) state.trials.shift();
    state.trials.push(M.trialOf(state));
    state.saveMsg = '';
    renderTrials();
    updateDom(resNow());
    draw();
  }
  function exportCsv() {
    if (!state.trials.length) {
      state.saveMsg = '先记录至少一组数据再导出 CSV。';
      updateDom(resNow());
      return;
    }
    if (T.downloadCsv) T.downloadCsv('静摩擦力随拉力变化-f-F数据.csv', M.csvOf(state.trials).split('\n'));
    state.saveMsg = '已导出 CSV：' + state.trials.length + ' 组数据。';
    updateDom(resNow());
  }
  function saveRecord() {
    if (!state.trials.length) {
      state.saveMsg = '先记录至少一组数据再保存。';
      updateDom(resNow());
      return;
    }
    var res = resNow();
    var summary = 'm=' + res.m.toFixed(1) + ' kg，μ_s=' + res.muS.toFixed(2) + '，μ_k=' + res.muK.toFixed(2) + '（' + res.surface.name + '），F=' + res.F.toFixed(2) + ' N；f_max=' + res.fMax.toFixed(2) + ' N，f_k=' + res.fK.toFixed(2) + ' N，当前' + res.stateLabel + '、f=' + res.f.toFixed(2) + ' N；记录 ' + state.trials.length + ' 组';
    var notebookOk = false, bridgeOk = false;
    if (window.LabNotebook && window.LabNotebook.add) {
      window.LabNotebook.add({ lab: '物理', experiment: '静摩擦力的大小随拉力的变化', summary: summary });
      notebookOk = true;
    }
    if (window.LabDataBridge && window.LabDataBridge.record3D) {
      window.LabDataBridge.record3D({ source: 'phy-friction', subject: 'phy', stationId: 'mech', experiment: '探究静摩擦力的大小随拉力的变化', summary: summary });
      bridgeOk = true;
    }
    state.saveMsg = (notebookOk || bridgeOk)
      ? ('已保存：记录 ' + state.trials.length + ' 组 · 记录本' + (notebookOk ? '✓' : '×') + ' · 全真数据桥' + (bridgeOk ? '✓' : '×') + '（来源「静摩擦力」· 力学实验区）。')
      : '未找到实验记录本或全真数据桥，当前无法保存。';
    updateDom(res);
  }
  function surfaceClick(btn) {
    var s = M.surfaceById(btn.getAttribute('data-fr-surface'));
    if (!s) return;
    applyChange({ muS: s.muS, muK: s.muK }, true);
  }
  function canvasPoint(e) {
    var r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }
  function setFFromPointer(e) {
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    if (p.x < L.graph.x - 4 || p.x > L.graph.x + L.graph.w + 4 || p.y < L.graph.y || p.y > L.graph.y + L.graph.h) return;
    var box = M.graphBox(L.graph, L.narrow);
    var F = M.FfromGraphX({}, p.x, box);
    applyChange({ F: F }, true);
  }
  function onDown(e) {
    var p = canvasPoint(e);
    var L = geom.layout || M.layoutFor(p.w, p.h);
    if (p.x < L.graph.x || p.x > L.graph.x + L.graph.w || p.y < L.graph.y || p.y > L.graph.y + L.graph.h) return;
    drag.down = true; drag.id = e.pointerId;
    if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { } }
    cv.classList.add('fr-dragging');
    if (e.preventDefault) e.preventDefault();
    setFFromPointer(e);
  }
  function onMove(e) {
    if (drag.down) { setFFromPointer(e); return; }
    var p = canvasPoint(e);
    var L = geom.layout;
    if (!L) return;
    var inside = p.x >= L.graph.x && p.x <= L.graph.x + L.graph.w && p.y >= L.graph.y && p.y <= L.graph.y + L.graph.h;
    cv.style.cursor = inside ? 'ew-resize' : '';
  }
  function onUp(e) {
    if (!drag.down) return;
    drag.down = false;
    cv.classList.remove('fr-dragging');
    if (cv.releasePointerCapture) { try { cv.releasePointerCapture(e.pointerId); } catch (err) { } }
  }
  function onKey(e) {
    var k = e.key, d = 0;
    if (k === 'ArrowRight' || k === 'ArrowUp') d = 0.1;
    else if (k === 'ArrowLeft' || k === 'ArrowDown') d = -0.1;
    else if (k === 'PageUp') d = 1.0;
    else if (k === 'PageDown') d = -1.0;
    else if (k === 'Home') { if (e.preventDefault) e.preventDefault(); applyChange({ F: 0 }, true); return; }
    else if (k === 'End') { if (e.preventDefault) e.preventDefault(); applyChange({ F: M.RANGE.FMax }, true); return; }
    else return;
    if (e.preventDefault) e.preventDefault();
    applyChange({ F: state.F + d }, true);
  }

  function bind() {
    if (bound) return;
    bound = true;
    cacheEls();
    els.F.addEventListener('input', function () { applyChange({ F: Number(els.F.value) }, true); });
    els.m.addEventListener('input', function () { applyChange({ m: Number(els.m.value) }, false); });
    els.muS.addEventListener('input', function () { applyChange({ muS: Number(els.muS.value) }, false); });
    els.muK.addEventListener('input', function () { applyChange({ muK: Number(els.muK.value) }, false); });
    els.surfBtns.forEach(function (b) { b.addEventListener('click', function () { surfaceClick(b); }); });
    els.run.addEventListener('click', toggleRun);
    els.reset.addEventListener('click', resetAll);
    els.record.addEventListener('click', recordTrial);
    els.csv.addEventListener('click', exportCsv);
    els.save.addEventListener('click', saveRecord);
    cv.addEventListener('keydown', onKey);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', function () { if (!drag.down) cv.style.cursor = ''; });
    window.addEventListener('resize', function () { if (isVisible()) draw(); });
    if (window.ResizeObserver) {
      try { new ResizeObserver(function () { if (isVisible()) draw(); }).observe(cv); } catch (e) { }
    }
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mq.addEventListener) mq.addEventListener('change', function () {
          reducedCache = null;
          ensureLoop();
          if (isVisible()) draw();
        });
      } catch (e) { }
    }
  }
  function onShow() {
    bind();
    state.visible = true;
    renderAll(resNow());
    ensureLoop();
  }
  function onHide() {
    state.visible = false;
    state.sweeping = false;
    drag.down = false;
    cv.classList.remove('fr-dragging');
    state.blockX = 0; state.blockV = 0;
    stopRaf();
    if (els) {
      els.run.textContent = '▶ 自动扫描';
      els.run.setAttribute('aria-pressed', 'false');
    }
  }

  window.PhyFriction = {
    VERSION: VERSION,
    onShow: onShow,
    onHide: onHide,
    draw: draw,
    toggleRun: toggleRun,
    reset: resetAll,
    record: recordTrial,
    exportCsv: exportCsv,
    save: saveRecord,
    getState: function () { return { m: state.m, muS: state.muS, muK: state.muK, F: state.F, trials: state.trials.length, visible: state.visible, sweeping: state.sweeping }; }
  };
})();
