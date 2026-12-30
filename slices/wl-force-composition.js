/* slices/wl-force-composition.js — 物理·两个互成角度的力的合成（WL-06，人教版必修第一册 第三章第4节）接入统一内核
 * 组成：definition（v2）+ runner（选夹角 θ→算合力与方向→领域闭环）+ view。
 * 模型：两个共点力 F1=3.0 N、F2=4.0 N，夹角 θ 取 0°/30°/60°/90°/120°/180°；合力 F=√(F1²+F2²+2F1F2cosθ)。
 * 教学反例：θ≠0° 时合力 F 小于代数和 F1+F2=7.0 N（force.scalarSum 作对照），合力不能直接相加。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlForceComposition = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var F1 = 3.0, F2 = 4.0, THETAS = [0, 30, 60, 90, 120, 180];
  function fail(m) { throw new TypeError(m); }
  function resultant(f1, f2, deg) { return Math.sqrt(f1 * f1 + f2 * f2 + 2 * f1 * f2 * Math.cos(deg * Math.PI / 180)); }
  function alphaDeg(f1, f2, deg) { var r = deg * Math.PI / 180; return Math.atan2(f2 * Math.sin(r), f1 + f2 * Math.cos(r)) * 180 / Math.PI; }
  function valid(st) { return THETAS.indexOf(st.theta) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-force-composition',
    title: '两个互成角度的力的合成（平行四边形定则）', subject: 'WL',
    unitRef: 'WL-06 · 必修第一册 第三章 第4节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: 'F = √(F1² + F2² + 2·F1·F2·cosθ)；tanα = F2·sinθ / (F1 + F2·cosθ)；|F1−F2| ≤ F ≤ F1+F2',
      reference: '人教版物理必修第一册 第三章第4节《力的合成和分解》学生实验“探究两个互成角度的力的合成”；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-force-composition', version: 'mechanics-force-composition-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-force-composition-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: 'F1=3.0 N、F2=4.0 N 两个共点力夹角为 θ，求它们的合力 F 与方向（与 F1 的夹角 α）。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测合力 F（N）或方向 α（°），写出依据（余弦定理 / 平行四边形定则 / 特殊角勾股）。' },
      { id: 'operate', phase: 'operate', title: '选夹角', instruction: '在 0°/30°/60°/90°/120°/180° 中选一个夹角 θ。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录合力 F、方向 α 与两分力代数和（错误做法对照）。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明合力范围 |F1−F2| ≤ F ≤ F1+F2，以及为什么合力一般小于代数和。' }
    ],
    state: { theta: 90, chosen: false },
    readings: [
      { metricId: 'force.resultant', label: '合力 F', unit: 'N', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'force.alpha', label: '合力与 F1 的夹角 α', unit: '°', digits: 1, predictable: true, tolerance: { absolute: 1.5 } },
      { metricId: 'force.scalarSum', label: '两分力代数和（错误做法对照）', unit: 'N', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'force/set-theta', label: '选两分力夹角 θ（0/30/60/90/120/180°）', unit: '°' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化共点力：F1=3.0 N、F2=4.0 N 恒定，忽略测量误差与力的大小读数误差',
      '只演示两力合成（余弦定理），多力合成与正交分解未包含；θ 只开放 6 个典型角',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.chosen) return Object.assign(base, { status: 'not-chosen', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_chosen', severity: 'info', message: '还没选夹角：先选两分力夹角 θ。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-angle', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_angle', severity: 'error', message: '夹角不在允许列表：' + THETAS.join('/') + '°。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'force.resultant', value: resultant(F1, F2, state.theta), unit: 'N' },
        { id: 'force.alpha', value: alphaDeg(F1, F2, state.theta), unit: '°' },
        { id: 'force.scalarSum', value: F1 + F2, unit: 'N' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'force/set-theta':
          if (!Number.isInteger(p.theta)) fail('夹角 θ 必须是整数（度）');
          if (THETAS.indexOf(p.theta) < 0) fail('夹角只允许 0 / 30 / 60 / 90 / 120 / 180°');
          state.theta = p.theta; state.chosen = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环：按夹角区间给不同结论（同向/反向/直角/一般角），并说明与代数和的差别 */
    closure: function (state) {
      if (!state.chosen) return { code: 'not-chosen', pass: false, summary: '尚未选夹角，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-angle', pass: false, summary: '夹角不合法，无法判定。', details: {} };
      var F = resultant(F1, F2, state.theta), al = alphaDeg(F1, F2, state.theta);
      var details = { F: +F.toFixed(3), alpha: +al.toFixed(2), theta: state.theta, F1: F1, F2: F2, scalarSum: F1 + F2 };
      if (state.theta === 0) return { code: 'same-direction', pass: true,
        summary: '两力同向：F = F1 + F2 = ' + F.toFixed(2) + ' N，合力最大。', details: details };
      if (state.theta === 180) return { code: 'opposite-direction', pass: true,
        summary: '两力反向：F = |F1 − F2| = ' + F.toFixed(2) + ' N，合力最小。', details: details };
      if (state.theta === 90) return { code: 'right-angle', pass: true,
        summary: '两力垂直：F = √(F1² + F2²) = ' + F.toFixed(2) + ' N（勾股定理），比代数和 ' + (F1 + F2).toFixed(1) + ' N 小。', details: details };
      return { code: 'parallelogram', pass: true,
        summary: 'θ=' + state.theta + '°：由余弦定理 F = √(F1²+F2²+2F1F2cosθ) = ' + F.toFixed(2) + ' N，方向与 F1 夹角 α=' + al.toFixed(1) + '°；合力小于代数和 ' + (F1 + F2).toFixed(1) + ' N。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'theta', label: '两分力夹角 θ', unit: '°', digits: 0, value: function (st) { return st.theta; } },
      { key: 'chosenTxt', label: '所选夹角', value: function (st) { return st.chosen ? st.theta + '°' : '未选夹角'; } }
    ],
    graph: { x: { stateKey: 'theta' }, y: { metricId: 'force.resultant' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, resultant: resultant, alphaDeg: alphaDeg, F1: F1, F2: F2, THETAS: THETAS };
});