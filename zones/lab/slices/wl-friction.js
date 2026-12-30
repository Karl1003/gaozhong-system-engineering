/* slices/wl-friction.js — 物理·探究滑动摩擦力的大小（WL-05，人教版必修第一册 第三章第2节）接入统一内核
 * 组成：definition（v2）+ runner（放木块校零→选接触面→改正压力→选拉动方式→算正压力/滑动摩擦力/示数→领域闭环）+ view。
 * 模型：砝码每个 0.05 kg（g=10 N/kg → 0.5 N），正压力 N = n×0.5 N（n=1..6）；动摩擦因数 μ：木板 0.40、玻璃 0.25、毛巾 0.60；滑动摩擦力 f = μN。
 * 匀速直线拉动时弹簧测力计示数 T = f；加速拉动时 T = f + 0.20 N（拉力与滑动摩擦力不平衡），不能把示数直接当摩擦力。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlFriction = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var M0 = 0.05, G = 10, NMAX = 6, ACCEL_EXTRA = 0.20;   /* 砝码质量 kg；g N/kg；砝码个数 1..6；加速拉动示数增量 N */
  var SURFACES = {
    wood: { label: '木块—木板', mu: 0.40 },
    glass: { label: '木块—玻璃', mu: 0.25 },
    towel: { label: '木块—毛巾', mu: 0.60 }
  };
  var PULLS = ['uniform', 'accelerating'];
  function fail(m) { throw new TypeError(m); }
  function normal(n) { return n * M0 * G; }                 /* 正压力 N（砝码重力），单位 N */
  function muOf(surface) { return Object.prototype.hasOwnProperty.call(SURFACES, surface) ? SURFACES[surface].mu : NaN; }
  function friction(state) { return muOf(state.surface) * normal(state.n); }   /* 滑动摩擦力 f = μN，单位 N */
  function scaleReading(state) {                            /* 弹簧测力计示数 T，单位 N */
    return state.pull === 'accelerating' ? friction(state) + ACCEL_EXTRA : friction(state);
  }
  function validNormal(n) { return Number.isInteger(n) && n >= 1 && n <= NMAX; }
  function validSurface(s) { return Object.prototype.hasOwnProperty.call(SURFACES, s); }
  function validPull(p) { return PULLS.indexOf(p) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-friction',
    title: '探究滑动摩擦力的大小（f = μN）', subject: 'WL',
    unitRef: 'WL-05 · 必修第一册 第三章 第2节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: 'f = μN（滑动摩擦力）；匀速直线拉动时弹簧测力计示数 T = f；正压力 N = n·m₀·g（m₀=0.05 kg，g=10 N/kg → 每个砝码 0.5 N）',
      reference: '人教版物理必修第一册 第三章第2节《摩擦力》“探究滑动摩擦力的大小”实验；册节与考点口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'friction-slide', version: 'friction-slide-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-friction-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '用弹簧测力计沿水平方向拉木块，使其在水平接触面上滑动，测滑动摩擦力 f，探究 f 与正压力 N、接触面粗糙程度的关系。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测某一条件下的正压力 N（N）、滑动摩擦力 f（N）或测力计示数 T（N），写出依据（f = μN 或 T = f）。' },
      { id: 'operate', phase: 'operate', title: '放木块校零·选条件', instruction: '放上木块并校零弹簧测力计；选择接触面（木板/玻璃/毛巾）、正压力（砝码个数 n=1–6）和拉动方式（匀速/加速）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录正压力 N、滑动摩擦力 f、测力计示数 T 与动摩擦因数 μ。' },
      { id: 'explain', phase: 'explain', title: '解释与结论', instruction: '说明为什么必须匀速直线拉动（T=f），以及滑动摩擦力 f=μN 与正压力 N、动摩擦因数 μ 的关系。' }
    ],
    state: { placed: false, surface: 'wood', n: 2, pull: 'uniform' },
    readings: [
      { metricId: 'friction.normal', label: '正压力 N', unit: 'N', digits: 2, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'friction.f', label: '滑动摩擦力 f = μN', unit: 'N', digits: 2, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'friction.scale', label: '测力计示数 T', unit: 'N', digits: 2, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'friction.mu', label: '动摩擦因数 μ（接触面给定）', unit: '', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'friction/place', label: '放上木块并校零弹簧测力计' },
      { action: 'friction/set-surface', label: '换接触面：木板 / 玻璃 / 毛巾（wood / glass / towel）' },
      { action: 'friction/set-normal', label: '改变正压力（加砝码 n = 1–6 个，每个 0.5 N）', unit: '个', values: [1, 2, 3, 4, 5, 6] },
      { action: 'friction/set-pull', label: '拉动方式：匀速直线 / 加速（uniform / accelerating）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化模型：砝码每个 0.05 kg、g 取 10 N·kg⁻¹（每个 0.5 N），正压力 N = 砝码重力；动摩擦因数取给定值（木板 0.40、玻璃 0.25、毛巾 0.60），不做静摩擦力与 μ 的测量',
      '只研究滑动摩擦力，不含静摩擦力与最大静摩擦力；加速拉动时示数按 T = f + 0.20 N 人为给定，只用于演示“不匀速拉动时示数 ≠ 滑动摩擦力”',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.placed) return Object.assign(base, { status: 'no-place', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'no_place', severity: 'info', message: '木块还没放上接触面、测力计未校零：先“放上木块并校零弹簧测力计”。' }] });
      if (!validSurface(state.surface)) return Object.assign(base, { status: 'bad-surface', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_surface', severity: 'error', message: '接触面只支持 wood（木板）/ glass（玻璃）/ towel（毛巾）。' }] });
      if (!validNormal(state.n)) return Object.assign(base, { status: 'bad-normal', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_normal', severity: 'error', message: '砝码个数不合法：需 1–' + NMAX + ' 个（整数）。' }] });
      if (!validPull(state.pull)) return Object.assign(base, { status: 'bad-pull', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_pull', severity: 'error', message: '拉动方式只支持 uniform（匀速）或 accelerating（加速）。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'friction.normal', value: normal(state.n), unit: 'N' },
        { id: 'friction.f', value: friction(state), unit: 'N' },
        { id: 'friction.scale', value: scaleReading(state), unit: 'N' },
        { id: 'friction.mu', value: muOf(state.surface), unit: '' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'friction/place':
          state.placed = true; return state;
        case 'friction/set-surface':
          if (!state.placed) fail('请先放上木块并校零弹簧测力计，再更换接触面');
          if (!validSurface(p.surface)) fail('接触面只支持 wood / glass / towel（木板 / 玻璃 / 毛巾）');
          state.surface = p.surface; return state;
        case 'friction/set-normal':
          if (!state.placed) fail('请先放上木块并校零弹簧测力计，再改变正压力');
          if (!Number.isInteger(p.n)) fail('砝码个数 n 必须是整数');
          if (p.n < 1 || p.n > NMAX) fail('砝码个数越界：1–' + NMAX + ' 个');
          state.n = p.n; return state;
        case 'friction/set-pull':
          if (!state.placed) fail('请先放上木块并校零弹簧测力计，再选择拉动方式');
          if (!validPull(p.pull)) fail('拉动方式只支持 uniform（匀速）或 accelerating（加速）');
          state.pull = p.pull; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环：匀速直线拉动时示数 T 才等于滑动摩擦力 f = μN；加速拉动示数偏大不能当 f */
    closure: function (state) {
      if (!state.placed) return { code: 'no-place', pass: false, summary: '尚未放上木块并校零弹簧测力计，无法判定。', details: {} };
      if (!validSurface(state.surface)) return { code: 'bad-surface', pass: false, summary: '接触面不合法（只支持 wood / glass / towel）。', details: {} };
      if (!validNormal(state.n)) return { code: 'bad-normal', pass: false, summary: '砝码个数不合法（需 1–' + NMAX + ' 个整数）。', details: {} };
      if (!validPull(state.pull)) return { code: 'bad-pull', pass: false, summary: '拉动方式不合法（只支持 uniform / accelerating）。', details: {} };
      var N = normal(state.n), f = friction(state), T = scaleReading(state), mu = muOf(state.surface);
      var details = { surface: state.surface, mu: mu, n: state.n, normal: +N.toFixed(3), friction: +f.toFixed(3), scale: +T.toFixed(3), pull: state.pull };
      if (state.pull !== 'uniform') return { code: 'non-uniform-pull', pass: false,
        summary: '加速拉动时拉力大于滑动摩擦力，测力计示数 T = ' + T.toFixed(2) + ' N 不等于滑动摩擦力 f = μN = ' + f.toFixed(2) + ' N；必须匀速直线拉动才有 T = f。',
        details: details };
      return { code: 'friction-ok', pass: true,
        summary: '匀速直线拉动：T = f；f = μN = ' + mu.toFixed(2) + ' × ' + N.toFixed(2) + ' N = ' + f.toFixed(2) + ' N，与示数一致（' + SURFACES[state.surface].label + '，μ=' + mu.toFixed(2) + '）。',
        details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'normal', label: '正压力 N', unit: 'N', digits: 2, value: function (st) { return normal(st.n); } },
      { key: 'surfaceName', label: '接触面', unit: '', value: function (st) { return validSurface(st.surface) ? SURFACES[st.surface].label : String(st.surface); } }
    ],
    graph: { x: { stateKey: 'normal' }, y: { metricId: 'friction.f' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, normal: normal, friction: friction, scaleReading: scaleReading, muOf: muOf, SURFACES: SURFACES, NMAX: NMAX };
});