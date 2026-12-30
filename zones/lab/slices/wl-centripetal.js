/* slices/wl-centripetal.js — 物理·探究向心力大小的表达式（WL-10，人教版必修第二册 第六章第2节）接入统一内核
 * 组成：definition（v2）+ runner（选质量/半径/角速度与研究关系→算向心力 F=mω²r→领域闭环）+ view。
 * 模型：F = mω²r、v = ωr、a = ω²r；m∈{0.05,0.10,0.20} kg、r∈{0.10,0.20,0.30} m、ω∈{2,4,6} rad/s。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlCentripetal = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var MS = [0.05, 0.10, 0.20], RS = [0.10, 0.20, 0.30], OS = [2, 4, 6];
  var FOCUS = ['omega-squared', 'radius-linear', 'mass-linear'];
  var FOCUS_LABEL = { 'omega-squared': 'F 与 ω 的关系（ω²）', 'radius-linear': 'F 与 r 的关系（正比）', 'mass-linear': 'F 与 m 的关系（正比）' };
  function fail(m) { throw new TypeError(m); }
  function force(m, r, w) { return m * w * w * r; }
  function vlin(r, w) { return w * r; }
  function accel(r, w) { return w * w * r; }
  function valid(st) { return MS.indexOf(st.m) >= 0 && RS.indexOf(st.r) >= 0 && OS.indexOf(st.omega) >= 0 && FOCUS.indexOf(st.focus) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-centripetal',
    title: '探究向心力大小的表达式（向心力演示器）', subject: 'WL',
    unitRef: 'WL-10 · 必修第二册 第六章 第2节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '向心力 F = mω²r = mv²/r；线速度 v = ωr；向心加速度 a = ω²r；控制变量：m、r 一定时 F∝ω²，ω、m 一定时 F∝r，ω、r 一定时 F∝m',
      reference: '人教版物理必修第二册 第六章第2节《向心力》探究实验；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-centripetal', version: 'mechanics-centripetal-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-centripetal-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '小球在水平面内做匀速圆周运动；判断向心力 F 与质量 m、半径 r、角速度 ω 的关系（控制变量法）。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测向心力 F（N）或线速度 v（m/s），写出依据（F=mω²r、v=ωr）。' },
      { id: 'operate', phase: 'operate', title: '选 m、r、ω 与研究关系', instruction: '选质量 m（0.05/0.10/0.20 kg）、半径 r（0.10/0.20/0.30 m）、角速度 ω（2/4/6 rad/s）与研究关系 focus。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录向心力 F、线速度 v 与向心加速度 a。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明控制变量结论：ω 加倍 F 变为 4 倍（F∝ω²）；r 或 m 加倍 F 加倍（正比），综合得 F = mω²r。' }
    ],
    state: { m: 0.10, r: 0.20, omega: 4, focus: 'omega-squared', set: false },
    readings: [
      { metricId: 'circ.force', label: '向心力 F', unit: 'N', digits: 2, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'circ.v', label: '线速度 v', unit: 'm·s⁻¹', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'circ.accel', label: '向心加速度 a', unit: 'm·s⁻²', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'circ/set-mass', label: '质量 m（0.05 / 0.10 / 0.20 kg）', unit: 'kg' },
      { action: 'circ/set-radius', label: '半径 r（0.10 / 0.20 / 0.30 m）', unit: 'm' },
      { action: 'circ/set-omega', label: '角速度 ω（2 / 4 / 6 rad/s）', unit: 'rad·s⁻¹' },
      { action: 'circ/set-focus', label: '研究关系 focus（omega-squared / radius-linear / mass-linear）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '向心力演示器简化为质点模型，忽略摩擦与绳子/挡板质量；ω 取离散档位 2/4/6 rad/s',
      '只做水平面匀速圆周运动，不涉及竖直面圆周运动或非匀速圆周运动',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选 m、r、ω 中任一项。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '质量/半径/角速度或研究关系不在允许档位内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'circ.force', value: force(state.m, state.r, state.omega), unit: 'N' },
        { id: 'circ.v', value: vlin(state.r, state.omega), unit: 'm/s' },
        { id: 'circ.accel', value: accel(state.r, state.omega), unit: 'm/s^2' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'circ/set-mass':
          if (MS.indexOf(p.m) < 0) fail('质量 m 只允许 0.05 / 0.10 / 0.20 kg');
          state.m = p.m; state.set = true; return state;
        case 'circ/set-radius':
          if (RS.indexOf(p.r) < 0) fail('半径 r 只允许 0.10 / 0.20 / 0.30 m');
          state.r = p.r; state.set = true; return state;
        case 'circ/set-omega':
          if (!Number.isInteger(p.omega)) fail('角速度 ω 必须是整数');
          if (OS.indexOf(p.omega) < 0) fail('角速度 ω 只允许 2 / 4 / 6 rad/s');
          state.omega = p.omega; state.set = true; return state;
        case 'circ/set-focus':
          if (FOCUS.indexOf(p.focus) < 0) fail('研究关系 focus 只允许 omega-squared / radius-linear / mass-linear');
          state.focus = p.focus; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var F = force(state.m, state.r, state.omega);
      var details = { m: state.m, r: state.r, omega: state.omega, focus: state.focus, F: +F.toFixed(2), v: +vlin(state.r, state.omega).toFixed(2), a: +accel(state.r, state.omega).toFixed(1) };
      if (state.focus === 'radius-linear') return { code: 'radius-linear', pass: true,
        summary: '控制 m、ω 不变：半径 r 加倍时向心力 F 加倍（F = mω²r ∝ r）；当前 m=' + state.m + ' kg、r=' + state.r + ' m、ω=' + state.omega + ' rad/s → F = ' + F.toFixed(2) + ' N。', details: details };
      if (state.focus === 'mass-linear') return { code: 'mass-linear', pass: true,
        summary: '控制 r、ω 不变：质量 m 加倍时向心力 F 加倍（F = mω²r ∝ m）；当前 m=' + state.m + ' kg、r=' + state.r + ' m、ω=' + state.omega + ' rad/s → F = ' + F.toFixed(2) + ' N。', details: details };
      return { code: 'omega-squared', pass: true,
        summary: '控制 m、r 不变：角速度 ω 加倍时向心力 F 变为 4 倍（F = mω²r ∝ ω²）；当前 m=' + state.m + ' kg、r=' + state.r + ' m、ω=' + state.omega + ' rad/s → F = ' + F.toFixed(2) + ' N。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'm', label: '质量 m', unit: 'kg', digits: 2, value: function (st) { return st.m; } },
      { key: 'r', label: '半径 r', unit: 'm', digits: 2, value: function (st) { return st.r; } },
      { key: 'omega', label: '角速度 ω', unit: 'rad·s⁻¹', value: function (st) { return st.omega; } },
      { key: 'focus', label: '研究关系', value: function (st) { return FOCUS_LABEL[st.focus] || st.focus; } }
    ],
    graph: { x: { stateKey: 'omega' }, y: { metricId: 'circ.force' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, force: force, vlin: vlin, accel: accel, MS: MS, RS: RS, OS: OS, FOCUS: FOCUS };
});