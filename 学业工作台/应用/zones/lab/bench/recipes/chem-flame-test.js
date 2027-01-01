
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  var BASE = [255, 180, 64];
  var FLAME = { na: [255, 206, 70], k: [172, 82, 220], kMask: [255, 196, 88], ca: [228, 92, 64], sr: [224, 66, 116], ba: [186, 224, 76], cu: [84, 210, 122] };
  var ORDER = ['na', 'k', 'ca', 'sr', 'ba', 'cu'];
  var SAMPLES = {
    na: { bottle: 'b_na2co3', name: '无水碳酸钠（Na₂CO₃）', short: 'Na₂CO₃', ion: 'Na⁺', label: '钠', result: '黄色', powder: [240, 238, 228] },
    k: { bottle: 'b_k2co3', name: '无水碳酸钾（K₂CO₃）', short: 'K₂CO₃', ion: 'K⁺', label: '钾', result: '紫色（透过蓝色钴玻璃）', powder: [242, 240, 232] },
    ca: { bottle: 'b_cacl2', name: '无水氯化钙（CaCl₂）', short: 'CaCl₂', ion: 'Ca²⁺', label: '钙', result: '砖红色', powder: [238, 236, 228] },
    sr: { bottle: 'b_srcl2', name: '氯化锶（SrCl₂）', short: 'SrCl₂', ion: 'Sr²⁺', label: '锶', result: '洋红色', powder: [242, 240, 236] },
    ba: { bottle: 'b_bacl2', name: '氯化钡（BaCl₂）', short: 'BaCl₂', ion: 'Ba²⁺', label: '钡', result: '黄绿色', powder: [238, 236, 230] },
    cu: { bottle: 'b_cuso4', name: '五水硫酸铜（CuSO₄·5H₂O）', short: 'CuSO₄', ion: 'Cu²⁺', label: '铜', result: '绿色', powder: [86, 154, 220] }
  };

  function isWire(o) { return !!(o && o.model === 'platinumWire'); }
  function isBurner(o) { return !!(o && o.model === 'flameLamp'); }
  function isGlass(o) { return !!(o && o.model === 'cobaltGlass'); }
  function isWash(o) { return !!(o && o.uid === 'wash'); }
  function bottleKey(o) {
    if (!o) return null;
    for (var k in SAMPLES) if (SAMPLES[k].bottle === o.uid) return k;
    return null;
  }
  function countObserved(f) { var n = 0; ORDER.forEach(function (k) { if (f.observed[k]) n++; }); return n; }
  function missingNames(f) { return ORDER.filter(function (k) { return !f.observed[k]; }).map(function (k) { return SAMPLES[k].label; }); }
  function allTested(f) { return ORDER.every(function (k) { return !!f.observed[k]; }); }
  function isSolidBottle(o) { return bottleKey(o) != null; }

  function setFlame(S, key, color, dur) {
    var d = K.obj(S, 'burner').data, now = K.nowSec();
    var prev = Array.isArray(d.flameColor) ? d.flameColor.slice() : BASE.slice();
    d.flameColorFrom = prev; d.flameColorAt = now; d.flameColorDur = dur || 0.7;
    d.flameColor = color.slice(); d.flameKey = key;
  }
  function resetFlame(S, dur) {
    var d = K.obj(S, 'burner').data, now = K.nowSec();
    if (!d.lit) { d.flameKey = 'base'; d.flameColor = BASE.slice(); return; }
    var prev = Array.isArray(d.flameColor) ? d.flameColor.slice() : BASE.slice();
    d.flameColorFrom = prev; d.flameColorAt = now; d.flameColorDur = dur || 0.6;
    d.flameColor = BASE.slice(); d.flameKey = 'base';
  }
  function leaveGlassIfK(S) {
    var f = S.flags;
    if (f.viewing && (f.flameKey === 'k' || f.flameKey === 'kMask')) {
      f.viewing = false;
      var g = K.obj(S, 'cglass'); g.data.viewing = false; K.home(g);
    }
  }
  function extractWire(S) {
    var f = S.flags, w = K.obj(S, 'wire');
    if (!f.inFlame) return;
    leaveGlassIfK(S);
    f.inFlame = false; f.flameKey = null; w.data.inFlame = false;
    resetFlame(S, 0.6);
  }
  function setViewing(S, on, silent) {
    var f = S.flags, g = K.obj(S, 'cglass'), b = K.obj(S, 'burner');
    f.viewing = !!on; g.data.viewing = !!on;
    if (on) { g.x = b.x; g.z = b.z + 0.145; } else { K.home(g); }
    if (on) {
      if (f.inFlame && (f.flameKey === 'k' || f.flameKey === 'kMask')) {
        setFlame(S, 'k', FLAME.k, 0.7); f.flameKey = 'k'; f.observed.k = true; f.kGlass = true; f.kMasked = false; K.fx(S, 2.6);
        return msg('把蓝色钴玻璃竖立在焰色灯前：滤去钠的黄光后，钾的紫色火焰清晰可见。钾的焰色由钾元素本身决定，属于物理变化。', 'ok');
      }
      return msg('蓝色钴玻璃已竖立在焰色灯前，可滤去钠的黄光；观察钾的焰色时保持在此位置。', 'ok');
    }
    if (!silent) {
      if (f.inFlame && f.flameKey === 'k') {
        setFlame(S, 'kMask', FLAME.kMask, 0.7); f.kMasked = true;
        return msg('移开蓝色钴玻璃：钾盐中微量钠的黄光重新显现，紫色被掩盖而呈黄色；观察钾焰时必须透过蓝色钴玻璃。', 'warn');
      }
      return msg('已把蓝色钴玻璃移回台面平放。', 'ok');
    }
    return msg('', '');
  }

  function washWire(S) {
    var f = S.flags, w = K.obj(S, 'wire'), wd = w.data, wash = K.obj(S, 'wash');
    extractWire(S);
    wd.sample = false; delete wd.sampleColor; delete wd.wet; wd.wet = true; wd.inFlame = false;
    f.loaded = null; f.burned = false; f.wireWet = true; f.wireClean = false;
    w.x = wash.x + 0.11; w.z = wash.z + 0.02; w.hidden = false;
    K.fx(S, 1.6);
    return msg('用铂丝环蘸取少量稀盐酸：盐酸润湿铂丝环，可溶解并带走上次残留的试样；接着把铂丝放到外焰上灼烧至无色。', 'ok');
  }

  function loadSample(S, key) {
    var f = S.flags, w = K.obj(S, 'wire'), wd = w.data, sm = SAMPLES[key];
    extractWire(S);
    if (f.loaded) {
      K.home(w);
      return msg('铂丝上还残留' + SAMPLES[f.loaded].short + '试样：先蘸稀盐酸洗净，再把铂丝放在外焰上灼烧至无色，才能蘸取新试样。', 'warn');
    }
    if (f.wireWet) {
      K.home(w);
      return msg('铂丝还蘸着稀盐酸：先在外焰上灼烧至无色、铂丝干燥洁净后，再蘸取试样。', 'warn');
    }
    if (!f.wireClean) {
      K.home(w);
      return msg('铂丝尚未洗净灼烧：先把铂丝蘸取稀盐酸，再放到外焰上灼烧至无色。', 'warn');
    }
    f.loaded = key; f.wireClean = false; f.wireWet = false; f.burned = false;
    wd.sample = true; wd.sampleColor = sm.powder.slice(); delete wd.wet; K.home(w);
    K.fx(S, 1.8);
    return msg('用洁净的铂丝环蘸取少量' + sm.name + '固体（' + sm.ion + '试样）：固体沾在铂丝环上；接下来把铂丝伸入外焰灼烧，观察焰色。', 'ok');
  }

  function burnWire(S) {
    var f = S.flags, b = K.obj(S, 'burner'), bd = b.data, w = K.obj(S, 'wire'), wd = w.data;
    if (!bd.lit) return msg('焰色灯还没有点燃：先选中焰色灯点“点燃焰色灯”。', 'warn');
    if (!f.loaded) {
      if (!f.wireWet) {
        if (f.wireClean) {
          w.x = b.x; w.z = b.z; f.inFlame = true; wd.inFlame = true; resetFlame(S, 0.35);
          return msg('铂丝已洁净，可在外焰上预热；请先用铂丝蘸取试样，再伸入外焰观察焰色。', '');
        }
        return msg('铂丝还没有蘸稀盐酸洗涤：每次换样前都要先用稀盐酸洗净，再把铂丝放到外焰上灼烧至无色。', 'warn');
      }
      f.inFlame = true; f.flameKey = 'base'; w.x = b.x; w.z = b.z; wd.inFlame = true; wd.wet = false;
      f.wireWet = false; f.wireClean = true; f.cleanedOnce = true;
      resetFlame(S, 0.9); K.fx(S, 2.4);
      return msg('把蘸有稀盐酸的铂丝放在外焰上灼烧：盐酸挥发、残留物灼尽，火焰由微黄变为无色，铂丝已洁净；可以蘸取试样。', 'ok');
    }
    var key = f.loaded, sm = SAMPLES[key];
    w.x = b.x; w.z = b.z; f.inFlame = true; wd.inFlame = true; f.burned = true;
    if (key === 'k') {
      if (f.viewing) {
        setFlame(S, 'k', FLAME.k, 0.75); f.observed.k = true; f.kGlass = true; f.kMasked = false; f.flameKey = 'k'; K.fx(S, 3.0);
        return msg('透过蓝色钴玻璃观察钾的焰色：火焰呈紫色——钴玻璃滤去了钠的黄光，紫色清晰可见。钾的焰色是钾元素本身的性质（K⁺），属于物理变化。', 'ok');
      }
      f.flameKey = 'kMask'; setFlame(S, 'kMask', FLAME.kMask, 0.75); f.kMasked = true; K.fx(S, 2.4);
      return msg('把蘸有 K₂CO₃ 的铂丝伸入外焰：未透过蓝色钴玻璃时，钾盐中微量钠的黄光掩盖了钾的紫色，火焰呈黄色；请把蓝色钴玻璃移到焰色灯前再观察。', 'warn');
    }
    f.flameKey = key; setFlame(S, key, FLAME[key], 0.75); f.observed[key] = true; K.fx(S, 3.0);
    var extra = key === 'na' ? '钠的黄光很强，会掩盖钾的紫光，所以观察钾焰必须透过蓝色钴玻璃。' : (key === 'cu' ? '铜盐灼烧呈绿色，注意与钡的黄绿色区分。' : (key === 'ba' ? '钡盐灼烧呈黄绿色，注意与钠的黄色、铜的绿色区分。' : (key === 'ca' ? '钙盐灼烧呈砖红色。' : '锶盐灼烧呈洋红色。')));
    return msg('把蘸有 ' + sm.short + ' 的铂丝放在外焰上灼烧：火焰呈' + sm.result + '——' + sm.label + '元素的焰色特征（' + sm.ion + '）。' + extra, 'ok');
  }

  function liftWire(S) {
    var f = S.flags, w = K.obj(S, 'wire'), b = K.obj(S, 'burner');
    if (!f.inFlame) return msg('铂丝目前不在外焰上。', '');
    extractWire(S);
    w.x = b.x + 0.14; w.z = b.z + 0.1;
    return msg(f.loaded ? '提起铂丝离开外焰：铂丝上仍残留上次试样，换样前须蘸稀盐酸洗净并在外焰上灼烧至无色。' : '提起铂丝离开外焰。', f.loaded ? 'warn' : '');
  }

  function tidyBench(S) {
    var f = S.flags;
    if (!allTested(f)) {
      var miss = missingNames(f);
      return msg('还有 ' + miss.join('、') + ' 的焰色尚未观察；请依次完成六种金属试样的焰色，再整理台面。', 'warn');
    }
    extractWire(S);
    var b = K.obj(S, 'burner'), g = K.obj(S, 'cglass'), w = K.obj(S, 'wire');
    f.viewing = false; g.data.viewing = false; K.home(g);
    f.inFlame = false; w.data.inFlame = false; w.data.sample = false; delete w.data.sampleColor; delete w.data.wet;
    f.loaded = null; f.wireWet = false; f.wireClean = true; f.burned = false; f.flameKey = null;
    K.home(w); b.data.lit = false; b.data.flameKey = 'base'; b.data.flameColor = BASE.slice(); delete b.data.flameColorFrom; delete b.data.flameColorAt; delete b.data.flameColorDur;
    f.tidied = true; K.fx(S, 2.0);
    return msg('已熄灭焰色灯，把铂丝与蓝色钴玻璃放回台面，试剂瓶归位；六种金属的焰色观察完成，请核对现象并记入实验记录本。', 'ok');
  }

  function sampleResultText(key, f) {
    if (key === 'k') return f.observed.k ? '紫色火焰（透过蓝色钴玻璃）' : (f.kMasked ? '未加钴玻璃：黄色（钠黄光掩盖）' : '待检验（须透过蓝色钴玻璃）');
    return f.observed[key] ? SAMPLES[key].result + '火焰' : '待检验';
  }

  K.add({
    id: 'chem-flame-test', station: 'bench', subject: 'chem', title: '焰色试验（钠·钾·钙·锶·钡·铜）',
    goal: '用焰色灯、铂丝和蓝色钴玻璃完成焰色试验：灼烧 Na₂CO₃、K₂CO₃、CaCl₂、SrCl₂、BaCl₂、CuSO₄ 六种试样，观察钠黄色、钾紫色（须透过蓝色钴玻璃）、钙砖红色、锶洋红色、钡黄绿色、铜绿色火焰；掌握“蘸稀盐酸—灼烧至无色—蘸样—灼烧观察”的规范操作，理解焰色试验是元素本身的性质、属于物理变化。',
    note: [
      '器材：焰色灯（金属底座、黄铜灯身、空气调节环与喷嘴）、铂丝（玻璃手柄＋末端小环）、蓝色钴玻璃、盛稀盐酸的烧杯，以及六瓶固体试样。',
      '铂丝：玻璃手柄前端嵌一段铂丝，末端弯成小环；铂丝化学性质稳定、灼烧时无明显焰色，不能用玻璃棒代替（玻璃含钠，灼烧会呈黄色干扰）。',
      '每次换样前：把铂丝蘸取稀盐酸，再放在外焰上灼烧至无色，除去残留试样；直接换样会造成焰色互相干扰。',
      '钠（Na₂CO₃）：铂丝蘸取后在无色火焰上灼烧，火焰呈明亮黄色；钠黄光很强，会掩盖钾的紫色。',
      '钾（K₂CO₃）：先放好蓝色钴玻璃，再灼烧试样并透过钴玻璃观察，火焰呈紫色；未加钴玻璃时会看到钠黄光造成的黄色火焰。',
      '钙（CaCl₂）：砖红色火焰；锶（SrCl₂）：洋红色火焰；钡（BaCl₂）：黄绿色火焰；铜（CuSO₄）：绿色火焰。',
      '焰色试验是元素本身的性质（与金属元素有关，与化合物种类无关），属于物理变化；观察结束后熄灭焰色灯，整理台面并记录。'
    ],
    safety: [
      '焰色灯点燃后外焰温度很高：铂丝应拿手柄远距离操作，不要用手直接触碰灼烧后的铂丝环，防止烫伤。',
      '蓝色钴玻璃易碎，拿取轻放；竖立在灯前时卡稳，不要碰倒；玻璃碎片按锐器/玻璃废物处理。',
      '稀盐酸有腐蚀性：取用避免接触皮肤和眼睛；蘸洗后的废液倒入酸性或一般废液桶，不要随意泼洒。',
      '氯化钡有毒：称量/取用后洗手，含钡废液倒入含毒废液桶，不能直接排入下水道。',
      '五水硫酸铜废液含重金属，倒入含重金属废液桶；不要与钡盐废液混放。',
      '使用焰色灯时远离可燃物，人员不要正对火焰；实验结束先熄灭焰色灯，确认无余火后再离开。',
      '本实验应在通风良好的实验室中进行，试剂瓶用完及时盖好瓶塞，实验结束整理台面并洗手。'
    ],
    setup: function (S) {
      K.mk(S, { uid: 'burner', model: 'flameLamp', label: '焰色灯（燃气灯）', x: 0.02, z: -0.06, fixed: true, data: { lit: false, flameKey: 'base', flameColor: BASE.slice() } });
      K.mk(S, { uid: 'cglass', model: 'cobaltGlass', label: '蓝色钴玻璃', x: 0.26, z: 0.17, data: { viewing: false } });
      K.mk(S, { uid: 'wire', model: 'platinumWire', label: '焰色铂丝（带回环）', x: -0.20, z: 0.20, data: { sample: false, wet: false, inFlame: false } });
      K.mk(S, { uid: 'wash', model: 'beaker', label: '稀盐酸（洗涤铂丝）', x: -0.55, z: 0.07, fixed: true, data: { level: 0.36, liquidColor: [212, 234, 240] } });
      K.mk(S, { uid: 'b_na2co3', model: 'reagentBottle', label: '无水碳酸钠 Na₂CO₃', x: -0.62, z: -0.29, fixed: true, data: { wide: true, powder: true, powderColor: [240, 238, 228], level: 0.6, stopper: 'glass', tagColor: [208, 160, 48] } });
      K.mk(S, { uid: 'b_k2co3', model: 'reagentBottle', label: '无水碳酸钾 K₂CO₃', x: -0.49, z: -0.29, fixed: true, data: { wide: true, powder: true, powderColor: [242, 240, 232], level: 0.58, stopper: 'glass', tagColor: [132, 92, 180] } });
      K.mk(S, { uid: 'b_cacl2', model: 'reagentBottle', label: '无水氯化钙 CaCl₂', x: -0.36, z: -0.29, fixed: true, data: { wide: true, powder: true, powderColor: [238, 236, 228], level: 0.56, stopper: 'glass', tagColor: [190, 112, 66] } });
      K.mk(S, { uid: 'b_srcl2', model: 'reagentBottle', label: '氯化锶 SrCl₂', x: -0.23, z: -0.29, fixed: true, data: { wide: true, powder: true, powderColor: [242, 240, 236], level: 0.56, stopper: 'glass', tagColor: [198, 74, 106] } });
      K.mk(S, { uid: 'b_bacl2', model: 'reagentBottle', label: '氯化钡 BaCl₂', x: -0.10, z: -0.29, fixed: true, data: { wide: true, powder: true, powderColor: [238, 236, 230], level: 0.54, stopper: 'glass', tagColor: [122, 164, 76] } });
      K.mk(S, { uid: 'b_cuso4', model: 'reagentBottle', label: '五水硫酸铜 CuSO₄·5H₂O', x: 0.03, z: -0.29, fixed: true, data: { wide: true, powder: true, powderColor: [86, 154, 220], level: 0.6, stopper: 'glass', tagColor: [62, 126, 188] } });
      S.flags = { everLit: false, cleanedOnce: false, loaded: null, burned: false, wireWet: false, wireClean: false, inFlame: false, flameKey: null, viewing: false, kMasked: false, kGlass: false, observed: { na: false, k: false, ca: false, sr: false, ba: false, cu: false }, tidied: false, recorded: false };
    },
    steps: [
      { text: '点燃焰色灯，调节火焰稳定', hint: '选中焰色灯，点“点燃焰色灯”；外焰温度最高，铂丝要放在外焰上灼烧。', target: function (S) { return S.flags.everLit ? null : 'burner'; }, done: function (S) { return !!S.flags.everLit; } },
      { text: '用稀盐酸洗涤铂丝，并在外焰上灼烧至无色', hint: '选中铂丝点“蘸取稀盐酸洗涤”，再点“在外焰上灼烧至无色”；也可把铂丝拖到稀盐酸烧杯、再拖到焰色灯。', target: function (S) { return S.flags.cleanedOnce ? null : 'wire'; }, done: function (S) { return !!S.flags.cleanedOnce; } },
      { text: '钠焰色：用铂丝蘸取 Na₂CO₃，在外焰上灼烧，观察黄色火焰', hint: '选中 Na₂CO₃ 瓶点“用铂丝蘸取试样”，再选中铂丝点“伸入外焰观察焰色”；每次换样前都要先蘸稀盐酸洗净并灼烧至无色。', target: function (S) { var f = S.flags; if (f.observed.na) return null; if (f.loaded === 'na') return f.inFlame ? null : 'wire'; if (f.loaded) return 'wire'; if (!f.wireClean && !f.wireWet) return 'wire'; if (f.wireWet || !f.wireClean) return 'wire'; return 'b_na2co3'; }, done: function (S) { return !!S.flags.observed.na; } },
      { text: '钾焰色：用蓝色钴玻璃挡在火焰前，透过钴玻璃观察 K₂CO₃ 的紫色火焰', hint: '先洗净并灼烧铂丝，再蘸取 K₂CO₃；选中蓝色钴玻璃点“移到焰色灯前”，或把钴玻璃拖到焰色灯，然后把铂丝伸入外焰观察紫色火焰。', target: function (S) { var f = S.flags; if (f.observed.k) return null; if (f.loaded === 'k') return f.viewing ? 'wire' : 'cglass'; if (f.loaded) return 'wire'; if (f.wireWet || !f.wireClean) return 'wire'; return 'b_k2co3'; }, done: function (S) { return !!S.flags.observed.k; } },
      { text: '钙焰色：用铂丝蘸取 CaCl₂，在外焰上灼烧，观察砖红色火焰', hint: '先洗净并灼烧铂丝至无色，再蘸取 CaCl₂ 伸入外焰灼烧；观察钙的砖红色火焰。', target: function (S) { var f = S.flags; if (f.observed.ca) return null; if (f.loaded === 'ca') return f.inFlame ? null : 'wire'; if (f.loaded || f.wireWet || !f.wireClean) return 'wire'; return 'b_cacl2'; }, done: function (S) { return !!S.flags.observed.ca; } },
      { text: '锶焰色：用铂丝蘸取 SrCl₂，在外焰上灼烧，观察洋红色火焰', hint: '先洗净并灼烧铂丝至无色，再蘸取 SrCl₂ 伸入外焰灼烧；观察锶的洋红色火焰。', target: function (S) { var f = S.flags; if (f.observed.sr) return null; if (f.loaded === 'sr') return f.inFlame ? null : 'wire'; if (f.loaded || f.wireWet || !f.wireClean) return 'wire'; return 'b_srcl2'; }, done: function (S) { return !!S.flags.observed.sr; } },
      { text: '钡焰色：用铂丝蘸取 BaCl₂，在外焰上灼烧，观察黄绿色火焰', hint: '先洗净并灼烧铂丝至无色，再蘸取 BaCl₂ 伸入外焰灼烧；观察钡的黄绿色火焰（注意与钠的黄色、铜的绿色区分）。', target: function (S) { var f = S.flags; if (f.observed.ba) return null; if (f.loaded === 'ba') return f.inFlame ? null : 'wire'; if (f.loaded || f.wireWet || !f.wireClean) return 'wire'; return 'b_bacl2'; }, done: function (S) { return !!S.flags.observed.ba; } },
      { text: '铜焰色：用铂丝蘸取 CuSO₄，在外焰上灼烧，观察绿色火焰', hint: '先洗净并灼烧铂丝至无色，再蘸取 CuSO₄ 伸入外焰灼烧；观察铜的绿色火焰。', target: function (S) { var f = S.flags; if (f.observed.cu) return null; if (f.loaded === 'cu') return f.inFlame ? null : 'wire'; if (f.loaded || f.wireWet || !f.wireClean) return 'wire'; return 'b_cuso4'; }, done: function (S) { return !!S.flags.observed.cu; } },
      { text: '熄灭焰色灯，整理台面', hint: '六种试样观察完成后，选中焰色灯点“整理台面（复位）”，焰色灯熄灭，铂丝与钴玻璃归位。', target: function (S) { return S.flags.tidied ? null : 'burner'; }, done: function (S) { return !!S.flags.tidied; } },
      { text: '归纳六种金属的焰色，记入实验记录本', hint: '核对 Na 黄、K 紫（透过蓝色钴玻璃）、Ca 砖红、Sr 洋红、Ba 黄绿、Cu 绿；点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, b = K.obj(S, 'burner'), out = [];
      if (isBurner(obj)) {
        if (!b.data.lit) out.push({ id: 'ignite', label: '点燃焰色灯', primary: true });
        if (b.data.lit) {
          if (f.inFlame && f.loaded) out.push({ id: 'lift', label: '提起铂丝离开外焰', primary: false });
          else if (f.loaded || f.wireWet) out.push({ id: 'burnWire', label: f.loaded ? '把铂丝伸入外焰观察焰色' : '把铂丝在外焰上灼烧至无色', primary: true });
          out.push({ id: 'snuff', label: '熄灭焰色灯', primary: false });
        }
        out.push({ id: 'tidy', label: allTested(f) ? '整理台面（复位）' : '整理台面（尚有焰色未观察）', disabled: !allTested(f), primary: allTested(f) && !f.tidied });
        return out;
      }
      if (isWire(obj)) {
        if (f.inFlame) out.push({ id: 'lift', label: '提起铂丝离开外焰', primary: f.loaded ? false : true });
        if (f.loaded) out.push({ id: 'toFlame', label: f.inFlame ? '铂丝正在外焰上' : '伸入外焰观察焰色', primary: !f.inFlame, disabled: !!f.inFlame });
        else if (f.wireWet) out.push({ id: 'toFlame', label: '在外焰上灼烧至无色', primary: true, disabled: !!f.inFlame });
        else if (f.wireClean) out.push({ id: 'toFlame', label: '伸入外焰预热', primary: false, disabled: !!f.inFlame });
        out.push({ id: 'washWire', label: f.loaded ? '蘸稀盐酸洗涤（清除残留）' : '蘸取稀盐酸洗涤', primary: !!f.burned || (!f.loaded && !f.wireWet && !f.inFlame) });
        return out;
      }
      if (isGlass(obj)) {
        if (f.viewing) out.push({ id: 'removeGlass', label: '移回台面平放', primary: true });
        else out.push({ id: 'view', label: '移到焰色灯前（观察钾焰）', primary: true });
        return out;
      }
      if (isWash(obj)) return [{ id: 'dipWire', label: '用铂丝蘸取稀盐酸', primary: true }];
      var key = bottleKey(obj);
      if (key) {
        var block = f.loaded ? '铂丝上还有残留试样' : (f.wireWet ? '铂丝还蘸着稀盐酸' : (!f.wireClean ? '铂丝尚未洗净灼烧' : ''));
        return [{ id: 'load', label: '用铂丝蘸取试样（' + SAMPLES[key].short + '）', primary: !block, disabled: !!block, hint: block ? '先完成：蘸稀盐酸 → 外焰灼烧至无色 → 再蘸取试样。' : '铂丝蘸取少量固体后，伸入外焰灼烧观察焰色。' }];
      }
      return out;
    },
    act: function (S, obj, id) {
      var f = S.flags, b = K.obj(S, 'burner'), bd = b.data;
      if (id === 'ignite') {
        if (bd.lit) return msg('焰色灯已经点燃，可直接进行焰色观察。', '');
        bd.lit = true; f.everLit = true; bd.flameKey = 'base';
        var now = K.nowSec(), prev = Array.isArray(bd.flameColor) ? bd.flameColor.slice() : BASE.slice();
        bd.flameColorFrom = prev; bd.flameColorAt = now; bd.flameColorDur = 0.5; bd.flameColor = BASE.slice();
        K.fx(S, 1.8);
        return msg('点燃焰色灯：调节空气调节环使火焰稳定、呈淡蓝色（外焰温度最高）；铂丝应放在外焰上灼烧。', 'ok');
      }
      if (id === 'snuff') {
        if (!bd.lit) return msg('焰色灯还没有点燃。', '');
        extractWire(S);
        var w = K.obj(S, 'wire'); K.home(w);
        bd.lit = false; bd.flameKey = 'base'; bd.flameColor = BASE.slice(); delete bd.flameColorFrom; delete bd.flameColorAt; delete bd.flameColorDur;
        K.fx(S, 1.2);
        return msg('熄灭焰色灯：关闭燃气/用灯帽盖灭，不能用嘴吹；火焰熄灭后整理台面。', 'ok');
      }
      if (id === 'tidy') return tidyBench(S);
      if (id === 'burnWire') return burnWire(S);
      if (id === 'lift') return liftWire(S);
      if (id === 'toFlame') return burnWire(S);
      if (id === 'washWire' || id === 'dipWire') return washWire(S);
      if (id === 'view') return setViewing(S, true);
      if (id === 'removeGlass') return setViewing(S, false);
      if (id === 'load') { var k = bottleKey(obj); if (k) return loadSample(S, k); }
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      var f = S.flags, wire = K.obj(S, 'wire'), w = K.obj(S, 'wire');
      if (isWire(src) && isWash(dst)) {
        var rw = washWire(S);
        return { handled: true, msg: rw.msg, tone: rw.tone || '' };
      }
      if (isWire(src) && isBurner(dst)) {
        var rb = burnWire(S);
        if (rb.tone === 'warn' && !f.inFlame) K.home(wire);
        return { handled: true, msg: rb.msg, tone: rb.tone || '' };
      }
      if (isWire(src) && isSolidBottle(dst)) {
        var key = bottleKey(dst), rl = loadSample(S, key);
        return { handled: true, msg: rl.msg, tone: rl.tone || '' };
      }
      if (isGlass(src) && (isBurner(dst) || (isWire(dst) && f.inFlame))) {
        var rg = setViewing(S, true);
        return { handled: true, msg: rg.msg, tone: rg.tone || '' };
      }
      if (isGlass(src)) { K.home(src); return { handled: true, msg: '蓝色钴玻璃应移到焰色灯前（焰色观察时竖立），或平放在台面上。', tone: 'warn' }; }
      if (isWire(src)) { extractWire(S); K.home(src); return { handled: true, msg: '铂丝只能蘸取稀盐酸、蘸取六瓶固体试样，或放到焰色灯外焰上灼烧。', tone: 'warn' }; }
      if (isWash(src)) { K.home(src); return { handled: true, msg: '稀盐酸烧杯固定在台面上用于洗涤铂丝，不能倾倒到其他物件上。', tone: 'warn' }; }
      if (isSolidBottle(src)) { K.home(src); return { handled: true, msg: '本实验的固体试样用铂丝蘸取，不能把整瓶试剂倒到其他物件上。', tone: 'warn' }; }
      if (dst.uid === 'wire') { if (!src.fixed) K.home(src); return { handled: true, msg: '不要向铂丝上直接倒试剂；请用铂丝蘸取试样。', tone: 'warn' }; }
      if (isGlass(dst)) { if (!src.fixed) K.home(src); return { handled: true, msg: '蓝色钴玻璃用于挡在火焰前滤光，不能在上面放置其他物件。', tone: 'warn' }; }
      if (isBurner(dst)) { if (!src.fixed) K.home(src); return { handled: true, msg: '焰色灯用于灼烧铂丝；请把铂丝伸入外焰，其他物件不要放到焰色灯上。', tone: 'warn' }; }
      if (isWash(dst)) { if (!src.fixed) K.home(src); return { handled: true, msg: '稀盐酸烧杯只用于蘸洗铂丝。', tone: 'warn' }; }
      if (isSolidBottle(dst)) { if (!src.fixed) K.home(src); return { handled: true, msg: '固体试样瓶只供铂丝蘸取，不要把其他物件放进去。', tone: 'warn' }; }
      return null;
    },
    blankDrop: function (S, src) {
      if (!src) return null;
      var f = S.flags;
      if (isWire(src)) {
        if (!f.inFlame) return null;
        extractWire(S);
        return { handled: true, msg: f.loaded ? '把铂丝从外焰移到台面：铂丝上仍残留上次试样，换样前须蘸稀盐酸洗净并在外焰上灼烧至无色。' : '把铂丝从外焰移到台面上。', tone: f.loaded ? 'warn' : '' };
      }
      if (isGlass(src)) {
        if (!f.viewing) return null;
        f.viewing = false; src.data.viewing = false;
        if (f.inFlame && f.flameKey === 'k') {
          f.flameKey = 'kMask'; setFlame(S, 'kMask', FLAME.kMask, 0.7); f.kMasked = true;
          return { handled: true, msg: '把蓝色钴玻璃从灯前移开并平放到台面：钾焰的紫色被钠黄光掩盖而重新显黄色；观察钾焰时需把钴玻璃竖立在灯前。', tone: 'warn' };
        }
        return { handled: true, msg: '把蓝色钴玻璃平放到台面上。', tone: '' };
      }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags, b = K.obj(S, 'burner'), bd = b.data;
      if (isBurner(obj)) {
        if (!bd.lit) return '未点燃';
        if (f.inFlame && f.loaded) {
          if (f.flameKey === 'k') return '钾焰：紫色（透过钴玻璃）';
          if (f.flameKey === 'kMask') return '钾焰：黄色（未加钴玻璃）';
          return SAMPLES[f.loaded].label + '焰：' + SAMPLES[f.loaded].result + '火焰';
        }
        return '已点燃 · 外焰灼烧';
      }
      if (isWire(obj)) {
        if (f.inFlame && f.loaded) return '外焰上：' + SAMPLES[f.loaded].short;
        if (f.loaded) return '蘸有 ' + SAMPLES[f.loaded].short + (f.burned ? '（已灼烧）' : '');
        if (f.wireWet) return '蘸有稀盐酸，待灼烧';
        if (f.wireClean) return '洁净、无色';
        return '待洗涤';
      }
      if (isGlass(obj)) return f.viewing ? '竖立在灯前（滤去黄光）' : '平放在台面';
      if (isWash(obj)) return '稀盐酸 · 洗涤铂丝';
      var key = bottleKey(obj);
      if (key) return f.observed[key] ? '已观察：' + SAMPLES[key].result : '待检验';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (K.obj(S, 'burner').data.lit && !f.inFlame && !allTested(f)) out.push({ uid: 'burner', text: '焰色灯已点燃，外焰温度最高', tone: '' });
      if (f.inFlame && f.loaded) {
        if (f.flameKey === 'k') out.push({ uid: 'burner', text: '钾（K₂CO₃）透过蓝色钴玻璃：紫色火焰', tone: 'ok' });
        else if (f.flameKey === 'kMask') out.push({ uid: 'burner', text: '钾焰未加蓝色钴玻璃：钠黄光掩盖紫色，火焰呈黄色', tone: 'warn' });
        else out.push({ uid: 'burner', text: SAMPLES[f.loaded].label + '（' + SAMPLES[f.loaded].short + '）：' + SAMPLES[f.loaded].result + '火焰', tone: 'ok' });
      }
      if (f.observed.na && !(f.inFlame && f.flameKey === 'na')) out.push({ uid: 'burner', text: '钠（Na₂CO₃）：黄色火焰', tone: 'ok' });
      if (f.observed.k && !(f.inFlame && f.flameKey === 'k')) out.push({ uid: 'burner', text: '钾（K₂CO₃）透过蓝色钴玻璃：紫色火焰', tone: 'ok' });
      if (f.observed.ca && !(f.inFlame && f.flameKey === 'ca')) out.push({ uid: 'burner', text: '钙（CaCl₂）：砖红色火焰', tone: 'ok' });
      if (f.observed.sr && !(f.inFlame && f.flameKey === 'sr')) out.push({ uid: 'burner', text: '锶（SrCl₂）：洋红色火焰', tone: 'ok' });
      if (f.observed.ba && !(f.inFlame && f.flameKey === 'ba')) out.push({ uid: 'burner', text: '钡（BaCl₂）：黄绿色火焰', tone: 'ok' });
      if (f.observed.cu && !(f.inFlame && f.flameKey === 'cu')) out.push({ uid: 'burner', text: '铜（CuSO₄）：绿色火焰', tone: 'ok' });
      if (f.kGlass) out.push({ uid: 'cglass', text: '蓝色钴玻璃滤去钠黄光，钾焰显紫色', tone: 'ok' });
      if (f.wireWet && !f.inFlame) out.push({ uid: 'wire', text: '铂丝蘸有稀盐酸，待灼烧至无色', tone: '' });
      if (allTested(f)) out.push({ uid: 'burner', text: '焰色试验完成：Na 黄、K 紫、Ca 砖红、Sr 洋红、Ba 黄绿、Cu 绿', tone: '' });
      if (f.tidied) out.push({ uid: 'burner', text: '焰色灯已熄灭，台面整理完毕', tone: '' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags, b = K.obj(S, 'burner'), bd = b.data, n = countObserved(f);
      var flameNow = !bd.lit ? '未点燃' : (f.inFlame && f.flameKey === 'k' ? '紫色（透过钴玻璃）' : (f.inFlame && f.flameKey === 'kMask' ? '黄色（未加钴玻璃）' : (f.inFlame && f.loaded ? SAMPLES[f.loaded].result + '火焰' : '外焰稳定燃烧')));
      return [
        { label: '焰色灯', value: bd.lit ? '已点燃 · ' + flameNow : '未点燃' },
        { label: '铂丝', value: f.loaded ? ('蘸有 ' + SAMPLES[f.loaded].short + (f.burned ? '（已灼烧，有残留）' : '（待灼烧）')) : (f.wireWet ? '蘸有稀盐酸，待灼烧至无色' : (f.wireClean ? '洁净、无色' : '待蘸稀盐酸洗涤')) },
        { label: '蓝色钴玻璃', value: f.viewing ? '竖立在焰色灯前（滤去黄光）' : '平放在台面' },
        { label: 'Na（Na₂CO₃）', value: sampleResultText('na', f) },
        { label: 'K（K₂CO₃）', value: sampleResultText('k', f) },
        { label: 'Ca（CaCl₂）', value: sampleResultText('ca', f) },
        { label: 'Sr（SrCl₂）', value: sampleResultText('sr', f) },
        { label: 'Ba（BaCl₂）', value: sampleResultText('ba', f) },
        { label: 'Cu（CuSO₄）', value: sampleResultText('cu', f) },
        { label: '进度与原理', value: n + '/6 种试样已观察；焰色是元素本身的性质（物理变化）；Na 黄光会掩盖 K 紫光，观察 K 焰必须透过蓝色钴玻璃；换样前须用稀盐酸洗净灼烧至无色，不能用玻璃棒代替铂丝。' }
      ];
    },
    result: function (S) {
      var f = S.flags;
      if (!(allTested(f) && f.tidied && f.kGlass)) return null;
      return {
        ok: true,
        title: '焰色试验 · 钠、钾、钙、锶、钡、铜的焰色',
        lines: [
          '① 操作规范：每次换样前，把铂丝蘸取稀盐酸，放在外焰上灼烧至无色；再用铂丝蘸取试样，在外焰上灼烧观察火焰颜色。不能用玻璃棒代替铂丝（玻璃含钠，灼烧呈黄色干扰）。',
          '② 钠（Na₂CO₃）：灼烧时火焰呈明亮黄色；钠黄光很强，会掩盖钾的紫色，所以观察钾焰时必须滤去黄光。',
          '③ 钾（K₂CO₃）：把蓝色钴玻璃竖立在焰色灯前，透过钴玻璃观察，火焰呈紫色；未加钴玻璃时由于微量钠的黄光掩盖，火焰呈黄色。',
          '④ 钙（CaCl₂）：火焰呈砖红色；⑤ 锶（SrCl₂）：火焰呈洋红色；⑥ 钡（BaCl₂）：火焰呈黄绿色；⑦ 铜（CuSO₄·5H₂O）：火焰呈绿色。',
          '⑧ 结论与原理：焰色试验是元素本身的性质（与金属元素有关，与化合物种类无关），属于物理变化；观察结束后熄灭焰色灯、整理台面并记录现象。',
          '⑨ 易错点：换样前未用稀盐酸洗净灼烧至无色会造成试样污染；观察钾焰必须透过蓝色钴玻璃；钡盐有毒，含钡、含铜废液分别倒入相应废液桶。'
        ],
        exp: '焰色试验',
        sum: '焰色试验：用铂丝蘸取试样在外焰上灼烧，焰色是元素本身的性质，属于物理变化。Na₂CO₃ 火焰呈黄色；K₂CO₃ 火焰呈紫色（须透过蓝色钴玻璃滤去钠黄光）；CaCl₂ 火焰呈砖红色；SrCl₂ 火焰呈洋红色；BaCl₂ 火焰呈黄绿色；CuSO₄ 火焰呈绿色。每次换样前必须用稀盐酸洗净铂丝并灼烧至无色，不能用玻璃棒代替铂丝。'
      };
    }
  });
})();
