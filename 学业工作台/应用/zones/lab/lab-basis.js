(function(){
  'use strict';
  var REFS={
    'ostax-phys':{org:'OpenStax',title:'College Physics 2e',year:'2024',kind:'开放教材',url:'https://openstax.org/details/books/college-physics-2e'},
    'ostax-phys-kmt':{org:'OpenStax',title:'College Physics 2e · 13.4 Kinetic Theory: Atomic and Molecular Explanation of Pressure and Temperature',year:'2024',kind:'开放教材',url:'https://openstax.org/books/college-physics-2e/pages/13-4-kinetic-theory-atomic-and-molecular-explanation-of-pressure-and-temperature'},
    'ostax-chem':{org:'OpenStax',title:'Chemistry 2e',year:'2024',kind:'开放教材',url:'https://openstax.org/details/books/chemistry-2e'},
    'ostax-chem-kmt':{org:'OpenStax',title:'Chemistry 2e · 9.5 The Kinetic-Molecular Theory',year:'2024',kind:'开放教材',url:'https://openstax.org/books/chemistry-2e/pages/9-5-the-kinetic-molecular-theory'},
    'ostax-chem-ideal':{org:'OpenStax',title:'Chemistry 2e · 9.2 Relating Pressure, Volume, Amount, and Temperature: The Ideal Gas Law',year:'2024',kind:'开放教材',url:'https://openstax.org/books/chemistry-2e/pages/9-2-relating-pressure-volume-amount-and-temperature-the-ideal-gas-law'},
    'ostax-chem-rx':{org:'OpenStax',title:'Chemistry 2e · 4.2 Classifying Chemical Reactions',year:'2024',kind:'开放教材',url:'https://openstax.org/books/chemistry-2e/pages/4-2-classifying-chemical-reactions'},
    'ostax-bio':{org:'OpenStax',title:'Biology 2e',year:'2024',kind:'开放教材',url:'https://openstax.org/details/books/biology-2e'},
    'ostax-bio-passive':{org:'OpenStax',title:'Biology 2e · 5.2 Passive Transport',year:'2024',kind:'开放教材',url:'https://openstax.org/books/biology-2e/pages/5-2-passive-transport'},
    'nobel-blood':{org:'Nobel Prize',title:'The Blood Typing Game',year:'2026',kind:'教育游戏',url:'https://www.nobelprize.org/games/blood-typing/'},
    'phet-gas':{org:'PhET · University of Colorado Boulder',title:'Gas Properties',year:'2026',kind:'交互仿真',url:'https://phet.colorado.edu/en/simulations/gas-properties'},
    'phet-gas-guide':{org:'PhET',title:'Gas Properties · Teacher Guide (HTML5)',year:'2026',kind:'教师指南',url:'https://phet.colorado.edu/files/teachers-guide/gas-properties-html-guide_en.pdf'},
    'phet-states':{org:'PhET',title:'States of Matter',year:'2026',kind:'交互仿真',url:'https://phet.colorado.edu/en/simulations/states-of-matter'},
    'phet-projectile':{org:'PhET',title:'Projectile Motion',year:'2026',kind:'交互仿真',url:'https://phet.colorado.edu/en/simulations/projectile-motion'},
    'phet-circuit':{org:'PhET',title:'Circuit Construction Kit: DC',year:'2026',kind:'交互仿真',url:'https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc'},
    'phet-acid':{org:'PhET',title:'Acid-Base Solutions',year:'2026',kind:'交互仿真',url:'https://phet.colorado.edu/en/simulations/acid-base-solutions'},
    'phet-pressure':{org:'PhET',title:'Under Pressure',year:'2026',kind:'交互仿真',url:'https://phet.colorado.edu/en/simulations/under-pressure'},
    'nist':{org:'NIST',title:'NIST Chemistry WebBook',year:'2026',kind:'权威数据库',url:'https://webbook.nist.gov/chemistry/'},
    'pubchem':{org:'NCBI',title:'PubChem',year:'2026',kind:'权威数据库',url:'https://pubchem.ncbi.nlm.nih.gov/'},
    'ciaaw':{org:'IUPAC CIAAW',title:'Standard Atomic Weights',year:'2026',kind:'国际标准',url:'https://ciaaw.org/atomic-weights.htm'},
    'phet-research':{org:'PhET',title:'Research: simulation design and learning',year:'2026',kind:'研究',url:'https://phet.colorado.edu/en/research'},
    'wieman':{org:'Science',title:'PhET: Simulations That Enhance Learning (Wieman, Adams & Perkins, 2008)',year:'2008',kind:'论文',url:'https://www.science.org/doi/10.1126/science.1161948'},
    'icap':{org:'Educational Psychologist',title:'The ICAP Framework: Linking Cognitive Engagement to Active Learning Outcomes (Chi & Wylie, 2014)',year:'2014',kind:'论文',url:'https://doi.org/10.1080/00461520.2014.965823'}
  };
  var LABS={
    'phy:incline':{
      assumption:'小车视为质点，在固定倾角斜面上受重力、支持力与沿斜面方向的滑动摩擦力，做匀加速直线运动；打点计时器纸带按等时间间隔记录位置。',
      limits:['斜面粗糙程度须沿斜面均匀；μ 随位置或速度变化时，a = g(sinθ − μcosθ) 不再严格成立。','空气阻力、纸带摩擦、滑轮质量被忽略；实际实验需先平衡摩擦力。','tanθ ≤ μ 时小车不下滑，公式会给出非正加速度，应改用静摩擦平衡判断。'],
      traps:['把 sinθ − μcosθ 写成 sinθ − μ，漏乘 cosθ。','把斜面长度当成某段位移，或未换算 cm 与 m。','混淆计数点周期与打点周期，导致 a 偏大或偏小。'],
      refs:['ostax-phys']
    },
    'phy:spring':{
      assumption:'弹簧质量忽略，在弹性限度内发生弹性形变，弹力大小与伸长量成正比 F = kx；竖直悬挂静止时拉力等于钩码重力。',
      limits:['超过弹性限度后发生塑性形变，F-x 图线不再是过原点直线，胡克定律失效。','弹簧自重使竖直悬挂的原长读数产生固定偏移，但不改变 F-x 图线斜率。','串联或并联会改变等效劲度系数，不能直接套用单根弹簧的 k。'],
      traps:['把弹簧总长 l 当作伸长量 x，忘记减去原长 l₀。','挂钩码后未等弹簧静止就读数，或手扶弹簧改变拉力。','把 F-x 图线斜率单位写成 N 或 m（应为 N/m）。'],
      refs:['ostax-phys']
    },
    'phy:projectile':{
      assumption:'斜槽末端切线水平，小球以水平初速度 v₀ 抛出；只受重力、忽略空气阻力；水平方向匀速直线运动与竖直方向自由落体运动通过时间 t 耦合。',
      limits:['斜槽末端不水平时变为斜抛，不能直接套用平抛公式。','空气阻力在轻球或高速时不可忽略；频闪时间间隔须相等。','坐标原点应取小球在斜槽末端时球心的投影位置，不能直接取槽口边缘。'],
      traps:['把斜槽末端位置当作坐标原点，忽略小球半径。','把某点速度方向当成位移方向：tanα = v_y/v₀，不是 y/x。','每次从不同位置释放小球，导致初速度 v₀ 不同。'],
      refs:['ostax-phys','phet-projectile']
    },
    'phy:pendulum':{
      assumption:'摆角小于 5°，单摆在同一竖直平面内做简谐运动；摆线质量、空气阻力忽略；摆长 L 从悬点量到球心；周期公式 T = 2π√(L/g) 成立。',
      limits:['摆角较大时实际周期大于小角公式值（T ≈ T₀(1 + θ²/16 + …)），测得的 g 会系统偏小，不能用小角公式直接修正。','摆球做圆锥摆时回复力模型不成立；摆球质量不能改变周期，但空气阻力和浮力会影响振动衰减。','g 随纬度、海拔变化，实验只能测当地重力加速度，不能取得“标准值”。'],
      traps:['摆长漏加小球半径，代入的 L 偏小使 g 偏小。','在最高点开始计时或只测一次全振动，计时误差大。','把 n 次全振动误记为 n+1 次或 n−1 次，使 T 偏小或偏大。','摆角超过 5° 或形成圆锥摆，周期公式不再严格成立。'],
      refs:['ostax-phys']
    },
    'phy:equilibrium':{
      assumption:'物体视为质点，三个力共点且在同一平面内平衡；绳、杆轻质理想，铰链、滑轮、光滑环无摩擦；晾衣绳总长 L 大于两杆水平距离 d，两边张力相等。',
      limits:['实际绳、杆有质量或伸长，滑轮/挂钩有摩擦，可能导致两边张力不等或读数偏离理论值。','物体有大小或力不共点时，不能直接当作共点力处理，需考虑力矩平衡。','拉密定理只适用于三力平衡；四力及以上需先合成或正交分解。','辅助圆只在两分力垂直且合力恒定时成立，不能随意套用到一般夹角。'],
      traps:['把速度方向当作力的方向；漏画支持力或绳张力。','拉密定理中把力与自身的夹角代入，或把另外两力的夹角取错。','动态三角形中把极值角写成固定角度，忽略 α 变化。','晾衣绳不检查 L>d，或把光滑环当作固定结。','把辅助圆用于两力不垂直或合力不恒定的情形。'],
      refs:['ostax-phys']
    },
    'phy:circuit':{
      assumption:'导线与电表按理想模型处理：电流表内阻为 0、电压表内阻无穷大；电阻为纯电阻且温度影响忽略；电源用恒定电动势 E 与内阻 r 表示。',
      limits:['实际电表内阻会造成系统误差：电流表分压、电压表分流。','灯泡或热敏电阻的阻值随温度变化，不是线性定值电阻。','电源电动势与内阻随放电状态变化；短路电流仍受内阻限制。'],
      traps:['电流表并联或电压表串联接入电路。','闭合开关前未断开电路、未检查量程与正负接线柱。','有内阻时仍把路端电压当作电动势 E。'],
      refs:['ostax-phys','phet-circuit']
    },
    'chem:bench':{
      assumption:'按物质的量、摩尔质量与化学计量数计算；溶液体积近似按溶剂体积加和；相对原子质量取高中常用近似值。',
      limits:['忽略溶解热、混合体积变化与活度系数；浓溶液或难溶物偏离理想近似。','天平、量筒、滴定管的精度不同，读数末位与有效数字不同。','反应可逆或伴副反应时，按计量关系计算的结果只是理论上限。'],
      traps:['称量时未使用称量纸或左物右码颠倒，腐蚀性药品未放玻璃器皿。','量筒仰视/俯视读数导致体积偏差；量取液体后未洗涤量筒（量筒不需洗涤转移）。','忽略溶液温度、未冷却至室温就转移或定容。'],
      refs:['ostax-chem','nist']
    },
    'chem:co2':{
      assumption:'气体按理想气体处理；反应按化学方程式计量；标准状况（0 ℃、101 kPa）下气体摩尔体积取 22.4 L/mol。',
      limits:['实际气体在高压、低温时偏离理想气体；CO₂ 可溶于水并与水反应，造成体积偏差。','装置漏气、导管残留体积与空气中 CO₂ 干扰会造成测量误差。','22.4 L/mol 只适用于标准状况下的气体，不能用于液体、固体或非标准状况。'],
      traps:['未注明标准状况就使用 22.4 L/mol。','忽略装置内残留气体或未冷却至室温就读数。','把 CO₂ 通入澄清石灰水的现象与过量 CO₂ 生成可溶碳酸氢钙混淆。'],
      refs:['ostax-chem-ideal','phet-gas']
    },
    'chem:prep':{
      assumption:'容量瓶标称体积为 20 ℃ 下的定容体积；溶质完全溶解并冷却至室温；凹液面最低处与刻度线相切，视线与刻度线平齐。',
      limits:['容量瓶不能加热、溶解或长期储存溶液；溶解热会使体积变化，必须冷却后定容。','俯视或仰视刻度线会造成系统误差；定容过量后吸出液体会使浓度偏低。','固体溶解不完全、未洗涤烧杯与玻璃棒会损失溶质。'],
      traps:['未冷却就定容，冷却后液面下降。','定容时仰视或俯视读数；定容超过刻度线后直接吸出液体。','容量瓶使用前未检漏；胶头滴管伸入容量瓶内滴加。'],
      refs:['ostax-chem']
    },
    'chem:titration':{
      assumption:'按化学计量反应定量；滴定终点由指示剂变色判断；滴定管读数视线与凹液面最低处平齐，深色溶液读液面上沿。',
      limits:['指示剂变色点与化学计量点不完全重合，存在指示剂误差。','CO₂ 溶解、温度变化、滴定管未静置或尖嘴有气泡都会造成体积读数误差。','接近终点时需半滴操作；强酸强碱滴定与弱酸弱碱滴定的突跃范围不同。'],
      traps:['滴定管未用待装液润洗；锥形瓶用待测液润洗。','读数俯视或仰视；滴定前未排尽尖嘴气泡，滴定后气泡消失。','混淆酸式滴定管与碱式滴定管的适用范围（如 NaOH 不能用酸式滴定管盛装）。'],
      refs:['ostax-chem','phet-acid']
    },
    'chem:balance':{
      assumption:'按化学方程式系数守恒配平；投料以物质的量比较；反应按计量关系完全进行；忽略溶解热与溶液体积变化。',
      limits:['可逆反应不能进行到底，实际产率低于理论值；副反应会造成损失。','过量判断必须比较实际物质的量与计量数之比，不能只看质量。','气体体积需在同一温度与压强下比较；非标准状况应使用 pV = nRT。'],
      traps:['只按质量判断过量，忽略摩尔质量与计量系数。','未配平方程式就直接计算物质的量之比。','把可逆反应按完全反应处理，或忽略副反应与损耗。'],
      refs:['ostax-chem','ostax-chem-rx']
    },
    'chem:limit':{
      assumption:'反应按化学计量比完全进行；相对原子质量取高中常用近似值；标准状况下气体按 Vm = 22.4 L/mol 换算；忽略溶解与装置残留。',
      limits:['实际反应可逆、伴副反应或反应物不纯；生成气体可能溶于水或与水反应。','非标准状况下必须用 pV = nRT 或比例换算，不能直接套用 22.4 L/mol。','过量判断应比较物质的量与计量系数之比，剩余量由差量法求得。'],
      traps:['未判断哪种反应物不足，直接按一种反应物计算产物。','把 22.4 L/mol 用于非标准状况或非气体。','气体体积、质量与物质的量之间的单位换算出错。'],
      refs:['ostax-chem','ostax-chem-rx']
    },
    'bio:microscope':{
      assumption:'光镜明场成像，放大倍数 = 目镜倍数 × 物镜倍数；光学显微镜分辨率受可见光衍射限制，约 0.2 μm。',
      limits:['光镜看不到核糖体、内质网等亚显微结构；透射电镜给出的是超微结构灰度图，不是活细胞真实颜色。','染色、切片厚度、视野亮度与装片气泡都会影响观察结果。','放大倍数增大不等于视野面积按相同倍数增大；高倍镜进光量减少、景深变浅。'],
      traps:['显微镜成倒立放大的虚像：物像偏左时，装片应向左移动。','低倍换高倍后只调细准焦螺旋，不能再用粗准焦螺旋。','把放大倍数当成面积放大倍数，或把细胞数目变化算反。'],
      refs:['ostax-bio','phet-research']
    },
    'bio:plasmolysis':{
      assumption:'成熟植物细胞以原生质层为半透膜；外界溶液浓度高于细胞液浓度时，水分子净流出，原生质层与细胞壁分离；细胞壁全透且伸缩性小，原生质层伸缩性大。',
      limits:['外界蔗糖浓度过高会使细胞过度失水而死亡，死亡细胞不能发生质壁分离复原。','不同细胞液浓度不同，同一视野中质壁分离程度不完全一致。','细胞壁并非绝对刚性；原生质层包括细胞膜、液泡膜及两层膜之间的细胞质。'],
      traps:['把质壁分离误解为细胞膜破裂或蔗糖分子进入细胞。','忘记引流操作，或未观察到液泡颜色加深与缩小。','用死亡细胞或动物细胞做质壁分离实验，误以为都能复原。'],
      refs:['ostax-bio','ostax-bio-passive']
    },
    'bio:respiration':{
      assumption:'酵母菌为兼性厌氧微生物；有氧呼吸彻底氧化葡萄糖生成 CO₂ 和 H₂O；无氧呼吸生成酒精和 CO₂；澄清石灰水检测 CO₂，酸性重铬酸钾检测酒精。',
      limits:['有氧装置需先通空气排除 CO₂ 干扰；无氧装置需密封放置消耗 O₂。','石灰水浑浊度只是半定量指标；无氧呼吸也产生 CO₂，不能只凭 CO₂ 判断有氧呼吸。','温度、酵母菌活性与葡萄糖浓度影响呼吸速率，实验需控制变量。'],
      traps:['混淆 NaOH 溶液的作用：吸收空气中的 CO₂，排除对产物检测的干扰。','无氧装置未密封或放置时间不足；酸性重铬酸钾变灰绿色需在酸性条件下观察。','把有氧呼吸第二阶段在线粒体基质、第三阶段在线粒体内膜的场所记反。'],
      refs:['ostax-bio']
    },
    'bio:transport':{
      assumption:'细胞膜以磷脂双分子层为基本支架；自由扩散顺浓度梯度、不需转运蛋白、不耗 ATP；协助扩散顺浓度梯度、需转运蛋白、不耗 ATP；主动运输逆浓度梯度、需载体蛋白并消耗 ATP。模型速度只用于比较方向与限制因素。',
      limits:['本模型把三种运输方式放在同一张膜上比较，不代表真实细胞中同一物质同时按三种方式运输。','速率公式中的 0.85、1.15、0.75 与饱和阈值 85% 为教学示意系数，不用于定量计算真实通量。','未表现膜电位、协同运输、胞吞胞吐与转运蛋白调控；主动运输也不只发生在膜外低、膜内高的情境。'],
      traps:['把协助扩散写成需要消耗 ATP，或把主动运输写成不需要载体蛋白。','认为 ATP 抑制剂会让自由扩散和协助扩散也停止；忽略被动运输的动力来自浓度差。','只看箭头方向不看浓度条件，把主动运输的方向固定记为“膜外 → 膜内”。'],
      refs:['ostax-bio','ostax-bio-passive']
    },
    'bio:blood':{
      assumption:'ABO 血型由红细胞膜上 A、B 抗原和血浆中天然抗A/抗B决定；Rh 阳性红细胞含 D 抗原，Rh 阴性未致敏者通常无抗D，被 D 抗原致敏后产生抗D。输血相容性按主侧（供者红细胞 vs 受者血浆）与次侧（受者红细胞 vs 供者血浆，仅全血）判断。',
      limits:['模拟只追踪 ABO 与 RhD 两个血型系统，未涉及 Kell、Duffy、Kidd 等其他血型系统及不规则抗体。','交叉配血与凝集现象为教学示意，不能替代真实血型血清学检测、抗体筛查与临床配血。','Rh 致敏概率、抗体滴度与溶血严重程度个体差异大；模拟只表示“会致敏/已致敏”的定性结果。'],
      traps:['把 Rh 阴性等同于“血浆一定有抗D”：未致敏者通常无抗D，首次输 Rh 阳性血可不凝集但会致敏。','把 O 型当作万能供血者：O 型红细胞可少量输，但 O 型全血含抗A、抗B，可致 A/B/AB 型受者次侧凝集。','把主侧与次侧对象记反：主侧是供者红细胞遇受者血浆，次侧是受者红细胞遇供者血浆。'],
      refs:['ostax-bio','nobel-blood']
    },
    'bio:pigments':{
      assumption:'叶绿体色素可溶于层析液；溶解度越高，随层析液在滤纸上扩散越快；SiO₂ 助研磨，CaCO₃ 防止叶绿素被酸破坏。',
      limits:['滤液细线不能触及层析液，否则色素会溶解在层析液中导致实验失败。','层析液易挥发且有毒，需在通风处操作；不同叶片、季节的色素含量不同。','画线次数不足或滤液过稀会使色素带变浅；缺 CaCO₃ 会使叶绿素带变浅甚至消失。'],
      traps:['滤液细线未干就重复画线，导致色素带重叠。','把色素带顺序记反：从上到下依次为胡萝卜素、叶黄素、叶绿素 a、叶绿素 b。','用清水或酒精代替层析液，或未加 SiO₂ 导致研磨不充分。'],
      refs:['ostax-bio']
    }
  };
  var MODELS={
    h2o:{
      assumption:'价层电子对互斥（VSEPR）模型给出 O 原子周围 2 个成键电子域与 2 个孤对电子域，近似四面体电子构型，V 形分子键角约 104.5°。',
      limits:['球棍模型不按真实原子半径与电子云比例绘制；孤立分子静态构型不包含液态水中的氢键网络与振动。','键角与键长取实验近似值，用于高中阶段结构判断。'],
      traps:['V 形来自孤对电子排斥，不是直线形。','O—H 键有极性，但分子整体为极性分子。'],
      refs:['ostax-chem','pubchem']
    },
    co2:{
      assumption:'C 与两个 O 之间为双键，直线形分子，键角 180°；两个 C=O 键偶极方向相反、大小相等，整体为非极性分子。',
      limits:['路易斯结构与球棍模型是静态近似，不显示电子云离域与振动。','C=O 键长取常见近似值（约 116 pm），不同来源略有差异。'],
      traps:['键有极性不等于分子一定有极性；CO₂ 对称抵消。','书写电子式时不能漏掉 O 的孤对电子。'],
      refs:['ostax-chem','nist']
    },
    ch4:{
      assumption:'中心 C 原子形成 4 个等价 C—H 键，VSEPR 为正四面体形，键角 109.5°；分子高度对称，为非极性分子。',
      limits:['球棍图中小球大小与键长并非真实比例；真实分子存在振动与转动。','三维投影到二维平面时透视会造成视觉变形，需旋转观察。'],
      traps:['平面正方形是错误构型；甲烷是正四面体。','四个 C—H 键极性相互抵消，整体非极性。'],
      refs:['ostax-chem','pubchem']
    },
    nh3:{
      assumption:'N 原子周围 3 个成键电子域和 1 个孤对电子域，VSEPR 为四面体电子构型，分子为三角锥形，键角约 107°。',
      limits:['孤对电子方向与空间排斥为定性模型；真实分子存在快速翻转与氢键。','球棍模型不表示孤对电子的真实空间范围。'],
      traps:['NH₃ 不是平面三角形；孤对电子压缩键角使 107° 小于 109.5°。','N 上孤对电子使分子为极性分子，能与 H⁺ 结合成 NH₄⁺。'],
      refs:['ostax-chem','pubchem']
    },
    c2h4:{
      assumption:'两个 C 原子之间为 C=C 双键（1 个 σ 键 + 1 个 π 键），6 个原子共平面，键角约 120°；C=C 不能自由旋转。',
      limits:['球棍与棍状模型只表示连接关系，不显示 π 电子云；单双键交替画法只是局部表示。','真实分子存在平面内/外振动，键长取近似值。'],
      traps:['乙烯不是直线形或四面体形；6 个原子共平面。','C=C 双键不能自由旋转，与乙烷 C—C 单键不同。'],
      refs:['ostax-chem','pubchem']
    },
    c2h2:{
      assumption:'H—C≡C—H 四原子共直线，C≡C 三键由 1 个 σ 键和 2 个 π 键组成，键角 180°，为非极性分子。',
      limits:['棍状模型不显示 π 电子云与原子体积；价键描述为定性近似。','三键键长与键能取常见近似值。'],
      traps:['乙炔不是平面弯曲形；四个原子在同一直线上。','三键与双键、单键的旋转性不同。'],
      refs:['ostax-chem','pubchem']
    },
    c6h6:{
      assumption:'六个 C 与六个 H 共平面，碳环为平面正六边形，键角 120°；碳碳键长介于单键和双键之间，存在离域大 π 键。',
      limits:['图中交替单双键只是一种凯库勒式写法，不表示真实单双键交替；离域 π 电子云未完整绘制。','球棍模型不按真实原子半径比例，碳碳键长取平均近似值（约 140 pm）。'],
      traps:['苯不能使溴水因加成而褪色，但可萃取溴水中的溴。','苯环碳碳键完全相同，不是单双键交替。'],
      refs:['ostax-chem','pubchem']
    },
    so2:{
      assumption:'中心 S 原子有 1 对孤对电子，VSEPR 为平面三角形电子构型，分子呈 V 形，键角约 119°，为极性分子。',
      limits:['SO₂ 的成键与离域描述存在共振式，单一 Lewis 结构只是近似；键角与键长为实验近似值。','球棍模型不表示孤对电子云与真实原子半径。'],
      traps:['SO₂ 不是直线形；孤对电子使键角略小于 120°。','SO₂ 使品红褪色加热可恢复，与漂白性区别。'],
      refs:['ostax-chem','pubchem']
    },
    bf3:{
      assumption:'中心 B 原子形成 3 个 B—F 键、无孤对电子，VSEPR 为平面三角形，键角 120°，为非极性分子。',
      limits:['B 最外层只有 6 个电子，不满足八隅体；简单八隅体规则不适用。','球棍模型为静态近似，不显示 B 的空 p 轨道与电子云。'],
      traps:['BF₃ 不是三角锥形，而是平面三角形。','BF₃ 是缺电子分子，可与 NH₃ 等路易斯碱配位。'],
      refs:['ostax-chem','pubchem']
    },
    diamond:{
      assumption:'金刚石为共价晶体，C 原子以 sp³ 杂化形成空间网状结构；晶胞为金刚石型立方晶胞，a ≈ 357 pm，C—C 约 154 pm，配位数 4，每个 C 参与正四面体配位。',
      limits:['晶胞图只画出有限个原子与键，实际晶体在三维空间无限延伸；表面悬挂键、缺陷与掺杂未表示。','球棍模型不按真实原子半径比例，均摊法只适用于理想完整晶胞。'],
      traps:['金刚石中最小碳环是六元环，不是四元环或五元环。','1 mol 金刚石含 2 mol C—C 键（每个 C 形成 4 条键，每条键被 2 个 C 共用）。'],
      refs:['ostax-chem','ciaaw']
    },
    nacl:{
      assumption:'NaCl 为离子晶体，Na⁺ 与 Cl⁻ 按 1:1 交替排列；晶胞为面心立方，a ≈ 564 pm，最近 Na⁺—Cl⁻ 距离约 282 pm，配位数 6:6，晶胞内含 4 个 Na⁺ 与 4 个 Cl⁻。',
      limits:['球棍/比例图把离子近似为刚性球，实际离子半径受配位环境与极化影响；晶胞图未显示缺陷、溶解与熔融行为。','晶胞边界虚线/实线只表示透视关系，不表示真实键。'],
      traps:['NaCl 晶胞中 Na⁺ 与 Cl⁻ 都是 4 个，不是 1 个。','配位数是 6:6；最近距离是 a/2 ≈ 282 pm，不是晶胞边长。'],
      refs:['ostax-chem','ciaaw']
    },
    membrane:{
      assumption:'流动镶嵌模型：磷脂双分子层构成膜的基本骨架，亲水头部朝向膜两侧水相、疏水尾部相对排列；蛋白质镶嵌、贯穿或附着；糖链分布在膜外侧。',
      limits:['示意图不按真实分子比例，简化了胆固醇、糖脂与膜蛋白类型；动画中的侧向扩散与蛋白漂移为概念演示。','膜流动性受温度与胆固醇含量影响，不能由单一静态图定量。'],
      traps:['糖链只分布在细胞膜外侧，不能画到内侧。','疏水尾部朝向膜内部，亲水头部朝向水相。'],
      refs:['ostax-bio','ostax-bio-passive']
    },
    dna:{
      assumption:'DNA 为两条反向平行的脱氧核苷酸链盘绕成的双螺旋；外侧为脱氧核糖—磷酸骨架，内侧碱基互补配对 A—T（2 个氢键）、G—C（3 个氢键）。',
      limits:['示意模型不显示原子级结构、碱基序列、超螺旋与染色质包装；螺旋半径与碱基对比例经过简化。','解旋、复制与转录过程未在静态模型中展示。'],
      traps:['A 与 T 之间 2 个氢键，G 与 C 之间 3 个氢键，不要记反。','两条链反向平行，不是同向平行。'],
      refs:['ostax-bio']
    },
    enzyme:{
      assumption:'酶通过活性中心与底物特异性结合形成酶—底物复合物；酶降低化学反应的活化能，反应前后自身不被消耗。',
      limits:['诱导契合与锁钥模型都是示意，未显示真实蛋白质构象变化与过渡态；动画简化了催化循环。','温度、pH、抑制剂与底物浓度影响酶活性，模型未给出定量动力学。'],
      traps:['酶只降低活化能，不改变反应的平衡常数与反应热。','酶具有专一性、高效性、作用条件较温和；高温、强酸强碱会使酶变性。'],
      refs:['ostax-bio']
    },
    protein:{
      assumption:'氨基酸之间通过脱水缩合形成肽键 —CO—NH—；n 个氨基酸形成 1 条肽链时，肽键数 = 脱去水分子数 = n − 1；若形成 m 条肽链，则肽键数 = n − m。',
      limits:['示意图只表示肽链骨架与 R 基位置，不显示三维折叠、二级结构与翻译后修饰。','氨基酸种类与排列顺序决定蛋白质多样性，模型未逐一展示。'],
      traps:['n 个氨基酸形成 m 条肽链：肽键数 = n − m，至少含 m 个游离氨基与 m 个游离羧基。','二硫键形成会再脱去 2H，但不属于脱水缩合肽键数。'],
      refs:['ostax-bio']
    },
    atp:{
      assumption:'ATP 由 1 分子腺苷和 3 个磷酸基团组成，结构简式 A—P～P～P；远离腺苷的高能磷酸键易水解，ATP ⇌ ADP + Pi + 能量，是细胞内的直接能源物质。',
      limits:['“高能磷酸键”是高中教学简化表述，化学本质是磷酸基团间的特殊共价键；模型不显示真实键能数值与镁离子配位。','细胞内 ATP 含量少但周转极快，静态模型不能反映代谢网络。'],
      traps:['水解断裂的是远离腺苷的高能磷酸键，不是腺苷与磷酸之间的键。','ATP 不是储能物质，细胞内的直接能源物质是 ATP。'],
      refs:['ostax-bio']
    },
    cell:{
      assumption:'植物细胞结构示意：细胞壁（纤维素与果胶）在膜外，细胞膜具选择透过性；细胞核、液泡、叶绿体、线粒体、内质网、高尔基体、核糖体等分布于细胞质。',
      limits:['示意图不按真实比例，细胞器形态与数量经过简化；胞质环流与细胞器运动为概念动画。','成熟植物细胞才有大液泡；并非所有植物细胞都有叶绿体（如根尖细胞）。'],
      traps:['细胞壁有全透性，细胞膜才是选择透过性膜。','叶绿体与线粒体均为双层膜；核糖体无膜。'],
      refs:['ostax-bio']
    },
    animalcell:{
      assumption:'动物细胞最外层是细胞膜，无细胞壁、叶绿体和大液泡；细胞质中含细胞核、线粒体、内质网、高尔基体、核糖体、溶酶体、中心体等。',
      limits:['示意图不按真实比例，细胞器形态与数量经过简化；分泌与囊泡运输为概念动画。','中心体存在于动物细胞和低等植物细胞；溶酶体数量与功能因细胞类型而异。'],
      traps:['动物细胞没有细胞壁，不能进行质壁分离实验。','中心体与有丝分裂有关；溶酶体是“消化车间”，不是能量转换器。'],
      refs:['ostax-bio']
    },
    prokcell:{
      assumption:'原核细胞没有核膜包被的细胞核，DNA 集中在拟核区域；只有核糖体一种细胞器；部分细菌有荚膜、质粒和鞭毛，细胞壁主要成分为肽聚糖。',
      limits:['示意图简化了细菌形态与表面结构；鞭毛旋转、拟核复制等动态过程未完整展示。','不同原核生物（如蓝细菌、支原体）结构差异较大，不能一概而论。'],
      traps:['拟核不是细胞核，无核膜、无核仁；质粒是小型环状 DNA。','蓝细菌无叶绿体但含光合色素，能进行光合作用。'],
      refs:['ostax-bio']
    },
    mito:{
      assumption:'线粒体由双层膜包被，外膜平整、内膜向内折叠成嵴，内部为线粒体基质；有氧呼吸第二阶段在线粒体基质、第三阶段在线粒体内膜。',
      limits:['示意图中嵴的数量与形态经过简化；线粒体在不同细胞中的数量和分布差异很大。','未展示线粒体 DNA 复制、蛋白质转运与凋亡等过程；动画中的 CO₂、e⁻、ATP 为概念表示。'],
      traps:['有氧呼吸第一阶段在细胞质基质，第二阶段在线粒体基质，第三阶段在线粒体内膜。','线粒体是双层膜细胞器，但并非所有细胞都有线粒体（如成熟哺乳动物红细胞）。'],
      refs:['ostax-bio']
    },
    efield:{
      assumption:'真空中静止点电荷的电场 E = kQ/r²，方向沿径向（正电荷向外、负电荷向内）；电势 φ = kQ/r（取无穷远为零势能参考点）；等势面为同心球面，在 2.5D 投影中显示为同心圆。',
      limits:['模型为静电场、真空（相对介电常数近似 1），不包含介质极化与电荷自身电场对源电荷的反作用；2.5D 图形是三维场的投影示意。','r → 0 时点电荷模型发散，实际带电体有尺寸，需按分布电荷处理。'],
      traps:['电势是标量，有正负；电场强度是矢量，方向沿电场线。','沿电场线方向电势降低，负电荷在电势高处电势能反而小。'],
      refs:['ostax-phys']
    },
    cap:{
      assumption:'平行板电容器板间为匀强电场 E = U/d，方向由高电势板指向低电势板；板间电势沿电场方向均匀降低（以负极板为零势面 φ = U·(d−x)/d）。',
      limits:['忽略极板边缘效应，板外区域实际为非匀强场；极板有限大且厚度、介质影响未完全展开。','探针读数按理想公式计算，未模拟电荷重新分布与介质极化。'],
      traps:['E = U/d 中的 d 是板间距（m），U 是板间电压（V）。','板间场强与极板所带电荷量无直接正比关系时，应结合电容定义 C = Q/U 分析。'],
      refs:['ostax-phys']
    },
    deflect:{
      assumption:'电子经加速电压 U₁ 加速后以水平初速度 v₀ 进入偏转电场；板间只受竖直方向电场力，忽略重力与边缘场，做类平抛运动：沿板方向匀速、垂直板方向初速度为零的匀加速。',
      limits:['电子速度接近光速时需相对论修正；极板边缘电场非匀强，实际轨迹会有边缘畸变。','纵向位移按比例放大显示，未按真实尺度绘制；未考虑电子束空间电荷效应。'],
      traps:['加速电压 U₁ 决定 v₀，偏转电压 U₂ 决定加速度 a；两者作用不同。','偏移 y = U₂L²/(4U₁d) 的推导依赖 qU₁ = ½mv₀²，注意 d、L 单位换算。'],
      refs:['ostax-phys']
    },
    kinetic:{
      assumption:'理想气体分子动理论：大量分子做无规则热运动，分子体积与分子间相互作用忽略；压强来自分子与器壁的弹性碰撞；平均平动动能与热力学温度成正比，v_rms = √(3RT/M)。画布显示 x–y 二维投影，粒子在正方形视窗内做等质量弹性碰撞；速率分布曲线按三维 Maxwell–Boltzmann 解析式绘制（氦 He，M = 4.00 g·mol⁻¹）。',
      limits:['宏观压强按 p = nRT/V 计算，n = N × 5.00×10⁻⁴ mol；N 是视觉采样粒子数，不代表真实分子个数，显示速度已按比例缩放。','仅在低压、较高温、分子间作用弱时接近真实气体；高压低温时需考虑分子体积与范德华力。','壁碰撞频率按二维投影气体动理论通量估算（示意），用于观察 T、N、V 的影响趋势，不用于计算宏观压强；速率分布曲线为解析曲线而非有限粒子直方图。'],
      traps:['温度升高使分子平均动能增大，不是每个分子速率都增大。','等温压缩体积：压强增大、壁碰撞更频繁，但平均速率不变。','公式中 T 必须用热力学温度（K），不是摄氏度。'],
      refs:['ostax-phys-kmt','ostax-chem-kmt','phet-gas','phet-gas-guide']
    }
  };
  var REF_ORDER=Object.keys(REFS);
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function list(arr){return '<ul>'+(arr&&arr.length?arr:['—']).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'}
  function refsHtml(ids){
    var out=[];
    (ids||[]).forEach(function(id){
      var r=REFS[id]; if(!r) return;
      out.push('<li><a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.org)+' · '+esc(r.title)+'</a><span class="basis-ref-kind">'+esc(r.kind)+' · '+esc(r.year)+'</span></li>');
    });
    return out.length?'<ul class="basis-refs">'+out.join('')+'</ul>':'<p class="info-empty">—</p>';
  }
  function refsText(ids){
    return (ids||[]).map(function(id){ var r=REFS[id]; return r?'· '+r.org+' · '+r.title+'（'+r.year+'，'+r.kind+'）\n  '+r.url:''; }).filter(Boolean).join('\n');
  }
  function renderLab(key){
    var d=LABS[key]; if(!d) return '';
    return '<div class="basis-block" data-basis="lab">'+
      '<div class="info-sub">模型假设</div><p>'+esc(d.assumption)+'</p>'+
      '<div class="info-sub">适用边界</div>'+list(d.limits)+
      '<div class="info-sub">易混点</div>'+list(d.traps)+
      '<div class="info-sub">依据来源</div>'+refsHtml(d.refs)+
      '<p class="info-note">以上为教学模型边界说明，不替代教材原文与实验安全规范；来源仅用于核对概念与模型假设。</p></div>';
  }
  function labText(key){
    var d=LABS[key]; if(!d) return '';
    return '【模型假设】\n'+d.assumption+'\n【适用边界】\n'+d.limits.map(function(x,n){return (n+1)+'. '+x}).join('\n')+'\n【易混点】\n'+d.traps.map(function(x){return '· '+x}).join('\n')+'\n【依据来源】\n'+refsText(d.refs);
  }
  function renderModel(key){
    var d=MODELS[key]; if(!d) return '';
    return '<div class="card-head" style="margin-bottom:6px"><h3 style="margin:0">科学依据 · Scientific Basis</h3><span class="pill">模型边界</span></div>'+
      '<p class="note basis-assume" style="margin:0 0 8px">'+esc(d.assumption)+'</p>'+
      '<div class="basis-grid"><div><b>适用边界</b>'+list(d.limits)+'</div><div><b>常见误读</b>'+list(d.traps)+'</div></div>'+
      '<div class="basis-src"><b>依据来源</b>'+refsHtml(d.refs)+'</div>'+
      '<p class="note basis-foot">来源只用于核对概念、公式与模型假设；本页为原创教学示意，未嵌入第三方素材。</p>';
  }
  function modelText(key){
    var d=MODELS[key]; if(!d) return '';
    return '【模型假设】\n'+d.assumption+'\n【适用边界】\n'+d.limits.map(function(x){return '· '+x}).join('\n')+'\n【常见误读】\n'+d.traps.map(function(x){return '· '+x}).join('\n')+'\n【依据来源】\n'+refsText(d.refs);
  }
  window.LabBasis={
    version:'1.0.0',
    refs:REFS,
    refIds:REF_ORDER,
    labs:LABS,
    models:MODELS,
    labKeys:function(){return Object.keys(LABS)},
    modelKeys:function(){return Object.keys(MODELS)},
    ref:function(id){return REFS[id]||null},
    renderLab:renderLab,
    labText:labText,
    renderModel:renderModel,
    modelText:modelText
  };
})();