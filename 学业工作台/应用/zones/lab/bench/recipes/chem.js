
(function () {
  'use strict';
  var K = window.LabBenchRecipes, D = window.FullLabData, FD = window.FullLabFPData;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function res(handled, r) { return { handled: true, msg: r && r.msg, tone: r && r.tone }; }
  function clearBeaker(b) { b.contents = []; b.level = 0; b.liquidColor = [204, 228, 236]; b.precip = null; b.gas = false; b.bubbles = false; b.steam = false; b.glow = false; b.reaction = null; b.reactionName = ''; b.eq = ''; b.obs = ''; b.oil = false; b.warm = false; b.fume = false; b.turbid = false; if (K.clearTw) K.clearTw(b, ['level', 'liquid', 'precip', 'oil', 'warm', 'turbid', 'swirl', 'gas', 'fume']); }
  function bottle(S, rid, x, z, extra) {
    var r = K.reagent(rid) || { name: rid, color: 'clear', waste: 'general' };
    var tc = r.ghs && r.ghs.length ? [214, 86, 74] : [80, 140, 130];
    var amber = rid === 'agno3' || rid === 'hno3' || rid === 'br2' || rid === 'chlorine' || rid === 'iodine';
    return K.mk(S, { uid: 'b_' + rid, model: 'reagentBottle', label: r.name, x: x, z: z, data: Object.assign({ color: K.liquidColor(rid), glass: amber ? 'amber' : null, level: 0.74, cap: rid === 'h2so4' || rid === 'naclo' ? [58, 66, 74] : [150, 152, 154], tagColor: tc }, extra || {}) });
  }
  function makeMixTask(o) {
    function beaker(S) { return K.obj(S, 'beaker'); }
    function useBottle(S, b) { var r = K.pourBeaker(S, beaker(S), b.uid.slice(2), o.allowHood); K.home(b); return r; }
    function stir(S) {
      var bk = beaker(S), d = bk.data;
      if (!d.contents || !d.contents.length) return msg('烧杯里还没有液体，先倒入试剂。', 'warn');
      S.flags.stirred = true;
      var rod = K.obj(S, 'rod'); if (rod) K.stirRod(S, rod, bk, 1.5); else { d.swirlAt = K.nowSec(); d.swirlDur = 1.5; K.fx(S, 1.9); }
      if (d.bubbles || d.gas) return msg('搅拌后气泡上升更快，观察到：' + (d.obs || '明显现象'), 'ok');
      if (d.warm) return msg('搅拌时手触烧杯外壁感觉微热，溶液' + (d.obs || '有变化') + '。', 'ok');
      return msg(d.reactionName ? '搅拌后观察到：' + d.obs : '用玻璃棒轻轻搅拌，玻璃棒不要碰撞杯壁；暂未观察到明显现象。', d.reactionName ? 'ok' : '');
    }
    return K.add({
      id: o.id, station: o.station, subject: 'chem', title: o.title,
      goal: o.goal || '把试剂瓶拖到烧杯里混合（也可选中试剂瓶点按钮），观察沉淀、气体或颜色变化，并用玻璃棒搅拌，最后记入记录本。',
      note: o.note || ['拖动试剂瓶到烧杯上方松手即可倾倒；拖动玻璃棒到烧杯即可搅拌。', '常见组合：HCl+NaOH（中和）、CuSO₄+NaOH（蓝色沉淀）、AgNO₃+NaCl（白色沉淀）、Na₂CO₃+HCl（产生 CO₂）。', '再选一瓶试剂可以继续叠加；点烧杯可倒掉废液并清洗。'],
      safety: ['穿戴护目镜、实验服与手套；废液按类别倒入废液桶，含重金属废液单独收集。', '有毒或刺激性气体（如 NaClO 遇酸放出 Cl₂）只能在通风柜内进行。'],
      setup: function (S) {
        if (o.setup) return o.setup(S);
        K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（250 mL）', x: 0.18, z: 0.04, data: { contents: [], level: 0, liquidColor: [204, 228, 236] } });
        K.mk(S, { uid: 'rod', model: 'glassRod', label: '玻璃棒', x: 0.44, z: 0.2, data: {} });
        S.flags.stirred = false;
      },
      steps: [
        { text: '把一瓶试剂拖到烧杯里（或选中试剂瓶点“倒入烧杯”）', hint: '按住试剂瓶拖到烧杯上方松手，试剂会倒入烧杯。', target: function () { return 'beaker'; }, done: function (S) { return beaker(S).data.contents.length >= 1; } },
        { text: '再拖入另一种试剂，观察现象', hint: '换一瓶试剂试试：CuSO₄+NaOH 会出现蓝色絮状沉淀，Na₂CO₃+HCl 会剧烈冒泡。', target: function () { return 'beaker'; }, done: function (S) { return beaker(S).data.contents.length >= 2; } },
        { text: '用玻璃棒搅拌烧杯（把玻璃棒拖到烧杯，或选中玻璃棒点“搅拌烧杯”）', hint: '搅拌可加快溶解与反应，玻璃棒不要碰击杯壁。', target: function (S) { return S.flags.stirred ? null : 'rod'; }, done: function (S) { return !!S.flags.stirred; } },
        { text: '核对现象与废液类别，记入记录本', hint: '右侧会显示反应方程式、现象和废液分类；确认无误后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
      ],
      actions: function (S, obj) {
        if (obj.model === 'reagentBottle') return [{ id: 'pour', label: '倒入烧杯', primary: true, hint: '把' + obj.label + '倒入烧杯' }];
        if (obj.uid === 'rod') return [{ id: 'stir', label: '搅拌烧杯', primary: true, hint: '用玻璃棒搅拌烧杯内液体' }];
        if (obj.uid === 'beaker' && obj.data.contents.length) return [{ id: 'empty', label: '倒掉废液并清洗烧杯', hint: '清空烧杯，重新选试剂' }];
        return [];
      },
      act: function (S, obj, id) {
        if (id === 'pour') { var r = useBottle(S, obj); return r; }
        if (id === 'stir') return stir(S);
        if (id === 'empty') { clearBeaker(obj.data); S.flags.stirred = false; return msg('已倒掉废液并清洗烧杯，可以重新选择试剂。', ''); }
        return null;
      },
      drop: function (S, src, dst) {
        if (!dst) return null;
        if (dst.uid === 'beaker' && src.model === 'reagentBottle') { var r = useBottle(S, src); r.handled = true; return r; }
        if (dst.uid === 'beaker' && src.uid === 'rod') { var q = stir(S); q.handled = true; return q; }
        return null;
      },
      tag: function (S, obj) {
        if (obj.uid === 'beaker') { var d = obj.data; return d.reactionName ? d.reactionName : (d.contents.length ? d.contents.length + ' 种试剂' : '空烧杯'); }
        return '';
      },
      readouts: function (S) {
        var d = beaker(S).data;
        var names = d.contents.map(function (x) { return K.reagentName(x); }).join('、') || '空';
        var ws = [];
        d.contents.forEach(function (x) { var r = K.reagent(x); if (r && ws.indexOf(r.waste) < 0) ws.push(r.waste); });
        return [{ label: '烧杯内试剂', value: names }, { label: '观察现象', value: d.reactionName ? d.obs : '暂无变化' }, { label: '废液类别', value: ws.length ? ws.map(K.wasteName).join(' / ') : '—' }];
      },
      result: function (S) {
        var d = beaker(S).data; if (!d.reaction) return null;
        var rec = null, rs = D.subjects.chem.reactions; for (var i = 0; i < rs.length; i++) if (rs[i].id === d.reaction) rec = rs[i];
        if (!rec) return null;
        var ws = [];
        d.contents.forEach(function (x) { var r = K.reagent(x); if (r && ws.indexOf(r.waste) < 0) ws.push(r.waste); });
        var wt = ws.map(K.wasteName).join(' / ');
        return { ok: true, title: rec.name, lines: ['方程式：' + rec.eq, '现象：' + rec.obs, '废液分类：' + wt, '提示：倒废液前核对类别；含重金属、含毒或有机废液单独收集。'], exp: '试剂混合 · ' + rec.name, sum: rec.eq + '；' + rec.obs + '；废液分类：' + wt };
      }
    });
  }
  makeMixTask({ id: 'chem-bench-mix', station: 'bench', title: '试剂混合与反应观察', allowHood: false,
    setup: function (S) {
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（250 mL）', x: 0.18, z: 0.04, data: { contents: [], level: 0, liquidColor: [204, 228, 236] } });
      K.mk(S, { uid: 'rod', model: 'glassRod', label: '玻璃棒', x: 0.44, z: 0.2, data: {} });
      [['hcl', -0.74, -0.16], ['naoh', -0.50, -0.16], ['cuso4', -0.26, -0.16], ['na2co3', -0.74, 0.08], ['agno3', -0.50, 0.08], ['nacl', -0.26, 0.08]].forEach(function (b) { bottle(S, b[0], b[1], b[2]); });
      S.flags.stirred = false;
    } });
  makeMixTask({ id: 'chem-hood-mix', station: 'hood', title: '通风柜内试剂混合', allowHood: true,
    goal: '在通风柜内把试剂瓶拖到烧杯里混合，观察有毒/刺激性气体或沉淀现象，并记入记录本。',
    note: ['通风柜排风运行，视窗保持半开；NaClO 溶液遇酸生成黄绿色有毒 Cl₂，必须在此操作。', '拖动试剂瓶到烧杯即可倾倒；点烧杯可倒掉废液并清洗。', '其余常见反应与中央实验台相同：沉淀、中和、产生 CO₂ 等。'],
    setup: function (S) {
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（250 mL）', x: 0.16, z: 0.04, data: { contents: [], level: 0, liquidColor: [204, 228, 236] } });
      K.mk(S, { uid: 'rod', model: 'glassRod', label: '玻璃棒', x: 0.42, z: 0.2, data: {} });
      [['na2co3', -0.74, -0.16], ['hcl', -0.50, -0.16], ['naclo', -0.26, -0.16], ['agno3', -0.74, 0.08], ['nacl', -0.50, 0.08], ['naoh', -0.26, 0.08]].forEach(function (b) { bottle(S, b[0], b[1], b[2]); });
      S.flags.stirred = false;
    } });

  function electroText(pair, elec) {
    if (pair === 'Cu–Cu') return { ok: false, txt: '电流计指针不偏转：两极材料相同，没有电势差，不能构成原电池。' };
    if (elec === 'ethanol') return { ok: false, txt: '电流计指针不偏转：乙醇是非电解质，溶液不导电，不能形成闭合原电池回路。' };
    var parts = pair.split('–'), neg = parts[0], pos = parts[1];
    var eq = neg + ' 为负极：' + neg + '−2e⁻=' + neg + '²⁺；' + pos + ' 为正极：';
    if (elec === 'cuso4') return { ok: true, txt: '电流计指针偏转；' + neg + ' 片逐渐溶解，' + pos + ' 片表面析出红色铜。' + eq + 'Cu²⁺+2e⁻=Cu。' };
    return { ok: true, txt: '电流计指针偏转；' + neg + ' 片逐渐溶解，' + pos + ' 片表面产生气泡。' + eq + '2H⁺+2e⁻=H₂↑。' };
  }
  K.add({
    id: 'chem-bench-electro', station: 'bench', subject: 'chem', title: '原电池（Cu–Zn 原电池）', 
    goal: '向烧杯倒入电解质溶液，插入两根不同金属电极，用导线连接灵敏电流计，观察指针是否偏转及电极现象。',
    note: ['拖动试剂瓶到烧杯倒入溶液；再把两根电极分别拖到烧杯里插入（每只烧杯最多两根）。', '两电极插好后，选中灵敏电流计点“连接导线并观察”。', '试一试：Zn–Cu / Fe–Cu / Cu–Cu 电极组合与稀硫酸 / CuSO₄ 溶液 / 乙醇的组合。'],
    safety: ['稀硫酸有腐蚀性；CuSO₄ 含重金属离子，废液倒入含重金属废液桶。', '电极插入后不要用手同时接触两电极和溶液。'],
    setup: function (S) {
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（250 mL）', x: 0.02, z: 0.08, data: { contents: [], level: 0, liquidColor: [204, 228, 236], electro: true } });
      bottle(S, 'h2so4', -0.76, -0.14); bottle(S, 'cuso4', -0.76, 0.06); bottle(S, 'ethanol', -0.76, 0.26);
      K.mk(S, { uid: 'el_zn', model: 'electrodeStrip', label: '锌片', x: -0.26, z: -0.18, data: { metal: 'zn', kind: 'strip' } });
      K.mk(S, { uid: 'el_cu', model: 'electrodeStrip', label: '铜片', x: -0.08, z: -0.18, data: { metal: 'cu', kind: 'strip' } });
      K.mk(S, { uid: 'el_fe', model: 'electrodeStrip', label: '铁片', x: 0.10, z: -0.18, data: { metal: 'fe', kind: 'strip' } });
      K.mk(S, { uid: 'el_cu2', model: 'electrodeStrip', label: '铜片（同种材料对比）', x: 0.28, z: -0.18, data: { metal: 'cu', kind: 'strip' } });
      K.mk(S, { uid: 'galvo', model: 'galvanometer', label: '灵敏电流计', x: 0.46, z: -0.08, data: { needle: 0 } });
      S.flags.connected = false; S.flags.electro = null;
    },
    steps: [
      { text: '向烧杯倒入一种电解质溶液（拖试剂瓶到烧杯）', hint: '稀硫酸、CuSO₄ 溶液能导电；乙醇是非电解质。', target: function () { return 'beaker'; }, done: function (S) { return K.obj(S, 'beaker').data.contents.length >= 1; } },
      { text: '把两根电极插入烧杯', hint: '选两种不同的金属片（如锌片和铜片），分别拖到烧杯里。', target: function (S) { return 'beaker'; }, done: function (S) { return K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; }).length >= 2; } },
      { text: '选中灵敏电流计，点“连接导线并观察”', hint: '指针偏转说明形成了原电池；指针不偏转要找原因（两极相同？溶液不导电？）。', target: function (S) { return 'galvo'; }, done: function (S) { return !!S.flags.connected; } },
      { text: '核对电极反应与现象，记入记录本', hint: '右侧显示电极判断与反应式，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var bk = K.obj(S, 'beaker');
      if (obj.model === 'reagentBottle') return [{ id: 'pour', label: '倒入烧杯', primary: true }];
      if (obj.model === 'electrodeStrip') return [{ id: obj.data.in ? 'takeOut' : 'insert', label: obj.data.in ? '从烧杯取出' : '插入烧杯', primary: !obj.data.in }];
      if (obj.uid === 'galvo') return [{ id: 'connect', label: '连接导线并观察', primary: true, hint: '用导线把两极与灵敏电流计连成回路' }];
      if (obj.uid === 'beaker' && bk.data.contents.length && !K.byModel(S, 'electrodeStrip').some(function (e) { return e.data.in; })) return [{ id: 'empty', label: '倒掉溶液并清洗烧杯' }];
      return [];
    },
    act: function (S, obj, id) {
      var bk = K.obj(S, 'beaker');
      if (id === 'pour') return pourElectro(S, obj);
      if (id === 'insert') return insertElectrode(S, obj);
      if (id === 'takeOut') return removeElectrode(S, obj, bk);
      if (id === 'empty') { clearBeaker(bk.data); resetElectro(S); return msg('已倒掉溶液并清洗烧杯。', ''); }
      if (id === 'connect') return connectElectro(S, bk);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var bk = K.obj(S, 'beaker');
      if (dst.uid === 'beaker' && src.model === 'reagentBottle') { var r = pourElectro(S, src); r.handled = true; return r; }
      if (dst.uid === 'beaker' && src.model === 'electrodeStrip') { var q = insertElectrode(S, src); q.handled = true; return q; }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'beaker') { var d = obj.data; return d.contents.length ? K.reagentName(d.contents[0]) : '空烧杯'; }
      if (obj.model === 'electrodeStrip') return obj.data.in ? '已插入' : '';
      if (obj.uid === 'galvo') return S.flags.connected ? (S.flags.electro && S.flags.electro.ok ? '指针偏转' : '指针不偏转') : '未连接';
      return '';
    },
    readouts: function (S) {
      var bk = K.obj(S, 'beaker'), d = bk.data, ins = K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; });
      var elName = { zn: 'Zn', cu: 'Cu', fe: 'Fe' }, eName = d.contents.length ? K.reagentName(d.contents[0]) : '未倒入';
      var pair = ins.length === 2 ? elName[ins[0].data.metal] + '–' + elName[ins[1].data.metal] : (ins.length ? ins.length + ' / 2 根' : '未插入');
      var g = S.flags.connected ? (S.flags.electro.ok ? '偏转约 36°' : '不偏转（0°）') : '未连接';
      return [{ label: '电解质溶液', value: eName }, { label: '电极组合', value: pair }, { label: '灵敏电流计', value: g }];
    },
    result: function (S) {
      if (!S.flags.connected || !S.flags.electro) return null;
      var e = S.flags.electro;
      return { ok: e.ok, title: e.ok ? '电流计指针偏转 · 形成原电池' : '电流计指针不偏转', lines: [e.txt, '判断：' + (e.ok ? '活泼金属作负极发生氧化反应，较不活泼金属（或导电电极）作正极发生还原反应。' : '构成原电池需要：两种活泼性不同的电极、电解质溶液、形成闭合回路。')], exp: e.exp, sum: e.sum };
    }
  });
  function resetElectro(S) {
    S.flags.connected = false; S.flags.electro = null;
    var g = K.obj(S, 'galvo'); if (g) { g.data.needle = 0; delete g.data.needleFrom; delete g.data.needleAt; delete g.data.needleDur; }
    K.byModel(S, 'electrodeStrip').forEach(function (e) { var d = e.data; d.deposit = false; d.bubbles = false; d.anodeDissolve = false; delete d.depositAt; delete d.depositDur; delete d.dissolveAt; delete d.dissolveDur; delete d.bubbleAt; delete d.bubbleDur; delete d.coatedAt; delete d.coatedDur; });
  }
  function pourElectro(S, b) {
    var bk = K.obj(S, 'beaker'), d = bk.data, rid = b.uid.slice(2);
    K.home(b);
    if (d.contents.length) return msg('烧杯里已有溶液；先点烧杯“倒掉溶液并清洗”再换溶液。', 'warn');
    if (K.byModel(S, 'electrodeStrip').some(function (e) { return e.data.in; })) return msg('先把电极取出来，再倒入溶液。', 'warn');
    d.contents = [rid]; K.lvl(d, 0.55, 0.9); K.tint(d, 'liquid', K.liquidColor(rid), 1.1); resetElectro(S); K.fx(S, 1.6);
    return msg('已倒入' + K.reagentName(rid) + '。' + (rid === 'ethanol' ? '乙醇是非电解质，预测电流计会不会偏转？' : '再插入两根电极。'), '');
  }
  function insertElectrode(S, el) {
    var bk = K.obj(S, 'beaker'), d = bk.data;
    if (el.data.in) return msg(el.label + '已经在烧杯里了。', 'warn');
    if (!d.contents.length) return msg('烧杯里还没有电解质溶液，先倒入溶液再把电极插进去。', 'warn');
    var ins = K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; });
    if (ins.length >= 2) return msg('烧杯里已经插了两根电极（每只烧杯最多两根），先取出一根。', 'warn');
    el.data.in = true; el.x = bk.x + (ins.length ? 0.042 : -0.042); el.z = bk.z; resetElectro(S);
    return msg(el.label + '已插入' + (d.contents.length ? K.reagentName(d.contents[0]) : '溶液') + '。', '');
  }
  function removeElectrode(S, el, bk) {
    if (!el.data.in) return msg(el.label + '本来就不在烧杯里。', 'warn');
    el.data.in = false; K.home(el); resetElectro(S);
    return msg('已取出' + el.label + '。', '');
  }
  function connectElectro(S, bk) {
    var d = bk.data, ins = K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; });
    if (!d.contents.length) return msg('烧杯里还没有电解质溶液。', 'warn');
    if (ins.length < 2) return msg('需要两根电极同时插入烧杯，才能与电流计组成闭合回路。', 'warn');
    var rid = d.contents[0], rank = { zn: 1, fe: 2, cu: 3 }, a = ins[0], b = ins[1];
    var anode = rank[a.data.metal] <= rank[b.data.metal] ? a : b, cathode = anode === a ? b : a;
    var same = a.data.metal === b.data.metal;
    var pair = { zn: 'Zn', fe: 'Fe', cu: 'Cu' }[a.data.metal] + '–' + { zn: 'Zn', fe: 'Fe', cu: 'Cu' }[b.data.metal];
    if (a.data.metal === b.data.metal) pair = 'Cu–Cu'; else { var nm = { zn: 'Zn', fe: 'Fe', cu: 'Cu' }; pair = nm[anode.data.metal] + '–' + nm[cathode.data.metal]; }
    var r = electroText(pair, rid), g = K.obj(S, 'galvo'), tm = K.nowSec();
    resetElectro(S);
    g.data.needleFrom = 0; g.data.needle = r.ok ? 36 : 0; g.data.needleAt = tm; g.data.needleDur = 1.35;
    S.flags.connected = true; S.flags.electro = { ok: r.ok, txt: r.txt, pair: pair, elec: rid };
    if (r.ok) {
      anode.data.anodeDissolve = true; anode.data.dissolveAt = tm; anode.data.dissolveDur = 2.8;
      if (rid === 'cuso4') { cathode.data.deposit = true; cathode.data.depositAt = tm; cathode.data.depositDur = 2.8; }
      else if (rid === 'h2so4') { cathode.data.bubbles = true; cathode.data.bubbleIntensity = 1.1; }
      K.fx(S, 3.2);
    }
    var pairLabel = pair === 'Cu–Cu' ? 'Cu–Cu' : pair;
    var elecLabel = rid === 'h2so4' ? '稀硫酸' : (rid === 'cuso4' ? '硫酸铜' : '乙醇');
    var exp = rid === 'ethanol' ? '原电池 · 乙醇' : ('原电池 · ' + pairLabel + ' ' + elecLabel);
    var sum = r.ok ? (pairLabel + ' ' + elecLabel + '原电池：' + r.txt.replace(/^电流计指针偏转；/, '电流计指针偏转，')) : r.txt;
    S.flags.electro.exp = pair === 'Cu–Cu' ? '原电池 · Cu–Cu' : exp;
    S.flags.electro.sum = pair === 'Cu–Cu' ? 'Cu–Cu 电极组合，电流计不偏转，不能形成原电池。' : (rid === 'ethanol' ? '乙醇为非电解质，溶液不导电，电流计指针不偏转。' : exp + '：' + r.txt.replace(/^电流计指针偏转；/, ''));
    return msg((r.ok ? '导线已连接：指针偏转约 36°。' : '导线已连接：指针不偏转。') + r.txt, r.ok ? 'ok' : 'warn');
  }

  K.add({
    id: 'chem-bench-plating', station: 'bench', subject: 'chem', title: '电镀铜（铁钉镀铜）',
    goal: '以 CuSO₄ 溶液为电镀液，铜片作阳极、铁钉作阴极，接通 2–3 V 直流电源，观察铁钉表面析出红色铜。',
    note: ['先在烧杯里倒入 CuSO₄ 溶液（倒入 NaCl 溶液不能镀铜——没有 Cu²⁺）。', '把铁钉和铜片拖到烧杯里插入，再选中直流电源接通 2–3 V。', '电镀前铁钉需要打磨、除油、除锈并洗净；这里已模拟处理好的铁钉。'],
    safety: ['电镀液含 Cu²⁺，废液倒入含重金属废液桶；通电时不要触碰电极。'],
    setup: function (S) {
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（电镀槽）', x: 0.0, z: 0.08, data: { contents: [], level: 0, liquidColor: [204, 228, 236], electro: true } });
      bottle(S, 'cuso4', -0.76, -0.12); bottle(S, 'nacl', -0.76, 0.10);
      K.mk(S, { uid: 'el_nail', model: 'electrodeStrip', label: '铁钉（待镀件）', x: 0.30, z: -0.16, data: { metal: 'fe', kind: 'nail' } });
      K.mk(S, { uid: 'el_cu', model: 'electrodeStrip', label: '铜片（阳极）', x: 0.12, z: -0.16, data: { metal: 'cu', kind: 'strip' } });
      K.mk(S, { uid: 'power', model: 'powerSupply', label: '直流电源', x: 0.48, z: 0.02, data: { on: false, voltage: 2.5 }, tagColor: [96, 150, 200] });
      S.flags.plated = false;
    },
    steps: [
      { text: '向烧杯倒入 CuSO₄ 溶液', hint: '电镀液必须含有镀层金属离子——选蓝色 CuSO₄ 溶液瓶倒入烧杯。', target: function () { return 'beaker'; }, done: function (S) { var d = K.obj(S, 'beaker').data; return d.contents[0] === 'cuso4'; } },
      { text: '把铁钉与铜片插入烧杯', hint: '把铁钉（阴极）和铜片（阳极）分别拖到烧杯里。', target: function () { return 'beaker'; }, done: function (S) { return K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; }).length >= 2; } },
      { text: '选中直流电源，接通 2–3 V 直流电', hint: '铜片接正极、铁钉接负极；接通后铁钉表面会析出红色铜。', target: function () { return 'power'; }, done: function (S) { return !!S.flags.plated; } },
      { text: '核对电极反应与现象，记入记录本', hint: '右侧显示电镀结论，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var bk = K.obj(S, 'beaker');
      if (obj.model === 'reagentBottle') return [{ id: 'pour', label: '倒入烧杯', primary: true }];
      if (obj.model === 'electrodeStrip') return [{ id: obj.data.in ? 'takeOut' : 'insert', label: obj.data.in ? '从烧杯取出' : '插入烧杯', primary: !obj.data.in }];
      if (obj.uid === 'power') return [{ id: 'toggle', label: obj.data.on ? '断开电源' : '接通 2–3 V 直流电源', primary: !obj.data.on }];
      if (obj.uid === 'beaker' && bk.data.contents.length && !K.byModel(S, 'electrodeStrip').some(function (e) { return e.data.in; })) return [{ id: 'empty', label: '倒掉溶液并清洗烧杯' }];
      return [];
    },
    act: function (S, obj, id) {
      var bk = K.obj(S, 'beaker');
      if (id === 'pour') return pourPlating(S, obj);
      if (id === 'insert') return insertPlating(S, obj);
      if (id === 'takeOut') return takeOutPlating(S, obj);
      if (id === 'empty') { clearBeaker(bk.data); resetPlating(S); return msg('已倒掉溶液并清洗烧杯。', ''); }
      if (id === 'toggle') return togglePower(S, obj);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'beaker' && src.model === 'reagentBottle') { var r = pourPlating(S, src); r.handled = true; return r; }
      if (dst.uid === 'beaker' && src.model === 'electrodeStrip') { var q = insertPlating(S, src); q.handled = true; return q; }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'beaker') { var d = obj.data; return d.contents.length ? K.reagentName(d.contents[0]) : '空烧杯'; }
      if (obj.uid === 'el_nail') return obj.data.coated ? '已镀铜' : (obj.data.in ? '已插入' : '');
      if (obj.uid === 'el_cu') return obj.data.in ? '已插入' : '';
      if (obj.uid === 'power') return obj.data.on ? '通电 2.5 V' : '断开';
      return '';
    },
    readouts: function (S) {
      var d = K.obj(S, 'beaker').data, pw = K.obj(S, 'power'), nail = K.obj(S, 'el_nail');
      return [{ label: '电镀液', value: d.contents.length ? K.reagentName(d.contents[0]) : '未倒入' }, { label: '电源', value: pw.data.on ? '接通 2.5 V' : '断开' }, { label: '铁钉表面', value: nail.data.coated ? '覆盖一层红色铜' : '无明显变化' }];
    },
    result: function (S) {
      if (!S.flags.plated) return null;
      return { ok: true, title: '铁钉表面析出红色铜 · 电镀成功', lines: ['阴极（铁钉）：Cu²⁺ + 2e⁻ = Cu，铁钉表面覆盖一层红色铜。', '阳极（铜片）：Cu − 2e⁻ = Cu²⁺，铜片逐渐溶解。', '电镀液浓度基本不变；电镀液必须含镀层金属离子（CuSO₄），NaCl 溶液不能镀铜。'], exp: '电镀 · 铁钉镀铜', sum: '2–3 V 直流电源，铜片接正极、铁钉接负极，CuSO₄ 电镀液：铁钉表面析出红色铜，铜阳极溶解。' };
    }
  });
  function resetPlating(S) { S.flags.plated = false; var pw = K.obj(S, 'power'); pw.data.on = false; delete pw.data.onAt; delete pw.data.onDur; var nail = K.obj(S, 'el_nail'); nail.data.coated = false; nail.data.deposit = false; nail.data.bubbles = false; delete nail.data.coatedAt; delete nail.data.coatedDur; delete nail.data.depositAt; delete nail.data.depositDur; var cu = K.obj(S, 'el_cu'); cu.data.bubbles = false; cu.data.anodeDissolve = false; delete cu.data.dissolveAt; delete cu.data.dissolveDur; delete cu.data.bubbleAt; delete cu.data.bubbleDur; }
  function pourPlating(S, b) {
    var bk = K.obj(S, 'beaker'), d = bk.data, rid = b.uid.slice(2); K.home(b);
    if (d.contents.length) return msg('烧杯里已有溶液；先点烧杯“倒掉溶液并清洗”再换溶液。', 'warn');
    if (K.byModel(S, 'electrodeStrip').some(function (e) { return e.data.in; })) return msg('先把电极取出来，再倒入溶液。', 'warn');
    d.contents = [rid]; K.lvl(d, 0.55, 0.9); K.tint(d, 'liquid', K.liquidColor(rid), 1.1); resetPlating(S); K.fx(S, 1.6);
    return msg('已倒入' + K.reagentName(rid) + '。' + (rid === 'nacl' ? '注意：NaCl 溶液里没有 Cu²⁺，能镀上铜吗？' : '再放入铁钉和铜片。'), '');
  }
  function insertPlating(S, el) {
    var bk = K.obj(S, 'beaker'), d = bk.data;
    if (el.data.in) return msg(el.label + '已经在烧杯里了。', 'warn');
    if (!d.contents.length) return msg('烧杯里还没有电镀液，先倒入 CuSO₄ 溶液。', 'warn');
    var ins = K.byModel(S, 'electrodeStrip').filter(function (e) { return e.data.in; });
    if (ins.length >= 2) return msg('烧杯里已经有两根电极了。', 'warn');
    el.data.in = true; el.x = bk.x + (ins.length ? 0.042 : -0.042); el.z = bk.z; resetPlating(S);
    return msg(el.label + '已插入电镀液。', '');
  }
  function takeOutPlating(S, el) { if (!el.data.in) return msg(el.label + '不在烧杯里。', 'warn'); el.data.in = false; K.home(el); resetPlating(S); return msg('已取出' + el.label + '。', ''); }
  function togglePower(S, pw) {
    var bk = K.obj(S, 'beaker'), d = bk.data, nail = K.obj(S, 'el_nail'), cu = K.obj(S, 'el_cu');
    if (pw.data.on) { pw.data.on = false; resetPlating(S); return msg('已断开电源。', ''); }
    if (!d.contents.length) return msg('烧杯里还没有电镀液。', 'warn');
    if (!(nail.data.in && cu.data.in)) return msg('铁钉和铜片都要插入烧杯，才能形成电镀回路。', 'warn');
    if (d.contents[0] === 'nacl') return msg('不能电镀：NaCl 溶液中没有 Cu²⁺，阴极不会析出铜。请倒掉 NaCl 溶液，换用 CuSO₄ 溶液。', 'bad');
    if (d.contents[0] !== 'cuso4') return msg('电镀液必须含镀层金属离子（CuSO₄ 溶液）。', 'warn');
    var tm = K.nowSec();
    pw.data.on = true; pw.data.onAt = K.nowSec(); pw.data.onDur = 1.15; S.flags.plated = true; nail.data.coated = true; nail.data.coatedAt = tm; nail.data.coatedDur = 3.0; nail.data.deposit = true; nail.data.depositAt = tm; nail.data.depositDur = 3.0;
    cu.data.anodeDissolve = true; cu.data.dissolveAt = tm; cu.data.dissolveDur = 3.0; K.fx(S, 3.4);
    return msg('接通 2.5 V 直流电：铁钉（阴极）表面逐渐覆盖一层红色铜，铜片（阳极）逐渐溶解。点击“记入记录本”保存结果。', 'ok');
  }

  K.add({
    id: 'chem-bench-waterbath', station: 'bench', subject: 'chem', title: '温度对唾液淀粉酶活性的影响（水浴）',
    goal: '设定水浴温度并保温 5 min，再向试管中滴加碘液，观察溶液是否变蓝，判断唾液淀粉酶的最适温度。',
    note: ['先选中恒温水浴锅，点击“设定温度”选择温度（37 / 0 / 60 / 80 / 100 ℃），再点“启动水浴保温 5 min”。', '保温完成后，把碘液滴瓶拖到水浴锅上（或选中滴瓶点“滴入试管”）。', '37 ℃ 接近唾液淀粉酶最适温度；低温抑制酶活性，高温使酶变性失活。'],
    safety: ['水浴锅通电时不要触碰水槽；取放试管注意防烫。', '碘液有刺激性，废液倒入含毒废液桶。'],
    setup: function (S) {
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '恒温水浴锅', x: 0.0, z: 0.02, data: { running: false, temp: 37, tubeColor: [214, 228, 232] } });
      K.mk(S, { uid: 'iodine', model: 'dropperBottle', label: '碘液滴瓶', x: 0.52, z: 0.16, data: { color: [184, 134, 54] } });
      S.flags.tempSet = false; S.flags.warmed = false; S.flags.iodine = false; S.flags.tempAt = null;
    },
    steps: [
      { text: '选中恒温水浴锅，设定水浴温度（如 37 ℃）', hint: '点“设定温度”循环选择 37→0→60→80→100 ℃。', target: function () { return 'bath'; }, done: function (S) { return !!S.flags.tempSet; } },
      { text: '启动水浴并保温 5 min', hint: '点“启动水浴保温 5 min”，使试管中的反应液达到设定温度。', target: function (S) { return 'bath'; }, done: function (S) { return !!S.flags.warmed; } },
      { text: '把碘液滴瓶拖到水浴锅上，向试管滴加碘液', hint: '观察溶液颜色：不变蓝说明淀粉已被水解；变蓝说明酶没有起作用。', target: function (S) { return S.flags.warmed && !S.flags.iodine ? 'iodine' : null; }, done: function (S) { return !!S.flags.iodine; } },
      { text: '分析温度与酶活性的关系，记入记录本', hint: '右侧显示检测结果与原因，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var b = obj.data;
      if (obj.uid === 'bath') return [{ id: 'temp', label: '设定温度（循环：37→0→60→80→100 ℃）', disabled: b.running }, { id: 'run', label: b.running ? '停止水浴' : '启动水浴保温 5 min', primary: !b.running }];
      if (obj.uid === 'iodine') return [{ id: 'drop', label: '滴入试管', primary: true }];
      return [];
    },
    act: function (S, obj, id) {
      var b = K.obj(S, 'bath').data;
      if (id === 'temp') {
        if (b.running) return msg('水浴运行中不能改温度，先停止水浴。', 'warn');
        var list = [37, 0, 60, 80, 100], i = list.indexOf(b.temp); b.temp = list[(i + 1) % list.length]; S.flags.tempSet = true; S.flags.warmed = false; S.flags.iodine = false; S.flags.tempAt = null; K.tween(b, 'tubeColor', [214, 228, 232], 1.0); delete b.turbid; b.bubbles = false; K.fx(S, 1.3);
        return msg('水浴温度设定为 ' + b.temp + ' ℃。点“启动水浴保温 5 min”。', '');
      }
      if (id === 'run') {
        if (b.running) { b.running = false; S.flags.warmed = false; K.tween(b, 'tubeColor', [214, 228, 232], 0.9); b.bubbles = false; S.flags.iodine = false; return msg('已停止水浴加热。', ''); }
        if (!S.flags.tempSet) return msg('请先点“设定温度”选择水浴温度。', 'warn');
        b.running = true; b.bubbles = b.temp >= 90; S.flags.warmed = true;
        return msg('水浴已升至 ' + b.temp + ' ℃ 并保温 5 min，两支试管中的反应液已达到设定温度。现在滴加碘液检测。', 'ok');
      }
      if (id === 'drop') return dropIodine(S, obj);
      return null;
    },
    drop: function (S, src, dst) { if (!dst) return null; if (src.uid === 'iodine' && dst.uid === 'bath') { var r = dropIodine(S, src); r.handled = true; return r; } return null; },
    tag: function (S, obj) { if (obj.uid === 'bath') return obj.data.temp + ' ℃' + (obj.data.running ? ' · 保温中' : ' · 待机'); if (obj.uid === 'iodine') return S.flags.iodine ? '已滴加' : ''; return ''; },
    readouts: function (S) {
      var b = K.obj(S, 'bath').data;
      var obs = S.flags.iodine ? (S.flags.tempAt === '37' ? '溶液不变蓝（或很浅）' : '溶液变蓝') : '未滴加碘液';
      return [{ label: '设定温度', value: b.temp + ' ℃' }, { label: '水浴状态', value: b.running ? '保温中（5 min）' : '待机' }, { label: '试管现象', value: obs }];
    },
    result: function (S) {
      if (!S.flags.iodine) return null; var t = S.flags.tempAt; K.home(K.obj(S, 'iodine'));
      if (t === '37') return { ok: true, title: '碘液检测 · 37 ℃ 不变蓝（酶活性高）', lines: ['溶液遇碘不变蓝（或很浅）：淀粉在唾液淀粉酶作用下水解为麦芽糖。', '37 ℃ 接近唾液淀粉酶的最适温度，酶活性高，淀粉被水解。'], exp: '温度对唾液淀粉酶活性的影响 · 37 ℃', sum: '37 ℃ 水浴 5 min 后加碘液：不变蓝，淀粉被唾液淀粉酶水解。' };
      if (t === '0') return { ok: false, title: '碘液检测 · 0 ℃ 变蓝（酶活性受抑制）', lines: ['溶液变蓝：淀粉没有被水解，遇碘变蓝。', '0 ℃ 低温抑制唾液淀粉酶的活性，酶分子结构未被破坏，温度回升后活性可恢复。'], exp: '温度对唾液淀粉酶活性的影响 · 0 ℃', sum: '0 ℃ 冰水浴后加碘液：变蓝，低温抑制酶活性。' };
      return { ok: false, title: '碘液检测 · ' + t + ' ℃ 变蓝（酶已失活）', lines: ['溶液变蓝：淀粉没有被水解，遇碘变蓝。', t + ' ℃ 高温破坏唾液淀粉酶的空间结构，酶变性失活。'], exp: '温度对唾液淀粉酶活性的影响 · ' + t + ' ℃', sum: t + ' ℃ 水浴后加碘液：变蓝，高温使酶变性失活。' };
    }
  });
  function dropIodine(S, bottle) {
    var b = K.obj(S, 'bath').data;
    if (!S.flags.warmed || !b.running) return msg('先启动水浴保温 5 min，让试管达到设定温度，再滴加碘液。', 'warn');
    if (S.flags.iodine) return msg('试管中已经滴加过碘液了。', 'warn');
    S.flags.iodine = true; S.flags.tempAt = String(b.temp);
    K.tint(K.obj(S, 'iodine').data, 'liquid', [196, 146, 60], 0.8);
    if (b.temp === 37) { K.tween(b, 'tubeColor', [214, 228, 232], 1.2); return msg('滴入碘液：两支试管中的溶液均不变蓝（或很浅）。37 ℃ 接近唾液淀粉酶的最适温度，淀粉已被水解。', 'ok'); }
    K.tween(b, 'tubeColor', [84, 108, 196], 2.4); b.turbid = true; b.turbidColor = [116, 140, 212]; b.turbidAt = K.nowSec(); b.turbidDur = 2.2; K.fx(S, 3.0);
    return msg('滴入碘液：溶液逐渐变蓝。' + b.temp + ' ℃ ' + (b.temp === 0 ? '低温抑制唾液淀粉酶活性' : '高温使唾液淀粉酶变性失活') + '，淀粉未被分解。', 'warn');
  }

  K.add({
    id: 'chem-hood-ester', station: 'hood', subject: 'chem', title: '乙酸乙酯的制备',
    goal: '按正确顺序加入乙醇、碎瓷片、浓硫酸、乙酸，调整导管口在 Na₂CO₃ 液面上方后加热，观察油状乙酸乙酯层。',
    note: ['加料顺序：乙醇 → 碎瓷片（防暴沸）→ 缓慢加浓硫酸并冷却 → 乙酸 → 调整导管口 → 加热。', '拖动试剂瓶/碎瓷片到圆底烧瓶；拖动酒精灯到三脚架（或选中酒精灯点加热）。', '导管口要在饱和 Na₂CO₃ 液面上方，防止倒吸；饱和 Na₂CO₃ 中和乙酸、溶解乙醇、降低乙酸乙酯溶解度。'],
    safety: ['通风柜内操作，排风运行、视窗半开；浓硫酸具有强腐蚀性，缓慢加入并不断振荡。', '酒精灯用灯帽盖灭，禁止嘴吹。'],
    setup: function (S) {
      K.mk(S, { uid: 'tripod', model: 'tripod', label: '三脚架（石棉网）', x: -0.42, z: -0.06, fixed: true, data: {} });
      K.mk(S, { uid: 'flask', model: 'roundFlask', label: '圆底烧瓶', x: -0.42, z: -0.06, data: { lift: 0.19, level: 0, liquidColor: [204, 228, 236], chips: false, boiling: false, steam: false } });
      K.mk(S, { uid: 'lamp', model: 'alcoholLamp', label: '酒精灯', x: -0.72, z: 0.06, data: { lit: false } });
      K.mk(S, { uid: 'delivery', model: 'deliveryTube', label: '导气管', x: 0, z: 0, noPick: true, data: { dip: false } });
      K.mk(S, { uid: 'receiver', model: 'beaker', label: '饱和 Na₂CO₃ 溶液', x: 0.42, z: 0.12, data: { contents: ['na2co3'], level: 0.42, liquidColor: [210, 226, 232], precip: null, oil: false } });
      bottle(S, 'ethanol', -0.74, 0.22); bottle(S, 'h2so4', -0.58, 0.28); bottle(S, 'ch3cooh', -0.42, 0.28);
      K.mk(S, { uid: 'chips', model: 'sampleDish', label: '碎瓷片', x: -0.14, z: 0.24, data: { color: [236, 232, 216] } });
      S.flags.stage = 0; S.flags.tubeOk = false;
    },
    steps: [
      { text: '加入乙醇（把乙醇瓶拖到圆底烧瓶）', hint: '先加乙醇，液体不超过烧瓶容积的 1/3。', target: function (S) { return S.flags.stage === 0 ? 'b_ethanol' : null; }, done: function (S) { return S.flags.stage >= 1; } },
      { text: '加入碎瓷片（防暴沸）', hint: '把碎瓷片拖到圆底烧瓶里，防止液体加热时暴沸。', target: function (S) { return S.flags.stage === 1 ? 'chips' : null; }, done: function (S) { return S.flags.stage >= 2; } },
      { text: '缓慢加入浓硫酸并冷却', hint: '浓硫酸沿瓶壁缓慢加入，边加边振荡，冷却后再加乙酸。', target: function (S) { return S.flags.stage === 2 ? 'b_h2so4' : null; }, done: function (S) { return S.flags.stage >= 3; } },
      { text: '加入乙酸', hint: '把乙酸瓶拖到圆底烧瓶。', target: function (S) { return S.flags.stage === 3 ? 'b_ch3cooh' : null; }, done: function (S) { return S.flags.stage >= 4; } },
      { text: '把导管口置于饱和 Na₂CO₃ 液面上方', hint: '选中导气管，点“导管口置于液面上方”；浸入液面下会倒吸。', target: function (S) { return S.flags.stage >= 4 && !S.flags.tubeOk ? 'delivery' : null; }, done: function (S) { return !!S.flags.tubeOk && !K.obj(S, 'delivery').data.dip; } },
      { text: '点燃酒精灯加热反应', hint: '把酒精灯拖到三脚架下（或选中酒精灯点“点燃加热”），加热后观察接收烧杯中的油状液层。', target: function (S) { return S.flags.stage >= 4 && S.flags.tubeOk && S.flags.stage < 5 ? 'lamp' : null; }, done: function (S) { return S.flags.stage >= 5; } },
      { text: '观察油状乙酸乙酯层，记入记录本', hint: '饱和 Na₂CO₃ 溶液表面出现油状液层并闻到果香味，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      if (obj.model === 'reagentBottle' || obj.uid === 'chips') return [{ id: 'add', label: '加入圆底烧瓶', primary: true }];
      if (obj.uid === 'lamp') return obj.data.lit ? [{ id: 'snuff', label: '盖灭酒精灯' }] : [{ id: 'heat', label: '点燃并移到三脚架下加热', primary: true }];
      if (obj.uid === 'delivery') return [{ id: 'up', label: '导管口置于液面上方', primary: !S.flags.tubeOk }, { id: 'down', label: '导管口浸入液面下' }];
      if (obj.uid === 'flask' && S.flags.stage > 0 && S.flags.stage < 5) return [{ id: 'reset', label: '倒掉反应液重新制备' }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'add') return addFlask(S, obj.uid);
      if (id === 'heat') return heatEster(S);
      if (id === 'snuff') { obj.data.lit = false; var f = K.obj(S, 'flask'); f.data.boiling = false; f.data.steam = false; f.data.steamFadeAt = K.nowSec(); f.data.steamFadeDur = 2.2; K.fx(S, 2.6); return msg('用灯帽盖灭酒精灯（不可用嘴吹灭）。', ''); }
      if (id === 'up') return setTubePos(S, false);
      if (id === 'down') return setTubePos(S, true);
      if (id === 'reset') return resetEster(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if ((dst.uid === 'flask' || dst.uid === 'tripod') && (src.model === 'reagentBottle' || src.uid === 'chips')) { var r = addFlask(S, src.uid); r.handled = true; K.home(src); return r; }
      if (dst.uid === 'tripod' || dst.uid === 'flask') { if (src.uid === 'lamp') { var q = heatEster(S); K.home(src); q.handled = true; return q; } }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'flask') return S.flags.stage >= 4 ? '反应液就绪' : (S.flags.stage > 0 ? '已加料 ' + S.flags.stage + '/4' : '空烧瓶');
      if (obj.uid === 'receiver') return obj.data.oil ? '有油状液层' : '';
      if (obj.uid === 'lamp') return obj.data.lit ? '加热中' : '';
      if (obj.uid === 'delivery') return obj.data.dip ? '液面下（会倒吸）' : (S.flags.tubeOk ? '液面上方' : '');
      return '';
    },
    readouts: function (S) {
      var names = ['—', '已加乙醇', '已加碎瓷片', '已加浓硫酸', '已加乙酸', '加热反应'];
      return [{ label: '加料进度', value: names[S.flags.stage] }, { label: '导管口位置', value: K.obj(S, 'delivery').data.dip ? '浸入液面下' : (S.flags.tubeOk ? '在液面上方' : '未调整') }, { label: '接收烧杯', value: K.obj(S, 'receiver').data.oil ? '上层出现油状液体（乙酸乙酯）' : '饱和 Na₂CO₃ 溶液，暂无变化' }];
    },
    result: function (S) {
      if (S.flags.stage < 5) return null;
      return { ok: true, title: '制备完成 · 乙酸乙酯', lines: ['现象：饱和 Na₂CO₃ 溶液表面出现油状液体，可闻到果香味；乙酸乙酯难溶于水、密度比水小，在液面上层。', '方程式：CH₃COOH + C₂H₅OH ⇌(浓硫酸, Δ) CH₃COOC₂H₅ + H₂O', '饱和 Na₂CO₃ 溶液的作用：中和乙酸、溶解乙醇、降低乙酸乙酯的溶解度，便于分层。', '导管口位于液面上方，防止倒吸；碎瓷片防止暴沸。'], exp: '乙酸乙酯的制备', sum: '乙醇+碎瓷片，缓加浓硫酸并冷却后加乙酸，导管口置于饱和 Na₂CO₃ 液面上方加热；生成有果香味的油状乙酸乙酯。' };
    }
  });
  var EST_NEED = ['b_ethanol', 'chips', 'b_h2so4', 'b_ch3cooh'], EST_NAMES = ['乙醇', '碎瓷片', '浓硫酸', '乙酸'], EST_TIPS = ['先加乙醇。', '乙醇之后加碎瓷片防暴沸。', '碎瓷片之后缓慢加浓硫酸并冷却。', '浓硫酸之后再加乙酸。'];
  function addFlask(S, uid) {
    var st = S.flags.stage, idx = EST_NEED.indexOf(uid), f = K.obj(S, 'flask').data;
    if (st >= 4) return msg('反应液已经配好；接下来调整导管口位置并加热。', 'warn');
    if (idx !== st) return msg('加料顺序不对：现在应先加入「' + EST_NAMES[st] + '」。' + (st === 0 ? EST_TIPS[0] : '正确顺序：乙醇 → 碎瓷片 → 浓硫酸 → 乙酸。'), 'warn');
    S.flags.stage = st + 1;
    if (uid === 'b_ethanol') { K.lvl(f, 0.22, 0.8); K.tint(f, 'liquid', [204, 228, 236], 0.9); K.fx(S, 1.2); return msg('已加入乙醇。接着加入碎瓷片防暴沸。', 'ok'); }
    if (uid === 'chips') { f.chips = true; K.fx(S, 0.8); return msg('已加入碎瓷片：加热时碎瓷片提供气化中心，防止暴沸。', 'ok'); }
    if (uid === 'b_h2so4') { K.lvl(f, 0.32, 0.9); K.tint(f, 'liquid', [210, 222, 214], 1.2); K.fx(S, 1.4); return msg('浓硫酸已缓慢加入并振荡冷却：起催化剂和吸水剂作用。', 'ok'); }
    K.lvl(f, 0.44, 0.9); K.tint(f, 'liquid', [212, 224, 228], 1.0); K.fx(S, 1.3); return msg('已加入乙酸。下一步：调整导管口到 Na₂CO₃ 液面上方。', 'ok');
  }
  function setTubePos(S, dip) {
    if (S.flags.stage < 4) return msg('先把反应液按顺序配好（乙醇→碎瓷片→浓硫酸→乙酸），再调整导管。', 'warn');
    if (S.flags.stage >= 5) return msg('正在加热反应，不要移动导管。', 'warn');
    var d = K.obj(S, 'delivery').data; d.dip = !!dip;
    if (dip) { S.flags.tubeOk = false; return msg('导管口浸入 Na₂CO₃ 液面以下：加热时气体溶解、压强减小会引起倒吸！请调整到液面上方。', 'bad'); }
    S.flags.tubeOk = true; return msg('导管口位于饱和 Na₂CO₃ 液面上方，能防止倒吸。可以点燃酒精灯加热了。', 'ok');
  }
  function heatEster(S) {
    var f = K.obj(S, 'flask').data, rec = K.obj(S, 'receiver').data, lamp = K.obj(S, 'lamp').data, del = K.obj(S, 'delivery').data;
    if (S.flags.stage >= 5) return msg('正在加热制备乙酸乙酯。', '');
    if (S.flags.stage < 4) return msg('加料顺序不对：先按「乙醇 → 碎瓷片 → 浓硫酸 → 乙酸」配好反应液，再加热。', 'warn');
    if (del.dip) return msg('导管口浸在液面以下，会倒吸！先把导管口调整到液面上方。', 'bad');
    if (!S.flags.tubeOk) return msg('先把导管口调整到 Na₂CO₃ 液面上方，再加热。', 'warn');
    var tm = K.nowSec();
    lamp.lit = true; f.boiling = true; f.boilAt = tm; f.boilDur = 1.4; f.steam = true; delete f.steamFadeAt;
    rec.oil = true; rec.oilAt = tm; rec.oilDur = 3.2; K.lvl(rec, Math.max(0.42, rec.level || 0.42), 0.9); S.flags.stage = 5; K.fx(S, 3.6);
    return msg('酒精灯加热：圆底烧瓶中液体逐渐沸腾，乙酸乙酯蒸气经导管冷凝后在饱和 Na₂CO₃ 溶液液面上方形成油状液层，并能闻到果香味。', 'ok');
  }
  function resetEster(S) {
    var f = K.obj(S, 'flask').data, rec = K.obj(S, 'receiver').data, lamp = K.obj(S, 'lamp').data, del = K.obj(S, 'delivery').data;
    f.level = 0; K.tint(f, 'liquid', [204, 228, 236], 0.8); f.chips = false; f.boiling = false; f.steam = false; delete f.boilAt; delete f.boilDur; delete f.steamFadeAt; delete f.steamFadeDur;
    rec.oil = false; delete rec.oilAt; delete rec.oilDur; K.clearTw(f, ['level', 'liquid']); K.clearTw(rec, ['level', 'oil']); lamp.lit = false; del.dip = false;
    S.flags.stage = 0; S.flags.tubeOk = false;
    return msg('已倒掉反应液，装置复位，可重新制备。', '');
  }

  K.add({
    id: 'chem-instrument-ph', station: 'instrument', subject: 'chem', title: '用 pH 计测定溶液的 pH',
    goal: '把待测液倒入样品杯，用 pH 4.00 标准缓冲液校准电极，冲洗吸干后测定待测液 pH。',
    note: ['点试剂瓶“倒入样品杯”或直接把试剂瓶拖到样品杯；每次测一种待测液。', '电极必须先在 pH 4.00 缓冲液里校准，再冲洗吸干后放入待测液读数。', '可测：稀盐酸、NaOH 溶液、CuSO₄ 溶液、NaCl 溶液。'],
    safety: ['电极玻璃膜很薄，轻拿轻放，不要碰杯壁；测完一种溶液要洗净电极。', '待测废液按类别收集，含重金属的 CuSO₄ 倒入重金属废液桶。'],
    setup: function (S) {
      K.mk(S, { uid: 'meter', model: 'phMeter', label: 'pH 计', x: -0.40, z: -0.15, data: { calibrated: false, display: '--' } });
      K.mk(S, { uid: 'electrode', model: 'phElectrode', label: 'pH 复合电极', x: -0.18, z: 0.10, data: { in: null } });
      K.mk(S, { uid: 'buffer', model: 'beaker', label: 'pH 4.00 标准缓冲液', x: -0.58, z: 0.12, data: { contents: ['buffer'], level: 0.5, liquidColor: [210, 228, 236], locked: true } });
      K.mk(S, { uid: 'sample', model: 'beaker', label: '样品杯', x: 0.06, z: 0.14, data: { contents: [], level: 0, liquidColor: [204, 228, 236] } });
      K.mk(S, { uid: 'wash', model: 'washBottle', label: '蒸馏水洗瓶', x: 0.34, z: 0.12, data: { alcohol: false } });
      bottle(S, 'hcl', -0.04, -0.19); bottle(S, 'naoh', 0.14, -0.19); bottle(S, 'cuso4', 0.32, -0.19); bottle(S, 'nacl', 0.50, -0.19);
      S.flags.wasBuffer = false; S.flags.calibrated = false; S.flags.rinsed = false; S.flags.measured = false; S.flags.ph = null; S.flags.sample = null;
    },
    steps: [
      { text: '把待测液倒入样品杯（拖试剂瓶到样品杯）', hint: '任选一种待测液：稀盐酸、NaOH 溶液、CuSO₄ 溶液或 NaCl 溶液。', target: function (S) { return S.flags.sample ? null : 'sample'; }, done: function (S) { return K.obj(S, 'sample').data.contents.length >= 1; } },
      { text: '把电极浸入 pH 4.00 标准缓冲液', hint: '选中电极点“浸入缓冲液”，或把电极拖到缓冲液烧杯。', target: function (S) { return S.flags.wasBuffer ? null : 'buffer'; }, done: function (S) { return !!S.flags.wasBuffer; } },
      { text: '选中 pH 计，点“校准 pH 计”', hint: '用 pH 4.00 标准缓冲液定位，显示 4.00 即校准完成。', target: function (S) { return S.flags.wasBuffer && !S.flags.calibrated ? 'meter' : null; }, done: function (S) { return !!S.flags.calibrated; } },
      { text: '用蒸馏水冲洗电极并用滤纸吸干', hint: '选中电极点“冲洗并吸干”，或把洗瓶拖到电极。', target: function (S) { return S.flags.calibrated && !S.flags.rinsed ? 'electrode' : null; }, done: function (S) { return !!S.flags.rinsed; } },
      { text: '把电极浸入待测液，读取 pH', hint: '选中电极点“浸入待测液”，示数稳定后读取。', target: function (S) { return S.flags.rinsed && !S.flags.measured ? 'electrode' : null; }, done: function (S) { return !!S.flags.measured; } },
      { text: '判断溶液酸碱性，记入记录本', hint: 'pH<7 酸性，pH=7 中性，pH>7 碱性；确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, sm = K.obj(S, 'sample');
      if (obj.model === 'reagentBottle') return [{ id: 'pour', label: '倒入样品杯', primary: true }];
      if (obj.uid === 'electrode') {
        return [{ id: 'toBuffer', label: '浸入缓冲液', primary: obj.data.in !== 'buffer' && !f.calibrated }, { id: 'rinse', label: '冲洗并吸干', primary: f.calibrated && !f.rinsed, disabled: !f.calibrated || f.rinsed }, { id: 'toSample', label: '浸入待测液', primary: f.rinsed && !f.measured, disabled: !f.calibrated || !f.rinsed || !sm.data.contents.length }];
      }
      if (obj.uid === 'meter') return [{ id: 'calibrate', label: '校准 pH 计', primary: !f.calibrated, disabled: obj.data.in === 'sample' && f.calibrated }];
      if (obj.uid === 'wash') return [{ id: 'rinse', label: '冲洗电极', primary: f.calibrated && !f.rinsed, disabled: !f.calibrated || f.rinsed }];
      if (obj.uid === 'sample' && sm.data.contents.length) return [{ id: 'empty', label: '倒掉并清洗样品杯' }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'pour') return pourSample(S, obj);
      if (id === 'toBuffer') return putElectrode(S, 'buffer');
      if (id === 'toSample') return putElectrode(S, 'sample');
      if (id === 'rinse') return rinseElectrode(S);
      if (id === 'calibrate') return calibratePh(S);
      if (id === 'empty') { var sm = K.obj(S, 'sample'); clearBeaker(sm.data); S.flags.sample = null; S.flags.measured = false; S.flags.ph = null; var el = K.obj(S, 'electrode'); el.data.in = null; K.home(el); return msg('已倒掉并清洗样品杯。请重新倒入待测液，再浸入电极。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'sample' && src.model === 'reagentBottle') { var r = pourSample(S, src); r.handled = true; return r; }
      if (src.uid === 'electrode' && (dst.uid === 'buffer' || dst.uid === 'sample')) { var q = putElectrode(S, dst.uid); q.handled = true; return q; }
      if (src.uid === 'wash' && dst.uid === 'electrode') { var w = rinseElectrode(S); K.home(src); w.handled = true; return w; }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'meter') return obj.data.display === '--' ? '未校准' : obj.data.display;
      if (obj.uid === 'electrode') return obj.data.in === 'buffer' ? '缓冲液中' : (obj.data.in === 'sample' ? '待测液中' : '台面上');
      if (obj.uid === 'sample') { var d = obj.data; return d.contents.length ? K.reagentName(d.contents[0]) : '空'; }
      return '';
    },
    readouts: function (S) {
      var meter = K.obj(S, 'meter').data, el = K.obj(S, 'electrode').data, sm = K.obj(S, 'sample').data, f = S.flags;
      return [{ label: '校准状态', value: f.calibrated ? '已用 pH 4.00 缓冲液校准' : '未校准' }, { label: '电极位置', value: el.in === 'buffer' ? '缓冲液中' : (el.in === 'sample' ? '待测液中' : '台面上') }, { label: '待测液', value: sm.contents.length ? K.reagentName(sm.contents[0]) : '未倒入' }, { label: 'pH 读数', value: meter.display === '--' ? '--' : meter.display }];
    },
    result: function (S) {
      if (!S.flags.measured || S.flags.ph == null) return null;
      var ph = S.flags.ph, rid = S.flags.sample, name = K.reagentName(rid), ac = ph < 6.9 ? '酸性' : (ph > 7.1 ? '碱性' : '中性');
      var note = rid === 'hcl' ? 'HCl 完全电离出 H⁺，溶液显强酸性。' : rid === 'naoh' ? 'NaOH 完全电离出 OH⁻，溶液显强碱性。' : rid === 'cuso4' ? 'Cu²⁺ 水解使 CuSO₄ 溶液显弱酸性。' : 'NaCl 是强酸强碱盐，溶液显中性。';
      return { ok: true, title: name + ' · pH = ' + ph.toFixed(2) + '（' + ac + '）', lines: ['读数：pH = ' + ph.toFixed(2), '酸碱性：' + ac, '解释：' + note, '注意：电极测完一种溶液要冲洗吸干，再测下一种。'], exp: 'pH 计测定 · ' + name, sum: 'pH = ' + ph.toFixed(2) + '（' + ac + '）。' };
    }
  });
  function resetPhMeasure(S) { S.flags.measured = false; S.flags.ph = null; var m = K.obj(S, 'meter'); K.display(m.data, S.flags.calibrated ? '4.00' : '--', 0.5); }
  function pourSample(S, b) {
    var sm = K.obj(S, 'sample'), d = sm.data, rid = b.uid.slice(2); K.home(b);
    if (d.contents.length) return msg('样品杯里已有待测液；先点样品杯“倒掉并清洗”，再换一种待测液。', 'warn');
    var el = K.obj(S, 'electrode'); if (el.data.in === 'sample') { el.data.in = null; K.home(el); }
    d.contents = [rid]; K.lvl(d, 0.55, 0.9); K.tint(d, 'liquid', K.liquidColor(rid), 1.1); S.flags.sample = rid;
    S.flags.rinsed = false; resetPhMeasure(S); K.fx(S, 1.6);
    return msg('样品杯已倒入' + K.reagentName(rid) + '。', '');
  }
  function putElectrode(S, place) {
    var el = K.obj(S, 'electrode'), f = S.flags, bk = K.obj(S, place);
    if (place === 'buffer') {
      el.data.in = 'buffer'; el.x = bk.x + 0.03; el.z = bk.z; S.flags.wasBuffer = true; resetPhMeasure(S);
      return msg('电极已浸入 pH 4.00 标准缓冲液（液泡完全浸没且不触底）。', '');
    }
    if (!f.calibrated) return msg('电极还没有校准：先把电极浸入 pH 4.00 缓冲液，再点 pH 计“校准”。', 'warn');
    if (!f.rinsed) return msg('校准后电极上残留缓冲液，先用蒸馏水冲洗并用滤纸吸干，再测待测液。', 'warn');
    if (!bk.data.contents.length) return msg('样品杯里还没有待测液，先倒入待测液。', 'warn');
    el.data.in = 'sample'; el.x = bk.x + 0.03; el.z = bk.z; f.measured = true; f.ph = K.chemPh(bk.data.contents[0]); var m = K.obj(S, 'meter').data; K.display(m, f.ph.toFixed(2), 0.9); bk.data.swirlAt = K.nowSec(); bk.data.swirlDur = 1.3; K.fx(S, 1.8);
    var ac = f.ph < 6.9 ? '酸性' : (f.ph > 7.1 ? '碱性' : '中性');
    return msg('pH 计读数稳定：' + K.reagentName(bk.data.contents[0]) + ' 的 pH = ' + f.ph.toFixed(2) + '，溶液显' + ac + '。', 'ok');
  }
  function rinseElectrode(S) {
    if (!S.flags.calibrated) return msg('先校准电极，再冲洗后测样。', 'warn');
    if (S.flags.rinsed) return msg('电极已经冲洗并吸干。', '');
    var el = K.obj(S, 'electrode'); el.data.in = null; K.home(el); S.flags.rinsed = true;
    var w = K.obj(S, 'wash'); if (w) { w.data.flow = true; w.data.flowAt = K.nowSec(); w.data.flowDur = 1.5; } K.fx(S, 1.8);
    return msg('用蒸馏水冲洗电极表面，再用滤纸轻轻吸干（不要擦拭玻璃膜）。现在可以浸入待测液。', 'ok');
  }
  function calibratePh(S) {
    var el = K.obj(S, 'electrode'), m = K.obj(S, 'meter').data;
    if (el.data.in !== 'buffer') return msg('请先把电极浸入 pH 4.00 标准缓冲液，再点“校准 pH 计”。', 'warn');
    S.flags.calibrated = true; m.calibrated = true; S.flags.rinsed = false; S.flags.measured = false; S.flags.ph = null; K.display(m, '4.00', 0.7); K.fx(S, 1.4);
    return msg('pH 计已用 pH 4.00 标准缓冲液校准，显示 4.00。取出电极后用蒸馏水冲洗并吸干。', 'ok');
  }

  K.add({
    id: 'chem-instrument-balance', station: 'instrument', subject: 'chem', title: '电子天平称量（称量纸去皮法）',
    goal: '调平电子天平，把称量纸放到托盘上并去皮，再用药匙取 NaCl 或 CuSO₄·5H₂O 放在称量纸上称量。',
    note: ['顺序：调平 → 放称量纸 → 去皮（TARE）→ 取样称量。', '药品不能直接放在托盘上；称量纸要放在托盘中央。', '可称 NaCl 固体（2.35 g）或 CuSO₄·5H₂O 晶体（3.12 g）；换样品需重新去皮。'],
    safety: ['轻拿轻放样品皿，用药匙取药，不要用手直接接触药品；称完后把废纸/药品回收到指定容器。'],
    setup: function (S) {
      K.mk(S, { uid: 'bal', model: 'balance', label: '电子天平（0.01 g）', x: 0.02, z: -0.05, data: { leveled: false, display: '0.00' } });
      K.mk(S, { uid: 'paper', model: 'weighPaper', label: '称量纸', x: -0.34, z: 0.14, data: { lift: 0, powder: false, powderColor: [238, 238, 236] } });
      K.mk(S, { uid: 'dish_nacl', model: 'sampleDish', label: '氯化钠样品', x: -0.60, z: 0.0, data: { color: [236, 238, 238] } });
      K.mk(S, { uid: 'dish_cuso4', model: 'sampleDish', label: '五水硫酸铜晶体', x: -0.60, z: 0.20, data: { color: [70, 140, 214] } });
      S.flags.paperOn = false; S.flags.tared = false; S.flags.sample = null; S.flags.mass = null;
    },
    steps: [
      { text: '调平电子天平（水准泡居中）', hint: '选中天平，点“调平（水准泡居中）”。', target: function (S) { return S.flags.paperOn ? null : 'bal'; }, done: function (S) { return !!K.obj(S, 'bal').data.leveled; } },
      { text: '把称量纸放到天平托盘上', hint: '把称量纸拖到天平上，或选中称量纸点“放到天平托盘”。', target: function (S) { return S.flags.paperOn ? null : 'paper'; }, done: function (S) { return !!S.flags.paperOn; } },
      { text: '按去皮键（TARE）', hint: '称量纸放稳后点天平“去皮（TARE）”，显示屏回到 0.00 g。', target: function (S) { return S.flags.paperOn && !S.flags.tared ? 'bal' : null; }, done: function (S) { return !!S.flags.tared; } },
      { text: '从样品皿取药放到称量纸上，读取质量', hint: '把样品皿拖到天平上（或选中样品皿点“取少量样品”）；注意每换一种样品要重新去皮。', target: function (S) { return S.flags.tared && !S.flags.sample ? 'dish_nacl' : null; }, done: function (S) { return !!S.flags.sample; } },
      { text: '记录称量结果，记入记录本', hint: '右侧显示质量读数与样品名称，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, bal = K.obj(S, 'bal').data;
      if (obj.uid === 'bal') return [{ id: 'level', label: '调平（水准泡居中）', disabled: bal.leveled }, { id: 'tare', label: '去皮（TARE）', primary: f.paperOn && !f.tared, disabled: !f.paperOn || !bal.leveled }, { id: 'zero', label: '归零（重新开始）' }];
      if (obj.uid === 'paper') return [{ id: 'put', label: '放到天平托盘', primary: !f.paperOn, disabled: f.paperOn }];
      if (obj.model === 'sampleDish') return [{ id: 'take', label: '取少量样品放到称量纸', primary: f.paperOn && f.tared, disabled: !f.paperOn || !f.tared }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'level') return levelBal(S);
      if (id === 'put') return putPaper(S);
      if (id === 'tare') return tareBal(S);
      if (id === 'zero') return resetBal(S);
      if (id === 'take') return takeSample(S, obj);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.uid === 'paper' && dst.uid === 'bal') { var r = putPaper(S); r.handled = true; return r; }
      if (src.model === 'sampleDish' && (dst.uid === 'bal' || dst.uid === 'paper')) { var q = takeSample(S, src); q.handled = true; return q; }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'bal') return obj.data.display + ' g';
      if (obj.uid === 'paper') return obj.data.powder ? '已取样' : (S.flags.paperOn ? (S.flags.tared ? '已去皮' : '待去皮') : '');
      return '';
    },
    readouts: function (S) {
      var f = S.flags, bal = K.obj(S, 'bal').data, paper = K.obj(S, 'paper').data;
      var sm = f.sample === 'dish_nacl' ? '氯化钠 NaCl' : (f.sample === 'dish_cuso4' ? '五水硫酸铜 CuSO₄·5H₂O' : '未取样');
      return [{ label: '水准泡', value: bal.leveled ? '居中（已调平）' : '未调平' }, { label: '天平显示', value: bal.display + ' g' }, { label: '称量纸', value: f.paperOn ? (paper.powder ? '托盘上（有样品）' : '托盘上') : '在台面上' }, { label: '样品', value: sm }];
    },
    result: function (S) {
      if (!S.flags.sample) return null;
      var isN = S.flags.sample === 'dish_nacl', name = isN ? 'NaCl 固体' : 'CuSO₄·5H₂O 晶体', shortName = isN ? 'NaCl' : 'CuSO₄·5H₂O', m = S.flags.mass;
      return { ok: true, title: '称量完成 · ' + shortName + ' ' + m.toFixed(2) + ' g', lines: ['天平已调平，称量纸放在托盘中央并去皮（显示 0.00 g）。', '称量结果：' + name + ' ' + m.toFixed(2) + ' g（0.01 g 天平，估读到 0.01 g）。', '提示：药品不能直接放在托盘上；称量纸/表面皿要先去皮；换样品要重新去皮。'], exp: '电子天平称量 · ' + shortName, sum: '称量纸去皮后称取 ' + name + ' ' + m.toFixed(2) + ' g。' };
    }
  });
  function levelBal(S) { var b = K.obj(S, 'bal').data; if (b.leveled) return msg('天平已经调平了。', ''); b.leveled = true; return msg('已轻旋天平水平调节脚，水准泡居中，天平调平。', 'ok'); }
  function putPaper(S) {
    var f = S.flags, bal = K.obj(S, 'bal'), paper = K.obj(S, 'paper');
    if (f.paperOn) return msg('称量纸已经放在托盘上了。', 'warn');
    if (!bal.data.leveled) return msg('先调平天平，再把称量纸放到托盘上。', 'warn');
    paper.x = bal.x; paper.z = bal.z; K.tween(paper.data, 'lift', 0.143, 0.7); paper.data.powder = false; f.paperOn = true; f.tared = false; f.sample = null; f.mass = null; K.display(bal.data, '0.00', 0.6); K.fx(S, 1.0);
    return msg('称量纸已放在天平托盘中央。点天平“去皮（TARE）”，显示屏归零。', 'ok');
  }
  function tareBal(S) {
    var f = S.flags, bal = K.obj(S, 'bal').data, paper = K.obj(S, 'paper').data;
    if (!bal.leveled) return msg('天平还没调平，先调平再称量。', 'warn');
    if (!f.paperOn) return msg('托盘上还没有称量纸，药品不能直接放托盘。', 'warn');
    f.tared = true; K.display(bal, '0.00', 0.5); paper.powder = false; delete paper.powderAt; delete paper.powderDur; f.sample = null; f.mass = null;
    return msg('已按去皮键（TARE）：称量纸质量被扣除，显示屏为 0.00 g。现在可以取样称量。', 'ok');
  }
  function takeSample(S, dish) {
    var f = S.flags, bal = K.obj(S, 'bal').data, paper = K.obj(S, 'paper').data;
    if (!bal.leveled) return msg('先调平天平。', 'warn');
    if (!f.paperOn) return msg('先把称量纸放到天平托盘上。', 'warn');
    if (!f.tared) return msg('先按去皮键（TARE），把称量纸质量扣除后再取药。', 'warn');
    var isN = dish.uid === 'dish_nacl', mass = isN ? 2.35 : 3.12, tm = K.nowSec();
    K.tint(paper, 'powderColor', (dish.data.color || [236, 238, 238]).slice(), 1.0);
    paper.powder = true; paper.powderAt = tm; paper.powderDur = 1.4;
    dish.data.taken = true; dish.data.takenAt = tm; dish.data.takenDur = 0.9;
    f.sample = dish.uid; f.mass = mass; K.display(bal, mass.toFixed(2), 1.0); K.fx(S, 2.2);
    return msg('用药匙取' + (isN ? ' NaCl' : ' CuSO₄·5H₂O ') + '放到称量纸上：天平读数 ' + mass.toFixed(2) + ' g。', 'ok');
  }
  function resetBal(S) {
    var f = S.flags, bal = K.obj(S, 'bal'), paper = K.obj(S, 'paper');
    f.paperOn = false; f.tared = false; f.sample = null; f.mass = null; bal.data.leveled = false; K.display(bal.data, '0.00', 0.5);
    paper.x = paper.homeX; paper.z = paper.homeZ; K.tween(paper.data, 'lift', 0, 0.6); paper.data.powder = false; delete paper.data.powderAt; delete paper.data.powderDur;
    ['dish_nacl', 'dish_cuso4'].forEach(function (u) { var ds = K.obj(S, u); if (ds) { delete ds.data.taken; delete ds.data.takenAt; delete ds.data.takenDur; } }); K.fx(S, 1.0);
    return msg('天平已归零复位：称量纸回到台面，请重新调平、放称量纸并去皮。', '');
  }
})();
