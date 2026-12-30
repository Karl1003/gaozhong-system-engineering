/* slices/wl-optics-doubleslit.js — 物理·用双缝干涉测量光的波长（WL-19，人教版选择性必修第一册 第四章第3节）接入统一内核
 * 组成：definition（v2）+ runner（选单色光波长/双缝间距/屏距/测量误差档→算相邻亮纹间距 Δy、测得波长 λ、相对误差→领域闭环）+ view。
 * 模型：Δy = λL/d（λ 用 nm、L 用 m、d 用 mm 时，Δy(mm) = λ·L/d×10⁻³）；测量误差 δ 使 Δy测 = Δy(1+δ)、λ测 = Δy测·d/L = λ(1+δ)；
 *       λ = Δy·d/L 反求波长。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlOpticsDoubleSlit = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var LAMS = [650, 550, 450], DS = [0.10, 0.20, 0.30], DISTANCES = [0.50, 0.80, 1.00], ERRS = [0, 0.03, 0.12];
  var LAM_LABEL = { 650: '红光（λ₀=650 nm）', 550: '绿光（λ₀=550 nm）', 450: '蓝光（λ₀=450 nm）' };
  var ERR_LABEL = { 0: '0%（理想测量）', '0.03': '3%（正常测量误差）', '0.12': '12%（条纹间距读数偏差过大）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  /* 相邻亮纹间距（mm）：λ(nm)·L(m)/d(mm)×10⁻³ */
  function dy(lam, d, L) { return lam * L / d * 1e-3; }
  function measuredDy(lam, d, L, err) { return dy(lam, d, L) * (1 + err); }
  /* 由测得的条纹间距反求波长（nm）：Δy(mm)·d(mm)/L(m)×10³ */
  function measuredLambda(lam, d, L, err) { return measuredDy(lam, d, L, err) * d / L * 1000; }
  function relError(err) { return err * 100; }
  function valid(st) {
    return LAMS.indexOf(st.lam) >= 0 && DS.indexOf(st.d) >= 0 && DISTANCES.indexOf(st.L) >= 0 && ERRS.indexOf(st.err) >= 0;
  }
  function varied(obs, key) {
    var seen = {};
    (obs || []).forEach(function (o) { seen[o.snapshot.state[key]] = true; });
    return Object.keys(seen).length > 1;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-optics-doubleslit',
    title: '用双缝干涉测量光的波长（Δy = λL/d）', subject: 'WL',
    unitRef: 'WL-19 · 选择性必修第一册 第四章 第3节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '相邻亮条纹间距 Δy = λL/d；反求波长 λ = Δy·d/L（Δy 用 mm、d 用 mm、L 用 m 时，λ(nm) = Δy·d/L×10³）；测量误差 δ 使 Δy测 = Δy(1+δ)、λ测 = λ(1+δ)',
      reference: '人教版物理选择性必修第一册 第四章第3节《光的干涉》实验“用双缝干涉测量光的波长”；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'optics-doubleslit', version: 'optics-doubleslit-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-optics-doubleslit-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '双缝干涉条纹的相邻亮纹间距 Δy 与波长 λ、双缝间距 d、双缝到屏的距离 L 满足 Δy = λL/d；测出 Δy 后由 λ = Δy·d/L 求波长，并与已知单色光波长比较。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测相邻亮纹间距 Δy（mm）或测得波长 λ测（nm），写出依据（Δy = λL/d、λ = Δy·d/L）。' },
      { id: 'operate', phase: 'operate', title: '选波长、双缝间距、屏距与误差档', instruction: '选单色光波长 λ（650 红 / 550 绿 / 450 蓝 nm）、双缝间距 d（0.10/0.20/0.30 mm）、屏距 L（0.50/0.80/1.00 m）与测量误差档（0% / 3% / 12%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录 Δy测、λ测 与相对误差；再只改变 λ、d 或 L 中的一个测一组，看 Δy 与它们的关系。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：Δy 与波长 λ、屏距 L 成正比，与双缝间距 d 成反比；误差 ≤5% 时可认为测出了该单色光的波长，12% 偏差过大不能作为结果。' }
    ],
    state: { lam: 550, d: 0.20, L: 0.80, err: 0, set: false },
    readings: [
      { metricId: 'fringe.dy', label: '相邻亮条纹间距 Δy测', unit: 'mm', digits: 3, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'fringe.lambda', label: '测得波长 λ测 = Δy测·d/L', unit: 'nm', digits: 1, predictable: true, tolerance: { relative: 0.05 } },
      { metricId: 'fringe.relError', label: '相对误差 |λ测−λ₀|/λ₀', unit: '%', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'fringe/set-wavelength', label: '单色光波长 λ（650 红 / 550 绿 / 450 蓝 nm）', unit: 'nm' },
      { action: 'fringe/set-separation', label: '双缝间距 d（0.10 / 0.20 / 0.30 mm）', unit: 'mm' },
      { action: 'fringe/set-screen', label: '双缝到屏的距离 L（0.50 / 0.80 / 1.00 m）', unit: 'm' },
      { action: 'fringe/set-error', label: '测量误差档 err（0 / 0.03 / 0.12）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究双缝干涉的条纹间距公式 Δy = λL/d（理想单色光、屏上小角度近似），不模拟衍射包络与条纹亮度分布',
      '波长、双缝间距、屏距与误差档均取离散档位；测量误差用统一偏大比例 δ 表示（0/3%/12%）',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选单色光波长、双缝间距、屏距或误差档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '单色光波长、双缝间距、屏距或误差档不在允许范围内。' }] });
      var dyM = measuredDy(state.lam, state.d, state.L, state.err), lamM = measuredLambda(state.lam, state.d, state.L, state.err);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'fringe.dy', value: dyM, unit: 'mm' },
        { id: 'fringe.lambda', value: lamM, unit: 'nm' },
        { id: 'fringe.relError', value: relError(state.err), unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'fringe/set-wavelength':
          if (!isNum(p.lam) || LAMS.indexOf(p.lam) < 0) fail('单色光波长 λ 只允许 650 / 550 / 450 nm');
          state.lam = p.lam; state.set = true; return state;
        case 'fringe/set-separation':
          if (!isNum(p.d) || DS.indexOf(p.d) < 0) fail('双缝间距 d 只允许 0.10 / 0.20 / 0.30 mm');
          state.d = p.d; state.set = true; return state;
        case 'fringe/set-screen':
          if (!isNum(p.L) || DISTANCES.indexOf(p.L) < 0) fail('屏距 L 只允许 0.50 / 0.80 / 1.00 m');
          state.L = p.L; state.set = true; return state;
        case 'fringe/set-error':
          if (!isNum(p.err) || ERRS.indexOf(p.err) < 0) fail('测量误差档 err 只允许 0 / 0.03 / 0.12');
          state.err = p.err; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var dyM = measuredDy(state.lam, state.d, state.L, state.err), lamM = measuredLambda(state.lam, state.d, state.L, state.err), re = relError(state.err);
      var v = { wavelength: varied(obs, 'lam'), separation: varied(obs, 'd'), screen: varied(obs, 'L') };
      var nVar = [v.wavelength, v.separation, v.screen].filter(Boolean).length;
      var details = { lam: state.lam, d: state.d, L: state.L, err: state.err, dy_mm: +dyM.toFixed(3), lambda_nm: +lamM.toFixed(1), relErrorPct: +re.toFixed(2), observations: obs.length, varied: v };
      if (!obs.length || nVar === 0) return { code: 'single-setting', pass: false,
        summary: '所有观测的波长、双缝间距与屏距都相同，未做控制变量对比，不能说明条纹间距 Δy 与 λ、d、L 的关系。', details: details };
      if (re > 5) return { code: 'wavelength-deviation', pass: false,
        summary: 'Δy测 = ' + dyM.toFixed(3) + ' mm，由 λ = Δy·d/L 得 λ测 = ' + lamM.toFixed(1) + ' nm，与 ' + LAM_LABEL[state.lam] + ' 相对误差 ' + re.toFixed(1) + '% > 5%：条纹间距读数偏差过大，不能作为该单色光的波长测量结果，应重测 Δy。', details: details };
      if (nVar >= 2) return { code: 'fringe-relations-verified', pass: true,
        summary: '在控制变量的条件下改变 λ、d 或 L 中的多项：Δy测 = λL/d = ' + dyM.toFixed(3) + ' mm、λ测 = Δy测·d/L = ' + lamM.toFixed(1) + ' nm（相对误差 ' + re.toFixed(1) + '% ≤ 5%）—— Δy 与波长 λ、屏距 L 成正比，与双缝间距 d 成反比。', details: details };
      if (v.wavelength) return { code: 'dy-proportional-to-wavelength', pass: true,
        summary: '双缝间距 d 与屏距 L 不变，只换单色光：波长越大条纹间距越大（Δy ∝ λ），当前 ' + LAM_LABEL[state.lam] + '、Δy测 = ' + dyM.toFixed(3) + ' mm，λ测 = ' + lamM.toFixed(1) + ' nm（相对误差 ' + re.toFixed(1) + '% ≤ 5%）。', details: details };
      if (v.separation) return { code: 'dy-inversely-proportional-to-d', pass: true,
        summary: '波长 λ 与屏距 L 不变，只改变双缝间距 d：双缝间距越大条纹间距越小（Δy ∝ 1/d），当前 d=' + state.d + ' mm、Δy测 = ' + dyM.toFixed(3) + ' mm，λ测 = ' + lamM.toFixed(1) + ' nm（相对误差 ' + re.toFixed(1) + '% ≤ 5%）。', details: details };
      return { code: 'dy-proportional-to-L', pass: true,
        summary: '波长 λ 与双缝间距 d 不变，只改变屏距 L：屏距越大条纹间距越大（Δy ∝ L），当前 L=' + state.L + ' m、Δy测 = ' + dyM.toFixed(3) + ' mm，λ测 = ' + lamM.toFixed(1) + ' nm（相对误差 ' + re.toFixed(1) + '% ≤ 5%）。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'lam', label: '单色光波长 λ', unit: 'nm', digits: 0, value: function (st) { return st.lam; } },
      { key: 'lamName', label: '单色光', value: function (st) { return LAM_LABEL[st.lam] || st.lam; } },
      { key: 'd', label: '双缝间距 d', unit: 'mm', digits: 2, value: function (st) { return st.d; } },
      { key: 'L', label: '屏距 L', unit: 'm', digits: 2, value: function (st) { return st.L; } },
      { key: 'err', label: '测量误差档', value: function (st) { return ERR_LABEL[String(st.err)] || st.err; } }
    ],
    graph: { x: { stateKey: 'lam' }, y: { metricId: 'fringe.dy' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, dy: dy, measuredDy: measuredDy, measuredLambda: measuredLambda, relError: relError,
    LAMS: LAMS, DS: DS, DISTANCES: DISTANCES, ERRS: ERRS, LAM_LABEL: LAM_LABEL };
});
