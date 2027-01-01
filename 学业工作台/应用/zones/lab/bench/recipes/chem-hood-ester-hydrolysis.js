
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function O(S, uid) { return K.obj(S, uid); }
  var PINK = [224, 96, 132], WATER = [214, 232, 238], OILMIX = [236, 220, 170];

  function addBase(S, src, dst) {
    var f = S.flags, d = dst.data, t0 = K.nowSec();
    if (dst.uid === 't2') { K.home(src); return msg('T2 是“不加碱”的对照管：只加 5.5 mL 蒸馏水，不能滴加 NaOH。', 'warn'); }
    if (dst.uid !== 't1') { K.home(src); return msg('NaOH 碱液只加入 T1 水解管；把滴瓶拖到 T1 上方松手，或选中滴瓶点“加入 T1”。', 'warn'); }
    if (f.inBath) { K.home(src); return msg('T1 已放入水浴，不能再加碱液；如需重做请刷新页面重置实验。', 'warn'); }
    if (f.s1) { K.home(src); return msg('T1 已加入含酚酞的 NaOH 溶液：粉红色，碱过量（约 5.5 mmol OH⁻ 对约 5.1 mmol 酯）。接着向 T2 加蒸馏水作对照。', ''); }
    f.s1 = true; d.volumeMl = 6.0; d.baseAdded = true; d.hydrolysis = 0; d.oil = true;
    K.lvl(d, 0.55, 0.9); K.tint(d, 'liquid', PINK, 0.9); d.swirlAt = t0; d.swirlDur = 1.2;
    src.data.dripAt = t0; src.data.dripCount = 18; src.data.dripDur = 0.9;
    K.home(src); K.fx(S, 1.8);
    return msg('向 T1 加入 5.5 mL 1.0 mol·L⁻¹ NaOH 溶液（含酚酞，0.9 mL 以 18 滴模拟）：溶液变粉红色，上层 0.5 mL 油状乙酸乙酯层仍清晰；碱过量，总体积约 6.0 mL。', 'ok');
  }

  function addWater(S, src, dst) {
    var f = S.flags, d = dst.data, t0 = K.nowSec();
    if (dst.uid === 't1') { K.home(src); return msg('T1 已加入 NaOH 碱液（粉红色）；蒸馏水只加入 T2 对照管，不能加入 T1。', 'warn'); }
    if (dst.uid !== 't2') { K.home(src); return msg('蒸馏水只加入 T2 对照管（不加碱、不加热）；把洗瓶拖到 T2 上方松手。', 'warn'); }
    if (f.s2) { K.home(src); return msg('T2 已加入 5.5 mL 蒸馏水：无色，上层油状酯层仍清晰（对照）。', ''); }
    f.s2 = true; d.volumeMl = 6.0; d.waterAdded = true; d.oil = true;
    K.lvl(d, 0.55, 0.9); K.tint(d, 'liquid', WATER, 0.9); d.swirlAt = t0; d.swirlDur = 1.2;
    src.data.flowAt = t0; src.data.flowDur = 0.9;
    K.home(src); K.fx(S, 1.8);
    return msg('向 T2 加入 5.5 mL 蒸馏水（对照：不加碱、不加热）：无色，上层 0.5 mL 油状乙酸乙酯层仍清晰；总体积约 6.0 mL。', 'ok');
  }

  function startBath(S, obj) {
    var f = S.flags, d = obj.data, t0 = K.nowSec();
    if (d.running) return msg('水浴锅已在 80 ℃ 恒温运行，水面冒泡、蒸汽上升。', '');
    d.running = true; d.temp = 80; d.actualTemp = 80; d.bubbles = true; d.noTubes = f.inBath ? false : true;
    f.s3 = true; K.fx(S, 1.4);
    return msg('水浴锅启动：设定 80 ℃，水温升至 80 ℃，水面冒出气泡并有蒸汽上升。把加好碱液的 T1 拖入水浴（T2 留在架上对照）。', 'ok');
  }

  function stopBath(S, obj) {
    var f = S.flags, d = obj.data;
    if (!d.running) return msg('水浴锅已经停止加热。', '');
    if (!f.hydrolyzed) return msg('T1 仍在 80 ℃ 水浴中水解（油层约 7.2 s 消失）；等水解完成后再停止加热，以免半途取出影响现象。', 'warn');
    d.running = false; d.actualTemp = 25; d.bubbles = false;
    return msg('水浴停止加热，温度回落；T1 中油层已消失、粉红色不褪，可把试管取出观察。', 'ok');
  }

  function putT1(S, src, dst) {
    var f = S.flags, bath = dst.data, t0 = K.nowSec();
    if (dst.uid !== 'bath') { K.home(src); return msg('把 T1 拖到恒温水浴锅上方松手，将其浸入 80 ℃ 水浴。', 'warn'); }
    if (f.inBath) {
      if (f.hydrolyzed) return msg('T1 已完成水解（油层已消失），无需再入浴；可点水浴“停止加热（取出观察）”。', 'warn');
      return msg('T1 已浸入水浴中正在水解，观察油层约 7.2 s 内逐渐变薄、消失。', '');
    }
    if (f.hydrolyzed) { K.home(src); return msg('T1 已完成碱性水解：酯层消失、粉红色不褪；无需再次入浴。', ''); }
    if (!f.s1) { K.home(src); return msg('T1 还没有加 NaOH 碱液：先向 T1 加入含酚酞的 1.0 mol·L⁻¹ NaOH 溶液至过量，再入水浴水解。', 'warn'); }
    if (!f.s2) { K.home(src); return msg('先向 T2 加入 5.5 mL 蒸馏水，做好“不加碱、不加热”的对照，再把 T1 放入水浴。', 'warn'); }
    if (!bath.running) { K.home(src); return msg('水浴尚未启动：先选中水浴锅点“启动水浴（80 ℃）”，再把 T1 放入水浴。', 'warn'); }
    f.inBath = true; f.hydrolyzed = false; f.hydrolyzeAt = t0 + 7.2;
    src.hidden = true; src.data.oil = true;
    bath.noTubes = false; bath.tubeCount = 1; bath.tubeColor = PINK.slice(); bath.oil = true;
    bath.oilAt = t0; bath.oilDur = 0.6; bath.oilFadeAt = t0 + 1.2; bath.oilFadeDur = 6.0;
    K.fx(S, 7.6);
    return msg('把 T1 浸入 80 ℃ 水浴：粉红色碱液中，上层乙酸乙酯油层在约 7.2 s（模拟水浴 6.0 min，含 1.2 s 升温）内逐渐变薄、消失。T2 留在试管架上作“不加碱、不加热”对照。', 'ok');
  }

  K.add({
    id: 'chem-hood-ester-hydrolysis', station: 'hood', subject: 'chem', title: '乙酸乙酯的碱性水解（酯层消失）',
    goal: '承接 0.5 mL 乙酸乙酯酯层，分别加入含酚酞的过量 NaOH 溶液和蒸馏水，在 80 ℃ 水浴中加热 T1、T2 留架对照，观察 T1 油层消失而 T2 油层不消失。',
    note: ['T1（水解管）：0.5 mL 酯层 + 5.5 mL 1.0 mol·L⁻¹ NaOH（含酚酞）→ 粉红色混合液，上层油层仍在；T2（对照管）：0.5 mL 酯层 + 5.5 mL 蒸馏水，无色，上层油层仍在。', '先选中水浴锅点“启动水浴（80 ℃）”，再把 T1 拖到水浴锅（或选中 T1 点“放入 80 ℃ 水浴”）；T2 不允许放入水浴。', 'T1 入浴后油层约 1.2 s 开始变薄、6.0 s 内消失（合计约 7.2 s）；粉红色不褪说明 NaOH 过量，皂化反应不可逆。', '本配方承接“已收集 0.5 mL 酯层”（虚拟起始状态，不跨配方传递）；采用 80 ℃ 水浴 6.0 min（加速模拟 6.0 s，另含 1.2 s 升温）。装置与目录卡若写小试管/大试管或酒精灯，本轮统一用试管 + 水浴；T2 为“不加碱、不加热”对照。'],
    safety: ['NaOH 溶液有强腐蚀性，含酚酞碱液避免接触皮肤和眼睛；水浴 80 ℃ 注意烫伤，取放试管用试管夹，不要用手直接伸入热水。', '通风柜内操作并保持排风；加热时不要凑近管口闻气味，也不要将管口对着人。', '水解后的碱性废液（含乙醇、乙酸钠、过量 NaOH）倒入碱性废液杯，不能直接倒入水槽；若碱液溅到皮肤，立即用大量水冲洗。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '四孔试管架', x: -0.48, z: -0.04, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: 'T1 碱性水解管（0.5 mL 酯层）', x: -0.615, z: -0.04, data: { level: 0.12, liquidColor: OILMIX.slice(), oil: true, oilQuiet: true, precip: null, turbid: false, volumeMl: 0.5, hydrolysis: 0 } });
      K.mk(S, { uid: 't2', model: 'testTube', label: 'T2 空白对照管（0.5 mL 酯层）', x: -0.525, z: -0.04, data: { level: 0.12, liquidColor: OILMIX.slice(), oil: true, oilQuiet: true, precip: null, turbid: false, volumeMl: 0.5, hydrolysis: 0 } });
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '恒温水浴锅', x: 0.38, z: -0.06, fixed: true, data: { running: false, temp: 80, actualTemp: 25, noTubes: true, tubeCount: 0, oil: false, tubeColor: WATER.slice(), bubbles: false } });
      K.mk(S, { uid: 'b_naoh', model: 'dropperBottle', label: 'NaOH 溶液（1.0 mol·L⁻¹，含酚酞）', x: -0.78, z: -0.27, data: { liquidColor: PINK.slice(), glass: 'clear', level: 0.72, cap: [120, 70, 110], tagColor: [196, 70, 110] } });
      K.mk(S, { uid: 'wash', model: 'washBottle', label: '蒸馏水洗瓶', x: -0.61, z: 0.22, data: { alcohol: false } });
      K.mk(S, { uid: 'waste', model: 'beaker', label: '碱性废液杯（250 mL）', x: 0.72, z: 0.10, fixed: true, data: { level: 0.20, liquidColor: [220, 226, 230], contents: ['waste_base'], locked: true } });
      S.flags = { s1: false, s2: false, s3: false, s4: false, recorded: false, guided: true, inBath: false, hydrolyzed: false, hydrolyzeAt: 0 };
    },
    steps: [
      { text: '向 T1 加入含酚酞的 1.0 mol·L⁻¹ NaOH 溶液 5.5 mL（过量）', hint: '把 NaOH 滴瓶拖到 T1，或选中滴瓶点“加入 T1”；溶液变粉红，上层油层仍清晰。', target: function (S) { return S.flags.s1 ? null : 'b_naoh'; }, done: function (S) { return !!S.flags.s1; } },
      { text: '向 T2 加入 5.5 mL 蒸馏水作空白对照', hint: '把蒸馏水洗瓶拖到 T2，或选中洗瓶点“加入 T2”；无色，上层油层仍清晰。', target: function (S) { return S.flags.s2 ? null : 'wash'; }, done: function (S) { return !!S.flags.s2; } },
      { text: '启动恒温水浴锅，设定 80 ℃ 并升温', hint: '选中水浴锅点“启动水浴（80 ℃）”，等待屏幕显示 80.0 ℃ 恒温。', target: function (S) { return S.flags.s3 ? null : 'bath'; }, done: function (S) { return !!S.flags.s3; } },
      { text: '把 T1 浸入 80 ℃ 水浴，观察约 7.2 s 内酯层消失', hint: '把 T1 拖到水浴锅（或选中 T1 点“放入 80 ℃ 水浴”）；T2 留在架上作对照，不能入浴。', target: function (S) { return S.flags.s4 ? null : (S.flags.inBath ? 'bath' : 't1'); }, done: function (S) { return !!S.flags.hydrolyzed; } },
      { text: '对比 T1 与 T2，核对方程式与酚酞不褪原因，记入记录本', hint: '确认 T1 油层消失、粉红不褪，T2 油层仍在；核对 CH₃COOC₂H₅+NaOH→CH₃COONa+C₂H₅OH 后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, u = obj.uid, bath = O(S, 'bath').data;
      if (u === 'b_naoh') return [{ id: 'to-t1', label: '加入 T1（5.5 mL，含酚酞）', hint: 'T1 中为 0.5 mL 酯层，加入过量 NaOH 后呈粉红色', primary: !f.s1, disabled: !!f.s1 || !!f.inBath }];
      if (u === 'wash') return [{ id: 'to-t2', label: '加入 T2（5.5 mL 蒸馏水）', hint: 'T2 不加碱、不加热，作空白对照', primary: !f.s2, disabled: !!f.s2 || !!f.inBath }];
      if (u === 'bath') {
        if (!bath.running) return [{ id: 'start', label: '启动水浴（80 ℃）', primary: true }];
        return [{ id: 'stop', label: '停止加热（取出观察）', primary: false, disabled: !f.hydrolyzed }];
      }
      if (u === 't1' && !obj.hidden) {
        var ok = !!(f.s1 && f.s2 && bath.running && !f.inBath && !f.hydrolyzed);
        return [{ id: 'to-bath', label: '放入 80 ℃ 水浴', hint: 'T1 中的酯层在碱性水浴中逐渐消失', primary: ok, disabled: !ok }];
      }
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'to-t1' && obj.uid === 'b_naoh') return addBase(S, obj, O(S, 't1'));
      if (id === 'to-t2' && obj.uid === 'wash') return addWater(S, obj, O(S, 't2'));
      if (id === 'start' && obj.uid === 'bath') return startBath(S, obj);
      if (id === 'stop' && obj.uid === 'bath') return stopBath(S, obj);
      if (id === 'to-bath' && obj.uid === 't1') return putT1(S, obj, O(S, 'bath'));
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.uid === 'b_naoh') { var r1 = addBase(S, src, dst); return { handled: true, msg: r1.msg, tone: r1.tone || '' }; }
      if (src.uid === 'wash') { var r2 = addWater(S, src, dst); return { handled: true, msg: r2.msg, tone: r2.tone || '' }; }
      if (src.uid === 't1') {
        if (dst.uid === 'bath') { var r3 = putT1(S, src, dst); return { handled: true, msg: r3.msg, tone: r3.tone || '' }; }
        if (dst.uid === 'rack') { K.home(src); return { handled: true, msg: 'T1 放在试管架原位；若要水解请先加碱液并把 T1 拖入 80 ℃ 水浴。', tone: '' }; }
        K.home(src); return { handled: true, msg: '把 T1 放回试管架，或拖到恒温水浴锅上方松手入浴；不能放进其他容器。', tone: 'warn' };
      }
      if (src.uid === 't2') {
        if (dst.uid === 'bath') { K.home(src); return { handled: true, msg: 'T2 是“不加碱、不加热”的空白对照管，不能放入水浴。', tone: 'warn' }; }
        if (dst.uid === 'rack') { K.home(src); return { handled: true, msg: 'T2 对照管放回试管架。', tone: '' }; }
        K.home(src); return { handled: true, msg: 'T2 留在试管架作对照；只能在 T2 中加入蒸馏水。', tone: 'warn' };
      }
      return null;
    },
    blankDrop: function (S, src) {
      if (src && !src.fixed) { K.home(src); return { handled: true, msg: '已把「' + (src.label || '物件') + '」放回原位。滴加/入浴请拖到对应目标上（NaOH→T1、蒸馏水→T2、T1→水浴锅）。', tone: '' }; }
      return null;
    },
    tick: function (S, nowMs) {
      var f = S.flags, now = (nowMs == null ? Date.now() : nowMs) / 1000;
      if (f.inBath && !f.hydrolyzed && now >= f.hydrolyzeAt) {
        var bath = O(S, 'bath').data, t1 = O(S, 't1').data;
        f.hydrolyzed = true; f.s4 = true; bath.oil = false; t1.oil = false; t1.hydrolysis = 1; t1.volumeMl = 6.0;
        K.fx(S, 1.2);
        return { msg: 'T1 水浴水解完成：油状乙酸乙酯层消失，溶液均一、粉红色不褪（NaOH 过量，皂化反应不可逆）；T2 对照管油层仍在。核对后点“记入记录本”。', tone: 'ok' };
      }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, u = obj.uid, d = obj.data;
      if (u === 't1') return f.hydrolyzed ? '酯层消失 · 水解完成' : f.s1 ? '粉红色碱液 + 油层（待水浴）' : '0.5 mL 酯层（待加碱）';
      if (u === 't2') return f.s2 ? '蒸馏水 + 油层（空白对照）' : '0.5 mL 酯层（待加水）';
      if (u === 'bath') return f.inBath && !f.hydrolyzed ? '水浴 80 ℃ · 水解中' : (d.running ? (f.hydrolyzed ? '水浴 80 ℃ · 水解完成' : '水浴 80 ℃ · 待放入 T1') : '待机 25 ℃');
      if (u === 'b_naoh') return '含酚酞 · 1.0 mol/L';
      if (u === 'waste') return '碱性废液杯';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, bath = O(S, 'bath').data, out = [];
      if (f.hydrolyzed) out.push({ uid: 'bath', text: 'T1 油层消失，粉红色均一溶液不褪色（NaOH 过量）；T2 油层仍在', tone: 'ok' });
      else if (f.inBath) out.push({ uid: 'bath', text: '水浴 80 ℃ 加热中：T1 油层逐渐变薄（约 7.2 s 消失）', tone: 'ok' });
      else if (f.s1) out.push({ uid: 't1', text: '粉红色碱液 + 上层油状乙酸乙酯层（未水解）', tone: '' });
      if (f.s2) out.push({ uid: 't2', text: '无色蒸馏水 + 上层油状酯层（不加碱、不加热对照）', tone: '' });
      if (bath.running) out.push({ uid: 'bath', text: '水浴 80 ℃ 恒温，水面冒泡、蒸汽上升', tone: '' });
      if (f.s1) out.push({ uid: 'waste', text: '碱性废液倒入废液杯，不能倒入水槽', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, t1 = O(S, 't1').data, t2 = O(S, 't2').data, bath = O(S, 'bath').data;
      var t1s = f.hydrolyzed ? '酯层消失，粉红色溶液均一（水解完成）' : f.inBath ? '水浴水解中，油层变薄' : f.s1 ? '粉红色碱液 + 0.5 mL 油层（未水解）' : '0.5 mL 酯层，待加碱';
      return [
        { label: 'T1 水解管', value: t1s + ' · ' + (t1.volumeMl || 0.5).toFixed(1) + ' mL' },
        { label: 'T2 空白对照', value: (f.s2 ? '无色蒸馏水 + 0.5 mL 油层（油层仍在）' : '0.5 mL 酯层，待加水') + ' · ' + (t2.volumeMl || 0.5).toFixed(1) + ' mL' },
        { label: '恒温水浴', value: bath.running ? '80 ℃ 恒温（加热中）' : '待机 25 ℃' },
        { label: '酚酞颜色', value: f.s1 ? '粉色（碱过量，不褪色）' : '—（未加碱）' },
        { label: '物质的量（约）', value: '酯 0.5 mL ≈ 5.1 mmol；NaOH 5.5 mL×1.0 mol/L = 5.5 mmol，碱过量' },
        { label: '反应原理', value: 'CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH（离子式：CH₃COOC₂H₅ + OH⁻ → CH₃COO⁻ + C₂H₅OH）' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.s1 && f.s2 && f.s3 && f.hydrolyzed)) return null;
      return {
        ok: true,
        title: 'HX-LAB-18 乙酸乙酯的碱性水解 · 酯层消失',
        lines: [
          '① T1：0.5 mL 乙酸乙酯酯层 + 5.5 mL 1.0 mol·L⁻¹ NaOH（含酚酞，5.5 mmol）→ 粉红色，油层在上；80 ℃ 水浴 6.0 min（模拟 7.2 s）后油层逐渐变薄并消失，溶液均一、粉红色不褪。',
          '② 反应方程式：CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH；离子方程式：CH₃COOC₂H₅ + OH⁻ → CH₃COO⁻ + C₂H₅OH（碱性条件下水解，即皂化）。',
          '③ T2 对照：0.5 mL 酯层 + 5.5 mL 蒸馏水，不加碱、不加热，油层始终存在；说明没有碱（OH⁻）时酯的水解程度很小。',
          '④ 酚酞粉红色不褪：NaOH 约 5.5 mmol、酯约 0.5 mL×0.90 g/mL ÷ 88 g/mol ≈ 5.1 mmol，碱过量；乙酸乙酯在碱中水解生成乙酸钠和乙醇，皂化不可逆。',
          '⑤ 现象与体积：T1、T2 反应前总体积均约 6.0 mL；水解后 T1 油层消失，T2 油层不消失；含碱废液倒入碱性废液杯。'
        ],
        exp: '乙酸乙酯的碱性水解 · 酯层消失',
        sum: 'T1：0.5 mL 酯层 + 5.5 mL 含酚酞 1.0 mol/L NaOH，80 ℃ 水浴后油层消失、粉红色不褪（碱过量）；T2：酯层 + 蒸馏水，不加碱不加热，油层仍在。CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH。'
      };
    }
  });
})();
