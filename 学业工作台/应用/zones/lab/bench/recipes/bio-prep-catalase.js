
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function putT2Bath(S) {
    var f = S.flags, t2 = K.obj(S, 't2'), bath = K.obj(S, 'bath');
    if (f.t2bath) return msg('2 号试管已经在 90℃ 水浴中，管内液体有少量气泡产生。', '');
    t2.hidden = true; t2.x = bath.x; t2.z = bath.z;
    bath.data.running = true; bath.data.bubbles = true; bath.data.tubeColor = [214, 234, 240];
    bath.data.noTubes = false; bath.data.tubeCount = 1;
    f.t2bath = true; f.t2heated = true;
    var r = msg('把 2 号试管放入 90℃ 恒温水浴锅加热：受热后管内出现少量气泡（H₂O₂ 受热分解，速率仍较慢）。', 'ok'); r.fxUid = 'bath'; return r;
  }
  function takeT2Out(S) {
    var f = S.flags, t2 = K.obj(S, 't2'), bath = K.obj(S, 'bath');
    if (!f.t2bath) return msg('水浴锅里没有 2 号试管。', 'warn');
    f.t2bath = false; t2.hidden = false; K.home(t2);
    bath.data.running = false; bath.data.bubbles = false; bath.data.noTubes = true; bath.data.tubeCount = 0;
    return msg('已把 2 号试管从水浴锅中取出放回试管架。', '');
  }
  function observeT1(S) {
    if (S.flags.t1obs) return msg('1 号试管已经观察过：常温下几乎无气泡。', '');
    S.flags.t1obs = true;
    return msg('1 号试管（常温，不加催化剂）静置观察：液体几乎无气泡，说明常温下 H₂O₂ 分解很慢。', 'ok');
  }
  function addFe(S, src, dst) {
    if (dst.uid !== 't3') return msg('FeCl₃ 溶液应滴入 3 号试管，与 1 号常温、2 号受热、4 号肝脏研磨液对照。', 'warn');
    if (S.flags.fe) return msg('3 号试管已经加过 FeCl₃，观察较多气泡即可。', '');
    S.flags.fe = true; dst.data.gas = true; dst.data.level = 0.4; dst.data.liquidColor = [226, 228, 198];
    K.home(src);
    return msg('向 3 号试管滴入 FeCl₃ 溶液：立即产生较多气泡，Fe³⁺ 催化 H₂O₂ 分解。', 'ok');
  }
  function addLiver(S, src, dst) {
    if (dst.uid !== 't4') return msg('肝脏研磨液应滴入 4 号试管，与 3 号 FeCl₃ 对比催化效率。', 'warn');
    if (S.flags.liver) return msg('4 号试管已经加过肝脏研磨液，观察大量气泡即可。', '');
    S.flags.liver = true; dst.data.gas = true; dst.data.level = 0.44; dst.data.liquidColor = [214, 222, 208];
    K.home(src);
    return msg('向 4 号试管滴入新鲜肝脏研磨液：立刻产生大量气泡，速率明显快于 3 号——过氧化氢酶催化效率远高于无机催化剂。', 'ok');
  }

  K.add({
    id: 'bio-prep-catalase', station: 'prep', subject: 'bio', title: '比较过氧化氢在不同条件下的分解',
    goal: '用 4 支各盛 2 mL H₂O₂ 溶液的试管做对照：1 号常温、2 号 90℃ 水浴、3 号加 FeCl₃ 溶液、4 号加新鲜肝脏研磨液，比较气泡产生速率并说明酶的高效性。',
    note: ['4 支试管已各盛 2 mL 3% H₂O₂ 溶液，液面高度相同，便于比较气泡产生速率。', '把 2 号试管拖到恒温水浴锅上松手（或选中水浴锅点“放入 2 号试管并开启 90℃ 水浴”）。', '把 FeCl₃ 滴瓶拖到 3 号试管、肝脏研磨液滴瓶拖到 4 号试管上方松手；1 号常温试管点选后“常温静置观察”。', '气泡速率：4 号（肝脏研磨液，大量）＞3 号（FeCl₃，较多）＞2 号（90℃ 水浴，少量）＞1 号（常温，几乎无）。'],
    safety: ['H₂O₂ 溶液有刺激性，避免溅到皮肤、眼睛和衣物；若不慎沾到立即用大量清水冲洗。', '新鲜肝脏研磨液需现用现配；水浴锅通电加热时不要用手直接触碰锅体和热水，防止烫伤。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '四孔试管架', x: -0.56, z: -0.10, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '1号试管（常温）', x: -0.695, z: -0.10, data: { level: 0.34, liquidColor: [206, 230, 238], gas: false } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '2号试管（90℃水浴）', x: -0.605, z: -0.10, data: { level: 0.34, liquidColor: [206, 230, 238], gas: false } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '3号试管（加 FeCl₃）', x: -0.515, z: -0.10, data: { level: 0.34, liquidColor: [206, 230, 238], gas: false } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '4号试管（加肝脏研磨液）', x: -0.425, z: -0.10, data: { level: 0.34, liquidColor: [206, 230, 238], gas: false } });
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '恒温水浴锅（90℃）', x: 0.02, z: -0.08, fixed: true, data: { running: false, temp: 90, tubeColor: [206, 230, 238], bubbles: false, noTubes: true, tubeCount: 0 } });
      K.mk(S, { uid: 'fe', model: 'dropperBottle', label: 'FeCl₃ 溶液', x: 0.38, z: -0.12, data: { color: [198, 122, 58], glass: 'amber', level: 0.56, tagColor: [182, 126, 48] } });
      K.mk(S, { uid: 'liver', model: 'dropperBottle', label: '新鲜肝脏研磨液', x: 0.54, z: 0.06, data: { color: [146, 96, 68], glass: 'clear', level: 0.52, tagColor: [142, 92, 66] } });
      S.flags = { t2bath: false, t2heated: false, t1obs: false, fe: false, liver: false };
    },
    steps: [
      { text: '把 2 号试管放入 90℃ 恒温水浴锅加热', hint: '把 2 号试管拖到水浴锅上松手（或选中水浴锅点“放入 2 号试管并开启 90℃ 水浴”）；观察到少量气泡。', target: function (S) { return S.flags.t2heated ? null : 't2'; }, done: function (S) { return !!S.flags.t2heated; } },
      { text: '观察 1 号试管（常温对照）', hint: '选中 1 号试管，点“常温静置观察（对照）”；几乎无气泡。', target: function (S) { return S.flags.t2heated && !S.flags.t1obs ? 't1' : null; }, done: function (S) { return !!S.flags.t1obs; } },
      { text: '向 3 号试管滴加 FeCl₃ 溶液', hint: '把 FeCl₃ 滴瓶拖到 3 号试管上方松手（或选中滴瓶点“滴入 3 号试管”）；产生较多气泡。', target: function (S) { return S.flags.t1obs && !S.flags.fe ? 'fe' : null; }, done: function (S) { return !!S.flags.fe; } },
      { text: '向 4 号试管滴加新鲜肝脏研磨液', hint: '把肝脏研磨液滴瓶拖到 4 号试管上方松手（或选中滴瓶点“滴入 4 号试管”）；立刻产生大量气泡。', target: function (S) { return S.flags.fe && !S.flags.liver ? 'liver' : null; }, done: function (S) { return !!S.flags.liver; } },
      { text: '比较四支试管气泡产生速率并记入记录本', hint: '右栏对照 1–4 号试管气泡速率与结论：4号＞3号＞2号＞1号；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 't1') return [{ id: 'observe', label: '常温静置观察（对照）', primary: !f.t1obs, disabled: !!f.t1obs }];
      if (obj.uid === 't2') return [{ id: 'bath', label: '放入 90℃ 恒温水浴锅', primary: !f.t2bath, disabled: !!f.t2bath }];
      if (obj.uid === 'bath') {
        if (f.t2bath) return [{ id: 'takeOut', label: '取出 2 号试管放回试管架' }];
        return [{ id: 'put', label: '放入 2 号试管并开启 90℃ 水浴', primary: !f.t2heated }];
      }
      if (obj.uid === 'fe') return [{ id: 'drop', label: '滴入 3 号试管', primary: !f.fe && f.t1obs, disabled: !!f.fe }];
      if (obj.uid === 'liver') return [{ id: 'drop', label: '滴入 4 号试管', primary: !f.liver && f.fe, disabled: !!f.liver }];
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '把 3、4 号试管放回试管架孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      if (obj.uid === 't1' && id === 'observe') return observeT1(S);
      if (obj.uid === 't2' && id === 'bath') return putT2Bath(S);
      if (obj.uid === 'bath' && id === 'put') return putT2Bath(S);
      if (obj.uid === 'bath' && id === 'takeOut') return takeT2Out(S);
      if (obj.uid === 'fe' && id === 'drop') { var r = addFe(S, obj, K.obj(S, 't3')); return msg(r.msg, r.tone); }
      if (obj.uid === 'liver' && id === 'drop') { var r2 = addLiver(S, obj, K.obj(S, 't4')); return msg(r2.msg, r2.tone); }
      if (obj.uid === 'rack' && id === 'tidy') { ['t1', 't3', 't4'].forEach(function (u) { var o = K.obj(S, u); if (o && !o.hidden) K.home(o); }); return msg('已把试管放回四孔试管架孔位。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.uid === 't2' && (dst.uid === 'bath' || dst.model === 'waterBath')) { var r1 = putT2Bath(S); r1.handled = r1.tone === 'ok' || !S.flags.t2bath; return { handled: r1.tone === 'ok', msg: r1.msg, tone: r1.tone || '' }; }
      if (src.uid === 'fe' && dst.model === 'testTube') { var r2 = addFe(S, src, dst); return { handled: r2.tone === 'ok', msg: r2.msg, tone: r2.tone || '' }; }
      if (src.uid === 'liver' && dst.model === 'testTube') { var r3 = addLiver(S, src, dst); return { handled: r3.tone === 'ok', msg: r3.msg, tone: r3.tone || '' }; }
      if (src.model === 'testTube' && dst.uid === 'rack') { K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架孔位。', tone: '' }; }
      if (dst.uid === 't1' && src.model === 'dropperBottle') return { handled: false, msg: '1 号试管是对照组，不加任何催化剂；请直接点选 1 号试管静置观察。', tone: 'warn' };
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 't1') return f.t1obs ? '几乎无气泡（对照）' : '常温 · 待观察';
      if (obj.uid === 't2') return f.t2heated ? (f.t2bath ? '90℃ 水浴中 · 少量气泡' : '已水浴受热 · 少量气泡') : '待水浴加热';
      if (obj.uid === 't3') return f.fe ? '产生较多气泡' : '待加 FeCl₃';
      if (obj.uid === 't4') return f.liver ? '产生大量气泡 · 最快' : '待加肝脏研磨液';
      if (obj.uid === 'bath') return f.t2bath ? '90℃ · 2 号在浴' : '90℃ 水浴';
      if (obj.uid === 'rack') return '4 支试管对照';
      if (obj.uid === 'fe') return f.fe ? '已滴入 3 号' : '';
      if (obj.uid === 'liver') return f.liver ? '已滴入 4 号' : '';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.t2bath) out.push({ uid: 'bath', text: '2号受热：产生少量气泡', tone: '' });
      if (f.fe) out.push({ uid: 't3', text: '产生较多气泡 · FeCl₃ 催化', tone: 'ok' });
      if (f.liver) out.push({ uid: 't4', text: '产生大量气泡 · 酶催化效率更高', tone: 'ok' });
      if (f.t1obs) out.push({ uid: 't1', text: '几乎无气泡（常温对照）', tone: '' });
      if (f.t1obs && f.fe && f.liver) out.push({ uid: 'rack', text: '气泡速率：4号＞3号＞2号＞1号', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '1号试管（常温）', value: f.t1obs ? '几乎无气泡（分解很慢）' : '待观察' },
        { label: '2号试管（90℃ 水浴）', value: f.t2heated ? '少量气泡（受热分解）' : '待水浴加热' },
        { label: '3号试管（FeCl₃）', value: f.fe ? '较多气泡（无机催化剂）' : '待滴加 FeCl₃' },
        { label: '4号试管（肝脏研磨液）', value: f.liver ? '大量气泡，速率最快（过氧化氢酶）' : '待滴加肝脏研磨液' },
        { label: '对照结论', value: f.t1obs && f.fe && f.liver ? '4号＞3号＞2号＞1号 → 酶具有高效性' : '完成 1–4 号对照后显示' }
      ];
    },
    result: function (S) {
      var f = S.flags; if (!(f.t2heated && f.t1obs && f.fe && f.liver)) return null;
      return {
        ok: true,
        title: '比较过氧化氢在不同条件下的分解 · 酶的高效性',
        lines: [
          '1 号试管（常温，不加催化剂）：几乎无气泡，说明常温下 H₂O₂ 分解速率很慢。',
          '2 号试管（90℃ 水浴加热）：产生少量气泡，加热能加快 H₂O₂ 分解，说明反应需要吸收能量、活化能较高。',
          '3 号试管（加 FeCl₃ 溶液）：立即产生较多气泡，Fe³⁺ 作为无机催化剂降低反应活化能、加快分解。',
          '4 号试管（加新鲜肝脏研磨液）：立刻产生大量气泡，速率明显快于 FeCl₃；肝脏中的过氧化氢酶催化效率远高于无机催化剂。',
          '结论：催化剂能降低反应活化能、加快反应速率；与无机催化剂相比，酶具有高效性。4 号＞3 号＞2 号＞1 号。'
        ],
        exp: '比较过氧化氢在不同条件下的分解',
        sum: '气泡速率 4号（肝脏研磨液）＞3号（FeCl₃）＞2号（90℃水浴）＞1号（常温），说明加热和催化剂都能加快 H₂O₂ 分解，且过氧化氢酶催化效率远高于 FeCl₃（酶具有高效性）。'
      };
    }
  });
})();
