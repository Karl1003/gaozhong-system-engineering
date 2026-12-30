/* slices/bio-plasmolysis.js — 生物「观察植物细胞的质壁分离与复原」切片（接入统一内核）
 * 复用既有演示 bio-plasmolysis.js：画布、动画与提示文案不重写；本切片只把"已稳定的实验状态"（分离程度、外界溶液、细胞活性）
 * 变成可序列化会话状态，并由状态算出读数。状态迁移规则与演示的 addSucrose/addWater 一致（0.3 g·mL⁻¹ 蔗糖→分离；0.5→死亡；清水→复原）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.bioPlasmolysis = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  function fail(m) { throw new TypeError(m); }
  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'demo-bio-plasmolysis',
    title: '观察植物细胞的质壁分离与复原（紫色洋葱鳞片叶外表皮）', subject: 'SW',
    unitRef: 'SW-DEMO-PLASMOLYSIS', contentStatus: 'demo-not-curriculum',
    sourceBasis: { formula: '液泡相对体积 = (1−0.42p)(1−0.46p)；p 为原生质层分离程度（0～1）', reference: '渗透作用定性模型；教材册次、节次与实验依据待学科负责人核定' },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'osmosis-state', version: 'osmosis-state-1.0.0' },
    persistence: { key: 'wb-lab-slice-bio-plasmolysis-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确问题', instruction: '外界溶液浓度高于或低于细胞液时，水分子净流向如何？原生质层与细胞壁会怎样？' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测操作后水分子的净流向（+1 流出 / 0 平衡 / −1 流入）及细胞是否存活，并写出依据。' },
      { id: 'operate', phase: 'operate', title: '引流换液', instruction: '选择蔗糖浓度并引流加入；观察分离后再引流加入清水。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '待动画稳定后记录液泡相对体积、净流向与细胞活性。' },
      { id: 'explain', phase: 'explain', title: '解释与结论', instruction: '引用观测说明原生质层相当于半透膜且具有选择透过性；仿真不替代显微镜观察。' }
    ],
    state: { p: 0, medium: 'water', conc: 0.3, dead: false, recovered: false, lastFlow: 0 },
    readings: [
      { metricId: 'vacuole.relativeVolume', label: '液泡相对体积', unit: '%', digits: 1 },
      { metricId: 'flow.direction', label: '水分子净流向（+1 流出 / 0 平衡 / −1 流入）', unit: '', digits: 0, predictable: true },
      { metricId: 'cell.alive', label: '细胞是否存活（1 存活 / 0 死亡）', unit: '', digits: 0, predictable: true }
    ],
    controls: [
      { action: 'plasmolysis/set-concentration', label: '蔗糖浓度', unit: 'g·mL⁻¹', values: [0.3, 0.5] },
      { action: 'plasmolysis/add-sucrose', label: '引流加蔗糖' },
      { action: 'plasmolysis/add-water', label: '引流加清水' }
    ],
    actions: ['plasmolysis/sync'],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: ['渗透过程为定性示意，液泡相对体积按简化公式估算，不代表真实测量值', '0.5 g·mL⁻¹ 蔗糖致细胞死亡为教材口径的简化处理', '动画时长仅为演示节奏，不对应真实时间尺度', '仿真结论须由真实显微镜观察或教材证据另行核验']
  };
  function validState(s) {
    return s && typeof s.p === 'number' && s.p >= 0 && s.p <= 1 && (s.medium === 'water' || s.medium === 'sucrose') && (s.conc === 0.3 || s.conc === 0.5) &&
      typeof s.dead === 'boolean' && typeof s.recovered === 'boolean' && [1, 0, -1].indexOf(s.lastFlow) >= 0;
  }
  function vacuoleVolume(p) { return (1 - 0.42 * p) * (1 - 0.46 * p) * 100; }
  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      if (!validState(state)) return { engineVersion: this.VERSION, status: 'invalid', observationEligible: false, metrics: [], diagnostics: [{ code: 'invalid_state', severity: 'error', message: '实验状态非法' }] };
      var vac = vacuoleVolume(state.p);
      var diags = [];
      if (state.dead) diags.push({ code: 'cell_dead', severity: 'warning', message: '细胞已因过度失水死亡，原生质层失去选择透过性，不能复原。' });
      return { engineVersion: this.VERSION, status: 'ok', observationEligible: true, diagnostics: diags, residual: 0,
        metrics: [
          { id: 'vacuole.relativeVolume', value: vac, unit: '%', display: vac.toFixed(1) + '%' },
          { id: 'flow.direction', value: state.lastFlow, unit: '', display: state.lastFlow > 0 ? '净流出细胞' : state.lastFlow < 0 ? '净流入细胞' : '动态平衡' },
          { id: 'cell.alive', value: state.dead ? 0 : 1, unit: '', display: state.dead ? '死亡' : '存活' }
        ] };
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'plasmolysis/set-concentration':
          if (state.medium === 'sucrose' || state.dead || state.p !== 0) fail('只有在清水初始状态下才能选择蔗糖浓度');
          if (p.value !== 0.3 && p.value !== 0.5) fail('蔗糖浓度只支持 0.3 或 0.5 g·mL⁻¹');
          state.conc = p.value; return state;
        case 'plasmolysis/add-sucrose':
          if (state.medium === 'sucrose' || state.dead) fail('当前已处于蔗糖溶液或细胞已死亡，不能再加蔗糖');
          state.medium = 'sucrose'; state.p = 1; state.lastFlow = 1; state.recovered = false; state.dead = state.conc >= 0.5; return state;
        case 'plasmolysis/add-water':
          if (state.medium !== 'sucrose') fail('只有发生质壁分离后才能引流加清水');
          if (state.dead) { state.medium = 'water'; state.lastFlow = 0; return state; }   /* 死亡细胞：加水也不复原，无净水流 */
          state.medium = 'water'; state.p = 0; state.lastFlow = -1; state.recovered = true; return state;
        case 'plasmolysis/sync':
          if (p.animating) fail('动画进行中，待稳定后再同步');
          if (typeof p.p !== 'number' || typeof p.conc !== 'number') fail('同步状态缺字段');
          state.p = p.p; state.medium = p.medium === 'sucrose' ? 'sucrose' : 'water'; state.conc = p.conc >= 0.5 ? 0.5 : 0.3; state.dead = !!p.dead; state.recovered = !!p.recovered;
          if (p.dir > 0) state.lastFlow = 1; else if (p.dir < 0) state.lastFlow = -1; else if (state.p === 0 && state.medium === 'water' && !state.recovered) state.lastFlow = 0;
          if (!validState(state)) fail('同步后的状态非法');
          return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    /* 领域闭环判定：既观察到活的质壁分离，又观察到复原 */
    closure: function (state, session) {
      var separated = session.observations.some(function (o) { return o.snapshot.state.p >= 0.99 && !o.snapshot.state.dead; });
      var restored = session.observations.some(function (o) { return o.snapshot.state.recovered && o.snapshot.state.p <= 0.01; });
      var code = separated && restored ? 'separation-recovery' : state.dead ? 'cell-dead' : separated ? 'separation-only' : 'incomplete';
      return { code: code, pass: code === 'separation-recovery',
        summary: code === 'separation-recovery' ? '已观察到活细胞的质壁分离与复原：原生质层相当于半透膜且具有选择透过性。'
          : code === 'cell-dead' ? '细胞因浓度过高失水死亡，未能观察到复原；标准实验应使用 0.3 g·mL⁻¹ 蔗糖。'
          : code === 'separation-only' ? '已观察到质壁分离，尚未引流加清水观察复原。' : '尚未观察到质壁分离。',
        details: { separated: separated, restored: restored, dead: state.dead } };
    }
  };
  var view = {
    stateColumns: [
      { key: 'medium', label: '外界溶液', unit: '', value: function (st) { return st.medium === 'sucrose' ? st.conc.toFixed(1) + ' g·mL⁻¹ 蔗糖' : '清水'; } },
      { key: 'p', label: '分离程度', unit: '%', digits: 0, value: function (st) { return st.p * 100; } }
    ],
    graph: { x: { stateKey: 'p' }, y: { metricId: 'vacuole.relativeVolume' } },
    tool: { id: 'graph', view: 'biology' }
  };
  return { definition: definition, runner: runner, view: view, vacuoleVolume: vacuoleVolume };
});
