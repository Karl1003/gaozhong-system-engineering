/* slices/wl-multimeter.js — 物理·练习使用多用电表（欧姆挡测电阻）（WL-14，人教版必修第三册 第十一章第5节）接入统一内核
 * 组成：definition（v2）+ runner（选倍率档/待测电阻/是否短接调零→算表头电流、指针偏转比例、欧姆表读数→指针区域闭环）+ view。
 * 模型：欧姆表 E=1.5 V，中值电阻 R中=150Ω×倍率；I = E/(R内+Rx)，指针偏转比例 f = I/Ig = R内/(R内+Rx)（满偏 f=1）；
 * 表盘读数×倍率 R测 = R中(1−f)/f；未短接调零时内阻偏大 25%，使测量值偏小约 20%。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlMultimeter = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var E_BAT = 1.5, MID = { x1: 150, x10: 1500, x100: 15000 }, ZERO_OFFSET = 0.25;
  var RXS = [15, 50, 150, 500, 1500, 5000, 15000];
  var RAN_LABEL = { x1: '×1（中值 150 Ω）', x10: '×10（中值 1.5 kΩ）', x100: '×100（中值 15 kΩ）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function rmid(range) { return MID[range]; }
  function effectiveMid(range, zeroed) { return MID[range] * (zeroed ? 1 : 1 + ZERO_OFFSET); }
  function fraction(range, Rx, zeroed) { var re = effectiveMid(range, zeroed); return re / (re + Rx); }
  function meterCurrent(range, Rx, zeroed) { return E_BAT / (effectiveMid(range, zeroed) + Rx) * 1000; }
  function reading(range, Rx, zeroed) { var f = fraction(range, Rx, zeroed); return MID[range] * (1 - f) / f; }
  function relError(range, Rx, zeroed) { return (reading(range, Rx, zeroed) - Rx) / Rx * 100; }
  function valid(st) { return Object.prototype.hasOwnProperty.call(MID, st.range) && RXS.indexOf(st.Rx) >= 0 && typeof st.zeroed === 'boolean'; }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-multimeter',
    title: '练习使用多用电表（欧姆挡测电阻：选倍率·短接调零·读数）', subject: 'WL',
    unitRef: 'WL-14 · 必修第三册 第十一章 第5节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '欧姆表内部电源 E=1.5 V：I = E/(R内+Rx)，指针偏转比例 f = I/Ig = R内/(R内+Rx)；表盘读数乘倍率 R测 = R中(1−f)/f，中值电阻 R中 = R内 = 150 Ω×倍率',
      reference: '人教版物理必修第三册 第十一章第5节《实验：练习使用多用电表》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'electro-multimeter', version: 'electro-multimeter-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-multimeter-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '用多用电表的欧姆挡测电阻：先选倍率档，把红黑表笔短接调零（指针指到满偏 0 Ω），再接待测电阻 Rx，由指针偏转读出 R测。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测表头电流 I（mA）、指针偏转比例 f=I/Ig 或电阻读数 R测（Ω），写出依据（I=E/(R内+Rx)、f=R内/(R内+Rx)）。' },
      { id: 'operate', phase: 'operate', title: '选倍率、待测电阻并调零', instruction: '选倍率（×1/×10/×100）与待测电阻 Rx（15–15000 Ω 档位），点“短接调零”；换倍率后必须重新调零。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录表头电流 I、指针偏转比例 f、电阻读数 R测与相对误差；换一个 Rx 或倍率再测一组看指针区域。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：指针落在刻度中央区域（0.2≤f≤0.8）时读数准确；偏转太小应换更大倍率，偏转太大应换更小倍率；未调零读数偏小约 20%，不可信。' }
    ],
    state: { range: 'x10', Rx: 1500, zeroed: false, set: false },
    readings: [
      { metricId: 'meter.I', label: '表头电流 I', unit: 'mA', digits: 3, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'meter.f', label: '指针偏转比例 f=I/Ig', unit: '倍（满偏=1）', digits: 3, predictable: true, tolerance: { absolute: 0.03 } },
      { metricId: 'meter.reading', label: '欧姆表电阻读数 R测', unit: 'Ω', digits: 0, predictable: true, tolerance: { absolute: 1, relative: 0.05 } },
      { metricId: 'meter.relError', label: '相对误差 (R测−Rx)/Rx', unit: '%', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'meter/set-range', label: '欧姆挡倍率 range（x1 ×1 / x10 ×10 / x100 ×100）' },
      { action: 'meter/set-rx', label: '待测电阻 Rx（15 / 50 / 150 / 500 / 1500 / 5000 / 15000 Ω）', unit: 'Ω' },
      { action: 'meter/zero', label: '短接红黑表笔调零（换倍率后须重新调零）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只模拟欧姆挡（电阻测量）：欧姆表内部电源 1.5 V、中值电阻 150 Ω×倍率，不模拟交流电压挡、直流电流挡与表盘其他刻度',
      '倍率与待测电阻取离散档位；未调零简化为内阻偏大 25%（读数偏小约 20%）的单一系统误差',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选倍率、待测电阻并短接调零。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '倍率、待测电阻或调零标志不合法。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'meter.I', value: meterCurrent(state.range, state.Rx, state.zeroed), unit: 'mA' },
        { id: 'meter.f', value: fraction(state.range, state.Rx, state.zeroed), unit: '倍' },
        { id: 'meter.reading', value: reading(state.range, state.Rx, state.zeroed), unit: 'Ω' },
        { id: 'meter.relError', value: relError(state.range, state.Rx, state.zeroed), unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'meter/set-range':
          if (typeof p.range !== 'string' || !Object.prototype.hasOwnProperty.call(MID, p.range)) fail('倍率 range 只允许 x1 / x10 / x100');
          state.range = p.range; state.zeroed = false; state.set = true; return state;
        case 'meter/set-rx':
          if (!isNum(p.Rx) || RXS.indexOf(p.Rx) < 0) fail('待测电阻 Rx 只允许 15 / 50 / 150 / 500 / 1500 / 5000 / 15000 Ω');
          state.Rx = p.Rx; state.set = true; return state;
        case 'meter/zero':
          state.zeroed = true; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var base = obs.length ? obs[obs.length - 1].snapshot.state : state;
      var f = fraction(base.range, base.Rx, base.zeroed), I = meterCurrent(base.range, base.Rx, base.zeroed), R = reading(base.range, base.Rx, base.zeroed), re = relError(base.range, base.Rx, base.zeroed);
      var details = { range: base.range, Rx: base.Rx, zeroed: base.zeroed, I_mA: +I.toFixed(3), f: +f.toFixed(3), reading: +R.toFixed(1), relErrorPct: +re.toFixed(1), observations: obs.length };
      if (!base.zeroed) return { code: 'not-zeroed', pass: false,
        summary: '测量前未短接表笔调零（或换挡后未重新调零）：欧姆表内阻偏大，读数 R测 = ' + R.toFixed(1) + ' Ω 比真实值 ' + base.Rx + ' Ω 偏小 ' + Math.abs(re).toFixed(0) + '% —— 应先短接红黑表笔调零再测量。', details: details };
      if (f < 0.2) return { code: 'pointer-too-small', pass: false,
        summary: '指针偏转比例 f = R内/(R内+Rx) = ' + f.toFixed(3) + ' < 0.2：偏转太小，读数靠近 ∞ 端不准确 —— 应换用更大倍率档（如 ×10→×100）并重新调零后再测。', details: details };
      if (f > 0.8) return { code: 'pointer-too-large', pass: false,
        summary: '指针偏转比例 f = R内/(R内+Rx) = ' + f.toFixed(3) + ' > 0.8：偏转太大，读数靠近 0 Ω 端不准确 —— 应换用更小倍率档（如 ×10→×1）并重新调零后再测。', details: details };
      return { code: 'range-suitable', pass: true,
        summary: '已短接调零，指针偏转比例 f = R内/(R内+Rx) = ' + f.toFixed(3) + '，落在刻度中央区域（0.2–0.8）；表盘读数×倍率 R测 = ' + R.toFixed(1) + ' Ω = Rx，倍率选择合适，读数准确。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'range', label: '欧姆挡倍率', value: function (st) { return RAN_LABEL[st.range] || st.range; } },
      { key: 'Rx', label: '待测电阻 Rx', unit: 'Ω', digits: 0, value: function (st) { return st.Rx; } },
      { key: 'zeroed', label: '是否短接调零', value: function (st) { return st.zeroed ? '已调零' : '未调零'; } }
    ],
    graph: { x: { stateKey: 'Rx' }, y: { metricId: 'meter.f' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, rmid: rmid, effectiveMid: effectiveMid, fraction: fraction, meterCurrent: meterCurrent,
    reading: reading, relError: relError, E_BAT: E_BAT, MID: MID, RXS: RXS, ZERO_OFFSET: ZERO_OFFSET, RAN_LABEL: RAN_LABEL };
});
