(function(){
'use strict';
var root=document.getElementById('phy-problem');
if(!root) return;
var T=window.LabTools||{};
var $=T.$||function(s,r){return (r||document).querySelector(s)};
var $$=T.$$||function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var S=window.LabSci||{};
var V=S.viewport||{bg:'rgb(15,19,24)',bg2:'rgb(21,27,34)',panel:'rgb(26,35,45)',panel2:'rgb(34,45,57)',line:'rgb(42,54,67)',soft:'rgb(59,76,93)',grid:'rgb(28,39,49)',ink:'rgb(230,237,243)',muted:'rgb(159,176,192)',axis:'rgb(130,150,170)',accent:'rgb(86,180,233)',ok:'rgb(0,158,115)',warning:'rgb(230,159,0)',danger:'rgb(213,94,0)'};
var O=S.okabeIto||{orange:'rgb(230,159,0)',sky:'rgb(86,180,233)',green:'rgb(0,158,115)',yellow:'rgb(240,228,66)',blue:'rgb(0,114,178)',vermilion:'rgb(213,94,0)',purple:'rgb(204,121,167)'};
var SPEC='lab-problem-spec/v1';
var STORE_KEY='problemHistory';
var FC={G:O.orange,N:O.sky,f:O.yellow,F:O.vermilion,T:O.green,D:O.purple,R:V.ink};
var SCENARIOS={
  incline:{
    name:'斜面',en:'INCLINED PLANE',title:'斜面 · 受力分析',
    defaults:{m:2,angle:30,muS:0.3,muK:0.25,F:0,v0:0,L:6,g:9.8},
    params:[
      {key:'m',label:'质量 m',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'angle',label:'倾角 θ',min:5,max:60,step:1,unit:'°',dec:0},
      {key:'muS',label:'静摩擦因数 μs',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'muK',label:'动摩擦因数 μk',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'F',label:'拉力 F（沿斜面，向上为正）',min:-100,max:100,step:0.5,unit:'N',dec:1},
      {key:'v0',label:'初速度 v₀（向下为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'L',label:'斜面长度 L',min:2,max:12,step:0.5,unit:'m',dec:1},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.orange
  },
  horizontal:{
    name:'水平面',en:'HORIZONTAL PLANE',title:'水平面 · 受力分析',
    defaults:{m:2,angleF:0,muS:0.3,muK:0.25,F:8,v0:0,L:8,g:9.8},
    params:[
      {key:'m',label:'质量 m',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'F',label:'拉力/推力 F（向右为正）',min:-100,max:100,step:0.5,unit:'N',dec:1},
      {key:'angleF',label:'拉力与水平夹角 α',min:0,max:75,step:1,unit:'°',dec:0},
      {key:'muS',label:'静摩擦因数 μs',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'muK',label:'动摩擦因数 μk',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'v0',label:'初速度 v₀（向右为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'L',label:'水平轨道长度 L',min:2,max:16,step:0.5,unit:'m',dec:1},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.sky
  },
  conveyor:{
    name:'传送带',en:'CONVEYOR BELT',title:'传送带 · 相对滑动与共速',
    defaults:{m:1,vb:4,v0:0,mu:0.3,x0:0,L:8,g:9.8},
    params:[
      {key:'m',label:'物块质量 m',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'vb',label:'传送带速度 v带（向右为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'v0',label:'物块初速度 v₀（向右为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'mu',label:'动摩擦因数 μ',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'x0',label:'初始位置 x₀（距左端）',min:0,max:12,step:0.5,unit:'m',dec:1},
      {key:'L',label:'传送带长度 L',min:2,max:12,step:0.5,unit:'m',dec:1},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.sky
  },
  inclineconveyor:{
    name:'倾斜传送带',en:'INCLINED CONVEYOR',title:'倾斜传送带 · 摩擦方向与共速判定',
    defaults:{m:1,angle:30,vb:4,v0:0,mu:0.8,x0:0,L:8,g:9.8},
    params:[
      {key:'m',label:'物块质量 m',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'angle',label:'传送带倾角 θ',min:0,max:40,step:1,unit:'°',dec:0},
      {key:'vb',label:'传送带速度 v带（沿带面向上为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'v0',label:'物块初速度 v₀（沿带面向上为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'mu',label:'动摩擦因数 μ',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'x0',label:'初始位置 x₀（距底端）',min:0,max:12,step:0.5,unit:'m',dec:1},
      {key:'L',label:'传送带长度 L',min:2,max:12,step:0.5,unit:'m',dec:1},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.orange
  },
  slab:{
    name:'板块',en:'BLOCK ON BOARD',title:'板块模型 · 相对滑动与共速',
    defaults:{m1:1,m2:2,mu1:0.4,mu2:0.1,F:0,v0:4,x0:0.5,L:4,g:9.8},
    params:[
      {key:'m1',label:'滑块 A 质量 m₁',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'m2',label:'长木板 B 质量 m₂',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'mu1',label:'A、B 间动摩擦因数 μ₁',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'mu2',label:'B 与地面间动摩擦因数 μ₂',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'F',label:'拉力 F（作用于 A，向右为正）',min:-100,max:100,step:0.5,unit:'N',dec:1},
      {key:'v0',label:'A 初速度 v₀（向右为正）',min:-10,max:10,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'x0',label:'A 初始位置 x₀（距木板左端）',min:0,max:12,step:0.5,unit:'m',dec:1},
      {key:'L',label:'长木板长度 L',min:1,max:12,step:0.5,unit:'m',dec:1},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.blue
  },
  pulley:{
    name:'滑轮',en:'CONNECTED BODIES',title:'滑轮连接体 · 隔离分析',
    defaults:{m1:2,m2:2,angle:30,muS:0.3,muK:0.25,v0:0,L:6,g:9.8},
    params:[
      {key:'m1',label:'斜面物块 A 质量 m₁',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'m2',label:'悬挂物块 B 质量 m₂',min:0.2,max:10,step:0.1,unit:'kg',dec:1},
      {key:'angle',label:'斜面倾角 θ',min:0,max:60,step:1,unit:'°',dec:0},
      {key:'muS',label:'静摩擦因数 μs',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'muK',label:'动摩擦因数 μk',min:0,max:1,step:0.01,unit:'',dec:2},
      {key:'v0',label:'初速度 v₀（B 向下为正）',min:-5,max:5,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'L',label:'斜面长度 L',min:2,max:12,step:0.5,unit:'m',dec:1},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.green
  },
  projectile:{
    name:'抛体',en:'PROJECTILE MOTION',title:'斜抛 / 平抛 · 轨迹与受力',
    defaults:{m:0.5,v0:12,angle:35,h0:0,drag:0,g:9.8},
    params:[
      {key:'v0',label:'初速度大小 v₀',min:0,max:40,step:0.5,unit:'m·s⁻¹',dec:1},
      {key:'angle',label:'抛射角 θ（0° 为平抛）',min:0,max:85,step:1,unit:'°',dec:0},
      {key:'h0',label:'抛出高度 h₀',min:0,max:20,step:0.5,unit:'m',dec:1},
      {key:'m',label:'小球质量 m',min:0.1,max:5,step:0.1,unit:'kg',dec:1},
      {key:'drag',label:'线性阻力系数 k',min:0,max:0.5,step:0.01,unit:'N·s·m⁻¹',dec:2},
      {key:'g',label:'重力加速度 g',min:8,max:12,step:0.2,unit:'m·s⁻²',dec:1}
    ],
    accent:O.purple
  }
};
var NOTES={
  incline:{
    essence:'物块在斜面上受重力、支持力、摩擦力与可能的外力共同作用。建立沿斜面与垂直斜面坐标系，把重力分解为 mg sinθ 与 mg cosθ；滑动时 f = μk N，静止时静摩擦力由平衡条件在 0 到 fs,max 之间取值。',
    points:['正交分解：沿斜面 x 轴与垂直斜面 y 轴','判断相对滑动趋势，区分静摩擦与滑动摩擦','垂直方向 N = mg cosθ，与质量、倾角有关','无外力下滑时 a = g(sinθ − μk cosθ)','临界释放条件：tanθ = μs'],
    traps:['物体静止时误用 f = μk N，应按平衡条件求静摩擦','速度反向瞬间，滑动摩擦力方向随之反向','临界状态同时满足平衡方程与 f = fs,max','g 取值必须与题设一致，本模型可调 g'],
    steps:['隔离物块，画重力、支持力、摩擦力与外力','建立沿斜面、垂直斜面坐标系并分解重力','垂直方向求 N；沿斜面方向列牛顿第二定律或平衡方程','判断摩擦类型，解出 a、f 并检查边界与临界条件'],
    assumption:'质点模型，斜面固定；不计空气阻力与转动；外力 F 沿斜面方向，向上为正；g 按题设可调。'
  },
  horizontal:{
    essence:'物块在水平面上受重力、支持力、摩擦力与拉力/推力作用。竖直方向由平衡求支持力 N；水平方向按牛顿第二定律求加速度。静止时静摩擦力与水平驱动力平衡，滑动时摩擦力 f = μk N 且方向与相对运动方向相反。',
    points:['竖直方向平衡：N + F sinα = mg','水平方向：F cosα − f = ma','静摩擦取值范围 0 ≤ f ≤ μs N','滑动摩擦 f = μk N，方向与速度相反','拉力的竖直分量会改变支持力与摩擦力'],
    traps:['把支持力固定写成 mg，忽略拉力竖直分量','静止时认为摩擦力等于 μs N，实际由平衡决定','速度为零不等于合力为零，要判断滑动趋势','拉力斜向上且竖直分量达到 mg 时压力为零，本模型不模拟离地'],
    steps:['隔离物块，画重力、支持力、摩擦力、拉力','建立水平与竖直坐标轴，分解拉力','竖直方向求 N，水平方向判断静摩擦或滑动摩擦','列牛顿第二定律或平衡方程，求出 a 与 f'],
    assumption:'质点模型，水平面固定；不计空气阻力与转动；拉力 F 向右为正，α 为与水平方向夹角，负 F 表示向左拉；g 按题设可调。'
  },
  conveyor:{
    essence:'水平传送带始终保持速度 v带，物块放在带面上后，两者速度不同就发生相对滑动：滑动摩擦力 f = μmg 沿带面方向，方向由物块相对传送带的速度 v_rel = v − v带 决定——v_rel < 0 时摩擦力向右使物块加速，v_rel > 0 时摩擦力向左使物块减速。当 v = v带（共速）后相对滑动消失，水平方向无需摩擦力，f = 0、a = 0，物块随带匀速直到离开带面。',
    points:['相对速度：v_rel = v − v带，摩擦力方向与 v_rel 相反','滑动阶段：竖直平衡 N = mg，f = μmg，a = ±μg（与质量无关）','共速时间 t共 = |v₀ − v带|/(μg)','共速前相对滑动位移 Δs相对 = (v₀ − v带)²/(2μg)','共速后 f = 0、a = 0，随带匀速；能否在带内共速取决于初始位置与 L','物块滑出带端前位移 x(t) = x₀ + v₀t + ½at²（匀变速段）'],
    traps:['错把物块速度当成传送带速度去算摩擦力','共速后仍继续加滑动摩擦力 f = μmg，或认为物块会继续加速','v_rel 方向判断错：物块比带慢（v_rel<0）时摩擦力向右','共速时间算对但忘记检查共速位置是否还在带内','传送带速度反向时，摩擦力方向与物块运动方向不一定相反'],
    steps:['明确传送带速度 v带 与物块初速度 v₀ 的正方向，求相对速度 v_rel = v₀ − v带','竖直方向求支持力 N = mg，判断是否滑动并写 f = μN、方向与 v_rel 相反','沿带面列牛顿第二定律求 a = ±μg，计算共速时间 t共 与共速位置','判断共速是否发生在带内；共速后按 f = 0、a = 0 匀速处理直到离带','用连续动画核对速度、位置、摩擦力与相对滑动历史'],
    assumption:'质点模型；水平传送带足够长但带长 L 有限，物块从带端离开时运动结束；带面水平，不计空气阻力、横向偏移与轮轴摩擦；物块与带间动摩擦因数恒定，最大静摩擦按 μmg 处理，共速后无相对滑动即 f = 0；g 按题设可调。'
  },
  inclineconveyor:{
    essence:'倾角为 θ 的传送带以 v带 沿带面匀速运动（沿带面向上为正）。物块在带面上受重力 mg、支持力 N = mg cosθ 与摩擦力作用：v_rel = v − v带 ≠ 0 时发生相对滑动，滑动摩擦力 f = μmg cosθ，方向与 v_rel 相反——物块比带慢（v_rel < 0）时摩擦力沿带面向上，a = g(μcosθ − sinθ)；物块比带快（v_rel > 0）时摩擦力沿带面向下，a = −g(sinθ + μcosθ)。达到共速后能否随带一起运动由 μ 与 tanθ 比较决定：μ ≥ tanθ 时静摩擦足以平衡重力分量 mg sinθ，两者相对静止、随带匀速（v带 = 0 时静止在带上）；μ < tanθ 时静摩擦不足，物块相对带向下滑动，滑动摩擦力沿带面向上，a = g(μcosθ − sinθ) < 0，继续沿带面向下加速直到离开带面。',
    points:['沿带面与垂直带面建坐标：垂直带面 N = mg cosθ，沿带面重力分量 mg sinθ 始终沿带面向下','滑动摩擦 f = μmg cosθ，方向由相对速度 v_rel = v − v带（向上为正）决定，与物块运动方向不必相反','v_rel < 0：f 向上，a = g(μcosθ − sinθ)；v_rel > 0：f 向下，a = −g(sinθ + μcosθ)','共速判据：μ ≥ tanθ 随带匀速（或静止在带上）；μ < tanθ 静摩擦不足，物块继续沿带面向下加速','滑动阶段共速时间 t共 = |v₀ − v带|/|a|，相对滑动位移 Δs相对 = (v₀ − v带)²/(2|a|)，摩擦生热 Q = μmg cosθ·Δs相对','共速后随带时静摩擦 f = mg sinθ，不是零，也不是 μmg cosθ'],
    traps:['把水平传送带“共速后 f = 0”直接搬用：倾斜带上共速后静摩擦 f = mg sinθ','漏掉 μ 与 tanθ 的比较：μ < tanθ 时到达共速后仍继续下滑，不能随带匀速','按物块“向上还是向下运动”判断摩擦方向，应按相对速度 v_rel 判断','v_rel > 0 减速阶段把加速度写成 μg，漏掉重力分量 g(sinθ + μcosθ)','共速判断只算时间不检查共速位置是否还在带内；物块相对带向下滑时速度仍可能沿带面向上'],
    steps:['明确正方向（沿带面向上为正）与带速 v带 的符号，求相对速度 v_rel = v₀ − v带','垂直带面求 N = mg cosθ；沿带面分解重力 −mg sinθ，写滑动摩擦 f = μmg cosθ、方向与 v_rel 相反','沿带面列牛顿第二定律求 a，求到达共速所需时间 t共 与位置，检查共速点是否在带内','比较 μ 与 tanθ：μ ≥ tanθ 共速后随带匀速（或静止）；μ < tanθ 继续按 a = g(μcosθ − sinθ) 下滑直到离带','用连续动画核对速度、位置、摩擦力方向与相对滑动历史'],
    assumption:'质点模型；传送带带长 L 有限，物块从顶端或底端离开带面即运动结束；带面倾角 θ 可调；最大静摩擦按 μmg cosθ 处理（静、动摩擦因数取同一值 μ）；不计空气阻力与横向偏移；g 按题设可调。'
  },
  slab:{
    essence:'滑块 A 叠放在长木板 B 上，B 置于水平地面。A、B 间最大静摩擦按 μ₁m₁g 处理，B 与地面间最大静摩擦按 μ₂(m₁+m₂)g 处理；水平拉力 F 只作用于 A。只要相对速度 v_rel = v_A − v_B ≠ 0 就发生相对滑动：A 受 B 的滑动摩擦 f₁ = μ₁m₁g，方向与 v_rel 相反，a_A = (F ∓ f₁)/m₁；B 受 A 的摩擦（与 A 所受反向）及地面摩擦，若 A 给 B 的摩擦不超过地面临界摩擦则 B 保持静止，否则 a_B = (f₁ − μ₂(m₁+m₂)g)/m₂。达到共速后比较整体所需静摩擦与 f₁：若 A 所需静摩擦不超过 f₁，两者相对静止一起加速、减速或匀速；否则静摩擦不足，继续相对滑动。相对滑动距离 Δs相对 决定摩擦生热 Q = f₁·Δs相对，也决定 A 是否会从木板另一端滑落（Δs相对 与 L − x₀ 比较）。',
    points:['A、B 间滑动摩擦 f₁ = μ₁m₁g；B 与地面间最大静摩擦 f₂max = μ₂(m₁+m₂)g','隔离 A：F + f（B 对 A 的摩擦，右为正）= m₁a_A，f 方向与相对速度 v_rel = v_A − v_B 相反','隔离 B：A 对 B 的摩擦 = −f，地面静摩擦/滑动摩擦按 B 是否静止与驱动力是否超过 f₂max 判定','共速时间 t共 = |v₀|/|a_A − a_B|，相对位移 Δs相对 = v₀²/(2|a_A − a_B|)（初始相对滑动阶段）','共速后判据：整体 a = (F − μ₂(m₁+m₂)g)/(m₁+m₂)，A 所需静摩擦 |m₁a − F| ≤ μ₁m₁g 才能相对静止','摩擦生热 Q = f₁·Δs相对 = μ₁m₁g·Δs相对（A、B 接触面）；A 不掉落条件 Δs相对 ≤ L − x₀'],
    traps:['把 A、B 当成一个整体直接写 a = F/(m₁+m₂)，忽略地面摩擦与 A、B 间静摩擦上限','认为 B 一定被 A 带动：若 μ₁m₁g ≤ μ₂(m₁+m₂)g，B 静止不动','A 受的摩擦与 B 受的摩擦是作用力与反作用力，方向相反、大小相等，不能同向','重叠时把 B 与地面的压力写成 m₂g：应为 (m₁+m₂)g','共速后不再检验静摩擦是否足够，错误地认为必然一起运动','摩擦生热按 Q = f₁·Δs相对 计算，Δs相对 是 A 相对 B 滑过的距离，不是 A 对地位移'],
    steps:['明确正方向（向右为正）与初速度、初位置，求相对速度 v_rel = v_A − v_B','隔离 A：重力、支持力 N₁ = m₁g、拉力 F 与 B 对 A 的摩擦（滑动时 f₁ = μ₁m₁g，方向与 v_rel 相反）','隔离 B：重力、A 对 B 压力 N₁′、地面对 B 支持力 N₂ = (m₁+m₂)g、A 对 B 摩擦 f₁′ 与地面摩擦；先判 B 是否被带动','沿水平方向列牛顿第二定律求 a_A、a_B 与共速时间 t共、相对位移 Δs相对，检查 A 是否滑离木板（Δs相对 与 L − x₀）','共速后检验整体所需静摩擦是否 ≤ μ₁m₁g：满足则一起运动/减速，否则继续相对滑动；用连续动画核对速度、滑痕、摩擦生热'],
    assumption:'上块 A 与长木板 B 均视为质点（A 的左侧位置 x₀ 距木板左端）；A、B 间最大静摩擦按 μ₁m₁g、B 与地面间按 μ₂(m₁+m₂)g 处理（静、动摩擦因数取同一值）；拉力 F 只作用于 A、沿水平方向；木板在地面上平动，不计空气阻力与转动；A 相对 B 的位置小于 0 或大于 L 即判为滑落；g 按题设可调。'
  },
  pulley:{
    essence:'轻绳跨过光滑定滑轮连接斜面物块 A 与悬挂物块 B。绳不可伸长使两物块加速度大小相等；隔离 A、B 分别受力，沿绳方向列牛顿第二定律，联立消去绳张力 T。A 受斜面支持力与摩擦力，B 只受重力与绳张力。',
    points:['隔离法：A、B 分别画受力图，不能把内力当外力','轻绳不可伸长：A、B 加速度大小相等','定滑轮只改变拉力方向，不改变绳张力大小','A 垂直斜面：N = m₁g cosθ','整体法：a = (m₂g − m₁g sinθ − f) / (m₁ + m₂)'],
    traps:['忽略斜面摩擦力或方向判断错误','把绳张力当作 m₂g：只有在静止或匀速时 T 才等于 m₂g','B 下降时 A 沿斜面向上运动，摩擦力沿斜面向下','系统静止时需同时检验静摩擦范围与绳张力'],
    steps:['确认正方向：以 B 下降、A 沿斜面向上为正','隔离 A：重力、支持力、绳张力、摩擦力','隔离 B：重力、绳张力','沿绳方向列两个方程，消去 T 求 a，再回代求 T','检验边界与静摩擦条件'],
    assumption:'轻绳不可伸长、滑轮光滑且质量不计；绳与斜面平行；只计 A 与斜面间摩擦；A 不会脱离斜面；g 按题设可调。'
  },
  projectile:{
    essence:'抛出后的小球视为质点。忽略空气阻力时只受重力，加速度恒为 g 竖直向下，运动分解为水平匀速直线运动与竖直匀变速直线运动；抛射角为 0° 即平抛。开启线性阻力后，阻力 Fd = −k v，加速度随速度变化，轨迹不再是抛物线。',
    points:['运动独立性：水平匀速、竖直自由落体或竖直上抛','平抛：x = v₀t，y = ½gt²，轨迹 y = gx²/(2v₀²)','斜抛：飞行时间 t = 2v₀sinθ/g（h₀ = 0 时）','射程 R = v₀²sin2θ/g（h₀ = 0 且无阻力）','最大高度 H = h₀ + v₀²sin²θ/(2g)','阻力模型：Fd = −k v，牛顿第二定律需分解到两个方向'],
    traps:['把平抛运动误认为匀速直线运动','斜抛最高点速度不为零，仍有水平分速度','飞行时间由竖直分运动决定，与水平初速度无关','落地速度需用矢量合成，不能直接相加','有阻力时机械能不守恒，不能用理想抛体公式'],
    steps:['建立抛出点为原点或地面为参考的 x–y 坐标','分解初速度 vx = v₀cosθ、vy = v₀sinθ','水平与竖直方向分别列运动方程或动力学方程','求飞行时间、射程、最大高度与落地速度','有无阻力对比，检验模型假设与边界'],
    assumption:'质点模型；无阻力时只受重力；有阻力时为线性阻力 Fd = −k v（教学简化模型）；不计自转、浮力与风；g 按题设可调。'
  }
};
function clone(o){ var r={},k; for(k in o) if(Object.prototype.hasOwnProperty.call(o,k)) r[k]=o[k]; return r; }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function rnd(v,n){ var p=Math.pow(10,n==null?2:n); return Math.round((v+Number.EPSILON)*p)/p; }
function clamp(v,lo,hi){ return Math.min(hi,Math.max(lo,v)); }
function fmt(v,d){ if(!isFinite(v)) return '—'; return v.toFixed(d==null?2:d).replace(/^-0(\.0+)?$/,'0$1').replace(/^-0$/,'0'); }
function fmtSigned(v,d){ if(!isFinite(v)) return '—'; var s=v.toFixed(d==null?2:d); if(parseFloat(s)===0) s=(0).toFixed(d==null?2:d); return (parseFloat(s)>0?'+':'')+s; }
function niceStep(span){
  var raw=span/5, mag=Math.pow(10,Math.floor(Math.log(raw)/Math.LN10)), n=raw/mag;
  if(n<=1) return mag;
  if(n<=2) return 2*mag;
  if(n<=5) return 5*mag;
  return 10*mag;
}
function paramDef(key,pkey){
  var list=SCENARIOS[key].params;
  for(var i=0;i<list.length;i++) if(list[i].key===pkey) return list[i];
  return null;
}
function normalizeParams(key,src){
  var defs=SCENARIOS[key];
  if(!defs) return {};
  var out=clone(defs.defaults), p=src||{};
  defs.params.forEach(function(d){
    var v=p[d.key];
    if(v==null || v==='' || !isFinite(Number(v))) return;
    v=Number(v);
    if(!(d.step>0)) return;
    v=Math.round(v/d.step)*d.step;
    out[d.key]=rnd(clamp(v,d.min,d.max),4);
  });
  if((key==='conveyor'||key==='inclineconveyor'||key==='slab') && out.x0>out.L) out.x0=out.L;
  return out;
}
function isBeltKey(key){ return key==='conveyor'||key==='inclineconveyor'; }
function fmtParam(d,v){
  var dg=d.dec==null?2:d.dec, s=v.toFixed(dg);
  if(d.key==='F'&&v>1e-9) s='+'+s;
  return s+(d.unit?' '+d.unit:'');
}
function makeForce(symbol,name,en,mag,dirDeg,dirText,color){
  return {symbol:symbol,name:name,en:en,mag:rnd(Math.max(0,mag),4),dir:rnd(dirDeg,2),dirText:dirText,color:color};
}
function dirTextFromDeg(deg,mag){
  if(!mag || mag<1e-9) return '平衡（合力为零）';
  var a=((deg%360)+360)%360;
  if(a<5||a>355) return '水平向右';
  if(Math.abs(a-90)<5) return '竖直向上';
  if(Math.abs(a-180)<5) return '水平向左';
  if(Math.abs(a-270)<5) return '竖直向下';
  if(a<90) return '向右上（与 x 轴成 '+a.toFixed(0)+'°）';
  if(a<180) return '向左上（与 x 轴成 '+(180-a).toFixed(0)+'°）';
  if(a<270) return '向左下（与 x 轴成 '+(a-180).toFixed(0)+'°）';
  return '向右下（与 x 轴成 '+(360-a).toFixed(0)+'°）';
}
function makeResultant(fx,fy){
  var mag=Math.hypot(fx,fy);
  var dir=mag>1e-9?Math.atan2(fy,fx)*180/Math.PI:0;
  return {symbol:'ΣF',name:'合外力',en:'Net force',mag:rnd(mag,4),dir:rnd(dir,2),fx:rnd(fx,4),fy:rnd(fy,4),dirText:dirTextFromDeg(dir,mag),color:FC.R};
}
function flightInfo(raw){
  var p=normalizeParams('projectile',raw);
  var g=p.g,m=p.m,k=p.drag,v0=p.v0,th=p.angle*Math.PI/180;
  var x=0,y=p.h0,vx=v0*Math.cos(th),vy=v0*Math.sin(th);
  var maxH=y;
  if(v0<=1e-9 && p.h0<=1e-9) return {T:0,R:0,H:0,vx:0,vy:0,landed:true};
  if(k<=1e-9){
    var hMax=p.h0+(vy>0?vy*vy/(2*g):0);
    var disc=vy*vy+2*g*p.h0;
    var tf=(vy+Math.sqrt(Math.max(0,disc)))/g;
    return {T:tf,R:vx*tf,H:hMax,vx:vx,vy:vy-g*tf,landed:true};
  }
  var dt=0.002,t=0;
  for(var i=0;i<40000;i++){
    var ax=-(k/m)*vx, ay=-g-(k/m)*vy;
    var x1=x+vx*dt, y1=y+vy*dt, vx1=vx+ax*dt, vy1=vy+ay*dt;
    t+=dt;
    if(y1>maxH) maxH=y1;
    if(y1<=0){
      var frac=y>0?y/(y-y1):0;
      x=x+(x1-x)*frac; y=0; vx=vx+(vx1-vx)*frac; vy=vy+(vy1-vy)*frac;
      return {T:t-dt+dt*frac,R:x,H:maxH,vx:vx,vy:vy,landed:true};
    }
    x=x1; y=y1; vx=vx1; vy=vy1;
  }
  return {T:t,R:x,H:maxH,vx:vx,vy:vy,landed:false};
}
function analyze(scenario,rawParams,state){
  var key=SCENARIOS[scenario]?scenario:'incline';
  var p=normalizeParams(key,rawParams);
  var g=p.g, s=state||{};
  if(key==='incline') return analyzeIncline(p,g,s);
  if(key==='horizontal') return analyzeHorizontal(p,g,s);
  if(key==='conveyor') return analyzeConveyor(p,g,s);
  if(key==='inclineconveyor') return analyzeInclineConveyor(p,g,s);
  if(key==='slab') return analyzeSlab(p,g,s);
  if(key==='pulley') return analyzePulley(p,g,s);
  return analyzeProjectile(p,g,s);
}
function slabForces(p,vA,vB){
  var g=p.g, f1max=p.mu1*p.m1*g, f2max=p.mu2*(p.m1+p.m2)*g, M=p.m1+p.m2, F=p.F;
  var vr=vA-vB;
  if(Math.abs(vr)>1e-6){
    var s=vr>0?1:-1;
    var aA=(F-s*f1max)/p.m1;
    var drive=s*f1max, aB, f2, f2Dir;
    if(Math.abs(vB)<1e-6){
      if(Math.abs(drive)<=f2max+1e-9){ aB=0; f2=Math.abs(drive); f2Dir=Math.abs(drive)<1e-9?0:-s; }
      else{ aB=(drive-(drive>0?1:-1)*f2max)/p.m2; f2=f2max; f2Dir=-s; }
    }else{
      var sv=vB>0?1:-1;
      aB=(drive-sv*f2max)/p.m2; f2=f2max; f2Dir=-sv;
    }
    return {mode:'slip',s:s,aA:aA,aB:aB,f1:f1max,f1DirOnA:-s,f2:f2,f2DirOnB:f2Dir};
  }
  var v=vA, a, f2s, f2DirS;
  if(Math.abs(v)<1e-6){
    if(Math.abs(F)<=f2max+1e-9){ a=0; f2s=Math.abs(F); f2DirS=Math.abs(F)<1e-9?0:(F>0?-1:1); }
    else{ a=(F-(F>0?1:-1)*f2max)/M; f2s=f2max; f2DirS=F>0?-1:1; }
  }else{
    var sv2=v>0?1:-1;
    a=(F-sv2*f2max)/M; f2s=f2max; f2DirS=-sv2;
  }
  var fNeed=p.m1*a-F;
  if(Math.abs(fNeed)<=f1max+1e-9){
    return {mode:(Math.abs(v)<1e-6&&Math.abs(a)<1e-6)?'stick-static':'stick',s:0,aA:a,aB:a,f1:Math.abs(fNeed),f1DirOnA:fNeed>=0?1:-1,f2:f2s,f2DirOnB:f2DirS};
  }
  var s2=fNeed<0?1:-1;
  var aA2=(F-s2*f1max)/p.m1, drive2=s2*f1max, aB2, f2b, f2DirB;
  if(Math.abs(vB)<1e-6){
    if(Math.abs(drive2)<=f2max+1e-9){ aB2=0; f2b=Math.abs(drive2); f2DirB=Math.abs(drive2)<1e-9?0:-s2; }
    else{ aB2=(drive2-(drive2>0?1:-1)*f2max)/p.m2; f2b=f2max; f2DirB=-s2; }
  }else{
    var sv3=vB>0?1:-1;
    aB2=(drive2-sv3*f2max)/p.m2; f2b=f2max; f2DirB=-sv3;
  }
  return {mode:'slip',s:s2,aA:aA2,aB:aB2,f1:f1max,f1DirOnA:-s2,f2:f2b,f2DirOnB:f2DirB};
}
function analyzeSlab(p,g,s){
  var s0=s||{};
  var W1=p.m1*g, Wt=(p.m1+p.m2)*g, f1max=p.mu1*W1, f2max=p.mu2*Wt, M=p.m1+p.m2;
  var rel=s0.rel!=null?s0.rel:p.x0, vA=s0.vA!=null?s0.vA:p.v0, vB=s0.vB!=null?s0.vB:0, t=s0.t||0, slip=s0.slip||0;
  var ended=!!s0.ended, reason=s0.reason||'';
  var f=slabForces(p,vA,vB);
  var aA=f.aA, aB=f.aB, f1=f.f1, f1Dir=f.f1DirOnA, f2=f.f2, f2Dir=f.f2DirOnB, sgn=f.s||0;
  var vrel=vA-vB;
  var regime='', regimeEn='', stateType='stuck';
  if(ended){
    stateType='ended'; aA=0; aB=0; f1=0; f2=0; f1Dir=-1; f2Dir=-1; vrel=vA-vB;
    regime='运动结束 · '+reason; regimeEn='ended';
  }else if(f.mode==='slip'){
    stateType='slipping'; sgn=f.s;
    var bWord=aB>1e-3?'受 A 摩擦向右加速':(aB<-1e-3?'受 A 摩擦向左减速':'受地面静摩擦平衡保持静止');
    regime='A 相对 B '+(sgn>0?'向右':'向左')+'滑动 · A 受滑动摩擦'+(sgn>0?'向左':'向右')+'（f₁ = μ₁m₁g = '+fmt(f1max,2)+' N）· B '+bWord;
    regimeEn='sliding';
  }else if(f.mode==='stick-static'){
    stateType='stuck'; sgn=0;
    regime='A、B 均静止 · a = 0 · 整体静摩擦平衡：F = '+fmt(p.F,1)+' N ≤ μ₂(m₁+m₂)g = '+fmt(f2max,2)+' N，A 所需静摩擦 |f| = '+fmt(f1,2)+' N ≤ μ₁m₁g = '+fmt(f1max,2)+' N';
    regimeEn='static';
  }else{
    stateType='stuck'; sgn=0;
    var moveWord=Math.abs(vA)<1e-6?(aA>1e-4?'一起从静止向右加速':(aA<-1e-4?'一起从静止向左加速':'一起保持静止')):(aA*vA>1e-4?'一起加速':(aA*vA<-1e-4?'一起减速':'一起匀速'));
    regime='A、B 相对静止 · '+moveWord+' · a = '+fmtSigned(aA,2)+' m·s⁻² · 静摩擦 f = '+fmt(f1,2)+' N（≤ μ₁m₁g = '+fmt(f1max,2)+' N）';
    regimeEn='co-moving';
  }
  var bodies;
  var bodyA={id:'A',name:'上块 A',mass:p.m1,forces:[
      makeForce('G','重力','Gravity',W1,-90,'竖直向下',FC.G),
      makeForce('N','B 对 A 支持力','Normal (B on A)',W1,90,'竖直向上',FC.N),
      makeForce('F','拉力','Applied force',Math.abs(p.F),p.F>=0?0:180,p.F>=0?'水平向右':'水平向左',FC.F),
      makeForce('f','B 对 A 摩擦力','Friction (B on A)',f1,f1Dir>0?0:180,f1Dir>0?'水平向右':'水平向左',FC.f)
    ],resultant:makeResultant(p.m1*Math.round(aA*1e6)/1e6,0),accel:aA};
  var bodyB={id:'B',name:'长木板 B',mass:p.m2,forces:[
      makeForce('G','重力','Gravity',p.m2*g,-90,'竖直向下',FC.G),
      makeForce('N','地面对 B 支持力','Normal (ground on B)',Wt,90,'竖直向上',FC.N),
      makeForce('N′','A 对 B 压力','Pressure (A on B)',W1,-90,'竖直向下',FC.N),
      makeForce('f′','A 对 B 摩擦力','Friction (A on B)',f1,f1Dir>0?180:0,f1Dir>0?'水平向左':'水平向右',FC.f),
      makeForce('f地','地面对 B 摩擦力','Friction (ground on B)',f2,f2Dir>=0?0:180,f2Dir>0?'水平向右':'水平向左',FC.f)
    ],resultant:makeResultant(p.m2*Math.round(aB*1e6)/1e6,0),accel:aB};
  bodies=[bodyA,bodyB];
  var f0=slabForces(p,p.v0,0);
  var tSync=null,xSync=null,slipRel=null,syncInBoard=false,stickAfter=null,aCommon=null,fNeedC=null,vSync=null;
  var vr0=p.v0;
  var eqs=[];
  eqs.push('相对速度：v_rel = v_A − v_B = '+fmtSigned(vA,2)+' − ('+fmtSigned(vB,2)+') = '+fmtSigned(vrel,2)+' m·s⁻¹（向右为正）');
  eqs.push('A、B 间滑动摩擦 f₁ = μ₁m₁g = '+fmt(f1max,2)+' N；地面对 B 最大静摩擦 f₂max = μ₂(m₁+m₂)g = '+fmt(f2max,2)+' N');
  if(ended){
    eqs.push('运动已结束：'+reason+'；此后 A、B 的加速度与摩擦力均为 0。');
  }else if(f.mode==='slip'){
    eqs.push('隔离 A：F '+((f.s>0)?'− f₁':'+ f₁')+' = m₁a_A ⇒ a_A = ('+fmt(p.F,1)+' '+((f.s>0)?'−':'+')+' '+fmt(f1max,2)+')/'+fmt(p.m1,1)+' = '+fmtSigned(aA,2)+' m·s⁻²');
    if(Math.abs(vB)<1e-6 && Math.abs(f.s*f1max)<=f2max+1e-9){
      eqs.push('隔离 B：A 对 B 摩擦 '+fmt(f1max,2)+' N ≤ f₂max，地面对 B 静摩擦平衡 ⇒ a_B = 0（B 保持静止）');
    }else{
      eqs.push('隔离 B：'+(f.s>0?'+f₁':'−f₁')+' − f地 = m₂a_B ⇒ a_B = ('+fmtSigned(f.s*f1max,2)+' − '+fmt(f2,2)+')/'+fmt(p.m2,1)+' = '+fmtSigned(aB,2)+' m·s⁻²（地面滑动摩擦与 B 运动方向相反）');
    }
  }else if(f.mode==='stick-static'){
    eqs.push('整体与外层判据：|F| = '+fmt(Math.abs(p.F),1)+' N ≤ f₂max ⇒ 整体保持静止，a = 0');
    eqs.push('隔离 A：静摩擦 f = −F ⇒ |f| = '+fmt(Math.abs(p.F),2)+' N ≤ f₁max = '+fmt(f1max,2)+' N，A、B 间静摩擦足够');
  }else{
    eqs.push('整体法：a = (F − μ₂(m₁+m₂)g)/(m₁+m₂) = ('+fmt(p.F,1)+' − '+fmt(f2max,2)+')/'+fmt(M,1)+' = '+fmtSigned(aA,2)+' m·s⁻²');
    eqs.push('隔离 A 检验静摩擦：f = m₁a − F = '+fmtSigned(f1Dir*Math.abs(p.m1*aA-p.F),2)+' N，|f| = '+fmt(f1,2)+' N ≤ f₁max = '+fmt(f1max,2)+' N ⇒ A、B 相对静止，一起运动');
  }
  if(Math.abs(vr0)>1e-9 || (p.v0===0 && p.F!==0)){
    if(f0.mode==='slip'){
      var ar=f0.aA-f0.aB;
      if(Math.abs(ar)>1e-9 && ar*vr0<0){
        tSync=Math.abs(vr0)/Math.abs(ar);
        slipRel=vr0*vr0/(2*Math.abs(ar));
        xSync=p.x0+(vr0>0?slipRel:-slipRel);
        syncInBoard=xSync>=-1e-6 && xSync<=p.L+1e-6;
        vSync=(vr0>0?1:-1)*Math.abs(f0.aB)*tSync;
        var fs=slabForces(p,vSync,vSync);
        if(fs.mode==='slip'){
          stickAfter=false; aCommon=null; fNeedC=Math.abs(fs.f1)-fs.f1;
        }else{
          stickAfter=true; aCommon=fs.aA; fNeedC=p.m1*fs.aA-p.F;
        }
        eqs.push('相对滑动阶段：a_rel = a_A − a_B = '+fmtSigned(ar,2)+' m·s⁻² ⇒ t共 = |v₀|/|a_rel| = '+fmt(tSync,2)+' s，Δs相对 = v₀²/(2|a_rel|) = '+fmt(slipRel,2)+' m，共速位置 x共 = '+fmt(xSync,2)+' m'+(syncInBoard?'（在板内）':'（超出板长，A 先滑落）'));
        if(stickAfter){
          eqs.push('共速后：整体 a = (F − μ₂(m₁+m₂)g)/(m₁+m₂) = '+fmtSigned(aCommon,2)+' m·s⁻²；A 所需静摩擦 |m₁a − F| = '+fmt(Math.abs(fNeedC),2)+' N ≤ f₁max = '+fmt(f1max,2)+' N ⇒ 相对静止，一起'+(aCommon*vSync<-1e-4?'减速':(aCommon*vSync>1e-4?'加速':'匀速'))+(Math.abs(aCommon)<1e-6?'（匀速直到滑出演示区）':''));
        }else{
          eqs.push('共速后：A 所需静摩擦超过 f₁max = '+fmt(f1max,2)+' N，静摩擦不足 ⇒ 继续相对滑动');
        }
      }else if(Math.abs(ar)<=1e-9){
        eqs.push('相对滑动阶段 a_A = a_B，相对速度保持不变，不会达到共速');
      }else{
        eqs.push('相对滑动阶段相对速度增大（a_rel 与 v_rel 同号），不会达到共速：Δs相对 持续增大直到 A 滑离木板');
      }
    }else if(f0.mode==='stick-static'){
      tSync=0; xSync=p.x0; slipRel=0; syncInBoard=true; stickAfter=true; aCommon=0; fNeedC=p.m1*0-p.F;
      eqs.push('初态判断：A、B 一起保持静止（|F| ≤ f₂max 且所需静摩擦 ≤ f₁max），无相对滑动');
    }else{
      tSync=0; xSync=p.x0; slipRel=0; syncInBoard=true; stickAfter=true; aCommon=f0.aA; fNeedC=p.m1*f0.aA-p.F;
      eqs.push('初态判断：A、B 相对静止，整体以 a = '+fmtSigned(f0.aA,2)+' m·s⁻² 一起加速（A 所需静摩擦 |f| = '+fmt(f0.f1,2)+' N ≤ '+fmt(f1max,2)+' N）');
    }
  }else{
    tSync=0; xSync=p.x0; slipRel=0; syncInBoard=true; stickAfter=(f.mode!=='slip'); aCommon=aA; fNeedC=p.m1*aA-p.F;
  }
  var Q=f1max*Math.abs(slip);
  var metrics=[
    {key:'aA',label:'滑块 A 加速度 a_A',value:fmtSigned(ended?0:aA,2),unit:'m·s⁻²'},
    {key:'aB',label:'长木板 B 加速度 a_B',value:fmtSigned(ended?0:aB,2),unit:'m·s⁻²'},
    {key:'vA',label:'滑块 A 速度 v_A',value:fmtSigned(vA,2),unit:'m·s⁻¹'},
    {key:'vB',label:'长木板 B 速度 v_B',value:fmtSigned(vB,2),unit:'m·s⁻¹'},
    {key:'vrel',label:'相对速度 v_A − v_B',value:fmtSigned(vrel,2),unit:'m·s⁻¹'},
    {key:'slip',label:'相对滑动距离 Δs',value:fmt(Math.abs(slip),2),unit:'m'},
    {key:'f1',label:'A、B 间摩擦力 f₁',value:fmt(f1,2),unit:'N'},
    {key:'Q',label:'摩擦生热 Q = f₁·Δs',value:fmt(Q,2),unit:'J'}
  ];
  return {
    scenario:'slab',regime:regime,regimeEn:regimeEn,stateType:stateType,accel:aA,
    values:{aA:aA,aB:aB,a:aA,aCommon:aCommon,fNeedC:fNeedC,vA:vA,vB:vB,v:vA,vRel:vrel,f1:f1,f1max:f1max,f2:f2,f2max:f2max,f1Dir:f1Dir,f2Dir:f2Dir,s:f.s,slipRel:slipRel,slipCur:slip,tSync:tSync,xSync:xSync,syncInBoard:syncInBoard,stickAfter:stickAfter,rel:rel,Q:Q,t:t,ended:ended,reason:reason},
    forces:bodyA.forces,bodies:bodies,resultant:bodyA.resultant,equations:eqs,metrics:metrics,
    summary:'上块 A '+regime+'；v_A = '+fmtSigned(vA,2)+' m·s⁻¹，v_B = '+fmtSigned(vB,2)+' m·s⁻¹，f₁ = '+fmt(f1,2)+' N，a_A = '+fmtSigned(ended?0:aA,2)+' m·s⁻²，a_B = '+fmtSigned(ended?0:aB,2)+' m·s⁻²'
  };
}
function analyzeConveyor(p,g,s){
  var W=p.m*g, N=W, fMax=p.mu*N;
  var v=s.v!=null?s.v:p.v0, pos=s.pos!=null?s.pos:p.x0, t=s.t||0;
  var ended=!!s.ended, reason=s.reason||'';
  var vb=p.vb, rel=v-vb, a=0, fMag=0, fDir=0, dirText='无摩擦力（与带共速）';
  var stateType='co-moving', regime='', regimeEn='co-moving';
  if(ended){
    stateType='ended'; fMag=0; a=0; regime='已离开传送带 · '+reason; regimeEn='left belt'; dirText=reason;
  }else if(p.mu<=1e-9){
    stateType='frictionless'; fMag=0; a=0;
    if(Math.abs(rel)>1e-4){ regime='光滑带面 · f = 0 · 物块保持速度不变（v_rel = '+fmtSigned(rel,2)+' m·s⁻¹）'; regimeEn='frictionless'; dirText='无摩擦'; }
    else { v=vb; rel=0; stateType='co-moving'; regime='与传送带共速 · 光滑带面 · f = 0'; regimeEn='co-moving'; }
  }else if(Math.abs(rel)>1e-4){
    stateType='slipping'; fMag=fMax; fDir=rel<0?0:180;
    a=rel<0?p.mu*g:-p.mu*g;
    var accelWord=Math.abs(v)<1e-4?('由静止开始'+(a>0?'向右':'向左')+'加速'):(a*v>0?((a>0?'向右':'向左')+'加速'):((v>0?'向右':'向左')+'减速'));
    regime=(rel<0?'物块相对传送带向后滑 · 摩擦力向右 · ':'物块相对传送带向前滑 · 摩擦力向左 · ')+accelWord;
    regimeEn=a*v>=0&&Math.abs(v)>1e-4||Math.abs(v)<1e-4?'accelerating':'decelerating';
    dirText=rel<0?'水平向右（传送带带动物块）':'水平向左（传送带阻碍物块）';
  }else{
    v=vb; rel=0; stateType='co-moving'; fMag=0; a=0; fDir=vb>=0?0:180;
    dirText='无摩擦力（相对静止，随带运动）';
    regime='与传送带共速 · 无相对滑动 · f = 0，随带'+(Math.abs(vb)<1e-4?'静止':'匀速'+(vb>0?'向右':'向左'));
    regimeEn='co-moving';
  }
  var forces=[
    makeForce('G','重力','Gravity',W,-90,'竖直向下',FC.G),
    makeForce('N','支持力','Normal force',N,90,'竖直向上',FC.N),
    makeForce('f','摩擦力','Friction',fMag,fDir,dirText,FC.f)
  ];
  var res=makeResultant(p.m*a,0);
  var aText=fmtSigned(a,2);
  var eqs=[];
  eqs.push('相对速度：v_rel = v − v带 = ('+fmtSigned(v,2)+') − ('+fmtSigned(vb,2)+') = '+fmtSigned(rel,2)+' m·s⁻¹');
  eqs.push('竖直平衡：N = mg = '+fmt(W,2)+' N（物块不离开带面）');
  if(p.mu<=1e-9){
    eqs.push('光滑带面：μ = 0 ⇒ f = 0，a = 0，物块保持初速度 v₀ 运动');
  }else if(stateType==='slipping'){
    eqs.push('滑动摩擦：f = μN = μmg = '+fmt(fMax,2)+' N（方向'+(rel<0?'向右':'向左')+'，与 v_rel 相反）');
    eqs.push('沿带面牛顿第二定律：a = F合 / m = '+(rel<0?'+':'−')+'f / m = '+(rel<0?'+':'−')+'μg = '+aText+' m·s⁻²（向右为正）');
  }else if(stateType==='co-moving'){
    eqs.push('共速阶段：v_rel = 0 ⇒ 水平方向无需摩擦力，f = 0，a = 0，物块随传送带'+(Math.abs(vb)<1e-4?'静止':'匀速'+(vb>0?'向右':'向左')));
  }else{
    eqs.push('物块已离开带面：'+reason+'；带面内摩擦力与加速度均为 0');
  }
  var tSync=null, xSync=null, slipRel=null, syncInBelt=false;
  if(p.mu>1e-9){
    var rel0=p.v0-p.vb;
    tSync=Math.abs(rel0)/(p.mu*g);
    if(tSync>1e-9){
      var a0=rel0<0?p.mu*g:-p.mu*g;
      xSync=p.x0+p.v0*tSync+0.5*a0*tSync*tSync;
      slipRel=rel0*rel0/(2*p.mu*g);
      syncInBelt=xSync>=-1e-6 && xSync<=p.L+1e-6;
      eqs.push('由初始条件：t共 = |v₀ − v带|/(μg) = '+fmt(tSync,2)+' s；Δs相对 = (v₀ − v带)²/(2μg) = '+fmt(slipRel,2)+' m；x共 = '+fmt(xSync,2)+' m'+(syncInBelt?'（在带内共速）':'（共速点不在带内，物块先离带）'));
    }else{
      xSync=p.x0; slipRel=0; syncInBelt=true;
      eqs.push('初始即共速：v_rel0 = 0 ⇒ 无相对滑动，f = 0，a = 0');
    }
  }
  var metrics=[
    {key:'a',label:'加速度 a（向右为正）',value:fmtSigned(a,2),unit:'m·s⁻²'},
    {key:'v',label:'物块速度 v（向右为正）',value:fmtSigned(v,2),unit:'m·s⁻¹'},
    {key:'x',label:'位置 x（距左端）',value:fmt(pos,2),unit:'m'},
    {key:'t',label:'时间 t',value:fmt(t,2),unit:'s'},
    {key:'f',label:'摩擦力 f',value:fmt(fMag,2),unit:'N'},
    {key:'vrel',label:'相对速度 v − v带',value:fmtSigned(rel,2),unit:'m·s⁻¹'}
  ];
  return {
    scenario:'conveyor',regime:regime,regimeEn:regimeEn,stateType:stateType,accel:a,
    values:{a:a,v:v,pos:pos,t:t,N:N,f:fMag,vb:vb,vRel:rel,tSync:tSync,xSync:xSync,slipRel:slipRel,syncInBelt:syncInBelt,ended:ended,reason:reason},
    forces:forces,bodies:[{id:'m',name:'物块',mass:p.m,forces:forces,resultant:res,accel:a}],resultant:res,equations:eqs,metrics:metrics,
    summary:'物块'+regime+'；v = '+fmtSigned(v,2)+' m·s⁻¹（带速 v带 = '+fmtSigned(vb,2)+' m·s⁻¹），f = '+fmt(fMag,2)+' N，a = '+aText+' m·s⁻²'
  };
}
function analyzeInclineConveyor(p,g,s){
  var sn=Math.sin(p.angle*Math.PI/180), cs=Math.cos(p.angle*Math.PI/180);
  var W=p.m*g, N=W*cs, fMax=p.mu*N, tan=sn/cs;
  var aDown=g*(p.mu*cs-sn), aUp=-g*(sn+p.mu*cs), stick=p.mu>=tan-1e-9;
  var v=s.v!=null?s.v:p.v0, pos=s.pos!=null?s.pos:p.x0, t=s.t||0;
  var ended=!!s.ended, reason=s.reason||'';
  var vb=p.vb, rel=v-vb, a=0, fMag=0, fDir=p.angle, dirText='静摩擦沿带面向上';
  var stateType='stuck', regime='', regimeEn='co-moving';
  if(ended){
    stateType='ended'; fMag=0; a=0; regime='已离开传送带 · '+reason; regimeEn='left belt'; dirText=reason;
  }else if(Math.abs(rel)>1e-4){
    stateType='slipping';
    if(rel<0){ fMag=fMax; fDir=p.angle; a=aDown; dirText='沿带面向上（物块比带慢，带动物块）'; }
    else { fMag=fMax; fDir=p.angle+180; a=aUp; dirText='沿带面向下（物块比带快，阻碍物块）'; }
    var word=Math.abs(a)<1e-4?'匀速滑动（a = 0）':(a>0?(v<-1e-4?'沿带面向下减速':'沿带面向上加速'):(v>1e-4?'沿带面向上减速':'沿带面向下加速'));
    regime=(rel<0?'物块比带慢 · 相对带向下滑 · 摩擦力沿带面向上 · ':'物块比带快 · 相对带向上滑 · 摩擦力沿带面向下 · ')+word;
    regimeEn=Math.abs(a)<1e-4?'sliding-uniform':(a*v>0?'accelerating':'decelerating');
  }else if(stick){
    v=vb; rel=0; stateType='stuck'; a=0; fMag=W*sn; fDir=p.angle;
    dirText=fMag<1e-6?'无摩擦力（带面水平）':'静摩擦沿带面向上（平衡重力分量）';
    regime='μ ≥ tanθ · 与带相对静止 · '+(fMag<1e-6?'f = 0':'静摩擦 f = mg sinθ = '+fmt(fMag,2)+' N')+' · 随带'+(Math.abs(vb)<1e-4?'静止':(vb>0?'向上匀速':'向下匀速'));
    regimeEn='co-moving';
  }else{
    stateType='slipping'; fMag=fMax; fDir=p.angle; a=aDown; dirText='沿带面向上（静摩擦不足，滑动摩擦）';
    regime='共速瞬间 μ < tanθ · 静摩擦不足 · 物块相对带向下滑动 · 摩擦力沿带面向上 · a = g(μcosθ − sinθ) = '+fmtSigned(aDown,2)+' m·s⁻²';
    regimeEn='sliding-back';
  }
  var forces=[
    makeForce('G','重力','Gravity',W,-90,'竖直向下',FC.G),
    makeForce('N','支持力','Normal force',N,90+p.angle,'垂直带面向上',FC.N),
    makeForce('f','摩擦力','Friction',fMag,fDir,dirText,FC.f)
  ];
  var mres=p.m*a, res=makeResultant(mres*cs,mres*sn);
  var aText=fmtSigned(a,2);
  var eqs=[];
  eqs.push('相对速度：v_rel = v − v带 = ('+fmtSigned(v,2)+') − ('+fmtSigned(vb,2)+') = '+fmtSigned(vb===0&&Math.abs(rel)<=1e-4?0:rel,2)+' m·s⁻¹（沿带面向上为正）');
  eqs.push('垂直带面平衡：N = mg·cosθ = '+fmt(N,2)+' N；沿带面重力分量：mg·sinθ = '+fmt(W*sn,2)+' N（沿带面向下）');
  eqs.push('共速判据：μ = '+fmt(p.mu,2)+'，tanθ = '+fmt(tan,3)+' ⇒ μ '+(stick?'≥ tanθ（共速后可随带；若 v带 = 0 则静止在带上）':'< tanθ（静摩擦不足，共速后仍相对带向下滑动）'));
  if(stateType==='slipping' && fMag>1e-9){
    eqs.push('滑动摩擦：f = μN = μmg·cosθ = '+fmt(fMax,2)+' N（方向'+(rel<0?'沿带面向上':'沿带面向下')+'，与 v_rel 相反）');
    eqs.push('沿带面牛顿第二定律：ma = '+(rel<0?'f − mg·sinθ':'−mg·sinθ − f')+' ⇒ a = '+(rel<0?'g(μcosθ − sinθ) = '+aText:'−g(sinθ + μcosθ) = '+aText)+' m·s⁻²（沿带面向上为正）');
  }else if(stateType==='stuck'){
    eqs.push('相对静止阶段：静摩擦与重力分量平衡，f = mg·sinθ = '+fmt(fMag,2)+' N，ΣF = 0 ⇒ a = 0，物块随带'+(Math.abs(vb)<1e-4?'静止':'匀速'));
  }else if(stateType==='ended'){
    eqs.push('物块已离开带面：'+reason+'；带面内摩擦力与加速度均为 0');
  }
  var tSync=null, xSync=null, slipRel=null, syncInBelt=false, stickAfter=stick;
  var rel0=p.v0-p.vb;
  if(Math.abs(rel0)<1e-6){
    tSync=0; xSync=p.x0; slipRel=0; syncInBelt=true;
    eqs.push('初始即 v_rel0 = 0：'+(stick?'μ ≥ tanθ，直接随带'+(Math.abs(vb)<1e-4?'静止':'匀速')+'，无相对滑动':'μ < tanθ，静摩擦不足，物块立即相对带向下滑动，a = '+fmtSigned(aDown,2)+' m·s⁻²'));
  }else{
    var a0=rel0<0?aDown:aUp;
    if(Math.abs(a0)>1e-9){
      tSync=Math.abs(rel0)/Math.abs(a0);
      xSync=p.x0+p.v0*tSync+0.5*a0*tSync*tSync;
      slipRel=rel0*rel0/(2*Math.abs(a0));
      syncInBelt=xSync>=-1e-6 && xSync<=p.L+1e-6;
      eqs.push('滑动阶段加速度：a = '+(rel0<0?'g(μcosθ − sinθ) = '+fmtSigned(a0,2):'−g(sinθ + μcosθ) = '+fmtSigned(a0,2))+' m·s⁻²');
      eqs.push('由初始条件：t共 = |v₀ − v带|/|a| = '+fmt(tSync,2)+' s；Δs相对 = (v₀ − v带)²/(2|a|) = '+fmt(slipRel,2)+' m；x共 = '+fmt(xSync,2)+' m'+(syncInBelt?'（在带内共速'+(stick?'，随后随带':(Math.abs(vb)<1e-4?'，随后静止在带上':'，随后相对带向下滑，不能随带'))+'）':'（共速点不在带内，物块先离带）'));
    }else{
      eqs.push('滑动阶段加速度 a = 0 ⇒ 物块相对带匀速滑动，不会达到新的共速');
    }
  }
  var metrics=[
    {key:'a',label:'加速度 a（沿带面向上为正）',value:fmtSigned(a,2),unit:'m·s⁻²'},
    {key:'v',label:'物块速度 v（沿带面向上为正）',value:fmtSigned(v,2),unit:'m·s⁻¹'},
    {key:'x',label:'位置 x（距底端）',value:fmt(pos,2),unit:'m'},
    {key:'t',label:'时间 t',value:fmt(t,2),unit:'s'},
    {key:'f',label:'摩擦力 f',value:fmt(fMag,2),unit:'N'},
    {key:'vrel',label:'相对速度 v − v带',value:fmtSigned(rel,2),unit:'m·s⁻¹'}
  ];
  return {
    scenario:'inclineconveyor',regime:regime,regimeEn:regimeEn,stateType:stateType,accel:a,
    values:{a:a,v:v,pos:pos,t:t,N:N,f:fMag,vb:vb,vRel:rel,tSync:tSync,xSync:xSync,slipRel:slipRel,syncInBelt:syncInBelt,tanTheta:tan,stick:stick,stickAfter:stickAfter,ended:ended,reason:reason,slip:s.slip||0},
    forces:forces,bodies:[{id:'m',name:'物块',mass:p.m,forces:forces,resultant:res,accel:a}],resultant:res,equations:eqs,metrics:metrics,
    summary:'物块'+regime+'；v = '+fmtSigned(v,2)+' m·s⁻¹（带速 v带 = '+fmtSigned(vb,2)+' m·s⁻¹），f = '+fmt(fMag,2)+' N，a = '+aText+' m·s⁻²'
  };
}
function analyzeIncline(p,g,s){
  var th=p.angle*Math.PI/180, W=p.m*g, N=Math.max(0,W*Math.cos(th)), fsMax=p.muS*N;
  var v=s.v!=null?s.v:p.v0, pos=s.pos!=null?s.pos:0.45*p.L, t=s.t||0;
  var D=W*Math.sin(th)-p.F, moving=Math.abs(v)>1e-4;
  var a=0,fMag=0,stateType='static',regime='',regimeEn='',fDir=th,dirText='沿斜面向上';
  var dirDown=180+th;
  if(moving){
    fMag=p.muK*N; stateType='dynamic';
    if(v>0){ a=(D-fMag)/p.m; fDir=th; dirText='沿斜面向上'; }
    else { a=(D+fMag)/p.m; fDir=dirDown; dirText='沿斜面向下'; }
    var magA=Math.abs(a), dirWord=v>0?'沿斜面向下':'沿斜面向上';
    if(magA<1e-3) regime='匀速滑动 · '+dirWord;
    else if(a*v>0) regime='加速滑动 · '+dirWord;
    else regime='减速滑动 · '+dirWord;
    regimeEn=a*v>=0?'accelerating':'decelerating';
  }else{
    if(Math.abs(D)<=fsMax+1e-9){
      a=0; fMag=Math.abs(D); stateType='static';
      if(Math.abs(D)<1e-9){ fDir=th; dirText='无相对滑动趋势'; regime='静止 · 无滑动趋势'; }
      else if(Math.abs(D)>=fsMax-0.02){ fDir=D>0?th:dirDown; dirText=D>0?'沿斜面向上（最大静摩擦）':'沿斜面向下（最大静摩擦）'; regime='临界静止 · 达到最大静摩擦'; }
      else { fDir=D>0?th:dirDown; dirText=D>0?'沿斜面向上（静摩擦）':'沿斜面向下（静摩擦）'; regime='静止 · 静摩擦平衡'; }
      regimeEn='static equilibrium';
    }else{
      fMag=p.muK*N; stateType='impending';
      if(D>0){ a=(D-fMag)/p.m; fDir=th; dirText='沿斜面向上'; regime='临界释放 · 将沿斜面向下滑动'; }
      else { a=(D+fMag)/p.m; fDir=dirDown; dirText='沿斜面向下'; regime='临界释放 · 将沿斜面向上滑动'; }
      regimeEn='impending motion';
    }
  }
  var Fdir=p.F>=0?th:dirDown;
  var forces=[
    makeForce('G','重力','Gravity',W,-90,'竖直向下',FC.G),
    makeForce('N','支持力','Normal force',N,90+th,'垂直斜面向上',FC.N),
    makeForce('f','摩擦力','Friction',fMag,fDir,dirText,FC.f),
    makeForce('F','外力','Applied force',Math.abs(p.F),Fdir,p.F>0?'沿斜面向上':(p.F<0?'沿斜面向下':'未施加'),FC.F)
  ];
  var netMag=Math.abs(p.m*a), res=makeResultant(0,0);
  res.mag=rnd(netMag,4); res.dir=rnd(a>0?dirDown:(a<0?th:0),2); res.dirText=!netMag?'平衡（合力为零）':(a>0?'沿斜面向下':'沿斜面向上');
  var aText=fmtSigned(a,2);
  var equations=[
    '垂直斜面：N = mg cosθ = '+fmt(p.m,2)+'×'+fmt(g,1)+'×cos'+fmt(p.angle,0)+'° = '+fmt(N,2)+' N',
    '沿斜面（向下为正）：F合 = mg sinθ − F − f = '+fmt(W*Math.sin(th),2)+' − ('+fmt(p.F,1)+') − ('+fmt(fMag,2)+') = '+fmt(p.m*a,2)+' N',
    (stateType==='static'?'平衡方程':'牛顿第二定律')+'：a = F合 / m = '+aText+' m·s⁻²（向下为正）',
    '最大静摩擦 fs,max = μs N = '+fmt(fsMax,2)+' N；实际 f = '+fmt(fMag,2)+' N（'+(stateType==='dynamic'?'滑动摩擦':(stateType==='impending'?'临界滑动摩擦':'静摩擦'))+'）'
  ];
  var metrics=[
    {key:'a',label:'加速度 a（向下为正）',value:fmtSigned(a,2),unit:'m·s⁻²'},
    {key:'v',label:'速度 v（向下为正）',value:fmtSigned(v,2),unit:'m·s⁻¹'},
    {key:'s',label:'位置 s（距顶端）',value:fmt(pos,2),unit:'m'},
    {key:'t',label:'时间 t',value:fmt(t,2),unit:'s'},
    {key:'N',label:'支持力 N',value:fmt(N,2),unit:'N'},
    {key:'f',label:'摩擦力 f',value:fmt(fMag,2),unit:'N'}
  ];
  return {
    scenario:'incline',regime:regime,regimeEn:regimeEn,stateType:stateType,accel:a,values:{a:a,v:v,pos:pos,t:t,N:N,f:fMag,fsMax:fsMax},
    forces:forces,bodies:[{id:'m',name:'物块',mass:p.m,forces:forces,resultant:res,accel:a}],resultant:res,equations:equations,metrics:metrics,
    summary:'物块'+regime+'；a = '+aText+' m·s⁻²（向下为正），N = '+fmt(N,2)+' N，f = '+fmt(fMag,2)+' N'
  };
}
function analyzeHorizontal(p,g,s){
  var th=p.angleF*Math.PI/180, W=p.m*g, F=p.F, Fx=F*Math.cos(th), Fy=Math.abs(F)*Math.sin(th);
  var N=Math.max(0,W-Fy), lift=Fy>W+1e-9, fsMax=p.muS*N;
  var v=s.v!=null?s.v:p.v0, pos=s.pos!=null?s.pos:0.45*p.L, t=s.t||0;
  var moving=Math.abs(v)>1e-4, a=0,fMag=0,stateType='static',regime='',regimeEn='',fDir=180,dirText='水平向左';
  var D=Fx;
  if(moving){
    fMag=N>1e-9?p.muK*N:0; stateType='dynamic';
    if(v>0){ a=(D-fMag)/p.m; fDir=180; dirText='水平向左'; }
    else { a=(D+fMag)/p.m; fDir=0; dirText='水平向右'; }
    var dirWord=v>0?'向右':'向左';
    if(Math.abs(a)<1e-3) regime='匀速滑动 · '+dirWord;
    else if(a*v>0) regime='加速滑动 · '+dirWord;
    else regime='减速滑动 · '+dirWord;
    regimeEn=a*v>=0?'accelerating':'decelerating';
  }else{
    if(Math.abs(D)<=fsMax+1e-9){
      a=0; fMag=Math.abs(D); stateType='static';
      if(Math.abs(D)<1e-9){ fDir=180; dirText='无相对滑动趋势'; regime='静止 · 无水平外力'; }
      else if(Math.abs(D)>=fsMax-0.02 && fsMax>0){ fDir=D>0?180:0; dirText=D>0?'水平向左（最大静摩擦）':'水平向右（最大静摩擦）'; regime='临界静止 · 达到最大静摩擦'; }
      else { fDir=D>0?180:0; dirText=D>0?'水平向左（静摩擦）':'水平向右（静摩擦）'; regime='静止 · 静摩擦平衡'; }
      regimeEn='static equilibrium';
    }else{
      fMag=N>1e-9?p.muK*N:0; stateType='impending';
      if(D>0){ a=(D-fMag)/p.m; fDir=180; dirText='水平向左'; regime='临界释放 · 将向右滑动'; }
      else { a=(D+fMag)/p.m; fDir=0; dirText='水平向右'; regime='临界释放 · 将向左滑动'; }
      regimeEn='impending motion';
    }
  }
  if(lift) regime+=' · 警告：F 竖直分量 ≥ 重力';
  var Fmag=Math.abs(F), Fdir=Fmag>1e-9?Math.atan2(Fy,Fx)*180/Math.PI:th;
  var FdirText=Fmag<1e-9?'未施加':(F>0?'斜向右上（仰角 '+fmt(p.angleF,0)+'°）':'斜向左上（仰角 '+fmt(p.angleF,0)+'°）');
  if(F<0 && p.angleF===0) FdirText='水平向左';
  if(F>0 && p.angleF===0) FdirText='水平向右';
  var forces=[
    makeForce('G','重力','Gravity',W,-90,'竖直向下',FC.G),
    makeForce('N','支持力','Normal force',N,90,'竖直向上',FC.N),
    makeForce('f','摩擦力','Friction',fMag,fDir,dirText,FC.f),
    makeForce('F','拉力 / 推力','Applied force',Fmag,Fdir,FdirText,FC.F)
  ];
  var res=makeResultant(p.m*a,0);
  var aText=fmtSigned(a,2);
  var eqs=[];
  if(p.angleF<0.5){
    eqs.push('竖直平衡：N = mg = '+fmt(W,2)+' N');
    eqs.push('水平方向（向右为正）：F合 = F − f = ('+fmt(F,1)+') − ('+fmt(fMag,2)+') = '+fmt(p.m*a,2)+' N');
  }else{
    eqs.push('竖直平衡：N + F sinα = mg ⇒ N = '+fmt(W,2)+' − '+fmt(Fy,2)+' = '+fmt(N,2)+' N');
    eqs.push('水平方向（向右为正）：F合 = F cosα − f = ('+fmt(Fx,2)+') − ('+fmt(fMag,2)+') = '+fmt(p.m*a,2)+' N');
  }
  eqs.push((stateType==='static'?'平衡方程':'牛顿第二定律')+'：a = F合 / m = '+aText+' m·s⁻²（向右为正）');
  eqs.push('最大静摩擦 fs,max = μs N = '+fmt(fsMax,2)+' N；实际 f = '+fmt(fMag,2)+' N（'+(stateType==='dynamic'?'滑动摩擦':(stateType==='impending'?'临界滑动摩擦':'静摩擦'))+'）');
  if(lift) eqs.push('模型边界：拉力竖直分量已达到或超过重力，本模型只保留水平滑动分量，不模拟离地升空。');
  var metrics=[
    {key:'a',label:'加速度 a（向右为正）',value:fmtSigned(a,2),unit:'m·s⁻²'},
    {key:'v',label:'速度 v（向右为正）',value:fmtSigned(v,2),unit:'m·s⁻¹'},
    {key:'x',label:'位置 x',value:fmt(pos,2),unit:'m'},
    {key:'t',label:'时间 t',value:fmt(t,2),unit:'s'},
    {key:'N',label:'支持力 N',value:fmt(N,2),unit:'N'},
    {key:'f',label:'摩擦力 f',value:fmt(fMag,2),unit:'N'}
  ];
  return {
    scenario:'horizontal',regime:regime,regimeEn:regimeEn,stateType:stateType,accel:a,values:{a:a,v:v,pos:pos,t:t,N:N,f:fMag,fsMax:fsMax,Fx:Fx,Fy:Fy,lift:lift},
    forces:forces,bodies:[{id:'m',name:'物块',mass:p.m,forces:forces,resultant:res,accel:a}],resultant:res,equations:eqs,metrics:metrics,
    summary:'物块'+regime+'；a = '+aText+' m·s⁻²（向右为正），N = '+fmt(N,2)+' N，f = '+fmt(fMag,2)+' N'
  };
}
function analyzePulley(p,g,s){
  var th=p.angle*Math.PI/180, thDeg=p.angle, sn=Math.sin(th), cs=Math.cos(th);
  var W1=p.m1*g, W2=p.m2*g, N1=Math.max(0,W1*cs), fsMax=p.muS*N1;
  var v=s.v!=null?s.v:p.v0, t=s.t||0, x=s.x||0;
  var D=W2-W1*sn, moving=Math.abs(v)>1e-4, sum=p.m1+p.m2;
  var a=0,fMag=0,T=0,stateType='static',regime='',regimeEn='',fAlong=0;
  var dirUp=thDeg, dirDown=180+thDeg;
  if(moving){
    fMag=p.muK*N1; stateType='dynamic';
    if(v>0){ a=(D-fMag)/sum; fAlong=-fMag; }
    else { a=(D+fMag)/sum; fAlong=fMag; }
    T=p.m2*(g-a);
    var magA=Math.abs(a), dWord=v>0?'B 下降 · A 沿斜面向上':'B 上升 · A 沿斜面向下';
    if(magA<1e-3) regime='匀速滑动 · '+dWord;
    else if(a*v>0) regime='加速滑动 · '+dWord;
    else regime='减速滑动 · '+dWord;
    regimeEn=a*v>=0?'accelerating':'decelerating';
  }else{
    if(Math.abs(D)<=fsMax+1e-9){
      a=0; fMag=Math.abs(D); fAlong=-D; T=p.m2*g; stateType='static';
      if(Math.abs(D)<1e-9) regime='静止 · 无滑动趋势（T = m₂g）';
      else if(Math.abs(D)>=fsMax-0.02) regime='临界静止 · 达到最大静摩擦';
      else regime='静止 · 静摩擦平衡';
      regimeEn='static equilibrium';
    }else{
      fMag=p.muK*N1; stateType='impending';
      if(D>0){ a=(D-fMag)/sum; fAlong=-fMag; regime='临界释放 · B 将下降、A 将上滑'; }
      else { a=(D+fMag)/sum; fAlong=fMag; regime='临界释放 · B 将上升、A 将下滑'; }
      T=p.m2*(g-a); regimeEn='impending motion';
    }
  }
  var fDirA=fAlong>1e-9?dirUp:(fAlong<-1e-9?dirDown:dirUp);
  var fDirText=Math.abs(fAlong)<1e-9?'0（无摩擦）':(fAlong>0?'沿斜面向上':'沿斜面向下');
  var forcesA=[
    makeForce('G₁','重力','Gravity',W1,-90,'竖直向下',FC.G),
    makeForce('N₁','支持力','Normal force',N1,90+thDeg,'垂直斜面向上',FC.N),
    makeForce('T','绳张力','Tension',T,thDeg,'沿斜面向上（绳拉 A）',FC.T),
    makeForce('f','摩擦力','Friction',fMag,fDirA,fDirText,FC.f)
  ];
  var forcesB=[
    makeForce('G₂','重力','Gravity',W2,-90,'竖直向下',FC.G),
    makeForce('T','绳张力','Tension',T,90,'竖直向上（绳拉 B）',FC.T)
  ];
  var netA=p.m1*a, netB=p.m2*a;
  var resA=makeResultant(0,0);
  resA.mag=rnd(Math.abs(netA),4); resA.dir=rnd(netA>0?thDeg:(netA<0?dirDown:0),2); resA.dirText=Math.abs(netA)<1e-9?'平衡（合力为零）':(netA>0?'沿斜面向上':'沿斜面向下');
  var resB=makeResultant(0,0);
  resB.mag=rnd(Math.abs(netB),4); resB.dir=rnd(netB>0?270:(netB<0?90:0),2); resB.dirText=Math.abs(netB)<1e-9?'平衡（合力为零）':(netB>0?'竖直向下':'竖直向上');
  var aText=fmtSigned(a,2);
  var fExpr=fAlong>=0?'+ f':'− f';
  var fEqNote=fAlong>=0?'f 沿斜面向上':'f 沿斜面向下';
  var eqs=[
    'A 垂直斜面：N₁ = m₁g cosθ = '+fmt(W1*cs,2)+' N；最大静摩擦 fs,max = μs N₁ = '+fmt(fsMax,2)+' N',
    'A 沿斜面（向上为正）：T − m₁g sinθ '+fExpr+' = m₁a = '+fmt(netA,2)+' N',
    'B 竖直（向下为正）：m₂g − T = m₂a = '+fmt(netB,2)+' N',
    '联立消去 T：a = [m₂g − m₁g sinθ '+(fAlong>=0?'+ f':'− f')+'] / (m₁ + m₂) = '+aText+' m·s⁻²（B 向下为正）',
    '绳张力：T = m₂(g − a) = '+fmt(T,2)+' N；实际 f = '+fmt(fMag,2)+' N，'+fEqNote+'（'+(stateType==='dynamic'?'滑动摩擦':(stateType==='impending'?'临界滑动摩擦':'静摩擦'))+'）'
  ];
  var metrics=[
    {key:'a',label:'加速度 a（B 向下为正）',value:fmtSigned(a,2),unit:'m·s⁻²'},
    {key:'v',label:'速度 v（B 向下为正）',value:fmtSigned(v,2),unit:'m·s⁻¹'},
    {key:'x',label:'位移 x（B 下降为正）',value:fmtSigned(x,2),unit:'m'},
    {key:'t',label:'时间 t',value:fmt(t,2),unit:'s'},
    {key:'T',label:'绳张力 T',value:fmt(T,2),unit:'N'},
    {key:'f',label:'A 所受摩擦力 f',value:fmt(fMag,2),unit:'N'}
  ];
  return {
    scenario:'pulley',regime:regime,regimeEn:regimeEn,stateType:stateType,accel:a,values:{a:a,v:v,x:x,t:t,T:T,f:fMag,N:N1,fsMax:fsMax},
    forces:forcesA,bodies:[{id:'A',name:'物块 A',mass:p.m1,forces:forcesA,resultant:resA,accel:a},{id:'B',name:'物块 B',mass:p.m2,forces:forcesB,resultant:resB,accel:a}],
    resultant:resA,equations:eqs,metrics:metrics,
    summary:'连接体'+regime+'；a = '+aText+' m·s⁻²（B 向下为正），T = '+fmt(T,2)+' N，f = '+fmt(fMag,2)+' N'
  };
}
function analyzeProjectile(p,g,s){
  var fi=flightInfo(p);
  var t=s.t||0,x=s.x||0,y=s.y!=null?s.y:p.h0,vx=s.vx!=null?s.vx:p.v0*Math.cos(p.angle*Math.PI/180),vy=s.vy!=null?s.vy:p.v0*Math.sin(p.angle*Math.PI/180);
  var m=p.m,k=p.drag,W=m*g,v=Math.hypot(vx,vy);
  var Fx=-k*vx, Fy=-W-k*vy;
  var dragMag=k*v;
  var stateType=s.ended?'landed':(t>1e-6?'dynamic':'ready');
  var regime=s.ended?('已落地 · 射程 R = '+fmt(x,2)+' m · 飞行时间 '+fmt(t,2)+' s'):(t>1e-6?(k>0?('飞行中 · 重力 + 线性阻力（v = '+fmt(v,2)+' m·s⁻¹）'):('飞行中 · 仅受重力（v = '+fmt(v,2)+' m·s⁻¹）')):'待释放 · 点击「释放」开始运动');
  if(s.ended && s.reason) regime=s.reason+' · 射程 R = '+fmt(x,2)+' m · 飞行时间 '+fmt(t,2)+' s';
  if(p.v0<=1e-9 && p.h0<=1e-9) regime='初速度为 0 且抛出高度为 0 · 停在起点';
  var dragDir=dragMag>1e-9?Math.atan2(-vy,-vx)*180/Math.PI:0;
  var forces=[
    makeForce('G','重力','Gravity',W,-90,'竖直向下（大小不变）',FC.G),
    makeForce('D','空气阻力','Drag force',dragMag,dragDir,dragMag>1e-9?'与速度方向相反':'未开启阻力（k = 0）',FC.D)
  ];
  var res=makeResultant(Fx,Fy);
  var vAng=v>1e-9?Math.atan2(vy,vx)*180/Math.PI:0;
  var eqs=[];
  if(k<=1e-9){
    eqs.push('水平方向：F合x = 0 ⇒ a_x = 0，v_x = v₀ cosθ = '+fmt(vx,2)+' m·s⁻¹（恒定）');
    eqs.push('竖直方向：F合y = −mg ⇒ a_y = −g = −'+fmt(g,1)+' m·s⁻²（恒定向下）');
    eqs.push('运动方程：x = v₀cosθ·t，y = h₀ + v₀sinθ·t − ½gt²；消去 t 得抛物线轨迹');
  }else{
    eqs.push('水平方向：ma_x = −k v_x ⇒ a_x = −(k/m)v_x = '+fmt(Fx/m,2)+' m·s⁻²');
    eqs.push('竖直方向：ma_y = −mg − k v_y ⇒ a_y = '+fmt(Fy/m,2)+' m·s⁻²');
    eqs.push('阻力：Fd = −k v，大小 Fd = k|v| = '+fmt(dragMag,2)+' N，方向与速度相反；轨迹不是抛物线，机械能减少');
  }
  eqs.push('理论预测（当前参数）：飞行时间 T ≈ '+fmt(fi.T,2)+' s，水平射程 R ≈ '+fmt(fi.R,2)+' m，最大高度 H ≈ '+fmt(fi.H,2)+' m');
  var peak=s.peakY!=null?s.peakY:Math.max(p.h0,y);
  var metrics=[
    {key:'t',label:'时间 t',value:fmt(t,2),unit:'s'},
    {key:'x',label:'水平位移 x',value:fmt(x,2),unit:'m'},
    {key:'y',label:'离地高度 y',value:fmt(y,2),unit:'m'},
    {key:'v',label:'速度大小 v',value:fmt(v,2),unit:'m·s⁻¹'},
    {key:'F',label:'合外力 F合',value:fmt(res.mag,2),unit:'N'},
    {key:'peak',label:'最大高度 Hmax',value:fmt(peak,2),unit:'m'}
  ];
  return {
    scenario:'projectile',regime:regime,regimeEn:stateType,stateType:stateType==='ready'?'static':stateType,accel:{x:Fx/m,y:Fy/m},values:{t:t,x:x,y:y,vx:vx,vy:vy,v:v,a:Math.hypot(Fx/m,Fy/m),F:res.mag,angle:vAng,peak:peak,R:fi.R,T:fi.T,H:fi.H},forces:forces,
    bodies:[{id:'m',name:'小球',mass:m,forces:forces,resultant:res,accel:Math.hypot(Fx/m,Fy/m)}],resultant:res,equations:eqs,metrics:metrics,
    summary:'小球'+regime+'；v = '+fmt(v,2)+' m·s⁻¹，F合 = '+fmt(res.mag,2)+' N'
  };
}
function parseNumberList(text){
  var re=/([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])/g,m,out=[];
  while((m=re.exec(text))){
    var pre=text.slice(Math.max(0,m.index-6),m.index);
    if(/(?:^|[^a-zA-Z])g\s*[=＝取为是]\s*$/.test(pre)) continue;
    var val=parseFloat(m[1]); if(m[2]==='克'||m[2]==='g') val=val/1000;
    out.push({val:val,index:m.index});
  }
  return out;
}
function parseLocalText(raw){
  var text=String(raw||'').trim();
  if(!text) return {ok:false,error:'题干为空：请先粘贴题目文字或导入 AI 协议 JSON。'};
  var norm=text.replace(/[\uFF10-\uFF19]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0);}).replace(/[\uFF21-\uFF3A\uFF41-\uFF5A]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0xFEE0);}).replace(/[，]/g,',').replace(/[；]/g,';').replace(/[：]/g,':');
  var notes=[],warnings=[],key=null;
  var projRe=/(抛出|斜抛|平抛|抛体|发射|落地|射程|轨迹|斜向上|水平抛|自由落体)/;
  var conveyorRe=/(传送带|皮带|传送皮带)/;
  var pulleyRe=/(滑轮|轻绳|细绳|不可伸长的绳|连接体|绳跨|绕过定滑轮|跨过定滑轮)/;
  var inclineRe=/(斜面|倾角|斜坡|坡面|沿斜面)/;
  var horizRe=/(水平面|水平地面|水平桌面|水平轨道|粗糙水平|光滑水平|水平拉力|水平推力|水平方向|向右拉|向左拉|水平方向成)/;
  var slabRe=/(板块|长木板|木板|叠放|滑块滑上|滑上.*?板|板上)/;
  if(conveyorRe.test(norm)) key=/(倾斜|倾角|斜放|斜坡|斜面|与水平面?成\s*[0-9])/.test(norm)?'inclineconveyor':'conveyor';
  else if(slabRe.test(norm)) key='slab';
  else if(projRe.test(norm)) key='projectile';
  else if(pulleyRe.test(norm)) key='pulley';
  else if(inclineRe.test(norm)) key='incline';
  else if(horizRe.test(norm)) key='horizontal';
  else if(/质量|拉力|推力|摩擦|物块|物体/.test(norm)) { key='horizontal'; notes.push('未识别到明确场景关键词，默认按「水平面」处理，可在上方模型页签核对。'); }
  if(!key) return {ok:false,error:'未能从题干识别力学模型：请包含斜面 / 水平面 / 传送带 / 板块 / 滑轮 / 抛出等关键词，或直接选择题图模型。'};
  if(pulleyRe.test(norm) && /多斜面|弹簧|圆周|双滑轮|滑轮组|电梯|升降机/.test(norm)) warnings.push('题干包含本转换器未完整建模的结构（弹簧/圆周/多滑轮等），当前按最接近的连接体模型近似演示。');
  if(isBeltKey(key) && /平抛|落地|地面|台阶|离带后/.test(norm)) warnings.push('题干包含物块离带后的抛体或落地阶段：本模型只演示带面上的相对滑动、共速与离带过程。');
  if(key==='slab' && /弹簧|圆周|电梯|升降机|传送带|皮带/.test(norm)) warnings.push('题干包含本转换器未完整建模的结构（弹簧/圆周/传送带等），当前按板块模型近似演示。');
  if(key==='slab' && /(?:然后|之后|同时)[^。；;]{0,10}?(?:撤去|撤掉|去掉)拉力/.test(norm)) warnings.push('题干含“撤去拉力”等分段受力过程：当前只演示恒定拉力下的连续过程，可在关键点重置后手动调整 F。');
  if(/空气阻力/.test(norm) && !/不计空气阻力|忽略空气阻力|不计阻力|忽略阻力/.test(norm) && key!=='projectile') warnings.push('题干提及空气阻力：本转换器仅在抛体模型中支持线性阻力，其余模型忽略空气阻力。');
  var p=clone(SCENARIOS[key].defaults);
  var setIf=function(k,v){ if(v!=null && isFinite(v)) p[k]=v; };
  var gM=norm.match(/(?:g\s*(?:取|值取|＝|=|为|是)\s*)([0-9]+(?:\.[0-9]+)?)/i);
  if(gM) setIf('g',parseFloat(gM[1]));
  var vals=parseNumberList(norm);
  var toKg=function(v,u){ return (u==='克'||u==='g')?v/1000:v; };
  var pairM=norm.match(/质量\s*(?:分别|依次)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)?\s*(?:和|、|,|与)\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)?/i);
  if(key==='pulley'){
    var ma=norm.match(/(?:^|[^a-zA-Z])A\s*(?:物块|物体|块)?\s*(?:质量|m1|m₁)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])/i);
    var mb=norm.match(/(?:^|[^a-zA-Z])B\s*(?:物块|物体|块)?\s*(?:质量|m2|m₂)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])/i);
    if(ma) setIf('m1',toKg(parseFloat(ma[1]),ma[2]));
    if(mb) setIf('m2',toKg(parseFloat(mb[1]),mb[2]));
    if(pairM){
      if(!ma) setIf('m1',toKg(parseFloat(pairM[1]),pairM[2]||'kg'));
      if(!mb) setIf('m2',toKg(parseFloat(pairM[3]),pairM[4]||pairM[2]||'kg'));
    }
    if(!ma&&!mb&&!pairM&&vals.length>=2){ setIf('m1',vals[0].val); setIf('m2',vals[1].val); notes.push('题干含两个质量数值，已按出现顺序设为 m₁（A）与 m₂（B），请核对。'); }
    else if(!ma&&!mb&&!pairM&&vals.length===1){ setIf('m1',vals[0].val); notes.push('只识别到一个质量数值，已赋给 A；B 沿用默认值 '+fmt(p.m2,1)+' kg，请核对。'); }
    if(vals.length>2 && (!ma||!mb)) notes.push('题干含多个质量数值，本模型仅使用 A、B 两个物块，请核对质量赋值。');
  }else if(key==='slab'){
    var maS=norm.match(/(?:滑块|上块|物块\s*A|A\s*滑块)\s*(?:质量)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])/i);
    if(!maS) maS=norm.match(/质量\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])[^。；;]{0,6}?(?:滑块|上块)/i);
    var mbTail=maS?norm.slice(maS.index+maS[0].length):norm;
    var mbRx1=/(?:长木板|木板|下板)(?:长(?:度)?)?[^。；;]{0,18}?质量\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])/i;
    var mbRx2=/(?:长木板|木板|下板)\s*(?:质量)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])/i;
    var mbRx3=/质量\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(kg|千克|公斤|克|g)(?![a-zA-Z·\/])[^。；;]{0,16}?(?:长木板|木板|下板)/i;
    var mbS=mbTail.match(mbRx1)||mbTail.match(mbRx2)||mbTail.match(mbRx3)||norm.match(mbRx1)||norm.match(mbRx3);
    if(maS) setIf('m1',toKg(parseFloat(maS[1]),maS[2]));
    if(mbS) setIf('m2',toKg(parseFloat(mbS[1]),mbS[2]));
    if(pairM){
      if(!maS) setIf('m1',toKg(parseFloat(pairM[1]),pairM[2]||'kg'));
      if(!mbS) setIf('m2',toKg(parseFloat(pairM[3]),pairM[4]||pairM[2]||'kg'));
    }
    if(!maS&&!mbS&&!pairM&&vals.length>=2){ setIf('m1',vals[0].val); setIf('m2',vals[1].val); notes.push('题干含两个质量数值，已按出现顺序设为 m₁（滑块 A）与 m₂（长木板 B），请核对。'); }
    else if(!maS&&!mbS&&!pairM&&vals.length===1){ setIf('m1',vals[0].val); notes.push('只识别到一个质量数值，已赋给滑块 A；长木板 B 沿用默认值 '+fmt(p.m2,1)+' kg，请核对。'); }
    else if((maS||mbS)&&!(maS&&mbS)) notes.push('只识别到一个质量数值（'+(maS?'滑块 A':'长木板 B')+'），另一对象沿用默认值，请核对。');
  }else{
    if(pairM) setIf('m',toKg(parseFloat(pairM[1]),pairM[2]||'kg'));
    else if(vals.length) setIf('m',vals[0].val);
  }
  var angM;
  if(key==='projectile'){
    angM=norm.match(/(?:抛射角|发射角|抛角|仰角|初速度与水平方向夹角|与水平(?:方向|面)?成)\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:°|度)/);
    if(angM) setIf('angle',parseFloat(angM[1]));
    else if(/平抛|水平抛/.test(norm)) setIf('angle',0);
    else if(/斜抛|斜向上|斜向/.test(norm)) notes.push('题干未给出抛射角，沿用默认 35°，可按题设调节。');
    var hM=norm.match(/(?:距地面|离地面|距水平地面|离水平地面|距水平面|离水平面|高度|高)\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)(?:高|处|的高台|高台|的平台)?/);
    if(hM) setIf('h0',parseFloat(hM[1]));
    var kM=norm.match(/(?:阻力系数|空气阻力系数|k)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
    if(kM) setIf('drag',parseFloat(kM[1]));
    if(/不计空气阻力|忽略空气阻力|不计阻力|忽略阻力/.test(norm)) setIf('drag',0);
  }else{
    if(key==='pulley'||key==='incline'||key==='inclineconveyor'){
      angM=norm.match(/(?:倾角|斜面夹角|斜坡倾角|斜面倾角|带面倾角|传送带.*?与水平面?夹角|斜面与水平面?夹角|θ)\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:°|度)/);
      if(!angM) angM=norm.match(/与水平面?\s*成\s*([0-9]+(?:\.[0-9]+)?)\s*(?:°|度)/);
      if(!angM) angM=norm.match(/(?:倾斜|倾角)\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:°|度)/);
      if(angM) setIf('angle',parseFloat(angM[1]));
    }else if(key==='horizontal'){
      angM=norm.match(/(?:与水平(?:方向|面)?成|斜向上|仰角)\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:°|度)/);
      if(angM) setIf('angleF',parseFloat(angM[1]));
    }
  }
  var muK=norm.match(/(?:动摩擦因数|动摩擦系数|μk|μ_k)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
  var muS=norm.match(/(?:最大?静摩擦因数|静摩擦系数|μs|μ_s)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
  var muG=norm.match(/(?:摩擦因数|摩擦系数|μ)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
  var muOnly=null;
  if(muG && !/静摩擦|动摩擦/.test(norm.slice(Math.max(0,muG.index-2),muG.index+2))) muOnly=parseFloat(muG[1]);
  if(key==='slab'){
    var mAB=norm.match(/(?:滑块|上块|A|物块)[^。；;]{0,16}?(?:与|和|跟|同)\s*(?:长木板|木板|B|下板)[^。；;]{0,10}?(?:之间|间|间的)?\s*(?:的)?(?:动摩擦因数|动摩擦系数|摩擦因数|摩擦系数|μ1|μ₁)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
    if(!mAB) mAB=norm.match(/(?:长木板|木板|B|下板)\s*(?:与|和|跟|同)\s*(?:滑块|上块|A|物块)[^。；;]{0,10}?(?:之间|间|间的)?\s*(?:的)?(?:动摩擦因数|动摩擦系数|摩擦因数|摩擦系数|μ1|μ₁)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
    var mGB=norm.match(/(?:长木板|木板|B|下板|板)\s*(?:与|和|跟|同)\s*(?:水平)?(?:地面|水平面)[^。；;]{0,8}?(?:之间|间|间的)?\s*(?:的)?(?:动摩擦因数|动摩擦系数|摩擦因数|摩擦系数|μ2|μ₂)\s*(?:为|是|=|:)?\s*([0-9]*\.?[0-9]+)/i);
    var mu1v=mAB?parseFloat(mAB[1]):null, mu2v=mGB?parseFloat(mGB[1]):null;
    if(mu1v==null && mu2v==null){
      if(muK) mu1v=parseFloat(muK[1]);
      else if(muG) mu1v=parseFloat(muG[1]);
      else if(muS) mu1v=parseFloat(muS[1]);
      if(mu1v!=null) notes.push('题干只给出一个摩擦因数，已设为 A、B 间动摩擦因数 μ₁ = '+fmt(mu1v,2)+'；木板与地面间 μ₂ 沿用默认 '+fmt(p.mu2,2)+'，请核对。');
    }else if(mu1v==null && muG && mGB && muG.index<mGB.index){
      mu1v=parseFloat(muG[1]);
    }
    if(mu1v!=null) setIf('mu1',mu1v);
    if(mu2v!=null) setIf('mu2',mu2v);
    else if(/光滑/.test(norm) && /(?:地面|水平面)/.test(norm)) setIf('mu2',0);
    if(/粗糙/.test(norm) && mu1v==null && mu2v==null && !/光滑/.test(norm)) notes.push('题干仅写「粗糙」未给数值，沿用默认 μ₁ = '+fmt(p.mu1,2)+'、μ₂ = '+fmt(p.mu2,2)+'，请核对。');
  }else if(isBeltKey(key)){
    var muC=null;
    if(muK) muC=parseFloat(muK[1]);
    else if(muG) muC=parseFloat(muG[1]);
    else if(muS) muC=parseFloat(muS[1]);
    if(muC==null && /光滑/.test(norm)) muC=0;
    if(muC!=null) setIf('mu',muC);
    if(/粗糙/.test(norm) && muC==null && !/光滑/.test(norm)) notes.push('题干仅写「粗糙」未给数值，沿用默认 μ = '+fmt(p.mu,2)+'，请核对。');
    var vbM=norm.match(/(?:传送带|皮带|带速)\s*(?:向右|向左)?\s*(?:以|的|运行|传动|保持)?\s*(?:速度|速率|带速)?\s*(?:大小)?\s*(?:为|是|=|:|保持)?\s*(?:以)?\s*(?:v\s*=\s*)?([0-9]+(?:\.[0-9]+)?)\s*(?:米每秒|米\/秒|m·s⁻¹|m\\?\/s|ms-1)/);
    if(vbM){
      var vbVal=parseFloat(vbM[1]);
      var vbCtx=norm.slice(Math.max(0,vbM.index-12),vbM.index+vbM[0].length+24);
      if(/向左|左运动|左传动|逆时针|沿斜面向下|沿带面向下|向下/.test(vbCtx)) vbVal=-Math.abs(vbVal);
      else if(/向右|右运动|右传动|顺时针|沿斜面向上|沿带面向上|向上/.test(vbCtx)) vbVal=Math.abs(vbVal);
      setIf('vb',vbVal);
    }
    var lM=norm.match(/(?:总长度|长度|间距|两端相距|两端距离|长)\s*(?:为|是|=|:)?\s*(?:L\s*=?\s*)?([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)(?![·\/a-zA-Z])/);
    if(!lM) lM=norm.match(/(?:^|[^a-zA-Z])L\s*(?:=|为|是|:)\s*([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)/);
    if(lM) setIf('L',parseFloat(lM[1]));
    var xR=norm.match(/(?:距左端|距离左端|离左端|距底端|距离底端|离底端|距下端|离下端)\s*(?:为|是|=)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)(?![·\/a-zA-Z])/);
    if(xR) setIf('x0',parseFloat(xR[1]));
    else if(/(?:轻(?:轻)?放(?:在|到|于)?|放在|置于|从|由)\s*(?:右端|顶端|上端|最高端)|(?:右端|顶端|上端)放/.test(norm)) setIf('x0',p.L);
    else if(/(?:轻(?:轻)?放(?:在|到|于)?|放在|置于|从|由)\s*(?:左端|底端|下端|最低端)|(?:左端|底端|下端)放/.test(norm)) setIf('x0',0);
  }else{
    if(/光滑/.test(norm)){ setIf('muS',0); setIf('muK',0); }
    if(muG && !muOnly && !muK && !muS){ muOnly=parseFloat(muG[1]); }
    if(muOnly!=null){ setIf('muS',muOnly); setIf('muK',muOnly); if(muOnly>0) notes.push('题干只给出一个摩擦因数，已同时设为 μs = μk = '+fmt(muOnly,2)+'；如需区分请手动调节。'); }
    if(muK){ setIf('muK',parseFloat(muK[1])); if(!muS && muOnly==null) setIf('muS',parseFloat(muK[1])); }
    if(muS) setIf('muS',parseFloat(muS[1]));
    if(/粗糙/.test(norm) && muOnly==null && !muK && !muS && !/光滑/.test(norm)) notes.push('题干仅写「粗糙」未给数值，沿用默认 μs = '+fmt(p.muS,2)+'、μk = '+fmt(p.muK,2)+'，请核对。');
  }
  if(key==='slab'){
    var lS=norm.match(/(?:长木板长(?:度)?|木板长(?:度)?|板长|板长度|长木板长度|长度|长)\s*(?:为|是|=|:)?\s*(?:L\s*=?\s*)?([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)(?![·\/a-zA-Z])/);
    if(!lS) lS=norm.match(/(?:^|[^a-zA-Z])L\s*(?:=|为|是|:)\s*([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)/);
    if(lS) setIf('L',parseFloat(lS[1]));
    var xS=norm.match(/(?:距木板左端|距离木板左端|距板左端|离木板左端|距左端)\s*(?:为|是|=)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:m|米)(?![·\/a-zA-Z])/);
    if(xS) setIf('x0',parseFloat(xS[1]));
    else if(/正中央|中央|中间|中点/.test(norm) && /(?:木板|板)/.test(norm)) setIf('x0',Math.round(p.L*0.5*2)/2);
    else if(/右端/.test(norm) && /(?:木板|板|滑上)/.test(norm)) setIf('x0',p.L);
    else if(/左端/.test(norm) && /(?:木板|板|滑上)/.test(norm)) setIf('x0',0.5);
    if(/滑上.*?(?:长木板|木板|板)|滑到.*?(?:长木板|木板|板)/.test(norm) && !/初速度|初速|v0|v₀/.test(norm)) notes.push('题干提到滑块滑上木板：初速度请核对（默认 v₀ = '+fmt(p.v0,1)+' m·s⁻¹），本模型设定长木板初速度为零。');
  }
  if(key==='incline'||key==='horizontal'||key==='slab'){
    var fM=norm.match(/(?:拉力|推力|外力)\s*(?:大小)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*N/);
    if(!fM) fM=norm.match(/(?:^|[^a-zA-Z])F\s*(?:大小)?\s*(?:=|为|是|:)\s*([0-9]+(?:\.[0-9]+)?)\s*N/i);
    if(fM) setIf('F',parseFloat(fM[1]));
    if(key==='horizontal'){
      if(/向左|水平向左|往左|左拉|左推/.test(norm) && fM) setIf('F',-Math.abs(p.F));
      else if(/向右|水平向右|往右|右拉|右推/.test(norm) && fM) setIf('F',Math.abs(p.F));
      else if(/向左|水平向左|往左|左拉|左推/.test(norm) && !fM) notes.push('题干提到向左施力但未给出大小，沿用默认 F = '+fmt(p.F,1)+' N，请核对并调整为负值。');
    }else if(key==='slab'){
      if(/向左|水平向左|往左|左拉|左推/.test(norm) && fM) setIf('F',-Math.abs(p.F));
      else if(/向右|水平向右|往右|右拉|右推/.test(norm) && fM) setIf('F',Math.abs(p.F));
    }else{
      if(/沿斜面向下|向下拉|向下推/.test(norm) && fM) setIf('F',-Math.abs(p.F));
      else if(/沿斜面向上|向上拉|向上推/.test(norm) && fM) setIf('F',Math.abs(p.F));
    }
  }
  var vM=norm.match(/(?:初速度|初速|v0|v₀)\s*(?:大小)?\s*(?:为|是|=|:)?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:米每秒|米\/秒|m·s⁻¹|m\\?\/s|ms-1)/);
  if(!vM) vM=norm.match(/(?:以|用)\s*([0-9]+(?:\.[0-9]+)?)\s*(?:米每秒|米\/秒|m·s⁻¹|m\\?\/s|ms-1)\s*(?:的)?\s*(?:初速度|初速)/);
  if(vM){
    var vv=parseFloat(vM[1]);
    if(key==='incline'){
      if(/沿斜面向上|向上滑|向上运动/.test(norm)) vv=-Math.abs(vv);
      setIf('v0',vv);
    }else if(key==='horizontal'){
      if(/向左|水平向左|往左/.test(norm)) vv=-Math.abs(vv);
      setIf('v0',vv);
    }else if(key==='pulley'){
      if(/B\s*(?:上升|向上)|A\s*(?:下滑|向下)/i.test(norm)) vv=-Math.abs(vv);
      setIf('v0',vv);
    }else if(key==='conveyor'||key==='inclineconveyor'){
      var vAfter=norm.slice(vM.index+vM[0].length,vM.index+vM[0].length+26);
      var vBefore=norm.slice(Math.max(0,vM.index-12),vM.index).split(/[，,。；;]/).pop();
      var vNeg=key==='inclineconveyor'?(/沿斜面向下|沿带面向下|向下滑|向下/.test(vAfter)||(!/沿斜面向上|沿带面向上|向上滑|向上/.test(vAfter)&&/沿斜面向下|沿带面向下|向下/.test(vBefore))):(/向左|水平向左|往左/.test(vAfter)||(!/向右|水平向右|往右/.test(vAfter)&&/向左|水平向左|往左/.test(vBefore)));
      if(vNeg) vv=-Math.abs(vv);
      setIf('v0',vv);
    }else if(key==='slab'){
      var vAf=norm.slice(vM.index+vM[0].length,vM.index+vM[0].length+26);
      if(/向左|水平向左|往左/.test(vAf)) vv=-Math.abs(vv);
      setIf('v0',vv);
    }else setIf('v0',Math.abs(vv));
  }
  if(/从静止|由静止|静止释放|静止开始|轻轻放|轻放|无初速|初速度为零/.test(norm)) setIf('v0',0);
  if(key==='projectile' && /平抛|水平抛出|水平抛/.test(norm)) setIf('angle',0);
  if(key==='pulley' && p.muS<p.muK) p.muS=p.muK;
  p=normalizeParams(key,p);
  var titleText=text.replace(/\s+/g,' ').slice(0,30)+(text.length>30?'…':'');
  var proto={spec:SPEC,title:titleText,scenario:key,params:p,source:{text:text,parser:'local-text'}};
  return {ok:true,protocol:proto,notes:notes,warnings:warnings,summary:'本地题干解析完成：'+SCENARIOS[key].name+'模型；'+(notes.concat(warnings).join(' ')||'已按默认模型提取主要参数，请在右侧核对。')};
}
function validateProtocol(obj){
  if(!obj || typeof obj!=='object') return {ok:false,error:'协议不是 JSON 对象。'};
  if(obj.spec!==SPEC) return {ok:false,error:'协议 spec 必须为 '+SPEC+'。'};
  var key=String(obj.scenario||'');
  if(!SCENARIOS[key]) return {ok:false,error:'scenario 必须是 incline / horizontal / conveyor / inclineconveyor / slab / pulley / projectile。'};
  var params=obj.params||{};
  if(typeof params!=='object') return {ok:false,error:'params 必须是对象。'};
  var bad=[];
  Object.keys(params).forEach(function(k){
    if(!paramDef(key,k)) bad.push(k);
    else if(typeof params[k]!=='number' || !isFinite(params[k])) bad.push(k);
  });
  if(bad.length) return {ok:false,error:'params 含未知或非数值字段：'+bad.join(', ')+'。'};
  var p=normalizeParams(key,params);
  var src=obj.source&&typeof obj.source==='object'?obj.source:{};
  var protocol={spec:SPEC,title:String(obj.title||SCENARIOS[key].title).slice(0,80),scenario:key,params:p,source:{text:String(src.text||''),parser:String(src.parser||'ai-protocol'),image:src.image&&typeof src.image==='object'?{name:String(src.image.name||''),width:Number(src.image.width)||0,height:Number(src.image.height)||0}:null}};
  var cmds=Array.isArray(obj.commands)?obj.commands.filter(function(c){return typeof c==='string'&&c.trim();}).slice(0,8):[];
  if(cmds.length) protocol.commands=cmds;
  return {ok:true,protocol:protocol,warnings:[]};
}
var st={scenario:'incline',params:{},sim:null,playing:false,speed:1,raf:0,visible:false,lastTs:0,lastUi:0,fbdScale:1,showFbd:true,showVec:true,image:null,showImage:false,imageOpacity:0.3,drag:null,hover:null,title:'',parser:'manual',lastA:null,layout:null,zoomUntil:0,hintTimer:0,probeMsg:''};
Object.keys(SCENARIOS).forEach(function(k){ st.params[k]=clone(SCENARIOS[k].defaults); });
var elPlay=$('#probPlay'), elPause=$('#probPause'), elReset=$('#probReset'), elSpeed=$('#probSpeed'), elSpeedVal=$('#probSpeedVal');
var elMetrics=$('#probMetrics'), elRegime=$('#probRegime'), elEq=$('#probEquation'), elForces=$('#probForceList'), elAssum=$('#probAssumption');
var elPill=$('#probScenarioPill'), elMsg=$('#probMsg'), elCmdChips=$('#probCmdChips'), elControls=$('#probControls'), elRecent=$('#probRecent'), elText=$('#probText');
var elHint=$('#probCanvasHint'), elCaption=$('#probCaption'), elDrop=$('#probDrop'), elImgInput=$('#probImgInput'), elImgName=$('#probImgName');
var elProtoBox=$('#probProtocolBox'), elProtoText=$('#probProtocolText'), elProtoToggle=$('#probProtocolToggle');
var elFbdToggle=$('#probFbdToggle'), elVecToggle=$('#probVecToggle'), elImgToggle=$('#probImageToggle'), elImgOpacity=$('#probImageOpacity'), elImgOpacityVal=$('#probImageOpacityVal'), elImgPreview=$('#probImagePreview'), elImgPreviewImg=$('#probImagePreviewImg');
var cv=$('#probCanvas'), ctx=cv?cv.getContext('2d'):null;
function curParams(){ return st.params[st.scenario]; }
function storeGet(){
  try{
    var s=window.LabV2&&window.LabV2.store;
    if(s&&s.keys&&s.keys[STORE_KEY]) return s.getList(STORE_KEY)||[];
    return JSON.parse(localStorage.getItem('wb-lab-problem-history-v1')||'[]')||[];
  }catch(e){ return []; }
}
function storeSet(list){
  try{
    var s=window.LabV2&&window.LabV2.store;
    if(s&&s.keys&&s.keys[STORE_KEY]){ s.setList(STORE_KEY,list); return; }
    localStorage.setItem('wb-lab-problem-history-v1',JSON.stringify(list));
  }catch(e){}
}
function setMsg(text,tone){
  if(!elMsg) return;
  elMsg.textContent=text;
  elMsg.className='note prob-msg'+(tone==='ok'?' prob-ok':tone==='warn'?' prob-warn':tone==='bad'?' prob-bad':'');
}
function flow(stage){
  if(!T.setFlow) return;
  var map={import:[0,0],params:[1,1],analyze:[2,2],run:[3,3],observe:[4,4],saved:[4,5]};
  var m=map[stage]||[0,0];
  T.setFlow('probFlow',m[0],m[1]);
}
function initParamsAll(){
  Object.keys(SCENARIOS).forEach(function(k){ st.params[k]=clone(SCENARIOS[k].defaults); });
}
function defaultSim(key,p){
  if(key==='incline'||key==='horizontal') return {pos:0.45*p.L,v:p.v0,t:0,trail:[],ended:false,reason:'',lastTrail:0};
  if(key==='conveyor'||key==='inclineconveyor') return {pos:clamp(p.x0,0,p.L),v:p.v0,t:0,trail:[],ended:false,reason:'',lastTrail:0,slip:0};
  if(key==='slab'){ var xS0=clamp(p.x0,0,p.L); return {rel:xS0,xA:xS0,xB:0,vA:p.v0,vB:0,v:p.v0,t:0,trail:[],ended:false,reason:'',lastTrail:0,slip:0}; }
  if(key==='pulley'){
    var s0=0.4*p.L;
    return {x:0,v:p.v0,t:0,trail:[],ended:false,reason:'',lastTrail:0,s1:s0,h:0.8,s1_0:s0,h0:0.8,xMin:-Math.min(s0,0.35),xMax:Math.min(p.L-s0,1.8)};
  }
  var th=p.angle*Math.PI/180, vx=p.v0*Math.cos(th), vy=p.v0*Math.sin(th);
  return {x:0,y:p.h0,vx:vx,vy:vy,t:0,trail:[{x:0,y:p.h0}],ended:false,reason:'',lastTrail:0,peakX:0,peakY:p.h0};
}
function resetSim(){
  st.sim=defaultSim(st.scenario,curParams());
  st.playing=false; st.lastTs=0; st.drag=null;
}
function analysisState(){
  var sim=st.sim,key=st.scenario;
  if(key==='projectile') return {t:sim.t,x:sim.x,y:sim.y,vx:sim.vx,vy:sim.vy,ended:sim.ended,reason:sim.reason,peakY:sim.peakY};
  if(key==='conveyor'||key==='inclineconveyor') return {v:sim.v,pos:sim.pos,t:sim.t,ended:sim.ended,reason:sim.reason};
  if(key==='slab') return {rel:sim.rel,vA:sim.vA,vB:sim.vB,t:sim.t,ended:sim.ended,reason:sim.reason,slip:sim.slip};
  if(key==='pulley') return {v:sim.v,x:sim.x,t:sim.t};
  return {v:sim.v,pos:sim.pos,t:sim.t};
}
function getAnalysis(){ return analyze(st.scenario,curParams(),analysisState()); }
var PURPOSE={
  incline:'把「斜面物块」题图转成可验证的受力分析：识别重力 G、支持力 N、摩擦力 f 与可能的拉力 F，比较 tanθ 与 μs 判断静止/下滑，并用连续动画呈现 a = g(sinθ − μk·cosθ)（下滑或匀速运动时）及位移、速度、时间读数。',
  horizontal:'把「水平面拉物块」题图转成可验证的受力分析：识别拉力分解 F cosα / F sinα、支持力 N = mg − F sinα、最大静摩擦与滑动摩擦，区分静止、将滑未滑与加速运动，并观察拉力方向、大小改变后的连续响应。',
  conveyor:'把「水平传送带」题图转成可验证的相对运动分析：比较物块初速度 v₀ 与带速 v带，按相对速度 v_rel = v − v带 判断滑动摩擦方向（f = μmg，a = ±μg），计算共速时间与共速位置，并在共速后按 f = 0、a = 0 连续演示随带匀速直到离带。',
  inclineconveyor:'把「倾斜传送带」题图转成可验证的相对运动分析：沿带面与垂直带面分解重力（N = mg cosθ、沿带面分量 mg sinθ），按相对速度 v_rel = v − v带 判断滑动摩擦方向（f = μmg cosθ），比较 μ 与 tanθ 判断共速后随带匀速还是继续下滑，并用连续动画演示加速度切换、离带与相对滑动位移。',
  slab:'把「板块模型 · 滑块叠放在长木板上」题图转成可验证的两体隔离分析：分别绘制上块 A 与长木板 B 的受力，按相对速度 v_rel = v_A − v_B 判断 A、B 间滑动摩擦方向（f₁ = μ₁m₁g），按 A 对 B 的摩擦与地面最大静摩擦比较判断 B 是否被带动，求 a_A、a_B、共速时间、相对位移与摩擦生热 Q = f₁·Δs相对，并在共速后检验静摩擦是否足够决定一起运动或继续相对滑动。',
  pulley:'把「斜面—定滑轮—悬挂物块」连接体题图转成可验证的隔离体分析：分别绘制 A、B 两物体受力，沿绳方向统一正方向，比较系统驱动力与最大静摩擦，求共同加速度 a = (m₂g − m₁g sinθ − f)/(m₁ + m₂) 与绳张力 T = m₂(g − a)，并用连续动画呈现两物体联动。',
  projectile:'把「斜抛 / 平抛」题图转成可验证的抛体分析：分解初速度 v₀ 为水平与竖直分量，比较飞行时间、射程、最大高度与轨迹；不计阻力时按解析解严格积分，开启线性阻力 k 后观察轨迹偏离抛物线与能量衰减，并区分理论预测与当前瞬时读数。'
};
var FORMULAS={
  incline:[
    {name:'垂直斜面方向',expr:'N = mg·cosθ + F·sinα',note:'F 为沿斜面向上为正时压力变化按分量计入；无 F 时 N = mg cosθ。'},
    {name:'沿斜面方向',expr:'mg·sinθ − f − F = m·a',note:'下滑为正方向；静止时按平衡方程求静摩擦，滑动时 f = μk N。'},
    {name:'下滑加速度',expr:'a = g(sinθ − μk·cosθ)（无 F、tanθ > μs）',note:'质量 m 约去；tanθ ≤ μs 时静止，静摩擦 f = mg sinθ。'}
  ],
  horizontal:[
    {name:'竖直方向',expr:'N = mg − F·sinα',note:'α 为拉力与水平方向夹角；斜向下拉取负号。'},
    {name:'水平方向',expr:'F·cosα − f = m·a',note:'静止时 f 由平衡条件确定，滑动时 f = μk N 且方向与相对运动方向相反。'},
    {name:'滑动摩擦',expr:'f = μk·N = μk(mg − F·sinα)',note:'N 随拉力竖直分量变化，不能固定写成 μk mg。'}
  ],
  conveyor:[
    {name:'相对速度与摩擦方向',expr:'v_rel = v − v带；f = μmg，方向与 v_rel 相反',note:'v_rel < 0（物块比带慢）摩擦力向右；v_rel > 0（物块比带快）摩擦力向左。'},
    {name:'滑动阶段加速度',expr:'a = ±μg（向右为正）；v_rel < 0 取 +，v_rel > 0 取 −',note:'竖直方向 N = mg，与质量无关；直到 v = v带 相对滑动消失。'},
    {name:'共速时间与相对位移',expr:'t共 = |v₀ − v带|/(μg)；Δs相对 = (v₀ − v带)²/(2μg)',note:'共速后 f = 0、a = 0，物块随带匀速；需检查共速位置是否仍在带内。'}
  ],
  inclineconveyor:[
    {name:'垂直带面与沿带面分解',expr:'N = mg·cosθ；重力沿带面分量 mg·sinθ（沿带面向下）',note:'沿带面向上为正方向；带面倾角 θ 决定重力分量与支持力。'},
    {name:'滑动摩擦与相对速度',expr:'v_rel = v − v带；f = μmg·cosθ，方向与 v_rel 相反',note:'v_rel < 0（物块比带慢）f 沿带面向上；v_rel > 0（物块比带快）f 沿带面向下。'},
    {name:'滑动阶段加速度',expr:'v_rel < 0：a = g(μcosθ − sinθ)；v_rel > 0：a = −g(sinθ + μcosθ)',note:'到达共速前均按滑动摩擦计算；a 与质量无关。'},
    {name:'共速后是否随带',expr:'μ ≥ tanθ：随带匀速（或静止），f = mg·sinθ；μ < tanθ：继续下滑，a = g(μcosθ − sinθ) < 0',note:'共速只表示相对速度为零，能否相对静止由最大静摩擦与重力分量比较决定。'},
    {name:'共速时间与相对位移',expr:'t共 = |v₀ − v带|/|a|；Δs相对 = (v₀ − v带)²/(2|a|)',note:'需检查共速位置 x共 是否仍在 0 ≤ x ≤ L 内；摩擦生热 Q = μmg·cosθ·Δs相对。'}
  ],
  slab:[
    {name:'隔离 A（滑块）',expr:'F + f = m₁a_A；滑动时 f = ±μ₁m₁g（方向与 v_rel = v_A − v_B 相反）',note:'B 对 A 的摩擦向右为正；A 相对 B 向右滑时 f 向左，a_A = (F − μ₁m₁g)/m₁。'},
    {name:'隔离 B（长木板）',expr:'A 对 B 摩擦 −f 与地面摩擦 f地：m₂a_B = −f − f地',note:'|f| ≤ μ₂(m₁+m₂)g 时 B 保持静止 a_B = 0；否则地面滑动摩擦 μ₂(m₁+m₂)g，a_B = (μ₁m₁g − μ₂(m₁+m₂)g)/m₂。'},
    {name:'共速时间与相对位移',expr:'t共 = |v₀|/|a_A − a_B|；Δs相对 = v₀²/(2|a_A − a_B|)；A 不掉落条件 Δs相对 ≤ L − x₀',note:'相对位移是 A 相对 B 滑过的距离，用来判断 A 是否从木板另一端滑落。'},
    {name:'共速后是否相对静止',expr:'整体 a = (F − μ₂(m₁+m₂)g)/(m₁+m₂)；A 所需静摩擦 |m₁a − F| ≤ μ₁m₁g ⇒ 相对静止，否则继续相对滑动',note:'整体法须先检验 A、B 间静摩擦不超过最大静摩擦；不满足时回到隔离法重新计算 a_A、a_B。'},
    {name:'摩擦生热',expr:'Q = f₁·Δs相对 = μ₁m₁g·Δs相对',note:'Q 只由 A、B 接触面的滑动摩擦与相对位移决定，与 A、B 对地位移无关。'}
  ],
  pulley:[
    {name:'系统驱动力',expr:'D = m₂g − m₁g·sinθ',note:'以 B 向下、A 沿斜面向上为同一正方向；D 大于最大静摩擦时系统开始运动。'},
    {name:'共同加速度',expr:'a = (D − f)/(m₁ + m₂)',note:'轻绳不可伸长，A、B 加速度大小相等；f = μk·m₁g·cosθ 为滑动摩擦。'},
    {name:'绳张力',expr:'T = m₂(g − a) = m₁(g·sinθ + a) + f',note:'隔离 B 或隔离 A 均可求 T，两个方程联立可校验。'}
  ],
  projectile:[
    {name:'分运动方程',expr:'x = v₀cosθ·t；y = h₀ + v₀sinθ·t − ½gt²',note:'不计阻力时水平匀速、竖直匀变速；开启线性阻力后改为数值积分。'},
    {name:'飞行时间与射程',expr:'T = (v₀sinθ + √((v₀sinθ)² + 2gh₀))/g；R = v₀cosθ·T',note:'平抛取 θ = 0；本模型以落地 y = 0 为事件。'},
    {name:'最大高度与轨迹',expr:'H = h₀ + (v₀sinθ)²/(2g)；y = h₀ + x·tanθ − gx²/(2v₀²cos²θ)',note:'斜抛轨迹为抛物线；空气阻力使轨迹偏离抛物线且射程减小。'}
  ]
};
function registerInfo(){
  if(!window.LabInfo || !window.LabInfo.register) return;
  var sc=st.scenario, meta=SCENARIOS[sc], n=NOTES[sc];
  window.LabInfo.register('phy:problem',{
    title:'题图转模拟 · '+meta.name,book:sc==='projectile'?'物理 · 必修第二册':'物理 · 必修第一册',ch:sc==='projectile'?'抛体运动 · 运动的合成与分解':'相互作用与牛顿运动定律',type:'题型建模演示',rtype:'力学题图转模拟',
    purpose:[PURPOSE[sc],'题图仅作缩略预览，可手动切换冷色参考线稿叠加，不自动识别图中文字与标注；题干由本地正则提取主要参数，其余参数在右侧核对后拖动 F 箭头或输入自然语言口令驱动连续物理模拟。'],
    object:['研究对象：题图中的物块 / 连接体 A、B / 板块模型的上块 A 与长木板 B / 抛体 / 传送带上的物块。','分析对象：共点力受力图 FBD、合力 ΣF、加速度 a、速度 v、位移 s / 轨迹 (x, y) 与时间 t。'],
    equip:['题图（可选，PNG / JPG / WebP，≤ 8 MB）','题图缩略预览 + 可切换冷色参考线稿','受力图 FBD 与同一力比例矢量箭头','连续物理积分引擎与可拖动 F 箭头手柄'],
    materials:['平面模型假设：物块视为质点，接触面均匀，轻绳不可伸长且定滑轮光滑；传送带带面平直、速度恒定（水平或倾斜）；板块模型上块 A 叠放在长木板 B 上、B 位于水平地面，A、B 间动摩擦因数 μ₁，B 与地面间 μ₂，水平拉力 F 只作用于 A。'],
    formulas:FORMULAS[sc],
    essence:n.essence,
    extension:['模型假设与边界：'+n.assumption,'交互：拖动 F 箭头端点实时改拉力，拖动斜面 / 水平 / 传送带 / 板块物块改初始位置；滚轮缩放受力图，双击复位；可输入口令或导入协议 JSON。'],
    points:n.points,traps:n.traps
  });
  var infoTitle=document.getElementById('v2InfoTitle');
  if(infoTitle) infoTitle.textContent='题图转模拟 · '+meta.name;
}
function renderNotes(){
  var n=NOTES[st.scenario];
  registerInfo();
  if($('#probPurpose')) $('#probPurpose').textContent=PURPOSE[st.scenario]||'';
  if($('#probEssence')) $('#probEssence').textContent=n.essence;
  if($('#probPoints')) $('#probPoints').innerHTML=n.points.map(function(x){return '<li>'+esc(x)+'</li>';}).join('');
  if($('#probTraps')) $('#probTraps').innerHTML=n.traps.map(function(x){return '<li>'+esc(x)+'</li>';}).join('');
  if($('#probSteps')) $('#probSteps').innerHTML=n.steps.map(function(x){return '<li>'+esc(x)+'</li>';}).join('');
  if(elAssum) elAssum.textContent='模型假设与边界：'+n.assumption;
  var cap=SCENARIOS[st.scenario];
  if(elCaption) elCaption.innerHTML='<b>图 1 · '+esc(cap.title)+'</b> 石墨视窗为独立科学图版：箭头由同一点出发并按同一力比例绘制；虚线/轨迹表示连续运动历史。'+captionHint(st.scenario);
}
function captionHint(key){
  if(key==='incline') return ' 可拖动拉力 F 箭头端点改变 F，或拖动物块改变初始位置；滚轮缩放受力图；双击复位受力图缩放。';
  if(key==='horizontal') return ' 可拖动拉力 F 箭头端点改变 F 与方向，或拖动物块改变初始位置；滚轮缩放受力图；双击复位受力图缩放。';
  if(key==='conveyor') return ' 可拖动物块沿带面改变初始位置；箭头显示物块速度与前后滑动方向，虚点记录位置历史；滚轮缩放受力图，双击复位。';
  if(key==='inclineconveyor') return ' 可拖动物块沿带面改变初始位置（距底端 x₀）；带内箭头随带速方向流动，物块箭头显示速度方向，虚点记录位置历史；滚轮缩放受力图，双击复位。';
  if(key==='slab') return ' 可拖动上块 A 沿木板改变初始位置 x₀（距木板左端）；橙色滑痕标出相对滑动区间，箭头显示 A、B 速度与摩擦力，虚点记录 A 沿板滑过的位置历史；滚轮缩放受力图，双击复位。';
  if(key==='pulley') return ' 轻绳与滑轮为理想模型；A、B 的隔离体受力图共用同一力比例；可用口令改变质量、倾角、摩擦与释放状态。';
  return ' 调节初速度、抛射角、抛出高度与阻力系数后释放；频闪点与轨迹记录真实积分路径，理论预测按当前参数实时计算。';
}
function renderMetrics(){
  var A=st.lastA||getAnalysis();
  if(elMetrics) elMetrics.innerHTML=A.metrics.map(function(m){
    return '<div class="metric"><span>'+esc(m.label)+'</span><b data-metric="'+esc(m.key)+'">'+esc(m.value)+' <small>'+esc(m.unit)+'</small></b></div>';
  }).join('');
}
function forceRow(f){
  return '<div class="prob-force-row"><i style="background:'+f.color+'"></i><span class="pf-sym">'+esc(f.symbol)+'</span><span class="pf-name">'+esc(f.name)+' <em>'+esc(f.en)+'</em></span><b>'+fmt(f.mag,2)+' N</b><small>'+esc(f.dirText)+'</small></div>';
}
function bodyForceHtml(body,showHead){
  var html=showHead?'<div class="prob-body-head">'+esc(body.name)+' · m = '+fmt(body.mass,2)+' kg</div>':'';
  html+=body.forces.map(forceRow).join('');
  html+=forceRow(body.resultant);
  return html;
}
function renderForces(A){
  if(!elForces) return;
  var html='';
  if(A.bodies.length>1){
    html=A.bodies.map(function(b){ return bodyForceHtml(b,true); }).join('');
  }else{
    html=bodyForceHtml(A.bodies[0],false);
  }
  elForces.innerHTML=html;
}
function renderEquations(A){
  if(!elEq) return;
  elEq.innerHTML=A.equations.map(function(e){return '<div class="prob-eq-line">'+esc(e)+'</div>';}).join('');
}
function updateButtonState(){
  if(elPlay){ elPlay.disabled=st.playing; elPlay.textContent=st.playing?'运行中…':'释放 / 播放'; }
  if(elPause) elPause.disabled=!st.playing;
  if(elSpeedVal) elSpeedVal.textContent=st.speed.toFixed(2)+'×';
  if(elSpeed) elSpeed.value=String(st.speed);
  if(elFbdToggle) elFbdToggle.checked=st.showFbd;
  if(elVecToggle) elVecToggle.checked=st.showVec;
}
function updateHint(){
  if(!elHint) return;
  var base='';
  if(st.scenario==='incline'||st.scenario==='horizontal') base='拖动 F 箭头端点改拉力 · 拖动物块改初始位置 · 滚轮缩放受力图';
  else if(st.scenario==='conveyor') base='拖动物块改初始位置 · 口令调带速 / 初速度 / 摩擦 · 滚轮缩放受力图';
  else if(st.scenario==='inclineconveyor') base='拖动物块沿带面改初始位置 · 口令调带速 / 倾角 / 摩擦 · 滚轮缩放受力图';
  else if(st.scenario==='slab') base='拖动上块 A 沿木板改初始位置 · 口令调拉力 / 摩擦 / 初速度 · 滚轮缩放受力图';
  else if(st.scenario==='pulley') base='口令改变质量/倾角/摩擦 · 滚轮缩放受力图 · 双击复位';
  else base='调节参数后点「释放 / 播放」 · 滚轮缩放受力图 · 双击复位';
  if(Date.now()<st.zoomUntil) base='受力图缩放 ×'+st.fbdScale.toFixed(2)+' · '+base;
  elHint.textContent=base+' · 右键 / 长按画布看说明';
}
function updateDynamic(){
  if(!st.sim) resetSim();
  var A=getAnalysis();
  st.lastA=A;
  renderMetrics();
  renderForces(A);
  renderEquations(A);
  if(elRegime){ elRegime.textContent=A.regime; elRegime.className='pill'+(A.stateType==='dynamic'?' ok':(A.stateType==='impending'||A.stateType==='landed'?' warn':'')); }
  if(elPill) elPill.textContent=SCENARIOS[st.scenario].title;
  updateButtonState();
  updateHint();
}
function renderControls(){
  if(!elControls) return;
  var p=curParams();
  elControls.innerHTML=SCENARIOS[st.scenario].params.map(function(d){
    return '<div class="control prob-control"><label for="prob-'+d.key+'"><span>'+esc(d.label)+'</span><b id="lbl-prob-'+d.key+'">'+esc(fmtParam(d,p[d.key]))+'</b></label><input id="prob-'+d.key+'" data-param="'+d.key+'" type="range" min="'+d.min+'" max="'+d.max+'" step="'+d.step+'" value="'+p[d.key]+'" aria-label="'+esc(d.label)+'"></div>';
  }).join('');
}
function syncControls(){
  var p=curParams();
  SCENARIOS[st.scenario].params.forEach(function(d){
    var inp=$('#prob-'+d.key), lbl=$('#lbl-prob-'+d.key);
    if(inp && document.activeElement!==inp) inp.value=String(p[d.key]);
    if(inp && document.activeElement===inp) inp.value=String(p[d.key]);
    if(lbl) lbl.textContent=fmtParam(d,p[d.key]);
  });
}
function renderCommandChips(){
  if(!elCmdChips) return;
  var chips={
    incline:['释放','暂停','重置','沿斜面向上拉','下滑','拉力增大','拉力减小'],
    horizontal:['释放','暂停','重置','向右拉','向左拉','拉力增大','拉力减小'],
    conveyor:['释放','暂停','重置','带速调到 4','传送带反向','物块初速归零','摩擦系数加 0.05'],
    inclineconveyor:['释放','暂停','重置','带速调到 4','传送带反向','摩擦系数加 0.05','倾角调到 30°'],
    slab:['释放','暂停','重置','拉力增大','拉力减小','摩擦系数加 0.05','初速度调到 4'],
    pulley:['释放','暂停','重置','让B下降','B质量加 0.5 kg','摩擦系数加 0.05','倾角调到 45°'],
    projectile:['释放','暂停','重置','斜向上抛','平抛','速度增大','速度减小']
  };
  elCmdChips.innerHTML=(chips[st.scenario]||[]).map(function(c){
    return '<button type="button" class="prob-chip-btn" data-cmd="'+esc(c)+'">'+esc(c)+'</button>';
  }).join('');
}
function placeholderFor(key){
  if(key==='incline') return '例：质量 2 kg 的物块在倾角 30° 的斜面上，动摩擦因数 0.25，从静止释放，求物块下滑的加速度。';
  if(key==='horizontal') return '例：质量 2 kg 的物块放在粗糙水平面上，动摩擦因数 0.25，用 8 N 的水平拉力向右拉，求加速度。';
  if(key==='conveyor') return '例：水平传送带以 4 m·s⁻¹ 的速度向右匀速运动，两端间距 L = 8 m，将质量 1 kg 的物块轻轻放在左端，物块与传送带间的动摩擦因数 0.3，求物块与传送带共速所需时间及共速位置。';
  if(key==='inclineconveyor') return '例：倾角 θ = 30° 的倾斜传送带以 4 m·s⁻¹ 的速度沿斜面向上匀速运动，带长 L = 8 m，将质量 1 kg 的物块轻轻放在底端，物块与传送带间的动摩擦因数 0.8，求物块与传送带共速所需时间、共速位置及后续运动。';
  if(key==='slab') return '例：质量 1 kg 的滑块以 4 m·s⁻¹ 的初速度滑上静止在水平地面上的长木板左端，长木板质量 2 kg、长 L = 4 m，滑块与木板间动摩擦因数 0.4，木板与地面间动摩擦因数 0.1，求共速时间、相对位移及是否会滑落。';
  if(key==='pulley') return '例：物块 A 质量 2 kg 静置在倾角 30° 的斜面上，通过轻绳绕过定滑轮与质量 2 kg 的物块 B 相连，动摩擦因数 0.25，由静止释放。';
  return '例：小球以 12 m·s⁻¹ 的初速度从地面斜向上抛出，抛射角 35°，不计空气阻力，求射程与最大高度。';
}
function renderScenarioUI(){
  $$('.prob-scen-btn').forEach(function(b){
    var on=b.getAttribute('data-scen')===st.scenario;
    b.classList.toggle('on',on);
    b.setAttribute('aria-selected',on?'true':'false');
  });
  if(elPill) elPill.textContent=SCENARIOS[st.scenario].title;
  if($('#probParamsEn')) $('#probParamsEn').textContent=SCENARIOS[st.scenario].en;
  if(elText) elText.placeholder=placeholderFor(st.scenario);
  renderControls();
  renderCommandChips();
  renderNotes();
  updateDynamic();
  if($('#probFlow')) flow($('#probText')&&$('#probText').value.trim()?'analyze':'params');
}
function setScenario(key,silent){
  if(!SCENARIOS[key] || key===st.scenario){
    if(key===st.scenario){ resetSim(); updateDynamic(); draw(); }
    return;
  }
  st.scenario=key;
  if(!st.params[key]) st.params[key]=clone(SCENARIOS[key].defaults);
  resetSim();
  renderScenarioUI();
  draw();
  if(!silent) setMsg('已切换到「'+SCENARIOS[key].name+'」模型；'+captionHint(key),'');
}
function setParam(key,val,opts){
  opts=opts||{};
  var d=paramDef(st.scenario,key);
  if(!d) return false;
  var v=Number(val);
  if(!isFinite(v)) return false;
  var stp=d.step, dec=Math.round(-Math.log(stp)/Math.LN10);
  if(stp>=1) dec=0;
  v=Number(rnd(Math.round(v/stp)*stp,4));
  v=clamp(v,d.min,d.max);
  if(isBeltKey(st.scenario)||st.scenario==='slab'){
    var cp=st.params[st.scenario];
    if(key==='x0') v=clamp(v,0,cp.L);
    st.params[st.scenario][key]=v;
    if(key==='L' && cp.x0>v) cp.x0=v;
  }else{
    st.params[st.scenario][key]=v;
  }
  if(!(opts.live && key==='F')) resetSim();
  syncControls();
  updateDynamic();
  draw();
  if(!opts.silent) setMsg((opts.live?'已实时更新 ':'已更新 ')+d.label+' = '+fmtParam(d,v)+(opts.live?'':'；点击「释放 / 播放」重新演示。'),'');
  return true;
}
function syncImageUI(){
  if(elImgToggle){ elImgToggle.classList.toggle('on',st.showImage&&!!st.image); elImgToggle.setAttribute('aria-pressed',st.showImage&&!!st.image?'true':'false'); elImgToggle.disabled=!st.image; elImgToggle.textContent=st.showImage&&st.image?'隐藏参考线稿':'显示参考线稿'; }
  if(elImgOpacity){ elImgOpacity.disabled=!st.image; elImgOpacity.value=String(Math.round(st.imageOpacity*100)); }
  if(elImgOpacityVal) elImgOpacityVal.textContent=Math.round(st.imageOpacity*100)+'%';
  if(elImgPreview){ if(st.image){ elImgPreview.hidden=false; if(elImgPreviewImg) elImgPreviewImg.src=st.image.dataUrl||''; } else { elImgPreview.hidden=true; if(elImgPreviewImg) elImgPreviewImg.removeAttribute('src'); } }
  if(elImgName&&st.image) elImgName.textContent=st.image.name+' · '+st.image.w+'×'+st.image.h+' · 可切换参考线稿';
}
function loadImageFile(file){
  if(!file) return;
  if(String(file.type||'').indexOf('image/')!==0){ setMsg('请拖入 PNG / JPEG / WebP 题图，或粘贴截图。','warn'); return; }
  if(file.size>8*1024*1024){ setMsg('题图超过 8 MB：请压缩或截取题目区域后再导入（底图仅保存在当前浏览器内存，不上传）。','warn'); return; }
  var fr=new FileReader();
  fr.onload=function(){
    var img=new Image();
    img.onload=function(){
      setProblemImage(img,String(fr.result),file.name||'剪贴板题图');
      if(elImgOpacity){ var pct=parseFloat(elImgOpacity.value); st.imageOpacity=isFinite(pct)?clamp(pct/100,0.1,0.6):0.3; }
      syncImageUI();
      flow('import');
      setMsg('已载入题图「'+st.image.name+'」：右侧为原图预览，演示画布保持干净；需要对照时点「显示参考线稿」，即可把浅色底透明后的冷色线稿淡淡叠在画布上（不参与自动配准）；请粘贴题干自动解析，或在对话中把题图交给助手生成 '+SPEC+' 协议后导入。','ok');
      draw();
    };
    img.onerror=function(){ setMsg('题图读取失败：请换一张 PNG / JPEG / WebP 图片。','bad'); };
    img.src=String(fr.result);
  };
  fr.onerror=function(){ setMsg('题图读取失败，请重试。','bad'); };
  fr.readAsDataURL(file);
}
function saveHistory(auto){
  var p=clone(curParams());
  var item={title:(st.title||((elText&&elText.value.trim())?elText.value.trim().replace(/\s+/g,' ').slice(0,30):SCENARIOS[st.scenario].title)),scenario:st.scenario,params:p,text:(elText?elText.value.trim():''),parser:st.parser||'manual',time:new Date().toISOString()};
  var list=storeGet().filter(function(x){ return x&&typeof x==='object'; });
  var sig=function(x){ return x.scenario+'|'+JSON.stringify(x.params||{})+'|'+String(x.title||''); };
  var mySig=sig(item);
  list=list.filter(function(x){ return sig(x)!==mySig; });
  list.unshift(item);
  list=list.slice(0,8);
  storeSet(list);
  renderRecent();
  if(!auto) setMsg('已保存题目记录到本机最近列表（最多 8 条）；可在题图工位下方再次载入。','ok');
}
function renderRecent(){
  if(!elRecent) return;
  var list=storeGet().filter(function(x){ return x&&typeof x==='object'&&SCENARIOS[x.scenario]; }).slice(0,4);
  if(!list.length){ elRecent.hidden=true; elRecent.innerHTML=''; return; }
  elRecent.hidden=false;
  elRecent.innerHTML='<div class="prob-recent-head"><b>最近题目</b><span>本机保存 · 点击恢复参数</span></div>'+list.map(function(it,i){
    return '<button type="button" class="prob-recent-item" data-recent="'+i+'"><span>'+esc(SCENARIOS[it.scenario].name)+'</span><b>'+esc(it.title||SCENARIOS[it.scenario].title)+'</b><small>'+esc(String(it.time||'').replace('T',' ').slice(0,16))+'</small></button>';
  }).join('');
  elRecent.querySelectorAll('[data-recent]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var idx=parseInt(btn.getAttribute('data-recent'),10);
      var item=list[idx];
      if(!item) return;
      var proto={spec:SPEC,title:item.title||SCENARIOS[item.scenario].title,scenario:item.scenario,params:item.params||{},source:{text:item.text||'',parser:item.parser||'history'}};
      applyProtocol(proto,{fromHistory:true});
      setMsg('已从最近记录恢复：'+proto.title+'。','ok');
    });
  });
}
function exportProtocol(){
  var p=clone(curParams());
  var src={text:(elText?elText.value.trim():''),parser:st.parser||'manual'};
  if(st.image) src.image={name:st.image.name,width:st.image.w,height:st.image.h};
  return {spec:SPEC,title:st.title||((src.text?src.text.replace(/\s+/g,' ').slice(0,30):SCENARIOS[st.scenario].title)),scenario:st.scenario,params:p,source:src};
}
function openProtocol(show){
  if(!elProtoBox) return;
  if(show===undefined) show=elProtoBox.hidden;
  elProtoBox.hidden=!show;
  if(elProtoToggle) elProtoToggle.setAttribute('aria-expanded',show?'true':'false');
  if(show && elProtoText) elProtoText.value=JSON.stringify(exportProtocol(),null,2);
}
function applyProtocol(proto,opts){
  opts=opts||{};
  var v=validateProtocol(proto);
  if(!v.ok){ setMsg(v.error,'bad'); return {ok:false,error:v.error}; }
  var pr=v.protocol;
  st.scenario=pr.scenario;
  st.params[pr.scenario]=clone(pr.params);
  st.title=pr.title||SCENARIOS[pr.scenario].title;
  st.parser=pr.source.parser||'ai-protocol';
  if(elText) elText.value=pr.source.text||'';
  resetSim();
  renderScenarioUI();
  renderNotes();
  updateDynamic();
  draw();
  if(!opts.silent){
    var imgNote=pr.source.image&&pr.source.image.name?('；协议题图：'+pr.source.image.name+'（本地未自动载入图片，可拖入作底图）'):'';
    setMsg('已载入协议：'+SCENARIOS[pr.scenario].name+' · '+st.title+'；可在右侧核对参数后释放，并用口令继续驱动。'+imgNote,'ok');
  }
  if(pr.commands&&pr.commands.length&&!opts.skipCommands) runCommandText(pr.commands.join('，'),{silent:true});
  if(opts.save!==false) saveHistory(true);
  flow('analyze');
  return {ok:true,protocol:pr};
}
function importProtocol(input){
  var obj=input;
  if(typeof input==='string'){
    try{ obj=JSON.parse(input); }
    catch(e){ var em='JSON 解析失败：'+String(e.message||e); setMsg(em,'bad'); return {ok:false,error:em}; }
  }
  var res=applyProtocol(obj);
  if(res.ok && elProtoText) elProtoText.value=JSON.stringify(res.protocol,null,2);
  return res;
}
function parseTextInput(){
  var text=elText?elText.value:'';
  var res=parseLocalText(text);
  if(!res.ok){ setMsg(res.error,'bad'); flow('import'); return res; }
  applyProtocol(res.protocol,{silent:true,save:false});
  st.title=res.protocol.title;
  saveHistory(true);
  var extra=res.notes.concat(res.warnings);
  setMsg(res.summary+(extra.length?' 注意：'+extra.join(' '):''),res.warnings.length?'warn':'ok');
  flow('analyze');
  return res;
}
function aiPrompt(){
  return '你是高中物理力学题图解析器。请阅读我随后提供的题图与题干，只输出一个 JSON（不要 Markdown 代码围栏），格式严格为 '+SPEC+'：\n'+
  '{"spec":"'+SPEC+'","title":"简短标题","scenario":"incline | horizontal | conveyor | inclineconveyor | slab | pulley | projectile","params":{...},"source":{"text":"原题干","parser":"ai-vision"},"commands":[]}\n'+
  '参数字段（数值均为 SI 单位）：\n'+
  '- 公共：g 默认 9.8，单位 m·s⁻²。\n'+
  '- incline：m（kg）、angle（斜面倾角 °）、muS、muK、F（沿斜面方向，向上为正，N）、v0（沿斜面向下为正，m·s⁻¹）、L（斜面长度 m，默认 6）。\n'+
  '- horizontal：m、angleF（拉力与水平方向夹角 °，0–75）、muS、muK、F（向右为正，N；向左为负）、v0（向右为正，m·s⁻¹）、L（默认 8）。\n'+
  '- conveyor：m（kg）、vb（传送带速度，向右为正，m·s⁻¹）、v0（物块初速度，向右为正，m·s⁻¹）、mu（动摩擦因数）、x0（初始位置距左端，m，0 ≤ x0 ≤ L）、L（传送带长度 m，默认 8）、g。\n'+
  '- inclineconveyor：m（kg）、angle（传送带倾角 θ，°）、vb（传送带速度，沿带面向上为正，m·s⁻¹）、v0（物块初速度，沿带面向上为正，m·s⁻¹）、mu（动摩擦因数）、x0（初始位置距底端，m，0 ≤ x0 ≤ L）、L（传送带长度 m，默认 8）、g。\n'+
  '- slab：m1（滑块 A 质量，kg）、m2（长木板 B 质量，kg）、mu1（A、B 间动摩擦因数）、mu2（B 与地面间动摩擦因数）、F（水平拉力，只作用于 A，向右为正，N）、v0（A 的初速度，向右为正，m·s⁻¹；长木板初速为 0）、x0（A 初始位置距木板左端，m，0 ≤ x0 ≤ L）、L（长木板长度 m，默认 4）、g。\n'+
  '- pulley：m1（斜面上物块 A，kg）、m2（悬挂物块 B，kg）、angle（斜面倾角 °）、muS、muK、v0（B 向下为正，m·s⁻¹）、L（默认 6）。\n'+
  '- projectile：m（kg）、v0（初速度大小，m·s⁻¹）、angle（抛射角 °，0 表示平抛）、h0（抛出高度 m）、drag（线性阻力系数 k，N·s·m⁻¹，默认 0）、g。\n'+
  '规则：只输出 JSON；不编造图中没有的数值，缺失字段按高中常见默认给出并在 notes 数组说明；若题图是弹簧、圆周、多斜面等本工具未完整建模的模型，选择最接近的 scenario 近似，并在 title 标明“近似”，在 source.text 末尾补“模型近似说明：…”；若含离带后的抛体阶段只用 conveyor 演示带面过程；commands 可填 0–4 条动作口令，如“释放”“带速调到 4”“把拉力调到 12 N”。';
}
function legacyCopy(text){
  try{
    var ta=document.createElement('textarea');
    ta.value=text; ta.setAttribute('readonly','');
    ta.style.position='fixed'; ta.style.left='-9999px'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    var ok=document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }catch(e){ return false; }
}
function copyText(text){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    return navigator.clipboard.writeText(text).then(function(){return true;}).catch(function(){return legacyCopy(text);});
  }
  return Promise.resolve(legacyCopy(text));
}
function downloadText(name,text,mime){
  var blob=new Blob([text],{type:mime||'application/json;charset=utf-8'});
  var a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(a.href);},1000);
}
function csvCell(v){
  v=String(v==null?'':v);
  return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
}
function exportCsv(){
  var A=st.lastA||getAnalysis();
  var rows=[['题图转模拟力学分析记录'],['标题',st.title||SCENARIOS[st.scenario].title],['模型',SCENARIOS[st.scenario].name+' / '+SCENARIOS[st.scenario].en],['状态',A.regime],['摘要',A.summary]];
  SCENARIOS[st.scenario].params.forEach(function(d){ rows.push(['参数 '+d.label,fmtParam(d,curParams()[d.key])]); });
  A.bodies.forEach(function(b){
    b.forces.concat([b.resultant]).forEach(function(f){ rows.push(['受力 '+(A.bodies.length>1?b.name+' ':'')+f.symbol+' '+f.name,fmt(f.mag,3)+' N；'+f.dirText]); });
  });
  A.metrics.forEach(function(m){ rows.push(['读数 '+m.label,m.value+' '+m.unit]); });
  A.equations.forEach(function(e,i){ rows.push(['方程 '+(i+1),e]); });
  rows.push(['生成时间',new Date().toISOString()]);
  var lines=rows.map(function(r){ return r.map(csvCell).join(','); });
  if(T.downloadCsv) T.downloadCsv('题图转模拟-受力分析.csv',lines);
  else downloadText('题图转模拟-受力分析.csv','\uFEFF'+lines.join('\r\n'),'text/csv;charset=utf-8');
  setMsg('已导出当前场景的受力分析与读数 CSV。','ok');
}
function saveNotebook(){
  var A=st.lastA||getAnalysis();
  var p=curParams();
  var keyVals=SCENARIOS[st.scenario].params.slice(0,5).map(function(d){return d.key==='angleF'?'α':(d.key==='muS'?'μs':(d.key==='muK'?'μk':d.key))+'='+fmt(p[d.key],d.dec);}).join('，');
  var summary='「'+(st.title||SCENARIOS[st.scenario].title)+'」'+(SCENARIOS[st.scenario].name)+'模型；'+A.regime+'；'+A.summary+'；参数：'+keyVals+'；来源：'+(st.parser||'manual');
  if(window.LabNotebook&&window.LabNotebook.add){
    window.LabNotebook.add({lab:'物理',experiment:'题图转模拟',summary:summary});
    flow('saved'); saveHistory(true);
    setMsg('已保存到实验记录本（物理 · 题图转模拟）。','ok');
    return true;
  }
  setMsg('实验记录本未就绪：无法保存，请刷新页面后重试。','warn');
  return false;
}
function stepProjectile(p,sim,dt){
  var g=p.g,m=p.m,k=p.drag;
  if(k<=1e-9){
    var x0=sim.x,y0=sim.y,vy0=sim.vy;
    var x1=x0+sim.vx*dt, y1=y0+vy0*dt-0.5*g*dt*dt, vy1=vy0-g*dt;
    if(y1<=0){
      var disc=vy0*vy0+2*g*y0, th=disc>0?(vy0+Math.sqrt(disc))/g:0;
      th=clamp(th,0,dt);
      sim.x=x0+sim.vx*th; sim.y=0; sim.vy=vy0-g*th; sim.t+=th;
      if(sim.peakY<0) sim.peakY=0;
      sim.ended=true; sim.reason='落地'; sim.trail.push({x:sim.x,y:0}); return;
    }
    sim.x=x1; sim.y=y1; sim.vy=vy1; sim.t+=dt;
  }else{
    var ax=-(k/m)*sim.vx, ay=-g-(k/m)*sim.vy;
    var nx=sim.x+sim.vx*dt, ny=sim.y+sim.vy*dt, nvx=sim.vx+ax*dt, nvy=sim.vy+ay*dt;
    if(ny<=0){
      var frac=sim.y>0?sim.y/(sim.y-ny):0;
      sim.x=sim.x+(nx-sim.x)*frac; sim.y=0; sim.vx=sim.vx+(nvx-sim.vx)*frac; sim.vy=sim.vy+(nvy-sim.vy)*frac; sim.t+=dt*frac;
      sim.ended=true; sim.reason='落地'; sim.trail.push({x:sim.x,y:0}); return;
    }
    sim.x=nx; sim.y=ny; sim.vx=nvx; sim.vy=nvy; sim.t+=dt;
  }
  if(sim.y>sim.peakY){ sim.peakY=sim.y; sim.peakX=sim.x; }
  if(sim.t-sim.lastTrail>=0.05){ sim.trail.push({x:sim.x,y:sim.y}); sim.lastTrail=sim.t; if(sim.trail.length>320) sim.trail.shift(); }
}
function stepConveyor(p,sim,dt){
  var vb=p.vb, mu=p.mu, g=p.g, rel=sim.v-vb;
  if(mu>1e-9 && Math.abs(rel)>1e-6){
    var sg=rel>0?-1:1, a=sg*mu*g, nv=sim.v+a*dt;
    var crossed=(rel>0 && nv<=vb) || (rel<0 && nv>=vb);
    if(crossed){
      var dts=Math.min(dt,Math.abs(rel)/(mu*g));
      sim.pos+=0.5*(sim.v+vb)*dts;
      sim.v=vb; sim.t+=dts;
      var rest=dt-dts;
      if(rest>1e-9){ sim.pos+=vb*rest; sim.t+=rest; }
    }else{
      sim.pos+=0.5*(sim.v+nv)*dt; sim.v=nv; sim.t+=dt;
    }
  }else{
    if(mu>1e-9) sim.v=vb;
    sim.pos+=sim.v*dt; sim.t+=dt;
  }
  if(sim.pos>p.L || (sim.pos>=p.L && sim.v>1e-6)){
    sim.pos=p.L; sim.ended=true; sim.reason=sim.v>1e-6?'物块从右端离开传送带':'物块到达右端'; return;
  }
  if(sim.pos<0 || (sim.pos<=0 && sim.v<-1e-6)){
    sim.pos=0; sim.ended=true; sim.reason='物块从左端离开传送带'; return;
  }
  if(sim.t-sim.lastTrail>=0.08){ sim.trail.push(sim.pos); sim.lastTrail=sim.t; if(sim.trail.length>260) sim.trail.shift(); }
}
function stepInclineConveyor(p,sim,dt){
  var th=p.angle*Math.PI/180, sn=Math.sin(th), cs=Math.cos(th), g=p.g, vb=p.vb, mu=p.mu;
  var aUp=-g*(sn+mu*cs), aDown=g*(mu*cs-sn), stick=mu>=sn/Math.max(cs,1e-9)-1e-12;
  var rem=dt, guard=0;
  while(rem>1e-9 && guard++<10 && !sim.ended){
    var rel=sim.v-vb;
    if(Math.abs(rel)<=1e-6){
      if(stick){
        sim.pos+=vb*rem; sim.v=vb; sim.t+=rem; rem=0; break;
      }
      var nvd=sim.v+aDown*rem;
      sim.pos+=0.5*(sim.v+nvd)*rem; sim.slip+=Math.abs(rel)*rem; sim.v=nvd; sim.t+=rem; rem=0; break;
    }
    if(rel<0){
      var a=aDown;
      if(a>1e-12 && sim.v+a*rem>=vb){
        var dtc=rel/-a;
        sim.pos+=0.5*(sim.v+vb)*dtc; sim.slip+=0.5*(-rel)*dtc; sim.v=vb; sim.t+=dtc; rem-=dtc;
        continue;
      }
      var nv=sim.v+a*rem;
      sim.pos+=0.5*(sim.v+nv)*rem; sim.slip+=(-rel)*rem; sim.v=nv; sim.t+=rem; rem=0;
    }else{
      var a2=aUp;
      if(a2<-1e-12 && sim.v+a2*rem<=vb){
        var dtc2=rel/(-a2);
        sim.pos+=0.5*(sim.v+vb)*dtc2; sim.slip+=0.5*rel*dtc2; sim.v=vb; sim.t+=dtc2; rem-=dtc2;
        continue;
      }
      var nv2=sim.v+a2*rem;
      sim.pos+=0.5*(sim.v+nv2)*rem; sim.slip+=rel*rem; sim.v=nv2; sim.t+=rem; rem=0;
    }
  }
  if(sim.pos>p.L || (sim.pos>=p.L && sim.v>1e-6)){
    sim.pos=p.L; sim.ended=true; sim.reason=sim.v>1e-6?'物块从顶端离开传送带':'物块到达顶端'; return;
  }
  if(sim.pos<0 || (sim.pos<=0 && sim.v<-1e-6)){
    sim.pos=0; sim.ended=true; sim.reason='物块从底端离开传送带'; return;
  }
  if(sim.t-sim.lastTrail>=0.08){ sim.trail.push(sim.pos); sim.lastTrail=sim.t; if(sim.trail.length>260) sim.trail.shift(); }
}
function stepSlab(p,sim,dt){
  var rem=dt, guard=0;
  while(rem>1e-9 && guard++<24 && !sim.ended){
    var f=slabForces(p,sim.vA,sim.vB);
    if(f.mode==='stick'||f.mode==='stick-static'){
      var v=sim.vA, a=f.aA;
      if(Math.abs(v)<1e-6 && Math.abs(a)<1e-6){
        sim.vA=0; sim.vB=0; sim.v=0; sim.t+=rem; rem=0;
        sim.ended=true; sim.reason='A、B 一起减速到静止'; break;
      }
      var nv=v+a*rem;
      if(v!==0 && nv*v<0){
        var dt1=-v/a; if(dt1>rem) dt1=rem;
        var dx1=v*dt1+0.5*a*dt1*dt1;
        sim.xB+=dx1; sim.xA=sim.xB+sim.rel; sim.vA=v+a*dt1; sim.vB=sim.vA; sim.v=sim.vA; sim.t+=dt1; rem-=dt1;
        if(Math.abs(sim.vA)<1e-6){ sim.vA=0; sim.vB=0; sim.v=0; }
        continue;
      }
      var dx=v*rem+0.5*a*rem*rem;
      sim.xB+=dx; sim.xA=sim.xB+sim.rel; var vn=v+a*rem; sim.vA=vn; sim.vB=vn; sim.v=vn; sim.t+=rem; rem=0;
      if(sim.xB>6||sim.xB<-6){ sim.ended=true; sim.reason='木板滑出演示区（运动结束）'; }
      break;
    }
    var vr=sim.vA-sim.vB, aA=f.aA, aB=f.aB, drel=aA-aB;
    var step=rem, hitRel=false, hitB=false;
    if(Math.abs(drel)>1e-9){
      var tc=-vr/drel;
      if(tc>1e-9 && tc<step-1e-9){ step=tc; hitRel=true; }
    }
    if(Math.abs(sim.vB)>1e-9 && Math.abs(aB)>1e-9){
      var tb=-sim.vB/aB;
      if(tb>1e-9 && tb<step-1e-9){ step=tb; hitB=true; }
    }
    var dA=sim.vA*step+0.5*aA*step*step, dB=sim.vB*step+0.5*aB*step*step;
    sim.slip+=Math.abs(dA-dB);
    sim.rel+=dA-dB; sim.xB+=dB;
    sim.vA+=aA*step; sim.vB+=aB*step; sim.t+=step; rem-=step;
    if(hitRel){ var vc=0.5*(sim.vA+sim.vB); sim.vA=vc; sim.vB=vc; }
    if(hitB){ sim.vB=0; }
    sim.v=sim.vA; sim.xA=sim.xB+sim.rel;
    if(sim.rel<0){ sim.rel=0; sim.xA=sim.xB; sim.v=sim.vA; sim.ended=true; sim.reason='A 从木板左端滑落'; break; }
    if(sim.rel>p.L){ sim.rel=p.L; sim.xA=sim.xB+p.L; sim.v=sim.vA; sim.ended=true; sim.reason='A 从木板右端滑落'; break; }
    if(sim.xB>6||sim.xB<-6){ sim.v=sim.vA; sim.ended=true; sim.reason='木板滑出演示区（运动结束）'; break; }
  }
  if(!sim.ended && sim.t-sim.lastTrail>=0.06){ sim.trail.push({rel:sim.rel,xB:sim.xB}); sim.lastTrail=sim.t; if(sim.trail.length>260) sim.trail.shift(); }
}
function stepSim(dt){
  if(!(dt>0)) return;
  var key=st.scenario,p=curParams(),sim=st.sim;
  if(key==='projectile') return stepProjectile(p,sim,dt);
  if(key==='conveyor') return stepConveyor(p,sim,dt);
  if(key==='inclineconveyor') return stepInclineConveyor(p,sim,dt);
  if(key==='slab') return stepSlab(p,sim,dt);
  if(key==='pulley'){
    var A=analyze('pulley',p,{v:sim.v,x:sim.x,t:sim.t});
    var a=A.accel, ov=sim.v, v2=ov+a*dt;
    if(ov!==0 && v2*ov<0) v2=0;
    var nx2=sim.x+0.5*(ov+v2)*dt;
    sim.v=v2; sim.t+=dt;
    if(nx2>=sim.xMax){ sim.x=sim.xMax; sim.ended=true; sim.reason='B 到达下边界（A 接近斜面顶端）'; return; }
    if(nx2<=sim.xMin){ sim.x=sim.xMin; sim.ended=true; sim.reason='B 到达上边界（A 接近斜面底端）'; return; }
    sim.x=nx2; sim.s1=sim.s1_0+sim.x; sim.h=sim.h0+sim.x;
    if(sim.t-sim.lastTrail>=0.08){ sim.trail.push(sim.x); sim.lastTrail=sim.t; if(sim.trail.length>260) sim.trail.shift(); }
    return;
  }
  var Ae=analyze(key,p,{v:sim.v,pos:sim.pos,t:sim.t});
  var ae=Ae.accel, oldV=sim.v, nv=oldV+ae*dt;
  if(oldV!==0 && nv*oldV<0) nv=0;
  var np=sim.pos+0.5*(oldV+nv)*dt;
  sim.v=nv; sim.t+=dt;
  if(np>=p.L){ sim.pos=p.L; sim.ended=true; sim.reason=key==='incline'?'到达斜面底端':(nv>=0?'到达轨道右端':'到达轨道左端'); return; }
  if(np<=0){ sim.pos=0; sim.ended=true; sim.reason=key==='incline'?'到达斜面顶端':'到达轨道左端'; return; }
  sim.pos=np;
  if(sim.t-sim.lastTrail>=0.08){ sim.trail.push(sim.pos); sim.lastTrail=sim.t; if(sim.trail.length>260) sim.trail.shift(); }
}
function handleEnded(){
  st.playing=false;
  var A=getAnalysis();
  flow('observe');
  if(st.scenario==='projectile'){
    setMsg('小球落地：射程 R = '+fmt(st.sim.x,2)+' m，飞行时间 T = '+fmt(st.sim.t,2)+' s；理论预测 H ≈ '+fmt(A.values.H,2)+' m。可重置后改变参数对比。','ok');
  }else{
    setMsg(st.sim.reason+'，运动结束：'+A.summary+'。可重置，或拖动施力箭头改变条件。','ok');
  }
  saveHistory(true);
  updateDynamic();
  draw();
}
function animate(ts){
  if(!st.visible){ st.raf=0; return; }
  if(!st.lastTs) st.lastTs=ts;
  var dtReal=Math.min(0.05,(ts-st.lastTs)/1000);
  st.lastTs=ts;
  if(st.playing && st.sim && !st.sim.ended && dtReal>0){
    var simDt=dtReal*st.speed;
    var n=Math.max(1,Math.min(40,Math.ceil(simDt/0.004)));
    var h=simDt/n;
    for(var i=0;i<n && st.playing && !st.sim.ended;i++) stepSim(h);
    if(st.sim.ended) handleEnded();
    if(ts-st.lastUi>100){ updateDynamic(); st.lastUi=ts; }
  }
  draw();
  if(st.visible&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)) st.raf=requestAnimationFrame(animate);
}
function startLoop(){
  if(!cv) return;
  st.visible=true;
  st.lastTs=0;
  if(!st.raf&&!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)) st.raf=requestAnimationFrame(animate);
}
function stopLoop(){
  st.playing=false;
  st.visible=false;
  if(st.raf){ cancelAnimationFrame(st.raf); st.raf=0; }
}
function playSim(){
  var key=st.scenario,p=curParams();
  if(key==='projectile'){
    if(p.v0<=1e-9 && p.h0<=1e-9){ setMsg('初速度为 0 且抛出高度为 0：小球停在起点，请先调节初速度或抛出高度。','warn'); return false; }
    if(st.sim.ended) resetSim();
    st.playing=true; st.lastTs=0; flow('run');
    var A0=getAnalysis();
    setMsg('释放：'+A0.regime+(st.sim.t>1e-6?'（继续）':''),'ok');
    updateDynamic(); draw(); return true;
  }
  if(st.sim.ended) resetSim();
  var A=getAnalysis();
  if(Math.abs(st.sim.v)<1e-6 && Math.abs(A.accel)<1e-6){
    st.playing=false;
    setMsg('物体保持静止：'+A.regime+'。可增大拉力或倾角、减小摩擦，或给一个初速度后再释放。','warn');
    updateDynamic(); draw(); return false;
  }
  st.playing=true; st.lastTs=0; flow('run');
  setMsg((st.sim.t>1e-6?'继续运动：':'释放：')+A.regime+'；观察实时读数与受力的变化。','ok');
  updateDynamic(); draw(); return true;
}
function pauseSim(){
  if(!st.playing && st.sim&&st.sim.t<=1e-9) { setMsg('当前尚未开始运动：点击「释放 / 播放」开始。',''); return false; }
  st.playing=false;
  setMsg('已暂停：可拖动施力箭头、调整口令或继续播放。','');
  updateDynamic(); draw(); return true;
}
function resetUISim(){
  resetSim();
  flow((elText&&elText.value.trim())?'analyze':'params');
  setMsg('已重置到初始状态；参数与题文保留，可重新释放。','');
  updateDynamic(); draw();
}
function parseCommandSegment(raw){
  var s=String(raw||'').trim();
  if(!s) return {ok:false,skip:true,msg:''};
  var p=curParams(), key=st.scenario;
  if(/^(重置|复位|回到初始|重来)$/.test(s) || /^重置/.test(s)){ resetUISim(); return {ok:true,msg:'已重置到初始状态'}; }
  if(/^(暂停|停止|停下)$/.test(s) || /^暂停/.test(s)){ pauseSim(); return {ok:true,msg:'已暂停'}; }
  if(/^(释放|开始|播放|启动|松手|开始运动|运动|动起来)$/.test(s)){ var okp=playSim(); return {ok:okp,msg:okp?'已释放并开始运动':'未能开始：'+((elMsg&&elMsg.textContent)||'')}; }
  var scM=s.match(/^(?:切换?到?|换成|看)\s*(板块模型|板块|木板|倾斜传送带|斜传送带|斜面|水平面|传送带|皮带|滑轮|连接体|抛体|斜抛|平抛)$/);
  if(scM){
    var map={'板块模型':'slab','板块':'slab','木板':'slab','倾斜传送带':'inclineconveyor','斜传送带':'inclineconveyor','斜面':'incline','水平面':'horizontal','传送带':'conveyor','皮带':'conveyor','滑轮':'pulley','连接体':'pulley','抛体':'projectile','斜抛':'projectile','平抛':'projectile'};
    setScenario(map[scM[1]],true);
    if(scM[1]==='平抛'&&st.scenario==='projectile'){ setParam('angle',0,{silent:true}); }
    return {ok:true,msg:'已切换到 '+SCENARIOS[st.scenario].name+' 模型'};
  }
  if(/^(斜向上抛|斜抛|抛出去|抛出|发射)$/.test(s) || /斜向上抛|斜抛|发射小球|抛出小球/.test(s)){
    if(st.scenario!=='projectile') setScenario('projectile',true);
    var pp=curParams();
    if(pp.v0<1) setParam('v0',12,{silent:true});
    if(curParams().angle<=0) setParam('angle',35,{silent:true});
    resetSim(); var ok1=playSim();
    return {ok:ok1,msg:ok1?'已按斜抛释放（θ='+fmt(curParams().angle,0)+'°，v₀='+fmt(curParams().v0,1)+' m·s⁻¹）':'未释放'};
  }
  if(/^(平抛|水平抛出|水平抛)$/.test(s) || /^平抛/.test(s)){
    if(st.scenario!=='projectile') setScenario('projectile',true);
    if(curParams().v0<1) setParam('v0',12,{silent:true});
    setParam('angle',0,{silent:true});
    resetSim(); var ok2=playSim();
    return {ok:ok2,msg:ok2?'已按平抛释放（θ=0°，v₀='+fmt(curParams().v0,1)+' m·s⁻¹）':'未释放'};
  }
  if(/(受力分析|分析受力|帮我分析)/.test(s)){
    st.playing=false; flow('analyze'); var A=getAnalysis(); updateDynamic(); draw();
    return {ok:true,msg:'受力分析：'+A.summary};
  }
  if(/^向右(拉|推|运动|滑)?$|^往右|^水平向右/.test(s)){
    if(st.scenario!=='horizontal') return {ok:false,msg:'「向右拉」适用于水平面模型，请先切换到「水平面」'};
    if(curParams().F<=0) setParam('F',Math.abs(curParams().F)||8,{silent:true});
    var r1=playSim(); return {ok:r1,msg:'向右施力 F = '+fmt(curParams().F,1)+' N，'+(r1?'开始运动':'保持静止')};
  }
  if(/^向左(拉|推|运动|滑)?$|^往左|^水平向左/.test(s)){
    if(st.scenario!=='horizontal') return {ok:false,msg:'「向左拉」适用于水平面模型，请先切换到「水平面」'};
    if(curParams().F>=0) setParam('F',-(Math.abs(curParams().F)||8),{silent:true});
    var r2=playSim(); return {ok:r2,msg:'向左施力 F = '+fmt(curParams().F,1)+' N，'+(r2?'开始运动':'保持静止')};
  }
  if(/沿斜面向上拉|向上拉|上拉|往上拉|向上推/.test(s)){
    if(st.scenario==='incline'){
      if(curParams().F<=0) setParam('F',Math.abs(curParams().F)||10,{silent:true});
      resetSim(); var r3=playSim();
      return {ok:r3,msg:'沿斜面向上施力 F = '+fmt(curParams().F,1)+' N，'+(r3?'开始运动':'保持静止')};
    }
    if(st.scenario==='pulley'){ resetSim(); var rp=playSim(); return {ok:rp,msg:'已释放连接体：'+(rp?'开始运动':'保持静止')}; }
    return {ok:false,msg:'「沿斜面向上拉」适用于斜面或滑轮模型'};
  }
  if(/沿斜面向下推|向下推|向下拉/.test(s)){
    if(st.scenario!=='incline') return {ok:false,msg:'「沿斜面向下推」适用于斜面模型'};
    setParam('F',-(Math.abs(curParams().F)||10),{silent:true});
    resetSim(); var r4=playSim();
    return {ok:r4,msg:'沿斜面向下施力 F = '+fmt(curParams().F,1)+' N，'+(r4?'开始运动':'保持静止')};
  }
  if(/下滑|沿斜面向下|自由下滑/.test(s) && st.scenario==='incline'){
    setParam('F',0,{silent:true}); setParam('v0',0,{silent:true});
    resetSim(); var r5=playSim();
    return {ok:r5,msg:'已从静止沿斜面释放（F=0）：'+(r5?'向下滑动':'保持静止')};
  }
  if(/^(?:物块)?初速度?(?:归零|清零|调到\s*0|设为\s*0|变成\s*0)$/.test(s)){
    if(!paramDef(key,'v0')) return {ok:false,msg:'当前模型没有初速度参数'};
    setParam('v0',0,{silent:true});
    return {ok:true,msg:'初速度已归零 v₀ = 0 m·s⁻¹；点击「释放 / 播放」重新演示'};
  }
  if(/^(?:传送带|皮带|带子)(?:反向|反转|换向|倒转)$/.test(s)){
    if(!isBeltKey(key)) return {ok:false,msg:'传送带反向口令只适用于传送带模型'};
    var curVb=curParams().vb;
    setParam('vb',curVb===0?-4:-curVb,{silent:true});
    return {ok:true,msg:'传送带速度反向为 v带 = '+fmtSigned(curParams().vb,1)+' m·s⁻¹；点击「释放 / 播放」重新演示'};
  }
  if((m=s.match(/^(?:传送带|皮带)(?:向|往)(右|左|上|下)$/))){
    if(!isBeltKey(key)) return {ok:false,msg:'该口令只适用于传送带模型'};
    if(key==='conveyor' && (m[1]==='上'||m[1]==='下')) return {ok:false,msg:'水平传送带请说「传送带向右」或「传送带向左」；倾斜传送带可说「传送带向上 / 向下」'};
    if(key==='inclineconveyor' && (m[1]==='右'||m[1]==='左')) return {ok:false,msg:'倾斜传送带请说「传送带向上」或「传送带向下」（沿带面方向）'};
    var magVb=Math.abs(curParams().vb)||4;
    setParam('vb',(m[1]==='左'||m[1]==='下')?-magVb:magVb,{silent:true});
    return {ok:true,msg:'传送带速度设为 v带 = '+fmtSigned(curParams().vb,1)+' m·s⁻¹（'+(key==='inclineconveyor'?'沿带面向上为正':'向右为正')+'）'};
  }
  if(/^让?\s*B\s*(?:下降|向下)\s*$|^松手$|^A\s*上滑\s*$/.test(s)){
    if(st.scenario!=='pulley') return {ok:false,msg:'该口令适用于滑轮连接体模型'};
    setParam('v0',0,{silent:true}); resetSim(); var r6=playSim();
    return {ok:r6,msg:'已释放连接体（B 下降为正）：'+(r6?'开始运动':'保持静止')};
  }
  if(/^让?\s*B\s*上升\s*$|^A\s*下滑\s*$/.test(s)){
    if(st.scenario!=='pulley') return {ok:false,msg:'该口令适用于滑轮连接体模型'};
    setParam('v0',-2,{silent:true}); resetSim(); var r7=playSim();
    return {ok:r7,msg:'已给 B 向上的初速度 2 m·s⁻¹ 并释放：'+(r7?'开始运动':'保持静止')};
  }
  var inc=null,m;
  if((m=s.match(/^(?:把)?(?:拉力|推力|外力|F)\s*(?:增大|增加|加大|变大|加)\s*([0-9]+(?:\.[0-9]+)?)?\s*N?$/i))){
    if(!paramDef(key,'F')) return {ok:false,msg:key==='pulley'?'滑轮连接体模型没有拉力 F 参数（可用 B 质量或倾角口令）':'当前模型没有拉力 F 参数'};
    inc=parseFloat(m[1]); if(!isFinite(inc)) inc=2;
    setParam('F',curParams().F+inc,{silent:true});
    return {ok:true,msg:'拉力增大到 F = '+fmt(curParams().F,1)+' N'};
  }
  if((m=s.match(/^(?:把)?(?:拉力|推力|外力|F)\s*(?:减小|减少|降低|变小|减)\s*([0-9]+(?:\.[0-9]+)?)?\s*N?$/i))){
    if(!paramDef(key,'F')) return {ok:false,msg:'当前模型没有拉力 F 参数'};
    inc=parseFloat(m[1]); if(!isFinite(inc)) inc=2;
    setParam('F',curParams().F-inc,{silent:true});
    return {ok:true,msg:'拉力减小到 F = '+fmt(curParams().F,1)+' N'};
  }
  if((m=s.match(/^(?:F|拉力)\s*([+-])\s*([0-9]+(?:\.[0-9]+)?)\s*N?$/i))){
    if(!paramDef(key,'F')) return {ok:false,msg:'当前模型没有拉力 F 参数'};
    var dv=(m[1]==='-'?-1:1)*parseFloat(m[2]);
    setParam('F',curParams().F+dv,{silent:true});
    return {ok:true,msg:'拉力变为 F = '+fmt(curParams().F,1)+' N'};
  }
  if((m=s.match(/^(?:把)?\s*(B|m2|m₂|A|m1|m₁)?\s*(?:的)?\s*质量\s*(?:增大|增加|加|变大|减小|减少|减|变小)\s*([0-9]+(?:\.[0-9]+)?)?\s*(?:kg|千克)?$/i))){
    var target=m[1]?m[1].toUpperCase():'';
    var delta=parseFloat(m[2]); if(!isFinite(delta)) delta=0.5;
    if(/减小|减少|减|变小/.test(s)) delta=-delta;
    var mk='m';
    if(key==='pulley'||key==='slab'){ mk=(target==='B'||target==='M2'||target==='M₂')?'m2':'m1'; }
    else if(key==='incline'||key==='horizontal') mk='m';
    else if(key==='projectile') return {ok:false,msg:'抛体模型中质量只影响力的大小，不改变无阻力加速度；可直接调节质量滑块'};
    var oldv=curParams()[mk];
    setParam(mk,oldv+delta,{silent:true});
    var massName=mk==='m2'?(key==='slab'?'木板 B 质量':'B 质量'):(mk==='m1'?(key==='slab'?'滑块 A 质量':'A 质量'):'质量');
    return {ok:true,msg:massName+'变为 '+fmt(curParams()[mk],1)+' kg'};
  }
  if((m=s.match(/^(?:把)?\s*摩擦(?:系数|因数)?\s*(?:增大|增加|加|变大|减小|减少|减|变小)\s*([0-9]+(?:\.[0-9]+)?)?$/))){
    var dd=parseFloat(m[1]); if(!isFinite(dd)) dd=0.05;
    if(/减小|减少|减|变小/.test(s)) dd=-dd;
    if(isBeltKey(key)){ setParam('mu',curParams().mu+dd,{silent:true}); return {ok:true,msg:'动摩擦因数变为 μ = '+fmt(curParams().mu,2)}; }
    if(key==='slab'){ setParam('mu1',curParams().mu1+dd,{silent:true}); return {ok:true,msg:'滑块与木板间动摩擦因数变为 μ₁ = '+fmt(curParams().mu1,2)}; }
    if(!paramDef(key,'muS')) return {ok:false,msg:'当前模型没有摩擦因数参数'};
    setParam('muS',curParams().muS+dd,{silent:true});
    setParam('muK',curParams().muK+dd,{silent:true});
    return {ok:true,msg:'摩擦因数变为 μs = '+fmt(curParams().muS,2)+'，μk = '+fmt(curParams().muK,2)};
  }
  if((m=s.match(/^(?:把)?\s*(?:初)?速度\s*(?:增大|增加|加|变大|减小|减少|减|变小)\s*([0-9]+(?:\.[0-9]+)?)?$/))){
    var dv2=parseFloat(m[1]); if(!isFinite(dv2)) dv2=1;
    if(/减小|减少|减|变小/.test(s)) dv2=-dv2;
    setParam('v0',curParams().v0+dv2,{silent:true});
    return {ok:true,msg:'初速度变为 v₀ = '+fmt(curParams().v0,1)+' m·s⁻¹'};
  }
  var op='(?:调到|调为|调成|设为|设成|改为|改成|调整为|调整到|取|为|是|=|:)';
  var nm='([+-]?[0-9]+(?:\\.[0-9]+)?)';
  var rx;
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:传送带速度|皮带速度|带速|vb)\\s*'+op+'\\s*'+nm+'\\s*(?:m·s⁻¹|m\\/s|米每秒)?$','i')))){
    if(!isBeltKey(key)) return {ok:false,msg:'带速口令只适用于传送带模型'};
    setParam('vb',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'传送带速度设为 v带 = '+fmtSigned(curParams().vb,1)+' m·s⁻¹；点击「释放 / 播放」重新演示'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:滑块与木板(?:之间|间)?|木板与滑块(?:之间|间)?|AB间(?:摩擦)?|μ1|μ₁)\\s*(?:的)?(?:动摩擦因数|动摩擦系数|摩擦因数|摩擦系数|μ1|μ₁)?\\s*'+op+'\\s*'+nm+'$','i')))){
    if(key!=='slab') return {ok:false,msg:'A、B 间摩擦因数口令只适用于板块模型'};
    setParam('mu1',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'滑块与木板间动摩擦因数设为 μ₁ = '+fmt(curParams().mu1,2)};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:木板与地面(?:之间|间)?|板与地面(?:之间|间)?|地面与木板(?:之间|间)?|板地|μ2|μ₂)\\s*(?:的)?(?:动摩擦因数|动摩擦系数|摩擦因数|摩擦系数|μ2|μ₂)?\\s*'+op+'\\s*'+nm+'$','i')))){
    if(key!=='slab') return {ok:false,msg:'木板与地面间摩擦因数口令只适用于板块模型'};
    setParam('mu2',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'木板与地面间动摩擦因数设为 μ₂ = '+fmt(curParams().mu2,2)};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:长木板|木板|下板)\\s*(?:B\\s*)?(?:的)?\\s*(?:质量)?\\s*'+op+'\\s*'+nm+'\\s*(?:kg|千克)?$')))){
    if(key!=='slab') return {ok:false,msg:'木板质量口令只适用于板块模型'};
    setParam('m2',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'木板 B 质量设为 '+fmt(curParams().m2,1)+' kg'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:滑块|上块|物块\\s*A)\\s*(?:A\\s*)?(?:的)?\\s*(?:质量)?\\s*'+op+'\\s*'+nm+'\\s*(?:kg|千克)?$')))){
    if(key!=='slab') return {ok:false,msg:'滑块质量口令只适用于板块模型'};
    setParam('m1',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'滑块 A 质量设为 '+fmt(curParams().m1,1)+' kg'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:拉力|推力|外力|F)\\s*(?:大小)?\\s*'+op+'\\s*'+nm+'\\s*N?$','i')))){
    if(!paramDef(key,'F')) return {ok:false,msg:key==='pulley'?'滑轮连接体模型没有拉力 F 参数（可用 B 质量或倾角口令）':'当前模型没有拉力 F 参数'};
    setParam('F',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'拉力设为 F = '+fmt(curParams().F,1)+' N'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:B|m2|m₂)\\s*(?:的)?\\s*(?:质量)?\\s*'+op+'\\s*'+nm+'\\s*(?:kg|千克)?$','i')))){
    if(key!=='pulley'&&key!=='slab') return {ok:false,msg:'只有滑轮连接体与板块模型区分 A、B 质量'};
    setParam('m2',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:(key==='slab'?'木板 B':'B')+' 质量设为 '+fmt(curParams().m2,1)+' kg'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:A|m1|m₁)\\s*(?:的)?\\s*(?:质量)?\\s*'+op+'\\s*'+nm+'\\s*(?:kg|千克)?$','i')))){
    if(key!=='pulley'&&key!=='slab') return {ok:false,msg:'只有滑轮连接体与板块模型区分 A、B 质量'};
    setParam('m1',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:(key==='slab'?'滑块 A':'A')+' 质量设为 '+fmt(curParams().m1,1)+' kg'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:质量|m)\\s*'+op+'\\s*'+nm+'\\s*(?:kg|千克|克|g)?$','i')))){
    var mv=parseFloat(rx[1]);
    var mk2=key==='pulley'||key==='slab'?'m1':'m';
    if(paramDef(key,'m')){
      setParam('m',mv,{silent:true});
      return {ok:true,msg:'质量设为 '+fmt(curParams().m,1)+' kg'};
    }
    setParam(mk2,mv,{silent:true});
    return {ok:true,msg:mk2+' 质量设为 '+fmt(curParams()[mk2],1)+' kg（可用 A/B 指定对象）'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:斜面倾角|斜面夹角|倾角|斜面角|角度|θ)\\s*'+op+'\\s*'+nm+'\\s*(?:°|度)?$')))){
    if(!paramDef(key,'angle')) return {ok:false,msg:'当前模型没有倾角参数；抛体请说「抛射角」'};
    setParam('angle',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'倾角设为 '+fmt(curParams().angle,0)+'°'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:抛射角|发射角|抛角|仰角)\\s*'+op+'\\s*'+nm+'\\s*(?:°|度)?$')))){
    if(key!=='projectile') return {ok:false,msg:'抛射角只适用于抛体模型'};
    setParam('angle',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'抛射角设为 '+fmt(curParams().angle,0)+'°'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(静摩擦因数|动摩擦因数|摩擦因数|摩擦系数|μs|μk|μ)\\s*'+op+'\\s*'+nm+'$','i')))){
    var kind=rx[1], val=parseFloat(rx[2]);
    if(isBeltKey(key)){ setParam('mu',val,{silent:true}); return {ok:true,msg:'动摩擦因数设为 μ = '+fmt(curParams().mu,2)}; }
    if(key==='slab'){ setParam('mu1',val,{silent:true}); return {ok:true,msg:'滑块与木板间动摩擦因数设为 μ₁ = '+fmt(curParams().mu1,2)}; }
    if(!paramDef(key,'muS')) return {ok:false,msg:'当前模型没有摩擦因数参数'};
    if(key==='projectile') return {ok:false,msg:'抛体模型只有线性阻力系数 k，没有摩擦因数'};
    if(/静/.test(kind)||kind==='μs'){ setParam('muS',val,{silent:true}); return {ok:true,msg:'静摩擦因数设为 '+fmt(curParams().muS,2)}; }
    if(/动/.test(kind)||kind==='μk'){ setParam('muK',val,{silent:true}); return {ok:true,msg:'动摩擦因数设为 '+fmt(curParams().muK,2)}; }
    setParam('muS',val,{silent:true}); setParam('muK',val,{silent:true});
    return {ok:true,msg:'摩擦因数设为 μs = μk = '+fmt(curParams().muK,2)};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:初速度|初速|v0|v₀)\\s*'+op+'\\s*'+nm+'\\s*(?:米每秒|米\\/秒|m·s⁻¹)?$')))){
    if(!paramDef(key,'v0')) return {ok:false,msg:'当前模型没有初速度参数'};
    setParam('v0',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'初速度设为 '+fmt(curParams().v0,1)+' m·s⁻¹'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:抛出高度|高度|h0|h₀)\\s*'+op+'\\s*'+nm+'\\s*(?:m|米)?$','i')))){
    if(key!=='projectile') return {ok:false,msg:'抛出高度只适用于抛体模型'};
    setParam('h0',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'抛出高度设为 '+fmt(curParams().h0,1)+' m'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:线性阻力系数|空气阻力系数|阻力系数|阻力|k)\\s*'+op+'\\s*'+nm+'$','i')))){
    if(key!=='projectile') return {ok:false,msg:'阻力系数只适用于抛体模型'};
    setParam('drag',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'线性阻力系数设为 k = '+fmt(curParams().drag,2)+' N·s·m⁻¹'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:重力加速度|g)\\s*(?:调到|调为|调成|设为|设成|改为|改成|取|为|是|=)\\s*'+nm+'\\s*(?:m·s⁻²|m\\/s²|米每二次方秒)?$','i')))){
    setParam('g',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'重力加速度设为 g = '+fmt(curParams().g,1)+' m·s⁻²'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:斜面长度|水平轨道长度|传送带长度|带长|轨道长度|长度|L)\\s*'+op+'\\s*'+nm+'\\s*(?:m|米)?$','i')))){
    if(!paramDef(key,'L')) return {ok:false,msg:'当前模型没有轨道/斜面/传送带长度参数'};
    setParam('L',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'长度设为 '+fmt(curParams().L,1)+' m'};
  }
  if((rx=s.match(new RegExp('^(?:把)?\\s*(?:初始位置|位置|x0|x₀)\\s*'+op+'\\s*'+nm+'\\s*(?:m|米)?$','i')))){
    if(!isBeltKey(key)&&key!=='slab') return {ok:false,msg:'初始位置口令只适用于传送带与板块模型'};
    setParam('x0',parseFloat(rx[1]),{silent:true});
    return {ok:true,msg:'物块初始位置设为 x = '+fmt(curParams().x0,2)+' m（'+(key==='slab'?'距木板左端':(key==='inclineconveyor'?'距底端':'距左端'))+'）'};
  }
  if(/^保存/.test(s)){ var okS=saveNotebook(); return {ok:okS,msg:okS?'已保存到记录本':'记录本未就绪'}; }
  return {ok:false,msg:'未识别的口令「'+s+'」：可试「释放」「带速调到 4」「传送带反向」「摩擦系数加 0.05」「向右拉」「把拉力调到 12 N」「倾角调到 45°」「斜向上抛」「平抛」'};
}
function runCommandText(text,opts){
  opts=opts||{};
  var segs=String(text||'').split(/[，,；;。\n]+|然后/).map(function(x){return x.trim();}).filter(Boolean);
  if(!segs.length) return {ok:false,results:[]};
  var results=[],msgs=[];
  segs.forEach(function(seg){
    var r=parseCommandSegment(seg);
    if(!r.skip){ results.push(r); if(r.msg) msgs.push(r.msg); }
  });
  var allOk=results.length>0 && results.every(function(r){return r.ok;});
  if(!opts.silent){
    setMsg(msgs.join('；')||'没有可执行的口令', allOk?'ok':'warn');
  }
  updateDynamic(); draw();
  return {ok:allOk,results:results,message:msgs.join('；')};
}
function bindUi(){
  if(flow) flow('params');
  $$('.prob-scen-btn').forEach(function(b){
    b.addEventListener('click',function(){ setScenario(b.getAttribute('data-scen')); });
  });
  if(elPlay) elPlay.addEventListener('click',function(){ playSim(); });
  if(elPause) elPause.addEventListener('click',function(){ pauseSim(); });
  if(elReset) elReset.addEventListener('click',function(){ resetUISim(); });
  if(elSpeed) elSpeed.addEventListener('input',function(){
    st.speed=clamp(parseFloat(elSpeed.value)||1,0.25,2);
    if(elSpeedVal) elSpeedVal.textContent=st.speed.toFixed(2)+'×';
  });
  if(elFbdToggle) elFbdToggle.addEventListener('change',function(){ st.showFbd=elFbdToggle.checked; draw(); });
  if(elVecToggle) elVecToggle.addEventListener('change',function(){ st.showVec=elVecToggle.checked; draw(); });
  if(elImgToggle) elImgToggle.addEventListener('click',function(){
    if(!st.image){ setMsg('尚未载入题图：把图片拖到题图工位，或粘贴截图。','warn'); return; }
    st.showImage=!st.showImage; syncImageUI(); draw();
    setMsg(st.showImage?'已显示题图参考线稿（浅色底透明、只保留线条，不参与自动配准）。':'已隐藏题图参考线稿。','');
  });
  if(elImgOpacity) elImgOpacity.addEventListener('input',function(){
    st.imageOpacity=clamp(parseFloat(elImgOpacity.value)/100,0.1,0.6);
    if(elImgOpacityVal) elImgOpacityVal.textContent=Math.round(st.imageOpacity*100)+'%';
    draw();
  });
  if(elControls) elControls.addEventListener('input',function(e){
    var inp=e.target.closest?e.target.closest('input[data-param]'):null;
    if(!inp) return;
    var key=inp.getAttribute('data-param');
    var val=parseFloat(inp.value);
    setParam(key,val,{live:key==='F',silent:false});
  });
  if($('#probParse')) $('#probParse').addEventListener('click',function(){ parseTextInput(); });
  if($('#probImport')) $('#probImport').addEventListener('click',function(){ importProtocol(elProtoText?elProtoText.value:''); });
  if(elProtoToggle) elProtoToggle.addEventListener('click',function(){ openProtocol(); });
  if($('#probCopyProtocol')) $('#probCopyProtocol').addEventListener('click',function(){
    var txt=JSON.stringify(exportProtocol(),null,2);
    if(elProtoText) elProtoText.value=txt;
    copyText(txt).then(function(ok){ setMsg(ok?'已复制当前场景协议 JSON。':'浏览器拦截了剪贴板：已把协议填入协议框，可手动复制。',ok?'ok':'warn'); });
  });
  if($('#probExport')) $('#probExport').addEventListener('click',function(){
    var proto=exportProtocol();
    downloadText('题图转模拟-场景协议.json',JSON.stringify(proto,null,2),'application/json;charset=utf-8');
    if(elProtoText) elProtoText.value=JSON.stringify(proto,null,2);
    setMsg('已下载当前场景协议 JSON（'+SPEC+'）。','ok');
  });
  if($('#probCopyPrompt')) $('#probCopyPrompt').addEventListener('click',function(){
    var prompt=aiPrompt();
    copyText(prompt).then(function(ok){
      if(ok) setMsg('已复制 AI 协议交接词：在对话中把题图发给助手并粘贴交接词，助手会输出可导入的 '+SPEC+' JSON。','ok');
      else { if(elProtoText){ openProtocol(true); elProtoText.value=prompt; } setMsg('剪贴板被拦截：已把交接词填入协议框，可复制给助手。','warn'); }
    });
  });
  if(elCmdChips) elCmdChips.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-cmd]'):null;
    if(!b) return;
    runCommandText(b.getAttribute('data-cmd'));
  });
  if($('#probCmdRun')) $('#probCmdRun').addEventListener('click',function(){
    var inp=$('#probCmd');
    runCommandText(inp?inp.value:'');
  });
  if($('#probCmd')) $('#probCmd').addEventListener('keydown',function(e){
    if(e.key==='Enter'){ e.preventDefault(); runCommandText($('#probCmd').value); }
  });
  if($('#probCsv')) $('#probCsv').addEventListener('click',function(){ exportCsv(); });
  if($('#probSave')) $('#probSave').addEventListener('click',function(){ saveNotebook(); });
  if(elImgInput) elImgInput.addEventListener('change',function(){ if(elImgInput.files&&elImgInput.files[0]) loadImageFile(elImgInput.files[0]); elImgInput.value=''; });
  if(elDrop){
    elDrop.addEventListener('click',function(){ if(elImgInput) elImgInput.click(); });
    elDrop.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); if(elImgInput) elImgInput.click(); } });
    ['dragenter','dragover'].forEach(function(ev){ elDrop.addEventListener(ev,function(e){ e.preventDefault(); elDrop.classList.add('dragover'); }); });
    ['dragleave','dragend'].forEach(function(ev){ elDrop.addEventListener(ev,function(){ elDrop.classList.remove('dragover'); }); });
    elDrop.addEventListener('drop',function(e){
      e.preventDefault(); elDrop.classList.remove('dragover');
      var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
      if(f){ loadImageFile(f); return; }
      var txt=e.dataTransfer?e.dataTransfer.getData('text/plain'):'';
      if(txt){ if(elText) elText.value=txt; parseTextInput(); }
    });
  }
  var art=$('#probArt');
  if(art){
    ['dragenter','dragover'].forEach(function(ev){ art.addEventListener(ev,function(e){ e.preventDefault(); art.classList.add('dragover'); }); });
    ['dragleave','dragend'].forEach(function(ev){ art.addEventListener(ev,function(){ art.classList.remove('dragover'); }); });
    art.addEventListener('drop',function(e){
      e.preventDefault(); art.classList.remove('dragover');
      var f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
      if(f) loadImageFile(f);
    });
  }
  document.addEventListener('paste',function(e){
    if(!st.visible) return;
    var items=e.clipboardData&&e.clipboardData.items?e.clipboardData.items:[];
    for(var i=0;i<items.length;i++){
      if(items[i].type&&String(items[i].type).indexOf('image/')===0){
        var f=items[i].getAsFile();
        if(f){ e.preventDefault(); loadImageFile(f); }
        break;
      }
    }
  });
  if(elText) elText.addEventListener('input',function(){ flow(elText.value.trim()?'params':'import'); });
  if(typeof window!=='undefined') window.addEventListener('resize',function(){ if(st.visible) draw(); });
}
function rr(c,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  c.beginPath();
  c.moveTo(x+r,y); c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
  c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  c.lineTo(x+r,y+h); c.quadraticCurveTo(x,y+h,x,y+h-r);
  c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
}
function arrowHead(c,x1,y1,x2,y2,color,lw,size){
  c.save(); c.strokeStyle=color; c.fillStyle=color; c.lineWidth=lw||2;
  c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke();
  var a=Math.atan2(y2-y1,x2-x1), hs=size||7.5;
  c.beginPath(); c.moveTo(x2,y2);
  c.lineTo(x2-hs*Math.cos(a-0.42),y2-hs*Math.sin(a-0.42));
  c.lineTo(x2-hs*Math.cos(a+0.42),y2-hs*Math.sin(a+0.42));
  c.closePath(); c.fill(); c.restore();
}
function chipLabel(c,text,x,y,color,align,bounds,bg){
  c.save();
  c.font='10px Consolas,"Microsoft YaHei",monospace';
  var wt=c.measureText(text).width, bw=wt+8, bh=15;
  var left=align==='center'?x-bw/2:(align==='right'?x-bw:x);
  if(bounds){
    left=clamp(left,bounds.x+3,bounds.x+bounds.w-bw-3);
    y=clamp(y,bounds.y+13,bounds.y+bounds.h-3);
  }
  c.globalAlpha=0.82; c.fillStyle=bg||V.bg; rr(c,left,y-11,bw,bh,3); c.fill(); c.globalAlpha=1;
  c.fillStyle=color; c.textAlign='left'; c.textBaseline='alphabetic'; c.fillText(text,left+4,y);
  c.restore();
}
function computeLayout(w,h){
  var narrow=w<560, out={w:w,h:h,narrow:narrow,fbd:null,scene:null};
  if(st.showFbd){
    var fw=narrow?Math.min(w-20,380):clamp(w*0.35,180,244);
    var fh=narrow?140:clamp(h*0.48,176,232);
    fw=Math.round(clamp(fw*st.fbdScale,150,w-20));
    fh=Math.round(clamp(fh*st.fbdScale,112,h-54));
    out.fbd={x:10,y:34,w:fw,h:fh};
  }
  if(out.fbd){
    if(narrow) out.scene={x:8,y:out.fbd.y+out.fbd.h+8,w:w-16,h:Math.max(120,h-(out.fbd.y+out.fbd.h+8)-10)};
    else out.scene={x:out.fbd.x+out.fbd.w+10,y:36,w:Math.max(160,w-(out.fbd.x+out.fbd.w+10)-10),h:Math.max(120,h-48)};
  }else{
    out.scene={x:10,y:36,w:w-20,h:Math.max(120,h-50)};
  }
  return out;
}
function drawHeader(layout,p,A){
  var meta=SCENARIOS[st.scenario], compact=layout.w<460;
  var txt='题图转模拟 · '+(compact?meta.name:meta.name+' / '+meta.en);
  ctx.save();
  ctx.font='11px Consolas,"Microsoft YaHei",monospace';
  var right=compact?'':('g = '+fmt(p.g,1)+' m·s⁻²');
  if(st.scenario==='projectile') right=(compact?'t = ':'t = ')+fmt(st.sim.t,2)+' s'+(compact?'':' · '+right);
  else right=compact?('t '+fmt(st.sim.t,2)+' s · v '+fmtSigned(st.sim.v,2)):('t = '+fmt(st.sim.t,2)+' s · v = '+fmtSigned(st.sim.v,2)+' m·s⁻¹');
  ctx.font='10px Consolas,"Microsoft YaHei",monospace';
  var rw=right?ctx.measureText(right).width:0;
  ctx.font='11px Consolas,"Microsoft YaHei",monospace';
  var tw=ctx.measureText(txt).width;
  while(tw+rw+(right?48:32)>layout.w && txt.indexOf(' · ')>0){ txt=txt.split(' · ')[0]; tw=ctx.measureText(txt).width; }
  ctx.globalAlpha=0.84; ctx.fillStyle=V.bg; rr(ctx,8,6,tw+16,21,4); ctx.fill(); ctx.globalAlpha=1;
  ctx.strokeStyle=V.line; ctx.lineWidth=1; rr(ctx,8,6,tw+16,21,4); ctx.stroke();
  ctx.fillStyle=V.ink; ctx.textAlign='left'; ctx.textBaseline='alphabetic'; ctx.fillText(txt,16,21);
  if(right){
    ctx.font='10px Consolas,"Microsoft YaHei",monospace';
    ctx.globalAlpha=0.82; ctx.fillStyle=V.bg; rr(ctx,layout.w-rw-18,6,rw+10,21,4); ctx.fill(); ctx.globalAlpha=1;
    ctx.fillStyle=V.muted; ctx.textAlign='right'; ctx.fillText(right,layout.w-13,21);
  }
  ctx.restore();
}
function drawFbdPanel(layout,A){
  var fb=layout.fbd; if(!fb) return;
  var bodies=A.bodies, plot={x:fb.x+10,y:fb.y+24,w:fb.w-20,h:fb.h-32};
  ctx.save();
  ctx.globalAlpha=0.93; ctx.fillStyle=V.bg; rr(ctx,fb.x,fb.y,fb.w,fb.h,6); ctx.fill(); ctx.globalAlpha=1;
  ctx.strokeStyle=V.line; ctx.lineWidth=1; rr(ctx,fb.x+.5,fb.y+.5,fb.w-1,fb.h-1,6); ctx.stroke();
  ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.fillText(bodies.length>1?'受力图 FBD · A / B 隔离体':'受力图 FBD · 共点力',fb.x+10,fb.y+15);
  ctx.textAlign='right'; ctx.fillText('同一力比例',fb.x+fb.w-10,fb.y+15);
  var maxMag=1;
  bodies.forEach(function(b){ b.forces.concat([b.resultant]).forEach(function(f){ if(f.mag>maxMag) maxMag=f.mag; }); });
  if(bodies.length===1){
    var cell={x:plot.x,y:plot.y,w:plot.w,h:plot.h}, maxLen=Math.min(plot.w*0.30,plot.h*0.30,62);
    drawBodyFbd(bodies[0],cell,maxLen,maxMag,true,fb,A);
  }else{
    var cw=plot.w/2;
    ctx.strokeStyle=V.line; ctx.beginPath(); ctx.moveTo(plot.x+cw,plot.y+2); ctx.lineTo(plot.x+cw,plot.y+plot.h-2); ctx.stroke();
    var maxLen2=Math.min(cw*0.29,plot.h*0.30,40);
    bodies.forEach(function(b,i){
      var cell2={x:plot.x+i*cw,y:plot.y,w:cw,h:plot.h};
      drawBodyFbd(b,cell2,maxLen2,maxMag,false,fb,A);
    });
  }
  ctx.restore();
}
function drawBodyFbd(body,cell,maxLen,maxMag,showValues,fb,A){
  var ox=cell.x+cell.w/2, oy=cell.y+cell.h*(showValues?0.46:0.47), pxPerN=maxLen/Math.max(1,maxMag);
  if(!showValues){
    ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.fillStyle=V.muted; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
    ctx.fillText(body.id,cell.x+4,cell.y+cell.h-5);
  }
  var all=body.forces.slice();
  var res=body.resultant;
  var drawList=[res].concat(all);
  var placed=[];
  var bd={x:cell.x+1,y:cell.y+1,w:cell.w-2,h:cell.h-2};
  drawList.forEach(function(f){
    if(f.mag<1e-9) return;
    var rad=f.dir*Math.PI/180, ux=Math.cos(rad), uy=-Math.sin(rad);
    var len=Math.max(8,f.mag*pxPerN);
    var x2=ox+ux*len, y2=oy+uy*len;
    arrowHead(ctx,ox,oy,x2,y2,f.color,f.symbol==='ΣF'?2.6:2.1,f.symbol==='ΣF'?6.5:6.5);
    var label=showValues?(f.symbol+' '+fmt(f.mag,1)+'N'):f.symbol;
    var tx=x2+ux*9, ty=y2+uy*9+3;
    var align=Math.abs(ux)<0.25?'center':(ux>0?'left':'right');
    ctx.font='10px Consolas,"Microsoft YaHei",monospace';
    var bw=ctx.measureText(label).width+8;
    var left=align==='center'?tx-bw/2:(align==='right'?tx-bw:tx);
    left=clamp(left,bd.x+3,bd.x+bd.w-bw-3);
    ty=clamp(ty,bd.y+13,bd.y+bd.h-3);
    for(var guard=0;guard<4;guard++){
      var hit=placed.some(function(b){ return left<b.x+b.w && left+bw>b.x && ty-11<b.y+b.h && ty+3>b.y; });
      if(!hit) break;
      ty=clamp(ty+16,bd.y+13,bd.y+bd.h-3);
    }
    placed.push({x:left,y:ty-11,w:bw,h:15});
    chipLabel(ctx,label,tx,ty,f.color,align,bd,V.bg);
  });
  ctx.beginPath(); ctx.arc(ox,oy,3.2,0,Math.PI*2); ctx.fillStyle=V.ink; ctx.fill();
  ctx.strokeStyle=V.bg; ctx.lineWidth=1; ctx.stroke();
  if(res.mag<0.01){
    chipLabel(ctx,showValues?'ΣF = 0 · 平衡':'ΣF = 0',cell.x+cell.w-5,cell.y+cell.h-5,FC.R,'right',{x:cell.x,y:cell.y,w:cell.w,h:cell.h},V.bg);
  }
  if(A.bodies.length===1) st.handles.fbdScale=pxPerN;
}
function drawGround(c,x1,x2,y){
  ctx.save(); ctx.strokeStyle=V.soft; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(x1,y); ctx.lineTo(x2,y); ctx.stroke();
  ctx.strokeStyle=V.line; ctx.lineWidth=1;
  for(var x=x1+8;x<x2;x+=18){ ctx.beginPath(); ctx.moveTo(x,y+2); ctx.lineTo(x-7,y+10); ctx.stroke(); }
  ctx.restore();
}
function drawWedge(g,color){
  ctx.save();
  ctx.beginPath(); ctx.moveTo(g.bx,g.by); ctx.lineTo(g.tx,g.ty); ctx.lineTo(g.tx,g.by); ctx.closePath();
  ctx.globalAlpha=0.48; ctx.fillStyle=V.panel; ctx.fill(); ctx.globalAlpha=1;
  ctx.strokeStyle=V.soft; ctx.lineWidth=1.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(g.bx,g.by,30,-g.th,0); ctx.strokeStyle=V.muted; ctx.lineWidth=1; ctx.stroke();
  ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.fillStyle=V.muted; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.fillText('θ='+fmt(g.thetaDeg==null?g.th*180/Math.PI:g.thetaDeg,0)+'°',g.bx+34,g.by-8);
  var sl=Math.hypot(g.tx-g.bx,g.ty-g.by), ux=(g.tx-g.bx)/sl, uy=(g.ty-g.by)/sl, nx=-uy, ny=ux, step=Math.max(22,Math.min(60,g.scale));
  ctx.strokeStyle=V.line; ctx.lineWidth=1;
  for(var iv=1;iv*g.scale<=g.L+0.01;iv++){
    var d=iv*g.scale, tx=g.tx-ux*d, ty=g.ty-uy*d;
    ctx.beginPath(); ctx.moveTo(tx+nx*4,ty+ny*4); ctx.lineTo(tx-nx*4,ty-ny*4); ctx.stroke();
  }
  ctx.restore();
}
function drawRotBlock(px,py,th,w,h,label){
  ctx.save(); ctx.translate(px,py); ctx.rotate(-th);
  ctx.fillStyle=V.panel2; ctx.strokeStyle=V.ink; ctx.lineWidth=1.6;
  rr(ctx,-w/2,-h-3,w,h,5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle=V.accent; ctx.lineWidth=1.2;
  ctx.beginPath(); ctx.moveTo(-w/2+5,-h-7); ctx.lineTo(w/2-5,-h-7); ctx.stroke();
  ctx.fillStyle=V.ink; ctx.font='bold 11px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(label,0,-h/2-3);
  ctx.restore();
}
function drawInclineScene(layout,p,A,sim){
  var sc=layout.scene, th=p.angle*Math.PI/180, L=p.L;
  var padL=34,padR=24,padT=16,padB=30;
  var availW=Math.max(60,sc.w-padL-padR), availH=Math.max(60,sc.h-padT-padB);
  var scale=clamp(Math.min(availW/(L*Math.cos(th)+0.15),availH/Math.max(L*Math.sin(th),0.5)),16,95);
  var slopeW=L*Math.cos(th)*scale;
  var bx=sc.x+padL+Math.max(0,(availW-slopeW)*0.35), by=sc.y+sc.h-padB;
  var tx=bx+slopeW, ty=by-L*Math.sin(th)*scale;
  var g={bx:bx,by:by,tx:tx,ty:ty,th:th,thetaDeg:p.angle,L:L,scale:scale,groundY:by};
  drawGround(ctx,sc.x+3,sc.x+sc.w-3,by);
  drawWedge(g);
  var cos=Math.cos(th), sin=Math.sin(th), nx=-sin, ny=-cos;
  function slopePoint(pos){ var f=clamp(pos/L,0,1); return {x:tx+(bx-tx)*f,y:ty+(by-ty)*f}; }
  sim.trail.forEach(function(pos){
    var pt=slopePoint(pos); ctx.save(); ctx.globalAlpha=0.55; ctx.fillStyle=V.accent;
    ctx.beginPath(); ctx.arc(pt.x+nx*4,pt.y+ny*4,2.1,0,Math.PI*2); ctx.fill(); ctx.restore();
  });
  var pt=slopePoint(sim.pos);
  var bc={x:pt.x+nx*17,y:pt.y+ny*17};
  drawRotBlock(pt.x,pt.y,th,54,26,'m');
  if(st.showVec){
    var speed=Math.abs(sim.v);
    if(speed>0.02){
      var dirDown={x:-cos,y:sin}, sg=sim.v>=0?1:-1;
      var vl=18+Math.min(78,speed*13);
      var vx2=bc.x+dirDown.x*sg*vl, vy2=bc.y+dirDown.y*sg*vl;
      arrowHead(ctx,bc.x,bc.y,vx2,vy2,V.accent,2.3,7);
      chipLabel(ctx,'v = '+fmtSigned(sim.v,2)+' m·s⁻¹',vx2+dirDown.x*sg*10,vy2+dirDown.y*sg*10+3,V.accent,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
    }
  }
  var W=p.m*p.g, maxF=Math.max(10,W,Math.abs(p.F),A.forces[2].mag);
  var fpx=clamp(64/maxF,0.36,3.2);
  var ux=cos, uy=-sin;
  var flen=p.F*fpx;
  var stub=false;
  if(Math.abs(flen)<17){ stub=true; flen=p.F<0?-17:17; }
  var fx2=bc.x+ux*flen, fy2=bc.y+uy*flen;
  ctx.save();
  if(stub) ctx.setLineDash([4,4]);
  ctx.strokeStyle=FC.F; ctx.lineWidth=2.4;
  ctx.beginPath(); ctx.moveTo(bc.x,bc.y); ctx.lineTo(fx2,fy2); ctx.stroke();
  ctx.restore();
  var ha=Math.atan2(fy2-bc.y,fx2-bc.x), hs=8;
  ctx.save(); ctx.fillStyle=FC.F; ctx.beginPath();
  ctx.moveTo(fx2,fy2); ctx.lineTo(fx2-hs*Math.cos(ha-0.42),fy2-hs*Math.sin(ha-0.42)); ctx.lineTo(fx2-hs*Math.cos(ha+0.42),fy2-hs*Math.sin(ha+0.42)); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(fx2,fy2,6.5,0,Math.PI*2); ctx.fillStyle=V.bg; ctx.fill(); ctx.strokeStyle=FC.F; ctx.lineWidth=2; ctx.stroke();
  ctx.beginPath(); ctx.arc(fx2,fy2,2.2,0,Math.PI*2); ctx.fillStyle=FC.F; ctx.fill();
  ctx.restore();
  chipLabel(ctx,'F = '+fmt(p.F,1)+' N',bc.x+ux*(flen*0.55)-uy*12+ux*0, bc.y+uy*(flen*0.55)+ux*12+3, FC.F, 'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
  if(st.showVec && A.forces[1].mag>0.1){
    var nlen=Math.min(52,Math.max(18,W*0.28));
    arrowHead(ctx,bc.x,bc.y,bc.x+nx*nlen,bc.y+ny*nlen,FC.N,1.8,6);
    chipLabel(ctx,'N',bc.x+nx*(nlen+9),bc.y+ny*(nlen+9)+3,FC.N,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
  }
  st.handles={f:{x:fx2,y:fy2,fpx:fpx,dir:{x:ux,y:uy},sign:1},block:{x:bc.x,y:bc.y}};
  st.geom={type:'incline',tx:tx,ty:ty,bx:bx,by:by,L:L};
}
function drawHorizontalScene(layout,p,A,sim){
  var sc=layout.scene, groundY=sc.y+sc.h-32, left=sc.x+30, right=sc.x+sc.w-24, groundW=Math.max(40,right-left);
  drawGround(ctx,sc.x+3,sc.x+sc.w-3,groundY);
  var step=niceStep(p.L);
  ctx.save(); ctx.strokeStyle=V.axis; ctx.lineWidth=1.1;
  for(var t=0;t<=p.L+1e-6;t+=step){
    var tx=left+(t/p.L)*groundW;
    ctx.beginPath(); ctx.moveTo(tx,groundY); ctx.lineTo(tx,groundY-5); ctx.stroke();
    ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
    ctx.fillText(fmt(t,step<1?1:0),tx,groundY+15);
  }
  ctx.textAlign='left'; ctx.fillText('x / m',sc.x+6,groundY+15);
  ctx.restore();
  sim.trail.forEach(function(pos){
    var px=left+clamp(pos/p.L,0,1)*groundW;
    ctx.save(); ctx.globalAlpha=0.55; ctx.fillStyle=V.accent; ctx.beginPath(); ctx.arc(px,groundY-4,2.1,0,Math.PI*2); ctx.fill(); ctx.restore();
  });
  var bx=left+clamp(sim.pos/p.L,0,1)*groundW, by=groundY-18;
  ctx.save();
  ctx.fillStyle=V.panel2; ctx.strokeStyle=V.ink; ctx.lineWidth=1.6; rr(ctx,bx-28,by-17,56,34,5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle=V.accent; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(bx-23,by-13); ctx.lineTo(bx+23,by-13); ctx.stroke();
  ctx.fillStyle=V.ink; ctx.font='bold 11px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('m',bx,by+1);
  ctx.restore();
  if(st.showVec){
    var speed=Math.abs(sim.v);
    if(speed>0.02){
      var sg=sim.v>=0?1:-1, vl=18+Math.min(78,speed*13);
      var vx2=bx+sg*vl, vy2=by;
      arrowHead(ctx,bx+sg*28,by,vx2,vy2,V.accent,2.3,7);
      chipLabel(ctx,'v = '+fmtSigned(sim.v,2)+' m·s⁻¹',(bx+sg*28+vx2)/2,vy2-11,V.accent,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
    }
  }
  var alpha=p.angleF*Math.PI/180, cosA=Math.cos(alpha), sinA=Math.sin(alpha);
  var F=p.F, Fx=F*cosA, Fy=Math.abs(F)*sinA;
  var W=p.m*p.g, maxF=Math.max(10,W,Math.abs(F),A.forces[2].mag);
  var fpx=clamp(64/maxF,0.36,3.2);
  var sx=Fx*fpx, sy=-Fy*fpx, len=Math.hypot(sx,sy), sgn=F<0?-1:1;
  var stub=false;
  if(len<17){ stub=true; sx=sgn*cosA*17; sy=-sinA*17; len=17; }
  var tipx=bx+sx, tipy=by+sy;
  ctx.save();
  if(stub) ctx.setLineDash([4,4]);
  ctx.strokeStyle=FC.F; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(tipx,tipy); ctx.stroke();
  ctx.restore();
  var ha=Math.atan2(sy,sx), hs=8;
  ctx.save(); ctx.fillStyle=FC.F; ctx.beginPath();
  ctx.moveTo(tipx,tipy); ctx.lineTo(tipx-hs*Math.cos(ha-0.42),tipy-hs*Math.sin(ha-0.42)); ctx.lineTo(tipx-hs*Math.cos(ha+0.42),tipy-hs*Math.sin(ha+0.42)); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(tipx,tipy,6.5,0,Math.PI*2); ctx.fillStyle=V.bg; ctx.fill(); ctx.strokeStyle=FC.F; ctx.lineWidth=2; ctx.stroke();
  ctx.beginPath(); ctx.arc(tipx,tipy,2.2,0,Math.PI*2); ctx.fillStyle=FC.F; ctx.fill();
  ctx.restore();
  var dirU={x:sgn*cosA,y:-sinA};
  chipLabel(ctx,'F = '+fmt(F,1)+' N'+(p.angleF>0?' · α='+fmt(p.angleF,0)+'°':''),bx+sx*0.56+(-dirU.y)*13,by+sy*0.56+(dirU.x)*13+3,FC.F,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
  if(st.showVec && A.forces[1].mag>0.1){
    arrowHead(ctx,bx,by-10,bx,by-10-28,FC.N,1.8,6);
    chipLabel(ctx,'N',bx+16,by-42,FC.N,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
  }
  st.handles={f:{x:tipx,y:tipy,fpx:fpx,dir:dirU,sign:sgn},block:{x:bx,y:by}};
  st.geom={type:'horizontal',left:left,groundW:groundW,L:p.L};
}
function drawConveyorScene(layout,p,A,sim){
  var sc=layout.scene, groundY=sc.y+sc.h-20, left=sc.x+44, right=sc.x+sc.w-34, span=Math.max(60,right-left);
  var beltY=clamp(sc.y+Math.round(sc.h*0.50),sc.y+54,Math.max(sc.y+54,groundY-66));
  var beltH=16, rollR=13, rollCy=beltY+beltH/2, bx0=left-rollR+2, bx1=right+rollR-2, bw=bx1-bx0;
  drawGround(ctx,sc.x+3,sc.x+sc.w-3,groundY);
  ctx.save();
  ctx.strokeStyle=V.soft; ctx.globalAlpha=.6; ctx.lineWidth=5;
  [0.14,0.86].forEach(function(f){
    var lx=left+span*f;
    ctx.beginPath(); ctx.moveTo(lx,beltY+beltH-2); ctx.lineTo(lx,groundY); ctx.stroke();
  });
  ctx.globalAlpha=.35; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(left+span*0.14,beltY+beltH+18); ctx.lineTo(left+span*0.86,beltY+beltH+18); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle=V.panel2; ctx.strokeStyle=V.soft; ctx.lineWidth=1.4;
  rr(ctx,bx0,beltY-2,bw,beltH+4,8); ctx.fill(); ctx.stroke();
  ctx.save();
  rr(ctx,bx0+4,beltY+1,bw-8,beltH-2,5); ctx.clip();
  if(Math.abs(p.vb)>0.05){
    var spacing=26, shift=((sim.t*p.vb*(span/p.L))%spacing+spacing)%spacing, cy=beltY+beltH/2;
    ctx.strokeStyle=V.accent; ctx.lineWidth=1.4; ctx.globalAlpha=.55;
    for(var cx=bx0-rollR+shift-10;cx<=bx1+10;cx+=spacing){
      ctx.beginPath();
      if(p.vb>0){ ctx.moveTo(cx-3,cy-3); ctx.lineTo(cx+1,cy); ctx.lineTo(cx-3,cy+3); }
      else{ ctx.moveTo(cx+3,cy-3); ctx.lineTo(cx-1,cy); ctx.lineTo(cx+3,cy+3); }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  ctx.restore();
  var rollAng=sim.t*p.vb*0.7;
  [left,right].forEach(function(rx){
    ctx.beginPath(); ctx.arc(rx,rollCy,rollR,0,Math.PI*2); ctx.fillStyle=V.panel; ctx.fill(); ctx.strokeStyle=V.soft; ctx.lineWidth=1.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx+Math.cos(rollAng)*rollR*0.72,rollCy+Math.sin(rollAng)*rollR*0.72);
    ctx.lineTo(rx-Math.cos(rollAng)*rollR*0.72,rollCy-Math.sin(rollAng)*rollR*0.72);
    ctx.strokeStyle=V.accent; ctx.globalAlpha=.75; ctx.lineWidth=1.3; ctx.stroke(); ctx.globalAlpha=1;
    ctx.beginPath(); ctx.arc(rx,rollCy,3,0,Math.PI*2); ctx.fillStyle=V.ink; ctx.fill();
  });
  ctx.restore();
  var scaleY=rollCy+rollR+17, step=niceStep(p.L);
  ctx.save();
  ctx.strokeStyle=V.axis; ctx.lineWidth=1.1; ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  for(var t=0;t<=p.L+1e-6;t+=step){
    var tx=left+clamp(t/p.L,0,1)*span;
    ctx.beginPath(); ctx.moveTo(tx,scaleY); ctx.lineTo(tx,scaleY-5); ctx.stroke();
    ctx.fillText(fmt(t,step<1?1:0),tx,scaleY+12);
  }
  ctx.textAlign='left'; ctx.fillText('x / m',sc.x+6,scaleY+12);
  ctx.restore();
  sim.trail.forEach(function(pos){
    var px=left+clamp(pos/p.L,0,1)*span;
    ctx.save(); ctx.globalAlpha=0.55; ctx.fillStyle=V.accent;
    ctx.beginPath(); ctx.arc(px,beltY-4,2.1,0,Math.PI*2); ctx.fill(); ctx.restore();
  });
  var bx=left+clamp(sim.pos/p.L,0,1)*span;
  var blockCenter={x:bx,y:beltY-16};
  drawRotBlock(bx,beltY+1,0,54,28,'m');
  var bounds={x:sc.x,y:sc.y,w:sc.w,h:sc.h};
  var statusText=(A.stateType==='slipping')?('相对滑动 · v_rel = '+fmtSigned(A.values.vRel,2)+' m·s⁻¹'):(A.stateType==='frictionless'?'光滑带面 · f = 0':(A.stateType==='ended'?'物块已离带':'共速 · f = 0'));
  chipLabel(ctx,statusText,sc.x+6,sc.y+15,V.muted,'left',bounds,V.bg);
  chipLabel(ctx,'v带 = '+fmtSigned(p.vb,1)+' m·s⁻¹'+(Math.abs(p.vb)<0.05?'':(p.vb>0?' →':' ←')),sc.x+sc.w-6,sc.y+15,V.accent,'right',bounds,V.bg);
  if(st.showVec){
    var sg=sim.v>=0?1:-1, vl=16+Math.min(64,Math.abs(sim.v)*11);
    if(Math.abs(sim.v)>0.03){
      arrowHead(ctx,bx,beltY-44,bx+sg*vl,beltY-44,V.accent,2.2,7);
      chipLabel(ctx,'v = '+fmtSigned(sim.v,2)+' m·s⁻¹',bx+sg*vl*0.55,beltY-56,V.accent,'center',bounds,V.bg);
    }
    if(A.values.f>0.05 && A.stateType==='slipping'){
      var fdir=A.forces[2].dir===0?1:-1, fLen=18+Math.min(46,A.values.f*0.55);
      var fEdgeX=bx+fdir*28, fy0=beltY-16;
      arrowHead(ctx,fEdgeX,fy0,fEdgeX+fdir*fLen,fy0,FC.f,2.1,6.5);
      chipLabel(ctx,'f = '+fmt(A.values.f,1)+' N',fEdgeX+fdir*fLen,fy0-12,FC.f,'center',bounds,V.bg);
    }
  }
  st.handles={f:null,block:blockCenter};
  st.geom={type:'conveyor',left:left,beltW:span,L:p.L};
}
function drawInclineConveyorScene(layout,p,A,sim){
  var sc=layout.scene, th=p.angle*Math.PI/180, L=p.L, cos=Math.cos(th), sin=Math.sin(th);
  var groundY=sc.y+sc.h-24, padL=58, padR=44, padT=38, padB=52;
  var availW=Math.max(80,sc.w-padL-padR), availH=Math.max(80,sc.h-padT-padB);
  var scale=clamp(Math.min(availW/Math.max(L*cos,1.4),availH/Math.max(L*sin,1.25)),12,62);
  var spanX=L*cos*scale, spanY=L*sin*scale;
  var bx=sc.x+padL+Math.max(0,(availW-spanX)*0.42), by=groundY-12;
  var tx=bx+spanX, ty=by-spanY;
  var beltLen=Math.hypot(spanX,spanY), beltH=16, rollR=13, cy=beltH/2;
  var nx=-sin, ny=-cos;
  drawGround(ctx,sc.x+3,sc.x+sc.w-3,groundY);
  ctx.save();
  ctx.strokeStyle=V.muted; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(bx,by,32,-th,0); ctx.stroke();
  ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.fillText('θ='+fmt(p.angle,0)+'°',bx+36,by-8);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle=V.soft; ctx.globalAlpha=.6; ctx.lineWidth=5;
  [0.2,0.8].forEach(function(f){
    var lx=bx+beltLen*f*cos+beltH*sin, ly=by-beltLen*f*sin+beltH*cos;
    ctx.beginPath(); ctx.moveTo(lx,ly); ctx.lineTo(lx,groundY); ctx.stroke();
  });
  ctx.restore();
  ctx.save();
  ctx.translate(bx,by); ctx.rotate(-th);
  ctx.fillStyle=V.panel2; ctx.strokeStyle=V.soft; ctx.lineWidth=1.4;
  rr(ctx,-rollR+2,-2,beltLen+2*rollR-4,beltH+4,8); ctx.fill(); ctx.stroke();
  ctx.save();
  rr(ctx,-rollR+6,1,beltLen+2*rollR-12,beltH-2,5); ctx.clip();
  if(Math.abs(p.vb)>0.05){
    var spacing=26, shift=((sim.t*p.vb*(beltLen/L))%spacing+spacing)%spacing;
    ctx.strokeStyle=V.accent; ctx.lineWidth=1.4; ctx.globalAlpha=.55;
    for(var cxx=-rollR+shift-10;cxx<=beltLen+rollR+10;cxx+=spacing){
      ctx.beginPath();
      if(p.vb>0){ ctx.moveTo(cxx-3,cy-3); ctx.lineTo(cxx+1,cy); ctx.lineTo(cxx-3,cy+3); }
      else{ ctx.moveTo(cxx+3,cy-3); ctx.lineTo(cxx-1,cy); ctx.lineTo(cxx+3,cy+3); }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  ctx.restore();
  var rollAng=sim.t*p.vb*0.7;
  [0,beltLen].forEach(function(rx){
    ctx.beginPath(); ctx.arc(rx,cy,rollR,0,Math.PI*2); ctx.fillStyle=V.panel; ctx.fill(); ctx.strokeStyle=V.soft; ctx.lineWidth=1.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rx+Math.cos(rollAng)*rollR*0.72,cy+Math.sin(rollAng)*rollR*0.72);
    ctx.lineTo(rx-Math.cos(rollAng)*rollR*0.72,cy-Math.sin(rollAng)*rollR*0.72);
    ctx.strokeStyle=V.accent; ctx.globalAlpha=.75; ctx.lineWidth=1.3; ctx.stroke(); ctx.globalAlpha=1;
    ctx.beginPath(); ctx.arc(rx,cy,3,0,Math.PI*2); ctx.fillStyle=V.ink; ctx.fill();
  });
  ctx.restore();
  var step=niceStep(p.L);
  ctx.save();
  ctx.strokeStyle=V.axis; ctx.lineWidth=1.1; ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  for(var tm=0;tm<=p.L+1e-6;tm+=step){
    var txx=bx+(tm/L)*spanX;
    ctx.beginPath(); ctx.moveTo(txx,groundY); ctx.lineTo(txx,groundY+5); ctx.stroke();
    ctx.fillText(fmt(tm,step<1?1:0),txx,groundY+17);
  }
  ctx.restore();
  function beltPoint(pos){ var f=clamp(pos/L,0,1); return {x:bx+spanX*f,y:by-spanY*f}; }
  sim.trail.forEach(function(pos){
    var pt0=beltPoint(pos);
    ctx.save(); ctx.globalAlpha=0.55; ctx.fillStyle=V.accent;
    ctx.beginPath(); ctx.arc(pt0.x+nx*5,pt0.y+ny*5,2.1,0,Math.PI*2); ctx.fill(); ctx.restore();
  });
  var pt=beltPoint(sim.pos), bc={x:pt.x+nx*16,y:pt.y+ny*16};
  drawRotBlock(pt.x,pt.y,th,54,26,'m');
  var bounds={x:sc.x,y:sc.y,w:sc.w,h:sc.h};
  var statusText=(A.stateType==='slipping')?('相对滑动 · v_rel = '+fmtSigned(A.values.vRel,2)+' m·s⁻¹'):(A.stateType==='ended'?'物块已离带':(A.values.f>0.05?'共速随带 · 静摩擦 f = mg·sinθ':'相对静止 · f = 0'));
  chipLabel(ctx,statusText,sc.x+6,sc.y+15,V.muted,'left',bounds,V.bg);
  chipLabel(ctx,'v带 = '+fmtSigned(p.vb,1)+' m·s⁻¹'+(Math.abs(p.vb)<0.05?'':(p.vb>0?' ↗':' ↙')),sc.x+sc.w-6,sc.y+15,V.accent,'right',bounds,V.bg);
  var ux=cos, uy=-sin;
  if(st.showVec){
    if(Math.abs(sim.v)>0.03){
      var sg=sim.v>=0?1:-1, vl=16+Math.min(64,Math.abs(sim.v)*11);
      var vx2=bc.x+ux*sg*vl, vy2=bc.y+uy*sg*vl;
      arrowHead(ctx,bc.x,bc.y,vx2,vy2,V.accent,2.2,7);
      chipLabel(ctx,'v = '+fmtSigned(sim.v,2)+' m·s⁻¹',bc.x+ux*sg*vl*0.6+nx*17,bc.y+uy*sg*vl*0.6+ny*17,V.accent,'center',bounds,V.bg);
    }
    if(A.values.f>0.05 && A.stateType==='slipping'){
      var fsg=A.values.vRel<0?1:-1, fLen=16+Math.min(44,A.values.f*0.55);
      var fx0=bc.x+ux*fsg*28, fy0=bc.y+uy*fsg*28;
      var fx1=fx0+ux*fsg*fLen, fy1=fy0+uy*fsg*fLen;
      arrowHead(ctx,fx0,fy0,fx1,fy1,FC.f,2.1,6.5);
      chipLabel(ctx,'f = '+fmt(A.values.f,1)+' N',fx1+nx*15,fy1+ny*15+3,FC.f,'center',bounds,V.bg);
    }
  }
  st.handles={f:null,block:bc};
  st.geom={type:'inclineconveyor',bx:bx,by:by,tx:tx,ty:ty,L:p.L};
}
function drawSlabScene(layout,p,A,sim){
  var sc=layout.scene, L=p.L, compact=layout.w<460;
  var groundY=compact?sc.y+Math.min(sc.h-46,176):sc.y+sc.h-86;
  var padL=40, padR=24, availW=Math.max(100,sc.w-padL-padR);
  var scale=clamp(availW/(L+2.2),14,96);
  var boardLen=L*scale, boardH=14, blockW=clamp(scale*0.62,40,66), blockH=26;
  var baseX=sc.x+padL+Math.max(0,(availW-boardLen)*0.2);
  var bx=clamp(baseX+sim.xB*scale,sc.x+8,Math.max(sc.x+8,sc.x+sc.w-8-boardLen));
  var topY=groundY-boardH, blockTop=topY-blockH;
  drawGround(ctx,sc.x+3,sc.x+sc.w-3,groundY);
  var step=niceStep(L);
  ctx.save(); ctx.strokeStyle=V.axis; ctx.lineWidth=1.1; ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='alphabetic';
  for(var tm=0;tm<=L+1e-6;tm+=step){ var txx=bx+tm*scale; ctx.beginPath(); ctx.moveTo(txx,groundY); ctx.lineTo(txx,groundY+5); ctx.stroke(); ctx.fillText(fmt(tm,step<1?1:0),txx,groundY+17); }
  ctx.restore();
  ctx.save();
  ctx.fillStyle=V.panel2; ctx.strokeStyle=V.soft; ctx.lineWidth=1.5;
  rr(ctx,bx,topY,boardLen,boardH,6); ctx.fill(); ctx.stroke();
  ctx.strokeStyle=V.line; ctx.lineWidth=1;
  for(var hx=bx+10;hx<bx+boardLen-6;hx+=16){ ctx.beginPath(); ctx.moveTo(hx,topY+boardH-3); ctx.lineTo(hx+7,topY+3); ctx.stroke(); }
  ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='left'; ctx.textBaseline='alphabetic';
  ctx.fillText((compact?'B · ':'B 长木板 · ')+'m₂ = '+fmt(p.m2,1)+' kg · L = '+fmt(L,1)+' m',bx+2,groundY+33);
  ctx.restore();
  var rel=clamp(sim.rel,0,L), x00=clamp(p.x0,0,L);
  if(Math.abs(rel-x00)>0.02){
    ctx.save(); ctx.strokeStyle=FC.f; ctx.globalAlpha=.85; ctx.lineWidth=2.6;
    ctx.beginPath(); ctx.moveTo(bx+Math.min(x00,rel)*scale,topY-1.5); ctx.lineTo(bx+Math.max(x00,rel)*scale,topY-1.5); ctx.stroke(); ctx.restore();
  }
  (sim.trail||[]).forEach(function(tr){
    var tx=bx+clamp(tr.rel,0,L)*scale;
    ctx.save(); ctx.globalAlpha=0.55; ctx.fillStyle=V.accent;
    ctx.beginPath(); ctx.arc(tx,blockTop-12,2.1,0,Math.PI*2); ctx.fill(); ctx.restore();
  });
  var acx=bx+rel*scale, acy=topY-blockH/2;
  ctx.save(); ctx.fillStyle=V.panel; ctx.strokeStyle=V.ink; ctx.lineWidth=1.6;
  rr(ctx,acx-blockW/2,topY-blockH,blockW,blockH,5); ctx.fill(); ctx.stroke();
  ctx.fillStyle=V.ink; ctx.font='bold 11px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('A',acx,acy); ctx.restore();
  var bounds={x:sc.x,y:sc.y,w:sc.w,h:sc.h};
  var statusText=A.stateType==='slipping'?('相对滑动 · v_rel = '+fmtSigned(A.values.vRel,2)+' m·s⁻¹'):(A.stateType==='ended'?'运动结束 · '+A.values.reason:(Math.abs(A.accel)>1e-3?'相对静止 · 一起'+(A.accel*A.values.vA>0?'加速':'减速'):'相对静止 · 静止'));
  var vText='v_A = '+fmtSigned(sim.vA,1)+(compact?' · v_B = ':' · v_B = ')+fmtSigned(sim.vB,1)+' m·s⁻¹';
  chipLabel(ctx,statusText,sc.x+6,groundY-(compact?128:108),V.muted,'left',bounds,V.bg);
  chipLabel(ctx,vText,sc.x+sc.w-6,groundY-(compact?108:108),V.accent,'right',bounds,V.bg);
  if(st.showVec){
    if(Math.abs(sim.vA)>0.03){
      var sgA=sim.vA>0?1:-1, lA=16+Math.min(52,Math.abs(sim.vA)*10);
      arrowHead(ctx,acx,acy-2,acx+sgA*lA,acy-2,V.accent,2.2,7);
    }
    if(Math.abs(sim.vB)>0.03){
      var sgB=sim.vB>0?1:-1, lB=16+Math.min(52,Math.abs(sim.vB)*10);
      var by0=topY+boardH/2;
      arrowHead(ctx,bx+boardLen*0.5,by0,bx+boardLen*0.5+sgB*lB,by0,V.accent,2.2,7);
    }
    if(A.values.f1>0.05){
      var f1s=A.values.f1Dir>=0?1:-1, fl=14+Math.min(34,A.values.f1*2.2);
      var fy=acy+blockH*0.34;
      arrowHead(ctx,acx+f1s*(blockW*0.28),fy,acx+f1s*(blockW*0.28+fl),fy,FC.f,2.1,6.5);
    }
    if(Math.abs(p.F)>0.05){
      var Fs=p.F>=0?1:-1, Fl=18+Math.min(44,Math.abs(p.F)*1.6);
      arrowHead(ctx,acx,blockTop-6,acx+Fs*Fl,blockTop-6,FC.F,2.2,7);
      chipLabel(ctx,'F = '+fmtSigned(p.F,1)+' N',acx+Fs*(Fl+4),blockTop-6,FC.F,Fs>0?'left':'right',bounds,V.bg);
    }
    if(A.values.f2>0.05){
      var f2s=A.values.f2Dir>=0?1:-1, f2l=14+Math.min(30,A.values.f2*2.2);
      arrowHead(ctx,bx+10,groundY-4,bx+10+f2s*f2l,groundY-4,FC.f,2,6);
    }
  }
  var remark=compact?('Q = '+fmt(A.values.Q,2)+' J'):('滑痕（Q = f₁·Δs）= '+fmt(A.values.Q,2)+' J');
  chipLabel(ctx,remark,sc.x+sc.w-6,groundY+33,V.muted,'right',bounds,V.bg);
  st.handles={f:null,block:{x:acx,y:acy}};
  st.geom={type:'slab',bx:bx,by:topY,scale:scale,boardLen:boardLen,L:L,groundY:groundY};
}
function pulleyGeom(layout,p){
  var sc=layout.scene, th=p.angle*Math.PI/180, L=p.L;
  var padL=26,padR=70,padT=16,padB=30;
  var availW=Math.max(60,sc.w-padL-padR), availH=Math.max(80,sc.h-padT-padB);
  var scale=clamp(Math.min(availW/(L*Math.cos(th)+0.7),availH/(L*Math.sin(th)+2.6)),15,78);
  var bx=sc.x+padL, by=sc.y+sc.h-padB;
  var tx=bx+L*Math.cos(th)*scale, ty=by-L*Math.sin(th)*scale;
  return {bx:bx,by:by,tx:tx,ty:ty,th:th,thetaDeg:p.angle,L:L,scale:scale,groundY:by,px:tx+11,py:ty-8,r:10};
}
function drawPulleyScene(layout,p,A,sim){
  var sc=layout.scene, g=pulleyGeom(layout,p), th=g.th, cos=Math.cos(th), sin=Math.sin(th), nx=-sin, ny=-cos;
  drawGround(ctx,sc.x+3,g.tx+14,g.by);
  drawWedge(g);
  function slopePoint(pos){ var f=clamp(1-pos/g.L,0,1); return {x:g.tx+(g.bx-g.tx)*f,y:g.ty+(g.by-g.ty)*f}; }
  var apt=slopePoint(sim.s1);
  var ac={x:apt.x+nx*16,y:apt.y+ny*16};
  ctx.save();
  var ropeCol=V.ink;
  ctx.strokeStyle=ropeCol; ctx.lineWidth=1.5; ctx.globalAlpha=0.8;
  var attach={x:ac.x+cos*20,y:ac.y-sin*20};
  var t1={x:g.px-g.r*cos,y:g.py+g.r*sin};
  ctx.beginPath(); ctx.moveTo(attach.x,attach.y); ctx.lineTo(t1.x,t1.y); ctx.stroke();
  ctx.beginPath(); ctx.arc(g.px,g.py,g.r,Math.PI-th,Math.PI*2); ctx.stroke();
  var bY=g.py+sim.h*g.scale, bX=g.px+g.r;
  ctx.beginPath(); ctx.moveTo(g.px+g.r,g.py); ctx.lineTo(bX,bY-15); ctx.stroke();
  ctx.globalAlpha=1;
  ctx.beginPath(); ctx.arc(g.px,g.py,g.r,0,Math.PI*2); ctx.fillStyle=V.panel2; ctx.fill(); ctx.strokeStyle=V.ink; ctx.lineWidth=2; ctx.stroke();
  ctx.beginPath(); ctx.arc(g.px,g.py,2.3,0,Math.PI*2); ctx.fillStyle=V.ink; ctx.fill();
  var spoke=sim.x/g.r;
  ctx.strokeStyle=V.muted; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(g.px-g.r*0.7*Math.cos(spoke),g.py-g.r*0.7*Math.sin(spoke)); ctx.lineTo(g.px+g.r*0.7*Math.cos(spoke),g.py+g.r*0.7*Math.sin(spoke)); ctx.stroke();
  ctx.restore();
  sim.trail.forEach(function(xv){
    var yy=g.py+(0.8+xv)*g.scale;
    ctx.save(); ctx.globalAlpha=0.45; ctx.fillStyle=V.accent; ctx.beginPath(); ctx.arc(bX,yy,1.7,0,Math.PI*2); ctx.fill(); ctx.restore();
  });
  drawRotBlock(apt.x,apt.y,th,44,24,'A');
  ctx.save(); ctx.fillStyle=V.panel2; ctx.strokeStyle=V.ink; ctx.lineWidth=1.6; rr(ctx,bX-17,bY-15,34,30,5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle=V.accent; ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(bX-12,bY-11); ctx.lineTo(bX+12,bY-11); ctx.stroke();
  ctx.fillStyle=V.ink; ctx.font='bold 11px Consolas,"Microsoft YaHei",monospace'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('B',bX,bY+1);
  ctx.restore();
  if(st.showVec && Math.abs(sim.v)>0.02){
    var sg=sim.v>=0?1:-1, vl=16+Math.min(56,Math.abs(sim.v)*13);
    var vy2=bY+sg*(15+vl);
    arrowHead(ctx,bX,bY+sg*15,bX,bY+sg*(15+vl),V.accent,2.2,7);
    chipLabel(ctx,'v = '+fmtSigned(sim.v,2)+' m·s⁻¹',bX,vy2+sg*9+3,V.accent,'center',{x:sc.x-40,y:sc.y,w:sc.w+40,h:sc.h},V.bg);
  }
  if(st.showVec && A.bodies.length===2 && A.bodies[1].forces[0].mag>0.1){
    var g2=Math.min(34,A.bodies[1].forces[0].mag*g.scale*0.06+12);
    arrowHead(ctx,bX-6,bY+15,bX-6,bY+15+g2,FC.G,1.6,5.5);
  }
  st.handles={f:null,block:null};
  st.geom={type:'pulley'};
}
function drawProjectileScene(layout,p,A,sim){
  var sc=layout.scene, fi=flightInfo(p);
  var left=sc.x+42, right=sc.x+sc.w-16, top=sc.y+14, bottom=sc.y+sc.h-34;
  var availW=Math.max(80,right-left), availH=Math.max(70,bottom-top);
  var maxX=Math.max(4,(fi.R||0)*1.08), maxY=Math.max(3,(fi.H||0)*1.12);
  var stepX=niceStep(maxX), stepY=niceStep(maxY);
  maxX=Math.ceil(maxX/stepX-1e-9)*stepX; maxY=Math.ceil(maxY/stepY-1e-9)*stepY;
  var scale=Math.min(availW/maxX,availH/maxY);
  var ox=left+Math.max(0,(availW-maxX*scale)/2), baseY=bottom;
  function W2P(x,y){ return {x:ox+x*scale,y:baseY-y*scale}; }
  ctx.save();
  ctx.strokeStyle=V.grid; ctx.lineWidth=1;
  for(var gx=0;gx<=maxX+1e-6;gx+=stepX){ var px=ox+gx*scale; ctx.beginPath(); ctx.moveTo(px,top); ctx.lineTo(px,baseY); ctx.stroke(); }
  for(var gy=0;gy<=maxY+1e-6;gy+=stepY){ var py=baseY-gy*scale; ctx.beginPath(); ctx.moveTo(ox,py); ctx.lineTo(ox+maxX*scale,py); ctx.stroke(); }
  ctx.strokeStyle=V.axis; ctx.lineWidth=1.3;
  ctx.beginPath(); ctx.moveTo(ox,top); ctx.lineTo(ox,baseY); ctx.lineTo(ox+maxX*scale,baseY); ctx.stroke();
  ctx.fillStyle=V.muted; ctx.font='10px Consolas,"Microsoft YaHei",monospace'; ctx.textBaseline='alphabetic';
  ctx.textAlign='center';
  for(var tx=0;tx<=maxX+1e-6;tx+=stepX){ ctx.fillText(fmt(tx,stepX<1?1:0),ox+tx*scale,baseY+13); }
  ctx.textAlign='right';
  for(var ty=0;ty<=maxY+1e-6;ty+=stepY){ if(ty===0) continue; ctx.fillText(fmt(ty,stepY<1?1:0),ox-6,baseY-ty*scale+3); }
  ctx.textAlign='left'; ctx.fillText('0',ox-9,baseY+13);
  ctx.textAlign='right'; ctx.fillStyle=V.ink; ctx.fillText('x / m',ox+maxX*scale,baseY+27);
  ctx.textAlign='left'; ctx.fillText('y / m',ox+6,top+11);
  ctx.restore();
  if(p.h0>0.01){
    var h0p=W2P(0,p.h0);
    ctx.save(); ctx.strokeStyle=V.muted; ctx.setLineDash([4,4]); ctx.lineWidth=1.1;
    ctx.beginPath(); ctx.moveTo(h0p.x,h0p.y); ctx.lineTo(h0p.x,baseY); ctx.stroke(); ctx.restore();
    chipLabel(ctx,'h₀ = '+fmt(p.h0,1)+' m',h0p.x+8,(h0p.y+baseY)/2+3,V.muted,'left',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
  }
  if(sim.trail.length>1){
    ctx.save(); ctx.strokeStyle=V.accent; ctx.lineWidth=2.2; ctx.beginPath();
    sim.trail.forEach(function(pt,i){ var pp=W2P(pt.x,pt.y); if(i===0) ctx.moveTo(pp.x,pp.y); else ctx.lineTo(pp.x,pp.y); });
    ctx.stroke();
    ctx.fillStyle=V.accent;
    for(var i=0;i<sim.trail.length;i+=6){ var q=W2P(sim.trail[i].x,sim.trail[i].y); ctx.globalAlpha=0.65; ctx.beginPath(); ctx.arc(q.x,q.y,1.7,0,Math.PI*2); ctx.fill(); }
    ctx.globalAlpha=1; ctx.restore();
  }
  var bp=W2P(sim.x,sim.y);
  if(sim.ended || sim.t>0){
    ctx.save(); ctx.strokeStyle=FC.G; ctx.setLineDash([3,4]); ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(bp.x,baseY); ctx.lineTo(bp.x,bp.y); ctx.stroke(); ctx.restore();
    if(sim.ended) chipLabel(ctx,'R = '+fmt(sim.x,2)+' m',bp.x,baseY+27,FC.G,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h+14},V.bg);
  }
  if(sim.t>0 && sim.peakY>p.h0+0.02){
    var pk=W2P(sim.peakX||0,sim.peakY);
    ctx.save(); ctx.fillStyle=FC.G; ctx.beginPath(); ctx.arc(pk.x,pk.y,2.6,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=FC.G; ctx.globalAlpha=0.55; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(ox,pk.y); ctx.lineTo(pk.x,pk.y); ctx.stroke(); ctx.restore();
    chipLabel(ctx,'H = '+fmt(sim.peakY,2)+' m',pk.x+7,pk.y-7,FC.G,'left',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
  }
  ctx.save();
  ctx.beginPath(); ctx.arc(bp.x,bp.y,5.5,0,Math.PI*2); ctx.fillStyle=V.ink; ctx.fill(); ctx.strokeStyle=V.bg; ctx.lineWidth=1.5; ctx.stroke();
  ctx.restore();
  if(st.showVec){
    var v=Math.hypot(sim.vx,sim.vy);
    if(v>0.08){
      var vl=14+Math.min(58,v*3.2), vux=sim.vx/v, vuy=-sim.vy/v;
      var vx2=bp.x+vux*vl, vy2=bp.y+vuy*vl;
      arrowHead(ctx,bp.x,bp.y,vx2,vy2,V.accent,2.2,7);
      chipLabel(ctx,'v',vx2+vux*9,vy2+vuy*9+3,V.accent,'center',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
    }
    var gl=24;
    arrowHead(ctx,bp.x+7,bp.y,bp.x+7,bp.y+gl,FC.G,1.8,6);
    chipLabel(ctx,'G',bp.x+17,bp.y+gl+1,FC.G,'left',{x:sc.x,y:sc.y,w:sc.w,h:sc.h},V.bg);
    if(p.drag>0 && v>0.02){
      var dl=10+Math.min(26,p.drag*v*6), dux=-sim.vx/v, duy=sim.vy/v;
      arrowHead(ctx,bp.x,bp.y,bp.x+dux*dl,bp.y+duy*dl,FC.D,1.8,6);
    }
  }
  st.handles={f:null,block:null};
  st.geom={type:'projectile'};
}
function buildImageLayer(img){
  try{
    var sw=img.naturalWidth||img.width||1, sh=img.naturalHeight||img.height||1;
    var scale=Math.min(1,520/Math.max(sw,sh));
    var w=Math.max(1,Math.round(sw*scale)), h=Math.max(1,Math.round(sh*scale));
    var c=document.createElement('canvas'); c.width=w; c.height=h;
    var x=c.getContext('2d',{willReadFrequently:true});
    x.drawImage(img,0,0,w,h);
    var d=x.getImageData(0,0,w,h), a=d.data;
    var rs=[], gs=[], bs=[], sx=Math.max(1,Math.floor(w/32)), sy=Math.max(1,Math.floor(h/32)), px, py;
    for(px=0;px<w;px+=sx){ var ti=px*4, bi=((h-1)*w+px)*4; rs.push(a[ti],a[bi]); gs.push(a[ti+1],a[bi+1]); bs.push(a[ti+2],a[bi+2]); }
    for(py=0;py<h;py+=sy){ var li=py*w*4, ri=(py*w+w-1)*4; rs.push(a[li],a[ri]); gs.push(a[li+1],a[ri+1]); bs.push(a[li+2],a[ri+2]); }
    function med(arr){ arr.sort(function(m,n){return m-n;}); return arr[Math.floor(arr.length/2)]; }
    var br=med(rs), bg=med(gs), bb=med(bs);
    for(var i=0;i<a.length;i+=4){
      var r=a[i], g=a[i+1], b=a[i+2], al=a[i+3]/255;
      var dr=r-br, dg=g-bg, db=b-bb;
      var dist=Math.sqrt(dr*dr+dg*dg+db*db)/441.67;
      var ink=Math.max(0,Math.min(1,(dist-0.07)/0.5));
      if(ink<=0){ a[i+3]=0; continue; }
      ink=Math.min(1,Math.pow(ink,0.85)*1.16);
      var cr=Math.round(166+70*ink), cg=Math.round(203+36*ink), cb=Math.round(224+22*ink);
      var mx=Math.max(r,g,b), mn=Math.min(r,g,b), sat=mx>0?(mx-mn)/mx:0;
      if(sat>0.24){
        cr=Math.min(248,Math.round(92+0.58*r)); cg=Math.min(248,Math.round(92+0.58*g)); cb=Math.min(248,Math.round(92+0.58*b));
      }
      a[i]=cr; a[i+1]=cg; a[i+2]=cb; a[i+3]=Math.round(Math.min(1,ink*1.05)*al*255);
    }
    x.putImageData(d,0,0);
    return c;
  }catch(err){ return null; }
}
function setProblemImage(img,dataUrl,name){
  st.image={img:img,dataUrl:dataUrl,name:name,w:img.naturalWidth,h:img.naturalHeight,layer:buildImageLayer(img)};
  st.showImage=false;
  syncImageUI();
}
function drawImageBg(w,h){
  var img=st.image.layer||st.image.img; if(!img) return;
  var iw=img.width, ih=img.height;
  var m=10, s=Math.min((w-2*m)/iw,(h-2*m)/ih), dw=iw*s, dh=ih*s, dx=(w-dw)/2, dy=(h-dh)/2;
  ctx.save();
  ctx.globalAlpha=st.imageOpacity; ctx.imageSmoothingEnabled=true; ctx.drawImage(img,dx,dy,dw,dh);
  ctx.globalAlpha=Math.min(.55,st.imageOpacity+.15); ctx.strokeStyle=V.line; ctx.lineWidth=1; ctx.setLineDash([5,4]); ctx.strokeRect(dx+.5,dy+.5,dw,dh);
  ctx.restore();
}
function drawImageBadge(w,h){
  if(!st.image||!st.showImage) return;
  chipLabel(ctx,'参考线稿 · '+Math.round(st.imageOpacity*100)+'%',w-8,h-8,V.muted,'right',{x:0,y:0,w:w,h:h},V.bg);
}
function draw(){
  if(!ctx||!cv) return;
  var size=T.fitCanvas?T.fitCanvas(cv):{w:cv.clientWidth,h:cv.clientHeight};
  if(!size||size.w<20||size.h<20) return;
  ctx.setTransform(Math.min(2,window.devicePixelRatio||1),0,0,Math.min(2,window.devicePixelRatio||1),0,0);
  ctx.clearRect(0,0,size.w,size.h);
  if(st.image&&st.showFbd===undefined) st.showFbd=true;
  if(st.image&&st.showImage){ ctx.save(); ctx.globalAlpha=.5; ctx.fillStyle=V.bg; ctx.fillRect(0,0,size.w,size.h); ctx.restore(); drawImageBg(size.w,size.h); }
  var layout=computeLayout(size.w,size.h);
  st.layout=layout; st.handles={f:null,block:null};
  var p=curParams(), A=getAnalysis();
  if(st.playing||!st.lastA) st.lastA=A;
  if(st.showFbd) drawFbdPanel(layout,A);
  drawHeader(layout,p,A);
  if(st.scenario==='incline') drawInclineScene(layout,p,A,st.sim);
  else if(st.scenario==='horizontal') drawHorizontalScene(layout,p,A,st.sim);
  else if(st.scenario==='conveyor') drawConveyorScene(layout,p,A,st.sim);
  else if(st.scenario==='inclineconveyor') drawInclineConveyorScene(layout,p,A,st.sim);
  else if(st.scenario==='slab') drawSlabScene(layout,p,A,st.sim);
  else if(st.scenario==='pulley') drawPulleyScene(layout,p,A,st.sim);
  else drawProjectileScene(layout,p,A,st.sim);
  drawImageBadge(size.w,size.h);
}
function evtPos(e){
  var r=cv.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
}
function nearF(p){
  var f=st.handles&&st.handles.f;
  return !!(f&&Math.hypot(p.x-f.x,p.y-f.y)<=17);
}
function nearBlock(p){
  var b=st.handles&&st.handles.block;
  return !!(b&&Math.hypot(p.x-b.x,p.y-b.y)<=30);
}
function setDragCursor(){
  if(!cv) return;
  cv.style.cursor=st.drag?'grabbing':(nearF(lastPointer)?'ew-resize':(nearBlock(lastPointer)?'move':'default'));
}
var lastPointer={x:-999,y:-999};
function bindCanvas(){
  if(!cv) return;
  cv.addEventListener('pointerdown',function(e){
    if(st.drag) return;
    var p=evtPos(e); lastPointer=p;
    if(nearF(p)){
      var f=st.handles.f;
      st.drag={type:'f',scenario:st.scenario,startF:curParams().F,dir:{x:f.dir.x,y:f.dir.y},sign:f.sign||1,startProj:p.x*f.dir.x+p.y*f.dir.y,fpx:f.fpx};
      st.playing=false;
      try{ cv.setPointerCapture(e.pointerId); }catch(_){}
      e.preventDefault(); cv.style.cursor='grabbing';
      return;
    }
    if(nearBlock(p) && (st.scenario==='incline'||st.scenario==='horizontal'||st.scenario==='conveyor'||st.scenario==='inclineconveyor'||st.scenario==='slab')){
      st.drag={type:'block',scenario:st.scenario};
      st.playing=false;
      try{ cv.setPointerCapture(e.pointerId); }catch(_){}
      e.preventDefault(); cv.style.cursor='grabbing';
    }
  });
  cv.addEventListener('pointermove',function(e){
    var p=evtPos(e); lastPointer=p;
    if(!st.drag){ setDragCursor(); return; }
    var d=st.drag;
    if(d.type==='f'){
      var proj=p.x*d.dir.x+p.y*d.dir.y;
      var val=d.startF+d.sign*(proj-d.startProj)/d.fpx;
      var rounded=Math.round(val*2)/2;
      var def=paramDef(st.scenario,'F');
      if(def){
        rounded=clamp(rounded,def.min,def.max);
        var old=curParams().F;
        if(Math.abs(rounded-old)>1e-6){
          st.params[st.scenario].F=rounded;
          syncControls(); updateDynamic(); draw();
          setMsg('拖动拉力 F：'+fmt(rounded,1)+' N（实时生效）','');
        }
      }
      return;
    }
    if(d.type==='block'){
      if(d.scenario==='incline' && st.geom && st.geom.type==='incline'){
        var gx=st.geom, dx=gx.bx-gx.tx, dy=gx.by-gx.ty, len2=dx*dx+dy*dy;
        var t=clamp(((p.x-gx.tx)*dx+(p.y-gx.ty)*dy)/len2,0.03,0.97);
        var pos=t*curParams().L;
        st.sim.pos=pos; st.sim.v=0; st.sim.t=0; st.sim.trail=[]; st.sim.ended=false; st.sim.reason='';
        updateDynamic(); draw();
        setMsg('已拖动物块到 s = '+fmt(pos,2)+' m（距斜面顶端）；速度清零，点击释放从此处开始。','');
      }else if(d.scenario==='horizontal' && st.geom && st.geom.type==='horizontal'){
        var g2=st.geom, x=clamp((p.x-g2.left)/g2.groundW,0.03,0.97)*curParams().L;
        st.sim.pos=x; st.sim.v=0; st.sim.t=0; st.sim.trail=[]; st.sim.ended=false; st.sim.reason='';
        updateDynamic(); draw();
        setMsg('已拖动物块到 x = '+fmt(x,2)+' m；速度清零，点击释放从此处开始。','');
      }else if(d.scenario==='conveyor' && st.geom && st.geom.type==='conveyor'){
        var g3=st.geom, pp=curParams();
        var x3=clamp(Math.round((p.x-g3.left)/g3.beltW*pp.L*2)/2,0,pp.L);
        pp.x0=x3;
        st.sim.pos=x3; st.sim.v=pp.v0; st.sim.t=0; st.sim.trail=[]; st.sim.ended=false; st.sim.reason='';
        syncControls(); updateDynamic(); draw();
        setMsg('已拖动物块到 x = '+fmt(x3,2)+' m（距左端）；时间与轨迹重置，速度恢复为 v₀，点击释放从此处开始。','');
      }else if(d.scenario==='inclineconveyor' && st.geom && st.geom.type==='inclineconveyor'){
        var g4=st.geom, pp4=curParams();
        var dx4=g4.tx-g4.bx, dy4=g4.ty-g4.by, l4=dx4*dx4+dy4*dy4;
        var t4=clamp(((p.x-g4.bx)*dx4+(p.y-g4.by)*dy4)/l4,0,1);
        var x4=clamp(Math.round(t4*pp4.L*2)/2,0,pp4.L);
        pp4.x0=x4;
        st.sim.pos=x4; st.sim.v=pp4.v0; st.sim.t=0; st.sim.trail=[]; st.sim.ended=false; st.sim.reason=''; st.sim.slip=0; st.sim.lastTrail=0;
        syncControls(); updateDynamic(); draw();
        setMsg('已拖动物块到 x = '+fmt(x4,2)+' m（距底端）；时间与轨迹重置，速度恢复为 v₀，点击释放从此处开始。','');
      }else if(d.scenario==='slab' && st.geom && st.geom.type==='slab'){
        var g5=st.geom, pp5=curParams();
        var x5=clamp(Math.round(((p.x-g5.bx)/g5.scale)*2)/2,0,pp5.L);
        pp5.x0=x5;
        st.sim.rel=x5; st.sim.xA=x5; st.sim.xB=0; st.sim.vA=pp5.v0; st.sim.vB=0; st.sim.v=pp5.v0; st.sim.t=0; st.sim.trail=[]; st.sim.ended=false; st.sim.reason=''; st.sim.slip=0; st.sim.lastTrail=0;
        syncControls(); updateDynamic(); draw();
        setMsg('已拖动上块 A 到 x = '+fmt(x5,2)+' m（距木板左端）；时间与轨迹重置，速度恢复为 v₀，点击释放从此处开始。','');
      }
    }
  });
  function endDrag(e){
    if(!st.drag) return;
    var d=st.drag; st.drag=null;
    try{ if(e&&cv.hasPointerCapture&&cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId); }catch(_){}
    if(d.type==='f'){
      setMsg('已拖动拉力箭头：F = '+fmt(curParams().F,1)+' N（实时生效）；点击「释放 / 播放」继续。','ok');
      flow('run');
    }else if(d.type==='block'){
      flow('analyze');
    }
    setDragCursor(); draw();
  }
  cv.addEventListener('pointerup',endDrag);
  cv.addEventListener('pointercancel',endDrag);
  cv.addEventListener('pointerleave',function(){ if(!st.drag){ lastPointer={x:-999,y:-999}; cv.style.cursor='default'; } });
  cv.addEventListener('wheel',function(e){
    e.preventDefault();
    var dir=e.deltaY>0?-1:1;
    st.fbdScale=clamp(Math.round((st.fbdScale+dir*0.1)*100)/100,0.85,1.6);
    if(!st.showFbd){ st.showFbd=true; if(elFbdToggle) elFbdToggle.checked=true; }
    st.zoomUntil=Date.now()+1400;
    draw(); updateHint();
    if(st.hintTimer) clearTimeout(st.hintTimer);
    st.hintTimer=setTimeout(updateHint,1500);
  },{passive:false});
  cv.addEventListener('dblclick',function(){
    st.fbdScale=1; st.zoomUntil=0; draw(); updateHint();
  });
}
function onShow(){
  if(!cv) return;
  st.lastTs=0;
  startLoop();
  draw();
}
function onHide(){
  stopLoop();
  if(cv) cv.style.cursor='default';
}
function setImageDataUrl(dataUrl,name){
  var img=new Image();
  img.onload=function(){
    setProblemImage(img,String(dataUrl),name||'题图');
    flow('import'); draw();
  };
  img.src=dataUrl;
}
function getStatePublic(){
  return {
    scenario:st.scenario,params:clone(curParams()),sim:st.sim?JSON.parse(JSON.stringify(st.sim)):null,playing:st.playing,ended:!!(st.sim&&st.sim.ended),speed:st.speed,
    fbdScale:st.fbdScale,showFbd:st.showFbd,showVec:st.showVec,image:st.image?{name:st.image.name,w:st.image.w,h:st.image.h}:null,showImage:st.showImage,imageOpacity:st.imageOpacity,
    title:st.title,parser:st.parser,visible:st.visible,layout:st.layout?{fbd:st.layout.fbd,scene:st.layout.scene,narrow:st.layout.narrow}:null
  };
}
var api={
  spec:SPEC,version:'1.0.0',
  scenarios:function(){ return Object.keys(SCENARIOS); },
  defaults:function(k){ return clone((SCENARIOS[k]||SCENARIOS[st.scenario]).defaults); },
  analyze:analyze,flightInfo:flightInfo,
  parseText:parseLocalText,validateProtocol:validateProtocol,importProtocol:importProtocol,exportProtocol:exportProtocol,applyProtocol:applyProtocol,
  command:runCommandText,aiPrompt:aiPrompt,getState:getStatePublic,getAnalysis:function(){ return getAnalysis(); },
  handles:function(){ return st.handles?JSON.parse(JSON.stringify(st.handles)):{f:null,block:null}; },
  layout:function(){ return st.layout?{fbd:st.layout.fbd,scene:st.layout.scene,narrow:st.layout.narrow}:null; },
  setScenario:setScenario,setParam:function(k,v){ return setParam(k,v,{silent:true}); },
  play:playSim,pause:pauseSim,reset:resetUISim,
  setSpeed:function(v){ st.speed=clamp(Number(v)||1,0.25,2); updateButtonState(); return st.speed; },
  onShow:onShow,onHide:onHide,draw:draw,parseInput:parseTextInput,
  saveNotebook:saveNotebook,exportCsv:exportCsv,history:storeGet,recent:renderRecent,
  openProtocol:openProtocol,setImage:setImageDataUrl
};
window.PhyProblem=api;
if(window.LabV2&&window.LabV2.registerModule) window.LabV2.registerModule('phy-problem',{title:'题图转模拟',api:api,order:25});
bindUi();
bindCanvas();
resetSim();
renderScenarioUI();
renderRecent();
syncImageUI();
updateDynamic();
setTimeout(registerInfo,0);
setTimeout(registerInfo,60);
var activeProbTab=document.querySelector('.subtab[data-phy="problem"].on');
if(activeProbTab && document.getElementById('phy-problem') && document.getElementById('phy-problem').style.display!=='none') onShow();
})();