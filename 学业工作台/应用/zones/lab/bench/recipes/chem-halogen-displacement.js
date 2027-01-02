
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function ok(m, uid) { return { msg: m, tone: 'ok', fxUid: uid }; }
  function wrap(r) { return { handled: r.tone === 'ok', msg: r.msg, tone: r.tone || '' }; }
  function useDrop(src, amt) {
    if (src && (src.model === 'reagentBottle' || src.model === 'dropperBottle')) {
      K.tween(src.data, 'level', Math.max(0.28, (src.data.level == null ? 0.72 : src.data.level) - amt), 0.5);
    }
  }

  function addCl2(S, src, dst) {
    var f = S.flags, now = K.nowSec();
    if (!dst || dst.model !== 'testTube') return msg('氯水应滴入盛有 KBr 或 KI 溶液的试管中，不要滴到台面、试剂瓶或滴瓶上。', 'warn');
    if (dst.uid === 't1') {
      if (f.t1ccl) return msg('①号已经加 CCl₄ 萃取过，本组已完成，请处理②号试管。', 'warn');
      if (f.t1cl) return msg('①号已经滴过氯水并显橙黄色，接着加 CCl₄ 振荡萃取 Br₂。', 'warn');
      f.t1cl = true;
      var d1 = dst.data;
      K.tint(d1, 'liquid', [232, 160, 58], 1.8);
      d1.swirlAt = now; d1.swirlDur = 1.8;
      if (src && src.model === 'dropperBottle') { src.data.dripAt = now; src.data.dripDur = 1.0; src.data.dripCount = 2; }
      useDrop(src, 0.035);
      K.fx(S, 3.4);
      return ok('向①号 KBr 溶液滴加 2 滴氯水并振荡：无色溶液变为橙黄色。Cl₂ 把 Br⁻ 氧化成 Br₂（Cl₂ + 2Br⁻ = 2Cl⁻ + Br₂），说明氧化性 Cl₂ ＞ Br₂。接着加 CCl₄ 萃取验证。', 't1');
    }
    if (dst.uid === 't2') {
      if (f.t2ccl) return msg('②号已经完成氯水反应和 CCl₄ 萃取，请处理③号试管。', 'warn');
      if (f.t2cl) return msg('②号已经滴过氯水并显棕黄色，接着加 CCl₄ 振荡萃取 I₂。', 'warn');
      if (!f.t1ccl) return msg('按①→②→③顺序做：先完成①号 KBr + 氯水变橙黄，再加 CCl₄ 萃取确认 Br₂，之后向②号 KI 溶液滴氯水。', 'warn');
      f.t2cl = true;
      var d2 = dst.data;
      K.tint(d2, 'liquid', [190, 128, 48], 1.8);
      d2.swirlAt = now; d2.swirlDur = 1.8;
      if (src && src.model === 'dropperBottle') { src.data.dripAt = now; src.data.dripDur = 1.0; src.data.dripCount = 2; }
      useDrop(src, 0.035);
      K.fx(S, 3.4);
      return ok('向②号 KI 溶液滴加 2 滴氯水并振荡：无色溶液变为棕黄色。Cl₂ 把 I⁻ 氧化成 I₂（Cl₂ + 2I⁻ = 2Cl⁻ + I₂），说明氧化性 Cl₂ ＞ I₂。接着加 CCl₄ 萃取确认 I₂。', 't2');
    }
    if (dst.uid === 't3') return msg('③号 KI 溶液要滴溴水，用来比较 Br₂ 与 I₂ 的氧化性；若滴氯水就重复了②号实验，不能单独说明 Br₂ 能置换 I₂。', 'warn');
    return msg('氯水只用于①号 KBr 溶液和②号 KI 溶液；③号 KI 溶液用溴水。', 'warn');
  }

  function addBr2(S, src, dst) {
    var f = S.flags, now = K.nowSec();
    if (!dst || dst.model !== 'testTube') return msg('溴水应滴入③号 KI 溶液中，不要滴到台面、试剂瓶或滴瓶上。', 'warn');
    if (dst.uid === 't1') return msg('Br₂ 不能置换 KBr 中的 Br⁻（同种元素，不反应）：滴溴水到①号仍是橙黄色，无法说明 Cl₂ 与 Br₂ 的强弱；①号应滴氯水。', 'warn');
    if (dst.uid === 't2') return msg('②号用于 KI + 氯水，比较 Cl₂ 与 I₂；溴水请滴入③号 KI 溶液，用来比较 Br₂ 与 I₂。', 'warn');
    if (dst.uid !== 't3') return msg('溴水只用于③号 KI 溶液。', 'warn');
    if (f.t3ccl) return msg('③号已经加 CCl₄ 萃取过，三组实验已完成，可以对比现象并记入记录本。', 'warn');
    if (f.t3br) return msg('③号已经滴过溴水并显棕黄色，接着加 CCl₄ 振荡萃取 I₂。', 'warn');
    if (!f.t2ccl) return msg('先完成②号 KI + 氯水并加 CCl₄ 萃取（下层紫红色），再向③号 KI 溶液滴溴水。', 'warn');
    f.t3br = true;
    var d = dst.data;
    K.tint(d, 'liquid', [190, 126, 44], 1.8);
    d.swirlAt = now; d.swirlDur = 1.8;
    if (src && src.model === 'dropperBottle') { src.data.dripAt = now; src.data.dripDur = 1.0; src.data.dripCount = 2; }
    useDrop(src, 0.045);
    K.fx(S, 3.4);
    return ok('向③号 KI 溶液滴加 2 滴溴水并振荡：无色溶液变为棕黄色。Br₂ 把 I⁻ 氧化成 I₂（Br₂ + 2I⁻ = 2Br⁻ + I₂），说明氧化性 Br₂ ＞ I₂。接着加 CCl₄ 萃取确认 I₂。', 't3');
  }

  function addCcl4(S, src, dst) {
    var f = S.flags, now = K.nowSec();
    if (!dst || dst.model !== 'testTube') return msg('CCl₄ 应加入已经显色的试管中萃取，不要倒到台面、试剂瓶或滴瓶上。', 'warn');
    if (dst.uid === 't1') {
      if (f.t1ccl) return msg('①号已经完成 CCl₄ 萃取（下层橙红色），请处理②号试管。', 'warn');
      if (!f.t1cl) return msg('①号还没有滴氯水：CCl₄ 不能置换 KBr 中的 Br⁻，先滴氯水至橙黄色，再加 CCl₄ 萃取 Br₂。', 'warn');
      f.t1ccl = true;
      var d1 = dst.data;
      d1.extractColor = [194, 68, 32];
      K.tween(d1, 'extract', true, 1.8);
      K.tint(d1, 'liquid', [236, 236, 220], 1.6);
      d1.swirlAt = now; d1.swirlDur = 1.6;
      useDrop(src, 0.04);
      K.fx(S, 3.6);
      return ok('向①号试管加入少量 CCl₄ 并振荡、静置：CCl₄ 不溶于水且密度比水大，沉在下层；下层（CCl₄ 层）呈橙红色、上层水层颜色变浅，证实生成了 Br₂。注意观察有机层在下层。', 't1');
    }
    if (dst.uid === 't2') {
      if (f.t2ccl) return msg('②号已经完成 CCl₄ 萃取（下层紫红色），请处理③号试管。', 'warn');
      if (!f.t2cl) return msg('②号还没有滴氯水：先向②号 KI 溶液滴氯水至棕黄色，再加 CCl₄ 萃取 I₂。', 'warn');
      if (!f.t1ccl) return msg('先完成①号的 CCl₄ 萃取，再处理②号。', 'warn');
      f.t2ccl = true;
      var d2 = dst.data;
      d2.extractColor = [104, 38, 130];
      K.tween(d2, 'extract', true, 1.8);
      K.tint(d2, 'liquid', [234, 232, 216], 1.6);
      d2.swirlAt = now; d2.swirlDur = 1.6;
      useDrop(src, 0.04);
      K.fx(S, 3.6);
      return ok('向②号试管加入少量 CCl₄ 并振荡、静置：下层（CCl₄ 层）呈紫红色、上层水层颜色变浅，证实生成了 I₂；CCl₄ 层在下层，不要误认上层水层颜色。', 't2');
    }
    if (dst.uid === 't3') {
      if (f.t3ccl) return msg('③号已经完成 CCl₄ 萃取（下层紫红色），三组实验全部完成。', 'warn');
      if (!f.t3br) return msg('③号还没有滴溴水：先向③号 KI 溶液滴溴水至棕黄色，再加 CCl₄ 萃取 I₂。', 'warn');
      if (!f.t2ccl) return msg('先完成②号的 CCl₄ 萃取，再处理③号。', 'warn');
      f.t3ccl = true;
      var d3 = dst.data;
      d3.extractColor = [104, 40, 134];
      K.tween(d3, 'extract', true, 1.8);
      K.tint(d3, 'liquid', [234, 232, 216], 1.6);
      d3.swirlAt = now; d3.swirlDur = 1.6;
      useDrop(src, 0.04);
      K.fx(S, 3.6);
      return ok('向③号试管加入少量 CCl₄ 并振荡、静置：下层（CCl₄ 层）呈紫红色、上层水层颜色变浅，证实 Br₂ 把 I⁻ 置换成了 I₂（Br₂ + 2I⁻ = 2Br⁻ + I₂）。三组实验完成，比较氧化性并记录。', 't3');
    }
    return msg('CCl₄ 只加入已滴加卤素水溶液并显色的①②③号试管中。', 'warn');
  }

  function nextCcl(S) {
    var f = S.flags;
    if (f.t1cl && !f.t1ccl) return 't1';
    if (f.t2cl && !f.t2ccl) return 't2';
    if (f.t3br && !f.t3ccl) return 't3';
    return null;
  }

  K.add({
    id: 'chem-halogen-displacement', station: 'hood', subject: 'chem',
    title: '卤素单质间的置换反应 · 三组置换与 CCl₄ 萃取',
    goal: '向三支盛有 KBr 或 KI 溶液的试管中分别滴加氯水或溴水，观察水层颜色变化；再各加少量 CCl₄ 振荡、静置，观察下层有机层颜色，比较 Cl₂、Br₂、I₂ 的氧化性强弱并写出置换反应离子方程式。',
    note: [
      '本实验台初态已按目录卡配好：三孔试管架上①号 2 mL KBr 溶液、②号 2 mL KI 溶液、③号 2 mL KI 溶液，三支试管初始均为无色溶液，另备氯水滴瓶、溴水滴瓶和 CCl₄ 试剂瓶。',
      '按①→②→③顺序操作：每组先向试管中滴加氯水或溴水，观察水层颜色变化；再滴加 CCl₄，观察下层（CCl₄ 层，密度比水大）的颜色，比较水层与有机层的颜色差异。',
      '①号：KBr + 氯水 → 水层橙黄 → 加 CCl₄ 后下层橙红；②号：KI + 氯水 → 水层棕黄 → 加 CCl₄ 后下层紫红；③号：KI + 溴水 → 水层棕黄 → 加 CCl₄ 后下层紫红。',
      '注意：氯水本身呈浅黄绿色、溴水本身呈橙黄色，容易与生成的 Br₂、I₂ 颜色混淆；CCl₄ 层在下层，不要只看上层水层下结论。',
      '操作方式：把氯水滴瓶、溴水滴瓶或 CCl₄ 试剂瓶直接拖到对应试管上松手，也可选中物件点右侧动作按钮；点错试管、跳步、先加 CCl₄ 或把溴水滴到①号都会被拦截并说明原因。CCl₄ 有毒易挥发，本实验在通风柜中少量操作，废液分类收集。'
    ],
    safety: [
      '氯水、溴水有腐蚀性和刺激性，氯气有毒：实验在通风柜中少量进行，戴护目镜和手套。',
      'CCl₄ 有毒、易挥发，避免吸入和接触皮肤，CCl₄ 废液倒入有机废液桶。',
      '含氯水相废液倒入含氯·含氰废液桶，不直接排入下水道。',
      '胶头滴管不要交叉污染；试剂溅到皮肤立即用大量水冲洗；实验结束把手洗净并整理台面。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '三孔试管架', x: -0.27, z: -0.05, data: { holes: 3 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号 2 mL KBr 溶液（无色）', x: -0.36, z: -0.05, data: { level: 0.42, liquidColor: [216, 232, 236], precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号 2 mL KI 溶液（无色）', x: -0.27, z: -0.05, data: { level: 0.42, liquidColor: [216, 232, 236], precip: null } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号 2 mL KI 溶液（无色）', x: -0.18, z: -0.05, data: { level: 0.42, liquidColor: [216, 232, 236], precip: null } });
      K.mk(S, { uid: 'b_cl2', model: 'dropperBottle', label: '氯水（浅黄绿色）', x: 0.02, z: -0.22, data: { color: [214, 232, 160], glass: 'clear', level: 0.78, tagColor: [116, 158, 88], bulbColor: [186, 66, 52] } });
      K.mk(S, { uid: 'b_br2', model: 'dropperBottle', label: '溴水（橙黄色）', x: 0.16, z: -0.22, data: { color: [232, 158, 70], glass: 'clear', level: 0.74, tagColor: [190, 108, 44], bulbColor: [176, 58, 44] } });
      K.mk(S, { uid: 'b_ccl4', model: 'reagentBottle', label: 'CCl₄（无色，有毒易挥发）', x: 0.30, z: -0.18, data: { color: [224, 236, 240], glass: 'clear', level: 0.72, cap: [70, 82, 94], tagColor: [112, 126, 138] } });
      S.flags = { t1cl: false, t1ccl: false, t2cl: false, t2ccl: false, t3br: false, t3ccl: false };
    },
    steps: [
      { text: '向①号 KBr 溶液滴加氯水，振荡后观察水层颜色', hint: '把氯水滴瓶拖到①号试管（或选中氯水滴瓶点“滴入①号 KBr 溶液”）：水层由无色变为橙黄色（生成 Br₂）。', target: function (S) { return S.flags.t1cl ? null : 'b_cl2'; }, done: function (S) { return !!S.flags.t1cl; } },
      { text: '向①号试管滴加 CCl₄，振荡后静置，观察下层有机层', hint: '把 CCl₄ 试剂瓶拖到①号试管：CCl₄ 沉在下层，下层呈橙红色、上层水层颜色变浅，证实生成 Br₂。', target: function (S) { return S.flags.t1ccl ? null : 'b_ccl4'; }, done: function (S) { return !!S.flags.t1ccl; } },
      { text: '向②号 KI 溶液滴加氯水，振荡后观察水层颜色', hint: '把氯水滴瓶拖到②号试管（或选中氯水滴瓶点“滴入②号 KI 溶液”）：水层由无色变为棕黄色（生成 I₂）。', target: function (S) { return S.flags.t2cl ? null : 'b_cl2'; }, done: function (S) { return !!S.flags.t2cl; } },
      { text: '向②号试管滴加 CCl₄，振荡后静置，观察下层有机层', hint: '把 CCl₄ 试剂瓶拖到②号试管：下层呈紫红色、上层水层颜色变浅，证实生成 I₂。', target: function (S) { return S.flags.t2ccl ? null : 'b_ccl4'; }, done: function (S) { return !!S.flags.t2ccl; } },
      { text: '向③号 KI 溶液滴加溴水，振荡后观察水层颜色', hint: '把溴水滴瓶拖到③号试管（或选中溴水滴瓶点“滴入③号 KI 溶液”）：水层由无色变为棕黄色（Br₂ 置换出 I₂）。', target: function (S) { return S.flags.t3br ? null : 'b_br2'; }, done: function (S) { return !!S.flags.t3br; } },
      { text: '向③号试管滴加 CCl₄，振荡后静置，观察下层有机层', hint: '把 CCl₄ 试剂瓶拖到③号试管：下层呈紫红色、上层水层颜色变浅，证实 Br₂ 把 I⁻ 置换为 I₂。', target: function (S) { return S.flags.t3ccl ? null : 'b_ccl4'; }, done: function (S) { return !!S.flags.t3ccl; } },
      { text: '对比三组现象，归纳 Cl₂、Br₂、I₂ 的氧化性顺序，记入记录本', hint: '氧化性 Cl₂ ＞ Br₂ ＞ I₂；较活泼的非金属单质把较不活泼的从其盐溶液中置换出来。核对结论后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, u = obj.uid, cclNext = nextCcl(S);
      if (u === 't1') return [
        { id: 'cl2-t1', label: f.t1cl ? '已滴氯水（橙黄）' : (f.t1ccl ? '本组完成' : '滴入氯水'), primary: !f.t1cl && !f.t1ccl, disabled: !!f.t1cl || !!f.t1ccl, hint: 'KBr 溶液 + 氯水 → 水层橙黄' },
        { id: 'ccl4-t1', label: f.t1ccl ? '已萃取（下层橙红）' : '加 CCl₄ 萃取', primary: f.t1cl && !f.t1ccl, disabled: !f.t1cl || !!f.t1ccl, hint: '下层橙红，证实生成 Br₂' }
      ];
      if (u === 't2') return [
        { id: 'cl2-t2', label: f.t2cl ? '已滴氯水（棕黄）' : (f.t2ccl ? '本组完成' : '滴入氯水'), primary: !f.t2cl && !f.t2ccl && f.t1ccl, disabled: !!f.t2cl || !!f.t2ccl || !f.t1ccl, hint: 'KI 溶液 + 氯水 → 水层棕黄' },
        { id: 'ccl4-t2', label: f.t2ccl ? '已萃取（下层紫红）' : '加 CCl₄ 萃取', primary: f.t2cl && !f.t2ccl, disabled: !f.t2cl || !!f.t2ccl, hint: '下层紫红，证实生成 I₂' }
      ];
      if (u === 't3') return [
        { id: 'br2-t3', label: f.t3br ? '已滴溴水（棕黄）' : (f.t3ccl ? '本组完成' : '滴入溴水'), primary: !f.t3br && !f.t3ccl && f.t2ccl, disabled: !!f.t3br || !!f.t3ccl || !f.t2ccl, hint: 'KI 溶液 + 溴水 → 水层棕黄' },
        { id: 'ccl4-t3', label: f.t3ccl ? '已萃取（下层紫红）' : '加 CCl₄ 萃取', primary: f.t3br && !f.t3ccl, disabled: !f.t3br || !!f.t3ccl, hint: '下层紫红，证实生成 I₂' }
      ];
      if (u === 'b_cl2') {
        if (!f.t1cl) return [{ id: 'to-t1', label: '滴入①号 KBr 溶液（2 滴）', primary: true, hint: '水层变橙黄色' }];
        if (!f.t1ccl) return [{ id: 'to-t1', label: '①号待加 CCl₄ 萃取', disabled: true, hint: '先用 CCl₄ 萃取①号' }];
        if (!f.t2cl) return [{ id: 'to-t2', label: '滴入②号 KI 溶液（2 滴）', primary: true, hint: '水层变棕黄色' }];
        return [{ id: 'to-t2', label: '氯水已滴入①②号', disabled: true, hint: '氯水在本实验只用两次' }];
      }
      if (u === 'b_br2') {
        if (f.t3br || f.t3ccl) return [{ id: 'to-t3', label: '溴水已用完', disabled: true, hint: '③号已经完成溴水置换' }];
        return [{ id: 'to-t3', label: '滴入③号 KI 溶液（2 滴）', primary: f.t2ccl, disabled: !f.t2ccl, hint: '水层变棕黄色，置换出 I₂' }];
      }
      if (u === 'b_ccl4') {
        if (!cclNext) {
          var allDone = f.t1ccl && f.t2ccl && f.t3ccl;
          return [{ id: 'to-t1', label: allDone ? '三组已萃取完成' : '先滴卤素水溶液显色', disabled: true, hint: allDone ? '直接对比现象并记录' : '先完成对应试管的卤素水溶液反应' }];
        }
        return [{ id: 'to-' + cclNext, label: '滴入' + (cclNext === 't1' ? '①号' : cclNext === 't2' ? '②号' : '③号') + '试管（萃取）', primary: true, hint: '观察下层有机层颜色' }];
      }
      if (u === 'rack') return [{ id: 'tidy', label: '把三支试管放回试管架', hint: '把移出台面的试管摆回三孔试管架孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      if (obj.uid === 'rack' && id === 'tidy') { ['t1', 't2', 't3'].forEach(function (u) { K.home(K.obj(S, u)); }); return ok('三支试管已放回三孔试管架孔位。', 'rack'); }
      if (obj.uid === 't1' && id === 'cl2-t1') return addCl2(S, K.obj(S, 'b_cl2'), obj);
      if (obj.uid === 't1' && id === 'ccl4-t1') return addCcl4(S, K.obj(S, 'b_ccl4'), obj);
      if (obj.uid === 't2' && id === 'cl2-t2') return addCl2(S, K.obj(S, 'b_cl2'), obj);
      if (obj.uid === 't2' && id === 'ccl4-t2') return addCcl4(S, K.obj(S, 'b_ccl4'), obj);
      if (obj.uid === 't3' && id === 'br2-t3') return addBr2(S, K.obj(S, 'b_br2'), obj);
      if (obj.uid === 't3' && id === 'ccl4-t3') return addCcl4(S, K.obj(S, 'b_ccl4'), obj);
      if (obj.uid === 'b_cl2' && id === 'to-t1') return addCl2(S, obj, K.obj(S, 't1'));
      if (obj.uid === 'b_cl2' && id === 'to-t2') return addCl2(S, obj, K.obj(S, 't2'));
      if (obj.uid === 'b_br2' && id === 'to-t3') return addBr2(S, obj, K.obj(S, 't3'));
      if (obj.uid === 'b_ccl4') return addCcl4(S, obj, K.obj(S, id.replace('to-', '')));
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'rack' && src.model === 'testTube') { K.home(src); return { handled: true, msg: '已把' + (src.label || '试管') + '放回三孔试管架。', tone: 'ok' }; }
      if (src.uid === 'b_cl2') return wrap(addCl2(S, src, dst));
      if (src.uid === 'b_br2') return wrap(addBr2(S, src, dst));
      if (src.uid === 'b_ccl4') return wrap(addCcl4(S, src, dst));
      if (src.model === 'testTube' && dst.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；三组实验分别在①②③号试管中进行。', tone: 'warn' };
      return null;
    },
    tag: function (S, o) {
      var f = S.flags, u = o.uid;
      if (u === 'rack') return '3 支试管 · 卤素置换';
      if (u === 't1') return f.t1ccl ? '下层橙红（Br₂/CCl₄）·本组完成' : f.t1cl ? '水层橙黄（生成 Br₂）·待加 CCl₄' : '2 mL KBr 溶液（无色）';
      if (u === 't2') return f.t2ccl ? '下层紫红（I₂/CCl₄）·本组完成' : f.t2cl ? '水层棕黄（生成 I₂）·待加 CCl₄' : '2 mL KI 溶液（无色）';
      if (u === 't3') return f.t3ccl ? '下层紫红（I₂/CCl₄）·本组完成' : f.t3br ? '水层棕黄（生成 I₂）·待加 CCl₄' : '2 mL KI 溶液（无色）';
      if (u === 'b_cl2') return f.t2cl ? '氯水已滴入①②号' : f.t1cl ? '氯水已滴入①号' : '氯水（浅黄绿色）';
      if (u === 'b_br2') return f.t3br ? '溴水已滴入③号' : '溴水（橙黄色）';
      if (u === 'b_ccl4') return (f.t1ccl && f.t2ccl && f.t3ccl) ? 'CCl₄ 三组已萃取' : 'CCl₄（无色，有毒易挥发）';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.t1cl) out.push({ uid: 't1', text: f.t1ccl ? '①号下层橙红、上层变浅（Br₂/CCl₄）' : '①号水层由无色变橙黄（生成 Br₂）', tone: 'ok' });
      if (f.t2cl) out.push({ uid: 't2', text: f.t2ccl ? '②号下层紫红、上层变浅（I₂/CCl₄）' : '②号水层由无色变棕黄（生成 I₂）', tone: 'ok' });
      if (f.t3br) out.push({ uid: 't3', text: f.t3ccl ? '③号下层紫红、上层变浅（I₂/CCl₄）' : '③号水层由无色变棕黄（生成 I₂）', tone: 'ok' });
      if (f.t1ccl && f.t2ccl && f.t3ccl) out.push({ uid: 'rack', text: '三组置换完成：氧化性 Cl₂ ＞ Br₂ ＞ I₂', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '① 号（KBr 溶液 + 氯水）', value: f.t1ccl ? '水层橙黄→加 CCl₄ 后下层橙红色、上层变浅，生成 Br₂（Cl₂ + 2Br⁻ = 2Cl⁻ + Br₂）' : f.t1cl ? '水层由无色变橙黄色（生成 Br₂），待加 CCl₄ 萃取确认' : '2 mL 无色 KBr 溶液，待滴氯水' },
        { label: '② 号（KI 溶液 + 氯水）', value: f.t2ccl ? '水层棕黄→加 CCl₄ 后下层紫红色、上层变浅，生成 I₂（Cl₂ + 2I⁻ = 2Cl⁻ + I₂）' : f.t2cl ? '水层由无色变棕黄色（生成 I₂），待加 CCl₄ 萃取确认' : '2 mL 无色 KI 溶液，待滴氯水' },
        { label: '③ 号（KI 溶液 + 溴水）', value: f.t3ccl ? '水层棕黄→加 CCl₄ 后下层紫红色、上层变浅，生成 I₂（Br₂ + 2I⁻ = 2Br⁻ + I₂）' : f.t3br ? '水层由无色变棕黄色（生成 I₂），待加 CCl₄ 萃取确认' : '2 mL 无色 KI 溶液，待滴溴水' },
        { label: '氧化性顺序（结论）', value: (f.t1ccl && f.t2ccl && f.t3ccl) ? 'Cl₂ ＞ Br₂ ＞ I₂（Cl₂ 置换 Br₂、Cl₂ 置换 I₂、Br₂ 置换 I₂）' : '三组完成后归纳：Cl₂、Br₂、I₂ 的氧化性由强到弱' },
        { label: 'CCl₄ 萃取观察要点', value: 'CCl₄ 不溶于水、密度比水大，有机层在下层；Br₂ 的 CCl₄ 溶液橙红色，I₂ 的 CCl₄ 溶液紫红色' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.t1cl && f.t1ccl && f.t2cl && f.t2ccl && f.t3br && f.t3ccl)) return null;
      return {
        ok: true,
        title: '卤素单质间的置换反应 · 三组置换与 CCl₄ 萃取',
        lines: [
          '① 向 KBr 溶液中滴加氯水：无色溶液变为橙黄色，Cl₂ + 2Br⁻ = 2Cl⁻ + Br₂，说明氧化性 Cl₂ ＞ Br₂；再加 CCl₄ 振荡静置，下层（CCl₄ 层，密度比水大）呈橙红色、上层水层颜色变浅，证实生成了 Br₂。',
          '② 向 KI 溶液中滴加氯水：无色溶液变为棕黄色，Cl₂ + 2I⁻ = 2Cl⁻ + I₂，说明氧化性 Cl₂ ＞ I₂；再加 CCl₄ 振荡静置，下层呈紫红色、上层水层颜色变浅，证实生成了 I₂。',
          '③ 向 KI 溶液中滴加溴水：无色溶液变为棕黄色，Br₂ + 2I⁻ = 2Br⁻ + I₂，说明氧化性 Br₂ ＞ I₂；再加 CCl₄ 振荡静置，下层呈紫红色、上层水层颜色变浅，证实生成了 I₂。',
          '结论：氧化性 Cl₂ ＞ Br₂ ＞ I₂；较活泼的非金属单质能把较不活泼的非金属单质从其盐溶液中置换出来。',
          '易错提醒：氯水本身浅黄绿色、溴水本身橙黄色，要与生成的 Br₂、I₂ 颜色区分；CCl₄ 层在下层，Br₂ 的 CCl₄ 溶液橙红色、I₂ 的 CCl₄ 溶液紫红色。CCl₄ 有毒易挥发，实验在通风柜中少量进行，含卤素水相废液与有机废液分类收集，不直接排入下水道。'
        ],
        exp: '卤素单质间的置换反应',
        sum: '①KBr 溶液滴氯水变橙黄（Cl₂+2Br⁻=2Cl⁻+Br₂），加 CCl₄ 后下层橙红；②KI 溶液滴氯水变棕黄（Cl₂+2I⁻=2Cl⁻+I₂），加 CCl₄ 后下层紫红；③KI 溶液滴溴水变棕黄（Br₂+2I⁻=2Br⁻+I₂），加 CCl₄ 后下层紫红；氧化性 Cl₂＞Br₂＞I₂。CCl₄ 密度比水大，有机层在下层；CCl₄ 有毒易挥发，废液倒入有机废液桶，含氯水相废液倒入含氯·含氰废液桶。'
      };
    }
  });
})();
