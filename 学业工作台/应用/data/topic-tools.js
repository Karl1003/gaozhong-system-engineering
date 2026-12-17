/* 自动生成，勿手改：scripts/build-topics.mjs · 源 content/topics + content/indexes/tool-index.json */
window.WB_TOPIC_TOOLS = {
  "schemaVersion": 1,
  "kind": "topic-tools",
  "generatedFrom": "content/topics + content/indexes/tool-index.json",
  "tools": {
    "calc": {
      "id": "calc",
      "title": "计算器",
      "group": "calculation",
      "edges": [
        {
          "topicId": "SX-T-FX",
          "subject": "SX",
          "topicTitle": "函数专题",
          "mode": "试算",
          "why": "函数值、区间端点与参数试算",
          "at": [
            {
              "id": "SX-T-FX-D01",
              "label": "定义域",
              "kind": "维度"
            },
            {
              "id": "SX-T-FX-D02",
              "label": "值域",
              "kind": "维度"
            },
            {
              "id": "SX-T-FX-D07",
              "label": "最值",
              "kind": "维度"
            }
          ]
        }
      ]
    },
    "formula": {
      "id": "formula",
      "title": "公式库",
      "group": "calculation",
      "edges": [
        {
          "topicId": "SX-T-FX",
          "subject": "SX",
          "topicTitle": "函数专题",
          "mode": "变形",
          "why": "指对幂恒等变形与比较大小",
          "at": [
            {
              "id": "SX-T-FX-E04",
              "label": "幂函数",
              "kind": "对象"
            },
            {
              "id": "SX-T-FX-E05",
              "label": "指数函数",
              "kind": "对象"
            },
            {
              "id": "SX-T-FX-E06",
              "label": "对数函数",
              "kind": "对象"
            },
            {
              "id": "SX-T-FX-C03",
              "label": "多函数结合（比较大小/方程根/恒成立）",
              "kind": "综合"
            }
          ]
        }
      ]
    },
    "graph": {
      "id": "graph",
      "title": "图像模型",
      "group": "calculation",
      "edges": [
        {
          "topicId": "SX-T-FX",
          "subject": "SX",
          "topicTitle": "函数专题",
          "mode": "看图",
          "why": "画函数图象，看单调、奇偶、零点与图象变换",
          "at": [
            {
              "id": "SX-T-FX-D03",
              "label": "单调性",
              "kind": "维度"
            },
            {
              "id": "SX-T-FX-D04",
              "label": "奇偶性",
              "kind": "维度"
            },
            {
              "id": "SX-T-FX-D08",
              "label": "零点",
              "kind": "维度"
            },
            {
              "id": "SX-T-FX-D09",
              "label": "图象特征（渐近线/定点）",
              "kind": "维度"
            },
            {
              "id": "SX-T-FX-C01",
              "label": "图象变换（平移/伸缩/对称/翻折）",
              "kind": "综合"
            }
          ]
        }
      ]
    },
    "solve": {
      "id": "solve",
      "title": "解题台",
      "group": "learning",
      "edges": [
        {
          "topicId": "SX-T-FX",
          "subject": "SX",
          "topicTitle": "函数专题",
          "mode": "解题",
          "why": "解答题步骤草稿与思路核对",
          "at": [
            {
              "id": "SX-T-FX-Q01",
              "label": "单函数题",
              "kind": "应试"
            },
            {
              "id": "SX-T-FX-Q02",
              "label": "复合函数题",
              "kind": "应试"
            },
            {
              "id": "SX-T-FX-Q03",
              "label": "多函数结合题",
              "kind": "应试"
            },
            {
              "id": "SX-T-FX-M01",
              "label": "构造函数",
              "kind": "方法"
            },
            {
              "id": "SX-T-FX-M02",
              "label": "换元",
              "kind": "方法"
            },
            {
              "id": "SX-T-FX-M05",
              "label": "分类讨论",
              "kind": "方法"
            }
          ]
        }
      ]
    }
  },
  "needs": [
    {
      "topicId": "SX-T-FX",
      "subject": "SX",
      "topicTitle": "函数专题",
      "at": "SX-T-FX-D05",
      "label": "对称性",
      "kind": "维度",
      "why": "对称性暂无承接工具，可扩展 graph 或另立工具边"
    },
    {
      "topicId": "SX-T-FX",
      "subject": "SX",
      "topicTitle": "函数专题",
      "at": "SX-T-FX-D06",
      "label": "周期性",
      "kind": "维度",
      "why": "周期性暂无承接工具，可扩展 graph 或另立工具边"
    },
    {
      "topicId": "SX-T-FX",
      "subject": "SX",
      "topicTitle": "函数专题",
      "at": "SX-T-FX-M09",
      "label": "迭代（递推与周期）",
      "kind": "方法",
      "why": "迭代（递推与周期）暂无承接工具，可扩展 graph 或另立工具边"
    }
  ],
  "stats": {
    "toolsWithEdges": 4,
    "toolEdges": 4,
    "toolNeeds": 3
  }
};
