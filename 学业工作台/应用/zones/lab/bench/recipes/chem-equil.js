
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var TUBE_TEXT = {
    t1: ['橙红色·对照', '浅黄+红褐沉淀'],
    t2: ['橙红色·待加 FeCl₃', '暗红色·加深'],
    t3: ['橙红色·待加 KSCN', '深红色·加深']
  };
  K.add({
    id: 'chem-bench-equilibrium', station: 'bench', subject: 'chem', title: '浓度对化学平衡的影响（Fe³⁺–SCN⁻）',
    goal: '在试管架上用 3 支试管做对照：向②号加 FeCl₃、向③号加 KSCN、向①号加 NaOH，观察颜色变化并判断平衡移动方向。',
    note: ['3 支试管已各盛 2 mL 平衡混合液：Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃（橙红色），①号为对照。', '把试剂瓶拖到对应试管上方松手：FeCl₃→②号、KSCN→③号、NaOH→①号；也可选中试剂瓶点“滴入②号试管”。', '增加反应物浓度，平衡向正反应方向移动，颜色加深；减少 Fe³⁺ 浓度（生成 Fe(OH)₃ 沉淀），平衡向逆反应方向移动，红色变浅。', '试管用完后可拖回试管架。'],
    safety: ['FeCl₃、KSCN、NaOH 溶液有刺激性，避免溅到皮肤和眼睛；护目镜戴好。', 'Fe(OH)₃ 与含 SCN⁻ 废液倒入指定废液桶，不要随意混合后久置。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '三孔试管架', x: -0.60, z: -0.12, fixed: true, data: {} });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号试管', x: -0.69, z: -0.12, data: { liquidColor: [202, 104, 54], level: 0.42, precip: null, gas: false } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号试管', x: -0.60, z: -0.12, data: { liquidColor: [202, 104, 54], level: 0.42, precip: null, gas: false } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号试管', x: -0.51, z: -0.12, data: { liquidColor: [202, 104, 54], level: 0.42, precip: null, gas: false } });
      K.mk(S, { uid: 'b_fecl3', model: 'reagentBottle', label: 'FeCl₃ 溶液', x: -0.22, z: -0.14, data: { color: [198, 122, 58], glass: 'amber', level: 0.72, cap: [182, 126, 48], tagColor: [186, 104, 40] } });
      K.mk(S, { uid: 'b_kscn', model: 'reagentBottle', label: 'KSCN 溶液', x: 0.04, z: -0.14, data: { color: [214, 232, 238], level: 0.68, cap: [96, 128, 170], tagColor: [74, 112, 158] } });
      K.mk(S, { uid: 'b_naoh', model: 'reagentBottle', label: 'NaOH 溶液', x: 0.30, z: -0.14, data: { color: [214, 232, 238], level: 0.76, cap: [80, 150, 124], tagColor: [58, 128, 102] } });
      K.mk(S, { uid: 'wash', model: 'washBottle', label: '蒸馏水洗瓶', x: 0.56, z: 0.10, data: {} });
      S.flags = { feAdded: false, kscnAdded: false, naohAdded: false };
    },
    steps: [
      { text: '向②号试管滴入 FeCl₃ 溶液（增大 Fe³⁺ 浓度）', hint: '拖 FeCl₃ 试剂瓶到②号试管上方松手；观察与①号对照的颜色。', target: function (S) { return S.flags.feAdded ? null : 'b_fecl3'; }, done: function (S) { return !!S.flags.feAdded; } },
      { text: '向③号试管滴入 KSCN 溶液（增大 SCN⁻ 浓度）', hint: '拖 KSCN 试剂瓶到③号试管上方松手；观察颜色变化。', target: function (S) { return S.flags.kscnAdded ? null : 'b_kscn'; }, done: function (S) { return !!S.flags.kscnAdded; } },
      { text: '向①号试管滴入 NaOH 溶液（减小 Fe³⁺ 浓度）', hint: '拖 NaOH 试剂瓶到①号试管上方松手；OH⁻ 与 Fe³⁺ 生成红褐色沉淀。', target: function (S) { return S.flags.naohAdded ? null : 'b_naoh'; }, done: function (S) { return !!S.flags.naohAdded; } },
      { text: '对比三支试管颜色，核对平衡移动结论并记入记录本', hint: '右栏对比三支试管的颜色与现象；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      if (obj.uid === 'b_fecl3') return [{ id: 'dropT2', label: '滴入②号试管', primary: !S.flags.feAdded, disabled: !!S.flags.feAdded }];
      if (obj.uid === 'b_kscn') return [{ id: 'dropT3', label: '滴入③号试管', primary: !S.flags.kscnAdded, disabled: !!S.flags.kscnAdded }];
      if (obj.uid === 'b_naoh') return [{ id: 'dropT1', label: '滴入①号试管', primary: !S.flags.naohAdded, disabled: !!S.flags.naohAdded }];
      if (obj.uid === 'wash') return [{ id: 'rinse', label: '蒸馏水冲洗滴管（本实验不需向试管加水）', hint: '加水稀释使 c(Fe³⁺)、c(SCN⁻)、c(Fe(SCN)₃) 均减小，Q>K，平衡向逆反应方向移动，红色变浅，不能作为增大浓度的对照' }];
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '把所有试管放回试管架', hint: '把移出台面的试管摆回架上的孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'dropT2') return applyReagent(S, K.obj(S, 'b_fecl3'), K.obj(S, 't2'));
      if (id === 'dropT3') return applyReagent(S, K.obj(S, 'b_kscn'), K.obj(S, 't3'));
      if (id === 'dropT1') return applyReagent(S, K.obj(S, 'b_naoh'), K.obj(S, 't1'));
      if (id === 'rinse') return msg('蒸馏水只用来冲洗滴管外壁；不要向试管里加蒸馏水。加水稀释后各离子浓度均减小，Q>K，平衡向逆反应方向移动（Fe(SCN)₃ 减少、红色变浅），不能替代“增大反应物浓度”的对照。继续按步骤加 FeCl₃、KSCN、NaOH。', 'warn');
      if (id === 'tidy') { ['t1', 't2', 't3'].forEach(function (u) { K.home(K.obj(S, u)); }); return msg('三支试管已放回试管架孔位。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.model === 'testTube' && dst.uid === 'rack') { K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架。' }; }
      if (dst.model === 'testTube' && src.uid === 'wash') { K.home(src); return { handled: true, msg: '不要向试管加蒸馏水：加水稀释后各离子浓度均减小，Q>K，平衡向逆反应方向移动（Fe(SCN)₃ 减少、红色变浅），不能作为增大反应物浓度的对照。', tone: 'warn' }; }
      if (dst.model === 'testTube' && src.model === 'reagentBottle') {
        var r = applyReagent(S, src, dst);
        return { handled: r.tone === 'ok' ? true : false, msg: r.msg, tone: r.tone || '' };
      }
      if (src.model === 'testTube' && dst.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；请把试剂分别滴入对应编号的试管。', tone: 'warn' };
      return null;
    },
    tag: function (S, obj) {
      if (obj.uid === 't1' || obj.uid === 't2' || obj.uid === 't3') {
        var done = (obj.uid === 't1' && S.flags.naohAdded) || (obj.uid === 't2' && S.flags.feAdded) || (obj.uid === 't3' && S.flags.kscnAdded);
        var tt = TUBE_TEXT[obj.uid];
        return done ? tt[1] : tt[0];
      }
      if (obj.uid === 'rack') return '3 支试管';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.feAdded) out.push({ uid: 't2', text: '暗红加深 · Fe(SCN)₃ 增多', tone: 'ok' });
      if (f.kscnAdded) out.push({ uid: 't3', text: '深红加深 · Fe(SCN)₃ 增多', tone: 'ok' });
      if (f.naohAdded) out.push({ uid: 't1', text: '红褐色 Fe(OH)₃ 沉淀 · 红色变浅', tone: 'warn' });
      if (f.feAdded && f.kscnAdded && f.naohAdded) out.push({ uid: 'rack', text: '对照：②③加深 / ①变浅', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      function col(uid, done, txt) { return { label: uid, value: (f[done] ? txt : '橙红色（未加试剂）') }; }
      return [
        { label: '①号试管（加 NaOH）', value: f.naohAdded ? '浅黄色 + 红褐色沉淀（红色变浅）' : '橙红色（对照）' },
        { label: '②号试管（加 FeCl₃）', value: f.feAdded ? '暗红色（颜色明显加深）' : '橙红色（待加 FeCl₃）' },
        { label: '③号试管（加 KSCN）', value: f.kscnAdded ? '深红色（颜色明显加深）' : '橙红色（待加 KSCN）' },
        { label: '②③ 平衡移动方向', value: f.feAdded || f.kscnAdded ? '增大反应物浓度 → 向正反应方向移动' : '—' },
        { label: '① 平衡移动方向', value: f.naohAdded ? '减小 Fe³⁺ 浓度 → 向逆反应方向移动' : '—' }
      ];
    },
    result: function (S) {
      var f = S.flags; if (!(f.feAdded && f.kscnAdded && f.naohAdded)) return null;
      return {
        ok: true,
        title: '勒夏特列原理验证 · 平衡向减弱改变的方向移动',
        lines: [
          '平衡：Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃（橙红色，Fe(SCN)₃ 浓度越大红色越深）。',
          '②号加 FeCl₃：c(Fe³⁺) 增大，平衡向正反应方向移动，Fe(SCN)₃ 增多，橙红色明显加深。',
          '③号加 KSCN：c(SCN⁻) 增大，平衡向正反应方向移动，Fe(SCN)₃ 增多，橙红色明显加深。',
          '①号加 NaOH：OH⁻ 与 Fe³⁺ 生成红褐色 Fe(OH)₃ 沉淀，c(Fe³⁺) 减小，平衡向逆反应方向移动，Fe(SCN)₃ 分解，红色变浅并出现红褐色沉淀。',
          '结论：增大反应物浓度（加 FeCl₃ 或 KSCN），平衡向正反应方向移动；减小反应物浓度（加 NaOH 消耗 Fe³⁺），平衡向逆反应方向移动。'
        ],
        exp: '浓度对化学平衡的影响',
        sum: 'Fe³⁺+3SCN⁻⇌Fe(SCN)₃；加 FeCl₃、KSCN 颜色加深（平衡正向移动），加 NaOH 生成红褐色沉淀、红色变浅（平衡逆向移动），符合勒夏特列原理。'
      };
    }
  });
  function applyReagent(S, src, dst) {
    var f = S.flags;
    if (src.uid === 'b_fecl3') {
      if (dst.uid !== 't2') return msg('FeCl₃ 溶液应滴入②号试管：与①号对照，观察增大 Fe³⁺ 浓度后的颜色变化。', 'warn');
      if (f.feAdded) return msg('②号试管已经加过 FeCl₃ 了，观察颜色即可。', '');
      f.feAdded = true; K.tint(dst.data, 'liquid', [136, 40, 20], 2.2); K.lvl(dst.data, 0.5, 0.8); dst.data.swirlAt = K.nowSec(); dst.data.swirlDur = 1.4; K.home(src); K.fx(S, 2.7);
      return msg('滴入 FeCl₃ 溶液：②号中 Fe³⁺ 浓度增大，平衡向正反应方向移动，Fe(SCN)₃ 增多，溶液颜色逐渐加深（暗红）。', 'ok');
    }
    if (src.uid === 'b_kscn') {
      if (dst.uid !== 't3') return msg('KSCN 溶液应滴入③号试管：与①号对照，观察增大 SCN⁻ 浓度后的颜色变化。', 'warn');
      if (f.kscnAdded) return msg('③号试管已经加过 KSCN 了，观察颜色即可。', '');
      f.kscnAdded = true; K.tint(dst.data, 'liquid', [126, 34, 18], 2.2); K.lvl(dst.data, 0.5, 0.8); dst.data.swirlAt = K.nowSec(); dst.data.swirlDur = 1.4; K.home(src); K.fx(S, 2.7);
      return msg('滴入 KSCN 溶液：③号中 SCN⁻ 浓度增大，平衡向正反应方向移动，Fe(SCN)₃ 增多，溶液颜色逐渐加深（深红）。', 'ok');
    }
    if (src.uid === 'b_naoh') {
      if (dst.uid !== 't1') return msg('NaOH 溶液应滴入①号试管：观察 Fe³⁺ 被消耗、平衡向逆反应方向移动的现象。', 'warn');
      if (f.naohAdded) return msg('①号试管已经加过 NaOH 了，观察红褐色沉淀即可。', '');
      f.naohAdded = true; K.tint(dst.data, 'liquid', [230, 212, 164], 2.0); K.lvl(dst.data, 0.5, 0.8); dst.data.precipFrom = [226, 214, 184]; dst.data.precip = [158, 86, 56]; K.grow(dst.data, 'precip', 2.4); dst.data.swirlAt = K.nowSec(); dst.data.swirlDur = 1.5; K.home(src); K.fx(S, 2.9);
      return msg('滴入 NaOH 溶液：OH⁻ 与 Fe³⁺ 结合生成红褐色 Fe(OH)₃ 沉淀，Fe³⁺ 浓度减小，平衡向逆反应方向移动，红色逐渐变浅并析出红褐色沉淀。', 'ok');
    }
    return msg('这瓶试剂不能滴入试管。', 'warn');
  }
})();
