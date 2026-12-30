# P-216 运行卡落盘＋状态补丁草案｜生物 SW-1-2

- 依据：`回执/P-216/20261229-P216首棒-只读样板回执.md`（只读首棒回执）、`状态/P-216.json`（只读，2026-12-29 版）、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/SW-1-2-学习节运行卡.md`（草案 v0.1）。
- 落盘目标：新建 `回执/P-216/SW-1-2-学习节运行卡.md`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。
- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：
  1. `# 学习节运行卡（草案 v0.1）·` → `# 学习节运行卡 v1.0 ·`
  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）
  3. cardStatus 行：`| cardStatus | 草案 v0.1（待 P-216 下一棒确认并落回 `回执/P-216/`） |` → `| cardStatus | v1.0（已落回 回执/P-216/，待 P-210 验收） |`

## 1) 新建运行卡

===PATCH target=回执/P-216/SW-1-2-学习节运行卡.md mode=create===
---NEW
# 学习节运行卡 v1.0 · 生物 SW-1-2「第2节 细胞的多样性和统一性」

- 交付性质：P-216 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/SW-1-2-学习节运行卡.md` 经 P-216 确认）；按 `盘点/项目体系/回执/P-210/边界与接口冻结.md` §4「学习节运行卡 v1」交付，待 P-210 验收。
- 对应首轮复核差异：C-01（六科 0/6 达到 §4 要求）
- 数据来源：`回执/P-216/20261229-P216首棒-只读样板回执.md`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 `待补`/`未提供`，不编造。

## 标识

| 字段 | 值 |
| --- | --- |
| schema | shouzhong/learning-run-card/v1 |
| subject | SW |
| sectionId | SW-1-2 |
| title | 第2节 细胞的多样性和统一性 |
| book | 必修1（map.js subject.book）/ 生物·必修1（P-209 book） |
| unit | 第1章 走近细胞（map.js 章节 id SW-C1） |
| runner | P-216 生物学习运行 |
| cardStatus | v1.0（已落回 回执/P-216/，待 P-210 验收） |

## nodes

| # | 节点 |
| --- | --- |
| — | 无（map.js nodes=[]，空数组；node-card 节点数 0；待补归 P-402/P-206） |

- 说明：`应用/data/map.js` 该节 `nodes.length=0`，`content/learning/node-card.json` 该节节点数 0；空数组是实测事实，非缺字段。

## types

| typeId | name | active | needsRepair |
| --- | --- | --- | --- |
| SW-1-2-T1 | 原核细胞与真核细胞的比较 | 0 | 3 |
| SW-1-2-T2 | 细胞的多样性与统一性 | 0 | 1 |
| SW-1-2-T3 | 显微镜观察与细胞结构辨析 | 0 | 1 |

- 说明：题型名取自 P-209 `sectionStats.types.names`；active/needsRepair 按 `content/learning/question-map.json` entries（secId=SW-1-2，共 5 条：needs-repair 5）逐 typeId 统计。

## links

| # | targetType | targetId | params | status | owner | evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | lab | SW-01 | {} | 可用 | P-205 | section-labs.json links 中 SW-1-2→SW-01（nodeIds: []，note 用高倍显微镜观察多种细胞）；应用/data/labs.js:471-523 labs[] 含 SW-01《用高倍显微镜观察多种细胞》（ch=第1章 走近细胞）；app.js openLabPage → location.hash=#/lab/SW-01（subject.js:310-316） |
| 2 | lab-anchor | 生物演示.html#microscope | {"hash":"#microscope"} | 待修 | P-314 生物实验演示（保留 #microscope 锚点）/ P-301 工具布局（hash 透传） | plugin.json hashRoutes['生物演示.html'] 含 #microscope；生物演示.html:53 有 data-bio="microscope" 页签「高倍显微镜」（默认页签，bio-tabs.js:46/48）；labs.js:499 SW-01.lab.visual.href=zones/lab/生物演示.html#microscope（label「高倍显微镜演示」）；但 openTool('lab-bio') 只拼 ?embed=1，不能带 #hash（app.js:1044-1057；actions.js:1198 调 openTool(el.dataset.id) 不传参） |
| 3 | lab-anchor | 分步演示.html#SW-01 | {"hash":"#SW-01"} | 可用 | P-205 | demo-player.js:361/505 读 location.hash；demo-stage.js:148 map('SW-01 SW-06 SW-08','cellfield')；labs.js:509-514 SW-01.lab.demo.href=zones/lab/分步演示.html#SW-01 |
| 4 | lab-anchor | 实验目录.html#exp-SW-01 | {"hash":"#exp-SW-01"} | 可用 | P-205 | catalog.js:216-263 读 location.hash 的 #exp- 前缀；labs.js:3035 起 catalog[] 含 SW-01 且 page=zones/lab/实验目录.html?embed=1#exp-SW-01；labs.js:515-520 SW-01.lab.catalog.href；plugin.json hashRoutes['实验目录.html'] 只登记 #exp-WL-01/#exp-HX-LAB-1（声明缺口，功能可解析） |
| 5 | model | compare-cell | {"hash":"#compare-cell"} | 可用 | P-205 | plugin.json hashRoutes['模型演示.html'] 含 #compare-cell；model-compare-data.js TOPICS.cell「真核细胞 vs 原核细胞」；model-compare.js:530-531 读 location.hash 的 compare- 前缀 → setTopic('cell')；labs.js:501-508 SW-01.lab.related[0].href=zones/lab/模型演示.html#compare-cell（label「真核 vs 原核（观察对象对照）」） |
| 6 | model | prokcell | {"hash":"#prokcell"} | 待修 | P-314 生物实验演示（补相关入口）/ P-301 工具布局（hash 透传） | plugin.json hashRoutes['模型演示.html'] 含 #prokcell；lab-app.js:31 模型 prokcell「原核细胞（细菌 / 蓝细菌 / 支原体）」；lab-app.js:2168-2188 selectModelFromHash 按 location.hash 选模型；但 SW-01.lab.related 只挂 #compare-cell（labs.js:501-508），未挂 #prokcell；且 lab-model 工具入口不能带 hash（app.js:1044-1057） |
| 7 | tool | lab-bio | {"hash":"#microscope"} | 待修 | P-301 工具布局（入口透传 hash / from） | tool-index.json tools[lab-bio] active、embed=zones/lab/生物演示.html（desc 含 显微镜/质壁分离/细胞呼吸/色素提取/跨膜运输/血型 与 28 模式教材核心实验台）；openTool(id, opts) 只收 opts.view，toolEmbedUrl 对 lab 工具只拼 ?embed=1，无法把 #microscope 传进去（app.js:1044-1057） |
| 8 | tool | lab-catalog | {"hash":"#exp-SW-01"} | 待修 | P-301 工具布局（入口透传 hash） | tool-index.json tools[lab-catalog] active、embed=zones/lab/实验目录.html；同上无法带 hash（app.js:1044-1057）；#exp-SW-01 由 catalog.js 通用解析（catalog 含 SW-01） |
| 9 | tool | lab-model | {"hash":"#compare-cell"} | 待修 | P-301 工具布局（入口透传 hash） | tool-index.json tools[lab-model] active、embed=zones/lab/模型演示.html；#compare-cell 合法（plugin.json hashRoutes['模型演示.html'] 登记）；但 openTool('lab-model') 只拼 ?embed=1 带不上 #compare-cell（app.js:1044-1057） |
| 10 | tool | null | {} | 无配套 | P-303 图像数形 / P-301 工具布局 | panel-graph.js 生物视图 data-graph-view="biology" 仅 6 个 data-bio-model：water（水分比例）/ enzyme（酶活性）/ photo（光合速率）/ population（种群增长）/ genetics（遗传分离）/ ecosystem（生态），无细胞多样性/原核真核/显微镜；tool-index.json tools[graph] status=reference 且无 embed |
| 11 | tool | null | {} | 无配套 | P-303 图像数形 / P-301 工具布局 | moju-formulas.js 按学科统计 math 109 / physics 89 / chem 41，无生物条目（无细胞/显微镜/光合/呼吸公式）；content/indexes/model-tool-crosswalk.v1.json formulaBySubject 同为 数学 126 / 物理 113 / 化学 50、无生物；tool-index.json tools[formula] status=active 但无 embed（走 toolboxBase()?embed=1#formula 兜底，app.js:1044） |
| 12 | resource | 27 | {} | 可用 | P-205 | 应用/data/resources.js 键 27：title=1.2 细胞的多样性和统一性（站内检索：细胞的多样性和统一性）、platform=国家中小学智慧教育平台、usage=外链·站内检索、sectionId=SW-1-2 |
| 13 | resource | 95 | {} | 可用 | P-205 | 应用/data/resources.js 键 95：title=细胞的多样性和统一性 · Cell Size and Scale（细胞与分子的尺度对照）、platform=Learn.Genetics（犹他大学）、usage=外链·可嵌、sectionId=SW-1-2 |

- 说明：共 13 条＝可用 6/待修 5/待接 0/无配套 2，逐条照录 `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`（unitId=SW-1-2）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。

## evidence

| 字段 | 值 |
| --- | --- |
| objective.mode | none（question-map 该节 5 条全部 needs-repair，无可用客观题） |
| objective.sampleIds | []（九面样例题 deepen-KK.v1.json#items[40] 位于隔离区未准入，不入 sampleIds） |
| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |

## gaps

| id | item | owner | impact | nextCheck |
| --- | --- | --- | --- | --- |
| MAP-01 | 生物演示 #microscope 作为学习节直点不可用（R-01/R-02 未落地） | P-301 工具布局 / P-314 生物实验演示 | 学习节直点只到生物演示首页；现只能经实验卡 SW-01「在实验台看：高倍显微镜演示」按钮进入 | openTool 支持 hash/from 后复跑 check-four-subjects-links.mjs（R-01/R-02） |
| MAP-02 | lab-bio / lab-catalog / lab-model 无法带 #microscope / #exp-SW-01 / #compare-cell 深链 | P-301 工具布局 | 点工具入口只到工具首页（实验目录首页/模型演示默认模型） | R-01/R-02 落地后复跑校验 |
| MAP-03 | 模型 #prokcell 未挂 SW-01.lab.related（related 仅 #compare-cell） | P-314 生物实验演示（补相关入口）/ P-301 工具布局 | 原核细胞模型现无实验卡/学习节入口（学习节直点亦需 hash 透传） | P-314 补 related 后复跑校验 |
| MAP-04 | graph 生物视图无细胞主题；formula 无生物条目 | P-303 图像数形 / P-301 工具布局 | 两工具行记无配套（targetId=null）；graph 显式标注 status=reference、无 embed | P-303 回执；新增后另立新行 |
| MAP-05 | 分步演示/实验目录 hashRoutes 样本登记缺口（#HX-LAB-1.2/#HX-LAB-1.3/#SW-01/#exp-* 未登记） | P-317 外部拓展与实验目录 / P-312/P-313/P-314 | 功能可解析（demo-player.js/catalog.js 通用解析）故标 可用；但 plugin.json 声明登记不全 | P-317 补登记（本棒不改产品） |
| SW-1-2-G01 | [candidate-in-quarantine] 样板题「原核生物判断」仅见 content/quarantine/quiz/deepen-KK.v1.json items[40]（隔离区、自编题、meta 标“已核”），非准入题。 | P-400 / P-401 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| SW-1-2-G02 | [needs-repair-items] question-map SW-1-2 的 5 条教材题全部 needs-repair（missing-answer、missing-solution）。 | P-402 / P-401 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| SW-1-2-G03 | [no-node-card] content/learning/node-card.json SW-1-2 nodes={}；content/knowledge/map.json SW-1-2 nodes=[]。 | P-402 / P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| SW-1-2-G04 | [no-exam-chain] 无 content/exam/intents／paths／skills 记录。 | P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |

- 说明：MAP-nn 取自 P-205 正式 v1.1 `gaps`（unitId=SW-1-2，5 条）；其余取自 P-209 `subjects[SW-1-2].gaps`（4 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。

## 运行路径

| 步骤 | 提供方 | 本样板是否已核 | 说明 |
| --- | --- | --- | --- |
| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | 阶段包 scope 仅 SX-4-4/WL-3-4，本节未入排程（P-208）；todayPlan 实跑未核 |
| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | `subject=SW` + `sectionId=SW-1-2`；map.js 节存在（生物/节-1-2-细胞的多样性和统一性.md） |
| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：needs-repair 5；objective.mode=none |
| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |
| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |
| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |

## sourceRefs

- `盘点/项目体系/状态/P-216.json`｜项目状态与 lastReceipt
- `盘点/项目体系/回执/P-216/20261229-P216首棒-只读样板回执.md`｜P-216 首棒回执
- `盘点/项目体系/回执/P-210/边界与接口冻结.md`｜§4 运行卡 v1 字段（L52-L84）
- `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`｜links/gaps（unitId=SW-1-2）
- `盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`｜subjects[SW-1-2]（九面、sectionStats、gaps）
- `应用/data/map.js`｜节 SW-1-2（书/章/标题/nodes）
- `content/learning/question-map.json`｜secId=SW-1-2（5 条）
- `content/learning/section-labs.json`｜secId=SW-1-2（1 条）
- `content/learning/node-card.json`｜sections[SW-1-2]（节点数 0）
- `应用/data/resources.js`｜resources 链接目标实体
- `content/indexes/tool-index.json`｜tool 链接目标实体
- `应用/data/labs.js`｜实验卡实体（WL-06/HX-LAB/SW-01）
- `盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md`｜六科对账表（旧口径 50，待切 v1.1）
- `盘点/项目体系/回执/P-210/20261229-第二波四科学习节样板.md`｜四科共享样板（本卡补齐其缺的 §4 字段）

## 待补清单

| # | 字段 | 现状 | 归谁 | 解除条件 |
| --- | --- | --- | --- | --- |
| 1 | evidence.self | 未提供（本棒无自评证据） | P-216 | 下一棒运行卡如实填 self 字段；自评不计掌握 |
| 2 | 运行路径六步 | 均标「否（未实跑）」 | P-201/P-202/P-203/P-204/P-208 | 有实跑证据后逐步改「已核」并列证据 |
| 3 | gaps（P-209 来源行）impact/nextCheck | 待补（P-209 gaps 未给） | P-206/P-402/P-400（各 gap owner） | owner 回执后补两列 |
| 4 | nodes / 节点卡 | map.js nodes=[]、node-card 空（实测事实） | P-402 / P-206 | 节点与节点卡补齐 |
| 5 | SW-01.lab.related | 仅 compare-cell，无 prokcell 入口（P-314） | P-314 | 补「原核细胞模型」入口或经 lab-model 带 hash |
| 6 | cardStatus | 草案 v0.1，未落回正式回执目录 | P-216 | 确认后写入 `回执/P-216/`，符合冻结 §4 位置与 ≤3 主文件限制 |
===END===

## 2) 状态补丁｜状态/P-216.json

===PATCH target=状态/P-216.json mode=replace===
---OLD
  "nextAction": "首棒只读样板已交（回执/P-216/20261229-P216首棒-只读样板回执.md），校验 PASS；外部缺口待 P-402/P-401/P-205/P-208 等，暂无可做项。",
---NEW
  "nextAction": "首棒只读样板＋§4 运行卡已落（回执/P-216/SW-1-2-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、六步实跑、nodes/节点卡空（P-402/P-206）、SW-01.lab.related 无 prokcell（P-314）。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-216.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-216.json mode=replace===
---OLD
      "id": "P-216-E01",
      "name": "生物书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "待启动"
---NEW
      "id": "P-216-E01",
      "name": "生物书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "进行中"
===END===

===PATCH target=状态/P-216.json mode=replace===
---OLD
      "id": "P-216-E05",
      "name": "生物学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-216-E05",
      "name": "生物学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===

## 3) 验收

- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/P-216` → 该科 `PASS`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。
- `Get-Content 状态/P-216.json -Raw | ConvertFrom-Json | Out-Null`（或 node 读 JSON.parse）→ 解析成功，`workItems` 中 P-216-E01、P-216-E05 为「进行中」，nextAction 含 `SW-1-2-学习节运行卡.md`。
- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。