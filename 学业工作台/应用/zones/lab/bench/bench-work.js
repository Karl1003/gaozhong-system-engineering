(function () {
  'use strict';
  var root = window, C = root.FullLab3DCore, M = root.LabBenchModels, K = root.LabBenchRecipes;
  if (!C || !M || !K || !root.document) return;
  var TABLE_Y = 0.85;
  var VIEW_STD = { yaw: -Math.PI / 2 + 0.36, pitch: -0.52, zoom: 1, label: '默认视角' };
  var VIEW_FOCUS = { yaw: -Math.PI / 2, pitch: -0.40, zoom: 1, label: '正对实验台' };
  var VIEW_PRESETS = {
    front: { yaw: -Math.PI / 2, pitch: -0.40, zoom: 1, label: '正对实验台' },
    top: { yaw: -Math.PI / 2, pitch: -1.0, zoom: 0.92, label: '俯视台面' },
    left: { yaw: -Math.PI / 2 + 0.62, pitch: -0.44, zoom: 1.03, label: '左侧视角' },
    right: { yaw: -Math.PI / 2 - 0.62, pitch: -0.44, zoom: 1.03, label: '右侧视角' }
  };
  var SHADOW_MESH = C.cylinder(1, 1, 0.002, 22, true);
  var LIGHTS = {
    ambient: 0.54,
    dir: [{ dir: C.norm([-0.38, 0.84, 0.46]), i: 0.62 }, { dir: C.norm([0.6, 0.42, 0.5]), i: 0.24 }],
    point: [{ pos: [0.08, 1.58, 0.55], i: 0.5, k: 0.85 }, { pos: [-0.85, 1.45, 0.35], i: 0.3, k: 1.1 }, { pos: [0.62, 1.08, 0.9], i: 0.18, k: 1.4 }]
  };
  var FOG = { color: [221, 230, 234], near: 20, far: 60 };
  var V = {
    open: false, mainOn: false, station: null, api: null, tasks: [], task: null, S: null,
    env: [], envKey: null, scene: null, items: [], objs: [], labelEls: {}, sel: null, dropHover: null, hover: null,
    cam: null, cssW: 960, cssH: 560, dpr: 1, yaw: VIEW_STD.yaw, pitch: VIEW_STD.pitch, zoom: 1, fit: 1.54,
    curYaw: VIEW_STD.yaw, curPitch: VIEW_STD.pitch, curZoom: 1, viewName: 'std', viewAnim: null,
    press: null, drag: null, orbit: null, dirty: true, raf: 0, lastDraw: 0, toastTimer: 0, pose: null,
    pulse: null, phens: [], phenEls: {}, nbHost: null, resSeen: '', el: null, canvas: null, ctx: null, ro: null, keysBound: false,
    refsOpen: false, refsTab: 'auto', refsQuery: '', focus: true, pane: null,
    drawerDefs: [], drawerStyle: null, drawerCur: { left: 0, mid: 0, right: 0 }, drawerTarget: { left: 0, mid: 0, right: 0 }, hoverDrawer: null,
    demo: null, demoPrevReaction: null, demoPrev: null, annOpen: true, annTab: 'step'
  };
  function $(id) { return root.document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function call(fn, ctx, args, fb) { if (typeof fn !== 'function') return fb; try { return fn.apply(ctx, args || []); } catch (e) { if (root.console && root.console.warn) root.console.warn('[LabBenchWork]', e); return fb; } }
  function findObj(S, uid) { if (!S || !S.objs) return null; for (var i = 0; i < S.objs.length; i++) if (S.objs[i].uid === uid) return S.objs[i]; return null; }
  function entry(uid) { for (var i = 0; i < V.objs.length; i++) if (V.objs[i].o.uid === uid) return V.objs[i]; return null; }
  function keyFor(def) { return V.station.id + ':' + def.id; }
  function nb() { return root.LabBenchNotebook || null; }
  function nbv() { return root.LabBenchNotebookView || null; }
  function catInfo(recipeId) { var B = root.LabBenchCatalog; return B && typeof B.info === 'function' ? B.info(recipeId) : null; }
  function mountNotebook() {
    if (!V.el || V.nbHost || !nb() || !nbv()) return;
    V.nbHost = call(nbv().ensure, nbv(), [V.el, {
      onClose: function () { if (V.el) V.el.classList.remove('nb-open'); if (V.open && V.mainOn) V.dirty = true; },
      onToast: function (m, t) { toast(m, t, false); },
      onChange: function () { updateNbCount(); }
    }], null);
  }
  function updateNbCount() { var el = $('lbwNbCount'); if (el) el.textContent = nb() ? nb().count() : 0; }
  function showNotebook(id) {
    mountNotebook();
    if (!nb() || !nbv()) return false;
    V.el.classList.add('nb-open');
    call(nbv().open, nbv(), [id || null], null);
    updateNbCount();
    return true;
  }
  function closeNotebook() { if (nbv() && nbv().isOpen()) call(nbv().close, nbv(), [], null); }
  function autoPhenomena(S) {
    var out = [], os = (S && S.objs) || [];
    for (var i = 0; i < os.length; i++) {
      var o = os[i], d = o && o.data; if (!o || o.hidden || !d) continue;
      var tags = [];
      if (d.gas || d.bubbles) tags.push('产生气泡');
      if (d.fume) tags.push('逸出黄绿色刺激性气体');
      if (d.precip) tags.push('生成沉淀');
      if (d.turbid) tags.push('溶液变浑浊');
      if (d.warm) tags.push('手触杯壁微热（放热）');
      if (d.oil && !d.oilQuiet) tags.push('液面出现油状液层');
      if (d.coated || d.deposit) tags.push('电极表面析出红色铜');
      if (d.steam) tags.push('逸出水蒸气');
      if (d.boiling) tags.push('液体沸腾');
      if (d.glow) tags.push('发出亮光');
      if (d.used) tags.push('吸水纸已渗湿');
      if (d.residue) tags.push('滤纸上留下不溶性泥沙');
      if (d.solid) tags.push('出现白色固体');
      if (tags.length) out.push({ uid: o.uid, text: tags.join('、'), tone: 'ok' });
    }
    return out;
  }
  function phenomenonList() {
    if (!V.task || !V.S) return [];
    var list = [], map = {};
    function put(uid, text, tone) {
      if (!uid || !text) return;
      if (map[uid]) {
        if (map[uid].text.indexOf(text) < 0) map[uid].text += ' · ' + text;
        if (tone === 'warn') map[uid].tone = 'warn';
        return;
      }
      var p = { uid: uid, text: text, tone: tone || 'ok' };
      map[uid] = p; list.push(p);
    }
    var spec = call(V.task.phenomenon, V.task, [V.S], []) || [];
    spec.forEach(function (p) { if (p) put(p.uid, p.text, p.tone || 'ok'); });
    autoPhenomena(V.S).forEach(function (p) { if (!map[p.uid]) put(p.uid, p.text, p.tone); });
    return list;
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function logOp(S, msg, tone) {
    if (!S || !msg) return;
    if (!S.oplog) S.oplog = [];
    var last = S.oplog[S.oplog.length - 1];
    if (last && last.text === msg) return;
    var d = new Date();
    S.oplog.push({ time: pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()), text: String(msg), tone: tone || '' });
    if (S.oplog.length > 60) S.oplog.shift();
  }
  function snapshotForNotebook(r) {
    var subjName = V.api && typeof V.api.subjectName === 'function' ? call(V.api.subjectName, V.api, [], '') : '';
    var ci = catInfo(V.task.id);
    var catalog = ci && ci.card ? { id: ci.card.id, title: ci.card.title, relation: ci.relation, relationLabel: root.LabBenchCatalog.relationLabel(ci.relation) } : null;
    return {
      subject: V.api ? V.api.subject : '', subjectName: subjName,
      station: V.station.id, stationName: V.station.fpName || V.station.name || '',
      taskId: V.task.id, title: V.task.title, goal: V.task.goal || '', catalog: catalog,
      steps: (V.task.steps || []).map(function (st) { return { text: st.text, done: !!call(st.done, null, [V.S], false) }; }),
      readouts: (call(V.task.readouts, V.task, [V.S], []) || []).map(function (x) { return { label: x.label, value: x.value }; }),
      phenomena: phenomenonList().map(function (p) { return p.text; }),
      ops: (V.S.oplog || []).map(function (o) { return { time: o.time, text: o.text, tone: o.tone || '' }; }),
      conclusion: r ? { title: r.title || '', lines: r.lines || [] } : null
    };
  }

  function handles(st) { return !!(st && K.byStation(st.id).length > 0 && M.count() > 0); }

  function ensureDom() {
    if (V.el) return;
    var o = root.document.createElement('div'); o.id = 'lbw'; o.className = 'lbw'; o.setAttribute('aria-hidden', 'true');
    o.innerHTML =
      '<div class="lbw-top">' +
        '<div class="lbw-title"><span class="lbw-badge" id="lbwModeBadge">台面操作模式</span><b class="lbw-station" id="lbwStation"></b><span class="lbw-sub" id="lbwSub"></span></div>' +
        '<div class="lbw-top-actions">' +
          '<button type="button" class="lbw-tbtn lbw-focusbtn" id="lbwFocusBtn" data-lbw="focus">沉浸实验态</button>' +
          '<button type="button" class="lbw-tbtn lbw-demobtn" data-lbw="demo">▶ 标准流程演示</button>' +
          '<button type="button" class="lbw-tbtn lbw-nbbtn" data-lbw="notebook">✎ 实验记录本 <i id="lbwNbCount">0</i></button>' +
          '<button type="button" class="lbw-tbtn lbw-refbtn" data-lbw="refs">▤ 真实资料库</button>' +
          '<button type="button" class="lbw-tbtn lbw-sfxbtn" id="lbwSfxBtn" data-lbw="sfx">🔊 音效</button>' +
          '<button type="button" class="lbw-tbtn" data-lbw="cam-reset">复位视角</button>' +
          '<button type="button" class="lbw-tbtn" data-lbw="tidy">物件归位</button>' +
          '<button type="button" class="lbw-tbtn" data-lbw="help">操作说明</button>' +
          '<button type="button" class="lbw-tbtn lbw-leave" data-lbw="leave">离开实验台 · Esc</button>' +
        '</div>' +
      '</div>' +
      '<div class="lbw-main" id="lbwMain">' +
        '<aside class="lbw-left">' +
          '<button type="button" class="lbw-pane-x" data-lbw="pane-close" aria-label="收起面板">×</button>' +
          '<section class="lbw-card"><div class="lbw-ch">实验卡 <span id="lbwTaskCount"></span></div><div id="lbwTasks"></div></section>' +
          '<section class="lbw-card"><div class="lbw-ch">实验便签 <em id="lbwNoteBadge" hidden>已记录</em></div><div id="lbwNote"></div></section>' +
        '</aside>' +
        '<section class="lbw-stage" id="lbwStage">' +
          '<div class="lbw-wrap" id="lbwWrap">' +
            '<canvas class="lbw-canvas" id="lbwCanvas" tabindex="0"></canvas>' +
            '<div class="lbw-phen" id="lbwPhen"></div>' +
            '<div class="lbw-labels" id="lbwLabels"></div>' +
            '<div class="lbw-toast" id="lbwToast"></div>' +
            '<div class="lbw-drophint" id="lbwDropHint"></div>' +
            '<div class="lbw-drawerhint" id="lbwDrawerHint"></div>' +
            '<div class="lbw-inset" id="lbwInset"><h5>目镜视野 <span id="lbwInsetSub"></span></h5><canvas id="lbwInsetCv" width="320" height="210"></canvas></div>' +
            '<div class="lbw-hint"><div class="lbw-hint-l"><span class="num" id="lbwStepNum"></span><span class="dots" id="lbwDots"></span></div><div class="txt"><b id="lbwStepText"></b><span id="lbwStepHint"></span><span class="last" id="lbwLast"></span></div></div>' +
          '</div>' +
          '<div class="lbw-frail" id="lbwFRail" aria-label="实验工具">' +
            '<button type="button" data-lbw="pane" data-pane="tasks"><i>实</i><span>实验</span></button>' +
            '<button type="button" data-lbw="pane" data-pane="steps"><i>步</i><span>步骤</span></button>' +
            '<button type="button" data-lbw="pane" data-pane="obj"><i>物</i><span>物件</span></button>' +
            '<button type="button" data-lbw="refs"><i>知</i><span>知识</span></button>' +
            '<button type="button" data-lbw="notebook"><i>记</i><span>记录</span></button>' +
          '</div>' +
          '<div class="lbw-cam" id="lbwCam" aria-label="视角控制">' +
            '<span class="lbw-cam-label" id="lbwViewLabel">正对实验台</span>' +
            '<div class="lbw-cam-row">' +
              '<button type="button" data-lbw="view" data-view="front" class="on">正对</button>' +
              '<button type="button" data-lbw="view" data-view="top">俯视</button>' +
              '<button type="button" data-lbw="view" data-view="left">左视</button>' +
              '<button type="button" data-lbw="view" data-view="right">右视</button>' +
              '<span class="sep"></span>' +
              '<button type="button" data-lbw="view" data-view="in" aria-label="放大">＋</button>' +
              '<button type="button" data-lbw="view" data-view="out" aria-label="缩小">－</button>' +
              '<span class="sep"></span>' +
              '<button type="button" class="lbw-cam-demo" data-lbw="demo">▶ 演示</button>' +
            '</div>' +
          '</div>' +
          '<div class="lbw-demo" id="lbwDemo" hidden>' +
            '<div class="lbw-demo-h"><b>▶ 标准流程演示</b><span id="lbwDemoProg"></span></div>' +
            '<div class="lbw-demo-now" id="lbwDemoNow"></div>' +
            '<div class="lbw-demo-prog"><i id="lbwDemoFill"></i></div>' +
            '<div class="lbw-demo-btns"><button type="button" id="lbwDemoPause" data-lbw="demo-pause">暂停</button><button type="button" id="lbwDemoAnn" data-lbw="ann-toggle">批注：开</button><button type="button" data-lbw="demo-exit">退出演示</button></div>' +
          '</div>' +
          '<div class="lbw-ann" id="lbwAnn" hidden>' +
            '<div class="lbw-ann-h">' +
              '<div class="lbw-ann-tabs"><button type="button" data-lbw="ann-tab" data-tab="step" class="on">本步批注</button><button type="button" data-lbw="ann-tab" data-tab="overview">实验总览</button></div>' +
              '<span class="lbw-ann-prog" id="lbwAnnProg"></span>' +
              '<button type="button" class="lbw-ann-fold" data-lbw="ann-toggle" aria-label="收起实验批注">收起</button>' +
            '</div>' +
            '<div class="lbw-ann-body" id="lbwAnnBody"></div>' +
          '</div>' +
          '<div class="lbw-ftools" id="lbwFTools">' +
            '<button type="button" data-lbw="focus-redo">↺ 重新开始</button>' +
            '<button type="button" data-lbw="cam-reset">◎ 最佳视角</button>' +
            '<button type="button" id="lbwFullBtn" data-lbw="focus-full">⛶ 全屏</button>' +
            '<button type="button" data-lbw="tidy">⇥ 物件归位</button>' +
            '<button type="button" data-lbw="help">? 操作说明</button>' +
            '<button type="button" class="lbw-fexit" data-lbw="leave">⇤ 退出实验</button>' +
          '</div>' +
          '<div class="lbw-modal" id="lbwHelp"><div class="lbw-modal-card">' +
            '<h3>台面操作说明</h3><ul>' +
              '<li><b>选实验：</b>左栏「实验卡」切换本工位承接的不同实验，每个实验独立保存进度。</li>' +
              '<li><b>沉浸实验态：</b>进入实验台默认全屏展开 3D 台面并正对实验台；右侧工具条按需展开「实验 / 步骤 / 物件」，点「知识」看真实资料，点「记录」写记录本。抽屉与浮层为半透明玻璃样式，透出台面与背景。顶部「标准布局」可切回三栏常显布局。</li>' +
              '<li><b>标准流程演示：</b>点「▶ 标准流程演示」或实验卡每条实验右侧的 ▶，系统会在独立演示台面上从头播放本实验的标准操作、现象与结论，不覆盖你自己的进度。演示中可拖动空白处或物件旋转视角、滚轮缩放、点视角预设；底部「重播演示」从头再放，不会清空你自己的实验。打开记录本、资料库或操作说明时演示会自动暂停；退出演示后回到你原来的实验进度、选中物件与视角。</li>' +
              '<li><b>实验批注：</b>演示时右侧显示半透明实验批注卡，随演示步骤自动切换。每步列出「注意 / 考点 / 术语 / 规范答题 / 计算」，点「实验总览」看本实验高频考点、术语速查、计算公式和答题模板；演示条「批注：开」可随时收起或展开。批注只作演示讲解，不写入记录本。</li>' +
              '<li><b>视角：</b>沉浸态左上角「视角控制」可一键正对、俯视、左视、右视与放大缩小，切换带平滑过渡；空白处拖动可自由旋转，滚轮缩放，双击空白处或「最佳视角」回到正对实验台。</li>' +
              '<li><b>台柜抽屉：</b>台面下方的三只抽屉是真实可开合的储物抽屉（不再是假面板）：鼠标悬浮会提示抽屉名称与内置物品，点击抽屉面板滑出，再点推回；抽屉里放有试管、玻璃棒、烧杯、滴管、滤纸、药匙、砝码、导线、载玻片等实物模型。</li>' +
              '<li><b>直接拖：</b>按住台面上可移动的物件拖动摆放；拖到另一件上方时目标亮起暖金命中环、源物件倾斜并显示“松手·动作”，松手即执行操作（试剂瓶→烧杯/试管、玻璃棒→烧杯、电极→烧杯、装片→显微镜、吸水纸→显微镜、称量纸→烧杯、钩码→弹簧架、培养皿→培养箱/灭菌锅、烧杯→量热器、锥形瓶→滴定台、滴瓶→锥形瓶/试管/研钵、玻璃棒→研钵/滤纸条、滤纸条→烧杯、试管→水浴锅）。拖错目标物件会弹回原位，拖到空白桌面可重新摆放。</li>' +
              '<li><b>反馈不丢：</b>每次操作的结果会留在底部步骤栏「最近操作」一行，直到你切换实验或重做；台面会亮起现象标签（如“暗红色加深”“产生气泡”“生成沉淀”）并闪一圈光，右栏「读数与现象」同步列出；道具放乱可点顶部「物件归位」。</li>' +
              '<li><b>点选操作：</b>在台面上单击物件，右栏显示名称、用途与当前可执行的动作；点动作按钮即可调节参数或执行一步操作。固定仪器（导轨、电源、开关、激光器、动镜等）也能点选。</li>' +
              '<li><b>看结果：</b>右栏「读数与现象」实时刷新；完成步骤后出现实验结论，点「记入记录本」会写进本子并自动翻开新的一页，在「我的记录」里可以补写反思与疑问，自动保存在本机，也可导出 Markdown/CSV。</li>' +
              '<li><b>生物显微镜：</b>装片、对光后，右下角出现「目镜视野」，旋转准焦螺旋时清晰度实时变化。</li>' +
              '<li><b>离开：</b>按 Esc 或「离开实验台」返回 3D 漫游；台面操作期间不响应 WASD 行走。</li>' +
            '</ul><button type="button" data-lbw="close-help">知道了</button>' +
          '</div></div>' +
          '<div class="lbw-modal lbw-refs" id="lbwRefs" role="dialog" aria-modal="true" aria-label="真实实验资料库"><div class="lbw-refs-card">' +
            '<div class="lbw-refs-head"><div><h3>真实实验资料库 <span id="lbwRefsMeta"></span></h3><p id="lbwRefsSub"></p></div><button type="button" class="lbw-refs-close" data-lbw="refs-close" aria-label="关闭资料库">×</button></div>' +
            '<div class="lbw-refs-bar"><div class="lbw-refs-tabs" id="lbwRefsTabs"></div><input type="search" id="lbwRefsSearch" class="lbw-refs-search" placeholder="搜索实验、现象、试剂、器皿或规格…" autocomplete="off"></div>' +
            '<div class="lbw-refs-body" id="lbwRefsBody"></div>' +
          '</div></div>' +
        '</section>' +
        '<aside class="lbw-right">' +
          '<button type="button" class="lbw-pane-x" data-lbw="pane-close" aria-label="收起面板">×</button>' +
          '<section class="lbw-card"><div class="lbw-ch">选中物件 <span>点台面物件</span></div><div id="lbwSelBody"></div></section>' +
          '<section class="lbw-card"><div class="lbw-ch">读数与现象</div><div id="lbwReads"></div></section>' +
          '<section class="lbw-card"><div class="lbw-ch">实验结论与记录</div><div id="lbwResult"></div><button type="button" class="lbw-redo" data-lbw="redo">重做本实验（清空台面）</button></section>' +
        '</aside>' +
        '<aside class="lbw-fsteps" id="lbwFSteps" aria-label="实验步骤"></aside>' +
      '</div>' +
      '<div class="lbw-gate" id="lbwGate"><div class="lbw-gate-card"><h3><i>!</i>个人防护未就绪</h3><p id="lbwGateText"></p><div class="lbw-gate-items" id="lbwGateItems"></div><div class="lbw-gate-row"><button type="button" class="lbw-gbtn" data-lbw="gate-ppe">一键穿戴并进入</button><button type="button" class="lbw-gbtn ghost" data-lbw="gate-back">返回 3D 漫游</button></div></div></div>';
    root.document.body.appendChild(o);
    V.el = o;
    V.canvas = $('lbwCanvas'); V.ctx = V.canvas.getContext('2d');
    mountNotebook();
    updateNbCount();
    o.addEventListener('click', onClick);
    var rs = $('lbwRefsSearch'); if (rs) rs.addEventListener('input', function () { V.refsQuery = rs.value || ''; renderRefs(); });
    V.canvas.addEventListener('pointerdown', onDown);
    V.canvas.addEventListener('wheel', function (e) {
      if (!V.open) return; e.preventDefault();
      if (V.viewAnim) { V.yaw = V.curYaw; V.pitch = V.curPitch; V.zoom = V.curZoom; V.viewAnim = null; }
      V.zoom = clamp(V.zoom * Math.exp(e.deltaY * 0.0011), 0.55, 1.8); V.viewName = '自定义'; syncViewUi(); V.dirty = true;
    }, { passive: false });
    V.canvas.addEventListener('dblclick', function (e) { if (!V.open) return; if (V.demo) { resetView(); return; } if (pickAt(e.clientX, e.clientY) || pickDrawer(e.clientX, e.clientY)) return; resetView(); });
    V.canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    if (root.ResizeObserver) { V.ro = new root.ResizeObserver(function () { if (V.open && V.mainOn) resize(); }); V.ro.observe($('lbwWrap')); }
    root.addEventListener('resize', function () { if (V.open && V.mainOn) resize(); });
    root.document.addEventListener('fullscreenchange', syncFullBtn);
    root.document.addEventListener('webkitfullscreenchange', syncFullBtn);
  }

  function onClick(e) {
    if (!V.open) return;
    var b = e.target.closest ? e.target.closest('[data-lbw],[data-task],[data-task-demo],[data-act],[data-tag]') : null;
    if (!b) { if (e.target && e.target.id === 'lbwRefs') closeRefs(); return; }
    if (b.hasAttribute('data-task-demo')) { startDemo(b.getAttribute('data-task-demo')); return; }
    if (b.hasAttribute('data-task')) { var d = K.get(b.getAttribute('data-task')); if (d) selectTask(d); return; }
    if (b.hasAttribute('data-act')) { doAction(b.getAttribute('data-act')); return; }
    if (b.hasAttribute('data-tag')) { if (V.demo) { toast('演示进行中：可拖动空白处切换视角；要自己点选物件请先退出演示。', 'warn'); return; } select(b.getAttribute('data-tag')); if (V.focus) setPane('obj'); return; }
    var cmd = b.getAttribute('data-lbw');
    if (cmd === 'focus') toggleFocus();
    else if (cmd === 'pane') { var pn = b.getAttribute('data-pane'); setPane(V.pane === pn ? null : pn); }
    else if (cmd === 'pane-close') setPane(null);
    else if (cmd === 'focus-redo') redoTask();
    else if (cmd === 'focus-full') toggleFullscreen();
    else if (cmd === 'notebook') { pauseDemoForOverlay(); showNotebook(); }
    else if (cmd === 'cam-reset') resetView();
    else if (cmd === 'demo') startDemo(V.task);
    else if (cmd === 'demo-pause') toggleDemoPause();
    else if (cmd === 'demo-exit') stopDemo();
    else if (cmd === 'ann-toggle') { if (V.demo) { V.annOpen = !V.annOpen; syncDemoUi(); } }
    else if (cmd === 'ann-tab') { if (V.demo) { V.annTab = b.getAttribute('data-tab') === 'overview' ? 'overview' : 'step'; syncAnnUi(); } }
    else if (cmd === 'view') handleViewCommand(b.getAttribute('data-view'));
    else if (cmd === 'tidy') tidyBench();
    else if (cmd === 'home') { if (V.demo) { toast('演示进行中不能移动物件；退出演示后可再整理。', 'warn'); return; } var hu = b.getAttribute('data-uid'), ho = hu ? findObj(V.S, hu) : null; if (ho && !ho.fixed) { K.home(ho); toast('已把「' + (ho.label || ho.model) + '」放回原位。', ''); postChange(); } }
    else if (cmd === 'help') { pauseDemoForOverlay(); $('lbwHelp').classList.add('on'); }
    else if (cmd === 'close-help') $('lbwHelp').classList.remove('on');
    else if (cmd === 'refs') { pauseDemoForOverlay(); openRefs('auto'); }
    else if (cmd === 'refs-close') closeRefs();
    else if (cmd === 'refs-tab') { V.refsTab = b.getAttribute('data-tab') || 'current'; V.refsQuery = ''; var rs = $('lbwRefsSearch'); if (rs) rs.value = ''; renderRefs(); }
    else if (cmd === 'refs-vessel') { var vid = b.getAttribute('data-vessel'); openRefs('vessels'); var vn = document.getElementById('lbwVessel-' + vid); if (vn) { vn.classList.add('focus'); try { vn.scrollIntoView({ block: 'start' }); } catch (e) { } } }
    else if (cmd === 'sfx') { if (!V.api || !V.api.memory) return; V.api.memory.labBenchSfx = !sfxEnabled(); sfxSync(); toast(sfxEnabled() ? '操作音效已开启：滴加、倾倒、振荡、放置与秒表会有声音反馈。' : '操作音效已静音。', ''); if (sfxEnabled()) playSfx('clink'); }
    else if (cmd === 'leave' || cmd === 'gate-back') leave();
    else if (cmd === 'gate-ppe') wearMissing();
    else if (cmd === 'record') recordResult();
    else if (cmd === 'redo') redoTask();
  }

  function stateFor(def) {
    if (!V.api.memory.labBench) V.api.memory.labBench = {};
    var key = keyFor(def), mem = V.api.memory.labBench, S = mem[key];
    if (!S) {
      S = { objs: [], flags: {}, recorded: false, seq: 0 };
      try { Object.defineProperty(S, 'api', { value: V.api, enumerable: false, writable: true, configurable: true }); } catch (e) { S.api = V.api; }
      call(def.setup, def, [S]);
      mem[key] = S;
    } else {
      try { Object.defineProperty(S, 'api', { value: V.api, enumerable: false, writable: true, configurable: true }); } catch (e2) { S.api = V.api; }
    }
    return S;
  }
  function peekState(def) { var lb = V.api && V.api.memory && V.api.memory.labBench; return lb ? lb[keyFor(def)] : null; }

  function ensureEnv() {
    var sub = V.api ? V.api.subject : 'chem', sid = V.station ? V.station.id : '', key = sub + '|' + sid;
    if (V.envKey === key && V.env && V.env.length) return;
    var E = root.LabBenchEnv, r = null;
    if (E && typeof E.build === 'function') r = call(E.build, E, [sub, sid], null);
    V.drawerCur = { left: 0, mid: 0, right: 0 }; V.drawerTarget = { left: 0, mid: 0, right: 0 }; V.hoverDrawer = null;
    if (r && r.items && r.items.length) {
      V.env = r.items; V.envKey = key; V.drawerStyle = r.drawerStyle || null; V.drawerDefs = r.drawers || [];
      V.scene = { bg: r.bg || '#dde6ea', fog: r.fog || FOG, lights: r.lights || LIGHTS };
      return;
    }
    V.env = []; V.envKey = key; V.scene = { bg: '#dde6ea', fog: FOG, lights: LIGHTS }; V.drawerStyle = null; V.drawerDefs = [];
  }

  var TILT_SRC = { reagentBottle: 1, dropperBottle: 1, washBottle: 1, beaker: 1, testTube: 1, volumetricFlask: 1 };
  var POUR_VERB = /倒|滴|引流|转移|加入|洗涤/;
  function poseFor(o) {
    if (!V.drag || V.drag.uid !== o.uid || !V.dropHover || V.dropHover === o.uid) return null;
    var tgt = findObj(V.S, V.dropHover); if (!tgt || !TILT_SRC[o.model]) return null;
    if (o.model === 'reagentBottle' && o.data && o.data.wide) return null;
    var verb = dropVerb(o, tgt); if (!POUR_VERB.test(verb)) return null;
    var dx = tgt.x - o.x, dz = tgt.z - o.z, dl = Math.sqrt(dx * dx + dz * dz) || 1;
    var ang = 21 + 6 * Math.min(1, dl / 0.25);
    return { rx: dz / dl * ang, rz: -dx / dl * ang, deg: Math.round(ang), verb: verb, src: o.uid, dst: tgt.uid };
  }
  function buildItems() {
    if (!V.task || !V.S) return;
    var S = V.S, def = V.task, t = Date.now() / 1000, dragUid = V.drag ? V.drag.uid : null;
    ensureEnv();
    var items = V.env.slice(), objs = [], poseNow = null;
    var EN = root.LabBenchEnv;
    if (EN && typeof EN.drawerItems === 'function' && V.drawerDefs.length) {
      var dItems = call(EN.drawerItems, EN, [V.drawerStyle, V.api ? V.api.subject : 'chem', V.station ? V.station.id : '', V.drawerCur, t], []) || [];
      for (var di0 = 0; di0 < dItems.length; di0++) items.push(dItems[di0]);
    }
    for (var i = 0; i < S.objs.length; i++) {
      var o = S.objs[i]; if (o.hidden) continue;
      var md = M.get(o.model); if (!md) continue;
      var parts = call(md.build, null, [o.data || {}, t, true], []) || [];
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], lift = dragUid === o.uid ? 0.07 : 0;
      var pose = dragUid === o.uid ? poseFor(o) : null;
      if (pose) poseNow = pose;
      for (var j = 0; j < parts.length; j++) {
        var p = parts[j]; if (!p || !p.mesh) continue;
        var px = p.pos[0], py = p.pos[1], pz = p.pos[2];
        if (pose) {
          var a = pose.rz * Math.PI / 180, b = pose.rx * Math.PI / 180, py0 = py - 0.02;
          var x1 = px * Math.cos(a) - py0 * Math.sin(a), y1 = px * Math.sin(a) + py0 * Math.cos(a);
          var y2 = y1 * Math.cos(b) - pz * Math.sin(b), z2 = y1 * Math.sin(b) + pz * Math.cos(b);
          px = x1; py = y2 + 0.02; pz = z2;
          var r0 = p.rot || [0, 0, 0]; p.rot = [r0[0] + pose.rx, r0[1] || 0, r0[2] + pose.rz];
        }
        p.pos = [o.x + px, TABLE_Y + lift + py, o.z + pz];
        p.rev = (p.rev || 0) + 1;
        items.push(p);
        var b = C.itemBounds(p);
        for (var k = 0; k < 3; k++) { if (b.min[k] < mn[k]) mn[k] = b.min[k]; if (b.max[k] > mx[k]) mx[k] = b.max[k]; }
      }
      if (mn[0] > 1e8) { mn = [o.x - 0.1, TABLE_Y, o.z - 0.1]; mx = [o.x + 0.1, TABLE_Y + 0.2 + lift, o.z + 0.1]; }
      var rx = (mx[0] - mn[0]) / 2, rz = (mx[2] - mn[2]) / 2;
      var anchor = md.anchor || [0, 0.2, 0];
      objs.push({ o: o, def: md, min: mn, max: mx, r: Math.max(rx, rz), cx: (mn[0] + mx[0]) / 2, cz: (mn[2] + mx[2]) / 2, anchor: [o.x + anchor[0], TABLE_Y + lift + anchor[1], o.z + anchor[2]] });
      var sh = Math.max(0.045, Math.max(md.hit[0], md.hit[2]) * (lift ? 0.86 : 0.72));
      items.push({ mesh: SHADOW_MESH, pos: [o.x, TABLE_Y + 0.003, o.z], scale: sh, color: [18, 26, 34], soft: true, alpha: lift ? 0.17 : 0.22, decal: 2.0, rev: 1 });
    }
    function ring(uid, color, alpha, decal) {
      for (var q = 0; q < objs.length; q++) if (objs[q].o.uid === uid) {
        var md = objs[q].def, rr = Math.max(md.hit[0], md.hit[2]) * 1.08 + 0.02;
        items.push({ mesh: SHADOW_MESH, pos: [objs[q].o.x, TABLE_Y + 0.004, objs[q].o.z], scale: rr, color: color, soft: true, alpha: alpha, decal: decal, rev: 1 });
        return;
      }
    }
    var tg = call(def.target, def, [S], null);
    if (tg) ring(tg, [255, 180, 72], 0.3 + 0.09 * Math.sin(Date.now() / 280), 2.1);
    if (V.sel) ring(V.sel, [86, 190, 244], 0.24, 2.15);
    if (V.drag && V.dropHover) ring(V.dropHover, [255, 238, 150], 0.46, 2.2);
    if (V.pulse) {
      var pe = entry(V.pulse.uid), age = Date.now() - V.pulse.t0;
      if (pe && age <= 760) {
        var pp = age / 760, baseR = Math.max(pe.def.hit[0], pe.def.hit[2]) * 1.12 + 0.03;
        items.push({ mesh: SHADOW_MESH, pos: [pe.o.x, TABLE_Y + 0.006, pe.o.z], scale: baseR * (1 + 0.9 * pp), color: [110, 236, 168], soft: true, alpha: 0.6 * (1 - pp), decal: 2.25, rev: 1 });
        items.push({ mesh: SHADOW_MESH, pos: [pe.o.x, TABLE_Y + 0.007, pe.o.z], scale: baseR, color: [255, 240, 190], soft: true, alpha: 0.5 * (1 - pp * 0.75), decal: 2.3, rev: 1 });
      } else if (age > 760) { V.pulse = null; }
    }
    V.items = items; V.objs = objs; V.pose = poseNow;
  }

  function updateCam() {
    var yaw = V.yaw, pitch = V.pitch, zoom = V.zoom;
    if (V.viewAnim) {
      var p = clamp((Date.now() - V.viewAnim.at) / V.viewAnim.dur, 0, 1), e = p * p * (3 - 2 * p), a = V.viewAnim.from, b = V.viewAnim.to;
      yaw = a.yaw + (b.yaw - a.yaw) * e; pitch = a.pitch + (b.pitch - a.pitch) * e; zoom = a.zoom + (b.zoom - a.zoom) * e;
      if (p >= 1) { V.yaw = b.yaw; V.pitch = b.pitch; V.zoom = b.zoom; V.viewAnim = null; V.dirty = true; }
    }
    V.curYaw = yaw; V.curPitch = pitch; V.curZoom = zoom;
    var aspect = V.cssW / Math.max(1, V.cssH);
    var tan = Math.tan(19 * Math.PI / 180);
    V.fit = V.focus ? Math.max(2.05, 1.34 / (tan * Math.max(0.55, aspect))) : Math.max(1.56, 1.06 / (tan * Math.max(0.55, aspect)));
    var dist = V.fit * zoom, tgt = [-0.04, V.focus ? 0.76 : 0.84, 0.0], cp = Math.cos(pitch);
    var fx = cp * Math.cos(yaw), fy = Math.sin(pitch), fz = cp * Math.sin(yaw);
    V.cam = C.makeCamera({ x: tgt[0] - fx * dist, y: tgt[1] - fy * dist, z: tgt[2] - fz * dist, yaw: yaw, pitch: pitch, fov: 38, w: V.cssW, h: V.cssH, near: 0.05, far: 40 });
  }
  function applyViewPose(to, name, label, instant) {
    if (!to) return;
    var dst = { yaw: to.yaw, pitch: to.pitch, zoom: clamp(to.zoom, 0.55, 1.8) };
    V.viewName = name || '自定义';
    if (instant) {
      V.viewAnim = null; V.yaw = dst.yaw; V.pitch = dst.pitch; V.zoom = dst.zoom;
    } else {
      V.viewAnim = { from: { yaw: V.curYaw, pitch: V.curPitch, zoom: V.curZoom }, to: dst, at: Date.now(), dur: 480 };
    }
    V.dirty = true; syncViewUi(typeof label === 'string' ? label : '');
  }
  function applyPreset(name, instant) {
    var v = VIEW_PRESETS[name]; if (!v) return;
    applyViewPose(v, name, v.label, instant);
  }
  function zoomView(f) {
    var base = V.viewAnim ? V.viewAnim.to : { yaw: V.curYaw, pitch: V.curPitch, zoom: V.curZoom };
    applyViewPose({ yaw: base.yaw, pitch: base.pitch, zoom: clamp(base.zoom * f, 0.55, 1.8) }, '自定义', '自定义视角', false);
  }
  function handleViewCommand(v) {
    if (v === 'in') zoomView(0.86); else if (v === 'out') zoomView(1.16); else applyPreset(v);
  }
  function syncViewUi(label) {
    if (!V.el) return;
    var lb = $('lbwViewLabel');
    if (lb) {
      var preset = VIEW_PRESETS[V.viewName];
      lb.textContent = typeof label === 'string' && label ? label : (V.viewName === 'std' ? '默认视角' : (preset ? preset.label : '自由视角'));
    }
    var btns = V.el.querySelectorAll('.lbw-cam [data-view]');
    for (var i = 0; i < btns.length; i++) {
      var k = btns[i].getAttribute('data-view');
      btns[i].classList.toggle('on', k === V.viewName);
    }
  }

  function resize() {
    var wrap = $('lbwWrap'); if (!wrap || !V.canvas) return;
    var w = wrap.clientWidth, h = wrap.clientHeight; if (w < 10 || h < 10) return;
    V.cssW = Math.round(w); V.cssH = Math.round(h); V.dpr = Math.min(root.devicePixelRatio || 1, 2);
    V.canvas.width = Math.round(V.cssW * V.dpr); V.canvas.height = Math.round(V.cssH * V.dpr);
    V.canvas.style.width = V.cssW + 'px'; V.canvas.style.height = V.cssH + 'px';
    V.ctx = V.canvas.getContext('2d'); V.ctx.imageSmoothingEnabled = true;
    V.dirty = true;
  }

  function groundAt(cx, cy) {
    if (!V.cam) return null;
    var r = V.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var sx = (cx - r.left) / r.width * V.cam.w, sy = (cy - r.top) / r.height * V.cam.h;
    var d = C.rayFromScreen(V.cam, sx, sy), eye = [V.cam.x, V.cam.y, V.cam.z];
    if (Math.abs(d[1]) < 1e-5) return null;
    var t = (TABLE_Y + 0.035 - eye[1]) / d[1]; if (t <= 0) return null;
    return { x: eye[0] + d[0] * t, z: eye[2] + d[2] * t };
  }
  function drawerById(id) { for (var i = 0; i < V.drawerDefs.length; i++) if (V.drawerDefs[i].id === id) return V.drawerDefs[i]; return null; }
  function pickDrawer(cx, cy) {
    if (!V.cam || !V.canvas || !V.drawerDefs.length) return null;
    var r = V.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var sx = (cx - r.left) / r.width * V.cam.w, sy = (cy - r.top) / r.height * V.cam.h;
    var d = C.rayFromScreen(V.cam, sx, sy), eye = [V.cam.x, V.cam.y, V.cam.z], tTop = null;
    if (d[1] < -1e-4) {
      var tt = (0.85 - eye[1]) / d[1];
      if (tt > 0) {
        var tx = eye[0] + d[0] * tt, tz = eye[2] + d[2] * tt;
        if (Math.abs(tx) <= 1.11 && tz >= -0.465 && tz <= 0.49) tTop = tt;
      }
    }
    var best = null, bt = 1e9;
    for (var i = 0; i < V.drawerDefs.length; i++) {
      var def = V.drawerDefs[i], off = (V.drawerCur[def.id] || 0) * def.pull;
      var t = C.rayAABB(eye, d, { min: [def.x - def.w / 2 - 0.01, 0.64, 0.43], max: [def.x + def.w / 2 + 0.01, 0.795, 0.50 + off] });
      if (t < 0) continue;
      if (tTop != null && t > tTop + 0.002) continue;
      if (t < bt) { bt = t; best = def.id; }
    }
    return best;
  }
  function toggleDrawer(id) {
    var def = drawerById(id); if (!def) return false;
    var on = !(V.drawerTarget[id] > 0.5);
    V.drawerTarget[id] = on ? 1 : 0;
    if (V.drawerCur[id] == null) V.drawerCur[id] = 0;
    V.dirty = true;
    toast(on ? ('已拉开抽屉「' + def.label + '」：内置 ' + def.contents.join('、') + '。再点面板可推回。') : ('已推回抽屉「' + def.label + '」。'), '', false);
    return on;
  }
  function stepDrawers() {
    var ids = ['left', 'mid', 'right'], moving = false;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], cur = V.drawerCur[id] || 0, tgt = V.drawerTarget[id] || 0;
      if (Math.abs(tgt - cur) > 0.004) {
        cur += (tgt - cur) * 0.24;
        if (Math.abs(tgt - cur) <= 0.004) cur = tgt;
        V.drawerCur[id] = cur; moving = true;
      } else if (cur !== tgt) { V.drawerCur[id] = tgt; moving = true; }
    }
    return moving;
  }
  function showDrawerHint(cx, cy, id) {
    var h = $('lbwDrawerHint'), wrap = $('lbwWrap'), def = drawerById(id);
    if (!h || !wrap || !def) { hideDrawerHint(); return; }
    var open = (V.drawerTarget[id] || 0) > 0.5;
    h.textContent = '抽屉 · ' + def.label + '（' + (open ? '点击推回' : '点击拉开') + '） · 内置：' + def.contents.join('、');
    h.classList.add('on');
    var r = wrap.getBoundingClientRect();
    var x = clamp(cx - r.left + 16, 8, Math.max(8, r.width - h.offsetWidth - 8)), y = clamp(cy - r.top + 18, 8, Math.max(8, r.height - h.offsetHeight - 8));
    h.style.left = x + 'px'; h.style.top = y + 'px';
  }
  function hideDrawerHint() { var h = $('lbwDrawerHint'); if (h) h.classList.remove('on'); }
  function pickAt(cx, cy, excludeUid) {
    if (!V.cam || !V.canvas) return null;
    var r = V.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null;
    var sx = (cx - r.left) / r.width * V.cam.w, sy = (cy - r.top) / r.height * V.cam.h;
    var d = C.rayFromScreen(V.cam, sx, sy), eye = [V.cam.x, V.cam.y, V.cam.z], best = null, bs = 1e9, bt = 1e9, B = C.cameraBasis(V.cam);
    for (var i = 0; i < V.objs.length; i++) {
      var e = V.objs[i]; if (e.o.noPick || (excludeUid && e.o.uid === excludeUid)) continue;
      var pad = e.o.fixed || e.def.hit ? 0.02 : 0.012;
      var t = C.rayAABB(eye, d, { min: [e.min[0] - pad, e.min[1] - 0.02, e.min[2] - pad], max: [e.max[0] + pad, e.max[1] + 0.03, e.max[2] + pad] });
      if (t < 0) continue;
      var cc = [(e.min[0] + e.max[0]) / 2, (e.min[1] + e.max[1]) / 2, (e.min[2] + e.max[2]) / 2];
      var p = C.projectPoint(B, V.cam, cc); if (!p) continue;
      var ds = (p.x - sx) * (p.x - sx) + (p.y - sy) * (p.y - sy);
      if (ds < bs - 4 || (Math.abs(ds - bs) <= 4 && t < bt)) { bs = ds; bt = t; best = e.o.uid; }
    }
    return best;
  }

  function onDown(e) {
    if (!V.open || !V.mainOn) return;
    if (e.target && e.target.closest && e.target.closest('.lbw-tag')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    hideDrawerHint();
    var uid = V.demo ? null : pickAt(e.clientX, e.clientY);
    if (!uid) {
      var did = pickDrawer(e.clientX, e.clientY);
      if (did) { toggleDrawer(did); e.preventDefault(); return; }
    }
    try { V.canvas.setPointerCapture(e.pointerId); } catch (err) { }
    if (uid) { V.press = { uid: uid, sx: e.clientX, sy: e.clientY, g: groundAt(e.clientX, e.clientY) }; }
    else {
      if (V.viewAnim) { V.yaw = V.curYaw; V.pitch = V.curPitch; V.zoom = V.curZoom; V.viewAnim = null; }
      V.viewName = '自定义'; syncViewUi();
      V.orbit = { sx: e.clientX, sy: e.clientY, yaw: V.yaw, pitch: V.pitch }; V.canvas.classList.add('grabbing');
    }
    e.preventDefault();
  }
  function onMove(e) {
    if (!V.open) return;
    if (V.drag) {
      var g = groundAt(e.clientX, e.clientY); if (!g) return;
      var o = findObj(V.S, V.drag.uid); if (!o) return;
      var md0 = M.get(o.model), hx0 = md0 && md0.hit ? md0.hit[0] : 0.12, hz0 = md0 && md0.hit ? md0.hit[2] : 0.12;
      o.x = clamp(g.x + V.drag.ox, -1.06 + hx0, 1.06 - hx0); o.z = clamp(g.z + V.drag.oz, -0.44 + hz0, 0.45 - hz0);
      var tgt = findDropTarget(o, e.clientX, e.clientY);
      V.dropHover = tgt ? tgt.o.uid : null;
      buildItems(); positionLabels(); V.dirty = true;
      showDropHint(e.clientX, e.clientY, o, tgt ? tgt.o : null);
      return;
    }
    if (V.press) {
      var dx = e.clientX - V.press.sx, dy = e.clientY - V.press.sy;
      if (dx * dx + dy * dy <= 25) return;
      var p = V.press, po = findObj(V.S, p.uid); V.press = null;
      if (po && !po.fixed && !po.noPick && p.g) {
        V.drag = { uid: po.uid, ox: po.x - p.g.x, oz: po.z - p.g.z }; V.dropHover = null;
        V.canvas.classList.add('grabbing');
        if (V.sel !== po.uid) { V.sel = po.uid; renderSel(); updateLabelDom(); }
        buildItems();
        showDropHint(e.clientX, e.clientY, po, findDropTarget(po, e.clientX, e.clientY) ? findDropTarget(po, e.clientX, e.clientY).o : null);
      } else {
        if (V.viewAnim) { V.yaw = V.curYaw; V.pitch = V.curPitch; V.zoom = V.curZoom; V.viewAnim = null; }
        V.viewName = '自定义'; syncViewUi();
        V.orbit = { sx: p.sx, sy: p.sy, yaw: V.yaw, pitch: V.pitch }; V.canvas.classList.add('grabbing');
      }
    }
    if (V.orbit) {
      var ddx = e.clientX - V.orbit.sx, ddy = e.clientY - V.orbit.sy;
      V.yaw = clamp(V.orbit.yaw + ddx * 0.0055, -Math.PI / 2 - 0.95, -Math.PI / 2 + 0.95);
      V.pitch = clamp(V.orbit.pitch - ddy * 0.004, -1.08, -0.12);
      V.dirty = true; return;
    }
    var hoverUid = null, hoverDrawer = null;
    if (e.target === V.canvas && V.cam) {
      hoverUid = pickAt(e.clientX, e.clientY) || null;
      if (!hoverUid) hoverDrawer = pickDrawer(e.clientX, e.clientY);
    }
    if (hoverUid !== V.hover || hoverDrawer !== V.hoverDrawer) { V.hover = hoverUid; V.hoverDrawer = hoverDrawer; V.dirty = true; positionLabels(); }
    if (hoverDrawer) showDrawerHint(e.clientX, e.clientY, hoverDrawer); else hideDrawerHint();
    if (!V.press && !V.drag && V.cam) V.canvas.classList.toggle('pointing', !!hoverUid || !!hoverDrawer);
  }
  function onUp(e) {
    if (!V.open) return;
    if (V.drag) { var d = V.drag; V.drag = null; V.dropHover = null; hideDropHint(); V.canvas.classList.remove('grabbing'); finishDrag(d, e ? e.clientX : null, e ? e.clientY : null); return; }
    if (V.press) { var p = V.press; V.press = null; select(p.uid); if (V.focus) setPane('obj'); return; }
    if (V.orbit) { V.orbit = null; V.canvas.classList.remove('grabbing'); }
  }
  function findDropTarget(o, cx, cy) {
    if (cx != null && cy != null) { var tu = pickAt(cx, cy, o.uid); if (tu) return entry(tu); }
    var bd = 1e9, best = null;
    for (var i = 0; i < V.objs.length; i++) {
      var e = V.objs[i]; if (e.o.uid === o.uid) continue;
      var dist = Math.sqrt((e.cx - o.x) * (e.cx - o.x) + (e.cz - o.z) * (e.cz - o.z));
      var lim = Math.max(e.r, 0.1) + 0.2;
      if (dist <= lim && dist < bd) { bd = dist; best = e; }
    }
    return best;
  }
  function dropVerb(src, dst) {
    var s = src.model, m = dst.model;
    if (m === 'microscope') {
      if (s === 'slideKit') return '装片到载物台';
      if (s === 'absorbPaper') return '在盖玻片另一侧吸引';
      if (s === 'reagentBottle') return '滴加到盖玻片一侧';
      if (s === 'dropperBottle') return '滴加试剂到装片';
    }
    if (m === 'beaker') {
      if (s === 'chromatographyStrip') return '放入层析液';
      if (s === 'glassRod') return '插入玻璃棒搅拌';
      if (s === 'electrodeStrip') return '插入电极';
      if (s === 'phElectrode') return '插入 pH 电极';
      if (s === 'dropperBottle') return '向烧杯滴加';
      if (s === 'reagentBottle' || s === 'washBottle') return '倒入烧杯';
      if (s === 'sampleDish' || s === 'weighPaper') return '加入烧杯';
    }
    if (m === 'volumetricFlask') {
      if (s === 'glassRod') return '用玻璃棒引流';
      if (s === 'washBottle') return '洗涤并转移';
      if (s === 'dropperBottle') return '滴加至刻度线';
      if (s === 'beaker' || s === 'reagentBottle') return '转移溶液';
    }
    if (m === 'roundFlask') return '加入圆底烧瓶';
    if (m === 'titrationStand' || m === 'burette') {
      if (s === 'erlenmeyerFlask') return '放到滴定管下';
    }
    if (m === 'erlenmeyerFlask') {
      if (s === 'dropperBottle') return '滴加酚酞指示剂';
    }
    if (m === 'waterBath') return '放入水浴';
    if (m === 'incubator' && s === 'petriDish') return '放入培养箱';
    if (m === 'autoclave') return '放入灭菌锅';
    if (m === 'calorimeter') return '放入量热器';
    if (m === 'pcrMachine') return '放入 PCR 仪';
    if (m === 'electrophoresis') return '加入电泳槽';
    if (m === 'petriDish') return '加入培养皿';
    if (m === 'sampleDish') return '取样';
    if (m === 'alcoholLamp' && s === 'inoculationLoop') return '灼烧灭菌';
    if (m === 'slideKit') return '放到载玻片';
    if (m === 'testTube') {
      if (s === 'reagentBottle') return '滴入试管';
      if (s === 'dropperBottle') return '滴加试剂';
      if (s === 'washBottle') return '滴加蒸馏水';
      if (s === 'testTube') return '倒入试管';
    }
    if (m === 'testTubeRack') return s === 'testTube' ? '放回试管架' : '放在试管架旁';
    if (m === 'mortar') {
      if (s === 'dropperBottle') return '滴入研钵';
      if (s === 'reagentBottle') return '用药匙加入研钵';
      if (s === 'glassRod') return '蘸取滤液';
      if (s === 'testTube') return '倒入研钵';
    }
    if (m === 'chromatographyStrip') {
      if (s === 'glassRod') return '在细线上画滤液细线';
      if (s === 'dropperBottle') return '滴在滤纸条上';
      if (s === 'beaker') return '倒层析液';
    }
    if (m === 'springStand' && s === 'hookWeight') return '挂到弹簧下端';
    return '作用于「' + (dst.label || dst.model) + '」';
  }
  function showDropHint(cx, cy, o, tgt) {
    var h = $('lbwDropHint'), wrap = $('lbwWrap'); if (!h || !wrap) return;
    var r = wrap.getBoundingClientRect();
    h.textContent = tgt ? ('松手 · ' + dropVerb(o, tgt)) : '拖到目标物件上方松手（试剂瓶→烧杯、装片→显微镜）';
    h.className = 'lbw-drophint on' + (tgt ? ' tgt' : '');
    var x = clamp(cx - r.left + 16, 8, Math.max(8, r.width - h.offsetWidth - 8)), y = clamp(cy - r.top - h.offsetHeight - 10, 8, Math.max(8, r.height - h.offsetHeight - 8));
    h.style.left = x + 'px'; h.style.top = y + 'px';
  }
  function hideDropHint() { var h = $('lbwDropHint'); if (h) h.className = 'lbw-drophint'; }
  function finishDrag(d, cx, cy) {
    var o = findObj(V.S, d.uid), def = V.task; if (!o) return;
    var fe = findDropTarget(o, cx, cy), best = fe ? fe.o : null;
    if (best && typeof def.drop === 'function') {
      var res = call(def.drop, def, [V.S, o, best, Date.now()], null);
      if (res && res.handled) { finish(res, best.uid); return; }
      if (res && res.msg) { logOp(V.S, res.msg, res.tone || ''); toast(res.msg, res.tone || ''); }
      if (!o.fixed) K.home(o);
      postChange(); return;
    }
    if (!best && typeof def.blankDrop === 'function') {
      var rb = call(def.blankDrop, def, [V.S, o, Date.now()], null);
      if (rb && rb.handled) { finish(rb, null); return; }
      if (rb && rb.msg) { logOp(V.S, rb.msg, rb.tone || ''); toast(rb.msg, rb.tone || ''); }
      postChange(); return;
    }
    if (o && !o.fixed && V.sel === o.uid) renderSel();
    postChange();
  }
  function tidyBench() {
    if (!V.S) return;
    if (V.demo) { toast('演示进行中台面由标准流程接管；退出演示后可再整理物件。', 'warn'); return; }
    var n = 0;
    for (var i = 0; i < V.S.objs.length; i++) {
      var o = V.S.objs[i]; if (o.fixed || o.hidden) continue;
      if (Math.abs(o.x - o.homeX) > 1e-3 || Math.abs(o.z - o.homeZ) > 1e-3) n++;
      K.home(o);
    }
    toast(n ? ('已将 ' + n + ' 件移位的物件放回原位，化学/生物/物理状态保持不变。') : '台面物件都在原位，无需归位。', '');
    postChange();
  }
  function resetView() { if (V.focus) applyPreset('front', false); else applyViewPose(VIEW_STD, 'std', VIEW_STD.label, false); }
  function fullscreenEl() { return root.document.fullscreenElement || root.document.webkitFullscreenElement || null; }
  function syncFullBtn() {
    var b = $('lbwFullBtn'); if (!b) return;
    b.textContent = fullscreenEl() ? '⛶ 退出全屏' : '⛶ 全屏';
  }
  function syncFocusUi() {
    if (!V.el) return;
    V.el.classList.toggle('focus', !!V.focus);
    ['tasks', 'steps', 'obj'].forEach(function (p) {
      V.el.classList.toggle('pane-' + p, !!(V.focus && V.pane === p));
    });
    var badge = $('lbwModeBadge'); if (badge) badge.textContent = V.focus ? '沉浸实验态' : '台面操作模式';
    var fb = $('lbwFocusBtn'); if (fb) fb.textContent = V.focus ? '标准布局' : '沉浸实验态';
    var railBtns = V.el.querySelectorAll('.lbw-frail [data-lbw="pane"]');
    for (var i = 0; i < railBtns.length; i++) {
      var pn = railBtns[i].getAttribute('data-pane');
      railBtns[i].classList.toggle('on', !!(V.focus && V.pane === pn));
    }
    syncFullBtn(); syncViewUi();
  }
  function scheduleResize() {
    if (!V.open) return;
    root.requestAnimationFrame(function () {
      if (!V.open) return;
      resize(); updateCam(); V.dirty = true; positionLabels();
    });
  }
  function setPane(p) {
    var prev = V.pane, next = V.focus && (p === 'tasks' || p === 'steps' || p === 'obj') ? p : null;
    V.pane = next;
    syncFocusUi();
    if (next && (next !== prev || next === 'obj')) {
      var rp = V.el ? V.el.querySelector('.lbw-right') : null;
      if (rp) rp.scrollTop = 0;
    }
  }
  function toggleFocus() {
    V.focus = !V.focus;
    V.pane = null;
    if (V.api && V.api.memory) V.api.memory.labBenchFocus = V.focus;
    syncFocusUi(); scheduleResize(); resetView();
    toast(V.focus ? '已切到沉浸实验态：3D 台面全屏显示并正对实验台，右侧工具条按需展开。' : '已切到标准布局：左实验卡、右读数栏常显。', '', false);
  }
  function toggleFullscreen() {
    var d = root.document, el = V.el;
    if (fullscreenEl()) {
      var ex = d.exitFullscreen || d.webkitExitFullscreen;
      if (ex) { try { var p0 = ex.call(d); if (p0 && p0.catch) p0.catch(function () {}); } catch (e) { } }
      return;
    }
    var rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!rq) { toast('当前环境不支持网页全屏，可按 F11 全屏。', 'warn'); return; }
    try {
      var p = rq.call(el);
      if (p && p.catch) p.catch(function () { toast('全屏请求被浏览器拦截，可按 F11 全屏。', 'warn'); });
    } catch (e) { toast('当前环境不支持网页全屏，可按 F11 全屏。', 'warn'); }
  }

  function select(uid) {
    if (uid && !entry(uid)) uid = null;
    if (V.sel === uid) { renderSel(); return; }
    V.sel = uid || null; buildItems(); renderSel(); updateLabelDom(); V.dirty = true;
  }
  function doAction(id) {
    if (!V.task || !V.S || !V.sel) return;
    if (V.demo) { toast('标准流程演示进行中：想自己动手，请先点「退出演示」回到你的台面。', 'warn'); return; }
    var o = findObj(V.S, V.sel); if (!o) return;
    var res = call(V.task.act, V.task, [V.S, o, id, Date.now()], null);
    finish(res, o.uid);
  }
  function finish(res, pulseUid) {
    if (res && res.msg) { logOp(V.S, res.msg, res.tone || ''); toast(res.msg, res.tone || ''); }
    if (res && res.msg && res.handled !== false && res.tone !== 'warn' && res.tone !== 'bad') { var sx = sfxForText(res.msg); if (sx) playSfx(sx); }
    if (res && res.tone === 'ok' && res.handled !== false) {
      var pu = res.fxUid || pulseUid;
      if (pu && entry(pu)) V.pulse = { uid: pu, t0: Date.now() };
    }
    postChange();
  }
  function postChange() {
    if (!V.task || !V.S) return;
    if (V.sel) { var so = findObj(V.S, V.sel); if (!so || so.hidden) V.sel = null; }
    buildItems(); updateAll(); updateLabelDom(); positionLabels(); V.dirty = true;
  }
  function recordResult() {
    if (!V.task || !V.S) return;
    if (V.demo) { toast('演示中的结论不会写入你的实验记录本；退出演示后再亲自完成并记录。', 'warn'); return; }
    var r = call(V.task.result, V.task, [V.S], null); if (!r) return;
    V.S.recorded = true;
    if (V.api && typeof V.api.record === 'function') call(V.api.record, V.api, [V.station, r.exp, r.sum]);
    var page = null;
    if (nb()) { try { page = nb().add(snapshotForNotebook(r)); if (page) V.S.nbId = page.id; } catch (e) { } }
    var n = nb() ? nb().count() : 0;
    toast('已记入实验记录本' + (page ? '第 ' + n + ' 页' : '') + '：' + r.exp, 'ok');
    postChange();
    if (page) showNotebook(page.id);
  }
  function redoTask() {
    if (!V.task || !V.api || !V.api.memory) return;
    if (V.demo) { startDemo(V.demo.taskId); return; }
    if (!V.api.memory.labBench) V.api.memory.labBench = {};
    delete V.api.memory.labBench[keyFor(V.task)];
    V.sel = null; V.press = null; V.drag = null; V.orbit = null;
    V.S = stateFor(V.task);
    postChange();
    toast('本实验已重置，台面恢复初始状态。', '');
  }

  function selectTask(def, silent) {
    if (!def) return;
    if (V.demo) stopDemo(true);
    closeHelp();
    V.task = def; V.S = stateFor(def);
    var tgt = call(def.target, def, [V.S], null);
    V.sel = tgt && findObj(V.S, tgt) && !findObj(V.S, tgt).hidden ? tgt : null;
    V.press = null; V.drag = null; V.orbit = null;
    V.resSeen = ''; V.pulse = null; V.phens = [];
    setLast('', '');
    postChange();
    if (V.focus && !silent) setPane(null);
    if (!silent) toast('已切换到「' + def.title + '」：' + def.goal, '', false);
  }
  function closeHelp() { var h = $('lbwHelp'); if (h) h.classList.remove('on'); }
  var REF_TASK_MAP = { 'chem-bench-rate': 'chem-rate', 'chem-bench-titration': 'chem-titration', 'bio-prep-pigment': 'bio-prep-pigment', 'bio-prep-catalase': 'bio-prep-catalase', 'chem-bench-equilibrium': 'chem-equilibrium', 'chem-bench-electro': 'chem-electro', 'chem-instrument-volflask': 'chem-volflask', 'phy-mech-spring': 'phy-spring', 'phy-optics-double': 'phy-double', 'bio-micro-plasmolysis': 'bio-plasmolysis', 'bio-prep-slide': 'bio-slide' };
  var REF_MODEL_VESSEL = { reagentBottle: 'reagent-bottle', dropperBottle: 'dropper-bottle', washBottle: 'wash-bottle', volumetricFlask: 'volumetric-flask', testTube: 'test-tube-beaker', beaker: 'beaker', alcoholLamp: 'alcohol-lamp', testTubeRack: 'test-tube-rack', glassRod: 'glass-rod', microscope: 'microscope', galvanometer: 'galvanometer' };
  function refVesselForModel(model) {
    var db = refDB(), id = REF_MODEL_VESSEL[model];
    if (!db || !id) return null;
    for (var i = 0; i < db.vessels.length; i++) if (db.vessels[i].id === id) return db.vessels[i];
    return null;
  }
  var REF_SUBJ = { chem: '化学', bio: '生物', phy: '物理' };
  function refDB() { var db = root.LabBenchReferences; return db && db.experiments && db.meta ? db : null; }
  function refCurrent(db) {
    if (!V.task) return null;
    var id = REF_TASK_MAP[V.task.id] || V.task.id;
    for (var i = 0; i < db.experiments.length; i++) if (db.experiments[i].id === id) return db.experiments[i];
    return null;
  }
  function refSafeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : '#'; }
  function refSource(db, id) {
    for (var i = 0; i < db.sources.length; i++) if (db.sources[i].id === id) return db.sources[i];
    return null;
  }
  function refHit(obj, q) { if (!q) return true; try { return JSON.stringify(obj).toLowerCase().indexOf(q.toLowerCase()) >= 0; } catch (e) { return false; } }
  function refMediaHtml(media, db) {
    var imgs = [], vids = [];
    (media || []).forEach(function (m) {
      if (m.type === 'image' && m.asset) imgs.push('<figure class="lbw-ref-fig"><img src="bench/references/' + esc(m.asset) + '" alt="' + esc(m.caption || '') + '"><figcaption>' + esc(m.caption || '') + '</figcaption></figure>');
      else if (m.type === 'video' && m.url) vids.push('<a class="lbw-ref-vlink" href="' + esc(refSafeUrl(m.url)) + '" target="_blank" rel="noopener">▶ ' + esc(m.caption || '打开视频') + '</a>');
    });
    return (imgs.length ? '<div class="lbw-ref-figs">' + imgs.join('') + '</div>' : '') + (vids.length ? '<div class="lbw-ref-vlinks">' + vids.join('') + '</div>' : '');
  }
  function refExperimentHtml(e, db, compact) {
    var rows = (e.realData || []).map(function (x) {
      var s = refSource(db, x.source);
      return '<tr><td>' + esc(x.label) + '</td><td>' + esc(x.value) + '</td><td>' + (s ? '<a href="' + esc(refSafeUrl(s.url)) + '" target="_blank" rel="noopener">' + esc(x.source) + '</a>' : esc(x.source || '')) + '</td></tr>';
    }).join('');
    var phen = (e.phenomena || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var rules = (e.phenomenonRules || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var steps = (e.procedure || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var caut = (e.precautions || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var media = refMediaHtml(e.media, db);
    return '<article class="lbw-ref-card lbw-ref-exp">' +
      '<div class="lbw-ref-hd"><span class="lbw-ref-chip subj-' + esc(e.subject) + '">' + esc(REF_SUBJ[e.subject] || e.subject) + '</span><h4>' + esc(e.title) + '</h4></div>' +
      '<p class="lbw-ref-sum">' + esc(e.summary) + '</p>' +
      (e.equation ? '<div class="lbw-ref-eq">' + esc(e.equation) + '</div>' : '') +
      '<div class="lbw-ref-cols"><div><h5>现象要点</h5><ul>' + phen + '</ul>' + (rules ? '<h5>判据</h5><ul>' + rules + '</ul>' : '') + '</div>' +
      '<div><h5>真实实验数据</h5><div class="lbw-ref-tablewrap"><table class="lbw-ref-table"><thead><tr><th>条件</th><th>结果</th><th>来源</th></tr></thead><tbody>' + rows + '</tbody></table></div></div></div>' +
      (compact ? '' : '<details class="lbw-ref-dt"><summary>操作步骤（' + (e.procedure || []).length + ' 步）与注意事项</summary><ol>' + steps + '</ol>' + (caut ? '<h5>注意事项</h5><ul>' + caut + '</ul>' : '') + '</details>') +
      (media ? '<div class="lbw-ref-media">' + media + '</div>' : '') +
      '</article>';
  }
  function refVesselHtml(v) {
    var feats = (v.features || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var specs = (v.specNotes || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var hints = v.dataHints ? Object.keys(v.dataHints).map(function (k) { return '<code>' + esc(k) + '</code> ' + esc(JSON.stringify(v.dataHints[k])); }).join('　') : '';
    return '<article class="lbw-ref-card lbw-ref-vessel" id="lbwVessel-' + esc(v.id) + '" data-vessel="' + esc(v.id) + '"><div class="lbw-ref-hd"><span class="lbw-ref-chip">器皿</span><h4>' + esc(v.name) + '</h4><code class="lbw-ref-model">' + esc(v.model) + '</code></div>' +
      '<p class="lbw-ref-sum">规格：' + esc((v.sizesMl || []).join(' / ')) + ' mL　材质：' + esc(v.material) + '</p>' +
      '<h5>真实结构</h5><ul>' + feats + '</ul>' +
      (specs ? '<h5>规格依据</h5><ul>' + specs + '</ul>' : '') +
      (hints ? '<div class="lbw-ref-hints">建模参数：' + hints + '</div>' : '') +
      (v.media && v.media.length ? '<div class="lbw-ref-media">' + refMediaHtml(v.media, null) + '</div>' : '') +
      '</article>';
  }
  function refImageGrid(list, db) {
    return '<div class="lbw-ref-imgs">' + list.map(function (x) {
      return '<figure class="lbw-ref-imgcard"><img src="bench/references/' + esc(x.file) + '" alt="' + esc(x.title) + '"><figcaption><b>' + esc(x.title) + '</b><span>' + esc(x.caption) + '</span><a href="' + esc(refSafeUrl(x.source)) + '" target="_blank" rel="noopener">查看来源 ↗</a></figcaption></figure>';
    }).join('') + '</div>';
  }
  function refVideoList(list, db) {
    var expName = {}, expThumb = {};
    db.experiments.forEach(function (e) {
      expName[e.id] = e.title;
      var im = (e.media || []).filter(function (m) { return m.type === 'image' && m.asset; })[0];
      if (im) expThumb[e.id] = im.asset;
    });
    return '<div class="lbw-ref-videos">' + list.map(function (x) {
      var host = refSafeUrl(x.url).indexOf('bilibili') >= 0 ? 'B 站' : '抖音';
      var meta = [expName[x.experiment] || '', x.publishTime || '', x.likes ? (x.likes + ' 赞') : ''].filter(Boolean).join(' · ');
      var thumb = expThumb[x.experiment] ? '<div class="lbw-ref-vthumb"><img src="bench/references/' + esc(expThumb[x.experiment]) + '" alt="' + esc(expName[x.experiment] || '实验参考画面') + '"><span>同类实验参考画面</span></div>' : '';
      return '<article class="lbw-ref-vcard">' + thumb + '<div class="lbw-ref-hd"><span class="lbw-ref-chip vid">' + host + '</span><h4>' + esc(x.title) + '</h4></div><p class="lbw-ref-vmeta">' + esc(meta) + '</p><p class="lbw-ref-sum">' + esc(x.keyPoints || '') + '</p><a class="lbw-ref-vlink" href="' + esc(refSafeUrl(x.url)) + '" target="_blank" rel="noopener">打开原视频 ↗</a></article>';
    }).join('') + '</div>';
  }
  function refSoundList(list) {
    var note = '<p class="lbw-ref-soundnote">以下 8 段音效由本地程序合成（非现场录音），可离线试听、用于建立操作声音辨识；视频中的现场声音请打开原视频。</p>';
    return note + '<div class="lbw-ref-sounds">' + list.map(function (x) {
      var audio = x.file ? '<div class="lbw-ref-audio-row"><audio class="lbw-ref-audio" controls preload="none" src="bench/references/' + esc(x.file) + '"></audio><span class="lbw-ref-dur">' + (Number(x.duration) || 0).toFixed(1) + ' s</span></div>' : '';
      return '<article class="lbw-ref-card lbw-ref-sound"><div class="lbw-ref-hd"><span class="lbw-ref-chip snd">试听</span><h4>' + esc(x.scene) + '</h4></div><p class="lbw-ref-sum">' + esc(x.description) + '</p>' + audio + '<p class="lbw-ref-vmeta">用途：' + esc(x.cue) + '</p>' + (x.credit ? '<p class="lbw-ref-credit">' + esc(x.credit) + '</p>' : '') + '</article>';
    }).join('') + '</div>';
  }
  function refSearchAll(db, q) {
    var exps = db.experiments.filter(function (x) { return refHit(x, q); });
    var ves = db.vessels.filter(function (x) { return refHit(x, q); });
    var imgs = db.images.filter(function (x) { return refHit(x, q); });
    var vids = db.videos.filter(function (x) { return refHit(x, q); });
    var snds = db.sounds.filter(function (x) { return refHit(x, q); });
    var html = '';
    if (exps.length) html += '<div class="lbw-ref-group"><h5>实验解析 · ' + exps.length + '</h5>' + exps.map(function (e) { return refExperimentHtml(e, db, false); }).join('') + '</div>';
    if (ves.length) html += '<div class="lbw-ref-group"><h5>真实器皿 · ' + ves.length + '</h5>' + ves.map(refVesselHtml).join('') + '</div>';
    if (imgs.length) html += '<div class="lbw-ref-group"><h5>参考图片 · ' + imgs.length + '</h5>' + refImageGrid(imgs, db) + '</div>';
    if (vids.length) html += '<div class="lbw-ref-group"><h5>真实实验视频 · ' + vids.length + '</h5>' + refVideoList(vids, db) + '</div>';
    if (snds.length) html += '<div class="lbw-ref-group"><h5>实验声音线索 · ' + snds.length + '</h5>' + refSoundList(snds) + '</div>';
    return html || '<div class="lbw-ref-empty">没有找到与「' + esc(q) + '」相关的资料，换个关键词试试（如：浑浊、滴瓶、层析、终点、刻度）。</div>';
  }
  function renderRefs() {
    var db = refDB(), body = $('lbwRefsBody'), tabsEl = $('lbwRefsTabs'), metaEl = $('lbwRefsMeta'), subEl = $('lbwRefsSub');
    if (!db || !body) return;
    var cur = refCurrent(db), q = (V.refsQuery || '').trim();
    var counts = { current: cur ? 1 : 0, experiments: db.experiments.length, vessels: db.vessels.length, images: db.images.length, videos: db.videos.length, sounds: db.sounds.length };
    var labels = [['current', '当前实验'], ['experiments', '实验解析'], ['vessels', '真实器皿'], ['images', '图片'], ['videos', '视频'], ['sounds', '声音']];
    if (!q && V.refsTab === 'current' && !cur) V.refsTab = 'experiments';
    tabsEl.innerHTML = labels.map(function (t) {
      var dis = t[0] === 'current' && !cur && !q;
      return '<button type="button" class="lbw-ref-tab' + (!q && V.refsTab === t[0] ? ' on' : '') + '" data-lbw="refs-tab" data-tab="' + t[0] + '"' + (dis ? ' disabled' : '') + '>' + t[1] + '<i>' + counts[t[0]] + '</i></button>';
    }).join('');
    var total = db.experiments.length + db.vessels.length + db.images.length + db.videos.length + db.sounds.length;
    metaEl.textContent = 'v' + db.meta.version + ' · ' + total + ' 条';
    subEl.textContent = cur ? ('已关联当前实验：' + cur.title + '。资料离线可查，音效可离线试听，视频保留原站链接。') : '真实实验数据、器皿规格、图片与视频资料，全部标注来源；音效可离线试听，视频保留原站链接。';
    if (q) { body.innerHTML = refSearchAll(db, q); return; }
    if (V.refsTab === 'current') body.innerHTML = cur ? refExperimentHtml(cur, db, false) : '';
    else if (V.refsTab === 'experiments') body.innerHTML = db.experiments.map(function (e) { return refExperimentHtml(e, db, false); }).join('');
    else if (V.refsTab === 'vessels') body.innerHTML = db.vessels.map(refVesselHtml).join('');
    else if (V.refsTab === 'images') body.innerHTML = refImageGrid(db.images, db);
    else if (V.refsTab === 'videos') body.innerHTML = refVideoList(db.videos, db);
    else if (V.refsTab === 'sounds') body.innerHTML = refSoundList(db.sounds);
  }
  function openRefs(tab) {
    var db = refDB(); if (!db) { toast('真实资料库尚未加载，请刷新页面后再试。', 'warn'); return; }
    V.refsOpen = true; var m = $('lbwRefs'); if (m) m.classList.add('on');
    V.refsQuery = ''; var s = $('lbwRefsSearch'); if (s) s.value = '';
    if (!tab || tab === 'auto') V.refsTab = refCurrent(db) ? 'current' : 'experiments'; else V.refsTab = tab;
    renderRefs();
  }
  function closeRefs() { V.refsOpen = false; var m = $('lbwRefs'); if (m) m.classList.remove('on'); }
  var SFX_FILES = { stopwatch: 'stopwatch.wav', swirl: 'swirl-liquid.wav', drip: 'drip.wav', flame: 'flame-flicker.wav', pour: 'pour.wav', clink: 'glass-clink.wav' };
  function sfxEnabled() { var mem = V.api && V.api.memory; return !(mem && mem.labBenchSfx === false); }
  function sfxSync() { var b = $('lbwSfxBtn'); if (!b) return; var on = sfxEnabled(); b.textContent = on ? '🔊 音效' : '🔇 静音'; b.classList.toggle('off', !on); }
  function playSfx(name) {
    if (!sfxEnabled() || !SFX_FILES[name] || !root.Audio) return;
    V.sfxLast = name; V.sfxCount = (V.sfxCount || 0) + 1;
    try {
      if (!V.sfxPool) V.sfxPool = {};
      var a = V.sfxPool[name];
      if (!a) { a = new root.Audio('bench/references/assets/sounds/' + SFX_FILES[name]); a.preload = 'auto'; a.volume = 0.55; V.sfxPool[name] = a; }
      try { a.currentTime = 0; } catch (e) { }
      var p = a.play(); if (p && p.catch) p.catch(function () { });
    } catch (e) { }
  }
  function sfxForText(t) {
    t = String(t || '');
    if (/秒表|计时|计时器/.test(t)) return 'stopwatch';
    if (/振荡|摇匀|摇动|颠倒|摇瓶/.test(t)) return 'swirl';
    if (/点燃|灼烧|熄灭|酒精灯/.test(t)) return 'flame';
    if (/滴加|滴入|滴在|滴至|半滴|滴管|碘液/.test(t)) return 'drip';
    if (/倒入|倾倒|转移溶液|加入烧杯|倒层析液|洗涤并转移|引流/.test(t)) return 'pour';
    if (/放入|取出|放入水浴|挂到|放回试管架|插入电极|插入玻璃棒|装片到载物台|置于|接入|连入|放到/.test(t)) return 'clink';
    return '';
  }


  function renderTasks() {
    var mem = V.api.memory.labBench || {}, html = '';
    V.tasks.forEach(function (def) {
      var on = V.task && def.id === V.task.id, rec = !!(mem[keyFor(def)] && mem[keyFor(def)].recorded);
      html += '<div class="lbw-task-row"><button type="button" class="lbw-task' + (on ? ' on' : '') + (rec ? ' done' : '') + '" data-task="' + esc(def.id) + '"><span>' + esc(def.title) + '</span><span class="tb">' + (rec ? '已完成' : (on ? '进行中' : '待做')) + '</span></button><button type="button" class="lbw-task-demo" data-task-demo="' + esc(def.id) + '" title="播放标准流程演示" aria-label="播放标准流程演示">▶</button></div>';
    });
    $('lbwTasks').innerHTML = html; $('lbwTaskCount').textContent = '本工位 ' + V.tasks.length + ' 项';
  }
  function renderNote() {
    var def = V.task, S = V.S;
    $('lbwNoteBadge').hidden = !S.recorded;
    var html = '<p class="lbw-goal">' + esc(def.goal || '') + '</p>';
    var ci = catInfo(def.id), B = root.LabBenchCatalog;
    if (ci && ci.card) html += '<p class="lbw-cat"><b>目录卡 ' + esc(ci.card.id) + '</b> · ' + esc(ci.card.title) + ' · ' + esc(B.relationLabel(ci.relation)) + (ci.note ? '<span>' + esc(ci.note) + '</span>' : '') + '</p>';
    else if (ci && ci.extension) html += '<p class="lbw-cat ext"><b>拓展实验</b> · 目录暂无对应卡' + (ci.note ? '：' + esc(ci.note) : '') + '</p>';
    var notes = def.note || [], safety = def.safety || [];
    if (notes.length) html += '<div class="lbw-note-h">操作要点</div><ul class="lbw-list">' + notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (safety.length) html += '<div class="lbw-note-h safe">安全提示</div><ul class="lbw-list safe">' + safety.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    $('lbwNote').innerHTML = html;
  }
  function renderHint() {
    var def = V.task, S = V.S, steps = def.steps || [], idx = -1;
    for (var i = 0; i < steps.length; i++) { if (!call(steps[i].done, null, [S], false)) { idx = i; break; } }
    var num = $('lbwStepNum'), tx = $('lbwStepText'), hi = $('lbwStepHint');
    if (idx < 0) {
      num.textContent = '全部完成'; num.classList.add('all');
      tx.textContent = S.recorded ? '本实验已完成并记入记录本' : '全部步骤完成，核对结论并记入记录本';
      hi.textContent = '可点右栏「记入记录本」，或切换到左栏其他实验。';
    } else {
      num.textContent = '步骤 ' + (idx + 1) + '/' + steps.length; num.classList.remove('all');
      tx.textContent = steps[idx].text; hi.textContent = steps[idx].hint || '';
    }
    var dots = $('lbwDots');
    if (dots) {
      var dh = '';
      for (var di = 0; di < steps.length; di++) {
        var doneI = !!call(steps[di].done, null, [S], false);
        dh += '<i class="' + (doneI ? 'done' : (di === idx ? 'cur' : '')) + '"></i>';
      }
      dots.innerHTML = dh;
    }
  }
  function renderSteps() {
    var box = $('lbwFSteps'); if (!box) return;
    var def = V.task, S = V.S, steps = def ? (def.steps || []) : [], idx = -1;
    for (var i = 0; i < steps.length; i++) { if (!call(steps[i].done, null, [S], false)) { idx = i; break; } }
    var rows = '';
    for (var si = 0; si < steps.length; si++) {
      var done = !!call(steps[si].done, null, [S], false), cur = si === idx;
      rows += '<div class="lbw-step-row' + (done ? ' done' : '') + (cur ? ' cur' : '') + '"><i>' + (done ? '✓' : (si + 1)) + '</i><div><b>' + esc(steps[si].text) + '</b>' + (cur && steps[si].hint ? '<span>' + esc(steps[si].hint) + '</span>' : '') + '</div></div>';
    }
    box.innerHTML = '<div class="lbw-fdrawer-h"><b>实验步骤</b><span>' + (idx < 0 ? '全部完成' : '步骤 ' + (idx + 1) + ' / ' + steps.length) + '</span><button type="button" class="lbw-pane-x in" data-lbw="pane-close" aria-label="收起步骤">×</button></div>' +
      '<div class="lbw-fgoal">' + esc(def && def.goal ? def.goal : '') + '</div>' +
      '<div class="lbw-step-list">' + (rows || '<p class="lbw-note-line">本实验暂无步骤清单。</p>') + '</div>';
  }
  function renderSel() {
    var el = $('lbwSelBody'), e = V.sel ? entry(V.sel) : null;
    if (!e) {
      el.innerHTML = '<div class="lbw-sel-none"><b>直接点台面上的物件</b>（标签只是名称，不拦截拖动）。右栏会显示这个物件是什么、现在能做什么。<br>可移动的物件还能拖动摆放；拖到另一件上松手就会执行对应操作。</div>';
      return;
    }
    var o = e.o, md = e.def, html = '';
    html += '<div class="lbw-sel-name">' + esc(o.label || md.name) + '</div>';
    html += '<div class="lbw-sel-kind">' + esc(md.name) + (o.fixed ? ' · 固定仪器' : ' · 可拖动') + '</div>';
    html += '<p class="lbw-sel-desc">' + esc(md.desc || '') + '</p>';
    var rv = refVesselForModel(o.model);
    if (rv) html += '<button type="button" class="lbw-refsel" data-lbw="refs-vessel" data-vessel="' + esc(rv.id) + '">▤ 查看「' + esc(rv.name) + '」真实器皿资料</button>';
    var tg = call(V.task.tag, V.task, [V.S, o], '');
    if (tg) html += '<p class="lbw-note-line">当前：<b>' + esc(tg) + '</b></p>';
    var acts = call(V.task.actions, V.task, [V.S, o], []) || [];
    acts.forEach(function (a) {
      html += '<button type="button" class="lbw-act' + (a.primary && !a.disabled ? ' primary' : '') + '" data-act="' + esc(a.id) + '"' + (a.disabled ? ' disabled' : '') + '><span>' + esc(a.label) + (a.hint ? '<span class="hintline">' + esc(a.hint) + '</span>' : '') + '</span><span class="go">' + (a.disabled ? '不可用' : '点击 ▸') + '</span></button>';
    });
    if (!acts.length) html += '<p class="lbw-note-line">这个物件此刻没有单独的动作。可以把它拖到别的物件上试试（如装片→显微镜、培养皿→培养箱），或先点选其他物件。</p>';
    if (!o.fixed) {
      html += '<p class="lbw-note-line">按住它在台面上拖动摆放；拖到目标物件上方出现亮环和「松手·动作」时松手，拖错目标会弹回原位。</p>';
      if (Math.abs(o.x - o.homeX) > 1e-3 || Math.abs(o.z - o.homeZ) > 1e-3) html += '<button type="button" class="lbw-home" data-lbw="home" data-uid="' + esc(o.uid) + '">放回原位</button>';
    }
    el.innerHTML = html;
  }
  function renderReads() {
    var rd = call(V.task.readouts, V.task, [V.S], []) || [], phens = phenomenonList(), html = '';
    if (phens.length) html += '<div class="lbw-phen-list">' + phens.map(function (p) { return '<div class="lbw-phen-row' + (p.tone === 'warn' ? ' warn' : '') + '"><i>✦</i><span>' + esc(p.text) + '</span></div>'; }).join('') + '</div>';
    if (!rd.length) { if (!phens.length) html += '<p class="lbw-note-line">暂无读数。</p>'; }
    else rd.forEach(function (x) { html += '<div class="lbw-read"><span>' + esc(x.label) + '</span><b>' + esc(x.value) + '</b></div>'; });
    $('lbwReads').innerHTML = html;
  }
  function renderResult() {
    var el = $('lbwResult'), r = call(V.task.result, V.task, [V.S], null), html = '';
    if (!r) {
      V.resSeen = '';
      html = '<p class="lbw-note-line">按左侧步骤完成操作后，这里会出现实验结论；确认无误后点「记入记录本」，本子会自动翻开新的一页。</p>';
    } else {
      html += '<div class="lbw-res' + (r.ok ? '' : ' bad') + '"><h4>' + esc(r.title) + '</h4><ul>' + (r.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>';
      if (!V.S.recorded) html += '<button type="button" class="lbw-rec" data-lbw="record">记入记录本</button>';
      else html += '<button type="button" class="lbw-rec again" disabled>✓ 已记入实验记录本</button>';
    }
    el.innerHTML = html;
    if (r) {
      var sig = V.task.id + '|' + r.title;
      if (sig !== V.resSeen) {
        V.resSeen = sig;
        var card = el.closest ? el.closest('.lbw-card') : null;
        if (card && !V.focus && !V.demo) setTimeout(function () { try { if (V.open && !V.focus && !V.demo && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' }); } catch (e) { } }, 50);
      }
    }
  }
  function updateInset() {
    var box = $('lbwInset'); if (!box) return;
    var show = !!(V.task && typeof V.task.inset === 'function' && V.open && V.mainOn);
    box.classList.toggle('on', show);
    if (!show) return;
    var sub = $('lbwInsetSub');
    if (sub) {
      var lab = typeof V.task.insetLabel === 'function' ? call(V.task.insetLabel, V.task, [V.S], '') : '';
      if (!lab) { var m = V.S.objs.filter(function (o) { return o.model === 'microscope'; })[0]; lab = m ? ((m.data.objective || 10) + '× 物镜 · ' + (m.data.light ? '对光' : '未对光')) : ''; }
      sub.textContent = lab;
    }
  }
  function drawInset() {
    if (!V.task || typeof V.task.inset !== 'function') return;
    var cv = $('lbwInsetCv'), ctx = cv && cv.getContext('2d'); if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    try { ctx.save(); V.task.inset(ctx, cv.width, cv.height, V.S); ctx.restore(); } catch (e) { ctx.restore(); }
  }
  function updateAll() { renderTasks(); renderNote(); renderHint(); renderSteps(); renderSel(); renderReads(); renderResult(); renderPhens(); updateInset(); updateNbCount(); syncAnnUi(); }
  function renderPhens() {
    var box = $('lbwPhen'); if (!box) { V.phens = phenomenonList(); return; }
    var list = phenomenonList(), keep = {};
    V.phens = list;
    list.forEach(function (p) {
      keep[p.uid] = 1;
      var el = V.phenEls[p.uid];
      if (!el) { el = root.document.createElement('div'); el.className = 'lbw-phen-chip'; box.appendChild(el); V.phenEls[p.uid] = el; }
      el.className = 'lbw-phen-chip' + (p.tone === 'warn' ? ' warn' : '');
      el.textContent = '✦ ' + p.text;
    });
    Object.keys(V.phenEls).forEach(function (uid) {
      if (!keep[uid]) { var el = V.phenEls[uid]; if (el && el.parentNode) el.parentNode.removeChild(el); delete V.phenEls[uid]; }
    });
  }
  function updateLabelDom() {
    var wrap = $('lbwLabels'); if (!wrap) return;
    wrap.innerHTML = ''; V.labelEls = {};
    V.objs.forEach(function (e) {
      if (e.o.noTag || !e.o.label) return;
      var b = root.document.createElement('button'); b.type = 'button'; b.className = 'lbw-tag'; b.setAttribute('data-tag', e.o.uid);
      wrap.appendChild(b); V.labelEls[e.o.uid] = b;
    });
  }
  function uiObstacles(wr) {
    var list = [];
    var add = function (el, pad) {
      if (!el || el.hidden) return;
      var cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0)) return;
      if (el.id === 'lbwToast' && !el.classList.contains('on')) return;
      var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      if (r.right <= wr.left || r.left >= wr.right || r.bottom <= wr.top || r.top >= wr.bottom) return;
      var p = pad == null ? 2 : pad;
      list.push({ x: r.left - wr.left - p, y: r.top - wr.top - p, w: r.width + p * 2, h: r.height + p * 2 });
    };
    add(V.el ? V.el.querySelector('.lbw-top') : null, 2);
    add($('lbwCam'), 2); add($('lbwDemo'), 2); add($('lbwAnn'), 2); add($('lbwFRail'), 2); add($('lbwFTools'), 2);
    add(V.el ? V.el.querySelector('.lbw-hint') : null, 2);
    add($('lbwToast'), 2); add($('lbwInset'), 2); add($('lbwFSteps'), 2);
    add(V.el ? V.el.querySelector('.lbw-left') : null, 2);
    add(V.el ? V.el.querySelector('.lbw-right') : null, 2);
    return list;
  }
  function boxOverlap(a, b) {
    var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function placeFree(preX, preY, w, h, anchorX, anchorY, placed, obstacles, W, H, minY, maxY) {
    var maxX = Math.max(4, W - w - 4), top = Math.max(4, minY), bot = Math.max(top, Math.min(H - h - 4, maxY - h));
    var all = obstacles.concat(placed), xs = [], ys = [];
    var push = function (arr, v, lo, hi) { v = Math.round(clamp(v, lo, hi)); for (var i = 0; i < arr.length; i++) if (arr[i] === v) return; arr.push(v); };
    push(xs, preX, 4, maxX); push(xs, anchorX - w / 2, 4, maxX); push(xs, 4, 4, maxX); push(xs, maxX, 4, maxX);
    push(ys, preY, top, bot); push(ys, top, top, bot); push(ys, bot, top, bot); push(ys, anchorY - 8 - h, top, bot); push(ys, anchorY + 12, top, bot);
    for (var i = 0; i < all.length; i++) {
      var q = all[i];
      push(xs, q.x - w - 4, 4, maxX); push(xs, q.x + q.w + 4, 4, maxX);
      push(ys, q.y - h - 4, top, bot); push(ys, q.y + q.h + 4, top, bot);
    }
    var best = { x: Math.round(clamp(preX, 4, maxX)), y: Math.round(clamp(preY, top, bot)) }, bestScore = 1e18;
    for (var a = 0; a < xs.length; a++) for (var b = 0; b < ys.length; b++) {
      var box = { x: xs[a], y: ys[b], w: w, h: h }, ov = 0;
      for (var j = 0; j < all.length; j++) ov += boxOverlap(box, all[j]);
      var dist = Math.abs(box.x - preX) + Math.abs(box.y - preY);
      var score = ov * 50 + dist * 0.02;
      if (score < bestScore) { bestScore = score; best = { x: box.x, y: box.y }; }
    }
    return best;
  }
  function positionLabels() {
    if (!V.cam) return;
    var B = C.cameraBasis(V.cam), tg = call(V.task && V.task.target, V.task, [V.S], null);
    var order = [], i, e, el, p, uid;
    for (uid in V.phenEls) { if (V.phenEls[uid]) V.phenEls[uid].style.display = 'none'; }
    for (i = 0; i < V.objs.length; i++) {
      e = V.objs[i]; el = V.labelEls[e.o.uid]; if (el) order.push(e);
    }
    order.sort(function (a, b) {
      var ra = (a.o.uid === V.sel ? 0 : (a.o.uid === tg ? 1 : 2)), rb = (b.o.uid === V.sel ? 0 : (b.o.uid === tg ? 1 : 2));
      return ra - rb;
    });
    var placed = [], W = V.cam.w, H = V.cam.h;
    var wrap = $('lbwWrap') || V.canvas, wr = wrap ? wrap.getBoundingClientRect() : { left: 0, top: 0, right: W, bottom: H };
    var obs = uiObstacles(wr);
    for (i = 0; i < order.length; i++) {
      e = order[i]; el = V.labelEls[e.o.uid];
      p = C.projectPoint(B, V.cam, e.anchor);
      if (!p || p.x < -60 || p.x > W + 60 || p.y < -30 || p.y > H + 30) { el.style.display = 'none'; el.classList.remove('on', 'sel', 'tgt'); continue; }
      var tgO = call(V.task.tag, V.task, [V.S, e.o], '');
      var active = V.sel === e.o.uid || V.hover === e.o.uid || (V.drag && V.drag.uid === e.o.uid) || V.dropHover === e.o.uid;
      var spot = null, w = 0, h = 0;
      if (active) {
        el.style.display = 'block';
        el.style.maxWidth = Math.max(90, Math.min(176, W * 0.28)) + 'px';
        el.textContent = e.o.label + (tgO ? ' · ' + tgO : '');
        w = el.offsetWidth || 80; h = el.offsetHeight || 22;
        spot = placeFree(p.x - w / 2, p.y - 6 - h, w, h, p.x, p.y, placed, obs, W, H, 4, H - 4);
        el.style.left = spot.x + 'px'; el.style.top = spot.y + 'px'; el.style.transform = 'none';
        el.classList.add('on');
        el.classList.toggle('sel', V.sel === e.o.uid);
        el.classList.toggle('tgt', tg === e.o.uid);
        placed.push({ x: spot.x, y: spot.y, w: w, h: h });
      } else {
        el.style.display = 'none'; el.classList.remove('on', 'sel', 'tgt');
      }
      var pe = V.phenEls[e.o.uid];
      if (pe) {
        pe.style.display = 'block';
        pe.style.maxWidth = Math.max(120, Math.min(238, W * 0.44)) + 'px';
        var pw = pe.offsetWidth || 120, ph = pe.offsetHeight || 22;
        var base = active && spot ? spot.y + h + 3 : p.y + 96;
        var ps = placeFree(p.x - pw / 2, base, pw, ph, p.x, p.y, placed, obs, W, H, 4, H - 56);
        pe.style.left = ps.x + 'px'; pe.style.top = ps.y + 'px';
        placed.push({ x: ps.x, y: ps.y, w: pw, h: ph });
      }
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  function drawScreenLoupe(ctx, panels, dpr) {
    for (var k = 0; k < panels.length; k++) {
      var pn = panels[k], lines = pn.lines;
      if (!lines.length) continue;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var big = 17, family = '700 ' + big + 'px Consolas,"Courier New",monospace';
      ctx.font = family; var textW = 0;
      for (var i = 0; i < lines.length; i++) textW = Math.max(textW, ctx.measureText(String(lines[i].text)).width);
      var title = (pn.title || '仪器') + ' · 实时屏显';
      ctx.font = '600 11px "Microsoft YaHei",system-ui,sans-serif'; var titleW = ctx.measureText(title).width;
      var w = Math.ceil(Math.max(textW, titleW) + 28), h = 30 + lines.length * 21 + 6;
      var x = Math.max(12, V.cam.w - w - 14), y = 14;
      ctx.shadowColor = 'rgba(4,14,12,0.28)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
      roundRectPath(ctx, x, y, w, h, 9); ctx.fillStyle = 'rgba(8,24,21,0.9)'; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      roundRectPath(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8.5); ctx.strokeStyle = 'rgba(124,232,188,0.46)'; ctx.lineWidth = 1; ctx.stroke();
      roundRectPath(ctx, x + 1, y + 1, w - 2, 15, 8); ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.fill();
      ctx.fillStyle = 'rgba(134,236,192,0.92)'; ctx.beginPath(); ctx.arc(x + 12, y + 15, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '600 11px "Microsoft YaHei",system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(176,226,208,0.92)'; ctx.fillText(title, x + 19, y + 15.5);
      ctx.beginPath(); ctx.moveTo(x + 10, y + 25.5); ctx.lineTo(x + w - 10, y + 25.5); ctx.strokeStyle = 'rgba(124,232,188,0.16)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.font = family; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (var j = 0; j < lines.length; j++) {
        var lb = lines[j], col = lb.color || [132, 255, 190], ty = y + 40 + j * 21;
        ctx.shadowColor = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.55)'; ctx.shadowBlur = 6;
        ctx.fillStyle = 'rgb(' + col[0] + ',' + col[1] + ',' + col[2] + ')';
        ctx.fillText(String(lb.text), x + 13, ty);
      }
      ctx.restore();
    }
  }
  function drawScreens(ctx) {
    if (!V.cam || !V.objs.length) return;
    var B = C.cameraBasis(V.cam), dpr = V.dpr, now = Date.now() / 1000, DEG = Math.PI / 180, panels = [];
    for (var i = 0; i < V.objs.length; i++) {
      var e = V.objs[i], md = e.def, o = e.o;
      if (!md || !md.screen || o.hidden) continue;
      var labels = call(md.screen, null, [o.data || {}, now, o], null);
      if (!labels) continue;
      if (!Array.isArray(labels)) labels = [labels];
      var lineLabels = labels.filter(function (l) { return l && l.text && !l.tick; });
      if (lineLabels.length && lineLabels.length <= 3 && (V.hover === o.uid || V.sel === o.uid)) {
        panels.push({ title: o.label || '仪器', lines: lineLabels });
      }
      for (var j = 0; j < labels.length; j++) {
        var lb = labels[j]; if (!lb || !lb.text) continue;
        var p = lb.pos || [0, 0.1, 0], c = [o.x + p[0], TABLE_Y + p[1], o.z + p[2]];
        var c2 = C.projectPoint(B, V.cam, c); if (!c2) continue;
        var tilt = (lb.tiltX || 0) * DEG, ct = Math.cos(tilt), st = Math.sin(tilt);
        var rP = C.projectPoint(B, V.cam, [c[0] + 0.01, c[1], c[2]]);
        var uP = C.projectPoint(B, V.cam, [c[0], c[1] + 0.01 * ct, c[2] + 0.01 * st]);
        if (!rP || !uP) continue;
        var rvx = (rP.x - c2.x) / 0.01, rvy = (rP.y - c2.y) / 0.01, uvx = (uP.x - c2.x) / 0.01, uvy = (uP.y - c2.y) / 0.01;
        var rlen = Math.sqrt(rvx * rvx + rvy * rvy), ulen = Math.sqrt(uvx * uvx + uvy * uvy);
        if (rlen < 1 || ulen < 1) continue;
        var fs = (lb.size || 0.02) * ulen, minFs = lb.minPx || 7.2;
        if (fs < minFs) fs = minFs;
        var col = lb.color || [130, 255, 190], al = lb.alpha == null ? 1 : lb.alpha;
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.transform(rvx / rlen, rvy / rlen, -uvx / ulen, -uvy / ulen, c2.x, c2.y);
        ctx.font = '700 ' + fs.toFixed(1) + 'px Consolas,"Courier New",monospace';
        ctx.textAlign = lb.align || 'center'; ctx.textBaseline = 'middle';
        if (lb.maxW) {
          var tw = ctx.measureText(String(lb.text)).width, maxPx = lb.maxW * rlen;
          if (tw > maxPx && tw > 0) { fs *= maxPx / tw; ctx.font = '700 ' + fs.toFixed(1) + 'px Consolas,"Courier New",monospace'; }
        }
        if (lb.halo) {
          ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.8, fs * 0.26);
          ctx.strokeStyle = typeof lb.halo === 'string' ? lb.halo : 'rgba(246,250,250,0.9)';
          ctx.strokeText(String(lb.text), 0, 0);
        }
        if (lb.glow !== false) { ctx.shadowColor = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.72)'; ctx.shadowBlur = Math.max(2, fs * 0.42); }
        ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + al + ')';
        ctx.fillText(String(lb.text), 0, 0);
        ctx.restore();
      }
    }
    if (panels.length) drawScreenLoupe(ctx, panels, dpr);
  }
  function freshState(def) {
    var S = { objs: [], flags: {}, recorded: false, seq: 0 };
    try { Object.defineProperty(S, 'api', { value: V.api, enumerable: false, writable: true, configurable: true }); } catch (e) { S.api = V.api; }
    call(def.setup, def, [S]);
    return S;
  }
  function demoPlanFor(id) { var P = root.LabBenchDemoPlans; return P && P[id] ? P[id] : null; }
  function demoActionLabel(uid, id) {
    var o = findObj(V.S, uid); if (!o) return id;
    var acts = call(V.task.actions, V.task, [V.S, o], []) || [];
    for (var i = 0; i < acts.length; i++) if (acts[i] && acts[i].id === id) return acts[i].label || id;
    return id;
  }
  function demoObjectLabel(uid) { var o = findObj(V.S, uid); return o ? (o.label || o.model) : uid; }
  function demoResOk(res) { if (!res) return false; if (res.handled === false) return false; if (res.tone === 'warn' || res.tone === 'bad') return false; return true; }
  function demoPlayingNow() { return !!(V.demo && V.demo.playing && !V.demo.done && !V.demo.failed); }
  function annApi() { return root.LabBenchAnnotations || null; }
  function annStepIndex() {
    if (!V.task || !V.S) return 0;
    var steps = V.task.steps || [], i;
    for (i = 0; i < steps.length; i++) { if (!call(steps[i].done, null, [V.S], false)) break; }
    if (i >= steps.length) i = Math.max(0, steps.length - 1);
    return i;
  }
  function annSec(k, v, tone) {
    if (!v) return '';
    return '<div class="lbw-ann-sec ' + (tone || '') + '"><div class="lbw-ann-k">' + k + '</div><div class="lbw-ann-v">' + v + '</div></div>';
  }
  function annList(arr) {
    if (!arr || !arr.length) return '';
    return '<ul class="lbw-ann-list">' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
  }
  function annTerms(arr) {
    if (!arr || !arr.length) return '';
    return '<div class="lbw-ann-terms">' + arr.map(function (t) { return '<div><b>' + esc(t[0]) + '</b><span>' + esc(t[1]) + '</span></div>'; }).join('') + '</div>';
  }
  function syncAnnUi() {
    var el = $('lbwAnn'); if (!el) return;
    var btn = $('lbwDemoAnn');
    if (btn) { btn.textContent = '批注：' + (V.annOpen ? '开' : '关'); btn.classList.toggle('on', !!V.annOpen); }
    var on = !!(V.demo && V.annOpen);
    el.hidden = !on; el.classList.toggle('on', on);
    if (V.el) V.el.classList.toggle('ann-on', on);
    if (!on) return;
    var A = annApi(), id = V.task ? V.task.id : (V.demo ? V.demo.taskId : null);
    var steps = (V.task && V.task.steps) || [], idx = annStepIndex(), tab = V.annTab === 'overview' ? 'overview' : 'step';
    var prog = $('lbwAnnProg');
    if (prog) prog.textContent = '第 ' + (idx + 1) + ' / ' + Math.max(1, steps.length) + ' 步';
    var tabs = el.querySelectorAll('[data-lbw="ann-tab"]');
    for (var t = 0; t < tabs.length; t++) tabs[t].classList.toggle('on', tabs[t].getAttribute('data-tab') === tab);
    var body = $('lbwAnnBody'); if (!body) return;
    var ov = A && A.overview ? A.overview(id) : null;
    if (!ov) { body.innerHTML = '<div class="lbw-ann-empty">本实验暂无实验批注数据。</div>'; return; }
    var h = '';
    if (tab === 'step') {
      var an = A.step ? A.step(id, idx) : null;
      if (!an) { body.innerHTML = '<div class="lbw-ann-empty">本实验暂无实验批注数据。</div>'; return; }
      var st = steps[idx];
      h += '<div class="lbw-ann-step-t"><i>' + (idx + 1) + '</i><span>' + esc(st ? st.text : '') + '</span></div>';
      h += annSec('注意', esc(an.notice), 'warn');
      h += annSec('考点', esc(an.exam), 'exam');
      h += annSec('术语', esc(an.term), 'term');
      h += annSec('规范答题', esc(an.answer), 'ans');
      h += annSec('计算', esc(an.calc), 'calc');
      if (h.indexOf('lbw-ann-sec') < 0) h += '<div class="lbw-ann-empty">本步暂无批注。</div>';
    } else {
      h += '<div class="lbw-ann-core"><span class="lbw-ann-subj">' + esc(ov.subject) + '</span>' + esc(ov.core) + '</div>';
      h += annSec('高频考点', annList(ov.examPoints), 'exam');
      h += annSec('术语速查', annTerms(ov.terms), 'term');
      h += annSec('计算与定量关系', annList(ov.calcs), 'calc');
      h += annSec('规范答题表述', annList(ov.answers), 'ans');
    }
    body.innerHTML = h;
    body.scrollTop = 0;
  }
  function annState() {
    var A = annApi(), id = V.task ? V.task.id : null, steps = (V.task && V.task.steps) || [];
    var idx = V.task && V.S ? annStepIndex() : 0;
    var an = A && id ? A.step(id, idx) : null, ov = A && id ? A.overview(id) : null;
    return { available: !!ov, open: !!V.annOpen, visible: !!(V.demo && V.annOpen), tab: V.annTab, step: idx + 1, total: steps.length, taskId: id, has: !!(an && an.has), subject: ov ? ov.subject : '' };
  }
  function syncDemoTools() {
    if (!V.el) return;
    var demo = !!V.demo;
    var fr = V.el.querySelector('#lbwFTools [data-lbw="focus-redo"]');
    if (fr) { fr.textContent = demo ? '↺ 重播演示' : '↺ 重新开始'; fr.title = demo ? '从第 1 步重新播放标准流程演示（不影响你自己的实验进度）' : ''; }
    var tds = V.el.querySelectorAll('[data-lbw="tidy"]');
    for (var i = 0; i < tds.length; i++) { tds[i].disabled = demo; tds[i].title = demo ? '演示进行中不可整理物件；退出演示后可用' : ''; }
    var rds = V.el.querySelectorAll('[data-lbw="redo"]');
    for (var j = 0; j < rds.length; j++) rds[j].textContent = demo ? '重播标准流程演示' : '重做本实验（清空台面）';
    var recs = V.el.querySelectorAll('[data-lbw="record"]');
    for (var k = 0; k < recs.length; k++) { recs[k].disabled = demo; recs[k].title = demo ? '演示中的结论不会写入你的记录本；退出演示后再亲自完成并记录' : ''; }
  }
  function pauseDemoForOverlay() {
    var D = V.demo;
    if (D && D.playing && !D.done && !D.failed) { D.playing = false; syncDemoUi(); }
  }
  function syncDemoUi() {
    var el = $('lbwDemo'); if (!el) return;
    if (!V.demo) { el.hidden = true; el.classList.remove('on'); syncAnnUi(); syncDemoTools(); return; }
    var D = V.demo, total = 0, done = 0;
    for (var i = 0; i < D.plan.length; i++) { if (D.plan[i].k === 'wait') continue; total++; if (i < D.i) done++; }
    if (done > total) done = total;
    el.hidden = false; el.classList.add('on');
    var prog = $('lbwDemoProg'), now = $('lbwDemoNow'), fill = $('lbwDemoFill'), pb = $('lbwDemoPause');
    var stepTotal = (V.task && V.task.steps) ? V.task.steps.length : 0;
    var stepCur = stepTotal ? Math.min(stepTotal, annStepIndex() + 1) : Math.min(total, done + 1);
    if (prog) prog.textContent = D.done ? ('完成 · ' + (stepTotal || total) + ' 步') : (D.failed ? '已中止' : ('第 ' + stepCur + ' / ' + (stepTotal || total) + ' 步'));
    if (now) now.textContent = D.lastText || '';
    if (fill) fill.style.width = (total ? Math.round((D.done ? total : done) / total * 100) : 0) + '%';
    if (pb) { pb.textContent = D.done ? '已完成' : (D.playing ? '暂停' : '继续'); pb.disabled = !!(D.done || D.failed); }
    syncAnnUi();
    syncDemoTools();
  }
  function demoPrepareStep(extraDelay) {
    var D = V.demo; if (!D) return;
    if (D.i >= D.plan.length) { D.phase = 99; return; }
    var op = D.plan[D.i], now = Date.now(), extra = extraDelay || 0;
    D.phase = 0;
    if (op.k === 'wait') {
      D.lastText = '等待反应 / 读数稳定…';
      D.nextAt = now + extra + Math.max(80, Math.round((op.ms || 0) * (D.waitScale || 1)));
      syncDemoUi(); return;
    }
    if (op.k === 'act') {
      select(op.uid);
      D.lastText = '操作「' + demoObjectLabel(op.uid) + '」：' + demoActionLabel(op.uid, op.id);
      D.nextAt = now + extra + Math.round(D.gap * 0.75);
    } else if (op.k === 'drop') {
      select(op.src);
      var so = findObj(V.S, op.src), dobj = findObj(V.S, op.dst), verb = so && dobj ? dropVerb(so, dobj) : '拖放';
      D.lastText = '拖放：' + demoObjectLabel(op.src) + ' → ' + demoObjectLabel(op.dst) + '（' + verb + '）';
      D.nextAt = now + extra + Math.round(D.gap * 0.85);
    } else if (op.k === 'record') {
      D.lastText = '核对现象与读数，生成实验结论…';
      D.nextAt = now + extra + Math.round(D.gap * 0.8);
    }
    syncDemoUi();
  }
  function demoFail(msg) {
    var D = V.demo; if (!D) return;
    D.failed = msg || '操作未生效'; D.playing = false;
    D.lastText = '演示中止：' + D.failed;
    syncDemoUi();
    toast('标准流程演示中止：' + D.failed + '。可退出演示后自己操作。', 'warn');
  }
  function demoFinish() {
    var D = V.demo; if (!D || D.done) return;
    D.done = true; D.playing = false;
    var r = D.recorded;
    D.lastText = '标准流程演示完成：' + (r ? (r.title || r.exp || '实验结论已生成') : '全部标准步骤已走完');
    syncDemoUi();
    toast('标准流程演示完成，可点「退出演示」回到你自己的台面继续做。', 'ok', false);
  }
  function demoExec(op) {
    var D = V.demo, def = V.task; if (!D || !def) return false;
    if (op.k === 'act') {
      var o = findObj(V.S, op.uid); if (!o) { demoFail('找不到物件「' + op.uid + '」'); return false; }
      var r1 = call(def.act, def, [V.S, o, op.id, Date.now()], null);
      if (!demoResOk(r1)) { demoFail(r1 && r1.msg ? r1.msg : '动作未生效'); return false; }
      finish(r1, o.uid);
      if (V.demo) V.demo.lastText = r1 && r1.msg ? r1.msg : V.demo.lastText;
      return true;
    }
    if (op.k === 'drop') {
      var src = findObj(V.S, op.src), dst = findObj(V.S, op.dst);
      if (!src || !dst) { demoFail('找不到拖放物件'); return false; }
      var r2 = call(def.drop, def, [V.S, src, dst, Date.now()], null);
      if (!demoResOk(r2)) { demoFail(r2 && r2.msg ? r2.msg : '拖放未生效'); return false; }
      select(dst.uid);
      finish(r2, dst.uid);
      if (V.demo) V.demo.lastText = r2 && r2.msg ? r2.msg : V.demo.lastText;
      return true;
    }
    if (op.k === 'record') {
      var r = call(def.result, def, [V.S], null);
      if (!r) { demoFail('实验结论尚未生成'); return false; }
      V.S.recorded = true; D.recorded = r;
      logOp(V.S, '演示记录：' + (r.title || r.exp || ''), 'ok');
      postChange();
      D.lastText = '生成实验结论：' + (r.title || r.exp || '已生成');
      toast(D.lastText, 'ok', false);
      return true;
    }
    return true;
  }
  function demoTick() {
    var D = V.demo; if (!D || !D.playing || D.done || D.failed) return;
    var now = Date.now(); if (now < D.nextAt) return;
    if (D.i >= D.plan.length) { demoFinish(); return; }
    var op = D.plan[D.i];
    if (op.k === 'wait') { D.i++; demoPrepareStep(); return; }
    if (D.phase === 0) {
      if (!demoExec(op)) return;
      if (!V.demo || V.demo.failed) return;
      D.phase = 1; D.nextAt = Date.now() + Math.round(D.gap * 0.5);
      syncDemoUi();
      return;
    }
    D.i++; demoPrepareStep();
  }
  function toggleDemoPause() {
    var D = V.demo; if (!D || D.done || D.failed) return;
    D.playing = !D.playing;
    if (D.playing) D.nextAt = Date.now() + 120;
    syncDemoUi();
  }
  function stopDemo(silent) {
    var was = !!V.demo, prev = V.demoPrev;
    V.demo = null; V.demoPrev = null;
    if (V.el) V.el.classList.remove('demo-on');
    var el = $('lbwDemo'); if (el) { el.hidden = true; el.classList.remove('on'); }
    syncAnnUi(); syncDemoTools();
    if (V.api && V.api.memory) {
      if (V.demoPrevReaction === undefined) { try { delete V.api.memory.lastReaction; } catch (e0) { } }
      else if (V.demoPrevReaction !== null) V.api.memory.lastReaction = V.demoPrevReaction;
    }
    V.demoPrevReaction = null;
    if (!was) return;
    V.pulse = null; V.phens = []; V.sel = null; setLast('', '');
    if (V.task && V.S) {
      V.S = stateFor(V.task);
      if (prev) {
        V.sel = prev.sel && findObj(V.S, prev.sel) && !findObj(V.S, prev.sel).hidden ? prev.sel : null;
        if (V.focus) V.pane = prev.pane || null;
        if (!V.focus) V.pane = null;
        V.viewAnim = null;
        applyViewPose({ yaw: prev.yaw, pitch: prev.pitch, zoom: prev.zoom }, prev.viewName || '自定义', prev.viewLabel || '', true);
        syncFocusUi();
      } else if (V.focus) { V.pane = null; syncFocusUi(); }
      postChange();
    }
    if (!silent) toast('已退出标准流程演示，回到你自己的台面和视角继续。', '', false);
  }
  function startDemo(taskOrId, opts) {
    var def = typeof taskOrId === 'string' ? K.get(taskOrId) : (taskOrId || V.task);
    if (!def) return false;
    if (V.tasks.indexOf(def) < 0) { toast('这个实验不在当前工位。', 'warn'); return false; }
    var plan = demoPlanFor(def.id);
    if (!plan || !plan.length) { toast('这个实验暂未生成标准流程演示脚本。', 'warn'); return false; }
    var keepPrev = null;
    if (V.demo) { keepPrev = V.demoPrev; stopDemo(true); }
    closeNotebook(); closeHelp(); closeRefs();
    if (!keepPrev) {
      var pose = V.viewAnim ? V.viewAnim.to : { yaw: V.yaw, pitch: V.pitch, zoom: V.zoom };
      var vl = $('lbwViewLabel');
      keepPrev = { sel: V.sel && V.S && findObj(V.S, V.sel) ? V.sel : null, pane: V.focus ? V.pane : null, yaw: pose.yaw, pitch: pose.pitch, zoom: pose.zoom, viewName: V.viewName, viewLabel: vl ? vl.textContent : '' };
    }
    V.demoPrev = keepPrev;
    V.demoPrevReaction = V.api && V.api.memory ? V.api.memory.lastReaction : null;
    selectTask(def, true);
    if (V.focus) { V.pane = null; syncFocusUi(); applyPreset('front', false); }
    V.S = freshState(def);
    V.sel = null; V.pulse = null; V.phens = []; V.resSeen = ''; setLast('', '');
    V.annOpen = true; V.annTab = 'step';
    V.demo = { taskId: def.id, plan: plan, i: 0, phase: 0, gap: opts && opts.gap != null ? Math.max(10, opts.gap) : 650, waitScale: opts && opts.waitScale > 0 ? opts.waitScale : 1, playing: true, nextAt: 0, done: false, failed: null, recorded: null, lastText: '标准实验流程演示准备中…' };
    if (V.el) V.el.classList.add('demo-on');
    clearTimeout(V.toastTimer);
    var tt = $('lbwToast'); if (tt) tt.className = 'lbw-toast';
    postChange();
    demoPrepareStep(700);
    return true;
  }
  function needsAnim() {
    if (V.pulse) return true;
    if (V.S && V.S.flags && V.S.flags.running) return true;
    var sec = Date.now() / 1000, os = (V.S && V.S.objs) || [];
    if (V.S && V.S.fxUntil && sec < V.S.fxUntil + 0.15) return true;
    for (var i = 0; i < os.length; i++) {
      var d = os[i].data; if (!d || os[i].hidden) continue;
      if (d.running || d.steam || d.boiling || d.glowing || d.heating || d.lit || d.on) return true;
      if (d.dripping && d.dripAt == null) return true;
      if (d.flow && d.flowAt == null) return true;
      if (d.gas && d.gasAt == null) return true;
      if (d.bubbles && d.bubbleAt == null) return true;
      if (d.dripAt != null && sec - d.dripAt < 1.2) return true;
      if (d.turbid && d.turbidAt != null && sec - d.turbidAt < (d.turbidDur || 1.7) + 0.1) return true;
      for (var k in d) {
        if (!Object.prototype.hasOwnProperty.call(d, k) || k.slice(-2) !== 'At') continue;
        var at = d[k]; if (typeof at !== 'number') continue;
        var base = k.slice(0, -2), dur = d[base + 'Dur'];
        if (dur == null && (base === 'drip' || base === 'flow')) dur = 1.2;
        if (dur != null && sec >= at && sec < at + dur + 0.25) return true;
        if (base.indexOf('steam') === 0 && dur != null && sec < at + dur + 0.1) return true;
      }
    }
    return false;
  }
  function loop(ts) {
    if (!V.open || !V.mainOn) { V.raf = 0; return; }
    V.raf = root.requestAnimationFrame(loop);
    if (V.demo) demoTick();
    if (V.task && typeof V.task.tick === 'function') {
      var r = call(V.task.tick, V.task, [V.S, Date.now()], null);
      if (r) finish(r, r.fxUid || null);
    }
    var dMove = stepDrawers();
    if (V.viewAnim) V.dirty = true;
    if (dMove) V.dirty = true;
    var anim = needsAnim() || !!V.viewAnim || dMove || demoPlayingNow();
    if (!V.dirty && !(anim && ts - V.lastDraw >= 32)) return;
    if (anim) buildItems();
    V.lastDraw = ts; V.dirty = false;
    updateCam();
    var ctx = V.ctx; if (!ctx || !V.cam) return;
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    var sc = V.scene || { bg: '#dde6ea', fog: FOG, lights: LIGHTS };
    C.render(ctx, V.cam, { bg: sc.bg, items: V.items, lights: sc.lights || LIGHTS, fog: sc.fog || FOG, labels: [] });
    drawScreens(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    positionLabels();
    if (V.task && typeof V.task.inset === 'function') drawInset();
  }
  function startLoop() { if (!V.raf) V.raf = root.requestAnimationFrame(loop); }

  function setLast(msg, tone) {
    var el = $('lbwLast'); if (!el) return;
    el.textContent = msg || ''; el.className = 'last' + (msg && tone ? ' ' + tone : '');
  }
  function toast(msg, tone, keep) {
    if (V.demo && tone !== 'warn') { if (keep !== false) setLast(msg, tone); return; }
    var t = $('lbwToast'); if (!t) return;
    t.textContent = msg; t.className = 'lbw-toast on' + (tone ? ' tone-' + tone : '');
    if (keep !== false) setLast(msg, tone);
    clearTimeout(V.toastTimer);
    V.toastTimer = setTimeout(function () { t.className = 'lbw-toast'; }, 5200);
  }
  function onKey(e) {
    if (!V.open) return;
    if (nbv() && nbv().isOpen()) {
      if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeNotebook(); }
      return;
    }
    var tag = e.target && e.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT') return;
    if (e.code === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (V.refsOpen) closeRefs(); else if ($('lbwHelp') && $('lbwHelp').classList.contains('on')) closeHelp(); else if (V.demo) stopDemo(false); else if (fullscreenEl()) {
        var ex = root.document.exitFullscreen || root.document.webkitExitFullscreen;
        if (ex) { try { var pe = ex.call(root.document); if (pe && pe.catch) pe.catch(function () {}); } catch (e1) { } }
      } else leave();
      return;
    }
    var block = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyG', 'KeyH', 'KeyN', 'KeyV', 'KeyL', 'KeyT', 'KeyP', 'KeyM', 'KeyC', 'Digit1', 'Digit2', 'Digit3'];
    if (block.indexOf(e.code) >= 0) { e.stopImmediatePropagation(); if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault(); }
  }
  function bindKeys() { if (V.keysBound) return; V.keysBound = true; root.addEventListener('keydown', onKey, true); }
  function unbindKeys() { if (!V.keysBound) return; V.keysBound = false; root.removeEventListener('keydown', onKey, true); }

  function showGate(miss) {
    V.mainOn = false;
    $('lbwMain').style.display = 'none'; var g = $('lbwGate'); g.classList.add('on');
    $('lbwGateText').textContent = '进入「' + (V.station.fpName || V.station.name) + '」开始台面操作前，必须先穿戴好下列个人防护装备：';
    $('lbwGateItems').innerHTML = miss.map(function (m) { return '<span>' + esc(m.name) + '</span>'; }).join('');
  }
  function wearMissing() {
    if (!V.api || !V.station) return;
    var req = V.station.requires || [], miss = V.api.missingPpe(req) || [];
    miss.forEach(function (m) { call(V.api.togglePpe, V.api, [m.id]); });
    var left = V.api.missingPpe(req) || [];
    if (left.length) { showGate(left); toast('还有防护装备未穿戴齐全：' + left.map(function (m) { return m.name; }).join('、'), 'warn'); return; }
    enterBench();
  }
  function enterBench() {
    var g = $('lbwGate'); g.classList.remove('on'); var m = $('lbwMain'); m.style.display = ''; V.mainOn = true;
    var first = V.tasks[0];
    for (var i = 0; i < V.tasks.length; i++) { var s = peekState(V.tasks[i]); if (!s || !s.recorded) { first = V.tasks[i]; break; } }
    if (!V.task || V.tasks.indexOf(V.task) < 0) selectTask(first, true); else postChange();
    resize(); updateCam(); startLoop();
    toast('已进入台面操作模式：直接拖动台面物件做实验，点选物件看它能做什么；Esc 离开。', 'ok', false);
  }

  function open(st, api) {
    if (!handles(st) || !api) return false;
    ensureDom();
    if (V.open) close();
    V.station = st; V.api = api; V.tasks = K.byStation(st.id);
    V.open = true; V.mainOn = false; V.task = null; V.S = null; V.sel = null; V.hover = null; V.press = null; V.drag = null; V.orbit = null; V.env = []; V.envKey = null; V.scene = null; V.objs = []; V.items = []; V.dropHover = null; V.pulse = null; V.resSeen = ''; V.sfxLast = null; V.sfxCount = 0; sfxSync();
    V.drawerCur = {}; V.drawerTarget = {}; V.hoverDrawer = null; V.viewAnim = null;
    var mem0 = api.memory || {};
    V.focus = mem0.labBenchFocus !== false;
    V.pane = null;
    applyViewPose(V.focus ? VIEW_FOCUS : VIEW_STD, V.focus ? 'front' : 'std', V.focus ? VIEW_FOCUS.label : (VIEW_STD.label || 'standard'), true);
    syncFocusUi();
    $('lbwStation').textContent = st.fpName || st.name || '实验台';
    $('lbwSub').textContent = (typeof api.subjectName === 'function' ? call(api.subjectName, api, [], '') : '') + ' · 台面操作模式 · 本工位 ' + V.tasks.length + ' 项实验';
    V.el.classList.add('on'); V.el.setAttribute('aria-hidden', 'false'); root.document.documentElement.classList.add('lbw-lock');
    bindKeys();
    var req = st.requires || [], miss = (req.length && typeof api.missingPpe === 'function') ? (call(api.missingPpe, api, [req], []) || []) : [];
    if (miss.length) showGate(miss); else enterBench();
    return true;
  }
  function close() {
    if (!V.open) return;
    if (V.demo) stopDemo(true);
    V.open = false; V.mainOn = false; V.pane = null;
    hideDrawerHint(); V.hoverDrawer = null; V.viewAnim = null;
    if (fullscreenEl()) {
      var ex = root.document.exitFullscreen || root.document.webkitExitFullscreen;
      if (ex) { try { var pf = ex.call(root.document); if (pf && pf.catch) pf.catch(function () {}); } catch (e0) { } }
    }
    syncFocusUi();
    if (nbv() && nbv().isOpen()) call(nbv().close, nbv(), [], null);
    V.el && V.el.classList.remove('nb-open');
    if (V.raf) root.cancelAnimationFrame(V.raf); V.raf = 0;
    unbindKeys(); clearTimeout(V.toastTimer);
    if (V.el) { V.el.classList.remove('on'); V.el.setAttribute('aria-hidden', 'true'); }
    root.document.documentElement.classList.remove('lbw-lock');
    V.press = null; V.drag = null; V.orbit = null; V.dropHover = null; V.hover = null; hideDropHint();
    if (V.canvas) V.canvas.classList.remove('grabbing', 'pointing');
    var box = $('lbwInset'); if (box) box.classList.remove('on');
    closeHelp(); closeRefs();
  }
  function leave() {
    if (root.FullLabFPStations && typeof root.FullLabFPStations.isOpen === 'function' && root.FullLabFPStations.isOpen()) {
      if (root.FullLabFP3D && typeof root.FullLabFP3D.closeStation === 'function') { root.FullLabFP3D.closeStation(); return; }
      root.FullLabFPStations.close(); return;
    }
    close();
    if (V.api && typeof V.api.onPanelClosed === 'function') call(V.api.onPanelClosed, V.api, []);
  }

  root.LabBenchWork = {
    version: '1.1.0', handles: handles, open: open, close: close, leave: leave, isOpen: function () { return V.open; },
    select: select, act: function (uid, id) { select(uid); doAction(id); }, record: recordResult, redo: redoTask, openRefs: openRefs, closeRefs: closeRefs, objData: function (uid) { var e = entry(uid); return e && e.o ? e.o.data : null; }, resize: function () { if (V.open && V.mainOn) { resize(); updateCam(); V.dirty = true; } },
    setFocus: function (on) { if (typeof on === 'boolean' && on !== V.focus) toggleFocus(); return V.focus; },
    setPane: function (p) { setPane(p || null); return V.pane; },
    startDemo: startDemo, stopDemo: function () { stopDemo(false); }, toggleDemoPause: toggleDemoPause,
    applyPreset: function (name, instant) { return applyPreset(name, instant !== false); },
    setView: function (name) { return applyPreset(name, false); },
    zoomView: function (d) { zoomView(d); }, toggleDrawer: toggleDrawer,
    drawerPoint: function (id) {
      if (!V.cam) return null; var def = drawerById(id); if (!def) return null;
      var off = (V.drawerCur[id] || 0) * def.pull, B = C.cameraBasis(V.cam);
      var p = C.projectPoint(B, V.cam, [def.x, def.y, def.faceZ + off + 0.01]); if (!p) return null;
      var r = V.canvas.getBoundingClientRect();
      return { x: r.left + p.x / V.cam.w * r.width, y: r.top + p.y / V.cam.h * r.height };
    },
    state: function () {
      return {
        open: V.open, mainOn: V.mainOn, station: V.station ? V.station.id : null, subject: V.api ? V.api.subject : null,
        focus: V.focus, pane: V.pane,
        task: V.task ? V.task.id : null, sel: V.sel, recorded: V.S ? !!V.S.recorded : false,
        tasks: V.tasks.map(function (d) { var s = peekState(d); return { id: d.id, title: d.title, recorded: !!(s && s.recorded) }; }),
        objects: V.objs.map(function (e) { return { uid: e.o.uid, model: e.o.model, label: e.o.label, x: +e.o.x.toFixed(3), z: +e.o.z.toFixed(3), fixed: !!e.o.fixed }; }),
        steps: V.task && V.S ? V.task.steps.map(function (st, i) { return { i: i, done: !!call(st.done, null, [V.S], false), text: st.text }; }) : [],
        result: V.task && V.S ? call(V.task.result, V.task, [V.S], null) : null,
        drawers: V.drawerDefs ? V.drawerDefs.map(function (d) { return { id: d.id, label: d.label, contents: d.contents.slice(), open: (V.drawerTarget[d.id] || 0) > 0.5, cur: +(V.drawerCur[d.id] || 0).toFixed(3) }; }) : [],
        hoverDrawer: V.hoverDrawer || null,
        demo: V.demo ? { taskId: V.demo.taskId, i: V.demo.i, total: V.demo.plan.length, playing: V.demo.playing, done: V.demo.done, failed: V.demo.failed, text: V.demo.lastText, recorded: !!V.demo.recorded, step: annStepIndex() + 1 } : null,
        ann: annState(),
        view: { name: V.viewName, yaw: +V.yaw.toFixed(3), pitch: +V.pitch.toFixed(3), zoom: +V.zoom.toFixed(3), anim: !!V.viewAnim, presets: Object.keys(VIEW_PRESETS), focus: !!V.focus },
        geom: { w: V.cssW, h: V.cssH, cam: V.cam ? { x: +V.cam.x.toFixed(3), y: +V.cam.y.toFixed(3), z: +V.cam.z.toFixed(3) } : null, items: V.items.length, subjects: V.envKey || V.envSub, envKey: V.envKey, envItems: V.env.length, bg: V.scene ? V.scene.bg : null, pose: V.pose ? { src: V.pose.src, dst: V.pose.dst, verb: V.pose.verb, deg: V.pose.deg, rx: +V.pose.rx.toFixed(1), rz: +V.pose.rz.toFixed(1) } : null, phenomena: V.phens.map(function (p) { return p.uid + ':' + p.text; }), pulse: V.pulse && (Date.now() - V.pulse.t0 < 800) ? V.pulse.uid : null },
        lastReaction: V.api && V.api.memory ? V.api.memory.lastReaction || null : null,
        notebook: { count: nb() ? nb().count() : 0, open: !!(nbv() && nbv().isOpen()), page: nbv() ? nbv().currentId() : null },
        ops: V.S && V.S.oplog ? V.S.oplog.length : 0,
        refs: { open: V.refsOpen, tab: V.refsTab, query: V.refsQuery },
        sfx: sfxEnabled(), sfxLast: V.sfxLast || null, sfxCount: V.sfxCount || 0
      };
    },
    project: function (uid) {
      if (!V.cam) return null; var e = entry(uid); if (!e) return null;
      var B = C.cameraBasis(V.cam), p = C.projectPoint(B, V.cam, e.anchor); if (!p) return null;
      var r = V.canvas.getBoundingClientRect();
      return { x: r.left + p.x / V.cam.w * r.width, y: r.top + p.y / V.cam.h * r.height, cx: r.left + p.x / V.cam.w * r.width, cy: r.top + p.y / V.cam.h * r.height, r: r, z: p.z };
    },
    center: function (uid) {
      if (!V.cam) return null; var e = entry(uid); if (!e) return null;
      var c = [(e.min[0] + e.max[0]) / 2, (e.min[1] + e.max[1]) / 2, (e.min[2] + e.max[2]) / 2];
      var B = C.cameraBasis(V.cam), p = C.projectPoint(B, V.cam, c); if (!p) return null;
      var r = V.canvas.getBoundingClientRect();
      return { x: r.left + p.x / V.cam.w * r.width, y: r.top + p.y / V.cam.h * r.height };
    }
  };
})();
