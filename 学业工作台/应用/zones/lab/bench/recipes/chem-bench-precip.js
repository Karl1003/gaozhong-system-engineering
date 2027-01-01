
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function O(S, uid) { return K.obj(S, uid); }
  var CLEAR = [214, 232, 238], AGCL = [245, 245, 240], AGBR = [240, 227, 153], AGI = [245, 199, 26], AG2S = [13, 13, 10];

  function sync(S) {
    var f = S.flags, t1 = O(S, 't1').data, t2 = O(S, 't2').data, t3 = O(S, 't3').data, t4 = O(S, 't4').data;
    if (!f.s1 && t1.solids.agcl >= 0.095 && t1.settled && t1.turbid === false) f.s1 = true;
    if (!f.s1v && t4.testResult === 'complete') f.s1v = true;
    if (!f.s5 && f.s4 && t2.solids.agcl >= 0.095 && t2.settled && t2.turbid === false && t3.solids.agcl >= 0.095 && t3.settled && t3.turbid === false) f.s5 = true;
  }

  function addNaCl(S, src, dst, drops) {
    var f = S.flags, d = dst.data, t0 = K.nowSec(), n = drops || 24;
    if (dst.uid === 't4') {
      if (!f.t4Filled) return msg('T4 为空：先静置 T1，用清液滴瓶取上层清液并转入 T4，再滴 NaCl 检验。', 'warn');
      if (f.t4Tested) return msg('T4 已经滴过 1 滴 NaCl 检验完成，观察是否浑浊即可。', '');
      f.t4Tested = true; K.home(src); K.fx(S, 1.8);
      var t1d = O(S, 't1').data;
      var complete = !!(t1d.solids.agcl >= 0.095 && t1d.settled && f.t4Filled);
      if (complete) {
        f.s1v = true;
        d.testResult = 'complete'; d.turbid = false; d.precip = null;
        delete d.precipAt; delete d.precipDur; delete d.precipFrom; delete d.precipColorAt; delete d.precipColorDur;
        K.tint(d, 'liquid', CLEAR, 0.5);
        return msg('T4 上层清液滴入 1 滴 NaCl：无浑浊，说明 T1 中 Ag⁺ 已沉淀完全。', 'ok');
      }
      d.precipFrom = AGCL.slice(); d.precip = AGCL.slice(); delete d.precipColorAt; delete d.precipColorDur; K.grow(d, 'precip', 1.2);
      d.turbid = true; d.turbidColor = AGCL.slice(); d.turbidFrom = AGCL.slice(); delete d.turbidColorAt; d.turbidAt = t0; d.turbidDur = 0.8; d.precipAt = t0;
      d.testResult = 'incomplete'; K.fx(S, 1.8);
      return msg('T4 上层清液滴入 NaCl 后出现白色浑浊：Ag⁺ 未沉淀完全（NaCl 不足或取液不当），不能判为“沉淀完全”。', 'warn');
    }
    if (dst.uid === 't2' || dst.uid === 't3') {
      if (!f.s4) return msg('先完成 T1 的沉淀转化（NaCl→NaBr→KI→Na₂S），再另取 T2、T3 制 AgCl 平行样。', 'warn');
      if (d.solids.agcl >= 0.095) return msg(dst.label + '已经制得白色 AgCl 沉淀；点“静置 3.0 s”让沉淀沉降。', '');
      d.solids.agcl = 0.1; d.phase = 'agcl'; d.volumeMl = 2.2;
      K.lvl(d, 0.42, 0.8); K.tint(d, 'liquid', CLEAR, 0.5);
      d.precipFrom = AGCL.slice(); d.precip = AGCL.slice(); delete d.precipColorAt; delete d.precipColorDur; d.precipAt = t0 + 0.5; d.precipDur = 1.8;
      d.turbid = true; d.turbidColor = AGCL.slice(); d.turbidFrom = AGCL.slice(); delete d.turbidColorAt; d.turbidAt = t0 + 0.5; d.turbidDur = 0.8;
      d.settled = false; delete d.settleAt; d.swirlAt = t0 + 0.9; d.swirlDur = 1.2;
      src.data.dripAt = t0; src.data.dripCount = 24; src.data.dripDur = 2.4;
      K.home(src); K.fx(S, 2.8);
      return msg('向 ' + dst.label + ' 滴加 0.1 mol·L⁻¹ NaCl 24 滴（1.2 mL）：出现白色 AgCl 沉淀，振荡后浑浊；点试管“静置 3.0 s”沉降。', 'ok');
    }
    if (dst.uid !== 't1') return msg('NaCl 溶液滴入 T1 制 AgCl、滴入 T2/T3 制平行样，或滴入 T4 检验清液。', 'warn');
    if (f.s2 || f.s3 || f.s4) return msg('T1 已开始沉淀转化，不能再回头加 NaCl。', 'warn');
    if (d.solids.agcl >= 0.095 || f.s1) return msg('T1 已加入足量 NaCl，白色 AgCl 沉淀已生成；点 T1 的“静置 3.0 s”。', '');
    var prev = d.solids.agcl || 0;
    if (prev > 0 && prev < 0.095) {
      if (f.sampleTaken || f.t4Filled || f.t4Tested) {
        var t4r = O(S, 't4').data, dcr = O(S, 'd_clean').data;
        f.sampleTaken = false; f.t4Filled = false; f.t4Tested = false;
        t4r.level = 0; t4r.volumeMl = 0; t4r.liquidColor = CLEAR.slice(); t4r.precip = null; t4r.turbid = false; t4r.testResult = 'unknown'; t4r.settled = false;
        if (t4r.precipFrom) delete t4r.precipFrom;
        if (t4r.precipAt != null) { delete t4r.precipAt; delete t4r.precipDur; }
        dcr.empty = true; dcr.hasSample = false; dcr.level = 0;
      }
      d.solids.agcl = 0.1; d.volumeMl = Math.round((d.volumeMl + 1.2) * 10) / 10; K.lvl(d, Math.min(0.58, (d.level || 0.36) + 0.1), 0.8);
      K.tween(d, 'turbid', true, 0.8); d.turbidColor = AGCL.slice(); d.turbidFrom = AGCL.slice(); delete d.turbidColorAt; d.turbidAt = t0; d.turbidDur = 0.8;
      d.settled = false; delete d.settleAt; d.swirlAt = t0; d.swirlDur = 1.2;
      src.data.dripAt = t0; src.data.dripCount = 24; src.data.dripDur = 2.4; K.home(src); K.fx(S, 2.8);
      return msg('补加 NaCl 24 滴（1.2 mL）至 Cl⁻ 过量：Ag⁺ 继续沉淀，AgCl 沉淀趋于完全；此前 T4 的不完全检验作废，点 T1“静置 3.0 s”后重新取上层清液检验。', 'ok');
    }
    var partial = n < 20;
    d.solids.agcl = partial ? 0.05 : 0.1; d.phase = 'agcl'; d.volumeMl = partial ? 1.5 : 2.2;
    K.lvl(d, partial ? 0.36 : 0.42, 0.8); K.tint(d, 'liquid', CLEAR, 0.5);
    d.precipFrom = AGCL.slice(); d.precip = AGCL.slice(); delete d.precipColorAt; delete d.precipColorDur; d.precipAt = t0 + 0.5; d.precipDur = 1.8;
    d.turbid = true; d.turbidColor = AGCL.slice(); d.turbidFrom = AGCL.slice(); delete d.turbidColorAt; d.turbidAt = t0 + 0.5; d.turbidDur = 0.8;
    d.settled = false; delete d.settleAt; d.swirlAt = t0 + 0.9; d.swirlDur = 1.2; d.testResult = 'unknown';
    delete d.dissolveAt; delete d.dissolveDur;
    src.data.dripAt = t0; src.data.dripCount = n; src.data.dripDur = partial ? 1.0 : 2.4;
    K.home(src); K.fx(S, 2.8);
    if (partial) return msg('只滴了 10 滴 NaCl（0.5 mL，0.05 mmol）：Cl⁻ 不足，Ag⁺ 仅沉淀一半；可再滴加 NaCl 补足至过量。', 'warn');
    return msg('向 T1 滴加 0.1 mol·L⁻¹ NaCl 24 滴（1.2 mL）：出现白色 AgCl 沉淀（Ag⁺ + Cl⁻ = AgCl↓），振荡后浑浊；点 T1“静置 3.0 s”让沉淀沉降。', 'ok');
  }

  function convert(S, src, dst, kind) {
    var f = S.flags, d = dst.data, t0 = K.nowSec();
    var conf = {
      nabr: { src: 'b_nabr', phase: 'agbr', fromKey: 'agcl', toKey: 'agbr', old: AGCL, next: AGBR, drops: 24, dur: 2.4, lvl: 0.50, vol: 3.4, name: 'NaBr', solid: '淡黄色 AgBr', eq: 'AgCl + Br⁻ ⇌ AgBr + Cl⁻' },
      ki: { src: 'b_ki', phase: 'agi', fromKey: 'agbr', toKey: 'agi', old: AGBR, next: AGI, drops: 24, dur: 2.4, lvl: 0.58, vol: 4.6, name: 'KI', solid: '黄色 AgI', eq: 'AgBr + I⁻ ⇌ AgI + Br⁻' },
      na2s: { src: 'b_na2s', phase: 'ag2s', fromKey: 'agi', toKey: 'ag2s', old: AGI, next: AG2S, drops: 20, dur: 2.0, lvl: 0.66, vol: 5.6, name: 'Na₂S', solid: '黑色 Ag₂S', eq: '2AgI + S²⁻ ⇌ Ag₂S + 2I⁻' }
    }[kind];
    if (dst.uid !== 't1') return msg(conf.name + ' 溶液只滴入 T1 主转化管，观察沉淀颜色逐级变化。', 'warn');
    if (kind === 'nabr') {
      if (f.s4 || f.s3) return msg('T1 已转化为更深色的沉淀，不再加 NaBr。', 'warn');
      if (f.s2) return msg('T1 已转化为淡黄色 AgBr 沉淀；接着滴加 KI 溶液。', 'warn');
      if (!f.s1v) return msg('先向 T1 加 NaCl 至 AgCl 沉淀完全，静置取上层清液并用 NaCl 检验（无浑浊），再滴加 NaBr。', 'warn');
      if (d.solids.agcl < 0.095) return msg('T1 的 AgCl 尚未沉淀完全：先补加 NaCl 至沉淀完全并检验。', 'warn');
    } else if (kind === 'ki') {
      if (f.s4) return msg('T1 已转化为黑色 Ag₂S 沉淀。', 'warn');
      if (f.s3) return msg('T1 已转化为黄色 AgI 沉淀；接着滴加 Na₂S 溶液。', 'warn');
      if (!f.s2) return msg('先向 T1 滴加 NaBr 至白色 AgCl 转化为淡黄色 AgBr，再滴加 KI。', 'warn');
    } else {
      if (f.s4) return msg('T1 已转化为黑色 Ag₂S 沉淀。', 'warn');
      if (!f.s3) return msg('先向 T1 滴加 KI 至淡黄色 AgBr 转化为黄色 AgI，再滴加 Na₂S。', 'warn');
    }
    if (d.volumeMl >= 8) return msg('T1 液面已接近管口（>8 mL），停止滴加，以免溢出。', 'warn');
    var oldAmt = d.solids[conf.fromKey] || 0;
    d.solids[conf.fromKey] = 0; d.solids[conf.toKey] = kind === 'na2s' ? 0.05 : 0.1;
    d.phase = conf.phase; d.volumeMl = conf.vol;
    K.lvl(d, conf.lvl, 0.8);
    d.precipFrom = conf.old.slice(); d.precip = conf.next.slice(); d.precipColorAt = t0; d.precipColorDur = conf.dur;
    d.turbid = true; d.turbidFrom = conf.old.slice(); d.turbidColor = conf.next.slice(); d.turbidColorAt = t0; d.turbidColorDur = conf.dur; d.turbidAt = t0; d.turbidDur = 0.8;
    d.settled = false; delete d.settleAt; d.swirlAt = t0 + 0.8; d.swirlDur = 1.2; d.testResult = 'unknown';
    src.data.dripAt = t0; src.data.dripCount = conf.drops; src.data.dripDur = conf.dur;
    if (kind === 'nabr') f.s2 = true;
    if (kind === 'ki') f.s3 = true;
    if (kind === 'na2s') f.s4 = true;
    K.home(src); K.fx(S, conf.dur + 0.8);
    return msg('向 T1 滴加 ' + conf.name + ' 溶液 ' + conf.drops + ' 滴：' + conf.solid + '沉淀逐渐生成，颜色在 ' + conf.dur.toFixed(1) + ' s 内由' + (kind === 'nabr' ? '白色' : (kind === 'ki' ? '淡黄色' : '黄色')) + '转变为' + (kind === 'nabr' ? '淡黄色' : (kind === 'ki' ? '黄色' : '黑色')) + '。' + conf.eq + '（' + conf.name + ' 过量）。', 'ok');
  }

  function addHNO3(S, src, dst) {
    var f = S.flags, d = dst.data, t0 = K.nowSec();
    if (dst.uid !== 't2') return msg('稀硝酸滴入 T2 平行样（白色 AgCl 沉淀），观察是否溶解；不要滴入其他试管。', 'warn');
    if (!f.s5) return msg('先完成 T1 的转化，并在 T2、T3 各制好白色 AgCl 平行样、静置 3.0 s 后再加试剂。', 'warn');
    if (f.hno3Added) return msg('T2 已加入稀硝酸：白色 AgCl 沉淀不溶解，无气泡。', '');
    if (d.solids.agcl < 0.095) return msg('T2 还没有 AgCl 沉淀：先向 T2 滴加 NaCl 至沉淀完全。', 'warn');
    if (d.turbid || !d.settled) return msg('先点 T2“静置 3.0 s”使 AgCl 沉淀沉降，再加稀硝酸观察是否溶解。', 'warn');
    f.hno3Added = true; f.s6 = true; d.pH = 1.1; d.volumeMl = 2.4;
    K.lvl(d, 0.45, 0.5); K.tween(d, 'liquid', CLEAR, 0.4); d.swirlAt = t0; d.swirlDur = 1.1;
    src.data.dripAt = t0; src.data.dripCount = 4; src.data.dripDur = 0.4;
    K.home(src); K.fx(S, 1.6);
    return msg('向 T2 滴加 1.0 mol·L⁻¹ 稀硝酸 4 滴（0.2 mL）：白色 AgCl 沉淀不溶解，也无气泡；AgCl 不溶于稀硝酸（AgCl 的溶解度不随酸度明显增大）。', 'ok');
  }

  function addNH3(S, src, dst) {
    var f = S.flags, d = dst.data, t0 = K.nowSec();
    if (dst.uid !== 't3') return msg('氨水滴入 T3 平行样（白色 AgCl 沉淀），观察是否溶解；稀硝酸对照在 T2。', 'warn');
    if (!f.s5) return msg('先完成 T1 的转化，并在 T2、T3 各制好白色 AgCl 平行样、静置 3.0 s 后再加试剂。', 'warn');
    if (f.nh3Added) return msg('T3 已滴加氨水：白色 AgCl 沉淀已溶解，得到无色澄清的 [Ag(NH₃)₂]⁺ 溶液。', '');
    if (d.solids.agcl < 0.095) return msg('T3 还没有 AgCl 沉淀：先向 T3 滴加 NaCl 至沉淀完全。', 'warn');
    if (d.turbid || !d.settled) return msg('先点 T3“静置 3.0 s”使 AgCl 沉淀沉降，再滴氨水。', 'warn');
    f.nh3Added = true; f.s7 = true; d.volumeMl = 3.2;
    d.solids.agcl = 0.002; d.dissolvedAgCl = 0.098; d.phase = 'dissolved';
    K.lvl(d, 0.50, 0.8); K.tint(d, 'liquid', CLEAR, 0.4);
    d.dissolveAt = t0 + 0.4; d.dissolveDur = 2.5; d.swirlAt = t0 + 0.4; d.swirlDur = 1.4;
    src.data.dripAt = t0; src.data.dripCount = 20; src.data.dripDur = 2.0;
    K.home(src); K.fx(S, 3.4);
    return msg('向 T3 滴加 2.0 mol·L⁻¹ 氨水 20 滴（1.0 mL）并振荡：白色 AgCl 沉淀逐渐溶解，得到无色澄清溶液，生成 [Ag(NH₃)₂]⁺：AgCl + 2NH₃·H₂O = [Ag(NH₃)₂]⁺ + Cl⁻ + 2H₂O。', 'ok');
  }

  function settleTube(S, tube) {
    var f = S.flags, d = tube.data, t0 = K.nowSec();
    if (tube.uid === 't1' && (f.s2 || f.s3 || f.s4)) return msg('T1 已开始转化，不能按 AgCl 沉淀取样；请另取 T2、T3 制 AgCl 平行样。', 'warn');
    if ((tube.uid === 't2' || tube.uid === 't3') && !f.s4) return msg('先完成 T1 的沉淀转化，再在 T2、T3 制 AgCl 平行样并静置。', 'warn');
    if (!d.precip || !d.turbid) return msg('该试管没有正在沉降的浑浊沉淀。', 'warn');
    if (d.settleAt != null) return msg('正在静置沉降，约 3.0 s 后上层清液澄清。', '');
    if (tube.uid === 't2' && f.hno3Added) return msg('T2 已加稀硝酸，无需再静置取样。', 'warn');
    if (tube.uid === 't3' && f.nh3Added) return msg('T3 已加氨水，沉淀已溶解，无需静置。', 'warn');
    d.settleAt = t0; d.settled = false; K.fx(S, 3.2);
    return msg('开始静置 3.0 s：' + (tube.uid === 't1' ? '白色 AgCl 沉淀下沉' : '白色 AgCl 沉淀下沉') + '，上层清液逐渐澄清；静置完成后' + (tube.uid === 't1' ? '用空滴瓶取上层清液。' : '再滴加试剂。'), 'ok');
  }

  function takeSample(S, src) {
    var f = S.flags, t1 = O(S, 't1').data, t0 = K.nowSec();
    if (f.sampleTaken) return msg('已在清液滴瓶中取好 0.5 mL 上层清液，把滴瓶拖到 T4 转入。', '');
    if (t1.turbid || !t1.settled || !t1.precip || !(t1.solids.agcl > 0)) return msg('T1 尚未静置分层：先向 T1 加 NaCl 至白色 AgCl 沉淀生成，点“静置 3.0 s”待上层清液澄清，才能取液（否则会带入沉淀造成假“不完全”）。', 'warn');
    if (f.s2) return msg('T1 已开始转化为 AgBr，应在加 NaBr 前取上层清液检验 AgCl 是否沉淀完全。', 'warn');
    f.sampleTaken = true; src.data.empty = false; src.data.level = 0.12; src.data.liquidColor = CLEAR.slice();
    src.data.hasSample = true; src.data.dripAt = t0; src.data.dripDur = 0.6;
    K.home(src); K.fx(S, 0.9);
    if (t1.solids.agcl >= 0.095) return msg('用空滴瓶吸取 T1 上层清液约 0.5 mL（滴管不能伸到管底吸起沉淀）；把该滴瓶拖到 T4 转入。', 'ok');
    return msg('用空滴瓶吸取 T1 上层清液约 0.5 mL（注意：NaCl 只加了 10 滴，Ag⁺ 可能未沉淀完全）；把清液滴瓶拖到 T4 转入，滴 1 滴 NaCl 检验是否出现白色浑浊。', 'warn');
  }

  function transferSample(S, src) {
    var f = S.flags, t4 = O(S, 't4').data, t0 = K.nowSec();
    if (!f.sampleTaken) return msg('清液滴瓶还是空的：先把它拖到 T1 吸取上层清液，再拖到 T4 转入。', 'warn');
    if (f.t4Filled) return msg('0.5 mL 上层清液已经转入 T4。', '');
    f.sampleTaken = false; f.t4Filled = true;
    src.data.empty = true; src.data.level = 0; src.data.hasSample = false;
    t4.level = 0.12; t4.liquidColor = CLEAR.slice(); t4.volumeMl = 0.5; t4.turbid = false; t4.precip = null; t4.testResult = 'unknown';
    t4.levelFrom = 0; t4.levelAt = t0; t4.levelDur = 0.5; t4.liquidFrom = CLEAR.slice(); t4.liquidAt = t0; t4.liquidDur = 0.5;
    K.home(src); K.fx(S, 0.8);
    return msg('把 0.5 mL 上层清液转入 T4：无色澄清。接着把 NaCl 滴瓶拖到 T4 滴 1 滴，检验沉淀是否完全。', 'ok');
  }

  function disposeT4(S) {
    var f = S.flags, t4 = O(S, 't4').data, t0 = K.nowSec();
    if (!(t4.volumeMl > 0)) return msg('T4 里没有废液可倒。', 'warn');
    t4.level = 0; t4.volumeMl = 0; t4.liquidColor = CLEAR.slice(); t4.precip = null; t4.turbid = false; t4.testResult = 'unknown';
    delete t4.precipFrom; delete t4.precipAt; delete t4.precipDur; delete t4.settleAt; t4.settled = false;
    f.sampleTaken = false; f.t4Filled = false; f.t4Tested = false;
    if (!O(S, 'waste').data.contents) O(S, 'waste').data.contents = [];
    if (O(S, 'waste').data.contents.indexOf('waste_silver') < 0) O(S, 'waste').data.contents.push('waste_silver');
    K.home(O(S, 'd_clean')); K.fx(S, 0.8);
    return msg('T4 中检验后的含银废液已倒入含银/硫废液杯；不能倒入水槽。', 'ok');
  }

  K.add({
    id: 'chem-bench-precip', station: 'bench', subject: 'chem', title: '沉淀的生成、溶解与转化',
    goal: '在四支试管中完成 AgCl 的生成、AgCl→AgBr→AgI→Ag₂S 的逐级转化、沉淀完全的检验，以及 AgCl 不溶于稀硝酸但溶于氨水的对照实验。',
    note: ['T1 主转化管：AgNO₃ → 加 NaCl 得白色 AgCl → 静置取上层清液检验沉淀完全 → 加 NaBr 淡黄色 AgBr → 加 KI 黄色 AgI → 加 Na₂S 黑色 Ag₂S。', 'T2、T3 平行样：在 T1 转化完成后各制白色 AgCl 沉淀并静置；T2 滴稀硝酸观察白色沉淀不溶解，T3 滴氨水观察白色沉淀溶解得到无色 [Ag(NH₃)₂]⁺ 溶液。', '沉淀完全检验：T1 点“静置 3.0 s”，用表面皿上的空滴瓶拖到 T1 取 0.5 mL 上层清液，再拖到 T4 转入，最后滴 1 滴 NaCl；无浑浊判完全，白色浑浊判不完全。', '操作：把滴瓶拖到试管上方松手，或选中试管/滴瓶点动作按钮；每步有顺序守卫，错误滴加会被拦截并提示。颜色转变约 2.4 s，静置澄清需 3.0 s。', '差异说明：离心机（可选）未建模，以静置 3.0 s 替代；胶头滴管由滴瓶自带滴管承担，清液取样用空滴瓶；稀硝酸按 1.0 mol·L⁻¹、氨水按 2.0 mol·L⁻¹ 建模，以试剂标签为准；Ksp 取 25 ℃ 常用值。', '目录卡 labNote 的顺序（先写氨水再写 NaBr）与目录卡步骤不一致，本台面按目录卡步骤与覆盖关系执行：T1 依次 NaCl→NaBr→KI→Na₂S，氨水用于 T3 平行样；待目录侧复核。'],
    safety: ['AgNO₃、Na₂S、氨水等试剂避免接触皮肤与眼睛；取用氨水时在通风良好处进行，不要凑近管口闻，戴护目镜。', '含 Ag⁺、AgBr/AgI/Ag₂S 的含银废液及含硫、含氨废液倒入指定的含银/硫废液杯，不能直接排入下水道；Na₂S 废液保持碱性，不得酸化。', '滴加试剂时管口不要对着人；试管在架上操作，静置时不要摇动，取上层清液时滴瓶滴管不能伸到管底。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '四孔试管架', x: -0.48, z: -0.04, fixed: true, data: { holes: 4 } });
      var tInit = function () { return { level: 0.30, liquidColor: CLEAR.slice(), precip: null, turbid: false, solids: { agcl: 0, agbr: 0, agi: 0, ag2s: 0 }, phase: null, volumeMl: 1.0, testResult: 'unknown', settled: false }; };
      K.mk(S, { uid: 't1', model: 'testTube', label: 'T1 主转化管', x: -0.615, z: -0.04, data: tInit() });
      K.mk(S, { uid: 't2', model: 'testTube', label: 'T2 稀硝酸对照管', x: -0.525, z: -0.04, data: tInit() });
      K.mk(S, { uid: 't3', model: 'testTube', label: 'T3 氨水对照管', x: -0.435, z: -0.04, data: tInit() });
      K.mk(S, { uid: 't4', model: 'testTube', label: 'T4 上层清液检验管', x: -0.345, z: -0.04, data: { level: 0, liquidColor: CLEAR.slice(), precip: null, turbid: false, volumeMl: 0, testResult: 'unknown', settled: false } });
      K.mk(S, { uid: 'b_agno3', model: 'dropperBottle', label: 'AgNO₃ 溶液（0.1 mol·L⁻¹）', x: -0.78, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'amber', level: 0.68, tagColor: [150, 104, 58] } });
      K.mk(S, { uid: 'b_nacl', model: 'dropperBottle', label: 'NaCl 溶液（0.1 mol·L⁻¹）', x: -0.63, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'clear', level: 0.68, tagColor: [80, 146, 120] } });
      K.mk(S, { uid: 'b_nabr', model: 'dropperBottle', label: 'NaBr 溶液（0.1 mol·L⁻¹）', x: -0.48, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'clear', level: 0.68, tagColor: [188, 142, 56] } });
      K.mk(S, { uid: 'b_ki', model: 'dropperBottle', label: 'KI 溶液（0.1 mol·L⁻¹）', x: -0.33, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'clear', level: 0.68, tagColor: [186, 150, 42] } });
      K.mk(S, { uid: 'b_na2s', model: 'dropperBottle', label: 'Na₂S 溶液（0.1 mol·L⁻¹）', x: -0.18, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'clear', level: 0.68, tagColor: [110, 124, 86] } });
      K.mk(S, { uid: 'b_hno3', model: 'dropperBottle', label: '稀硝酸（1.0 mol·L⁻¹）', x: -0.03, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'clear', level: 0.68, tagColor: [206, 82, 58] } });
      K.mk(S, { uid: 'b_nh3', model: 'dropperBottle', label: '氨水（2.0 mol·L⁻¹）', x: 0.12, z: -0.27, data: { liquidColor: CLEAR.slice(), glass: 'clear', level: 0.66, tagColor: [92, 124, 176] } });
      K.mk(S, { uid: 'dish', model: 'sampleDish', label: '表面皿（承托清液滴瓶）', x: 0.34, z: 0.14, fixed: true, data: { color: [236, 240, 238] } });
      K.mk(S, { uid: 'd_clean', model: 'dropperBottle', label: '清液取样滴瓶（空）', x: 0.34, z: 0.20, data: { empty: true, glass: 'clear' } });
      K.mk(S, { uid: 'waste', model: 'beaker', label: '含银/硫废液杯（250 mL）', x: 0.72, z: 0.10, fixed: true, data: { level: 0.22, liquidColor: [210, 226, 232], contents: ['waste_silver'], locked: true } });
      S.flags = { s1: false, s1v: false, s2: false, s3: false, s4: false, s5: false, s6: false, s7: false, recorded: false, guided: true, hno3Added: false, nh3Added: false, settled: false, sampleTaken: false, t4Filled: false, t4Tested: false, s5Notified: false };
    },
    steps: [
      { text: '向 T1 滴加 NaCl 至 AgCl 沉淀完全，点 T1 静置 3.0 s', hint: '把 NaCl 滴瓶拖到 T1（或选中滴瓶点“滴入 T1”）；白色沉淀生成后点 T1 的“静置 3.0 s”，待上层清液澄清。', target: function (S) { return S.flags.s1 ? null : 'b_nacl'; }, done: function (S) { return !!S.flags.s1; } },
      { text: '用空滴瓶取 T1 上层清液转入 T4，滴 1 滴 NaCl 检验沉淀是否完全', hint: '把表面皿上的空滴瓶拖到 T1 取清液，再拖到 T4 转入；最后把 NaCl 滴瓶拖到 T4 滴 1 滴，无浑浊判完全。', target: function (S) { var f = S.flags; if (!f.s1) return null; return f.t4Filled ? 'b_nacl' : 'd_clean'; }, done: function (S) { return !!S.flags.s1v; } },
      { text: '向 T1 滴加 NaBr 溶液，白色 AgCl 转化为淡黄色 AgBr', hint: '把 NaBr 滴瓶拖到 T1；沉淀颜色在约 2.4 s 内由白色渐变为淡黄色。', target: function (S) { return S.flags.s2 ? null : 'b_nabr'; }, done: function (S) { return !!S.flags.s2; } },
      { text: '向 T1 滴加 KI 溶液，淡黄色 AgBr 转化为黄色 AgI', hint: '把 KI 滴瓶拖到 T1；沉淀由淡黄色渐变为黄色。', target: function (S) { return S.flags.s3 ? null : 'b_ki'; }, done: function (S) { return !!S.flags.s3; } },
      { text: '向 T1 滴加 Na₂S 溶液，黄色 AgI 转化为黑色 Ag₂S', hint: '把 Na₂S 滴瓶拖到 T1；沉淀由黄色渐变为黑色。', target: function (S) { return S.flags.s4 ? null : 'b_na2s'; }, done: function (S) { return !!S.flags.s4; } },
      { text: '在 T2、T3 各制 AgCl 平行样：滴 NaCl 并静置 3.0 s', hint: '依次把 NaCl 滴瓶拖到 T2、T3，每次滴完点对应试管“静置 3.0 s”；两管都静置分层后进入下一步。', target: function (S) { var f = S.flags; if (f.s5) return null; return 'b_nacl'; }, done: function (S) { return !!S.flags.s5; } },
      { text: '向 T2 滴加稀硝酸，观察白色 AgCl 是否溶解', hint: '把稀硝酸滴瓶拖到 T2；白色沉淀不溶解、无气泡。', target: function (S) { return S.flags.s6 ? null : 'b_hno3'; }, done: function (S) { return !!S.flags.s6; } },
      { text: '向 T3 滴加氨水，观察白色 AgCl 是否溶解', hint: '把氨水滴瓶拖到 T3；白色沉淀逐渐溶解，得到无色澄清的 [Ag(NH₃)₂]⁺ 溶液。', target: function (S) { return S.flags.s7 ? null : 'b_nh3'; }, done: function (S) { return !!S.flags.s7; } },
      { text: '核对沉淀颜色序列、Ksp 顺序与溶解性，记入记录本', hint: '右栏核对四段颜色、T2/T3 现象与 Ksp；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, u = obj.uid;
      if (u === 'b_nacl') return [
        { id: 'to-t1', label: '滴入 T1（24 滴，1.2 mL）', primary: !f.s1, disabled: !!f.s1 || !!f.s2 },
        { id: 'to-t2', label: '滴入 T2（24 滴，制平行样）', primary: !!(f.s4 && !f.s5 && O(S, 't2').data.solids.agcl < 0.095), disabled: !f.s4 || O(S, 't2').data.solids.agcl >= 0.095 },
        { id: 'to-t3', label: '滴入 T3（24 滴，制平行样）', primary: !!(f.s4 && !f.s5 && O(S, 't2').data.solids.agcl >= 0.095 && O(S, 't3').data.solids.agcl < 0.095), disabled: !f.s4 || O(S, 't3').data.solids.agcl >= 0.095 },
        { id: 'to-t4', label: '滴入 T4（1 滴，检验清液）', primary: !!(f.t4Filled && !f.t4Tested), disabled: !f.t4Filled || !!f.t4Tested },
        { id: 'to-t1-half', label: '只滴 10 滴（半量，观察不完全）', hint: 'Cl⁻ 不足时 Ag⁺ 不能沉淀完全，用于对比不完全的检验现象', disabled: !!f.s1 || !!f.s2 || O(S, 't1').data.solids.agcl > 0 }
      ];
      if (u === 'b_nabr') return [{ id: 'to-t1', label: '滴入 T1（24 滴）', primary: !!(f.s1v && !f.s2), disabled: !f.s1v || !!f.s2 }];
      if (u === 'b_ki') return [{ id: 'to-t1', label: '滴入 T1（24 滴）', primary: !!(f.s2 && !f.s3), disabled: !f.s2 || !!f.s3 }];
      if (u === 'b_na2s') return [{ id: 'to-t1', label: '滴入 T1（20 滴）', primary: !!(f.s3 && !f.s4), disabled: !f.s3 || !!f.s4 }];
      if (u === 'b_hno3') return [{ id: 'to-t2', label: '滴入 T2（4 滴）', primary: !!(f.s5 && !f.hno3Added), disabled: !f.s5 || !!f.hno3Added }];
      if (u === 'b_nh3') return [{ id: 'to-t3', label: '滴入 T3（20 滴）', primary: !!(f.s5 && !f.nh3Added), disabled: !f.s5 || !!f.nh3Added }];
      if (u === 'd_clean') return f.sampleTaken ? [{ id: 'to-t4', label: '转入 T4（0.5 mL 清液）', primary: !f.t4Filled, disabled: !!f.t4Filled }] : [{ id: 'take', label: '吸取 T1 上层清液', primary: !!(f.s1 && !f.s2 && !f.sampleTaken), disabled: !f.s1 || !!f.s2 || !!f.sampleTaken }];
      if (u === 't1' || u === 't2' || u === 't3') {
        var dd = obj.data, ready = !!(dd.precip && dd.turbid);
        if (u === 't1' && f.s2) ready = false;
        if ((u === 't2' || u === 't3') && !f.s4) ready = false;
        return [{ id: 'settle', label: '静置 3.0 s（沉淀下沉）', primary: ready, disabled: !ready }];
      }
      if (u === 'waste') return [{ id: 'dispose', label: '把 T4 废液倒入废液杯', hint: '含银废液不能倒入水槽', disabled: !(O(S, 't4').data.volumeMl > 0) }];
      if (u === 'rack') return [{ id: 'tidy', label: '把所有试管放回试管架', hint: '把移出台面的试管摆回架上的孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, u = obj.uid;
      if (id === 'to-t1-half') return addNaCl(S, obj, O(S, 't1'), 10);
      if (id === 'to-t1') {
        if (u === 'b_nacl') return addNaCl(S, obj, O(S, 't1'), 24);
        if (u === 'b_nabr') return convert(S, obj, O(S, 't1'), 'nabr');
        if (u === 'b_ki') return convert(S, obj, O(S, 't1'), 'ki');
        if (u === 'b_na2s') return convert(S, obj, O(S, 't1'), 'na2s');
      }
      if (id === 'to-t2') return u === 'b_nacl' ? addNaCl(S, obj, O(S, 't2'), 24) : addHNO3(S, obj, O(S, 't2'));
      if (id === 'to-t3') return u === 'b_nacl' ? addNaCl(S, obj, O(S, 't3'), 24) : addNH3(S, obj, O(S, 't3'));
      if (id === 'to-t4') {
        if (u === 'd_clean') return transferSample(S, obj);
        if (u === 'b_nacl') return addNaCl(S, obj, O(S, 't4'), 1);
      }
      if (id === 'take' && u === 'd_clean') return takeSample(S, obj);
      if (id === 'settle' && (u === 't1' || u === 't2' || u === 't3')) return settleTube(S, obj);
      if (id === 'dispose' && u === 'waste') return disposeT4(S);
      if (id === 'tidy' && u === 'rack') { ['t1', 't2', 't3', 't4'].forEach(function (x) { K.home(O(S, x)); }); return msg('四支试管已放回试管架孔位。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.model === 'testTube' && dst.uid === 'rack') { K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架。', tone: '' }; }
      if (src.model === 'testTube' && dst.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；请把试剂分别滴入对应编号的试管。', tone: 'warn' };
      if (src.uid === 'd_clean') {
        var r0;
        if (dst.uid === 't1') r0 = takeSample(S, src);
        else if (dst.uid === 't4') r0 = transferSample(S, src);
        else { K.home(src); r0 = msg('清液滴瓶只用于从 T1 取上层清液并转入 T4；不要滴入其他容器。', 'warn'); }
        return { handled: true, msg: r0.msg, tone: r0.tone || '' };
      }
      if (src.model === 'dropperBottle' && dst.model === 'testTube') {
        var r = null;
        if (src.uid === 'b_nacl') r = addNaCl(S, src, dst, 24);
        else if (src.uid === 'b_nabr') r = convert(S, src, dst, 'nabr');
        else if (src.uid === 'b_ki') r = convert(S, src, dst, 'ki');
        else if (src.uid === 'b_na2s') r = convert(S, src, dst, 'na2s');
        else if (src.uid === 'b_hno3') r = addHNO3(S, src, dst);
        else if (src.uid === 'b_nh3') r = addNH3(S, src, dst);
        else if (src.uid === 'b_agno3') { K.home(src); r = msg('AgNO₃ 溶液是 T1–T3 的初始溶液，本实验不需再加；请选择 NaCl、NaBr、KI、Na₂S、稀硝酸或氨水滴瓶。', 'warn'); }
        if (r) { K.home(src); return { handled: true, msg: r.msg, tone: r.tone || '' }; }
      }
      if (src.model === 'dropperBottle') { K.home(src); return { handled: true, msg: '把滴瓶拖到对应的试管上方松手（如 NaCl→T1，NaBr→T1，稀硝酸→T2，氨水→T3）。', tone: 'warn' }; }
      return null;
    },
    tick: function (S, nowMs) {
      var now = (nowMs == null ? Date.now() : nowMs) / 1000, f = S.flags, newly = [];
      ['t1', 't2', 't3'].forEach(function (uid) {
        var d = O(S, uid).data;
        if (d.settleAt != null && d.turbid && now >= d.settleAt + 3.0) { d.turbid = false; d.settled = true; newly.push(uid); }
      });
      sync(S);
      if (newly.indexOf('t1') >= 0) {
        if (f.s1 && !f.s1v && !f.t4Tested) return { msg: 'T1 静置完成：上层清液澄清。用表面皿上的空滴瓶拖到 T1 取 0.5 mL 上层清液，再拖到 T4 转入，最后滴 1 滴 NaCl 检验。', tone: 'ok' };
        if (!f.s1 && O(S, 't1').data.solids.agcl > 0 && O(S, 't1').data.solids.agcl < 0.095) return { msg: 'T1 静置完成：上层清液澄清。但 NaCl 只加了 10 滴（Cl⁻ 不足），Ag⁺ 可能未沉淀完全——用空滴瓶取上层清液转入 T4，滴 1 滴 NaCl 检验：若出现白色浑浊判“未沉淀完全”；之后可补加 NaCl 重新检验。', tone: 'warn' };
      }
      if ((newly.indexOf('t2') >= 0 || newly.indexOf('t3') >= 0) && f.s5 && !f.s5Notified) { f.s5Notified = true; return { msg: 'T2、T3 平行样已静置分层：上层清液澄清。接着向 T2 滴稀硝酸、向 T3 滴氨水。', tone: 'ok' }; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, u = obj.uid, d = obj.data;
      if (u === 't1') return f.s4 ? '黑色 Ag₂S 沉淀' : f.s3 ? '黄色 AgI 沉淀' : f.s2 ? '淡黄色 AgBr 沉淀' : f.s1 ? (d.settled ? '白色 AgCl 沉淀 · 已静置' : '白色 AgCl 沉淀 · 待静置') : (d.solids && d.solids.agcl > 0) ? '白色 AgCl 沉淀（NaCl 不足）' : 'AgNO₃ 溶液（T1 主转化管）';
      if (u === 't2') return f.hno3Added ? '白色 AgCl 不溶于稀硝酸' : d.solids.agcl >= 0.095 ? (d.settled ? '白色 AgCl 沉淀 · 已静置' : '白色 AgCl 沉淀 · 待静置') : 'AgNO₃ 溶液（T2 平行样）';
      if (u === 't3') return f.nh3Added ? 'AgCl 溶解 · [Ag(NH₃)₂]⁺ 无色澄清' : d.solids.agcl >= 0.095 ? (d.settled ? '白色 AgCl 沉淀 · 已静置' : '白色 AgCl 沉淀 · 待静置') : 'AgNO₃ 溶液（T3 平行样）';
      if (u === 't4') return d.testResult === 'complete' ? '无浑浊 · 沉淀完全' : d.testResult === 'incomplete' ? '白色浑浊 · 未沉淀完全' : d.volumeMl > 0 ? '0.5 mL 上层清液（待检验）' : '空（上层清液检验管）';
      if (u === 'd_clean') return d.hasSample ? '已取 0.5 mL 上层清液' : '空滴瓶';
      if (u === 'waste') return '含银/硫废液杯';
      if (u === 'rack') return '4 支试管';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [], t1 = O(S, 't1').data, t2 = O(S, 't2').data, t3 = O(S, 't3').data, t4 = O(S, 't4').data;
      if (f.s4) out.push({ uid: 't1', text: '黑色 Ag₂S 沉淀' + (t1.settled ? ' · 上层清液澄清' : ' · 振荡后浑浊'), tone: 'ok' });
      else if (f.s3) out.push({ uid: 't1', text: '黄色 AgI 沉淀' + (t1.settled ? ' · 上层清液澄清' : ' · 振荡后浑浊'), tone: 'ok' });
      else if (f.s2) out.push({ uid: 't1', text: '淡黄色 AgBr 沉淀' + (t1.settled ? ' · 上层清液澄清' : ' · 振荡后浑浊'), tone: 'ok' });
      else if (f.s1) out.push({ uid: 't1', text: '白色 AgCl 沉淀' + (t1.settled ? ' · 上层清液澄清' : ''), tone: 'ok' });
      else if (t1.solids && t1.solids.agcl > 0) out.push({ uid: 't1', text: '白色 AgCl 沉淀（NaCl 不足，Ag⁺ 可能未沉淀完全）' + (t1.settled ? ' · 上层清液澄清' : ''), tone: 'warn' });
      if (f.hno3Added) out.push({ uid: 't2', text: '白色 AgCl 沉淀不溶解（稀硝酸），无气泡', tone: 'ok' });
      else if (t2.solids.agcl >= 0.095) out.push({ uid: 't2', text: '白色 AgCl 沉淀（T2 平行样）', tone: '' });
      if (f.nh3Added) out.push({ uid: 't3', text: '白色 AgCl 沉淀溶解，无色澄清 · [Ag(NH₃)₂]⁺', tone: 'ok' });
      else if (t3.solids.agcl >= 0.095) out.push({ uid: 't3', text: '白色 AgCl 沉淀（T3 平行样）', tone: '' });
      if (t4.testResult === 'complete') out.push({ uid: 't4', text: '无浑浊 · 沉淀完全', tone: 'ok' });
      if (t4.testResult === 'incomplete') out.push({ uid: 't4', text: '白色浑浊 · Ag⁺ 未沉淀完全', tone: 'warn' });
      if (f.s4 && f.s5 && f.s7) out.push({ uid: 'rack', text: '沉淀转化：AgCl→AgBr→AgI→Ag₂S，Ksp 依次减小', tone: '' });
      if (t4.volumeMl > 0) out.push({ uid: 'waste', text: '含银/硫废液分类收集，不能倒入水槽', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, t1 = O(S, 't1').data, t2 = O(S, 't2').data, t3 = O(S, 't3').data, t4 = O(S, 't4').data;
      var t1solid = f.s4 ? '黑色 Ag₂S 沉淀' : f.s3 ? '黄色 AgI 沉淀' : f.s2 ? '淡黄色 AgBr 沉淀' : f.s1 ? '白色 AgCl 沉淀' : (t1.solids && t1.solids.agcl > 0) ? '白色 AgCl 沉淀（NaCl 不足）' : '—（AgNO₃ 溶液）';
      return [
        { label: 'T1 主要固体', value: t1solid },
        { label: 'T1 体积', value: (Math.round((t1.volumeMl || 0) * 10) / 10).toFixed(1) + ' mL' },
        { label: 'T2 稀硝酸对照', value: f.hno3Added ? '白色沉淀不溶解；dissolvedAgCl=0；pH≈1.1' : t2.solids.agcl >= 0.095 ? '白色 AgCl 沉淀（' + (t2.settled ? '已静置' : '待静置') + '）' : 'AgNO₃ 溶液（待制 AgCl）' },
        { label: 'T3 氨水对照', value: f.nh3Added ? '白色沉淀溶解，无色澄清；[Ag(NH₃)₂]⁺（溶解 ≥95%）' : t3.solids.agcl >= 0.095 ? '白色 AgCl 沉淀（' + (t3.settled ? '已静置' : '待静置') + '）' : 'AgNO₃ 溶液（待制 AgCl）' },
        { label: 'T4 沉淀完全检验', value: t4.testResult === 'complete' ? '无浑浊 · 沉淀完全' : t4.testResult === 'incomplete' ? '白色浑浊 · 未沉淀完全' : t4.volumeMl > 0 ? '已取清液，待滴 NaCl 检验' : '空' },
        { label: 'Ksp（25 ℃）', value: 'AgCl 1.8×10⁻¹⁰；AgBr 5.4×10⁻¹³；AgI 8.3×10⁻¹⁷；Ag₂S 6.3×10⁻⁵⁰' },
        { label: '关键方程式', value: 'Ag⁺+Cl⁻=AgCl↓；AgCl+Br⁻⇌AgBr+Cl⁻；AgBr+I⁻⇌AgI+Br⁻；2AgI+S²⁻⇌Ag₂S+2I⁻；AgCl+2NH₃·H₂O⇌[Ag(NH₃)₂]⁺+Cl⁻+2H₂O' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.s1 && f.s1v && f.s2 && f.s3 && f.s4 && f.s5 && f.s6 && f.s7)) return null;
      return {
        ok: true,
        title: 'HX-LAB-16 沉淀的生成、溶解与转化 · 实验记录',
        lines: [
          '① 颜色序列：AgCl 白色 → AgBr 淡黄色 → AgI 黄色 → Ag₂S 黑色；对应离子方程式：Ag⁺+Cl⁻=AgCl↓；AgCl+Br⁻⇌AgBr+Cl⁻；AgBr+I⁻⇌AgI+Br⁻；2AgI+S²⁻⇌Ag₂S+2I⁻。',
          '② Ksp 顺序：AgCl 1.8×10⁻¹⁰ > AgBr 5.4×10⁻¹³ > AgI 8.3×10⁻¹⁷ > Ag₂S 6.3×10⁻⁵⁰；溶解度大→溶解度小易转化，沉淀转化的实质是沉淀溶解平衡的移动；Ksp 小不是绝对不可逆，方向由 Q/K 与浓度决定。',
          '③ AgCl 不溶于稀硝酸，但溶于过量氨水生成 [Ag(NH₃)₂]⁺：AgCl+2NH₃·H₂O=[Ag(NH₃)₂]⁺+Cl⁻+2H₂O；AgBr、AgI、Ag₂S 不被 2.0 mol·L⁻¹ 氨水明显溶解。',
          '④ 沉淀完全检验：静置 3.0 s，取上层清液 0.5 mL，滴 1 滴 0.1 mol·L⁻¹ NaCl；无浑浊判沉淀完全，白色浑浊判未沉淀完全；NaCl 不足或未静置取液会得到假“不完全/带沉淀”。',
          '⑤ 体积与废液：滴加体积会稀释离子；NaCl 需过量才能使 Ag⁺ 沉淀完全；含银、含硫、含氨废液按含银/硫废液分类收集，不能直接排入下水道。'
        ],
        exp: '沉淀的生成、溶解与转化',
        sum: 'AgCl 白色→AgBr 淡黄色→AgI 黄色→Ag₂S 黑色；AgCl 不溶于稀硝酸、溶于过量氨水生成 [Ag(NH₃)₂]⁺；Ksp：AgCl>AgBr>AgI>Ag₂S；沉淀完全需静置取上层清液加 NaCl 检验。'
      };
    }
  });
})();
