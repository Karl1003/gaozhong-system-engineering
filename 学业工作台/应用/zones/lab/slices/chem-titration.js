/* slices/chem-titration.js — 化学中和滴定切片（接入统一内核）
 * 复用既有物理：lab-model.js 的 pHAt（酸在锥形瓶口径）经 pH↔pOH 镜像得到本实验口径（NaOH 在瓶、HCl 滴入），
 * lab-model-titration.js 的 run 给出等当点体积、反演浓度与带符号相对误差；画布与演示仍由 chem-titration.js 承担。
 * 待测浓度 c(NaOH) 是"未知量"：由演示页会话通过 runner.configure 注入（env），不写进持久化的会话状态。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../lab-model.js'), require('../lab-model-titration.js'));
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.chemTitration = factory(root.LabModel, root.LabModelTitration);
  }
})(typeof window !== 'undefined' ? window : this, function (LM, LMT) {
  'use strict';
  var C_HCL = 0.1000, V_NAOH = 20.00, V_MAX = 30, END_TOL = 0.03;
  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'demo-chem-titration',
    title: '强酸与强碱的中和滴定（0.1000 mol·L⁻¹ HCl 滴定 20.00 mL NaOH）', subject: 'HX',
    unitRef: 'HX-DEMO-TITRATION', contentStatus: 'demo-not-curriculum',
    sourceBasis: { formula: 'c(NaOH) = c(HCl)·V(HCl) / V(NaOH)；pH 由电荷平衡式计算（强酸强碱理想模型）', reference: '理想强酸强碱滴定；教材册次、节次与实验依据待学科负责人核定' },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'titration-ph', version: 'titration-ph-1.0.0' },
    persistence: { key: 'wb-lab-slice-chem-titration-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确问题', instruction: '待测 NaOH 浓度未知；用已知浓度的 HCl 滴定，由终点体积反算。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测加入一定体积 HCl 后的 pH（或溶液颜色），并写出依据。' },
      { id: 'operate', phase: 'operate', title: '操作滴定', instruction: '开始滴定，逐段加入 HCl；接近终点时改加半滴。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '记录当前体积下的 pH 与颜色；判定终点后再记录终点体积与反演浓度。' },
      { id: 'explain', phase: 'explain', title: '解释与误差分析', instruction: '引用数据说明终点判断与误差来源；仿真不替代真实滴定操作。' }
    ],
    state: { V: 0, started: false, finished: false },
    readings: [
      { metricId: 'titrant.volume', label: '已加入 HCl 体积', unit: 'mL', digits: 2, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'solution.pH', label: '溶液 pH', unit: '', digits: 2, predictable: true, tolerance: { absolute: 0.15 } },
      { metricId: 'solution.color', label: '溶液颜色（0 无色 / 1 红色）', unit: '', digits: 0, predictable: true },
      { metricId: 'endpoint.volume', label: '终点体积（判定终点后）', unit: 'mL', digits: 2, predictable: false },
      { metricId: 'analyte.concentration', label: '反演 c(NaOH)', unit: 'mol·L⁻¹', digits: 4, predictable: true }
    ],
    controls: [
      { action: 'titration/start', label: '开始滴定（记录初读数）' },
      { action: 'titration/add', label: '滴加 HCl', unit: 'mL' },
      { action: 'titration/finish', label: '判定终点·计算浓度' }
    ],
    actions: ['titration/sync'],
    completion: { minValidObservations: 3, requireExplanation: true, requirePrediction: true },
    limitations: ['强酸强碱理想模型，忽略活度系数、温度与体积变化对浓度的影响', '酚酞变色点按 pH 8.2 处理，与真实指示剂变色范围存在差异', '仿真读数无随机误差；真实滴定须估读到 0.01 mL 并控制半滴加入', '仿真结论须由真实实验或教材证据另行核验']
  };
  var env = { cNaOH: 0.1040 };
  function cA(e) { var v = (e && e.cNaOH) || env.cNaOH; return LM.pos(v, 'cNaOH'); }
  /* 演示口径 pH（NaOH 在瓶、HCl 滴入）= 14 − pHAt(酸在瓶口径)，与 chem-titration.js 的 pHAt 逐点一致 */
  function pHAt(V, e) { return 14 - LM.pHAt(cA(e), V_NAOH, C_HCL, V); }
  function colorAt(pH) { return pH < 8.2 ? 0 : 1; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function fail(m) { throw new TypeError(m); }
  function needStarted(s) { if (!s.started) fail('请先开始滴定并记录初读数'); if (s.finished) fail('已判定终点；如需继续请新建会话'); }
  var runner = {
    VERSION: definition.engine.version,
    configure: function (next) { if (!next || !(next.cNaOH > 0)) fail('cNaOH 必须为正数'); env.cNaOH = next.cNaOH; },
    run: function (state, e) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.started) return Object.assign(base, { status: 'not-started', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_started', severity: 'info', message: '尚未开始滴定，没有可记录的读数。' }] });
      if (!(state.V > 0)) return Object.assign(base, { status: 'empty', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'no_titrant', severity: 'info', message: '尚未加入 HCl，没有可记录的读数。' }] });
      var pH = pHAt(state.V, e);
      var metrics = [
        { id: 'titrant.volume', value: state.V, unit: 'mL' },
        { id: 'solution.pH', value: pH, unit: '', display: pH.toFixed(2) },
        { id: 'solution.color', value: colorAt(pH), unit: '', display: colorAt(pH) ? '红色' : '无色' }
      ];
      if (state.finished) {
        var r = LMT.run({ cAnalyte: cA(e), VAnalyte_mL: V_NAOH, cTitrant: C_HCL, indicator: 'phenolphthalein', VEnd_mL: state.V });
        metrics.push({ id: 'endpoint.volume', value: r.endPointV, unit: 'mL' });
        metrics.push({ id: 'analyte.concentration', value: r.cBack, unit: 'mol·L⁻¹' });
        metrics.push({ id: 'endpoint.signedRelErr', value: r.signedRelErr, unit: '' });
      }
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: metrics });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'titration/start':
          if (state.started) fail('滴定已经开始');
          state.started = true; state.V = 0; state.finished = false; return state;
        case 'titration/add':
          needStarted(state);
          if (!(p.dV > 0)) fail('滴加体积必须为正数');
          if (round2(state.V + p.dV) > V_MAX) fail('超过滴定管容量 ' + V_MAX + ' mL');
          state.V = round2(state.V + p.dV); return state;
        case 'titration/finish':
          needStarted(state);
          if (!(state.V > 0)) fail('尚未加入 HCl，不能判定终点');
          state.finished = true; return state;
        case 'titration/sync':
          if (typeof p.V !== 'number' || !isFinite(p.V) || p.V < 0 || p.V > V_MAX) fail('同步的体积非法');
          state.V = round2(p.V); state.started = !!p.started; state.finished = !!p.finished; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环判定：终点是否判在等当点附近（±0.03 mL，与演示页 verdict 口径一致） */
    closure: function (state, session, e) {
      var eqV = LM.eqVolume(cA(e), V_NAOH, C_HCL);
      if (!state.finished) return { code: 'unfinished', pass: false, summary: '尚未判定终点，滴定闭环未完成。', details: { V: state.V, eqV: eqV } };
      var r = LMT.run({ cAnalyte: cA(e), VAnalyte_mL: V_NAOH, cTitrant: C_HCL, indicator: 'phenolphthalein', VEnd_mL: state.V });
      var d = state.V - eqV, code = Math.abs(d) <= END_TOL ? 'endpoint-accurate' : d < 0 ? 'endpoint-early' : 'endpoint-late';
      var summary = code === 'endpoint-accurate' ? '终点已判在等当点附近（±0.03 mL）：红色恰好褪去，按 c(HCl)V(HCl)=c(NaOH)V(NaOH) 计算误差最小。'
        : code === 'endpoint-early' ? '终点提前：溶液仍显红色即停止，按当前读数计算会使结果偏低。'
        : '滴定过量：已超过等当点，按当前读数计算会使结果偏高，应重新滴定并控制半滴加入。';
      return { code: code, pass: code === 'endpoint-accurate', summary: summary,
        details: { V: state.V, eqV: +eqV.toFixed(2), cBack: r.cBack, signedRelErr: r.signedRelErr } };
    }
  };
  var view = {
    stateColumns: [{ key: 'V', label: '已加 HCl', unit: 'mL', digits: 2, value: function (st) { return st.V; } },
      { key: 'stage', label: '阶段', unit: '', value: function (st) { return st.finished ? '已判定终点' : st.started ? '滴定中' : '未开始'; } }],
    graph: { x: { stateKey: 'V' }, y: { metricId: 'solution.pH' } },
    tool: { id: 'graph', view: 'chemistry' }
  };
  return { definition: definition, runner: runner, view: view, pHAt: pHAt, C_HCL: C_HCL, V_NAOH: V_NAOH };
});
