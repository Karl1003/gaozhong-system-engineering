/* slices/wl-projectile.js — 物理·探究平抛运动的特点（WL-09，人教版必修第二册 第五章第3节）接入统一内核
 * 组成：definition（v2）+ runner（选下落高度与初速度→算运动时间/射程/落地竖直分速度→领域闭环）+ view。
 * 模型：平抛 = 水平匀速 x=v0·t + 竖直自由落体 y=½gt²；t=√(2h/g)、x=v0·t、vy=g·t；g=10 m/s²；h∈{0.20,0.45,0.80,1.25,1.80} m、v0∈{0.5,1.0,1.5,2.0} m/s。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlProjectile = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var G = 10, HS = [0.20, 0.45, 0.80, 1.25, 1.80], V0S = [0.5, 1.0, 1.5, 2.0], CMP = ['freefall', 'none'];
  var CMP_LABEL = { freefall: '同时释放自由落体球对照', none: '只研究平抛' };
  function fail(m) { throw new TypeError(m); }
  function flightTime(h) { return Math.sqrt(2 * h / G); }
  function range(v0, h) { return v0 * flightTime(h); }
  function vy(h) { return G * flightTime(h); }
  function valid(st) { return HS.indexOf(st.h) >= 0 && V0S.indexOf(st.v0) >= 0 && CMP.indexOf(st.compare) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-projectile',
    title: '探究平抛运动的特点（频闪描迹）', subject: 'WL',
    unitRef: 'WL-09 · 必修第二册 第五章 第3节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '竖直：y = ½gt²（自由落体）；水平：x = v₀t（匀速）；运动时间 t = √(2h/g)，射程 x = v₀t，落地竖直分速度 vy = gt；g = 10 m/s²',
      reference: '人教版物理必修第二册 第五章第3节《实验：探究平抛运动的特点》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'mechanics-projectile', version: 'mechanics-projectile-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-projectile-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '小球以水平初速度 v0 从高度 h 抛出；判断落地时间由什么决定、水平射程由什么决定。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测运动时间 t（s）、水平射程 x（m）或落地竖直分速度 vy（m/s），写出依据（t=√(2h/g)、x=v0t、vy=gt）。' },
      { id: 'operate', phase: 'operate', title: '选高度与初速度', instruction: '选下落高度 h（0.20–1.80 m）与水平初速度 v0（0.5–2.0 m/s）；可选同时释放自由落体球对照。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录运动时间 t、水平射程 x、落地竖直分速度 vy 与水平分速度 vx。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：同一高度平抛球与自由落体球同时落地（竖直分运动是自由落体）；水平方向等时间间隔位移相等（匀速），射程随 v0 增大而增大。' }
    ],
    state: { h: 0.80, v0: 1.5, compare: 'freefall', set: false },
    readings: [
      { metricId: 'proj.t', label: '运动时间 t', unit: 's', digits: 3, predictable: true, tolerance: { absolute: 0.005 } },
      { metricId: 'proj.x', label: '水平射程 x', unit: 'm', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'proj.vy', label: '落地竖直分速度 vy', unit: 'm·s⁻¹', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'proj.vx', label: '水平分速度 vx（=v0）', unit: 'm·s⁻¹', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'proj/set-height', label: '下落高度 h（0.20 / 0.45 / 0.80 / 1.25 / 1.80 m）', unit: 'm' },
      { action: 'proj/set-v0', label: '水平初速度 v0（0.5 / 1.0 / 1.5 / 2.0 m/s）', unit: 'm·s⁻¹' },
      { action: 'proj/set-compare', label: '对照方式（freefall 同时释放自由落体球 / none 只研究平抛）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '忽略空气阻力；g 取 10 m/s²；高度与初速度只取离散档位',
      '只做同一高度水平抛出，不涉及斜抛或抛出点有初竖直速度的情形',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设高度或初速度：先选 h 或 v0。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '高度或初速度不在允许档位内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'proj.t', value: flightTime(state.h), unit: 's' },
        { id: 'proj.x', value: range(state.v0, state.h), unit: 'm' },
        { id: 'proj.vy', value: vy(state.h), unit: 'm/s' },
        { id: 'proj.vx', value: state.v0, unit: 'm/s' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'proj/set-height':
          if (HS.indexOf(p.h) < 0) fail('下落高度 h 只允许 0.20 / 0.45 / 0.80 / 1.25 / 1.80 m');
          state.h = p.h; state.set = true; return state;
        case 'proj/set-v0':
          if (V0S.indexOf(p.v0) < 0) fail('水平初速度 v0 只允许 0.5 / 1.0 / 1.5 / 2.0 m/s');
          state.v0 = p.v0; state.set = true; return state;
        case 'proj/set-compare':
          if (CMP.indexOf(p.mode) < 0) fail('对照方式只允许 freefall / none');
          state.compare = p.mode; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设下落高度或初速度，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '高度或初速度不合法，无法判定。', details: {} };
      var t = flightTime(state.h), x = range(state.v0, state.h), v = vy(state.h);
      var details = { h: state.h, v0: state.v0, compare: state.compare, t: +t.toFixed(3), x: +x.toFixed(3), vy: +v.toFixed(2) };
      if (state.compare === 'freefall') return { code: 'same-time', pass: true,
        summary: '同时释放：平抛球与自由落体球经 t = √(2h/g) = ' + t.toFixed(3) + ' s 同时落地（时间差 0），竖直下落高度同为 ' + state.h.toFixed(2) + ' m —— 平抛的竖直分运动是自由落体；水平射程 x = v₀t = ' + x.toFixed(3) + ' m。', details: details };
      return { code: 'projectile-ok', pass: true,
        summary: '平抛：t = √(2h/g) = ' + t.toFixed(3) + ' s，水平射程 x = v₀t = ' + x.toFixed(3) + ' m，落地竖直分速度 vy = gt = ' + v.toFixed(2) + ' m/s；等时间间隔水平位移相等（vx 恒为 ' + state.v0.toFixed(1) + ' m/s），竖直位移比 1∶3∶5。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'h', label: '下落高度 h', unit: 'm', digits: 2, value: function (st) { return st.h; } },
      { key: 'v0', label: '水平初速度 v0', unit: 'm·s⁻¹', digits: 2, value: function (st) { return st.v0; } },
      { key: 't', label: '运动时间 t', unit: 's', digits: 3, value: function (st) { return flightTime(st.h); } },
      { key: 'compare', label: '对照方式', value: function (st) { return CMP_LABEL[st.compare] || st.compare; } }
    ],
    graph: { x: { stateKey: 't' }, y: { metricId: 'proj.x' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, flightTime: flightTime, range: range, vy: vy, G: G, HS: HS, V0S: V0S, CMP: CMP };
});