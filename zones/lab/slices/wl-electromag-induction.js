/* slices/wl-electromag-induction.js — 物理·探究电磁感应产生条件与感应电流方向（WL-20，人教版选择性必修第二册 第二章第1节）接入统一内核
 * 组成：definition（v2）+ runner（选磁极/运动/线圈绕向/快慢→算磁通变化率、感应电动势、感应电流、环绕方向与指针偏转→楞次定律闭环）+ view。
 * 模型：线圈轴线水平，条形磁铁在线圈左侧，观察者从磁铁侧（左端）正视线圈；磁通向右（远离磁铁）为正。
 *       插入：磁通大小增大（ΔΦ 与磁通同号）；拔出：磁通大小减小；静止：ΔΦ=0。
 *       楞次定律：感应电流的磁场方向与 ΔΦ 方向相反（从观察者看：ΔΦ>0 → 逆时针 +1；ΔΦ<0 → 顺时针 −1）。
 *       |E| = N·|ΔΦ/Δt|，|I| = |E|/R总，ΔΦ = 8×10⁻⁵ Wb，N = 200 匝，R总 = 20 Ω，行程 0.05 m（慢 0.125 m/s / 快 0.5 m/s）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlElectromagInduction = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var POLES = ['N', 'S'], MOTIONS = ['insert', 'pull', 'rest'], WINDINGS = ['cw', 'ccw'], SPEEDS = ['slow', 'fast'];
  var SPEED_V = { slow: 0.125, fast: 0.5 };
  var MOVE_D = 0.05, TURNS = 200, DPHI = 8e-5, R_TOTAL = 20;
  var POLE_LABEL = { N: 'N 极朝线圈', S: 'S 极朝线圈' };
  var MOTION_LABEL = { insert: '插入（靠近线圈）', pull: '拔出（远离线圈）', rest: '静止不动' };
  var WINDING_LABEL = { cw: '顺时针绕向（A→B 为顺时针）', ccw: '逆时针绕向（A→B 为逆时针）' };
  var SPEED_LABEL = { slow: '慢速（0.125 m/s）', fast: '快速（0.5 m/s）' };
  function fail(m) { throw new TypeError(m); }
  function fluxSign(pole) { return pole === 'N' ? 1 : -1; }          /* +1 向右（远离磁铁），−1 向左（朝向磁铁） */
  function fluxDelta(pole, motion) {                                   /* 插入/拔出全程磁通变化量（Wb，向右为正） */
    if (motion === 'rest') return 0;
    return (motion === 'insert' ? 1 : -1) * fluxSign(pole) * DPHI;
  }
  function duration(speed) { return MOVE_D / SPEED_V[speed]; }         /* 插入/拔出用时（s） */
  function fluxRate(pole, motion, speed) { return fluxDelta(pole, motion) / duration(speed); }   /* ΔΦ/Δt（Wb/s） */
  function emf(pole, motion, speed) { return TURNS * Math.abs(fluxRate(pole, motion, speed)); }  /* |E|（V） */
  function current(pole, motion, speed) { return emf(pole, motion, speed) / R_TOTAL; }           /* |I|（A） */
  function circulation(pole, motion) {                                 /* 从磁铁侧看：+1 逆时针 / −1 顺时针 / 0 无电流 */
    if (motion === 'rest') return 0;
    return fluxDelta(pole, motion) > 0 ? 1 : -1;
  }
  function outTerminal(winding, circ) {                                /* 电流流出的接线柱：A→B 顺时针（cw 绕向）或逆时针（ccw 绕向） */
    if (!circ) return null;
    return ((winding === 'cw') === (circ === -1)) ? 'B' : 'A';
  }
  function galvo(winding, circ) {                                      /* 电流从 B 端流出时指针向右偏，从 A 端流出时向左偏 */
    if (!circ) return 'none';
    return outTerminal(winding, circ) === 'B' ? 'right' : 'left';
  }
  function valid(st) {
    return POLES.indexOf(st.pole) >= 0 && MOTIONS.indexOf(st.motion) >= 0 && WINDINGS.indexOf(st.winding) >= 0 && SPEEDS.indexOf(st.speed) >= 0;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-electromag-induction',
    title: '探究电磁感应产生的条件与感应电流的方向（条形磁铁插入/拔出线圈·楞次定律）', subject: 'WL',
    unitRef: 'WL-20 · 选择性必修第二册 第二章 第1节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '法拉第电磁感应定律 |E| = N·|ΔΦ/Δt|，|I| = |E|/R总；楞次定律：感应电流的磁场阻碍穿过线圈的磁通变化（增反减同）；ΔΦ = 8×10⁻⁵ Wb，N = 200 匝，R总 = 20 Ω，行程 0.05 m（慢 0.125 m/s、快 0.5 m/s）',
      reference: '人教版物理选择性必修第二册 第二章第1节《楞次定律》与“探究感应电流的产生条件”实验；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'electromag-induction', version: 'electromag-induction-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-electromag-induction-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '线圈与灵敏电流计组成闭合回路，条形磁铁在线圈左侧。把磁铁插入或拔出线圈（或保持静止），观察灵敏电流计是否偏转，并判断感应电流的方向。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测磁通变化率 ΔΦ/Δt（10⁻⁵ Wb/s）、感应电动势 |E|（mV）、感应电流 |I|（mA）或环绕方向（+1 逆时针 / −1 顺时针），写出依据（ΔΦ 变化、楞次定律）。' },
      { id: 'operate', phase: 'operate', title: '选磁极、运动、线圈绕向与快慢', instruction: '选磁铁朝向线圈的磁极（N/S）、运动（insert 插入 / pull 拔出 / rest 静止）、线圈绕向（cw 顺时针 / ccw 逆时针，从磁铁侧看）与快慢（slow 慢 / fast 快）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录磁通变化率、感应电动势 |E|、感应电流 |I| 与环绕方向；改变运动或磁极再测一组，验证“只有磁通变化才产生感应电流”和“增反减同”。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：磁铁静止时磁通不变、无感应电流；插入/拔出时磁通变化产生感应电流，其磁场阻碍磁通变化（插入时增反、拔出时减同），因此插入与拔出电流方向相反，绕向相反时指针偏转方向相反。' }
    ],
    state: { pole: 'N', motion: 'insert', winding: 'cw', speed: 'fast', set: false },
    readings: [
      { metricId: 'ind.fluxRate', label: '磁通变化率 ΔΦ/Δt（向右为正）', unit: '10⁻⁵ Wb·s⁻¹', digits: 1, predictable: true, tolerance: { absolute: 3 } },
      { metricId: 'ind.emf', label: '感应电动势大小 |E| = N·|ΔΦ/Δt|', unit: 'mV', digits: 1, predictable: true, tolerance: { absolute: 5 } },
      { metricId: 'ind.current', label: '感应电流大小 |I| = |E|/R总', unit: 'mA', digits: 2, predictable: true, tolerance: { absolute: 0.3 } },
      { metricId: 'ind.dir', label: '感应电流环绕方向（磁铁侧看：+1 逆时针 / −1 顺时针）', unit: '', digits: 0, predictable: true, tolerance: { absolute: 0.1 } }
    ],
    controls: [
      { action: 'ind/set-pole', label: '磁极 pole（N / S，朝向线圈的一端）' },
      { action: 'ind/set-motion', label: '运动 motion（insert 插入 / pull 拔出 / rest 静止）' },
      { action: 'ind/set-winding', label: '线圈绕向 winding（cw 顺时针 / ccw 逆时针，从磁铁侧看）' },
      { action: 'ind/set-speed', label: '快慢 speed（slow 慢 0.125 m/s / fast 快 0.5 m/s）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只用“条形磁铁插入/拔出/静止”的离散情景（ΔΦ 固定 8×10⁻⁵ Wb、行程 0.05 m），不模拟连续位置与线圈自感',
      '磁极、运动、绕向与快慢均取离散档位；感应电流大小按 |I|=|E|/R总 的欧姆定律估算，忽略电流计内阻以外的分布参数',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选磁极、运动、绕向或快慢。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '磁极、运动、绕向或快慢不在允许范围内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'ind.fluxRate', value: fluxRate(state.pole, state.motion, state.speed) * 1e5, unit: '10⁻⁵ Wb/s' },
        { id: 'ind.emf', value: emf(state.pole, state.motion, state.speed) * 1000, unit: 'mV' },
        { id: 'ind.current', value: current(state.pole, state.motion, state.speed) * 1000, unit: 'mA' },
        { id: 'ind.dir', value: circulation(state.pole, state.motion), unit: '' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'ind/set-pole':
          if (POLES.indexOf(p.pole) < 0) fail('磁极 pole 只允许 N / S');
          state.pole = p.pole; state.set = true; return state;
        case 'ind/set-motion':
          if (MOTIONS.indexOf(p.motion) < 0) fail('运动 motion 只允许 insert / pull / rest');
          state.motion = p.motion; state.set = true; return state;
        case 'ind/set-winding':
          if (WINDINGS.indexOf(p.winding) < 0) fail('线圈绕向 winding 只允许 cw / ccw');
          state.winding = p.winding; state.set = true; return state;
        case 'ind/set-speed':
          if (SPEEDS.indexOf(p.speed) < 0) fail('快慢 speed 只允许 slow / fast');
          state.speed = p.speed; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var circ = circulation(state.pole, state.motion), out = outTerminal(state.winding, circ), gv = galvo(state.winding, circ);
      var rate = fluxRate(state.pole, state.motion, state.speed) * 1e5, e = emf(state.pole, state.motion, state.speed) * 1000, cur = current(state.pole, state.motion, state.speed) * 1000;
      var details = { pole: state.pole, motion: state.motion, winding: state.winding, speed: state.speed, fluxRate: +rate.toFixed(1), emfMv: +e.toFixed(1), currentMa: +cur.toFixed(2),
        circulation: circ, outTerminal: out, galvo: gv, observations: obs.length };
      if (state.motion === 'rest') return { code: 'no-change', pass: false,
        summary: '磁铁静止不动：穿过线圈的磁通不变（ΔΦ/Δt = 0），感应电动势与感应电流都为 0，灵敏电流计指针不偏转 —— 只有穿过线圈的磁通发生变化时才会产生感应电流（本组观测只给出“无变化→无电流”的反面证据，尚不能得出感应电流方向的结论）。', details: details };
      var poleTxt = state.pole === 'N' ? 'N 极' : 'S 极';
      var moveTxt = state.motion === 'insert' ? '插入' : '拔出';
      var fluxDirTxt = state.pole === 'N' ? '向右（远离磁铁）' : '向左（朝向磁铁）';
      var changeTxt = state.motion === 'insert' ? '增大' : '减小';
      var indDirTxt = circ === 1 ? '向左（朝向磁铁）' : '向右（远离磁铁）';
      var roleTxt = state.motion === 'insert' ? '阻碍磁通增加、排斥磁铁' : '阻碍磁通减少、吸引磁铁';
      var circTxt = circ === 1 ? '逆时针' : '顺时针';
      var windingTxt = state.winding === 'cw' ? '顺时针' : '逆时针';
      var galvoTxt = gv === 'right' ? '向右' : '向左';
      var speedTxt = state.speed === 'fast' ? '快速 0.5 m/s' : '慢速 0.125 m/s';
      var summary = poleTxt + '朝线圈' + moveTxt + '：穿过线圈的磁通' + fluxDirTxt + '且' + changeTxt + ' → 由楞次定律，感应电流的磁场' + indDirTxt + '（' + roleTxt + '）→ 从磁铁侧看感应电流' + circTxt + '；线圈' + windingTxt + '绕向时电流由 ' + out + ' 端流出，灵敏电流计指针' + galvoTxt + '偏转。|E| = N·|ΔΦ/Δt| = ' + e.toFixed(1) + ' mV，|I| = |E|/R总 = ' + cur.toFixed(2) + ' mA（' + speedTxt + '）。';
      if (circ === 1) return { code: 'induced-ccw', pass: true, summary: summary, details: details };
      return { code: 'induced-cw', pass: true, summary: summary, details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'pole', label: '磁极', value: function (st) { return POLE_LABEL[st.pole] || st.pole; } },
      { key: 'motion', label: '磁铁运动', value: function (st) { return MOTION_LABEL[st.motion] || st.motion; } },
      { key: 'winding', label: '线圈绕向', value: function (st) { return WINDING_LABEL[st.winding] || st.winding; } },
      { key: 'speedVal', label: '磁铁速度 v', unit: 'm·s⁻¹', digits: 3, value: function (st) { return SPEED_V[st.speed]; } }
    ],
    graph: { x: { stateKey: 'speedVal' }, y: { metricId: 'ind.current' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, fluxDelta: fluxDelta, fluxRate: fluxRate, emf: emf, current: current, circulation: circulation, outTerminal: outTerminal, galvo: galvo,
    SPEED_V: SPEED_V, MOVE_D: MOVE_D, TURNS: TURNS, DPHI: DPHI, R_TOTAL: R_TOTAL, POLES: POLES, MOTIONS: MOTIONS, WINDINGS: WINDINGS, SPEEDS: SPEEDS };
});
