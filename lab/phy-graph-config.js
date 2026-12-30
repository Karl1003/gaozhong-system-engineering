/* phy-graph-config.js — P-02 阶段 B 四图配置与读数口径（与教材依据/七个坑对齐，UI 与测试共用 computeView）
 * 预设：xt（x–t）、vt（v–t）、it（i–t）、ui（U–I / I–U 双轴序：线性、小灯泡非线性、二极管分段）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.PhyGraphPresets = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var PRESETS = {
    xt: {
      key: 'xt', title: 'x–t（位移—时间）图像', basis: 'B', basisText: 'B 级（图像定义 A 级 03:124–126；斜率=速度由习题隐含 03:698–699）',
      timeAxis: true, hasArea: false, showTangent: true, showB: true,
      axes: { x: { label: 't', unit: 's', min: 0, max: 10, step: 1 }, y: { label: 'x', unit: 'm', min: -10, max: 20, step: 2 } },
      params: [
        { key: 'v1', label: '甲速度 v₁', min: -3, max: 4, step: 0.5, def: 2, unit: 'm/s' },
        { key: 'x0', label: '甲初位置 x₀', min: -8, max: 8, step: 1, def: -4, unit: 'm' },
        { key: 'v2', label: '乙速度 v₂', min: -4, max: 4, step: 0.5, def: -1, unit: 'm/s' },
        { key: 'x0b', label: '乙初位置 x₀乙', min: -8, max: 12, step: 1, def: 8, unit: 'm' }
      ],
      ranges: { read: { label: '读数时刻 t₀', min: 0, max: 10, step: 0.5, def: 2, unit: 's' }, tA: { label: '平均速度起点 t₁', min: 0, max: 10, step: 0.5, def: 0, unit: 's' }, tB: { label: '平均速度终点 t₂', min: 0, max: 10, step: 0.5, def: 4, unit: 's' } },
      defaultOn: { showB: true, showTangent: false },
      trap: 'x–t 图线不是运动轨迹！斜率是速度（含正负方向）不是加速度；两线交点是「相遇」不是「方程解」；水平段表示静止。'
    },
    vt: {
      key: 'vt', title: 'v–t（速度—时间）图像', basis: 'A', basisText: 'A 级（斜率=加速度 03:538、03:611；面积=位移 04:201、04:207、04:337）',
      timeAxis: true, hasArea: true, showTangent: true, showB: true,
      axes: { x: { label: 't', unit: 's', min: 0, max: 8, step: 1 }, y: { label: 'v', unit: 'm/s', min: -10, max: 10, step: 2 } },
      params: [
        { key: 'vp', label: '峰值速度 v_p', min: 2, max: 10, step: 1, def: 8, unit: 'm/s' },
        { key: 't1', label: '分段时刻 t₁', min: 1, max: 6, step: 0.5, def: 4, unit: 's' },
        { key: 'a2', label: '第二段加速度 a₂', min: -4, max: 0, step: 0.5, def: -4, unit: 'm/s²' }
      ],
      ranges: { read: { label: '切线读数时刻 t₀', min: 0, max: 8, step: 0.5, def: 2, unit: 's' }, tA: { label: '面积区间起点 t_A', min: 0, max: 8, step: 0.5, def: 0, unit: 's' }, tB: { label: '面积区间终点 t_B', min: 0, max: 8, step: 0.5, def: 8, unit: 's' } },
      defaultOn: { showB: false, showTangent: true },
      area: { unit: 'm', signed: '位移（代数和）', abs: '路程（绝对值和）', pos: '轴上正面积', neg: '轴下负面积' },
      trap: '斜率=加速度、面积=位移（不是 m² 的曲线下面积）；轴下面积算负位移，代数和是位移、绝对值和才是路程；两线交点=速度相等，不是相遇；t≥0。'
    },
    it: {
      key: 'it', title: 'i–t（电流—时间）图像', basis: 'C', basisText: 'A 级 I=q/t（必修三 03:96）＋ C 级推论 [待核]：面积=电荷量由 I=q/t 推出，教材未直接表述',
      timeAxis: true, hasArea: true, showTangent: false, showB: false, noSlopeMeaning: true,
      axes: { x: { label: 't', unit: 's', min: 0, max: 6, step: 1 }, y: { label: 'i', unit: 'A', min: -2, max: 3, step: 0.5 } },
      params: [
        { key: 'I1', label: '第一段电流 I₁', min: -2, max: 3, step: 0.5, def: 2, unit: 'A' },
        { key: 'I2', label: '第二段电流 I₂', min: -2, max: 3, step: 0.5, def: -1, unit: 'A' },
        { key: 't1', label: '换向时刻 t₁', min: 0.5, max: 5.5, step: 0.5, def: 3, unit: 's' }
      ],
      ranges: { read: { label: '瞬时电流时刻 t₀', min: 0, max: 6, step: 0.5, def: 2, unit: 's' }, tA: { label: '统计起点 t_A', min: 0, max: 6, step: 0.5, def: 0, unit: 's' }, tB: { label: '统计终点 t_B', min: 0, max: 6, step: 0.5, def: 6, unit: 's' } },
      defaultOn: { showB: false, showTangent: false },
      area: { unit: 'C', signed: '净电荷量 q = ∫i dt', abs: '累计电荷量（绝对值和）', pos: '正向电荷量', neg: '反向电荷量' },
      trap: '面积是电荷量 q（库仑 C），不是电能（电能还要乘 U）！过 t 轴表示电流方向反向。有效值靠发热等效定义（选必二 03:151），绝不能由面积直接得出；本图不给斜率编物理意义。'
    },
    ui: {
      key: 'ui', title: 'U–I / I–U（欧姆定律与伏安特性）', basis: 'A', basisText: 'A 级：U–I 斜率=R（必修三 03:176、178、194）；I–U 伏安特性斜率=1/R（03:272–277）',
      timeAxis: false, hasArea: false, showTangent: false, showB: false,
      axes: { x: { label: 'I', unit: 'A', min: 0, max: 0.6, step: 0.1 }, y: { label: 'U', unit: 'V', min: -0.5, max: 6, step: 1 } },
      selects: [
        { key: 'axisOrder', label: '轴序（必须显式选）', options: [{ v: 'UI', text: 'U–I（横 I 纵 U，斜率 = R）' }, { v: 'IU', text: 'I–U 伏安特性曲线（横 U 纵 I，斜率 = 1/R）' }] },
        { key: 'mode', label: '元件模型', options: [{ v: 'linear', text: '线性定值电阻（过原点直线）' }, { v: 'lamp', text: '小灯泡（非线性：R 随温度变化）' }, { v: 'diode', text: '二极管（分段近似模型，强制 I–U）' }] }
      ],
      params: [
        { key: 'R', label: '定值电阻 R（线性）', min: 5, max: 20, step: 1, def: 10, unit: 'Ω' }
      ],
      ranges: { read: { label: '工作点横坐标取值', min: 0, max: 0.6, step: 0.01, def: 0.3, unit: 'A' } },
      defaultOn: { showB: false, showTangent: false },
      trap: '先看清横纵轴序！U–I（横 I 纵 U）斜率=R，I–U（横 U 纵 I）斜率=1/R，结论相反。非线性元件的电阻只取该点 U/I，不能用切线斜率冒充 R。二极管曲线为本批分段近似教学模型。'
    }
  };

  function defaultState(key) {
    var p = PRESETS[key], s = { params: {}, ranges: {} };
    p.params.forEach(function (x) { s.params[x.key] = x.def; });
    Object.keys(p.ranges).forEach(function (k) { s.ranges[k] = p.ranges[k].def; });
    if (p.selects) p.selects.forEach(function (x) { s[x.key] = x.options[0].v; });
    Object.keys(p.defaultOn || {}).forEach(function (k) { s[k] = p.defaultOn[k]; });
    return s;
  }

  function uiAxes(axisOrder, mode) {
    if (axisOrder === 'IU') {
      return { x: { label: 'U', unit: 'V', min: mode === 'diode' ? -2 : 0, max: 6, step: 1 }, y: { label: 'I', unit: 'A', min: 0, max: 0.6, step: 0.1 } };
    }
    return { x: { label: 'I', unit: 'A', min: 0, max: 0.6, step: 0.1 }, y: { label: 'U', unit: 'V', min: -0.5, max: 6, step: 1 } };
  }

  /* 主入口：给定预设、参数状态与模型库，算出画布曲线/阴影/点 + 读数表行 + 提示 */
  function computeView(key, state, M, lib) {
    var p = PRESETS[key], P = state.params, R = state.ranges, notes = [], curves = [], points = [];
    var axes = key === 'ui' ? uiAxes(state.axisOrder, state.mode) : p.axes;
    var sigDigits = state.sigDigits || 2, dom, segsA, segsB = null, t0 = R.read, areaRange = null;

    if (key === 'xt') {
      segsA = M.mkSegments([{ kind: 'linear', from: 0, to: 10, k: P.v1, b: P.x0 }]);
      segsB = M.mkSegments([{ kind: 'linear', from: 0, to: 10, k: P.v2, b: P.x0b }]);
      curves.push({ segs: segsA, label: '甲：x₁ = ' + P.x0 + ' + ' + P.v1 + 't', color: '#2563eb' });
      if (state.showB) curves.push({ segs: segsB, label: '乙：x₂ = ' + P.x0b + ' + ' + P.v2 + 't', color: '#d97706' });
      else segsB = null;
      dom = { min: 0, max: 10 };
      var xVal = M.evalAt(segsA, t0), sl = M.slopeAt(segsA, t0), av = M.avgSlope(segsA, Math.min(R.tA, R.tB), Math.max(R.tA, R.tB));
      var vTxt = xVal === null ? '超出定义域' : M.exactWithLib(xVal, sigDigits, lib).decimal + ' m';
      var vVel = sl ? (sl.value > 0 ? '正向' : sl.value < 0 ? '反向' : '静止') : '—';
      var rows = [
        ['t₀ 时刻位置 x(t₀)', vTxt],
        ['斜率 = 瞬时速度 v', sl ? M.formatSig(sl.value, sigDigits) + ' m/s（' + vVel + '）' : '—'],
        ['平均速度（' + M.formatSig(Math.min(R.tA, R.tB), sigDigits) + '–' + M.formatSig(Math.max(R.tA, R.tB), sigDigits) + ' s）', av ? M.formatSig(av.value, sigDigits) + ' m/s' : '—'],
        ['纵轴截距 = 初位置 x₀', M.formatSig(M.interceptY(segsA), sigDigits) + ' m']
      ];
      points.push({ x: t0, y: xVal, label: '读数点' });
      if (state.showTangent && sl && xVal !== null) points.tangent = { segs: segsA, x0: t0, y0: xVal, k: sl.value, label: '切线斜率 = v = ' + M.formatSig(sl.value, sigDigits) + ' m/s' };
      if (state.showB) {
        var its = M.intersections(segsA, segsB, 0, 10);
        if (its.length) {
          its.slice(0, 3).forEach(function (it, i) {
            points.push({ x: it.x, y: it.y, label: '相遇', highlight: true });
            rows.push(['交点 ' + (i + 1) + '（物理含义：相遇）', 't = ' + M.formatSig(it.x, sigDigits) + ' s，x = ' + M.formatSig(it.y, sigDigits) + ' m（同一时刻同一位置）']);
          });
        } else rows.push(['两线交点', '在 t∈[0,10] s 内两线未相遇（或需调初位置/速度）']);
      }
      return pack(p, axes, curves, rows, notes, sigDigits, { areaRange: null, work: { x: t0, y: xVal }, points: points, dom: dom });

    } else if (key === 'vt') {
      var k1 = P.t1 > 0 ? P.vp / P.t1 : 0, b2 = P.vp - P.a2 * P.t1;
      segsA = M.mkSegments([{ kind: 'linear', from: 0, to: P.t1, k: k1, b: 0 }, { kind: 'linear', from: P.t1, to: 8, k: P.a2, b: b2 }]);
      segsB = M.mkSegments([{ kind: 'linear', from: 0, to: 8, k: 1, b: 4 }]); /* 乙：v=4+t，与甲默认在 t=4、v=8 速度相等 */
      curves.push({ segs: segsA, label: '甲车 v_A(t)', color: '#2563eb' });
      if (state.showB) curves.push({ segs: segsB, label: '乙车 v_B = 4 + t', color: '#d97706' });
      else segsB = null;
      dom = { min: 0, max: 8 };
      var aStart = Math.min(R.tA, R.tB), aEnd = Math.max(R.tA, R.tB);
      areaRange = { a: aStart, b: aEnd, unit: p.area.unit };
      var st = M.areaStats(segsA, aStart, aEnd), slV = M.slopeAt(segsA, t0), avV = M.avgSlope(segsA, aStart, aEnd), v0 = M.evalAt(segsA, t0);
      var exD = M.exactWithLib(st.signedArea, sigDigits, lib), exL = M.exactWithLib(st.absArea, sigDigits, lib);
      var uNote = M.mulUnit('m/s', 's') === p.area.unit ? '单位校验 m/s·s = m ✓' : '单位异常';
      var rowsV = [
        ['t₀ 时刻瞬时速度 v(t₀)', M.formatSig(v0, sigDigits) + ' m/s'],
        ['切线斜率 = 瞬时加速度 a', slV ? M.formatSig(slV.value, sigDigits) + ' m/s²' + (slV.atCorner ? '（在分段交接处，左右斜率不同！）' : '') : '—'],
        ['区间平均加速度 Δv/Δt（与瞬时加速度区分）', avV ? M.formatSig(avV.value, sigDigits) + ' m/s²' : '—'],
        ['纵轴截距 = 初速度 v₀', M.formatSig(M.interceptY(segsA), sigDigits) + ' m/s'],
        ['面积 → ' + p.area.signed + '（' + M.formatSig(aStart, sigDigits) + '–' + M.formatSig(aEnd, sigDigits) + ' s）', (exD.hasExact ? exD.exact + ' = ' : '') + exD.decimal + ' m（' + uNote + '）'],
        ['　轴上正面积 / 轴下负面积', '+' + M.formatSig(st.posArea, sigDigits) + ' m / ' + M.formatSig(st.negArea, sigDigits) + ' m'],
        [p.area.abs, (exL.hasExact ? exL.exact + ' = ' : '') + exL.decimal + ' m']
      ];
      if (slV && slV.atCorner) notes.push('当前读数点 t₀ 落在分段交接折点上：左右两段加速度不同，请把 t₀ 滑块移进某一段内读该段加速度。');
      points.push({ x: t0, y: v0, label: '切点' });
      if (state.showTangent && slV && v0 !== null) points.tangent = { segs: segsA, x0: t0, y0: v0, k: slV.value, label: '切线斜率 = a = ' + M.formatSig(slV.value, sigDigits) + ' m/s²' };
      if (state.showB) {
        var iv = M.intersections(segsA, segsB, 0, 8);
        if (iv.length) iv.slice(0, 3).forEach(function (it, i) {
          points.push({ x: it.x, y: it.y, label: '速度相等', highlight: true });
          rowsV.push(['交点 ' + (i + 1) + '（物理含义：速度相等，非相遇）', 't = ' + M.formatSig(it.x, sigDigits) + ' s，v = ' + M.formatSig(it.y, sigDigits) + ' m/s（常对应间距极值临界）']);
        });
      }
      return pack(p, axes, curves, rowsV, notes, sigDigits, { areaRange: areaRange, work: { x: t0, y: v0 }, points: points, dom: dom });

    } else if (key === 'it') {
      segsA = M.mkSegments([{ kind: 'const', from: 0, to: P.t1, v: P.I1 }, { kind: 'const', from: P.t1, to: 6, v: P.I2 }]);
      curves.push({ segs: segsA, label: '电流 i(t)（分段恒定）', color: '#2563eb' });
      dom = { min: 0, max: 6 };
      var iA = Math.min(R.tA, R.tB), iB = Math.max(R.tA, R.tB);
      areaRange = { a: iA, b: iB, unit: 'C' };
      var stI = M.areaStats(segsA, iA, iB), ivI = M.evalAt(segsA, t0), rms = M.rmsCurrent(segsA, iA, iB), qTot = M.integrate(segsA, 0, 6);
      var peak = Math.max(Math.abs(P.I1), Math.abs(P.I2)), avgI = (iB - iA) > 1e-9 ? stI.signedArea / (iB - iA) : null;
      var uIt = M.mulUnit('A', 's') === p.area.unit ? '单位校验 A·s = C ✓' : '单位异常';
      var rowsI = [
        ['t₀ 时刻瞬时电流 i(t₀)', M.formatSig(ivI, sigDigits) + ' A（' + (ivI > 0 ? '正向' : ivI < 0 ? '反向（过 t 轴反向）' : '零') + '）'],
        ['峰值电流 max|i|（分段恒定最大值）', M.formatSig(peak, sigDigits) + ' A'],
        ['电荷量 q = ∫i dt（代数和，C 级 [待核]）', M.formatSig(stI.signedArea, sigDigits) + ' C（' + uIt + '）'],
        ['　正向电量 / 反向电量 / 绝对值和', '+' + M.formatSig(stI.posArea, sigDigits) + ' C / ' + M.formatSig(stI.negArea, sigDigits) + ' C / ' + M.formatSig(stI.absArea, sigDigits) + ' C'],
        ['平均电流 Ī = q/Δt（≠ 有效值）', avgI === null ? '—' : M.formatSig(avgI, sigDigits) + ' A'],
        ['等效发热有效值 I_eff = √(mean(i²))', rms === null ? '—' : M.formatSig(rms, sigDigits) + ' A（发热等效，不由面积得出）']
      ];
      notes.push('C 级推论 [待核]：i–t 面积=电荷量由 I=q/t（必修三 03:96）推出，教材未直接表述，课堂引用时说明推导关系。');
      notes.push('本图不提供「斜率物理意义」读数：除自感外高中一般不赋 di/dt 物理含义，斜率也不是电阻、不是电能。');
      points.push({ x: t0, y: ivI, label: '瞬时电流' });
      return pack(p, axes, curves, rowsI, notes, sigDigits, { areaRange: areaRange, work: { x: t0, y: ivI }, points: points, dom: dom });

    } else { /* ui */
      var ao = state.axisOrder, mode = state.mode;
      if (mode === 'diode' && ao === 'UI') { ao = 'IU'; state.axisOrder = 'IU'; axes = uiAxes('IU', mode); notes.push('二极管伏安特性按教材常用 I–U（横 U 纵 I）轴序展示，已自动切到 I–U。'); }
      var readSpec = ao === 'UI' ? { label: '工作点电流 I₀', min: 0, max: 0.6, step: 0.01, unit: 'A' } : { label: '工作点电压 U₀', min: 0, max: 6, step: 0.1, unit: 'V' };
      if (mode === 'diode') readSpec = { label: '工作点电压 U₀', min: -1, max: 4, step: 0.05, unit: 'V' };
      var rx = Math.min(Math.max(R.read, readSpec.min), readSpec.max), physicalU, physicalI, rowsU = [], slopeRow, RPoint = null;
      if (mode === 'linear') {
        var k = ao === 'UI' ? P.R : 1 / P.R;
        segsA = M.mkSegments([{ kind: 'linear', from: axes.x.min, to: axes.x.max, k: k, b: 0 }]);
        var yvL = M.evalAt(segsA, rx), sL = M.slopeAt(segsA, rx);
        physicalU = ao === 'UI' ? yvL : rx; physicalI = ao === 'UI' ? rx : yvL;
        var Rv = M.resistance(physicalU, physicalI); RPoint = Rv;
        slopeRow = ao === 'UI'
          ? ['图线斜率（U–I：斜率 = R）', M.formatSig(sL.value, sigDigits) + ' Ω（斜率 = R = ' + M.formatSig(Rv, sigDigits) + ' Ω）']
          : ['图线斜率（I–U：斜率 = 1/R）', M.formatSig(sL.value, sigDigits) + ' A/V（即 S；1/R = ' + M.formatSig(1 / P.R, sigDigits) + '）'];
        curves.push({ segs: segsA, label: ao === 'UI' ? 'U = R·I 直线（R = ' + P.R + ' Ω）' : 'I = U/R 过原点直线（R = ' + P.R + ' Ω）', color: '#2563eb' });
        rowsU.push(['纵轴截距', '0（过原点直线）']);
        rowsU.push(['轴序斜率规律提醒', ao === 'UI' ? '当前横 I 纵 U：线越陡 → R 越大' : '当前横 U 纵 I：线越陡 → 1/R 越大，即 R 越小（结论与 U–I 相反）']);
      } else if (mode === 'lamp') {
        /* 物理 I = k·U^1.5（k=0.04：U=4 V 时 I=0.32 A，R=12.5 Ω）；按轴序写显式函数 */
        var kk = 0.04, pp = 1.5;
        if (ao === 'IU') segsA = M.mkSegments([{ kind: 'pow', from: 0, to: 6, k: kk, p: pp }]);
        else segsA = M.mkSegments([{ kind: 'pow', from: 0, to: 0.6, k: Math.pow(kk, -1 / pp), p: 1 / pp }]);
        var yvM = M.evalAt(segsA, rx), sM = M.slopeAt(segsA, rx);
        physicalU = ao === 'UI' ? yvM : rx; physicalI = ao === 'UI' ? rx : yvM;
        var Rm = M.resistance(physicalU, physicalI); RPoint = Rm;
        slopeRow = ['图线切线斜率（非线性元件：切勿当 R）', M.formatSig(sM.value, sigDigits) + (ao === 'UI' ? ' Ω' : ' A/V') + ' —— 电阻请用上一行 U/I'];
        curves.push({ segs: segsA, label: '小灯泡非线性曲线（教学模型 I = 0.04·U^1.5）', color: '#2563eb' });
        rowsU.push(['元件性质', '非线性（温度升高 R 增大），只能逐点算 R = U/I']);
      } else { /* diode */
        /* 分段近似模型（IU 轴）：U<0.6 V 截止区电流近似 0；U≥0.6 V 近似线性导通 I=0.12(U−0.6) */
        segsA = M.mkSegments([{ kind: 'const', from: -2, to: 0.6, v: 0 }, { kind: 'linear', from: 0.6, to: 6, k: 0.12, b: -0.072 }]);
        var yvD = M.evalAt(segsA, rx), sD = M.slopeAt(segsA, rx);
        physicalU = rx; physicalI = yvD;
        RPoint = M.resistance(physicalU, physicalI);
        slopeRow = ['图线切线斜率（分段微分斜率，非静态 R）', M.formatSig(sD.value, sigDigits) + ' A/V（截止段近似 0，导通段较陡）'];
        curves.push({ segs: segsA, label: '二极管分段近似模型（非实测数据）', color: '#2563eb' });
        rowsU.push(['当前分段', physicalU < 0.6 ? '截止/未充分导通段（U < 0.6 V，I 近似为 0）' : '正向导通段（分段线性近似）']);
      }
      rowsU.unshift(['工作点电压 U', M.formatSig(physicalU, sigDigits) + ' V']);
      rowsU.splice(1, 0, ['工作点电流 I', M.formatSig(physicalI, sigDigits) + ' A']);
      rowsU.splice(2, 0, ['电阻 R = U/I（物理定义，非切线斜率）', (RPoint === null || RPoint === undefined) ? '电流为 0（截止/开路），不按 U/I 给有限 R' : M.formatSig(RPoint, sigDigits) + ' Ω']);
      rowsU.splice(3, 0, slopeRow);
      points.push({ x: rx, y: yvOf(curves[0].segs, rx), label: '工作点' });
      var slT = sL || sM || sD;
      if (state.showTangent && slT) {
        var yvT = yvOf(curves[0].segs, rx);
        points.tangent = { segs: curves[0].segs, x0: rx, y0: yvT, k: slT.value, label: '切线（斜率不作 R）' };
      }
      var outU = pack(p, axes, curves, rowsU, notes, sigDigits, { areaRange: null, work: { x: rx, y: yvOf(curves[0].segs, rx) }, points: points, dom: { min: axes.x.min, max: axes.x.max } });
      outU.axisOrder = ao; outU.mode = mode; outU.readSpec = readSpec;
      return outU;
    }

    function yvOf(segs, x) { return M.evalAt(segs, x); }
  }

  function pack(p, axes, curves, rows, notes, sigDigits, extra) {
    /* 逐曲线采样点（供画布绘制，分段断点保留跳跃） */
    var polylines = curves.map(function (c) {
      var pts = [];
      c.segs.forEach(function (s) {
        var N = s.kind === 'linear' || s.kind === 'const' ? 2 : 120, i0 = s.from, i1 = s.to;
        var segPts = [];
        for (var i = 0; i <= N; i++) { var x = i0 + (i1 - i0) * i / N; segPts.push([x, s.fn(x)]); }
        pts.push(segPts);
      });
      return { label: c.label, color: c.color, parts: pts };
    });
    return { preset: p, axes: axes, curves: curves, polylines: polylines, rows: rows, notes: notes, sigDigits: sigDigits, areaRange: extra.areaRange, work: extra.work, points: extra.points, dom: extra.dom };
  }

  return { PRESETS: PRESETS, defaultState: defaultState, computeView: computeView, uiAxes: uiAxes };
});
