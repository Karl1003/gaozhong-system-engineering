# P-215 运行卡落盘＋状态补丁草案｜化学 HX-1-2

- 依据：`回执/P-215/20261229-P215首棒-只读样板回执.md`（只读首棒回执）、`状态/P-215.json`（只读，2026-12-29 版）、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/HX-1-2-学习节运行卡.md`（草案 v0.1）。
- 落盘目标：新建 `回执/P-215/HX-1-2-学习节运行卡.md`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。
- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：
  1. `# 学习节运行卡（草案 v0.1）·` → `# 学习节运行卡 v1.0 ·`
  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）
  3. cardStatus 行：`| cardStatus | 草案 v0.1（待 P-215 下一棒确认并落回 `回执/P-215/`） |` → `| cardStatus | v1.0（已落回 回执/P-215/，待 P-210 验收） |`

## 1) 新建运行卡

===PATCH target=回执/P-215/HX-1-2-学习节运行卡.md mode=create===
---NEW
# 学习节运行卡 v1.0 · 化学 HX-1-2「第二节 离子反应」

- 交付性质：P-215 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/HX-1-2-学习节运行卡.md` 经 P-215 确认）；按 `盘点/项目体系/回执/P-210/边界与接口冻结.md` §4「学习节运行卡 v1」交付，待 P-210 验收。
- 对应首轮复核差异：C-01（六科 0/6 达到 §4 要求）
- 数据来源：`回执/P-215/20261229-P215首棒-只读样板回执.md`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 `待补`/`未提供`，不编造。

## 标识

| 字段 | 值 |
| --- | --- |
| schema | shouzhong/learning-run-card/v1 |
| subject | HX |
| sectionId | HX-1-2 |
| title | 第二节 离子反应 |
| book | 必修第一册（map.js subject.book）/ 化学·必修第一册（P-209 book） |
| unit | 第一章 物质及其变化（map.js 章节 id HX-C1） |
| runner | P-215 化学学习运行 |
| cardStatus | v1.0（已落回 回执/P-215/，待 P-210 验收） |

## nodes

| # | 节点（map.js `nodes[].k` 原文） |
| --- | --- |
| 1 | 电解质 |
| 2 | 电离 |
| 3 | 电离方程式 |
| 4 | 自由移动的离子 |
| 5 | 离子反应 |
| 6 | 离子方程式 |
| 7 | 原子守恒与电荷守恒 |
| 8 | 离子共存判断 |

- 说明：共 8 个节点，照录 `应用/data/map.js`（章节 HX-C1 / 节 HX-1-2）；node-card 该节节点数 8。

## types

| typeId | name | active | needsRepair |
| --- | --- | --- | --- |
| HX-1-2-T1 | 电解质与电离 | 0 | 3 |
| HX-1-2-T2 | 离子方程式书写与正误 | 0 | 1 |
| HX-1-2-T3 | 离子共存判断 | 0 | 5 |

- 说明：题型名取自 P-209 `sectionStats.types.names`；active/needsRepair 按 `content/learning/question-map.json` entries（secId=HX-1-2，共 9 条：needs-repair 9）逐 typeId 统计。

## links

| # | targetType | targetId | params | status | owner | evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | lab | HX-LAB-1.2 | {} | 可用 | P-205 | section-labs.json links 中 HX-1-2→HX-LAB-1.2（nodeIds: 电解质/电离/自由移动的离子；note 电解质溶液导电性）；应用/data/labs.js:1249-1318 labs[] 含 HX-LAB-1.2《电解质溶液的导电性》（ch=第一章 第二节 离子反应 · 实验1-2；kind=必做）；app.js openLabPage → location.hash=#/lab/HX-LAB-1.2（subject.js:310-316） |
| 2 | lab | HX-LAB-1.3 | {} | 可用 | P-205 | section-labs.json links 中 HX-1-2→HX-LAB-1.3（nodeIds: 离子反应/离子方程式；note 硫酸钠与氯化钡的离子反应）；应用/data/labs.js:1320-1384 labs[] 含 HX-LAB-1.3《硫酸钠与氯化钡的离子反应》（ch=第一章 第二节 离子反应 · 实验1-3；kind=必做）；app.js openLabPage → location.hash=#/lab/HX-LAB-1.3（subject.js:310-316） |
| 3 | lab-anchor | 化学演示.html#chem-exam@hxion | {"hash":"#chem-exam@hxion"} | 待修 | P-313 化学实验演示（保留 #chem-exam@hxion 锚点）/ P-301 工具布局（hash 透传） | plugin.json hashRoutes['化学演示.html'] 含 #chem-exam@hxion；chem-exam.js:152 有 id: 'hxion'（code: 'HX-LAB-1.2 / 1.3'，title: 电解质溶液的导电性与离子反应）、chem-exam.js:353 applyHash 解析 #chem-exam@<任务>；labs.js:1290（HX-LAB-1.2）与 :1351（HX-LAB-1.3）lab.visual.href=zones/lab/化学演示.html#chem-exam@hxion；但 openTool('lab-chem') 只拼 ?embed=1，不能带 #hash（app.js:1044-1057；actions.js:1198 调 openTool(el.dataset.id) 不传参） |
| 4 | lab-anchor | 分步演示.html#HX-LAB-1.2 | {"hash":"#HX-LAB-1.2"} | 可用 | P-205 | demo-player.js:361/505 读 location.hash；demo-stage.js:147 map('HX-LAB-1.2','conductivity')；labs.js:1300-1305 HX-LAB-1.2.lab.demo.href=zones/lab/分步演示.html#HX-LAB-1.2 |
| 5 | lab-anchor | 分步演示.html#HX-LAB-1.3 | {"hash":"#HX-LAB-1.3"} | 可用 | P-205 | demo-player.js:361/505 读 location.hash；demo-stage.js:147 map('HX-LAB-1.3','ionic')；labs.js:1365-1372 HX-LAB-1.3.lab.demo.href=zones/lab/分步演示.html#HX-LAB-1.3 |
| 6 | lab-anchor | 实验目录.html#exp-HX-LAB-1.2 | {"hash":"#exp-HX-LAB-1.2"} | 可用 | P-205 | catalog.js:216-263 读 location.hash 的 #exp- 前缀；labs.js:3191 起 catalog[] 含 HX-LAB-1.2 且 page=zones/lab/实验目录.html?embed=1#exp-HX-LAB-1.2；labs.js:1306-1311 HX-LAB-1.2.lab.catalog.href；plugin.json hashRoutes['实验目录.html'] 只登记 #exp-WL-01/#exp-HX-LAB-1（声明缺口，功能可解析） |
| 7 | lab-anchor | 实验目录.html#exp-HX-LAB-1.3 | {"hash":"#exp-HX-LAB-1.3"} | 可用 | P-205 | catalog.js:216-263 读 location.hash 的 #exp- 前缀；labs.js:3203 起 catalog[] 含 HX-LAB-1.3 且 page=zones/lab/实验目录.html?embed=1#exp-HX-LAB-1.3；labs.js:1373-1378 HX-LAB-1.3.lab.catalog.href；plugin.json hashRoutes['实验目录.html'] 只登记 #exp-WL-01/#exp-HX-LAB-1（声明缺口，功能可解析） |
| 8 | model | nacl | {"hash":"#nacl"} | 可用 | P-205 | plugin.json hashRoutes['模型演示.html'] 含 #nacl；lab-app.js:23 模型 nacl「氯化钠晶体 NaCl」；lab-app.js:2168-2188 selectModelFromHash 按 location.hash 选模型；labs.js:1292-1299 HX-LAB-1.2.lab.related[0].href=zones/lab/模型演示.html#nacl（label「NaCl 离子晶体模型」） |
| 9 | tool | lab-chem | {"hash":"#chem-exam@hxion"} | 待修 | P-301 工具布局（入口透传 hash / from） | tool-index.json tools[lab-chem] active、embed=zones/lab/化学演示.html（desc 含 溶液/制气/配制/滴定/天平/限量反应 与 26 模式教材核心实验台）；openTool(id, opts) 只收 opts.view，toolEmbedUrl 对 lab 工具只拼 ?embed=1，无法把 #chem-exam@hxion 传进去（app.js:1044-1057） |
| 10 | tool | lab-catalog | {"hash":"#exp-HX-LAB-1.2"} | 待修 | P-301 工具布局（入口透传 hash） | tool-index.json tools[lab-catalog] active、embed=zones/lab/实验目录.html；同上无法带 hash（app.js:1044-1057）；#exp-HX-LAB-1.2 由 catalog.js 通用解析（catalog 含 HX-LAB-1.2） |
| 11 | tool | lab-catalog | {"hash":"#exp-HX-LAB-1.3"} | 待修 | P-301 工具布局（入口透传 hash） | tool-index.json tools[lab-catalog] active、embed=zones/lab/实验目录.html；同上无法带 hash（app.js:1044-1057）；#exp-HX-LAB-1.3 由 catalog.js 通用解析（catalog 含 HX-LAB-1.3） |
| 12 | tool | lab-model | {"hash":"#nacl"} | 待修 | P-301 工具布局（入口透传 hash） | tool-index.json tools[lab-model] active、embed=zones/lab/模型演示.html（desc 24 个模型 化学 11/物理 4/生物 9）；#nacl 合法（plugin.json hashRoutes['模型演示.html'] 登记）；但 openTool('lab-model') 只拼 ?embed=1 带不上 #nacl（app.js:1044-1057） |
| 13 | tool | graph | {"view":"chemistry","preset":"ionic"} | 待修 | P-303 图像数形（消费参数/预设深链）/ P-301 工具布局（参数透传；graph 登记） | panel-graph.js 化学视图 data-graph-view="chemistry"、<select id="graphChemModel"> 含 <option value="ionic">离子反应</option>；tool-bridge.js normalizeGraphView 允许 view=chemistry；但巧传成范 site 未见 graphView/preset/chemModel 查询参数消费点（巧传成范 site/app.js 全站仅 1 处 URLSearchParams，app.js:16166 返程条）；preset 无入口可传 |
| 14 | tool | null | {} | 无配套 | P-303 图像数形 / P-301 工具布局 | moju-formulas.js 化学 41 条（化学计量/溶液/反应速率/电化学/反应原理/物质结构/有机化学）无「离子反应 / 电解质 / 电离 / 导电」条目；tool-index.json tools[formula] status=active 但无 embed（走 toolboxBase()?embed=1#formula 兜底，app.js:1044） |
| 15 | resource | 22 | {} | 可用 | P-205 | 应用/data/resources.js 键 22：title=离子反应 · 反应物与生成物（守恒与配平）、platform=PhET 互动仿真（科罗拉多大学，CC BY 4.0）、usage=外链·可嵌、sectionId=HX-1-2 |
| 16 | resource | 84 | {} | 可用 | P-205 | 应用/data/resources.js 键 84：title=离子反应 · 糖和盐溶液（电解质电离与导电）、platform=PhET 互动仿真（科罗拉多大学，CC BY 4.0）、usage=外链·可嵌、sectionId=HX-1-2 |

- 说明：共 16 条＝可用 9/待修 6/待接 0/无配套 1，逐条照录 `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`（unitId=HX-1-2）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。

## evidence

| 字段 | 值 |
| --- | --- |
| objective.mode | none（question-map 该节 9 条全部 needs-repair，无可用客观题） |
| objective.sampleIds | []（九面样例题 deepen-KK.v1.json#items[28] 位于隔离区未准入，不入 sampleIds） |
| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |

## gaps

| id | item | owner | impact | nextCheck |
| --- | --- | --- | --- | --- |
| MAP-01 | 化学演示 #chem-exam@hxion 作为学习节直点不可用（R-01/R-02 未落地） | P-301 工具布局 / P-313 化学实验演示 | 学习节直点只到化学演示首页；现只能经实验卡 HX-LAB-1.2 / HX-LAB-1.3「在实验台看：电解质溶液的导电性与离子反应」按钮进入 | openTool 支持 hash/from 后复跑 check-four-subjects-links.mjs（R-01/R-02） |
| MAP-02 | lab-chem / lab-catalog / lab-model 无法带 #chem-exam@hxion / #exp-HX-LAB-1.2 / #exp-HX-LAB-1.3 / #nacl 深链 | P-301 工具布局 | 点工具入口只到工具首页（实验目录首页/模型演示默认模型） | R-01/R-02 落地后复跑校验 |
| MAP-03 | graph 不能预设 chemistry/ionic（且 tool-index status=reference、无 embed） | P-303 图像数形 / P-301 工具布局 | 进入图像模型后需手动切「化学微观 → 离子反应」；且 graph 处于参考态无嵌入页 | graph 支持 graphView=chemistry&preset=ionic 并处理 reference/无 embed 后复跑校验（R-05） |
| MAP-04 | formula 无本节条目（化学 41 条无离子反应/电解质/电离） | P-303 图像数形 / P-301 工具布局 | 本表记无配套（targetId=null，suggestedTargets=["formula"]），不渲染假入口 | 公式库补录后复评并另立新行 |
| MAP-05 | HX-LAB-1.3 相关入口 #periodic-Ba / #periodic-S 未登记 plugin.json hashRoutes | P-313 化学实验演示 / P-317 外部拓展与实验目录 | 元素周期表模型锚点经 model-builder.js:274-277 通用解析可达，但 hashRoutes 声明缺口（本表不单列映射行，只在 HX-LAB-1.3 note 记录） | P-313 补登记 hashRoutes 后复评是否立行 |
| HX-1-2-G01 | [candidate-in-quarantine] 样板题「离子大量共存判断」仅见 content/quarantine/quiz/deepen-KK.v1.json items[28]（隔离区、自编题、meta 标“已核”），非准入题。 | P-400 / P-401 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| HX-1-2-G02 | [needs-repair-items] question-map HX-1-2 的 9 条教材题全部 needs-repair（missing-answer、missing-solution）。 | P-402 / P-401 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| HX-1-2-G03 | [no-exam-chain] 无 content/exam/intents／paths／skills 记录。 | P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| HX-1-2-G04 | [empty-node-cards] node-card HX-1-2 中「电离方程式」「自由移动的离子」「原子守恒与电荷守恒」三节点无卡（[]）。 | P-206 / P-402 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |

- 说明：MAP-nn 取自 P-205 正式 v1.1 `gaps`（unitId=HX-1-2，5 条）；其余取自 P-209 `subjects[HX-1-2].gaps`（4 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。

## 运行路径

| 步骤 | 提供方 | 本样板是否已核 | 说明 |
| --- | --- | --- | --- |
| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | 阶段包 scope 仅 SX-4-4/WL-3-4，本节未入排程（P-208）；todayPlan 实跑未核 |
| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | `subject=HX` + `sectionId=HX-1-2`；map.js 节存在（化学/节-1-2-离子反应.md） |
| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：needs-repair 9；objective.mode=none |
| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |
| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |
| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |

## sourceRefs

- `盘点/项目体系/状态/P-215.json`｜项目状态与 lastReceipt
- `盘点/项目体系/回执/P-215/20261229-P215首棒-只读样板回执.md`｜P-215 首棒回执
- `盘点/项目体系/回执/P-210/边界与接口冻结.md`｜§4 运行卡 v1 字段（L52-L84）
- `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`｜links/gaps（unitId=HX-1-2）
- `盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`｜subjects[HX-1-2]（九面、sectionStats、gaps）
- `应用/data/map.js`｜节 HX-1-2（书/章/标题/nodes）
- `content/learning/question-map.json`｜secId=HX-1-2（9 条）
- `content/learning/section-labs.json`｜secId=HX-1-2（2 条）
- `content/learning/node-card.json`｜sections[HX-1-2]（节点数 8）
- `应用/data/resources.js`｜resources 链接目标实体
- `content/indexes/tool-index.json`｜tool 链接目标实体
- `应用/data/labs.js`｜实验卡实体（WL-06/HX-LAB/SW-01）
- `盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md`｜六科对账表（旧口径 50，待切 v1.1）
- `盘点/项目体系/回执/P-210/20261229-第二波四科学习节样板.md`｜四科共享样板（本卡补齐其缺的 §4 字段）

## 待补清单

| # | 字段 | 现状 | 归谁 | 解除条件 |
| --- | --- | --- | --- | --- |
| 1 | evidence.self | 未提供（本棒无自评证据） | P-215 | 下一棒运行卡如实填 self 字段；自评不计掌握 |
| 2 | 运行路径六步 | 均标「否（未实跑）」 | P-201/P-202/P-203/P-204/P-208 | 有实跑证据后逐步改「已核」并列证据 |
| 3 | gaps（P-209 来源行）impact/nextCheck | 待补（P-209 gaps 未给） | P-206/P-402/P-400（各 gap owner） | owner 回执后补两列 |
| 4 | node-card 3 节点无卡 | 电离方程式、自由移动的离子、原子守恒与电荷守恒（P-209 HX-1-2-G04） | P-206 / P-402 | 节点卡补齐 |
| 5 | cardStatus | 草案 v0.1，未落回正式回执目录 | P-215 | 确认后写入 `回执/P-215/`，符合冻结 §4 位置与 ≤3 主文件限制 |
===END===

## 2) 状态补丁｜状态/P-215.json

===PATCH target=状态/P-215.json mode=replace===
---OLD
  "nextAction": "首棒只读样板已交（回执/P-215/20261229-P215首棒-只读样板回执.md），校验 PASS；外部缺口待 P-402/P-401/P-205/P-208 等，暂无可做项。",
---NEW
  "nextAction": "首棒只读样板＋§4 运行卡已落（回执/P-215/HX-1-2-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、六步实跑、node-card 3 节点无卡（P-206/P-402）、P-209 gap impact/nextCheck。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-215.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-215.json mode=replace===
---OLD
      "id": "P-215-E01",
      "name": "化学书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "待启动"
---NEW
      "id": "P-215-E01",
      "name": "化学书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "进行中"
===END===

===PATCH target=状态/P-215.json mode=replace===
---OLD
      "id": "P-215-E05",
      "name": "化学学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-215-E05",
      "name": "化学学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===

## 3) 验收

- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/P-215` → 该科 `PASS`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。
- `Get-Content 状态/P-215.json -Raw | ConvertFrom-Json | Out-Null`（或 node 读 JSON.parse）→ 解析成功，`workItems` 中 P-215-E01、P-215-E05 为「进行中」，nextAction 含 `HX-1-2-学习节运行卡.md`。
- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。