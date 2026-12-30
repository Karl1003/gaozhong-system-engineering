/* slices/wl-emf-internal.js — 物理·电池电动势和内阻的测量（WL-15，人教版必修第三册 第十二章第4节）接入统一内核
 * 组成：definition（v2）+ runner（选内阻档/外电阻档/电压表误差档→算干路电流 I、路端电压 U、外电路功率 P→多组 (I,U) 最小二乘拟合闭环）+ view。
 * 模型：E=1.50 V 干电池，闭合电路欧姆定律 I = E/(R+r)，路端电压 U = E − Ir；电压表读数 U测 = U(1+δ)；
 * 由多组 (I, U测) 作 U-I 图（最小二乘）：纵截距为电动势测量值 E测，斜率绝对值为内阻测量值 r测。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlEmfInternal = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var E0 = 1.5, RS = [0.5, 1.0, 2.0], LOADS = [1.0, 2.0, 5.0, 10.0], ERRS = [0, 0.03, 0.12];
  var ERR_LABEL = { 0: '0%（理想电压表）', '0.03': '3%（正常校准误差）', '0.12': '12%（未校准偏差偏大）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function current(r, R) { return E0 / (R + r); }
  function terminalVoltage(r, R) { return E0 - current(r, R) * r; }
  function measuredU(r, R, err) { return terminalVoltage(r, R) * (1 + err); }
  function power(r, R) { return terminalVoltage(r, R) * current(r, R); }
  function fitLine(points) {
    if (!points || points.length < 2) return null;
    var n = points.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (var i = 0; i < n; i++) { sx += points[i].I; sy += points[i].U; sxx += points[i].I * points[i].I; sxy += points[i].I * points[i].U; }
    var den = n * sxx - sx * sx;
    if (Math.abs(den) < 1e-12) return null;
    var slope = (n * sxy - sx * sy) / den, intercept = (sy - slope * sx) / n;
    return { E: intercept, r: -slope, n: n };
  }
  function valid(st) { return RS.indexOf(st.r) >= 0 && LOADS.indexOf(st.R) >= 0 && ERRS.indexOf(st.err) >= 0; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-emf-internal',
    title: '测量电池的电动势和内阻（改变外电阻·U-I 图像法）', subject: 'WL',
    unitRef: 'WL-15 · 必修第三册 第十二章 第4节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '闭合电路欧姆定律 I = E/(R+r)，路端电压 U = E − Ir；改变外电阻 R 测多组 (I, U)，作 U-I 图像：纵截距 = E，斜率绝对值 = r',
      reference: '人教版物理必修第三册 第十二章第4节《实验：电池电动势和内阻的测量》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'electro-emf-internal', version: 'electro-emf-internal-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-emf-internal-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '电源电动势约 1.5 V、有内阻 r；改变外电阻 R 得到多组电流表读数 I 与电压表读数 U，由 U = E − Ir 作 U-I 图求电动势 E 与内阻 r。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测电流 I（A）或路端电压 U（V），写出依据（I=E/(R+r)、U=E−Ir）。' },
      { id: 'operate', phase: 'operate', title: '选内阻档、外电阻档与误差档', instruction: '选电源内阻档 r（0.5/1.0/2.0 Ω）、外电阻档 R（1.0/2.0/5.0/10.0 Ω）与电压表误差档（0% / 3% / 12%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录电流 I、路端电压 U、外电路功率 P；换一个外电阻 R 再测一组，至少两组不同工作点才能拟合 E 与 r。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：U-I 图线是直线，纵截距为 E、斜率绝对值为 r；误差 ≤5% 时测得电动势与内阻，12% 时 U 读数系统偏大导致 E测、r测 均偏大，不能作为测量结果。' }
    ],
    state: { r: 1.0, R: 2.0, err: 0, set: false },
    readings: [
      { metricId: 'circuit.I', label: '电流表示数 I', unit: 'A', digits: 3, predictable: true, tolerance: { absolute: 0.02 } },
      { metricId: 'circuit.U', label: '电压表示数 U（路端电压）', unit: 'V', digits: 3, predictable: true, tolerance: { absolute: 0.03 } },
      { metricId: 'circuit.P', label: '外电路功率 P=UI', unit: 'W', digits: 3, predictable: false }
    ],
    controls: [
      { action: 'emf/set-r', label: '电源内阻档 r（0.5 / 1.0 / 2.0 Ω）', unit: 'Ω' },
      { action: 'emf/set-load', label: '外电阻档 R（1.0 / 2.0 / 5.0 / 10.0 Ω）', unit: 'Ω' },
      { action: 'emf/set-error', label: '电压表误差档 err（0 / 0.03 / 0.12）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只模拟干电池（E=1.50 V）的理想电源模型与单回路，不模拟电表接线方式（电压表分流/电流表分压）的电路级误差',
      '内阻、外电阻与误差档取离散档位；电压表误差用统一比例 δ 使读数偏大（0/3%/12%）',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选内阻档、外电阻档或误差档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '内阻档、外电阻档或误差档不在允许范围内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'circuit.I', value: current(state.r, state.R), unit: 'A' },
        { id: 'circuit.U', value: measuredU(state.r, state.R, state.err), unit: 'V' },
        { id: 'circuit.P', value: power(state.r, state.R), unit: 'W' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'emf/set-r':
          if (!isNum(p.r) || RS.indexOf(p.r) < 0) fail('电源内阻档 r 只允许 0.5 / 1.0 / 2.0 Ω');
          state.r = p.r; state.set = true; return state;
        case 'emf/set-load':
          if (!isNum(p.R) || LOADS.indexOf(p.R) < 0) fail('外电阻档 R 只允许 1.0 / 2.0 / 5.0 / 10.0 Ω');
          state.R = p.R; state.set = true; return state;
        case 'emf/set-error':
          if (!isNum(p.err) || ERRS.indexOf(p.err) < 0) fail('电压表误差档 err 只允许 0 / 0.03 / 0.12');
          state.err = p.err; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var pts = obs.map(function (o) { var st = o.snapshot.state; return { I: current(st.r, st.R), U: measuredU(st.r, st.R, st.err) }; });
      var details = { r: state.r, R: state.R, err: state.err, observations: obs.length, points: pts.length };
      if (pts.length < 2) return { code: 'single-point', pass: false, summary: '只有 ' + pts.length + ' 组 (I, U) 数据：至少需要 2 组不同外电阻的数据才能在 U-I 图上确定一条直线，同时求出 E 和 r。', details: details };
      var fit = fitLine(pts);
      if (!fit) return { code: 'insufficient-variation', pass: false, summary: '所有观测的电流 I 相同（外电阻没变）：同一个工作点只能得到 U=E−Ir 的一个方程，无法确定 E 和 r —— 应改变外电阻 R 多测几组。', details: details };
      var relE = Math.abs(fit.E - E0) / E0 * 100, relR = Math.abs(fit.r - state.r) / state.r * 100;
      details.I_last = +pts[pts.length - 1].I.toFixed(3); details.U_last = +pts[pts.length - 1].U.toFixed(3);
      details.Efit = +fit.E.toFixed(3); details.rfit = +fit.r.toFixed(3); details.relE = +relE.toFixed(2); details.relR = +relR.toFixed(2);
      if (relE <= 5 && relR <= 5) return { code: 'emf-internal-ok', pass: true,
        summary: '由 ' + fit.n + ' 组 (I, U) 数据作 U-I 图：纵截距 E测 = ' + fit.E.toFixed(3) + ' V（相对误差 ' + relE.toFixed(2) + '% ≤ 5%），斜率绝对值 r测 = ' + fit.r.toFixed(3) + ' Ω（相对误差 ' + relR.toFixed(2) + '% ≤ 5%）—— 测得电源电动势 E ≈ ' + E0.toFixed(2) + ' V、内阻 r ≈ ' + fit.r.toFixed(2) + ' Ω。', details: details };
      return { code: 'emf-internal-deviation', pass: false,
        summary: '由 ' + fit.n + ' 组 (I, U) 数据拟合得 E测 = ' + fit.E.toFixed(3) + ' V（相对误差 ' + relE.toFixed(2) + '%）、r测 = ' + fit.r.toFixed(3) + ' Ω（相对误差 ' + relR.toFixed(2) + '%），误差超过 5%：电压表读数偏大 ' + (state.err * 100).toFixed(0) + '%，使 E测、r测 均系统偏大，不能作为测量结果，应先校准电压表重测。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'r', label: '电源内阻档 r', unit: 'Ω', digits: 1, value: function (st) { return st.r; } },
      { key: 'R', label: '外电阻档 R', unit: 'Ω', digits: 1, value: function (st) { return st.R; } },
      { key: 'err', label: '电压表误差档', value: function (st) { return ERR_LABEL[String(st.err)] || st.err; } }
    ],
    graph: { x: { metricId: 'circuit.I' }, y: { metricId: 'circuit.U' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, current: current, terminalVoltage: terminalVoltage, measuredU: measuredU, power: power, fitLine: fitLine, E0: E0, RS: RS, LOADS: LOADS, ERRS: ERRS };
});
