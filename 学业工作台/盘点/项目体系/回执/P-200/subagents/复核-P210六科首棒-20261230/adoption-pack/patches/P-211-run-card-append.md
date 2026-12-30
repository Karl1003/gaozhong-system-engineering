# P-211 运行卡落盘＋状态补丁草案｜语文 YW-1-1

- 依据：`回执/P-211/20261229-P211首棒-只读样板回执.md`（只读首棒回执）、`状态/P-211.json`（只读，2026-12-29 版）、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/YW-1-1-学习节运行卡.md`（草案 v0.1）。
- 落盘目标：新建 `回执/P-211/YW-1-1-学习节运行卡.md`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。
- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：
  1. `# 学习节运行卡（草案 v0.1）·` → `# 学习节运行卡 v1.0 ·`
  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）
  3. cardStatus 行：`| cardStatus | 草案 v0.1（待 P-211 下一棒确认并落回 `回执/P-211/`） |` → `| cardStatus | v1.0（已落回 回执/P-211/，待 P-210 验收） |`

## 1) 新建运行卡

===PATCH target=回执/P-211/YW-1-1-学习节运行卡.md mode=create===
---NEW
# 学习节运行卡 v1.0 · 语文 YW-1-1「沁园春·长沙」

- 交付性质：P-211 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/YW-1-1-学习节运行卡.md` 经 P-211 确认）；按 `盘点/项目体系/回执/P-210/边界与接口冻结.md` §4「学习节运行卡 v1」交付，待 P-210 验收。
- 对应首轮复核差异：A-01（六科 0/6 达到 §4 要求）
- 数据来源：`回执/P-211/20261229-P211首棒-只读样板回执.md`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 `待补`/`未提供`，不编造。

## 标识

| 字段 | 值 |
| --- | --- |
| schema | shouzhong/learning-run-card/v1 |
| subject | YW |
| sectionId | YW-1-1 |
| title | 沁园春·长沙 |
| book | 必修上册（map.js subject.book）/ 语文·必修上册（P-209 book） |
| unit | 第一单元（map.js 章节 id YW-C1） |
| runner | P-211 语文学习运行 |
| cardStatus | v1.0（已落回 回执/P-211/，待 P-210 验收） |

## nodes

| # | 节点（map.js `nodes[].k` 原文） |
| --- | --- |
| 1 | 湘江秋景触发青春抱负与革命豪情 |
| 2 | 借景抒情、动静结合、意象铺排、设问言志 |
| 3 | 上阕“看”字领起的写景层次（远近、俯仰、动静） |
| 4 | 下阕“同学少年”形象与“谁主沉浮”的设问作用 |
| 5 | 默写易错字：橘、舸、寥廓、苍茫、峥嵘；“万类霜天竞自由”的“竞”非“竟”。 |
| 6 | 初中毛泽东诗词与写景记叙文 |
| 7 | 第三单元古诗词鉴赏、现代诗意象分析、高考诗歌鉴赏 |

- 说明：共 7 个节点，照录 `应用/data/map.js`（章节 YW-C1 / 节 YW-1-1）；node-card 该节节点数 0。

## types

| typeId | name | active | needsRepair |
| --- | --- | --- | --- |
| 未定义（待补） | 待补 | 待补 | 待补 |

- 说明：`content/learning/types.json` 无 YW-1-1 题型定义（P-209 sectionStats.types.defined=false、count=0；gaps YW-1-1-G02）；本卡 `types=[]`，不编造题型；归 P-206 / P-402。question-map 该节 0 条。

## links

| # | targetType | targetId | params | status | owner | evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | lab | null | {} | 无配套 | P-205（判定）/ P-402 内容治理 / P-317 外部拓展与实验目录（如需新增） | content/learning/section-labs.json links 中无任何 YW-* secId（无 YW-1-1 条目）；应用/data/labs.js labs[] 前缀仅 HX/SW/WL（无 YW）；应用/zones/lab 无语文实验页 |
| 2 | model | null | {} | 无配套 | P-205（判定）/ P-303 图像数形 | 应用/zones/lab/plugin.json hashRoutes['模型演示.html'] 仅化学/生物/物理模型（nacl/prokcell/compare-cell 等）与元素周期表（periodic-*），无语文模型；lab-app.js models 无语文条目 |
| 3 | tool | null | {} | 无配套 | P-205（判定）/ P-303 图像数形 / P-301 工具布局 | content/indexes/tool-index.json 21 个工具无语文专用条目；应用/data/topic-tools.js 中 words/text 只在专题级挂 YW-T-GD（古代诗歌与默写专题）等 YW 专题，无节级边；panel-words.js 仅「英语查词 / 文言文查字」两模式（现代词《沁园春·长沙》不匹配文言文查字）；巧传成范 site/app.js 全站 URLSearchParams 仅 1 处（app.js:16166 返程条），words/text 无 URL 参数消费 |
| 4 | resource | 1 | {} | 可用 | P-205 | 应用/data/resources.js 键 1：title=沁园春·长沙（站内检索：沁园春 长沙 毛泽东）、platform=国家中小学智慧教育平台、usage=外链·站内检索、sectionId=YW-1-1 |

- 说明：共 4 条＝可用 1/待修 0/待接 0/无配套 3，逐条照录 `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`（unitId=YW-1-1）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。

## evidence

| 字段 | 值 |
| --- | --- |
| objective.mode | none（question-map 该节 0 条，无可用客观题） |
| objective.sampleIds | []（九面样例题 deepen-KK.v1.json#items[57] 位于隔离区未准入，不入 sampleIds） |
| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |

## gaps

| id | item | owner | impact | nextCheck |
| --- | --- | --- | --- | --- |
| MAP-01 | 语文无实验卡、无学科工具、无模型（仅 1 条站内检索外链资源可用） | P-402 内容治理 / P-317 外部拓展与实验目录 / P-303 图像数形 | YW-1-1 不进「无配套」unit 级降级（可用 1），但可用目标只有 1 条外链资源；工具/实验/模型三类均无配套 | P-303/P-317 增语文条目或 words 支持 ?q= 后复评 |
| YW-1-1-G01 | [no-question-map-entry] content/learning/question-map.json 的 bySection 无 YW-1-1，entries 命中 0 条 → 题目—节—题型挂接缺位。 | P-402 / P-401 / P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| YW-1-1-G02 | [no-types-definition] content/learning/types.json 无 YW-1-1 节（语文节无题型定义）。 | P-206 / P-402 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| YW-1-1-G03 | [candidate-in-quarantine] 样板题「沁园春长沙名句默写」仅见 content/quarantine/quiz/deepen-KK.v1.json items[57]（隔离区、自编题、meta 标“已核”），非准入题；无 exam-chain intent/path/skill 记录。 | P-400（准入）/ P-206（考法结构化） | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |

- 说明：MAP-nn 取自 P-205 正式 v1.1 `gaps`（unitId=YW-1-1，1 条）；其余取自 P-209 `subjects[YW-1-1].gaps`（3 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。

## 运行路径

| 步骤 | 提供方 | 本样板是否已核 | 说明 |
| --- | --- | --- | --- |
| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | 阶段包 scope 仅 SX-4-4/WL-3-4，本节未入排程（P-208）；todayPlan 实跑未核 |
| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | `subject=YW` + `sectionId=YW-1-1`；map.js 节存在（语文/节-1-1-沁园春·长沙.md） |
| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：0 条；objective.mode=none |
| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |
| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |
| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |

## sourceRefs

- `盘点/项目体系/状态/P-211.json`｜项目状态与 lastReceipt
- `盘点/项目体系/回执/P-211/20261229-P211首棒-只读样板回执.md`｜P-211 首棒回执
- `盘点/项目体系/回执/P-210/边界与接口冻结.md`｜§4 运行卡 v1 字段（L52-L84）
- `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`｜links/gaps（unitId=YW-1-1）
- `盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`｜subjects[YW-1-1]（九面、sectionStats、gaps）
- `应用/data/map.js`｜节 YW-1-1（书/章/标题/nodes）
- `content/learning/question-map.json`｜secId=YW-1-1（0 条）
- `content/learning/section-labs.json`｜secId=YW-1-1（0 条）
- `content/learning/node-card.json`｜sections[YW-1-1]（节点数 0）
- `应用/data/resources.js`｜resources 链接目标实体
- `content/indexes/tool-index.json`｜tool 链接目标实体
- `应用/data/labs.js`｜实验卡实体（WL-06/HX-LAB/SW-01）
- `盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md`｜六科对账表（旧口径 50，待切 v1.1）
- `盘点/项目体系/回执/P-210/20261229-第二波四科学习节样板.md`｜四科共享样板（本卡补齐其缺的 §4 字段）

## 待补清单

| # | 字段 | 现状 | 归谁 | 解除条件 |
| --- | --- | --- | --- | --- |
| 1 | evidence.self | 未提供（本棒无自评证据） | P-211 | 下一棒运行卡如实填 self 字段；自评不计掌握 |
| 2 | 运行路径六步 | 均标「否（未实跑）」 | P-201/P-202/P-203/P-204/P-208 | 有实跑证据后逐步改「已核」并列证据 |
| 3 | gaps（P-209 来源行）impact/nextCheck | 待补（P-209 gaps 未给） | P-206/P-402/P-400（各 gap owner） | owner 回执后补两列 |
| 4 | types | 待补：types.json 无该节题型定义 | P-206 / P-402 | 题型定义入库后按 typeId 填 counts |
| 5 | 客观题/题型内容 | question-map 该节 0 条；隔离区样例题 deepen-KK.v1.json#items[57] 未准入 | P-402 / P-401 / P-400 / P-206 | 补题并准入；隔离区题经 P-400 裁定 |
| 6 | cardStatus | 草案 v0.1，未落回正式回执目录 | P-211 | 确认后写入 `回执/P-211/`，符合冻结 §4 位置与 ≤3 主文件限制 |
===END===

## 2) 状态补丁｜状态/P-211.json

===PATCH target=状态/P-211.json mode=replace===
---OLD
  "nextAction": "首棒只读样板已交（回执/P-211/20261229-P211首棒-只读样板回执.md），校验 PASS；外部缺口待 P-402/P-401/P-205/P-208 等，暂无可做项。",
---NEW
  "nextAction": "首棒只读样板＋§4 运行卡已落（回执/P-211/YW-1-1-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、运行路径六步实跑、types 定义与客观题（P-206/P-402/P-401）、P-209 gap impact/nextCheck。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-211.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-211.json mode=replace===
---OLD
      "id": "P-211-E01",
      "name": "语文篇目/题型/必背学习入口映射",
      "acceptance": "篇目、题型、必背在解行相应有独立可见入口，不混进章节页脚",
      "status": "待启动"
---NEW
      "id": "P-211-E01",
      "name": "语文篇目/题型/必背学习入口映射",
      "acceptance": "篇目、题型、必背在解行相应有独立可见入口，不混进章节页脚",
      "status": "进行中"
===END===

===PATCH target=状态/P-211.json mode=replace===
---OLD
      "id": "P-211-E04",
      "name": "语文学习运行缺口清单",
      "acceptance": "缺内容/缺入口/缺证据逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-211-E04",
      "name": "语文学习运行缺口清单",
      "acceptance": "缺内容/缺入口/缺证据逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===

## 3) 验收

- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/P-211` → 该科 `PASS`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。
- `Get-Content 状态/P-211.json -Raw | ConvertFrom-Json | Out-Null`（或 node 读 JSON.parse）→ 解析成功，`workItems` 中 P-211-E01、P-211-E04 为「进行中」，nextAction 含 `YW-1-1-学习节运行卡.md`。
- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。