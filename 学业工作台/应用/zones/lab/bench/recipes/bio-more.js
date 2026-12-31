
(function () {
  'use strict';
  var K = window.LabBenchRecipes;
  function msg(m, t) { return { msg: m, tone: t || '' }; }
  function microClarity(S) {
    var m = K.obj(S, 'micro').data;
    return Math.max(0, Math.min(1, 1 - Math.abs(m.focus - 72) / 26));
  }
  function microSync(S) {
    var f = S.flags, m = K.obj(S, 'micro').data, cl = microClarity(S);
    if (m.slide && m.light > 0) {
      if (m.objective === 10 && cl >= 0.84) f.lowFound = true;
      if (m.objective === 40 && cl >= 0.9) { f.highFound = true; f.viewed = true; }
    }
    f.focus = m.focus;
  }
  function loadSlide(S) {
    var m = K.obj(S, 'micro').data, sl = K.obj(S, 'mslide'), f = S.flags;
    if (m.slide) return msg('装片已经放在载物台上了。', 'warn');
    sl.hidden = true; m.slide = true; f.slideOn = true; m.objective = 10; m.focus = 52;
    f.lowFound = false; f.high = false; f.highFound = false; f.viewed = false;
    return msg('把紫色洋葱鳞片叶外表皮装片放到载物台上，用压片夹夹稳；先低倍镜观察正常细胞。', 'ok');
  }
  function addSucrose(S, bottle) {
    var f = S.flags, m = K.obj(S, 'micro').data;
    if (!f.viewed) return msg('先用低倍镜找到物像、换高倍镜调清晰，观察正常细胞形态后再加蔗糖溶液。', 'warn');
    if (f.sucroseAdded) return msg('盖玻片一侧已经滴加了蔗糖溶液。', 'warn');
    if (f.sucrose) return msg('已经完成蔗糖溶液引流。', 'warn');
    f.sucroseAdded = true;
    K.home(bottle);
    return msg('在盖玻片一侧滴加 0.3 g/mL 蔗糖溶液（滴管不要接触盖玻片）；下一步用吸水纸在另一侧吸引，使蔗糖溶液置换细胞外液。', 'ok');
  }
  function addWater(S, dropper) {
    var f = S.flags;
    if (!f.sucrose) return msg('先加 0.3 g/mL 蔗糖溶液并引流，观察到明显的质壁分离后再滴加清水。', 'warn');
    if (f.waterAdded) return msg('盖玻片一侧已经滴加了清水。', 'warn');
    if (f.restored) return msg('细胞已经复原。', 'warn');
    f.waterAdded = true;
    K.home(dropper);
    return msg('在盖玻片一侧滴加清水；下一步用吸水纸在另一侧吸引，让清水置换细胞外液。', 'ok');
  }
  function drawAbsorb(S, paper) {
    var f = S.flags, m = K.obj(S, 'micro').data, cl = microClarity(S);
    if (f.sucroseAdded && !f.sucrose) {
      if (!m.slide || m.light <= 0 || m.objective !== 40 || cl < 0.9) { f.sucroseAdded = false; return msg('先在高倍镜下调清晰并保持光源打开，再重复引流操作。', 'warn'); }
      f.sucrose = true; f.state = 'plasmolyzed'; paper.data.used = true;
      K.home(paper);
      return msg('用吸水纸在盖玻片另一侧吸引，重复引流 2–3 次，细胞外液被 0.3 g/mL 蔗糖溶液替换。细胞失水：液泡缩小、紫色加深，原生质层与细胞壁逐渐分离（质壁分离）。', 'ok');
    }
    if (f.waterAdded && !f.restored) {
      if (!f.sucrose) return msg('先完成蔗糖溶液引流。', 'warn');
      f.restored = true; f.state = 'restored'; paper.data.used = true;
      K.home(paper);
      return msg('用吸水纸在另一侧吸引，重复 2–3 次，细胞外液被清水替换。细胞吸水：液泡恢复变大、紫色变浅，原生质层重新紧贴细胞壁（质壁分离复原）。', 'ok');
    }
    if (f.sucrose && !f.waterAdded) return msg('现在不需要吸引：先在盖玻片一侧滴加清水。', 'warn');
    return msg('现在不需要用吸水纸吸引。', 'warn');
  }

  K.add({
    id: 'bio-micro-plasmolysis', station: 'micro', subject: 'bio', title: '观察植物细胞的质壁分离与复原',
    goal: '用紫色洋葱鳞片叶外表皮装片：低倍镜找到物像、高倍镜确认正常细胞，滴加 0.3 g/mL 蔗糖溶液并引流观察质壁分离，再滴加清水引流观察质壁分离复原。',
    note: ['先低倍镜（10×）找到物像，再换高倍镜（40×）只看细准焦螺旋；高倍镜下保持光源打开。', '引流法：在盖玻片一侧滴加试剂，另一侧用吸水纸吸引，重复 2–3 次，让试剂置换细胞外液。', '质壁分离：0.3 g/mL 蔗糖溶液浓度大于细胞液浓度 → 细胞失水 → 液泡缩小、紫色加深，原生质层与细胞壁分离。', '质壁分离复原：滴加清水 → 细胞外液浓度低于细胞液 → 细胞吸水 → 液泡变大、紫色变浅，原生质层重新紧贴细胞壁。'],
    safety: ['滴管不要碰到盖玻片或载物台；吸水纸轻按不要压碎盖玻片；换高倍镜用转换器，不要用手扳物镜。'],
    setup: function (S) {
      K.mk(S, { uid: 'micro', model: 'microscope', label: '光学显微镜', x: 0.02, z: -0.02, data: { slide: false, objective: 10, light: 0, focus: 52 } });
      K.mk(S, { uid: 'mslide', model: 'slideKit', label: '紫色洋葱外表皮装片', x: 0.44, z: 0.18, data: { liquid: true, sample: true, flattened: true, covered: true, sampleColor: [158, 118, 164], stainColor: [204, 232, 242] } });
      K.mk(S, { uid: 'sucrose', model: 'reagentBottle', label: '0.3 g/mL 蔗糖溶液', x: -0.56, z: -0.14, data: { color: [214, 232, 244], cap: [186, 122, 48], tagColor: [182, 118, 42] } });
      K.mk(S, { uid: 'water', model: 'dropperBottle', label: '清水滴管', x: -0.56, z: 0.14, data: { color: [208, 230, 244] } });
      K.mk(S, { uid: 'absorb', model: 'absorbPaper', label: '吸水纸', x: -0.56, z: 0.34, data: { used: false } });
      S.flags.slideOn = false; S.flags.lowFound = false; S.flags.high = false; S.flags.highFound = false; S.flags.viewed = false; S.flags.sucroseAdded = false; S.flags.sucrose = false; S.flags.waterAdded = false; S.flags.restored = false; S.flags.state = 'normal'; S.flags.focus = 52;
    },
    steps: [
      { text: '把装片拖到显微镜载物台上', hint: '选中装片拖到显微镜（或选中显微镜点“装上装片”）。', target: function (S) { return S.flags.slideOn ? null : 'mslide'; }, done: function (S) { return !!S.flags.slideOn; } },
      { text: '打开显微镜光源', hint: '选中显微镜点“打开光源”。', target: function (S) { return S.flags.slideOn && !K.obj(S, 'micro').data.light ? 'micro' : null; }, done: function (S) { return K.obj(S, 'micro').data.light > 0; } },
      { text: '低倍镜（10×）调焦找到物像', hint: '点“粗准焦螺旋 +”逐步上升镜筒，清晰度 ≥ 84% 即找到物像（约 3 下）。', target: function (S) { return !S.flags.lowFound ? 'micro' : null; }, done: function (S) { return !!S.flags.lowFound; } },
      { text: '换 40× 高倍镜并调清晰，观察正常细胞', hint: '点“换 40× 高倍镜”，再用“细准焦螺旋 +”调至清晰度 ≥ 90%：紫色大液泡几乎充满细胞，原生质层紧贴细胞壁。', target: function (S) { return S.flags.lowFound && !S.flags.viewed ? 'micro' : null; }, done: function (S) { return !!S.flags.viewed; } },
      { text: '滴加 0.3 g/mL 蔗糖溶液（盖玻片一侧）', hint: '把蔗糖溶液瓶拖到显微镜装片处（或选中蔗糖瓶点“滴加蔗糖溶液”）。', target: function (S) { return S.flags.viewed && !S.flags.sucroseAdded ? 'sucrose' : null; }, done: function (S) { return !!S.flags.sucroseAdded; } },
      { text: '用吸水纸在另一侧吸引，观察质壁分离', hint: '把吸水纸拖到显微镜装片处（或选中吸水纸点“在另一侧吸引”），重复引流 2–3 次。', target: function (S) { return S.flags.sucroseAdded && !S.flags.sucrose ? 'absorb' : null; }, done: function (S) { return !!S.flags.sucrose; } },
      { text: '在盖玻片一侧滴加清水', hint: '把清水滴管拖到显微镜装片处（或选中清水滴管点“滴加清水”）。', target: function (S) { return S.flags.sucrose && !S.flags.waterAdded ? 'water' : null; }, done: function (S) { return !!S.flags.waterAdded; } },
      { text: '再次用吸水纸吸引，观察质壁分离复原', hint: '把吸水纸拖到显微镜装片处（或选中吸水纸点“在另一侧吸引”）。', target: function (S) { return S.flags.waterAdded && !S.flags.restored ? 'absorb' : null; }, done: function (S) { return !!S.flags.restored; } },
      { text: '记录观察结果，记入记录本', hint: '右侧显示质壁分离与复原的结论和原因分析，确认后记入记录本。', target: function () { return null; }, done: function (S) { return !!S.recorded; } }
    ],
    actions: function (S, obj) {
      var f = S.flags, m = K.obj(S, 'micro').data, a = [];
      if (obj.uid === 'micro') {
        if (!m.slide) a.push({ id: 'load', label: '装上紫色洋葱外表皮装片', primary: true });
        a.push({ id: 'light', label: m.light ? '关闭光源' : '打开光源', primary: m.slide && !m.light });
        if (m.objective === 10) {
          a.push({ id: 'coarseUp', label: '粗准焦螺旋 +（上升镜筒）', primary: m.slide && m.light > 0 && !f.lowFound });
          a.push({ id: 'coarseDown', label: '粗准焦螺旋 −（下降镜筒）' });
          if (f.lowFound) a.push({ id: 'toHigh', label: '换 40× 高倍镜', primary: true });
          if (f.highFound) a.push({ id: 'toLow', label: '换回 10× 低倍镜' });
        } else {
          a.push({ id: 'fineUp', label: '细准焦螺旋 +', primary: !f.highFound });
          a.push({ id: 'fineDown', label: '细准焦螺旋 −' });
          a.push({ id: 'toLow', label: '换回 10× 低倍镜' });
        }
        if (m.slide) a.push({ id: 'resetFocus', label: '重置对焦' });
      } else if (obj.uid === 'sucrose') a.push({ id: 'drop', label: '滴加 0.3 g/mL 蔗糖溶液', primary: f.viewed && !f.sucroseAdded && !f.sucrose, disabled: !f.viewed || f.sucroseAdded || f.sucrose });
      else if (obj.uid === 'water') a.push({ id: 'drop', label: '滴加清水', primary: f.sucrose && !f.waterAdded && !f.restored, disabled: !f.sucrose || f.waterAdded || f.restored });
      else if (obj.uid === 'absorb') {
        var canS = f.sucroseAdded && !f.sucrose, canW = f.waterAdded && !f.restored;
        a.push({ id: 'draw', label: canS ? '在另一侧吸引（置换蔗糖溶液）' : '在另一侧吸引（置换清水）', primary: canS || canW, disabled: !canS && !canW });
      }
      return a;
    },
    act: function (S, obj, id) {
      if (obj.uid === 'micro') {
        var m = K.obj(S, 'micro').data, f = S.flags;
        if (id === 'load') return loadSlide(S);
        if (id === 'light') { m.light = m.light > 0 ? 0 : 1; microSync(S); return msg(m.light ? '光源已打开，视野明亮均匀。' : '已关闭光源。', ''); }
        if (id === 'coarseUp' || id === 'coarseDown') {
          if (m.objective === 40) return msg('高倍镜下只能用细准焦螺旋，用粗准焦螺旋容易压碎装片。', 'warn');
          if (!m.slide) return msg('先把装片放到载物台上。', 'warn');
          m.focus = Math.max(20, Math.min(96, m.focus + (id === 'coarseUp' ? 6 : -6))); microSync(S);
          var cl = microClarity(S);
          if (f.lowFound) return msg('低倍镜物像清晰（清晰度 ' + Math.round(cl * 100) + '%）：紫色洋葱表皮细胞呈长方形、排列整齐。可以换高倍镜了。', 'ok');
          return msg('粗准焦螺旋调焦中，清晰度 ' + Math.round(cl * 100) + '%（≥84% 即找到物像）。', '');
        }
        if (id === 'toHigh') {
          if (!m.slide) return msg('先放装片并打开光源。', 'warn');
          if (!f.lowFound) return msg('低倍镜还没找到清晰物像，不能直接换高倍镜。', 'warn');
          m.objective = 40; m.focus = 68; f.high = true; microSync(S);
          return msg('转换器换到 40× 高倍镜：视野变暗、细胞变大。现在只用细准焦螺旋微调（±2）。', 'ok');
        }
        if (id === 'toLow') { m.objective = 10; m.focus = 70; microSync(S); return msg('换回 10× 低倍镜，视野变亮、范围变大。', ''); }
        if (id === 'fineUp' || id === 'fineDown') {
          if (m.objective !== 40) return msg('低倍镜用粗准焦螺旋调焦即可。', 'warn');
          m.focus = Math.max(40, Math.min(96, m.focus + (id === 'fineUp' ? 2 : -2))); microSync(S);
          var cl2 = microClarity(S);
          if (f.highFound) return msg('高倍镜物像清晰（清晰度 ' + Math.round(cl2 * 100) + '%）：细胞呈长方形，紫色大液泡几乎充满细胞，原生质层紧贴细胞壁。', 'ok');
          return msg('细准焦螺旋微调中，清晰度 ' + Math.round(cl2 * 100) + '%（≥90% 即清晰）。', '');
        }
        if (id === 'resetFocus') { m.focus = m.objective === 40 ? 68 : 52; if (m.objective === 10) f.lowFound = false; f.highFound = false; microSync(S); return msg('已重置对焦。', ''); }
      }
      if (obj.uid === 'sucrose' && id === 'drop') return addSucrose(S, obj);
      if (obj.uid === 'water' && id === 'drop') return addWater(S, obj);
      if (obj.uid === 'absorb' && id === 'draw') return drawAbsorb(S, obj);
      return null;
    },
    drop: function (S, src, dst) {
      if (!dst || dst.uid !== 'micro') return null;
      var r = null;
      if (src.uid === 'mslide') r = loadSlide(S);
      else if (src.uid === 'sucrose') r = addSucrose(S, src);
      else if (src.uid === 'water') r = addWater(S, src);
      else if (src.uid === 'absorb') r = drawAbsorb(S, src);
      if (r) r.handled = true; return r;
    },
    tag: function (S, obj) {
      var f = S.flags;
      if (obj.uid === 'micro') {
        var m = obj.data, cl = microClarity(S);
        if (!m.slide) return '未装片';
        var st = f.restored ? '已复原' : (f.sucrose ? '质壁分离' : (f.viewed ? '正常细胞' : ''));
        return m.objective + '× · ' + Math.round(cl * 100) + '%' + (st ? ' · ' + st : '');
      }
      if (obj.uid === 'sucrose') return f.sucrose ? '已引流' : (f.sucroseAdded ? '已滴加' : '');
      if (obj.uid === 'water') return f.waterAdded ? '已滴加' : '';
      if (obj.uid === 'absorb') return (f.sucrose && !f.waterAdded) || f.restored ? '已使用' : '';
      return '';
    },
    readouts: function (S) {
      var f = S.flags, m = K.obj(S, 'micro').data, cl = microClarity(S);
      var state = f.restored ? '质壁分离复原（液泡变大、颜色变浅）' : f.sucrose ? '质壁分离（液泡缩小、颜色加深）' : f.viewed ? '正常细胞（原生质层紧贴细胞壁）' : (m.slide && m.light > 0 ? '观察中' : '未观察');
      var ops = [f.sucroseAdded ? '滴加蔗糖溶液' : '', f.sucrose ? '引流（质壁分离）' : '', f.waterAdded ? '滴加清水' : '', f.restored ? '引流（复原）' : ''].filter(Boolean).join(' → ') || '待开始';
      return [
        { label: '物镜', value: m.objective + '× ' + (m.objective === 10 ? '低倍镜' : '高倍镜') },
        { label: '光源', value: m.light > 0 ? '已打开' : '未打开' },
        { label: '清晰度', value: m.slide && m.light > 0 ? Math.round(cl * 100) + '%' : '—' },
        { label: '细胞状态', value: state },
        { label: '操作流程', value: ops }
      ];
    },
    result: function (S) {
      if (!S.flags.restored) return null;
      return {
        ok: true, title: '质壁分离与复原 · 紫色洋葱鳞片叶外表皮细胞',
        lines: ['正常细胞：紫色大液泡几乎充满细胞，原生质层紧贴细胞壁。', '滴加 0.3 g/mL 蔗糖溶液并引流：细胞外液浓度大于细胞液浓度，细胞失水 → 液泡缩小、紫色加深，原生质层与细胞壁逐渐分离（质壁分离）。', '滴加清水并引流：细胞外液浓度低于细胞液浓度，细胞吸水 → 液泡恢复变大、紫色变浅，原生质层重新紧贴细胞壁（质壁分离复原）。', '结论：原生质层相当于一层半透膜，且其伸缩性大于细胞壁；只有活细胞才能发生质壁分离与复原。'],
        exp: '观察植物细胞的质壁分离与复原', sum: '0.3 g/mL 蔗糖溶液使洋葱表皮细胞失水发生质壁分离，滴加清水后细胞吸水复原：原生质层相当于半透膜，其伸缩性大于细胞壁。'
      };
    },
    insetLabel: function (S) {
      var f = S.flags, m = K.obj(S, 'micro').data;
      if (!m.slide) return '未装片';
      return m.objective + '× · ' + (f.restored ? '质壁分离复原' : f.sucrose ? '质壁分离' : f.viewed ? '正常细胞' : '对焦中');
    },
    inset: function (ctx, w, h, S) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0a1014'; ctx.fillRect(0, 0, w, h);
      var f = S.flags, m = K.obj(S, 'micro').data, cl = microClarity(S);
      if (!m.slide || m.light <= 0) {
        ctx.fillStyle = '#7f93a0'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(m.slide ? '打开光源后可见视野' : '放上装片并打开光源', w / 2, h / 2); return;
      }
      var high = m.objective === 40, blur = (1 - cl) * (high ? 7 : 5), state = f.restored ? 'restored' : (f.sucrose ? 'plasmolyzed' : 'normal');
      ctx.save();
      if ('filter' in ctx) ctx.filter = 'blur(' + blur.toFixed(2) + 'px)';
      var g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, high ? '#dec3da' : '#cfb0cb'); g.addColorStop(1, '#705074');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      var cols = high ? 3 : 5, rows = high ? 3 : 5, cw = w / cols, ch = h / rows * 1.05;
      for (var r = -1; r <= rows; r++) for (var c = -1; c <= cols; c++) {
        var x = c * cw + (r % 2 ? cw * 0.5 : 0) + (high ? -cw * 0.15 : 0), y = r * ch * 0.72, pad = high ? 3 : 2;
        var cw0 = cw - pad * 2, ch0 = ch * 0.78;
        ctx.beginPath(); ctx.rect(x + pad, y + pad, cw0, ch0);
        if (state === 'plasmolyzed') {
          ctx.fillStyle = 'rgba(236, 214, 224, 0.52)'; ctx.fill();
          ctx.lineWidth = high ? 2.2 : 1.6; ctx.strokeStyle = '#f3e6f1'; ctx.stroke();
          var px = x + cw * 0.5, py = y + ch * 0.38, rx = cw0 * 0.3, ry = ch0 * 0.3;
          var pg = ctx.createLinearGradient(px - rx, py - ry, px + rx, py + ry);
          pg.addColorStop(0, '#a46aa8'); pg.addColorStop(0.55, '#7c4a82'); pg.addColorStop(1, '#5f3568');
          ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 6.283); ctx.fillStyle = pg; ctx.fill();
          ctx.lineWidth = high ? 2 : 1.4; ctx.strokeStyle = '#f2d9ee'; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(px, py, rx * 0.72, ry * 0.72, 0, 0, 6.283);
          ctx.fillStyle = 'rgba(88, 44, 104, 0.72)'; ctx.fill();
          ctx.beginPath(); ctx.arc(px + rx * 0.52, py, high ? 4 : 2.5, 0, 6.283); ctx.fillStyle = '#4c2b56'; ctx.fill();
        } else {
          var lg = ctx.createLinearGradient(x, y, x + cw, y + ch);
          if (state === 'restored') { lg.addColorStop(0, '#c39abd'); lg.addColorStop(0.55, '#9b70a0'); lg.addColorStop(1, '#7a5382'); }
          else { lg.addColorStop(0, '#b98bb4'); lg.addColorStop(0.55, '#8c5f8d'); lg.addColorStop(1, '#6f4a75'); }
          ctx.fillStyle = lg; ctx.fill();
          ctx.lineWidth = high ? 2.4 : 1.7; ctx.strokeStyle = '#f0dcec'; ctx.stroke();
          ctx.lineWidth = high ? 1.2 : 0.9; ctx.strokeStyle = 'rgba(244, 224, 240, 0.65)';
          ctx.beginPath(); ctx.rect(x + pad + 3, y + pad + 3, cw0 - 6, ch0 - 6); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x + cw * 0.5, y + ch * 0.38, cw * (high ? 0.2 : 0.13), ch * 0.15, 0, 0, 6.283);
          ctx.fillStyle = high ? 'rgba(224,196,222,0.5)' : 'rgba(214,186,214,0.4)'; ctx.fill();
          ctx.beginPath(); ctx.arc(x + cw * 0.66, y + ch * 0.2, high ? 5 : 3, 0, 6.283);
          ctx.fillStyle = '#5a3762'; ctx.fill();
        }
      }
      ctx.restore();
      var vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, w * 0.62);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(8,14,18,0.66)'; ctx.fillRect(0, h - 22, w, 22);
      var label = state === 'plasmolyzed' ? '质壁分离' : (state === 'restored' ? '质壁分离复原' : '正常细胞');
      ctx.fillStyle = cl >= (high ? 0.9 : 0.84) ? '#9ff2c0' : '#ffd38a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText((high ? '40× 高倍镜' : '10× 低倍镜') + ' · ' + label + ' · 清晰度 ' + Math.round(cl * 100) + '%', 8, h - 8);
    }
  });
})();
