# HANDOFF · P-210 六科证据链解锁清单（只读）

- 状态：**本轮完成**（只读清单；**不关闭任何格**；未改任何正式 content / 状态 / 回执 / 应用）。
- 写域：仅 `回执/P-200/subagents/P206回填源级方案-20261230/p210-evidence-unlock-inventory/`。

## 产物

| 文件 | 大小 | SHA-256 | 说明 |
| --- | ---: | --- | --- |
| `p210-evidence-unlock-inventory.json` | 45,747 B | `3bec7d8da2489d3ba318c44fca4e6350e9cbd731956702a21bdd29e7a2e7081b` | 机读清单：六节计数/题号/缺陷分布/active 客观口径/examChain/owner 最小解锁路径 |
| `p210-evidence-unlock-inventory.md` | 25,657 B | `c2632df532b5c987db6d53606b871e2bdbdee2d11f0cc15ada28e319047793ce` | 人读清单：总盘表 + 逐科证据链 + 解锁路径表 + 口径未决 |
| `check-p210-evidence-unlock-inventory.mjs` | 23,868 B | `a60a7ccc9ee9b9dde5ecc034f15d92d9f8a4484f53bb87aeeb4e97eee830197f` | 只读一致性校验脚本（源文件、题号归属、MD/JSON、待核口径） |
| `build-p210-evidence-unlock-inventory.mjs` | 26,633 B | `3d604aa98d3c74981ed859dc4542708ffc108b2733325b570f7a8446197f5f50` | 辅助生成脚本（从源只读派生 JSON/MD，便于复现） |
| `HANDOFF.md` | 本文件 | — | 交接记录 |

## 实跑

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-evidence-unlock-inventory\check-p210-evidence-unlock-inventory.mjs"
```

- 实际退出码：**0**
- 首行：`check-p210-evidence-unlock-inventory: PASS 1076/1076`
- 合计：`total=59 active=29 needs-repair=30 quarantined=0 active 客观=0 active 非客观=29｜closedCells=0｜allCellsClosed=false`

## 逐科结论摘要（全部来自 question-map + banks + 既有 closeout）

| 节 | 项目 | 挂题总数 | active | needs-repair | quarantined | active 客观 | needs-repair 缺陷分布与题号 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| YW-1-1 | P-211 | 0 | 0 | 0 | 0 | 0 | 无（question-map 无本节条目；样例题 `deepen-KK.v1.json#items[57]` 在隔离区） |
| YY-0-2 | P-213 | 0 | 0 | 0 | 0 | 0 | 无（question-map 无本节条目；样例题 `QJ-YY-YD-002-01` 在隔离区） |
| SX-4-4 | P-212 | 38 | 29 | 9 | 0 | 0 | `missing-answer+missing-solution` × 9：`TEXTBOOK-B-SX-413/421/429/434/435/438/446`、`TEXTBOOK-SX-60/62`；active 29 条 banks 均 `kind=exercise`（24 人教B版 + 5 教材习题，非客观；按既有 closeout 结论记 active 客观=0，kind 口径标待核） |
| WL-3-4 | P-214 | 7 | 0 | 7 | 0 | 0 | `missing-answer+missing-solution` × 7：`TEXTBOOK-WL-143`—`149` |
| HX-1-2 | P-215 | 9 | 0 | 9 | 0 | 0 | `missing-answer+missing-solution` × 9：`TEXTBOOK-HX-167/168/169/170/171/172/173/174/181` |
| SW-1-2 | P-216 | 5 | 0 | 5 | 0 | 0 | `missing-answer+missing-solution` × 5：`TEXTBOOK-SW-238`—`242` |

- 所有 needs-repair 题在 banks 中 `hasAnswer=false`、`hasSolution=false`（缺答案+缺解析）；admission-status 与 question-map 对六节全部条目状态/缺陷一致（0 失配）。
- `types.json`：YW-1-1、YY-0-2 无本节定义；SX 5 型、WL 3 型、HX 3 型、SW 3 型。
- `content/knowledge/exam-structured/question-card-map.json` 当前不存在；六科 exam chain 均**未通**、无 questionId 映射，12 条候选全部 `reviewStatus=待核`，本清单不写成已通。

## owner 最小解锁路径（每科四类，全部待核/待闭；本清单不关闭任何格）

1. **P-402 / P-400 / P-401 修复或准入**：SX 9 / WL 7 / HX 9 / SW 5 条 needs-repair 均缺 `missing-answer` + `missing-solution`（answers & solutions）；YW/YY 无 needs-repair，需 P-400 先裁定隔离样例题准入、P-402/P-401 补挂 question-map 与 types（YW/YY 当前无 types 本节）。另 WL/HX/SW 节点卡缺口随单标注。
2. **P-401 / 主线 / P-203 准入客观题**：SX-4-4 按 P-203 `回执/P-203/sx44-objective-samples-20plus.json` 25 道候选（choice 17 / fill 8；`candidate-pending-review`、`reviewStatus=待核`）合入 active 或补客观题；其余科准入/补题至 active 客观≥1。
3. **P-206 / P-300 / P-401 题卡映射**：在 `question-card-map.json` 登记题级映射（主候选待核：YW `P206-EXAM-0737`、YY `P206-EXAM-0762`、SX `P206-EXAM-0294`、WL `P206-EXAM-0380`、HX `P206-EXAM-0004`、SW `P206-EXAM-0085`）；无 questionId 映射前 exam chain 不得写已通。
4. **P-201 / P-204 回炉依赖**：须先有≥1道 active 客观题且 P-401/主线回传真实答错 attempt，才可映射 P-204 dueQueue/回炉到 P-201 todayPlan 并过 v0.4；当前均未具备，回炉仍外部待闭。

## 未完成 / 未决（均为外部 owner）

- 六科证据/回炉格仍为**外部待闭**；本清单只读，不关闭任何格。
- 待 P-400/P-402/P-401 修 needs-repair 或准入隔离样例题；待 P-401/主线合入 P-203 25 道 SX 候选；待 P-206/P-300 落 question-card-map 正式映射；待 P-201/P-204 具备真实 attempt 后回炉复现。
- SX active 29 条 kind 来自 banks 交叉（`kind=exercise`）而非 question-map 字段；按既有 closeout 结论记 active 客观=0，若主线另定教材习题内可判客观子问口径，需另标待核更新。

## 下一句续跑提示词

> 接力：先重跑 `node 回执\P-200\subagents\P206回填源级方案-20261230\p210-evidence-unlock-inventory\check-p210-evidence-unlock-inventory.mjs`（期望 PASS 1076/1076、exit 0）；如 question-map / admission-status / banks / 题卡映射有更新，先重跑 `build-p210-evidence-unlock-inventory.mjs` 再跑 check，保持只读、不关闭任何格，仍不得把无 questionId 映射的 exam chain 写成已通。
