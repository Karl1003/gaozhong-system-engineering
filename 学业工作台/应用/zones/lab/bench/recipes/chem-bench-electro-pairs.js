(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  var ORDER = ['zn-cu', 'zn-c', 'cu-c', 'fe-cu'];
  var PAIRS = {
    'zn-cu': { key: 'zn-cu', label: 'Zn–Cu', angle: 36, ok: true, neg: 'Zn', pos: 'Cu', negMetal: 'zn', posMetal: 'cu', flow: 'Zn→Cu', obs: 'Zn 片逐渐溶解，Cu 片表面产生气泡。' },
    'zn-c': { key: 'zn-c', label: 'Zn–C', angle: 32, ok: true, neg: 'Zn', pos: '石墨', negMetal: 'zn', posMetal: 'c', flow: 'Zn→石墨', obs: 'Zn 片逐渐溶解，石墨棒表面产生气泡。' },
    'cu-c': { key: 'cu-c', label: 'Cu–C', angle: 0, ok: false, neg: '无', pos: '无', negMetal: null, posMetal: null, flow: '无', obs: 'Cu、石墨表面无明显变化，指针不偏转。' },
    'fe-cu': { key: 'fe-cu', label: 'Fe–Cu', angle: 20, ok: true, neg: 'Fe', pos: 'Cu', negMetal: 'fe', posMetal: 'cu', flow: 'Fe→Cu', obs: 'Fe 片逐渐溶解，Cu 片表面产生气泡。' }
  };
  var NAMES = { zn: 'Zn', cu: 'Cu', fe: 'Fe', c: 'C' };
  var PAIR_BY_METALS = { 'cu-zn': 'zn-cu', 'c-zn': 'zn-c', 'c-cu': 'cu-c', 'cu-fe': 'fe-cu' };
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function nowMs(now) { return typeof now === 'number' ? now : Date.now(); }
  function label(key) { return PAIRS[key] ? PAIRS[key].label : key; }
  function pairKey(a, b) {
    var k = [a.data.metal, b.data.metal].sort().join('-');
    return PAIR_BY_METALS[k] || null;
  }
  function inserted(S) { return K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; }); }
  function effectOf(S, check) { return K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in && check(e); })[0] || null; }
  function clearEffects(S) {
    K.byModel(S, 'electrodeStrip').forEach(function (e) {
      var d = e.data;
      d.anodeDissolve = false; d.bubbles = false; d.deposit = false; d.coated = false;
      delete d.dissolveAt; delete d.dissolveDur; delete d.bubbleIntensity;
    });
  }
  function clearBeakerData(d) {
    d.contents = []; d.level = 0; d.liquidColor = [204, 228, 236];
    d.precip = null; d.gas = false; d.bubbles = false; d.steam = false; d.glow = false;
    d.reaction = null; d.reactionName = ''; d.eq = ''; d.obs = ''; d.oil = false; d.warm = false;
    if (K.clearTw) K.clearTw(d, ['level', 'liquid']);
  }
  function resetNeedle(g, to, dur) {
    g.data.needleFrom = g.data.needle == null ? 0 : g.data.needle;
    g.data.needle = to;
    g.data.needleAt = K.nowSec();
    g.data.needleDur = dur || 1.0;
    g.data.flow = '';
  }
  function pour(S, b) {
    var bk = K.obj(S, 'beaker'), d = bk.data, f = S.flags;
    if (f.solution) return msg('稀硫酸已经倒入烧杯，不需要再倒；四组对照共用这一杯溶液。', 'warn');
    if (inserted(S).length) return msg('烧杯里有电极，先取出电极再倒液。', 'warn');
    d.contents = ['h2so4']; K.lvl(d, 0.55, 0.9); K.tint(d, 'liquid', [204, 228, 236], 1.1); d.electro = true;
    f.solution = true; K.home(b); K.fx(S, 1.6);
    return msg('已倒入 1.0 mol/L 稀硫酸，液面约 0.55。先插入 Zn 片与 Cu 片做第 1 组。', 'ok');
  }
  function insertElectrode(S, el) {
    var bk = K.obj(S, 'beaker'), d = bk.data, f = S.flags;
    if (el.data.in) return msg(el.label + '已经在烧杯里了。', 'warn');
    if (f.connected) return msg('实验进行中：先记录本组并取出电极，再换电极。', 'warn');
    if (!f.solution || !d.contents.length) return msg('先倒稀硫酸再插电极。', 'warn');
    var ins = inserted(S);
    if (ins.length >= 2) return msg('每只烧杯最多两根电极，先取出一根再插。', 'warn');
    el.data.in = true; el.x = bk.x + (ins.length ? 0.042 : -0.042); el.z = bk.z;
    return msg(el.label + '已插入稀硫酸。' + (ins.length === 0 ? '再插另一根电极。' : '两根电极就位，选中灵敏电流计连接导线。'), '');
  }
  function takeOutElectrode(S, el) {
    var f = S.flags, g = K.obj(S, 'galvo');
    if (!el.data.in) return msg(el.label + '不在烧杯里。', 'warn');
    if (f.connected) return msg('先记录本组，再取出电极换下一组。', 'warn');
    el.data.in = false; K.home(el);
    clearEffects(S); f.last = null; f.busyUntil = 0;
    if (g) resetNeedle(g, 0, 0.9);
    return msg('已取出' + el.label + '，电流计指针回零。已记录 ' + f.trialResults.length + ' / 4 组。', '');
  }
  function connect(S, now) {
    var f = S.flags, g = K.obj(S, 'galvo'), ins = inserted(S), tm = K.nowSec();
    if (f.connected) return msg('本组已连接：观察指针与电极表面现象，指针稳定后点“记录本组”。', 'warn');
    if (!f.solution) return msg('先倒稀硫酸，再连接导线。', 'warn');
    if (ins.length < 2) return msg('需要两根电极同时插入烧杯，才能与电流计组成闭合回路。', 'warn');
    var key = pairKey(ins[0], ins[1]), info = key ? PAIRS[key] : null;
    if (!info) return msg('本实验对照 Zn–Cu、Zn–C、Cu–C、Fe–Cu 四组，请换一组电极。', 'warn');
    if (f.trialResults.some(function (r) { return r.key === key; })) return msg('本组已记录，换下一组电极。', 'warn');
    if (f.trialResults.length >= 4) return msg('四组都已记录，点右侧“记入记录本”写结论。', 'warn');
    var expected = ORDER[f.trialResults.length];
    if (key !== expected) return msg('请按顺序先完成 ' + label(expected) + ' 组：记录本组后再换下一组电极。', 'warn');
    var row = { key: info.key, label: info.label, angle: info.angle, ok: info.ok, neg: info.neg, pos: info.pos, flow: info.flow, negMetal: info.negMetal, posMetal: info.posMetal };
    clearEffects(S);
    g.data.needleFrom = 0; g.data.needleAt = tm; g.data.needleDur = 1.35; g.data.needle = info.angle; g.data.flow = info.flow;
    f.connected = true; f.current = row; f.last = null; f.busyUntil = nowMs(now) + 1500;
    if (info.ok) {
      var anode = effectOf(S, function (e) { return e.data.metal === info.negMetal; });
      var cathode = effectOf(S, function (e) { return e.data.metal === info.posMetal; });
      if (anode) { anode.data.anodeDissolve = true; anode.data.dissolveAt = tm; anode.data.dissolveDur = 2.8; }
      if (cathode) { cathode.data.bubbles = true; cathode.data.bubbleIntensity = 1.1; }
      K.fx(S, 3.2);
      return msg('导线已连接：指针偏转约 ' + info.angle + '°；' + info.obs + ' 电子由 ' + info.flow + '。等指针稳定后记录本组。', 'ok');
    }
    K.fx(S, 1.6);
    return msg('导线已连接：指针不偏转（0°）。Cu、石墨都不与稀硫酸自发反应，表面无明显变化；这是负结果，不是操作错误，照常记录本组。', '');
  }
  function recordTrial(S, now) {
    var f = S.flags, cur = f.current;
    if (!f.connected || !cur) return msg('先连接导线并观察指针与电极现象，再记录本组。', 'warn');
    if (nowMs(now) < f.busyUntil) return msg('指针还在回摆，等示数稳定后再记录本组（约 1.5 s）。', 'warn');
    if (f.trialResults.some(function (r) { return r.key === cur.key; })) return msg('本组已记录。', 'warn');
    f.trialResults.push(cur); f.last = cur; f.connected = false; f.current = null; f.busyUntil = 0;
    K.fx(S, 1.4);
    return msg('已记录第 ' + f.trialResults.length + ' 组：' + cur.label + ' ' + (cur.ok ? ('指针偏转 ' + cur.angle + '°，电子 ' + cur.flow) : '指针不偏转 0°（负结果）') + '。取出电极，换下一组。', 'ok');
  }
  function emptyBeaker(S) {
    var bk = K.obj(S, 'beaker'), d = bk.data, f = S.flags, g = K.obj(S, 'galvo');
    if (!d.contents.length) return msg('烧杯里没有溶液。', 'warn');
    if (inserted(S).length) return msg('先取出电极再倒液。', 'warn');
    clearBeakerData(d); f.solution = false; f.connected = false; f.current = null; f.last = null; f.busyUntil = 0;
    clearEffects(S); if (g) resetNeedle(g, 0, 0.9);
    return msg('已倒掉溶液并清洗烧杯；已记录的 ' + f.trialResults.length + ' 组保留，重新倒稀硫酸后可继续。', '');
  }
  K.add({
    id: 'chem-bench-electro-pairs', station: 'bench', subject: 'chem', title: '原电池电极组合对比（Zn–Cu / Zn–C / Cu–C / Fe–Cu）',
    goal: '用同一杯稀硫酸依次测试 Zn–Cu、Zn–C、Cu–C、Fe–Cu 四组电极，比较灵敏电流计是否偏转、电极表面现象与电子流向，归纳构成原电池的条件。',
    note: [
      '先倒稀硫酸，再插 Zn、Cu，选中灵敏电流计点“连接导线并观察”，等指针稳定后点“记录本组”。',
      '每组必须按顺序记录后再取出电极换下一组：Zn–Cu → Zn–C → Cu–C → Fe–Cu；石墨棒代替铜片，Cu–C 是负结果（不偏转、无气泡），不是操作错误。',
      '四组都记录后，右侧显示 4 组对比矩阵与电子流向，点“记入记录本”写结论。'
    ],
    safety: [
      '稀硫酸有腐蚀性，操作时戴护目镜；废液含 Zn²⁺、Fe²⁺ 和 H₂SO₄，倒入废液杯，不能倒入水槽。',
      '电极插入后不要用手同时接触两电极和溶液；换电极前先记录本组并取出电极。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（250 mL，稀硫酸）', x: 0.0, z: 0.10, data: { contents: [], level: 0, liquidColor: [204, 228, 236], electro: true } });
      K.mk(S, { uid: 'b_h2so4', model: 'reagentBottle', label: '1.0 mol/L 稀硫酸', x: -0.72, z: -0.10, data: { color: [214, 232, 238], glass: 'clear', level: 0.72, cap: [58, 66, 74], tagColor: [206, 62, 50] } });
      K.mk(S, { uid: 'el_zn', model: 'electrodeStrip', label: '锌片', x: -0.42, z: -0.16, data: { metal: 'zn', kind: 'strip', in: false } });
      K.mk(S, { uid: 'el_cu', model: 'electrodeStrip', label: '铜片', x: -0.27, z: -0.16, data: { metal: 'cu', kind: 'strip', in: false } });
      K.mk(S, { uid: 'el_fe', model: 'electrodeStrip', label: '铁片（拓展组）', x: -0.12, z: -0.16, data: { metal: 'fe', kind: 'strip', in: false } });
      K.mk(S, { uid: 'el_c', model: 'electrodeStrip', label: '石墨棒', x: 0.03, z: -0.16, data: { metal: 'c', kind: 'graphite', in: false } });
      K.mk(S, { uid: 'galvo', model: 'galvanometer', label: '灵敏电流计', x: 0.45, z: -0.05, fixed: true, data: { needle: 0 } });
      K.mk(S, { uid: 'waste', model: 'beaker', label: '含重金属/酸废液杯', x: 0.78, z: 0.38, fixed: true, data: { level: 0.20, liquidColor: [210, 226, 232], contents: ['waste_acid'], locked: true } });
      S.flags = { solution: false, trialResults: [], connected: false, current: null, last: null, busyUntil: 0 };
    },
    steps: [
      { text: '倒入稀硫酸，插 Zn、Cu，连接电流计，记录 Zn–Cu 组', hint: '拖稀硫酸到烧杯；把锌片、铜片拖入烧杯；选电流计点“连接导线并观察”，稳定后点“记录本组”。', target: function () { return 'galvo'; }, done: function (S) { return S.flags.trialResults.some(function (r) { return r.key === 'zn-cu'; }); } },
      { text: '取出 Cu，换石墨棒；插 Zn、石墨，连接并记录 Zn–C 组', hint: '先点铜片“从烧杯取出”，再把石墨棒拖入烧杯；连接后指针偏转约 32°，石墨棒表面冒气泡。', target: function () { return 'el_c'; }, done: function (S) { return S.flags.trialResults.some(function (r) { return r.key === 'zn-c'; }); } },
      { text: '取出 Zn，换 Cu；插 Cu、石墨，连接并记录 Cu–C 组', hint: 'Cu–C 组指针不偏转、无气泡，这是负结果：两种电极都不与稀硫酸自发反应；照常点“记录本组”。', target: function () { return 'el_cu'; }, done: function (S) { return S.flags.trialResults.some(function (r) { return r.key === 'cu-c'; }); } },
      { text: '取出 Cu、石墨；插 Fe、Cu，连接并记录 Fe–Cu 组', hint: 'Fe 为拓展组：铁片逐渐溶解，铜片表面冒气泡，指针偏转约 20°。', target: function () { return 'el_fe'; }, done: function (S) { return S.flags.trialResults.some(function (r) { return r.key === 'fe-cu'; }); } },
      { text: '核对 4 组矩阵与电子流向，记入记录本', hint: '右侧对比矩阵应显示四组读数；确认后点“记入记录本”写结论。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, g = K.obj(S, 'galvo');
      if (obj.model === 'reagentBottle') return [{ id: 'pour', label: '倒入烧杯', primary: true, hint: '把 1.0 mol/L 稀硫酸倒入烧杯' }];
      if (obj.model === 'electrodeStrip') return [{ id: obj.data.in ? 'takeOut' : 'insert', label: obj.data.in ? '从烧杯取出' : '插入烧杯', primary: !obj.data.in }];
      if (obj.uid === 'galvo') {
        if (f.connected && f.current) {
          var wait = nowMs() < f.busyUntil;
          return [{ id: 'record', label: wait ? '记录本组（指针回摆中…）' : '记录本组', primary: !wait, disabled: wait, hint: wait ? '等指针稳定（约 1.5 s）再记录本组' : '把本组读数与电极现象记入对比矩阵' }];
        }
        if (f.trialResults.length >= 4) return [{ id: 'connect', label: '四组已完成，去记入记录本', primary: false, disabled: true, hint: '四组都记录好了，点右侧“记入记录本”写结论' }];
        if (f.last) return [{ id: 'connect', label: '本组已记录：请取出电极换下一组', primary: false, disabled: true, hint: '先取出烧杯里的电极，再插入下一组电极' }];
        return [{ id: 'connect', label: g && g.data.needle ? '连接导线并观察（本组已记录，请换电极）' : '连接导线并观察', primary: true, hint: '用导线把两根电极与灵敏电流计连成回路' }];
      }
      if (obj.uid === 'beaker' && obj.data.contents && obj.data.contents.length) return [{ id: 'empty', label: '倒掉溶液并清洗烧杯', hint: '含酸废液倒入废液杯；若有电极须先取出' }];
      if (obj.uid === 'waste') return [{ id: 'dispose', label: '废液集中收集（实验后处理）', hint: '含 Zn²⁺/Fe²⁺/H₂SO₄ 废液，只进不出，不能倒入水槽' }];
      return [];
    },
    act: function (S, obj, id, now) {
      if (id === 'pour') return pour(S, obj);
      if (id === 'insert') return insertElectrode(S, obj);
      if (id === 'takeOut') return takeOutElectrode(S, obj);
      if (id === 'connect') return connect(S, now);
      if (id === 'record') return recordTrial(S, now);
      if (id === 'empty') return emptyBeaker(S);
      if (id === 'dispose') return msg('废液已集中在废液杯中（含 Zn²⁺、Fe²⁺ 和 H₂SO₄），实验结束后统一交废液处理；不能倒入水槽。', '');
      return null;
    },
    drop: function (S, src, dst, now) {
      if (!dst) return null;
      if (dst.uid === 'beaker' && src.model === 'reagentBottle') { var r = pour(S, src); r.handled = r.tone !== 'warn' && r.tone !== 'bad'; return r; }
      if (dst.uid === 'beaker' && src.model === 'electrodeStrip') { var q = insertElectrode(S, src); q.handled = q.tone !== 'warn' && q.tone !== 'bad'; return q; }
      if (dst.uid === 'beaker' && src.uid === 'galvo') { var c = connect(S, now); c.handled = c.tone !== 'warn' && c.tone !== 'bad'; return c; }
      if (dst.uid === 'waste' && src.model === 'electrodeStrip') return { handled: false, msg: '电极不能丢进废液杯，请取出来放回台面。', tone: 'warn' };
      if (dst.uid === 'waste' && src.uid === 'beaker') {
        if (inserted(S).length) return { handled: false, msg: '先取出电极再倒液。', tone: 'warn' };
        if (!S.flags.solution) return { handled: false, msg: '烧杯里没有溶液。', tone: 'warn' };
        var w = dst.data; w.level = Math.min(0.8, (w.level || 0.2) + 0.08);
        var e = emptyBeaker(S); return { handled: true, msg: '已把含酸废液倒入废液杯并清洗烧杯：' + e.msg, tone: '' };
      }
      return { handled: false, msg: '这里不能放' + src.label + '。', tone: 'warn' };
    },
    blankDrop: function (S, src) {
      if (src.uid === 'waste' || (src.uid === 'beaker' && src.data && src.data.contents && src.data.contents.indexOf('waste_acid') >= 0)) {
        return { handled: true, msg: '含重金属/酸废液倒入废液杯，不能倒入水槽。', tone: 'bad' };
      }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, g = K.obj(S, 'galvo');
      if (obj.uid === 'beaker') return f.solution ? '1.0 mol/L 稀硫酸' : '空烧杯';
      if (obj.model === 'electrodeStrip') return obj.data.in ? '已插入' : '';
      if (obj.uid === 'galvo') {
        if (f.connected && f.current) return f.current.ok ? ('偏转 ' + f.current.angle + '°') : '不偏转 0°';
        if (f.last) return f.last.ok ? ('读数 ' + f.last.angle + '°') : '不偏转 0°';
        return '未连接';
      }
      if (obj.uid === 'waste') return '废液（只进不出）';
      return '';
    },
    readouts: function (S) {
      var f = S.flags, g = K.obj(S, 'galvo'), rows = [];
      var current = f.current ? (f.current.ok ? ('偏转 ' + f.current.angle + '°') : '不偏转 0°') : (f.last ? (f.last.ok ? ('读数 ' + f.last.angle + '°') : '不偏转 0°') : (g && g.data.needle ? Math.round(g.data.needle) + '°' : '未连接'));
      rows.push({ label: '灵敏电流计', value: current });
      rows.push({ label: '已记录', value: f.trialResults.length + ' / 4' });
      ORDER.forEach(function (k) {
        var r = f.trialResults.filter(function (x) { return x.key === k; })[0];
        rows.push({ label: label(k), value: r ? (r.ok ? ('偏转 ' + r.angle + '° · 电子 ' + r.flow) : '不偏转 0° · 无反应') : '未做' });
      });
      return rows;
    },
    phenomenon: function (S) {
      var f = S.flags, row = f.current || f.last, out = [];
      if (!row) return out;
      if (!row.ok) {
        out.push({ uid: 'galvo', text: '指针不偏转 0°', tone: '' });
        out.push({ uid: 'el_cu', text: 'Cu 表面无明显变化', tone: '' });
        out.push({ uid: 'el_c', text: '石墨表面无明显变化：Cu、石墨都不与稀硫酸自发反应', tone: '' });
        return out;
      }
      out.push({ uid: 'galvo', text: '指针偏转 ' + row.angle + '° · 电子 ' + row.flow, tone: 'ok' });
      var ins = inserted(S), anode = null, cathode = null;
      ins.forEach(function (e) { if (e.data.metal === row.negMetal) anode = e; if (e.data.metal === row.posMetal) cathode = e; });
      if (anode) out.push({ uid: anode.uid, text: row.neg + ' 片逐渐溶解（' + row.neg + '−2e⁻=' + row.neg + '²⁺）', tone: 'ok' });
      if (cathode) {
        var posName = row.pos === '石墨' ? '石墨棒' : (row.pos + ' 片');
        out.push({ uid: cathode.uid, text: posName + '表面产生气泡（2H⁺+2e⁻=H₂↑）', tone: 'ok' });
      }
      return out;
    },
    result: function (S) {
      var f = S.flags;
      if (f.trialResults.length < 4) return null;
      var by = {}; f.trialResults.forEach(function (r) { by[r.key] = r; });
      var lines = [
        '1. Zn–Cu：Zn 为负极，Zn−2e⁻=Zn²⁺；Cu 为正极，2H⁺+2e⁻=H₂↑；指针 36°，电子 Zn→Cu。',
        '2. Zn–C：Zn 为负极；石墨为正极，表面析氢；指针 32°，电子 Zn→石墨。',
        '3. Cu–C：Cu、石墨都不与稀硫酸自发反应，指针 0°，无气泡；不能构成原电池。',
        '4. Fe–Cu：Fe 为负极，Fe−2e⁻=Fe²⁺；Cu 为正极，表面析氢；指针 20°，电子 Fe→Cu。',
        '5. 结论：原电池需两种活泼性不同的电极、电解质溶液、闭合回路；负极发生氧化反应，正极发生还原反应；电子由负极经外电路流向正极，电流方向相反。'
      ];
      return {
        ok: true,
        title: 'HX-LAB-6 化学能转化成电能 · 电极组合对比',
        lines: lines,
        exp: '原电池电极组合对比（Zn/Cu/石墨/Fe）',
        sum: 'Zn–Cu 偏转 36°、Zn–C 偏转 32°、Fe–Cu 偏转 20°，均见负极溶解/正极气泡；Cu–C 不偏转；电子由负极经导线流向正极；构成原电池需两种活泼性不同的电极、电解质溶液与闭合回路。'
      };
    }
  });
})();
