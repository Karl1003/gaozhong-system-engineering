# P-213 运行卡落盘＋状态补丁草案｜英语 YY-0-2

- 依据：`回执/P-213/20261229-P213首棒-只读样板回执.md`（只读首棒回执）、`状态/P-213.json`（只读，2026-12-29 版）、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/YY-0-2-学习节运行卡.md`（草案 v0.1）。
- 落盘目标：新建 `回执/P-213/YY-0-2-学习节运行卡.md`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。
- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：
  1. `# 学习节运行卡（草案 v0.1）·` → `# 学习节运行卡 v1.0 ·`
  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）
  3. cardStatus 行：`| cardStatus | 草案 v0.1（待 P-213 下一棒确认并落回 `回执/P-213/`） |` → `| cardStatus | v1.0（已落回 回执/P-213/，待 P-210 验收） |`

## 1) 新建运行卡

===PATCH target=回执/P-213/YY-0-2-学习节运行卡.md mode=create===
---NEW
# 学习节运行卡 v1.0 · 英语 YY-0-2「Reading and Thinking」

- 交付性质：P-213 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/YY-0-2-学习节运行卡.md` 经 P-213 确认）；按 `盘点/项目体系/回执/P-210/边界与接口冻结.md` §4「学习节运行卡 v1」交付，待 P-210 验收。
- 对应首轮复核差异：A-01（六科 0/6 达到 §4 要求）
- 数据来源：`回执/P-213/20261229-P213首棒-只读样板回执.md`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 `待补`/`未提供`，不编造。

## 标识

| 字段 | 值 |
| --- | --- |
| schema | shouzhong/learning-run-card/v1 |
| subject | YY |
| sectionId | YY-0-2 |
| title | Reading and Thinking |
| book | 必修第一册（map.js subject.book）/ 英语·必修第一册（P-209 book） |
| unit | WELCOME UNIT（map.js 章节 id YY-C0） |
| runner | P-213 英语学习运行 |
| cardStatus | v1.0（已落回 回执/P-213/，待 P-210 验收） |

## nodes

| # | 节点（map.js `nodes[].k` 原文） |
| --- | --- |
| 1 | 语篇：First Impressions（Han Jing's World） |
| 2 | 话题：Describe your first senior high school day |
| 3 | 活动：Draw pictures to show Han Jing's feelings |
| 4 | 结构：按时间梳理 7:00 a.m. / 12:30 p.m. / 5:32 p.m. / 10:29 p.m. |
| 5 | 情绪词：happy, anxious, excited, annoyed, frightened |
| 6 | 词汇：senior high school, anxious, impression, concentrate on, experiment |
| 7 | 产出：描述自己的高中第一天 |

- 说明：共 7 个节点，照录 `应用/data/map.js`（章节 YY-C0 / 节 YY-0-2）；node-card 该节节点数 0。

## types

| typeId | name | active | needsRepair |
| --- | --- | --- | --- |
| 未定义（待补） | 待补 | 待补 | 待补 |

- 说明：`content/learning/types.json` 无 YY-0-2 题型定义（P-209 sectionStats.types.defined=false、count=0；gaps YY-0-2-G02）；本卡 `types=[]`，不编造题型；归 P-206 / P-402。question-map 该节 0 条。

## links

| # | targetType | targetId | params | status | owner | evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | lab | null | {} | 无配套 | P-205（判定）/ P-402 内容治理 / P-317 外部拓展与实验目录（如需新增） | content/learning/section-labs.json links 中无任何 YY-* secId（无 YY-0-2 条目）；应用/data/labs.js labs[] 前缀仅 HX/SW/WL（无 YY）；应用/zones/lab 无英语实验页 |
| 2 | model | null | {} | 无配套 | P-205（判定）/ P-303 图像数形 | 应用/zones/lab/plugin.json hashRoutes['模型演示.html'] 仅化学/生物/物理模型与元素周期表，无英语模型；lab-app.js models 无英语条目 |
| 3 | tool | null | {} | 无配套 | P-205（判定）/ P-303 图像数形 / P-301 工具布局 | content/indexes/tool-index.json 21 个工具无英语专用条目；应用/data/topic-tools.js 中 words/text 只在专题级挂 YY-T-YD（阅读理解专题）等，无节级边；panel-words.js 含英语查词模式（本地词库 moju-english-data.js 3846 词）但巧传成范 site/app.js 全站 URLSearchParams 仅 1 处（app.js:16166 返程条）→ words 不消费 ?q=；text 通用文本处理无英语内容 |
| 4 | resource | null | {} | 无配套 | P-402 内容治理 / P-205（判定） | 应用/data/resources.js 211 条资源按 sectionId 索引，无 sectionId=YY-0-2 的条目（YY 有资源覆盖的节含 YY-1-1…YY-5-7，不含 Welcome Unit）；resources 区无本节资源 |

- 说明：共 4 条＝可用 0/待修 0/待接 0/无配套 4，逐条照录 `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`（unitId=YY-0-2）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。

## evidence

| 字段 | 值 |
| --- | --- |
| objective.mode | none（question-map 该节 0 条，无可用客观题） |
| objective.sampleIds | []（九面样例题 QJ-YY-YD-002-01 位于隔离区未准入，不入 sampleIds） |
| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |

## gaps

| id | item | owner | impact | nextCheck |
| --- | --- | --- | --- | --- |
| MAP-01 | 英语无实验卡、无学科工具、无模型、无资源（全无配套） | P-402 内容治理 / P-303 图像数形 / P-301 工具布局 | YY-0-2 满足 unit 级「无配套」判定（可用=0 且 待修=0），P-302 显示「本节暂无配套工具/实验」 | words 支持 ?q= 或补 resources sectionId=YY-0-2 后复评 |
| YY-0-2-G01 | [no-question-map-entry] content/learning/question-map.json 的 bySection 无 YY-0-2，entries 命中 0 条 → 题目—节—题型挂接缺位。 | P-402 / P-401 / P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| YY-0-2-G02 | [no-types-definition] content/learning/types.json 无 YY-0-2 节（英语节无题型定义）。 | P-206 / P-402 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| YY-0-2-G03 | [candidate-in-quarantine] 样板题 QJ-YY-YD-002-01 仅见 content/quarantine/quiz/quiz.json（隔离区）；src 英语必修第一册 PDF p.10（Welcome Unit Reading and Thinking）；无 exam-chain intent/path/skill 记录。 | P-400（准入）/ P-206（考法结构化） | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |

- 说明：MAP-nn 取自 P-205 正式 v1.1 `gaps`（unitId=YY-0-2，1 条）；其余取自 P-209 `subjects[YY-0-2].gaps`（3 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。

## 运行路径

| 步骤 | 提供方 | 本样板是否已核 | 说明 |
| --- | --- | --- | --- |
| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | 阶段包 scope 仅 SX-4-4/WL-3-4，本节未入排程（P-208）；todayPlan 实跑未核 |
| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | `subject=YY` + `sectionId=YY-0-2`；map.js 节存在（英语/节-0-2-Reading and Thinking.md） |
| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：0 条；objective.mode=none |
| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |
| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |
| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |

## sourceRefs

- `盘点/项目体系/状态/P-213.json`｜项目状态与 lastReceipt
- `盘点/项目体系/回执/P-213/20261229-P213首棒-只读样板回执.md`｜P-213 首棒回执
- `盘点/项目体系/回执/P-210/边界与接口冻结.md`｜§4 运行卡 v1 字段（L52-L84）
- `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`｜links/gaps（unitId=YY-0-2）
- `盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`｜subjects[YY-0-2]（九面、sectionStats、gaps）
- `应用/data/map.js`｜节 YY-0-2（书/章/标题/nodes）
- `content/learning/question-map.json`｜secId=YY-0-2（0 条）
- `content/learning/section-labs.json`｜secId=YY-0-2（0 条）
- `content/learning/node-card.json`｜sections[YY-0-2]（节点数 0）
- `应用/data/resources.js`｜resources 链接目标实体
- `content/indexes/tool-index.json`｜tool 链接目标实体
- `应用/data/labs.js`｜实验卡实体（WL-06/HX-LAB/SW-01）
- `盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md`｜六科对账表（旧口径 50，待切 v1.1）
- `盘点/项目体系/回执/P-210/20261229-第二波四科学习节样板.md`｜四科共享样板（本卡补齐其缺的 §4 字段）

## 待补清单

| # | 字段 | 现状 | 归谁 | 解除条件 |
| --- | --- | --- | --- | --- |
| 1 | evidence.self | 未提供（本棒无自评证据） | P-213 | 下一棒运行卡如实填 self 字段；自评不计掌握 |
| 2 | 运行路径六步 | 均标「否（未实跑）」 | P-201/P-202/P-203/P-204/P-208 | 有实跑证据后逐步改「已核」并列证据 |
| 3 | gaps（P-209 来源行）impact/nextCheck | 待补（P-209 gaps 未给） | P-206/P-402/P-400（各 gap owner） | owner 回执后补两列 |
| 4 | types | 待补：types.json 无该节题型定义 | P-206 / P-402 | 题型定义入库后按 typeId 填 counts |
| 5 | 客观题/题型内容 | question-map 该节 0 条；隔离区样例题 QJ-YY-YD-002-01 未准入 | P-402 / P-401 / P-400 / P-206 | 补题并准入；隔离区题经 P-400 裁定 |
| 6 | cardStatus | 草案 v0.1，未落回正式回执目录 | P-213 | 确认后写入 `回执/P-213/`，符合冻结 §4 位置与 ≤3 主文件限制 |
===END===

## 2) 状态补丁｜状态/P-213.json

===PATCH target=状态/P-213.json mode=replace===
---OLD
  "nextAction": "首棒只读样板已交（回执/P-213/20261229-P213首棒-只读样板回执.md），校验 PASS；外部缺口待 P-402/P-401/P-205/P-208 等，暂无可做项。",
---NEW
  "nextAction": "首棒只读样板＋§4 运行卡已落（回执/P-213/YY-0-2-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、运行路径六步实跑、types 定义与客观题（P-206/P-402/P-401）、P-209 gap impact/nextCheck。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-213.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-213.json mode=replace===
---OLD
      "id": "P-213-E01",
      "name": "英语题型/词汇/阅读写作入口映射",
      "acceptance": "题型/词汇/阅读写作入口可见，不混进章节页脚",
      "status": "待启动"
---NEW
      "id": "P-213-E01",
      "name": "英语题型/词汇/阅读写作入口映射",
      "acceptance": "题型/词汇/阅读写作入口可见，不混进章节页脚",
      "status": "进行中"
===END===

===PATCH target=状态/P-213.json mode=replace===
---OLD
      "id": "P-213-E04",
      "name": "英语学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-213-E04",
      "name": "英语学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===

## 3) 验收

- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/P-213` → 该科 `PASS`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。
- `Get-Content 状态/P-213.json -Raw | ConvertFrom-Json | Out-Null`（或 node 读 JSON.parse）→ 解析成功，`workItems` 中 P-213-E01、P-213-E04 为「进行中」，nextAction 含 `YY-0-2-学习节运行卡.md`。
- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。