window.FullLabFPData={
  schema:'workbench/full-lab-fp/v1',
  version:'1.4.0',
  hfov:1.30,
  eyeHeight:0.5,
  colors:{
    chem:{accent:[64,196,190],accent2:[86,156,238],label:'化学实验区',code:'LAB-CHEM'},
    bio:{accent:[92,198,134],accent2:[72,180,176],label:'生物实验区',code:'LAB-BIO'},
    phy:{accent:[238,176,86],accent2:[96,166,242],label:'物理实验区',code:'LAB-PHY'}
  },
  wallLabels:{1:'实验室墙面',2:'器皿与试剂柜',3:'观察窗',4:'安全设施区',5:'玻璃隔断',6:'出入口',7:'信息看板'},
  zoneTints:[[54,142,138],[68,116,198],[186,136,58],[124,104,184],[190,84,78],[76,150,106]],
  subjects:{
    chem:{
      id:'chem',name:'化学实验区',tab:'化学',kicker:'CHEMISTRY · 合成与分析',
      intro:'第一人称走进化学实验室：岛式中央实验台配制与混合，通风柜处理挥发/有毒气体，定量分析室称量与测 pH，试剂库分类暂存与危废，应急冲淋站学习应急。',
      spawn:{x:7.5,y:8.95,ang:-1.5708},
      walls:{
        top:[1,1,2,3,3,3,3,3,3,3,3,3,7,1,1],
        bottom:[1,1,1,1,4,1,1,6,1,1,4,1,1,1,1],
        left:[1,2,2,1,1,2,2,1,1,4,4],
        right:[1,1,1,1,2,2,1,1,4,4,4]
      },
      lights:[{x:3.6,y:3.1,w:1.4,d:0.28},{x:11.4,y:3.1,w:1.4,d:0.28},{x:7.5,y:7.3,w:1.6,d:0.30}],
      stations:[
        {id:'ppe',zone:'ppe',name:'入口缓冲区',tag:'入口缓冲',kind:'ppe',x:4.9,y:8.9,w:0.95,h:1.58,hx:0.38,hy:0.30,range:2.05,requires:[],prompt:'穿戴或检查个人防护装备',note:'护目镜、实验服、手套是进入实验区前的第一道防线。'},
        {id:'bench',zone:'bench',name:'岛式中央实验台',tag:'岛式实验台',kind:'bench',x:7.5,y:5.1,w:2.35,h:1.10,hx:1.12,hy:0.46,range:2.25,requires:['goggles','coat','gloves'],prompt:'试剂混合、反应观察与记录',note:'常规配制与观察；有毒或挥发性操作请转通风橱。'},
        {id:'hood',zone:'hood',name:'通风柜',tag:'通风柜',kind:'hood',x:3.4,y:1.55,w:1.85,h:2.0,hx:0.86,hy:0.40,range:2.15,requires:['goggles','coat','gloves'],prompt:'在通风橱内混合挥发性/有毒试剂',note:'视窗保持半开，排风运行；次氯酸盐与酸的反应必须在此操作。'},
        {id:'instrument',zone:'instrument',name:'定量分析室',tag:'称量与滴定',kind:'instrument',x:11.5,y:1.55,w:2.1,h:1.12,hx:0.98,hy:0.40,range:2.15,requires:['goggles','coat','gloves'],prompt:'精密称量与 pH 测量',note:'称量前调平与去皮；pH 计使用前先校准。'},
        {id:'store',zone:'store',name:'试剂库',tag:'试剂暂存',kind:'store',x:1.55,y:5.1,w:1.15,h:1.95,hx:0.43,hy:0.82,range:2.0,requires:['coat','gloves'],prompt:'核对试剂存放与危废分类',note:'酸、碱、氧化剂与有机废液分开收集，标签清楚。'},
        {id:'safety',zone:'safety',name:'应急冲淋站',tag:'应急冲淋',kind:'safety',x:13.25,y:7.2,w:1.25,h:1.9,hx:0.40,hy:0.70,range:2.05,requires:[],prompt:'学习洗眼、喷淋与灭火应急',note:'紧急情况下先保护人，再处理试剂。'}
      ]
    },
    bio:{
      id:'bio',name:'生物实验区',tab:'生物',kicker:'BIOLOGY · 制片、镜检与无菌培养',
      intro:'第一人称走进生物实验室：生物准备室制片，显微镜室对焦观察，无菌操作区接种，洗消间高压灭菌，应急冲淋站处理溢洒。',
      spawn:{x:7.5,y:8.95,ang:-1.5708},
      walls:{
        top:[1,1,3,3,3,3,2,2,6,2,2,3,3,1,1],
        bottom:[1,1,1,1,4,1,1,7,1,1,4,1,1,1,1],
        left:[1,2,2,1,1,1,2,2,1,4,4],
        right:[1,1,1,1,5,5,1,1,4,4,4]
      },
      lights:[{x:3.5,y:3.0,w:1.4,d:0.28},{x:11.5,y:3.0,w:1.4,d:0.28},{x:7.5,y:7.3,w:1.6,d:0.30}],
      stations:[
        {id:'ppe',zone:'ppe',name:'入口缓冲区',tag:'入口缓冲',kind:'ppe',x:4.9,y:8.9,w:0.95,h:1.58,hx:0.38,hy:0.30,range:2.05,requires:[],prompt:'穿戴或检查个人防护装备',note:'进入生物实验区前穿实验服、戴手套；接种时加戴护目镜。'},
        {id:'prep',zone:'prep',name:'生物准备室',tag:'制片·提取',kind:'prep',x:2.7,y:4.0,w:2.0,h:1.08,hx:0.88,hy:0.42,range:2.15,requires:['coat','gloves'],prompt:'取材、滴液与盖盖玻片',note:'滴液、取材、展平、盖盖玻片依次完成，避免气泡。'},
        {id:'micro',zone:'micro',name:'显微镜室',tag:'镜检观察',kind:'micro',x:7.5,y:3.2,w:1.5,h:1.18,hx:0.70,hy:0.38,range:2.1,requires:['coat','gloves'],prompt:'调焦并观察装片结构',note:'先低倍后高倍；调焦时眼睛看物镜，避免压碎装片。'},
        {id:'culture',zone:'culture',name:'无菌操作区',tag:'生物安全柜',kind:'culture',x:11.7,y:1.85,w:1.9,h:1.95,hx:0.88,hy:0.42,range:2.15,requires:['goggles','coat','gloves'],prompt:'在生物安全柜内接种并培养',note:'口腔样品按 BSL-2 操作；接种前后灼烧接种环。'},
        {id:'wash',zone:'wash',name:'洗消间',tag:'洗消灭菌',kind:'wash',x:3.4,y:1.65,w:1.75,h:1.7,hx:0.80,hy:0.40,range:2.1,requires:['coat','gloves'],prompt:'高压灭菌与废弃物处置',note:'培养物先高压灭菌再处置；载玻片放入锐器盒。'},
        {id:'safety',zone:'safety',name:'应急冲淋站',tag:'应急冲淋',kind:'safety',x:13.25,y:7.2,w:1.25,h:1.9,hx:0.40,hy:0.70,range:2.05,requires:[],prompt:'学习溢洒处置与洗眼应急',note:'菌液溢洒先覆盖、消毒、静置，再按感染性废物处置。'}
      ]
    },
    phy:{
      id:'phy',name:'物理实验区',tab:'物理',kicker:'PHYSICS · 测量、光学与近代物理',
      intro:'第一人称走进物理实验室：力学实验区测速度，电磁学实验区连接电路，光学平台观察干涉条纹，热学实验区量热，近代物理实验区测光电效应。',
      spawn:{x:7.5,y:8.95,ang:-1.5708},
      walls:{
        top:[1,1,2,3,3,3,3,3,3,3,3,3,2,1,1],
        bottom:[1,1,1,1,4,1,1,6,1,1,4,1,1,1,1],
        left:[1,2,2,1,1,1,2,2,1,4,4],
        right:[1,1,1,1,2,2,1,1,4,4,4]
      },
      lights:[{x:3.7,y:3.1,w:1.4,d:0.28},{x:11.3,y:3.1,w:1.4,d:0.28},{x:7.5,y:7.3,w:1.6,d:0.30}],
      stations:[
        {id:'ppe',zone:'ppe',name:'入口缓冲区',tag:'入口缓冲',kind:'ppe',x:4.9,y:8.9,w:0.95,h:1.58,hx:0.38,hy:0.30,range:2.05,requires:[],prompt:'穿戴或检查个人防护装备',note:'激光实验必须戴对应波长护目镜；热学实验加穿实验服。'},
        {id:'mech',zone:'mech',name:'力学实验区',tag:'气垫导轨',kind:'mech',x:4.4,y:4.8,w:2.1,h:1.08,hx:0.94,hy:0.42,range:2.15,requires:['goggles'],prompt:'气垫导轨与光电门测速度',note:'导轨调平，挡光条通过光电门时计时。'},
        {id:'elec',zone:'elec',name:'电磁学实验区',tag:'电学·电磁',kind:'elec',x:11.3,y:2.2,w:2.1,h:1.22,hx:0.95,hy:0.42,range:2.15,requires:['goggles'],prompt:'连接电路并读取电压电流',note:'电流表串联、电压表并联；先接线后闭合开关。'},
        {id:'optics',zone:'optics',name:'光学平台',tag:'隔振面包板',kind:'optics',x:7.5,y:1.8,w:2.15,h:1.15,hx:0.96,hy:0.42,range:2.15,requires:['goggles'],prompt:'双缝干涉、迈克尔逊与偏振观察',note:'小功率激光严禁直视；佩戴激光护目镜后调节光路。'},
        {id:'thermal',zone:'thermal',name:'热学实验区',tag:'量热·分子',kind:'thermal',x:2.4,y:6.6,w:1.75,h:1.12,hx:0.78,hy:0.42,range:2.1,requires:['goggles','coat'],prompt:'量热器混合法测温度',note:'热水倒入量热器时缓慢搅拌，减少热损失。'},
        {id:'modern',zone:'modern',name:'近代物理实验区',tag:'光电效应',kind:'modern',x:12.15,y:5.9,w:2.0,h:1.22,hx:0.88,hy:0.42,range:2.15,requires:['goggles'],prompt:'光电效应测截止电压',note:'遮光调零，单色光照射光电管，记录截止电压。'},
        {id:'safety',zone:'safety',name:'用电应急站',tag:'总闸消防',kind:'safety',x:13.2,y:8.35,w:1.25,h:1.9,hx:0.40,hy:0.62,range:2.05,requires:[],prompt:'学习激光、用电与热液应急',note:'先断电、断光，再处理伤情并报告。'}
      ]
    }
  },
  chemPh:{hcl:1.0,naoh:13.0,cuso4:4.5,na2co3:11.6,nahco3:8.3,bacl2:7.0,agno3:6.0,nacl:7.0,na2so4:7.0,h2o2:5.5,fecl3:1.8,phenol:6.2,h2o:7.0,h2so4:1.2,ch3cooh:2.9,caoh2:12.4,kscn:7.0,feso4:4.8,kmno4:2.2,naclo:10.5,starch:6.5,methylOrange:4.4,ethanol:7.0,iodine:5.5},
  wasteCases:[
    {name:'含 Cu²⁺ 的蓝色废液',answer:'heavy',opts:['heavy','general','acid','organic'],why:'含重金属铜离子，必须收集到含重金属废液桶，不能倒入下水道。'},
    {name:'中和后的 NaCl 稀溶液',answer:'general',opts:['general','acid','base','heavy'],why:'无重金属与强氧化性的一般无机废液，归一般无机废液桶。'},
    {name:'含酚酞的乙醇废液',answer:'organic',opts:['organic','general','acid','base'],why:'含乙醇和有机指示剂，归有机废液桶并远离明火。'},
    {name:'酸性高锰酸钾残液',answer:'oxidizer',opts:['oxidizer','organic','acid','general'],why:'强氧化性残液归氧化性废液，与还原性物质分开存放。'},
    {name:'NaClO 与盐酸反应后的残液',answer:'oxidizer',opts:['oxidizer','general','acid','base'],why:'含余氯和氧化性组分，归氧化性废液并保持通风。'},
    {name:'破损的载玻片',answer:'sharps',opts:['sharps','bio','solid','general'],why:'玻璃锐器放入锐器/玻璃废物盒，不能混入生活垃圾。'}
  ],
  safetyScenarios:{
    chem:{q:'浓硫酸少量溅到前臂皮肤，最先应该怎么做？',opts:[
      {t:'立即用大量流动清水冲洗至少 15 分钟，脱去污染衣物并报告',ok:true,why:'先大量清水稀释并冲走酸液，再脱去污染衣物；不要直接涂抹碱液中和。'},
      {t:'立刻用 NaOH 稀溶液中和',ok:false,why:'酸碱中和放热，可能加重皮肤灼伤。'},
      {t:'用干布擦干后继续实验',ok:false,why:'擦拭会扩大损伤，必须立即冲洗并报告。'}
    ]},
    bio:{q:'少量菌液洒在实验台面，正确处置是？',opts:[
      {t:'覆盖吸水纸，由外向内倾倒消毒剂，静置 30 分钟后按感染性废物处理',ok:true,why:'覆盖可防止气溶胶扩散，由外向内消毒并静置保证作用时间。'},
      {t:'直接用抹布擦掉，再喷一点酒精',ok:false,why:'直接擦拭可能产生气溶胶并扩大污染范围。'},
      {t:'用饮用水冲入下水道',ok:false,why:'培养物和菌液不能直接排入下水道。'}
    ]},
    phy:{q:'调整激光光路时，首先应怎么做？',opts:[
      {t:'佩戴对应波长激光护目镜，降低输出功率并避免光束直射眼睛',ok:true,why:'激光防护眼镜与低功率是调光路的前提，光路应低于视线高度。'},
      {t:'用肉眼贴近透镜观察光斑',ok:false,why:'任何方向都不要直视激光束或其镜面反射。'},
      {t:'把功率调到最大以看清条纹',ok:false,why:'高功率会增加灼伤与反射风险。'}
    ]}
  },
  bioSamples:{
    onion:{name:'洋葱鳞片叶外表皮',stain:'碘液',hint:'紫色大液泡，长方形细胞排列整齐'},
    mouth:{name:'口腔上皮细胞',stain:'亚甲基蓝',hint:'不规则扁平细胞，细胞核染色较深'},
    yeast:{name:'酵母菌液',stain:'碘液',hint:'椭圆形单细胞，可见出芽或液泡'},
    leaf:{name:'黑藻叶片',stain:'清水',hint:'多边形细胞，含绿色叶绿体'}
  },
  bioMedia:{
    beef:{name:'牛肉膏蛋白胨琼脂',hint:'细菌通用培养基'},
    pda:{name:'马铃薯葡萄糖琼脂',hint:'真菌常用培养基'},
    emb:{name:'伊红美蓝琼脂',hint:'大肠杆菌呈金属光泽紫黑色菌落'}
  },
  cultureSamples:{
    air:{name:'空气沉降样品',colonies:12,color:[236,214,150],shape:'圆形米黄色菌落'},
    soil:{name:'土壤稀释液',colonies:26,color:[210,162,96],shape:'大小不一的细菌与放线菌菌落'},
    mouth:{name:'口腔拭子',colonies:18,color:[168,146,92],shape:'灰白色与淡黄色混合菌落'},
    yeast:{name:'酵母菌液',colonies:21,color:[240,228,186],shape:'乳白色圆形酵母菌落'}
  },
  optics:{
    double:{name:'双缝干涉',lambda:632.8,d:0.250,L:0.80},
    michelson:{name:'迈克尔逊干涉',lambda:632.8,d:9.5},
    malus:{name:'马吕斯定律',angle:60}
  },
  defaults:{microFocus:28,microLight:70,elecU:3,elecR:10,mechAccel:0.4,mechDist:0.5,thermalM1:100,thermalT1:80,thermalM2:100,thermalT2:20,modernLambda:400,modernW:2.20,modernIntensity:60}
};