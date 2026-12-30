/* labs.js — 必修一理科实验卡视图 + 全量实验速查索引；源：zones/lab 与 content/learning/section-labs.json；勿手改，跑 node scripts/sync-labs.mjs */
window.WB_LABS = {
  "schema": "workbench/labs/v1",
  "version": "1.0.0",
  "updated": "2026-12-24",
  "source": "zones/lab/experiments-data.js ＋ lab-manifest.js ＋ content/learning/section-labs.json（节绑定）；scripts/sync-labs.mjs 生成",
  "meta": {
    "version": "3.3.7",
    "experiments": 103,
    "bySubject": {
      "WL": 24,
      "SW": 39,
      "HX": 40
    },
    "examModes": {
      "phy": 15,
      "chem": 26,
      "bio": 28,
      "total": 69
    }
  },
  "labs": [
    {
      "id": "WL-01",
      "s": "WL",
      "ch": "第一章 运动的描述",
      "title": "用打点计时器测速度",
      "gear": [
        "ticker",
        "ruler",
        "stand"
      ],
      "steps": [
        "固定打点计时器，纸带穿过限位孔",
        "接 4~6 V 交流电源，先通电后拉纸带",
        "取点迹清晰的一段，标出计数点",
        "用 Δx/Δt 求各点速度"
      ],
      "see": "纸带上点距逐渐变大 → 速度在增大",
      "why": "相邻两点时间间隔 T=0.02 s（50 Hz），v=Δx/2T 即中间时刻的瞬时速度",
      "traps": [
        "先拉纸带后通电，开头点迹糊",
        "用毫米刻度尺读到位，别估到 0.1 mm",
        "交流/直流接错，计时器不动"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 用打点计时器测速度」调速度与计数点间隔，实时看纸带点距、T 与 v；分步演示可看纸带与计数点处理。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 用打点计时器测速度",
          "note": "到实验室「教材核心实验台 · 用打点计时器测速度」调速度与计数点间隔，实时看纸带点距、T 与 v；分步演示可看纸带与计数点处理。",
          "href": "zones/lab/物理演示.html#phy-exam@wl01"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-01"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-01"
        },
        "preview": {
          "label": "教材核心实验台 · 用打点计时器测速度",
          "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl01"
        },
        "external": {
          "label": "MotionLab 运动与力",
          "note": "打点计时器与匀变速运动；配合纸带、光电门与速度图像",
          "href": "https://wedulab.com/labs/motion?lang=zh-CN"
        }
      }
    },
    {
      "id": "WL-02",
      "s": "WL",
      "ch": "第二章 匀变速直线运动",
      "title": "探究小车速度随时间变化的规律",
      "gear": [
        "cart",
        "ticker",
        "ruler",
        "stand"
      ],
      "steps": [
        "长木板一端垫高，平衡摩擦（轻推能匀速）",
        "纸带一端接小车，穿过计时器",
        "先通电，再放小车",
        "取 5 个计数点，算各点速度",
        "作 v-t 图"
      ],
      "see": "v-t 图是一条倾斜直线",
      "why": "斜率即加速度；截距为初速度，说明速度随时间均匀变化",
      "traps": [
        "没平衡摩擦，图线不过原点且偏折",
        "计数点间隔取错（每 5 个间隔为 1 个计数点，T=0.1 s）",
        "描点后连成折线而不是拟合直线"
      ],
      "lab": {
        "note": "改斜面倾角与摩擦看小车运动，结合纸带点距、v–t 斜率和 Δx=aT² 判断匀变速并求加速度。",
        "visual": {
          "type": "bench",
          "label": "斜面小车演示",
          "note": "改斜面倾角与摩擦看小车运动，结合纸带点距、v–t 斜率和 Δx=aT² 判断匀变速并求加速度。",
          "href": "zones/lab/物理演示.html#incline"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-02"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-02"
        },
        "preview": {
          "label": "斜面小车演示",
          "href": "zones/lab/物理演示.html?embed=1#incline"
        },
        "external": {
          "label": "MotionLab 运动与力",
          "note": "探究小车速度随时间变化；配合打点计时器纸带与 v–t 图像",
          "href": "https://wedulab.com/labs/motion?lang=zh-CN"
        }
      }
    },
    {
      "id": "WL-03",
      "s": "WL",
      "ch": "第二章 自由落体运动",
      "title": "测自由落体加速度",
      "gear": [
        "ticker",
        "ruler",
        "stand"
      ],
      "steps": [
        "重锤连纸带，竖直穿过计时器",
        "通电后释放重锤",
        "取前几个清晰点，量相邻间距",
        "用逐差法算 g"
      ],
      "see": "相邻间距差近似相等",
      "why": "匀变速直线运动 Δx=aT²，逐差法 g=[(s4+s5+s6)-(s1+s2+s3)]/9T²",
      "traps": [
        "纸带没竖直，摩擦使 g 偏小",
        "第一个点不是速度为零的点",
        "只用一段算 g，误差大"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 测自由落体加速度」改下落高度，看 t 与 g 测的变化；分步演示可看纸带与逐差法。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 测自由落体加速度",
          "note": "到实验室「教材核心实验台 · 测自由落体加速度」改下落高度，看 t 与 g 测的变化；分步演示可看纸带与逐差法。",
          "href": "zones/lab/物理演示.html#phy-exam@wl03"
        },
        "related": [
          {
            "type": "bench",
            "label": "单摆测 g（对照）",
            "note": "对照另一种测 g 方法：单摆用小角周期与 T²–L 拟合求 g",
            "href": "zones/lab/物理演示.html#pendulum"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-03"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-03"
        },
        "preview": {
          "label": "教材核心实验台 · 测自由落体加速度",
          "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl03"
        },
        "external": {
          "label": "MotionLab 运动与力",
          "note": "自由落体与光电门；配合测自由落体加速度",
          "href": "https://wedulab.com/labs/motion?lang=zh-CN"
        }
      }
    },
    {
      "id": "WL-04",
      "s": "WL",
      "ch": "第三章 重力与弹力",
      "title": "探究弹簧弹力与形变量的关系",
      "gear": [
        "spring",
        "ruler",
        "stand"
      ],
      "steps": [
        "弹簧竖直悬挂，记原长 l0",
        "逐次挂钩码，记总长 l 与钩码重力 F",
        "算形变量 x=l-l0",
        "作 F-x 图"
      ],
      "see": "F-x 为过原点直线",
      "why": "在弹性限度内 F=kx，斜率即劲度系数 k",
      "traps": [
        "超过弹性限度，图线弯曲",
        "把弹簧长度当形变量",
        "没减弹簧自重带来的原长偏差"
      ],
      "lab": {
        "note": "改钩码个数与弹簧劲度看 F–x 图线，检查伸长量是否从原长起算、斜率是否为劲度系数 k。",
        "visual": {
          "type": "bench",
          "label": "弹簧形变演示",
          "note": "改钩码个数与弹簧劲度看 F–x 图线，检查伸长量是否从原长起算、斜率是否为劲度系数 k。",
          "href": "zones/lab/物理演示.html#spring"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-04"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-04"
        },
        "preview": {
          "label": "弹簧形变演示",
          "href": "zones/lab/物理演示.html?embed=1#spring"
        },
        "external": null
      }
    },
    {
      "id": "WL-05",
      "s": "WL",
      "ch": "第三章 摩擦力",
      "title": "探究滑动摩擦力的大小",
      "gear": [
        "spring",
        "block",
        "board"
      ],
      "steps": [
        "木块放木板上，弹簧测力计水平拉",
        "匀速拉动，读测力计示数",
        "改变正压力（加砝码）重复",
        "作 f-F_N 图"
      ],
      "see": "匀速时示数稳定；f 随 F_N 正比增大",
      "why": "f=μF_N，匀速时拉力等于摩擦力；μ 为动摩擦因数，由接触面决定",
      "traps": [
        "没匀速就读数，读的是最大静摩擦附近的值",
        "测力计没调零",
        "把接触面积当成影响因素"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 探究滑动摩擦力的大小」改 μ、质量与拉动方式，辨析匀速与加速读数；分步演示看二力平衡。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 探究滑动摩擦力的大小",
          "note": "到实验室「教材核心实验台 · 探究滑动摩擦力的大小」改 μ、质量与拉动方式，辨析匀速与加速读数；分步演示看二力平衡。",
          "href": "zones/lab/物理演示.html#phy-exam@wl05"
        },
        "related": [
          {
            "type": "bench",
            "label": "斜面小车（改 μ 看加速度）",
            "note": "改变摩擦因数 μ，看 tanθ 与 μ 对下滑加速度的影响",
            "href": "zones/lab/物理演示.html#incline"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-05"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-05"
        },
        "preview": {
          "label": "教材核心实验台 · 探究滑动摩擦力的大小",
          "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl05"
        },
        "external": {
          "label": "MotionLab 运动与力",
          "note": "滑动摩擦与弹簧测力计；配合摩擦力测量",
          "href": "https://wedulab.com/labs/motion?lang=zh-CN"
        }
      }
    },
    {
      "id": "WL-06",
      "s": "WL",
      "ch": "第三章 力的合成",
      "title": "验证力的平行四边形定则",
      "gear": [
        "spring",
        "board",
        "ruler"
      ],
      "steps": [
        "白纸固定，橡皮条一端固定",
        "两弹簧测力计成角拉结点到 O，记示数与方向",
        "一个测力计拉同一结点到 O，记示数与方向",
        "按标度作平行四边形，比较对角线"
      ],
      "see": "对角线与单个拉力几乎重合",
      "why": "合力与分力效果相同（都到 O 点），故遵循平行四边形定则",
      "traps": [
        "两次结点位置不同，等效前提没了",
        "只记大小不记方向",
        "弹簧与木板不平行，读数偏大"
      ],
      "lab": {
        "note": "实验后用共点力动态平衡台拓展：动态三角形、拉密定理、相似三角形、辅助圆与晾衣绳五模型，验证平行四边形/三角形定则并迁移到动态平衡题型。",
        "visual": {
          "type": "bench",
          "label": "共点力动态平衡（拓展）",
          "note": "实验后用共点力动态平衡台拓展：动态三角形、拉密定理、相似三角形、辅助圆与晾衣绳五模型，验证平行四边形/三角形定则并迁移到动态平衡题型。",
          "href": "zones/lab/物理演示.html#equilibrium"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-06"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-06"
        },
        "preview": {
          "label": "共点力动态平衡（拓展）",
          "href": "zones/lab/物理演示.html?embed=1#equilibrium"
        },
        "external": null
      }
    },
    {
      "id": "WL-07",
      "s": "WL",
      "ch": "第四章 牛顿第二定律",
      "title": "探究加速度与力、质量的关系",
      "gear": [
        "cart",
        "track",
        "ticker",
        "weights"
      ],
      "steps": [
        "平衡摩擦",
        "保持小车质量不变，改砂桶质量测 a",
        "保持拉力不变，往小车加砝码测 a",
        "分别作 a-F、a-1/m 图"
      ],
      "see": "a-F 过原点直线；a-1/m 也过原点直线",
      "why": "a∝F（m 一定）、a∝1/m（F 一定），合成即 F=ma",
      "traps": [
        "砂桶质量未远小于小车质量，绳张力不等于砂桶重力",
        "没平衡摩擦",
        "先放小车后通电"
      ],
      "lab": {
        "note": "改倾角与 μ 看小车加速度变化，验证 F=ma 的控制变量与 v–t 图线斜率求 a。",
        "visual": {
          "type": "bench",
          "label": "斜面小车演示",
          "note": "改倾角与 μ 看小车加速度变化，验证 F=ma 的控制变量与 v–t 图线斜率求 a。",
          "href": "zones/lab/物理演示.html#incline"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-07"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-07"
        },
        "preview": {
          "label": "斜面小车演示",
          "href": "zones/lab/物理演示.html?embed=1#incline"
        },
        "external": {
          "label": "MotionLab 运动与力",
          "note": "牛顿第二定律与气垫导轨；配合 a 与 F、m 的关系",
          "href": "https://wedulab.com/labs/motion?lang=zh-CN"
        }
      }
    },
    {
      "id": "WL-08",
      "s": "WL",
      "ch": "第四章 超重和失重",
      "title": "超重与失重的观察",
      "gear": [
        "spring",
        "weights"
      ],
      "steps": [
        "钩码挂弹簧测力计下静止，记示数",
        "手持测力计突然上升、突然下降",
        "观察示数与静止时对比"
      ],
      "see": "加速上升示数变大（超重）；加速下降示数变小（失重）",
      "why": "示数看的是拉力：N-mg=ma 向上加速则 N>mg；完全失重时 N=0",
      "traps": [
        "把“上升”等同超重，其实要看加速度方向",
        "把失重当成重力消失",
        "测力计晃动导致读数不稳"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 超重与失重」切换运动状态，比较重力 mg 与视重 N；分步演示看超重、失重判据。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 超重与失重的观察",
          "note": "到实验室「教材核心实验台 · 超重与失重」切换运动状态，比较重力 mg 与视重 N；分步演示看超重、失重判据。",
          "href": "zones/lab/物理演示.html#phy-exam@wl08"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#WL-08"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-WL-08"
        },
        "preview": {
          "label": "教材核心实验台 · 超重与失重的观察",
          "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl08"
        },
        "external": {
          "label": "MotionLab 运动与力",
          "note": "超重与失重；配合弹簧测力计或电梯情境",
          "href": "https://wedulab.com/labs/motion?lang=zh-CN"
        }
      }
    },
    {
      "id": "SW-01",
      "s": "SW",
      "ch": "第1章 走近细胞",
      "title": "用高倍显微镜观察多种细胞",
      "gear": [
        "microscope",
        "slide",
        "dropper"
      ],
      "steps": [
        "低倍镜找物像，调粗准焦螺旋",
        "把目标移到视野中央",
        "转高倍镜，调细准焦螺旋",
        "调光圈与反光镜增亮"
      ],
      "see": "细胞形态多样，但都有细胞膜与细胞质",
      "why": "高倍镜视野小、亮度低，只能调细准焦螺旋；放大倍数是长度放大",
      "traps": [
        "高倍镜下用粗准焦螺旋压碎装片",
        "未先在低倍镜定位",
        "把放大倍数当面积倍数"
      ],
      "lab": {
        "note": "在显微镜演示中切换低倍/高倍，观察视野亮度、细胞大小与数目变化。",
        "visual": {
          "type": "bench",
          "label": "高倍显微镜演示",
          "note": "在显微镜演示中切换低倍/高倍，观察视野亮度、细胞大小与数目变化。",
          "href": "zones/lab/生物演示.html#microscope"
        },
        "related": [
          {
            "type": "compare",
            "label": "真核 vs 原核（观察对象对照）",
            "note": "对照真核与原核细胞结构，明确显微镜下观察对象的差异",
            "href": "zones/lab/模型演示.html#compare-cell"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-01"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-01"
        },
        "preview": {
          "label": "高倍显微镜演示",
          "href": "zones/lab/生物演示.html?embed=1#microscope"
        },
        "external": {
          "label": "MicroLab 显微镜实验台",
          "note": "高倍显微镜；配合 26 种玻片与规范操作",
          "href": "https://wedulab.com/labs/micro?lang=zh-CN"
        }
      }
    },
    {
      "id": "SW-02",
      "s": "SW",
      "ch": "第2章 组成细胞的分子",
      "title": "检测生物组织中的糖类、脂肪、蛋白质",
      "gear": [
        "tube",
        "burner",
        "dropper"
      ],
      "steps": [
        "还原糖：组织样液 + 斐林试剂，水浴加热",
        "脂肪：花生子叶切片 + 苏丹Ⅲ",
        "蛋白质：样液 + 双缩脲试剂 A、B"
      ],
      "see": "砖红色沉淀 / 橘黄色颗粒 / 紫色",
      "why": "斐林试剂需水浴加热且现配；双缩脲先 A 后 B，不需加热",
      "traps": [
        "双缩脲把 A、B 混合后加（应先 A 后 B）",
        "斐林试剂不加热或未现配",
        "把苏丹Ⅲ（橘黄）与苏丹Ⅳ（红）混用"
      ],
      "lab": {
        "note": "对照生物大分子与小分子的单体、元素与检测方法，再回到本卡核对斐林、双缩脲、苏丹Ⅲ现象。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 物质鉴定",
          "note": "对照生物大分子与小分子的单体、元素与检测方法，再回到本卡核对斐林、双缩脲、苏丹Ⅲ现象。",
          "href": "zones/lab/生物演示.html#bio-exam@bioassay"
        },
        "related": [
          {
            "type": "compare",
            "label": "生物大分子 vs 小分子",
            "note": "从元素、单体与检测方法对比",
            "href": "zones/lab/模型演示.html#compare-biomacro"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-02"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-02"
        },
        "preview": {
          "label": "教材核心实验台 · 物质鉴定",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioassay"
        },
        "external": null
      }
    },
    {
      "id": "SW-03",
      "s": "SW",
      "ch": "第2章 组成细胞的分子",
      "title": "观察 DNA 和 RNA 在细胞中的分布",
      "gear": [
        "microscope",
        "slide",
        "burner"
      ],
      "steps": [
        "口腔上皮细胞制片",
        "盐酸水解，冲洗",
        "甲基绿吡罗红染色",
        "显微镜观察"
      ],
      "see": "细胞核呈绿色，细胞质呈红色",
      "why": "甲基绿染 DNA（核），吡罗红染 RNA（质）；盐酸改变膜通透性并使染色质分离",
      "traps": [
        "水解时间过长破坏结构",
        "染液混合比例不对",
        "把两种染料的颜色记反"
      ],
      "lab": {
        "note": "看 DNA 与 RNA 在五碳糖、碱基、分布上的差异，对应甲基绿/吡罗红染色的分布结论。",
        "visual": {
          "type": "compare",
          "label": "DNA vs RNA 对比",
          "note": "看 DNA 与 RNA 在五碳糖、碱基、分布上的差异，对应甲基绿/吡罗红染色的分布结论。",
          "href": "zones/lab/模型演示.html#compare-dnarna"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-03"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-03"
        },
        "preview": {
          "label": "DNA vs RNA 对比",
          "href": "zones/lab/模型演示.html?embed=1#compare-dnarna"
        },
        "external": {
          "label": "GeneLab 基因的表达",
          "note": "DNA 与 RNA 分布；配合转录、翻译与中心法则",
          "href": "https://wedulab.com/labs/gene?lang=zh-CN"
        }
      }
    },
    {
      "id": "SW-04",
      "s": "SW",
      "ch": "第2章 组成细胞的分子",
      "title": "检测细胞中的无机盐与水分",
      "gear": [
        "tube",
        "burner",
        "balance"
      ],
      "steps": [
        "烘干种子测自由水与结合水比例变化",
        "灼烧种子得灰烬",
        "比较不同状态种子的代谢强弱"
      ],
      "see": "自由水比例高的种子代谢旺、耐旱差",
      "why": "自由水是溶剂与反应介质；结合水是结构水，比例高抗逆性强",
      "traps": [
        "把烘干失去的水全当自由水",
        "忽略无机盐以离子形式存在",
        "只记结论不记判据"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 细胞中的水与无机盐」选种子状态（萌发/烘干/烘烤/灰烬），看自由水与结合水比例、代谢抗逆与灰烬；分步演示可对照烘干失自由水与灼烧留无机盐。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 细胞中的水与无机盐",
          "note": "到实验室「教材核心实验台 · 细胞中的水与无机盐」选种子状态（萌发/烘干/烘烤/灰烬），看自由水与结合水比例、代谢抗逆与灰烬；分步演示可对照烘干失自由水与灼烧留无机盐。",
          "href": "zones/lab/生物演示.html#bio-exam@biowater"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-04"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-04"
        },
        "preview": {
          "label": "教材核心实验台 · 细胞中的水与无机盐",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@biowater"
        },
        "external": null
      }
    },
    {
      "id": "SW-05",
      "s": "SW",
      "ch": "第3章 细胞膜",
      "title": "体验制备细胞膜的方法",
      "gear": [
        "microscope",
        "slide",
        "dropper"
      ],
      "steps": [
        "取哺乳动物成熟红细胞稀释液",
        "滴加蒸馏水，制成装片",
        "显微镜下观察变化"
      ],
      "see": "红细胞吸水膨胀，最终破裂",
      "why": "动物细胞无细胞壁，吸水易涨破；哺乳动物成熟红细胞无细胞核与细胞器，膜纯净",
      "traps": [
        "用植物细胞（有细胞壁，不涨破）",
        "用鸡血（有核，膜不纯）",
        "把渗透吸水当成主动运输"
      ],
      "lab": {
        "note": "看细胞膜与跨膜运输对比；进入跨膜运输实验台，调节膜内外浓度、转运蛋白与 ATP，比较自由扩散、协助扩散与主动运输；结合植物/动物细胞差异理解为什么选哺乳动物成熟红细胞。",
        "visual": {
          "type": "compare",
          "label": "细胞膜与跨膜运输对比",
          "note": "看细胞膜与跨膜运输对比；进入跨膜运输实验台，调节膜内外浓度、转运蛋白与 ATP，比较自由扩散、协助扩散与主动运输；结合植物/动物细胞差异理解为什么选哺乳动物成熟红细胞。",
          "href": "zones/lab/模型演示.html#compare-transport"
        },
        "related": [
          {
            "type": "compare",
            "label": "植物 vs 动物细胞（选材依据）",
            "note": "动物细胞无细胞壁，成熟红细胞无细胞核和众多细胞器",
            "href": "zones/lab/模型演示.html#compare-plantanimal"
          },
          {
            "type": "bench",
            "label": "跨膜运输实验台（自由扩散 / 协助扩散 / 主动运输）",
            "note": "动态观察浓度差、转运蛋白与 ATP 对运输方向和速率的影响",
            "href": "zones/lab/生物演示.html#transport"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-05"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-05"
        },
        "preview": {
          "label": "细胞膜与跨膜运输对比",
          "href": "zones/lab/模型演示.html?embed=1#compare-transport"
        },
        "external": null
      }
    },
    {
      "id": "SW-06",
      "s": "SW",
      "ch": "第3章 细胞器",
      "title": "观察叶绿体和细胞质流动",
      "gear": [
        "microscope",
        "slide",
        "dropper"
      ],
      "steps": [
        "取藓类叶片或菠菜叶下表皮",
        "制片，低倍镜找叶绿体",
        "转高倍镜观察流动方向"
      ],
      "see": "叶绿体呈绿色椭球，随细胞质环流移动",
      "why": "叶绿体是光合场所；细胞质流动与代谢强度相关",
      "traps": [
        "用根细胞（无叶绿体）",
        "把叶绿体当线粒体",
        "观察时室温过低，流动慢"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 叶绿体与细胞质流动」选材料、光照与温度，看叶绿体形态分布与细胞质流动速率；分步演示可对照装片观察与高倍显微镜操作。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 叶绿体与细胞质流动",
          "note": "到实验室「教材核心实验台 · 叶绿体与细胞质流动」选材料、光照与温度，看叶绿体形态分布与细胞质流动速率；分步演示可对照装片观察与高倍显微镜操作。",
          "href": "zones/lab/生物演示.html#bio-exam@biochloro"
        },
        "related": [
          {
            "type": "compare",
            "label": "植物 vs 动物细胞（叶绿体/液泡）",
            "note": "看植物细胞特有结构及其在渗透、光合中的作用",
            "href": "zones/lab/模型演示.html#compare-plantanimal"
          },
          {
            "type": "bench",
            "label": "高倍显微镜",
            "note": "高倍镜观察叶绿体与细胞质流动",
            "href": "zones/lab/生物演示.html#microscope"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-06"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-06"
        },
        "preview": {
          "label": "教材核心实验台 · 叶绿体与细胞质流动",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@biochloro"
        },
        "external": null
      }
    },
    {
      "id": "SW-07",
      "s": "SW",
      "ch": "第3章 细胞核",
      "title": "制作真核细胞三维结构模型",
      "gear": [
        "slide",
        "ruler",
        "balance"
      ],
      "steps": [
        "列出各结构与比例",
        "选材料（黏土/泡沫）标比例",
        "组装并标注名称",
        "互评：结构是否齐全、比例是否合理"
      ],
      "see": "模型能对应到膜、质、核与主要细胞器",
      "why": "模型是结构的简化表达，比例与位置关系本身就是知识",
      "traps": [
        "只堆材料不标比例",
        "把模型当实物照片",
        "漏掉细胞核或细胞壁（植物）"
      ],
      "lab": {
        "note": "到实验室「教材核心实验台 · 真核细胞三维模型」选植物/动物细胞、结构选择与比例，实时评分并指出混入的错误结构；分步演示与真核/原核对照可补充模型建构标准。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 真核细胞三维模型",
          "note": "到实验室「教材核心实验台 · 真核细胞三维模型」选植物/动物细胞、结构选择与比例，实时评分并指出混入的错误结构；分步演示与真核/原核对照可补充模型建构标准。",
          "href": "zones/lab/生物演示.html#bio-exam@biocell3d"
        },
        "related": [
          {
            "type": "compare",
            "label": "真核 vs 原核细胞",
            "note": "对照真核细胞核膜、细胞器与原核差异",
            "href": "zones/lab/模型演示.html#compare-cell"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-07"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-07"
        },
        "preview": {
          "label": "教材核心实验台 · 真核细胞三维模型",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@biocell3d"
        },
        "external": {
          "label": "CellLab 细胞三维结构",
          "note": "真核细胞三维结构；配合细胞剖面与细胞器",
          "href": "https://wedulab.com/labs/cell?lang=zh-CN"
        }
      }
    },
    {
      "id": "SW-08",
      "s": "SW",
      "ch": "第4章 物质的输入输出",
      "title": "探究植物细胞的吸水和失水",
      "gear": [
        "microscope",
        "slide",
        "dropper"
      ],
      "steps": [
        "紫色洋葱鳞片叶外表皮制片：清水滴片、展平、盖盖玻片",
        "低倍镜观察初始：细胞成片排列，液泡紫色、原生质层紧贴细胞壁",
        "盖玻片一侧滴 0.3 g·mL⁻¹ 蔗糖溶液，对侧用吸水纸引流，观察质壁分离",
        "盖玻片一侧滴清水，对侧用吸水纸引流，观察质壁分离复原"
      ],
      "see": "初始液泡紫色且原生质层紧贴细胞壁；蔗糖溶液中液泡变小变深、原生质层与细胞壁分离，间隙充满蔗糖溶液；清水后液泡变大变浅、原生质层重新贴壁复原",
      "why": "原生质层相当于半透膜且具有选择透过性，细胞液与外界溶液存在浓度差：外界浓度高时渗透失水（质壁分离），外界浓度低时渗透吸水（复原）",
      "traps": [
        "用无紫色液泡的细胞（看不出）",
        "蔗糖浓度过高，细胞死亡不能复原",
        "把质壁分离当成主动运输"
      ],
      "lab": {
        "note": "改外界溶液浓度看质壁分离与复原；用原生质层半透膜和浓度差解释现象。",
        "visual": {
          "type": "bench",
          "label": "质壁分离与复原演示",
          "note": "改外界溶液浓度看质壁分离与复原；用原生质层半透膜和浓度差解释现象。",
          "href": "zones/lab/生物演示.html#plasmolysis"
        },
        "related": [
          {
            "type": "compare",
            "label": "跨膜运输（渗透原理）",
            "note": "对照自由扩散、协助扩散、主动运输与渗透条件",
            "href": "zones/lab/模型演示.html#compare-transport"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-08"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-08"
        },
        "preview": {
          "label": "质壁分离与复原演示",
          "href": "zones/lab/生物演示.html?embed=1#plasmolysis"
        },
        "external": {
          "label": "CellLab 细胞三维结构",
          "note": "质壁分离与跨膜运输；配合主动运输 / 被动运输",
          "href": "https://wedulab.com/labs/cell?lang=zh-CN"
        }
      }
    },
    {
      "id": "SW-09",
      "s": "SW",
      "ch": "第5章 酶",
      "title": "比较过氧化氢在不同条件下的分解",
      "gear": [
        "tube",
        "burner",
        "dropper"
      ],
      "steps": [
        "4 支试管各加 2 mL H2O2",
        "分别：常温、加热、加 FeCl3、加肝脏研磨液",
        "观察气泡产生速率",
        "用带火星木条检验"
      ],
      "see": "加酶试管气泡最多，木条复燃最猛",
      "why": "酶降低活化能更显著，催化效率高于无机催化剂；加热是给分子供能不是降活化能",
      "traps": [
        "把加热当成“酶的作用”",
        "肝脏研磨液放置过久酶失活",
        "各管 H2O2 浓度不一致"
      ],
      "lab": {
        "note": "看酶降低活化能与 H₂O₂ 分解微观过程，比较加热、Fe³⁺、过氧化氢酶的催化差异。",
        "visual": {
          "type": "reaction",
          "label": "酶催化分解底物",
          "note": "看酶降低活化能与 H₂O₂ 分解微观过程，比较加热、Fe³⁺、过氧化氢酶的催化差异。",
          "href": "zones/lab/模型演示.html#reaction-enzyme"
        },
        "related": [
          {
            "type": "reaction",
            "label": "过氧化氢分解制氧气",
            "note": "看 H₂O₂ 分解的分子变化与 O₂ 检验",
            "href": "zones/lab/模型演示.html#reaction-h2o2"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-09"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-09"
        },
        "preview": {
          "label": "酶催化分解底物",
          "href": "zones/lab/模型演示.html?embed=1#reaction-enzyme"
        },
        "external": null
      }
    },
    {
      "id": "SW-10",
      "s": "SW",
      "ch": "第5章 细胞呼吸",
      "title": "探究酵母菌细胞呼吸的方式",
      "gear": [
        "tube",
        "beaker",
        "thermo"
      ],
      "steps": [
        "配制培养液：新鲜食用酵母菌 + 质量分数 5% 葡萄糖溶液，混匀后等量分装到两组锥形瓶",
        "有氧组：气泵 → NaOH 溶液（吸收空气中的 CO₂）→ 酵母菌培养液 → 澄清石灰水，持续通气并观察",
        "无氧组：酵母菌培养液密封放置一段时间（耗尽瓶内 O₂）后，再连通澄清石灰水观察",
        "比较两组澄清石灰水变浑浊的快慢与程度（或用溴麝香草酚蓝溶液由蓝变绿再变黄的时间）",
        "检测酒精：取两组滤液，分别滴加酸性重铬酸钾溶液，观察颜色变化",
        "分析对照结果：有氧组 CO₂ 多、无酒精；无氧组 CO₂ 较少、产生酒精"
      ],
      "see": "有氧组澄清石灰水迅速变浑浊且浑浊程度高，无氧组变浑浊较慢、程度较轻；有氧组滤液遇酸性重铬酸钾保持橙色，无氧组滤液使酸性重铬酸钾由橙色变为灰绿色。",
      "why": "酵母菌是兼性厌氧菌：有氧时进行有氧呼吸（C₆H₁₂O₆ + 6O₂ + 6H₂O →(酶) 6CO₂ + 12H₂O + 大量能量），产生大量 CO₂、不产生酒精；无氧时进行酒精发酵（C₆H₁₂O₆ →(酶) 2C₂H₅OH + 2CO₂ + 少量能量），产生酒精和少量 CO₂。NaOH 溶液吸收空气中的 CO₂ 排除干扰，无氧组密封放置一段时间耗尽瓶内 O₂ 形成无氧环境。",
      "traps": [
        "有氧装置不接 NaOH 溶液，空气中的 CO₂ 干扰导致结论不可靠；误认为 NaOH 提供 O₂ 或用于检测酒精。",
        "无氧组未密封或密封后未放置一段时间就检测，瓶内仍有 O₂。",
        "只观察石灰水是否变浑浊，不比较浑浊程度和变浑浊的快慢。",
        "检测酒精时未使用酸性条件，或误用澄清石灰水检测酒精。",
        "混淆产物：误认为无氧组产生大量 CO₂，或有氧组也产生酒精。",
        "把对比实验中的一组当作唯一对照组，忽略两组都是实验组、互为对照。"
      ],
      "lab": {
        "note": "切换有氧/无氧条件，看 CO₂ 与酒精检测结果差异，理解对比实验与兼性厌氧。",
        "visual": {
          "type": "bench",
          "label": "酵母菌细胞呼吸对照演示",
          "note": "切换有氧/无氧条件，看 CO₂ 与酒精检测结果差异，理解对比实验与兼性厌氧。",
          "href": "zones/lab/生物演示.html#respiration"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-10"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-10"
        },
        "preview": {
          "label": "酵母菌细胞呼吸对照演示",
          "href": "zones/lab/生物演示.html?embed=1#respiration"
        },
        "external": null
      }
    },
    {
      "id": "SW-11",
      "s": "SW",
      "ch": "第5章 光合作用",
      "title": "绿叶中色素的提取和分离",
      "gear": [
        "beaker",
        "funnel",
        "tube",
        "dropper"
      ],
      "steps": [
        "选取新鲜绿叶（如菠菜叶），去除主脉后剪碎放入研钵",
        "加入少许 SiO₂、少许 CaCO₃ 和 10 mL 无水乙醇，迅速、充分研磨提取色素",
        "单层尼龙布过滤：滤液收集到试管中，立即用棉塞塞紧试管口",
        "制备滤纸条：一端剪去两角，距剪角端约 1 cm 处用铅笔画细线；用毛细吸管画细、直、齐的滤液细线，干后重复 2～3 次",
        "纸层析：滤纸条有细线的一端朝下插入层析液（层析液不能没过滤液细线），加盖培养皿盖静置",
        "观察记录：自上而下胡萝卜素（橙黄色，最窄）、叶黄素（黄色）、叶绿素 a（蓝绿色，最宽）、叶绿素 b（黄绿色，最慢）"
      ],
      "see": "研磨后滤液呈鲜绿色；层析后滤纸条上出现四条色素带，自上而下依次为胡萝卜素（橙黄色，最窄）、叶黄素（黄色）、叶绿素 a（蓝绿色，最宽）、叶绿素 b（黄绿色，紧靠滤液细线）。",
      "why": "绿叶中的色素能溶解在有机溶剂无水乙醇中，可用无水乙醇提取色素；不同色素在层析液中的溶解度不同，溶解度高的随层析液在滤纸上扩散得快，溶解度低的扩散得慢，从而分离成四条色素带。SiO₂ 使研磨更充分，CaCO₃ 防止研磨中色素（叶绿素）被破坏；色素带宽度反映含量，叶绿素 a 最多、带最宽，胡萝卜素最少、带最窄。",
      "traps": [
        "混淆 SiO₂（使研磨充分）与 CaCO₃（防止叶绿素被破坏）的作用；未加 CaCO₃ 会使叶绿素带明显变浅。",
        "用清水代替无水乙醇提取色素；试管口不塞棉塞导致乙醇挥发。",
        "层析液没过滤液细线，色素溶解在层析液中，滤纸条上几乎看不到色素带。",
        "把胡萝卜素误认为最宽的色素带，或把叶绿素 a 误认为扩散最快的色素。",
        "认为叶绿素吸收绿光最多（实际几乎不吸收绿光，绿光被反射）。",
        "滤纸条不剪去两角、滤纸条贴靠容器壁、层析时不加盖培养皿盖。"
      ],
      "lab": {
        "note": "看提取与纸层析步骤，比较四条色素带的颜色、顺序与宽度。",
        "visual": {
          "type": "bench",
          "label": "色素提取与纸层析演示",
          "note": "看提取与纸层析步骤，比较四条色素带的颜色、顺序与宽度。",
          "href": "zones/lab/生物演示.html#pigments"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-11"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-11"
        },
        "preview": {
          "label": "色素提取与纸层析演示",
          "href": "zones/lab/生物演示.html?embed=1#pigments"
        },
        "external": null
      }
    },
    {
      "id": "SW-12",
      "s": "SW",
      "ch": "第6章 细胞的增殖",
      "title": "观察根尖分生组织细胞的有丝分裂",
      "gear": [
        "microscope",
        "slide",
        "burner"
      ],
      "steps": [
        "根尖解离（盐酸+酒精）",
        "漂洗、染色（龙胆紫）",
        "制片（压片）",
        "低倍找分生区，高倍找各期"
      ],
      "see": "可见间期、前期、中期、后期、末期",
      "why": "解离使细胞分离；染色使染色体着色；压片使细胞单层",
      "traps": [
        "解离不足，细胞重叠",
        "漂洗不净，染色浅",
        "只看到间期就说分裂不活跃（间期最长）"
      ],
      "lab": {
        "note": "看解离—漂洗—染色—制片流程；用高倍显微镜演示对照观察方式。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 根尖有丝分裂",
          "note": "看解离—漂洗—染色—制片流程；用高倍显微镜演示对照观察方式。",
          "href": "zones/lab/生物演示.html#bio-exam@biomitosis"
        },
        "related": [
          {
            "type": "bench",
            "label": "高倍显微镜",
            "note": "高倍镜观察根尖分生区与染色体形态",
            "href": "zones/lab/生物演示.html#microscope"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-12"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-12"
        },
        "preview": {
          "label": "教材核心实验台 · 根尖有丝分裂",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@biomitosis"
        },
        "external": {
          "label": "MicroLab 显微镜实验台",
          "note": "有丝分裂；配合根尖分生组织装片",
          "href": "https://wedulab.com/labs/micro?lang=zh-CN"
        }
      }
    },
    {
      "id": "HX-LAB-1.1",
      "s": "HX",
      "ch": "第一章 第一节 物质的分类及转化 · 实验1-1",
      "title": "氢氧化铁胶体的制备与丁达尔效应",
      "kind": "必做",
      "gear": [
        "小烧杯",
        "酒精灯",
        "三脚架",
        "陶土网",
        "胶头滴管",
        "激光笔"
      ],
      "gearIcons": [
        "beaker",
        "alcohol-lamp",
        "tripod",
        "wire-gauze",
        "dropper",
        "laser-pen"
      ],
      "steps": [
        "向小烧杯中加入约 25 mL 蒸馏水，加热至沸腾。",
        "向沸水中逐滴加入 5~6 滴饱和 FeCl₃ 溶液，继续煮沸至液体呈红褐色，立即停止加热。",
        "把烧杯置于暗处，用激光笔从侧面照射，从垂直于光路的方向观察。",
        "另取一杯 FeCl₃ 溶液作对照，同样照射比较。"
      ],
      "see": "滴入 FeCl₃ 后液体由黄色变为透明的红褐色，无沉淀。 激光照射时，液体中出现一条光亮的“通路”。 对照的 FeCl₃ 溶液没有光亮通路。",
      "why": "FeCl₃ 在沸水中水解生成 Fe(OH)₃ 胶体：FeCl₃ + 3H₂O =(△)= Fe(OH)₃(胶体) + 3HCl。 胶体粒子直径 1~100 nm，能散射光，故产生丁达尔效应；这是区分胶体与溶液、浊液的方法。",
      "traps": [
        "必须用饱和 FeCl₃ 溶液逐滴加入沸水，滴 NaOH 只能得到 Fe(OH)₃ 沉淀。",
        "不能长时间煮沸、不能搅拌，否则胶体聚沉。",
        "方程式写 Fe(OH)₃(胶体)，不写 ↓。"
      ],
      "fig": "HX-LAB-1.1",
      "lab": {
        "note": "到实验室「教材核心实验台 · Fe(OH)₃ 胶体与丁达尔效应」选水态、试剂与加热程度，实时看分散系类型、粒子直径与丁达尔效应；分步演示可看沸水滴加 FeCl₃ 与激光照射对照。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · Fe(OH)₃ 胶体与丁达尔效应",
          "note": "到实验室「教材核心实验台 · Fe(OH)₃ 胶体与丁达尔效应」选水态、试剂与加热程度，实时看分散系类型、粒子直径与丁达尔效应；分步演示可看沸水滴加 FeCl₃ 与激光照射对照。",
          "href": "zones/lab/化学演示.html#chem-exam@hxcolloid"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铁",
            "note": "看 Fe 常见物质、Fe(OH)₃ 生成与 Fe³⁺ 水解",
            "href": "zones/lab/模型演示.html#periodic-Fe"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-1.1"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-1.1"
        },
        "preview": {
          "label": "教材核心实验台 · Fe(OH)₃ 胶体与丁达尔效应",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcolloid"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-1.2",
      "s": "HX",
      "ch": "第一章 第二节 离子反应 · 实验1-2",
      "title": "电解质溶液的导电性",
      "kind": "必做",
      "gear": [
        "烧杯",
        "石墨电极",
        "电源",
        "小灯泡",
        "导线",
        "药匙"
      ],
      "gearIcons": [
        "beaker",
        "graphite-electrode",
        "power-source",
        "bulb",
        "wire",
        "spatula"
      ],
      "steps": [
        "取干燥的 NaCl 固体、KNO₃ 固体分别放入烧杯。",
        "插入两根石墨电极，串联小灯泡后接电源，观察灯泡是否发光。",
        "向固体中加入蒸馏水并用玻璃棒搅拌溶解，再观察灯泡。",
        "另测蒸馏水本身能否使灯泡发光。"
      ],
      "see": "干燥的 NaCl、KNO₃ 固体：灯泡不亮。 加水溶解后：灯泡变亮。 蒸馏水：灯泡不亮或极暗。",
      "why": "电解质在水溶液中（或熔融状态）能导电，原因是电离出自由移动的离子：NaCl = Na⁺ + Cl⁻。 固体中离子被束缚在晶格内不能自由移动，故不导电；导电的本质是自由离子的定向移动。",
      "traps": [
        "电解质不等于导电物质：固体电解质不导电，导电要能自由移动的离子。",
        "NaCl 溶液导电不是分子电离出电子；金属导电靠自由电子，机理不同。",
        "灯泡亮度反映离子浓度与迁移能力，不能直接判断强弱电解质。"
      ],
      "fig": "HX-LAB-1.2",
      "lab": {
        "note": "到实验室「教材核心实验台 · 电解质溶液的导电性」切换到导电性任务并选样品（干燥 NaCl、溶液、蒸馏水、蔗糖），实时看灯泡亮度与自由离子解释；分步演示与 NaCl 离子晶体模型可对照导电本质。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 电解质溶液的导电性",
          "note": "到实验室「教材核心实验台 · 电解质溶液的导电性」切换到导电性任务并选样品（干燥 NaCl、溶液、蒸馏水、蔗糖），实时看灯泡亮度与自由离子解释；分步演示与 NaCl 离子晶体模型可对照导电本质。",
          "href": "zones/lab/化学演示.html#chem-exam@hxion"
        },
        "related": [
          {
            "type": "model",
            "label": "NaCl 离子晶体模型",
            "note": "看 Na⁺/Cl⁻ 离子键与晶体结构",
            "href": "zones/lab/模型演示.html#nacl"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-1.2"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-1.2"
        },
        "preview": {
          "label": "教材核心实验台 · 电解质溶液的导电性",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxion"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-1.3",
      "s": "HX",
      "ch": "第一章 第二节 离子反应 · 实验1-3",
      "title": "硫酸钠与氯化钡的离子反应",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管"
      ],
      "gearIcons": [
        "test-tube",
        "dropper"
      ],
      "steps": [
        "取两支试管，分别加入少量 Na₂SO₄ 溶液和 BaCl₂ 溶液。",
        "把两种溶液混合（或将 BaCl₂ 溶液滴入 Na₂SO₄ 溶液），振荡，观察。"
      ],
      "see": "立即产生白色沉淀。",
      "why": "化学方程式：Na₂SO₄ + BaCl₂ = BaSO₄↓ + 2NaCl。 离子方程式：Ba²⁺ + SO₄²⁻ = BaSO₄↓；Na⁺、Cl⁻ 未参加反应，是旁观离子。",
      "traps": [
        "难溶物、气体、水、弱电解质在离子方程式中不拆。",
        "BaSO₄ 是沉淀，不能拆成离子；两边不能同时保留未反应的 Na⁺、Cl⁻。",
        "写完后要查原子守恒与电荷守恒。"
      ],
      "fig": "HX-LAB-1.3",
      "lab": {
        "note": "到实验室「教材核心实验台 · Na₂SO₄ 与 BaCl₂ 的离子反应」切换到离子反应任务并选混合方式，实时看沉淀现象、离子方程式与旁观离子；分步演示可看 BaSO₄ 白色沉淀。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · Na₂SO₄ 与 BaCl₂ 的离子反应",
          "note": "到实验室「教材核心实验台 · Na₂SO₄ 与 BaCl₂ 的离子反应」切换到离子反应任务并选混合方式，实时看沉淀现象、离子方程式与旁观离子；分步演示可看 BaSO₄ 白色沉淀。",
          "href": "zones/lab/化学演示.html#chem-exam@hxion"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钡",
            "note": "看 BaSO₄ 沉淀与钡的常见反应",
            "href": "zones/lab/模型演示.html#periodic-Ba"
          },
          {
            "type": "periodic",
            "label": "元素周期表 · 硫",
            "note": "看 SO₄²⁻ 与含硫物质",
            "href": "zones/lab/模型演示.html#periodic-S"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-1.3"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-1.3"
        },
        "preview": {
          "label": "教材核心实验台 · Na₂SO₄ 与 BaCl₂ 的离子反应",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxion"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.1",
      "s": "HX",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-1",
      "title": "钠的取用、切割与表面氧化",
      "kind": "必做",
      "gear": [
        "镊子",
        "滤纸",
        "小刀",
        "玻璃片",
        "试剂瓶"
      ],
      "gearIcons": [
        "tweezers",
        "filter-paper",
        "knife",
        "glass-plate",
        "reagent-bottle"
      ],
      "steps": [
        "用镊子从盛煤油的试剂瓶中取出一小块钠，放在滤纸上吸干表面煤油。",
        "把钠放在玻璃片上，用小刀切去一端外皮。",
        "观察切面的光泽和颜色，并留意切面随时间的变化。"
      ],
      "see": "钠很软，容易用小刀切开。 切面呈银白色金属光泽。 切面很快变暗，失去光泽。",
      "why": "钠是银白色、质软、密度小（0.97 g/cm³）、熔点低（97.79 ℃）的活泼金属。 常温下被氧化：4Na + O₂ = 2Na₂O（白色）；故钠保存在煤油或石蜡油中隔绝空气和水。",
      "traps": [
        "不能用手直接接触钠，必须用镊子。",
        "剩余的钠要放回煤油瓶，不能丢入水槽或垃圾桶。",
        "“变暗”是生成 Na₂O 的氧化过程，不是吸水潮解。"
      ],
      "fig": "HX-LAB-2.1",
      "lab": {
        "note": "到实验室「教材核心实验台 · 钠的取用与表面氧化」切换到切割观察任务，选是否吸干煤油，看切面银白色变暗与 Na₂O 生成；分步演示与周期表钠详情可对照钠的物理性质与保存。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 钠的取用与表面氧化",
          "note": "到实验室「教材核心实验台 · 钠的取用与表面氧化」切换到切割观察任务，选是否吸干煤油，看切面银白色变暗与 Na₂O 生成；分步演示与周期表钠详情可对照钠的物理性质与保存。",
          "href": "zones/lab/化学演示.html#chem-exam@hxna"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "看 Na 的原子结构、常见物质、方程式与离子方程式筛选",
            "href": "zones/lab/模型演示.html#periodic-Na"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.1"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.1"
        },
        "preview": {
          "label": "教材核心实验台 · 钠的取用与表面氧化",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxna"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.2",
      "s": "HX",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-2",
      "title": "钠在空气中加热",
      "kind": "必做",
      "gear": [
        "坩埚",
        "泥三角",
        "三脚架",
        "酒精灯",
        "坩埚钳",
        "镊子",
        "滤纸"
      ],
      "gearIcons": [
        "crucible",
        "pipe-clay-triangle",
        "tripod",
        "alcohol-lamp",
        "crucible-tongs",
        "tweezers",
        "filter-paper"
      ],
      "steps": [
        "加热一个干燥的坩埚。",
        "切取绿豆大的一块钠，用滤纸吸干煤油，迅速投入热坩埚中。",
        "继续加热片刻，待钠熔化后立即撤去酒精灯，观察现象。"
      ],
      "see": "钠先熔化成小球。 随即剧烈燃烧，发出黄色火焰。 生成淡黄色固体。",
      "why": "2Na + O₂ =(△)= Na₂O₂（过氧化钠，淡黄色）。 条件不同产物不同：常温缓慢氧化得 Na₂O（白色），加热燃烧得 Na₂O₂（淡黄色）。",
      "traps": [
        "不能近距离俯视坩埚，防止钠粒溅出伤眼。",
        "钠块只能取绿豆大，坩埚必须干燥，否则遇水爆溅。",
        "反应后的坩埚要用坩埚钳夹取，不能用手。"
      ],
      "fig": "HX-LAB-2.2",
      "lab": {
        "note": "到实验室「教材核心实验台 · 钠在空气中加热」切换到加热燃烧任务，选煤油处理与钠块大小，看熔成小球、黄色火焰与淡黄色 Na₂O₂；分步演示可对照常温/加热产物差异。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 钠在空气中加热",
          "note": "到实验室「教材核心实验台 · 钠在空气中加热」切换到加热燃烧任务，选煤油处理与钠块大小，看熔成小球、黄色火焰与淡黄色 Na₂O₂；分步演示可对照常温/加热产物差异。",
          "href": "zones/lab/化学演示.html#chem-exam@hxna"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "看 Na 的 Bohr 结构、Na₂O/Na₂O₂ 与常见反应",
            "href": "zones/lab/模型演示.html#periodic-Na"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.2"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.2"
        },
        "preview": {
          "label": "教材核心实验台 · 钠在空气中加热",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxna"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.3",
      "s": "HX",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-3",
      "title": "过氧化钠与水反应",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管",
        "火柴",
        "pH试纸"
      ],
      "gearIcons": [
        "test-tube",
        "dropper",
        "matches",
        "ph-paper"
      ],
      "steps": [
        "向盛有 1~2 g Na₂O₂ 固体的试管中滴入 1~2 mL 水。",
        "立即把带火星的木条伸入试管口，检验生成的气体。",
        "用手轻轻触摸试管外壁，感受温度变化。",
        "用 pH 试纸检验所得溶液的酸碱性。"
      ],
      "see": "固体溶解并有大量气泡产生。 带火星的木条复燃。 试管外壁发热。 溶液使 pH 试纸变蓝，显碱性。",
      "why": "2Na₂O₂ + 2H₂O = 4NaOH + O₂↑，反应放热。 Na₂O₂ 中氧为 -1 价，反应中既被氧化又被还原（自身歧化），既是氧化剂又是还原剂。 可作供氧剂：2Na₂O₂ + 2CO₂ = 2Na₂CO₃ + O₂。",
      "traps": [
        "带火星木条要“立即”伸入，氧气易逸散。",
        "Na₂O₂ 中氧元素是 -1 价，不是 -2 价。",
        "不能用手直接接触 Na₂O₂ 固体，有强腐蚀性。"
      ],
      "fig": "HX-LAB-2.3",
      "lab": {
        "note": "到实验室「教材核心实验台 · 过氧化钠与水反应」切换 Na₂O₂ + H₂O / CO₂ 反应物，选气体与溶液检验，看带火星木条复燃、酚酞变红与 −1 价氧歧化；分步演示可对照供氧剂原理。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 过氧化钠与水反应",
          "note": "到实验室「教材核心实验台 · 过氧化钠与水反应」切换 Na₂O₂ + H₂O / CO₂ 反应物，选气体与溶液检验，看带火星木条复燃、酚酞变红与 −1 价氧歧化；分步演示可对照供氧剂原理。",
          "href": "zones/lab/化学演示.html#chem-exam@hxperox"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "看 Na₂O₂ 中 O 为 −1 价、歧化反应与常见物质",
            "href": "zones/lab/模型演示.html#periodic-Na"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.3"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.3"
        },
        "preview": {
          "label": "教材核心实验台 · 过氧化钠与水反应",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxperox"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.4",
      "s": "HX",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-4",
      "title": "碳酸钠与碳酸氢钠的性质对比",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管",
        "温度计",
        "药匙"
      ],
      "gearIcons": [
        "test-tube",
        "dropper",
        "thermometer",
        "spatula"
      ],
      "steps": [
        "两支试管分别加入约 1 g Na₂CO₃ 和 NaHCO₃，观察外观。",
        "各滴入几滴水，振荡，观察现象；插入温度计比较温度变化。",
        "继续各加入 5 mL 水，用力振荡，观察溶解情况。",
        "各滴入 1~2 滴酚酞溶液，比较颜色深浅。"
      ],
      "see": "Na₂CO₃ 是白色粉末，NaHCO₃ 是细小的白色晶体。 加少量水后 Na₂CO₃ 结块变成晶体且放热；NaHCO₃ 溶解且吸热。 加水 5 mL 后两者都能溶解，NaHCO₃ 溶解度较小。 滴酚酞后两溶液都变红，Na₂CO₃ 的红色更深。",
      "why": "Na₂CO₃ 遇少量水生成水合碳酸钠（Na₂CO₃·xH₂O）并放热，故结块。 两者溶液均显碱性，同浓度时 Na₂CO₃ 碱性强于 NaHCO₃。",
      "traps": [
        "温度变化方向不能记反：Na₂CO₃ 放热、NaHCO₃ 吸热。",
        "“结块”是生成结晶水合物，不是分解。",
        "滴水要少（几滴）才看得到结块，直接加 5 mL 看不出。"
      ],
      "fig": "HX-LAB-2.4",
      "lab": {
        "note": "在限量反应演示改盐酸滴加顺序，看 Na₂CO₃ 与 NaHCO₃ 冒泡时机差异；周期表钠详情对照碳酸盐。",
        "visual": {
          "type": "bench",
          "label": "限量反应演示（含 Na₂CO₃+盐酸）",
          "note": "在限量反应演示改盐酸滴加顺序，看 Na₂CO₃ 与 NaHCO₃ 冒泡时机差异；周期表钠详情对照碳酸盐。",
          "href": "zones/lab/化学演示.html#limit"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "对照 Na₂CO₃/NaHCO₃ 的组成与反应",
            "href": "zones/lab/模型演示.html#periodic-Na"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.4"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.4"
        },
        "preview": {
          "label": "限量反应演示（含 Na₂CO₃+盐酸）",
          "href": "zones/lab/化学演示.html?embed=1#limit"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.5",
      "s": "HX",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-5",
      "title": "碳酸钠与碳酸氢钠的热稳定性",
      "kind": "必做",
      "gear": [
        "试管",
        "试管夹",
        "铁架台",
        "酒精灯",
        "导管",
        "烧杯"
      ],
      "gearIcons": [
        "test-tube",
        "test-tube-clamp",
        "iron-stand",
        "alcohol-lamp",
        "delivery-tube",
        "beaker"
      ],
      "steps": [
        "按图组装：试管口略向下倾斜，管内分别装 Na₂CO₃、NaHCO₃，管口用带导管的塞子导出气体。",
        "把导管末端伸入盛澄清石灰水的烧杯中。",
        "分别加热两支试管，比较现象。"
      ],
      "see": "加热 Na₂CO₃：无明显变化，石灰水不变浑浊。 加热 NaHCO₃：试管口内壁出现水珠，放出的气体使澄清石灰水变浑浊。",
      "why": "2NaHCO₃ =(△)= Na₂CO₃ + H₂O + CO₂↑；Na₂CO₃ 受热稳定。 可据此用加热法鉴别两者，也可用加热法除去 Na₂CO₃ 中混有的 NaHCO₃。",
      "traps": [
        "试管口要略向下倾斜，防止冷凝水倒流炸裂。",
        "实验结束先撤导管再撤酒精灯，防止倒吸。",
        "石灰水变浑浊只能证明有 CO₂，须与加热条件结合才能说明是 NaHCO₃ 分解。"
      ],
      "fig": "HX-LAB-2.5",
      "lab": {
        "note": "到实验室「教材核心实验台 · 碳酸钠与碳酸氢钠热稳定性」选加热样品、试管口方向与结束顺序，实时看水珠、石灰水变浑浊与倒吸风险；分步演示可看套管加热对照。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 碳酸钠与碳酸氢钠热稳定性",
          "note": "到实验室「教材核心实验台 · 碳酸钠与碳酸氢钠热稳定性」选加热样品、试管口方向与结束顺序，实时看水珠、石灰水变浑浊与倒吸风险；分步演示可看套管加热对照。",
          "href": "zones/lab/化学演示.html#chem-exam@hxnahco3"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "对照 Na₂CO₃/NaHCO₃ 的组成与反应",
            "href": "zones/lab/模型演示.html#periodic-Na"
          },
          {
            "type": "bench",
            "label": "限量反应演示（碳酸盐对照）",
            "note": "对照 Na₂CO₃/NaHCO₃ 与盐酸的滴加顺序反应",
            "href": "zones/lab/化学演示.html#limit"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.5"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.5"
        },
        "preview": {
          "label": "教材核心实验台 · 碳酸钠与碳酸氢钠热稳定性",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxnahco3"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.6",
      "s": "HX",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-6",
      "title": "焰色试验",
      "kind": "必做",
      "gear": [
        "铂丝",
        "酒精灯",
        "蓝色钴玻璃",
        "烧杯"
      ],
      "gearIcons": [
        "wire-loop",
        "alcohol-lamp",
        "cobalt-glass",
        "beaker"
      ],
      "steps": [
        "铂丝（或光洁铁丝）蘸取稀盐酸，在外焰上灼烧至无色。",
        "用铂丝蘸取试样，在外焰上灼烧，观察火焰颜色。",
        "每次换试样前重复用稀盐酸洗净并灼烧至无色。",
        "观察钾的焰色时，透过蓝色钴玻璃观察。"
      ],
      "see": "NaCl：黄色火焰。 KCl：紫色火焰（须透过蓝色钴玻璃）。 Ca：砖红色；Sr：洋红色；Ba：黄绿色。",
      "why": "焰色试验是元素本身的性质，属物理变化，可用来检验金属元素。 钠的黄色会掩盖钾的紫色，故观察钾必须透过蓝色钴玻璃滤去黄光。",
      "traps": [
        "每次换试样前必须用稀盐酸洗净并灼烧至无色，否则残留干扰。",
        "焰色试验是物理变化，不是化学变化。",
        "不能用玻璃棒代替铂丝（玻璃含钠，会出黄光）。"
      ],
      "fig": "HX-LAB-2.6",
      "lab": {
        "note": "到实验室「教材核心实验台 · 焰色试验」切换元素、铂丝洗净与蓝色钴玻璃条件；分步演示看铂丝清洗—灼烧—蘸取—观察，周期表 Na/K 详情对照焰色。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 焰色试验",
          "note": "到实验室「教材核心实验台 · 焰色试验」切换元素、铂丝洗净与蓝色钴玻璃条件；分步演示看铂丝清洗—灼烧—蘸取—观察，周期表 Na/K 详情对照焰色。",
          "href": "zones/lab/化学演示.html#chem-exam@hxflame"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "看钠的焰色与元素性质",
            "href": "zones/lab/模型演示.html#periodic-Na"
          },
          {
            "type": "periodic",
            "label": "元素周期表 · 钾",
            "note": "看钾的焰色与同主族性质",
            "href": "zones/lab/模型演示.html#periodic-K"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.6"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.6"
        },
        "preview": {
          "label": "教材核心实验台 · 焰色试验",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxflame"
        },
        "external": {
          "label": "AnalytLab 化学分析实验台",
          "note": "焰色反应；配合焰色试验与离子检验",
          "href": "https://wedulab.com/labs/analysis?lang=zh-CN"
        }
      }
    },
    {
      "id": "HX-LAB-2.7",
      "s": "HX",
      "ch": "第二章 第二节 氯及其化合物 · 实验2-7",
      "title": "氢气在氯气中燃烧",
      "kind": "演示",
      "gear": [
        "集气瓶",
        "导管",
        "火柴"
      ],
      "gearIcons": [
        "gas-jar",
        "delivery-tube",
        "matches"
      ],
      "steps": [
        "用集气瓶收集一瓶氯气，盖好玻璃片。",
        "点燃氢气并验纯，把导管口伸入盛氯气的集气瓶中。",
        "观察火焰颜色和瓶口现象。"
      ],
      "see": "氢气在氯气中安静燃烧，发出苍白色火焰。 瓶口出现白雾。",
      "why": "H₂ + Cl₂ =(点燃)= 2HCl；HCl 遇空气中的水蒸气形成盐酸小液滴，即白雾。 燃烧不一定需要氧气参与。",
      "traps": [
        "氢气必须先验纯，否则点燃爆炸。",
        "白雾不是白烟：雾是小液滴，烟是固体小颗粒。",
        "苍白色火焰与氢气在空气中燃烧的淡蓝色火焰不同，别写混。"
      ],
      "fig": "HX-LAB-2.7",
      "lab": {
        "note": "到实验室「教材核心实验台 · 氢气在氯气中燃烧」切换到燃烧任务并选是否验纯，看苍白色火焰、白雾与爆炸风险；分步演示可对照 H₂ 与 Cl₂ 化合的断键成键。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 氢气在氯气中燃烧",
          "note": "到实验室「教材核心实验台 · 氢气在氯气中燃烧」切换到燃烧任务并选是否验纯，看苍白色火焰、白雾与爆炸风险；分步演示可对照 H₂ 与 Cl₂ 化合的断键成键。",
          "href": "zones/lab/化学演示.html#chem-exam@hxcl"
        },
        "related": [
          {
            "type": "reaction",
            "label": "氢气在氯气中燃烧",
            "note": "看 H—H 与 Cl—Cl 断键、H—Cl 成键与白雾",
            "href": "zones/lab/模型演示.html#reaction-h2cl2"
          },
          {
            "type": "periodic",
            "label": "元素周期表 · 氯",
            "note": "看 Cl₂ 性质、氯水与含氯物质",
            "href": "zones/lab/模型演示.html#periodic-Cl"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.7"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.7"
        },
        "preview": {
          "label": "教材核心实验台 · 氢气在氯气中燃烧",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcl"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.8",
      "s": "HX",
      "ch": "第二章 第二节 氯及其化合物 · 实验2-8",
      "title": "干燥氯气与湿润有色纸条的作用",
      "kind": "演示",
      "gear": [
        "集气瓶",
        "镊子",
        "玻璃片"
      ],
      "gearIcons": [
        "gas-jar",
        "tweezers",
        "glass-plate"
      ],
      "steps": [
        "用集气瓶收集一瓶干燥的氯气。",
        "把干燥的有色纸条（或鲜花）放入瓶中，观察。",
        "把湿润的有色纸条放入另一瓶干燥氯气中，观察。"
      ],
      "see": "干燥的有色纸条不褪色，鲜花在氯气中也会褪色。 湿润的有色纸条迅速褪色。",
      "why": "Cl₂ + H₂O ⇌ HCl + HClO；起漂白作用的是 HClO。 HClO 具强氧化性，把有色物质氧化而褪色，漂白不可逆；干燥氯气没有漂白性。",
      "traps": [
        "不能说“氯气有漂白性”，要说“氯气与水反应生成的 HClO 有漂白性”。",
        "氯水漂白不可逆，区别于 SO₂ 的可逆漂白。",
        "做干燥氯气实验时装置和瓶内必须干燥。"
      ],
      "fig": "HX-LAB-2.8",
      "lab": {
        "note": "分步演示看干燥与湿润氯气对照的漂白性；周期表氯详情看 Cl₂ 与 HClO 的作用差异。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 氯气制取与性质",
          "note": "分步演示看干燥与湿润氯气对照的漂白性；周期表氯详情看 Cl₂ 与 HClO 的作用差异。",
          "href": "zones/lab/化学演示.html#chem-exam@hxcl2"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 氯",
            "note": "看 Cl₂、HClO 与氯水性质",
            "href": "zones/lab/模型演示.html#periodic-Cl"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.8"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.8"
        },
        "preview": {
          "label": "教材核心实验台 · 氯气制取与性质",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcl2"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2.9",
      "s": "HX",
      "ch": "第二章 第二节 氯及其化合物 · 实验2-9",
      "title": "氯离子的检验",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管"
      ],
      "gearIcons": [
        "test-tube",
        "dropper"
      ],
      "steps": [
        "三支试管分别加入少量稀盐酸、NaCl 溶液、Na₂CO₃ 溶液。",
        "各滴入几滴 AgNO₃ 溶液，观察。",
        "再各滴入稀硝酸，观察沉淀是否溶解。"
      ],
      "see": "稀盐酸、NaCl 溶液：产生白色沉淀，加稀硝酸后沉淀不溶解。 Na₂CO₃ 溶液：产生白色沉淀，加稀硝酸后沉淀溶解并放出气体。",
      "why": "Ag⁺ + Cl⁻ = AgCl↓（白色，不溶于稀硝酸），可用 AgNO₃ 溶液和稀硝酸检验 Cl⁻。 Ag₂CO₃ 能溶于稀硝酸，故必须酸化排除 CO₃²⁻ 的干扰。",
      "traps": [
        "酸化必须用稀硝酸，不能用盐酸或硫酸。",
        "硫酸根干扰要用 BaCl₂ 另行检验，不能混用。",
        "顺序是先加 AgNO₃ 再加稀硝酸，不能先酸化再加 AgNO₃ 后不观察溶解。"
      ],
      "fig": "HX-LAB-2.9",
      "lab": {
        "note": "到实验室「教材核心实验台 · 氯离子的检验」切换到 Cl⁻ 检验任务，选待测液与酸化顺序，看白色沉淀与 CO₃²⁻ 干扰；分步演示与周期表氯详情可对照 Cl⁻ 常见反应，外部可看 AnalytLab。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 氯离子的检验",
          "note": "到实验室「教材核心实验台 · 氯离子的检验」切换到 Cl⁻ 检验任务，选待测液与酸化顺序，看白色沉淀与 CO₃²⁻ 干扰；分步演示与周期表氯详情可对照 Cl⁻ 常见反应，外部可看 AnalytLab。",
          "href": "zones/lab/化学演示.html#chem-exam@hxcl"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 氯",
            "note": "看 Cl⁻ 常见反应与含氯物质",
            "href": "zones/lab/模型演示.html#periodic-Cl"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.9"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.9"
        },
        "preview": {
          "label": "教材核心实验台 · 氯离子的检验",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcl"
        },
        "external": {
          "label": "AnalytLab 化学分析实验台",
          "note": "氯离子检验；配合分析与离子检验",
          "href": "https://wedulab.com/labs/analysis?lang=zh-CN"
        }
      }
    },
    {
      "id": "HX-LAB-2.10",
      "s": "HX",
      "ch": "第二章 第三节 物质的量 · 实验2-10",
      "title": "配制 100 mL 1.00 mol·L⁻¹ NaCl 溶液",
      "kind": "必做",
      "gear": [
        "天平",
        "药匙",
        "滤纸",
        "烧杯",
        "玻璃棒",
        "容量瓶",
        "胶头滴管",
        "试剂瓶"
      ],
      "gearIcons": [
        "balance",
        "spatula",
        "filter-paper",
        "beaker",
        "glass-rod",
        "volumetric-flask",
        "dropper",
        "reagent-bottle"
      ],
      "steps": [
        "计算：m = c·V·M = 1.00 mol·L⁻¹ × 0.100 L × 58.5 g·mol⁻¹ = 5.85 g。",
        "用天平称量 5.85 g NaCl 固体。",
        "把固体放入烧杯，加适量蒸馏水，用玻璃棒搅拌使其全部溶解。",
        "沿玻璃棒把溶液注入 100 mL 容量瓶；用少量蒸馏水洗涤烧杯内壁和玻璃棒 2~3 次，洗涤液一并注入，轻摇混匀。",
        "继续加蒸馏水，液面离刻度线 1~2 cm 时改用胶头滴管滴加，平视时凹液面最低处与刻度线相切；盖塞后反复上下颠倒摇匀。",
        "把配好的溶液倒入试剂瓶，贴好标签。"
      ],
      "see": "固体完全溶解，得到无色透明溶液。 定容后平视时凹液面最低处与刻度线相切。",
      "why": "配制步骤固定为：计算 → 称量 → 溶解 → 转移 → 洗涤 → 定容 → 摇匀 → 装瓶。 浓度 c = n/V；误差分析只看两点：溶质的量 n 是否损失、溶液体积 V 是否偏大或偏小。",
      "traps": [
        "容量瓶使用前要查漏，不能加热、不能作反应容器、不能长期存放溶液。",
        "未洗涤烧杯和玻璃棒、或洗涤液未转入：浓度偏低。",
        "定容时仰视刻度线 V 偏大浓度偏低，俯视 V 偏小浓度偏高。",
        "加水超过刻度线不能倒出部分重来，必须重新配制。",
        "固体不能直接倒入容量瓶，必须先在烧杯中溶解。"
      ],
      "fig": "HX-LAB-2.10",
      "lab": {
        "note": "改溶质质量/体积看浓度计算与容量瓶定容误差；结合本卡步骤理解精度来源。",
        "visual": {
          "type": "bench",
          "label": "配制溶液演示",
          "note": "改溶质质量/体积看浓度计算与容量瓶定容误差；结合本卡步骤理解精度来源。",
          "href": "zones/lab/化学演示.html#prep"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2.10"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2.10"
        },
        "preview": {
          "label": "配制溶液演示",
          "href": "zones/lab/化学演示.html?embed=1#prep"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-1",
      "s": "HX",
      "ch": "第二章 实验活动1",
      "title": "配制一定物质的量浓度的溶液",
      "kind": "必做",
      "gear": [
        "烧杯",
        "容量瓶",
        "量筒",
        "胶头滴管",
        "玻璃棒",
        "天平",
        "药匙",
        "试剂瓶"
      ],
      "gearIcons": [
        "beaker",
        "volumetric-flask",
        "graduated-cylinder",
        "dropper",
        "glass-rod",
        "balance",
        "spatula",
        "reagent-bottle"
      ],
      "steps": [
        "配 100 mL 1.00 mol·L⁻¹ NaCl：计算需 5.85 g → 称量 → 烧杯中加入 40 mL 蒸馏水搅拌溶解。",
        "沿玻璃棒把溶液注入 100 mL 容量瓶，用少量蒸馏水洗涤烧杯内壁和玻璃棒 2~3 次，洗涤液并入，轻摇混匀。",
        "加水至刻度线以下 1~2 cm 时改用胶头滴管滴加，平视时凹液面最低处与刻度线相切，盖塞反复上下颠倒摇匀。",
        "转入试剂瓶，贴标签。",
        "配 100 mL 0.50 mol·L⁻¹ NaCl：由 c(浓)·V(浓)=c(稀)·V(稀) 算得需 1.00 mol·L⁻¹ 溶液 50 mL。",
        "用量筒量取 50 mL，注入烧杯，加 20 mL 蒸馏水慢慢搅匀。",
        "沿玻璃棒转入容量瓶，洗涤烧杯和玻璃棒 2~3 次并入，定容、摇匀，倒入指定容器。"
      ],
      "see": "两次配制均得到无色透明溶液。 稀释时溶液体积近似等于两者体积之和，溶质的物质的量不变。",
      "why": "稀释定律：c(浓)·V(浓) = c(稀)·V(稀)，稀释前后溶质的物质的量相等。 配制精度取决于转移是否完全、定容是否准确。",
      "traps": [
        "量取浓溶液用量筒（教材以量筒代替移液管），不能用容量瓶量取。",
        "稀释不能在容量瓶中进行，应先在烧杯中稀释、冷却后再转移。",
        "摇匀后液面低于刻度线属正常，不得再补加水。",
        "标签要写清溶液名称与浓度。"
      ],
      "fig": "HX-LAB-1",
      "lab": {
        "note": "看溶液配制与稀释过程及误差分析，配合 c(浓)V(浓)=c(稀)V(稀)。",
        "visual": {
          "type": "bench",
          "label": "配制溶液演示",
          "note": "看溶液配制与稀释过程及误差分析，配合 c(浓)V(浓)=c(稀)V(稀)。",
          "href": "zones/lab/化学演示.html#prep"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-1"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-1"
        },
        "preview": {
          "label": "配制溶液演示",
          "href": "zones/lab/化学演示.html?embed=1#prep"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3.1",
      "s": "HX",
      "ch": "第三章 第一节 铁及其化合物 · 实验3-1",
      "title": "氢氧化铁与氢氧化亚铁的生成",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管"
      ],
      "gearIcons": [
        "test-tube",
        "dropper"
      ],
      "steps": [
        "两支试管分别加入少量 FeCl₃ 溶液和 FeSO₄ 溶液。",
        "各滴入 NaOH 溶液，观察并描述现象。"
      ],
      "see": "FeCl₃ 溶液中立即产生红褐色沉淀。 FeSO₄ 溶液中先出现白色絮状沉淀，迅速变成灰绿色，一段时间后变成红褐色。",
      "why": "Fe³⁺ + 3OH⁻ = Fe(OH)₃↓（红褐色）；Fe²⁺ + 2OH⁻ = Fe(OH)₂↓（白色）。 4Fe(OH)₂ + O₂ + 2H₂O = 4Fe(OH)₃，白色沉淀被溶解氧氧化；制备 Fe(OH)₂ 须隔绝空气（煮沸除氧、液面加植物油、滴管伸入液面下）。",
      "traps": [
        "颜色变化顺序白 → 灰绿 → 红褐不能颠倒。",
        "FeSO₄ 溶液要新配，久置已被氧化，看不到白色。",
        "Fe(OH)₃ 受热分解：2Fe(OH)₃ =(△)= Fe₂O₃ + 3H₂O。"
      ],
      "fig": "HX-LAB-3.1",
      "lab": {
        "note": "分步演示看白色 Fe(OH)₂ 被氧化为红褐色；周期表铁详情对照 Fe²⁺/Fe³⁺ 物质与反应。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 铁及其化合物",
          "note": "分步演示看白色 Fe(OH)₂ 被氧化为红褐色；周期表铁详情对照 Fe²⁺/Fe³⁺ 物质与反应。",
          "href": "zones/lab/化学演示.html#chem-exam@hxfe"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铁",
            "note": "看 Fe²⁺/Fe³⁺ 常见物质与 Fe(OH)₂/Fe(OH)₃",
            "href": "zones/lab/模型演示.html#periodic-Fe"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3.1"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3.1"
        },
        "preview": {
          "label": "教材核心实验台 · 铁及其化合物",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3.2",
      "s": "HX",
      "ch": "第三章 第一节 铁及其化合物 · 实验3-2",
      "title": "KSCN 检验 Fe³⁺",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管"
      ],
      "gearIcons": [
        "test-tube",
        "dropper"
      ],
      "steps": [
        "两支试管分别加入少量 FeCl₃ 溶液和 FeCl₂ 溶液。",
        "各滴入几滴 KSCN 溶液，观察并记录现象。"
      ],
      "see": "FeCl₃ 溶液立即变成红色。 FeCl₂ 溶液无明显变化。",
      "why": "Fe³⁺ + 3SCN⁻ = Fe(SCN)₃（红色），可用于检验 Fe³⁺。 Fe²⁺ 不与 KSCN 显色，可据此区分 Fe³⁺ 与 Fe²⁺。",
      "traps": [
        "变红是显色反应，不是生成沉淀。",
        "检验 Fe²⁺ 不能只用 KSCN；应先氧化成 Fe³⁺ 再检验，或用酸性 KMnO₄ 褪色法。",
        "溶液本身含 Fe³⁺ 时，KSCN 变红不能证明 Fe²⁺ 存在。"
      ],
      "fig": "HX-LAB-3.2",
      "lab": {
        "note": "分步演示看血红色 Fe(SCN)₃；周期表铁详情对照 Fe³⁺ 检验与转化。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 铁及其化合物",
          "note": "分步演示看血红色 Fe(SCN)₃；周期表铁详情对照 Fe³⁺ 检验与转化。",
          "href": "zones/lab/化学演示.html#chem-exam@hxfe"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铁",
            "note": "看 Fe³⁺ 检验、转化与常见反应",
            "href": "zones/lab/模型演示.html#periodic-Fe"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3.2"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3.2"
        },
        "preview": {
          "label": "教材核心实验台 · 铁及其化合物",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3.3",
      "s": "HX",
      "ch": "第三章 第一节 铁及其化合物 · 实验3-3",
      "title": "Fe³⁺ 与 Fe²⁺ 的相互转化",
      "kind": "必做",
      "gear": [
        "试管",
        "药匙",
        "胶头滴管"
      ],
      "gearIcons": [
        "test-tube",
        "spatula",
        "dropper"
      ],
      "steps": [
        "取 2 mL FeCl₃ 溶液，加入过量铁粉，振荡至充分反应。",
        "滴入几滴 KSCN 溶液，观察。",
        "把上层清液倒入另一支试管，滴入几滴氯水，观察颜色变化（可再滴 KSCN 对比）。"
      ],
      "see": "加铁粉后溶液由黄色变为浅绿色，滴 KSCN 不变红。 倒入另一支试管滴氯水后溶液变黄色，滴 KSCN 变红。",
      "why": "2Fe³⁺ + Fe = 3Fe²⁺（Fe³⁺ 被还原，铁作还原剂）。 2Fe²⁺ + Cl₂ = 2Fe³⁺ + 2Cl⁻（Fe²⁺ 被氧化）。 Fe³⁺ 与 Fe²⁺ 在一定条件下相互转化：铁盐遇较强还原剂变亚铁盐，亚铁盐遇较强氧化剂变铁盐。",
      "traps": [
        "铁粉必须过量，否则 Fe³⁺ 不能全部还原。",
        "KSCN 变红只能证明有 Fe³⁺，不能证明没有 Fe²⁺。",
        "配平注意电荷守恒：2Fe³⁺ + Fe = 3Fe²⁺ 两边均为 +6。"
      ],
      "fig": "HX-LAB-3.3",
      "lab": {
        "note": "分步演示看 Fe³⁺/Fe²⁺ 相互转化条件；周期表铁详情与铁置换铜微观演示对照铁三角。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 铁及其化合物",
          "note": "分步演示看 Fe³⁺/Fe²⁺ 相互转化条件；周期表铁详情与铁置换铜微观演示对照铁三角。",
          "href": "zones/lab/化学演示.html#chem-exam@hxfe"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铁",
            "note": "看铁三角 Fe/Fe²⁺/Fe³⁺ 转化与常见反应",
            "href": "zones/lab/模型演示.html#periodic-Fe"
          },
          {
            "type": "reaction",
            "label": "铁与硫酸铜溶液置换",
            "note": "看 Fe → Fe²⁺ 的电子转移与红色铜析出",
            "href": "zones/lab/模型演示.html#reaction-fecu"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3.3"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3.3"
        },
        "preview": {
          "label": "教材核心实验台 · 铁及其化合物",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3.4",
      "s": "HX",
      "ch": "第三章 第二节 金属材料 · 实验3-4",
      "title": "铝与盐酸的反应",
      "kind": "必做",
      "gear": [
        "试管",
        "镊子",
        "火柴"
      ],
      "gearIcons": [
        "test-tube",
        "tweezers",
        "matches"
      ],
      "steps": [
        "试管中加入 5 mL 盐酸，放入一小块铝片，观察气泡情况。",
        "过一段时间后，把点燃的木条放在试管口，听声音。"
      ],
      "see": "开始时气泡产生较慢，随后气泡明显加快。 点燃的木条靠近管口时有爆鸣声。",
      "why": "Al₂O₃ + 6HCl = 2AlCl₃ + 3H₂O；2Al + 6HCl = 2AlCl₃ + 3H₂↑。 铝表面致密氧化膜先被酸溶解，铝才与酸反应，故“先慢后快”。",
      "traps": [
        "开始气泡慢不是铝不活泼，是氧化膜在起作用。",
        "爆鸣说明气体是 H₂，点燃前应验纯。",
        "铝制容器不能盛放盐酸等酸性物质。"
      ],
      "fig": "HX-LAB-3.4",
      "lab": {
        "note": "限量反应演示看 Al 与盐酸生成 H₂ 及氧化膜先溶解；周期表铝详情对照铝与氧化铝两性。",
        "visual": {
          "type": "bench",
          "label": "限量反应演示（含 Al+盐酸）",
          "note": "限量反应演示看 Al 与盐酸生成 H₂ 及氧化膜先溶解；周期表铝详情对照铝与氧化铝两性。",
          "href": "zones/lab/化学演示.html#limit"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铝",
            "note": "看 Al₂O₃ 与铝的两性",
            "href": "zones/lab/模型演示.html#periodic-Al"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3.4"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3.4"
        },
        "preview": {
          "label": "限量反应演示（含 Al+盐酸）",
          "href": "zones/lab/化学演示.html?embed=1#limit"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3.5",
      "s": "HX",
      "ch": "第三章 第二节 金属材料 · 实验3-5",
      "title": "铝、氧化铝与氢氧化钠溶液的反应",
      "kind": "必做",
      "gear": [
        "试管",
        "砂纸",
        "镊子",
        "火柴"
      ],
      "gearIcons": [
        "test-tube",
        "sandpaper",
        "tweezers",
        "matches"
      ],
      "steps": [
        "两支试管各加入少量 NaOH 溶液。",
        "一支放入未打磨的铝片，另一支放入用砂纸打磨过的铝片，观察气泡。",
        "过一段时间后，把点燃的木条分别放在两支试管口。"
      ],
      "see": "打磨过的铝片立即产生气泡。 未打磨的铝片开始没有气泡，一段时间后才产生气泡。 两支试管都放出可燃性气体，点燃有爆鸣声。",
      "why": "2Al + 2NaOH + 6H₂O = 2Na[Al(OH)₄] + 3H₂↑；Al₂O₃ + 2NaOH + 3H₂O = 2Na[Al(OH)₄]。 Al₂O₃ 是两性氧化物，Al 与 Al₂O₃ 都能与酸、碱反应，故铝制餐具不宜蒸煮或久存酸碱性食物。",
      "traps": [
        "未打磨先无气泡是氧化膜先与碱反应，不能误判“铝不与碱反应”。",
        "产物写 Na[Al(OH)₄]（偏铝酸钠），不写成 Al(OH)₃。",
        "氢气必须验纯后再点燃。"
      ],
      "fig": "HX-LAB-3.5",
      "lab": {
        "note": "到实验室「教材核心实验台 · 铝与氧化铝的两性」选样品（打磨/未打磨铝片、Al₂O₃）与溶液（NaOH/盐酸），看气泡快慢与两性反应方程式；分步演示可对照氧化膜先后反应。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 铝与氧化铝的两性",
          "note": "到实验室「教材核心实验台 · 铝与氧化铝的两性」选样品（打磨/未打磨铝片、Al₂O₃）与溶液（NaOH/盐酸），看气泡快慢与两性反应方程式；分步演示可对照氧化膜先后反应。",
          "href": "zones/lab/化学演示.html#chem-exam@hxal"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铝",
            "note": "看 Al、Al₂O₃ 与 NaOH 反应及偏铝酸盐",
            "href": "zones/lab/模型演示.html#periodic-Al"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3.5"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3.5"
        },
        "preview": {
          "label": "教材核心实验台 · 铝与氧化铝的两性",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxal"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-2",
      "s": "HX",
      "ch": "第三章 实验活动2",
      "title": "铁及其化合物的性质",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管",
        "药匙",
        "镊子"
      ],
      "gearIcons": [
        "test-tube",
        "dropper",
        "spatula",
        "tweezers"
      ],
      "steps": [
        "把一段铁丝放入 2 mL CuSO₄ 溶液，过一会儿取出观察。",
        "取 3 mL FeCl₃ 稀溶液，加入几小块铜片，振荡后观察。",
        "试管中加 3 mL 水，滴几滴 FeCl₃ 稀溶液，再滴 3 滴 KI 溶液观察；随后滴 2 滴淀粉溶液观察。",
        "取 3 mL FeCl₂ 溶液，加入几小块锌片，振荡后观察。",
        "取少量酸性 KMnO₄ 溶液，加入少量 FeSO₄ 溶液至紫色褪去，再滴 2 滴 KSCN 溶液观察。",
        "铁离子检验：FeCl₃ 稀溶液滴 KSCN 观察；另取 FeCl₃ 稀溶液加适量铁粉振荡后滴 KSCN 观察。"
      ],
      "see": "①铁丝表面析出红色固体，蓝色溶液变浅。 ②铜片溶解，黄色溶液变为蓝绿色。 ③溶液变棕黄色，滴淀粉后变蓝。 ④锌片溶解，浅绿色变浅。 ⑤紫色褪去，滴 KSCN 不变红（若变红说明 Fe²⁺ 已被全部氧化）。 ⑥前者立即变红，后者不变红。",
      "why": "Fe + Cu²⁺ = Fe²⁺ + Cu；2Fe³⁺ + Cu = 2Fe²⁺ + Cu²⁺。 2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂；Zn + Fe²⁺ = Zn²⁺ + Fe。 5Fe²⁺ + MnO₄⁻ + 8H⁺ = 5Fe³⁺ + Mn²⁺ + 4H₂O。 Fe³⁺ 遇 KSCN 变红，Fe²⁺ 不变红，这是区分两者的依据。",
      "traps": [
        "③必须先加 KI 后加淀粉，顺序反了看不到“先棕黄后变蓝”。",
        "⑤若紫色褪去后加 KSCN 变红，说明 KMnO₄ 过量已把 Fe²⁺ 氧化成 Fe³⁺，不能据此说原溶液含 Fe³⁺。",
        "②中铜被氧化成 Cu²⁺，溶液呈蓝绿色，颜色变化要描述准确。"
      ],
      "fig": "HX-LAB-2",
      "lab": {
        "note": "综合铁三角：周期表铁详情 + 铁与铜盐置换微观演示，对照 Fe/Fe²⁺/Fe³⁺ 转化。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 铁及其化合物",
          "note": "综合铁三角：周期表铁详情 + 铁与铜盐置换微观演示，对照 Fe/Fe²⁺/Fe³⁺ 转化。",
          "href": "zones/lab/化学演示.html#chem-exam@hxfe"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铁",
            "note": "看铁三角与含铁物质",
            "href": "zones/lab/模型演示.html#periodic-Fe"
          },
          {
            "type": "reaction",
            "label": "铁与硫酸铜溶液置换",
            "note": "看 Fe/Fe²⁺/Cu²⁺/Cu 的氧化还原",
            "href": "zones/lab/模型演示.html#reaction-fecu"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-2"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-2"
        },
        "preview": {
          "label": "教材核心实验台 · 铁及其化合物",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3.5b",
      "s": "HX",
      "ch": "第三章 第一节 铁及其化合物 · 思考与讨论（图3-5，非编号实验）",
      "title": "铁与水蒸气的反应",
      "kind": "演示",
      "gear": [
        "试管",
        "酒精灯",
        "导管",
        "水槽",
        "火柴"
      ],
      "gearIcons": [
        "test-tube",
        "alcohol-lamp",
        "delivery-tube",
        "trough",
        "matches"
      ],
      "steps": [
        "按图 3-5 组装：试管底部放湿棉花提供水蒸气，中部放铁粉。",
        "先加热湿棉花处产生水蒸气，再集中加热铁粉部位。",
        "导管末端伸入水槽中，收集气体并点燃检验。"
      ],
      "see": "加热一段时间后导管口有气泡冒出，点燃气体有淡蓝色火焰。 铁粉附近生成黑色固体。",
      "why": "3Fe + 4H₂O(g) =(高温)= Fe₃O₄ + 4H₂。 铁在高温下与水蒸气反应，产物是 Fe₃O₄（不是 Fe₂O₃）；常温下铁与水不反应。",
      "traps": [
        "必须是水蒸气，由湿棉花提供，不是液态水。",
        "产物写 Fe₃O₄，写 Fe₂O₃ 或 FeO 都错。",
        "点燃前先排尽装置内空气，防止爆炸；试管口略向下倾斜防冷凝水回流。"
      ],
      "fig": "HX-LAB-3.5b",
      "lab": {
        "note": "到实验室「教材核心实验台 · 铁与水蒸气的反应」选水来源、加热顺序与气体检验，看 Fe₃O₄ 生成与 H₂ 燃烧；分步演示可对照湿棉花水蒸气与肥皂液收集。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 铁与水蒸气的反应",
          "note": "到实验室「教材核心实验台 · 铁与水蒸气的反应」选水来源、加热顺序与气体检验，看 Fe₃O₄ 生成与 H₂ 燃烧；分步演示可对照湿棉花水蒸气与肥皂液收集。",
          "href": "zones/lab/化学演示.html#chem-exam@hxfeh2o"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 铁",
            "note": "看 Fe₃O₄ 与铁的氧化物",
            "href": "zones/lab/模型演示.html#periodic-Fe"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3.5b"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3.5b"
        },
        "preview": {
          "label": "教材核心实验台 · 铁与水蒸气的反应",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfeh2o"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-4.1",
      "s": "HX",
      "ch": "第四章 第一节 原子结构与元素周期表 · 实验4-1",
      "title": "卤素单质间的置换反应",
      "kind": "必做",
      "gear": [
        "试管",
        "胶头滴管"
      ],
      "gearIcons": [
        "test-tube",
        "dropper"
      ],
      "steps": [
        "取少量 KBr 溶液于试管中，滴加氯水，观察颜色。",
        "取少量 KI 溶液于试管中，滴加氯水，观察颜色。",
        "取少量 KI 溶液于试管中，滴加溴水，观察颜色。"
      ],
      "see": "KBr 溶液中滴氯水后变为橙黄色。 KI 溶液中滴氯水后变为棕黄色。 KI 溶液中滴溴水后变为棕黄色。",
      "why": "Cl₂ + 2KBr = 2KCl + Br₂；Cl₂ + 2KI = 2KCl + I₂；Br₂ + 2KI = 2KBr + I₂。 氧化性 Cl₂ > Br₂ > I₂，较活泼的非金属单质能把较不活泼的从其盐溶液中置换出来。",
      "traps": [
        "颜色要与氯水、溴水本身的颜色对比，氯水本身黄绿色。",
        "溴水橙黄、碘水棕黄容易写混。",
        "氯气有毒，实验要在通风处进行。"
      ],
      "fig": "HX-LAB-4.1",
      "lab": {
        "note": "到实验室「教材核心实验台 · 卤素单质间的置换反应」选 Cl₂/Br₂/I₂ 置换实验，看溶液颜色与氧化性递变；分步演示与周期表卤族详情可对照 Cl₂ > Br₂ > I₂。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 卤素单质间的置换反应",
          "note": "到实验室「教材核心实验台 · 卤素单质间的置换反应」选 Cl₂/Br₂/I₂ 置换实验，看溶液颜色与氧化性递变；分步演示与周期表卤族详情可对照 Cl₂ > Br₂ > I₂。",
          "href": "zones/lab/化学演示.html#chem-exam@hxhalogen"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 氯",
            "note": "看 Cl₂ 的氧化性与卤族性质",
            "href": "zones/lab/模型演示.html#periodic-Cl"
          },
          {
            "type": "periodic",
            "label": "元素周期表 · 溴",
            "note": "看 Br₂ 的颜色与卤族递变",
            "href": "zones/lab/模型演示.html#periodic-Br"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-4.1"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-4.1"
        },
        "preview": {
          "label": "教材核心实验台 · 卤素单质间的置换反应",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxhalogen"
        },
        "external": null
      }
    },
    {
      "id": "HX-LAB-3",
      "s": "HX",
      "ch": "第四章 实验活动3",
      "title": "同周期、同主族元素性质的递变",
      "kind": "必做",
      "gear": [
        "点滴板",
        "试管",
        "试管架",
        "量筒",
        "胶头滴管",
        "酒精灯",
        "镊子",
        "砂纸",
        "火柴"
      ],
      "gearIcons": [
        "spot-plate",
        "test-tube",
        "test-tube-rack",
        "graduated-cylinder",
        "dropper",
        "alcohol-lamp",
        "tweezers",
        "sandpaper",
        "matches"
      ],
      "steps": [
        "点滴板 3 个孔穴各滴 3 滴 NaBr 溶液、NaI 溶液、新制氯水；向 NaBr、NaI 中各滴 3 滴新制氯水，观察并与氯水颜色比较。",
        "点滴板另 2 个孔穴各滴 3 滴 NaI 溶液和溴水；向 NaI 中滴 3 滴溴水，观察并与溴水颜色比较。",
        "用砂纸打磨镁条，分别放入冷水和热水中，滴加酚酞观察反应快慢与溶液颜色。",
        "向 MgCl₂、AlCl₃ 溶液中分别滴加氨水（或 NaOH 溶液）制得 Mg(OH)₂、Al(OH)₃ 沉淀；再分别加入过量 NaOH 溶液，观察沉淀是否溶解。"
      ],
      "see": "NaBr 中滴氯水变橙黄，NaI 中滴氯水变棕黄。 NaI 中滴溴水变棕黄。 镁与冷水反应很慢，与热水反应明显加快并放出气泡，滴酚酞后溶液变红。 Mg(OH)₂ 白色沉淀不溶于过量 NaOH；Al(OH)₃ 白色沉淀溶于过量 NaOH。",
      "why": "同主族从上到下非金属性减弱：Cl > Br > I，以置换反应为证。 同周期从左到右金属性减弱：Na > Mg > Al，以与水反应难易、最高价氧化物对应水化物碱性强弱为证。 Al(OH)₃ 既能与酸又能与强碱反应，是两性氢氧化物。",
      "traps": [
        "氯水必须新制，久置 HClO 分解失效。",
        "镁条必须用砂纸打磨除去氧化膜，否则反应很慢。",
        "比较金属性看与水或酸反应剧烈程度、最高价氧化物对应水化物碱性，不能用置换反应来比。",
        "Al(OH)₃ 溶于 NaOH 说明其两性，不能直接以此说明铝的非金属性强。"
      ],
      "fig": "HX-LAB-3",
      "lab": {
        "note": "到实验室「教材核心实验台 · 同周期同主族递变」选卤素置换、镁与水、Mg(OH)₂/Al(OH)₃ 加碱实验，看现象、方程式与递变结论；周期表趋势与分步演示可对照同周期/同主族规律，外部可看 PeriodicLab。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 同周期同主族递变",
          "note": "到实验室「教材核心实验台 · 同周期同主族递变」选卤素置换、镁与水、Mg(OH)₂/Al(OH)₃ 加碱实验，看现象、方程式与递变结论；周期表趋势与分步演示可对照同周期/同主族规律，外部可看 PeriodicLab。",
          "href": "zones/lab/化学演示.html#chem-exam@hxhalogen"
        },
        "related": [
          {
            "type": "periodic",
            "label": "元素周期表 · 钠",
            "note": "看同周期/同主族趋势 chips 与钠的性质",
            "href": "zones/lab/模型演示.html#periodic-Na"
          },
          {
            "type": "periodic",
            "label": "元素周期表 · 氯",
            "note": "看同周期非金属性与氯的性质",
            "href": "zones/lab/模型演示.html#periodic-Cl"
          }
        ],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#HX-LAB-3"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-HX-LAB-3"
        },
        "preview": {
          "label": "教材核心实验台 · 同周期同主族递变",
          "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxhalogen"
        },
        "external": {
          "label": "PeriodicLab 元素周期表",
          "note": "同周期同主族性质递变；配合三维元素周期表",
          "href": "https://wedulab.com/labs/periodic?lang=zh-CN"
        }
      }
    },
    {
      "id": "SW-37",
      "s": "SW",
      "ch": "第5章 细胞的能量供应和利用 · 第1节",
      "title": "淀粉酶对淀粉和蔗糖的水解作用",
      "gear": [
        "试管",
        "胶头滴管",
        "水浴锅",
        "温度计"
      ],
      "steps": [
        "取两支试管分别加入 2 mL 淀粉溶液和蔗糖溶液",
        "各加入 2 mL 唾液淀粉酶溶液，37 ℃ 水浴保温 5 min",
        "冷却后向两支试管各加入等量斐林试剂",
        "50–65 ℃ 水浴加热 1–2 min，观察颜色变化"
      ],
      "see": "淀粉组出现砖红色沉淀；蔗糖组无砖红色沉淀",
      "why": "唾液淀粉酶只能催化淀粉水解为还原糖，不能催化蔗糖水解；斐林试剂与还原糖水浴加热生成砖红色沉淀",
      "traps": [
        "用碘液检测蔗糖组，无法判断蔗糖是否水解",
        "两支试管保温时间和酶量不一致",
        "斐林试剂未现配现用或未水浴加热"
      ],
      "lab": {
        "note": "到生物演示 · 教材核心实验台选择“酶的专一性”，切换底物观察斐林试剂颜色与结论。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 酶的专一性",
          "note": "到生物演示 · 教材核心实验台选择“酶的专一性”，切换底物观察斐林试剂颜色与结论。",
          "href": "zones/lab/生物演示.html#bio-exam@bioenzyme"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-37"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-37"
        },
        "preview": {
          "label": "教材核心实验台 · 酶的专一性",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioenzyme"
        },
        "external": null
      }
    },
    {
      "id": "SW-38",
      "s": "SW",
      "ch": "第5章 细胞的能量供应和利用 · 第1节",
      "title": "影响酶活性的条件",
      "gear": [
        "试管",
        "胶头滴管",
        "水浴锅",
        "温度计",
        "pH 试纸"
      ],
      "steps": [
        "设置温度梯度或 pH 梯度，底物与酶分别保温",
        "将淀粉溶液与淀粉酶溶液在设定条件下混合",
        "保温相同时间后用碘液检测淀粉剩余量",
        "比较各组碘液蓝色深浅，判断酶活性高低"
      ],
      "see": "最适温度约 37 ℃、最适 pH 约 7 时淀粉水解最彻底；过酸、过碱或高温时酶失活",
      "why": "酶活性受温度和 pH 影响；低温抑制酶活性但可恢复，高温、过酸、过碱会破坏酶的空间结构使其永久失活",
      "traps": [
        "先混合淀粉与淀粉酶再放水浴，反应已提前发生",
        "用 H₂O₂ 探究温度对酶活性影响，高温下 H₂O₂ 自身分解加快",
        "过酸或过碱后误以为降低温度可恢复酶活性"
      ],
      "lab": {
        "note": "到生物演示 · 教材核心实验台切换“温度影响 / pH 影响”，移动滑块观察活性曲线与失活条件。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 温度与 pH 影响",
          "note": "到生物演示 · 教材核心实验台切换“温度影响 / pH 影响”，移动滑块观察活性曲线与失活条件。",
          "href": "zones/lab/生物演示.html#bio-exam@bioenzyme"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-38"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-38"
        },
        "preview": {
          "label": "教材核心实验台 · 温度与 pH 影响",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioenzyme"
        },
        "external": null
      }
    },
    {
      "id": "SW-39",
      "s": "SW",
      "ch": "第5章 细胞的能量供应和利用 · 第4节",
      "title": "探究环境因素对光合作用强度的影响",
      "gear": [
        "打孔器",
        "注射器",
        "小烧杯",
        "LED 灯",
        "温度计"
      ],
      "steps": [
        "用打孔器取大小一致的圆形小叶片",
        "用注射器抽去叶肉间隙气体，使叶片沉入水底",
        "向烧杯加入 2% NaHCO₃ 溶液并放入沉底叶片",
        "改变光照强度、CO₂ 浓度或温度，记录叶片上浮所需时间",
        "比较相同时间内上浮数量或上浮时间，判断光合作用强度"
      ],
      "see": "光照增强、CO₂ 浓度升高到适宜范围时，叶片上浮更快；温度过高或过低时上浮变慢",
      "why": "光合作用释放 O₂ 进入叶肉细胞间隙，使叶片浮力增大而上浮；上浮快慢反映光合作用强度",
      "traps": [
        "用清水代替 NaHCO₃ 溶液，叶片缺少 CO₂ 难以上浮",
        "NaHCO₃ 浓度过高导致细胞失水，反而不利于上浮",
        "温度和光照同时改变，无法判断单一变量的影响"
      ],
      "lab": {
        "note": "到生物演示 · 教材核心实验台调光照、CO₂ 与温度，观察叶片上浮时间和限制因素。",
        "visual": {
          "type": "exam",
          "label": "教材核心实验台 · 光合作用强度",
          "note": "到生物演示 · 教材核心实验台调光照、CO₂ 与温度，观察叶片上浮时间和限制因素。",
          "href": "zones/lab/生物演示.html#bio-exam@biophoto"
        },
        "related": [],
        "demo": {
          "type": "demo",
          "label": "分步演示",
          "note": "按实验步骤逐步看原理示意",
          "href": "zones/lab/分步演示.html#SW-39"
        },
        "catalog": {
          "type": "catalog",
          "label": "实验目录",
          "note": "在实验目录看器材、考点与覆盖状态",
          "href": "zones/lab/实验目录.html#exp-SW-39"
        },
        "preview": {
          "label": "教材核心实验台 · 光合作用强度",
          "href": "zones/lab/生物演示.html?embed=1#bio-exam@biophoto"
        },
        "external": null
      }
    }
  ],
  "catalog": [
    {
      "id": "WL-01",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第一章 运动的描述",
      "type": "学生实验",
      "title": "用打点计时器测速度",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl01",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-01",
      "hay": "用打点计时器测速度 WL-01 必修第一册 第一章 运动的描述 学生实验 运动学测量（物理实验） 纸带上点距逐渐变大 → 速度在增大 相邻两点时间间隔 T=0.02 s（50 Hz），v=Δx/2T 即中间时刻的瞬时速度 打点计时器 毫米刻度尺 铁架台 电磁打点计时器用 4~6 V 低压交流电源，电火花计时器用 220 V 交流电源；两者打点周期均为 0.02 s（50 Hz）。 操作顺序：先接通电源，待打点稳定后再释放纸带，打完后立即关闭电源。 某点速度 v=(xₙ₊₁−xₙ₋₁)/(2T)，T 为相邻计数点的时间间隔；该平均速度对应中间时刻的瞬时速度。 选点要求：舍弃开头密集点，选点迹清晰的一段；用毫米刻度尺测量并估读到位。 先拉纸带后通电，开头点迹糊 用毫米刻度尺读到位，别估到 0.1 mm 交流/直流接错，计时器不动"
    },
    {
      "id": "WL-02",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第二章 匀变速直线运动",
      "type": "学生实验",
      "title": "探究小车速度随时间变化的规律",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#incline",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-02",
      "hay": "探究小车速度随时间变化的规律 WL-02 必修第一册 第二章 匀变速直线运动 学生实验 运动学测量（物理实验） v-t 图是一条倾斜直线 斜率即加速度；截距为初速度，说明速度随时间均匀变化 小车 打点计时器 毫米刻度尺 铁架台 实验前平衡摩擦力：长木板一端垫高，不挂钩码轻推小车能匀速下滑。 先通电后放小车；每条纸带取计数点（每 5 个点取 1 个计数点，T=0.1 s）。 用 v=(xₙ₊₁−xₙ₋₁)/(2T) 求各计数点速度；作 v-t 图线时拟合直线，不能连成折线。 v-t 图线斜率 a=Δv/Δt，纵轴截距为初速度；未平衡摩擦或计数点间隔取错会造成偏差。 没平衡摩擦，图线不过原点且偏折 计数点间隔取错（每 5 个间隔为 1 个计数点，T=0.1 s） 描点后连成折线而不是拟合直线"
    },
    {
      "id": "WL-03",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第二章 自由落体运动",
      "type": "学生实验",
      "title": "测自由落体加速度",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl03",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-03",
      "hay": "测自由落体加速度 WL-03 必修第一册 第二章 自由落体运动 学生实验 运动学测量（物理实验） 相邻间距差近似相等 匀变速直线运动 Δx=aT²，逐差法 g=[(s4+s5+s6)-(s1+s2+s3)]/9T² 打点计时器 毫米刻度尺 铁架台 电磁打点计时器接 4~6 V 交流电源；纸带竖直穿过限位孔，重锤靠近计时器以减小阻力。 先通电再释放纸带；选取点迹清晰的一段计算。 逐差法：g=[(s₄+s₅+s₆)−(s₁+s₂+s₃)]/(9T²)。 误差来源：纸带与限位孔摩擦、空气阻力使 g 测量值偏小；第一个点不一定是速度为零的点。 纸带没竖直，摩擦使 g 偏小 第一个点不是速度为零的点 只用一段算 g，误差大"
    },
    {
      "id": "WL-04",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第三章 重力与弹力",
      "type": "学生实验",
      "title": "探究弹簧弹力与形变量的关系",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#spring",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-04",
      "hay": "探究弹簧弹力与形变量的关系 WL-04 必修第一册 第三章 重力与弹力 学生实验 力学探究（物理实验） F-x 为过原点直线 在弹性限度内 F=kx，斜率即劲度系数 k 弹簧测力计 毫米刻度尺 铁架台 形变量 x=l−l₀，必须用弹簧伸长后的长度减去原长。 所挂钩码不能过重，必须控制在弹性限度内，否则 F-x 图线末端弯曲。 F-x 图线为过原点直线，斜率 k=ΔF/Δx，单位 N/m。 图线不过原点常见原因：未计弹簧自重对原长的影响或未加初拉力。 超过弹性限度，图线弯曲 把弹簧长度当形变量 没减弹簧自重带来的原长偏差"
    },
    {
      "id": "WL-05",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第三章 摩擦力",
      "type": "学生实验",
      "title": "探究滑动摩擦力的大小",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl05",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-05",
      "hay": "探究滑动摩擦力的大小 WL-05 必修第一册 第三章 摩擦力 学生实验 力学探究（物理实验） 匀速时示数稳定；f 随 F_N 正比增大 f=μF_N，匀速时拉力等于摩擦力；μ 为动摩擦因数，由接触面决定 弹簧测力计 木块 长木板 必须水平匀速拉动木块，此时拉力与滑动摩擦力二力平衡；读数时视线与指针平齐。 改变正压力：在木块上加砝码，作 f-F_N 图，斜率表示动摩擦因数 μ。 f=μF_N 中 F_N 是垂直接触面的正压力，不一定等于重力（水平面且无其他竖直力时相等）。 滑动摩擦力与接触面积、拉动速度无关；最大静摩擦力略大于滑动摩擦力。 没匀速就读数，读的是最大静摩擦附近的值 测力计没调零 把接触面积当成影响因素"
    },
    {
      "id": "WL-06",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第三章 力的合成",
      "type": "学生实验",
      "title": "验证力的平行四边形定则",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#equilibrium",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-06",
      "hay": "验证力的平行四边形定则 WL-06 必修第一册 第三章 力的合成 学生实验 力学验证（物理实验） 对角线与单个拉力几乎重合 合力与分力效果相同（都到 O 点），故遵循平行四边形定则 弹簧测力计 长木板 毫米刻度尺 两次必须把橡皮条结点拉到同一位置 O，否则不满足等效替代前提。 记录需要大小和方向：测力计读数、细绳方向（两点定线），作图标度统一。 弹簧测力计使用前调零，拉力方向与木板平面平行且与细绳套共线。 比较平行四边形对角线与单个拉力：误差允许范围内大小和方向重合。 两次结点位置不同，等效前提没了 只记大小不记方向 弹簧与木板不平行，读数偏大"
    },
    {
      "id": "WL-07",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第四章 牛顿第二定律",
      "type": "学生实验",
      "title": "探究加速度与力、质量的关系",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#incline",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-07",
      "hay": "探究加速度与力、质量的关系 WL-07 必修第一册 第四章 牛顿第二定律 学生实验 力学探究（物理实验） a-F 过原点直线；a-1/m 也过原点直线 a∝F（m 一定）、a∝1/m（F 一定），合成即 F=ma 小车 轨道 打点计时器 钩码 平衡摩擦力：不挂砂桶轻推小车能匀速；之后改变小车质量无需重新平衡。 砂桶（含砂）总质量必须远小于小车质量，绳拉力才近似等于砂桶重力。 先通电后放小车；用逐差法或 v-t 图像求加速度。 作 a-F 图：图线过原点、斜率 1/m；若图线在 F 轴有正截距说明摩擦力未平衡完全。 砂桶质量未远小于小车质量，绳张力不等于砂桶重力 没平衡摩擦 先放小车后通电"
    },
    {
      "id": "WL-08",
      "s": "WL",
      "book": "必修第一册",
      "ch": "第四章 超重和失重",
      "type": "学生实验",
      "title": "超重与失重的观察",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl08",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-08",
      "hay": "超重与失重的观察 WL-08 必修第一册 第四章 超重和失重 学生实验 现象观察（物理实验） 加速上升示数变大（超重）；加速下降示数变小（失重） 示数看的是拉力：N-mg=ma 向上加速则 N>mg；完全失重时 N=0 弹簧测力计 钩码 超重：加速度向上（加速上升或减速下降），N=m(g+a)>mg；失重：加速度向下（加速下降或减速上升），N=m(g−a)<mg。 物体重力不因超重、失重而改变；失重不是重力消失。 完全失重：a=g 向下，N=0，如自由落体、卫星绕地飞行。 实验时以静止示数为参照，手持测力计应竖直上下运动避免晃动引入额外加速度。 把“上升”等同超重，其实要看加速度方向 把失重当成重力消失 测力计晃动导致读数不稳"
    },
    {
      "id": "SW-01",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第1章 走近细胞",
      "type": "探究·实践",
      "title": "用高倍显微镜观察多种细胞",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#microscope",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-01",
      "hay": "用高倍显微镜观察多种细胞 SW-01 必修1 分子与细胞 第1章 走近细胞 探究·实践 显微观察（生物实验） 细胞形态多样，但都有细胞膜与细胞质 高倍镜视野小、亮度低，只能调细准焦螺旋；放大倍数是长度放大 显微镜 载玻片/盖玻片 胶头滴管 放大倍数=目镜放大倍数×物镜放大倍数；指长度或宽度的放大，不是面积放大。 物像偏哪，装片向哪移；换高倍镜后只能调细准焦螺旋，视野暗时换大光圈或凹面镜。 低倍镜对光：转动转换器使低倍物镜对准通光孔，选较大光圈，左眼注视目镜调反光镜。 高倍镜下细胞数目变化：单行细胞数÷放大倍数，充满视野细胞数÷放大倍数²。 高倍镜下用粗准焦螺旋压碎装片 未先在低倍镜定位 把放大倍数当面积倍数"
    },
    {
      "id": "SW-02",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第2章 组成细胞的分子",
      "type": "探究·实践",
      "title": "检测生物组织中的糖类、脂肪、蛋白质",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioassay",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-02",
      "hay": "检测生物组织中的糖类、脂肪、蛋白质 SW-02 必修1 分子与细胞 第2章 组成细胞的分子 探究·实践 物质鉴定（生物实验） 砖红色沉淀 / 橘黄色颗粒 / 紫色 斐林试剂需水浴加热且现配；双缩脲先 A 后 B，不需加热 试管 酒精灯 胶头滴管 还原糖（葡萄糖、果糖、麦芽糖；蔗糖非还原糖）用斐林试剂，甲乙液等量混合现用现配，需 50~65 ℃ 水浴加热，出现砖红色沉淀。 脂肪被苏丹Ⅲ染成橘黄色（苏丹Ⅳ染成红色），需用 50% 酒精洗去浮色后显微镜观察。 蛋白质用双缩脲试剂：先加 A 液（NaOH）1 mL 摇匀，再加 B 液（CuSO₄）4 滴，不需加热，显紫色。 选材：还原糖用白色或浅色富含还原糖组织（苹果、梨）；蛋白质用豆浆或稀释蛋清；脂肪用花生种子。 双缩脲把 A、B 混合后加（应先 A 后 B） 斐林试剂不加热或未现配 把苏丹Ⅲ（橘黄）与苏丹Ⅳ（红）混用"
    },
    {
      "id": "SW-03",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第2章 组成细胞的分子",
      "type": "探究·实践",
      "title": "观察 DNA 和 RNA 在细胞中的分布",
      "kind": "visual",
      "href": "zones/lab/模型演示.html?embed=1#compare-dnarna",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-03",
      "hay": "观察 DNA 和 RNA 在细胞中的分布 SW-03 必修1 分子与细胞 第2章 组成细胞的分子 探究·实践 显微观察（生物实验） 细胞核呈绿色，细胞质呈红色 甲基绿染 DNA（核），吡罗红染 RNA（质）；盐酸改变膜通透性并使染色质分离 显微镜 载玻片/盖玻片 酒精灯 现象：细胞核呈绿色（DNA 主要分布于细胞核），细胞质呈红色（RNA 主要分布于细胞质）。 盐酸水解的作用：改变细胞膜通透性，加速染色剂进入细胞；使染色质中的 DNA 与蛋白质分离。 甲基绿吡罗红混合染液需现用现配；30 ℃ 水浴水解约 5 min，水解后用蒸馏水冲洗。 取口腔上皮细胞前漱口，避免食物残渣干扰；制片时滴加 0.9% NaCl 溶液保持细胞形态。 水解时间过长破坏结构 染液混合比例不对 把两种染料的颜色记反"
    },
    {
      "id": "SW-04",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第2章 组成细胞的分子",
      "type": "探究·实践",
      "title": "检测细胞中的无机盐与水分",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biowater",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-04",
      "hay": "检测细胞中的无机盐与水分 SW-04 必修1 分子与细胞 第2章 组成细胞的分子 探究·实践 成分检测（生物实验） 自由水比例高的种子代谢旺、耐旱差 自由水是溶剂与反应介质；结合水是结构水，比例高抗逆性强 试管 酒精灯 托盘天平 自由水比例高 → 代谢旺盛、抗逆境能力弱；结合水比例高 → 代谢减弱、抗寒抗旱能力强。 烘干种子失去的主要是自由水；烘烤后仍含结合水，灼烧后无机盐以灰烬形式留下。 无机盐大多数以离子形式存在：Fe²⁺ 是血红蛋白成分，Mg²⁺ 是叶绿素成分，Ca²⁺ 维持肌肉兴奋性。 自由水/结合水比值可作为反映细胞代谢强弱与抗逆性的指标。 把烘干失去的水全当自由水 忽略无机盐以离子形式存在 只记结论不记判据"
    },
    {
      "id": "SW-05",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第3章 细胞膜",
      "type": "探究·实践",
      "title": "体验制备细胞膜的方法",
      "kind": "visual",
      "href": "zones/lab/模型演示.html?embed=1#compare-transport",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-05",
      "hay": "体验制备细胞膜的方法 SW-05 必修1 分子与细胞 第3章 细胞膜 探究·实践 渗透与制备（生物实验） 红细胞吸水膨胀，最终破裂 动物细胞无细胞壁，吸水易涨破；哺乳动物成熟红细胞无细胞核与细胞器，膜纯净 显微镜 载玻片/盖玻片 胶头滴管 选材：哺乳动物成熟红细胞——无细胞壁、无细胞核和细胞器，避免其他膜结构干扰。 原理：渗透作用——蒸馏水中细胞吸水膨胀破裂；生理盐水（0.9% NaCl）维持细胞正常形态。 不能用植物细胞（有细胞壁不易涨破）或鸡血红细胞（有细胞核和细胞器，膜不纯）。 取血液需用生理盐水稀释，滴加蒸馏水后显微镜下观察红细胞由圆饼状变为膨胀、破裂。 用植物细胞（有细胞壁，不涨破） 用鸡血（有核，膜不纯） 把渗透吸水当成主动运输"
    },
    {
      "id": "SW-06",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第3章 细胞器",
      "type": "探究·实践",
      "title": "观察叶绿体和细胞质流动",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biochloro",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-06",
      "hay": "观察叶绿体和细胞质流动 SW-06 必修1 分子与细胞 第3章 细胞器 探究·实践 显微观察（生物实验） 叶绿体呈绿色椭球，随细胞质环流移动 叶绿体是光合场所；细胞质流动与代谢强度相关 显微镜 载玻片/盖玻片 胶头滴管 观察叶绿体常用藓类小叶（叶片薄、单层细胞）或菠菜叶下表皮略带叶肉；临时装片保持有水以维持细胞活性。 叶绿体呈绿色，散布于细胞质中，可随光照强弱改变分布位置。 细胞质流动方向可通过叶绿体移动方向判断；观察时调暗视野、适当提高温度可加快流动。 根细胞、动物细胞无叶绿体；依据绿色和椭球形态区分叶绿体与线粒体。 用根细胞（无叶绿体） 把叶绿体当线粒体 观察时室温过低，流动慢"
    },
    {
      "id": "SW-07",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第3章 细胞核",
      "type": "探究·实践",
      "title": "制作真核细胞三维结构模型",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biocell3d",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-07",
      "hay": "制作真核细胞三维结构模型 SW-07 必修1 分子与细胞 第3章 细胞核 探究·实践 模型建构（生物实验） 模型能对应到膜、质、核与主要细胞器 模型是结构的简化表达，比例与位置关系本身就是知识 载玻片/盖玻片 毫米刻度尺 托盘天平 模型需体现细胞膜、细胞质、细胞核及主要细胞器；植物细胞还必须有细胞壁、液泡、叶绿体，动物细胞无。 各结构相对大小与位置关系要合理：细胞核位于中央附近，线粒体分布于细胞质，叶绿体在植物绿色部分细胞中。 模型评价标准：科学性（结构齐全、形态与位置正确）、美观性、创新性、环保性。 模型属于物理模型：以实物或图画形式直观表达认识对象的特征。 只堆材料不标比例 把模型当实物照片 漏掉细胞核或细胞壁（植物）"
    },
    {
      "id": "SW-08",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第4章 物质的输入输出",
      "type": "探究·实践",
      "title": "探究植物细胞的吸水和失水",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#plasmolysis",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-08",
      "hay": "探究植物细胞的吸水和失水 SW-08 必修1 分子与细胞 第4章 物质的输入输出 探究·实践 渗透探究（生物实验） 初始液泡紫色且原生质层紧贴细胞壁；蔗糖溶液中液泡变小变深、原生质层与细胞壁分离，间隙充满蔗糖溶液；清水后液泡变大变浅、原生质层重新贴壁复原 原生质层相当于半透膜且具有选择透过性，细胞液与外界溶液存在浓度差：外界浓度高时渗透失水（质壁分离），外界浓度低时渗透吸水（复原） 显微镜 载玻片/盖玻片 胶头滴管 吸水纸 镊子 选材：紫色洋葱鳞片叶外表皮细胞，液泡大且呈紫色，便于观察原生质层与细胞壁分离。 质壁分离：0.3 g·mL⁻¹ 蔗糖溶液浓度大于细胞液浓度 → 细胞失水 → 液泡变小、原生质层与细胞壁分离。 质壁分离复原：滴加清水后外界浓度降低 → 细胞吸水 → 液泡变大、原生质层重新贴紧细胞壁。 蔗糖浓度过高会使细胞过度失水死亡不能复原；质壁分离证明原生质层具有选择透过性、细胞膜是半透膜。 用无紫色液泡的细胞（看不出） 蔗糖浓度过高，细胞死亡不能复原 把质壁分离当成主动运输"
    },
    {
      "id": "SW-09",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第5章 酶",
      "type": "探究·实践",
      "title": "比较过氧化氢在不同条件下的分解",
      "kind": "visual",
      "href": "zones/lab/模型演示.html?embed=1#reaction-enzyme",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-09",
      "hay": "比较过氧化氢在不同条件下的分解 SW-09 必修1 分子与细胞 第5章 酶 探究·实践 分解反应 · 氧化还原（酶催化） 加酶试管气泡最多，木条复燃最猛 酶降低活化能更显著，催化效率高于无机催化剂；加热是给分子供能不是降活化能 试管 酒精灯 胶头滴管 分组对比：常温组、加热组、FeCl₃ 组、肝脏研磨液（过氧化氢酶）组，观察气泡速率并用带火星木条检验。 酶的高效性：酶的催化效率远比无机催化剂高；加热是给反应物分子提供能量，不是降低活化能。 酶具有专一性、作用条件较温和（适宜温度、pH）；放置过久或高温会使酶变性失活。 结论：酶能显著降低化学反应的活化能，使反应在温和条件下高效进行。 把加热当成“酶的作用” 肝脏研磨液放置过久酶失活 各管 H2O2 浓度不一致"
    },
    {
      "id": "SW-10",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第5章 细胞呼吸",
      "type": "探究·实践",
      "title": "探究酵母菌细胞呼吸的方式",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#respiration",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-10",
      "hay": "探究酵母菌细胞呼吸的方式 SW-10 必修1 分子与细胞 第5章 细胞呼吸 探究·实践 细胞呼吸（生物实验） 有氧组澄清石灰水迅速变浑浊且浑浊程度高，无氧组变浑浊较慢、程度较轻；有氧组滤液遇酸性重铬酸钾保持橙色，无氧组滤液使酸性重铬酸钾由橙色变为灰绿色。 酵母菌是兼性厌氧菌：有氧时进行有氧呼吸（C₆H₁₂O₆ + 6O₂ + 6H₂O →(酶) 6CO₂ + 12H₂O + 大量能量），产生大量 CO₂、不产生酒精；无氧时进行酒精发酵（C₆H₁₂O₆ →(酶) 2C₂H₅OH + 2CO₂ + 少量能量），产生酒精和少量 CO₂。NaOH 溶液吸收空气中的 CO₂ 排除干扰，无氧组密封放置一段时间耗尽瓶内 O₂ 形成无氧环境。 锥形瓶（若干） 气泵（或橡皮球） 导管与橡皮塞 试管 滴管 量筒 电子天平 烧杯与玻璃棒 对比实验（相互对照）：有氧组和无氧组都是实验组、互为对照；单一变量是氧气有无，培养液等量、温度与培养时间相同且适宜。 NaOH 溶液的作用：吸收通入空气中的 CO₂，排除外界 CO₂ 对检测结果的干扰，确保石灰水变浑浊来自酵母菌呼吸。 无氧装置密封放置一段时间：先耗尽瓶内原有 O₂，形成无氧环境后再连通澄清石灰水检测。 CO₂ 检测：澄清石灰水变浑浊程度越高、越快说明 CO₂ 越多越快；有氧组变浑浊更快更明显，无氧组较慢、程度较轻。溴麝香草酚蓝溶液由蓝变绿再变黄，变色时间越短说明 CO₂ 越多。 有氧装置不接 NaOH 溶液，空气中的 CO₂ 干扰导致结论不可靠；误认为 NaOH 提供 O₂ 或用于检测酒精。 无氧组未密封或密封后未放置一段时间就检测，瓶内仍有 O₂。 只观察石灰水是否变浑浊，不比较浑浊程度和变浑浊的快慢。"
    },
    {
      "id": "SW-11",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第5章 光合作用",
      "type": "探究·实践",
      "title": "绿叶中色素的提取和分离",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#pigments",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-11",
      "hay": "绿叶中色素的提取和分离 SW-11 必修1 分子与细胞 第5章 光合作用 探究·实践 色素提取与纸层析（生物实验） 研磨后滤液呈鲜绿色；层析后滤纸条上出现四条色素带，自上而下依次为胡萝卜素（橙黄色，最窄）、叶黄素（黄色）、叶绿素 a（蓝绿色，最宽）、叶绿素 b（黄绿色，紧靠滤液细线）。 绿叶中的色素能溶解在有机溶剂无水乙醇中，可用无水乙醇提取色素；不同色素在层析液中的溶解度不同，溶解度高的随层析液在滤纸上扩散得快，溶解度低的扩散得慢，从而分离成四条色素带。SiO₂ 使研磨更充分，CaCO₃ 防止研磨中色素（叶绿素）被破坏；色素带宽度反映含量，叶绿素 a 最多、带最宽，胡萝卜素最少、带最窄。 研钵与研杵 单层尼龙布 漏斗 试管与棉塞 毛细吸管 培养皿 层析缸（或大试管） 干燥定性滤纸（滤纸条） 剪刀 电子天平与量筒 提取原理：绿叶中的色素能溶解在有机溶剂无水乙醇中，用无水乙醇提取色素（不能用清水）。 分离原理：不同色素在层析液中溶解度不同，溶解度高的随层析液在滤纸上扩散得快，溶解度低的扩散得慢。 试剂作用：SiO₂ 使研磨更充分；CaCO₃ 防止研磨中色素（叶绿素）被破坏；无水乙醇溶解色素；层析液分离色素。 操作要点：滤纸条一端剪去两角（防止边缘效应）；滤液细线细、直、齐，干后重复画 2～3 次；层析液不能没过滤液细线；层析时加盖培养皿盖。 混淆 SiO₂（使研磨充分）与 CaCO₃（防止叶绿素被破坏）的作用；未加 CaCO₃ 会使叶绿素带明显变浅。 用清水代替无水乙醇提取色素；试管口不塞棉塞导致乙醇挥发。 层析液没过滤液细线，色素溶解在层析液中，滤纸条上几乎看不到色素带。"
    },
    {
      "id": "SW-12",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第6章 细胞的增殖",
      "type": "探究·实践",
      "title": "观察根尖分生组织细胞的有丝分裂",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biomitosis",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-12",
      "hay": "观察根尖分生组织细胞的有丝分裂 SW-12 必修1 分子与细胞 第6章 细胞的增殖 探究·实践 显微观察（生物实验） 可见间期、前期、中期、后期、末期 解离使细胞分离；染色使染色体着色；压片使细胞单层 显微镜 载玻片/盖玻片 酒精灯 装片步骤：解离（盐酸+酒精）→ 漂洗（清水）→ 染色（龙胆紫或醋酸洋红）→ 制片（压片）。 解离使细胞相互分离开；漂洗洗去解离液防止过度解离和影响染色；压片使细胞分散成单层。 观察顺序：低倍镜找分生区（细胞呈正方形、排列紧密）→ 高倍镜观察；间期细胞最多（间期时间最长）。 各时期特征：前期染色体出现、纺锤体形成；中期着丝粒排列在赤道板；后期着丝粒分裂；末期形成两个子细胞。 解离不足，细胞重叠 漂洗不净，染色浅 只看到间期就说分裂不活跃（间期最长）"
    },
    {
      "id": "HX-LAB-1.1",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第一章 第一节 物质的分类及转化 · 实验1-1",
      "type": "必做",
      "title": "氢氧化铁胶体的制备与丁达尔效应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcolloid",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-1.1",
      "hay": "氢氧化铁胶体的制备与丁达尔效应 HX-LAB-1.1 必修第一册 第一章 第一节 物质的分类及转化 · 实验1-1 必做 水解反应（复分解类型） 滴入 FeCl₃ 后液体由黄色变为透明的红褐色，无沉淀。 激光照射时，液体中出现一条光亮的“通路”。 对照的 FeCl₃ 溶液没有光亮通路。 FeCl₃ 在沸水中水解生成 Fe(OH)₃ 胶体：FeCl₃ + 3H₂O =(△)= Fe(OH)₃(胶体) + 3HCl。 胶体粒子直径 1~100 nm，能散射光，故产生丁达尔效应；这是区分胶体与溶液、浊液的方法。 小烧杯 酒精灯 三脚架 陶土网 胶头滴管 激光笔 制备：沸水中逐滴加入 5~6 滴饱和 FeCl₃ 溶液，继续煮沸至红褐色立即停止加热；不能搅拌、不能长时间煮沸（会聚沉）。 方程式：FeCl₃ + 3H₂O =(△)= Fe(OH)₃(胶体) + 3HCl，写“胶体”不写“↓”。 丁达尔效应：光束通过胶体出现光亮通路，溶液无此现象；胶体粒子直径 1~100 nm 能散射光。 不能用 NaOH 与 FeCl₃ 反应制胶体（直接生成沉淀）；胶体与溶液的本质区别是分散质粒子直径大小。 必须用饱和 FeCl₃ 溶液逐滴加入沸水，滴 NaOH 只能得到 Fe(OH)₃ 沉淀。 不能长时间煮沸、不能搅拌，否则胶体聚沉。 方程式写 Fe(OH)₃(胶体)，不写 ↓。"
    },
    {
      "id": "HX-LAB-1.2",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第一章 第二节 离子反应 · 实验1-2",
      "type": "必做",
      "title": "电解质溶液的导电性",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxion",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-1.2",
      "hay": "电解质溶液的导电性 HX-LAB-1.2 必修第一册 第一章 第二节 离子反应 · 实验1-2 必做 电离与导电（物理过程） 干燥的 NaCl、KNO₃ 固体：灯泡不亮。 加水溶解后：灯泡变亮。 蒸馏水：灯泡不亮或极暗。 电解质在水溶液中（或熔融状态）能导电，原因是电离出自由移动的离子：NaCl = Na⁺ + Cl⁻。 固体中离子被束缚在晶格内不能自由移动，故不导电；导电的本质是自由离子的定向移动。 烧杯 石墨电极 电源 小灯泡 导线 药匙 电解质：在水溶液里或熔融状态下能导电的化合物（酸、碱、盐、活泼金属氧化物等）；单质和混合物既不是电解质也不是非电解质。 干燥 NaCl 固体不导电，溶于水后电离出自由移动的 Na⁺、Cl⁻ 而导电；蒸馏水极难电离，导电极弱。 溶液导电能力与自由离子浓度及离子所带电荷有关，不能仅凭导电性判断强弱电解质。 电离方程式：NaCl = Na⁺ + Cl⁻；金属导电靠自由电子，溶液导电靠自由移动离子，机理不同。 电解质不等于导电物质：固体电解质不导电，导电要能自由移动的离子。 NaCl 溶液导电不是分子电离出电子；金属导电靠自由电子，机理不同。 灯泡亮度反映离子浓度与迁移能力，不能直接判断强弱电解质。"
    },
    {
      "id": "HX-LAB-1.3",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第一章 第二节 离子反应 · 实验1-3",
      "type": "必做",
      "title": "硫酸钠与氯化钡的离子反应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxion",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-1.3",
      "hay": "硫酸钠与氯化钡的离子反应 HX-LAB-1.3 必修第一册 第一章 第二节 离子反应 · 实验1-3 必做 复分解反应 立即产生白色沉淀。 化学方程式：Na₂SO₄ + BaCl₂ = BaSO₄↓ + 2NaCl。 离子方程式：Ba²⁺ + SO₄²⁻ = BaSO₄↓；Na⁺、Cl⁻ 未参加反应，是旁观离子。 试管 胶头滴管 化学方程式：Na₂SO₄ + BaCl₂ = BaSO₄↓ + 2NaCl；离子方程式：Ba²⁺ + SO₄²⁻ = BaSO₄↓。 书写步骤：写（化学方程式）→ 拆（强酸强碱可溶性盐拆成离子）→ 删（两边相同离子）→ 查（原子、电荷守恒）。 沉淀、气体、水、弱电解质、氧化物在离子方程式中保留化学式，不能拆。 复分解型离子反应发生条件：生成沉淀、气体或难电离物质（如水）。 难溶物、气体、水、弱电解质在离子方程式中不拆。 BaSO₄ 是沉淀，不能拆成离子；两边不能同时保留未反应的 Na⁺、Cl⁻。 写完后要查原子守恒与电荷守恒。"
    },
    {
      "id": "HX-LAB-2.1",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-1",
      "type": "必做",
      "title": "钠的取用、切割与表面氧化",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxna",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.1",
      "hay": "钠的取用、切割与表面氧化 HX-LAB-2.1 必修第一册 第二章 第一节 钠及其化合物 · 实验2-1 必做 化合反应 · 氧化还原 钠很软，容易用小刀切开。 切面呈银白色金属光泽。 切面很快变暗，失去光泽。 钠是银白色、质软、密度小（0.97 g/cm³）、熔点低（97.79 ℃）的活泼金属。 常温下被氧化：4Na + O₂ = 2Na₂O（白色）；故钠保存在煤油或石蜡油中隔绝空气和水。 镊子 滤纸 小刀 玻璃片 试剂瓶 物理性质：银白色、有金属光泽、质软（小刀可切）、密度 0.97 g/cm³（小于水、大于煤油）、熔点低（97.79 ℃）。 常温氧化：4Na + O₂ = 2Na₂O（白色固体），切面由银白色迅速变暗。 保存：少量钠保存在煤油或石蜡油中；用镊子夹取、滤纸吸干煤油、在玻璃片上切割，剩余钠放回原试剂瓶。 不能用手直接接触钠；钠着火不能用水扑灭，应用干燥沙土覆盖。 不能用手直接接触钠，必须用镊子。 剩余的钠要放回煤油瓶，不能丢入水槽或垃圾桶。 “变暗”是生成 Na₂O 的氧化过程，不是吸水潮解。"
    },
    {
      "id": "HX-LAB-2.2",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-2",
      "type": "必做",
      "title": "钠在空气中加热",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxna",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.2",
      "hay": "钠在空气中加热 HX-LAB-2.2 必修第一册 第二章 第一节 钠及其化合物 · 实验2-2 必做 化合反应 · 氧化还原 钠先熔化成小球。 随即剧烈燃烧，发出黄色火焰。 生成淡黄色固体。 2Na + O₂ =(△)= Na₂O₂（过氧化钠，淡黄色）。 条件不同产物不同：常温缓慢氧化得 Na₂O（白色），加热燃烧得 Na₂O₂（淡黄色）。 坩埚 泥三角 三脚架 酒精灯 坩埚钳 镊子 滤纸 现象：钠熔成小球（熔点低、反应放热）→ 剧烈燃烧、黄色火焰 → 生成淡黄色固体 Na₂O₂。 反应：2Na + O₂ =(△)= Na₂O₂；Na₂O₂ 中氧为 −1 价，淡黄色，属于过氧化物而不是碱性氧化物。 操作：坩埚干燥、钠取绿豆大小、吸干煤油、用坩埚钳夹取；不能俯视坩埚防止钠粒溅出。 对比：常温 4Na + O₂ = 2Na₂O（白色）；加热 2Na + O₂ =(△)= Na₂O₂（淡黄色）。 不能近距离俯视坩埚，防止钠粒溅出伤眼。 钠块只能取绿豆大，坩埚必须干燥，否则遇水爆溅。 反应后的坩埚要用坩埚钳夹取，不能用手。"
    },
    {
      "id": "HX-LAB-2.3",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-3",
      "type": "必做",
      "title": "过氧化钠与水反应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxperox",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.3",
      "hay": "过氧化钠与水反应 HX-LAB-2.3 必修第一册 第二章 第一节 钠及其化合物 · 实验2-3 必做 歧化反应 · 氧化还原 固体溶解并有大量气泡产生。 带火星的木条复燃。 试管外壁发热。 溶液使 pH 试纸变蓝，显碱性。 2Na₂O₂ + 2H₂O = 4NaOH + O₂↑，反应放热。 Na₂O₂ 中氧为 -1 价，反应中既被氧化又被还原（自身歧化），既是氧化剂又是还原剂。 可作供氧剂：2Na₂O₂ + 2CO₂ = 2Na₂CO₃ + O₂。 试管 胶头滴管 火柴 pH试纸 反应：2Na₂O₂ + 2H₂O = 4NaOH + O₂↑；生成物使带火星木条复燃，溶液使酚酞变红（先变红后可能褪色）。 Na₂O₂ 既是氧化剂又是还原剂（氧元素由 −1 价分别变为 0 价和 −2 价），属于歧化反应。 Na₂O₂ 可作供氧剂：2Na₂O₂ + 2CO₂ = 2Na₂CO₃ + O₂，用于呼吸面具、潜水艇。 Na₂O₂ 不是碱性氧化物（与水或酸反应还会放出 O₂）；有强氧化性和腐蚀性，不能用手接触。 带火星木条要“立即”伸入，氧气易逸散。 Na₂O₂ 中氧元素是 -1 价，不是 -2 价。 不能用手直接接触 Na₂O₂ 固体，有强腐蚀性。"
    },
    {
      "id": "HX-LAB-2.4",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-4",
      "type": "必做",
      "title": "碳酸钠与碳酸氢钠的性质对比",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#limit",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.4",
      "hay": "碳酸钠与碳酸氢钠的性质对比 HX-LAB-2.4 必修第一册 第二章 第一节 钠及其化合物 · 实验2-4 必做 复分解反应 / 盐类水解 Na₂CO₃ 是白色粉末，NaHCO₃ 是细小的白色晶体。 加少量水后 Na₂CO₃ 结块变成晶体且放热；NaHCO₃ 溶解且吸热。 加水 5 mL 后两者都能溶解，NaHCO₃ 溶解度较小。 滴酚酞后两溶液都变红，Na₂CO₃ 的红色更深。 Na₂CO₃ 遇少量水生成水合碳酸钠（Na₂CO₃·xH₂O）并放热，故结块。 两者溶液均显碱性，同浓度时 Na₂CO₃ 碱性强于 NaHCO₃。 试管 胶头滴管 温度计 药匙 外观：Na₂CO₃ 白色粉末，NaHCO₃ 细小白色晶体；加几滴水：Na₂CO₃ 结块变晶体并放热，NaHCO₃ 溶解吸热。 溶解度：NaHCO₃ 比 Na₂CO₃ 小；滴酚酞均变红，同浓度 Na₂CO₃ 红色更深（碱性更强）。 热稳定性：Na₂CO₃ 稳定，NaHCO₃ 受热分解 2NaHCO₃ =(△)= Na₂CO₃ + H₂O + CO₂↑。 鉴别与除杂：加热法或滴盐酸看气泡快慢；除去 Na₂CO₃ 固体中的 NaHCO₃ 用加热法，除去 NaHCO₃ 溶液中的 Na₂CO₃ 通入足量 CO₂。 温度变化方向不能记反：Na₂CO₃ 放热、NaHCO₃ 吸热。 “结块”是生成结晶水合物，不是分解。 滴水要少（几滴）才看得到结块，直接加 5 mL 看不出。"
    },
    {
      "id": "HX-LAB-2.5",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-5",
      "type": "必做",
      "title": "碳酸钠与碳酸氢钠的热稳定性",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxnahco3",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.5",
      "hay": "碳酸钠与碳酸氢钠的热稳定性 HX-LAB-2.5 必修第一册 第二章 第一节 钠及其化合物 · 实验2-5 必做 分解反应 加热 Na₂CO₃：无明显变化，石灰水不变浑浊。 加热 NaHCO₃：试管口内壁出现水珠，放出的气体使澄清石灰水变浑浊。 2NaHCO₃ =(△)= Na₂CO₃ + H₂O + CO₂↑；Na₂CO₃ 受热稳定。 可据此用加热法鉴别两者，也可用加热法除去 Na₂CO₃ 中混有的 NaHCO₃。 试管 试管夹 铁架台 酒精灯 导管 烧杯 现象：加热 NaHCO₃ 试管口内壁出现水珠，气体使澄清石灰水变浑浊；加热 Na₂CO₃ 无明显变化。 方程式：2NaHCO₃ =(△)= Na₂CO₃ + H₂O + CO₂↑；可据此鉴别二者或除去 Na₂CO₃ 中混有的 NaHCO₃。 装置要点：试管口略向下倾斜（防冷凝水倒流炸裂）；结束时先撤导管再撤酒精灯（防倒吸）。 石灰水变浑浊只证明生成 CO₂，需结合加热条件说明是 NaHCO₃ 分解。 试管口要略向下倾斜，防止冷凝水倒流炸裂。 实验结束先撤导管再撤酒精灯，防止倒吸。 石灰水变浑浊只能证明有 CO₂，须与加热条件结合才能说明是 NaHCO₃ 分解。"
    },
    {
      "id": "HX-LAB-2.6",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第一节 钠及其化合物 · 实验2-6",
      "type": "必做",
      "title": "焰色试验",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxflame",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.6",
      "hay": "焰色试验 HX-LAB-2.6 必修第一册 第二章 第一节 钠及其化合物 · 实验2-6 必做 物理变化（元素性质） NaCl：黄色火焰。 KCl：紫色火焰（须透过蓝色钴玻璃）。 Ca：砖红色；Sr：洋红色；Ba：黄绿色。 焰色试验是元素本身的性质，属物理变化，可用来检验金属元素。 钠的黄色会掩盖钾的紫色，故观察钾必须透过蓝色钴玻璃滤去黄光。 铂丝 酒精灯 蓝色钴玻璃 烧杯 操作：铂丝（或光洁铁丝）蘸稀盐酸在外焰灼烧至无色 → 蘸取试样灼烧观察 → 每次换样前用稀盐酸洗净并灼烧至无色。 焰色：Na 黄色、K 紫色（透过蓝色钴玻璃）、Ca 砖红色、Sr 洋红色、Ba 黄绿色、Cu 绿色。 焰色试验是物理变化，检验的是元素种类（金属元素），不是某种特定化合物。 不能用玻璃棒代替铂丝（玻璃含钠灼烧呈黄色干扰）；蓝色钴玻璃滤去黄光以便观察钾的紫色。 每次换试样前必须用稀盐酸洗净并灼烧至无色，否则残留干扰。 焰色试验是物理变化，不是化学变化。 不能用玻璃棒代替铂丝（玻璃含钠，会出黄光）。"
    },
    {
      "id": "HX-LAB-2.7",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第二节 氯及其化合物 · 实验2-7",
      "type": "演示",
      "title": "氢气在氯气中燃烧",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcl",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.7",
      "hay": "氢气在氯气中燃烧 HX-LAB-2.7 必修第一册 第二章 第二节 氯及其化合物 · 实验2-7 演示 化合反应 · 氧化还原 氢气在氯气中安静燃烧，发出苍白色火焰。 瓶口出现白雾。 H₂ + Cl₂ =(点燃)= 2HCl；HCl 遇空气中的水蒸气形成盐酸小液滴，即白雾。 燃烧不一定需要氧气参与。 集气瓶 导管 火柴 现象：氢气在氯气中安静燃烧，发出苍白色火焰，瓶口出现白雾（HCl 遇水蒸气形成盐酸小液滴）。 反应：H₂ + Cl₂ =(点燃)= 2HCl；H 化合价 0→+1，Cl 0→−1，转移 2e⁻。 白雾≠白烟：雾是小液滴，烟是固体小颗粒；苍白色火焰不同于 H₂ 在空气中燃烧的淡蓝色火焰。 点燃氢气前必须验纯；氯气有毒，实验应在通风处进行。 氢气必须先验纯，否则点燃爆炸。 白雾不是白烟：雾是小液滴，烟是固体小颗粒。 苍白色火焰与氢气在空气中燃烧的淡蓝色火焰不同，别写混。"
    },
    {
      "id": "HX-LAB-2.8",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第二节 氯及其化合物 · 实验2-8",
      "type": "演示",
      "title": "干燥氯气与湿润有色纸条的作用",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcl2",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.8",
      "hay": "干燥氯气与湿润有色纸条的作用 HX-LAB-2.8 必修第一册 第二章 第二节 氯及其化合物 · 实验2-8 演示 歧化反应 · 氧化还原 干燥的有色纸条不褪色，鲜花在氯气中也会褪色。 湿润的有色纸条迅速褪色。 Cl₂ + H₂O ⇌ HCl + HClO；起漂白作用的是 HClO。 HClO 具强氧化性，把有色物质氧化而褪色，漂白不可逆；干燥氯气没有漂白性。 集气瓶 镊子 玻璃片 现象：干燥有色纸条放入干燥氯气中不褪色；湿润有色纸条迅速褪色。 反应：Cl₂ + H₂O ⇌ HCl + HClO；HClO 使有色物质氧化褪色，属于化学变化（氧化型漂白），不可逆。 久置氯水因 HClO 见光分解（2HClO =(光照)= 2HCl + O₂↑）最终变为稀盐酸，酸性增强、漂白性消失。 不能说“氯气有漂白性”，必须说“氯气与水反应生成的 HClO 有漂白性”；与 SO₂ 的可逆漂白不同。 不能说“氯气有漂白性”，要说“氯气与水反应生成的 HClO 有漂白性”。 氯水漂白不可逆，区别于 SO₂ 的可逆漂白。 做干燥氯气实验时装置和瓶内必须干燥。"
    },
    {
      "id": "HX-LAB-2.9",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第二节 氯及其化合物 · 实验2-9",
      "type": "必做",
      "title": "氯离子的检验",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcl",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.9",
      "hay": "氯离子的检验 HX-LAB-2.9 必修第一册 第二章 第二节 氯及其化合物 · 实验2-9 必做 复分解反应（沉淀反应） 稀盐酸、NaCl 溶液：产生白色沉淀，加稀硝酸后沉淀不溶解。 Na₂CO₃ 溶液：产生白色沉淀，加稀硝酸后沉淀溶解并放出气体。 Ag⁺ + Cl⁻ = AgCl↓（白色，不溶于稀硝酸），可用 AgNO₃ 溶液和稀硝酸检验 Cl⁻。 Ag₂CO₃ 能溶于稀硝酸，故必须酸化排除 CO₃²⁻ 的干扰。 试管 胶头滴管 试剂：待测液 + 稀硝酸酸化 + AgNO₃ 溶液，产生白色沉淀（不溶于稀硝酸）→ 含 Cl⁻；离子方程式 Ag⁺ + Cl⁻ = AgCl↓。 稀硝酸的作用：排除 CO₃²⁻、SO₃²⁻ 等离子的干扰（其银盐溶于稀硝酸）。 不能用盐酸酸化（引入 Cl⁻）；应先用稀硝酸排除干扰，再滴加 AgNO₃。 区分：SO₄²⁻ 用 BaCl₂ 和稀盐酸检验；CO₃²⁻ 用盐酸和澄清石灰水检验。 酸化必须用稀硝酸，不能用盐酸或硫酸。 硫酸根干扰要用 BaCl₂ 另行检验，不能混用。 顺序是先加 AgNO₃ 再加稀硝酸，不能先酸化再加 AgNO₃ 后不观察溶解。"
    },
    {
      "id": "HX-LAB-2.10",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 第三节 物质的量 · 实验2-10",
      "type": "必做",
      "title": "配制 100 mL 1.00 mol·L⁻¹ NaCl 溶液",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#prep",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2.10",
      "hay": "配制 100 mL 1.00 mol·L⁻¹ NaCl 溶液 HX-LAB-2.10 必修第一册 第二章 第三节 物质的量 · 实验2-10 必做 溶液配制（物理过程） 固体完全溶解，得到无色透明溶液。 定容后平视时凹液面最低处与刻度线相切。 配制步骤固定为：计算 → 称量 → 溶解 → 转移 → 洗涤 → 定容 → 摇匀 → 装瓶。 浓度 c = n/V；误差分析只看两点：溶质的量 n 是否损失、溶液体积 V 是否偏大或偏小。 托盘天平 药匙 滤纸 烧杯 玻璃棒 容量瓶 胶头滴管 试剂瓶 步骤：计算 → 称量（托盘天平精确到 0.1 g）→ 溶解 → 转移（玻璃棒引流）→ 洗涤（2~3 次并入容量瓶）→ 定容 → 摇匀 → 装瓶贴签。 容量瓶使用前查漏；不能在容量瓶中溶解、稀释或加热，不能长期存放溶液。 误差分析看 n 与 V：未洗涤烧杯或玻璃棒、转移洒漏 → n 偏小 → c 偏低；仰视定容 → V 偏大 → c 偏低，俯视 → V 偏小 → c 偏高；加水超刻度线必须重配。 NaCl 质量 m=cVM=1.00 mol·L⁻¹×0.100 L×58.5 g·mol⁻¹=5.85 g；定容至 100 mL 刻度线，盖塞倒转摇匀。 容量瓶使用前要查漏，不能加热、不能作反应容器、不能长期存放溶液。 未洗涤烧杯和玻璃棒、或洗涤液未转入：浓度偏低。 定容时仰视刻度线 V 偏大浓度偏低，俯视 V 偏小浓度偏高。"
    },
    {
      "id": "HX-LAB-1",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第二章 实验活动1",
      "type": "必做",
      "title": "配制一定物质的量浓度的溶液",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#prep",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-1",
      "hay": "配制一定物质的量浓度的溶液 HX-LAB-1 必修第一册 第二章 实验活动1 必做 溶液配制与稀释（物理过程） 两次配制均得到无色透明溶液。 稀释时溶液体积近似等于两者体积之和，溶质的物质的量不变。 稀释定律：c(浓)·V(浓) = c(稀)·V(稀)，稀释前后溶质的物质的量相等。 配制精度取决于转移是否完全、定容是否准确。 烧杯 容量瓶 量筒 胶头滴管 玻璃棒 托盘天平 药匙 试剂瓶 配 100 mL 0.50 mol·L⁻¹ NaCl 需 1.00 mol·L⁻¹ 溶液：V=0.50×100/1.00=50 mL，用量筒量取后在烧杯中稀释冷却再转移。 玻璃棒引流、烧杯与玻璃棒洗涤 2~3 次并入容量瓶；定容用胶头滴管，平视时凹液面最低处与刻度线相切。 误差分析同配制：n 损失或 V 偏大则 c 偏低；摇匀后液面低于刻度线属正常，不能再加水。 容量瓶需查漏、规格与所配体积一致；稀释不能在容量瓶中进行，应先在烧杯中稀释并冷却至室温。 量取浓溶液用量筒（教材以量筒代替移液管），不能用容量瓶量取。 稀释不能在容量瓶中进行，应先在烧杯中稀释、冷却后再转移。 摇匀后液面低于刻度线属正常，不得再补加水。"
    },
    {
      "id": "HX-LAB-3.1",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 第一节 铁及其化合物 · 实验3-1",
      "type": "必做",
      "title": "氢氧化铁与氢氧化亚铁的生成",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3.1",
      "hay": "氢氧化铁与氢氧化亚铁的生成 HX-LAB-3.1 必修第一册 第三章 第一节 铁及其化合物 · 实验3-1 必做 复分解反应 · 氧化反应 FeCl₃ 溶液中立即产生红褐色沉淀。 FeSO₄ 溶液中先出现白色絮状沉淀，迅速变成灰绿色，一段时间后变成红褐色。 Fe³⁺ + 3OH⁻ = Fe(OH)₃↓（红褐色）；Fe²⁺ + 2OH⁻ = Fe(OH)₂↓（白色）。 4Fe(OH)₂ + O₂ + 2H₂O = 4Fe(OH)₃，白色沉淀被溶解氧氧化；制备 Fe(OH)₂ 须隔绝空气（煮沸除氧、液面加植物油、滴管伸入液面下）。 试管 胶头滴管 现象：FeCl₃ 溶液滴 NaOH 立即产生红褐色沉淀；FeSO₄ 溶液滴 NaOH 先产生白色絮状沉淀，迅速变灰绿色，最终变红褐色。 反应：Fe³⁺ + 3OH⁻ = Fe(OH)₃↓；Fe²⁺ + 2OH⁻ = Fe(OH)₂↓；4Fe(OH)₂ + O₂ + 2H₂O = 4Fe(OH)₃。 制备 Fe(OH)₂ 隔绝空气措施：FeSO₄ 溶液新配、煮沸蒸馏水除氧、液面加植物油或苯隔绝空气、滴管伸入液面下滴加 NaOH。 Fe(OH)₃ 受热分解：2Fe(OH)₃ =(△)= Fe₂O₃ + 3H₂O。 颜色变化顺序白 → 灰绿 → 红褐不能颠倒。 FeSO₄ 溶液要新配，久置已被氧化，看不到白色。 Fe(OH)₃ 受热分解：2Fe(OH)₃ =(△)= Fe₂O₃ + 3H₂O。"
    },
    {
      "id": "HX-LAB-3.2",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 第一节 铁及其化合物 · 实验3-2",
      "type": "必做",
      "title": "KSCN 检验 Fe³⁺",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3.2",
      "hay": "KSCN 检验 Fe³⁺ HX-LAB-3.2 必修第一册 第三章 第一节 铁及其化合物 · 实验3-2 必做 配位显色反应（非氧化还原） FeCl₃ 溶液立即变成红色。 FeCl₂ 溶液无明显变化。 Fe³⁺ + 3SCN⁻ = Fe(SCN)₃（红色），可用于检验 Fe³⁺。 Fe²⁺ 不与 KSCN 显色，可据此区分 Fe³⁺ 与 Fe²⁺。 试管 胶头滴管 现象：FeCl₃ 溶液滴 KSCN 立即变红；FeCl₂ 溶液无明显变化。 反应：Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃（血红色，不是沉淀）。 检验 Fe²⁺ 不能只用 KSCN：先加 KSCN 不变红，再滴氯水（或 H₂O₂）变红，说明原溶液含 Fe²⁺。 若原溶液含 Fe³⁺，KSCN 变红不能说明是否含 Fe²⁺；检验 Fe²⁺ 需排除 Fe³⁺ 干扰。 变红是显色反应，不是生成沉淀。 检验 Fe²⁺ 不能只用 KSCN；应先氧化成 Fe³⁺ 再检验，或用酸性 KMnO₄ 褪色法。 溶液本身含 Fe³⁺ 时，KSCN 变红不能证明 Fe²⁺ 存在。"
    },
    {
      "id": "HX-LAB-3.3",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 第一节 铁及其化合物 · 实验3-3",
      "type": "必做",
      "title": "Fe³⁺ 与 Fe²⁺ 的相互转化",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3.3",
      "hay": "Fe³⁺ 与 Fe²⁺ 的相互转化 HX-LAB-3.3 必修第一册 第三章 第一节 铁及其化合物 · 实验3-3 必做 氧化还原反应 加铁粉后溶液由黄色变为浅绿色，滴 KSCN 不变红。 倒入另一支试管滴氯水后溶液变黄色，滴 KSCN 变红。 2Fe³⁺ + Fe = 3Fe²⁺（Fe³⁺ 被还原，铁作还原剂）。 2Fe²⁺ + Cl₂ = 2Fe³⁺ + 2Cl⁻（Fe²⁺ 被氧化）。 Fe³⁺ 与 Fe²⁺ 在一定条件下相互转化：铁盐遇较强还原剂变亚铁盐，亚铁盐遇较强氧化剂变铁盐。 试管 药匙 胶头滴管 还原：2Fe³⁺ + Fe = 3Fe²⁺（溶液由黄色变浅绿色），加 KSCN 不变红。 氧化：2Fe²⁺ + Cl₂ = 2Fe³⁺ + 2Cl⁻，溶液变黄色，加 KSCN 变红。 Fe³⁺ 检验用 KSCN 变红；Fe²⁺ 检验：先加 KSCN 不显红，再加氯水变红（或酸性 KMnO₄ 褪色）。 铁粉必须过量才能把 Fe³⁺ 完全还原；配平注意电荷守恒（2Fe³⁺ + Fe = 3Fe²⁺ 两边电荷均为 +6）。 铁粉必须过量，否则 Fe³⁺ 不能全部还原。 KSCN 变红只能证明有 Fe³⁺，不能证明没有 Fe²⁺。 配平注意电荷守恒：2Fe³⁺ + Fe = 3Fe²⁺ 两边均为 +6。"
    },
    {
      "id": "HX-LAB-3.4",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 第二节 金属材料 · 实验3-4",
      "type": "必做",
      "title": "铝与盐酸的反应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#limit",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3.4",
      "hay": "铝与盐酸的反应 HX-LAB-3.4 必修第一册 第三章 第二节 金属材料 · 实验3-4 必做 置换反应 · 氧化还原 开始时气泡产生较慢，随后气泡明显加快。 点燃的木条靠近管口时有爆鸣声。 Al₂O₃ + 6HCl = 2AlCl₃ + 3H₂O；2Al + 6HCl = 2AlCl₃ + 3H₂↑。 铝表面致密氧化膜先被酸溶解，铝才与酸反应，故“先慢后快”。 试管 镊子 火柴 现象：开始气泡较慢，随后明显加快；收集气体点燃有爆鸣声（H₂）。 反应：Al₂O₃ + 6HCl = 2AlCl₃ + 3H₂O；2Al + 6HCl = 2AlCl₃ + 3H₂↑（离子方程式 2Al + 6H⁺ = 2Al³⁺ + 3H₂↑）。 开始气泡慢不是铝不活泼，而是氧化膜在起作用；铝是活泼金属，常温下被氧化膜保护。 点燃 H₂ 前必须验纯；铝制容器不宜长期盛放酸性或碱性食物。 开始气泡慢不是铝不活泼，是氧化膜在起作用。 爆鸣说明气体是 H₂，点燃前应验纯。 铝制容器不能盛放盐酸等酸性物质。"
    },
    {
      "id": "HX-LAB-3.5",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 第二节 金属材料 · 实验3-5",
      "type": "必做",
      "title": "铝、氧化铝与氢氧化钠溶液的反应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxal",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3.5",
      "hay": "铝、氧化铝与氢氧化钠溶液的反应 HX-LAB-3.5 必修第一册 第三章 第二节 金属材料 · 实验3-5 必做 氧化还原反应（放氢） 打磨过的铝片立即产生气泡。 未打磨的铝片开始没有气泡，一段时间后才产生气泡。 两支试管都放出可燃性气体，点燃有爆鸣声。 2Al + 2NaOH + 6H₂O = 2Na[Al(OH)₄] + 3H₂↑；Al₂O₃ + 2NaOH + 3H₂O = 2Na[Al(OH)₄]。 Al₂O₃ 是两性氧化物，Al 与 Al₂O₃ 都能与酸、碱反应，故铝制餐具不宜蒸煮或久存酸碱性食物。 试管 砂纸 镊子 火柴 现象：打磨过的铝片放入 NaOH 溶液立即产生气泡；未打磨的铝片开始无气泡，一段时间后才产生气泡（氧化膜先与碱反应）。 反应：2Al + 2NaOH + 6H₂O = 2Na[Al(OH)₄] + 3H₂↑；Al₂O₃ + 2NaOH + 3H₂O = 2Na[Al(OH)₄]。 铝与碱溶液反应中 Al 失电子作还原剂，H₂O 中 H 得电子作氧化剂，生成 H₂。 Al₂O₃ 为两性氧化物；铝制餐具不宜蒸煮或长期盛放酸性、碱性食物。 未打磨先无气泡是氧化膜先与碱反应，不能误判“铝不与碱反应”。 产物写 Na[Al(OH)₄]（偏铝酸钠），不写成 Al(OH)₃。 氢气必须验纯后再点燃。"
    },
    {
      "id": "HX-LAB-2",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 实验活动2",
      "type": "必做",
      "title": "铁及其化合物的性质",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfe",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-2",
      "hay": "铁及其化合物的性质 HX-LAB-2 必修第一册 第三章 实验活动2 必做 置换反应 / 氧化还原反应 ①铁丝表面析出红色固体，蓝色溶液变浅。 ②铜片溶解，黄色溶液变为蓝绿色。 ③溶液变棕黄色，滴淀粉后变蓝。 ④锌片溶解，浅绿色变浅。 ⑤紫色褪去，滴 KSCN 不变红（若变红说明 Fe²⁺ 已被全部氧化）。 ⑥前者立即变红，后者不变红。 Fe + Cu²⁺ = Fe²⁺ + Cu；2Fe³⁺ + Cu = 2Fe²⁺ + Cu²⁺。 2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂；Zn + Fe²⁺ = Zn²⁺ + Fe。 5Fe²⁺ + MnO₄⁻ + 8H⁺ = 5Fe³⁺ + Mn²⁺ + 4H₂O。 Fe³⁺ 遇 KSCN 变红，Fe²⁺ 不变红，这是区分两者的依据。 试管 胶头滴管 药匙 镊子 ① Fe + Cu²⁺ = Fe²⁺ + Cu（铁表面析出红色铜，蓝色变浅绿）；② 2Fe³⁺ + Cu = 2Fe²⁺ + Cu²⁺（黄色变蓝绿色）。 ③ 2Fe³⁺ + 2I⁻ = 2Fe²⁺ + I₂（加淀粉变蓝）；④ Zn + Fe²⁺ = Zn²⁺ + Fe（锌溶解，浅绿色变浅）。 ⑤ 5Fe²⁺ + MnO₄⁻ + 8H⁺ = 5Fe³⁺ + Mn²⁺ + 4H₂O（紫色褪去，说明 Fe²⁺ 有还原性）；⑥ Fe³⁺ 遇 KSCN 变红，Fe²⁺ 不变红。 氧化性顺序：MnO₄⁻(H⁺) > Cl₂ > Fe³⁺ > Cu²⁺ > Fe²⁺；还原性顺序：Zn > Fe > Cu > Fe²⁺。 ③必须先加 KI 后加淀粉，顺序反了看不到“先棕黄后变蓝”。 ⑤若紫色褪去后加 KSCN 变红，说明 KMnO₄ 过量已把 Fe²⁺ 氧化成 Fe³⁺，不能据此说原溶液含 Fe³⁺。 ②中铜被氧化成 Cu²⁺，溶液呈蓝绿色，颜色变化要描述准确。"
    },
    {
      "id": "HX-LAB-3.5b",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第三章 第一节 铁及其化合物 · 思考与讨论（图3-5，非编号实验）",
      "type": "演示",
      "title": "铁与水蒸气的反应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfeh2o",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3.5b",
      "hay": "铁与水蒸气的反应 HX-LAB-3.5b 必修第一册 第三章 第一节 铁及其化合物 · 思考与讨论（图3-5，非编号实验） 演示 置换反应 · 氧化还原 加热一段时间后导管口有气泡冒出，点燃气体有淡蓝色火焰。 铁粉附近生成黑色固体。 3Fe + 4H₂O(g) =(高温)= Fe₃O₄ + 4H₂。 铁在高温下与水蒸气反应，产物是 Fe₃O₄（不是 Fe₂O₃）；常温下铁与水不反应。 试管 酒精灯 导管 水槽 火柴 现象：加热后导管口有气泡，收集气体点燃产生淡蓝色火焰（H₂）；铁粉附近生成黑色固体（Fe₃O₄）。 反应：3Fe + 4H₂O(g) =(高温)= Fe₃O₄ + 4H₂；必须是水蒸气（湿棉花提供），不是液态水。 产物是 Fe₃O₄（黑色，Fe 有 +2、+3 价），写成 Fe₂O₃ 或 FeO 均错误。 装置：试管口略向下倾斜防冷凝水倒流；先加热湿棉花产生水蒸气，再集中加热铁粉；点燃 H₂ 前先排空气并验纯。 必须是水蒸气，由湿棉花提供，不是液态水。 产物写 Fe₃O₄，写 Fe₂O₃ 或 FeO 都错。 点燃前先排尽装置内空气，防止爆炸；试管口略向下倾斜防冷凝水回流。"
    },
    {
      "id": "HX-LAB-4.1",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第四章 第一节 原子结构与元素周期表 · 实验4-1",
      "type": "必做",
      "title": "卤素单质间的置换反应",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxhalogen",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-4.1",
      "hay": "卤素单质间的置换反应 HX-LAB-4.1 必修第一册 第四章 第一节 原子结构与元素周期表 · 实验4-1 必做 置换反应 · 氧化还原 KBr 溶液中滴氯水后变为橙黄色。 KI 溶液中滴氯水后变为棕黄色。 KI 溶液中滴溴水后变为棕黄色。 Cl₂ + 2KBr = 2KCl + Br₂；Cl₂ + 2KI = 2KCl + I₂；Br₂ + 2KI = 2KBr + I₂。 氧化性 Cl₂ > Br₂ > I₂，较活泼的非金属单质能把较不活泼的从其盐溶液中置换出来。 试管 胶头滴管 反应：Cl₂ + 2KBr = 2KCl + Br₂（橙黄色）；Cl₂ + 2KI = 2KCl + I₂（棕黄色）；Br₂ + 2KI = 2KBr + I₂。 氧化性顺序：Cl₂ > Br₂ > I₂；对应阴离子还原性：Cl⁻ < Br⁻ < I⁻。 颜色需与试剂本身对比：氯水黄绿色、溴水橙黄色、碘水棕黄色。 可加 CCl₄ 萃取：Br₂ 的 CCl₄ 层呈橙红色，I₂ 的 CCl₄ 层呈紫红色，现象更明显；氯气有毒需通风。 颜色要与氯水、溴水本身的颜色对比，氯水本身黄绿色。 溴水橙黄、碘水棕黄容易写混。 氯气有毒，实验要在通风处进行。"
    },
    {
      "id": "HX-LAB-3",
      "s": "HX",
      "book": "必修第一册",
      "ch": "第四章 实验活动3",
      "type": "必做",
      "title": "同周期、同主族元素性质的递变",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxhalogen",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-3",
      "hay": "同周期、同主族元素性质的递变 HX-LAB-3 必修第一册 第四章 实验活动3 必做 置换 / 复分解反应（性质递变） NaBr 中滴氯水变橙黄，NaI 中滴氯水变棕黄。 NaI 中滴溴水变棕黄。 镁与冷水反应很慢，与热水反应明显加快并放出气泡，滴酚酞后溶液变红。 Mg(OH)₂ 白色沉淀不溶于过量 NaOH；Al(OH)₃ 白色沉淀溶于过量 NaOH。 同主族从上到下非金属性减弱：Cl > Br > I，以置换反应为证。 同周期从左到右金属性减弱：Na > Mg > Al，以与水反应难易、最高价氧化物对应水化物碱性强弱为证。 Al(OH)₃ 既能与酸又能与强碱反应，是两性氢氧化物。 点滴板 试管 试管架 量筒 胶头滴管 酒精灯 镊子 砂纸 火柴 同主族：非金属性 Cl > Br > I，由卤素单质置换反应证明，从上到下氧化性减弱。 同周期：金属性 Na > Mg > Al，表现为与水反应由剧烈到缓慢、最高价氧化物对应水化物碱性 NaOH > Mg(OH)₂ > Al(OH)₃。 Al(OH)₃ 白色沉淀既能溶于强酸又能溶于强碱，是两性氢氧化物，不能据此说明铝非金属性强。 实验细节：氯水须新制；镁条用砂纸打磨去氧化膜；Mg(OH)₂ 不溶于过量 NaOH，Al(OH)₃ 溶于过量 NaOH。 氯水必须新制，久置 HClO 分解失效。 镁条必须用砂纸打磨除去氧化膜，否则反应很慢。 比较金属性看与水或酸反应剧烈程度、最高价氧化物对应水化物碱性，不能用置换反应来比。"
    },
    {
      "id": "WL-09",
      "s": "WL",
      "book": "必修第二册",
      "ch": "第五章 抛体运动 · 第3节",
      "type": "学生实验",
      "title": "探究平抛运动的特点",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#projectile",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-09",
      "hay": "探究平抛运动的特点 WL-09 必修第二册 第五章 抛体运动 · 第3节 学生实验 轨迹为抛物线；相等时间内水平位移相等，竖直位移差恒定 水平方向不受力：x=v₀t（匀速直线运动）；竖直方向只受重力：y=½gt²（自由落体运动）；轨迹 y=gx²/(2v₀²) 斜槽 钢球 背板 白纸 复写纸 挡板 重垂线 毫米刻度尺 轨道 斜槽末端必须水平，保证初速度沿水平方向 每次从同一位置由静止释放，保证 v₀ 相同 用竖直分运动确定相等时间间隔，再判断水平分运动 频闪照片：相邻竖直位移差 Δy=gT² 斜槽末端未调水平，轨迹不是抛物线 释放位置每次不同，轨迹不重合 坐标原点取错：O 应是钢球在斜槽末端时球心在背板上的投影"
    },
    {
      "id": "WL-10",
      "s": "WL",
      "book": "必修第二册",
      "ch": "第六章 圆周运动 · 第2节",
      "type": "学生实验",
      "title": "探究向心力大小与半径、角速度、质量的关系",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl10",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-10",
      "hay": "探究向心力大小与半径、角速度、质量的关系 WL-10 必修第二册 第六章 圆周运动 · 第2节 学生实验 标尺露出格数随质量、角速度平方、半径增大而增大 F=mω²r；向心力由挡板对球的弹力提供，标尺格数反映弹力大小 向心力演示器 弹簧测力计 天平 刻度尺 细绳 控制变量法：质量、角速度、半径三因素逐个研究 角速度之比由塔轮半径比决定 结论：F∝m，F∝ω²，F∝r 忘记控制变量，同时改变多个量 把转速 n 当成角速度 ω（ω=2πn） 标尺格数与弹力成正比，需先调零"
    },
    {
      "id": "WL-11",
      "s": "WL",
      "book": "必修第二册",
      "ch": "第八章 机械能守恒定律 · 第5节",
      "type": "学生实验",
      "title": "验证机械能守恒定律",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl11",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-11",
      "hay": "验证机械能守恒定律 WL-11 必修第二册 第八章 机械能守恒定律 · 第5节 学生实验 重力势能减少量近似等于动能增加量；由于阻力，ΔEp 略大于 ΔEk 只有重力做功时机械能守恒：mgh=½mv² 打点计时器 铁架台 纸带 重锤 毫米刻度尺 低压交流电源 导线 先接通电源，后释放纸带 速度不能用 v=√(2gh) 或 v=gt 计算（等于用结论验结论） 因阻力存在，ΔEp>ΔEk 属正常误差 先放纸带后通电，起点点迹模糊 用 v=gt 算速度，失去验证意义 重锤质量未测也能验证（m 可约去），但求动能需知 m"
    },
    {
      "id": "WL-12",
      "s": "WL",
      "book": "必修第三册",
      "ch": "第十章 静电场中的能量",
      "type": "演示实验",
      "title": "观察电容器的充、放电现象",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl12",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-12",
      "hay": "观察电容器的充、放电现象 WL-12 必修第三册 第十章 静电场中的能量 演示实验 充电时电流瞬间增大后逐渐减小到 0，电压逐渐增大到电源电压；放电时电流反向，逐渐减小到 0 充电：电容器极板积累电荷，q=CU；放电：电荷通过电阻中和，电流方向与充电相反 电容器 学生电源 单刀双掷开关 灵敏电流计 电压表 电阻箱 导线 电容器在电路中相当于断路（稳定后） 充放电电流大小由电阻和电容决定，时间常数 τ=RC I-t 图线与横轴围成面积表示电荷量 q 把电容器当成电阻，认为稳定后仍有电流 混淆充电与放电电流方向 电容器耐压值需大于电源电压"
    },
    {
      "id": "WL-13",
      "s": "WL",
      "book": "必修第三册",
      "ch": "第十一章 电路及其应用 · 第3节",
      "type": "学生实验",
      "title": "导体电阻率的测量",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#circuit",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-13",
      "hay": "导体电阻率的测量 WL-13 必修第三册 第十一章 电路及其应用 · 第3节 学生实验 U-I 图线为过原点直线，斜率表示电阻 R R=U/I，S=πd²/4，故 ρ=RS/L 螺旋测微器 毫米刻度尺 电压表 电流表 滑动变阻器 电源 开关 导线 待测金属丝 螺旋测微器读数精确到 0.001 mm，需估读 小电阻用外接法，大电阻用内接法；电压表内阻远大于 R 时外接 直径在金属丝不同位置多测几次取平均 有效长度 L 未排除接入点外的部分 直径读数漏估读或看错半毫米刻度 电流表、电压表量程选择不当"
    },
    {
      "id": "WL-14",
      "s": "WL",
      "book": "必修第三册",
      "ch": "第十一章 电路及其应用 · 第5节",
      "type": "学生实验",
      "title": "练习使用多用电表",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#circuit",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-14",
      "hay": "练习使用多用电表 WL-14 必修第三册 第十一章 电路及其应用 · 第5节 学生实验 欧姆表指针偏转适中时读数较准；二极管正向电阻小、反向电阻大 欧姆表内部有电源，红表笔接内部电源负极，电流从黑表笔流出 多用电表 表笔 定值电阻 小灯泡 二极管 干电池 导线 换挡必须重新欧姆调零 测电阻时必须断电，不能带电测量 指针偏角过小换大倍率，偏角过大换小倍率 测电阻未断电烧坏电表 换挡后忘记重新调零 读数忘记乘倍率"
    },
    {
      "id": "WL-15",
      "s": "WL",
      "book": "必修第三册",
      "ch": "第十二章 电能 能量守恒定律 · 第3节",
      "type": "学生实验",
      "title": "电池电动势和内阻的测量",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#circuit",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-15",
      "hay": "电池电动势和内阻的测量 WL-15 必修第三册 第十二章 电能 能量守恒定律 · 第3节 学生实验 U-I 图线为向下倾斜的直线；纵截距为 E，斜率绝对值为 r 闭合电路欧姆定律 U=E−Ir；U-I 直线截距 E，斜率 −r 干电池 电压表 电流表 滑动变阻器 开关 导线 纵坐标起点不为 0 时，纵截距仍为 E，斜率 r=|ΔU/ΔI| 电压表分流：E测<E真，r测<r真 电池内阻宜选旧电池，使电压变化明显 作图时纵轴起点不为 0 时纵截距仍为 E，需看清坐标；斜率绝对值才是内阻 r 利用 U=E−Ir 时未考虑电表内阻 作图时纵轴起点不为 0 时纵截距仍为 E，需看清坐标；斜率绝对值才是内阻 r"
    },
    {
      "id": "WL-16",
      "s": "WL",
      "book": "选择性必修第一册",
      "ch": "第一章 动量守恒定律 · 第4节",
      "type": "学生实验",
      "title": "验证动量守恒定律",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl16",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-16",
      "hay": "验证动量守恒定律 WL-16 选择性必修第一册 第一章 动量守恒定律 · 第4节 学生实验 碰撞前后两球落地位置不同；在误差允许范围内等式成立 两球做平抛运动，下落高度相同，飞行时间相同，水平位移与平抛初速度成正比，故可用水平位移代替速度 斜槽 入射小球 被碰小球 天平 毫米刻度尺 白纸 复写纸 重垂线 背板 入射球质量必须大于被碰球，防止反弹 两球半径相同，保证对心碰撞 斜槽末端水平，重复 10 次以上取平均落点 斜槽末端不水平，两球不做平抛运动 释放高度每次不同，初速度不一样 没有用重垂线确定抛出点在地面的投影 O"
    },
    {
      "id": "WL-17",
      "s": "WL",
      "book": "选择性必修第一册",
      "ch": "第二章 机械振动 · 第5节",
      "type": "学生实验",
      "title": "用单摆测量重力加速度",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#pendulum",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-17",
      "hay": "用单摆测量重力加速度 WL-17 选择性必修第一册 第二章 机械振动 · 第5节 学生实验 单摆做小角度摆动时周期与摆长有关，与摆球质量无关 单摆周期 T=2π√(l/g)，变形得 g=4π²l/T² 单摆（细线、小球） 铁架台 停表 米尺 游标卡尺 量角器 摆角应小于 5° 在平衡位置开始计时，测多次全振动求周期 摆长等于摆线长加摆球半径 把摆线长当作摆长，漏加半径 摆球做圆锥摆运动（不是单摆） 在最高点开始计时或只测一次全振动，误差大"
    },
    {
      "id": "WL-18",
      "s": "WL",
      "book": "选择性必修第一册",
      "ch": "第四章 光 · 第1节",
      "type": "学生实验",
      "title": "测量玻璃的折射率",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl18",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-18",
      "hay": "测量玻璃的折射率 WL-18 选择性必修第一册 第四章 光 · 第1节 学生实验 入射光线与折射光线分居法线两侧，入射角大于折射角 折射定律 n=sinθ₁/sinθ₂（空气→玻璃） 长方形玻璃砖 大头针（4 枚） 白纸 量角器 直尺 铅笔 图钉 大头针间距适当大些，P₃ 要挡住前两针的像 玻璃砖两界面平行，不能用手摸光学面 入射角不宜过小或过大（约 30°～60°） 把入射光线画成 P₁P₂ 的反向延长线，偏向角找错 量角器读错角（应量光线与法线夹角） P₃、P₄ 插得太近，误差大"
    },
    {
      "id": "WL-19",
      "s": "WL",
      "book": "选择性必修第一册",
      "ch": "第四章 光 · 第5节",
      "type": "学生实验",
      "title": "用双缝干涉测量光的波长",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl19",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-19",
      "hay": "用双缝干涉测量光的波长 WL-19 选择性必修第一册 第四章 光 · 第5节 学生实验 屏上出现等间距、明暗相间的干涉条纹；红光条纹间距大于蓝光 双缝干涉相邻亮纹间距 Δx=Lλ/d，故 λ=dΔx/L 双缝干涉仪 光源 滤光片 单缝 双缝 遮光筒 毛玻璃屏 测量头 毫米刻度尺 导线 单缝与双缝平行，遮光筒共轴 测量多条亮纹间距求平均，减小误差 换用不同颜色滤光片，条纹间距不同 把 n 条亮纹间距误当成 (n−1) 个间距 手触碰光学元件或双缝，条纹模糊 光源太弱或未调共轴，看不到条纹"
    },
    {
      "id": "WL-20",
      "s": "WL",
      "book": "选择性必修第二册",
      "ch": "第二章 电磁感应 · 第1节",
      "type": "学生实验",
      "title": "探究影响感应电流方向的因素",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl20",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-20",
      "hay": "探究影响感应电流方向的因素 WL-20 选择性必修第二册 第二章 电磁感应 · 第1节 学生实验 磁铁插入与拔出时指针偏转方向相反；N 极与 S 极插入时方向也相反；速度越大偏转角越大 楞次定律：感应电流的磁场总是阻碍引起感应电流的磁通量的变化；磁通量增加时感应磁场与原磁场反向，减少时同向 条形磁铁 螺线管（线圈） 灵敏电流计 导线 滑动变阻器 电源 判断步骤：原磁场方向→磁通量增减→感应磁场方向→安培定则→电流方向 “阻碍”不是“相反”，表现为“增反减同” 电流计偏转方向与电流方向关系需先校准 把“阻碍磁通量变化”理解为“阻止磁通量变化” 磁铁静止在线圈中时误认为有感应电流 线圈匝数或电流计极性接反导致判断方向错"
    },
    {
      "id": "WL-21",
      "s": "WL",
      "book": "选择性必修第二册",
      "ch": "第三章 交变电流 · 第3节",
      "type": "学生实验",
      "title": "探究变压器原、副线圈电压与匝数的关系",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl21",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-21",
      "hay": "探究变压器原、副线圈电压与匝数的关系 WL-21 选择性必修第二册 第三章 交变电流 · 第3节 学生实验 副线圈匝数越多，副线圈电压越高；U₁/U₂ 近似等于 n₁/n₂ 理想变压器每匝电压相等：U₁/n₁=U₂/n₂；能量守恒 P₁=P₂ 得 I₁/I₂=n₂/n₁ 可拆变压器 低压交流电源 交流电压表 导线 小灯泡 变压器只能改变交流电压，不能改变直流电压 铁芯应闭合，减少漏磁 电压表量程选择合适，先估算 接直流电源，副线圈无电压输出 原副线圈匝数读取错误 未考虑漏磁与线圈电阻，实测比值略偏离理论"
    },
    {
      "id": "WL-22",
      "s": "WL",
      "book": "选择性必修第二册",
      "ch": "第五章 传感器",
      "type": "学生实验",
      "title": "利用传感器制作简单的自动控制装置",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl22",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-22",
      "hay": "利用传感器制作简单的自动控制装置 WL-22 选择性必修第二册 第五章 传感器 学生实验 温度升高（或光照增强）到一定程度，继电器吸合，工作电路接通，小灯泡亮 热敏电阻阻值随温度变化（NTC 减小），使控制电路电流变化；继电器利用电磁铁控制工作电路通断 热敏电阻（或光敏电阻） 电位器 电磁继电器 低压直流电源 小灯泡 导线 温度计 开关 传感器将温度、光照等非电学量转换为电阻、电压等电学量 继电器控制电路与工作电路隔离，可用低压控制高压 调节电位器可改变控制阈值 热敏电阻与光敏电阻特性混淆（NTC/PTC） 继电器衔铁未调节或触点接错 工作电路电压超过继电器触点额定值"
    },
    {
      "id": "WL-23",
      "s": "WL",
      "book": "选择性必修第三册",
      "ch": "第一章 分子动理论 · 第3节",
      "type": "学生实验",
      "title": "用油膜法估测油酸分子的大小",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl23",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-23",
      "hay": "用油膜法估测油酸分子的大小 WL-23 选择性必修第三册 第一章 分子动理论 · 第3节 学生实验 油酸在水面上展开成尽可能大的单分子层油膜，轮廓呈不规则形状 把油膜视为单分子层，分子直径 d=V/S；V 为纯油酸体积（溶液体积×浓度） 浅盘 量筒 胶头滴管 坐标纸 玻璃板 痱子粉（或爽身粉） 刻度尺 必须计算纯油酸体积：V=溶液体积×浓度 油膜面积用坐标纸估算 痱子粉撒得薄而均匀，便于显示轮廓 直接用油酸酒精溶液体积计算，忘记乘浓度 痱子粉太厚，油膜无法展开 数格子规则不统一或轮廓描绘过大/过小"
    },
    {
      "id": "WL-24",
      "s": "WL",
      "book": "选择性必修第三册",
      "ch": "第二章 气体、固体和液体 · 第2节",
      "type": "学生实验",
      "title": "探究等温情况下一定质量气体压强与体积的关系",
      "kind": "visual",
      "href": "zones/lab/物理演示.html?embed=1#phy-exam@wl24",
      "page": "zones/lab/实验目录.html?embed=1#exp-WL-24",
      "hay": "探究等温情况下一定质量气体压强与体积的关系 WL-24 选择性必修第三册 第二章 气体、固体和液体 · 第2节 学生实验 p-V 图线为双曲线；p-1/V 图线为过原点直线 一定质量气体在温度不变时，玻意耳定律 pV=C（C 为常数） 带刻度的注射器 压强传感器（或压力表） 铁架台 温度计 橡胶帽 数据采集器 保持气体质量一定、温度不变 缓慢推拉柱塞，避免气体温度变化 p-V 图像是曲线，需要用 p-1/V 或 pV 判断定量关系 润滑不足漏气，pV 乘积减小 快速推拉使气体温度升高 注射器刻度体积包含连接管体积，需修正"
    },
    {
      "id": "HX-LAB-4",
      "s": "HX",
      "book": "必修第二册",
      "ch": "第五章 化工生产中的重要非金属元素 · 实验活动4",
      "type": "实验活动",
      "title": "用化学沉淀法去除粗盐中的杂质离子",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxsalt",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-4",
      "hay": "用化学沉淀法去除粗盐中的杂质离子 HX-LAB-4 必修第二册 第五章 化工生产中的重要非金属元素 · 实验活动4 实验活动 复分解反应（沉淀） 产生白色沉淀（BaSO₄、Mg(OH)₂、CaCO₃、BaCO₃）；过滤后滤液澄清；蒸发得白色精盐 Ba²⁺+SO₄²⁻=BaSO₄↓；Mg²⁺+2OH⁻=Mg(OH)₂↓；Ca²⁺+CO₃²⁻=CaCO₃↓；Ba²⁺+CO₃²⁻=BaCO₃↓；过量 Na₂CO₃ 在过滤后加盐酸除去 托盘天平 药匙 量筒 烧杯 玻璃棒 胶头滴管 漏斗 滤纸 蒸发皿 坩埚钳 铁架台（带铁圈） 陶土网 酒精灯 火柴 试剂顺序：BaCl₂ 必须在 Na₂CO₃ 之前，Na₂CO₃ 用于除去 Ca²⁺ 和过量 Ba²⁺ 过滤后再加盐酸，不能先加盐酸 沉淀是否完全：静置后取上层清液再加沉淀剂，无浑浊即完全 先加 Na₂CO₃ 后加 BaCl₂，过量 Ba²⁺ 无法除去 过滤前加盐酸，沉淀重新溶解或 pH 异常 蒸发皿应用坩埚钳夹取，不能直接用手"
    },
    {
      "id": "HX-LAB-5",
      "s": "HX",
      "book": "必修第二册",
      "ch": "第五章 化工生产中的重要非金属元素 · 实验活动5",
      "type": "实验活动",
      "title": "不同价态含硫物质的转化",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxsulfur",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-5",
      "hay": "不同价态含硫物质的转化 HX-LAB-5 必修第二册 第五章 化工生产中的重要非金属元素 · 实验活动5 实验活动 氧化还原反应（价态转化） Na₂S 与 H₂SO₃ 生成浅黄色沉淀；酸性 KMnO₄ 褪色；Cu 与浓硫酸加热产生气体使品红褪色；Fe 与 S 剧烈反应生成黑色固体 S²⁻ 与 H₂SO₃ 发生归中反应生成 S；S²⁻ 被 KMnO₄ 氧化；Cu+2H₂SO₄(浓)=(△)CuSO₄+SO₂↑+2H₂O；Fe+S=(△)FeS 试管 托盘天平 量筒 酒精灯 铁架台 试管架 橡胶塞 乳胶管 胶头滴管 玻璃导管 陶土网 玻璃棒 药匙 棉花 镊子 火柴 价态转化：-2→0（氧化）、0→+4（氧化）、+6→+4（还原） SO₂ 使品红褪色，加热后恢复红色（可逆性） 尾气有毒，必须用 NaOH 溶液吸收 铜与稀硫酸不反应，必须用浓硫酸并加热 品红褪色不等于漂白，需加热检验恢复 Fe 与 S 生成 FeS（+2 价），不是 Fe₂S₃"
    },
    {
      "id": "HX-LAB-6",
      "s": "HX",
      "book": "必修第二册",
      "ch": "第六章 化学反应与能量 · 实验活动6",
      "type": "实验活动",
      "title": "化学能转化成电能（原电池）",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcell",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-6",
      "hay": "化学能转化成电能（原电池） HX-LAB-6 必修第二册 第六章 化学反应与能量 · 实验活动6 实验活动 氧化还原反应（原电池） 锌片溶解，铜片/石墨棒表面产生气泡，电流表指针发生偏转；铜-石墨组合几乎无电流 Zn 较活泼失电子作负极：Zn−2e⁻=Zn²⁺；正极 H⁺ 得电子：2H⁺+2e⁻=H₂↑；电子由负极经导线流向正极 烧杯 导线 电流表 锌片 铜片 石墨棒 原电池构成条件：两种活泼性不同的电极、电解质溶液、形成闭合回路、能自发进行氧化还原反应 负极发生氧化反应，正极发生还原反应 电流方向与电子流向相反 两电极直接接触不走导线，电流表可能不偏转 铜-石墨都较不活泼，不能自发构成原电池 稀硫酸中正极产物是 H₂，不是 Zn 在正极析出"
    },
    {
      "id": "HX-LAB-7",
      "s": "HX",
      "book": "必修第二册",
      "ch": "第六章 化学反应与能量 · 实验活动7",
      "type": "实验活动",
      "title": "化学反应速率的影响因素",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxrate",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-7",
      "hay": "化学反应速率的影响因素 HX-LAB-7 必修第二册 第六章 化学反应与能量 · 实验活动7 实验活动 复分解 / 氧化还原（速率探究） 浓度较大、温度较高时出现浑浊所需时间更短；加入催化剂后 H₂O₂ 分解产生气泡更快 Na₂S₂O₃+H₂SO₄=Na₂SO₄+SO₂↑+S↓+H₂O；升高温度、增大浓度、使用催化剂均加快反应速率 烧杯 试管 量筒 试管架 胶头滴管 温度计 药匙 秒表 控制变量法：每次只改变一个条件 出现浑浊时间越短，反应速率越快 催化剂降低活化能，不改变反应热与平衡常数 未控制溶液总体积相同（加水补体积） 两只试管没有同时加入 H₂SO₄ 把催化剂说成“改变反应方向”或“提高产率”"
    },
    {
      "id": "HX-LAB-8",
      "s": "HX",
      "book": "必修第二册",
      "ch": "第七章 有机化合物 · 实验活动8",
      "type": "实验活动",
      "title": "搭建球棍模型认识有机化合物分子结构的特点",
      "kind": "visual",
      "href": "zones/lab/模型演示.html?embed=1#ch4",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-8",
      "hay": "搭建球棍模型认识有机化合物分子结构的特点 HX-LAB-8 必修第二册 第七章 有机化合物 · 实验活动8 实验活动 共价键与分子结构（非反应） 甲烷正四面体；乙烯平面形；乙炔直线形；二氯甲烷只有一种结构 碳原子形成 4 个共价键；单键可绕轴旋转，双键/三键不能自由旋转；甲烷中 4 个 C—H 键完全等价 分子结构模型 橡皮泥/黏土 牙签 泡沫塑料 甲烷空间构型为正四面体，不是平面正方形 乙烯平面形键角约 120°，乙炔直线形 180° 二氯甲烷只有一种结构可证明甲烷是正四面体 把甲烷画成平面结构 认为乙烯中所有原子不在同一平面 把乙炔的碳碳三键当成两个双键"
    },
    {
      "id": "HX-LAB-9",
      "s": "HX",
      "book": "必修第二册",
      "ch": "第七章 有机化合物 · 实验活动9",
      "type": "实验活动",
      "title": "乙醇、乙酸的主要性质",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxethacid",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-9",
      "hay": "乙醇、乙酸的主要性质 HX-LAB-9 必修第二册 第七章 有机化合物 · 实验活动9 实验活动 取代反应（酯化）/ 氧化反应 铜丝黑变红；乙醇被催化氧化有刺激性气味；酯化后在饱和 Na₂CO₃ 液面上形成有果香气味的油状液体 2Cu+O₂=(△)2CuO；CuO+CH₃CH₂OH→Cu+CH₃CHO+H₂O；乙酸酸性强于碳酸；CH₃COOH+C₂H₅OH⇌CH₃COOC₂H₅+H₂O（浓硫酸，△） 试管 试管夹 量筒 胶头滴管 玻璃导管 乳胶管 橡胶塞 铁架台 试管架 酒精灯 火柴 碎瓷片 铜丝在乙醇催化氧化中作催化剂，先变黑后变红 酯化反应中浓硫酸作催化剂和吸水剂 饱和 Na₂CO₃ 溶液：中和乙酸、溶解乙醇、降低乙酸乙酯溶解度 酯化导管末端不能插入液面以下（防倒吸） 不能用 NaOH 代替 Na₂CO₃（会水解乙酸乙酯） 乙酸乙酯闻气味时应用手扇闻，不能直接闻"
    },
    {
      "id": "HX-LAB-10",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第二章 化学反应速率与化学平衡 · 实验活动1",
      "type": "实验活动",
      "title": "探究影响化学平衡移动的因素",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxeq",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-10",
      "hay": "探究影响化学平衡移动的因素 HX-LAB-10 选择性必修1 化学反应原理 第二章 化学反应速率与化学平衡 · 实验活动1 实验活动 化学平衡移动（复分解 / 水解） 增加反应物浓度红色加深；加碱橙色变黄、再加酸变橙色；CuCl₂ 热水偏黄、冷水偏蓝；NO₂ 球热水颜色加深、冷水颜色变浅 浓度、温度变化使平衡向减弱这种改变的方向移动（勒夏特列原理）；Cr₂O₇²⁻+H₂O⇌2CrO₄²⁻+2H⁺；2NO₂⇌N₂O₄ ΔH<0 小烧杯 大烧杯 量筒 试管 试管架 玻璃棒 胶头滴管 酒精灯 火柴 圆底烧瓶 增加反应物浓度平衡正向移动，但反应物转化率不一定提高 升温平衡向吸热方向移动；降温向放热方向移动 NO₂ 球颜色变化判断：颜色加深说明 NO₂ 浓度增大 把“颜色变深”简单等同于“平衡正向移动”（气体颜色受温度影响） 催化剂不使平衡移动，只改变达到平衡的时间 FeCl₃ 与 KSCN 反应本身颜色深，需与对照试管比较"
    },
    {
      "id": "HX-LAB-11",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第三章 水溶液中的离子反应与平衡 · 实验活动2",
      "type": "实验活动",
      "title": "强酸与强碱的中和滴定",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#titration",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-11",
      "hay": "强酸与强碱的中和滴定 HX-LAB-11 选择性必修1 化学反应原理 第三章 水溶液中的离子反应与平衡 · 实验活动2 实验活动 中和反应 · 复分解反应 滴定前溶液呈红色；接近终点红色变浅，终点时恰好褪为无色；残液读数与消耗体积有关 中和反应 n(HCl)=n(NaOH)：c(HCl)V(HCl)=c(NaOH)V(NaOH) 酸式滴定管 碱式滴定管 滴定管夹 烧杯 锥形瓶 铁架台 洗瓶 白纸 滴定管需用待装液润洗，锥形瓶不能润洗 读数精确到 0.01 mL，平视凹液面最低处（俯视读数偏小、仰视读数偏大） 终点判断：半分钟内不恢复原色 误差分析：滴定管未润洗→V(HCl)偏大→c(NaOH)偏大 滴定管尖嘴有气泡：气泡消失后放出体积偏大，记录体积偏大 滴定管尖嘴有气泡：气泡消失后放出体积偏大，记录体积偏大 滴过量后仰视/俯视造成读数误差"
    },
    {
      "id": "HX-LAB-12",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第三章 水溶液中的离子反应与平衡 · 实验活动3",
      "type": "实验活动",
      "title": "盐类水解的应用",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxhydrolysis",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-12",
      "hay": "盐类水解的应用 HX-LAB-12 选择性必修1 化学反应原理 第三章 水溶液中的离子反应与平衡 · 实验活动3 实验活动 盐类水解（复分解类型） 沸水加 FeCl₃ 得红褐色胶体；Fe₂(SO₄)₃ 溶液加酸后颜色变浅、不易浑浊；Na₂CO₃ 溶液显碱性，FeCl₃ 溶液显酸性；热纯碱去油污更快 盐类水解：Fe³⁺+3H₂O⇌Fe(OH)₃+3H⁺（吸热）；CO₃²⁻+H₂O⇌HCO₃⁻+OH⁻；加酸抑制 Fe³⁺ 水解，加热促进水解 试管 试管夹 试管架 胶头滴管 烧杯 药匙 量筒 铁架台（带铁圈） 陶土网 酒精灯 火柴 配制易水解的盐溶液常加对应酸抑制水解 盐类水解是可逆、吸热的 明矾净水：Al³⁺ 水解生成 Al(OH)₃ 胶体吸附悬浮杂质 FeCl₃ 制胶体必须用沸水，不能加 NaOH Fe₂(SO₄)₃ 溶液加硫酸是为了抑制水解，不是增强酸性 加热纯碱溶液促进水解，去污能力增强"
    },
    {
      "id": "HX-LAB-13",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第四章 化学反应与电能 · 实验活动4",
      "type": "实验活动",
      "title": "简单的电镀实验",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxplating",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-13",
      "hay": "简单的电镀实验 HX-LAB-13 选择性必修1 化学反应原理 第四章 化学反应与电能 · 实验活动4 实验活动 电解（氧化还原） 阴极镀件表面析出红色铜层，阳极铜片逐渐溶解 阴极：Cu²⁺+2e⁻=Cu（还原）；阳极：Cu−2e⁻=Cu²⁺（氧化）；电镀液浓度基本不变 烧杯 砂纸 导线 2～3 V 直流电源 电流表 镀件作阴极，镀层金属作阳极，电镀液含镀层金属离子 电镀时阳极溶解补充 Cu²⁺，阴极析出 Cu 镀前必须除油除锈，否则镀层结合不牢 电镀液中 Cu²⁺ 浓度基本不变（阳极溶解补充阴极消耗），但长期使用仍需分析调整 用 NaCl 溶液作电镀液，无法镀铜 电镀液中 Cu²⁺ 浓度基本不变（阳极溶解补充阴极消耗），但长期使用仍需分析调整"
    },
    {
      "id": "HX-LAB-14",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第四章 化学反应与电能 · 实验活动5",
      "type": "实验活动",
      "title": "制作简单的燃料电池",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxfuelcell",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-14",
      "hay": "制作简单的燃料电池 HX-LAB-14 选择性必修1 化学反应原理 第四章 化学反应与电能 · 实验活动5 实验活动 燃料电池（氧化还原） 电解时两极产生气泡，阴极附近溶液变红；断开电源接负载后，电流表偏转/LED 发光 电解：2H₂O=(通电)2H₂↑+O₂↑；燃料电池：H₂ 失电子在负极氧化，O₂ 得电子在正极还原，化学能转为电能 U 形管 石墨棒 3～6 V 直流电源 鳄鱼夹 导线 开关 电流表（或发光二极管） 电解池与原电池的区别：能量转化方向相反 燃料电池中通 H₂ 的一极为负极，通 O₂ 的一极为正极 电极反应要在合适电解质环境中书写 把燃料电池正负极与电解池阴阳极混淆 电解后未断开电源就接负载 酚酞变红说明阴极区生成 OH⁻"
    },
    {
      "id": "HX-LAB-15",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第四章 化学反应与电能 · 实验4-2",
      "type": "演示实验",
      "title": "电解氯化铜溶液（电解原理）",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcell",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-15",
      "hay": "电解氯化铜溶液（电解原理） HX-LAB-15 选择性必修1 化学反应原理 第四章 化学反应与电能 · 实验4-2 演示实验 分解反应 · 氧化还原（电解） 阴极析出红色固体，阳极产生黄绿色气体，使湿润淀粉-KI 试纸变蓝 阴极：Cu²⁺+2e⁻=Cu；阳极：2Cl⁻−2e⁻=Cl₂↑；总反应：CuCl₂=(通电)Cu+Cl₂↑ 电解槽（或烧杯） 石墨电极 直流电源 导线 电流表 湿润的淀粉-KI 试纸 阳极发生氧化反应，阴极发生还原反应 放电顺序：阳极 Cl⁻ 优先于 OH⁻，阴极 Cu²⁺ 优先于 H⁺ 电解本质是氧化还原反应在电流作用下发生 把阴极、阳极产物记反 误以为阳极产生 O₂（Cl⁻ 浓度较大时先放电） 氯气有毒，实验应在通风处进行"
    },
    {
      "id": "HX-LAB-16",
      "s": "HX",
      "book": "选择性必修1 化学反应原理",
      "ch": "第三章 水溶液中的离子反应与平衡 · 实验3-3～3-5",
      "type": "演示实验",
      "title": "沉淀的生成、溶解与转化",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxprecip",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-16",
      "hay": "沉淀的生成、溶解与转化 HX-LAB-16 选择性必修1 化学反应原理 第三章 水溶液中的离子反应与平衡 · 实验3-3～3-5 演示实验 复分解反应（沉淀溶解平衡） 白色 AgCl → 淡黄色 AgBr → 黄色 AgI → 黑色 Ag₂S；AgCl 不溶于稀硝酸，但溶于氨水 AgCl+Br⁻⇌AgBr+Cl⁻；AgBr+I⁻⇌AgI+Br⁻；2AgI+S²⁻⇌Ag₂S+2I⁻；溶解度大→溶解度小易转化，Ksp 小的沉淀更稳定 试管 胶头滴管 试管架 离心机（可选） 沉淀转化的实质是沉淀溶解平衡的移动 Ksp：AgCl>AgBr>AgI>Ag₂S，故转化方向为后者 AgCl 溶于氨水生成 [Ag(NH₃)₂]⁺ 认为 Ksp 小的沉淀一定不能转化为 Ksp 大的 忽略滴加试剂体积对离子浓度的影响 检验沉淀是否完全需静置取上层清液"
    },
    {
      "id": "HX-LAB-17",
      "s": "HX",
      "book": "选择性必修2 物质结构与性质",
      "ch": "第三章 晶体结构与性质 · 实验活动",
      "type": "实验活动",
      "title": "简单配合物的形成",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxcomplex",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-17",
      "hay": "简单配合物的形成 HX-LAB-17 选择性必修2 物质结构与性质 第三章 晶体结构与性质 · 实验活动 实验活动 配位反应（非氧化还原） 蓝色 Cu(OH)₂ 沉淀溶于浓氨水，得到深蓝色溶液；FeCl₃ 遇 KSCN 变血红色 Cu²⁺+2OH⁻=Cu(OH)₂↓；Cu(OH)₂+4NH₃=[Cu(NH₃)₄]²⁺+2OH⁻；Fe³⁺+3SCN⁻⇌Fe(SCN)₃（血红色） 试管 胶头滴管 试管架 量筒 烧杯 配合物由中心离子（或原子）与配体通过配位键结合 Cu(NH₃)₄²⁺ 中 Cu²⁺ 为中心离子，NH₃ 为配体，配位数 4 配位键是一种特殊的共价键，由一方提供孤对电子 把 Cu(OH)₂ 沉淀误认为不溶于氨水 Fe(SCN)₃ 不是沉淀，是血红色溶液 配位数与配体数混淆"
    },
    {
      "id": "HX-LAB-18",
      "s": "HX",
      "book": "选择性必修3 有机化学基础",
      "ch": "第三章 烃的衍生物 · 实验活动1",
      "type": "实验活动",
      "title": "乙酸乙酯的制备与性质",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxester",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-18",
      "hay": "乙酸乙酯的制备与性质 HX-LAB-18 选择性必修3 有机化学基础 第三章 烃的衍生物 · 实验活动1 实验活动 取代反应（酯化）/ 水解 饱和 Na₂CO₃ 液面上出现无色透明、有果香味的油状液体；酯层在碱性加热条件下逐渐消失 CH₃COOH+C₂H₅OH⇌CH₃COOC₂H₅+H₂O（浓硫酸，△）；乙酸乙酯在碱性条件下水解生成乙酸钠和乙醇 试管 试管架 量筒 胶头滴管 酒精灯 铁架台 玻璃导管 橡胶塞 火柴 浓硫酸作催化剂和吸水剂 饱和 Na₂CO₃ 溶液：中和乙酸、溶解乙醇、降低乙酸乙酯溶解度 导管末端在液面上方，防倒吸 试管中先加浓硫酸后加乙醇造成液体飞溅 导管插入液面以下引起倒吸 用 NaOH 代替 Na₂CO₃ 会使乙酸乙酯水解"
    },
    {
      "id": "HX-LAB-19",
      "s": "HX",
      "book": "选择性必修3 有机化学基础",
      "ch": "第三章 烃的衍生物 · 实验活动2",
      "type": "实验活动",
      "title": "有机化合物中常见官能团的检验",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxgroup",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-19",
      "hay": "有机化合物中常见官能团的检验 HX-LAB-19 选择性必修3 有机化学基础 第三章 烃的衍生物 · 实验活动2 实验活动 氧化反应 / 显色反应 苯酚与溴水生成白色沉淀，遇 FeCl₃ 显紫色；乙醛产生银镜和砖红色沉淀；乙酸使石蕊变红、与 Na₂CO₃ 产生气泡 碳碳双键/三键使溴水褪色；酚羟基遇 FeCl₃ 显色；醛基被银氨溶液、新制 Cu(OH)₂ 氧化；羧基显酸性 试管 试管夹 试管架 酒精灯 胶头滴管 烧杯 火柴 官能团决定有机物性质：烯烃-溴水、酚-FeCl₃、醛-银镜/砖红色、羧酸-石蕊/碳酸盐 检验醛基须在碱性条件下进行 苯酚与溴水反应生成 2,4,6-三溴苯酚白色沉淀 用溴水检验苯酚时溴水过量会使白色沉淀消失或溶于苯酚，现象观察要控制用量 检验醛基前未中和酸 把乙醇与乙酸都当作显酸性（乙醇中性）"
    },
    {
      "id": "HX-LAB-20",
      "s": "HX",
      "book": "选择性必修3 有机化学基础",
      "ch": "第四章 生物大分子 · 实验活动3",
      "type": "实验活动",
      "title": "糖类的性质",
      "kind": "visual",
      "href": "zones/lab/化学演示.html?embed=1#chem-exam@hxsugar",
      "page": "zones/lab/实验目录.html?embed=1#exp-HX-LAB-20",
      "hay": "糖类的性质 HX-LAB-20 选择性必修3 有机化学基础 第四章 生物大分子 · 实验活动3 实验活动 水解反应 / 氧化反应 淀粉遇碘变蓝；水解后加新制 Cu(OH)₂ 加热产生砖红色沉淀；葡萄糖产生银镜；蔗糖水解后也能发生银镜反应 淀粉水解生成葡萄糖；葡萄糖含醛基，具有还原性；蔗糖非还原糖，水解生成葡萄糖和果糖后具还原性 试管 试管夹 试管架 烧杯 胶头滴管 酒精灯 火柴 量筒 检验淀粉水解产物前必须先中和硫酸至碱性 碘水检验淀粉是否水解/是否完全 葡萄糖属于还原糖，蔗糖属于非还原糖 未中和酸就加新制 Cu(OH)₂，Cu(OH)₂ 被酸溶解 把蔗糖本身当成还原糖 银氨溶液配制顺序错误"
    },
    {
      "id": "SW-13",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第1章 遗传因子的发现 · 第1节",
      "type": "探究·实践",
      "title": "性状分离比的模拟实验",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biogenetics",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-13",
      "hay": "性状分离比的模拟实验 SW-13 必修2 遗传与进化 第1章 遗传因子的发现 · 第1节 探究·实践 重复次数足够多时，DD∶Dd∶dd 接近 1∶2∶1 模拟雌雄配子随机结合；等位基因分离，配子中 D、d 比例为 1∶1；受精时雌雄配子随机结合 甲、乙两个小桶 彩球（两种颜色） 记录表 每个小桶内两种彩球数量相等，代表等位基因分离产生两种配子比例 1∶1 抓取后必须放回并摇匀，保证每次概率相同 重复次数越多，统计结果越接近理论比 两个小桶球总数不一定相等（模拟雌雄配子总数不同），但每个桶内 D∶d 必须 1∶1 抓取后不放回，改变后续概率 只做几次就下结论"
    },
    {
      "id": "SW-14",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第2章 基因和染色体的关系 · 第1节",
      "type": "探究·实践",
      "title": "观察蝗虫精母细胞减数分裂装片",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biomeiosis",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-14",
      "hay": "观察蝗虫精母细胞减数分裂装片 SW-14 必修2 遗传与进化 第2章 基因和染色体的关系 · 第1节 探究·实践 减数第一次分裂前期同源染色体联会、形成四分体；后期同源染色体分离；减数第二次分裂后期着丝粒分裂 减数分裂过程中染色体复制一次、细胞分裂两次，最终子细胞染色体数目减半 显微镜 载玻片 盖玻片 镊子 解剖针 培养皿 同源染色体联会、四分体、同源染色体分离是减Ⅰ特征 减Ⅱ无同源染色体，着丝粒分裂暂时加倍 装片中细胞已死亡，观察的是某一时刻的静态图像 把减Ⅰ后期同源染色体分离与减Ⅱ后期姐妹染色单体分离混淆 认为减数分裂中染色体数目始终减半 装片中没有细胞分裂连续过程"
    },
    {
      "id": "SW-15",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第2章 基因和染色体的关系 · 第1节",
      "type": "探究·实践",
      "title": "建立减数分裂中染色体变化的模型",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biomeiosis",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-15",
      "hay": "建立减数分裂中染色体变化的模型 SW-15 必修2 遗传与进化 第2章 基因和染色体的关系 · 第1节 探究·实践 模型可直观看到同源染色体联会、分离及着丝粒分裂过程 减数分裂中染色体复制一次、分裂两次，同源染色体分离导致配子染色体数目减半 彩色橡皮泥/卡纸 细线/绳子 白纸 记号笔 区分同源染色体、姐妹染色单体、非姐妹染色单体 减Ⅰ后期同源染色体分离，非同源染色体自由组合 一个精原细胞产生 4 个精子，一个卵原细胞产生 1 个卵细胞和 3 个极体 把姐妹染色单体当成同源染色体 混淆交叉互换发生的时间（减Ⅰ前期四分体时期） 模型颜色不能区分父方与母方来源"
    },
    {
      "id": "SW-16",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第3章 基因的本质 · 第2节",
      "type": "探究·实践",
      "title": "制作 DNA 双螺旋结构模型",
      "kind": "visual",
      "href": "zones/lab/模型演示.html?embed=1#dna",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-16",
      "hay": "制作 DNA 双螺旋结构模型 SW-16 必修2 遗传与进化 第3章 基因的本质 · 第2节 探究·实践 双螺旋外侧为磷酸和脱氧核糖交替连接构成的骨架，内侧碱基互补配对 DNA 两条链反向平行；A 与 T 配对（2 个氢键），G 与 C 配对（3 个氢键）；脱氧核糖与磷酸构成基本骨架 卡纸 剪刀 胶水 订书机 直尺 碱基互补配对原则是 DNA 复制、转录的分子基础 A=T，G=C；嘌呤总数等于嘧啶总数 DNA 双螺旋结构由沃森和克里克提出 把反向平行画成同向 把核糖当脱氧核糖 碱基配对写成 A—G、T—C"
    },
    {
      "id": "SW-17",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第5章 基因突变及其他变异 · 第1节",
      "type": "探究·实践",
      "title": "低温诱导植物细胞染色体数目的变化",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biooct",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-17",
      "hay": "低温诱导植物细胞染色体数目的变化 SW-17 必修2 遗传与进化 第5章 基因突变及其他变异 · 第1节 探究·实践 低温组部分细胞染色体数目加倍，出现正常二倍体与加倍细胞并存 低温抑制纺锤体形成，染色体不能移向两极，细胞不分裂，染色体数目加倍 显微镜 载玻片 盖玻片 培养皿 镊子 冰箱 恒温培养箱 低温诱导与秋水仙素诱导原理相同：抑制纺锤体形成 制作装片步骤：解离→漂洗→染色→制片 观察染色体数目需找有丝分裂中期细胞 低温处理时间过短或过长 解离后未漂洗直接染色，影响染色效果 把低温诱导与低温抑制酶活性混淆"
    },
    {
      "id": "SW-18",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第5章 基因突变及其他变异 · 第3节",
      "type": "探究·实践",
      "title": "调查人群中的遗传病",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biosurvey",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-18",
      "hay": "调查人群中的遗传病 SW-18 必修2 遗传与进化 第5章 基因突变及其他变异 · 第3节 探究·实践 不同遗传病发病率不同；单基因遗传病受一对等位基因控制 遗传病发病率=患病人数/被调查人数×100%；遗传方式可通过家系图判断 调查表 笔 计算器 调查遗传病发病率应在人群中随机抽样，样本量足够大 调查遗传方式应在患者家系中调查 禁止近亲结婚可降低隐性遗传病发病率 只在患者家系中调查发病率（结果偏大） 样本量太小、抽样不随机 把染色体异常遗传病当作单基因遗传病"
    },
    {
      "id": "SW-19",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第6章 生物的进化 · 第2节",
      "type": "探究·实践",
      "title": "探究自然选择对种群基因频率变化的影响",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioevolve",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-19",
      "hay": "探究自然选择对种群基因频率变化的影响 SW-19 必修2 遗传与进化 第6章 生物的进化 · 第2节 探究·实践 在持续选择下，有利基因频率逐渐升高，不利基因频率逐渐降低 自然选择使种群基因频率定向改变；生物进化的实质是种群基因频率的改变 计算器 表格 笔 进化的基本单位是种群，不是个体 突变和基因重组提供原材料，自然选择决定进化方向 生殖隔离是物种形成的标志 认为个体为了适应环境产生定向变异 把基因频率改变等同于新物种形成 忽略迁移、突变等因素"
    },
    {
      "id": "SW-20",
      "s": "SW",
      "book": "必修2 遗传与进化",
      "ch": "第6章 生物的进化 · 第3节",
      "type": "探究·实践",
      "title": "探究抗生素对细菌的选择作用",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioevolve",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-20",
      "hay": "探究抗生素对细菌的选择作用 SW-20 必修2 遗传与进化 第6章 生物的进化 · 第3节 探究·实践 含抗生素滤纸片周围出现抑菌圈；重复多代后抑菌圈逐渐变小 抗生素对细菌进行定向选择，抗药性强的个体生存并繁殖，抗药性基因频率升高 培养皿 滤纸片 镊子 涂布器 恒温培养箱 接种环 酒精灯 抗生素不是诱导细菌产生抗药性，而是选择抗药性个体 抑菌圈大小反映细菌对抗生素的敏感程度 实验需设置不含抗生素的对照 认为抗生素使细菌定向突变 重复实验时未从抑菌圈边缘挑取菌落 滤纸片未灭菌或平板污染"
    },
    {
      "id": "SW-21",
      "s": "SW",
      "book": "选择性必修1 稳态与调节",
      "ch": "第1章 人体的内环境与稳态 · 第1节",
      "type": "探究·实践",
      "title": "模拟生物体维持 pH 的稳定",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioph",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-21",
      "hay": "模拟生物体维持 pH 的稳定 SW-21 选择性必修1 稳态与调节 第1章 人体的内环境与稳态 · 第1节 探究·实践 缓冲液和生物材料匀浆的 pH 变化较小，蒸馏水 pH 变化很大 生物材料中含有缓冲物质（如 H₂CO₃/HCO₃⁻、HPO₄²⁻/H₂PO₄⁻），能抵抗外界酸碱对 pH 的影响 烧杯 量筒 胶头滴管 pH 试纸（或 pH 计） 玻璃棒 点滴板 内环境稳态：化学成分和理化性质保持相对稳定 缓冲对能减弱酸碱对 pH 的影响 稳态是神经—体液—免疫调节网络共同作用的结果 用蒸馏水作对照时未测初始 pH 滴加酸碱后未充分混匀就读数 把生物材料匀浆当成缓冲液本身"
    },
    {
      "id": "SW-22",
      "s": "SW",
      "book": "选择性必修1 稳态与调节",
      "ch": "第5章 植物生命活动的调节 · 第3节",
      "type": "探究·实践",
      "title": "探索植物生长调节剂的应用",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioauxin",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-22",
      "hay": "探索植物生长调节剂的应用 SW-22 选择性必修1 稳态与调节 第5章 植物生命活动的调节 · 第3节 探究·实践 不同浓度处理组生根数不同，低浓度促进生根、高浓度抑制生根（两重性） 生长素类调节剂具有低浓度促进、高浓度抑制的特点；不同器官敏感程度不同 烧杯 量筒 培养皿 移液管 标签纸 直尺 预实验确定浓度范围，避免浪费 控制无关变量：枝条生理状况、处理时间、温度 生长素类似物属于植物生长调节剂，不是植物激素 不同枝条粗细、芽数不一致 处理时间不同 把高浓度抑制作用误认为没有作用"
    },
    {
      "id": "SW-23",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第1章 种群及其动态 · 第1节",
      "type": "探究·实践",
      "title": "调查草地中某种双子叶植物的种群密度",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@quadrat",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-23",
      "hay": "调查草地中某种双子叶植物的种群密度 SW-23 选择性必修2 生物与环境 第1章 种群及其动态 · 第1节 探究·实践 不同样方个体数有差异，取平均后接近该地段种群密度 样方法适用于植物及活动能力弱的动物；随机取样是估算准确的前提 样方绳（或样方框） 卷尺 记录表 笔 样方大小、数量根据调查对象确定 随机取样：五点取样法或等距取样法 计数原则：计上不计下、计左不计右 只挑密集或稀疏处取样 样方数量太少 边界个体重复计数或漏计"
    },
    {
      "id": "SW-24",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第1章 种群及其动态 · 第2节",
      "type": "探究·实践",
      "title": "培养液中酵母菌种群数量的变化",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@yeast",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-24",
      "hay": "培养液中酵母菌种群数量的变化 SW-24 选择性必修2 生物与环境 第1章 种群及其动态 · 第2节 探究·实践 种群数量先近似指数增长，随后增长减缓，最终趋于稳定（S 形曲线） 培养初期营养充足、空间充裕，种群快速增长；随营养消耗、代谢废物积累、种内竞争加剧，增长变慢 血细胞计数板 显微镜 盖玻片 滴管 试管 培养瓶 恒温培养箱 移液器 抽样检测法估算种群数量 计数前需振荡摇匀培养液 血细胞计数板计数：计上不计下、计左不计右 S 形曲线在 K/2 时增长速率最大 取样前未摇匀导致误差大 先滴样液后盖盖玻片产生气泡 计数板不同中方格换算倍数错误"
    },
    {
      "id": "SW-25",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第2章 群落及其演替 · 第1节",
      "type": "探究·实践",
      "title": "研究土壤中小动物类群的丰富度",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biosoil",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-25",
      "hay": "研究土壤中小动物类群的丰富度 SW-25 选择性必修2 生物与环境 第2章 群落及其演替 · 第1节 探究·实践 不同环境中土壤小动物种类和数量不同；同一环境不同土层分布也有差异 土壤小动物身体微小、活动能力强，常用取样器取样法调查；丰富度指群落中物种数目的多少 取样器 土壤筛 诱虫器（或采集罐） 放大镜 镊子 记录表 干漏斗（或漏斗、灯泡） 调查方法：取样器取样法，不适用样方法与标志重捕法 诱虫器利用小动物趋暗、趋湿、避高温的习性 统计方法：记名计算法、目测估计法 用样方法调查土壤小动物 忘记记录环境信息与土层深度 只统计数量不分类，无法得出丰富度"
    },
    {
      "id": "SW-26",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第3章 生态系统及其稳定性 · 第2节",
      "type": "探究·实践",
      "title": "调查当地某个生态系统中的能量流动",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioenergy",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-26",
      "hay": "调查当地某个生态系统中的能量流动 SW-26 选择性必修2 生物与环境 第3章 生态系统及其稳定性 · 第2节 探究·实践 能量沿食物链逐级递减，传递效率约为 10%～20% 能量流动特点：单向流动、逐级递减；生产者固定的太阳能是流入生态系统的总能量 调查表 计算器 笔 能量传递效率=下一营养级同化量/上一营养级同化量×100% 粪便量属于上一营养级同化量 能量金字塔一般正立 把摄入量当作同化量 忽略分解者和未利用能量 把能量流动与物质循环特点混淆"
    },
    {
      "id": "SW-27",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第3章 生态系统及其稳定性 · 第3节",
      "type": "探究·实践",
      "title": "探究土壤微生物的分解作用",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biodecomp",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-27",
      "hay": "探究土壤微生物的分解作用 SW-27 选择性必修2 生物与环境 第3章 生态系统及其稳定性 · 第3节 探究·实践 未灭菌土壤中落叶/淀粉被分解，灭菌土壤中几乎不分解 土壤微生物通过分泌酶分解有机物，属于分解者；高温灭菌杀死微生物，分解停止 烧杯 培养皿 恒温培养箱 天平 镊子 纱布 分解者将有机物分解为无机物，促进物质循环 对照实验遵循单一变量原则（是否含微生物） 土壤微生物包括细菌、真菌等 高温灭菌组也接种了微生物 两组湿度、温度不一致 把土壤微生物都当成消费者"
    },
    {
      "id": "SW-28",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第3章 生态系统及其稳定性 · 第4节",
      "type": "探究·实践",
      "title": "设计制作生态缸，观察其稳定性",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioeco",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-28",
      "hay": "设计制作生态缸，观察其稳定性 SW-28 选择性必修2 生物与环境 第3章 生态系统及其稳定性 · 第4节 探究·实践 初期生物正常生活、水质较清；时间过长可能出现藻类大量繁殖、生物死亡、水质恶化 生态缸是一个微型生态系统，需有生产者、消费者、分解者和非生物物质能量；稳定性依赖各成分比例与物质循环 透明生态缸 玻璃盖 镊子 温度计 光照灯 生态缸必须密封、透明、有光照 生物种类和数量不能过多，比例要协调 生态系统的自我调节能力有一定限度 放入生物过多导致缺氧 放在阳光直射处温度过高 完全密闭无光，生产者无法光合作用"
    },
    {
      "id": "SW-29",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第4章 人与环境 · 第1节",
      "type": "探究·实践",
      "title": "调查当地的环境状况，提出保护环境的建议或行动计划",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioenv",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-29",
      "hay": "调查当地的环境状况，提出保护环境的建议或行动计划 SW-29 选择性必修2 生物与环境 第4章 人与环境 · 第1节 探究·实践 不同区域环境问题不同，可能涉及水污染、白色污染、植被破坏等 生态环境是人类生存和发展的基础；保护环境需要从污染源头控制和生态修复入手 调查表 pH 试纸 相机/记录工具 计算器 调查要实事求是，记录原始数据 建议要有针对性和可行性 生态足迹与可持续发展 调查样本不具代表性 只凭印象不记录数据 提出空泛建议脱离实际"
    },
    {
      "id": "SW-30",
      "s": "SW",
      "book": "选择性必修2 生物与环境",
      "ch": "第4章 人与环境 · 第2节",
      "type": "探究·实践",
      "title": "搜集保护生物多样性的实例",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biobiodiv",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-30",
      "hay": "搜集保护生物多样性的实例 SW-30 选择性必修2 生物与环境 第4章 人与环境 · 第2节 探究·实践 我国建立自然保护区、国家公园、植物园、动物园、种子库等多种保护方式 生物多样性包括基因多样性、物种多样性和生态系统多样性；保护生物多样性最有效的措施是就地保护 网络/图书资料 笔记本 展示板 保护生物多样性不是禁止开发利用，而是合理利用 间接价值（生态功能）往往大于直接价值 外来物种入侵会威胁本地生物多样性 把保护生物多样性等同于不开发 混淆就地保护与迁地保护 忽视生态系统的间接价值"
    },
    {
      "id": "SW-31",
      "s": "SW",
      "book": "选择性必修3 生物技术与工程",
      "ch": "第1章 发酵工程 · 第1节",
      "type": "探究·实践",
      "title": "制作传统发酵食品",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioferment",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-31",
      "hay": "制作传统发酵食品 SW-31 选择性必修3 生物技术与工程 第1章 发酵工程 · 第1节 探究·实践 果酒产生酒香和气泡；果醋有酸味；泡菜酸脆；腐乳表面长白毛后形成特殊风味 酵母菌无氧呼吸产生酒精，有氧时产生 CO₂ 和水；醋酸菌有氧发酵产生醋酸；乳酸菌无氧发酵产生乳酸；毛霉产生蛋白酶和脂肪酶 发酵瓶 玻璃瓶 纱布 锅 温度计 pH 试纸 发酵瓶留 1/3 空间，防止发酵液溢出并提供初始氧气 果醋发酵需持续通入无菌空气，温度 30～35 ℃ 泡菜坛水封隔绝空气，乳酸菌无氧发酵 葡萄反复冲洗或先去皮，减少酵母菌 果醋发酵未通气 泡菜腌制时间过短，亚硝酸盐含量高"
    },
    {
      "id": "SW-32",
      "s": "SW",
      "book": "选择性必修3 生物技术与工程",
      "ch": "第1章 发酵工程 · 第2节",
      "type": "探究·实践",
      "title": "酵母菌的纯培养",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biopure",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-32",
      "hay": "酵母菌的纯培养 SW-32 选择性必修3 生物技术与工程 第1章 发酵工程 · 第2节 探究·实践 平板上出现圆形、乳白色、表面光滑的酵母菌菌落；划线末端可得到单菌落 纯培养关键是防止杂菌污染：无菌操作、灭菌、接种环灼烧；平板划线或稀释涂布可分离单菌落 培养皿 接种环 酒精灯 高压蒸汽灭菌锅 恒温培养箱 涂布器 移液器 培养基灭菌用高压蒸汽灭菌法 接种环在每次划线前灼烧灭菌，冷却后接种 平板划线法得到单菌落，稀释涂布平板法可计数 接种环未冷却就接种，烫死菌种 倒平板时未在酒精灯火焰附近操作 划线最后一区与第一区相连，无法分离单菌落"
    },
    {
      "id": "SW-33",
      "s": "SW",
      "book": "选择性必修3 生物技术与工程",
      "ch": "第1章 发酵工程 · 第3节",
      "type": "探究·实践",
      "title": "土壤中分解尿素的细菌的分离与计数",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioaurea",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-33",
      "hay": "土壤中分解尿素的细菌的分离与计数 SW-33 选择性必修3 生物技术与工程 第1章 发酵工程 · 第3节 探究·实践 只有能分解尿素的细菌才能生长；菌落周围可能出现红色环（酚红指示剂） 以尿素为唯一氮源的选择培养基筛选分解尿素的细菌；细菌分解尿素产生氨使 pH 升高，酚红变红 培养皿 移液器 涂布器 酒精灯 恒温培养箱 显微镜 天平 选择培养基原理：缺乏其他氮源，只允许目标细菌生长 计数方法：稀释涂布平板法（估算活菌数） 设置未接种空白对照检验培养基是否污染 未设置对照 稀释倍数计算错误 涂布器未灭菌或未冷却"
    },
    {
      "id": "SW-34",
      "s": "SW",
      "book": "选择性必修3 生物技术与工程",
      "ch": "第2章 细胞工程 · 第1节",
      "type": "探究·实践",
      "title": "菊花的组织培养",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioculture",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-34",
      "hay": "菊花的组织培养 SW-34 选择性必修3 生物技术与工程 第2章 细胞工程 · 第1节 探究·实践 外植体脱分化形成愈伤组织，再分化形成芽和根，长成完整植株 植物组织培养原理是植物细胞具有全能性；生长素与细胞分裂素比例影响脱分化和再分化 超净工作台 培养瓶 剪刀 镊子 酒精灯 高压蒸汽灭菌锅 恒温光照培养箱 无菌操作是成功关键 脱分化形成愈伤组织，再分化形成芽、根 生长素/细胞分裂素比值高促进生根，低促进生芽 外植体消毒时间过长杀死细胞，过短灭菌不彻底 培养基未灭菌或操作未在酒精灯火焰旁 激素比例不当只长愈伤不分化"
    },
    {
      "id": "SW-35",
      "s": "SW",
      "book": "选择性必修3 生物技术与工程",
      "ch": "第3章 基因工程 · 第1节",
      "type": "探究·实践",
      "title": "DNA 的粗提取与鉴定",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biodna",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-35",
      "hay": "DNA 的粗提取与鉴定 SW-35 选择性必修3 生物技术与工程 第3章 基因工程 · 第1节 探究·实践 加入冷乙醇后出现白色丝状 DNA；二苯胺沸水浴加热后变蓝色 DNA 不溶于冷酒精而溶于 NaCl 溶液；二苯胺在沸水浴条件下与 DNA 反应呈蓝色 烧杯 研钵 漏斗 纱布 玻璃棒 离心机 水浴锅 试管 冰箱 研磨液作用：破坏细胞、溶解 DNA、抑制 DNA 酶 冷酒精析出 DNA，减少 DNA 降解 二苯胺试剂需现配并沸水浴加热 未用冷酒精，DNA 析出少 二苯胺试剂未沸水浴，颜色不明显 研磨不充分或过滤未用纱布"
    },
    {
      "id": "SW-36",
      "s": "SW",
      "book": "选择性必修3 生物技术与工程",
      "ch": "第3章 基因工程 · 第2节",
      "type": "探究·实践",
      "title": "DNA 片段的扩增及电泳鉴定",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@pcrgel",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-36",
      "hay": "DNA 片段的扩增及电泳鉴定 SW-36 选择性必修3 生物技术与工程 第3章 基因工程 · 第2节 探究·实践 PCR 产物在凝胶上出现与目的片段大小一致的条带 PCR 原理是 DNA 热变性解链、引物结合、Taq 酶延伸，循环扩增；电泳时 DNA 带负电向正极移动，不同长度片段迁移率不同 PCR 仪 移液器 电泳仪 电泳槽 制胶模具 紫外灯（或凝胶成像仪） 微波炉 PCR 需要引物、模板、Taq 酶、dNTP、缓冲液 变性 90～95 ℃、复性 50～60 ℃、延伸 70～75 ℃ 电泳加样孔靠近负极，DNA 向正极移动 未设置阴性对照（无模板） 引物设计不当或退火温度过低出现非特异性条带 电泳加样孔接正极，DNA 跑出胶外"
    },
    {
      "id": "SW-37",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第5章 细胞的能量供应和利用 · 第1节",
      "type": "探究·实践",
      "title": "淀粉酶对淀粉和蔗糖的水解作用",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioenzyme",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-37",
      "hay": "淀粉酶对淀粉和蔗糖的水解作用 SW-37 必修1 分子与细胞 第5章 细胞的能量供应和利用 · 第1节 探究·实践 探究实验（生物实验） 淀粉组出现砖红色沉淀；蔗糖组无砖红色沉淀 唾液淀粉酶只能催化淀粉水解为还原糖，不能催化蔗糖水解；斐林试剂与还原糖水浴加热生成砖红色沉淀 试管 胶头滴管 水浴锅 温度计 自变量是底物种类（淀粉 / 蔗糖），因变量是底物是否被水解，检测试剂用斐林试剂。 淀粉酶能水解淀粉，不能水解蔗糖，说明酶具有专一性。 斐林试剂甲液、乙液等量混合现配现用，需 50–65 ℃ 水浴加热。 用碘液检测蔗糖组，无法判断蔗糖是否水解 两支试管保温时间和酶量不一致 斐林试剂未现配现用或未水浴加热"
    },
    {
      "id": "SW-38",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第5章 细胞的能量供应和利用 · 第1节",
      "type": "探究·实践",
      "title": "影响酶活性的条件",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@bioenzyme",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-38",
      "hay": "影响酶活性的条件 SW-38 必修1 分子与细胞 第5章 细胞的能量供应和利用 · 第1节 探究·实践 探究实验（生物实验） 最适温度约 37 ℃、最适 pH 约 7 时淀粉水解最彻底；过酸、过碱或高温时酶失活 酶活性受温度和 pH 影响；低温抑制酶活性但可恢复，高温、过酸、过碱会破坏酶的空间结构使其永久失活 试管 胶头滴管 水浴锅 温度计 pH 试纸 探究温度影响时，底物与酶必须先分别保温再混合，保证温度变量单一。 高温、过酸、过碱使酶变性失活；低温只是抑制酶活性，空间结构未被破坏。 检测温度实验常用碘液；斐林试剂本身需要水浴加热，会干扰温度变量。 先混合淀粉与淀粉酶再放水浴，反应已提前发生 用 H₂O₂ 探究温度对酶活性影响，高温下 H₂O₂ 自身分解加快 过酸或过碱后误以为降低温度可恢复酶活性"
    },
    {
      "id": "SW-39",
      "s": "SW",
      "book": "必修1 分子与细胞",
      "ch": "第5章 细胞的能量供应和利用 · 第4节",
      "type": "探究·实践",
      "title": "探究环境因素对光合作用强度的影响",
      "kind": "visual",
      "href": "zones/lab/生物演示.html?embed=1#bio-exam@biophoto",
      "page": "zones/lab/实验目录.html?embed=1#exp-SW-39",
      "hay": "探究环境因素对光合作用强度的影响 SW-39 必修1 分子与细胞 第5章 细胞的能量供应和利用 · 第4节 探究·实践 探究实验（生物实验） 光照增强、CO₂ 浓度升高到适宜范围时，叶片上浮更快；温度过高或过低时上浮变慢 光合作用释放 O₂ 进入叶肉细胞间隙，使叶片浮力增大而上浮；上浮快慢反映光合作用强度 打孔器 注射器 小烧杯 LED 灯 温度计 实验自变量可为光照强度、CO₂ 浓度或温度，因变量是叶片上浮数量或上浮时间。 用 2% NaHCO₃ 溶液为光合作用提供 CO₂，不能用清水代替。 叶片需先抽气沉底，且大小、生理状态一致，排除无关变量。 用清水代替 NaHCO₃ 溶液，叶片缺少 CO₂ 难以上浮 NaHCO₃ 浓度过高导致细胞失水，反而不利于上浮 温度和光照同时改变，无法判断单一变量的影响"
    }
  ],
  "bySection": {
    "WL-1-3": [
      "WL-01"
    ],
    "WL-2-1": [
      "WL-02"
    ],
    "WL-2-4": [
      "WL-03"
    ],
    "WL-3-1": [
      "WL-04"
    ],
    "WL-3-2": [
      "WL-05"
    ],
    "WL-3-4": [
      "WL-06"
    ],
    "WL-4-2": [
      "WL-07"
    ],
    "WL-4-6": [
      "WL-08"
    ],
    "HX-1-1": [
      "HX-LAB-1.1"
    ],
    "HX-1-2": [
      "HX-LAB-1.2",
      "HX-LAB-1.3"
    ],
    "HX-2-1": [
      "HX-LAB-2.1",
      "HX-LAB-2.2",
      "HX-LAB-2.3",
      "HX-LAB-2.4",
      "HX-LAB-2.5",
      "HX-LAB-2.6"
    ],
    "HX-2-2": [
      "HX-LAB-2.7",
      "HX-LAB-2.8",
      "HX-LAB-2.9"
    ],
    "HX-2-3": [
      "HX-LAB-1",
      "HX-LAB-2.10"
    ],
    "HX-3-1": [
      "HX-LAB-2",
      "HX-LAB-3.1",
      "HX-LAB-3.2",
      "HX-LAB-3.3",
      "HX-LAB-3.5b"
    ],
    "HX-3-2": [
      "HX-LAB-3.4",
      "HX-LAB-3.5"
    ],
    "HX-4-1": [
      "HX-LAB-4.1"
    ],
    "HX-4-2": [
      "HX-LAB-3"
    ],
    "SW-1-2": [
      "SW-01"
    ],
    "SW-2-1": [
      "SW-02"
    ],
    "SW-2-5": [
      "SW-03"
    ],
    "SW-2-2": [
      "SW-04"
    ],
    "SW-3-1": [
      "SW-05"
    ],
    "SW-3-2": [
      "SW-06"
    ],
    "SW-3-3": [
      "SW-07"
    ],
    "SW-4-1": [
      "SW-08"
    ],
    "SW-5-1": [
      "SW-09",
      "SW-37",
      "SW-38"
    ],
    "SW-5-3": [
      "SW-10"
    ],
    "SW-5-4": [
      "SW-11",
      "SW-39"
    ],
    "SW-6-1": [
      "SW-12"
    ]
  }
};
