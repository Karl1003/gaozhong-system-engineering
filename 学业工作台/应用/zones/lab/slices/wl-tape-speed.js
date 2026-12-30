/* slices/wl-tape-speed.js — 物理·测量纸带的平均速度和瞬时速度（WL-01，人教版必修第一册 第一章第3节）接入统一内核
 * 组成：definition（v2）+ runner（读带→选段选点→算平均速度/瞬时速度→领域闭环）+ view。
 * 模型：50 Hz 打点计时器 T=0.02 s；小车做匀加速运动 v0=0.10 m/s、a=0.50 m/s²，打出 12 个点（理想化，无打点误差）。
 * 学科名词（纸带、打点计时器、计数点）只存在于本切片；内核不认识它们。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlTapeSpeed = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var T = 0.02, V0 = 0.10, A = 0.50, N = 12;   /* T 秒；V0 m/s；A m/s²；N 个点（序号 0..N-1） */
  function dotX(i) { var t = i * T; return V0 * t + 0.5 * A * t * t; }   /* 第 i 个点的位置，单位 m */
  function fail(m) { throw new TypeError(m); }
  function segAvg(s) { return (dotX(s.to) - dotX(s.from)) / ((s.to - s.from) * T); }
  function pointInst(s) { return (dotX(s.point + 1) - dotX(s.point - 1)) / (2 * T); }
  function valid(s) {
    return !!s.pulled && Number.isInteger(s.from) && Number.isInteger(s.to) && Number.isInteger(s.point) &&
      s.from >= 0 && s.to <= N - 1 && s.from < s.point && s.point < s.to;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-tape-speed',
    title: '测量纸带的平均速度和瞬时速度（打点计时器 50 Hz）', subject: 'WL',
    unitRef: 'WL-01 · 必修第一册 第一章 第3节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: 'v̄ = Δx/Δt；vₙ = (xₙ₊₁ − xₙ₋₁)/(2T)，T=0.02 s（50 Hz）；匀变速时它等于该点（中间时刻）的瞬时速度',
      reference: '人教版物理必修第一册 第一章第3节《位置变化快慢的描述——速度》学生实验“测量纸带的平均速度和瞬时速度”；册节与考点口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'kinematics-tape', version: 'kinematics-tape-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-tape-speed-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '用 50 Hz 打点计时器打出一条纸带，测某一段的平均速度和某一点的瞬时速度。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测所选一段的平均速度或所选点的瞬时速度（m/s），并写出依据的公式。' },
      { id: 'operate', phase: 'operate', title: '拉纸带·选段选点', instruction: '拉出一条纸带，选定一段（起点 from、终点 to，点序号 0–11）和要测瞬时速度的一点 point。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录该段平均速度、所选点瞬时速度与段时间间隔。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明平均速度与瞬时速度的关系：当所选点是该段的中间时刻时，两者相等。' }
    ],
    state: { pulled: false, from: 2, to: 6, point: 4 },
    readings: [
      { metricId: 'tape.avgSpeed', label: '该段平均速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'tape.instSpeed', label: '所选点瞬时速度', unit: 'm·s⁻¹', digits: 3, predictable: true, tolerance: { absolute: 0.01 } },
      { metricId: 'tape.segTime', label: '该段时间间隔', unit: 's', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'tape/pull', label: '拉纸带（50 Hz，打 12 个点）' },
      { action: 'tape/set-segment', label: '选段选点（from / to / point 点序号）', unit: '点序号' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '理想化纸带：匀加速 v₀=0.10 m·s⁻¹、a=0.50 m·s⁻²，无打点误差与阻力；真实实验需毫米刻度尺读数（估读到 0.1 mm）',
      '相邻两点的瞬时速度用 (xₙ₊₁−xₙ₋₁)/(2T) 近似；T 由交流电频率决定（50 Hz 时 T=0.02 s），非 50 Hz 需另换算',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.pulled) return Object.assign(base, { status: 'no-tape', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'no_tape', severity: 'info', message: '纸带还没打点：先“拉纸带”。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-segment', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_segment', severity: 'error', message: '选段不合法：需 0 ≤ from < point < to ≤ ' + (N - 1) + '。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'tape.avgSpeed', value: segAvg(state), unit: 'm·s⁻¹' },
        { id: 'tape.instSpeed', value: pointInst(state), unit: 'm·s⁻¹' },
        { id: 'tape.segTime', value: (state.to - state.from) * T, unit: 's' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'tape/pull':
          state.pulled = true; return state;
        case 'tape/set-segment':
          if (!state.pulled) fail('请先拉纸带，再选段选点');
          ['from', 'to', 'point'].forEach(function (k) { if (!Number.isInteger(p[k])) fail('选段参数 ' + k + ' 必须是整数'); });
          if (p.from < 0 || p.to > N - 1) fail('点序号越界：0–' + (N - 1));
          if (!(p.from < p.point && p.point < p.to)) fail('须满足 from < point < to');
          state.from = p.from; state.to = p.to; state.point = p.point; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环：所选点是不是该段的中间时刻（是则“该段平均速度 = 该点瞬时速度”，这是本实验要抓住的等价） */
    closure: function (state) {
      if (!state.pulled) return { code: 'no-tape', pass: false, summary: '尚未拉出纸带，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-segment', pass: false, summary: '所选段不合法（需 from < point < to）。', details: {} };
      var avg = segAvg(state), inst = pointInst(state);
      var mid = (state.from + state.to) === 2 * state.point;
      var same = Math.abs(avg - inst) <= 0.002;
      var details = { avg: +avg.toFixed(4), inst: +inst.toFixed(4), mid: mid, from: state.from, to: state.to, point: state.point };
      if (mid) return { code: 'midpoint-equal', pass: true,
        summary: '所选点正是该段的中间时刻：平均速度 ' + avg.toFixed(3) + ' m/s 与这一点瞬时速度 ' + inst.toFixed(3) + ' m/s 相等（匀变速时 v̄ = v_中间时刻）。', details: details };
      return { code: same ? 'coincidence' : 'not-midpoint', pass: false,
        summary: same ? '平均速度与瞬时速度数值巧合相等，但所选点不是该段的中间时刻，不能据此下结论。'
          : '所选点不在该段中点：平均速度 ' + avg.toFixed(3) + ' m/s 与瞬时速度 ' + inst.toFixed(3) + ' m/s 不等。求该点瞬时速度应用 vₙ=(xₙ₊₁−xₙ₋₁)/(2T)，或取以该点为中点的对称一段求平均。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'picked', label: '所选段（点序号）', unit: '', value: function (st) { return st.pulled ? st.from + '→' + st.to + '（点 ' + st.point + '）' : '未拉纸带'; } },
      { key: 'segLen', label: '段间隔数', unit: '个', digits: 0, value: function (st) { return st.to - st.from; } }
    ],
    graph: { x: { stateKey: 'segLen' }, y: { metricId: 'tape.avgSpeed' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, dotX: dotX, T: T, N: N };
});