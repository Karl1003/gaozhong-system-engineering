(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.OhmDefinition = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function ports(ids) { return ids.map(function (id) { return { id: id, role: 'lead' }; }); }
  return {
    schema: 'lab/experiment-definition/v2', id: 'demo-ohm-law',
    title: '探究电流与电压、电阻的关系', subject: 'WL',
    unitRef: 'WL-DEMO-OHM', contentStatus: 'demo-not-curriculum',
    sourceBasis: { formula: 'I = U / R', reference: '理想直流稳态模型；教材册次、节次和原页待学科负责人核定' },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'dc-mna', version: 'dc-mna-1.0.0' },
    /* 沿用旧存储键：升级前保存在浏览器里的会话可被迁移读取，不新增第二套键 */
    persistence: { key: 'wb-lab-slice-ohm-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确问题', instruction: '一次只改电压或电阻，另一个保持不变。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测定值电阻的电流，并写出依据。' },
      { id: 'operate', phase: 'operate', title: '搭接与操作', instruction: '确认串联测量、并联测压；选择电压、电阻和变阻器位置。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '读取同一器件的 U 和 I，检查仪表方向与量程。' },
      { id: 'explain', phase: 'explain', title: '解释与迁移', instruction: '引用数据说明控制变量与变量关系；仿真不替代真实实验。' }
    ],
    /* 唯一实验状态：整体可序列化；电路拓扑与器材参数都在这里，由切片 runner 解释 */
    state: {
      gear: [
        { uid: 'b1', type: 'battery', name: '电池盒', model: { U: 3, maxI: 3, internalR: 0 }, ports: ports(['pos', 'neg']) },
        { uid: 's1', type: 'switch', name: '开关', model: { closed: true }, ports: ports(['a', 'b']) },
        { uid: 'rh', type: 'rheostat', name: '滑动变阻器', model: { totalR: 20, position: 0 }, ports: ports(['A', 'W', 'B']) },
        { uid: 'am', type: 'ammeter', name: '电流表', model: { range: 0.6, internalR: 0.01 }, ports: ports(['pos', 'neg']) },
        { uid: 'r1', type: 'resistor', name: '定值电阻', model: { R: 10 }, ports: ports(['a', 'b']) },
        { uid: 'vm', type: 'voltmeter', name: '电压表', model: { range: 15, internalR: 1000000 }, ports: ports(['pos', 'neg']) }
      ],
      wires: [
        { a: { item: 'b1', port: 'pos' }, b: { item: 's1', port: 'a' } },
        { a: { item: 's1', port: 'b' }, b: { item: 'rh', port: 'A' } },
        { a: { item: 'rh', port: 'W' }, b: { item: 'am', port: 'pos' } },
        { a: { item: 'am', port: 'neg' }, b: { item: 'r1', port: 'a' } },
        { a: { item: 'r1', port: 'a' }, b: { item: 'vm', port: 'pos' } },
        { a: { item: 'r1', port: 'b' }, b: { item: 'vm', port: 'neg' } },
        { a: { item: 'r1', port: 'b' }, b: { item: 'b1', port: 'neg' } }
      ]
    },
    readings: [
      { metricId: 'r1.main.current', label: '定值电阻电流', unit: 'A', digits: 4 },
      { metricId: 'r1.main.voltage', label: '定值电阻电压', unit: 'V', digits: 4 },
      { metricId: 'am.main.current', label: '电流表有符号读数', unit: 'A', digits: 4 },
      { metricId: 'vm.main.voltage', label: '电压表有符号读数', unit: 'V', digits: 4 }
    ],
    /* 合法操作：统一用动作 id 声明；内核只认 action，不理解器材 */
    controls: [
      { action: 'gear/model', label: '电源电压', unit: 'V', values: [1.5, 3, 4.5] },
      { action: 'gear/model', label: '定值电阻', unit: 'Ω', values: [5, 10, 20] },
      { action: 'gear/model', label: '变阻器接入比例', min: 0, max: 1, step: 0.05, unit: '' },
      { action: 'gear/model', label: '开关状态', unit: '' }
    ],
    completion: { minValidObservations: 3, requireExplanation: true, requirePrediction: true },
    limitations: ['理想直流稳态；不是灯泡温变模型', '默认忽略电源内阻、接触电阻和随机测量误差', '电压表与电流表内阻为显式模型参数，不代表具体学校器材', '仿真结论须由真实实验或教材证据另行核验']
  };
});
