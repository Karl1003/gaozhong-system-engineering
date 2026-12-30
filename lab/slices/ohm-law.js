/* slices/ohm-law.js — 物理欧姆定律切片（接入统一内核的适配层）
 * 组成：definition（数据，v2）+ runner（把状态算成读数、应用已声明动作、给出领域闭环判定）+ view mapping（状态列/曲线/宿主工具目标）。
 * 物理计算仍由既有 ohm-law/lab-dc-engine.js 承担；本文件不重写任何电路求解。
 * 学科名词（器材、端口、导线）只存在于本切片与 ohm-law/ 目录，内核不认识它们。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../ohm-law/ohm.definition.js'), require('../ohm-law/lab-dc-engine.js'));
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.ohmLaw = factory(root.OhmDefinition, root.LabDcEngine);
  }
})(typeof window !== 'undefined' ? window : this, function (Def, D) {
  'use strict';
  function byType(state, type) { return state.gear.filter(function (g) { return g.type === type; })[0]; }
  function metric(observation, id) { var m = observation.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
  var runner = {
    VERSION: D.VERSION,
    /* 一份状态 → 读数。直接复用既有 MNA 直流引擎（纯函数，同状态同读数）。 */
    run: function (state) {
      var r = D.solve(state);
      return { engineVersion: r.engineVersion, status: r.status, observationEligible: r.observationEligible === true,
        metrics: r.metrics, diagnostics: r.diagnostics, residual: r.residual, model: r.model };
    },
    /* 已声明动作 gear/model：改一件器材的模型参数；其它动作一律拒绝。 */
    apply: function (state, action) {
      if (!action || action.type !== 'gear/model') throw new TypeError('不支持的动作：' + (action && action.type));
      var p = action.payload || {}, item = state.gear.filter(function (g) { return g.uid === p.uid; })[0];
      if (!item) throw new TypeError('找不到器材：' + p.uid);
      if (!p.patch || typeof p.patch !== 'object') throw new TypeError('动作缺 patch');
      item.model = Object.assign({}, item.model, p.patch);
      return state;
    },
    /* 领域闭环判定：是否真的做了控制变量（同一电阻下改过电压，或同一电压下改过电阻）。 */
    closure: function (state, session) {
      var byR = {}, byU = {}, battery = byType(state, 'battery'), resistor = byType(state, 'resistor');
      session.observations.forEach(function (o) {
        var b = byType(o.snapshot.state, 'battery'), r = byType(o.snapshot.state, 'resistor');
        if (!b || !r) return;
        (byR[r.model.R] = byR[r.model.R] || {})[b.model.U] = true;
        (byU[b.model.U] = byU[b.model.U] || {})[r.model.R] = true;
      });
      function varied(groups) { return Object.keys(groups).some(function (k) { return Object.keys(groups[k]).length >= 2; }); }
      var u = varied(byR), r = varied(byU);
      var code = u && r ? 'both-varied' : u ? 'voltage-varied' : r ? 'resistance-varied' : 'single-setting';
      return { code: code, pass: u || r,
        summary: code === 'both-varied' ? '既在电阻不变时改变了电压，也在电压不变时改变了电阻。' : code === 'voltage-varied' ? '在电阻不变时改变了电压；尚未在电压不变时改变电阻。' : code === 'resistance-varied' ? '在电压不变时改变了电阻；尚未在电阻不变时改变电压。' : '所有观测的电压与电阻设置相同，尚未进行控制变量操作。',
        details: { batteryUid: battery && battery.uid, resistorUid: resistor && resistor.uid } };
    }
  };
  var view = {
    stateColumns: [
      { key: 'U', label: '电源设定', unit: 'V', digits: 1, value: function (st) { var b = byType(st, 'battery'); return b ? b.model.U : NaN; } },
      { key: 'R', label: '定值电阻', unit: 'Ω', digits: 0, value: function (st) { var r = byType(st, 'resistor'); return r ? r.model.R : NaN; } }
    ],
    graph: { x: { metricId: 'r1.main.voltage' }, y: { metricId: 'r1.main.current' } },
    tool: { id: 'graph', view: 'physics' }
  };
  return { definition: Def, runner: runner, view: view, metric: metric };
});
