# P-210 回炉链路隔离演练报告（SX-4-4 模拟 fixture，非真实证据）

- **性质**：P-200 只读/隔离演练；`simulated:true`；**不是真实答题证据，不是正式落盘**。
- **生成时间**：2026-12-30T10:42:43.122Z
- **结论**：**PASS**（exit 0；检查 25/25 通过）
- **唯一写入目录**：`回执/P-200/subagents/复核-P210六科首棒-20261230/p210-review-chain-rehearsal/`
- **边界**：只在 `%TEMP%` 隔离副本执行并清理；不改正式 P-201/P-203/P-204 状态回执，不改 `content/`、`应用/`、D 盘；不改正式 P-210 状态/回执。

## 1. 输入（只读；复制到临时副本后加载）

| 输入 | 字节 | SHA-256 | 临时副本核对 |
| --- | ---: | --- | --- |
| `回执/P-200/subagents/P203-E04E05候选实现/objective-attempt.mjs` | 21825 | `cbee110e40aa8eba8c07e2f737dcfd1abd5284d47544f9e8f7ecc1e770f6b0a8` | 一致 |
| `回执/P-200/subagents/P204第六棒候选/relearn-path.mjs` | 27251 | `ac338ccaecd7f0c4827c09d5c52094c311d160ccac443517bf5d4d67690ad035` | 一致 |
| `回执/P-203/sx44-objective-samples-20plus.json` | 112614 | `5b02e90f45c6dbcd9817a42ab345c6a6e29d76a2779abf7bbb1319cf8f99af16` | 一致 |
| `回执/P-201/check-today-plan.mjs` | 8039 | `7956c583b1ec4ecb66a7767c294f1b2f86c1985bc90367b86495fd74a89ece41` | 一致 |
| `回执/P-201/todayPlan.example.json` | 642 | `de1327a2c16e7ec72969e75d6c1833b5d50d9db84eed0eafbb61c5a0874b7702` | 一致 |
| `回执/P-208/stage-pack.example.v0.1.json` | 3721 | `3000e3e71832e24e0acf5f7fbe39a8d12c053a992d3ab3fcb48644721b8e02cf` | 一致 |
| `应用/data/stage-pack.js` | 9861 | `6cad68add91edd4fa820f2f6bce67fc256b5a9704d0fcb00e6b720daa9e19ef3` | 一致 |
| `应用/src/review-engine.js` | 7114 | `7e872a994226b7eecffa57e0798975cd95a0930221e325e72b79ef8782c7c88e` | 一致 |
| `应用/src/schedule-engine.js` | 11684 | `d790677ff5cb4a806bab744816e2bc49bc83d61a9236d93074de15b5feb1fb5f` | 一致 |
| `应用/src/stage-pack.js` | 19437 | `e8638da9a2ad181783a3fa87ee35fa66e73ba81df5185fded5b1f4f92feac410` | 一致 |

- **SX-4-4 候选样本**：`回执/P-203/sx44-objective-samples-20plus.json`，25 道，全部 `candidate-` 前缀、`reviewStatus=待核`、`status=candidate-pending-review`、`activeMarked=0`；**25 道未准入 active**，本轮不把它们写成已准入。
- **P-208 阶段包示例**：`回执/P-208/stage-pack.example.v0.1.json`，`id=g1-final-2027`，`version=2026-12-29.0`，slice=`SX-4-4`。
- **P-201 官方校验函数**：从 `回执/P-201/check-today-plan.mjs` 复制到临时副本后加载其 `validate()`（源 SHA-256 `7956c583b1ec4ecb66a7767c294f1b2f86c1985bc90367b86495fd74a89ece41`），未改官方脚本。

## 2. 演练链路（全部为 simulated:true）

### 2.1 显式 simulated:true 的 SX-4-4 候选 fixture

- `simulated:true`，`nonEvidence:true`。
- 取材：`candidate-SX44-001`（P-203 25 道候选之一；`kind=choice`，`status=candidate-pending-review`，`reviewStatus=待核`）。
- 模拟错误作答：`A`（正确项 `B`）；模拟事件时间 `2026-12-30T20:15:00+08:00`；eventId=`sim-p210-rehearsal-sx44-wrong-001`。
- 明确：这是临时副本里的模拟 fixture，**不是真实 attempt，不写入任何正式存储**。

### 2.2 Step 1：错误客观 attempt（P-203 候选实现）

- `gradeObjectiveAttempt`：`outcome=graded`，`correct=false`，`result=wrong`，`ruleVersion=single-choice-v1`，`normalized=A`。
- `deriveEvidenceEvent`：`outcome=event`，`derivedClass=objective_attempt`，`valid=true`。
- 生成事件：`id=sim-p210-rehearsal-sx44-wrong-001`，`refs.questionId=candidate-SX44-001`，`refs.evidenceMode=auto`，`value.self=false`，`value.correct=false`，`value.result=wrong`，`value.gradedBy=auto`。
- `appendQuizAttempt`：`ok=true`，`derivedClass=objective_attempt`；内存 store 计数：events=1、objectiveAttempts=1、objectiveCorrectQuestions=0、selfCount=0；pendingQuestionIds/dueQueue 未被 append 改写。
- 读侧分类：`{"derivedClass":"objective_attempt","isSelfAttempt":false,"isObjectiveAttempt":true}`。

### 2.3 Step 2：P-204 候选 relearn / dueQueue 规则

- `questionStates(events, 'SX-4-4')`：total=1，pendingCount=1，pending=["candidate-SX44-001"]，题目状态=`需回炉`。
- 初判 judgement：`state=需回炉`，`reasonCode=KEEP_RELEARN`，`detail=客观作答 0/1（0%），错题待回炉 1 题`。
- dueQueue：`reasonCode=DQ_HAS_RELEARN`，`reasonText=有客观错题待回炉，进 nextDay todayPlan（R2_RELEARN）`，`pendingQuestionIds=["candidate-SX44-001"]`。
- dueQueue items：`SX-4-4-relearn` / `R2_RELEARN` / 5min / questionIds=["candidate-SX44-001"]。
- proposal items：`SX-4-4-relearn` / `R2_RELEARN` / `错题回炉` / 5min / source=relearn。

### 2.4 Step 3：2026-12-31 次日 todayPlan（P-204 toTodayPlan）

```json
{
  "schema": "workbench/today-plan/v0",
  "date": "2026-12-31",
  "capacityMin": 25,
  "subjectName": "数学",
  "sliceTitle": "4.4 对数函数",
  "items": [
    {
      "unitId": "SX-4-4",
      "taskId": "SX-4-4-relearn",
      "title": "回炉：重做 1 道客观错题（自动判分）",
      "reasonCode": "R2",
      "minutes": 5,
      "source": "dueQueue"
    }
  ],
  "deferred": [],
  "source": {
    "id": "g1-final-2027",
    "version": "2026-12-29.0"
  }
}
```

- 说明：R2_RELEARN 按候选实际映射口径转为 todayPlan 的 `reasonCode=R2`、`source=dueQueue`；taskId 保持 `SX-4-4-relearn`；`deferred=[]`，无 `emptyState`。**此计划是模拟生成物，不是 2026-12-31 真实次日计划。**

### 2.5 Step 4：P-201 官方 validate() 校验

- 来源：`回执/P-201/check-today-plan.mjs#validate`（复制到临时副本后加载同一函数）。
- 结果：`errors=[]`，`count=1`，`minutes=5`，**PASS**。
- 校验口径：v0.4 严格（空窗日 emptyState；全顺延日全 CAPACITY；非空窗日不得带 emptyState；items 不超 capacityMin；R1—R5/source 枚举合法）。

## 3. 哪些是模拟，哪些是真实结论

| 类型 | 内容 |
| --- | --- |
| **模拟（simulated:true）** | 候选样本 `candidate-SX44-001` 的模拟错误作答与模拟 objective_attempt；P-204 候选 relearn/dueQueue 对该模拟事件的规则输出；2026-12-31 次日 todayPlan 对象。 |
| **真实结论（只读事实）** | SX-4-4 25 道客观题仅候选（待核、active=0）；正式 question-map 中 SX-4-4 无 active 客观题（active 29 全主观、needs-repair 9）；其余五科 0 active 或全 needs-repair；无真实答题 attempt；P-203/P-204 候选未合主线；真实次日检查仍 NOT_READY；真实文件前后哈希未变。 |
| **不得写成** | 不得写成“真实次日已复现”“六科回炉已通”“25 道已准入 active”“正式 todayPlan 已落盘”。 |

## 4. 六科 REV 格仍外部待闭（6/6）

| 项目 | 节 | 状态 | 真实原因（逐科） |
| --- | --- | --- | --- |
| P-211 | YW-1-1 YW | 外部待闭 | YW-1-1 question-map 0 条，无 active 客观题；样例题 deepen-KK.v1.json#items[57] 仅在隔离区、未准入。 无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 均为归档候选、未合主线。 真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。 |
| P-212 | SX-4-4 SX | 外部待闭 | SX-4-4 无 active 客观题：question-map 38 条中 active 29 全为教材主观题，另有 9 条 needs-repair。 P-203 的 25 道 SX-4-4 客观题仅候选（candidate- 前缀、status=candidate-pending-review、reviewStatus=待核），active=0，未合入正式题库。 无真实答错 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合入主线。 真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）；本轮模拟不能替代真实次日证据。 |
| P-213 | YY-0-2 YY | 外部待闭 | YY-0-2 question-map 0 条，无 active 客观题；样例题仅在隔离区、未准入。 无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。 真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。 |
| P-214 | WL-3-4 WL | 外部待闭 | WL-3-4 question-map 7 条全为 needs-repair（无 active 客观题）；样例题 TEXTBOOK-WL-143 缺答案/解析（missing-answer、missing-solution）。 无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。 真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。 |
| P-215 | HX-1-2 HX | 外部待闭 | HX-1-2 question-map 9 条全为 needs-repair（无 active 客观题）；样例题 deepen-KK.v1.json#items[28] 在隔离区。 无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。 真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。 |
| P-216 | SW-1-2 SW | 外部待闭 | SW-1-2 question-map 5 条全为 needs-repair（无 active 客观题）；样例题 deepen-KK.v1.json#items[40] 在隔离区。 无真实答题 attempt 进入 dueQueue；P-203 objective-attempt 与 P-204 relearn-path 候选未合主线。 真实次日仍 NOT_READY（归档检查 targetNextDay=2026-12-28，ready=false）。 |

- **共同结论**：六科 REV 格仍 **6/6 外部待闭**；核心原因：无 active 客观题与真实答错 attempt；P-203 objective-attempt / P-204 relearn-path 候选未合入主线；真实次日仍 NOT_READY。
- **真实次日快照**（只读归档，未重跑 D 盘）：`盘点/项目体系/回执/P-200/subagents/P204第六棒候选/check-nextday-ready-result.json`（at=2026-12-29T08:29:27.032Z，targetNextDay=2026-12-28，ready=false，writesOnNextDay=0）→ 未就绪（待核：未取到真实次日学习证据）——不得用 12-29 启动缓存或注入/受控复现替代。

## 5. 真实文件前后哈希零变化

| 目标 | 路径 | 文件数 | 字节 | 前 | 后 | 状态 |
| --- | --- | ---: | ---: | --- | --- | --- |
| state:P-201 | `盘点/项目体系/状态/P-201.json` | 1 | 2477 | `05176d9b71b7…808d` | `05176d9b71b7…808d` | 未变 |
| state:P-203 | `盘点/项目体系/状态/P-203.json` | 1 | 7531 | `d410015f651c…fd50` | `d410015f651c…fd50` | 未变 |
| state:P-204 | `盘点/项目体系/状态/P-204.json` | 1 | 10200 | `9cdc36345968…9c80` | `9cdc36345968…9c80` | 未变 |
| state:P-208 | `盘点/项目体系/状态/P-208.json` | 1 | 1713 | `b0da4a403365…f69d` | `b0da4a403365…f69d` | 未变 |
| state:P-210 | `盘点/项目体系/状态/P-210.json` | 1 | 11514 | `b4e0230969d0…d33e` | `b4e0230969d0…d33e` | 未变 |
| receipts:P-201 | `盘点/项目体系/回执/P-201` | 16 | 45437 | `3267fc3a545b…08d2` | `3267fc3a545b…08d2` | 未变 |
| receipts:P-203 | `盘点/项目体系/回执/P-203` | 43 | 772273 | `587146612b6b…e663` | `587146612b6b…e663` | 未变 |
| receipts:P-204 | `盘点/项目体系/回执/P-204` | 55 | 5045949 | `6b584ad03269…994c` | `6b584ad03269…994c` | 未变 |
| receipts:P-208-example-pack | `盘点/项目体系/回执/P-208/stage-pack.example.v0.1.json` | 1 | 3721 | `3000e3e71832…02cf` | `3000e3e71832…02cf` | 未变 |
| candidate:P203-E04E05 | `盘点/项目体系/回执/P-200/subagents/P203-E04E05候选实现` | 3 | 72990 | `8e07b807bb3b…9fb3` | `8e07b807bb3b…9fb3` | 未变 |
| candidate:P204 | `盘点/项目体系/回执/P-200/subagents/P204第六棒候选` | 11 | 214034 | `2b2c18441b86…1bdb` | `2b2c18441b86…1bdb` | 未变 |
| proposal:P210-gap-closeout | `盘点/项目体系/回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md` | 1 | 16793 | `bb654a324b36…5426` | `bb654a324b36…5426` | 未变 |
| app:stage-pack-data | `应用/data/stage-pack.js` | 1 | 9861 | `6cad68add91e…9ef3` | `6cad68add91e…9ef3` | 未变 |
| app:review-engine | `应用/src/review-engine.js` | 1 | 7114 | `7e872a994226…c88e` | `7e872a994226…c88e` | 未变 |
| app:schedule-engine | `应用/src/schedule-engine.js` | 1 | 11684 | `d790677ff5cb…fb5f` | `d790677ff5cb…fb5f` | 未变 |
| app:stage-pack | `应用/src/stage-pack.js` | 1 | 19437 | `e8638da9a2ad…c410` | `e8638da9a2ad…c410` | 未变 |

- 汇总：**全部未变（真实状态/回执/候选/输入/应用文件前后哈希一致）**。
- 临时目录：`%TEMP%` 隔离副本已清理（`cleaned=true`）。

## 6. 复跑命令与验收

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p210-review-chain-rehearsal\rehearse-p210-review-chain.mjs"
```

- 期望：**exit 0**，stdout 含 `PASS`；`report.json` 与 `REPORT.md` 含 `simulated:true` 和六科 REV 6/6 外部待闭结论；真实文件哈希不变。
- 本脚本只写本演练目录的 `report.json`、`REPORT.md`；不写正式 P-201/P-203/P-204 状态/回执、content、应用、D 盘。
