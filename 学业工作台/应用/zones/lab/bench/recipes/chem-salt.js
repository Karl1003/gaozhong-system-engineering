
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }

  function addSalt(S) {
    var f = S.flags, b = K.obj(S, 'beaker'), s = K.obj(S, 'sample');
    if (f.saltIn) return msg('粗盐样品已经加入烧杯。', '');
    f.saltIn = true; K.home(s);
    s.data.taken = true; s.data.takenAt = K.nowSec(); s.data.takenDur = 0.9;
    K.lvl(b.data, 0, 0.4); b.data.liquidColor = [228, 236, 240];
    b.data.precipFrom = [210, 202, 182]; b.data.precip = [196, 186, 164]; K.grow(b.data, 'precip', 1.3); K.fx(S, 1.6);
    return msg('取少量粗盐样品放入烧杯：白色粗盐中混有黄褐色难溶性泥沙。', 'ok');
  }
  function addWater(S) {
    var f = S.flags, b = K.obj(S, 'beaker'), w = K.obj(S, 'wash');
    if (!f.saltIn) return msg('烧杯里还没有粗盐样品：先把粗盐样品加入烧杯。', 'warn');
    if (f.water) return msg('已经加入蒸馏水。', '');
    K.lvl(b.data, 0.52, 1.2); K.tint(b.data, 'liquid', [226, 234, 236], 1.2);
    b.data.turbid = true; b.data.turbidColor = [224, 231, 232]; b.data.turbidAt = K.nowSec(); b.data.turbidDur = 1.2;
    f.water = true; K.home(w);
    var wd = w.data; wd.flow = true; wd.flowAt = K.nowSec(); wd.flowDur = 1.5; K.fx(S, 1.9);
    return msg('向烧杯中加入适量蒸馏水（约 20 mL）：粗盐逐渐溶解，水略显浑浊，泥沙沉在杯底。', 'ok');
  }
  function stir(S) {
    var f = S.flags, b = K.obj(S, 'beaker'), r = K.obj(S, 'rod');
    if (!f.saltIn) return msg('烧杯中没有粗盐：先取粗盐样品放入烧杯。', 'warn');
    if (!f.water) return msg('还没有加蒸馏水：溶解粗盐需要先加适量蒸馏水。', 'warn');
    if (f.filtered) return msg('溶液已经过滤完成，不需要再搅拌。', '');
    if (f.stirred) return msg('已经充分搅拌，粗盐基本溶解，杯底只剩不溶性泥沙。', '');
    K.lvl(b.data, 0.52, 0.5); K.tint(b.data, 'liquid', [224, 238, 244], 1.3); b.data.turbid = false;
    b.data.precipFrom = Array.isArray(b.data.precip) ? b.data.precip.slice() : [196, 186, 164]; b.data.precip = [154, 132, 102]; K.grow(b.data, 'precip', 1.5);
    b.data.swirlAt = K.nowSec(); b.data.swirlDur = 1.6;
    f.stirred = true; K.home(r); r.data.tipColor = [224, 238, 244]; K.fx(S, 2.0);
    return msg('用玻璃棒轻轻搅拌：粗盐逐渐溶解，杯底剩下的黄褐色固体是不溶性泥沙。', 'ok');
  }
  function filter(S) {
    var f = S.flags, b = K.obj(S, 'beaker'), fl = K.obj(S, 'funnel'), b2 = K.obj(S, 'beaker2');
    if (!f.saltIn) return msg('烧杯中还没有粗盐。', 'warn');
    if (!f.water) return msg('还要先加蒸馏水溶解粗盐。', 'warn');
    if (!f.stirred) return msg('粗盐还没有充分溶解：先用玻璃棒搅拌，让粗盐溶解后再过滤。', 'warn');
    if (f.filtered) return msg('过滤已经完成：泥沙留在滤纸上，滤液已在下方烧杯中。', '');
    var tm = K.nowSec(), fd = fl.data;
    K.lvl(b.data, 0.02, 0.9); K.tint(b.data, 'liquid', [226, 238, 244], 0.9); b.data.precip = null; delete b.data.precipAt; delete b.data.precipDur; delete b.data.precipFrom;
    fd.residueColor = [156, 132, 100]; fd.residue = true; K.tint(fd, 'resColor', [156, 132, 100], 1.2); K.grow(fd, 'residue', 1.6);
    fd.wet = true; fd.wetAt = tm; fd.wetDur = 1.4;
    fd.dripping = true; fd.dripAt = tm; fd.dripDur = 3.6;
    K.lvl(b2.data, 0.42, 1.7); b2.data.precip = null; K.tint(b2.data, 'liquid', [216, 236, 244], 1.4);
    f.filtered = true; K.home(b); K.fx(S, 2.6);
    return msg('沿玻璃棒把粗盐溶液倒入漏斗（一贴、二低、三靠）：泥沙留在滤纸上，澄清滤液经漏斗颈流入下方烧杯。', 'ok');
  }
  function pourFiltrate(S) {
    var f = S.flags, b2 = K.obj(S, 'beaker2'), ev = K.obj(S, 'evap');
    if (!f.filtered) return msg('还没有过滤得到澄清滤液：先把粗盐溶液沿玻璃棒倒入漏斗过滤。', 'warn');
    if (f.inEvap) return msg('澄清滤液已经倒入蒸发皿。', '');
    K.lvl(b2.data, 0, 0.9);
    var ed = ev.data, tm = K.nowSec();
    ed.solution = true; ed.solutionAt = tm; ed.solutionDur = 1.1; K.tint(ed, 'liquid', [208, 234, 244], 1.1);
    ed.solid = false; delete ed.solidAt; delete ed.solidDur; delete ed.steamFadeAt; delete ed.steamFadeDur; ed.steam = false; ed.heating = false;
    var fd = K.obj(S, 'funnel').data; fd.dripping = false;
    f.inEvap = true; K.home(b2); K.fx(S, 1.7);
    return msg('把澄清滤液倒入蒸发皿：滤液无色透明，可以蒸发结晶了。', 'ok');
  }
  function placeEvap(S) {
    var f = S.flags, ev = K.obj(S, 'evap'), tr = K.obj(S, 'tripod');
    if (!f.inEvap) return msg('蒸发皿里还没有滤液：先把澄清滤液倒入蒸发皿。', 'warn');
    if (f.onTripod) return msg('蒸发皿已经放在三脚架的石棉网上。', '');
    ev.x = tr.x; ev.z = tr.z; ev.fixed = true; K.tween(ev.data, 'lift', 0.18, 0.85); ev.data.onTripod = true;
    f.onTripod = true; K.fx(S, 1.3);
    return msg('把蒸发皿平稳放在三脚架的石棉网上：蒸发皿可以直接受热，无需垫石棉网以外的其他容器。', 'ok');
  }
  function heat(S) {
    var f = S.flags, ev = K.obj(S, 'evap'), lamp = K.obj(S, 'lamp'), tr = K.obj(S, 'tripod');
    if (!f.inEvap) return msg('蒸发皿里还没有滤液。', 'warn');
    if (!f.onTripod) return msg('蒸发皿还没有放在三脚架上：先拖蒸发皿到三脚架（或选中蒸发皿点“放到三脚架上”）。', 'warn');
    if (f.heating) return msg('正在加热蒸发：蒸发皿中液体受热，水蒸气不断逸出。', '');
    if (f.stopped) return msg('已经停止加热并利用余热蒸干，得到白色精盐。', 'warn');
    var tm = K.nowSec();
    lamp.x = tr.x; lamp.z = tr.z; lamp.fixed = true; lamp.data.lit = true;
    ev.data.heating = true; ev.data.heatAt = tm; ev.data.heatDur = 1.4; ev.data.steam = true; delete ev.data.steamFadeAt; ev.data.solution = true; ev.data.solid = false; delete ev.data.solidAt; delete ev.data.solidDur;
    f.heating = true; K.fx(S, 2.2);
    return msg('点燃酒精灯用外焰加热蒸发皿，并用玻璃棒不断搅拌：液体受热浓缩，出现大量水蒸气（不断搅拌防止液滴飞溅）。', 'ok');
  }
  function stopHeat(S) {
    var f = S.flags, ev = K.obj(S, 'evap'), lamp = K.obj(S, 'lamp');
    if (!f.heating) return msg('现在没有在加热：先点燃酒精灯加热蒸发。', 'warn');
    var tm = K.nowSec(); lamp.data.lit = false; ev.data.heating = false; ev.data.steam = false; ev.data.steamFadeAt = tm; ev.data.steamFadeDur = 2.6; ev.data.solid = true; ev.data.solidAt = tm; ev.data.solidDur = 2.3; ev.data.solution = false;
    f.heating = false; f.stopped = true; K.fx(S, 2.8);
    return msg('出现较多固体时停止加热：盖灭酒精灯，利用余热蒸干，白色晶体在蒸发皿中逐渐析出，得到纯净的精盐。', 'ok');
  }

  K.add({
    id: 'chem-bench-salt', station: 'bench', subject: 'chem', title: '粗盐中难溶性杂质的去除（溶解 · 过滤 · 蒸发结晶）',
    goal: '通过溶解、过滤、蒸发结晶除去粗盐中的难溶性泥沙，理解“一贴、二低、三靠”和“出现较多固体时停止加热”。',
    note: ['步骤：取粗盐 → 加蒸馏水溶解 → 玻璃棒搅拌 → 过滤 → 倒出滤液 → 蒸发皿放三脚架 → 酒精灯加热 → 出现较多固体时停止加热。', '过滤操作口诀：一贴（滤纸紧贴漏斗内壁）、二低（滤纸边缘低于漏斗口、液面低于滤纸边缘）、三靠（烧杯口紧靠玻璃棒、玻璃棒末端轻靠三层滤纸处、漏斗下端紧靠烧杯内壁）。', '蒸发时用玻璃棒不断搅拌，防止局部过热造成液滴飞溅；出现较多固体时停止加热，利用余热蒸干。'],
    safety: ['加热蒸发时酒精灯用外焰，试管夹/蒸发皿夹取用；不要用手触摸加热后的蒸发皿和三脚架（防止烫伤）。', '酒精灯用灯帽盖灭，禁止用嘴吹灭；过滤时玻璃棒轻靠三层滤纸处，防止戳破滤纸。'],
    setup: function (S) {
      K.mk(S, { uid: 'sample', model: 'sampleDish', label: '粗盐样品（含泥沙）', x: -0.68, z: 0.30, data: { color: [214, 206, 186] } });
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（粗盐溶液）', x: -0.50, z: 0.04, data: { contents: [], level: 0, liquidColor: [228, 236, 240], precip: null, gas: false, bubbles: false, steam: false } });
      K.mk(S, { uid: 'wash', model: 'washBottle', label: '蒸馏水洗瓶', x: -0.80, z: 0.12, data: {} });
      K.mk(S, { uid: 'rod', model: 'glassRod', label: '玻璃棒', x: -0.34, z: 0.27, data: { tipColor: null } });
      K.mk(S, { uid: 'funnel', model: 'funnel', label: '过滤装置（漏斗与滤纸）', x: -0.14, z: 0.10, fixed: true, data: { residue: false, wet: false, dripping: false } });
      K.mk(S, { uid: 'beaker2', model: 'beaker', label: '滤液烧杯（承接滤液）', x: -0.08, z: 0.10, data: { contents: [], level: 0, liquidColor: [216, 236, 244], precip: null, gas: false, bubbles: false, steam: false } });
      K.mk(S, { uid: 'tripod', model: 'tripod', label: '三脚架（石棉网）', x: 0.36, z: -0.03, fixed: true, data: {} });
      K.mk(S, { uid: 'evap', model: 'evaporatingDish', label: '蒸发皿', x: 0.66, z: 0.22, data: { solution: false, solid: false, heating: false, steam: false, lift: 0 } });
      K.mk(S, { uid: 'lamp', model: 'alcoholLamp', label: '酒精灯', x: 0.78, z: -0.04, data: { lit: false } });
    },
    steps: [
      { text: '取粗盐样品放入烧杯', hint: '把表面皿中的粗盐样品拖到烧杯（或选中粗盐样品点“把粗盐样品加入烧杯”）。', target: function (S) { return !S.flags.saltIn ? 'sample' : null; }, done: function (S) { return !!S.flags.saltIn; } },
      { text: '向烧杯中加入适量蒸馏水', hint: '拖动蒸馏水洗瓶到烧杯，或选中洗瓶点“向烧杯加蒸馏水”。', target: function (S) { return S.flags.saltIn && !S.flags.water ? 'wash' : null; }, done: function (S) { return !!S.flags.water; } },
      { text: '用玻璃棒搅拌，使粗盐充分溶解', hint: '拖动玻璃棒到烧杯（或选中玻璃棒点“伸入烧杯搅拌”）；不溶性泥沙沉在杯底。', target: function (S) { return S.flags.water && !S.flags.stirred ? 'rod' : null; }, done: function (S) { return !!S.flags.stirred; } },
      { text: '沿玻璃棒把粗盐溶液倒入漏斗过滤', hint: '把烧杯拖到漏斗/承接烧杯处，或选中烧杯点“沿玻璃棒倒入漏斗过滤”；滤纸上留下泥沙，滤液澄清。', target: function (S) { return S.flags.stirred && !S.flags.filtered ? 'beaker' : null; }, done: function (S) { return !!S.flags.filtered; } },
      { text: '把澄清滤液倒入蒸发皿', hint: '拖动承接滤液的烧杯到蒸发皿（或选中滤液烧杯点“把滤液倒入蒸发皿”）。', target: function (S) { return S.flags.filtered && !S.flags.inEvap ? 'beaker2' : null; }, done: function (S) { return !!S.flags.inEvap; } },
      { text: '把蒸发皿平稳放在三脚架的石棉网上', hint: '拖动蒸发皿到三脚架（或选中蒸发皿点“放到三脚架上”）。', target: function (S) { return S.flags.inEvap && !S.flags.onTripod ? 'evap' : null; }, done: function (S) { return !!S.flags.onTripod; } },
      { text: '点燃酒精灯加热蒸发，并用玻璃棒不断搅拌', hint: '把酒精灯拖到三脚架/蒸发皿处，或选中酒精灯点“点燃并加热蒸发”；观察水蒸气和液体浓缩。', target: function (S) { return S.flags.onTripod && !S.flags.heating && !S.flags.stopped ? 'lamp' : null; }, done: function (S) { return !!S.flags.heating || !!S.flags.stopped; } },
      { text: '出现较多固体时停止加热，利用余热蒸干', hint: '选中蒸发皿（或酒精灯）点“停止加热（利用余热蒸干）”；盖灭酒精灯，观察白色精盐析出。', target: function (S) { return S.flags.heating ? 'evap' : null; }, done: function (S) { return !!S.flags.stopped; } },
      { text: '把实验现象和结论记入记录本', hint: '点击“记录本”或“记入记录本”，把溶解、过滤、蒸发结晶的现象与结论记下来。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'sample' && !f.saltIn) return [{ id: 'add', label: '把粗盐样品加入烧杯', primary: true }];
      if (obj.uid === 'wash' && f.saltIn && !f.water) return [{ id: 'pour', label: '向烧杯加蒸馏水', primary: true }];
      if (obj.uid === 'rod' && f.saltIn && f.water && !f.stirred && !f.filtered) return [{ id: 'stir', label: '伸入烧杯搅拌', primary: true }];
      if (obj.uid === 'beaker' && f.saltIn && f.water && f.stirred && !f.filtered) return [{ id: 'filter', label: '沿玻璃棒倒入漏斗过滤', primary: true }];
      if (obj.uid === 'beaker2' && f.filtered && !f.inEvap) return [{ id: 'pour', label: '把滤液倒入蒸发皿', primary: true }];
      if (obj.uid === 'evap') {
        if (f.inEvap && !f.onTripod) return [{ id: 'place', label: '放到三脚架上', primary: true }];
        if (f.heating) return [{ id: 'stop', label: '停止加热（利用余热蒸干）', primary: true }];
      }
      if (obj.uid === 'lamp') {
        if (f.onTripod && f.inEvap && !f.heating && !f.stopped) return [{ id: 'heat', label: '点燃并加热蒸发', primary: true }];
        if (f.heating) return [{ id: 'stop', label: '盖灭酒精灯（利用余热蒸干）', primary: true }];
      }
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'add') return addSalt(S);
      if (id === 'pour') { if (obj.uid === 'wash') return addWater(S); if (obj.uid === 'beaker2') return pourFiltrate(S); }
      if (id === 'stir') return stir(S);
      if (id === 'filter') return filter(S);
      if (id === 'place') return placeEvap(S);
      if (id === 'heat') return heat(S);
      if (id === 'stop') return stopHeat(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var r = null;
      if (src.uid === 'sample' && dst.uid === 'beaker') r = addSalt(S);
      else if (src.uid === 'wash' && dst.uid === 'beaker') r = addWater(S);
      else if (src.uid === 'rod' && dst.uid === 'beaker') r = stir(S);
      else if (src.uid === 'beaker' && (dst.uid === 'funnel' || dst.uid === 'beaker2')) r = filter(S);
      else if (src.uid === 'beaker2' && dst.uid === 'evap') r = pourFiltrate(S);
      else if (src.uid === 'evap' && dst.uid === 'tripod') r = placeEvap(S);
      else if (src.uid === 'lamp' && (dst.uid === 'tripod' || dst.uid === 'evap')) r = heat(S);
      if (r) r.handled = true;
      return r;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'sample') return f.saltIn ? '已取用' : '粗盐（含泥沙）';
      if (obj.uid === 'beaker') return f.filtered ? '溶液已过滤' : (f.stirred ? '粗盐溶解，泥沙沉底' : (f.water ? '粗盐逐渐溶解' : (f.saltIn ? '粗盐样品' : '空烧杯')));
      if (obj.uid === 'wash') return f.water ? '已加入蒸馏水' : '蒸馏水';
      if (obj.uid === 'rod') return f.stirred ? '已搅拌' : '';
      if (obj.uid === 'funnel') return f.filtered ? '滤纸上有泥沙' : '漏斗内滤纸贴紧';
      if (obj.uid === 'beaker2') return f.inEvap ? '滤液已倒出' : (f.filtered ? '滤液澄清' : '空烧杯（承接滤液）');
      if (obj.uid === 'evap') return f.stopped ? '白色精盐（余热蒸干）' : (f.heating ? '加热蒸发中' : (f.inEvap ? '澄清滤液' : '空蒸发皿'));
      if (obj.uid === 'tripod') return f.onTripod ? '蒸发皿在石棉网上' : '';
      if (obj.uid === 'lamp') return f.heating ? '加热中' : (f.stopped ? '已盖灭' : '');
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.saltIn && !f.water) out.push({ uid: 'beaker', text: '烧杯底部有白色粗盐和泥沙固体', tone: 'info' });
      if (f.water && !f.stirred) out.push({ uid: 'beaker', text: '粗盐开始溶解，水略显浑浊，泥沙沉底', tone: 'info' });
      if (f.stirred && !f.filtered) out.push({ uid: 'beaker', text: '粗盐溶解，杯底剩黄褐色不溶性泥沙', tone: 'info' });
      if (f.filtered) out.push({ uid: 'funnel', text: '滤纸上留下不溶性泥沙', tone: 'ok' });
      if (f.filtered && !f.inEvap) out.push({ uid: 'beaker2', text: '滤液澄清透明', tone: 'ok' });
      if (f.inEvap && !f.heating && !f.stopped) out.push({ uid: 'evap', text: '蒸发皿中澄清滤液', tone: 'info' });
      if (f.heating) out.push({ uid: 'evap', text: '大量水蒸气逸出，液体受热浓缩', tone: 'ok' });
      if (f.stopped) out.push({ uid: 'evap', text: '出现较多白色固体（精盐），停止加热后利用余热蒸干', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '溶解', value: f.stirred ? '粗盐溶解，杯底剩不溶性泥沙' : (f.water ? '粗盐部分溶解' : (f.saltIn ? '粗盐与泥沙固体' : '尚未取粗盐')) },
        { label: '过滤', value: f.filtered ? '滤纸上留有泥沙，滤液澄清' : (f.stirred ? '可以过滤了' : '尚未过滤') },
        { label: '蒸发', value: f.stopped ? '白色精盐析出（余热蒸干）' : (f.heating ? '酒精灯外焰加热，水蒸气逸出' : (f.onTripod ? '蒸发皿已放三脚架' : (f.inEvap ? '滤液已倒入蒸发皿' : '尚未蒸发'))) },
        { label: '操作要点', value: '一贴二低三靠；玻璃棒搅拌；较多固体时停止加热' }
      ];
    },
    result: function (S) {
      if (!S.flags.stopped) return null;
      return {
        ok: true, title: '提纯完成 · 粗盐中难溶性杂质的去除',
        lines: [
          '溶解：粗盐溶于水，不溶性泥沙沉在烧杯底部；用玻璃棒搅拌可加快溶解。',
          '过滤：一贴（滤纸紧贴漏斗内壁）、二低（滤纸边缘低于漏斗口、液面低于滤纸边缘）、三靠（烧杯口紧靠玻璃棒、玻璃棒末端轻靠三层滤纸处、漏斗下端紧靠烧杯内壁）。滤纸上留下泥沙，滤液澄清。',
          '蒸发结晶：蒸发皿放在三脚架上用酒精灯外焰加热，玻璃棒不断搅拌防止液滴飞溅；出现较多固体时停止加热，利用余热蒸干，得到白色精盐。',
          '结论：粗盐中的难溶性杂质可通过溶解、过滤、蒸发结晶除去。'
        ],
        exp: '粗盐中难溶性杂质的去除', sum: '取粗盐加蒸馏水溶解（玻璃棒搅拌）→ 沿玻璃棒过滤（一贴二低三靠，泥沙留在滤纸）→ 滤液倒蒸发皿放三脚架 → 酒精灯外焰加热并搅拌 → 出现较多固体时停止加热余热蒸干，得白色精盐。'
      };
    }
  });
})();
