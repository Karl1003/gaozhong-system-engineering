/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics/YW */
window.WB_TOPICS = window.WB_TOPICS || {};
window.WB_TOPICS["YW"] = {
  "schemaVersion": 2,
  "subject": "YW",
  "name": "语文",
  "topics": [
    {
      "schemaVersion": 2,
      "kind": "topic",
      "id": "YW-T-WY",
      "subject": "YW",
      "title": "文言文阅读专题",
      "archetype": "text-item",
      "face": "term-text",
      "volume": "必修上",
      "boardIds": [
        "YW-B03"
      ],
      "chapterIds": [],
      "status": "active",
      "note": "2026-12-17 分线设计（第六批样板）：模板 D 语篇-题型；面/注/深三层；face=term-text；只引用 content 既有语文卡与 yw-m-* 方法 id；隔离题库不挂题。",
      "summary": "文言文 = 考点 × 文本证据：实词、虚词、词类活用、句式与断句、翻译、概括分析六项；每项守「原文依据 → 译法/判断 → 答题步骤」三层。",
      "chain": [
        "通读圈出人名、官职与事件",
        "遇生词回语境推断（实词多义·活用）",
        "按语法切分断句（主谓宾·虚词标志）",
        "逐句落实翻译（留删换调补）",
        "回原文核对概括分析选项"
      ],
      "dimensions": [
        {
          "id": "YW-T-WY-D01",
          "term": "文言实词",
          "sym": "一词多义 · 古今异义 · 通假",
          "gloss": "靠语境定词义，不靠死背词典义项",
          "deep": {
            "algebra": [
              "语境推断：看搭配、看句意、看词性"
            ],
            "graph": [
              "词义示意图：本义→引申义"
            ],
            "pitfalls": [
              "以今义解古义",
              "忽略通假字与词类活用"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-01"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:通假字专条",
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-D02",
          "term": "文言虚词",
          "sym": "之 · 其 · 以 · 于 · 而",
          "gloss": "按位置与前后词性判断用法与意义",
          "deep": {
            "algebra": [
              "常见 18 个虚词按用法归类；结合句子成分判断"
            ],
            "graph": [
              "虚词用法对照表（本项适合表格）"
            ],
            "pitfalls": [
              "只记义项不看词性",
              "把代词“之”当助词"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-02"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:虚词用法专条",
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-D03",
          "term": "词类活用",
          "sym": "名作动 · 使动 · 意动",
          "gloss": "看位置与搭配判断是否活用，再按活用义翻译",
          "deep": {
            "algebra": [
              "名词/形容词处在谓语位置多为活用；使动“使…”、意动“认为…”"
            ],
            "graph": [
              "词性变化示意"
            ],
            "pitfalls": [
              "把活用与一词多义混为一谈",
              "翻译不体现使动/意动"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-03"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-D04",
          "term": "句式与断句",
          "sym": "判断 · 被动 · 倒装",
          "gloss": "先找主谓宾与虚词标志，再按语法切分",
          "deep": {
            "algebra": [
              "判断句、被动句、宾语前置、状语后置、定语后置标志"
            ],
            "graph": [
              "句式成分标注"
            ],
            "pitfalls": [
              "凭语感断句不看语法",
              "倒装句翻译不调语序"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-04"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:文言句式专条",
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-D05",
          "term": "句子翻译",
          "sym": "留 · 删 · 换 · 调 · 补",
          "gloss": "人名地名保留、虚词删去、古今换词、倒装调序、省略补出",
          "deep": {
            "algebra": [
              "逐词落实，关键得分点是实词、活用、句式"
            ],
            "graph": [
              "原句与译句对照标注"
            ],
            "pitfalls": [
              "意译漏关键词",
              "省略成分不补全"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-05"
            ],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-D06",
          "term": "概括分析",
          "sym": "事件 · 性格 · 观点",
          "gloss": "回到原文逐句核对选项，抓错点（时间/人物/因果）",
          "deep": {
            "algebra": [
              "时间、人物、因果、程度四类设错点逐项比对"
            ],
            "graph": [
              "事件时间轴对照选项"
            ],
            "pitfalls": [
              "凭印象选而不回原文",
              "忽略张冠李戴与无中生有"
            ]
          },
          "level": "minor",
          "refs": {
            "cards": [],
            "quiz": [],
            "methods": []
          },
          "gap": [
            "card:文言概括分析",
            "quiz"
          ]
        }
      ],
      "entities": [],
      "combos": [
        {
          "id": "YW-T-WY-C01",
          "term": "史传类文言阅读",
          "kind": "综合",
          "sym": "传主 · 事件 · 评价",
          "gloss": "人物传记：按时间线梳理官职变化与事件",
          "deep": {
            "algebra": [
              "圈人名、官职、时间、事件",
              "判断人物性格与作者态度从原文找依据"
            ],
            "graph": [
              "事件时间轴"
            ],
            "pitfalls": [
              "混淆多个人物",
              "把作者观点与传主观点混用"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:史传类文言阅读",
            "quiz",
            "figure"
          ]
        },
        {
          "id": "YW-T-WY-C02",
          "term": "议论/游记类文言",
          "kind": "综合",
          "sym": "观点 · 论据 · 情景",
          "gloss": "抓论点与论据关系；游记抓景物、情感与主旨",
          "deep": {
            "algebra": [
              "找出中心句与论证方法",
              "景物描写对应情感变化"
            ],
            "graph": [
              "论点-论据结构图"
            ],
            "pitfalls": [
              "把最后一段当唯一主旨",
              "忽略作者身份与写作背景"
            ]
          },
          "level": "minor",
          "refs": {
            "cards": [],
            "quiz": [],
            "figures": []
          },
          "gap": [
            "card:议论/游记类文言",
            "quiz"
          ]
        }
      ],
      "exam": [
        {
          "id": "YW-T-WY-Q01",
          "term": "文言断句题",
          "form": "选择/填空",
          "gloss": "找主谓宾、虚词标志、句间对称，再切分核对",
          "deep": {
            "steps": [
              "通读知大意",
              "找主谓宾与虚词标志",
              "按语法切分并核对选项"
            ],
            "algebra": [
              "语法切分法"
            ],
            "graph": [
              "原句断句标注"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-04"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-Q02",
          "term": "实词虚词题",
          "form": "选择",
          "gloss": "代入语境检验，排除不合句意的义项",
          "deep": {
            "steps": [
              "看位置与词性",
              "结合上下文代入",
              "排除法核对选项"
            ],
            "algebra": [
              "语境推断与用法归类"
            ],
            "graph": [
              "虚词用法表"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-01",
              "YW-B03-02",
              "YW-B03-03"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-Q03",
          "term": "文言翻译题",
          "form": "解答",
          "gloss": "逐词落实，关键得分点（实词、活用、句式）翻译到位",
          "deep": {
            "steps": [
              "圈关键词",
              "留删换调补",
              "连成通顺句子",
              "对照原文检查"
            ],
            "algebra": [
              "五字法：留删换调补"
            ],
            "graph": [
              "逐词对照标注"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-05",
              "YW-B03-03",
              "YW-B03-04"
            ],
            "quiz": []
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-Q04",
          "term": "概括分析题",
          "form": "选择",
          "gloss": "回原文逐句核对选项，找时间/人物/因果错点",
          "deep": {
            "steps": [
              "读选项",
              "回原文定位",
              "逐句比对找错点"
            ],
            "algebra": [
              "时间、人物、因果、程度四类设错点"
            ],
            "graph": [
              "事件时间轴"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-01"
            ],
            "quiz": []
          },
          "gap": [
            "card:文言概括分析",
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-Q05",
          "term": "文言综合阅读",
          "form": "解答",
          "gloss": "实词、虚词、断句、翻译、概括在一篇内综合运用",
          "deep": {
            "steps": [
              "先通读抓大意",
              "再逐题回文定位",
              "翻译先圈得分点",
              "概括逐句核对"
            ],
            "algebra": [
              "综合阅读流程"
            ],
            "graph": [
              "文本结构图"
            ]
          },
          "level": "core",
          "refs": {
            "cards": [
              "YW-B03-01",
              "YW-B03-02",
              "YW-B03-03",
              "YW-B03-04",
              "YW-B03-05"
            ],
            "quiz": []
          },
          "gap": [
            "card:教材文言篇目",
            "quiz",
            "figure"
          ]
        }
      ],
      "methods": [
        {
          "id": "YW-T-WY-M01",
          "term": "文言断句的语法切分",
          "gloss": "先找主谓宾，再看虚词与对偶标志断句",
          "steps": [
            "找谓语动词",
            "找主语与宾语",
            "看虚词与对称",
            "切分核对"
          ],
          "refs": {
            "cards": [
              "YW-B03-04"
            ],
            "quiz": [],
            "method": "yw-m-01"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-M02",
          "term": "文言实词的语境推断",
          "gloss": "看搭配、看句意、看词性推词义",
          "steps": [
            "看前后搭配",
            "代入句意",
            "判词性与活用",
            "回文核对"
          ],
          "refs": {
            "cards": [
              "YW-B03-01",
              "YW-B03-03"
            ],
            "quiz": [],
            "method": "yw-m-05"
          },
          "gap": [
            "quiz"
          ]
        },
        {
          "id": "YW-T-WY-M03",
          "term": "翻译留删换调补",
          "gloss": "五字法处理文言句子翻译",
          "steps": [
            "留人名地名",
            "删虚词",
            "换古今词",
            "调倒装补省略"
          ],
          "refs": {
            "cards": [
              "YW-B03-05"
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
          "id": "YW-T-WY-M04",
          "term": "虚词用法归类",
          "gloss": "按位置与词性判断虚词用法",
          "steps": [
            "看位置",
            "判词性",
            "比义项",
            "代入验证"
          ],
          "refs": {
            "cards": [
              "YW-B03-02"
            ],
            "quiz": [],
            "method": null
          },
          "gap": [
            "methodRef",
            "quiz"
          ]
        }
      ],
      "toolEdges": [
        {
          "tool": "solve",
          "mode": "解题",
          "why": "文言翻译与概括题步骤草稿",
          "at": [
            "YW-T-WY-Q03",
            "YW-T-WY-Q04",
            "YW-T-WY-M03"
          ]
        },
        {
          "tool": "words",
          "mode": "试算",
          "why": "实词虚词词义与用法核对",
          "at": [
            "YW-T-WY-D01",
            "YW-T-WY-D02",
            "YW-T-WY-Q02",
            "YW-T-WY-M02"
          ]
        }
      ],
      "revision": 1,
      "updated": "2026-12-17",
      "openSlots": [
        {
          "id": "YW-T-WY-S01",
          "kind": "card",
          "name": "通假字专条",
          "at": [
            "YW-T-WY-D01"
          ],
          "status": "open",
          "accept": "补常见通假字整理卡"
        },
        {
          "id": "YW-T-WY-S02",
          "kind": "card",
          "name": "虚词用法专条",
          "at": [
            "YW-T-WY-D02"
          ],
          "status": "open",
          "accept": "补 18 个常见虚词用法卡"
        },
        {
          "id": "YW-T-WY-S03",
          "kind": "card",
          "name": "文言句式专条",
          "at": [
            "YW-T-WY-D04"
          ],
          "status": "open",
          "accept": "补判断/被动/倒装句式卡"
        },
        {
          "id": "YW-T-WY-S04",
          "kind": "card",
          "name": "文言概括分析",
          "at": [
            "YW-T-WY-Q04"
          ],
          "status": "open",
          "accept": "补设错点与回原文核对卡"
        }
      ]
    }
  ]
};
