(function(){
  'use strict';
  var TOPICS={
    cell:{
      title:"真核细胞 vs 原核细胞",
      en:"Eukaryotic vs prokaryotic cells",
      kind:"细胞结构",
      diagram:"cell",
      lead:"根本区别：有无以核膜为界限的细胞核。由真核细胞构成的生物叫真核生物（动物、植物、真菌）；由原核细胞构成的生物叫原核生物（细菌、蓝细菌、支原体）。",
      cols:[
        {"key":"eu","name":"真核细胞","en":"eukaryotic cell","sub":"真核生物：动物 / 植物 / 真菌"},
        {"key":"pro","name":"原核细胞","en":"prokaryotic cell","sub":"原核生物：细菌 / 蓝细菌 / 支原体"}
      ],
      sections:[
        {"id":"judge","label":"① 先判核膜与细胞核"},
        {"id":"structure","label":"② 结构差异"},
        {"id":"life","label":"③ 分裂、变异与统一性"},
        {"id":"apply","label":"④ 代表生物与拓展应用"}
      ],
      graph:{
        nodes:{
          cell:{"label":"细胞","dim":"unity"},
          life:{"label":"生物","dim":"examples"},
          euk:{"label":"真核细胞","dim":"nucleus"},
          prok:{"label":"原核细胞","dim":"nucleus"},
          eukOrg:{"label":"真核生物","dim":"examples"},
          prokOrg:{"label":"原核生物","dim":"examples"},
          animal:{"label":"动物","dim":"examples"},
          plant:{"label":"植物","topic":"plantanimal","dim":"wall"},
          fungi:{"label":"真菌","dim":"examples","note":"酵母菌、霉菌、蘑菇"},
          bacteria:{"label":"细菌","dim":"examples","note":"大肠杆菌、乳酸菌、醋酸菌"},
          cyano:{"label":"蓝细菌","dim":"examples","note":"无叶绿体，含光合片层与叶绿素、藻蓝素"},
          myco:{"label":"支原体","dim":"examples","note":"无细胞壁，青霉素无效"},
          virus:{"label":"病毒","dim":"examples","note":"无细胞结构，既不是真核也不是原核"},
          membrane:{"label":"细胞膜","dim":"membrane"},
          cytoplasm:{"label":"细胞质","dim":"unity"},
          ribosome:{"label":"核糖体","dim":"organelle"},
          dna:{"label":"遗传物质 DNA","dim":"dna","model":"dna"},
          nucleus:{"label":"细胞核","dim":"nucleus"},
          nucleoid:{"label":"拟核","dim":"nucleus","note":"环状 DNA 集中区域，无核膜、无核仁"},
          plasmid:{"label":"质粒","dim":"dna"},
          macroProtein:{"label":"蛋白质","topic":"biomacro","dim":"unit"}
        },
        edges:[
          {"from":"cell","to":["euk","prok"],"type":"class","note":"按细胞内有无以核膜为界限的细胞核划分","dim":"nucleus"},
          {"from":"life","to":["eukOrg","prokOrg"],"type":"class","note":"由真核细胞构成的生物叫真核生物；由原核细胞构成的生物叫原核生物","dim":"examples"},
          {"from":"eukOrg","to":["animal","plant","fungi"],"type":"class","note":"动物、植物、真菌属于真核生物；酵母菌、霉菌、蘑菇属于真菌","dim":"examples"},
          {"from":"prokOrg","to":["bacteria","cyano","myco"],"type":"class","note":"细菌、蓝细菌、支原体属于原核生物；蓝细菌无叶绿体但能光合，支原体无细胞壁","dim":"examples"},
          {"from":"cell","to":["membrane","cytoplasm","ribosome","dna"],"type":"part","note":"统一性：都有细胞膜、细胞质、核糖体和遗传物质 DNA","dim":"unity"},
          {"from":"euk","to":["nucleus"],"type":"part","note":"真核细胞有以核膜为界限的细胞核","dim":"nucleus"},
          {"from":"prok","to":["nucleoid"],"type":"condition","verb":"具有","note":"拟核是环状 DNA 集中区域，无核膜、无核仁；不是细胞核","dim":"nucleus"},
          {"from":"prok","to":["plasmid"],"type":"condition","verb":"可有","note":"质粒是小型环状 DNA，不是细胞器，常与抗性有关","dim":"dna"},
          {"from":"virus","to":["cell"],"type":"contrast","note":"病毒无细胞结构，不能独立进行新陈代谢，不属于原核或真核","dim":"examples"},
          {"from":"ribosome","to":["macroProtein"],"type":"bridge","note":"核糖体是蛋白质合成的场所；蛋白质的基本单位是氨基酸","dim":"organelle"}
        ]
      },
      examUse:[
        "先判根本区别：有无以核膜为界限的细胞核 → 真核细胞 / 原核细胞；再由细胞类型对应到生物类型：真核生物 / 原核生物。",
        "题眼定位：出现“拟核、只有核糖体、肽聚糖、二分裂”→ 原核；出现“核膜、染色质、多种细胞器、有丝分裂”→ 真核。",
        "“菌”字陷阱：酵母菌、霉菌、蘑菇是真菌（真核）；乳酸菌、醋酸菌、大肠杆菌是细菌（原核）；病毒无细胞结构，既不是真核也不是原核。",
        "特例：蓝细菌无叶绿体但含光合片层与叶绿素 / 藻蓝素；支原体无细胞壁，青霉素等抑制细胞壁合成的抗生素对它无效。"
      ],
      dims:[
        {"id":"nucleus","sec":"judge","label":"细胞核","exam":true,"values":["有以核膜为界限的细胞核：核膜、核孔、核仁、染色质","没有以核膜为界限的细胞核，只有拟核（环状 DNA 集中的区域，无核膜、核仁）"],"note":"判断真核细胞与原核细胞的根本依据：有无以核膜为界限的细胞核。","tip":"“拟核”不是细胞核，没有核膜、核孔、核仁。"},
        {"id":"dna","sec":"structure","label":"遗传物质与存在形式","exam":true,"values":["DNA 与蛋白质结合成染色质，主要在细胞核；线粒体、叶绿体也含少量 DNA","环状 DNA 集中在拟核；部分细菌还有小型环状 DNA——质粒"],"note":"两者遗传物质都是 DNA（体现统一性），但存在形式不同：真核有染色质，原核只有拟核和质粒。","tip":"原核细胞的 DNA 不与蛋白质结合成染色质；质粒是 DNA，不是细胞器，常与抗性有关。"},
        {"id":"organelle","sec":"structure","label":"细胞器","exam":true,"values":["有线粒体、内质网、高尔基体、溶酶体、液泡、叶绿体等（按细胞类型）","只有核糖体一种细胞器（无膜结构），没有线粒体、叶绿体、内质网、高尔基体等"],"note":"蓝细菌没有叶绿体，但含光合片层与光合色素；原核细胞只有核糖体一种细胞器。","tip":"“原核生物没有叶绿体但能光合作用”指蓝细菌；细菌一般不能光合作用。"},
        {"id":"wall","sec":"structure","label":"细胞壁","exam":false,"values":["植物细胞壁：纤维素和果胶；真菌细胞壁：几丁质；动物细胞无细胞壁","细菌和蓝细菌的细胞壁主要含肽聚糖；支原体无细胞壁"],"note":"细胞壁成分是区分植物、真菌、细菌的高频考点；原核生物并非都有细胞壁。","tip":"青霉素抑制细菌肽聚糖合成，所以对细菌有效、对人体细胞影响小；支原体无细胞壁，对它无效。"},
        {"id":"membrane","sec":"structure","label":"细胞膜与附属结构","exam":false,"values":["细胞膜以磷脂双分子层为基本骨架，蛋白质镶嵌；具选择透过性","细胞膜同为磷脂双分子层；部分原核生物有荚膜、鞭毛、菌毛"],"note":"所有细胞都有细胞膜，体现统一性；荚膜、鞭毛、菌毛不是所有原核生物都有。","tip":"荚膜有保护、黏附作用；鞭毛与运动有关；菌毛与吸附有关。"},
        {"id":"division","sec":"life","label":"分裂方式","exam":true,"values":["有丝分裂、无丝分裂、减数分裂（按细胞类型）","二分裂，无核膜解体与纺锤体形成过程"],"note":"原核细胞的分裂不叫有丝分裂；二分裂是原核生物的常见增殖方式。","tip":"真核细胞增殖的主要方式是有丝分裂。"},
        {"id":"variation","sec":"life","label":"变异来源","exam":false,"values":["基因突变、基因重组、染色体变异","主要为基因突变；无染色体变异；转化、接合等属于广义基因重组"],"note":"原核生物没有染色体，因此不发生染色体变异；自然情况下以基因突变为主，转化、接合和基因工程属于广义基因重组。","tip":"常规题问原核生物可遗传变异来源常答基因突变；题干出现转化、接合或基因工程时，再考虑基因重组。"},
        {"id":"unity","sec":"life","label":"统一性","exam":false,"values":["都有细胞膜、细胞质、核糖体，遗传物质都是 DNA","都有细胞膜、细胞质、核糖体，遗传物质都是 DNA"],"note":"统一性说明细胞有共同起源；差异性体现细胞的多样性。","tip":"病毒没有细胞结构，不能独立进行新陈代谢。"},
        {"id":"examples","sec":"apply","label":"代表生物","exam":true,"values":["动物、植物、真菌（酵母菌、霉菌、蘑菇）","细菌（大肠杆菌、乳酸菌、醋酸菌）、蓝细菌（颤蓝细菌、念珠蓝细菌）、支原体（无细胞壁）"],"note":"酵母菌是真菌（真核生物）；乳酸菌、醋酸菌是细菌（原核生物）；病毒无细胞结构。","tip":"“菌”字不一定代表细菌：酵母菌、霉菌是真菌（真核）；乳酸菌、醋酸菌是细菌（原核）。"},
        {"id":"exam","sec":"apply","label":"基因表达特点","exam":true,"values":["转录主要在细胞核，翻译在细胞质，时空上分开","无核膜阻挡，转录和翻译可同时进行（边转录边翻译）"],"note":"原核细胞没有核膜，转录出的 mRNA 可在细胞质中同时进行翻译。","tip":"常考对比：真核细胞核基因转录在细胞核、翻译在细胞质；原核细胞可边转录边翻译。"}
      ],
      terms:[
        {"term":"DNA","full":"脱氧核糖核酸（deoxyribonucleic acid）","note":"真核与原核细胞的遗传物质都是 DNA；原核 DNA 集中在拟核，质粒为小型环状 DNA。"},
        {"term":"真核细胞","full":"eukaryotic cell","note":"有以核膜为界限的细胞核（核膜、核孔、核仁、染色质），有多种细胞器；构成真核生物。"},
        {"term":"原核细胞","full":"prokaryotic cell","note":"没有以核膜为界限的细胞核，只有拟核；只有核糖体一种细胞器；构成原核生物。"},
        {"term":"真核生物","full":"eukaryote","note":"由真核细胞构成的生物：动物、植物、真菌（酵母菌、霉菌、蘑菇）。"},
        {"term":"原核生物","full":"prokaryote","note":"由原核细胞构成的生物：细菌、蓝细菌、支原体；病毒无细胞结构，不属于原核生物。"},
        {"term":"拟核","full":"nucleoid","note":"原核细胞 DNA 集中区域，无核膜、无核仁；不是细胞核。"},
        {"term":"质粒","full":"plasmid","note":"小型环状 DNA，可独立复制，常与抗性有关；不是细胞器。"},
        {"term":"染色质","full":"chromatin","note":"真核细胞核内 DNA 与蛋白质结合形成的结构；原核 DNA 不与蛋白质结合成染色质。"},
        {"term":"肽聚糖","full":"peptidoglycan","note":"细菌和蓝细菌细胞壁的主要成分；青霉素抑制其合成；支原体无细胞壁。"},
        {"term":"核糖体","full":"ribosome","note":"原核细胞唯一的细胞器，无膜；真核细胞也有。"}
      ],
      links:[
        {"label":"看原核细胞三类型模型","act":"model","key":"prokcell"},
        {"label":"看植物细胞模型","act":"model","key":"cell"},
        {"label":"看动物细胞模型","act":"model","key":"animalcell"}
      ],
      check:"遮住答案自述：① 判断真核细胞与原核细胞的根本依据是什么？② 真核生物与原核生物分别由哪类细胞构成？③ 蓝细菌为什么能进行光合作用？④ 酵母菌、乳酸菌、支原体各属于哪类？"
    },
    transport:{
      title:"跨膜运输三方式",
      en:"Simple diffusion · Facilitated diffusion · Active transport",
      kind:"膜运输模型",
      diagram:"transport",
      lead:"先判顺/逆浓度梯度，再分清转运蛋白（载体蛋白 / 通道蛋白），最后看是否耗能；被动运输 = 自由扩散 + 协助扩散。",
      cols:[
        {"key":"simple","name":"自由扩散","en":"simple diffusion","sub":"简单扩散"},
        {"key":"facil","name":"协助扩散","en":"facilitated diffusion","sub":"易化扩散"},
        {"key":"active","name":"主动运输","en":"active transport","sub":"逆浓度梯度"}
      ],
      groups:[
        {"label":"被动运输","hint":"顺浓度梯度 · 不耗能","keys":["simple","facil"]},
        {"label":"主动运输","hint":"逆浓度梯度 · 耗能","keys":["active"]}
      ],
      sections:[
        {"id":"judge","label":"① 先判方向与分类"},
        {"id":"mechanism","label":"② 再看膜蛋白与能量"},
        {"id":"evidence","label":"③ 曲线与实验证据"},
        {"id":"apply","label":"④ 实例与考试应用"}
      ],
      graph:{
        nodes:{
          transport:{"label":"跨膜运输","dim":"direction"},
          passive:{"label":"被动运输","dim":"direction"},
          active:{"label":"主动运输","dim":"direction"},
          simple:{"label":"自由扩散","dim":"direction"},
          facil:{"label":"协助扩散","dim":"direction"},
          membraneProtein:{"label":"膜蛋白","dim":"protein","note":"还包括受体、酶、糖蛋白等"},
          transportProtein:{"label":"转运蛋白","dim":"protein"},
          carrier:{"label":"载体蛋白","dim":"protein"},
          channel:{"label":"通道蛋白","dim":"protein"},
          atp:{"label":"ATP","dim":"energy","model":"atp"},
          bulk:{"label":"胞吞、胞吐","dim":"exam","note":"运输大分子或颗粒，不穿过磷脂双分子层"},
          photosynthesis:{"label":"光合作用与细胞呼吸","topic":"photosynthesis","dim":"relation"}
        },
        edges:[
          {"from":"transport","to":["passive","active"],"type":"class","note":"按是否逆浓度梯度、是否耗能划分","dim":"direction"},
          {"from":"passive","to":["simple","facil"],"type":"class","note":"顺浓度梯度、不消耗细胞代谢释放的能量","dim":"direction"},
          {"from":"membraneProtein","to":["transportProtein"],"type":"class","note":"膜蛋白还包括受体、酶、糖蛋白等；膜蛋白 ≠ 转运蛋白","dim":"protein"},
          {"from":"transportProtein","to":["carrier","channel"],"type":"class","note":"转运蛋白包括载体蛋白和通道蛋白","dim":"protein"},
          {"from":"transport","to":["passive","active"],"type":"part","note":"按运输方向与耗能划分的两大类","dim":"direction"},
          {"from":"passive","to":["simple","facil"],"type":"part","note":"被动运输的两种方式","dim":"direction"},
          {"from":"transportProtein","to":["carrier","channel"],"type":"part","note":"载体蛋白与通道蛋白的总称","dim":"protein"},
          {"from":"simple","to":["facil"],"type":"parallel","note":"同属被动运输，区别在是否需要转运蛋白","dim":"protein"},
          {"from":"carrier","to":["channel"],"type":"contrast","note":"根本区别：通道蛋白不与底物结合，只参与协助扩散；载体蛋白与底物结合并构象改变","dim":"protein"},
          {"from":"simple","to":["transportProtein"],"type":"condition","verb":"不需要","note":"直接穿过磷脂双分子层，不消耗能量","dim":"protein"},
          {"from":"facil","to":["transportProtein"],"type":"condition","verb":"需要","note":"顺浓度梯度、不耗能；可由通道蛋白或载体蛋白介导","dim":"protein"},
          {"from":"active","to":["carrier","atp"],"type":"condition","verb":"需要","note":"逆浓度梯度；载体蛋白 + 细胞呼吸产生的 ATP 水解供能","dim":"energy"},
          {"from":"bulk","to":["transport"],"type":"contrast","note":"胞吞、胞吐运输大分子或颗粒，不穿过磷脂双分子层，不属于跨膜运输三方式","dim":"exam"},
          {"from":"atp","to":["photosynthesis"],"type":"bridge","note":"ATP 在光合作用与细胞呼吸中的来源与去向不同；主动运输消耗细胞呼吸产生的 ATP","dim":"energy"}
        ]
      },
      examUse:[
        "第一步看方向：顺浓度梯度 → 被动运输；逆浓度梯度 → 主动运输。",
        "第二步看膜蛋白：顺浓度且不需要转运蛋白 → 自由扩散；顺浓度且需要转运蛋白 → 协助扩散；逆浓度 → 主动运输（载体蛋白）。",
        "第三步做验证：有饱和现象 → 需要转运蛋白；呼吸抑制剂或缺氧明显抑制 → 主动运输；通道蛋白不结合底物，载体蛋白结合底物并发生构象改变。",
        "边界提醒：胞吞、胞吐运输大分子或颗粒，不穿过磷脂双分子层，不属于跨膜运输三方式，也不需要转运蛋白。"
      ],
      dims:[
        {"id":"direction","sec":"judge","label":"运输方向（浓度梯度）","exam":true,"values":["顺浓度梯度：高浓度 → 低浓度","顺浓度梯度：高浓度 → 低浓度","逆浓度梯度：低浓度 → 高浓度"],"note":"“顺/逆”是相对被运输物质而言，不是看水流方向；顺浓度梯度都属于被动运输。","tip":"主动运输逆浓度梯度，需要载体蛋白和能量。"},
        {"id":"protein","sec":"mechanism","label":"膜转运蛋白","exam":true,"values":["不需要转运蛋白，直接穿过磷脂双分子层","需要转运蛋白：通道蛋白（不与底物结合）或载体蛋白（与底物结合并构象改变）","需要载体蛋白（属于转运蛋白），不需要通道蛋白"],"note":"转运蛋白是载体蛋白和通道蛋白的总称；“需要转运蛋白”不能等同于“需要载体蛋白”，也不能直接推出“耗能”。","tip":"通道蛋白 → 协助扩散；载体蛋白 → 协助扩散或主动运输，必须继续看方向与能量。"},
        {"id":"energy","sec":"mechanism","label":"能量消耗","exam":true,"values":["不消耗细胞代谢释放的能量","不消耗细胞代谢释放的能量","消耗能量（主要由细胞呼吸产生的 ATP 水解提供）"],"note":"被动运输都不消耗 ATP；主动运输需要 ATP 水解供能。","tip":"“需要载体蛋白”与“需要能量”是两个独立条件，不能互相推出。"},
        {"id":"rate","sec":"evidence","label":"速率限制因素","exam":true,"values":["主要受膜两侧浓度差限制","浓度差与转运蛋白数量共同限制，可达到饱和","载体蛋白数量与能量供应限制，可达到饱和"],"note":"协助扩散和主动运输都有饱和现象；自由扩散在一定范围内随浓度差增大而加快。","tip":"达到饱和后继续增大浓度差，协助扩散速率不再明显增大。"},
        {"id":"saturation","sec":"evidence","label":"饱和现象","exam":false,"values":["一般不饱和","有饱和（受转运蛋白数量限制）","有饱和（受载体蛋白数量和能量限制）"],"note":"转运蛋白数量有限，转运速率不会随浓度差无限增大。","tip":"饱和现象是判断“需要转运蛋白”的重要证据。"},
        {"id":"inhibitor","sec":"evidence","label":"呼吸抑制剂 / 缺氧影响","exam":true,"values":["不影响","不直接影响","明显抑制"],"note":"呼吸抑制剂抑制 ATP 生成，只直接影响需要能量的主动运输。","tip":"缺氧条件下主动运输减弱；协助扩散不消耗 ATP，不直接受呼吸抑制剂影响。"},
        {"id":"examples","sec":"apply","label":"典型实例","exam":true,"values":["O₂、CO₂、甘油、乙醇、苯等脂溶性小分子；水也可经自由扩散","葡萄糖进入红细胞（载体蛋白）；K⁺ 经通道蛋白外流；水经水通道蛋白","小肠上皮细胞吸收葡萄糖、氨基酸；细胞吸收 K⁺、Na⁺ 等无机盐离子（载体蛋白）"],"note":"葡萄糖进入红细胞是协助扩散，进入小肠上皮细胞是主动运输，要看具体细胞；水既能自由扩散也能经水通道蛋白协助扩散。","tip":"“葡萄糖跨膜”要看场所，不能一概而论；通道蛋白不转运葡萄糖。"},
        {"id":"exam","sec":"apply","label":"膜蛋白与选择透过性","exam":true,"values":["主要取决于磷脂双分子层的脂溶性屏障","取决于通道蛋白或载体蛋白的种类与数量","取决于载体蛋白的种类与数量，以及能量供应"],"note":"膜蛋白包括转运蛋白、受体蛋白、酶、糖蛋白等；只有转运蛋白直接介导跨膜运输；选择透过性主要由膜蛋白决定。","tip":"“协助扩散需要膜蛋白，所以需要载体蛋白”是错判断：通道蛋白也是转运蛋白，但不属于载体蛋白。"}
      ],
      terms:[
        {"term":"ATP","full":"腺苷三磷酸（adenosine triphosphate）","note":"主动运输的直接能源物质；ATP 水解为 ADP + Pi 时释放能量。"},
        {"term":"ADP","full":"腺苷二磷酸（adenosine diphosphate）","note":"ATP 水解产物；ATP 与 ADP 相互转化推动主动运输等耗能过程。"},
        {"term":"Pi","full":"磷酸基团（inorganic phosphate）","note":"ATP 水解生成 ADP 和 Pi；高中反应式常写 ATP → ADP + Pi + 能量。"},
        {"term":"转运蛋白","full":"transport protein","note":"膜上介导物质跨膜运输的蛋白质总称，包括载体蛋白和通道蛋白；自由扩散不需要。"},
        {"term":"载体蛋白","full":"carrier protein","note":"属于转运蛋白；与被转运物质结合并发生构象改变；参与协助扩散（如葡萄糖进入红细胞）和主动运输。"},
        {"term":"通道蛋白","full":"channel protein","note":"属于转运蛋白；不与被转运物质结合；只参与协助扩散（如水通道蛋白、K⁺ 通道）。"},
        {"term":"膜蛋白","full":"membrane protein","note":"包括转运蛋白、受体蛋白、酶、糖蛋白等；膜蛋白 ≠ 转运蛋白。"},
        {"term":"被动运输","full":"passive transport","note":"顺浓度梯度、不耗能；包括自由扩散和协助扩散。"},
        {"term":"自由扩散","full":"simple diffusion","note":"顺浓度梯度、不需要转运蛋白、不耗能；如 O₂、CO₂、甘油、乙醇、苯。"},
        {"term":"协助扩散","full":"facilitated diffusion","note":"顺浓度梯度、需要转运蛋白、不耗能；如葡萄糖进入红细胞、水经水通道蛋白。"},
        {"term":"主动运输","full":"active transport","note":"逆浓度梯度、需要载体蛋白和能量；如小肠上皮细胞吸收葡萄糖、氨基酸、无机盐离子。"}
      ],
      links:[
        {"label":"打开跨膜运输实验台","href":"生物演示.html#transport"}
      ],
      check:"遮住答案自述：① 协助扩散一定不耗能吗？需要载体蛋白吗？② 主动运输逆浓度梯度需要哪两个条件？③ 通道蛋白和载体蛋白的根本区别是什么？④ 葡萄糖进入红细胞和小肠上皮细胞方式一样吗？"
    },
    plantanimal:{
      title:"植物细胞 vs 动物细胞",
      en:"Plant cell vs animal cell",
      kind:"细胞结构",
      diagram:"plantanimal",
      lead:"两者都是真核细胞；先看细胞壁、叶绿体和大液泡，再看中心体、分裂方式与渗透吸水。",
      cols:[
        {"key":"pl","name":"植物细胞","en":"plant cell","sub":"绿色部分有叶绿体"},
        {"key":"an","name":"动物细胞","en":"animal cell","sub":"无细胞壁"}
      ],
      sections:[
        {"id":"structure","label":"① 边界与细胞器"},
        {"id":"division","label":"② 分裂与物质代谢"},
        {"id":"apply","label":"③ 实验材料与考点"}
      ],
      graph:{
        nodes:{
          euk:{"label":"真核细胞","topic":"cell","dim":"nucleus"},
          plant:{"label":"植物细胞","dim":"wall"},
          animal:{"label":"动物细胞","dim":"wall"},
          wall:{"label":"细胞壁","dim":"wall","note":"植物：纤维素和果胶；全透，不控制物质进出"},
          membrane:{"label":"细胞膜","topic":"cell","dim":"membrane"},
          chloro:{"label":"叶绿体","dim":"chloroplast","note":"只在植物绿色部分；根尖细胞没有"},
          vacuole:{"label":"大液泡","dim":"vacuole","note":"成熟植物细胞才有"},
          centro:{"label":"中心体","dim":"centrosome","note":"动物细胞和低等植物细胞有"},
          lyso:{"label":"溶酶体","dim":"lysosome"},
          starch:{"label":"淀粉","dim":"storage"},
          glycogen:{"label":"糖原","dim":"storage"},
          proto:{"label":"原生质层","dim":"osmosis"},
          plate:{"label":"细胞板","dim":"division"},
          equator:{"label":"赤道板","dim":"division"},
          photosynthesis:{"label":"光合作用","topic":"photosynthesis","dim":"site"}
        },
        edges:[
          {"from":"euk","to":["plant","animal"],"type":"class","note":"植物细胞与动物细胞都是真核细胞","dim":"wall"},
          {"from":"plant","to":["wall","chloro","vacuole"],"type":"part","note":"细胞壁、叶绿体（绿色部分）、大液泡（成熟细胞）是植物细胞的典型结构","dim":"wall"},
          {"from":"animal","to":["centro","lyso"],"type":"part","note":"动物细胞一般有中心体和溶酶体；低等植物细胞也有中心体","dim":"centrosome"},
          {"from":"plant","to":["animal"],"type":"parallel","note":"同属真核细胞；先看细胞壁，再看叶绿体、大液泡与中心体","dim":"wall"},
          {"from":"starch","to":["glycogen"],"type":"parallel","note":"储能多糖：植物淀粉 / 动物糖原，基本单位都是葡萄糖","dim":"storage"},
          {"from":"centro","to":["animal"],"type":"condition","verb":"分布于","note":"动物细胞和低等植物细胞有中心体；高等植物细胞无中心体","dim":"centrosome"},
          {"from":"wall","to":["membrane"],"type":"contrast","note":"细胞壁全透，不控制物质进出；细胞膜才具有选择透过性","dim":"wall"},
          {"from":"plate","to":["equator"],"type":"contrast","note":"细胞板是真实结构，末期在赤道板位置形成；赤道板是假想平面","dim":"division"},
          {"from":"proto","to":["wall"],"type":"contrast","note":"质壁分离中的“质”指原生质层，“壁”指细胞壁；成熟植物细胞的原生质层相当于半透膜","dim":"osmosis"},
          {"from":"chloro","to":["photosynthesis"],"type":"bridge","note":"叶绿体是光合作用场所：光反应类囊体薄膜、暗反应叶绿体基质","dim":"chloroplast"}
        ]
      },
      examUse:[
        "先看细胞壁：植物细胞有细胞壁（纤维素和果胶），动物细胞无；细胞壁全透，不控制物质进出。",
        "再看细胞器：叶绿体只分布在植物绿色部分；大液泡见于成熟植物细胞；中心体见于动物和低等植物细胞。",
        "分裂末期：植物细胞形成细胞板，动物细胞细胞膜内陷；赤道板是假想平面，不是真实结构。",
        "渗透吸水：成熟植物细胞的原生质层相当于半透膜，质壁分离中的“质”指原生质层，“壁”指细胞壁。"
      ],
      dims:[
        {"id":"wall","sec":"structure","label":"细胞壁","exam":true,"values":["有：主要成分纤维素和果胶，支持和保护","无"],"note":"细胞壁具有全透性，不控制物质进出；细胞膜才具有选择透过性。","tip":"植物细胞吸水不会无限涨破，与细胞壁有关。"},
        {"id":"chloroplast","sec":"structure","label":"叶绿体","exam":true,"values":["绿色部分有；根尖细胞等非绿色部分无","无"],"note":"叶绿体是光合作用的场所；不是所有植物细胞都有叶绿体。","tip":"洋葱鳞片叶外表皮细胞无叶绿体，黑藻叶肉细胞有叶绿体。"},
        {"id":"vacuole","sec":"structure","label":"液泡","exam":true,"values":["成熟植物细胞有大液泡，含细胞液","无大液泡"],"note":"液泡调节植物细胞渗透压，与质壁分离和复原直接相关。","tip":"分生组织细胞液泡小且多。"},
        {"id":"centrosome","sec":"structure","label":"中心体","exam":true,"values":["低等植物细胞有","有，与有丝分裂有关"],"note":"中心体由两个互相垂直的中心粒及周围物质组成。","tip":"高等植物细胞无中心体，有丝分裂靠纺锤丝形成纺锤体。"},
        {"id":"lysosome","sec":"structure","label":"溶酶体","exam":false,"values":["一般有（较少）","有，含多种水解酶"],"note":"溶酶体是“消化车间”，分解衰老、损伤细胞器及吞噬病原体。","tip":"溶酶体来自高尔基体。"},
        {"id":"division","sec":"division","label":"胞质分裂方式","exam":true,"values":["赤道板位置形成细胞板，向四周扩展形成细胞壁","细胞膜从中部向内凹陷，缢裂成两个细胞"],"note":"植物细胞有丝分裂末期出现细胞板，动物细胞是细胞膜内陷。","tip":"“细胞板”和“赤道板”不是同一结构：赤道板是假想平面。"},
        {"id":"storage","sec":"division","label":"储能物质","exam":false,"values":["淀粉","糖原"],"note":"淀粉和糖原都是多糖，基本单位都是葡萄糖。","tip":"碘液鉴定淀粉呈蓝色；糖原遇碘呈棕褐色。"},
        {"id":"osmosis","sec":"division","label":"渗透吸水与失水","exam":true,"values":["成熟植物细胞靠原生质层相当于半透膜；有细胞壁保护","无细胞壁保护，吸水过多易涨破，需生活在等渗或低渗可控环境"],"note":"质壁分离中的“质”指原生质层，“壁”指细胞壁。","tip":"动物红细胞在清水中吸水涨破，在浓盐水中失水皱缩。"},
        {"id":"material","sec":"apply","label":"典型实验材料","exam":false,"values":["洋葱鳞片叶外表皮、黑藻叶肉细胞","口腔上皮细胞、哺乳动物成熟红细胞"],"note":"哺乳动物成熟红细胞无细胞核和细胞器，是制备细胞膜的理想材料。","tip":"观察有丝分裂常用根尖分生区细胞。"}
      ],
      terms:[
        {"term":"原生质层","full":"细胞膜 + 液泡膜 + 两层膜之间的细胞质","note":"成熟植物细胞中相当于半透膜的结构；质壁分离中的“质”指原生质层。"},
        {"term":"质壁分离","full":"plasmolysis","note":"外界溶液浓度大于细胞液浓度时，原生质层与细胞壁分离；复原需外界溶液浓度小于细胞液浓度。"},
        {"term":"细胞板","full":"cell plate","note":"植物细胞有丝分裂末期在赤道板位置形成，向四周扩展形成细胞壁。"},
        {"term":"赤道板","full":"假想平面（不是真实结构）","note":"细胞有丝分裂中期染色体着丝粒排列的平面；不要与细胞板混写。"},
        {"term":"中心体","full":"centrosome","note":"动物细胞和低等植物细胞有；由两个互相垂直的中心粒及周围物质组成，参与纺锤体形成。"},
        {"term":"溶酶体","full":"lysosome","note":"含多种水解酶，分解衰老、损伤细胞器及吞噬病原体；来源于高尔基体。"}
      ],
      links:[
        {"label":"看植物细胞模型","act":"model","key":"cell"},
        {"label":"看动物细胞模型","act":"model","key":"animalcell"}
      ],
      check:"遮住答案自述：① 植物细胞都有叶绿体吗？② 高等植物细胞有中心体吗？③ 细胞板与赤道板有什么区别？"
    },
    biomacro:{
      title:"生物大分子与脂质对照",
      en:"Biological macromolecules vs lipids",
      kind:"分子结构",
      diagram:"biomacro",
      lead:"蛋白质、核酸、多糖都是多聚体；脂质单独作为对照——脂肪不是生物大分子，磷脂是生物膜的重要成分。",
      cols:[
        {"key":"protein","name":"蛋白质","en":"protein","sub":"生物大分子"},
        {"key":"nucleic","name":"核酸","en":"nucleic acid","sub":"生物大分子"},
        {"key":"poly","name":"多糖","en":"polysaccharide","sub":"生物大分子"},
        {"key":"lipid","name":"脂质","en":"lipid","sub":"脂肪 / 磷脂（对照）"}
      ],
      groups:[
        {"label":"生物大分子（多聚体）","hint":"蛋白质 / 核酸 / 多糖","keys":["protein","nucleic","poly"]},
        {"label":"脂质（非同类对照）","hint":"脂肪 / 磷脂","keys":["lipid"]}
      ],
      sections:[
        {"id":"identity","label":"① 先判是否生物大分子"},
        {"id":"composition","label":"② 组成与连接"},
        {"id":"function","label":"③ 功能与鉴定"}
      ],
      graph:{
        nodes:{
          macro:{"label":"生物大分子","dim":"mass"},
          protein:{"label":"蛋白质","dim":"unit","model":"protein"},
          nucleic:{"label":"核酸","dim":"unit","model":"dna"},
          poly:{"label":"多糖","dim":"unit"},
          lipid:{"label":"脂质","dim":"mass"},
          fat:{"label":"脂肪","dim":"unit"},
          phospholipid:{"label":"磷脂","dim":"unit"},
          aa:{"label":"氨基酸","dim":"unit"},
          nucleotide:{"label":"核苷酸","dim":"unit"},
          glucose:{"label":"葡萄糖","dim":"unit"},
          phosphate:{"label":"磷酸","dim":"unit"},
          pentose:{"label":"五碳糖","dim":"unit"},
          base:{"label":"含氮碱基","dim":"unit"},
          glycerol:{"label":"甘油","dim":"unit"},
          fattyAcid:{"label":"脂肪酸","dim":"unit"},
          biuret:{"label":"双缩脲试剂","dim":"test"},
          fehling:{"label":"斐林试剂","dim":"test"},
          iodine:{"label":"碘液","dim":"test"},
          sudan:{"label":"苏丹Ⅲ","dim":"test"},
          dnarna:{"label":"DNA 与 RNA","topic":"dnarna","dim":"sugar"},
          metabolism:{"label":"光合作用与细胞呼吸","topic":"photosynthesis","dim":"matter"}
        },
        edges:[
          {"from":"macro","to":["protein","nucleic","poly"],"type":"class","note":"三者都是多聚体；脂肪不是生物大分子，磷脂不属于多聚体","dim":"mass"},
          {"from":"lipid","to":["fat","phospholipid"],"type":"class","note":"脂质包括脂肪、磷脂和固醇等；脂肪不是生物大分子","dim":"mass"},
          {"from":"nucleotide","to":["phosphate","pentose","base"],"type":"part","note":"一分子磷酸 + 一分子五碳糖 + 一分子含氮碱基","dim":"unit"},
          {"from":"phospholipid","to":["glycerol","fattyAcid","phosphate","base"],"type":"part","note":"磷脂由甘油、脂肪酸、磷酸和含氮碱基组成；磷脂双分子层是生物膜基本骨架","dim":"unit"},
          {"from":"aa","to":["protein"],"type":"flow","verb":"脱水缩合形成","note":"氨基酸通过肽键连接成肽链，盘曲折叠形成蛋白质","dim":"bond"},
          {"from":"nucleotide","to":["nucleic"],"type":"flow","verb":"脱水缩合形成","note":"相邻核苷酸通过磷酸二酯键连接成核苷酸链","dim":"bond"},
          {"from":"glucose","to":["poly"],"type":"flow","verb":"脱水缩合形成","note":"淀粉、糖原、纤维素的基本单位都是葡萄糖，通过糖苷键连接","dim":"bond"},
          {"from":"protein","to":["nucleic"],"type":"parallel","note":"都是多聚体，但单体与连接键不同：氨基酸与肽键 / 核苷酸与磷酸二酯键","dim":"unit"},
          {"from":"fat","to":["macro"],"type":"contrast","note":"脂肪不是多聚体，也不是生物大分子；相对分子质量较小","dim":"mass"},
          {"from":"fehling","to":["glucose"],"type":"condition","verb":"检测还原糖如","note":"水浴加热后呈砖红色沉淀；只检测还原糖，蔗糖不是还原糖","dim":"test"},
          {"from":"biuret","to":["protein"],"type":"condition","verb":"检测","note":"先加 A 液再加 B 液，出现紫色；检测的是肽键","dim":"test"},
          {"from":"iodine","to":["poly"],"type":"condition","verb":"检测淀粉如","note":"淀粉遇碘液呈蓝色；糖原遇碘呈棕褐色","dim":"test"},
          {"from":"sudan","to":["fat"],"type":"condition","verb":"检测","note":"苏丹Ⅲ染液呈橘黄色；染色后用体积分数 50% 酒精洗去浮色","dim":"test"},
          {"from":"nucleic","to":["dnarna"],"type":"bridge","note":"核酸分为 DNA 和 RNA，具体碱基、五碳糖与分布见对照","dim":"unit"},
          {"from":"glucose","to":["metabolism"],"type":"bridge","note":"光合作用把光能固定为有机物（糖类）；细胞呼吸分解葡萄糖释放能量","dim":"unit"}
        ]
      },
      examUse:[
        "先判是否多聚体：蛋白质、核酸、多糖是生物大分子；脂肪不是生物大分子，磷脂不属于多聚体。",
        "再看单体与连接键：氨基酸—肽键；核苷酸—磷酸二酯键；葡萄糖—糖苷键。",
        "鉴定试剂与颜色绑定记忆：双缩脲 → 紫色；斐林 → 砖红色沉淀（水浴加热）；碘液 → 蓝色；苏丹Ⅲ → 橘黄色。",
        "易错：核酸的基本单位是核苷酸而不是碱基；斐林试剂检测的是还原糖，不是所有糖；脂肪鉴定需用 50% 酒精洗去浮色。"
      ],
      dims:[
        {"id":"mass","sec":"identity","label":"是否生物大分子","exam":true,"values":["是（多聚体）","是（多聚体）","是（多聚体）","脂肪不是生物大分子；磷脂是生物膜的重要脂质，不属于多聚体"],"note":"生物大分子通常指相对分子质量很大的多聚体；脂肪由甘油和脂肪酸组成，相对分子质量较小。","tip":"蛋白质、核酸、多糖都是多聚体；脂肪不是多聚体，磷脂也不属于多聚体。"},
        {"id":"elements","sec":"composition","label":"元素组成","exam":true,"values":["C、H、O、N，有的含 S","C、H、O、N、P","C、H、O","脂肪：C、H、O；磷脂：C、H、O、N、P"],"note":"核酸和磷脂都含 P；蛋白质特征元素是 N（有的含 S）。","tip":"检测蛋白质用双缩脲试剂，出现紫色。"},
        {"id":"unit","sec":"composition","label":"基本单位","exam":true,"values":["氨基酸","核苷酸（脱氧核苷酸 / 核糖核苷酸）","葡萄糖","脂肪：甘油 + 脂肪酸；磷脂：甘油 + 脂肪酸 + 磷酸 + 含氮碱基"],"note":"单体脱水缩合成多聚体；淀粉、糖原、纤维素的基本单位都是葡萄糖。","tip":"核酸的基本单位是核苷酸，不是碱基。"},
        {"id":"bond","sec":"composition","label":"连接键","exam":true,"values":["肽键（—CO—NH—）","磷酸二酯键；碱基间氢键","糖苷键","酯键；磷脂分子间靠疏水相互作用排列"],"note":"氨基酸脱水缩合形成肽键，同时脱去水；核苷酸连接形成磷酸二酯键。","tip":"n 个氨基酸形成 1 条肽链，肽键数 = n−1，脱去水分子数 = n−1。"},
        {"id":"structure","sec":"composition","label":"结构层次","exam":false,"values":["氨基酸 → 肽链 → 盘曲折叠 → 蛋白质","核苷酸 → 核苷酸链 → DNA 双螺旋 / RNA 单链","葡萄糖 → 多糖链（直链或支链）","甘油 + 3 脂肪酸 → 脂肪；磷脂双分子层构成生物膜骨架"],"note":"蛋白质结构多样性取决于氨基酸种类、数目、排列顺序和肽链空间结构。","tip":"蛋白质变性破坏空间结构，不断裂肽键。"},
        {"id":"function","sec":"function","label":"主要功能","exam":true,"values":["结构、催化、运输、免疫、信息传递","携带遗传信息（DNA），传递遗传信息（mRNA），组成核糖体（rRNA）","能源物质、结构成分、细胞识别","储能、保温、缓冲；磷脂构成生物膜"],"note":"功能由结构决定；核酸是遗传信息的携带者。","tip":"糖类是主要能源物质，脂肪是良好储能物质。"},
        {"id":"test","sec":"function","label":"鉴定试剂与现象","exam":true,"values":["双缩脲试剂 → 紫色","甲基绿使 DNA 呈绿色、吡罗红使 RNA 呈红色；DNA 可用二苯胺鉴定","碘液 → 蓝色（淀粉）；斐林试剂 → 砖红色沉淀（还原糖）","苏丹Ⅲ染液 → 橘黄色；苏丹Ⅳ染液 → 红色"],"note":"斐林试剂需水浴加热；双缩脲试剂先加 A 液再加 B 液。","tip":"脂肪鉴定需用体积分数 50% 酒精洗去浮色。"},
        {"id":"hydrolysis","sec":"function","label":"水解产物","exam":false,"values":["氨基酸","核苷酸","葡萄糖","甘油和脂肪酸；磷脂水解产物更复杂"],"note":"水解与氧化分解不同：水解是断裂连接键，氧化分解是彻底氧化释放能量。","tip":"蛋白质水解断裂肽键，需要蛋白酶或肽酶。"}
      ],
      terms:[
        {"term":"生物大分子","full":"biological macromolecule","note":"通常指相对分子质量很大的多聚体；蛋白质、核酸、多糖属于此类，脂肪不属于。"},
        {"term":"单体 / 多聚体","full":"monomer / polymer","note":"单体通过脱水缩合形成多聚体；蛋白质、核酸、多糖都是多聚体。"},
        {"term":"肽键","abbr":"—CO—NH—","full":"peptide bond","note":"氨基酸脱水缩合形成的连接键；双缩脲试剂检测肽键呈紫色。"},
        {"term":"核苷酸","full":"nucleotide","note":"核酸的基本单位：一分子磷酸 + 一分子五碳糖 + 一分子含氮碱基。"},
        {"term":"磷酸二酯键","full":"phosphodiester bond","note":"连接相邻核苷酸的化学键；核苷酸链中还有碱基间氢键。"},
        {"term":"糖苷键","full":"glycosidic bond","note":"连接单糖形成多糖的化学键；淀粉、糖原、纤维素的基本单位都是葡萄糖。"},
        {"term":"双缩脲试剂","full":"biuret reagent","note":"检测肽键，呈紫色；先加 A 液再加 B 液。"},
        {"term":"斐林试剂","full":"Fehling's reagent","note":"检测还原糖，水浴加热后呈砖红色沉淀；不是检测所有糖。"},
        {"term":"苏丹Ⅲ","full":"Sudan III","note":"检测脂肪，呈橘黄色；染色后用体积分数 50% 酒精洗去浮色。"}
      ],
      links:[
        {"label":"看蛋白质与肽链模型","act":"model","key":"protein"},
        {"label":"看 DNA 双螺旋模型","act":"model","key":"dna"}
      ],
      check:"遮住答案自述：① 脂肪为什么不是生物大分子？② 核酸的基本单位和连接键是什么？③ 蛋白质、脂肪、淀粉的鉴定试剂与颜色各是什么？"
    },
    dnarna:{
      title:"DNA vs RNA",
      en:"DNA vs RNA",
      kind:"核酸分子",
      diagram:"dnarna",
      lead:"从五碳糖、碱基、链数、分布和功能五个维度比较；DNA 与 RNA 是并列的两类核酸，病毒只含其中一种。",
      cols:[
        {"key":"dna","name":"DNA","en":"deoxyribonucleic acid","sub":"脱氧核糖核酸"},
        {"key":"rna","name":"RNA","en":"ribonucleic acid","sub":"核糖核酸"}
      ],
      groups:[
        {"label":"核酸","hint":"DNA 与 RNA 是并列的两类","keys":["dna","rna"]}
      ],
      sections:[
        {"id":"composition","label":"① 化学组成"},
        {"id":"structure","label":"② 结构与分布"},
        {"id":"function","label":"③ 功能与相互联系"},
        {"id":"apply","label":"④ 实验鉴定"}
      ],
      graph:{
        nodes:{
          nucleic:{"label":"核酸","dim":"unit"},
          dna:{"label":"DNA","dim":"sugar","model":"dna"},
          rna:{"label":"RNA","dim":"sugar"},
          nucleotide:{"label":"核苷酸","dim":"unit"},
          deoxy:{"label":"脱氧核苷酸","dim":"unit"},
          ribo:{"label":"核糖核苷酸","dim":"unit"},
          phosphate:{"label":"磷酸","dim":"unit"},
          pentose:{"label":"五碳糖","dim":"unit"},
          base:{"label":"含氮碱基","dim":"unit"},
          mrna:{"label":"mRNA","dim":"function"},
          trna:{"label":"tRNA","dim":"function"},
          rrna:{"label":"rRNA","dim":"function"},
          protein:{"label":"蛋白质","topic":"biomacro","dim":"unit"},
          virus:{"label":"病毒","dim":"function"},
          dnaVirus:{"label":"DNA 病毒","dim":"function"},
          rnaVirus:{"label":"RNA 病毒","dim":"function","note":"逆转录酶可以 RNA 为模板合成 DNA"}
        },
        edges:[
          {"from":"nucleic","to":["dna","rna"],"type":"class","note":"按五碳糖不同分为 DNA 和 RNA；病毒只含其中一种","dim":"sugar"},
          {"from":"nucleotide","to":["deoxy","ribo"],"type":"class","note":"核苷酸按五碳糖不同分为脱氧核苷酸和核糖核苷酸","dim":"unit"},
          {"from":"rna","to":["mrna","trna","rrna"],"type":"class","note":"mRNA 是翻译模板，tRNA 搬运氨基酸，rRNA 组成核糖体","dim":"function"},
          {"from":"virus","to":["dnaVirus","rnaVirus"],"type":"class","note":"一种病毒只含 DNA 或 RNA 中的一种，不能同时含两种","dim":"function"},
          {"from":"nucleotide","to":["phosphate","pentose","base"],"type":"part","note":"一分子磷酸 + 一分子五碳糖 + 一分子含氮碱基","dim":"unit"},
          {"from":"dna","to":["rna"],"type":"parallel","note":"核酸下并列的两类：五碳糖、特有碱基、链型与分布不同","dim":"base"},
          {"from":"dna","to":["mrna"],"type":"flow","verb":"转录形成","note":"以 DNA 一条链为模板转录形成 mRNA；碱基配对 A—U、T—A、G—C、C—G","dim":"link"},
          {"from":"mrna","to":["protein"],"type":"flow","verb":"翻译形成","note":"在核糖体上以 mRNA 为模板翻译成蛋白质；tRNA 搬运氨基酸","dim":"link"},
          {"from":"rnaVirus","to":["dna"],"type":"flow","verb":"逆转录形成","note":"逆转录酶以 RNA 为模板合成 DNA；碱基配对 U—A、A—T、G—C、C—G","dim":"link"},
          {"from":"dna","to":["rna"],"type":"contrast","note":"DNA 特有 T、一般双螺旋；RNA 特有 U、通常单链；A、C、G 共有","dim":"base"}
        ]
      },
      examUse:[
        "一看五碳糖：脱氧核糖 → DNA；核糖 → RNA。",
        "二看特有碱基：T → DNA；U → RNA；A、C、G 两者共有。",
        "三看链型与分布：DNA 一般为规则双螺旋、主要在细胞核；RNA 通常单链、主要在细胞质。",
        "联系与病毒：DNA →（转录）RNA →（翻译）蛋白质；病毒只含一种核酸，分 DNA 病毒和 RNA 病毒。"
      ],
      dims:[
        {"id":"sugar","sec":"composition","label":"五碳糖","exam":true,"values":["脱氧核糖","核糖"],"note":"脱氧核糖比核糖少一个氧原子。","tip":"判断核酸类型先看五碳糖，再看碱基。"},
        {"id":"base","sec":"composition","label":"碱基","exam":true,"values":["A、T、C、G（T 为 DNA 特有）","A、U、C、G（U 为 RNA 特有）"],"note":"DNA 特有 T，RNA 特有 U；两者共有 A、C、G。","tip":"“DNA 有 T 无 U，RNA 有 U 无 T”是高频判断。"},
        {"id":"unit","sec":"composition","label":"基本单位","exam":false,"values":["脱氧核苷酸","核糖核苷酸"],"note":"每个核苷酸由一分子磷酸、一分子五碳糖和一分子含氮碱基组成。","tip":"DNA 与 RNA 的基本单位名称不同，不要混写。"},
        {"id":"strands","sec":"structure","label":"链数与形态","exam":true,"values":["一般为规则双螺旋","通常为单链，局部可形成配对区段"],"note":"DNA 双螺旋外侧是磷酸—脱氧核糖骨架，内侧是碱基对。","tip":"DNA 中 A—T 2 个氢键，G—C 3 个氢键。"},
        {"id":"location","sec":"structure","label":"分布","exam":true,"values":["主要在细胞核；线粒体、叶绿体含少量","主要在细胞质"],"note":"原核细胞 DNA 集中于拟核；病毒只含一种核酸，DNA 或 RNA。","tip":"观察 DNA 和 RNA 分布用甲基绿—吡罗红混合染色剂。"},
        {"id":"function","sec":"function","label":"主要功能","exam":true,"values":["遗传信息的储存者","遗传信息的传递者（mRNA、tRNA、rRNA 参与翻译）"],"note":"少数 RNA 病毒以 RNA 为遗传物质；RNA 也可催化部分反应。","tip":"mRNA 是翻译模板，tRNA 搬运氨基酸，rRNA 组成核糖体。"},
        {"id":"link","sec":"function","label":"相互联系","exam":true,"values":["转录形成 mRNA；逆转录病毒可由 RNA 合成 DNA","携带 DNA 的遗传信息，参与蛋白质合成"],"note":"中心法则：DNA → RNA → 蛋白质；部分病毒可逆转录或 RNA 复制。","tip":"逆转录需要逆转录酶，碱基配对为 A—T、U—A。"},
        {"id":"stain","sec":"apply","label":"染色鉴定","exam":false,"values":["甲基绿染成绿色","吡罗红染成红色"],"note":"教材实验：甲基绿—吡罗红混合染色剂使 DNA 呈绿色、RNA 呈红色。","tip":"盐酸可改变细胞膜通透性并使染色质中 DNA 与蛋白质分离。"}
      ],
      terms:[
        {"term":"DNA","full":"脱氧核糖核酸（deoxyribonucleic acid）","note":"主要分布在细胞核；一般规则双螺旋；特有碱基 T。"},
        {"term":"RNA","full":"核糖核酸（ribonucleic acid）","note":"主要分布在细胞质；通常单链；特有碱基 U。"},
        {"term":"mRNA","full":"信使 RNA（messenger RNA）","note":"以 DNA 为模板转录形成，是翻译的模板。"},
        {"term":"tRNA","full":"转运 RNA（transfer RNA）","note":"搬运氨基酸到核糖体，识别 mRNA 上的密码子。"},
        {"term":"rRNA","full":"核糖体 RNA（ribosomal RNA）","note":"与蛋白质共同组成核糖体。"},
        {"term":"A / T / C / G / U","full":"腺嘌呤 / 胸腺嘧啶 / 胞嘧啶 / 鸟嘌呤 / 尿嘧啶","note":"A、C、G 为 DNA 与 RNA 共有；T 为 DNA 特有，U 为 RNA 特有。"},
        {"term":"甲基绿—吡罗红","full":"methyl green—pyronin","note":"混合染色剂使 DNA 呈绿色、RNA 呈红色。"}
      ],
      links:[
        {"label":"看 DNA 双螺旋模型","act":"model","key":"dna"}
      ],
      check:"遮住答案自述：① DNA 与 RNA 的碱基差异是什么？② 甲基绿—吡罗红分别把什么染成什么颜色？③ 哪些细胞结构含 DNA？"
    },
    photosynthesis:{
      title:"光合作用 vs 细胞呼吸",
      en:"Photosynthesis vs cellular respiration",
      kind:"代谢过程",
      diagram:"photosynthesis",
      lead:"先分同化与异化：光合作用在叶绿体把光能固定为有机物，细胞呼吸分解有机物释放能量；两者通过 O₂、CO₂ 与有机物相互联系。",
      cols:[
        {"key":"photo","name":"光合作用","en":"photosynthesis","sub":"同化作用 · 储存能量"},
        {"key":"resp","name":"细胞呼吸","en":"cellular respiration","sub":"异化作用 · 释放能量"}
      ],
      groups:[
        {"label":"同化作用 · 光能→化学能","hint":"主要在叶绿体","keys":["photo"]},
        {"label":"异化作用 · 有机物→ATP","hint":"细胞质基质与线粒体","keys":["resp"]}
      ],
      sections:[
        {"id":"site","label":"① 先判场所与条件"},
        {"id":"matter","label":"② 物质与能量变化"},
        {"id":"link","label":"③ 联系与曲线"},
        {"id":"apply","label":"④ 实验与考试应用"}
      ],
      graph:{
        nodes:{
          metabolism:{"label":"细胞代谢","dim":"relation"},
          photo:{"label":"光合作用","dim":"site"},
          resp:{"label":"细胞呼吸","dim":"site"},
          light:{"label":"光反应","dim":"stages"},
          dark:{"label":"暗反应","dim":"stages"},
          aerobic:{"label":"有氧呼吸","topic":"respiration","dim":"site"},
          anaerobic:{"label":"无氧呼吸","topic":"respiration","dim":"site"},
          chloroplast:{"label":"叶绿体","dim":"site"},
          mito:{"label":"线粒体","dim":"site","model":"mito"},
          enzyme:{"label":"酶","dim":"condition","model":"enzyme"},
          atp:{"label":"ATP","dim":"energy","model":"atp"},
          nadph:{"label":"NADPH","dim":"energy"},
          glucose:{"label":"有机物（糖类）","dim":"matter"},
          co2:{"label":"CO₂","dim":"relation"},
          o2:{"label":"O₂","dim":"relation"},
          h2o:{"label":"H₂O","dim":"relation"},
          gross:{"label":"总光合","dim":"curve"},
          net:{"label":"净光合","dim":"curve"},
          respRate:{"label":"呼吸速率","dim":"curve"},
          activeTransport:{"label":"主动运输","topic":"transport","dim":"energy"},
          macro:{"label":"生物大分子与脂质","topic":"biomacro","dim":"unit"}
        },
        edges:[
          {"from":"metabolism","to":["photo","resp"],"type":"class","note":"细胞代谢包括同化作用（光合作用）与异化作用（细胞呼吸）","dim":"relation"},
          {"from":"photo","to":["light","dark"],"type":"part","note":"光反应在类囊体薄膜，暗反应在叶绿体基质","dim":"stages"},
          {"from":"resp","to":["aerobic","anaerobic"],"type":"class","note":"按是否需要 O₂、有机物是否彻底氧化划分","dim":"site"},
          {"from":"gross","to":["net","respRate"],"type":"part","note":"总光合 = 净光合 + 呼吸；净光合是实际积累量","dim":"curve"},
          {"from":"light","to":["dark"],"type":"flow","verb":"提供 ATP 与 NADPH 给","note":"暗反应把 ADP、Pi 和 NADP+ 回给光反应","dim":"stages"},
          {"from":"co2","to":["glucose"],"type":"flow","verb":"固定、还原生成","note":"CO₂ + C₅ → 2C₃；C₃ 在 ATP 与 NADPH 参与下还原为糖类","dim":"matter"},
          {"from":"glucose","to":["co2"],"type":"flow","verb":"氧化分解为","note":"细胞呼吸把有机物分解为 CO₂ 和 H₂O（有氧）或乳酸 / 酒精 + CO₂（无氧）","dim":"matter"},
          {"from":"light","to":["o2","atp","nadph"],"type":"condition","verb":"产生","note":"水光解产生 O₂ 与 NADPH；光能转化为 ATP 中活跃化学能","dim":"energy"},
          {"from":"dark","to":["atp","nadph"],"type":"condition","verb":"消耗","note":"C₃ 还原消耗 ATP 与 NADPH；光反应产生的 ATP 只供暗反应","dim":"energy"},
          {"from":"photo","to":["chloroplast"],"type":"condition","verb":"场所是","note":"光反应在类囊体薄膜，暗反应在叶绿体基质；蓝细菌无叶绿体但含光合片层","dim":"site"},
          {"from":"resp","to":["mito"],"type":"condition","verb":"主要场所是","note":"有氧呼吸第一阶段在细胞质基质，第二、三阶段在线粒体；无氧呼吸只在细胞质基质","dim":"site"},
          {"from":"photo","to":["enzyme"],"type":"condition","verb":"需要","note":"还需光、色素、CO₂ 和适宜温度；光反应需光，暗反应不需光","dim":"condition"},
          {"from":"resp","to":["enzyme"],"type":"condition","verb":"需要","note":"有氧呼吸需 O₂；无氧呼吸不需 O₂；影响因素包括温度、O₂ 浓度","dim":"condition"},
          {"from":"photo","to":["co2","h2o"],"type":"condition","verb":"利用","note":"CO₂ 和 H₂O 是光合作用原料；释放的 O₂ 来自水的光解","dim":"matter"},
          {"from":"resp","to":["o2","glucose"],"type":"condition","verb":"需要","note":"有氧呼吸消耗 O₂ 氧化分解有机物；O₂ 只在第三阶段参与","dim":"matter"},
          {"from":"resp","to":["co2","h2o"],"type":"condition","verb":"产生","note":"有氧呼吸产生 CO₂ 和 H₂O；无氧呼吸产生乳酸或酒精 + CO₂","dim":"matter"},
          {"from":"photo","to":["resp"],"type":"parallel","note":"同化与异化：物质流向相反、能量来源与去向不同，但相互依存","dim":"relation"},
          {"from":"gross","to":["net"],"type":"contrast","note":"总光合速率 = 净光合速率 + 呼吸速率；光补偿点时净光合为 0","dim":"curve"},
          {"from":"atp","to":["activeTransport"],"type":"bridge","note":"主动运输消耗细胞呼吸产生的 ATP；光反应产生的 ATP 只供暗反应","dim":"energy"},
          {"from":"glucose","to":["macro"],"type":"bridge","note":"糖类是生物大分子；葡萄糖是光合产物与呼吸底物","dim":"matter"}
        ]
      },
      examUse:[
        "第一步分作用：同化（合成有机物、储存能量）→ 光合作用；异化（分解有机物、释放能量）→ 细胞呼吸。",
        "第二步看场所与条件：光反应在类囊体薄膜、需光；暗反应在叶绿体基质、需 ATP 与 NADPH；有氧呼吸第三阶段在线粒体内膜、消耗 O₂。",
        "第三步算清总净值：总光合 = 净光合 + 呼吸；光补偿点时总光合 = 呼吸，净光合为 0。",
        "曲线判定：光强为 0 时只进行呼吸，CO₂ 释放量代表呼吸速率；平台期限制因素换看 CO₂ 浓度、温度或酶量。",
        "易错：光反应产生的 ATP 只用于暗反应；O₂ 中的氧来自水；有氧呼吸 CO₂ 产生于第二阶段，O₂ 在第三阶段被消耗。"
      ],
      dims:[
        {"id":"site","sec":"site","label":"主要场所","exam":true,"values":["叶绿体：光反应在类囊体薄膜，暗反应在叶绿体基质","细胞质基质（第一阶段）+ 线粒体基质（第二阶段）+ 线粒体内膜（第三阶段）；无氧呼吸只在细胞质基质"],"note":"绿色植物在叶绿体进行光合作用；蓝细菌无叶绿体但含光合片层也能光合；几乎活细胞都能进行细胞呼吸。","tip":"暗反应不在线粒体；“叶绿体基质”不是“细胞质基质”。"},
        {"id":"condition","sec":"site","label":"条件与酶","exam":true,"values":["光反应需光、色素和酶；暗反应需酶，不需要光但依赖光反应提供的 ATP 与 NADPH","需酶；有氧呼吸需 O₂，无氧呼吸不需要 O₂"],"note":"温度、pH 影响酶活性；光强、CO₂ 浓度影响光合速率。","tip":"光反应停止，暗反应因缺少 ATP 与 NADPH 很快减弱；但暗反应本身不需要光。"},
        {"id":"matter","sec":"matter","label":"物质变化","exam":true,"values":["CO₂ 固定：CO₂ + C₅ → 2C₃；C₃ 还原生成有机物；水在光反应分解产生 O₂ 与 NADPH","葡萄糖 → 丙酮酸 → CO₂ + H₂O（有氧）；葡萄糖 → 乳酸或酒精 + CO₂（无氧）"],"note":"光合作用把无机物合成有机物；细胞呼吸把有机物分解为无机物。","tip":"光合作用释放的 O₂ 中氧来自水；有氧呼吸生成的 H₂O 中氧来自 O₂，CO₂ 中的氧来自葡萄糖和水。"},
        {"id":"energy","sec":"matter","label":"能量变化","exam":true,"values":["光能 → ATP 与 NADPH 中活跃化学能 → 有机物中稳定化学能","有机物中稳定化学能 → ATP 中活跃化学能 + 热能（有氧释放大量能量，无氧只释放少量能量）"],"note":"ATP 是直接能源物质，不是储能物质。","tip":"光反应产生的 ATP 只供暗反应；细胞呼吸产生的 ATP 供各项生命活动。"},
        {"id":"stages","sec":"matter","label":"阶段与部位","exam":false,"values":["光反应（类囊体薄膜）：水光解、产生 ATP 与 NADPH；暗反应（叶绿体基质）：CO₂ 固定、C₃ 还原","有氧呼吸三阶段：第一阶段细胞质基质、第二阶段线粒体基质、第三阶段线粒体内膜"],"note":"两个过程都分阶段进行，阶段之间通过物质与能量相连。","tip":"有氧呼吸第一、二阶段都释放少量能量，第三阶段释放大量能量。"},
        {"id":"relation","sec":"link","label":"物质与能量联系","exam":true,"values":["为细胞呼吸提供有机物和 O₂；消耗呼吸产生的 CO₂，释放 O₂","为光合作用提供 CO₂ 和 H₂O；消耗光合产生的有机物和 O₂"],"note":"光合作用与细胞呼吸相反又相互依存；生态系统中二者共同维持碳氧平衡。","tip":"同一细胞白天光合速率可大于呼吸速率；夜间通常只进行呼吸。"},
        {"id":"curve","sec":"link","label":"影响因素与曲线","exam":true,"values":["光强、CO₂ 浓度、温度；光补偿点时总光合 = 呼吸；光饱和点后限制因素转为 CO₂ 浓度或温度","温度、O₂ 浓度；CO₂ 释放量可表示呼吸速率；有氧呼吸随 O₂ 浓度升高先增强后趋于饱和"],"note":"总光合速率 = 净光合速率 + 呼吸速率；测得的 CO₂ 吸收量通常是净光合。","tip":"光照强度为 0，光合为 0，但呼吸不为 0。"},
        {"id":"apply","sec":"apply","label":"实验与鉴定","exam":true,"values":["绿叶中色素的提取与分离（无水乙醇提取、层析液分离）；检测 O₂ 释放、CO₂ 消耗或有机物积累反映光合强弱","探究酵母菌细胞呼吸的方式：有氧组与无氧组对比；CO₂ 用澄清石灰水或溴麝香草酚蓝检测，酒精用酸性重铬酸钾检测"],"note":"实验设计要控制变量并设对照；结论要限定条件。","tip":"无氧组需封口放置一段时间耗尽 O₂ 后再连通检测；酸性重铬酸钾由橙色变灰绿色说明有酒精。"},
        {"id":"exam","sec":"apply","label":"考场易错","exam":true,"values":["突然停止光照：光反应停止，ATP 与 NADPH 减少，C₃ 还原减弱 → C₃ 增多、C₅ 减少","突然停止 CO₂：CO₂ 固定减弱 → C₃ 减少、C₅ 增多；有氧呼吸 CO₂ 产生于第二阶段，消耗 O₂ 在第三阶段"],"note":"光照或 CO₂ 突变题先抓“ATP/NADPH 和 C₃/C₅ 的生成与消耗”。","tip":"光反应产生的 ATP 不能用于细胞其他生命活动；细胞呼吸产生的 ATP 可以。"}
      ],
      terms:[
        {"term":"光合作用","full":"photosynthesis","note":"绿色植物等利用光能，把 CO₂ 和 H₂O 合成有机物并释放 O₂ 的过程；场所是叶绿体。"},
        {"term":"光反应","full":"light reaction","note":"在类囊体薄膜上进行；需光、色素和酶；水光解产生 O₂、NADPH，并合成 ATP。"},
        {"term":"暗反应","full":"dark reaction","note":"在叶绿体基质中进行；不需光，但需要光反应提供的 ATP 与 NADPH；包括 CO₂ 固定与 C₃ 还原。"},
        {"term":"NADPH","full":"还原型辅酶Ⅱ（nicotinamide adenine dinucleotide phosphate）","note":"光反应产生，用于暗反应中 C₃ 的还原；教材中也可用 [H] 表示。"},
        {"term":"ATP","full":"腺苷三磷酸（adenosine triphosphate）","note":"直接能源物质；光反应产生的 ATP 只用于暗反应，细胞呼吸产生的 ATP 用于各项生命活动。"},
        {"term":"总光合","full":"gross photosynthesis","note":"植物制造有机物的总量；总光合速率 = 净光合速率 + 呼吸速率。"},
        {"term":"净光合","full":"net photosynthesis","note":"植物实际积累的有机物量；常用 CO₂ 吸收量或 O₂ 释放量表示。"},
        {"term":"光补偿点","full":"light compensation point","note":"总光合速率 = 呼吸速率时的光照强度，净光合为 0。"},
        {"term":"光饱和点","full":"light saturation point","note":"光合速率不再随光强增大而明显提高的光照强度，限制因素转为 CO₂ 浓度、温度等。"},
        {"term":"溴麝香草酚蓝","full":"bromothymol blue","note":"检测 CO₂：溶液由蓝变绿再变黄；也可用澄清石灰水变浑浊检测。"},
        {"term":"酸性重铬酸钾","full":"acidic potassium dichromate","note":"检测酒精：橙色变为灰绿色；需在酸性条件下使用。"}
      ],
      links:[
        {"label":"打开细胞呼吸实验台","href":"生物演示.html#respiration"},
        {"label":"打开色素提取与分离实验台","href":"生物演示.html#pigments"},
        {"label":"看线粒体模型","act":"model","key":"mito"}
      ],
      check:"遮住答案自述：① 光反应和暗反应的场所与条件各是什么？② 总光合、净光合与呼吸怎样换算？③ 光照突然停止时 C₃ 和 C₅ 怎样变化？④ 有氧呼吸的 CO₂ 和 H₂O 分别在哪一阶段产生？"
    },
    respiration:{
      title:"有氧呼吸 vs 无氧呼吸",
      en:"Aerobic vs anaerobic respiration",
      kind:"细胞呼吸",
      diagram:"respiration",
      lead:"先看是否需要 O₂、有机物是否彻底氧化：有氧呼吸三阶段彻底分解，释放大量能量；无氧呼吸在细胞质基质进行，只在第一阶段释放少量能量。",
      cols:[
        {"key":"aer","name":"有氧呼吸","en":"aerobic respiration","sub":"需 O₂ · 彻底氧化"},
        {"key":"ana","name":"无氧呼吸","en":"anaerobic respiration","sub":"不需 O₂ · 不彻底氧化"}
      ],
      groups:[
        {"label":"有氧呼吸 · 三阶段","hint":"细胞质基质 → 线粒体基质 → 线粒体内膜","keys":["aer"]},
        {"label":"无氧呼吸 · 两阶段","hint":"全程在细胞质基质","keys":["ana"]}
      ],
      sections:[
        {"id":"site","label":"① 先判场所与条件"},
        {"id":"stage","label":"② 阶段与产物"},
        {"id":"energy","label":"③ 能量与实验"},
        {"id":"apply","label":"④ 实例与考试应用"}
      ],
      graph:{
        nodes:{
          resp:{"label":"细胞呼吸","dim":"site"},
          aerobic:{"label":"有氧呼吸","dim":"site"},
          anaerobic:{"label":"无氧呼吸","dim":"site"},
          stage1:{"label":"第一阶段","dim":"stages"},
          stage2a:{"label":"有氧第二阶段","dim":"stages"},
          stage3:{"label":"第三阶段","dim":"stages"},
          stage2n:{"label":"无氧第二阶段","dim":"stages"},
          pyruvate:{"label":"丙酮酸","dim":"stages"},
          hydrogen:{"label":"[H]","dim":"stages","note":"还原型辅酶，教材简写为 [H]"},
          o2:{"label":"O₂","dim":"oxygen"},
          h2o:{"label":"H₂O","dim":"stages"},
          co2:{"label":"CO₂","dim":"co2"},
          lactic:{"label":"乳酸","dim":"product"},
          ethanol:{"label":"酒精","dim":"product"},
          lacticFerm:{"label":"乳酸发酵","dim":"product"},
          alcoholFerm:{"label":"酒精发酵","dim":"product"},
          atp:{"label":"ATP","dim":"energy","model":"atp"},
          mito:{"label":"线粒体","dim":"site","model":"mito"},
          muscle:{"label":"人和动物骨骼肌细胞","dim":"type"},
          yeast:{"label":"酵母菌","dim":"type","note":"兼性厌氧：有氧时有氧呼吸，无氧时酒精发酵"},
          activeTransport:{"label":"主动运输","topic":"transport","dim":"energy"},
          photoTopic:{"label":"光合作用与细胞呼吸","topic":"photosynthesis","dim":"relation"}
        },
        edges:[
          {"from":"resp","to":["aerobic","anaerobic"],"type":"class","note":"按是否需要 O₂、有机物是否彻底氧化划分","dim":"site"},
          {"from":"anaerobic","to":["lacticFerm","alcoholFerm"],"type":"class","note":"第二阶段酶不同：乳酸发酵只生成乳酸；酒精发酵生成酒精和 CO₂","dim":"product"},
          {"from":"aerobic","to":["stage1","stage2a","stage3"],"type":"part","note":"依次在细胞质基质、线粒体基质、线粒体内膜进行","dim":"stages"},
          {"from":"aerobic","to":["mito"],"type":"condition","verb":"主要场所是","note":"第一阶段在细胞质基质，第二、三阶段在线粒体；无氧呼吸只在细胞质基质","dim":"site"},
          {"from":"anaerobic","to":["stage1","stage2n"],"type":"part","note":"两阶段都在细胞质基质；第二阶段不释放能量","dim":"stages"},
          {"from":"stage1","to":["pyruvate"],"type":"flow","verb":"分解葡萄糖生成","note":"葡萄糖 → 2丙酮酸 + 4[H] + 少量能量；有氧和无氧共有","dim":"stages"},
          {"from":"hydrogen","to":["h2o"],"type":"flow","verb":"与 O₂ 结合生成","note":"第三阶段：24[H] + 6O₂ → 12H₂O + 大量能量","dim":"stages"},
          {"from":"pyruvate","to":["lactic"],"type":"flow","verb":"在细胞质基质还原为","note":"乳酸发酵：C₆H₁₂O₆ → 2C₃H₆O₃ + 少量能量；第二阶段不释放能量","dim":"product"},
          {"from":"pyruvate","to":["ethanol"],"type":"flow","verb":"在细胞质基质分解为","note":"酒精发酵：C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂ + 少量能量","dim":"product"},
          {"from":"aerobic","to":["o2"],"type":"condition","verb":"需要","note":"O₂ 只在第三阶段参与，与 [H] 结合生成 H₂O","dim":"oxygen"},
          {"from":"anaerobic","to":["o2"],"type":"condition","verb":"不需要","note":"有 O₂ 时无氧呼吸受抑制；无氧呼吸只在第一阶段释放少量能量","dim":"oxygen"},
          {"from":"stage2a","to":["co2"],"type":"condition","verb":"产生","note":"CO₂ 产生于有氧呼吸第二阶段；第三阶段不产生 CO₂","dim":"co2"},
          {"from":"muscle","to":["co2"],"type":"condition","verb":"无氧呼吸不产生","note":"人和动物骨骼肌细胞无氧呼吸产乳酸，不产 CO₂；CO₂ 来自有氧呼吸第二阶段","dim":"type"},
          {"from":"yeast","to":["alcoholFerm"],"type":"condition","verb":"无氧时进行","note":"酵母菌兼性厌氧：有氧时有氧呼吸，无氧时酒精发酵；可用于探究细胞呼吸方式","dim":"type"},
          {"from":"aerobic","to":["anaerobic"],"type":"parallel","note":"同属细胞呼吸；有氧彻底氧化释放大量能量，无氧不彻底只释放少量能量","dim":"energy"},
          {"from":"lactic","to":["ethanol"],"type":"parallel","note":"产物不同取决于无氧呼吸第二阶段的酶；乳酸发酵不产 CO₂，酒精发酵产 CO₂","dim":"product"},
          {"from":"lacticFerm","to":["alcoholFerm"],"type":"contrast","note":"乳酸发酵不产生 CO₂，酒精发酵产生 CO₂；人和动物骨骼肌细胞无氧呼吸只产乳酸，不产酒精和 CO₂","dim":"product"},
          {"from":"atp","to":["activeTransport"],"type":"bridge","note":"主动运输消耗细胞呼吸产生的 ATP","dim":"energy"},
          {"from":"resp","to":["photoTopic"],"type":"bridge","note":"呼吸为光合提供 CO₂ 和 H₂O；光合为呼吸提供有机物和 O₂"}
        ]
      },
      examUse:[
        "第一步看 O₂：需要 O₂、彻底氧化 → 有氧呼吸；不需要 O₂、有机物不彻底氧化 → 无氧呼吸。",
        "第二步看场所：有氧呼吸第一阶段在细胞质基质，第二、三阶段在线粒体；无氧呼吸全程在细胞质基质。",
        "第三步看产物：CO₂ + H₂O → 有氧；乳酸或酒精 + CO₂ → 无氧；人体肌细胞、乳酸菌、马铃薯块茎、甜菜块根产乳酸；酵母菌、多数植物细胞产酒精。",
        "能量判定：有氧呼吸三个阶段都释放能量，第三阶段释放最多；无氧呼吸只在第一阶段释放少量能量，第二阶段不释放能量。",
        "实验与易错：探究酵母菌呼吸方式需设置有氧组和无氧组对比；CO₂ 用澄清石灰水或溴麝香草酚蓝检测，酒精用酸性重铬酸钾（橙色→灰绿色）检测；人体肌细胞无氧呼吸不产生 CO₂。"
      ],
      dims:[
        {"id":"site","sec":"site","label":"主要场所","exam":true,"values":["细胞质基质（第一阶段）+ 线粒体基质（第二阶段）+ 线粒体内膜（第三阶段）","全过程在细胞质基质；线粒体不参与"],"note":"有氧呼吸第一阶段与无氧呼吸第一阶段相同，都在细胞质基质。","tip":"无氧呼吸的场所不是线粒体；线粒体是有氧呼吸的主要场所，不是唯一场所。"},
        {"id":"oxygen","sec":"site","label":"是否需要 O₂","exam":true,"values":["需要：O₂ 在第三阶段与 [H] 结合生成 H₂O","不需要：有 O₂ 时无氧呼吸受抑制"],"note":"有氧呼吸消耗 O₂ 并生成水；无氧呼吸不消耗 O₂。","tip":"O₂ 只参与有氧呼吸第三阶段，不参与第一、二阶段。"},
        {"id":"stages","sec":"stage","label":"阶段划分","exam":true,"values":["第一阶段：葡萄糖 → 丙酮酸 + [H] + 少量能量（细胞质基质）；第二阶段：丙酮酸 + H₂O → CO₂ + [H] + 少量能量（线粒体基质）；第三阶段：[H] + O₂ → H₂O + 大量能量（线粒体内膜）","第一阶段与有氧呼吸相同；第二阶段：丙酮酸 + [H] → 乳酸或酒精 + CO₂（不释放能量）"],"note":"无氧呼吸第二阶段不释放能量，也不合成 ATP。","tip":"有氧呼吸消耗水在第二阶段，生成水在第三阶段；CO₂ 产生于第二阶段。"},
        {"id":"product","sec":"stage","label":"产物","exam":true,"values":["CO₂ 和 H₂O","乳酸（乳酸发酵），或酒精 + CO₂（酒精发酵）"],"note":"有氧呼吸把葡萄糖彻底氧化分解；无氧呼吸产物不彻底，取决于第二阶段酶和生物类型。","tip":"有氧呼吸释放的 CO₂ 中的氧来自葡萄糖和水；生成 H₂O 中的氧来自 O₂。"},
        {"id":"co2","sec":"stage","label":"CO₂ 产生","exam":true,"values":["有氧呼吸第二阶段产生 CO₂","酒精发酵产生 CO₂；乳酸发酵不产生 CO₂"],"note":"产乳酸的细胞无氧呼吸不释放 CO₂，只有产酒精的细胞无氧呼吸才释放 CO₂。","tip":"人体肌细胞无氧呼吸只产乳酸不产 CO₂；人体 CO₂ 来自有氧呼吸。"},
        {"id":"energy","sec":"energy","label":"能量释放","exam":true,"values":["三个阶段都释放能量，第三阶段释放大量能量，合成大量 ATP","只在第一阶段释放少量能量，合成少量 ATP；第二阶段不释放能量"],"note":"细胞呼吸释放的能量部分储存在 ATP 中，其余以热能散失。","tip":"无氧呼吸并非不释放能量，而是释放少量能量。"},
        {"id":"type","sec":"energy","label":"生物类型与实例","exam":false,"values":["绝大多数生物进行有氧呼吸；酵母菌、植物细胞等在有氧条件下以有氧呼吸为主","乳酸发酵：乳酸菌、人和动物骨骼肌细胞、马铃薯块茎、甜菜块根、玉米胚；酒精发酵：酵母菌、多数植物细胞（如水淹的根）"],"note":"酵母菌是兼性厌氧生物：有氧进行有氧呼吸，无氧进行酒精发酵。","tip":"马铃薯块茎、甜菜块根无氧呼吸产乳酸，不产酒精；玉米胚也产乳酸。"},
        {"id":"experiment","sec":"energy","label":"探究酵母菌呼吸方式","exam":true,"values":["有氧组：通气培养，澄清石灰水变浑浊快且明显（或溴麝香草酚蓝由蓝变绿再变黄），酸性重铬酸钾不变灰绿色","无氧组：封口放置一段时间耗尽 O₂ 后再连通检测，石灰水变浑浊较慢；滤液使酸性重铬酸钾由橙色变灰绿色"],"note":"有氧组和无氧组都是实验组，互为对照；CO₂ 检测也可用溴麝香草酚蓝水溶液。","tip":"无氧组要先用封口放置耗尽瓶内 O₂，否则酵母菌会先进行有氧呼吸干扰结果。"},
        {"id":"exam","sec":"apply","label":"考场易错","exam":true,"values":["算消耗葡萄糖量：有氧呼吸释放大量能量，无氧呼吸效率低；氧气浓度升高会抑制无氧呼吸","有氧呼吸吸收 O₂ 量 = 释放 CO₂ 量（以葡萄糖为底物）；无氧呼吸产乳酸不释放 CO₂，产酒精释放 CO₂"],"note":"根据 O₂ 吸收量与 CO₂ 释放量比较可判断细胞呼吸方式。","tip":"有氧呼吸 CO₂ 产生于第二阶段，H₂O 在第二阶段消耗、第三阶段生成；无氧呼吸第二阶段不产生 ATP。"}
      ],
      terms:[
        {"term":"有氧呼吸","full":"aerobic respiration","note":"需 O₂，把葡萄糖彻底氧化分解为 CO₂ 和 H₂O，释放大量能量。"},
        {"term":"无氧呼吸","full":"anaerobic respiration","note":"不需 O₂，在细胞质基质把葡萄糖不彻底氧化分解为乳酸或酒精 + CO₂，释放少量能量。"},
        {"term":"丙酮酸","full":"pyruvate","note":"C₃H₄O₃；有氧呼吸和无氧呼吸第一阶段的共同中间产物。"},
        {"term":"[H]","full":"还原型辅酶（教材简写）","note":"葡萄糖分解时产生；有氧呼吸第三阶段与 O₂ 结合生成水，释放大量能量。"},
        {"term":"乳酸发酵","full":"lactic acid fermentation","note":"无氧呼吸产物为乳酸，不产生 CO₂；如乳酸菌、人和动物骨骼肌细胞、马铃薯块茎。"},
        {"term":"酒精发酵","full":"alcohol fermentation","note":"无氧呼吸产物为酒精和 CO₂；如酵母菌、多数植物细胞。"},
        {"term":"溴麝香草酚蓝","full":"bromothymol blue","note":"检测 CO₂：由蓝变绿再变黄；也可用澄清石灰水变浑浊检测。"},
        {"term":"酸性重铬酸钾","full":"acidic potassium dichromate","note":"检测酒精：橙色变为灰绿色；需在酸性条件下使用。"},
        {"term":"酵母菌","full":"yeast","note":"兼性厌氧：有氧时有氧呼吸，无氧时酒精发酵；可用于探究细胞呼吸方式。"}
      ],
      links:[
        {"label":"打开细胞呼吸实验台","href":"生物演示.html#respiration"},
        {"label":"看线粒体模型","act":"model","key":"mito"}
      ],
      check:"遮住答案自述：① 有氧呼吸三个阶段场所、反应物和产物各是什么？② 无氧呼吸为什么只在第一阶段释放能量？③ 人体肌细胞无氧呼吸的产物是什么，是否产生 CO₂？④ 探究酵母菌呼吸方式时怎样检测 CO₂ 和酒精？"
    }
  };
  window.ModelCompareData={version:'2.1.0',relationTypes:{"class":{"label":"上下位","hint":"看“是不是”：上位 → 下位"},"part":{"label":"组成","hint":"看“由什么构成”：整体 = 部分"},"parallel":{"label":"并列","hint":"同一上位下的对照"},"flow":{"label":"流程","hint":"先后、转化或生成"},"condition":{"label":"条件","hint":"需要、提供或影响"},"contrast":{"label":"易混","hint":"不等同、要划界"},"bridge":{"label":"跨主题","hint":"跨表连接，可跳转"}},topics:TOPICS};
})();
