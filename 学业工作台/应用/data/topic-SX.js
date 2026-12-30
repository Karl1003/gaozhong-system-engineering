/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/SX */
window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-SX"]={"schema":"workbench/topics/v1","version":"1.0.0"};
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["SX"] = {
  "schemaVersion": 2,
  "subject": "SX",
  "name": "数学",
  "topics": [
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "SX-T-BD",
      "subject": "SX",
      "title": "不等式专题",
      "archetype": "method-variant",
      "face": "term-zh",
      "volume": "必修一",
      "boardIds": [
        "SX-B08"
      ],
      "chapterIds": [
        "SX-C2"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计：方法-题型模板 C（方法 → 适用信号/步骤，题型变式 → 步骤与双角度）；面/注/深三层；只引用 content 既有卡与 sx-m-* 方法 id；隔离题库不挂题，quiz 一律登记 gap。",
      "summary": "不等式 = 方法 × 适用特征：基本不等式（配凑定值、常数代换、一正二定三相等）、比较大小（作差/性质）、一元二次不等式、含参分类讨论、恒成立与存在性转化、绝对值不等式、换元、数形结合；另列常见题型变式与三个二次综合。",
      "dimensions": [],
      "entities": [],
      "combos": [
        {
          "id": "SX-T-BD-C01",
          "term": "三个二次关系",
          "kind": "综合",
          "sym": "f(x)=0 · f(x)>0 · y=f(x)",
          "gloss": "二次函数图象、方程根、不等式解集互相翻译",
          "deep": {
            "algebra": [
              "先看二次项系数正负与 Δ",
              "根的大小决定解集区间开闭与顺序"
            ],
            "graph": [
              "抛物线在 x 轴上方/下方对应 >0/<0 的解集"
            ],
            "pitfalls": [
              "二次项系数为负忘先变号",
              "两根相等时解集写法（≤ 单点 vs 空集）"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1339",
              "SX-GN-272",
              "SX-GN-271"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "figure",
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-C02",
          "term": "恒成立与存在性转化",
          "kind": "综合",
          "sym": "∀x f(x)≥a · ∃x f(x)≥a",
          "gloss": "恒成立看最值/上界，存在性看能否取到；可分离参数",
          "deep": {
            "algebra": [
              "分离参数后转求另一侧最值；不能分离时分类讨论",
              "存在性：f(x)≥a 有解 ⇔ f(x)max≥a"
            ],
            "graph": [
              "两图象上下位置始终成立或至少相交一次"
            ],
            "pitfalls": [
              "恒成立与存在性方向记反",
              "分离参数漏验边界取等"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1345"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "figure",
            "quiz"
          ]
        }
      ],
      "exam": [
        {
          "id": "SX-T-BD-Q01",
          "term": "基本不等式求最值",
          "form": "选择/填空/解答",
          "gloss": "和定积最大、积定和最小；先验一正二定三相等",
          "deep": {
            "steps": [
              "确认两项为正",
              "凑出和或积为定值",
              "验证取等条件能否取到",
              "写最值与取等条件"
            ],
            "algebra": [
              "配凑系数、常数代换（1 的妙用）、拆项"
            ],
            "graph": [
              "对勾函数/均值曲线辅助验证最值位置"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-280",
              "SX-GN-279",
              "SX-C-1343",
              "SX-C-1342"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-Q02",
          "term": "一元二次不等式解集",
          "form": "选择/填空/解答",
          "gloss": "求根、看二次项系数正负、画图写区间",
          "deep": {
            "steps": [
              "化标准形（二次项系数为正）",
              "求对应方程根",
              "画抛物线定 >0/<0 区间",
              "写解集"
            ],
            "algebra": [
              "因式分解或求根公式",
              "根与系数关系校验"
            ],
            "graph": [
              "图象在 x 轴上方/下方区间即解集"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1338",
              "SX-GN-271",
              "SX-GN-272"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-Q03",
          "term": "含参不等式分类讨论",
          "form": "选择/填空/解答",
          "gloss": "二次项系数、判别式、根的大小三处分界",
          "deep": {
            "steps": [
              "找分类点（系数为 0、Δ=0、两根相等）",
              "逐类求解集",
              "合并写结论"
            ],
            "algebra": [
              "按参数范围写区间并集",
              "分式化整式注意分母不为 0"
            ],
            "graph": [
              "不同参数下抛物线与 x 轴位置"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1344"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-BD-Q04",
          "term": "恒成立/存在性求参",
          "form": "选择/填空/解答",
          "gloss": "分离参数转最值，或构造差函数看单调",
          "deep": {
            "steps": [
              "判定 ∀ 还是 ∃",
              "尝试分离参数",
              "求另一侧最值",
              "验证端点取等"
            ],
            "algebra": [
              "分离参数、最值法、判别式法（二次型）"
            ],
            "graph": [
              "两图象恒上下关系或至少一交点"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1345",
              "SX-C-1339"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-BD-Q05",
          "term": "比较大小",
          "form": "选择",
          "gloss": "作差/作商、性质传递、中间量（0/1）、构造函数单调性",
          "deep": {
            "steps": [
              "同结构直接比",
              "不同结构找中间量或化同底",
              "作差/作商判号",
              "必要时构造单调函数"
            ],
            "algebra": [
              "作差、作商（正数）、不等式性质、单调性"
            ],
            "graph": [
              "同一坐标系看图象高低"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1336",
              "SX-C-1337",
              "SX-GN-278",
              "SX-GN-274"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "card:作差作商法"
          ]
        },
        {
          "id": "SX-T-BD-Q06",
          "term": "绝对值不等式",
          "form": "选择/填空/解答",
          "gloss": "零点分段去绝对值，或用几何意义/平方",
          "deep": {
            "steps": [
              "找零点分段",
              "逐段解并取交集",
              "合并各段解集"
            ],
            "algebra": [
              "零点分段法、平方（两边非负时）、绝对值三角不等式"
            ],
            "graph": [
              "数轴上距离点到定点或函数图象翻折"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1340",
              "SX-GN-283"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "card:绝对值三角不等式"
          ]
        }
      ],
      "methods": [
        {
          "id": "SX-T-BD-M01",
          "term": "基本不等式",
          "gloss": "一正二定三相等；和定积最大、积定和最小",
          "steps": [
            "验两正",
            "凑定值",
            "验取等",
            "写最值"
          ],
          "deep": {
            "algebra": [
              "(a+b)/2 ≥ √(ab)（a,b>0），当且仅当 a=b 取等"
            ],
            "graph": [
              "对勾函数拐点与均值关系"
            ],
            "pitfalls": [
              "忽略正数条件",
              "不验取等条件",
              "多次用不等式取等条件不一致"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-280",
              "SX-GN-279",
              "SX-C-1342"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M02",
          "term": "配凑定值",
          "gloss": "拆项、添项、乘系数，把和或积凑成定值",
          "steps": [
            "看目标结构",
            "拆/添/乘使积或和定值",
            "用基本不等式",
            "验取等"
          ],
          "refs": {
            "cards": [
              "SX-C-1343",
              "SX-GN-280"
            ],
            "quiz": [],
            "method": "sx-m-02"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M03",
          "term": "常数代换（1 的妙用）",
          "gloss": "已知 ax+by=1，求 1/x+1/y 型最小值",
          "steps": [
            "把所求式乘已知的 1",
            "展开成积定结构",
            "用基本不等式",
            "验取等"
          ],
          "refs": {
            "cards": [
              "SX-C-1343"
            ],
            "quiz": [],
            "method": "sx-m-06"
          },
          "gap": [
            "quiz",
            "card:常数代换"
          ]
        },
        {
          "id": "SX-T-BD-M04",
          "term": "比较大小",
          "gloss": "作差/作商/中间量/构造函数单调性",
          "steps": [
            "化同结构",
            "找中间量或作差",
            "判号/判单调",
            "下结论"
          ],
          "refs": {
            "cards": [
              "SX-C-1336",
              "SX-C-1337",
              "SX-GN-278"
            ],
            "quiz": [],
            "method": "sx-m-06"
          },
          "gap": [
            "quiz",
            "card:作差作商法"
          ]
        },
        {
          "id": "SX-T-BD-M05",
          "term": "含参分类讨论",
          "gloss": "系数、判别式、根大小；分式/绝对值分段",
          "steps": [
            "找分类点",
            "逐类求解",
            "合并结论"
          ],
          "refs": {
            "cards": [
              "SX-C-1344"
            ],
            "quiz": [],
            "method": "sx-m-05"
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M06",
          "term": "恒成立转化",
          "gloss": "∀ 看最值/上界，∃ 看可取到；可分离参数",
          "steps": [
            "判 ∀/∃",
            "分离参数或构造差函数",
            "求最值",
            "验边界"
          ],
          "refs": {
            "cards": [
              "SX-C-1345"
            ],
            "quiz": [],
            "method": "sx-m-06"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M07",
          "term": "零点分段",
          "gloss": "绝对值不等式去绝对值的基本法",
          "steps": [
            "找零点",
            "分段去绝对值",
            "逐段求解取交",
            "合并"
          ],
          "refs": {
            "cards": [
              "SX-C-1340",
              "SX-GN-283"
            ],
            "quiz": [],
            "method": "sx-m-05"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M08",
          "term": "换元",
          "gloss": "整体换元化二次或简化结构，先标新元范围",
          "steps": [
            "设 t=整体",
            "标 t 范围",
            "化为熟悉不等式/函数",
            "回代"
          ],
          "refs": {
            "cards": [
              "SX-C-1338"
            ],
            "quiz": [],
            "method": "sx-m-01"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M09",
          "term": "数形结合",
          "gloss": "解集看图象上下；最值看交点与端点",
          "steps": [
            "化为两函数",
            "画草图",
            "看交点/上下",
            "回代验证"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": "sx-m-04"
          },
          "gap": [
            "card",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-BD-M10",
          "term": "放缩",
          "gloss": "证明不等式时放大或缩小一侧，借中间量过渡",
          "steps": [
            "看目标形式",
            "选放缩方向",
            "找中间量",
            "验传递链"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": "sx-m-07"
          },
          "gap": [
            "card",
            "quiz"
          ]
        },
        {
          "id": "SX-T-BD-M11",
          "term": "同解变形合法性检查",
          "gloss": "每步先查定义域与可逆性，再查符号，最后回代验根",
          "steps": [
            "查定义域",
            "查可逆性",
            "查符号",
            "回代验根"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1337",
              "SX-C-1338",
              "SX-C-1340"
            ],
            "quiz": [],
            "method": "MS-20261222-SX-02"
          },
          "deep": {
            "detail": "同解变形要求每一步在定义域内等价；平方、去分母、乘含参式、约公因式都可能改变解集。",
            "pitfalls": [
              "两边同乘含参式不讨论符号",
              "平方后不回代",
              "约去公因式导致失根"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "calc",
          "mode": "试算",
          "why": "试算取值、验证取等条件与参数范围",
          "at": [
            "SX-T-BD-M01",
            "SX-T-BD-M03",
            "SX-T-BD-Q01",
            "SX-T-BD-Q02"
          ]
        },
        {
          "tool": "graph",
          "mode": "看图",
          "why": "画抛物线看解集、两图象看恒成立与最值",
          "at": [
            "SX-T-BD-Q02",
            "SX-T-BD-Q03",
            "SX-T-BD-Q04",
            "SX-T-BD-M09",
            "SX-T-BD-C01"
          ]
        },
        {
          "tool": "formula",
          "mode": "变形",
          "why": "不等式性质与恒等变形核对",
          "at": [
            "SX-T-BD-M04",
            "SX-T-BD-Q05",
            "SX-T-BD-M08"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "解答题步骤草稿与分类讨论核对",
          "at": [
            "SX-T-BD-M05",
            "SX-T-BD-M07",
            "SX-T-BD-Q01",
            "SX-T-BD-Q03",
            "SX-T-BD-Q04",
            "SX-T-BD-Q06"
          ]
        }
      ],
      "chain": [
        "判题型（最值/解集/比大小/恒成立/含参/绝对值）",
        "验前提（正数、定义域、参数范围）",
        "选方法（基本不等式/配方/分类/分离参数/数形结合）",
        "按步骤求解并验取等与边界",
        "写解集、最值或范围结论"
      ],
      "revision": 4,
      "updated": "2026-12-22",
      "openSlots": [
        {
          "id": "SX-T-BD-S01",
          "kind": "card",
          "name": "作差作商法",
          "at": [
            "SX-T-BD-M04",
            "SX-T-BD-Q05"
          ],
          "status": "open",
          "accept": "补比较大小方法卡，填 refs.cards"
        },
        {
          "id": "SX-T-BD-S02",
          "kind": "card",
          "name": "常数代换（1 的妙用）",
          "at": [
            "SX-T-BD-M03"
          ],
          "status": "open",
          "accept": "补常数代换卡，配 1 个例子"
        },
        {
          "id": "SX-T-BD-S03",
          "kind": "card",
          "name": "绝对值三角不等式",
          "at": [
            "SX-T-BD-Q06"
          ],
          "status": "open",
          "accept": "补绝对值三角不等式卡"
        },
        {
          "id": "SX-T-BD-S04",
          "kind": "method",
          "name": "基本不等式方法条目",
          "at": [
            "SX-T-BD-M01"
          ],
          "status": "open",
          "accept": "在 subjectMethods 登记基本不等式并填 refs.method"
        },
        {
          "id": "SX-T-BD-S05",
          "kind": "figure",
          "name": "三个二次关系示意",
          "at": [
            "SX-T-BD-C01"
          ],
          "status": "open",
          "accept": "抛物线与 x 轴位置关系三情形图"
        },
        {
          "id": "SX-T-BD-S06",
          "kind": "method",
          "name": "同解变形合法性检查卡",
          "at": [
            "SX-T-BD-M11"
          ],
          "status": "filled",
          "accept": "补定义域—可逆性—符号—回代四查卡"
        }
      ]
    },
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "SX-T-FX",
      "subject": "SX",
      "title": "函数专题",
      "archetype": "object-dossier",
      "face": "term-zh",
      "volume": "必修一",
      "boardIds": [
        "SX-B02"
      ],
      "chapterIds": [
        "SX-C3",
        "SX-C4",
        "SX-C6"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计 v3：面/注/深三层在前；奇偶性并入对称性作特例；函数不做横向对比表格，一函数一档（object-dossier）。只引用 content 既有 id，缺的写 gap。 隔离题库不挂题，quiz 全部登记 gap。",
      "summary": "函数 = 逐个函数的档案 + 公共维度：每个函数按自身性质写（定义域、值域、单调性、对称性、周期性、最值、零点、图象特征），不做横向对比表格；奇偶性是对称性的特例（中心对称点 (0,0) → 奇，对称轴 x=0 → 偶）。另加综合、应试、双角度与处理方法。面上只留术语与符号，白话悬停看，长解释右键看。",
      "dimensions": [
        {
          "id": "SX-T-FX-D01",
          "term": "定义域",
          "sym": "D(f)",
          "gloss": "x 能取什么；复合函数由内层回代",
          "deep": {
            "algebra": [
              "分母≠0；偶次根式被开方数≥0；对数真数>0；零次幂底数≠0",
              "复合函数：内层值域决定外层定义域"
            ],
            "graph": [
              "图象在 x 轴上的投影；断点、空心点、竖直渐近线处读边界"
            ],
            "pitfalls": [
              "复合函数别把内层 x 的范围直接当外层范围",
              "换元后必须标新元范围"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-015",
              "SX-C-1212"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-D02",
          "term": "值域",
          "sym": "R(f)",
          "gloss": "y 能取什么；先看定义域再求",
          "deep": {
            "algebra": [
              "配方法、换元法、分离常数、判别式、基本不等式、单调性",
              "注意定义域限制与取等条件"
            ],
            "graph": [
              "图象在 y 轴上的投影；最高/最低点、渐近线、端点开闭"
            ],
            "pitfalls": [
              "换元后不检查新元范围",
              "只求最值不写端点取不到"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-003",
              "SX-C-1213"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-D03",
          "term": "单调性",
          "sym": "x₁<x₂ ⇒ f(x₁)<f(x₂)",
          "gloss": "区间内增还是减；比大小、解不等式靠它",
          "deep": {
            "algebra": [
              "定义法：设 x₁<x₂，作差 f(x₁)−f(x₂) 判号",
              "复合函数「同增异减」"
            ],
            "graph": [
              "图象从左到右上升/下降；按区间看，不在断点处硬接"
            ],
            "pitfalls": [
              "两个单调区间不能用「∪」并起来",
              "先定定义域再谈单调区间"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1215",
              "SX-GN-013",
              "SX-GN-005",
              "SX-GN-009",
              "SX-GN-048"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:复合函数单调性",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-D05",
          "term": "对称性",
          "sym": "轴 f(a+x)=f(a−x) · 心 f(a+x)+f(a−x)=2b",
          "gloss": "轴对称与中心对称；特例：轴 x=0 为偶函数，心 (0,0) 为奇函数",
          "deep": {
            "algebra": [
              "轴对称：f(a+x)=f(a−x) 或 f(x)=f(2a−x)",
              "中心对称：f(a+x)+f(a−x)=2b",
              "特例（奇偶性）：a=0 得偶函数 f(−x)=f(x)；对称中心 (0,0) 得奇函数 f(−x)=−f(x)；前提是定义域关于原点对称；奇函数若在 x=0 有定义则 f(0)=0"
            ],
            "graph": [
              "找对称轴 x=a 或对称中心 (a,b)；翻折不重合即不对称；偶函数图象关于 y 轴对称，奇函数图象关于原点对称"
            ],
            "pitfalls": [
              "把对称轴 x=a 误写成 f(x)=f(a−x)",
              "定义域不关于原点对称时谈不上奇偶",
              "不能只在一个点上验证奇偶关系",
              "对称性与周期性混用"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1216",
              "SX-GN-014",
              "SX-GN-004"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:一般对称性",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-D06",
          "term": "周期性",
          "sym": "f(x+T)=f(x)",
          "gloss": "隔 T 重复；两组对称可推周期",
          "deep": {
            "algebra": [
              "f(x+T)=f(x) 对定义域内 x 恒成立",
              "两组对称推周期；抽象函数赋值迭代"
            ],
            "graph": [
              "图象每隔 T 重复；画一个周期再平移"
            ],
            "pitfalls": [
              "T 不一定是最大/最小正周期",
              "只验证一个点上的 f(x+T)=f(x)"
            ]
          },
          "level": "minor",
          "refs": {
            "cards": [
              "SX-C-1259",
              "SX-GN-075"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:一般函数周期性",
            "card:对称与周期互推",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-D07",
          "term": "最值",
          "sym": "M / m",
          "gloss": "最高最低点；开区间端点常取不到",
          "deep": {
            "algebra": [
              "单调性端点、配方法顶点、基本不等式取等条件、导数驻点与端点比较"
            ],
            "graph": [
              "图象最高/最低点；空心点处取不到最值"
            ],
            "pitfalls": [
              "基本不等式不验证「一正二定三相等」",
              "把开区间端点当最值"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-020",
              "SX-GN-022",
              "SX-GN-023",
              "SX-GN-021"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-D08",
          "term": "零点",
          "sym": "f(x)=0",
          "gloss": "方程根、图象与 x 轴交点；可转两图象交点",
          "deep": {
            "algebra": [
              "解方程 f(x)=0",
              "零点存在定理：连续 + 端点异号，只判「至少一个」"
            ],
            "graph": [
              "图象与 x 轴交点个数；两函数图象交点个数"
            ],
            "pitfalls": [
              "零点存在定理不判个数",
              "不验证连续性"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-028",
              "SX-GN-007"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-D09",
          "term": "图象特征",
          "sym": "渐近线 · 定点",
          "gloss": "必过哪些定点；有没有渐近线",
          "deep": {
            "algebra": [
              "令指数/对数的真数为 1 或 0 找定点；x→±∞ 时看趋势定水平/竖直渐近线"
            ],
            "graph": [
              "描点作图、平移变换、特殊点（与坐标轴交点、顶点、断点）"
            ],
            "pitfalls": [
              "把渐近线当相交的线",
              "忽略定点随底数 a 变化"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1228"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:图象变换",
            "card:函数图象作法",
            "quiz",
            "figure"
          ]
        }
      ],
      "entities": [
        {
          "id": "SX-T-FX-E01",
          "term": "一次函数",
          "role": "基本初等函数",
          "sym": "y=kx+b (k≠0)",
          "gloss": "直线；k 定增减，b 是与 y 轴交点",
          "level": "minor",
          "refs": {
            "cards": [],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "定义域为 R",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "k>0 时值域随范围变，需按定义域端点取值",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "k>0 递增，k<0 递减",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "k≠0 时图象关于原点中心对称",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "一次函数无周期",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "在给定区间端点取最值",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "令 y=0 解出与 x 轴交点",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "过定点 (0,b)；k>0 增、k<0 减",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "card",
                "quiz"
              ]
            }
          ],
          "gap": [
            "card",
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "一次函数 y=kx+b 的图象是直线，k 定增减、b 定与 y 轴交点。",
            "pitfalls": [
              "k 为负时单调性判断反",
              "忽略定义域对值域的限制"
            ]
          }
        },
        {
          "id": "SX-T-FX-E02",
          "term": "二次函数",
          "role": "基本初等函数",
          "sym": "y=ax²+bx+c (a≠0)",
          "gloss": "抛物线；顶点定最值，对称轴分单调",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1219",
              "SX-C-1339"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "未限制时 D=R",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "card",
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "配方后由顶点与开口定值域",
              "refs": {
                "cards": [
                  "SX-C-1219",
                  "SX-C-1339"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "a>0：轴左减右增；a<0 相反",
              "gloss": "区间最值先比对称轴与区间位置",
              "refs": {
                "cards": [
                  "SX-C-1219"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "对称轴 x=-b/2a；b=0 时为偶函数",
              "refs": {
                "cards": [
                  "SX-C-1219",
                  "SX-C-1339"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "二次函数无周期",
              "refs": {
                "cards": [
                  "SX-C-1219",
                  "SX-C-1339"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "顶点或区间端点取最值",
              "refs": {
                "cards": [
                  "SX-C-1219"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "Δ 判零点个数",
              "refs": {
                "cards": [
                  "SX-C-1219"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "抛物线开口与顶点决定图象",
              "refs": {
                "cards": [
                  "SX-C-1219",
                  "SX-C-1339"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "card:二次函数性质专条",
            "figure"
          ],
          "deep": {
            "detail": "二次函数由开口、对称轴、顶点、判别式共同决定图象与性质。",
            "pitfalls": [
              "配方符号错",
              "对称轴与区间位置不分类"
            ]
          }
        },
        {
          "id": "SX-T-FX-E03",
          "term": "反比例函数",
          "role": "基本初等函数",
          "sym": "y=k/x (k≠0)",
          "gloss": "双曲线；两支分别在各自象限单调",
          "level": "minor",
          "refs": {
            "cards": [],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "定义域 x≠0",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "值域 y≠0",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "k>0 时每支递减，k<0 时递增",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "图象关于原点中心对称（奇函数）",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "反比例函数无周期",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "在给定开区间内看端点趋势",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "无零点（k≠0）",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "双曲线以坐标轴为渐近线",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            }
          ],
          "gap": [
            "card",
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "反比例函数 y=k/x 双曲线，定义域 x≠0、值域 y≠0，关于原点对称。",
            "pitfalls": [
              "忽略 x≠0",
              "把双曲线两支写成连续"
            ]
          }
        },
        {
          "id": "SX-T-FX-E04",
          "term": "幂函数",
          "role": "基本初等函数",
          "sym": "y=x^α",
          "gloss": "α>0 过原点；α<0 以坐标轴为渐近线",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-116",
              "SX-C-1228"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "按 α 正负与分数分别看分母、根式",
              "refs": {
                "cards": [
                  "SX-GN-116"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "按 α 的符号与分数指数定范围",
              "refs": {
                "cards": [
                  "SX-GN-116",
                  "SX-C-1228"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "α>0 时在 (0,+∞) 递增",
              "refs": {
                "cards": [
                  "SX-GN-116",
                  "SX-C-1228"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "奇偶由 α 的分子分母奇偶决定",
              "refs": {
                "cards": [
                  "SX-GN-116",
                  "SX-C-1228"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "幂函数无周期",
              "refs": {
                "cards": [
                  "SX-GN-116",
                  "SX-C-1228"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "在给定区间比较端点值",
              "refs": {
                "cards": [
                  "SX-GN-116",
                  "SX-C-1228"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "α>0 时图象过原点",
              "refs": {
                "cards": [
                  "SX-GN-116",
                  "SX-C-1228"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "幂函数图象随 α 变化",
              "refs": {
                "cards": [
                  "SX-C-1228"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "幂函数 y=x^α 的图象随 α 变化，α 的符号与奇偶决定单调和对称。",
            "pitfalls": [
              "分数指数奇偶判断错",
              "定义域未按 α 分类"
            ]
          }
        },
        {
          "id": "SX-T-FX-E05",
          "term": "指数函数",
          "role": "基本初等函数",
          "sym": "y=a^x (a>0 且 a≠1)",
          "gloss": "过 (0,1)；a>1 增，0<a<1 减",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-118",
              "SX-C-1223"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "D=R",
              "refs": {
                "cards": [
                  "SX-GN-118"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "值域 (0,+∞)",
              "refs": {
                "cards": [
                  "SX-GN-118",
                  "SX-C-1223"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "a>1 增；0<a<1 减",
              "refs": {
                "cards": [
                  "SX-C-1223"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "非奇非偶",
              "refs": {
                "cards": [
                  "SX-GN-118",
                  "SX-C-1223"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "指数函数无周期",
              "refs": {
                "cards": [
                  "SX-GN-118",
                  "SX-C-1223"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "单调区间端点处取最值",
              "refs": {
                "cards": [
                  "SX-GN-118",
                  "SX-C-1223"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "无零点",
              "refs": {
                "cards": [
                  "SX-GN-118",
                  "SX-C-1223"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "过 (0,1)、以 x 轴为渐近线",
              "refs": {
                "cards": [
                  "SX-C-1223"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "指数函数 y=aˣ（a>0 且 a≠1）单调性由 a 与 1 的大小决定。",
            "pitfalls": [
              "忽略 a>0 且 a≠1",
              "底数分类讨论漏 0<a<1"
            ]
          }
        },
        {
          "id": "SX-T-FX-E06",
          "term": "对数函数",
          "role": "基本初等函数",
          "sym": "y=log_a x (a>0 且 a≠1)",
          "gloss": "过 (1,0)；与同底指数函数互为反函数",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1225",
              "SX-C-1227"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "D=(0,+∞)",
              "refs": {
                "cards": [
                  "SX-C-1225"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "值域 R",
              "refs": {
                "cards": [
                  "SX-C-1225",
                  "SX-C-1227"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "a>1 增；0<a<1 减",
              "refs": {
                "cards": [
                  "SX-C-1225"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "非奇非偶",
              "refs": {
                "cards": [
                  "SX-C-1225",
                  "SX-C-1227"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "对数函数无周期",
              "refs": {
                "cards": [
                  "SX-C-1225",
                  "SX-C-1227"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "单调区间端点处取最值",
              "refs": {
                "cards": [
                  "SX-C-1225",
                  "SX-C-1227"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "零点 x=1",
              "refs": {
                "cards": [
                  "SX-C-1225",
                  "SX-C-1227"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "过 (1,0)、以 y 轴为渐近线",
              "refs": {
                "cards": [
                  "SX-C-1225"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "对数函数 y=loga x 与指数函数互为反函数，定义域 x>0。",
            "pitfalls": [
              "忽略真数大于 0",
              "底数范围与单调性记反"
            ]
          }
        },
        {
          "id": "SX-T-FX-E07",
          "term": "分段函数",
          "role": "组合对象",
          "sym": "按 x 范围分段",
          "gloss": "各段定义域取并集；分段点要核对归属（含绝对值、取整）",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-029"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "各段定义域并集；分段点逐段核对",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "各段值域求并集",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "分段判断各段单调",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "分别看各段奇偶或中心对称",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "分段函数无周期",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "比较各段与分段点处的值",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "各段分别令 y=0",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "逐段画出并注意分段点",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "card:分段函数",
            "card:绝对值函数",
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "分段函数逐段研究，分段点处要单独检查衔接与定义。",
            "pitfalls": [
              "分段点重复或漏掉",
              "各段单调合并不检查分段点"
            ]
          }
        },
        {
          "id": "SX-T-FX-E08",
          "term": "对勾函数",
          "role": "模型函数",
          "sym": "y=x+a/x (a>0)",
          "gloss": "x>0 时在 √a 处取最小；两渐近线 x=0、y=x",
          "level": "minor",
          "refs": {
            "cards": [],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "line": "定义域 x≠0",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D02",
              "line": "用基本不等式求值域",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D03",
              "line": "在 (0,√a) 减、(√a,+∞) 增",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D05",
              "line": "奇函数，关于原点中心对称",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D06",
              "line": "对勾函数无周期",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D07",
              "line": "x=±√a 处取最值",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D08",
              "line": "无零点",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            },
            {
              "dim": "SX-T-FX-D09",
              "line": "双支对勾形图象",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            }
          ],
          "gap": [
            "card",
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "对勾函数 y=x+a/x 在 (0,√a) 减、(√a,+∞) 增。",
            "pitfalls": [
              "用基本不等式漏验取等",
              "忽略 x<0 分支"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "SX-T-FX-C01",
          "term": "图象变换",
          "kind": "位置",
          "sym": "f(x±a)、f(ωx)、|f(x)|",
          "gloss": "左加右减（对 x）、上加下减（对 y）",
          "deep": {
            "algebra": [
              "平移、伸缩、对称、翻折按顺序写清每一步作用在 x 还是 y 上"
            ],
            "graph": [
              "先画基本函数图象，再按变换顺序逐步移/缩/翻"
            ],
            "pitfalls": [
              "把 f(x+a) 的平移方向记反",
              "伸缩系数忘乘在 x 上"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "KP-20261221-SX-01"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-C02",
          "term": "复合函数",
          "kind": "复合",
          "sym": "y=f(g(x))",
          "gloss": "内层定域、外层定值；单调同增异减",
          "deep": {
            "algebra": [
              "令 t=g(x)，先标 t 的范围，再对 f(t) 讨论",
              "换元必须回代范围"
            ],
            "graph": [
              "内层值域映射到外层图象的对应区间"
            ],
            "pitfalls": [
              "不标内层值域就开始讨论外层",
              "同增异减用反"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1214"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:复合函数",
            "card:复合函数单调性",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-C03",
          "term": "多函数结合",
          "kind": "多函数",
          "sym": "f(x)=g(x)",
          "gloss": "比大小、方程根、恒成立；化同函数或构造差函数",
          "deep": {
            "algebra": [
              "化为同一函数用单调性；构造差函数；分离参数；分类讨论"
            ],
            "graph": [
              "两图象交点个数；上下位置关系"
            ],
            "pitfalls": [
              "比大小直接代值不判单调性",
              "分离参数漏验边界"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1339",
              "SX-C-1345",
              "SX-C-1344"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-C04",
          "term": "抽象函数",
          "kind": "综合",
          "sym": "f(x+y)=f(x)+f(y)",
          "gloss": "赋值与迭代：求值、判性质、解不等式",
          "deep": {
            "algebra": [
              "赋值（x=y=0、y=−x）、迭代（f(x+T)=f(x)）、构造具体函数验证"
            ],
            "graph": [
              "用满足条件的一个具体函数图象辅助猜结论（只用于选择填空）"
            ],
            "pitfalls": [
              "把特殊值带入当作普遍结论"
            ]
          },
          "level": "minor",
          "refs": {
            "cards": [],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card",
            "quiz"
          ]
        }
      ],
      "exam": [
        {
          "id": "SX-T-FX-Q01",
          "term": "单函数题",
          "form": "选择/填空/解答",
          "gloss": "只考一个函数：定义域、值域、单调、对称（含奇偶）、最值",
          "deep": {
            "steps": [
              "先写定义域",
              "按结构选方法（配方/换元/单调性/看对称）",
              "检查端点与取等条件"
            ],
            "algebra": [
              "解答题写步骤：设值、作差/配方、判号、结论"
            ],
            "graph": [
              "选择填空优先画图，看区间、交点、端点开闭"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-015",
              "SX-GN-003",
              "SX-C-1215",
              "SX-C-1216"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-Q02",
          "term": "复合函数题",
          "form": "选择/填空/解答",
          "gloss": "f(g(x)) 的定义域、值域、单调性、不等式",
          "deep": {
            "steps": [
              "拆内外层",
              "定内层范围",
              "同增异减判单调",
              "回代范围"
            ],
            "algebra": [
              "换元写清 t=g(x) 的范围，再讨论外层"
            ],
            "graph": [
              "内层值域映射到外层图象区间"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1214"
            ],
            "quiz": []
          },
          "gap": [
            "card:复合函数",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-Q03",
          "term": "多函数结合题",
          "form": "选择/填空/解答",
          "gloss": "两种以上函数同题：比大小、方程根、恒成立、参数范围",
          "deep": {
            "steps": [
              "识别各函数与公共单调性",
              "化同底/同结构",
              "画草图定交点",
              "必要时分离参数"
            ],
            "algebra": [
              "构造函数、分离参数、分类讨论，写完整步骤"
            ],
            "graph": [
              "画两图象看交点与上下位置"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1339",
              "SX-C-1345",
              "SX-C-1344"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-Q04",
          "term": "函数应用题",
          "form": "解答",
          "gloss": "实际背景列函数模型，再求最值",
          "deep": {
            "steps": [
              "设变量并写范围",
              "列解析式",
              "求最值",
              "回到实际情境作答"
            ],
            "algebra": [
              "写出解析式并注明定义域（实际意义范围）"
            ],
            "graph": [
              "用图象验证趋势与最值位置"
            ]
          },
          "level": "minor",
          "refs": {
            "cards": [
              "SX-C-1221"
            ],
            "quiz": []
          },
          "gap": [
            "figure",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-Q05",
          "term": "抽象函数题",
          "form": "选择/填空/解答",
          "gloss": "给关系式求值、判性质、解不等式",
          "deep": {
            "steps": [
              "赋值找 f(0)/f(1)",
              "判对称（奇偶）/单调",
              "不等式化到同一函数",
              "写结论"
            ],
            "algebra": [
              "赋值迭代、构造具体函数辅助验证"
            ],
            "graph": [
              "用具体替代函数草图猜结论，再代数证明"
            ]
          },
          "level": "minor",
          "refs": {
            "cards": [],
            "quiz": []
          },
          "gap": [
            "card",
            "quiz"
          ]
        }
      ],
      "methods": [
        {
          "id": "SX-T-FX-M01",
          "term": "构造函数",
          "gloss": "比较大小、证不等式、恒成立",
          "steps": [
            "移项使一边为 0",
            "设 g(x) 为新函数",
            "判 g(x) 单调或最值",
            "回到原结论"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card",
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M02",
          "term": "换元",
          "gloss": "复合函数、根式/分式复杂、可化二次",
          "steps": [
            "设 t=内层",
            "先标 t 的范围",
            "写成 t 的函数",
            "解完回代"
          ],
          "refs": {
            "cards": [
              "SX-C-1214"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card:换元法",
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M03",
          "term": "配凑/配方",
          "gloss": "二次函数、基本不等式",
          "steps": [
            "配成完全平方",
            "定顶点/取等条件",
            "查定义域"
          ],
          "refs": {
            "cards": [
              "SX-C-1219"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "methodRef"
          ]
        },
        {
          "id": "SX-T-FX-M04",
          "term": "分离参数",
          "gloss": "含参恒成立、有解、零点个数",
          "steps": [
            "参数单独放一边",
            "求另一边值域或最值",
            "定范围并验边界"
          ],
          "refs": {
            "cards": [
              "SX-C-1345"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card:分离参数",
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M05",
          "term": "分类讨论",
          "gloss": "参数在底数、区间、绝对值、分段点",
          "steps": [
            "找分类点",
            "逐类求解",
            "合并结论"
          ],
          "refs": {
            "cards": [
              "SX-C-1344"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M06",
          "term": "数形结合",
          "gloss": "选择填空优先：交点、零点、比大小",
          "steps": [
            "化为两函数",
            "画草图",
            "看交点与相对位置",
            "必要时代数验证"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card",
            "methodRef",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-M07",
          "term": "待定系数",
          "gloss": "已知函数类型求解析式",
          "steps": [
            "设一般式",
            "代入条件列方程",
            "解系数"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card",
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M08",
          "term": "赋值/特殊值",
          "gloss": "抽象函数、选择题排除",
          "steps": [
            "取 0、1、−x 等特殊值",
            "得必要条件",
            "再验充分性"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card",
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M09",
          "term": "迭代",
          "gloss": "抽象函数周期、递推式",
          "steps": [
            "写前几项/前几步",
            "找 f(x+T)=f(x) 的 T",
            "化到一个周期内计算"
          ],
          "refs": {
            "cards": [
              "SX-C-1259"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "card:迭代",
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-M10",
          "term": "图象变换点代换",
          "gloss": "用关键点代换验证平移、伸缩、对称与翻折",
          "steps": [
            "抓关键点",
            "写对应点",
            "连点验证",
            "判零点/参数"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "KP-20261221-SX-01"
            ],
            "quiz": [],
            "method": "MS-20261221-SX-01"
          },
          "deep": {
            "detail": "对 x 左加右减、对 y 上加下减；横向伸缩倍率取倒数。",
            "pitfalls": [
              "f(x+a) 平移方向记反",
              "横向伸缩倍率写成 a"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "graph",
          "mode": "看图",
          "why": "画函数图象，看单调、对称（含奇偶）、零点与图象变换",
          "at": [
            "SX-T-FX-D03",
            "SX-T-FX-D05",
            "SX-T-FX-D08",
            "SX-T-FX-D09",
            "SX-T-FX-C01"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "函数值、区间端点与参数试算",
          "at": [
            "SX-T-FX-D01",
            "SX-T-FX-D02",
            "SX-T-FX-D07"
          ]
        },
        {
          "tool": "formula",
          "mode": "变形",
          "why": "指对幂恒等变形与比较大小",
          "at": [
            "SX-T-FX-E04",
            "SX-T-FX-E05",
            "SX-T-FX-E06",
            "SX-T-FX-C03"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "解答题步骤草稿与思路核对",
          "at": [
            "SX-T-FX-Q01",
            "SX-T-FX-Q02",
            "SX-T-FX-Q03",
            "SX-T-FX-M01",
            "SX-T-FX-M02",
            "SX-T-FX-M05"
          ]
        }
      ],
      "chain": [
        "认函数类型（一次/二次/幂/指/对/分段…）",
        "先定定义域",
        "逐项过性质（值域·单调·对称·周期·最值·零点·图象）",
        "看综合：变换/复合/多函数/抽象",
        "选角度（代数写步骤·图像看选填）与方法",
        "验边界与取等，写结论"
      ],
      "revision": 5,
      "updated": "2026-12-21",
      "openSlots": [
        {
          "id": "SX-T-FX-S01",
          "kind": "card",
          "name": "一般对称性（轴对称与中心对称）",
          "at": [
            "SX-T-FX-D05"
          ],
          "status": "open",
          "accept": "补一般对称性卡并填 refs.cards；对称性 gap 去掉 card:一般对称性"
        },
        {
          "id": "SX-T-FX-S02",
          "kind": "card",
          "name": "复合函数与同增异减",
          "at": [
            "SX-T-FX-C02",
            "SX-T-FX-D03"
          ],
          "status": "open",
          "accept": "补复合函数定义域传递与同增异减卡"
        },
        {
          "id": "SX-T-FX-S03",
          "kind": "card",
          "name": "函数图象变换",
          "at": [
            "SX-T-FX-C01"
          ],
          "status": "filled",
          "accept": "补平移/伸缩/对称/翻折卡，挂到综合与图象特征"
        },
        {
          "id": "SX-T-FX-S04",
          "kind": "figure",
          "name": "基本函数图象与变换示意",
          "at": [
            "SX-T-FX-D09",
            "SX-T-FX-C01"
          ],
          "status": "open",
          "accept": "每类基本函数图象与变换前后对照图，图注由资源线负责"
        }
      ]
    },
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "SX-T-SJ",
      "subject": "SX",
      "title": "三角函数与解三角形专题",
      "archetype": "object-dossier",
      "face": "term-zh",
      "volume": "必修一 + 必修二",
      "boardIds": [
        "SX-B04"
      ],
      "chapterIds": [
        "SX-C5"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第二批复核调整：由原「三角与向量」拆出三角部分）：对象档案；face=term-zh；只引用 SX-B04 既有卡；隔离题库不挂题。",
      "summary": "三角函数 = 单位圆上的角与周期现象：角变带动点转，投影成正弦/余弦/正切，图象与恒等变换都是同一圆周转动的不同写法；解三角形是把边角关系化回三角函数。 三角函数与解三角形 = 角与弧度 × 单位圆定义 × 图象性质 × 恒等变换 × 边角互化：把周期现象写成函数，把三角形边角关系化回三角函数。",
      "revision": 4,
      "updated": "2026-12-18",
      "chain": [
        "角化弧度（象限/终边/弧长）",
        "定义与单位圆（sin/cos/tan）",
        "图象与性质（周期/单调/对称）",
        "恒等变换（和差倍半/辅助角）",
        "解三角形（正余弦定理/面积）"
      ],
      "dimensions": [
        {
          "id": "SX-T-SJ-D01",
          "term": "任意角与弧度",
          "sym": "α rad = l/r",
          "gloss": "角可以负、可以超过 360°；弧度把角与弧长半径之比对应",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-069",
              "SX-GN-078",
              "SX-GN-081",
              "SX-GN-082",
              "SX-C-1247",
              "SX-C-1248",
              "SX-C-1249",
              "SX-C-1250",
              "SX-C-1251"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "任意角由始边旋转到终边形成；弧度制用弧长与半径之比度量角，换算 π rad = 180°。",
            "pitfalls": [
              "终边相同角漏写 k·360°",
              "扇形面积公式与弧长公式混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-D02",
          "term": "三角函数定义",
          "sym": "sin α = y/r, cos α = x/r, tan α = y/x",
          "gloss": "单位圆上终边点坐标就是 cos 与 sin",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-067",
              "SX-GN-068",
              "SX-GN-074",
              "SX-GN-072",
              "SX-C-1255",
              "SX-C-1256"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "在单位圆上，角的终边与圆交点 (x,y) 满足 cosα=x, sinα=y；同角基本关系与诱导公式由此推出。",
            "pitfalls": [
              "忽略象限符号",
              "诱导公式符号判断错"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-D03",
          "term": "图象与变换",
          "sym": "y = A sin(ωx + φ) + k",
          "gloss": "振幅、周期、初相决定正弦型图象的伸缩平移",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-063",
              "SX-GN-066",
              "SX-GN-070",
              "SX-GN-076",
              "SX-GN-077",
              "SX-C-1252",
              "SX-C-1253",
              "SX-C-1254",
              "SX-C-1258",
              "SX-C-1260",
              "SX-C-1261"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "五点法作图；由 y=sin x 经平移、伸缩得到 y=A sin(ωx+φ)，注意平移量是 φ/ω。",
            "pitfalls": [
              "先伸缩后平移平移量算错",
              "初相与平移方向搞反"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-D04",
          "term": "周期",
          "sym": "T = 2π/|ω|（正余弦）",
          "gloss": "函数值随自变量周期重复",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-083",
              "SX-C-1259"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "正弦余弦最小正周期 2π，正切 π；y=A sin(ωx+φ) 的周期由 ω 决定。",
            "pitfalls": [
              "把周期与频率混用",
              "正切周期写成 2π"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-D05",
          "term": "单调与对称",
          "sym": "递增/递减区间 · 对称轴 x = kπ ± π/2 · 对称中心 (kπ, 0)（以 sin 为例）",
          "gloss": "奇偶性是对称性的特例：对称中心在原点成奇函数，对称轴为 y 轴成偶函数",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-064",
              "SX-GN-072",
              "SX-C-1258"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "正弦曲线轴对称且中心对称；余弦曲线轴对称；正切曲线只有中心对称。奇偶性要回到对称中心/对称轴是否过原点或 y 轴判断。",
            "pitfalls": [
              "把奇偶性当独立性质另起一套",
              "单调区间漏写 k∈Z"
            ]
          },
          "gap": [
            "quiz",
            "card:三角函数对称性与奇偶性特例"
          ]
        },
        {
          "id": "SX-T-SJ-D06",
          "term": "恒等变换",
          "sym": "sin(α±β), cos(α±β), tan(α±β), sin 2α, cos 2α, a sin x + b cos x",
          "gloss": "把复杂角化成已知角的和差倍半，辅助角合并同名",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-080",
              "SX-GN-084",
              "SX-GN-087",
              "SX-C-1262",
              "SX-C-1263",
              "SX-C-1264",
              "SX-C-1265",
              "SX-C-1266"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "两角和差、二倍角、半角、辅助角公式；核心是配角与降幂。",
            "pitfalls": [
              "符号记错",
              "辅助角 φ 象限判断错"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-D07",
          "term": "最值与值域",
          "sym": "A sin(ωx+φ) ∈ [-A, A]",
          "gloss": "先化成一个三角函数再求区间最值",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1265",
              "SX-C-1266",
              "SX-C-1252"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "把式子化为 A sin(ωx+φ)+k，结合给定区间求 ωx+φ 范围再取最值。",
            "pitfalls": [
              "忽略定义域对角的限制",
              "区间端点开闭漏判"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-D08",
          "term": "解三角形",
          "sym": "a/sin A = b/sin B = c/sin C = 2R · c² = a² + b² - 2ab cos C · S = ½ab sin C",
          "gloss": "正弦定理管边角对应，余弦定理管两边夹角与第三边，面积公式配合",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1278",
              "SX-C-1279",
              "SX-C-1280",
              "SX-C-1281"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "已知两角一边或两边对角用正弦定理；已知两边夹角或三边用余弦定理；面积用 ½ab sin C 或海伦/分割。",
            "pitfalls": [
              "正弦定理求角出现两解漏判",
              "余弦定理符号写反"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "entities": [
        {
          "id": "SX-T-SJ-E01",
          "term": "任意角与弧度制",
          "role": "对象",
          "sym": "α, rad, l = |α|r, S = ½lr",
          "gloss": "任意角、象限角、终边相同角与弧度制换算",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1247",
              "SX-C-1248",
              "SX-C-1249",
              "SX-C-1250",
              "SX-C-1251",
              "SX-GN-069"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-SJ-D01",
              "line": "任意角、象限角、终边相同角",
              "refs": {
                "cards": [
                  "SX-C-1248",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D02",
              "line": "终边点坐标给出 sin/cos",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D03",
              "line": "弧度角在单位圆上对应点变换",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D04",
              "line": "终边相同角相差 2kπ",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D05",
              "line": "象限符号与对称角",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D06",
              "line": "诱导公式把任意角化锐角",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D07",
              "line": "弧度制下看扇形与最值",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D08",
              "line": "三角形内角先化弧度",
              "refs": {
                "cards": [
                  "SX-C-1247",
                  "SX-C-1248",
                  "SX-C-1249",
                  "SX-C-1250",
                  "SX-C-1251",
                  "SX-GN-069"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "任意角与弧度制把角放到坐标与单位圆上，终边相同角相差 2kπ，弧长与扇形面积用弧度。",
            "pitfalls": [
              "角度弧度混用",
              "终边相同角漏写 2kπ"
            ],
            "steps": [
              "看「任意角与弧度」：任意角、象限角、终边相同角",
              "看「三角函数定义」：终边点坐标给出 sin/cos",
              "看「图象与变换」：弧度角在单位圆上对应点变换"
            ]
          }
        },
        {
          "id": "SX-T-SJ-E02",
          "term": "三角函数（正弦/余弦/正切）",
          "role": "对象",
          "sym": "sin, cos, tan",
          "gloss": "单位圆定义、图象与基本性质",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-064",
              "SX-GN-072",
              "SX-GN-074",
              "SX-C-1252",
              "SX-C-1253",
              "SX-C-1254"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-SJ-D01",
              "line": "正弦余弦定义域 R，正切 x≠kπ+π/2",
              "refs": {
                "cards": [
                  "SX-GN-064",
                  "SX-GN-072",
                  "SX-GN-074",
                  "SX-C-1252",
                  "SX-C-1253",
                  "SX-C-1254"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D02",
              "line": "单位圆交点坐标定义",
              "refs": {
                "cards": [
                  "SX-GN-067",
                  "SX-C-1256"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D03",
              "line": "正弦、余弦、正切图象",
              "refs": {
                "cards": [
                  "SX-GN-064",
                  "SX-GN-072",
                  "SX-GN-074",
                  "SX-C-1252",
                  "SX-C-1253",
                  "SX-C-1254"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D04",
              "line": "正余弦周期 2π，正切周期 π",
              "refs": {
                "cards": [
                  "SX-GN-064",
                  "SX-GN-072",
                  "SX-GN-074",
                  "SX-C-1252",
                  "SX-C-1253",
                  "SX-C-1254"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D05",
              "line": "单调区间、对称轴与对称中心",
              "refs": {
                "cards": [
                  "SX-C-1254",
                  "SX-GN-064"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D06",
              "line": "同角基本关系与诱导公式",
              "refs": {
                "cards": [
                  "SX-GN-064",
                  "SX-GN-072",
                  "SX-GN-074",
                  "SX-C-1252",
                  "SX-C-1253",
                  "SX-C-1254"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D07",
              "line": "正弦余弦值域 [-1,1]，正切 R",
              "refs": {
                "cards": [
                  "SX-GN-064",
                  "SX-GN-072",
                  "SX-GN-074",
                  "SX-C-1252",
                  "SX-C-1253",
                  "SX-C-1254"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D08",
              "line": "由 sin/cos 值求角或边",
              "refs": {
                "cards": [
                  "SX-GN-064",
                  "SX-GN-072",
                  "SX-GN-074",
                  "SX-C-1252",
                  "SX-C-1253",
                  "SX-C-1254"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "三角函数由单位圆定义，图象与性质围绕周期、单调、对称、最值展开。",
            "pitfalls": [
              "忽略正切定义域",
              "正弦余弦对称轴与单调区间混淆"
            ],
            "steps": [
              "看「任意角与弧度」：正弦余弦定义域 R，正切 x≠kπ+π/2",
              "看「三角函数定义」：单位圆交点坐标定义",
              "看「图象与变换」：正弦、余弦、正切图象"
            ]
          }
        },
        {
          "id": "SX-T-SJ-E03",
          "term": "三角恒等变换",
          "role": "对象",
          "sym": "两角和差·二倍角·辅助角",
          "gloss": "把陌生角化成已知角的运算体系",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-084",
              "SX-C-1262",
              "SX-C-1263",
              "SX-C-1265"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-SJ-D01",
              "line": "公式中的角可为任意角",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D02",
              "line": "和差角公式由单位圆推导",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D03",
              "line": "辅助角化成单一正弦型",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D04",
              "line": "辅助角后周期由 ω 定",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D05",
              "line": "化简后看单调与对称区间",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D06",
              "line": "和差、倍角、半角、辅助角",
              "refs": {
                "cards": [
                  "SX-C-1262",
                  "SX-C-1265",
                  "SX-C-1266"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D07",
              "line": "化简后求区间最值",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D08",
              "line": "和差角用于三角形求角",
              "refs": {
                "cards": [
                  "SX-GN-084",
                  "SX-C-1262",
                  "SX-C-1263",
                  "SX-C-1265"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "三角恒等变换用和差角、倍角、辅助角把复杂式子化为同名同角或单一正弦型。",
            "pitfalls": [
              "辅助角公式符号错",
              "角的范围限制漏用"
            ],
            "steps": [
              "看「任意角与弧度」：公式中的角可为任意角",
              "看「三角函数定义」：和差角公式由单位圆推导",
              "看「图象与变换」：辅助角化成单一正弦型"
            ]
          }
        },
        {
          "id": "SX-T-SJ-E04",
          "term": "解三角形",
          "role": "对象",
          "sym": "正弦定理·余弦定理·面积公式",
          "gloss": "把三角形边角关系化为三角函数方程",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1278",
              "SX-C-1279",
              "SX-C-1280",
              "SX-C-1281"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-SJ-D01",
              "line": "角为三角形内角，范围 (0,π)",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D02",
              "line": "边角对应 sin/cos",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D03",
              "line": "画三角形图标边角",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D04",
              "line": "解三角形不单独考周期，常回到三角型函数",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D05",
              "line": "三角形内角范围内看单调对称",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D06",
              "line": "用和差角求角",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D07",
              "line": "面积与周长最值",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279",
                  "SX-C-1280",
                  "SX-C-1281"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D08",
              "line": "正弦、余弦定理与面积公式",
              "refs": {
                "cards": [
                  "SX-C-1278",
                  "SX-C-1279"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "解三角形用正弦定理、余弦定理与面积公式做边角互化，注意两解与角范围。",
            "pitfalls": [
              "已知两边及一边对角漏两解",
              "边角互化后忘掉三角形内角范围"
            ],
            "steps": [
              "看「任意角与弧度」：角为三角形内角，范围 (0,π)",
              "看「三角函数定义」：边角对应 sin/cos",
              "看「图象与变换」：画三角形图标边角"
            ]
          }
        },
        {
          "id": "SX-T-SJ-E05",
          "term": "正弦型函数",
          "role": "模型函数",
          "sym": "y = A sin(ωx + φ) + k",
          "gloss": "由振幅、周期、初相描述的周期模型",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-076",
              "SX-C-1252",
              "SX-C-1259",
              "SX-C-1260",
              "SX-C-1261"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-SJ-D01",
              "line": "ωx+φ 视为任意角",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D02",
              "line": "由定义读出振幅与相位",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D03",
              "line": "A、ω、φ 决定图象伸缩平移",
              "refs": {
                "cards": [
                  "SX-C-1252",
                  "SX-GN-063"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D04",
              "line": "T=2π/|ω|",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D05",
              "line": "整体代换求单调与对称",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D06",
              "line": "辅助角化成此形式",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D07",
              "line": "由 ωx+φ 范围求最值",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-SJ-D08",
              "line": "边角互化后求三角形",
              "refs": {
                "cards": [
                  "SX-GN-076",
                  "SX-C-1252",
                  "SX-C-1259",
                  "SX-C-1260",
                  "SX-C-1261"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "card:图象变换（平移伸缩）示意",
            "quiz"
          ],
          "deep": {
            "detail": "正弦型函数 y=Asin(ωx+φ) 由 A、ω、φ 决定图象变换与性质。",
            "pitfalls": [
              "平移量误写成 φ",
              "ω 为负时求单调区间未处理"
            ],
            "steps": [
              "看「任意角与弧度」：ωx+φ 视为任意角",
              "看「三角函数定义」：由定义读出振幅与相位",
              "看「图象与变换」：A、ω、φ 决定图象伸缩平移"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "SX-T-SJ-C01",
          "term": "图象变换与参数求解",
          "kind": "综合",
          "gloss": "由图象或性质反求 A、ω、φ，或由参数写变换",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1252",
              "SX-C-1259",
              "SX-C-1260",
              "SX-GN-063",
              "SX-GN-066"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "由最值定 A",
              "由周期定 ω",
              "由特殊点定 φ",
              "写解析式并验"
            ],
            "detail": "由图象或性质反求 A、ω、φ，或由参数写变换。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "card:图象变换（平移伸缩）示意",
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-C02",
          "term": "恒等变换与给值求值",
          "kind": "综合",
          "gloss": "给一个角或式的值，求另一个角或式的值",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1262",
              "SX-C-1263",
              "SX-C-1265",
              "SX-C-1266"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看角的关系",
              "选公式配角",
              "化到已知角",
              "验象限符号"
            ],
            "detail": "给一个角或式的值，求另一个角或式的值。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-C03",
          "term": "三角与解三角形综合",
          "kind": "综合",
          "gloss": "解三角形与面积、最值、边角互化结合",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1278",
              "SX-C-1279",
              "SX-C-1280",
              "SX-C-1281"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "定已知",
              "选定理",
              "化边或化角",
              "求范围/最值"
            ],
            "detail": "解三角形与面积、最值、边角互化结合。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "exam": [
        {
          "id": "SX-T-SJ-Q01",
          "term": "三角求值化简题",
          "form": "选择/填空",
          "gloss": "给角或式求值、化简、证明",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1262",
              "SX-C-1265",
              "SX-C-1266"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看角关系",
              "选公式",
              "化简求值"
            ],
            "detail": "给角或式求值、化简、证明。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-Q02",
          "term": "图象与性质题",
          "form": "选择/填空",
          "gloss": "读图求参数、周期、单调区间、对称轴或最值",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1252",
              "SX-C-1258",
              "SX-C-1259"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "读振幅周期",
              "定初相",
              "写性质区间"
            ],
            "detail": "读图求参数、周期、单调区间、对称轴或最值。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-Q03",
          "term": "解三角形解答题",
          "form": "解答",
          "gloss": "已知边角求边、角、面积或证明",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1278",
              "SX-C-1279",
              "SX-C-1280"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "画图标注",
              "选正余弦定理",
              "化边或化角",
              "检验解"
            ],
            "detail": "已知边角求边、角、面积或证明。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-Q04",
          "term": "三角与解三角形综合题",
          "form": "解答",
          "gloss": "与最值、范围、面积结合的综合",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1279",
              "SX-C-1280",
              "SX-C-1265"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "边角互化",
              "构造函数/不等式",
              "求范围最值",
              "回答实际含义"
            ],
            "detail": "与最值、范围、面积结合的综合。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "methods": [
        {
          "id": "SX-T-SJ-M01",
          "term": "单位圆与图象法",
          "gloss": "用单位圆看符号与夹角，用图象看单调最值与交点",
          "steps": [
            "画单位圆或图象",
            "标关键点与范围",
            "读符号/单调/交点",
            "写结论并验"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-067",
              "SX-C-1255",
              "SX-C-1258"
            ],
            "quiz": [],
            "method": "sx-m-04"
          },
          "deep": {
            "detail": "数与形互相翻译，选填尤其高效。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-M02",
          "term": "整体代换法",
          "gloss": "令 t = ωx + φ，把复合角问题化成基本三角函数问题",
          "steps": [
            "设 t",
            "求 t 范围",
            "按 t 研究性质",
            "回代 x"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1252",
              "SX-C-1258"
            ],
            "quiz": [],
            "method": "sx-m-01"
          },
          "deep": {
            "detail": "整体代换避免直接处理复合角导致范围错误。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-M03",
          "term": "配凑角法",
          "gloss": "把未知角写成已知角的和差倍半",
          "steps": [
            "找已知角",
            "把目标角配成组合",
            "套和差倍角公式",
            "化简求值"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1262",
              "SX-C-1263",
              "SX-C-1265"
            ],
            "quiz": [],
            "method": "sx-m-02"
          },
          "deep": {
            "detail": "配角的关键是观察系数关系与特殊角。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-M04",
          "term": "待定系数法求解析式",
          "gloss": "由最值、周期、特殊点列方程求 A、ω、φ",
          "steps": [
            "由最值定 A/k",
            "由周期定 ω",
            "代特殊点定 φ",
            "检验区间"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1252",
              "SX-GN-066",
              "SX-GN-070"
            ],
            "quiz": [],
            "method": "sx-m-03"
          },
          "deep": {
            "detail": "待定系数把图象信息翻译成参数方程。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-SJ-M05",
          "term": "边角互化",
          "gloss": "用正弦定理化边为角或化角为边，选齐次或平方和结构",
          "steps": [
            "看结构",
            "选化边或化角",
            "代入定理",
            "解方程验解"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1278",
              "SX-C-1279"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "齐次式优先化角，含平方和优先化边后用余弦定理。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "graph",
          "mode": "看图",
          "why": "三角函数图象与变换可视化",
          "at": [
            "SX-T-SJ-D03",
            "SX-T-SJ-D04",
            "SX-T-SJ-D05",
            "SX-T-SJ-Q02",
            "SX-T-SJ-C01"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "求值与解三角形验算",
          "at": [
            "SX-T-SJ-D07",
            "SX-T-SJ-Q01",
            "SX-T-SJ-Q03"
          ]
        },
        {
          "tool": "formula",
          "mode": "变形",
          "why": "恒等变换与定理公式查阅",
          "at": [
            "SX-T-SJ-D06",
            "SX-T-SJ-D08",
            "SX-T-SJ-M03",
            "SX-T-SJ-M04"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "综合题步骤草稿与边角互化",
          "at": [
            "SX-T-SJ-Q03",
            "SX-T-SJ-Q04",
            "SX-T-SJ-M02",
            "SX-T-SJ-M05"
          ]
        }
      ],
      "openSlots": [
        {
          "id": "SX-T-SJ-S01",
          "kind": "card",
          "name": "三角函数性质对照小表",
          "at": [
            "SX-T-SJ-D03",
            "SX-T-SJ-D04",
            "SX-T-SJ-D05"
          ],
          "status": "open",
          "accept": "补正弦/余弦/正切性质小表卡（同构可比才用表）"
        },
        {
          "id": "SX-T-SJ-S02",
          "kind": "figure",
          "name": "三角函数图象变换示意",
          "at": [
            "SX-T-SJ-D03",
            "SX-T-SJ-C01"
          ],
          "status": "open",
          "accept": "补平移伸缩变换图，标平移量"
        },
        {
          "id": "SX-T-SJ-S03",
          "kind": "card",
          "name": "解三角形边角互化题型",
          "at": [
            "SX-T-SJ-D08",
            "SX-T-SJ-Q03",
            "SX-T-SJ-M05"
          ],
          "status": "open",
          "accept": "补化边/化角选择与两解判断卡"
        },
        {
          "id": "SX-T-SJ-S04",
          "kind": "card",
          "name": "三角恒等变换公式变形卡",
          "at": [
            "SX-T-SJ-D06",
            "SX-T-SJ-M03"
          ],
          "status": "open",
          "accept": "补和差化积/升幂降幂/辅助角变形卡"
        },
        {
          "id": "SX-T-SJ-S05",
          "kind": "figure",
          "name": "单位圆与三角函数线示意",
          "at": [
            "SX-T-SJ-D02"
          ],
          "status": "open",
          "accept": "补单位圆坐标与符号图"
        }
      ]
    },
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "SX-T-XL",
      "subject": "SX",
      "title": "平面向量专题",
      "archetype": "object-dossier",
      "face": "term-zh",
      "volume": "必修二",
      "boardIds": [
        "SX-B04"
      ],
      "chapterIds": [],
      "status": "active",
      "note": "2026-12-17 分线设计（第二批复核调整：由原「三角与向量」拆出向量部分）：对象档案；face=term-zh；只引用 SX-B04 既有卡；隔离题库不挂题。",
      "summary": "平面向量 = 有方向的量：线性运算保方向结构，数量积把方向关系化成数，坐标化后所有几何关系都能变成代数运算。 平面向量 = 向量概念 × 线性运算 × 数量积 × 坐标表示 × 几何与物理应用：既有方向又有大小，用基底或坐标把几何关系化为代数运算。",
      "revision": 4,
      "updated": "2026-12-18",
      "chain": [
        "定义向量（模/方向/共线）",
        "线性运算（加减/数乘/法则）",
        "数量积（夹角/投影/垂直）",
        "坐标化（建系或选基底）",
        "解几何物理问题（平行/长度/功）"
      ],
      "dimensions": [
        {
          "id": "SX-T-XL-D01",
          "term": "向量概念与表示",
          "sym": "|a| · direction · 0 · e",
          "gloss": "有大小有方向的量；零向量、单位向量、相等向量、共线向量",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-110",
              "SX-GN-112",
              "SX-GN-113",
              "SX-GN-163",
              "SX-GN-164",
              "SX-GN-180",
              "SX-C-1267",
              "SX-C-1269"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "向量由大小和方向共同确定；共线向量即平行向量，方向相同或相反；零向量方向任意。",
            "pitfalls": [
              "把向量当标量比较大小",
              "忽略零向量的特殊性"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-D02",
          "term": "线性运算",
          "sym": "a + b · a - b · λa",
          "gloss": "三角形/平行四边形法则，数乘改变长度与方向",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-105",
              "SX-GN-106",
              "SX-GN-109",
              "SX-GN-165",
              "SX-GN-166",
              "SX-C-1270",
              "SX-C-1272"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "加法首尾相接或平行四边形；减法共起点连终点；数乘 λ>0 同向、λ<0 反向。",
            "pitfalls": [
              "减法方向写反",
              "数乘符号漏判"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-D03",
          "term": "数量积",
          "sym": "a·b = |a||b|cos θ",
          "gloss": "数量积把夹角与投影化成一个数；垂直等价于数量积为零",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-085",
              "SX-GN-086",
              "SX-GN-162",
              "SX-GN-171",
              "SX-GN-176",
              "SX-C-1274",
              "SX-C-1275",
              "SX-C-1276",
              "SX-C-1277"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "a·b=|a||b|cosθ；投影 |a|cosθ；垂直 a·b=0；注意夹角范围 [0,π]。",
            "pitfalls": [
              "数量积写成向量",
              "夹角为钝角漏掉共线反向"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-D04",
          "term": "坐标表示",
          "sym": "a = (x, y) · a·b = x₁x₂ + y₁y₂",
          "gloss": "正交分解与坐标运算，把向量问题代数化",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-107",
              "SX-GN-108",
              "SX-GN-168",
              "SX-GN-169",
              "SX-GN-170",
              "SX-GN-175",
              "SX-C-1272",
              "SX-C-1273"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "基底表示 a=x e₁+y e₂；坐标下加减数乘逐坐标算，数量积对应乘加，平行 x₁y₂=x₂y₁，垂直 x₁x₂+y₁y₂=0。",
            "pitfalls": [
              "平行与垂直坐标条件记反",
              "坐标运算漏负号"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-D05",
          "term": "几何应用",
          "sym": "parallel / perpendicular / length / angle",
          "gloss": "用向量证平行垂直、求长度夹角与距离",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1277",
              "SX-C-1279",
              "SX-GN-172",
              "SX-GN-173"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "几何关系翻译成向量关系：平行共线、垂直数量积零、长度模、夹角余弦。",
            "pitfalls": [
              "把向量夹角当三角形内角忽略方向",
              "建系后坐标写错"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-D06",
          "term": "物理与三角联系",
          "sym": "W = F·s, projection",
          "gloss": "位移、力、功等物理量用向量表示；与三角函数坐标联动",
          "level": "minor",
          "refs": {
            "cards": [
              "SX-GN-085",
              "SX-GN-104",
              "SX-GN-086",
              "SX-C-1275"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "功是力与位移的数量积；物理中的向量方向决定正负。",
            "pitfalls": [
              "功漏 cosθ",
              "位移大小与路程混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "entities": [
        {
          "id": "SX-T-XL-E01",
          "term": "向量概念与表示",
          "role": "对象",
          "sym": "a, |a|, 0, e",
          "gloss": "模、方向、零向量、单位向量、相等/共线",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1267",
              "SX-C-1269",
              "SX-GN-163",
              "SX-GN-164",
              "SX-GN-180"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-XL-D01",
              "line": "模、方向、零向量、单位向量",
              "refs": {
                "cards": [
                  "SX-C-1267",
                  "SX-C-1270"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D02",
              "line": "零向量与任意向量共线",
              "refs": {
                "cards": [
                  "SX-C-1267",
                  "SX-C-1269",
                  "SX-GN-163",
                  "SX-GN-164",
                  "SX-GN-180"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D03",
              "line": "数量积用模与夹角定义",
              "refs": {
                "cards": [
                  "SX-C-1267",
                  "SX-C-1269",
                  "SX-GN-163",
                  "SX-GN-164",
                  "SX-GN-180"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D04",
              "line": "起点在原点的向量坐标",
              "refs": {
                "cards": [
                  "SX-C-1267",
                  "SX-C-1269",
                  "SX-GN-163",
                  "SX-GN-164",
                  "SX-GN-180"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D05",
              "line": "共线等价于平行",
              "refs": {
                "cards": [
                  "SX-C-1267",
                  "SX-C-1269",
                  "SX-GN-163",
                  "SX-GN-164",
                  "SX-GN-180"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D06",
              "line": "位移、力都可用向量表示",
              "refs": {
                "cards": [
                  "SX-C-1267",
                  "SX-C-1269",
                  "SX-GN-163",
                  "SX-GN-164",
                  "SX-GN-180"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "向量有大小和方向，零向量、单位向量、共线向量与相等向量是基础概念。",
            "pitfalls": [
              "零向量方向任意误判错误",
              "共线向量与相等向量混淆"
            ],
            "steps": [
              "看「向量概念与表示」：模、方向、零向量、单位向量",
              "看「线性运算」：零向量与任意向量共线",
              "看「数量积」：数量积用模与夹角定义"
            ]
          }
        },
        {
          "id": "SX-T-XL-E02",
          "term": "线性运算",
          "role": "对象",
          "sym": "a ± b, λa",
          "gloss": "三角形/平行四边形法则与数乘",
          "level": "core",
          "refs": {
            "cards": [
              "SX-GN-105",
              "SX-GN-165",
              "SX-GN-166",
              "SX-C-1272"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-XL-D01",
              "line": "向量是线性运算的对象",
              "refs": {
                "cards": [
                  "SX-GN-105",
                  "SX-GN-165",
                  "SX-GN-166",
                  "SX-C-1272"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D02",
              "line": "三角形与平行四边形法则",
              "refs": {
                "cards": [
                  "SX-GN-165",
                  "SX-GN-166"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D03",
              "line": "数乘与数量积不同",
              "refs": {
                "cards": [
                  "SX-GN-105",
                  "SX-GN-165",
                  "SX-GN-166",
                  "SX-C-1272"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D04",
              "line": "坐标下加减与数乘逐坐标算",
              "refs": {
                "cards": [
                  "SX-GN-105",
                  "SX-GN-165",
                  "SX-GN-166",
                  "SX-C-1272"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D05",
              "line": "用线性运算表示几何向量",
              "refs": {
                "cards": [
                  "SX-GN-105",
                  "SX-GN-165",
                  "SX-GN-166",
                  "SX-C-1272"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D06",
              "line": "力与速度的合成",
              "refs": {
                "cards": [
                  "SX-GN-105",
                  "SX-GN-165",
                  "SX-GN-166",
                  "SX-C-1272"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "线性运算满足三角形与平行四边形法则，数乘改变长度与方向。",
            "pitfalls": [
              "向量减法方向画反",
              "数乘为负时方向未改"
            ],
            "steps": [
              "看「向量概念与表示」：向量是线性运算的对象",
              "看「线性运算」：三角形与平行四边形法则",
              "看「数量积」：数乘与数量积不同"
            ]
          }
        },
        {
          "id": "SX-T-XL-E03",
          "term": "数量积",
          "role": "对象",
          "sym": "a·b = |a||b|cos θ",
          "gloss": "夹角、投影、垂直与功",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1274",
              "SX-C-1275",
              "SX-C-1276",
              "SX-C-1277",
              "SX-GN-085",
              "SX-GN-086",
              "SX-GN-162",
              "SX-GN-171",
              "SX-GN-176"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-XL-D01",
              "line": "夹角由方向决定",
              "refs": {
                "cards": [
                  "SX-C-1274",
                  "SX-C-1275",
                  "SX-C-1276",
                  "SX-C-1277",
                  "SX-GN-085",
                  "SX-GN-086",
                  "SX-GN-162",
                  "SX-GN-171",
                  "SX-GN-176"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D02",
              "line": "数量积对加法满足分配律",
              "refs": {
                "cards": [
                  "SX-C-1274",
                  "SX-C-1275",
                  "SX-C-1276",
                  "SX-C-1277",
                  "SX-GN-085",
                  "SX-GN-086",
                  "SX-GN-162",
                  "SX-GN-171",
                  "SX-GN-176"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D03",
              "line": "a·b=|a||b|cosθ",
              "refs": {
                "cards": [
                  "SX-C-1277",
                  "SX-GN-086"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D04",
              "line": "坐标数量积=对应乘积之和",
              "refs": {
                "cards": [
                  "SX-C-1274",
                  "SX-C-1275",
                  "SX-C-1276",
                  "SX-C-1277",
                  "SX-GN-085",
                  "SX-GN-086",
                  "SX-GN-162",
                  "SX-GN-171",
                  "SX-GN-176"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D05",
              "line": "垂直⇔数量积为零；模平方求模",
              "refs": {
                "cards": [
                  "SX-C-1274",
                  "SX-C-1275",
                  "SX-C-1276",
                  "SX-C-1277",
                  "SX-GN-085",
                  "SX-GN-086",
                  "SX-GN-162",
                  "SX-GN-171",
                  "SX-GN-176"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D06",
              "line": "功 W=F·s",
              "refs": {
                "cards": [
                  "SX-C-1274",
                  "SX-C-1275",
                  "SX-C-1276",
                  "SX-C-1277",
                  "SX-GN-085",
                  "SX-GN-086",
                  "SX-GN-162",
                  "SX-GN-171",
                  "SX-GN-176"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "数量积 a·b=|a||b|cosθ，坐标式为对应乘积之和，可判垂直与求模。",
            "pitfalls": [
              "数量积与数乘混淆",
              "夹角为钝角漏排反向共线"
            ],
            "steps": [
              "看「向量概念与表示」：夹角由方向决定",
              "看「线性运算」：数量积对加法满足分配律",
              "看「数量积」：a·b=|a||b|cosθ"
            ]
          }
        },
        {
          "id": "SX-T-XL-E04",
          "term": "坐标表示",
          "role": "对象",
          "sym": "(x, y)",
          "gloss": "坐标运算与正交分解",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1273",
              "SX-GN-107",
              "SX-GN-108",
              "SX-GN-168"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-XL-D01",
              "line": "坐标表示向量",
              "refs": {
                "cards": [
                  "SX-C-1273",
                  "SX-GN-107",
                  "SX-GN-108",
                  "SX-GN-168"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D02",
              "line": "坐标线性运算",
              "refs": {
                "cards": [
                  "SX-C-1273",
                  "SX-GN-107",
                  "SX-GN-108",
                  "SX-GN-168"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D03",
              "line": "坐标数量积",
              "refs": {
                "cards": [
                  "SX-C-1273",
                  "SX-GN-107",
                  "SX-GN-108",
                  "SX-GN-168"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D04",
              "line": "正交分解与坐标运算",
              "refs": {
                "cards": [
                  "SX-C-1273",
                  "SX-C-1274"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D05",
              "line": "建系把几何关系代数化",
              "refs": {
                "cards": [
                  "SX-C-1273",
                  "SX-GN-107",
                  "SX-GN-108",
                  "SX-GN-168"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D06",
              "line": "力的正交分解",
              "refs": {
                "cards": [
                  "SX-C-1273",
                  "SX-GN-107",
                  "SX-GN-108",
                  "SX-GN-168"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "坐标表示把向量运算化为实数运算，建系与基底是两类主要路径。",
            "pitfalls": [
              "坐标运算符号错",
              "建系后点的坐标写错"
            ],
            "steps": [
              "看「向量概念与表示」：坐标表示向量",
              "看「线性运算」：坐标线性运算",
              "看「数量积」：坐标数量积"
            ]
          }
        },
        {
          "id": "SX-T-XL-E05",
          "term": "向量应用",
          "role": "对象",
          "sym": "geometry & physics",
          "gloss": "平行垂直、长度夹角、距离与物理应用",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1277",
              "SX-C-1279",
              "SX-GN-172",
              "SX-GN-173"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SX-T-XL-D01",
              "line": "用向量表示几何对象",
              "refs": {
                "cards": [
                  "SX-C-1277",
                  "SX-C-1279",
                  "SX-GN-172",
                  "SX-GN-173"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D02",
              "line": "线性运算合成几何关系",
              "refs": {
                "cards": [
                  "SX-C-1277",
                  "SX-C-1279",
                  "SX-GN-172",
                  "SX-GN-173"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D03",
              "line": "用数量积证垂直求夹角",
              "refs": {
                "cards": [
                  "SX-C-1277",
                  "SX-C-1279",
                  "SX-GN-172",
                  "SX-GN-173"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D04",
              "line": "坐标法解几何题",
              "refs": {
                "cards": [
                  "SX-C-1277",
                  "SX-C-1279",
                  "SX-GN-172",
                  "SX-GN-173"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D05",
              "line": "平行、垂直、长度、夹角",
              "refs": {
                "cards": [
                  "SX-C-1277"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SX-T-XL-D06",
              "line": "物理中的功与位移",
              "refs": {
                "cards": [
                  "SX-C-1277",
                  "SX-C-1279",
                  "SX-GN-172",
                  "SX-GN-173"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:向量与几何/物理综合卡"
          ],
          "deep": {
            "detail": "向量应用把几何/物理问题化为向量平行、垂直、长度与夹角。",
            "pitfalls": [
              "应用只写公式不解释几何意义",
              "物理中功的正负判断错"
            ],
            "steps": [
              "看「向量概念与表示」：用向量表示几何对象",
              "看「线性运算」：线性运算合成几何关系",
              "看「数量积」：用数量积证垂直求夹角"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "SX-T-XL-C01",
          "term": "基底法与坐标法选择",
          "kind": "综合",
          "gloss": "图形规则时建系用坐标，图形不规则时选基底",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1272",
              "SX-C-1273",
              "SX-GN-108"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看图形是否规则",
              "规则建系用坐标",
              "不规则选基底",
              "统一运算"
            ],
            "detail": "图形规则时建系用坐标，图形不规则时选基底。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "quiz",
            "card:基底法与坐标法例题"
          ]
        },
        {
          "id": "SX-T-XL-C02",
          "term": "向量与三角/几何综合",
          "kind": "综合",
          "gloss": "向量数量积与三角函数、几何图形结合",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1274",
              "SX-C-1275",
              "SX-C-1277"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "设向量/坐标",
              "列数量积或坐标式",
              "用三角或几何条件化简",
              "求值/范围"
            ],
            "detail": "向量数量积与三角函数、几何图形结合。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "exam": [
        {
          "id": "SX-T-XL-Q01",
          "term": "向量概念与线性运算题",
          "form": "选择/填空",
          "gloss": "判断向量关系、化简线性运算",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1267",
              "SX-GN-165",
              "SX-GN-166"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "画图",
              "用三角形法则",
              "化简"
            ],
            "detail": "判断向量关系、化简线性运算。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-Q02",
          "term": "数量积与夹角题",
          "form": "选择/填空",
          "gloss": "求数量积、夹角、模或投影",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1274",
              "SX-C-1275",
              "SX-C-1276"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "写数量积公式",
              "代模与夹角",
              "注意夹角范围",
              "求解"
            ],
            "detail": "求数量积、夹角、模或投影。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-Q03",
          "term": "坐标运算与平行垂直题",
          "form": "选择/填空",
          "gloss": "由坐标判断平行垂直、求参数",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1273",
              "SX-C-1277"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "写坐标",
              "列平行/垂直条件",
              "解方程",
              "验"
            ],
            "detail": "由坐标判断平行垂直、求参数。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-Q04",
          "term": "向量与几何综合题",
          "form": "解答",
          "gloss": "向量法证明或计算几何问题",
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1272",
              "SX-C-1274",
              "SX-C-1277",
              "SX-C-1279"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "建系或选基底",
              "表示目标向量",
              "列方程/不等式",
              "回到几何结论"
            ],
            "detail": "向量法证明或计算几何问题。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "methods": [
        {
          "id": "SX-T-XL-M01",
          "term": "坐标法",
          "gloss": "建立直角坐标系，把向量写成坐标再运算",
          "steps": [
            "建系",
            "写点与向量坐标",
            "列方程或不等式",
            "求解并还原"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1273",
              "SX-GN-169",
              "SX-GN-170"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "坐标法适合规则图形与求参数问题。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-M02",
          "term": "基底法",
          "gloss": "选两个不共线向量作基底，把目标向量表出",
          "steps": [
            "选基底",
            "表示目标向量",
            "用数量积展开",
            "解方程"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1272",
              "SX-GN-108",
              "SX-GN-168"
            ],
            "quiz": [],
            "method": "sx-m-03"
          },
          "deep": {
            "detail": "基底法适合图形不规则但已知长度夹角的问题。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-M03",
          "term": "数形结合法",
          "gloss": "画向量图看方向、夹角与投影",
          "steps": [
            "画图",
            "标已知量",
            "看图找关系",
            "验证计算"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1276",
              "SX-GN-086"
            ],
            "quiz": [],
            "method": "sx-m-04"
          },
          "deep": {
            "detail": "数形结合帮助判断投影符号与夹角钝锐。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-XL-M04",
          "term": "数量积转化法",
          "gloss": "把模、夹角、垂直统一化成数量积方程",
          "steps": [
            "平方化模",
            "数量积展开",
            "代入已知条件",
            "求解"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SX-C-1274",
              "SX-C-1277"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "模长平方 = 向量与自身数量积，是求模的通用入口。",
            "pitfalls": [
              "只记性质结论，不核对定义域/适用前提",
              "把相近对象的条件与范围混用"
            ]
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "graph",
          "mode": "看图",
          "why": "向量加减、投影与坐标几何示意",
          "at": [
            "SX-T-XL-D01",
            "SX-T-XL-D05",
            "SX-T-XL-Q01",
            "SX-T-XL-Q04"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "坐标与数量积验算",
          "at": [
            "SX-T-XL-D02",
            "SX-T-XL-D03",
            "SX-T-XL-Q02",
            "SX-T-XL-Q03"
          ]
        },
        {
          "tool": "formula",
          "mode": "变形",
          "why": "向量公式与坐标条件查阅",
          "at": [
            "SX-T-XL-D02",
            "SX-T-XL-D03",
            "SX-T-XL-D04",
            "SX-T-XL-M01"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "基底/坐标法与综合题草稿",
          "at": [
            "SX-T-XL-Q01",
            "SX-T-XL-Q02",
            "SX-T-XL-Q03",
            "SX-T-XL-Q04",
            "SX-T-XL-M01",
            "SX-T-XL-M02"
          ]
        }
      ],
      "openSlots": [
        {
          "id": "SX-T-XL-S01",
          "kind": "figure",
          "name": "向量线性运算几何图",
          "at": [
            "SX-T-XL-D02",
            "SX-T-XL-E02"
          ],
          "status": "open",
          "accept": "补三角形/平行四边形法则图"
        },
        {
          "id": "SX-T-XL-S02",
          "kind": "figure",
          "name": "数量积与投影示意",
          "at": [
            "SX-T-XL-D03",
            "SX-T-XL-E03"
          ],
          "status": "open",
          "accept": "补夹角、投影正负示意"
        },
        {
          "id": "SX-T-XL-S03",
          "kind": "card",
          "name": "基底法与坐标法例题",
          "at": [
            "SX-T-XL-M01",
            "SX-T-XL-M02",
            "SX-T-XL-C01"
          ],
          "status": "open",
          "accept": "补两种方法选择与例题卡"
        },
        {
          "id": "SX-T-XL-S04",
          "kind": "card",
          "name": "向量与几何物理综合卡",
          "at": [
            "SX-T-XL-E05",
            "SX-T-XL-Q04"
          ],
          "status": "open",
          "accept": "补向量证平行垂直、求模与物理应用卡"
        },
        {
          "id": "SX-T-XL-S05",
          "kind": "card",
          "name": "空间向量（选修层）",
          "at": [
            "SX-T-XL-D05",
            "SX-T-XL-E05"
          ],
          "status": "open",
          "accept": "选择性必修1 空间向量单独回填，不塞进平面向量"
        }
      ]
    }
  ]
};
