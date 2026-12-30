/* slices/wl-resistivity.js — 物理·导体电阻率的测量（WL-13，人教版必修第三册 第十一章第3节）接入统一内核
 * 组成：definition（v2）+ runner（选电阻丝材料/长度/直径/测量误差档→算横截面积 S=πd²/4、伏安法电阻 R、电阻率 ρ=RS/L→领域闭环）+ view。
 * 模型：S = πd²/4；R = ρ₀L/S；测量偏大比例 δ 使 R测 = R(1+δ)、ρ测 = ρ₀(1+δ)、相对误差 = δ×100%。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlResistivity = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var PI = Math.PI, LS = [0.20, 0.40, 0.60], DS = [0.20, 0.30, 0.40, 0.60], ERRS = [0, 0.02, 0.10];
  var MATS = { nichrome: 1.1e-6, constantan: 4.9e-7, manganin: 4.4e-7 };
  var MAT_LABEL = { nichrome: '镍铬合金（ρ₀=1.1×10⁻⁶ Ω·m）', constantan: '康铜（ρ₀=4.9×10⁻⁷ Ω·m）', manganin: '锰铜（ρ₀=4.4×10⁻⁷ Ω·m）' };
  var ERR_LABEL = { 0: '0%（理想测量）', '0.02': '2%（正常测量误差）', '0.1': '10%（直径/长度测量误差偏大）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function area(d) { return PI * Math.pow(d * 1e-3, 2) / 4; }
  function resistance(mat, L, d) { return MATS[mat] * L / area(d); }
  function measuredR(mat, L, d, err) { return resistance(mat, L, d) * (1 + err); }
  function measuredRho(mat, L, d, err) { return measuredR(mat, L, d, err) * area(d) / L; }
  function relError(err) { return err * 100; }
  function valid(st) {
    return Object.prototype.hasOwnProperty.call(MATS, st.mat) && LS.indexOf(st.L) >= 0 && DS.indexOf(st.d) >= 0 && ERRS.indexOf(st.err) >= 0;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-resistivity',
    title: '测量金属丝的电阻率（螺旋测微器测直径·伏安法测电阻）', subject: 'WL',
    unitRef: 'WL-13 · 必修第三册 第十一章 第3节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '横截面积 S = πd²/4；电阻 R = ρL/S；伏安法测出 R 后反求电阻率 ρ = RS/L（S 用 mm²、d 用 mm、L 用 m）',
      reference: '人教版物理必修第三册 第十一章第3节《导体电阻率的测量》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'electro-resistivity', version: 'electro-resistivity-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-resistivity-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '用毫米刻度尺测金属丝长度 L、螺旋测微器测直径 d，用伏安法测电阻 R，再由 ρ = RS/L（S=πd²/4）求出电阻率并与材料标准值比较。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测电阻 R（Ω）或电阻率 ρ（μΩ·m）、横截面积 S（mm²），写出依据（S=πd²/4、R=ρL/S）。' },
      { id: 'operate', phase: 'operate', title: '选材料、长度、直径与误差档', instruction: '选电阻丝材料（镍铬合金/康铜/锰铜）、长度 L（0.20/0.40/0.60 m）、直径 d（0.20/0.30/0.40/0.60 mm）与测量误差档（0% / 2% / 10%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录横截面积 S、电阻 R、电阻率 ρ 与相对误差；可换直径或长度再测一组看 ρ 是否变。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：电阻率 ρ 是材料本身的属性，与 L、d 无关；误差 ≤5% 时可认为测出了该材料的电阻率，10% 时偏差过大不能作为结果。' }
    ],
    state: { mat: 'nichrome', L: 0.40, d: 0.40, err: 0, set: false },
    readings: [
      { metricId: 'wire.area', label: '横截面积 S', unit: 'mm²', digits: 4, predictable: true, tolerance: { absolute: 0.002 } },
      { metricId: 'wire.R', label: '电阻 R（伏安法测得）', unit: 'Ω', digits: 3, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'wire.rho', label: '电阻率 ρ', unit: 'μΩ·m', digits: 3, predictable: true, tolerance: { relative: 0.08 } },
      { metricId: 'wire.relError', label: '相对误差 |ρ测−ρ₀|/ρ₀', unit: '%', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'wire/set-material', label: '电阻丝材料 mat（nichrome 镍铬合金 / constantan 康铜 / manganin 锰铜）' },
      { action: 'wire/set-length', label: '金属丝长度 L（0.20 / 0.40 / 0.60 m）', unit: 'm' },
      { action: 'wire/set-diameter', label: '金属丝直径 d（0.20 / 0.30 / 0.40 / 0.60 mm）', unit: 'mm' },
      { action: 'wire/set-error', label: '测量误差档 err（0 / 0.02 / 0.10）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究粗细均匀、温度不变的金属丝；电阻按 R=ρL/S 理想计算，不模拟接触电阻与电表内阻造成的系统误差',
      '材料、长度、直径与误差档均取离散档位；误差用统一偏大比例 δ 表示（0/2%/10%）',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选电阻丝材料、长度、直径或误差档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '材料、长度、直径或误差档不在允许范围内。' }] });
      var S = area(state.d), R = measuredR(state.mat, state.L, state.d, state.err), rho = measuredRho(state.mat, state.L, state.d, state.err);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'wire.area', value: S * 1e6, unit: 'mm²' },
        { id: 'wire.R', value: R, unit: 'Ω' },
        { id: 'wire.rho', value: rho * 1e6, unit: 'μΩ·m' },
        { id: 'wire.relError', value: relError(state.err), unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'wire/set-material':
          if (typeof p.mat !== 'string' || !Object.prototype.hasOwnProperty.call(MATS, p.mat)) fail('电阻丝材料 mat 只允许 nichrome / constantan / manganin');
          state.mat = p.mat; state.set = true; return state;
        case 'wire/set-length':
          if (!isNum(p.L) || LS.indexOf(p.L) < 0) fail('金属丝长度 L 只允许 0.20 / 0.40 / 0.60 m');
          state.L = p.L; state.set = true; return state;
        case 'wire/set-diameter':
          if (!isNum(p.d) || DS.indexOf(p.d) < 0) fail('金属丝直径 d 只允许 0.20 / 0.30 / 0.40 / 0.60 mm');
          state.d = p.d; state.set = true; return state;
        case 'wire/set-error':
          if (!isNum(p.err) || ERRS.indexOf(p.err) < 0) fail('测量误差档 err 只允许 0 / 0.02 / 0.10');
          state.err = p.err; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var S = area(state.d) * 1e6, R = measuredR(state.mat, state.L, state.d, state.err), rho = measuredRho(state.mat, state.L, state.d, state.err) * 1e6;
      var rho0 = MATS[state.mat] * 1e6, re = relError(state.err);
      var details = { mat: state.mat, L: state.L, d: state.d, err: state.err, area_mm2: +S.toFixed(4), R: +R.toFixed(3), rho: +rho.toFixed(3), rho0: +rho0.toFixed(3), relErrorPct: +re.toFixed(2) };
      if (re <= 5) return { code: 'resistivity-ok', pass: true,
        summary: 'S = πd²/4 = ' + S.toFixed(4) + ' mm²，R = ' + R.toFixed(3) + ' Ω，ρ = RS/L = ' + rho.toFixed(3) + ' μΩ·m（' + rho.toFixed(3) + '×10⁻⁶ Ω·m），与 ' + MAT_LABEL[state.mat] + ' 标准值相对误差 ' + re.toFixed(1) + '% ≤ 5%：在误差允许范围内测出了该金属丝的电阻率。', details: details };
      return { code: 'resistivity-deviation', pass: false,
        summary: 'S = πd²/4 = ' + S.toFixed(4) + ' mm²，R = ' + R.toFixed(3) + ' Ω，ρ测 = RS/L = ' + rho.toFixed(3) + ' μΩ·m，与标准值 ' + rho0.toFixed(3) + ' μΩ·m 相对误差 ' + re.toFixed(2) + '% > 5%：直径或长度测量误差过大，不能作为电阻率测量结果，应重新测量 d、L 与 R。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'mat', label: '电阻丝材料', value: function (st) { return MAT_LABEL[st.mat] || st.mat; } },
      { key: 'L', label: '长度 L', unit: 'm', digits: 2, value: function (st) { return st.L; } },
      { key: 'd', label: '直径 d', unit: 'mm', digits: 2, value: function (st) { return st.d; } },
      { key: 'err', label: '测量误差档', value: function (st) { return ERR_LABEL[String(st.err)] || st.err; } }
    ],
    graph: { x: { stateKey: 'd' }, y: { metricId: 'wire.R' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, area: area, resistance: resistance, measuredR: measuredR, measuredRho: measuredRho, relError: relError,
    MATS: MATS, MAT_LABEL: MAT_LABEL, LS: LS, DS: DS, ERRS: ERRS };
});
