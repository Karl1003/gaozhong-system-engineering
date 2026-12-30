/* slices/wl-sensor-control.js — 物理·利用传感器制作简单的自动控制装置（WL-22，人教版选择性必修第二册 第五章第3节）接入统一内核
 * 组成：definition（v2）+ runner（选传感器 NTC/光敏电阻、输入量档、电位器 Rp → 算传感器电阻 R、分压线圈电压 U_p、继电器吸合与灯泡亮灭 → 阈值控制闭环）+ view。
 * 模型：控制电路 U=6 V，传感器 R 与电位器 Rp 串联，继电器线圈并联在 Rp 两端取分压：U_p = U·Rp/(R + Rp)；
 *       继电器吸合判据 U_p ≥ U_on = 3.0 V，吸合则工作电路接通、小灯泡亮。
 *       NTC：R 随温度升高而减小（R25=10 kΩ、B=3950 K 取整）；光敏电阻：R 随光照增强而减小（10 lx 时 10 kΩ、γ=0.6 取整）。
 *       因此输入量越强 → R 越小 → U_p 越大 → 越容易吸合；Rp 越大 → 同一输入下 U_p 越大 → 动作阈值越低（调节电位器可改变控制阈值）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlSensorControl = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var U_SUPPLY = 6, U_ON = 3;
  var NTC = { 20: 12540, 30: 8040, 40: 5300, 50: 3590, 60: 2490, 70: 1760, 80: 1270 };
  var LDR = { 5: 15160, 20: 6600, 50: 3810, 100: 2510, 200: 1660, 500: 960 };
  var LEVELS = { ntc: [20, 30, 40, 50, 60, 70, 80], ldr: [5, 20, 50, 100, 200, 500] };
  var RPS = [2000, 3000, 5000, 10000];
  var DEFAULT_LEVEL = { ntc: 30, ldr: 50 };
  var SENSOR_LABEL = { ntc: 'NTC 热敏电阻（温度升高 R 减小）', ldr: '光敏电阻（光照增强 R 减小）' };
  var LEVEL_UNIT = { ntc: '°C', ldr: 'lx' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function sensorR(sensor, level) {
    if (sensor === 'ntc') return NTC[level];
    if (sensor === 'ldr') return LDR[level];
    return NaN;
  }
  function dividerU(r, rp) { return U_SUPPLY * rp / (r + rp); }
  function relayOn(u) { return u >= U_ON ? 1 : 0; }
  function lampOn(u) { return relayOn(u); }
  function levelText(sensor, level) { return level + ' ' + (LEVEL_UNIT[sensor] || ''); }
  function valid(st) {
    return has(LEVELS, st.sensor) && LEVELS[st.sensor].indexOf(st.level) >= 0 && RPS.indexOf(st.rp) >= 0;
  }
  function stateKey(st) { return st.sensor + '|' + st.level + '|' + st.rp; }
  function relayOf(st) {
    var r = sensorR(st.sensor, st.level);
    var u = dividerU(r, st.rp);
    return { r: r, u: u, on: relayOn(u) };
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-sensor-control',
    title: '利用传感器制作简单的自动控制装置（热敏电阻/光敏电阻分压·继电器阈值控制）', subject: 'WL',
    unitRef: 'WL-22 · 选择性必修第二册 第五章 第3节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '传感器分压控制：U_p = U·Rp/(R + Rp)（U = 6 V，传感器 R 与电位器 Rp 串联，继电器线圈并联在 Rp 两端取分压）；继电器吸合判据 U_p ≥ U_on = 3.0 V，吸合则工作电路接通、小灯泡亮；NTC 热敏电阻 R(T) = 10 kΩ·exp[3950·(1/T − 1/298.15)]（档位取整，R 随温度升高而减小）；光敏电阻 R(E) = 10 kΩ·(E/10 lx)^−0.6（档位取整，R 随光照增强而减小）',
      reference: '人教版物理选择性必修第二册 第五章第3节《利用传感器制作简单的自动控制装置》；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'sensor-control', version: 'sensor-control-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-sensor-control-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '传感器（热敏电阻或光敏电阻）与电位器串联接入控制电路，继电器线圈并联在电位器两端；传感器把温度或光照转换为电阻变化，分压 U_p 达到继电器吸合电压时工作电路接通、小灯泡亮。用这个装置理解传感器自动控制与阈值设定。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测传感器电阻 R（kΩ）、线圈分压 U_p（V）或继电器状态（0 释放 / 1 吸合），写出依据（U_p = U·Rp/(R + Rp)，吸合判据 U_p ≥ 3.0 V）。' },
      { id: 'operate', phase: 'operate', title: '选传感器、输入量档与电位器', instruction: '选传感器（NTC 热敏电阻 / 光敏电阻）、输入量档（NTC 温度 20–80 °C 或光敏电阻光照 5–500 lx）与电位器 Rp（2.0 / 3.0 / 5.0 / 10.0 kΩ）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录 R、U_p、继电器状态与灯泡亮灭；在同一 Rp 下改变输入量跨过阈值，或改变 Rp 看动作阈值怎样移动。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：输入量增强使传感器 R 减小、分压 U_p 增大；U_p ≥ U_on 时继电器吸合、工作电路灯泡亮，低于阈值时释放、灯灭；调节电位器 Rp 可改变动作阈值（Rp 越大，达到阈值所需的输入量越小）；传感器把非电学量转换为电学量实现自动控制。' }
    ],
    state: { sensor: 'ntc', level: 30, rp: 5000, set: false },
    readings: [
      { metricId: 'sensor.r', label: '传感器电阻 R', unit: 'kΩ', digits: 2, predictable: true, tolerance: { absolute: 0.1 } },
      { metricId: 'sensor.u', label: '分压电压 U_p（继电器线圈两端）', unit: 'V', digits: 2, predictable: true, tolerance: { absolute: 0.05 } },
      { metricId: 'sensor.relay', label: '继电器状态（0 释放 / 1 吸合）', unit: '', digits: 0, predictable: true, tolerance: { absolute: 0.5 } },
      { metricId: 'sensor.lamp', label: '工作电路小灯泡（0 灭 / 1 亮）', unit: '', digits: 0, predictable: false }
    ],
    controls: [
      { action: 'sensor/set-sensor', label: '传感器 sensor（ntc 热敏电阻 / ldr 光敏电阻）' },
      { action: 'sensor/set-level', label: '输入量 level（NTC 温度 20/30/40/50/60/70/80 °C；光敏电阻光照 5/20/50/100/200/500 lx）' },
      { action: 'sensor/set-rp', label: '电位器 Rp（2000 / 3000 / 5000 / 10000 Ω）', unit: 'Ω' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '控制电路只研究传感器与电位器串联分压、继电器线圈并联在电位器两端的理想模型：线圈电阻视为无穷大，动作阈值取单一吸合电压 3.0 V，不模拟释放滞后、触点抖动与线圈电流',
      '传感器阻值取按典型曲线取整后的离散档位（NTC：R25 = 10 kΩ、B = 3950 K；光敏电阻：10 lx 时 10 kΩ、γ = 0.6），档位之间不插值',
      '切换传感器时输入量自动回到该传感器默认档（NTC 30 °C / 光敏电阻 50 lx）；工作电路只显示小灯泡亮灭，不计算工作电流与功率',
      '仿真结论只作 B 类模拟证据（masteryEligible = false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选传感器、输入量档或电位器。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '传感器、输入量档或电位器不在允许范围内。' }] });
      var m = relayOf(state);
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'sensor.r', value: m.r / 1000, unit: 'kΩ' },
        { id: 'sensor.u', value: m.u, unit: 'V' },
        { id: 'sensor.relay', value: m.on, unit: '' },
        { id: 'sensor.lamp', value: lampOn(m.u), unit: '' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'sensor/set-sensor':
          if (p.sensor !== 'ntc' && p.sensor !== 'ldr') fail('传感器 sensor 只允许 ntc / ldr');
          state.sensor = p.sensor; state.level = DEFAULT_LEVEL[p.sensor]; state.set = true; return state;
        case 'sensor/set-level':
          if (!isNum(p.level) || !Number.isInteger(p.level)) fail('输入量 level 必须是整数（°C 或 lx）');
          if (!has(LEVELS, state.sensor) || LEVELS[state.sensor].indexOf(p.level) < 0) {
            if (state.sensor === 'ntc') fail('NTC 温度 level 只允许 20 / 30 / 40 / 50 / 60 / 70 / 80 °C');
            fail('光敏电阻光照 level 只允许 5 / 20 / 50 / 100 / 200 / 500 lx');
          }
          state.level = p.level; state.set = true; return state;
        case 'sensor/set-rp':
          if (!isNum(p.rp) || RPS.indexOf(p.rp) < 0) fail('电位器 Rp 只允许 2000 / 3000 / 5000 / 10000 Ω');
          state.rp = p.rp; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var now = relayOf(state);
      var rpK = state.rp / 1000;
      var details = { sensor: state.sensor, level: state.level, rKohm: +(now.r / 1000).toFixed(2), rpKohm: rpK, u: +now.u.toFixed(2),
        relay: now.on, lamp: now.on, thresholdV: U_ON, observations: obs.length, statesSeen: 0, sawOn: false, sawOff: false, sameRpSwitch: false };
      var keys = {}, sawOn = false, sawOff = false, bySensorRp = {};
      obs.forEach(function (o) {
        var s = o.snapshot.state;
        keys[stateKey(s)] = true;
        var m = relayOf(s);
        if (m.on) sawOn = true; else sawOff = true;
        var k = s.sensor + '|' + s.rp;
        bySensorRp[k] = bySensorRp[k] || {};
        bySensorRp[k][m.on] = true;
      });
      var sameRpSwitch = false;
      Object.keys(bySensorRp).forEach(function (k) { if (bySensorRp[k][0] && bySensorRp[k][1]) sameRpSwitch = true; });
      details.statesSeen = Object.keys(keys).length; details.sawOn = sawOn; details.sawOff = sawOff; details.sameRpSwitch = sameRpSwitch;
      if (obs.length < 2 || details.statesSeen < 2) return { code: 'single-setting', pass: false,
        summary: '所有观测都停留在同一组设置（' + SENSOR_LABEL[state.sensor] + '，' + levelText(state.sensor, state.level) + '，Rp = ' + rpK + ' kΩ）：没有改变输入量或电位器，不能验证分压阈值控制，应改变输入量或调节 Rp 多测几组。', details: details };
      if (sameRpSwitch) return { code: 'threshold-crossing-ok', pass: true,
        summary: '同一传感器（' + SENSOR_LABEL[state.sensor] + '）与同一电位器 Rp = ' + rpK + ' kΩ 下改变输入量，继电器经历了释放与吸合两种状态：输入量越过分压阈值（线圈电压 ≥ ' + U_ON + ' V）时继电器吸合、工作电路小灯泡亮，低于阈值时释放、灯灭——传感器把非电学量转换为电学量，经分压与阈值比较实现自动控制。当前 ' + levelText(state.sensor, state.level) + '：R = ' + (now.r / 1000).toFixed(2) + ' kΩ，U_p = ' + now.u.toFixed(2) + ' V，继电器 ' + (now.on ? '吸合、灯亮' : '释放、灯灭') + '。', details: details };
      if (sawOn && sawOff) return { code: 'threshold-shifted', pass: true,
        summary: '观测中继电器既有释放也有吸合，但不是在同一 Rp 档下跨过的：调节电位器 Rp 改变了动作阈值（Rp 越大，同一输入量下线圈分压越大，达到阈值所需的输入量越小：NTC 的动作温度降低、光敏电阻的动作光照减弱）。当前 Rp = ' + rpK + ' kΩ 时阈值对应 U_p = ' + U_ON + ' V，' + levelText(state.sensor, state.level) + ' 下 U_p = ' + now.u.toFixed(2) + ' V，继电器 ' + (now.on ? '吸合、灯亮' : '释放、灯灭') + '。', details: details };
      if (sawOn) return { code: 'always-on', pass: false,
        summary: '所有观测中继电器都吸合：线圈分压始终 ≥ ' + U_ON + ' V（Rp = ' + rpK + ' kΩ 相对传感器电阻偏大，或输入量始终偏高），看不出阈值控制作用。应减小 Rp 或降低输入量，让线圈电压落到 ' + U_ON + ' V 以下再观察释放。', details: details };
      return { code: 'never-on', pass: false,
        summary: '所有观测中继电器都未吸合：线圈分压始终 < ' + U_ON + ' V（Rp = ' + rpK + ' kΩ 相对传感器电阻偏小，或输入量始终偏低）。应增大 Rp 或提高输入量（升温 / 增强光照），让线圈电压达到 ' + U_ON + ' V 以上再观察吸合。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'sensor', label: '传感器', value: function (st) { return SENSOR_LABEL[st.sensor] || st.sensor; } },
      { key: 'level', label: '输入量（NTC 温度 °C / 光敏光照 lx）', digits: 0, value: function (st) { return st.level; } },
      { key: 'rp', label: '电位器 Rp', unit: 'kΩ', digits: 1, value: function (st) { return st.rp / 1000; } }
    ],
    graph: { x: { stateKey: 'level', label: '输入量（NTC 温度 °C / 光敏光照 lx）', unit: '°C 或 lx' }, y: { metricId: 'sensor.u' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, sensorR: sensorR, dividerU: dividerU, relayOn: relayOn, lampOn: lampOn, valid: valid,
    NTC: NTC, LDR: LDR, LEVELS: LEVELS, RPS: RPS, DEFAULT_LEVEL: DEFAULT_LEVEL, SENSOR_LABEL: SENSOR_LABEL, U_SUPPLY: U_SUPPLY, U_ON: U_ON };
});
