
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var CUS = [58, 132, 188], DEEP = [20, 64, 166], CRYST = [24, 62, 174], BLUE_PPT = [70, 146, 212], RED = [176, 28, 22];

  function applyReagent(S, src, dst) {
    var f = S.flags, d = dst.data;
    if (src.uid === 'b_cuso4') {
      if (dst.uid !== 't1' && dst.uid !== 't2') return msg('CuSO₄ 溶液加入①号、②号试管；③④号做 Fe³⁺ 实验。', 'warn');
      if (dst.uid === 't1' && f.c1) return msg('①号试管已经加入 CuSO₄ 溶液。', '');
      if (dst.uid === 't2' && f.c2) return msg('②号试管已经加入 CuSO₄ 溶液。', '');
      K.tint(d, 'liquid', CUS, 1.3); K.lvl(d, 0.38, 0.6); d.precip = null; delete d.precipAt; delete d.precipDur; delete d.precipFrom; delete d.dissolveAt; delete d.dissolveDur; d.swirlAt = K.nowSec(); d.swirlDur = 1.3;
      if (dst.uid === 't1') f.c1 = true; else f.c2 = true;
      K.home(src); K.fx(S, 1.7);
      return msg('向' + (dst.uid === 't1' ? '①' : '②') + '号试管加入约 2 mL CuSO₄ 溶液：蓝色溶液，含 Cu²⁺。', 'ok');
    }
    if (src.uid === 'b_naoh') {
      if (dst.uid !== 't2') return msg('NaOH 溶液滴入②号试管，与 Cu²⁺ 生成蓝色 Cu(OH)₂ 沉淀；①号留作蓝色对照。', 'warn');
      if (!f.c2) return msg('②号试管还没有 CuSO₄ 溶液：先加入 CuSO₄ 溶液，再滴 NaOH 溶液。', 'warn');
      if (f.oh2) return msg('②号试管已经生成蓝色 Cu(OH)₂ 沉淀；接下来滴加浓氨水。', '');
      f.oh2 = true; K.tint(d, 'liquid', [128, 182, 224], 1.8); d.precipFrom = [150, 200, 236]; d.precip = BLUE_PPT; K.grow(d, 'precip', 1.8); K.lvl(d, 0.46, 0.6); d.swirlAt = K.nowSec(); d.swirlDur = 1.5; K.home(src); K.fx(S, 2.6);
      return msg('②号试管出现蓝色絮状沉淀：Cu²⁺ + 2OH⁻ = Cu(OH)₂↓（蓝色）。', 'ok');
    }
    if (src.uid === 'b_nh3') {
      if (dst.uid !== 't2') return msg('浓氨水只滴入②号试管（Cu(OH)₂ 沉淀）；不要滴到其他试管。', 'warn');
      if (!f.c2 || !f.oh2) return msg('②号试管还没有蓝色 Cu(OH)₂ 沉淀：先加入 CuSO₄ 溶液，再滴 NaOH 溶液。', 'warn');
      if (!f.deep2) {
        f.deep2 = true; var t0 = K.nowSec();
        d.dissolveAt = t0; d.dissolveDur = 1.9;
        K.tint(d, 'liquid', DEEP, 1.9); K.lvl(d, 0.52, 0.6); d.swirlAt = t0; d.swirlDur = 1.7; K.home(src); K.fx(S, 2.6);
        return msg('滴加浓氨水并振荡：蓝色 Cu(OH)₂ 沉淀逐渐溶解，溶液变为深蓝色：[Cu(NH₃)₄]²⁺ 形成（Cu²⁺ 配位数 4，NH₃ 为配体）。', 'ok');
      }
      if (!f.extra2) {
        f.extra2 = true; d.swirlAt = K.nowSec(); d.swirlDur = 1.4; K.home(src); K.fx(S, 1.8);
        return msg('继续滴加浓氨水至过量：深蓝色保持不褪，[Cu(NH₃)₄]²⁺ 在过量氨水中稳定存在。接着向②号试管加入乙醇。', 'ok');
      }
      return msg('浓氨水已经过量，深蓝色保持稳定；向②号试管加入乙醇可析出深蓝色晶体。', '');
    }
    if (src.uid === 'b_fecl3') {
      if (dst.uid !== 't3' && dst.uid !== 't4') return msg('FeCl₃ 溶液加入③号、④号试管；①②号做 Cu²⁺ 实验。', 'warn');
      if (dst.uid === 't3' && f.f3) return msg('③号试管已经加入 FeCl₃ 溶液。', '');
      if (dst.uid === 't4' && f.f4) return msg('④号试管已经加入 FeCl₃ 溶液。', '');
      K.tint(d, 'liquid', [232, 196, 92], 1.3); K.lvl(d, 0.38, 0.6); d.precip = null; delete d.precipAt; delete d.precipDur; delete d.precipFrom; delete d.dissolveAt; delete d.dissolveDur; d.swirlAt = K.nowSec(); d.swirlDur = 1.3;
      if (dst.uid === 't3') f.f3 = true; else f.f4 = true;
      K.home(src); K.fx(S, 1.7);
      return msg('向' + (dst.uid === 't3' ? '③' : '④') + '号试管加入约 2 mL FeCl₃ 溶液：黄色溶液，含 Fe³⁺。', 'ok');
    }
    if (src.uid === 'b_kscn') {
      if (dst.uid !== 't4') return msg('KSCN 溶液滴入④号试管检验 Fe³⁺；③号留作黄色 FeCl₃ 对照。', 'warn');
      if (!f.f4) return msg('④号试管还没有 FeCl₃ 溶液：先加入 FeCl₃ 溶液，再滴 KSCN 溶液。', 'warn');
      if (f.red4) return msg('④号试管已经变血红色。', '');
      f.red4 = true; K.tint(d, 'liquid', RED, 1.9); K.lvl(d, 0.46, 0.6); d.precip = null; d.swirlAt = K.nowSec(); d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
      return msg('④号试管溶液变血红色：Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃。注意 Fe(SCN)₃ 是血红色溶液，不是沉淀；Fe³⁺ 配位数通常记为 6（可写 Fe(SCN)₃）。', 'ok');
    }
    if (src.uid === 'b_etoh') {
      if (dst.uid !== 't2') return msg('乙醇加入②号深蓝色溶液中，用于析出深蓝色晶体；不要加入其他试管。', 'warn');
      if (!f.deep2) return msg('②号试管还没有形成深蓝色 [Cu(NH₃)₄]²⁺：先滴加浓氨水溶解蓝色沉淀。', 'warn');
      if (!f.extra2) return msg('先向②号试管继续滴加浓氨水至过量，比较配合物在过量配体中的稳定性，再加入乙醇。', 'warn');
      if (f.etoh2) return msg('②号试管已经加入乙醇，深蓝色晶体已析出。', '');
      f.etoh2 = true; var t1 = K.nowSec();
      delete d.dissolveAt; delete d.dissolveDur;
      d.precipFrom = [44, 92, 186]; d.precip = CRYST; K.grow(d, 'precip', 2.2);
      K.tint(d, 'liquid', [54, 108, 196], 1.8); K.lvl(d, 0.62, 0.7); d.swirlAt = t1; d.swirlDur = 1.6; K.home(src); K.fx(S, 2.8);
      return msg('沿管壁加入乙醇后析出深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O：乙醇降低配合物溶解度，配合物从溶液中结晶析出。', 'ok');
    }
    return msg('这瓶试剂不参与简单配合物的形成实验。', 'warn');
  }

  K.add({
    id: 'chem-bench-complex', station: 'bench', subject: 'chem', title: '简单配合物的形成（Cu²⁺ 与 NH₃ · Fe³⁺ 与 SCN⁻）',
    goal: '用 4 支试管完成：CuSO₄ 与 NaOH 生成蓝色 Cu(OH)₂ 沉淀；沉淀溶于浓氨水得到深蓝色 [Cu(NH₃)₄]²⁺，过量氨水中稳定，加乙醇析出深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O；FeCl₃ 与 KSCN 生成血红色 Fe(SCN)₃ 溶液。',
    note: ['①号试管：CuSO₄ 溶液（蓝色对照）；②号试管：CuSO₄ + NaOH → 蓝色 Cu(OH)₂ 沉淀，再加浓氨水 → 沉淀溶解得深蓝色 [Cu(NH₃)₄]²⁺，继续加浓氨水至过量深蓝色不褪，最后加乙醇 → 析出深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O。', '③号试管：FeCl₃ 溶液（黄色对照）；④号试管：FeCl₃ + KSCN → 血红色 Fe(SCN)₃ 溶液（不是沉淀）。', '反应：Cu²⁺ + 2OH⁻ = Cu(OH)₂↓；Cu(OH)₂ + 4NH₃ = [Cu(NH₃)₄]²⁺ + 2OH⁻；Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃。', '配位键由配体（NH₃ 或 SCN⁻）提供孤对电子，中心离子（Cu²⁺ 或 Fe³⁺）接受孤对电子；[Cu(NH₃)₄]²⁺ 中 Cu²⁺ 配位数为 4，NH₃ 为配体。', '操作：把试剂瓶/滴瓶拖到对应编号试管上方松手，或选中试剂瓶/试管点动作按钮；试管在试管架上时也可直接拖放。'],
    safety: ['浓氨水有强烈刺激性气味、易挥发，必须在通风良好处取用，不要凑近管口闻；CuSO₄、NaOH、FeCl₃、KSCN 溶液避免接触皮肤与眼睛，戴护目镜。', '含 Cu²⁺、Fe³⁺ 的废液及含硫氰化物废液分别倒入指定的重金属/有毒废液桶，不能直接排入下水道。', '加入浓氨水和乙醇时沿试管壁缓慢加入并轻摇，管口不要对着人；实验后把试管放回试管架。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '四孔试管架', x: -0.48, z: -0.04, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号试管（CuSO₄ 对照）', x: -0.615, z: -0.04, data: { level: 0, liquidColor: CUS, precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号试管（Cu²⁺ 配合物）', x: -0.525, z: -0.04, data: { level: 0, liquidColor: CUS, precip: null } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号试管（FeCl₃ 对照）', x: -0.435, z: -0.04, data: { level: 0, liquidColor: [232, 196, 92], precip: null } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '④号试管（Fe³⁺ 显色）', x: -0.345, z: -0.04, data: { level: 0, liquidColor: [232, 196, 92], precip: null } });
      K.mk(S, { uid: 'b_cuso4', model: 'reagentBottle', label: 'CuSO₄ 溶液（0.1 mol·L⁻¹）', x: -0.12, z: -0.24, data: { color: CUS, glass: 'clear', level: 0.72, cap: [56, 116, 178], tagColor: [52, 108, 170] } });
      K.mk(S, { uid: 'b_naoh', model: 'reagentBottle', label: 'NaOH 溶液（0.1 mol·L⁻¹）', x: 0.045, z: -0.24, data: { color: [214, 232, 238], glass: 'clear', level: 0.76, cap: [80, 150, 124], tagColor: [58, 128, 102] } });
      K.mk(S, { uid: 'b_fecl3', model: 'reagentBottle', label: 'FeCl₃ 溶液（0.1 mol·L⁻¹）', x: 0.21, z: -0.24, data: { color: [232, 196, 92], glass: 'clear', level: 0.72, cap: [182, 126, 48], tagColor: [186, 144, 42] } });
      K.mk(S, { uid: 'b_kscn', model: 'reagentBottle', label: 'KSCN 溶液（0.1 mol·L⁻¹）', x: 0.375, z: -0.24, data: { color: [214, 232, 238], glass: 'clear', level: 0.70, cap: [96, 128, 170], tagColor: [74, 112, 158] } });
      K.mk(S, { uid: 'b_nh3', model: 'dropperBottle', label: '浓氨水（通风取用）', x: 0.54, z: -0.24, data: { color: [214, 232, 238], glass: 'clear', level: 0.60, tagColor: [88, 124, 176] } });
      K.mk(S, { uid: 'b_etoh', model: 'reagentBottle', label: '乙醇（95%）', x: 0.705, z: -0.24, data: { color: [226, 236, 240], glass: 'clear', level: 0.68, cap: [182, 126, 48], tagColor: [110, 120, 132] } });
      S.flags = { c1: false, c2: false, oh2: false, deep2: false, extra2: false, f3: false, f4: false, red4: false, etoh2: false };
    },
    steps: [
      { text: '向①号、②号试管各加入约 2 mL CuSO₄ 溶液', hint: '把 CuSO₄ 溶液瓶拖到①号、②号试管（或选中试剂瓶点对应按钮）；蓝色溶液。', target: function (S) { var f = S.flags; return f.c1 && f.c2 ? null : 'b_cuso4'; }, done: function (S) { return !!(S.flags.c1 && S.flags.c2); } },
      { text: '向②号试管滴加 NaOH 溶液，观察蓝色 Cu(OH)₂ 沉淀', hint: '把 NaOH 溶液瓶拖到②号试管；应生成蓝色絮状沉淀。', target: function (S) { return S.flags.oh2 ? null : 'b_naoh'; }, done: function (S) { return !!S.flags.oh2; } },
      { text: '向②号试管滴加浓氨水至沉淀恰好溶解，观察深蓝色溶液', hint: '把浓氨水滴瓶拖到②号试管；蓝色沉淀溶解，溶液变深蓝色。', target: function (S) { return S.flags.deep2 ? null : 'b_nh3'; }, done: function (S) { return !!S.flags.deep2; } },
      { text: '向③号、④号试管各加入约 2 mL FeCl₃ 溶液', hint: '把 FeCl₃ 溶液瓶拖到③号、④号试管；③号留作黄色对照。', target: function (S) { var f = S.flags; return f.f3 && f.f4 ? null : 'b_fecl3'; }, done: function (S) { return !!(S.flags.f3 && S.flags.f4); } },
      { text: '向④号试管滴加 KSCN 溶液，观察血红色 Fe(SCN)₃', hint: '把 KSCN 溶液瓶拖到④号试管；溶液变血红色，不是沉淀。', target: function (S) { return S.flags.red4 ? null : 'b_kscn'; }, done: function (S) { return !!S.flags.red4; } },
      { text: '向②号继续滴加浓氨水至过量，再加入乙醇，观察深蓝色晶体', hint: '先选中浓氨水滴瓶继续滴入②号；再选中乙醇瓶加入②号，观察析出深蓝色晶体。', target: function (S) { var f = S.flags; if (!f.deep2 || f.etoh2) return null; return f.extra2 ? 'b_etoh' : 'b_nh3'; }, done: function (S) { return !!(S.flags.extra2 && S.flags.etoh2); } },
      { text: '核对配位键、配位数与实验现象，记入记录本', hint: '对照右栏读数与现象，确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'b_cuso4') return [{ id: 'to-t1', label: '加入①号试管', primary: !f.c1, disabled: !!f.c1 }, { id: 'to-t2', label: '加入②号试管', primary: !!f.c1 && !f.c2, disabled: !!f.c2 }];
      if (obj.uid === 'b_naoh') return [{ id: 'to-t2', label: '滴入②号试管', primary: !!(f.c2 && !f.oh2), disabled: !f.c2 || !!f.oh2 }];
      if (obj.uid === 'b_nh3') return [{ id: 'to-t2', label: f.deep2 ? '继续滴入②号（至过量）' : '滴入②号试管（溶解沉淀）', primary: !!(f.oh2 && f.deep2 && !f.extra2), disabled: !f.oh2 || !!f.extra2 }];
      if (obj.uid === 'b_fecl3') return [{ id: 'to-t3', label: '加入③号试管', primary: !f.f3, disabled: !!f.f3 }, { id: 'to-t4', label: '加入④号试管', primary: !!f.f3 && !f.f4, disabled: !!f.f4 }];
      if (obj.uid === 'b_kscn') return [{ id: 'to-t4', label: '滴入④号试管', primary: !!(f.f4 && !f.red4), disabled: !f.f4 || !!f.red4 }];
      if (obj.uid === 'b_etoh') return [{ id: 'to-t2', label: '加入②号试管（析出晶体）', primary: !!(f.deep2 && f.extra2 && !f.etoh2), disabled: !f.deep2 || !f.extra2 || !!f.etoh2 }];
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '把所有试管放回试管架', hint: '把移出台面的试管摆回架上的孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'tidy') { ['t1', 't2', 't3', 't4'].forEach(function (u) { K.home(K.obj(S, u)); }); return msg('四支试管已放回试管架孔位。', ''); }
      var map = { 'to-t1': 't1', 'to-t2': 't2', 'to-t3': 't3', 'to-t4': 't4' };
      if (map[id] && (obj.model === 'reagentBottle' || obj.model === 'dropperBottle')) return applyReagent(S, obj, K.obj(S, map[id]));
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'rack' && src.model === 'testTube') { K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架。' }; }
      if (dst.model === 'testTube' && (src.model === 'reagentBottle' || src.model === 'dropperBottle')) { var r = applyReagent(S, src, dst); return { handled: true, msg: r.msg, tone: r.tone || '' }; }
      if (dst.model === 'testTube' && src.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；请把试剂分别滴入对应编号的试管。', tone: 'warn' };
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 't1') return !f.c1 ? '空' : '蓝色 CuSO₄（对照）';
      if (obj.uid === 't2') return !f.c2 ? '空' : f.etoh2 ? '深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O' : f.deep2 ? (f.extra2 ? '深蓝色 [Cu(NH₃)₄]²⁺（氨水过量）' : '深蓝色 [Cu(NH₃)₄]²⁺') : f.oh2 ? '蓝色 Cu(OH)₂↓' : '蓝色 CuSO₄';
      if (obj.uid === 't3') return !f.f3 ? '空' : '黄色 FeCl₃（对照）';
      if (obj.uid === 't4') return !f.f4 ? '空' : f.red4 ? '血红色 Fe(SCN)₃ 溶液' : '黄色 FeCl₃';
      if (obj.uid === 'rack') return '4 支试管';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.oh2 && !f.deep2) out.push({ uid: 't2', text: '蓝色絮状沉淀 · Cu(OH)₂↓', tone: 'ok' });
      if (f.deep2 && !f.etoh2) out.push({ uid: 't2', text: f.extra2 ? '过量氨水中深蓝色保持 · [Cu(NH₃)₄]²⁺ 稳定' : '沉淀溶解，深蓝色溶液 · [Cu(NH₃)₄]²⁺（配位数 4）', tone: 'ok' });
      if (f.etoh2) out.push({ uid: 't2', text: '析出深蓝色晶体 · [Cu(NH₃)₄]SO₄·H₂O', tone: 'ok' });
      if (f.red4) out.push({ uid: 't4', text: '血红色溶液 · Fe(SCN)₃（不是沉淀）', tone: 'ok' });
      if (f.red4 && f.etoh2) out.push({ uid: 'rack', text: '配合物形成：Cu²⁺ 配位数 4；Fe³⁺ 与 SCN⁻ 显血红色', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '①号试管（CuSO₄ 对照）', value: f.c1 ? '蓝色 CuSO₄ 溶液' : '空' },
        { label: '②号试管（Cu²⁺ 配合物）', value: f.etoh2 ? '析出深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O' : f.deep2 ? (f.extra2 ? '深蓝色（过量氨水中稳定）' : '深蓝色 [Cu(NH₃)₄]²⁺') : f.oh2 ? '蓝色 Cu(OH)₂ 沉淀' : f.c2 ? '蓝色 CuSO₄ 溶液，待加 NaOH' : '空' },
        { label: '③号试管（FeCl₃ 对照）', value: f.f3 ? '黄色 FeCl₃ 溶液' : '空' },
        { label: '④号试管（Fe³⁺ 与 SCN⁻）', value: f.red4 ? '血红色 Fe(SCN)₃ 溶液（不是沉淀）' : f.f4 ? '黄色 FeCl₃，待加 KSCN' : '空' },
        { label: '关键离子方程式', value: 'Cu²⁺ + 2OH⁻ = Cu(OH)₂↓；Cu(OH)₂ + 4NH₃ = [Cu(NH₃)₄]²⁺ + 2OH⁻；Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃' },
        { label: '配位键与配位数', value: '[Cu(NH₃)₄]²⁺：中心离子 Cu²⁺，配体 NH₃，配位数 4；配体提供孤对电子，中心离子提供空轨道。' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.c1 && f.c2 && f.oh2 && f.deep2 && f.extra2 && f.f3 && f.f4 && f.red4 && f.etoh2)) return null;
      return {
        ok: true,
        title: '简单配合物的形成 · Cu²⁺ 与 NH₃、Fe³⁺ 与 SCN⁻',
        lines: [
          '① Cu(OH)₂ 的生成：CuSO₄ 溶液中滴加 NaOH 溶液，生成蓝色絮状沉淀，反应为 Cu²⁺ + 2OH⁻ = Cu(OH)₂↓。',
          '② 铜氨配合物的形成：向 Cu(OH)₂ 沉淀中滴加浓氨水并振荡，蓝色沉淀逐渐溶解，得到深蓝色溶液：[Cu(OH)₂ + 4NH₃ = [Cu(NH₃)₄]²⁺ + 2OH⁻]；继续滴加浓氨水至过量，深蓝色保持不褪。',
          '③ 配合物的析出：向深蓝色溶液中加入乙醇，析出深蓝色晶体 [Cu(NH₃)₄]SO₄·H₂O，说明 [Cu(NH₃)₄]²⁺ 在过量配体与适宜溶剂中稳定存在。',
          '④ Fe³⁺ 的显色：FeCl₃ 溶液中滴加 KSCN 溶液，溶液变为血红色：Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃；Fe(SCN)₃ 是血红色溶液，不是沉淀。',
          '结论：配合物由中心离子（或原子）与配体通过配位键结合；[Cu(NH₃)₄]²⁺ 中 Cu²⁺ 为中心离子、NH₃ 为配体、配位数为 4；配位键由配体提供孤对电子、中心离子提供空轨道形成。'
        ],
        exp: '简单配合物的形成实验',
        sum: 'CuSO₄+NaOH→蓝色Cu(OH)₂↓；Cu(OH)₂+4NH₃→深蓝色[Cu(NH₃)₄]²⁺（配位数4）；加乙醇析出深蓝色晶体[Cu(NH₃)₄]SO₄·H₂O；FeCl₃+KSCN→血红色Fe(SCN)₃溶液（不是沉淀）。'
      };
    }
  });
})();
