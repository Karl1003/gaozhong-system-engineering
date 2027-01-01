(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.ChemOxid = factory(); if (root.ChemOxid && root.ChemOxid.init) root.ChemOxid.init(root); }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.0.0';
  var C = {
    ambientC: 25, flameC: 520, oxidizeMinC: 300, reduceMinC: 130, ethanolBpC: 78,
    cuMolarMass: 64, wireMinG: 0.32, wireMaxG: 1.28, wireStepG: 0.16, wireDefaultG: 0.64
  };
  var EQ = {
    oxidize: '2Cu + O₂ —Δ→ 2CuO',
    reduce: 'CH₃CH₂OH + CuO —Δ→ CH₃CHO + Cu + H₂O',
    overall: '2CH₃CH₂OH + O₂ —Cu、Δ→ 2CH₃CHO + 2H₂O'
  };
  var PHASES = {
    ready: { label: '待加热', hint: '点燃酒精灯，用外焰灼烧螺旋状铜丝，观察颜色变化。' },
    heating: { label: '空气中灼烧', hint: '红色 Cu 与 O₂ 反应生成黑色 CuO：' + EQ.oxidize + '。' },
    hot: { label: '已变黑 · 趁热插入', hint: 'CuO 已生成，立即移出火焰并趁热插入乙醇中：CuO 被乙醇还原。' },
    cooling: { label: '空气中冷却', hint: '铜丝仍为黑色 CuO；可继续加热，或趁热插入乙醇。' },
    reducing: { label: '乙醇中还原', hint: 'CuO 被乙醇还原：铜丝由黑变红，生成有刺激性气味的乙醛。' },
    reduced: { label: '已变红 · 可重复', hint: '铜丝已恢复红色 Cu；取出后可再次灼烧，反复 2～3 次现象更明显。' },
    dipped: { label: '乙醇中 · 未见明显反应', hint: '表面 CuO 太少或温度不够：先移回空气中灼烧至黑，再趁热插入。' }
  };
  var TIPS = [
    '铜丝在空气中灼烧：红色 → 黑色（生成 CuO）；插入乙醇：黑色 → 红色（CuO 被还原为 Cu）。',
    '铜是催化剂：先被 O₂ 氧化成 CuO，再被乙醇还原成 Cu，总反应中 Cu 的质量与化学性质不变。',
    '断键位置：乙醇分子中羟基的 O—H 键和与羟基相连的碳原子上的 C—H 键断裂，生成 C=O 双键（乙醛 CH₃CHO）。',
    '实验要点：铜丝要趁热插入乙醇；反复 2～3 次现象更明显；闻气味用手扇动（扇闻法），不能直接凑近试管口。'
  ];

  function round(n, d) { var p = Math.pow(10, d == null ? 3 : d); return Math.round(n * p) / p; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function create(opts) {
    opts = opts || {};
    var g = Number(opts.wireG);
    if (!isFinite(g) || g <= 0) g = C.wireDefaultG;
    g = clamp(Math.round(g / C.wireStepG) * C.wireStepG, C.wireMinG, C.wireMaxG);
    return {
      lampOn: false, pos: 'air', tempC: C.ambientC, oxide: 0, wireG: round(g, 2),
      cycles: 0, acetaldehydeMmol: 0, o2Mmol: 0, waterMmol: 0, ethanolUsedMmol: 0,
      dipFrom: 0, dipYield: 0, cycleDone: false, runs: [], t: 0, lastEvent: ''
    };
  }

  function wireMmol(s) { return round((s.wireG / C.cuMolarMass) * 1000, 3); }

  function phaseOf(s) {
    if (s.pos === 'tube') {
      if (s.oxide > 0.03) return 'reducing';
      return s.dipFrom >= 0.25 ? 'reduced' : 'dipped';
    }
    if (s.lampOn) return (s.oxide >= 0.94 && s.tempC >= 440) ? 'hot' : 'heating';
    if (s.oxide > 0.05 || s.tempC > 120) return 'cooling';
    return 'ready';
  }

  function setLamp(s, on) {
    on = !!on;
    if (on && s.pos === 'tube') return { ok: false, reason: '铜丝还在乙醇中：先移回空气中，再点燃酒精灯（乙醇易挥发、易燃）。' };
    s.lampOn = on;
    return { ok: true };
  }

  function setPos(s, pos) {
    if (pos !== 'air' && pos !== 'tube') return { ok: false, note: '' };
    if (pos === s.pos) return { ok: false, note: '' };
    var note;
    if (pos === 'tube') {
      var hadLamp = s.lampOn;
      s.lampOn = false;
      s.dipFrom = s.oxide;
      s.dipYield = 0;
      s.cycleDone = false;
      s.pos = 'tube';
      if (s.oxide < 0.2) note = '铜丝表面 CuO 很少，插入乙醇几乎看不到变化：先在空气中灼烧变黑，再趁热插入。';
      else if (s.tempC < C.reduceMinC) note = '铜丝温度已偏低：CuO 与乙醇反应很慢、现象不明显；实验要求“趁热”插入。';
      else if (hadLamp) note = '已自动撤走酒精灯：先把铜丝移出火焰，再趁热插入乙醇。';
      else note = '趁热插入乙醇：观察铜丝由黑变红，并用手扇闻刺激性气味。';
      s.lastEvent = note;
      return { ok: true, note: note };
    }
    s.pos = 'air';
    note = '铜丝已移回空气中：可再次点燃酒精灯灼烧，重复实验。';
    s.lastEvent = note;
    return { ok: true, note: note };
  }

  function resetState(s, wireG) {
    var fresh = create({ wireG: wireG == null ? s.wireG : wireG });
    for (var k in fresh) if (Object.prototype.hasOwnProperty.call(fresh, k)) s[k] = fresh[k];
    return s;
  }

  function setWire(s, g) {
    var v = Number(g);
    if (!isFinite(v)) v = C.wireDefaultG;
    v = round(clamp(Math.round(v / C.wireStepG) * C.wireStepG, C.wireMinG, C.wireMaxG), 2);
    resetState(s, v);
    s.lastEvent = '已更换铜丝：m = ' + v.toFixed(2) + ' g，n(Cu) = ' + wireMmol(s).toFixed(2) + ' mmol，每轮最多生成乙醛 ' + wireMmol(s).toFixed(2) + ' mmol。';
    return s;
  }

  function step(s, dt) {
    dt = clamp(Number(dt) || 0, 0, 0.1);
    if (!dt) return s;
    s.t = round(s.t + dt, 3);
    var nCu = wireMmol(s);
    if (s.pos === 'air') {
      if (s.lampOn) {
        s.tempC += (C.flameC - s.tempC) * (1 - Math.exp(-dt / 0.85));
        if (s.tempC > C.oxidizeMinC && s.oxide < 1) {
          var f = clamp((s.tempC - C.oxidizeMinC) / (C.flameC - C.oxidizeMinC), 0, 1);
          var dOx = Math.min(1 - s.oxide, 0.62 * (0.25 + 0.75 * f) * dt);
          s.oxide += dOx;
          s.o2Mmol = s.o2Mmol + nCu * dOx / 2;
          if (s.oxide > 0.998) s.oxide = 1;
        }
      } else {
        s.tempC += (C.ambientC - s.tempC) * (1 - Math.exp(-dt / 2.2));
        if (s.tempC < C.ambientC + 0.5) s.tempC = C.ambientC;
      }
      return s;
    }
    if (s.tempC > C.ethanolBpC + 0.5) {
      var tau = s.tempC > 200 ? 1.4 : 2.0;
      s.tempC += (C.ethanolBpC - s.tempC) * (1 - Math.exp(-dt / tau));
    }
    if (s.oxide > 0 && s.tempC >= 100) {
      var kRed = 1.1 * clamp((s.tempC - 90) / 110, 0.2, 1);
      var dRed = Math.min(s.oxide, kRed * dt);
      if (dRed > 0) {
        s.oxide -= dRed;
        var made = nCu * dRed;
        s.acetaldehydeMmol += made;
        s.waterMmol += made;
        s.ethanolUsedMmol += made;
        s.dipYield += made;
        if (s.oxide < 0.004) s.oxide = 0;
      }
    }
    if (s.oxide === 0 && !s.cycleDone && s.dipFrom >= 0.25) {
      s.cycleDone = true;
      s.cycles += 1;
      s.runs.push({ n: s.cycles, wireG: s.wireG, from: round(s.dipFrom, 3), yieldMmol: round(s.dipYield, 3), t: s.t });
      s.lastEvent = '第 ' + s.cycles + ' 次循环完成：CuO 由覆盖 ' + Math.round(s.dipFrom * 100) + '% 还原为 Cu，本轮生成乙醛 ' + s.dipYield.toFixed(2) + ' mmol。';
    }
    return s;
  }

  function summary(s) {
    var ph = phaseOf(s);
    return '乙醇的催化氧化：铜丝 ' + s.wireG.toFixed(2) + ' g（n(Cu) ' + wireMmol(s).toFixed(2) + ' mmol）；阶段「' + PHASES[ph].label + '」；完成 ' + s.cycles + ' 次循环；累计乙醛 ' + s.acetaldehydeMmol.toFixed(2) + ' mmol；消耗 O₂ ' + s.o2Mmol.toFixed(2) + ' mmol；总反应 ' + EQ.overall;
  }

  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }

  var st = { m: null, raf: 0, timer: 0, last: 0, uiT: 0, phase: 0, visible: false, reduced: false, auto: false, autoTarget: 0, autoT: 0, rows: [], rowCount: 0, pulse: 0 };

  function init(root) {
    if (typeof document === 'undefined') return;
    var doc = document;
    function $(id) { return doc.getElementById(id); }
    if (!$('chem-oxid')) return;
    var T = root.LabTools || {};
    var canvas = $('oxCanvas');
    if (!canvas) return;
    st.m = create();
    st.reduced = false;
    try { st.reduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { st.reduced = false; }

    function cssVar(name, fallback) {
      try { var v = getComputedStyle(doc.documentElement).getPropertyValue(name).trim(); return v || fallback; } catch (e) { return fallback; }
    }
    function now() { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); }
    function setText(id, v) { var el = $(id); if (el && el.textContent !== v) el.textContent = v; }
    function panelVisible() {
      var p = $('chem-oxid');
      if (!p || p.style.display === 'none') return false;
      try { return getComputedStyle(p).display !== 'none'; } catch (e) { return true; }
    }
    function activeNow() {
      var m = st.m;
      return !!(st.auto || m.lampOn || m.pos === 'tube' || m.tempC > C.ambientC + 1);
    }

    function renderInfo() {
      var m = st.m, ph = phaseOf(m), info = PHASES[ph];
      setText('oxPhase', info.label);
      setText('oxTemp', Math.round(m.tempC) + ' °C');
      setText('oxCover', Math.round(m.oxide * 100) + ' %');
      setText('oxYield', m.acetaldehydeMmol.toFixed(2) + ' mmol');
      setText('oxCycles', m.cycles + ' 次');
      setText('oxTheory', wireMmol(m).toFixed(2) + ' mmol');
      if ($('oxTag')) { $('oxTag').textContent = info.label; $('oxTag').className = 'pill' + (ph === 'hot' || ph === 'reduced' ? ' ok' : (ph === 'heating' || ph === 'reducing' ? ' warn' : '')); }
      setText('oxPhen', info.hint);
      setText('oxHint', m.lastEvent || info.hint);
      if ($('oxLamp')) {
        $('oxLamp').textContent = m.lampOn ? '熄灭酒精灯' : '点燃酒精灯';
        $('oxLamp').setAttribute('aria-pressed', m.lampOn ? 'true' : 'false');
      }
      if ($('oxDip')) $('oxDip').textContent = m.pos === 'air' ? '趁热插入乙醇 →' : '← 移回空气中';
      if ($('oxAuto')) {
        $('oxAuto').textContent = st.auto ? '停止自动演示' : '自动演示 3 次';
        $('oxAuto').setAttribute('aria-pressed', st.auto ? 'true' : 'false');
      }
      if ($('oxMassLbl')) $('oxMassLbl').textContent = m.wireG.toFixed(2) + ' g · n(Cu) ' + wireMmol(m).toFixed(2) + ' mmol';
      if ($('oxMass') && String($('oxMass').value) !== String(m.wireG)) $('oxMass').value = String(m.wireG);
      if ($('oxTips')) $('oxTips').innerHTML = TIPS.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      var stepIdx = 0;
      if (m.cycles > 0) stepIdx = 4;
      else if (ph === 'heating' || ph === 'hot') stepIdx = 1;
      else if (ph === 'reducing') stepIdx = 2;
      else if (ph === 'reduced') stepIdx = 3;
      if (T.setFlow) T.setFlow('oxFlow', stepIdx, stepIdx);
      else {
        var steps = doc.querySelectorAll('#oxFlow .flow-step');
        Array.prototype.forEach.call(steps, function (el, i) { el.classList.toggle('done', i < stepIdx); el.classList.toggle('on', i === stepIdx); });
      }
      var rows = $('oxRows');
      if (rows) {
        if (!st.rows.length) rows.innerHTML = '<tr><td colspan="5" class="note">还没有记录：完成一次「灼烧变黑 → 插入乙醇变红」后自动记入</td></tr>';
        else rows.innerHTML = st.rows.slice(-8).map(function (r) {
          return '<tr><td>' + r.n + '</td><td>' + esc(r.wireG) + '</td><td>' + esc(r.cover) + '%</td><td>' + esc(r.yieldMmol) + '</td><td>' + esc(r.total) + '</td></tr>';
        }).join('');
      }
      setText('oxCount', st.rows.length + ' 条');
    }

    function syncCycleRow() {
      var m = st.m;
      while (st.rowCount < m.runs.length) {
        var r = m.runs[st.rowCount];
        st.rows.push({ n: st.rows.length + 1, wireG: r.wireG.toFixed(2), cover: Math.round(r.from * 100), yieldMmol: r.yieldMmol.toFixed(2), total: m.acetaldehydeMmol.toFixed(2) });
        st.rowCount += 1;
        pulseArt();
      }
    }

    function pulseArt() {
      if (st.reduced) return;
      var el = $('oxArt');
      if (!el) return;
      el.classList.remove('ox-pulse');
      void el.offsetWidth;
      el.classList.add('ox-pulse');
      if (st.pulse) clearTimeout(st.pulse);
      st.pulse = setTimeout(function () { el.classList.remove('ox-pulse'); st.pulse = 0; }, 780);
    }

    function draw() {
      var panel = $('chem-oxid');
      if (!canvas || !panel || panel.style.display === 'none') return;
      var size = T.fitCanvas ? T.fitCanvas(canvas) : { w: canvas.clientWidth || 640, h: canvas.clientHeight || 360 };
      var w = size.w, h = size.h, ctx = canvas.getContext('2d');
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      var m = st.m, ph = phaseOf(m);
      var text = cssVar('--text', '#dce8ef'), muted = cssVar('--muted', '#8fb0b8'), accent = cssVar('--acc', '#5fc8e8');
      var k = Math.max(0.62, Math.min(w / 640, h / 360));
      var boil = (h - 30) / k;
      var floorY = h - 22;
      var lampCx = w * 0.26, tubeCx = w * 0.72;
      var flick = st.reduced ? 1 : (0.93 + 0.07 * Math.sin(st.phase * 9) + 0.03 * Math.sin(st.phase * 23));
      var lampBodyH = 46 * k, lampBodyW = 78 * k;
      var wickTop = floorY - lampBodyH * 2.06 * k;
      var flameH = 58 * k * flick;
      var wireX, wireY;
      var liqTop = floorY - 168 * k + 56 * k;

      ctx.save();
      ctx.strokeStyle = 'rgba(140,170,190,.3)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(12, floorY); ctx.lineTo(w - 12, floorY); ctx.stroke();
      ctx.restore();

      function drawFlame(cx, by, fh) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,170,60,.8)';
        ctx.shadowBlur = 24 * k;
        ctx.beginPath();
        ctx.moveTo(cx, by - fh);
        ctx.bezierCurveTo(cx + fh * 0.52, by - fh * 0.5, cx + fh * 0.34, by, cx, by);
        ctx.bezierCurveTo(cx - fh * 0.34, by, cx - fh * 0.52, by - fh * 0.5, cx, by - fh);
        ctx.fillStyle = 'rgba(255,150,44,.88)';
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.moveTo(cx, by - fh * 0.62);
        ctx.bezierCurveTo(cx + fh * 0.3, by - fh * 0.32, cx + fh * 0.2, by - 2, cx, by - 2);
        ctx.bezierCurveTo(cx - fh * 0.2, by - 2, cx - fh * 0.3, by - fh * 0.32, cx, by - fh * 0.62);
        ctx.fillStyle = 'rgba(255,236,160,.92)';
        ctx.fill();
        ctx.restore();
      }

      function drawLamp(cx, base) {
        var bw = lampBodyW, bh = lampBodyH;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - bw * 0.17, base - bh * 2.0);
        ctx.lineTo(cx - bw * 0.19, base - bh * 0.95);
        ctx.quadraticCurveTo(cx - bw * 0.52, base - bh * 0.8, cx - bw * 0.5, base - bh * 0.18);
        ctx.quadraticCurveTo(cx - bw * 0.48, base, cx - bw * 0.22, base);
        ctx.lineTo(cx + bw * 0.22, base);
        ctx.quadraticCurveTo(cx + bw * 0.48, base, cx + bw * 0.5, base - bh * 0.18);
        ctx.quadraticCurveTo(cx + bw * 0.52, base - bh * 0.8, cx + bw * 0.19, base - bh * 0.95);
        ctx.lineTo(cx + bw * 0.17, base - bh * 2.0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(110,160,195,.2)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,200,220,.78)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - bw * 0.44, base - bh * 0.42);
        ctx.lineTo(cx + bw * 0.44, base - bh * 0.42);
        ctx.lineTo(cx + bw * 0.47, base - bh * 0.2);
        ctx.lineTo(cx - bw * 0.47, base - bh * 0.2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(120,190,230,.26)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(190,220,235,.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, base - bh * 2.0);
        ctx.lineTo(cx, base - bh * 2.32);
        ctx.stroke();
        if (m.lampOn) drawFlame(cx, base - bh * 2.4, flameH);
        ctx.fillStyle = muted;
        ctx.font = (11 * Math.min(1.15, k) + 1) + 'px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('酒精灯', cx, base + 15);
        ctx.restore();
      }

      function drawTube(cx, base) {
        var tw = 62 * k, th = 168 * k, x = cx - tw / 2, ty = base - th, r = 16 * k;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x, ty);
        ctx.lineTo(x, base - r);
        ctx.quadraticCurveTo(x, base, x + r, base);
        ctx.lineTo(x + tw - r, base);
        ctx.quadraticCurveTo(x + tw, base, x + tw, base - r);
        ctx.lineTo(x + tw, ty);
        ctx.strokeStyle = 'rgba(160,200,220,.78)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, ty, tw / 2, 5 * k, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(190,220,235,.7)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        var lt = ty + 56 * k;
        var hasAldehyde = m.acetaldehydeMmol > 0.05;
        ctx.beginPath();
        ctx.moveTo(x + 3, lt);
        ctx.lineTo(x + 3, base - r);
        ctx.quadraticCurveTo(x + 3, base - 3, x + r, base - 3);
        ctx.lineTo(x + tw - r, base - 3);
        ctx.quadraticCurveTo(x + tw - 3, base - 3, x + tw - 3, base - r);
        ctx.lineTo(x + tw - 3, lt);
        ctx.closePath();
        ctx.fillStyle = hasAldehyde ? 'rgba(214,190,110,.22)' : 'rgba(110,190,225,.2)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + 3, lt);
        ctx.lineTo(x + tw - 3, lt);
        ctx.strokeStyle = 'rgba(190,225,240,.6)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (m.pos === 'tube' && m.oxide > 0.02 && m.tempC > 95) {
          for (var i = 0; i < 6; i++) {
            var bx = cx + ((i % 3) - 1) * 13 * k + Math.sin(st.phase * 3 + i) * 3 * k;
            var by = base - 16 * k - (((st.phase * (26 + i * 4) + i * 21) % Math.max(46, 96 * k)));
            ctx.beginPath();
            ctx.arc(bx, by, (2 + (i % 3)) * k * 0.8, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(230,248,255,.62)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        }
        if (hasAldehyde && m.pos === 'tube') {
          for (var j = 0; j < 3; j++) {
            ctx.beginPath();
            var sx = cx - 14 * k + j * 14 * k, sy = ty - 12 * k;
            ctx.moveTo(sx, sy);
            for (var q = 1; q <= 6; q++) ctx.lineTo(sx + Math.sin(st.phase * 4 + q * 1.1 + j) * 5 * k, sy - q * 6 * k);
            ctx.strokeStyle = 'rgba(255,220,150,' + (0.22 + 0.12 * j) + ')';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255,220,150,.85)';
          ctx.font = 'bold ' + (11 * Math.min(1.15, k)) + 'px "Microsoft YaHei", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('刺激性气味', cx, ty - 52 * k);
        }
        ctx.fillStyle = muted;
        ctx.font = (11 * Math.min(1.15, k) + 1) + 'px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('乙醇', cx, base + 15);
        ctx.restore();
      }

      function drawWire(cx, cy) {
        var ox = clamp(m.oxide, 0, 1);
        var cr = Math.round(205 + (34 - 205) * ox);
        var cg = Math.round(112 + (30 - 112) * ox);
        var cb = Math.round(60 + (28 - 60) * ox);
        var hot = clamp((m.tempC - 320) / 200, 0, 1);
        ctx.save();
        ctx.strokeStyle = 'rgb(' + cr + ',' + cg + ',' + cb + ')';
        ctx.lineWidth = 4.6 * k;
        ctx.lineCap = 'round';
        if (hot > 0) { ctx.shadowColor = 'rgba(255,120,40,' + (0.5 * hot) + ')'; ctx.shadowBlur = 16 * k * hot; }
        ctx.beginPath();
        ctx.moveTo(cx, cy - 24 * k);
        ctx.lineTo(cx, 10);
        ctx.stroke();
        for (var i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy - 20 * k + i * 9.5 * k, 21 * k, 6 * k, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = 'rgba(214,230,242,.8)';
        ctx.font = '11px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('铜丝', Math.min(w - 34, cx + 30 * k), Math.max(16, cy - 30 * k));
      }

      drawLamp(lampCx, floorY);
      drawTube(tubeCx, floorY);
      if (m.pos === 'air') {
        wireX = lampCx;
        wireY = m.lampOn ? (wickTop - flameH * 0.35) : (floorY - lampBodyH * 2.5 * k);
      } else {
        wireX = tubeCx;
        wireY = liqTop + 66 * k;
      }
      drawWire(wireX, wireY);

      ctx.save();
      ctx.fillStyle = muted;
      ctx.font = '11.5px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('实验阶段：' + PHASES[ph].label, 12, 18);
      ctx.textAlign = 'right';
      ctx.fillStyle = m.tempC >= 440 ? '#ffb067' : (m.tempC >= 100 ? '#ffd08a' : muted);
      ctx.fillText('铜丝 ' + Math.round(m.tempC) + ' °C · CuO ' + Math.round(m.oxide * 100) + '%', w - 12, 18);
      ctx.restore();
    }

    function autoStep(d) {
      var m = st.m, ph = phaseOf(m);
      st.autoT += d;
      if (ph === 'ready' || ph === 'cooling') {
        if (!m.lampOn) { setLamp(m, true); m.lastEvent = '自动演示：点燃酒精灯，灼烧铜丝至完全变黑。'; st.autoT = 0; }
      } else if (ph === 'heating') {
        if (!m.lampOn) { setLamp(m, true); }
      } else if (ph === 'hot') {
        if (st.autoT > 0.5) { setPos(m, 'tube'); st.autoT = 0; }
      } else if (ph === 'reducing') {
        st.autoT = 0;
      } else if (ph === 'reduced') {
        if (st.autoT > 1.1) {
          if (m.cycles < st.autoTarget) { setPos(m, 'air'); st.autoT = 0; }
          else { st.auto = false; st.autoT = 0; m.lastEvent = '自动演示完成：共完成 ' + m.cycles + ' 次循环，累计乙醛 ' + m.acetaldehydeMmol.toFixed(2) + ' mmol。'; renderInfo(); }
        }
      } else if (ph === 'dipped') {
        st.auto = false;
      }
    }

    function advance(elapsed) {
      var rest = clamp(elapsed / 1000, 0, 0.5);
      while (rest > 0) {
        var d = Math.min(0.1, rest);
        step(st.m, d);
        if (st.auto) autoStep(d);
        rest -= d;
      }
    }

    function stopLoop() {
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
      if (st.timer) { clearInterval(st.timer); st.timer = 0; }
    }

    function tick(ts) {
      st.raf = 0;
      if (!st.visible) return;
      var t = ts || now();
      var dt = Math.max(0, t - st.last);
      st.last = t;
      st.phase = (st.phase + Math.min(0.1, dt / 1000)) % 1000;
      advance(dt);
      syncCycleRow();
      draw();
      if (st.uiT === 0 || t - st.uiT > 90) { st.uiT = t; renderInfo(); }
      if (activeNow()) st.raf = requestAnimationFrame(tick);
      else { st.uiT = 0; renderInfo(); draw(); }
    }

    function timerTick() {
      if (!st.visible) { stopLoop(); return; }
      var t = now();
      var dt = Math.max(0, t - st.last);
      st.last = t;
      advance(dt);
      syncCycleRow();
      renderInfo();
      draw();
      if (!activeNow()) stopLoop();
    }

    function ensureLoop() {
      if (!st.visible) return;
      if (st.reduced) {
        if (st.timer || !activeNow()) return;
        st.last = now();
        st.timer = setInterval(timerTick, 250);
        return;
      }
      if (st.raf || !activeNow()) return;
      st.last = now();
      st.raf = requestAnimationFrame(tick);
    }

    function afterAction() {
      syncCycleRow();
      renderInfo();
      draw();
      if (activeNow()) ensureLoop();
      else stopLoop();
    }

    function onLamp() {
      var m = st.m;
      var r = setLamp(m, !m.lampOn);
      if (!r.ok) m.lastEvent = r.reason;
      else m.lastEvent = m.lampOn ? '酒精灯已点燃：用外焰灼烧铜丝至完全变黑。' : '酒精灯已熄灭：观察铜丝是否仍为黑色（CuO）。';
      if (st.auto && !m.lampOn) st.auto = false;
      afterAction();
    }

    function onDip() {
      var m = st.m;
      var r = setPos(m, m.pos === 'air' ? 'tube' : 'air');
      if (r.ok && r.note) m.lastEvent = r.note;
      if (m.pos === 'tube' && st.auto) st.auto = false;
      afterAction();
    }

    function onAuto() {
      var m = st.m;
      st.auto = !st.auto;
      if (st.auto) {
        if (m.pos === 'tube') setPos(m, 'air');
        st.autoTarget = m.cycles + 3;
        st.autoT = 0;
        m.lastEvent = '自动演示：灼烧变黑 → 趁热插入乙醇 → 变红，连续 3 次。';
      } else {
        m.lastEvent = '已停止自动演示。';
      }
      afterAction();
    }

    function onReset() {
      var g = st.m.wireG;
      st.m = create({ wireG: g });
      st.auto = false; st.autoT = 0; st.rows = []; st.rowCount = 0;
      stopLoop();
      renderInfo();
      draw();
    }

    function onMass() {
      var el = $('oxMass');
      if (!el) return;
      setWire(st.m, Number(el.value));
      st.auto = false; st.autoT = 0; st.rows = []; st.rowCount = 0;
      stopLoop();
      renderInfo();
      draw();
    }

    function saveRecord() {
      var m = st.m;
      var sum = summary(m);
      if (!st.rows.length) {
        st.rows.push({ n: 1, wireG: m.wireG.toFixed(2), cover: Math.round(m.dipFrom * 100), yieldMmol: m.dipYield.toFixed(2), total: m.acetaldehydeMmol.toFixed(2) });
      }
      if (root.LabNotebook && root.LabNotebook.add) root.LabNotebook.add({ lab: '化学', experiment: '乙醇的催化氧化', summary: sum });
      if (root.LabDataBridge && root.LabDataBridge.record3D) root.LabDataBridge.record3D({ source: 'chem-oxid', subject: 'chem', stationId: 'bench', experiment: '乙醇的催化氧化', summary: sum });
      m.lastEvent = '已保存到记录本并写入全真数据桥（化学台）。';
      renderInfo();
    }

    function exportCsv() {
      if (!st.rows.length) {
        st.m.lastEvent = '暂无数据：完成一次「灼烧变黑 → 插入乙醇变红」循环后可导出 CSV。';
        renderInfo();
        return;
      }
      var lines = ['序号,铜丝质量/g,本轮CuO覆盖率/%,本轮乙醛/mmol,累计乙醛/mmol'];
      st.rows.forEach(function (r) { lines.push([r.n, r.wireG, r.cover, r.yieldMmol, r.total].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',')); });
      if (T.downloadCsv) T.downloadCsv('乙醇的催化氧化-实验记录.csv', lines);
    }

    if ($('oxLamp')) $('oxLamp').addEventListener('click', onLamp);
    if ($('oxDip')) $('oxDip').addEventListener('click', onDip);
    if ($('oxAuto')) $('oxAuto').addEventListener('click', onAuto);
    if ($('oxReset')) $('oxReset').addEventListener('click', onReset);
    if ($('oxMass')) $('oxMass').addEventListener('input', onMass);
    if ($('oxSave')) $('oxSave').addEventListener('click', saveRecord);
    if ($('oxCsv')) $('oxCsv').addEventListener('click', exportCsv);
    if ($('oxCanvas')) {
      var oxc = $('oxCanvas');
      oxc.tabIndex = 0;
      oxc.setAttribute('aria-label', '乙醇催化氧化动态示意：酒精灯、螺旋铜丝与乙醇试管；按右方向键推进一步（点燃→趁热插入→移回空气），左方向键复位');
      oxc.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        if (e.key === 'ArrowLeft') { onReset(); return; }
        var m = st.m;
        if (m.pos === 'tube') onDip();
        else if (!m.lampOn) onLamp();
        else onDip();
      });
    }
    root.addEventListener('resize', function () { if (st.visible) draw(); });
    root.ChemOxid.onShow = function () { st.visible = true; st.uiT = 0; renderInfo(); draw(); ensureLoop(); };
    root.ChemOxid.onHide = function () { st.visible = false; st.auto = false; stopLoop(); };
    root.ChemOxid.state = st;
    root.ChemOxid.draw = draw;
    root.ChemOxid.resetAll = onReset;
    if ($('chem-oxid') && $('chem-oxid').style.display !== 'none') root.ChemOxid.onShow();
  }

  return {
    version: VERSION,
    C: C,
    EQ: EQ,
    PHASES: PHASES,
    TIPS: TIPS,
    create: create,
    wireMmol: wireMmol,
    phaseOf: phaseOf,
    setLamp: setLamp,
    setPos: setPos,
    setWire: setWire,
    step: step,
    summary: summary,
    resetState: resetState,
    init: init
  };
});
