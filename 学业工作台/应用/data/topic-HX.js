/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/HX */
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["HX"] = {
  "schemaVersion": 2,
  "subject": "HX",
  "name": "化学",
  "topics": [
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "HX-T-WJ",
      "subject": "HX",
      "title": "无机化学专题",
      "archetype": "process-condition",
      "face": "term-en",
      "volume": "必修一",
      "boardIds": [
        "HX-B01"
      ],
      "chapterIds": [
        "HX-C1",
        "HX-C2",
        "HX-C3"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第四批样板）：模板 B 过程-条件链；面/注/深三层，face=term-en（英文术语为主，悬停中文括号注）；只引用 content 既有化学卡与 hx-m-* 方法 id；隔离题库不挂题，quiz 登记 gap。",
      "summary": "无机化学 = 物质 → 类别 → 条件 → 反应 → 现象/定量：Fe/Na/Cl/Al 等元素化合物按价态与类别串成转化链；配氧化还原、离子反应、物质的量三条定量线；从方程配平到计算与检验形成一条闭环。",
      "chain": [
        "认物质/类别（metal/oxide/acid/base/salt）",
        "判反应类型（redox / ion / 复分解）",
        "写方程式并配平（电子守恒·电荷守恒·原子守恒）",
        "看条件与现象（浓度、温度、介质、沉淀/气体/颜色）",
        "定量或检验（物质的量换算·守恒·离子检验）"
      ],
      "dimensions": [
        {
          "id": "HX-T-WJ-D01",
          "term": "物质与类别",
          "sym": "single substance → class",
          "gloss": "先归类：单质/氧化物/酸/碱/盐，按同类通性推性质",
          "deep": {
            "algebra": [
              "按组成分类；同类物质通性迁移到陌生物质"
            ],
            "graph": [
              "价类二维图：横坐标类别、纵坐标价态"
            ],
            "pitfalls": [
              "只记个别物质不记类别通性",
              "忽略两性氧化物/过氧化物等特殊类别"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-001",
              "HX-GN-242",
              "HX-C-0763"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:物质分类专条",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-WJ-D02",
          "term": "条件",
          "sym": "concentration · temperature · medium",
          "gloss": "浓度、温度、酸性/碱性介质决定产物与反应方向",
          "deep": {
            "algebra": [
              "浓/稀、冷/热、酸/碱条件分别写产物",
              "条件不足时写离子方程式要守恒"
            ],
            "graph": [
              "转化关系图中箭头标条件"
            ],
            "pitfalls": [
              "忽略浓度对产物影响（如硝酸、硫酸）",
              "酸性/碱性介质离子方程式配平出错"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-213",
              "HX-C-0758",
              "HX-C-0767"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:条件与产物关系",
            "quiz"
          ]
        },
        {
          "id": "HX-T-WJ-D03",
          "term": "反应与方程式",
          "sym": "redox · ion · metathesis",
          "gloss": "先判类型，再用电子守恒/电荷守恒配平",
          "deep": {
            "algebra": [
              "氧化还原：升失氧降得还，电子得失守恒",
              "离子方程式：拆强电解质、删旁观离子、查电荷守恒"
            ],
            "graph": [
              "价态变化箭头标化合价升降"
            ],
            "pitfalls": [
              "离子方程式中把弱电解质拆成离子",
              "配平只配原子不配电荷"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-002",
              "HX-GN-004",
              "HX-GN-005",
              "HX-C-0746"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "card:方程式配平专条"
          ]
        },
        {
          "id": "HX-T-WJ-D04",
          "term": "现象与检验",
          "sym": "colour · precipitate · gas · flame",
          "gloss": "颜色、沉淀、气体、焰色是鉴别与推断的根据",
          "deep": {
            "algebra": [
              "常见离子检验：Fe²⁺/Fe³⁺、SO₄²⁻、Cl⁻、Na⁺/K⁺ 焰色"
            ],
            "graph": [
              "实验现象对照图（颜色变化、沉淀生成）"
            ],
            "pitfalls": [
              "检验 SO₄²⁻ 忘先加盐酸排除干扰",
              "Fe²⁺ 检验顺序写反"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-214",
              "HX-C-0756",
              "HX-C-0761",
              "HX-C-0765",
              "HX-C-0838"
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
          "id": "HX-T-WJ-D05",
          "term": "定量",
          "sym": "mol · N_A · V_m · c",
          "gloss": "以物质的量为中心换算；守恒是计算主线",
          "deep": {
            "algebra": [
              "n=m/M=N/N_A=V/V_m=cV",
              "电子守恒、电荷守恒、原子守恒、终始态分析"
            ],
            "graph": [
              "守恒链条图：初态→末态，跳过中间步"
            ],
            "pitfalls": [
              "气体摩尔体积只适用于标准状况下的气体",
              "把体积分数与物质的量分数混用"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-230",
              "HX-GN-231",
              "HX-GN-007",
              "HX-GN-009",
              "HX-C-0749",
              "HX-C-0750",
              "HX-C-0751",
              "HX-C-0753"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "card:配制一定物质的量浓度溶液",
            "figure"
          ]
        }
      ],
      "entities": [
        {
          "id": "HX-T-WJ-E01",
          "term": "钠及其化合物",
          "role": "过程",
          "sym": "Na → Na₂O₂ → Na₂CO₃ → NaHCO₃",
          "gloss": "钠的强还原性；过氧化钠供氧；碳酸钠与碳酸氢钠互转",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-109",
              "HX-GN-190",
              "HX-C-0754",
              "HX-C-0755"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "HX-T-WJ-D01",
              "line": "碱金属单质，强还原性",
              "refs": {
                "cards": [
                  "HX-GN-109",
                  "HX-GN-190"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "焰色黄色；Na₂CO₃ 与 NaHCO₃ 用加热或加盐酸鉴别",
              "refs": {
                "cards": [
                  "HX-GN-214",
                  "HX-C-0756",
                  "HX-C-0755"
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
          "id": "HX-T-WJ-E02",
          "term": "氯及其化合物",
          "role": "过程",
          "sym": "Cl₂ → HClO → Cl⁻",
          "gloss": "氯气强氧化性；氯水成分与漂白；氯碱工业",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-213",
              "HX-GN-080",
              "HX-C-0757",
              "HX-C-0758",
              "HX-C-0759"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "HX-T-WJ-D03",
              "line": "Cl₂ 与金属/非金属反应；与水生成 HClO",
              "refs": {
                "cards": [
                  "HX-C-0757",
                  "HX-C-0759"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D02",
              "line": "氯水成分看浓度与平衡；向浓变淡、见光分解",
              "refs": {
                "cards": [
                  "HX-GN-213",
                  "HX-C-0758"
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
          "id": "HX-T-WJ-E03",
          "term": "铁及其化合物",
          "role": "过程",
          "sym": "Fe ⇄ Fe²⁺ ⇄ Fe³⁺",
          "gloss": "铁三角：单质、亚铁、铁盐按氧化还原互转",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0760",
              "HX-C-0761",
              "HX-C-0838"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "HX-T-WJ-D03",
              "line": "Fe³⁺ 强氧化性、Fe²⁺ 可升可降；按「铁三角」判转化",
              "refs": {
                "cards": [
                  "HX-C-0760"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "Fe²⁺/Fe³⁺ 用硫氰化钾、氢氧化钠、氯水等检验",
              "refs": {
                "cards": [
                  "HX-C-0761",
                  "HX-C-0838"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure",
            "card:铁三角转化专条"
          ]
        },
        {
          "id": "HX-T-WJ-E04",
          "term": "铝及其化合物",
          "role": "过程",
          "sym": "Al → Al₂O₃ → Al(OH)₃ → AlO₂⁻",
          "gloss": "两性氧化物与两性氢氧化物；铝表面致密氧化膜",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0762"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "HX-T-WJ-D03",
              "line": "Al₂O₃、Al(OH)₃ 既溶于强酸又溶于强碱",
              "refs": {
                "cards": [
                  "HX-C-0762"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure",
            "card:两性氢氧化物"
          ]
        },
        {
          "id": "HX-T-WJ-E05",
          "term": "硫与氮的化合物",
          "role": "过程",
          "sym": "SO₂ ⇄ SO₃ → H₂SO₄ · N₂ → NO → NO₂",
          "gloss": "SO₂ 的还原性与漂白；NO/NO₂ 与硝酸的转化",
          "level": "minor",
          "refs": {
            "cards": [
              "HX-GN-038",
              "HX-C-0764",
              "HX-C-0766",
              "HX-C-0767",
              "HX-C-0768"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "HX-T-WJ-D02",
              "line": "SO₂ 漂白可逆；硝酸浓度决定还原产物",
              "refs": {
                "cards": [
                  "HX-C-0764",
                  "HX-C-0767"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D03",
              "line": "氮固定→氨→铵盐；NH₄⁺ 检验与氨的还原性",
              "refs": {
                "cards": [
                  "HX-GN-038",
                  "HX-C-0766",
                  "HX-C-0768"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure"
          ]
        }
      ],
      "combos": [
        {
          "id": "HX-T-WJ-C01",
          "term": "氧化还原与离子反应配平",
          "kind": "综合",
          "sym": "e⁻守恒 · charge守恒",
          "gloss": "先看化合价升降，再配电荷与原子；介质决定补 H⁺ 或 OH⁻",
          "deep": {
            "algebra": [
              "标价态→定升降→电子守恒配系数→电荷守恒补 H⁺/OH⁻→原子守恒补水"
            ],
            "graph": [
              "双线桥/单线桥标电子转移"
            ],
            "pitfalls": [
              "离子方程式漏电荷守恒",
              "酸性/碱性介质补离子错"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-002",
              "HX-GN-004",
              "HX-GN-005"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:方程式配平专条",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-WJ-C02",
          "term": "物质的量换算与守恒计算",
          "kind": "综合",
          "sym": "n → m / V / c / N",
          "gloss": "所有量先化 n，再用守恒跳过中间步骤",
          "deep": {
            "algebra": [
              "n=m/M=N/N_A=V/V_m=cV；电子守恒、最终态守恒"
            ],
            "graph": [
              "流程图：已知量→n→中间物→目标量"
            ],
            "pitfalls": [
              "标准状况条件不满足",
              "溶液体积与气体体积单位混用"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-230",
              "HX-GN-231",
              "HX-GN-007",
              "HX-C-0750",
              "HX-C-0751"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        }
      ],
      "exam": [
        {
          "id": "HX-T-WJ-Q01",
          "term": "离子共存与离子方程式",
          "form": "选择",
          "gloss": "查颜色、查反应（沉淀/气体/难电离）、查介质与隐含条件",
          "deep": {
            "steps": [
              "看颜色与介质",
              "逐离子判断是否能反应",
              "核对离子方程式拆写与守恒"
            ],
            "algebra": [
              "离子反应条件与离子方程式书写规则"
            ],
            "graph": [
              "离子共存条件清单"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0746",
              "HX-GN-004",
              "HX-GN-005"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-WJ-Q02",
          "term": "氧化还原概念与计算",
          "form": "选择/填空",
          "gloss": "化合价升降、电子守恒、氧化剂还原剂判断",
          "deep": {
            "steps": [
              "标变价元素",
              "判升降与电子数",
              "用电子守恒列式",
              "比较氧化性还原性"
            ],
            "algebra": [
              "n(氧化剂)×得电子数 = n(还原剂)×失电子数"
            ],
            "graph": [
              "价态轴标常见价态"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-002"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "card:氧化还原计算专条"
          ]
        },
        {
          "id": "HX-T-WJ-Q03",
          "term": "钠氯性质与实验现象",
          "form": "选择/填空",
          "gloss": "颜色、气味、漂白性、焰色等实验现象判断",
          "deep": {
            "steps": [
              "回忆实验现象",
              "联系元素化合价与反应类型",
              "写出对应方程式"
            ],
            "algebra": [
              "Na、Cl₂、氯水、HClO、Na₂O₂ 的典型方程式"
            ],
            "graph": [
              "实验现象对照图"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-213",
              "HX-C-0754",
              "HX-C-0755",
              "HX-C-0757",
              "HX-C-0758",
              "HX-C-0759"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-WJ-Q04",
          "term": "铁铝转化与离子检验",
          "form": "选择/填空/解答",
          "gloss": "铁三角、铝的两性、Fe²⁺/Fe³⁺ 与 SO₄²⁻ 检验",
          "deep": {
            "steps": [
              "画价态转化图",
              "选试剂与条件",
              "写检验或转化方程式"
            ],
            "algebra": [
              "Fe³⁺+3SCN⁻→Fe(SCN)₃；Al(OH)₃ 两性溶解"
            ],
            "graph": [
              "铁三角 / 铝转化关系图"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0760",
              "HX-C-0761",
              "HX-C-0762",
              "HX-GN-214",
              "HX-C-0765"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-WJ-Q05",
          "term": "物质的量计算题",
          "form": "选择/填空/解答",
          "gloss": "以 n 为中心换算，结合守恒与化学方程式计量数",
          "deep": {
            "steps": [
              "写出已知量与所求量的 n",
              "写方程式定计量关系",
              "用守恒或比例求解",
              "检查单位与条件"
            ],
            "algebra": [
              "n=m/M=N/N_A=V/V_m=cV；反应计量比"
            ],
            "graph": [
              "换算关系网：m、V、N、c、n"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-230",
              "HX-GN-231",
              "HX-GN-007",
              "HX-C-0749",
              "HX-C-0750",
              "HX-C-0751"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "card:物质的量浓度与配制"
          ]
        }
      ],
      "methods": [
        {
          "id": "HX-T-WJ-M01",
          "term": "分类研究法",
          "gloss": "按组成结构归类，用同类通性推测未知物质",
          "steps": [
            "认清类别定义",
            "核对每个对象是否符合",
            "用同类已知性质推断"
          ],
          "refs": {
            "cards": [
              "HX-GN-001",
              "HX-GN-242"
            ],
            "quiz": [],
            "method": "hx-m-01"
          },
          "gap": [
            "card:物质分类专条",
            "quiz"
          ]
        },
        {
          "id": "HX-T-WJ-M02",
          "term": "电子守恒法",
          "gloss": "氧化剂得电子总数=还原剂失电子总数，跳过配平直接算",
          "steps": [
            "找氧化剂还原剂及产物",
            "标变价判升降",
            "列电子守恒式求解"
          ],
          "refs": {
            "cards": [
              "HX-GN-002"
            ],
            "quiz": [],
            "method": "hx-m-02"
          },
          "gap": [
            "quiz",
            "card:氧化还原计算专条"
          ]
        },
        {
          "id": "HX-T-WJ-M03",
          "term": "差量法",
          "gloss": "用质量/体积差值列比例，求参与反应的量",
          "steps": [
            "分析差量本质",
            "找反应变化量",
            "按方程式列比例"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": "hx-m-03"
          },
          "gap": [
            "card",
            "quiz"
          ]
        },
        {
          "id": "HX-T-WJ-M04",
          "term": "关系式法",
          "gloss": "多步反应跳过中间物，直接建立已知物与待求物关系式",
          "steps": [
            "厘清各步反应",
            "避开中间物建关系式",
            "按关系式代入"
          ],
          "refs": {
            "cards": [
              "HX-GN-005"
            ],
            "quiz": [],
            "method": "hx-m-05"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-WJ-M05",
          "term": "终始态分析法",
          "gloss": "只看初态与末态，用元素/电子守恒跨过中间过程",
          "steps": [
            "找初态末态组成",
            "选守恒量（元素/电子）",
            "列等式求解"
          ],
          "refs": {
            "cards": [
              "HX-GN-002"
            ],
            "quiz": [],
            "method": "hx-m-08"
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "chem",
          "mode": "变形",
          "why": "按反应类型查反应规律、核对无机转化",
          "at": [
            "HX-T-WJ-D03",
            "HX-T-WJ-E01",
            "HX-T-WJ-E02",
            "HX-T-WJ-E03",
            "HX-T-WJ-C01"
          ]
        },
        {
          "tool": "formula",
          "mode": "变形",
          "why": "化学式/离子方程式与守恒关系核对",
          "at": [
            "HX-T-WJ-D03",
            "HX-T-WJ-C01",
            "HX-T-WJ-M02"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "物质的量换算、守恒计算试算",
          "at": [
            "HX-T-WJ-D05",
            "HX-T-WJ-C02",
            "HX-T-WJ-Q05"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "无机推断与计算题步骤草稿",
          "at": [
            "HX-T-WJ-Q01",
            "HX-T-WJ-Q02",
            "HX-T-WJ-Q04",
            "HX-T-WJ-M04",
            "HX-T-WJ-M05"
          ]
        }
      ],
      "revision": 1,
      "updated": "2026-12-17",
      "openSlots": [
        {
          "id": "HX-T-WJ-S01",
          "kind": "card",
          "name": "方程式配平专条",
          "at": [
            "HX-T-WJ-D03",
            "HX-T-WJ-C01"
          ],
          "status": "open",
          "accept": "补氧化还原/离子方程式配平步骤卡"
        },
        {
          "id": "HX-T-WJ-S02",
          "kind": "card",
          "name": "配制一定物质的量浓度溶液",
          "at": [
            "HX-T-WJ-D05",
            "HX-T-WJ-Q05"
          ],
          "status": "open",
          "accept": "补实验步骤与误差分析卡"
        },
        {
          "id": "HX-T-WJ-S03",
          "kind": "card",
          "name": "铁三角转化专条",
          "at": [
            "HX-T-WJ-E03"
          ],
          "status": "open",
          "accept": "补 Fe/Fe²⁺/Fe³⁺ 转化关系卡"
        },
        {
          "id": "HX-T-WJ-S04",
          "kind": "figure",
          "name": "价类二维图",
          "at": [
            "HX-T-WJ-D01"
          ],
          "status": "open",
          "accept": "无机元素价态—类别二维图"
        }
      ]
    }
  ]
};
