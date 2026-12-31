
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function placed(S) { return K.near(K.obj(S, 'flask'), K.obj(S, 'stand'), 0.14); }
  function nowSec() { return Date.now() / 1000; }
  function dropAt(S, mode, count, dur) { var b = K.obj(S, 'burette').data; b.dripAt = nowSec(); b.dripMode = mode || 'fast'; b.dripCount = count || 1; b.dripDur = dur || (mode === 'half' ? 1.3 : 1.2); }
  function cHcl(v) { return 0.1000 * v / 20.00; }
  function addIndicator(S, bottle) {
    var f = S.flags;
    if (f.indicator) return msg('锥形瓶中已经滴加了 2 滴酚酞指示剂，溶液仍为无色。', 'warn');
    f.indicator = true;
    var fl = K.obj(S, 'flask'); fl.data.drops = 2; K.lvl(fl.data, 0.4, 0.6); if (bottle) { bottle.data.dripAt = nowSec(); bottle.data.dripDur = 0.9; K.home(bottle); } K.fx(S, 1.2);
    return msg('向锥形瓶中滴加 2 滴酚酞指示剂，振荡：溶液无色（酚酞在酸性、中性溶液中无色）。', 'ok');
  }
  function placeFlask(S, flask) {
    var st = K.obj(S, 'stand');
    flask.x = st.x; flask.z = st.z;
    var f = S.flags;
    if (!f.placedOnce) { f.placedOnce = true; return msg('把锥形瓶放到滴定台上，瓶口正对碱式滴定管尖嘴下方；底座白瓷板便于观察颜色变化。', 'ok'); }
    return msg('锥形瓶已就位在滴定管尖嘴下方。', 'ok');
  }
  function addTitrant(S, kind) {
    var f = S.flags, B = K.obj(S, 'burette'), fl = K.obj(S, 'flask');
    if (!f.checked) return msg('先检查碱式滴定管是否漏液，并用标准液润洗 2–3 次。', 'warn');
    if (!f.zeroed) return msg('先装入 0.1000 mol/L NaOH 标准液、排尽尖嘴气泡并调零。', 'warn');
    if (!placed(S)) return msg('先把锥形瓶拖到滴定台上、滴定管尖嘴正下方，再开始滴定。', 'warn');
    if (!f.indicator) return msg('锥形瓶里还没有加指示剂：先滴加 2 滴酚酞，否则无法判断滴定终点。', 'warn');
    if (f.endpoint) return msg('已经到达滴定终点（浅粉红色半分钟不褪色），读数 20.04 mL；直接记录结果即可。', 'warn');
    if (kind === 'fast') {
      if (f.v >= 19) return msg('读数已接近 19.00 mL，请改用缓慢逐滴加入。', 'warn');
      f.v = 19.00; B.data.reading = f.v; B.data.bubble = false; dropAt(S, 'fast', 6, 1.15); fl.data.swirlAt = nowSec(); fl.data.swirlDur = 1.4; K.fx(S, 1.8);
      return msg('逐滴加入 NaOH 并不断振荡锥形瓶：滴定管读数 19.00 mL，溶液仍为无色。已接近终点，改为缓慢逐滴加入。', 'ok');
    }
    if (kind === 'slow') {
      if (f.v < 19) return msg('还没到 19.00 mL，先逐滴加入至接近终点。', 'warn');
      if (f.v >= 20) return msg('读数已到 20.00 mL，请改用半滴加入精调终点。', 'warn');
      f.v = Math.round((f.v + 0.25) * 100) / 100; B.data.reading = f.v; dropAt(S, 'slow', 5, 1.1); fl.data.swirlAt = nowSec(); fl.data.swirlDur = 1.3; K.fx(S, 1.7);
      if (f.v >= 20) return msg('缓慢逐滴加入至 20.00 mL，溶液仍为无色；改用半滴加入，观察局部浅粉红色是否振荡后褪去。', 'ok');
      return msg('缓慢逐滴加入并振荡：读数 ' + f.v.toFixed(2) + ' mL，溶液仍为无色，接近终点。', 'ok');
    }
    if (kind === 'half') {
      if (f.v < 20) return msg('读数还不到 20.00 mL，先用缓慢逐滴加入；接近 20.00 mL 后再改用半滴精调。', 'warn');
      f.v = 20.04; f.endpoint = true; B.data.reading = f.v; dropAt(S, 'half', 1, 1.3);
      var tm = nowSec();
      K.tint(fl.data, 'liquid', [242, 184, 198], 1.9); K.lvl(fl.data, 0.44, 0.8); fl.data.drops = 2;
      fl.data.plumeAt = tm; fl.data.plumeColor = [242, 150, 188]; fl.data.plumeDur = 1.9;
      fl.data.swirlAt = tm; fl.data.swirlDur = 1.7; K.fx(S, 2.5);
      var r = msg('半滴加入：溶液由无色逐渐变为浅粉红色，振荡后全瓶颜色均匀，30 s 内不褪色——到达滴定终点！终点读数 20.04 mL，消耗 NaOH 标准液 20.04 mL。', 'ok');
      r.fxUid = 'flask'; return r;
    }
    return null;
  }

  K.add({
    id: 'chem-bench-titration', station: 'bench', subject: 'chem', title: '酸碱中和滴定（0.1000 mol/L NaOH 滴定盐酸）',
    goal: '用 0.1000 mol/L NaOH 标准液滴定 20.00 mL 未知浓度盐酸：检查润洗滴定管、装液排气调零、滴加酚酞，逐滴加 NaOH 至浅粉红色半分钟不褪色，记录终点读数并计算 c(HCl)。',
    note: ['碱式滴定管用于盛放 NaOH 溶液（碱会腐蚀玻璃活塞）；使用前先检查是否漏液，再用标准液润洗 2–3 次。', '装液至 0 刻度以上，挤压玻璃珠排尽尖嘴气泡，调零并记录初读数 0.00 mL；读数读到 0.01 mL。', '锥形瓶盛 20.00 mL 待测盐酸，滴加 2 滴酚酞后溶液无色；锥形瓶不能用待测液润洗，否则 c(HCl) 偏高。', '滴定：先较快逐滴加入至 19.00 mL，接近终点改为缓慢逐滴，最后半滴加入；溶液由无色变为浅粉红色且 30 s 内不褪色即终点。'],
    safety: ['NaOH 和盐酸有腐蚀性，戴护目镜和手套，避免溅到皮肤和眼睛；若不慎沾到立即用大量水冲洗。', '滴定管尖端不能对着人；滴定过程中锥形瓶口不要对着自己或他人，边滴边振荡。'],
    setup: function (S) {
      K.mk(S, { uid: 'stand', model: 'titrationStand', label: '滴定台', x: -0.34, z: -0.04, fixed: true, data: {} });
      K.mk(S, { uid: 'burette', model: 'burette', label: '碱式滴定管', x: -0.34, z: -0.04, fixed: true, data: { reading: 0, bubble: true } });
      K.mk(S, { uid: 'flask', model: 'erlenmeyerFlask', label: '锥形瓶（盐酸）', x: 0.10, z: 0.06, data: { level: 0.36, liquidColor: [206, 230, 238], drops: 0 } });
      K.mk(S, { uid: 'phenol', model: 'dropperBottle', label: '酚酞指示剂', x: 0.42, z: -0.12, data: { color: [240, 226, 220], glass: 'clear', level: 0.5, tagColor: [208, 72, 74] } });
      S.flags = { checked: false, zeroed: false, indicator: false, v: 0, endpoint: false, placedOnce: false };
    },
    steps: [
      { text: '把锥形瓶拖到滴定台上（滴定管尖嘴下方）', hint: '把锥形瓶拖到滴定台底座中央松手；白瓷板衬底便于观察颜色。', target: function (S) { return placed(S) ? null : 'flask'; }, done: function (S) { return placed(S); } },
      { text: '检查碱式滴定管是否漏液并润洗', hint: '选中滴定管，点“检查漏液并用标准液润洗 2–3 次”。', target: function (S) { return S.flags.checked ? null : 'burette'; }, done: function (S) { return !!S.flags.checked; } },
      { text: '装入 NaOH 标准液、排气泡并调零', hint: '选中滴定管，点“装液、排气泡并调零”；初读数记为 0.00 mL。', target: function (S) { return S.flags.checked && !S.flags.zeroed ? 'burette' : null; }, done: function (S) { return !!S.flags.zeroed; } },
      { text: '向锥形瓶滴加 2 滴酚酞指示剂', hint: '把酚酞滴瓶拖到锥形瓶上（或选中滴瓶点“滴加 2 滴酚酞”）；溶液仍无色。', target: function (S) { return S.flags.zeroed && !S.flags.indicator ? 'phenol' : null; }, done: function (S) { return !!S.flags.indicator; } },
      { text: '逐滴加入 NaOH，接近终点改半滴，直至浅粉红色半分钟不褪色', hint: '选中滴定管：先点“逐滴加入至 19.00 mL”，再连续点“缓慢逐滴加入（+0.25 mL）”至 20.00 mL，最后点“半滴加入（+0.04 mL）”。', target: function (S) { var f = S.flags; return f.indicator && !f.endpoint ? 'burette' : null; }, done: function (S) { return !!S.flags.endpoint; } },
      { text: '记录终点读数、计算 c(HCl) 并记入记录本', hint: '右栏显示消耗 NaOH 20.04 mL 与 c(HCl)=0.1002 mol/L；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'burette') {
        if (!f.checked) return [{ id: 'check', label: '检查漏液并用标准液润洗 2–3 次', primary: true }];
        if (!f.zeroed) return [{ id: 'zero', label: '装液、排气泡并调零（初读数 0.00 mL）', primary: true }];
        if (f.endpoint) return [{ id: 'done', label: '已到滴定终点（读数 20.04 mL）', disabled: true }];
        if (f.v < 19) return [{ id: 'fast', label: '逐滴加入 NaOH（边滴边振荡，至 19.00 mL）', primary: true, hint: '此时溶液仍无色；接近终点后改为缓慢加入' }];
        if (f.v < 20) return [{ id: 'slow', label: '缓慢逐滴加入（+0.25 mL）', primary: true, hint: '每加一次都要振荡锥形瓶，观察颜色' }];
        return [{ id: 'half', label: '半滴加入（+0.04 mL，靠壁靠入）', primary: true, hint: '让半滴溶液沿瓶壁流入，振荡后观察浅粉红色是否褪去' }];
      }
      if (obj.uid === 'phenol') return [{ id: 'drop', label: '滴加 2 滴酚酞指示剂', primary: !f.indicator, disabled: !!f.indicator }];
      if (obj.uid === 'flask') {
        var out = [];
        if (!placed(S)) out.push({ id: 'place', label: '放到滴定台（滴定管尖嘴下方）', primary: true });
        out.push({ id: 'swirl', label: '振荡摇匀（观察颜色）' });
        return out;
      }
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags;
      if (obj.uid === 'burette') {
        if (id === 'check') { f.checked = true; return msg('检查碱式滴定管：装水静置 2 min，尖嘴不漏液；用 0.1000 mol/L NaOH 标准液润洗 2–3 次，洗去管内残留水。', 'ok'); }
        if (id === 'zero') {
          if (!f.checked) return msg('先检查漏液并润洗滴定管。', 'warn');
          f.zeroed = true; f.v = 0; obj.data.reading = 0; obj.data.bubble = false;
          return msg('装入 0.1000 mol/L NaOH 标准液至 0 刻度以上，挤压玻璃珠排尽尖嘴气泡，调零：初读数 0.00 mL。', 'ok');
        }
        if (id === 'fast') return addTitrant(S, 'fast');
        if (id === 'slow') return addTitrant(S, 'slow');
        if (id === 'half') return addTitrant(S, 'half');
        if (id === 'done') return msg('已到滴定终点：溶液浅粉红色且 30 s 内不褪色，终点读数 20.04 mL。', '');
      }
      if (obj.uid === 'phenol' && id === 'drop') return addIndicator(S, obj);
      if (obj.uid === 'flask' && id === 'place') {
        if (placed(S)) return msg('锥形瓶已在滴定台上、滴定管尖嘴正下方。', '');
        var fl = K.obj(S, 'flask'); fl.x = K.obj(S, 'stand').x; fl.z = K.obj(S, 'stand').z;
        return placeFlask(S, fl);
      }
      if (obj.uid === 'flask' && id === 'swirl') {
        var fd = K.obj(S, 'flask').data; fd.swirlAt = nowSec(); fd.swirlDur = 1.5; K.fx(S, 1.8);
        if (f.endpoint) return msg('振荡后溶液呈均匀浅粉红色，30 s 内不褪色，终点判断可靠。', 'ok');
        return msg(f.indicator ? '振荡摇匀：溶液仍为无色澄清，继续滴加 NaOH。' : '振荡摇匀：溶液无色澄清；还未加酚酞指示剂。', '');
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.uid === 'flask' && (dst.uid === 'stand' || dst.uid === 'burette' || dst.model === 'titrationStand' || dst.model === 'burette')) {
        var r = placeFlask(S, src); r.handled = true; return r;
      }
      if (src.uid === 'phenol' && dst.uid === 'flask') {
        var r2 = addIndicator(S, src); return { handled: r2.tone === 'ok', msg: r2.msg, tone: r2.tone || '' };
      }
      if (src.uid === 'flask' && dst.uid === 'phenol') return { handled: false, msg: '把酚酞滴瓶拖到锥形瓶上方，而不是反过来。', tone: 'warn' };
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'burette') return f.endpoint ? '终点 20.04 mL' : !f.checked ? '待检查润洗' : !f.zeroed ? '已润洗 · 待装液调零' : '读数 ' + f.v.toFixed(2) + ' mL';
      if (obj.uid === 'flask') return f.endpoint ? '浅粉红色 · 终点' : !placed(S) ? '待放到滴定台' : f.indicator ? '已加酚酞 · 无色' : '20.00 mL 盐酸';
      if (obj.uid === 'phenol') return f.indicator ? '已滴 2 滴' : '';
      if (obj.uid === 'stand') return placed(S) ? '锥形瓶已就位' : '待放锥形瓶';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.endpoint) {
        out.push({ uid: 'flask', text: '溶液变浅粉红色 · 30 s 不褪色（滴定终点）', tone: 'ok' });
        out.push({ uid: 'burette', text: '尖嘴无气泡 · 终点读数 20.04 mL', tone: 'ok' });
      } else if (f.indicator && f.zeroed && f.v >= 19) {
        out.push({ uid: 'flask', text: '仍为无色 · 接近终点（' + f.v.toFixed(2) + ' mL）', tone: '' });
        out.push({ uid: 'burette', text: '读数 ' + f.v.toFixed(2) + ' mL', tone: '' });
      }
      return out;
    },
    readouts: function (S) {
      var f = S.flags, c = f.endpoint ? cHcl(f.v) : null;
      return [
        { label: '初读数', value: f.zeroed ? '0.00 mL' : '未调零' },
        { label: '碱式滴定管读数', value: f.zeroed ? f.v.toFixed(2) + ' mL' : '—' },
        { label: '消耗 NaOH 标准液', value: f.zeroed ? f.v.toFixed(2) + ' mL' : '—' },
        { label: '锥形瓶溶液颜色', value: f.endpoint ? '浅粉红色（30 s 不褪色）' : f.indicator ? '无色' : '无色（未加酚酞）' },
        { label: 'c(HCl)', value: c == null ? '—' : c.toFixed(4) + ' mol/L' },
        { label: '计算式', value: 'c(HCl) = c(NaOH)·V(NaOH) / V(HCl)' }
      ];
    },
    result: function (S) {
      var f = S.flags; if (!f.endpoint) return null;
      var c = cHcl(f.v), err = (c - 0.1000) / 0.1000 * 100;
      return {
        ok: true,
        title: '酸碱中和滴定 · NaOH 标准液滴定盐酸',
        lines: [
          '滴定终点：溶液由无色变为浅粉红色，振荡后颜色均匀，30 s 内不褪色；终点读数 20.04 mL，初读数 0.00 mL。',
          '消耗 NaOH 标准液：V(NaOH) = 20.04 mL − 0.00 mL = 20.04 mL。',
          'n(NaOH) = c·V = 0.1000 mol/L × 20.04×10⁻³ L = 2.004×10⁻³ mol；由 HCl + NaOH → NaCl + H₂O 得 n(HCl) = n(NaOH)。',
          'c(HCl) = 2.004×10⁻³ mol ÷ 20.00×10⁻³ L = 0.1002 mol/L。',
          '与标准值 0.1000 mol/L 相比，相对误差 = (0.1002−0.1000)/0.1000 × 100% = +0.2%，在滴定分析允许误差范围内（半滴加入使终点恰好略过量）。'
        ],
        exp: '酸碱中和滴定（NaOH 标准液滴定盐酸）',
        sum: 'V(NaOH)=20.04 mL，c(HCl)=0.1002 mol/L，相对误差 +0.2%；酚酞由无色变浅粉红色且半分钟不褪色即到达滴定终点。'
      };
    }
  });
})();
