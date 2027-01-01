
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function ok(m, uid) { return { msg: m, tone: 'ok', fxUid: uid }; }
  function wrap(r) { return { handled: r.tone === 'ok', msg: r.msg, tone: r.tone || '' }; }

  function placeIron(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't1' || dst.model !== 'testTube') return msg('铁丝应放入①号试管（2 mL CuSO₄ 溶液）中，不要放入其他试管。', 'warn');
    if (f.wire) return msg('铁丝已经放入①号试管，正在与 CuSO₄ 溶液反应。', 'warn');
    f.wire = true;
    var d = dst.data, now = K.nowSec();
    d.metal = 'fe'; d.metalCoatedAt = now + 0.7; d.metalCoatedDur = 2.2;
    K.tint(d, 'liquid', [150, 198, 170], 2.6);
    d.swirlAt = now; d.swirlDur = 1.6;
    if (src) src.hidden = true;
    K.fx(S, 3.8);
    return ok('把铁丝放入①号 CuSO₄ 溶液：铁丝表面逐渐析出红色铜，蓝色溶液慢慢变浅（浅绿色 Fe²⁺）。Fe + Cu²⁺ = Fe²⁺ + Cu，说明 Fe 的还原性比 Cu 强。', 't1');
  }

  function placeCopper(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't2' || dst.model !== 'testTube') return msg('铜片应放入②号试管（3 mL FeCl₃ 稀溶液）中，不要放入其他试管。', 'warn');
    if (f.copper) return msg('铜片已经放入②号试管，正在与 FeCl₃ 溶液反应。', 'warn');
    if (!f.wire) return msg('先完成①号试管铁丝与 CuSO₄ 溶液的置换反应，再处理②号试管。', 'warn');
    f.copper = true;
    var d = dst.data, now = K.nowSec();
    d.metal = 'cu'; d.metalDissolveAt = now + 0.4; d.metalDissolveDur = 2.6;
    K.tint(d, 'liquid', [66, 152, 140], 2.8);
    d.swirlAt = now; d.swirlDur = 1.8;
    if (src) src.hidden = true;
    K.fx(S, 3.8);
    return ok('把铜片放入②号 FeCl₃ 稀溶液并振荡：铜片逐渐溶解，溶液由黄色变为蓝绿色。2Fe³⁺ + Cu = 2Fe²⁺ + Cu²⁺，说明 Fe³⁺ 的氧化性比 Cu²⁺ 强。', 't2');
  }

  function addFeCl3(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't3' || dst.model !== 'testTube') return msg('FeCl₃ 稀溶液在本组只滴入③号试管（3 mL 水），不要滴入其他试管。', 'warn');
    if (f.t3Fe) return msg('③号试管已经滴过 FeCl₃ 稀溶液，可以直接滴加 KI 溶液。', 'warn');
    if (!f.copper) return msg('先完成②号试管铜片与 FeCl₃ 的反应，再向③号试管滴加 FeCl₃ 稀溶液。', 'warn');
    f.t3Fe = true;
    var d = dst.data, now = K.nowSec();
    K.tint(d, 'liquid', [232, 198, 86], 1.4);
    K.lvl(d, 0.37, 0.6);
    d.swirlAt = now; d.swirlDur = 1.3;
    if (src && src.model === 'reagentBottle') K.tween(src.data, 'level', Math.max(0.5, (src.data.level || 0.72) - 0.03), 0.5);
    K.fx(S, 2.1);
    return ok('向③号试管（3 mL 水）滴入几滴 FeCl₃ 稀溶液，振荡后溶液呈浅黄色（含 Fe³⁺），得到稀 FeCl₃ 溶液。', 't3');
  }

  function addKi(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't3' || dst.model !== 'testTube') return msg('KI 溶液在本组只滴入③号试管，不要滴入其他试管。', 'warn');
    if (f.t3Ki) return msg('③号试管已经滴过 KI 溶液，接着滴加淀粉溶液观察变蓝。', 'warn');
    if (!f.t3Fe) return msg('③号试管还没有 FeCl₃ 稀溶液：先滴加 FeCl₃ 稀溶液，再滴 KI 溶液。', 'warn');
    f.t3Ki = true;
    var d = dst.data, now = K.nowSec();
    K.tint(d, 'liquid', [188, 146, 62], 1.5);
    K.lvl(d, 0.39, 0.6);
    d.swirlAt = now; d.swirlDur = 1.5;
    if (src && src.model === 'reagentBottle') K.tween(src.data, 'level', Math.max(0.5, (src.data.level || 0.7) - 0.02), 0.5);
    K.fx(S, 2.3);
    return ok('向③号试管滴入 3 滴 KI 溶液：溶液由浅黄色变为棕黄色。2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂，生成的 I₂ 使溶液显棕黄色，说明 Fe³⁺ 的氧化性比 I₂ 强。', 't3');
  }

  function addStarch(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't3' || dst.model !== 'testTube') return msg('淀粉溶液在本组只滴入③号试管，不要滴入其他试管。', 'warn');
    if (f.t3Starch) return msg('③号试管已经滴过淀粉溶液，溶液已呈深蓝色。', 'warn');
    if (!f.t3Ki) return msg('顺序不能反：先向③号试管滴 KI 溶液，看到棕黄色后再滴淀粉溶液；先加淀粉看不到 I₂ 生成。', 'warn');
    f.t3Starch = true;
    var d = dst.data, now = K.nowSec();
    K.tint(d, 'liquid', [42, 58, 160], 1.8);
    d.iodine = true; d.iodineAt = now + 0.3; d.iodineDur = 1.4;
    d.swirlAt = now; d.swirlDur = 1.6;
    if (src && src.model === 'dropperBottle') src.data.dripAt = now;
    K.fx(S, 2.7);
    return ok('再滴入 2 滴淀粉溶液并振荡：溶液立即变为深蓝色——I₂ 遇淀粉显蓝色，证实 Fe³⁺ 把 I⁻ 氧化成了 I₂。', 't3');
  }

  function placeZinc(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't4' || dst.model !== 'testTube') return msg('锌粒应放入④号试管（3 mL FeCl₂ 溶液）中，不要放入其他试管。', 'warn');
    if (f.zinc) return msg('锌粒已经放入④号试管，正在与 FeCl₂ 溶液反应。', 'warn');
    if (!f.t3Starch) return msg('先完成③号试管 FeCl₃ 与 KI、淀粉的反应，再处理④号试管。', 'warn');
    f.zinc = true;
    var d = dst.data, now = K.nowSec();
    d.metal = 'zn'; d.metalDissolveAt = now + 0.4; d.metalDissolveDur = 2.6;
    K.tint(d, 'liquid', [204, 226, 214], 2.8);
    d.swirlAt = now; d.swirlDur = 1.7;
    if (src) src.hidden = true;
    K.fx(S, 3.8);
    return ok('把锌粒放入④号 FeCl₂ 溶液：锌粒逐渐溶解，表面析出深灰色铁，浅绿色溶液慢慢变浅（Zn²⁺ 无色）。Zn + Fe²⁺ = Zn²⁺ + Fe，说明 Zn 的还原性比 Fe 强。', 't4');
  }

  function addFeso4(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't5' || dst.model !== 'testTube') return msg('FeSO₄ 溶液在本组只滴入⑤号酸性 KMnO₄ 溶液，不要滴入其他试管。', 'warn');
    if (f.t5Feso4) return msg('⑤号试管已经滴加 FeSO₄ 溶液至紫色褪去，接着滴 KSCN 溶液检验。', 'warn');
    if (!f.zinc) return msg('先完成④号试管锌粒与 FeCl₂ 的反应，再向⑤号试管滴加 FeSO₄ 溶液。', 'warn');
    f.t5Feso4 = true;
    var d = dst.data, now = K.nowSec();
    K.tint(d, 'liquid', [232, 220, 188], 2.2);
    K.lvl(d, 0.36, 0.6);
    d.swirlAt = now; d.swirlDur = 1.6;
    if (src && src.model === 'reagentBottle') K.tween(src.data, 'level', Math.max(0.44, (src.data.level || 0.68) - 0.05), 0.5);
    K.fx(S, 3.2);
    return ok('向⑤号酸性 KMnO₄ 溶液中逐滴加入 FeSO₄ 溶液并振荡：紫红色逐渐褪去，溶液变为浅黄色。5Fe²⁺ + MnO₄⁻ + 8H⁺ = 5Fe³⁺ + Mn²⁺ + 4H₂O，Fe²⁺ 表现还原性，被氧化为 Fe³⁺。', 't5');
  }

  function addKscn(S, src, dst) {
    var f = S.flags;
    if (!dst || dst.uid !== 't5' || dst.model !== 'testTube') return msg('KSCN 溶液在本组只滴入⑤号试管，检验反应生成的 Fe³⁺。', 'warn');
    if (f.t5Kscn) return msg('⑤号试管已经变血红色，说明生成了 Fe³⁺。', 'warn');
    if (!f.t5Feso4) return msg('先向⑤号试管滴加 FeSO₄ 溶液至紫色褪去，再滴 KSCN 溶液。', 'warn');
    f.t5Kscn = true;
    var d = dst.data, now = K.nowSec();
    K.tint(d, 'liquid', [176, 28, 22], 1.8);
    K.lvl(d, 0.4, 0.6);
    d.swirlAt = now; d.swirlDur = 1.5;
    if (src && src.model === 'reagentBottle') K.tween(src.data, 'level', Math.max(0.46, (src.data.level || 0.7) - 0.02), 0.5);
    K.fx(S, 2.5);
    return ok('向⑤号试管滴入 2 滴 KSCN 溶液：溶液变血红色，说明酸性 KMnO₄ 已将 Fe²⁺ 氧化为 Fe³⁺（Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃）。注意：若高锰酸钾过量，紫色不褪，不能据此说原溶液本来含 Fe³⁺。', 't5');
  }

  K.add({
    id: 'chem-iron-conversion', station: 'bench', subject: 'chem',
    title: '铁及其化合物的性质 · Fe、Fe²⁺、Fe³⁺ 的多组转化',
    goal: '用五支试管完成五组转化：①铁丝 + CuSO₄ 溶液；②铜片 + FeCl₃ 稀溶液；③FeCl₃ 稀溶液 + KI + 淀粉；④锌粒 + FeCl₂ 溶液；⑤酸性 KMnO₄ 溶液 + FeSO₄ 溶液，再滴 KSCN 检验；比较氧化性、还原性强弱。',
    note: [
      '本实验台初态已按目录卡配好：①号 2 mL CuSO₄ 溶液（蓝色）、②号 3 mL FeCl₃ 稀溶液（黄色）、③号 3 mL 蒸馏水、④号 3 mL FeCl₂ 溶液（浅绿色）、⑤号少量酸性 KMnO₄ 溶液（紫红色）。',
      '①号：把铁丝拖入①号试管（或选中铁丝点“放入①号试管”）；表面析出红色铜，蓝色变浅。②号：把铜片拖入②号试管；铜片溶解，黄色变蓝绿色。',
      '③号顺序不能反：先滴 FeCl₃ 稀溶液变浅黄 → 滴 KI 溶液变棕黄 → 最后滴淀粉溶液变深蓝。④号：把锌粒拖入④号试管；锌粒溶解，浅绿色变浅。',
      '⑤号：先滴 FeSO₄ 溶液至紫色褪去（溶液变浅黄，生成 Fe³⁺），再滴 KSCN 溶液变血红色。若 KMnO₄ 过量（仍紫色），再加 KSCN 变红不能说明原溶液本来含 Fe³⁺。',
      '操作方式：把台面上的铁丝、铜片、锌粒或试剂瓶直接拖到对应试管上松手，也可选中物件点右侧动作按钮；用错试管、跳步、颠倒 KI 与淀粉顺序都会被拦截并提示原因。'
    ],
    safety: [
      'CuSO₄、FeCl₃、FeSO₄、FeCl₂ 溶液有刺激性，含重金属离子的废液倒入重金属废液桶，不倒入下水道。',
      '酸性 KMnO₄ 溶液有强氧化性和腐蚀性，避免接触皮肤与衣物；不要与 KI、FeSO₄ 等其他还原性试剂随意混合。',
      '取用铁丝、铜片、锌粒后及时洗手；实验结束把试管放回五孔试管架，整理台面并盖好试剂瓶。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '五孔试管架', x: -0.22, z: -0.08, data: { holes: 5 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号 CuSO₄ 溶液', x: -0.40, z: -0.08, data: { level: 0.36, liquidColor: [74, 152, 214], precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号 FeCl₃ 稀溶液', x: -0.31, z: -0.08, data: { level: 0.42, liquidColor: [232, 198, 86], precip: null } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号 3 mL 蒸馏水', x: -0.22, z: -0.08, data: { level: 0.34, liquidColor: [210, 232, 240], precip: null } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '④号 FeCl₂ 溶液', x: -0.13, z: -0.08, data: { level: 0.42, liquidColor: [168, 206, 174], precip: null } });
      K.mk(S, { uid: 't5', model: 'testTube', label: '⑤号 酸性 KMnO₄ 溶液', x: -0.04, z: -0.08, data: { level: 0.30, liquidColor: [126, 44, 146], precip: null } });
      K.mk(S, { uid: 'b_fecl3', model: 'reagentBottle', label: 'FeCl₃ 稀溶液', x: 0.05, z: -0.25, data: { color: [232, 198, 86], glass: 'clear', level: 0.72, cap: [182, 126, 48], tagColor: [186, 144, 42] } });
      K.mk(S, { uid: 'b_ki', model: 'reagentBottle', label: 'KI 溶液', x: 0.19, z: -0.25, data: { color: [214, 232, 238], glass: 'clear', level: 0.70, cap: [96, 128, 170], tagColor: [74, 112, 158] } });
      K.mk(S, { uid: 'b_starch', model: 'dropperBottle', label: '淀粉溶液', x: 0.33, z: -0.24, data: { color: [226, 238, 242], glass: 'clear', level: 0.68, tagColor: [148, 162, 182] } });
      K.mk(S, { uid: 'b_feso4', model: 'reagentBottle', label: 'FeSO₄ 溶液', x: 0.12, z: 0.02, data: { color: [164, 204, 170], glass: 'clear', level: 0.68, cap: [74, 132, 98], tagColor: [68, 126, 92] } });
      K.mk(S, { uid: 'b_kscn', model: 'reagentBottle', label: 'KSCN 溶液', x: 0.27, z: 0.02, data: { color: [214, 232, 238], glass: 'clear', level: 0.70, cap: [112, 92, 148], tagColor: [98, 82, 136] } });
      K.mk(S, { uid: 'ironWire', model: 'ironWire', label: '铁丝', x: -0.02, z: 0.18, data: {} });
      K.mk(S, { uid: 'copperPieces', model: 'copperPieces', label: '铜片', x: 0.13, z: 0.19, data: {} });
      K.mk(S, { uid: 'zincGranules', model: 'zincGranules', label: '锌粒', x: 0.28, z: 0.18, data: {} });
      S.flags = { wire: false, copper: false, t3Fe: false, t3Ki: false, t3Starch: false, zinc: false, t5Feso4: false, t5Kscn: false };
    },
    steps: [
      { text: '把铁丝放入①号 CuSO₄ 溶液，过一会儿观察现象', hint: '把台面上的铁丝拖到①号试管（或选中铁丝点“放入①号试管”）；铁丝表面析出红色铜，蓝色溶液变浅绿。', target: function (S) { return S.flags.wire ? null : 'ironWire'; }, done: function (S) { return !!S.flags.wire; } },
      { text: '把铜片放入②号 FeCl₃ 稀溶液，振荡后观察', hint: '把铜片拖到②号试管（或选中铜片点“放入②号试管”）；铜片溶解，黄色溶液变蓝绿色。', target: function (S) { return S.flags.copper ? null : 'copperPieces'; }, done: function (S) { return !!S.flags.copper; } },
      { text: '向③号试管（3 mL 水）滴加几滴 FeCl₃ 稀溶液', hint: '把 FeCl₃ 稀溶液瓶拖到③号试管；溶液呈浅黄色（含 Fe³⁺）。', target: function (S) { return S.flags.t3Fe ? null : 'b_fecl3'; }, done: function (S) { return !!S.flags.t3Fe; } },
      { text: '向③号试管滴加 3 滴 KI 溶液，观察溶液颜色', hint: '把 KI 溶液瓶拖到③号试管；溶液由浅黄变棕黄色，生成 I₂。', target: function (S) { return S.flags.t3Ki ? null : 'b_ki'; }, done: function (S) { return !!S.flags.t3Ki; } },
      { text: '再向③号试管滴加 2 滴淀粉溶液，观察变蓝', hint: '把淀粉滴瓶拖到③号试管；I₂ 遇淀粉溶液变深蓝色。注意顺序：先 KI 后淀粉。', target: function (S) { return S.flags.t3Starch ? null : 'b_starch'; }, done: function (S) { return !!S.flags.t3Starch; } },
      { text: '把锌粒放入④号 FeCl₂ 溶液，观察锌粒与浅绿色变化', hint: '把锌粒拖到④号试管（或选中锌粒点“放入④号试管”）；锌粒溶解，浅绿色变浅。', target: function (S) { return S.flags.zinc ? null : 'zincGranules'; }, done: function (S) { return !!S.flags.zinc; } },
      { text: '向⑤号酸性 KMnO₄ 溶液滴加 FeSO₄ 溶液至紫色褪去', hint: '把 FeSO₄ 溶液瓶拖到⑤号试管；紫红色褪去，溶液变浅黄（Fe²⁺ 被氧化为 Fe³⁺）。', target: function (S) { return S.flags.t5Feso4 ? null : 'b_feso4'; }, done: function (S) { return !!S.flags.t5Feso4; } },
      { text: '向⑤号试管滴加 2 滴 KSCN 溶液，观察颜色变化', hint: '把 KSCN 溶液瓶拖到⑤号试管；Fe³⁺ 遇 SCN⁻ 变血红色。', target: function (S) { return S.flags.t5Kscn ? null : 'b_kscn'; }, done: function (S) { return !!S.flags.t5Kscn; } },
      { text: '比较五组转化，归纳氧化性/还原性顺序，记入记录本', hint: '氧化性：MnO₄⁻(H⁺)＞Cl₂＞Fe³⁺＞Cu²⁺＞Fe²⁺；还原性：Zn＞Fe＞Cu＞Fe²⁺。核对结论后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'ironWire') return [{ id: 'to-t1', label: f.wire ? '铁丝已放入①号试管' : '放入①号试管（CuSO₄）', primary: !f.wire, disabled: !!f.wire, hint: '铁丝表面析出红色铜' }];
      if (obj.uid === 'copperPieces') return [{ id: 'to-t2', label: f.copper ? '铜片已放入②号试管' : '放入②号试管（FeCl₃）', primary: !f.copper && f.wire, disabled: !!f.copper || !f.wire, hint: '铜片溶解，黄色变蓝绿色' }];
      if (obj.uid === 'zincGranules') return [{ id: 'to-t4', label: '放入④号试管（FeCl₂）', primary: !f.zinc && f.t3Starch, disabled: !!f.zinc || !f.t3Starch, hint: '锌粒溶解，浅绿色变浅' }];
      if (obj.uid === 'b_fecl3') return [{ id: 'to-t3', label: '滴入③号试管', primary: !f.t3Fe && f.copper, disabled: !!f.t3Fe || !f.copper, hint: '几滴 FeCl₃ 稀溶液，溶液变浅黄' }];
      if (obj.uid === 'b_ki') return [{ id: 'to-t3', label: '滴入③号试管（3 滴）', primary: !f.t3Ki && f.t3Fe, disabled: !!f.t3Ki || !f.t3Fe, hint: '溶液变棕黄色（生成 I₂）' }];
      if (obj.uid === 'b_starch') return [{ id: 'to-t3', label: '滴入③号试管（2 滴）', primary: !f.t3Starch && f.t3Ki, disabled: !!f.t3Starch || !f.t3Ki, hint: 'I₂ 遇淀粉变深蓝' }];
      if (obj.uid === 'b_feso4') return [{ id: 'to-t5', label: '滴入⑤号试管至紫色褪去', primary: !f.t5Feso4 && f.zinc, disabled: !!f.t5Feso4 || !f.zinc, hint: '紫红色褪去，溶液变浅黄' }];
      if (obj.uid === 'b_kscn') return [{ id: 'to-t5', label: '滴入⑤号试管（2 滴）', primary: !f.t5Kscn && f.t5Feso4, disabled: !!f.t5Kscn || !f.t5Feso4, hint: 'Fe³⁺ 遇 SCN⁻ 变血红色' }];
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '把五支试管放回试管架', hint: '把移出台面的试管摆回五孔试管架的孔位' }];
      return [];
    },
    act: function (S, obj, id) {
      if (obj.uid === 'rack' && id === 'tidy') { ['t1', 't2', 't3', 't4', 't5'].forEach(function (u) { K.home(K.obj(S, u)); }); return ok('五支试管已放回五孔试管架孔位。', 'rack'); }
      if (obj.uid === 'ironWire' && id === 'to-t1') return placeIron(S, obj, K.obj(S, 't1'));
      if (obj.uid === 'copperPieces' && id === 'to-t2') return placeCopper(S, obj, K.obj(S, 't2'));
      if (obj.uid === 'zincGranules' && id === 'to-t4') return placeZinc(S, obj, K.obj(S, 't4'));
      if (obj.uid === 'b_fecl3' && id === 'to-t3') return addFeCl3(S, obj, K.obj(S, 't3'));
      if (obj.uid === 'b_ki' && id === 'to-t3') return addKi(S, obj, K.obj(S, 't3'));
      if (obj.uid === 'b_starch' && id === 'to-t3') return addStarch(S, obj, K.obj(S, 't3'));
      if (obj.uid === 'b_feso4' && id === 'to-t5') return addFeso4(S, obj, K.obj(S, 't5'));
      if (obj.uid === 'b_kscn' && id === 'to-t5') return addKscn(S, obj, K.obj(S, 't5'));
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if (dst.uid === 'rack' && src.model === 'testTube') { K.home(src); return { handled: true, msg: '已把' + (src.label || '试管') + '放回五孔试管架。', tone: 'ok' }; }
      if (src.uid === 'ironWire') return wrap(placeIron(S, src, dst));
      if (src.uid === 'copperPieces') return wrap(placeCopper(S, src, dst));
      if (src.uid === 'zincGranules') return wrap(placeZinc(S, src, dst));
      if (src.uid === 'b_fecl3') return wrap(addFeCl3(S, src, dst));
      if (src.uid === 'b_ki') return wrap(addKi(S, src, dst));
      if (src.uid === 'b_starch') return wrap(addStarch(S, src, dst));
      if (src.uid === 'b_feso4') return wrap(addFeso4(S, src, dst));
      if (src.uid === 'b_kscn') return wrap(addKscn(S, src, dst));
      if (src.model === 'testTube' && dst.model === 'testTube') return { handled: true, msg: '不能把一支试管倒进另一支试管；五组实验分别放在①—⑤号试管中进行。', tone: 'warn' };
      return null;
    },
    tag: function (S, o) {
      var f = S.flags, p = o.data || {};
      if (o.uid === 'rack') return '5 支试管 · 铁三角转化';
      if (o.uid === 't1') return f.wire ? '铁丝表面析出红色铜' : '2 mL CuSO₄·待放铁丝';
      if (o.uid === 't2') return f.copper ? '铜片溶解·蓝绿色' : '3 mL FeCl₃·待放铜片';
      if (o.uid === 't3') return f.t3Starch ? '深蓝色（I₂–淀粉）' : f.t3Ki ? '棕黄色（生成 I₂）' : f.t3Fe ? '浅黄色（含 Fe³⁺）' : '3 mL 水';
      if (o.uid === 't4') return f.zinc ? '锌粒溶解·浅绿色变浅' : '3 mL FeCl₂·待放锌粒';
      if (o.uid === 't5') return f.t5Kscn ? '血红色（Fe³⁺ 检验）' : f.t5Feso4 ? '紫色褪去·浅黄' : '酸性 KMnO₄·紫红';
      if (o.uid === 'b_fecl3') return f.t3Fe ? '已滴入③号' : 'FeCl₃ 稀溶液';
      if (o.uid === 'b_ki') return f.t3Ki ? '已滴入③号' : 'KI 溶液（3 滴）';
      if (o.uid === 'b_starch') return f.t3Starch ? '已滴入③号' : '淀粉溶液（2 滴）';
      if (o.uid === 'b_feso4') return f.t5Feso4 ? '已滴入⑤号' : 'FeSO₄ 溶液';
      if (o.uid === 'b_kscn') return f.t5Kscn ? '已滴入⑤号' : 'KSCN 溶液（2 滴）';
      if (o.uid === 'ironWire') return f.wire ? '已放入①号' : '铁丝·待放入①号';
      if (o.uid === 'copperPieces') return f.copper ? '已放入②号' : '铜片·待放入②号';
      if (o.uid === 'zincGranules') return f.zinc ? '已放入④号' : '锌粒·待放入④号';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.wire) out.push({ uid: 't1', text: '①号铁丝析出红色铜，蓝色变浅', tone: 'ok' });
      if (f.copper) out.push({ uid: 't2', text: '②号铜片溶解，黄色变蓝绿色', tone: 'ok' });
      if (f.t3Starch) out.push({ uid: 't3', text: '③号深蓝（I₂–淀粉）', tone: 'ok' });
      else if (f.t3Ki) out.push({ uid: 't3', text: '③号棕黄色（生成 I₂）', tone: 'ok' });
      if (f.zinc) out.push({ uid: 't4', text: '④号锌粒溶解，浅绿色变浅', tone: 'ok' });
      if (f.t5Kscn) out.push({ uid: 't5', text: '⑤号滴 KSCN 变血红色', tone: 'ok' });
      else if (f.t5Feso4) out.push({ uid: 't5', text: '⑤号紫色褪去，溶液变浅黄', tone: 'ok' });
      if (f.wire && f.copper && f.t3Starch && f.zinc && f.t5Kscn) out.push({ uid: 'rack', text: '五组转化完成：Fe、Fe²⁺、Fe³⁺ 相互转化', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '①号（铁丝 + CuSO₄ 溶液）', value: f.wire ? '铁丝表面析出红色铜，蓝色溶液变浅（Fe + Cu²⁺ = Fe²⁺ + Cu）' : '2 mL 蓝色 CuSO₄ 溶液，待放入铁丝' },
        { label: '②号（铜片 + FeCl₃ 稀溶液）', value: f.copper ? '铜片溶解，溶液由黄色变蓝绿色（2Fe³⁺ + Cu = 2Fe²⁺ + Cu²⁺）' : '3 mL 黄色 FeCl₃ 稀溶液，待放入铜片' },
        { label: '③号（FeCl₃ + KI + 淀粉）', value: f.t3Starch ? '深蓝色（I₂ 遇淀粉变蓝，2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂）' : f.t3Ki ? '棕黄色（生成 I₂），待滴淀粉溶液' : f.t3Fe ? '浅黄色（含 Fe³⁺），待滴 KI 溶液' : '3 mL 蒸馏水，待滴 FeCl₃ 稀溶液' },
        { label: '④号（锌粒 + FeCl₂ 溶液）', value: f.zinc ? '锌粒溶解并变暗，浅绿色变浅（Zn + Fe²⁺ = Zn²⁺ + Fe）' : '3 mL 浅绿色 FeCl₂ 溶液，待放入锌粒' },
        { label: '⑤号（酸性 KMnO₄ + FeSO₄ + KSCN）', value: f.t5Kscn ? '溶液变血红色，证明生成 Fe³⁺（Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃）' : f.t5Feso4 ? '紫红色褪去，溶液变浅黄（生成 Fe³⁺），待滴 KSCN' : '少量紫红色酸性 KMnO₄ 溶液，待滴 FeSO₄' },
        { label: '氧化性顺序', value: 'MnO₄⁻(H⁺) ＞ Cl₂ ＞ Fe³⁺ ＞ Cu²⁺ ＞ Fe²⁺' },
        { label: '还原性顺序', value: 'Zn ＞ Fe ＞ Cu ＞ Fe²⁺' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.wire && f.copper && f.t3Fe && f.t3Ki && f.t3Starch && f.zinc && f.t5Feso4 && f.t5Kscn)) return null;
      return {
        ok: true,
        title: '铁及其化合物的性质 · Fe、Fe²⁺、Fe³⁺ 的多组转化',
        lines: [
          '① 铁丝放入 CuSO₄ 溶液：铁丝表面析出红色铜，蓝色溶液变浅绿，Fe + Cu²⁺ = Fe²⁺ + Cu，说明 Fe 的还原性比 Cu 强、Cu²⁺ 的氧化性比 Fe²⁺ 强。',
          '② 铜片放入 FeCl₃ 稀溶液：铜片溶解，黄色溶液变蓝绿色，2Fe³⁺ + Cu = 2Fe²⁺ + Cu²⁺，说明 Fe³⁺ 的氧化性比 Cu²⁺ 强。',
          '③ 向稀 FeCl₃ 溶液中滴 KI 溶液：溶液由浅黄变棕黄，2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂；再滴淀粉溶液变深蓝色，证实生成 I₂，说明 Fe³⁺ 的氧化性比 I₂ 强。',
          '④ 锌粒放入 FeCl₂ 溶液：锌粒溶解并变暗，浅绿色溶液变浅，Zn + Fe²⁺ = Zn²⁺ + Fe，说明 Zn 的还原性比 Fe 强。',
          '⑤ 向酸性 KMnO₄ 溶液中滴加 FeSO₄ 溶液至紫红色褪去：5Fe²⁺ + MnO₄⁻ + 8H⁺ = 5Fe³⁺ + Mn²⁺ + 4H₂O，溶液变浅黄；再滴 KSCN 溶液变血红色，证明 Fe²⁺ 被氧化为 Fe³⁺。若 KMnO₄ 过量（紫色不褪），再加 KSCN 变红不能说明原溶液本来含 Fe³⁺。',
          '结论：Fe 有还原性，Fe³⁺ 有较强氧化性，Fe²⁺ 既有氧化性又有还原性；氧化性 MnO₄⁻(H⁺) ＞ Cl₂ ＞ Fe³⁺ ＞ Cu²⁺ ＞ Fe²⁺，还原性 Zn ＞ Fe ＞ Cu ＞ Fe²⁺。'
        ],
        exp: '铁及其化合物的性质 · 多组转化',
        sum: '①Fe+Cu²⁺=Fe²⁺+Cu，铁丝析出红色铜、蓝色变浅；②2Fe³⁺+Cu=2Fe²⁺+Cu²⁺，铜片溶解、黄色变蓝绿；③2Fe³⁺+2I⁻=2Fe²⁺+I₂，棕黄后滴淀粉变深蓝；④Zn+Fe²⁺=Zn²⁺+Fe，锌粒溶解、浅绿色变浅；⑤5Fe²⁺+MnO₄⁻+8H⁺=5Fe³⁺+Mn²⁺+4H₂O，紫红褪去变浅黄，滴KSCN变血红色。氧化性MnO₄⁻(H⁺)＞Cl₂＞Fe³⁺＞Cu²⁺＞Fe²⁺，还原性Zn＞Fe＞Cu＞Fe²⁺。'
      };
    }
  });
})();
