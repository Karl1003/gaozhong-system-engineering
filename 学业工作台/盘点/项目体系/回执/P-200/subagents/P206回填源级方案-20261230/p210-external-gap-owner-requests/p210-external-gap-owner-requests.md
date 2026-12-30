# P-210 六科外部接口缺口按 owner 催办单（17 格 · 只读草案）

- 日期：2026-12-30
- 窗口：P-200 16:05 冲刺
- 性质：只读催办草案；只写本子目录；不改官方状态、回执、提案、content、应用
- 来源：
  - closeout JSON：`回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.json`
  - closeout MD：`回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.md`
  - 正式提案：`回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`

## 总览

| 口径 | 数量 | 说明 |
|---|---:|---|
| closeout 外部待闭格 | 17 | 一格只归一个主责 owner 组，协同 owner 另列 |
| 今日 | 5 | YW/YY/WL/HX/SW 今日排程 |
| 证据 | 6 | 六科证据接口 |
| 回炉 | 6 | 六科回炉/次日链路 |
| 标“待核” | 17 | 17 格全部待核，owner 回执/验收前不得写已闭 |
| questionId 映射 | 0/6 科 | exam chain 0/6 未通，不得写成已通 |

按主责 owner 分组：P-208 5 格、P-400 4 格、P-402 1 格、P-401 / 主线 7 格。

### owner 分组索引

| owner 组 | 主责 | 格数 | IF 编号 | 协同 owner |
|---|---|---:|---|---|
| P-208 | P-208 | 5 | IF-YW-TODAY-01、IF-YY-TODAY-01、IF-WL-TODAY-01、IF-HX-TODAY-01、IF-SW-TODAY-01 | P-201、P-401 / 主线 |
| P-400 | P-400 | 4 | IF-YW-EVID-01、IF-YY-EVID-01、IF-HX-EVID-01、IF-SW-EVID-01 | P-402、P-401 / 主线、P-206、P-300 |
| P-402 | P-402 | 1 | IF-WL-EVID-01 | P-401 / 主线、P-206、P-300 |
| P-401 / 主线 | P-401 / 主线 | 7 | IF-SX-EVID-01、IF-YW-REV-01、IF-SX-REV-01、IF-YY-REV-01、IF-WL-REV-01、IF-HX-REV-01、IF-SW-REV-01 | P-203、P-204、P-201、P-402、P-400、P-206、P-300 |

### owner 状态与最近回执（只读，状态以 `状态/P-*.json` 为准）

| owner | 状态 | updatedAt | 最近回执 | 回执状态 |
|---|---|---|---|---|
| P-208 | 进行中 | 2026-12-29 | `回执/P-208/20261229-P208契约v0.1-更新回执.md` | 存在 |
| P-400 | 进行中 | 2026-12-30 | `回执/P-400/20261230-第六十四次接力-冲刺续-合入演练.md` | 存在 |
| P-402 | 待命 | 2026-12-28 | — | 待核 |
| P-401 | 待启动 | 2026-12-27 | — | 待核 |
| P-201 | 进行中 | 2026-12-29 | `回执/P-201/20261229-P201契约v0.4-空窗日emptyState.md` | 存在 |
| P-203 | 待命 | 2026-12-30 | `回执/P-203/20261229-第六棒-候选参考实现-回执.md` | 存在 |
| P-204 | 待命 | 2026-12-30 | `回执/P-204/20261229-第五棒-合入交接与v02联调-回执.md` | 存在 |
| P-205 | 待命 | 2026-12-30 | `回执/P-205/20261229-第七棒-正式v1.1落盘回执.md` | 存在 |
| P-206 | 已完成 | 2026-12-30 | `回执/P-200/20261230-P206回填29条执行回执.md` | 存在 |
| P-300 | 进行中 | 2026-12-30T15:51:04+08:00 | `回执/P-300/20261230-冲刺-公式库缺口表v1.md` | 存在 |
| P-202 | 待启动 | 2026-12-27 | — | 待核 |

> 项目总表（`项目总表.json`，schema `shouzhong/project-portfolio/v2`，version `0.5.8`，date `2026-12-30`）中的项目状态字段多为旧的“待启动”，仅作参考；本单以 `状态/P-*.json` 为准。

---

## 一、P-208 组：阶段包 scope / weekPlan（5 格 · 今日排程）

**催办主题**：P-208 阶段包 scope / weekPlan（今日排程）
**主责 owner**：P-208（状态：进行中；最近回执：`回执/P-208/20261229-P208契约v0.1-更新回执.md`）
**协同**：P-201（进行中；最近回执 `回执/P-201/20261229-P201契约v0.4-空窗日emptyState.md`）、P-401 / 主线（待启动；无最近回执，**待核**）
**共同验收命令**：`node 回执/P-201/check-today-plan.mjs`；`node 回执/P-208/check-stage-pack-v01.mjs`
**当前共同事实**：`回执/P-208/stage-pack.example.v0.1.json` 中仅数学 SX-4-4 有完整 scope/weekPlan/slice；`回执/P-201/todayPlan.example.json` 仅有 SX-4-4 示例（2 items，30/30 分钟）。

### IF-YW-TODAY-01（YW-1-1 · P-211 语文）

- **当前缺口事实/证据路径**
  - YW-TODAY-E1（P-208，interface）：stage-pack.scope.sections 无 YW，weekPlan.units 只有 SX-4-4；YW-1-1 未进入今日排程。证据：`回执/P-208/stage-pack.example.v0.1.json`
  - YW-TODAY-E2（P-201，interface）：todayPlan 无 YW-1-1 示例/实际输出。证据：`回执/P-201/todayPlan.example.json`、`回执/P-201/todayPlan-contract-v0.4.md`
  - YW-TODAY-E3（P-401 / 主线，runtime）：应用今日页未实跑消费 YW-1-1 todayPlan。证据：`回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、`状态/P-401.json`（待核）
- **向 owner 的最小请求**：P-208 在 stage-pack v0.1 中将 YW-1-1 加入 scope.sections.YW.core 与 weekPlan.units；P-201 据此产出 unitId=YW-1-1、reasonCode=R3、source=slice 的 todayPlan 最小样本；P-401 主线接入今日页消费。
- **验收判据/命令**：P-208 阶段包 scope 含 YW-1-1 且 weekPlan 含 YW-1-1；P-201 样本 items≥1、unitId=YW-1-1、字段/枚举/分钟/空窗日规则过 v0.4；P-401 回传今日页实跑截图/日志 → `node 回执/P-201/check-today-plan.mjs`；`node 回执/P-208/check-stage-pack-v01.mjs`
- **是否待核**：**是（待核）** — P-208 未扩 YW scope、P-201 无 YW todayPlan 样本；待 owner 回执后复跑两项校验。

### IF-YY-TODAY-01（YY-0-2 · P-213 英语）

- **当前缺口事实/证据路径**
  - YY-TODAY-E1（P-208，interface）：stage-pack.scope.sections 无 YY，YY-0-2 未入排程。证据：`回执/P-208/stage-pack.example.v0.1.json`
  - YY-TODAY-E2（P-201，interface）：无 YY-0-2 todayPlan 样本/实际输出。证据：`回执/P-201/todayPlan.example.json`、`回执/P-201/todayPlan-contract-v0.4.md`
  - YY-TODAY-E3（P-401 / 主线，runtime）：应用今日页未实跑消费 YY-0-2 todayPlan。证据：`回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、`状态/P-401.json`（待核）
- **向 owner 的最小请求**：P-208 新增 scope.sections.YY={core:[\"YY-0-2\"],safe:[]} 且 weekPlan.units 加入 YY-0-2；P-201 产出 unitId=YY-0-2 的最小 todayPlan 样本；P-401 主线接入今日页消费。
- **验收判据/命令**：P-208 阶段包 scope 含 YY-0-2 且 weekPlan 含 YY-0-2；P-201 样本 items≥1、unitId=YY-0-2、过 v0.4；P-401 回传实跑证据 → `node 回执/P-201/check-today-plan.mjs`；`node 回执/P-208/check-stage-pack-v01.mjs`
- **是否待核**：**是（待核）** — P-208 未列 YY scope、P-201 无 YY todayPlan 样本；待 owner 回执后复核。

### IF-WL-TODAY-01（WL-3-4 · P-214 物理）

- **当前缺口事实/证据路径**
  - WL-TODAY-E1（P-208，interface）：stage-pack weekPlan.units 只有 SX-4-4、slice=SX-4-4；WL-3-4 虽在 scope core 但未排入今日计划。证据：`回执/P-208/stage-pack.example.v0.1.json`
  - WL-TODAY-E2（P-201，interface）：无 WL-3-4 todayPlan 样本/实际输出。证据：`回执/P-201/todayPlan.example.json`、`回执/P-201/todayPlan-contract-v0.4.md`
  - WL-TODAY-E3（P-401 / 主线，runtime）：应用今日页未实跑消费 WL-3-4 todayPlan。证据：`回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、`状态/P-401.json`（待核）
- **向 owner 的最小请求**：P-208 把 WL-3-4 加入 weekPlan.units 并提供 WL-3-4 slice 配置（或两节配置）；P-201 产出 unitId=WL-3-4 的 todayPlan 样本；P-401 主线接入今日页消费。
- **验收判据/命令**：P-208 scope/weekPlan/slice 均含 WL-3-4；P-201 样本 items≥1、unitId=WL-3-4、过 v0.4；P-401 回传实跑证据 → `node 回执/P-208/check-stage-pack-v01.mjs`；`node 回执/P-201/check-today-plan.mjs`
- **是否待核**：**是（待核）** — P-208 weekPlan/slice 仍为 SX-4-4、P-201 无 WL todayPlan 样本；待 owner 回执后复核。

### IF-HX-TODAY-01（HX-1-2 · P-215 化学）

- **当前缺口事实/证据路径**
  - HX-TODAY-E1（P-208，interface）：stage-pack.scope.sections.HX 为空，HX-1-2 未入排程。证据：`回执/P-208/stage-pack.example.v0.1.json`
  - HX-TODAY-E2（P-201，interface）：无 HX-1-2 todayPlan 样本/实际输出。证据：`回执/P-201/todayPlan.example.json`、`回执/P-201/todayPlan-contract-v0.4.md`
  - HX-TODAY-E3（P-401 / 主线，runtime）：应用今日页未实跑消费 HX-1-2 todayPlan。证据：`回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、`状态/P-401.json`（待核）
- **向 owner 的最小请求**：P-208 新增 scope.sections.HX={core:[\"HX-1-2\"],safe:[]} 且 weekPlan.units 加入 HX-1-2；P-201 产出 unitId=HX-1-2 的 todayPlan 样本；P-401 主线接入今日页消费。
- **验收判据/命令**：P-208 阶段包 scope 含 HX-1-2 且 weekPlan 含 HX-1-2；P-201 样本 items≥1、unitId=HX-1-2、过 v0.4；P-401 回传实跑证据 → `node 回执/P-201/check-today-plan.mjs`；`node 回执/P-208/check-stage-pack-v01.mjs`
- **是否待核**：**是（待核）** — P-208 HX scope 为空、P-201 无 HX todayPlan 样本；待 owner 回执后复核。

### IF-SW-TODAY-01（SW-1-2 · P-216 生物）

- **当前缺口事实/证据路径**
  - SW-TODAY-E1（P-208，interface）：stage-pack.scope.sections.SW 为空，SW-1-2 未入排程。证据：`回执/P-208/stage-pack.example.v0.1.json`
  - SW-TODAY-E2（P-201，interface）：无 SW-1-2 todayPlan 样本/实际输出。证据：`回执/P-201/todayPlan.example.json`、`回执/P-201/todayPlan-contract-v0.4.md`
  - SW-TODAY-E3（P-401 / 主线，runtime）：应用今日页未实跑消费 SW-1-2 todayPlan。证据：`回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md`、`状态/P-401.json`（待核）
- **向 owner 的最小请求**：P-208 新增 scope.sections.SW={core:[\"SW-1-2\"],safe:[]} 且 weekPlan.units 加入 SW-1-2；P-201 产出 unitId=SW-1-2 的 todayPlan 样本；P-401 主线接入今日页消费。
- **验收判据/命令**：P-208 阶段包 scope 含 SW-1-2 且 weekPlan 含 SW-1-2；P-201 样本 items≥1、unitId=SW-1-2、过 v0.4；P-401 回传实跑证据 → `node 回执/P-201/check-today-plan.mjs`；`node 回执/P-208/check-stage-pack-v01.mjs`
- **是否待核**：**是（待核）** — P-208 SW scope 为空、P-201 无 SW todayPlan 样本；待 owner 回执后复核。

---

## 二、P-400 组：后准入与样例题裁定（4 格 · 证据接口）

**催办主题**：P-400 后准入与样例题裁定（证据接口）
**主责 owner**：P-400（状态：进行中；最近回执：`回执/P-400/20261230-第六十一次接力-冲刺续-M12C1根目录数据meta.md`）
**协同**：P-402（待命；无最近回执，**待核**）、P-401 / 主线（待启动；无最近回执，**待核**）、P-206（已完成；最近回执 `回执/P-200/20261230-P206回填29条执行回执.md`）、P-300（进行中；最近回执 `回执/P-300/20261230-冲刺-解题台题型缺口表v1.md`）
**当前共同事实**：六科 `content/learning/question-map.json` 无 active 客观题；`content/knowledge/exam-structured/` 825 条无 questionId/sectionId 映射字段，无 `question-card-map.json`；12 条题卡候选全部 `reviewStatus=待核`（语文 0737；英语 0762/0760；化学 0004/0005；生物 0085/0059）；exam chain 0/6 未通。

### IF-YW-EVID-01（YW-1-1 · P-211 语文）

- **当前缺口事实/证据路径**
  - YW-EVID-E1（P-400 / P-401，content）：样例题 deepen-KK.v1.json#items[57] 仅在隔离区；question-map 0 条。证据：`content/quarantine/quiz/deepen-KK.v1.json`、`content/learning/question-map.json`
  - YW-EVID-E2（P-402 / P-401 / P-206，content）：无 YW-1-1 题型定义（types.json 无本节）。证据：`content/learning/types.json`
  - YW-EVID-E3（P-206 / P-300 / P-401，interface）：exam chain 无 questionId/sectionId 映射；P206-EXAM-0737 仅候选待核且非专属。证据：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`
  - YW-EVID-E4（P-401 / 主线，runtime）：P-203 objective-attempt 候选参考实现未合入应用，真实答题证据未写入。证据：`回执/P-203/candidates/objective-attempt.mjs`
- **向 owner 的最小请求**：P-400 裁定样例题 `deepen-KK.v1.json#items[57]` 准入（或 P-402/P-401 补语文客观题）；P-402/P-401 将样例题/补题挂 question-map active 并补 YW-1-1 题型定义；P-206/P-300 在 `question-card-map.json` 登记该题 primaryExamId（候选 P206-EXAM-0737）并明确状态（confirmed 前保持待核）；P-401 按 objective-attempt 契约接真实答题写入。
- **验收判据/命令**：样例题准入且 question-map YW-1-1 active≥1、objective.sampleIds 非空；`question-card-map.json` 存在且该 questionId 有 primaryExamId、状态明确；真实 attempt 可由 objective-attempt 判分写入 → `node 回执/P-210/check-four-subjects.mjs`；`node 回执/P-200/check-p210-question-card-map.mjs`
- **是否待核**：**是（待核）** — 样例题隔离、question-map 0 条、候选 P206-EXAM-0737 待核；无 questionId 映射，exam chain 0/6 未通。

### IF-YY-EVID-01（YY-0-2 · P-213 英语）

- **当前缺口事实/证据路径**
  - YY-EVID-E1（P-400 / P-401，content）：样例题 QJ-YY-YD-002-01 在隔离区；question-map 0 条。证据：`content/quarantine/quiz/quiz.json`、`content/learning/question-map.json`
  - YY-EVID-E2（P-206 / P-402 / P-401，content）：YY-0-2 无题型定义。证据：`content/learning/types.json`
  - YY-EVID-E3（P-206 / P-300 / P-401，interface）：examChain 无 questionId 映射；候选 2 条均 weak、待核。证据：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`
  - YY-EVID-E4（P-401 / 主线，runtime）：objective_attempt 未合应用，无真实答题证据。证据：`回执/P-203/candidates/objective-attempt.mjs`
- **向 owner 的最小请求**：P-400 裁定 QJ-YY-YD-002-01 准入（或 P-402/P-401 补英语客观题）；P-402/P-401 挂 question-map active 并补 YY-0-2 题型定义；P-206/P-300 明确阅读推断类映射口径（P206-EXAM-0762/0760 二选一或否决）并落 `question-card-map.json`；P-401 接入 objective_attempt。
- **验收判据/命令**：样例题准入或补题，question-map YY-0-2 active≥1、objective.sampleIds 非空；`question-card-map.json` 对该题有明确结论（confirmed 或明确未确认）；真实 attempt 可由 objective-attempt 写入 → `node 回执/P-210/check-four-subjects.mjs`；`node 回执/P-200/check-p210-question-card-map.mjs`
- **是否待核**：**是（待核）** — 样例题隔离、question-map 0 条、候选 2 条 weak 待核；无 questionId 映射，exam chain 0/6 未通。

### IF-HX-EVID-01（HX-1-2 · P-215 化学）

- **当前缺口事实/证据路径**
  - HX-EVID-E1（P-400 / P-402 / P-401，content）：样例题 `deepen-KK.v1.json#items[28]` 在隔离区或 9 条 needs-repair；question-map active=0。证据：`content/learning/question-map.json`、`content/quarantine/quiz/deepen-KK.v1.json`
  - HX-EVID-E2（P-206 / P-402，content）：HX-1-2 三个节点节点卡为空（电离方程式、自由移动的离子、原子守恒与电荷守恒）。证据：`content/learning/node-card.json`
  - HX-EVID-E3（P-206 / P-300 / P-401，interface）：无 exam-chain 记录；无 questionId 映射；候选 P206-EXAM-0004/0005 待核。证据：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`
  - HX-EVID-E4（P-401 / 主线，runtime）：objective-attempt 未合应用。证据：`回执/P-203/candidates/objective-attempt.mjs`
- **向 owner 的最小请求**：P-400 裁定 `deepen-KK.v1.json#items[28]` 准入或 P-402/P-401 修复 9 条 needs-repair 至 question-map active≥1；P-402/P-206 补 3 张空节点卡；P-206/P-300 在 `question-card-map.json` 登记样例题 primaryExamId=P206-EXAM-0004（0005 副卡或否决）；P-401 接 objective-attempt。
- **验收判据/命令**：HX-1-2 question-map active≥1、objective.sampleIds 非空；3 张空节点卡非空；`question-card-map.json` 对该题有明确映射结论；真实 attempt 可由 objective-attempt 写入 → `node 回执/P-210/check-four-subjects.mjs`；`node 回执/P-200/check-p210-question-card-map.mjs`
- **是否待核**：**是（待核）** — 样例题隔离/9 条待修、3 张空节点卡、候选 P206-EXAM-0004/0005 待核；无 questionId 映射，exam chain 0/6 未通。

### IF-SW-EVID-01（SW-1-2 · P-216 生物）

- **当前缺口事实/证据路径**
  - SW-EVID-E1（P-400 / P-402 / P-401，content）：样例题 `deepen-KK.v1.json#items[40]` 在隔离区或 5 条 needs-repair；question-map active=0。证据：`content/learning/question-map.json`、`content/quarantine/quiz/deepen-KK.v1.json`
  - SW-EVID-E2（P-402 / P-206，content）：SW-1-2 无节点卡（node-card nodes={}, map nodes=[]）。证据：`content/learning/node-card.json`
  - SW-EVID-E3（P-206 / P-300 / P-401，interface）：无 exam-chain 记录；无 questionId 映射；候选 P206-EXAM-0085/0059 待核。证据：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`
  - SW-EVID-E4（P-401 / 主线，runtime）：objective-attempt 未合应用。证据：`回执/P-203/candidates/objective-attempt.mjs`
- **向 owner 的最小请求**：P-400 裁定 `deepen-KK.v1.json#items[40]` 准入或 P-402/P-401 修复 5 条 needs-repair 至 question-map active≥1；P-402/P-206 补 SW-1-2 节点卡；P-206/P-300 在 `question-card-map.json` 登记样例题 primaryExamId=P206-EXAM-0085（0059 副卡或否决）；P-401 接 objective-attempt。
- **验收判据/命令**：SW-1-2 question-map active≥1、objective.sampleIds 非空；节点卡非空；`question-card-map.json` 对该题有明确映射结论；真实 attempt 可由 objective-attempt 写入 → `node 回执/P-210/check-four-subjects.mjs`；`node 回执/P-200/check-p210-question-card-map.mjs`
- **是否待核**：**是（待核）** — 样例题隔离/5 条待修、无节点卡、候选 P206-EXAM-0085/0059 待核；无 questionId 映射，exam chain 0/6 未通。

---

## 三、P-402 组：六科内容包（1 格 · 证据接口）

**催办主题**：P-402 六科内容包（待修题/节点卡修复）
**主责 owner**：P-402（状态：待命；updatedAt 2026-12-28；无 lastReceipt、无 `回执/P-402` 目录 → 最近回执**待核**）
**协同**：P-401 / 主线（待启动；无最近回执，**待核**）、P-206（已完成）、P-300（进行中）

### IF-WL-EVID-01（WL-3-4 · P-214 物理）

- **当前缺口事实/证据路径**
  - WL-EVID-E1（P-402 / P-401，content）：7 条教材题全部 missing-answer/missing-solution（含 TEXTBOOK-WL-143）。证据：`content/learning/question-map.json`
  - WL-EVID-E2（P-402 / P-206，content）：WL-3-4 无节点卡。证据：`content/learning/node-card.json`
  - WL-EVID-E3（P-206 / P-300 / P-401，interface）：无 exam-chain intent/path/skill；无 questionId 映射；候选 P206-EXAM-0380/0344 待核。证据：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`
  - WL-EVID-E4（P-401 / 主线，runtime）：objective-attempt 未合应用。证据：`回执/P-203/candidates/objective-attempt.mjs`
- **向 owner 的最小请求**：P-402 修复 WL-3-4 的 7 条教材题答案/解析（先 TEXTBOOK-WL-143）并补 WL-3-4 节点卡；P-401 复核转 active；P-206/P-300 在 `question-card-map.json` 登记 TEXTBOOK-WL-143 主挂 P206-EXAM-0380（0344 副卡或否决）；P-401 接 objective-attempt。P-402 无最近回执，本格先以状态文件与缺口语义为准，**待核**。
- **验收判据/命令**：TEXTBOOK-WL-143 等 7 题转 active、hasAnswer/hasSolution 齐全；WL-3-4 节点卡非空；`question-card-map.json` 对该题有明确映射结论；真实 attempt 可由 objective-attempt 写入 → `node 回执/P-214/check-physics-sample.mjs`；`node 回执/P-200/check-p210-question-card-map.mjs`
- **是否待核**：**是（待核）** — 7 条 needs-repair、无节点卡、候选 P206-EXAM-0380/0344 待核；P-402 无最近回执；exam chain 0/6 未通。

---

## 四、P-401 / 主线 组：证据合入、回炉与次日链路（7 格）

**催办主题**：P-401 / 主线（证据合入、回炉与次日链路）
**主责 owner**：P-401 / 主线（状态：待启动；updatedAt 2026-12-27；无 lastReceipt、无 `回执/P-401` 目录 → 最近回执**待核**）
**协同**：P-203（待命；最近回执 `回执/P-203/20261229-第六棒-候选参考实现-回执.md`）、P-204（待命；最近回执 `回执/P-204/20261229-第五棒-合入交接与v02联调-回执.md`）、P-201（进行中）、P-402（待命，无最近回执，**待核**）、P-400（进行中）、P-206（已完成）、P-300（进行中）
**当前共同事实**：P-204 `check-nextday-ready.mjs` 为 NOT_READY（真实次日未取到证据）；P-204 `relearn-path.mjs` 未合入应用；P-201 v0.4 与 P-204 v0.2 映射未对齐；P-203 `objective-attempt.mjs` 未合应用。

### IF-SX-EVID-01（SX-4-4 · P-212 数学）

- **当前缺口事实/证据路径**
  - SX-EVID-E1（P-401 / 主线 / P-203，content）：P-203 25 道客观候选未合入 active，question-map 无 reviewStatus/客观样本可挂。证据：`回执/P-203/sx44-objective-samples-20plus.json`、`content/learning/question-map.json`
  - SX-EVID-E2（P-402 / P-401，content）：SX-4-4 9 条 needs-repair（missing-answer、missing-solution）。证据：`content/learning/question-map.json`
  - SX-EVID-E3（P-206 / P-300 / P-401，interface）：TEXTBOOK-SX-57 无 exam-chain intent/path/skill 记录；exam-structured 无 questionId 映射；候选 3 条待核。证据：`回执/P-200/proposals/20261230-P210题卡映射建议-草案.json`
  - SX-EVID-E4（P-401 / 主线，runtime）：P-203 objective-attempt 未合入应用，真实答题证据未写入。证据：`回执/P-203/candidates/objective-attempt.mjs`
- **向 owner 的最小请求**：P-401/主线按合入清单把 P-203 25 道 SX-4-4 客观候选合入 active 并写 question-map 正式题号；P-402/P-401 修 9 条 needs-repair；P-206/P-300 在 `question-card-map.json` 确认 TEXTBOOK-SX-57→P206-EXAM-0294（副 0311/0317）；P-401 合入 objective-attempt 并回传真实 attempt。
- **验收判据/命令**：SX-4-4 question-map active 客观题≥1、objective.sampleIds 非空；`question-card-map.json` 对该题 confirmed 映射（主卡 P206-EXAM-0294）；真实 attempt 可由 objective-attempt 写入；无 questionId 映射不得写 exam chain 已通 → `node 回执/P-203/check-samples.mjs`；`node 回执/P-200/check-p210-question-card-map.mjs`
- **是否待核**：**是（待核）** — 25 道客观候选未合 active、9 条待修、候选 3 条待核；无 questionId 映射，exam chain 0/6 未通。

### IF-YW-REV-01（YW-1-1 · P-211 语文）

- **当前缺口事实/证据路径**
  - YW-REV-E1（P-400 / P-402 / P-401，content）：YW 无 active 客观题与真实答题 attempt，无错题进入 dueQueue。证据：`content/learning/question-map.json`
  - YW-REV-E2（P-401 / 主线，interface）：P-204 relearn-path 候选未合入应用；P-201 v0.4 emptyState 与 P-204 v0.2 映射未对齐。证据：`回执/P-204/relearn-path.mjs`、`回执/P-201/todayPlan-contract-v0.4.md`
  - YW-REV-E3（P-401 / 主线，runtime）：无真实次日证据：check-nextday-ready 为 NOT_READY，应用未产生 YW 次日 dueQueue。证据：`回执/P-204/check-nextday-ready.mjs`
- **向 owner 的最小请求**：P-401/主线合入 P-203 objective-attempt 与 P-204 relearn-path 并完成 P-201 v0.4 emptyState 映射对齐；先由 P-400/P-402/P-401 完成 YW 证据接口单（至少 1 道 active 客观题），再产生 1 条答错 attempt；次日由 toTodayPlanItems 生成 R1/R2 dueQueue 项并映射 todayPlan。
- **验收判据/命令**：`check-relearn-path` / `check-p204-todayplan-v02` PASS；`check-nextday-ready` 由 NOT_READY 转 READY 或给出真实日期证据；YW 次日 dueQueue≥1 且 todayPlan 过 v0.4 → `node 回执/P-204/check-relearn-path.mjs`；`node 回执/P-204/check-p204-todayplan-v02.mjs`；`node 回执/P-204/check-nextday-ready.mjs`
- **是否待核**：**是（待核）** — YW 无 active 客观题/真实 attempt，P-204 未合主线，`check-nextday-ready` 为 NOT_READY；待真实次日走查。

### IF-SX-REV-01（SX-4-4 · P-212 数学）

- **当前缺口事实/证据路径**
  - SX-REV-E1（P-401 / 主线 / P-203，content）：25 道客观候选未合入 active，无真实答错 attempt 进入 dueQueue。证据：`回执/P-203/sx44-objective-samples-20plus.json`、`content/learning/question-map.json`
  - SX-REV-E2（P-401 / 主线，interface）：P-204 回炉候选未合应用；P-201 v0.4 emptyState 与 P-204 候选映射未对齐。证据：`回执/P-204/relearn-path.mjs`、`回执/P-201/todayPlan-contract-v0.4.md`
  - SX-REV-E3（P-401 / 主线，runtime）：真实次日未复现（check-nextday-ready NOT_READY）。证据：`回执/P-204/check-nextday-ready.mjs`
- **向 owner 的最小请求**：P-401/主线将 P-203 25 道 SX-4-4 客观候选合入 active，合入 P-204 relearn-path 并完成 P-201 v0.4 emptyState 映射对齐；用至少 1 道 active 客观题产生 1 条答错 attempt，次日生成 R1/R2 dueQueue 映射 todayPlan。
- **验收判据/命令**：`check-relearn-path` / `check-p204-todayplan-v02` PASS；`check-nextday-ready` 转 READY 或给出真实日期证据；SX-4-4 次日 dueQueue≥1 且 todayPlan 过 v0.4 → `node 回执/P-204/check-relearn-path.mjs`；`node 回执/P-204/check-p204-todayplan-v02.mjs`；`node 回执/P-204/check-nextday-ready.mjs`
- **是否待核**：**是（待核）** — 25 道候选未合 active、无真实错题 attempt，P-204 未合主线，`check-nextday-ready` NOT_READY；待真实次日走查。

### IF-YY-REV-01（YY-0-2 · P-213 英语）

- **当前缺口事实/证据路径**
  - YY-REV-E1（P-400 / P-402 / P-401，content）：YY 无 active 客观题与真实 attempt。证据：`content/learning/question-map.json`
  - YY-REV-E2（P-401 / 主线，interface）：P-204 回炉候选未合应用；v0.4 emptyState 未对齐。证据：`回执/P-204/relearn-path.mjs`、`回执/P-201/todayPlan-contract-v0.4.md`
  - YY-REV-E3（P-401 / 主线，runtime）：真实次日未复现。证据：`回执/P-204/check-nextday-ready.mjs`
- **向 owner 的最小请求**：先完成 YY 证据接口单（P-400 准入/补题、question-map active≥1）；P-401/主线合入 P-203 objective-attempt 与 P-204 relearn-path 并完成 v0.4 对齐；用 YY-0-2 至少 1 道 active 客观题产生答错 attempt，次日 R1/R2 dueQueue 映射 todayPlan。
- **验收判据/命令**：`check-relearn-path` / `check-p204-todayplan-v02` PASS；`check-nextday-ready` 转 READY 或给出真实日期证据；YY-0-2 次日 dueQueue≥1 且 todayPlan 过 v0.4 → `node 回执/P-204/check-relearn-path.mjs`；`node 回执/P-204/check-p204-todayplan-v02.mjs`；`node 回执/P-204/check-nextday-ready.mjs`
- **是否待核**：**是（待核）** — YY 无 active 客观题/真实 attempt，P-204 未合主线，`check-nextday-ready` NOT_READY；待真实次日走查。

### IF-WL-REV-01（WL-3-4 · P-214 物理）

- **当前缺口事实/证据路径**
  - WL-REV-E1（P-402 / P-401，content）：无 active 客观题与真实错题 attempt。证据：`content/learning/question-map.json`
  - WL-REV-E2（P-401 / 主线，interface）：P-204 回炉候选未合应用；v0.4 emptyState 未对齐。证据：`回执/P-204/relearn-path.mjs`、`回执/P-201/todayPlan-contract-v0.4.md`
  - WL-REV-E3（P-401 / 主线，runtime）：真实次日未复现。证据：`回执/P-204/check-nextday-ready.mjs`
- **向 owner 的最小请求**：P-402/P-401 先修复 WL-3-4 7 条 needs-repair 并转 active；P-401/主线合入 P-203 objective-attempt 与 P-204 relearn-path 并完成 v0.4 对齐；用 WL-3-4 至少 1 道 active 客观题产生答错 attempt，次日 R1/R2 dueQueue 映射 todayPlan。
- **验收判据/命令**：`check-relearn-path` / `check-p204-todayplan-v02` PASS；`check-nextday-ready` 转 READY 或给出真实日期证据；WL-3-4 次日 dueQueue≥1 且 todayPlan 过 v0.4 → `node 回执/P-204/check-relearn-path.mjs`；`node 回执/P-204/check-p204-todayplan-v02.mjs`；`node 回执/P-204/check-nextday-ready.mjs`
- **是否待核**：**是（待核）** — WL 无 active 客观题/真实 attempt，P-204 未合主线，`check-nextday-ready` NOT_READY；待真实次日走查。

### IF-HX-REV-01（HX-1-2 · P-215 化学）

- **当前缺口事实/证据路径**
  - HX-REV-E1（P-400 / P-402 / P-401，content）：无 active 客观题与真实错题 attempt。证据：`content/learning/question-map.json`
  - HX-REV-E2（P-401 / 主线，interface）：P-204 回炉候选未合应用；v0.4 emptyState 未对齐。证据：`回执/P-204/relearn-path.mjs`、`回执/P-201/todayPlan-contract-v0.4.md`
  - HX-REV-E3（P-401 / 主线，runtime）：真实次日未复现。证据：`回执/P-204/check-nextday-ready.mjs`
- **向 owner 的最小请求**：先完成 HX 证据接口单（P-400 准入或 P-402 修 9 题至 active≥1）；P-401/主线合入 P-203 objective-attempt 与 P-204 relearn-path 并完成 v0.4 对齐；用 HX-1-2 至少 1 道 active 客观题产生答错 attempt，次日 R1/R2 dueQueue 映射 todayPlan。
- **验收判据/命令**：`check-relearn-path` / `check-p204-todayplan-v02` PASS；`check-nextday-ready` 转 READY 或给出真实日期证据；HX-1-2 次日 dueQueue≥1 且 todayPlan 过 v0.4 → `node 回执/P-204/check-relearn-path.mjs`；`node 回执/P-204/check-p204-todayplan-v02.mjs`；`node 回执/P-204/check-nextday-ready.mjs`
- **是否待核**：**是（待核）** — HX 无 active 客观题/真实 attempt，P-204 未合主线，`check-nextday-ready` NOT_READY；待真实次日走查。

### IF-SW-REV-01（SW-1-2 · P-216 生物）

- **当前缺口事实/证据路径**
  - SW-REV-E1（P-400 / P-402 / P-401，content）：无 active 客观题与真实错题 attempt。证据：`content/learning/question-map.json`
  - SW-REV-E2（P-401 / 主线，interface）：P-204 回炉候选未合应用；v0.4 emptyState 未对齐。证据：`回执/P-204/relearn-path.mjs`、`回执/P-201/todayPlan-contract-v0.4.md`
  - SW-REV-E3（P-401 / 主线，runtime）：真实次日未复现。证据：`回执/P-204/check-nextday-ready.mjs`
- **向 owner 的最小请求**：先完成 SW 证据接口单（P-400 准入或 P-402 修 5 题至 active≥1）；P-401/主线合入 P-203 objective-attempt 与 P-204 relearn-path 并完成 v0.4 对齐；用 SW-1-2 至少 1 道 active 客观题产生答错 attempt，次日 R1/R2 dueQueue 映射 todayPlan。
- **验收判据/命令**：`check-relearn-path` / `check-p204-todayplan-v02` PASS；`check-nextday-ready` 转 READY 或给出真实日期证据；SW-1-2 次日 dueQueue≥1 且 todayPlan 过 v0.4 → `node 回执/P-204/check-relearn-path.mjs`；`node 回执/P-204/check-p204-todayplan-v02.mjs`；`node 回执/P-204/check-nextday-ready.mjs`
- **是否待核**：**是（待核）** — SW 无 active 客观题/真实 attempt，P-204 未合主线，`check-nextday-ready` NOT_READY；待真实次日走查。

---

## 五、待核项与未决汇总

- **17/17 格全部标“待核”**：外部 owner 未回执或未验收，不得写已闭。
- **owner 侧待核**：P-401 / 主线（待启动、无最近回执，7 格主责）；P-402（待命、无最近回执，1 格主责、多格协同）；P-202（待启动、无最近回执，本单仅作为运行态相关方引用）。
- **exam chain 0/6 未通**：`content/knowledge/exam-structured/` 825 条记录无 questionId/sectionId 映射字段，无 `question-card-map.json`，12 条题卡候选全部 `reviewStatus=待核`（YW 0737；YY 0762/0760；SX 0294/0311/0317；WL 0380/0344；HX 0004/0005；SW 0085/0059）；无映射不得写成已通。
- **回炉真实次日未取到**：`node 回执/P-204/check-nextday-ready.mjs` 历史为 NOT_READY；P-204 relearn-path 未合应用、P-201 v0.4 emptyState 与 P-204 候选映射未对齐。
- **无回执目录**：`回执/P-401`、`回执/P-402`、`回执/P-202` 均不存在；引用其“已有回执”均按待核处理。
---

## 六、17:58 证据细目附表（只读，不改变 17/17 待核）

- **来源**：`回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.md`（机读 `回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/p210-evidence-unlock-inventory.json`；校验 `check-p210-evidence-unlock-inventory.mjs` → PASS 1076/1076）。
- **总量**：六节挂题合计 59 = active 29 / needs-repair 30 / quarantined 0；**active 客观题 = 0**；未关闭任何格。
- **P-402 / P-400 / P-401（证据与题库）精确题号**：
  - WL-3-4（P-214，物理）：7 题 needs-repair，全部缺 `missing-answer+missing-solution`：`TEXTBOOK-WL-143`–`TEXTBOOK-WL-149`。
  - HX-1-2（P-215，化学）：9 题 needs-repair，全部缺 `missing-answer+missing-solution`：`TEXTBOOK-HX-167`、`TEXTBOOK-HX-168`、`TEXTBOOK-HX-169`、`TEXTBOOK-HX-170`、`TEXTBOOK-HX-171`、`TEXTBOOK-HX-172`、`TEXTBOOK-HX-173`、`TEXTBOOK-HX-174`、`TEXTBOOK-HX-181`。
  - SW-1-2（P-216，生物）：5 题 needs-repair，全部缺 `missing-answer+missing-solution`：`TEXTBOOK-SW-238`–`TEXTBOOK-SW-242`。
  - SX-4-4（P-212，数学）：38 挂题 = active 29（全 `kind=exercise`，非客观题，active 客观=0）+ needs-repair 9（缺 `missing-answer+missing-solution`：`TEXTBOOK-B-SX-413`、`TEXTBOOK-B-SX-421`、`TEXTBOOK-B-SX-429`、`TEXTBOOK-B-SX-434`、`TEXTBOOK-B-SX-435`、`TEXTBOOK-B-SX-438`、`TEXTBOOK-B-SX-446`、`TEXTBOOK-SX-60`、`TEXTBOOK-SX-62`）。
  - YW-1-1（P-211，语文）：question-map 0 条，needs-repair 0；隔离样例题 `deepen-KK.v1.json#items[57]` 待 P-400 裁定准入。
  - YY-0-2（P-213，英语）：question-map 0 条，needs-repair 0；隔离样例题 `QJ-YY-YD-002-01` 待 P-400 裁定准入。
  - SX 候选客观题 25 道（P-203 `candidate-` 前缀，status=candidate-pending-review、reviewStatus=待核）待 P-401/主线准入，不计入 active。
- **回炉链路（P-201 / P-204 / 主线）**：`回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/REPORT.md`（simulated:true；仅隔离副本演练，exit 0 / PASS 25/25）；六科 REV 6/6 仍外部待闭，真实次日 NOT_READY 未变。
- **边界**：本附表只把证据清单的精确题号回填到 owner 催办上下文，不关闭任何格；17/17 仍待核，需各 owner 回执后由 P-210 逐格复核。