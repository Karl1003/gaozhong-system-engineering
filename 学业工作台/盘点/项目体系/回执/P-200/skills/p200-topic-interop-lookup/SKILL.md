---
name: p200-topic-interop-lookup
description: 查询守中致通 P-200 跨专题数据/信息能力互通快照（专题能力、共用键口径、能力总线、互通路由、P-501 ICD 对齐、六科首学矩阵、P-209 协作与缺口）。当用户问“某专题提供/消费什么”“某路由/键卡在哪”“ICD 总表有没有这一行”“六科首学打通到哪”“P-209 对接进展”时使用。
---

# P-200 专题互通能力查询（草案 v0.5，2026-12-30 21:58）

本目录是 P-200 的只读查询 Skill 草案，**不是运行时自动注册 Skill**；数据来自 `回执/P-200/topic-interop-console/20261230-P200专题互通能力查询台.json`（v0.4，P-209 21:52 快照），本身是快照，不是各专题正式状态或验收。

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

- `--stats`：全局计数、专题状态、P-209 v7/v8/v9/v10/v8 适配器摘要。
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
- `回执/P-200/interop-health/20261230-P200跨专题互通健康巡检.md`：单命令巡检 15 项（owned 12/12 PASS、六科验收 EXPECTED_NOT_READY、P-206 与矩阵 2 项 EXTERNAL_BLOCKED，总评 `OWNED_GREEN_WITH_EXTERNAL_BLOCKERS`）；重建 `node 学业工作台/盘点/项目体系/回执/P-200/interop-health/run-p200-interop-health.mjs`，校验 `check-p200-interop-health.mjs`（13 断言）。
- `回执/P-200/p209-v7-review-bridge/20261230-P200-P209v9回顾投影探针.md`：v9 化学 19 题回顾投影只读探针（checker 17/17；cardId→questionId 19/19，缺 P-401 关系时 E_QUESTION_RELATION 列出 GK2026-HX-01 等缺项，结论 `BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK`）。
- `回执/P-200/p209-v7-review-bridge/20261230-P200-P209v10回顾投影探针.md`：v10 生物 22 题回顾投影只读探针（checker 17/17；cardId→questionId 22/22，缺 P-401 关系时 E_QUESTION_RELATION 列出 GK2026-SW-01，全 passed→EMPTY_QUEUE，结论 `BLOCKED_ON_P401_RELATIONS_PROJECTOR_SHAPE_OK`；metrics 键 `p209-v10-bio-metrics-v1` 仅本地、不送 P-203/P-204）。
- `回执/P-200/p209-v7-review-bridge/project-p209-v7-review.mjs` 与 `README-v7-review-projector.md`：v7 回顾记录→P-204/P-201 的纯函数投影器（已导出现成 `projectV7Review`，自测 `selftest-v7-review-projector.mjs` PASS 20/20；无关系时原子 `E_QUESTION_RELATION`；only P-204/P-201，不生成 P-203 证据）。
- `回执/P-200/p209-patch-review/20261230-P200-P209v2split补丁预检-基线.md`：v2-split 补丁候选只读结构预检的正式基线（NOT_READY 0/8+0/3）；`precheck-p200-p209-v2split-patch.mjs --selftest` 为 READY_FOR_REVIEW 8/8+3/3。

## 回答前必须遵守

1. 先读快照的 `generatedAt`；若问“现在最新”，重新运行 `build-p200-topic-interop-console.mjs` 并跑 `check-p200-topic-interop-console.mjs`（应为 RESULT PASS）。若基础矩阵、P-209 状态或 P-501 总表已更新，本快照可能过期。
2. 区分三类事实：`baseMatrix`（矩阵生成时）/ `sourceSnapshots`（P-209 协作台、审查与回执快照）/ `topics[].stateUpdatedAt`（各专题 state 实时回读）。不要把快照当正式状态或验收。
3. 涉及 P-209 一律称“独立应试专项”，P-200 只做只读协作、不写 P-209、不验收。最新 21:52 生物 22 题方法卡（v10）+ v8 P-200 适配器：22/22 卡（`M-SW-01..22` ↔ `GK2026-SW-01..22`）、88 工具选项全 draft/verified=0，22 卡均有结构化 `review` 对象但 status=draft/reviewer=null，17 项构建检查、verify `P209_V10_BIO_METHOD_RUNTIME_PASS` 34/34 断言/6 步/8 截图、0 异常；独立键 progress `p209-v10-bio-progress-v1`、review `p209-v10-bio-review-v1`、metrics `p209-v10-bio-metrics-v1`（首点/计时字段 firstToolMs/firstToolCorrect/firstToolName/attempts/wrongTools，仅本地，无正式跨专题接口）；生物自动判分/回炉闭环未做；未做英语 67/语文 22/物理 14（答案待核且缺第 7 题）。v8 适配器 `P209_V8_P200_ADAPTER_PASS` 14/14，fixture-only（Q3/4/5 共 3 适配、11 拒绝 E_QUESTION_RELATION，全量投影被拒，Q10 部分分只记 localOnly）。历史：21:42 化学 19 卡/76 工具全 draft、14 检查、30/30 断言/6 步/6 截图、键 `p209-v9-chem-review-v1`；21:25 v7 数学 19 卡 29 断言；v8 整卷 36 断言/multi-partial-v1；21:03 补丁设计稿 designOnly、8 条 required-fix；21:52 回执仍自述正式 v2-split 未接、未写补丁代码。方法卡合计 60 张（数学 19+化学 19+生物 22）、draft=60/verified=0。
4. 涉及数据互通时优先回答共用键（subject/unitId/questionId/examId/cardId/taskId/source/evidenceMode/methodologyStatus/reviewStatus）与谁生产、谁消费、有什么约束，不要泛泛说“已打通”。
5. 当前端到端 Ready 0/13、六科 READY 0/6（以快照为准），不要宣称已全链打通；P-501 ICD 对齐只解决“总表有没有行”，也没有任何路由因此变成端到端 Ready。
6. v7/v9/v10 回顾记录（localStorage `p209-v7-review-v1` / `p209-v9-chem-review-v1` / `p209-v10-bio-review-v1`）不是 `quiz_attempt`，不得送 P-203，也不得把「漏选（部分得分）」自评标签当客观分；v10 的 `p209-v10-bio-metrics-v1` 仅是本地首点/计时行为统计，同样不是 P-203 证据。投影时缺 P-401 正式题关系只能原子拒绝 `E_QUESTION_RELATION`，不得用 fixture 关系充数。

## 重建与校验

```bash
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/build-p200-topic-interop-console.mjs
node 学业工作台/盘点/项目体系/回执/P-200/topic-interop-console/check-p200-topic-interop-console.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p501-icd-alignment/check-p200-p501-icd-alignment.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v7-review-bridge/check-p200-p209-v7-review.mjs
node 学业工作台/盘点/项目体系/回执/P-200/interop-health/run-p200-interop-health.mjs
node 学业工作台/盘点/项目体系/回执/P-200/interop-health/check-p200-interop-health.mjs
```
