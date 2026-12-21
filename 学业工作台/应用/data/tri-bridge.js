/* 自动生成，勿手改：scripts/build-tri-bridge.mjs · 源 contracts/tri-bridge.json 与各区唯一源 */
window.WB_TRI_BRIDGE = {
  "schemaVersion": 1,
  "kind": "tri-bridge",
  "generatedFrom": "contracts/tri-bridge.json + content/ + config/ + 工作台账/",
  "sources": [
    "content/manifest.json",
    "content/indexes/tool-index.json",
    "应用/status.json",
    "应用/data/topic-index.js",
    "应用/data/topic-tools.js",
    "应用/config/skills.json",
    "应用/config/workflows.json",
    "应用/contracts/gate-catalog.json",
    "工作台账/未完成.md",
    "工作台账/工作流运行.jsonl",
    "工作台账/学习记录/记录.jsonl"
  ],
  "bridges": [
    {
      "id": "knowledge-tool",
      "name": "知识-工具桥",
      "from": "knowledge",
      "to": "toolbox",
      "carrier": [
        "content/topics/**/toolEdges",
        "content/topics/**/gap"
      ],
      "projection": "应用/data/topic-tools.js",
      "gate": [
        "check-topics",
        "check-refs",
        "check-generated"
      ],
      "rule": "tool id 必须在 tool-index.json；at 必须指向本专题内 id；工具产出只作候选稿落收件箱，不直改 content",
      "metrics": [
        {
          "label": "专题",
          "value": 20
        },
        {
          "label": "专题格",
          "value": 507
        },
        {
          "label": "有卡题的格",
          "value": 507
        },
        {
          "label": "结构缺口",
          "value": 693
        },
        {
          "label": "工具边",
          "value": 66
        },
        {
          "label": "待补工具",
          "value": 5
        }
      ]
    },
    {
      "id": "tool-knowledge",
      "name": "知识-工具桥（反向）",
      "from": "toolbox",
      "to": "knowledge",
      "carrier": [
        "应用/data/topic-tools.js",
        "content/indexes/tool-index.json"
      ],
      "projection": "应用/data/topic-tools.js",
      "gate": [
        "check-refs",
        "check-generated"
      ],
      "rule": "工具卡只读反向索引显示「用于哪些专题格」；候选稿经内容线/主线审后并入 content",
      "metrics": [
        {
          "label": "工具",
          "value": 21
        },
        {
          "label": "已挂专题的工具",
          "value": 14
        },
        {
          "label": "显式工具边",
          "value": 66
        }
      ]
    },
    {
      "id": "knowledge-governance",
      "name": "知识-治理桥",
      "from": "knowledge",
      "to": "governance",
      "carrier": [
        "content/",
        "应用/data/build-report.json",
        "应用/data/status.json",
        "工作台账/学习记录/记录.jsonl"
      ],
      "projection": "应用/data/tri-bridge.js",
      "gate": [
        "validate-content",
        "check-topics",
        "check-state"
      ],
      "rule": "浏览器不直写台账；学习记录只经 append-note.mjs / study-backfill 写入；空样本写 n/a 不造数",
      "metrics": [
        {
          "label": "板块",
          "value": 43
        },
        {
          "label": "知识卡",
          "value": 1884
        },
        {
          "label": "隔离题",
          "value": 1123
        },
        {
          "label": "学习记录",
          "value": 0
        },
        {
          "label": "v2 记录",
          "value": 0
        },
        {
          "label": "结构缺口",
          "value": 693
        }
      ]
    },
    {
      "id": "governance-knowledge",
      "name": "知识-治理桥（反向）",
      "from": "governance",
      "to": "knowledge",
      "carrier": [
        "应用/contracts/curriculum-policy.json",
        "学业工作台/法",
        "本地AGENTS/现在.md",
        "工作台账/未完成.md"
      ],
      "projection": "应用/data/tri-bridge.js",
      "gate": [
        "check-policy",
        "validate-content"
      ],
      "rule": "范围与口径只认单一源；缺口任务单与优先级回给内容线/题库线/资源线",
      "metrics": [
        {
          "label": "未完成",
          "value": 46
        },
        {
          "label": "已关闭",
          "value": 19
        },
        {
          "label": "专题",
          "value": 20
        },
        {
          "label": "教材口径",
          "value": "湖北省武汉市"
        },
        {
          "label": "数学主教材",
          "value": "人教A版（2019）"
        }
      ]
    },
    {
      "id": "tool-governance",
      "name": "工具-治理桥",
      "from": "toolbox",
      "to": "governance",
      "carrier": [
        "content/indexes/tool-index.json",
        "应用/config/skills.json",
        "工作台账/工作流运行.jsonl"
      ],
      "projection": "应用/data/tri-bridge.js",
      "gate": [
        "check-refs",
        "check-generated"
      ],
      "rule": "工作流运行记录只追加；外包与子线交付登记进台账，不改产品",
      "metrics": [
        {
          "label": "工具",
          "value": 21
        },
        {
          "label": "能力",
          "value": 36
        },
        {
          "label": "工作流",
          "value": 15
        },
        {
          "label": "运行记录",
          "value": 33
        },
        {
          "label": "失败运行",
          "value": 4
        }
      ]
    },
    {
      "id": "governance-tool",
      "name": "工具-治理桥（反向）",
      "from": "governance",
      "to": "toolbox",
      "carrier": [
        "应用/config/workflows.json",
        "本地AGENTS/.skills/workbench-evolve",
        "本地AGENTS/.skills/principle-*"
      ],
      "projection": "应用/data/tri-bridge.js",
      "gate": [
        "check-engineering-contract",
        "check-generated"
      ],
      "rule": "工作流 = 有序 skill 链，step 只引用 skills.json id；自进化走「信号→提案→主线拍板→改→闸门→记录」，不自动改产品",
      "metrics": [
        {
          "label": "闸门",
          "value": 22
        },
        {
          "label": "工作流",
          "value": 15
        },
        {
          "label": "能力",
          "value": 36
        }
      ]
    }
  ],
  "projections": {
    "knowledge": {
      "boards": 43,
      "cardsInBoards": 1868,
      "cardsTotal": 1884,
      "quiz": 1332,
      "quizQuarantined": 1123,
      "topics": 20,
      "topicCells": 507,
      "topicFilledCells": 507,
      "topicGaps": 693
    },
    "toolbox": {
      "tools": 21,
      "toolsWithTopicEdges": 14,
      "topicEdges": 66,
      "topicNeeds": 5,
      "skills": 36,
      "workflows": 15
    },
    "governance": {
      "gates": 22,
      "openTasks": 46,
      "closedTasks": 19,
      "workflowRuns": 33,
      "workflowFailed": 4,
      "records": 0,
      "recordV2": 0
    }
  },
  "humanSystem": {
    "records": {
      "count": 0,
      "v2": 0,
      "empty": true,
      "firstDate": null,
      "lastDate": null,
      "subjects": []
    },
    "workflow": {
      "count": 33,
      "ok": 29,
      "failed": 4,
      "lastAt": "2026-12-21T10:27:03.703Z",
      "lastOk": true
    },
    "tasks": {
      "open": 46,
      "closed": 19
    }
  },
  "gaps": {
    "toolNeeds": [
      {
        "topicId": "HX-T-JG",
        "subject": "HX",
        "topicTitle": "结构化学专题",
        "label": "周期表位置",
        "kind": "维度",
        "why": "周期表位置暂无承接工具，可扩展 graph 或另立工具边"
      },
      {
        "topicId": "SX-T-FX",
        "subject": "SX",
        "topicTitle": "函数专题",
        "label": "周期性",
        "kind": "维度",
        "why": "周期性暂无承接工具，可扩展 graph 或另立工具边"
      },
      {
        "topicId": "SX-T-SJ",
        "subject": "SX",
        "topicTitle": "三角函数与解三角形专题",
        "label": "恒等变换与给值求值",
        "kind": "综合",
        "why": "恒等变换与给值求值暂无承接工具，可扩展 graph 或另立工具边"
      },
      {
        "topicId": "SX-T-SJ",
        "subject": "SX",
        "topicTitle": "三角函数与解三角形专题",
        "label": "单位圆与图象法",
        "kind": "方法",
        "why": "单位圆与图象法暂无承接工具，可扩展 graph 或另立工具边"
      },
      {
        "topicId": "YW-T-YU",
        "subject": "YW",
        "topicTitle": "语言文字运用专题",
        "label": "修辞句式变换",
        "kind": "方法",
        "why": "修辞句式变换暂无承接工具，可扩展 graph 或另立工具边"
      }
    ],
    "note": "空样本保持 null/0；不把估算写成事实。"
  }
};
