(function(){
  'use strict';
  var BLOCKS=[
    {id:'purpose',label:'实验目的',en:'Purpose'},
    {id:'object',label:'实验对象',en:'Object'},
    {id:'equip',label:'器材药品',en:'Apparatus'},
    {id:'formula',label:'公式·方程式',en:'Formula'},
    {id:'essence',label:'实验本质',en:'Essence'},
    {id:'extension',label:'拓展延伸',en:'Extension'},
    {id:'points',label:'考点落点',en:'Exam Points'},
    {id:'traps',label:'易错提醒',en:'Pitfalls'}
  ];
  var BY_ID={};
  BLOCKS.forEach(function(b){BY_ID[b.id]=b;});

  var INFO={
    'phy:incline':{
      title:'斜面小车 · 探究加速度与力、质量的关系',book:'物理 · 必修第一册',ch:'牛顿运动定律',type:'探究实验',rtype:'力学实验（牛顿第二定律）',
      purpose:['探究质量一定时加速度与合外力的关系，以及合外力一定时加速度与质量的关系。','用打点计时器纸带与 v-t 图像判断匀变速直线运动，并求加速度 a。','理解斜面模型 a = g(sinθ − μcosθ) 的成立条件，验证质量 m 不影响加速度。'],
      object:['运动对象：沿斜面下滑的小车（质量 m）。','测量对象：纸带点迹、位移 x、时间 t、速度 v 与加速度 a。'],
      equip:['长木板（斜面）','小车','打点计时器','纸带与复写纸','刻度尺','钩码 / 天平','低压交流电源'],
      materials:['小车与纸带（忽略空气阻力影响）'],
      formulas:[
        {name:'牛顿第二定律（沿斜面方向）',expr:'mg·sinθ − μmg·cosθ = ma',note:'重力沿斜面向下的分力减去滑动摩擦力等于合力。'},
        {name:'下滑加速度',expr:'a = g(sinθ − μcosθ)（tanθ > μ）',note:'质量 m 在方程两边约去；tanθ ≤ μ 时小车保持静止。'},
        {name:'匀变速直线运动',expr:'v = v₀ + at；Δx = aT²；v̄ = x/t',note:'纸带每 0.1 s 取一个计数点，可用逐差法或 v-t 图像斜率求 a。'}
      ],
      essence:'把重力沿斜面和垂直斜面分解：沿斜面合力 F合 = mg·sinθ − μmg·cosθ，由牛顿第二定律得 a = g(sinθ − μcosθ)。方程中质量 m 被约去，所以同一斜面上不同质量的小车加速度相同（忽略阻力变化）；纸带点距反映位移随时间变化，可判断匀变速并求加速度。',
      extension:['平衡摩擦力：不挂钩码，垫高木板一端使小车拖着纸带匀速下滑；tanθ = μ，改变小车质量不需要重新平衡。','若平衡过度，v-t 图线在纵轴有正截距（a 偏大）；平衡不足，图线在横轴有正截距（需要足够拉力才开始加速）。','图像法：v-t 图线斜率 = 加速度；图线与纵轴交点 = 初速度；逐差法可减小偶然误差。','拓展：若斜面光滑（μ=0），a = g·sinθ；若考虑阻力随速度变化，则公式不再严格成立。'],
      points:['打点计时器使用 4～6 V 低压交流电源，先接通电源再释放小车。','计数点周期 T = 0.1 s（每 5 个 0.02 s 间隔取一点），用 Δx = aT² 或逐差法求 a。','v-t 图像斜率表示加速度；图线是否为直线判断是否匀变速。','条件 tanθ > μ 时小车才下滑；静摩擦平衡时 a = 0。','控制变量法：探究 a 与 F 关系时保持 m 不变，探究 a 与 m 关系时保持 F 不变。'],
      traps:['把 sinθ − μcosθ 写成 sinθ − μ，漏掉 cosθ。','误以为小车质量越大加速度越大（公式中 m 约去）。','先释放小车再接通打点计时器电源，纸带起点记录不全。','纸带测量忘记换算单位或把总长当某段位移。','未平衡摩擦力或平衡过度，导致图像截距异常。']
    },
    'phy:spring':{
      title:'探究弹簧弹力与形变量的关系',book:'物理 · 必修第一册',ch:'相互作用 · 弹力',type:'探究实验',rtype:'力学实验（胡克定律）',
      purpose:['探究弹簧弹力 F 与伸长量 x 的关系，验证胡克定律 F = kx。','学习用 F-x 图像处理实验数据，并由图线斜率求出劲度系数 k。','理解弹性限度、伸长量与总长的区别，掌握竖直悬挂的读数规范。'],
      object:['研究对象：竖直悬挂的弹簧（在弹性限度内）。','测量对象：弹簧伸长量 x、钩码重力 F = mg、劲度系数 k。'],
      equip:['铁架台','弹簧','钩码（每个 50 g）','刻度尺','指针','坐标纸 / 坐标格'],
      materials:['弹簧（满足弹性限度）','钩码若干'],
      formulas:[
        {name:'胡克定律',expr:'F = kx（x = Δl = l − l₀）',note:'x 是伸长量，不是弹簧总长；条件：在弹性限度内。'},
        {name:'钩码重力（弹力）',expr:'F = mg（g ≈ 9.8 m/s²）',note:'每个 50 g 钩码重力约 0.49 N。'},
        {name:'劲度系数（图像斜率）',expr:'k = ΔF / Δx，单位 N/m',note:'F-x 图线为过原点的直线，斜率即 k。'}
      ],
      essence:'弹簧在弹性限度内发生弹性形变，弹力大小与伸长量成正比（胡克定律）。竖直悬挂静止时弹力等于钩码重力，F-x 图线的斜率就是劲度系数；弹簧自重带来的固定零点偏移不影响斜率，但测原长和读数时需注意规范。',
      extension:['弹簧串联（劲度系数 k₁、k₂）：1/k = 1/k₁ + 1/k₂（理想弹簧）；并联：k = k₁ + k₂。','弹簧自重会使竖直悬挂时原长测量略有偏差；可用“挂重后减原长”或 F-x 图像法减小系统误差。','超过弹性限度后弹簧发生塑性形变，F-x 图线不再是过原点直线，胡克定律不再适用。','读数时视线与指针齐平，刻度尺与弹簧平行；待弹簧静止后再读数，避免手扶造成拉力偏差。'],
      points:['弹簧竖直悬挂、静止读数；x 是伸长量 Δl = l − l₀，不是总长。','F-x 图线过原点，斜率表示劲度系数 k，单位 N/m。','每个钩码 50 g，F = mg ≈ 0.49 N；取 g = 9.8 m/s²。','弹性限度内成立；超过限度发生塑性形变。','控制变量法：改变钩码个数测多组 F、x，作图线求 k。'],
      traps:['把弹簧总长 l 当作伸长量 x，未减原长 l₀。','读数时视线未与指针齐平或刻度尺未与弹簧平行。','挂钩码后未等弹簧静止就读数，或手扶弹簧影响拉力。','超过弹性限度继续加挂，图线弯曲。','把 F-x 图线斜率单位写成 N 或 m（应为 N/m）。']
    },
    'phy:projectile':{
      title:'探究平抛运动的特点',book:'物理 · 必修第二册',ch:'抛体运动',type:'探究实验',rtype:'力学实验（运动的合成与分解）',
      purpose:['探究平抛运动在水平方向和竖直方向的分运动规律，描绘平抛运动的轨迹。','理解平抛运动是水平匀速直线运动与竖直自由落体运动的合成。','学会用轨迹方程、频闪点 Δy = gT² 及速度分解处理数据。'],
      object:['运动对象：从斜槽末端水平抛出的小球。','测量对象：水平位移 x、竖直位移 y、初速度 v₀、频闪时间间隔 T 与瞬时速度。'],
      equip:['斜槽轨道','钢球','重垂线','坐标纸 / 白纸','刻度尺','频闪照相或描迹装置','铁架台'],
      materials:['钢球（视为质点，忽略空气阻力）'],
      formulas:[
        {name:'水平方向（匀速）',expr:'x = v₀t；vₓ = v₀',note:'水平方向不受力，做匀速直线运动。'},
        {name:'竖直方向（自由落体）',expr:'y = ½gt²；v_y = gt',note:'竖直方向只受重力，初速度为 0。'},
        {name:'轨迹方程',expr:'y = g x² / (2v₀²)',note:'消去 t 得抛物线；v₀ 越大，抛物线越平缓。'},
        {name:'频闪点与速度分解',expr:'Δy = gT²；v = √(v₀² + v_y²)；tanα = v_y / v₀',note:'相邻频闪点水平间距相等；竖直间距差恒定。'}
      ],
      essence:'平抛运动的水平分运动与竖直分运动彼此独立、同时进行：水平方向不受力做匀速直线运动，竖直方向只受重力做自由落体运动；两者通过时间 t 联系，消去 t 得到抛物线轨迹。频闪点用于验证水平匀速与竖直匀加速，速度分解用于求任意时刻速度大小和方向。',
      extension:['斜槽末端切线必须水平，保证初速度沿水平方向；每次从斜槽同一位置由静止释放，保证 v₀ 相同。','轨迹原点应取小球在斜槽末端时球心的投影位置，不能把斜槽末端直接当坐标原点忽略小球半径。','频闪照片中：水平间距相等说明水平匀速；竖直相邻位移差 Δy = gT² 可求重力加速度或判断匀变速。','误差来源：斜槽末端不水平、每次释放位置不同、空气阻力和小球体积不可忽略、坐标纸与重垂线未对齐。','拓展：斜抛运动可分解为水平匀速和竖直竖直上抛；平抛时间只由下落高度决定 t = √(2h/g)。'],
      points:['斜槽末端切线水平；小球每次从同一位置由静止释放。','水平方向 x = v₀t；竖直方向 y = ½gt²；轨迹为抛物线 y = gx²/(2v₀²)。','频闪点水平间距相等验证水平匀速；竖直方向 Δy = gT² 恒定验证匀加速。','任意点速度 v = √(v₀² + (gt)²)，方向 tanα = gt/v₀。','平抛运动时间由高度决定，水平射程 x = v₀√(2h/g)。'],
      traps:['每次从不同高度或位置释放小球，导致初速度 v₀ 不同。','斜槽末端未调水平，小球初速度不沿水平方向。','把斜槽末端位置当作坐标原点，忽略小球半径导致轨迹方程偏移。','把频闪时间间隔 T 当成 0.1 s 或混淆计数点与打点。','把某点速度方向当成位移方向（tanα = v_y/v₀，不是 y/x）。']
    },
    'phy:circuit':{
      title:'电路 · 欧姆定律（串联 / 并联）',book:'物理 · 必修第三册',ch:'电路及其应用 · 欧姆定律',type:'学生实验',rtype:'电学实验（电路规律探究）',
      purpose:['探究电流与电压、电阻的关系（欧姆定律），掌握串并联电路规律与电表使用。','学会连接电路、读取电表示数并用控制变量法归纳规律。','理解电源内阻对路端电压的影响，区分理想电源与实际电源。'],
      object:['研究对象：电源、定值电阻 R₁ / R₂ 组成的串联或并联电路。','测量对象：电流 I、电压 U、电阻 R、路端电压 U路 与电源内阻 r。'],
      equip:['直流电源（含可调内阻 r）','开关 S','定值电阻 R₁、R₂','电流表 A','电压表 V','导线若干'],
      materials:['直流电源（1.5～6 V）','定值电阻（5～30 Ω）'],
      formulas:[
        {name:'欧姆定律（纯电阻电路）',expr:'I = U / R',note:'电阻一定时 I 与 U 成正比；电压一定时 I 与 R 成反比。'},
        {name:'串联电路',expr:'I = I₁ = I₂；U = U₁ + U₂；R总 = R₁ + R₂',note:'串联只有一条电流路径，电压按电阻正比分担。'},
        {name:'并联电路',expr:'U = U₁ = U₂；I = I₁ + I₂；1/R总 = 1/R₁ + 1/R₂',note:'并联总电阻小于任一支路电阻，电流按电阻反比分配。'},
        {name:'闭合电路欧姆定律',expr:'I = E / (R外 + r)；U路 = E − I·r',note:'r = 0 时 U路 = E（理想电源）；内阻使路端电压随电流增大而降低。'}
      ],
      essence:'电压是使自由电荷定向移动形成电流的原因；在电阻一定时电流与电压成正比，在电压一定时电流与电阻成反比，即 I = U/R。串联电路只有一条电流路径，电压按电阻正比分担；并联电路各支路两端电压相同，电流按电阻反比分配；电源内阻分去一部分电压，使路端电压随电流增大而下降。',
      extension:['电流表串联在干路测电流，电压表并联在被测电阻两端；电流表不能直接接到电源两极。','连接电路、改接电路时开关必须断开；闭合开关前检查量程与正负接线柱。','滑动变阻器在实验中可用来改变电流/电压（限流或分压）并起保护电路作用。','测量电源电动势与内阻：改变外电阻测多组 U、I，作 U-I 图像，纵截距为 E，斜率绝对值为 r。','误差分析：电流表外接/内接引起电压表分流或电流表分压；理想电表假设下忽略电表内阻。'],
      points:['欧姆定律：I = U/R（纯电阻电路），I 与 U 成正比、与 R 成反比。','串联：I 处处相等，U总 = U₁ + U₂，R总 = R₁ + R₂，U₁:U₂ = R₁:R₂。','并联：U 处处相等，I总 = I₁ + I₂，1/R总 = 1/R₁ + 1/R₂，I₁:I₂ = R₂:R₁。','电流表串联、电压表并联；连接电路开关必须断开。','闭合电路：I = E/(R外+r)，U路 = E − I·r；内阻越大，路端电压随电流下降越明显。'],
      traps:['把电流表并联在待测电阻两端（会造成短路）。','把电压表串联在电路中（电路几乎断路，测的是电源电压）。','计算并联总电阻直接相加（应为倒数之和）。','连接电路时开关闭合或电表正负接线柱接反。','忽略电源内阻，或认为路端电压总等于电动势。']
    },
    'chem:bench':{
      title:'溶液台 · 混合与现象',book:'化学 · 必修第一册',ch:'离子反应与典型反应',type:'交互实验',rtype:'复分解反应 / 中和反应',
      purpose:['通过混合不同试剂，观察复分解反应与中和反应的现象。','学会根据现象书写离子方程式、判断反应类型与主要微粒。','区分化学反应与物理变化（如 CuSO₄ 溶液稀释）。'],
      object:['反应对象：溶液中的离子（H⁺、OH⁻、Cu²⁺、CO₃²⁻、Ca²⁺ 等）及生成物。','观察对象：沉淀、气泡、颜色变化、温度变化与主要微粒。'],
      equip:['烧杯','量筒','胶头滴管','玻璃棒','试管','酒精灯'],
      materials:['稀盐酸 HCl','NaOH 溶液','Na₂CO₃ 溶液','CuSO₄ 溶液','CaCl₂ 溶液','NaCl 溶液','蒸馏水'],
      formulas:[
        {name:'盐酸与碳酸钠（复分解）',expr:'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑',note:'离子方程式：CO₃²⁻ + 2H⁺ → H₂O + CO₂↑。'},
        {name:'硫酸铜与氢氧化钠（复分解）',expr:'CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄',note:'蓝色絮状沉淀为 Cu(OH)₂；离子方程式：Cu²⁺ + 2OH⁻ → Cu(OH)₂↓。'},
        {name:'盐酸与氢氧化钠（中和）',expr:'HCl + NaOH → NaCl + H₂O',note:'离子方程式：H⁺ + OH⁻ → H₂O，反应放热使溶液温度升高。'},
        {name:'氯化钙与碳酸钠（复分解）',expr:'CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl',note:'白色沉淀为 CaCO₃；离子方程式：Ca²⁺ + CO₃²⁻ → CaCO₃↓。'}
      ],
      essence:'溶液中离子结合生成沉淀、气体或水，使离子浓度减小，复分解反应得以发生；中和反应的本质是 H⁺ + OH⁻ → H₂O 并放热。现象是判断反应的证据：气泡对应气体（CO₂），蓝色絮状沉淀对应 Cu(OH)₂，白色沉淀对应 CaCO₃，温度升高对应中和放热；溶液颜色变浅不一定是化学反应。',
      extension:['离子方程式书写：强酸、强碱、可溶性盐拆成离子；沉淀、气体、水保留化学式；未参加反应的离子不写入。','量筒读数：平视凹液面最低处；仰视读数偏小、俯视读数偏大；本台只做定性演示，不计算限量和产率。','CuSO₄ 溶液加水稀释：蓝色变浅，属于物理变化（溶液组成比例不变，粒子种类不变）。','复分解反应发生条件：生成沉淀、气体或水（弱电解质）之一；若三者都不生成则不能发生。','实验安全：酸和碱有腐蚀性，取用时注意防护；剩余试剂不能随意混合或倒回原瓶。'],
      points:['离子方程式书写：强电解质拆成离子，沉淀/气体/水保留化学式。','现象与离子对应：气泡→CO₂；蓝色絮状沉淀→Cu(OH)₂；白色沉淀→CaCO₃；温度升高→中和放热。','中和反应：HCl + NaOH → NaCl + H₂O，离子方程式 H⁺ + OH⁻ → H₂O。','CuSO₄ 溶液稀释：蓝色变浅，属于物理变化。','复分解反应发生条件：生成沉淀、气体或水之一。'],
      traps:['把 CuSO₄ 稀释误判为化学反应。','写离子方程式时把 Cu(OH)₂、CaCO₃ 拆成离子。','忽略“溶液颜色变浅”不等于发生反应。','把 Na₂CO₃ 与 HCl 的离子方程式系数写错（应为 CO₃²⁻ + 2H⁺）。','忘记沉淀符号 ↓ 或气体符号 ↑。']
    },
    'chem:co2':{
      title:'实验室制取 CO₂',book:'化学 · 必修第一册',ch:'常见气体的实验室制法',type:'交互实验',rtype:'复分解反应',
      purpose:['实验室制取并检验 CO₂，掌握固液不加热型发生装置与向上排空气法。','学会根据气体密度、溶解性选择收集方法与验满、检验操作。','理解长颈漏斗液封、导管位置等装置细节。'],
      object:['反应对象：大理石（CaCO₃）与稀盐酸（HCl）。','观察对象：气泡、集气瓶内气体、燃着木条与澄清石灰水现象。'],
      equip:['锥形瓶','长颈漏斗','双孔橡皮塞','导管','集气瓶','燃着木条'],
      materials:['大理石（CaCO₃）','稀盐酸','澄清石灰水'],
      formulas:[
        {name:'实验室制取 CO₂',expr:'CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑',note:'复分解反应：碳酸盐与酸反应生成 CO₂。'},
        {name:'检验 CO₂',expr:'CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O',note:'通入澄清石灰水，变浑浊即证明 CO₂（检验）。'},
        {name:'CO₂ 与水反应',expr:'CO₂ + H₂O ⇌ H₂CO₃',note:'CO₂ 能溶于水且与水反应，所以不能用排水法收集。'}
      ],
      essence:'大理石（CaCO₃）与稀盐酸反应生成 CO₂，速率适中便于控制；CO₂ 密度比空气大且能溶于水并与水反应，故只能用向上排空气法收集，导管伸到集气瓶底部把空气从上方排尽；燃着木条放在瓶口验满，通入澄清石灰水变浑浊检验。',
      extension:['不用稀硫酸：生成微溶的 CaSO₄ 覆盖在大理石表面，阻止反应继续进行。','不用碳酸钠粉末：反应过快，不便于控制。','长颈漏斗下端必须伸入液面以下形成液封，防止气体从漏斗口逸出；若用分液漏斗可控制滴加速度。','验满：燃着木条放在瓶口熄灭即满；检验：通入澄清石灰水变浑浊，两者不可混淆。','拓展：检验 CO₂ 用澄清石灰水，验满用燃着木条放瓶口；不能用燃着木条伸入瓶内验满。'],
      points:['反应原理：CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑。','发生装置：固液不加热型，长颈漏斗下端液封。','收集方法：向上排空气法，导管伸到集气瓶底部。','验满：燃着木条放瓶口；检验：通入澄清石灰水。','不用稀硫酸、不用碳酸钠粉末的原因。'],
      traps:['长颈漏斗下端未伸入液面下，气体从漏斗口逸出。','用向下排空气法或排水法收集 CO₂。','把燃着木条伸入瓶内验满（应放在瓶口）。','用稀硫酸代替稀盐酸，反应很快停止。','混淆验满（瓶口燃着木条）与检验（澄清石灰水）。']
    },
    'chem:prep':{
      title:'配制一定物质的量浓度溶液',book:'化学 · 必修第一册',ch:'物质的量浓度',type:'学生实验',rtype:'定量实验（溶液配制）',
      purpose:['练习配制一定物质的量浓度溶液，掌握计算、称量、溶解、转移、定容等操作。','理解物质的量浓度概念，学会由 n = cV、m = nM 计算所需溶质质量。','掌握容量瓶使用规范、定容读数与误差分析方法。'],
      object:['配制对象：100 mL 1.00 mol/L NaCl 溶液。','测量对象：溶质质量 m、溶液体积 V、物质的量浓度 c。'],
      equip:['电子天平','烧杯','玻璃棒','100 mL 容量瓶','胶头滴管','蒸馏水洗瓶'],
      materials:['NaCl 固体','蒸馏水'],
      formulas:[
        {name:'物质的量浓度',expr:'c = n / V',note:'V 是溶液体积（不是水的体积），单位 L。'},
        {name:'溶质物质的量与质量',expr:'n = cV；m = nM',note:'配 100 mL 1.00 mol/L NaCl：n = 0.100 mol，m = 5.85 g（M = 58.5 g/mol）。'},
        {name:'稀释定律',expr:'c₁V₁ = c₂V₂',note:'稀释前后溶质的物质的量不变。'}
      ],
      essence:'物质的量浓度表示单位体积溶液中所含溶质的物质的量。配制时先按 c = n/V 计算所需溶质质量并准确称量，在烧杯中溶解并用玻璃棒引流转移至容量瓶，洗涤烧杯和玻璃棒 2～3 次并将洗涤液全部转入容量瓶，最后定容到刻度线并摇匀。容量瓶只有一条刻度线，定容体积准确是配得目标浓度的关键。',
      extension:['容量瓶规格选择“大而近”：配制 100 mL 选 100 mL，不能选 250 mL；使用前必须检漏。','不能在容量瓶中直接溶解固体（放热、体积不准）；转移时玻璃棒下端靠在刻度线以下引流。','定容时平视刻度线，胶头滴管滴加至凹液面最低处与刻度线相切；仰视 V 偏大 c 偏低，俯视 V 偏小 c 偏高。','误差分析：未洗涤烧杯和玻璃棒 → 溶质减少 c 偏低；定容加水超过刻度线 → V 偏大 c 偏低（需重配）；摇匀后液面略低于刻度线属正常现象。','容量瓶不能长期贮存溶液，也不能加热或作为反应容器。'],
      points:['计算公式：n = cV，m = nM；100 mL 1.00 mol/L NaCl 需 5.85 g NaCl。','容量瓶使用前检漏；规格“大而近”；不能直接溶解固体。','转移用玻璃棒引流，烧杯和玻璃棒洗涤 2～3 次并转入容量瓶。','定容：加水至接近刻度线 1～2 cm 时改用胶头滴管，平视凹液面最低处与刻度线相切。','误差分析：仰视 c 偏低、俯视 c 偏高；未洗涤 c 偏低；摇匀后液面略低不影响浓度。'],
      traps:['把溶剂水的体积当作溶液体积（c = n/V 中 V 是溶液体积）。','在容量瓶中直接溶解 NaCl 固体。','未洗涤烧杯和玻璃棒，导致溶质损失、c 偏低。','定容加水超过刻度线后用滴管吸出（应重新配制）。','仰视/俯视判断错误：仰视读数偏小但实际体积偏大，c 偏低。']
    },
    'chem:titration':{
      title:'强酸与强碱的中和滴定',book:'化学 · 选择性必修第一册',ch:'水溶液中的离子反应与平衡',type:'定量实验',rtype:'酸碱中和滴定',
      purpose:['练习中和滴定操作，掌握滴定管使用、读数与终点判断。','测定未知 NaOH 溶液的物质的量浓度，理解中和反应的定量关系。','学会绘制/分析滴定曲线，进行误差分析。'],
      object:['滴定对象：20.00 mL 未知浓度 NaOH 溶液（含 2 滴酚酞）。','滴定剂：0.1000 mol/L HCl 标准溶液。'],
      equip:['酸式滴定管','碱式滴定管','锥形瓶','铁架台·滴定管夹','洗瓶','读数记录表'],
      materials:['0.1000 mol/L HCl 标准液','未知浓度 NaOH 溶液','酚酞指示剂','蒸馏水'],
      formulas:[
        {name:'中和反应',expr:'HCl + NaOH → NaCl + H₂O',note:'离子方程式：H⁺ + OH⁻ → H₂O。'},
        {name:'中和滴定计算',expr:'c(NaOH) = c(HCl)·V(HCl) / V(NaOH)',note:'恰好中和时 n(H⁺) = n(OH⁻)；V(NaOH) = 20.00 mL。'},
        {name:'物质的量计算',expr:'n(HCl) = c(HCl)·V(HCl)',note:'滴定管读数精确到 0.01 mL，初读数记 0.00 mL。'}
      ],
      essence:'酸碱中和反应的实质是 H⁺ 与 OH⁻ 结合生成水；用已知浓度的标准酸滴定未知浓度的碱，当二者恰好完全反应时 n(H⁺) = n(OH⁻)，由消耗的标准酸体积和待测碱体积求出碱的浓度。指示剂在终点附近颜色突变，用颜色变化判断恰好反应（滴定终点）。',
      extension:['酸式滴定管盛酸性、氧化性溶液（如 HCl、KMnO₄）；碱溶液用碱式滴定管（橡皮管+玻璃球）。','滴定管使用前用待装液润洗 2～3 次；锥形瓶只用水洗净，不能用待测液润洗。','读数：平视凹液面最低处，精确到 0.01 mL；俯视读数偏小、仰视读数偏大。','终点判断：滴入最后半滴标准液，红色恰好褪去且 30 s 内不恢复；半滴操作：液滴悬而未落，用锥形瓶内壁靠下。','误差分析：酸式滴定管未润洗 → V(HCl) 偏大 → c(NaOH) 偏大；锥形瓶待测液润洗 → 消耗 V(HCl) 偏大 → c(NaOH) 偏大。'],
      points:['中和反应：HCl + NaOH → NaCl + H₂O；n(H⁺) = n(OH⁻)。','滴定管用待装液润洗，锥形瓶不能润洗。','读数精确到 0.01 mL，视线与凹液面最低处相平。','终点：红色恰好褪去且半分钟内不恢复；半滴操作规范。','计算：c(NaOH) = c(HCl)·V(HCl)/20.00 mL；误差由 V(HCl) 偏差判断。'],
      traps:['用待测 NaOH 溶液润洗锥形瓶，导致待测溶质增多、消耗 HCl 体积偏大。','酸式滴定管未用 HCl 标准液润洗，标准液被稀释、消耗体积偏大。','读数时俯视或仰视，滴定管读数未记到 0.01 mL。','把终点当成颜色完全消失很久或颜色变浅就停止滴定。','计算公式中体积单位未统一或把 20.00 mL 当作 20 L。']
    },
    'chem:balance':{
      title:'化学方程式的配平 · 天平法',book:'化学 · 全高中',ch:'质量守恒定律与化学方程式',type:'交互工具',rtype:'化学方程式配平（质量守恒）',
      purpose:['用天平模型理解质量守恒定律，练习化学方程式配平。','掌握最小公倍数法、奇数配偶法、观察法与化合价升降法。','通过原子计数卡自检，确保系数为最简整数比。'],
      object:['配平对象：化学方程式左右两边的化学式、元素原子与系数。','观察对象：天平左右盘相对质量、原子计数卡与方程式。'],
      equip:['托盘天平','砝码盒','分子模型','原子计数卡','方程式卡片','记录表'],
      materials:['H₂','O₂','Fe','Al','N₂','CH₄','Fe₂O₃','CO'],
      formulas:[
        {name:'氢气燃烧',expr:'2H₂ + O₂ → 2H₂O',note:'O 原子最小公倍数法；H 原子数守恒。'},
        {name:'铁在氧气中燃烧',expr:'3Fe + 2O₂ → Fe₃O₄',note:'Fe₃O₄ 含 3 个 Fe、4 个 O。'},
        {name:'合成氨',expr:'N₂ + 3H₂ ⇌ 2NH₃',note:'NH₃ 中 H 为奇数，先配 2NH₃ 再配 H₂。'},
        {name:'甲烷完全燃烧',expr:'CH₄ + 2O₂ → CO₂ + 2H₂O',note:'先把 H 配成 2H₂O，再数 O 配 O₂。'},
        {name:'铝在氧气中燃烧',expr:'4Al + 3O₂ → 2Al₂O₃',note:'O 的最小公倍数为 6。'},
        {name:'工业炼铁',expr:'Fe₂O₃ + 3CO → 2Fe + 3CO₂',note:'每个 CO 夺 1 个 O 变 CO₂；观察法配平。'}
      ],
      essence:'化学反应的实质是原子重新组合，反应前后原子的种类、数目、质量都不变（质量守恒定律）。配平就是让左右两边每种元素的原子个数相等，并使系数化为最简整数比；天平平衡是质量守恒的直观模型。只能改化学式前面的系数，不能改右下角的角标。',
      extension:['配平顺序：先复杂物质、后简单物质；先金属、后非金属；先 H/O 后其他；最后检查并约分。','待定系数法：设未知系数，按元素原子守恒列方程求解。','氧化还原反应可用化合价升降法（得失电子守恒）配平，并用观察法/最小公倍数法辅助。','检查四步：元素种类是否守恒 → 各元素原子个数是否相等 → 系数是否最简整数比 → 沉淀↓、气体↑和反应条件是否补齐。'],
      points:['配平依据：质量守恒定律——反应前后元素种类不变、各元素原子个数相等。','方法：最小公倍数法（O、H）、奇数配偶法（CH₄ 燃烧）、观察法（Fe₂O₃ + CO）、化合价升降法（氧化还原）。','只能改化学式前的系数，不能改右下角角标；系数要化为最简整数比。','检查：元素种类 → 各原子个数 → 系数互质 → 沉淀↓/气体↑/条件。'],
      traps:['H₂ + O₂ → H₂O 漏配 H₂O 前的 2（或写成 H₂ + O₂ → H₂O₂）。','Fe + O₂ → Fe₃O₄ 把 Fe 配成 2、O₂ 配成 2。','系数写成 4、2、4 未约成最简整数比 2、1、2。','把 CH₄ 燃烧的 O₂ 系数算成 3（应为 2，O 原子总数 4）。','改动化学式右下角角标或漏写沉淀/气体符号。']
    },
    'chem:limit':{
      title:'探究限量反应物与过量计算',book:'化学 · 必修第一册',ch:'物质的量 · 化学方程式计算',type:'定量探究实验',rtype:'复分解 / 置换 / 化合反应（定量）',
      purpose:['通过限量反应物实验理解化学方程式计算的计量关系。','学会判断限量反应物、过量反应物并计算生成物与剩余量。','用质量守恒和粒子示意核对化学计量关系。'],
      object:['研究对象：按化学计量数之比反应的反应物 A、B 与生成物。','测量对象：投料物质的量 n、限量反应物、生成物质量 m 或标况气体体积 V、剩余量。'],
      equip:['电子天平','烧杯','量筒','胶头滴管','试剂瓶 A / B','粒子模型','数据记录卡'],
      materials:['铁 Fe 与 CuSO₄ 溶液','Na₂CO₃ 与稀盐酸','H₂ 与 O₂','铝 Al 与稀盐酸'],
      formulas:[
        {name:'铁与硫酸铜溶液',expr:'Fe + CuSO₄ → FeSO₄ + Cu',note:'n(Fe):n(CuSO₄)=1:1；蓝色变浅绿并析出红色铜。'},
        {name:'碳酸钠与盐酸',expr:'Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑',note:'n(Na₂CO₃):n(HCl)=1:2；产生 CO₂ 气泡。'},
        {name:'氢气在氧气中燃烧',expr:'2H₂ + O₂ → 2H₂O',note:'n(H₂):n(O₂)=2:1；点燃生成水。'},
        {name:'铝与稀盐酸',expr:'2Al + 6HCl → 2AlCl₃ + 3H₂↑',note:'n(Al):n(HCl)=1:3；产生 H₂ 气泡。'},
        {name:'限量判断与生成量',expr:'比较 n(A)/ν(A) 与 n(B)/ν(B)；n(产物)=ν(产物)×最小比值',note:'比值较小者先耗尽，是限量反应物；生成物由限量反应物决定。'},
        {name:'质量、气体体积与守恒',expr:'m = nM；V = n·Vm（标况 22.4 L/mol）；m投料总=m生成物+m剩余物',note:'Vm 只适用于标准状况下的气体。'}
      ],
      essence:'化学反应按化学方程式系数比消耗反应物，系数比就是物质的量之比。当投料比与系数比不一致时，先比较 n(A)/ν(A) 与 n(B)/ν(B)，比值较小者先耗尽（限量反应物），反应进度由限量反应物决定，另一种反应物必然剩余；生成物与剩余量都据此计算，反应前后总质量守恒。',
      extension:['恰好完全反应：n(A)/ν(A) = n(B)/ν(B)，两种反应物都无剩余。','质量守恒校验：反应前投料总质量 = 生成物总质量 + 剩余物总质量。','同温同压下气体体积之比 = 物质的量之比 = 计量数之比。','化学计量数之比 = 物质的量之比 = 微粒个数之比；不能直接比较质量或体积（非气体）。','常见误差：把过量反应物的量代入生成物计算；对液体水误用 22.4 L/mol；忽略体积/质量单位换算。'],
      points:['判断限量反应物：比较 n(A)/ν(A) 与 n(B)/ν(B)，比值较小者先耗尽。','生成物物质的量 = 最小比值 × 生成物化学计量数；质量 m = n·M；标况气体 V = n × 22.4 L/mol。','剩余量 = 投料量 − 消耗量；只有过量反应物会剩余，限量反应物完全反应。','化学计量数之比 = 物质的量之比 = 微粒个数之比（同温同压下气体体积比）。','质量守恒校验：反应前投料总质量 = 生成物总质量 + 剩余物总质量。'],
      traps:['直接比较两种反应物的物质的量大小，不除以各自化学计量数。','用过量反应物的量计算生成物（应按限量反应物计算）。','对液体水误用 22.4 L/mol（气体摩尔体积只适用于标准状况下的气体）。','忽略剩余物判断：反应后剩余的是过量反应物，不是限量反应物。','把质量与物质的量混用，忘记 m = n·M 换算。']
    },
    'bio:microscope':{
      title:'用高倍显微镜观察多种细胞',book:'生物 · 必修1 分子与细胞',ch:'细胞是生命活动的基本单位 · 显微观察',type:'探究·实践',rtype:'显微观察（生物实验）',
      purpose:['练习使用高倍显微镜，学会低倍镜到高倍镜的规范操作。','观察多种细胞，说明细胞是生物体结构和功能的基本单位。','理解显微镜成像特点、放大倍数与视野细胞数目的换算。'],
      object:['观察对象：洋葱鳞片叶表皮细胞装片（或多种细胞装片）。','观察载体：显微镜圆形视野中的细胞、细胞壁、细胞核等结构。'],
      equip:['光学显微镜','目镜 10×','物镜 10× / 40×','载玻片与盖玻片','滴管','吸水纸','擦镜纸','纱布'],
      materials:['洋葱鳞片叶表皮','碘液（或甲紫溶液）','清水'],
      formulas:[
        {name:'放大倍数',expr:'放大倍数 = 目镜放大倍数 × 物镜放大倍数',note:'放大倍数指长度或宽度的放大倍数，不是面积或体积。'},
        {name:'单行细胞数目换算',expr:'高倍镜细胞数 = 低倍镜细胞数 ÷ 放大倍数比',note:'如 100× → 400×，单行细胞数 ÷4。'},
        {name:'充满视野细胞数目换算',expr:'高倍镜细胞数 = 低倍镜细胞数 ÷ 放大倍数比²',note:'如 100× → 400×，充满视野细胞数 ÷16。'}
      ],
      essence:'显微镜的物镜成倒立放大的实像，经目镜再放大成倒立放大的虚像，最终看到上下左右均颠倒的倒像（物像偏哪，装片向哪移）。放大倍数越大，视野范围越小、视野越暗、细胞越大越少；换高倍镜前必须先在低倍镜下把目标移到视野中央，高倍镜下只能使用细准焦螺旋。',
      extension:['目镜没有螺纹，目镜越长放大倍数越小；物镜有螺纹，物镜越长放大倍数越大。','换物镜要转动转换器，不能直接掰物镜；听到“咔”声表示镜头到位。','高倍镜视野较暗，可换大光圈或凹面镜调亮；低倍镜用粗准焦+细准焦，高倍镜只能用细准焦。','污点位置判断：转动目镜污点动→在目镜；移动装片污点动→在装片；换物镜污点动→在物镜。','拓展：显微镜下看到的像是倒像；细胞质流动方向与实际方向相同（环流方向判断）。'],
      points:['放大倍数 = 目镜 × 物镜；目镜越长倍数越小，物镜越长倍数越大。','显微镜成倒像：物像偏哪，装片向哪移；换高倍镜前先低倍镜把目标移到视野中央。','低倍镜用粗准焦+细准焦；高倍镜只能用细准焦螺旋。','高倍镜下细胞大、数目少、视野变暗；可换大光圈/凹面镜。','单行细胞数目 ÷ 倍数；充满视野数目 ÷ 倍数²。'],
      traps:['高倍镜下使用粗准焦螺旋（易压碎装片/损坏镜头）。','未在低倍镜下把目标移到视野中央就换高倍镜，导致找不到物像。','把“放大倍数”理解成面积或体积（实际指长度/宽度）。','把“物像偏左”误判成装片向右移（应为偏哪移哪）。','单行细胞除倍数，充满视野也除倍数（应除倍数平方）。']
    }
  };

  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function list(arr){return '<ul>'+(arr&&arr.length?arr:['—']).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}
  function chips(arr){return '<div class="info-chips">'+(arr&&arr.length?arr:['—']).map(function(x){return '<span class="info-chip">'+esc(x)+'</span>'}).join('')+'</div>'}
  function formulas(arr){
    if(!arr||!arr.length) return '<p class="info-empty">—</p>';
    return '<div class="info-formulas">'+arr.map(function(f){
      return '<div class="info-formula"><b>'+esc(f.name||'')+'</b><div class="info-expr">'+esc(f.expr||'')+'</div>'+(f.note?'<p class="info-note">'+esc(f.note)+'</p>':'')+'</div>';
    }).join('')+'</div>';
  }
  function blockBody(d,id){
    if(id==='purpose') return list(d.purpose);
    if(id==='object') return list(d.object);
    if(id==='equip') return '<div class="info-sub">仪器设备</div>'+chips(d.equip)+'<div class="info-sub">药品 / 材料</div>'+chips(d.materials);
    if(id==='formula') return formulas(d.formulas);
    if(id==='essence') return '<p>'+esc(d.essence||'—')+'</p>'+(d.why&&d.why!==d.essence?'<p class="info-note">'+esc(d.why)+'</p>':'');
    if(id==='extension') return list(d.extension);
    if(id==='points'){
      var extra=(d.see?'<div class="info-note info-see"><b>应看到的现象：</b>'+esc(d.see)+'</div>':'');
      return list(d.points)+extra;
    }
    if(id==='traps') return list(d.traps);
    return '';
  }
  function get(key){
    var d=INFO[key]; if(!d) return null;
    var copy={}; for(var k in d) if(Object.prototype.hasOwnProperty.call(d,k)) copy[k]=d[k];
    return copy;
  }
  function renderBlock(key,blockId){
    var d=get(key); var b=BY_ID[blockId];
    if(!d||!b) return '';
    return '<section class="info-block" data-info-key="'+esc(key)+'" data-info-block="'+esc(b.id)+'" aria-label="'+esc((d.title||key)+' · '+b.label)+'">'+
      '<div class="info-head"><div><h3>'+esc(b.label)+'</h3><span class="info-en">'+esc(b.en)+'</span></div>'+
      '<button type="button" class="info-copy" data-info-copy title="复制当前模块内容">复制本模块</button></div>'+
      '<div class="info-body">'+blockBody(d,b.id)+'</div></section>';
  }
  function blockPlain(key,blockId){
    var d=get(key); var b=BY_ID[blockId]; if(!d||!b) return '';
    var text='【'+(d.title||key)+' · '+b.label+'】';
    if(blockId==='purpose') text+='\n'+(d.purpose||[]).map(function(x,n){return (n+1)+'. '+x}).join('\n');
    else if(blockId==='object') text+='\n'+(d.object||[]).map(function(x){return '· '+x}).join('\n');
    else if(blockId==='equip') text+='\n仪器：'+(d.equip||[]).join('、')+'\n药品材料：'+(d.materials||[]).join('、');
    else if(blockId==='formula') text+='\n'+(d.formulas||[]).map(function(f){return f.name+'：'+f.expr+(f.note?'（'+f.note+'）':'')}).join('\n');
    else if(blockId==='essence') text+='\n'+(d.essence||'')+(d.why&&d.why!==d.essence?'\n'+d.why:'');
    else if(blockId==='extension') text+='\n'+(d.extension||[]).map(function(x){return '· '+x}).join('\n');
    else if(blockId==='points') text+='\n'+(d.points||[]).map(function(x){return '· '+x}).join('\n')+(d.see?'\n现象：'+d.see:'');
    else if(blockId==='traps') text+='\n'+(d.traps||[]).map(function(x){return '· '+x}).join('\n');
    return text;
  }
  function copyText(text,btn){
    function done(ok){ if(!btn) return; btn.textContent=ok?'已复制':'复制失败'; btn.classList.toggle('ok',!!ok); setTimeout(function(){btn.textContent='复制本模块'; btn.classList.remove('ok')},1500); }
    function fallback(){
      try{
        var ta=document.createElement('textarea'); ta.value=text; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.left='-9999px'; document.body.appendChild(ta); ta.select();
        var ok=document.execCommand('copy'); document.body.removeChild(ta); done(ok);
      }catch(e){ done(false); }
    }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(function(){done(true)}).catch(fallback);
    } else fallback();
  }
  function mount(host,key,blockId,opts){
    var el=typeof host==='string'?document.querySelector(host):host;
    if(!el) return null;
    var html=blockId?renderBlock(key,blockId):BLOCKS.map(function(b){return renderBlock(key,b.id)}).join('');
    if(opts&&opts.append) el.insertAdjacentHTML('beforeend',html); else el.innerHTML=html;
    return el;
  }
  function open(key,blockId){
    try{ document.dispatchEvent(new CustomEvent('lab-info-open',{detail:{key:key,blockId:blockId||'purpose'}})); }catch(e){}
  }
  document.addEventListener('click',function(e){
    var btn=e.target&&e.target.closest?e.target.closest('[data-info-copy]'):null;
    if(!btn) return;
    var block=btn.closest('.info-block'); if(!block) return;
    copyText(blockPlain(block.dataset.infoKey,block.dataset.infoBlock),btn);
  });
  window.LabInfo={
    blocks:BLOCKS,
    hasBlock:function(id){return !!BY_ID[id]},
    get:get,
    keys:function(){return Object.keys(INFO)},
    renderBlock:renderBlock,
    blockText:blockPlain,
    mount:mount,
    open:open
  };
})();