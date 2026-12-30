# P-214 运行卡落盘＋状态补丁草案｜物理 WL-3-4

- 依据：`回执/P-214/20261229-P214首棒-回执.md`（只读首棒回执）、`状态/P-214.json`（只读，2026-12-29 版）、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/WL-3-4-学习节运行卡.md`（草案 v0.1）。
- 落盘目标：新建 `回执/P-214/WL-3-4-学习节运行卡.md`（v1.0，文件名不带版本号；≤3 主文件口径见《边界与接口冻结.md》§4）。
- 落盘三处替换（CREATE 体已是替换后的正式文本；与 run-cards-draft 草案的差异仅此三处）：
  1. `# 学习节运行卡（草案 v0.1）·` → `# 学习节运行卡 v1.0 ·`
  2. 草案性质整行 → 交付性质整行（见 CREATE 体第 3 行）
  3. cardStatus 行：`| cardStatus | 草案 v0.1（待 P-214 下一棒确认并落回 `回执/P-214/`） |` → `| cardStatus | v1.0（已落回 回执/P-214/，待 P-210 验收） |`

## 1) 新建运行卡

===PATCH target=回执/P-214/WL-3-4-学习节运行卡.md mode=create===
---NEW
# 学习节运行卡 v1.0 · 物理 WL-3-4「4 力的合成和分解」

- 交付性质：P-214 首棒补卡 v1.0（2026-12-30 落盘，依据 P-200 补齐草案 `回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/WL-3-4-学习节运行卡.md` 经 P-214 确认）；按 `盘点/项目体系/回执/P-210/边界与接口冻结.md` §4「学习节运行卡 v1」交付，待 P-210 验收。
- 对应首轮复核差异：B 组 G-01—G-08（六科 0/6 达到 §4 要求）
- 数据来源：`回执/P-214/20261229-P214首棒-回执.md`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 `待补`/`未提供`，不编造。

## 标识

| 字段 | 值 |
| --- | --- |
| schema | shouzhong/learning-run-card/v1 |
| subject | WL |
| sectionId | WL-3-4 |
| title | 4 力的合成和分解 |
| book | 必修第一册（map.js subject.book）/ 物理·必修第一册（P-209 book） |
| unit | 第三章 相互作用——力（map.js 章节 id WL-C3） |
| runner | P-214 物理学习运行 |
| cardStatus | v1.0（已落回 回执/P-214/，待 P-210 验收） |

## nodes

| # | 节点 |
| --- | --- |
| — | 无（map.js nodes=[]，空数组；node-card 节点数 0；待补归 P-402/P-206） |

- 说明：`应用/data/map.js` 该节 `nodes.length=0`，`content/learning/node-card.json` 该节节点数 0；空数组是实测事实，非缺字段。

## types

| typeId | name | active | needsRepair |
| --- | --- | --- | --- |
| WL-3-4-T1 | 合力与分力的范围 | 0 | 1 |
| WL-3-4-T2 | 平行四边形定则作图与计算 | 0 | 4 |
| WL-3-4-T3 | 斜面与正交分解 | 0 | 2 |

- 说明：题型名取自 P-209 `sectionStats.types.names`；active/needsRepair 按 `content/learning/question-map.json` entries（secId=WL-3-4，共 7 条：needs-repair 7）逐 typeId 统计。

## links

| # | targetType | targetId | params | status | owner | evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | lab | WL-06 | {} | 可用 | P-205 | section-labs.json links 中 WL-3-4→WL-06；应用/data/labs.js labs[] 含 WL-06《验证力的平行四边形定则》；app.js openLabPage('WL-06') → state.labPage=WL-06 / location.hash=#/lab/WL-06（subject.js:310-316） |
| 2 | lab-anchor | 物理演示.html#equilibrium | {"hash":"#equilibrium"} | 待修 | P-312 物理演示（保留锚点）/ P-301 工具布局（hash 透传） | plugin.json hashRoutes['物理演示.html'] 含 #equilibrium；物理演示.html 有 data-phy="equilibrium" 页签；但 openTool('lab-phy') 只拼 ?embed=1，不能带 #hash（app.js:1044-1057 toolEmbedUrl/openTool，actions.js:1198 调 openTool(el.dataset.id) 不传参） |
| 3 | lab-anchor | 分步演示.html#WL-06 | {"hash":"#WL-06"} | 可用 | P-205 | demo-player.js:361/505 读 location.hash；demo-stage.js / demo-interact.js 含 'WL-06'；labs.js WL-06.lab.demo.href=zones/lab/分步演示.html#WL-06 |
| 4 | lab-anchor | 实验目录.html#exp-WL-06 | {"hash":"#exp-WL-06"} | 可用 | P-205 | catalog.js:216-263 读 location.hash 的 #exp- 前缀；WB_LABS.catalog 含 WL-06 且 page=zones/lab/实验目录.html?embed=1#exp-WL-06；labs.js WL-06.lab.catalog.href=zones/lab/实验目录.html#exp-WL-06；plugin.json hashRoutes['实验目录.html'] 只登记 #exp-WL-01/#exp-HX-LAB-1（声明缺口，功能可解析） |
| 5 | tool | lab-phy | {"hash":"#equilibrium"} | 待修 | P-301 工具布局（入口透传 hash / from） | tool-index.json tools[lab-phy].embed=zones/lab/物理演示.html；openTool(id, opts) 只收 opts.view，toolEmbedUrl 对 lab 工具只拼 ?embed=1；无法把 #equilibrium 传进去（app.js:1044-1057） |
| 6 | tool | lab-catalog | {"hash":"#exp-WL-06"} | 待修 | P-301 工具布局（入口透传 hash） | tool-index.json tools[lab-catalog].embed=zones/lab/实验目录.html；同上无法带 hash（app.js:1044-1057） |
| 7 | tool | null | {} | 无配套 | P-312 物理演示（如需新增「力的合成」模型）/ P-303 图像数形 | 模型演示.html hashRoutes 物理模型仅 #efield #cap #deflect #kinetic（4 个，均电学/微观），无 力的合成/平行四边形/共点力 模型；labs.js models 同为这 4 个 |
| 8 | tool | null | {} | 无配套 | P-303 图像数形 | panel-graph.js：数学预设为函数曲线（含 log）；物理画像仅 x-t/v-t/a-t/F-x/F-t/U-I/custom，无矢量/平行四边形图示；tool-index.json tools[graph] status=reference 且无 embed |
| 9 | tool | null | {} | 无配套 | P-303 图像数形 / P-301 工具布局 | moju-formulas.js 中查无「力的合成」「正交分解」「共点力」（仅有数学「平行四边形面积」）；公式库无本节条目；tool-index.json tools[formula] status=active 但无 embed（走 toolboxBase()?embed=1#formula 兜底，app.js:1044） |
| 10 | resource | 71 | {} | 待修 | P-402 内容治理 / 主线合入（候选见 变更清单.md） | resources #71《力的合成和分解 · 斜面受力图（重力、支持力、摩擦力矢量）》现 sectionId=WL-2-4（应用/data/resources.js 实读）；候选改挂 WL-3-4（变更清单 C-01），未合入前为 待修 |

- 说明：共 10 条＝可用 3/待修 4/待接 0/无配套 3，逐条照录 `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`（unitId=WL-3-4）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。

## evidence

| 字段 | 值 |
| --- | --- |
| objective.mode | none（question-map 该节 7 条全部 needs-repair，无可用客观题） |
| objective.sampleIds | []（7 条教材题全 needs-repair，无可用样本） |
| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |

## gaps

| id | item | owner | impact | nextCheck |
| --- | --- | --- | --- | --- |
| MAP-01 | lab-phy 无法带 #equilibrium 深链 | P-301 工具布局 / P-312 物理演示 | 点 lab-phy 只到物理演示首页 | openTool 支持 hash/from 后复跑 check-link-targets.mjs（R-01/R-02） |
| MAP-02 | lab-catalog 无法带 #exp-WL-06 深链 | P-301 工具布局 | 点实验目录只到目录首页 | 同上（R-01/R-02） |
| MAP-03 | 无「力的合成/平行四边形」本体演示或模型 | P-312 物理演示（演示）/ P-303 图像数形（图形） | 本节只能借「共点力动态平衡（拓展）」，无本体矢量演示 | P-312/P-303 回执 |
| MAP-04 | 资源 #71 仍挂 WL-2-4（待合入变更清单 C-01） | P-402 内容治理 / 主线合入 | 本节外部资源区暂无力的合成资源 | 合入后 rebuild 并复跑校验 |
| MAP-05 | 工具页/实验卡页未带来源学习节，无法一键返回（返回来源学习节缺口） | P-301 工具布局 | 从学习节进工具/实验卡后不能一键回 WL-3-4（返回按浏览器后退） | R-01/R-07 落地（from=<unitId> 与 #lesson/<unitId> 路由）后复跑 check-e05-e06.mjs |
| MAP-06 | 错挂资源未立行：#77《4 自由落体运动（站内检索）》、#205《自由落体运动 · 斜抛运动》现 sectionId=WL-3-4（实为 WL-2-4 第二章第 4 节，候选 C-04/C-05） | P-402 内容治理 / 主线合入 | 按 v1.1 资源口径（错挂不立行）不写资源行；WL-3-4 资源区现显示自由落体资源（错挂），本节正确资源 #71 仍挂 WL-2-4（本表 #71 行 待修）；合入 C-01/C-04/C-05 后 #77/#205 离开 WL-3-4、#71 转 可用 | 主线合入 变更清单 C-01（#71→WL-3-4）与 C-04/C-05（#77/#205→WL-2-4）并 rebuild 后复跑 check-merged-v1.1.mjs / check-link-targets.mjs |
| WL-3-4-G01 | [no-answer-solution] WL-3-4 的 7 条教材题全部 needs-repair（missing-answer、missing-solution）；样板题 TEXTBOOK-WL-143 题库 hasAnswer=false、hasSolution=false → 「处理路径」「核心判断依据」两面标 gap。隔离库另有同考点带解析候选（quiz.json QD-WL-LX-043-15、WL-TK-018 等），未准入、未挂 question-map，只作 P-402 修复参照，不能代填本题。 | P-402（修复）/ P-401（准入） | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| WL-3-4-G02 | [no-node-card] content/learning/node-card.json WL-3-4 nodes={}；content/knowledge/map.json WL-3-4 nodes=[] → 节内无知识点节点卡，涉及概念只能依节级 errors 与题型关键词（evidenceLevel=section）。 | P-402 / P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |
| WL-3-4-G03 | [no-exam-chain] 无 content/exam/intents／paths／skills 记录。 | P-206 | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |

- 说明：MAP-nn 取自 P-205 正式 v1.1 `gaps`（unitId=WL-3-4，6 条）；其余取自 P-209 `subjects[WL-3-4].gaps`（3 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。

## 运行路径

| 步骤 | 提供方 | 本样板是否已核 | 说明 |
| --- | --- | --- | --- |
| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | 阶段包 scope 含本节；todayPlan 实跑未核 |
| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | `subject=WL` + `sectionId=WL-3-4`；map.js 节存在（物理/节-3-4-力的合成和分解.md） |
| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：needs-repair 7；objective.mode=none |
| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |
| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |
| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |

## sourceRefs

- `盘点/项目体系/状态/P-214.json`｜项目状态与 lastReceipt
- `盘点/项目体系/回执/P-214/20261229-P214首棒-回执.md`｜P-214 首棒回执
- `盘点/项目体系/回执/P-210/边界与接口冻结.md`｜§4 运行卡 v1 字段（L52-L84）
- `盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`｜links/gaps（unitId=WL-3-4）
- `盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`｜subjects[WL-3-4]（九面、sectionStats、gaps）
- `应用/data/map.js`｜节 WL-3-4（书/章/标题/nodes）
- `content/learning/question-map.json`｜secId=WL-3-4（7 条）
- `content/learning/section-labs.json`｜secId=WL-3-4（1 条）
- `content/learning/node-card.json`｜sections[WL-3-4]（节点数 0）
- `应用/data/resources.js`｜resources 链接目标实体
- `content/indexes/tool-index.json`｜tool 链接目标实体
- `应用/data/labs.js`｜实验卡实体（WL-06/HX-LAB/SW-01）
- `盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md`｜六科对账表（旧口径 50，待切 v1.1）
- `盘点/项目体系/回执/P-214/物理学习节样板-WL-3-4.md`｜P-214 首棒交付
- `盘点/项目体系/回执/P-214/check-physics-sample.mjs`｜P-214 首棒交付

## 待补清单

| # | 字段 | 现状 | 归谁 | 解除条件 |
| --- | --- | --- | --- | --- |
| 1 | evidence.self | 未提供（本棒无自评证据） | P-214 | 下一棒运行卡如实填 self 字段；自评不计掌握 |
| 2 | 运行路径六步 | 均标「否（未实跑）」 | P-201/P-202/P-203/P-204/P-208 | 有实跑证据后逐步改「已核」并列证据 |
| 3 | gaps（P-209 来源行）impact/nextCheck | 待补（P-209 gaps 未给） | P-206/P-402/P-400（各 gap owner） | owner 回执后补两列 |
| 4 | nodes | map.js nodes=[]、node-card 为空（实测事实，非缺字段） | P-402 / P-206 | 节点与节点卡补齐 |
| 5 | 九面 2 面 gap | 「处理路径」「核心判断依据」缺（7 题无答案解析） | P-402 / P-401 | 补答案/解析并准入后重核九面 |
| 6 | cardStatus | 草案 v0.1，未落回正式回执目录 | P-214 | 确认后写入 `回执/P-214/`，符合冻结 §4 位置与 ≤3 主文件限制 |
===END===

## 2) 状态补丁｜状态/P-214.json

===PATCH target=状态/P-214.json mode=replace===
---OLD
  "nextAction": "首棒运行样板已交（回执/P-214/20261229-P214首棒-回执.md），校验 PASS；等 P-402/P-401/P-203/P-303 等外部缺口，暂无可做项。",
---NEW
  "nextAction": "首棒运行样板＋§4 运行卡已落（回执/P-214/WL-3-4-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、六步实跑、WL 7 题答案/解析（P-402/P-401）、九面 2 面 gap、nodes 空与 links 待修（P-301/P-312/P-402）。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-214.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-214.json mode=replace===
---OLD
      "id": "P-214-E01",
      "name": "物理书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "待启动"
---NEW
      "id": "P-214-E01",
      "name": "物理书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "进行中"
===END===

===PATCH target=状态/P-214.json mode=replace===
---OLD
      "id": "P-214-E05",
      "name": "物理学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-214-E05",
      "name": "物理学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===

## 3) 验收

- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs 回执/P-214` → 该科 `PASS`（需 P-200 复核脚本支持目录参数，已在 run-cards-draft 更新）。
- `Get-Content 状态/P-214.json -Raw | ConvertFrom-Json | Out-Null`（或 node 读 JSON.parse）→ 解析成功，`workItems` 中 P-214-E01、P-214-E05 为「进行中」，nextAction 含 `WL-3-4-学习节运行卡.md`。
- 全部六科完成后：`node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 PASS（exit 0）。