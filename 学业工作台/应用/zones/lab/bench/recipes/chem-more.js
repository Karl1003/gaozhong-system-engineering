
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }

  function levelBal(S) { var b = K.obj(S, 'bal').data; if (b.leveled) return msg('天平已经调平了。', ''); b.leveled = true; return msg('轻旋天平水平调节脚，水准泡居中，天平调平。', 'ok'); }
  function putPaper(S) {
    var f = S.flags, bal = K.obj(S, 'bal'), paper = K.obj(S, 'paper');
    if (f.mass) return msg('称量纸上已经有 5.85 g NaCl，下一步把它转入小烧杯。', 'warn');
    if (f.paperOn) return msg('称量纸已经放在托盘上了。', 'warn');
    if (!bal.data.leveled) return msg('先调平天平，再放称量纸。', 'warn');
    paper.x = bal.x; paper.z = bal.z; K.tween(paper.data, 'lift', 0.143, 0.7); paper.data.powder = false; f.paperOn = true; f.tared = false; f.mass = null; K.display(bal.data, '0.00', 0.6); K.fx(S, 1.0);
    return msg('称量纸已放在托盘中央。点天平“去皮（TARE）”。', 'ok');
  }
  function tareBal(S) {
    var f = S.flags, bal = K.obj(S, 'bal').data, paper = K.obj(S, 'paper').data;
    if (!bal.leveled) return msg('天平还没调平。', 'warn');
    if (!f.paperOn) return msg('托盘上还没有称量纸，药品不能直接放托盘。', 'warn');
    f.tared = true; K.display(bal, '0.00', 0.5); paper.powder = false; delete paper.powderAt; delete paper.powderDur; f.mass = null;
    return msg('已去皮（TARE），显示屏 0.00 g。现在用 NaCl 样品皿取样。', 'ok');
  }
  function takeNacl(S, dish) {
    var f = S.flags, bal = K.obj(S, 'bal').data, paper = K.obj(S, 'paper').data;
    if (!bal.leveled) return msg('先调平天平。', 'warn');
    if (!f.paperOn) return msg('先把称量纸放到天平托盘上。', 'warn');
    if (!f.tared) return msg('先按去皮键，再取样。', 'warn');
    if (f.mass) return msg('称量纸上已经是 5.85 g NaCl，可以直接转移。', 'warn');
    var tm = K.nowSec();
    K.tint(paper, 'powderColor', [238, 240, 240], 1.0);
    paper.powder = true; paper.powderAt = tm; paper.powderDur = 1.5;
    dish.data.taken = true; dish.data.takenAt = tm; dish.data.takenDur = 0.9;
    f.mass = 5.85; f.sample = dish.uid; K.display(bal, '5.85', 1.1); K.fx(S, 2.3);
    return msg('用药匙逐次取 NaCl 放到称量纸上，读数调到 5.85 g（n = cV = 0.100 mol，m = nM = 5.85 g）。', 'ok');
  }
  function resetBal(S) {
    var f = S.flags, bal = K.obj(S, 'bal'), paper = K.obj(S, 'paper');
    f.paperOn = false; f.tared = false; f.mass = null; bal.data.leveled = false; K.display(bal.data, '0.00', 0.5);
    paper.x = paper.homeX; paper.z = paper.homeZ; K.tween(paper.data, 'lift', 0, 0.6); paper.data.powder = false; delete paper.data.powderAt; delete paper.data.powderDur;
    var ds = K.obj(S, 'nacl'); if (ds) { delete ds.data.taken; delete ds.data.takenAt; delete ds.data.takenDur; } K.fx(S, 1.0);
    return msg('天平已复位：称量纸回到台面，重新调平、放纸、去皮。', '');
  }
  function dissolve(S) {
    var f = S.flags;
    if (!f.watered) return msg('先把称好的 NaCl 转入烧杯并加入约 30 mL 蒸馏水。', 'warn');
    if (f.dissolved) return msg('NaCl 已经全部溶解。', '');
    f.dissolved = true; var bk = K.obj(S, 'beaker'), rod = K.obj(S, 'rod');
    K.lvl(bk.data, 0.3, 0.9); K.tint(bk.data, 'liquid', [162, 208, 228], 1.2);
    if (rod) K.stirRod(S, rod, bk, 1.6); else { bk.data.swirlAt = K.nowSec(); bk.data.swirlDur = 1.5; K.fx(S, 1.9); }
    bk.data.powder = false; delete bk.data.powderAt; delete bk.data.powderDur; delete bk.data.powderColorFrom; delete bk.data.powderColorAt; delete bk.data.powderColorDur;
    return msg('用玻璃棒搅拌，NaCl 全部溶解，得到无色澄清溶液。溶解后应冷却至室温再转移。', 'ok');
  }
  function stirRod(S, rod) { var r = dissolve(S); if (r.tone !== 'warn') { rod.data.in = false; } return r; }
  function addWater(S) {
    var f = S.flags, bk = K.obj(S, 'beaker').data;
    if (!f.transferred) return msg('先把称好的 NaCl 转入烧杯。', 'warn');
    if (f.watered) return msg('烧杯里已经加过蒸馏水了。', 'warn');
    if (f.dissolved) return msg('已经溶解。', 'warn');
    f.watered = true; K.lvl(bk, 0.32, 1.1); K.tint(bk, 'liquid', [162, 208, 228], 1.1); var wb = K.obj(S, 'wash'); if (wb) { wb.data.flow = true; wb.data.flowAt = K.nowSec(); wb.data.flowDur = 1.5; } K.fx(S, 1.8);
    return msg('加入约 30 mL 蒸馏水（不超过烧杯容积的 1/2），用玻璃棒搅拌溶解。', 'ok');
  }
  function transferSolid(S) {
    var f = S.flags, paper = K.obj(S, 'paper'), bk = K.obj(S, 'beaker');
    if (!f.mass) return msg('先把 NaCl 在称量纸上称好（5.85 g）。', 'warn');
    if (f.transferred) return msg('称量纸上的 NaCl 已经转入烧杯。', 'warn');
    paper.data.powder = false; delete paper.data.powderAt; delete paper.data.powderDur; K.tween(paper.data, 'lift', 0, 0.6); f.paperOn = false; f.transferred = true;
    K.tint(bk.data, 'powderColor', [238, 242, 242], 0.6); bk.data.powder = true; bk.data.powderAt = K.nowSec(); bk.data.powderDur = 1.2; K.fx(S, 1.4);
    return msg('把称量纸上的 5.85 g NaCl 全部转入小烧杯，纸上不留残留。', 'ok');
  }
  function pourFlask(S) {
    var f = S.flags, bk = K.obj(S, 'beaker'), fl = K.obj(S, 'flask').data;
    if (!f.dissolved) return msg('先在烧杯中加水、用玻璃棒搅拌使 NaCl 完全溶解。', 'warn');
    if (f.rinsed) {
      if (f.washed) return msg('洗涤液已经转入容量瓶。', 'warn');
      f.washed = true; K.lvl(fl, 0.62, 1.0); K.lvl(bk.data, 0, 0.9);
      return msg('把第二次洗涤液沿玻璃棒转入容量瓶，重复 2–3 次，保证烧杯内壁和玻璃棒上的溶质全部进入容量瓶。', 'ok');
    }
    if (f.poured) return msg('溶液已转入容量瓶；把洗瓶拖到烧杯洗涤内壁与玻璃棒，再转入容量瓶。', 'warn');
    f.poured = true; K.lvl(fl, 0.42, 1.2); K.tint(fl, 'liquid', [162, 208, 228], 1.2); K.lvl(bk.data, 0.02, 1.1); K.fx(S, 2.0);
    return msg('沿玻璃棒引流：玻璃棒下端靠在刻度线以下内壁，烧杯紧靠玻璃棒，溶液全部转入 100 mL 容量瓶。', 'ok');
  }
  function washToFlask(S) {
    var f = S.flags, fl = K.obj(S, 'flask').data, bk = K.obj(S, 'beaker').data;
    var wb = K.obj(S, 'wash'); if (wb) { wb.data.flow = true; wb.data.flowAt = K.nowSec(); wb.data.flowDur = 1.5; }
    if (f.poured && !f.washed) {
      f.washed = true; K.lvl(fl, 0.62, 1.1); K.lvl(bk, 0, 1.0); K.fx(S, 2.0);
      return msg('用洗瓶冲洗烧杯内壁和玻璃棒，洗涤液并入容量瓶，重复 2–3 次。', 'ok');
    }
    if (f.washed && !f.nearLine) {
      f.nearLine = true; K.lvl(fl, 0.9, 1.4); K.fx(S, 1.8);
      return msg('直接加蒸馏水至刻度线以下 1–2 cm 处，改用胶头滴管滴加。', 'ok');
    }
    if (!f.poured) return msg('先把溶解液引流转入容量瓶，再洗涤。', 'warn');
    return msg('已经接近刻度线，改用胶头滴管逐滴滴加。', 'warn');
  }
  function washBeaker(S) {
    var f = S.flags, bk = K.obj(S, 'beaker').data;
    if (f.poured && !f.washed && !f.rinsed) {
      f.rinsed = true; K.lvl(bk, 0.18, 0.9); var wb = K.obj(S, 'wash'); if (wb) { wb.data.flow = true; wb.data.flowAt = K.nowSec(); wb.data.flowDur = 1.5; } K.fx(S, 1.6);
      return msg('用洗瓶冲洗烧杯内壁和玻璃棒（2–3 次），然后把烧杯拖到容量瓶把洗涤液转入。', 'ok');
    }
    if (f.transferred && !f.watered) return addWater(S);
    return msg('现在不需要冲洗烧杯。', 'warn');
  }
  function dropDropper(S) {
    var f = S.flags, fl = K.obj(S, 'flask').data;
    if (!f.nearLine) return msg('先加蒸馏水至刻度线以下 1–2 cm，再改用胶头滴管。', 'warn');
    if (f.exact) return msg('已经滴加至刻度线。', '');
    f.exact = true; K.lvl(fl, 1, 0.9); var dr = K.obj(S, 'dropper'); if (dr) { dr.data.dripAt = K.nowSec(); dr.data.dripDur = 0.9; } K.fx(S, 1.8);
    return msg('改用胶头滴管逐滴滴加蒸馏水，边滴边摇，直至凹液面最低处与刻度线相切（平视）。', 'ok');
  }
  function swirlFlask(S) {
    var f = S.flags, fl = K.obj(S, 'flask').data;
    if (!f.exact) return msg('先定容至刻度线，再盖塞摇匀。', 'warn');
    if (f.mixed) return msg('已经摇匀了。', '');
    f.mixed = true; fl.mixed = true; fl.mixedAt = K.nowSec(); fl.mixedDur = 1.4; fl.swirlAt = K.nowSec(); fl.swirlDur = 1.5; K.fx(S, 2.0);
    return msg('盖好瓶塞，一只手顶住瓶塞、另一只手托住瓶底，反复上下颠倒摇匀。', 'ok');
  }

  K.add({
    id: 'chem-instrument-volflask', station: 'instrument', subject: 'chem', title: '配制一定物质的量浓度的 NaCl 溶液（100 mL 1.00 mol/L）',
    goal: '用电子天平称取 5.85 g NaCl，在小烧杯中加水溶解，沿玻璃棒引流转入 100 mL 容量瓶，洗涤 2–3 次并转移，定容至刻度线后盖塞摇匀。',
    note: ['计算：n(NaCl) = cV = 1.00 mol/L × 0.100 L = 0.100 mol，m = nM = 0.100 × 58.5 = 5.85 g。', '容量瓶使用前先检查是否漏水；不能直接溶解固体，也不能加热或久存溶液。', '转移必须用玻璃棒引流；洗涤烧杯内壁和玻璃棒 2–3 次并把洗涤液一并转入。', '定容时先用洗瓶加水至刻度线下 1–2 cm，改用胶头滴管滴加至凹液面最低处与刻度线相切。'],
    safety: ['容量瓶瓶颈细、易碎，拿取时握瓶身不要只提瓶塞；配好的溶液倒入试剂瓶贴签保存。'],
    setup: function (S) {
      K.mk(S, { uid: 'bal', model: 'balance', label: '电子天平（0.01 g）', x: 0.46, z: -0.14, data: { leveled: false, display: '0.00' } });
      K.mk(S, { uid: 'paper', model: 'weighPaper', label: '称量纸', x: -0.24, z: 0.30, data: { lift: 0, powder: false, powderColor: [238, 240, 240] } });
      K.mk(S, { uid: 'nacl', model: 'sampleDish', label: 'NaCl 样品', x: -0.72, z: -0.16, data: { color: [236, 238, 240] } });
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '小烧杯（溶解）', x: -0.52, z: 0.15, data: { level: 0, liquidColor: [162, 208, 228] } });
      K.mk(S, { uid: 'rod', model: 'glassRod', label: '玻璃棒', x: -0.04, z: 0.30, data: {} });
      K.mk(S, { uid: 'flask', model: 'volumetricFlask', label: '容量瓶（100 mL）', x: 0.08, z: 0.02, data: { level: 0, liquidColor: [162, 208, 228], mixed: false } });
      K.mk(S, { uid: 'wash', model: 'washBottle', label: '蒸馏水洗瓶', x: 0.48, z: 0.19, data: {} });
      K.mk(S, { uid: 'dropper', model: 'dropperBottle', label: '胶头滴管（蒸馏水）', x: 0.73, z: 0.05, data: { color: [162, 208, 228] } });
      S.flags.paperOn = false; S.flags.tared = false; S.flags.mass = null; S.flags.transferred = false; S.flags.watered = false; S.flags.dissolved = false; S.flags.poured = false; S.flags.rinsed = false; S.flags.washed = false; S.flags.nearLine = false; S.flags.exact = false; S.flags.mixed = false;
    },
    steps: [
      { text: '调平电子天平', hint: '选中天平，点“调平（水准泡居中）”。', target: function (S) { return S.flags.paperOn ? null : 'bal'; }, done: function (S) { return !!K.obj(S, 'bal').data.leveled; } },
      { text: '把称量纸放到天平托盘上', hint: '把称量纸拖到天平上（或选中称量纸点“放到天平托盘”）。', target: function (S) { return S.flags.paperOn ? null : 'paper'; }, done: function (S) { return !!(S.flags.paperOn || S.flags.tared || S.flags.mass || S.flags.transferred); } },
      { text: '按去皮键（TARE）', hint: '选中天平点“去皮（TARE）”。', target: function (S) { return S.flags.paperOn && !S.flags.tared ? 'bal' : null; }, done: function (S) { return !!S.flags.tared; } },
      { text: '用 NaCl 样品取样，称到 5.85 g', hint: '把 NaCl 样品皿拖到天平上（或选中样品皿点“取样称量”）。', target: function (S) { return S.flags.tared && !S.flags.mass ? 'nacl' : null; }, done: function (S) { return S.flags.mass === 5.85; } },
      { text: '把称好的 NaCl 转入小烧杯', hint: '把称量纸拖到小烧杯上松手。', target: function (S) { return S.flags.mass && !S.flags.transferred ? 'paper' : null; }, done: function (S) { return !!S.flags.transferred; } },
      { text: '向小烧杯加入约 30 mL 蒸馏水', hint: '把蒸馏水洗瓶拖到小烧杯上。', target: function (S) { return S.flags.transferred && !S.flags.watered ? 'wash' : null; }, done: function (S) { return !!S.flags.watered; } },
      { text: '用玻璃棒搅拌使 NaCl 完全溶解', hint: '把玻璃棒拖到小烧杯里（或选中玻璃棒点“搅拌溶解”）。', target: function (S) { return S.flags.watered && !S.flags.dissolved ? 'rod' : null; }, done: function (S) { return !!S.flags.dissolved; } },
      { text: '把溶液沿玻璃棒引流到 100 mL 容量瓶', hint: '把烧杯拖到容量瓶上；玻璃棒靠在容量瓶刻度线以下内壁。', target: function (S) { return S.flags.dissolved && !S.flags.poured ? 'beaker' : null; }, done: function (S) { return !!S.flags.poured; } },
      { text: '洗涤烧杯内壁和玻璃棒 2–3 次，洗涤液转入容量瓶', hint: '把洗瓶拖到容量瓶（或拖到烧杯后再把烧杯拖到容量瓶）。', target: function (S) { return S.flags.poured && !S.flags.washed ? 'wash' : null; }, done: function (S) { return !!S.flags.washed; } },
      { text: '加蒸馏水至刻度线以下 1–2 cm', hint: '把蒸馏水洗瓶拖到容量瓶。', target: function (S) { return S.flags.washed && !S.flags.nearLine ? 'wash' : null; }, done: function (S) { return !!S.flags.nearLine; } },
      { text: '改用胶头滴管滴加至刻度线', hint: '把胶头滴管拖到容量瓶（或选中滴管点“滴加至刻度线”）。', target: function (S) { return S.flags.nearLine && !S.flags.exact ? 'dropper' : null; }, done: function (S) { return !!S.flags.exact; } },
      { text: '盖塞颠倒摇匀', hint: '选中容量瓶点“盖塞颠倒摇匀”。', target: function (S) { return S.flags.exact && !S.flags.mixed ? 'flask' : null; }, done: function (S) { return !!S.flags.mixed; } },
      { text: '核对结果并记入记录本', hint: '确认浓度计算结果后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, bal = K.obj(S, 'bal').data;
      if (obj.uid === 'bal') return [{ id: 'level', label: '调平（水准泡居中）', disabled: bal.leveled }, { id: 'tare', label: '去皮（TARE）', primary: f.paperOn && !f.tared, disabled: !f.paperOn || !bal.leveled || f.mass != null }, { id: 'zero', label: '天平归零复位' }];
      if (obj.uid === 'paper') return [{ id: 'put', label: '放到天平托盘', primary: !f.paperOn, disabled: f.paperOn }, { id: 'transfer', label: '转入小烧杯', primary: f.mass && !f.transferred && !f.paperOn, disabled: !f.mass || f.transferred }];
      if (obj.uid === 'nacl') return [{ id: 'take', label: '取样称量（至 5.85 g）', primary: f.paperOn && f.tared && !f.mass, disabled: !f.paperOn || !f.tared || !!f.mass }];
      if (obj.uid === 'beaker') return [{ id: 'pour', label: '沿玻璃棒引流到容量瓶', primary: f.dissolved && !f.poured, disabled: !f.dissolved }, { id: 'pourWash', label: '把洗涤液转入容量瓶', primary: f.rinsed && !f.washed, disabled: !f.rinsed || f.washed }];
      if (obj.uid === 'rod') return [{ id: 'stir', label: '搅拌溶解', primary: f.watered && !f.dissolved, disabled: !f.watered || f.dissolved }];
      if (obj.uid === 'flask') return [{ id: 'swirl', label: '盖塞颠倒摇匀', primary: f.exact && !f.mixed, disabled: !f.exact || f.mixed }];
      if (obj.uid === 'wash') return [{ id: 'addWater', label: '向烧杯加 30 mL 蒸馏水', primary: f.transferred && !f.watered, disabled: !f.transferred || f.watered }, { id: 'washBeaker', label: '冲洗烧杯和玻璃棒', primary: f.poured && !f.washed && !f.rinsed, disabled: !f.poured || f.washed }, { id: 'washFlask', label: f.poured && !f.washed ? '洗涤并转入容量瓶' : '容量瓶加水至近刻度', primary: (f.poured && !f.washed) || (f.washed && !f.nearLine), disabled: (!f.poured && !f.washed) || f.nearLine }];
      if (obj.uid === 'dropper') return [{ id: 'drip', label: '滴加至刻度线', primary: f.nearLine && !f.exact, disabled: !f.nearLine || f.exact }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'level') return levelBal(S);
      if (id === 'tare') return tareBal(S);
      if (id === 'zero') return resetBal(S);
      if (id === 'put') return putPaper(S);
      if (id === 'take') return takeNacl(S, obj);
      if (id === 'transfer') { var r0 = transferSolid(S); if (r0.tone === 'ok') { var pp = K.obj(S, 'paper'); pp.x = pp.homeX; pp.z = pp.homeZ; } return r0; }
      if (id === 'stir') return stirRod(S, obj);
      if (id === 'pour') return pourFlask(S);
      if (id === 'pourWash') return pourFlask(S);
      if (id === 'addWater') return addWater(S);
      if (id === 'washBeaker') return washBeaker(S);
      if (id === 'washFlask') return washToFlask(S);
      if (id === 'drip') return dropDropper(S);
      if (id === 'swirl') return swirlFlask(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var r = null, f = S.flags;
      if (src.uid === 'paper' && dst.uid === 'bal') { r = putPaper(S); r.handled = true; return r; }
      if (src.uid === 'nacl' && (dst.uid === 'bal' || dst.uid === 'paper')) { r = takeNacl(S, src); r.handled = true; return r; }
      if (src.uid === 'paper' && dst.uid === 'beaker') { r = transferSolid(S); r.handled = true; if (r.tone === 'ok') { var pp = K.obj(S, 'paper'); pp.x = pp.homeX; pp.z = pp.homeZ; } return r; }
      if (src.uid === 'wash' && dst.uid === 'beaker') { r = washBeaker(S); r.handled = true; return r; }
      if (src.uid === 'rod' && dst.uid === 'beaker') { r = dissolve(S); r.handled = true; return r; }
      if (src.uid === 'beaker' && dst.uid === 'flask') { r = pourFlask(S); r.handled = true; return r; }
      if (src.uid === 'wash' && dst.uid === 'flask') { r = washToFlask(S); r.handled = true; return r; }
      if (src.uid === 'dropper' && dst.uid === 'flask') { r = dropDropper(S); r.handled = true; return r; }
      if (src.uid === 'nacl' && dst.uid === 'beaker') { r = msg('NaCl 不能直接倒入烧杯称量，也不能把多余药品倒回原瓶；先在天平上称准 5.85 g。', 'warn'); r.handled = true; return r; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'bal') return obj.data.display + ' g';
      if (obj.uid === 'paper') return f.mass && !f.transferred && !obj.data.powder && !f.paperOn ? '已称 5.85 g' : (obj.data.powder ? '已取样 5.85 g' : (f.paperOn ? (f.tared ? '已去皮' : '待去皮') : ''));
      if (obj.uid === 'nacl') return f.mass ? '已取样' : '';
      if (obj.uid === 'beaker') return f.dissolved ? (f.poured ? (f.washed ? '已洗净转移' : '已转移') : 'NaCl 溶液') : (f.transferred ? (f.watered ? '加水未溶解' : 'NaCl 固体') : '');
      if (obj.uid === 'flask') return f.mixed ? '已摇匀 · 1.00 mol/L' : f.exact ? '已定容' : f.nearLine ? '近刻度线' : (f.washed ? '已洗涤转移' : f.poured ? '已转溶液' : '空');
      if (obj.uid === 'wash') return f.nearLine ? '已加到近刻度' : f.washed ? '已洗涤' : f.watered ? '已加水' : '';
      if (obj.uid === 'dropper') return f.exact ? '已滴加' : '';
      return '';
    },
    readouts: function (S) {
      var f = S.flags, bal = K.obj(S, 'bal').data, fl = K.obj(S, 'flask').data, bk = K.obj(S, 'beaker').data;
      var vol = Math.round((fl.level || 0) * 100);
      return [
        { label: '计算 m(NaCl)', value: '1.00 mol/L × 0.100 L × 58.5 g/mol = 5.85 g' },
        { label: '天平读数', value: bal.display + ' g' },
        { label: '烧杯', value: f.dissolved ? 'NaCl 已溶解（澄清）' : f.transferred ? (f.watered ? '加水未溶解' : '有固体 NaCl') : '空' },
        { label: '容量瓶液面', value: fl.level ? '约 ' + vol + ' mL' + (f.exact ? '（与刻度线相切）' : '') : '空' },
        { label: '流程', value: [f.poured ? '引流' : '', f.washed ? '洗涤' : '', f.nearLine ? '近刻度' : '', f.exact ? '定容' : '', f.mixed ? '摇匀' : ''].filter(Boolean).join(' → ') || '待开始' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!f.exact || !f.mixed) return null;
      return {
        ok: true, title: '溶液配制完成 · 100 mL 1.00 mol/L NaCl 溶液',
        lines: ['计算：n(NaCl) = cV = 1.00 mol/L × 0.100 L = 0.100 mol，m = nM = 0.100 mol × 58.5 g/mol = 5.85 g。', '称量：天平调平、称量纸去皮后称取 5.85 g NaCl。', '溶解与转移：小烧杯加水溶解，沿玻璃棒引流转入 100 mL 容量瓶；洗涤烧杯内壁和玻璃棒 2–3 次，洗涤液全部转入容量瓶。', '定容：加水至刻度线下 1–2 cm，改用胶头滴管滴加至凹液面最低处与刻度线相切；盖塞颠倒摇匀。', '误差要点：定容俯视刻度线读数会使体积偏小、浓度偏高；仰视则浓度偏低；未洗涤会导致溶质偏少、浓度偏低。'],
        exp: '配制一定物质的量浓度的 NaCl 溶液', sum: '称取 5.85 g NaCl，溶解、引流转移并洗涤 2–3 次，定容至 100 mL 刻度线，摇匀得到 100 mL 1.00 mol/L NaCl 溶液。'
      };
    }
  });
})();
