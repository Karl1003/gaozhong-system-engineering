
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var PHENOL = [238, 234, 226], ACET = [230, 238, 240], ETHANOL = [226, 238, 242], ACID = [232, 238, 240];
  var WHITE = [244, 243, 236], MILKY = [248, 247, 242], PALE = [232, 224, 196], PURPLE = [132, 62, 158], SILVER = [232, 238, 242];
  var CU_BLUE = [92, 164, 222], BRICK = [190, 74, 42], LITMUS_RED = [208, 72, 76], LITMUS_PALE = [196, 152, 204], CLEAR_ETH = [226, 238, 242], WARM_PALE = [232, 240, 242];
  var TUBE_NAME = { t1: '①号', t2: '②号', t3: '③号', t4: '④号', t5: '⑤号', t6: '⑥号' };

  function isReagent(src) { return src && (src.model === 'reagentBottle' || src.model === 'dropperBottle'); }
  function isTube(o) { return o && o.model === 'testTube'; }
  function slotsOf(bath) { return Array.isArray(bath.data.tubeSlots) ? bath.data.tubeSlots : []; }
  function clearBath(bath) {
    bath.data.tubeSlots = []; bath.data.tubeCount = 0; bath.data.noTubes = true;
    ['tubeColor', 'tubeColorFrom', 'tubeColorAt', 'tubeColorDur', 'turbid', 'turbidAt', 'turbidDur', 'turbidColor'].forEach(function (k) { delete bath.data[k]; });
  }
  function anyInBath(S) { var f = S.flags; return !!(f.t3Bath || f.t4Bath); }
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

  function addSodium(S, src) {
    var f = S.flags, na = K.obj(S, 'na_piece'), d = K.obj(S, 't6').data;
    if (f.naAdded) return msg('⑥号乙醇中已经加入金属钠并反应完毕。', '');
    if (!src || src.uid !== 'na_piece') return msg('请把金属钠小块加入⑥号乙醇。', 'warn');
    f.naAdded = true; var t = K.nowSec();
    d.metal = 'na'; d.metalDissolveAt = t; d.metalDissolveDur = 2.8; d.gas = true; d.gasIntensity = 1.35; d.gasAt = t; d.gasDur = 3.8; d.foam = false;
    d.liquidColor = CLEAR_ETH.slice(); d.swirlAt = t; d.swirlDur = 1.8; d.level = 0.38;
    ['liquidFrom', 'liquidAt', 'liquidDur'].forEach(function (k) { delete d[k]; });
    na.hidden = true; na.x = K.obj(S, 't6').x; na.z = K.obj(S, 't6').z;
    K.fx(S, 3.4);
    return msg('把一小块用滤纸吸干煤油的金属钠放入⑥号乙醇中：钠块表面产生大量气泡并逐渐变小消失，溶液保持澄清——2CH₃CH₂OH + 2Na → 2CH₃CH₂ONa + H₂↑。', 'ok');
  }

  function applyReagent(S, src, dst) {
    var f = S.flags, d = dst.data;
    if (!isTube(dst)) return msg('试剂只能滴入对应编号的试管。', 'warn');
    if (dst.hidden) return msg('试管在水浴锅中，要滴加试剂请先取出试管。', 'warn');
    if (src.uid === 'b_phenol') return msg('苯酚溶液已分别取在①号、②号试管中；请直接向对应试管滴加溴水或 FeCl₃ 溶液。', 'warn');
    if (src.uid === 'b_ethanol') return msg('⑥号试管已装有乙醇；乙醇不用于滴加，请把金属钠小块放入⑥号乙醇。', 'warn');
    if (src.uid === 'b_bromine') {
      if (dst.uid !== 't1') return msg(dst.uid === 't2' ? '②号苯酚溶液用于 FeCl₃ 显色；溴水检验苯酚请滴到①号试管。' : '溴水只用于①号苯酚溶液的检验（生成白色沉淀）。', 'warn');
      if (f.t1Bromine) return msg('①号已经滴入溴水，白色沉淀已生成；溴水不宜过量。', '');
      f.t1Bromine = true; var t1 = K.nowSec();
      K.tint(d, 'liquid', PALE, 1.4); d.precip = WHITE.slice(); d.precipAt = t1; d.precipDur = 1.6; d.turbid = true; d.turbidColor = MILKY.slice(); d.turbidAt = t1; d.turbidDur = 1.5;
      K.lvl(d, 0.34, 0.5); d.swirlAt = t1; d.swirlDur = 1.4; src.data.dripAt = t1; K.home(src); K.fx(S, 2.6);
      return msg('①号苯酚溶液逐滴加入溴水：立即生成白色沉淀（2,4,6-三溴苯酚），说明苯酚分子中酚羟基使苯环邻、对位上的氢更活泼；溴水不宜过量。', 'ok');
    }
    if (src.uid === 'b_fecl3') {
      if (dst.uid !== 't2') return msg(dst.uid === 't1' ? '①号苯酚已经用溴水检验生成白色沉淀；FeCl₃ 显色请滴到②号苯酚溶液。' : 'FeCl₃ 溶液只滴入②号苯酚溶液（显紫色），不要滴到其他试管。', 'warn');
      if (f.t2Fe) return msg('②号已经滴入 FeCl₃ 溶液，溶液显紫色。', '');
      f.t2Fe = true; var t2 = K.nowSec();
      K.tint(d, 'liquid', PURPLE, 1.6); d.swirlAt = t2; d.swirlDur = 1.5; src.data.dripAt = t2; K.home(src); K.fx(S, 2.4);
      return msg('②号苯酚溶液滴加 FeCl₃ 溶液：溶液立即显紫色——Fe³⁺ 与苯酚形成紫色配合物，这是苯酚的特征显色反应。', 'ok');
    }
    if (src.uid === 'b_agnh3') {
      if (dst.uid !== 't3') return msg(dst.uid === 't4' ? '③号乙醛做银镜反应，④号乙醛用新制 Cu(OH)₂ 检验；银氨溶液请滴到③号试管。' : '银氨溶液只滴入③号乙醛溶液做银镜反应。', 'warn');
      if (f.t3Ag) return msg('③号已经加入银氨溶液。', '');
      f.t3Ag = true; var t3 = K.nowSec();
      K.tint(d, 'liquid', SILVER, 1.0); d.swirlAt = t3; d.swirlDur = 1.5; K.lvl(d, 0.36, 0.5); src.data.dripAt = t3; K.home(src); K.fx(S, 2.0);
      return msg('向③号乙醛溶液加入银氨溶液（现配、避光），振荡混匀：溶液澄清，尚未水浴加热，暂不出现银镜。', 'ok');
    }
    if (src.uid === 'b_cuoh2') {
      if (dst.uid !== 't4') return msg(dst.uid === 't3' ? '③号乙醛用银氨溶液做银镜反应；新制 Cu(OH)₂ 请滴到④号乙醛溶液。' : '新制 Cu(OH)₂ 悬浊液只加入④号乙醛溶液。', 'warn');
      if (!f.t3Ag) return msg('先用③号乙醛溶液完成银镜检验（滴加银氨溶液），再向④号加新制 Cu(OH)₂ 悬浊液。', 'warn');
      if (f.t4Cu) return msg('④号已经加入新制 Cu(OH)₂ 悬浊液。', '');
      f.t4Cu = true; var t4 = K.nowSec();
      K.tint(d, 'liquid', CU_BLUE, 1.4); d.turbid = true; d.turbidColor = CU_BLUE.slice(); d.turbidAt = t4; d.turbidDur = 1.4;
      K.lvl(d, 0.42, 0.6); d.swirlAt = t4; d.swirlDur = 1.4; K.home(src); K.fx(S, 2.4);
      return msg('向④号乙醛溶液加入新制 Cu(OH)₂ 悬浊液：形成蓝色悬浊液，待 80℃ 水浴加热检验醛基。', 'ok');
    }
    if (src.uid === 'b_litmus') {
      if (dst.uid !== 't5') return msg('石蕊试液只滴入⑤号乙酸溶液，用于检验乙酸的酸性。', 'warn');
      if (f.t5Na2co3) return msg('⑤号已经加入饱和 Na₂CO₃ 溶液，溶液偏碱性，不能再用于石蕊检验乙酸酸性。', 'warn');
      if (f.t5Litmus) return msg('⑤号乙酸溶液已经滴入石蕊试液，溶液变红。', '');
      f.t5Litmus = true; var t5 = K.nowSec();
      K.tint(d, 'liquid', LITMUS_RED, 1.4); d.swirlAt = t5; d.swirlDur = 1.2; src.data.dripAt = t5; K.home(src); K.fx(S, 2.0);
      return msg('⑤号乙酸溶液滴入紫色石蕊试液：溶液变红色，说明乙酸显酸性（CH₃COOH ⇌ CH₃COO⁻ + H⁺）。', 'ok');
    }
    if (src.uid === 'b_na2co3') {
      if (dst.uid !== 't5') return msg('饱和 Na₂CO₃ 溶液只加入⑤号乙酸溶液，用于比较乙酸与碳酸的酸性强弱。', 'warn');
      if (!f.t5Litmus) return msg('先向⑤号乙酸溶液滴入石蕊试液检验酸性，再加入饱和 Na₂CO₃ 溶液，观察气泡并比较乙酸与碳酸的酸性强弱。', 'warn');
      if (f.t5Na2co3) return msg('⑤号乙酸溶液已经加入饱和 Na₂CO₃ 溶液，气泡已产生。', '');
      f.t5Na2co3 = true; var t6 = K.nowSec();
      K.tint(d, 'liquid', LITMUS_PALE, 1.4); d.gas = true; d.gasIntensity = 1.55; d.gasAt = t6; d.gasDur = 3.6; d.foam = false; d.swirlAt = t6; d.swirlDur = 1.8; K.home(src); K.fx(S, 2.8);
      return msg('向⑤号乙酸溶液加入饱和 Na₂CO₃ 溶液：产生大量气泡（CO₂），说明乙酸的酸性比碳酸强：2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑。', 'ok');
    }
    return msg('这瓶试剂不参与常见官能团的检验实验。', 'warn');
  }

  function placeBlockReason(S, tube) {
    var f = S.flags, b = K.obj(S, 'bath'), bd = b.data, uid = tube.uid, temp = Number(bd.temp), nm = TUBE_NAME[uid] || tube.label;
    if (!bd.running) return '水浴锅没有运行：先确认水浴设定温度并通电恒温。';
    if (f[uid + 'Bath']) return nm + '已经在水浴锅中。';
    if (f.silverHeated && !f.silverTaken) return '正在 65℃ 水浴加热银镜反应，不能继续放入试管；加热完成后取出③号观察。';
    if (f.brickHeated && !f.brickTaken) return '正在 80℃ 水浴加热 Cu(OH)₂ 检验，不能继续放入试管；加热完成后取出④号观察。';
    if (f.brickTaken) return '水浴加热已完成；请整理台面并记录。';
    if (!f.silverTaken) {
      if (uid !== 't3') return uid === 't4' ? '先完成③号乙醛的银镜反应，再把④号乙醛溶液放入 80℃ 水浴检验醛基。' : '本阶段只把③号乙醛溶液放入 65℃ 水浴做银镜反应。';
      if (!f.t3Ag) return '③号先加银氨溶液，再放入 65℃ 水浴。';
      if (temp !== 65) return '银镜反应需 60~70℃ 水浴：先选中水浴锅点“调温至 65℃”。';
      return '';
    }
    if (uid === 't4') {
      if (!f.t4Cu) return '④号先加新制 Cu(OH)₂ 悬浊液，再放入 80℃ 水浴。';
      if (temp !== 80) return 'Cu(OH)₂ 受热检验需 80℃ 水浴：先选中水浴锅点“调温至 80℃”。';
      return '';
    }
    return '银镜反应已完成；本阶段只把④号乙醛溶液放入 80℃ 水浴检验醛基。';
  }
  function canPlace(S, tube) { return placeBlockReason(S, tube) === ''; }

  function placeTubeInBath(S, tube) {
    var f = S.flags, reason = placeBlockReason(S, tube);
    if (reason) { K.home(tube); return msg(reason, 'warn'); }
    putInBath(S, tube);
    if (tube.uid === 't3') return msg('已把③号乙醛溶液放入 65℃ 水浴。选中水浴锅点“65℃ 水浴加热（银镜反应）”。', 'ok');
    return msg('已把④号乙醛溶液放入 80℃ 水浴。选中水浴锅点“80℃ 水浴加热（砖红沉淀）”。', 'ok');
  }

  K.add({
    id: 'chem-functional-groups', station: 'bench', subject: 'chem', title: '有机化合物中常见官能团的检验（苯酚·醛基·羧基·羟基）',
    goal: '用六支试管、四孔与三孔试管架、恒温水浴锅和金属钠小块完成：苯酚遇溴水生成白色沉淀、遇 FeCl₃ 溶液显紫色；乙醛发生银镜反应、与新制 Cu(OH)₂ 共热生成砖红色 Cu₂O 沉淀；乙酸使石蕊变红、与饱和 Na₂CO₃ 溶液反应放出 CO₂；乙醇与金属钠反应放出 H₂，掌握常见官能团的检验方法与现象。',
    note: [
      '①号试管（苯酚 + 溴水）：2 mL 苯酚溶液，逐滴加入溴水至白色沉淀明显，生成 2,4,6-三溴苯酚白色沉淀；溴水不宜过量。',
      '②号试管（苯酚 + FeCl₃）：2 mL 苯酚溶液，滴加 FeCl₃ 溶液，溶液显紫色（Fe³⁺ 与苯酚形成紫色配合物）。',
      '③号试管（乙醛银镜）：2 mL 乙醛溶液，加银氨溶液后放入 65℃ 水浴，管壁逐渐附着一层光亮银镜。',
      '④号试管（乙醛 + Cu(OH)₂）：2 mL 乙醛溶液，加新制 Cu(OH)₂ 悬浊液，调水浴至 80℃ 加热，蓝色悬浊液变为砖红色 Cu₂O 沉淀。',
      '⑤号试管（乙酸）：2 mL 乙酸溶液，先滴入石蕊试液变红；再加饱和 Na₂CO₃ 溶液，产生大量气泡（CO₂），说明乙酸酸性强于碳酸。',
      '⑥号试管（乙醇 + 钠）：3 mL 乙醇（95%），放入一小块用滤纸吸干煤油的金属钠，钠块溶解并产生大量气泡（H₂），溶液保持澄清。',
      '水浴锅初始 65℃ 恒温，完成③号银镜反应并取出后调至 80℃ 做④号 Cu(OH)₂ 检验；金属钠保存在煤油中，用镊子取用、滤纸吸干煤油，取用量要少，剩余钠放回煤油瓶，不能丢入水槽。'
    ],
    safety: [
      '苯酚有毒、有腐蚀性，沾到皮肤立即用大量水冲洗并用酒精擦洗；含苯酚废液倒入有机废液桶。',
      '溴水有腐蚀性和刺激性，取用小心、避免接触皮肤与眼睛；检验苯酚时逐滴加入，不宜过量。',
      '乙醛易挥发、易燃，远离明火；银氨溶液必须现用现配、避光保存，只能水浴加热，废液及时处理。',
      '新制 Cu(OH)₂ 悬浊液须现配现用，含 Cu²⁺ 的废液单独回收，不能直接排入下水道。',
      '金属钠遇水剧烈反应：用镊子取用并用滤纸吸干煤油，取用量要少；不能与水、酸接触，剩余钠放回煤油瓶。',
      '试管水浴加热时管口不要对着人；从水浴取出的试管用试管夹夹持并自然冷却。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'rackA', model: 'testTubeRack', label: '四孔试管架（①—④号）', x: -0.44, z: -0.06, fixed: true, data: { holes: 4 } });
      K.mk(S, { uid: 'rackB', model: 'testTubeRack', label: '三孔试管架（⑤⑥号）', x: 0.00, z: -0.06, fixed: true, data: { holes: 3 } });
      K.mk(S, { uid: 't1', model: 'testTube', label: '①号 苯酚溶液（溴水检验）', x: -0.575, z: -0.06, data: { level: 0.32, liquidColor: PHENOL.slice(), precip: null } });
      K.mk(S, { uid: 't2', model: 'testTube', label: '②号 苯酚溶液（FeCl₃ 显色）', x: -0.485, z: -0.06, data: { level: 0.32, liquidColor: PHENOL.slice(), precip: null } });
      K.mk(S, { uid: 't3', model: 'testTube', label: '③号 乙醛溶液（银镜反应）', x: -0.395, z: -0.06, data: { level: 0.32, liquidColor: ACET.slice(), precip: null } });
      K.mk(S, { uid: 't4', model: 'testTube', label: '④号 乙醛溶液（Cu(OH)₂ 检验）', x: -0.305, z: -0.06, data: { level: 0.32, liquidColor: ACET.slice(), precip: null } });
      K.mk(S, { uid: 't5', model: 'testTube', label: '⑤号 乙酸溶液（酸性检验）', x: -0.09, z: -0.06, data: { level: 0.34, liquidColor: ACID.slice(), precip: null } });
      K.mk(S, { uid: 't6', model: 'testTube', label: '⑥号 乙醇（羟基检验）', x: 0.00, z: -0.06, data: { level: 0.38, liquidColor: ETHANOL.slice(), precip: null } });
      K.mk(S, { uid: 'bath', model: 'waterBath', label: '恒温水浴锅（65℃）', x: 0.42, z: -0.06, fixed: true, data: { running: true, temp: 65, noTubes: true, tubeCount: 0, bubbles: false, tubeSlots: [] } });
      K.mk(S, { uid: 'b_bromine', model: 'dropperBottle', label: '溴水（棕色滴瓶）', x: -0.58, z: -0.27, data: { color: [196, 110, 44], glass: 'amber', level: 0.62, tagColor: [188, 104, 40] } });
      K.mk(S, { uid: 'b_phenol', model: 'dropperBottle', label: '苯酚溶液（2%）', x: -0.45, z: -0.27, data: { color: [238, 234, 226], glass: 'clear', level: 0.62, tagColor: [150, 136, 116] } });
      K.mk(S, { uid: 'b_acetaldehyde', model: 'dropperBottle', label: '乙醛溶液（10%）', x: -0.32, z: -0.27, data: { color: [230, 238, 240], glass: 'clear', level: 0.58, tagColor: [128, 150, 164] } });
      K.mk(S, { uid: 'b_fecl3', model: 'reagentBottle', label: 'FeCl₃ 溶液（0.1 mol·L⁻¹）', x: -0.19, z: -0.27, data: { color: [232, 196, 92], glass: 'clear', level: 0.70, cap: [182, 126, 48], tagColor: [186, 144, 42] } });
      K.mk(S, { uid: 'b_litmus', model: 'dropperBottle', label: '石蕊试液', x: -0.06, z: -0.27, data: { color: [132, 84, 168], glass: 'clear', level: 0.56, tagColor: [120, 84, 156] } });
      K.mk(S, { uid: 'b_agnh3', model: 'dropperBottle', label: '银氨溶液（现配·避光）', x: 0.07, z: -0.27, data: { color: [226, 238, 242], glass: 'amber', level: 0.58, tagColor: [150, 130, 86] } });
      K.mk(S, { uid: 'b_cuoh2', model: 'reagentBottle', label: '新制 Cu(OH)₂ 悬浊液', x: 0.20, z: -0.27, data: { color: CU_BLUE, glass: 'clear', level: 0.66, cap: [56, 116, 178], tagColor: [62, 132, 190] } });
      K.mk(S, { uid: 'b_na2co3', model: 'reagentBottle', label: '饱和 Na₂CO₃ 溶液', x: 0.33, z: -0.27, data: { color: [214, 232, 238], glass: 'clear', level: 0.72, cap: [90, 150, 130], tagColor: [72, 132, 110] } });
      K.mk(S, { uid: 'b_ethanol', model: 'reagentBottle', label: '乙醇（95%）', x: 0.46, z: -0.27, data: { color: [228, 238, 242], glass: 'clear', level: 0.68, cap: [182, 126, 48], tagColor: [110, 120, 132] } });
      K.mk(S, { uid: 'na_piece', model: 'sodiumPiece', label: '金属钠（小块·滤纸吸干）', x: -0.50, z: 0.17, data: {} });
      S.flags = { t1Bromine: false, t2Fe: false, t3Ag: false, t4Cu: false, t5Litmus: false, t5Na2co3: false, naAdded: false, t3Bath: false, t4Bath: false, silverHeated: false, silverTaken: false, brickHeated: false, brickTaken: false };
    },
    steps: [
      { text: '向①号苯酚溶液逐滴加入溴水，观察白色沉淀', hint: '把溴水滴瓶拖到①号试管（或选中溴水滴瓶点“滴入①号”）；逐滴加入至白色沉淀明显，溴水不宜过量。', target: function (S) { return S.flags.t1Bromine ? null : 'b_bromine'; }, done: function (S) { return !!S.flags.t1Bromine; } },
      { text: '向②号苯酚溶液滴加 FeCl₃ 溶液，观察溶液显紫色', hint: '把 FeCl₃ 溶液瓶拖到②号试管（或选中试剂瓶点“滴入②号”）；溶液立即显紫色。', target: function (S) { return S.flags.t2Fe ? null : 'b_fecl3'; }, done: function (S) { return !!S.flags.t2Fe; } },
      { text: '向③号乙醛溶液加入银氨溶液，振荡混匀（暂不加热）', hint: '把银氨溶液滴瓶拖到③号试管（或选中滴瓶点“滴入③号”）；溶液澄清，暂不出现银镜。', target: function (S) { return S.flags.t3Ag ? null : 'b_agnh3'; }, done: function (S) { return !!S.flags.t3Ag; } },
      { text: '把③号放入 65℃ 水浴加热，观察管壁银镜并取出', hint: '把③号拖入水浴锅（或选中③号点“放入水浴锅”），选中水浴锅点“65℃ 水浴加热（银镜反应）”，银镜形成后点“取出③号并观察银镜”。', target: function (S) { var f = S.flags; if (f.silverTaken) return null; return f.t3Bath ? 'bath' : 't3'; }, done: function (S) { return !!S.flags.silverTaken; } },
      { text: '向④号乙醛溶液加入新制 Cu(OH)₂ 悬浊液，形成蓝色悬浊液', hint: '把新制 Cu(OH)₂ 悬浊液瓶拖到④号试管（或选中试剂瓶点“滴入④号”）；蓝色悬浊液待 80℃ 水浴加热。', target: function (S) { return S.flags.t4Cu ? null : 'b_cuoh2'; }, done: function (S) { return !!S.flags.t4Cu; } },
      { text: '水浴调至 80℃，把④号放入水浴加热，观察砖红色沉淀并取出', hint: '先选中水浴锅点“调温至 80℃（Cu(OH)₂ 检验）”，再把④号拖入水浴锅，点“80℃ 水浴加热（砖红沉淀）”，砖红色沉淀出现后点“取出④号并观察”。', target: function (S) { var f = S.flags, b = K.obj(S, 'bath'); if (f.brickTaken) return null; if (!f.t4Cu) return 'b_cuoh2'; if (Number(b.data.temp) !== 80) return 'bath'; return f.t4Bath ? 'bath' : 't4'; }, done: function (S) { return !!S.flags.brickTaken; } },
      { text: '向⑤号乙酸溶液滴入石蕊试液，观察溶液变红', hint: '把石蕊试液滴瓶拖到⑤号试管（或选中滴瓶点“滴入⑤号”）；紫色石蕊试液变红，说明乙酸显酸性。', target: function (S) { return S.flags.t5Litmus ? null : 'b_litmus'; }, done: function (S) { return !!S.flags.t5Litmus; } },
      { text: '向⑤号乙酸溶液加入饱和 Na₂CO₃ 溶液，观察气泡', hint: '把饱和 Na₂CO₃ 溶液瓶拖到⑤号试管（或选中试剂瓶点“滴入⑤号”）；产生大量气泡（CO₂），说明乙酸酸性强于碳酸。', target: function (S) { return S.flags.t5Litmus && !S.flags.t5Na2co3 ? 'b_na2co3' : null; }, done: function (S) { return !!S.flags.t5Na2co3; } },
      { text: '向⑥号乙醇放入一小块金属钠，观察钠块溶解与气泡', hint: '把金属钠小块拖到⑥号试管（或选中金属钠点“放入⑥号乙醇”）；钠块逐渐溶解并产生大量气泡（H₂）。', target: function (S) { return S.flags.naAdded ? null : 'na_piece'; }, done: function (S) { return !!S.flags.naAdded; } },
      { text: '整理台面，归纳常见官能团的检验方法与现象，记入实验记录本', hint: '可选中四孔或三孔试管架点“整理台面”，再核对现象与结论，点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, b = K.obj(S, 'bath'), bd = b.data, n = bd.tubeCount || 0, temp = Number(bd.temp), out = [];
      if (obj.uid === 'b_bromine') return [{ id: 'to-t1', label: '滴入①号（检验苯酚）', primary: !f.t1Bromine, disabled: !!f.t1Bromine }];
      if (obj.uid === 'b_fecl3') return [{ id: 'to-t2', label: '滴入②号苯酚溶液（显紫色）', primary: !f.t2Fe, disabled: !!f.t2Fe }];
      if (obj.uid === 'b_agnh3') return [{ id: 'to-t3', label: '加入③号乙醛溶液', primary: !f.t3Ag, disabled: !!f.t3Ag }];
      if (obj.uid === 'b_cuoh2') return [{ id: 'to-t4', label: '加入④号乙醛溶液', primary: !!(f.t3Ag && !f.t4Cu), disabled: !f.t3Ag || !!f.t4Cu }];
      if (obj.uid === 'b_litmus') return [{ id: 'to-t5', label: f.t5Na2co3 ? '已加 Na₂CO₃，不可再用石蕊' : '滴入⑤号乙酸溶液', primary: !f.t5Litmus && !f.t5Na2co3, disabled: !!f.t5Litmus || !!f.t5Na2co3 }];
      if (obj.uid === 'b_na2co3') return [{ id: 'to-t5', label: '加入⑤号乙酸溶液', primary: !!(f.t5Litmus && !f.t5Na2co3), disabled: !f.t5Litmus || !!f.t5Na2co3 }];
      if (obj.uid === 'na_piece') return [{ id: 'to-t6', label: f.naAdded ? '已加入⑥号乙醇' : '放入⑥号乙醇（检验羟基）', primary: !f.naAdded, disabled: !!f.naAdded }];
      if (isTube(obj)) return [{ id: 'to-bath', label: canPlace(S, obj) ? '放入水浴锅' : '放入水浴锅（当前阶段不可）', primary: canPlace(S, obj), disabled: !canPlace(S, obj) }];
      if (obj.uid === 'bath') {
        if (n === 0 && !f.silverTaken && temp !== 65) out.push({ id: 'temp65', label: '调温至 65℃（银镜水浴）', primary: true });
        if (n === 0 && f.silverTaken && !f.brickTaken && temp !== 80) out.push({ id: 'temp80', label: '调温至 80℃（Cu(OH)₂ 检验）', primary: true });
        if (n > 0) {
          if (f.t3Bath && !f.silverHeated) out.push({ id: 'silverHeat', label: '65℃ 水浴加热（银镜反应）', primary: true });
          if (f.t4Bath && !f.brickHeated) out.push({ id: 'brickHeat', label: '80℃ 水浴加热（砖红沉淀）', primary: true });
          var heatingNow = (f.t3Bath && !f.silverHeated) || (f.t4Bath && !f.brickHeated);
          var lab = (f.silverHeated && !f.silverTaken) ? '取出③号并观察银镜' : ((f.brickHeated && !f.brickTaken) ? '取出④号并观察砖红沉淀' : '取出水浴中的试管');
          out.push({ id: 'takeOut', label: lab, primary: !heatingNow });
        }
        return out;
      }
      if (obj.uid === 'rackA' || obj.uid === 'rackB') return [{ id: 'tidy', label: '整理台面（试管归位）', hint: '把六支试管放回各自试管架，金属钠与试剂瓶归位；水浴中还有试管时先取出。' }];
      return [];
    },
    act: function (S, obj, id) {
      var f = S.flags, b = K.obj(S, 'bath'), bd = b.data;
      if (id === 'tidy') {
        if (anyInBath(S) || slotsOf(b).length) return msg('水浴锅中还有试管：先选中水浴锅点“取出水浴中的试管”完成观察，再整理台面。', 'warn');
        ['t1', 't2', 't3', 't4', 't5', 't6', 'na_piece', 'b_bromine', 'b_phenol', 'b_acetaldehyde', 'b_fecl3', 'b_litmus', 'b_agnh3', 'b_cuoh2', 'b_na2co3', 'b_ethanol'].forEach(function (u) { var o = K.obj(S, u); if (o && !o.hidden) K.home(o); });
        K.fx(S, 1.2);
        return msg('六支试管已放回各自试管架，金属钠小块与各试剂瓶归位。', 'ok');
      }
      if (obj.uid === 'bath') {
        if (id === 'temp65') {
          if ((bd.tubeCount || 0) > 0) return msg('请先取出水浴中的试管，再调温水浴。', 'warn');
          if (f.brickTaken) return msg('实验已经完成，水浴锅保持 80℃ 记录数据即可。', 'warn');
          if (f.silverTaken && !f.brickTaken) return msg('接下来用 80℃ 水浴做④号的 Cu(OH)₂ 检验，无需调回 65℃。', 'warn');
          bd.temp = 65; delete bd.actualTemp; K.fx(S, 1.0);
          return msg('水浴温度调至 65℃：用于③号乙醛溶液的银镜反应（60~70℃ 水浴）。', 'ok');
        }
        if (id === 'temp80') {
          if ((bd.tubeCount || 0) > 0) return msg('请先取出水浴中的试管，再调温水浴。', 'warn');
          if (!f.silverTaken) return msg('先用 65℃ 水浴完成③号乙醛的银镜反应，再把水浴调至 80℃ 做④号的 Cu(OH)₂ 检验。', 'warn');
          if (f.brickTaken) return msg('水浴加热已完成，无需再调温。', 'warn');
          bd.temp = 80; delete bd.actualTemp; K.fx(S, 1.0);
          return msg('水浴温度调至 80℃：用于④号乙醛溶液与新制 Cu(OH)₂ 的受热检验。', 'ok');
        }
        if (id === 'silverHeat') {
          if (f.silverHeated) return msg('③号乙醛溶液的银镜反应已经完成。', '');
          if (!f.t3Bath) return msg('先把③号乙醛溶液（已加银氨溶液）放入 65℃ 水浴锅，再开始水浴加热。', 'warn');
          if (!bd.running || Number(bd.temp) !== 65) return msg('银镜反应需 60~70℃ 水浴：请先确认水浴设定为 65℃。', 'warn');
          f.silverHeated = true; var ts = K.nowSec();
          bd.tubeSlots = slotsOf(b).map(function (s) { return s.uid === 't3' ? { uid: 't3', color: SILVER.slice(), silver: true, silverAt: ts, silverDur: 2.8 } : s; });
          var d3 = K.obj(S, 't3').data; d3.liquidColor = SILVER.slice(); d3.silver = true; d3.silverAt = ts; d3.silverDur = 2.8; d3.swirlAt = ts; d3.swirlDur = 1.6;
          ['liquidFrom', 'liquidAt', 'liquidDur', 'silverFrom'].forEach(function (k) { delete d3[k]; });
          K.fx(S, 3.4);
          return msg('65℃ 水浴加热③号乙醛溶液：管壁逐渐附着一层光亮银镜——乙醛的醛基被银氨溶液氧化，说明乙醛具有还原性。', 'ok');
        }
        if (id === 'brickHeat') {
          if (f.brickHeated) return msg('④号乙醛溶液的 Cu(OH)₂ 检验已经完成。', '');
          if (!f.t4Bath) return msg('先把④号乙醛溶液（已加新制 Cu(OH)₂ 悬浊液）放入 80℃ 水浴锅，再开始水浴加热。', 'warn');
          if (!bd.running || Number(bd.temp) !== 80) return msg('Cu(OH)₂ 受热检验需 80℃ 水浴：请先确认水浴设定为 80℃。', 'warn');
          f.brickHeated = true; var tb = K.nowSec();
          bd.tubeSlots = slotsOf(b).map(function (s) { return s.uid === 't4' ? { uid: 't4', color: CU_BLUE.slice(), turbid: true, turbidColor: CU_BLUE.slice(), precip: BRICK.slice(), precipAt: tb, precipDur: 2.3 } : s; });
          var d4 = K.obj(S, 't4').data; d4.liquidColor = WARM_PALE.slice(); d4.turbid = false; d4.precip = BRICK.slice(); d4.precipFrom = CU_BLUE.slice(); d4.precipKind = 'brick'; d4.precipAt = tb; d4.precipDur = 2.3; d4.swirlAt = tb; d4.swirlDur = 1.8;
          ['liquidFrom', 'liquidAt', 'liquidDur', 'turbidAt', 'turbidDur', 'turbidColor', 'dissolveAt', 'dissolveDur'].forEach(function (k) { delete d4[k]; });
          K.fx(S, 3.2);
          return msg('80℃ 水浴加热④号乙醛溶液：蓝色的新制 Cu(OH)₂ 悬浊液逐渐变为砖红色 Cu₂O 沉淀——乙醛的醛基被 Cu(OH)₂ 氧化。', 'ok');
        }
        if (id === 'takeOut') {
          if (!anyInBath(S) && !slotsOf(b).length) return msg('水浴锅中目前没有试管。', '');
          if (f.silverHeated && !f.silverTaken) {
            removeFromBath(S); f.silverTaken = true; K.fx(S, 2.0);
            return msg('取出③号试管观察：管内壁附着一层光亮银镜——乙醛含醛基，具有还原性。接着向④号加新制 Cu(OH)₂ 悬浊液，水浴调至 80℃ 检验醛基。', 'ok');
          }
          if (f.brickHeated && !f.brickTaken) {
            removeFromBath(S); f.brickTaken = true; K.fx(S, 2.0);
            return msg('取出④号试管观察：管底出现砖红色 Cu₂O 沉淀——乙醛的醛基被新制 Cu(OH)₂ 氧化为 Cu₂O。', 'ok');
          }
          removeFromBath(S); K.fx(S, 1.0);
          return msg('已取出水浴中的试管；本阶段加热尚未完成。', '');
        }
        return null;
      }
      if (isTube(obj) && id === 'to-bath') return placeTubeInBath(S, obj);
      if (obj.uid === 'na_piece' && id === 'to-t6') return addSodium(S, obj);
      if (isReagent(obj)) {
        var map = { 'to-t1': 't1', 'to-t2': 't2', 'to-t3': 't3', 'to-t4': 't4', 'to-t5': 't5', 'to-t6': 't6' };
        if (map[id]) return applyReagent(S, obj, K.obj(S, map[id]));
      }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var f = S.flags;
      if ((dst.uid === 'rackA' || dst.uid === 'rackB') && isTube(src)) {
        if (src.hidden) return { handled: true, msg: '该试管在水浴锅中，请先选中水浴锅取出试管。', tone: 'warn' };
        K.home(src); return { handled: true, msg: '已把' + src.label + '放回试管架。', tone: '' };
      }
      if (dst.model === 'waterBath' && isTube(src)) { var r = placeTubeInBath(S, src); return { handled: true, msg: r.msg, tone: r.tone || '' }; }
      if (dst.model === 'waterBath' && isReagent(src)) { K.home(src); return { handled: true, msg: '水浴锅内是整支试管，不能直接向水浴锅滴加试剂；请先用动作按钮滴入对应试管，或取出试管后再滴加。', tone: 'warn' }; }
      if (src.uid === 'na_piece') {
        if (isTube(dst) && dst.uid === 't6') { var rn = addSodium(S, src); return { handled: true, msg: rn.msg, tone: rn.tone || '' }; }
        K.home(src);
        return { handled: true, msg: isTube(dst) ? '金属钠只放入⑥号乙醇检验羟基；不能放入其他试管（若遇水或酸会剧烈反应）。' : '金属钠小块应放入⑥号乙醇中反应，不能放在其他物件上。', tone: 'warn' };
      }
      if (dst.uid === 'na_piece') {
        if (isReagent(src)) { K.home(src); return { handled: true, msg: '乙醇不能直接滴到金属钠上；应把金属钠小块放入⑥号乙醇中。', tone: 'warn' }; }
        if (isTube(src)) { K.home(src); return { handled: true, msg: '不要把试管倒到金属钠上；金属钠小块应放入⑥号乙醇。', tone: 'warn' }; }
      }
      if ((dst.model === 'testTube') && isReagent(src)) {
        var q = applyReagent(S, src, dst); return { handled: true, msg: q.msg, tone: q.tone || '' };
      }
      if (isTube(src) && isTube(dst)) { K.home(src); return { handled: true, msg: '不能把一支试管倒进另一支试管；请把试剂分别滴入对应编号的试管，或把整支试管放入水浴。', tone: 'warn' }; }
      if (isTube(src)) { K.home(src); return { handled: true, msg: '试管只能放回试管架或放入水浴锅，不能倒在其他物件上。', tone: 'warn' }; }
      if (isReagent(src)) { K.home(src); return { handled: true, msg: '试剂只能滴入对应编号的试管。', tone: 'warn' }; }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, b = K.obj(S, 'bath');
      if (obj.uid === 't1') return f.t1Bromine ? '白色沉淀（三溴苯酚）' : '苯酚溶液';
      if (obj.uid === 't2') return f.t2Fe ? '紫色（Fe³⁺ 显色）' : '苯酚溶液';
      if (obj.uid === 't3') return f.silverTaken ? '管壁银镜' : (f.t3Ag ? '乙醛 + 银氨溶液' : '乙醛溶液');
      if (obj.uid === 't4') return f.brickTaken ? '砖红色 Cu₂O↓' : (f.t4Cu ? '蓝色 Cu(OH)₂ 悬浊液' : '乙醛溶液');
      if (obj.uid === 't5') return f.t5Na2co3 ? '石蕊变浅、产生气泡' : (f.t5Litmus ? '石蕊变红（酸性）' : '乙酸溶液');
      if (obj.uid === 't6') return f.naAdded ? '钠块溶解、产生气泡' : '乙醇';
      if (obj.uid === 'na_piece') return f.naAdded ? '已加入⑥号' : '金属钠小块';
      if (obj.uid === 'bath') {
        var phase = (f.silverHeated && !f.silverTaken) ? '银镜反应中' : ((f.brickHeated && !f.brickTaken) ? 'Cu(OH)₂ 检验中' : '恒温');
        return Number(b.data.temp) + '℃ ' + phase + ' · ' + (b.data.tubeCount || 0) + ' 支试管';
      }
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [], b = K.obj(S, 'bath');
      if (f.t1Bromine) out.push({ uid: 't1', text: '溴水 + 苯酚 → 白色沉淀（三溴苯酚）', tone: 'ok' });
      if (f.t2Fe) out.push({ uid: 't2', text: 'FeCl₃ + 苯酚 → 溶液显紫色', tone: 'ok' });
      if (f.t3Ag && !f.silverTaken && !f.t3Bath) out.push({ uid: 't3', text: '③号已加银氨溶液，待 65℃ 水浴', tone: 'ok' });
      if (f.t4Cu && !f.brickTaken && !f.t4Bath) out.push({ uid: 't4', text: '④号蓝色 Cu(OH)₂ 悬浊液，待 80℃ 水浴', tone: 'ok' });
      if (f.t3Bath && !f.silverHeated) out.push({ uid: 'bath', text: '③号在 65℃ 水浴中待加热', tone: '' });
      if (f.silverHeated && !f.silverTaken) out.push({ uid: 'bath', text: '65℃ 水浴：③号管壁出现光亮银镜', tone: 'ok' });
      if (f.silverTaken) out.push({ uid: 't3', text: '管壁附着光亮银镜 · 乙醛含醛基', tone: 'ok' });
      if (f.t4Bath && !f.brickHeated) out.push({ uid: 'bath', text: '④号在 80℃ 水浴中待加热', tone: '' });
      if (f.brickHeated && !f.brickTaken) out.push({ uid: 'bath', text: '80℃ 水浴：④号蓝色悬浊液出现砖红色 Cu₂O↓', tone: 'ok' });
      if (f.brickTaken) out.push({ uid: 't4', text: '蓝色悬浊液 → 砖红色 Cu₂O↓ · 醛基被氧化', tone: 'ok' });
      if (f.t5Litmus && !f.t5Na2co3) out.push({ uid: 't5', text: '紫色石蕊变红 · 乙酸显酸性', tone: 'ok' });
      if (f.t5Na2co3) out.push({ uid: 't5', text: '加饱和 Na₂CO₃ 产生大量气泡（CO₂）', tone: 'ok' });
      if (f.naAdded) out.push({ uid: 't6', text: '钠块溶解、产生气泡（H₂）', tone: 'ok' });
      if (f.t1Bromine && f.t2Fe && f.silverTaken && f.brickTaken && f.t5Na2co3 && f.naAdded) out.push({ uid: 'rackA', text: '官能团检验完成：苯酚·醛基·羧基·羟基', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, b = K.obj(S, 'bath');
      return [
        { label: '①号试管（苯酚 + 溴水）', value: f.t1Bromine ? '白色沉淀（2,4,6-三溴苯酚）' : '苯酚溶液，待滴溴水' },
        { label: '②号试管（苯酚 + FeCl₃）', value: f.t2Fe ? '紫色（Fe³⁺ 与苯酚显色）' : '苯酚溶液，待滴 FeCl₃' },
        { label: '③号试管（乙醛银镜）', value: f.silverTaken ? '管壁光亮银镜' : (f.t3Ag ? '已加银氨溶液，待 65℃ 水浴' : '乙醛溶液，待加银氨溶液') },
        { label: '④号试管（乙醛 + Cu(OH)₂）', value: f.brickTaken ? '蓝色悬浊液 → 砖红色 Cu₂O↓' : (f.t4Cu ? '蓝色 Cu(OH)₂ 悬浊液，待 80℃ 水浴' : '乙醛溶液，待加新制 Cu(OH)₂') },
        { label: '⑤号试管（乙酸）', value: f.t5Na2co3 ? '石蕊红色变浅 + 产生气泡（CO₂）' : (f.t5Litmus ? '石蕊变红（乙酸显酸性）' : '乙酸溶液，待滴石蕊') },
        { label: '⑥号试管（乙醇 + 钠）', value: f.naAdded ? '钠块溶解、产生大量气泡（H₂）' : '乙醇，待加金属钠' },
        { label: '水浴锅', value: String(b.data.temp) + '℃ ' + (b.data.running ? '恒温运行' : '待机') + ' · ' + (b.data.tubeCount || 0) + ' 支试管' },
        { label: '关键原理', value: '苯酚与溴水生成白色沉淀、遇 FeCl₃ 显紫色；醛基能被银氨溶液氧化为银镜、被新制 Cu(OH)₂ 氧化为砖红色 Cu₂O；乙酸显酸性，乙醇羟基与钠反应放出 H₂。' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(f.t1Bromine && f.t2Fe && f.t3Ag && f.silverHeated && f.silverTaken && f.t4Cu && f.brickHeated && f.brickTaken && f.t5Litmus && f.t5Na2co3 && f.naAdded)) return null;
      return {
        ok: true,
        title: '有机化合物中常见官能团的检验 · 苯酚、醛基、羧基与羟基',
        lines: [
          '① 苯酚与溴水：①号苯酚溶液逐滴加入溴水，立即生成白色沉淀（2,4,6-三溴苯酚），说明酚羟基使苯环邻、对位上的氢更活泼；溴水不宜过量。',
          '② 苯酚与 FeCl₃：②号苯酚溶液滴加 FeCl₃ 溶液，溶液立即显紫色，这是苯酚的特征显色反应。',
          '③ 乙醛的银镜反应：③号乙醛溶液加银氨溶液，65℃ 水浴加热，管壁附着一层光亮银镜：CH₃CHO + 2[Ag(NH₃)₂]OH —Δ→ CH₃COONH₄ + 2Ag↓ + 3NH₃ + H₂O，说明乙醛含醛基、具有还原性。',
          '④ 乙醛与新制 Cu(OH)₂：④号乙醛溶液加新制 Cu(OH)₂ 悬浊液，80℃ 水浴加热，蓝色悬浊液变为砖红色 Cu₂O 沉淀：CH₃CHO + 2Cu(OH)₂ + NaOH —Δ→ CH₃COONa + Cu₂O↓ + 3H₂O；检验醛基须在碱性条件下进行。',
          '⑤ 乙酸的酸性：⑤号乙酸溶液滴入石蕊试液变红；再加饱和 Na₂CO₃ 溶液产生大量气泡（CO₂），说明乙酸显酸性且酸性比碳酸强：2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑。',
          '⑥ 乙醇与金属钠：⑥号乙醇中加入一小块金属钠，钠块溶解并产生大量气泡：2CH₃CH₂OH + 2Na → 2CH₃CH₂ONa + H₂↑，说明乙醇羟基中的氢较活泼；乙醇呈中性，不与 NaOH、Na₂CO₃ 反应。',
          '⑦ 归纳：溴水（白色沉淀）与 FeCl₃（紫色）检验苯酚；银氨溶液（银镜）与新制 Cu(OH)₂（砖红色 Cu₂O）检验醛基；石蕊与 Na₂CO₃（放出 CO₂）检验羧基；金属钠（放出 H₂）检验羟基；官能团决定有机化合物的特性。',
          '⑧ 易错：检验苯酚时溴水不宜过量；检验醛基须在碱性条件下进行；乙醇与乙酸都含羟基，但乙酸显酸性、乙醇呈中性，不能把乙醇当作酸。'
        ],
        exp: '有机化合物中常见官能团的检验',
        sum: '①号苯酚溶液滴加溴水生成白色沉淀（2,4,6-三溴苯酚）；②号苯酚溶液滴加 FeCl₃ 溶液显紫色；③号乙醛溶液加银氨溶液，65℃ 水浴生成光亮银镜；④号乙醛溶液加新制 Cu(OH)₂ 悬浊液，80℃ 水浴生成砖红色 Cu₂O 沉淀；⑤号乙酸溶液使石蕊变红，加饱和 Na₂CO₃ 溶液产生 CO₂ 气泡；⑥号乙醇加入金属钠，钠块溶解并产生 H₂ 气泡；常见官能团的检验：酚羟基—溴水/FeCl₃，醛基—银氨溶液/新制 Cu(OH)₂，羧基—石蕊/Na₂CO₃，醇羟基—金属钠。'
      };
    }
  });
})();
