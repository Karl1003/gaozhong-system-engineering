
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function wrap(r) { return { handled: true, msg: r && r.msg, tone: (r && r.tone) || '' }; }
  function O(S, uid) { return K.obj(S, uid); }
  var FECL3 = [232, 196, 92], FE2 = [224, 190, 92], PALE = [238, 226, 164], DARK = [218, 172, 70], NA2 = [206, 230, 236], COLOID = [150, 64, 32];

  function addWater(S, src) {
    var f = S.flags, bk = O(S, 'beaker');
    if (f.water) return msg('烧杯里已经加入蒸馏水，接下来点燃酒精灯加热至沸腾。', '');
    if (f.boiling || f.colloid) return msg('烧杯已经在加热或已滴入 FeCl₃，不要继续加水。', 'warn');
    f.water = true; K.home(src);
    K.lvl(bk.data, 0.42, 0.9); K.tint(bk.data, 'liquid', [210, 234, 240], 0.8);
    K.fx(S, 1.3);
    return msg('向烧杯中加入约 30 mL 蒸馏水：制 Fe(OH)₃ 胶体要用蒸馏水，不能用自来水。', 'ok');
  }

  function heat(S) {
    var f = S.flags, lamp = O(S, 'lamp'), bk = O(S, 'beaker');
    if (lamp.data.lit) return msg('酒精灯正在加热，烧杯中的水保持沸腾。', '');
    if (!f.water) return msg('烧杯里还没有水：先把蒸馏水洗瓶拖到烧杯中加入蒸馏水。', 'warn');
    if (f.colloidDone) return msg('Fe(OH)₃ 胶体已经制好并停止加热，不需要再点燃酒精灯。', 'warn');
    lamp.data.lit = true; lamp.x = O(S, 'tripod').x; lamp.z = O(S, 'tripod').z;
    f.boiling = true;
    var d = bk.data; d.bubbles = true; d.steam = true; d.swirlAt = K.nowSec(); d.swirlDur = 1.3;
    K.fx(S, 2.0);
    return msg('点燃酒精灯并移到三脚架下：烧杯中的蒸馏水逐渐沸腾，水蒸气上升。水沸腾后向沸水中逐滴加入饱和 FeCl₃ 溶液。', 'ok');
  }

  function snuff(S) {
    var f = S.flags, lamp = O(S, 'lamp'), bk = O(S, 'beaker');
    if (!lamp.data.lit) return msg('酒精灯已经熄灭。', '');
    if (!f.colloid) return msg('水还在沸腾、尚未加入饱和 FeCl₃ 制得胶体：先向沸水中逐滴加入饱和 FeCl₃ 溶液，再停止加热。', 'warn');
    lamp.data.lit = false; bk.data.bubbles = false; bk.data.steam = false;
    f.colloidDone = true; K.home(lamp); K.fx(S, 1.2);
    return msg('用灯帽盖灭酒精灯（不可用嘴吹灭）：停止加热，烧杯中得到红褐色透明 Fe(OH)₃ 胶体，不是沉淀。', 'ok');
  }

  function addColloid(S, src) {
    var f = S.flags, bk = O(S, 'beaker'), d = bk.data, t0 = K.nowSec();
    if (!f.boiling) return msg('先点燃酒精灯把蒸馏水煮沸，再向沸水中逐滴加入饱和 FeCl₃ 溶液；冷水或热水不能制得胶体。', 'warn');
    if (f.colloid) return msg('已经滴入饱和 FeCl₃ 溶液，红褐色胶体已形成；现在盖灭酒精灯停止加热。', '');
    f.colloid = true;
    K.tint(d, 'liquid', COLOID, 2.2); d.colloid = true; d.colloidAt = t0; d.colloidDur = 2.0; d.swirlAt = t0; d.swirlDur = 1.6;
    K.home(src); K.fx(S, 2.8);
    return msg('向沸水中逐滴加入饱和 FeCl₃ 溶液，继续煮沸：FeCl₃ + 3H₂O =(△) Fe(OH)₃(胶体) + 3HCl，液体变为红褐色透明胶体（不是沉淀）。', 'ok');
  }

  function addAcid(S, src) {
    var f = S.flags, t2 = O(S, 't2'), t3 = O(S, 't3'), t0 = K.nowSec();
    if (f.acidAdded) return msg('③号试管已经加入少量浓硫酸，颜色已变浅、保持澄清。', '');
    f.acidAdded = true;
    K.tint(t3.data, 'liquid', PALE, 1.4); K.lvl(t3.data, 0.44, 0.6); t3.data.swirlAt = t0; t3.data.swirlDur = 1.3;
    t2.data.turbid = true; t2.data.turbidColor = [226, 200, 146]; t2.data.turbidAt = t0; t2.data.turbidDur = 2.2; K.tint(t2.data, 'liquid', DARK, 2.0); t2.data.swirlAt = t0; t2.data.swirlDur = 1.4;
    K.home(src); K.fx(S, 2.5);
    return msg('向③号试管滴入少量浓硫酸：c(H⁺) 增大，Fe³⁺ + 3H₂O ⇌ Fe(OH)₃ + 3H⁺ 逆向移动，③号颜色变浅、保持澄清；②号不加酸，颜色加深并略显浑浊。', 'ok');
  }

  function testPh(S, src, which) {
    var f = S.flags, p = O(S, 'phPaper').data, t0 = K.nowSec();
    if (which === 'a') {
      if (f.phA) return msg('①号 pH 试纸已经滴加饱和 Na₂CO₃ 溶液，呈蓝色。', '');
      f.phA = true; p.a = true; p.aAt = t0; p.aDur = 1.3;
      K.home(src); K.fx(S, 1.7);
      return msg('①号 pH 试纸滴加饱和 Na₂CO₃ 溶液：CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻，溶液显碱性（pH≈11），广范 pH 试纸变蓝。', 'ok');
    }
    if (f.phB) return msg('②号 pH 试纸已经滴加 FeCl₃ 溶液，呈红/橙色。', '');
    f.phB = true; p.b = true; p.bAt = t0; p.bDur = 1.3;
    K.home(src); K.fx(S, 1.7);
    return msg('②号 pH 试纸滴加 FeCl₃ 溶液：Fe³⁺ + 3H₂O ⇌ Fe(OH)₃ + 3H⁺，溶液显酸性（pH≈2），广范 pH 试纸变红/橙色。', 'ok');
  }

  function putHot(S, tube) {
    var f = S.flags, bath = O(S, 'bath'), bd = bath.data, t0 = K.nowSec();
    if (f.sodaHot) return msg('⑤号试管已经在 80℃ 水浴中完成去油污。', '');
    if (tube.uid !== 't5') return msg('水浴比较只用⑤号含油污的纯碱试管；④号留在试管架上作冷水对照，不要放入水浴。', 'warn');
    if (!f.phB) return msg('先用 pH 试纸分别测出 Na₂CO₃ 溶液和 FeCl₃ 溶液的酸碱性，再比较热纯碱去油污效果。', 'warn');
    tube.hidden = true; tube.x = bath.x; tube.z = bath.z;
    bd.noTubes = false; bd.tubeCount = 1; K.tween(bd, 'tubeColor', NA2, 1.0);
    bd.oil = true; bd.oilAt = t0; bd.oilFadeAt = t0 + 0.9; bd.oilFadeDur = 2.2;
    f.sodaHot = true; K.home(tube); K.fx(S, 3.4);
    return msg('把⑤号试管放入 80℃ 恒温水浴锅：CO₃²⁻ 水解吸热，升温促进水解，溶液中 c(OH⁻) 增大；同时温度升高加快油脂水解与乳化，油污逐渐消失。④号冷水对照中的油污仍在水面。', 'ok');
  }

  K.add({
    id: 'chem-bench-hydrolysis', station: 'bench', subject: 'chem', title: '盐类水解的应用',
    goal: '完成四组盐类水解实验：向沸水中滴饱和 FeCl₃ 制红褐色 Fe(OH)₃ 胶体并与 FeCl₃ 溶液对照；Fe₂(SO₄)₃ 溶液加少量浓硫酸抑制水解；用广范 pH 试纸测饱和 Na₂CO₃ 与 FeCl₃ 溶液的酸碱性；比较 80℃ 热纯碱与冷纯碱去除油污的效果。',
    note: ['①号试管为黄色 FeCl₃ 溶液对照；②号试管 Fe₂(SO₄)₃ 不加酸，③号试管 Fe₂(SO₄)₃ 加少量浓硫酸，比较两者颜色差异。', '烧杯放在三脚架上：先用蒸馏水洗瓶加入蒸馏水，点燃酒精灯加热至沸腾，再向沸水中逐滴加入饱和 FeCl₃ 溶液，继续煮沸至红褐色后盖灭酒精灯。', '用胶头滴管/试剂瓶取液：把饱和 Na₂CO₃ 溶液瓶拖到 pH 试纸左侧（①号），把 FeCl₃ 溶液瓶拖到 pH 试纸右侧（②号）。', '⑤号试管含油污的纯碱溶液放入 80℃ 恒温水浴锅，④号试管留在架上作冷水对照；观察油污是否消失。', '操作：把试剂瓶/滴瓶/试管拖到目标物件上方松手，或选中物件点右侧动作按钮；错误试剂与顺序会被拦截并给出提示。'],
    safety: ['浓硫酸具有强腐蚀性和脱水性：取用少量、沿管壁缓慢滴入，绝不能溅到皮肤；稀释浓硫酸时只能把浓硫酸缓缓倒入水中并搅拌。', 'Fe(OH)₃ 胶体制备时水要保持沸腾，向沸水中逐滴加入饱和 FeCl₃ 溶液，继续煮沸至红褐色；不要用玻璃棒搅拌过度，以免胶体聚沉。', '酒精灯用灯帽盖灭，禁止用嘴吹灭；加热时管口不要对着人，戴护目镜。', '含 Fe³⁺ 的废液倒入重金属废液桶，碱性废液倒入碱性废液桶，不能直接排入下水道。'],
    setup: function (S) {
      K.mk(S, { uid: 'tripod', model: 'tripod', label: '三脚架（石棉网）', x: -0.62, z: 0.04, fixed: true, data: {} });
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯（制 Fe(OH)₃ 胶体）', x: -0.62, z: 0.04, fixed: true, data: { lift: 0.18, contents: [], level: 0, liquidColor: [210, 234, 240], bubbles: false, steam: false, colloid: false } });
      K.mk(S, { uid: 'lamp', model: 'alcoholLamp', label: '酒精灯', x: -0.86, z: 0.20, data: { lit: false } });
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '四孔试管架', x: -0.20, z: -0.05, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号试管（FeCl₃ 对照）', x: -0.335, z: -0.05, data: { level: 0.38, liquidColor: FECL3, precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号试管（Fe₂(SO₄)₃ 不加酸）', x: -0.245, z: -0.05, data: { level: 0.38, liquidColor: FE2, precip: null, turbid: false } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号试管（Fe₂(SO₄)₃ + 少量浓硫酸）', x: -0.155, z: -0.05, data: { level: 0.38, liquidColor: FE2, precip: null } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '④号试管（冷纯碱 + 油污）', x: -0.065, z: -0.05, data: { level: 0.38, liquidColor: NA2, precip: null, oil: true, oilQuiet: true } });
      K.mk(S, { uid: 't5', model: 'testTube', label: '⑤号试管（热纯碱 + 油污）', x: 0.72, z: -0.12, data: { level: 0.38, liquidColor: NA2, precip: null, oil: true, oilQuiet: true } });
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '80℃ 恒温水浴锅', x: 0.38, z: -0.06, fixed: true, data: { running: true, temp: 80, tubeColor: NA2, bubbles: false, noTubes: true, tubeCount: 0, oil: false, oilQuiet: true } });
      K.mk(S, { uid: 'phPaper', model: 'phPaper', label: 'pH 试纸（①Na₂CO₃ ②FeCl₃）', x: 0.12, z: 0.22, data: { a: false, b: false } });
      K.mk(S, { uid: 'wash', model: 'washBottle', label: '蒸馏水洗瓶', x: -0.38, z: 0.22, data: {} });
      K.mk(S, { uid: 'b_fe2so43', model: 'reagentBottle', label: 'Fe₂(SO₄)₃ 溶液（0.1 mol·L⁻¹）', x: -0.78, z: -0.27, data: { color: FE2, glass: 'clear', level: 0.72, cap: [180, 128, 44], tagColor: [186, 144, 42] } });
      K.mk(S, { uid: 'b_h2so4c', model: 'reagentBottle', label: '浓硫酸（98%，强腐蚀）', x: -0.61, z: -0.27, data: { color: [230, 234, 230], glass: 'clear', level: 0.64, cap: [58, 66, 74], tagColor: [206, 62, 50] } });
      K.mk(S, { uid: 'b_fecl3sat', model: 'dropperBottle', label: '饱和 FeCl₃ 溶液（滴瓶）', x: -0.44, z: -0.27, data: { color: [190, 132, 58], glass: 'clear', level: 0.60, tagColor: [176, 118, 42] } });
      K.mk(S, { uid: 'b_fecl3', model: 'reagentBottle', label: 'FeCl₃ 溶液（0.1 mol·L⁻¹）', x: -0.27, z: -0.27, data: { color: FECL3, glass: 'clear', level: 0.72, cap: [182, 126, 48], tagColor: [186, 144, 42] } });
      K.mk(S, { uid: 'b_na2co3', model: 'reagentBottle', label: '饱和 Na₂CO₃ 溶液', x: -0.10, z: -0.27, data: { color: NA2, glass: 'clear', level: 0.72, cap: [80, 150, 124], tagColor: [58, 128, 102] } });
      S.flags = { water: false, boiling: false, colloid: false, colloidDone: false, acidAdded: false, phA: false, phB: false, sodaHot: false };
    },
    steps: [
      { text: '向烧杯中加入约 30 mL 蒸馏水', hint: '把蒸馏水洗瓶拖到三脚架上的烧杯（或选中洗瓶点“向烧杯加入蒸馏水”）；制胶体必须用蒸馏水。', target: function (S) { return S.flags.water ? null : 'wash'; }, done: function (S) { return !!S.flags.water; } },
      { text: '点燃酒精灯加热至水沸腾', hint: '把酒精灯拖到三脚架（或选中酒精灯点“点燃并移到三脚架下加热”），观察烧杯中水沸腾、产生水蒸气。', target: function (S) { return S.flags.water && !S.flags.boiling ? 'lamp' : null; }, done: function (S) { return !!S.flags.boiling; } },
      { text: '向沸水中逐滴加入饱和 FeCl₃ 溶液，继续煮沸至红褐色胶体', hint: '把饱和 FeCl₃ 滴瓶拖到烧杯上方松手；水必须保持沸腾，得到红褐色透明 Fe(OH)₃ 胶体（不是沉淀）。', target: function (S) { return S.flags.boiling && !S.flags.colloid ? 'b_fecl3sat' : null; }, done: function (S) { return !!S.flags.colloid; } },
      { text: '停止加热：用灯帽盖灭酒精灯', hint: '选中酒精灯点“盖灭酒精灯”；酒精灯必须用灯帽盖灭，不能用嘴吹。', target: function (S) { return S.flags.colloid && !S.flags.colloidDone ? 'lamp' : null; }, done: function (S) { return !!S.flags.colloidDone; } },
      { text: '向③号试管滴加少量浓硫酸，比较②号（不加酸）与③号的颜色', hint: '把浓硫酸瓶拖到③号试管（或选中浓硫酸瓶点“滴入③号试管”）；③号颜色变浅、保持澄清，②号颜色加深并略显浑浊。', target: function (S) { return S.flags.colloidDone && !S.flags.acidAdded ? 'b_h2so4c' : null; }, done: function (S) { return !!S.flags.acidAdded; } },
      { text: '用广范 pH 试纸测饱和 Na₂CO₃ 溶液的 pH', hint: '把饱和 Na₂CO₃ 溶液瓶拖到 pH 试纸左侧（①号）；观察试纸变为蓝色。', target: function (S) { return S.flags.acidAdded && !S.flags.phA ? 'b_na2co3' : null; }, done: function (S) { return !!S.flags.phA; } },
      { text: '用广范 pH 试纸测 FeCl₃ 溶液的 pH', hint: '把 FeCl₃ 溶液瓶拖到 pH 试纸右侧（②号）；与 Na₂CO₃ 的蓝色对比，FeCl₃ 使试纸变红/橙色。', target: function (S) { return S.flags.phA && !S.flags.phB ? 'b_fecl3' : null; }, done: function (S) { return !!S.flags.phB; } },
      { text: '把⑤号试管放入 80℃ 水浴锅，与④号冷水对照去油污效果', hint: '把⑤号试管（含油污的纯碱溶液）拖到恒温水浴锅上（或选中水浴锅点“放入⑤号试管”）；④号留在架上作冷水对照。', target: function (S) { return S.flags.phB && !S.flags.sodaHot ? 't5' : null; }, done: function (S) { return !!S.flags.sodaHot; } },
      { text: '比较四处现象，归纳盐类水解规律，记入记录本', hint: '核对右栏读数与结论，确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'wash') return [{ id: 'addWater', label: '向烧杯加入蒸馏水', primary: !f.water, disabled: !!f.water }];
      if (obj.uid === 'lamp') return obj.data.lit ? [{ id: 'snuff', label: '盖灭酒精灯' }] : [{ id: 'heat', label: '点燃并移到三脚架下加热', primary: !!(f.water && !f.boiling && !f.colloidDone), disabled: !f.water || !!f.colloidDone }];
      if (obj.uid === 'b_fecl3sat') return [{ id: 'to-beaker', label: '滴入沸水制胶体', primary: !!(f.boiling && !f.colloid), disabled: !f.boiling || !!f.colloid }];
      if (obj.uid === 'b_h2so4c') return [{ id: 'to-t3', label: '滴入③号试管（抑制水解）', primary: !f.acidAdded, disabled: !!f.acidAdded }];
      if (obj.uid === 'b_na2co3') return [{ id: 'to-ph', label: '滴到①号 pH 试纸', primary: !f.phA, disabled: !!f.phA }];
      if (obj.uid === 'b_fecl3') return [{ id: 'to-ph', label: '滴到②号 pH 试纸', primary: !f.phB, disabled: !!f.phB }];
      if (obj.uid === 'bath') return [{ id: 'put', label: '放入⑤号试管（热纯碱 + 油污）', primary: !!(f.phB && !f.sodaHot), disabled: !f.phB || !!f.sodaHot }];
      if (obj.uid === 't5') return [{ id: 'to-bath', label: '放入 80℃ 水浴锅', primary: !!(f.phB && !f.sodaHot), disabled: !f.phB || !!f.sodaHot }];
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '把四支试管放回试管架', hint: '①—④号试管留在架上的孔位；⑤号试管用于水浴' }];
      return [];
    },
    act: function (S, obj, id) {
      if (id === 'addWater') return addWater(S, obj);
      if (id === 'heat') return heat(S);
      if (id === 'snuff') return snuff(S);
      if (id === 'to-beaker') return addColloid(S, obj);
      if (id === 'to-t3') return addAcid(S, obj);
      if (id === 'to-ph') return obj.uid === 'b_na2co3' ? testPh(S, obj, 'a') : testPh(S, obj, 'b');
      if (id === 'put') return putHot(S, O(S, 't5'));
      if (id === 'to-bath') return putHot(S, obj);
      if (id === 'tidy') { ['t1', 't2', 't3', 't4'].forEach(function (u) { K.home(O(S, u)); }); return msg('①—④号试管已放回试管架孔位。', ''); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var f = S.flags;
      if (dst.uid === 'rack' && src.model === 'testTube') {
        if (src.uid === 't5') return { handled: true, msg: '⑤号试管不放回四孔架：请放入 80℃ 水浴锅，或留在台面。', tone: 'warn' };
        K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架。', tone: '' };
      }
      if (src.uid === 'wash' && dst.uid === 'beaker') return wrap(addWater(S, src));
      if (src.uid === 'lamp' && (dst.uid === 'tripod' || dst.uid === 'beaker')) return wrap(heat(S));
      if (src.uid === 'b_fecl3sat' && dst.uid === 'beaker') return wrap(addColloid(S, src));
      if (src.uid === 'b_h2so4c' && dst.uid === 't3') return wrap(addAcid(S, src));
      if (src.uid === 'b_na2co3' && dst.uid === 'phPaper') return wrap(testPh(S, src, 'a'));
      if (src.uid === 'b_fecl3' && dst.uid === 'phPaper') return wrap(testPh(S, src, 'b'));
      if (src.uid === 't5' && dst.uid === 'bath') return wrap(putHot(S, src));
      if (dst.uid === 'bath' && src.model === 'testTube') return { handled: true, msg: '水浴比较只用⑤号含油污的纯碱试管；④号留在试管架上作冷水对照，不要放入水浴。', tone: 'warn' };
      if ((src.model === 'reagentBottle' || src.model === 'dropperBottle') && (dst.model === 'testTube' || dst.uid === 'beaker')) {
        if (dst.uid === 'beaker') return { handled: true, msg: '烧杯用于制 Fe(OH)₃ 胶体：先加蒸馏水并煮沸，再滴饱和 FeCl₃ 溶液；其他试剂不要加入烧杯。', tone: 'warn' };
        if (src.uid === 'b_h2so4c') return { handled: true, msg: '浓硫酸只滴入③号试管（Fe₂(SO₄)₃ 溶液）比较水解；不要滴到其他试管。', tone: 'warn' };
        if (src.uid === 'b_fecl3sat') return { handled: true, msg: '饱和 FeCl₃ 溶液用于滴入沸水制胶体；不要直接滴入试管。', tone: 'warn' };
        if (src.uid === 'b_na2co3') return { handled: true, msg: '饱和 Na₂CO₃ 溶液用来测 pH 和去油污；做 pH 检验请把它拖到 pH 试纸上。', tone: 'warn' };
        if (src.uid === 'b_fecl3') return { handled: true, msg: 'FeCl₃ 溶液用于 pH 试纸检验；制胶体请用饱和 FeCl₃ 滴瓶滴入沸水。', tone: 'warn' };
        if (src.uid === 'b_fe2so43') return { handled: true, msg: 'Fe₂(SO₄)₃ 溶液已预先加入②③号试管；只需向③号滴加少量浓硫酸作对照。', tone: 'warn' };
      }
      if ((src.model === 'reagentBottle' || src.model === 'dropperBottle') && dst.uid === 'phPaper') return { handled: true, msg: 'pH 试纸只测饱和 Na₂CO₃ 溶液和 FeCl₃ 溶液；请选用这两瓶试剂。', tone: 'warn' };
      if (src.model === 'testTube' && dst.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；请按步骤把试剂瓶拖到对应位置。', tone: 'warn' };
      if (src.uid === 't5') return { handled: true, msg: '⑤号试管要放入 80℃ 恒温水浴锅（或选中它点“放入 80℃ 水浴锅”）。', tone: 'warn' };
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'beaker') return !f.water ? '空烧杯' : f.colloidDone ? '红褐色 Fe(OH)₃ 胶体' : f.colloid ? '红褐色胶体（沸腾）' : f.boiling ? '沸水 · 待滴 FeCl₃' : '蒸馏水';
      if (obj.uid === 'lamp') return obj.data.lit ? '加热中' : '';
      if (obj.uid === 't1') return '黄色 FeCl₃（对照）';
      if (obj.uid === 't2') return f.acidAdded ? '颜色加深、略显浑浊' : '黄色 Fe₂(SO₄)₃';
      if (obj.uid === 't3') return f.acidAdded ? '加酸后颜色变浅、澄清' : '黄色 Fe₂(SO₄)₃';
      if (obj.uid === 't4') return f.sodaHot ? '冷水 · 油污仍在（对照）' : '冷纯碱 + 油污';
      if (obj.uid === 't5') return f.sodaHot ? '已在水浴中' : '含油污 · 待入水浴';
      if (obj.uid === 'bath') return f.sodaHot ? '80℃ · 油污消失' : '80℃ 恒温（空载）';
      if (obj.uid === 'phPaper') return f.phA && f.phB ? '①蓝 pH≈11 · ②红 pH≈2' : f.phA ? '① Na₂CO₃ 变蓝' : f.phB ? '② FeCl₃ 变红' : '未滴液';
      if (obj.uid === 'rack') return '4 支试管';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.colloid && !f.colloidDone) out.push({ uid: 'beaker', text: '红褐色胶体 · Fe(OH)₃（继续煮沸）', tone: 'ok' });
      if (f.colloidDone) out.push({ uid: 'beaker', text: '红褐色透明 Fe(OH)₃ 胶体（不是沉淀）', tone: 'ok' });
      if (f.acidAdded) {
        out.push({ uid: 't2', text: '②号不加酸：颜色加深、略显浑浊（Fe³⁺ 水解）', tone: '' });
        out.push({ uid: 't3', text: '③号加酸：颜色变浅、保持澄清', tone: 'ok' });
      }
      if (f.phA && f.phB) out.push({ uid: 'phPaper', text: '① Na₂CO₃ 变蓝（pH≈11）· ② FeCl₃ 变红（pH≈2）', tone: 'ok' });
      else if (f.phA) out.push({ uid: 'phPaper', text: '① Na₂CO₃：pH 试纸变蓝（碱性）', tone: 'ok' });
      else if (f.phB) out.push({ uid: 'phPaper', text: '② FeCl₃：pH 试纸变红（酸性）', tone: 'ok' });
      if (f.sodaHot) {
        out.push({ uid: 'bath', text: '80℃ 热水：油污逐渐消失（热纯碱去油快）', tone: 'ok' });
        out.push({ uid: 't4', text: '④号冷水对照：油污仍在水面', tone: '' });
      }
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '①号试管（FeCl₃ 对照）', value: '黄色 FeCl₃ 溶液（pH≈2，酸性）' },
        { label: '②号试管（Fe₂(SO₄)₃ 不加酸）', value: f.acidAdded ? '颜色加深、略显浑浊（Fe³⁺ 水解）' : '黄色 Fe₂(SO₄)₃ 溶液' },
        { label: '③号试管（Fe₂(SO₄)₃ + 少量浓硫酸）', value: f.acidAdded ? '颜色变浅、保持澄清（加酸抑制水解）' : '待滴加少量浓硫酸' },
        { label: 'Fe(OH)₃ 胶体', value: f.colloidDone ? '红褐色透明胶体（不是沉淀）' : f.colloid ? '红褐色，继续煮沸中' : f.boiling ? '沸水已就绪，待滴饱和 FeCl₃' : f.water ? '蒸馏水已加入，待加热至沸腾' : '待向烧杯加入蒸馏水' },
        { label: '广范 pH 试纸', value: 'Na₂CO₃：' + (f.phA ? '变蓝，pH≈11（碱性）' : '未测') + '；FeCl₃：' + (f.phB ? '变红/橙，pH≈2（酸性）' : '未测') },
        { label: '去油污比较', value: f.sodaHot ? '④号冷水：油污仍在；⑤号 80℃ 热水：油污逐渐消失（更快）' : '待水浴比较（④号冷水对照 / ⑤号 80℃ 热水）' },
        { label: '关键方程式', value: 'FeCl₃ + 3H₂O =(△) Fe(OH)₃(胶体) + 3HCl；Fe³⁺ + 3H₂O ⇌ Fe(OH)₃ + 3H⁺；CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.water && f.boiling && f.colloid && f.colloidDone && f.acidAdded && f.phA && f.phB && f.sodaHot)) return null;
      return {
        ok: true,
        title: '盐类水解的应用 · 胶体、抑制水解、pH 与去油污',
        lines: [
          '① 制 Fe(OH)₃ 胶体：向沸水中逐滴加入饱和 FeCl₃ 溶液，继续煮沸至液体呈红褐色：FeCl₃ + 3H₂O =(△) Fe(OH)₃(胶体) + 3HCl；得到红褐色透明胶体，不是沉淀，与①号黄色 FeCl₃ 溶液对照明显不同。',
          '② 抑制 Fe³⁺ 水解：Fe₂(SO₄)₃ 溶液中 Fe³⁺ 水解使溶液显黄色至棕黄色并可能变浑浊：Fe³⁺ + 3H₂O ⇌ Fe(OH)₃ + 3H⁺；向③号加入少量浓硫酸，增大 c(H⁺) 使平衡逆向移动，颜色变浅、保持澄清；②号不加酸，颜色加深并略显浑浊。',
          '③ 盐溶液的酸碱性：Na₂CO₃ 是强碱弱酸盐，CO₃²⁻ + H₂O ⇌ HCO₃⁻ + OH⁻，溶液显碱性（pH≈11），广范 pH 试纸变蓝；FeCl₃ 是强酸弱碱盐，Fe³⁺ + 3H₂O ⇌ Fe(OH)₃ + 3H⁺，溶液显酸性（pH≈2），广范 pH 试纸变红/橙。',
          '④ 热纯碱去油污：纯碱水解吸收热量，升温促进 CO₃²⁻ 水解，溶液中 c(OH⁻) 增大；温度升高同时加快油脂水解与乳化，所以 80℃ 热纯碱溶液使⑤号油污逐渐消失，去油污效果比④号冷水快（冷水中油污仍在）。',
          '结论：盐类水解是可逆、吸热的；配制易水解的盐溶液可加对应酸抑制水解；加热可促进水解；明矾净水也是利用 Al³⁺ 水解生成 Al(OH)₃ 胶体吸附悬浮杂质。'
        ],
        exp: '盐类水解的应用',
        sum: '沸水中滴饱和 FeCl₃ 制红褐色 Fe(OH)₃ 胶体（不是沉淀）；Fe₂(SO₄)₃ 加少量浓硫酸抑制 Fe³⁺ 水解、颜色变浅澄清；Na₂CO₃ 溶液 pH≈11（试纸变蓝）、FeCl₃ 溶液 pH≈2（试纸变红）；80℃ 热纯碱去油污比冷水快（水解吸热、加热促进）；明矾净水利用 Al³⁺ 水解生成的 Al(OH)₃ 胶体吸附杂质。'
      };
    }
  });
})();
