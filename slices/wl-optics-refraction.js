/* slices/wl-optics-refraction.js — 物理·测量玻璃的折射率（WL-18，人教版选择性必修第一册 第四章第1节）接入统一内核
 * 组成：definition（v2）+ runner（选玻璃种类/入射角/插针偏差档→算折射角 r测、折射率 n测=sin i/sin r测、全反射临界角 C→领域闭环）+ view。
 * 模型：光从空气射入玻璃砖，折射定律 sin i = n·sin r → n = sin i / sin r；
 *       插针偏差 Δr 使测得的折射角 r测 = r真 + Δr，n测 = sin i / sin r测；全反射临界角 C = arcsin(1/n₀)。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlOpticsRefraction = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var GLASS = { crown: 1.52, flint: 1.65, acrylic: 1.49 };
  var GLASS_LABEL = { crown: '冕牌玻璃（n₀=1.52）', flint: '火石玻璃（n₀=1.65）', acrylic: '有机玻璃（n₀=1.49）' };
  var ANGLES = [15, 30, 45, 60], DRS = [0, 0.5, 3];
  var DR_LABEL = { 0: '0°（理想对准）', '0.5': '0.5°（正常插针偏差）', '3': '3°（插针偏离过大）' };
  var DEG = Math.PI / 180;
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function sinDeg(d) { return Math.sin(d * DEG); }
  function refrAngle(i, glass) { return Math.asin(sinDeg(i) / GLASS[glass]) / DEG; }
  function measR(i, glass, dr) { return refrAngle(i, glass) + dr; }
  function nMeasured(i, glass, dr) { return sinDeg(i) / sinDeg(measR(i, glass, dr)); }
  function relError(i, glass, dr) { return Math.abs(nMeasured(i, glass, dr) - GLASS[glass]) / GLASS[glass] * 100; }
  function criticalAngle(glass) { return Math.asin(1 / GLASS[glass]) / DEG; }
  function valid(st) {
    return Object.prototype.hasOwnProperty.call(GLASS, st.glass) && ANGLES.indexOf(st.i) >= 0 && DRS.indexOf(st.dr) >= 0;
  }
  function varied(obs, key) {
    var seen = {};
    (obs || []).forEach(function (o) { seen[o.snapshot.state[key]] = true; });
    return Object.keys(seen).length > 1;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-optics-refraction',
    title: '测量玻璃的折射率（插针法·折射定律 n = sin i / sin r）', subject: 'WL',
    unitRef: 'WL-18 · 选择性必修第一册 第四章 第1节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '折射定律 sin i = n·sin r → n = sin i / sin r（光从空气射入玻璃砖）；全反射临界角 C = arcsin(1/n₀)，光从玻璃射向空气且入射角 ≥ C 时发生全反射',
      reference: '人教版物理选择性必修第一册 第四章第1节《光的折射》实验“测量玻璃的折射率”；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'optics-refraction', version: 'optics-refraction-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-optics-refraction-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '光从空气射入玻璃砖，在玻璃中发生折射。用插针法确定入射角 i 与折射角 r，由 n = sin i / sin r 求出玻璃的折射率；改变入射角多测几组，看 n 是否不变。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测折射角 r测（°）或折射率 n测，写出依据（sin i = n·sin r，n = sin i / sin r）。' },
      { id: 'operate', phase: 'operate', title: '选玻璃、入射角与插针偏差档', instruction: '选玻璃砖（冕牌玻璃/火石玻璃/有机玻璃）、入射角 i（15/30/45/60°）与插针偏差档（0° / 0.5° / 3°）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录折射角 r测、折射率 n测 与全反射临界角 C；再换一个入射角测一组，比较 n 是否相同。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：多次改变入射角测得 n = sin i / sin r 基本不变，n 由玻璃本身决定；入射角过小或插针偏差过大会放大误差（>5%）；光从玻璃射向空气且入射角 ≥ C 时发生全反射。' }
    ],
    state: { glass: 'crown', i: 30, dr: 0, set: false },
    readings: [
      { metricId: 'optic.r', label: '折射角 r测（玻璃中）', unit: '°', digits: 2, predictable: true, tolerance: { absolute: 0.4 } },
      { metricId: 'optic.n', label: '折射率 n测 = sin i / sin r测', unit: '', digits: 3, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'optic.C', label: '全反射临界角 C（玻璃→空气）', unit: '°', digits: 2, predictable: false }
    ],
    controls: [
      { action: 'optic/set-glass', label: '玻璃砖 glass（crown 冕牌玻璃 n₀=1.52 / flint 火石玻璃 n₀=1.65 / acrylic 有机玻璃 n₀=1.49）' },
      { action: 'optic/set-angle', label: '入射角 i（15 / 30 / 45 / 60°）', unit: '°' },
      { action: 'optic/set-error', label: '插针偏差档 dr（0 / 0.5 / 3°）', unit: '°' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究光从空气射入平行玻璃砖上表面的折射（单次折射），不考虑玻璃砖下表面的第二次折射与侧移',
      '玻璃种类、入射角与插针偏差档均取离散档位；插针偏差用折射角读数统一偏大 Δr 表示（0° / 0.5° / 3°）',
      '全反射临界角 C 只作对照量（按 n₀ 计算）；本切片不模拟光从玻璃射向空气的全反射光路',
      '仿真结论只作 B 类模拟证据（masteryEligible=false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选玻璃砖、入射角或插针偏差档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '玻璃砖、入射角或插针偏差档不在允许范围内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'optic.r', value: measR(state.i, state.glass, state.dr), unit: '°' },
        { id: 'optic.n', value: nMeasured(state.i, state.glass, state.dr), unit: '' },
        { id: 'optic.C', value: criticalAngle(state.glass), unit: '°' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'optic/set-glass':
          if (typeof p.glass !== 'string' || !Object.prototype.hasOwnProperty.call(GLASS, p.glass)) fail('玻璃砖 glass 只允许 crown / flint / acrylic');
          state.glass = p.glass; state.set = true; return state;
        case 'optic/set-angle':
          if (!Number.isInteger(p.i)) fail('入射角 i 必须是整数（度）');
          if (ANGLES.indexOf(p.i) < 0) fail('入射角 i 只允许 15 / 30 / 45 / 60°');
          state.i = p.i; state.set = true; return state;
        case 'optic/set-error':
          if (!isNum(p.dr) || DRS.indexOf(p.dr) < 0) fail('插针偏差档 dr 只允许 0 / 0.5 / 3°');
          state.dr = p.dr; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var n0 = GLASS[state.glass], r = measR(state.i, state.glass, state.dr), n = nMeasured(state.i, state.glass, state.dr);
      var re = relError(state.i, state.glass, state.dr), C = criticalAngle(state.glass), angVar = varied(obs, 'i');
      var details = { glass: state.glass, i: state.i, dr: state.dr, r: +r.toFixed(2), n: +n.toFixed(3), n0: n0, relErrorPct: +re.toFixed(2), criticalAngle: +C.toFixed(2),
        observations: obs.length, angleVaried: angVar };
      if (!obs.length || !angVar) return { code: 'single-angle', pass: false,
        summary: '所有观测的入射角都是 i=' + state.i + '°：只测一个入射角不能验证 n = sin i / sin r 与入射角无关，应改变入射角（如 30° 与 60°）多测几组再下结论。', details: details };
      if (re <= 5) return { code: 'refraction-ok', pass: true,
        summary: '入射角 i=' + state.i + '°、折射角 r测=' + r.toFixed(2) + '°，n测 = sin i / sin r测 = ' + n.toFixed(3) + '，与 ' + GLASS_LABEL[state.glass] + ' 标准值相对误差 ' + re.toFixed(2) + '% ≤ 5%：多次改变入射角测得 n 基本不变，n 由玻璃本身决定。光从玻璃射向空气时，入射角 ≥ C = ' + C.toFixed(2) + '° 将发生全反射。', details: details };
      return { code: 'refraction-deviation', pass: false,
        summary: '入射角 i=' + state.i + '°、折射角 r测=' + r.toFixed(2) + '°，n测 = sin i / sin r测 = ' + n.toFixed(3) + '，与标准值 n₀=' + n0.toFixed(2) + ' 相对误差 ' + re.toFixed(2) + '% > 5%：插针偏差过大（或入射角过小放大了角度误差），不能作为该玻璃折射率的结果，应增大入射角并减小插针间距重测。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'glass', label: '玻璃砖', value: function (st) { return GLASS_LABEL[st.glass] || st.glass; } },
      { key: 'i', label: '入射角 i', unit: '°', digits: 0, value: function (st) { return st.i; } },
      { key: 'dr', label: '插针偏差档', value: function (st) { return DR_LABEL[String(st.dr)] || st.dr; } }
    ],
    graph: { x: { stateKey: 'i' }, y: { metricId: 'optic.r' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, refrAngle: refrAngle, measR: measR, nMeasured: nMeasured, relError: relError, criticalAngle: criticalAngle,
    GLASS: GLASS, GLASS_LABEL: GLASS_LABEL, ANGLES: ANGLES, DRS: DRS };
});
