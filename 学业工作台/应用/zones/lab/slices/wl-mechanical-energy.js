/* slices/wl-mechanical-energy.js — 物理·验证机械能守恒定律（WL-11，人教版必修第二册 第八章第5节）接入统一内核
 * 组成：definition（v2）+ runner（选质量/下落高度/阻力损失→算 ΔEp 与 ΔEk→领域闭环）+ view。
 * 模型：重物由静止自由下落 h：ΔEp = mgh，v = √(2gh(1−f))，ΔEk = ½mv² = mgh(1−f)；f 为阻力做功损失比例；g=9.8 m/s²。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlMechanicalEnergy = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var G = 9.8, MS = [0.10, 0.20, 0.50], HS = [0.10, 0.20, 0.30, 0.40, 0.50], DRAGS = [0, 0.02, 0.10];
  var DRAG_LABEL = { 0: '0%（理想无阻力）', '0.02': '2%（正常阻力误差）', '0.1': '10%（阻力异常偏大）' };
  function fail(m) { throw new TypeError(m); }
  function deltaEp(m, h) { return m * G * h; }
  function deltaEk(m, h, f) { return m * G * h * (1 - f); }
  function speed(h, f) { return Math.sqrt(2 * G * h * (1 - f)); }
  function valid(st) { return MS.indexOf(st.m) >= 0 && HS.indexOf(st.h) >= 0 && DRAGS.indexOf(st.drag) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-mechanical-energy',
    title: '验证机械能守恒定律（重物自由下落）', subject: 'WL',
    unitRef: 'WL-11 · 必修第二册 第八章 第5节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '重物由静止下落 h：减少的重力势能 ΔEp = mgh；增加的动能 ΔEk = ½mv²；理想时 v = √(2gh)、ΔEk = ΔEp；有阻力时 ΔEk = mgh(1−f)（f 为阻力做功损失比例）',
      reference: '人教版物理必修第二册 第八章第5节《实验：验证机械能守恒定律》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-energy', version: 'mechanics-energy-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-mechanical-energy-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '重物（质量 m）由静止下落高度 h，经打点计时器测出速度 v；比较减少的重力势能 ΔEp 与增加的动能 ΔEk，验证机械能守恒。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测 ΔEp（J）、ΔEk（J）或速度 v（m/s），写出依据（ΔEp=mgh、ΔEk=½mv²、v=√(2gh)）。' },
      { id: 'operate', phase: 'operate', title: '选质量、高度与阻力档', instruction: '选质量 m（0.10/0.20/0.50 kg）、下落高度 h（0.10–0.50 m）与阻力损失档（0% / 2% / 10%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录 ΔEp、ΔEk、v 与相对误差。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：误差在允许范围（≤5%）内 ΔEp≈ΔEk，机械能守恒；阻力损失 10% 时误差过大，不能据此验证守恒，需检查阻力或数据。' }
    ],
    state: { m: 0.20, h: 0.30, drag: 0, set: false },
    readings: [
      { metricId: 'mech.deltaEp', label: '减少的重力势能 ΔEp', unit: 'J', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'mech.deltaEk', label: '增加的动能 ΔEk', unit: 'J', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'mech.v', label: '下落终点速度 v', unit: 'm·s⁻¹', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'mech.relError', label: '相对误差 (ΔEp−ΔEk)/ΔEp', unit: '%', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'mech/set-mass', label: '重物质量 m（0.10 / 0.20 / 0.50 kg）', unit: 'kg' },
      { action: 'mech/set-height', label: '下落高度 h（0.10 / 0.20 / 0.30 / 0.40 / 0.50 m）', unit: 'm' },
      { action: 'mech/set-drag', label: '阻力损失档 drag（0 / 0.02 / 0.10）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '重物由静止下落，忽略纸带与计时器摩擦的具体模型，只用阻力损失比例 f 表示（0/2%/10%）',
      'g 取 9.8 m/s²，高度取离散档位；不做打点瞬时速度的纸带逐点测量（另见 WL-01/02/03）',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选质量、高度或阻力档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '质量、高度或阻力档不在允许范围内。' }] });
      var ep = deltaEp(state.m, state.h), ek = deltaEk(state.m, state.h, state.drag);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'mech.deltaEp', value: ep, unit: 'J' },
        { id: 'mech.deltaEk', value: ek, unit: 'J' },
        { id: 'mech.v', value: speed(state.h, state.drag), unit: 'm/s' },
        { id: 'mech.relError', value: state.drag * 100, unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'mech/set-mass':
          if (MS.indexOf(p.m) < 0) fail('质量 m 只允许 0.10 / 0.20 / 0.50 kg');
          state.m = p.m; state.set = true; return state;
        case 'mech/set-height':
          if (HS.indexOf(p.h) < 0) fail('下落高度 h 只允许 0.10 / 0.20 / 0.30 / 0.40 / 0.50 m');
          state.h = p.h; state.set = true; return state;
        case 'mech/set-drag':
          if (DRAGS.indexOf(p.drag) < 0) fail('阻力损失档 drag 只允许 0 / 0.02 / 0.10');
          state.drag = p.drag; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var ep = deltaEp(state.m, state.h), ek = deltaEk(state.m, state.h, state.drag), f = state.drag;
      var details = { m: state.m, h: state.h, drag: state.drag, deltaEp: +ep.toFixed(3), deltaEk: +ek.toFixed(3), v: +speed(state.h, f).toFixed(2), relErrorPct: +(f * 100).toFixed(1) };
      if (f <= 0.05) return { code: 'energy-ok', pass: true,
        summary: 'ΔEp = mgh = ' + ep.toFixed(3) + ' J，ΔEk = ½mv² = ' + ek.toFixed(3) + ' J（相对误差 ' + (f * 100).toFixed(0) + '% ≤ 5%）：在实验误差允许范围内，减少的重力势能等于增加的动能，机械能守恒。', details: details };
      return { code: 'energy-deviation', pass: false,
        summary: 'ΔEp = ' + ep.toFixed(3) + ' J，ΔEk = ' + ek.toFixed(3) + ' J：ΔEk 比 ΔEp 少 ' + (f * 100).toFixed(0) + '%（' + (ep - ek).toFixed(3) + ' J），误差超过 5% —— 阻力做功不可忽略或纸带数据有误，不能据此验证机械能守恒。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'm', label: '重物质量 m', unit: 'kg', digits: 2, value: function (st) { return st.m; } },
      { key: 'h', label: '下落高度 h', unit: 'm', digits: 2, value: function (st) { return st.h; } },
      { key: 'drag', label: '阻力损失档', value: function (st) { return DRAG_LABEL[String(st.drag)] || st.drag; } }
    ],
    graph: { x: { stateKey: 'h' }, y: { metricId: 'mech.deltaEk' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, deltaEp: deltaEp, deltaEk: deltaEk, speed: speed, G: G, MS: MS, HS: HS, DRAGS: DRAGS };
});