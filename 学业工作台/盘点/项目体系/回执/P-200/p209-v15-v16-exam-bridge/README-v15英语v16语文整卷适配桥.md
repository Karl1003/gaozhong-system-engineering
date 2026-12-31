# P-200 × P-209 v15 英语 67 题 / v16 语文 22 题整卷闭环适配桥（只读）

> 2026-12-31 08:00 落盘；面向 P-209 独立应试专项的只读适配材料。P-200 不写 P-209 文件，不验收 P-209，不写 P-201/P-203/P-204 正式状态。

## 是什么

- `extract-p209-v15-v16-drafts.mjs`：通用提取器（profile `v15|v16`），支持 `choice / fill / duanju` 三类自动判分客观题与 `short / essay` 两类主观自评；v15 `examId=p209-v15-en-exam-20261231` / `storageKey=p209-v15-en-exam-state-v1`，v16 `examId=p209-v16-yw-exam-20261231` / `storageKey=p209-v16-yw-exam-state-v1`。
- `probe-p200-p209-v15-v16-exam.mjs`：只读探针，读两版 `questions.json`、`build-report.json`、`evidence/runtime-evidence.json`、`app.js`、`data/method-cards-*.json`、`index.html` 与 P-200 参考适配器，输出两版探针 JSON/MD。
- `project-p209-v15-v16-safe.mjs`：通用安全投影 CLI（`--profile v15|v16 --state <evidence> --questions <questions.json> [--relations <map.json>] ...`）；`build-safe-baselines.mjs` 用空关系生成两版安全投影演练基线。
- `check-p200-p209-v15-v16-exam.mjs`：44 项断言（PASS 44/44），含两版源哈希 pin、客主观分流、双层回炉守卫、pending 形状自检与两版安全投影基线校验。

## 关键结论（2026-12-31 07:55 快照）

- **v15 英语 67 题**：67 题（choice 55 / fill 10 / essay 2）、150 分（客观 110 + 主观 40）、7200s；`P209_V15_EN_EXAM_PASS` **62/62 断言**、10 步、8 截图、29/29 构建检查、0 页面异常/0 控制台错误；终态客观 **98.5/110**、错题 6（YY-01/21/35/40/41/56）、回炉 `passed`（due 2026-12-31，nextDue 2027-01-02，2 次尝试）。
- **v16 语文 22 题**：22 题（choice 9 / short 11 / duanju 1 / essay 1）、150 分（客观 30 + 主观 120）、9000s；`P209_V16_YW_EXAM_PASS` **64/64 断言**、12 步、9 截图、26/26 构建检查、0 页面异常/0 控制台错误；终态客观 **18/30**、错题 4（YW-01/10/15/19）、回炉 `passed`（due 2026-12-31，nextDue 2027-01-02，2 次尝试）。
- **v15 提取**：65 条客观 `quiz_attempt` 草约（choice 55 + fill 10；59 对 6 错）+ 2 条主观自评（YY-66 full / YY-67 partial，`p203Eligible=false`，仅本地）；空 P-401 关系 **65/65** `E_QUESTION_RELATION`；仅给 YY-01 一条 fixture 关系时 **1/65** 可适配。
- **v16 提取**：10 条客观 `quiz_attempt` 草约（choice 9 + duanju 1；6 对 4 错）+ 12 条主观自评（已评 3：YW-04 full / YW-05 partial / YW-22 full，其余 9 未评；`p203Eligible=false`，仅本地）；空 P-401 关系 **10/10** `E_QUESTION_RELATION`；仅给 YW-01 一条 fixture 关系时 **1/10** 可适配。
- **双层回炉守卫**：两版回炉均已 `passed`；原样送 `projectP209ReviewTask` 被 `E_REVIEW_STATUS` 拒绝（tasks=0），提取器 held=1/actionable=0（`passed_review_must_not_requeue`）。
- **pending 形状自检**：空关系 `E_QUESTION_RELATION`；给全部错题 fixture 关系时 v15 投影 1 个 P-204 relearn（`FIXTURE-YY-REVIEW-UNIT-relearn`，6 题 18 分钟，`R2_RELEARN`）与 1 个 P-201 item（`R2/dueQueue`）；v16 投影 1 个 P-204 relearn（`FIXTURE-YW-REVIEW-UNIT-relearn`，4 题 12 分钟，`R2_RELEARN`）与 1 个 P-201 item；本地 dueDate/status/nextDue 只留 `localOnly`。
- **安全投影基线**：`BLOCKED_ON_P401_RELATIONS`；v15 65/65 拒、v16 10/10 拒，两版 subjective 仅本地、review held=1/projected=0。
- 结论：`BLOCKED_ON_P401_RELATIONS_EXTRACTOR_READY_STATUS_GUARD_ENFORCED`（两版）。
- 说明：探针生成时 P-209 live `lastReceipt` 已指向 v16 语文 22 题整卷闭环，故 v15 的 `pointsToThis=false` 是历史快照事实，不影响 v15 源文件与证据哈希校验。

## 运行

在 `E:\高中系统工程` 下：

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/probe-p200-p209-v15-v16-exam.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/build-safe-baselines.mjs
node 学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/check-p200-p209-v15-v16-exam.mjs
```

安全投影 CLI 示例：

```powershell
node 学业工作台/盘点/项目体系/回执/P-200/p209-v15-v16-exam-bridge/project-p209-v15-v16-safe.mjs --profile v15 --state 学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v15-英语67题整卷闭环/evidence/runtime-evidence.json --questions 学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v15-英语67题整卷闭环/questions.json
```

## 交给 P-209 / P-401 的话

1. 给 v15/v16 补 P-200 适配器投影时直接复用 `extractP209V15V16Drafts` 与 `projectExamSafe`，不要用 fixture 当正式 P-401 关系；正式关系到位前真实投影 v15 65/65、v16 10/10 `E_QUESTION_RELATION`。
2. P-401 侧需要补 `GK2026-YY-01…67` 与 `GK2026-YW-01…22` 的正式题关系（此前 P-401 分诊已把语文/英语 89 题列入整科建节草案，见 `../p401-schema-gap-triage/20261231-P401语文英语整科建节设计草案.md`）；本桥不改 P-401 文件。
3. 主观题（v15 写作 2 题；v16 简答 11 题 + 作文 1 题）只有自评，不进入客观错题与回炉队列；英语听力音频、作文教师评阅仍挂缺口账。
4. 边界：只读探针与演练基线；不改 P-209 v15/v16 / 正式 v2-split / content / 应用 / 法；不写 P-203/P-204/P-201；未生成真实任务。
