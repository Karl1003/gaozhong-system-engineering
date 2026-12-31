'use strict';
(function (root) {
  root.LabBenchReferences = {
    "meta": {
      "name": "全真实验室 · 真实实验参考资料库",
      "id": "lab-references",
      "version": "1.0.0",
      "updatedAt": "2026-12-31",
      "scope": "服务 P-316 全真实验室台面操作模式（LabBenchWork）的瓶子建模、实验现象与反应设计、操作步骤和实验便签；所有资料均记录来源与链接。",
      "licenseNote": "图片为公开商品图/教学资料示意图的本地研究存档，仅用于校内实验教学建模参照，版权归原作者与发布方；视频保留原站链接，不下载、不二次分发。",
      "timeCompressionNote": "虚拟台面为便于课堂观察对部分反应计时做了压缩；数量级关系（温度越高越快、浓度越大越快、酶比无机催化剂高效）与真实实验一致，绝对秒数见各实验 realData。",
      "counts": {
        "experiments": 4,
        "vessels": 5,
        "images": 11,
        "videos": 14,
        "sounds": 5
      }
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
      }
    ],
    "sounds": [
      {
        "id": "snd-bubbles",
        "scene": "过氧化氢 + 肝脏研磨液",
        "description": "持续细密的“咕噜”气泡声，4 号明显比 3 号密集；加热试管为较疏的大泡破裂声。",
        "cue": "气泡声密度对应产气速率"
      },
      {
        "id": "snd-glass-clink",
        "scene": "试管放入试管架 / 玻璃棒碰烧杯",
        "description": "清脆短促的玻璃碰击声，落位后应有轻微回弹。",
        "cue": "拖放物件落位时触发"
      },
      {
        "id": "snd-pour",
        "scene": "试剂瓶向烧杯/试管倾倒",
        "description": "连续细流声，液位越高音调略升；倒完以“滴答”收尾。",
        "cue": "倾倒动作开始与结束"
      },
      {
        "id": "snd-stopwatch",
        "scene": "秒表计时",
        "description": "按下 start 的“咔嗒”声，停止时更短促；对应碘钟/黑十字实验计时起点。",
        "cue": "开始/停止计时"
      },
      {
        "id": "snd-hood",
        "scene": "通风橱背景",
        "description": "低频均匀气流白噪声，约 45—55 dB；用于化学通风实验台环境音。",
        "cue": "进入化学实验台时低音量循环"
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
      }
    ]
  };
})(typeof window !== 'undefined' ? window : this);
