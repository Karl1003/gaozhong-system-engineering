/* slices/wl-cart-acceleration.js — 物理·探究小车速度随时间变化的规律（WL-02，人教版必修第一册 第二章第1节）接入统一内核
 * 组成：definition（v2）+ runner（拉纸带→选计数间隔→求各计数点速度与加速度→领域闭环）+ view。
 * 模型：50 Hz 打点计时器 T=0.02 s；小车匀加速 v0=0.10 m/s、a=0.50 m/s²，打出 26 个点；每 n 个点取一个计数点（n∈{1,2,5}）。
 * 学科名词（纸带、打点计时器、计数点）只存在于本切片；内核不认识它们。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlCartAcceleration = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var T = 0.02, V0 = 0.10, A = 0.50, N = 26;      /* 打点周期 s；初速度 m/s；加速度 m/s²；点数（序号 0..25） */
  var STEPS = [1, 2, 5];                            /* 允许的计数间隔（每 n 个点取一个计数点） */
  function dotX(i) { var t = i * T; return V0 * t + 0.5 * A * t * t; }
  function fail(m) { throw new TypeError(m); }
  function speedAt(state, k) {                      /* 第 k 个计数点（k=1..4）的瞬时速度：v_k = (x_{k+1}−x_{k−1})/(2T₀) */
    var s = state.step, i = k * s;
    return (dotX(i + s) - dotX(i - s)) / (2 * s * T);
  }
  function speeds(state) { return [1, 2, 3, 4].map(function (k) { return speedAt(state, k); }); }
  function slopes(state) {                           /* 相邻计数点间的加速度 a = Δv/Δt₀ */
    var v = speeds(state), t0 = state.step * T, out = [];
    for (var i = 1; i < v.length; i++) out.push((v[i] - v[i - 1]) / t0);
    return out;
  }
  function mean(arr) { return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-cart-acceleration',
    title: '探究小车速度随时间变化的规律（打点计时器纸带 · 计数点速度与加速度）', subject: 'WL',
    unitRef: 'WL-02 · 必修第一册 第二章 第1节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: 'T₀ = n·T（T=0.02 s）；v_k = (x_{k+1} − x_{k−1})/(2T₀)；a = Δv/Δt₀；匀变速时 v-t 图线为直线，斜率即加速度',
      reference: '人教版物理必修第一册 第二章第1节《实验：探究小车速度随时间变化的规律》；册节与考点口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'kinematics-tape', version: 'kinematics-tape-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-cart-acceleration-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '用打点计时器打出小车运动的纸带，求各计数点的速度，看速度随时间怎样变化。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测某个计数点的速度或小车的加速度（m/s 或 m/s²），并写出依据。' },
      { id: 'operate', phase: 'operate', title: '拉纸带·取计数点', instruction: '拉出一条纸带，选择计数间隔 n（每 n 个点取一个计数点，n∈{1,2,5}）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录计数点 1–4 的速度、加速度与计数周期。' },
      { id: 'explain', phase: 'explain', title: '解释与结论', instruction: '说明 v-t 图线为什么是直线、斜率代表什么；加速度由 Δv/Δt 求得。' }
    ],
    state: { pulled: false, step: 5 },
    readings: [
      { metricId: 'cart.v1', label: '计数点 1 速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'cart.v2', label: '计数点 2 速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'cart.v3', label: '计数点 3 速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'cart.v4', label: '计数点 4 速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'cart.accel', label: '加速度（Δv/Δt₀ 平均）', unit: 'm·s⁻²', digits: 2, predictable: true, tolerance: { absolute: 0.03 } },
      { metricId: 'cart.period', label: '计数周期 T₀', unit: 's', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'tape/pull', label: '拉纸带（50 Hz，打 26 个点）' },
      { action: 'tape/set-count-interval', label: '选计数间隔 n（每 n 个点取一个计数点，n=1/2/5）', unit: '点', values: [1, 2, 5] }
    ],
    completion: { minValidObservations: 3, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化纸带：匀加速 v₀=0.10 m·s⁻¹、a=0.50 m·s⁻²，无打点误差与阻力；真实实验需毫米刻度尺读数（估读到 0.1 mm）并舍去开头密集点',
      '速度用相邻计数点的中心差商 (x_{k+1}−x_{k−1})/(2T₀) 近似该点瞬时速度；只取 4 个计数点，不做逐差法',
      '计数间隔只允许 n=1/2/5（保证至少有计数点 0–5）；仿真结论只作 B 类模拟证据（masteryEligible=false）'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.pulled) return Object.assign(base, { status: 'no-tape', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'no_tape', severity: 'info', message: '纸带还没打点：先“拉纸带”。' }] });
      if (STEPS.indexOf(state.step) < 0) return Object.assign(base, { status: 'bad-interval', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_interval', severity: 'error', message: '计数间隔只允许 1 / 2 / 5 个点。' }] });
      var v = speeds(state), sl = slopes(state);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'cart.v1', value: v[0], unit: 'm·s⁻¹' },
        { id: 'cart.v2', value: v[1], unit: 'm·s⁻¹' },
        { id: 'cart.v3', value: v[2], unit: 'm·s⁻¹' },
        { id: 'cart.v4', value: v[3], unit: 'm·s⁻¹' },
        { id: 'cart.accel', value: mean(sl), unit: 'm·s⁻²' },
        { id: 'cart.period', value: state.step * T, unit: 's' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'tape/pull':
          state.pulled = true; return state;
        case 'tape/set-count-interval':
          if (!state.pulled) fail('请先拉纸带，再选计数间隔');
          if (STEPS.indexOf(p.n) < 0) fail('计数间隔 n 只允许 1 / 2 / 5（每 n 个点取一个计数点）');
          state.step = p.n; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环：相邻计数点间的加速度是否处处相等（v-t 图线为直线 → 匀加速） */
    closure: function (state) {
      if (!state.pulled) return { code: 'no-tape', pass: false, summary: '尚未拉出纸带，无法判定。', details: {} };
      if (STEPS.indexOf(state.step) < 0) return { code: 'bad-interval', pass: false, summary: '计数间隔不合法。', details: {} };
      var sl = slopes(state), a = mean(sl), spread = Math.max.apply(null, sl) - Math.min.apply(null, sl);
      var details = { step: state.step, T0: +(state.step * T).toFixed(2), slopes: sl.map(function (x) { return +x.toFixed(4); }) };
      if (spread <= 0.005) return { code: 'uniform-acceleration', pass: true,
        summary: '相邻相等时间间隔内速度增量相等：v-t 图线是一条直线，小车做匀加速直线运动，a≈' + a.toFixed(2) + ' m/s²。', details: details };
      return { code: 'non-uniform', pass: false,
        summary: '各段 Δv/Δt₀ 不相等（' + sl.map(function (x) { return x.toFixed(3); }).join('、') + '），v-t 图线不是直线，不能判为匀变速直线运动。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'step', label: '计数间隔 n（点）', unit: '点', digits: 0, value: function (st) { return st.step; } },
      { key: 'period', label: '计数周期 T₀', unit: 's', digits: 2, value: function (st) { return st.step * T; } }
    ],
    graph: { x: { stateKey: 'period' }, y: { metricId: 'cart.accel' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, dotX: dotX, speedAt: speedAt, T: T, N: N, STEPS: STEPS };
});