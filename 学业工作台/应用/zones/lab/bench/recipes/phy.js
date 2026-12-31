
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wlColor(l) { l = l || 500; if (l < 435) return [152, 98, 255]; if (l < 480) return [82, 132, 255]; if (l < 500) return [80, 214, 226]; if (l < 565) return [84, 230, 118]; if (l < 590) return [248, 224, 74]; if (l < 625) return [255, 156, 60]; return [255, 72, 54]; }

  K.add({
    id: 'phy-mech', station: 'mech', subject: 'phy', title: '气垫导轨测速度和加速度',
    goal: '调平气垫导轨，设定倾角与光电门距离，释放滑块，由挡光时间求速度与加速度。',
    note: ['顺序：调平（水准泡居中）→ 调整倾角（默认 3°，+0.5° 循环 1–6°）→ 调整光电门距离（默认 0.50 m，+0.05 m 循环 0.30–0.80 m）。', '点“释放滑块”：滑块由静止沿导轨下滑，挡光条通过光电门时数字计时器记录挡光时间。', '计算：a = g sinθ，v = √(2as)，挡光时间 Δt = d/v（挡光条宽度 d = 0.05 m）。'],
    safety: ['气垫导轨要先通气再放滑块；不要用手强推或碰撞导轨，避免碰伤光电门。'],
    setup: function (S) {
      K.mk(S, { uid: 'track', model: 'airTrack', label: '气垫导轨', x: 0.0, z: 0.02, data: { leveled: false, gliderPos: 0, tilt: 3, dist: 0.5, running: false, dt: 0 } });
      S.flags.tiltSet = false; S.flags.distSet = false; S.flags.released = false; S.flags.running = false; S.flags.measured = false; S.flags.runStart = 0; S.flags.a = 0; S.flags.v = 0; S.flags.dt = 0;
    },
    steps: [
      { text: '调平气垫导轨（水准泡居中）', hint: '选中气垫导轨，点“调平导轨（水准泡居中）”。', target: function (S) { return K.obj(S, 'track').data.leveled ? null : 'track'; }, done: function (S) { return !!K.obj(S, 'track').data.leveled; } },
      { text: '调整导轨倾角（点“倾角 +0.5°”，默认 3°）', hint: '倾角决定下滑加速度 a = g sinθ；倾角越大，a 越大。', target: function (S) { return S.flags.tiltSet ? null : 'track'; }, done: function (S) { return !!S.flags.tiltSet; } },
      { text: '调整两光电门距离（点“光电门距离 +0.05 m”）', hint: '光电门距离 s 是滑块在光电门之间的位移，默认 0.50 m。', target: function (S) { return S.flags.distSet ? null : 'track'; }, done: function (S) { return !!S.flags.distSet; } },
      { text: '释放滑块，记录挡光时间', hint: '点“释放滑块”，滑块从静止下滑，约 1.4 秒后到达光电门并显示挡光时间。', target: function (S) { return S.flags.measured ? null : 'track'; }, done: function (S) { return !!S.flags.measured; } },
      { text: '核对 v、a、Δt 的计算，记入记录本', hint: '右侧显示 a、v、Δt 的完整计算过程与结果。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      if (obj.uid !== 'track') return [];
      var d = obj.data, f = S.flags;
      return [
        { id: 'level', label: '调平导轨（水准泡居中）', disabled: d.leveled, primary: !d.leveled },
        { id: 'tilt', label: '倾角 +0.5°（1–6° 循环）', disabled: f.running },
        { id: 'dist', label: '光电门距离 +0.05 m（0.30–0.80 m）', disabled: f.running },
        { id: 'release', label: f.running ? '滑块下滑中…' : (f.measured ? '重新释放滑块' : '释放滑块'), disabled: f.running || !d.leveled, primary: d.leveled && !f.running && !f.measured },
        { id: 'reset', label: '复位滑块', disabled: f.running }
      ];
    },
    act: function (S, obj, id, now) {
      var d = obj.data, f = S.flags;
      if (id === 'level') { d.leveled = true; d.gliderPos = 0; f.measured = false; return msg('调节导轨调平螺钉，水准泡居中，导轨已水平。', 'ok'); }
      if (id === 'tilt') {
        var t = Math.round((d.tilt + 0.5) * 10) / 10; if (t > 6) t = 1; d.tilt = t; f.tiltSet = true; resetRun(S);
        return msg('导轨倾角 θ = ' + t.toFixed(1) + '°；g = ' + K.gFmt(K.g()) + ' m·s⁻²（' + K.gTag() + '），a = g sinθ。', '');
      }
      if (id === 'dist') {
        var s = Math.round((d.dist + 0.05) * 100) / 100; if (s > 0.8001) s = 0.30; d.dist = s; f.distSet = true; resetRun(S);
        return msg('两光电门距离 s = ' + s.toFixed(2) + ' m。', '');
      }
      if (id === 'release') {
        if (!d.leveled) return msg('先调平导轨，再释放滑块。', 'warn');
        if (f.running) return msg('滑块正在下滑。', '');
        var g = K.g(), th = d.tilt * Math.PI / 180, a = g * Math.sin(th), v = Math.sqrt(2 * a * d.dist), dt = 0.05 / v;
        f.a = a; f.v = v; f.dt = dt; f.running = true; f.released = true; f.measured = false; f.runStart = now || Date.now(); d.running = true; d.gliderPos = 0; d.dt = 0;
        return msg('释放滑块：滑块由静止开始沿导轨匀加速下滑，挡光条宽度 5.0 mm 通过光电门时计时…', 'ok');
      }
      if (id === 'reset') { resetRun(S); d.gliderPos = 0; return msg('滑块已复位到导轨顶端。', ''); }
      return null;
    },
    tick: function (S, now) {
      var d = K.obj(S, 'track').data, f = S.flags; if (!f.running) return null;
      var p = (now - f.runStart) / 1400;
      if (p >= 1) {
        f.running = false; f.measured = true; d.running = false; d.gliderPos = 1; d.dt = f.dt;
        return { msg: '滑块通过光电门：v = ' + f.v.toFixed(2) + ' m·s⁻¹，挡光时间 Δt = ' + (f.dt * 1000).toFixed(1) + ' ms，a = ' + f.a.toFixed(2) + ' m·s⁻²（a = g sin' + d.tilt.toFixed(1) + '°）。', tone: 'ok' };
      }
      d.gliderPos = Math.max(0, Math.min(1, p)); return null;
    },
    tag: function (S, obj) { if (obj.uid !== 'track') return ''; var d = obj.data, f = S.flags; return f.running ? '下滑中…' : (f.measured ? 'Δt = ' + (f.dt * 1000).toFixed(1) + ' ms' : (d.leveled ? '已调平' : '未调平')); },
    readouts: function (S) {
      var d = K.obj(S, 'track').data, f = S.flags, g = K.g();
      return [{ label: '导轨倾角 θ', value: d.tilt.toFixed(1) + '°' }, { label: '光电门距离 s', value: d.dist.toFixed(2) + ' m' }, { label: '状态', value: f.running ? '滑块下滑中…' : (f.measured ? '已通过光电门' : (d.leveled ? '已调平，待释放' : '未调平')) }, { label: '加速度 a', value: f.measured || f.running ? f.a.toFixed(2) + ' m·s⁻²' : '—' }, { label: '速度 v / 挡光时间 Δt', value: f.measured ? f.v.toFixed(2) + ' m·s⁻¹ / ' + (f.dt * 1000).toFixed(1) + ' ms' : '—' }];
    },
    result: function (S) {
      var d = K.obj(S, 'track').data, f = S.flags; if (!f.measured) return null;
      var g = K.g(), th = d.tilt * Math.PI / 180, a = g * Math.sin(th), v = Math.sqrt(2 * a * d.dist), dt = 0.05 / v;
      return { ok: true, title: '气垫导轨实验完成 · v = ' + v.toFixed(2) + ' m·s⁻¹', lines: ['导轨倾角 θ = ' + d.tilt.toFixed(1) + '°，光电门距离 s = ' + d.dist.toFixed(2) + ' m，g = ' + K.gFmt(g) + ' m·s⁻²（' + K.gTag() + '）。', '下滑加速度 a = g sinθ = ' + a.toFixed(2) + ' m·s⁻²。', '到达光电门速度 v = √(2as) = ' + v.toFixed(2) + ' m·s⁻¹。', '挡光条宽度 d = 0.05 m，挡光时间 Δt = d/v = ' + (dt * 1000).toFixed(1) + ' ms。'], exp: '气垫导轨测加速度', sum: '倾角 θ=' + d.tilt.toFixed(1) + '°，s=' + d.dist.toFixed(2) + ' m；g=' + K.gFmt(g) + ' m·s⁻²（' + K.gTag() + '）；a=' + a.toFixed(2) + ' m·s⁻²，v=' + v.toFixed(2) + ' m·s⁻¹，挡光时间 ' + (dt * 1000).toFixed(1) + ' ms。' };
    }
  });
  function resetRun(S) { var d = K.obj(S, 'track').data, f = S.flags; f.measured = false; f.running = false; f.released = false; d.running = false; d.dt = 0; }

  var ELEC = { ps: [-0.34, -0.06], sw: [-0.38, 0.19], rb: [0.02, 0.19], amm: [0.20, -0.15], volt: [0.39, 0.08] };
  var ELEC_WIRES = [
    { color: [214, 58, 48], pts: [[-0.22, -0.06], [-0.14, -0.06], [-0.14, -0.215], [0.31, -0.215], [0.31, -0.15], [0.2675, -0.15]] },
    { color: [38, 42, 48], pts: [[0.1325, -0.15], [0.11, -0.15], [0.11, -0.195], [-0.455, -0.195], [-0.455, 0.19], [-0.4375, 0.19]] },
    { color: [214, 58, 48], pts: [[-0.3225, 0.19], [-0.043, 0.19]] },
    { color: [214, 58, 48], pts: [[0.083, 0.19], [0.135, 0.19], [0.135, 0.185], [0.135, 0.14], [0.10, 0.14], [0.10, 0.05], [0.10, -0.13], [0.1325, -0.13], [0.1325, -0.15]] },
    { color: [58, 108, 196], pts: [[-0.015, 0.165], [-0.015, 0.08], [0.3125, 0.08]] },
    { color: [58, 108, 196], pts: [[0.05, 0.165], [0.05, 0.115], [0.405, 0.115], [0.405, 0.085]] }
  ];
  function syncElec(S) {
    var f = S.flags, ps = K.obj(S, 'ps'), sw = K.obj(S, 'sw'), rb = K.obj(S, 'rb'), amm = K.obj(S, 'amm'), volt = K.obj(S, 'volt'), board = K.obj(S, 'board');
    var U = f.voltage, R = f.resistance, closed = !!sw.data.closed && U > 0;
    var I = closed ? U / R : 0;
    ps.data.on = U > 0; ps.data.voltage = U; rb.data.r = R; rb.data.resistance = R;
    amm.data.angle = closed ? Math.min(60, I / 0.6 * 60) : 0; volt.data.angle = closed ? Math.min(60, U / 3 * 60) : 0;
    board.data.flow = closed;
    f.closed = closed; f.I = I; f.U = U; f.P = U * I;
  }
  K.add({
    id: 'phy-elec', station: 'elec', subject: 'phy', title: '伏安法测电阻',
    goal: '连接好的电路上，选择电源电压与定值电阻，闭合开关，读取电流表与电压表示数，验证 I = U/R。',
    note: ['电路已按“电流表串联、电压表并联在定值电阻两端”连接好；检查连接后再闭合开关。', '选中电源点“电压 +1 V”循环 0–6 V；选中定值电阻点“更换电阻”循环 5 / 10 / 15 / 20 Ω。', '闭合开关后读数：I = U/R，P = UI；断开开关后读数回零。'],
    safety: ['连接、改接电路时开关必须断开；闭合开关前检查电表量程与正负接线柱。', '发现电表指针反偏或超量程，立即断开开关检查。'],
    setup: function (S) {
      K.mk(S, { uid: 'board', model: 'circuitBoard', label: '电学底板与导线', x: 0, z: 0, fixed: true, noPick: true, noTag: true, data: { wires: ELEC_WIRES, flow: false } });
      K.mk(S, { uid: 'ps', model: 'powerSupply', label: '学生直流电源', x: ELEC.ps[0], z: ELEC.ps[1], fixed: true, data: { on: false, voltage: 3 } });
      K.mk(S, { uid: 'sw', model: 'switchBox', label: '开关', x: ELEC.sw[0], z: ELEC.sw[1], fixed: true, data: { closed: false } });
      K.mk(S, { uid: 'rb', model: 'resistorBox', label: '定值电阻', x: ELEC.rb[0], z: ELEC.rb[1], fixed: true, data: { r: 10 } });
      K.mk(S, { uid: 'amm', model: 'meterBox', label: '电流表 A（串联）', x: ELEC.amm[0], z: ELEC.amm[1], fixed: true, data: { kind: 'A', angle: 0 } });
      K.mk(S, { uid: 'volt', model: 'meterBox', label: '电压表 V（并联）', x: ELEC.volt[0], z: ELEC.volt[1], fixed: true, data: { kind: 'V', angle: 0 } });
      S.flags.voltage = 3; S.flags.resistance = 10; S.flags.voltageSet = false; S.flags.resistanceSet = false; S.flags.closed = false; S.flags.I = 0; S.flags.U = 0; S.flags.P = 0;
      syncElec(S);
    },
    steps: [
      { text: '选择电源电压（选中电源，点“电压 +1 V”）', hint: '电压可从 0 循环到 6 V，默认 3 V；改电压后点一次以确认。', target: function (S) { return S.flags.voltageSet ? null : 'ps'; }, done: function (S) { return !!S.flags.voltageSet; } },
      { text: '选择定值电阻（选中定值电阻，点“更换定值电阻”）', hint: '可选 5 / 10 / 15 / 20 Ω；电阻越大，同一电压下电流越小。', target: function (S) { return S.flags.resistanceSet ? null : 'rb'; }, done: function (S) { return !!S.flags.resistanceSet; } },
      { text: '闭合开关，观察两表指针与读数', hint: '选中开关点“闭合开关”；电流表指针偏转角度反映电流大小，电压表反映电阻两端电压。', target: function (S) { return S.flags.voltageSet && S.flags.resistanceSet && !K.obj(S, 'sw').data.closed ? 'sw' : null; }, done: function (S) { return !!S.flags.closed; } },
      { text: '验证 I = U/R，记入记录本', hint: '右侧显示 U、R、I、P 的数值，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'ps') return [{ id: 'u', label: '电压 +1 V（0–6 V 循环）', primary: !f.voltageSet }];
      if (obj.uid === 'rb') return [{ id: 'r', label: '更换定值电阻（5 / 10 / 15 / 20 Ω）', primary: !f.resistanceSet }];
      if (obj.uid === 'sw') return [{ id: 'toggle', label: obj.data.closed ? '断开开关' : '闭合开关', primary: !obj.data.closed }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags;
      if (id === 'u') { f.voltage = (f.voltage + 1) % 7; f.voltageSet = true; syncElec(S); return msg('电源电压调为 U = ' + f.voltage + ' V。' + (f.voltage === 0 ? '电压为 0，闭合开关也不会有电流。' : ''), ''); }
      if (id === 'r') { var list = [5, 10, 15, 20], i = list.indexOf(f.resistance); f.resistance = list[(i + 1) % list.length]; f.resistanceSet = true; syncElec(S); return msg('换用定值电阻 R = ' + f.resistance + ' Ω。', ''); }
      if (id === 'toggle') {
        obj.data.closed = !obj.data.closed; syncElec(S);
        if (!obj.data.closed) return msg('开关断开，电流表、电压表示数回零。改接电路前必须断开开关。', '');
        if (f.voltage <= 0) return msg('开关已闭合，但电源电压为 0，I = 0、U = 0。请调高电源电压。', 'warn');
        return msg('开关闭合：电流表 I = ' + f.I.toFixed(2) + ' A，电压表 U = ' + f.U.toFixed(1) + ' V，定值电阻 R = ' + f.resistance + ' Ω，满足 I = U/R。', 'ok');
      }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'ps') return 'U = ' + f.voltage + ' V';
      if (obj.uid === 'rb') return 'R = ' + f.resistance + ' Ω';
      if (obj.uid === 'sw') return obj.data.closed ? '闭合' : '断开';
      if (obj.uid === 'amm') return f.closed ? 'I = ' + f.I.toFixed(2) + ' A' : '0.00 A';
      if (obj.uid === 'volt') return f.closed ? 'U = ' + f.U.toFixed(1) + ' V' : '0.0 V';
      return '';
    },
    readouts: function (S) {
      var f = S.flags;
      return [{ label: '电源电压 U', value: f.voltage + ' V' }, { label: '定值电阻 R', value: f.resistance + ' Ω' }, { label: '电流表读数 I', value: f.closed ? f.I.toFixed(2) + ' A' : '0.00 A（开关断开）' }, { label: '电压表读数 U', value: f.closed ? f.U.toFixed(1) + ' V' : '0.0 V' }, { label: '电功率 P', value: f.closed ? f.P.toFixed(2) + ' W' : '0 W' }];
    },
    result: function (S) {
      var f = S.flags; if (!f.closed) return null;
      var I = f.U / f.resistance, P = f.U * I;
      return { ok: true, title: '伏安法测电阻 · I = ' + I.toFixed(2) + ' A', lines: ['电压表读数 U = ' + f.U.toFixed(1) + ' V，定值电阻 R = ' + f.resistance + ' Ω。', '由欧姆定律 I = U/R = ' + f.U.toFixed(1) + ' / ' + f.resistance + ' = ' + I.toFixed(2) + ' A，与电流表示数一致。', '电功率 P = UI = ' + P.toFixed(2) + ' W。', '连接要点：电流表串联在电路中，电压表并联在待测电阻两端；改接电路前必须断开开关。'], exp: '伏安法测电阻', sum: 'U=' + f.U.toFixed(1) + ' V，R=' + f.resistance + ' Ω；电流表读数 I=' + I.toFixed(2) + ' A，电压表读数 U=' + f.U.toFixed(1) + ' V，满足 I=U/R。' };
    }
  });

  function opticsBase(S) {
    K.mk(S, { uid: 'rail', model: 'opticsRail', label: '光学实验导轨', x: 0, z: 0.02, fixed: true, noPick: true, noTag: true, data: {} });
    K.mk(S, { uid: 'laser', model: 'laser', label: '半导体激光器', x: -0.45, z: 0.02, data: { on: false, lambda: 632.8 } });
  }
  function laserActions(S, obj, f) {
    if (obj.uid === 'laser') return [{ id: 'toggle', label: obj.data.on ? '关闭激光' : '打开激光', primary: !obj.data.on }, { id: 'lambda', label: '切换波长（632.8 nm 红光 / 532 nm 绿光）', disabled: !!(f && f.lockLambda) }];
    return null;
  }
  function laserTag(obj) { return obj.data.on ? 'λ = ' + obj.data.lambda + ' nm' : '关闭'; }

  K.add({
    id: 'phy-optics-double', station: 'optics', subject: 'phy', title: '双缝干涉测量光的波长',
    goal: '在光学导轨上打开激光，调节波长、双缝间距 d 与光屏距离 L，观察干涉条纹并计算条纹间距 Δy = λL/d。',
    note: ['点激光器“打开激光”，激光通过双缝在光屏上形成等间距的明暗相间条纹。', '调波长（632.8 nm 红光 / 532 nm 绿光）、双缝间距 d（0.20 / 0.25 / 0.30 mm）、屏距 L（0.60 / 0.80 / 1.00 m）。', '条纹间距公式：Δy = λL/d。条纹间距与 λ、L 成正比，与 d 成反比。'],
    safety: ['小功率激光不可直射眼睛；不要用镜面反射激光，光路应低于视线高度。', '光学元件轻拿轻放，不要用手触摸双缝和透镜表面。'],
    setup: function (S) {
      opticsBase(S);
      K.mk(S, { uid: 'slit', model: 'opticsPlate', label: '双缝 d = 0.25 mm', x: -0.06, z: 0.02, fixed: true, data: { type: 'double-slit', d: 0.25 } });
      K.mk(S, { uid: 'screen', model: 'screen', label: '光屏', x: 0.43, z: 0.02, data: { fringes: 0, spacing: 0.013, intensity: 1, color: [255, 70, 56] } });
      S.flags.lambda = 632.8; S.flags.d = 0.25; S.flags.L = 0.80; S.flags.lambdaSet = false; S.flags.dSet = false; S.flags.LSet = false; S.flags.dy = 0;
      syncDouble(S);
    },
    steps: [
      { text: '打开激光器', hint: '选中半导体激光器，点“打开激光”。', target: function (S) { return K.obj(S, 'laser').data.on ? null : 'laser'; }, done: function (S) { return !!K.obj(S, 'laser').data.on; } },
      { text: '切换激光波长（632.8 nm 红光 / 532 nm 绿光）', hint: '红光波长长、条纹间距大；绿光波长短、条纹间距小。', target: function (S) { return S.flags.lambdaSet ? null : 'laser'; }, done: function (S) { return !!S.flags.lambdaSet; } },
      { text: '调整双缝间距 d（0.20 / 0.25 / 0.30 mm）', hint: 'd 越小，条纹间距越大；d 越大，条纹越密。', target: function (S) { return S.flags.dSet ? null : 'slit'; }, done: function (S) { return !!S.flags.dSet; } },
      { text: '调整光屏距离 L（0.60 / 0.80 / 1.00 m）', hint: 'L 越大，条纹间距越大；光屏上的条纹间距也会同步变化。', target: function (S) { return S.flags.LSet ? null : 'screen'; }, done: function (S) { return !!S.flags.LSet; } },
      { text: '由 Δy = λL/d 计算条纹间距，记入记录本', hint: '右侧给出 Δy 的计算过程与结果，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var a = laserActions(S, obj, null); if (a) return a;
      if (obj.uid === 'slit') return [{ id: 'd', label: '切换双缝间距（0.20 / 0.25 / 0.30 mm）', primary: !S.flags.dSet }];
      if (obj.uid === 'screen') return [{ id: 'L', label: '调整光屏距离（0.60 / 0.80 / 1.00 m）', primary: !S.flags.LSet }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, laser = K.obj(S, 'laser'), slit = K.obj(S, 'slit');
      if (id === 'toggle') { laser.data.on = !laser.data.on; syncDouble(S); return msg(laser.data.on ? '激光器打开：红光/绿光经双缝在光屏上形成等间距干涉条纹。' : '激光器关闭。', laser.data.on ? 'ok' : ''); }
      if (id === 'lambda') { var ls = [632.8, 532]; f.lambda = ls[(ls.indexOf(f.lambda) + 1) % ls.length]; f.lambdaSet = true; laser.data.lambda = f.lambda; syncDouble(S); return msg('激光波长切换为 ' + f.lambda + ' nm（' + (f.lambda > 600 ? '红光' : '绿光') + '）。', ''); }
      if (id === 'd') { var ds = [0.20, 0.25, 0.30]; f.d = ds[(ds.indexOf(f.d) + 1) % ds.length]; f.dSet = true; slit.data.d = f.d; slit.label = '双缝 d = ' + f.d.toFixed(2) + ' mm'; syncDouble(S); return msg('双缝间距 d = ' + f.d.toFixed(2) + ' mm。', ''); }
      if (id === 'L') { var Ls = [0.60, 0.80, 1.00]; f.L = Ls[(Ls.indexOf(f.L) + 1) % Ls.length]; f.LSet = true; syncDouble(S); return msg('光屏距离 L = ' + f.L.toFixed(2) + ' m。', ''); }
      return null;
    },
    tag: function (S, obj) { if (obj.uid === 'laser') return laserTag(obj); if (obj.uid === 'screen') return K.obj(S, 'laser').data.on ? 'Δy = ' + S.flags.dy.toFixed(3) + ' mm' : ''; return ''; },
    readouts: function (S) {
      var f = S.flags, on = K.obj(S, 'laser').data.on;
      return [{ label: '激光波长 λ', value: f.lambda.toFixed(1) + ' nm' }, { label: '双缝间距 d', value: f.d.toFixed(2) + ' mm' }, { label: '光屏距离 L', value: f.L.toFixed(2) + ' m' }, { label: '条纹间距 Δy', value: on ? f.dy.toFixed(3) + ' mm' : '打开激光后显示' }];
    },
    result: function (S) {
      var f = S.flags, on = K.obj(S, 'laser').data.on; if (!on || !f.lambdaSet || !f.dSet || !f.LSet) return null;
      var dy = f.lambda * 1e-9 * f.L / (f.d * 1e-3) * 1000;
      return { ok: true, title: '双缝干涉 · 条纹间距 Δy = ' + dy.toFixed(3) + ' mm', lines: ['已知：λ = ' + f.lambda.toFixed(1) + ' nm = ' + (f.lambda * 1e-9).toExponential(3) + ' m，d = ' + f.d.toFixed(3) + ' mm = ' + (f.d * 1e-3).toExponential(2) + ' m，L = ' + f.L.toFixed(2) + ' m。', '条纹间距 Δy = λL/d = ' + dy.toFixed(3) + ' mm。', '规律：Δy 与 λ、L 成正比，与 d 成反比；同条件下红光条纹间距大于绿光，双缝越窄条纹越宽。'], exp: '双缝干涉', sum: 'λ=' + f.lambda.toFixed(1) + ' nm，d=' + f.d.toFixed(3) + ' mm，L=' + f.L.toFixed(2) + ' m；条纹间距 Δy=' + dy.toFixed(3) + ' mm。' };
    }
  });
  function syncDouble(S) {
    var f = S.flags, laser = K.obj(S, 'laser'), sc = K.obj(S, 'screen').data, on = laser.data.on;
    f.dy = f.lambda * 1e-9 * f.L / (f.d * 1e-3) * 1000;
    if (!on) { sc.fringes = 0; return; }
    sc.fringes = 9; sc.spacing = clamp(f.dy * 0.0058, 0.0065, 0.021); sc.intensity = 1; sc.color = f.lambda > 600 ? [255, 70, 56] : [70, 236, 112];
  }

  K.add({
    id: 'phy-optics-malus', station: 'optics', subject: 'phy', title: '马吕斯定律（光的偏振）',
    goal: '让激光依次通过起偏器和检偏器，旋转检偏器改变夹角 θ，观察光屏光斑亮度并验证 I/I₀ = cos²θ。',
    note: ['打开激光器后，调节起偏器 P1 与检偏器 P2 的透振方向夹角 θ。', '点起偏器“旋转 +15°”（0–90°），点检偏器“旋转 +30°”（0/30/60/90°）。', '光屏光斑亮度随夹角变化：θ = 90° 时几乎消光；马吕斯定律 I = I₀ cos²θ。'],
    safety: ['激光不可直射眼睛；旋转偏振片时不要正对光束观察。'],
    setup: function (S) {
      opticsBase(S);
      K.mk(S, { uid: 'p1', model: 'opticsPlate', label: '起偏器 P1', x: -0.17, z: 0.02, fixed: true, data: { type: 'polarizer', angle: 0 } });
      K.mk(S, { uid: 'p2', model: 'opticsPlate', label: '检偏器 P2', x: 0.05, z: 0.02, fixed: true, data: { type: 'polarizer', angle: 60 } });
      K.mk(S, { uid: 'screen', model: 'screen', label: '光屏', x: 0.43, z: 0.02, data: { fringes: 0, spot: 0, intensity: 1, color: [255, 70, 56] } });
      S.flags.p1 = 0; S.flags.p2 = 60; S.flags.p1Set = false; S.flags.p2Set = false; S.flags.theta = 60; S.flags.rel = 0.25;
      syncMalus(S);
    },
    steps: [
      { text: '打开激光器', hint: '选中激光器，点“打开激光”；光屏上出现偏振光光斑。', target: function (S) { return K.obj(S, 'laser').data.on ? null : 'laser'; }, done: function (S) { return !!K.obj(S, 'laser').data.on; } },
      { text: '旋转起偏器或检偏器，改变两偏振片透振方向的夹角 θ', hint: '点检偏器“旋转 +30°”改变 θ（0° 最亮、90° 最暗）；起偏器也可 +15° 微调。', target: function (S) { return S.flags.p2Set || S.flags.p1Set ? null : 'p2'; }, done: function (S) { return !!(S.flags.p2Set || S.flags.p1Set); } },
      { text: '观察光屏亮度变化，记入记录本', hint: '右侧显示 θ 与 I/I₀ = cos²θ，确认当前角度后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var a = laserActions(S, obj, null); if (a) return a;
      if (obj.uid === 'p1') return [{ id: 'rot', label: '旋转起偏器 +15°（0–90°）' }];
      if (obj.uid === 'p2') return [{ id: 'rot', label: '旋转检偏器 +30°（0 / 30 / 60 / 90°）', primary: true }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, laser = K.obj(S, 'laser');
      if (id === 'toggle') { laser.data.on = !laser.data.on; syncMalus(S); return msg(laser.data.on ? '激光器打开：光屏上出现透过两块偏振片后的光斑。' : '激光器关闭。', laser.data.on ? 'ok' : ''); }
      if (id === 'rot' && obj.uid === 'p1') { var a1 = [0, 15, 30, 45, 60, 75, 90]; f.p1 = a1[(a1.indexOf(f.p1) + 1) % a1.length]; f.p1Set = true; obj.data.angle = f.p1; syncMalus(S); return msg('起偏器 P1 透振方向为 ' + f.p1 + '°，与检偏器夹角 θ = ' + f.theta + '°，相对光强 I/I₀ = ' + f.rel.toFixed(3) + '。', ''); }
      if (id === 'rot' && obj.uid === 'p2') { var a2 = [0, 30, 60, 90]; f.p2 = a2[(a2.indexOf(f.p2) + 1) % a2.length]; f.p2Set = true; obj.data.angle = f.p2; syncMalus(S); return msg('检偏器 P2 透振方向为 ' + f.p2 + '°：θ = ' + f.theta + '°，I/I₀ = cos²' + f.theta + '° = ' + f.rel.toFixed(3) + (f.rel < 0.05 ? '（几乎消光）' : (f.rel > 0.9 ? '（最亮）' : '')) + '。', ''); }
      return null;
    },
    tag: function (S, obj) { if (obj.uid === 'laser') return laserTag(obj); if (obj.uid === 'p1') return 'P1 ' + S.flags.p1 + '°'; if (obj.uid === 'p2') return 'P2 ' + S.flags.p2 + '°'; if (obj.uid === 'screen') return K.obj(S, 'laser').data.on ? 'I/I₀ = ' + S.flags.rel.toFixed(2) : ''; return ''; },
    readouts: function (S) {
      var f = S.flags;
      return [{ label: '起偏器方向', value: f.p1 + '°' }, { label: '检偏器方向', value: f.p2 + '°' }, { label: '夹角 θ', value: f.theta + '°' }, { label: '相对光强 I/I₀', value: K.obj(S, 'laser').data.on ? f.rel.toFixed(3) : '—' }];
    },
    result: function (S) {
      var f = S.flags, laser = K.obj(S, 'laser'); if (!laser.data.on || !(f.p1Set || f.p2Set)) return null;
      var data = (window.FullLabFPData && window.FullLabFPData.optics && window.FullLabFPData.optics.malus) || {};
      return { ok: true, title: '马吕斯定律 · θ = ' + f.theta + '°，I/I₀ = ' + f.rel.toFixed(3), lines: ['起偏器 P1 透振方向 ' + f.p1 + '°，检偏器 P2 透振方向 ' + f.p2 + '°，夹角 θ = ' + f.theta + '°。', '马吕斯定律：I = I₀ cos²θ，I/I₀ = cos²' + f.theta + '° = ' + f.rel.toFixed(3) + '。', 'θ = 0° 时透射光最强；θ = 90° 时两偏振片透振方向垂直，光被完全挡住（消光）。', data.name ? '参考：' + data.name + '（默认 θ = ' + data.angle + '°）。' : ''].filter(Boolean), exp: '马吕斯定律', sum: '起偏器 ' + f.p1 + '°、检偏器 ' + f.p2 + '°；θ=' + f.theta + '°；I/I₀=cos²θ=' + f.rel.toFixed(3) + '。' };
    }
  });
  function syncMalus(S) {
    var f = S.flags, laser = K.obj(S, 'laser'), sc = K.obj(S, 'screen').data;
    var th = Math.abs(f.p2 - f.p1); if (th > 90) th = 180 - th; f.theta = th; f.rel = Math.pow(Math.cos(th * Math.PI / 180), 2);
    sc.spacing = 0.016; sc.intensity = 1; sc.color = laser.data.lambda > 600 ? [255, 70, 56] : [70, 236, 112]; sc.fringes = 0;
    sc.spot = laser.data.on ? Math.max(0.001, 0.85 * f.rel) : 0;
    if (!laser.data.on) sc.spot = 0;
    if (laser.data.on && f.rel < 0.004) sc.spot = 0;
  }

  K.add({
    id: 'phy-optics-michelson', station: 'optics', subject: 'phy', title: '迈克尔逊干涉仪',
    goal: '打开激光，转动微调手轮平移动镜，观察干涉条纹移动，由 N = 2Δd/λ 求条纹移动条数。',
    note: ['打开激光后，分光镜把激光分成两束分别经定镜和动镜反射，在光屏处形成干涉条纹。', '选中动镜点“微调手轮 +1.0 μm”或“快速平移 +5.0 μm”，看光屏条纹随之移动。', '公式：N = 2Δd/λ；每移动 λ/2（约 316.4 nm）条纹移动一条。'],
    safety: ['激光不可直射眼睛；调节反射镜时不要把头探入光路。', '反射镜表面精密，不要用手触摸镜面。'],
    setup: function (S) {
      opticsBase(S);
      K.mk(S, { uid: 'split', model: 'opticsPlate', label: '分光镜', x: -0.12, z: 0.02, fixed: true, data: { type: 'splitter' } });
      K.mk(S, { uid: 'fmir', model: 'mirror', label: '定镜', x: 0.16, z: -0.2, fixed: true, data: { kind: 'fixed' } });
      K.mk(S, { uid: 'mmir', model: 'mirror', label: '动镜（微调手轮）', x: -0.12, z: -0.25, fixed: true, data: { kind: 'movable', pos: 0.5 } });
      K.mk(S, { uid: 'screen', model: 'screen', label: '光屏', x: 0.43, z: 0.02, data: { fringes: 0, spacing: 0.016, intensity: 1, color: [255, 70, 56] } });
      S.flags.dd = 0; S.flags.ddSet = false; S.flags.moved = false; S.flags.N = 0;
      syncMichelson(S);
    },
    steps: [
      { text: '打开激光器', hint: '选中激光器点“打开激光”，光屏上出现等间距干涉条纹。', target: function (S) { return K.obj(S, 'laser').data.on ? null : 'laser'; }, done: function (S) { return !!K.obj(S, 'laser').data.on; } },
      { text: '转动微调手轮，平移动镜（+1.0 μm 或 +5.0 μm）', hint: '选中动镜点“微调手轮 +1.0 μm”，观察光屏条纹移动；右侧同步显示条纹移动条数 N。', target: function (S) { return S.flags.dd > 0 ? null : 'mmir'; }, done: function (S) { return !!S.flags.ddSet && S.flags.dd > 0; } },
      { text: '由 N = 2Δd/λ 计算条纹移动条数，记入记录本', hint: '右侧显示 Δd、λ 与 N 的计算结果，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var a = laserActions(S, obj, null); if (a) return a;
      if (obj.uid === 'mmir') return [{ id: 'fine', label: '微调手轮 +1.0 μm', primary: true }, { id: 'coarse', label: '快速平移 +5.0 μm' }, { id: 'reset', label: '动镜归零' }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, laser = K.obj(S, 'laser');
      if (id === 'toggle') { laser.data.on = !laser.data.on; syncMichelson(S); return msg(laser.data.on ? '激光器打开：分光镜把光分成两束，经定镜与动镜反射后在光屏处发生干涉。' : '激光器关闭。', laser.data.on ? 'ok' : ''); }
      if (id === 'fine' || id === 'coarse') { f.dd = Math.round((f.dd + (id === 'fine' ? 1 : 5)) * 100) / 100; f.ddSet = true; f.moved = true; syncMichelson(S); return msg('动镜平移：Δd 累计 ' + f.dd.toFixed(1) + ' μm，理论条纹移动 N = 2Δd/λ ≈ ' + f.N.toFixed(1) + ' 条。', 'ok'); }
      if (id === 'reset') { f.dd = 0; f.ddSet = false; f.moved = false; syncMichelson(S); return msg('动镜回到零位。', ''); }
      return null;
    },
    tick: function (S) { syncMichelson(S); return null; },
    tag: function (S, obj) { if (obj.uid === 'laser') return laserTag(obj); if (obj.uid === 'mmir') return 'Δd = ' + S.flags.dd.toFixed(1) + ' μm'; if (obj.uid === 'screen') return K.obj(S, 'laser').data.on ? 'N ≈ ' + S.flags.N.toFixed(1) + ' 条' : ''; return ''; },
    readouts: function (S) {
      var f = S.flags, on = K.obj(S, 'laser').data.on;
      return [{ label: '激光波长 λ', value: '632.8 nm' }, { label: '动镜位移 Δd', value: f.dd.toFixed(1) + ' μm' }, { label: '条纹移动 N', value: on && f.dd > 0 ? f.N.toFixed(1) + ' 条' : '—' }];
    },
    result: function (S) {
      var f = S.flags, on = K.obj(S, 'laser').data.on; if (!on || !f.ddSet || f.dd <= 0) return null;
      var N = 2 * f.dd * 1000 / 632.8;
      return { ok: true, title: '迈克尔逊干涉 · N ≈ ' + N.toFixed(1) + ' 条', lines: ['动镜累计平移 Δd = ' + f.dd.toFixed(1) + ' μm = ' + (f.dd * 1e-6).toExponential(2) + ' m，λ = 632.8 nm。', '光程差改变 2Δd，条纹移动条数 N = 2Δd/λ = 2 × ' + f.dd.toFixed(1) + ' μm / 632.8 nm ≈ ' + N.toFixed(1) + ' 条。', '每移动 λ/2 ≈ 316.4 nm，干涉条纹移动一条；测出 N 与 Δd 可反过来求激光波长 λ = 2Δd/N。'], exp: '迈克尔逊干涉', sum: 'Δd=' + f.dd.toFixed(1) + ' μm，λ=632.8 nm；条纹移动 N≈' + N.toFixed(1) + ' 条。' };
    }
  });
  function syncMichelson(S) {
    var f = S.flags, laser = K.obj(S, 'laser'), sc = K.obj(S, 'screen').data, mm = K.obj(S, 'mmir').data;
    mm.pos = 0.5 + clamp(f.dd / 40, 0, 1) * 0.5; f.N = 2 * f.dd * 1000 / 632.8;
    sc.fringes = laser.data.on ? 9 : 0; sc.spacing = 0.016; sc.intensity = 1; sc.color = [255, 70, 56]; sc.spot = 0;
  }

  K.add({
    id: 'phy-thermal', station: 'thermal', subject: 'phy', title: '量热器混合法测温度（热平衡）',
    goal: '把冷水、热水依次倒入量热器内筒，盖好盖子搅拌，测出混合后的末温 T，验证 T = (m₁T₁ + m₂T₂)/(m₁ + m₂)。',
    note: ['可先选中冷水/热水烧杯，点“质量 +50 g”或“初温 +…”改变 m、T。', '先把冷水倒入量热器（拖烧杯到量热器），再把热水倒入量热器，盖好盖子。', '选中量热器点“用搅拌器搅拌，读取末温”；热平衡方程 Q放 = Q吸：c m₁(T₁−T) = c m₂(T−T₂)。'],
    safety: ['热水温度不超过 90 ℃，倒热水时缓慢倒入，避免飞溅烫伤。', '量热器盖好盖子减少热损失，搅拌时不要碰到温度计。'],
    setup: function (S) {
      K.mk(S, { uid: 'cal', model: 'calorimeter', label: '量热器', x: 0.04, z: 0.04, data: { level: 0, liquidColor: [202, 172, 176], lid: true, temp: 25 } });
      K.mk(S, { uid: 'hot', model: 'beaker', label: '热水（m₁, T₁）', x: -0.54, z: -0.1, data: { contents: ['h2o'], level: 0.55, liquidColor: [236, 150, 110], m: 100, temp: 80 } });
      K.mk(S, { uid: 'cold', model: 'beaker', label: '冷水（m₂, T₂）', x: -0.54, z: 0.16, data: { contents: ['h2o'], level: 0.55, liquidColor: [128, 186, 226], m: 100, temp: 20 } });
      S.flags.coldIn = false; S.flags.hotIn = false; S.flags.mixed = false; S.flags.stirred = false; S.flags.T = 0; S.flags.m1 = 100; S.flags.t1 = 80; S.flags.m2 = 100; S.flags.t2 = 20;
    },
    steps: [
      { text: '把冷水倒入量热器（拖冷水烧杯到量热器）', hint: '一般先用量筒量取 m₂ 的冷水倒入量热器内筒，测出初温 T₂。', target: function (S) { return S.flags.coldIn ? null : 'cold'; }, done: function (S) { return !!S.flags.coldIn; } },
      { text: '把热水倒入量热器（拖热水烧杯到量热器）', hint: '把 m₁、T₁ 的热水迅速倒入量热器，立即盖好盖子。', target: function (S) { return S.flags.hotIn ? null : 'hot'; }, done: function (S) { return !!S.flags.hotIn; } },
      { text: '用搅拌器搅拌，读取混合后的末温', hint: '选中量热器点“用搅拌器搅拌，读取末温”，温度计示数稳定后读数。', target: function (S) { return S.flags.mixed && !S.flags.stirred ? 'cal' : null; }, done: function (S) { return !!S.flags.stirred; } },
      { text: '代入公式验证热平衡温度，记入记录本', hint: 'T = (m₁T₁ + m₂T₂)/(m₁ + m₂)，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, a = [];
      if (obj.uid === 'hot') {
        if (!f.hotIn) {
          a.push({ id: 'mass', label: '热水质量 +50 g（50–200 g）', disabled: f.hotIn });
          a.push({ id: 'temp', label: '热水初温 +10 ℃（60–90 ℃）', disabled: f.hotIn });
          a.push({ id: 'pour', label: '倒入量热器', primary: true });
        }
        return a;
      }
      if (obj.uid === 'cold') {
        if (!f.coldIn) {
          a.push({ id: 'mass', label: '冷水质量 +50 g（50–200 g）' });
          a.push({ id: 'temp', label: '冷水初温 +5 ℃（10–30 ℃）' });
          a.push({ id: 'pour', label: '倒入量热器', primary: true });
        }
        return a;
      }
      if (obj.uid === 'cal') return [{ id: 'stir', label: '用搅拌器搅拌，读取末温', primary: f.mixed && !f.stirred, disabled: !f.mixed || f.stirred }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, cal = K.obj(S, 'cal').data;
      if (obj.uid === 'cold') {
        if (id === 'mass') { var ms = [50, 100, 150, 200]; obj.data.m = ms[(ms.indexOf(obj.data.m) + 1) % ms.length]; return msg('冷水质量 m₂ 设为 ' + obj.data.m + ' g。', ''); }
        if (id === 'temp') { var ts = [10, 15, 20, 25, 30]; obj.data.temp = ts[(ts.indexOf(obj.data.temp) + 1) % ts.length]; return msg('冷水初温 T₂ 设为 ' + obj.data.temp + ' ℃。', ''); }
        if (id === 'pour') return pourCold(S, obj);
      }
      if (obj.uid === 'hot') {
        if (id === 'mass') { var mh = [50, 100, 150, 200]; obj.data.m = mh[(mh.indexOf(obj.data.m) + 1) % mh.length]; return msg('热水质量 m₁ 设为 ' + obj.data.m + ' g。', ''); }
        if (id === 'temp') { var th = [60, 70, 80, 90]; obj.data.temp = th[(th.indexOf(obj.data.temp) + 1) % th.length]; return msg('热水初温 T₁ 设为 ' + obj.data.temp + ' ℃。', ''); }
        if (id === 'pour') return pourHot(S, obj);
      }
      if (obj.uid === 'cal' && id === 'stir') {
        if (!f.mixed) return msg('先把冷水和热水都倒入量热器内筒，盖上盖子。', 'warn');
        f.stirred = true;
        return msg('用搅拌器轻轻上下搅动，温度计示数稳定在 T = ' + f.T.toFixed(1) + ' ℃——混合达到热平衡。', 'ok');
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst || dst.uid !== 'cal') return null;
      if (src.uid === 'cold') { var r = pourCold(S, src); r.handled = true; return r; }
      if (src.uid === 'hot') { var q = pourHot(S, src); q.handled = true; return q; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'hot') return f.hotIn ? '' : obj.data.m + ' g · ' + obj.data.temp + ' ℃';
      if (obj.uid === 'cold') return f.coldIn ? '' : obj.data.m + ' g · ' + obj.data.temp + ' ℃';
      if (obj.uid === 'cal') return f.mixed ? 'T = ' + f.T.toFixed(1) + ' ℃' : (f.coldIn ? '已加冷水' : '空内筒');
      return '';
    },
    readouts: function (S) {
      var f = S.flags;
      return [{ label: '冷水 m₂ / T₂', value: f.m2 + ' g / ' + f.t2 + ' ℃' }, { label: '热水 m₁ / T₁', value: f.m1 + ' g / ' + f.t1 + ' ℃' }, { label: '混合末温 T', value: f.mixed ? f.T.toFixed(1) + ' ℃' : '—' }, { label: '热平衡方程', value: 'c m₁(T₁−T) = c m₂(T−T₂)' }];
    },
    result: function (S) {
      var f = S.flags; if (!f.mixed || !f.stirred) return null;
      var T = (f.m1 * f.t1 + f.m2 * f.t2) / (f.m1 + f.m2);
      return { ok: true, title: '量热器混合法 · 热平衡温度 T = ' + T.toFixed(1) + ' ℃', lines: ['已知：热水 m₁ = ' + f.m1 + ' g，T₁ = ' + f.t1 + ' ℃；冷水 m₂ = ' + f.m2 + ' g，T₂ = ' + f.t2 + ' ℃（c水 = 4.2×10³ J/(kg·℃)）。', '不计热损失：Q放 = Q吸，c m₁(T₁−T) = c m₂(T−T₂)。', 'T = (m₁T₁ + m₂T₂)/(m₁ + m₂) = (' + f.m1 + '×' + f.t1 + ' + ' + f.m2 + '×' + f.t2 + ')/( ' + f.m1 + ' + ' + f.m2 + ') = ' + T.toFixed(1) + ' ℃。', '若 m₁ = m₂，热平衡温度正好是两初温的平均值；实际实验要盖好盖子、动作迅速以减小热损失。'], exp: '量热器混合法', sum: 'm₁=' + f.m1 + ' g，T₁=' + f.t1 + ' ℃；m₂=' + f.m2 + ' g，T₂=' + f.t2 + ' ℃；热平衡温度 T=' + T.toFixed(1) + ' ℃。' };
    }
  });
  function pourCold(S, obj) {
    var f = S.flags, cal = K.obj(S, 'cal').data, d = obj.data;
    if (f.coldIn) return msg('冷水已经倒入量热器了。', 'warn');
    obj.hidden = true; f.coldIn = true; f.m2 = d.m; f.t2 = d.temp; cal.level = Math.min(0.3, 0.04 + d.m / 1800); cal.liquidColor = d.liquidColor.slice(); cal.temp = d.temp;
    return msg('把 m₂ = ' + d.m + ' g、T₂ = ' + d.temp + ' ℃ 的冷水倒入量热器内筒。接着把热水倒入量热器。', 'ok');
  }
  function pourHot(S, obj) {
    var f = S.flags, cal = K.obj(S, 'cal').data, d = obj.data;
    if (!f.coldIn) return msg('先把冷水倒入量热器，再倒入热水（本实验先放冷水，减少热量损失）。', 'warn');
    if (f.hotIn) return msg('热水已经倒入了。', 'warn');
    obj.hidden = true; f.hotIn = true; f.m1 = d.m; f.t1 = d.temp;
    f.T = (f.m1 * f.t1 + f.m2 * f.t2) / (f.m1 + f.m2); f.mixed = true; f.stirred = false;
    cal.level = Math.min(0.45, 0.04 + f.m2 / 1800 + f.m1 / 1800); cal.liquidColor = [202, 172, 176]; cal.temp = f.T;
    return msg('迅速倒入 m₁ = ' + f.m1 + ' g、T₁ = ' + f.t1 + ' ℃ 的热水并盖好盖子。混合后温度计示数上升并稳定在 ' + f.T.toFixed(1) + ' ℃；用搅拌器轻轻搅动使冷热均匀。', 'ok');
  }

  var METALS = [{ key: 'zn', name: '锌', W: 3.30 }, { key: 'na', name: '钠', W: 2.29 }, { key: 'k', name: '钾', W: 2.20 }];
  var LAMBDAS = [380, 400, 420, 440, 460, 480, 500, 520, 540, 560, 580, 600, 620, 650];
  function syncModern(S) {
    var f = S.flags, src = K.obj(S, 'src').data, tube = K.obj(S, 'tube').data, volt = K.obj(S, 'volt').data;
    var m = METALS[f.metalIdx]; f.W = m.W; src.lambda = f.lambda; tube.metal = m.key;
    f.E = K.hc() / f.lambda;
    f.photoelectric = f.E > f.W + 1e-9;
    f.Uc = f.photoelectric ? f.E - f.W : 0;
    tube.lit = !!src.on; tube.litColor = wlColor(f.lambda);
    volt.angle = (src.on && f.Uc > 0) ? Math.min(60, f.Uc / 2 * 60) : 0; volt.voltage = src.on ? f.Uc : 0;
    f.observed = !!src.on && f.lambdaSet && f.metalSet;
  }
  K.add({
    id: 'phy-modern', station: 'modern', subject: 'phy', title: '光电效应测截止电压',
    goal: '打开单色光源，调节入射光波长并更换光电管阴极材料，观察是否发生光电效应及电压表指示的截止电压 Uc。',
    note: ['点单色光源“打开单色光源”，用“波长 +20 nm / −20 nm”在 380–650 nm 之间选择单色光。', '点光电管“更换阴极材料”在锌（W=3.30 eV）、钠（2.29 eV）、钾（2.20 eV）之间切换。', '光子能量 E = hc/λ（取 hc = 1240 eV·nm）；只有 E > W 才发生光电效应，截止电压 Uc = E − W。'],
    safety: ['单色光源亮度较高，不要直视出光口；更换光电管阴极时关闭光源电源。'],
    setup: function (S) {
      K.mk(S, { uid: 'src', model: 'lightSource', label: '单色光源', x: -0.4, z: 0.02, data: { on: false, lambda: 400 } });
      K.mk(S, { uid: 'tube', model: 'phototube', label: '光电管', x: 0.16, z: 0.02, data: { metal: 'zn', lit: false } });
      K.mk(S, { uid: 'volt', model: 'meterBox', label: '电压表（截止电压 Uc）', x: 0.46, z: 0.1, data: { kind: 'V', angle: 0, voltage: 0 } });
      S.flags.lambda = 400; S.flags.lambdaSet = false; S.flags.metalIdx = 0; S.flags.metalSet = false; S.flags.W = 3.30; S.flags.E = 3.10; S.flags.Uc = 0; S.flags.photoelectric = false; S.flags.observed = false;
      syncModern(S);
    },
    steps: [
      { text: '打开单色光源', hint: '选中单色光源点“打开单色光源”，光束照射光电管阴极。', target: function (S) { return K.obj(S, 'src').data.on ? null : 'src'; }, done: function (S) { return !!K.obj(S, 'src').data.on; } },
      { text: '调节入射光波长（380–650 nm）', hint: '点“波长 +20 nm”或“波长 −20 nm”；波长越短，光子能量 E=hc/λ 越大。', target: function (S) { return S.flags.lambdaSet ? null : 'src'; }, done: function (S) { return !!S.flags.lambdaSet; } },
      { text: '更换阴极材料（锌 / 钠 / 钾）', hint: '不同金属逸出功 W 不同；换用 W 更小的阴极，更容易发生光电效应。', target: function (S) { return S.flags.metalSet ? null : 'tube'; }, done: function (S) { return !!S.flags.metalSet; } },
      { text: '观察是否发生光电效应，读取截止电压 Uc', hint: '若 E > W，电压表指针偏转显示 Uc = E − W；若 E < W，不发生光电效应，Uc = 0。', target: function (S) { return S.flags.observed ? null : 'tube'; }, done: function (S) { return !!S.flags.observed; } },
      { text: '分析 E、W、Uc 的关系，记入记录本', hint: '右侧显示计算过程与结论，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, a = [];
      if (obj.uid === 'src') return [{ id: 'toggle', label: obj.data.on ? '关闭单色光源' : '打开单色光源', primary: !obj.data.on }, { id: 'up', label: '波长 +20 nm（380–650 nm）', primary: obj.data.on && !f.lambdaSet }, { id: 'down', label: '波长 −20 nm' }];
      if (obj.uid === 'tube') return [{ id: 'metal', label: '更换阴极材料（锌 3.30 / 钠 2.29 / 钾 2.20 eV）', primary: !f.metalSet }];
      return a;
    },
    act: function (S, obj, id) {
      var f = S.flags, src = K.obj(S, 'src').data;
      if (id === 'toggle') { src.on = !src.on; syncModern(S); return msg(src.on ? '单色光源打开，' + f.lambda + ' nm 的单色光照射光电管阴极。' : '单色光源关闭。', src.on ? 'ok' : ''); }
      if (id === 'up' || id === 'down') {
        var i = LAMBDAS.indexOf(f.lambda); if (i < 0) i = 1; f.lambda = LAMBDAS[(i + (id === 'up' ? 1 : -1) + LAMBDAS.length) % LAMBDAS.length]; f.lambdaSet = true; syncModern(S);
        return msg('入射光波长 λ = ' + f.lambda + ' nm，光子能量 E = hc/λ = ' + (K.hc() / f.lambda).toFixed(2) + ' eV。', '');
      }
      if (id === 'metal') { f.metalIdx = (f.metalIdx + 1) % METALS.length; f.metalSet = true; syncModern(S); var m = METALS[f.metalIdx]; return msg('阴极材料换为' + m.name + '（逸出功 W = ' + m.W.toFixed(2) + ' eV）。' + (f.photoelectric ? 'E = ' + f.E.toFixed(2) + ' eV > W，发生光电效应，Uc = ' + f.Uc.toFixed(2) + ' V。' : 'E = ' + f.E.toFixed(2) + ' eV < W，不发生光电效应。'), ''); }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, m = METALS[f.metalIdx];
      if (obj.uid === 'src') return obj.data.on ? 'λ = ' + f.lambda + ' nm' : '关闭';
      if (obj.uid === 'tube') return m.name + ' · W=' + m.W.toFixed(2) + ' eV';
      if (obj.uid === 'volt') return f.observed ? 'Uc = ' + f.Uc.toFixed(2) + ' V' : '';
      return '';
    },
    readouts: function (S) {
      var f = S.flags, m = METALS[f.metalIdx], on = K.obj(S, 'src').data.on;
      return [{ label: '入射光波长 λ', value: f.lambda + ' nm' }, { label: '光子能量 E = hc/λ', value: (on ? f.E.toFixed(2) + ' eV' : '—') + '（hc=' + K.hc() + ' eV·nm）' }, { label: '阴极材料 / 逸出功 W', value: m.name + ' / ' + m.W.toFixed(2) + ' eV' }, { label: '截止电压 Uc', value: on && f.observed ? (f.photoelectric ? f.Uc.toFixed(2) + ' V' : '0 V（未发生光电效应）') : '—' }];
    },
    result: function (S) {
      var f = S.flags, m = METALS[f.metalIdx]; if (!f.observed) return null;
      var E = f.E, W = f.W, Uc = f.Uc, hc = K.hc();
      if (!f.photoelectric) {
        return { ok: false, title: '未发生光电效应 · E = ' + E.toFixed(2) + ' eV < W = ' + W.toFixed(2) + ' eV', lines: ['λ = ' + f.lambda + ' nm，光子能量 E = hc/λ = ' + hc + '/' + f.lambda + ' ≈ ' + E.toFixed(2) + ' eV。', '阴极材料' + m.name + '的逸出功 W = ' + W.toFixed(2) + ' eV；E < W，电子吸收光子后不足以逸出，电压表 Uc = 0。', '要使该阴极发生光电效应，应换用波长更短（紫光/紫外光）的光，或换用逸出功更小的阴极材料。'], exp: '光电效应', sum: 'λ=' + f.lambda + ' nm，W=' + W.toFixed(2) + ' eV；光子能量低于逸出功，未发生光电效应。' };
      }
      return { ok: true, title: '发生光电效应 · Uc = ' + Uc.toFixed(2) + ' V', lines: ['λ = ' + f.lambda + ' nm，光子能量 E = hc/λ = ' + hc + '/' + f.lambda + ' ≈ ' + E.toFixed(2) + ' eV。', '阴极材料' + m.name + '的逸出功 W = ' + W.toFixed(2) + ' eV；E > W，发生光电效应。', '由光电效应方程 Ek = E − W = ' + Uc.toFixed(2) + ' eV，截止电压 Uc = E − W = ' + Uc.toFixed(2) + ' V。', '规律：入射光频率越高（波长越短），Uc 越大；换用 W 更小的阴极，Uc 也越大。'], exp: '光电效应', sum: 'λ=' + f.lambda + ' nm，W=' + W.toFixed(2) + ' eV；Uc=' + Uc.toFixed(2) + ' V。' };
    }
  });
})();
