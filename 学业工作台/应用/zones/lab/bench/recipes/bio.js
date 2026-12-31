
(function () {
  'use strict';
  var K = window.LabBenchRecipes, FD = window.FullLabFPData;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var SAMPLES = [
    { key: 'onion', uid: 'sample_onion', label: '洋葱鳞片叶', color: [176, 136, 170] },
    { key: 'mouth', uid: 'sample_mouth', label: '口腔上皮取材', color: [232, 190, 190] },
    { key: 'yeast', uid: 'sample_yeast', label: '酵母菌液', color: [228, 218, 176] },
    { key: 'leaf', uid: 'sample_leaf', label: '黑藻叶片', color: [92, 168, 96] }
  ];
  var DROPS = [
    { id: 'iodine', uid: 'dropper_iodine', label: '碘液滴瓶', color: [184, 134, 54], name: '碘液', glass: 'amber', tagColor: [168, 108, 36] },
    { id: 'mblue', uid: 'dropper_mblue', label: '亚甲基蓝染液', color: [66, 110, 190], name: '亚甲基蓝', glass: 'clear', tagColor: [64, 108, 186] },
    { id: 'water', uid: 'dropper_water', label: '清水滴瓶', color: [204, 230, 238], name: '清水', glass: 'clear', tagColor: [72, 126, 178] }
  ];
  function slideClear(S) {
    var sl = K.obj(S, 'slide');
    sl.data = { liquid: false, stainColor: null, sample: false, sampleColor: null, flattened: false, covered: false, sampleKey: null, stainName: null };
    SAMPLES.forEach(function (s) { var o = K.obj(S, s.uid); if (o) o.hidden = false; });
    S.flags.mounted = false;
  }
  function dropLiquid(S, dropper) {
    var sl = K.obj(S, 'slide'), info = DROPS.filter(function (d) { return d.uid === dropper.uid; })[0];
    if (sl.data.covered) return msg('已经盖好盖玻片了，如需重做请选中载玻片点“清洗重做”。', 'warn');
    if (sl.data.liquid) return msg('载玻片上已经滴过' + (sl.data.stainName || '液体') + '了，直接取材即可。', 'warn');
    sl.data.liquid = true; sl.data.stainColor = info.color.slice(); sl.data.stainName = info.name; S.flags.stainId = info.id;
    dropper.data.level = Math.max(0.28, (dropper.data.level == null ? 0.62 : dropper.data.level) - 0.025);
    K.home(dropper);
    return msg('在载玻片中央滴了一滴' + info.name + '。接着用镊子取少量实验材料放入液滴中。', 'ok');
  }
  function takeSample(S, dish) {
    var sl = K.obj(S, 'slide'), info = SAMPLES.filter(function (s) { return s.uid === dish.uid; })[0];
    if (!sl.data.liquid) return msg('先在载玻片中央滴一滴液体（清水或染液），再取材放入液滴中。', 'warn');
    if (sl.data.covered) return msg('已经盖好盖玻片了；如需换材料请先清洗重做。', 'warn');
    if (sl.data.sample) return msg('载玻片上已经放入了' + (sl.data.sampleName || '材料') + '，直接展平即可。', 'warn');
    sl.data.sample = true; sl.data.sampleColor = info.color.slice(); sl.data.sampleKey = info.key; sl.data.sampleName = info.label; dish.hidden = true;
    return msg('取少量' + info.label + '放入液滴中。用镊子把材料展平（选中载玻片点“展平材料”）。', 'ok');
  }
  K.add({
    id: 'bio-prep-slide', station: 'prep', subject: 'bio', title: '制作洋葱表皮临时装片',
    goal: '按“滴液 → 取材 → 展平 → 盖盖玻片”的顺序制作临时装片，学习避免气泡的方法。',
    note: ['拖滴瓶到载玻片滴液，拖样品皿到载玻片取材，再选中载玻片点“展平材料”“盖上盖玻片”。', '洋葱鳞片叶外表皮用碘液染色；口腔上皮细胞用亚甲基蓝；黑藻叶片用清水。', '盖盖玻片：用镊子夹起盖玻片，一侧先接触液滴边缘，再缓缓放下，避免产生气泡。'],
    safety: ['镊子轻取材料，不要把载玻片对碰；破损玻璃放入锐器盒。', '染液沾到皮肤立即用清水冲洗。'],
    setup: function (S) {
      K.mk(S, { uid: 'slide', model: 'slideKit', label: '载玻片', x: 0.04, z: 0.12, data: { liquid: false, sample: false, flattened: false, covered: false } });
      DROPS.forEach(function (d, i) { K.mk(S, { uid: d.uid, model: 'dropperBottle', label: d.label, x: -0.72, z: -0.16 + i * 0.16, data: { color: d.color, glass: d.glass, tagColor: d.tagColor, level: d.id === 'iodine' ? 0.76 : 0.62 } }); });
      SAMPLES.forEach(function (s, i) { K.mk(S, { uid: s.uid, model: 'sampleDish', label: s.label, x: 0.48, z: -0.2 + i * 0.15, data: { color: s.color } }); });
      S.flags.stainId = null; S.flags.mounted = false;
    },
    steps: [
      { text: '在载玻片中央滴一滴液体（拖滴瓶到载玻片）', hint: '洋葱表皮用碘液，口腔上皮用亚甲基蓝，黑藻用清水。', target: function (S) { return K.obj(S, 'slide').data.liquid ? null : 'dropper_iodine'; }, done: function (S) { return !!K.obj(S, 'slide').data.liquid; } },
      { text: '取材：把样品皿拖到载玻片', hint: '取少量洋葱鳞片叶外表皮放入液滴中。', target: function (S) { return K.obj(S, 'slide').data.sample ? null : 'sample_onion'; }, done: function (S) { return !!K.obj(S, 'slide').data.sample; } },
      { text: '用镊子把材料展平（选中载玻片点“展平材料”）', hint: '材料要浸在液滴中并展平，不要折叠、重叠。', target: function (S) { var d = K.obj(S, 'slide').data; return d.sample && !d.flattened ? 'slide' : null; }, done: function (S) { return !!K.obj(S, 'slide').data.flattened; } },
      { text: '盖上盖玻片（选中载玻片点“盖上盖玻片”）', hint: '一侧先接触液滴，缓缓放下，防止气泡产生。', target: function (S) { var d = K.obj(S, 'slide').data; return d.flattened && !d.covered ? 'slide' : null; }, done: function (S) { return !!K.obj(S, 'slide').data.covered; } },
      { text: '核对材料与染色，记入记录本', hint: '右侧显示装片信息与显微观察要点；确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var d = K.obj(S, 'slide').data;
      if (obj.model === 'dropperBottle') return [{ id: 'drop', label: '滴到载玻片', primary: !d.liquid && !d.covered }];
      if (obj.model === 'sampleDish') return [{ id: 'take', label: '取少量放入液滴', primary: d.liquid && !d.sample && !d.covered }];
      if (obj.uid === 'slide') {
        var a = [];
        if (d.sample && !d.flattened && !d.covered) a.push({ id: 'flatten', label: '展平材料', primary: true });
        if (d.flattened && !d.covered) a.push({ id: 'cover', label: '盖上盖玻片', primary: true });
        if (d.liquid || d.sample || d.covered) a.push({ id: 'clear', label: '清洗重做' });
        return a;
      }
      return [];
    },
    act: function (S, obj, id) {
      var sl = K.obj(S, 'slide'), d = sl.data;
      if (id === 'drop') return dropLiquid(S, obj);
      if (id === 'take') return takeSample(S, obj);
      if (id === 'flatten') { if (!d.sample) return msg('还没取材：先把样品放到液滴里。', 'warn'); d.flattened = true; return msg('用镊子把材料在液滴中展平，使细胞单层分散、不重叠。', 'ok'); }
      if (id === 'cover') { if (!d.flattened) return msg('先把材料展平，再盖盖玻片。', 'warn'); d.covered = true; S.flags.mounted = true; return msg('用镊子夹起盖玻片，让其一侧先接触液滴边缘，再缓缓放下——装片完成，没有气泡。', 'ok'); }
      if (id === 'clear') { slideClear(S); return msg('已清洗载玻片，可以重新制作装片。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst || dst.uid !== 'slide') return null;
      if (src.model === 'dropperBottle') { var r = dropLiquid(S, src); r.handled = true; return r; }
      if (src.model === 'sampleDish') { var q = takeSample(S, src); q.handled = true; return q; }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid !== 'slide') return '';
      var d = obj.data; return d.covered ? '装片完成' : d.flattened ? '已展平' : d.sample ? '已取材' : d.liquid ? '已滴液' : '空白载玻片';
    },
    readouts: function (S) {
      var d = K.obj(S, 'slide').data, info = d.sampleKey ? (FD.bioSamples || {})[d.sampleKey] : null;
      return [{ label: '步骤进度', value: [d.liquid ? '滴液' : null, d.sample ? '取材' : null, d.flattened ? '展平' : null, d.covered ? '盖盖玻片' : null].filter(Boolean).join(' → ') || '未开始' }, { label: '染色剂', value: d.stainName || '未滴加' }, { label: '材料', value: d.sampleName || '未取材' }, { label: '显微镜下', value: info ? info.hint : '—' }];
    },
    result: function (S) {
      var d = K.obj(S, 'slide').data; if (!d.covered || !d.sampleKey) return null;
      var info = (FD.bioSamples || {})[d.sampleKey] || { name: d.sampleName, stain: '', hint: '' };
      var okStain = d.stainName === info.stain;
      return { ok: true, title: '临时装片完成 · ' + info.name, lines: ['步骤：滴液 → 取材 → 展平 → 盖盖玻片（一侧先接触液滴，避免气泡）。', '材料：' + info.name + '；染色剂：' + d.stainName + (okStain ? '（与该材料匹配）' : '（该材料推荐用' + info.stain + '，可重做对比效果）'), '显微镜下：' + info.hint + '。', '盖盖玻片时若出现气泡，视野中会看到带黑边的小圆圈，应重做。'], exp: '制作临时装片 · ' + info.name, sum: '滴加' + d.stainName + '，取材' + info.name + '，展平后盖盖玻片；' + info.hint + '。' };
    }
  });

  K.add({
    id: 'bio-prep-pcr', station: 'prep', subject: 'bio', title: 'PCR 基因扩增',
    goal: '把 PCR 反应管放入 PCR 仪样品槽，选择循环数并运行，理解 94 ℃ 变性、55 ℃ 复性、72 ℃ 延伸三个步骤。',
    note: ['拖动 PCR 反应管到 PCR 仪样品槽；再选中 PCR 仪切换循环数（25 / 30 / 35）。', '点“运行 PCR”后热盖闭合，程序自动完成 94 ℃ 变性 → 55 ℃ 复性 → 72 ℃ 延伸的循环。', '每循环一次 DNA 数量加倍，n 个循环后约扩增 2ⁿ 倍。'],
    safety: ['PCR 仪运行时不要打开热盖；反应管要盖紧，避免液体蒸干。'],
    setup: function (S) {
      K.mk(S, { uid: 'pcr', model: 'pcrMachine', label: 'PCR 仪', x: -0.14, z: -0.02, data: { tubes: false, running: false, cycles: 30 } });
      K.mk(S, { uid: 'ptube', model: 'pcrTube', label: 'PCR 反应管', x: 0.44, z: 0.16, data: { color: [180, 214, 240], capColor: [210, 82, 68] } });
      S.flags.loaded = false; S.flags.cycles = 30; S.flags.cyclesSet = false; S.flags.running = false; S.flags.done = false; S.flags.runUntil = 0;
    },
    steps: [
      { text: '把 PCR 反应管拖入 PCR 仪样品槽', hint: '把带红色管盖的反应管拖到 PCR 仪上。', target: function (S) { return S.flags.loaded ? null : 'ptube'; }, done: function (S) { return !!S.flags.loaded; } },
      { text: '选中 PCR 仪，选择循环数（25 / 30 / 35）', hint: '点“切换循环数”，一般选 30 个循环。', target: function (S) { return S.flags.loaded && !S.flags.cyclesSet ? 'pcr' : null; }, done: function (S) { return !!S.flags.cyclesSet; } },
      { text: '运行 PCR（热盖闭合，扩增反应自动完成）', hint: '运行需要约 3 秒，程序按 94 ℃ → 55 ℃ → 72 ℃ 循环。', target: function (S) { return S.flags.cyclesSet && !S.flags.done ? 'pcr' : null; }, done: function (S) { return !!S.flags.done; } },
      { text: '核对扩增倍数，记入记录本', hint: '右侧显示 2ⁿ 扩增倍数与循环程序，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      if (obj.uid !== 'pcr') return [];
      var f = S.flags, a = [];
      a.push({ id: 'cycles', label: '切换循环数（25 / 30 / 35）', disabled: f.running || f.done, primary: f.loaded && !f.cyclesSet && !f.running });
      a.push({ id: 'run', label: f.running ? 'PCR 运行中…' : (f.done ? '重新运行' : '运行 PCR'), disabled: f.running, primary: f.loaded && f.cyclesSet && !f.done && !f.running });
      if (f.loaded && !f.running) a.push({ id: 'reset', label: '取出反应管重新开始' });
      return a;
    },
    act: function (S, obj, id, now) {
      var f = S.flags, m = K.obj(S, 'pcr'), tube = K.obj(S, 'ptube');
      if (id === 'cycles') {
        if (f.running || f.done) return msg(f.done ? '本轮已运行完；如需更换循环数请先点“重新运行”或“取出反应管”。' : 'PCR 运行中，待完成后再改循环数。', 'warn');
        var list = [25, 30, 35], i = list.indexOf(f.cycles); f.cycles = list[(i + 1) % list.length]; f.cyclesSet = true; m.data.cycles = f.cycles;
        return msg('循环数设为 ' + f.cycles + '：每循环一次 DNA 加倍，理论扩增 2' + K.sup(f.cycles) + ' ≈ ' + K.pow2Str(f.cycles) + ' 倍。', '');
      }
      if (id === 'run') {
        if (!f.loaded) return msg('先把 PCR 反应管放入样品槽。', 'warn');
        if (f.running) return msg('PCR 仪正在运行。', '');
        if (!f.cyclesSet) return msg('先选择循环数（25 / 30 / 35）。', 'warn');
        f.running = true; f.done = false; m.data.running = true; f.runUntil = (now || Date.now()) + 2600;
        return msg('热盖闭合，PCR 仪开始运行：94 ℃ 变性 → 55 ℃ 复性 → 72 ℃ 延伸，共 ' + f.cycles + ' 个循环…', 'ok');
      }
      if (id === 'reset') {
        if (f.running) return msg('运行中不能取出反应管。', 'warn');
        f.loaded = false; f.running = false; f.done = false; f.cyclesSet = false; f.cycles = 30; m.data.tubes = false; m.data.running = false; tube.hidden = false;
        return msg('已取出反应管并复位 PCR 仪，可重新开始。', '');
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst || dst.uid !== 'pcr' || src.uid !== 'ptube') return null;
      var f = S.flags, m = K.obj(S, 'pcr');
      if (f.loaded) return { handled: true, msg: '反应管已经在样品槽里了。', tone: 'warn' };
      if (f.running) return { handled: true, msg: 'PCR 仪运行中，不能放管。', tone: 'warn' };
      src.hidden = true; m.data.tubes = true; f.loaded = true;
      return { handled: true, msg: 'PCR 反应管已放入样品槽（管底贴紧加热模块）。接着选择循环数并运行 PCR。', tone: 'ok' };
    },
    tick: function (S, now) {
      if (S.flags.running && now >= S.flags.runUntil) {
        S.flags.running = false; S.flags.done = true; var m = K.obj(S, 'pcr'); m.data.running = false;
        return { msg: 'PCR 扩增完成：' + S.flags.cycles + ' 个循环结束，DNA 扩增约 ' + K.pow2Str(S.flags.cycles) + ' 倍。点击“记入记录本”保存结果。', tone: 'ok' };
      }
      return null;
    },
    tag: function (S, obj) { if (obj.uid === 'pcr') { var f = S.flags; return f.running ? '运行中 ' + f.cycles + '×' : (f.done ? '完成 ' + f.cycles + '×' : (f.loaded ? '已放管 · ' + f.cycles + '×' : '待机')); } return ''; },
    readouts: function (S) {
      var f = S.flags;
      return [{ label: '循环数', value: f.cycles + ' 次' }, { label: '状态', value: f.running ? '运行中（变性→复性→延伸）' : (f.done ? '扩增完成' : (f.loaded ? '已放管，待运行' : '待机')) }, { label: '理论扩增', value: '2' + K.sup(f.cycles) + ' ≈ ' + K.pow2Str(f.cycles) + ' 倍' }];
    },
    result: function (S) {
      var f = S.flags; if (!f.done) return null;
      return { ok: true, title: 'PCR 扩增完成 · ' + f.cycles + ' 个循环', lines: ['循环程序：94 ℃ 变性 → 55 ℃ 复性（引物结合）→ 72 ℃ 延伸（耐高温 DNA 聚合酶）。', '每个循环 DNA 数量加倍，' + f.cycles + ' 个循环理论扩增 2' + K.sup(f.cycles) + ' ≈ ' + K.pow2Str(f.cycles) + ' 倍。', '实际的扩增受酶活性、引物、dNTP 等限制，并非无限；产物可用琼脂糖凝胶电泳检测（约 500 bp）。'], exp: 'PCR 基因扩增 · ' + f.cycles + ' 循环', sum: 'PCR 仪 ' + f.cycles + ' 个循环：94 ℃变性、55 ℃复性、72 ℃延伸；理论扩增 2' + K.sup(f.cycles) + ' ≈ ' + K.pow2Str(f.cycles) + ' 倍。' };
    }
  });

  K.add({
    id: 'bio-prep-gel', station: 'prep', subject: 'bio', title: '琼脂糖凝胶电泳（鉴定 PCR 产物）',
    goal: '把 PCR 产物与 DNA Marker 加入电泳槽加样孔，选择电压和时间后通电电泳，观察约 500 bp 条带。',
    note: ['拖动 PCR 产物管和 DNA Marker 管到电泳槽加样孔（点样）。', '选中电泳槽（稳压电源）切换电压 80 / 100 / 120 V 与时间 20 / 25 / 30 min。', 'DNA 带负电，由负极（加样孔一端）向正极迁移；片段越小跑得越快。'],
    safety: ['电泳槽通电时不要触摸缓冲液；先加样、盖好槽盖再加电压。', '溴化乙锭等染料有毒，本实验用安全核酸染料；废液按实验室规定收集。'],
    setup: function (S) {
      K.mk(S, { uid: 'gel', model: 'electrophoresis', label: '水平电泳槽（含稳压电源）', x: 0.0, z: 0.0, data: { loaded: 0, on: false, ran: false } });
      K.mk(S, { uid: 'gtube_prod', model: 'pcrTube', label: 'PCR 产物', x: -0.58, z: 0.25, data: { color: [180, 214, 240], capColor: [210, 82, 68] } });
      K.mk(S, { uid: 'gtube_marker', model: 'pcrTube', label: 'DNA Marker', x: -0.44, z: 0.25, data: { color: [180, 214, 240], capColor: [72, 118, 196] } });
      S.flags.loadedProd = false; S.flags.loadedMarker = false; S.flags.voltage = 100; S.flags.time = 25; S.flags.voltageSet = false; S.flags.timeSet = false; S.flags.running = false; S.flags.ran = false; S.flags.runUntil = 0;
    },
    steps: [
      { text: '把 PCR 产物管拖入电泳槽加样孔', hint: 'PCR 产物点在中间加样孔；加样时枪头不要戳破凝胶。', target: function (S) { return S.flags.loadedProd ? null : 'gtube_prod'; }, done: function (S) { return !!S.flags.loadedProd; } },
      { text: '把 DNA Marker 拖入电泳槽另一加样孔', hint: 'Marker 含已知大小的 DNA 片段，用来对照判断条带大小。', target: function (S) { return S.flags.loadedMarker ? null : 'gtube_marker'; }, done: function (S) { return !!S.flags.loadedMarker; } },
      { text: '选中电泳槽，选择电压（80 / 100 / 120 V）', hint: '高中实验常用 100 V；电压过高会产生大量热、条带变形。', target: function (S) { return S.flags.loadedMarker && !S.flags.voltageSet ? 'gel' : null; }, done: function (S) { return !!S.flags.voltageSet; } },
      { text: '选择电泳时间（20 / 25 / 30 min）', hint: '常用 25 min；时间过短条带未分开，过长条带跑出凝胶。', target: function (S) { return S.flags.voltageSet && !S.flags.timeSet ? 'gel' : null; }, done: function (S) { return !!S.flags.timeSet; } },
      { text: '选中电泳槽，点“通电电泳”', hint: '通电后 DNA 从负极向正极迁移，约 2 秒后显示条带。', target: function (S) { return S.flags.timeSet && !S.flags.ran ? 'gel' : null; }, done: function (S) { return !!S.flags.ran; } },
      { text: '比较 PCR 产物带与 Marker，记入记录本', hint: 'PCR 产物带与 Marker 的 500 bp 带对齐，说明目的片段约 500 bp。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      if (obj.uid !== 'gel') return [];
      var f = S.flags; if (f.running) return [{ id: 'run', label: '电泳中…', disabled: true }];
      return [
        { id: 'voltage', label: '切换电压（80 / 100 / 120 V）', primary: f.loadedMarker && !f.voltageSet && !f.ran },
        { id: 'time', label: '切换时间（20 / 25 / 30 min）', primary: f.loadedProd && f.loadedMarker && f.voltageSet && !f.timeSet && !f.ran },
        { id: 'run', label: f.ran ? '重新电泳' : '通电电泳', disabled: !(f.loadedProd && f.loadedMarker), primary: f.loadedProd && f.loadedMarker && f.timeSet && !f.ran },
        { id: 'reset', label: '清空电泳槽重新加样' }
      ];
    },
    act: function (S, obj, id, now) {
      var f = S.flags, g = K.obj(S, 'gel'), d = g.data;
      if (id === 'voltage') { if (f.running) return msg('电泳中不能改电压。', 'warn'); var vs = [80, 100, 120], i = vs.indexOf(f.voltage); f.voltage = vs[(i + 1) % vs.length]; f.voltageSet = true; f.ran = false; d.ran = false; return msg('电泳电压设为 ' + f.voltage + ' V。', ''); }
      if (id === 'time') { if (f.running) return msg('电泳中不能改时间。', 'warn'); var ts = [20, 25, 30], j = ts.indexOf(f.time); f.time = ts[(j + 1) % ts.length]; f.timeSet = true; f.ran = false; d.ran = false; return msg('电泳时间设为 ' + f.time + ' min。', ''); }
      if (id === 'run') {
        if (!(f.loadedProd && f.loadedMarker)) return msg('先加样：把 PCR 产物和 DNA Marker 分别拖入加样孔。', 'warn');
        if (!f.voltageSet || !f.timeSet) return msg('先选择电压和时间。', 'warn');
        if (f.running) return msg('电泳正在进行。', '');
        f.running = true; f.ran = false; d.on = true; d.ran = false; f.runUntil = (now || Date.now()) + 2200;
        return msg('接通 ' + f.voltage + ' V 直流电源，电泳 ' + f.time + ' min：DNA 带负电，由负极向正极迁移，Marker 与 PCR 产物按片段大小分离…', 'ok');
      }
      if (id === 'reset') {
        if (f.running) return msg('电泳中不能清空。', 'warn');
        f.loadedProd = false; f.loadedMarker = false; f.voltageSet = false; f.timeSet = false; f.running = false; f.ran = false; f.voltage = 100; f.time = 25;
        d.loaded = 0; d.on = false; d.ran = false; K.obj(S, 'gtube_prod').hidden = false; K.obj(S, 'gtube_marker').hidden = false;
        return msg('已清空电泳槽，两个离心管回到台面，可重新加样。', '');
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst || dst.uid !== 'gel' || (src.uid !== 'gtube_prod' && src.uid !== 'gtube_marker')) return null;
      var f = S.flags, d = K.obj(S, 'gel').data, isProd = src.uid === 'gtube_prod';
      if (f.running) return { handled: true, msg: '电泳运行中不能加样。', tone: 'warn' };
      if (isProd ? f.loadedProd : f.loadedMarker) return { handled: true, msg: (isProd ? 'PCR 产物' : 'Marker') + '已经加过了。', tone: 'warn' };
      if (isProd) f.loadedProd = true; else f.loadedMarker = true;
      src.hidden = true; d.loaded = (f.loadedProd ? 1 : 0) + (f.loadedMarker ? 1 : 0); f.ran = false; d.ran = false;
      return { handled: true, msg: (isProd ? 'PCR 产物' : 'DNA Marker') + '已加入加样孔。' + (f.loadedProd && f.loadedMarker ? '加样完成，选择电压、时间后通电电泳。' : '再把另一管也加入加样孔。'), tone: 'ok' };
    },
    tick: function (S, now) {
      var f = S.flags; if (f.running && now >= f.runUntil) {
        f.running = false; f.ran = true; var d = K.obj(S, 'gel').data; d.on = false; d.ran = true;
        return { msg: '电泳完成（' + f.voltage + ' V，' + f.time + ' min）：Marker 分离出 100、250、500、1000 bp 四条带；PCR 产物在约 500 bp 处有一条亮带，与 Marker 的 500 bp 条带对齐。', tone: 'ok' };
      }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'gel') { var f = S.flags; return f.running ? '电泳中 ' + f.voltage + 'V' : (f.ran ? '已完成' : (f.loadedProd || f.loadedMarker ? '已加样 ' + ((f.loadedProd ? 1 : 0) + (f.loadedMarker ? 1 : 0)) + '/2' : '空槽')); }
      return '';
    },
    readouts: function (S) {
      var f = S.flags;
      return [{ label: '加样', value: 'PCR 产物 ' + (f.loadedProd ? '✓' : '—') + ' · Marker ' + (f.loadedMarker ? '✓' : '—') }, { label: '电压 / 时间', value: f.voltage + ' V / ' + f.time + ' min' }, { label: '状态', value: f.running ? '电泳中…' : (f.ran ? '已完成' : '待通电') }, { label: '条带结果', value: f.ran ? 'PCR 产物 ≈ 500 bp，与 Marker 500 bp 对齐' : '—' }];
    },
    result: function (S) {
      var f = S.flags; if (!f.ran) return null;
      return { ok: true, title: '电泳完成 · PCR 产物约 500 bp', lines: ['条件：' + f.voltage + ' V，' + f.time + ' min；琼脂糖凝胶电泳。', 'Marker 条带：100、250、500、1000 bp；PCR 产物在约 500 bp 处出现一条亮带，与 Marker 的 500 bp 条带对齐。', '原理：DNA 分子带负电，在电场中由负极向正极迁移；凝胶网孔对大片段阻力大、迁移慢，小片段迁移快。'], exp: '琼脂糖凝胶电泳', sum: f.voltage + ' V，' + f.time + ' min；PCR 产物在约 500 bp 处出现条带，与 DNA Marker 的 500 bp 条带对齐。' };
    }
  });

  function microClarity(S) {
    var m = K.obj(S, 'micro').data;
    return Math.max(0, Math.min(1, 1 - Math.abs(m.focus - 72) / 26));
  }
  function microSync(S) {
    var f = S.flags, m = K.obj(S, 'micro').data, cl = microClarity(S);
    if (m.slide && m.light > 0) {
      if (m.objective === 10 && cl >= 0.84) f.lowFound = true;
      if (m.objective === 40 && cl >= 0.9) f.highFound = true;
    }
    f.focus = m.focus;
  }
  function loadSlideMicro(S) {
    var m = K.obj(S, 'micro').data, sl = K.obj(S, 'mslide');
    if (m.slide) return msg('装片已经放在载物台上了。', 'warn');
    sl.hidden = true; m.slide = true; S.flags.slideOn = true; m.objective = 10; m.focus = 52; S.flags.lowFound = false; S.flags.high = false; S.flags.highFound = false;
    return msg('把洋葱表皮装片放到载物台上，用压片夹夹稳；先低倍镜、后高倍镜。', 'ok');
  }
  K.add({
    id: 'bio-micro', station: 'micro', subject: 'bio', title: '显微镜观察洋葱表皮细胞',
    goal: '把装片放到载物台，开光源，先用低倍镜（10×）粗准焦找到物像，再换高倍镜（40×）细准焦观察液泡与细胞壁。',
    note: ['把装片拖到显微镜（或选中显微镜点“装上装片”），再打开光源。', '低倍镜用粗准焦螺旋（±6）找到清晰物像；换高倍镜后只能用细准焦螺旋（±2）。', '右侧“目镜视野”随清晰度实时变化：模糊时继续调焦，直到细胞结构清晰。'],
    safety: ['调焦时眼睛从侧面观察物镜与装片距离，避免压碎装片、损伤镜头。', '换高倍镜用转换器，不要用手扳物镜；镜头有污渍用擦镜纸擦拭。'],
    setup: function (S) {
      K.mk(S, { uid: 'micro', model: 'microscope', label: '光学显微镜', x: 0.02, z: 0.0, data: { slide: false, objective: 10, light: 0, focus: 52 } });
      K.mk(S, { uid: 'mslide', model: 'slideKit', label: '洋葱表皮装片', x: 0.48, z: 0.2, data: { liquid: true, sample: true, flattened: true, covered: true, sampleColor: [172, 132, 168], stainColor: [214, 234, 238] } });
      S.flags.slideOn = false; S.flags.light = false; S.flags.lowFound = false; S.flags.high = false; S.flags.highFound = false; S.flags.focus = 52;
    },
    steps: [
      { text: '把装片拖到显微镜载物台上', hint: '选中装片拖到显微镜，或用显微镜的“装上洋葱表皮装片”按钮。', target: function (S) { return S.flags.slideOn ? null : 'mslide'; }, done: function (S) { return !!S.flags.slideOn; } },
      { text: '打开显微镜光源', hint: '选中显微镜点“打开光源”；对光时转动反光镜/调节亮度，使视野明亮均匀。', target: function (S) { return S.flags.slideOn && !K.obj(S, 'micro').data.light ? 'micro' : null; }, done: function (S) { return K.obj(S, 'micro').data.light > 0; } },
      { text: '低倍镜（10×）调焦：用粗准焦螺旋找到清晰物像', hint: '点“粗准焦螺旋 +”逐步上升镜筒，清晰度 ≥ 84% 即找到物像（约 3 下）。', target: function (S) { return !S.flags.lowFound ? 'micro' : null; }, done: function (S) { return !!S.flags.lowFound; } },
      { text: '换 40× 高倍镜', hint: '低倍镜找到物像后，点“换 40× 高倍镜”；视野会变暗、细胞变大。', target: function (S) { return S.flags.lowFound && !S.flags.high ? 'micro' : null; }, done: function (S) { return !!S.flags.high; } },
      { text: '高倍镜下只用细准焦螺旋调至清晰', hint: '点“细准焦螺旋 +”微调（±2），清晰度 ≥ 90% 即可清楚看到紫色大液泡。', target: function (S) { return S.flags.high && !S.flags.highFound ? 'micro' : null; }, done: function (S) { return !!S.flags.highFound; } },
      { text: '记录观察结果，记入记录本', hint: '右侧显示观察结论与细胞结构，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      if (obj.uid !== 'micro') return [];
      var f = S.flags, m = obj.data, a = [];
      if (!m.slide) a.push({ id: 'load', label: '装上洋葱表皮装片', primary: true });
      a.push({ id: 'light', label: m.light ? '关闭光源' : '打开光源', primary: m.slide && !m.light });
      if (m.objective === 10) {
        a.push({ id: 'coarseUp', label: '粗准焦螺旋 +（上升镜筒）', primary: m.slide && m.light > 0 && !f.lowFound });
        a.push({ id: 'coarseDown', label: '粗准焦螺旋 −（下降镜筒）' });
        if (f.lowFound) a.push({ id: 'toHigh', label: '换 40× 高倍镜', primary: true });
        if (f.highFound) a.push({ id: 'toLow', label: '换回 10× 低倍镜' });
      } else {
        a.push({ id: 'fineUp', label: '细准焦螺旋 +', primary: !f.highFound });
        a.push({ id: 'fineDown', label: '细准焦螺旋 −' });
        a.push({ id: 'toLow', label: '换回 10× 低倍镜' });
      }
      if (m.slide) a.push({ id: 'resetFocus', label: '重置对焦' });
      return a;
    },
    act: function (S, obj, id) {
      var m = K.obj(S, 'micro').data, f = S.flags;
      if (id === 'load') return loadSlideMicro(S);
      if (id === 'light') { m.light = m.light > 0 ? 0 : 1; f.light = m.light > 0; microSync(S); return msg(m.light ? '光源已打开，视野明亮均匀。' : '已关闭光源。', ''); }
      if (id === 'coarseUp' || id === 'coarseDown') {
        if (m.objective === 40) return msg('高倍镜下只能用细准焦螺旋，用粗准焦螺旋容易压碎装片。', 'warn');
        if (!m.slide) return msg('先把装片放到载物台上。', 'warn');
        m.focus = Math.max(20, Math.min(96, m.focus + (id === 'coarseUp' ? 6 : -6))); microSync(S);
        var cl = microClarity(S);
        if (f.lowFound) return msg('低倍镜物像清晰（清晰度 ' + Math.round(cl * 100) + '%）：洋葱表皮细胞呈长方形、排列整齐。可以换高倍镜了。', 'ok');
        return msg('粗准焦螺旋调焦中，清晰度 ' + Math.round(cl * 100) + '%（≥84% 即找到物像）。', '');
      }
      if (id === 'toHigh') {
        if (!m.slide) return msg('先放装片并打开光源。', 'warn');
        if (!f.lowFound) return msg('低倍镜还没找到清晰物像，不能直接换高倍镜。', 'warn');
        m.objective = 40; m.focus = 68; f.high = true; microSync(S);
        return msg('转换器换到 40× 高倍镜：视野变暗、细胞变大。现在只能用细准焦螺旋微调（±2）。', 'ok');
      }
      if (id === 'toLow') { m.objective = 10; m.focus = 70; microSync(S); return msg('换回 10× 低倍镜，视野重新变亮、范围变大。', ''); }
      if (id === 'fineUp' || id === 'fineDown') {
        if (m.objective !== 40) return msg('低倍镜用粗准焦螺旋调焦即可。', 'warn');
        m.focus = Math.max(40, Math.min(96, m.focus + (id === 'fineUp' ? 2 : -2))); microSync(S);
        var cl2 = microClarity(S);
        if (f.highFound) return msg('高倍镜物像清晰（清晰度 ' + Math.round(cl2 * 100) + '%）：可清楚看到洋葱表皮细胞的紫色大液泡、细胞壁和细胞核。', 'ok');
        return msg('细准焦螺旋微调中，清晰度 ' + Math.round(cl2 * 100) + '%（≥90% 即清晰）。', '');
      }
      if (id === 'resetFocus') { m.focus = m.objective === 40 ? 68 : 52; S.flags.lowFound = m.objective === 10 ? false : f.lowFound; S.flags.highFound = false; microSync(S); return msg('已重置对焦。', ''); }
      return null;
    },
    drop: function (S, src, dst) { if (dst && dst.uid === 'micro' && src.uid === 'mslide') { var r = loadSlideMicro(S); r.handled = true; return r; } return null; },
    tag: function (S, obj) { if (obj.uid === 'micro') { var m = obj.data, cl = microClarity(S); return m.slide ? m.objective + '× · ' + Math.round(cl * 100) + '%' : '未装片'; } return ''; },
    readouts: function (S) {
      var m = K.obj(S, 'micro').data, cl = microClarity(S), f = S.flags;
      var st = !m.slide ? '未装片' : (m.light <= 0 ? '光源未开' : (m.objective === 10 ? (f.lowFound ? '低倍镜已找到物像' : '低倍镜调焦中') : (f.highFound ? '高倍镜物像清晰' : '高倍镜细调中')));
      return [{ label: '物镜', value: m.objective + '× ' + (m.objective === 10 ? '低倍镜' : '高倍镜') }, { label: '光源', value: m.light > 0 ? '已打开' : '未打开' }, { label: '清晰度', value: m.slide && m.light > 0 ? Math.round(cl * 100) + '%' : '—' }, { label: '观察状态', value: st }];
    },
    result: function (S) {
      if (!S.flags.highFound) return null;
      return { ok: true, title: '显微镜观察 · 洋葱鳞片叶外表皮细胞', lines: ['低倍镜 10×：找到清晰物像，细胞呈长方形、排列整齐。', '高倍镜 40×：换高倍镜后用细准焦螺旋调焦，可见紫色大液泡、细胞壁和细胞核。', '操作要点：先低倍后高倍；低倍用粗准焦螺旋，高倍只用细准焦螺旋；调焦时眼睛从侧面看物镜。'], exp: '显微镜观察 · 洋葱表皮细胞', sum: '低倍镜 10× 找到物像后换高倍镜 40×，调细准焦螺旋：洋葱鳞片叶外表皮细胞呈长方形、排列整齐，紫色大液泡清晰可见。' };
    },
    inset: function (ctx, w, h, S) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a1014'; ctx.fillRect(0, 0, w, h);
      var m = K.obj(S, 'micro').data, cl = microClarity(S);
      if (!m.slide || m.light <= 0) {
        ctx.fillStyle = '#7f93a0'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(m.slide ? '打开光源后可见视野' : '放上装片并打开光源', w / 2, h / 2); return;
      }
      var high = m.objective === 40, blur = (1 - cl) * (high ? 7 : 5);
      ctx.save();
      if ('filter' in ctx) ctx.filter = 'blur(' + blur.toFixed(2) + 'px)';
      var g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, high ? '#d9b7d2' : '#c9a8c4'); g.addColorStop(1, '#6d4d70');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      var cols = high ? 3 : 5, rows = high ? 3 : 5, cw = w / cols, ch = h / rows * 1.05;
      for (var r = -1; r <= rows; r++) for (var c = -1; c <= cols; c++) {
        var x = c * cw + (r % 2 ? cw * 0.5 : 0) + (high ? -cw * 0.15 : 0), y = r * ch * 0.72;
        var pad = high ? 3 : 2;
        ctx.beginPath(); ctx.rect(x + pad, y + pad, cw - pad * 2, ch * 0.78); 
        var lg = ctx.createLinearGradient(x, y, x + cw, y + ch);
        lg.addColorStop(0, high ? '#b98bb4' : '#a77aa6'); lg.addColorStop(0.55, '#8c5f8d'); lg.addColorStop(1, '#6f4a75');
        ctx.fillStyle = lg; ctx.fill();
        ctx.lineWidth = high ? 2.4 : 1.7; ctx.strokeStyle = '#e9d4e6'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + cw * 0.5, y + ch * 0.38, cw * (high ? 0.2 : 0.13), ch * 0.15, 0, 0, 6.283);
        ctx.fillStyle = high ? 'rgba(224,196,222,0.55)' : 'rgba(214,186,214,0.42)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x + cw * 0.66, y + ch * 0.2, high ? 5 : 3, 0, 6.283);
        ctx.fillStyle = '#5a3762'; ctx.fill();
        if (high) { ctx.beginPath(); ctx.arc(x + cw * 0.66, y + ch * 0.2, 2, 0, 6.283); ctx.fillStyle = '#e6cfe8'; ctx.fill(); }
      }
      ctx.restore();
      var vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(8,14,18,0.62)'; ctx.fillRect(0, h - 22, w, 22);
      ctx.fillStyle = cl >= (high ? 0.9 : 0.84) ? '#9ff2c0' : '#ffd38a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText((high ? '40× 高倍镜' : '10× 低倍镜') + ' · 清晰度 ' + Math.round(cl * 100) + '%' + (cl >= (high ? 0.9 : 0.84) ? ' · 物像清晰' : ' · 继续调焦'), 8, h - 8);
    }
  });

  K.add({
    id: 'bio-culture', station: 'culture', subject: 'bio', title: '微生物培养（口腔拭子接种）',
    goal: '用 75% 酒精消毒，酒精灯灼烧接种环灭菌，蘸取口腔拭子菌液后在平板上划线接种，倒置放入 37 ℃ 培养箱培养 24 h。',
    note: ['操作顺序：酒精消毒并晾干 → 点燃酒精灯 → 灼烧接种环至红热 → 冷却后蘸取菌液 → 平板划线接种 → 倒置放入培养箱。', '可把接种环拖到酒精灯、菌液瓶、培养皿；把培养皿拖到培养箱（或选中对象点按钮）。', '培养皿必须倒置放入 37 ℃ 培养箱，防止冷凝水滴落冲散菌落。'],
    safety: ['口腔样品按 BSL-2 操作，在生物安全柜内进行，接种前后灼烧接种环、手部消毒。', '75% 酒精喷洒后须待其完全挥发再点燃酒精灯，严禁在酒精未干时靠近明火。'],
    setup: function (S) {
      K.mk(S, { uid: 'spray', model: 'washBottle', label: '75% 酒精喷瓶', x: -0.68, z: 0.14, data: { alcohol: true } });
      K.mk(S, { uid: 'lamp', model: 'alcoholLamp', label: '酒精灯', x: -0.44, z: 0.12, data: { lit: false } });
      K.mk(S, { uid: 'loop', model: 'inoculationLoop', label: '接种环', x: -0.16, z: 0.22, data: { sterilized: false, glowing: false, hasSample: false } });
      K.mk(S, { uid: 'broth', model: 'reagentBottle', label: '口腔拭子菌液', x: 0.04, z: -0.2, data: { color: [228, 216, 164], cap: [190, 64, 58], tagColor: [190, 64, 58] } });
      K.mk(S, { uid: 'dish', model: 'petriDish', label: '琼脂平板', x: 0.18, z: 0.14, data: { mediumColor: [216, 196, 134], colonies: 0, lid: true } });
      K.mk(S, { uid: 'inc', model: 'incubator', label: '恒温培养箱', x: 0.52, z: -0.02, data: { running: false, plate: false } });
      S.flags.sprayed = false; S.flags.sterilized = false; S.flags.picked = false; S.flags.inoculated = false; S.flags.incubated = false;
    },
    steps: [
      { text: '喷洒 75% 酒精消毒并等待挥发', hint: '选中酒精喷瓶点“喷洒 75% 酒精”；待酒精完全挥发后再点燃酒精灯。', target: function (S) { return S.flags.sprayed ? null : 'spray'; }, done: function (S) { return !!S.flags.sprayed; } },
      { text: '点燃酒精灯', hint: '选中酒精灯点“点燃酒精灯”，在火焰旁进行无菌操作。', target: function (S) { return K.obj(S, 'lamp').data.lit ? null : 'lamp'; }, done: function (S) { return !!K.obj(S, 'lamp').data.lit; } },
      { text: '把接种环拖到酒精灯外焰上灼烧至红热', hint: '把接种环拖到酒精灯上（或选中接种环点“灼烧接种环”）。', target: function (S) { return S.flags.sterilized ? null : 'loop'; }, done: function (S) { return !!S.flags.sterilized; } },
      { text: '冷却后蘸取口腔拭子菌液', hint: '把接种环拖到菌液瓶（或选中接种环点“蘸取菌液”）；接种环要先冷却，避免烫死菌种。', target: function (S) { return S.flags.picked ? null : 'broth'; }, done: function (S) { return !!S.flags.picked; } },
      { text: '用接种环在平板表面划线接种', hint: '把接种环拖到培养皿（或选中接种环点“划线接种”），在火焰旁轻缓操作。', target: function (S) { return S.flags.inoculated ? null : 'dish'; }, done: function (S) { return !!S.flags.inoculated; } },
      { text: '把培养皿倒置放入培养箱，37 ℃ 培养 24 h', hint: '把培养皿拖到培养箱上（或选中培养皿点“培养”），观察菌落长出。', target: function (S) { return S.flags.incubated ? null : 'inc'; }, done: function (S) { return !!S.flags.incubated; } },
      { text: '记录菌落观察结果，记入记录本', hint: '右侧显示菌落数目与形态，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, lamp = K.obj(S, 'lamp').data, a = [];
      if (obj.uid === 'spray') return [{ id: 'spray', label: '喷洒 75% 酒精并擦拭', primary: !f.sprayed, disabled: f.sprayed }];
      if (obj.uid === 'lamp') return [{ id: 'ignite', label: lamp.lit ? '盖灭酒精灯' : '点燃酒精灯', primary: !lamp.lit, disabled: f.incubated }];
      if (obj.uid === 'loop' || obj.uid === 'broth' || obj.uid === 'dish') {
        if (obj.uid === 'loop' || obj.uid === 'broth') a.push({ id: 'burn', label: '在酒精灯外焰灼烧接种环', disabled: !lamp.lit || f.sterilized, primary: lamp.lit && !f.sterilized && obj.uid === 'loop' });
        if (obj.uid === 'loop' || obj.uid === 'broth') a.push({ id: 'dip', label: '冷却后蘸取菌液', disabled: !f.sterilized || f.picked, primary: f.sterilized && !f.picked && obj.uid === 'broth' });
        if (obj.uid === 'loop' || obj.uid === 'dish') {
          a.push({ id: 'inoculate', label: '在平板表面划线接种', disabled: !f.picked || f.inoculated, primary: f.picked && !f.inoculated && obj.uid === 'loop' });
          a.push({ id: 'incubate', label: '倒置放入 37 ℃ 培养箱培养 24 h', disabled: !f.inoculated || f.incubated, primary: f.inoculated && !f.incubated && obj.uid === 'dish' });
        }
      }
      if (obj.uid === 'inc' && f.inoculated && !f.incubated) return [{ id: 'incubate', label: '把平板倒置放入培养箱，37 ℃ 培养 24 h', primary: true }];
      return a;
    },
    act: function (S, obj, id) {
      var f = S.flags, lamp = K.obj(S, 'lamp').data, loop = K.obj(S, 'loop').data, dish = K.obj(S, 'dish').data, inc = K.obj(S, 'inc').data;
      if (id === 'spray') {
        if (!f.sprayed) { f.sprayed = true; return msg('用 75% 酒精喷洒双手与操作台面并擦拭，静置约 30 秒待酒精完全挥发，再点燃酒精灯。', 'ok'); }
        return msg('已经消毒过。', '');
      }
      if (id === 'ignite') {
        if (lamp.lit) { lamp.lit = false; return msg('用灯帽盖灭酒精灯。', ''); }
        if (!f.sprayed) return msg('先喷洒 75% 酒精消毒并等其挥发；不要在有未挥发酒精时点火。', 'warn');
        lamp.lit = true; return msg('酒精灯点燃：在火焰旁进行无菌接种操作。', 'ok');
      }
      if (id === 'burn') {
        if (!lamp.lit) return msg('先点燃酒精灯；接种环要在酒精灯外焰上灼烧至红热。', 'warn');
        if (f.sterilized) return msg('接种环已经灼烧灭菌过。', '');
        loop.glowing = true; loop.sterilized = true; loop.hasSample = false; f.sterilized = true;
        return msg('接种环在酒精灯外焰上灼烧至红热（镍铬丝环整体变红），杀灭环上所有微生物；待冷却后再蘸取菌液。', 'ok');
      }
      if (id === 'dip') {
        if (!f.sterilized) return msg('接种环还没灭菌：先在酒精灯外焰上灼烧至红热。', 'warn');
        if (f.picked) return msg('接种环已经蘸取过菌液了。', 'warn');
        loop.glowing = false; loop.hasSample = true; loop.sterilized = false; f.picked = true;
        return msg('接种环在火焰旁冷却后，蘸取少量口腔拭子菌液（不要碰到管壁）。', 'ok');
      }
      if (id === 'inoculate') {
        if (!f.picked) return msg('接种环上还没有菌液：先灼烧、冷却后蘸取菌液。', 'warn');
        if (f.inoculated) return msg('平板已经接种过了。', 'warn');
        loop.hasSample = false; loop.glowing = false; loop.sterilized = false; f.inoculated = true; dish.lid = true;
        return msg('在酒精灯火焰旁，用接种环在琼脂平板表面轻缓划线接种（不要划破培养基）。接种后把平板倒置放入培养箱。', 'ok');
      }
      if (id === 'incubate') {
        if (!f.inoculated) return msg('平板还没接种：先用接种环划线接种。', 'warn');
        if (f.incubated) return msg('平板已经在培养箱里培养了。', '');
        f.incubated = true; dish.colonies = 18; dish.colonyColor = [168, 146, 92]; K.obj(S, 'dish').hidden = true; inc.plate = true; inc.running = true;
        return msg('培养皿倒置放入 37 ℃ 恒温培养箱，培养 24 h。取出观察：平板上出现约 18 个灰白色与淡黄色混合菌落。', 'ok');
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.uid === 'loop' && dst.uid === 'lamp') { var r = this.act(S, src, 'burn'); r.handled = true; K.home(src); return r; }
      if (src.uid === 'loop' && dst.uid === 'broth') { var q = this.act(S, src, 'dip'); q.handled = true; K.home(src); return q; }
      if (src.uid === 'loop' && dst.uid === 'dish') { var w = this.act(S, src, 'inoculate'); w.handled = true; K.home(src); return w; }
      if (src.uid === 'dish' && dst.uid === 'inc') { var e = this.act(S, src, 'incubate'); e.handled = true; return e; }
      if (src.uid === 'spray' && dst.uid === 'dish') { var sp = this.act(S, src, 'spray'); sp.handled = true; K.home(src); return sp; }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'loop') { var d = obj.data; return d.glowing ? '红热' : (d.hasSample ? '已蘸菌液' : (S.flags.inoculated ? '已接种' : (S.flags.sterilized ? '已灼烧' : '未灭菌'))); }
      if (obj.uid === 'dish') return S.flags.incubated ? '培养 24 h' : (S.flags.inoculated ? '已接种' : '');
      if (obj.uid === 'inc') return S.flags.incubated ? '37 ℃ · 培养中' : '';
      if (obj.uid === 'lamp') return obj.data.lit ? '燃烧中' : '';
      return '';
    },
    readouts: function (S) {
      var f = S.flags;
      return [{ label: '消毒', value: f.sprayed ? '75% 酒精擦拭并挥发' : '未消毒' }, { label: '酒精灯', value: K.obj(S, 'lamp').data.lit ? '燃烧中' : '未点燃' }, { label: '接种环', value: K.obj(S, 'loop').data.glowing ? '灼烧红热' : (f.picked ? '已蘸菌液' : (f.sterilized ? '已灭菌' : '未灭菌')) }, { label: '培养箱', value: f.incubated ? '37 ℃ 培养 24 h · 18 个菌落' : (f.inoculated ? '已接种，待放入培养箱' : '待机') }];
    },
    result: function (S) {
      if (!S.flags.incubated) return null; var info = (FD.cultureSamples || {}).mouth || { colonies: 18, shape: '灰白色与淡黄色混合菌落' };
      return { ok: true, title: '培养完成 · 口腔拭子 ' + info.colonies + ' 个菌落', lines: ['操作：75% 酒精消毒 → 酒精灯灼烧接种环灭菌 → 冷却后蘸取菌液 → 平板划线接种 → 倒置 37 ℃ 培养 24 h。', '现象：平板上出现约 ' + info.colonies + ' 个菌落，' + info.shape + '。', '倒置培养的原因：防止皿盖上的冷凝水滴落到培养基上冲散菌落、造成污染。'], exp: '微生物培养 · 口腔拭子', sum: '75% 酒精消毒，接种环灼烧灭菌后蘸取口腔拭子菌液，平板划线接种，倒置放入 37 ℃ 培养箱培养 24 h，观察到约 ' + info.colonies + ' 个灰白色与淡黄色混合菌落。' };
    }
  });

  K.add({
    id: 'bio-wash-autoclave', station: 'wash', subject: 'bio', title: '高压蒸汽灭菌（培养物处理）',
    goal: '把待灭菌培养物装入高压蒸汽灭菌锅，关紧密封门，设定 121 ℃ / 20 min，启动灭菌，压力归零后开舱。',
    note: ['把培养皿拖到高压蒸汽灭菌锅（或选中灭菌锅点“装入培养物”）。', '按顺序操作：装入 → 关闭并锁紧密封门 → 设定 121 ℃ / 20 min → 启动加热灭菌 → 压力归零后开舱。', '高压蒸汽灭菌利用高温高压水蒸气使蛋白质变性，能杀灭包括芽孢在内的所有微生物。'],
    safety: ['灭菌过程中严禁打开舱门；必须等压力表指针回到零、温度降到安全范围再开舱，防止蒸汽烫伤。', '已灭菌的培养物仍按生物废弃物处置，不随意丢弃。'],
    setup: function (S) {
      K.mk(S, { uid: 'auto', model: 'autoclave', label: '立式高压蒸汽灭菌锅', x: -0.18, z: 0.0, data: { loaded: false, doorClosed: false, set: false, running: false, steam: false } });
      K.mk(S, { uid: 'wdish', model: 'petriDish', label: '待灭菌培养物', x: 0.40, z: 0.16, data: { mediumColor: [216, 196, 134], colonies: 8, colonyColor: [168, 146, 92] } });
      S.flags.loaded = false; S.flags.closed = false; S.flags.set = false; S.flags.running = false; S.flags.sterilized = false; S.flags.opened = false; S.flags.runUntil = 0;
    },
    steps: [
      { text: '把培养皿拖入高压蒸汽灭菌锅', hint: '把待灭菌培养物拖到灭菌锅上（或选中灭菌锅点“打开舱门装入培养物”）。', target: function (S) { return S.flags.loaded ? null : 'wdish'; }, done: function (S) { return !!S.flags.loaded; } },
      { text: '关闭并锁紧密封门', hint: '选中灭菌锅点“关闭并锁紧密封门”，转动手轮压紧密封圈。', target: function (S) { return S.flags.loaded && !S.flags.closed ? 'auto' : null; }, done: function (S) { return !!S.flags.closed; } },
      { text: '设定灭菌条件：121 ℃ / 20 min', hint: '点“设定 121 ℃ / 20 min”；对应压力约 0.1 MPa。', target: function (S) { return S.flags.closed && !S.flags.set ? 'auto' : null; }, done: function (S) { return !!S.flags.set; } },
      { text: '启动加热灭菌（保压 20 min）', hint: '点“启动加热灭菌”，锅体升温升压并排出冷空气，保压结束前不要开舱。', target: function (S) { return S.flags.set && !S.flags.sterilized ? 'auto' : null; }, done: function (S) { return !!S.flags.sterilized; } },
      { text: '压力归零后排气开舱，取出培养物', hint: '灭菌完成后点“压力归零后排气开舱”，确认培养物已灭菌。', target: function (S) { return S.flags.sterilized && !S.flags.opened ? 'auto' : null; }, done: function (S) { return !!S.flags.opened; } },
      { text: '记录灭菌参数与结果，记入记录本', hint: '右侧显示温度、压力、时间与效果，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, d = obj.data;
      if (obj.uid === 'auto') {
        var a = [];
        if (!f.loaded) a.push({ id: 'load', label: '打开舱门装入培养物', primary: true });
        a.push({ id: 'close', label: '关闭并锁紧密封门', disabled: !f.loaded || d.doorClosed || f.running, primary: f.loaded && !d.doorClosed && !f.running });
        a.push({ id: 'set', label: '设定 121 ℃ / 20 min', disabled: !f.loaded || !d.doorClosed || f.set || f.running, primary: d.doorClosed && !f.set && !f.running });
        a.push({ id: 'start', label: f.running ? '灭菌进行中…' : (f.sterilized ? '灭菌已完成' : '启动加热灭菌'), disabled: !f.loaded || !d.doorClosed || !f.set || f.running || f.sterilized, primary: d.doorClosed && f.set && !f.running && !f.sterilized });
        a.push({ id: 'open', label: '压力归零后排气开舱', disabled: !f.sterilized || f.opened, primary: f.sterilized && !f.opened });
        return a;
      }
      if (obj.uid === 'wdish' && !f.loaded) return [{ id: 'load', label: '放入高压蒸汽灭菌锅', primary: true }];
      return [];
    },
    act: function (S, obj, id, now) {
      var f = S.flags, auto = K.obj(S, 'auto').data, dish = K.obj(S, 'wdish');
      if (id === 'load') { if (f.loaded) return msg('培养物已经装入灭菌锅了。', 'warn'); dish.hidden = true; auto.loaded = true; f.loaded = true; return msg('打开舱门，把待灭菌培养物放入锅内支架，准备关门锁紧。', 'ok'); }
      if (id === 'close') { if (!f.loaded) return msg('先把培养物装入灭菌锅。', 'warn'); if (auto.doorClosed) return msg('密封门已经锁紧了。', ''); auto.doorClosed = true; f.closed = true; return msg('关闭密封门并旋紧手轮，密封圈压紧无漏气。', 'ok'); }
      if (id === 'set') { if (!auto.doorClosed) return msg('先关闭并锁紧密封门，再设定灭菌条件。', 'warn'); auto.set = true; f.set = true; return msg('灭菌条件已设定：温度 121 ℃，时间 20 min（对应压力约 0.1 MPa）。', 'ok'); }
      if (id === 'start') {
        if (!auto.doorClosed || !f.set) return msg('先关门锁紧并设定 121 ℃ / 20 min。', 'warn');
        if (f.running || f.sterilized) return msg(f.sterilized ? '灭菌已经完成，等压力归零后开舱。' : '正在灭菌，请等待。', 'warn');
        f.running = true; auto.running = true; auto.steam = true; f.runUntil = (now || Date.now()) + 2600;
        return msg('开始加热：冷空气从排气阀排出，锅内温度升至 121 ℃、压力约 0.1 MPa，保压灭菌 20 min…', 'ok');
      }
      if (id === 'open') {
        if (!f.sterilized) return msg('还没灭菌完成，不能开舱！', 'bad');
        if (f.opened) return msg('已经开舱取出了。', '');
        auto.doorClosed = false; auto.loaded = false; auto.set = false; auto.steam = false; f.opened = true;
        dish.hidden = false; dish.x = 0.40; dish.z = 0.16; dish.data.colonies = 0; dish.data.sterilized = true; dish.label = '已灭菌培养物';
        return msg('压力表指针已归零，打开密封门取出培养物：微生物及芽孢已被彻底杀灭，培养物按生物废弃物处置。', 'ok');
      }
      return null;
    },
    drop: function (S, src, dst) { if (dst && dst.uid === 'auto' && src.uid === 'wdish') { var r = this.act(S, src, 'load'); r.handled = true; return r; } return null; },
    tick: function (S, now) {
      var f = S.flags, auto = K.obj(S, 'auto').data;
      if (f.running && now >= f.runUntil) {
        f.running = false; f.sterilized = true; auto.running = false; auto.steam = false;
        return { msg: '保压灭菌结束（121 ℃、0.1 MPa、20 min）：高温高压水蒸气使微生物蛋白质变性，包括芽孢也被杀灭。等压力表归零后开舱。', tone: 'ok' };
      }
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 'auto') { var f = S.flags, d = obj.data; return f.running ? '121 ℃ · 0.1 MPa' : (f.sterilized ? (f.opened ? '已开舱' : '灭菌完成') : (d.doorClosed ? '门已锁紧' : (f.loaded ? '已装锅' : ''))); }
      if (obj.uid === 'wdish') return S.flags.opened ? '已灭菌' : '';
      return '';
    },
    readouts: function (S) {
      var f = S.flags, d = K.obj(S, 'auto').data;
      return [{ label: '装载', value: f.loaded ? (f.opened ? '已取出' : '培养物在锅内') : '未装入' }, { label: '密封门', value: d.doorClosed ? '关闭锁紧' : '开启' }, { label: '设定条件', value: f.set ? '121 ℃ / 20 min' : '未设定' }, { label: '状态', value: f.running ? '升温升压 · 保压灭菌中' : (f.sterilized ? (f.opened ? '完成，已取物' : '灭菌完成，待泄压') : '待机') }];
    },
    result: function (S) {
      if (!(S.flags.sterilized && S.flags.opened)) return null;
      return { ok: true, title: '高压蒸汽灭菌完成 · 121 ℃ / 20 min', lines: ['条件：温度 121 ℃、压力约 0.1 MPa、时间 20 min（高压蒸汽灭菌锅）。', '原理：高温高压水蒸气使微生物蛋白质变性、核酸降解，能杀灭包括芽孢在内的所有微生物。', '操作要点：先装锅、关门锁紧、再设定启动；必须等压力自然归零后再开舱，防止蒸汽灼伤。', '培养物已灭菌，仍按生物废弃物处置。'], exp: '高压蒸汽灭菌', sum: '培养物装入灭菌锅，121 ℃ / 20 min、0.1 MPa 保压灭菌，压力归零后开舱；培养物按生物废弃物处置。' };
    }
  });
})();
