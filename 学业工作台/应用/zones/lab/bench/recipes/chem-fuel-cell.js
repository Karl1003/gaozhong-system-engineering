
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var WATER = [204, 228, 237];
  function O(S, uid) { return K.obj(S, uid); }
  function isRod(o) { return !!(o && o.uid === 'rod_h2' || o && o.uid === 'rod_o2'); }
  function rodSide(rod) { return rod.uid === 'rod_h2' ? -1 : 1; }
  function stopBubbles(rod) {
    var rd = rod.data;
    rd.bubbles = false;
    delete rd.bubbleIntensity; delete rd.bubbleAt; delete rd.bubbleDur; delete rd.bubbleRise;
  }
  function seatRod(S, rod) {
    var ut = O(S, 'utube');
    rod.x = ut.x + rodSide(rod) * 0.058; rod.z = ut.z;
  }
  function pourNa2so4(S) {
    var f = S.flags, bt = O(S, 'b_na2so4'), ud = O(S, 'utube').data;
    if (f.filled) return msg('U 形管中已经注入 Na₂SO₄ 溶液，可直接滴加酚酞试液。', '');
    K.lvl(ud, 0.72, 0.95);
    bt.data.level = Math.max(0.32, (bt.data.level || 0.78) - 0.1);
    f.filled = true; K.fx(S, 1.6); K.home(bt);
    return msg('向 U 形管中注入约 1 mol·L⁻¹ Na₂SO₄ 溶液：两侧管内液面齐平、溶液无色透明。选用 Na₂SO₄ 溶液而不用蒸馏水，是为了增强导电性；用惰性电极电解 Na₂SO₄ 溶液，实质上是电解水。', 'ok');
  }
  function dropPhenol(S) {
    var f = S.flags, pb = O(S, 'phenol');
    if (!f.filled) { K.home(pb); return msg('U 形管中还没有溶液：先注入 1 mol·L⁻¹ Na₂SO₄ 溶液，再滴加酚酞试液。', 'warn'); }
    if (f.phenol) { K.home(pb); return msg('酚酞试液已经滴过（2 滴），溶液仍为无色；可继续插入石墨电极。', ''); }
    f.phenol = true; f.phenolDrops = 2;
    pb.data.level = Math.max(0.35, (pb.data.level || 0.72) - 0.03);
    K.fx(S, 1.2); K.home(pb);
    return msg('用胶头滴管向 U 形管中滴加 1～2 滴酚酞试液：溶液仍为无色——Na₂SO₄ 溶液呈中性，酚酞在中性、酸性溶液中不变色；电解时阴极区生成 OH⁻ 才会变红。', 'ok');
  }
  function insertRod(S, rod) {
    var f = S.flags, rd = rod.data, pw = O(S, 'power'), sw = O(S, 'sw');
    if (!f.filled) { K.home(rod); return msg('U 形管中还没有 Na₂SO₄ 溶液：先注入溶液并滴加酚酞试液，再插入石墨电极。', 'warn'); }
    if (!f.phenol) { K.home(rod); return msg('还没有滴加酚酞试液：先向 U 形管中滴加 1～2 滴酚酞，再插入石墨电极。', 'warn'); }
    if (rd.in) return msg('这根石墨电极已经插入 U 形管。', '');
    if (pw.data.on) return msg('电源正在通电：先断开电源，再调整或插入石墨电极。', 'warn');
    if (sw.data.closed) return msg('燃料电池回路开关 K₂ 还闭合着：先断开开关 K₂，再调整石墨电极。', 'warn');
    if (f.electrolyzed && !f.discharged) return msg('电解已完成：先断开电源，经电流计完成放电观察，再调整石墨电极。', 'warn');
    rd.in = true; rd.raiseY = 0.06; seatRod(S, rod); stopBubbles(rod);
    K.fx(S, 1.2);
    if (rod.uid === 'rod_h2') {
      f.inH2 = true; f.everH2 = true;
      return msg('把石墨电极 A（黑色鳄鱼夹）插入 U 形管左侧：黑夹接电源负极，电解时该侧为阴极，2H₂O + 2e⁻ = H₂↑ + 2OH⁻，附近溶液逐渐变红；燃料电池放电时该侧为负极，H₂ 失电子。', 'ok');
    }
    f.inO2 = true; f.everO2 = true;
    return msg('把石墨电极 B（红色鳄鱼夹）插入 U 形管右侧：红夹接电源正极，电解时该侧为阳极，2H₂O − 4e⁻ = O₂↑ + 4H⁺；燃料电池放电时该侧为正极，O₂ 得电子。', 'ok');
  }
  function removeBlock(S) {
    var f = S.flags;
    if (O(S, 'power').data.on) return msg('先断开 6 V 直流电源，再取出石墨电极。', 'warn');
    if (O(S, 'sw').data.closed) return msg('先断开开关 K₂，再取出石墨电极。', 'warn');
    if (f.electrolyzed && !f.discharged) return msg('电解后请先接入灵敏电流计完成燃料电池放电观察，再取出石墨电极。', 'warn');
    return null;
  }
  function unseatRod(S, rod, home) {
    var f = S.flags, rd = rod.data;
    rd.in = false; delete rd.raiseY; stopBubbles(rod);
    if (rod.uid === 'rod_h2') f.inH2 = false; else f.inO2 = false;
    if (home) K.home(rod);
    K.fx(S, 1.0);
  }
  function takeOutRod(S, rod) {
    var rd = rod.data, blk;
    if (!rd.in) return msg('这根石墨电极已经在台面上。', '');
    blk = removeBlock(S); if (blk) { seatRod(S, rod); return blk; }
    unseatRod(S, rod, true);
    return msg(rod.uid === 'rod_h2' ? '把石墨电极 A（黑夹）从 U 形管中取出并放回台面。' : '把石墨电极 B（红夹）从 U 形管中取出并放回台面。', '');
  }
  function togglePower(S) {
    var f = S.flags, pw = O(S, 'power'), pd = pw.data, sw = O(S, 'sw'), ud = O(S, 'utube').data, a = O(S, 'rod_h2'), b = O(S, 'rod_o2');
    if (pd.on) {
      pd.on = false; delete pd.onAt; delete pd.onDur;
      stopBubbles(a); stopBubbles(b); ud.bubblesLeft = false; ud.bubblesRight = false;
      delete ud.bubblesLeftIntensity; delete ud.bubblesRightIntensity;
      f.electrolyzing = false; f.powerOffAfter = true; K.fx(S, 1.5);
      return msg('打开 K₁、断开 6 V 直流电源：两极石墨棒表面停止冒气泡；连接电源负极的石墨棒（黑夹、阴极）附近溶液已变红——阴极 2H₂O + 2e⁻ = H₂↑ + 2OH⁻，生成的 OH⁻ 使酚酞变红。接下来把两根石墨棒经开关 K₂ 与灵敏电流计连成闭合回路。', 'ok');
    }
    if (f.electrolyzed) return msg('已经完成一次电解水：请直接闭合开关 K₂ 进行燃料电池放电观察，不必重复通电。', 'warn');
    if (!f.filled) return msg('U 形管中还没有溶液：先注入 Na₂SO₄ 溶液。', 'warn');
    if (!f.phenol) return msg('还没有滴加酚酞试液：先滴加 1～2 滴酚酞。', 'warn');
    if (!f.inH2 || !f.inO2) return msg('电路还没有接好：把黑夹（接电源负极）和红夹（接电源正极）两根石墨电极都插入 U 形管，再接通电源。', 'warn');
    if (sw.data.closed) return msg('开关 K₂ 还闭合着：先断开 K₂，再接通电源；电解时电流计不接入回路。', 'warn');
    var tm = K.nowSec();
    pd.on = true; pd.onAt = tm; pd.onDur = 1.15;
    a.data.bubbles = true; a.data.bubbleIntensity = 1.55; a.data.bubbleRise = 0.052; delete a.data.bubbleAt; delete a.data.bubbleDur;
    b.data.bubbles = true; b.data.bubbleIntensity = 0.95; b.data.bubbleRise = 0.052; delete b.data.bubbleAt; delete b.data.bubbleDur;
    ud.bubblesLeft = true; ud.bubblesLeftIntensity = 1.55; ud.bubblesRight = true; ud.bubblesRightIntensity = 0.85;
    K.tween(ud, 'pinkLeft', 1, 1.8);
    f.electrolyzing = true; f.electrolyzed = true; f.powerOffAfter = false; f.pink = true;
    K.fx(S, 4.2);
    return msg('闭合 K₁、接通 6 V 直流电源电解水：两侧石墨棒表面均产生气泡（阴极 H₂ 约 2 份、阳极 O₂ 约 1 份，体积比约 2:1）；连接电源负极的石墨棒（黑夹、阴极）附近溶液逐渐变红——2H₂O + 2e⁻ = H₂↑ + 2OH⁻，阴极区生成 OH⁻ 使酚酞变红。', 'ok');
  }
  function toggleSwitch(S) {
    var f = S.flags, sw = O(S, 'sw'), sd = sw.data, pw = O(S, 'power'), mt = O(S, 'meter'), md = mt.data, ud = O(S, 'utube').data, a = O(S, 'rod_h2'), b = O(S, 'rod_o2'), tm = K.nowSec();
    if (sd.closed) {
      sd.closed = false; f.fuelClosed = false;
      stopBubbles(a); stopBubbles(b); ud.bubblesLeft = false; ud.bubblesRight = false;
      delete ud.bubblesLeftIntensity; delete ud.bubblesRightIntensity;
      md.needleFrom = Number(md.needle) || 0; md.needleAt = tm; md.needleDur = 0.8; md.needle = 0;
      K.fx(S, 1.2);
      return msg('断开开关 K₂：燃料电池回路断开，灵敏电流计指针回零，不再对外供电。', 'ok');
    }
    if (!f.inH2 || !f.inO2) return msg('两根石墨电极还没有都插入 U 形管：先插好黑夹（负极）和红夹（正极）石墨电极。', 'warn');
    if (pw.data.on) return msg('安全提示：先断开电源（打开 K₁），再把两极经灵敏电流计连成闭合回路；否则电源会与电流计回路冲突。', 'warn');
    if (!f.electrolyzed) return msg('还没有电解水产生 H₂ 和 O₂：先闭合 K₁ 接通 6 V 直流电源电解水 1～2 min，再断开电源接入电流计。', 'warn');
    sd.closed = true;
    md.needleFrom = Number(md.needle) || 0; md.needleAt = tm; md.needleDur = 0.9; md.needle = 34;
    a.data.bubbles = true; a.data.bubbleIntensity = 0.55; a.data.bubbleRise = 0.044; delete a.data.bubbleAt; delete a.data.bubbleDur;
    b.data.bubbles = true; b.data.bubbleIntensity = 0.32; b.data.bubbleRise = 0.044; delete b.data.bubbleAt; delete b.data.bubbleDur;
    ud.bubblesLeft = true; ud.bubblesLeftIntensity = 0.58; ud.bubblesRight = true; ud.bubblesRightIntensity = 0.3;
    K.tween(ud, 'pinkLeft', 0.6, 2.2);
    f.fuelClosed = true; f.discharged = true; f.meterSwing = true;
    K.fx(S, 3.4);
    return msg('闭合开关 K₂：灵敏电流计指针明显偏转，说明电路中有电流产生——H₂ 和 O₂ 在石墨电极上分别失、得电子，发生自发的氧化还原反应，化学能直接转化为电能。负极（H₂ 侧）：H₂ − 2e⁻ + 2OH⁻ = 2H₂O；正极（O₂ 侧）：O₂ + 4e⁻ + 2H₂O = 4OH⁻；总反应 2H₂ + O₂ = 2H₂O。放电时两极气泡逐渐减少，H₂ 侧的红色略变浅。', 'ok');
  }
  function tidyBench(S) {
    var f = S.flags, sw = O(S, 'sw'), mt = O(S, 'meter'), md = mt.data, ud = O(S, 'utube').data, a = O(S, 'rod_h2'), b = O(S, 'rod_o2'), tm = K.nowSec(), rd;
    if (f.tidied) return msg('台面已经整理完毕。', '');
    if (!f.discharged) return msg('还没有完成燃料电池放电观察：先闭合开关 K₂ 让电流计指针偏转，再整理台面。', 'warn');
    if (O(S, 'power').data.on) return msg('先断开电源再整理台面。', 'warn');
    if (sw.data.closed) {
      sw.data.closed = false; f.fuelClosed = false;
      md.needleFrom = Number(md.needle) || 0; md.needleAt = tm; md.needleDur = 0.8; md.needle = 0;
    }
    [a, b].forEach(function (r) { if (r.data.in) unseatRod(S, r, true); else { delete r.data.raiseY; stopBubbles(r); K.home(r); } });
    ud.bubblesLeft = false; ud.bubblesRight = false; delete ud.bubblesLeftIntensity; delete ud.bubblesRightIntensity;
    f.inH2 = false; f.inO2 = false; f.tidied = true; K.fx(S, 2.0);
    return msg('整理台面：断开开关 K₂，把两根石墨电极从 U 形管中取出并放回台面；U 形管内红色略变浅的溶液保留作对照观察。请核对现象、电极反应与能量转化，并记入实验记录本。', 'ok');
  }
  function actionBlock(S, uid) {
    var f = S.flags, pd = O(S, 'power').data, sd = O(S, 'sw').data;
    if (uid === 'b_na2so4') return f.filled ? 'U 形管内已有溶液' : '';
    if (uid === 'phenol') return !f.filled ? '先注入 Na₂SO₄ 溶液' : (f.phenol ? '已滴加 2 滴酚酞' : '');
    if (uid === 'rod_h2' || uid === 'rod_o2') {
      var rd = O(S, uid).data;
      if (rd.in) return '';
      if (!f.filled) return '先注入 Na₂SO₄ 溶液';
      if (!f.phenol) return '先滴加酚酞试液';
      if (pd.on) return '先断开电源';
      if (sd.closed) return '先断开开关 K₂';
      if (f.electrolyzed && !f.discharged) return '先完成燃料电池放电观察';
      return '';
    }
    if (uid === 'power') {
      if (pd.on) return '';
      if (f.electrolyzed) return '已完成电解，下一步闭合开关 K₂';
      if (!f.filled) return '先注入 Na₂SO₄ 溶液';
      if (!f.phenol) return '先滴加酚酞试液';
      if (!f.inH2 || !f.inO2) return '先插入两根石墨电极';
      if (sd.closed) return '先断开开关 K₂';
      return '';
    }
    if (uid === 'sw') {
      if (sd.closed) return '';
      if (!f.inH2 || !f.inO2) return '先插好两根石墨电极';
      if (pd.on) return '先断开电源（打开 K₁）';
      if (!f.electrolyzed) return '先接通电源电解水';
      return '';
    }
    if (uid === 'utube') return f.tidied ? '台面已整理' : (!f.discharged ? '完成燃料电池放电观察后可整理' : '');
    return '';
  }

  K.add({
    id: 'chem-fuel-cell', station: 'bench', subject: 'chem', title: '制作简单的燃料电池（U 形管 · 电解水 → 氢氧燃料电池）',
    goal: '在 U 形管中注入 1 mol·L⁻¹ Na₂SO₄ 溶液并滴加酚酞，插入两根石墨棒，先接通 6 V 直流电源电解水，观察两极气泡与阴极（接电源负极）附近溶液变红；再断开电源，把两根石墨棒经开关 K₂ 与灵敏电流计连成闭合回路，观察电流计指针偏转，理解氢氧燃料电池中化学能直接转化为电能。',
    note: [
      '器材：U 形管、两根石墨棒（使用前应烘干活化）、3～6 V 直流电源、鳄鱼夹与导线、开关 K₁/K₂、灵敏电流计（也可用发光二极管或音乐盒）；药品：1 mol·L⁻¹ Na₂SO₄ 溶液、酚酞溶液。',
      '① 电解水：向 U 形管中注入 1 mol·L⁻¹ Na₂SO₄ 溶液，滴加 1～2 滴酚酞试液；在两边分别插入一根石墨棒，黑夹接电源负极、红夹接电源正极。闭合 K₁ 接通 6 V 直流电源电解水：两极石墨棒均产生气泡，连接电源负极的石墨棒（阴极）附近溶液逐渐变红。',
      '电解电极反应：阴极（黑夹、接负极）2H₂O + 2e⁻ = H₂↑ + 2OH⁻；阳极（红夹、接正极）2H₂O − 4e⁻ = O₂↑ + 4H⁺；总反应 2H₂O =(通电) 2H₂↑ + O₂↑，实质是电解水，H₂ 与 O₂ 体积比约 2:1。阴极区生成 OH⁻ 使酚酞变红；Na₂SO₄ 溶液增强导电性，不用蒸馏水。',
      '② 制作氢氧燃料电池：电解 1～2 min 后，打开 K₁、断开直流电源；把两根石墨棒经导线、开关 K₂ 分别与灵敏电流计相连，闭合 K₂。现象：电流计指针发生偏转（或发光二极管发光），说明有电流产生；放电时两极气泡逐渐减少，阴极区红色略变浅。',
      '燃料电池电极反应：负极（通 H₂ 的一极，即原阴极）H₂ − 2e⁻ + 2OH⁻ = 2H₂O（酸性介质可写 H₂ − 2e⁻ = 2H⁺）；正极（通 O₂ 的一极，即原阳极）O₂ + 4e⁻ + 2H₂O = 4OH⁻（酸性介质 O₂ + 4e⁻ + 4H⁺ = 2H₂O）；总反应 2H₂ + O₂ = 2H₂O。',
      '对比：电解水把电能转化为化学能，属于非自发的氧化还原反应；氢氧燃料电池把化学能直接转化为电能，属于自发的氧化还原反应。燃料电池中通 H₂ 的一极为负极、通 O₂ 的一极为正极；电解池中接电源负极的一极为阴极、接电源正极的一极为阳极。',
      '易错点：必须先断开电源（打开 K₁），再把两极接入电流计闭合 K₂；不能带电换接电流计；负极（H₂）与正极（O₂）的判断要看通入气体，不要与原电池/电解池的阴阳极混淆。'
    ],
    safety: [
      '通电时不要用手触摸石墨电极、鳄鱼夹、导线和溶液；调整电极、换接电路或连接电流计前必须先断开电源（打开 K₁）。',
      'H₂ 易燃、O₂ 助燃，实验过程中不要靠近明火；电解产生的气体在 U 形管口逸出，实验室应保持通风。',
      '本实验电解 Na₂SO₄ 溶液（实质是电解水），不产生有毒的 Cl₂；Na₂SO₄ 溶液与酚酞废液可倒入一般废液桶，不要随意泼洒。',
      '石墨棒、U 形管为易碎器材，轻拿轻放；玻璃仪器破损按玻璃废物处理，不要用手直接捡拾碎片。',
      '实验结束先断开开关 K₂、再断开电源，取出石墨电极并整理台面，用肥皂洗手后离开。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'utube', model: 'uTube', label: 'U 形管（Na₂SO₄ 溶液 + 酚酞）', x: -0.02, z: 0.02, fixed: true, data: { level: 0, pinkLeft: 0, pinkRight: 0, bubblesLeft: false, bubblesRight: false } });
      K.mk(S, { uid: 'b_na2so4', model: 'reagentBottle', label: '硫酸钠溶液（1 mol·L⁻¹）', x: -0.68, z: -0.15, data: { color: WATER, level: 0.78, glass: 'clear', tagColor: [70, 112, 170] } });
      K.mk(S, { uid: 'phenol', model: 'dropperBottle', label: '酚酞试液', x: -0.68, z: 0.14, data: { color: [236, 236, 236], glass: 'clear', level: 0.72, tagColor: [200, 96, 142] } });
      K.mk(S, { uid: 'rod_h2', model: 'carbonRod', label: '石墨电极 A（黑夹 · 接电源负极 / 燃料电池负极）', x: -0.40, z: -0.16, data: { lead: [34, 38, 42], in: false } });
      K.mk(S, { uid: 'rod_o2', model: 'carbonRod', label: '石墨电极 B（红夹 · 接电源正极 / 燃料电池正极）', x: -0.40, z: 0.10, data: { lead: [196, 62, 52], in: false } });
      K.mk(S, { uid: 'power', model: 'powerSupply', label: '直流稳压电源（6 V）', x: 0.42, z: -0.10, fixed: true, data: { on: false, voltage: 6, current: 0.24 } });
      K.mk(S, { uid: 'sw', model: 'switchBox', label: '开关 K₂（燃料电池回路）', x: 0.27, z: 0.27, fixed: true, data: { closed: false } });
      K.mk(S, { uid: 'meter', model: 'galvanometer', label: '灵敏电流计', x: 0.56, z: 0.20, fixed: true, data: { needle: 0 } });
      S.flags = { filled: false, phenol: false, phenolDrops: 0, inH2: false, inO2: false, everH2: false, everO2: false, electrolyzed: false, electrolyzing: false, powerOffAfter: false, fuelClosed: false, discharged: false, meterSwing: false, pink: false, tidied: false };
    },
    steps: [
      { text: '向 U 形管中注入 1 mol·L⁻¹ Na₂SO₄ 溶液', hint: '把硫酸钠溶液瓶拖到 U 形管（或选中试剂瓶点“注入 U 形管”）；两侧管内液面齐平、溶液无色。Na₂SO₄ 溶液用于增强导电性，不用蒸馏水。', target: function (S) { return S.flags.filled ? null : 'b_na2so4'; }, done: function (S) { return !!S.flags.filled; } },
      { text: '向 U 形管中滴加 1～2 滴酚酞试液', hint: '把酚酞试液瓶拖到 U 形管（或选中酚酞瓶点“滴加酚酞试液”）；滴入后溶液仍为无色（Na₂SO₄ 溶液呈中性）。', target: function (S) { return S.flags.phenol ? null : (S.flags.filled ? 'phenol' : 'b_na2so4'); }, done: function (S) { return !!S.flags.phenol; } },
      { text: '插入石墨电极 A（黑夹，接电源负极）', hint: '把黑夹石墨电极拖到 U 形管（或选中电极 A 点“插入 U 形管左侧”）；黑夹接电源负极，电解时作阴极，产生 H₂ 并使附近溶液变红。', target: function (S) { return S.flags.everH2 ? null : (S.flags.phenol ? 'rod_h2' : (S.flags.filled ? 'phenol' : 'b_na2so4')); }, done: function (S) { return !!S.flags.everH2; } },
      { text: '插入石墨电极 B（红夹，接电源正极）', hint: '把红夹石墨电极拖到 U 形管（或选中电极 B 点“插入 U 形管右侧”）；红夹接电源正极，电解时作阳极，产生 O₂。', target: function (S) { return S.flags.everO2 ? null : (S.flags.inH2 ? 'rod_o2' : 'rod_h2'); }, done: function (S) { return !!S.flags.everO2; } },
      { text: '闭合 K₁、接通 6 V 直流电源电解水，观察两极气泡与阴极区变红', hint: '选中直流电源点“接通 6 V 直流电源”；观察两极石墨棒表面均产生气泡（H₂ 与 O₂ 体积比约 2:1），连接电源负极（黑夹）的阴极附近溶液逐渐变红。', target: function (S) { return S.flags.electrolyzed ? null : (S.flags.inH2 && S.flags.inO2 ? 'power' : 'rod_h2'); }, done: function (S) { return !!S.flags.electrolyzed; } },
      { text: '打开 K₁、断开 6 V 直流电源', hint: '选中直流电源点“断开电源”；两极停止冒气泡，阴极区红色保留。必须先断开电源，才能把两极接到电流计。', target: function (S) { return S.flags.powerOffAfter ? null : 'power'; }, done: function (S) { return !!S.flags.powerOffAfter; } },
      { text: '闭合开关 K₂，经灵敏电流计构成闭合回路，观察指针偏转', hint: '选中开关 K₂ 点“闭合开关 K₂（接入电流计）”；电流计指针明显偏转，说明 H₂ 和 O₂ 发生反应，化学能直接转化为电能；放电时两极气泡逐渐减少，H₂ 侧红色略变浅。', target: function (S) { if (S.flags.discharged) return null; return S.flags.powerOffAfter ? 'sw' : 'power'; }, done: function (S) { return !!S.flags.discharged; } },
      { text: '断开开关，取出石墨电极，整理台面', hint: '选中 U 形管点“整理台面”；断开 K₂、取出两根石墨电极并放回台面，U 形管内红色溶液保留作对照。', target: function (S) { return S.flags.tidied ? null : 'utube'; }, done: function (S) { return !!S.flags.tidied; } },
      { text: '写下现象、电极反应与能量转化，记入实验记录本', hint: '核对电解水与氢氧燃料电池两个阶段的电极反应、能量转化和现象，点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, out = [], blk = actionBlock(S, obj.uid), pd = O(S, 'power').data, sd = O(S, 'sw').data;
      if (obj.uid === 'b_na2so4') return [{ id: 'pour', label: f.filled ? '已注入 U 形管' : '注入 U 形管（Na₂SO₄ 溶液）', primary: !f.filled, disabled: !!f.filled, hint: f.filled ? 'U 形管内已有溶液' : '也可把试剂瓶拖到 U 形管' }];
      if (obj.uid === 'phenol') return [{ id: 'dropPhenol', label: f.phenol ? '已滴加 2 滴酚酞' : '滴加酚酞试液', primary: !!(f.filled && !f.phenol), disabled: !f.filled || !!f.phenol, hint: blk || '滴入后溶液仍为无色，电解时阴极区变红' }];
      if (obj.uid === 'rod_h2' || obj.uid === 'rod_o2') {
        if (obj.data.in) return [{ id: 'takeOut', label: '从 U 形管取出', primary: false, hint: blk || '电解/放电过程中需先断开电源或开关' }];
        return [{ id: 'insert', label: obj.uid === 'rod_h2' ? '插入 U 形管左侧（黑夹 · 负极）' : '插入 U 形管右侧（红夹 · 正极）', primary: !blk, disabled: !!blk, hint: blk || '也可把石墨电极拖到 U 形管' }];
      }
      if (obj.uid === 'power') return [{ id: 'toggle', label: pd.on ? '断开电源（打开 K₁）' : '接通 6 V 直流电源', primary: pd.on ? false : !blk, disabled: !pd.on && !!blk, hint: blk || (pd.on ? '断开后两极气泡停止，阴极区红色保留' : '电解水：两极产生气泡，阴极区变红') }];
      if (obj.uid === 'sw') return [{ id: 'toggle', label: sd.closed ? '断开开关 K₂' : '闭合开关 K₂（接入电流计）', primary: sd.closed ? true : !blk, disabled: !sd.closed && !!blk, hint: blk || (sd.closed ? '断开后电流计指针回零' : '闭合后指针偏转，化学能转化为电能') }];
      if (obj.uid === 'utube') return [{ id: 'tidy', label: f.tidied ? '台面已整理' : '整理台面（断开开关、取出电极）', primary: !!(f.discharged && !f.tidied), disabled: !f.discharged || !!f.tidied, hint: blk || '断开 K₂，取出两根石墨电极并归位' }];
      if (obj.uid === 'meter') return [];
      return out;
    },
    act: function (S, obj, id) {
      if (id === 'pour') return pourNa2so4(S);
      if (id === 'dropPhenol') return dropPhenol(S);
      if (id === 'insert') return insertRod(S, obj);
      if (id === 'takeOut') return takeOutRod(S, obj);
      if (id === 'toggle') { if (obj.uid === 'power') return togglePower(S); if (obj.uid === 'sw') return toggleSwitch(S); }
      if (id === 'tidy') return tidyBench(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var f = S.flags, r = null;
      if (src.uid === 'b_na2so4' && dst.uid === 'utube') r = pourNa2so4(S);
      else if (src.uid === 'phenol' && dst.uid === 'utube') r = dropPhenol(S);
      else if (isRod(src) && dst.uid === 'utube') { r = insertRod(S, src); if (r && (r.tone === 'warn' || r.tone === 'bad')) K.home(src); }
      else if (src.uid === 'b_na2so4') { K.home(src); r = msg('Na₂SO₄ 溶液应倒入 U 形管中，不要倒在其他仪器上。', 'warn'); }
      else if (src.uid === 'phenol') { K.home(src); r = msg('酚酞试液应滴入 U 形管中，不要滴到其他仪器上。', 'warn'); }
      else if (isRod(src)) { K.home(src); r = msg('石墨电极应插入 U 形管溶液中，不要放在其他仪器上。', 'warn'); }
      else if (dst.uid === 'power' || dst.uid === 'sw' || dst.uid === 'meter') { if (!src.fixed) K.home(src); r = msg('电源、开关和电流计是电路仪器，不要往上面放置试剂或电极。', 'warn'); }
      if (r) r.handled = true;
      return r;
    },
    blankDrop: function (S, src) {
      if (!src || !isRod(src)) return null;
      if (!src.data.in) return null;
      var blk = removeBlock(S);
      if (blk) { seatRod(S, src); return { handled: true, msg: blk.msg, tone: blk.tone || 'warn' }; }
      unseatRod(S, src, false);
      return { handled: true, msg: src.uid === 'rod_h2' ? '把石墨电极 A（黑夹）从 U 形管中取出并放到台面上。' : '把石墨电极 B（红夹）从 U 形管中取出并放到台面上。', tone: '' };
    },
    tag: function (S, obj) {
      var f = S.flags, pd = O(S, 'power').data, sd = O(S, 'sw').data, d = obj.data;
      if (obj.uid === 'utube') {
        if (!f.filled) return '空 U 形管';
        if (!f.phenol) return 'Na₂SO₄ 溶液（无色）';
        if (f.tidied) return '台面整理完毕，红色溶液保留对照';
        if (f.fuelClosed) return '燃料电池放电中：电流计偏转';
        if (f.discharged) return '已观察电流计偏转（化学能→电能）';
        if (f.electrolyzing) return '电解中：两极气泡，阴极区变红';
        if (f.electrolyzed) return '电解后：阴极区红色，待接入电流计';
        return '滴有酚酞的无色 Na₂SO₄ 溶液';
      }
      if (obj.uid === 'b_na2so4') return f.filled ? '已取用 · 1 mol·L⁻¹ Na₂SO₄' : '1 mol·L⁻¹ Na₂SO₄ 溶液';
      if (obj.uid === 'phenol') return f.phenol ? '已滴加 2 滴' : '酚酞试液';
      if (obj.uid === 'rod_h2') {
        if (!d.in) return '黑夹 · 接电源负极';
        if (f.electrolyzing) return '阴极（接负极）：产生 H₂ 气泡';
        if (f.fuelClosed) return '燃料电池负极：H₂ 失电子';
        return '已插入（黑夹 · 阴极/负极）';
      }
      if (obj.uid === 'rod_o2') {
        if (!d.in) return '红夹 · 接电源正极';
        if (f.electrolyzing) return '阳极（接正极）：产生 O₂ 气泡';
        if (f.fuelClosed) return '燃料电池正极：O₂ 得电子';
        return '已插入（红夹 · 阳极/正极）';
      }
      if (obj.uid === 'power') return pd.on ? '6.00 V · 电解中' : (f.powerOffAfter ? '已断开（K₁ 打开）' : '电源断开');
      if (obj.uid === 'sw') return sd.closed ? 'K₂ 闭合 · 接电流计' : 'K₂ 断开';
      if (obj.uid === 'meter') return sd.closed ? '指针明显偏转（有电流）' : (f.discharged ? '指针回零（已观察偏转）' : '指针指零');
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, pd = O(S, 'power').data, sd = O(S, 'sw').data, out = [];
      if (!f.filled) return out;
      if (!f.phenol) out.push({ uid: 'utube', text: 'U 形管盛有无色 Na₂SO₄ 溶液', tone: '' });
      if (f.phenol && !f.electrolyzed) {
        out.push({ uid: 'utube', text: '滴有酚酞的 Na₂SO₄ 溶液呈无色（中性）', tone: '' });
        if (f.inH2 || f.inO2) out.push({ uid: 'utube', text: '两根石墨电极已插入，电路尚未接通', tone: '' });
      }
      if (f.electrolyzing) {
        out.push({ uid: 'rod_h2', text: '阴极（接负极）：产生 H₂ 气泡', tone: 'ok' });
        out.push({ uid: 'rod_o2', text: '阳极（接正极）：产生 O₂ 气泡', tone: 'ok' });
        out.push({ uid: 'utube', text: '阴极区溶液变红（生成 OH⁻）', tone: 'ok' });
        out.push({ uid: 'power', text: '6 V 电源接通：电能 → 化学能', tone: 'ok' });
      }
      if (f.electrolyzed && !f.electrolyzing) {
        out.push({ uid: 'rod_h2', text: '阴极（接负极）：产生 H₂ 气泡', tone: 'ok' });
        out.push({ uid: 'rod_o2', text: '阳极（接正极）：产生 O₂ 气泡', tone: 'ok' });
        out.push({ uid: 'utube', text: '阴极区溶液变红（酚酞遇 OH⁻）', tone: 'ok' });
        if (!sd.closed) out.push({ uid: 'power', text: '电源已断开（打开 K₁）', tone: '' });
      }
      if (f.fuelClosed) {
        out.push({ uid: 'meter', text: '电流计指针偏转 → 有电流', tone: 'ok' });
        out.push({ uid: 'rod_h2', text: '负极（H₂ 侧）：H₂ 失电子（氧化）', tone: 'ok' });
        out.push({ uid: 'rod_o2', text: '正极（O₂ 侧）：O₂ 得电子（还原）', tone: 'ok' });
        out.push({ uid: 'utube', text: '放电中：气泡减少，红色略变浅', tone: 'ok' });
      }
      if (f.discharged && !f.fuelClosed) out.push({ uid: 'meter', text: '燃料电池放电完成：曾观察到电流计指针偏转，后回零', tone: 'ok' });
      if (f.tidied) out.push({ uid: 'utube', text: '台面整理完毕，红色溶液保留对照', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, pd = O(S, 'power').data, sd = O(S, 'sw').data, ut = '空 U 形管';
      if (f.filled && !f.phenol) ut = 'Na₂SO₄ 溶液（无色）';
      if (f.phenol && !f.electrolyzed) ut = '滴有酚酞的 Na₂SO₄ 溶液（无色）';
      if (f.electrolyzing) ut = '电解中：两极气泡，阴极区变红';
      if (f.electrolyzed && !f.electrolyzing) ut = '电解后：阴极区红色，H₂/O₂ 待接入电流计';
      if (f.fuelClosed) ut = '放电中：电流计偏转，气泡减少';
      if (f.discharged && !f.fuelClosed) ut = '放电后：红色略变浅，溶液保留';
      var a = !O(S, 'rod_h2').data.in ? '未插入' : (f.electrolyzing ? '阴极（接负极）：产生 H₂ 气泡' : (f.fuelClosed ? '燃料电池负极：H₂ 失电子' : '已插入（黑夹 · 阴极/负极）'));
      var b = !O(S, 'rod_o2').data.in ? '未插入' : (f.electrolyzing ? '阳极（接正极）：产生 O₂ 气泡' : (f.fuelClosed ? '燃料电池正极：O₂ 得电子' : '已插入（红夹 · 阳极/正极）'));
      var mt = sd.closed ? '指针明显偏转（约 34 格）→ 有电流' : (f.discharged ? '指针回零（已观察到偏转）' : '指针指零');
      return [
        { label: 'U 形管', value: ut },
        { label: '石墨电极 A（黑夹）', value: a },
        { label: '石墨电极 B（红夹）', value: b },
        { label: '直流电源', value: pd.on ? '6.00 V · 已接通（电解水）' : (f.powerOffAfter ? '已断开（K₁ 打开）' : '断开 · 待接通') },
        { label: '开关 K₂', value: sd.closed ? '闭合（接入灵敏电流计）' : '断开' },
        { label: '灵敏电流计', value: mt },
        { label: '能量转化', value: pd.on ? '电能 → 化学能（电解水）' : (sd.closed ? '化学能 → 电能（氢氧燃料电池）' : (f.electrolyzed ? '已电解：H₂、O₂ 待接入电流计' : '待进行')) },
        { label: '电极反应（电解）', value: '阴极 2H₂O+2e⁻=H₂↑+2OH⁻；阳极 2H₂O−4e⁻=O₂↑+4H⁺' },
        { label: '电极反应（燃料电池）', value: '负极 H₂−2e⁻+2OH⁻=2H₂O；正极 O₂+4e⁻+2H₂O=4OH⁻' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.electrolyzed && f.powerOffAfter && f.discharged && f.tidied)) return null;
      return {
        ok: true,
        title: '制作简单的燃料电池 · 电解水 → 氢氧燃料电池',
        lines: [
          '① 电解水操作：向 U 形管中注入 1 mol·L⁻¹ Na₂SO₄ 溶液，滴加 1～2 滴酚酞试液，溶液呈无色；两侧分别插入一根石墨棒，黑夹接电源负极、红夹接电源正极，闭合 K₁ 接通 6 V 直流电源电解水。',
          '② 电解现象：两极石墨棒表面均产生气泡，连接电源负极的石墨棒（阴极）附近溶液逐渐变红；H₂ 与 O₂ 的体积比约为 2:1；阴极区生成 OH⁻ 使酚酞变红。',
          '③ 电解电极反应：阴极 2H₂O + 2e⁻ = H₂↑ + 2OH⁻；阳极 2H₂O − 4e⁻ = O₂↑ + 4H⁺；总反应 2H₂O =(通电) 2H₂↑ + O₂↑（实质是电解水，Na₂SO₄ 溶液增强导电性）；能量转化：电能 → 化学能。',
          '④ 燃料电池操作与现象：电解 1～2 min 后打开 K₁、断开电源；把两根石墨棒经开关 K₂ 与灵敏电流计连成闭合回路，闭合 K₂，电流计指针明显偏转，说明有电流产生；放电时两极气泡逐渐减少，H₂ 侧红色略变浅。',
          '⑤ 燃料电池电极反应：负极（H₂ 侧，原阴极）H₂ − 2e⁻ + 2OH⁻ = 2H₂O（酸性介质可写 H₂ − 2e⁻ = 2H⁺）；正极（O₂ 侧，原阳极）O₂ + 4e⁻ + 2H₂O = 4OH⁻（酸性介质 O₂ + 4e⁻ + 4H⁺ = 2H₂O）；总反应 2H₂ + O₂ = 2H₂O；能量转化：化学能 → 电能。',
          '⑥ 对比与结论：电解水是非自发的氧化还原反应，把电能转化为化学能；氢氧燃料电池是自发的氧化还原反应，把化学能直接转化为电能。燃料电池中通 H₂ 的一极为负极、通 O₂ 的一极为正极；电解池中接电源负极的一极为阴极、接电源正极的一极为阳极。',
          '⑦ 易错点：连接电流计前必须先断开电源（打开 K₁），不能带电换接；石墨棒使用前应烘干活化；不能用蒸馏水代替 Na₂SO₄ 溶液（导电性差）；判断电极名称要区分电解池（阴/阳极）与燃料电池（负/正极），不能混淆。'
        ],
        exp: '制作简单的燃料电池',
        sum: '制作简单的燃料电池：向 U 形管中注入 1 mol·L⁻¹ Na₂SO₄ 溶液并滴加 1～2 滴酚酞，插入两根石墨棒（黑夹接电源负极、红夹接电源正极）；闭合 K₁ 接通 6 V 直流电源电解水，两极均产生气泡，接电源负极的阴极附近溶液变红（2H₂O+2e⁻=H₂↑+2OH⁻；阳极 2H₂O−4e⁻=O₂↑+4H⁺；总反应 2H₂O→2H₂↑+O₂↑），电能转化为化学能。断开电源后把两极经开关 K₂ 与灵敏电流计连成闭合回路，闭合 K₂ 后电流计指针明显偏转（放电时气泡减少），说明 H₂ 和 O₂ 发生反应，化学能直接转化为电能：负极 H₂−2e⁻+2OH⁻=2H₂O，正极 O₂+4e⁻+2H₂O=4OH⁻，总反应 2H₂+O₂=2H₂O；通 H₂ 的一极为负极、通 O₂ 的一极为正极。Na₂SO₄ 溶液增强导电性，实质是电解水；接电流计前必须先断开电源。'
      };
    }
  });
})();
