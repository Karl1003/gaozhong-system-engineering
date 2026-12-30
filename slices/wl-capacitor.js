/* slices/wl-capacitor.js — 物理·电容器的电容（WL-12，人教版必修第三册 第十章第4节）接入统一内核
 * 组成：definition（v2）+ runner（选正对面积/板间距/电介质/电压→算电容 C=εrε0S/d、电荷量 Q=CU、板间场强 E=U/d→控制变量闭环）+ view。
 * 模型：平行板电容器 C = εr·ε0·S/d（ε0=8.854×10⁻¹² F/m），充电后 Q = C·U，板间匀强电场 E = U/d。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlCapacitor = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var EPS0 = 8.854e-12, SS = [0.005, 0.01, 0.02], DS = [0.001, 0.002, 0.004], US = [10, 20, 50];
  var DIELS = { air: 1, glass: 4, mica: 6 };
  var DIEL_LABEL = { air: '空气（εr=1）', glass: '玻璃（εr=4）', mica: '云母（εr=6）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function capacitance(S, d, diel) { return DIELS[diel] * EPS0 * S / d; }
  function charge(S, d, diel, U) { return capacitance(S, d, diel) * U; }
  function field(U, d) { return U / d; }
  function valid(st) {
    return SS.indexOf(st.S) >= 0 && DS.indexOf(st.d) >= 0 && Object.prototype.hasOwnProperty.call(DIELS, st.diel) && US.indexOf(st.U) >= 0;
  }
  function varied(obs, key) {
    var seen = {};
    (obs || []).forEach(function (o) { seen[o.snapshot.state[key]] = true; });
    return Object.keys(seen).length > 1;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-capacitor',
    title: '探究电容器的电容与结构的关系（平行板电容器）', subject: 'WL',
    unitRef: 'WL-12 · 必修第三册 第十章 第4节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '平行板电容器电容 C = εr·ε0·S/d（ε0 = 8.854×10⁻¹² F/m）；充电后电荷量 Q = C·U；板间匀强电场 E = U/d',
      reference: '人教版物理必修第三册 第十章第4节《电容器的电容》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'electro-capacitor', version: 'electro-capacitor-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-capacitor-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '平行板电容器充电后，用 C=Q/U 定义电容；用控制变量法改变正对面积 S、板间距 d、电介质 εr 与电压 U，看电容 C、电荷量 Q 与板间场强 E 怎样变化。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测电容 C（pF）或电荷量 Q（nC），写出依据（C=εrε0S/d、Q=CU）。' },
      { id: 'operate', phase: 'operate', title: '选结构参数与电压', instruction: '选正对面积 S（0.005/0.01/0.02 m²）、板间距 d（0.001/0.002/0.004 m）、电介质（空气/玻璃/云母）与电压 U（10/20/50 V）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录电容 C、电荷量 Q、板间场强 E；换一个参数再测一组，做控制变量对比。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：C 由 εr、S、d 决定，与所加电压 U 无关；Q 随 U 成正比增大；C = εrε0S/d 与 Q/U 一致。' }
    ],
    state: { S: 0.01, d: 0.002, diel: 'air', U: 20, set: false },
    readings: [
      { metricId: 'cap.C', label: '电容 C', unit: 'pF', digits: 2, predictable: true, tolerance: { absolute: 2 } },
      { metricId: 'cap.Q', label: '电荷量 Q', unit: 'nC', digits: 3, predictable: true, tolerance: { absolute: 0.15 } },
      { metricId: 'cap.E', label: '板间场强 E', unit: 'kV·m⁻¹', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'cap/set-area', label: '正对面积 S（0.005 / 0.01 / 0.02 m²）', unit: 'm²' },
      { action: 'cap/set-distance', label: '板间距 d（0.001 / 0.002 / 0.004 m）', unit: 'm' },
      { action: 'cap/set-dielectric', label: '电介质 diel（air 空气 / glass 玻璃 / mica 云母）' },
      { action: 'cap/set-voltage', label: '电压 U（10 / 20 / 50 V）', unit: 'V' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究平行板电容器的理想模型（忽略边缘效应），电介质取离散档（空气 εr=1 / 玻璃 4 / 云母 6）',
      '面积、板间距与电压取离散档位；不模拟击穿、漏电与充放电过程的瞬态电流',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选正对面积、板间距、电介质或电压。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '正对面积、板间距、电介质或电压不在允许范围内。' }] });
      var C = capacitance(state.S, state.d, state.diel), Q = charge(state.S, state.d, state.diel, state.U), E = field(state.U, state.d);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'cap.C', value: C * 1e12, unit: 'pF' },
        { id: 'cap.Q', value: Q * 1e9, unit: 'nC' },
        { id: 'cap.E', value: E / 1000, unit: 'kV/m' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'cap/set-area':
          if (!isNum(p.S) || SS.indexOf(p.S) < 0) fail('正对面积 S 只允许 0.005 / 0.01 / 0.02 m²');
          state.S = p.S; state.set = true; return state;
        case 'cap/set-distance':
          if (!isNum(p.d) || DS.indexOf(p.d) < 0) fail('板间距 d 只允许 0.001 / 0.002 / 0.004 m');
          state.d = p.d; state.set = true; return state;
        case 'cap/set-dielectric':
          if (typeof p.diel !== 'string' || !Object.prototype.hasOwnProperty.call(DIELS, p.diel)) fail('电介质 diel 只允许 air / glass / mica');
          state.diel = p.diel; state.set = true; return state;
        case 'cap/set-voltage':
          if (!isNum(p.U) || US.indexOf(p.U) < 0) fail('电压 U 只允许 10 / 20 / 50 V');
          state.U = p.U; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var area = varied(obs, 'S'), dist = varied(obs, 'd'), diel = varied(obs, 'diel'), volt = varied(obs, 'U');
      var C = capacitance(state.S, state.d, state.diel) * 1e12, Q = charge(state.S, state.d, state.diel, state.U) * 1e9, E = field(state.U, state.d) / 1000;
      var details = { S: state.S, d: state.d, diel: state.diel, U: state.U, C_pF: +C.toFixed(2), Q_nC: +Q.toFixed(3), E_kV_m: +E.toFixed(1),
        observations: obs.length, varied: { area: area, distance: dist, dielectric: diel, voltage: volt } };
      var structural = [area, dist, diel].filter(Boolean).length;
      if (!obs.length || (!area && !dist && !diel && !volt)) return { code: 'single-setting', pass: false,
        summary: '所有观测的电容器结构（S=' + state.S + ' m²、d=' + state.d + ' m、' + DIEL_LABEL[state.diel] + '）与电压 U 相同，尚未做控制变量操作，不能说明电容由什么决定。', details: details };
      if (structural >= 2) return { code: 'control-variables-verified', pass: true,
        summary: '在控制变量的条件下测得多组数据：C = εrε0S/d = ' + C.toFixed(2) + ' pF，Q = CU = ' + Q.toFixed(3) + ' nC，E = U/d = ' + E.toFixed(1) + ' kV/m —— 改变结构参数时 C 按决定式相应变化，且与电压 U 无关。', details: details };
      if (area) return { code: 'c-proportional-to-area', pass: true,
        summary: '板间距 d、电介质与电压不变，只改变正对面积 S：面积越大电容越大（C ∝ S），当前 S=' + state.S + ' m²、C = εrε0S/d = ' + C.toFixed(2) + ' pF。', details: details };
      if (dist) return { code: 'c-inversely-proportional-to-distance', pass: true,
        summary: '正对面积 S、电介质与电压不变，只改变板间距 d：间距越大电容越小（C ∝ 1/d），当前 d=' + state.d + ' m、C = εrε0S/d = ' + C.toFixed(2) + ' pF。', details: details };
      if (diel) return { code: 'c-proportional-to-dielectric', pass: true,
        summary: '正对面积 S、板间距 d 与电压不变，只换用电介质：εr 越大电容越大（C ∝ εr），当前 ' + DIEL_LABEL[state.diel] + '、C = εrε0S/d = ' + C.toFixed(2) + ' pF。', details: details };
      return { code: 'c-independent-of-voltage', pass: true,
        summary: '电容器结构不变（S=' + state.S + ' m²、d=' + state.d + ' m、' + DIEL_LABEL[state.diel] + '），只改变电压 U：C = ' + C.toFixed(2) + ' pF 不变，而 Q = CU 随 U 成正比增大 —— 电容是电容器本身的属性，与所加电压（电荷量）无关。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'S', label: '正对面积 S', unit: 'm²', digits: 3, value: function (st) { return st.S; } },
      { key: 'd', label: '板间距 d', unit: 'mm', digits: 1, value: function (st) { return +(st.d * 1000).toFixed(1); } },
      { key: 'diel', label: '电介质', value: function (st) { return DIEL_LABEL[st.diel] || st.diel; } },
      { key: 'U', label: '电压 U', unit: 'V', digits: 0, value: function (st) { return st.U; } }
    ],
    graph: { x: { stateKey: 'S' }, y: { metricId: 'cap.C' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, capacitance: capacitance, charge: charge, field: field,
    EPS0: EPS0, SS: SS, DS: DS, US: US, DIELS: DIELS, DIEL_LABEL: DIEL_LABEL };
});
