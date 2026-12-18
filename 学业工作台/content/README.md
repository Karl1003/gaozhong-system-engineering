# 内容源仓

- 定位：**唯一事实源**，不是 UI、不是生成物、不是索引副本。
- 口径：湖北武汉新高考全国卷；内容只做必修一／必修上；数学以人教 A 版（2019）必修第一册为准，B 版仅方法补充；语文必背 60 篇以 `../应用/contracts/curriculum-policy.json` 为单一源。
- 真值：以下计数只是速览，逐项比对以 `manifest.json` 的 `counts` 为准（`scripts/validate-content.mjs`）。

## 现行内容

| 内容 | 文件 | 计数 |
| --- | --- | ---: |
| 知识板块 | `knowledge/boards/<boardId>.json` | 43 |
| 板块内卡 / 总卡 | 同上 | 1,884（未归类 0） |
| 真实题库 | `quiz/manifest.json` + `quiz/banks/*.json` | 1,327 题（2026 湖北高考 163 / 思想方法导引例题 919 / 教材原题 245；14 分片） |
| 自产习题（隔离） | `quarantine/quiz/` | 1,123 题 + 99 条板块题组，不读取、不回流 |
| 元素周期表 | `knowledge/periodic-table.json` | 118 元素 |
| 术语 | `knowledge/terms.json` | 656 |
| 模型 | `knowledge/models.json` | 88 |
| 配图 | `knowledge/figures.json` | 214 |
| 法依程式表 | `build/tables.json` | 64 |
| 法依程式节 | `build/sections.json` | 52 + 速览 1 |
| 考试事实层 | `exam/format.json`、`exam/contrast.json`、`exam/tables.json` | 27 / 396 / 68（学科表 58），由 `scripts/extract-exam.mjs` 从 `料/` 抽取并带源哈希 |
| 专题 | `topics/<学科>/*.json` | 7 个 active 专题（6 科），schema v2 |
| 方法 | `methods/registry.json` | 18 |
| 工具注册表 | `toolbox/registry.json` | 17 |
| 学习记录 | `../工作台账/学习记录/记录.jsonl` | 0 条（浏览器不直接写，走 `study-backfill`） |

## 题库：真实题源与自产题隔离（2026-12-18）

- **真实题库** `quiz/manifest.json` + `quiz/banks/*.json`：由 `scripts/extract-quiz.mjs` 从 2026 湖北高考（163）、思想方法导引例题（919）、必修一/必修上教材原题（245）抽取，共 1,327 题 / 14 分片；`validate-content.mjs` 校验 schema、分片存在与题数、ID 唯一、字段完整、选择题选项与答案、高考题必须带答案与解析、OCR 题源 `ocr:true`。
- **自产题隔离** `quarantine/quiz/`：原 `quiz.json`（1,123 题）与 `deepen-KK.v1.json`（99 条板块题组）只作统计参考与边界留档，不读取、不构建、不判分、不推荐、不进搜索/进度/导出，不得回流活动区；`summary.json` 与 `README.md` 记统计与边界。
- **练习**：应用侧 `build-quiz.mjs` 投影为 `data/quiz-index.js` + `data/quiz/*.js` 按需加载，`#practice` 真实题库视图；`料/题库/2026湖北新高考I卷-A级打印版/` 为线下核对资料。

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
├── topics/                       # 专题源（6 科 7 专题）：只存结构／引用／缺口，不抄正文
├── quiz/                         # 真实题库源：manifest + banks/*.json（14 分片）
├── quarantine/quiz/              # 自产题隔离区（只读参考，不参与构建、不回流）
├── build/                        # 法依程式 64 表全文与 52 节
├── methods/registry.json
├── toolbox/registry.json
├── indexes/                      # 由源仓生成的索引（board/tool/build/board-chapters 等）
├── scripts/
│   ├── build-indexes.mjs
│   ├── extract-knowledge.mjs / extract-build.mjs / extract-exam.mjs / extract-quiz.mjs
│   ├── validate-content.mjs / validate-indexes.mjs / audit-data.mjs
│   └── 历史抽取与一次性修卡脚本（保留作溯源，不作日常入口）
└── reports/                      # 校验、审计与历史探针输出（只作证据）
```

## 规则

1. **源仓之外不手改生成物**。改内容改 `content/`，改教材/范围口径改 `../应用/contracts/curriculum-policy.json`（过 `check-policy`），改资料先改 `料/` 后跑 `extract-exam.mjs`，随后构建。
2. **ID 永不复用**。显示名可改，`id` 不改，路由只认 `id`。
3. **正文与来源分离**。`card.prov` 记来源状态；无来源可标 `active-with-debt`，不得标 `verified`。
4. **不写死计数**。数字以 `manifest.json`、`../应用/status.json` 为准；`check-numbers` 校验前端不写死。
5. **自产题不回流**。隔离区文件不得被构建脚本、页面模块、专题引用或导出器读取；活动区题目只从 `content/quiz/` 真实题库构建，`validate-content` 校验真实题库契约并确认隔离件在位，`check-budget` 守首屏只放清单、无旧 `quiz-bank*` 生成物。
6. **缺口写待补，不造内容**。专题与考试栏的待核/待补项如实登记；空样本不编数（`记录.jsonl` 当前 0 条）。

## 校验命令（工作目录 `学业工作台/`）

```powershell
node content\scripts\validate-content.mjs   # 计数、ID 唯一、板块 hash、真实题库契约、隔离件在位
node content\scripts\audit-data.mjs         # 数据体检：同名/重复/过期分类/隔离残片
```