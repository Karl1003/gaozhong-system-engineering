
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var CUC = [58, 142, 178], NACC = [204, 228, 236], PALE = [198, 224, 216], WASH = [212, 232, 238];
  function O(S, uid) { return K.obj(S, uid); }
  function has(S, uid) { var o = O(S, uid); return !!(o && o.data.in); }
  function bothIn(S) { return has(S, 'el_pos') && has(S, 'el_neg'); }
  function anyIn(S) { return has(S, 'el_pos') || has(S, 'el_neg'); }
  function syncMeter(S) {
    var pw = O(S, 'power'), am = O(S, 'ammeter');
    if (!pw || !am || !am.data) return;
    am.data.angle = pw.data.on ? Math.min(60, (pw.data.current || 0.32) / 0.6 * 60) : 0;
  }
  function resetEffects(S, resetPaper) {
    var pw = O(S, 'power'), ap = O(S, 'el_pos'), cn = O(S, 'el_neg'), paper = O(S, 'paper');
    pw.data.on = false; delete pw.data.onAt; delete pw.data.onDur;
    syncMeter(S);
    [ap, cn].forEach(function (r) {
      r.data.bubbles = false; r.data.coated = false;
      delete r.data.bubbleIntensity; delete r.data.bubbleAt; delete r.data.bubbleDur; delete r.data.coatedAt; delete r.data.coatedDur;
    });
    S.flags.running = false; S.flags.electrolyzed = false; S.flags.tested = false;
    if (resetPaper) {
      paper.data.wet = true; paper.data.blue = false;
      delete paper.data.wetAt; delete paper.data.wetDur; delete paper.data.blueAt; delete paper.data.blueDur;
      K.home(paper);
    }
  }
  function pour(S, bt, rid) {
    var bk = O(S, 'beaker'), bd = bk.data;
    if (anyIn(S)) return msg('烧杯里还插着石墨电极：先把两根电极取出来，再更换溶液。', 'warn');
    if (bd.contents && bd.contents.length) return msg('烧杯里已有溶液：先选中烧杯点“倒掉废液并清洗烧杯”，再倒入新的溶液。', 'warn');
    resetEffects(S, false);
    bd.contents = [rid]; bd.precip = null; bd.gas = false; bd.bubbles = false; bd.steam = false;
    K.home(bt); bt.data.level = Math.max(0.25, (bt.data.level || 0.72) - 0.12);
    K.lvl(bd, 0.55, 0.9); K.tint(bd, 'liquid', rid === 'cucl2' ? CUC : NACC, 0.9);
    K.fx(S, 1.6);
    if (rid === 'cucl2') return msg('向烧杯中倒入约 50 mL 蓝绿色 CuCl₂ 溶液：溶液中含有 Cu²⁺ 和 Cl⁻，插入石墨电极后可进行电解。', 'ok');
    return msg('已倒入无色 NaCl 溶液：电解 NaCl 溶液时阴极产生 H₂ 而不是 Cu，本实验应使用 CuCl₂ 溶液；请倒掉废液后换液。', 'warn');
  }
  function clean(S) {
    var bk = O(S, 'beaker'), bd = bk.data;
    if (anyIn(S)) return msg('先取出两根石墨电极，再倒掉废液并清洗烧杯。', 'warn');
    if (!bd.contents || !bd.contents.length) return msg('烧杯已经是空的。', '');
    resetEffects(S, true);
    bd.contents = []; K.lvl(bd, 0, 0.8); K.tint(bd, 'liquid', WASH, 0.8);
    K.fx(S, 1.2);
    return msg('已倒掉废液并清洗烧杯：含 Cu²⁺ 的废液应倒入重金属废液桶，不能直接排入下水道。', 'ok');
  }
  function insert(S, rod) {
    var bk = O(S, 'beaker'), bd = bk.data, rd = rod.data;
    if (O(S, 'power').data.on) return msg('通电时不能插入或取出石墨电极：先断开电源，再改装电路。', 'warn');
    if (!bd.contents || !bd.contents.length) return msg('烧杯里还没有溶液：先倒入 CuCl₂ 溶液，再把石墨电极插入。', 'warn');
    if (rd.in) return msg('这根石墨电极已经浸入溶液。', '');
    rd.in = true; rod.x = bk.x + (rod.uid === 'el_pos' ? -0.042 : 0.042); rod.z = bk.z;
    K.fx(S, 1.0);
    if (rod.uid === 'el_pos') return msg('把阳极石墨棒（红色导线夹，接电源正极）浸入溶液：碳棒下端浸在液面以下，不接触烧杯底。', 'ok');
    return msg('把阴极石墨棒（黑色导线夹，接电源负极）浸入溶液：两根碳棒彼此分开，不能相互接触。', 'ok');
  }
  function takeOut(S, rod) {
    if (O(S, 'power').data.on) return msg('通电时不能插入或取出石墨电极：先断开电源，再改装电路。', 'warn');
    if (!rod.data.in) return msg('这根石墨电极本来就在台面上。', '');
    var was = S.flags.tested;
    resetEffects(S, true);
    rod.data.in = false; K.home(rod); K.fx(S, 1.0);
    return msg(was ? '已取出石墨电极并复位实验现象；如需保留数据，请先在记录本中记录。' : '把石墨电极从烧杯中取出，放回台面。', '');
  }
  function toggle(S) {
    var pw = O(S, 'power'), pd = pw.data, bk = O(S, 'beaker'), bd = bk.data, ap = O(S, 'el_pos'), cn = O(S, 'el_neg');
    if (pd.on) {
      pd.on = false; S.flags.running = false; ap.data.bubbles = false; syncMeter(S); K.fx(S, 1.2);
      return msg('断开电源：阳极不再产生气泡，串联电流表示数回到 0.00 A，阴极石墨棒上的红色铜层保留，溶液蓝色已明显变浅；此时可观察阴极析出的红色铜。', 'ok');
    }
    if (!bd.contents || !bd.contents.length) return msg('烧杯里还没有溶液：先倒入 CuCl₂ 溶液。', 'bad');
    if (bd.contents[0] !== 'cucl2') return msg('不能接通：NaCl 溶液电解时阴极产生 H₂，不会析出铜；请倒掉废液并换用 CuCl₂ 溶液。', 'bad');
    if (!bothIn(S)) return msg('电路还没有接好：把阳极（红夹）和阴极（黑夹）两根石墨电极都浸入溶液，再接通电源。', 'warn');
    var tm = K.nowSec();
    pd.on = true; pd.onAt = tm; pd.onDur = 1.15; syncMeter(S);
    ap.data.bubbles = true; ap.data.bubbleIntensity = 1.55; delete ap.data.bubbleAt; delete ap.data.bubbleDur;
    cn.data.coated = true; cn.data.coatedAt = tm; cn.data.coatedDur = 3.0;
    K.tint(bd, 'liquid', PALE, 4.2);
    S.flags.running = true; S.flags.electrolyzed = true; K.fx(S, 4.6);
    return msg('接通 6 V 直流电源：串联电流表示数 0.32 A；阴极（接负极）石墨棒表面逐渐析出红色铜，阳极（接正极）石墨棒表面产生气泡，溶液蓝色逐渐变浅。', 'ok');
  }
  function testGas(S) {
    var f = S.flags, paper = O(S, 'paper'), pos = O(S, 'el_pos');
    if (f.tested) return msg('试纸已经变蓝：阳极放出的气体是 Cl₂。', '');
    if (!f.running) return msg('当前没有接通电源，阳极不再产生 Cl₂：先接通 6 V 直流电源，观察到两极现象后再检验阳极气体。', 'warn');
    var tm = K.nowSec();
    paper.x = pos.x - 0.115; paper.z = pos.z - 0.012;
    paper.data.wet = true; paper.data.wetAt = tm; paper.data.wetDur = 0.6;
    paper.data.blue = true; paper.data.blueAt = tm; paper.data.blueDur = 1.6;
    f.tested = true; K.fx(S, 2.0);
    return msg('把湿润的淀粉碘化钾试纸放在阳极上方（不接触溶液）：试纸逐渐变蓝，说明阳极放出的气体是 Cl₂。Cl₂ 把 I⁻ 氧化成 I₂，I₂ 遇淀粉变蓝。', 'ok');
  }

  K.add({
    id: 'chem-bench-electrolysis', station: 'bench', subject: 'chem', title: '电解氯化铜溶液（惰性电极 · 阴极析铜 · 阳极放氯气）',
    goal: '以石墨为惰性电极电解 CuCl₂ 溶液，观察阴极析出红色铜、阳极产生使湿润淀粉碘化钾试纸变蓝的气体，以及溶液蓝色变浅，理解电解原理并写出电极反应。',
    note: ['步骤：向烧杯倒入约 50 mL CuCl₂ 溶液 → 插入阳极（红夹，接正极）和阴极（黑夹，接负极）两根石墨棒 → 接通 6 V 直流电源，观察串联电流表示数 0.32 A → 在通电状态下用湿润的淀粉碘化钾试纸放在阳极上方检验气体 → 断开电源，观察电流表回零与阴极红色铜层 → 记录现象与电极反应。', '阴极（接电源负极）：Cu²⁺ + 2e⁻ = Cu，石墨棒表面析出红色铜；阳极（接电源正极）：2Cl⁻ − 2e⁻ = Cl₂↑，表面产生气泡。', '总反应：CuCl₂ = Cu + Cl₂↑（条件：电解），或写离子方程式 Cu²⁺ + 2Cl⁻ = Cu + Cl₂↑。', '检验 Cl₂：通电时把湿润的淀粉碘化钾试纸放在阳极上方，试纸变蓝（Cl₂ + 2I⁻ = 2Cl⁻ + I₂，I₂ 遇淀粉变蓝）；试纸不能接触或伸入溶液，断电后不再产生 Cl₂。'],
    safety: ['CuCl₂ 溶液含有重金属离子 Cu²⁺，废液必须倒入重金属废液桶，不能直接排入下水道。', '电解产生的 Cl₂ 是有刺激性气味的有毒气体，实验应在通风良好处进行，尾气用 NaOH 溶液吸收。', '通电时不要用手触摸电极、导线夹和溶液；改装电路或取出电极前必须先断开电源。', '湿润的淀粉碘化钾试纸放在阳极上方检验，不能伸入溶液；取用石墨电极后洗手。'],
    setup: function (S) {
      K.mk(S, { uid: 'b_cucl2', model: 'reagentBottle', label: '氯化铜溶液（0.5 mol·L⁻¹）', x: -0.76, z: -0.15, data: { color: CUC, level: 0.72 } });
      K.mk(S, { uid: 'b_nacl', model: 'reagentBottle', label: '氯化钠溶液（0.1 mol·L⁻¹）', x: -0.76, z: 0.09, data: { color: NACC, level: 0.72 } });
      K.mk(S, { uid: 'el_pos', model: 'carbonRod', label: '石墨电极（阳极 · 红夹接正极）', x: -0.27, z: -0.19, data: { lead: [196, 62, 52], in: false } });
      K.mk(S, { uid: 'el_neg', model: 'carbonRod', label: '石墨电极（阴极 · 黑夹接负极）', x: -0.09, z: -0.19, data: { lead: [34, 38, 42], in: false } });
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（电解槽）', x: 0.0, z: 0.05, data: { contents: [], level: 0, liquidColor: WASH, precip: null, gas: false, bubbles: false, steam: false } });
      K.mk(S, { uid: 'power', model: 'powerSupply', label: '直流稳压电源（6 V）', x: 0.46, z: -0.02, data: { on: false, voltage: 6, current: 0.32 } });
      K.mk(S, { uid: 'ammeter', model: 'meterBox', label: '电流表 A（串联）', x: 0.38, z: 0.24, data: { kind: 'A', angle: 0 } });
      K.mk(S, { uid: 'paper', model: 'testPaper', label: '湿润的淀粉碘化钾试纸', x: 0.68, z: 0.27, data: { wet: true, blue: false } });
    },
    steps: [
      { text: '向烧杯中倒入约 50 mL CuCl₂ 溶液', hint: '把氯化铜溶液瓶拖到烧杯（或选中试剂瓶点“向烧杯倒入 CuCl₂ 溶液”）；溶液呈蓝绿色。', target: function (S) { return O(S, 'beaker').data.contents[0] === 'cucl2' ? null : 'b_cucl2'; }, done: function (S) { return O(S, 'beaker').data.contents[0] === 'cucl2'; } },
      { text: '把两根石墨电极浸入溶液，检查串联电流表（红夹接正极、黑夹接负极）', hint: '分别拖动两根石墨电极到烧杯（或选中电极点“插入烧杯”）；两根碳棒分开，不能相碰；电流表已串联在电路中。', target: function (S) { if (O(S, 'beaker').data.contents[0] !== 'cucl2' || bothIn(S)) return null; return !has(S, 'el_pos') ? 'el_pos' : 'el_neg'; }, done: function (S) { return O(S, 'beaker').data.contents[0] === 'cucl2' && bothIn(S); } },
      { text: '接通 6 V 直流电源，观察电流表、两极现象与溶液颜色', hint: '选中直流电源点“接通 6 V 直流电源”；观察串联电流表示数 0.32 A、阴极红色铜层、阳极气泡和溶液颜色变化。', target: function (S) { return S.flags.electrolyzed ? null : (bothIn(S) && O(S, 'beaker').data.contents[0] === 'cucl2' ? 'power' : null); }, done: function (S) { return !!S.flags.electrolyzed; } },
      { text: '在通电状态下用湿润的淀粉碘化钾试纸检验阳极气体', hint: '选中试纸点“用试纸检验阳极气体”（或把试纸拖到阳极石墨棒上方）；试纸变蓝说明阳极产生 Cl₂，试纸不能接触或伸入溶液；断电后不再产生 Cl₂，无法检验。', target: function (S) { return S.flags.running && !S.flags.tested ? 'paper' : null; }, done: function (S) { return !!S.flags.tested; } },
      { text: '断开电源，观察阴极石墨棒表面的红色铜层', hint: '选中直流电源点“断开电源”；观察电流表回零、阳极气泡停止、阴极表面红色铜层保留，再记录。', target: function (S) { return S.flags.tested && O(S, 'power').data.on ? 'power' : null; }, done: function (S) { return !!S.flags.electrolyzed && !!S.flags.tested && !O(S, 'power').data.on; } },
      { text: '把实验现象、电极反应和结论记入记录本', hint: '点击“记录本”或“记入记录本”，保存两极现象、断电观察、电流表示数、电极反应和总反应。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, bk = O(S, 'beaker'), pw = O(S, 'power');
      if (obj.model === 'reagentBottle') return [{ id: 'pour', label: obj.uid === 'b_cucl2' ? '向烧杯倒入 CuCl₂ 溶液' : '向烧杯倒入 NaCl 溶液', primary: obj.uid === 'b_cucl2' }];
      if (obj.model === 'carbonRod') return [{ id: obj.data.in ? 'takeOut' : 'insert', label: obj.data.in ? '从烧杯取出' : '插入烧杯', primary: !obj.data.in }];
      if (obj.uid === 'power') return [{ id: 'toggle', label: pw.data.on ? '断开电源' : '接通 6 V 直流电源', primary: !pw.data.on }];
      if (obj.uid === 'beaker') return (bk.data.contents && bk.data.contents.length && !anyIn(S)) ? [{ id: 'clean', label: '倒掉废液并清洗烧杯' }] : [];
      if (obj.uid === 'paper') return [{ id: 'test', label: '用试纸检验阳极气体', primary: !f.tested && f.running, disabled: !f.running }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'pour') return pour(S, obj, obj.uid === 'b_cucl2' ? 'cucl2' : 'nacl');
      if (id === 'insert') return insert(S, obj);
      if (id === 'takeOut') return takeOut(S, obj);
      if (id === 'toggle') return toggle(S);
      if (id === 'clean') return clean(S);
      if (id === 'test') return testGas(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var r = null;
      if (src.model === 'reagentBottle' && dst.uid === 'beaker') r = pour(S, src, src.uid === 'b_cucl2' ? 'cucl2' : 'nacl');
      else if (src.model === 'carbonRod' && dst.uid === 'beaker') r = insert(S, src);
      else if (src.uid === 'paper' && dst.uid === 'el_pos') r = testGas(S);
      else if (src.uid === 'paper' && dst.uid === 'el_neg') r = msg('试纸应放在阳极（红夹、接正极、产生气泡）上方检验 Cl₂；阴极（黑夹）表面析出的是铜，不是 Cl₂。', 'warn');
      else if (src.uid === 'paper' && dst.uid === 'beaker') r = msg('试纸不得接触或伸入溶液：应把湿润的淀粉碘化钾试纸放在阳极上方（不接触液面）检验 Cl₂。', 'warn');
      if (r) r.handled = r.tone !== 'warn' && r.tone !== 'bad';
      return r;
    },
    tag: function (S, obj) {
      var f = S.flags, bk = O(S, 'beaker').data, pw = O(S, 'power').data, pd = O(S, 'paper').data;
      if (obj.uid === 'b_cucl2') return bk.contents[0] === 'cucl2' ? '已倒入' : 'CuCl₂ 溶液';
      if (obj.uid === 'b_nacl') return bk.contents[0] === 'nacl' ? '已倒入' : 'NaCl 溶液';
      if (obj.uid === 'el_pos') return !obj.data.in ? '红夹 · 接正极' : (f.running ? '阳极 · 产生 Cl₂' : '阳极（已浸入）');
      if (obj.uid === 'el_neg') return !obj.data.in ? '黑夹 · 接负极' : (obj.data.coated ? '阴极 · 附着红色铜' : '阴极（已浸入）');
      if (obj.uid === 'power') return pw.on ? '6.00 V · 已接通' : '电源断开';
      if (obj.uid === 'ammeter') return pw.on ? '0.32 A · 串联' : '0.00 A · 断开';
      if (obj.uid === 'paper') return f.tested || pd.blue ? '试纸变蓝（Cl₂）' : '湿润的淀粉 KI 试纸';
      if (obj.uid === 'beaker') return bk.contents[0] === 'cucl2' ? (f.running ? '电解中 · 蓝色变浅' : (f.electrolyzed ? '电解后 · 蓝色明显变浅' : '蓝绿色 CuCl₂ 溶液')) : (bk.contents[0] === 'nacl' ? '无色 NaCl 溶液（不适用）' : '空烧杯');
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, bk = O(S, 'beaker').data, out = [];
      if (!bk.contents || !bk.contents.length) return out;
      if (bk.contents[0] === 'nacl') { out.push({ uid: 'beaker', text: '无色 NaCl 溶液：电解时阴极产生 H₂，不是本实验所需', tone: 'warn' }); return out; }
      if (!f.electrolyzed) {
        out.push({ uid: 'beaker', text: '蓝绿色 CuCl₂ 溶液', tone: 'info' });
        if (has(S, 'el_pos') || has(S, 'el_neg')) out.push({ uid: has(S, 'el_pos') ? 'el_pos' : 'el_neg', text: '石墨电极浸入溶液，电路尚未接通', tone: 'info' });
        return out;
      }
      if (f.running) {
        out.push({ uid: 'ammeter', text: '串联电流表指针偏转，示数 0.32 A', tone: 'ok' });
        out.push({ uid: 'el_neg', text: '阴极（接负极）：石墨棒表面析出红色铜（Cu²⁺ + 2e⁻ = Cu）', tone: 'ok' });
        out.push({ uid: 'el_pos', text: '阳极（接正极）：表面产生气泡（2Cl⁻ − 2e⁻ = Cl₂↑）', tone: 'ok' });
        out.push({ uid: 'beaker', text: '溶液蓝色逐渐变浅，阴极析出铜、阳极产生气泡', tone: 'ok' });
      } else {
        out.push({ uid: 'ammeter', text: '电流表回零 0.00 A，阴极红色铜层保留可观察', tone: 'info' });
        out.push({ uid: 'el_neg', text: '阴极：附着一层红色铜（Cu²⁺ + 2e⁻ = Cu）', tone: 'ok' });
        out.push({ uid: 'el_pos', text: '阳极：产生过气泡（2Cl⁻ − 2e⁻ = Cl₂↑）', tone: 'ok' });
        out.push({ uid: 'beaker', text: '溶液蓝色明显变浅，阴极石墨棒附着一层红色铜', tone: 'ok' });
      }
      if (f.tested) out.push({ uid: 'paper', text: '湿润淀粉碘化钾试纸变蓝：阳极放出的气体是 Cl₂', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, bk = O(S, 'beaker').data, an = O(S, 'el_pos'), ca = O(S, 'el_neg'), pw = O(S, 'power').data;
      var sol = !bk.contents || !bk.contents.length ? '尚未倒入溶液' : (bk.contents[0] === 'nacl' ? 'NaCl 溶液（不适用于本实验）' : (f.electrolyzed ? '蓝色明显变浅' : '蓝绿色 CuCl₂ 溶液'));
      return [
        { label: '溶液', value: sol },
        { label: '阴极（接负极）', value: !ca.data.in ? '石墨电极未插入' : (ca.data.coated ? '石墨棒表面析出红色铜' : '已浸入，尚未析铜') },
        { label: '阳极（接正极）', value: !an.data.in ? '石墨电极未插入' : (f.tested ? '产生 Cl₂（试纸变蓝）' : (f.running ? '产生气泡，待检验' : '已浸入，待接通电源')) },
        { label: '电源', value: pw.on ? '6.00 V 直流电源已接通' : '断开' },
        { label: '电流表（串联）', value: pw.on ? '0.32 A' : '0.00 A（断开）' },
        { label: '电极反应', value: '阴极：Cu²⁺ + 2e⁻ = Cu；阳极：2Cl⁻ − 2e⁻ = Cl₂↑' }
      ];
    },
    result: function (S) {
      if (!S.flags.tested || O(S, 'power').data.on) return null;
      return {
        ok: true, title: '电解完成 · 电解氯化铜溶液',
        lines: [
          '现象：接通 6 V 直流电源后，串联电流表示数 0.32 A；阴极（接负极）石墨棒表面析出红色铜，阳极（接正极）石墨棒表面产生气泡；蓝绿色 CuCl₂ 溶液的颜色逐渐变浅。',
          '断电观察：断开电源后电流表示数回到 0.00 A，阳极气泡停止，阴极石墨棒表面的红色铜层保留，溶液蓝色明显变浅。',
          '阳极检验：在通电状态下把湿润的淀粉碘化钾试纸放在阳极上方（不接触溶液），试纸变蓝，说明阳极放出的气体是 Cl₂（Cl₂ 把 I⁻ 氧化成 I₂，I₂ 遇淀粉变蓝）。',
          '电极反应：阴极 Cu²⁺ + 2e⁻ = Cu（还原反应）；阳极 2Cl⁻ − 2e⁻ = Cl₂↑（氧化反应）。',
          '总反应：CuCl₂ = Cu + Cl₂↑（条件：电解），离子方程式 Cu²⁺ + 2Cl⁻ = Cu + Cl₂↑。结论：电解时阳离子 Cu²⁺ 移向阴极得电子析出铜，阴离子 Cl⁻ 移向阳极失电子生成氯气。'
        ],
        exp: '电解氯化铜溶液', sum: '蓝绿色 CuCl₂ 溶液 → 插入石墨阳极（接正极）和阴极（接负极），串联电流表示数 0.32 A → 接通 6 V 直流电源 → 阴极析出红色铜、阳极产生气泡、溶液蓝色逐渐变浅 → 通电时用湿润淀粉碘化钾试纸在阳极上方检验变蓝，证明阳极产生 Cl₂ → 断开电源，电流表回零 0.00 A，阴极红色铜层保留；总反应 CuCl₂ = Cu + Cl₂↑（电解）。'
      };
    }
  });
})();
