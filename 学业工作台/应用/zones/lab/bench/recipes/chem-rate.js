
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function nowSec() { return Date.now() / 1000; }
  function acidTo(S, src, dst) {
    var f = S.flags;
    if (dst.uid === 't2' && !f.t2bath) return msg('先把 2 号试管放入 60℃ 恒温水浴锅预热，再滴加稀硫酸；否则无法与 1 号形成温度对照。', 'warn');
    if (dst.uid === 't1') {
      if (f.t1done) return msg('1 号试管已经加入稀硫酸，浅黄色浑浊已出现（8.0 s）。', 'warn');
      f.t1done = true; f.t1t = 8.0;
      K.lvl(dst.data, 0.42, 0.6); K.tint(dst.data, 'liquid', [242, 232, 170], 2.0); dst.data.turbid = true; dst.data.turbidColor = [244, 234, 170]; dst.data.turbidAt = nowSec(); dst.data.turbidDur = 1.9;
      dst.data.precipFrom = [234, 226, 188]; dst.data.precip = [236, 214, 92]; K.grow(dst.data, 'precip', 2.1);
      S.stopwatch.data.seconds = 8.0; S.stopwatch.data.running = false; K.fx(S, 2.5);
      K.home(src);
      var r = msg('向 1 号试管（0.10 mol/L Na₂S₂O₃，25℃）加入 2 mL 0.10 mol/L 稀硫酸并同时按下秒表：约 8.0 s 后溶液出现浅黄色浑浊（析出硫沉淀）。', 'ok'); r.fxUid = 't1'; return r;
    }
    if (dst.uid === 't2') {
      if (f.t2done) return msg('2 号试管已经加入稀硫酸，60℃ 下 2.5 s 即出现浑浊。', 'warn');
      f.t2done = true; f.t2t = 2.5;
      var bt = K.obj(S, 'bath').data; K.tween(bt, 'tubeColor', [242, 232, 176], 1.7); bt.turbid = true; bt.turbidColor = [244, 234, 170]; bt.turbidAt = nowSec(); bt.turbidDur = 1.7;
      S.stopwatch.data.seconds = 2.5; S.stopwatch.data.running = false; K.fx(S, 2.3);
      K.home(src);
      var r2 = msg('向 2 号试管（已在 60℃ 水浴中预热）加入稀硫酸并计时：仅约 2.5 s 就出现浅黄色浑浊，明显快于 1 号。', 'ok'); r2.fxUid = 'bath'; return r2;
    }
    if (dst.uid === 't3') {
      if (f.t3done) return msg('3 号试管已经加入稀硫酸，约 16.0 s 才出现浑浊。', 'warn');
      f.t3done = true; f.t3t = 16.0;
      K.lvl(dst.data, 0.42, 0.6); K.tint(dst.data, 'liquid', [242, 232, 170], 2.2); dst.data.turbid = true; dst.data.turbidColor = [244, 234, 170]; dst.data.turbidAt = nowSec(); dst.data.turbidDur = 2.3;
      dst.data.precipFrom = [234, 226, 188]; dst.data.precip = [236, 214, 92]; K.grow(dst.data, 'precip', 2.5);
      S.stopwatch.data.seconds = 16.0; S.stopwatch.data.running = false; K.fx(S, 3.0);
      K.home(src);
      var r3 = msg('向 3 号试管（0.05 mol/L Na₂S₂O₃，25℃）加入稀硫酸并计时：约 16.0 s 才出现浅黄色浑浊，明显慢于 1 号。', 'ok'); r3.fxUid = 't3'; return r3;
    }
    return msg('稀硫酸用于与 Na₂S₂O₃ 溶液反应，应滴入 1、2、3 号试管之一。', 'warn');
  }
  function putT2Bath(S) {
    var f = S.flags, t2 = K.obj(S, 't2'), bath = K.obj(S, 'bath');
    if (f.t2bath) return msg('2 号试管已经在 60℃ 恒温水浴中预热。', 'warn');
    if (f.t2done) return msg('2 号试管已经反应完，不必再放入水浴。', 'warn');
    t2.hidden = true; t2.x = bath.x; t2.z = bath.z;
    bath.data.running = true; bath.data.temp = 60; bath.data.bubbles = false; K.tween(bath.data, 'tubeColor', [206, 224, 228], 1.2); delete bath.data.turbid; delete bath.data.turbidAt; delete bath.data.turbidDur;
    bath.data.noTubes = false; bath.data.tubeCount = 1;
    f.t2bath = true; K.fx(S, 1.5);
    var r = msg('把 2 号试管放入 60℃ 恒温水浴锅预热，使管内 Na₂S₂O₃ 溶液达到 60℃ 后再加酸。', 'ok'); r.fxUid = 'bath'; return r;
  }

  K.add({
    id: 'chem-bench-rate', station: 'bench', subject: 'chem', title: '探究温度、浓度对化学反应速率的影响（Na₂S₂O₃ 与稀硫酸）',
    goal: '用 3 支盛有 Na₂S₂O₃ 溶液的试管和秒表做对照：1 号与 2 号浓度相同、温度不同，1 号与 3 号温度相同、浓度不同；比较出现浅黄色浑浊所需时间，归纳温度、浓度对反应速率的影响。',
    note: ['3 支试管已各盛 2 mL Na₂S₂O₃ 溶液：1 号 0.10 mol/L（25℃）、2 号 0.10 mol/L（待放入 60℃ 水浴）、3 号 0.05 mol/L（25℃）。', '把 2 号试管拖到 60℃ 恒温水浴锅上松手预热，再依次向 1、2、3 号试管滴入 2 mL 0.10 mol/L 稀硫酸；向水浴中的 2 号试管加酸时，把滴瓶拖到水浴锅上即可。', '每次加酸后立即计时（拖稀硫酸滴瓶到试管上，秒表自动记下出现浑浊的时间）：1 号 8.0 s、2 号 2.5 s、3 号 16.0 s。', '反应：Na₂S₂O₃ + H₂SO₄ → Na₂SO₄ + SO₂↑ + S↓ + H₂O；析出的淡黄色硫使溶液变浑浊，从正上方观察、以试管后白纸作衬底更易判断。'],
    safety: ['稀硫酸有腐蚀性，Na₂S₂O₃ 溶液有刺激性，戴护目镜；若溅到皮肤立即用大量水冲洗。', '反应生成少量有刺激性气味的 SO₂，实验在通风处进行，试管口不要对着人；60℃ 水浴防烫伤。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '三孔试管架', x: -0.58, z: -0.10, fixed: true, data: {} });
      K.mk(S, { uid: 't1', model: 'testTube', label: '1号试管', x: -0.67, z: -0.10, data: { level: 0.38, liquidColor: [212, 234, 240], turbid: false } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '2号试管', x: -0.58, z: -0.10, data: { level: 0.38, liquidColor: [212, 234, 240], turbid: false } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '3号试管', x: -0.49, z: -0.10, data: { level: 0.38, liquidColor: [212, 234, 240], turbid: false } });
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '水浴锅', x: 0.02, z: -0.08, fixed: true, data: { running: true, temp: 60, tubeColor: [206, 224, 228], bubbles: false, noTubes: true, tubeCount: 0 } });
      K.mk(S, { uid: 'acid', model: 'dropperBottle', label: '稀硫酸', x: 0.38, z: -0.12, data: { color: [226, 234, 238], glass: 'clear', level: 0.58, tagColor: [198, 76, 62] } });
      K.mk(S, { uid: 'watch', model: 'stopwatch', label: '秒表', x: 0.58, z: 0.10, data: { seconds: 0, max: 20, running: false } });
      S.stopwatch = S.objs[S.objs.length - 1];
      S.flags = { t2bath: false, t1done: false, t2done: false, t3done: false, t1t: 0, t2t: 0, t3t: 0 };
    },
    steps: [
      { text: '把 2 号试管放入 60℃ 恒温水浴锅预热', hint: '把 2 号试管拖到恒温水浴锅上松手（或选中水浴锅点“放入 2 号试管并预热”）；与 1 号形成温度对照。', target: function (S) { return S.flags.t2bath ? null : 't2'; }, done: function (S) { return !!S.flags.t2bath; } },
      { text: '向 1 号试管加入稀硫酸并开始计时（25℃、0.10 mol/L）', hint: '把稀硫酸滴瓶拖到 1 号试管上方松手；观察从加酸到出现浅黄色浑浊的时间。', target: function (S) { return S.flags.t2bath && !S.flags.t1done ? 'acid' : null; }, done: function (S) { return !!S.flags.t1done; } },
      { text: '向 2 号试管（60℃ 水浴）加入稀硫酸并计时', hint: '把稀硫酸滴瓶拖到恒温水浴锅上（2 号试管在水浴中）松手，或选中稀硫酸滴瓶点“滴入 2 号试管（60℃）”；与 1 号比较。', target: function (S) { return S.flags.t1done && !S.flags.t2done ? 'acid' : null; }, done: function (S) { return !!S.flags.t2done; } },
      { text: '向 3 号试管（0.05 mol/L Na₂S₂O₃）加入稀硫酸并计时', hint: '把稀硫酸滴瓶拖到 3 号试管上方松手；与 1 号比较浓度对速率的影响。', target: function (S) { return S.flags.t2done && !S.flags.t3done ? 'acid' : null; }, done: function (S) { return !!S.flags.t3done; } },
      { text: '比较三次出现浑浊的时间，归纳温度、浓度对速率的影响并记入记录本', hint: '右栏对照三次时间：2号 2.5 s ＜ 1号 8.0 s ＜ 3号 16.0 s；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'acid') {
        var label = '滴入 1 号试管（25℃）', hint = '与 2 号形成温度对照、与 3 号形成浓度对照', disabled = !!f.t1done;
        if (f.t1done && !f.t2done) { label = '滴入 2 号试管（60℃）'; hint = '与 1 号浓度相同、温度不同'; disabled = !f.t2bath; }
        else if (f.t1done && f.t2done && !f.t3done) { label = '滴入 3 号试管（0.05 mol/L）'; hint = '与 1 号温度相同、浓度不同'; disabled = false; }
        else if (f.t1done && f.t2bath && !f.t2done) { label = '滴入 2 号试管（60℃）'; hint = '与 1 号浓度相同、温度不同'; disabled = false; }
        if (f.t3done) return [{ id: 'done', label: '三次反应均已完成（秒表保留最后一次读数）', disabled: true }];
        return [{ id: 'drop', label: label, primary: !disabled, disabled: disabled, hint: hint }];
      }
      if (obj.uid === 'bath') {
        if (f.t2bath) return [];
        return [{ id: 'put', label: '放入 2 号试管并预热至 60℃', primary: true }];
      }
      if (obj.uid === 'watch') return [{ id: 'reset', label: '秒表归零（0.0 s）', hint: '每次加酸时自动计时；已测得的时间同时保存在实验读数中' }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags;
      if (obj.uid === 'bath' && id === 'put') return putT2Bath(S);
      if (obj.uid === 'acid' && id === 'drop') {
        if (!f.t1done) return acidTo(S, obj, K.obj(S, 't1'));
        if (!f.t2done) { if (!f.t2bath) return msg('先把 2 号试管放入 60℃ 水浴预热。', 'warn'); return acidTo(S, obj, K.obj(S, 't2')); }
        if (!f.t3done) return acidTo(S, obj, K.obj(S, 't3'));
        return msg('三次反应均已完成，直接比较读数并记入记录本。', '');
      }
      if (obj.uid === 'watch' && id === 'reset') {
        obj.data.seconds = 0; obj.data.running = false;
        return msg('秒表已归零。再次加酸时会重新计时；已测得的时间仍保留在实验读数中。', '');
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.model === 'testTube' && dst.model === 'waterBath') {
        if (src.uid !== 't2') return { handled: false, msg: '只需把 2 号试管放入 60℃ 水浴；1 号、3 号保持在室温作对照。', tone: 'warn' };
        var r = putT2Bath(S); return { handled: r.tone === 'ok', msg: r.msg, tone: r.tone || '' };
      }
      if (src.uid === 'acid' && (dst.uid === 't1' || dst.uid === 't2' || dst.uid === 't3')) {
        if (dst.uid === 't2' && !S.flags.t2bath) return { handled: false, msg: '先把 2 号试管放入 60℃ 恒温水浴锅预热，再滴加稀硫酸。', tone: 'warn' };
        if (dst.uid === 't2' && !S.flags.t1done) return { handled: false, msg: '先用 1 号试管（25℃）做常温对照，再向 60℃ 的 2 号试管加酸。', tone: 'warn' };
        var r2 = acidTo(S, src, dst); return { handled: r2.tone === 'ok', msg: r2.msg, tone: r2.tone || '' };
      }
      if (src.uid === 'acid' && dst.uid === 'bath') {
        if (!S.flags.t2bath) return { handled: false, msg: '先把 2 号试管拖入 60℃ 恒温水浴锅预热，再滴加稀硫酸。', tone: 'warn' };
        if (!S.flags.t1done) return { handled: false, msg: '先用 1 号试管（25℃）做常温对照，再向水浴中的 2 号试管加酸。', tone: 'warn' };
        if (S.flags.t2done) return { handled: false, msg: '2 号试管已经加过稀硫酸并出现浑浊（2.5 s）。', tone: 'warn' };
        var rb = acidTo(S, src, K.obj(S, 't2')); return { handled: rb.tone === 'ok', msg: rb.msg, tone: rb.tone || '' };
      }
      if (src.uid === 'acid' && dst.uid === 'watch') return { handled: false, msg: '秒表不用加试剂；加酸时它会自动记录出现浑浊的时间。', tone: 'warn' };
      if (src.model === 'testTube' && dst.uid === 'rack') { K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架孔位。' }; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 't1') return f.t1done ? '25℃ · 8.0 s 浑浊' : '25℃ · 0.10 mol/L';
      if (obj.uid === 't2') return f.t2done ? '60℃ · 2.5 s 浑浊' : f.t2bath ? '60℃ · 预热中' : '60℃ · 待入水浴';
      if (obj.uid === 't3') return f.t3done ? '25℃ · 16.0 s 浑浊' : '25℃ · 0.05 mol/L';
      if (obj.uid === 'watch') return (obj.data.seconds || 0).toFixed(1) + ' s';
      if (obj.uid === 'bath') return f.t2done ? '60℃ · 2号 2.5 s' : f.t2bath ? '60℃ · 2号预热' : '60℃ 恒温';
      if (obj.uid === 'acid') return f.t3done ? '已用完' : '0.10 mol/L';
      if (obj.uid === 'rack') return '3 支试管';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.t1done) out.push({ uid: 't1', text: '1号（25℃）：8.0 s 出现浑浊', tone: '' });
      if (f.t2done) out.push({ uid: 'bath', text: '2号（60℃）：2.5 s 出现浑浊 · 最快', tone: 'ok' });
      if (f.t3done) out.push({ uid: 't3', text: '3号：16.0 s 出现浑浊（最慢）', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '1号（0.10 mol/L，25℃）浑浊时间', value: f.t1done ? f.t1t.toFixed(1) + ' s' : '—' },
        { label: '2号（0.10 mol/L，60℃）浑浊时间', value: f.t2done ? f.t2t.toFixed(1) + ' s' : '—' },
        { label: '3号（0.05 mol/L，25℃）浑浊时间', value: f.t3done ? f.t3t.toFixed(1) + ' s' : '—' },
        { label: '温度对速率的影响（1 号 vs 2 号）', value: f.t1done && f.t2done ? '60℃ 用时更短 → 升温，反应速率加快' : '—' },
        { label: '浓度对速率的影响（1 号 vs 3 号）', value: f.t1done && f.t3done ? '0.10 mol/L 用时更短 → 增大浓度，反应速率加快' : '—' },
        { label: '反应原理', value: 'Na₂S₂O₃ + H₂SO₄ → Na₂SO₄ + SO₂↑ + S↓ + H₂O' }
      ];
    },
    result: function (S) {
      var f = S.flags; if (!(f.t1done && f.t2done && f.t3done)) return null;
      return {
        ok: true,
        title: '温度、浓度对化学反应速率的影响 · Na₂S₂O₃ 与稀硫酸',
        lines: [
          '三支试管加入稀硫酸后均出现浅黄色浑浊（析出淡黄色硫沉淀）：Na₂S₂O₃ + H₂SO₄ → Na₂SO₄ + SO₂↑ + S↓ + H₂O。',
          '温度对照：1 号（0.10 mol/L，25℃）约 8.0 s 出现浑浊，2 号（0.10 mol/L，60℃ 水浴）约 2.5 s 出现浑浊。其他条件相同时，升高温度，活化分子百分数增大，有效碰撞增多，反应速率加快。',
          '浓度对照：1 号（0.10 mol/L，25℃）约 8.0 s，3 号（0.05 mol/L，25℃）约 16.0 s。其他条件相同时，增大反应物浓度，单位体积内活化分子数增多，有效碰撞增多，反应速率加快。',
          '结论：出现浑浊的时间 2 号（2.5 s）＜1 号（8.0 s）＜3 号（16.0 s）；升高温度、增大反应物浓度都能加快化学反应速率。'
        ],
        exp: '温度、浓度对化学反应速率的影响（Na₂S₂O₃ + H₂SO₄）',
        sum: '出现浑浊时间：2号（60℃）2.5 s ＜ 1号（25℃，0.10 mol/L）8.0 s ＜ 3号（25℃，0.05 mol/L）16.0 s；升温、增大反应物浓度均使反应速率加快。'
      };
    }
  });
})();
