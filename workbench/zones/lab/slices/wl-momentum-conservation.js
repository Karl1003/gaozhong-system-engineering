/* slices/wl-momentum-conservation.js — 物理·验证动量守恒定律（WL-16，人教版选择性必修第一册 第一章第4节）接入统一内核
 * 组成：definition（v2）+ runner（选滑块质量/碰前速度/碰撞类型/阻力误差档→算碰前碰后总动量→领域闭环）+ view。
 * 模型：气垫导轨滑块 A 以 v1 撞静止滑块 B；完全非弹性（粘合）：vA'=vB'=m1v1(1−f)/(m1+m2)；
 * 弹性碰撞：vA'=(m1−m2)/(m1+m2)·v1(1−f)，vB'=2m1/(m1+m2)·v1(1−f)；p前=m1v1，p后=m1vA'+m2vB'=m1v1(1−f)。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlMomentumConservation = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var M1S = [0.20, 0.30, 0.40], M2S = [0.10, 0.20, 0.40], V1S = [0.40, 0.60, 0.80], MODES = ['stick', 'elastic'], LOSSES = [0, 0.03, 0.10];
  var MODE_LABEL = { stick: '碰后粘合（完全非弹性）', elastic: '碰后分开（弹性碰撞）' };
  var LOSS_LABEL = { 0: '0%（理想气垫导轨）', '0.03': '3%（正常阻力误差）', '0.1': '10%（阻力异常偏大）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function before(m1, v1) { return m1 * v1; }
  function afterVelocities(m1, m2, v1, mode, loss) {
    var r = 1 - loss;
    if (mode === 'stick') { var v = m1 * v1 * r / (m1 + m2); return { va: v, vb: v }; }
    return { va: (m1 - m2) / (m1 + m2) * v1 * r, vb: 2 * m1 / (m1 + m2) * v1 * r };
  }
  function after(m1, m2, v1, mode, loss) { var v = afterVelocities(m1, m2, v1, mode, loss); return m1 * v.va + m2 * v.vb; }
  function valid(st) {
    return M1S.indexOf(st.m1) >= 0 && M2S.indexOf(st.m2) >= 0 && V1S.indexOf(st.v1) >= 0 && MODES.indexOf(st.mode) >= 0 && LOSSES.indexOf(st.loss) >= 0;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-momentum-conservation',
    title: '验证动量守恒定律（气垫导轨滑块碰撞）', subject: 'WL',
    unitRef: 'WL-16 · 选择性必修第一册 第一章 第4节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '滑块 A 以 v1 撞静止滑块 B：p前 = m1v1；粘合时 vA\'=vB\'=m1v1(1−f)/(m1+m2)；弹性碰撞时 vA\'=(m1−m2)/(m1+m2)·v1(1−f)、vB\'=2m1/(m1+m2)·v1(1−f)；p后 = m1vA\'+m2vB\'；f 为阻力损失比例',
      reference: '人教版物理选择性必修第一册 第一章第4节《实验：验证动量守恒定律》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-momentum', version: 'mechanics-momentum-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-momentum-conservation-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '气垫导轨上滑块 A（质量 m1）以速度 v1 撞静止滑块 B（质量 m2）；比较碰撞前总动量 p前 与碰撞后总动量 p后，验证动量守恒。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测 p前（kg·m/s）、p后、碰后速度 vA\' 或 vB\'，写出依据（p=mv、动量守恒）。' },
      { id: 'operate', phase: 'operate', title: '选质量、速度、碰撞类型与误差档', instruction: '选 m1（0.20/0.30/0.40 kg）、m2（0.10/0.20/0.40 kg）、v1（0.40/0.60/0.80 m/s）、碰撞类型（粘合/弹性）与阻力损失档（0% / 3% / 10%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录 p前、p后、vA\'、vB\' 与相对误差。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：误差在允许范围（≤5%）内 p前≈p后，碰撞过程总动量守恒；阻力损失 10% 时误差过大，不能据此验证守恒。' }
    ],
    state: { m1: 0.30, m2: 0.20, v1: 0.60, mode: 'stick', loss: 0, set: false },
    readings: [
      { metricId: 'momentum.before', label: '碰前总动量 p前', unit: 'kg·m·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'momentum.after', label: '碰后总动量 p后', unit: 'kg·m·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'momentum.va', label: '碰后滑块 A 速度 vA\'', unit: 'm·s⁻¹', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'momentum.vb', label: '碰后滑块 B 速度 vB\'', unit: 'm·s⁻¹', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'momentum.relError', label: '相对误差 (p前−p后)/p前', unit: '%', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'momentum/set-m1', label: '滑块 A 质量 m1（0.20 / 0.30 / 0.40 kg）', unit: 'kg' },
      { action: 'momentum/set-m2', label: '滑块 B 质量 m2（0.10 / 0.20 / 0.40 kg）', unit: 'kg' },
      { action: 'momentum/set-v1', label: '碰前速度 v1（0.40 / 0.60 / 0.80 m/s）', unit: 'm·s⁻¹' },
      { action: 'momentum/set-mode', label: '碰撞类型 mode（stick 粘合 / elastic 弹性）' },
      { action: 'momentum/set-loss', label: '阻力损失档 loss（0 / 0.03 / 0.10）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究一维正碰、滑块 B 初始静止，阻力用统一损失比例 f 表示（0/3%/10%），不建模具体气垫阻力分布',
      '质量与速度取离散档位；弹性碰撞按理想一维弹性碰撞公式缩放，不做恢复系数连续调节',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选质量、碰前速度、碰撞类型或阻力档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '质量、速度、碰撞类型或阻力档不在允许范围内。' }] });
      var p1 = before(state.m1, state.v1), v = afterVelocities(state.m1, state.m2, state.v1, state.mode, state.loss), p2 = state.m1 * v.va + state.m2 * v.vb;
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'momentum.before', value: p1, unit: 'kg·m/s' },
        { id: 'momentum.after', value: p2, unit: 'kg·m/s' },
        { id: 'momentum.va', value: v.va, unit: 'm/s' },
        { id: 'momentum.vb', value: v.vb, unit: 'm/s' },
        { id: 'momentum.relError', value: state.loss * 100, unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'momentum/set-m1':
          if (!isNum(p.m1) || M1S.indexOf(p.m1) < 0) fail('滑块 A 质量 m1 只允许 0.20 / 0.30 / 0.40 kg');
          state.m1 = p.m1; state.set = true; return state;
        case 'momentum/set-m2':
          if (!isNum(p.m2) || M2S.indexOf(p.m2) < 0) fail('滑块 B 质量 m2 只允许 0.10 / 0.20 / 0.40 kg');
          state.m2 = p.m2; state.set = true; return state;
        case 'momentum/set-v1':
          if (!isNum(p.v1) || V1S.indexOf(p.v1) < 0) fail('碰前速度 v1 只允许 0.40 / 0.60 / 0.80 m/s');
          state.v1 = p.v1; state.set = true; return state;
        case 'momentum/set-mode':
          if (MODES.indexOf(p.mode) < 0) fail('碰撞类型 mode 只允许 stick / elastic');
          state.mode = p.mode; state.set = true; return state;
        case 'momentum/set-loss':
          if (!isNum(p.loss) || LOSSES.indexOf(p.loss) < 0) fail('阻力损失档 loss 只允许 0 / 0.03 / 0.10');
          state.loss = p.loss; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var p1 = before(state.m1, state.v1), v = afterVelocities(state.m1, state.m2, state.v1, state.mode, state.loss), p2 = state.m1 * v.va + state.m2 * v.vb, f = state.loss;
      var details = { m1: state.m1, m2: state.m2, v1: state.v1, mode: state.mode, loss: state.loss, before: +p1.toFixed(3), after: +p2.toFixed(3), va: +v.va.toFixed(2), vb: +v.vb.toFixed(2), relErrorPct: +(f * 100).toFixed(1) };
      if (f <= 0.05) return { code: state.mode === 'stick' ? 'stick-ok' : 'elastic-ok', pass: true,
        summary: 'p前 = m1v1 = ' + p1.toFixed(3) + ' kg·m/s，p后 = m1vA\'+m2vB\' = ' + p2.toFixed(3) + ' kg·m/s（相对误差 ' + (f * 100).toFixed(0) + '% ≤ 5%）：在实验误差允许范围内，碰撞前后总动量守恒。', details: details };
      return { code: 'momentum-deviation', pass: false,
        summary: 'p前 = ' + p1.toFixed(3) + ' kg·m/s，p后 = ' + p2.toFixed(3) + ' kg·m/s：p后 比 p前 少 ' + (f * 100).toFixed(0) + '%（' + (p1 - p2).toFixed(3) + ' kg·m/s），误差超过 5% —— 阻力做功不可忽略或测量有误，不能据此验证动量守恒。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'm1', label: '滑块 A 质量 m1', unit: 'kg', digits: 2, value: function (st) { return st.m1; } },
      { key: 'm2', label: '滑块 B 质量 m2', unit: 'kg', digits: 2, value: function (st) { return st.m2; } },
      { key: 'v1', label: '碰前速度 v1', unit: 'm·s⁻¹', digits: 2, value: function (st) { return st.v1; } },
      { key: 'mode', label: '碰撞类型', value: function (st) { return MODE_LABEL[st.mode] || st.mode; } },
      { key: 'loss', label: '阻力损失档', value: function (st) { return LOSS_LABEL[String(st.loss)] || st.loss; } }
    ],
    graph: { x: { stateKey: 'v1' }, y: { metricId: 'momentum.before' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, before: before, afterVelocities: afterVelocities, after: after, M1S: M1S, M2S: M2S, V1S: V1S, MODES: MODES, LOSSES: LOSSES };
});
