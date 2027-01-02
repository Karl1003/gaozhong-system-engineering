(function () {
  'use strict';
  var VERSION = '1.0.0';
  var M = window.PhyNewton3Model;
  if (!M) return;
  var root = document.getElementById('phy-newton3');
  var cv = document.getElementById('n3Canvas');
  if (!root || !cv) return;
  var T = window.LabTools || {};
  var S = window.LabSci || {};
  var V = S.viewport || {};
  var FONT = '"Microsoft YaHei",sans-serif';
  var MONO = 'Consolas,monospace';
  var ctx = cv.getContext('2d');
  var COLOR_A = '#22d3ee';
  var COLOR_B = '#f472b6';
  var state = {
    F: M.DEFAULT.F, mode: M.DEFAULT.mode, phase: 0.5, motionOffset: 0, sweepRaw: M.DEFAULT.F,
    visible: false, sweeping: false, raf: 0, lastTs: 0, trials: [], saveMsg: ''
  };
  var els = null, bound = false, reducedCache = null;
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
  function resNow() { return M.calcState({ F: state.F, mode: state.mode }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function cacheEls() {
    els = {
      root: root,
      F: $('n3F'), FVal: $('n3FVal'), state: $('n3State'), hint: $('n3Hint'),
      formula: $('n3Formula'), conclusion: $('n3Conclusion'), caption: $('n3Caption'),
      saveMsg: $('n3SaveMsg'), count: $('n3Count'), rows: $('n3Rows'),
      run: $('n3Run'), reset: $('n3Reset'), record: $('n3Record'), csv: $('n3Csv'), save: $('n3Save'),
      mF: $('n3MF'), mAreading: $('n3MAreading'), mBreading: $('n3MBreading'), mDiff: $('n3MDiff'),
      mA: $('n3MA'), mState: $('n3MState'), mDir: $('n3MDir'), mModel: $('n3MModel'),
      stateBtns: root.querySelectorAll('[data-n3-state]')
    };
  }
  function setSlider(el, v) { if (el && document.activeElement !== el) el.value = String(v); }
  function syncSliders() {
    if (els) setSlider(els.F, state.F.toFixed(1));
  }
  function syncStateBtns(res) {
    if (!els) return;
    els.stateBtns.forEach(function (b) {
      var on = b.getAttribute('data-n3-state') === res.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateFlow(res) {
    if (!T.setFlow) return;
    var n = state.trials.length;
    var active = n >= 2 ? 5 : (n === 1 ? 4 : (res.mode !== 'static' ? 3 : (Math.abs(res.F - M.DEFAULT.F) > 1e-9 ? 2 : 1)));
    T.setFlow('n3Flow', active, active);
  }
  function renderTrials() {
    if (!els) return;
    els.count.textContent = state.trials.length + ' 组';
    if (!state.trials.length) {
      els.rows.innerHTML = '<tr><td colspan="7" class="note">切换静止、匀速、加速三种状态，分别点击“记录一组数据”，比较 A、B 两测力计示数与差值。</td></tr>';
      return;
    }
    els.rows.innerHTML = state.trials.map(function (t, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(t.stateLabel) + '</td><td>' + t.a.toFixed(2) + '</td><td>' + t.readingA.toFixed(2) + '</td><td>' + t.readingB.toFixed(2) + '</td><td>' + t.diff.toFixed(2) + '</td><td>' + esc(t.verdict) + '</td></tr>';
    }).join('');
  }
  function updateDom(res) {
    if (!els) return;
    els.FVal.textContent = res.F.toFixed(2) + ' N';
    els.mF.textContent = res.F.toFixed(2) + ' N';
    els.mAreading.textContent = res.readingA.toFixed(2) + ' N';
    els.mBreading.textContent = res.readingB.toFixed(2) + ' N';
    els.mDiff.textContent = res.diff.toFixed(2) + ' N';
    els.mA.textContent = res.a.toFixed(2) + ' m·s⁻²';
    els.mState.textContent = res.stateLabel;
    els.mDir.textContent = res.zero ? '无拉力（F = 0）' : 'A 拉 B 向左 · B 拉 A 向右';
    els.mModel.textContent = '轻质测力计';
    els.state.textContent = res.stateLabel;
    els.formula.textContent = M.formulaText(res);
    els.conclusion.textContent = M.conclusionText(res);
    els.caption.textContent = res.zero
      ? 'F = 0 N：两示数同时为 0 N，同时产生、同时消失'
      : (res.stateLabel + '：F_A = F_B = ' + res.F.toFixed(2) + ' N，差值 0.00 N');
    var atEnd = state.F >= M.RANGE.FMax - 1e-9;
    els.run.textContent = state.sweeping ? '⏸ 暂停扫描' : (atEnd ? '↻ 重新扫描' : '▶ 自动扫描');
    els.run.setAttribute('aria-pressed', state.sweeping ? 'true' : 'false');
    els.saveMsg.textContent = state.saveMsg;
    syncSliders();
    syncStateBtns(res);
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
    var head = Math.min(10, Math.max(6, width * 2.8));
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
    if (res.mode === 'accelerating') return '#fb923c';
    if (res.mode === 'uniform') return '#34d399';
    return COLOR_A;
  }
  function computeOffset(mode, phase) {
    if (mode === 'static') return 0;
    var ph = phase % 2;
    if (ph < 0) ph += 2;
    var tri = ph <= 1 ? ph : 2 - ph;
    if (mode === 'accelerating') return (tri * tri * 2 - 1) * 9;
    return (tri * 2 - 1) * 9;
  }
  function resetPhase() {
    if (isReduced()) {
      state.phase = state.mode === 'accelerating' ? Math.SQRT1_2 : 0.5;
      state.motionOffset = 0;
      return;
    }
    state.phase = 0.5;
    state.motionOffset = computeOffset(state.mode, state.phase);
  }

  function drawBody(x, y, w, h, label, res, accent, narrow) {
    ctx.save();
    ctx.shadowColor = 'rgba(148,163,184,.28)'; ctx.shadowBlur = 8;
    var grd = ctx.createLinearGradient(x, y, x, y + h);
    grd.addColorStop(0, '#f8fafc'); grd.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = grd; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.4;
    roundRect(x, y, w, h, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(x + 13, y + h / 2, narrow ? 7.5 : 9, 0, Math.PI * 2); ctx.fill();
    txt(label, x + 13, y + h / 2 + 3.5, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + MONO, '#07131c', 'center');
    txt(res.F.toFixed(2) + ' N', x + w / 2 + 6, y + (narrow ? 18 : 23), '700 ' + (narrow ? 11 : 13) + 'px ' + MONO, '#0f172a', 'center');
    var tx0 = x + 8, tx1 = x + w - 8, ty = y + h - (narrow ? 7 : 9);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
    for (var i = 0; i <= 10; i++) {
      var tx = tx0 + (tx1 - tx0) * i / 10;
      var major = i % 5 === 0;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - (major ? (narrow ? 5 : 6) : 3)); ctx.stroke();
    }
    var px = tx0 + (tx1 - tx0) * clamp(res.F / M.RANGE.FMax, 0, 1);
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, y + 4); ctx.lineTo(px, ty + 1); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(px, ty + 1, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  function drawStage(L, res) {
    var R = L.stage, narrow = L.narrow;
    ctx.fillStyle = '#141b23'; ctx.strokeStyle = '#263442'; ctx.lineWidth = 1;
    roundRect(R.x, R.y, R.w, R.h, 12); ctx.fill(); ctx.stroke();
    var col = stateColor(res);
    ctx.fillStyle = col; roundRect(R.x + 12, R.y + 12, 46, 20, 10); ctx.fill();
    txt(res.stateLabel, R.x + 35, R.y + 26, '700 11px ' + FONT, '#07131c', 'center');
    if (res.mode === 'accelerating') txt('a = ' + res.a.toFixed(2) + ' m·s⁻²', R.x + 66, R.y + 26, '700 10.5px ' + MONO, col);
    else if (res.mode === 'uniform') txt('v = ' + res.v.toFixed(2) + ' m·s⁻¹', R.x + 66, R.y + 26, '700 10.5px ' + MONO, col);
    if (R.w > 360) txt('轻质模型 · 钩间对拉', R.x + R.w - 12, R.y + 26, '10px ' + FONT, '#9fb6c9', 'right');
    var bh = narrow ? 32 : 42;
    var bw = Math.min(122, Math.max(78, Math.round(R.w * 0.27)));
    var gapHalf = Math.max(14, Math.round(R.w * 0.045));
    var cx = R.x + R.w / 2;
    var cy = R.y + Math.round(R.h * (narrow ? 0.48 : 0.50));
    var xA = cx - gapHalf - bw;
    var xB = cx + gapHalf;
    var yA = cy - bh / 2, yB = cy - bh / 2;
    var frac = clamp(res.F / M.RANGE.FMax, 0, 1);
    var off = state.motionOffset || 0;
    if (res.mode !== 'static') {
      ctx.strokeStyle = 'rgba(148,180,210,.34)'; ctx.lineWidth = 1.5;
      for (var k = 0; k < 3; k++) {
        var ly = cy - 9 + k * 9;
        ctx.beginPath(); ctx.moveTo(xA + off - 24 - k * 5, ly); ctx.lineTo(xA + off - 14 - k * 3, ly); ctx.stroke();
      }
    }
    ctx.save();
    ctx.translate(off, 0);
    var ringAx = xA - 12, ringBx = xB + bw + 12;
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(xA, cy); ctx.lineTo(ringAx, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xB + bw, cy); ctx.lineTo(ringBx, cy); ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.arc(ringAx, cy, narrow ? 6 : 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(ringBx, cy, narrow ? 6 : 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xA + bw, cy); ctx.lineTo(cx, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xB, cy); ctx.lineTo(cx, cy); ctx.stroke();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx - 4, cy, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 4, cy, 5, 0, Math.PI * 2); ctx.stroke();
    drawBody(xA, yA, bw, bh, 'A', res, COLOR_A, narrow);
    drawBody(xB, yB, bw, bh, 'B', res, COLOR_B, narrow);
    var arrowY = yA - (narrow ? 16 : 22);
    if (res.F > 0.001) {
      var len = 10 + (narrow ? 42 : 56) * frac;
      var aMid = xA + bw / 2;
      var bMid = xB + bw / 2;
      arrow(aMid, arrowY, aMid + len, arrowY, COLOR_A, 2.3);
      arrow(bMid, arrowY, bMid - len, arrowY, COLOR_B, 2.3);
      txt('B 拉 A', xA + 2, arrowY - 7, '700 ' + (narrow ? 9 : 10) + 'px ' + FONT, COLOR_A, 'left');
      txt('A 拉 B', xB + bw - 2, arrowY - 7, '700 ' + (narrow ? 9 : 10) + 'px ' + FONT, COLOR_B, 'right');
    } else {
      txt('F = 0 N：两示数同时为 0', cx, arrowY, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + FONT, '#fcd34d', 'center');
    }
    ctx.restore();
    var tr = M.stageTrack(R);
    var ty2 = R.y + R.h - 22;
    txt('拖动改拉力  F = ' + res.F.toFixed(2) + ' N', tr.x0, ty2 - 9, '10px ' + MONO, '#9fb6c9');
    ctx.strokeStyle = 'rgba(148,180,210,.28)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tr.x0, ty2); ctx.lineTo(tr.x1, ty2); ctx.stroke();
    var kx = tr.x0 + (tr.x1 - tr.x0) * frac;
    ctx.strokeStyle = col; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tr.x0, ty2); ctx.lineTo(kx, ty2); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(kx, ty2, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  function drawReadout(x, y, w, h, label, val, accent, narrow) {
    ctx.fillStyle = accent === COLOR_A ? 'rgba(34,211,238,.08)' : 'rgba(244,114,182,.08)';
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
    roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = 1;
    txt(label, x + 8, y + (narrow ? 12 : 14), (narrow ? 9 : 9.5) + 'px ' + FONT, '#9fb6c9');
    txt(val.toFixed(2) + ' N', x + 8, y + (narrow ? 27 : 33), '700 ' + (narrow ? 12 : 14) + 'px ' + MONO, '#f8fafc');
    var bw = w - 16, bh = 3;
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    roundRect(x + 8, y + h - 7, bw, bh, 1.5); ctx.fill();
    var frac = clamp(val / M.RANGE.FMax, 0, 1);
    if (frac > 0) {
      ctx.fillStyle = accent;
      roundRect(x + 8, y + h - 7, Math.max(3, bw * frac), bh, 1.5); ctx.fill();
    }
  }

  function drawPanel(L, res) {
    var P = L.panel, narrow = L.narrow;
    ctx.fillStyle = '#141b23'; ctx.strokeStyle = '#263442'; ctx.lineWidth = 1;
    roundRect(P.x, P.y, P.w, P.h, 12); ctx.fill(); ctx.stroke();
    var pad = 12, gap = 8;
    txt('牛顿第三定律 · 六要素核验', P.x + pad, P.y + (narrow ? 17 : 20), '700 ' + (narrow ? 11 : 12) + 'px ' + FONT, '#e6f4ff');
    var bw = (P.w - pad * 2 - gap) / 2;
    var by = P.y + (narrow ? 27 : 31);
    var bh = narrow ? 36 : 50;
    drawReadout(P.x + pad, by, bw, bh, 'A 测力计示数', res.readingA, COLOR_A, narrow);
    drawReadout(P.x + pad + bw + gap, by, bw, bh, 'B 测力计示数', res.readingB, COLOR_B, narrow);
    var dy = by + bh + (narrow ? 13 : 17);
    txt(res.zero ? '|F_A − F_B| = 0.00 N · 同时归零' : '|F_A − F_B| = 0.00 N ✓ 两示数始终相等',
      P.x + pad, dy, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + MONO, '#34d399');
    var cy0 = dy + (narrow ? 6 : 10);
    var chipH = narrow ? 18 : 20;
    var rowGap = narrow ? 3 : 5;
    var colGap = 6;
    var chipW = (P.w - pad * 2 - colGap) / 2;
    for (var i = 0; i < M.PAIR_ITEMS.length; i++) {
      var it = M.PAIR_ITEMS[i];
      var col = i % 2, row = Math.floor(i / 2);
      var x = P.x + pad + col * (chipW + colGap);
      var y = cy0 + row * (chipH + rowGap);
      ctx.fillStyle = 'rgba(52,211,153,.06)'; ctx.strokeStyle = 'rgba(52,211,153,.25)'; ctx.lineWidth = 1;
      roundRect(x, y, chipW, chipH, 5); ctx.fill(); ctx.stroke();
      txt('✓', x + 6, y + (narrow ? 12.5 : 14), '700 10px ' + FONT, '#34d399');
      txt(it.label + '：' + it.text, x + 18, y + (narrow ? 12.5 : 14), (narrow ? 9 : 9.5) + 'px ' + FONT, '#cfe0ee');
    }
    if (P.h > 260) {
      txt('作用力与反作用力分别作用在两个物体上，不是平衡力。', P.x + pad, P.y + P.h - 34, '10px ' + FONT, '#93c5fd');
    }
    var sy = P.y + P.h - (narrow ? 9 : 12);
    txt('当前：' + res.stateLabel + '（a = ' + res.a.toFixed(2) + ' m·s⁻²）· 两读数相等',
      P.x + pad, sy, (narrow ? 9.5 : 10.5) + 'px ' + FONT, '#cfe0ee');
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
    drawPanel(L, res);
  }

  function stopRaf() {
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    state.lastTs = 0;
  }
  function ensureLoop() {
    if (!isVisible()) { stopRaf(); return; }
    var res = resNow();
    var need = state.sweeping || (res.mode !== 'static' && !isReduced());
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
        state.sweepRaw = Math.min(M.RANGE.FMax, state.sweepRaw + M.RANGE.FMax * dt / 8);
        state.F = Math.round(state.sweepRaw * 10) / 10;
        if (state.sweepRaw >= M.RANGE.FMax - 1e-9) { state.F = M.RANGE.FMax; state.sweeping = false; }
      }
    }
    var res = resNow();
    if (res.mode !== 'static' && !isReduced()) {
      state.phase = (state.phase + dt * (res.mode === 'accelerating' ? 0.85 : 0.5)) % 2;
      state.motionOffset = computeOffset(res.mode, state.phase);
    } else {
      state.motionOffset = 0;
    }
    updateDom(res);
    draw();
    var need = state.sweeping || (res.mode !== 'static' && !isReduced());
    if (need) state.raf = requestAnimationFrame(tick);
    else state.lastTs = 0;
  }

  function applyChange(patch, stopSweep) {
    if (stopSweep) state.sweeping = false;
    var merged = { F: state.F, mode: state.mode };
    for (var k in patch) if (patch.hasOwnProperty(k)) merged[k] = patch[k];
    var n = M.normalize(merged);
    var modeChanged = n.mode !== state.mode;
    state.F = n.F; state.mode = n.mode;
    if (modeChanged || n.mode === 'static') resetPhase();
    if (n.mode === 'static') state.motionOffset = 0;
    state.sweepRaw = state.F;
    state.saveMsg = '';
    var res = resNow();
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
    if (state.F >= M.RANGE.FMax - 1e-9) state.F = 0;
    state.sweepRaw = state.F;
    state.sweeping = true;
    els.run.textContent = '⏸ 暂停扫描';
    els.run.setAttribute('aria-pressed', 'true');
    updateDom(resNow());
    ensureLoop();
  }
  function resetAll() {
    state.sweeping = false;
    state.F = M.DEFAULT.F; state.mode = M.DEFAULT.mode;
    state.phase = 0.5; state.motionOffset = 0; state.sweepRaw = state.F; state.saveMsg = '';
    stopRaf();
    renderAll(resNow());
  }
  function recordTrial() {
    if (state.trials.length >= 40) state.trials.shift();
    state.trials.push(M.trialOf({ F: state.F, mode: state.mode }));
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
    if (T.downloadCsv) T.downloadCsv('作用力与反作用力-测力计对拉数据.csv', M.csvOf(state.trials).split('\n'));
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
    var summary = '对拉拉力 F=' + res.F.toFixed(2) + ' N，状态=' + res.stateLabel + '（a=' + res.a.toFixed(2) + ' m·s⁻²）；A 示数=' + res.readingA.toFixed(2) + ' N，B 示数=' + res.readingB.toFixed(2) + ' N，差值=' + res.diff.toFixed(2) + ' N；记录 ' + state.trials.length + ' 组';
    var notebookOk = false, bridgeOk = false;
    if (window.LabNotebook && window.LabNotebook.add) {
      window.LabNotebook.add({ lab: '物理', experiment: '探究作用力与反作用力的关系', summary: summary });
      notebookOk = true;
    }
    if (window.LabDataBridge && window.LabDataBridge.record3D) {
      window.LabDataBridge.record3D({ source: 'phy-newton3', subject: 'phy', stationId: 'mech', experiment: '用弹簧测力计探究作用力和反作用力的关系', summary: summary });
      bridgeOk = true;
    }
    state.saveMsg = (notebookOk || bridgeOk)
      ? ('已保存：记录 ' + state.trials.length + ' 组 · 记录本' + (notebookOk ? '✓' : '×') + ' · 全真数据桥' + (bridgeOk ? '✓' : '×') + '（来源「作用力与反作用力」· 力学实验区）。')
      : '未找到实验记录本或全真数据桥，当前无法保存。';
    updateDom(res);
  }
  function canvasPoint(e) {
    var r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  }
  function inStage(p, L) {
    return p.x >= L.stage.x && p.x <= L.stage.x + L.stage.w && p.y >= L.stage.y && p.y <= L.stage.y + L.stage.h;
  }
  function setFFromPointer(e) {
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    if (!inStage(p, L)) return;
    applyChange({ F: M.FfromStageX(p.x, L.stage) }, true);
  }
  function onDown(e) {
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    if (!inStage(p, L)) return;
    drag.down = true; drag.id = e.pointerId;
    if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { } }
    cv.classList.add('n3-dragging');
    if (e.preventDefault) e.preventDefault();
    setFFromPointer(e);
  }
  function onMove(e) {
    if (drag.down) { setFFromPointer(e); return; }
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    cv.style.cursor = inStage(p, L) ? 'ew-resize' : '';
  }
  function onUp(e) {
    if (!drag.down) return;
    drag.down = false;
    cv.classList.remove('n3-dragging');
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
    else if (k === '1') { if (e.preventDefault) e.preventDefault(); applyChange({ mode: 'static' }, true); return; }
    else if (k === '2') { if (e.preventDefault) e.preventDefault(); applyChange({ mode: 'uniform' }, true); return; }
    else if (k === '3') { if (e.preventDefault) e.preventDefault(); applyChange({ mode: 'accelerating' }, true); return; }
    else return;
    if (e.preventDefault) e.preventDefault();
    applyChange({ F: state.F + d }, true);
  }

  function bind() {
    if (bound) return;
    bound = true;
    cacheEls();
    els.F.addEventListener('input', function () { applyChange({ F: Number(els.F.value) }, true); });
    els.stateBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyChange({ mode: b.getAttribute('data-n3-state') }, true); });
    });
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
          resetPhase();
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
    state.motionOffset = 0;
    state.sweepRaw = state.F;
    drag.down = false;
    cv.classList.remove('n3-dragging');
    stopRaf();
    if (els) {
      els.run.textContent = '▶ 自动扫描';
      els.run.setAttribute('aria-pressed', 'false');
    }
  }

  window.PhyNewton3 = {
    VERSION: VERSION,
    onShow: onShow,
    onHide: onHide,
    draw: draw,
    toggleRun: toggleRun,
    reset: resetAll,
    record: recordTrial,
    exportCsv: exportCsv,
    save: saveRecord,
    getState: function () { return { F: state.F, mode: state.mode, trials: state.trials.length, visible: state.visible, sweeping: state.sweeping, phase: state.phase, motionOffset: state.motionOffset }; }
  };
})();
