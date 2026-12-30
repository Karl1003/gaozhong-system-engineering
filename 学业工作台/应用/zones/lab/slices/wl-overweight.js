/* slices/wl-overweight.js — 物理·超重与失重（WL-08，人教版必修第一册 第四章第6节）接入统一内核
 * 组成：definition（v2）+ runner（选电梯状态与加速度→算视重 N→领域闭环）+ view。
 * 模型：电梯内质量 m=50 kg 的人站在体重计上；向上加速/向下减速 N=m(g+a) 超重，向下加速 N=m(g−a) 失重，静止/匀速 N=mg；g=9.8 m/s²、a∈{0,1,2,3,4}。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlOverweight = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var M = 50, G = 9.8, ACCS = [0, 1, 2, 3, 4], MODES = ['rest', 'up-accel', 'down-accel'];
  var MODE_LABEL = { rest: '静止/匀速', 'up-accel': '向上加速', 'down-accel': '向下加速' };
  function fail(m) { throw new TypeError(m); }
  function effA(st) { return st.mode === 'rest' ? 0 : (st.mode === 'up-accel' ? st.a : -st.a); }   /* 取向上为正 */
  function apparent(st) { return M * (G + effA(st)); }
  function valid(st) { return MODES.indexOf(st.mode) >= 0 && ACCS.indexOf(st.a) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-overweight',
    title: '超重与失重（电梯里的视重）', subject: 'WL',
    unitRef: 'WL-08 · 必修第一册 第四章 第6节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '向上加速：N = m(g + a) > mg 超重；向下加速：N = m(g − a) < mg 失重；静止/匀速：N = mg；g=9.8 m/s²',
      reference: '人教版物理必修第一册 第四章第6节《超重和失重》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-overweight', version: 'mechanics-overweight-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-overweight-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '质量 m=50 kg 的人站在电梯体重计上，判断不同运动状态下视重 N 与实重 mg 的大小关系。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测体重计的示数 N（N），写出依据（N = m(g ± a)）。' },
      { id: 'operate', phase: 'operate', title: '选电梯状态与加速度', instruction: '选电梯状态（静止/匀速、向上加速、向下加速）与加速度大小 a（0–4 m/s²）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录视重 N、实重 mg 与净力 ma。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明超重/失重回不取决于速度方向而取决于加速度方向：加速上升与减速下降都是超重。' }
    ],
    state: { mode: 'up-accel', a: 2, set: false },
    readings: [
      { metricId: 'elevator.apparentWeight', label: '体重计示数 N（视重）', unit: 'N', digits: 1, predictable: true, tolerance: { absolute: 2 } },
      { metricId: 'elevator.realWeight', label: '实重 mg', unit: 'N', digits: 1, predictable: false },
      { metricId: 'elevator.netForce', label: '净力 ma（向上为正）', unit: 'N', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'elevator/set-mode', label: '电梯状态（rest / up-accel / down-accel）' },
      { action: 'elevator/set-a', label: '加速度大小 a（0–4，步长 1）', unit: 'm·s⁻²' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只做竖直方向直线加速情形；a 取整数档 0–4 m/s²，且 a<g（不含完全失重 a=g 的极端情形）',
      '忽略体重计自身质量与空气阻力；人的质量固定 50 kg',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设电梯状态：先选状态或加速度。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '电梯状态或加速度不在允许范围内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'elevator.apparentWeight', value: apparent(state), unit: 'N' },
        { id: 'elevator.realWeight', value: M * G, unit: 'N' },
        { id: 'elevator.netForce', value: M * effA(state), unit: 'N' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'elevator/set-mode':
          if (MODES.indexOf(p.mode) < 0) fail('电梯状态只允许 rest / up-accel / down-accel');
          state.mode = p.mode; state.set = true; return state;
        case 'elevator/set-a':
          if (!Number.isInteger(p.a)) fail('加速度 a 必须是整数');
          if (ACCS.indexOf(p.a) < 0) fail('加速度 a 只允许 0 / 1 / 2 / 3 / 4 m/s²');
          state.a = p.a; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设定电梯状态，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '电梯状态不合法，无法判定。', details: {} };
      var N = apparent(state), mg = M * G, w = effA(state);
      var details = { mode: state.mode, a: state.a, effA: w, N: +N.toFixed(1), mg: mg };
      if (w === 0) return { code: 'balanced', pass: true,
        summary: '静止或匀速：N = mg = ' + mg.toFixed(0) + ' N，不超重也不失重。', details: details };
      if (w > 0) return { code: 'overweight', pass: true,
        summary: '向上加速（a=' + state.a + ' m/s²，向上）：N = m(g+a) = ' + N.toFixed(0) + ' N > mg = ' + mg.toFixed(0) + ' N，超重。', details: details };
      return { code: 'weightless', pass: true,
        summary: '向下加速（a=' + state.a + ' m/s²，向下）：N = m(g−a) = ' + N.toFixed(0) + ' N < mg = ' + mg.toFixed(0) + ' N，失重（a<g，非完全失重）。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'mode', label: '电梯状态', value: function (st) { return MODE_LABEL[st.mode] || st.mode; } },
      { key: 'acc', label: '加速度（向上为正）', unit: 'm·s⁻²', digits: 1, value: function (st) { return effA(st); } }
    ],
    graph: { x: { stateKey: 'acc' }, y: { metricId: 'elevator.apparentWeight' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, apparent: apparent, effA: effA, M: M, G: G, ACCS: ACCS, MODES: MODES };
});