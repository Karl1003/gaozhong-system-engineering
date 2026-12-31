
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }

  function t3Observe(S, tube) {
    var f = S.flags;
    if (!f.white3) return msg('③号试管还没有生成白色沉淀：先滴加 NaOH 溶液。', 'warn');
    if (f.ox3 === 0) {
      f.ox3 = 1; var t0 = K.nowSec();
      tube.data.precipFrom = Array.isArray(tube.data.precip) ? tube.data.precip.slice() : [238, 242, 238];
      tube.data.precip = [176, 188, 162]; K.grow(tube.data, 'precip', 2.2);
      K.tint(tube.data, 'liquid', [210, 220, 204], 2.1); tube.data.swirlAt = t0; tube.data.swirlDur = 1.6; K.fx(S, 2.7);
      return msg('振荡或放置片刻：白色 Fe(OH)₂ 逐渐被空气里的 O₂ 氧化，沉淀变为灰绿色（Fe(OH)₂ 与 Fe(OH)₃ 的混合物）。', 'ok');
    }
    if (f.ox3 === 1) {
      f.ox3 = 2; var t1 = K.nowSec();
      tube.data.precipFrom = Array.isArray(tube.data.precip) ? tube.data.precip.slice() : [176, 188, 162];
      tube.data.precip = [148, 72, 44]; K.grow(tube.data, 'precip', 2.2);
      K.tint(tube.data, 'liquid', [218, 206, 176], 2.1); tube.data.swirlAt = t1; tube.data.swirlDur = 1.6; K.fx(S, 2.7);
      return msg('继续振荡/放置：Fe(OH)₂ 完全被氧化，沉淀逐渐变为红褐色 Fe(OH)₃。4Fe(OH)₂ + O₂ + 2H₂O → 4Fe(OH)₃。', 'ok');
    }
    return msg('③号试管中的沉淀已经是红褐色 Fe(OH)₃。', '');
  }

  function applyReagent(S, src, dst) {
    var f = S.flags, d = dst.data;
    if (src.uid === 'b_fecl3') {
      if (dst.uid !== 't1' && dst.uid !== 't2') return msg('FeCl₃ 溶液只加入①号、②号试管；③④号用 FeSO₄ 溶液做 Fe²⁺ 的对照。', 'warn');
      if (dst.uid === 't1' && f.f1) return msg('①号试管已经加入 FeCl₃ 溶液。', '');
      if (dst.uid === 't2' && f.f2) return msg('②号试管已经加入 FeCl₃ 溶液。', '');
      K.tint(d, 'liquid', [232, 196, 92], 1.3); K.lvl(d, 0.38, 0.6); d.precip = null; delete d.precipAt; delete d.precipDur; delete d.precipFrom; d.swirlAt = K.nowSec(); d.swirlDur = 1.3;
      if (dst.uid === 't1') f.f1 = true; else f.f2 = true;
      K.home(src); K.fx(S, 1.7);
      return msg('向' + dst.label.slice(0, 2) + '滴入约 2 mL FeCl₃ 溶液，溶液呈浅黄色（含 Fe³⁺）。', 'ok');
    }
    if (src.uid === 'b_feso4') {
      if (dst.uid !== 't3' && dst.uid !== 't4') return msg('FeSO₄ 溶液只加入③号、④号试管；①②号用 FeCl₃ 溶液做 Fe³⁺ 实验。', 'warn');
      if (dst.uid === 't3' && f.f3) return msg('③号试管已经加入 FeSO₄ 溶液。', '');
      if (dst.uid === 't4' && f.f4) return msg('④号试管已经加入 FeSO₄ 溶液。', '');
      K.tint(d, 'liquid', [164, 204, 170], 1.3); K.lvl(d, 0.38, 0.6); d.precip = null; delete d.precipAt; delete d.precipDur; delete d.precipFrom; d.swirlAt = K.nowSec(); d.swirlDur = 1.3;
      if (dst.uid === 't3') f.f3 = true; else f.f4 = true;
      K.home(src); K.fx(S, 1.7);
      return msg('向' + dst.label.slice(0, 2) + '滴入约 2 mL FeSO₄ 溶液，溶液呈浅绿色（含 Fe²⁺）。', 'ok');
    }
    if (src.uid === 'b_kscn') {
      if (dst.uid === 't1') {
        if (!f.f1) return msg('①号试管还没有 FeCl₃ 溶液：先滴加 FeCl₃ 溶液，再滴 KSCN 溶液。', 'warn');
        if (f.red1) return msg('①号试管已经变血红色。', '');
        f.red1 = true; K.tint(d, 'liquid', [176, 28, 22], 1.9); K.lvl(d, 0.46, 0.6); d.precip = null; d.swirlAt = K.nowSec(); d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
        return msg('①号试管变血红色：Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃，这是检验 Fe³⁺ 的特征反应。', 'ok');
      }
      if (dst.uid === 't4') {
        if (!f.f4) return msg('④号试管还没有 FeSO₄ 溶液：先滴加 FeSO₄ 溶液，再滴 KSCN 溶液。', 'warn');
        if (f.red4) return msg('④号试管已经变血红色（Fe²⁺ 已被氯水氧化成 Fe³⁺）。', '');
        if (f.kscn4) return msg('④号试管加 KSCN 后仍无明显现象；接着滴加氯水，观察是否变红。', '');
        f.kscn4 = true; K.tint(d, 'liquid', [164, 204, 170], 1.0); K.lvl(d, 0.44, 0.6); d.swirlAt = K.nowSec(); d.swirlDur = 1.3; K.home(src); K.fx(S, 1.6);
        return msg('④号试管无明显现象（仍为浅绿色）：Fe²⁺ 与 SCN⁻ 不生成血红色配合物，说明 Fe²⁺ 不能使 KSCN 溶液变红。', 'ok');
      }
      return msg('KSCN 溶液应滴入①号（检验 Fe³⁺）或④号（检验 Fe²⁺ 是否被氧化）。', 'warn');
    }
    if (src.uid === 'b_naoh') {
      if (dst.uid === 't2') {
        if (!f.f2) return msg('②号试管还没有 FeCl₃ 溶液：先滴加 FeCl₃ 溶液，再滴 NaOH 溶液。', 'warn');
        if (f.brown2) return msg('②号试管已经生成红褐色沉淀。', '');
        f.brown2 = true; K.tint(d, 'liquid', [226, 214, 184], 1.9); d.precipFrom = [232, 226, 206]; d.precip = [148, 72, 44]; K.grow(d, 'precip', 2.3); K.lvl(d, 0.46, 0.6); d.swirlAt = K.nowSec(); d.swirlDur = 1.5; K.home(src); K.fx(S, 2.8);
        return msg('②号试管出现红褐色沉淀：Fe³⁺ + 3OH⁻ → Fe(OH)₃↓（红褐色）。', 'ok');
      }
      if (dst.uid === 't3') {
        if (!f.f3) return msg('③号试管还没有 FeSO₄ 溶液：先滴加 FeSO₄ 溶液，再滴 NaOH 溶液。', 'warn');
        if (f.white3) return msg('③号试管已经生成白色沉淀，选中③号试管振荡/放置观察颜色变化。', '');
        f.white3 = true; K.tint(d, 'liquid', [226, 234, 230], 1.6); d.precipFrom = [240, 243, 242]; d.precip = [238, 242, 238]; K.grow(d, 'precip', 1.7); K.lvl(d, 0.46, 0.6); d.swirlAt = K.nowSec(); d.swirlDur = 1.4; K.home(src); K.fx(S, 2.1);
        return msg('③号试管生成白色絮状沉淀：Fe²⁺ + 2OH⁻ → Fe(OH)₂↓（白色）。它在空气里不稳定，马上振荡/放置观察。', 'ok');
      }
      return msg('NaOH 溶液应滴入②号（Fe³⁺）或③号（Fe²⁺）试管。', 'warn');
    }
    if (src.uid === 'b_cl2') {
      if (dst.uid !== 't4') return msg('氯水用于氧化④号试管中的 Fe²⁺，不应加入其他试管。', 'warn');
      if (!f.f4) return msg('④号试管还没有 FeSO₄ 溶液：先滴加 FeSO₄ 溶液。', 'warn');
      if (!f.kscn4) return msg('先向④号试管滴加 KSCN 溶液，确认 Fe²⁺ 不显血红色，再滴加氯水。', 'warn');
      if (f.red4) return msg('④号试管已经变血红色。', '');
      f.red4 = true; K.tint(d, 'liquid', [176, 28, 22], 1.9); K.lvl(d, 0.5, 0.6); d.precip = null; d.swirlAt = K.nowSec(); d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
      return msg('滴入氯水后④号试管变血红色：2Fe²⁺ + Cl₂ → 2Fe³⁺ + 2Cl⁻，生成的 Fe³⁺ 与 SCN⁻ 结合成血红色 Fe(SCN)₃。', 'ok');
    }
    return msg('这瓶试剂不参与铁及其化合物的性质实验。', 'warn');
  }

  K.add({
    id: 'chem-bench-iron', station: 'bench', subject: 'chem', title: '铁及其化合物的性质（Fe³⁺ / Fe²⁺ 转化与检验）',
    goal: '用 4 支试管完成：FeCl₃ 与 KSCN 显血红色；FeCl₃ 与 NaOH 生成红褐色沉淀；FeSO₄ 与 NaOH 先生成白色沉淀，振荡后变灰绿最终红褐色；FeSO₄ 加 KSCN 不变红，加氯水后被氧化为 Fe³⁺ 使溶液变血红色。',
    note: ['①号试管：FeCl₃ 溶液 + KSCN 溶液 → 溶液变血红色，反应为 Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃。', '②号试管：FeCl₃ 溶液 + NaOH 溶液 → 红褐色沉淀，反应为 Fe³⁺ + 3OH⁻ → Fe(OH)₃↓。', '③号试管：FeSO₄ 溶液 + NaOH 溶液 → 白色絮状沉淀 Fe(OH)₂↓；振荡/放置后变灰绿色，最终变红褐色：4Fe(OH)₂ + O₂ + 2H₂O → 4Fe(OH)₃。', '④号试管：FeSO₄ 溶液 + KSCN 溶液无明显现象（Fe²⁺ 不与 SCN⁻ 生成血红色物质）；再滴氯水，Fe²⁺ 被氧化：2Fe²⁺ + Cl₂ → 2Fe³⁺ + 2Cl⁻，随后 Fe³⁺ + 3SCN⁻ → Fe(SCN)₃，溶液变血红色。', '操作：把试剂瓶拖到对应编号试管上方松手，或选中试剂瓶/试管点动作按钮；试管在试管架上时也可直接拖放。'],
    safety: ['FeCl₃、FeSO₄、NaOH 溶液有刺激性，氯水有腐蚀性和强氧化性，避免接触皮肤和眼睛，护目镜戴好。', 'FeSO₄ 溶液要现用现配并加少量铁粉防氧化；含 Fe(OH)₃ 沉淀和氯水的废液倒入指定废液桶，不倒入下水道。', '试管振荡时用手轻弹管壁，管口不要对着人；实验后把试管放回试管架。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '四孔试管架', x: -0.58, z: -0.04, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号试管', x: -0.715, z: -0.04, data: { level: 0, liquidColor: [232, 196, 92], precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号试管', x: -0.625, z: -0.04, data: { level: 0, liquidColor: [232, 196, 92], precip: null } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号试管', x: -0.535, z: -0.04, data: { level: 0, liquidColor: [164, 204, 170], precip: null } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '④号试管', x: -0.445, z: -0.04, data: { level: 0, liquidColor: [164, 204, 170], precip: null } });
      K.mk(S, { uid: 'b_fecl3', model: 'reagentBottle', label: 'FeCl₃ 溶液', x: -0.18, z: -0.24, data: { color: [232, 196, 92], glass: 'clear', level: 0.72, cap: [182, 126, 48], tagColor: [186, 144, 42] } });
      K.mk(S, { uid: 'b_feso4', model: 'reagentBottle', label: 'FeSO₄ 溶液', x: 0.02, z: -0.24, data: { color: [164, 204, 170], glass: 'clear', level: 0.68, cap: [74, 132, 98], tagColor: [68, 126, 92] } });
      K.mk(S, { uid: 'b_kscn', model: 'reagentBottle', label: 'KSCN 溶液', x: 0.22, z: -0.24, data: { color: [214, 232, 238], glass: 'clear', level: 0.7, cap: [96, 128, 170], tagColor: [74, 112, 158] } });
      K.mk(S, { uid: 'b_naoh', model: 'reagentBottle', label: 'NaOH 溶液', x: 0.42, z: -0.24, data: { color: [214, 232, 238], glass: 'clear', level: 0.76, cap: [80, 150, 124], tagColor: [58, 128, 102] } });
      K.mk(S, { uid: 'b_cl2', model: 'reagentBottle', label: '氯水', x: 0.62, z: -0.24, data: { color: [216, 222, 146], glass: 'clear', level: 0.66, cap: [188, 150, 48], tagColor: [176, 140, 40] } });
      S.flags = { f1: false, f2: false, f3: false, f4: false, red1: false, brown2: false, white3: false, ox3: 0, kscn4: false, red4: false };
    },
    steps: [
      { text: '向①号、②号试管各加入约 2 mL FeCl₃ 溶液', hint: '把 FeCl₃ 溶液瓶拖到①号试管，再拖到②号试管（或选中试剂瓶点对应按钮）。', target: function (S) { var f = S.flags; return f.f1 && f.f2 ? null : 'b_fecl3'; }, done: function (S) { return !!(S.flags.f1 && S.flags.f2); } },
      { text: '向③号、④号试管各加入约 2 mL FeSO₄ 溶液', hint: '把 FeSO₄ 溶液瓶拖到③号试管，再拖到④号试管。', target: function (S) { var f = S.flags; return f.f3 && f.f4 ? null : 'b_feso4'; }, done: function (S) { return !!(S.flags.f3 && S.flags.f4); } },
      { text: '向①号试管滴加 KSCN 溶液，观察 Fe³⁺ 的特征反应', hint: '拖 KSCN 溶液瓶到①号试管；溶液应变血红色。', target: function (S) { return S.flags.red1 ? null : 'b_kscn'; }, done: function (S) { return !!S.flags.red1; } },
      { text: '向②号试管滴加 NaOH 溶液，观察 Fe³⁺ 与碱的反应', hint: '拖 NaOH 溶液瓶到②号试管；应生成红褐色沉淀。', target: function (S) { return S.flags.brown2 ? null : 'b_naoh'; }, done: function (S) { return !!S.flags.brown2; } },
      { text: '向③号试管滴加 NaOH 溶液，观察 Fe²⁺ 与碱的反应', hint: '拖 NaOH 溶液瓶到③号试管；应先生成白色絮状沉淀。', target: function (S) { var f = S.flags; return f.brown2 && !f.white3 ? 'b_naoh' : null; }, done: function (S) { return !!S.flags.white3; } },
      { text: '振荡/放置③号试管，观察白色沉淀→灰绿色→红褐色', hint: '选中③号试管，点“振荡/放置（观察灰绿色）”后再点一次“继续振荡（观察红褐色）”。', target: function (S) { var f = S.flags; return f.white3 && f.ox3 < 2 ? 't3' : null; }, done: function (S) { return S.flags.ox3 >= 2; } },
      { text: '向④号试管滴加 KSCN 溶液，与①号对照', hint: '拖 KSCN 溶液瓶到④号试管；Fe²⁺ 溶液应无明显现象（不变红）。', target: function (S) { var f = S.flags; return f.ox3 >= 2 && !f.kscn4 ? 'b_kscn' : null; }, done: function (S) { return !!S.flags.kscn4; } },
      { text: '向④号试管滴加氯水，观察 Fe²⁺ 被氧化后的现象', hint: '拖氯水瓶到④号试管；Fe²⁺ 被氧化为 Fe³⁺，溶液应变为血红色。', target: function (S) { var f = S.flags; return f.kscn4 && !f.red4 ? 'b_cl2' : null; }, done: function (S) { return !!S.flags.red4; } },
      { text: '核对四支试管的现象与离子方程式，记入记录本', hint: '对照右栏读数与现象，确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'b_fecl3') return [{ id: 'to-t1', label: '滴入①号试管', primary: !f.f1, disabled: !!f.f1 }, { id: 'to-t2', label: '滴入②号试管', primary: !!f.f1 && !f.f2, disabled: !!f.f2 }];
      if (obj.uid === 'b_feso4') return [{ id: 'to-t3', label: '滴入③号试管', primary: !f.f3, disabled: !!f.f3 }, { id: 'to-t4', label: '滴入④号试管', primary: !!f.f3 && !f.f4, disabled: !!f.f4 }];
      if (obj.uid === 'b_kscn') return [{ id: 'to-t1', label: '滴入①号试管', primary: !!(f.f1 && !f.red1), disabled: !f.f1 || !!f.red1 }, { id: 'to-t4', label: '滴入④号试管', primary: !!(f.f4 && f.red1 && !f.kscn4), disabled: !f.f4 || !!f.kscn4 }];
      if (obj.uid === 'b_naoh') return [{ id: 'to-t2', label: '滴入②号试管', primary: !!(f.f2 && !f.brown2), disabled: !f.f2 || !!f.brown2 }, { id: 'to-t3', label: '滴入③号试管', primary: !!(f.f3 && f.brown2 && !f.white3), disabled: !f.f3 || !!f.white3 }];
      if (obj.uid === 'b_cl2') return [{ id: 'to-t4', label: '滴入④号试管', primary: !!(f.kscn4 && !f.red4), disabled: !f.kscn4 || !!f.red4 }];
      if (obj.uid === 't3') return [{ id: 'observe', label: f.ox3 === 0 ? '振荡/放置（观察灰绿色）' : '继续振荡（观察红褐色）', primary: !!(f.white3 && f.ox3 < 2), disabled: !f.white3 || f.ox3 >= 2 }];
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '把所有试管放回试管架', hint: '把移出台面的试管摆回架上的孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'observe') return t3Observe(S, obj);
      if (id === 'tidy') { ['t1', 't2', 't3', 't4'].forEach(function (u) { K.home(K.obj(S, u)); }); return msg('四支试管已放回试管架孔位。', ''); }
      var map = { 'to-t1': 't1', 'to-t2': 't2', 'to-t3': 't3', 'to-t4': 't4' };
      if (map[id] && obj.model === 'reagentBottle') return applyReagent(S, obj, K.obj(S, map[id]));
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'rack' && src.model === 'testTube') { K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架。' }; }
      if (dst.model === 'testTube' && src.model === 'reagentBottle') { var r = applyReagent(S, src, dst); return { handled: true, msg: r.msg, tone: r.tone || '' }; }
      if (dst.model === 'testTube' && src.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；请把试剂分别滴入对应编号的试管。', tone: 'warn' };
      if (dst.model === 'testTube' && src.uid === 'rack') return null;
      if (src.uid === 'b_kscn' && dst.uid === 'rack') return { handled: true, msg: '请把 KSCN 溶液滴入①号或④号试管，不要滴在试管架上。', tone: 'warn' };
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 't1') return !f.f1 ? '空' : f.red1 ? '血红色 Fe(SCN)₃' : '浅黄色 FeCl₃';
      if (obj.uid === 't2') return !f.f2 ? '空' : f.brown2 ? '红褐色 Fe(OH)₃↓' : '浅黄色 FeCl₃';
      if (obj.uid === 't3') return !f.f3 ? '空' : f.ox3 === 2 ? '红褐色 Fe(OH)₃' : f.ox3 === 1 ? '灰绿色（部分氧化）' : f.white3 ? '白色 Fe(OH)₂↓' : '浅绿色 FeSO₄';
      if (obj.uid === 't4') return !f.f4 ? '空' : f.red4 ? '血红色 Fe(SCN)₃' : f.kscn4 ? '无明显变化' : '浅绿色 FeSO₄';
      if (obj.uid === 'rack') return '4 支试管';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.red1) out.push({ uid: 't1', text: '血红色 · Fe(SCN)₃ 生成', tone: 'ok' });
      if (f.brown2) out.push({ uid: 't2', text: '红褐色沉淀 · Fe(OH)₃↓', tone: 'ok' });
      if (f.white3 && f.ox3 === 0) out.push({ uid: 't3', text: '白色絮状沉淀 · Fe(OH)₂↓', tone: 'warn' });
      if (f.ox3 === 1) out.push({ uid: 't3', text: '灰绿色 · Fe(OH)₂ 部分被 O₂ 氧化', tone: 'warn' });
      if (f.ox3 === 2) out.push({ uid: 't3', text: '红褐色 · 4Fe(OH)₂+O₂+2H₂O→4Fe(OH)₃', tone: 'ok' });
      if (f.kscn4 && !f.red4) out.push({ uid: 't4', text: '无明显现象 · Fe²⁺ 不使 KSCN 变红', tone: '' });
      if (f.red4) out.push({ uid: 't4', text: '血红色 · 氯水把 Fe²⁺ 氧化为 Fe³⁺', tone: 'ok' });
      if (f.red1 && f.brown2 && f.ox3 === 2 && f.red4) out.push({ uid: 'rack', text: '对照完成：Fe³⁺/Fe²⁺ 特征反应与转化', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '①号试管（FeCl₃ + KSCN）', value: f.red1 ? '血红色溶液（Fe(SCN)₃ 生成）' : f.f1 ? '浅黄色 FeCl₃，待加 KSCN' : '空' },
        { label: '②号试管（FeCl₃ + NaOH）', value: f.brown2 ? '红褐色沉淀 Fe(OH)₃↓' : f.f2 ? '浅黄色 FeCl₃，待加 NaOH' : '空' },
        { label: '③号试管（FeSO₄ + NaOH）', value: f.ox3 === 2 ? '红褐色 Fe(OH)₃（已完全氧化）' : f.ox3 === 1 ? '灰绿色（部分氧化）' : f.white3 ? '白色絮状 Fe(OH)₂↓' : f.f3 ? '浅绿色 FeSO₄，待加 NaOH' : '空' },
        { label: '④号试管（FeSO₄ + KSCN + 氯水）', value: f.red4 ? '血红色（Fe²⁺ 被氧化为 Fe³⁺）' : f.kscn4 ? '无明显现象（仍浅绿色）' : f.f4 ? '浅绿色 FeSO₄' : '空' },
        { label: '关键离子方程式', value: 'Fe³⁺+3SCN⁻⇌Fe(SCN)₃；Fe³⁺+3OH⁻→Fe(OH)₃↓；Fe²⁺+2OH⁻→Fe(OH)₂↓；4Fe(OH)₂+O₂+2H₂O→4Fe(OH)₃；2Fe²⁺+Cl₂→2Fe³⁺+2Cl⁻' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.red1 && f.brown2 && f.white3 && f.ox3 === 2 && f.kscn4 && f.red4)) return null;
      return {
        ok: true,
        title: '铁及其化合物的性质 · Fe³⁺ 与 Fe²⁺ 的检验和转化',
        lines: [
          '① Fe³⁺ 的检验：FeCl₃ 溶液中滴加 KSCN 溶液，溶液变血红色，反应为 Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃。',
          '② Fe³⁺ 与碱反应：FeCl₃ 溶液中滴加 NaOH 溶液，生成红褐色沉淀，反应为 Fe³⁺ + 3OH⁻ → Fe(OH)₃↓。',
          '③ Fe²⁺ 与碱反应：FeSO₄ 溶液中滴加 NaOH 溶液，先生成白色絮状 Fe(OH)₂↓：Fe²⁺ + 2OH⁻ → Fe(OH)₂↓；在空气中振荡/放置，白色沉淀迅速变灰绿色，最终变红褐色：4Fe(OH)₂ + O₂ + 2H₂O → 4Fe(OH)₃。',
          '④ Fe²⁺ 的检验与转化：FeSO₄ 溶液中滴加 KSCN 溶液无明显现象（Fe²⁺ 不与 SCN⁻ 生成血红色物质）；滴加氯水后，Fe²⁺ 被氧化：2Fe²⁺ + Cl₂ → 2Fe³⁺ + 2Cl⁻，生成的 Fe³⁺ 与 SCN⁻ 结合成血红色 Fe(SCN)₃。',
          '结论：Fe³⁺ 遇 KSCN 显血红色，遇 OH⁻ 生成红褐色沉淀；Fe²⁺ 遇 OH⁻ 先生成白色沉淀并易被氧化；Fe²⁺ 可被氯水氧化为 Fe³⁺，Fe³⁺ 遇 KSCN 显血红色可用于检验 Fe³⁺。'
        ],
        exp: '铁及其化合物的性质实验',
        sum: '①Fe³⁺+3SCN⁻→血红色Fe(SCN)₃；②Fe³⁺+3OH⁻→红褐色Fe(OH)₃↓；③Fe²⁺+2OH⁻→白色Fe(OH)₂↓，遇O₂变灰绿最终红褐色Fe(OH)₃；④Fe²⁺遇KSCN不变红，加氯水氧化为Fe³⁺后变血红色。'
      };
    }
  });
})();
