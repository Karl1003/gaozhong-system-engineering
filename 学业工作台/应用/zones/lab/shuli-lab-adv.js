/* shuli-lab-adv.js · 数理进阶共享视图（函数变换工坊 + 追及相遇实验室）
   独立文件，复用 ShuliLab v1.1 模型与 ShuliLabAdvDraw；并入数学/物理演示页、记录本与全真记录。 */
(function () {
  'use strict';
  var API = window.ShuliLab;
  var DRAW = window.ShuliLabAdvDraw;
  if (!API || !DRAW) return;
  var STORE_KEY = 'wb-shuli-adv-v1';
  var EPS = 1e-9;
  var root = null, page = '', tabBtn = null, subtabs = null;
  var raf = null, lastTs = 0;
  var reduced = false;
  try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var state = {
    active: false, family: 'quadratic',
    transform: API.normalizeTransform(API.TRANSFORM_DEFAULTS),
    pursuit: API.normalizePursuit(API.PURSUIT_DEFAULTS),
    t: 0, playing: false, hoverX: null, bridgeMsg: '', _ps: null, dirty: true
  };

  function $(sel) { return root ? root.querySelector(sel) : null; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function copy(o) { var r = {}, k; for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v, d) { return API.formatNumber(v, d); }
  function baseShort(id) {
    var b = API.TRANSFORM_BASES[id];
    return b ? b.formula.replace('f(x) = ', '').replace(/（.*?）/, '') : '';
  }

  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) {}
    if (!raw) return;
    try {
      var s = JSON.parse(raw);
      if (s && API.FAMILIES[s.family]) state.family = s.family;
      if (s && s.transform) state.transform = API.normalizeTransform(s.transform);
      if (s && s.pursuit) {
        state.pursuit = API.normalizePursuit(s.pursuit);
        state.t = clamp(Number(s.t) || 0, 0, state.pursuit.tMax);
      }
    } catch (e) {}
  }
  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        family: state.family, transform: state.transform, pursuit: state.pursuit, t: state.t, v: API.VERSION
      }));
    } catch (e) {}
  }

  function familyBtnsHTML() {
    return API.FAMILY_ORDER.map(function (id) {
      return '<button type="button" class="sl-fam" data-sla-family="' + id + '" role="tab" aria-selected="false"><b>' + esc(API.FAMILIES[id].name) + '</b><small>' + esc(baseShort(id)) + '</small></button>';
    }).join('');
  }
  function fnControlsHTML() {
    return API.TRANSFORM_DEFS.map(function (d) {
      var v = state.transform[d.key];
      var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
      return '<div class="sl-control">' +
        '<label for="sla-tr-' + d.key + '"><span>' + esc(d.label) + '</span><output id="sla-tr-out-' + d.key + '">' + esc(num(v, 2)) + '</output></label>' +
        '<input type="range" id="sla-tr-' + d.key + '" data-sla-tr-param="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="' + esc(d.label) + '" style="--sl-pct:' + pct.toFixed(1) + '%">' +
        '</div>';
    }).join('');
  }
  function pursuitControlsHTML() {
    return API.PURSUIT_DEFS.map(function (d) {
      var v = state.pursuit[d.key];
      var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
      return '<div class="sl-control">' +
        '<label for="sla-mv-' + d.key + '"><span>' + esc(d.label) + '</span><output id="sla-mv-out-' + d.key + '">' + esc(num(v, 2)) + '</output></label>' +
        '<input type="range" id="sla-mv-' + d.key + '" data-sla-mv-param="' + d.key + '" min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + v + '" aria-label="' + esc(d.label) + '" style="--sl-pct:' + pct.toFixed(1) + '%">' +
        '</div>';
    }).join('');
  }
  function presetsHTML() {
    return API.PURSUIT_PRESETS.map(function (p) {
      return '<button type="button" class="sl-chip-btn" data-sla-preset="' + p.id + '">' + esc(p.label) + '</button>';
    }).join('');
  }
  function bridgeCardsHTML() {
    var rows = [
      { kicker: '01 · 变换 ↔ 解析式', title: 'A·f(B(x−h))+k 是所有函数变换的母模板', math: '一次函数 y = kx + b、二次函数顶点式 y = a(x−h)² + k 都能写成 A·f(B(x−h))+k；参数 A、B、h、k 一改，解析式与图像同步改变。', phys: '追及里 Δx(t) = ½(aB − aA)t² + (vB₀ − vA₀)t + xB₀ 也是二次函数，零点就是相遇时刻，顶点就是最小间距。', insight: '数学里的伸缩平移，物理里就是相对运动参数。' },
      { kicker: '02 · 零点 ↔ 相交', title: '看零点，就是看两个图像什么时候相等', math: 'f(x) = m 的根 ↔ 函数图像与水平线 y = m 的交点横坐标；变换后零点会随 h、B 移动。', phys: 'Δx(t) = 0 ↔ x–t 图上 A、B 两条曲线相交 ↔ 两物体在同一时刻位于同一位置。', insight: '方程、图像、物理相遇是同一件事的三种写法。' },
      { kicker: '03 · 形状 ↔ 变化率', title: '开口、斜率与正负号，都在描述“变化快慢”', math: 'A < 0 开口向下/翻折；B > 0 与 B < 0 改变方向；|B| > 1 横向压缩，图像更“陡”。', phys: 'Δx–t 的斜率 = vB − vA；Δx > 0 时 B 在前，Δx < 0 时 A 反超；二次项系数决定 Δx 开口方向。', insight: '参数的几何意义，就是运动的变化率。' }
    ];
    return rows.map(function (c) {
      return '<article class="sl-bridge-card"><div class="sl-bridge-kicker">' + esc(c.kicker) + '</div><h4>' + esc(c.title) + '</h4>' +
        '<p><span>数</span>' + esc(c.math) + '</p><p><span>理</span>' + esc(c.phys) + '</p>' +
        '<b class="sl-bridge-insight">' + esc(c.insight) + '</b></article>';
    }).join('');
  }
  function template() {
    var isMath = page === 'math';
    var links = isMath
      ? '<a class="sl-link" href="#shuli">本页 · 数理深潜 ↗</a><a class="sl-link" href="#family">函数家族与层级 ↗</a><a class="sl-link" href="物理演示.html#shuli-adv">物理页 · 数理进阶 ↗</a><a class="sl-link" href="模型演示.html">模型页 ↗</a><a class="sl-link" href="全真实验室.html">全真实验室 ↗</a>'
      : '<a class="sl-link" href="数学演示.html#shuli-adv">数学页 · 数理进阶 ↗</a><a class="sl-link" href="#shuli">本页 · 数理深潜 ↗</a><a class="sl-link" href="#graph">运动与电磁图像 ↗</a><a class="sl-link" href="模型演示.html">模型页 ↗</a><a class="sl-link" href="全真实验室.html">全真实验室 ↗</a>';
    return (
      '<div class="sl-hero">' +
        '<div class="sl-hero-main">' +
          '<div class="sl-kicker"><span class="sl-pulse" aria-hidden="true"></span>数理进阶 · 变换 × 追及</div>' +
          '<h2>把函数变换与追及相遇，变成能算、能看、能验证的模型</h2>' +
          '<p class="note">左边用 A、B、h、k 对 7 族母函数做伸缩、翻折与平移；右边让 A、B 两物体同时出发，用 x–t 交点与 Δx–t 零点找相遇时刻。</p>' +
        '</div>' +
        '<div class="sl-hero-side">' +
          '<div class="sl-chips"><span>7 族母函数</span><span>A·f(B(x−h))+k</span><span>追及相遇零点</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="sl-grid">' +
        '<article class="card sl-card sl-card-math" aria-label="函数变换工坊">' +
          '<header class="sl-card-head"><div><div class="sl-card-kicker">01 · 函数变换工坊</div><h3>y = A·f(B(x−h)) + k</h3></div><span class="pill">7 族母函数</span></header>' +
          '<div class="sl-family-tabs" id="sla-family-tabs" role="tablist" aria-label="母函数切换">' + familyBtnsHTML() + '</div>' +
          '<div class="sl-stage sl-stage-fn"><canvas id="sla-fn-canvas" tabindex="0" aria-label="函数变换图像画布；移动指针可读点坐标"></canvas><div class="sl-stage-tags" id="sla-fn-tags"></div></div>' +
          '<div class="sl-formula" id="sla-fn-formula" aria-live="polite"></div>' +
          '<div class="sl-formula-sub" id="sla-fn-base"></div>' +
          '<p class="sl-warning" id="sla-fn-warning" hidden></p>' +
          '<div class="sl-controls sl-controls-2" id="sla-fn-controls">' + fnControlsHTML() + '</div>' +
          '<div class="sl-props" id="sla-fn-props"></div>' +
          '<div class="sl-actions">' +
            '<button type="button" class="sl-btn primary" id="sla-fn-reset">复原到 f(x)</button>' +
            '<button type="button" class="sl-btn" id="sla-fn-save">保存到记录本</button>' +
          '</div>' +
        '</article>' +
        '<article class="card sl-card sl-card-phys" aria-label="追及相遇实验室">' +
          '<header class="sl-card-head"><div><div class="sl-card-kicker">02 · 追及相遇实验室</div><h3>Δx(t) 零点 = 相遇时刻</h3></div><span class="pill">x–t / Δx–t</span></header>' +
          '<div class="sl-stage sl-stage-mv"><canvas id="sla-mv-canvas" tabindex="0" aria-label="追及场景、位移时间图和间距时间图联动画布；左右拖动可调时间"></canvas></div>' +
          '<div class="sl-metrics" id="sla-mv-metrics">' +
            '<div class="sl-metric"><span>时间 t</span><b id="sla-m-t">0 s</b></div>' +
            '<div class="sl-metric"><span>A 位置 xA</span><b id="sla-m-xa">0 m</b></div>' +
            '<div class="sl-metric"><span>B 位置 xB</span><b id="sla-m-xb">4 m</b></div>' +
            '<div class="sl-metric"><span>间距 Δx = xB − xA</span><b id="sla-m-gap">4 m</b></div>' +
          '</div>' +
          '<div class="sl-mv-bar">' +
            '<button type="button" class="sl-btn primary" id="sla-mv-play" aria-pressed="false">▶ 播放</button>' +
            '<button type="button" class="sl-btn" id="sla-mv-reset">↺ 回到 t = 0</button>' +
            '<label class="sl-time-label" for="sla-mv-time">时间轴 <output id="sla-mv-time-lbl">0.00 s</output></label>' +
            '<input type="range" id="sla-mv-time" min="0" max="' + state.pursuit.tMax + '" step="0.02" value="' + state.t + '" aria-label="拖动时间轴">' +
          '</div>' +
          '<div class="sl-presets" id="sla-presets" aria-label="追及预设">' + presetsHTML() + '</div>' +
          '<div class="sl-controls sl-controls-2" id="sla-mv-controls">' + pursuitControlsHTML() + '</div>' +
          '<div class="sl-formula sl-formula-dual" id="sla-mv-formulas">' +
            '<div id="sla-mv-xa"></div><div id="sla-mv-xb"></div><div id="sla-mv-gapf"></div>' +
          '</div>' +
          '<div class="sl-props" id="sla-mv-props"></div>' +
          '<div class="sl-actions"><button type="button" class="sl-btn" id="sla-mv-save">记入全真实验室记录</button></div>' +
        '</article>' +
      '</div>' +
      '<div class="sl-bridge">' +
        '<div class="sl-section-head"><div><div class="sl-card-kicker">03 · 变换与追及的共同点</div><h3>一个母函数，三处用得上</h3></div><span class="note">形变有规则，零点有含义</span></div>' +
        '<div class="sl-bridge-grid">' + bridgeCardsHTML() + '</div>' +
      '</div>' +
      '<div class="sl-overall card">' +
        '<div class="sl-overall-main">' +
          '<div class="sl-card-kicker">04 · 并入整体工程</div>' +
          '<div class="sl-overall-status" id="sla-bridge-state">数据互通桥加载中…</div>' +
          '<div class="sl-links">' + links + '</div>' +
        '</div>' +
        '<div class="sl-overall-actions">' +
          '<button type="button" class="sl-btn" id="sla-save-notebook">保存到实验记录本</button>' +
          '<button type="button" class="sl-btn" id="sla-save-full">记入全真实验室记录</button>' +
          '<p class="sl-msg" id="sla-msg" role="status" aria-live="polite"></p>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- 函数变换工坊 ---------- */
  function updateFamilyTabs() {
    var tabs = root.querySelectorAll('[data-sla-family]');
    Array.prototype.forEach.call(tabs, function (b) {
      var on = b.getAttribute('data-sla-family') === state.family;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function updateFnControls() {
    var t = API.normalizeTransform(state.transform);
    state.transform = t;
    API.TRANSFORM_DEFS.forEach(function (d) {
      var v = t[d.key];
      var out = document.getElementById('sla-tr-out-' + d.key);
      var inp = document.getElementById('sla-tr-' + d.key);
      if (out) out.textContent = num(v, 2);
      if (inp) {
        inp.value = String(v);
        var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
        inp.style.setProperty('--sl-pct', pct.toFixed(1) + '%');
      }
    });
  }
  function updateFnUI() {
    var info = API.transformInfo(state.family, state.transform);
    if (!info) return;
    updateFamilyTabs();
    updateFnControls();
    var formula = $('#sla-fn-formula');
    if (formula) formula.textContent = info.formula;
    var base = $('#sla-fn-base');
    if (base) base.textContent = '母函数：' + info.baseFormula + '（' + info.name + '）；对应点 (x, y) → (x/B + h, A·y + k)';
    var warn = $('#sla-fn-warning');
    if (warn) { warn.textContent = info.warning || ''; warn.hidden = !info.warning; }
    var tags = $('#sla-fn-tags');
    if (tags) {
      tags.innerHTML = '<span class="sl-tag sl-tag-strong">' + esc(info.name) + '</span>' +
        '<span class="sl-tag">A=' + num(info.params.A) + '</span><span class="sl-tag">B=' + num(info.params.B) + '</span>' +
        '<span class="sl-tag">h=' + num(info.params.h) + '</span><span class="sl-tag">k=' + num(info.params.k) + '</span>' +
        (info.identity ? '<span class="sl-tag sl-tag-pair">恒等：f(x)</span>' : '<span class="sl-tag sl-tag-pair">已变换</span>');
    }
    var props = $('#sla-fn-props');
    if (props) props.innerHTML = info.properties.map(function (p) {
      return '<div class="sl-prop"><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></div>';
    }).join('');
  }
  function selectFamily(id) {
    if (!API.FAMILIES[id]) return;
    state.family = id;
    state.hoverX = null;
    updateFnUI();
    saveState();
    state.dirty = true;
    kick();
    if (state.active) drawFnNow();
  }
  function resetTransform() {
    state.transform = API.normalizeTransform(API.TRANSFORM_DEFAULTS);
    state.hoverX = null;
    updateFnUI();
    saveState();
    state.dirty = true;
    kick();
    if (state.active) drawFnNow();
  }

  /* ---------- 追及相遇实验室 ---------- */
  function updatePursuitControls() {
    var p = API.normalizePursuit(state.pursuit);
    state.pursuit = p;
    API.PURSUIT_DEFS.forEach(function (d) {
      var v = p[d.key];
      var out = document.getElementById('sla-mv-out-' + d.key);
      var inp = document.getElementById('sla-mv-' + d.key);
      if (out) out.textContent = num(v, 2);
      if (inp) {
        inp.value = String(v);
        var pct = (d.max - d.min) > 0 ? ((v - d.min) / (d.max - d.min) * 100) : 0;
        inp.style.setProperty('--sl-pct', pct.toFixed(1) + '%');
      }
    });
    var presets = root.querySelectorAll('[data-sla-preset]');
    Array.prototype.forEach.call(presets, function (b) {
      var id = b.getAttribute('data-sla-preset');
      var def = null;
      API.PURSUIT_PRESETS.forEach(function (x) { if (x.id === id) def = x; });
      var on = false;
      if (def) {
        on = ['vA0', 'aA', 'xB0', 'vB0', 'aB', 'tMax'].every(function (k) {
          return Math.abs(def.params[k] - p[k]) < EPS;
        });
      }
      b.classList.toggle('on', on);
    });
  }
  function updatePursuitLive() {
    if (!root) return;
    var ps = state._ps || API.pursuitSummary(state.pursuit);
    var p = state.pursuit;
    state.t = clamp(state.t, 0, p.tMax);
    var cur = API.pursuitState(p, state.t);
    var slider = $('#sla-mv-time');
    if (slider) { slider.max = String(p.tMax); slider.step = '0.02'; slider.value = String(state.t); }
    var lbl = $('#sla-mv-time-lbl'); if (lbl) lbl.textContent = num(state.t, 2) + ' s';
    var mt = $('#sla-m-t'), mxa = $('#sla-m-xa'), mxb = $('#sla-m-xb'), mg = $('#sla-m-gap');
    if (mt) mt.textContent = num(state.t, 2) + ' s';
    if (mxa) mxa.textContent = num(cur.a.x, 2) + ' m';
    if (mxb) mxb.textContent = num(cur.b.x, 2) + ' m';
    if (mg) {
      mg.textContent = num(cur.gap, 2) + ' m';
      mg.style.color = Math.abs(cur.gap) < 0.06 ? 'var(--stage-green, var(--green))' : '';
    }
    var play = $('#sla-mv-play');
    if (play) {
      play.textContent = state.playing ? '❚❚ 暂停' : '▶ 播放';
      play.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
    }
  }
  function updatePursuitUI() {
    if (!root) return;
    var ps = API.pursuitSummary(state.pursuit);
    state._ps = ps;
    state.ps = ps;
    state.t = clamp(state.t, 0, state.pursuit.tMax);
    updatePursuitControls();
    var xa = $('#sla-mv-xa'), xb = $('#sla-mv-xb'), gf = $('#sla-mv-gapf');
    if (xa) xa.textContent = ps.xAFormula;
    if (xb) xb.textContent = ps.xBFormula;
    if (gf) gf.textContent = ps.gapFormula + '　（Δx 的零点 ↔ 相遇）';
    var props = $('#sla-mv-props');
    if (props) props.innerHTML = ps.properties.map(function (row) {
      return '<div class="sl-prop"><span>' + esc(row[0]) + '</span><b>' + esc(row[1]) + '</b></div>';
    }).join('');
    updatePursuitLive();
  }
  function applyPreset(id) {
    var def = null;
    API.PURSUIT_PRESETS.forEach(function (p) { if (p.id === id) def = p; });
    if (!def) return;
    state.pursuit = API.normalizePursuit(def.params);
    state.t = 0;
    state.playing = false;
    updatePursuitUI();
    saveState();
    state.dirty = true;
    kick();
    if (state.active) drawPursuitNow();
  }
  function resetTime() {
    state.t = 0;
    state.playing = false;
    updatePursuitLive();
    saveState();
    state.dirty = true;
    kick();
    if (state.active) drawPursuitNow();
  }
  function togglePlay() {
    state.playing = !state.playing;
    if (state.playing && state.t >= state.pursuit.tMax - EPS) state.t = 0;
    updatePursuitLive();
    kick();
  }

  /* ---------- 绘制 ---------- */
  function drawFnNow() {
    if (!state.active || !DRAW) return;
    var cv = document.getElementById('sla-fn-canvas');
    if (!cv) return;
    DRAW.drawFn(cv, { root: root, family: state.family, transform: state.transform, hoverX: state.hoverX });
  }
  function drawPursuitNow() {
    if (!state.active || !DRAW) return;
    var cv = document.getElementById('sla-mv-canvas');
    if (!cv) return;
    if (!state._ps) state._ps = API.pursuitSummary(state.pursuit);
    DRAW.drawPursuit(cv, { root: root, params: state.pursuit, t: state.t, summary: state._ps });
  }
  function drawBoth() { drawFnNow(); drawPursuitNow(); }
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
    if (state.playing) {
      state.t += dt;
      if (state.t >= state.pursuit.tMax) state.t = 0;
      updatePursuitLive();
      drawPursuitNow();
      keep = true;
    }
    if (state.dirty) {
      state.dirty = false;
      drawBoth();
      keep = true;
    }
    if (keep && state.active) raf = requestAnimationFrame(frame);
    else lastTs = 0;
  }

  /* ---------- 交互绑定 ---------- */
  function bind() {
    root.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-sla-family')) { selectFamily(b.getAttribute('data-sla-family')); return; }
      if (b.hasAttribute('data-sla-preset')) { applyPreset(b.getAttribute('data-sla-preset')); return; }
      if (b.id === 'sla-fn-reset') { resetTransform(); return; }
      if (b.id === 'sla-mv-play') { togglePlay(); return; }
      if (b.id === 'sla-mv-reset') { resetTime(); return; }
      if (b.id === 'sla-fn-save' || b.id === 'sla-save-notebook') { saveNotebook(); return; }
      if (b.id === 'sla-mv-save' || b.id === 'sla-save-full') { saveFullRecord(); return; }
    });
    root.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.matches) return;
      if (el.matches('[data-sla-tr-param]')) {
        var key = el.getAttribute('data-sla-tr-param');
        state.transform[key] = Number(el.value);
        state.transform = API.normalizeTransform(state.transform);
        state.hoverX = null;
        updateFnUI();
        saveState();
        state.dirty = true;
        kick();
        if (state.active) drawFnNow();
        return;
      }
      if (el.matches('[data-sla-mv-param]')) {
        var mk = el.getAttribute('data-sla-mv-param');
        state.pursuit[mk] = Number(el.value);
        state.pursuit = API.normalizePursuit(state.pursuit);
        state.t = clamp(state.t, 0, state.pursuit.tMax);
        updatePursuitUI();
        saveState();
        state.dirty = true;
        kick();
        if (state.active) drawPursuitNow();
        return;
      }
      if (el.id === 'sla-mv-time') {
        state.t = clamp(Number(el.value), 0, state.pursuit.tMax);
        state.playing = false;
        updatePursuitLive();
        saveState();
        state.dirty = true;
        kick();
        if (state.active) drawPursuitNow();
        return;
      }
    });
    var fnCanvas = $('#sla-fn-canvas');
    if (fnCanvas) {
      fnCanvas.addEventListener('pointermove', function (e) {
        var rect = fnCanvas.getBoundingClientRect();
        var g = DRAW.fnGeom(rect.width, rect.height);
        var px = e.clientX - rect.left, py = e.clientY - rect.top;
        if (px < g.padL || px > g.padL + g.pw || py < g.padT || py > g.padT + g.ph) state.hoverX = null;
        else state.hoverX = clamp((px - g.cx) / g.scale, -6, 6);
        if (state.active) drawFnNow();
      });
      fnCanvas.addEventListener('pointerleave', function () {
        state.hoverX = null;
        if (state.active) drawFnNow();
      });
    }
    var mvCanvas = $('#sla-mv-canvas');
    if (mvCanvas) {
      var scrub = function (e) {
        var rect = mvCanvas.getBoundingClientRect();
        var pad = 12, left = pad + 36, right = pad + (rect.width - pad * 2) - 12;
        var frac = clamp((e.clientX - rect.left - left) / Math.max(20, right - left), 0, 1);
        state.t = frac * state.pursuit.tMax;
        state.playing = false;
        updatePursuitLive();
        saveState();
        if (state.active) drawPursuitNow();
      };
      mvCanvas.addEventListener('pointerdown', function (e) { try { mvCanvas.setPointerCapture(e.pointerId); } catch (err) {} scrub(e); });
      mvCanvas.addEventListener('pointermove', function (e) { if (e.buttons) scrub(e); });
    }
  }

  /* ---------- 并入整体：记录本 / 全真记录 / 状态条 ---------- */
  function setMsg(text) {
    state.bridgeMsg = text || '';
    var el = $('#sla-msg'); if (el) el.textContent = state.bridgeMsg;
  }
  function updateBridgeStatus() {
    var el = $('#sla-bridge-state');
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
    el.textContent = text;
  }
  function buildSummary() {
    var info = API.transformInfo(state.family, state.transform);
    var ps = state._ps || API.pursuitSummary(state.pursuit);
    var meetTxt = ps.meetCount ? '相遇 ' + ps.meetTimes.map(function (t) { return num(t, 2) + ' s'; }).join('、') : '未相遇';
    return {
      info: info, ps: ps, meetTxt: meetTxt,
      text: '数理进阶：' + info.name + ' 变换 ' + info.formula + '（母函数 ' + info.baseFormula + '）；追及 ' + ps.label + '（' + ps.gapFormula + '；' + meetTxt + '；末态间距 ' + num(ps.finalGap) + ' m）'
    };
  }
  function saveNotebook() {
    var b = buildSummary();
    if (window.LabNotebook && typeof window.LabNotebook.add === 'function') {
      window.LabNotebook.add({
        lab: '数理进阶',
        experiment: '数理进阶 · ' + b.info.name + ' / 追及相遇',
        summary: b.text
      });
      setMsg('已保存到实验记录本：' + b.info.name + ' 变换 + 追及 (' + b.ps.label + ')');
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
    window.LabDataBridge.record3D({
      source: 'shuli-adv', subject: page === 'math' ? 'SX' : 'WL', stationId: page === 'math' ? '' : 'mech',
      experiment: '数理进阶 · ' + b.info.name + ' × 追及相遇',
      summary: b.text
    });
    var n = window.LabDataBridge.records3D ? window.LabDataBridge.records3D().length : 0;
    setMsg('已写入全真实验室记录（累计 3D 记录 ' + n + ' 条）：' + b.info.name + ' × ' + b.ps.label);
    updateBridgeStatus();
  }

  /* ---------- 标签切换 ---------- */
  function tileTabInactive() {
    if (state.active) deactivate();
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
    if (window.ShuliLabView && typeof window.ShuliLabView.deactivate === 'function') {
      try { window.ShuliLabView.deactivate(); } catch (e) {}
    }
    state.active = true;
    root.setAttribute('data-sl-active', 'true');
    if (page === 'math') {
      if (window.MathFunctionFamily && window.MathFunctionFamily.view && window.MathFunctionFamily.view.deactivate) {
        try { window.MathFunctionFamily.view.deactivate(); } catch (e) {}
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
      var pos = document.getElementById('mathPos'); if (pos) pos.textContent = '数理进阶 · 变换×追及';
      var pf = document.getElementById('mathProgFill'); if (pf) pf.style.width = '100%';
      try { history.replaceState(null, '', location.pathname + location.search + '#shuli-adv'); } catch (e) {}
    } else {
      hidePhysicsPanels();
      root.style.display = '';
      var allTabs = subtabs.querySelectorAll('button.subtab');
      Array.prototype.forEach.call(allTabs, function (t) {
        t.classList.toggle('on', t === tabBtn);
        t.setAttribute('aria-selected', t === tabBtn ? 'true' : 'false');
      });
      try { history.replaceState(null, '', location.pathname + location.search + '#shuli-adv'); } catch (e) {}
    }
    state.playing = false;
    updateBridgeStatus();
    updateFnUI();
    updatePursuitUI();
    updatePlayButton();
    state.hoverX = null;
    state.dirty = true;
    requestAnimationFrame(function () {
      if (!state.active) return;
      drawBoth();
      kick();
    });
  }
  function deactivate() {
    state.active = false;
    if (root) root.setAttribute('data-sl-active', 'false');
    state.playing = false;
    updatePlayButton();
    if (tabBtn) { tabBtn.classList.remove('on'); tabBtn.setAttribute('aria-selected', 'false'); }
    if (root) {
      if (page === 'math') root.classList.remove('on');
      else root.style.display = 'none';
    }
    if (raf != null) { cancelAnimationFrame(raf); raf = null; }
    lastTs = 0;
  }
  function updatePlayButton() {
    var b = $('#sla-mv-play');
    if (!b) return;
    b.textContent = state.playing ? '❚❚ 暂停' : '▶ 播放';
    b.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
  }
  function onHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h === 'shuli-adv') { activate(); return; }
    if (!state.active) return;
    if (page === 'math') {
      if (h === 'shuli' || h === 'family' || (window.MathLab && window.MathLab.keys && window.MathLab.keys.indexOf(h) >= 0)) deactivate();
    } else {
      deactivate();
    }
  }

  /* ---------- 启动 ---------- */
  function mount() {
    if (document.getElementById('sl-root') && document.getElementById('sl-adv-root')) return;
    if (document.getElementById('sl-adv-root')) return;
    var viewMath = document.getElementById('view-math');
    var viewPhy = document.getElementById('view-phy');
    if (!viewMath && !viewPhy) return;
    page = viewMath ? 'math' : 'phy';
    var host = viewMath || viewPhy;
    subtabs = host.querySelector('.subtabs');
    if (!subtabs) return;
    loadState();
    state._ps = API.pursuitSummary(state.pursuit);
    root = document.createElement(viewMath ? 'section' : 'div');
    root.id = 'sl-adv-root';
    root.className = (viewMath ? 'math-module ' : '') + 'sl-root sl-adv-root';
    root.setAttribute('data-sl-page', page);
    root.setAttribute('aria-label', '数理进阶：函数变换工坊与追及相遇实验室');
    root.innerHTML = template();
    if (viewMath) {
      host.appendChild(root);
      tabBtn = document.createElement('button');
      tabBtn.className = 'subtab';
      tabBtn.id = 'mathTabAdv';
      tabBtn.type = 'button';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-selected', 'false');
      tabBtn.title = '数理进阶：函数变换工坊 × 追及相遇实验室';
      tabBtn.textContent = '数理进阶 · 变换×追及';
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
      tabBtn.id = 'phyTabAdv';
      tabBtn.type = 'button';
      tabBtn.setAttribute('role', 'tab');
      tabBtn.setAttribute('aria-selected', 'false');
      tabBtn.setAttribute('data-phy', 'shuli-adv');
      tabBtn.title = '数理进阶：函数变换工坊 × 追及相遇实验室';
      tabBtn.textContent = '数理进阶 · 变换×追及';
      subtabs.appendChild(tabBtn);
      tabBtn.addEventListener('click', function (e) { e.preventDefault(); activate(); });
      subtabs.addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('button.subtab') : null;
        if (t && t !== tabBtn) deactivate();
      });
    }
    bind();
    updateFnUI();
    updatePursuitUI();
    updateBridgeStatus();
    window.addEventListener('hashchange', onHash);
    window.addEventListener('resize', function () { if (state.active) { state.dirty = true; kick(); } });
    window.addEventListener('lab-base-change', function () { if (state.active) { state.dirty = true; kick(); } });
    if (window.ResizeObserver) {
      try { new ResizeObserver(function () { if (state.active) { state.dirty = true; kick(); } }).observe(root); } catch (e) {}
    }
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (state.active) { state.dirty = true; kick(); } }); } catch (e) {}
    if ((location.hash || '').replace(/^#/, '') === 'shuli-adv') setTimeout(activate, 20);
  }

  function init() { mount(); }
  window.ShuliLabAdvView = {
    VERSION: API.VERSION,
    mount: mount,
    activate: activate,
    deactivate: deactivate,
    selectFamily: selectFamily,
    resetTransform: resetTransform,
    applyPreset: applyPreset,
    state: function () {
      return { active: state.active, page: page, family: state.family, transform: copy(state.transform), pursuit: copy(state.pursuit), t: state.t, playing: state.playing, summary: state._ps };
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
})();
