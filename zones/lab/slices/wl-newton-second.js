/* slices/wl-newton-second.js — 物理·探究加速度与力、质量的关系（WL-07，人教版必修第一册 第四章第2节）接入统一内核
 * 组成：definition（v2）+ runner（选拉力 F、质量 m→算加速度 a→领域闭环）+ view。
 * 模型：a = F / m（理想化，无摩擦无阻力）；F 允许 0/0.2/0.4/0.6/0.8/1.0/1.2 N，m 允许 0.5/1.0/2.0 kg。
 * 分支：F=0 → no-force（不产生加速度，pass=false）；否则 newton-second（a=F/m）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlNewtonSecond = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var FORCES = [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2], MASSES = [0.5, 1.0, 2.0];
  function fail(m) { throw new TypeError(m); }
  function accel(F, m) { return F / m; }
  function valid(st) { return FORCES.indexOf(st.F) >= 0 && MASSES.indexOf(st.m) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-newton-second',
    title: '探究加速度与力、质量的关系（a = F/m）', subject: 'WL',
    unitRef: 'WL-07 · 必修第一册 第四章 第2节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '牛顿第二定律 a = F/m（F 为合外力，单位 N；m 单位 kg；a 单位 m/s²）；控制变量：m 一定时 a∝F，F 一定时 a∝1/m',
      reference: '人教版物理必修第一册 第四章第2节《实验：探究加速度与力、质量的关系》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-newton-second', version: 'mechanics-newton-second-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-newton-second-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '小车受水平拉力 F、总质量 m，探究加速度 a 与 F、m 的关系。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测加速度 a（m/s²），写出依据（a=F/m、控制变量）。' },
      { id: 'operate', phase: 'operate', title: '设拉力·设质量', instruction: '选拉力 F（0–1.2 N，步长 0.2）与小车总质量 m（0.5/1.0/2.0 kg）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录加速度 a、拉力 F 与质量 m。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明质量一定时 a 与 F 成正比、拉力一定时 a 与 m 成反比。' }
    ],
    state: { F: 0.8, m: 1.0, set: false },
    readings: [
      { metricId: 'newton.accel', label: '加速度 a', unit: 'm·s⁻²', digits: 3, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'newton.force', label: '拉力 F', unit: 'N', digits: 1, predictable: false },
      { metricId: 'newton.mass', label: '小车总质量 m', unit: 'kg', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'newton/set-force', label: '设拉力 F（0–1.2 N，步长 0.2）', unit: 'N' },
      { action: 'newton/set-mass', label: '设小车总质量 m（0.5 / 1.0 / 2.0）', unit: 'kg' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化：忽略摩擦与阻力、拉力即合外力；真实实验需平衡摩擦力且钩码质量远小于小车质量',
      'F、m 只开放离散档位（0–1.2 N 步长 0.2；0.5/1.0/2.0 kg），不做图像斜率逐点拟合',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先设拉力 F 或小车质量 m。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_set', severity: 'error', message: 'F 或 m 不在允许档位内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'newton.accel', value: accel(state.F, state.m), unit: 'm·s⁻²' },
        { id: 'newton.force', value: state.F, unit: 'N' },
        { id: 'newton.mass', value: state.m, unit: 'kg' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'newton/set-force':
          if (FORCES.indexOf(p.F) < 0) fail('拉力 F 只允许 0 / 0.2 / 0.4 / 0.6 / 0.8 / 1.0 / 1.2 N');
          state.F = p.F; state.set = true; return state;
        case 'newton/set-mass':
          if (MASSES.indexOf(p.m) < 0) fail('小车总质量 m 只允许 0.5 / 1.0 / 2.0 kg');
          state.m = p.m; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设定参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-set', pass: false, summary: 'F 或 m 不合法，无法判定。', details: {} };
      var a = accel(state.F, state.m);
      var details = { F: state.F, m: state.m, a: +a.toFixed(4) };
      if (state.F === 0) return { code: 'no-force', pass: false,
        summary: '拉力 F=0：a=0，小车保持静止或匀速直线运动——没有合外力就没有加速度。', details: details };
      return { code: 'newton-second', pass: true,
        summary: 'a = F/m = ' + state.F + ' / ' + state.m + ' = ' + a.toFixed(2) + ' m/s²：m 一定时 a∝F，F 一定时 a∝1/m（控制变量）。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'fm', label: '拉力 F', unit: 'N', digits: 1, value: function (st) { return st.F; } },
      { key: 'mk', label: '质量 m', unit: 'kg', digits: 1, value: function (st) { return st.m; } }
    ],
    graph: { x: { stateKey: 'mk' }, y: { metricId: 'newton.accel' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, accel: accel, FORCES: FORCES, MASSES: MASSES };
});