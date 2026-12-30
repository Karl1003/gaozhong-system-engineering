---
name: p200-topic-interop-lookup
description: 查询守中致通 P-200 跨专题数据/信息能力互通快照（专题能力、共用键口径、能力总线、互通路由、P-501 ICD 对齐、六科首学矩阵、P-209 协作与缺口）。当用户问“某专题提供/消费什么”“某路由/键卡在哪”“ICD 总表有没有这一行”“六科首学打通到哪”“P-209 对接进展”时使用。
---

# P-200 专题互通能力查询（草案 v0.12，2026-12-31 00:55）

本目录是 P-200 的只读查询 Skill 草案，**不是运行时自动注册 Skill**；数据来自 `回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json`（v1.0，P-209 扫描时 live state + 22:25 v13 语文 / 22:48 v14 英语方法卡历史快照，gaps=71，并接入 P-401 题关系覆盖：方法卡 3/149、全量 163 题 3/163；新增 P-401 题关系缺口分诊：5/160 可直接用现有题型、5 部分可用、61 需扩学科内节/题型、89 需整科建节；`p209.p401FollowUps` 收录 5 题建议包、42 节扩节 schema 草案（潜在直接 66/160 (41.25%)、整科 89/160 (55.63%)）与五题部分可用归属决策单（5 题/13 选项，推荐仅 advisory，`ownerDecision` 留空）），本身是快照，不是各专题正式状态或验收。

## 快速用法

在 `E:\高中系统工程` 下运行：

```bash
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --stats
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --topic P-209
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --route R12
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --bus B6
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --key questionId
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --gaps P-209
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/lookup-p200-topic-interconnect.mjs --search 回炉
```

- `--stats`：全局计数（8 专题/6 总线/13 路由/10 共用键/71 缺口）、专题状态、P-209 v7/v8/v9/v10/v11（22:05 历史）/v12 化学整卷（22:15 历史）/v13 语文方法卡（22:25 历史）/v14 英语方法卡（22:48 历史）、v8 适配器与 P-401 题关系覆盖摘要（五版 3/149 + 全量 163 的 3/163、unmapped 71/待补 160、物理剩余 14 缺 WL-07）、P-401 题关系缺口分诊（5/160 可直接用现有题型、部分可用 5、需扩学科内节/题型 61、需整科建节 89）。
- `--topic <id>`：专题能力卡（提供/消费/缺口/路由/状态）；`P-209` 额外带设计稿 findings。
- `--route <id>` / `--bus <id>`：路由与总线证据、阻塞、下一步。
- `--key <key>`：共用键口径、生产/消费方与约束。
- `--gaps [topic]`：按专题/路由聚合的全量缺口。
- `--search <词>`：跨专题/路由/总线/共用键全文匹配。
- `--help`：用法。未找到时 exit 1。

配套只读材料：
- `回执/P-200/p501-icd-alignment/20261230-P200-P501接口总表对齐.md`：13 条路由对 P-501 ICD v0.3 的覆盖（3 covered / 5 partial / 5 missing，4 条新 ICD 提案 + 4 条修订建议，全部只读提案）。
- `回执/P-200/p209-v7-review-bridge/20261230-P200-P209v7回顾校准接口探针.md`：v7 第五步回顾记录投影探针（cardId→questionId 可解析 19/19，P-401 关系 fixture 3/19，结论 `CONDITIONAL_PASS_WITH_GAPS`；测试 16/16）；配套 `project-p209-v7-review.mjs` 自测 20/20。
- `回执/P-200/p501-icd-alignment/20261230-P206源哈希漂移只读证据.md`：P-206 live 59/60 的 9 个看板漂移定位；配套 `20261230-P206源哈希漂移修复交接单.md` 给出 dry-run 预期新 meta sha256（`4ee2b552…8c6e`）与所有者二选一修复路径（P-200 不执行 --write）。
- `回执/P-200/interop-health/20261230-P200跨专题互通健康巡检.md`：单命令巡检 24 项（owned 21/21 PASS、六科验收 EXPECTED_NOT_READY、P-206 与矩阵 2 项 EXTERNAL_BLOCKED，总评 `OWNED_GREEN_WITH_EXTERNAL_BLOCKERS`）；重建 `node 学业工作台/盘点/项目体系/回执/P-200/interop-health/run-p200-interop-health.mjs`，校验 `check-p200-interop-health.mjs`（18 断言）。
- `回执/P-200/p401-schema-gap-triage/20261231-P200-P401题关系缺口分诊.md` / `.csv` / `.json`：把 160 题补关系工作表逐题对照 P-401 现有 58 节/173 题型分诊——**可直接用现有题型 5/160（3.13%）**（GK2026-HX-02→HX-1-1/HX-1-1-T1、GK2026-HX-05→HX-4-2/HX-4-2-T2、GK2026-SW-04→SW-5-4/SW-5-4-T1、GK2026-SW-07→SW-5-1/SW-5-1-T2、GK2026-WL-05→WL-3-5/WL-3-5-T1）、**部分可用 5**（GK2026-HX-03、HX-07、SW-10、SX-03、WL-12）、**需扩学科内节/题型 61**（SX 15/HX 15/SW 19/WL 12）、**需整科建节 89**（YW 22/YY 67）；即 150/160（93.75%）在现有词表下无法落关系，P-401 首要前置是扩节—题型 schema。所有行 `advisory=true`/`needsOwnerReview=true`/`writesP401=false`，`ownerDecision` 留空供 P-401 owner 回填，另有 44 桶/150 题扩节—题型建议清单 `20261231-P401扩节-题型建议清单.csv`（SX 9/HX 12/SW 10/WL 11/YW 1/YY 1）；不改工作表与 P-401；checker PASS 27/27。
- `回执/P-200/p401-schema-gap-triage/20261231-P401五题优先补关系建议.csv` / `.json`：把 5 条可直接用现有题型的候选做成「15 列工作表子集 + candidateSecId/candidateTypeId 已填、candidateLevel 留空」的建议包，可直接交收集器→预检器（5 条收集 5/5；`--scope all --strict-p401-types` 实跑 PROJECTED 4 / MISSING_RELATION 145 / BLOCKED 0 / NO_METHOD_CARD 14，物理 WL-05 关系字段齐备 1/非法 0），不改原 160 题工作表与 P-401；`check-p200-p401-five-priority-proposal.mjs` PASS 13/13。
- `回执/P-200/p401-schema-gap-triage/20261231-P401扩节schema草案.md` / `.json`：42 个学科内扩节桶各给 1 节+1 题型 `DRAFT-<bucketId>` / `DRAFT-<bucketId>-T1` 骨架（不写 P-401）；合并模拟 P-401 从 58 节/173 题型到 100 节/215 题型，5 条现有直接 + 61 条草案承载 = **66/160 (41.25%)** 潜在直接可映射；YW 22/YY 67 共 **89/160 (55.63%)** 仅列为整科多节多题型设计包（不按 1 节 1 题型模拟）；5 条部分可用仍待 owner；checker PASS 15/15。
- `回执/P-200/p401-schema-gap-triage/20261231-P401五题部分可用-归属决策单.md` / `.json`：给 5 条 PARTIAL_EXISTING（HX-03/HX-07/SW-10/SX-03/WL-12）逐题列 2—3 个现有锚点或需扩题型选项（共 13 选项），每行含推荐（HX-03 A / HX-07 A / SW-10 A / SX-03 A / WL-12 B，仅 advisory）、取舍、`ownerDecision` 留空；锚点全部回查 live `types.json`，不写 P-401；checker PASS 12/12。
- `回执/P-200/p209-p401-relation-coverage/20261230-P200-P209-P401题关系覆盖单.md`：五版 149 卡逐题对照 P-401 `question-map.json`/`types.json`，**已映射 active 3/149**（仅 GK2026-SX-06/SX-13/SX-19）、`unmapped` 57（SX 16/HX 19/SW 22，knowledge 未命中别名）、`absent` 89（YW 22/YY 67，P-401 无语文/英语节定义）；**另纳入物理剩余 14 题（WL-01—06、WL-08—15；原库缺 WL-07，答案待核）后全量 163 题覆盖 3/163（unmapped 71 / absent 89 / 待补 160）**，物理 14 题全 unmapped 并单出 `20261230-P200-P401题关系覆盖-物理剩余14题.csv`；六科题库逐题对账 19/19/22/22/67/14=163 与覆盖单 163 行完全一致；`question-map.unmapped` 75 条 = 163 题内 71（57 方法卡 + 14 物理）+ 题外 4 条（GK2025-SW-19..22 去年生物，不计入）；3 条现有 active 关系实跑 v7 投影器 3 条 P-204+P-201（非 fixture），负对照 M-SX-01 仍 `E_QUESTION_RELATION`；v11 22 题、v12 19 题题号 100% 落在 v10/v9 方法卡（41/41），P-401 映射 0/41；checker PASS 46/46，另附候选关系预检器 `preview-p200-p209-p401-relations.mjs`（v0.2，selftest 17/17；基线 PROJECTED 3 / MISSING 146；`--scope all` 追加物理 14 题仅校验候选关系字段，不投影；`--strict-p401-types` 校验 secId/typeId 存在于 P-401 types.json 且 subject 匹配）与 149 行 CSV + 物理 14 题 CSV + `20261230-P401补关系工作表-160题.csv`（146 方法卡 + 14 物理，空白候选列）及工作表收集器 `collect-p200-p401-relations-from-worklist.mjs`（selftest 5/5）供 P-401 owner 补关系。
- `回执/P-200/p209-v7-review-bridge/20261230-P200-P209v9回顾投影探针.md`：v9 化学 19 题回顾投影只读探针（checker 17/17；cardId→questionId 19/19，缺 P-401 关系时 E_QUESTION_RELATION 列出 GK2026-HX-01 等缺项，结论 `BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK`）。
- `回执/P-200/p209-v7-review-bridge/20261230-P200-P209v10回顾投影探针.md`：v10 生物 22 题回顾投影只读探针（checker 17/17；cardId→questionId 22/22，缺 P-401 关系时 E_QUESTION_RELATION 列出 GK2026-SW-01，全 passed→EMPTY_QUEUE，结论 `BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK`；metrics 键 `p209-v10-bio-metrics-v1` 仅本地、不送 P-203/P-204）。
- `回执/P-200/p209-method-cards-bridge/20261230-P200-P209方法卡回顾投影总桥.md`：五版方法卡（v7/v9/v10/v13/v14）回顾投影总桥，共 149 卡/596 工具选项/111 review 对象（全 draft、0 verified）；v13 语文 22 卡（36/36 断言、18 项构建检查、7 截图、键 `p209-v13-yw-review-v1`）与 v14 英语 67 卡（41/41 断言、26 项检查、9 截图、键 `p209-v14-yy-review-v1`；听力 1—20 无音频仅录音原文复盘）已纳入；缺关系 5/5 `E_QUESTION_RELATION`、全 passed 5/5 `EMPTY_QUEUE`、fixture 单条 5/5 可投影；sourceRefs 只指题库/题源，P-206 方法卡引用 0、五版去重工具名 19/15/20/22/44 全为自拟草案；P-206 名称字面审计仅 1 精确同名（v14「推理判断题」）+5 字面包含候选（v7 3+v10 2），全部 confirmed=false、非方法映射；checker PASS 31/31。
- `回执/P-200/p209-v11-exam-bridge/20261230-P200-P209v11整卷闭环适配探针.md`：v11 生物 22 题整卷闭环适配只读探针（checker 31/31；提取器 `extract-p209-v11-drafts.mjs` 把 v11 finalState 转成 18 条客观 `quiz_attempt` 草约 + 4 条仅本地的主观自评；空 P-401 关系 18/18 `E_QUESTION_RELATION`，SW-01 单条 fixture 1/18 可适配；**已 passed 任务由适配器 `E_REVIEW_STATUS` 拒绝、提取器亦按 status 过滤（held=1/可行动=0），双层守卫**；结论 `BLOCKED_ON_P401_RELATIONS_EXTRACTOR_READY_STATUS_GUARD_ENFORCED`）。
- `回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs` 与 `README-v7-review-projector.md`：v7 回顾记录→P-204/P-201 的纯函数投影器（已导出现成 `projectV7Review`，自测 `selftest-v7-review-projector.mjs` PASS 20/20；无关系时原子 `E_QUESTION_RELATION`；only P-204/P-201，不生成 P-203 证据）。
- `回执/P-200/p209-patch-review/20261230-P200-P209v2split补丁预检-基线.md`：v2-split 补丁候选只读结构预检的正式基线（NOT_READY 0/8+0/3）；`precheck-p200-p209-v2split-patch.mjs --selftest` 为 READY_FOR_REVIEW 8/8+3/3。

## 回答前必须遵守

1. 先读快照的 `generatedAt`；若问“现在最新”，重新运行 `build-p200-topic-interop-console.mjs` 并跑 `check-p200-topic-interop-console.mjs`（应为 RESULT PASS）。若基础矩阵、P-209 状态或 P-501 总表已更新，本快照可能过期。
2. 区分三类事实：`baseMatrix`（矩阵生成时）/ `sourceSnapshots`（P-209 协作台、审查与回执快照）/ `topics[].stateUpdatedAt`（各专题 state 实时回读）。不要把快照当正式状态或验收。
3. 涉及 P-209 一律称“独立应试专项”，P-200 只做只读协作、不写 P-209、不验收。**live state 由扫描时回读**（2026-12-30 22:48 快照已切到 v14 英语 67 题方法卡，67 卡/268 工具选项/26 项构建检查全 true/`P209_V14_YY_METHOD_RUNTIME_PASS` 41/41 断言/9 截图，P-200 仅记录 live 快照，v14 只读探针已做、未冒充验收）。**22:25 历史 v13 语文 22 题方法卡**：22 卡/88 选项/18 项构建检查全 true/`P209_V13_YW_METHOD_RUNTIME_PASS` 36/36 断言/7 截图，键 `p209-v13-yw-review-v1`，22 卡均有 review 对象（draft），物理 14 题仍未做（答案待核且缺第 7 题）。**22:48 历史 v14 英语 67 题方法卡**：67 卡/268 选项/26 项检查/41 断言/9 截图，键 `p209-v14-yy-review-v1`，67 卡均有 review 对象（draft），听力 1—20 无音频、仅录音原文复盘。**22:15 历史回执《化学 19 题整卷闭环（v12）》**：19 题（选择 15/主观 4）、100 分（45+55）、限时 4500s 待核；`P209_V12_CHEM_EXAM_PASS` 52/52 断言、8 步/6 截图、15/15 构建检查；终态客观 42/45、错题 `GK2026-HX-01`、4 主观自评（16 partial/17 full/18 unrated/19 partial）、回炉 passed（due 2026-12-31、nextDue 2027-01-02、source `p209-v12-chem-exam`）、方法卡嵌入 19/19（draft=19/verified=0）、MathJax+mhchem、存储键 `p209-v12-chem-exam-state-v1`；未合入正式 v2-split。**22:05 历史 v11 生物 22 题** 51/51 断言、客观 34/36、错题 `GK2026-SW-01`、回炉 passed、方法卡嵌入 22/22；再早 v10 生物方法卡 22 卡/17 检查/34 断言，v9 化学方法卡 19 卡/14 检查/30 断言，v7 数学 19 卡/29 断言，v8 整卷 36 断言、适配器 14/14 fixture-only。方法卡合计 149 张全 draft、verified=0（v7 19 + v9 19 + v10 22 + v13 22 + v14 67）；补丁设计稿 designOnly、8 条 required-fix，正式 v2-split 接入 0 题。
4. 涉及数据互通时优先回答共用键（subject/unitId/questionId/examId/cardId/taskId/source/evidenceMode/methodologyStatus/reviewStatus）与谁生产、谁消费、有什么约束，不要泛泛说“已打通”。
5. 当前端到端 Ready 0/13、六科 READY 0/6（以快照为准），不要宣称已全链打通；P-501 ICD 对齐只解决“总表有没有行”，也没有任何路由因此变成端到端 Ready。
6. v7/v9/v10/v13/v14 回顾记录（localStorage `p209-v7-review-v1` / `p209-v9-chem-review-v1` / `p209-v10-bio-review-v1` / `p209-v13-yw-review-v1` / `p209-v14-yy-review-v1`）不是 `quiz_attempt`，不得送 P-203，也不得把「漏选（部分得分）」自评标签当客观分；v10/v13/v14 的 `metrics` 键仅是本地首点/计时行为统计，同样不是 P-203 证据。投影时缺 P-401 正式题关系只能原子拒绝 `E_QUESTION_RELATION`，不得用 fixture 关系充数；五版共享投影器 `project-p209-v7-review.mjs`，总桥见 `p209-method-cards-bridge/`。v11 整卷 finalState 用 `回执/P-200/p209-v11-exam-bridge/extract-p209-v11-drafts.mjs` 提取：18 条客观草约可送适配器（缺关系 18/18 拒绝）、4 条主观自评只留本地（p203Eligible=false）；**已 passed 的 reviewTask 经 `projectP209ReviewTask` 会以 `E_REVIEW_STATUS` 拒绝（适配器 2026-12-30 22:12 加固、selftest 29/29），提取器亦只输出 pending/failed 的 `actionableReviewTasks`，双层守卫**。v12 整卷 finalState 用 `回执/P-200/p209-v12-exam-bridge/extract-p209-v12-drafts.mjs`（包装通用提取器，examId `p209-v12-chem-exam-20261230`）：15 条客观草约缺关系 15/15 拒绝、4 条主观自评仅本地；`p209-v11-exam-bridge/project-v11-safe.mjs` 为只读安全投影 CLI（`--exam-id` 可复用 v12，checker 13/13），不写 P-201/203/204/209。

## 重建与校验

```bash
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/build-p200-topic-interop-console.mjs
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/check-p200-topic-interop-console.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/check-p200-p501-icd-alignment.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v7-review-bridge/check-p200-p209-v7-review.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v11-exam-bridge/check-p200-p209-v11-exam.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v12-exam-bridge/probe-p200-p209-v12-exam.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v12-exam-bridge/check-p200-p209-v12-exam.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-method-cards-bridge/build-p200-p209-method-cards-matrix.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-method-cards-bridge/check-p200-p209-method-cards-matrix.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/build-p200-p209-p401-relation-coverage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/check-p200-p209-p401-relation-coverage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-p401-relation-coverage/preview-p200-p209-p401-relations.mjs --self-test
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-schema-gap-triage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-schema-gap-triage.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-five-priority-proposal.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-five-priority-proposal.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/propose-p200-p401-expansion-schema.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-expansion-schema-draft.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/build-p200-p401-partial-decision-sheet.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p401-schema-gap-triage/check-p200-p401-partial-decision-sheet.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v11-exam-bridge/check-project-v11-safe.mjs
node 学业工作台/盘点/项目体系/回执/P-200/interop-health/run-p200-interop-health.mjs
node 学业工作台/盘点/项目体系/回执/P-200/interop-health/check-p200-interop-health.mjs
```
