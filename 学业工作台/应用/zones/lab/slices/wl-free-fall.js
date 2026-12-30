/* slices/wl-free-fall.js — 物理·用打点计时器测自由落体加速度（WL-03，人教版必修第一册 第二章第4节）接入统一内核
 * 组成：definition（v2）+ runner（释放纸带→选点→算重力加速度与瞬时速度→领域闭环）+ view。
 * 模型：50 Hz 打点 T0=0.02 s；重物自由下落（初速 v0=0.08 m/s、g=9.80 m/s²，理想化无阻力），打出 15 个点（序号 0..14）。
 * 教学陷阱：周期 T = 1/f 由电源频率决定；把频率选成 60 Hz 会使 g 算成 9.80×(60/50)² ≈ 14.11，闭环判不通过。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlFreeFall = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var T0 = 0.02, F0 = 50, V0 = 0.08, G = 9.80, N = 15;   /* 真实纸带：50 Hz，15 个点 */
  function dotX(i) { var t = i * T0; return V0 * t + 0.5 * G * t * t; }   /* 第 i 个点的位置，单位 m */
  function fail(m) { throw new TypeError(m); }
  function period(st) { return 1 / st.hz; }
  function gValue(st) { var T = period(st), s1 = dotX(st.k + 1) - dotX(st.k), s2 = dotX(st.k + 2) - dotX(st.k + 1); return (s2 - s1) / (T * T); }
  function vkValue(st) { return (dotX(st.k + 1) - dotX(st.k - 1)) / (2 * period(st)); }
  function valid(st) { return Number.isInteger(st.k) && st.k >= 1 && st.k <= N - 2; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-free-fall',
    title: '用打点计时器测量自由落体加速度（50 Hz）', subject: 'WL',
    unitRef: 'WL-03 · 必修第一册 第二章 第4节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: 'Δs = s₂ − s₁ = gT²（连续相等时间 T 内位移差恒定）；vₖ = (xₖ₊₁ − xₖ₋₁)/(2T)；T = 1/f，50 Hz 时 T=0.02 s',
      reference: '人教版物理必修第一册 第二章第4节《自由落体运动》学生实验“用打点计时器测重力加速度”；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'kinematics-freefall', version: 'kinematics-freefall-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-free-fall-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '重物自由下落带动纸带，用 50 Hz 打点计时器打出一条纸带，由纸带求重力加速度 g。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测测得的重力加速度 g（m/s²）或所选点的瞬时速度（m/s），写出依据（Δs=gT² 或 vₖ=(xₖ₊₁−xₖ₋₁)/(2T)）。' },
      { id: 'operate', phase: 'operate', title: '释放·选点·核对频率', instruction: '释放纸带打出 15 个点，选一个点 k（1–13）计算；并确认电源频率（50 Hz ≈ / 60 Hz 误设）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录 g、所选点瞬时速度与所用时间间隔 T。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明 Δs=gT² 的用法，以及为什么频率选错会把 g 算偏。' }
    ],
    state: { dropped: false, k: 6, hz: 50 },
    readings: [
      { metricId: 'fall.g', label: '测得重力加速度', unit: 'm·s⁻²', digits: 2, predictable: true, tolerance: { absolute: 0.15 } },
      { metricId: 'fall.vk', label: '所选点瞬时速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'fall.dt', label: '时间间隔 T', unit: 's', digits: 3, predictable: false }
    ],
    controls: [
      { action: 'fall/drop', label: '释放纸带（打 15 个点）' },
      { action: 'fall/set-point', label: '选点 k（1–13）' },
      { action: 'fall/set-frequency', label: '电源频率（50 / 60 Hz）', unit: 'Hz' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化落体：初速 v₀=0.08 m·s⁻¹、g=9.80 m·s⁻²，无空气阻力；真实实验需毫米刻度尺读数（估读到 0.1 mm）并用逐差法/图像法处理',
      '只做等时间间隔纸带法（Δs=gT²）；光电门法、频闪照相法未包含',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.dropped) return Object.assign(base, { status: 'no-tape', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'no_tape', severity: 'info', message: '纸带还没打点：先“释放纸带”。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-point', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_point', severity: 'error', message: '选点不合法：需 1 ≤ k ≤ ' + (N - 2) + '。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'fall.g', value: gValue(state), unit: 'm·s⁻²' },
        { id: 'fall.vk', value: vkValue(state), unit: 'm·s⁻¹' },
        { id: 'fall.dt', value: period(state), unit: 's' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'fall/drop':
          state.dropped = true; return state;
        case 'fall/set-point':
          if (!state.dropped) fail('请先释放纸带，再选点');
          if (!Number.isInteger(p.k)) fail('选点 k 必须是整数');
          if (p.k < 1 || p.k > N - 2) fail('点序号越界：1–' + (N - 2));
          state.k = p.k; return state;
        case 'fall/set-frequency':
          if (p.hz !== 50 && p.hz !== 60) fail('电源频率只支持 50 Hz 或 60 Hz');
          state.hz = p.hz; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环：由 Δs=gT² 算出的 g 是否与当地重力加速度 9.80 相符 */
    closure: function (state) {
      if (!state.dropped) return { code: 'no-tape', pass: false, summary: '尚未打出纸带，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-point', pass: false, summary: '所选点不合法（需 1 ≤ k ≤ ' + (N - 2) + '）。', details: {} };
      var T = period(state), g = gValue(state), vk = vkValue(state);
      var s1 = dotX(state.k + 1) - dotX(state.k), s2 = dotX(state.k + 2) - dotX(state.k + 1);
      var details = { g: +g.toFixed(3), vk: +vk.toFixed(4), T: T, k: state.k, hz: state.hz, s1: +s1.toFixed(5), s2: +s2.toFixed(5) };
      if (Math.abs(g - G) <= 0.10) return { code: 'g-measured', pass: true,
        summary: 's₂−s₁ = ' + ((s2 - s1) * 1000).toFixed(2) + ' mm = gT²（T=' + T + ' s）→ g = ' + g.toFixed(2) + ' m/s²，与当地重力加速度 9.80 m/s² 相符。',
        details: details };
      return { code: 'g-deviation', pass: false,
        summary: '按 T=' + T + ' s 算得 g = ' + g.toFixed(2) + ' m/s²，明显偏离 9.80 m/s²：检查电源频率（50 Hz 时 T=0.02 s）与位移差是否取的是连续相等时间内的两段 s₁、s₂。',
        details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'picked', label: '所选点', unit: '', value: function (st) { return st.dropped ? '点 ' + st.k + '（' + st.hz + ' Hz）' : '未打纸带'; } },
      { key: 'kk', label: '点序号', unit: '号', digits: 0, value: function (st) { return st.k; } }
    ],
    graph: { x: { stateKey: 'kk' }, y: { metricId: 'fall.vk' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, dotX: dotX, gValue: gValue, vkValue: vkValue, T0: T0, N: N, G: G };
});