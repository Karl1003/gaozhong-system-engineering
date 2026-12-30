# P-210 六科证据链解锁清单（只读）

- 日期：2026-12-30
- 性质：**只读清单，不关闭任何格**；六科证据/回炉仍外部待闭，owner 动作全部标待核/待闭。
- 边界：只读 `content/learning/question-map.json`、`admission-status.json`、`types.json`、`content/quiz/banks/*` 与 `回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、既有 closeout；只写本目录；不改 content、状态、回执、应用。
- 口径：`question-map` 本身**无 kind 字段**；可判客观题 active 按 `banks item.kind ∈ {choice, multi}` 交叉核对；SX-4-4 active 29 条按既有 closeout 结论 + banks `kind=exercise` 记为 active 客观 0，kind 口径标 **待核**，不臆断。

## 0. 总盘（逐科计数；源：question-map.json）

| 节 | 科 | 项目 | 挂题总数 | active | needs-repair | quarantined | active 客观 | active 非客观 |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| YW-1-1 | 语文 | P-211 | 0 | 0 | 0 | 0 | 0 | 0 |
| YY-0-2 | 英语 | P-213 | 0 | 0 | 0 | 0 | 0 | 0 |
| SX-4-4 | 数学 | P-212 | 38 | 29 | 9 | 0 | 0 | 29 |
| WL-3-4 | 物理 | P-214 | 7 | 0 | 7 | 0 | 0 | 0 |
| HX-1-2 | 化学 | P-215 | 9 | 0 | 9 | 0 | 0 | 0 |
| SW-1-2 | 生物 | P-216 | 5 | 0 | 5 | 0 | 0 | 0 |
| **合计** | — | — | **59** | **29** | **30** | **0** | **0** | **29** |

- 全局只读事实：question-map 条目 815（active 32 / needs-repair 771 / quarantined 12）；unmapped 75（无 YW/YY 条目）。
- question-card-map.json 存在=`false`；六科 exam chain 均**未通**、候选全部**待核**；本清单不关闭任何格。

## 1. 逐科证据链与解锁路径

### 1.1 YW-1-1 语文（P-211）

- 节标题：沁园春·长沙（必修上册）
- question-map：total=0｜active=0｜needs-repair=0｜quarantined=0（源：`content/learning/question-map.json`，secId=YW-1-1）
- needs-repair 缺陷分布：无（0 条）
- needs-repair 具体题号（全部 0 条）：无
- needs-repair 题库缺项证据（banks）：无
- 可判客观题 active：0（activeTotal=0；active 题库 kind：无；无 active 条目，无需 kind 判定（question-map 计数 active=0 → active 客观=0））
- types 定义：无（types.json 无本节）；样例：deepen-KK.v1.json#items[57]（quarantine）
- exam chain：外部待闭（未通）｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 `P206-EXAM-0737`（候选：`P206-EXAM-0737`；reviewStatus=待核）
- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。

| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |
| --- | --- | --- | --- | --- |
| 修复/准入 | P-400 / P-402 / P-401 | P-400 先裁定隔离样例题 deepen-KK.v1.json#items[57]（沁园春长沙名句默写）准入；P-402/P-401 将其挂入 question-map（status=active、结构化字段齐全）并补 YW-1-1 题型定义（types.json 当前无本节）；当前 needs-repair 0 条可修、question-map 条目 0。 ｜缺：无 needs-repair 条目；缺口为 question-map 0 条/无 active、types.json 无 YW-1-1、样例题在隔离区未准入 | node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs | 待核（外部 owner 动作，未关闭） |
| 客观题准入 | P-400 / P-401 / P-402 | 准入/补齐 YW-1-1 至少 1 道可判客观题并写入 question-map active（当前 0 条；隔离样例题待准入）；P-401/主线合入 objective_attempt 写入并回传真实 attempt。 | question-map YW-1-1 active 客观≥1；node 回执/P-210/check-four-subjects.mjs；node 回执/P-203/check-samples.mjs | 待核（外部 owner 动作，未关闭） |
| 题卡映射 | P-206 / P-300 / P-401 | 在 content/knowledge/exam-structured/question-card-map.json 登记 YW-1-1 的题级 questionId 映射（当前文件不存在）；候选主卡 P206-EXAM-0737（reviewStatus=待核；候选 P206-EXAM-0737）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。 | question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs | 待核（题卡映射未确认） |
| 真实 attempt | P-401 / 主线 | 主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。 | 应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭 | 待核（主线运行态未合入） |
| 回炉依赖 | P-201 / P-204 | 待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。 | node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner） | 待闭（外部依赖，未关闭） |

- 本清单对 YW-1-1 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。

### 1.2 YY-0-2 英语（P-213）

- 节标题：Reading and Thinking（必修第一册）
- question-map：total=0｜active=0｜needs-repair=0｜quarantined=0（源：`content/learning/question-map.json`，secId=YY-0-2）
- needs-repair 缺陷分布：无（0 条）
- needs-repair 具体题号（全部 0 条）：无
- needs-repair 题库缺项证据（banks）：无
- 可判客观题 active：0（activeTotal=0；active 题库 kind：无；无 active 条目，无需 kind 判定（question-map 计数 active=0 → active 客观=0））
- types 定义：无（types.json 无本节）；样例：QJ-YY-YD-002-01（quarantine）
- exam chain：外部待闭（未通）｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 `P206-EXAM-0762`（候选：`P206-EXAM-0762`、`P206-EXAM-0760`；reviewStatus=待核）
- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。

| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |
| --- | --- | --- | --- | --- |
| 修复/准入 | P-400 / P-402 / P-401 | P-400 先裁定隔离样例题 QJ-YY-YD-002-01（First Impressions — Han Jing 第一天结束时的感受）准入；P-402/P-401 将其挂入 question-map（status=active、结构化字段齐全）并补 YY-0-2 题型定义（types.json 当前无本节）；当前 needs-repair 0 条可修、question-map 条目 0。 ｜缺：无 needs-repair 条目；缺口为 question-map 0 条/无 active、types.json 无 YY-0-2、样例题在隔离区未准入 | node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs | 待核（外部 owner 动作，未关闭） |
| 客观题准入 | P-400 / P-401 / P-402 | 准入/补齐 YY-0-2 至少 1 道可判客观题（当前 0 条；隔离样例题待准入）；P-401/主线合入 objective_attempt 并回传真实 attempt。 | question-map YY-0-2 active 客观≥1；node 回执/P-210/check-four-subjects.mjs；node 回执/P-203/check-samples.mjs | 待核（外部 owner 动作，未关闭） |
| 题卡映射 | P-206 / P-300 / P-401 | 在 content/knowledge/exam-structured/question-card-map.json 登记 YY-0-2 的题级 questionId 映射（当前文件不存在）；候选主卡 P206-EXAM-0762（reviewStatus=待核；候选 P206-EXAM-0762、P206-EXAM-0760）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。 | question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs | 待核（题卡映射未确认） |
| 真实 attempt | P-401 / 主线 | 主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。 | 应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭 | 待核（主线运行态未合入） |
| 回炉依赖 | P-201 / P-204 | 待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。 | node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner） | 待闭（外部依赖，未关闭） |

- 本清单对 YY-0-2 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。

### 1.3 SX-4-4 数学（P-212）

- 节标题：4.4 对数函数（必修第一册）
- question-map：total=38｜active=29｜needs-repair=9｜quarantined=0（源：`content/learning/question-map.json`，secId=SX-4-4）
- needs-repair 缺陷分布：`missing-answer+missing-solution` × 9
- needs-repair 具体题号（全部 9 条）：`TEXTBOOK-B-SX-413`、`TEXTBOOK-B-SX-421`、`TEXTBOOK-B-SX-429`、`TEXTBOOK-B-SX-434`、`TEXTBOOK-B-SX-435`、`TEXTBOOK-B-SX-438`、`TEXTBOOK-B-SX-446`、`TEXTBOOK-SX-60`、`TEXTBOOK-SX-62`
- needs-repair 题库缺项证据（banks）：`exercise`/教材习题 × 2（hasAnswer=false，hasSolution=false）；`exercise`/教材习题（人教B版） × 7（hasAnswer=false，hasSolution=false）
- 可判客观题 active：0（activeTotal=29；active 题库 kind：`exercise`/教材习题 × 5（hasAnswer=true，hasSolution=true）；`exercise`/教材习题（人教B版） × 24（hasAnswer=true，hasSolution=true）；待核（question-map 本身无 kind 字段；已引既有 closeout 结论：SX-4-4 active 29 全为教材主观题；banks 交叉核对 item.kind=exercise/教材习题，非 choice/multi 客观题 → 按既有口径 active 客观=0；若改“教材习题内可判客观子问”口径需另核））
- types 定义：有（5 型）；样例：TEXTBOOK-SX-57（active）
- exam chain：外部待闭（未通）｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 `P206-EXAM-0294`（候选：`P206-EXAM-0294`、`P206-EXAM-0311`、`P206-EXAM-0317`；reviewStatus=待核）
- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。

| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |
| --- | --- | --- | --- | --- |
| 修复/准入 | P-402 / P-401 | P-402 修复 SX-4-4 的 9 条 needs-repair（均缺 missing-answer + missing-solution：答案与解析；题号见本清单）；P-401 复核准入后 question-map status 转 active。 ｜缺：missing-answer、missing-solution（9 条，缺答案与解析） | 9 条 needs-repair 转 active 且 hasAnswer/hasSolution 齐全；node 回执/P-210/check-four-subjects.mjs | 待核（外部 owner 动作，未关闭） |
| 客观题准入 | P-401 / 主线 / P-203 | 按 P-203 归档候选回执/P-203/sx44-objective-samples-20plus.json（25 道：choice 17 / fill 8；status=candidate-pending-review、reviewStatus=待核）合入 SX-4-4 active 并写 question-map；或补足可判客观题使 active 客观≥1。 | node 回执/P-203/check-samples.mjs；node 回执/P-210/check-four-subjects.mjs | 待核（外部 owner 动作，未关闭） |
| 题卡映射 | P-206 / P-300 / P-401 | 在 content/knowledge/exam-structured/question-card-map.json 登记 SX-4-4 的题级 questionId 映射（当前文件不存在）；候选主卡 P206-EXAM-0294（reviewStatus=待核；候选 P206-EXAM-0294、P206-EXAM-0311、P206-EXAM-0317）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。 | question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs | 待核（题卡映射未确认） |
| 真实 attempt | P-401 / 主线 | 主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。 | 应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭 | 待核（主线运行态未合入） |
| 回炉依赖 | P-201 / P-204 | 待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。 | node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner） | 待闭（外部依赖，未关闭） |

- 本清单对 SX-4-4 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。

### 1.4 WL-3-4 物理（P-214）

- 节标题：4 力的合成和分解（必修第一册）
- question-map：total=7｜active=0｜needs-repair=7｜quarantined=0（源：`content/learning/question-map.json`，secId=WL-3-4）
- needs-repair 缺陷分布：`missing-answer+missing-solution` × 7
- needs-repair 具体题号（全部 7 条）：`TEXTBOOK-WL-143`、`TEXTBOOK-WL-144`、`TEXTBOOK-WL-145`、`TEXTBOOK-WL-146`、`TEXTBOOK-WL-147`、`TEXTBOOK-WL-148`、`TEXTBOOK-WL-149`
- needs-repair 题库缺项证据（banks）：`exercise`/教材习题 × 7（hasAnswer=false，hasSolution=false）
- 可判客观题 active：0（activeTotal=0；active 题库 kind：无；无 active 条目，无需 kind 判定（question-map 计数 active=0 → active 客观=0））
- types 定义：有（3 型）；样例：TEXTBOOK-WL-143（needs-repair）
- exam chain：外部待闭（未通）｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 `P206-EXAM-0380`（候选：`P206-EXAM-0380`、`P206-EXAM-0344`；reviewStatus=待核）
- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。

| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |
| --- | --- | --- | --- | --- |
| 修复/准入 | P-402 / P-401 | P-402 修复 WL-3-4 的 7 条 needs-repair（均缺 missing-answer + missing-solution：答案与解析，先 TEXTBOOK-WL-143）；补 WL-3-4 节点卡（当前无节点卡）；P-401 复核后转 active。 ｜缺：missing-answer、missing-solution（7 条，缺答案与解析）+ WL-3-4 无节点卡 | node 回执/P-214/check-physics-sample.mjs；node 回执/P-210/check-four-subjects.mjs | 待核（外部 owner 动作，未关闭） |
| 客观题准入 | P-402 / P-401 | 修复 7 条 needs-repair 转 active≥1 或补物理可判客观题；P-401/主线合入 objective_attempt 并回传真实 attempt。 | question-map WL-3-4 active 客观≥1；node 回执/P-214/check-physics-sample.mjs；node 回执/P-210/check-four-subjects.mjs | 待核（外部 owner 动作，未关闭） |
| 题卡映射 | P-206 / P-300 / P-401 | 在 content/knowledge/exam-structured/question-card-map.json 登记 WL-3-4 的题级 questionId 映射（当前文件不存在）；候选主卡 P206-EXAM-0380（reviewStatus=待核；候选 P206-EXAM-0380、P206-EXAM-0344）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。 | question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs | 待核（题卡映射未确认） |
| 真实 attempt | P-401 / 主线 | 主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。 | 应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭 | 待核（主线运行态未合入） |
| 回炉依赖 | P-201 / P-204 | 待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。 | node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner） | 待闭（外部依赖，未关闭） |

- 本清单对 WL-3-4 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。

### 1.5 HX-1-2 化学（P-215）

- 节标题：第二节 离子反应（必修第一册）
- question-map：total=9｜active=0｜needs-repair=9｜quarantined=0（源：`content/learning/question-map.json`，secId=HX-1-2）
- needs-repair 缺陷分布：`missing-answer+missing-solution` × 9
- needs-repair 具体题号（全部 9 条）：`TEXTBOOK-HX-167`、`TEXTBOOK-HX-168`、`TEXTBOOK-HX-169`、`TEXTBOOK-HX-170`、`TEXTBOOK-HX-171`、`TEXTBOOK-HX-172`、`TEXTBOOK-HX-173`、`TEXTBOOK-HX-174`、`TEXTBOOK-HX-181`
- needs-repair 题库缺项证据（banks）：`exercise`/教材习题 × 9（hasAnswer=false，hasSolution=false）
- 可判客观题 active：0（activeTotal=0；active 题库 kind：无；无 active 条目，无需 kind 判定（question-map 计数 active=0 → active 客观=0））
- types 定义：有（3 型）；样例：deepen-KK.v1.json#items[28]（quarantine）
- exam chain：外部待闭（未通）｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 `P206-EXAM-0004`（候选：`P206-EXAM-0004`、`P206-EXAM-0005`；reviewStatus=待核）
- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。

| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |
| --- | --- | --- | --- | --- |
| 修复/准入 | P-400 / P-402 / P-401 | P-400 裁定隔离样例题 deepen-KK.v1.json#items[28]（离子大量共存判断）准入，或由 P-402 修复 9 条 needs-repair（均缺 missing-answer + missing-solution）；并补 HX-1-2 三张空节点卡（电离方程式、自由移动的离子、原子守恒与电荷守恒）；P-401 复核转 active。 ｜缺：missing-answer、missing-solution（9 条，缺答案与解析）或隔离样例题待准入；三张空节点卡 | node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs | 待核（外部 owner 动作，未关闭） |
| 客观题准入 | P-400 / P-402 / P-401 | 准入隔离样例题或修复 9 条 needs-repair，使 HX-1-2 question-map active 客观≥1；P-401/主线合入 objective_attempt 并回传真实 attempt。 | question-map HX-1-2 active 客观≥1；node 回执/P-210/check-four-subjects.mjs | 待核（外部 owner 动作，未关闭） |
| 题卡映射 | P-206 / P-300 / P-401 | 在 content/knowledge/exam-structured/question-card-map.json 登记 HX-1-2 的题级 questionId 映射（当前文件不存在）；候选主卡 P206-EXAM-0004（reviewStatus=待核；候选 P206-EXAM-0004、P206-EXAM-0005）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。 | question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs | 待核（题卡映射未确认） |
| 真实 attempt | P-401 / 主线 | 主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。 | 应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭 | 待核（主线运行态未合入） |
| 回炉依赖 | P-201 / P-204 | 待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。 | node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner） | 待闭（外部依赖，未关闭） |

- 本清单对 HX-1-2 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。

### 1.6 SW-1-2 生物（P-216）

- 节标题：第2节 细胞的多样性和统一性（必修1）
- question-map：total=5｜active=0｜needs-repair=5｜quarantined=0（源：`content/learning/question-map.json`，secId=SW-1-2）
- needs-repair 缺陷分布：`missing-answer+missing-solution` × 5
- needs-repair 具体题号（全部 5 条）：`TEXTBOOK-SW-238`、`TEXTBOOK-SW-239`、`TEXTBOOK-SW-240`、`TEXTBOOK-SW-241`、`TEXTBOOK-SW-242`
- needs-repair 题库缺项证据（banks）：`exercise`/教材习题 × 5（hasAnswer=false，hasSolution=false）
- 可判客观题 active：0（activeTotal=0；active 题库 kind：无；无 active 条目，无需 kind 判定（question-map 计数 active=0 → active 客观=0））
- types 定义：有（3 型）；样例：deepen-KK.v1.json#items[40]（quarantine）
- exam chain：外部待闭（未通）｜questionId 映射=false｜confirmed=false｜usableAfterBackfill=false｜主候选 `P206-EXAM-0085`（候选：`P206-EXAM-0085`、`P206-EXAM-0059`；reviewStatus=待核）
- 回炉依赖（P-201 / P-204）：active 客观=0、真实 attempt 未写入 → 回炉仍外部待闭；须先解锁 active 客观题与真实 attempt。

| 环节 | owner | 最小动作 / 具体缺 what | 验收判据 / 命令 | 状态（待核口径） |
| --- | --- | --- | --- | --- |
| 修复/准入 | P-400 / P-402 / P-401 | P-400 裁定隔离样例题 deepen-KK.v1.json#items[40]（原核生物判断）准入，或由 P-402 修复 5 条 needs-repair（均缺 missing-answer + missing-solution）；并补 SW-1-2 节点卡（当前无节点卡）；P-401 复核转 active。 ｜缺：missing-answer、missing-solution（5 条，缺答案与解析）或隔离样例题待准入；SW-1-2 无节点卡 | node 回执/P-210/check-four-subjects.mjs；node 回执/P-200/check-p210-question-card-map.mjs | 待核（外部 owner 动作，未关闭） |
| 客观题准入 | P-400 / P-402 / P-401 | 准入隔离样例题或修复 5 条 needs-repair，使 SW-1-2 question-map active 客观≥1；P-401/主线合入 objective_attempt 并回传真实 attempt。 | question-map SW-1-2 active 客观≥1；node 回执/P-210/check-four-subjects.mjs | 待核（外部 owner 动作，未关闭） |
| 题卡映射 | P-206 / P-300 / P-401 | 在 content/knowledge/exam-structured/question-card-map.json 登记 SW-1-2 的题级 questionId 映射（当前文件不存在）；候选主卡 P206-EXAM-0085（reviewStatus=待核；候选 P206-EXAM-0085、P206-EXAM-0059）；P-401/主线合入 exam-chain 消费；无 questionId 映射前 exam chain 0/6 未通，不得写成已通。 | question-card-map.json 存在且该 questionId 有 confirmed primaryExamId；node 回执/P-200/check-p210-question-card-map.mjs | 待核（题卡映射未确认） |
| 真实 attempt | P-401 / 主线 | 主线合入 P-203 objective-attempt 写入与 E04 判分，接收真实答题/答错 attempt 证据；当前无真实 attempt，不得写成已通。 | 应用主线可回读真实 objective_attempt 记录；无真实 attempt 前证据/回炉仍外部待闭 | 待核（主线运行态未合入） |
| 回炉依赖 | P-201 / P-204 | 待本学科出现≥1道 active 客观题且 P-401/主线回传真实答错 attempt 后，P-204 dueQueue/回炉映射到 P-201 todayPlan 并过 v0.4；当前 active 客观=0、真实 attempt 未写入、exam chain 0/6 未通，回炉仍外部待闭。 | node 回执/P-201/check-today-plan.mjs（v0.4）+ P-204 次日真实回炉回执（尚待 owner） | 待闭（外部依赖，未关闭） |

- 本清单对 SW-1-2 的关闭效果：**不关闭任何格**；所有 owner 动作仍**待核/待闭**，不得写成已闭或 exam chain 已通。

## 2. 口径与未决（不得提前写已闭）

- **不关闭任何格**：本清单为只读证据链解锁清单，六科证据/回炉外部待闭状态不变。
- **SX-4-4 active 29 条**：question-map 仅给状态，无 kind 字段；既有 closeout 结论为“全为教材主观题”，banks 交叉核对 29 条均 `kind=exercise`（24 人教B版 + 5 教材习题），故 active 客观=0；若主线另定“教材习题内可判客观子问”口径，需另行待核。
- **YW-1-1 / YY-0-2**：question-map 条目 0（无 active/needs-repair/quarantined 条目），不是“needs-repair 已修完”；样例题仍在隔离区，需 P-400/P-401/P-402 准入并补挂。
- **needs-repair 30 条**：SX 9 + WL 7 + HX 9 + SW 5，缺陷均为 `missing-answer+missing-solution`（banks 对应 hasAnswer=false、hasSolution=false）；修复由 P-402/P-400、复核准入由 P-401，未完成前不得写成 active。
- **exam chain**：六科 0/6 未通，无 questionId 映射，12 条候选全部 `reviewStatus=待核`；P-206/P-300 落 question-card-map 前不得写成已通。
- **SX 25 道候选**：`回执/P-203/sx44-objective-samples-20plus.json` 为 `candidate-pending-review / reviewStatus=待核`，未合入 active；P-401/主线合入前不计为 active 客观题。
- **回炉**：P-201/P-204 依赖 active 客观题 + P-401/主线真实 attempt；当前均未具备，回炉仍外部待闭。
