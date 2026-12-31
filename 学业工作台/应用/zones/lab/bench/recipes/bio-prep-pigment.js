
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function addToMortar(S, src, dst, field, text) {
    var f = S.flags, m = K.obj(S, 'mortar');
    if (f[field]) return msg('研钵中已经加入过' + src.label + '了。', 'warn');
    f[field] = true; m.data[field] = true; K.home(src);
    return msg(text, 'ok');
  }
  function grind(S) {
    var f = S.flags, m = K.obj(S, 'mortar');
    if (!f.ethanol) return msg('先向研钵中加入无水乙醇：色素溶于有机溶剂，研磨后得到色素提取液。', 'warn');
    if (!f.caco3) return msg('先加入少量碳酸钙：中和细胞液中的有机酸，防止研磨时叶绿素被破坏。', 'warn');
    if (!f.sio2) return msg('先加入少量二氧化硅：使研磨更充分，色素提取更完全。', 'warn');
    if (f.grind) return msg('研钵中的叶片已充分研磨，得到深绿色色素提取液。', 'warn');
    f.grind = true; m.data.grind = true;
    var r = msg('握紧研杵缓慢用力研磨：叶片被研磨成匀浆，得到深绿色色素提取液（无乙醇、无 CaCO₃ 或 SiO₂ 都会使提取效果变差）。', 'ok'); r.fxUid = 'mortar'; return r;
  }
  function wetRod(S, rod) {
    var f = S.flags;
    if (!f.grind) return msg('先把叶片研磨充分，得到色素提取液，再用玻璃棒蘸取。', 'warn');
    if (f.origin) return msg('滤液细线已经画好，玻璃棒可以放回台面。', '');
    f.wet = true; rod.data.tipColor = [58, 108, 54]; K.home(rod);
    return msg('用玻璃棒一端在研钵中蘸取少量深绿色滤液；下一步在滤纸条的滤液细线上均匀画 2–3 次。', 'ok');
  }
  function drawLine(S, strip, rod) {
    var f = S.flags;
    if (!f.wet) return msg('玻璃棒还没蘸取色素提取液：先把玻璃棒拖到研钵上蘸取滤液。', 'warn');
    f.origin = true; f.wet = false; strip.data.origin = true; rod.data.tipColor = null; K.home(rod);
    var r = msg('用玻璃棒蘸取滤液，沿滤纸条的铅笔细线均匀画 2–3 次，每次干后再画；细线呈深绿色且细而直，层析后色素带才不会重叠。', 'ok'); r.fxUid = 'strip'; return r;
  }
  function soakStrip(S, strip, beaker) {
    var f = S.flags, b = K.obj(S, 'beaker');
    if (!f.origin) return msg('滤纸条上还没画滤液细线，先用玻璃棒蘸取滤液画线。', 'warn');
    if (f.soaked) return msg('滤纸条已经放入烧杯中，正在层析。', 'warn');
    strip.x = b.x; strip.z = b.z; f.soaked = true;
    var r = msg('把滤纸条放入盛有层析液的烧杯中：滤纸条下端浸入层析液，滤液细线保持在液面以上，不能浸入层析液。层析液沿滤纸条向上扩散。', 'ok'); r.fxUid = 'beaker'; return r;
  }
  function observe(S) {
    var f = S.flags, b = K.obj(S, 'beaker'), st = K.obj(S, 'strip');
    if (!f.soaked) return msg('先把画好滤液细线的滤纸条放入盛有层析液的烧杯中。', 'warn');
    if (f.developed) return msg('滤纸条上已出现 4 条清晰色素带：自上而下为橙黄色、黄色、蓝绿色、黄绿色。', '');
    f.developed = true; b.data.running = false; st.data.developed = true;
    var r = msg('取出滤纸条：自上而下出现 4 条色素带——胡萝卜素（橙黄色，最上、最窄）、叶黄素（黄色）、叶绿素a（蓝绿色，最宽）、叶绿素b（黄绿色，最下）。', 'ok'); r.fxUid = 'strip'; return r;
  }

  K.add({
    id: 'bio-prep-pigment', station: 'prep', subject: 'bio', title: '绿叶中色素的提取和分离',
    goal: '用无水乙醇提取菠菜叶中的色素，用纸层析法把色素分离：依次加入无水乙醇、CaCO₃、SiO₂ 并研磨，用玻璃棒画滤液细线，放入层析液，观察并记录滤纸条上的 4 条色素带。',
    note: ['提取：向研钵中的菠菜叶依次加入无水乙醇（溶解色素）、少量 CaCO₃（防止叶绿素被破坏）、少量 SiO₂（使研磨充分），再充分研磨得到深绿色提取液。', '画线：用玻璃棒蘸取少量滤液，在滤纸条距底端约 1 cm 的铅笔细线上均匀画 2–3 次，晾干后再画，细线要细而直。', '层析：把滤纸条放入盛有层析液的烧杯中，滤液细线必须高于层析液面，不能浸入层析液（色素会溶解到层析液中）。', '分离原理：各色素在层析液中的溶解度不同，溶解度大的随层析液在滤纸上扩散得快；滤纸条上自上而下依次为胡萝卜素、叶黄素、叶绿素a、叶绿素b。'],
    safety: ['无水乙醇易燃，实验时远离酒精灯等明火，用后立即盖紧瓶塞。', '层析液含石油醚、丙酮等挥发性有机溶剂，有刺激性且有毒性，须在通风处操作并戴护目镜，不要用手直接接触。', '取用 CaCO₃、SiO₂ 粉末时动作轻缓，避免粉尘飞扬吸入。'],
    setup: function (S) {
      K.mk(S, { uid: 'mortar', model: 'mortar', label: '研钵', x: -0.52, z: 0.02, fixed: true, data: { leaf: true, ethanol: false, caco3: false, sio2: false, grind: false } });
      K.mk(S, { uid: 'ethanol', model: 'dropperBottle', label: '无水乙醇', x: -0.76, z: -0.18, data: { color: [226, 236, 240], glass: 'clear', level: 0.56, tagColor: [72, 128, 166] } });
      K.mk(S, { uid: 'caco3', model: 'reagentBottle', label: '碳酸钙（广口瓶）', x: -0.58, z: -0.21, data: { wide: true, powder: true, powderColor: [240, 238, 228], level: 0.5, stopper: 'glass', tagColor: [190, 74, 62] } });
      K.mk(S, { uid: 'sio2', model: 'reagentBottle', label: '二氧化硅（广口瓶）', x: -0.40, z: -0.21, data: { wide: true, powder: true, powderColor: [220, 220, 214], level: 0.42, stopper: 'glass', tagColor: [108, 118, 128] } });
      K.mk(S, { uid: 'rod', model: 'glassRod', label: '玻璃棒', x: -0.74, z: 0.12, data: { tipColor: null } });
      K.mk(S, { uid: 'beaker', model: 'beaker', label: '烧杯', x: 0.24, z: -0.06, fixed: true, data: { level: 0.24, liquidColor: [232, 238, 214] } });
      K.mk(S, { uid: 'strip', model: 'chromatographyStrip', label: '层析滤纸条', x: 0.56, z: 0.04, data: { origin: false, developed: false } });
      S.flags = { ethanol: false, caco3: false, sio2: false, grind: false, wet: false, origin: false, soaked: false, developed: false };
    },
    steps: [
      { text: '向研钵中加入无水乙醇（溶解色素）', hint: '把无水乙醇滴瓶拖到研钵上松手；乙醇作为有机溶剂溶解叶绿素和类胡萝卜素。', target: function (S) { return S.flags.ethanol ? null : 'ethanol'; }, done: function (S) { return !!S.flags.ethanol; } },
      { text: '向研钵中加入少量碳酸钙', hint: '把碳酸钙广口瓶拖到研钵上松手（用药匙取少量）；CaCO₃ 中和有机酸，防止研磨时叶绿素被破坏。', target: function (S) { return S.flags.ethanol && !S.flags.caco3 ? 'caco3' : null; }, done: function (S) { return !!S.flags.caco3; } },
      { text: '向研钵中加入少量二氧化硅', hint: '把二氧化硅广口瓶拖到研钵上松手（用药匙取少量）；SiO₂ 增大摩擦，使研磨更充分。', target: function (S) { return S.flags.caco3 && !S.flags.sio2 ? 'sio2' : null; }, done: function (S) { return !!S.flags.sio2; } },
      { text: '用研杵充分研磨菠菜叶，得到深绿色色素提取液', hint: '选中研钵，点“充分研磨”；研磨液越充分，色素提取越完全。', target: function (S) { return S.flags.sio2 && !S.flags.grind ? 'mortar' : null; }, done: function (S) { return !!S.flags.grind; } },
      { text: '用玻璃棒蘸取滤液，在滤纸条的滤液细线上均匀画 2–3 次', hint: '先把玻璃棒拖到研钵上蘸取滤液，再把玻璃棒拖到层析滤纸条上画线；也可用选中物件后的按钮。', target: function (S) { if (!S.flags.grind || S.flags.origin) return null; return S.flags.wet ? 'strip' : 'rod'; }, done: function (S) { return !!S.flags.origin; } },
      { text: '把滤纸条放入盛有层析液的烧杯中（滤液细线不能浸入层析液）', hint: '把层析滤纸条拖到烧杯上松手；滤纸条下端浸入层析液，滤液细线保持在液面以上。', target: function (S) { return S.flags.origin && !S.flags.soaked ? 'strip' : null; }, done: function (S) { return !!S.flags.soaked; } },
      { text: '观察滤纸条上的色素带，记录 4 条带的颜色与顺序', hint: '选中层析滤纸条或烧杯，点“观察色素带”；自上而下依次为橙黄、黄、蓝绿（最宽）、黄绿。', target: function (S) { var f = S.flags; return f.soaked && !f.developed ? 'strip' : null; }, done: function (S) { return !!S.flags.developed; } },
      { text: '核对色素带结果的解释并记入记录本', hint: '右栏说明各色素在层析液中溶解度与扩散快慢的关系；确认后点“记入记录本”。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'mortar') {
        if (f.grind) return [];
        return [{ id: 'grind', label: '充分研磨（研杵研磨叶片）', primary: true, hint: '需先加入无水乙醇、碳酸钙和二氧化硅' }];
      }
      if (obj.uid === 'ethanol') return [{ id: 'add', label: '滴入研钵（溶解色素）', primary: !f.ethanol, disabled: !!f.ethanol }];
      if (obj.uid === 'caco3') return [{ id: 'add', label: '用药匙加入研钵（防止叶绿素被破坏）', primary: !f.caco3, disabled: !!f.caco3 }];
      if (obj.uid === 'sio2') return [{ id: 'add', label: '用药匙加入研钵（使研磨充分）', primary: !f.sio2, disabled: !!f.sio2 }];
      if (obj.uid === 'rod') {
        if (!f.wet) return [{ id: 'dip', label: '蘸取研钵中的滤液', primary: true, disabled: !f.grind || f.origin }];
        return [{ id: 'draw', label: '在滤纸条细线上画 2–3 次', primary: true }];
      }
      if (obj.uid === 'strip') {
        if (f.developed) return [{ id: 'look', label: '已观察到 4 条色素带', disabled: true }];
        if (f.soaked) return [{ id: 'observe', label: '观察色素带（取出滤纸条）', primary: true }];
        if (f.wet) return [{ id: 'draw', label: '用玻璃棒在细线上画滤液细线', primary: true }];
        return [];
      }
      if (obj.uid === 'beaker') {
        if (f.soaked && !f.developed) return [{ id: 'observe', label: '观察色素带（取出滤纸条）', primary: true }];
        return [];
      }
      return [];
    },
    act: function (S, obj, id) {
      if (obj.uid === 'mortar' && id === 'grind') return grind(S);
      if (obj.uid === 'ethanol' && id === 'add') return addToMortar(S, obj, null, 'ethanol', '向研钵中加入适量无水乙醇：乙醇是有机溶剂，能溶解叶片中的叶绿素和类胡萝卜素。');
      if (obj.uid === 'caco3' && id === 'add') return addToMortar(S, obj, null, 'caco3', '向研钵中加入少量碳酸钙：中和细胞液中的有机酸，防止研磨时叶绿素被破坏。');
      if (obj.uid === 'sio2' && id === 'add') return addToMortar(S, obj, null, 'sio2', '向研钵中加入少量二氧化硅：增大研磨时的摩擦，使叶片研磨更充分，色素提取更完全。');
      if (obj.uid === 'rod' && id === 'dip') return wetRod(S, obj);
      if (obj.uid === 'rod' && id === 'draw') return drawLine(S, K.obj(S, 'strip'), obj);
      if (obj.uid === 'strip' && id === 'draw') return drawLine(S, obj, K.obj(S, 'rod'));
      if (id === 'observe') return observe(S);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst) return null;
      if ((src.uid === 'ethanol' || src.uid === 'caco3' || src.uid === 'sio2') && dst.uid === 'mortar') {
        var f = S.flags;
        if (src.uid === 'ethanol' && f.ethanol) return { handled: false, msg: '研钵中已经加入过无水乙醇。', tone: 'warn' };
        if (src.uid === 'caco3' && f.caco3) return { handled: false, msg: '研钵中已经加入过碳酸钙。', tone: 'warn' };
        if (src.uid === 'sio2' && f.sio2) return { handled: false, msg: '研钵中已经加入过二氧化硅。', tone: 'warn' };
        var r = src.uid === 'ethanol' ? addToMortar(S, src, dst, 'ethanol', '向研钵中加入适量无水乙醇：溶解叶片中的色素。')
          : src.uid === 'caco3' ? addToMortar(S, src, dst, 'caco3', '向研钵中加入少量碳酸钙：防止研磨时叶绿素被破坏。')
            : addToMortar(S, src, dst, 'sio2', '向研钵中加入少量二氧化硅：使研磨更充分。');
        return { handled: r.tone === 'ok', msg: r.msg, tone: r.tone || '' };
      }
      if (src.model === 'dropperBottle' && dst.uid !== 'mortar') {
        return { handled: false, msg: '本实验的乙醇、碳酸钙、二氧化硅都要加入研钵中，不是滴入烧杯或滤纸条。', tone: 'warn' };
      }
      if (src.uid === 'rod' && dst.uid === 'mortar') {
        var r1 = wetRod(S, src);
        if (!src.data.tipColor) K.home(src);
        return { handled: r1.tone === 'ok', msg: r1.msg, tone: r1.tone || '' };
      }
      if (src.uid === 'rod' && dst.uid === 'strip') {
        var r2 = drawLine(S, dst, src);
        return { handled: r2.tone === 'ok', msg: r2.msg, tone: r2.tone || '' };
      }
      if (src.uid === 'strip' && dst.uid === 'beaker') {
        var r3 = soakStrip(S, src, dst);
        return { handled: r3.tone === 'ok', msg: r3.msg, tone: r3.tone || '' };
      }
      if (src.uid === 'strip' && dst.uid === 'mortar') {
        return { handled: false, msg: '不要把滤纸条插进研钵；应先用玻璃棒蘸取滤液、再在滤纸条上画细线。', tone: 'warn' };
      }
      if (src.uid === 'beaker' && dst.uid === 'strip') {
        return { handled: false, msg: '应把滤纸条放入烧杯的层析液中，而不是把烧杯倒到滤纸条上。', tone: 'warn' };
      }
      return null;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'mortar') return f.grind ? '深绿色提取液' : f.caco3 && f.sio2 ? '已加试剂 · 待研磨' : f.ethanol ? '已加乙醇' : '菠菜叶 · 待加乙醇';
      if (obj.uid === 'ethanol') return f.ethanol ? '已加入研钵' : '';
      if (obj.uid === 'caco3') return f.caco3 ? '已加入研钵' : '';
      if (obj.uid === 'sio2') return f.sio2 ? '已加入研钵' : '';
      if (obj.uid === 'rod') return f.wet ? '已蘸取深绿色滤液' : f.origin ? '已画滤液细线' : '';
      if (obj.uid === 'strip') return f.developed ? '4 条色素带' : f.soaked ? '层析中' : f.origin ? '已画滤液细线' : '待画滤液细线';
      if (obj.uid === 'beaker') return f.developed ? '层析完成' : f.soaked ? '层析中' : '层析液';
      return '';
    },
    phenomenon: function (S) {
      var f = S.flags, out = [];
      if (f.grind) out.push({ uid: 'mortar', text: '研磨液呈深绿色 · 色素已提取', tone: '' });
      if (f.origin && !f.developed) out.push({ uid: 'strip', text: '滤液细线细而直 · 深绿色', tone: '' });
      if (f.soaked && !f.developed) out.push({ uid: 'beaker', text: '层析液沿滤纸条上升 · 细线未浸入', tone: '' });
      if (f.developed) out.push({ uid: 'strip', text: '4 条色素带：橙黄→黄→蓝绿→黄绿', tone: 'ok' });
      return out;
    },
    readouts: function (S) {
      var f = S.flags;
      return [
        { label: '加入试剂', value: [f.ethanol ? '无水乙醇' : '', f.caco3 ? 'CaCO₃' : '', f.sio2 ? 'SiO₂' : ''].filter(Boolean).join(' + ') || '—' },
        { label: '研磨液颜色', value: f.grind ? '深绿色（色素已提取）' : '—' },
        { label: '滤液细线', value: f.origin ? '已画 2–3 次 · 深绿色' : '—' },
        { label: '层析结果', value: f.developed ? '4 条清晰色素带' : f.soaked ? '层析进行中' : '—' },
        { label: '色素带（自上而下）', value: f.developed ? '胡萝卜素（橙黄）→叶黄素（黄）→叶绿素a（蓝绿，最宽）→叶绿素b（黄绿）' : '—' },
        { label: '分离原理', value: '各色素在层析液中溶解度不同：溶解度大 → 扩散快 → 位于滤纸条上方' }
      ];
    },
    result: function (S) {
      var f = S.flags; if (!(f.soaked && f.developed)) return null;
      return {
        ok: true,
        title: '绿叶中色素的提取和分离 · 纸层析法',
        lines: [
          '提取：菠菜叶研磨后，无水乙醇溶解叶绿素和类胡萝卜素；碳酸钙中和有机酸，防止叶绿素被破坏；二氧化硅使研磨更充分。',
          '分离：用纸层析法，各色素在层析液中的溶解度不同，溶解度大的随层析液在滤纸上扩散得快；滤液细线细而直、且始终高于层析液面。',
          '结果：滤纸条上自上而下出现 4 条色素带——胡萝卜素（橙黄色，溶解度最大、扩散最快、带最窄）→ 叶黄素（黄色）→ 叶绿素a（蓝绿色，带最宽、含量最多）→ 叶绿素b（黄绿色，扩散最慢）。',
          '含量：叶绿素a 含量最多，叶绿素b 次之，胡萝卜素最少；叶绿素约占色素总量的 3/4，类胡萝卜素约占 1/4。'
        ],
        exp: '绿叶中色素的提取和分离（纸层析法）',
        sum: '无水乙醇提取、纸层析分离；自上而下：胡萝卜素（橙黄）→叶黄素（黄）→叶绿素a（蓝绿，最宽）→叶绿素b（黄绿）；溶解度大的色素扩散快。'
      };
    }
  });
})();
