(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var STARCH = [214, 232, 238], GLUCOSE = [222, 236, 240], SUCROSE = [226, 236, 240], ACID = [242, 236, 214], HYDRO = [242, 235, 206];
  var IODINE_DISH = [22, 40, 114], IODINE_SLIGHT = [240, 232, 198], CU_BLUE = [92, 164, 222], PALE = [232, 240, 242], BRICK = [190, 74, 42], SILVER = [232, 238, 242], NEUTRAL = [232, 240, 238];
  var TUBE_NAME = { t1: '①号', t2: '②号', t3: '③号', t4: '④号', t5: '⑤号' };

  function isReagent(src) { return src && (src.model === 'reagentBottle' || src.model === 'dropperBottle'); }
  function isTube(o) { return o && o.model === 'testTube'; }
  function slotsOf(bath) { return Array.isArray(bath.data.tubeSlots) ? bath.data.tubeSlots : []; }
  function clearBath(bath) {
    bath.data.tubeSlots = []; bath.data.tubeCount = 0; bath.data.noTubes = true;
    ['tubeColor', 'tubeColorFrom', 'tubeColorAt', 'tubeColorDur', 'turbid', 'turbidAt', 'turbidDur', 'turbidColor'].forEach(function (k) { delete bath.data[k]; });
  }
  function anyInBath(S) { var f = S.flags; return !!(f.t1Bath || f.t2Bath || f.t3Bath || f.t4Bath || f.t5Bath); }
  function removeFromBath(S) {
    var b = K.obj(S, 'bath'), arr = slotsOf(b);
    arr.forEach(function (s) { var t = K.obj(S, s.uid); if (t) { t.hidden = false; K.home(t); } S.flags[s.uid + 'Bath'] = false; });
    clearBath(b);
  }
  function putInBath(S, tube) {
    var b = K.obj(S, 'bath'), arr = slotsOf(b).slice(), d = tube.data;
    var slot = { uid: tube.uid, color: Array.isArray(d.liquidColor) ? d.liquidColor.slice() : [220, 236, 240] };
    if (d.turbid) { slot.turbid = true; slot.turbidColor = Array.isArray(d.turbidColor) ? d.turbidColor.slice() : slot.color.slice(); }
    arr.push(slot); b.data.tubeSlots = arr; b.data.tubeCount = arr.length; b.data.noTubes = false;
    tube.hidden = true; tube.x = b.x; tube.z = b.z; S.flags[tube.uid + 'Bath'] = true; K.fx(S, 2.0);
  }

  function applyReagent(S, src, dst) {
    var f = S.flags, d = dst.data;
    if (dst.model !== 'testTube' && dst.model !== 'sampleDish') return msg('试剂只能滴入对应编号的试管或表面皿。', 'warn');
    if (dst.uid === 'dish' && src.uid !== 'b_iodine') return msg('表面皿中只做淀粉遇碘变蓝检验，其他试剂请滴到对应试管。', 'warn');
    if (src.uid === 'b_iodine') {
      if (dst.uid === 'dish') {
        if (f.dishIodine) return msg('表面皿中的淀粉溶液已经滴过碘水，呈深蓝色。', '');
        f.dishIodine = true; var td = K.nowSec();
        K.tint(d, 'liquidColor', IODINE_DISH, 1.8); d.iodine = true; d.iodineAt = td; d.iodineDur = 1.6;
        src.data.dripAt = td; K.home(src); K.fx(S, 2.4);
        return msg('表面皿中淀粉溶液遇碘水变深蓝色：淀粉与碘形成蓝色包合物，这是淀粉的特征检验。', 'ok');
      }
      if (dst.uid === 't1') {
        if (f.t1Neutral) return msg('①号已经加 NaOH 呈碱性，碘在碱性溶液中会歧化褪色，不能再用于检验淀粉；应在中和前、水解冷却后滴碘水。', 'warn');
        if (!f.hydrolyzed || !f.cooled) return msg('①号还在水浴中或未冷却：先从水浴取出①号冷却，再滴碘水检验淀粉是否水解完全。', 'warn');
        if (f.t1Iodine) return msg('①号水解液已经滴过碘水，不显蓝色，说明淀粉已完全水解。', '');
        f.t1Iodine = true; var t1 = K.nowSec();
        K.tint(d, 'liquid', IODINE_SLIGHT, 1.6); d.iodine = false; src.data.dripAt = t1; d.swirlAt = t1; d.swirlDur = 1.3; K.home(src); K.fx(S, 2.2);
        return msg('①号水解液冷却后滴入碘水：不显蓝色，说明淀粉已完全水解、无淀粉残留；若显蓝色则水解不完全。', 'ok');
      }
      return msg('碘水用于检验淀粉：滴到表面皿做淀粉特征检验，或滴入已冷却的①号水解液检验水解程度；不要滴到其他试管。', 'warn');
    }
    if (src.uid === 'b_h2so4') {
      if (dst.uid === 't1') {
        if (f.t1Acid) return msg('①号已经加入稀硫酸。', '');
        if (f.hydrolyzed || f.t1Iodine) return msg('①号已经水解或检验，不再加稀硫酸。', 'warn');
        f.t1Acid = true; var ta = K.nowSec();
        K.tint(d, 'liquid', ACID, 1.2); d.swirlAt = ta; d.swirlDur = 1.2; K.home(src); K.fx(S, 1.8);
        return msg('向①号淀粉溶液加入约 2 mL 稀硫酸，振荡混匀：稀硫酸作水解催化剂；不要先加碘水，否则无法判断水解程度。', 'ok');
      }
      if (dst.uid === 't5') {
        if (f.t5Acid) return msg('⑤号已经加入稀硫酸。', '');
        if (f.hydrolyzed || f.t5Neutral || f.t5Ag) return msg('⑤号已经水解或进入检验阶段，不再加稀硫酸。', 'warn');
        f.t5Acid = true; var tb = K.nowSec();
        K.tint(d, 'liquid', ACID, 1.2); d.swirlAt = tb; d.swirlDur = 1.2; K.home(src); K.fx(S, 1.8);
        return msg('向⑤号蔗糖溶液加入约 2 mL 稀硫酸，振荡混匀：准备与①号一起 80℃ 水浴水解。', 'ok');
      }
      return msg('稀硫酸只加入①号淀粉溶液和⑤号蔗糖溶液，用于酸催化水解。', 'warn');
    }
    if (src.uid === 'b_naoh') {
      if (dst.uid === 't1') {
        if (!f.t1Iodine) return msg('先向①号水解液滴碘水检验淀粉是否水解完全，再加 NaOH 中和硫酸至碱性。', 'warn');
        if (f.t1Neutral) return msg('①号已经加 NaOH 中和至碱性。', '');
        f.t1Neutral = true; var tn = K.nowSec();
        K.tint(d, 'liquid', NEUTRAL, 1.5); d.swirlAt = tn; d.swirlDur = 1.3; K.home(src); K.fx(S, 2.0);
        return msg('向①号水解液逐滴加入 NaOH 溶液中和稀硫酸至碱性：碘的浅黄色褪去，为加新制 Cu(OH)₂ 检验还原糖做准备。', 'ok');
      }
      if (dst.uid === 't5') {
        if (!f.hydrolyzed || !f.cooled) return msg('⑤号蔗糖还没有完成水浴水解并冷却；先水解、取出冷却后再加 NaOH 中和。', 'warn');
        if (f.t5Ag) return msg('⑤号已经加入银氨溶液，不能事后加 NaOH；应先中和至碱性再加银氨溶液。', 'warn');
        if (f.t5Neutral) return msg('⑤号蔗糖水解液已经加 NaOH 中和至碱性。', '');
        f.t5Neutral = true; var tn5 = K.nowSec();
        K.tint(d, 'liquid', NEUTRAL, 1.4); d.swirlAt = tn5; d.swirlDur = 1.2; K.home(src); K.fx(S, 1.9);
        return msg('向⑤号蔗糖水解液加入 NaOH 溶液中和稀硫酸至碱性：只有中和后，银氨溶液才不会被酸破坏。', 'ok');
      }
      return msg('NaOH 只用于中和①号、⑤号水解液；③号葡萄糖溶液和④号蔗糖对照不需要加 NaOH。', 'warn');
    }
    if (src.uid === 'b_cuoh2') {
      if (dst.uid === 't1') {
        if (!f.t1Neutral) return msg('①号水解液仍呈酸性：必须先加 NaOH 中和至碱性，否则 Cu(OH)₂ 会被硫酸溶解，无法检验水解产物。', 'warn');
        if (f.t1Cu) return msg('①号已经加入新制 Cu(OH)₂ 悬浊液。', '');
        f.t1Cu = true; var tc1 = K.nowSec();
        K.tint(d, 'liquid', CU_BLUE, 1.4); d.turbid = true; d.turbidColor = CU_BLUE.slice(); d.turbidAt = tc1; d.turbidDur = 1.4; K.lvl(d, 0.46, 0.6); d.swirlAt = tc1; d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
        return msg('向①号已中和的水解液加入新制 Cu(OH)₂ 悬浊液：形成蓝色悬浊液，待 80℃ 水浴加热检验还原糖。', 'ok');
      }
      if (dst.uid === 't3') {
        if (f.t3Cu) return msg('③号已经加入新制 Cu(OH)₂ 悬浊液。', '');
        f.t3Cu = true; var tc3 = K.nowSec();
        K.tint(d, 'liquid', CU_BLUE, 1.4); d.turbid = true; d.turbidColor = CU_BLUE.slice(); d.turbidAt = tc3; d.turbidDur = 1.4; K.lvl(d, 0.40, 0.6); d.swirlAt = tc3; d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
        return msg('向③号葡萄糖溶液加入新制 Cu(OH)₂ 悬浊液：形成蓝色悬浊液，待 80℃ 水浴加热。', 'ok');
      }
      if (dst.uid === 't4') {
        if (f.t4Cu) return msg('④号已经加入新制 Cu(OH)₂ 悬浊液。', '');
        f.t4Cu = true; var tc4 = K.nowSec();
        K.tint(d, 'liquid', CU_BLUE, 1.4); d.turbid = true; d.turbidColor = CU_BLUE.slice(); d.turbidAt = tc4; d.turbidDur = 1.4; K.lvl(d, 0.40, 0.6); d.swirlAt = tc4; d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
        return msg('向④号蔗糖溶液加入新制 Cu(OH)₂ 悬浊液：形成蓝色悬浊液，作为非还原糖对照，待与①③一起水浴加热。', 'ok');
      }
      return msg('新制 Cu(OH)₂ 悬浊液加到①号水解液、③号葡萄糖溶液和④号蔗糖溶液；②号、⑤号用于银镜反应。', 'warn');
    }
    if (src.uid === 'b_agnh3') {
      if (dst.uid === 't2') {
        if (f.t2Ag) return msg('②号已经加入银氨溶液。', '');
        f.t2Ag = true; var ts2 = K.nowSec();
        K.tint(d, 'liquid', SILVER, 1.0); src.data.dripAt = ts2; d.swirlAt = ts2; d.swirlDur = 1.5; K.lvl(d, 0.38, 0.5); K.home(src); K.fx(S, 2.0);
        return msg('向②号葡萄糖溶液加入银氨溶液（现配、避光），振荡混匀：溶液澄清，尚未水浴加热，暂不出现银镜。', 'ok');
      }
      if (dst.uid === 't5') {
        if (!f.hydrolyzed || !f.cooled) return msg('⑤号蔗糖还没有完成水解并冷却；先加稀硫酸水浴水解、取出冷却。', 'warn');
        if (!f.t5Neutral) return msg('⑤号蔗糖水解液含稀硫酸，必须先加 NaOH 中和至碱性，再加银氨溶液；否则银氨溶液被酸破坏，不能析出银镜。', 'warn');
        if (f.t5Ag) return msg('⑤号已经加入银氨溶液。', '');
        f.t5Ag = true; var ts5 = K.nowSec();
        K.tint(d, 'liquid', SILVER, 1.0); src.data.dripAt = ts5; d.swirlAt = ts5; d.swirlDur = 1.5; K.lvl(d, 0.40, 0.5); K.home(src); K.fx(S, 2.0);
        return msg('向⑤号已中和的蔗糖水解液加入银氨溶液，振荡混匀：溶液澄清，待 65℃ 水浴加热检验水解产物（葡萄糖、果糖）的还原性。', 'ok');
      }
      return msg('银氨溶液用于②号葡萄糖和⑤号蔗糖水解液（已中和）的银镜反应；不要滴到其他试管。', 'warn');
    }
    return msg('这瓶试剂不参与糖类性质实验。', 'warn');
  }

  function placeBlockReason(S, tube) {
    var f = S.flags, b = K.obj(S, 'bath'), bd = b.data, uid = tube.uid, temp = Number(bd.temp), nm = TUBE_NAME[uid] || tube.label;
    if (!bd.running) return '水浴锅没有运行：先确认水浴设定温度并通电恒温。';
    if (f[uid + 'Bath']) return nm + '已经在水浴锅中。';
    if (f.brickHeated && !f.brickTaken) return '正在 80℃ 水浴加热，不能继续放入试管；加热完成后取出观察。';
    if (f.silverHeated && !f.silverTaken) return '正在 65℃ 水浴加热，不能继续放入试管；加热完成后取出观察。';
    if (f.silverTaken) return '水浴加热已完成；请取出观察、整理台面并记录。';
    if (!f.hydrolyzed) {
      if (uid !== 't1' && uid !== 't5') return '水浴水解阶段只放入①号淀粉溶液和⑤号蔗糖溶液；②③④号留在架上看管。';
      if (!f[uid + 'Acid']) return '先把稀硫酸滴入' + nm + '，再放入 80℃ 水浴水解。';
      if (!(bd.running && temp === 80)) return '酸催化水解需 80℃ 水浴：请先确认水浴设定为 80℃。';
      return '';
    }
    if (f.cooled && !f.brickTaken) {
      if (uid === 't1') {
        if (!f.t1Neutral) return '①号先滴碘水检验淀粉是否水解完全，再加 NaOH 中和至碱性，然后加新制 Cu(OH)₂，才能放入水浴。';
        if (!f.t1Cu) return '①号先加新制 Cu(OH)₂ 悬浊液，再放入水浴。';
      } else if (uid === 't3') {
        if (!f.t3Cu) return '③号先加新制 Cu(OH)₂ 悬浊液，再放入水浴。';
      } else if (uid === 't4') {
        if (!f.t4Cu) return '④号先加新制 Cu(OH)₂ 悬浊液，再放入水浴。';
      } else return '本阶段水浴只加热①号水解液、③号葡萄糖、④号蔗糖三支试管；②号、⑤号稍后调到 65℃ 做银镜反应。';
      if (temp !== 80) return 'Cu(OH)₂ 受热检验需 80℃ 水浴，请先选中水浴锅点“调温至 80℃”，再放入试管。';
      return '';
    }
    if (f.brickTaken && !f.silverHeated) {
      if (uid === 't2') {
        if (!f.t2Ag) return '②号先加银氨溶液，再放入 65℃ 水浴。';
      } else if (uid === 't5') {
        if (!f.t5Neutral) return '⑤号蔗糖水解液必须先加 NaOH 中和稀硫酸至碱性，再加银氨溶液，然后放入水浴。';
        if (!f.t5Ag) return '⑤号先加银氨溶液，再放入 65℃ 水浴。';
      } else return '①③④号已完成 Cu(OH)₂ 检验；接下来做 65℃ 银镜反应，只放②号、⑤号试管。';
      if (temp !== 65) return '银镜反应需 60~70℃ 水浴：先选中水浴锅点“调温至 65℃”，再放②号、⑤号。';
      return '';
    }
    return '当前不能放入水浴锅；请对照实验步骤操作。';
  }

  function canPlace(S, tube) { return placeBlockReason(S, tube) === ''; }

  function placeTubeInBath(S, tube) {
    var f = S.flags, reason = placeBlockReason(S, tube);
    if (reason) { K.home(tube); return msg(reason, 'warn'); }
    putInBath(S, tube);
    var nm = TUBE_NAME[tube.uid] || tube.label, n = slotsOf(K.obj(S, 'bath')).length, extra = '';
    if (f.t2Bath && f.t5Bath) f.silverIn = true;
    if (!f.hydrolyzed) extra = (f.t1Bath && f.t5Bath) ? '两支都已入浴，选中水浴锅点“水浴加热 5 min（水解）”。' : '再把另一支（' + (tube.uid === 't1' ? '⑤号蔗糖' : '①号淀粉') + '）也放入 80℃ 水浴。';
    else if (!f.brickTaken) extra = (f.t1Bath && f.t3Bath && f.t4Bath) ? '①③④三支已同浴，选中水浴锅点“80℃ 水浴加热（观察砖红色沉淀）”。' : '本阶段还需把①③④号全部放入水浴（当前 ' + n + '/3 支）。';
    else extra = (f.t2Bath && f.t5Bath) ? '②⑤两支已同浴，选中水浴锅点“65℃ 水浴加热（银镜反应）”。' : '再把另一支（' + (tube.uid === 't2' ? '⑤号蔗糖水解液' : '②号葡萄糖溶液') + '）也放入 65℃ 水浴。';
    return msg('已把' + nm + '放入 ' + (f.silverHeated || (f.brickTaken && !f.silverHeated && Number(K.obj(S, 'bath').data.temp) === 65) ? '65℃' : '80℃') + ' 水浴。' + extra, 'ok');
  }

  K.add({
    id: 'chem-sugar', station: 'bench', subject: 'chem', title: '糖类的性质（淀粉、葡萄糖、蔗糖）',
    goal: '用表面皿、5 支试管和恒温水浴锅完成：淀粉遇碘变蓝；淀粉在稀硫酸催化下水解，水解液冷却后遇碘不变蓝，证明已完全水解；水解液中和后与新制 Cu(OH)₂ 共热生成砖红色 Cu₂O 沉淀；葡萄糖分别发生银镜反应和与新制 Cu(OH)₂ 反应；蔗糖本身不与新制 Cu(OH)₂ 反应，水解并中和后能发生银镜反应。',
    note: ['①号试管：初始 3 mL 淀粉溶液，加稀硫酸后与⑤号一起放入 80℃ 水浴水解；冷却后先滴碘水检验——不显蓝色说明淀粉已完全水解；再加 NaOH 中和至碱性，加新制 Cu(OH)₂，80℃ 水浴加热生成砖红色 Cu₂O 沉淀。', '②号试管：2 mL 葡萄糖溶液，加银氨溶液后放入 65℃ 水浴，管壁析出光亮银镜。', '③号试管：2 mL 葡萄糖溶液，加新制 Cu(OH)₂ 后 80℃ 水浴加热，蓝色悬浊液变为砖红色沉淀。', '④号试管：2 mL 蔗糖溶液，加新制 Cu(OH)₂ 后与①③一起 80℃ 水浴加热，仍为蓝色、无砖红色沉淀（蔗糖是非还原糖）。', '⑤号试管：初始 3 mL 蔗糖溶液，加稀硫酸后与①号一起 80℃ 水浴水解；冷却后先加 NaOH 中和至碱性，再加银氨溶液，65℃ 水浴加热，管壁析出光亮银镜（证明水解生成了葡萄糖和果糖）。', '表面皿：取少量淀粉溶液，滴碘水变深蓝色（淀粉的特征检验）。水浴锅默认 80℃ 恒温，做完水解和砖红检验后调至 65℃ 做银镜反应。'],
    safety: ['稀硫酸、NaOH 溶液有腐蚀性，避免接触皮肤与眼睛；取用后立即盖好瓶盖。', '银氨溶液必须现用现配、避光保存，只能水浴加热，不能直接加热或久置，否则可能生成易爆的氮化银；实验后废液及时倒入重金属/银废液桶。', '新制 Cu(OH)₂ 悬浊液须现配现用，含 Cu²⁺ 的废液单独回收，不能直接排入下水道。', '试管加热时管口不要对着人；从水浴取出的试管用试管夹夹持并自然冷却，不能立即用冷水冲。'],
    setup: function (S) {
      K.mk(S, { uid: 'rack', model: 'testTubeRack', label: '五孔试管架', x: -0.38, z: -0.08, fixed: true, data: { holes: 5 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号 淀粉溶液（水解）', x: -0.56, z: -0.08, data: { level: 0.38, liquidColor: STARCH.slice(), precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号 葡萄糖溶液（银镜）', x: -0.47, z: -0.08, data: { level: 0.34, liquidColor: GLUCOSE.slice(), precip: null } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号 葡萄糖溶液（Cu(OH)₂）', x: -0.38, z: -0.08, data: { level: 0.34, liquidColor: GLUCOSE.slice(), precip: null } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '④号 蔗糖溶液（对照）', x: -0.29, z: -0.08, data: { level: 0.34, liquidColor: SUCROSE.slice(), precip: null } });
      K.mk(S, { uid: 't5', model: 'testTube', label: '⑤号 蔗糖溶液（水解）', x: -0.20, z: -0.08, data: { level: 0.38, liquidColor: SUCROSE.slice(), precip: null } });
      K.mk(S, { uid: 'dish', model: 'sampleDish', label: '表面皿（淀粉溶液）', x: -0.56, z: 0.19, data: { liquid: true, liquidColor: STARCH.slice() } });
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '恒温水浴锅（80℃）', x: 0.44, z: -0.06, fixed: true, data: { running: true, temp: 80, noTubes: true, tubeCount: 0, bubbles: false, tubeSlots: [] } });
      K.mk(S, { uid: 'b_iodine', model: 'dropperBottle', label: '碘水（棕色滴瓶）', x: 0.00, z: -0.25, data: { color: [132, 72, 36], glass: 'amber', level: 0.62, tagColor: [128, 78, 42] } });
      K.mk(S, { uid: 'b_agnh3', model: 'dropperBottle', label: '银氨溶液（现配·避光）', x: 0.12, z: -0.25, data: { color: [226, 238, 242], glass: 'amber', level: 0.58, tagColor: [150, 130, 86] } });
      K.mk(S, { uid: 'b_h2so4', model: 'reagentBottle', label: '稀硫酸（1 mol·L⁻¹）', x: 0.26, z: -0.25, data: { color: [216, 232, 238], glass: 'clear', level: 0.72, cap: [184, 76, 62], tagColor: [188, 76, 62] } });
      K.mk(S, { uid: 'b_naoh', model: 'reagentBottle', label: 'NaOH 溶液（1 mol·L⁻¹）', x: 0.40, z: -0.25, data: { color: [214, 232, 238], glass: 'clear', level: 0.74, cap: [80, 150, 124], tagColor: [58, 128, 102] } });
      K.mk(S, { uid: 'b_cuoh2', model: 'reagentBottle', label: '新制 Cu(OH)₂ 悬浊液', x: 0.18, z: 0.17, data: { color: CU_BLUE, glass: 'clear', level: 0.66, cap: [56, 116, 178], tagColor: [62, 132, 190] } });
      S.flags = { dishIodine: false, t1Acid: false, t5Acid: false, hydrolyzed: false, cooled: false, t1Iodine: false, t1Neutral: false, t1Cu: false, t3Cu: false, t4Cu: false, brickHeated: false, brickTaken: false, t2Ag: false, t5Neutral: false, t5Ag: false, silverIn: false, silverHeated: false, silverTaken: false, t1Bath: false, t2Bath: false, t3Bath: false, t4Bath: false, t5Bath: false };
    },
    steps: [
      { text: '用表面皿取少量淀粉溶液，滴加碘水，观察颜色变化', hint: '把碘水滴瓶拖到表面皿（或选中碘水滴瓶点“滴到表面皿”）；淀粉溶液遇碘变深蓝色。', target: function (S) { return S.flags.dishIodine ? null : 'b_iodine'; }, done: function (S) { return !!S.flags.dishIodine; } },
      { text: '向①号淀粉溶液、⑤号蔗糖溶液各加入稀硫酸，振荡混匀', hint: '把稀硫酸瓶拖到①号、⑤号试管（或选中稀硫酸瓶点对应按钮）；①号、⑤号各加约 2 mL 稀硫酸。', target: function (S) { var f = S.flags; return f.t1Acid && f.t5Acid ? null : 'b_h2so4'; }, done: function (S) { return !!(S.flags.t1Acid && S.flags.t5Acid); } },
      { text: '把①号、⑤号放入 80℃ 水浴，水浴加热 5 min 水解', hint: '把①号、⑤号分别拖到水浴锅（或选中试管点“放入水浴锅”），再选中水浴锅点“水浴加热 5 min（水解）”。', target: function (S) { return S.flags.hydrolyzed ? null : 'bath'; }, done: function (S) { return !!S.flags.hydrolyzed; } },
      { text: '取出①号、⑤号冷却；向①号水解液滴碘水，观察是否变蓝', hint: '选中水浴锅点“取出①⑤号并冷却”，再把碘水滴瓶拖到①号试管；不变蓝说明淀粉已完全水解。', target: function (S) { var f = S.flags; if (f.t1Iodine) return null; return f.cooled ? 'b_iodine' : 'bath'; }, done: function (S) { return !!S.flags.t1Iodine; } },
      { text: '向①号水解液加 NaOH 中和至碱性，再加入新制 Cu(OH)₂ 悬浊液', hint: '先把 NaOH 溶液瓶拖到①号（中和硫酸至碱性），再把新制 Cu(OH)₂ 悬浊液瓶拖到①号；出现蓝色悬浊液。', target: function (S) { var f = S.flags; if (f.t1Neutral && f.t1Cu) return null; return f.t1Neutral ? 'b_cuoh2' : 'b_naoh'; }, done: function (S) { return !!(S.flags.t1Neutral && S.flags.t1Cu); } },
      { text: '向③号葡萄糖溶液、④号蔗糖溶液各加入新制 Cu(OH)₂ 悬浊液', hint: '把新制 Cu(OH)₂ 悬浊液瓶拖到③号、④号（或选中试剂瓶点对应按钮）；两管都形成蓝色悬浊液，④号作非还原糖对照。', target: function (S) { var f = S.flags; return f.t3Cu && f.t4Cu ? null : 'b_cuoh2'; }, done: function (S) { return !!(S.flags.t3Cu && S.flags.t4Cu); } },
      { text: '把①③④号试管放入 80℃ 水浴并加热，观察砖红色沉淀', hint: '依次把①③④号拖入 80℃ 水浴锅（或选中试管点“放入水浴锅”），再选中水浴锅点“80℃ 水浴加热（观察砖红色沉淀）”；①③出现砖红色，④仍为蓝色。', target: function (S) { return S.flags.brickHeated ? null : 'bath'; }, done: function (S) { return !!S.flags.brickHeated; } },
      { text: '取出①③④号试管，比较①③的砖红色沉淀与④号无砖红色沉淀', hint: '选中水浴锅点“取出①③④号并观察”；④号仍为蓝色悬浊液，说明蔗糖是非还原糖。', target: function (S) { return S.flags.brickTaken ? null : 'bath'; }, done: function (S) { return !!S.flags.brickTaken; } },
      { text: '②号葡萄糖加银氨溶液；⑤号水解液先加 NaOH 中和至碱性，再加银氨溶液', hint: '把银氨溶液滴瓶拖到②号；把 NaOH 溶液瓶拖到⑤号中和硫酸，再把银氨溶液滴瓶拖到⑤号；两管暂时都保持澄清。', target: function (S) { var f = S.flags; if (f.t2Ag && f.t5Neutral && f.t5Ag) return null; if (!f.t2Ag) return 'b_agnh3'; if (!f.t5Neutral) return 'b_naoh'; return 'b_agnh3'; }, done: function (S) { return !!(S.flags.t2Ag && S.flags.t5Neutral && S.flags.t5Ag); } },
      { text: '把水浴调至 65℃，将②号、⑤号放入水浴锅', hint: '先选中水浴锅点“调温至 65℃（银镜水浴）”，再把②号、⑤号拖入水浴锅（或选中试管点“放入水浴锅”）。', target: function (S) { var f = S.flags; return (f.silverIn || f.silverHeated || f.silverTaken) ? null : 'bath'; }, done: function (S) { return !!(S.flags.silverIn || S.flags.silverHeated || S.flags.silverTaken); } },
      { text: '65℃ 水浴加热②⑤号，观察管壁银镜并取出试管', hint: '选中水浴锅点“65℃ 水浴加热（银镜反应）”，银镜形成后点“取出②⑤号并观察”；两管都出现光亮银镜。', target: function (S) { return S.flags.silverTaken ? null : 'bath'; }, done: function (S) { return !!S.flags.silverTaken; } },
      { text: '整理台面，归纳淀粉、葡萄糖、蔗糖的性质，记入实验记录本', hint: '可选中试管架点“整理台面”，再核对现象与结论，点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, b = K.obj(S, 'bath'), bd = b.data, n = bd.tubeCount || 0, temp = Number(bd.temp), out = [];
      if (obj.uid === 'b_iodine') return [
        { id: 'to-dish', label: '滴到表面皿（检验淀粉）', primary: !f.dishIodine, disabled: !!f.dishIodine },
        { id: 'to-t1', label: '滴入①号（检验水解液）', primary: !!(f.dishIodine && f.hydrolyzed && f.cooled && !f.t1Iodine && !f.t1Neutral), disabled: !(f.hydrolyzed && f.cooled) || !!f.t1Iodine || !!f.t1Neutral }
      ];
      if (obj.uid === 'b_h2so4') return [
        { id: 'to-t1', label: '加入①号淀粉溶液', primary: !f.t1Acid, disabled: !!f.t1Acid || !!f.hydrolyzed },
        { id: 'to-t5', label: '加入⑤号蔗糖溶液', primary: !!(f.t1Acid && !f.t5Acid), disabled: !!f.t5Acid || !!f.hydrolyzed }
      ];
      if (obj.uid === 'b_naoh') return [
        { id: 'to-t1', label: '中和①号水解液', primary: !!(f.t1Iodine && !f.t1Neutral), disabled: !f.t1Iodine || !!f.t1Neutral },
        { id: 'to-t5', label: '中和⑤号水解液', primary: !!(f.cooled && f.t5Acid && !f.t5Neutral && !f.t5Ag), disabled: !f.cooled || !!f.t5Neutral || !!f.t5Ag }
      ];
      if (obj.uid === 'b_cuoh2') return [
        { id: 'to-t1', label: '加入①号水解液', primary: !!(f.t1Neutral && !f.t1Cu), disabled: !f.t1Neutral || !!f.t1Cu },
        { id: 'to-t3', label: '加入③号葡萄糖溶液', primary: !!(f.cooled && !f.t3Cu), disabled: !!f.t3Cu },
        { id: 'to-t4', label: '加入④号蔗糖溶液（对照）', primary: !!(f.cooled && f.t3Cu && !f.t4Cu), disabled: !!f.t4Cu }
      ];
      if (obj.uid === 'b_agnh3') return [
        { id: 'to-t2', label: '加入②号葡萄糖溶液', primary: !f.t2Ag, disabled: !!f.t2Ag },
        { id: 'to-t5', label: '加入⑤号蔗糖水解液', primary: !!(f.t2Ag && f.t5Neutral && !f.t5Ag), disabled: !f.cooled || !f.t5Neutral || !!f.t5Ag }
      ];
      if (isTube(obj)) return [{ id: 'to-bath', label: canPlace(S, obj) ? '放入水浴锅' : '放入水浴锅（当前阶段不可）', primary: canPlace(S, obj), disabled: !canPlace(S, obj) }];
      if (obj.uid === 'bath') {
        if (n === 0 && temp !== 65) out.push({ id: 'temp65', label: '调温至 65℃（银镜水浴）', primary: !!(f.brickTaken && !f.silverHeated && !f.silverTaken) });
        if (n === 0 && temp !== 80) out.push({ id: 'temp80', label: '调温至 80℃（水解/砖红）', primary: !f.brickTaken });
        if (n > 0) {
          if (f.t1Bath && f.t5Bath && !f.hydrolyzed) out.push({ id: 'hydrolyze', label: '水浴加热 5 min（水解）', primary: true });
          if (f.t1Bath && f.t3Bath && f.t4Bath && !f.brickHeated) out.push({ id: 'brickHeat', label: '80℃ 水浴加热（观察砖红色沉淀）', primary: true });
          if (f.t2Bath && f.t5Bath && !f.silverHeated) out.push({ id: 'silverHeat', label: '65℃ 水浴加热（银镜反应）', primary: true });
          var heatingNow = (f.t1Bath && f.t5Bath && !f.hydrolyzed) || (f.t1Bath && f.t3Bath && f.t4Bath && !f.brickHeated) || (f.t2Bath && f.t5Bath && !f.silverHeated);
          var lab = (f.brickHeated && !f.brickTaken) ? '取出①③④号并观察' : ((f.silverHeated && !f.silverTaken) ? '取出②⑤号并观察' : ((f.hydrolyzed && !f.cooled) ? '取出①⑤号并冷却' : '取出水浴中的试管'));
          out.push({ id: 'takeOut', label: lab, primary: !heatingNow });
        }
        return out;
      }
      if (obj.uid === 'rack') return [{ id: 'tidy', label: '整理台面（试管归位）', hint: '把试管放回五孔试管架、表面皿与试剂瓶归位；水浴中还有试管时先取出。' }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, b = K.obj(S, 'bath'), bd = b.data;
      if (id === 'tidy') {
        if (anyInBath(S) || slotsOf(b).length) return msg('水浴锅中还有试管：先选中水浴锅点“取出全部试管”并完成观察，再整理台面。', 'warn');
        ['t1', 't2', 't3', 't4', 't5', 'dish', 'b_iodine', 'b_agnh3', 'b_h2so4', 'b_naoh', 'b_cuoh2'].forEach(function (u) { var o = K.obj(S, u); if (o) K.home(o); });
        K.fx(S, 1.2);
        return msg('试管已放回五孔试管架，表面皿与试剂瓶归位。', 'ok');
      }
      if (obj.uid === 'bath') {
        if (id === 'temp65') {
          if ((bd.tubeCount || 0) > 0) return msg('请先取出水浴中的试管，再调温水浴。', 'warn');
          bd.temp = 65; delete bd.actualTemp; K.fx(S, 1.0);
          return msg('水浴温度调至 65℃：用于②号葡萄糖、⑤号蔗糖水解液的银镜反应（60~70℃ 水浴）。', 'ok');
        }
        if (id === 'temp80') {
          if ((bd.tubeCount || 0) > 0) return msg('请先取出水浴中的试管，再调温水浴。', 'warn');
          bd.temp = 80; delete bd.actualTemp; K.fx(S, 1.0);
          return msg('水浴温度调至 80℃：用于淀粉/蔗糖水解与 Cu(OH)₂ 受热检验。', 'ok');
        }
        if (id === 'hydrolyze') {
          if (f.hydrolyzed) return msg('①号、⑤号已经完成水浴水解。', '');
          if (!(f.t1Bath && f.t5Bath)) return msg('先把①号淀粉溶液、⑤号蔗糖溶液都放入 80℃ 水浴锅，再开始水浴加热。', 'warn');
          if (!bd.running || Number(bd.temp) !== 80) return msg('水浴锅需在 80℃ 恒温运行，才能进行酸催化水解。', 'warn');
          f.hydrolyzed = true; var th = K.nowSec();
          bd.tubeSlots = slotsOf(b).map(function (s) { return (s.uid === 't1' || s.uid === 't5') ? { uid: s.uid, color: HYDRO.slice() } : s; });
          ['t1', 't5'].forEach(function (u) {
            var d = K.obj(S, u).data; d.hydrolyzed = true; d.liquidColor = HYDRO.slice();
            ['liquidFrom', 'liquidAt', 'liquidDur'].forEach(function (k) { delete d[k]; });
          });
          K.fx(S, 3.2);
          return msg('80℃ 水浴加热 5 min：①号淀粉在稀硫酸催化下水解为葡萄糖；⑤号蔗糖水解为葡萄糖和果糖。', 'ok');
        }
        if (id === 'brickHeat') {
          if (f.brickHeated) return msg('①③④号已经完成 80℃ 水浴加热。', '');
          if (!(f.t1Bath && f.t3Bath && f.t4Bath)) return msg('先把①号水解液、③号葡萄糖、④号蔗糖三支试管都放入水浴锅，再开始水浴加热。', 'warn');
          if (!bd.running || Number(bd.temp) !== 80) return msg('Cu(OH)₂ 受热检验需 80℃ 水浴，请先确认水浴设定为 80℃。', 'warn');
          f.brickHeated = true; var tk = K.nowSec();
          bd.tubeSlots = slotsOf(b).map(function (s) {
            if (s.uid === 't1' || s.uid === 't3') return { uid: s.uid, color: CU_BLUE.slice(), turbid: true, turbidColor: CU_BLUE.slice(), precip: BRICK.slice(), precipAt: tk, precipDur: 2.3 };
            if (s.uid === 't4') return { uid: s.uid, color: CU_BLUE.slice(), turbid: true, turbidColor: CU_BLUE.slice() };
            return s;
          });
          ['t1', 't3'].forEach(function (u) {
            var d = K.obj(S, u).data; d.liquidColor = PALE.slice(); d.turbid = false; d.precip = BRICK.slice(); d.precipFrom = CU_BLUE.slice(); d.precipKind = 'brick'; d.precipAt = tk; d.precipDur = 2.3; d.swirlAt = tk; d.swirlDur = 1.8;
            ['liquidFrom', 'liquidAt', 'liquidDur', 'turbidAt', 'turbidDur', 'turbidColor', 'dissolveAt', 'dissolveDur'].forEach(function (k) { delete d[k]; });
          });
          var d4 = K.obj(S, 't4').data; d4.liquidColor = CU_BLUE.slice(); d4.turbid = true; d4.turbidColor = CU_BLUE.slice(); d4.precip = null; delete d4.precipAt; delete d4.precipDur; delete d4.precipKind;
          K.fx(S, 3.2);
          return msg('80℃ 水浴加热：①号水解液、③号葡萄糖溶液的蓝色悬浊液逐渐出现砖红色 Cu₂O 沉淀；④号蔗糖溶液仍为蓝色，无砖红色沉淀（蔗糖是非还原糖）。', 'ok');
        }
        if (id === 'silverHeat') {
          if (f.silverHeated) return msg('②号、⑤号已经完成 65℃ 水浴加热。', '');
          if (!(f.t2Bath && f.t5Bath)) return msg('先把②号葡萄糖溶液、⑤号蔗糖水解液都放入 65℃ 水浴锅，再开始水浴加热。', 'warn');
          if (!bd.running || Number(bd.temp) !== 65) return msg('银镜反应需 60~70℃ 水浴：先把水浴温度调至 65℃。', 'warn');
          f.silverHeated = true; var ts = K.nowSec();
          bd.tubeSlots = slotsOf(b).map(function (s) { return (s.uid === 't2' || s.uid === 't5') ? { uid: s.uid, color: SILVER.slice(), silver: true, silverAt: ts, silverDur: 2.8 } : s; });
          ['t2', 't5'].forEach(function (u) {
            var d = K.obj(S, u).data; d.liquidColor = SILVER.slice(); d.silver = true; d.silverAt = ts; d.silverDur = 2.8; d.swirlAt = ts; d.swirlDur = 1.6;
            ['liquidFrom', 'liquidAt', 'liquidDur', 'silverFrom'].forEach(function (k) { delete d[k]; });
          });
          K.fx(S, 3.4);
          return msg('65℃ 水浴加热：②号葡萄糖、⑤号蔗糖水解液（已中和）的管壁上都逐渐附着一层光亮银镜。', 'ok');
        }
        if (id === 'takeOut') {
          if (!anyInBath(S) && !slotsOf(b).length) return msg('水浴锅中目前没有试管。', '');
          if (f.brickHeated && !f.brickTaken) {
            removeFromBath(S); f.brickTaken = true; K.fx(S, 2.0);
            return msg('取出①号、③号、④号试管观察：①号、③号管底出现砖红色沉淀；④号仍为蓝色悬浊液、无砖红色沉淀——蔗糖是非还原糖。', 'ok');
          }
          if (f.silverHeated && !f.silverTaken) {
            removeFromBath(S); f.silverTaken = true; K.fx(S, 2.0);
            return msg('取出②号、⑤号试管观察：两管内壁均附着一层光亮银镜——葡萄糖和水解后的蔗糖（葡萄糖、果糖）都是还原糖。', 'ok');
          }
          if (f.hydrolyzed && !f.cooled) {
            removeFromBath(S); f.cooled = true; K.fx(S, 1.5);
            return msg('取出①号、⑤号试管并冷却至室温：①号淀粉、⑤号蔗糖均已水解；接着向①号滴碘水检验水解是否完全。', 'ok');
          }
          removeFromBath(S); K.fx(S, 1.0);
          return msg('已取出水浴中的试管；本阶段加热尚未完成。', '');
        }
        return null;
      }
      if (isTube(obj) && id === 'to-bath') return placeTubeInBath(S, obj);
      if (isReagent(obj)) {
        if (id === 'to-dish') return applyReagent(S, obj, K.obj(S, 'dish'));
        var map = { 'to-t1': 't1', 'to-t2': 't2', 'to-t3': 't3', 'to-t4': 't4', 'to-t5': 't5' };
        if (map[id]) return applyReagent(S, obj, K.obj(S, map[id]));
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var f = S.flags;
      if (dst.uid === 'rack' && isTube(src)) {
        if (src.hidden) return { handled: true, msg: '该试管在水浴锅中，请先选中水浴锅取出试管。', tone: 'warn' };
        K.home(src); return { handled: true, msg: '已把' + src.label + '放回五孔试管架。', tone: '' };
      }
      if (dst.model === 'waterBath' && isTube(src)) { var r = placeTubeInBath(S, src); return { handled: true, msg: r.msg, tone: r.tone || '' }; }
      if ((dst.model === 'testTube' || dst.model === 'sampleDish') && isReagent(src)) {
        if (isTube(dst) && dst.hidden) { K.home(src); return { handled: true, msg: '试管在水浴锅中，要滴加试剂请先取出试管。', tone: 'warn' }; }
        var q = applyReagent(S, src, dst); return { handled: true, msg: q.msg, tone: q.tone || '' };
      }
      if (dst.model === 'waterBath' && isReagent(src)) { K.home(src); return { handled: true, msg: '水浴锅内是整支试管，不能直接向水浴锅滴加试剂；请先用动作按钮滴入对应试管，或取出试管后再滴加。', tone: 'warn' }; }
      if (isTube(src) && isTube(dst)) { K.home(src); return { handled: true, msg: '不能把一支试管倒进另一支试管；请把试剂分别滴入对应编号的试管，或把整支试管放入水浴。', tone: 'warn' }; }
      if (isTube(src)) { K.home(src); return { handled: true, msg: '试管只能放回试管架或放入水浴锅，不能倒在其他物件上。', tone: 'warn' }; }
      if (isReagent(src)) { K.home(src); return { handled: true, msg: '试剂只能滴入对应编号的试管或表面皿。', tone: 'warn' }; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, b = K.obj(S, 'bath');
      if (obj.uid === 't1') return f.brickTaken ? '砖红色 Cu₂O↓' : (f.t1Neutral ? '已中和水解液' : (f.t1Iodine ? '水解液（碘检不变蓝）' : (f.hydrolyzed ? '已水解' : (f.t1Acid ? '淀粉 + 稀硫酸' : '淀粉溶液'))));
      if (obj.uid === 't2') return f.silverTaken ? '管壁银镜' : (f.t2Ag ? '葡萄糖 + 银氨溶液' : '葡萄糖溶液');
      if (obj.uid === 't3') return f.brickTaken ? '砖红色 Cu₂O↓' : (f.t3Cu ? '蓝色 Cu(OH)₂ 悬浊液' : '葡萄糖溶液');
      if (obj.uid === 't4') return f.brickTaken ? '蓝色·无砖红色沉淀' : (f.t4Cu ? '蓝色 Cu(OH)₂ 悬浊液' : '蔗糖溶液');
      if (obj.uid === 't5') return f.silverTaken ? '管壁银镜' : (f.t5Ag ? '水解液 + 银氨溶液' : (f.t5Neutral ? '水解液（已中和）' : (f.hydrolyzed ? '蔗糖水解液' : (f.t5Acid ? '蔗糖 + 稀硫酸' : '蔗糖溶液'))));
      if (obj.uid === 'dish') return f.dishIodine ? '淀粉遇碘变深蓝' : '淀粉溶液';
      if (obj.uid === 'bath') {
        var phase = (f.hydrolyzed && !f.cooled) ? '水解中' : ((f.brickHeated && !f.brickTaken) ? '砖红检验中' : ((f.silverHeated && !f.silverTaken) ? '银镜反应中' : '恒温'));
        return Number(b.data.temp) + '℃ ' + phase + ' · ' + (b.data.tubeCount || 0) + ' 支试管';
      }
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [], b = K.obj(S, 'bath');
      if (f.dishIodine) out.push({ uid: 'dish', text: '淀粉溶液遇碘变深蓝色 · 淀粉–碘包合物', tone: 'ok' });
      if (f.hydrolyzed && !f.cooled) out.push({ uid: 'bath', text: '80℃ 水浴 5 min · ①⑤酸催化水解', tone: 'ok' });
      if (f.t1Iodine && !f.brickTaken) out.push({ uid: 't1', text: '水解液滴碘水不变蓝 · 淀粉已完全水解', tone: 'ok' });
      if (f.brickHeated && !f.brickTaken) out.push({ uid: 'bath', text: '80℃ 水浴：①③管底出现砖红色 Cu₂O↓；④号仍为蓝色', tone: 'ok' });
      if (f.brickTaken) {
        out.push({ uid: 't1', text: '水解液中和后与新制 Cu(OH)₂ 共热 → 砖红色 Cu₂O↓', tone: 'ok' });
        out.push({ uid: 't3', text: '葡萄糖溶液与新制 Cu(OH)₂ 共热 → 砖红色 Cu₂O↓', tone: 'ok' });
        out.push({ uid: 't4', text: '仍为蓝色悬浊液，无砖红色沉淀 · 蔗糖是非还原糖', tone: 'ok' });
      }
      if (f.silverHeated && !f.silverTaken) out.push({ uid: 'bath', text: '65℃ 水浴：②⑤管壁附着光亮银镜', tone: 'ok' });
      if (f.silverTaken) {
        out.push({ uid: 't2', text: '管壁析出光亮银镜 · 葡萄糖是还原糖', tone: 'ok' });
        out.push({ uid: 't5', text: '水解液中和后水浴 → 管壁光亮银镜 · 蔗糖水解生成还原糖', tone: 'ok' });
      }
      if (f.silverTaken && f.brickTaken && f.dishIodine) out.push({ uid: 'rack', text: '糖类性质检验完成：淀粉水解得葡萄糖；蔗糖是非还原糖，水解后为还原糖', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, b = K.obj(S, 'bath');
      return [
        { label: '表面皿（淀粉 + 碘水）', value: f.dishIodine ? '深蓝色（淀粉–碘包合物）' : '无色淀粉溶液，待滴碘水' },
        { label: '①号试管（淀粉水解）', value: f.brickTaken ? '碘水不变蓝；加 Cu(OH)₂ 共热 → 砖红色 Cu₂O↓' : (f.t1Iodine ? '碘水不变蓝（淀粉已完全水解）' : (f.hydrolyzed ? '已水解，待冷却检验' : '淀粉溶液，待加稀硫酸水解')) },
        { label: '②号试管（葡萄糖银镜）', value: f.silverTaken ? '管壁附着光亮银镜' : (f.t2Ag ? '已加银氨溶液，待 65℃ 水浴' : '葡萄糖溶液，待加银氨溶液') },
        { label: '③号试管（葡萄糖 + Cu(OH)₂）', value: f.brickTaken ? '蓝色悬浊液 → 砖红色 Cu₂O↓' : (f.t3Cu ? '蓝色 Cu(OH)₂ 悬浊液，待 80℃ 水浴' : '葡萄糖溶液，待加新制 Cu(OH)₂') },
        { label: '④号试管（蔗糖对照）', value: f.brickTaken ? '仍为蓝色，无砖红色沉淀（非还原糖）' : (f.t4Cu ? '蓝色 Cu(OH)₂ 悬浊液，待水浴' : '蔗糖溶液，待加新制 Cu(OH)₂') },
        { label: '⑤号试管（蔗糖水解液）', value: f.silverTaken ? '水解液中和后水浴 → 管壁光亮银镜' : (f.t5Ag ? '已加银氨溶液，待 65℃ 水浴' : (f.hydrolyzed ? '已水解，待中和/加银氨溶液' : '蔗糖溶液，待加稀硫酸水解')) },
        { label: '水浴锅', value: String(b.data.temp) + '℃ ' + (b.data.running ? '恒温运行' : '待机') + ' · ' + (b.data.tubeCount || 0) + ' 支试管' },
        { label: '关键原理', value: '淀粉遇碘变蓝；葡萄糖含醛基，是还原糖；蔗糖是非还原糖，水解生成葡萄糖和果糖，水解液中和后具有还原性。' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.dishIodine && f.t1Acid && f.t5Acid && f.hydrolyzed && f.cooled && f.t1Iodine && f.t1Neutral && f.t1Cu && f.t3Cu && f.t4Cu && f.brickHeated && f.brickTaken && f.t2Ag && f.t5Neutral && f.t5Ag && f.silverHeated && f.silverTaken)) return null;
      return {
        ok: true,
        title: '糖类的性质 · 淀粉、葡萄糖与蔗糖',
        lines: [
          '① 淀粉的检验：表面皿中淀粉溶液遇碘水变深蓝色，是淀粉的特征反应（淀粉–碘包合物）。',
          '② 淀粉的水解：①号淀粉溶液加稀硫酸，在 80℃ 水浴中加热水解；水解液冷却后滴碘水不显蓝色，说明淀粉已完全水解。',
          '③ 淀粉水解产物的检验：水解液必须先加 NaOH 中和稀硫酸至碱性，再加新制 Cu(OH)₂ 悬浊液并加热，蓝色悬浊液变为砖红色 Cu₂O 沉淀，说明水解生成了葡萄糖（还原糖）。',
          '④ 葡萄糖的银镜反应：②号葡萄糖溶液加银氨溶液，在 65℃ 水浴中加热，管壁析出光亮银镜；葡萄糖含醛基，被银氨溶液氧化为葡萄糖酸铵。',
          '⑤ 葡萄糖与新制 Cu(OH)₂ 的反应：③号葡萄糖溶液中加入新制 Cu(OH)₂，80℃ 水浴加热，蓝色悬浊液变为砖红色 Cu₂O 沉淀。',
          '⑥ 蔗糖对照：④号蔗糖溶液与新制 Cu(OH)₂ 共热仍为蓝色、无砖红色沉淀，说明蔗糖是非还原糖；⑤号蔗糖溶液经稀硫酸水解、NaOH 中和后，加银氨溶液水浴加热，管壁出现光亮银镜，说明蔗糖水解生成了葡萄糖和果糖（还原糖）。',
          '⑦ 结论：检验淀粉水解产物前必须先中和硫酸至碱性；碘水可检验淀粉是否水解完全；葡萄糖是还原糖，蔗糖是非还原糖，蔗糖水解后的产物具有还原性。',
          '关键方程式：淀粉水解 (C₆H₁₀O₅)ₙ + nH₂O —稀硫酸、Δ→ nC₆H₁₂O₆（葡萄糖）；蔗糖水解 C₁₂H₂₂O₁₁ + H₂O —稀硫酸、Δ→ C₆H₁₂O₆（葡萄糖）+ C₆H₁₂O₆（果糖）。'
        ],
        exp: '糖类的性质（淀粉、葡萄糖、蔗糖）',
        sum: '淀粉遇碘变深蓝色；①⑤加稀硫酸 80℃ 水浴水解，①冷却后滴碘水不变蓝（完全水解）；①加 NaOH 中和后与新制 Cu(OH)₂ 共热生成砖红色 Cu₂O 沉淀；③葡萄糖与新制 Cu(OH)₂ 共热也生成砖红色沉淀；④蔗糖与 Cu(OH)₂ 共热无砖红色沉淀（蔗糖是非还原糖）；②葡萄糖加银氨溶液、⑤蔗糖水解液中和后加银氨溶液，65℃ 水浴均析出光亮银镜，说明蔗糖水解生成了葡萄糖和果糖（还原糖）。'
      };
    }
  });
})();
