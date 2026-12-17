/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/SX */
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
      "revision": 1,
      "updated": "2026-12-17",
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
              "dim": "SX-T-FX-D09",
              "line": "过定点 (0,b)；k>0 增、k<0 减",
              "refs": {
                "cards": [],
                "quiz": []
              }
            }
          ],
          "gap": [
            "card",
            "quiz",
            "figure"
          ]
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
              "dim": "SX-T-FX-D07",
              "line": "顶点或区间端点取最值",
              "refs": {
                "cards": [
                  "SX-C-1219"
                ],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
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
            }
          ],
          "gap": [
            "card:二次函数性质专条",
            "figure"
          ]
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
          "cells": [],
          "gap": [
            "card",
            "quiz",
            "figure"
          ]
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
              "dim": "SX-T-FX-D09",
              "line": "过 (1,1)；α>0 过原点，α<0 以两轴为渐近线",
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
          ]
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
              "dim": "SX-T-FX-D09",
              "line": "过 (0,1)，x 轴为渐近线",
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
          ]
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
              "dim": "SX-T-FX-D09",
              "line": "过 (1,0)，y 轴为渐近线",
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
          ]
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
              },
              "gap": [
                "quiz"
              ]
            }
          ],
          "gap": [
            "card:分段函数",
            "card:绝对值函数",
            "quiz",
            "figure"
          ]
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
          "cells": [],
          "gap": [
            "card",
            "quiz",
            "figure"
          ]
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
            "cards": [],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card",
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
      "revision": 1,
      "updated": "2026-12-17",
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
          "status": "open",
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
    }
  ]
};
