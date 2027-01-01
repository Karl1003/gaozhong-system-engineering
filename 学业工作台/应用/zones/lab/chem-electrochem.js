(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.ChemElectrochem = factory(); if (root.ChemElectrochem && root.ChemElectrochem.init) root.ChemElectrochem.init(root); }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var VERSION = '1.1.0';
  var CELLS = [
    {
      key: 'zn-h2so4', type: 'galvanic', short: 'Zn—Cu 稀硫酸', name: '锌铜原电池（稀硫酸）',
      left: { el: 'Zn', label: 'Zn 锌片', color: '#b7c4d2', role: '负极（阳极）', sign: '−' },
      right: { el: 'Cu', label: 'Cu 铜片', color: '#c77a4b', role: '正极（阴极）', sign: '+' },
      twoChamber: false, solutionColor: 'rgba(168,205,225,.26)', solutionName: '稀硫酸',
      voltage: 0.76, voltageLabel: '0.76 V（教学示意）', powerLabel: '—',
      anodeEq: 'Zn − 2e⁻ → Zn²⁺', cathodeEq: '2H⁺ + 2e⁻ → H₂↑', overall: 'Zn + 2H⁺ → Zn²⁺ + H₂↑',
      electron: 'Zn（负极）→ 导线 → Cu（正极）', ion: 'H⁺ 移向 Cu 极（正极）；SO₄²⁻ 移向 Zn 极（负极）',
      phenomenon: '锌片逐渐溶解变薄；铜片表面产生气泡（H₂）；溶液温度升高。铜片本身不消耗。',
      leftObs: '锌片溶解', rightObs: 'Cu 表面产生 H₂ 气泡', deposit: 'none', bubbles: 'cathode', fade: false,
      tips: ['活泼金属做负极：Zn 失电子被氧化；较不活泼金属或石墨做正极。', '电子只在导线中流动，不进入电解质溶液；溶液中靠离子定向移动导电。', '溶液中的 H⁺ 在 Cu 表面得电子生成 H₂，不是 Cu 失电子。']
    },
    {
      key: 'zn-cuso4', type: 'galvanic', short: 'Zn—Cu 双液（CuSO₄）', name: '锌铜双液原电池（盐桥）',
      left: { el: 'Zn', label: 'Zn 锌片', color: '#b7c4d2', role: '负极（阳极）', sign: '−' },
      right: { el: 'Cu', label: 'Cu 铜片', color: '#c77a4b', role: '正极（阴极）', sign: '+' },
      twoChamber: true, solutionColorLeft: 'rgba(190,214,228,.18)', solutionColorRight: 'rgba(47,130,220,.34)',
      solutionName: '左杯 ZnSO₄ · 右杯 CuSO₄', voltage: 1.10, voltageLabel: '1.10 V（教学示意）', powerLabel: '—',
      anodeEq: 'Zn − 2e⁻ → Zn²⁺', cathodeEq: 'Cu²⁺ + 2e⁻ → Cu', overall: 'Zn + Cu²⁺ → Zn²⁺ + Cu',
      electron: 'Zn（负极）→ 导线 → Cu（正极）', ion: '阳离子移向 Cu 极（正极），阴离子移向 Zn 极（负极）；盐桥中 K⁺ 进入 CuSO₄ 杯、Cl⁻ 进入 ZnSO₄ 杯',
      phenomenon: '锌片逐渐溶解；铜片表面析出红色固体 Cu；右杯蓝色 CuSO₄ 溶液逐渐变浅。盐桥维持两杯电中性。',
      leftObs: '锌片溶解', rightObs: 'Cu 表面析出红色 Cu', deposit: 'cathode', bubbles: 'none', fade: true,
      tips: ['盐桥作用：形成闭合回路，并平衡两杯中的电荷，避免溶液直接混合。', '正极反应是 Cu²⁺ 得电子析出 Cu，不是 H⁺ 得电子。', '两电极材料可以相同或不同，但负极金属必须比正极活泼（本题 Zn > Cu）。']
    },
    {
      key: 'cucl2-electrolysis', type: 'electrolytic', short: '电解 CuCl₂', name: '电解 CuCl₂ 溶液（惰性电极）',
      left: { el: 'C', label: 'C 石墨（阳极）', color: '#3d444d', role: '阳极（氧化）', sign: '+' },
      right: { el: 'C', label: 'C 石墨（阴极）', color: '#3d444d', role: '阴极（还原）', sign: '−' },
      twoChamber: false, solutionColor: 'rgba(32,158,132,.30)', solutionName: 'CuCl₂ 溶液',
      voltage: 0, voltageLabel: '外接直流电源', powerLabel: '直流电源',
      anodeEq: '2Cl⁻ − 2e⁻ → Cl₂↑', cathodeEq: 'Cu²⁺ + 2e⁻ → Cu', overall: 'CuCl₂ —电解→ Cu + Cl₂↑',
      electron: '阳极 → 电源正极；电源负极 → 阴极', ion: 'Cu²⁺ 移向阴极（右）；Cl⁻ 移向阳极（左）',
      phenomenon: '阳极（左）产生刺激性气味气体 Cl₂，能使湿润淀粉 KI 试纸变蓝；阴极（右）析出红色固体 Cu；蓝绿色溶液逐渐变浅。',
      leftObs: '阳极：Cl₂ 气泡', rightObs: '阴极：析出红色 Cu', deposit: 'cathode', bubbles: 'anode', fade: true,
      tips: ['电解池：阳极接电源正极、发生氧化反应；阴极接电源负极、发生还原反应。', '阴离子 Cl⁻ 在阳极失电子；阳离子 Cu²⁺ 在阴极得电子。', 'CuCl₂ 溶液颜色来自 Cu²⁺，铜离子浓度减小，溶液颜色变浅。']
    },
    {
      key: 'nacl-electrolysis', type: 'electrolytic', short: '电解饱和食盐水', name: '电解饱和食盐水（氯碱）',
      left: { el: 'C', label: 'C 石墨（阳极）', color: '#3d444d', role: '阳极（氧化）', sign: '+' },
      right: { el: 'C', label: 'C 石墨（阴极）', color: '#3d444d', role: '阴极（还原）', sign: '−' },
      twoChamber: false, solutionColor: 'rgba(180,214,225,.20)', solutionName: '饱和 NaCl 溶液',
      voltage: 0, voltageLabel: '外接直流电源', powerLabel: '直流电源',
      anodeEq: '2Cl⁻ − 2e⁻ → Cl₂↑', cathodeEq: '2H₂O + 2e⁻ → H₂↑ + 2OH⁻', overall: '2NaCl + 2H₂O —电解→ 2NaOH + H₂↑ + Cl₂↑',
      electron: '阳极 → 电源正极；电源负极 → 阴极', ion: 'Cl⁻ 移向阳极（左）；Na⁺、H⁺ 移向阴极（右）',
      phenomenon: '两极均有气泡：阳极（左）产生刺激性气味 Cl₂，阴极（右）产生 H₂；阴极附近滴入酚酞变红（生成 NaOH）。',
      leftObs: '阳极：Cl₂ 气泡', rightObs: '阴极：H₂ 气泡 + OH⁻', deposit: 'none', bubbles: 'both', fade: false,
      tips: ['阴极上是 H₂O 中的 H⁺ 得电子，不是 Na⁺ 得电子（Na⁺ 不放电）。', '阴极生成 OH⁻，附近溶液碱性增强，酚酞变红。', '切记“阳氧阴还”：阳极阴离子失电子，阴极阳离子（或水）得电子。']
    }
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function cellList() { return CELLS.map(function (c) { return { key: c.key, type: c.type, short: c.short, name: c.name, voltage: c.voltage, voltageLabel: c.voltageLabel }; }); }
  function getCell(key) { for (var i = 0; i < CELLS.length; i++) if (CELLS[i].key === key) return clone(CELLS[i]); return clone(CELLS[0]); }
  function isElectrolytic(c) { return c.type === 'electrolytic'; }
  function roleOf(c) { return { left: c.left.role, right: c.right.role, leftSign: c.left.sign, rightSign: c.right.sign }; }
  function cellSummary(c) {
    return c.name + '：' + c.overall + '；阳极/负极反应 ' + c.anodeEq + '；阴极/正极反应 ' + c.cathodeEq + '；电子流向 ' + c.electron + '；现象 ' + c.phenomenon;
  }
  function validateCell(c) {
    var errors = [];
    if (!c || !c.key) errors.push('缺少 key');
    else {
      if (!c.anodeEq) errors.push('缺少阳极/负极反应');
      if (!c.cathodeEq) errors.push('缺少阴极/正极反应');
      if (!c.overall) errors.push('缺少总反应');
      if (!c.electron) errors.push('缺少电子流向');
      if (!c.ion) errors.push('缺少离子迁移');
      if (c.type === 'galvanic' && !(c.voltage > 0)) errors.push('原电池缺少正电压');
      if (c.type === 'electrolytic' && c.voltage !== 0) errors.push('电解池不应有原电池电压');
    }
    return { ok: errors.length === 0, errors: errors };
  }
  function cellByType(type) { return CELLS.filter(function (c) { return c.type === type; }).map(function (c) { return c.key; }); }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }

  var st = { idx: 0, on: false, phase: 0, raf: 0, rows: [], lastCell: null };

  function init(root) {
    if (typeof document === 'undefined') return;
    var doc = document;
    function $(id) { return doc.getElementById(id); }
    if (!$('chem-electrochem')) return;
    var T = root.LabTools || {};
    var canvas = $('ecCanvas');
    if (!canvas) return;

    function cssVar(name, fallback) {
      try { var v = getComputedStyle(doc.documentElement).getPropertyValue(name).trim(); return v || fallback; } catch (e) { return fallback; }
    }
    function cell() { return CELLS[st.idx]; }

    function renderChips() {
      var host = $('ecChips');
      if (!host) return;
      host.innerHTML = CELLS.map(function (c, i) {
        return '<button type="button" class="ec-chip' + (i === st.idx ? ' on' : '') + '" data-ec="' + esc(c.key) + '" aria-pressed="' + (i === st.idx ? 'true' : 'false') + '">' + esc(c.short) + '</button>';
      }).join('');
    }

    function renderInfo() {
      var c = cell();
      var on = st.on;
      var electrolytic = isElectrolytic(c);
      var stateText = on ? (electrolytic ? '电解进行中' : '放电中') : (electrolytic ? '电源未接通' : '回路未闭合');
      var tagText = on ? (electrolytic ? '电解中' : '放电中') : '待接通';
      if ($('ecType')) $('ecType').textContent = electrolytic ? '电解池（电能→化学能）' : '原电池（化学能→电能）';
      if ($('ecElectron')) $('ecElectron').textContent = on ? c.electron : '未形成闭合回路';
      if ($('ecVoltage')) $('ecVoltage').textContent = c.voltageLabel || c.powerLabel;
      if ($('ecState')) $('ecState').textContent = stateText;
      if ($('ecTag')) { $('ecTag').textContent = tagText; $('ecTag').className = 'pill' + (on ? (electrolytic ? ' warn' : ' ok') : ''); }
      if ($('ecName')) $('ecName').textContent = c.name;
      if ($('ecPhen')) $('ecPhen').textContent = on ? c.phenomenon : (electrolytic ? '电源未接通：电极表面暂无气泡/析出。接通电源后观察两极现象。' : '回路未闭合：导线中没有电子定向移动，电极表面暂无变化。闭合回路后观察现象。');
      if ($('ecOverall')) $('ecOverall').textContent = '总反应：' + c.overall;
      if ($('ecIon')) $('ecIon').textContent = '离子迁移：' + c.ion;
      if ($('ecAnodeEq')) $('ecAnodeEq').textContent = c.anodeEq;
      if ($('ecCathodeEq')) $('ecCathodeEq').textContent = c.cathodeEq;
      if ($('ecTotalEq')) $('ecTotalEq').textContent = c.overall;
      if ($('ecHint')) $('ecHint').textContent = (c.voltageLabel ? c.voltageLabel : c.powerLabel) + ' · ' + (electrolytic ? '阳极接电源正极，阴极接电源负极。' : '较活泼金属作负极，电子由负极经导线流向正极。');
      if ($('ecToggle')) {
        $('ecToggle').textContent = on ? (electrolytic ? '切断电源' : '断开回路') : (electrolytic ? '接通电源' : '闭合回路');
        $('ecToggle').setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if ($('ecTips')) {
        $('ecTips').innerHTML = c.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
      }
      var steps = doc.querySelectorAll('#ecFlow .flow-step');
      var active = !on ? 0 : (electrolytic ? 3 : 2);
      Array.prototype.forEach.call(steps, function (el, i) { el.classList.toggle('done', i < active); el.classList.toggle('on', i === active); });
      var rows = $('ecRows');
      if (rows) {
        if (!st.rows.length) rows.innerHTML = '<tr><td colspan="5" class="note">还没有记录：接通回路后点“保存到记录本”或“导出 CSV”</td></tr>';
        else rows.innerHTML = st.rows.slice(0, 8).map(function (r) {
          return '<tr><td>' + r.n + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.type) + '</td><td>' + esc(r.overall) + '</td><td>' + esc(r.note) + '</td></tr>';
        }).join('');
      }
      if ($('ecCount')) $('ecCount').textContent = st.rows.length + ' 条';
      draw();
    }

    function draw() {
      if (!canvas || !doc.getElementById('chem-electrochem') || getComputedStyle(doc.getElementById('chem-electrochem')).display === 'none') return;
      var size = T.fitCanvas ? T.fitCanvas(canvas) : { w: canvas.clientWidth || 640, h: canvas.clientHeight || 340 };
      var w = size.w, h = size.h, ctx = canvas.getContext('2d');
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      var c = cell(), on = st.on, t = st.phase;
      var text = cssVar('--text', '#dce8ef'), muted = cssVar('--muted', '#8fb0b8'), accent = cssVar('--acc', '#5fc8e8');
      var grid = 'rgba(130,175,200,.22)', wire = '#9db4c8';
      var top = 110, bottom = h - 28;
      var bw = c.twoChamber ? Math.min(w * 0.36, 218) : Math.min(w * 0.62, 420);
      var bh = Math.max(122, bottom - top);

      function roundRect(x, y, rw, rh, r) {
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, rw, rh, r); else ctx.rect(x, y, rw, rh);
      }
      function drawBeaker(cx, color, name) {
        var x1 = cx - bw / 2, x2 = cx + bw / 2, liquidTop = top + 46;
        ctx.save();
        ctx.fillStyle = color; ctx.fillRect(x1 + 3, liquidTop, bw - 6, bottom - liquidTop - 5);
        ctx.strokeStyle = 'rgba(155,190,212,.72)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x1, top); ctx.lineTo(x1, bottom - 10); ctx.quadraticCurveTo(x1, bottom, x1 + 12, bottom); ctx.lineTo(x2 - 12, bottom); ctx.quadraticCurveTo(x2, bottom, x2, bottom - 10); ctx.lineTo(x2, top); ctx.stroke();
        ctx.strokeStyle = 'rgba(155,190,212,.35)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x1 + 8, liquidTop); ctx.lineTo(x2 - 8, liquidTop); ctx.stroke();
        ctx.fillStyle = muted; ctx.font = '11px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(name, cx, bottom + 15);
        ctx.restore();
      }
      function drawElectrode(cx, el) {
        var left = el === c.left;
        var e = left ? c.left : c.right;
        var ex = cx + (left ? -bw * 0.25 : bw * 0.25);
        var ey = top - 42, eh = bh + 22;
        ctx.save();
        ctx.fillStyle = e.color; ctx.strokeStyle = 'rgba(230,240,250,.55)'; ctx.lineWidth = 1.3;
        roundRect(ex - 6, ey, 12, eh, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = text; ctx.font = 'bold 12px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(e.label, ex, top - 50);
        ctx.fillStyle = left ? '#7fe0c4' : '#ffd08a'; ctx.font = '11px "Microsoft YaHei", sans-serif';
        ctx.fillText(e.role + ' ' + e.sign, ex, top - 36);
        ctx.restore();
        return { x: ex, yTop: ey };
      }
      function drawMeterOrBattery(cx, cy) {
        if (isElectrolytic(c)) {
          ctx.save();
          ctx.strokeStyle = wire; ctx.lineWidth = 2; ctx.fillStyle = '#1b2b3a';
          ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(230,240,250,.75)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(cx - 9, cy - 4); ctx.lineTo(cx + 9, cy - 4); ctx.moveTo(cx - 5, cy + 4); ctx.lineTo(cx + 5, cy + 4); ctx.stroke();
          ctx.fillStyle = text; ctx.font = '10px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('+', cx - 11, cy - 9); ctx.fillText('−', cx + 11, cy - 9);
          ctx.fillText('电源', cx, cy + 33);
          ctx.restore();
        } else {
          ctx.save();
          ctx.strokeStyle = wire; ctx.lineWidth = 2; ctx.fillStyle = '#142332';
          ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = accent; ctx.font = 'bold 13px Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('V', cx, cy + 1); ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = text; ctx.font = '10px "Microsoft YaHei", sans-serif';
          ctx.fillText(c.voltage.toFixed(2) + ' V', cx, cy - 25);
          ctx.restore();
        }
      }
      function drawWirePath(points, hasSwitch, meterAt) {
        ctx.save();
        ctx.strokeStyle = wire; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
        for (var i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
        ctx.stroke();
        if (hasSwitch) {
          var rightX = points[points.length - 1][0];
          var sx = rightX - 26;
          var sy = 36; var gap = 15;
          ctx.strokeStyle = 'rgba(10,18,26,.95)'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(sx - gap, sy); ctx.lineTo(sx + gap, sy); ctx.stroke();
          ctx.strokeStyle = wire; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(sx - gap, sy);
          if (on) ctx.lineTo(sx + gap, sy); else ctx.lineTo(sx + gap * 0.65, sy - 11);
          ctx.stroke();
          ctx.fillStyle = muted; ctx.font = '10px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(on ? '闭合' : '断开', sx, sy + 15);
        }
        if (meterAt) drawMeterOrBattery(meterAt[0], meterAt[1]);
        if (on) {
          var segs = [], total = 0, i2;
          for (i2 = 1; i2 < points.length; i2++) { var dx = points[i2][0] - points[i2 - 1][0], dy = points[i2][1] - points[i2 - 1][1]; var len = Math.hypot(dx, dy); segs.push({ x: points[i2 - 1][0], y: points[i2 - 1][1], dx: dx, dy: dy, len: len }); total += len; }
          for (i2 = 0; i2 < 6; i2++) {
            var p = ((t * 0.16 + i2 / 6) % 1) * total, acc = 0;
            for (var j = 0; j < segs.length; j++) { if (p <= acc + segs[j].len || j === segs.length - 1) { var f = segs[j].len ? (p - acc) / segs[j].len : 0; f = Math.max(0, Math.min(1, f)); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(segs[j].x + segs[j].dx * f, segs[j].y + segs[j].dy * f, 3.2, 0, Math.PI * 2); ctx.fill(); break; } acc += segs[j].len; }
          }
          ctx.fillStyle = '#ffe066'; ctx.font = '11px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('e⁻ →', w / 2 + 66, 18);
        }
        ctx.restore();
      }
      function drawBubble(x, y, r, alpha) {
        ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = '#e8f7ff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      function drawBubbles(electrodeX, kind, phase) {
        if (!on) return;
        var count = kind === 'both' ? 8 : 6;
        for (var i = 0; i < count; i++) {
          var yy = bottom - 14 - (((phase * (kind === 'both' ? 26 : 34) + i * 19) % Math.max(50, bh - 50)));
          var side = (i % 2 ? 1 : -1);
          var xx = electrodeX + side * (9 + (i % 3) * 4);
          drawBubble(xx, yy, 2 + (i % 3), 0.45 + (i % 2) * 0.25);
        }
      }
      function drawDeposit(electrodeX) {
        if (!on || c.deposit !== 'cathode') return;
        var amount = Math.min(5, 0.8 + (st.phase % 10) * 0.12);
        ctx.save(); ctx.fillStyle = '#d9794a'; ctx.beginPath(); ctx.ellipse(electrodeX, bottom - 26, 8 + amount, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      function drawSaltBridge(leftCx, rightCx) {
        var lx = leftCx + bw * 0.30, rx = rightCx - bw * 0.30, y = top + 54, yTop = top - 4;
        ctx.save(); ctx.strokeStyle = 'rgba(140,190,210,.78)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(lx, yTop); ctx.quadraticCurveTo((lx + rx) / 2, yTop - 22, rx, yTop); ctx.lineTo(rx, y); ctx.stroke();
        ctx.strokeStyle = 'rgba(220,240,250,.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx, y - 10); ctx.lineTo(lx, yTop); ctx.quadraticCurveTo((lx + rx) / 2, yTop - 22, rx, yTop); ctx.lineTo(rx, y - 10); ctx.stroke();
        ctx.fillStyle = muted; ctx.font = '11px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('盐桥', (lx + rx) / 2, yTop - 27);
        ctx.restore();
      }

      if (c.twoChamber) {
        var lcx = w * 0.27, rcx = w * 0.73;
        drawBeaker(lcx, c.solutionColorLeft, 'ZnSO₄ 溶液'); drawBeaker(rcx, c.solutionColorRight, 'CuSO₄ 溶液');
        drawSaltBridge(lcx, rcx);
        var le = drawElectrode(lcx, c.left), re = drawElectrode(rcx, c.right);
        drawWirePath([[le.x, le.yTop], [le.x, 36], [rcx, 36], [re.x, 36], [re.x, re.yTop]], true, [w / 2, 36]);
        if (on) { drawDeposit(re.x); }
      } else {
        var cx = w / 2;
        drawBeaker(cx, c.solutionColor, c.solutionName);
        var le2 = drawElectrode(cx, c.left), re2 = drawElectrode(cx, c.right);
        drawWirePath([[le2.x, le2.yTop], [le2.x, 36], [cx, 36], [re2.x, 36], [re2.x, re2.yTop]], true, [cx, 36]);
        if (on) {
          if (c.bubbles === 'cathode') drawBubbles(re2.x, 'one', t);
          else if (c.bubbles === 'anode') drawBubbles(le2.x, 'one', t);
          else if (c.bubbles === 'both') { drawBubbles(le2.x, 'one', t); drawBubbles(re2.x, 'one', t + 3); }
          drawDeposit(re2.x);
        }
      }
      ctx.save(); ctx.fillStyle = muted; ctx.font = '11px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText((isElectrolytic(c) ? '电解池：' : '原电池：') + c.solutionName, 14, 18);
      ctx.textAlign = 'right'; ctx.fillStyle = on ? (isElectrolytic(c) ? '#ffd08a' : '#7fe0c4') : muted;
      ctx.fillText(on ? (isElectrolytic(c) ? '电解中 · 观察两极' : '放电中 · 观察电极') : '未接通', w - 14, 18);
      ctx.restore();
    }

    function tick() {
      st.raf = 0;
      if (!st.on) return;
      var panel = doc.getElementById('chem-electrochem');
      if (panel && getComputedStyle(panel).display === 'none') { st.raf = requestAnimationFrame(tick); return; }
      st.phase += 0.035;
      draw();
      st.raf = requestAnimationFrame(tick);
    }
    function stop() { if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }
    function toggle() {
      st.on = !st.on;
      if (st.on) { if (!st.raf) st.raf = requestAnimationFrame(tick); } else { stop(); }
      renderInfo();
    }
    function selectCell(key) {
      for (var i = 0; i < CELLS.length; i++) if (CELLS[i].key === key) st.idx = i;
      st.on = false; stop(); st.phase = 0;
      renderChips(); renderInfo();
    }
    function reset() { st.on = false; stop(); st.phase = 0; renderInfo(); }
    function addRow(note) {
      var c = cell();
      st.rows.unshift({ n: st.rows.length + 1, name: c.name, type: isElectrolytic(c) ? '电解池' : '原电池', overall: c.overall, note: note || (st.on ? '已接通' : '未接通') });
    }
    function saveRecord() {
      var c = cell();
      var summary = cellSummary(c) + '；回路状态：' + (st.on ? '已接通' : '未接通');
      addRow(st.on ? '已接通并记录' : '未接通时记录');
      if (root.LabNotebook && root.LabNotebook.add) root.LabNotebook.add({ lab: '化学', experiment: '电化学 · ' + c.name, summary: summary });
      if (root.LabDataBridge && root.LabDataBridge.record3D) root.LabDataBridge.record3D({ source: 'chem-electrochem', subject: 'chem', stationId: 'bench', experiment: '电化学 · ' + c.name, summary: summary });
      renderInfo();
    }
    function exportCsv() {
      if (!st.rows.length) addRow('导出时自动记录');
      var lines = ['序号,装置,类型,总反应,状态'];
      st.rows.forEach(function (r) { lines.push([r.n, r.name, r.type, r.overall, r.note].map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',')); });
      if (T.downloadCsv) T.downloadCsv('电化学演示-实验记录.csv', lines);
      renderInfo();
    }

    $('ecChips').addEventListener('click', function (e) { var b = e.target.closest('[data-ec]'); if (b) selectCell(b.getAttribute('data-ec')); });
    $('ecToggle').addEventListener('click', toggle);
    $('ecReset').addEventListener('click', reset);
    $('ecSave').addEventListener('click', saveRecord);
    $('ecCsv').addEventListener('click', exportCsv);
    var ecc = $('ecCanvas');
    if (ecc) {
      ecc.tabIndex = 0;
      ecc.setAttribute('aria-label', ecc.getAttribute('aria-label') + '；按左右方向键切换装置');
      ecc.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var n = CELLS.length, ni = (st.idx + (e.key === 'ArrowRight' ? 1 : n - 1) + n) % n;
        selectCell(CELLS[ni].key);
      });
    }
    root.addEventListener('resize', function () { draw(); });
    renderChips(); renderInfo();
    root.ChemElectrochem.onShow = function () { renderInfo(); draw(); };
    root.ChemElectrochem.state = st;
  }

  var API = {
    version: VERSION,
    cells: CELLS,
    cellList: cellList,
    getCell: getCell,
    isElectrolytic: isElectrolytic,
    roleOf: roleOf,
    cellSummary: cellSummary,
    validateCell: validateCell,
    cellByType: cellByType,
    init: init
  };
  return API;
});
