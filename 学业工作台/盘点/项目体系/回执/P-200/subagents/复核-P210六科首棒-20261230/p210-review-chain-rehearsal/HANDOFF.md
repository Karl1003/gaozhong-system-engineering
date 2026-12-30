# P-210 回炉链路隔离演练 · HANDOFF

## 状态

- **已完成**：`simulated:true` 的 SX-4-4 回炉链路隔离演练 PASS；`node rehearse-p210-review-chain.mjs` **exit 0**，输出 PASS，检查 25/25 通过；六科 REV 格仍 **6/6 外部待闭**。
- **唯一写入目录**：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p210-review-chain-rehearsal\`
- **边界**：只在 `%TEMP%` 隔离副本执行并清理；不改正式 P-201/P-203/P-204 状态回执，不改 `content/`、`应用/`、D 盘；不改正式 P-210 状态/回执；不改官方 P-203/P-204 候选文件。

## 产物

| 文件 | 说明 |
| --- | --- |
| `rehearse-p210-review-chain.mjs` | 隔离演练脚本；复制只读输入到 `%TEMP%`，用显式 `simulated:true` 的 SX-4-4 候选 fixture 跑错误 attempt → P-204 relearn/dueQueue → 2026-12-31 todayPlan → P-201 官方 `validate()`；生成 `report.json`/`REPORT.md`，清理临时副本并断言真实文件前后哈希不变。 |
| `report.json` | 机读结果；含 `"simulated": true`、`"simulatedFlag": "simulated:true"`、每步摘要、六科 REV 6/6 待闭、真实文件前后哈希与 `verdict: "PASS"`。 |
| `REPORT.md` | 人读报告；说明输入、每步输出、模拟/真实分界、六科 REV 待闭原因、真实哈希不变、复跑命令。 |
| `HANDOFF.md` | 本文件。 |

## 实跑摘要

```text
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p210-review-chain-rehearsal\rehearse-p210-review-chain.mjs"
EXIT=0
P-210 回炉链路隔离演练（SX-4-4 simulated fixture）
simulated:true
PASS 6/6 REV 外部待闭（模拟链路演练通过，不等于真实次日复现）
fixture={"questionId":"candidate-SX44-001","wrongResponse":"A","simulated":true}
attempt={"outcome":"event","derivedClass":"objective_attempt","correct":false,"result":"wrong"}
dueQueue={"reasonCode":"DQ_HAS_RELEARN","pendingQuestionIds":["candidate-SX44-001"],"itemReasonCodes":["R2_RELEARN"]}
todayPlan={"date":"2026-12-31","items":[{"taskId":"SX-4-4-relearn","reasonCode":"R2","source":"dueQueue","minutes":5}],"deferred":0}
p201Validate={"minutes":5,"count":1,"errors":[]}
sixREV=6/6 外部待闭; realNextDay=NOT_READY
realStateUnchanged=true; tempCleaned=true
checks=25/25
exit=0
```

关键字段：

- Fixture：`candidate-SX44-001`（P-203 25 道候选之一；文件顶层 `status=candidate-pending-review`、`reviewStatus=待核`、25 道均 `candidate-`、`activeMarked=0`），模拟错误作答 `A`（正确项 `B`），事件时间 `2026-12-30T20:15:00+08:00`。
- P-203 候选：`gradeObjectiveAttempt` → `correct=false / result=wrong / single-choice-v1`；`deriveEvidenceEvent` → `objective_attempt`；`appendQuizAttempt` 成功，store 仅 `objectiveAttempts=1`，未改 pending/dueQueue。
- P-204 候选：`questionStates` 待回炉 1 题；`dueQueue.reasonCode=DQ_HAS_RELEARN`；item `R2_RELEARN`；proposal `judgement.state=需回炉`、`reasonCode=KEEP_RELEARN`。
- 次日 todayPlan：`date=2026-12-31`、`items=[SX-4-4-relearn / R2 / dueQueue / 5min]`、`deferred=[]`、无 `emptyState`。
- P-201 官方校验：从 `回执/P-201/check-today-plan.mjs` 复制到临时副本后加载其 `validate()`；`errors=[]`、`count=1`、`minutes=5`。

## 六科 REV 真实结论（仍 6/6 外部待闭）

- **P-211 YW-1-1**：question-map 0 条，无 active 客观题；样例题仅在隔离区；无真实 attempt。
- **P-212 SX-4-4**：question-map 38 条（active 29 全主观、needs-repair 9）；P-203 25 道客观候选全部待核、active=0、未合入正式题库；无真实答错 attempt。
- **P-213 YY-0-2**：question-map 0 条，无 active 客观题；样例题在隔离区；无真实 attempt。
- **P-214 WL-3-4**：question-map 7 条全 needs-repair；样例题 TEXTBOOK-WL-143 缺答案/解析；无 active 客观题与真实 attempt。
- **P-215 HX-1-2**：question-map 9 条全 needs-repair；样例题在隔离区；无 active 客观题与真实 attempt。
- **P-216 SW-1-2**：question-map 5 条全 needs-repair；样例题在隔离区；无 active 客观题与真实 attempt。
- **共性原因**：P-203 objective-attempt 与 P-204 relearn-path 候选未合入主线；真实次日检查归档结果仍 `NOT_READY`（`check-nextday-ready-result.json`：`targetNextDay=2026-12-28`、`writesOnNextDay=0`、`ready=false`）。

## 未完成 / 下一步

1. **不是正式落盘**：本轮只证明“隔离副本中候选实现 + 候选规则 + 官方校验函数”链路可跑通，不替代 P-401/主线合入 P-203/P-204 候选。
2. **不是真实次日复现**：真实次日仍需等主线产生真实 `objective_attempt` 并在真实目标日重跑 `check-nextday-ready.mjs` 转 READY；不得用本轮模拟结果填写真实次日证据。
3. **六科 REV 外部待闭 6/6**：按 `20261230-P210六科接口缺口关闭清单.md` 的 `IF-<节>-REV-01` 由 P-401/主线及 P-400/P-402/P-203 等 owner 完成准入、合入与真实落盘。
4. **未重跑 D 盘扫描**：真实次日 NOT_READY 引用归档结果快照，未向 D 盘写入任何内容。

## 续跑提示词

```text
接力 P-200 子任务：读取 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p210-review-chain-rehearsal\HANDOFF.md`，复跑 `node rehearse-p210-review-chain.mjs`，核对 exit 0 / PASS / simulated:true / 六科 REV 6/6 待闭 / 真实哈希不变。边界：只写该演练目录，不写正式 P-201/P-203/P-204 状态回执、content、应用、D 盘。若 P-203/P-204 候选已合主线，另开只读复核任务，不复用本轮模拟结果充当真实证据。
```
