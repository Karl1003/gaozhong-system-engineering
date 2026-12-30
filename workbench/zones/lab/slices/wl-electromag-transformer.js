/* slices/wl-electromag-transformer.js — 物理·变压器的电压比与能量守恒（WL-21，人教版选择性必修第二册 第三章第3节）接入统一内核
 * 组成：definition（v2）+ runner（选原线圈匝数/副线圈匝数/原线圈电压/负载电阻→算 U2、I2、I1、P1、P2→变压器关系闭环）+ view。
 * 模型：理想变压器 U1/U2 = n1/n2 → U2 = U1·n2/n1；副线圈 I2 = U2/R；原线圈 I1 = I2·n2/n1；
 *       能量守恒 P1 = U1·I1 = P2 = U2·I2。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlElectromagTransformer = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var N1S = [100, 200, 400], N2S = [50, 100, 200], U1S = [6, 12, 24], RS = [10, 20, 40];
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function u2Of(n1, n2, U1) { return U1 * n2 / n1; }
  function i2Of(n1, n2, U1, R) { return u2Of(n1, n2, U1) / R; }
  function i1Of(n1, n2, U1, R) { return i2Of(n1, n2, U1, R) * n2 / n1; }
  function p2Of(n1, n2, U1, R) { return u2Of(n1, n2, U1) * i2Of(n1, n2, U1, R); }
  function p1Of(n1, n2, U1, R) { return U1 * i1Of(n1, n2, U1, R); }
  function kindOf(n1, n2) { return n2 > n1 ? 'step-up' : (n2 < n1 ? 'step-down' : 'isolation'); }
  var KIND_LABEL = { 'step-up': '升压变压器', 'step-down': '降压变压器', isolation: '等匝（隔离）' };
  function valid(st) {
    return N1S.indexOf(st.n1) >= 0 && N2S.indexOf(st.n2) >= 0 && U1S.indexOf(st.U1) >= 0 && RS.indexOf(st.R) >= 0;
  }
  function varied(obs, key) {
    var seen = {};
    (obs || []).forEach(function (o) { seen[o.snapshot.state[key]] = true; });
    return Object.keys(seen).length > 1;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-electromag-transformer',
    title: '变压器电压比与能量守恒（理想变压器 U1/U2 = n1/n2）', subject: 'WL',
    unitRef: 'WL-21 · 选择性必修第二册 第三章 第3节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '理想变压器 U1/U2 = n1/n2 → U2 = U1·n2/n1；副线圈 I2 = U2/R；原线圈 I1 = I2·n2/n1（I1/I2 = n2/n1）；能量守恒 P1 = U1·I1 = P2 = U2·I2',
      reference: '人教版物理选择性必修第二册 第三章第3节《变压器》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'electromag-transformer', version: 'electromag-transformer-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-electromag-transformer-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '理想变压器原线圈匝数 n1、副线圈匝数 n2、原线圈电压 U1，副线圈接负载电阻 R；测副线圈电压 U2、副线圈电流 I2、原线圈电流 I1，验证 U1/U2 = n1/n2 与 P1 = P2（能量守恒）。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测副线圈电压 U2（V）、副线圈电流 I2（A）或原线圈电流 I1（A），写出依据（U2 = U1·n2/n1、I2 = U2/R、I1 = I2·n2/n1）。' },
      { id: 'operate', phase: 'operate', title: '选匝数、原线圈电压与负载电阻', instruction: '选原线圈匝数 n1（100/200/400）、副线圈匝数 n2（50/100/200）、原线圈电压 U1（6/12/24 V）与负载电阻 R（10/20/40 Ω）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录 U2、I2、I1、P2 与 P1；只改变 n2、n1、U1 或 R 中的一个再测一组，做控制变量对比。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：U2 与 n2、U1 成正比、与 n1 成反比（U1/U2 = n1/n2）；只改变负载 R 时 U2 不变、I2 随 R 变化，且 P1 = U1I1 = U2I2 = P2，理想变压器传递能量不损耗。' }
    ],
    state: { n1: 200, n2: 100, U1: 12, R: 20, set: false },
    readings: [
      { metricId: 'trans.U2', label: '副线圈电压 U2 = U1·n2/n1', unit: 'V', digits: 2, predictable: true, tolerance: { absolute: 0.15 } },
      { metricId: 'trans.I2', label: '副线圈电流 I2 = U2/R', unit: 'A', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'trans.I1', label: '原线圈电流 I1 = I2·n2/n1', unit: 'A', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'trans.P2', label: '副线圈输出功率 P2 = U2·I2', unit: 'W', digits: 2, predictable: false },
      { metricId: 'trans.P1', label: '原线圈输入功率 P1 = U1·I1', unit: 'W', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'trans/set-n1', label: '原线圈匝数 n1（100 / 200 / 400 匝）', unit: '匝' },
      { action: 'trans/set-n2', label: '副线圈匝数 n2（50 / 100 / 200 匝）', unit: '匝' },
      { action: 'trans/set-u1', label: '原线圈电压 U1（6 / 12 / 24 V）', unit: 'V' },
      { action: 'trans/set-load', label: '负载电阻 R（10 / 20 / 40 Ω）', unit: 'Ω' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究理想变压器（无漏磁、无铁损与铜损），U1/U2 = n1/n2 与 P1 = P2 严格成立；不模拟实际效率与温升',
      '匝数、电压与负载电阻均取离散档位；不计原线圈励磁电流与变压器自身阻抗',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选原/副线圈匝数、原线圈电压或负载电阻。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '原/副线圈匝数、原线圈电压或负载电阻不在允许范围内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'trans.U2', value: u2Of(state.n1, state.n2, state.U1), unit: 'V' },
        { id: 'trans.I2', value: i2Of(state.n1, state.n2, state.U1, state.R), unit: 'A' },
        { id: 'trans.I1', value: i1Of(state.n1, state.n2, state.U1, state.R), unit: 'A' },
        { id: 'trans.P2', value: p2Of(state.n1, state.n2, state.U1, state.R), unit: 'W' },
        { id: 'trans.P1', value: p1Of(state.n1, state.n2, state.U1, state.R), unit: 'W' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'trans/set-n1':
          if (!isNum(p.n1) || N1S.indexOf(p.n1) < 0) fail('原线圈匝数 n1 只允许 100 / 200 / 400 匝');
          state.n1 = p.n1; state.set = true; return state;
        case 'trans/set-n2':
          if (!isNum(p.n2) || N2S.indexOf(p.n2) < 0) fail('副线圈匝数 n2 只允许 50 / 100 / 200 匝');
          state.n2 = p.n2; state.set = true; return state;
        case 'trans/set-u1':
          if (!isNum(p.U1) || U1S.indexOf(p.U1) < 0) fail('原线圈电压 U1 只允许 6 / 12 / 24 V');
          state.U1 = p.U1; state.set = true; return state;
        case 'trans/set-load':
          if (!isNum(p.R) || RS.indexOf(p.R) < 0) fail('负载电阻 R 只允许 10 / 20 / 40 Ω');
          state.R = p.R; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var U2 = u2Of(state.n1, state.n2, state.U1), I2 = i2Of(state.n1, state.n2, state.U1, state.R), I1 = i1Of(state.n1, state.n2, state.U1, state.R);
      var P2 = p2Of(state.n1, state.n2, state.U1, state.R), P1 = p1Of(state.n1, state.n2, state.U1, state.R), kind = kindOf(state.n1, state.n2);
      var v = { n1: varied(obs, 'n1'), n2: varied(obs, 'n2'), U1: varied(obs, 'U1'), R: varied(obs, 'R') };
      var nVar = [v.n1, v.n2, v.U1, v.R].filter(Boolean).length;
      var details = { n1: state.n1, n2: state.n2, U1: state.U1, R: state.R, kind: kind, U2: +U2.toFixed(2), I2: +I2.toFixed(3), I1: +I1.toFixed(3), P1: +P1.toFixed(2), P2: +P2.toFixed(2),
        observations: obs.length, varied: v };
      if (!obs.length || nVar === 0) return { code: 'single-setting', pass: false,
        summary: '所有观测的原/副线圈匝数、原线圈电压与负载电阻都相同，未做控制变量对比，不能说明 U2 与 n1、n2、U1 的关系。', details: details };
      if (v.R && nVar === 1) return { code: 'load-current-only', pass: true,
        summary: '只改变负载电阻 R：U2 = U1·n2/n1 = ' + U2.toFixed(2) + ' V 不变，I2 = U2/R = ' + I2.toFixed(3) + ' A 随 R 变化，I1 = I2·n2/n1 = ' + I1.toFixed(3) + ' A；P1 = U1·I1 = ' + P1.toFixed(2) + ' W = P2 = U2·I2 = ' + P2.toFixed(2) + ' W，理想变压器输入功率等于输出功率（能量守恒）。', details: details };
      if (v.U1 && nVar === 1) return { code: 'u2-proportional-to-u1', pass: true,
        summary: '匝数不变，只改变原线圈电压 U1：U2 = U1·n2/n1 = ' + U2.toFixed(2) + ' V 随 U1 成正比变化（U1/U2 = n1/n2 = ' + state.n1 + '/' + state.n2 + '）；P1 = ' + P1.toFixed(2) + ' W = P2 = ' + P2.toFixed(2) + ' W。', details: details };
      if (v.n2 && nVar === 1) return { code: 'u2-proportional-to-n2', pass: true,
        summary: 'n1、U1 与 R 不变，只改变副线圈匝数 n2：U2 = U1·n2/n1 = ' + U2.toFixed(2) + ' V 随 n2 成正比变化；I1/I2 = n2/n1 = ' + state.n2 + '/' + state.n1 + '；P1 = ' + P1.toFixed(2) + ' W = P2 = ' + P2.toFixed(2) + ' W。', details: details };
      if (v.n1 && nVar === 1) return { code: 'u2-inversely-proportional-to-n1', pass: true,
        summary: 'n2、U1 与 R 不变，只改变原线圈匝数 n1：U2 = U1·n2/n1 = ' + U2.toFixed(2) + ' V 随 n1 成反比变化；I1/I2 = n2/n1 = ' + state.n2 + '/' + state.n1 + '；P1 = ' + P1.toFixed(2) + ' W = P2 = ' + P2.toFixed(2) + ' W。', details: details };
      if (nVar === 2 && v.n1 && v.n2) return { code: 'voltage-ratio-verified', pass: true,
        summary: 'U1 与 R 不变，同时改变 n1、n2：U1/U2 = ' + state.U1 + '/' + U2.toFixed(2) + ' = ' + (state.U1 / U2).toFixed(2) + ' = n1/n2 = ' + state.n1 + '/' + state.n2 + '（' + KIND_LABEL[kind] + '）；P1 = ' + P1.toFixed(2) + ' W = P2 = ' + P2.toFixed(2) + ' W。', details: details };
      return { code: 'transformer-relations-verified', pass: true,
        summary: '改变匝数、电压或负载中的多项：U1/U2 = ' + state.U1 + '/' + U2.toFixed(2) + ' = n1/n2 = ' + state.n1 + '/' + state.n2 + '（' + KIND_LABEL[kind] + '），I1/I2 = n2/n1，P1 = U1·I1 = ' + P1.toFixed(2) + ' W = P2 = U2·I2 = ' + P2.toFixed(2) + ' W —— 电压比、电流比与能量守恒同时成立。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'n1', label: '原线圈匝数 n1', unit: '匝', digits: 0, value: function (st) { return st.n1; } },
      { key: 'n2', label: '副线圈匝数 n2', unit: '匝', digits: 0, value: function (st) { return st.n2; } },
      { key: 'U1', label: '原线圈电压 U1', unit: 'V', digits: 0, value: function (st) { return st.U1; } },
      { key: 'R', label: '负载电阻 R', unit: 'Ω', digits: 0, value: function (st) { return st.R; } }
    ],
    graph: { x: { stateKey: 'n2' }, y: { metricId: 'trans.U2' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, u2Of: u2Of, i2Of: i2Of, i1Of: i1Of, p2Of: p2Of, p1Of: p1Of, kindOf: kindOf,
    N1S: N1S, N2S: N2S, U1S: U1S, RS: RS, KIND_LABEL: KIND_LABEL };
});
