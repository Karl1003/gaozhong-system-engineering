# P-210 六科「今日 / 学习节 / 证据 / 回炉」接口缺口逐科关闭清单

- 日期：2026-12-30
- 窗口：P-200 冲刺（只读核对；只写本子智能体目录）
- 数据源：`回执/P-200/proposals/20261230-P210六科接口单收口.json`、P-205 正式 v1.1 映射、P-201 契约 v0.4、P-208 阶段包 v0.1、`回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/`、P-211—P-216 首棒回执/状态、`content/knowledge/exam-structured/`、`content/learning/question-map.json`。
- 边界：未修改任何官方状态、回执、`content/**`、应用；未改归档 P-203/P-204/P-205；未改 P-209 冻结快照。

## 0. 总体结论

| 维度 | 已闭 | 可闭 | 外部待闭 | 说明 |
| --- | ---: | ---: | ---: | --- |
| 今日 | 1（SX-4-4） | 0 | 5（YW/YY/WL/HX/SW） | 仅 SX-4-4 同时有 P-208 scope/weekPlan/slice 与 P-201 v0.4 todayPlan 示例；其余未入阶段包排程或无 todayPlan 样本 |
| 学习节 | 0 | 6（全部） | 0（接口层） | 六科运行卡草案 v0.1 + check-run-cards PASS；P-205 v1.1 links 齐；正式落回 P-211—P-216、P-202 运行态与内容 owner 另列外部待办 |
| 证据 | 0 | 0 | 6（全部） | 六科均无可用 active 客观题：YW/YY 0 条、SX 29 active 但全主观题、WL 7/HX 9/SW 5 全 needs-repair；样例题 4 个在隔离区、WL 样板 needs-repair |
| 回炉 | 0 | 0 | 6（全部） | 无 active 客观题与真实 attempt，dueQueue 为空；P-204 候选未合主线；真实次日未复现 |
| 合计 | **1** | **6** | **17** | 24 个单元格（6 科 × 4 接口） |

状态口径（详见 JSON `statusLegend/statusRule`）：

- **已闭**：接口层所需契约/样本/验收命令已存在且只读复跑通过，无 P-200 侧待补接口项；下游应用实跑/内容治理仍可单列外部依赖。
- **可闭**：P-200 侧收口件（运行卡草案/接口单/提案/验收命令/样本）已备或可在本窗交付；正式落回与运行态由对应 owner 完成，未把草案写成正式完成。
- **外部待闭**：接口层缺口依赖其他 owner 的正式动作、数据、映射或 scope 变更，P-200 只能给出最小可执行接口单，不能越权代做。

## 1. P-206 回填后 exam chain 实际可用性（关键结论）

- 官方 `node 回执/P-206/check-exam-structured.mjs` 实跑：**PASS（通过 60 / 共 60，失败 0）**。
- 统计：`records=825`，`slices=7896`，`templateParts=1796`，`stepsSingle=99`，E04 文本块 `40293`，`maxBlock=118`，超阈值块 `0`；meta sha256 `65c5cb7630c66079c9684ec2c578ce3d0931f10697b9901c35c159a5336f9f4b`，schema sha256 `a0a36443f816beb58cc81e854fdd56787debc19c4a37e73d4846873de11d304a`。
- 映射核验：
  - 825 条记录字段仅 `schema,id,cardId,name,subject,boardId,source,original,flags,fields,reviewStatus`，**无 `questionId`、`sectionId`、`questionRef`、`examIds`、`questionCardMap` 任一字段**；全量 JSON 文本扫描上述映射字段 **0 命中**。
  - `content/knowledge/exam-structured/question-card-map.json` **不存在**；`content/learning/question-map.json` 是题目—节映射，不是题级考法卡映射。
  - 题卡直接命中 **0/6**；12 条候选（6 主 + 6 副）全部 `reviewStatus=待核`，其中 6 条缺 examples、主卡缺 examples 3 条（YY-0-2/HX-1-2/SW-1-2）。
- 结论：P-206 回填已提升考法卡数据质量且 60/60 通过，但**六科 exam chain 均未通，不得写成已通**；六科 `examChain` 统一标 **外部待闭**，owner=`P-206 / P-300 / P-401`。

## 2. 六科一览表

| 项目 | 节 | 科目 | 首棒 | 今日 | 学习节 | 证据 | 回炉 | 主候选卡 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P-211 | YW-1-1 | 语文 | 只读样板 | 外部待闭 | 可闭 | 外部待闭 | 外部待闭 | P206-EXAM-0737（待核） |
| P-212 | SX-4-4 | 数学 | 运行样板 PASS | 已闭 | 可闭 | 外部待闭 | 外部待闭 | P206-EXAM-0294（待核） |
| P-213 | YY-0-2 | 英语 | 只读样板 | 外部待闭 | 可闭 | 外部待闭 | 外部待闭 | P206-EXAM-0762（待核，缺 examples） |
| P-214 | WL-3-4 | 物理 | 运行样板 PASS | 外部待闭 | 可闭 | 外部待闭 | 外部待闭 | P206-EXAM-0380（待核） |
| P-215 | HX-1-2 | 化学 | 只读样板 | 外部待闭 | 可闭 | 外部待闭 | 外部待闭 | P206-EXAM-0004（待核，缺 examples） |
| P-216 | SW-1-2 | 生物 | 只读样板 | 外部待闭 | 可闭 | 外部待闭 | 外部待闭 | P206-EXAM-0085（待核，缺 examples） |

首棒现状：P-211—P-216 状态均为 `进行中`、`updatedAt=2026-12-29`、`workItems` 全部 `待启动`；P-212/P-214 交出运行样板与独立校验脚本 PASS，P-211/P-213/P-215/P-216 为只读样板回执；六科均未冒充完成。

## 3. 逐科接口关闭清单

### 3.1 P-211 语文 · YW-1-1 沁园春·长沙

- 首棒：`回执/P-211/20261229-P211首棒-只读样板回执.md`（只读样板，`node 回执/P-210/check-four-subjects.mjs` PASS）。
- 样本：`deepen-KK.v1.json#items[57]`「沁园春长沙名句默写」quarantine；question-map 0 条；links 4（可用1/待修0/待接0/无配套3）。
- gaps：YW-1-1-G01 `no-question-map-entry`、G02 `no-types-definition`、G03 `candidate-in-quarantine`；exam chain 未通（候选 `P206-EXAM-0737`，待核，非《沁园春·长沙》专属）。

| 接口 | 状态 | 现有可本窗收口项（接口/契约/提案/验收命令/样本） | 外部待闭（owner） | 最小可执行接口单 |
| --- | --- | --- | --- | --- |
| 今日 | 外部待闭 | P-201 v0.4 契约；本目录接口单；`node 回执/P-201/check-today-plan.mjs` PASS | P-208（scope 无 YW、weekPlan 仅 SX）；P-201（无 YW todayPlan 样本）；P-401（应用实跑） | `IF-YW-TODAY-01`：P-208 将 YW-1-1 加入 scope/weekPlan；P-201 产出 unitId=YW-1-1 的 todayPlan 样本，过 v0.4 校验 |
| 学习节 | 可闭 | 运行卡草案 `YW-1-1-学习节运行卡.md`；check-run-cards PASS；P-205 v1.1 links=4 一致 | P-211（落回运行卡、回写 workItems）；P-202（学习节运行态待启动）；P-400/P-402/P-401（准入+题+题型）；P-205/P-303/P-317（3 条无配套）；P-206/P-300（题卡映射） | `IF-YW-LEARN-01`：P-211 确认落回运行卡 v1；P-206/P-300 确认/否决 P206-EXAM-0737；P-205 跟踪无配套 |
| 证据 | 外部待闭 | P-203 objective-attempt 归档候选契约；本目录接口单；运行卡证据字段如实 none/[]/未提供 | P-400/P-401（样例题隔离未准入、question-map 0 条）；P-402/P-401/P-206（无题型定义）；P-206/P-300/P-401（无 questionId 映射）；P-401（objective_attempt 未合应用） | `IF-YW-EVID-01`：P-400 准入样例题→P-402/P-401 挂 question-map active+题型→P-206/P-300 落 question-card-map→P-401 接 objective_attempt |
| 回炉 | 外部待闭 | P-204 relearn-path 归档候选 + `todayPlan-回炉接口对接.md`；本目录接口单；`check-relearn-path`/`check-p204-todayplan-v02`/`check-today-plan` 命令 | P-400/P-402/P-401（无 active 客观题与真实 attempt）；P-401（P-204 候选未合应用、v0.4 emptyState 未对齐）；P-401（真实次日 NOT_READY） | `IF-YW-REV-01`：主线合入 P-203/P-204，YW 至少 1 道 active 客观题产生答错 attempt，次日生成 R1/R2 dueQueue 并过 P-201 v0.4 |

### 3.2 P-212 数学 · SX-4-4 4.4 对数函数

- 首棒：`回执/P-212/20261229-P212首棒-回执.md`（运行样板；`node 回执/P-212/check-math-sample.mjs` PASS：38 题，active 29/待修 9）。
- 样本：`TEXTBOOK-SX-57`「4.4 对数函数 习题 第1题（求定义域）」active（question-map 2026-12-27 主线异源复核）；links 5（可用2/待修2/待接1/无配套0）。
- gaps：SX-4-4-G01 `no-exam-chain`、G02 `needs-repair-items`；exam chain 未通（候选 `P206-EXAM-0294` 主、`P206-EXAM-0311`/`P206-EXAM-0317` 副，均待核）。

| 接口 | 状态 | 现有可本窗收口项（接口/契约/提案/验收命令/样本） | 外部待闭（owner） | 最小可执行接口单 |
| --- | --- | --- | --- | --- |
| 今日 | 已闭 | P-201 v0.4 契约 + `todayPlan.example.json`（SX-4-4 两条 R3、30/30 分钟）；P-208 stage-pack scope.SX.core=[SX-4-4]、weekPlan=[SX-4-4]、slice=SX-4-4；两项校验 PASS；本目录接口单 | P-401（应用今日页实跑未核）；P-202（学习节运行态待启动） | `IF-SX-TODAY-01`：主线用 P-208 SX-4-4 阶段包调用 P-201 v0.4，输出同形 todayPlan 并在今日页消费；过 `check-today-plan.mjs` |
| 学习节 | 可闭 | P-212 运行样板 `数学学习节样板-SX-4-4.md`；`check-math-sample.mjs` PASS；运行卡草案；P-205 v1.1 links=5 一致 | P-212（落回运行卡）；P-202（运行态）；P-402/P-401（9 条待修）；P-303/P-301/P-315（links 待修2/待接1）；P-206/P-300（题卡映射） | `IF-SX-LEARN-01`：P-212 落回运行卡 v1；P-401 主线推进 25 道客观候选合入（若排期）；P-206/P-300 确认 SX-GN-015 等映射 |
| 证据 | 外部待闭 | question-map 38 条（active 29/待修 9，事实）；P-203 25 道客观候选在 `sx44-objective-samples-20plus.json`（归档候选未合 active）；objective-attempt 候选契约；`check-samples.mjs` 命令 | P-401/主线/P-203（25 道候选未合 active，无客观样本）；P-402/P-401（9 条待修）；P-206/P-300/P-401（无 exam-chain 记录/questionId 映射）；P-401（objective_attempt 未合应用） | `IF-SX-EVID-01`：P-401 主线合入 25 道候选到 active；P-206/P-300 在 question-card-map 确认 TEXTBOOK-SX-57→P206-EXAM-0294（副 0311/0317）；P-401 合入 objective-attempt |
| 回炉 | 外部待闭 | P-204 relearn-path 归档候选 + todayPlan 接口文档；本目录接口单；P-204 候选校验命令 | P-401/主线/P-203（25 道候选未合 active，无真实错题 attempt）；P-401（P-204 未合应用、v0.4 对齐）；P-401（真实次日 NOT_READY） | `IF-SX-REV-01`：25 道候选落 active 并合入 P-204，SX-4-4 产生 1 条答错 attempt，次日 R1/R2 dueQueue 映射 todayPlan，过 v0.4 |

### 3.3 P-213 英语 · YY-0-2 Reading and Thinking

- 首棒：`回执/P-213/20261229-P213首棒-只读样板回执.md`（只读样板，`node 回执/P-210/check-four-subjects.mjs` PASS）。
- 样本：`QJ-YY-YD-002-01`「First Impressions — Han Jing 第一天结束时的感受」quarantine（`content/quarantine/quiz/quiz.json`）；question-map 0 条；links 4（全无配套）。
- gaps：YY-0-2-G01 `no-question-map-entry`、G02 `no-types-definition`、G03 `candidate-in-quarantine`；exam chain 未通（候选 `P206-EXAM-0762` 主 weak 缺 examples、`P206-EXAM-0760` 副 weak，均待核）。

| 接口 | 状态 | 现有可本窗收口项（接口/契约/提案/验收命令/样本） | 外部待闭（owner） | 最小可执行接口单 |
| --- | --- | --- | --- | --- |
| 今日 | 外部待闭 | P-201 v0.4 契约；本目录接口单；`check-today-plan.mjs` PASS | P-208（scope 无 YY）；P-201（无 YY todayPlan 样本）；P-401（应用实跑） | `IF-YY-TODAY-01`：P-208 新增 YY scope core=[YY-0-2] 与 weekPlan；P-201 产出 YY-0-2 todayPlan 样本，过 v0.4 |
| 学习节 | 可闭 | 运行卡草案 `YY-0-2-学习节运行卡.md`；check-run-cards PASS；P-205 v1.1 links=4 一致 | P-213（落回运行卡）；P-202（运行态）；P-400/P-402/P-401（准入+题+题型）；P-205/P-301/P-303/P-402（4 条全无配套）；P-206/P-300（题卡映射） | `IF-YY-LEARN-01`：P-213 落回运行卡 v1；P-205 跟踪 4 条无配套并明确至少 1 条可补；P-206/P-300 确认或否决 0762/0760 |
| 证据 | 外部待闭 | P-203 objective-attempt 归档候选契约；本目录接口单；运行卡证据字段如实 none/[]/未提供 | P-400/P-401（样例题隔离、question-map 0 条）；P-206/P-402/P-401（无题型定义）；P-206/P-300/P-401（无 questionId 映射）；P-401（objective_attempt 未合应用） | `IF-YY-EVID-01`：P-400 准入/补英语客观题→挂 question-map active+题型→P-206/P-300 明确阅读推断类映射并落 question-card-map→P-401 接 objective_attempt |
| 回炉 | 外部待闭 | P-204 relearn-path 归档候选 + todayPlan 接口文档；本目录接口单；P-204 候选校验命令 | P-400/P-402/P-401（无 active 客观题与真实 attempt）；P-401（P-204 未合应用、v0.4 对齐）；P-401（真实次日 NOT_READY） | `IF-YY-REV-01`：主线合入 P-203/P-204，YY 至少 1 道 active 客观题产生答错 attempt，次日 R1/R2 dueQueue 映射 todayPlan，过 v0.4 |

### 3.4 P-214 物理 · WL-3-4 4 力的合成和分解

- 首棒：`回执/P-214/20261229-P214首棒-回执.md`（运行样板；`node 回执/P-214/check-physics-sample.mjs` PASS：7 题全 needs-repair；section-labs WL-3-4→WL-06）。
- 样本：`TEXTBOOK-WL-143`「4 力的合成和分解 教材习题（合力范围与极值）」needs-repair（missing-answer、missing-solution）；question-map 7 条全 needs-repair；links 10（可用3/待修4/待接0/无配套3）。
- gaps：WL-3-4-G01 `no-answer-solution`、G02 `no-node-card`、G03 `no-exam-chain`；exam chain 未通（候选 `P206-EXAM-0380` 主、`P206-EXAM-0344` 副，均待核）。

| 接口 | 状态 | 现有可本窗收口项（接口/契约/提案/验收命令/样本） | 外部待闭（owner） | 最小可执行接口单 |
| --- | --- | --- | --- | --- |
| 今日 | 外部待闭 | P-201 v0.4 契约；P-208 scope.sections.WL.core=[WL-3-4]；本目录接口单；两项校验 PASS | P-208（weekPlan/slice 仍为 SX-4-4，无 WL todayPlan）；P-201（无 WL todayPlan 样本）；P-401（应用实跑） | `IF-WL-TODAY-01`：P-208 把 WL-3-4 加入 weekPlan 并切 slice；P-201 产出 WL-3-4 todayPlan 样本，过 v0.4 |
| 学习节 | 可闭 | P-214 运行样板 `物理学习节样板-WL-3-4.md`；`check-physics-sample.mjs` PASS；运行卡草案；P-205 v1.1 links=10 一致 | P-214（落回运行卡）；P-202（运行态）；P-402/P-401（7 题全待修+九面 2 gap）；P-402/P-206（无节点卡）；P-301/P-303/P-312/P-402（待修4/无配套3、资源错挂）；P-206/P-300（题卡映射） | `IF-WL-LEARN-01`：P-214 落回运行卡 v1；P-402/P-401 修 7 题并准入、补节点卡；P-301/P-303/P-312 解除深链缺口；P-206/P-300 确认题卡映射 |
| 证据 | 外部待闭 | question-map 7 条全 needs-repair（事实）；P-203 objective-attempt 归档候选契约；本目录接口单；`check-physics-sample.mjs` 命令 | P-402/P-401（7 条缺答案/解析）；P-402/P-206（无节点卡）；P-206/P-300/P-401（无 exam-chain 记录/questionId 映射）；P-401（objective_attempt 未合应用） | `IF-WL-EVID-01`：P-402 修 TEXTBOOK-WL-143 等 7 题、P-401 复核转 active 并补节点卡；P-206/P-300 确认 question-card-map（主 0380/副 0344）；P-401 接 objective-attempt |
| 回炉 | 外部待闭 | P-204 relearn-path 归档候选 + todayPlan 接口文档；本目录接口单；P-204 候选校验命令 | P-402/P-401（无 active 客观题与真实错题 attempt）；P-401（P-204 未合应用、v0.4 对齐）；P-401（真实次日 NOT_READY） | `IF-WL-REV-01`：P-402/P-401 转 active 后，主线合入 P-203/P-204，WL 至少 1 道 active 客观题答错生成 R1/R2 dueQueue，次日 todayPlan 过 v0.4 |

### 3.5 P-215 化学 · HX-1-2 第二节 离子反应

- 首棒：`回执/P-215/20261229-P215首棒-只读样板回执.md`（只读样板，`node 回执/P-210/check-four-subjects.mjs` PASS；HX 9 条全待修）。
- 样本：`deepen-KK.v1.json#items[28]`「离子大量共存判断」quarantine；question-map 9 条全 needs-repair；links 16（可用9/待修6/待接0/无配套1）。
- gaps：HX-1-2-G01 `candidate-in-quarantine`、G02 `needs-repair-items`、G03 `no-exam-chain`、G04 `empty-node-cards`；exam chain 未通（候选 `P206-EXAM-0004` 主缺 examples、`P206-EXAM-0005` 副，均待核）。

| 接口 | 状态 | 现有可本窗收口项（接口/契约/提案/验收命令/样本） | 外部待闭（owner） | 最小可执行接口单 |
| --- | --- | --- | --- | --- |
| 今日 | 外部待闭 | P-201 v0.4 契约；本目录接口单；`check-today-plan.mjs` PASS | P-208（scope HX 为空）；P-201（无 HX todayPlan 样本）；P-401（应用实跑） | `IF-HX-TODAY-01`：P-208 新增 HX scope core=[HX-1-2] 与 weekPlan；P-201 产出 HX-1-2 todayPlan 样本，过 v0.4 |
| 学习节 | 可闭 | 运行卡草案 `HX-1-2-学习节运行卡.md`；check-run-cards PASS；P-205 v1.1 links=16 一致；`check-four-subjects.mjs` PASS | P-215（落回运行卡）；P-202（运行态）；P-400/P-402/P-401（样例题隔离、9 题待修）；P-206/P-402（3 张空节点卡）；P-301/P-303/P-313/P-317/P-402（待修6/无配套1）；P-206/P-300（题卡映射） | `IF-HX-LEARN-01`：P-215 落回运行卡 v1；P-400/P-402/P-401 准入或修 9 题并补 3 节点卡；P-301/P-303/P-313 修复 6 条待修链接；P-206/P-300 确认题卡映射 |
| 证据 | 外部待闭 | question-map 9 条全 needs-repair（事实）；P-203 objective-attempt 归档候选契约；本目录接口单；`check-four-subjects.mjs` 命令 | P-400/P-402/P-401（样例题隔离或 9 题待修）；P-206/P-402（空节点卡）；P-206/P-300/P-401（无 exam-chain 记录/questionId 映射）；P-401（objective_attempt 未合应用） | `IF-HX-EVID-01`：P-400 裁定样例题准入或 P-402 修 9 题→active≥1；补 3 张空节点卡；P-206/P-300 确认 question-card-map（主 0004/副 0005）；P-401 接 objective-attempt |
| 回炉 | 外部待闭 | P-204 relearn-path 归档候选 + todayPlan 接口文档；本目录接口单；P-204 候选校验命令 | P-400/P-402/P-401（无 active 客观题与真实错题 attempt）；P-401（P-204 未合应用、v0.4 对齐）；P-401（真实次日 NOT_READY） | `IF-HX-REV-01`：先完成 HX 证据接口单；主线合入 P-203/P-204，HX 至少 1 道 active 客观题答错生成 R1/R2 dueQueue，次日 todayPlan 过 v0.4 |

### 3.6 P-216 生物 · SW-1-2 第2节 细胞的多样性和统一性

- 首棒：`回执/P-216/20261229-P216首棒-只读样板回执.md`（只读样板，`node 回执/P-210/check-four-subjects.mjs` PASS；SW 5 条全待修）。
- 样本：`deepen-KK.v1.json#items[40]`「原核生物判断」quarantine；question-map 5 条全 needs-repair；links 13（可用6/待修5/待接0/无配套2）。
- gaps：SW-1-2-G01 `candidate-in-quarantine`、G02 `needs-repair-items`、G03 `no-node-card`、G04 `no-exam-chain`；exam chain 未通（候选 `P206-EXAM-0085` 主缺 examples、`P206-EXAM-0059` 副，均待核）。

| 接口 | 状态 | 现有可本窗收口项（接口/契约/提案/验收命令/样本） | 外部待闭（owner） | 最小可执行接口单 |
| --- | --- | --- | --- | --- |
| 今日 | 外部待闭 | P-201 v0.4 契约；本目录接口单；`check-today-plan.mjs` PASS | P-208（scope SW 为空）；P-201（无 SW todayPlan 样本）；P-401（应用实跑） | `IF-SW-TODAY-01`：P-208 新增 SW scope core=[SW-1-2] 与 weekPlan；P-201 产出 SW-1-2 todayPlan 样本，过 v0.4 |
| 学习节 | 可闭 | 运行卡草案 `SW-1-2-学习节运行卡.md`；check-run-cards PASS；P-205 v1.1 links=13 一致；`check-four-subjects.mjs` PASS | P-216（落回运行卡）；P-202（运行态）；P-400/P-402/P-401（样例题隔离、5 题待修）；P-402/P-206（无节点卡）；P-301/P-303/P-314/P-317/P-402（待修5/无配套2）；P-206/P-300（题卡映射） | `IF-SW-LEARN-01`：P-216 落回运行卡 v1；P-400/P-402/P-401 准入或修 5 题并补节点卡；P-301/P-303/P-314 修复 5 条待修链接；P-206/P-300 确认题卡映射 |
| 证据 | 外部待闭 | question-map 5 条全 needs-repair（事实）；P-203 objective-attempt 归档候选契约；本目录接口单；`check-four-subjects.mjs` 命令 | P-400/P-402/P-401（样例题隔离或 5 题待修）；P-402/P-206（无节点卡）；P-206/P-300/P-401（无 exam-chain 记录/questionId 映射）；P-401（objective_attempt 未合应用） | `IF-SW-EVID-01`：P-400 裁定样例题准入或 P-402 修 5 题→active≥1；补节点卡；P-206/P-300 确认 question-card-map（主 0085/副 0059）；P-401 接 objective-attempt |
| 回炉 | 外部待闭 | P-204 relearn-path 归档候选 + todayPlan 接口文档；本目录接口单；P-204 候选校验命令 | P-400/P-402/P-401（无 active 客观题与真实错题 attempt）；P-401（P-204 未合应用、v0.4 对齐）；P-401（真实次日 NOT_READY） | `IF-SW-REV-01`：先完成 SW 证据接口单；主线合入 P-203/P-204，SW 至少 1 道 active 客观题答错生成 R1/R2 dueQueue，次日 todayPlan 过 v0.4 |

## 4. 外部 owner 归口（汇总）

| owner | 最小责任 |
| --- | --- |
| P-201 | todayPlan 契约/样本（WL/YW/YY/HX/SW 缺本节样本；v0.4 空窗日与 P-204 对齐） |
| P-202 | 学习节/跟课学/收口运行态（状态待启动） |
| P-203 | objective-attempt 候选实现归档；25 道 SX 客观候选验收材料（合入归 P-401/主线） |
| P-204 | relearn-path 候选与 todayPlan 接口（未合主线；真实次日未复现） |
| P-205 | 正式 v1.1 深链映射与 52 条 links 跟踪（含 17 待修/1 待接/13 无配套） |
| P-206 | 考法卡结构化与 exam-chain；回填已 PASS 60/60，但无 questionId 映射，需确认/落正式题卡映射 |
| P-208 | 阶段包 scope/weekPlan：目前仅 SX-4-4/WL-3-4 core，weekPlan 仅 SX-4-4；YW/YY/HX/SW 未入排程 |
| P-300 | 题级考法映射口径/正式 question-card-map（与 P-206/P-401） |
| P-301/P-303/P-312/P-313/P-314/P-315/P-317 | 工具/实验/模型/演示深链与条目 |
| P-400 | 隔离区样例题准入裁定（YW/YY/HX/SW） |
| P-401 / 主线 | 合入 P-203/P-204 候选、真实 attempt/次日回炉、应用运行态、content 准入 |
| P-402 | 修复 needs-repair 题、补题型/节点卡/内容治理（WL/HX/SW/SX/YW/YY） |
| P-211—P-216 | 各科运行卡确认落回官方回执、回写 workItems（当前全部待启动） |

## 5. 只读验收命令

已知基线（本窗实跑均 exit 0）：

- `node 回执/P-201/check-today-plan.mjs` → PASS（todayPlan v0.4）
- `node 回执/P-208/check-stage-pack-v01.mjs` → PASS（stage-pack v0.1）
- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/run-cards-draft/check-run-cards.mjs` → PASS（六科运行卡草案）
- `node 回执/P-200/check-p210-interface-closeout.mjs` → PASS（六节 52，映射 0/6，候选 12）
- `node 回执/P-210/check-four-subjects.mjs` → PASS（四科只读样板）
- `node 回执/P-200/check-p210-question-card-map.mjs` → PASS（6 节 / 12 候选 / 直接命中 0）
- `node 回执/P-206/check-exam-structured.mjs` → PASS（60/60，825 / 7896 / 1796 / 99 / 40293）
- 本清单校验：`node 回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/check-p210-six-subject-interface-closeout.mjs` → PASS（见 JSON 与本脚本输出）

## 6. 边界与未完成声明

- 本清单为只读收口清单：未改 `content/**`、`应用/**`、`回执/P-206/` 官方文件、`回执/P-209/prototype/v2-split/`、归档 P-203/P-204/P-205，亦未改任何项目状态。
- 六科 exam chain **0/6 未通**：P-206 回填与 60/60 通过只说明考法卡内容层通过，不等于题级映射存在；无 `questionId` 映射时不得写成已通。
- 六科学习节状态 `可闭` 仅指 P-200 侧运行卡草案/接口单/验收命令已备，不等于 P-211—P-216 正式回执已落盘、P-202 已运行或学习节已可端到端使用。
- 六科证据/回炉均 `外部待闭`：无 active 客观题与真实 attempt 前，不写“已通/已具备回炉”。