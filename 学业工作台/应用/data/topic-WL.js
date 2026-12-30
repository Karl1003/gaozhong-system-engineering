/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/WL */
window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["topic-WL"]={"schema":"workbench/topics/v1","version":"1.0.0"};
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["WL"] = {
  "schemaVersion": 2,
  "subject": "WL",
  "name": "物理",
  "topics": [
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "WL-T-LX",
      "subject": "WL",
      "title": "力学专题",
      "archetype": "process-condition",
      "face": "term-zh",
      "volume": "必修一",
      "boardIds": [
        "WL-B01"
      ],
      "chapterIds": [
        "WL-C1",
        "WL-C2",
        "WL-C3",
        "WL-C4"
      ],
      "status": "active",
      "note": "2026-12-17 分线设计（第三批样板）：模板 B 过程-条件链 + 对象档案；面/注/深三层；只引用 content 既有物理卡与 wl-m-* 方法 id；隔离题库不挂题，quiz 一律登记 gap。",
      "summary": "力学 = 过程 × 条件：匀变速直线、自由落体、追及相遇、相互作用、共点力平衡、牛顿第二定律、超重失重、连接体；每个过程写清条件、过程、规律、图像与临界；配动力学两类基本问题综合、5 类应试与 6 种方法。",
      "dimensions": [
        {
          "id": "WL-T-LX-D01",
          "term": "条件",
          "sym": "初态 · 受力 · 约束",
          "gloss": "题给初始量、受力情况与约束，决定用哪套规律",
          "deep": {
            "algebra": [
              "列出已知量、未知量与正方向",
              "受力分析按重力→弹力→摩擦力→其他力顺序"
            ],
            "graph": [
              "从图像截距读初位置/初速度"
            ],
            "pitfalls": [
              "漏分析弹力或摩擦力",
              "正方向与符号写乱"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1142",
              "WL-GN-048",
              "WL-GN-065"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-D02",
          "term": "过程",
          "sym": "阶段 → 衔接点",
          "gloss": "把运动拆成几段，找每段起止与衔接速度",
          "deep": {
            "algebra": [
              "画过程草图，标出各段位移、时间、速度",
              "衔接点速度是前后两段的公共量"
            ],
            "graph": [
              "v-t 图折点对应过程分界"
            ],
            "pitfalls": [
              "多过程不列出阶段就套公式",
              "忽略折返或方向变化"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1125",
              "WL-C-1130",
              "WL-GN-017"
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
          "id": "WL-T-LX-D03",
          "term": "规律",
          "sym": "F=ma · v=v₀+at",
          "gloss": "运动学公式与牛顿定律；先分清由受力求运动还是反过来",
          "deep": {
            "algebra": [
              "v=v₀+at、x=v₀t+½at²、v²−v₀²=2ax、平均速度推论",
              "牛顿第二定律 F合=ma；牛顿第三定律作用反作用"
            ],
            "graph": [
              "图像斜率面积即对应物理量"
            ],
            "pitfalls": [
              "只套公式不判断是否匀变速",
              "F=ma 中 F 是合力不是某一个力"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1145",
              "WL-C-1126",
              "WL-C-1127",
              "WL-C-1128",
              "WL-C-1129",
              "WL-C-1146"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-D04",
          "term": "图像",
          "sym": "x-t · v-t",
          "gloss": "x-t 斜率是速度；v-t 斜率是加速度、面积是位移",
          "deep": {
            "algebra": [
              "由图像写函数式，再与运动学公式对照",
              "两图像交点表示位置或速度相同"
            ],
            "graph": [
              "看清横纵坐标轴物理量与单位，斜率/面积/截距逐项对应"
            ],
            "pitfalls": [
              "把 x-t 图当运动轨迹",
              "把 v-t 图面积带符号处理反方向位移"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1121",
              "WL-GN-042",
              "WL-GN-045",
              "WL-GN-040"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "figure",
            "card:运动图像读图专条"
          ]
        },
        {
          "id": "WL-T-LX-D05",
          "term": "临界",
          "sym": "恰好 · 最大 · 最小",
          "gloss": "恰好分离/恰好滑动/速度相等是临界信号",
          "deep": {
            "algebra": [
              "临界条件：弹力 N=0、静摩擦力达最大、两物体速度相等",
              "列出临界方程解出参数或时间"
            ],
            "graph": [
              "v-t 图两线距离最大时速度相等"
            ],
            "pitfalls": [
              "忽略最大静摩擦力与滑动摩擦力不同",
              "临界状态列成等号却漏检验"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1135",
              "WL-GN-054",
              "WL-GN-056"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "card:临界与极值问题",
            "figure"
          ]
        }
      ],
      "entities": [
        {
          "id": "WL-T-LX-E01",
          "term": "匀变速直线运动",
          "role": "过程",
          "sym": "a 恒定",
          "gloss": "加速度恒定的直线运动；四个公式加两个推论",
          "level": "core",
          "refs": {
            "cards": [
              "WL-GN-017",
              "WL-C-1125"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "初速度、加速度与方向",
              "refs": {
                "cards": [
                  "WL-GN-017",
                  "WL-C-1125"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "分阶段或全程列式",
              "refs": {
                "cards": [
                  "WL-GN-017",
                  "WL-C-1125"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "v=v0+at，x=v0t+½at²",
              "refs": {
                "cards": [
                  "WL-C-1126",
                  "WL-C-1127",
                  "WL-C-1128",
                  "WL-C-1129"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "v-t 斜率是 a、面积是位移",
              "refs": {
                "cards": [
                  "WL-GN-042",
                  "WL-GN-045"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "刹车到零的时间与实际位移",
              "refs": {
                "cards": [
                  "WL-GN-017",
                  "WL-C-1125"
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
            "detail": "匀变速直线运动用 v=v0+at、x=v0t+½at² 与 v²-v0²=2ax 描述。",
            "pitfalls": [
              "正方向未规定",
              "刹车到零时间未先求"
            ]
          }
        },
        {
          "id": "WL-T-LX-E02",
          "term": "自由落体运动",
          "role": "过程",
          "sym": "v₀=0、a=g",
          "gloss": "只受重力从静止下落；匀变速的特例",
          "level": "core",
          "refs": {
            "cards": [
              "WL-GN-060",
              "WL-GN-059",
              "WL-C-1130"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "初速为零、只受重力",
              "refs": {
                "cards": [
                  "WL-GN-020",
                  "WL-GN-060"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "下落全程或分段",
              "refs": {
                "cards": [
                  "WL-GN-060",
                  "WL-GN-059",
                  "WL-C-1130"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "h=½gt²，v=gt",
              "refs": {
                "cards": [
                  "WL-C-1130"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "v-t 图过原点、斜率 g",
              "refs": {
                "cards": [
                  "WL-GN-060",
                  "WL-GN-059",
                  "WL-C-1130"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "落地或两物体相遇临界",
              "refs": {
                "cards": [
                  "WL-GN-060",
                  "WL-GN-059",
                  "WL-C-1130"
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
            "detail": "自由落体初速为零、只受重力，加速度为 g。",
            "pitfalls": [
              "把自由落体当匀速",
              "忽略空气阻力条件"
            ]
          }
        },
        {
          "id": "WL-T-LX-E03",
          "term": "追及相遇",
          "role": "过程",
          "sym": "x₁=x₂ · v₁=v₂",
          "gloss": "速度相等是距离最大/最小的临界；用图像最快",
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1129",
              "KP-20261221-WL-34"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "两物体初速度与初始间距",
              "refs": {
                "cards": [
                  "WL-C-1129"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "追赶阶段与相遇阶段",
              "refs": {
                "cards": [
                  "WL-C-1129"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "位移相等或位移差等于间距",
              "refs": {
                "cards": [
                  "WL-C-1129"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "两 v-t 图交点与面积差",
              "refs": {
                "cards": [
                  "WL-GN-042"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "速度相等时距离取极值",
              "refs": {
                "cards": [
                  "WL-C-1129"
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
            "detail": "追及相遇看两物体速度相等时的距离极值，列位移关系。",
            "pitfalls": [
              "不判断能否追上就列相遇",
              "漏掉速度相等临界点"
            ]
          }
        },
        {
          "id": "WL-T-LX-E04",
          "term": "相互作用",
          "role": "过程",
          "sym": "G · N · f · F弹",
          "gloss": "重力、弹力、摩擦力三类力的大小与方向判定",
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1142",
              "WL-GN-013",
              "WL-GN-052",
              "WL-GN-054",
              "WL-GN-056"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "研究对象与接触面",
              "refs": {
                "cards": [
                  "WL-C-1142",
                  "WL-GN-013",
                  "WL-GN-052",
                  "WL-GN-054",
                  "WL-GN-056"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "静止或运动状态",
              "refs": {
                "cards": [
                  "WL-C-1142",
                  "WL-GN-013",
                  "WL-GN-052",
                  "WL-GN-054",
                  "WL-GN-056"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "重力、弹力、摩擦力",
              "refs": {
                "cards": [
                  "WL-GN-012",
                  "WL-GN-053",
                  "WL-GN-054"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "受力图与运动图象分开画",
              "refs": {
                "cards": [
                  "WL-C-1142",
                  "WL-GN-013",
                  "WL-GN-052",
                  "WL-GN-054",
                  "WL-GN-056"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "静摩擦最大值与滑动转折",
              "refs": {
                "cards": [
                  "WL-C-1135",
                  "WL-GN-056"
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
            "detail": "相互作用含重力、弹力、摩擦力，受力分析按性质逐个找。",
            "pitfalls": [
              "漏画弹力或摩擦力",
              "把受力分析画成运动方向"
            ]
          }
        },
        {
          "id": "WL-T-LX-E05",
          "term": "共点力平衡",
          "role": "过程",
          "sym": "F合=0",
          "gloss": "静止或匀速：正交分解列两轴平衡方程",
          "level": "core",
          "refs": {
            "cards": [
              "WL-GN-048",
              "WL-C-1141",
              "WL-GN-009"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "共点力与平衡状态",
              "refs": {
                "cards": [
                  "WL-C-1142"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "静态或缓慢变化过程",
              "refs": {
                "cards": [
                  "WL-GN-048",
                  "WL-C-1141",
                  "WL-GN-009"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "合力为零，正交分解列式",
              "refs": {
                "cards": [
                  "WL-C-1141",
                  "WL-GN-048",
                  "WL-GN-009"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "力矢量三角形图",
              "refs": {
                "cards": [
                  "WL-GN-048",
                  "WL-C-1141",
                  "WL-GN-009"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "绳断、脱离等临界",
              "refs": {
                "cards": [
                  "WL-GN-048",
                  "WL-C-1141",
                  "WL-GN-009"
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
            "detail": "共点力平衡合力为零，常用正交分解或矢量三角形。",
            "pitfalls": [
              "漏掉摩擦力",
              "正交轴选得不好导致分量多"
            ]
          }
        },
        {
          "id": "WL-T-LX-E06",
          "term": "牛顿第二定律",
          "role": "过程",
          "sym": "F合=ma",
          "gloss": "合力定加速度；加速度是连接受力与运动的桥",
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1145",
              "WL-C-1146",
              "WL-GN-415",
              "WL-GN-031",
              "WL-GN-064"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "合外力与物体质量",
              "refs": {
                "cards": [
                  "WL-C-1144",
                  "WL-GN-064",
                  "WL-GN-031"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "由受力求运动或由运动求力",
              "refs": {
                "cards": [
                  "WL-C-1145",
                  "WL-C-1146",
                  "WL-GN-415",
                  "WL-GN-031",
                  "WL-GN-064"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "F合=ma",
              "refs": {
                "cards": [
                  "WL-C-1145",
                  "WL-GN-415"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "a-F、a-1/m 图线",
              "refs": {
                "cards": [
                  "WL-C-1145",
                  "WL-C-1146",
                  "WL-GN-415",
                  "WL-GN-031",
                  "WL-GN-064"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "临界加速度与最大静摩擦",
              "refs": {
                "cards": [
                  "WL-C-1145",
                  "WL-C-1146",
                  "WL-GN-415",
                  "WL-GN-031",
                  "WL-GN-064"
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
            "detail": "牛顿第二定律 F合=ma 连接受力与运动，注意合外力与加速度同向。",
            "pitfalls": [
              "把某个力当合力",
              "正交分解漏分量"
            ]
          }
        },
        {
          "id": "WL-T-LX-E07",
          "term": "超重失重",
          "role": "过程",
          "sym": "N>mg · N<mg",
          "gloss": "看加速度方向：向上超重，向下失重，a=g 完全失重",
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1147",
              "WL-GN-034",
              "WL-GN-063",
              "WL-GN-028"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "加速度方向与视重",
              "refs": {
                "cards": [
                  "WL-GN-034",
                  "WL-GN-063",
                  "WL-GN-028"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "上升下降过程",
              "refs": {
                "cards": [
                  "WL-C-1147",
                  "WL-GN-034",
                  "WL-GN-063",
                  "WL-GN-028"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "a 向上超重，a 向下失重",
              "refs": {
                "cards": [
                  "WL-C-1147",
                  "WL-GN-034",
                  "WL-GN-063",
                  "WL-GN-028"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "体重计读数随时间变化图",
              "refs": {
                "cards": [
                  "WL-C-1147",
                  "WL-GN-034",
                  "WL-GN-063",
                  "WL-GN-028"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "a=g 时完全失重",
              "refs": {
                "cards": [
                  "WL-C-1147",
                  "WL-GN-034",
                  "WL-GN-063",
                  "WL-GN-028"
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
            "detail": "超重失重看加速度方向：向上超重、向下失重，a=g 完全失重。",
            "pitfalls": [
              "把超重当速度向上",
              "失重误认为不受重力"
            ]
          }
        },
        {
          "id": "WL-T-LX-E08",
          "term": "连接体与传送带",
          "role": "过程",
          "sym": "整体/隔离 · 摩擦力方向",
          "gloss": "先整体求 a，再隔离求内力；传送带看相对滑动方向",
          "level": "minor",
          "refs": {
            "cards": [
              "WL-C-1146"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "WL-T-LX-D01",
              "line": "系统外力与接触面条件",
              "refs": {
                "cards": [
                  "WL-C-1146"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D02",
              "line": "整体或隔离的选择",
              "refs": {
                "cards": [
                  "WL-C-1146"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D03",
              "line": "整体法、隔离法交替",
              "refs": {
                "cards": [
                  "WL-C-1146"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D04",
              "line": "传送带 v-t 图转折",
              "refs": {
                "cards": [
                  "WL-C-1146"
                ],
                "quiz": []
              }
            },
            {
              "dim": "WL-T-LX-D05",
              "line": "共速与相对滑动临界",
              "refs": {
                "cards": [
                  "WL-C-1146"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "card:连接体",
            "card:传送带模型",
            "card:板块模型",
            "quiz",
            "figure"
          ],
          "deep": {
            "detail": "连接体用整体法求加速度、隔离法求内力；传送带看相对滑动与共速。",
            "pitfalls": [
              "整体隔离选择错",
              "传送带共速后摩擦消失漏判"
            ]
          }
        }
      ],
      "combos": [
        {
          "id": "WL-T-LX-C01",
          "term": "动力学两类基本问题",
          "kind": "综合",
          "sym": "受力 ⇄ 运动",
          "gloss": "已知受力求运动，或已知运动反求受力；加速度是桥",
          "deep": {
            "algebra": [
              "受力分析→求 a→套运动学公式",
              "运动学求 a→牛顿第二定律反求力"
            ],
            "graph": [
              "v-t 图求 a 后代入 F=ma"
            ],
            "pitfalls": [
              "受力图漏力或画错方向",
              "区分过程和状态（牛顿定律瞬时对应）"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1146",
              "WL-C-1145",
              "WL-C-1125"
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
          "id": "WL-T-LX-C02",
          "term": "竖直上抛与自由落体",
          "kind": "综合",
          "sym": "全程法 · 分段法",
          "gloss": "竖直上抛可分段也可全程；落回原处或下方用全程法",
          "deep": {
            "algebra": [
              "定正方向，位移、速度带符号代入全程公式",
              "分段法：上升与下落分别列式"
            ],
            "graph": [
              "v-t 图时间轴上下面积抵消"
            ],
            "pitfalls": [
              "速度方向与符号混淆",
              "漏解或保留不符合物理过程的时间根"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1130",
              "WL-C-1128",
              "WL-GN-017"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:竖直上抛",
            "quiz",
            "figure"
          ]
        }
      ],
      "exam": [
        {
          "id": "WL-T-LX-Q01",
          "term": "受力平衡题",
          "form": "选择/填空",
          "gloss": "三力平衡、动态平衡；正交分解或矢量三角形",
          "deep": {
            "steps": [
              "选研究对象",
              "受力分析",
              "建坐标系正交分解",
              "列平衡方程求解"
            ],
            "algebra": [
              "ΣFx=0，ΣFy=0；动态平衡用图解法或相似三角形"
            ],
            "graph": [
              "受力矢量三角形看变化趋势"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1141",
              "WL-GN-048",
              "WL-GN-009"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "WL-T-LX-Q02",
          "term": "运动图像题",
          "form": "选择",
          "gloss": "看斜率、面积、截距、交点，不把 x-t 当轨迹",
          "deep": {
            "steps": [
              "读轴读单位",
              "逐项对应斜率/面积/截距",
              "必要时写函数式核对"
            ],
            "algebra": [
              "由图像写函数式再求导或面积"
            ],
            "graph": [
              "v-t 斜率 a、面积 x；x-t 斜率 v"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1125",
              "WL-GN-040",
              "WL-GN-045"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure",
            "card:运动图像读图专条"
          ]
        },
        {
          "id": "WL-T-LX-Q03",
          "term": "实验题",
          "form": "填空",
          "gloss": "打点计时器求 a、探究加速度与力/质量关系",
          "deep": {
            "steps": [
              "先接通电源再释放纸带",
              "逐差法或图像求 a",
              "平衡摩擦力与悬挂质量远小于小车质量"
            ],
            "algebra": [
              "逐差法 a=[(s₄+s₅+s₆)−(s₁+s₂+s₃)]/(9T²)",
              "a-F 图斜率与截距含义"
            ],
            "graph": [
              "a-F 图过原点说明平衡好；末端弯曲说明悬挂质量太大"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1131",
              "WL-GN-059",
              "WL-C-1148",
              "KP-20261221-WL-35"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "WL-T-LX-Q04",
          "term": "多过程动力学题",
          "form": "解答",
          "gloss": "分段受力求 a，再分段写运动学；衔接速度共用",
          "deep": {
            "steps": [
              "画过程草图",
              "逐段受力分析求 a",
              "逐段列运动学方程",
              "联立求衔接量并作答"
            ],
            "algebra": [
              "整体/隔离求 a；分段列式，注意各段正方向一致"
            ],
            "graph": [
              "全过程 v-t 图辅助检查"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1146",
              "WL-C-1145",
              "WL-C-1125"
            ],
            "quiz": []
          },
          "gap": [
            "quiz",
            "figure"
          ]
        },
        {
          "id": "WL-T-LX-Q05",
          "term": "临界与极值题",
          "form": "选择/解答",
          "gloss": "恰好滑动、恰好分离、速度相等时距离极值",
          "deep": {
            "steps": [
              "找出“恰好”对应的临界条件",
              "列临界方程",
              "求参数或极值",
              "检验是否满足题意"
            ],
            "algebra": [
              "N=0、f=fmax、v₁=v₂；极值常对应速度相等"
            ],
            "graph": [
              "v-t 图像上间距极值位置"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "WL-C-1135",
              "WL-GN-054",
              "WL-GN-056"
            ],
            "quiz": []
          },
          "gap": [
            "card:临界与极值问题",
            "quiz",
            "figure"
          ]
        }
      ],
      "methods": [
        {
          "id": "WL-T-LX-M01",
          "term": "运动学图像应用法",
          "gloss": "画 v-t/x-t 图，用斜率与面积求量，少列方程",
          "steps": [
            "看清坐标轴与单位",
            "画过程图并标关键点",
            "用斜率求 a、面积求 x"
          ],
          "refs": {
            "cards": [
              "WL-C-1125",
              "WL-GN-042"
            ],
            "quiz": [],
            "method": "wl-m-01"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M02",
          "term": "分段法和全程法",
          "gloss": "竖直上抛按需拆两段，或全程一个方程",
          "steps": [
            "定正方向写全符号",
            "判所求位置",
            "解方程并剔除不符根",
            "用方向核对"
          ],
          "refs": {
            "cards": [
              "WL-C-1130"
            ],
            "quiz": [],
            "method": "wl-m-02"
          },
          "gap": [
            "card:竖直上抛",
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M03",
          "term": "整体法、隔离法",
          "gloss": "先整体求 a 或外力，再隔离求内力",
          "steps": [
            "圈整体画外力",
            "列整体方程",
            "隔离受力最简单者",
            "列方程求内力"
          ],
          "refs": {
            "cards": [
              "WL-C-1146",
              "WL-C-1141"
            ],
            "quiz": [],
            "method": "wl-m-03"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M04",
          "term": "视重法",
          "gloss": "比较示数与实重，直接判超重失重",
          "steps": [
            "认出示数即视重",
            "与 mg 比大小判超失重",
            "需要时列 F−mg=ma"
          ],
          "refs": {
            "cards": [
              "WL-C-1147",
              "WL-GN-034",
              "WL-GN-063"
            ],
            "quiz": [],
            "method": "wl-m-04"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M05",
          "term": "正交分解法",
          "gloss": "沿两垂直方向拆矢量，让一个方向加速度为零",
          "steps": [
            "建系",
            "分方向写独立方程",
            "分别求解再合成",
            "必要时换系"
          ],
          "refs": {
            "cards": [
              "WL-GN-009",
              "WL-C-1142"
            ],
            "quiz": [],
            "method": "wl-m-05"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M06",
          "term": "等效法",
          "gloss": "把陌生或残缺对象换成效果相同的熟悉模型",
          "steps": [
            "识别等效对象",
            "画等效模型",
            "按熟悉规律求解"
          ],
          "refs": {
            "cards": [],
            "quiz": [],
            "method": "wl-m-06"
          },
          "gap": [
            "card",
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M07",
          "term": "追及相遇三看",
          "gloss": "速度相等看极值，面积差看位移，初始距离定是否相遇",
          "steps": [
            "判运动与初始距离",
            "找速度相等点",
            "比位移差与距离",
            "解位移相等检验"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "KP-20261221-WL-34",
              "WL-C-1129"
            ],
            "quiz": [],
            "method": "MS-20261221-WL-08"
          },
          "deep": {
            "detail": "速度相等是距离极值临界，不一定是相遇；刹车类先算停止时间。",
            "pitfalls": [
              "把速度相等当相遇",
              "忽略刹车停止时间"
            ]
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "WL-T-LX-M08",
          "term": "控制变量与图线判读",
          "gloss": "a-F 看截距/弯曲，a-1/M 看是否过原点直线",
          "steps": [
            "定不变量",
            "平衡摩擦力与纸带求 a",
            "作 a-F / a-1/M 图",
            "由截距/弯曲判原因"
          ],
          "level": "core",
          "refs": {
            "cards": [
              "KP-20261221-WL-35",
              "WL-C-1131",
              "WL-C-1148"
            ],
            "quiz": [],
            "method": "MS-20261221-WL-09"
          },
          "deep": {
            "detail": "未平衡摩擦力或平衡过度看截距；m 未远小于 M 看 a-F 末端下弯。",
            "pitfalls": [
              "平衡摩擦力时挂砂桶",
              "把 a-M 双曲线当直线"
            ]
          },
          "gap": [
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "lab-phy",
          "mode": "试算",
          "why": "匀变速、自由落体与追及相遇在斜面/弹簧实验台里试算验证",
          "at": [
            "WL-T-LX-E01",
            "WL-T-LX-E02",
            "WL-T-LX-M02"
          ]
        },
        {
          "tool": "lab-model",
          "mode": "看图",
          "why": "受力与运动模型图帮助先看懂情境",
          "at": [
            "WL-T-LX-E01",
            "WL-T-LX-E05",
            "WL-T-LX-M03"
          ]
        },
        {
          "tool": "calc",
          "mode": "试算",
          "why": "运动学公式试算、临界参数核对",
          "at": [
            "WL-T-LX-E01",
            "WL-T-LX-D05",
            "WL-T-LX-Q05",
            "WL-T-LX-M01"
          ]
        },
        {
          "tool": "graph",
          "mode": "看图",
          "why": "画 v-t/x-t 图看斜率、面积与临界点",
          "at": [
            "WL-T-LX-D04",
            "WL-T-LX-E03",
            "WL-T-LX-Q02",
            "WL-T-LX-C01"
          ]
        },
        {
          "tool": "unit",
          "mode": "试算",
          "why": "力学单位制换算（m/s、N、kg 等）",
          "at": [
            "WL-T-LX-D02",
            "WL-T-LX-Q03"
          ]
        },
        {
          "tool": "solve",
          "mode": "解题",
          "why": "多过程动力学与临界题步骤草稿",
          "at": [
            "WL-T-LX-Q04",
            "WL-T-LX-Q05",
            "WL-T-LX-M03",
            "WL-T-LX-M05"
          ]
        }
      ],
      "chain": [
        "定对象（整体/隔离）",
        "画过程草图，分阶段",
        "受力分析＋定正方向",
        "用 a 连线：受力 ⇄ 运动（列式或读图）",
        "检验临界、符号与单位"
      ],
      "revision": 5,
      "updated": "2026-12-21",
      "openSlots": [
        {
          "id": "WL-T-LX-S01",
          "kind": "card",
          "name": "追及相遇模型",
          "at": [
            "WL-T-LX-E03"
          ],
          "status": "filled",
          "accept": "补追及相遇临界（速度相等）卡"
        },
        {
          "id": "WL-T-LX-S02",
          "kind": "card",
          "name": "临界与极值问题",
          "at": [
            "WL-T-LX-D05",
            "WL-T-LX-Q05"
          ],
          "status": "open",
          "accept": "补恰好滑动/分离/距离极值卡"
        },
        {
          "id": "WL-T-LX-S03",
          "kind": "figure",
          "name": "v-t 与 x-t 图像读图示意",
          "at": [
            "WL-T-LX-D04",
            "WL-T-LX-Q02"
          ],
          "status": "open",
          "accept": "斜率面积截距标注图"
        },
        {
          "id": "WL-T-LX-S04",
          "kind": "card",
          "name": "探究加速度与力、质量关系实验",
          "at": [
            "WL-T-LX-Q03"
          ],
          "status": "filled",
          "accept": "补实验步骤、平衡摩擦力与图像误差卡"
        }
      ]
    }
  ]
};
