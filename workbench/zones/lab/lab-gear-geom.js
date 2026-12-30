/* lab-gear-geom.js — 实验器材几何与读数（L3 装置层，T-054 合入）
 * 责任：把「器材长什么样、读数怎么来、误差往哪偏」写成纯函数；不碰 DOM、不画像素。
 * 口径：教材常用规格——托盘天平感量 0.2 g、量筒分度 1 mL、滴定管 0.1 mL 估读到 0.01、
 *       打点计时器 50 Hz → T = 0.02 s、g = 9.80 m/s²、弹簧测力计 0.1 N 估读 0.01 N。
 * 对齐：色板与画法由 lab-gear-draw.js 负责，取值同应用版 lab-sci.js（paper / okabeIto）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabGear = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var G = 9.80;                 /* 教材固定常量，m/s² */
  var T50HZ = 0.02;             /* 50 Hz 打点周期，s */
  var TICK_EVERY = 5;           /* 每 5 个间隔取一个计数点 → 0.1 s */

  /* 器材元数据：id / 名称 / 学科 / 引用次数（来自 103 张实验卡 equip 统计）/ 关键规格 */
  var META = {
    balance:    { name: '托盘天平', subject: 'chem', refs: 10, spec: '感量 0.2 g · 游码 0–5 g · 砝码 1/2/2/5/10/20/20/50/100 g' },
    cylinder:   { name: '量筒', subject: 'chem', refs: 15, spec: '100 mL · 分度 1 mL · 读数到 1 mL' },
    burette:    { name: '滴定管', subject: 'chem', refs: 4, spec: '50 mL · 分度 0.1 mL · 估读 0.01 mL · 0 在上' },
    flask:      { name: '容量瓶', subject: 'chem', refs: 4, spec: '100 mL · 单刻度线 · 定容到凹液面相切' },
    lamp:       { name: '酒精灯', subject: 'chem', refs: 23, spec: '外焰温度最高 · 用火柴点燃 · 禁止对火' },
    tube:       { name: '试管', subject: 'chem', refs: 32, spec: '18×180 mm · 加热时液体 ≤1/3 · 管口不对人' },
    dropper:    { name: '胶头滴管', subject: 'chem', refs: 34, spec: '1 mL ≈ 20 滴 · 悬空垂直 · 不插入容器' },
    ticker:     { name: '打点计时器', subject: 'phys', refs: 5, spec: '50 Hz · T = 0.02 s · 计数点 0.1 s · 先通电后放纸带' },
    incline:    { name: '斜面小车', subject: 'phys', refs: 6, spec: 'θ 可调 · a = g(sinθ − μcosθ) · 平衡摩擦轻推匀速' },
    spring:     { name: '弹簧测力计', subject: 'phys', refs: 5, spec: '0–5 N · 分度 0.1 N · 估读 0.01 N · 先校零' },
    thermo:     { name: '温度计', subject: 'phys', refs: 9, spec: '0–100 ℃ · 分度 1 ℃ · 水银球全浸 · 不碰壁底' },
    micro:      { name: '显微镜', subject: 'bio', refs: 10, spec: '目镜 10×/16× · 物镜 10×/40× · 先低倍后高倍' }
  };

  function need(x, n) {
    if (typeof x !== 'number' || !isFinite(x)) throw new Error(n + ' 必须是有限数字');
    return x;
  }
  function pos(x, n) { if (need(x, n) <= 0) throw new Error(n + ' 必须为正'); return x; }
  function rng(x, lo, hi, n) {
    need(x, n);
    if (x < lo || x > hi) throw new Error(n + ' 超出 ' + lo + '–' + hi);
    return x;
  }
  function fix(x, d) { var p = Math.pow(10, d); return Math.round(x * p) / p; }

  function list() {
    return Object.keys(META).map(function (k) {
      var m = META[k];
      return { id: k, name: m.name, subject: m.subject, refs: m.refs, spec: m.spec };
    });
  }

  /* ---------- 托盘天平 ---------- */
  /* weights: 砝码克数数组；rider: 游码读数 0–5 g（分度 0.2 g） */
  function balance(weights, rider) {
    var ws = (weights || []).map(function (w, i) { return pos(w, 'weights[' + i + ']'); });
    var r = rng(rider == null ? 0 : rider, 0, 5, 'rider');
    var sum = ws.reduce(function (a, b) { return a + b; }, 0);
    var total = sum + r;
    return {
      weights: ws.slice().sort(function (a, b) { return b - a; }),
      rider: fix(r, 1),
      total: fix(total, 1),
      readable: fix(Math.round(total / 0.2) * 0.2, 1),
      tilt: Math.max(-1, Math.min(1, (r - 2.5) / 2.5)),   /* 游码位置 → 指针偏转示意 */
      text: (ws.length ? ws.join(' + ') + ' g' : '不放砝码') + (r ? ' + 游码 ' + fix(r, 1) + ' g' : '') +
            ' = ' + fix(total, 1) + ' g（读到 0.2 g）'
    };
  }

  /* ---------- 量筒 ---------- */
  /* v: 液面体积 mL；div: 分度；view: level | up(仰视) | down(俯视) */
  function cylinder(v, view) {
    var vol = rng(v, 0, 100, 'v');
    var err = { level: 0, up: -1, down: +1 }[view || 'level'];
    if (err === undefined) throw new Error('view 只能是 level / up / down');
    var read = fix(Math.round((vol + err) / 1) * 1, 0);
    return {
      level: vol, read: read, error: err,
      pct: vol / 100,
      text: '液面 ' + fix(vol, 1) + ' mL，读数 ' + read + ' mL' +
        (err === 0 ? '（平视凹液面最低处）' : err < 0 ? '（仰视 → 偏小）' : '（俯视 → 偏大）')
    };
  }

  /* ---------- 滴定管（0 在上，往下增大） ---------- */
  function burette(v, view) {
    var vol = rng(v, 0, 50, 'v');
    var bias = { level: 0, up: -0.05, down: +0.05 }[view || 'level'];
    if (bias === undefined) throw new Error('view 只能是 level / up / down');
    var read = fix(vol + bias, 2);
    return {
      level: vol, read: read, bias: bias, pct: vol / 50,
      text: '液面 ' + fix(vol, 2) + ' mL，读数 ' + read.toFixed(2) + ' mL（估读到 0.01 mL）'
    };
  }

  /* ---------- 容量瓶 ---------- */
  function flask(v, mark) {
    var vol = rng(v, 0, 120, 'v');
    var mk = pos(mark == null ? 100 : mark, 'mark');
    var dev = (vol - mk) / mk;
    return {
      level: vol, mark: mk, pct: vol / 120, dev: fix(dev * 100, 2),
      text: '液面 ' + fix(vol, 1) + ' mL / 刻度 ' + mk + ' mL → 浓度偏差 ' + (dev > 0 ? '+' : '') + (dev * 100).toFixed(2) + '%'
    };
  }

  /* ---------- 酒精灯 ---------- */
  function lamp(level) {
    var l = rng(level == null ? 0.6 : level, 0, 1, 'level');
    return {
      level: l, pct: l,
      flame: l > 0.05 ? 1 : 0,
      zones: [
        { id: 'outer', name: '外焰', t: '最高温，加热用它' },
        { id: 'inner', name: '内焰', t: '温度较低' },
        { id: 'core', name: '焰心', t: '温度最低，酒精蒸气' }
      ],
      text: l > 0.05 ? '外焰加热：温度最高、受热均匀' : '酒精不足（应在 1/4–2/3 之间），需添加'
    };
  }

  /* ---------- 试管 ---------- */
  function tube(fill, angle) {
    var f = rng(fill == null ? 0.3 : fill, 0, 1, 'fill');
    var a = rng(angle == null ? 45 : angle, 0, 90, 'angle');
    return {
      fill: f, angle: a,
      ok: f <= 1 / 3 + 1e-9,
      text: '液体占 ' + Math.round(f * 100) + '%' + (f > 1 / 3 ? '：超过 1/3，加热会溅出' : '：不超过 1/3，可加热') +
            '；管口不对人，倾斜约 ' + Math.round(a) + '°'
    };
  }

  /* ---------- 胶头滴管 ---------- */
  function dropper(ml) {
    var v = rng(ml == null ? 1 : ml, 0, 5, 'ml');
    var n = Math.round(v * 20);
    return { ml: v, drops: n, text: fix(v, 2) + ' mL ≈ ' + n + ' 滴（1 mL ≈ 20 滴，按 0.05 mL/滴）' };
  }

  /* ---------- 打点计时器 ---------- */
  /* v: 小车速度 m/s；hz: 交流频率；every: 每几个间隔取计数点 */
  function ticker(v, hz, every) {
    var sp = need(v, 'v');
    var f = pos(hz == null ? 50 : hz, 'hz');
    var e = pos(every == null ? TICK_EVERY : every, 'every');
    var T = 1 / f, Tc = T * e;
    var n = 8;
    var dots = [];
    for (var i = 0; i < n; i++) dots.push({ i: i, t: fix(i * Tc, 3), x: sp * i * Tc });
    return {
      T: fix(T, 4), Tc: fix(Tc, 3), v: sp, dots: dots, count: n,
      text: 'f = ' + f + ' Hz → T = ' + fix(T, 3) + ' s；每 ' + e + ' 个间隔取计数点 → ' + fix(Tc, 2) +
            ' s；纸带点距 Δx = vT = ' + fix(sp * Tc * 100, 2) + ' cm'
    };
  }

  /* ---------- 斜面小车 ---------- */
  function incline(theta, mu, v0) {
    var th = rng(theta, 0, 60, 'theta');
    var m = rng(mu == null ? 0 : mu, 0, 1, 'mu');
    var v = rng(v0 == null ? 0 : v0, 0, 5, 'v0');
    var rad = th * Math.PI / 180;
    var a = G * (Math.sin(rad) - m * Math.cos(rad));
    return {
      theta: th, mu: m, v0: v, a: fix(a, 3), moving: a > 0.01,
      text: 'θ = ' + th + '°，μ = ' + m + ' → a = g(sinθ − μcosθ) = ' + fix(a, 2) + ' m/s²' +
        (a > 0.01 ? '' : '（μ ≥ tanθ，小车不下滑：可用于「平衡摩擦」判定）')
    };
  }

  /* ---------- 弹簧测力计 ---------- */
  function spring(F) {
    var f = rng(F, -0.5, 5.5, 'F');
    var over = f > 5 || f < 0;
    return {
      F: f, pct: Math.max(0, Math.min(1, f / 5)), over: over,
      read: over ? null : fix(Math.round(f / 0.1) * 0.1, 1),
      text: over ? '超出 0–5 N 量程，读数无效' : '读数 ' + fix(Math.round(f / 0.1) * 0.1, 1) + ' N（分度 0.1 N，估读到 0.01 N）'
    };
  }

  /* ---------- 温度计 ---------- */
  function thermo(t) {
    var x = rng(t, -10, 110, 't');
    return { t: x, pct: (x + 10) / 120, read: fix(Math.round(x), 0), text: '读数 ' + fix(Math.round(x), 0) + ' ℃（分度 1 ℃）' };
  }

  /* ---------- 显微镜 ---------- */
  /* eyepiece: 10|16; objective: 10|40 */
  function micro(eyepiece, objective) {
    var e = pos(eyepiece, 'eyepiece'), o = pos(objective, 'objective');
    var mag = e * o;
    var field = 180000 / mag;      /* μm：10×10（100×）时约 1800 μm */
    return {
      mag: mag, field_um: fix(field, 1), cells: Math.max(1, Math.round(field / 60)),
      text: '放大 ' + e + '× × ' + o + '× = ' + mag + '×；视野直径约 ' + fix(field, 0) + ' μm，约可容 ' + Math.max(1, Math.round(field / 60)) + ' 个细胞（按 60 μm 计）'
    };
  }

  /* ---------- 读数误差口径 ---------- */
  var ERRORS = [
    { id: 'level', name: '平视', rule: '视线与凹液面最低处相平', bias: '不变' },
    { id: 'up', name: '仰视', rule: '从下往上看', bias: '读数偏小' },
    { id: 'down', name: '俯视', rule: '从上往下看', bias: '读数偏大' }
  ];

  return {
    G: G, T50HZ: T50HZ, META: META, ERRORS: ERRORS,
    list: list, balance: balance, cylinder: cylinder, burette: burette, flask: flask,
    lamp: lamp, tube: tube, dropper: dropper, ticker: ticker, incline: incline,
    spring: spring, thermo: thermo, micro: micro, fix: fix
  };
});
