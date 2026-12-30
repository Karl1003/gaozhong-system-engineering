# P-200 × P-209 v12 化学 19 题整卷闭环适配桥（只读）

> 2026-12-30 22:16 落盘、22:28 复跑；面向 P-209 独立应试专项的只读适配材料。P-200 不写 P-209 文件，不验收 P-209，不写 P-201/P-203/P-204 正式状态。

## 是什么

- `extract-p209-v12-drafts.mjs`：包装通用提取器 `../p209-v11-exam-bridge/extract-p209-v11-drafts.mjs`，默认 `examId='p209-v12-chem-exam-20261230'`、`storageKey='p209-v12-chem-exam-state-v1'`；输入 v12 `finalState` 与 `questions.json`，输出 15 条客观 `quiz_attempt` 草约（14 对 1 错）+ 4 条主观自评（`evidenceMode:'self'`、`p203Eligible:false`，仅本地）+ 回炉任务分流（`actionableReviewTasks=[]`、`heldReviewTasks=1`）。
- `probe-p200-p209-v12-exam.mjs`：只读探针，读 v12 `questions.json`、`build-report.json`、`evidence/runtime-evidence.json`、`app.js`、`data/method-cards-chem.json`、`index.html` 与 P-200 参考适配器，输出 `20261230-P200-P209v12整卷闭环适配探针.json/.md`。
- `check-p200-p209-v12-exam.mjs`：31 项断言（PASS 31/31），含 v12 源哈希 pin 与双层守卫断言；`check-v12-safe-baseline.mjs` 校验安全投影基线（PASS 6/6）。

## 关键结论（22:15 v12 快照）

- 19 题（选择 15 / 主观 4）、100 分（客观 45 + 主观 55）、限时 4500s（待核）；`P209_V12_CHEM_EXAM_PASS` **52/52 断言**、8 步、6 截图、15/15 构建检查、0 页面异常/0 控制台错误。
- 终态客观 **42/45**，唯一错题 `GK2026-HX-01`（错因 审题偏差）；4 条主观自评 `HX-16 partial / HX-17 full / HX-18 unrated / HX-19 partial`；回炉 `passed`（due 2026-12-31，nextDue 2027-01-02，`R2_RELEARN`，source `p209-v12-chem-exam`）；交卷后三问 `prep/errors/next`；方法卡嵌入 19/19（draft=19/verified=0）；MathJax 3.2.2 + mhchem。
- 空 P-401 关系：**15/15** 客观草约 `E_QUESTION_RELATION`；单给 HX-01 一条 fixture 占位关系时 **1/15** 可适配；主观 self 事件被 `E_SELF_EVENT_NOT_SUPPORTED` 拒绝。
- 双层守卫：`passed` 回炉原样送 `projectP209ReviewTask` 被 `E_REVIEW_STATUS` 拒绝（tasks=0）；提取器 held=1/actionable=0。
- 形状自检（pending 模拟）：fixture 关系可投影 1 个 P-204 `relearn`（`FIXTURE-HX-01-UNIT-relearn`，5 分钟，`R2_RELEARN`）与 1 个 P-201 item（`R2/dueQueue`）；本地 due/status/nextDue 仅 `localOnly`。
- 结论：`BLOCKED_ON_P401_RELATIONS_EXTRACTOR_READY_STATUS_GUARD_ENFORCED`。

## 运行

在 `E:\高中系统工程` 下：

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-v12-exam-bridge/probe-p200-p209-v12-exam.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v12-exam-bridge/check-p200-p209-v12-exam.mjs
```

## 交给 P-209 / P-401 的话

1. 给 v12 补 P-200 适配器投影时直接复用 `extractP209V12Drafts`，不要用 fixture 当正式 P-401 关系；正式关系到位前真实投影 15/15 `E_QUESTION_RELATION`。
2. 通用安全投影 CLI 在 `../p209-v11-exam-bridge/project-v11-safe.mjs`，支持 `--exam-id p209-v12-chem-exam-20261230 --storage-key p209-v12-chem-exam-state-v1 --state <v12-final-state.json> --questions <v12-questions.json>` 只读演练；v12 基线 `20261230-P200-P209v12安全投影演练基线.json`（6,517 B，verdict `BLOCKED_ON_P401_RELATIONS`，15/15 拒绝，held=1）。
3. 注意：P-209 已于 22:25 推进到 v13 语文 22 题方法卡；本桥只针对 v12 快照，不含 v13 适配。
