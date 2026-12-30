# P-200 × P-209 v11 整卷闭环适配桥（只读提取器 + 探针）

> 2026-12-30 22:14；面向 P-209 独立应试专项的只读适配材料。P-200 不写 P-209 文件，不验收 P-209，不写 P-203/P-204/P-201 正式状态。

## 是什么

- `extract-p209-v11-drafts.mjs`：纯函数提取器，把 v11 的 localStorage 状态（`p209-v11-bio-exam-state-v1` 对应的 `finalState`）转成：
  - `objectiveDrafts[]`：18 条客观 `quiz_attempt` 草约（含 `at`/`refs.questionId`/`value{self:false,mode:'exam',correct,result,response,score,maxScore}`；`score/maxScore` 是本题分，供参考适配器放 `localOnly`；整卷 34/36 留在 `attempt` 对象，不塞进单题事件）。
  - `subjectiveSelfEval[]`：4 条主观自评（`evidenceMode:'self'`、`p203Eligible:false`，只留本地，不送 P-203）。
  - `actionableReviewTasks[]`：只收 `status` 为 `pending`/`failed` 的回炉任务（可送 `projectP209ReviewTask`）。
  - `heldReviewTasks[]`：`passed` 等不可行动任务只保留在本地快照，`heldReason='passed_review_must_not_requeue'`。
- `probe-p200-p209-v11-exam.mjs`：只读探针，读 v11 `questions.json`、`build-report.json`、`evidence/runtime-evidence.json`（`finalState`）、`app.js`、`README.md` 与 P-200 参考适配器，输出 JSON + MD 基线。
- `check-p200-p209-v11-exam.mjs`：31 项断言（PASS 31/31），含 live 源哈希 pin。

## 关键结论（2026-12-30 22:14 快照）

- v11：22 题（18 选择/4 主观）、100 分（36 自动判 + 64 主观自评）、限时 4500s（待核）；`P209_V11_BIO_EXAM_PASS` **51/51 断言**、8 步、6 截图、15/15 构建检查、0 页面异常/0 控制台错误；build-report 哈希与 live 一致。
- 终态：客观 34/36，错题仅 `GK2026-SW-01`；主观自评 Q19 partial / Q20 full / Q22 partial，Q21 未评；回炉 `R2_RELEARN` `2026-12-31` **passed**、下次复习 `2027-01-02`；交卷后三问 `reflection{prep,errors,next}`。
- 空 P-401 关系：18/18 客观草约 `E_QUESTION_RELATION`；单给 `SW-01` 一条 fixture 占位关系时 1/18 可适配、17/18 仍缺关系（fixture-only，不是正式题关系）。
- 4 条主观自评不得进 P-203；按 self 事件送参考适配器被 `E_SELF_EVENT_NOT_SUPPORTED` 拒绝。
- **状态守卫已双层加固（2026-12-30 22:12）**：
  - 适配器 `projectP209ReviewTask` 只接受 `status` 为 `pending`/`failed`；把已 `passed`（或缺失/其他状态）的任务原样传入会以 `E_REVIEW_STATUS` 拒绝（tasks=0），不会重复投影回炉。自检 29/29。
  - 提取器仍先按 status 过滤：`actionableReviewTasks=[]`、`heldReviewTasks=1`（`heldReason='passed_review_must_not_requeue'`）。
- 形状自检（把任务状态重置为 pending 的模拟，不是真实待办）：空关系 → `E_QUESTION_RELATION`；SW-01 fixture 关系 → 1 个 P-204 `relearn`（`taskId FIXTURE-SW-01-UNIT-relearn`、`due=2026-12-30`、`minutes=5`、`R2_RELEARN`）与 1 个 P-201 item（`R2/dueQueue`）；本地 `dueDate/status/nextDue` 只留 `localOnly`。

## 运行

在 `E:\高中系统工程` 下：

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-v11-exam-bridge/probe-p200-p209-v11-exam.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v11-exam-bridge/check-p200-p209-v11-exam.mjs
```

结论：`BLOCKED_ON_P401_RELATIONS_EXTRACTOR_READY_STATUS_GUARD_ENFORCED`。

## 给 P-209 的接入提示

1. P-209 下一棒若给 v11 补 P-200 适配器投影，可直接复用 `extractP209V11Drafts({state, questions})`；正式 P-401 题关系未给前，任何真实投影都会 `E_QUESTION_RELATION`，不要用 fixture 充数。
2. `projectP209ReviewTask` 已内置 `E_REVIEW_STATUS` 守卫：`passed` 任务直接拒绝，无需调用方自行绕开；提取器侧仍只输出 `actionableReviewTasks`，`heldReviewTasks` 不外送。
3. 主观自评、错因 `errorTypes`、交卷后三问 `reflection` 都是本地学习记录，不是 `quiz_attempt` 证据；不写 P-203/P-204/P-201。

## 增补（2026-12-30 22:28）：通用化与安全投影 CLI

- `extract-p209-v11-drafts.mjs` 已参数化 `examId`/`storageKey`（默认值仍为 v11），v12 通过 `../p209-v12-exam-bridge/extract-p209-v12-drafts.mjs` 薄包装复用；v11 行为不变、probe 已重跑更新源哈希并 PASS 31/31。
- 新增 `project-v11-safe.mjs`：串联提取器 + 参考适配器，只读演练，不写 P-201/P-203/P-204/P-209。CLI 参数：`--state/--questions/--relations/--today/--out/--json/--session-id/--id-prefix/--exam-id/--storage-key`；`--state` 兼容 `{state}`、`{finalState}` 或直接 state。
- 新增 `check-project-v11-safe.mjs`：13 项断言，PASS 13/13（空关系 18/18 `E_QUESTION_RELATION`、4 主观仅本地、passed held=1、SW-01 单条 fixture 1/18、passed 原样抛 `E_REVIEW_STATUS`、pending 形状投影 1 个 P-204 relearn + 1 个 P-201 item、today 非法抛 `E_TODAY`、CLI live 输出 `BLOCKED_ON_P401_RELATIONS`）。
- 基线：`20261230-P200-P209v11安全投影演练基线.json`（CLI live 输出）。
- 通用 CLI 示例：`node .../project-v11-safe.mjs --exam-id p209-v12-chem-exam-20261230 --state <v12-final-state.json> --questions <v12-questions.json> --storage-key p209-v12-chem-exam-state-v1 --json`。