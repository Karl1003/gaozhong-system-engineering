/* slices/wl-spring-hooke.js — 物理·探究弹簧弹力与形变量的关系（WL-04，人教版必修第一册 第三章第1节）接入统一内核
 * 组成：definition（v2）+ runner（安装校零→加挂钩码→算弹力/形变量/劲度系数→领域闭环）+ view。
 * 模型：弹簧劲度系数 K=50 N/m；每个钩码 m₀=0.05 kg，g=10 N/kg（每个钩码重 0.5 N），可挂 1–8 个。
 * 胡克定律 F=kx 只在弹性限度内成立：本模型限 n≤5（F≤2.5 N、x≤5 cm）；n>5 弹簧超出弹性限度，伸长量按 x = F/K + 0.004(n−5)² 加速增长，F 与 x 不再成正比。
 * 学科名词（弹簧、钩码、劲度系数、弹性限度）只存在于本切片；内核不认识它们。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlSpringHooke = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var K = 50, M0 = 0.05, G = 10, NMAX = 8, ELASTIC_N = 5;   /* K N/m；M0 kg；G N/kg；钩码个数 1..8；弹性限度内最多 5 个 */
  function fail(m) { throw new TypeError(m); }
  function force(n) { return n * M0 * G; }                    /* 弹力 F = n·m₀·g（与弹簧对钩码的拉力平衡），单位 N */
  function extension(n) {                                     /* 形变量 x，单位 m；超出弹性限度后非线性 */
    var x = force(n) / K;
    if (n > ELASTIC_N) x += 0.004 * (n - ELASTIC_N) * (n - ELASTIC_N);
    return x;
  }
  function mass(n) { return n * M0; }
  function stiffness(n) { return force(n) / extension(n); }
  function valid(n) { return Number.isInteger(n) && n >= 1 && n <= NMAX; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-spring-hooke',
    title: '探究弹簧弹力与形变量的关系（胡克定律 F = kx）', subject: 'WL',
    unitRef: 'WL-04 · 必修第一册 第三章 第1节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: 'F = kx（弹性限度内）；x = L − L₀；劲度系数 k = F/x；弹力 F = n·m₀·g（m₀=0.05 kg，g=10 N/kg → 每个钩码 0.5 N）',
      reference: '人教版物理必修第一册 第三章第1节《重力与弹力》“探究弹簧弹力与形变量的关系”实验；册节与考点口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'spring-hooke', version: 'spring-hooke-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-spring-hooke-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '在弹簧下端挂钩码把它拉长，探究弹力 F 与形变量 x 的关系（胡克定律 F = kx）。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测某一钩码个数下的弹力 F（N）、形变量 x（m）或劲度系数 k（N/m），写出依据（F=kx、F=n·m₀·g）。' },
      { id: 'operate', phase: 'operate', title: '安装校零·加挂钩码', instruction: '安装弹簧并记下原长（校零），再选择钩码个数 n（1–8 个，每个 50 g）；注意不要超过弹性限度。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录弹力 F、形变量 x、劲度系数 k=F/x 与钩码总质量 m。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明为什么 F 与 x 成正比（F/x 为常数即劲度系数 k），以及超过弹性限度后胡克定律为何不再成立。' }
    ],
    state: { setup: false, n: 2 },
    readings: [
      { metricId: 'spring.force', label: '弹力 F（钩码重力）', unit: 'N', digits: 2, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'spring.extension', label: '形变量 x（伸长量）', unit: 'm', digits: 3, predictable: true, tolerance: { absolute: 0.002 } },
      { metricId: 'spring.k', label: '劲度系数 k = F/x', unit: 'N·m⁻¹', digits: 1, predictable: true, tolerance: { absolute: 2 } },
      { metricId: 'spring.mass', label: '钩码总质量 m', unit: 'kg', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'spring/setup', label: '安装弹簧并记下原长（校零）' },
      { action: 'spring/set-weight', label: '加挂钩码（n = 1–8 个，每个 50 g）', unit: '个', values: [1, 2, 3, 4, 5, 6, 7, 8] }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化弹簧：劲度系数 K=50 N·m⁻¹ 恒定、每个钩码 0.05 kg、g 取 10 N·kg⁻¹（每个 0.5 N）；真实实验需毫米刻度尺读原长 L₀ 与伸长后长度 L（估读到 0.1 mm），并用图像法/逐差法处理',
      '弹性限度内限 n≤5（F≤2.5 N、x≤5 cm）；n>5 的伸长量是人为给定的非线性段，只用于演示“超限后 F 与 x 不再成正比”，不代表真实弹簧曲线',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.setup) return Object.assign(base, { status: 'no-setup', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'no_setup', severity: 'info', message: '弹簧还没安装校零：先“安装弹簧并记下原长”。' }] });
      if (!valid(state.n)) return Object.assign(base, { status: 'bad-weight', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_weight', severity: 'error', message: '钩码个数不合法：需 1–' + NMAX + ' 个（整数）。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'spring.force', value: force(state.n), unit: 'N' },
        { id: 'spring.extension', value: extension(state.n), unit: 'm' },
        { id: 'spring.k', value: stiffness(state.n), unit: 'N·m⁻¹' },
        { id: 'spring.mass', value: mass(state.n), unit: 'kg' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'spring/setup':
          state.setup = true; return state;
        case 'spring/set-weight':
          if (!state.setup) fail('请先安装弹簧并记下原长，再加挂钩码');
          if (!Number.isInteger(p.n)) fail('钩码个数 n 必须是整数');
          if (p.n < 1 || p.n > NMAX) fail('钩码个数越界：1–' + NMAX + ' 个');
          state.n = p.n; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环：弹性限度内 F/x 是否恒为劲度系数 K（n>5 已超弹性限度，胡克定律不成立） */
    closure: function (state) {
      if (!state.setup) return { code: 'no-setup', pass: false, summary: '尚未安装弹簧并记下原长，无法判定。', details: {} };
      if (!valid(state.n)) return { code: 'bad-weight', pass: false, summary: '钩码个数不合法（需 1–' + NMAX + ' 个整数）。', details: {} };
      var F = force(state.n), x = extension(state.n), k = stiffness(state.n);
      var details = { n: state.n, force: +F.toFixed(3), extension: +x.toFixed(4), k: +k.toFixed(2),
        elasticLimit: { maxWeights: ELASTIC_N, maxForce: force(ELASTIC_N), maxExtension: +(force(ELASTIC_N) / K).toFixed(4) } };
      if (state.n > ELASTIC_N) return { code: 'beyond-elastic-limit', pass: false,
        summary: '挂 ' + state.n + ' 个钩码时 F = ' + F.toFixed(2) + ' N、x = ' + (x * 100).toFixed(1) + ' cm，已超过弹性限度（n ≤ ' + ELASTIC_N + '，x ≤ 5.0 cm）：F/x ≈ ' + k.toFixed(1) + ' N/m 偏离 ' + K + ' N/m，F 与 x 不再成正比，胡克定律不成立。',
        details: details };
      return { code: 'hooke-ok', pass: true,
        summary: 'F = kx 成立：n=' + state.n + ' 时 F = ' + F.toFixed(2) + ' N、x = ' + (x * 100).toFixed(1) + ' cm，k = F/x = ' + k.toFixed(1) + ' N/m，弹性限度内 k 恒定。',
        details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'n', label: '钩码个数 n', unit: '个', digits: 0, value: function (st) { return st.n; } },
      { key: 'ext', label: '形变量 x', unit: 'cm', digits: 2, value: function (st) { return extension(st.n) * 100; } }
    ],
    graph: { x: { stateKey: 'ext' }, y: { metricId: 'spring.force' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, force: force, extension: extension, mass: mass, stiffness: stiffness, K: K, NMAX: NMAX, ELASTIC_N: ELASTIC_N };
});