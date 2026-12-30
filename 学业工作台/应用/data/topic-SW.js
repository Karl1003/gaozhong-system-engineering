/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/SW */
window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-SW"]={"schema":"workbench/topics/v1","version":"1.0.0"};
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["SW"] = {
  "schemaVersion": 2,
  "subject": "SW",
  "name": "生物",
  "topics": [
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "SW-T-DA",
      "subject": "SW",
      "title": "代谢与能量专题",
      "archetype": "process-condition",
      "face": "term-zh",
      "volume": "必修一",
      "boardIds": [
        "SW-B07"
      ],
      "chapterIds": [
        "SW-C5"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第二批复核调整）：过程-条件链；face=term-zh；只引用 SW-B07 既有卡；隔离题库不挂题。",
      "summary": "代谢与能量 = 酶降低活化能、ATP 搬运能量，呼吸把有机物分解释能，光合把光能固定成有机物；场所、条件、物质和能量变化构成一条过程链，曲线是它的外显。 代谢与能量 = 酶与 ATP 打底，细胞呼吸分解有机物释能，光合作用固定光能造有机物；场所、条件、物质变化、能量变化与影响因素曲线构成过程链。",
      "revision": 5,
      "updated": "2026-12-21",
      "chain": [
        "认过程（酶/呼吸/光合/因素）",
        "定场所条件（光/酶/温度/CO₂）",
        "写物质能量变化（ATP/方程式）",
        "读曲线（拐点与限制因素）",
        "实验验证（对照/变量/结论）"
      ],
      "dimensions": [
        {
          "id": "SW-T-DA-D01",
          "term": "场所",
          "sym": "cytoplasm / mitochondria / chloroplast",
          "gloss": "过程发生在细胞质基质、线粒体、类囊体还是叶绿体基质",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-047",
              "SW-GN-050",
              "SW-GN-293",
              "SW-C-0997"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "有氧呼吸第一阶段在细胞质基质，第二三阶段在线粒体；光合光反应在类囊体薄膜，暗反应在叶绿体基质。",
            "pitfalls": [
              "把暗反应写在线粒体",
              "把无氧呼吸场所写成线粒体"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-D02",
          "term": "条件",
          "sym": "enzyme · light · temperature · CO₂",
          "gloss": "每一过程需要的酶、光、温度、CO₂ 与 pH 条件",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-061",
              "SW-GN-289",
              "SW-C-0993",
              "SW-C-0994",
              "SW-C-1000"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "酶促需要适宜温度和 pH；光合需要光和色素；影响因素改变反应速率但不改反应方向（除条件过强破坏结构）。",
            "pitfalls": [
              "温度过低写酶失活（应是活性降低）",
              "光照强度不影响呼吸写死"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-D03",
          "term": "物质变化",
          "sym": "C₆H₁₂O₆ → CO₂ + H₂O / C₂H₅OH / C₃H₆O₃",
          "gloss": "呼吸与光合各阶段的反应物、产物与中间物",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-286",
              "SW-GN-288",
              "SW-C-0993",
              "SW-C-0997",
              "SW-C-0998"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "有氧呼吸分三阶段把葡萄糖分解为 CO₂ 和 H₂O；无氧呼吸生成酒精+CO₂ 或乳酸；光合光反应分解水产生 O₂ 与 NADPH/ATP，暗反应固定 CO₂ 生成糖。",
            "pitfalls": [
              "光合与呼吸方程式时态混写",
              "光反应产物写成糖"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-D04",
          "term": "能量变化",
          "sym": "ATP ⇄ ADP + Pi",
          "gloss": "能量释放、转移、储存与利用",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-295",
              "SW-C-0995",
              "SW-C-0996",
              "SW-C-0997"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "酶降低活化能；呼吸释放能量部分储存在 ATP；光合把光能转为 ATP 中活跃化学能再储存为有机物中稳定化学能。",
            "pitfalls": [
              "ATP 是直接能源不是储能物质",
              "光能直接变成有机物化学能"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-D05",
          "term": "影响因素曲线",
          "sym": "rate vs light/CO₂/temperature/O₂",
          "gloss": "读曲线拐点与平台期，判断限制因素",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1000",
              "SW-C-1001",
              "SW-C-0994",
              "SW-GN-042"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "平台期前的限制因素看横轴；平台期后限制因素不再是横轴，需换其他条件。",
            "pitfalls": [
              "把平台期当速率还在随横轴增加",
              "忽略光照强度为零时呼吸仍进行"
            ]
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SW-T-DA-D06",
          "term": "实验与对照",
          "sym": "control variables",
          "gloss": "变量控制、空白对照、重复与结论表述",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-055",
              "SW-GN-291",
              "SW-GN-292",
              "SW-GN-297",
              "KP-20261221-SW-06"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "实验设计先明确自变量、因变量、无关变量，再设对照与重复，结论要限定条件。",
            "pitfalls": [
              "结论写成“促进”却无对照",
              "无关变量未控制"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "entities": [
        {
          "id": "SW-T-DA-E01",
          "term": "酶",
          "role": "过程",
          "sym": "enzyme / catalase",
          "gloss": "降低活化能的生物催化剂，具有专一性与温和条件",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-061",
              "SW-GN-062",
              "SW-GN-295",
              "SW-GN-317",
              "SW-C-0993",
              "SW-C-0994",
              "KP-20261221-SW-06"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SW-T-DA-D01",
              "line": "细胞内合成，核糖体参与",
              "refs": {
                "cards": [
                  "SW-GN-061",
                  "SW-GN-062",
                  "SW-GN-295",
                  "SW-GN-317",
                  "SW-C-0993",
                  "SW-C-0994"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D02",
              "line": "适宜温度、pH，具专一性",
              "refs": {
                "cards": [
                  "SW-C-0993",
                  "SW-C-0994"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D03",
              "line": "降低活化能，不改平衡",
              "refs": {
                "cards": [
                  "SW-GN-061",
                  "SW-GN-062",
                  "SW-GN-295",
                  "SW-GN-317",
                  "SW-C-0993",
                  "SW-C-0994"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D04",
              "line": "只提速，不改变反应方向",
              "refs": {
                "cards": [
                  "SW-GN-295"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D05",
              "line": "温度、pH 影响酶活性曲线",
              "refs": {
                "cards": [
                  "SW-GN-061",
                  "SW-GN-062",
                  "SW-GN-295",
                  "SW-GN-317",
                  "SW-C-0993",
                  "SW-C-0994"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D06",
              "line": "酶专一性与温度影响对照",
              "refs": {
                "cards": [
                  "SW-GN-317",
                  "SW-GN-297"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "酶由活细胞产生，降低活化能，具专一性与温和条件。",
            "pitfalls": [
              "把酶当使反应平衡移动",
              "低温失活与高温失活混淆"
            ],
            "steps": [
              "看「场所」：细胞内合成，核糖体参与",
              "看「条件」：适宜温度、pH，具专一性",
              "看「物质变化」：降低活化能，不改平衡"
            ]
          }
        },
        {
          "id": "SW-T-DA-E02",
          "term": "ATP",
          "role": "过程",
          "sym": "adenosine triphosphate",
          "gloss": "细胞生命活动的直接能源",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0995",
              "SW-GN-043",
              "SW-GN-294"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SW-T-DA-D01",
              "line": "细胞质、线粒体、叶绿体中转化",
              "refs": {
                "cards": [
                  "SW-C-0995",
                  "SW-GN-043",
                  "SW-GN-294"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D02",
              "line": "酶催化 ATP 与 ADP 转化",
              "refs": {
                "cards": [
                  "SW-C-0995",
                  "SW-GN-043",
                  "SW-GN-294"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D03",
              "line": "ADP+Pi+能量⇌ATP",
              "refs": {
                "cards": [
                  "SW-C-0995"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D04",
              "line": "直接供能，不是储能物质",
              "refs": {
                "cards": [
                  "SW-C-0995"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D05",
              "line": "ATP 含量少、转化快",
              "refs": {
                "cards": [
                  "SW-C-0995",
                  "SW-GN-043",
                  "SW-GN-294"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D06",
              "line": "荧光素发光证明 ATP 供能",
              "refs": {
                "cards": [
                  "SW-C-0995",
                  "SW-GN-043",
                  "SW-GN-294"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "ATP 是直接能源物质，ADP 与 ATP 相互转化快速。",
            "pitfalls": [
              "认为 ATP 含量多",
              "ATP 与 ADP 转化可逆当化学反应可逆"
            ],
            "steps": [
              "看「场所」：细胞质、线粒体、叶绿体中转化",
              "看「条件」：酶催化 ATP 与 ADP 转化",
              "看「物质变化」：ADP+Pi+能量⇌ATP"
            ]
          }
        },
        {
          "id": "SW-T-DA-E03",
          "term": "细胞呼吸",
          "role": "过程",
          "sym": "C₆H₁₂O₆ → ATP + CO₂ + H₂O",
          "gloss": "有氧呼吸与无氧呼吸，释放能量供生命活动",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0996",
              "SW-C-0997",
              "SW-GN-050",
              "SW-GN-060",
              "SW-GN-287"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SW-T-DA-D01",
              "line": "细胞质基质起始，有氧在线粒体",
              "refs": {
                "cards": [
                  "SW-GN-050",
                  "SW-C-0997"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D02",
              "line": "需酶；有氧需氧、无氧無氧",
              "refs": {
                "cards": [
                  "SW-C-0996",
                  "SW-C-0997",
                  "SW-GN-050",
                  "SW-GN-060",
                  "SW-GN-287"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D03",
              "line": "葡萄糖→丙酮酸→CO₂+H₂O 或酒精/乳酸",
              "refs": {
                "cards": [
                  "SW-GN-060",
                  "SW-GN-287"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D04",
              "line": "释放能量部分储存在 ATP",
              "refs": {
                "cards": [
                  "SW-C-0996",
                  "SW-C-0997",
                  "SW-GN-050",
                  "SW-GN-060",
                  "SW-GN-287"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D05",
              "line": "氧浓度、温度影响呼吸速率",
              "refs": {
                "cards": [
                  "SW-C-0997"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D06",
              "line": "呼吸速率测定与对照",
              "refs": {
                "cards": [
                  "SW-C-0996",
                  "SW-C-0997",
                  "SW-GN-050",
                  "SW-GN-060",
                  "SW-GN-287"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure",
            "card:呼吸过程流程图"
          ],
          "deep": {
            "detail": "细胞呼吸分有氧与无氧，第一阶段相同，场所与产物不同。",
            "pitfalls": [
              "无氧呼吸释放能量误写多",
              "有氧呼吸场所只写线粒体"
            ],
            "steps": [
              "看「场所」：细胞质基质起始，有氧在线粒体",
              "看「条件」：需酶；有氧需氧、无氧無氧",
              "看「物质变化」：葡萄糖→丙酮酸→CO₂+H₂O 或酒精/乳酸"
            ]
          }
        },
        {
          "id": "SW-T-DA-E04",
          "term": "光合作用",
          "role": "过程",
          "sym": "CO₂ + H₂O + light → (CH₂O) + O₂",
          "gloss": "光反应与暗反应，把光能固定为有机物中化学能",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0998",
              "SW-C-0999",
              "SW-C-1000",
              "SW-C-1002",
              "SW-GN-047",
              "SW-GN-288",
              "SW-GN-293",
              "SW-GN-296"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SW-T-DA-D01",
              "line": "光反应类囊体，暗反应叶绿体基质",
              "refs": {
                "cards": [
                  "SW-GN-047",
                  "SW-GN-288",
                  "SW-GN-293"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D02",
              "line": "光、色素、CO₂、温度、酶",
              "refs": {
                "cards": [
                  "SW-C-0999",
                  "SW-GN-288"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D03",
              "line": "水分解产 O₂；CO₂ 固定成糖",
              "refs": {
                "cards": [
                  "SW-GN-286",
                  "SW-GN-296"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D04",
              "line": "光能→ATP/NADPH→有机物化学能",
              "refs": {
                "cards": [
                  "SW-C-0998",
                  "SW-C-0999",
                  "SW-C-1000",
                  "SW-C-1002",
                  "SW-GN-047",
                  "SW-GN-288",
                  "SW-GN-293",
                  "SW-GN-296"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D05",
              "line": "光强、CO₂、温度影响速率",
              "refs": {
                "cards": [
                  "SW-C-1000"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D06",
              "line": "色素提取与光合速率实验",
              "refs": {
                "cards": [
                  "SW-C-0998",
                  "SW-C-0999",
                  "SW-C-1000",
                  "SW-C-1002",
                  "SW-GN-047",
                  "SW-GN-288",
                  "SW-GN-293",
                  "SW-GN-296"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure",
            "card:光合过程流程图"
          ],
          "deep": {
            "detail": "光合作用分光反应与暗反应，场所、条件、物质与能量变化要对应。",
            "pitfalls": [
              "光反应与暗反应场所混",
              "净光合与总光合不区分"
            ],
            "steps": [
              "看「场所」：光反应类囊体，暗反应叶绿体基质",
              "看「条件」：光、色素、CO₂、温度、酶",
              "看「物质变化」：水分解产 O₂；CO₂ 固定成糖"
            ]
          }
        },
        {
          "id": "SW-T-DA-E05",
          "term": "影响代谢的环境因素",
          "role": "过程",
          "sym": "light · CO₂ · temperature · O₂",
          "gloss": "外部条件如何改变酶促与光合呼吸速率",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1000",
              "SW-C-1001",
              "SW-GN-289"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "SW-T-DA-D01",
              "line": "场所随呼吸或光合类型变化",
              "refs": {
                "cards": [
                  "SW-C-1000",
                  "SW-C-1001",
                  "SW-GN-289"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D02",
              "line": "光强、CO₂、温度、pH",
              "refs": {
                "cards": [
                  "SW-C-1000",
                  "SW-C-1001",
                  "SW-GN-289"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D03",
              "line": "改变光、CO₂影响物质变化",
              "refs": {
                "cards": [
                  "SW-C-1000",
                  "SW-C-1001",
                  "SW-GN-289"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D04",
              "line": "影响 ATP 与有机物中的能量",
              "refs": {
                "cards": [
                  "SW-C-1000",
                  "SW-C-1001",
                  "SW-GN-289"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D05",
              "line": "看曲线拐点与平台判断限制因素",
              "refs": {
                "cards": [
                  "SW-C-1000",
                  "SW-C-1001"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-DA-D06",
              "line": "控制变量法探究影响因素",
              "refs": {
                "cards": [
                  "SW-C-1000",
                  "SW-C-1001",
                  "SW-GN-289"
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
            "detail": "环境因素通过影响酶活性与光反应/暗反应影响代谢速率。",
            "pitfalls": [
              "限制因素判断不看平台",
              "温度影响只考虑酶"
            ],
            "steps": [
              "看「场所」：场所随呼吸或光合类型变化",
              "看「条件」：光强、CO₂、温度、pH",
              "看「物质变化」：改变光、CO₂影响物质变化"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "SW-T-DA-C01",
          "term": "光合与呼吸净总值换算",
          "kind": "综合",
          "gloss": "总光合=净光合+呼吸，根据曲线与条件换算",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1001",
              "SW-C-0997"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "明确总/净/呼吸",
              "找对应曲线",
              "列式换算",
              "带单位作答"
            ],
            "detail": "总光合=净光合+呼吸，根据曲线与条件换算。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "quiz",
            "card:净光合与总光合换算卡"
          ]
        },
        {
          "id": "SW-T-DA-C02",
          "term": "酶特性与实验设计",
          "kind": "综合",
          "gloss": "用对照实验验证专一性、温度/pH 影响、活化能",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0993",
              "SW-C-0994",
              "SW-GN-317",
              "KP-20261221-SW-06"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "提假设",
              "定自变量因变量",
              "设对照与重复",
              "出结论"
            ],
            "detail": "用对照实验验证专一性、温度/pH 影响、活化能。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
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
          "id": "SW-T-DA-Q01",
          "term": "酶与 ATP 题",
          "form": "选择/填空",
          "gloss": "酶特性、ATP 与 ADP 转化",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-061",
              "SW-C-0993",
              "SW-C-0995"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "读条件",
              "判酶特性",
              "看能量转化"
            ],
            "detail": "酶特性、ATP 与 ADP 转化。先审题干限制，再按步骤写全得分点。",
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
          "id": "SW-T-DA-Q02",
          "term": "光合呼吸过程图解题",
          "form": "选择/填空",
          "gloss": "识图判断场所、物质与条件",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0998",
              "SW-C-0997",
              "SW-GN-288"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "认图",
              "对场所",
              "写物质变化",
              "判条件"
            ],
            "detail": "识图判断场所、物质与条件。先审题干限制，再按步骤写全得分点。",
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
          "id": "SW-T-DA-Q03",
          "term": "光合呼吸综合大题",
          "form": "解答",
          "gloss": "过程、曲线、净总值换算综合",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1000",
              "SW-C-1001",
              "SW-C-0997"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "读曲线",
              "定限制因素",
              "算净总值",
              "规范表述"
            ],
            "detail": "过程、曲线、净总值换算综合。先审题干限制，再按步骤写全得分点。",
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
          "id": "SW-T-DA-Q04",
          "term": "酶特性实验题",
          "form": "实验",
          "gloss": "变量控制、对照设计与结论表述",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0993",
              "SW-GN-317",
              "SW-GN-297"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "明确变量",
              "设对照",
              "写步骤",
              "出结论"
            ],
            "detail": "变量控制、对照设计与结论表述。先审题干限制，再按步骤写全得分点。",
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
          "id": "SW-T-DA-Q05",
          "term": "环境因素曲线题",
          "form": "选择/解答",
          "gloss": "光强、CO₂、温度、O₂ 对代谢速率的影响",
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1000",
              "SW-C-1001",
              "SW-GN-042"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "读坐标",
              "找拐点平台",
              "判限制因素"
            ],
            "detail": "光强、CO₂、温度、O₂ 对代谢速率的影响。先审题干限制，再按步骤写全得分点。",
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
          "id": "SW-T-DA-M01",
          "term": "对照实验变量控制",
          "gloss": "先定自变量、因变量与无关变量，再设对照和重复",
          "steps": [
            "明确自变量",
            "定因变量观测指标",
            "控制无关变量",
            "设对照与重复"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-055",
              "SW-GN-291",
              "SW-GN-292",
              "SW-GN-297"
            ],
            "quiz": [],
            "method": "sw-m-01"
          },
          "deep": {
            "detail": "变量控制是实验题得分核心，结论必须限定在实验条件内。",
            "pitfalls": [
              "跳过条件判断直接套过程结论",
              "漏写条件、单位或操作顺序"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-M02",
          "term": "图像曲线拐点读数",
          "gloss": "先读坐标含义，再找拐点、平台与限制因素",
          "steps": [
            "读横纵坐标",
            "看起点与拐点",
            "判平台限制因素",
            "对应过程解释"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1000",
              "SW-C-1001"
            ],
            "quiz": [],
            "method": "sw-m-03"
          },
          "deep": {
            "detail": "拐点是某个因素成为限制的转折，平台不是停止反应而是受另一因素限制。",
            "pitfalls": [
              "跳过条件判断直接套过程结论",
              "漏写条件、单位或操作顺序"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-M03",
          "term": "光合与呼吸净总值换算",
          "gloss": "总光合=净光合+呼吸；真光合与表观光合区分",
          "steps": [
            "标总/净/呼吸",
            "找曲线对应",
            "列式换算",
            "写单位结论"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-1001",
              "SW-C-0997"
            ],
            "quiz": [],
            "method": "sw-m-07"
          },
          "deep": {
            "detail": "净光合是植物实际积累，总光合是制造总量，呼吸消耗要加回。",
            "pitfalls": [
              "跳过条件判断直接套过程结论",
              "漏写条件、单位或操作顺序"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-M04",
          "term": "实验结论规范表述",
          "gloss": "结论限定条件、写清因果关系、与假设呼应",
          "steps": [
            "回扣假设",
            "写自变量与因变量关系",
            "加限定条件",
            "避免绝对化"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-317"
            ],
            "quiz": [],
            "method": "sw-m-06"
          },
          "deep": {
            "detail": "结论不是现象复述，要回答实验假设成立与否。",
            "pitfalls": [
              "跳过条件判断直接套过程结论",
              "漏写条件、单位或操作顺序"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-DA-M05",
          "term": "酶促反应曲线三看",
          "gloss": "看横轴自变量，看峰/平台/陡降，再定限制因素或失活",
          "steps": [
            "认横轴纵轴",
            "找最适点/平台",
            "判限制或失活",
            "写条件结论"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "KP-20261221-SW-06",
              "SW-C-0994",
              "SW-C-1000"
            ],
            "quiz": [],
            "method": "MS-20261221-SW-04"
          },
          "deep": {
            "detail": "低温抑制可恢复，高温与过酸过碱使酶变性失活；平台表示另一因素成为限制。",
            "pitfalls": [
              "把高温失活与低温抑制混为一谈",
              "把底物浓度曲线的平台说成酶失活"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "lab-catalog",
          "mode": "看图",
          "why": "对照实验目录查酶、呼吸与光合相关实验设计",
          "at": [
            "SW-T-DA-E01",
            "SW-T-DA-E03",
            "SW-T-DA-E04"
          ]
        },
        {
          "tool": "graph",
          "mode": "看图",
          "why": "光合呼吸影响因素曲线与拐点",
          "at": [
            "SW-T-DA-D05",
            "SW-T-DA-Q02",
            "SW-T-DA-Q05",
            "SW-T-DA-M02",
            "SW-T-DA-C01"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "净光合/总光合与能量换算",
          "at": [
            "SW-T-DA-D05",
            "SW-T-DA-C01",
            "SW-T-DA-Q03",
            "SW-T-DA-M03"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "实验设计与过程链步骤草稿",
          "at": [
            "SW-T-DA-Q01",
            "SW-T-DA-Q03",
            "SW-T-DA-Q04",
            "SW-T-DA-M01",
            "SW-T-DA-M04"
          ]
        }
      ],
      "openSlots": [
        {
          "id": "SW-T-DA-S01",
          "kind": "figure",
          "name": "光合与呼吸过程流程图",
          "at": [
            "SW-T-DA-D03",
            "SW-T-DA-E03",
            "SW-T-DA-E04"
          ],
          "status": "open",
          "accept": "补场所—物质—能量流程图，标光反应/暗反应与呼吸阶段"
        },
        {
          "id": "SW-T-DA-S02",
          "kind": "figure",
          "name": "影响因素曲线图集",
          "at": [
            "SW-T-DA-D05",
            "SW-T-DA-M02"
          ],
          "status": "open",
          "accept": "补光强/CO₂/温度/O₂ 曲线与拐点标注"
        },
        {
          "id": "SW-T-DA-S03",
          "kind": "card",
          "name": "酶活性实验卡",
          "at": [
            "SW-T-DA-D06",
            "SW-T-DA-E01",
            "SW-T-DA-C02"
          ],
          "status": "filled",
          "accept": "补专一性/温度/pH 对照实验卡"
        },
        {
          "id": "SW-T-DA-S04",
          "kind": "card",
          "name": "净光合与总光合换算卡",
          "at": [
            "SW-T-DA-C01",
            "SW-T-DA-M03"
          ],
          "status": "open",
          "accept": "补公式、曲线读数与例题卡"
        },
        {
          "id": "SW-T-DA-S05",
          "kind": "card",
          "name": "有氧与无氧呼吸对照小表",
          "at": [
            "SW-T-DA-E03"
          ],
          "status": "open",
          "accept": "同构字段对照表（场所/条件/产物/能量）"
        }
      ]
    },
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "SW-T-XB",
      "subject": "SW",
      "title": "细胞生物学专题",
      "archetype": "object-matrix",
      "face": "term-zh",
      "volume": "必修一",
      "boardIds": [
        "SW-B01"
      ],
      "chapterIds": [
        "SW-C1",
        "SW-C2",
        "SW-C3",
        "SW-C4",
        "SW-C6"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第五批样板）：模板 A2 对象-维度矩阵（细胞结构同构可比，表格合适）；面/注/深三层；face=term-zh；只引用 content 既有生物卡；隔离题库不挂题。；2026-12-21 WeduLab 吸收样板：补细胞膜结构与功能、物质跨膜运输方式、分泌蛋白合成运输三卡并回填 S01/S02/S03，Q03 挂跨膜判断步骤卡。",
      "summary": "细胞 = 结构 × 功能：细胞膜、细胞核、各细胞器按「结构—功能—分布—实验」四维对照；横向对比能直接看出分工、哪些具膜、哪些原核真核共有，因此本板块用表格。",
      "chain": [
        "定对象（细胞结构/物质/细胞器）",
        "辨结构（膜层数、有无膜、组成）",
        "对功能（分工与协同）",
        "比分布（原核/真核、动植物）",
        "落实验或选项（显微镜、对照实验、识图判断）"
      ],
      "dimensions": [
        {
          "id": "SW-T-XB-D01",
          "term": "结构",
          "sym": "膜层 · 组成",
          "gloss": "几层膜、由什么组成、有哪些亚结构",
          "deep": {
            "algebra": [
              "细胞膜：磷脂双分子层+蛋白质+糖被",
              "细胞器按膜层数归类：双层/单层/无膜"
            ],
            "graph": [
              "结构模式图识别各部件"
            ],
            "pitfalls": [
              "把无膜细胞器（核糖体、中心体）算进生物膜系统",
              "混淆核膜与细胞膜结构"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-315",
              "SW-GN-049",
              "SW-C-0907",
              "KP-20261221-SW-01"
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
          "id": "SW-T-XB-D02",
          "term": "功能",
          "sym": "分工 · 协同",
          "gloss": "每个结构负责什么，分泌蛋白等过程如何协同",
          "deep": {
            "algebra": [
              "分泌蛋白路径：核糖体→内质网→高尔基体→细胞膜（线粒体供能）"
            ],
            "graph": [
              "结构-功能对应图"
            ],
            "pitfalls": [
              "把功能只记成一句话不记协同顺序",
              "忽略线粒体供能与细胞核控制"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0907",
              "SW-GN-282",
              "SW-GN-278",
              "SW-GN-275",
              "SW-GN-285",
              "SW-GN-280",
              "KP-20261221-SW-03"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-XB-D03",
          "term": "分布",
          "sym": "原核 / 真核 · 动 / 植",
          "gloss": "哪些细胞有、哪些细胞没有；原核与真核的根本区别",
          "deep": {
            "algebra": [
              "原核无核膜包被的细胞核、无多数细胞器（除核糖体）",
              "叶绿体、液泡、细胞壁多见于植物细胞"
            ],
            "graph": [
              "原核/真核细胞对比图"
            ],
            "pitfalls": [
              "认为原核细胞没有核糖体",
              "把植物根尖细胞说成有叶绿体"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0891",
              "SW-GN-302",
              "SW-GN-306",
              "SW-GN-283",
              "SW-GN-284"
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
          "id": "SW-T-XB-D04",
          "term": "实验",
          "sym": "显微 · 对照 · 结论",
          "gloss": "显微镜使用、对照实验变量控制、规范表述结论",
          "deep": {
            "algebra": [
              "高倍镜操作：低倍找→移中央→换高倍→调细准焦螺旋",
              "对照实验控制单一变量"
            ],
            "graph": [
              "实验流程与结果对照图"
            ],
            "pitfalls": [
              "高倍镜下用粗准焦螺旋",
              "实验结论超出变量范围"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0893",
              "SW-C-0889",
              "SW-C-0894"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "figure",
            "card:原核真核实验鉴别"
          ]
        }
      ],
      "entities": [
        {
          "id": "SW-T-XB-E01",
          "term": "细胞膜",
          "role": "对象",
          "sym": "phospholipid bilayer",
          "gloss": "脂双分子层+蛋白质+糖被；控制物质进出与信息交流",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-315",
              "KP-20261221-SW-01"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "磷脂双分子层为骨架，蛋白质镶嵌",
              "refs": {
                "cards": [
                  "SW-GN-315",
                  "KP-20261221-SW-01"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "控制物质进出与信息交流",
              "refs": {
                "cards": [
                  "SW-GN-315"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "所有真核细胞都有细胞膜",
              "refs": {
                "cards": [
                  "SW-GN-315"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "流动镶嵌模型；质壁分离实验",
              "refs": {
                "cards": [
                  "SW-GN-315"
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
            "detail": "细胞膜以磷脂双分子层为骨架，控制物质进出并完成信息交流。",
            "pitfalls": [
              "细胞膜功能只写保护",
              "流动镶嵌模型与静态模型混淆"
            ]
          }
        },
        {
          "id": "SW-T-XB-E02",
          "term": "细胞核",
          "role": "对象",
          "sym": "nucleus",
          "gloss": "核膜、核孔、核仁、染色质；遗传信息库与控制中心",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-284",
              "SW-C-0909"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "核膜、核孔、核仁、染色质",
              "refs": {
                "cards": [
                  "SW-GN-284",
                  "SW-C-0909"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "遗传信息库与代谢控制中心",
              "refs": {
                "cards": [
                  "SW-C-0909"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "真核细胞有核（成熟红细胞无核）",
              "refs": {
                "cards": [
                  "SW-GN-284",
                  "SW-C-0909"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "伞藻嫁接与核移植实验",
              "refs": {
                "cards": [
                  "SW-GN-284",
                  "SW-C-0909"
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
            "detail": "细胞核含核膜、核孔、核仁、染色质，是遗传信息库和代谢控制中心。",
            "pitfalls": [
              "核孔允许所有物质自由通过",
              "成熟红细胞有细胞核"
            ]
          }
        },
        {
          "id": "SW-T-XB-E03",
          "term": "线粒体",
          "role": "对象",
          "sym": "mitochondrion",
          "gloss": "双层膜，内膜折叠成嵴；有氧呼吸主要场所",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-282"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "双层膜、嵴、基质",
              "refs": {
                "cards": [
                  "SW-GN-282"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "有氧呼吸主要场所",
              "refs": {
                "cards": [
                  "SW-GN-282"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "动植物细胞都有",
              "refs": {
                "cards": [
                  "SW-GN-282"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "健那绿染色观察",
              "refs": {
                "cards": [
                  "SW-GN-282"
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
            "detail": "线粒体是双层膜细胞器，内膜形成嵴，是有氧呼吸主要场所。",
            "pitfalls": [
              "线粒体基质与内膜功能混",
              "所有细胞都有线粒体绝对化"
            ]
          }
        },
        {
          "id": "SW-T-XB-E04",
          "term": "叶绿体",
          "role": "对象",
          "sym": "chloroplast",
          "gloss": "双层膜，类囊体堆叠成基粒；光合作用场所",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-277"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "双层膜、类囊体、基质",
              "refs": {
                "cards": [
                  "SW-GN-277"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "光合作用场所",
              "refs": {
                "cards": [
                  "SW-GN-277"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "绿色植物叶肉细胞与幼茎",
              "refs": {
                "cards": [
                  "SW-GN-277"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "色素提取与叶绿体观察",
              "refs": {
                "cards": [
                  "SW-GN-277"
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
            "detail": "叶绿体双层膜，类囊体薄膜进行光反应，基质进行暗反应。",
            "pitfalls": [
              "光反应在基质",
              "色素只分布于基质"
            ]
          }
        },
        {
          "id": "SW-T-XB-E05",
          "term": "内质网",
          "role": "对象",
          "sym": "endoplasmic reticulum",
          "gloss": "单层膜网状；蛋白质加工与脂质合成",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-275"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "单层膜网状结构",
              "refs": {
                "cards": [
                  "SW-GN-275"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "蛋白质加工与脂质合成",
              "refs": {
                "cards": [
                  "SW-GN-275"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "动植物细胞都有",
              "refs": {
                "cards": [
                  "SW-GN-275"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "分泌蛋白同位素示踪",
              "refs": {
                "cards": [
                  "SW-GN-275"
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
            "detail": "内质网参与蛋白质加工、脂质合成与运输。",
            "pitfalls": [
              "内质网与高尔基体功能混",
              "粗面与滑面内质网不分"
            ]
          }
        },
        {
          "id": "SW-T-XB-E06",
          "term": "高尔基体",
          "role": "对象",
          "sym": "Golgi apparatus",
          "gloss": "单层膜囊泡；蛋白质加工分类包装与发送",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-285"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "单层膜囊泡",
              "refs": {
                "cards": [
                  "SW-GN-285"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "加工分类包裹；植物细胞壁形成",
              "refs": {
                "cards": [
                  "SW-GN-285"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "动植物细胞都有",
              "refs": {
                "cards": [
                  "SW-GN-285"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "分泌蛋白运输路径",
              "refs": {
                "cards": [
                  "SW-GN-285"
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
            "detail": "高尔基体加工、分类、包裹蛋白质，植物细胞参与细胞壁形成。",
            "pitfalls": [
              "高尔基体只存在于动物",
              "分泌蛋白不经过高尔基体"
            ]
          }
        },
        {
          "id": "SW-T-XB-E07",
          "term": "核糖体",
          "role": "对象",
          "sym": "ribosome",
          "gloss": "无膜；蛋白质合成场所（原核真核共有）",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-278"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "无膜，大小亚基组成",
              "refs": {
                "cards": [
                  "SW-GN-278"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "蛋白质合成场所",
              "refs": {
                "cards": [
                  "SW-GN-278"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "原核与真核细胞都有",
              "refs": {
                "cards": [
                  "SW-GN-278",
                  "SW-C-0891"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "同位素标记追踪",
              "refs": {
                "cards": [
                  "SW-GN-278"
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
            "detail": "核糖体无膜，是蛋白质合成场所。",
            "pitfalls": [
              "核糖体有膜",
              "原核细胞没有核糖体"
            ]
          }
        },
        {
          "id": "SW-T-XB-E08",
          "term": "溶酶体",
          "role": "对象",
          "sym": "lysosome",
          "gloss": "单层膜；含多种水解酶，分解衰老损伤细胞器",
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-280"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "单层膜，含酸性水解酶",
              "refs": {
                "cards": [
                  "SW-GN-280"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "消化分解与细胞自噬",
              "refs": {
                "cards": [
                  "SW-GN-280"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "动物细胞为主",
              "refs": {
                "cards": [
                  "SW-GN-280"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "吞噬细胞消化实验",
              "refs": {
                "cards": [
                  "SW-GN-280"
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
            "detail": "溶酶体含水解酶，分解衰老细胞器与吞噬物质。",
            "pitfalls": [
              "溶酶体在植物细胞不存在",
              "溶酶体水解酶在中性环境最适"
            ]
          }
        },
        {
          "id": "SW-T-XB-E09",
          "term": "液泡",
          "role": "对象",
          "sym": "vacuole",
          "gloss": "单层膜；植物细胞典型，内含细胞液",
          "level": "minor",
          "refs": {
            "cards": [
              "SW-GN-279",
              "SW-GN-045"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "单层膜与细胞液",
              "refs": {
                "cards": [
                  "SW-GN-279",
                  "SW-GN-045"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "调节渗透、储存物质",
              "refs": {
                "cards": [
                  "SW-GN-279",
                  "SW-GN-045"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "成熟植物细胞",
              "refs": {
                "cards": [
                  "SW-GN-279",
                  "SW-GN-045"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "质壁分离与液泡色素",
              "refs": {
                "cards": [
                  "SW-GN-279",
                  "SW-GN-045"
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
            "detail": "液泡含细胞液，调节渗透、储存色素与物质。",
            "pitfalls": [
              "液泡只看作储水",
              "质壁分离中液泡膜不算原生质层"
            ]
          }
        },
        {
          "id": "SW-T-XB-E10",
          "term": "中心体",
          "role": "对象",
          "sym": "centrosome",
          "gloss": "无膜；动物与低等植物细胞，参与纺锤体形成",
          "level": "minor",
          "refs": {
            "cards": [
              "SW-GN-274"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "无膜，两个中心粒",
              "refs": {
                "cards": [
                  "SW-GN-274"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "有丝分裂形成纺锤体",
              "refs": {
                "cards": [
                  "SW-GN-274"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "动物细胞与低等植物",
              "refs": {
                "cards": [
                  "SW-GN-274"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D04",
              "line": "观察有丝分裂",
              "refs": {
                "cards": [
                  "SW-GN-274"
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
            "detail": "中心体无膜，由两个中心粒组成，参与纺锤体形成。",
            "pitfalls": [
              "高等植物有中心体",
              "中心体有膜"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "SW-T-XB-C01",
          "term": "生物膜系统",
          "kind": "综合",
          "sym": "膜结构 + 功能区室化",
          "gloss": "细胞膜、核膜、细胞器膜共同构成，分工协同",
          "deep": {
            "algebra": [
              "膜结构组成与转化：内质网出芽→高尔基体→细胞膜",
              "无膜细胞器不计入"
            ],
            "graph": [
              "膜系统联系图"
            ],
            "pitfalls": [
              "把核糖体、中心体算入生物膜系统",
              "忽略原核细胞只有细胞膜"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-315",
              "SW-C-0907",
              "KP-20261221-SW-03"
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
          "id": "SW-T-XB-C02",
          "term": "原核与真核细胞",
          "kind": "综合",
          "sym": "nucleus / no nucleus",
          "gloss": "根本区别是核膜包被的细胞核；原核只有核糖体",
          "deep": {
            "algebra": [
              "比较表：细胞核、细胞器、细胞壁、增殖方式"
            ],
            "graph": [
              "结构对照图"
            ],
            "pitfalls": [
              "认为原核无核糖体",
              "把蓝细菌当真菌"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0891",
              "SW-GN-302",
              "SW-GN-306"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:原核与真核细胞对照",
            "quiz",
            "figure"
          ]
        }
      ],
      "exam": [
        {
          "id": "SW-T-XB-Q01",
          "term": "细胞器识别与分工",
          "form": "选择",
          "gloss": "看结构识名称、对功能判选项、排分工协同顺序",
          "deep": {
            "steps": [
              "看膜层数与亚结构定名称",
              "对功能",
              "核对分工与协同（分泌蛋白）"
            ],
            "algebra": [
              "膜层数/无膜归类；特征结构对应"
            ],
            "graph": [
              "细胞亚显微结构模式图识别"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-049",
              "SW-C-0907",
              "SW-GN-282",
              "SW-GN-277",
              "SW-GN-278",
              "SW-GN-275",
              "SW-GN-285",
              "SW-GN-280"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SW-T-XB-Q02",
          "term": "原核与真核判断",
          "form": "选择",
          "gloss": "抓细胞核与细胞器差异，按物种分类逐项判断",
          "deep": {
            "steps": [
              "找细胞核/核膜",
              "看是否有核糖体以外的细胞器",
              "按类别判原核或真核"
            ],
            "algebra": [
              "原核：细菌、蓝细菌等；真核：动物、植物、真菌等"
            ],
            "graph": [
              "结构对照图"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0891",
              "SW-GN-302",
              "SW-GN-306",
              "SW-GN-278"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SW-T-XB-Q03",
          "term": "物质跨膜运输方式",
          "form": "选择",
          "gloss": "看物质类别、顺逆浓度、转运蛋白与耗能四问定方式",
          "deep": {
            "steps": [
              "判物质类别（小分子/离子 vs 大分子/颗粒）",
              "判方向（顺/逆浓度梯度）",
              "判转运蛋白与耗能",
              "定方式并回代条件自查"
            ],
            "algebra": [
              "自由扩散、协助扩散、主动运输、胞吞胞吐的条件对照"
            ],
            "graph": [
              "跨膜运输方式对照表（本项适合表格）"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-GN-034",
              "SW-GN-308",
              "SW-GN-311",
              "SW-GN-312",
              "KP-20261221-SW-02"
            ],
            "quiz": [],
            "method": "MS-20261221-SW-01"
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SW-T-XB-Q04",
          "term": "显微镜与实验",
          "form": "填空/选择",
          "gloss": "高倍镜操作步骤、对照实验变量与规范结论",
          "deep": {
            "steps": [
              "低倍找到目标移中央",
              "换高倍镜",
              "调细准焦螺旋",
              "按单一变量原则写结论"
            ],
            "algebra": [
              "操作顺序与变量控制表述"
            ],
            "graph": [
              "视野中物像移动方向（偏哪移哪）"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0893",
              "SW-C-0889",
              "SW-C-0894"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SW-T-XB-Q05",
          "term": "细胞中的元素与化合物",
          "form": "选择",
          "gloss": "元素含量、水的存在形式、无机盐功能",
          "deep": {
            "steps": [
              "区分含量最多元素/最多元素/基本元素",
              "区分自由水与结合水比例意义",
              "记无机盐存在形式与功能"
            ],
            "algebra": [
              "元素含量排序与化合物含量排序"
            ],
            "graph": [
              "元素/化合物含量柱状图"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "SW-C-0894",
              "SW-C-0895",
              "SW-GN-013",
              "SW-GN-019",
              "SW-C-0896"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        }
      ],
      "methods": [
        {
          "id": "SW-T-XB-M01",
          "term": "对照实验变量控制",
          "gloss": "明确自变量、因变量、无关变量，单一变量原则",
          "steps": [
            "找自变量",
            "定因变量",
            "控无关变量",
            "设对照"
          ],
          "refs": {
            "cards": [
              "SW-C-0893"
            ],
            "quiz": [],
            "method": "sw-m-01"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-XB-M02",
          "term": "实验结论规范表述",
          "gloss": "结论只落在变量关系上，不扩大到无关范围",
          "steps": [
            "对应自变量与因变量",
            "用规范句式写结论",
            "检查是否超出变量"
          ],
          "refs": {
            "cards": [
              "SW-C-0889"
            ],
            "quiz": [],
            "method": "sw-m-06"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "SW-T-XB-M03",
          "term": "图像曲线拐点读数",
          "gloss": "曲线拐点、斜率与平台对应结构/功能或环境因素变化",
          "steps": [
            "读横纵坐标",
            "找拐点与平台",
            "联系生理过程解释"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": "sw-m-03"
          },
          "gap": [
            "card",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "SW-T-XB-M04",
          "term": "跨膜运输方式判断",
          "gloss": "按类别、方向、转运蛋白、能量四问判定运输方式",
          "steps": [
            "判类别",
            "判方向",
            "判转运蛋白",
            "判能量"
          ],
          "refs": {
            "cards": [
              "KP-20261221-SW-02",
              "KP-20261220-SW-09"
            ],
            "quiz": [],
            "method": "MS-20261221-SW-01"
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "lab-bio",
          "mode": "看图",
          "why": "显微镜操作与细胞结构观察在生物实验台完成",
          "at": [
            "SW-T-XB-E01",
            "SW-T-XB-E03",
            "SW-T-XB-E04"
          ]
        },
        {
          "tool": "lab-catalog",
          "mode": "看图",
          "why": "按实验目录查观察与制片步骤",
          "at": [
            "SW-T-XB-E01",
            "SW-T-XB-E02",
            "SW-T-XB-E05"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "细胞结构识别与实验题步骤核对",
          "at": [
            "SW-T-XB-Q01",
            "SW-T-XB-Q04",
            "SW-T-XB-M01"
          ]
        },
        {
          "tool": "graph",
          "mode": "看图",
          "why": "细胞结构模式图与曲线图对照",
          "at": [
            "SW-T-XB-D01",
            "SW-T-XB-Q05",
            "SW-T-XB-M03"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "物质跨膜运输方式条件核对与简单计算",
          "at": [
            "SW-T-XB-Q03"
          ]
        }
      ],
      "revision": 5,
      "updated": "2026-12-21",
      "openSlots": [
        {
          "id": "SW-T-XB-S01",
          "kind": "card",
          "name": "细胞膜结构与功能",
          "at": [
            "SW-T-XB-E01",
            "SW-T-XB-D01"
          ],
          "status": "filled",
          "accept": "补流动镶嵌模型与功能卡"
        },
        {
          "id": "SW-T-XB-S02",
          "kind": "card",
          "name": "物质跨膜运输方式",
          "at": [
            "SW-T-XB-Q03"
          ],
          "status": "filled",
          "accept": "补自由扩散/协助扩散/主动运输/胞吞胞吐对照卡"
        },
        {
          "id": "SW-T-XB-S03",
          "kind": "card",
          "name": "分泌蛋白合成运输",
          "at": [
            "SW-T-XB-C01"
          ],
          "status": "filled",
          "accept": "补核糖体→内质网→高尔基体→细胞膜路径卡"
        },
        {
          "id": "SW-T-XB-S04",
          "kind": "figure",
          "name": "细胞亚显微结构模式图",
          "at": [
            "SW-T-XB-D01",
            "SW-T-XB-Q01"
          ],
          "status": "open",
          "accept": "资源线绘制并配图注"
        }
      ]
    }
  ]
};
