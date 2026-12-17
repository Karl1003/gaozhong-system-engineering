/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/SW */
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["SW"] = {
  "schemaVersion": 2,
  "subject": "SW",
  "name": "生物",
  "topics": [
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
      "note": "2026-12-17 分线设计（第五批样板）：模板 A2 对象-维度矩阵（细胞结构同构可比，表格合适）；面/注/深三层；face=term-zh；只引用 content 既有生物卡；隔离题库不挂题。",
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
              "SW-C-0907"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:细胞膜结构与功能",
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
              "SW-GN-280"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz",
            "card:分泌蛋白合成运输"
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
              "SW-GN-315"
            ],
            "figures": []
          },
          "cells": [
            {
              "dim": "SW-T-XB-D01",
              "line": "磷脂双分子层为基本骨架，蛋白质镶嵌其中",
              "refs": {
                "cards": [
                  "SW-GN-315"
                ],
                "quiz": []
              }
            }
          ],
          "gap": [
            "card:细胞膜结构与功能",
            "quiz",
            "figure"
          ]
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
              "line": "双层核膜，核孔控制大分子进出",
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
              "line": "遗传信息储存与转录场所，控制细胞代谢",
              "refs": {
                "cards": [
                  "SW-C-0909"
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
              "line": "双层膜，内膜向内折叠成嵴扩大面积",
              "refs": {
                "cards": [
                  "SW-GN-282"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "有氧呼吸主要场所，为生命活动供能",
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
          ]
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
              "line": "双层膜，含类囊体与基粒",
              "refs": {
                "cards": [
                  "SW-GN-277"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "光反应在类囊体膜，暗反应在基质",
              "refs": {
                "cards": [
                  "SW-GN-277"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "主要分布于植物绿色组织细胞",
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
          ]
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
              "line": "单层膜，分粗面与光面",
              "refs": {
                "cards": [
                  "SW-GN-275"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "粗面加工蛋白质，光面合成脂质",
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
          ]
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
              "line": "单层膜，由扁平囊和小泡组成",
              "refs": {
                "cards": [
                  "SW-GN-285"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D02",
              "line": "对来自内质网的蛋白质加工、分类、包装",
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
          ]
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
              "line": "无膜结构，由 rRNA 和蛋白质组成",
              "refs": {
                "cards": [
                  "SW-GN-278"
                ],
                "quiz": []
              }
            },
            {
              "dim": "SW-T-XB-D03",
              "line": "原核细胞与真核细胞共有",
              "refs": {
                "cards": [
                  "SW-GN-278",
                  "SW-C-0891"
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
              "dim": "SW-T-XB-D02",
              "line": "“消化车间”，分解衰老、损伤细胞器与侵入病菌",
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
          ]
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
              "dim": "SW-T-XB-D03",
              "line": "成熟植物细胞有大液泡，调节渗透压",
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
          ]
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
              "dim": "SW-T-XB-D03",
              "line": "动物和低等植物细胞有，高等植物无",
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
          ]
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
              "SW-C-0907"
            ],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:分泌蛋白合成运输",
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
          "gloss": "看是否需载体、是否耗能、顺逆浓度梯度",
          "deep": {
            "steps": [
              "看是否需要载体",
              "看是否消耗能量",
              "看顺浓度还是逆浓度",
              "判断方式"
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
              "SW-GN-312"
            ],
            "quiz": []
          },
          "gap": [
            "card:物质跨膜运输方式",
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
        }
      ],
      "toolEdges": [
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
      "revision": 1,
      "updated": "2026-12-17",
      "openSlots": [
        {
          "id": "SW-T-XB-S01",
          "kind": "card",
          "name": "细胞膜结构与功能",
          "at": [
            "SW-T-XB-E01",
            "SW-T-XB-D01"
          ],
          "status": "open",
          "accept": "补流动镶嵌模型与功能卡"
        },
        {
          "id": "SW-T-XB-S02",
          "kind": "card",
          "name": "物质跨膜运输方式",
          "at": [
            "SW-T-XB-Q03"
          ],
          "status": "open",
          "accept": "补自由扩散/协助扩散/主动运输/胞吞胞吐对照卡"
        },
        {
          "id": "SW-T-XB-S03",
          "kind": "card",
          "name": "分泌蛋白合成运输",
          "at": [
            "SW-T-XB-C01"
          ],
          "status": "open",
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
