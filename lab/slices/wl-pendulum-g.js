/* slices/wl-pendulum-g.js — 物理·用单摆测量重力加速度（WL-17，人教版选择性必修第一册 第二章第5节）接入统一内核
 * 组成：definition（v2）+ runner（选摆长/全振动次数/计时误差档→算周期与总时间→用 g=4π²L/T² 反求 g→领域闭环）+ view。
 * 模型：T = 2π√(L/g)，g₀=9.8 m/s²；实测周期 T_m = T(1+δ)，总时间 t = n·T_m，g测 = 4π²L/T_m² = g₀/(1+δ)²。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlPendulumG = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var G = 9.8, PI = Math.PI, LS = [0.50, 0.80, 1.00], NS = [20, 30, 40], ERRS = [0, 0.02, 0.10];
  var ERR_LABEL = { 0: '0%（理想计时）', '0.02': '2%（正常计时误差）', '0.1': '10%（计时/摆长误差偏大）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function period(L) { return 2 * PI * Math.sqrt(L / G); }
  function totalTime(L, n, err) { return n * period(L) * (1 + err); }
  function measuredG(L, n, err) { var Tm = totalTime(L, n, err) / n; return 4 * PI * PI * L / (Tm * Tm); }
  function relError(err) { return Math.abs(measuredG(1, 1, err) - G) / G * 100; }
  function valid(st) { return LS.indexOf(st.L) >= 0 && NS.indexOf(st.n) >= 0 && ERRS.indexOf(st.err) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-pendulum-g',
    title: '用单摆测量重力加速度', subject: 'WL',
    unitRef: 'WL-17 · 选择性必修第一册 第二章 第5节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '单摆周期 T = 2π√(L/g)；测 n 次全振动总时间 t，得 T测 = t/n；由 g = 4π²L/T测² 求重力加速度，g₀ = 9.8 m/s²',
      reference: '人教版物理选择性必修第一册 第二章第5节《实验：用单摆测量重力加速度》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-pendulum', version: 'mechanics-pendulum-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-pendulum-g-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '摆长为 L 的单摆做小角度摆动，用秒表测 n 次全振动的总时间 t，算出周期 T测=t/n，再由 g=4π²L/T测² 求重力加速度。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测周期 T（s）或测得重力加速度 g（m/s²），写出依据（T=2π√(L/g)、g=4π²L/T²）。' },
      { id: 'operate', phase: 'operate', title: '选摆长、次数与误差档', instruction: '选摆长 L（0.50/0.80/1.00 m）、全振动次数 n（20/30/40）与计时误差档（0% / 2% / 10%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录周期 T、总时间 t、测得 g 与相对误差。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：误差在允许范围（≤5%）内 g测≈9.80 m/s²，实验测得重力加速度；误差 10% 时偏差过大，不能作为测量结果，应检查计时或摆长测量。' }
    ],
    state: { L: 0.80, n: 30, err: 0, set: false },
    readings: [
      { metricId: 'pendulum.T', label: '单摆周期 T', unit: 's', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'pendulum.time', label: '全振动总时间 t', unit: 's', digits: 2, predictable: false },
      { metricId: 'pendulum.g', label: '测得重力加速度 g', unit: 'm·s⁻²', digits: 2, predictable: true, tolerance: { absolute: 0.10 } },
      { metricId: 'pendulum.relError', label: '相对误差 |g测−g₀|/g₀', unit: '%', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'pendulum/set-length', label: '摆长 L（0.50 / 0.80 / 1.00 m）', unit: 'm' },
      { action: 'pendulum/set-count', label: '全振动次数 n（20 / 30 / 40，整数）' },
      { action: 'pendulum/set-error', label: '计时误差档 err（0 / 0.02 / 0.10）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究小角度（<5°）单摆的简谐近似，T=2π√(L/g) 与摆角、摆球质量无关；不模拟大角度周期修正',
      '摆长与次数取离散档位，计时误差用统一比例 δ 表示（0/2%/10%）',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选摆长、全振动次数或误差档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '摆长、次数或误差档不在允许范围内。' }] });
      var T = period(state.L), t = totalTime(state.L, state.n, state.err), gm = measuredG(state.L, state.n, state.err);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'pendulum.T', value: T, unit: 's' },
        { id: 'pendulum.time', value: t, unit: 's' },
        { id: 'pendulum.g', value: gm, unit: 'm/s²' },
        { id: 'pendulum.relError', value: relError(state.err), unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'pendulum/set-length':
          if (!isNum(p.L) || LS.indexOf(p.L) < 0) fail('摆长 L 只允许 0.50 / 0.80 / 1.00 m');
          state.L = p.L; state.set = true; return state;
        case 'pendulum/set-count':
          if (!isNum(p.n) || Math.floor(p.n) !== p.n) fail('全振动次数 n 必须是整数');
          if (NS.indexOf(p.n) < 0) fail('全振动次数 n 只允许 20 / 30 / 40');
          state.n = p.n; state.set = true; return state;
        case 'pendulum/set-error':
          if (!isNum(p.err) || ERRS.indexOf(p.err) < 0) fail('计时误差档 err 只允许 0 / 0.02 / 0.10');
          state.err = p.err; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var T = period(state.L), t = totalTime(state.L, state.n, state.err), gm = measuredG(state.L, state.n, state.err), re = relError(state.err);
      var details = { L: state.L, n: state.n, err: state.err, T: +T.toFixed(3), time: +t.toFixed(2), g: +gm.toFixed(2), relErrorPct: +re.toFixed(2) };
      if (re <= 5) return { code: 'g-measured', pass: true,
        summary: 'T = 2π√(L/g) = ' + T.toFixed(3) + ' s，n = ' + state.n + ' 次全振动总时间 t = ' + t.toFixed(2) + ' s，g = 4π²L/T测² = ' + gm.toFixed(2) + ' m/s²（相对误差 ' + re.toFixed(2) + '% ≤ 5%）：在实验误差允许范围内测得重力加速度 g ≈ 9.80 m/s²。', details: details };
      return { code: 'g-deviation', pass: false,
        summary: 'T测 = t/n = ' + (t / state.n).toFixed(3) + ' s，g测 = 4π²L/T测² = ' + gm.toFixed(2) + ' m/s²（相对误差 ' + re.toFixed(2) + '% > 5%）：与 9.80 m/s² 偏差过大 —— 计时或摆长测量有误，不能作为测量结果。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'L', label: '摆长 L', unit: 'm', digits: 2, value: function (st) { return st.L; } },
      { key: 'n', label: '全振动次数 n', value: function (st) { return st.n; } },
      { key: 'err', label: '计时误差档', value: function (st) { return ERR_LABEL[String(st.err)] || st.err; } }
    ],
    graph: { x: { stateKey: 'L' }, y: { metricId: 'pendulum.T' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, period: period, totalTime: totalTime, measuredG: measuredG, relError: relError, G: G, LS: LS, NS: NS, ERRS: ERRS };
});
