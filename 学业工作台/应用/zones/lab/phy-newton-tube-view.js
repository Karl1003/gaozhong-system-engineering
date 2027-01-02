(function () {
  'use strict';
  var VERSION = '1.0.0';
  var M = window.PhyNewtonTubeModel;
  if (!M) return;
  var root = document.getElementById('phy-newton-tube');
  var cv = document.getElementById('ntCanvas');
  if (!root || !cv) return;
  var T = window.LabTools || {};
  var S = window.LabSci || {};
  var V = S.viewport || {};
  var FONT = '"Microsoft YaHei",sans-serif';
  var MONO = 'Consolas,monospace';
  var ctx = cv.getContext('2d');
  var state = {
    evac: M.DEFAULT.evac, paperMode: M.DEFAULT.paperMode, animT: 0,
    visible: false, running: false, raf: 0, lastTs: 0, trials: [], saveMsg: ''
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
  function resNow() { return M.calc({ evac: state.evac, paperMode: state.paperMode }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function cacheEls() {
    els = {
      root: root,
      evac: $('ntEvac'), evacVal: $('ntEvacVal'), state: $('ntState'), hint: $('ntHint'),
      formula: $('ntFormula'), conclusion: $('ntConclusion'), caption: $('ntCaption'),
      saveMsg: $('ntSaveMsg'), count: $('ntCount'), rows: $('ntRows'),
      run: $('ntRun'), reset: $('ntReset'), record: $('ntRecord'), csv: $('ntCsv'), save: $('ntSave'),
      mEvac: $('ntMEvac'), mP: $('ntMP'), mRho: $('ntMRho'), mMetal: $('ntMMetal'),
      mFeather: $('ntMFeather'), mPaper: $('ntMPaper'), mFirst: $('ntMFirst'), mSpread: $('ntMSpread'),
      paperLbl: $('ntPaperLbl'),
      presetBtns: root.querySelectorAll('[data-nt-preset]'),
      paperBtns: root.querySelectorAll('[data-nt-paper]')
    };
  }
  function setSlider(el, v) { if (el && document.activeElement !== el) el.value = String(v); }
  function syncBtns(res) {
    if (!els) return;
    els.presetBtns.forEach(function (b) {
      var on = Number(b.getAttribute('data-nt-preset')) === res.evac;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    els.paperBtns.forEach(function (b) {
      var on = b.getAttribute('data-nt-paper') === res.paperMode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateFlow(res) {
    if (!T.setFlow) return;
    var n = state.trials.length;
    var active = 0;
    if (n >= 1) active = 4;
    else if (state.animT > 0) active = res.evac > 0 ? 3 : (state.paperMode === 'ball' ? 2 : 1);
    else if (res.evac > 0) active = 3;
    else if (state.paperMode === 'ball') active = 2;
    T.setFlow('ntFlow', active, active);
  }
  function renderTrials() {
    if (!els) return;
    els.count.textContent = state.trials.length + ' 组';
    if (!state.trials.length) {
      els.rows.innerHTML = '<tr><td colspan="9" class="note">先在空气中释放一次，再把纸片揉成团或抽气到接近真空，分别点击“记录一组数据”，比较三种物体的落地时间。</td></tr>';
      return;
    }
    els.rows.innerHTML = state.trials.map(function (t, i) {
      var paperCell = t.paperShort + ' ' + t.paperT.toFixed(2);
      return '<tr><td>' + (i + 1) + '</td><td>' + t.evac + '</td><td>' + t.pressureKPa.toFixed(1) + '</td><td>' + t.rho.toFixed(2) + '</td><td>' + t.metalT.toFixed(2) + '</td><td>' + t.featherT.toFixed(2) + '</td><td>' + esc(paperCell) + '</td><td>' + esc(t.first) + '</td><td>' + esc(t.simultaneous ? '几乎同时落地' : ('时间差 ' + t.spread.toFixed(2) + ' s')) + '</td></tr>';
    }).join('');
  }
  function updateDom(res) {
    if (!els) return;
    els.evacVal.textContent = res.evac + '%';
    els.mEvac.textContent = res.evac + '%';
    els.mP.textContent = res.pressureKPa.toFixed(1) + ' kPa';
    els.mRho.textContent = res.rho.toFixed(2) + ' kg·m⁻³';
    els.mMetal.textContent = res.metal.t.toFixed(2) + ' s';
    els.mFeather.textContent = res.feather.t.toFixed(2) + ' s';
    els.mPaper.textContent = res.paper.t.toFixed(2) + ' s';
    els.mFirst.textContent = res.simultaneous ? '几乎同时' : (res.first.name + ' 先落');
    els.mSpread.textContent = res.spread.toFixed(3) + ' s';
    els.paperLbl.textContent = res.paperShort + ' t';
    els.state.textContent = res.stateLabel + ' · 抽气 ' + res.evac + '%';
    els.formula.textContent = M.formulaText(res);
    els.conclusion.textContent = M.conclusionText(res);
    els.caption.textContent = M.stateText(res);
    var maxT = res.slowest.t;
    var atEnd = state.animT >= maxT - 1e-6;
    els.run.textContent = state.running ? '⏸ 暂停落体' : (atEnd ? '↻ 重新释放' : (state.animT > 0 ? '▶ 继续落体' : '▶ 释放落体'));
    els.run.setAttribute('aria-pressed', state.running ? 'true' : 'false');
    els.saveMsg.textContent = state.saveMsg;
    setSlider(els.evac, res.evac);
    syncBtns(res);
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
  function line(x1, y1, x2, y2, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function regimeColor(evac) {
    return evac >= 95 ? '#34d399' : (evac > 0 ? '#fbbf24' : '#fb923c');
  }
  function drawObject(obj, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    if (obj.id === 'metal') {
      var grd = ctx.createLinearGradient(0, -s * 0.4, 0, s * 0.4);
      grd.addColorStop(0, '#f8fafc'); grd.addColorStop(1, '#94a3b8');
      ctx.fillStyle = grd; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.1;
      roundRect(-s * 0.72, -s * 0.36, s * 1.44, s * 0.72, 3); ctx.fill(); ctx.stroke();
      line(-s * 0.4, -s * 0.1, s * 0.3, -s * 0.1, 'rgba(255,255,255,.85)', 1.2);
    } else if (obj.id === 'feather') {
      ctx.rotate(-0.32);
      ctx.strokeStyle = obj.color; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -s * 0.8); ctx.quadraticCurveTo(s * 0.32, 0, 0, s * 0.8); ctx.stroke();
      ctx.lineWidth = 1.1;
      for (var i = -2; i <= 2; i++) {
        var yy = i * s * 0.26;
        line(0, yy, s * 0.5, yy - s * 0.16, 'rgba(244,114,182,.85)', 1.1);
        line(0, yy, -s * 0.5, yy - s * 0.16, 'rgba(244,114,182,.85)', 1.1);
      }
      ctx.fillStyle = obj.color;
      ctx.beginPath(); ctx.arc(0, -s * 0.8, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (state.paperMode === 'ball') {
      ctx.fillStyle = 'rgba(96,165,250,.9)'; ctx.strokeStyle = '#bfdbfe'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(15,23,42,.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.08, s * 0.3, 0.4, 2.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.16, s * 0.12, s * 0.26, 3.3, 5.1); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(96,165,250,.82)'; ctx.strokeStyle = '#bfdbfe'; ctx.lineWidth = 1.1;
      roundRect(-s * 0.56, -s * 0.72, s * 1.12, s * 1.44, 2); ctx.fill(); ctx.stroke();
      line(-s * 0.3, -s * 0.3, s * 0.25, -s * 0.3, 'rgba(255,255,255,.75)', 1);
      line(-s * 0.3, 0, s * 0.3, 0, 'rgba(255,255,255,.75)', 1);
      line(-s * 0.3, s * 0.3, s * 0.1, s * 0.3, 'rgba(255,255,255,.75)', 1);
    }
    ctx.restore();
  }
  function drawTube(L, res) {
    var R = L.stage, narrow = L.narrow;
    var tw = narrow ? 112 : 136;
    var tx = R.x + (narrow ? 32 : Math.round(R.w * 0.16));
    var ty = R.y + (narrow ? 36 : 46);
    var th = R.h - (narrow ? 76 : 104);
    ctx.save();
    var g = ctx.createLinearGradient(tx, 0, tx + tw, 0);
    g.addColorStop(0, 'rgba(125,211,252,.10)'); g.addColorStop(0.5, 'rgba(125,211,252,.035)'); g.addColorStop(1, 'rgba(125,211,252,.10)');
    ctx.fillStyle = g; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.4;
    roundRect(tx, ty, tw, th, 12); ctx.fill(); ctx.stroke();
    ctx.restore();
    line(tx + 8, ty + 12, tx + 8, ty + th - 12, 'rgba(224,242,254,.22)', 1.5);
    ctx.fillStyle = '#334155';
    roundRect(tx - 8, ty - 8, tw + 16, 10, 4); ctx.fill();
    ctx.fillStyle = '#64748b';
    roundRect(tx - 4, ty + 2, tw + 8, 6, 3); ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tx + 4, ty + th - 8, tw - 8, 4);
    if (!narrow) {
      for (var i = 0; i <= 6; i++) {
        var sy = ty + th * i / 6;
        line(tx - 7, sy, tx - 2, sy, '#64748b', 1);
        if (i === 0 || i === 2 || i === 4 || i === 6) {
          txt((1.2 - i * 0.2).toFixed(1), tx - 10, sy + 3, '8px ' + MONO, '#7c93a8', 'right');
        }
      }
      txt('m', tx - 10, ty - 12, '8px ' + MONO, '#7c93a8', 'right');
    }
    var xs = [tx + tw * 0.27, tx + tw * 0.5, tx + tw * 0.73];
    var tNow = Math.max(0, state.animT);
    for (var k = 0; k < res.objects.length; k++) {
      var obj = res.objects[k];
      var f = M.fallAt(res, tNow, obj.id);
      var oy = ty + 12 + f.frac * (th - 22);
      var sway = 0;
      if (!f.landed && tNow > 0 && !isReduced() && res.evac < 100 && obj.id !== 'metal') {
        sway = Math.sin(tNow * 11 + k * 1.9) * 4 * (1 - res.evac / 100);
      }
      if (!f.landed && tNow > 0.02 && f.v > 0.4) {
        var tl = Math.min(26, 8 + f.v * 4);
        line(xs[k], oy - 8, xs[k], oy - 8 - tl, 'rgba(148,197,255,.28)', 1.4);
      }
      drawObject(obj, xs[k] + sway, oy, narrow ? 9 : 11);
      if (f.landed) {
        ctx.strokeStyle = 'rgba(52,211,153,.85)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(xs[k], ty + th - 14, narrow ? 10 : 12, 0, Math.PI * 2); ctx.stroke();
      }
    }
    var rx = tx + tw + 16;
    var rowH = narrow ? 36 : 46;
    var ry = R.y + (narrow ? 48 : 56);
    for (var j = 0; j < res.objects.length; j++) {
      var o = res.objects[j];
      var yy = ry + j * rowH;
      ctx.fillStyle = o.color;
      ctx.beginPath(); ctx.arc(rx + 4, yy - 4, 3.5, 0, Math.PI * 2); ctx.fill();
      txt(o.name, rx + 13, yy, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + FONT, '#dbeafe');
      txt('t = ' + o.t.toFixed(2) + ' s', rx + 13, yy + (narrow ? 12 : 14), (narrow ? 9.5 : 11) + 'px ' + MONO, o.color);
      if (!narrow) txt('v = ' + o.v.toFixed(2) + ' m/s', rx + 13, yy + 28, '9px ' + MONO, '#7c93a8');
    }
    var pw = narrow ? 72 : 86, ph = narrow ? 42 : 52;
    var px = R.x + R.w - pw - 10;
    var py = Math.max(ry + 3 * rowH + 4, R.y + R.h - ph - 40);
    var hoseX = tx + tw;
    var hoseY = ty + th * 0.55;
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(hoseX, hoseY); ctx.bezierCurveTo(hoseX + 20, hoseY, px - 12, py + ph * 0.4, px, py + ph * 0.4); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1;
    roundRect(px, py, pw, ph, 6); ctx.fill(); ctx.stroke();
    txt('抽气泵', px + 6, py + 13, '8.5px ' + FONT, '#94a3b8');
    var barX = px + 6, barW = pw - 12, barY = py + ph - 16;
    ctx.fillStyle = '#1e293b'; roundRect(barX, barY, barW, 5, 2.5); ctx.fill();
    if (res.evac > 0) {
      ctx.fillStyle = regimeColor(res.evac);
      roundRect(barX, barY, Math.max(3, barW * res.evac / 100), 5, 2.5); ctx.fill();
    }
    txt(res.evac + '%', px + pw - 6, py + ph - 22, '700 8.5px ' + MONO, regimeColor(res.evac), 'right');
    var tr = M.stageTrack(R);
    line(tr.x0, tr.y, tr.x1, tr.y, '#334155', 5);
    var kx = tr.x0 + (tr.x1 - tr.x0) * res.evac / 100;
    line(tr.x0, tr.y, kx, tr.y, '#38bdf8', 5);
    ctx.fillStyle = '#0b1220'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(kx, tr.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    txt(narrow ? '抽气' : '拖动调节抽气程度', tr.x0, tr.y - 10, '9px ' + FONT, '#8fa6ba');
    txt(narrow ? res.evac + '%' : '0% 空气 — 100% 真空', tr.x1, tr.y - 10, '9px ' + FONT, '#8fa6ba', 'right');
  }
  function drawStage(L, res) {
    var R = L.stage;
    ctx.fillStyle = '#141b23'; ctx.strokeStyle = '#263442'; ctx.lineWidth = 1;
    roundRect(R.x, R.y, R.w, R.h, 12); ctx.fill(); ctx.stroke();
    var col = regimeColor(res.evac);
    var bw = Math.max(54, res.stateLabel.length * 12 + 20);
    ctx.fillStyle = col; roundRect(R.x + 12, R.y + 12, bw, 20, 10); ctx.fill();
    txt(res.stateLabel, R.x + 12 + bw / 2, R.y + 26, '700 11px ' + FONT, '#07131c', 'center');
    txt('p = ' + res.pressureKPa.toFixed(1) + ' kPa', R.x + R.w - 10, R.y + 24, '700 10px ' + MONO, '#cfe0ee', 'right');
    if (!L.narrow) txt('ρ = ' + res.rho.toFixed(2) + ' kg·m⁻³', R.x + R.w - 10, R.y + 38, '9.5px ' + MONO, '#8fa6ba', 'right');
    drawTube(L, res);
  }
  function drawPanel(L, res) {
    var P = L.panel, narrow = L.narrow, pad = narrow ? 10 : 12;
    ctx.fillStyle = '#18212b'; ctx.strokeStyle = '#2b3947'; ctx.lineWidth = 1;
    roundRect(P.x, P.y, P.w, P.h, 12); ctx.fill(); ctx.stroke();
    txt('下落时间对比', P.x + pad, P.y + (narrow ? 18 : 24), '700 ' + (narrow ? 10.5 : 11.5) + 'px ' + FONT, '#dbeafe');
    txt('H = ' + res.h.toFixed(2) + ' m', P.x + P.w - pad, P.y + (narrow ? 18 : 24), '9.5px ' + MONO, '#8fa6ba', 'right');
    var top = P.y + (narrow ? 36 : 48);
    var rowH = narrow ? 30 : 54;
    var maxT = res.slowest.t;
    var barW = P.w - 2 * pad;
    var y = top;
    for (var i = 0; i < res.objects.length; i++) {
      var o = res.objects[i];
      ctx.fillStyle = o.color;
      ctx.beginPath(); ctx.arc(P.x + pad + 4, y - 3, 3.2, 0, Math.PI * 2); ctx.fill();
      txt(narrow ? o.short : o.name, P.x + pad + 12, y, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + FONT, '#dbeafe');
      txt(o.t.toFixed(2) + ' s', P.x + P.w - pad, y, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + MONO, o.color, 'right');
      var by = y + (narrow ? 7 : 13);
      ctx.fillStyle = '#0b1220'; roundRect(P.x + pad, by, barW, narrow ? 4 : 7, 3); ctx.fill();
      ctx.fillStyle = o.color;
      roundRect(P.x + pad, by, Math.max(4, barW * o.t / maxT), narrow ? 4 : 7, 3); ctx.fill();
      y += rowH;
    }
    var dy = y + (narrow ? 10 : 16);
    line(P.x + pad, dy - (narrow ? 14 : 20), P.x + P.w - pad, dy - (narrow ? 14 : 20), '#2b3947', 1);
    txt('Δt = ' + res.spread.toFixed(3) + ' s', P.x + pad, dy, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + MONO, res.simultaneous ? '#34d399' : '#fbbf24');
    txt(res.simultaneous ? '✓ 几乎同时落地' : (res.first.name + ' 先落'), P.x + P.w - pad, dy, '700 ' + (narrow ? 9.5 : 10.5) + 'px ' + FONT, res.simultaneous ? '#34d399' : '#fbbf24', 'right');
    var sy = dy + (narrow ? 20 : 26);
    txt(res.simultaneous ? '三物体加速度均为 g，与质量无关' : ('空气阻力使 ' + res.slowest.name + ' 下落最慢'), P.x + pad, sy, (narrow ? 9 : 10) + 'px ' + FONT, '#cfe0ee');
    if (!narrow && P.h > 280) {
      txt('空气越稀薄，轻重物体下落越接近同时。', P.x + pad, P.y + P.h - 30, '10px ' + FONT, '#93c5fd');
      txt('真空中 a = g，与质量、形状无关。', P.x + pad, P.y + P.h - 14, '10px ' + FONT, '#93c5fd');
    } else if (narrow && sy + 18 < P.y + P.h) {
      txt('真空：a = g，与质量无关。', P.x + pad, sy + 16, '9px ' + FONT, '#93c5fd');
    }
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
  function tick(ts) {
    state.raf = 0;
    if (!isVisible()) return;
    var dt = state.lastTs ? Math.min(0.05, (ts - state.lastTs) / 1000) : 0.016;
    state.lastTs = ts;
    var res = resNow();
    state.animT += dt;
    if (state.animT >= res.slowest.t - 1e-9) {
      state.animT = res.slowest.t;
      state.running = false;
    }
    updateDom(res);
    draw();
    if (state.running) state.raf = requestAnimationFrame(tick);
    else state.lastTs = 0;
  }
  function toggleRun() {
    state.saveMsg = '';
    var res = resNow();
    var maxT = res.slowest.t;
    if (isReduced()) {
      state.running = false;
      stopRaf();
      state.animT = state.animT >= maxT - 1e-6 ? 0 : maxT;
      updateDom(res);
      draw();
      return;
    }
    if (state.running) {
      state.running = false;
      stopRaf();
      updateDom(res);
      draw();
      return;
    }
    if (state.animT >= maxT - 1e-6) state.animT = 0;
    state.running = true;
    state.lastTs = 0;
    state.raf = requestAnimationFrame(tick);
    updateDom(res);
    draw();
  }
  function applyChange(patch) {
    state.running = false;
    stopRaf();
    var merged = { evac: state.evac, paperMode: state.paperMode };
    for (var k in patch) if (patch.hasOwnProperty(k)) merged[k] = patch[k];
    var n = M.normalize(merged);
    if (n.evac !== state.evac || n.paperMode !== state.paperMode) state.animT = 0;
    state.evac = n.evac; state.paperMode = n.paperMode;
    state.saveMsg = '';
    var res = resNow();
    updateDom(res);
    draw();
  }
  function resetAll() {
    state.running = false;
    state.evac = M.DEFAULT.evac; state.paperMode = M.DEFAULT.paperMode;
    state.animT = 0; state.saveMsg = '';
    stopRaf();
    renderAll(resNow());
  }
  function recordTrial() {
    if (state.trials.length >= 40) state.trials.shift();
    state.trials.push(M.trialOf({ evac: state.evac, paperMode: state.paperMode }));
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
    if (T.downloadCsv) T.downloadCsv('轻重不同物体下落快慢-牛顿管数据.csv', M.csvOf(state.trials).split('\n'));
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
    var summary = '抽气 ' + res.evac + '%（p=' + res.pressureKPa.toFixed(1) + ' kPa，ρ=' + res.rho.toFixed(2) + ' kg·m⁻³）；金属片 ' + res.metal.t.toFixed(2) + ' s、羽毛 ' + res.feather.t.toFixed(2) + ' s、' + res.paperShort + ' ' + res.paper.t.toFixed(2) + ' s；先落者 ' + (res.simultaneous ? '几乎同时' : res.first.name) + '，时间差 ' + res.spread.toFixed(3) + ' s；记录 ' + state.trials.length + ' 组';
    var notebookOk = false, bridgeOk = false;
    if (window.LabNotebook && window.LabNotebook.add) {
      window.LabNotebook.add({ lab: '物理', experiment: '轻重不同的物体下落快慢的研究', summary: summary });
      notebookOk = true;
    }
    if (window.LabDataBridge && window.LabDataBridge.record3D) {
      window.LabDataBridge.record3D({ source: 'phy-newton-tube', subject: 'phy', stationId: 'mech', experiment: '轻重不同的物体下落快慢的研究', summary: summary });
      bridgeOk = true;
    }
    state.saveMsg = (notebookOk || bridgeOk)
      ? ('已保存：记录 ' + state.trials.length + ' 组 · 记录本' + (notebookOk ? '✓' : '×') + ' · 全真数据桥' + (bridgeOk ? '✓' : '×') + '（来源「牛顿管落体」· 力学实验区）。')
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
  function setEvacFromPointer(e) {
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    if (!inStage(p, L)) return;
    applyChange({ evac: M.evacFromStageX(p.x, L.stage) });
  }
  function onDown(e) {
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    if (!inStage(p, L)) return;
    drag.down = true; drag.id = e.pointerId;
    if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) { } }
    cv.classList.add('nt-dragging');
    if (e.preventDefault) e.preventDefault();
    setEvacFromPointer(e);
  }
  function onMove(e) {
    if (drag.down) { setEvacFromPointer(e); return; }
    var p = canvasPoint(e);
    var L = M.layoutFor(p.w, p.h);
    cv.style.cursor = inStage(p, L) ? 'ew-resize' : '';
  }
  function onUp(e) {
    if (!drag.down) return;
    drag.down = false;
    cv.classList.remove('nt-dragging');
    if (cv.releasePointerCapture) { try { cv.releasePointerCapture(e.pointerId); } catch (err) { } }
  }
  function onKey(e) {
    var k = e.key;
    if (k === ' ' || k === 'Enter') { if (e.preventDefault) e.preventDefault(); toggleRun(); return; }
    if (k === 'p' || k === 'P') { if (e.preventDefault) e.preventDefault(); applyChange({ paperMode: state.paperMode === 'sheet' ? 'ball' : 'sheet' }); return; }
    if (k === '1') { if (e.preventDefault) e.preventDefault(); applyChange({ evac: 0 }); return; }
    if (k === '2') { if (e.preventDefault) e.preventDefault(); applyChange({ evac: 50 }); return; }
    if (k === '3') { if (e.preventDefault) e.preventDefault(); applyChange({ evac: 100 }); return; }
    var d = 0;
    if (k === 'ArrowRight') d = 5;
    else if (k === 'ArrowLeft') d = -5;
    else if (k === 'ArrowUp') d = 1;
    else if (k === 'ArrowDown') d = -1;
    else if (k === 'PageUp') d = 10;
    else if (k === 'PageDown') d = -10;
    else if (k === 'Home') { if (e.preventDefault) e.preventDefault(); applyChange({ evac: 0 }); return; }
    else if (k === 'End') { if (e.preventDefault) e.preventDefault(); applyChange({ evac: 100 }); return; }
    else return;
    if (e.preventDefault) e.preventDefault();
    applyChange({ evac: state.evac + d });
  }

  function bind() {
    if (bound) return;
    bound = true;
    cacheEls();
    els.evac.addEventListener('input', function () { applyChange({ evac: Number(els.evac.value) }); });
    els.presetBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyChange({ evac: Number(b.getAttribute('data-nt-preset')) }); });
    });
    els.paperBtns.forEach(function (b) {
      b.addEventListener('click', function () { applyChange({ paperMode: b.getAttribute('data-nt-paper') }); });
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
          if (isReduced() && state.running) {
            state.running = false; stopRaf();
            state.animT = resNow().slowest.t;
            updateDom(resNow()); draw();
          }
        });
      } catch (e) { }
    }
  }
  function onShow() {
    bind();
    state.visible = true;
    renderAll(resNow());
  }
  function onHide() {
    state.visible = false;
    state.running = false;
    drag.down = false;
    cv.classList.remove('nt-dragging');
    stopRaf();
    if (els) {
      els.run.textContent = '▶ 释放落体';
      els.run.setAttribute('aria-pressed', 'false');
    }
  }

  window.PhyNewtonTube = {
    VERSION: VERSION,
    onShow: onShow,
    onHide: onHide,
    draw: draw,
    toggleRun: toggleRun,
    reset: resetAll,
    record: recordTrial,
    exportCsv: exportCsv,
    save: saveRecord,
    getState: function () { return { evac: state.evac, paperMode: state.paperMode, animT: state.animT, trials: state.trials.length, visible: state.visible, running: state.running }; }
  };
})();
