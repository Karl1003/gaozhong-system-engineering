# 内容源仓

- 定位：**唯一事实源**，不是 UI、不是生成物、不是索引副本。
- 口径：湖北武汉新高考全国卷；内容只做必修一／必修上；数学以人教 A 版（2019）必修第一册为准，B 版仅方法补充；语文必背 60 篇以 `../应用/contracts/curriculum-policy.json` 为单一源。
- 真值：以下计数只是速览，逐项比对以 `manifest.json` 的 `counts` 为准（`scripts/validate-content.mjs`）。

## 现行内容

| 内容 | 文件 | 计数 |
| --- | --- | ---: |
| 知识板块 | `knowledge/boards/<boardId>.json` | 43 |
| 板块内卡 / 总卡 | 同上 | 1,884（未归类 0） |
| 自产习题（隔离） | `quarantine/quiz/` | 1,123 题 + 99 条板块题组，活动区 0 |
| 元素周期表 | `knowledge/periodic-table.json` | 118 元素 |
| 术语 | `knowledge/terms.json` | 656 |
| 模型 | `knowledge/models.json` | 88 |
| 配图 | `knowledge/figures.json` | 214 |
| 法依程式表 | `build/tables.json` | 64 |
| 法依程式节 | `build/sections.json` | 52 + 速览 1 |
| 考试事实层 | `exam/format.json`、`exam/contrast.json`、`exam/tables.json` | 27 / 396 / 68（学科表 58），由 `scripts/extract-exam.mjs` 从 `料/` 抽取并带源哈希 |
| 专题 | `topics/SX/FX.json` | 1（数学·函数，11 格 / 10 filled） |
| 方法 | `methods/registry.json` | 18 |
| 工具注册表 | `toolbox/registry.json` | 17 |
| 学习记录 | `../工作台账/学习记录/记录.jsonl` | 0 条（浏览器不直接写，走 `study-backfill`） |

## 自产习题隔离（2026-12-17）

- `quarantine/quiz/quiz.json`（1,123 题）与 `quarantine/quiz/deepen-KK.v1.json`（99 条）自 `knowledge/` 与 `子台数据/` 迁入；`summary.json` 记分科／题型／层级统计，`README.md` 写使用边界。
- 活动区不再有题库：不构建、不判分、不推荐、不进搜索、不进进度；`#practice` 只显示隔离说明与正式练习去向。
- 可用于其他方面参考的信息（分科覆盖度、题型/层级分布、缺口线索）只从 `summary.json` 与隔离文件人工查阅；**不得作为练习、押题、答案依据或推荐来源**。
- 正式练习以教材习题、学校试卷与历年真题为准；`料/题库/2026湖北新高考I卷-A级打印版/` 为线下核对资料。

## 目录

```text
content/
├── manifest.json                 # 计数、隔离统计、板块 hash、状态
├── schemas/                      # content / topic / exam-chain 契约
├── boundaries/registry.json      # 三位边界：owner、inventory、未决项
├── knowledge/
│   ├── boards/<boardId>.json     # 43 个板块，一板块一文件
│   ├── unassigned.json           # 未归类卡（现为 0，不静默丢卡）
│   ├── terms.json / models.json / periodic-table.json / figures.json
│   ├── card-index.json / card-brief.json / map.json
│   └── logic-methods.json / logic-chain.json
├── exam/                         # 考试事实层：format / contrast / tables / skills / paths / intents
├── textbook/                     # 教材结构投影（与 policy 口径对齐）
├── topics/SX/FX.json             # 专题源：只存结构／引用／缺口，不抄正文
├── quarantine/quiz/              # 自产题隔离区（只读参考，不参与构建）
├── build/                        # 法依程式 64 表全文与 52 节
├── methods/registry.json
├── toolbox/registry.json
├── indexes/                      # 由源仓生成的索引（board/tool/build/board-chapters 等）
├── scripts/
│   ├── build-indexes.mjs
│   ├── extract-knowledge.mjs / extract-build.mjs / extract-exam.mjs
│   ├── validate-content.mjs / validate-indexes.mjs / audit-data.mjs
│   └── 历史抽取与一次性修卡脚本（保留作溯源，不作日常入口）
└── reports/                      # 校验、审计与历史探针输出（只作证据）
```

## 规则

1. **源仓之外不手改生成物**。改内容改 `content/`，改教材/范围口径改 `../应用/contracts/curriculum-policy.json`（过 `check-policy`），改资料先改 `料/` 后跑 `extract-exam.mjs`，随后构建。
2. **ID 永不复用**。显示名可改，`id` 不改，路由只认 `id`。
3. **正文与来源分离**。`card.prov` 记来源状态；无来源可标 `active-with-debt`，不得标 `verified`。
4. **不写死计数**。数字以 `manifest.json`、`../应用/status.json` 为准；`check-numbers` 校验前端不写死。
5. **自产题不回流**。隔离区文件不得被构建脚本、页面模块、专题引用或导出器读取；`validate-content` 守活动区 `quiz: 0`，`check-budget` 守首屏无题与无 `quiz-bank` 生成物。
6. **缺口写待补，不造内容**。专题与考试栏的待核/待补项如实登记；空样本不编数（`记录.jsonl` 当前 0 条）。

## 校验命令（工作目录 `学业工作台/`）

```powershell
node content\scripts\validate-content.mjs   # 计数、ID 唯一、板块 hash、活动区无题、隔离件在位
node content\scripts\audit-data.mjs         # 数据体检：同名/重复/过期分类/隔离残片
```