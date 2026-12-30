/* 巧传成范 · 二级结论库（数学 / 物理 / 化学）
 * 每条都写清：由哪些基础公式推出、推导步骤、适用条件、反例 / 易错边界、思维方法。
 * 只用基础公式与教材结论复核，不把“计算步骤”冒充推导。
 */
(function () {
  var F = window.MOJU_FORMULAS_EXTRA = window.MOJU_FORMULAS_EXTRA || [];
  var bridge = window.MOJU_FORMULA_BRIDGE = window.MOJU_FORMULA_BRIDGE || {};
  bridge.notes = bridge.notes || {};

  function calcFmt(n) {
    return window.MOJU_CALC_FMT ? window.MOJU_CALC_FMT(n) : String(n);
  }

  function vars(list) {
    return (list || []).map(function (v) {
      return { k: v[0], label: v[1], def: v[2] === undefined ? 1 : v[2], unit: v[3] || '' };
    });
  }

  function addSec(id, cat, topic, name, formula, desc, v, expr, unit, meta) {
    var item = {
      id: 'sec-' + id, cat: cat, topic: topic, name: name, formula: formula, desc: desc,
      unit: unit || '', vars: vars(v), expr: expr, kind: 'secondary',
      methods: (meta && meta.methods) || [], from: (meta && meta.from) || []
    };
    F.push(item);
    return item;
  }

  function note(name, data) {
    bridge.notes[name] = data;
  }

  /* ---------------- 数学 ---------------- */

  addSec('tri-median', 'math', '二级结论 · 解三角形', '三角形中线长',
    'mₐ = ½√(2b² + 2c² − a²)',
    'a、b、c 为三角形三边，mₐ 为边 a 上的中线。由余弦定理在两条小三角形中消去互补角得到。',
    [['a', '边 a', 6], ['b', '边 b', 5], ['c', '边 c', 5]], '', '',
    { methods: ['数形结合', '模型建构'], from: ['余弦定理', '中线定义'] });
  F[F.length - 1].calc = function (v) {
    var s = 2 * v.b * v.b + 2 * v.c * v.c - v.a * v.a;
    if (s < 0) throw new Error('三边不满足三角形不等式');
    var m = 0.5 * Math.sqrt(s);
    return {
      value: m,
      steps: [
        '在 △ABC 中，M 为 BC 中点，AM=mₐ，BC=a。',
        '△ABM 与 △ACM 分别用余弦定理；∠AMB 与 ∠AMC 互补，余弦互为相反数。',
        '两式相加消去余弦项：b²+c²=2mₐ²+a²/2。',
        '整理得 mₐ=½√(2b²+2c²−a²) = ' + calcFmt(m) + '。'
      ]
    };
  };
  note('三角形中线长', {
    tag: '二级结论',
    from: ['余弦定理', '中线定义'],
    links: [{ name: '余弦定理', type: '推导自' }, { name: '三角形面积（两边夹角）', type: '同族' }],
    methods: ['数形结合', '模型建构'],
    condition: 'a、b、c 为同一三角形三边，且 mₐ 是边 a 上的中线；三边须满足三角形不等式。',
    use: '已知三边求中线、判断中线取值范围、解三角形综合题。',
    trap: '中线不是高。mₐ 只对应边 a 的中点；换成别的边要重排字母，不能直接套。',
    derive: [
      '在 △ABC 中，设 BC=a、CA=b、AB=c，M 为 BC 中点，AM=mₐ。',
      '在 △ABM 与 △ACM 中分别用余弦定理，∠AMB 与 ∠AMC 互补，余弦互为相反数。',
      '两式相加，余弦项消去：b²+c²=2mₐ²+a²/2。',
      '整理得 mₐ=½√(2b²+2c²−a²)。'
    ]
  });

  addSec('tri-area-coord', 'math', '二级结论 · 解析几何', '三角形面积坐标式',
    'S = ½|x₁(y₂−y₃) + x₂(y₃−y₁) + x₃(y₁−y₂)|',
    '已知三点坐标直接求三角形面积；本质是向量叉积的绝对值。',
    [['x1', 'x₁', 0], ['y1', 'y₁', 0], ['x2', 'x₂', 4], ['y2', 'y₂', 0], ['x3', 'x₃', 0], ['y3', 'y₃', 3]], '', '',
    { methods: ['数形结合', '化归转化'], from: ['坐标定义', '三角形面积（底×高）'] });
  F[F.length - 1].calc = function (v) {
    var s = v.x1 * (v.y2 - v.y3) + v.x2 * (v.y3 - v.y1) + v.x3 * (v.y1 - v.y2);
    var area = Math.abs(s) / 2;
    return {
      value: area,
      steps: [
        '把 A、B、C 三点坐标代入行列式：D=x₁(y₂−y₃)+x₂(y₃−y₁)+x₃(y₁−y₂)。',
        'D = ' + calcFmt(s) + '；面积 S=½|D|。',
        'S = ' + calcFmt(area) + '。'
      ]
    };
  };
  note('三角形面积坐标式', {
    tag: '二级结论',
    from: ['坐标定义', '三角形面积（底×高）'],
    links: [{ name: '两点距离', type: '同族' }, { name: '斜率', type: '同族' }, { name: '三角形面积（底×高）', type: '推导自' }],
    methods: ['数形结合', '化归转化'],
    condition: '三点不共线；坐标顺序任意，最后取绝对值。',
    use: '格点三角形面积、判断三点共线、解析几何中快速算面积。',
    trap: '漏绝对值会得负数；三点共线时 D=0、面积为 0，不能反过来由面积为 0 推“形状不存在”。',
    derive: [
      '把 A 平移到原点，B−A=(x₂−x₁,y₂−y₁)，C−A=(x₃−x₁,y₃−y₁)。',
      '平行四边形面积 = |(B−A)×(C−A)|，三角形面积取一半。',
      '展开叉积即得 S=½|x₁(y₂−y₃)+x₂(y₃−y₁)+x₃(y₁−y₂)|。'
    ]
  });

  addSec('ellipse-focal-radius', 'math', '二级结论 · 圆锥曲线', '椭圆焦半径（左焦点）',
    '|PF₁| = a + e·x₀',
    '椭圆 x²/a²+y²/b²=1，F₁(−c,0) 为左焦点，P(x₀,y₀) 在椭圆上；e=c/a。',
    [['a', '长半轴 a', 5], ['b', '短半轴 b', 4], ['x0', 'P 的横坐标 x₀', 3]], '', '',
    { methods: ['数形结合', '等价转化'], from: ['椭圆焦距参数', '两点距离'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.a > 0) || !(v.b > 0) || v.b >= v.a) throw new Error('需满足 a>b>0');
    if (Math.abs(v.x0) > v.a) throw new Error('x₀ 必须在 [−a,a] 内');
    var c = Math.sqrt(v.a * v.a - v.b * v.b);
    var e = c / v.a;
    var r = v.a + e * v.x0;
    return {
      value: r,
      steps: [
        'c=√(a²−b²)=' + calcFmt(c) + '，e=c/a=' + calcFmt(e) + '。',
        '左焦点焦半径 |PF₁|=a+e·x₀。',
        '代入：' + calcFmt(v.a) + ' + ' + calcFmt(e) + '×' + calcFmt(v.x0) + ' = ' + calcFmt(r) + '。'
      ]
    };
  };
  note('椭圆焦半径（左焦点）', {
    tag: '二级结论',
    from: ['椭圆焦距参数', '两点距离'],
    links: [{ name: '椭圆焦距参数', type: '推导自' }, { name: '两点距离', type: '推导自' }, { name: '椭圆离心率', type: '同族' }],
    methods: ['数形结合', '等价转化'],
    condition: '焦点在 x 轴，F₁ 为左焦点，P 的横坐标 x₀∈[−a,a]；焦点在 y 轴时把 x₀ 换成 y₀。',
    use: '已知横坐标求焦半径、焦点弦、焦点三角形。',
    trap: '左焦点用 a+e x₀，右焦点用 a−e x₀；符号跟焦点走，不要背成同一个。',
    derive: [
      '设 P(x₀,y₀)，F₁(−c,0)，椭圆定义给出 |PF₁|+|PF₂|=2a。',
      '把 |PF₁|²=(x₀+c)²+y₀² 中的 y₀² 用 b²(1−x₀²/a²) 消去。',
      '整理得 |PF₁|²=(a+ex₀)²；因 a+ex₀>0，开方得 |PF₁|=a+ex₀。'
    ]
  });

  addSec('ellipse-focal-chord', 'math', '二级结论 · 圆锥曲线', '椭圆焦点弦长（倾斜角）',
    'L = 2ab² / (a² − c²cos²θ)',
    '过椭圆焦点、与 x 轴正方向成 θ 角的弦长；θ=90° 时退化为通径 2b²/a。',
    [['a', '长半轴 a', 5], ['b', '短半轴 b', 4], ['theta', '弦的倾斜角 θ（°）', 90]], '', '',
    { methods: ['数形结合', '参数化', '对称'], from: ['椭圆焦半径', '椭圆焦距参数'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.a > 0) || !(v.b > 0) || v.b >= v.a) throw new Error('需满足 a>b>0');
    var c = Math.sqrt(v.a * v.a - v.b * v.b);
    var cos = Math.cos(v.theta * Math.PI / 180);
    var den = v.a * v.a - c * c * cos * cos;
    if (Math.abs(den) < 1e-12) throw new Error('θ=0 时长轴情形需单独处理');
    var len = 2 * v.a * v.b * v.b / den;
    return {
      value: len,
      steps: [
        'c=√(a²−b²)=' + calcFmt(c) + '。',
        '分母 a²−c²cos²θ = ' + calcFmt(den) + '。',
        'L=2ab²/(a²−c²cos²θ) = ' + calcFmt(len) + '。'
      ]
    };
  };
  note('椭圆焦点弦长（倾斜角）', {
    tag: '二级结论',
    from: ['椭圆焦半径', '椭圆焦距参数'],
    links: [{ name: '椭圆焦半径（左焦点）', type: '推导自' }, { name: '椭圆焦距参数', type: '推导自' }, { name: '椭圆离心率', type: '同族' }],
    methods: ['数形结合', '参数化', '对称'],
    condition: '焦点在 x 轴，弦过焦点，θ 为弦与 x 轴正方向的夹角；θ=0 时长轴情形要单独写。',
    use: '焦点弦长、通径、焦点弦最值；选填题可先估通径再验算。',
    trap: '通径是 θ=90° 的特例 2b²/a，不是 2b；θ=0 时分母 a²−c²=b²，结果 2a，不能直接套错符号。',
    derive: [
      '设过焦点 F(c,0) 的弦参数式为 x=c+r cosθ，y=r sinθ（r 为有向距离）。',
      '代入椭圆方程，整理得 (a²−c²cos²θ)r²+2b²c cosθ·r−b⁴=0。',
      '由韦达定理得 r₁+r₂ 与 r₁r₂，弦长 L=|r₁−r₂|=√((r₁+r₂)²−4r₁r₂)。',
      '化简得 L=2ab²/(a²−c²cos²θ)。'
    ]
  });

  addSec('ellipse-midpoint', 'math', '二级结论 · 圆锥曲线', '椭圆中点弦斜率',
    'k = −b²x₀ / (a²y₀)',
    '椭圆 x²/a²+y²/b²=1 上以 M(x₀,y₀) 为中点的弦，其斜率 k 由点差法给出。',
    [['a', '长半轴 a', 5], ['b', '短半轴 b', 4], ['x0', '中点横坐标 x₀', 2], ['y0', '中点纵坐标 y₀', 1.5]], '', '',
    { methods: ['点差法', '数形结合'], from: ['斜率', '椭圆标准方程'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.a > 0) || !(v.b > 0)) throw new Error('a、b 必须为正');
    if (Math.abs(v.y0) < 1e-12) throw new Error('y₀=0 时弦竖直，斜率不存在');
    if ((v.x0 * v.x0) / (v.a * v.a) + (v.y0 * v.y0) / (v.b * v.b) >= 1) throw new Error('中点必须在椭圆内部');
    var k = -v.b * v.b * v.x0 / (v.a * v.a * v.y0);
    return {
      value: k,
      steps: [
        '设弦两端 A(x₁,y₁)、B(x₂,y₂)，中点 M(x₀,y₀)。',
        '两点都在椭圆上，两式相减并用平方差分解。',
        'k=(y₁−y₂)/(x₁−x₂)=−b²(x₁+x₂)/(a²(y₁+y₂))。',
        '代入 x₁+x₂=2x₀、y₁+y₂=2y₀，得 k=−b²x₀/(a²y₀) = ' + calcFmt(k) + '。'
      ]
    };
  };
  note('椭圆中点弦斜率', {
    tag: '二级结论',
    from: ['斜率', '椭圆标准方程'],
    links: [{ name: '斜率', type: '推导自' }, { name: '椭圆焦距参数', type: '同族' }, { name: '韦达定理 · 两根之和', type: '同族' }],
    methods: ['点差法', '数形结合'],
    condition: 'M 必须在椭圆内部，y₀≠0；y₀=0 时弦竖直，斜率不存在。',
    use: '中点弦方程、斜率积定值、轨迹问题。',
    trap: 'M 在椭圆外时“以 M 为中点的弦”不存在；先验 (x₀²/a²+y₀²/b²)<1。',
    derive: [
      '设 A(x₁,y₁)、B(x₂,y₂) 在椭圆上，M(x₀,y₀) 为中点。',
      '两式相减：(x₁²−x₂²)/a²+(y₁²−y₂²)/b²=0。',
      '分解平方差，整理得 (y₁−y₂)/(x₁−x₂)=−b²(x₁+x₂)/(a²(y₁+y₂))。',
      '代入中点坐标，得 k=−b²x₀/(a²y₀)。'
    ]
  });

  addSec('parabola-focal-chord', 'math', '二级结论 · 圆锥曲线', '抛物线焦点弦长（倾斜角）',
    'L = 2p / sin²θ',
    '抛物线 y²=2px 过焦点、与 x 轴正方向成 θ 角的弦长；θ=90° 时为通径 2p。',
    [['p', '焦准距 p', 2], ['theta', '弦的倾斜角 θ（°）', 90]], '', '',
    { methods: ['数形结合', '参数化'], from: ['抛物线焦点横坐标', '两点距离'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.p > 0)) throw new Error('p 必须为正');
    var sin = Math.sin(v.theta * Math.PI / 180);
    if (Math.abs(sin) < 1e-12) throw new Error('θ=0 时弦不存在（与对称轴平行）');
    var len = 2 * v.p / (sin * sin);
    return {
      value: len,
      steps: [
        '焦点 F(p/2,0)，设过 F 的弦参数式 x=p/2+r cosθ，y=r sinθ。',
        '代入 y²=2px，整理得 r²sin²θ−2pr cosθ−p²=0。',
        '由韦达定理与弦长 |r₁−r₂|，化简得 L=2p/sin²θ。',
        '代入 θ=' + calcFmt(v.theta) + '°，L = ' + calcFmt(len) + '。'
      ]
    };
  };
  note('抛物线焦点弦长（倾斜角）', {
    tag: '二级结论',
    from: ['抛物线焦点横坐标', '两点距离'],
    links: [{ name: '抛物线焦点横坐标', type: '推导自' }, { name: '两点距离', type: '同族' }, { name: '韦达定理 · 两根之和', type: '同族' }],
    methods: ['数形结合', '参数化'],
    condition: '抛物线 y²=2px（p>0），弦过焦点，θ 为弦与 x 轴正方向夹角；θ=0 时弦与对称轴平行，不交于两点。',
    use: '焦点弦长、通径、焦点弦最短问题。',
    trap: 'p 是焦准距，焦点坐标是 (p/2,0)，不是 (p,0)；θ=90° 才是通径 2p。',
    derive: [
      '焦点 F(p/2,0)，设弦的参数式为 x=p/2+r cosθ，y=r sinθ。',
      '代入 y²=2px，整理得 r²sin²θ−2pr cosθ−p²=0。',
      '由韦达定理，r₁+r₂=2p cosθ/sin²θ，r₁r₂=−p²/sin²θ。',
      '弦长 |r₁−r₂|=√((r₁+r₂)²−4r₁r₂)=2p/sin²θ。'
    ]
  });

  addSec('parabola-focal-product', 'math', '二级结论 · 圆锥曲线', '抛物线焦点弦定值',
    'y₁y₂ = −p²；x₁x₂ = p²/4',
    '抛物线 y²=2px 的焦点弦两端 A(x₁,y₁)、B(x₂,y₂) 的乘积定值。',
    [['p', '焦准距 p', 2]], '', '',
    { methods: ['设而不求', '韦达定理'], from: ['抛物线焦点横坐标', '韦达定理 · 两根之积'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.p > 0)) throw new Error('p 必须为正');
    return {
      display: 'y₁y₂ = ' + calcFmt(-v.p * v.p) + '；x₁x₂ = ' + calcFmt(v.p * v.p / 4),
      steps: [
        '设焦点弦 x=my+p/2，代入 y²=2px。',
        '得 y²−2pmy−p²=0，由韦达定理 y₁y₂=−p²。',
        'x₁x₂=(y₁²/2p)(y₂²/2p)=(y₁y₂)²/(4p²)=p²/4。'
      ]
    };
  };
  note('抛物线焦点弦定值', {
    tag: '二级结论',
    from: ['抛物线焦点横坐标', '韦达定理 · 两根之积'],
    links: [{ name: '抛物线焦点横坐标', type: '推导自' }, { name: '韦达定理 · 两根之积', type: '推导自' }, { name: '抛物线焦点弦长（倾斜角）', type: '同族' }],
    methods: ['设而不求', '韦达定理'],
    condition: '只对过焦点的弦成立；不过焦点的弦没有这两个定值。',
    use: '焦点弦乘积、向量数量积、定值证明。',
    trap: 'y₁y₂ 是 −p²，不是 +p²；x₁x₂ 是 p²/4，不是 p²/2。',
    derive: [
      '设过焦点 (p/2,0) 的直线 x=my+p/2。',
      '代入 y²=2px，得 y²−2pmy−p²=0。',
      '由韦达定理 y₁y₂=−p²；再由 x=y²/(2p) 得 x₁x₂=p²/4。'
    ]
  });

  addSec('parabola-midpoint', 'math', '二级结论 · 圆锥曲线', '抛物线中点弦斜率',
    'k = p / y₀',
    '抛物线 y²=2px 上以 M(x₀,y₀) 为中点的弦，其斜率由点差法给出。',
    [['p', '焦准距 p', 2], ['y0', '中点纵坐标 y₀', 2]], '', '',
    { methods: ['点差法', '设而不求'], from: ['斜率', '抛物线焦点横坐标'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.p > 0)) throw new Error('p 必须为正');
    if (Math.abs(v.y0) < 1e-12) throw new Error('y₀=0 时弦竖直，斜率不存在');
    var k = v.p / v.y0;
    return {
      value: k,
      steps: [
        '设 A(x₁,y₁)、B(x₂,y₂) 在抛物线上，M(x₀,y₀) 为中点。',
        '两式相减：y₁²−y₂²=2p(x₁−x₂)。',
        'k=(y₁−y₂)/(x₁−x₂)=2p/(y₁+y₂)=p/y₀。',
        '代入 y₀=' + calcFmt(v.y0) + '，k = ' + calcFmt(k) + '。'
      ]
    };
  };
  note('抛物线中点弦斜率', {
    tag: '二级结论',
    from: ['斜率', '抛物线焦点横坐标'],
    links: [{ name: '斜率', type: '推导自' }, { name: '抛物线焦点横坐标', type: '同族' }, { name: '韦达定理 · 两根之和', type: '同族' }],
    methods: ['点差法', '设而不求'],
    condition: 'M 在抛物线内部，y₀≠0；y₀=0 时弦竖直，斜率不存在。',
    use: '中点弦方程、斜率定值、轨迹问题。',
    trap: '分母是 y₀，不是 2y₀；p 是焦准距，不是焦点横坐标。',
    derive: [
      '设 A(x₁,y₁)、B(x₂,y₂) 在 y²=2px 上，M(x₀,y₀) 为中点。',
      '两式相减得 (y₁−y₂)(y₁+y₂)=2p(x₁−x₂)。',
      '所以 k=2p/(y₁+y₂)=p/y₀。'
    ]
  });

  /* ---------------- 物理 ---------------- */

  addSec('kinema-dx', 'physics', '二级结论 · 运动学', '匀变速位移差',
    'Δx = aT²',
    '匀变速直线运动中，连续相等时间间隔 T 内的位移差恒定；推广 x_m−x_n=(m−n)aT²。',
    [['a', '加速度 a', 2], ['t', '时间间隔 T', 0.1]], 'a*t^2', 'm',
    { methods: ['理想模型', '对称'], from: ['匀变速直线运动 · 位移', '匀变速直线运动 · 速度'] });
  F[F.length - 1].calc = function (v) {
    var dx = v.a * v.t * v.t;
    return {
      value: dx,
      steps: [
        '第 n 个 T 内位移 x_n=v₀T+(n−½)aT²，第 n+1 个 T 内位移 x_{n+1}=v₀T+(n+½)aT²。',
        '相邻两段相减：Δx=x_{n+1}−x_n=aT²。',
        '代入 a=' + calcFmt(v.a) + '、T=' + calcFmt(v.t) + '，Δx = ' + calcFmt(dx) + ' m。'
      ]
    };
  };
  note('匀变速位移差', {
    tag: '二级结论',
    from: ['匀变速直线运动 · 位移', '匀变速直线运动 · 速度'],
    links: [{ name: '匀变速直线运动 · 位移', type: '推导自' }, { name: '匀变速直线运动 · 速度', type: '推导自' }, { name: '自由落体高度', type: '同族' }],
    methods: ['理想模型', '对称'],
    condition: '必须是匀变速直线运动，且时间间隔连续、相等；纸带实验要先保证相邻计数点时间间隔相同。',
    use: '纸带求加速度、判断是否匀变速、追及问题。',
    trap: '“连续”两字不能丢；若中间隔了一段，要用 x_m−x_n=(m−n)aT² 的推广式。',
    derive: [
      '第 n 个 T 内位移 x_n=v₀(nT)+½a(nT)²−[v₀((n−1)T)+½a((n−1)T)²]。',
      '展开得 x_n=v₀T+(n−½)aT²。',
      '相邻两项相减：x_{n+1}−x_n=aT²。'
    ]
  });

  addSec('kinema-mid', 'physics', '二级结论 · 运动学', '匀变速中间速度',
    'v_{t/2} = (v₀+v)/2；v_{x/2} = √((v₀²+v²)/2)',
    '中间时刻速度等于平均速度；位移中点速度是初末速度的均方根，且 v_{x/2}>v_{t/2}。',
    [['v0', '初速度 v₀', 0], ['v', '末速度 v', 10]], '', '',
    { methods: ['数形结合', '对称'], from: ['匀变速直线运动 · 速度', '匀变速直线运动 · 位移'] });
  F[F.length - 1].calc = function (v) {
    var vt = (v.v0 + v.v) / 2;
    var vx = Math.sqrt((v.v0 * v.v0 + v.v * v.v) / 2);
    return {
      display: 'v_{t/2} = ' + calcFmt(vt) + ' m/s；v_{x/2} = ' + calcFmt(vx) + ' m/s',
      steps: [
        'v-t 图是直线，梯形面积等于平均速度×时间，故 v_{t/2}=(v₀+v)/2。',
        '位移中点用 v²−v₀²=2ax 分段：v_{x/2}²−v₀²=2a(x/2)。',
        '联立得 v_{x/2}=√((v₀²+v²)/2)。',
        '由均值不等式，v_{x/2}≥v_{t/2}，仅匀速时取等。'
      ]
    };
  };
  note('匀变速中间速度', {
    tag: '二级结论',
    from: ['匀变速直线运动 · 速度', '匀变速直线运动 · 位移'],
    links: [{ name: '匀变速直线运动 · 速度', type: '推导自' }, { name: '匀变速直线运动 · 位移', type: '推导自' }, { name: '匀变速位移差', type: '同族' }],
    methods: ['数形结合', '对称'],
    condition: '匀变速直线运动；v₀、v 同向时直接代入，反向时先定正方向。',
    use: '纸带中间时刻速度、比较中间时刻与中间位置速度。',
    trap: 'v_{x/2} 是均方根，不是算术平均；只有匀速时两者相等。',
    derive: [
      'v-t 图面积 x=(v₀+v)t/2，所以平均速度 \u0305v=(v₀+v)/2。',
      '匀变速直线运动中，平均速度等于中间时刻瞬时速度，故 v_{t/2}=(v₀+v)/2。',
      '设位移中点速度 v_{x/2}，由 v²−v₀²=2ax 得 v_{x/2}²=(v₀²+v²)/2。',
      '开方得 v_{x/2}=√((v₀²+v²)/2)，且 v_{x/2}>v_{t/2}。'
    ]
  });

  addSec('projectile-angle', 'physics', '二级结论 · 平抛', '平抛速度偏角',
    'tanθ_v = 2tanθ_x',
    '平抛运动中，速度偏角的正切等于位移偏角正切的两倍；速度反向延长线过水平位移中点。',
    [['theta', '位移偏角 θ_x（°）', 30]], '', '',
    { methods: ['数形结合', '理想模型'], from: ['平抛水平位移', '平抛竖直位移'] });
  F[F.length - 1].calc = function (v) {
    var tanX = Math.tan(v.theta * Math.PI / 180);
    var thetaV = Math.atan(2 * tanX) * 180 / Math.PI;
    return {
      value: thetaV,
      unit: '°',
      steps: [
        '水平位移 x=v₀t，竖直位移 y=½gt²，故 tanθ_x=y/x=gt/(2v₀)。',
        '竖直速度 v_y=gt，水平速度 v_x=v₀，故 tanθ_v=v_y/v_x=gt/v₀。',
        '比较得 tanθ_v=2tanθ_x。',
        '代入 θ_x=' + calcFmt(v.theta) + '°，θ_v = ' + calcFmt(thetaV) + '°。'
      ]
    };
  };
  note('平抛速度偏角', {
    tag: '二级结论',
    from: ['平抛水平位移', '平抛竖直位移'],
    links: [{ name: '平抛水平位移', type: '推导自' }, { name: '平抛竖直位移', type: '推导自' }, { name: '自由落体高度', type: '同族' }],
    methods: ['数形结合', '理想模型'],
    condition: '平抛或类平抛，初速度水平，忽略空气阻力；角度均相对水平方向。',
    use: '平抛选填、斜面落点、速度方向判断。',
    trap: '2 倍关系只对“速度偏角 vs 位移偏角”成立，不是“速度偏角=2×位移偏角”本身；tan 不能直接约。',
    derive: [
      '水平位移 x=v₀t，竖直位移 y=½gt²，所以 tanθ_x=y/x=gt/(2v₀)。',
      '水平速度 v_x=v₀，竖直速度 v_y=gt，所以 tanθ_v=v_y/v_x=gt/v₀。',
      '两式相除得 tanθ_v=2tanθ_x。',
      '把速度矢量反向延长，由几何相似可得它过水平位移中点。'
    ]
  });

  addSec('power-max', 'physics', '二级结论 · 恒定电流', '电源最大输出功率',
    'P_max = E²/(4r)（R=r 时）；η=50%',
    '电源电动势 E、内阻 r，外电阻 R 可调；R=r 时输出功率最大，此时效率为 50%。',
    [['e', '电动势 E', 12], ['r', '内阻 r', 2]], '', 'W',
    { methods: ['函数最值', '控制变量'], from: ['电功率', '欧姆定律'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.r > 0)) throw new Error('内阻 r 必须为正');
    var p = v.e * v.e / (4 * v.r);
    return {
      value: p,
      steps: [
        '闭合电路电流 I=E/(R+r)。',
        '输出功率 P=I²R=E²R/(R+r)²。',
        '由均值不等式 (R+r)²≥4Rr，故 P≤E²/(4r)，R=r 时取等。',
        'P_max=E²/(4r) = ' + calcFmt(p) + ' W；此时 η=R/(R+r)=50%。'
      ]
    };
  };
  note('电源最大输出功率', {
    tag: '二级结论',
    from: ['电功率', '欧姆定律'],
    links: [{ name: '电功率', type: '推导自' }, { name: '欧姆定律', type: '推导自' }, { name: '焦耳定律', type: '同族' }],
    methods: ['函数最值', '控制变量'],
    condition: '电源内阻恒定、外电阻可调；只讨论纯电阻外电路。',
    use: '电源输出功率极值、效率比较、电路动态分析。',
    trap: '最大输出功率时效率只有 50%，不是效率最大；效率最大对应 R→∞。',
    derive: [
      '闭合电路欧姆定律：I=E/(R+r)。',
      '输出功率 P=I²R=E²R/(R+r)²。',
      '由 (R+r)²≥4Rr，得 P≤E²/(4r)。',
      'R=r 时取等，P_max=E²/(4r)，效率 η=R/(R+r)=50%。'
    ]
  });

  addSec('induced-charge', 'physics', '二级结论 · 电磁感应', '电磁感应通过电荷量',
    'q = nΔΦ/R',
    'n 匝线圈总电阻 R，磁通量变化 ΔΦ 时，通过导线横截面的电荷量。',
    [['n', '匝数 n', 100], ['dphi', '磁通量变化 ΔΦ（Wb）', 0.02], ['r', '总电阻 R（Ω）', 5]], 'n*dphi/r', 'C',
    { methods: ['守恒', '平均值'], from: ['法拉第电磁感应定律', '欧姆定律'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.r > 0)) throw new Error('总电阻 R 必须为正');
    var q = v.n * v.dphi / v.r;
    return {
      value: q,
      steps: [
        '平均电动势 \u0305E=nΔΦ/Δt = ' + calcFmt(v.n) + '×' + calcFmt(v.dphi) + '/Δt。',
        '平均电流 \u0305I=\u0305E/R。',
        'q=\u0305IΔt=nΔΦ/R = ' + calcFmt(q) + ' C。'
      ]
    };
  };
  note('电磁感应通过电荷量', {
    tag: '二级结论',
    from: ['法拉第电磁感应定律', '欧姆定律'],
    links: [{ name: '法拉第电磁感应定律', type: '推导自' }, { name: '欧姆定律', type: '推导自' }, { name: '动生电动势', type: '同族' }],
    methods: ['守恒', '平均值'],
    condition: '闭合回路总电阻 R 恒定；q 只与 ΔΦ 有关，与变化快慢无关。',
    use: '电磁感应通过电荷量、求位移、求平均电流。',
    trap: 'R 是总电阻（含内阻），不是外电阻；q 用平均电动势，不能用瞬时电动势积分漏掉 n。',
    derive: [
      '平均电动势 \u0305E=nΔΦ/Δt。',
      '平均电流 \u0305I=\u0305E/R。',
      '电荷量 q=\u0305IΔt=nΔΦ/R。',
      '所以 q 与 Δt 无关，只由磁通量变化量和总电阻决定。'
    ]
  });

  addSec('rotating-rod-emf', 'physics', '二级结论 · 电磁感应', '旋转导体棒电动势',
    'E = ½BL²ω',
    '长为 L 的导体棒绕一端、在垂直于 B 的平面内以角速度 ω 匀速转动，产生的动生电动势。',
    [['b', '磁感应强度 B', 0.5], ['l', '棒长 L', 1], ['omega', '角速度 ω（rad/s）', 10]], '0.5*b*l^2*omega', 'V',
    { methods: ['微元法', '积分'], from: ['动生电动势', '线速度与角速度'] });
  F[F.length - 1].calc = function (v) {
    var emf = 0.5 * v.b * v.l * v.l * v.omega;
    return {
      value: emf,
      steps: [
        '距转轴 r 处微元速度 v=ωr，微元电动势 dE=Bv dr=Bωr dr。',
        '从 0 到 L 积分：E=∫₀ᴸBωr dr=½BL²ω。',
        '代入 B=' + calcFmt(v.b) + '、L=' + calcFmt(v.l) + '、ω=' + calcFmt(v.omega) + '，E = ' + calcFmt(emf) + ' V。'
      ]
    };
  };
  note('旋转导体棒电动势', {
    tag: '二级结论',
    from: ['动生电动势', '线速度与角速度'],
    links: [{ name: '动生电动势', type: '推导自' }, { name: '线速度与角速度', type: '推导自' }, { name: '法拉第电磁感应定律', type: '同族' }],
    methods: ['微元法', '积分'],
    condition: '棒绕一端转动，B 垂直于转动平面；绕中点转时结果不同。',
    use: '转盘发电机、导体棒切割磁感线、交流电产生。',
    trap: '绕一端是 ½BL²ω；绕中点转两支电动势反向，总电动势为 0（不是 ½）。',
    derive: [
      '取距转轴 r 处长为 dr 的微元，其线速度 v=ωr。',
      '微元电动势 dE=Bv dr=Bωr dr。',
      '从 0 到 L 积分：E=∫₀ᴸBωr dr=½BL²ω。'
    ]
  });

  /* ---------------- 化学 ---------------- */

  addSec('electron-balance', 'chem', '二级结论 · 氧化还原', '氧化还原电子守恒',
    'n(氧化剂)·ΔN_ox = n(还原剂)·ΔN_red',
    '氧化剂得到的电子总数等于还原剂失去的电子总数；ΔN 为每 mol 得失电子数。',
    [['nox', '氧化剂物质的量 n(氧)', 0.1], ['dox', '每 mol 氧化剂得电子数', 5], ['dred', '每 mol 还原剂失电子数', 2]], 'nox*dox/dred', 'mol',
    { methods: ['守恒', '配平'], from: ['物质的量', '电子守恒'] });
  F[F.length - 1].calc = function (v) {
    if (!(v.dred > 0)) throw new Error('每 mol 还原剂失电子数必须为正');
    var nred = v.nox * v.dox / v.dred;
    return {
      value: nred,
      steps: [
        '氧化剂得电子总数 = ' + calcFmt(v.nox) + '×' + calcFmt(v.dox) + ' mol e⁻。',
        '还原剂失电子总数 = n(还原剂)×' + calcFmt(v.dred) + '。',
        '电子守恒：n(还原剂) = ' + calcFmt(nred) + ' mol。'
      ]
    };
  };
  note('氧化还原电子守恒', {
    tag: '二级结论',
    from: ['物质的量', '电子守恒'],
    links: [{ name: '物质的量', type: '推导自' }, { name: '氧化还原滴定', type: '同族' }],
    methods: ['守恒', '配平'],
    condition: '氧化还原反应中，得失电子数相等；先正确标出变价元素与每 mol 得失电子数。',
    use: '氧化还原配平、滴定计算、求转移电子数。',
    trap: 'ΔN 是“每 mol 该物质”的得失电子数，不是元素化合价本身；歧化反应中同一物质既氧化又还原，要分开算。',
    derive: [
      '氧化剂得电子总数 = n(氧化剂)×每 mol 得电子数。',
      '还原剂失电子总数 = n(还原剂)×每 mol 失电子数。',
      '电子守恒：两者相等，解出未知量。',
      '本例 n(还原剂)=n(氧化剂)×ΔN_ox/ΔN_red。'
    ]
  });

  var charge = addSec('charge-balance', 'chem', '二级结论 · 溶液', '溶液电荷守恒',
    'Σ c(阳离子)·z⁺ = Σ c(阴离子)·|z⁻|',
    '电解质溶液中阳离子所带正电荷总浓度等于阴离子所带负电荷总浓度；系数是离子电荷数，不是个数。',
    [], '', 'mol/L',
    { methods: ['守恒', '三重表征'], from: ['物质的量浓度', 'pH 计算'] });
  charge.refOnly = true;
  note('溶液电荷守恒', {
    tag: '二级结论',
    from: ['物质的量浓度', 'pH 计算'],
    links: [{ name: '物质的量浓度', type: '推导自' }, { name: 'pH 计算', type: '同族' }, { name: '溶液稀释', type: '同族' }],
    methods: ['守恒', '三重表征'],
    condition: '任何电解质溶液；写式前先列出溶液中所有阳离子和阴离子，不能漏 H⁺、OH⁻。',
    use: '离子浓度大小比较、电荷守恒式书写、pH=7 时离子关系。',
    trap: '系数看电荷数：Na₂CO₃ 中 CO₃²⁻ 前要乘 2；不要把“物料守恒”的系数混进电荷守恒。',
    derive: [
      '溶液整体电中性：正电荷总浓度 = 负电荷总浓度。',
      'Na₂CO₃ 溶液中的离子：Na⁺、H⁺、CO₃²⁻、HCO₃⁻、OH⁻。',
      '电荷守恒：c(Na⁺)+c(H⁺)=2c(CO₃²⁻)+c(HCO₃⁻)+c(OH⁻)。',
      '系数 2 来自 CO₃²⁻ 带两个单位负电荷，不是有两个 CO₃²⁻。'
    ]
  });

  window.MOJU_SECONDARY_COUNT = F.filter(function (item) { return item.kind === 'secondary'; }).length;
}());

