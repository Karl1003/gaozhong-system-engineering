/* shuli-lab-view.js · 数理深潜共享视图（函数动态台 + 运动与函数联动 + 数理互译）
   页面检测：数学演示 #view-math / 物理演示 #view-phy；自动注入子标签与面板；
   不改原学科控制器：点其它子标签时自己隐藏，激活时隐藏其它面板。 */
(function () {
  'use strict';
  var API = window.ShuliLab;
  var DRAW = window.ShuliLabDraw;
  if (!API) return;
  var STORE_KEY = 'wb-shuli-v1';
  var PI = Math.PI;
  var EPS = 1e-9;
  var root = null, page = '', tabBtn = null, subtabs = null;
  var raf = null, lastTs = 0;
  var reduced = false;
  try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var state = {
    active: false, focus: 'all', family: 'linear',
    params: {}, fnShown: {}, fnProgress: 1,
    pair: false, hoverX: null,
    motion: API.normalizeMotion(API.MOTION_DEFAULTS),
    mvT: 0, mvPlaying: false, mvSpeed: 1, mvUserPaused: false, mvDirty: true,
    bridgeMsg: ''
  };
  API.FAMILY_ORDER.forEach(function (id) {
    state.params[id] = API.defaultParams(id);
    state.fnShown[id] = API.defaultParams(id);
  });

  function $(sel) { return root ? root.querySelector(sel) : null; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function copy(o) { var r = {}, k; for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v, d) { return API.formatNumber(v, d); }

  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) {}
    if (!raw) return;
    try {
      var s = JSON.parse(raw);
      if (s && API.FAMILIES[s.family]) state.family = s.family;
      if (s && s.params) API.FAMILY_ORDER.forEach(function (id) {
        if (s.params[id]) state.params[id] = API.normalizeParams(id, s.params[id]);
      });
      if (s && s.motion) state.motion = API.normalizeMotion(s.motion);
      if (s && (s.focus === 'all' || s.focus === 'math' || s.focus === 'phys')) state.focus = s.focus;
      if (s) state.pair = !!s.pair;
      API.FAMILY_ORDER.forEach(function (id) { state.fnShown[id] = copy(state.params[id]); });
    } catch (e) {}
  }
  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        family: state.family, params: state.params, motion: state.motion,
        focus: state.focus, pair: state.pair, v: API.VERSION
      }));
    } catch (e) {}
  }


  function template() {
    var famBtns = API.FAMILY_ORDER.map(function (id) {
      var f = API.FAMILIES[id];
      return '<button type="button" class="sl-fam" data-sl-family="' + id + '" role="tab" aria-selected="false"><b>' + esc(f.name) + '</b><small>' + esc(f.stage.replace(/^.*?·\s*/, '')) + '</small></button>';
    }).join('');
    var cards = API.BRIDGE_CARDS.map(function (c, i) {
      return '<article class="sl-bridge-card" data-sl-card="' + i + '">' +
        '<div class="sl-bridge-kicker">' + esc(c.kicker) + '</div>' +
        '<h4>' + esc(c.title) + '</h4>' +
        '<p><span>数</span>' + esc(c.math) + '</p>' +
        '<p><span>理</span>' + esc(c.physics) + '</p>' +
        '<b class="sl-bridge-insight">' + esc(c.insight) + '</b></article>';
    }).join('');
    var presets = API.MOTION_PRESETS.map(function (p) {
      return '<button type="button" class="sl-chip-btn" data-sl-preset="' + p.id + '">' + esc(p.label) + '</button>';
    }).join('');
    var isMath = page === 'math';
    var links = isMath
      ? '<a class="sl-link" href="#family">函数家族与层级 ↗</a><a class="sl-link" href="物理演示.html#shuli">物理页 · 数理深潜 ↗</a><a class="sl-link" href="模型演示.html">最小单位与组装 · 模型页 ↗</a><a class="sl-link" href="全真实验室.html">全真实验室 ↗</a>'
      : '<a class="sl-link" href="数学演示.html#family">函数家族与层级 ↗</a><a class="sl-link" href="数学演示.html#shuli">数学页 · 数理深潜 ↗</a><a class="sl-link" href="模型演示.html">最小单位与组装 · 模型页 ↗</a><a class="sl-link" href="#graph">运动与电磁图像 ↗</a>';
    return (
      '<div class="sl-hero">' +
        '<div class="sl-hero-main">' +
          '<div class="sl-kicker"><span class="sl-pulse" aria-hidden="true"></span>数理深潜 · 函数 × 运动</div>' +
          '<h2>把 7 族函数与运动图像放进同一条时间轴</h2>' +
          '<p class="note">拖动参数看曲线连续变形，播放运动看 x–t / v–t 与函数类型同步切换；左边读性质，右边读斜率与面积。</p>' +
        '</div>' +
        '<div class="sl-hero-side">' +
          '<div class="sl-focus" role="group" aria-label="显示布局">' +
            '<button type="button" data-sl-focus="all" class="on" aria-pressed="true">双栏全景</button>' +
            '<button type="button" data-sl-focus="math" aria-pressed="false">函数台</button>' +
            '<button type="button" data-sl-focus="phys" aria-pressed="false">运动台</button>' +
          '</div>' +
          '<div class="sl-chips"><span>7 族函数</span><span>3 类运动预设</span><span>参数—图像—性质联动</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="sl-grid">' +
        '<article class="card sl-card sl-card-math" aria-label="函数动态台">' +
          '<header class="sl-card-head"><div><div class="sl-card-kicker">01 · 函数动态台</div><h3>参数 → 图像 → 性质</h3></div><span class="pill">实时求值</span></header>' +
          '<div class="sl-family-tabs" id="sl-family-tabs" role="tablist" aria-label="函数家族切换">' + famBtns + '</div>' +
          '<div class="sl-stage sl-stage-fn"><canvas id="sl-fn-canvas" tabindex="0" aria-label="函数图像动态画布；移动指针可读点坐标"></canvas>' +
            '<div class="sl-stage-tags" id="sl-fn-tags"></div></div>' +
          '<div class="sl-formula" id="sl-fn-formula" aria-live="polite"></div>' +
          '<div class="sl-formula-sub" id="sl-fn-standard"></div>' +
          '<p class="sl-warning" id="sl-fn-warning" hidden></p>' +
          '<div class="sl-controls" id="sl-fn-controls"></div>' +
          '<div class="sl-props" id="sl-fn-props"></div>' +
          '<div class="sl-actions">' +
            '<button type="button" class="sl-btn primary" id="sl-fn-anim">动态描绘 ↻</button>' +
            '<button type="button" class="sl-btn" id="sl-fn-reset">重置本族参数</button>' +
            '<label class="sl-check" id="sl-pair-wrap" hidden><input type="checkbox" id="sl-pair"> 反函数同屏（y = x 对称）</label>' +
          '</div>' +
        '</article>' +
        '<article class="card sl-card sl-card-phys" aria-label="运动与函数联动">' +
          '<header class="sl-card-head"><div><div class="sl-card-kicker">02 · 运动与函数</div><h3>x–t / v–t 同屏联动</h3></div><span class="pill">同一时间轴</span></header>' +
          '<div class="sl-stage sl-stage-mv"><canvas id="sl-mv-canvas" tabindex="0" aria-label="运动场景、位移时间图和速度时间图联动画布"></canvas></div>' +
          '<div class="sl-metrics" id="sl-mv-metrics">' +
            '<div class="sl-metric"><span>时间 t</span><b id="sl-m-t">0 s</b></div>' +
            '<div class="sl-metric"><span>位移 x</span><b id="sl-m-x">0 m</b></div>' +
            '<div class="sl-metric"><span>速度 v</span><b id="sl-m-v">0 m/s</b></div>' +
            '<div class="sl-metric"><span>运动 / 函数</span><b id="sl-m-kind">—</b></div>' +
          '</div>' +
          '<div class="sl-mv-bar">' +
            '<button type="button" class="sl-btn primary" id="sl-mv-play" aria-pressed="false">▶ 播放</button>' +
            '<button type="button" class="sl-btn" id="sl-mv-reset">↺ 回到 t = 0</button>' +
            '<div class="sl-speed" role="group" aria-label="播放速度"><button type="button" data-sl-speed="0.5">0.5×</button><button type="button" data-sl-speed="1" class="on">1×</button><button type="button" data-sl-speed="2">2×</button></div>' +
            '<label class="sl-time-label" for="sl-mv-time">时间轴 <output id="sl-mv-time-lbl">0.00 s</output></label>' +
            '<input type="range" id="sl-mv-time" min="0" max="4" step="0.02" value="0" aria-label="拖动时间轴">' +
          '</div>' +
          '<div class="sl-presets" aria-label="运动预设">' + presets + '</div>' +
          '<div class="sl-controls" id="sl-mv-controls"></div>' +
          '<div class="sl-formula sl-formula-dual"><div id="sl-mv-xformula"></div><div id="sl-mv-vformula"></div></div>' +
          '<div class="sl-props" id="sl-mv-props"></div>' +
        '</article>' +
      '</div>' +
      '<div class="sl-bridge">' +
        '<div class="sl-section-head"><div><div class="sl-card-kicker">03 · 数理互译</div><h3>同一件事，两种写法</h3></div><span class="note">函数看结构，运动看变化</span></div>' +
        '<div class="sl-bridge-grid">' + cards + '</div>' +
      '</div>' +
      '<div class="sl-overall card">' +
        '<div class="sl-overall-main">' +
          '<div class="sl-card-kicker">04 · 并入整体工程</div>' +
          '<div class="sl-overall-status" id="sl-bridge-state">数据互通桥加载中…</div>' +
          '<div class="sl-links">' + links + '</div>' +
        '</div>' +
        '<div class="sl-overall-actions">' +
          '<button type="button" class="sl-btn" id="sl-save-notebook">保存到实验记录本</button>' +
          '<button type="button" class="sl-btn" id="sl-save-full">记入全真实验室记录</button>' +
          '<p class="sl-msg" id="sl-msg" role="status" aria-live="polite"></p>' +
        '</div>' +
      '</div>'
    );
  }

  function mount() {
    if (document.getElementById('sl-root')) return;
    var viewMath = document.getElementById('view-math');
    var viewPhy = document.getElementById('view-phy');
    if (!viewMath && !viewPhy) return;
    page = viewMath ? 'math' : 'phy';
    var host = viewMath || viewPhy;
    subtabs = host.querySelector('.subtabs');
    if (!subtabs) return;
    loadState();
    root = document.createElement(viewMath ? 'section' : 'div');
    root.id = 'sl-root';
    root.className = (viewMath ? 'math-module ' : '') + 'sl-root';
    root.setAttribute('data-sl-page', page);
    root.setAttribute('data-sl-focus', state.focus);
    root.setAttribute('aria-label', '数理深潜：函数动态台与运动函数联动');
    root.innerHTML = template();
    if (viewMath) {
      host.appendChild(root);
      tabBtn = document.createElement('button');
      tabBtn.className = 'subtab';
      tabBtn.id = 'mathTabShuli';
      tabBtn.type = 'button';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-selected', 'false');
      tabBtn.title = '数理深潜：函数动态参数 × 运动图像联动';
      tabBtn.textContent = '数理深潜 · 函数×运动';
      subtabs.appendChild(tabBtn);
      tabBtn.addEventListener('click', function (e) { e.preventDefault(); activate(); });
      subtabs.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('button.subtab') : null;
        if (t && t !== tabBtn) tileTabInactive();
      });
      ['mathPrev', 'mathNext', 'mathTour'].forEach(function (id) {
        var b = document.getElementById(id);
        if (b) b.addEventListener('click', tileTabInactive);
      });
    } else {
      root.style.display = 'none';
      root.style.marginTop = '12px';
      host.appendChild(root);
      tabBtn = document.createElement('button');
      tabBtn.className = 'subtab';
      tabBtn.id = 'phyTabShuli';
      tabBtn.type = 'button';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-selected', 'false');
      tabBtn.setAttribute('data-phy', 'shuli');
      tabBtn.title = '数理深潜：函数动态参数 × 运动图像联动';
      tabBtn.textContent = '数理深潜 · 函数×运动';
      subtabs.appendChild(tabBtn);
      tabBtn.addEventListener('click', function (e) { e.preventDefault(); activate(); });
      subtabs.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('button.subtab') : null;
        if (t && t !== tabBtn) deactivate();
      });
    }
    bind();
    updateFamilyTabState();
    renderFamilyUI();
    renderMotionControls();
    updateMotionUI();
    syncFocusButtons();
    updateBridgeStatus();
    window.addEventListener('hashchange', onHash);
    window.addEventListener('resize', function () { if (state.active) { state.mvDirty = true; kick(); } });
    window.addEventListener('lab-base-change', function () { if (state.active) { state.mvDirty = true; kick(); } });
    if (window.ResizeObserver) {
      try { new ResizeObserver(function () { if (state.active) { state.mvDirty = true; kick(); } }).observe(root); } catch (e) {}
    }
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (state.active) { state.mvDirty = true; kick(); } }); } catch (e) {}
    if ((location.hash || '').replace(/^#/, '') === 'shuli') setTimeout(activate, 20);
  }

  /* ---------- 标签切换 ---------- */
  function tileTabInactive() {
    if (state.active) deactivate();
    else if (tabBtn) { tabBtn.classList.remove('on'); tabBtn.setAttribute('aria-selected', 'false'); }
  }
  function hidePhysicsPanels() {
    var host = document.getElementById('view-phy');
    if (!host) return;
    var panels = host.querySelectorAll(':scope > div[id^="phy-"], :scope > section[id^="phy-"]');
    Array.prototype.forEach.call(panels, function (el) { if (el !== root) el.style.display = 'none'; });
    var u = document.getElementById('phy-units');
    if (u) u.style.display = 'none';
  }
  function activate() {
    if (!root) return;
    state.active = true;
    root.setAttribute('data-sl-active', 'true');
    if (page === 'math') {
      if (window.MathFunctionFamily && window.MathFunctionFamily.view && window.MathFunctionFamily.view.deactivate) {        try { window.MathFunctionFamily.view.deactivate(); } catch (e) {}
      }
      if (window.MathLab && window.MathLab.tour && window.MathLab.tour.stop) {
        try { window.MathLab.tour.stop(); } catch (e) {}
      }
      var mods = document.querySelectorAll('#view-math .math-module');
      Array.prototype.forEach.call(mods, function (m) { m.classList.toggle('on', m === root); });
      var tabs = subtabs.querySelectorAll('button.subtab');
      Array.prototype.forEach.call(tabs, function (t) {
        t.classList.toggle('on', t === tabBtn);
        t.setAttribute('aria-selected', t === tabBtn ? 'true' : 'false');
      });
      var pos = document.getElementById('mathPos'); if (pos) pos.textContent = '数理深潜 · 函数×运动';
      var pf = document.getElementById('mathProgFill'); if (pf) pf.style.width = '100%';
      try { history.replaceState(null, '', location.pathname + location.search + '#shuli'); } catch (e) {}
    } else {
      hidePhysicsPanels();
      root.style.display = '';
      var allTabs = subtabs.querySelectorAll('button.subtab');
      Array.prototype.forEach.call(allTabs, function (t) {
        t.classList.toggle('on', t === tabBtn);
        t.setAttribute('aria-selected', t === tabBtn ? 'true' : 'false');
      });
      try { history.replaceState(null, '', location.pathname + location.search + '#shuli'); } catch (e) {}
    }
    syncFocusButtons();
    updateBridgeStatus();
    if (!state.mvUserPaused) { state.mvPlaying = !reduced; updatePlayButton(); }
    state.mvDirty = true;
    state.hoverX = null;
    requestAnimationFrame(function () {
      if (!state.active) return;
      drawFn(); drawMv(); kick();
    });
  }
  function deactivate() {
    state.active = false;
    if (root) root.setAttribute('data-sl-active', 'false');
    state.mvPlaying = false;
    updatePlayButton();
    if (tabBtn) { tabBtn.classList.remove('on'); tabBtn.setAttribute('aria-selected', 'false'); }
    if (root) {
      if (page === 'math') root.classList.remove('on');
      else root.style.display = 'none';
    }
    if (raf != null) { cancelAnimationFrame(raf); raf = null; }
    lastTs = 0;
  }
  function onHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h === 'shuli') { activate(); return; }
    if (!state.active) return;
    if (page === 'math') {
      if (h === 'family' || (window.MathLab && window.MathLab.keys && window.MathLab.keys.indexOf(h) >= 0)) deactivate();
    } else {
      deactivate();
    }
  }

  /* ---------- 函数动态台 ---------- */
  function updateFamilyTabState() {
    var tabs = root.querySelectorAll('[data-sl-family]');
    Array.prototype.forEach.call(tabs, function (b) {
      var on = b.getAttribute('data-sl-family') === state.family;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function renderFamilyUI() {
    updateFamilyTabState();
    var info = API.familyInfo(state.family, state.params[state.family]);
    if (!info) return;
    var tags = $('#sl-fn-tags');
    if (tags) {
      tags.innerHTML = '<span class="sl-tag sl-tag-strong">' + esc(info.name) + '</span><span class="sl-tag">' + esc(info.stage) + '</span><span class="sl-tag">' + esc(info.form) + '</span>' +
        (state.pair && info.pairWith ? '<span class="sl-tag sl-tag-pair">+ ' + esc(API.FAMILIES[info.pairWith].name) + '</span>' : '');
    }
    var formula = $('#sl-fn-formula'); if (formula) formula.textContent = info.formula;
    var std = $('#sl-fn-standard');
    if (std) {
      std.textContent = info.standard ? '一般式：' + info.standard : '';
      std.hidden = !info.standard;
    }
    var warn = $('#sl-fn-warning');
    if (warn) { warn.textContent = info.warning || ''; warn.hidden = !info.warning; }
    var ctrl = $('#sl-fn-controls');
    if (ctrl) {
      var html = info.defs.map(function (d) {
        var v = state.params[state.family][d.key];
        var width = d.max - d.min;
        var pct = width > 0 ? ((v - d.min) / width * 100) : 0;
        return '<div class="sl-control">' +
          '<label for="sl-fn-' + d.key + '"><span>' + esc(d.label) + '</span><output id="sl-fn-out-' + d.key + '">' + esc(num(v, 2)) + '</output></label>' +
          '<input type="range" id="sl-fn-' + d.key + '" data-sl-fn-param="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="' + esc(d.label) + '" style="--sl-pct:' + pct.toFixed(1) + '%">' +
          '</div>';
      }).join('');
      ctrl.innerHTML = html;
    }
    var props = $('#sl-fn-props');
    if (props) {
      props.innerHTML = info.properties.map(function (p) {
        return '<div class="sl-prop"><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></div>';
      }).join('');
    }
    var pairWrap = $('#sl-pair-wrap'), pairBox = $('#sl-pair');
    if (pairWrap && pairBox) {
      var canPair = !!info.pairWith;
      pairWrap.hidden = !canPair;
      if (!canPair) state.pair = false;
      pairBox.checked = !!state.pair;
    }
  }
  function updateFnOutputs() {
    var info = API.familyInfo(state.family, state.params[state.family]);
    if (!info) return;
    info.defs.forEach(function (d) {
      var out = document.getElementById('sl-fn-out-' + d.key);
      var inp = document.getElementById('sl-fn-' + d.key);
      var v = state.params[state.family][d.key];
      if (out) out.textContent = num(v, 2);
      if (inp) {
        var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
        inp.style.setProperty('--sl-pct', pct.toFixed(1) + '%');
      }
    });
    var formula = $('#sl-fn-formula'); if (formula) formula.textContent = info.formula;
    var std = $('#sl-fn-standard');
    if (std) { std.textContent = info.standard ? '一般式：' + info.standard : ''; std.hidden = !info.standard; }
    var warn = $('#sl-fn-warning'); if (warn) { warn.textContent = info.warning || ''; warn.hidden = !info.warning; }
    var props = $('#sl-fn-props');
    if (props) props.innerHTML = info.properties.map(function (p) {
      return '<div class="sl-prop"><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></div>';
    }).join('');
    var tags = $('#sl-fn-tags');
    if (tags) tags.innerHTML = '<span class="sl-tag sl-tag-strong">' + esc(info.name) + '</span><span class="sl-tag">' + esc(info.stage) + '</span><span class="sl-tag">' + esc(info.form) + '</span>' +
      (state.pair && info.pairWith ? '<span class="sl-tag sl-tag-pair">+ ' + esc(API.FAMILIES[info.pairWith].name) + '</span>' : '');
  }
  function selectFamily(id) {
    if (!API.FAMILIES[id]) return;
    state.family = id;
    if (!state.params[id]) state.params[id] = API.defaultParams(id);
    state.fnShown[id] = copy(state.params[id]);
    state.fnProgress = 0;
    state.hoverX = null;
    if (!API.FAMILIES[id].pairWith) state.pair = false;
    renderFamilyUI();
    saveState();
    kick();
  }
  function resetFamily() {
    state.params[state.family] = API.defaultParams(state.family);
    state.fnShown[state.family] = copy(state.params[state.family]);
    state.fnProgress = 0;
    state.hoverX = null;
    renderFamilyUI();
    saveState();
    kick();
  }


  function drawFn() {
    if (!state.active || !DRAW) return;
    var cv = document.getElementById('sl-fn-canvas');
    if (!cv) return;
    var info = API.FAMILIES[state.family];
    DRAW.drawFn(cv, {
      root: root, family: state.family, p: state.fnShown[state.family] || state.params[state.family],
      targetP: state.params[state.family], pair: state.pair, pairWith: info.pairWith,
      progress: state.fnProgress, hoverX: state.hoverX
    });
  }
  function drawMv() {
    if (!state.active || !DRAW) return;
    var cv = document.getElementById('sl-mv-canvas');
    if (!cv) return;
    DRAW.drawMv(cv, { root: root, motion: state.motion, t: state.mvT, summary: state._sm });
  }

  /* ---------- 运动与函数 ---------- */
  function renderMotionControls() {
    var ctrl = $('#sl-mv-controls');
    if (!ctrl) return;
    ctrl.innerHTML = API.MOTION_DEFS.map(function (d) {
      var v = state.motion[d.key];
      var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
      return '<div class="sl-control">' +
        '<label for="sl-mv-' + d.key + '"><span>' + esc(d.label) + '</span><output id="sl-mv-out-' + d.key + '">' + esc(num(v, 2)) + '</output></label>' +
        '<input type="range" id="sl-mv-' + d.key + '" data-sl-mv-param="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="' + esc(d.label) + '" style="--sl-pct:' + pct.toFixed(1) + '%">' +
        '</div>';
    }).join('');
  }
  function updateMotionOutputs() {
    API.MOTION_DEFS.forEach(function (d) {
      var v = state.motion[d.key];
      var out = document.getElementById('sl-mv-out-' + d.key);
      var inp = document.getElementById('sl-mv-' + d.key);
      if (out) out.textContent = num(v, 2);
      if (inp) {
        inp.value = v;
        var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
        inp.style.setProperty('--sl-pct', pct.toFixed(1) + '%');
      }
    });
    var presets = root.querySelectorAll('[data-sl-preset]');
    Array.prototype.forEach.call(presets, function (b) {
      var id = b.getAttribute('data-sl-preset');
      var def = null;
      API.MOTION_PRESETS.forEach(function (x) { if (x.id === id) def = x; });
      var on = false;
      if (def) on = Math.abs(def.params.v0 - state.motion.v0) < EPS && Math.abs(def.params.a - state.motion.a) < EPS && Math.abs(def.params.tMax - state.motion.tMax) < EPS;
      b.classList.toggle('on', on);
    });
  }
  function updatePlayButton() {
    var b = $('#sl-mv-play');
    if (!b) return;
    b.textContent = state.mvPlaying ? '❚❚ 暂停' : '▶ 播放';
    b.setAttribute('aria-pressed', state.mvPlaying ? 'true' : 'false');
  }
  function updateMotionLive() {
    if (!root) return;
    var sm = state._sm || API.motionSummary(state.motion);
    var tMax = state.motion.tMax;
    state.mvT = clamp(state.mvT, 0, tMax);
    var cur = API.motion(state.motion, state.mvT);
    var tSlider = $('#sl-mv-time');
    if (tSlider) { tSlider.max = String(tMax); tSlider.step = '0.02'; tSlider.value = String(state.mvT); }
    var lbl = $('#sl-mv-time-lbl'); if (lbl) lbl.textContent = num(state.mvT, 2) + ' s';
    var mt = $('#sl-m-t'), mx = $('#sl-m-x'), mv = $('#sl-m-v'), mk = $('#sl-m-kind');
    if (mt) mt.textContent = num(state.mvT, 2) + ' s';
    if (mx) mx.textContent = num(cur.x, 2) + ' m';
    if (mv) mv.textContent = num(cur.v, 2) + ' m/s';
    if (mk) mk.textContent = sm.label + ' · ' + sm.xtType + ' · 1 条时间轴';
  }
  function updateMotionUI() {
    if (!root) return;
    var sm = API.motionSummary(state.motion);
    state._sm = sm;
    var tMax = state.motion.tMax;
    state.mvT = clamp(state.mvT, 0, tMax);
    updateMotionLive();
    var xf = $('#sl-mv-xformula'), vf = $('#sl-mv-vformula');
    if (xf) xf.textContent = sm.xFormula + '　（' + sm.xtType + '）';
    if (vf) vf.textContent = sm.vFormula + '　（' + sm.vtType + '）';
    var props = $('#sl-mv-props');
    if (props) {
      var rows = [
        ['函数类型联动', 'x–t 是' + sm.xtType + '，v–t 是' + sm.vtType + '；' + sm.label],
        ['面积 ↔ 位移', sm.areaIdentity],
        ['斜率 ↔ 速度 / 加速度', sm.slopeIdentity],
        ['系数对照', sm.kind === 'uniform' ? 'x = vt + x₀ 对照 y = kx + b：k ↔ v，b ↔ x₀；t ≥ 0 只取右半支' : 'x = ½at² + v₀t + x₀ 对照 y = Ax² + Bx + C：A ↔ ½a，B ↔ v₀，C ↔ x₀；t ≥ 0 只取抛物线右半支'],
        ['折返点', sm.turnTime != null ? 't = ' + num(sm.turnTime, 2) + ' s 时 v = 0，x = ' + num(sm.turnX, 2) + ' m（顶点）' : '在 0 ≤ t ≤ ' + num(tMax, 2) + ' s 内没有折返点']
      ];
      props.innerHTML = rows.map(function (r) {
        return '<div class="sl-prop"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
      }).join('');
    }
    updateMotionOutputs();
    updatePlayButton();
  }

  /* ---------- 动画循环 ---------- */
  function kick() {
    if (!state.active) return;
    if (raf == null) { lastTs = 0; raf = requestAnimationFrame(frame); }
  }
  function frame(ts) {
    raf = null;
    if (!state.active) { lastTs = 0; return; }
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    var keep = false;
    // 函数：描绘进度 + 参数平滑逼近
    if (state.fnProgress < 1) {
      state.fnProgress = Math.min(1, state.fnProgress + dt / 0.55);
      drawFn(); keep = true;
    }
    var disp = state.fnShown[state.family];
    var tgt = state.params[state.family];
    if (disp && tgt) {
      var moving = false;
      for (var k in tgt) {
        if (!Object.prototype.hasOwnProperty.call(tgt, k)) continue;
        var diff = tgt[k] - disp[k];
        if (Math.abs(diff) > 0.002) {
          disp[k] += diff * Math.min(1, dt * 16);
          if (Math.abs(tgt[k] - disp[k]) < 0.002) disp[k] = tgt[k];
          moving = true;
        } else if (disp[k] !== tgt[k]) { disp[k] = tgt[k]; moving = true; }
      }
      if (moving) { drawFn(); keep = true; }
    }
    // 运动播放
    if (state.mvPlaying) {
      state.mvT += dt * state.mvSpeed;
      if (state.mvT >= state.motion.tMax) state.mvT = 0;
      updateMotionLive();
      drawMv();
      keep = true;
    } else if (state.mvDirty) {
      state.mvDirty = false;
      drawMv();
    }
    if (keep && state.active) raf = requestAnimationFrame(frame);
    else lastTs = 0;
  }

  /* ---------- 交互绑定 ---------- */
  function bind() {
    root.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('button') : null;
      if (!t || !root.contains(t)) return;
      if (t.hasAttribute('data-sl-family')) { selectFamily(t.getAttribute('data-sl-family')); return; }
      if (t.hasAttribute('data-sl-focus')) { setFocus(t.getAttribute('data-sl-focus')); return; }
      if (t.hasAttribute('data-sl-preset')) { applyPreset(t.getAttribute('data-sl-preset')); return; }
      if (t.hasAttribute('data-sl-speed')) { setSpeed(Number(t.getAttribute('data-sl-speed'))); return; }
    });
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.matches) return;
      if (el.matches('[data-sl-fn-param]')) {
        var key = el.getAttribute('data-sl-fn-param');
        state.params[state.family][key] = Number(el.value);
        state.hoverX = null;
        updateFnOutputs();
        saveState();
        kick();
        return;
      }
      if (el.matches('[data-sl-mv-param]')) {
        var mk = el.getAttribute('data-sl-mv-param');
        state.motion[mk] = Number(el.value);
        if (mk === 'tMax' && state.mvT > state.motion.tMax) state.mvT = state.motion.tMax;
        state.mvUserPaused = false;
        updateMotionUI();
        state.mvDirty = true;
        saveState();
        kick();
        return;
      }
      if (el.id === 'sl-mv-time') {
        state.mvT = clamp(Number(el.value), 0, state.motion.tMax);
        state.mvPlaying = false;
        state.mvUserPaused = true;
        updateMotionLive();
        updatePlayButton();
        state.mvDirty = true;
        kick();
        return;
      }
    });
    var fnCanvas = $('#sl-fn-canvas');
    if (fnCanvas) {
      fnCanvas.addEventListener('pointermove', function (e) {
        var rect = fnCanvas.getBoundingClientRect();
        var g = DRAW ? DRAW.fnGeom(rect.width, rect.height) : null;
        if (!g) return;
        var px = e.clientX - rect.left, py = e.clientY - rect.top;
        if (px < g.padL || px > g.padL + g.pw || py < g.padT || py > g.padT + g.ph) { state.hoverX = null; }
        else state.hoverX = clamp((px - g.cx) / g.scale, -6, 6);
        if (state.active) drawFn();
      });
      fnCanvas.addEventListener('pointerleave', function () {
        state.hoverX = null;
        if (state.active) drawFn();
      });
    }
    var pair = $('#sl-pair');
    if (pair) pair.addEventListener('change', function () {
      state.pair = !!pair.checked;
      var info = API.familyInfo(state.family, state.params[state.family]);
      if (state.pair && (!info || !info.pairWith)) state.pair = false;
      pair.checked = state.pair;
      renderFamilyUI();
      saveState();
      kick();
    });
    var anim = $('#sl-fn-anim');
    if (anim) anim.addEventListener('click', function () {
      state.fnProgress = 0;
      state.hoverX = null;
      saveState();
      kick();
    });
    var resetFn = $('#sl-fn-reset');
    if (resetFn) resetFn.addEventListener('click', resetFamily);

    var play = $('#sl-mv-play');
    if (play) play.addEventListener('click', function () {
      state.mvPlaying = !state.mvPlaying;
      state.mvUserPaused = !state.mvPlaying;
      if (state.mvPlaying && state.mvT >= state.motion.tMax - EPS) state.mvT = 0;
      updatePlayButton();
      kick();
    });
    var resetMv = $('#sl-mv-reset');
    if (resetMv) resetMv.addEventListener('click', function () {
      state.mvT = 0;
      state.mvPlaying = !reduced;
      state.mvUserPaused = false;
      updateMotionUI();
      state.mvDirty = true;
      kick();
    });
    var saveNb = $('#sl-save-notebook');
    if (saveNb) saveNb.addEventListener('click', saveNotebook);
    var saveFull = $('#sl-save-full');
    if (saveFull) saveFull.addEventListener('click', saveFullRecord);
  }
  function setFocus(f) {
    if (f !== 'all' && f !== 'math' && f !== 'phys') return;
    state.focus = f;
    root.setAttribute('data-sl-focus', f);
    syncFocusButtons();
    saveState();
    requestAnimationFrame(function () {
      if (!state.active) return;
      state.mvDirty = true;
      kick();
    });
  }
  function syncFocusButtons() {
    if (!root) return;
    var btns = root.querySelectorAll('[data-sl-focus]');
    Array.prototype.forEach.call(btns, function (b) {
      var on = b.getAttribute('data-sl-focus') === state.focus;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function applyPreset(id) {
    var def = null;
    API.MOTION_PRESETS.forEach(function (p) { if (p.id === id) def = p; });
    if (!def) return;
    state.motion = API.normalizeMotion(def.params);
    state.mvT = 0;
    state.mvPlaying = !reduced;
    state.mvUserPaused = false;
    updateMotionUI();
    state.mvDirty = true;
    saveState();
    kick();
  }
  function setSpeed(s) {
    if (!(s > 0)) return;
    state.mvSpeed = s;
    var btns = root.querySelectorAll('[data-sl-speed]');
    Array.prototype.forEach.call(btns, function (b) {
      var on = Number(b.getAttribute('data-sl-speed')) === s;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    saveState();
  }

  /* ---------- 并入整体：记录本 / 全真记录 / 状态条 ---------- */
  function setMsg(text) {
    state.bridgeMsg = text || '';
    var el = $('#sl-msg'); if (el) el.textContent = state.bridgeMsg;
  }
  function updateBridgeStatus() {
    var el = $('#sl-bridge-state');
    if (!el) return;
    var text = '';
    try {
      if (window.LabDataBridge && window.LabDataBridge.snapshot) {
        var sn = window.LabDataBridge.snapshot();
        text = '数据互通桥 v' + (window.LabDataBridge.VERSION || '') + '：切片完成 ' + sn.done + '/' + sn.total + ' · 观测 ' + sn.observations + ' 条 · 全真 3D 记录 ' + sn.records3D + ' 条';
        if (sn.latestRecord3D) {
          var lr = sn.latestRecord3D;
          text += ' · 最近：' + (lr.experiment || '未命名') + (lr.summary ? '（' + String(lr.summary).slice(0, 42) + '）' : '');
        }
      } else {
        text = '数据互通桥未加载（LabDataBridge）：保存与全真状态暂不可用。';
      }
    } catch (e) { text = '数据互通桥读取失败：' + (e && e.message ? e.message : e); }
    var unitsTxt = '';
    try {
      if (window.LabUnits && window.LabUnits.subject) {
        var u = window.LabUnits.subject('math');
        if (u) unitsTxt = ' · 数学最小单位 ' + (u.units ? u.units.length : 0) + ' 个';
      }
    } catch (e) {}
    el.textContent = text + unitsTxt;
  }
  function buildSummary() {
    var info = API.familyInfo(state.family, state.params[state.family]);
    var sm = API.motionSummary(state.motion);
    return {
      info: info, sm: sm,
      text: '数理深潜：' + info.name + ' ' + info.formula + '（' + info.stage + '）；运动 ' + sm.xFormula + ' / ' + sm.vFormula + '（' + sm.label + '，' + sm.xtType + '）'
    };
  }
  function saveNotebook() {
    var b = buildSummary();
    if (window.LabNotebook && typeof window.LabNotebook.add === 'function') {
      window.LabNotebook.add({
        lab: '数理深潜',
        experiment: '数理深潜 · ' + (page === 'math' ? b.info.name : '运动与函数'),
        summary: b.text
      });
      setMsg('已保存到实验记录本：' + b.info.name + ' + ' + b.sm.label);
    } else {
      setMsg('实验记录本未加载（LabNotebook），暂时不能保存。');
    }
  }
  function saveFullRecord() {
    if (!window.LabDataBridge || typeof window.LabDataBridge.record3D !== 'function') {
      setMsg('全真互通桥未加载（LabDataBridge），暂时不能写入全真记录。');
      return;
    }
    var b = buildSummary();
    var subject = page === 'math' ? 'SX' : 'WL';
    window.LabDataBridge.record3D({
      source: 'shuli-lab', subject: subject, stationId: page === 'math' ? '' : 'mech',
      experiment: '数理深潜 · ' + b.info.name + ' × ' + b.sm.label,
      summary: b.text
    });
    var n = window.LabDataBridge.records3D ? window.LabDataBridge.records3D().length : 0;
    setMsg('已写入全真实验室记录（累计 3D 记录 ' + n + ' 条）：' + b.info.name + ' × ' + b.sm.label);
    updateBridgeStatus();
  }

  /* ---------- 启动 ---------- */
  function init() {
    mount();
  }
  API.view = API.view || {};
  window.ShuliLabView = {
    VERSION: API.VERSION,
    mount: mount,
    activate: activate,
    deactivate: deactivate,
    setFocus: setFocus,
    selectFamily: selectFamily,
    applyPreset: applyPreset,
    state: function () {
      return { active: state.active, page: page, focus: state.focus, family: state.family, params: copy(state.params[state.family]),
        motion: copy(state.motion), t: state.mvT, playing: state.mvPlaying, pair: state.pair };
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();
