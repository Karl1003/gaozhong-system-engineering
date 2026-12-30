/* fulllab-3d-curriculum.js — 高中实验全口径覆盖目录与通用设施映射（P-316 · 第五轮 · v1.3.0）
 * 口径：化学 18 个必做学生实验、物理 21 个必做学生实验（2017 年版 2020 年修订普通高中课程标准）；生物按课标与 2019 人教版
 *       5 册教材“探究·实践”及教育部《中小学实验教学基本目录（2023）》口径整理 40 项核心实验/实践（含模型、调查、讨论）。
 *       `scene` 是本工位主落位（对应 FullLabFPData 的工位 kind）；`also` 是相邻共享工位；`need` 是该实验所需通用器材/条件。
 *       通用设施（ppe / safety / wash / store / instrument 等）在三科之间按真实实验室复用；19 站坐标与设备 id 不变。
 *       v1.3.0：新增「安全引导」面板——按真实实验室实验前安全准入流程，判定 PPE 穿戴、危废分类、应急情景与实验记录四步。
 * 只读依赖：无（纯数据 + 查询函数）；UMD：window.FullLab3DCurriculum / require()。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  root.FullLab3DCurriculum = api;
  if (root.document) bindUi(root, api);
  function bindUi(root, C) {
    var panel = null, filter = 'all', ui = { open: false, filter: 'all', shown: 0, total: C.ALL.length }, taskPanel = null, taskTimer = null, taskOpen = false;
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function fp() { return root.FullLabFP3D; }
    function ensurePanel() {
      var o = root.document.getElementById('f3dOverlay'); if (!o) return null;
      if (panel && o.contains(panel)) return panel;
      panel = root.document.createElement('section'); panel.id = 'f3dCurrPanel'; panel.className = 'f3d-curr'; panel.setAttribute('aria-hidden', 'true');
      panel.innerHTML = '<div class="f3d-curr-head"><div><span class="f3d-kicker">高中实验全口径覆盖 · 79 项核心 + 4 项拓展</span><h3>实验目录与工位导航</h3><p class="f3d-curr-sub" id="f3dCurrSub"></p></div><button type="button" id="f3dCurrClose">关闭</button></div>' +
        '<div class="f3d-curr-tabs" id="f3dCurrTabs"></div><div class="f3d-curr-body" id="f3dCurrBody"></div><div class="f3d-curr-foot">通用设施可共享：入口缓冲区（3 科）· 应急冲淋/消防（3 科）· 定量称量 · 通用湿法操作台 · 洗消灭菌 · 通风柜/显微镜/无菌区/力学/电磁/光学/热学/近代物理</div>';
      o.appendChild(panel);
      panel.querySelector('#f3dCurrClose').addEventListener('click', function () { close(); });
      panel.querySelector('#f3dCurrTabs').addEventListener('click', function (e) { var b = e.target.closest('[data-cf]'); if (b) { filter = b.getAttribute('data-cf'); render(); } });
      panel.querySelector('#f3dCurrBody').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) go(b.getAttribute('data-go')); });
      if (!o.__f3dCurrObs && root.MutationObserver) { o.__f3dCurrObs = 1; new root.MutationObserver(function () { if (ui.open && !o.classList.contains('open')) close(); }).observe(o, { attributes: true, attributeFilter: ['class'] }); }
      return panel;
    }
    function render() {
      if (!panel) return;
      var s = C.summary(), tabs = [['all', '全部', C.ALL.length], ['chem', '化学', C.list('chem').length], ['phy', '物理', C.list('phy').length], ['bio', '生物', C.list('bio').length]];
      panel.querySelector('#f3dCurrSub').textContent = '底线：化学 18 / 物理 21 / 生物 40 必做与核心实践全部落位（合计 ' + s.required + ' 项）；每项对应真实工位，通用设施在三科间共享复用。';
      panel.querySelector('#f3dCurrTabs').innerHTML = tabs.map(function (t) { return '<button type="button" class="' + (filter === t[0] ? 'on' : '') + '" data-cf="' + t[0] + '">' + t[1] + ' <b>' + t[2] + '</b></button>'; }).join('');
      var items = filter === 'all' ? C.ALL : C.list(filter), html = items.map(function (e, i) {
        var also = e.also.map(function (k) { return C.sceneLabel(e.subject, k); }).join('、');
        return '<article class="f3d-exp ' + e.subject + (e.required ? '' : ' ext') + '" data-exp="' + esc(e.id) + '"><div class="f3d-exp-top"><span class="f3d-exp-mod">' + esc(e.module) + '</span><span class="f3d-exp-type">' + esc(e.type) + '</span>' + (e.required ? '' : '<span class="f3d-exp-ext">拓展</span>') + '<span class="f3d-exp-no">' + String(i + 1).padStart(2, '0') + '</span></div>' +
          '<h4>' + esc(e.name) + '</h4><p class="f3d-exp-need">' + esc(e.need) + '</p><p class="f3d-exp-scene"><b>' + esc(C.sceneLabel(e.subject, e.scene)) + '</b>' + (also ? ' · 另用 ' + esc(also) : '') + '</p><button type="button" data-go="' + esc(e.id) + '">前往工位</button></article>';
      }).join('');
      panel.querySelector('#f3dCurrBody').innerHTML = html;
      ui.filter = filter; ui.shown = items.length; ui.total = C.ALL.length;
    }
    function open() {
      var api = fp(); if (!api || !api.state().open) return false;
      if (taskOpen) closeTask();
      filter = 'all'; ensurePanel(); render(); panel.classList.add('on'); panel.setAttribute('aria-hidden', 'false'); ui.open = true;
      var btn = root.document.getElementById('f3dCurr'); if (btn) btn.classList.add('on');
      return true;
    }
    function close() {
      if (!panel) return; panel.classList.remove('on'); panel.setAttribute('aria-hidden', 'true'); ui.open = false, ui.filter = filter;
      var btn = root.document.getElementById('f3dCurr'); if (btn) btn.classList.remove('on');
    }
    function go(id) {
      var api = fp(), e = C.ALL.filter(function (x) { return x.id === id; })[0]; if (!api || !e) return false;
      close();
      if (api.state().overhead) { var tb = root.document.getElementById('f3dTop'); if (tb) tb.click(); }
      if (api.state().subject !== e.subject) api.switch(e.subject);
      var st = api.stations().filter(function (x) { return x.kind === e.scene; })[0]; if (!st) return false;
      api.teleport(st.x, Math.min(10.05, st.z + st.hy + 1.35), -Math.PI / 2, 0); api.openStation(st.id); return true;
    }
    /* ---------- v1.3.0 实验前安全引导：按真实实验室准入流程判定 4 步，只读 3D 当前状态 ---------- */
    function taskState() {
      var api = fp(); if (!api || !api.state || !api.state().open) return null;
      var st = api.state(), fd = root.FullLabFPData || {}, ses = st.memory || {}, subject = st.subject;
      var req = [], sts = ((fd.subjects || {})[subject] || {}).stations || [];
      sts.forEach(function (s) { (s.requires || []).forEach(function (id) { if (req.indexOf(id) < 0) req.push(id); }); });
      var ppeNames = { goggles: '护目镜', coat: '实验服', gloves: '手套' };
      function pn(id) { return ppeNames[id] || id; }
      var worn = st.ppe || {}, miss = req.filter(function (id) { return !worn[id]; });
      var store = ses.store || {}, safety = ses.safety || {}, sc = (fd.safetyScenarios || {})[subject] || { opts: [] }, chosen = safety.choice >= 0 ? sc.opts[safety.choice] : null;
      var doneN = (st.done || []).length, mainKind = subject === 'chem' ? 'bench' : subject === 'bio' ? 'micro' : 'mech';
      var steps = [
        { id: 'ppe', title: '穿戴本区个人防护', desc: '真实实验室准入：按本区要求穿戴' + req.map(pn).join('、') + '；点顶部防护按钮或按 C 一键穿戴。', ok: miss.length === 0, note: miss.length ? '待完成 · 还缺 ' + miss.map(pn).join('、') : '已完成 · 防护齐全', go: 'ppe', goLabel: '去入口缓冲区' },
        { id: 'waste', title: '完成 1 次危废分类', desc: '在试剂库（危废暂存区）读出废液名称，投入正确的分类收集桶。', ok: !!(store.fixed >= 1), note: store.fixed >= 1 ? '已完成 · 已答对 ' + store.fixed + ' 题' : '待完成 · 尚未答对', go: 'store', goLabel: '去试剂库' },
        { id: 'safety', title: '完成本区安全情景处置', desc: '在应急站选择本区真实情景的正确处置方式（先保护人，再处理试剂）。', ok: !!(chosen && chosen.ok), note: chosen && chosen.ok ? '已完成 · 应急情景处置正确' : (chosen ? '待完成 · 上次处置不正确，可重新作答' : '待完成 · 尚未作答'), go: 'safety', goLabel: '去应急站' },
        { id: 'record', title: '完成 1 次操作并记入记录本', desc: '在任一工位完成一次真实操作并点击「记入记录本」（如危废分类、应急处置或主工位实验）。', ok: doneN >= 1, note: doneN >= 1 ? '已完成 · 已记录 ' + doneN + ' 条' : '待完成 · 记录本仍为空', go: mainKind, goLabel: '去主工位' }
      ];
      var done = steps.filter(function (x) { return x.ok; }).length;
      return { subject: subject, subjectLabel: subject === 'chem' ? '化学' : subject === 'bio' ? '生物' : '物理', steps: steps, done: done, total: steps.length, complete: done === steps.length };
    }
    function ensureTaskPanel() {
      var o = root.document.getElementById('f3dOverlay'); if (!o) return null;
      if (taskPanel && o.contains(taskPanel)) return taskPanel;
      taskPanel = root.document.createElement('section'); taskPanel.id = 'f3dTaskPanel'; taskPanel.className = 'f3d-curr f3d-task'; taskPanel.setAttribute('aria-hidden', 'true');
      taskPanel.innerHTML = '<div class="f3d-curr-head"><div><span class="f3d-kicker">实验前安全引导 · 真实实验室准入流程</span><h3>安全准入与实验引导</h3><p class="f3d-curr-sub" id="f3dTaskSub"></p></div><button type="button" id="f3dTaskClose">关闭</button></div>' +
        '<div class="f3d-task-body" id="f3dTaskBody"></div><div class="f3d-curr-foot">判定只读当前 3D 状态：防护穿戴、危废分类正确数、安全情景作答与实验记录本；不改切片会话、不写回物理参数。</div>';
      o.appendChild(taskPanel);
      taskPanel.querySelector('#f3dTaskClose').addEventListener('click', function () { closeTask(); });
      taskPanel.querySelector('#f3dTaskBody').addEventListener('click', function (e) { var b = e.target.closest('[data-task-go]'); if (b) goKind(b.getAttribute('data-task-go')); });
      if (!o.__f3dTaskObs && root.MutationObserver) { o.__f3dTaskObs = 1; new root.MutationObserver(function () { if (taskOpen && !o.classList.contains('open')) closeTask(); }).observe(o, { attributes: true, attributeFilter: ['class'] }); }
      return taskPanel;
    }
    function renderTask() {
      if (!taskPanel || !taskOpen) return;
      var t = taskState(); if (!t) return;
      taskPanel.querySelector('#f3dTaskSub').textContent = t.subjectLabel + '实验区 · 已完成 ' + t.done + ' / ' + t.total + (t.complete ? ' · 引导任务已通过，可开始实验' : ' · 按顺序完成以下 4 步，全部完成即本次准入通过');
      taskPanel.querySelector('#f3dTaskBody').innerHTML = '<div class="f3d-task-prog" aria-hidden="true"><i style="width:' + Math.round(t.done / t.total * 100) + '%"></i></div>' + t.steps.map(function (s, i) {
        return '<div class="f3d-task-step' + (s.ok ? ' done' : '') + '" data-task-step="' + esc(s.id) + '"><span class="f3d-task-mark">' + (s.ok ? '✓' : (i + 1)) + '</span><div class="f3d-task-txt"><b>' + (i + 1) + ' · ' + esc(s.title) + '</b><p>' + esc(s.desc) + '</p><em>' + esc(s.note) + '</em></div><button type="button" class="f3d-task-go" data-task-go="' + esc(s.go) + '">' + esc(s.goLabel) + '</button></div>';
      }).join('');
    }
    function openTask() {
      var api = fp(); if (!api || !api.state().open) return false;
      if (ui.open) close();
      ensureTaskPanel(); taskOpen = true; taskPanel.classList.add('on'); taskPanel.setAttribute('aria-hidden', 'false');
      var btn = root.document.getElementById('f3dTasks'); if (btn) btn.classList.add('on');
      renderTask();
      if (taskTimer) clearInterval(taskTimer);
      taskTimer = root.setInterval(renderTask, 400);
      return true;
    }
    function closeTask() {
      taskOpen = false; if (taskTimer) { clearInterval(taskTimer); taskTimer = null; }
      if (taskPanel) { taskPanel.classList.remove('on'); taskPanel.setAttribute('aria-hidden', 'true'); }
      var btn = root.document.getElementById('f3dTasks'); if (btn) btn.classList.remove('on');
    }
    function goKind(kind) {
      var api = fp(); if (!api || !api.state().open || !kind) return false;
      closeTask();
      if (api.state().overhead) { var tb = root.document.getElementById('f3dTop'); if (tb) tb.click(); }
      var st = api.stations().filter(function (x) { return x.kind === kind; })[0]; if (!st) return false;
      if (api.state().stationOpen) api.closeStation();
      api.teleport(st.x, Math.min(10.05, st.z + st.hy + 1.35), -Math.PI / 2, 0); api.openStation(st.id); return true;
    }
    root.document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#f3dCurr'); if (b) { e.preventDefault(); if (ui.open) close(); else open(); } });
    root.document.addEventListener('keydown', function (e) { if (!ui.open) return; if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.code !== 'Tab') e.stopPropagation(); }, true);
    root.document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#f3dTasks'); if (b) { e.preventDefault(); if (taskOpen) closeTask(); else openTask(); } });
    root.document.addEventListener('keydown', function (e) { if (!taskOpen) return; if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); closeTask(); } else if (e.code !== 'Tab') e.stopPropagation(); }, true);
    C.ui = { open: open, close: close, toggle: function () { return ui.open ? (close(), false) : open(); }, state: function () { return Object.assign({}, ui); }, go: go, refresh: render };
    C.task = { open: openTask, close: closeTask, toggle: function () { return taskOpen ? (closeTask(), false) : openTask(); }, state: taskState, go: goKind, isOpen: function () { return taskOpen; } };
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function item(id, subject, module, name, type, scene, also, need, required) {
    return { id: id, subject: subject, module: module, name: name, type: type, scene: scene, also: also || [], need: need, required: required !== false };
  }

  /* ---------- 化学：18 个必做学生实验 ---------- */
  var CHEM = [
    item('chem:solution', 'chem', '必修', '配制一定物质的量浓度的溶液', '实验', 'instrument', ['bench'], '电子天平、烧杯、玻璃棒、容量瓶、胶头滴管、试剂瓶'),
    item('chem:iron', 'chem', '必修', '铁及其化合物的性质实验', '实验', 'bench', ['store'], '试管、FeCl3/FeSO4/NaOH 溶液、KSCN、氯水'),
    item('chem:sulfur', 'chem', '必修', '不同价态含硫物质的转化', '实验', 'bench', ['hood'], '试管、Na2SO3、稀硫酸、酸性 KMnO4、H2S 气体（通风柜）'),
    item('chem:salt', 'chem', '必修', '用化学沉淀法去除粗盐中的杂质离子', '实验', 'bench', ['instrument'], '烧杯、漏斗、滤纸、玻璃棒、蒸发皿、酒精灯、铁架台'),
    item('chem:periodic', 'chem', '必修', '同周期、同主族元素性质的递变', '实验', 'bench', ['hood', 'store'], '试管、Na/Mg/Al、Cl2/Br2/I2 溶液（卤素操作进通风柜）'),
    item('chem:rate', 'chem', '必修', '化学反应速率的影响因素', '实验', 'bench', ['hood'], '试管、H2O2/MnO2、Na2S2O3/H2SO4、温度计、恒温水浴'),
    item('chem:electrochem', 'chem', '必修', '化学能转化成电能', '实验', 'bench', ['store'], '锌片、铜片、稀硫酸、导线、电流表、烧杯（原电池）'),
    item('chem:model', 'chem', '必修', '搭建球棍模型认识有机化合物分子的结构特点', '实验/模型', 'bench', [], '球棍模型组件、分子结构卡片'),
    item('chem:ethanol', 'chem', '必修', '乙醇、乙酸的主要性质', '实验', 'bench', ['hood', 'store'], '试管、乙醇、乙酸、Na2CO3、pH 试纸、酒精灯'),
    item('chem:plating', 'chem', '选择性必修', '简单的电镀实验', '实验', 'bench', ['store'], '直流电源、镀件、镀层金属、电镀液、电解槽、导线'),
    item('chem:fuelcell', 'chem', '选择性必修', '制作简单的燃料电池', '实验', 'bench', ['store'], '电极、电解质溶液、导线、小电流计/小灯泡'),
    item('chem:equilibrium', 'chem', '选择性必修', '探究影响化学平衡移动的因素', '实验', 'bench', ['hood'], '试管、FeCl3/KSCN、K2Cr2O7/NaOH、温度计、比色管'),
    item('chem:titration', 'chem', '选择性必修', '强酸与强碱的中和滴定', '实验', 'instrument', ['bench'], '酸式/碱式滴定管、滴定管夹、锥形瓶、指示剂、pH 计'),
    item('chem:hydrolysis', 'chem', '选择性必修', '盐类水解的应用', '实验', 'bench', ['instrument'], '试管、Na2CO3/CH3COONa/NH4Cl、酚酞、pH 试纸、酒精灯'),
    item('chem:complex', 'chem', '选择性必修', '简单配合物的制备', '实验', 'bench', ['store'], '试管、CuSO4、氨水、FeCl3/KSCN、AgNO3'),
    item('chem:ester', 'chem', '选择性必修', '乙酸乙酯的制备与性质', '实验', 'hood', ['bench'], '圆底烧瓶/试管、乙醇、乙酸、浓硫酸、饱和 Na2CO3、导管、加热'),
    item('chem:functional', 'chem', '选择性必修', '有机化合物中常见官能团的检验', '实验', 'bench', ['hood', 'store'], '试管、醛/醇/酚/酸/酯样品、银氨溶液、新制 Cu(OH)2、FeCl3'),
    item('chem:sugar', 'chem', '选择性必修', '糖的性质', '实验', 'bench', ['hood'], '试管、葡萄糖/蔗糖/淀粉、斐林试剂、碘水、稀硫酸、水浴')
  ];

  /* ---------- 物理：21 个必做学生实验 + 4 项课标内容/拓展（已在模型中） ---------- */
  var PHY = [
    item('phy:v-instant', 'phy', '必修', '测量做直线运动物体的瞬时速度', '实验', 'mech', ['elec'], '打点计时器、纸带、刻度尺、小车/斜面'),
    item('phy:spring', 'phy', '必修', '探究弹簧弹力与形变量的关系', '实验', 'mech', [], '弹簧、弹簧测力计、钩码、刻度尺、铁架台'),
    item('phy:force-add', 'phy', '必修', '探究两个互成角度的力的合成规律', '实验', 'mech', [], '木板、白纸、弹簧测力计×2、橡皮条、细绳、图钉'),
    item('phy:newton2', 'phy', '必修', '探究加速度与物体受力、物体质量的关系', '实验', 'mech', [], '气垫导轨/小车、光电门、钩码、天平'),
    item('phy:mech-energy', 'phy', '必修', '验证机械能守恒定律', '实验', 'mech', [], '打点计时器、重锤、纸带、刻度尺、铁架台'),
    item('phy:projectile', 'phy', '必修', '探究平抛运动的特点', '实验', 'mech', [], '斜槽、小球、白纸、复写纸、重垂线、刻度尺'),
    item('phy:centripetal', 'phy', '必修', '探究向心力大小与半径、角速度、质量的关系', '实验', 'mech', [], '向心力演示器（或力传感器+转台）、天平、刻度尺'),
    item('phy:capacitor', 'phy', '必修', '观察电容器的充、放电现象', '实验', 'elec', ['modern'], '电容器、直流电源、电流计/电流传感器、电压表、开关、导线'),
    item('phy:length', 'phy', '必修', '长度的测量及其测量工具的选用', '实验', 'elec', ['mech'], '游标卡尺、螺旋测微器、刻度尺、被测金属丝/工件'),
    item('phy:resistivity', 'phy', '必修', '测量金属丝的电阻率', '实验', 'elec', [], '螺旋测微器、刻度尺、电压表、电流表、滑动变阻器、电源、开关、导线'),
    item('phy:multimeter', 'phy', '必修', '用多用电表测量电学中的物理量', '实验', 'elec', [], '多用电表、电池、电阻、二极管、小灯泡'),
    item('phy:emf', 'phy', '必修', '测量电源的电动势和内阻', '实验', 'elec', [], '干电池、电压表、电流表、滑动变阻器/电阻箱、开关、导线'),
    item('phy:momentum', 'phy', '选择性必修', '验证动量守恒定律', '实验', 'mech', ['elec'], '气垫导轨/斜槽、小车/小球、光电门/打点计时器、天平、刻度尺'),
    item('phy:pendulum', 'phy', '选择性必修', '用单摆测量重力加速度的大小', '实验', 'mech', [], '单摆、秒表、刻度尺、游标卡尺'),
    item('phy:refraction', 'phy', '选择性必修', '测量玻璃的折射率', '实验', 'optics', [], '玻璃砖、大头针、量角器、白纸、直尺'),
    item('phy:double-slit', 'phy', '选择性必修', '用双缝干涉实验测量光的波长', '实验', 'optics', [], '双缝干涉仪（光源、滤光片、单缝、双缝、遮光筒、光屏）、测量头'),
    item('phy:induction', 'phy', '选择性必修', '探究影响感应电流方向的因素', '实验', 'elec', ['modern'], '条形磁铁、线圈、灵敏电流计、导线'),
    item('phy:transformer', 'phy', '选择性必修', '探究变压器原、副线圈电压与匝数的关系', '实验', 'elec', [], '可拆变压器、学生电源、交流电压表、导线'),
    item('phy:sensor', 'phy', '选择性必修', '利用传感器制作简单的自动控制装置', '实验', 'elec', ['modern'], '光敏/热敏/霍尔传感器、放大电路、继电器、小灯泡/蜂鸣器'),
    item('phy:oil-film', 'phy', '选择性必修', '用油膜法估测油酸分子的大小', '实验', 'thermal', [], '油酸酒精溶液、浅盘、痱子粉、滴管、量筒、坐标纸、玻璃板'),
    item('phy:gas-law', 'phy', '选择性必修', '探究等温情况下一定质量气体压强与体积的关系', '实验', 'thermal', [], '注射器、压力传感器/压力表、温度计、润滑油、橡胶套'),
    item('phy:photoelectric', 'phy', '选择性必修（拓展）', '光电效应与截止电压（课标内容实验/模型）', '演示/模型', 'modern', ['elec'], '光电管、单色光源、微电流计/电压表、遮光暗箱', false),
    item('phy:malus', 'phy', '选择性必修（拓展）', '光的偏振与马吕斯定律（课标内容实验/模型）', '演示/模型', 'optics', [], '偏振片×2、光源、光屏', false),
    item('phy:michelson', 'phy', '选择性必修（拓展）', '迈克尔逊干涉（课标内容/拓展模型）', '演示/模型', 'optics', [], '分束镜、反射镜、激光器、光屏', false),
    item('phy:lens', 'phy', '选择性必修（拓展）', '凸透镜成像规律（1/f=1/u+1/v，拓展模型）', '演示/模型', 'optics', [], '光具座、凸透镜、光源、光屏', false)
  ];

  /* ---------- 生物：40 项核心实验/实践（2017 版 2020 修订课标 + 2019 人教版 + 2023 基本目录） ---------- */
  var BIO = [
    /* 必修1 分子与细胞（12） */
    item('bio:biomolecules', 'bio', '必修1 分子与细胞', '检测生物组织中的糖类、脂肪和蛋白质', '实验/鉴定', 'prep', ['micro'], '试管、斐林试剂、双缩脲试剂、苏丹Ⅲ、花生子叶、显微镜'),
    item('bio:membrane-model', 'bio', '必修1 分子与细胞', '制作生物膜结构模型', '模型建构', 'prep', [], '磷脂双分子层/膜蛋白模型组件'),
    item('bio:chloroplast-flow', 'bio', '必修1 分子与细胞', '观察叶绿体和细胞质流动', '观察', 'micro', ['prep'], '黑藻/藓类叶片、载玻片、盖玻片、显微镜'),
    item('bio:high-power', 'bio', '必修1 分子与细胞', '使用高倍显微镜观察几种细胞并分析亚显微结构', '观察', 'micro', ['prep'], '显微镜、临时装片、电镜照片'),
    item('bio:cell-model', 'bio', '必修1 分子与细胞', '制作真核细胞的三维结构模型', '模型建构', 'prep', [], '细胞器模型材料、黏土/亚克力支架'),
    item('bio:membrane-permeability', 'bio', '必修1 分子与细胞', '通过模拟实验探究膜的透性', '模拟探究', 'prep', [], '透析袋/玻璃纸、烧杯、葡萄糖/淀粉、碘液、斐林试剂'),
    item('bio:plasmolysis', 'bio', '必修1 分子与细胞', '观察植物细胞的质壁分离与复原', '观察', 'micro', ['prep'], '紫色洋葱鳞片叶、蔗糖溶液、清水、载玻片、显微镜'),
    item('bio:enzyme', 'bio', '必修1 分子与细胞', '探究酶的特性及影响酶活性的因素', '探究', 'prep', [], '试管、H2O2/淀粉酶、淀粉/蔗糖、碘液、恒温水浴锅、温度计'),
    item('bio:pigment', 'bio', '必修1 分子与细胞', '叶绿体色素的提取和分离', '实验', 'prep', [], '研钵、无水乙醇、层析液、滤纸条、层析缸、漏斗'),
    item('bio:photosynthesis', 'bio', '必修1 分子与细胞', '探究环境因素对光合作用强度的影响', '探究', 'prep', [], '打孔器、注射器、NaHCO3 溶液、光源、烧杯、温度计'),
    item('bio:respiration', 'bio', '必修1 分子与细胞', '探究酵母菌细胞呼吸的方式', '探究', 'prep', ['culture'], '锥形瓶、酵母菌、葡萄糖、澄清石灰水、BTB、恒温水浴'),
    item('bio:mitosis', 'bio', '必修1 分子与细胞', '制作并观察根尖分生区组织细胞有丝分裂临时装片', '实验', 'prep', ['micro'], '洋葱根尖、解离液、龙胆紫/醋酸洋红、压片工具、显微镜'),
    /* 必修2 遗传与进化（7） */
    item('bio:dna-model', 'bio', '必修2 遗传与进化', '制作 DNA 双螺旋结构模型', '模型建构', 'prep', [], '碱基/脱氧核糖/磷酸模型组件'),
    item('bio:meiosis-observe', 'bio', '必修2 遗传与进化', '观察减数分裂过程中染色体的变化', '观察', 'micro', ['prep'], '蝗虫精母细胞装片、显微镜'),
    item('bio:meiosis-model', 'bio', '必修2 遗传与进化', '建立模型模拟减数分裂中染色体变化', '模型建构', 'prep', [], '染色体模型组件、分期操作卡'),
    item('bio:hybrid-sim', 'bio', '必修2 遗传与进化', '模拟植物或动物性状分离的杂交实验', '模拟', 'prep', [], '性状分离比模拟器、彩球/统计记录表'),
    item('bio:genetic-disease', 'bio', '必修2 遗传与进化', '调查一种常见的人类遗传病并探讨其预防措施', '调查/讨论', 'prep', [], '调查表、家系图谱、资料卡'),
    item('bio:natural-selection', 'bio', '必修2 遗传与进化', '用数学方法模拟自然选择对种群基因频率的影响', '数学模拟', 'prep', [], '计算工具、基因频率模拟表'),
    item('bio:antibiotic', 'bio', '必修2 遗传与进化', '探究抗生素对细菌的选择作用', '探究', 'culture', ['wash'], '培养皿、纸片扩散法抗生素片、涂布棒、恒温培养箱'),
    /* 选择性必修1 稳态与调节（5） */
    item('bio:blood', 'bio', '选择性必修1 稳态与调节', '观察血液分层现象，分析血液化验单', '观察/讨论', 'prep', ['micro'], '离心/静置试管、血液分层示意、血涂片、化验单'),
    item('bio:ph-buffer', 'bio', '选择性必修1 稳态与调节', '比较清水、缓冲液、体液对 pH 变化的调节作用', '探究', 'prep', [], '试管、缓冲液、盐酸/NaOH、pH 计或 pH 试纸'),
    item('bio:addiction', 'bio', '选择性必修1 稳态与调节', '讨论滥用兴奋剂的危害以及毒品成瘾的机制', '讨论/健康教育', 'prep', [], '资料卡、突触/奖赏通路模型'),
    item('bio:rooting', 'bio', '选择性必修1 稳态与调节', '探究植物生长调节剂对扦插枝条生根的作用', '探究', 'prep', [], '扦插枝条、生根粉/NAA 溶液、水培装置、刻度尺'),
    item('bio:ethylene', 'bio', '选择性必修1 稳态与调节', '探究乙烯利对水果的催熟作用', '探究', 'prep', [], '乙烯利、生果、密封袋、硬度/颜色观察记录'),
    /* 选择性必修2 生物与环境（8） */
    item('bio:quadrat', 'bio', '选择性必修2 生物与环境', '调查草地中某种生物的种群密度（样方法）', '调查', 'prep', [], '样方框、卷尺、计数表、记录板'),
    item('bio:yeast-growth', 'bio', '选择性必修2 生物与环境', '探究培养液中酵母菌种群数量的动态变化', '探究', 'micro', ['culture'], '血细胞计数板、显微镜、酵母菌培养液、滴管、盖玻片'),
    item('bio:soil-fauna', 'bio', '选择性必修2 生物与环境', '研究土壤中小动物类群的丰富度', '调查/观察', 'micro', ['prep'], '取样器、体视镜/显微镜、镊子、酒精灯、标本瓶'),
    item('bio:energy-flow', 'bio', '选择性必修2 生物与环境', '调查某个附近生态系统中的能量流动', '调查', 'prep', [], '调查表、食物链/能量数据、计算器'),
    item('bio:soil-microbe', 'bio', '选择性必修2 生物与环境', '探究土壤微生物的分解作用', '探究', 'culture', ['prep'], '土壤样品、落叶、纱布、培养容器、灭菌锅'),
    item('bio:ecosphere', 'bio', '选择性必修2 生物与环境', '设计并制作封闭的生态瓶，观察生态系统的稳定性', '设计/制作', 'prep', [], '玻璃瓶、水草、小鱼/螺、河泥、池水'),
    item('bio:environment-survey', 'bio', '选择性必修2 生物与环境', '调查当地环境存在的主要问题并提出保护建议', '调查', 'prep', [], '水质/pH/透明度检测工具、调查表'),
    item('bio:artificial-ecosystem', 'bio', '选择性必修2 生物与环境', '参观人工生态系统', '参观', 'prep', [], '参观记录表、影像资料'),
    /* 选择性必修3 生物技术与工程（8） */
    item('bio:yeast-isolation', 'bio', '选择性必修3 生物技术与工程', '酵母菌的分离与纯化', '实验', 'culture', ['wash'], '培养皿、马铃薯葡萄糖琼脂、接种环、恒温培养箱'),
    item('bio:urea-bacteria', 'bio', '选择性必修3 生物技术与工程', '土壤中分解尿素的细菌的分离与计数', '实验', 'culture', ['wash'], '尿素琼脂培养基、稀释涂布器、恒温培养箱、计数板'),
    item('bio:lactic-ferment', 'bio', '选择性必修3 生物技术与工程', '利用乳酸菌发酵制作酸奶或泡菜', '制作/实验', 'culture', ['prep'], '乳酸菌/泡菜坛、牛奶/蔬菜、密封水槽、温度计'),
    item('bio:fruit-wine', 'bio', '选择性必修3 生物技术与工程', '利用酵母菌、醋酸菌分别制作果酒和果醋', '制作/实验', 'culture', ['prep'], '发酵瓶（水封/排气）、葡萄/果醋基质、醋酸菌、温度计'),
    item('bio:tissue-culture', 'bio', '选择性必修3 生物技术与工程', '利用植物组织培养技术培育植物幼苗', '实验', 'culture', ['wash'], '超净台、MS 培养基、培养瓶、培养架、高压灭菌锅'),
    item('bio:monoclonal', 'bio', '选择性必修3 生物技术与工程', '交流讨论单克隆抗体在临床上的应用', '讨论', 'prep', [], '资料卡、单克隆抗体制备流程图'),
    item('bio:dna-extract', 'bio', '选择性必修3 生物技术与工程', 'DNA 的提取和鉴定', '实验', 'prep', ['wash'], '研钵/匀浆、NaCl、冷酒精、洗涤剂、二苯胺/电泳鉴定'),
    item('bio:pcr-electrophoresis', 'bio', '选择性必修3 生物技术与工程', 'DNA 片段扩增与鉴定实验（PCR 与电泳）', '实验', 'prep', ['culture'], 'PCR 仪/微量离心管、移液器、电泳槽、凝胶成像/紫外灯')
  ];

  var ALL = CHEM.concat(PHY, BIO);
  var SUBJECT_LABEL = { chem: '化学', bio: '生物', phy: '物理' };
  var CORE_COUNT = { chem: 18, bio: 40, phy: 21 };

  /* 通用设施：三科共享或按学科复用的真实设施类型（与 19 站工位 kind 对应） */
  var COMMON = [
    { id: 'ppe', name: '入口缓冲区', scope: ['chem', 'bio', 'phy'], note: '更衣镜 + 防护柜 + 护目镜/实验服/手套；三科同构复用' },
    { id: 'safety', name: '应急冲淋/洗眼与消防', scope: ['chem', 'bio', 'phy'], note: '三科同构；物理站侧重总闸/急停，化学/生物站侧重洗眼喷淋' },
    { id: 'bench', name: '通用湿法操作台', scope: ['chem', 'bio'], note: '化学岛式台与生物准备室共用玻璃仪器/加热/过滤/滴定/溶液配制模块' },
    { id: 'instrument', name: '定量分析与称量', scope: ['chem', 'bio', 'phy'], note: '天平、pH 计、容量瓶、滴定管；物理力学/电学量具同源' },
    { id: 'hood', name: '通风柜', scope: ['chem'], note: '化学挥发性/有毒操作；物理、生物不设普通通风柜' },
    { id: 'store', name: '试剂库与危废暂存', scope: ['chem', 'bio', 'phy'], note: '四色危化柜 + 分类废液桶；三科耗材/危废参照管理' },
    { id: 'micro', name: '显微镜室', scope: ['bio'], note: '显微镜、暗色防振台垫、血细胞计数板、玻片盒' },
    { id: 'prep', name: '生物准备室', scope: ['bio'], note: '制片/染色、水浴、研钵、层析、提取等生物湿法操作' },
    { id: 'culture', name: '无菌操作与培养区', scope: ['bio'], note: '生物安全柜 BSC、培养箱、发酵/培养器皿' },
    { id: 'wash', name: '洗消灭菌', scope: ['bio'], note: '高压蒸汽灭菌锅、水槽、锐器盒；玻璃器皿清洗参照' },
    { id: 'mech', name: '力学实验区', scope: ['phy'], note: '气垫导轨、光电门、打点计时器、单摆、弹簧等' },
    { id: 'elec', name: '电磁学实验区', scope: ['phy'], note: '直流电源、电表、电阻/变阻器、多用电表、线圈/变压器/传感器' },
    { id: 'optics', name: '光学平台', scope: ['phy'], note: '隔振面包板、激光/光具座、双缝/偏振/玻璃砖/透镜' },
    { id: 'thermal', name: '热学与分子物理实验区', scope: ['phy'], note: '量热器、加热器、气体注射器/压力表、油膜实验水盘' },
    { id: 'modern', name: '近代物理实验区', scope: ['phy'], note: '光电效应遮光暗箱、单色光源、微电流计' }
  ];

  function list(subject) { return subject ? ALL.filter(function (e) { return e.subject === subject; }) : ALL.slice(); }
  function required(subject) { return list(subject).filter(function (e) { return e.required; }); }
  function byStation(subject, kind) { return ALL.filter(function (e) { return e.subject === subject && (e.scene === kind || e.also.indexOf(kind) >= 0); }); }
  function primaryAt(subject, kind) { return ALL.filter(function (e) { return e.subject === subject && e.scene === kind; }); }
  function sceneLabel(subject, kind) {
    var n = { ppe: '入口缓冲区', safety: '应急冲淋站', store: '试剂库', wash: '洗消间', instrument: '定量分析室', bench: '岛式中央实验台', hood: '通风柜', prep: '生物准备室', micro: '显微镜室', culture: '无菌操作区', mech: '力学实验区', elec: '电磁学实验区', optics: '光学平台', thermal: '热学实验区', modern: '近代物理实验区' };
    if (kind === 'safety' && subject === 'phy') return '用电应急站';
    if (kind === 'prep') return '生物准备室';
    return n[kind] || kind;
  }
  function summary() {
    var out = { total: ALL.length, required: 0, bySubject: {}, common: COMMON.length };
    Object.keys(SUBJECT_LABEL).forEach(function (s) {
      var l = list(s), r = required(s);
      out.bySubject[s] = { label: SUBJECT_LABEL[s], total: l.length, required: r.length, coreExpected: CORE_COUNT[s], ok: r.length === CORE_COUNT[s] };
      out.required += r.length;
    });
    return out;
  }
  function validate() {
    var errs = [], kinds = { chem: ['ppe', 'bench', 'hood', 'instrument', 'store', 'safety'], bio: ['ppe', 'prep', 'micro', 'culture', 'wash', 'safety'], phy: ['ppe', 'mech', 'elec', 'optics', 'thermal', 'modern', 'safety'] };
    ALL.forEach(function (e) { if (!e.name || !e.module || !e.need) errs.push(e.id + ' 字段不全'); if (!kinds[e.subject] || kinds[e.subject].indexOf(e.scene) < 0) errs.push(e.id + ' 主工位无效 ' + e.scene); e.also.forEach(function (k) { if (kinds[e.subject].indexOf(k) < 0) errs.push(e.id + ' 共享工位无效 ' + k); }); });
    var ids = {}; ALL.forEach(function (e) { if (ids[e.id]) errs.push('重复 id ' + e.id); ids[e.id] = 1; });
    return errs;
  }

  return { version: '1.3.0', ALL: ALL, CHEM: CHEM, PHY: PHY, BIO: BIO, COMMON: COMMON, SUBJECT_LABEL: SUBJECT_LABEL, CORE_COUNT: CORE_COUNT, list: list, required: required, byStation: byStation, primaryAt: primaryAt, sceneLabel: sceneLabel, summary: summary, validate: validate };
});
