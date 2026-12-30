# P-212 运行卡落盘＋状态补丁草案｜数学 SX-4-4

- 依据：`回执/P-212/20261229-P212首棒-回执.md`（只读首棒回执）、`状态/P-212.json`（只读，2026-12-29 版）、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/SX-4-4-学习节运行卡.md`（草案 v0.1）。
- 落盘目标：新建 `回执/P-212/SX-4-4-学习节运行卡.md`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。
- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：
  1. `# 学习节运行卡（草案 v0.1）·` → `# 学习节运行卡 v1.0 ·`
  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）
  3. cardStatus 行：`| cardStatus | 草案 v0.1（待 P-212 下一棒确认并落回 `回执/P-212/`） |` → `| cardStatus | v1.0（已落回 回执/P-212/，待 P-210 验收） |`

## 1) 新建运行卡

===PATCH target=回执/P-212/SX-4-4-学习节运行卡.md mode=create===
---NEW
# 学习节运行卡 v1.0 · 数学 SX-4-4「4.4 对数函数」

- 交付性质：P-212 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/SX-4-4-学习节运行卡.md` 经 P-212 确认）；按 `盘点/项目体系/回执/P-210/边界与接口冻结.md` §4「学习节运行卡 v1」交付，待 P-210 验收。
- 对应首轮复核差异：B 组 G-01—G-08（六科 0/6 达到 §4 要求）
- 数据来源：`回执/P-212/20261229-P212首棒-回执.md`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 `待补`/`未提供`，不编造。

## 标识

| 字段 | 值 |
| --- | --- |
| schema | shouzhong/learning-run-card/v1 |
| subject | SX |
| sectionId | SX-4-4 |
| title | 4.4 对数函数 |
| book | 必修第一册（map.js subject.book）/ 数学·必修第一册（P-209 book） |
| unit | 第四章 指数函数与对数函数（map.js 章节 id SX-C4） |
| runner | P-212 数学学习运行 |
| cardStatus | v1.0（已落回 回执/P-212/，待 P-210 验收） |

## nodes

| # | 节点（map.js `nodes[].k` 原文） |
| --- | --- |
| 1 | y=logₐx 定义 |
| 2 | a>1 递增 |
| 3 | 0<a<1 递减 |
| 4 | 过定点 (1,0) |
| 5 | 定义域 (0,+∞) |
| 6 | 反函数 |
| 7 | 关于 y=x 对称 |

- 说明：共 7 个节点，照录 `应用/data/map.js`（章节 SX-C4 / 节 SX-4-4）；node-card 该节节点数 7。

## types

| typeId | name | active | needsRepair |
| --- | --- | --- | --- |
| SX-4-4-T1 | 对数函数定义与解析式 | 2 | 0 |
| SX-4-4-T2 | 定义域值域与图象性质 | 7 | 4 |
| SX-4-4-T3 | 比较大小与解对数方程不等式 | 6 | 3 |
| SX-4-4-T4 | 反函数与图象对称 | 11 | 1 |
| SX-4-4-T5 | 对数函数实际应用 | 3 | 1 |

- 说明：题型名取自 P-209 `sectionStats.types.names`；active/needsRepair 按 `content/learning/question-map.json` entries（secId=SX-4-4，共 38 条：active 29 / needs-repair 9）逐 typeId 统计。

## links

| # | targetType | targetId | params | status | owner | evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | tool | graph | {"view":"math","preset":"log"} | 待修 | P-303 图像数形（消费参数/预设深链）/ P-301 工具布局（参数透传；graph 登记） | panel-graph.js 数学预设含 data-graph-preset="log"（对数）、logShift、logAbs；tool-bridge.js normalizeGraphView 允许 view=math；但 巧传成范 site 未见 graphView/preset 查询参数消费点（全站仅 data-graph-view 属性切换，app.js:6260 graphViewApply）；preset 无入口可传 |
| 2 | tool | formula | {"q":"对数函数"} | 待修 | P-303 图像数形 / P-301 工具布局 | moju-formulas.js 含「对数函数」「换底公式」「对数运算法则」三条数学公式；tool-index formula 存在（active、无 embed）；但 openTool 只收 id，无检索词参数（app.js:1046） |
| 3 | lab-anchor | 数学演示.html#explog | {"hash":"#explog"} | 待接 | P-301 工具布局（登记数学演示工具或入口）/ P-315 数学演示（保持 #explog 锚点） | plugin.json hashRoutes['数学演示.html'] 含 #explog；math-lab.js 路由键含 '#explog'（指数函数与对数函数）；但 tool-index.json 21 个工具里没有「数学演示」条目（content/toolbox/registry.json total=21），openTool / labkit 都进不去（工具布局未接） |
| 4 | resource | 51 | {} | 可用 | P-205 | 应用/data/resources.js 键 51：title=4.4 对数函数（站内检索：对数函数 指数函数与对数函数）、platform=国家中小学智慧教育平台、usage=外链·站内检索、sectionId=SX-4-4 |
| 5 | resource | 199 | {} | 可用 | P-205 | 应用/data/resources.js 键 199：title=对数函数 · 对数函数参考（定义域、渐近线与单调性）、platform=数学乐（MathsIsFun 中文版）、usage=外链·阅读、sectionId=SX-4-4 |

- 说明：共 5 条＝可用 2/待修 2/待接 1/无配套 0，逐条照录 `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`（unitId=SX-4-4）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。

## evidence

| 字段 | 值 |
| --- | --- |
| objective.mode | none（question-map 该节 active 29 条均为教材主观题、自评不计掌握；P-203 25 道客观候选中立验收前不标 auto） |
| objective.sampleIds | []（P-203 25 道候选待独立验收、未合入；教材题 TEXTBOOK-SX-57 为 active 主观题，不做客观样本） |
| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |

## gaps

| id | item | owner | impact | nextCheck |
| --- | --- | --- | --- | --- |
| MAP-01 | graph 不能预设「对数」（且 tool-index status=reference、无 embed） | P-303 图像数形 / P-301 工具布局 | 进入图像模型后需手动点「对数」；且 graph 处于参考态无嵌入页 | graph 支持 preset 并处理 reference/无 embed 后复跑校验（R-05） |
| MAP-02 | formula 不能带检索词「对数函数」 | P-303 图像数形 / P-301 工具布局 | 进入公式库后需手动找 | formula 支持 q 后复跑校验（R-05） |
| MAP-03 | 数学演示页没有工具条目（tool-index 无） | P-301 工具布局 / P-315 数学演示 | SX 无实验卡/演示入口，只有泛工具 | lab-math 登记或 labkit 开数学入口后复跑校验（R-06） |
| SX-4-4-G01 | [no-exam-chain] 样板题 TEXTBOOK-SX-57 在 content/exam/intents／paths／skills 无对应记录（现有唯一 exam-chain 记录属 QJ-SX-FX-031-37）；九面第 1—4 面由题干+解析+题型定义派生，“考察方向 dim / 技能 failureModes”等结构化字段缺位。 | P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| SX-4-4-G02 | [needs-repair-items] SX-4-4 的 38 条中 9 条 needs-repair（missing-answer、missing-solution），本样板题 TEXTBOOK-SX-57 为 29 条 active 之一。 | P-402 / P-401 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |

- 说明：MAP-nn 取自 P-205 正式 v1.1 `gaps`（unitId=SX-4-4，3 条）；其余取自 P-209 `subjects[SX-4-4].gaps`（2 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。

## 运行路径

| 步骤 | 提供方 | 本样板是否已核 | 说明 |
| --- | --- | --- | --- |
| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | 阶段包 scope 含本节；todayPlan 实跑未核 |
| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | `subject=SX` + `sectionId=SX-4-4`；map.js 节存在（数学/节-4-4-对数函数.md） |
| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：active 29 / needs-repair 9；objective.mode=none |
| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |
| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |
| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |

## sourceRefs

- `盘点/项目体系/状态/P-212.json`｜项目状态与 lastReceipt
- `盘点/项目体系/回执/P-212/20261229-P212首棒-回执.md`｜P-212 首棒回执
- `盘点/项目体系/回执/P-210/边界与接口冻结.md`｜§4 运行卡 v1 字段（L52-L84）
- `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`｜links/gaps（unitId=SX-4-4）
- `盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`｜subjects[SX-4-4]（九面、sectionStats、gaps）
- `应用/data/map.js`｜节 SX-4-4（书/章/标题/nodes）
- `content/learning/question-map.json`｜secId=SX-4-4（38 条）
- `content/learning/section-labs.json`｜secId=SX-4-4（0 条）
- `content/learning/node-card.json`｜sections[SX-4-4]（节点数 7）
- `应用/data/resources.js`｜resources 链接目标实体
- `content/indexes/tool-index.json`｜tool 链接目标实体
- `应用/data/labs.js`｜实验卡实体（WL-06/HX-LAB/SW-01）
- `盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md`｜六科对账表（旧口径 50，待切 v1.1）
- `盘点/项目体系/回执/P-212/数学学习节样板-SX-4-4.md`｜P-212 首棒交付
- `盘点/项目体系/回执/P-212/check-math-sample.mjs`｜P-212 首棒交付

## 待补清单

| # | 字段 | 现状 | 归谁 | 解除条件 |
| --- | --- | --- | --- | --- |
| 1 | evidence.self | 未提供（本棒无自评证据） | P-212 | 下一棒运行卡如实填 self 字段；自评不计掌握 |
| 2 | 运行路径六步 | 均标「否（未实跑）」 | P-201/P-202/P-203/P-204/P-208 | 有实跑证据后逐步改「已核」并列证据 |
| 3 | gaps（P-209 来源行）impact/nextCheck | 待补（P-209 gaps 未给） | P-206/P-402/P-400（各 gap owner） | owner 回执后补两列 |
| 4 | evidence.objective.sampleIds | P-203 25 道候选待独立验收，question-map 无 reviewStatus 字段可验 | P-203 / P-200 验收线 | 独立解 5/5＋抽/全解后合入 active 并落 id |
| 5 | links 待修/待接解除 | graph/formula 待修（P-301/P-303）、#explog 待接（P-301 R-06/P-315） | P-301 / P-303 / P-315 | 参数透传与工具登记落地后复跑映射校验 |
| 6 | cardStatus | 草案 v0.1，未落回正式回执目录 | P-212 | 确认后写入 `回执/P-212/`，符合冻结 §4 位置与 ≤3 主文件限制 |
===END===

## 2) 状态补丁｜状态/P-212.json

===PATCH target=状态/P-212.json mode=replace===
---OLD
  "nextAction": "首棒运行样板已交（回执/P-212/20261229-P212首棒-回执.md），校验 PASS；等 P-402/P-401/P-203/P-303 等外部缺口，暂无可做项。",
---NEW
  "nextAction": "首棒运行样板＋§4 运行卡已落（回执/P-212/SX-4-4-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、六步实跑、P-203 25 候选独立验收、links 待修/待接（P-301/P-303/P-315）。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-212.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-212.json mode=replace===
---OLD
      "id": "P-212-E01",
      "name": "数学书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "待启动"
---NEW
      "id": "P-212-E01",
      "name": "数学书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "进行中"
===END===

===PATCH target=状态/P-212.json mode=replace===
---OLD
      "id": "P-212-E05",
      "name": "数学学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-212-E05",
      "name": "数学学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===

## 3) 验收

- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/P-212` → 该科 `PASS`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。
- `Get-Content 状态/P-212.json -Raw | ConvertFrom-Json | Out-Null`（或 node 读 JSON.parse）→ 解析成功，`workItems` 中 P-212-E01、P-212-E05 为「进行中」，nextAction 含 `SX-4-4-学习节运行卡.md`。
- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。