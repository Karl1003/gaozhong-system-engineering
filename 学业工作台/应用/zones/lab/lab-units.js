/* lab-units.js · 最小单位与组装规则引擎（LabUnits）
   设计原则：每个学科先定“最小组成单位”，再用配方（数量 + 顺序 + 连接/约束）组装成产物；
   换产物只换配方，不重写单位库。纯数据 / 规则 API 可在 Node 中 require，浏览器挂 window.LabUnits。 */
(function(root){
  'use strict';
  var VERSION = '1.16.0';
  var SUBJECT_ORDER = ['bio','chem','phy','math'];

  function unit(id,name,symbol,color,shape,role,note,extra){
    var u={id:id,name:name,symbol:symbol,color:color,shape:shape,role:role,note:note};
    if(extra) Object.keys(extra).forEach(function(k){ u[k]=extra[k]; });
    return u;
  }
  function recipe(id,subject,name,product,formula,rule,steps,slots,bondLabel,note,linkTab,kitKey){
    return {id:id,subject:subject,name:name,product:product,formula:formula,rule:rule,steps:steps,
      slots:slots.map(function(s){ return {unit:s[0],count:s[1],label:s[2]||''}; }),
      bondLabel:bondLabel||'',note:note||'',linkTab:linkTab||'',kitKey:kitKey||''};
  }
  function cmp(id,subject,title,cols,rows,verdict,units){
    return {id:id,subject:subject,title:title,cols:cols,rows:rows,verdict:verdict,units:units||[],links:[]};
  }
  function link(label,href){ return {label:label,href:href}; }

  /* ================= 生物：单体 → 大分子 → 结构 → 细胞 ================= */
  var BIO_UNITS = [
    unit('bio-amino','氨基酸','AA','#4aa8ff','sphere','分子单体','蛋白质的基本单位；至少含一个氨基和一个羧基，连在同一个中心碳原子上（还有 R 基）。'),
    unit('bio-nucleotide','核苷酸','NT','#f0b429','chip','分子单体','核酸的基本单位；由一分子磷酸、一分子五碳糖和一分子含氮碱基组成。'),
    unit('bio-glucose','葡萄糖','C₆H₁₂O₆','#39b97c','hex','单糖','细胞生命活动的主要能源物质；也是淀粉、糖原、纤维素的基本组成单位。'),
    unit('bio-glycerol','甘油','C₃H₈O₃','#9b7bf0','rod','脂质组件','三碳骨架，与脂肪酸经酯键结合形成脂肪；也是磷脂的骨架成分。'),
    unit('bio-fattyacid','脂肪酸','R—COOH','#ef8a5d','rod','脂质组件','含长碳氢链和羧基；与甘油结合形成脂肪，与甘油、磷酸结合形成磷脂。'),
    unit('bio-membrane','细胞膜','膜','#2ec4c9','ring','细胞结构','主要由磷脂双分子层和蛋白质构成，控制物质进出并进行信息交流；原核、真核细胞都有。'),
    unit('bio-cytoplasm','细胞质基质','质','#7dd3fc','square','细胞结构','细胞内除细胞器外的液体环境，进行多种代谢反应。'),
    unit('bio-ribosome','核糖体','rRNA+蛋白','#f472b6','sphere','细胞器','蛋白质合成的场所；原核细胞和真核细胞共有的细胞器（无膜结构）。'),
    unit('bio-nucleus','细胞核','核','#8b5cf6','ring','细胞器','真核细胞遗传信息库、细胞代谢和遗传的控制中心；有核膜、核仁、染色质。'),
    unit('bio-nucleoid','拟核','环状DNA','#c084fc','ring','原核结构','原核细胞环状 DNA 集中的区域，无核膜、无核仁，不是细胞核。'),
    unit('bio-mitochondrion','线粒体','双层膜','#ef5d5d','rod','细胞器','有氧呼吸的主要场所，含少量 DNA 和核糖体；真核细胞有，原核细胞无。'),
    unit('bio-chloroplast','叶绿体','双层膜','#22c55e','rod','细胞器','绿色植物光合作用的场所，含叶绿素、类胡萝卜素和少量 DNA；原核蓝细菌无叶绿体但能光合。'),
    unit('bio-cellwall','细胞壁','壁','#b6c2d2','square','细胞结构','植物细胞壁主要含纤维素和果胶；细菌细胞壁主要含肽聚糖；支原体无细胞壁。'),
    unit('bio-dna','DNA','脱氧核糖核酸','#60a5fa','wave','生物大分子','主要脱氧核糖核苷酸聚合而成的双链分子，储存遗传信息。'),
    unit('bio-rna','RNA','核糖核酸','#fbbf24','wave','生物大分子','核糖核苷酸聚合成的单链分子，参与遗传信息传递和蛋白质合成。')
  ];
  var BIO_RECIPES = [
    recipe('bio-protein','bio','蛋白质（多肽链）','多肽 / 蛋白质','(氨基酸)n',
      '氨基酸之间通过脱水缩合形成肽键（—CO—NH—），n 个氨基酸连成多肽链，再盘曲折叠成蛋白质。',
      ['选氨基酸模块','相邻氨基酸脱水缩合生成肽键','重复聚合形成多肽链','盘曲折叠成蛋白质空间结构'],
      [['bio-amino',4,'氨基酸残基']],'肽键（脱水缩合）',
      '示意用 4 个氨基酸表示 n 个氨基酸的聚合；真实蛋白质由 20 种氨基酸按特定顺序组成。','',''),
    recipe('bio-nucleic','bio','核酸（DNA / RNA）','核酸链','(核苷酸)n',
      '核苷酸之间通过磷酸二酯键连接成核苷酸链；DNA 通常为双链，RNA 通常为单链。',
      ['选核苷酸模块','相邻核苷酸形成磷酸二酯键','聚合成长链','DNA 双链 / RNA 单链并有空间折叠'],
      [['bio-nucleotide',4,'核苷酸残基']],'磷酸二酯键',
      '示意 4 个核苷酸；DNA 与 RNA 的差异在五碳糖、碱基和链数，见下方对比。','',''),
    recipe('bio-polysaccharide','bio','多糖（淀粉 / 糖原 / 纤维素）','多糖','(C₆H₁₀O₅)n',
      '葡萄糖通过脱水缩合形成糖苷键，聚合成长链；连接方式与分支不同形成淀粉、糖原、纤维素。',
      ['选葡萄糖模块','相邻葡萄糖脱水缩合','聚合成长链','按连接方式/分支形成不同多糖'],
      [['bio-glucose',4,'葡萄糖残基']],'糖苷键（脱水缩合）',
      '淀粉、糖原、纤维素的基本单位都是葡萄糖，但空间连接和分支方式不同，功能也不同。','',''),
    recipe('bio-lipid','bio','脂肪（甘油三酯）','脂肪','C₃H₅(OOCR)₃',
      '1 分子甘油与 3 分子脂肪酸经酯键结合形成脂肪，同时脱去 3 分子水。',
      ['选甘油骨架','连接 3 个脂肪酸','酯键形成脂肪','储存能量 / 保温 / 缓冲'],
      [['bio-glycerol',1,'甘油骨架'],['bio-fattyacid',3,'脂肪酸']],'酯键',
      '脂肪不是由同一单体重复聚合的聚合物，而是甘油与脂肪酸组装而成；磷脂还需磷酸基团。','',''),
    recipe('bio-cell-animal','bio','真核细胞（动物型示意）','动物细胞','细胞',
      '细胞膜包裹细胞质基质，细胞核控制遗传，线粒体供能，核糖体合成蛋白质，DNA 储存在细胞核中。',
      ['细胞膜形成边界','细胞质基质容纳细胞器','细胞核 + DNA 控制遗传','核糖体、线粒体分工协作'],
      [['bio-membrane',1,'细胞膜'],['bio-cytoplasm',1,'细胞质基质'],['bio-ribosome',1,'核糖体'],['bio-nucleus',1,'细胞核'],['bio-mitochondrion',1,'线粒体'],['bio-dna',1,'细胞核 DNA']],'组成（分工协作）',
      '动物细胞无细胞壁、无叶绿体，成熟细胞无大液泡；植物细胞和原核细胞对照见下方。','',''),
    recipe('bio-cell-plant','bio','真核细胞（植物型示意）','植物细胞','细胞',
      '在真核细胞基础上增加细胞壁、叶绿体（绿色部分）和大液泡，体现植物细胞的结构特点。',
      ['细胞壁提供支持保护','细胞膜 + 细胞质基质','细胞核 + 线粒体 + 叶绿体','核糖体合成蛋白质'],
      [['bio-cellwall',1,'细胞壁'],['bio-membrane',1,'细胞膜'],['bio-cytoplasm',1,'细胞质基质'],['bio-ribosome',1,'核糖体'],['bio-nucleus',1,'细胞核'],['bio-mitochondrion',1,'线粒体'],['bio-chloroplast',1,'叶绿体（绿色部分）'],['bio-dna',1,'细胞核 DNA']],'组成（分工协作）',
      '叶绿体只存在于绿色植物细胞；成熟植物细胞有大液泡；低等植物还有中心体。','',''),
    recipe('bio-cell-prok','bio','原核细胞（细菌型示意）','原核细胞','原核细胞',
      '细胞膜、细胞质基质、核糖体和拟核（环状 DNA）构成原核细胞，没有核膜包被的细胞核和膜结合细胞器。',
      ['细胞膜形成边界','细胞质基质 + 核糖体','环状 DNA 集中在拟核','多数还有细胞壁（支原体无）'],
      [['bio-membrane',1,'细胞膜'],['bio-cytoplasm',1,'细胞质基质'],['bio-ribosome',1,'核糖体'],['bio-dna',1,'拟核环状 DNA']],'组成（分工协作）',
      '原核细胞只有核糖体这一种细胞器；蓝细菌无叶绿体但含光合片层与叶绿素、藻蓝素。','','')
  ];
  var BIO_COMPARES = [
    cmp('bio-cmp-cell','bio','真核细胞 vs 原核细胞',['真核细胞','原核细胞'],[
      {dim:'细胞核',a:'有以核膜为界限的细胞核（有核仁、染色质）',b:'无核膜，只有拟核（环状 DNA 集中区域）'},
      {dim:'细胞器',a:'有核糖体、线粒体、叶绿体、内质网、高尔基体等',b:'只有核糖体（无膜结合细胞器）'},
      {dim:'细胞壁',a:'动物无；植物为纤维素和果胶；真菌为几丁质',b:'多数细菌为肽聚糖；支原体无细胞壁'},
      {dim:'遗传物质',a:'DNA 与蛋白质结合成染色质/染色体',b:'DNA 裸露、环状，可含小环状质粒'},
      {dim:'增殖方式',a:'有丝分裂、减数分裂、无丝分裂',b:'二分裂'},
      {dim:'代表生物',a:'动物、植物、真菌',b:'细菌、蓝细菌、支原体'}
    ],'根本区别：有无以核膜为界限的细胞核。病毒无细胞结构，两者都不是。',['bio-membrane','bio-ribosome','bio-nucleus','bio-nucleoid']),
    cmp('bio-cmp-plant-animal','bio','植物细胞 vs 动物细胞',['植物细胞','动物细胞'],[
      {dim:'细胞壁',a:'有（纤维素和果胶）',b:'无'},
      {dim:'叶绿体',a:'绿色部分有',b:'无'},
      {dim:'液泡',a:'成熟细胞有大液泡',b:'一般无（或很小）'},
      {dim:'中心体',a:'低等植物有',b:'有'},
      {dim:'储能多糖',a:'淀粉',b:'糖原'},
      {dim:'共同结构',a:'细胞膜、细胞质、细胞核、线粒体、核糖体、内质网、高尔基体',b:'细胞膜、细胞质、细胞核、线粒体、核糖体、内质网、高尔基体'}
    ],'植物细胞“三件套”差异：细胞壁、叶绿体、大液泡；呼吸与遗传的共有结构两边都有。',['bio-cellwall','bio-chloroplast','bio-membrane','bio-nucleus']),
    cmp('bio-cmp-dna-rna','bio','DNA vs RNA',['DNA','RNA'],[
      {dim:'五碳糖',a:'脱氧核糖',b:'核糖'},
      {dim:'含氮碱基',a:'A、T、C、G',b:'A、U、C、G'},
      {dim:'链结构',a:'通常双螺旋双链',b:'通常单链（可局部折叠）'},
      {dim:'分布',a:'主要在细胞核，线粒体/叶绿体也有',b:'主要在细胞质'},
      {dim:'功能',a:'遗传信息的主要载体',b:'传递遗传信息、参与蛋白质合成'}
    ],'先看五碳糖和碱基：DNA 有 T 无 U，RNA 有 U 无 T；再记链数与分布。',['bio-dna','bio-rna','bio-nucleotide']),
    cmp('bio-cmp-protein-nucleic','bio','蛋白质 vs 核酸',['蛋白质','核酸'],[
      {dim:'基本单位',a:'氨基酸',b:'核苷酸'},
      {dim:'连接方式',a:'肽键（脱水缩合）',b:'磷酸二酯键'},
      {dim:'主要元素',a:'C、H、O、N（部分含 S）',b:'C、H、O、N、P'},
      {dim:'主要功能',a:'生命活动的主要承担者（结构、催化、运输、调节、免疫）',b:'遗传信息的携带者，参与遗传信息传递与表达'}
    ],'两者的最小单位不同、连接键不同、功能不同；都由单体聚合而成。',['bio-amino','bio-nucleotide','bio-dna','bio-rna']),
    cmp('bio-cmp-monomer-polymer','bio','单体 vs 聚合物',['单体 / 基本单位','聚合物 / 组装产物'],[
      {dim:'蛋白质线',a:'氨基酸',b:'多肽 / 蛋白质'},
      {dim:'核酸线',a:'核苷酸',b:'DNA / RNA'},
      {dim:'多糖线',a:'葡萄糖',b:'淀粉 / 糖原 / 纤维素'},
      {dim:'脂质线',a:'甘油 + 脂肪酸',b:'脂肪（甘油三酯，非严格聚合物）'},
      {dim:'连接与方向',a:'脱水缩合（或酯化）',b:'水解可拆回单体；顺序/分支不同则产物不同'}
    ],'抓“最小单位—连接方式—空间结构—功能”四步，就能把生物大分子串成一条线。',['bio-amino','bio-nucleotide','bio-glucose','bio-glycerol','bio-fattyacid']),
    cmp('bio-cmp-respiration','bio','有氧呼吸 vs 无氧呼吸',['有氧呼吸','无氧呼吸'],[
      {dim:'主要场所',a:'第一阶段在细胞质基质；第二、三阶段主要在线粒体（线粒体基质、内膜）',b:'全过程在细胞质基质'},
      {dim:'条件',a:'需要 O₂ 和相应酶；真核细胞主要在线粒体，部分原核细胞无线粒体也能进行',b:'不需要 O₂；需要相应酶（乳酸型或酒精型）'},
      {dim:'分解程度',a:'葡萄糖彻底氧化分解为 CO₂ 和 H₂O',b:'葡萄糖不彻底分解，生成乳酸，或酒精 + CO₂'},
      {dim:'能量释放',a:'释放大量能量，生成大量 ATP（第三阶段释放最多）',b:'释放少量能量，只生成少量 ATP'},
      {dim:'典型产物',a:'CO₂ + H₂O + 大量 ATP',b:'乳酸（动物、马铃薯块茎、甜菜块根、乳酸菌等）或酒精 + CO₂（酵母菌、多数植物等）'},
      {dim:'共同点',a:'第一阶段都是葡萄糖分解为丙酮酸，在细胞质基质进行，都产生少量 ATP',b:'第一阶段都是葡萄糖分解为丙酮酸，在细胞质基质进行，都产生少量 ATP'}
    ],'先抓“场所—条件—分解程度—产物”：有氧彻底、线粒体主战场；无氧不彻底、只在细胞质基质，且第一阶段相同。',['bio-glucose','bio-mitochondrion','bio-cytoplasm']),
    cmp('bio-cmp-photo-resp','bio','光合作用 vs 细胞呼吸',['光合作用','细胞呼吸'],[
      {dim:'场所',a:'叶绿体（类囊体薄膜 + 叶绿体基质）',b:'细胞质基质 + 线粒体（有氧呼吸）；无氧呼吸只在细胞质基质'},
      {dim:'条件',a:'光照、色素和酶',b:'有光无光都进行，需要酶'},
      {dim:'物质变化',a:'CO₂ + H₂O → 有机物（CH₂O）+ O₂',b:'有机物 + O₂ → CO₂ + H₂O；无氧时生成乳酸或酒精 + CO₂'},
      {dim:'能量变化',a:'光能 → 有机物中稳定的化学能',b:'有机物中化学能 → 热能 + ATP'},
      {dim:'元素去向',a:'O₂ 中的氧全部来自水的光解；有机物中的碳来自 CO₂',b:'产物 CO₂ 中的氧来自葡萄糖和水；H₂O 中的氧来自 O₂（有氧呼吸）'},
      {dim:'联系',a:'光合产物 O₂ 可供呼吸利用；呼吸产生的 CO₂ 可供光合固定，物质循环、能量单向流动',b:'光合产物 O₂ 可供呼吸利用；呼吸产生的 CO₂ 可供光合固定，物质循环、能量单向流动'}
    ],'光合是“储能的合成代谢”，呼吸是“释能的分解代谢”；两者互为原料与产物，但能量不能循环逆流。',['bio-chloroplast','bio-mitochondrion','bio-glucose']),
    cmp('bio-cmp-mitosis-meiosis','bio','有丝分裂 vs 减数分裂',['有丝分裂','减数分裂'],[
      {dim:'发生范围',a:'体细胞、原始生殖细胞均可进行',b:'原始生殖细胞形成成熟生殖细胞时'},
      {dim:'分裂次数',a:'一次',b:'连续两次（减Ⅰ、减Ⅱ）'},
      {dim:'同源染色体行为',a:'存在但不联会、不分离，也不交叉互换',b:'减Ⅰ前期联会形成四分体，可交叉互换；减Ⅰ后期同源染色体分离'},
      {dim:'着丝粒变化',a:'后期着丝粒分裂，姐妹染色单体分开',b:'减Ⅰ着丝粒不分裂；减Ⅱ后期着丝粒分裂'},
      {dim:'子细胞',a:'2 个，染色体数目与母细胞相同',b:'4 个（或 1 个卵细胞 + 3 个极体），染色体数目减半'},
      {dim:'遗传多样性',a:'子细胞与母细胞遗传信息基本相同',b:'非同源染色体自由组合 + 交叉互换，产生配子多样性'}
    ],'看“同源染色体有没有配对和分离”就能区分：有丝不配对，减数减Ⅰ配对分离、减Ⅱ姐妹染色单体分开。',['bio-nucleus','bio-dna']),
    cmp('bio-cmp-plant-animal-mitosis','bio','植物细胞 vs 动物细胞有丝分裂',['植物细胞有丝分裂','动物细胞有丝分裂'],[
      {dim:'前期纺锤体形成',a:'两极发出纺锤丝形成纺锤体（高等植物无中心体）',b:'中心体（两组中心粒）发出星射线形成纺锤体'},
      {dim:'末期细胞质分裂',a:'赤道板位置形成细胞板，向四周扩展形成新细胞壁',b:'细胞膜从中央向内凹陷，缢裂为两个子细胞'},
      {dim:'中心体',a:'高等植物无中心体；低等植物有',b:'有中心体'},
      {dim:'细胞壁',a:'有细胞壁，分裂末期需形成新细胞壁',b:'无细胞壁'},
      {dim:'相同点',a:'间期完成 DNA 复制和有关蛋白质合成；前期核膜、核仁消失，中期着丝粒排列在赤道板，后期着丝粒分裂，末期重建核膜核仁',b:'间期完成 DNA 复制和有关蛋白质合成；前期核膜、核仁消失，中期着丝粒排列在赤道板，后期着丝粒分裂，末期重建核膜核仁'}
    ],'动植物有丝分裂的差别集中在“前期纺锤体来源”和“末期胞质分裂方式”，染色体行为本身相同。',['bio-cellwall','bio-membrane','bio-nucleus']),
    cmp('bio-cmp-transform-phage','bio','肺炎链球菌转化实验 vs 噬菌体侵染实验',['肺炎链球菌转化实验','噬菌体侵染细菌实验'],[
      {dim:'实验材料',a:'R 型（无荚膜、无致病性）与 S 型（有荚膜、有致病性）肺炎链球菌、小鼠',b:'T2 噬菌体、大肠杆菌'},
      {dim:'关键方法',a:'格里菲思体内转化（小鼠）+ 艾弗里体外转化（把 S 型菌的 DNA、蛋白质、多糖等分别加入 R 型菌）',b:'同位素标记法：³⁵S 标记蛋白质、³²P 标记 DNA，分别侵染后搅拌离心'},
      {dim:'自变量',a:'加热杀死的 S 型菌中不同成分（DNA、蛋白质等）',b:'被标记的是噬菌体的蛋白质还是 DNA'},
      {dim:'结果与结论',a:'只有加入 S 型 DNA 的组出现 S 型转化菌，说明 DNA 是使 R 型菌产生稳定遗传变化的物质',b:'³²P 主要分布在沉淀物（细菌），³⁵S 主要分布在上清液；噬菌体 DNA 进入细菌、蛋白质留在外面，证明 DNA 是遗传物质'},
      {dim:'对照思想',a:'体内转化作铺垫，体外转化设置不同成分相互对照和空白对照',b:'两组相互对照；搅拌使吸附在细菌外的噬菌体蛋白质与细菌分离，离心按密度分层'},
      {dim:'注意点',a:'加热杀死 S 型菌但 DNA 未失活；体外转化需提纯并排除其他物质干扰',b:'保温时间不宜过短或过长；³²P 组沉淀物也可能有少量放射性，³⁵S 组上清液放射性高'}
    ],'两者都把“DNA 是遗传物质”从推断推进到实验证据：肺炎链球菌转化是“分离提纯看哪种成分起作用”，噬菌体侵染是“同位素标记看谁进入细菌”。',['bio-dna','bio-rna','bio-ribosome']),
    cmp('bio-cmp-dna-transcription','bio','DNA 复制 vs 转录',['DNA 复制','转录'],[
      {dim:'主要场所',a:'主要在细胞核（线粒体、叶绿体也有）',b:'主要在细胞核（线粒体、叶绿体、原核细胞细胞质也有）'},
      {dim:'模板',a:'DNA 的两条链都作模板',b:'DNA 的一条链（模板链）作模板'},
      {dim:'原料',a:'4 种脱氧核苷酸',b:'4 种核糖核苷酸'},
      {dim:'酶',a:'解旋酶、DNA 聚合酶等',b:'RNA 聚合酶等'},
      {dim:'产物',a:'2 个完全相同的 DNA 分子（半保留复制）',b:'一条单链 RNA（mRNA、tRNA、rRNA 等）'},
      {dim:'碱基配对',a:'A—T、T—A、C—G、G—C',b:'A—U、T—A、C—G、G—C'}
    ],'复制是“双链→双链、保遗传信息”，转录是“单链→单链 RNA、传遗传信息”；模板、原料、酶和配对方式都不同。',['bio-dna','bio-rna','bio-nucleotide'])
  ];

  /* ================= 化学：原子 / 离子 / 电子 → 分子 / 晶体 ================= */
  var CHEM_UNITS = [
    unit('chem-H','氢原子','H','#e8eef6','sphere','原子','相对半径 0.32 · 常见价键数 1',{ink:'#101820',radius:0.32}),
    unit('chem-C','碳原子','C','#5d6775','sphere','原子','相对半径 0.62 · 常见价键数 4',{ink:'#ffffff',radius:0.62}),
    unit('chem-N','氮原子','N','#4f7fe8','sphere','原子','相对半径 0.58 · 常见价键数 3',{ink:'#ffffff',radius:0.58}),
    unit('chem-O','氧原子','O','#ef5350','sphere','原子','相对半径 0.55 · 常见价键数 2',{ink:'#ffffff',radius:0.55}),
    unit('chem-F','氟原子','F','#5fd38d','sphere','原子','相对半径 0.50 · 常见价键数 1',{ink:'#082016',radius:0.50}),
    unit('chem-Cl','氯原子','Cl','#34b37a','sphere','原子','相对半径 0.80 · 常见价键数 1',{ink:'#04170e',radius:0.80}),
    unit('chem-S','硫原子','S','#e2b93b','sphere','原子','相对半径 0.88 · 常见价键数 2/6',{ink:'#241b04',radius:0.88}),
    unit('chem-Na','钠原子/离子','Na','#a78bfa','sphere','离子/原子','Na 原子易失 1 个电子形成 Na⁺',{ink:'#120c22',radius:1.15}),
    unit('chem-Ca','钙原子/离子','Ca','#c7a252','sphere','离子/原子','Ca 原子易失 2 个电子形成 Ca²⁺',{ink:'#241a05',radius:1.05}),
    unit('chem-Fe','铁原子/离子','Fe','#d97742','sphere','离子/原子','常见 Fe²⁺ / Fe³⁺',{ink:'#ffffff',radius:0.78}),
    unit('chem-Cu','铜原子/离子','Cu','#c47a4d','sphere','离子/原子','常见 Cu²⁺',{ink:'#ffffff',radius:0.76}),
    unit('chem-electron','电子','e⁻','#ffe066','sphere','亚原子粒子','带 1 个单位负电荷，质量极小；原子核外电子排布决定化学性质。',{ink:'#3a2a00',radius:0.18})
  ];
  var CHEM_RECIPES = [
    recipe('chem-h2o','chem','水 H₂O','水分子','H₂O','2 个 H 各提供 1 个电子，与 O 形成 2 条 O—H 极性共价单键，V 形，键角约 104.5°。',
      ['选 O 与 2 个 H','H 与 O 各共用 1 对电子','形成 2 条 O—H 单键','V 形 + O 上 2 对孤对电子'],
      [['chem-O',1,'氧原子'],['chem-H',2,'氢原子']],'极性共价单键','也可在粒子积木中打开 3D 球棍模型继续旋转。','','h2o'),
    recipe('chem-co2','chem','二氧化碳 CO₂','二氧化碳分子','CO₂','C 与 2 个 O 各形成 C=O 双键，直线形，键角 180°。',
      ['选 C 与 2 个 O','C 与每个 O 共用 2 对电子','形成 2 条 C=O 双键','直线形'],
      [['chem-C',1,'碳原子'],['chem-O',2,'氧原子']],'极性共价双键','分子虽含极性键，但空间对称、整体非极性。','','co2'),
    recipe('chem-ch4','chem','甲烷 CH₄','甲烷分子','CH₄','C 的 4 个价键全部与 H 形成 C—H 单键，正四面体形，键角 109.5°。',
      ['选 C 与 4 个 H','C 与每个 H 共用 1 对电子','形成 4 条 C—H 单键','正四面体形'],
      [['chem-C',1,'碳原子'],['chem-H',4,'氢原子']],'极性共价单键','CH₄ 正四面体对称，整体非极性。','','ch4'),
    recipe('chem-nh3','chem','氨 NH₃','氨分子','NH₃','N 与 3 个 H 形成 N—H 单键，N 上保留 1 对孤对电子，三角锥形。',
      ['选 N 与 3 个 H','N 与每个 H 共用 1 对电子','形成 3 条 N—H 单键','三角锥形'],
      [['chem-N',1,'氮原子'],['chem-H',3,'氢原子']],'极性共价单键','N 还有 1 对孤对电子，能与 H⁺ 结合成 NH₄⁺。','','nh3'),
    recipe('chem-o2','chem','氧气 O₂','氧气分子','O₂','2 个 O 共用 2 对电子，形成 O=O 双键。',
      ['选 2 个 O','共用 2 对电子','形成 O=O 双键','非极性分子'],
      [['chem-O',2,'氧原子']],'非极性共价双键','实验室可用过氧化氢或高锰酸钾制氧气。','','o2'),
    recipe('chem-c6h6','chem','苯 C₆H₆','苯分子','C₆H₆','6 个 C 连成平面正六边形环，每个 C 再连 1 个 H；碳碳键完全相同，形成大 π 键。',
      ['6 个 C 连成六元环','每个 C 连 1 个 H','碳碳键完全相同（大 π 键）','平面正六边形'],
      [['chem-C',6,'碳原子'],['chem-H',6,'氢原子']],'碳碳键完全相同（大 π 键）','凯库勒式只是画法；真实苯中 6 个碳碳键完全相同。','','c6h6'),
    recipe('chem-nacl','chem','氯化钠 NaCl','离子化合物','NaCl','Na 失 1 个电子形成 Na⁺，Cl 得 1 个电子形成 Cl⁻，通过离子键按 1:1 结合成离子晶体。',
      ['Na 失 1 个电子 → Na⁺','Cl 得 1 个电子 → Cl⁻','Na⁺ 与 Cl⁻ 静电作用','按 1:1 延伸成离子晶体'],
      [['chem-Na',1,'钠离子 Na⁺'],['chem-Cl',1,'氯离子 Cl⁻']],'离子键（静电作用）','离子键没有方向性；NaCl 中不存在 NaCl 分子。','','nacl'),
    recipe('chem-h2so4','chem','硫酸 H₂SO₄','硫酸分子','H₂SO₄','2 个 H、1 个 S、4 个 O 通过共价键结合；S 为中心，含 S=O 与 S—O—H。',
      ['选 1 个 S','连接 4 个 O','2 个 O 再各连 1 个 H','形成 H₂SO₄ 分子'],
      [['chem-S',1,'硫原子'],['chem-O',4,'氧原子'],['chem-H',2,'氢原子']],'共价键','硫酸是强酸，水溶液中电离出 H⁺ 与 SO₄²⁻。','','')
  ];
  var CHEM_COMPARES = [
    cmp('chem-cmp-atom-ion','chem','原子 vs 离子',['原子','离子'],[
      {dim:'电性',a:'电中性（质子数 = 核外电子数）',b:'带电（阳离子失电子、阴离子得电子）'},
      {dim:'结构',a:'质子数决定元素种类',b:'电子层结构常达到稳定结构（如 8 电子）'},
      {dim:'表示',a:'元素符号（如 Na、Cl）',b:'离子符号（如 Na⁺、Cl⁻）'},
      {dim:'联系',a:'原子得失电子可变成离子',b:'离子得/失电子可变回原子'}
    ],'先看质子数与电子数是否相等：相等是原子，不等是离子。',['chem-Na','chem-Cl','chem-electron']),
    cmp('chem-cmp-bond','chem','共价键 vs 离子键',['共价键','离子键'],[
      {dim:'形成方式',a:'原子间共用电子对',b:'阴、阳离子间静电作用'},
      {dim:'方向性/饱和性',a:'有方向性和饱和性',b:'没有方向性和饱和性'},
      {dim:'常见物质',a:'非金属单质、共价化合物（H₂O、CO₂、CH₄）',b:'活泼金属与活泼非金属形成的离子化合物（NaCl、MgO）'},
      {dim:'表示',a:'可用结构式/电子式表示共用电子对',b:'常用离子符号表示'}
    ],'共价键“共用”，离子键“得失后静电吸引”。',['chem-H','chem-O','chem-Na','chem-Cl']),
    cmp('chem-cmp-crystal','chem','分子晶体 vs 离子晶体',['分子晶体','离子晶体'],[
      {dim:'构成微粒',a:'分子',b:'阴、阳离子'},
      {dim:'微粒间作用力',a:'分子间作用力（范德华力、氢键）',b:'离子键'},
      {dim:'熔沸点',a:'一般较低（如干冰升华、冰融化）',b:'一般较高（如 NaCl 熔点 801 ℃）'},
      {dim:'导电性',a:'熔融或固态一般不导电（部分溶于水可电离）',b:'固态不导电，熔融或水溶液导电'},
      {dim:'例子',a:'CO₂、H₂O、O₂',b:'NaCl、CaO'}
    ],'先判构成微粒：分子掌握分子间作用力，离子靠离子键。',['chem-C','chem-O','chem-Na','chem-Cl']),
    cmp('chem-cmp-pure','chem','单质 vs 化合物',['单质','化合物'],[
      {dim:'元素组成',a:'只含一种元素',b:'含两种或两种以上元素'},
      {dim:'例子',a:'O₂、N₂、Fe、C',b:'H₂O、CO₂、NaCl、CH₄'},
      {dim:'微观组成',a:'可由原子或同种原子构成的分子/晶体组成',b:'由不同元素的原子或离子组成'},
      {dim:'注意',a:'O₂ 与 O₃ 是不同单质，混合是混合物',b:'由同种元素组成的化合物如 H₂O₂ 仍属化合物'}
    ],'单质看元素种类是否只有一种；化合物至少两种元素。',['chem-O','chem-H','chem-C','chem-Na'])
  ];

  /* ================= 物理：实验元件 → 装置 / 电路 ================= */
  var PHY_UNITS = [
    unit('phy-power','电源','E','#f0b429','square','电学元件','提供电压/电能，如电池、学生电源；串联电路中是电压源头。'),
    unit('phy-wire','导线','—','#8fa3b8','rod','电学元件','连接各元件，形成电流路径；连接时检查接线柱与量程。'),
    unit('phy-switch','开关','S','#4aa8ff','chip','电学元件','控制电路通断；连接电路时先断开开关。'),
    unit('phy-resistor','定值电阻','R','#ef8a5d','chip','电学元件','阻值固定，常用于欧姆定律与伏安法测电阻。'),
    unit('phy-bulb','小灯泡','L','#ffe066','sphere','电学元件','消耗电能发光；额定电压/电流，注意量程与保护。'),
    unit('phy-ammeter','电流表','A','#2ec4c9','chip','电学仪表','串联在被测电路中，内阻很小，不能直接接在电源两端。'),
    unit('phy-voltmeter','电压表','V','#9b7bf0','chip','电学仪表','并联在被测元件两端，内阻很大。'),
    unit('phy-rheostat','滑动变阻器','R滑','#7dd3fc','chip','电学元件','通过改变接入电阻控制电流/电压；接线“一上一下”。'),
    unit('phy-conductor','通电导体棒','I','#22d3ee','rod','通电导体','通以电流的导体棒，在匀强磁场中受安培力 F=BIL sinθ；有效长度 L 为导体在磁场中的长度，方向由左手定则判断。'),
    unit('phy-incline','斜面','θ','#39b97c','rod','力学装置','提供可控倾角，研究匀变速直线运动或牛顿第二定律。'),
    unit('phy-cart','小车','m','#4aa8ff','square','力学装置','运动研究对象；质量可加砝码改变。'),
    unit('phy-spring','弹簧','k','#f0b429','wave','力学装置','弹性形变遵循胡克定律 F=kx（弹性限度内）。'),
    unit('phy-weight','钩码','G','#ef5d5d','sphere','力学装置','提供已知重力，用来拉伸弹簧或作为拉力来源。'),
    unit('phy-ticker','打点计时器','T','#8b5cf6','chip','力学装置','按固定时间间隔在纸带上打点，用于测速度、加速度。'),
    unit('phy-tape','纸带','…','#e8eef6','rod','力学数据','记录运动轨迹与时间间隔；用逐差法求加速度。'),
    unit('phy-ruler','刻度尺','cm','#b6c2d2','rod','测量工具','测量纸带点距或弹簧伸长量；读数要估读到分度值下一位。'),
    unit('phy-source','光源','F','#ffe066','sphere','光学元件','提供可见光；在光具座上与透镜、光屏共轴放置。'),
    unit('phy-lens','凸透镜','f','#4aa8ff','ring','光学元件','对光有会聚作用；成像规律由物距 u 与焦距 f 决定。'),
    unit('phy-screen','光屏','屏','#e8eef6','square','光学元件','承接实像；虚像不能在光屏上呈现。'),
    unit('phy-prism','三棱镜','棱','#c084fc','hex','光学元件','可见光色散：白光经三棱镜后紫光偏折最大、红光偏折最小；也可用于改变光路与观察全反射。'),
    unit('phy-bench','光具座','座','#8fa3b8','rod','光学装置','固定光源、透镜、光屏并读出位置，保证共轴等高。'),
    unit('phy-magnet','条形磁铁','N','#e05d5d','square','磁场源','提供磁场；N 极与 S 极磁场方向相反，靠近或远离线圈时磁通量增减不同。'),
    unit('phy-coil','螺线管','匝','#f0b35a','hex','感应元件','多匝线圈；匝数越多感应电动势越大，感应电流方向用安培定则结合楞次定律判断。'),
    unit('phy-galvanometer','灵敏电流计','G','#7fd6a8','ring','检测仪表','指针偏转方向反映感应电流方向，偏转幅度反映感应电流和电动势的大小。'),
    unit('phy-transformer','变压器','n','#f59e0b','hex','变压装置','利用电磁感应改变交流电压；理想变压器 U₁/U₂=n₁/n₂、P入=P出，只能改变交流电压。'),
    unit('phy-transmission-line','输电线','R','#f97316','rod','输电线路','远距离输送电能的导线存在电阻 R线；I=P/U₂，线损 P损=I²R线。'),
    unit('phy-ac-generator','交流发电机','~','#22d3ee','ring','电源装置','线圈在匀强磁场中匀速转动产生正弦式交变电动势；峰值 Em=NBSω，有效值 E=Em/√2。'),
    unit('phy-ac-source','交流电源','~','#22d3ee','chip','电源装置','输出正弦式交变电压 u=U_m sin ωt，有效值 U=U_m/√2、频率 f=1/T；接 R、L、C 时分别产生电流与相位差。'),
    unit('phy-slip-ring','滑环与电刷','↻','#f0b35a','ring','导电部件','把转动线圈产生的电流引到外电路：滑环随线圈转动、电刷固定，交流电由此输出。'),
    unit('phy-capacitor','电容器','C','#fbbf24','chip','储能元件','储存电荷与电场能；对交变电流的阻碍叫容抗 X_C=1/(2πfC)，电容越大、频率越高，容抗越小；与电感组成 LC 回路时 T=2π√(LC)。'),
    unit('phy-inductor','电感线圈','L','#a78bfa','ring','储能元件','通过自感阻碍电流变化，储存磁场能；对交变电流的阻碍叫感抗 X_L=2πfL，自感越大、频率越高，感抗越大；与电容器组成 LC 振荡回路并向天线辐射电磁波。'),
    unit('phy-microphone','话筒','话','#34d399','chip','信号输入','把声音转换成音频电流信号，频率等于声波频率，是无线电发射的输入信号。'),
    unit('phy-modulator','调制器','调','#fbbf24','chip','信号处理','把音频信号加载到高频载波上：调幅（AM）改变载波振幅，调频（FM）改变载波频率。'),
    unit('phy-antenna','天线','天','#84cc16','rod','辐射元件','开放电路：把高频已调电流以电磁波形式辐射出去，也能接收空间中的无线电波。'),
    unit('phy-tuner','调谐回路','谐','#22d3ee','ring','选台电路','可调 LC 回路：固有频率 f_t 与接收电磁波频率 f_c 相等时发生电谐振，完成选台。'),
    unit('phy-speaker','扬声器','声','#fb7185','square','信号输出','把解调得到的音频电流还原成声音；解调器从高频已调波中取出低频音频信号。'),
    unit('phy-dee','D 形盒','D','#38bdf8','hex','加速装置','两个半圆形金属盒，粒子在盒内做半圆运动；最大回旋半径等于 D 形盒半径 R。'),
    unit('phy-hv-ac','高频交变电源','~','#fbbf24','chip','电源装置','频率等于粒子回旋频率 f=qB/(2πm)，使粒子每半周经过窄缝时都被加速。'),
    unit('phy-ion-source','离子源','+','#34d399','chip','粒子源','在回旋加速器中心产生并注入质子、氘核或 α 粒子等带电粒子。'),
    unit('phy-accelerator-plate','加速电极板','U','#f87171','chip','加速装置','两块带孔平行金属板，间加加速电压 U，使离子从静止加速：qU=½mv²，v=√(2qU/m)。'),
    unit('phy-detector','探测板','D','#fbbf24','square','探测装置','放在磁场偏转区末端，记录离子落点；狭缝到落点的距离 x=2r，用来求半径 r 与比荷 m/q。'),
    unit('phy-velocity-selector','速度选择器','VS','#14b8a6','chip','筛选装置','上下极板间 E 竖直向下、B₁ 垂直纸面向里；只有 v=E/B₁ 的离子受力平衡沿直线通过狭缝，与 m、q 无关。'),
    unit('phy-ldr','光敏电阻','LDR','#fbbf24','chip','敏感元件','光照越强电阻越小：R=10 kΩ×(E_v/10 lx)^−0.6；与 R_p 分压把光照变化转换为电压变化。'),
    unit('phy-ntc','NTC 热敏电阻','NTC','#fb7185','chip','敏感元件','温度升高电阻减小：R=R₂₅·exp[3950(1/T−1/298.15)]；与 R_p 分压把温度变化转换为电压变化。'),
    unit('phy-hall','霍尔元件','H','#22d3ee','chip','敏感元件','U_H=kIB（k=20 mV/(mA·T)），把磁感应强度与控制电流转换为霍尔电压，可做磁控开关与测速。'),
    unit('phy-relay','电磁继电器','J','#34d399','square','控制元件','由比较电路驱动，吸合或释放带动常闭、常开触点，实现弱电控制强电的自动控制。'),
    unit('phy-magnet-wheel','磁极转轮','N/S','#f472b6','ring','测速部件','4 个磁极随转轮旋转，每转输出 4 个脉冲，f=nN/60；由脉冲频率反求转速。')
  ];
  var PHY_RECIPES = [
    recipe('phy-series','phy','串联电路','串联电路','I=I₁=I₂, U=U₁+U₂, R=R₁+R₂',
      '各元件首尾顺次连接成一条电流路径：电流处处相等，总电压等于各部分电压之和。',
      ['选电源与开关','导线把灯泡首尾顺次相连','电流表串联接入','闭合开关观察亮度与读数'],
      [['phy-power',1,'电源'],['phy-switch',1,'开关'],['phy-bulb',2,'小灯泡'],['phy-wire',4,'导线']],'导线连接',
      '串联电路中一个元件断路，整个电路断路；灯泡亮度随电阻分配电压。','circuit',''),
    recipe('phy-parallel','phy','并联电路','并联电路','U=U₁=U₂, I=I₁+I₂, 1/R=1/R₁+1/R₂',
      '各支路两端分别接在一起：各支路电压相等，干路电流等于各支路电流之和。',
      ['电源与开关接干路','两条支路各接一个灯泡','检查支路电压相同','比较支路与干路电流'],
      [['phy-power',1,'电源'],['phy-switch',1,'开关'],['phy-bulb',2,'小灯泡'],['phy-wire',6,'导线']],'导线连接',
      '家庭电路中各用电器通常是并联的，互不影响。','circuit',''),
    recipe('phy-ohm-law','phy','伏安法测电阻','欧姆定律实验','R = U / I',
      '电流表串联测电流，电压表并联测电压，滑动变阻器改变电流/电压，多测几组求 R=U/I。',
      ['断开开关，按电路图连接','电流表串联、电压表并联','滑动变阻器一上一下接入','闭合开关，记录多组 U、I'],
      [['phy-power',1,'电源'],['phy-switch',1,'开关'],['phy-resistor',1,'定值电阻'],['phy-ammeter',1,'电流表（串联）'],['phy-voltmeter',1,'电压表（并联）'],['phy-rheostat',1,'滑动变阻器'],['phy-wire',5,'导线']],'导线连接',
      '电流表不能直接接电源两极；电压表可并在电源两端测电源电压；读数先看量程再读分度值。','circuit',''),
    recipe('phy-incline','phy','斜面小车（匀变速运动）','斜面小车实验','a = Δx / T²（逐差法）',
      '小车沿斜面下滑，打点计时器在纸带上记录位置，用逐差法或 v-t 图像求加速度。',
      ['按实验图安装斜面、打点计时器','小车连接纸带，先接通电源','释放小车打出一条纸带','测点距，逐差法求 a'],
      [['phy-incline',1,'斜面'],['phy-cart',1,'小车'],['phy-ticker',1,'打点计时器'],['phy-tape',1,'纸带'],['phy-ruler',1,'刻度尺']],'装置连接',
      '先接通电源后释放小车；纸带点距增大说明加速；注意有效数字与单位。','incline',''),
    recipe('phy-spring','phy','探究弹簧形变','胡克定律实验','F = kx',
      '弹簧悬挂钩码静止时弹力等于钩码重力，测弹簧伸长量 x，作 F-x 图像，斜率即劲度系数 k。',
      ['弹簧上端固定、下端挂钩码','记录原长与各次伸长量','静止时 F=G','作 F-x 图像求斜率 k'],
      [['phy-spring',1,'弹簧'],['phy-weight',4,'钩码'],['phy-ruler',1,'刻度尺']],'装置连接',
      '必须在弹性限度内；弹簧自重影响可用图像法处理；x 是伸长量不是总长。','spring',''),
    recipe('phy-lens','phy','凸透镜成像','凸透镜成像实验','u>2f→倒立缩小实像；f<u<2f→倒立放大实像；u<f→正立放大虚像',
      '光源、凸透镜、光屏共轴等高，移动光屏直到像最清晰，记录物距 u、像距 v 与像的性质。',
      ['光具座上依次放光源、凸透镜、光屏','调节共轴等高','改变物距 u，移动光屏找清晰像','记录 u、v 与像的大小/倒正/虚实'],
      [['phy-source',1,'光源'],['phy-lens',1,'凸透镜'],['phy-screen',1,'光屏'],['phy-bench',1,'光具座']],'装置连接',
      '实像倒立、虚像正立；u=f 不成像；虚像不能用光屏承接，要从透镜另一侧观察。','lens',''),
    recipe('phy-induction','phy','电磁感应实验','探究感应电流产生的条件','E = N·|ΔΦ/Δt|（楞次定律：增反减同）',
      '把螺线管与灵敏电流计连成闭合回路，插入或拔出条形磁铁使穿过线圈的磁通量变化，产生感应电动势和感应电流，方向由楞次定律判断。',
      ['螺线管与灵敏电流计连成闭合回路','选磁极朝向（N/S）与运动方式','插入或拔出磁铁，观察指针偏转方向','改变匝数与速度，比较峰值电动势'],
      [['phy-magnet',1,'条形磁铁'],['phy-coil',1,'螺线管'],['phy-galvanometer',1,'灵敏电流计'],['phy-wire',2,'导线']],'电路连接',
      '磁通量变化是产生感应电流的条件；磁铁静止时无感应电流；插入/拔出、翻转磁极都会改变电流方向；匝数越多、速度越大，感应电动势越大。','em',''),
    recipe('phy-lenz','phy','楞次定律 · 动态磁通','楞次定律方向判断','E = N·|ΔΦ/Δt|（增反减同、来拒去留）',
      '条形磁铁靠近或远离螺线管时，穿过线圈的磁通量发生变化，闭合回路中产生感应电流；感应电流的磁场总要阻碍原磁通量的变化。',
      ['磁铁、螺线管与灵敏电流计连成闭合回路','选择磁极朝向与靠近/远离运动','观察指针偏转与 Φ–t 曲线变化','对比开关断开：有感应电动势但无感应电流'],
      [['phy-magnet',1,'条形磁铁'],['phy-coil',1,'螺线管'],['phy-galvanometer',1,'灵敏电流计'],['phy-switch',1,'开关'],['phy-wire',3,'导线']],'电路连接',
      '磁通量变化是产生感应电动势的原因，闭合回路才是产生感应电流的条件；增反减同、来拒去留；磁铁静止或回路断开时指针不偏转。','lenz',''),
    recipe('phy-ac','phy','交变电流 · 交流发电机','交流发电机原理','e = Em·sin(ωt)，Em = NBSω，E = Em/√2',
      '线圈在匀强磁场中绕垂直于磁场的轴匀速转动，磁通量按余弦规律变化，产生按正弦规律变化的交变电动势；经滑环与电刷输出到外电路。',
      ['把线圈放入匀强磁场并与转轴垂直','用滑环与电刷把线圈接到外电路','匀速转动线圈，观察电流方向周期性改变','改变 N、B、S、转速，比较峰值 Em 与有效值 E'],
      [['phy-ac-generator',1,'交流发电机'],['phy-slip-ring',1,'滑环与电刷'],['phy-bulb',1,'小灯泡'],['phy-wire',2,'导线']],'装置连接',
      '线圈经过中性面时磁通量最大、电动势为零且电流方向改变；与磁场平行时磁通量为零、电动势最大；有效值 E=Em/√2≈0.707Em。','ac',''),
    recipe('phy-transmission','phy','变压器与远距离输电','远距离输电系统','U₁/U₂=n₁/n₂；P损=I²R线；η=P用/P',
      '交流电源经升压变压器提高电压，通过输电线送往用户端；提高输电电压可减小输送电流，从而显著减小线损。',
      ['交流电源接入变压器原线圈','设置匝数比实现升压','经输电线输送电能','观测用户端电压、线损与效率'],
      [['phy-power',1,'交流电源'],['phy-transformer',1,'变压器'],['phy-transmission-line',1,'输电线'],['phy-bulb',1,'用户负载']],'电路连接',
      '理想变压器 P入=P出；变压器不改变恒定直流电压；远距离输电采用高压输电减小 I 和 P损=I²R线。','transformer',''),
    recipe('phy-osc','phy','电磁振荡 · 电磁波','LC 振荡回路','T = 2π√(LC)，f = 1/T，λ = c/f',
      '电容器与电感线圈组成 LC 回路：闭合开关后电荷与电流按正弦规律周期性变化，电场能与磁场能相互转化，并可由天线向外辐射电磁波。',
      ['把电容器充电到初始电压 U₀','电容器、电感线圈与开关连成闭合 LC 回路','闭合开关，观察 q、i 与电场能/磁场能相互转化','改变 L、C 比较周期 T=2π√(LC) 与波长 λ=c/f'],
      [['phy-capacitor',1,'电容器'],['phy-inductor',1,'电感线圈'],['phy-switch',1,'开关'],['phy-wire',2,'导线']],'电路连接',
      '电容器放电时电场能转化为磁场能，充电时相反；q 与 i 相位相差 T/4；理想无阻尼总能量守恒；T=2π√(LC)，提高频率需减小 L、C，λ=c/f 变短。','osc',''),
    recipe('phy-comm','phy','无线电波的发射与接收','无线电通信系统','λ = c/f_c；f_t≈f_c 时电谐振；AM 改振幅，FM 改频率',
      '话筒把声音变成音频信号，调制器把它加载到高频载波上，经天线辐射；接收天线与 LC 调谐回路在 f_t≈f_c 时发生电谐振选台，解调器取出音频并由扬声器发声。',
      ['话筒采集声音，观察低频音频波形','选择调幅 AM 或调频 FM，把音频加载到高频载波','天线辐射无线电波，比较不同载波频率对应的波长 λ=c/f_c','拖动调谐游标使 f_t≈f_c，观察电谐振与解调输出变化'],
      [['phy-microphone',1,'话筒'],['phy-modulator',1,'调制器'],['phy-antenna',2,'天线'],['phy-tuner',1,'调谐回路'],['phy-speaker',1,'扬声器']],'系统组装',
      '发射：话筒→调制器→天线；接收：天线→调谐回路（f_t=f_c 时电谐振）→解调器→扬声器；AM 改变振幅，FM 改变频率；λ=c/f_c 且 f 越高 λ 越短。','comm',''),
    recipe('phy-ampere','phy','安培力 · 磁场对通电导线的作用','安培力实验装置','F = BIL sinθ（θ 为 I 与 B 的夹角）',
      '通电导体棒放在匀强磁场中，所受安培力方向垂直于 B 与 I 决定的平面，由左手定则判断；大小 F=BIL sinθ，θ=90° 时最大 F=BIL，θ=0°/180° 或 I=0 时 F=0。',
      ['把导体棒置于匀强磁场中，连接电源、开关、滑动变阻器与电流表','闭合开关观察导体棒受力方向，用左手定则判断 ⊗ 向里 / ⊙ 向外','拖动导体改变电流方向与磁场夹角 θ，比较 F=BIL sinθ 与最大值 BIL','记录不同 B、I、L、θ 下的数据并导出 CSV'],
      [['phy-power',1,'电源'],['phy-switch',1,'开关'],['phy-rheostat',1,'滑动变阻器'],['phy-ammeter',1,'电流表'],['phy-conductor',1,'通电导体棒'],['phy-magnet',1,'匀强磁场']],'控制变量',
      '方向：左手定则（磁感线穿入掌心、四指指电流、拇指指安培力，俯视 ⊗ 向里 / ⊙ 向外）；大小：F=BIL sinθ，θ=90° 时 F=BIL 最大，θ=0°/180° 或 I=0 时 F=0；电流反向时 F 反向、大小不变。','ampere',''),
    recipe('phy-cyclo','phy','回旋加速器','回旋加速器','f = qB/(2πm)；Ekmax = q²B²R²/(2m)',
      '窄缝交变电场每半周加速一次，D 形盒内匀强磁场使粒子做半圆偏转；电源频率等于粒子回旋频率，最大动能由 R、B 与粒子比荷决定，与 U 无关。',
      ['认识两个 D 形盒与垂直盒面向里的匀强磁场 B','窄缝交变电场每半周加速一次，每穿过窄缝一次获得 qU 动能','比较质子、氘核、α 粒子的回旋频率与最大动能','增大 U 观察加速次数减少而 Ekmax 不变，增大 B 或 R 观察 Ekmax 增大'],
      [['phy-dee',2,'D 形盒'],['phy-hv-ac',1,'高频交变电源'],['phy-magnet',1,'匀强磁场'],['phy-ion-source',1,'离子源']],'装置设计',
      '电场加速：每穿过窄缝一次获得 qU 动能；磁场偏转：qvB=mv²/r → r=mv/(qB)；同步条件：f_电=f_回旋=qB/(2πm)；最大动能 Ekmax=q²B²R²/(2m)，与 U 无关。','cyclo',''),
    recipe('phy-mass','phy','质谱仪','质谱仪','r = √(2mU/q)/B；x = 2r；m/q = B²x²/(8U)',
      '离子从离子源经电压 U 加速后垂直进入匀强磁场 B，洛伦兹力提供向心力做半圆偏转，不同 m/q 的离子落在探测板不同位置。',
      ['离子源产生 ¹H⁺/²H⁺/³H⁺/α 正离子','加速电极板间电压 U 使离子获得动能 qU=½mv²','狭缝后垂直进入匀强磁场 B（⊙ 向外）做半圆偏转','比较探测板落点 x=2r：r∝√(m/q)，由 x 反推 m/q'],
      [['phy-ion-source',1,'离子源'],['phy-accelerator-plate',1,'加速电极板'],['phy-detector',1,'探测板'],['phy-magnet',1,'匀强磁场']],'装置组装',
      '先加速后偏转：v=√(2qU/m)，r=mv/(qB)=√(2mU/q)/B，x=2r；T=2πm/(qB) 与速度无关；¹H⁺:²H⁺:³H⁺ 半径比 1:√2:√3，α 与 ²H⁺ m/q 相同轨迹重合。','mass',''),
    recipe('phy-selector','phy','速度选择器与组合场','速度选择器','qE = qvB₁ → v₀ = E/B₁；qvB₂ = mv²/r → r = mv/(qB₂)，x = 2r',
      '离子先通过正交电磁场组成的速度选择器：只有速度 v=v₀=E/B₁ 的离子受力平衡沿直线穿过狭缝，再进入匀强磁场 B₂ 做半圆偏转，按比荷 m/q 分开。',
      ['离子源产生 ¹H⁺/²H⁺/³H⁺/α 正离子沿束轴射入','上板 + 下板 − 的电场 E 向下、B₁ ⊗ 向里，平衡时 qE=qvB₁ → v₀=E/B₁','v>v₀ 向上偏转被上极板截获，v<v₀ 向下偏转被下极板截获，只有 v=v₀ 通过狭缝','进入 B₂（⊙ 向外）做半圆偏转：r=mv/(qB₂)、x=2r，同一 v₀ 下 r∝m/q（H:D:T=1:2:3，α 与氘核重合）'],
      [['phy-ion-source',1,'离子源'],['phy-velocity-selector',1,'速度选择器'],['phy-magnet',1,'匀强磁场'],['phy-detector',1,'探测板']],'装置组装',
      '速度选择器只选速度：qE=qvB₁ → v₀=E/B₁，与 m、q 无关；v>v₀ 向上偏转、v<v₀ 向下偏转；分析磁场中 r=mv/(qB₂)、x=2r，同一 v₀、B₂ 下 r∝m/q，¹H⁺:²H⁺:³H⁺=1:2:3，α 与 ²H⁺ 重合。','selector',''),
    recipe('phy-sensor','phy','传感器与自动控制','传感器','U_o = U₀R_p/(R+R_p)；U_H = kIB；f = nN/60',
      '光敏电阻、NTC 热敏电阻与霍尔元件把非电学量转换为电学量：前两者经串联分压后与阈值比较，驱动继电器控制路灯或风扇；霍尔元件在阈值以上输出脉冲，由频率测转速。',
      ['光控路灯：光敏电阻与 R_p 分压，U_o<U_th 时继电器释放、常闭触点闭合点亮路灯','温控散热：NTC 与 R_p 分压，U_o≥U_th 时继电器吸合、常开触点闭合启动风扇','霍尔测速：U_H=kIB 与阈值比较，4 磁极转轮每转输出 4 个脉冲','自动扫描找临界点并记录 CSV 或保存到实验记录本'],
      [['phy-ldr',1,'光敏电阻'],['phy-ntc',1,'NTC 热敏电阻'],['phy-hall',1,'霍尔元件'],['phy-relay',1,'电磁继电器'],['phy-magnet-wheel',1,'磁极转轮']],'自动控制',
      '传感器把非电学量转换为电学量；临界电阻 R_s*=R_p(U₀/U_th−1)；常闭触点用于光控路灯（释放亮、吸合灭），常开触点用于温控散热（吸合转、释放停）；霍尔脉冲频率 f=nN/60。','sensor',''),
    recipe('phy-resonance','phy','阻抗与谐振 · 电感、电容对交变电流的作用','阻抗与谐振','X_L=2πfL；X_C=1/(2πfC)；Z=√(R²+X²)；f₀=1/(2π√(LC))',
      '电阻、电感线圈与电容器串联接在交流电源上：感抗随频率与自感增大，容抗随频率与电容增大而减小；调节频率使 XL=XC 时发生串联谐振，电流最大且电压与电流同相。',
      ['按纯电阻、RL、RC、RLC 四种模式连接或旁路 L、C','调节频率 f 观察 XL、XC 与电流 I 的变化','读取阻抗 Z 与相位 φ，比较 u 超前 i 还是 u 滞后 i','调谐到 f₀ 观察 X=0、Z=R、I 最大与 UL=UC=Q·U，记录并导出 CSV'],
      [['phy-resistor',1,'定值电阻'],['phy-inductor',1,'电感线圈'],['phy-capacitor',1,'电容器'],['phy-ac-source',1,'交流电源']],'电路连接',
      '电感“通直流、阻交流，通低频、阻高频”，感抗 X_L=2πfL；电容“隔直流、通交流，通高频、阻低频”，容抗 X_C=1/(2πfC)；RLC 串联谐振频率 f₀=1/(2π√(LC))，Q=(1/R)√(L/C)，谐振时 X=0、Z=R、I=U/R 最大且 u 与 i 同相。','resonance',''),
    recipe('phy-spectrum','phy','电磁波谱 · 电磁波的发射、传播与接收','电磁波谱','λf=c；E=hf（E=hc/λ）；λ/4 天线长度估算',
      '把电磁波源、三棱镜、光屏与接收天线放在同一套装置里：全景观察无线电波到 γ 射线的频率、波长与光子能量数量级，单独放大可见光色散，再由中波、调频与 Wi-Fi 预置联动天线长度和无线电发射接收。',
      ['在全景谱条上拖到不同波段，读取 f、λ 与 E 并验证 λf=c','切换到可见光 380–750 nm，观察三棱镜色散与颜色、能量变化','选择中波 990 kHz、调频 100 MHz、Wi-Fi 2.4 GHz 预置，比较 λ/4 天线长度','自动扫频并记录多波段数据，导出 CSV 并保存到全真数据桥'],
      [['phy-source',1,'电磁波源'],['phy-prism',1,'三棱镜'],['phy-screen',1,'光屏'],['phy-antenna',1,'接收天线']],'光路与天线',
      '电磁波谱按频率由低到高分为无线电波、红外线、可见光、紫外线、X 射线、γ 射线；真空中 λf=c≈3.00×10⁸ m/s，光子能量 E=hf=hc/λ；可见光只占约 380–750 nm，紫光频率最高、光子能量最大，红光相反；λ/4 单极天线长度随频率升高而缩短。','spectrum','')
  ];
  var PHY_COMPARES = [
    cmp('phy-cmp-series-parallel','phy','串联 vs 并联',['串联电路','并联电路'],[
      {dim:'电流路径',a:'只有一条路径',b:'两条或多条支路'},
      {dim:'电流关系',a:'I 处处相等',b:'干路 I = 各支路电流之和'},
      {dim:'电压关系',a:'U总 = 各部分电压之和',b:'各支路电压相等'},
      {dim:'电阻关系',a:'R总 = R₁ + R₂（越串越大）',b:'1/R总 = 1/R₁ + 1/R₂（越并越小）'},
      {dim:'断路影响',a:'一处断路全网断路',b:'一支路断路其他支路仍工作'}
    ],'串联“首尾相接一条路”，并联“并排接在两点间”。',['phy-power','phy-wire','phy-bulb']),
    cmp('phy-cmp-meter','phy','电流表 vs 电压表',['电流表','电压表'],[
      {dim:'接法',a:'串联在被测电路中',b:'并联在被测元件两端'},
      {dim:'内阻',a:'很小（理想为 0）',b:'很大（理想为 ∞）'},
      {dim:'注意',a:'不能直接接在电源两极',b:'可直接并在电源两端测电源电压'},
      {dim:'读数',a:'看清量程与分度值，估读',b:'看清量程与分度值，估读'}
    ],'记忆：电流表“串小”，电压表“并大”。',['phy-ammeter','phy-voltmeter','phy-power']),
    cmp('phy-cmp-image','phy','实像 vs 虚像',['实像','虚像'],[
      {dim:'形成',a:'实际光线相交而成',b:'光线的反向延长线相交而成'},
      {dim:'光屏承接',a:'能呈现在光屏上',b:'不能在光屏上呈现'},
      {dim:'倒正',a:'倒立（小孔成像、凸透镜 u>f）',b:'正立（平面镜、凸透镜 u<f）'},
      {dim:'举例',a:'照相机成像、投影仪成像',b:'平面镜成像、放大镜成像'}
    ],'凸透镜成像先看 u 与 f 的关系，再判断实像/虚像与倒正大小。',['phy-lens','phy-screen','phy-source'])
  ];

  /* ================= 数学：基本初等函数 → 组合 / 变换 ================= */
  var MATH_UNITS = [
    unit('math-linear','一次函数','y=kx+b','#f0b429','curve','函数家族 · 初中','k≠0，图象直线；k 定斜率，b 定截距。'),
    unit('math-quadratic','二次函数','y=ax²+bx+c','#4aa8ff','curve','函数家族 · 初中','a≠0，图象抛物线；顶点与对称轴决定性质。'),
    unit('math-inverse','反比例函数','y=k/x','#39b97c','curve','函数家族 · 初中','k≠0，双曲线；它是幂函数 α=−1 的情形。'),
    unit('math-power','幂函数','y=x^α','#9b7bf0','curve','函数家族 · 必修一','底数为自变量、指数为常数；都过 (1,1)。'),
    unit('math-exponential','指数函数','y=a^x','#ef5d5d','curve','函数家族 · 必修一','a>0 且 a≠1；值域 (0,+∞)，过 (0,1)。'),
    unit('math-logarithmic','对数函数','y=log_a x','#ef8a5d','curve','函数家族 · 必修一','指数函数的反函数；定义域 (0,+∞)，过 (1,0)。'),
    unit('math-trigonometric','三角函数','sin/cos/tan','#2ec4c9','wave','函数家族 · 必修一','由单位圆定义，具有周期性；sin/cos 周期 2π，tan 周期 π。'),
    unit('math-circle','单位圆','x²+y²=1','#7dd3fc','ring','几何模型','半径为 1 的圆；圆上点的坐标给出 cos 与 sin，是三角函数的最小生成模型。')
  ];
  var MATH_RECIPES = [
    recipe('math-exp-log','math','指数 ↔ 对数（互为反函数）','反函数对','y=a^x ↔ y=log_a x',
      '指数函数与对数函数互为反函数，图象关于直线 y=x 对称；定义域与值域互换。',
      ['选指数函数 a^x','交换 x、y 解出 y=log_a x','关于 y=x 对称','定义域/值域互换'],
      [['math-exponential',1,'指数函数'],['math-logarithmic',1,'对数函数']],'互为反函数',
      '在数学演示「函数家族与层级」可勾选“与反函数同屏”直接看对称。','family',''),
    recipe('math-linear-quad','math','一次 → 二次（退化关系）','二次函数族','y=ax²+bx+c (a≠0)',
      '二次函数在 a=0 时退化为一次函数（或常数函数）；a≠0 才保留二次项。',
      ['取二次项 ax²','a=0 时退化为 bx+c','a≠0 保持抛物线','比较开口与直线'],
      [['math-linear',1,'一次函数'],['math-quadratic',1,'二次函数']],'退化 / 推广',
      '一次函数是“均匀变化”，二次函数是“平方变化”。','family',''),
    recipe('math-quad-power','math','二次 ↔ 幂函数（伸缩平移）','二次函数','y=a(x−h)²+k',
      '二次函数 y=ax²+bx+c 可由幂函数 y=x² 经伸缩、平移得到；幂函数把指数推广到任意常数 α。',
      ['基础模型 y=x²（幂函数 α=2）','伸缩：a·x²','平移：a(x−h)²+k','顶点 (h,k)、对称轴 x=h'],
      [['math-power',1,'幂函数'],['math-quadratic',1,'二次函数']],'伸缩 / 平移',
      '幂函数 α=2 是最小模型，二次函数是它在平移伸缩下的家族。','family',''),
    recipe('math-trig-circle','math','单位圆 → 三角函数','三角函数','sin θ=y, cos θ=x, tan θ=y/x',
      '单位圆上终边与圆交点的坐标 (x,y) 给出 cos θ=x、sin θ=y；角度周而复始产生周期性。',
      ['画单位圆','终边与圆交于 P(x,y)','cos θ=x，sin θ=y','tan θ=y/x，周期 2π / π'],
      [['math-circle',1,'单位圆'],['math-trigonometric',1,'三角函数']],'坐标关系',
      '三角函数与其它函数族最大不同：周期性、非单射；sin/cos 图象相位相差 π/2。','trig','')
  ];
  var MATH_COMPARES = [
    cmp('math-cmp-power-exp','math','幂函数 vs 指数函数',['幂函数 y=x^α','指数函数 y=a^x'],[
      {dim:'自变量位置',a:'底数 x 是自变量',b:'指数 x 是自变量'},
      {dim:'常数位置',a:'指数 α 是常数',b:'底数 a 是常数（a>0, a≠1）'},
      {dim:'过定点',a:'都过 (1,1)',b:'都过 (0,1)'},
      {dim:'增长特点',a:'α>0 时随 x 增大而增大',b:'a>1 时爆炸增长，最终快于任何正幂'}
    ],'看“谁在动”：底数动是幂函数，指数动是指数函数。',['math-power','math-exponential']),
    cmp('math-cmp-exp-log','math','指数函数 vs 对数函数',['指数函数 y=a^x','对数函数 y=log_a x'],[
      {dim:'定义域',a:'R',b:'(0,+∞)'},
      {dim:'值域',a:'(0,+∞)',b:'R'},
      {dim:'单调性',a:'a>1 增；0<a<1 减',b:'a>1 增；0<a<1 减'},
      {dim:'定点',a:'(0,1)',b:'(1,0)'},
      {dim:'关系',a:'与对数函数互为反函数',b:'与指数函数互为反函数，关于 y=x 对称'}
    ],'定义域与值域互换、定点互换、图象关于 y=x 对称。',['math-exponential','math-logarithmic']),
    cmp('math-cmp-linear-quad','math','一次函数 vs 二次函数',['一次函数 y=kx+b','二次函数 y=ax²+bx+c'],[
      {dim:'解析式条件',a:'k≠0',b:'a≠0'},
      {dim:'图象',a:'直线',b:'抛物线'},
      {dim:'变化率',a:'变化率恒定（斜率 k）',b:'变化率随 x 改变'},
      {dim:'单调性',a:'k>0 增；k<0 减',b:'由对称轴分两段，先增后减或先减后增'}
    ],'a=0 时二次函数退化为一次函数；a≠0 才保留二次项。',['math-linear','math-quadratic'])
  ];

  var COMPARE_LINKS = {
    'bio-cmp-cell':[link('模型对比 · 真核 vs 原核','模型演示.html#compare-cell'),link('高倍显微镜','生物演示.html#microscope')],
    'bio-cmp-plant-animal':[link('模型对比 · 植物 vs 动物细胞','模型演示.html#compare-plantanimal'),link('质壁分离与复原','生物演示.html#plasmolysis'),link('观察叶绿体和细胞质流动','生物演示.html#bio-exam@biochloro')],
    'bio-cmp-dna-rna':[link('模型对比 · DNA vs RNA','模型演示.html#compare-dnarna'),link('DNA 的粗提取与鉴定','生物演示.html#bio-exam@biodna')],
    'bio-cmp-protein-nucleic':[link('模型对比 · 生物大分子','模型演示.html#compare-biomacro'),link('检测糖类、脂肪、蛋白质','生物演示.html#bio-exam@bioassay')],
    'bio-cmp-monomer-polymer':[link('模型对比 · 生物大分子','模型演示.html#compare-biomacro'),link('DNA 的粗提取与鉴定','生物演示.html#bio-exam@biodna')],
    'bio-cmp-respiration':[link('模型对比 · 细胞呼吸','模型演示.html#compare-respiration'),link('酵母菌细胞呼吸','生物演示.html#respiration')],
    'bio-cmp-photo-resp':[link('模型对比 · 光合作用','模型演示.html#compare-photosynthesis'),link('探究环境因素对光合作用强度的影响','生物演示.html#bio-exam@biophoto'),link('色素提取与分离','生物演示.html#pigments')],
    'bio-cmp-mitosis-meiosis':[link('观察根尖分生组织细胞的有丝分裂','生物演示.html#bio-exam@biomitosis'),link('高倍显微镜','生物演示.html#microscope')],
    'bio-cmp-plant-animal-mitosis':[link('观察植物细胞有丝分裂','生物演示.html#bio-exam@biomitosis'),link('高倍显微镜','生物演示.html#microscope')],
    'bio-cmp-transform-phage':[link('模型对比 · DNA vs RNA','模型演示.html#compare-dnarna'),link('DNA 的粗提取与鉴定（延伸）','生物演示.html#bio-exam@biodna')],
    'bio-cmp-dna-transcription':[link('模型对比 · DNA vs RNA','模型演示.html#compare-dnarna'),link('DNA 的粗提取与鉴定','生物演示.html#bio-exam@biodna')],
    'chem-cmp-atom-ion':[link('粒子积木 · NaCl 晶胞','模型演示.html#kit-nacl'),link('电解质导电性与离子反应','化学演示.html#chem-exam@hxion')],
    'chem-cmp-bond':[link('粒子积木 · 水分子','模型演示.html#kit-h2o'),link('粒子积木 · NaCl 晶胞','模型演示.html#kit-nacl'),link('电解质导电性与离子反应','化学演示.html#chem-exam@hxion')],
    'chem-cmp-crystal':[link('粒子积木 · NaCl 晶胞（可切超胞）','模型演示.html#kit-nacl'),link('原电池与电解池','化学演示.html#electrochem')],
    'chem-cmp-pure':[link('拼分子','模型演示.html#build'),link('电解质导电性与离子反应','化学演示.html#chem-exam@hxion')],
    'phy-cmp-series-parallel':[link('电路 · 欧姆定律','物理演示.html#circuit'),link('电学切片 · 电阻率/电表/电动势','物理演示.html#wl-b6')],
    'phy-cmp-meter':[link('电路 · 欧姆定律','物理演示.html#circuit'),link('电学切片 · 电表接法','物理演示.html#wl-b6')],
    'phy-cmp-image':[link('凸透镜成像规律','物理演示.html#lens'),link('光学切片 · 折射率/双缝','物理演示.html#wl-b7'),link('测量玻璃的折射率','物理演示.html#phy-exam@wl18')],
    'math-cmp-power-exp':[link('函数家族与层级','数学演示.html#family')],
    'math-cmp-exp-log':[link('函数家族 · 与反函数同屏','数学演示.html#family')],
    'math-cmp-linear-quad':[link('函数家族 · 退化与伸缩平移','数学演示.html#family')]
  };
  [].concat(BIO_COMPARES,CHEM_COMPARES,PHY_COMPARES,MATH_COMPARES).forEach(function(c){ c.links=COMPARE_LINKS[c.id]||[]; });

  var SUBJECTS = {
    bio:{id:'bio',name:'生物',kicker:'分子 → 大分子 → 细胞',summary:'把生物体还原成最小单位：氨基酸、核苷酸、葡萄糖、甘油+脂肪酸、细胞器等；按脱水缩合与组装规则拼成蛋白质、核酸、多糖、脂肪与细胞，再用对比表看清真核/原核、植物/动物、细胞呼吸、分裂方式、遗传实验与 DNA/RNA，并可用「遮住答案自测」合上右列默背。',units:BIO_UNITS,recipes:BIO_RECIPES,compares:BIO_COMPARES},
    chem:{id:'chem',name:'化学',kicker:'原子 / 离子 / 电子 → 分子 / 晶体',summary:'最小单位是原子、离子与电子；按价键数、键级与空间构型拼成分子或离子晶体。',units:CHEM_UNITS,recipes:CHEM_RECIPES,compares:CHEM_COMPARES},
    phy:{id:'phy',name:'物理',kicker:'实验元件 → 电路 / 装置',summary:'最小单位是电源、导线、开关、灯泡、电表、传感器、斜面、弹簧、透镜等实验元件；按连接规则拼成电路与装置。',units:PHY_UNITS,recipes:PHY_RECIPES,compares:PHY_COMPARES},
    math:{id:'math',name:'数学',kicker:'基本函数 → 组合 / 变换',summary:'最小单位是基本初等函数与单位圆；按反函数、退化、伸缩平移、坐标关系拼成函数家族。',units:MATH_UNITS,recipes:MATH_RECIPES,compares:MATH_COMPARES}
  };

  var UNIT_INDEX={}, RECIPE_INDEX={}, COMPARE_INDEX={};
  SUBJECT_ORDER.forEach(function(sid){
    var s=SUBJECTS[sid];
    s.units.forEach(function(u){ UNIT_INDEX[u.id]=u; });
    s.recipes.forEach(function(r){ RECIPE_INDEX[r.id]=r; });
    s.compares.forEach(function(c){ COMPARE_INDEX[c.id]=c; });
  });
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function subject(id){ return SUBJECTS[id]||null; }
  function unitsOf(id){ return SUBJECTS[id]?SUBJECTS[id].units:[]; }
  function recipesOf(id){ return SUBJECTS[id]?SUBJECTS[id].recipes:[]; }
  function comparesOf(id){ return SUBJECTS[id]?SUBJECTS[id].compares:[]; }
  function unitById(id){ return UNIT_INDEX[id]||null; }
  function recipeById(id){
    if(RECIPE_INDEX[id]) return RECIPE_INDEX[id];
    var m=/^([a-z]+)-free$/.exec(String(id||''));
    return (m && SUBJECTS[m[1]]) ? freeRecipe(m[1]) : null;
  }
  function compareById(id){ return COMPARE_INDEX[id]||null; }
  function freeRecipe(subjectId){
    var s=SUBJECTS[subjectId]; if(!s) return null;
    return {id:subjectId+'-free',subject:subjectId,free:true,name:'自由组合',product:'自定义组合',formula:'按你的选择',rule:'自由组合：点击任意最小单位按顺序堆叠，组成由你决定；不校验数量，可用下方对比表核对结构。',steps:['从最小单位库点选任意模块','按点击顺序排列组合','观察组成关系与对比表'],slots:[],bondLabel:'自由组合',note:'自由组合用于探索“如果换一种单位/顺序会怎样”；考试中的标准组成以配方为准。',linkTab:'',kitKey:''};
  }
  function allRecipes(subjectId){
    var list=recipesOf(subjectId).slice(); var f=freeRecipe(subjectId); if(f) list.push(f); return list;
  }
  function normalizeCounts(counts){
    var out={}; Object.keys(counts||{}).forEach(function(k){ var n=Number(counts[k])||0; if(n>0) out[k]=n; }); return out;
  }
  function match(recipeId, counts){
    var r=recipeById(recipeId), c=normalizeCounts(counts);
    if(!r) return {ok:false,missing:[],extra:Object.keys(c),reason:'配方不存在'};
    if(r.free) return {ok:Object.keys(c).length>0,missing:[],extra:[],free:true};
    var missing=[], extra=[];
    r.slots.forEach(function(s){
      var need=Number(s.count)||0, have=c[s.unit]||0;
      if(have<need) missing.push({unit:s.unit,need:need,have:have,short:need-have});
    });
    Object.keys(c).forEach(function(k){
      var inRecipe=r.slots.some(function(s){ return s.unit===k; });
      if(!inRecipe) extra.push(k);
    });
    return {ok:missing.length===0 && extra.length===0,missing:missing,extra:extra};
  }
  function assemble(recipeId){ // returns repeated unit tokens in recipe slot order
    var r=recipeById(recipeId); if(!r) return [];
    if(r.free) return [];
    var out=[];
    r.slots.forEach(function(s){ for(var i=0;i<s.count;i++) out.push({unit:s.unit,label:s.label||'',index:out.length}); });
    return out;
  }
  function composeSummary(recipeId, counts){
    var r=recipeById(recipeId); if(!r) return '';
    if(r.free){
      var c=normalizeCounts(counts), parts=[];
      Object.keys(c).forEach(function(k){ var u=unitById(k); if(u) parts.push(u.name+'×'+c[k]); });
      return parts.length?('自由组合：'+parts.join(' + ')):'自由组合：还没有选择最小单位';
    }
    var m=match(recipeId,counts);
    if(m.ok) return '已组装 '+r.product+'（'+r.formula+'）：'+r.slots.map(function(s){ var u=unitById(s.unit); return (u?u.name:s.unit)+'×'+s.count; }).join(' + ')+'，连接方式：'+r.bondLabel;
    var miss=m.missing.map(function(x){ var u=unitById(x.unit); return (u?u.name:x.unit)+' 还差 '+x.short; }).join('；');
    return '组装中：'+(miss||'还缺必要模块')+(m.extra.length?'；多出：'+m.extra.map(function(k){var u=unitById(k);return u?u.name:k;}).join('、'):'');
  }
  function searchUnits(subjectId, query){
    var q=String(query||'').trim().toLowerCase(); var arr=unitsOf(subjectId);
    if(!q) return arr;
    return arr.filter(function(u){ return (u.name+' '+u.symbol+' '+u.role+' '+u.note).toLowerCase().indexOf(q)>=0; });
  }
  function unitMap(unitIds){ return (unitIds||[]).map(function(id){ return unitById(id); }).filter(Boolean); }

  var API = {
    version:VERSION, SUBJECT_ORDER:SUBJECT_ORDER, SUBJECTS:SUBJECTS,
    subject:subject, unitsOf:unitsOf, recipesOf:recipesOf, comparesOf:comparesOf,
    allRecipes:allRecipes, freeRecipe:freeRecipe,
    unitById:unitById, recipeById:recipeById, compareById:compareById,
    match:match, assemble:assemble, composeSummary:composeSummary, searchUnits:searchUnits,
    unitMap:unitMap, normalizeCounts:normalizeCounts, clone:clone
  };
  if(typeof module!=='undefined' && module.exports) module.exports=API;
  if(typeof window!=='undefined') window.LabUnits=API;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));
