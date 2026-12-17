/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/SX */
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["SX"] = {
  "schemaVersion": 1,
  "subject": "SX",
  "name": "数学",
  "topics": [
    {
      "schemaVersion": 1,
      "kind": "topic",
      "id": "SX-T-FX",
      "subject": "SX",
      "title": "函数专题",
      "archetype": "object-matrix",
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
      "note": "数学·函数专题正式源（人教A版必修第一册口径；结构、引用与缺口，卡片/题目正文仍归 content/knowledge）。",
      "toolEdges": [
        {
          "tool": "graph",
          "mode": "看图",
          "why": "画函数图象，看单调、奇偶、零点与图象变换",
          "at": [
            "SX-T-FX-D03",
            "SX-T-FX-D04",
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
      "summary": "把高中数学必修一的函数内容按「对象 × 维度」立起来：每个函数从定义域、值域、单调性、奇偶性、对称性、周期性、最值、零点、图象特征九个维度看；再加综合、应试、代数/图像双角度与处理方法。",
      "dimensions": [
        {
          "id": "SX-T-FX-D01",
          "name": "定义域",
          "question": "x 能取什么？含 f(g(x)) 时内层值域决定外层定义域",
          "algebra": "分母≠0；偶次根式被开方数≥0；对数真数>0；零次幂底数≠0；实际背景取使问题有意义的范围；复合函数按内层范围回代。",
          "graph": "看图象在 x 轴上的投影；断点、空心点、竖直渐近线处读边界。",
          "pitfall": "复合函数定义域不是把内层 x 的范围直接当外层范围；换元后必须标新元范围。",
          "refs": {
            "cards": [
              "SX-GN-015",
              "SX-C-1212"
            ],
            "quiz": [
              "QJ-SX-FX-031-37",
              "QJ-SX-FX-015-398"
            ],
            "methods": []
          },
          "gap": []
        },
        {
          "id": "SX-T-FX-D02",
          "name": "值域",
          "question": "y 能取什么？和定义域、最值什么关系？",
          "algebra": "配方法、换元法、分离常数、判别式、基本不等式、单调性求值域；注意定义域限制。",
          "graph": "看图象在 y 轴上的投影；最高/最低点、渐近线、端点开闭。",
          "pitfall": "换元后不检查新元范围；只求最值不写端点取不到。",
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
          "name": "单调性",
          "question": "在哪个区间增/减？能不能用单调性比大小、解不等式？",
          "algebra": "定义法：设 x1<x2，作差 f(x1)−f(x2) 判号；或用导数；复合函数「同增异减」。",
          "graph": "图象从左到右上升/下降；分段看区间，不在断点处硬接。",
          "pitfall": "两个单调区间之间不能用「∪」并起来；先定定义域再谈单调区间。",
          "refs": {
            "cards": [
              "SX-C-1215",
              "SX-GN-013",
              "SX-GN-005",
              "SX-GN-009",
              "SX-GN-048"
            ],
            "quiz": [
              "QJ-SX-FX-009-380"
            ],
            "methods": []
          },
          "gap": [
            "card:复合函数单调性"
          ]
        },
        {
          "id": "SX-T-FX-D04",
          "name": "奇偶性",
          "question": "图象关于 y 轴还是原点对称？前提是什么？",
          "algebra": "先看定义域是否关于原点对称；再验证 f(−x)=f(x)（偶）或 f(−x)=−f(x)（奇）；奇函数若在 x=0 有定义则 f(0)=0。",
          "graph": "偶函数图象关于 y 轴对称；奇函数图象关于原点对称。",
          "pitfall": "定义域不关于原点对称时直接判「非奇非偶」；把 f(−x)=−f(x) 只在一个点上验证。",
          "refs": {
            "cards": [
              "SX-C-1216",
              "SX-GN-014",
              "SX-GN-004"
            ],
            "quiz": [
              "QJ-SX-FX-004-255"
            ],
            "methods": []
          },
          "gap": []
        },
        {
          "id": "SX-T-FX-D05",
          "name": "对称性",
          "question": "图象关于哪条直线或哪个点对称？和奇偶、周期怎么互相推出？",
          "algebra": "轴对称：f(a+x)=f(a−x) 或 f(x)=f(2a−x)；中心对称：f(a+x)+f(a−x)=2b；一般轴对称/中心对称可统一成 f(a+x)=f(b−x) 型。",
          "graph": "找对称轴/对称中心；翻折看是否重合。",
          "pitfall": "把「对称轴 x=a」误写成 f(x)=f(a−x)（漏了 x=a±t 的形式）；对称与周期混用。",
          "refs": {
            "cards": [],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-D06",
          "name": "周期性",
          "question": "最小正周期是多少？周期和对称、奇偶组合能推出什么？",
          "algebra": "f(x+T)=f(x) 对定义域内 x 恒成立；常见结论由两组对称推周期；分段/抽象函数用赋值迭代。",
          "graph": "图象每隔 T 重复；只画一个周期再平移。",
          "pitfall": "把 T 当成最小正周期；只验证一个点上的 f(x+T)=f(x)。",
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
          "name": "最值",
          "question": "最大值/最小值在哪个点取到？是开区间还是闭区间？",
          "algebra": "单调性端点、配方法顶点、基本不等式取等条件、导数驻点与端点比较。",
          "graph": "图象最高/最低点，注意空心点处取不到最值。",
          "pitfall": "基本不等式不验证「一正二定三相等」；开区间端点当最值。",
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
          "name": "零点",
          "question": "方程 f(x)=0 有几个根？在哪个区间？",
          "algebra": "解方程；零点存在定理（连续 + 端点异号）；零点个数转化为两图象交点。",
          "graph": "图象与 x 轴交点个数；两函数图象交点个数。",
          "pitfall": "零点存在定理只判「至少一个」，不判个数；不验证连续性。",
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
          "name": "图象特征（渐近线/定点）",
          "question": "图象必过哪些定点？有没有渐近线？",
          "algebra": "令指数/对数的真数为 1 或 0 找定点；x→±∞ 时看趋势定水平/竖直渐近线；x+1/x 型看斜渐近线。",
          "graph": "描点作图、平移变换、特殊点（与坐标轴交点、顶点、断点）。",
          "pitfall": "把渐近线当相交的线；忽略定点随底数 a 变化。",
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
          "name": "一次函数",
          "role": "基本初等函数",
          "form": "y=kx+b (k≠0)",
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
          "id": "SX-T-FX-E02",
          "name": "二次函数",
          "role": "基本初等函数",
          "form": "y=ax²+bx+c (a≠0)",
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
              "note": "未加限制时定义域为 R；实际题常给区间。",
              "refs": {
                "cards": [],
                "quiz": []
              },
              "gap": []
            },
            {
              "dim": "SX-T-FX-D07",
              "note": "顶点决定最值；区间最值要比较端点和对称轴的位置。",
              "refs": {
                "cards": [
                  "SX-C-1219"
                ],
                "quiz": []
              },
              "gap": [
                "quiz"
              ]
            }
          ],
          "gap": [
            "card:二次函数性质专条",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-E03",
          "name": "反比例函数",
          "role": "基本初等函数",
          "form": "y=k/x (k≠0)",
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
          "name": "幂函数",
          "role": "基本初等函数",
          "form": "y=x^α",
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
              "note": "按 α 正负与分数情况分别看分母、根式限制。",
              "refs": {
                "cards": [
                  "SX-GN-116"
                ],
                "quiz": []
              },
              "gap": []
            },
            {
              "dim": "SX-T-FX-D09",
              "note": "过 (1,1)；α>0 过原点，α<0 以坐标轴为渐近线。",
              "refs": {
                "cards": [
                  "SX-C-1228"
                ],
                "quiz": []
              },
              "gap": []
            }
          ],
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SX-T-FX-E05",
          "name": "指数函数",
          "role": "基本初等函数",
          "form": "y=a^x (a>0 且 a≠1)",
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
              "note": "定义域为 R。",
              "refs": {
                "cards": [
                  "SX-GN-118"
                ],
                "quiz": []
              },
              "gap": []
            },
            {
              "dim": "SX-T-FX-D03",
              "note": "a>1 单调递增；0<a<1 单调递减。",
              "refs": {
                "cards": [
                  "SX-C-1223"
                ],
                "quiz": []
              },
              "gap": []
            },
            {
              "dim": "SX-T-FX-D09",
              "note": "过定点 (0,1)，x 轴为水平渐近线。",
              "refs": {
                "cards": [
                  "SX-C-1223"
                ],
                "quiz": []
              },
              "gap": []
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-E06",
          "name": "对数函数",
          "role": "基本初等函数",
          "form": "y=log_a x (a>0 且 a≠1)",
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
              "note": "真数>0，定义域 (0,+∞)。",
              "refs": {
                "cards": [
                  "SX-C-1225"
                ],
                "quiz": []
              },
              "gap": []
            },
            {
              "dim": "SX-T-FX-D03",
              "note": "a>1 递增；0<a<1 递减；与同底指数函数互为反函数。",
              "refs": {
                "cards": [
                  "SX-C-1225",
                  "SX-C-1227"
                ],
                "quiz": []
              },
              "gap": []
            },
            {
              "dim": "SX-T-FX-D09",
              "note": "过定点 (1,0)，y 轴为竖直渐近线。",
              "refs": {
                "cards": [
                  "SX-C-1225"
                ],
                "quiz": []
              },
              "gap": []
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-E07",
          "name": "分段函数（含绝对值/取整）",
          "role": "组合对象",
          "form": "按 x 范围分几段给解析式",
          "refs": {
            "cards": [
              "SX-GN-029"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SX-T-FX-D01",
              "note": "各段定义域取并集；分段点要核对归属。",
              "refs": {
                "cards": [
                  "SX-GN-029"
                ],
                "quiz": [
                  "QJ-SX-FX-029-102"
                ]
              },
              "gap": []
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
          "name": "对勾函数",
          "role": "模型函数",
          "form": "y=x+a/x (a>0)",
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
          "name": "图象变换（平移/伸缩/对称/翻折）",
          "kind": "图象位置",
          "what": "y=f(x±a)、y=f(x)±b、y=f(ωx)、y=Af(x) 与 |f(x)|、f(|x|) 的图象变化。",
          "algebra": "左加右减（对 x）、上加下减（对 y）；伸缩看系数。",
          "graph": "先画基本函数图象，再按变换顺序一步步移。",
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
          "name": "复合函数（定义域传递/同增异减）",
          "kind": "复合",
          "what": "y=f(g(x))：先定内层范围，再定外层定义域；单调性按「同增异减」；值域由内到外逐层求。",
          "algebra": "令 t=g(x)，标 t 的范围，再对 f(t) 讨论；换元必须回代范围。",
          "graph": "看内层值域在外层图象上对应的区间。",
          "refs": {
            "cards": [
              "SX-C-1214"
            ],
            "quiz": [
              "QJ-SX-FX-031-37"
            ],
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
          "name": "多函数结合（比较大小/方程根/恒成立）",
          "kind": "多函数",
          "what": "两种以上函数同题：比较大小、方程根的个数、恒成立与参数范围。",
          "algebra": "化为同一函数用单调性；构造差函数；分离参数；分类讨论。",
          "graph": "两图象交点个数；上下位置关系。",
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
          "name": "抽象函数（赋值/迭代）",
          "kind": "综合",
          "what": "只给 f(x+y)=f(x)+f(y) 这类关系式，求值、判奇偶、判单调、解不等式。",
          "algebra": "赋值（令 x=y=0、y=−x）、迭代（f(x+T)=f(x)）、构造具体函数验证。",
          "graph": "用满足条件的一个具体函数图象辅助猜结论（仅选择填空）。",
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
          "name": "单函数题",
          "form": "选择/填空/解答",
          "what": "只考一个函数：求定义域、值域、单调区间、奇偶性、最值、解不等式。",
          "steps": [
            "先写定义域",
            "再看结构选方法（配方/换元/单调性）",
            "最后检查端点与取等条件"
          ],
          "algebra": "解答题写步骤：设值、作差/配方、判号、结论。",
          "graph": "选择填空优先画图，看区间、交点、端点开闭。",
          "refs": {
            "cards": [
              "SX-GN-015",
              "SX-GN-003",
              "SX-C-1215",
              "SX-C-1216"
            ],
            "quiz": [
              "QJ-SX-FX-015-398",
              "QJ-SX-FX-009-380",
              "QJ-SX-FX-004-255"
            ]
          },
          "gap": []
        },
        {
          "id": "SX-T-FX-Q02",
          "name": "复合函数题",
          "form": "选择/填空/解答",
          "what": "f(g(x)) 的定义域、值域、单调性、不等式。",
          "steps": [
            "拆内外层",
            "定内层范围",
            "同增异减判单调",
            "回代范围"
          ],
          "algebra": "换元写清 t=g(x) 的范围，再讨论外层。",
          "graph": "内层值域映射到外层图象区间。",
          "refs": {
            "cards": [
              "SX-C-1214"
            ],
            "quiz": [
              "QJ-SX-FX-031-37"
            ]
          },
          "gap": [
            "card:复合函数"
          ]
        },
        {
          "id": "SX-T-FX-Q03",
          "name": "多函数结合题",
          "form": "选择/填空/解答",
          "what": "指对幂等两种以上函数同题：比较大小、方程根个数、恒成立、参数范围。",
          "steps": [
            "识别各函数与公共单调性",
            "化同底/同结构",
            "画草图定交点",
            "必要时分离参数"
          ],
          "algebra": "构造函数、分离参数、分类讨论，写完整步骤。",
          "graph": "画两图象看交点与上下位置。",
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
          "name": "函数应用题（建模）",
          "form": "解答",
          "what": "实际背景（增长率、利润、分段计费）列函数模型再求最值。",
          "steps": [
            "设变量写清含义与范围",
            "列解析式",
            "求最值",
            "回到实际情境作答"
          ],
          "algebra": "写出解析式并注明定义域（实际意义范围）。",
          "graph": "用图象验证趋势与最值位置。",
          "refs": {
            "cards": [
              "SX-C-1221"
            ],
            "quiz": [
              "QJ-SX-FX-017-377",
              "QJ-SX-FX-019-388"
            ]
          },
          "gap": [
            "figure"
          ]
        },
        {
          "id": "SX-T-FX-Q05",
          "name": "抽象函数题",
          "form": "选择/填空/解答",
          "what": "给抽象关系式，求值、判性质、解不等式。",
          "steps": [
            "赋值找 f(0)/f(1)",
            "判奇偶/单调",
            "把不等式化到同一函数",
            "写结论"
          ],
          "algebra": "赋值迭代、构造具体函数辅助验证。",
          "graph": "用具体替代函数草图猜结论，再代数证明。",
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
          "name": "构造函数",
          "when": "比较大小、证明不等式、恒成立",
          "steps": [
            "移项使一边为 0",
            "设 g(x) 为新函数",
            "判 g(x) 单调性或用最值",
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
          "name": "换元",
          "when": "复合函数、根式/分式复杂、可化二次",
          "steps": [
            "设 t=内层",
            "先标 t 的范围",
            "把原式写成 t 的函数",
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
          "name": "配凑/配方",
          "when": "二次函数、基本不等式",
          "steps": [
            "配成完全平方",
            "确定顶点/取等条件",
            "检查定义域"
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
          "name": "分离参数",
          "when": "含参恒成立、有解、零点个数",
          "steps": [
            "把参数单独放到一边",
            "求另一边函数的值域或最值",
            "得出参数范围并验证边界"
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
          "name": "分类讨论",
          "when": "参数在底数、区间、绝对值、分段点",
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
          "name": "数形结合",
          "when": "选择填空优先，交点/零点/比大小",
          "steps": [
            "化两函数",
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
          "name": "待定系数",
          "when": "已知函数类型求解析式",
          "steps": [
            "设出一般式",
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
          "name": "赋值/特殊值",
          "when": "抽象函数、选择题排除",
          "steps": [
            "取 0、1、−x 等特殊值",
            "得必要条件",
            "再验证充分性"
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
          "name": "迭代（递推与周期）",
          "when": "抽象函数周期、递推式",
          "steps": [
            "写出前几项/前几步",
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
      ]
    }
  ]
};
