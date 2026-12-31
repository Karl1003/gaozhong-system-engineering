'use strict';
(function (root) {
  root.LabBenchReferences = {
    "meta": {
      "name": "全真实验室 · 真实实验参考资料库",
      "id": "lab-references",
      "version": "1.2.0",
      "updatedAt": "2026-12-31",
      "scope": "服务 P-316 全真实验室台面操作模式（LabBenchWork）的瓶子建模、实验现象与反应设计、操作步骤和实验便签；所有资料均记录来源与链接。",
      "licenseNote": "图片为公开商品图/教学资料示意图的本地研究存档，仅用于校内实验教学建模参照，版权归原作者与发布方；视频保留原站链接，不下载、不二次分发。",
      "timeCompressionNote": "虚拟台面为便于课堂观察对部分反应计时做了压缩；数量级关系（温度越高越快、浓度越大越快、酶比无机催化剂高效）与真实实验一致，绝对秒数见各实验 realData。",
      "counts": {
        "experiments": 11,
        "vessels": 11,
        "images": 30,
        "videos": 43,
        "sounds": 8,
        "audioFiles": 8
      },
      "audioNote": "音效文件由 references/synth-sounds.cjs 本地程序合成（22.05 kHz 单声道 WAV），仅作听觉辨识与操作反馈参照，不冒充现场录音。",
      "coverageNote": "第二轮扩容：实验 4→11（新增化学平衡、铜锌原电池、溶液配制、胡克定律、双缝干涉、质壁分离、临时装片），器皿 5→11，新增 19 张本地参考图、28 条视频线索与 8 条可试听 WAV。"
    },
    "experiments": [
      {
        "id": "chem-rate",
        "subject": "chem",
        "station": "chem-bench",
        "title": "反应速率：硫代硫酸钠与稀硫酸",
        "keywords": [
          "硫代硫酸钠",
          "稀硫酸",
          "反应速率",
          "温度",
          "浓度",
          "浑浊",
          "黑十字"
        ],
        "summary": "Na₂S₂O₃ 与稀硫酸反应生成淡黄色硫单质，溶液逐渐乳白浑浊并伴有刺激性气味；用出现浑浊的快慢或白纸黑十字被遮住的时间比较反应速率。",
        "equation": "Na₂S₂O₃ + H₂SO₄ → Na₂SO₄ + SO₂↑ + S↓ + H₂O",
        "phenomena": [
          "混合初期澄清，随后出现乳白色/浅黄色浑浊，硫单质为淡黄色沉淀",
          "产生有刺激性气味的 SO₂ 气体，虚拟台面不模拟嗅闻，实验便签提示通风",
          "温度升高浑浊更快；浓度增大浑浊更快",
          "白纸黑十字消失法：从正上方观察，十字轮廓刚看不清时停止计时"
        ],
        "procedure": [
          "取两支试管各加 2 mL 0.1 mol/L Na₂S₂O₃；其中一支加 1 mL 蒸馏水稀释，另一支补 1 mL 蒸馏水使两管总体积相同（浓度对照）",
          "另取两支试管各加 2 mL 0.1 mol/L Na₂S₂O₃，分别置于冷水和 40 ℃ 热水中恒温，再各加 2 mL 0.1 mol/L 稀硫酸",
          "沿试管内壁或胶头滴管悬空垂直滴加稀硫酸，振荡后立即计时",
          "在试管后方/下方放白纸画黑十字，从正上方观察至十字刚好消失，记录时间",
          "催化剂对照：10% H₂O₂ 中分别加 MnO₂ 粉末或 2 滴 1 mol/L FeCl₃，比较气泡产生速率"
        ],
        "precautions": [
          "稀硫酸用胶头滴管垂直悬空滴加，不伸入试管内",
          "水浴加热温度建议不超过 50 ℃，避免 S 进一步歧化或剧烈挥发",
          "SO₂ 有刺激性气味，实验室通风橱内进行，不直接用鼻子凑近管口闻",
          "Na₂S₂O₃ 与酸混合后要迅速计时，且每次观察位置与光线一致"
        ],
        "realData": [
          {
            "label": "0.1 mol/L Na₂S₂O₃ 10 mL + 0.1 mol/L H₂SO₄ 10 mL，12 ℃",
            "value": "约 1 分 20 秒（80 s）",
            "source": "renrendoc"
          },
          {
            "label": "0.1 mol/L Na₂S₂O₃ 10 mL + 0.1 mol/L H₂SO₄ 10 mL，25 ℃",
            "value": "约 45 s",
            "source": "renrendoc"
          },
          {
            "label": "0.1 mol/L Na₂S₂O₃ 10 mL + 0.1 mol/L H₂SO₄ 10 mL，40 ℃",
            "value": "约 20 s",
            "source": "renrendoc"
          },
          {
            "label": "0.1 mol/L Na₂S₂O₃ 10 mL + 0.1 mol/L H₂SO₄ 10 mL，50 ℃",
            "value": "约 10 s",
            "source": "renrendoc"
          },
          {
            "label": "0.2 mol/L Na₂S₂O₃ 10 mL + 0.1 mol/L H₂SO₄ 10 mL，25 ℃",
            "value": "约 8 s（偏浅黄色）",
            "source": "renrendoc"
          },
          {
            "label": "0.2 mol/L Na₂S₂O₃ 10 mL + 0.1 mol/L H₂SO₄ 10 mL，12 ℃",
            "value": "约 20 s",
            "source": "renrendoc"
          },
          {
            "label": "不同 Na₂S₂O₃ 浓度黑十字消失时间（HCl 体系，对比用）",
            "value": "0.05 M 115.2 s；0.10 M 57.6 s；0.15 M 38.4 s；0.20 M 28.8 s；0.25 M 23.0 s",
            "source": "savemyexams"
          },
          {
            "label": "不同 Na₂S₂O₃ 浓度黑十字消失时间（另一组 HCl 体系）",
            "value": "0.02 M 170 s；0.04 M 90 s；0.06 M 82 s；0.08 M 42 s；0.10 M 34 s；0.12 M 30 s；0.14 M 28 s",
            "source": "oasis-pdf"
          },
          {
            "label": "0.1 mol/L Na₂S₂O₃ 与 1.5 mol/L HCl（17 ℃，浊度法）",
            "value": "0.05 M 79.62 s；0.1 M 32.23 s；0.2 M 13.62 s；0.3 M 9.53 s；0.4 M 8.27 s；0.5 M 7.04 s",
            "source": "ntsec-8956"
          }
        ],
        "phenomenonRules": [
          "其他条件相同时，升高温度反应速率增大；浓度越大反应速率越大",
          "温度每升高 10 ℃，反应速率通常增大到原来的 2—4 倍",
          "硫单质为淡黄色沉淀，少量时呈乳白/浅黄浑浊，不是产生气泡",
          "反应放热但不明显；有刺激性气味 SO₂ 生成"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/rate-turbidity.jpg",
            "caption": "0.1 mol/L 与 0.05 mol/L Na₂S₂O₃ 加酸后浑浊程度对比"
          },
          {
            "type": "image",
            "asset": "assets/rate-cross.jpg",
            "caption": "黑十字消失法示意图：澄清前可见十字，浑浊后十字被遮住"
          },
          {
            "type": "image",
            "asset": "assets/rate-tube.jpg",
            "caption": "200 mL 烧杯中两支试管的恒温水浴实拍"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7682773536461014390",
            "caption": "冷热水浴 5 分钟后混合，试管背画十字计时",
            "source": "douyin-rate-1"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7696058535817733285",
            "caption": "温度、浓度、催化剂三组影响因素完整操作",
            "source": "douyin-rate-6"
          },
          {
            "type": "video",
            "url": "https://m.bilibili.com/video/BV1Ey421Y7ya",
            "caption": "高中化学演示实验 15：硫代硫酸钠溶液跟稀硫酸的反应现象",
            "source": "bilibili-1"
          },
          {
            "type": "video",
            "url": "https://www.bilibili.com/video/BV14LfNY5Egu",
            "caption": "硫代硫酸钠溶液在不同温度下与稀硫酸反应（含秒表计时画面）",
            "source": "bilibili-2"
          }
        ]
      },
      {
        "id": "bio-prep-pigment",
        "subject": "bio",
        "station": "bio-prep",
        "title": "绿叶中色素的提取和分离",
        "keywords": [
          "绿叶",
          "色素",
          "提取",
          "分离",
          "纸层析",
          "滤纸条",
          "胡萝卜素",
          "叶黄素",
          "叶绿素a",
          "叶绿素b"
        ],
        "summary": "用无水乙醇提取绿叶中的脂溶性色素；以滤纸条为固定相、层析液为流动相，四种色素因在层析液中溶解度不同而随层析液上升速度不同，最终形成四条色素带。",
        "equation": "提取：色素 + 无水乙醇 → 色素乙醇溶液；分离依据：溶解度高的色素随层析液扩散快",
        "phenomena": [
          "研磨后得到深绿色匀浆/提取液",
          "滤纸条上自上而下：胡萝卜素（橙黄色，最窄最少，扩散最快）、叶黄素（黄色，较窄）、叶绿素a（蓝绿色，最宽最多，较慢）、叶绿素b（黄绿色，较宽，最慢）",
          "叶绿素约占色素总量 3/4，类胡萝卜素约占 1/4",
          "层析液沿滤纸条毛细上升，到达顶端前停止"
        ],
        "procedure": [
          "取 5 g 新鲜绿叶剪碎，放入研钵",
          "加入 SiO₂（使研磨充分）、CaCO₃（防止研磨中色素被破坏）、无水乙醇（溶解色素），迅速充分研磨",
          "用单层尼龙布或滤纸过滤，滤液收集到试管中并及时用棉塞塞紧管口",
          "取滤纸条，一端剪去两角，距该端 1 cm 处用铅笔画细横线",
          "用毛细吸管或盖玻片蘸滤液，沿铅笔线画细而直的滤液细线；吹干后重复 2—3 次",
          "烧杯中加层析液，将滤纸条轻轻插入，滤液细线不能没及层析液；用培养皿或棉塞盖住烧杯",
          "观察色带扩散，记录四条色素带的顺序、颜色与宽窄"
        ],
        "precautions": [
          "CaCO₃ 防止叶绿素被酸破坏；SiO₂ 助研磨；无水乙醇溶解色素，三者作用不能混",
          "滤液细线要细、直、齐，重复画 2—3 次并吹干，避免过粗导致色带重叠",
          "层析液不能没及滤液细线，否则色素溶解到层析液中，滤纸条上无色带",
          "层析液含石油醚、丙酮、苯等有机溶剂，易挥发且有毒，必须盖住烧杯并通风"
        ],
        "realData": [
          {
            "label": "教材配方（5 g 绿叶）",
            "value": "SiO₂ + CaCO₃ + 无水乙醇；层析液 20 份石油醚 + 2 份丙酮 + 1 份苯",
            "source": "zxxk"
          },
          {
            "label": "滤液细线",
            "value": "距底 1 cm 铅笔画线，毛细吸管/盖玻片蘸取画细直齐，吹干重复 2—3 次",
            "source": "zxxk"
          },
          {
            "label": "改进配方（视频参考）",
            "value": "石油醚:乙酸乙酯 = 9:1，10 mL 层析液；盖玻片按压画线，吹干重复 20 次以上",
            "source": "douyin-pigment-2"
          },
          {
            "label": "色素带比例",
            "value": "叶绿素约 3/4，类胡萝卜素约 1/4；叶绿素a带最宽、含量最多",
            "source": "douyin-pigment-3"
          },
          {
            "label": "异常现象",
            "value": "细线过粗→色带重叠；层析液没及细线→无色带；缺 CaCO₃→叶绿素带变窄；未重复画线→色带过浅",
            "source": "zxxk"
          }
        ],
        "phenomenonRules": [
          "扩散速度：胡萝卜素 > 叶黄素 > 叶绿素a > 叶绿素b",
          "溶解度：胡萝卜素最高，叶绿素b最低",
          "含量：叶绿素a > 叶绿素b > 叶黄素 > 胡萝卜素",
          "色带宽度：叶绿素a最宽，胡萝卜素最窄"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/pigment-bands.jpg",
            "caption": "滤纸条上四条色素带与标注"
          },
          {
            "type": "image",
            "asset": "assets/pigment-bands-real.jpg",
            "caption": "学生手工操作得到的滤纸条色带（偏浅）"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7546412540881505587",
            "caption": "石油醚:乙酸乙酯=9:1，盖玻片画线、电吹风重复吹干",
            "source": "douyin-pigment-2"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7719114981199644323",
            "caption": "微观视角解释毛细上升与滤纸吸附",
            "source": "douyin-pigment-4"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7306843517224111386",
            "caption": "圆形滤纸同心圆分离效果",
            "source": "douyin-pigment-5"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7452555216643312950",
            "caption": "盖玻片按压画线，重复 20 次以上",
            "source": "douyin-pigment-6"
          }
        ]
      },
      {
        "id": "chem-titration",
        "subject": "chem",
        "station": "chem-titration",
        "title": "酸碱中和滴定（酚酞指示剂）",
        "keywords": [
          "滴定",
          "酚酞",
          "终点",
          "浅粉红",
          "碱式滴定管",
          "锥形瓶"
        ],
        "summary": "用已知浓度的标准液滴定未知浓度溶液，以酚酞由无色变为浅粉红且半分钟内不褪色作为终点；读数看滴定管液面凹液面最低处。",
        "equation": "HCl + NaOH → NaCl + H₂O",
        "phenomena": [
          "滴定前锥形瓶中酚酞无色",
          "接近终点时滴落处出现短暂粉红并迅速消失，摇动锥形瓶后颜色扩散",
          "终点：溶液刚出现并保持半分钟不褪的浅粉红色，不是深红色",
          "读数时视线与凹液面最低处相平，记录到 0.01 mL"
        ],
        "procedure": [
          "检漏、洗涤、润洗滴定管并排尽尖嘴气泡",
          "滴定管装标准 NaOH 溶液并调零，记录初读数",
          "用移液管取一定体积待测盐酸于锥形瓶，加 2 滴酚酞",
          "左手控制滴定管旋塞/玻璃珠，右手摇动锥形瓶，眼睛注视锥形瓶内颜色变化",
          "接近终点时半滴加入，溶液浅粉红且 30 s 不褪色即停止滴定",
          "静置后读取末读数，计算消耗体积与待测浓度"
        ],
        "precautions": [
          "终点是浅粉红不是深红；滴到深红说明过量",
          "滴定管尖嘴不能有气泡，读数前静置",
          "锥形瓶不能用待测液润洗；滴定管必须用标准液润洗",
          "半滴操作：让液滴悬在尖嘴，用锥形瓶内壁靠下，再用蒸馏水冲下"
        ],
        "realData": [
          {
            "label": "终点颜色",
            "value": "刚出现并保持约 30 s 的浅粉红",
            "source": "edu-free"
          },
          {
            "label": "示例读数",
            "value": "起始 0.50 mL，终点 20.04 mL，消耗 19.54 mL",
            "source": "bench-recipe"
          },
          {
            "label": "常见误差",
            "value": "滴到深粉红才停 → 消耗体积偏大 → 待测酸浓度偏高",
            "source": "royalblue"
          }
        ],
        "phenomenonRules": [
          "酚酞在酸性/中性无色，碱性变粉红",
          "半滴加入后若仍无色继续半滴；出现浅粉红即终点",
          "俯视读数偏小、仰视读数偏大"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/titration-end.jpg",
            "caption": "锥形瓶内酚酞终点浅粉红，上层深粉尚未混匀"
          },
          {
            "type": "video",
            "url": "https://m.bilibili.com/video/BV1Ey421Y7ya",
            "caption": "同工位演示视频参考（滴定操作节奏）",
            "source": "bilibili-1"
          }
        ]
      },
      {
        "id": "bio-prep-catalase",
        "subject": "bio",
        "station": "bio-prep",
        "title": "比较过氧化氢在不同条件下的分解",
        "keywords": [
          "过氧化氢",
          "过氧化氢酶",
          "肝脏研磨液",
          "FeCl₃",
          "气泡",
          "卫生香复燃"
        ],
        "summary": "2 mL H₂O₂ 分别经常温、90 ℃ 水浴、2 滴 FeCl₃、2 滴肝脏研磨液处理；观察气泡产生快慢与多少，并用带火星卫生香检验氧气。",
        "equation": "2H₂O₂ → 2H₂O + O₂↑（FeCl₃ 催化 / 过氧化氢酶催化）",
        "phenomena": [
          "1 号常温：基本无气泡",
          "2 号 90 ℃ 水浴：气泡产生较快较多，卫生香有复燃",
          "3 号加 FeCl₃：气泡产生更快更多，卫生香复燃性较强",
          "4 号加肝脏研磨液：气泡产生很快很多，卫生香复燃性更强"
        ],
        "procedure": [
          "取 4 支洁净试管，各加 2 mL H₂O₂，标号 1—4 放在试管架上",
          "2 号试管放入 90 ℃ 左右水浴加热",
          "3 号滴入 2 滴 FeCl₃ 溶液，4 号滴入 2 滴新鲜肝脏研磨液",
          "观察气泡产生快慢与多少",
          "2—3 min 后用带火星卫生香分别放在 3、4 号液面上方，观察复燃"
        ],
        "precautions": [
          "必须用新鲜动物肝脏，久置后酶活性下降",
          "FeCl₃ 与肝脏研磨液不能共用同一支滴管",
          "卫生香不要离液面太近以免引燃棉花塞；通风"
        ],
        "realData": [
          {
            "label": "加样量",
            "value": "每支试管 2 mL H₂O₂；FeCl₃ 2 滴；肝脏研磨液 2 滴",
            "source": "gurjy"
          },
          {
            "label": "水浴温度",
            "value": "90 ℃ 左右",
            "source": "gurjy"
          },
          {
            "label": "现象",
            "value": "4 号气泡明显最多，卫生香复燃最猛烈",
            "source": "bilibili-read"
          }
        ],
        "phenomenonRules": [
          "加热为分子提供能量，使更多分子成为活化分子",
          "FeCl₃ 与过氧化氢酶都降低活化能，酶催化效率更高",
          "酶具有高效性；不能据此说明酶有专一性"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/catalase-tubes.jpg",
            "caption": "四支试管对比实拍：加热、FeCl₃、肝脏研磨液气泡差异"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7696058535817733285",
            "caption": "反应速率影响因素全套操作（含催化剂对照）",
            "source": "douyin-rate-6"
          }
        ]
      },
      {
        "id": "chem-equilibrium",
        "subject": "chem",
        "station": "bench",
        "title": "浓度对化学平衡的影响（Fe³⁺–SCN⁻ 体系）",
        "keywords": [
          "化学平衡",
          "平衡移动",
          "硫氰化铁",
          "氯化铁",
          "硫氰化钾",
          "铁粉",
          "勒夏特列原理",
          "对照实验"
        ],
        "summary": "Fe³⁺ 与 SCN⁻ 生成血红色的 Fe(SCN)₃；达平衡后把溶液均分到 a、b、c 三支试管，b 加少量铁粉红色变浅，c 滴加浓 KSCN 溶液红色加深，a 作空白对照，用颜色变化判断平衡移动方向。",
        "equation": "Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃（血红色）；加铁粉：Fe + 2Fe³⁺ = 3Fe²⁺",
        "phenomena": [
          "5 mL 0.005 mol/L FeCl₃ 与 5 mL 0.015 mol/L KSCN 混合后呈红色（硫氰化铁特征色）",
          "a 管保持红色，作空白对照",
          "b 管加少量铁粉，振荡后红色逐渐变浅：Fe 消耗 Fe³⁺，c(Fe³⁺) 减小，平衡逆向移动",
          "c 管滴加 4 滴 1 mol/L KSCN 溶液，红色明显加深：c(SCN⁻) 增大，平衡正向移动",
          "颜色变化是渐变过程，需振荡混匀、静置后与 a 管并排对比观察"
        ],
        "procedure": [
          "取 5 mL 0.005 mol/L FeCl₃ 溶液于试管中，加入 5 mL 0.015 mol/L KSCN 溶液，振荡得到红色平衡混合液",
          "将混合液平均分装到 a、b、c 三支试管中，a 管留作对照",
          "向 b 管中加入少量铁粉，振荡后静置，与 a 管对比颜色变化",
          "向 c 管中滴加 4 滴 1 mol/L KSCN 溶液，振荡后静置，与 a 管对比颜色变化",
          "记录 b、c 相对 a 的颜色变化，用 Q 与 K 或 v正、v逆 解释平衡移动方向"
        ],
        "precautions": [
          "Fe(SCN)₃ 是配位平衡的简化写法，实际显色离子还包括 Fe(SCN)²⁺ 等",
          "加铁粉是把 Fe³⁺ 还原为 Fe²⁺ 而减小反应物浓度，铁粉不是催化剂",
          "KSCN 用 1 mol/L 浓溶液且只滴 4 滴；过量会使颜色过深、与对照难以区分",
          "加入溶液会稀释原体系，判断颜色变化要设 a 管等体积对照，并尽量用少量固体或浓溶液"
        ],
        "realData": [
          {
            "label": "试剂与用量",
            "value": "5 mL 0.005 mol/L FeCl₃ 溶液 + 5 mL 0.015 mol/L KSCN 溶液，混合呈红色后均分 a、b、c 三管",
            "source": "zxxk-eq"
          },
          {
            "label": "b 管现象",
            "value": "加少量铁粉，振荡后溶液红色明显变浅",
            "source": "zxxk-eq2"
          },
          {
            "label": "c 管现象",
            "value": "滴加 4 滴 1 mol/L KSCN 溶液，溶液红色明显加深",
            "source": "zxxk-eq2"
          },
          {
            "label": "b 管解释",
            "value": "Fe + 2Fe³⁺ = 3Fe²⁺，c(Fe³⁺) 减小，v正 减小，平衡向逆反应方向移动，c[Fe(SCN)₃] 减小",
            "source": "21cnjy-eq"
          },
          {
            "label": "改进定量方案",
            "value": "0.0050 mol/L FeCl₃ 与 0.0050 mol/L KSCN 等体积混合建立平衡；加 FeCl₃ 浓度足够高时颜色明显加深，低浓度等体积混合因稀释可能反而变浅",
            "source": "shturl"
          },
          {
            "label": "KCl 固体",
            "value": "加入 KCl 固体平衡不移动：K⁺、Cl⁻ 未参与 Fe³⁺ 与 SCN⁻ 的实质反应",
            "source": "zxxk-eq2"
          }
        ],
        "phenomenonRules": [
          "其他条件不变时，增大反应物浓度（或减小生成物浓度），平衡向正反应方向移动",
          "其他条件不变时，减小反应物浓度（或增大生成物浓度），平衡向逆反应方向移动",
          "颜色变深说明 c[Fe(SCN)₃] 增大，颜色变浅说明 c[Fe(SCN)₃] 减小",
          "Q < K 平衡正向移动，Q > K 平衡逆向移动，Q = K 处于平衡状态",
          "改变纯固体或纯液体的用量不改变其浓度，平衡不移动"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/equil-tubes.jpg",
            "caption": "三支试管实拍：Fe³⁺ 橙黄色、加 SCN⁻ 后血红色、稀释后颜色变浅"
          },
          {
            "type": "image",
            "asset": "assets/equil-shift.jpg",
            "caption": "教材实验对照表：a 对照红、b 加铁粉变浅、c 加 KSCN 加深"
          },
          {
            "type": "image",
            "asset": "assets/equil-complex.jpg",
            "caption": "向 KSCN 溶液逐滴加入 FeCl₃：血红色络合物下沉扩散"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7621558298289999150",
            "caption": "化学平衡的移动：三瓶分别加铁粉、氯化铁晶体、硫氰化钾",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7227290741712768259",
            "caption": "高中化学必做实验十：探究影响化学平衡移动的因素",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7551408786716577078",
            "caption": "X1-2-3 浓度对化学平衡的影响：a/b/c 三管对照",
            "source": "douyin"
          }
        ]
      },
      {
        "id": "chem-electro",
        "subject": "chem",
        "station": "bench",
        "title": "铜锌双液原电池（盐桥）",
        "keywords": [
          "原电池",
          "铜锌电池",
          "盐桥",
          "电流计",
          "氧化还原",
          "电极反应",
          "电子流向"
        ],
        "summary": "锌片插入 ZnSO₄ 溶液、铜片插入 CuSO₄ 溶液，导线经灵敏电流计连接两电极，盐桥跨接两烧杯形成闭合回路。Zn 溶解、Cu 析出，电流计指针偏转；取出盐桥指针回零。",
        "equation": "负极：Zn − 2e⁻ = Zn²⁺；正极：Cu²⁺ + 2e⁻ = Cu；总反应：Zn + Cu²⁺ = Zn²⁺ + Cu",
        "phenomena": [
          "未插入盐桥：电路断开，电流计指针指零，无电流",
          "插入盐桥：电流计指针向一侧偏转并保持，外电路有稳定电流",
          "锌片逐渐溶解变薄；铜片表面有红色物质析出，CuSO₄ 溶液蓝色变淡",
          "取出盐桥：电流计指针回零，说明内电路断开、闭合回路被破坏",
          "盐桥中 Cl⁻ 移向 Zn 侧（负极），K⁺ 移向 CuSO₄ 侧（正极）"
        ],
        "procedure": [
          "用砂纸打磨锌片、铜片至光亮，分别插入盛有 1 mol/L ZnSO₄、1 mol/L CuSO₄ 溶液的两只烧杯中",
          "用导线按“Zn 片—灵敏电流计—Cu 片”连接，先观察未接盐桥时指针是否偏转",
          "将饱和 KCl 琼脂盐桥两端分别浸入两烧杯溶液中，观察指针偏转与电极表面变化",
          "取出盐桥再观察指针，验证形成闭合回路的条件",
          "记录电流计读数、电子与盐桥离子迁移方向，写出正负极电极反应式"
        ],
        "precautions": [
          "盐桥不能用导线代替：电子只能走导线，离子走溶液和盐桥",
          "盐桥电解质不能与半电池溶液生成沉淀，Ag⁺ 体系不能用 KCl 盐桥",
          "锌片、铜片表面必须打磨干净，否则接触电阻大、现象不明显",
          "单液原电池中 Zn 直接接触 CuSO₄ 会自放电，双液原电池电流更稳定、效率更高"
        ],
        "realData": [
          {
            "label": "标准电动势（25 ℃，1 mol/L 溶液）",
            "value": "E° = E°(Cu²⁺/Cu) − E°(Zn²⁺/Zn) = 0.34 − (−0.76) = 1.10 V",
            "source": "royalblue-electro"
          },
          {
            "label": "实测演示电压",
            "value": "1.0 mol/L ZnSO₄ 与 CuSO₄、饱和 KNO₃ 盐桥，数字电压表约 1.07 V（理想约 1.10 V）",
            "source": "scienceaplus"
          },
          {
            "label": "标准演示实验",
            "value": "接好电池后电压表读 +1.10 V；取出盐桥电压降到 0；重新插入盐桥回到 +1.10 V",
            "source": "cider"
          },
          {
            "label": "实验现象",
            "value": "电流表指针偏转，锌片逐渐溶解，铜片上有红色物质析出；取出盐桥后指针不再偏转",
            "source": "book118-electro"
          },
          {
            "label": "盐桥离子迁移",
            "value": "Cl⁻ 移向负极（Zn 侧），K⁺ 移向正极（Cu 侧），维持溶液电中性",
            "source": "book118-electro"
          },
          {
            "label": "琼脂盐桥配方",
            "value": "2 g 琼脂 + 4 g KCl + 100 mL 蒸馏水，加热煮沸后趁热倒入 U 形管，冷却凝固",
            "source": "ccspublishing"
          }
        ],
        "phenomenonRules": [
          "原电池构成条件：活泼性不同的两个电极、电解质溶液、形成闭合回路、能自发进行的氧化还原反应",
          "电子从负极（Zn）经外电路流向正极（Cu），电流方向与电子流向相反",
          "负极发生氧化反应（Zn 溶解），正极发生还原反应（Cu²⁺ 析出）",
          "盐桥作用：沟通内电路、保持两边溶液电中性，使电流持续稳定",
          "取出盐桥不能形成闭合回路，电流计指针回零"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/electro-cell.jpg",
            "caption": "铜锌双液原电池实拍：ZnSO₄/Zn 与 CuSO₄/Cu 两烧杯，盐桥连接，灵敏电流计偏转"
          },
          {
            "type": "image",
            "asset": "assets/electro-bridge.jpg",
            "caption": "演示实验：手扶盐桥跨接两烧杯，右侧电流计"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7330287490428914971",
            "caption": "锌铜原电池实验：先断开指针指零，插入盐桥指针偏转并保持",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7290791184530754850",
            "caption": "有盐桥的双液原电池：取出盐桥指针归零，插入盐桥偏转",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7714503185854958888",
            "caption": "电子为什么不走溶液：盐桥离子迁移与闭合回路",
            "source": "douyin"
          }
        ]
      },
      {
        "id": "chem-volflask",
        "subject": "chem",
        "station": "instrument",
        "title": "配制一定物质的量浓度的 NaCl 溶液（100 mL 1.00 mol/L）",
        "keywords": [
          "容量瓶",
          "物质的量浓度",
          "溶液配制",
          "定容",
          "凹液面",
          "玻璃棒引流",
          "误差分析"
        ],
        "summary": "用 NaCl 固体配制 100 mL 1.00 mol/L 溶液：计算 5.85 g → 称量 → 烧杯中溶解 → 玻璃棒引流转移 → 洗涤 2–3 次 → 定容至凹液面与刻度线相切 → 摇匀 → 装瓶贴签。",
        "equation": "c = n/V；n(NaCl) = 1.00 mol/L × 0.100 L = 0.100 mol；m = nM = 0.100 × 58.5 = 5.85 g",
        "phenomena": [
          "NaCl 白色晶体在烧杯中搅拌后完全溶解，得到无色透明溶液",
          "转移时玻璃棒引流，玻璃棒下端靠在刻度线以下的瓶颈内壁，不碰瓶口",
          "液面距刻度线 1–2 cm 时改用胶头滴管逐滴加水，凹液面最低处与刻度线相切即停",
          "盖塞颠倒摇匀后液面略低于刻度线属正常现象，不能再补水",
          "定容俯视刻度线液面偏低（V 偏小、c 偏高），仰视则液面偏高（V 偏大、c 偏低）"
        ],
        "procedure": [
          "计算：配制 100 mL 1.00 mol/L NaCl 溶液需 NaCl 5.85 g（用托盘天平称 5.9 g）",
          "检漏：容量瓶加水、塞塞、倒立观察，正立后瓶塞旋转 180° 再倒立观察，不漏水才使用",
          "称量与溶解：称取 NaCl 放入烧杯，加约 40 mL 蒸馏水，用玻璃棒搅拌至完全溶解，冷却至室温",
          "转移与洗涤：沿玻璃棒把溶液注入 100 mL 容量瓶，用少量蒸馏水洗涤烧杯内壁和玻璃棒 2–3 次，洗涤液全部转入容量瓶",
          "定容：加水至距刻度线 1–2 cm 时改用胶头滴管逐滴滴加，平视至凹液面最低处与刻度线相切",
          "摇匀与装瓶：盖好瓶塞，食指按住瓶塞、另一手托住瓶底，反复上下颠倒摇匀；倒入试剂瓶贴签",
          "误差分析：按 c=n/V 判断每步操作使 n 还是 V 变化，再判断浓度偏高或偏低"
        ],
        "precautions": [
          "容量瓶使用前必须检漏；固体不能在容量瓶中直接溶解，不能加热，不能长期贮存溶液",
          "洗涤烧杯和玻璃棒 2–3 次并把洗涤液全部转入，否则溶质损失、浓度偏低",
          "定容时俯视 V 偏小、c 偏高；仰视 V 偏大、c 偏低；视线要与凹液面最低处相平",
          "加水超过刻度线不能吸出多余液体，只能倒掉重新配制",
          "摇匀后液面下降是溶液残留在瓶塞和刻度线以上内壁，再补水会使 c 偏低",
          "容量瓶内壁原本有少量蒸馏水不影响结果；配 100 mL 溶液只能选 100 mL 容量瓶"
        ],
        "realData": [
          {
            "label": "100 mL 1.00 mol/L NaCl",
            "value": "n = 0.100 mol，m = 5.85 g；托盘天平精度 0.1 g 时称 5.9 g",
            "source": "zxxk-volflask"
          },
          {
            "label": "溶解与洗涤",
            "value": "加约 40 mL 蒸馏水溶解；洗涤烧杯内壁和玻璃棒 2–3 次，洗涤液全部转入容量瓶",
            "source": "zxxk-volflask2"
          },
          {
            "label": "定容操作",
            "value": "液面距刻度线 1–2 cm 时改用胶头滴管，至凹液面最低处与刻度线相切",
            "source": "zxxk-volflask2"
          },
          {
            "label": "误差方向",
            "value": "未洗涤 c 偏低；仰视定容 c 偏低；俯视定容 c 偏高；超刻度吸出 c 偏低；摇匀后补水 c 偏低；容量瓶原有少量水无影响",
            "source": "zxxk-volflask3"
          },
          {
            "label": "定容近景要点",
            "value": "最后几毫米必须换胶头滴管逐滴加入；背衬白纸便于观察凹液面最低处，初读终读用同一标准",
            "source": "10100-meniscus"
          },
          {
            "label": "摇匀后液面",
            "value": "摇匀后液面略低于刻度线是正常现象，不得再加水",
            "source": "zxxk-volflask"
          }
        ],
        "phenomenonRules": [
          "c = n/V：n 偏小或 V 偏大 → 浓度偏低；n 偏大或 V 偏小 → 浓度偏高",
          "容量瓶是量器不是容器：不能溶解、不能加热、不能长期存放、不能配任意体积",
          "俯视定容 → V 偏小 → c 偏高；仰视定容 → V 偏大 → c 偏低",
          "摇匀后液面下降属于正常残留，不属于体积变小，不能补水",
          "洗涤液必须转入容量瓶，否则溶质 n 减少、浓度偏低"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/volflask-meniscus.jpg",
            "caption": "20 mL 与 100 mL 容量瓶定容近景：滴管悬空，凹液面最低处与刻度线相切"
          },
          {
            "type": "image",
            "asset": "assets/volflask-read.jpg",
            "caption": "实验员平视容量瓶颈部刻度线读数"
          },
          {
            "type": "image",
            "asset": "assets/volflask-steps.jpg",
            "caption": "溶解、转移、洗涤、定容四步与平视凹液面示意"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7215130425935547685",
            "caption": "高中化学实验126：配制 100 mL 1.00 mol/L NaCl 溶液全过程",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7710572971399646479",
            "caption": "容量瓶怎么用、八个步骤与俯视仰视误差",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7623704182456913178",
            "caption": "容量瓶的使用指南：定容平视与颠倒摇匀",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7609251830476942842",
            "caption": "容量瓶标准使用：反复倒转摇匀与瓶塞转动",
            "source": "douyin"
          }
        ]
      },
      {
        "id": "phy-spring",
        "subject": "phy",
        "station": "mech",
        "title": "探究弹簧弹力与形变量的关系（胡克定律）",
        "keywords": [
          "胡克定律",
          "弹簧",
          "劲度系数",
          "形变量",
          "钩码",
          "F-x 图像",
          "铁架台",
          "刻度尺"
        ],
        "summary": "弹簧竖直悬挂，先记原长 L0；逐个挂 50 g 钩码，静止时读指针位置 L，算伸长量 x=L−L0 和弹力 F=mg；以 F 为纵轴、x 为横轴作图像，得到一条过原点直线，斜率即劲度系数 k。",
        "equation": "F = kx = k(L − L0)；每个 50 g 钩码重力约 0.49 N（g 取 9.8 N/kg）或 0.5 N（g 取 10 N/kg）；k = ΔF/Δx",
        "phenomena": [
          "挂上钩码后弹簧均匀伸长、指针下移；逐个增加钩码，伸长量近似按相同比例增加",
          "钩码静止时二力平衡：弹簧弹力大小等于所挂钩码总重力 F=nmg",
          "F–x 图线是一条过原点的倾斜直线，直线斜率等于弹簧的劲度系数 k",
          "挂钩码过多超过弹性限度后，图线末端向上弯曲，不再满足 F=kx"
        ],
        "procedure": [
          "铁架台放稳，弹簧上端挂在横杆上自然下垂，刻度尺竖直固定在弹簧旁并尽量靠近",
          "不挂钩码时读弹簧下端指针所对刻度 L0（毫米刻度尺估读到 0.01 cm）",
          "挂 1 个 50 g 钩码，待静止后读指针位置 L1；逐个增加到 5 个，记录 L2–L5",
          "计算每次伸长量 x=L−L0 和弹力 F=mg，把钩码个数、L、x、F 填入表格",
          "以 F 为纵轴、x 为横轴描点，用平滑直线连接，求斜率 k=ΔF/Δx 并说明其物理意义",
          "整理器材，钩码逐个取下，避免弹簧长期拉伸"
        ],
        "precautions": [
          "刻度尺必须竖直并靠近弹簧，读数时视线与指针齐平，注意估读一位",
          "钩码不能过多，必须在弹性限度内；挂上后等弹簧静止再读数",
          "弹簧自重使竖直悬挂原长大于水平自然长度，伸长量应以竖直悬挂原长 L0 为基准",
          "区分弹簧长度 L 与伸长量 x：x=L−L0；若以 L 为横轴，图线横截距为 L0"
        ],
        "realData": [
          {
            "label": "典型数据（g=10 N/kg）",
            "value": "50/100/150/200/250/300 g 对应弹簧长度 6.99/8.01/9.02/10.01/11.00/11.99 cm，每增 50 g 伸长 1.00 cm，k≈0.50 N/cm=50 N/m",
            "source": "21cnjy-spring-2"
          },
          {
            "label": "弹簧长度-拉力图",
            "value": "图线过点 (0, 4 cm) 和 (8 N, 12 cm)，F=0 时弹簧原长 4.0 cm，k=ΔF/Δx=8 N/8 cm=100 N/m",
            "source": "21cnjy-spring-graph"
          },
          {
            "label": "50 g 钩码重力",
            "value": "g 取 10 N/kg 时 0.5 N；g 取 9.8 N/kg 时 0.49 N；毫米刻度尺分度值 1 mm 时读数估读到 0.01 cm",
            "source": "zxxk-spring"
          },
          {
            "label": "弹簧自重影响",
            "value": "水平测量原长后再竖直悬挂，因自重已有伸长，F–l 图线不经过坐标原点，但 F–x 图线仍过原点、斜率不变",
            "source": "zxxk-spring"
          },
          {
            "label": "超出弹性限度",
            "value": "悬挂钩码过多时 F–x 图像末端弯曲，不再符合胡克定律",
            "source": "21cnjy-spring"
          }
        ],
        "phenomenonRules": [
          "在弹性限度内，弹簧的弹力与伸长量成正比：F=kx",
          "劲度系数 k 由弹簧本身（材料、匝数、粗细、直径）决定，单位 N/m，F–x 图线斜率越大弹簧越硬",
          "弹簧自重会改变竖直悬挂时的原长，但不影响 F–x 图线的斜率",
          "超出弹性限度后撤去外力弹簧不能恢复原状，F–x 图线弯曲"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/spring-setup.jpg",
            "caption": "真实实验近景：弹簧、木质米尺、串挂的钩码"
          },
          {
            "type": "image",
            "asset": "assets/spring-read.jpg",
            "caption": "学生平视读取指针在刻度尺上的位置"
          },
          {
            "type": "image",
            "asset": "assets/spring-graph.jpg",
            "caption": "弹簧长度 l 与拉力 F 的关系图（F=0 时原长 4 cm）"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7487410738621844775",
            "caption": "2025高考实验1：探究弹簧弹力与形变量的关系（毫米刻度尺、5 只钩码）",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/6968364437816315136",
            "caption": "普通高中理科实验考核：50 g 钩码、原长 3.00 cm 读数",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7115253394901650696",
            "caption": "探究弹力与弹簧伸长量的关系：原理、步骤与 F=kx 图像",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7360677614798818587",
            "caption": "50 g 钩码重力 0.5 N；cm 刻度尺估读到 0.01 cm",
            "source": "douyin"
          }
        ]
      },
      {
        "id": "phy-double",
        "subject": "phy",
        "station": "optics",
        "title": "用双缝干涉测量光的波长",
        "keywords": [
          "双缝干涉",
          "光的波长",
          "干涉条纹",
          "条纹间距",
          "测量头",
          "滤光片",
          "Δx=Lλ/d"
        ],
        "summary": "单色光经滤光片、单缝、双缝后在屏上形成等间距的明暗干涉条纹；用测量头测出 n 条亮纹间的距离求平均条纹间距 Δx，再由 Δx=Lλ/d 得 λ=dΔx/L。",
        "equation": "Δx = Lλ/d；λ = dΔx/L；Δx = (a₂ − a₁)/(n − 1)",
        "phenomena": [
          "单缝与双缝平行且共轴后，光屏上出现明暗相间、等间距的红色干涉条纹",
          "中央亮纹最亮最宽，向两侧亮度逐渐减弱",
          "增大双缝到屏距离 L 或换用波长更长的红光，条纹间距变大；增大双缝间距 d，条纹变密",
          "换白光：中央为白色亮纹，两侧为彩色条纹（内紫外红）",
          "遮住一条缝后干涉条纹消失，变为单缝衍射图样"
        ],
        "procedure": [
          "光具座上依次放置光源、滤光片、单缝、双缝、遮光筒、光屏，调节共轴等高",
          "使单缝与双缝平行、间距约 5–10 cm，在单缝前放红色滤光片，观察到清晰的红色干涉条纹",
          "用刻度尺测出双缝到屏的距离 L，记录双缝片上标注的双缝间距 d（如 0.20 mm）",
          "转动手轮使分划板中心刻线对齐第 1 条亮纹中心，读出手轮读数 a1，并记为第 1 条亮纹",
          "同方向转动手轮对齐第 n 条亮纹中心，读 a2；由 Δx=(a2−a1)/(n−1) 求平均条纹间距",
          "代入 λ=dΔx/L 计算波长；换绿色滤光片或改变 d、L 重复实验并比较"
        ],
        "precautions": [
          "第 1 条到第 n 条亮纹之间只有 n−1 个间距，计算 Δx 不能除以 n",
          "分划板中心刻线要与亮纹中心对齐；测多条条纹求平均以减小读数误差",
          "光源、滤光片、单缝、双缝、遮光筒必须共轴，单缝与双缝要平行，否则条纹模糊或不出现",
          "测量头手轮读数方法与螺旋测微器相同：固定刻度注意半毫米刻线，可动刻度估读一位",
          "单缝到双缝的距离改变不影响条纹间距；不要直接测一条亮纹宽度当作 Δx"
        ],
        "realData": [
          {
            "label": "典型参数（红光）",
            "value": "d=0.20 mm，L=1.0 m，λ=650 nm → Δx=Lλ/d=1.0×650×10⁻⁹/0.20×10⁻³=3.25 mm",
            "source": "seesciencelab"
          },
          {
            "label": "2024 广东高考实验",
            "value": "d=2.0×10⁻⁴ m，L=0.700 m；a1=2.320 mm，a2=13.870 mm（第 1 到第 6 条，5 个间隔）→ Δx=2.310 mm，λ=660 nm",
            "source": "zxxk-double"
          },
          {
            "label": "2024 河北高考数据",
            "value": "第 1 与第 6 条亮纹：单色光1 10.60→18.64 mm，Δx=1.608 mm；单色光2 8.44→18.08 mm，Δx=1.928 mm；Δx 小的是绿光",
            "source": "zxxk-double2"
          },
          {
            "label": "绿光对照",
            "value": "d=0.20 mm，L=1.0 m，λ=530 nm → Δx=2.65 mm；双缝间距 d 加倍条纹间距减半",
            "source": "seesciencelab"
          },
          {
            "label": "测波长步骤",
            "value": "测双缝到屏距离 L，测第 1 到第 n 条亮纹距离 a，Δx=a/(n−1)，λ=dΔx/L；换滤光片重复求平均",
            "source": "zxxk-double2"
          }
        ],
        "phenomenonRules": [
          "相邻亮（暗）条纹间距相等，Δx 与波长 λ、双缝到屏距离 L 成正比，与双缝间距 d 成反比",
          "光程差为波长整数倍处出现亮纹，为半波长奇数倍处出现暗纹",
          "单色光干涉条纹单色、等间距；白光中央白色，两侧彩色且内紫外红",
          "双缝间距 d 已知；单缝只起获得线光源作用，单缝到双缝距离不影响条纹间距",
          "遮住一条缝，双缝干涉消失，屏上只剩单缝衍射图样"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/doubleslit-pattern.jpg",
            "caption": "红色激光双缝干涉实拍：中央最亮，两侧等间距明暗条纹"
          },
          {
            "type": "image",
            "asset": "assets/doubleslit-setup.jpg",
            "caption": "红激光、双缝片与光屏的干涉装置实拍"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7084966645478821155",
            "caption": "双缝干涉测光的波长：调单双缝平行、加红色滤光片观察",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7351011824923315492",
            "caption": "测量光波波长的数据处理：双缝间距 0.20/0.25 mm 与测量头读数",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7719895554263698751",
            "caption": "双缝干涉 3D 交互演示：第 1 到第 6 条跨 5 个间隔，λ≈650 nm",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7719687891714137444",
            "caption": "零基础吃透双缝干涉实验：明暗条纹成因与公式",
            "source": "douyin"
          }
        ]
      },
      {
        "id": "bio-plasmolysis",
        "subject": "bio",
        "station": "micro",
        "title": "观察植物细胞的质壁分离与复原",
        "keywords": [
          "质壁分离",
          "质壁分离复原",
          "洋葱外表皮",
          "蔗糖溶液",
          "引流法",
          "原生质层",
          "中央液泡",
          "渗透作用"
        ],
        "summary": "紫色洋葱鳞片叶外表皮临时装片先在清水中低倍镜观察；盖玻片一侧滴 0.3 g/mL 蔗糖溶液、另一侧吸水纸引流，中央液泡变小变深、原生质层与细胞壁分离；再换清水引流，液泡变大变浅、原生质层贴回细胞壁，发生质壁分离复原。",
        "equation": "渗透作用：外界溶液浓度 > 细胞液浓度 → 细胞失水 → 质壁分离；外界溶液浓度 < 细胞液浓度 → 细胞吸水 → 质壁分离复原",
        "phenomena": [
          "清水装片（对照）：紫色中央液泡充满细胞，原生质层紧贴细胞壁",
          "0.3 g/mL 蔗糖溶液引流后：中央液泡逐渐变小、紫色变深；原生质层与细胞壁逐渐分离",
          "原生质层与细胞壁之间充满蔗糖溶液（外界溶液）；细胞大小基本不变",
          "换清水引流后：液泡变大、颜色变浅，原生质层逐渐贴近细胞壁，质壁分离复原",
          "0.5 g/mL 蔗糖溶液浓度过高：细胞失水过快死亡，再换清水也不能复原"
        ],
        "procedure": [
          "载玻片中央滴一滴清水；用刀片在紫色洋葱鳞片叶外表皮划一方框，镊子撕取小块外表皮",
          "把外表皮浸入水滴中展平，镊子夹盖玻片使一侧先接触水滴再缓缓放下，制成临时装片",
          "低倍镜观察：记录中央液泡大小、颜色及原生质层位置（第一次观察）",
          "在盖玻片一侧滴加 0.3 g/mL 蔗糖溶液，另一侧用吸水纸吸引（引流法），重复几次",
          "低倍镜观察并记录质壁分离现象（第二次观察）",
          "在盖玻片一侧滴加清水，另一侧用吸水纸吸引，重复几次，使蔗糖溶液被置换",
          "低倍镜观察并记录质壁分离复原现象（第三次观察），比较三次观察结果"
        ],
        "precautions": [
          "选紫色洋葱鳞片叶外表皮：液泡有紫色便于观察，且是含大液泡的成熟活细胞",
          "0.3 g/mL 蔗糖溶液浓度合适：既能明显质壁分离，又不会使细胞失水过多死亡",
          "蔗糖溶液浓度过高（如 0.5 g/mL）细胞会失水过多死亡，不能复原；浓度过低则现象不明显",
          "引流法：盖玻片一侧滴加、另一侧吸水纸吸引，重复几次使溶液充分置换",
          "质壁分离时细胞壁与原生质层之间充满的是外界蔗糖溶液；本实验全程可在低倍镜下观察"
        ],
        "realData": [
          {
            "label": "实验材料与试剂",
            "value": "紫色洋葱鳞片叶外表皮；质量浓度 0.3 g/mL 蔗糖溶液、清水；显微观察至少 3 次",
            "source": "zxxk-plasmolysis"
          },
          {
            "label": "现象对照表",
            "value": "蔗糖溶液：中央液泡变小、颜色变深、原生质层与细胞壁分离、细胞大小基本不变；清水：液泡变大、颜色变浅、原生质层逐渐恢复贴壁",
            "source": "zxxk-plasmolysis"
          },
          {
            "label": "高浓度对照",
            "value": "0.5 g/mL 蔗糖溶液可使质壁分离更快，但细胞失水过多死亡，滴加清水后不能复原",
            "source": "zxxk-plasmolysis2"
          },
          {
            "label": "引流操作",
            "value": "盖玻片一侧滴加 0.3 g/mL 蔗糖溶液，另一侧用吸水纸引流，重复几次；换清水同样操作",
            "source": "zxxk-plasmolysis2"
          },
          {
            "label": "观察倍数",
            "value": "本实验全程低倍镜下观察；细胞壁伸缩性小、原生质层伸缩性大",
            "source": "zxxk-plasmolysis3"
          },
          {
            "label": "选材限制",
            "value": "死细胞、动物细胞、未成熟植物细胞（根尖分生区）不能发生质壁分离；KNO₃、尿素、甘油可自动复原",
            "source": "zxxk-plasmolysis4"
          }
        ],
        "phenomenonRules": [
          "原生质层由细胞膜、液泡膜和两层膜之间的细胞质组成，相当于一层半透膜",
          "质壁分离内因：原生质层伸缩性大于细胞壁伸缩性；外因：外界溶液浓度大于细胞液浓度",
          "质壁分离时液泡变小、颜色变深、细胞吸水能力增强；复原时液泡变大、颜色变浅、吸水能力减弱",
          "细胞壁为全透性，质壁分离间隙中是外界溶液，不是清水",
          "只有活的成熟植物细胞才能发生质壁分离与复原；蔗糖溶液中只能质壁分离，不能自动复原"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/plasmolysis-micro.jpg",
            "caption": "洋葱鳞片叶外表皮细胞质壁分离光学显微照片：原生质层与细胞壁分离"
          },
          {
            "type": "image",
            "asset": "assets/plasmolysis-turgid.jpg",
            "caption": "低倍镜下清水中的洋葱外表皮细胞，紫色液泡贴近细胞壁"
          },
          {
            "type": "image",
            "asset": "assets/plasmolysis-field.jpg",
            "caption": "0.3 g/mL 蔗糖溶液中洋葱细胞质壁分离视野"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7303746308802645258",
            "caption": "高一生物实验：探究植物细胞的吸水和失水实验全过程",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7667975861571702054",
            "caption": "蔗糖换清水，一次看清质壁分离与复原（含引流与显微镜视野）",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/6969127196124335394",
            "caption": "普通高中理科实验考核：观察植物细胞的质壁分离和复原",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7701586202574556426",
            "caption": "质壁分离与复原：液泡缩小、颜色加深与清水复原",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://m.bilibili.com/video/BV1q44y1f7Wn",
            "caption": "洋葱紫色侧表皮细胞 120X 质壁分离和复原光学放大",
            "source": "bilibili-plasmolysis"
          }
        ]
      },
      {
        "id": "bio-slide",
        "subject": "bio",
        "station": "prep",
        "title": "制作洋葱鳞片叶表皮细胞临时装片",
        "keywords": [
          "临时装片",
          "洋葱表皮",
          "擦滴撕展盖染吸",
          "碘液",
          "盖玻片",
          "气泡",
          "细胞核",
          "显微镜"
        ],
        "summary": "洋葱鳞片叶内表皮临时装片七步：擦→滴→撕→展→盖→染→吸；低倍镜下可见排列整齐的长方形细胞，碘液使细胞核染成深色，可辨认细胞壁、细胞质、细胞核和液泡。",
        "equation": "步骤口诀：擦 → 滴 → 撕 → 展 → 盖 → 染 → 吸；放大倍数 = 目镜倍数 × 物镜倍数",
        "phenomena": [
          "载玻片中央滴一滴清水；撕取的洋葱内表皮薄而透明，在水滴中展平",
          "盖玻片一侧先接触水滴再缓缓放下，装片内无气泡，多余液体被吸水纸吸去",
          "盖玻片一侧滴加碘液、另一侧用吸水纸吸引，碘液浸润标本，细胞核被染成深色",
          "低倍镜下细胞呈长方形、排列整齐紧密，可见细胞壁、细胞质、细胞核和液泡",
          "失败现象：气泡呈带粗黑边的圆形亮泡、内部空白、可变形移动；取材过厚则视野暗、细胞重叠"
        ],
        "procedure": [
          "擦：用洁净纱布把载玻片和盖玻片擦拭干净",
          "滴：载玻片放在实验台上，用滴管在中央滴一滴清水（维持植物细胞正常形态）",
          "撕：用镊子从洋葱鳞片叶内侧撕取一小块薄而透明的内表皮（约 0.5 cm×0.5 cm）",
          "展：把内表皮浸入水滴中，用镊子或解剖针展平，避免细胞重叠",
          "盖：镊子夹起盖玻片，使它一侧先接触水滴，然后缓缓放下，避免产生气泡",
          "染：在盖玻片一侧滴 1–2 滴稀碘液",
          "吸：用吸水纸从盖玻片另一侧吸引，使碘液浸润标本全部",
          "观察：装片放载物台，低倍镜观察细胞形态并辨认细胞壁、细胞质、细胞核、液泡"
        ],
        "precautions": [
          "植物细胞滴清水，动物细胞滴生理盐水；滴液的作用是维持细胞正常形态",
          "盖玻片必须一侧先接触水滴再缓缓放下，避免气泡；气泡边缘粗黑、中间空白、会变形移动",
          "染色用稀碘液，滴在盖玻片一侧，用吸水纸从另一侧吸引，不能直接滴在材料上",
          "取材要薄而透明，光线才能透过；洋葱鳞片叶内表皮无叶绿体",
          "染色最深的是细胞核；植物细胞在清水中不会涨破，因为细胞壁支持保护"
        ],
        "realData": [
          {
            "label": "七步流程",
            "value": "擦 → 滴 → 撕 → 展 → 盖 → 染 → 吸；低倍镜下观察植物细胞临时装片",
            "source": "zxxk-slide"
          },
          {
            "label": "气泡特征",
            "value": "气泡边缘粗黑、内部空白透亮，用镊子轻压会变形移动；细胞核染色最深",
            "source": "zxxk-slide2"
          },
          {
            "label": "取材与滴液",
            "value": "洋葱鳞片叶内表皮约 0.5 cm×0.5 cm；清水 1 滴；碘液 1–2 滴",
            "source": "zxxk-slide3"
          },
          {
            "label": "盖片操作",
            "value": "镊子夹起盖玻片，使一边先接触载玻片上的水滴，再缓缓放下，避免出现气泡",
            "source": "weixin-slide"
          },
          {
            "label": "观察设备",
            "value": "低倍镜 = 目镜与低倍物镜组合；放大倍数等于目镜倍数与物镜倍数乘积",
            "source": "zxxk-slide"
          },
          {
            "label": "染色目的",
            "value": "内表皮无色透明，碘液使细胞核着色便于辨认；细胞壁、细胞膜、细胞质、液泡仍可辨认",
            "source": "zxxk-slide2"
          }
        ],
        "phenomenonRules": [
          "植物细胞基本结构：细胞壁、细胞膜、细胞质、细胞核、液泡，绿色部分还有叶绿体",
          "临时装片制作要薄而透明；材料过厚会细胞重叠、视野变暗",
          "盖玻片操作不当产生气泡；气泡有粗黑边、会变形移动，不同于细胞",
          "碘液使细胞核染成深色，染色最深的是细胞核",
          "细胞是植物体结构和功能的基本单位"
        ],
        "media": [
          {
            "type": "image",
            "asset": "assets/slide-steps.jpg",
            "caption": "制作并观察植物细胞临时装片七步：擦、滴、撕、展、盖、染、吸"
          },
          {
            "type": "image",
            "asset": "assets/slide-cover.jpg",
            "caption": "镊子夹盖玻片，一侧先接触水滴后缓缓放下"
          },
          {
            "type": "image",
            "asset": "assets/slide-stain.jpg",
            "caption": "盖玻片一侧滴稀碘液，另一侧吸水纸引流"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7349781366285946149",
            "caption": "中考生物满分实验：用显微镜观察洋葱鳞片叶表皮细胞",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7562846110964993319",
            "caption": "洋葱鳞片叶内表皮观察实验操作步骤：滴水、取材、盖片、染色",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7622860092043480355",
            "caption": "生物实验操作（二）：制作并观察洋葱鳞片叶内表皮细胞临时装片",
            "source": "douyin"
          },
          {
            "type": "video",
            "url": "https://www.iesdouyin.com/share/video/7629155064527031593",
            "caption": "植物临时装片制作与显微镜观察：取材、展平、45°盖片技巧",
            "source": "douyin"
          }
        ]
      }
    ],
    "vessels": [
      {
        "id": "reagent-bottle",
        "name": "细口试剂瓶",
        "model": "reagentBottle",
        "sizesMl": [
          30,
          60,
          125,
          250,
          500,
          1000
        ],
        "material": "钠钙玻璃或高硼硅玻璃；透明或棕色（茶色）避光",
        "features": [
          "细口、瓶肩圆弧过渡、厚底，磨口玻璃塞或塑料螺旋盖",
          "棕色瓶用于见光易分解的试剂（AgNO₃、氯水、溴水、HNO₃ 等）",
          "瓶身标签写试剂名称、浓度、配制日期；配液用标签纸，不作他用",
          "瓶盖颜色可区分酸/碱/盐/指示剂；瓶口有防滑纹或磨砂口"
        ],
        "specNotes": [
          "透明/棕色细口瓶 30/60/125/250/500/1000 mL，配橡胶塞或磨口塞（1688）",
          "华鸥磨口细口瓶 30—2500 mL 系列",
          "政府采购规格：细口瓶 125/250/500 mL 透明；茶色广口瓶 60 mL 透明、250 mL 黄棕色，瓶口圆整平整"
        ],
        "dataHints": {
          "glass": "amber|clear",
          "capColor": "蓝/绿/红/灰/黑",
          "liquidColor": [
            180,
            200,
            220
          ],
          "level": 0.75,
          "tagColor": [
            70,
            110,
            160
          ],
          "formula": "AgNO₃"
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/bottle-green-cap.jpg",
            "caption": "实验室棕色试剂瓶：绿色/白色/红色瓶盖"
          },
          {
            "type": "image",
            "asset": "assets/dropper-brown.jpg",
            "caption": "棕色滴瓶 30/60/125 mL：瓶身刻度、红胶头、磨口滴管"
          }
        ]
      },
      {
        "id": "dropper-bottle",
        "name": "滴瓶（英式滴瓶）",
        "model": "dropperBottle",
        "sizesMl": [
          30,
          60,
          125
        ],
        "material": "高硼硅 3.3 玻璃；透明或棕色；红胶头/PVC 吸头；聚乙烯防尘瓶塞",
        "features": [
          "滴管与滴瓶磨口配套，不可互换；滴管尖端伸至瓶底上方",
          "胶头在上、玻璃管穿过磨口塞，瓶内玻璃管细长",
          "瓶身有 10/20/30/40/50 刻度线（棕色瓶白字刻度）",
          "红胶头有防滑棱，用于指示剂、显色剂、少量试液"
        ],
        "specNotes": [
          "蜀牛 30/60/125 mL 滴瓶：白色总高约 93.5/110/127.8 mm，棕色约 95.6/110/128.3 mm",
          "阿拉丁 D5205 高硼硅 3.3 棕色滴瓶 30/60/125 mL，配套滴管、防尘 PE 塞、PVC 吸头"
        ],
        "dataHints": {
          "glass": "amber|clear",
          "bulbColor": [
            206,
            48,
            42
          ],
          "liquidColor": [
            226,
            234,
            238
          ],
          "level": 0.65,
          "tagColor": [
            200,
            150,
            40
          ]
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/dropper-brown.jpg",
            "caption": "棕色滴瓶组：30/60/125 mL，红胶头与白刻度"
          },
          {
            "type": "image",
            "asset": "assets/dropper-clear-brown.jpg",
            "caption": "透明与棕色滴瓶成组实拍：磨口、红胶头、长玻璃管"
          },
          {
            "type": "image",
            "asset": "assets/dropper-liquid.jpg",
            "caption": "装蓝色液体的透明滴瓶，可见液面与长滴管"
          }
        ]
      },
      {
        "id": "wash-bottle",
        "name": "洗瓶（蒸馏水洗瓶）",
        "model": "washBottle",
        "sizesMl": [
          250,
          500,
          1000
        ],
        "material": "聚乙烯（PE）或玻璃瓶身 + 螺旋盖 + 弯曲出水管 + 内置吸管",
        "features": [
          "瓶身柔软可挤压，内装蒸馏水；盖上有弯管和一根伸至瓶底的直管",
          "使用时轻挤瓶身，水从弯管尖端成细流喷出",
          "不用于盛放有机溶剂；酒精喷瓶需标“易燃”"
        ],
        "specNotes": [
          "实验室常用 500 mL 塑料洗瓶，瓶身有刻度与“蒸馏水”标签",
          "本库收录的试剂瓶规格与滴瓶高度可作为瓶体比例建模基准"
        ],
        "dataHints": {
          "alcohol": false,
          "level": 0.7,
          "labelColor": [
            70,
            130,
            190
          ]
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/rate-tube.jpg",
            "caption": "实验室实拍：烧杯、试管与白色洗瓶/试剂瓶的外观参照"
          }
        ]
      },
      {
        "id": "volumetric-flask",
        "name": "容量瓶",
        "model": "volumetricFlask",
        "sizesMl": [
          50,
          100,
          250,
          500,
          1000
        ],
        "material": "硼硅玻璃，带磨口玻璃塞；细长颈与环形刻度线",
        "features": [
          "平底梨形瓶身 + 细长颈，刻度线在瓶颈；只有一个刻度",
          "用于配制准确浓度溶液：溶解→转移→洗涤→定容→摇匀",
          "不能加热，不能长期存放溶液"
        ],
        "specNotes": [
          "常见 100/250/500/1000 mL；瓶塞用细绳系在瓶颈"
        ],
        "dataHints": {
          "level": 0.42,
          "stopper": true,
          "mixed": false
        },
        "media": []
      },
      {
        "id": "test-tube-beaker",
        "name": "试管与烧杯（配套反应容器）",
        "model": "testTube|beaker",
        "sizesMl": [
          "试管 15×150 mm",
          "试管 20×200 mm",
          "烧杯 100/250/500 mL"
        ],
        "material": "高硼硅玻璃；烧杯带刻度与倾倒嘴",
        "features": [
          "试管：圆底、卷口、可放试管架或水浴",
          "烧杯：平底、带嘴、带刻度，可接收倾倒与搅拌",
          "规格来自政府采购：试管 15×150 mm、20×200 mm；烧杯 250 mL"
        ],
        "specNotes": [
          "本库已下载 200 mL BOMEX 烧杯水浴实拍作造型参照"
        ],
        "dataHints": {
          "level": 0.4,
          "liquidColor": [
            208,
            231,
            236
          ],
          "turbid": false
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/rate-tube.jpg",
            "caption": "200 mL 烧杯内放两支试管的实拍：瓶壁刻度、圆口、厚底"
          },
          {
            "type": "image",
            "asset": "assets/catalase-tubes.jpg",
            "caption": "木制试管架与四支试管的真实摆放"
          }
        ]
      },
      {
        "id": "beaker",
        "name": "烧杯",
        "model": "beaker",
        "sizesMl": [
          100,
          250,
          500,
          1000
        ],
        "material": "高硼硅玻璃；透明；带刻度与倾倒嘴",
        "features": [
          "平底、圆口、杯口一侧有倾倒嘴，杯壁带粗略刻度线",
          "厚底耐磨，可垫石棉网加热，不能直接明火加热；不能作精密量器",
          "溶解、稀释、水浴、接收倾倒液体常用容器"
        ],
        "specNotes": [
          "教材溶液配制用 100 mL 烧杯溶解 NaCl；水浴实验常用 200/250 mL 烧杯",
          "实拍 BOMEX 200 mL 烧杯可放两支试管作水浴"
        ],
        "dataHints": {
          "capacityMl": 250,
          "level": 0.4,
          "liquidColor": [
            208,
            231,
            236
          ]
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/rate-tube.jpg",
            "caption": "200 mL BOMEX 烧杯内放两支试管的真实水浴实拍"
          },
          {
            "type": "image",
            "asset": "assets/electro-cell.jpg",
            "caption": "两只烧杯作半电池容器：ZnSO₄ 与 CuSO₄ 溶液"
          }
        ]
      },
      {
        "id": "alcohol-lamp",
        "name": "酒精灯",
        "model": "alcoholLamp",
        "sizesMl": [
          "150 mL",
          "250 mL"
        ],
        "material": "玻璃灯壶 + 陶瓷/玻璃灯芯管 + 灯帽",
        "features": [
          "灯壶盛酒精不超过容积 2/3、不少于 1/4；灯芯剪平、露出约 4–5 mm",
          "外焰温度最高，加热用外焰；用灯帽盖灭，不能用嘴吹",
          "禁止向燃着的酒精灯里添加酒精，禁止用一只酒精灯去点燃另一只"
        ],
        "specNotes": [
          "高中生物接种、消毒、加热常用 150/250 mL 酒精灯",
          "灯帽盖灭后稍拔起再盖一次，防止冷却后难以打开"
        ],
        "dataHints": {
          "lit": false,
          "capOn": true,
          "fuel": 0.6
        },
        "media": []
      },
      {
        "id": "test-tube-rack",
        "name": "试管架",
        "model": "testTubeRack",
        "sizesMl": [
          "4孔",
          "6孔"
        ],
        "material": "木质、塑料或金属框架",
        "features": [
          "顶板孔位放试管，底板托底，侧旁有横杆可倒置滴干试管",
          "四孔/六孔常用于对照实验，可配合编号标签区分 1–4 号试管",
          "放置试管要标号对应，避免混淆"
        ],
        "specNotes": [
          "过氧化氢对比实验用四孔试管架放 1–4 号试管",
          "木制试管架与四支试管实拍见 catalase-tubes.jpg"
        ],
        "dataHints": {
          "holes": 4
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/catalase-tubes.jpg",
            "caption": "木制试管架与四支过氧化氢对比实验试管实拍"
          }
        ]
      },
      {
        "id": "glass-rod",
        "name": "玻璃棒",
        "model": "glassRod",
        "sizesMl": [
          "15 cm",
          "20 cm",
          "30 cm"
        ],
        "material": "高硼硅玻璃；两端圆滑（必要时火焰圆口）",
        "features": [
          "溶解时搅拌加速溶解；转移时引流，玻璃棒下端靠在刻度线以下瓶颈内壁",
          "引流时玻璃棒不能碰容量瓶口、不能伸到刻度线以上；使用后要洗涤 2–3 次",
          "不可用玻璃棒搅拌坚硬固体或敲击器壁"
        ],
        "specNotes": [
          "溶液配制中玻璃棒用于溶解搅拌和引流；洗涤液要随烧杯一起转入容量瓶"
        ],
        "dataHints": {
          "lengthCm": 20
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/volflask-steps.jpg",
            "caption": "容量瓶配制步骤图：烧杯中用玻璃棒搅拌、玻璃棒引流转移"
          }
        ]
      },
      {
        "id": "microscope",
        "name": "光学显微镜",
        "model": "microscope",
        "sizesMl": [
          "目镜 10×",
          "物镜 10×",
          "物镜 40×"
        ],
        "material": "金属镜架 + 光学玻璃；单目/双目",
        "features": [
          "目镜、物镜、转换器、载物台、压片夹、粗准焦螺旋、细准焦螺旋、反光镜/光源",
          "放大倍数 = 目镜倍数 × 物镜倍数；先低倍镜后用高倍镜",
          "低倍镜下用粗准焦螺旋，高倍镜只能用细准焦螺旋调焦"
        ],
        "specNotes": [
          "质壁分离实验全程用低倍镜观察；临时装片观察先用低倍镜找到物像再用高倍镜"
        ],
        "dataHints": {
          "objective": 10,
          "light": 1,
          "focus": 52,
          "slide": false
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/plasmolysis-field.jpg",
            "caption": "低倍镜视野中的洋葱外表皮细胞（圆形视野、黑色边缘）"
          }
        ]
      },
      {
        "id": "galvanometer",
        "name": "灵敏电流计",
        "model": "galvanometer",
        "sizesMl": [
          "G 档",
          "±0.6 A",
          "±3 A"
        ],
        "material": "外壳 + 刻度盘 + 指针 + 红黑接线柱",
        "features": [
          "零刻度在刻度盘中央，指针可左右偏转；电流方向相反偏转方向相反",
          "串联接入电路，红接线柱接电流流入端；不能直接接电源两极",
          "偏转方向和角度分别反映电流方向与强弱"
        ],
        "specNotes": [
          "铜锌原电池演示中接灵敏电流计 G 或数字电压表，实际读数约 1.07–1.10 V"
        ],
        "dataHints": {
          "needle": 0,
          "range": "G"
        },
        "media": [
          {
            "type": "image",
            "asset": "assets/electro-cell.jpg",
            "caption": "铜锌原电池实拍中的灵敏电流计：指针偏转指示有电流"
          }
        ]
      }
    ],
    "sounds": [
      {
        "id": "snd-bubbles",
        "scene": "过氧化氢 + 肝脏研磨液 / 加热试管",
        "description": "持续细密的“咕噜”气泡声，4 号明显比 3 号密集；加热试管为较疏的大泡破裂声。",
        "cue": "气泡声密度对应产气速率",
        "file": "assets/sounds/bubbles.wav",
        "duration": 2.6,
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-glass-clink",
        "scene": "试管放入试管架 / 玻璃器皿轻碰",
        "description": "清脆短促的玻璃碰击声，落位后应有轻微回弹。",
        "cue": "拖放物件落位时触发",
        "file": "assets/sounds/glass-clink.wav",
        "duration": 0.36,
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-pour",
        "scene": "试剂瓶向烧杯/试管倾倒",
        "description": "连续细流声，液位越高音调略升；倒完以“滴答”收尾。",
        "cue": "倾倒动作开始与结束",
        "file": "assets/sounds/pour.wav",
        "duration": 2.4,
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-stopwatch",
        "scene": "秒表计时按下 start/stop",
        "description": "按下 start 的“咔嗒”声，停止时更短促；对应碘钟/黑十字实验计时起点。",
        "cue": "开始/停止计时",
        "file": "assets/sounds/stopwatch.wav",
        "duration": 0.22,
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-hood",
        "scene": "化学通风橱背景气流",
        "description": "低频均匀气流白噪声，约 45—55 dB；用于化学通风实验台环境音。",
        "cue": "进入化学实验台时低音量循环",
        "file": "assets/sounds/hood-hum.wav",
        "duration": 3,
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-flame",
        "file": "assets/sounds/flame-flicker.wav",
        "duration": 1.8,
        "scene": "酒精灯点燃与燃焰",
        "description": "点燃时短促的“噗”声，随后是细碎、轻微起伏的火焰抖动声；用于生物接种消毒、加热操作反馈。",
        "cue": "点燃/熄灭酒精灯、接种环灼烧灭菌",
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-swirl",
        "file": "assets/sounds/swirl-liquid.wav",
        "duration": 1.3,
        "scene": "振荡试管 / 摇动锥形瓶 / 颠倒容量瓶",
        "description": "液体在玻璃壁内往复拍打的湿润“哗啦”声，节奏约每秒 3 次；液面越高声音越闷。",
        "cue": "振荡试管使反应物混合、滴定摇瓶、容量瓶颠倒摇匀",
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      },
      {
        "id": "snd-drip",
        "file": "assets/sounds/drip.wav",
        "duration": 0.5,
        "scene": "胶头滴管滴液 / 定容最后半滴 / 终点半滴",
        "description": "单滴液体落下的“嗒”声，音调由高到低快速下滑；连续滴加时每次间隔均匀。",
        "cue": "滴加酚酞、滴加 KSCN、容量瓶定容接近刻度线",
        "credit": "本地程序合成示意音效（synth-sounds.cjs），非现场录音"
      }
    ],
    "images": [
      {
        "id": "img-dropper-brown",
        "file": "assets/dropper-brown.jpg",
        "title": "棕色滴瓶 30/60/125 mL",
        "source": "https://www.jskchem.com/products/38.html",
        "sourceId": "jskchem",
        "caption": "蜀牛普通棕色滴瓶，红胶头，瓶身 10—100 mL 刻度"
      },
      {
        "id": "img-dropper-clear-brown",
        "file": "assets/dropper-clear-brown.jpg",
        "title": "透明与棕色滴瓶组",
        "source": "https://mobile-phone.taobao.com/chanpin/d5fe50d5f21af414289d6f352cdb2d13beb68fd6cca56bf27f8c2ea433efd858.html",
        "sourceId": "taobao-dropper",
        "caption": "30/60/125 mL 透明与棕色滴瓶，磨口与长玻璃滴管清晰可见"
      },
      {
        "id": "img-dropper-liquid",
        "file": "assets/dropper-liquid.jpg",
        "title": "装液滴瓶组",
        "source": "https://www.findprice.com.tw/g/ziya%20%E6%97%8B%E8%BD%89%E9%A0%AD",
        "sourceId": "findprice",
        "caption": "装蓝色液体的透明滴瓶：液面、瓶肩与玻璃管反光"
      },
      {
        "id": "img-bottle-green-cap",
        "file": "assets/bottle-green-cap.jpg",
        "title": "棕色试剂瓶：绿/白/红盖",
        "source": "https://m.gaoding.com/materials/fg27467-page-18",
        "sourceId": "gaoding",
        "caption": "实验室棕色玻璃试剂瓶，绿色/白色/红色瓶盖与标签"
      },
      {
        "id": "img-rate-turbidity",
        "file": "assets/rate-turbidity.jpg",
        "title": "0.1 与 0.05 mol/L 浑浊对比",
        "source": "https://www.urkeji.com/2021/s_reference%E4%BB%80%E4%B9%88%E6%84%8F%E6%80%9D%E5%95%8A.html",
        "sourceId": "urkeji",
        "caption": "左 0.1 mol/L 乳白浑浊，右 0.05 mol/L 仍较澄清"
      },
      {
        "id": "img-rate-cross",
        "file": "assets/rate-cross.jpg",
        "title": "黑十字消失法示意图",
        "source": "https://www.savemyexams.com/dp/chemistry/ib/23/hl/revision-notes/how-much-how-fast-and-how-far/how-fast-the-rate-of-chemical-change/measuring-rates-of-reaction/",
        "sourceId": "savemyexams",
        "caption": "加入稀酸并开始计时，前清后浑浊，黑十字被遮"
      },
      {
        "id": "img-rate-tube",
        "file": "assets/rate-tube.jpg",
        "title": "烧杯水浴中的两支试管",
        "source": "https://m.bilibili.com/video/BV1Ey421Y7ya",
        "sourceId": "bilibili-1",
        "caption": "200 mL BOMEX 烧杯与两支试管的真实水浴造型"
      },
      {
        "id": "img-pigment-bands",
        "file": "assets/pigment-bands.jpg",
        "title": "纸层析四条色素带",
        "source": "https://mip.21cnjy.com/P/693920.html",
        "sourceId": "21cnjy",
        "caption": "自上而下：胡萝卜素、叶黄素、叶绿素a、叶绿素b"
      },
      {
        "id": "img-pigment-bands-real",
        "file": "assets/pigment-bands-real.jpg",
        "title": "学生操作滤纸条实拍",
        "source": "http://m.guangdong800.com/hairstyle/huluobosuzhicengxi-8883046.html",
        "sourceId": "guangdong800",
        "caption": "偏浅的四条色带：滤液细线未重复画够的典型结果"
      },
      {
        "id": "img-titration-end",
        "file": "assets/titration-end.jpg",
        "title": "酚酞滴定终点浅粉红",
        "source": "https://atomurus.com/explore/what-is-titration?lang=zh",
        "sourceId": "atomurus",
        "caption": "上层深粉未混匀，摇动后保持浅粉红"
      },
      {
        "id": "img-catalase-tubes",
        "file": "assets/catalase-tubes.jpg",
        "title": "过氧化氢对比实验试管架",
        "source": "https://www.meipian.cn/4yq245tp",
        "sourceId": "meipian",
        "caption": "加热、FeCl₃、肝脏研磨液三组气泡差异"
      },
      {
        "id": "img-equil-tubes",
        "file": "assets/equil-tubes.jpg",
        "title": "Fe³⁺–SCN⁻ 平衡三管实拍",
        "source": "https://openstax.org/books/chemistry/pages/13-3-shifting-equilibria-le-chateliers-principle",
        "sourceId": "openstax",
        "caption": "三支试管实拍：Fe³⁺ 橙黄色、加 SCN⁻ 后血红色、稀释后颜色变浅"
      },
      {
        "id": "img-equil-shift",
        "file": "assets/equil-shift.jpg",
        "title": "浓度对平衡影响实验表",
        "source": "https://www.toutiao.com/group/7040814806642786854/",
        "sourceId": "toutiao-equil",
        "caption": "教材实验对照表：a 对照红、b 加铁粉变浅、c 加 KSCN 加深"
      },
      {
        "id": "img-equil-complex",
        "file": "assets/equil-complex.jpg",
        "title": "FeCl₃ 滴入 KSCN 血红色络合",
        "source": "https://www.mauritius-images.com/en/asset/ME-PI-1909394_mauritius_images_image_number_06652880_thiocyanate-complex-formation-0-25-m-solution-of-iron-iii-chloride-is-added-drop-by-drop-to-a-test-tube-with-0-5-m-solution-of-potassium-thiocyanate-kscn-iron-chloride-solution-has-a-yellow-color-due-to-formation-of-hexaaquairon-iii-complex-ion-fe-h2o-6-3-when-potassium-thiocyanate-kscn-is-added-iron-iii-ion-fe3-complexes-with-thiocyanate-ion-scn-producing-thiocyanatoiron-iii-complex-ion-fe-scn-2-that-gives-the-solution-its-blood-red-color-this-reaction-can-be-used-as-a-test-for-fe3-ions-in-a-solution",
        "sourceId": "mauritius",
        "caption": "向 KSCN 溶液逐滴加入 FeCl₃：血红色络合物下沉扩散"
      },
      {
        "id": "img-electro-cell",
        "file": "assets/electro-cell.jpg",
        "title": "铜锌双液原电池装置实拍",
        "source": "https://kb.kmath.cn/kbase/detail.aspx?id=3607",
        "sourceId": "kmath",
        "caption": "ZnSO₄/Zn 与 CuSO₄/Cu 两烧杯，盐桥连接，灵敏电流计指针偏转"
      },
      {
        "id": "img-electro-bridge",
        "file": "assets/electro-bridge.jpg",
        "title": "手扶盐桥双液原电池演示",
        "source": "https://m.bilibili.com/video/BV1Ey421Y7ya",
        "sourceId": "bilibili-1",
        "caption": "演示实验：手扶盐桥跨接两烧杯，右侧电流计"
      },
      {
        "id": "img-spring-setup",
        "file": "assets/spring-setup.jpg",
        "title": "弹簧、米尺与钩码近景",
        "source": "https://phys-edu.net/wp/?p=38547",
        "sourceId": "phys-edu",
        "caption": "真实实验近景：弹簧、木质米尺、串挂的钩码"
      },
      {
        "id": "img-spring-read",
        "file": "assets/spring-read.jpg",
        "title": "平视读取弹簧指针位置",
        "source": "https://www.betterequipped.co.uk/a-level-physics-practical-hooke-s-law",
        "sourceId": "betterequipped",
        "caption": "学生平视读取指针在刻度尺上的位置"
      },
      {
        "id": "img-spring-graph",
        "file": "assets/spring-graph.jpg",
        "title": "弹簧长度与拉力关系图",
        "source": "https://mzujuan.21cnjy.com/question/preview/59498673",
        "sourceId": "21cnjy-spring-graph",
        "caption": "弹簧长度 l 与拉力 F 的关系图（F=0 时原长 4 cm）"
      },
      {
        "id": "img-plasmolysis-micro",
        "file": "assets/plasmolysis-micro.jpg",
        "title": "洋葱表皮质壁分离显微照片",
        "source": "https://www.vcg.com/creative-image/547162254/",
        "sourceId": "vcg",
        "caption": "洋葱鳞片叶外表皮细胞质壁分离光学显微照片：原生质层与细胞壁分离"
      },
      {
        "id": "img-plasmolysis-turgid",
        "file": "assets/plasmolysis-turgid.jpg",
        "title": "清水中的洋葱外表皮视野",
        "source": "https://m.bilibili.com/video/BV1q44y1f7Wn",
        "sourceId": "bilibili-plasmolysis",
        "caption": "低倍镜下清水中的洋葱外表皮细胞，紫色液泡贴近细胞壁"
      },
      {
        "id": "img-plasmolysis-field",
        "file": "assets/plasmolysis-field.jpg",
        "title": "蔗糖溶液中质壁分离视野",
        "source": "https://mavink.com/post/227F7B6EED1F969390633D1765E407AD0AAM2EC579/turgid-plant-cell",
        "sourceId": "mavink-plasmolysis",
        "caption": "0.3 g/mL 蔗糖溶液中洋葱细胞质壁分离视野"
      },
      {
        "id": "img-slide-steps",
        "file": "assets/slide-steps.jpg",
        "title": "临时装片七步实拍拼图",
        "source": "http://mp.weixin.qq.com/s?__biz=Mzg2MzU5Mzk0MQ==&idx=1&mid=2247484904&sn=8bd6221e4ee37b128d59bc67b6302669",
        "sourceId": "weixin-slide",
        "caption": "制作并观察植物细胞临时装片七步：擦、滴、撕、展、盖、染、吸"
      },
      {
        "id": "img-slide-cover",
        "file": "assets/slide-cover.jpg",
        "title": "盖玻片一侧先接触水滴",
        "source": "https://jingyan.baidu.com/article/375c8e19c8295164f2a229fb.html",
        "sourceId": "baidu-jingyan-slide",
        "caption": "镊子夹盖玻片，一侧先接触水滴后缓缓放下"
      },
      {
        "id": "img-slide-stain",
        "file": "assets/slide-stain.jpg",
        "title": "碘液染色与吸水纸吸引",
        "source": "https://jingyan.baidu.com/article/b0b63dbfae65a60b4930705a.html",
        "sourceId": "baidu-jingyan-stain",
        "caption": "盖玻片一侧滴稀碘液，另一侧吸水纸引流"
      },
      {
        "id": "img-volflask-meniscus",
        "file": "assets/volflask-meniscus.jpg",
        "title": "容量瓶定容凹液面近景",
        "source": "https://m.10100.com/article/142686104",
        "sourceId": "10100-meniscus",
        "caption": "20 mL 与 100 mL 容量瓶定容近景：滴管悬空，凹液面最低处与刻度线相切"
      },
      {
        "id": "img-volflask-read",
        "file": "assets/volflask-read.jpg",
        "title": "平视容量瓶刻度线",
        "source": "http://m.toutiao.com/group/7627730995491406387/",
        "sourceId": "toutiao-volflask",
        "caption": "实验员平视容量瓶颈部刻度线读数"
      },
      {
        "id": "img-volflask-steps",
        "file": "assets/volflask-steps.jpg",
        "title": "溶液配制四步示意图",
        "source": "http://www.mianfeiwendang.com/doc/c04234789161fd671cabffb9/10",
        "sourceId": "mianfeiwendang",
        "caption": "溶解、转移、洗涤、定容四步与平视凹液面示意"
      },
      {
        "id": "img-doubleslit-pattern",
        "file": "assets/doubleslit-pattern.jpg",
        "title": "红色激光双缝干涉条纹实拍",
        "source": "https://www.bham.ac.uk/study/undergraduate/schools-and-colleges/post-16/a-level-stem-resources/interference-effects",
        "sourceId": "bham",
        "caption": "红色激光双缝干涉实拍：中央最亮，两侧等间距明暗条纹"
      },
      {
        "id": "img-doubleslit-setup",
        "file": "assets/doubleslit-setup.jpg",
        "title": "双缝干涉装置实拍",
        "source": "https://eclatinstitute.sg/blog?category=study-tips&page=6",
        "sourceId": "eclatinstitute",
        "caption": "红激光、双缝片与光屏的干涉装置实拍"
      }
    ],
    "videos": [
      {
        "id": "douyin-rate-1",
        "experiment": "chem-rate",
        "url": "https://www.iesdouyin.com/share/video/7682773536461014390",
        "title": "探究温度对硫代硫酸钠与稀硫酸反应速率的影响",
        "publishTime": "2026-09-07",
        "likes": 29,
        "keyPoints": "5 mL Na₂S₂O₃ + 5 mL 稀硫酸，冷/热水浴 5 分钟后混合，试管背画十字，热水组先浑浊"
      },
      {
        "id": "douyin-rate-2",
        "experiment": "chem-rate",
        "url": "https://www.iesdouyin.com/share/video/7064765199802289445",
        "title": "硫代硫酸钠与稀硫酸反应现象",
        "publishTime": "2022-02-15",
        "likes": 321,
        "keyPoints": "溶液变浑浊、刺激性气味、淡黄色硫单质，缓慢变浅黄"
      },
      {
        "id": "douyin-rate-3",
        "experiment": "chem-rate",
        "url": "https://www.iesdouyin.com/share/video/7017014290318232871",
        "title": "浓度对化学反应速率的影响",
        "publishTime": "2021-10-09",
        "likes": 49,
        "keyPoints": "0.1 mol/L 与 0.05 mol/L Na₂S₂O₃，不同浓度稀硫酸"
      },
      {
        "id": "douyin-rate-4",
        "experiment": "chem-rate",
        "url": "https://www.iesdouyin.com/share/video/7391512609108823359",
        "title": "硫代硫酸钠和稀硫酸反应（胶头滴管操作）",
        "publishTime": "2024-07-14",
        "likes": 107,
        "keyPoints": "胶头滴管垂直悬空滴加，不可伸入试管内"
      },
      {
        "id": "douyin-rate-5",
        "experiment": "chem-rate",
        "url": "https://www.iesdouyin.com/share/video/7426705280928402727",
        "title": "温度对稀硫酸与硫代硫酸钠反应速率影响",
        "publishTime": "2024-10-17",
        "likes": 10,
        "keyPoints": "短竖屏温度对照演示"
      },
      {
        "id": "douyin-rate-6",
        "experiment": "chem-rate",
        "url": "https://www.iesdouyin.com/share/video/7696058535817733285",
        "title": "高二实验：化学反应速率的影响因素",
        "publishTime": "2026-10-13",
        "likes": 91,
        "keyPoints": "浓度：2 mL vs 1 mL + 1 mL 水，各加 2 mL 稀硫酸；温度：温水/冷水；催化剂：FeCl₃、H₂O₂、MnO₂"
      },
      {
        "id": "douyin-pigment-1",
        "experiment": "bio-prep-pigment",
        "url": "https://www.iesdouyin.com/share/video/7662930376361319355",
        "title": "提取和分离叶绿体中的色素",
        "publishTime": "2026-07-20",
        "likes": 185,
        "keyPoints": "剪碎→SiO₂/CaCO₃/无水乙醇→研磨→尼龙布过滤→棉塞→剪角滤纸条→1 cm 铅笔线→吹干重复划线→3 mL 层析液→培养皿盖"
      },
      {
        "id": "douyin-pigment-2",
        "experiment": "bio-prep-pigment",
        "url": "https://www.iesdouyin.com/share/video/7546412540881505587",
        "title": "叶绿素的提取和分离（改良版）",
        "publishTime": "2025-09-05",
        "likes": 2226,
        "keyPoints": "石油醚:乙酸乙酯=9:1 作层析液 10 mL；盖玻片蘸滤液画线，电吹风重复吹干"
      },
      {
        "id": "douyin-pigment-3",
        "experiment": "bio-prep-pigment",
        "url": "https://www.iesdouyin.com/share/video/7151205666290470156",
        "title": "叶绿体中色素的提取和分离（原理与表格）",
        "publishTime": "2022-10-06",
        "likes": 3949,
        "keyPoints": "色素颜色、含量、溶解度、扩散速度对照表；滤液要及时塞紧试管口"
      },
      {
        "id": "douyin-pigment-4",
        "experiment": "bio-prep-pigment",
        "url": "https://www.iesdouyin.com/share/video/7719114981199644323",
        "title": "纸层析法微观机制",
        "publishTime": "2026-12-14",
        "likes": 81,
        "keyPoints": "滤纸纤维毛细上升；色素分子随层析液移动又被纤维吸附，走走停停"
      },
      {
        "id": "douyin-pigment-5",
        "experiment": "bio-prep-pigment",
        "url": "https://www.iesdouyin.com/share/video/7306843517224111386",
        "title": "纸层析法分离光合色素（圆形滤纸）",
        "publishTime": "2023-11-29",
        "likes": 160,
        "keyPoints": "圆形滤纸中心点样，分离出四个同心圆色素环"
      },
      {
        "id": "douyin-pigment-6",
        "experiment": "bio-prep-pigment",
        "url": "https://www.iesdouyin.com/share/video/7452555216643312950",
        "title": "绿叶中色素的提取与分离（盖玻片画线法）",
        "publishTime": "2024-12-26",
        "likes": 119,
        "keyPoints": "盖玻片蘸滤液在 2 cm 处按压细线，杯垫/吹风机烤干，重复 20 次以上"
      },
      {
        "id": "bilibili-1",
        "experiment": "chem-rate",
        "url": "https://m.bilibili.com/video/BV1Ey421Y7ya",
        "title": "高中化学演示实验 15：硫代硫酸钠溶液跟稀硫酸的反应现象",
        "publishTime": "",
        "likes": 0,
        "keyPoints": "水浴烧杯中两支试管的清晰实拍，可作为造型与水浴状态参照"
      },
      {
        "id": "bilibili-2",
        "experiment": "chem-rate",
        "url": "https://www.bilibili.com/video/BV14LfNY5Egu",
        "title": "硫代硫酸钠溶液在不同温度下与稀硫酸的反应实验",
        "publishTime": "",
        "likes": 0,
        "keyPoints": "含乳白浑浊试管与手持秒表画面，秒表读数用于计时交互参照"
      },
      {
        "id": "douyin-equil-1",
        "experiment": "chem-equilibrium",
        "url": "https://www.iesdouyin.com/share/video/7621558298289999150",
        "title": "一个视频带你学会化学平衡的移动",
        "publishTime": "2026-03-27",
        "likes": 550,
        "keyPoints": "FeCl₃ + KSCN 混合分装三瓶：1 号加铁粉红色变浅，3 号加氧化铁/氯化铁晶体红色明显加深，KSCN 也加深"
      },
      {
        "id": "douyin-equil-2",
        "experiment": "chem-equilibrium",
        "url": "https://www.iesdouyin.com/share/video/7227290741712768259",
        "title": "高中化学必做十七个实验之十——探究影响化学平衡移动的因素",
        "publishTime": "2023-04-29",
        "likes": 148,
        "keyPoints": "浓度、温度对 Fe³⁺–SCN⁻ 平衡的影响；试管、样品瓶、火柴、50 mL 烧杯"
      },
      {
        "id": "douyin-equil-3",
        "experiment": "chem-equilibrium",
        "url": "https://www.iesdouyin.com/share/video/7325435659236199717",
        "title": "浓度对化学平衡的影响",
        "publishTime": "2024-01-18",
        "likes": 51,
        "keyPoints": "试剂：0.005 mol/L FeCl₃、0.015 mol/L 与 1 mol/L KSCN、铁粉；5 mL + 5 mL 建立平衡分装"
      },
      {
        "id": "douyin-equil-4",
        "experiment": "chem-equilibrium",
        "url": "https://www.iesdouyin.com/share/video/7551408786716577078",
        "title": "X1-2-3 浓度对化学平衡的影响",
        "publishTime": "2025-09-18",
        "likes": 6,
        "keyPoints": "平衡混合液分装 a、b、c 三管；b 加铁粉红色变浅，c 加 1 mol/L KSCN 红色加深"
      },
      {
        "id": "douyin-electro-1",
        "experiment": "chem-electro",
        "url": "https://www.iesdouyin.com/share/video/7330287490428914971",
        "title": "锌铜原电池实验",
        "publishTime": "2024-01-31",
        "likes": 28,
        "keyPoints": "两烧杯分别加 ZnSO₄、CuSO₄，导线接电流表：未接盐桥指针指零，插入盐桥后指针偏转并保持稳定"
      },
      {
        "id": "douyin-electro-2",
        "experiment": "chem-electro",
        "url": "https://www.iesdouyin.com/share/video/7290791184530754850",
        "title": "有盐桥的双液原电池（盐桥制作和使用）",
        "publishTime": "2023-10-17",
        "likes": 312,
        "keyPoints": "琼脂盐桥制作；接电流表未插盐桥不偏转，插入盐桥偏转，取出盐桥指针归零"
      },
      {
        "id": "douyin-electro-3",
        "experiment": "chem-electro",
        "url": "https://www.iesdouyin.com/share/video/7641380784968265444",
        "title": "锌铜原电池实验操作演示",
        "publishTime": "2026-05-19",
        "likes": 18,
        "keyPoints": "ZnSO₄/Zn 半电池与 CuSO₄/Cu 半电池，盐桥连接；Zn 溶解，电子经导线流向 Cu，Cu²⁺ 得电子析出铜"
      },
      {
        "id": "douyin-electro-4",
        "experiment": "chem-electro",
        "url": "https://www.iesdouyin.com/share/video/7714503185854958888",
        "title": "电子为什么不走溶液？1 分半看懂原电池",
        "publishTime": "2026-12-02",
        "likes": 1131,
        "keyPoints": "导线走电子，盐桥 Cl⁻ 移向 Zn 侧、K⁺ 移向 Cu 侧；拿走盐桥电流几乎立刻停止"
      },
      {
        "id": "douyin-spring-1",
        "experiment": "phy-spring",
        "url": "https://www.iesdouyin.com/share/video/7487410738621844775",
        "title": "2025高考实验1：探究弹簧弹力与形变量的关系",
        "publishTime": "2025-03-30",
        "likes": 387,
        "keyPoints": "毫米刻度尺、弹簧、5 只钩码、铁架台；读数 0.588 N 等，结论弹力与形变量成正比"
      },
      {
        "id": "douyin-spring-2",
        "experiment": "phy-spring",
        "url": "https://www.iesdouyin.com/share/video/6968364437816315136",
        "title": "普通高中理科实验考核：探究弹簧弹力与形变量的关系",
        "publishTime": "2021-05-31",
        "likes": 1405,
        "keyPoints": "毫米刻度尺、弹簧、50 g 钩码 5 只、挂钩、铁架台；弹簧原长 3.00 cm，逐个加挂钩码读数"
      },
      {
        "id": "douyin-spring-3",
        "experiment": "phy-spring",
        "url": "https://www.iesdouyin.com/share/video/7115253394901650696",
        "title": "探究弹力与弹簧伸长量的关系",
        "publishTime": "2022-07-01",
        "likes": 760,
        "keyPoints": "实验目的、原理与导览：挂槽码测 F 与 x，逐个增加钩码，描点作图得 F=kx"
      },
      {
        "id": "douyin-spring-4",
        "experiment": "phy-spring",
        "url": "https://www.iesdouyin.com/share/video/7360677614798818587",
        "title": "弹簧伸长量读数要点：50 g 钩码与毫米刻度尺估读",
        "publishTime": "2024-04-22",
        "likes": 284,
        "keyPoints": "50 g 钩码重力 0.5 N；cm 刻度尺分度值 0.1 cm，估读到分度值下一位，如 5.10 cm"
      },
      {
        "id": "douyin-volflask-1",
        "experiment": "chem-volflask",
        "url": "https://www.iesdouyin.com/share/video/7215130425935547685",
        "title": "高中化学实验126：配制 100 mL 1.00 mol/L NaCl 溶液",
        "publishTime": "2023-04-03",
        "likes": 446,
        "keyPoints": "电子天平称 5.85 g NaCl；溶解、玻璃棒引流转移、洗涤 2–3 次、定容离刻度 1–2 cm 改胶头滴管、摇匀"
      },
      {
        "id": "douyin-volflask-2",
        "experiment": "chem-volflask",
        "url": "https://www.iesdouyin.com/share/video/7710572971399646479",
        "title": "配制一定物质的量浓度的溶液｜高考化学实验02",
        "publishTime": "2026-11-22",
        "likes": 430,
        "keyPoints": "八个步骤；玻璃棒下端靠刻度线以下内壁；洗涤液全部转入；凹液面最低处与刻度线相切；摇匀后液面略低正常"
      },
      {
        "id": "douyin-volflask-3",
        "experiment": "chem-volflask",
        "url": "https://www.iesdouyin.com/share/video/7623704182456913178",
        "title": "容量瓶的使用指南",
        "publishTime": "2026-04-01",
        "likes": 2886,
        "keyPoints": "液面快到刻度线改用滴管，平视凹液面与刻度线齐平；倒立摇匀 3–5 次"
      },
      {
        "id": "douyin-volflask-4",
        "experiment": "chem-volflask",
        "url": "https://www.iesdouyin.com/share/video/7609251830476942842",
        "title": "容量瓶的标准使用：定容、摇匀、转移",
        "publishTime": "2026-02-21",
        "likes": 1314,
        "keyPoints": "右手按瓶塞、左手托瓶底，倒转 180° 反复 10 次，转瓶塞 180° 再摇 5 次"
      },
      {
        "id": "douyin-plasmolysis-1",
        "experiment": "bio-plasmolysis",
        "url": "https://www.iesdouyin.com/share/video/7303746308802645258",
        "title": "高一生物实验：探究植物细胞的吸水和失水",
        "publishTime": "2023-11-21",
        "likes": 55,
        "keyPoints": "紫色洋葱鳞片叶、0.3 g/mL 蔗糖溶液、清水、载玻片、盖玻片、吸水纸；制装片后低倍镜观察"
      },
      {
        "id": "douyin-plasmolysis-2",
        "experiment": "bio-plasmolysis",
        "url": "https://www.iesdouyin.com/share/video/7667975861571702054",
        "title": "蔗糖换清水，一次看清质壁分离与复原",
        "publishTime": "2026-07-29",
        "likes": 19,
        "keyPoints": "从临时装片制作开始：清水初观察→0.3 g/mL 蔗糖滴加引流→换清水复原；液泡、原生质层、细胞大小三条线索"
      },
      {
        "id": "douyin-plasmolysis-3",
        "experiment": "bio-plasmolysis",
        "url": "https://www.iesdouyin.com/share/video/6969127196124335394",
        "title": "普通高中理科实验考核：观察植物细胞的质壁分离和复原",
        "publishTime": "2021-06-02",
        "likes": 2647,
        "keyPoints": "标准操作流程：滴水、撕外表皮、展平、盖片、低倍镜观察、蔗糖引流、清水引流"
      },
      {
        "id": "douyin-plasmolysis-4",
        "experiment": "bio-plasmolysis",
        "url": "https://www.iesdouyin.com/share/video/7701586202574556426",
        "title": "质壁分离与复原：洋葱紫色鳞片叶外表皮实验",
        "publishTime": "2026-10-28",
        "likes": 0,
        "keyPoints": "蔗糖溶液引流后细胞失水皱缩、紫色加深，清水置换后吸水复原；原生质层相当于半透膜"
      },
      {
        "id": "douyin-slide-1",
        "experiment": "bio-slide",
        "url": "https://www.iesdouyin.com/share/video/7349781366285946149",
        "title": "中考生物满分实验：用显微镜观察洋葱鳞片叶表皮细胞",
        "publishTime": "2024-03-24",
        "likes": 99746,
        "keyPoints": "纱布擦片、滴清水、刀片划井字取材、展平、45°盖盖玻片、碘液染色、吸水纸吸引"
      },
      {
        "id": "douyin-slide-2",
        "experiment": "bio-slide",
        "url": "https://www.iesdouyin.com/share/video/7562846110964993319",
        "title": "洋葱鳞片叶内表皮观察实验操作步骤",
        "publishTime": "2025-10-19",
        "likes": 3035,
        "keyPoints": "滴清水保持细胞形态；用镊子让盖玻片一侧先接触水滴缓缓放下；碘液一侧染色不超过 5 分钟"
      },
      {
        "id": "douyin-slide-3",
        "experiment": "bio-slide",
        "url": "https://www.iesdouyin.com/share/video/7622860092043480355",
        "title": "西藏初中学业水平考试生物实验操作（二）：制作并观察洋葱鳞片叶",
        "publishTime": "2026-03-30",
        "likes": 656,
        "keyPoints": "标准考试流程与扣分点：盖玻片操作不当、出现气泡扣分；碘液滴一侧吸水纸另一侧吸引"
      },
      {
        "id": "douyin-slide-4",
        "experiment": "bio-slide",
        "url": "https://www.iesdouyin.com/share/video/7629155064527031593",
        "title": "植物临时装片的制作及显微镜观察",
        "publishTime": "2026-04-16",
        "likes": 1520,
        "keyPoints": "撕片法：井字切割取中间方块，在水中展开；盖玻片一面先接触水滴成 45° 放下"
      },
      {
        "id": "douyin-double-1",
        "experiment": "phy-double",
        "url": "https://www.iesdouyin.com/share/video/7084966645478821155",
        "title": "双缝干涉测光的波长",
        "publishTime": "2022-04-10",
        "likes": 2505,
        "keyPoints": "调节单缝拨杆使单双缝平行至条纹最清晰；加红色滤光片观察红光干涉条纹；测量头读数"
      },
      {
        "id": "douyin-double-2",
        "experiment": "phy-double",
        "url": "https://www.iesdouyin.com/share/video/7351011824923315492",
        "title": "测量光波波长的数据处理",
        "publishTime": "2024-03-27",
        "likes": 138,
        "keyPoints": "双缝间距 0.25 mm / 0.20 mm；测屏距 L 与条纹间距 Δx，λ=dΔx/L"
      },
      {
        "id": "douyin-double-3",
        "experiment": "phy-double",
        "url": "https://www.iesdouyin.com/share/video/7719895554263698751",
        "title": "高中物理｜双缝干涉实验 3D 交互演示",
        "publishTime": "2026-12-16",
        "likes": 379,
        "keyPoints": "从第 1 条到第 6 条亮纹中心跨 5 个间隔，两次读数差除以 5 得 Δx，代入算得 λ=650 nm"
      },
      {
        "id": "douyin-double-4",
        "experiment": "phy-double",
        "url": "https://www.iesdouyin.com/share/video/7719687891714137444",
        "title": "零基础吃透双缝干涉实验",
        "publishTime": "2026-12-16",
        "likes": 112,
        "keyPoints": "波峰遇波峰加强、遇波谷抵消，屏上出现等距明暗条纹；光波长只有几百纳米"
      },
      {
        "id": "bilibili-plasmolysis-1",
        "experiment": "bio-plasmolysis",
        "url": "https://m.bilibili.com/video/BV1q44y1f7Wn",
        "title": "洋葱紫色侧表皮细胞-质壁分离和复原(120X光学放大)",
        "publishTime": "",
        "likes": 0,
        "keyPoints": "120X 光学放大实拍：清水（5X）与质壁分离/复原视野对照"
      }
    ],
    "sources": [
      {
        "id": "renrendoc",
        "title": "硫代硫酸钠与稀硫酸反应速率实验数据课件",
        "url": "https://m.renrendoc.com/paper/283212783.html",
        "type": "web"
      },
      {
        "id": "21cnjy",
        "title": "人教版必修2 实验活动7 反应速率影响因素",
        "url": "https://zy.21cnjy.com/22645398",
        "type": "web"
      },
      {
        "id": "zxxk",
        "title": "绿叶中色素的提取和分离（学科网教学资料）",
        "url": "https://m.zxxk.com/soft/59619677.html",
        "type": "web"
      },
      {
        "id": "savemyexams",
        "title": "Measuring Rate of Reaction · Save My Exams",
        "url": "https://www.savemyexams.com/dp/chemistry/ib/23/hl/revision-notes/how-much-how-fast-and-how-far/how-fast-the-rate-of-chemical-change/measuring-rates-of-reaction/",
        "type": "web"
      },
      {
        "id": "savemyexams-ocr",
        "title": "Rates - Thiosulfate · OCR A Level Chemistry",
        "url": "https://www.savemyexams.com/a-level/chemistry/ocr/17/revision-notes/1-development-of-practical-skills-in-chemistry/1-4-further-physical-chemistry-practicals/1-4-5-rates---thiosulfate/",
        "type": "web"
      },
      {
        "id": "oasis-pdf",
        "title": "Rates of Reaction mark scheme（含黑十字消失数据表）",
        "url": "https://www.oasisacademyjohnwilliams.org/uploaded/John_Williams/Curriculum/Year_11_Revision/Triple_Science/Chemistry_Apply/_2_-_Science_-_Rates_of_Reaction.pdf",
        "type": "web"
      },
      {
        "id": "ntsec-8956",
        "title": "自製偵測器探討硫代硫酸鈉與鹽酸之反應速率",
        "url": "https://www.ntsec.edu.tw/Attachments/Science/8956_nphssf51_030206.pdf",
        "type": "web"
      },
      {
        "id": "ntsec-22178",
        "title": "溫度與界面活性劑對反應速率定律式的影響",
        "url": "https://www.ntsec.edu.tw/Attachments/Science/22178_NPHSF2025-050209.pdf",
        "type": "web"
      },
      {
        "id": "gurjy",
        "title": "比较过氧化氢在不同条件下的分解实验方法步骤",
        "url": "http://www.gurjy.tw/htm/20161110/271164.htm",
        "type": "web"
      },
      {
        "id": "bilibili-read",
        "title": "实验五、比较过氧化氢在不同条件下的分解",
        "url": "https://www.bilibili.com/read/mobile?id=6308319",
        "type": "web"
      },
      {
        "id": "edu-free",
        "title": "酸碱滴定法 · 自在学（终点颜色示意）",
        "url": "https://edu-free.com/c/chemistry/analytical-chemistry-foundations/ch06-acid-base-titration",
        "type": "web"
      },
      {
        "id": "royalblue",
        "title": "分科化学实验：考试说明 21 项实验",
        "url": "https://www.royalblue-education.com/zh-hans/guides/columns/ast-chemistry-experiments",
        "type": "web"
      },
      {
        "id": "aladdin",
        "title": "阿拉丁 D5205 英式棕色滴瓶",
        "url": "https://www.aladdin-e.com/zh_cn/d5205.html",
        "type": "web"
      },
      {
        "id": "shuniu",
        "title": "蜀牛玻璃滴瓶 30/60/125 mL",
        "url": "https://detail.1688.com/offer/237574116.html",
        "type": "web"
      },
      {
        "id": "jskchem",
        "title": "实验室耗材：普通棕色滴瓶",
        "url": "https://www.jskchem.com/products/38.html",
        "type": "web"
      },
      {
        "id": "gov-spec",
        "title": "政府采购招标规格：试剂瓶/试管规格参数",
        "url": "https://gaoxin.zfcg.henan.gov.cn/cmsweb81e27e/nas/webfile2024/changyuan/rootfiles/2025/12/08/f269f477793e40278cce0269349a443e.pdf",
        "type": "web"
      },
      {
        "id": "bilibili-1",
        "title": "【实验演示】铜锌原电池 / 盐桥作用演示 · 哔哩哔哩",
        "url": "https://m.bilibili.com/video/BV1Ey421Y7ya",
        "type": "video"
      },
      {
        "id": "openstax",
        "title": "OpenStax Chemistry 2e · Shifting Equilibria: Le Châtelier’s Principle",
        "url": "https://openstax.org/books/chemistry/pages/13-3-shifting-equilibria-le-chateliers-principle",
        "type": "web"
      },
      {
        "id": "shturl",
        "title": "深度探究浓度对化学平衡的影响",
        "url": "http://www.shturl.cc/4537eb7e7d631f364f6ad71c18d86d1e",
        "type": "web"
      },
      {
        "id": "toutiao-equil",
        "title": "影响化学平衡的3个因素：温度、浓度和压强",
        "url": "https://www.toutiao.com/group/7040814806642786854/",
        "type": "web"
      },
      {
        "id": "mauritius",
        "title": "Thiocyanate complex formation · Mauritius Images",
        "url": "https://www.mauritius-images.com/en/asset/ME-PI-1909394_mauritius_images_image_number_06652880_thiocyanate-complex-formation-0-25-m-solution-of-iron-iii-chloride-is-added-drop-by-drop-to-a-test-tube-with-0-5-m-solution-of-potassium-thiocyanate-kscn-iron-chloride-solution-has-a-yellow-color-due-to-formation-of-hexaaquairon-iii-complex-ion-fe-h2o-6-3-when-potassium-thiocyanate-kscn-is-added-iron-iii-ion-fe3-complexes-with-thiocyanate-ion-scn-producing-thiocyanatoiron-iii-complex-ion-fe-scn-2-that-gives-the-solution-its-blood-red-color-this-reaction-can-be-used-as-a-test-for-fe3-ions-in-a-solution",
        "type": "web"
      },
      {
        "id": "zxxk-eq",
        "title": "第2章第2节 浓度、压强对化学平衡的影响 · 学科网",
        "url": "https://m.zxxk.com/soft/49920971.html",
        "type": "web"
      },
      {
        "id": "zxxk-eq2",
        "title": "2.2.3 影响化学平衡的因素 课件 · 学科网",
        "url": "https://m.zxxk.com/soft/60216363.html",
        "type": "web"
      },
      {
        "id": "21cnjy-eq",
        "title": "影响化学平衡的因素 教案 · 21世纪教育网",
        "url": "https://www.21cnjy.com/d-23193314.shtml",
        "type": "web"
      },
      {
        "id": "kmath",
        "title": "原电池 · 科数网",
        "url": "https://kb.kmath.cn/kbase/detail.aspx?id=3607",
        "type": "web"
      },
      {
        "id": "royalblue-electro",
        "title": "锌铜电池原理与反应式：正负极、电子流向、盐桥 · 御蓝教育",
        "url": "https://www.royalblue-education.com/zh-hans/guides/columns/zinc-copper-voltaic-cell",
        "type": "web"
      },
      {
        "id": "cider",
        "title": "Electrochemical Cell Zinc Copper Demonstration · CIDER",
        "url": "https://cider.uoregon.edu/group/electrochemical-cell-zinc-copper-demonstration-and-aact-simulation-galvanic-voltaic-cells",
        "type": "web"
      },
      {
        "id": "scienceaplus",
        "title": "Simple Cell Experiment: Copper–Zinc Cell and Polarisation",
        "url": "https://scienceaplus.com/blog/simple-cell-experiment/",
        "type": "web"
      },
      {
        "id": "book118-electro",
        "title": "第四章 化学反应与电能 · 原创力文档",
        "url": "https://m.book118.com/try_down/828075041051006143.pdf",
        "type": "web"
      },
      {
        "id": "ccspublishing",
        "title": "有关铜锌原电池的问题讨论 · 中国化学会期刊平台",
        "url": "http://ccspublishing.org.cn/article/doi/10.13884/j.1003-3807hxjy.2014090040",
        "type": "web"
      },
      {
        "id": "pearson-electro",
        "title": "Core practical 10: Construct electrochemical cells and measure electrode potentials · Pearson",
        "url": "https://qualifications.pearson.com/content/dam/pdf/A%20Level/Chemistry/2015/teaching-and-learning-materials/A_level_Chemistry_Core_Practical_10_-_Electrochemical_Cells.pdf",
        "type": "web"
      },
      {
        "id": "phys-edu",
        "title": "フックの法則実験 · 科学のネタ帳",
        "url": "https://phys-edu.net/wp/?p=38547",
        "type": "web"
      },
      {
        "id": "betterequipped",
        "title": "Hooke's Law - Investigating the relationship between force and extension",
        "url": "https://www.betterequipped.co.uk/a-level-physics-practical-hooke-s-law",
        "type": "web"
      },
      {
        "id": "21cnjy-spring",
        "title": "实验:探究弹簧弹力与形变的关系 课件 · 21世纪教育网",
        "url": "https://zy.21cnjy.com/23525122",
        "type": "web"
      },
      {
        "id": "21cnjy-spring-2",
        "title": "高考一轮复习 实验二 探究弹簧弹力与形变量的关系 学案",
        "url": "https://www.21cnjy.com/d-26382800.shtml",
        "type": "web"
      },
      {
        "id": "zxxk-spring",
        "title": "2027届高考一轮总复习 实验二 探究弹簧弹力与形变量的关系 · 学科网",
        "url": "https://m.zxxk.com/soft/57645762.html",
        "type": "web"
      },
      {
        "id": "21cnjy-spring-graph",
        "title": "弹簧长度 l 与拉力 F 关系图 · 21世纪教育网",
        "url": "https://mzujuan.21cnjy.com/question/preview/59498673",
        "type": "web"
      },
      {
        "id": "zxxk-volflask",
        "title": "配制一定物质的量浓度的溶液 课件 · 学科网",
        "url": "https://m.zxxk.com/soft/60727497.html",
        "type": "web"
      },
      {
        "id": "zxxk-volflask2",
        "title": "实验活动1 配制一定物质的量浓度的溶液 配套教参 · 学科网",
        "url": "https://m.zxxk.com/soft/59068240.html",
        "type": "web"
      },
      {
        "id": "zxxk-volflask3",
        "title": "2.3.4 一定物质的量浓度溶液的配制 讲义 · 学科网",
        "url": "https://m.zxxk.com/soft/61142526.html",
        "type": "web"
      },
      {
        "id": "10100-meniscus",
        "title": "容量瓶定容，眼睛该看哪里? · 大数跨境",
        "url": "https://m.10100.com/article/142686104",
        "type": "web"
      },
      {
        "id": "toutiao-volflask",
        "title": "容量瓶定容，眼睛该看哪里? 弯月面读数的黄金一秒",
        "url": "http://m.toutiao.com/group/7627730995491406387/",
        "type": "web"
      },
      {
        "id": "mianfeiwendang",
        "title": "定容——液面与刻度线相切（步骤图）",
        "url": "http://www.mianfeiwendang.com/doc/c04234789161fd671cabffb9/10",
        "type": "web"
      },
      {
        "id": "zxxk-plasmolysis",
        "title": "4.1 被动运输 课件 · 学科网",
        "url": "https://m.zxxk.com/soft/60571841.html",
        "type": "web"
      },
      {
        "id": "zxxk-plasmolysis2",
        "title": "4.1 水进出细胞的原理 课件 · 学科网",
        "url": "https://m.zxxk.com/soft/61270298.html",
        "type": "web"
      },
      {
        "id": "zxxk-plasmolysis3",
        "title": "4.1 被动运输 课件 · 学科网",
        "url": "https://m.zxxk.com/soft/55104320.html",
        "type": "web"
      },
      {
        "id": "zxxk-plasmolysis4",
        "title": "2027届高三生物一轮复习 第6讲 水进出细胞的原理 · 学科网",
        "url": "https://m.zxxk.com/soft/60351006.html",
        "type": "web"
      },
      {
        "id": "vcg",
        "title": "洋葱表皮质壁分离 光学显微照片 · 视觉中国",
        "url": "https://www.vcg.com/creative-image/547162254/",
        "type": "web"
      },
      {
        "id": "mavink-plasmolysis",
        "title": "Plasmolysis of onion cells",
        "url": "https://mavink.com/post/227F7B6EED1F969390633D1765E407AD0AAM2EC579/turgid-plant-cell",
        "type": "web"
      },
      {
        "id": "bilibili-plasmolysis",
        "title": "洋葱紫色侧表皮细胞-质壁分离和复原(120X光学放大) · 哔哩哔哩",
        "url": "https://m.bilibili.com/video/BV1q44y1f7Wn",
        "type": "video"
      },
      {
        "id": "zxxk-slide",
        "title": "实验02 制作并观察植物细胞临时装片 讲义 · 学科网",
        "url": "https://m.zxxk.com/soft/59804780.html",
        "type": "web"
      },
      {
        "id": "zxxk-slide2",
        "title": "1.2.2 植物细胞 知识清单 · 学科网",
        "url": "https://m.zxxk.com/soft/59096359.html",
        "type": "web"
      },
      {
        "id": "zxxk-slide3",
        "title": "2.1 生物体的基本单位（第3课时）课件 · 学科网",
        "url": "https://m.zxxk.com/soft/59264610.html",
        "type": "web"
      },
      {
        "id": "weixin-slide",
        "title": "实验|制作洋葱内表皮细胞临时装片",
        "url": "http://mp.weixin.qq.com/s?__biz=Mzg2MzU5Mzk0MQ==&idx=1&mid=2247484904&sn=8bd6221e4ee37b128d59bc67b6302669",
        "type": "web"
      },
      {
        "id": "baidu-jingyan-slide",
        "title": "制作洋葱鳞片叶表皮细胞临时装片的7个步骤 · 百度经验",
        "url": "https://jingyan.baidu.com/article/375c8e19c8295164f2a229fb.html",
        "type": "web"
      },
      {
        "id": "baidu-jingyan-stain",
        "title": "观察洋葱表皮细胞实验步骤 · 百度经验",
        "url": "https://jingyan.baidu.com/article/b0b63dbfae65a60b4930705a.html",
        "type": "web"
      },
      {
        "id": "seesciencelab",
        "title": "双缝干涉在线模拟 · 杨氏双缝实验 · 理见",
        "url": "https://seesciencelab.com/double-slit/",
        "type": "web"
      },
      {
        "id": "zxxk-double",
        "title": "实验18 用双缝干涉实验测量光的波长 · 学科网",
        "url": "https://m.zxxk.com/soft/53721897.html",
        "type": "web"
      },
      {
        "id": "zxxk-double2",
        "title": "实验:用双缝干涉测量光的波长 导学案 · 学科网",
        "url": "https://m.zxxk.com/soft/47594859.html",
        "type": "web"
      },
      {
        "id": "bham",
        "title": "Physics A level revision resource: The effects of interference · University of Birmingham",
        "url": "https://www.bham.ac.uk/study/undergraduate/schools-and-colleges/post-16/a-level-stem-resources/interference-effects",
        "type": "web"
      },
      {
        "id": "eclatinstitute",
        "title": "H2 Physics Practical Singapore: A-Level Paper 4 Guide",
        "url": "https://eclatinstitute.sg/blog?category=study-tips&page=6",
        "type": "web"
      },
      {
        "id": "21cnjy-double",
        "title": "用双缝干涉测量光的波长 期末培优学案 · 21世纪教育网",
        "url": "https://zy.21cnjy.com/27456912",
        "type": "web"
      }
    ]
  };
})(typeof window !== 'undefined' ? window : this);
