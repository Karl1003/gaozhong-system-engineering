
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function O(S, uid) { return K.obj(S, uid); }
  function now() { return K.nowSec(); }
  var CLEAR = [214, 232, 238];
  var ESTER_ORDER = ['b_ethanol', 'chips', 'b_h2so4c', 'b_glacial'];
  var ESTER_NAMES = ['乙醇', '碎瓷片', '浓硫酸', '冰醋酸'];
  var ESTER_TIPS = ['先加入乙醇。', '乙醇之后加入碎瓷片防暴沸。', '碎瓷片之后沿管壁缓慢加入浓硫酸并冷却。', '浓硫酸冷却后再加入冰醋酸。'];
  var STAGE_NAMES = ['—', '已加乙醇', '已加碎瓷片（防暴沸）', '已加浓硫酸并冷却', '已配好反应液（冰醋酸）'];

  function snapTube(S) {
    var et = O(S, 'esterTube'), td = O(S, 'tEst');
    et.x = td.x; et.z = td.z;
  }
  function clearWire(S, home) {
    var w = O(S, 'wire'), d = w.data, wasTube = !!d.inTube, wasFlame = !!d.inFlame;
    if (!wasTube && !wasFlame) { if (home) K.home(w); return { wasTube: false, wasFlame: false }; }
    d.inFlame = false; d.inTube = false; d.vapor = false; delete d.raiseY;
    if (wasTube) { d.oxidized = false; delete d.oxidizedAt; delete d.oxidizedDur; delete d.oxidizedFrom; }
    if (home) K.home(w);
    K.fx(S, 1.2);
    return { wasTube: wasTube, wasFlame: wasFlame };
  }

  function observeEthanol(S) {
    var f = S.flags;
    if (f.combObserved) return msg('已经扇闻观察过乙醇：无色透明液体，有特殊香味，易挥发。', '');
    f.combObserved = true; K.fx(S, 1.0);
    return msg('用手轻轻扇动，使极少量的乙醇气味飘进鼻孔：乙醇是无色透明液体，有特殊香味，易挥发。点燃少量乙醇可检验其燃烧产物。', 'ok');
  }
  function lightEthanol(S) {
    var f = S.flags, cd = O(S, 'combDish').data;
    if (!f.combObserved) return msg('先扇闻并观察乙醇的色、态、气味，再点燃乙醇。', 'warn');
    if (f.combOut) return msg('燃烧皿中的乙醇已经燃尽，燃烧产物检验已完成。', '');
    if (cd.lit) return msg('燃烧皿中的乙醇正在燃烧：淡蓝色火焰。', '');
    cd.lit = true; cd.burned = false; f.combLit = true; K.fx(S, 1.6);
    return msg('点燃燃烧皿中的少量乙醇：产生淡蓝色火焰，放出热量。接下来把干冷烧杯罩在火焰上方检验水雾。', 'ok');
  }
  function coverFlame(S) {
    var f = S.flags, bk = O(S, 'beaker');
    if (!f.combLit || f.combOut) return msg('先点燃乙醇，再把干冷烧杯罩在火焰上方。', 'warn');
    if (f.combMist) return msg('干冷烧杯内壁已经出现水雾。', '');
    f.combMist = true; bk.data.mist = true; K.grow(bk.data, 'mist', 1.1); K.fx(S, 1.7);
    return msg('把干冷烧杯罩在乙醇火焰上方：烧杯内壁出现水雾，说明乙醇燃烧生成了水（H₂O）。再把澄清石灰水滴入烧杯检验 CO₂。', 'ok');
  }
  function addLime(S) {
    var f = S.flags, bt = O(S, 'b_caoh2'), bk = O(S, 'beaker'), bd = bk.data, tm = now();
    if (f.combCO2) { K.home(bt); return msg('澄清石灰水已经变浑浊，说明已检验出 CO₂。', ''); }
    if (!f.combMist) { K.home(bt); return msg('先点燃乙醇并用干冷烧杯罩在火焰上方收集水雾，再把澄清石灰水滴入烧杯检验 CO₂。', 'warn'); }
    f.combCO2 = true;
    bd.level = 0; K.lvl(bd, 0.18, 0.7); K.tint(bd, 'liquid', [236, 238, 230], 0.8);
    bd.turbid = true; bd.turbidColor = [238, 238, 232]; bd.turbidAt = tm; bd.turbidDur = 1.3;
    bt.data.level = Math.max(0.3, (bt.data.level || 0.74) - 0.07); K.home(bt); K.fx(S, 2.0);
    return msg('把澄清石灰水滴入烧杯：石灰水变浑浊，说明乙醇燃烧生成了 CO₂。乙醇燃烧：C₂H₅OH + 3O₂ →(点燃) 2CO₂ + 3H₂O。最后盖灭燃烧皿中的乙醇。', 'ok');
  }
  function putOutEthanol(S) {
    var f = S.flags, cd = O(S, 'combDish').data;
    if (f.combOut) return msg('燃烧皿中的乙醇已经盖灭。', '');
    if (!f.combLit) return msg('乙醇尚未点燃或已经熄灭。', 'warn');
    if (!f.combMist) return msg('先用干冷烧杯罩在火焰上方检验水雾，再盖灭乙醇。', 'warn');
    if (!f.combCO2) return msg('再把澄清石灰水滴入烧杯检验 CO₂，完成产物检验后再盖灭乙醇。', 'warn');
    cd.lit = false; cd.burned = true; f.combLit = false; f.combOut = true; K.fx(S, 1.4);
    return msg('用玻璃片盖灭燃烧皿中的乙醇（不可用嘴吹）：燃烧停止。燃烧产物检验完成——淡蓝色火焰、干冷烧杯内壁水雾、澄清石灰水变浑浊，说明乙醇燃烧生成 H₂O 和 CO₂。', 'ok');
  }

  function lightLamp(S) {
    var f = S.flags, lp = O(S, 'lamp');
    if (lp.data.lit) return msg('酒精灯已经点燃。', '');
    if (!f.combOut) return msg('先完成乙醇燃烧产物检验并用玻璃片盖灭燃烧皿中的乙醇，再点燃酒精灯。', 'warn');
    lp.data.lit = true; K.fx(S, 1.3);
    return msg('点燃酒精灯：用外焰加热（外焰温度最高）。接下来把螺旋铜丝放在外焰上灼烧。', 'ok');
  }
  function snuffLamp(S) {
    var lp = O(S, 'lamp'), td = O(S, 'tEst').data, et = O(S, 'esterTube');
    if (!lp.data.lit) return msg('酒精灯已经熄灭。', '');
    lp.data.lit = false; td.boiling = false; delete td.boilAt; delete td.boilDur; delete td.boilFrom; et.data.flow = false; K.fx(S, 1.2);
    return msg('用灯帽盖灭酒精灯（禁止用嘴吹灭）。', 'ok');
  }

  function heatWire(S) {
    var f = S.flags, w = O(S, 'wire'), wd = w.data, lp = O(S, 'lamp'), td = O(S, 'tEst');
    if (!lp.data.lit) return msg('先点燃酒精灯，再把螺旋铜丝放在外焰上灼烧。', 'warn');
    if (wd.inFlame) return msg('铜丝正在酒精灯外焰上灼烧，表面逐渐变黑（生成 CuO）。', '');
    if (f.esterified && Math.abs(lp.x - td.x) < 0.04 && Math.abs(lp.z - td.z) < 0.04) return msg('酒精灯正在加热酯化反应，不要用来灼烧铜丝。', 'warn');
    wd.inTube = false; wd.vapor = false; wd.inFlame = true; wd.raiseY = 0.14;
    w.x = lp.x - 0.08; w.z = lp.z;
    K.tween(wd, 'oxidized', true, 0.8); f.cuInFlame = true; f.cuInTube = false; K.fx(S, 1.8);
    return msg('把螺旋铜丝放在酒精灯外焰上灼烧：铜丝表面逐渐变黑，生成氧化铜（2Cu + O₂ =(△) 2CuO）。立即把铜丝插入②号乙醇试管中。', 'ok');
  }
  function insertCopper(S) {
    var f = S.flags, w = O(S, 'wire'), wd = w.data, tx = O(S, 'tOx');
    if (wd.inTube) return msg('铜丝已经插入②号乙醇试管，正在发生催化氧化。', '');
    if (!wd.oxidized) return msg('铜丝表面还是红色铜，没有生成 CuO：先把它放在酒精灯外焰上灼烧至变黑，再立即插入乙醇。', 'warn');
    wd.inFlame = false; wd.inTube = true; wd.vapor = true; wd.raiseY = 0.058;
    w.x = tx.x - 0.08; w.z = tx.z;
    K.tween(wd, 'oxidized', false, 0.8);
    f.cuInFlame = false; f.cuInTube = true; f.cuCycles = (f.cuCycles || 0) + 1;
    tx.data.swirlAt = now(); tx.data.swirlDur = 1.2; K.fx(S, 2.2);
    var base = '把变黑的铜丝立即插入②号乙醇中：铜丝由黑变红，并有刺激性气味——CuO + CH₃CH₂OH → Cu + CH₃CHO + H₂O，乙醇被催化氧化为乙醛。';
    if (f.cuCycles >= 2) return msg('第 ' + f.cuCycles + ' 次循环：' + base + '已反复 ' + f.cuCycles + ' 次，现象更明显；铜丝作催化剂，反应前后质量和化学性质不变。请夹出铜丝放回台面。', 'ok');
    return msg('第 ' + f.cuCycles + ' 次循环：' + base + '请夹出铜丝，再灼烧后插入乙醇，反复 2 次。', 'ok');
  }
  function takeWire(S) {
    var r = clearWire(S, true);
    if (!r.wasFlame && !r.wasTube) return msg('铜丝已经在台面上。', '');
    if (r.wasTube) return msg('从②号乙醇试管中夹出铜丝：表面已变回红色铜，放回台面待用。', 'ok');
    return msg('将铜丝从外焰上移开放回台面：表面仍是黑色的氧化铜（CuO），可继续插入乙醇。', 'ok');
  }

  function dropLitmus(S) {
    var f = S.flags, b = O(S, 'b_litmus'), td = O(S, 'tAc').data;
    if (f.acidLitmus) { K.home(b); return msg('①号乙酸试管中已滴加石蕊，溶液变红。', ''); }
    K.tint(td, 'liquid', [212, 78, 92], 0.8); b.data.level = Math.max(0.3, (b.data.level || 0.56) - 0.02); K.home(b);
    f.acidLitmus = true; K.fx(S, 1.4);
    return msg('向①号乙酸溶液中滴加紫色石蕊试液：溶液变红，说明乙酸显酸性（CH₃COOH ⇌ CH₃COO⁻ + H⁺）。再用饱和 Na₂CO₃ 溶液比较乙酸与碳酸的酸性强弱。', 'ok');
  }
  function addCarbonate(S) {
    var f = S.flags, b = O(S, 'b_na2co3'), td = O(S, 'tAc').data, tm = now();
    if (f.acidGas) { K.home(b); return msg('①号试管中已加入饱和 Na₂CO₃ 溶液并产生大量气泡。', ''); }
    if (!f.acidLitmus) { K.home(b); return msg('先用紫色石蕊检验乙酸显酸性，再加入饱和 Na₂CO₃ 溶液比较酸性强弱。', 'warn'); }
    b.data.level = Math.max(0.3, (b.data.level || 0.70) - 0.06); K.home(b);
    td.gas = true; td.gasKind = 'co2'; td.gasAt = tm; td.gasDur = 2.7; td.gasIntensity = 1.35;
    K.tint(td, 'liquid', [218, 224, 214], 1.4); f.acidGas = true; K.fx(S, 2.6);
    return msg('向①号乙酸溶液中加入饱和 Na₂CO₃ 溶液：产生大量气泡（CO₂）。2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑，说明乙酸酸性强于碳酸（CH₃COOH > H₂CO₃）。', 'ok');
  }

  function addEster(S, uid) {
    var f = S.flags, d = O(S, 'tEst').data, idx = ESTER_ORDER.indexOf(uid), st = f.stage || 0, tm = now();
    if (idx < 0) return msg('酯化反应只能用乙醇、碎瓷片、浓硫酸和冰醋酸。', 'warn');
    if (st === 0 && !(f.combOut && (f.cuCycles || 0) >= 2 && f.acidGas)) return msg('先完成乙醇燃烧产物检验、铜丝催化氧化（反复 2 次）和乙酸酸性比较，再开始酯化加料（按实验活动 9 的顺序进行）。', 'warn');
    if (st >= 4) return msg('酯化反应液已经配好（4/4）；接下来安装玻璃导管并把导管口置于饱和 Na₂CO₃ 液面上方。', 'warn');
    if (idx !== st) return msg('加料顺序不对：现在应先加入「' + ESTER_NAMES[st] + '」。正确顺序：乙醇 → 碎瓷片 → 缓加浓硫酸并冷却 → 冰醋酸。' + ESTER_TIPS[st], 'warn');
    f.stage = st + 1;
    if (uid === 'b_ethanol') {
      K.lvl(d, 0.26, 0.8); K.tint(d, 'liquid', CLEAR, 0.9); K.home(O(S, uid)); K.fx(S, 1.2);
      return msg('已向酯化反应管加入乙醇（液体不超过试管容积的 1/3）。下一步加入碎瓷片。', 'ok');
    }
    if (uid === 'chips') {
      d.chips = true; var ch = O(S, 'chips'); ch.data.taken = true; ch.data.takenAt = tm; ch.data.takenDur = 0.8; K.home(ch); K.fx(S, 0.9);
      return msg('已加入碎瓷片：加热时碎瓷片提供气化中心，防止液体暴沸。下一步沿管壁缓慢加入浓硫酸并冷却。', 'ok');
    }
    if (uid === 'b_h2so4c') {
      K.lvl(d, 0.34, 0.9); K.tint(d, 'liquid', [214, 226, 218], 1.2);
      var sb = O(S, uid); sb.data.level = Math.max(0.3, (sb.data.level || 0.64) - 0.06); K.home(sb); K.fx(S, 1.4);
      return msg('沿管壁缓慢加入浓硫酸并振荡、冷却：浓硫酸起催化剂和吸水剂作用，与乙醇、乙酸混合时放热，必须缓慢加入并冷却。下一步加入冰醋酸。', 'ok');
    }
    K.lvl(d, 0.42, 0.9); K.tint(d, 'liquid', [212, 226, 232], 1.0);
    var gb = O(S, uid); gb.data.level = Math.max(0.3, (gb.data.level || 0.68) - 0.07); K.home(gb); K.fx(S, 1.3);
    return msg('已加入冰醋酸，反应液配好（4/4）。下一步把带橡胶塞的玻璃导管安装到反应管口，并把导管口置于饱和 Na₂CO₃ 液面上方。', 'ok');
  }
  function mountDelivery(S) {
    var f = S.flags, et = O(S, 'esterTube'), td = O(S, 'tEst');
    if (f.stage < 4) { K.home(et); return msg('先按乙醇 → 碎瓷片 → 缓加浓硫酸并冷却 → 冰醋酸 的顺序配好反应液，再安装玻璃导管。', 'warn'); }
    if (f.esterified) return msg('酯化反应已经完成，无需再安装导管。', 'warn');
    if (et.data.rig) return msg('玻璃导管已经安装在反应管口。', '');
    et.data.rig = true; et.data.dip = false; et.data.flow = false; et.fixed = true; snapTube(S); f.rigged = true; K.fx(S, 1.0);
    return msg('把带橡胶塞的玻璃导管安装到反应管口：导管口位于饱和 Na₂CO₃ 液面上方（防止倒吸）。可点导管试试“浸入液面下”的错误后果。', 'ok');
  }
  function setTip(S, dip) {
    var f = S.flags, et = O(S, 'esterTube');
    if (f.stage < 4) return msg('先配好反应液，再安装并调整导管。', 'warn');
    if (!et.data.rig) return msg('先把玻璃导管安装到反应管口，再调整导管口位置。', 'warn');
    if (f.esterified) return msg('酯化反应已经完成，不要移动导管。', 'warn');
    et.data.dip = !!dip; K.fx(S, 0.8);
    if (dip) return msg('导管口浸入饱和 Na₂CO₃ 液面以下：加热时气体溶解、管内压强减小，会引起倒吸！请点“导管口置于液面上方”。', 'bad');
    return msg('导管口位于饱和 Na₂CO₃ 液面上方，能防止倒吸；可以加热制备乙酸乙酯了。', 'ok');
  }
  function heatEster(S) {
    var f = S.flags, td = O(S, 'tEst'), dd = td.data, et = O(S, 'esterTube'), lp = O(S, 'lamp'), rd = O(S, 'recv'), wd = O(S, 'wire').data, tm = now();
    if (f.esterified) return msg('已经完成酯化反应加热：接收管饱和 Na₂CO₃ 液面上出现油状乙酸乙酯层，有果香味。', '');
    if (f.stage < 4) return msg('加料顺序不对：先按乙醇 → 碎瓷片 → 浓硫酸 → 冰醋酸 配好反应液，再加热。', 'warn');
    if (!et.data.rig) return msg('先把玻璃导管安装到反应管口，并把导管口置于饱和 Na₂CO₃ 液面上方。', 'warn');
    if (et.data.dip) return msg('导管口浸在液面以下，会倒吸！先把导管口调整到液面上方，再加热。', 'bad');
    if (wd.inFlame || wd.inTube) return msg('先把铜丝从酒精灯或②号乙醇试管中取出，放回台面，再加热酯化反应。', 'warn');
    if (f.combLit) return msg('燃烧皿中的乙醇还在燃烧：先用玻璃片盖灭，再加热酯化反应。', 'warn');
    lp.data.lit = true; lp.x = td.x; lp.z = td.z;
    dd.boiling = true; dd.boilAt = tm; dd.boilDur = 1.4; et.data.flow = true;
    rd.data.ester = true; K.grow(rd.data, 'ester', 3.4); K.lvl(rd.data, 0.34, 0.8);
    f.esterified = true; K.fx(S, 4.2);
    return msg('点燃酒精灯并移到反应管下方加热：反应管中液体受热沸腾、导管内有蒸气；乙酸乙酯蒸气经导管冷凝后滴入饱和 Na₂CO₃ 溶液，液面上出现油状乙酸乙酯层，并可闻到果香味。CH₃COOH + C₂H₅OH ⇌(浓硫酸, Δ) CH₃COOC₂H₅ + H₂O。', 'ok');
  }
  function tidyBench(S) {
    var f = S.flags, td = O(S, 'tEst'), et = O(S, 'esterTube'), lp = O(S, 'lamp'), w = O(S, 'wire');
    if (f.tidied) return msg('台面已经整理完毕。', '');
    if (!f.esterified) return msg('先完成酯化反应加热并观察到油状乙酸乙酯层，再熄灭酒精灯、整理台面。', 'warn');
    if (w.data.inFlame || w.data.inTube) clearWire(S, true);
    lp.data.lit = false; td.data.boiling = false; delete td.data.boilAt; delete td.data.boilDur; delete td.data.boilFrom;
    et.data.flow = false; snapTube(S);
    (S.objs || []).forEach(function (o) {
      if (o.fixed || o.uid === 'esterTube') return;
      if (o.uid === 'combDish' || o.uid === 'beaker' || o.model === 'reagentBottle' || o.model === 'dropperBottle' || o.model === 'sampleDish' || o.model === 'alcoholLamp' || o.model === 'copperWire' || o.uid === 'chips') K.home(o);
    });
    K.home(w); K.home(lp); f.tidied = true; K.fx(S, 2.0);
    return msg('熄灭酒精灯（用灯帽盖灭，不可用嘴吹），把试剂瓶、铜丝、碎瓷片、燃烧皿和酒精灯放回原位；反应管和接收管保留，饱和 Na₂CO₃ 液面上的油状乙酸乙酯层供观察。请核对现象与方程式，记入实验记录本。', 'ok');
  }

  K.add({
    id: 'chem-ethanol-acetic', station: 'bench', subject: 'chem', title: '乙醇、乙酸的主要性质（燃烧 · 催化氧化 · 酯化）',
    goal: '观察乙醇的色态气味并点燃，用干冷烧杯和澄清石灰水检验燃烧产物；用螺旋铜丝催化氧化乙醇，观察铜丝“黑变红”的循环；验证乙酸的酸性并与碳酸比较；按顺序加入乙醇、碎瓷片、浓硫酸、冰醋酸，安装导管并使导管口位于饱和 Na₂CO₃ 液面上方，加热制备并观察有果香味的油状乙酸乙酯。',
    note: [
      '器材：试管（①号乙酸、②号乙醇、酯化反应管、接收管）、试管夹与铁架台、燃烧皿、干冷烧杯、玻璃导管（带橡胶塞）、螺旋铜丝、酒精灯、火柴、碎瓷片、胶头滴管、量筒。',
      '药品：乙醇（95%）、乙酸溶液（0.1 mol·L⁻¹）、冰醋酸（≥99%）、饱和 Na₂CO₃ 溶液、浓硫酸（98%）、紫色石蕊试液、澄清石灰水。说明：为完成“验证燃烧产物”和酯化反应，台面另备干冷烧杯、澄清石灰水与冰醋酸；目录卡器材/药品清单未逐项列出，特此标注。',
      '① 乙醇燃烧：乙醇是无色、有特殊香味的易挥发液体，用扇闻法闻气味；在燃烧皿中点燃少量乙醇，产生淡蓝色火焰；干冷烧杯罩在火焰上方，内壁出现水雾；滴入澄清石灰水变浑浊。C₂H₅OH + 3O₂ →(点燃) 2CO₂ + 3H₂O。',
      '② 铜丝催化氧化：点燃酒精灯，把螺旋铜丝在外焰上灼烧至表面变黑：2Cu + O₂ =(△) 2CuO；立即插入②号乙醇中，铜丝由黑变红并有刺激性气味：CuO + CH₃CH₂OH → Cu + CH₃CHO + H₂O；反复 2 次。总反应 2CH₃CH₂OH + O₂ →(Cu, Δ) 2CH₃CHO + 2H₂O，铜丝作催化剂。',
      '③ 乙酸酸性：向①号乙酸溶液中滴加紫色石蕊，溶液变红；再加入饱和 Na₂CO₃ 溶液产生大量气泡：2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑，说明乙酸酸性强于碳酸。',
      '④ 酯化反应：在铁架台的酯化反应管中按顺序加入乙醇 → 碎瓷片 → 沿管壁缓慢加入浓硫酸并冷却 → 冰醋酸；碎瓷片防暴沸，浓硫酸作催化剂和吸水剂。安装带橡胶塞的玻璃导管，导管口放在饱和 Na₂CO₃ 液面上方（不能浸入液面下，防止倒吸）。加热后，接收管饱和 Na₂CO₃ 液面上出现油状液体并闻到果香味：CH₃COOH + C₂H₅OH ⇌(浓硫酸, Δ) CH₃COOC₂H₅ + H₂O。',
      '⑤ 饱和 Na₂CO₃ 溶液的作用：中和挥发出的乙酸、溶解乙醇、降低乙酸乙酯的溶解度，便于酯层分层观察；不能用 NaOH 溶液代替（NaOH 会促进乙酸乙酯水解）。',
      '⑥ 易错点：铜丝“先黑后红”说明它先被氧化为 CuO、再被乙醇还原为 Cu，铜丝作催化剂而不是反应物；浓硫酸溶于水/乙酸放热，必须缓慢加入并冷却；闻气味用手扇闻；实验结束用灯帽盖灭酒精灯，不能嘴吹。'
    ],
    safety: [
      '乙醇易燃、易挥发：只在燃烧皿中点燃少量乙醇，远离其他可燃物；熄灭时用玻璃片或灯帽盖灭，禁止用嘴吹灭。',
      '浓硫酸具有强腐蚀性和脱水性，溶于水/乙酸时放出大量热：必须沿管壁缓慢加入并不断振荡冷却；若沾到皮肤上，立即用大量水冲洗并报告老师。',
      '冰醋酸有强腐蚀性和强烈刺激性酸味，必须在通风处使用；闻任何药品气味都用手轻轻扇闻，不能把鼻孔凑到容器口。',
      '加热试管时用试管夹夹持，管口不能对着自己或他人；加入碎瓷片防止暴沸；若发现液体暴沸，立即熄灭酒精灯。',
      '导管口必须位于饱和 Na₂CO₃ 液面上方，绝对不能插入液面以下，以防加热时发生倒吸；若发生倒吸，立即停止加热并处理。',
      '乙醛、乙酸乙酯易燃且有刺激性，实验保持通风；废液分类收集到有机废液桶或酸液桶，禁止倒入下水道。',
      '酒精灯用灯帽盖灭，禁止用嘴吹灭；实验结束先熄灭酒精灯，再整理台面并洗手。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'rackA', model: 'testTubeRack', label: '四孔试管架（①号乙酸、②号乙醇）', x: -0.55, z: -0.06, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 'rackB', model: 'testTubeRack', label: '三孔试管架（接收管）', x: 0.285, z: -0.06, fixed: true, data: { holes: 3 } });
      K.mk(S, { uid: 'tAc', model: 'testTube', label: '①号 乙酸溶液（0.1 mol·L⁻¹）', x: -0.595, z: -0.06, fixed: true, data: { level: 0.34, liquidColor: CLEAR.slice() }, note: '用于滴加紫色石蕊和饱和 Na₂CO₃ 溶液，比较乙酸与碳酸的酸性。' });
      K.mk(S, { uid: 'tOx', model: 'testTube', label: '②号 乙醇（铜丝催化氧化）', x: -0.505, z: -0.06, fixed: true, data: { level: 0.32, liquidColor: CLEAR.slice() }, note: '把灼烧变黑的螺旋铜丝立即插入这里，观察铜丝由黑变红和刺激性气味。' });
      K.mk(S, { uid: 'stand', model: 'tubeClampStand', label: '铁架台（试管夹）', x: -0.27, z: -0.06, fixed: true, data: {} });
      K.mk(S, { uid: 'tEst', model: 'testTube', label: '酯化反应管（铁架台夹持）', x: -0.165, z: -0.06, fixed: true, data: { lift: 0.085, level: 0, liquidColor: CLEAR.slice(), chips: false, boiling: false }, note: '按 乙醇→碎瓷片→浓硫酸→冰醋酸 顺序加料；用酒精灯在下方加热，观察沸腾与导管蒸气。' });
      K.mk(S, { uid: 'recv', model: 'testTube', label: '接收管（饱和 Na₂CO₃ 溶液）', x: 0.285, z: -0.06, fixed: true, data: { level: 0.32, liquidColor: [212, 230, 236], ester: false }, note: '预装饱和 Na₂CO₃ 溶液；导管口在其液面上方，酯化后液面出现油状乙酸乙酯层。' });
      K.mk(S, { uid: 'esterTube', model: 'esterDeliveryTube', label: '玻璃导管（带橡胶塞）', x: 0.55, z: 0.10, data: { rig: false, dip: false, flow: false }, note: '带单孔橡胶塞的弯曲玻璃导管；安装后调节导管口在饱和 Na₂CO₃ 液面上方，防止倒吸。' });
      K.mk(S, { uid: 'combDish', model: 'combustionDish', label: '燃烧皿（少量乙醇）', x: -0.62, z: 0.20, data: { liquid: true, lit: false, observed: false, burned: false }, note: '少量乙醇在瓷皿中燃烧：干冷烧杯罩火焰收集水雾，再滴澄清石灰水检验 CO₂。' });
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（干冷·验水雾与石灰水）', x: -0.42, z: 0.20, data: { level: 0, contents: [], liquidColor: CLEAR.slice(), mist: false, turbid: false }, note: '干冷烧杯：罩在乙醇火焰上方，内壁出现水雾；再滴入澄清石灰水变浑浊。' });
      K.mk(S, { uid: 'lamp', model: 'alcoholLamp', label: '酒精灯', x: 0.18, z: 0.20, data: { lit: false } });
      K.mk(S, { uid: 'wire', model: 'copperWire', label: '螺旋铜丝（带玻璃柄）', x: -0.14, z: 0.22, data: { oxidized: false, inFlame: false, inTube: false, raiseY: 0, vapor: false }, note: '外焰灼烧变黑（CuO），插入乙醇由黑变红（Cu）；反复 2 次催化氧化乙醇，铜丝作催化剂。' });
      K.mk(S, { uid: 'chips', model: 'sampleDish', label: '碎瓷片（防暴沸）', x: 0.36, z: 0.22, data: { color: [236, 232, 216] }, note: '加入酯化反应管中，提供气化中心，防止液体加热时暴沸。' });
      K.mk(S, { uid: 'b_ethanol', model: 'reagentBottle', label: '乙醇（95%）', x: -0.64, z: -0.27, data: { color: [226, 238, 242], level: 0.72, glass: 'clear', cap: [182, 126, 48], tagColor: [110, 120, 132] } });
      K.mk(S, { uid: 'b_acetic', model: 'reagentBottle', label: '乙酸溶液（0.1 mol·L⁻¹）', x: -0.49, z: -0.27, data: { color: CLEAR.slice(), level: 0.74, glass: 'clear', cap: [126, 148, 160], tagColor: [118, 148, 162] } });
      K.mk(S, { uid: 'b_glacial', model: 'reagentBottle', label: '冰醋酸（≥99%）', x: -0.34, z: -0.27, data: { color: [222, 238, 242], level: 0.68, glass: 'clear', cap: [190, 110, 60], tagColor: [176, 110, 66] } });
      K.mk(S, { uid: 'b_h2so4c', model: 'reagentBottle', label: '浓硫酸（98%）', x: -0.19, z: -0.27, data: { color: [212, 224, 218], level: 0.64, glass: 'clear', cap: [200, 80, 64], tagColor: [190, 84, 66] } });
      K.mk(S, { uid: 'b_na2co3', model: 'reagentBottle', label: '饱和 Na₂CO₃ 溶液', x: -0.04, z: -0.27, data: { color: [212, 230, 236], level: 0.70, glass: 'clear', cap: [86, 140, 124], tagColor: [74, 130, 110] } });
      K.mk(S, { uid: 'b_caoh2', model: 'reagentBottle', label: '澄清石灰水（检验 CO₂）', x: 0.11, z: -0.27, data: { color: [218, 236, 240], level: 0.74, glass: 'clear', cap: [120, 150, 172], tagColor: [96, 130, 150] } });
      K.mk(S, { uid: 'b_litmus', model: 'dropperBottle', label: '紫色石蕊试液', x: 0.26, z: -0.27, data: { color: [132, 84, 168], glass: 'clear', level: 0.56, tagColor: [120, 84, 156] } });
      S.flags = {
        combObserved: false, combLit: false, combMist: false, combCO2: false, combOut: false,
        cuCycles: 0, cuInFlame: false, cuInTube: false,
        acidLitmus: false, acidGas: false,
        stage: 0, rigged: false, esterified: false, tidied: false
      };
    },
    steps: [
      {
        text: '① 观察乙醇并点燃，用干冷烧杯和澄清石灰水检验燃烧产物，再盖灭',
        hint: '选中燃烧皿点“扇闻并观察乙醇”和“点燃乙醇”；点燃后点“罩干冷烧杯检验水雾”，再把澄清石灰水滴入烧杯（或选中石灰水瓶点“滴入干冷烧杯”）；水雾和石灰水变浑浊后点“盖灭乙醇”。',
        target: function (S) { var f = S.flags; if (!f.combObserved || !f.combLit || !f.combMist) return 'combDish'; if (!f.combCO2) return 'b_caoh2'; if (!f.combOut) return 'combDish'; return null; },
        done: function (S) { return !!(S.flags.combObserved && S.flags.combOut); }
      },
      {
        text: '② 螺旋铜丝在外焰灼烧至变黑，立即插入②号乙醇，反复 2 次后取出',
        hint: '先点燃酒精灯（若未点燃）；把铜丝拖到酒精灯外焰（或选中铜丝点“在酒精灯外焰灼烧”）至变黑；再把铜丝拖到②号乙醇试管（或点“插入②号乙醇试管”），观察铜丝由黑变红并有刺激性气味；重复 2 次，最后点“夹出铜丝”。',
        target: function (S) { var f = S.flags, w = O(S, 'wire'), l = O(S, 'lamp'); if ((f.cuCycles || 0) >= 2 && !w.data.inTube && !w.data.inFlame) return null; if (w.data.inFlame || w.data.inTube) return 'wire'; if (!l.data.lit) return 'lamp'; return w.data.oxidized ? 'tOx' : 'wire'; },
        done: function (S) { var w = O(S, 'wire'); return (S.flags.cuCycles || 0) >= 2 && !w.data.inTube && !w.data.inFlame; }
      },
      {
        text: '③ 验证乙酸酸性，并与碳酸酸性比较',
        hint: '把紫色石蕊试液拖到①号乙酸试管（或选中滴瓶点“滴入①号乙酸试管”），溶液变红；再把饱和 Na₂CO₃ 溶液瓶拖到①号试管（或点“加入①号乙酸试管”），观察产生大量气泡。',
        target: function (S) { var f = S.flags; return !f.acidLitmus ? 'b_litmus' : (!f.acidGas ? 'b_na2co3' : null); },
        done: function (S) { return !!(S.flags.acidLitmus && S.flags.acidGas); }
      },
      {
        text: '④ 向酯化反应管加入乙醇',
        hint: '把乙醇瓶拖到铁架台上的酯化反应管（或选中乙醇瓶点“加入酯化反应管”）。液体不超过试管容积的 1/3。',
        target: function (S) { return S.flags.stage === 0 ? 'b_ethanol' : null; },
        done: function (S) { return S.flags.stage >= 1; }
      },
      {
        text: '⑤ 加入碎瓷片（防暴沸）',
        hint: '把碎瓷片拖到酯化反应管（或选中碎瓷片点“加入酯化反应管”）；碎瓷片提供气化中心，防止加热时暴沸。',
        target: function (S) { return S.flags.stage === 1 ? 'chips' : null; },
        done: function (S) { return S.flags.stage >= 2; }
      },
      {
        text: '⑥ 沿管壁缓慢加入浓硫酸并冷却',
        hint: '把浓硫酸瓶拖到酯化反应管（或选中浓硫酸瓶点“缓慢加入浓硫酸并冷却”）；浓硫酸作催化剂和吸水剂，混合放热，必须缓慢加入并冷却。',
        target: function (S) { return S.flags.stage === 2 ? 'b_h2so4c' : null; },
        done: function (S) { return S.flags.stage >= 3; }
      },
      {
        text: '⑦ 加入冰醋酸',
        hint: '把冰醋酸瓶拖到酯化反应管（或选中冰醋酸瓶点“加入酯化反应管”）；此时反应液配好（4/4）。',
        target: function (S) { return S.flags.stage === 3 ? 'b_glacial' : null; },
        done: function (S) { return S.flags.stage >= 4; }
      },
      {
        text: '⑧ 安装玻璃导管，并把导管口置于饱和 Na₂CO₃ 液面上方',
        hint: '把玻璃导管拖到反应管口（或选中导管点“安装到反应管口”）；安装后导管口在液面上方，防止倒吸。若点“导管口浸入液面下”会看到倒吸警告，再点“导管口置于液面上方”恢复。',
        target: function (S) { var f = S.flags, et = O(S, 'esterTube'); if (f.stage < 4) return ESTER_ORDER[f.stage]; if (!et.data.rig || et.data.dip) return 'esterTube'; return null; },
        done: function (S) { var f = S.flags, et = O(S, 'esterTube'); return f.stage >= 4 && !!f.rigged && !!et.data.rig && !et.data.dip; }
      },
      {
        text: '⑨ 加热酯化反应，观察油状乙酸乙酯层与果香味',
        hint: '选中酒精灯点“移到反应管下方加热”（若未点燃会点燃）；反应管中液体沸腾、导管内出现蒸气，接收管饱和 Na₂CO₃ 液面上出现油状乙酸乙酯层，并闻到果香味。导管口必须在液面上方。',
        target: function (S) { var f = S.flags, et = O(S, 'esterTube'); if (f.stage < 4) return ESTER_ORDER[f.stage]; if (!et.data.rig || et.data.dip) return 'esterTube'; if (!f.esterified) return 'lamp'; return null; },
        done: function (S) { return !!S.flags.esterified; }
      },
      {
        text: '⑩ 熄灭酒精灯，整理台面',
        hint: '选中酯化反应管点“整理台面（熄灭酒精灯、归位）”，或选中酒精灯点“盖灭酒精灯”；整理后台面整洁，接收管中的油状乙酸乙酯层保留。',
        target: function (S) { var f = S.flags; if (!f.esterified) return 'lamp'; if (!f.tidied) return 'tEst'; return null; },
        done: function (S) { return !!S.flags.tidied; }
      },
      {
        text: '⑪ 写下现象、化学方程式与结论，记入实验记录本',
        hint: '核对乙醇燃烧、铜丝黑变红、乙酸酸性、酯化反应与饱和 Na₂CO₃ 的作用，点“记入记录本”。',
        target: function () { return null; },
        done: function (S) { return !!S.recorded; }
      }
    ],
    actions: function (S, obj) {
      var f = S.flags, uid = obj.uid, lp = O(S, 'lamp'), w = O(S, 'wire'), et = O(S, 'esterTube');
      if (uid === 'combDish') {
        if (!f.combObserved) return [{ id: 'observe', label: '扇闻并观察乙醇', primary: true, hint: '用手轻轻扇闻；观察乙醇色、态、气味' }];
        if (f.combOut) return [];
        if (!f.combLit) return [{ id: 'light', label: '点燃乙醇（淡蓝色火焰）', primary: true, hint: '少量乙醇燃烧，放热' }];
        var a = [];
        a.push({ id: 'cover', label: f.combMist ? '已罩烧杯收集水雾' : '罩干冷烧杯检验水雾', primary: !f.combMist, disabled: !!f.combMist, hint: '干冷烧杯罩在火焰上方，内壁出现水雾' });
        a.push({ id: 'putOut', label: '盖灭乙醇（用玻璃片）', primary: !!(f.combMist && f.combCO2), hint: !f.combMist ? '先罩干冷烧杯检验水雾' : (!f.combCO2 ? '再把澄清石灰水滴入烧杯检验 CO₂' : '盖灭后完成燃烧产物检验') });
        return a;
      }
      if (uid === 'b_caoh2') return [{ id: 'toBeaker', label: f.combCO2 ? '已检验 CO₂（石灰水变浑浊）' : '滴入干冷烧杯（检验 CO₂）', primary: !!(f.combMist && !f.combCO2), disabled: !!f.combCO2, hint: f.combCO2 ? '石灰水已变浑浊' : (!f.combMist ? '先罩干冷烧杯收集水雾' : '滴入后澄清石灰水变浑浊') }];
      if (uid === 'b_litmus') return [{ id: 'toT1', label: f.acidLitmus ? '已滴加石蕊（变红）' : '滴入①号乙酸试管', primary: !f.acidLitmus, disabled: !!f.acidLitmus, hint: f.acidLitmus ? '紫色石蕊变红' : '乙酸使紫色石蕊变红' }];
      if (uid === 'b_na2co3') return [{ id: 'toT1', label: f.acidGas ? '已加入（产生大量气泡）' : '加入①号乙酸试管（比较酸性）', primary: !!(f.acidLitmus && !f.acidGas), disabled: !!f.acidGas, hint: f.acidGas ? '产生大量气泡（CO₂）' : (!f.acidLitmus ? '先滴石蕊检验酸性' : '产生气泡说明乙酸酸性强于碳酸') }];
      if (uid === 'b_acetic') return [{ id: 'info', label: '①号管已盛有乙酸溶液', disabled: true, hint: '稀乙酸用于①号管酸性检验；酯化反应用冰醋酸' }];
      if (uid === 'b_ethanol') { var d1 = f.stage >= 1; return [{ id: 'addEster', label: d1 ? '已加入乙醇' : '加入酯化反应管（乙醇）', primary: !d1 && f.stage === 0, disabled: d1, hint: d1 ? '接着加碎瓷片' : (f.stage === 0 ? '也可把试剂瓶拖到反应管' : '当前应先加入「' + ESTER_NAMES[f.stage] + '」') }]; }
      if (uid === 'chips') { var d2 = f.stage >= 2; return [{ id: 'addEster', label: d2 ? '已加入碎瓷片（防暴沸）' : '加入酯化反应管（碎瓷片）', primary: !d2 && f.stage === 1, disabled: d2, hint: d2 ? '防暴沸' : '也可把碎瓷片拖到反应管；需在乙醇之后加入' }]; }
      if (uid === 'b_h2so4c') { var d3 = f.stage >= 3; return [{ id: 'addEster', label: d3 ? '已加入浓硫酸' : '缓慢加入浓硫酸并冷却', primary: !d3 && f.stage === 2, disabled: d3, hint: d3 ? '浓硫酸作催化剂和吸水剂' : '沿管壁缓慢加入，边加边振荡冷却；需在碎瓷片之后' }]; }
      if (uid === 'b_glacial') { var d4 = f.stage >= 4; return [{ id: 'addEster', label: d4 ? '已加入冰醋酸' : '加入酯化反应管（冰醋酸）', primary: !d4 && f.stage === 3, disabled: d4, hint: d4 ? '反应液配好（4/4）' : '需在浓硫酸冷却后加入' }]; }
      if (uid === 'lamp') {
        var ready = f.stage >= 4 && f.rigged && !et.data.dip && !f.esterified;
        if (!lp.data.lit) {
          if (f.esterified) return [];
          if (ready) return [{ id: 'heatEster', label: '点燃并移到反应管下方加热', primary: true, hint: '加热后观察油状乙酸乙酯层' }];
          return [{ id: 'lightLamp', label: '点燃酒精灯', primary: false, hint: '先完成乙醇燃烧检验并盖灭；铜丝灼烧时需点燃' }];
        }
        if (ready) return [{ id: 'heatEster', label: '移到反应管下方加热', primary: true, hint: '加热后观察油状乙酸乙酯层' }, { id: 'snuff', label: '盖灭酒精灯', hint: '用灯帽盖灭' }];
        return [{ id: 'snuff', label: '盖灭酒精灯', hint: '用灯帽盖灭' }];
      }
      if (uid === 'wire') {
        var wa = [];
        if (w.data.inFlame) return [{ id: 'takeWire', label: '移开铜丝（放在台面）', primary: true, hint: '表面为黑色 CuO；可再插入乙醇' }];
        if (w.data.inTube) return [{ id: 'takeWire', label: '夹出铜丝，放在台面', primary: true, hint: '表面已由黑色变回红色铜' }];
        wa.push({ id: 'heatWire', label: '在酒精灯外焰灼烧', primary: !w.data.oxidized, hint: lp.data.lit ? '灼烧至表面变黑（CuO）' : '先点燃酒精灯（可选中酒精灯点“点燃”）' });
        wa.push({ id: 'insertTube', label: '插入②号乙醇试管', primary: !!w.data.oxidized, disabled: !w.data.oxidized, hint: w.data.oxidized ? '铜丝由黑变红，有刺激性气味' : '先灼烧至变黑' });
        return wa;
      }
      if (uid === 'esterTube') {
        if (!et.data.rig) return [{ id: 'mount', label: f.stage >= 4 ? '安装到反应管口' : '安装到反应管口（先配好反应液）', primary: f.stage >= 4, hint: f.stage >= 4 ? '把导管安装到反应管口，导管口置于饱和 Na₂CO₃ 液面上方' : '先按顺序加完反应液' }];
        return [{ id: 'up', label: f.esterified ? '导管口保持液面上方' : '导管口置于液面上方', primary: !et.data.dip && !f.esterified, disabled: !!f.esterified, hint: '防止倒吸' }, { id: 'dip', label: '导管口浸入液面下（错误示范）', primary: false, disabled: !!f.esterified, hint: '加热会引起倒吸' }];
      }
      if (uid === 'tEst') {
        if (f.esterified && !f.tidied) return [{ id: 'tidy', label: '整理台面（熄灭酒精灯、归位）', primary: true, hint: '熄灭酒精灯，试剂瓶、铜丝、碎瓷片归位' }];
        return [];
      }
      return [];
    },
    act: function (S, obj, id) {
      var uid = obj.uid;
      if (uid === 'combDish') { if (id === 'observe') return observeEthanol(S); if (id === 'light') return lightEthanol(S); if (id === 'cover') return coverFlame(S); if (id === 'putOut') return putOutEthanol(S); }
      if (uid === 'b_caoh2' && id === 'toBeaker') return addLime(S);
      if (uid === 'b_litmus' && id === 'toT1') return dropLitmus(S);
      if (uid === 'b_na2co3' && id === 'toT1') return addCarbonate(S);
      if (id === 'addEster' && (uid === 'b_ethanol' || uid === 'chips' || uid === 'b_h2so4c' || uid === 'b_glacial')) return addEster(S, uid);
      if (uid === 'lamp') { if (id === 'lightLamp') return lightLamp(S); if (id === 'snuff') return snuffLamp(S); if (id === 'heatEster') return heatEster(S); }
      if (uid === 'wire') { if (id === 'heatWire') return heatWire(S); if (id === 'insertTube') return insertCopper(S); if (id === 'takeWire') return takeWire(S); }
      if (uid === 'esterTube') { if (id === 'mount') return mountDelivery(S); if (id === 'dip') return setTip(S, true); if (id === 'up') return setTip(S, false); }
      if (uid === 'tEst' && id === 'tidy') return tidyBench(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var f = S.flags, uid = src.uid, du = dst.uid, r = null;
      if (uid === 'esterTube' && src.data.rig) { src.x = O(S, 'tEst').x; src.z = O(S, 'tEst').z; return { handled: true, msg: '玻璃导管已安装在反应管口，不能整体移开；请用“导管口置于液面上方/浸入液面下”调整。', tone: 'warn' }; }
      if (uid === 'b_caoh2' && du === 'beaker') { r = addLime(S); r.handled = true; return r; }
      if (uid === 'b_litmus' && du === 'tAc') { r = dropLitmus(S); r.handled = true; return r; }
      if (uid === 'b_na2co3' && du === 'tAc') { r = addCarbonate(S); r.handled = true; return r; }
      if ((uid === 'b_ethanol' || uid === 'b_h2so4c' || uid === 'b_glacial' || uid === 'chips') && du === 'tEst') { r = addEster(S, uid); if (r.tone === 'warn' || r.tone === 'bad') K.home(src); r.handled = true; return r; }
      if (uid === 'esterTube' && du === 'tEst') { r = mountDelivery(S); r.handled = true; return r; }
      if (uid === 'lamp') {
        if (du === 'wire') { if (!O(S, 'lamp').data.lit) { K.home(src); return { handled: true, msg: '先点燃酒精灯，再把铜丝放在外焰上灼烧。', tone: 'warn' }; } r = heatWire(S); if (r.tone === 'warn' || r.tone === 'bad') K.home(src); r.handled = true; return r; }
        if (du === 'tEst') { r = heatEster(S); if (r.tone === 'warn' || r.tone === 'bad') K.home(src); r.handled = true; return r; }
      }
      if (uid === 'wire') {
        if (du === 'lamp') { r = heatWire(S); if (r.tone === 'warn' || r.tone === 'bad') K.home(src); r.handled = true; return r; }
        if (du === 'tOx') { r = insertCopper(S); if (r.tone === 'warn' || r.tone === 'bad') K.home(src); r.handled = true; return r; }
        if (du === 'tAc' || du === 'tEst' || du === 'recv' || du === 'beaker' || du === 'combDish' || du === 'chips') { K.home(src); return { handled: true, msg: '铜丝应先在酒精灯外焰灼烧变黑，再插入②号乙醇试管；不要放进其他容器。', tone: 'warn' }; }
      }
      if (uid === 'b_caoh2') { K.home(src); return { handled: true, msg: '澄清石灰水用来检验乙醇燃烧生成的 CO₂：应滴入罩过火焰的干冷烧杯。', tone: 'warn' }; }
      if (uid === 'b_litmus') { K.home(src); return { handled: true, msg: '紫色石蕊试液应滴入①号乙酸溶液试管，检验乙酸的酸性。', tone: 'warn' }; }
      if (uid === 'b_na2co3') { K.home(src); return { handled: true, msg: '饱和 Na₂CO₃ 溶液应加入①号乙酸试管比较酸性；接收管中已预先盛有饱和 Na₂CO₃ 溶液。', tone: 'warn' }; }
      if (uid === 'b_acetic') { K.home(src); return { handled: true, msg: du === 'tEst' ? '酯化反应用到冰醋酸（≥99%），不是 0.1 mol·L⁻¹ 乙酸溶液；请用冰醋酸瓶。' : '①号试管中已盛有 0.1 mol·L⁻¹ 乙酸溶液，无需再倒。', tone: 'warn' }; }
      if (uid === 'b_ethanol' || uid === 'b_h2so4c' || uid === 'b_glacial' || uid === 'chips') { K.home(src); return { handled: true, msg: uid === 'chips' ? '碎瓷片应加入酯化反应管中防暴沸；按 乙醇 → 碎瓷片 → 浓硫酸 → 冰醋酸 顺序加料。' : '酯化加料需按 乙醇 → 碎瓷片 → 缓加浓硫酸并冷却 → 冰醋酸 的顺序加入铁架台上的酯化反应管。', tone: 'warn' }; }
      if (du === 'beaker') { K.home(src); return { handled: true, msg: '该烧杯用于收集乙醇燃烧的水雾并滴入澄清石灰水检验 CO₂，不要倒入其他试剂。', tone: 'warn' }; }
      return null;
    },
    blankDrop: function (S, src) {
      if (!src) return null;
      if (src.uid === 'wire') {
        var r = clearWire(S, false);
        if (!r.wasFlame && !r.wasTube) return null;
        return { handled: true, msg: r.wasTube ? '把铜丝从②号乙醇试管中夹出，放在台面上：表面已由黑色变回红色铜。' : '把铜丝从酒精灯外焰移开，放在台面上：表面仍为黑色氧化铜（CuO）。', tone: '' };
      }
      if (src.uid === 'esterTube' && src.data.rig) { src.x = O(S, 'tEst').x; src.z = O(S, 'tEst').z; return { handled: true, msg: '玻璃导管已安装在反应管口，不能整体移开；请用“导管口置于液面上方/浸入液面下”调整。', tone: 'warn' }; }
      if (src.uid === 'lamp' && src.data.lit) { K.home(src); return { handled: true, msg: '酒精灯正在燃烧，不要随意移到空白处；如需加热，请把它拖到反应管或铜丝处，或点“移到反应管下方加热”。', tone: 'warn' }; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, d = obj.data;
      if (obj.uid === 'combDish') {
        if (f.combOut) return '燃烧完毕（已盖灭）：产物为 H₂O 和 CO₂';
        if (d.lit) return '燃烧中：淡蓝色火焰，放出热量';
        if (f.combObserved) return '乙醇：无色液体，有特殊香味（已扇闻）';
        return '少量乙醇（待观察/点燃）';
      }
      if (obj.uid === 'beaker') {
        if (f.combCO2) return '内壁水雾 + 澄清石灰水变浑浊（CO₂）';
        if (f.combMist) return '内壁出现水雾（生成 H₂O）';
        return '干冷烧杯（待罩火焰）';
      }
      if (obj.uid === 'lamp') {
        if (d.lit && f.esterified && Math.abs(obj.x - O(S, 'tEst').x) < 0.04) return '加热酯化反应：外焰加热反应管';
        return d.lit ? '已点燃（外焰加热）' : '未点燃';
      }
      if (obj.uid === 'wire') {
        if (d.inFlame) return '外焰灼烧中：表面变黑（CuO）';
        if (d.inTube) return '插入乙醇：由黑变红，有刺激性气味';
        if (d.oxidized) return '表面黑色 CuO（可插入乙醇）';
        if ((f.cuCycles || 0) >= 2) return '已循环 2 次：红色铜丝（催化剂）';
        if ((f.cuCycles || 0) === 1) return '已循环 1 次：红色铜丝';
        return '红色铜丝（待灼烧）';
      }
      if (obj.uid === 'tAc') {
        if (f.acidGas) return '产生大量气泡（CO₂），酸性：乙酸 > 碳酸';
        if (f.acidLitmus) return '紫色石蕊变红（显酸性）';
        return '乙酸溶液（0.1 mol·L⁻¹）';
      }
      if (obj.uid === 'tOx') {
        if ((f.cuCycles || 0) >= 2) return '乙醇催化氧化产物（乙醛，有刺激性气味）';
        if ((f.cuCycles || 0) === 1) return '已发生 1 次催化氧化（乙醛）';
        return '乙醇（供铜丝催化氧化）';
      }
      if (obj.uid === 'tEst') {
        if (f.tidied) return '反应结束（已停止加热，产物已收集）';
        if (f.esterified) return '加热中：液体沸腾，导管内有蒸气';
        if (f.stage >= 4) return '反应液配好（4/4）';
        if (f.stage > 0) return '已加料 ' + f.stage + '/4';
        return '空反应管（铁架台夹持）';
      }
      if (obj.uid === 'recv') return f.esterified ? '饱和 Na₂CO₃ 液面上出现油状乙酸乙酯层（果香味）' : '饱和 Na₂CO₃ 溶液（液面上方接收）';
      if (obj.uid === 'esterTube') {
        if (!d.rig) return '已备好（带橡胶塞）';
        if (d.dip) return '已安装：导管口浸入液面下（会倒吸！）';
        return '已安装：导管口在液面上方';
      }
      if (obj.uid === 'chips') return f.stage >= 2 ? '已加入碎瓷片（防暴沸）' : '碎瓷片（防暴沸）';
      if (obj.uid === 'b_ethanol') return f.stage >= 1 ? '已取用 · 乙醇（95%）' : '乙醇（95%）';
      if (obj.uid === 'b_glacial') return f.stage >= 4 ? '已取用 · 冰醋酸' : '冰醋酸（≥99%）';
      if (obj.uid === 'b_h2so4c') return f.stage >= 3 ? '已取用 · 浓硫酸（98%）' : '浓硫酸（98%）';
      if (obj.uid === 'b_na2co3') return f.acidGas ? '已取用 · 饱和 Na₂CO₃' : '饱和 Na₂CO₃ 溶液';
      if (obj.uid === 'b_litmus') return f.acidLitmus ? '已取用 · 紫色石蕊' : '紫色石蕊试液';
      if (obj.uid === 'b_caoh2') return f.combCO2 ? '已取用 · 澄清石灰水' : '澄清石灰水（检验 CO₂）';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, w = O(S, 'wire'), et = O(S, 'esterTube'), lp = O(S, 'lamp'), out = [];
      if (f.combLit) out.push({ uid: 'combDish', text: '乙醇燃烧：淡蓝色火焰，放出热量', tone: 'ok' });
      if (f.combMist) out.push({ uid: 'beaker', text: '干冷烧杯内壁出现水雾（生成 H₂O）', tone: 'ok' });
      if (f.combCO2) out.push({ uid: 'beaker', text: '澄清石灰水变浑浊（生成 CO₂）', tone: 'ok' });
      if (f.combOut) out.push({ uid: 'combDish', text: '乙醇燃烧产物检验完成：淡蓝色火焰，生成 H₂O 和 CO₂', tone: 'ok' });
      if (w.data.inFlame) out.push({ uid: 'wire', text: '铜丝表面变黑（生成 CuO）', tone: 'ok' });
      if (w.data.inTube) out.push({ uid: 'wire', text: '铜丝由黑变红，有刺激性气味（生成乙醛）', tone: 'ok' });
      if (!w.data.inTube && !w.data.inFlame && (f.cuCycles || 0) > 0) {
        if (f.cuCycles >= 2) out.push({ uid: 'tOx', text: '反复 2 次催化氧化：铜丝先变黑后变红，乙醇被氧化为乙醛', tone: 'ok' });
        else out.push({ uid: 'wire', text: '铜丝由黑变红（第 ' + f.cuCycles + ' 次循环完成）', tone: 'ok' });
      }
      if (f.acidLitmus) out.push({ uid: 'tAc', text: '紫色石蕊变红：乙酸显酸性', tone: 'ok' });
      if (f.acidGas) out.push({ uid: 'tAc', text: '加饱和 Na₂CO₃ 产生大量气泡（CO₂），乙酸酸性强于碳酸', tone: 'ok' });
      if (f.stage >= 4 && !f.esterified) out.push({ uid: 'tEst', text: '反应液配好：乙醇、碎瓷片、浓硫酸、冰醋酸（4/4）', tone: 'ok' });
      if (et.data.rig && et.data.dip && !f.esterified) out.push({ uid: 'esterTube', text: '导管口浸入液面下：加热会引起倒吸（危险）', tone: 'bad' });
      if (et.data.rig && !et.data.dip && !f.esterified) out.push({ uid: 'esterTube', text: '导管口位于饱和 Na₂CO₃ 液面上方（防倒吸）', tone: 'ok' });
      if (f.esterified && lp.data.lit && Math.abs(lp.x - O(S, 'tEst').x) < 0.04) out.push({ uid: 'tEst', text: '反应管中液体沸腾，导管内有蒸气', tone: 'ok' });
      if (f.esterified) out.push({ uid: 'recv', text: '饱和 Na₂CO₃ 液面上出现油状乙酸乙酯层，有果香味', tone: 'ok' });
      if (f.tidied) out.push({ uid: 'tEst', text: '实验整理完毕：已熄灭酒精灯，油状乙酸乙酯层保留', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, lp = O(S, 'lamp'), et = O(S, 'esterTube'), w = O(S, 'wire'), comb = O(S, 'combDish').data;
      var burn = f.combOut ? '淡蓝色火焰；干冷烧杯水雾；石灰水变浑浊 → H₂O、CO₂' : (f.combCO2 ? '石灰水已变浑浊，待盖灭' : (f.combMist ? '烧杯内壁出现水雾，待检验 CO₂' : (f.combLit ? '淡蓝色火焰，放出热量' : (f.combObserved ? '乙醇无色、有特殊香味，待点燃' : '待观察/点燃'))));
      var cu = w.data.inFlame ? '外焰灼烧中：表面变黑（CuO）' : (w.data.inTube ? '插入乙醇：由黑变红，有刺激性气味' : ((f.cuCycles || 0) >= 2 ? '已循环 ' + f.cuCycles + ' 次：黑→红，生成乙醛（刺激性气味）' : ((f.cuCycles || 0) === 1 ? '已循环 1 次：铜丝由黑变红，请再重复 1 次' : '待灼烧铜丝')));
      var acid = f.acidGas ? '石蕊变红；加饱和 Na₂CO₃ 产生大量气泡（CO₂），乙酸 > 碳酸' : (f.acidLitmus ? '石蕊变红（显酸性），待加 Na₂CO₃ 比较' : '待滴加石蕊与 Na₂CO₃');
      var tip = !et.data.rig ? '未安装' : (et.data.dip ? '已安装 · 导管口浸入液面下（倒吸风险）' : '已安装 · 导管口在液面上方（防倒吸）');
      var ester = f.esterified ? '饱和 Na₂CO₃ 液面上出现油状乙酸乙酯层，有果香味' : '预装饱和 Na₂CO₃ 溶液，待接收';
      var heat = f.tidied ? '已熄灭，台面已整理' : (lp.data.lit ? (f.esterified && Math.abs(lp.x - O(S, 'tEst').x) < 0.04 ? '加热酯化反应中：液体沸腾' : '已点燃（外焰）') : '未点燃');
      return [
        { label: '乙醇燃烧产物检验', value: burn },
        { label: '铜丝催化氧化（②号管）', value: cu },
        { label: '乙酸酸性（①号管）', value: acid },
        { label: '酯化加料进度', value: STAGE_NAMES[f.stage || 0] },
        { label: '玻璃导管位置', value: tip },
        { label: '酒精灯', value: heat },
        { label: '接收管（饱和 Na₂CO₃）', value: ester },
        { label: '铜丝与乙醇产物', value: (f.cuCycles || 0) > 0 ? '乙醛（CH₃CHO，有刺激性气味）' : '待催化氧化' },
        { label: '操作与安全要点', value: '扇闻；浓硫酸缓慢加入并冷却；碎瓷片防暴沸；导管口在液面上方防倒吸' }
      ];
    },
    result: function (S) {
      var f = S.flags, w = O(S, 'wire');
      if (!(f.combOut && f.combObserved && f.combMist && (f.cuCycles || 0) >= 2 && f.acidLitmus && f.acidGas && f.stage >= 4 && f.esterified && f.tidied && !w.data.inTube && !w.data.inFlame)) return null;
      return {
        ok: true,
        title: '乙醇、乙酸的主要性质 · 燃烧 / 催化氧化 / 酸性 / 酯化',
        lines: [
          '① 乙醇燃烧：乙醇是无色、有特殊香味、易挥发的液体；点燃产生淡蓝色火焰，放出热量；干冷烧杯罩在火焰上方，内壁出现水雾；滴入澄清石灰水变浑浊，证明生成 H₂O 和 CO₂。C₂H₅OH + 3O₂ →(点燃) 2CO₂ + 3H₂O。',
          '② 铜丝催化氧化：螺旋铜丝在外焰加热表面变黑（2Cu + O₂ =(△) 2CuO），立即插入乙醇后由黑变红并有刺激性气味（CuO + CH₃CH₂OH → Cu + CH₃CHO + H₂O），反复 2 次；总反应 2CH₃CH₂OH + O₂ →(Cu, Δ) 2CH₃CHO + 2H₂O；铜丝作催化剂，反应前后质量和化学性质不变。',
          '③ 乙酸酸性：乙酸使紫色石蕊变红，说明乙酸显酸性；加入饱和 Na₂CO₃ 溶液产生大量气泡：2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑；酸性 CH₃COOH > H₂CO₃。',
          '④ 酯化加料：向酯化反应管依次加入乙醇 → 碎瓷片 → 沿管壁缓慢加入浓硫酸并冷却 → 冰醋酸；碎瓷片防止液体暴沸，浓硫酸作催化剂和吸水剂。',
          '⑤ 导管与加热：导管口置于饱和 Na₂CO₃ 液面上方，防止倒吸；点燃酒精灯加热，反应管中液体沸腾，导管内出现蒸气。',
          '⑥ 酯化现象与方程式：饱和 Na₂CO₃ 液面上出现油状液体，有果香味；乙酸乙酯密度比水小、难溶于水。CH₃COOH + C₂H₅OH ⇌(浓硫酸, Δ) CH₃COOC₂H₅ + H₂O。',
          '⑦ 饱和 Na₂CO₃ 溶液的作用：中和挥发出的乙酸、溶解乙醇、降低乙酸乙酯的溶解度，便于酯层分层观察；不能用 NaOH 溶液代替（NaOH 会促进乙酸乙酯水解）。',
          '⑧ 操作要点与易错：闻气味用手扇闻，不能直接凑到管口；浓硫酸缓慢沿壁加入并冷却；导管口不能插入液面以下防倒吸；实验结束用灯帽盖灭酒精灯，不能嘴吹。'
        ],
        exp: '乙醇、乙酸的主要性质',
        sum: '乙醇、乙酸的主要性质：乙醇无色有特殊香味，点燃呈淡蓝色火焰，干冷烧杯内壁出现水雾，澄清石灰水变浑浊（C₂H₅OH+3O₂→2CO₂+3H₂O）；螺旋铜丝外焰灼烧变黑，立即插入乙醇由黑变红并有刺激性气味（2Cu+O₂≜2CuO，CuO+CH₃CH₂OH→Cu+CH₃CHO+H₂O，铜丝作催化剂），反复 2 次；乙酸使紫色石蕊变红，加饱和 Na₂CO₃ 产生大量气泡（2CH₃COOH+Na₂CO₃→2CH₃COONa+H₂O+CO₂↑），乙酸酸性强于碳酸；酯化反应管按 乙醇→碎瓷片→缓慢加浓硫酸并冷却→冰醋酸 加料，导管口在饱和 Na₂CO₃ 液面上方防倒吸，加热后液面上出现有果香味的油状乙酸乙酯层（CH₃COOH+C₂H₅OH⇌CH₃COOC₂H₅+H₂O）；饱和 Na₂CO₃ 中和乙酸、溶解乙醇、降低乙酸乙酯溶解度，不能用 NaOH 代替；浓硫酸作催化剂和吸水剂，碎瓷片防暴沸。'
      };
    },
    target: function (S) {
      var f = S.flags, l = O(S, 'lamp'), w = O(S, 'wire'), et = O(S, 'esterTube');
      if (!f.combObserved) return 'combDish';
      if (!f.combLit && !f.combOut) return 'combDish';
      if (f.combLit && !f.combMist) return 'combDish';
      if (f.combLit && !f.combCO2) return 'b_caoh2';
      if (f.combLit && !f.combOut) return 'combDish';
      if ((f.cuCycles || 0) < 2 || w.data.inFlame || w.data.inTube) {
        if (w.data.inFlame || w.data.inTube) return 'wire';
        if (!l.data.lit) return 'lamp';
        return w.data.oxidized ? 'tOx' : 'wire';
      }
      if (!f.acidLitmus) return 'b_litmus';
      if (!f.acidGas) return 'b_na2co3';
      if (f.stage < 4) return ESTER_ORDER[f.stage];
      if (!et.data.rig || et.data.dip) return 'esterTube';
      if (!f.esterified) return 'lamp';
      if (!f.tidied) return 'tEst';
      return null;
    }
  });
})();
