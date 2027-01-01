
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function ok(m, uid) { return { msg: m, tone: 'ok', fxUid: uid }; }
  function wrap(r) { return { handled: r.tone === 'ok', msg: r.msg, tone: r.tone || '' }; }
  function tubeNum(uid) { return uid === 't1' ? '①' : uid === 't2' ? '②' : '③'; }
  function nextEmpty(f) { return !f.filled.t1 ? 't1' : !f.filled.t2 ? 't2' : !f.filled.t3 ? 't3' : null; }
  function allFilled(f) { return f.filled.t1 && f.filled.t2 && f.filled.t3; }

  function giveH2O2(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.model !== 'testTube' || !/^t[123]$/.test(dst.uid)) return msg('10% H₂O₂ 溶液应分别加入①、②、③号试管，每管约 2 mL。', 'warn');
    if (f.filled[dst.uid]) return msg(tubeNum(dst.uid) + '号试管已经加过约 2 mL 10% H₂O₂ 溶液；三支试管液面要相同，不要多加。', 'warn');
    f.filled[dst.uid] = true;
    dst.data.h2o2 = true;
    K.lvl(dst.data, 0.36, 0.7);
    K.tint(dst.data, 'liquid', [208, 230, 238], 0.8);
    if (src && src.model === 'reagentBottle') K.tween(src.data, 'level', Math.max(0.46, (src.data.level || 0.78) - 0.08), 0.5);
    f.h2o2Done = allFilled(f);
    K.fx(S, 1.0);
    K.home(src);
    var tail = f.h2o2Done ? '三支试管已就位，液面相同，可先观察①号空白对照。' : '继续向其余试管各加入约 2 mL，保持三支试管液面相同。';
    return ok('向' + tubeNum(dst.uid) + '号试管加入约 2 mL 10% H₂O₂ 溶液：无色透明液体，液面与其它试管保持一致。' + tail, dst.uid);
  }

  function observeCtrl(S, tube) {
    var f = S.flags;
    if (!allFilled(f)) return msg('先向①、②、③号试管各加入约 2 mL 10% H₂O₂ 溶液，保证三组体积相同，再观察空白对照。', 'warn');
    if (f.ctrlObs) return msg('①号试管（不加催化剂）已经观察：常温下几乎无气泡，作为空白对照。', 'warn');
    f.ctrlObs = true;
    K.fx(S, 1.2);
    return ok('①号试管（10% H₂O₂ 溶液，不加催化剂）静置观察：常温下几乎无气泡，H₂O₂ 分解很慢——这就是空白对照。', 't1');
  }

  function addFe(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't2' || dst.model !== 'testTube') return msg('1 mol/L FeCl₃ 溶液应滴入②号试管，与①号空白、③号 MnO₂ 形成对照。', 'warn');
    if (!allFilled(f)) return msg('先向三支试管各加入约 2 mL 10% H₂O₂ 溶液，再加 FeCl₃ 溶液，保证 H₂O₂ 浓度相同。', 'warn');
    if (!f.ctrlObs) return msg('先观察①号试管（空白对照）几乎无气泡，再向②号试管滴加 FeCl₃ 溶液。', 'warn');
    if (f.feAdded) return msg('②号试管已经滴过 FeCl₃ 溶液，正在产生较多气泡，直接与③号比较快慢。', 'warn');
    f.feAdded = true;
    var d = dst.data;
    d.gas = true; d.gasIntensity = 1.35; d.gasKind = 'o2'; d.foam = false; d.gasAt = null;
    d.swirlAt = K.nowSec(); d.swirlDur = 1.3;
    K.tint(d, 'liquid', [226, 220, 172], 1.1);
    if (src && src.model === 'dropperBottle') {
      src.data.dripAt = K.nowSec();
      K.tween(src.data, 'level', Math.max(0.36, (src.data.level || 0.62) - 0.03), 0.5);
    }
    K.fx(S, 3.2);
    K.home(src);
    return ok('向②号试管滴入 1 mol/L FeCl₃ 溶液：溶液略带浅黄色，立即产生较多气泡——Fe³⁺ 对 H₂O₂ 分解有催化作用，气泡明显比①号快。', 't2');
  }

  function takeMnO2(S, src, sp) {
    var f = S.flags;
    if (!allFilled(f)) return msg('先向三支试管各加入约 2 mL 10% H₂O₂ 溶液，再取用 MnO₂ 粉末。', 'warn');
    if (!f.feAdded) return msg('先完成②号试管的 FeCl₃ 催化对照（滴入 FeCl₃ 溶液并观察气泡），再用药匙取 MnO₂ 粉末作对比。', 'warn');
    if (f.mnAdded) return msg('③号试管已经加入 MnO₂ 粉末，正在剧烈产生气泡，不需要再取。', 'warn');
    if (f.loaded || (sp && sp.data && sp.data.powder)) return msg('药匙上已经有少量 MnO₂ 粉末，直接把药匙拖到③号试管上松手即可。', 'warn');
    f.loaded = true;
    if (sp && sp.data) {
      sp.data.powder = true; sp.data.powderColor = [42, 44, 50]; sp.data.powderAt = K.nowSec(); sp.data.powderDur = 0.7;
    }
    K.fx(S, 0.9);
    K.home(src);
    return ok('用药匙从 MnO₂ 广口瓶中取出少量黑色粉末，平放在药匙凹槽内——下一步把药匙送入③号试管。', 'spatula');
  }

  function putMnO2(S, sp, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't3' || dst.model !== 'testTube') return msg('MnO₂ 粉末应送入③号试管，与②号 FeCl₃ 对照、①号空白对照。', 'warn');
    if (!f.feAdded) return msg('先完成②号试管的 FeCl₃ 催化对照，再向③号试管加入 MnO₂ 粉末。', 'warn');
    if (!sp || !sp.data || !sp.data.powder) return msg('药匙上还没有药品：先把 MnO₂ 广口瓶拖到药匙上（或选中广口瓶点“用药匙取少量 MnO₂”），再把药匙拖到③号试管。', 'warn');
    if (f.mnAdded) return msg('③号试管已经加入 MnO₂ 粉末，正在剧烈产生气泡。', 'warn');
    f.mnAdded = true;
    sp.data.powder = false; delete sp.data.powderAt; delete sp.data.powderDur;
    var d = dst.data, now = K.nowSec();
    d.powder = true; d.powderColor = [42, 44, 50]; d.powderFrom = [42, 44, 50]; d.powderAt = now; d.powderDur = 1.15;
    d.gas = true; d.gasIntensity = 2.35; d.gasKind = 'o2'; d.gasAt = null;
    d.foam = true; d.foamAt = now; d.foamDur = 0.95;
    d.swirlAt = now; d.swirlDur = 1.35;
    K.tint(d, 'liquid', [222, 232, 232], 1.0);
    K.fx(S, 5.0);
    K.home(sp);
    return ok('把药匙中的少量 MnO₂ 粉末送入③号试管：黑色粉末先在下沉过程中翻腾，随后沉到管底；管内立即产生大量气泡，液面涌出白色泡沫，反应比②号 FeCl₃ 更剧烈。', 't3');
  }

  K.add({
    id: 'chem-rate-catalyst', station: 'bench', subject: 'chem',
    title: '探究催化剂对过氧化氢分解速率的影响（FeCl₃ 与 MnO₂ 对比）',
    goal: '用 3 支各盛约 2 mL 10% H₂O₂ 溶液的试管做对照：①号不加催化剂、②号滴加 1 mol/L FeCl₃ 溶液、③号加入少量 MnO₂ 粉末；通过气泡产生的快慢和泡沫多少，比较 Fe³⁺ 与 MnO₂ 对 H₂O₂ 分解的催化效果。',
    note: [
      '三支试管已分别标为①、②、③号并放在三孔试管架上；三支试管需要先从 10% H₂O₂ 试剂瓶中各加入约 2 mL 溶液，保持液面相同（只改变催化剂这一变量）。',
      '滴加 FeCl₃：把 1 mol/L FeCl₃ 滴瓶拖到②号试管上松手（或选中滴瓶点“滴入②号试管”）；①号保持不加催化剂作空白对照。',
      '取用 MnO₂：先把 MnO₂ 广口瓶拖到药匙上松手取少量黑色粉末（或选中广口瓶点“用药匙取少量 MnO₂”），再把药匙拖到③号试管上松手（或选中药匙点“送入③号试管”）。广口瓶不能直接往试管里倒粉末。',
      '观察现象：①号几乎无气泡；②号立即产生较多气泡；③号迅速产生大量气泡并形成白色泡沫，黑色 MnO₂ 粉末翻腾后沉到管底。气泡快慢：③号（MnO₂）＞②号（FeCl₃）＞①号（无催化剂）。',
      '反应原理：2H₂O₂ —MnO₂ 或 Fe³⁺→ 2H₂O + O₂↑。催化剂能降低反应的活化能、加快反应速率，反应前后催化剂的质量和化学性质不变。'
    ],
    safety: [
      '10% H₂O₂ 溶液有氧化性和刺激性，避免溅到皮肤、眼睛和衣物；若溅到立即用大量清水冲洗。',
      'MnO₂ 粉末质轻，取用时轻拿轻放、避免扬尘；不要把广口瓶中的粉末直接倒进试管。用后把药匙擦净归位，废液与废渣分类投放。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '三孔试管架', x: -0.20, z: -0.08, fixed: true, data: {} });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号 空白对照', x: -0.29, z: -0.08, data: { level: 0, liquidColor: [208, 230, 238], turbid: false } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号 + FeCl₃', x: -0.20, z: -0.08, data: { level: 0, liquidColor: [208, 230, 238], turbid: false } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号 + MnO₂', x: -0.11, z: -0.08, data: { level: 0, liquidColor: [208, 230, 238], turbid: false } });
      K.mk(S, { uid: 'b_h2o2', model: 'reagentBottle', label: '10% H₂O₂ 溶液', x: -0.56, z: -0.25, data: { color: [210, 232, 240], glass: 'clear', level: 0.78, cap: [48, 118, 152], tagColor: [198, 76, 62] } });
      K.mk(S, { uid: 'b_mno2', model: 'reagentBottle', label: 'MnO₂ 粉末（广口瓶）', x: 0.02, z: -0.27, data: { wide: true, powder: true, powderColor: [42, 44, 50], stopper: 'glass', level: 0.55 } });
      K.mk(S, { uid: 'b_fecl3', model: 'dropperBottle', label: 'FeCl₃ 溶液（1 mol/L）', x: 0.21, z: -0.21, data: { color: [206, 154, 58], glass: 'clear', level: 0.62, tagColor: [178, 124, 46] } });
      K.mk(S, { uid: 'spatula', model: 'spatula', label: '药匙', x: 0.18, z: 0.13, data: { powder: false } });
      S.flags = { filled: { t1: false, t2: false, t3: false }, h2o2Done: false, ctrlObs: false, feAdded: false, loaded: false, mnAdded: false };
    },
    steps: [
      { text: '向①、②、③号试管各加入约 2 mL 10% H₂O₂ 溶液，保持液面相同', hint: '把 10% H₂O₂ 试剂瓶依次拖到①、②、③号试管上松手（或选中试剂瓶连续点“向下一支试管加约 2 mL”）；每管只加一次。', target: function (S) { return S.flags.h2o2Done ? null : 'b_h2o2'; }, done: function (S) { return !!S.flags.h2o2Done; } },
      { text: '静置观察①号试管（不加催化剂）的气泡情况', hint: '①号是空白对照：选中①号试管，点“静置观察（空白对照）”。', target: function (S) { return S.flags.h2o2Done && !S.flags.ctrlObs ? 't1' : null; }, done: function (S) { return !!S.flags.ctrlObs; } },
      { text: '向②号试管滴加 1 mol/L FeCl₃ 溶液，观察气泡快慢', hint: '把 FeCl₃ 滴瓶拖到②号试管上松手（或选中滴瓶点“滴入②号试管”）；立即产生较多气泡。', target: function (S) { return S.flags.ctrlObs && !S.flags.feAdded ? 'b_fecl3' : null; }, done: function (S) { return !!S.flags.feAdded; } },
      { text: '用药匙从 MnO₂ 广口瓶取少量粉末', hint: '把 MnO₂ 广口瓶拖到药匙上松手（或选中广口瓶点“用药匙取少量 MnO₂”）；不要把广口瓶直接倒向试管。', target: function (S) { return S.flags.feAdded && !S.flags.loaded ? 'b_mno2' : null; }, done: function (S) { return !!S.flags.loaded; } },
      { text: '把药匙上的少量 MnO₂ 粉末送入③号试管', hint: '把装有 MnO₂ 的药匙拖到③号试管上松手（或选中药匙点“送入③号试管”）；观察黑色粉末翻腾、大量气泡与白色泡沫。', target: function (S) { return S.flags.loaded && !S.flags.mnAdded ? 'spatula' : null; }, done: function (S) { return !!S.flags.mnAdded; } },
      { text: '比较③号、②号、①号的气泡快慢，归纳催化剂作用并记入记录本', hint: '气泡快慢：③号（MnO₂）＞②号（FeCl₃）＞①号（无催化剂）；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, sp = K.obj(S, 'spatula');
      if (obj.uid === 'b_h2o2') {
        if (f.h2o2Done) return [{ id: 'done', label: '三支试管均已加入 2 mL 10% H₂O₂', disabled: true }];
        var nx = nextEmpty(f);
        return [{ id: 'to-' + nx, label: '向' + tubeNum(nx) + '号试管加约 2 mL', primary: true, hint: '三支试管液面保持相同，只改变催化剂' }];
      }
      if (obj.uid === 't1') {
        if (!S.flags.h2o2Done) return [];
        if (S.flags.ctrlObs) return [{ id: 'observe', label: '已观察：几乎无气泡（空白对照）', disabled: true }];
        return [{ id: 'observe', label: '静置观察（空白对照）', primary: true, hint: '常温、无催化剂：H₂O₂ 分解很慢' }];
      }
      if (obj.uid === 'b_fecl3') {
        if (f.feAdded) return [{ id: 'to-t2', label: '已滴入②号试管（FeCl₃ 催化）', disabled: true }];
        if (!f.h2o2Done) return [{ id: 'to-t2', label: '先向三支试管各加入 2 mL H₂O₂', disabled: true }];
        if (!f.ctrlObs) return [{ id: 'to-t2', label: '先静置观察①号空白对照', disabled: true }];
        return [{ id: 'to-t2', label: '滴入②号试管', primary: true, hint: '1 mol/L FeCl₃ 溶液，滴加数滴' }];
      }
      if (obj.uid === 'b_mno2') {
        if (f.mnAdded) return [{ id: 'take', label: '已加入③号试管（MnO₂ 催化）', disabled: true }];
        if (!f.feAdded) return [{ id: 'take', label: '先完成②号 FeCl₃ 对照', disabled: true }];
        if (f.loaded || (sp && sp.data && sp.data.powder)) return [{ id: 'take', label: '药匙已取 MnO₂，送到③号试管', disabled: true }];
        return [{ id: 'take', label: '用药匙取少量 MnO₂', primary: true, hint: '黑色粉末，少量即可' }];
      }
      if (obj.uid === 'spatula') {
        if (obj.data && obj.data.powder) return [{ id: 'to-t3', label: '送入③号试管', primary: true, hint: '把药匙伸入管口，轻抖入管底' }];
        if (f.mnAdded) return [{ id: 'to-t3', label: 'MnO₂ 已送入③号试管', disabled: true }];
        return [];
      }
      return [];
    },
    act: function (S, obj, id) {
      if (obj.uid === 'b_h2o2' && /^to-t[123]$/.test(id)) return giveH2O2(S, obj, K.obj(S, id.slice(3)));
      if (obj.uid === 't1' && id === 'observe') return observeCtrl(S, obj);
      if (obj.uid === 'b_fecl3' && id === 'to-t2') return addFe(S, obj, K.obj(S, 't2'));
      if (obj.uid === 'b_mno2' && id === 'take') return takeMnO2(S, obj, K.obj(S, 'spatula'));
      if (obj.uid === 'spatula' && id === 'to-t3') return putMnO2(S, obj, K.obj(S, 't3'));
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (src.uid === 'b_h2o2') {
        if (dst.model === 'testTube') return wrap(giveH2O2(S, src, dst));
        return { handled: false, msg: '10% H₂O₂ 溶液应分别加入①、②、③号试管，每管约 2 mL，保持三支试管液面相同。', tone: 'warn' };
      }
      if (src.uid === 'b_fecl3') {
        if (dst.model === 'testTube' || dst.uid === 'rack') return wrap(addFe(S, src, dst));
        return { handled: false, msg: 'FeCl₃ 溶液应滴入②号试管，与①号空白、③号 MnO₂ 对照。', tone: 'warn' };
      }
      if (src.uid === 'b_mno2') {
        if (dst.uid === 'spatula') return wrap(takeMnO2(S, src, dst));
        if (dst.model === 'testTube') return { handled: false, msg: 'MnO₂ 是固体粉末，不能把广口瓶直接倒向试管；请先把广口瓶拖到药匙上取少量粉末，再把药匙送入③号试管。', tone: 'warn' };
        return { handled: false, msg: 'MnO₂ 广口瓶用于向药匙取粉：把广口瓶拖到药匙上松手。', tone: 'warn' };
      }
      if (src.uid === 'spatula') {
        if (dst.model === 'testTube') return wrap(putMnO2(S, src, dst));
        return { handled: false, msg: '把装有 MnO₂ 的药匙拖到③号试管上松手，把粉末送入试管。', tone: 'warn' };
      }
      if (src.model === 'testTube' && dst.uid === 'rack') {
        K.home(src);
        return { handled: true, msg: '已把' + (src.label || '试管') + '放回三孔试管架。', tone: 'ok' };
      }
      return null;
    },
    tag: function (S, o) {
      var f = S.flags, p = o.data || {};
      if (o.uid === 'rack') return f.h2o2Done ? '3 支 H₂O₂ 对照' : '3 支空试管';
      if (o.uid === 't1') return !f.filled.t1 ? '待加 H₂O₂' : f.ctrlObs ? '几乎无气泡（空白）' : '空白对照·待观察';
      if (o.uid === 't2') return !f.filled.t2 ? '待加 H₂O₂' : f.feAdded ? '较多气泡·FeCl₃ 催化' : '待加 FeCl₃';
      if (o.uid === 't3') return !f.filled.t3 ? '待加 H₂O₂' : f.mnAdded ? '大量气泡+泡沫·最剧烈' : (f.loaded ? '待送入 MnO₂' : '待加 MnO₂');
      if (o.uid === 'b_h2o2') return f.h2o2Done ? '已分装 3 管' : '10%·逐管加 2 mL';
      if (o.uid === 'b_fecl3') return f.feAdded ? '已滴入②号' : '1 mol/L·滴瓶';
      if (o.uid === 'b_mno2') return (f.loaded || f.mnAdded) ? '已取用 MnO₂' : '黑色粉末·广口瓶';
      if (o.uid === 'spatula') return p.powder ? '已取 MnO₂·待送入' : (f.mnAdded ? '已送完 MnO₂' : '空药匙');
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.ctrlObs) out.push({ uid: 't1', text: '①号空白：几乎无气泡', tone: 'ok' });
      if (f.feAdded) out.push({ uid: 't2', text: '②号 FeCl₃：较多气泡', tone: 'ok' });
      if (f.mnAdded) out.push({ uid: 't3', text: '③号 MnO₂：大量气泡 + 白色泡沫', tone: 'ok' });
      if (f.feAdded && f.mnAdded) out.push({ uid: 'rack', text: '气泡快慢：③＞②＞①', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, out = [];
      out.push({ label: '①号（10% H₂O₂，不加催化剂）', value: f.ctrlObs ? '几乎无气泡（分解很慢，空白对照）' : (allFilled(f) ? '待静置观察' : '待加入 H₂O₂') });
      out.push({ label: '②号（+ 1 mol/L FeCl₃ 溶液）', value: f.feAdded ? '立即产生较多气泡（Fe³⁺ 催化）' : '待滴加 FeCl₃ 溶液' });
      out.push({ label: '③号（+ 少量 MnO₂ 粉末）', value: f.mnAdded ? '大量气泡并形成白色泡沫（最剧烈）' : (f.loaded ? '药匙已取 MnO₂，待送入' : '待加入 MnO₂ 粉末') });
      out.push({ label: '催化剂效果比较', value: f.feAdded && f.mnAdded ? '③号（MnO₂）＞②号（FeCl₃）＞①号（无催化剂）' : '完成三组对照后显示' });
      out.push({ label: '反应原理', value: '2H₂O₂ —MnO₂ / Fe³⁺→ 2H₂O + O₂↑' });
      out.push({ label: '结论要点', value: f.feAdded && f.mnAdded ? '催化剂降低活化能、加快速率；反应前后质量和化学性质不变' : '完成三组对照后显示' });
      return out;
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.ctrlObs && f.feAdded && f.mnAdded)) return null;
      return {
        ok: true,
        title: '探究催化剂对过氧化氢分解速率的影响 · FeCl₃ 与 MnO₂ 对比',
        lines: [
          '三支试管各盛约 2 mL 10% H₂O₂ 溶液，液面相同；只改变催化剂，遵循控制变量法，用气泡产生的快慢和泡沫多少比较反应速率。',
          '①号（不加催化剂）：常温下几乎无气泡，H₂O₂ 分解很慢，作空白对照。',
          '②号（滴加 1 mol/L FeCl₃ 溶液）：立即产生较多气泡，溶液略带浅黄色，说明 Fe³⁺ 对 H₂O₂ 分解有催化作用。',
          '③号（加入少量 MnO₂ 粉末）：黑色粉末先翻腾后沉到管底，管内迅速产生大量气泡并涌出白色泡沫，反应最剧烈。',
          '气泡产生快慢：③号（MnO₂）＞②号（FeCl₃）＞①号（无催化剂）。',
          '结论：催化剂能加快 H₂O₂ 的分解速率（2H₂O₂ → 2H₂O + O₂↑）；MnO₂ 与 Fe³⁺ 都能催化该反应，其中 MnO₂ 的催化效果比 FeCl₃ 更明显。催化剂通过降低反应活化能加快反应，反应前后其质量和化学性质不变。'
        ],
        exp: '探究催化剂对过氧化氢分解速率的影响（FeCl₃ 与 MnO₂ 对比）',
        sum: '①号（无催化剂）几乎无气泡；②号（FeCl₃ 电离出的 Fe³⁺）立即产生较多气泡；③号（MnO₂）迅速产生大量气泡并形成白色泡沫。气泡快慢 ③号＞②号＞①号，说明催化剂能加快 H₂O₂ 分解（2H₂O₂ → 2H₂O + O₂↑），其中 MnO₂ 的催化效果比 FeCl₃ 更明显；催化剂降低活化能，反应前后质量和化学性质不变。'
      };
    }
  });
})();
