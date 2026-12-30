/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/HX */
window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-HX"]={"schema":"workbench/topics/v1","version":"1.0.0"};
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["HX"] = {
  "schemaVersion": 2,
  "subject": "HX",
  "name": "化学",
  "topics": [
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "HX-T-JG",
      "subject": "HX",
      "title": "结构化学专题",
      "archetype": "object-matrix",
      "face": "term-en",
      "volume": "必修一（第四章层）",
      "boardIds": [
        "HX-B02"
      ],
      "chapterIds": [
        "HX-C4"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第二批复核调整）：对象-维度矩阵；当前只落必修一第四章层（原子结构、周期律、化学键）；选必 2 分子结构与晶体列后置槽位；face=term-en；隔离题库不挂题。",
      "summary": "结构化学 = 原子结构与周期表位置决定元素性质，化学键决定物质类别；先看结构再看键，性质与化学用语都是这个结构的外在表现。 结构化学 = 原子结构 × 周期表位置 × 元素周期律 × 化学键 × 化学用语：相似对象同字段对比，用对象-维度矩阵呈现；先看结构，再推位置、键型、性质与用语。",
      "revision": 5,
      "updated": "2026-12-22",
      "chain": [
        "看原子结构（质子/中子/电子层）",
        "定周期表位置（周期/族）",
        "判键型与类别（离子/共价）",
        "比性质递变（半径/金非属）",
        "写化学用语（电子式/结构式）"
      ],
      "dimensions": [
        {
          "id": "HX-T-JG-D01",
          "term": "原子结构与核素",
          "sym": "Z · A · n · electron configuration",
          "gloss": "质子数决定元素，质量数=质子数+中子数，电子按能层能级排布",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-088",
              "HX-GN-089",
              "HX-GN-094",
              "HX-GN-095",
              "HX-GN-181",
              "HX-GN-184",
              "HX-GN-187",
              "HX-GN-194",
              "HX-GN-195",
              "HX-GN-228"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "质子数相同中子数不同的原子互为同位素；核外电子按能量最低原理、泡利原理、洪特规则排布。",
            "pitfalls": [
              "把同位素当同素异形体",
              "电子排布式未按能级顺序"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-D02",
          "term": "周期表位置",
          "sym": "period · group",
          "gloss": "周期数=电子层数，主族序数=最外层电子数",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-010",
              "HX-GN-020",
              "HX-GN-090",
              "HX-GN-189",
              "HX-C-0773"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "短周期为1–3周期；由电子层数定周期，由最外层电子数定主族。",
            "pitfalls": [
              "把族序数当最外层电子数用于副族"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-D03",
          "term": "元素周期律",
          "sym": "radius · metallic · nonmetallic",
          "gloss": "同周期从左到右半径减小、金属性减弱非金属性增强；同主族从上到下相反",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-014",
              "HX-GN-182",
              "HX-GN-183",
              "HX-GN-190",
              "HX-GN-227",
              "HX-GN-242",
              "HX-C-0774",
              "HX-C-0775"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "比较半径先看电子层数再看核电荷数；金属性看失电子能力，非金属性看得电子能力。",
            "pitfalls": [
              "仅凭核电荷数判断半径",
              "金属性/非金属性强弱比较依据记混"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-D04",
          "term": "化学键与物质类别",
          "sym": "ionic bond · covalent bond",
          "gloss": "离子键是阴阳离子静电作用，共价键是共用电子对；极性/非极性看共用电子对是否偏移",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-011",
              "HX-GN-012",
              "HX-GN-013",
              "HX-GN-015",
              "HX-GN-018",
              "HX-GN-021",
              "HX-GN-191",
              "HX-GN-192",
              "HX-GN-193",
              "HX-GN-196",
              "HX-GN-220",
              "HX-GN-221",
              "HX-C-0776",
              "HX-C-0777",
              "HX-C-0778"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "离子化合物一定含离子键，可能含共价键；共价化合物只含共价键。极性键与非极性键看同种/不同种原子。",
            "pitfalls": [
              "离子化合物中不含共价键的绝对化",
              "共价化合物写成离子化合物"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-D05",
          "term": "化学用语",
          "sym": "Lewis structure · structural formula",
          "gloss": "电子式、结构式、化学式与物质类别的对应",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-017",
              "HX-GN-019",
              "HX-C-0778"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "电子式要标出最外层电子与离子电荷；结构式用短线代替共用电子对。",
            "pitfalls": [
              "电子式漏标电荷或孤对电子",
              "结构式把离子键画成共用线"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "entities": [
        {
          "id": "HX-T-JG-E01",
          "term": "原子结构",
          "role": "对象",
          "sym": "Z, A, shells, orbitals",
          "gloss": "原子核、质子、中子、电子层、能级与核外电子排布",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-088",
              "HX-GN-094",
              "HX-GN-095",
              "HX-GN-181",
              "HX-GN-194",
              "HX-GN-195",
              "HX-C-0779",
              "HX-C-0780"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-JG-D01",
              "line": "质子、中子、电子层、能级、排布",
              "refs": {
                "cards": [
                  "HX-GN-194",
                  "HX-GN-089"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D02",
              "line": "电子层数等于周期数",
              "refs": {
                "cards": [
                  "HX-GN-088",
                  "HX-GN-094",
                  "HX-GN-095",
                  "HX-GN-181",
                  "HX-GN-194",
                  "HX-GN-195",
                  "HX-C-0779",
                  "HX-C-0780"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D03",
              "line": "最外层电子数决定得失电子",
              "refs": {
                "cards": [
                  "HX-GN-088",
                  "HX-GN-094",
                  "HX-GN-095",
                  "HX-GN-181",
                  "HX-GN-194",
                  "HX-GN-195",
                  "HX-C-0779",
                  "HX-C-0780"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D04",
              "line": "金属/非金属原子成键倾向",
              "refs": {
                "cards": [
                  "HX-GN-088",
                  "HX-GN-094",
                  "HX-GN-095",
                  "HX-GN-181",
                  "HX-GN-194",
                  "HX-GN-195",
                  "HX-C-0779",
                  "HX-C-0780"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D05",
              "line": "原子结构示意图与电子排布式",
              "refs": {
                "cards": [
                  "HX-GN-088",
                  "HX-GN-094",
                  "HX-GN-095",
                  "HX-GN-181",
                  "HX-GN-194",
                  "HX-GN-195",
                  "HX-C-0779",
                  "HX-C-0780"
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
            "detail": "原子结构由质子、中子、电子层与能级组成；核素与同位素看质子数和中子数。",
            "pitfalls": [
              "同位素与同素异形体混淆",
              "电子排布式不按能级顺序"
            ],
            "steps": [
              "看「原子结构与核素」：质子、中子、电子层、能级、排布",
              "看「周期表位置」：电子层数等于周期数",
              "看「元素周期律」：最外层电子数决定得失电子"
            ]
          }
        },
        {
          "id": "HX-T-JG-E02",
          "term": "元素周期表",
          "role": "对象",
          "sym": "periodic table",
          "gloss": "周期、族、分区与位置",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-010",
              "HX-GN-020",
              "HX-GN-189",
              "HX-C-0773"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-JG-D01",
              "line": "周期表按原子序数排列",
              "refs": {
                "cards": [
                  "HX-GN-010",
                  "HX-GN-020",
                  "HX-GN-189",
                  "HX-C-0773"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D02",
              "line": "周期、族、分区与位置",
              "refs": {
                "cards": [
                  "HX-C-0773"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D03",
              "line": "同周期/同主族的相对位置",
              "refs": {
                "cards": [
                  "HX-GN-010",
                  "HX-GN-020",
                  "HX-GN-189",
                  "HX-C-0773"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D04",
              "line": "金属区与非金属区",
              "refs": {
                "cards": [
                  "HX-GN-010",
                  "HX-GN-020",
                  "HX-GN-189",
                  "HX-C-0773"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D05",
              "line": "元素符号与位置表示",
              "refs": {
                "cards": [
                  "HX-GN-010",
                  "HX-GN-020",
                  "HX-GN-189",
                  "HX-C-0773"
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
            "detail": "元素周期表按原子序数排列，周期数=电子层数、主族序数=最外层电子数。",
            "pitfalls": [
              "副族元素直接用最外层电子数判族",
              "周期表分区看错"
            ],
            "steps": [
              "看「原子结构与核素」：周期表按原子序数排列",
              "看「周期表位置」：周期、族、分区与位置",
              "看「元素周期律」：同周期/同主族的相对位置"
            ]
          }
        },
        {
          "id": "HX-T-JG-E03",
          "term": "元素周期律",
          "role": "对象",
          "sym": "radius · metallic · nonmetallic",
          "gloss": "同周期/同主族性质递变规律",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-182",
              "HX-GN-183",
              "HX-GN-190",
              "HX-GN-227",
              "HX-GN-242",
              "HX-C-0774",
              "HX-C-0775"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-JG-D01",
              "line": "核电荷数递增引起结构变化",
              "refs": {
                "cards": [
                  "HX-GN-182",
                  "HX-GN-183",
                  "HX-GN-190",
                  "HX-GN-227",
                  "HX-GN-242",
                  "HX-C-0774",
                  "HX-C-0775"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D02",
              "line": "位置决定递变方向",
              "refs": {
                "cards": [
                  "HX-GN-182",
                  "HX-GN-183",
                  "HX-GN-190",
                  "HX-GN-227",
                  "HX-GN-242",
                  "HX-C-0774",
                  "HX-C-0775"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D03",
              "line": "半径、金属性、非金属性递变",
              "refs": {
                "cards": [
                  "HX-GN-227",
                  "HX-C-0774"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D04",
              "line": "金属性即失电子能力",
              "refs": {
                "cards": [
                  "HX-GN-182",
                  "HX-GN-183",
                  "HX-GN-190",
                  "HX-GN-227",
                  "HX-GN-242",
                  "HX-C-0774",
                  "HX-C-0775"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D05",
              "line": "用化学式与比较结论表达",
              "refs": {
                "cards": [
                  "HX-GN-182",
                  "HX-GN-183",
                  "HX-GN-190",
                  "HX-GN-227",
                  "HX-GN-242",
                  "HX-C-0774",
                  "HX-C-0775"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:周期律递变表"
          ],
          "deep": {
            "detail": "元素周期律由核电荷数递增引起；半径、金属性、非金属性递变都要带条件比较。",
            "pitfalls": [
              "只凭核电荷数比半径",
              "金属性/非金属性强弱依据记反"
            ],
            "steps": [
              "看「原子结构与核素」：核电荷数递增引起结构变化",
              "看「周期表位置」：位置决定递变方向",
              "看「元素周期律」：半径、金属性、非金属性递变"
            ]
          }
        },
        {
          "id": "HX-T-JG-E04",
          "term": "化学键",
          "role": "对象",
          "sym": "ionic / covalent / polar / nonpolar",
          "gloss": "离子键、共价键、极性键、非极性键与 σ/π 键",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-011",
              "HX-GN-012",
              "HX-GN-015",
              "HX-GN-021",
              "HX-GN-192",
              "HX-GN-196",
              "HX-GN-220",
              "HX-GN-221",
              "HX-C-0777"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-JG-D01",
              "line": "最外层电子参与成键",
              "refs": {
                "cards": [
                  "HX-GN-011",
                  "HX-GN-012",
                  "HX-GN-015",
                  "HX-GN-021",
                  "HX-GN-192",
                  "HX-GN-196",
                  "HX-GN-220",
                  "HX-GN-221",
                  "HX-C-0777"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D02",
              "line": "周期表两端元素形成离子键",
              "refs": {
                "cards": [
                  "HX-GN-011",
                  "HX-GN-012",
                  "HX-GN-015",
                  "HX-GN-021",
                  "HX-GN-192",
                  "HX-GN-196",
                  "HX-GN-220",
                  "HX-GN-221",
                  "HX-C-0777"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D03",
              "line": "同周期元素键型变化",
              "refs": {
                "cards": [
                  "HX-GN-011",
                  "HX-GN-012",
                  "HX-GN-015",
                  "HX-GN-021",
                  "HX-GN-192",
                  "HX-GN-196",
                  "HX-GN-220",
                  "HX-GN-221",
                  "HX-C-0777"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D04",
              "line": "离子键、共价键、极性",
              "refs": {
                "cards": [
                  "HX-GN-192",
                  "HX-GN-012"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D05",
              "line": "电子式与结构式表示",
              "refs": {
                "cards": [
                  "HX-GN-011",
                  "HX-GN-012",
                  "HX-GN-015",
                  "HX-GN-021",
                  "HX-GN-192",
                  "HX-GN-196",
                  "HX-GN-220",
                  "HX-GN-221",
                  "HX-C-0777"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz"
          ],
          "deep": {
            "detail": "化学键分离子键、共价键、极性/非极性键；键型决定物质类别与性质。",
            "pitfalls": [
              "离子化合物中一定不含共价键",
              "共价化合物写成离子化合物"
            ],
            "steps": [
              "看「原子结构与核素」：最外层电子参与成键",
              "看「周期表位置」：周期表两端元素形成离子键",
              "看「元素周期律」：同周期元素键型变化"
            ]
          }
        },
        {
          "id": "HX-T-JG-E05",
          "term": "物质类别与化学用语",
          "role": "对象",
          "sym": "ionic compound / covalent compound / Lewis structure",
          "gloss": "离子化合物、共价化合物、电子式与结构式",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-017",
              "HX-GN-018",
              "HX-GN-019",
              "HX-GN-191",
              "HX-C-0776",
              "HX-C-0778"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-JG-D01",
              "line": "原子构成单质与化合物",
              "refs": {
                "cards": [
                  "HX-GN-017",
                  "HX-GN-018",
                  "HX-GN-019",
                  "HX-GN-191",
                  "HX-C-0776",
                  "HX-C-0778"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D02",
              "line": "周期表中元素组成物质",
              "refs": {
                "cards": [
                  "HX-GN-017",
                  "HX-GN-018",
                  "HX-GN-019",
                  "HX-GN-191",
                  "HX-C-0776",
                  "HX-C-0778"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D03",
              "line": "同周期元素化合物性质",
              "refs": {
                "cards": [
                  "HX-GN-017",
                  "HX-GN-018",
                  "HX-GN-019",
                  "HX-GN-191",
                  "HX-C-0776",
                  "HX-C-0778"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D04",
              "line": "离子化合物与共价化合物",
              "refs": {
                "cards": [
                  "HX-GN-017",
                  "HX-GN-018",
                  "HX-GN-019",
                  "HX-GN-191",
                  "HX-C-0776",
                  "HX-C-0778"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-JG-D05",
              "line": "电子式、化学式、结构式",
              "refs": {
                "cards": [
                  "HX-GN-017",
                  "HX-GN-019"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:电子式书写规则卡"
          ],
          "deep": {
            "detail": "物质类别与化学用语对应：电子式、结构式、化学式、离子符号要符合键型与化合价。",
            "pitfalls": [
              "电子式漏电子或错标电荷",
              "结构式与分子式混用"
            ],
            "steps": [
              "看「原子结构与核素」：原子构成单质与化合物",
              "看「周期表位置」：周期表中元素组成物质",
              "看「元素周期律」：同周期元素化合物性质"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "HX-T-JG-C01",
          "term": "位置—结构—性质推理",
          "kind": "综合",
          "gloss": "由原子结构推周期表位置，再推性质；或由性质反推元素",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-182",
              "HX-GN-227",
              "HX-C-0773",
              "HX-C-0774"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "写电子排布",
              "定周期族",
              "比性质递变",
              "回代验证"
            ],
            "detail": "由原子结构推周期表位置，再推性质；或由性质反推元素。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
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
          "id": "HX-T-JG-C02",
          "term": "化学键与物质类别判断",
          "kind": "综合",
          "gloss": "由键型判断化合物类别，或由类别推键型",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-018",
              "HX-GN-191",
              "HX-GN-192",
              "HX-C-0778"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看组成元素",
              "判键型",
              "定化合物类别",
              "写电子式"
            ],
            "detail": "由键型判断化合物类别，或由类别推键型。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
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
          "id": "HX-T-JG-Q01",
          "term": "原子结构与电子排布题",
          "form": "选择/填空",
          "gloss": "质子中子电子数、核素、电子排布式",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-181",
              "HX-GN-184",
              "HX-GN-194",
              "HX-GN-195",
              "HX-C-0772"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看Z与A",
              "算中子数",
              "写排布",
              "定位周期族"
            ],
            "detail": "质子中子电子数、核素、电子排布式。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-JG-Q02",
          "term": "周期律比较题",
          "form": "选择",
          "gloss": "比较半径、金属性、非金属性或判断递变",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-182",
              "HX-GN-227",
              "HX-GN-242",
              "HX-C-0774"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "定位置",
              "用递变规律",
              "逐项比",
              "排错"
            ],
            "detail": "比较半径、金属性、非金属性或判断递变。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-JG-Q03",
          "term": "化学键与电子式题",
          "form": "选择/填空",
          "gloss": "判断键型、化合物类别、书写电子式/结构式",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-012",
              "HX-GN-017",
              "HX-GN-192",
              "HX-C-0778"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "判键型",
              "定类别",
              "画电子式",
              "查电荷"
            ],
            "detail": "判断键型、化合物类别、书写电子式/结构式。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-JG-Q04",
          "term": "元素推断综合题",
          "form": "填空/解答",
          "gloss": "由结构性质信息推断元素并回答周期律问题",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-182",
              "HX-GN-190",
              "HX-C-0773"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "找特征信息",
              "猜元素",
              "写结构/位置",
              "验性质"
            ],
            "detail": "由结构性质信息推断元素并回答周期律问题。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-JG-M01",
          "term": "分类研究法",
          "gloss": "按原子、离子、分子、化合物类别归类，用同类性质类推",
          "steps": [
            "读类别定义",
            "核对对象",
            "据同类性质推断",
            "验证"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-018",
              "HX-GN-192",
              "HX-C-0778"
            ],
            "quiz": [],
            "method": "hx-m-01"
          },
          "deep": {
            "detail": "分类研究法把陌生物质归入已有类别再推性质。",
            "pitfalls": [
              "只记性质结论，不核对适用前提",
              "混淆相近对象的结构或条件边界"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-M02",
          "term": "位置—结构—性质三角推断",
          "gloss": "在周期表位置、原子结构、元素性质三者之间互相推",
          "steps": [
            "任知其一",
            "推出另两项",
            "用规律校验",
            "写结论"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-182",
              "HX-C-0773"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "三角推断题通常给电子排布或特征性质，先定位再推性质。",
            "pitfalls": [
              "只记性质结论，不核对适用前提",
              "混淆相近对象的结构或条件边界"
            ]
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-M03",
          "term": "电子式书写法",
          "gloss": "先判键型，再标最外层电子、共用电子对与电荷",
          "steps": [
            "判键型",
            "画原子最外层电子",
            "配对共用或标电荷",
            "检查稳定结构"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-017",
              "HX-GN-019"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "书写电子式要先判断离子还是共价，再处理最外层电子。",
            "pitfalls": [
              "只记性质结论，不核对适用前提",
              "混淆相近对象的结构或条件边界"
            ]
          },
          "gap": [
            "methodRef",
            "quiz",
            "card:电子式书写规则卡"
          ]
        },
        {
          "id": "HX-T-JG-M04",
          "term": "周期律递变比较法",
          "gloss": "先定同周期/同主族，再按递变规律逐项比较",
          "steps": [
            "定相对位置",
            "选比较项",
            "套递变规律",
            "排错"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-227",
              "HX-GN-242",
              "HX-C-0774"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "比较金属性/非金属性要选同一依据，不同依据结论要一致。",
            "pitfalls": [
              "只记性质结论，不核对适用前提",
              "混淆相近对象的结构或条件边界"
            ]
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "HX-T-JG-M05",
          "term": "手性分子判断",
          "gloss": "先找手性碳，再查对称面，最后用镜像旋转判断是否重合",
          "steps": [
            "找手性碳",
            "查对称面",
            "镜像旋转比对",
            "判对映关系"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-165",
              "HX-GN-112"
            ],
            "quiz": [],
            "method": "MS-20261222-HX-03"
          },
          "deep": {
            "detail": "手性判断分两层：局部看手性碳，整体看分子有无对称面；最后用镜像能否旋转重合下结论。",
            "pitfalls": [
              "把双键碳当手性碳",
              "只找一个手性碳就判分子手性"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "lab-model",
          "mode": "看图",
          "why": "元素周期表、原子结构与分子模型直观对照",
          "at": [
            "HX-T-JG-E01",
            "HX-T-JG-E02",
            "HX-T-JG-E04"
          ]
        },
        {
          "tool": "chem",
          "mode": "变形",
          "why": "物质类别与键型判断",
          "at": [
            "HX-T-JG-D01",
            "HX-T-JG-D03",
            "HX-T-JG-D04",
            "HX-T-JG-Q03",
            "HX-T-JG-E04"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "元素推断与周期律比较步骤草稿",
          "at": [
            "HX-T-JG-Q01",
            "HX-T-JG-Q02",
            "HX-T-JG-Q03",
            "HX-T-JG-Q04",
            "HX-T-JG-M02",
            "HX-T-JG-M04"
          ]
        }
      ],
      "openSlots": [
        {
          "id": "HX-T-JG-S01",
          "kind": "figure",
          "name": "原子结构示意图与电子排布卡",
          "at": [
            "HX-T-JG-D01",
            "HX-T-JG-E01",
            "HX-T-JG-Q01"
          ],
          "status": "open",
          "accept": "补原子结构示意图与电子排布例卡"
        },
        {
          "id": "HX-T-JG-S02",
          "kind": "figure",
          "name": "元素周期表分区图",
          "at": [
            "HX-T-JG-D02",
            "HX-T-JG-E02"
          ],
          "status": "open",
          "accept": "补周期表分区与主族标注图"
        },
        {
          "id": "HX-T-JG-S03",
          "kind": "card",
          "name": "周期律递变表",
          "at": [
            "HX-T-JG-D03",
            "HX-T-JG-E03",
            "HX-T-JG-Q02"
          ],
          "status": "open",
          "accept": "补同周期/同主族半径、金属性、非金属性对照表"
        },
        {
          "id": "HX-T-JG-S04",
          "kind": "card",
          "name": "电子式书写规则卡",
          "at": [
            "HX-T-JG-D05",
            "HX-T-JG-E05",
            "HX-T-JG-Q03"
          ],
          "status": "open",
          "accept": "补离子/共价电子式与结构式规则卡"
        },
        {
          "id": "HX-T-JG-S05",
          "kind": "card",
          "name": "分子空间结构与晶体（选修层）",
          "at": [
            "HX-T-JG-D04",
            "HX-T-JG-E04"
          ],
          "status": "open",
          "accept": "选择性必修2 杂化、VSEPR、晶体单独回填，不塞进必修层"
        },
        {
          "id": "HX-T-JG-S06",
          "kind": "method",
          "name": "手性分子判断卡",
          "at": [
            "HX-T-JG-M05"
          ],
          "status": "filled",
          "accept": "补手性碳—对称面—镜像旋转三步卡"
        }
      ]
    },
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "HX-T-SY",
      "subject": "HX",
      "title": "化学实验基础专题",
      "archetype": "process-condition",
      "face": "term-en",
      "volume": "必修一",
      "boardIds": [
        "HX-B07"
      ],
      "chapterIds": [
        "HX-C1",
        "HX-C2",
        "HX-C3"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第二批复核调整：由原「实验与方法」收窄改名）：过程-条件链；只收必修一实验基础，选必实验列后置槽位；face=term-en；隔离题库不挂题。；2026-12-21 WeduLab 吸收样板：补气体制取顺序与错误后果卡并挂 E02/Q02/C01，新增 M05 与制气步骤卡。",
      "summary": "实验基础 = 目的决定装置与顺序，操作产生现象，现象支撑结论，偏差要回到操作里找原因；实验题考的是这条流程链而不是死记仪器名。 实验基础 = 目的 × 装置 × 操作顺序 × 现象 × 结论 × 误差：目的决定装置和顺序，操作产生现象，现象支撑结论，偏差回到操作里找原因。",
      "revision": 6,
      "updated": "2026-12-21",
      "chain": [
        "定实验目的（制备/除杂/检验）",
        "选装置（发生/净化/收集/尾气）",
        "定操作顺序（气密/装药/加热）",
        "记现象做检验（排除干扰）",
        "得结论算误差（n 与 V）"
      ],
      "dimensions": [
        {
          "id": "HX-T-SY-D01",
          "term": "实验目的与方案",
          "sym": "goal & design",
          "gloss": "先明确要制什么、提纯什么或检验什么，再选方案",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "实验设计从目的出发，列出所需试剂、装置、步骤与安全措施。",
            "pitfalls": [
              "方案偏离目的",
              "遗漏安全措施"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-SY-D02",
          "term": "仪器与装置",
          "sym": "apparatus",
          "gloss": "常用仪器选择与发生、净化、收集、尾气装置搭配",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036",
              "HX-GN-137",
              "HX-C-0837"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "固体加热制气选试管/烧瓶+酒精灯；固液不加热选锥形瓶/试管；净化用洗气瓶或干燥管；尾气按溶水/密度处理。",
            "pitfalls": [
              "装置连接方向接反",
              "尾气不处理"
            ]
          },
          "gap": [
            "quiz",
            "figure",
            "card:常用仪器与操作卡"
          ]
        },
        {
          "id": "HX-T-SY-D03",
          "term": "操作顺序",
          "sym": "procedure order",
          "gloss": "检查气密、装药、加热、停止的先后顺序",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0837",
              "KP-20261221-HX-01"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "制气先查气密再装药；加热实验先预热；停止加热前先撤导管防倒吸。",
            "pitfalls": [
              "先装药后查气密",
              "停止加热顺序反致倒吸"
            ]
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-SY-D04",
          "term": "现象与结论",
          "sym": "observation → conclusion",
          "gloss": "颜色、沉淀、气体、状态变化对应结论",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0838"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "现象描述要具体（颜色、沉淀、气体），结论要由现象和目的对应。",
            "pitfalls": [
              "把结论当现象写",
              "现象描述漏条件"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-SY-D05",
          "term": "检验与除杂",
          "sym": "test & impurity removal",
          "gloss": "试剂检验、排除干扰离子、除杂不引入新杂质",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-137",
              "HX-C-0837",
              "HX-C-0838"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "检验 SO₄²⁻ 先加盐酸酸化排除 CO₃²⁻ 等干扰再加 BaCl₂；除杂试剂过量且不引入新杂质。",
            "pitfalls": [
              "检验离子忘排除干扰",
              "除杂顺序颠倒"
            ]
          },
          "gap": [
            "quiz",
            "card:物质检验排除干扰卡"
          ]
        },
        {
          "id": "HX-T-SY-D06",
          "term": "误差分析",
          "sym": "error analysis",
          "gloss": "偏差方向回到溶质、体积或操作偏差判断",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835",
              "KP-20261221-HX-02"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "配制溶液误差看 n 和 V：溶质偏少、定容仰视均使浓度偏低；俯视使 V 偏小浓度偏高。",
            "pitfalls": [
              "仰视俯视方向记反",
              "只看操作不看对 n/V 的影响"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "HX-T-SY-D07",
          "term": "安全与环保",
          "sym": "safety & waste",
          "gloss": "加热、浓酸浓碱、易燃气体与尾气处理安全",
          "level": "minor",
          "refs": {
            "cards": [
              "HX-GN-036"
            ],
            "quiz": []
          },
          "deep": {
            "detail": "实验先看安全提示：防倒吸、防暴沸、防爆炸、尾气吸收与废弃物处理。",
            "pitfalls": [
              "可燃气体未验纯",
              "尾气直接排放"
            ]
          },
          "gap": [
            "quiz",
            "card:实验安全与事故处理卡"
          ]
        }
      ],
      "entities": [
        {
          "id": "HX-T-SY-E01",
          "term": "仪器与基本操作",
          "role": "过程",
          "sym": "funnel · flask · beaker · balance",
          "gloss": "常用仪器用途与过滤、蒸发、称量、定容操作",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835",
              "HX-C-0837"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-SY-D01",
              "line": "依据实验目的选仪器",
              "refs": {
                "cards": [
                  "HX-C-0835",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D02",
              "line": "常用仪器用途与组合",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D03",
              "line": "过滤、蒸发、定容等基本操作",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D04",
              "line": "仪器使用中的现象",
              "refs": {
                "cards": [
                  "HX-C-0835",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D05",
              "line": "检验常用仪器与试剂",
              "refs": {
                "cards": [
                  "HX-C-0835",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D06",
              "line": "量筒、滴定管读数误差",
              "refs": {
                "cards": [
                  "HX-C-0835",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D07",
              "line": "加热与防倒吸安全",
              "refs": {
                "cards": [
                  "HX-C-0835",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:常用仪器与操作卡"
          ],
          "deep": {
            "detail": "仪器与基本操作按“目的—装置—操作—现象”串联，过滤、蒸发、定容各有顺序与禁忌。",
            "pitfalls": [
              "过滤时未用玻璃棒引流",
              "蒸发皿直接蒸干固体"
            ],
            "steps": [
              "看「实验目的与方案」：依据实验目的选仪器",
              "看「仪器与装置」：常用仪器用途与组合",
              "看「操作顺序」：过滤、蒸发、定容等基本操作"
            ]
          }
        },
        {
          "id": "HX-T-SY-E02",
          "term": "气体制备",
          "role": "过程",
          "sym": "generation → purification → collection → tail gas",
          "gloss": "发生、净化、收集、尾气处理四段装置",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036",
              "KP-20261221-HX-01"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-SY-D01",
              "line": "制气目的与反应原理",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D02",
              "line": "发生、净化、收集、尾气装置",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D03",
              "line": "先查气密再装药后加热",
              "refs": {
                "cards": [
                  "HX-GN-036",
                  "KP-20261221-HX-01"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D04",
              "line": "气体颜色与检验现象",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D05",
              "line": "气体检验与尾气处理",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D06",
              "line": "漏气或收集不全的误差",
              "refs": {
                "cards": [
                  "HX-GN-036",
                  "KP-20261221-HX-01"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D07",
              "line": "有毒尾气吸收与防倒吸",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "figure",
            "card:气体制备装置图"
          ],
          "deep": {
            "detail": "气体制备先定反应原理，再按发生、净化、收集、尾气四段选装置；操作按查、装、定、点、收、离、熄，加热固体制气结束先撤导管再熄灯。",
            "pitfalls": [
              "加热前未查气密",
              "尾气不处理或防倒吸漏做"
            ],
            "steps": [
              "看「实验目的与方案」：制气目的与反应原理",
              "看「仪器与装置」：发生、净化、收集、尾气装置",
              "看「操作顺序」：先查气密再装药后加热"
            ]
          }
        },
        {
          "id": "HX-T-SY-E03",
          "term": "分离提纯",
          "role": "过程",
          "sym": "filtration · evaporation · extraction · distillation",
          "gloss": "过滤、蒸发、萃取、分液与蒸馏适用场景",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-137",
              "HX-C-0837"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-SY-D01",
              "line": "分离提纯的目的",
              "refs": {
                "cards": [
                  "HX-GN-137",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D02",
              "line": "过滤、蒸发、萃取、分液、蒸馏装置",
              "refs": {
                "cards": [
                  "HX-GN-137",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D03",
              "line": "溶解—过滤—蒸发等顺序",
              "refs": {
                "cards": [
                  "HX-GN-137",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D04",
              "line": "分层、析出等分离现象",
              "refs": {
                "cards": [
                  "HX-GN-137",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D05",
              "line": "粗盐提纯与除杂",
              "refs": {
                "cards": [
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D06",
              "line": "转移与蒸发中的损失",
              "refs": {
                "cards": [
                  "HX-GN-137",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D07",
              "line": "有机溶剂与加热安全",
              "refs": {
                "cards": [
                  "HX-GN-137",
                  "HX-C-0837"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:分离提纯操作卡"
          ],
          "deep": {
            "detail": "分离提纯按混合物性质选过滤、蒸发、萃取、分液或蒸馏，操作顺序不能颠倒。",
            "pitfalls": [
              "分液时下层液体放完再关活塞",
              "蒸馏温度计位置放错"
            ],
            "steps": [
              "看「实验目的与方案」：分离提纯的目的",
              "看「仪器与装置」：过滤、蒸发、萃取、分液、蒸馏装置",
              "看「操作顺序」：溶解—过滤—蒸发等顺序"
            ]
          }
        },
        {
          "id": "HX-T-SY-E04",
          "term": "物质检验与除杂",
          "role": "过程",
          "sym": "reagent test",
          "gloss": "离子检验、试剂排除干扰与除杂原则",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0838"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-SY-D01",
              "line": "检验或除杂目的",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D02",
              "line": "试剂与检验装置",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D03",
              "line": "先排干扰再加特征试剂",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D04",
              "line": "颜色、沉淀、气体现象",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D05",
              "line": "铁盐亚铁盐检验与除杂",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D06",
              "line": "试剂过量或顺序造成的偏差",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D07",
              "line": "有毒气体处理",
              "refs": {
                "cards": [
                  "HX-C-0838"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:物质检验排除干扰卡"
          ],
          "deep": {
            "detail": "检验先排干扰再加特征试剂，除杂不引入新杂质；现象、结论、方程式要对应。",
            "pitfalls": [
              "检验硫酸根未先加盐酸排干扰",
              "除杂剂过量引入新杂质"
            ],
            "steps": [
              "看「实验目的与方案」：检验或除杂目的",
              "看「仪器与装置」：试剂与检验装置",
              "看「操作顺序」：先排干扰再加特征试剂"
            ]
          }
        },
        {
          "id": "HX-T-SY-E05",
          "term": "定量配制",
          "role": "过程",
          "sym": "c = n / V",
          "gloss": "一定物质的量浓度溶液的配制与误差分析",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-SY-D01",
              "line": "配制一定物质的量浓度溶液",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D02",
              "line": "容量瓶、烧杯、玻璃棒、胶头滴管",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D03",
              "line": "称量、溶解、转移、定容",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D04",
              "line": "凹液面与刻度线相切",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D05",
              "line": "配制好的溶液用于后续检验",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D06",
              "line": "称量、转移、定容的误差",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D07",
              "line": "容量瓶使用安全",
              "refs": {
                "cards": [
                  "HX-C-0835"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:配制溶液误差分析卡"
          ],
          "deep": {
            "detail": "配制一定物质的量浓度溶液：算—称—溶—移—洗—定—摇，误差看 n 与 V 偏大偏小。",
            "pitfalls": [
              "容量瓶未恢复室温就定容",
              "定容俯视/仰视读错"
            ],
            "steps": [
              "看「实验目的与方案」：配制一定物质的量浓度溶液",
              "看「仪器与装置」：容量瓶、烧杯、玻璃棒、胶头滴管",
              "看「操作顺序」：称量、溶解、转移、定容"
            ]
          }
        },
        {
          "id": "HX-T-SY-E06",
          "term": "实验安全",
          "role": "过程",
          "sym": "safety rules",
          "gloss": "加热、防倒吸、防暴沸与尾气处理",
          "level": "minor",
          "refs": {
            "cards": [
              "HX-GN-036"
            ],
            "quiz": []
          },
          "cells": [
            {
              "dim": "HX-T-SY-D01",
              "line": "实验安全评估",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D02",
              "line": "防护装置与通风",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D03",
              "line": "事故应急操作顺序",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D04",
              "line": "事故现象如灼伤、燃爆",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D05",
              "line": "安全检验闻气味的方法",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D06",
              "line": "事故导致实验作废重做",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-SY-D07",
              "line": "易燃易爆与废弃物处理",
              "refs": {
                "cards": [
                  "HX-GN-036"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "quiz",
            "card:实验安全与事故处理卡"
          ],
          "deep": {
            "detail": "实验安全先评估再操作：通风、防倒吸、防暴沸、消防与废弃物处理都要有预案。",
            "pitfalls": [
              "闻气体直接凑近瓶口",
              "易燃物靠近明火"
            ],
            "steps": [
              "看「实验目的与方案」：实验安全评估",
              "看「仪器与装置」：防护装置与通风",
              "看「操作顺序」：事故应急操作顺序"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "HX-T-SY-C01",
          "term": "装置连接与操作顺序",
          "kind": "综合",
          "gloss": "按气流方向连接装置，排定检查、装药、加热与停止顺序",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036",
              "KP-20261221-HX-01"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "定发生",
              "接净化",
              "接收集",
              "接尾气",
              "排操作顺序"
            ],
            "detail": "按气流方向连接装置，排定检查、装药、加热与停止顺序。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
            "pitfalls": [
              "只堆知识块，不按逻辑链串联",
              "漏掉跨块条件的转换"
            ]
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-SY-C02",
          "term": "配制溶液误差分析",
          "kind": "综合",
          "gloss": "由称量、转移、定容操作判断浓度偏高或偏低",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835",
              "KP-20261221-HX-02"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "写 c=n/V",
              "找操作影响 n 还是 V",
              "判偏高偏低",
              "给结论"
            ],
            "detail": "由称量、转移、定容操作判断浓度偏高或偏低。先判断题目同时牵动哪些对象或维度，再按步骤串联，最后回查限制条件。",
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
          "id": "HX-T-SY-Q01",
          "term": "仪器选择与基本操作题",
          "form": "选择",
          "gloss": "仪器名称、用途、基本操作正误判断",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835",
              "HX-C-0837"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看目的",
              "选仪器",
              "查操作规范"
            ],
            "detail": "仪器名称、用途、基本操作正误判断。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-SY-Q02",
          "term": "气体制备与装置连接题",
          "form": "填空/解答",
          "gloss": "制气装置选择、净化收集尾气连接与操作顺序",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036",
              "KP-20261221-HX-01"
            ],
            "quiz": [],
            "method": "MS-20261221-HX-01"
          },
          "deep": {
            "steps": [
              "看反应物与条件定发生装置",
              "看气体密度与溶解性定收集",
              "按查装定点收离熄排顺序",
              "由错误操作推后果并纠正"
            ],
            "detail": "制气装置选择、净化收集尾气连接与操作顺序。先审题干限制，再按步骤写全得分点。",
            "pitfalls": [
              "审题漏掉限制条件或设问范围",
              "步骤跳步或答题格式不完整"
            ]
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "HX-T-SY-Q03",
          "term": "分离提纯与检验题",
          "form": "填空/解答",
          "gloss": "除杂试剂与顺序、离子检验与干扰排除",
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-137",
              "HX-C-0837",
              "HX-C-0838"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看杂质",
              "选试剂",
              "排干扰",
              "写现象与结论"
            ],
            "detail": "除杂试剂与顺序、离子检验与干扰排除。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-SY-Q04",
          "term": "定量配制与误差题",
          "form": "填空/解答",
          "gloss": "配制步骤、仪器与浓度误差判断",
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835",
              "KP-20261221-HX-02"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "列步骤",
              "定仪器",
              "判 n/V 变化",
              "写误差"
            ],
            "detail": "配制步骤、仪器与浓度误差判断。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-SY-Q05",
          "term": "实验安全题",
          "form": "选择",
          "gloss": "安全操作、事故处理与尾气环保",
          "level": "minor",
          "refs": {
            "cards": [
              "HX-GN-036"
            ],
            "quiz": []
          },
          "deep": {
            "steps": [
              "看操作",
              "判风险",
              "选正确处置"
            ],
            "detail": "安全操作、事故处理与尾气环保。先审题干限制，再按步骤写全得分点。",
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
          "id": "HX-T-SY-M01",
          "term": "控制变量法",
          "gloss": "改变一个条件、保持其他条件相同来比较实验现象",
          "steps": [
            "定自变量",
            "控无关变量",
            "设对照",
            "比现象出结论"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036"
            ],
            "quiz": [],
            "method": "hx-m-07"
          },
          "deep": {
            "detail": "控制变量法用于性质比较与条件探究实验。",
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
          "id": "HX-T-SY-M02",
          "term": "目的—装置—顺序法",
          "gloss": "从实验目的倒推装置与操作顺序",
          "steps": [
            "写目的",
            "拆步骤",
            "配装置",
            "排顺序"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-GN-036",
              "HX-C-0837"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "先把实验拆成发生、净化、收集、尾气四段，再排操作顺序。",
            "pitfalls": [
              "跳过条件判断直接套过程结论",
              "漏写条件、单位或操作顺序"
            ]
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        },
        {
          "id": "HX-T-SY-M03",
          "term": "误差分析（n 与 V）",
          "gloss": "每个操作先判断影响溶质量 n 还是体积 V，再定偏高偏低",
          "steps": [
            "写公式",
            "找操作影响 n 或 V",
            "判偏高/偏低",
            "给结论"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0835",
              "KP-20261221-HX-02"
            ],
            "quiz": [],
            "method": "MS-20261221-HX-02"
          },
          "deep": {
            "detail": "误差分析统一回到 c=n/V，避免死记仰视俯视。",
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
          "id": "HX-T-SY-M04",
          "term": "物质检验排除干扰法",
          "gloss": "先加试剂排除干扰离子，再加特征试剂检验目标离子",
          "steps": [
            "找干扰离子",
            "选排除试剂",
            "加特征试剂",
            "写现象结论"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "HX-C-0838",
              "HX-GN-137"
            ],
            "quiz": [],
            "method": null
          },
          "deep": {
            "detail": "例如检验 SO₄²⁻ 先用盐酸排除 CO₃²⁻、SO₃²⁻ 等干扰，再加 BaCl₂。",
            "pitfalls": [
              "跳过条件判断直接套过程结论",
              "漏写条件、单位或操作顺序"
            ]
          },
          "gap": [
            "methodRef",
            "quiz",
            "card:物质检验排除干扰卡"
          ]
        },
        {
          "id": "HX-T-SY-M05",
          "term": "制气顺序与错误排查",
          "gloss": "按查装定点收离熄排顺序，由错误操作推出过程性后果与纠正",
          "steps": [
            "查气密后装药",
            "选发生与收集装置",
            "按查装定点收离熄排序",
            "推后果写纠正"
          ],
          "refs": {
            "cards": [
              "KP-20261221-HX-01",
              "HX-GN-036"
            ],
            "quiz": [],
            "method": "MS-20261221-HX-01"
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "lab-chem",
          "mode": "试算",
          "why": "气体制取、溶液配制与滴定实验台按步骤试做",
          "at": [
            "HX-T-SY-E01",
            "HX-T-SY-E02",
            "HX-T-SY-E05"
          ]
        },
        {
          "tool": "lab-catalog",
          "mode": "看图",
          "why": "按仪器与操作卡查实验装置和规范",
          "at": [
            "HX-T-SY-E01",
            "HX-T-SY-E03",
            "HX-T-SY-E04"
          ]
        },
        {
          "tool": "lab-model",
          "mode": "看图",
          "why": "反应式与分子模型对照定量关系",
          "at": [
            "HX-T-SY-E02",
            "HX-T-SY-E05",
            "HX-T-SY-M03"
          ]
        },
        {
          "tool": "chem",
          "mode": "变形",
          "why": "物质性质、检验与除杂反应核对",
          "at": [
            "HX-T-SY-D02",
            "HX-T-SY-D04",
            "HX-T-SY-D05",
            "HX-T-SY-Q01",
            "HX-T-SY-Q03",
            "HX-T-SY-M04"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "实验方案与操作顺序草稿",
          "at": [
            "HX-T-SY-Q01",
            "HX-T-SY-Q02",
            "HX-T-SY-Q03",
            "HX-T-SY-Q04",
            "HX-T-SY-M02"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "定量配制浓度与误差方向验算",
          "at": [
            "HX-T-SY-D06",
            "HX-T-SY-Q04",
            "HX-T-SY-C02",
            "HX-T-SY-M03"
          ]
        }
      ],
      "openSlots": [
        {
          "id": "HX-T-SY-S01",
          "kind": "card",
          "name": "常用仪器与操作卡",
          "at": [
            "HX-T-SY-D02",
            "HX-T-SY-E01",
            "HX-T-SY-Q01"
          ],
          "status": "open",
          "accept": "补仪器名称、用途、基本操作规范卡"
        },
        {
          "id": "HX-T-SY-S02",
          "kind": "figure",
          "name": "气体制备装置图",
          "at": [
            "HX-T-SY-D02",
            "HX-T-SY-E02",
            "HX-T-SY-Q02"
          ],
          "status": "open",
          "accept": "补发生/净化/收集/尾气装置图"
        },
        {
          "id": "HX-T-SY-S03",
          "kind": "card",
          "name": "分离提纯操作卡",
          "at": [
            "HX-T-SY-D03",
            "HX-T-SY-E03",
            "HX-T-SY-Q03"
          ],
          "status": "open",
          "accept": "补过滤、蒸发、萃取、分液、蒸馏卡"
        },
        {
          "id": "HX-T-SY-S04",
          "kind": "card",
          "name": "配制溶液误差分析卡",
          "at": [
            "HX-T-SY-D06",
            "HX-T-SY-C02",
            "HX-T-SY-Q04"
          ],
          "status": "filled",
          "accept": "补 n/V 影响与仰视俯视误差卡"
        },
        {
          "id": "HX-T-SY-S05",
          "kind": "card",
          "name": "实验安全与事故处理卡",
          "at": [
            "HX-T-SY-D07",
            "HX-T-SY-E06"
          ],
          "status": "open",
          "accept": "补防倒吸、防暴沸、尾气处理与事故处置卡"
        }
      ]
    },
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
              "HX-C-0753",
              "KP-20261221-HX-02"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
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
              "line": "碱金属单质、氧化物、碳酸盐",
              "refs": {
                "cards": [
                  "HX-GN-109",
                  "HX-GN-190"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D02",
              "line": "常温、加热或点燃",
              "refs": {
                "cards": [
                  "HX-GN-109",
                  "HX-GN-190",
                  "HX-C-0754",
                  "HX-C-0755"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D03",
              "line": "Na→Na₂O/Na₂O₂；Na₂O₂ 与水反应",
              "refs": {
                "cards": [
                  "HX-GN-109",
                  "HX-GN-190",
                  "HX-C-0754",
                  "HX-C-0755"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "焰色黄色；碳酸钠与碳酸氢钠鉴别",
              "refs": {
                "cards": [
                  "HX-GN-214",
                  "HX-C-0756",
                  "HX-C-0755"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D05",
              "line": "Na₂O₂+CO₂ 关系式计算",
              "refs": {
                "cards": [
                  "HX-GN-109",
                  "HX-GN-190",
                  "HX-C-0754",
                  "HX-C-0755"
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
            "detail": "钠、钠的氧化物、碳酸钠与碳酸氢钠构成钠系转化；焰色与气体产物是检验关键。",
            "pitfalls": [
              "钠投入硫酸铜溶液直接写置换铜",
              "过氧化钠与二氧化碳漏写氧气"
            ]
          }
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
              "dim": "HX-T-WJ-D01",
              "line": "卤素单质、氯水、含氧酸",
              "refs": {
                "cards": [
                  "HX-GN-213",
                  "HX-GN-080",
                  "HX-C-0757",
                  "HX-C-0758",
                  "HX-C-0759"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D02",
              "line": "光照、加热、点燃",
              "refs": {
                "cards": [
                  "HX-GN-213",
                  "HX-C-0758"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D03",
              "line": "Cl₂+H₂O、Cl₂+NaOH",
              "refs": {
                "cards": [
                  "HX-C-0757",
                  "HX-C-0759"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "黄绿色气体；氯水漂白与褪色",
              "refs": {
                "cards": [
                  "HX-GN-213",
                  "HX-GN-080",
                  "HX-C-0757",
                  "HX-C-0758",
                  "HX-C-0759"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D05",
              "line": "氯碱与漂白剂用量计算",
              "refs": {
                "cards": [
                  "HX-GN-213",
                  "HX-GN-080",
                  "HX-C-0757",
                  "HX-C-0758",
                  "HX-C-0759"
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
            "detail": "氯及其化合物围绕氯气氧化性、氯水成分与次氯酸漂白性展开。",
            "pitfalls": [
              "干燥氯气使干燥红花褪色误判",
              "氯水成分只写 Cl₂"
            ]
          }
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
              "dim": "HX-T-WJ-D01",
              "line": "变价金属单质、氧化物、氢氧化物",
              "refs": {
                "cards": [
                  "HX-C-0760",
                  "HX-C-0761",
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D02",
              "line": "氧化剂与酸性条件",
              "refs": {
                "cards": [
                  "HX-C-0760",
                  "HX-C-0761",
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D03",
              "line": "Fe→Fe²⁺/Fe³⁺；Fe³⁺+Fe",
              "refs": {
                "cards": [
                  "HX-C-0760"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "KSCN 变红；亚铁遇碱白色变红褐",
              "refs": {
                "cards": [
                  "HX-C-0761",
                  "HX-C-0838"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D05",
              "line": "铁三角转化电子守恒计算",
              "refs": {
                "cards": [
                  "HX-C-0760",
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
          ],
          "deep": {
            "detail": "铁三角围绕 Fe、Fe²⁺、Fe³⁺ 的转化与亚铁离子检验；氧化剂与酸性条件决定产物。",
            "pitfalls": [
              "Fe³⁺遇到铁写成放出氢气",
              "亚铁离子检验只加 KSCN"
            ]
          }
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
              "dim": "HX-T-WJ-D01",
              "line": "两性金属、氧化物、氢氧化物",
              "refs": {
                "cards": [
                  "HX-C-0762"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D02",
              "line": "酸或碱过量条件",
              "refs": {
                "cards": [
                  "HX-C-0762"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D03",
              "line": "Al₂O₃、Al(OH)₃ 两性反应",
              "refs": {
                "cards": [
                  "HX-C-0762"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "氧化膜溶解与偏铝酸盐",
              "refs": {
                "cards": [
                  "HX-C-0762"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D05",
              "line": "铝热与守恒计算",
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
          ],
          "deep": {
            "detail": "铝及其化合物两性：氧化铝、氢氧化铝既溶于强酸又溶于强碱。",
            "pitfalls": [
              "铝钝化误认为不反应",
              "氢氧化铝溶于过量氨水"
            ]
          }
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
              "dim": "HX-T-WJ-D01",
              "line": "非金属氧化物、含氧酸、铵盐",
              "refs": {
                "cards": [
                  "HX-GN-038",
                  "HX-C-0764",
                  "HX-C-0766",
                  "HX-C-0767",
                  "HX-C-0768"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D02",
              "line": "催化剂、加热、放电",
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
              "line": "SO₂+O₂；NH₃ 催化氧化；硝酸氧化",
              "refs": {
                "cards": [
                  "HX-GN-038",
                  "HX-C-0766",
                  "HX-C-0768"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D04",
              "line": "品红褪色；氨气刺激性；硝酸显黄色",
              "refs": {
                "cards": [
                  "HX-GN-038",
                  "HX-C-0764",
                  "HX-C-0766",
                  "HX-C-0767",
                  "HX-C-0768"
                ],
                "quiz": []
              }
            },
            {
              "dim": "HX-T-WJ-D05",
              "line": "硫氮关系式与守恒计算",
              "refs": {
                "cards": [
                  "HX-GN-038",
                  "HX-C-0764",
                  "HX-C-0766",
                  "HX-C-0767",
                  "HX-C-0768"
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
            "detail": "硫、氮化合物围绕 SO₂ 还原性、硝酸氧化性与氨的制备检验。",
            "pitfalls": [
              "SO₂使品红褪色误判为漂白不恢复",
              "硝酸与金属反应只看氢气"
            ]
          }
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
              "HX-C-0751",
              "KP-20261221-HX-02"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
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
        },
        {
          "id": "HX-T-WJ-M06",
          "term": "配制溶液误差分析",
          "gloss": "一操作一变量：先问影响 n 还是 V，再回代 c=n/V",
          "steps": [
            "写 c=n/V",
            "判影响 n 或 V",
            "回代判偏高偏低",
            "写纠正"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "KP-20261221-HX-02",
              "HX-C-0835"
            ],
            "quiz": [],
            "method": "MS-20261221-HX-02"
          },
          "deep": {
            "detail": "容量瓶残留水不影响浓度；俯视 V 偏小 c 偏高，仰视 V 偏大 c 偏低。",
            "pitfalls": [
              "容量瓶未干燥误判偏低",
              "摇匀后液面下降又补水"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "lab-chem",
          "mode": "试算",
          "why": "钠氯铁铝典型反应在化学实验台里按操作与现象核对",
          "at": [
            "HX-T-WJ-E01",
            "HX-T-WJ-E02",
            "HX-T-WJ-E03"
          ]
        },
        {
          "tool": "lab-model",
          "mode": "看图",
          "why": "常见物质反应式与周期表定位辅助记忆",
          "at": [
            "HX-T-WJ-E01",
            "HX-T-WJ-E02",
            "HX-T-WJ-E05"
          ]
        },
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
      "revision": 5,
      "updated": "2026-12-21",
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
          "status": "filled",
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
