# P-204 第五棒前置 · findings（P-200 子智能体草案）

- 日期：2026-12-29
- 唯一可写目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第五棒前置\`
- 只读输入：`回执/P-204/relearn-path.mjs`、`check-relearn-path.mjs`、`20261229-第四棒-R4候选与H段-回执.md`、`prepare-formal-ids.mjs`；`回执/P-201/todayPlan-contract-v0.2.md`、`check-today-plan.mjs`；`回执/P-208/stage-pack.example.v0.1.json`；`回执/P-203/sx44-objective-samples-20plus.json`；`应用/` 引擎（只读加载）；`D:\Data\ShouzhongZhitong`（只读扫描）。
- 结论：`check-todayplan-v02.mjs` **PASS 32/32（exit 0）**；`check-nextday-ready.mjs` exit 0，报告结论 **未就绪：未取到 2026-12-28 真实学习证据**。

## 一、做了什么

1. `check-todayplan-v02.mjs`：只读 import 当前 `回执/P-204/relearn-path.mjs` 的 `proposeNextDayPlan`/`toTodayPlanItems`/`deriveDueQueue`/`questionStates`，用只读加载的 `应用/` 引擎与 P-208 v0.1 示例包 + P-203 25 道样本构造 H2/H3/H4/H4b/H5/H5b/H1 场景；把 `toTodayPlanItems` 输出组装为 todayPlan 后用独立 v0.2 校验器逐字段检查；同时用反例验证校验器能拦住越界形态。
2. `check-nextday-ready.mjs`：只读递归 stat `D:\Data\ShouzhongZhitong` 全部文件按本地日期归日；只读扫描 `Local Storage`/`IndexedDB`/`Session Storage`/`WebStorage`/`logs`/根 JSON 内容（排除 Cache/Code Cache 等缓存目录），检查日期字样与 `quiz_attempt/objective_attempt/relearn/attempt/dueQueue/selfCount/错题回炉` 学习证据；输出 `nextday-report.json`。
3. `20261229-P204第五棒-合入交接-草案.md`：候选文件/导出清单、调用点/数据形状、P-208 v0.1/P-201 v0.2 依赖、正式题号依赖、回滚、真实次日待核、给 P-204 正式窗的采纳步骤。
4. `findings.md`：本文件。

## 二、联调结果（`check-todayplan-v02.mjs`，PASS 32/32）

运行命令：`node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第五棒前置\check-todayplan-v02.mjs"` → 最后两行：

```
P-204→todayPlan v0.2 联调：PASS (32/32)
EXIT=0
```

场景摘要（实测）：

| 场景 | P-204 候选输出 | `toTodayPlanItems` 映射 | todayPlan v0.2 校验 |
| --- | --- | --- | --- |
| H2 两单元等待期（12-28，已过关未到期） | 1 件 `SX-4-5-read:R4_NEW_UNIT:phasePack`，10min，capacityMin=25 | `taskId=SX-4-5-read, unitId=SX-4-5, reasonCode=R4, source=phasePack, minutes=10`，title 保留「待 P-402 内容确认」 | PASS；items 10 ≤ 25；deferred 空；三处同数 total=1/pending=1/dueCount=0 |
| H3 12-28 错 1 题（两单元） | 1 件 `SX-4-4-relearn:R2_RELEARN`（questionIds=[candidate-SX44-001]，5min），不出 R4 | `taskId=SX-4-4-relearn, reasonCode=R2, source=dueQueue, minutes=5` | PASS；与 v0.2 映射 `R2_RELEARN→R2+dueQueue` 一致 |
| H4 12-31 到期（两单元） | 1 件 `SX-4-4-review:R1_DUE_REVIEW`，5min | `taskId=SX-4-4-review, reasonCode=R1, source=dueQueue, minutes=5` | PASS |
| H4b STALE（2027-02-15，两单元） | 1 件 `SX-4-4-review:R1_DUE_REVIEW:stale=true`，不出 R4 | `reasonCode=R1, source=dueQueue` | PASS |
| H5 混合映射（review + 2×R4 + relearn，含重复 R4 注入） | 去重后 3 条 | `SX-4-4-review:R1:dueQueue`、`SX-4-5-read:R4:phasePack`、`SX-4-4-relearn:R2:dueQueue` | PASS；总分钟 5+10+5=20 ≤ 25；三处同数 total=3/pending=3/**dueCount=1**；完成 1 件后 total=3/pending=2/dueCount=1 |
| H5b 容量不足（capacityMin=5 < R4 10min） | items=[]，deferred 1 件 `SX-4-5-read:R4_NEW_UNIT`，带 `deferredReason=CAPACITY`，无 `overflow:true`，nextUnitId=SX-4-5 | 映射后 items=[]；deferred 1 件 `reasonCode=R4, source=phasePack, deferredReason=CAPACITY, minutes=10, 无 overflow` | PASS；允许 items 空但 deferred 非空；三处同数 total=0 |
| H1 单 slice 等待期（产品包 PACK 无 nextUnit） | items=[] / deferred=[] / `NO_NEXT_UNIT_SINGLE_SLICE` | 映射后仍为空 | 校验器报「items 为空且 deferred 为空（v0.2 未定义空计划形态）」，未伪造任务，记录为 P-201 待确认 |
| 反例 7 组 | R4 带 overflow / 同 taskId 重复 / source 非枚举 / deferredReason 非枚举 / 非单件 R1 超容 / deferred 带 overflow 均被拒；单件 R1 超容带 overflow:true 被允许 | — | 校验器拦截正确；单件 R1 例外三处仍 total=1/pending=1/dueCount=1 |

### 测试期望修正（重要，不是实现/契约冲突）

- 第一版测试脚本把 H3 期望写成 `R2_RELEARN → R1`，并把 H5 `dueCount` 期望写成 2，导致首跑 FAIL 29/32。
- 核查后确认：**按 P-201 v0.2 映射口径 `R1_DUE_REVIEW / R2_RELEARN → reasonCode:'R1'/'R2' + source:'dueQueue'`，R2_RELEARN 应为 `reasonCode:'R2' + source:'dueQueue'`；当前 P-204 `relearn-path.mjs` 的 `toTodayPlanItems` 实际输出就是 R2 + dueQueue（是对的）**。
- 按 P-201 `check-today-plan.mjs` 口径，`dueCount` 只统计 `reasonCode==='R1'`；H5 混合的 3 条中只有 `SX-4-4-review` 是 R1（`SX-4-4-relearn` 是 R2、`SX-4-5-read` 是 R4），因此 **dueCount=1 是对的**。
- 处理：只修改本目录 `check-todayplan-v02.mjs` 的测试期望（H3 期望 R2、H5 dueCount 期望 1），未改 P-204/P-201 任何文件；复跑 **32/32 PASS、exit 0**。
- 这是**测试期望修正，不是实现/契约冲突**；P-204 候选当前 `toTodayPlanItems` 与 P-201 v0.2 映射一致。注意若未来回退到旧版映射（把 R2_RELEARN 归 R1），本脚本会再次失败，可作为回归护栏。

## 三、nextday 实测结论

运行命令：`node "...\P204第五棒前置\check-nextday-ready.mjs"` → exit 0（仅表示脚本运行成功）。

关键输出：

```
总文件=787；12-27写入=175；12-28写入=0；12-29写入=422
最新写入：2026-12-29 GrShaderCache/data_1 @ 2026-12-29T15:19:34.390+08:00
存储扫描：文件=33；attempt/relearn证据=false；存储日期命中={"2026-12-27":4,"2026-12-28":0,"2026-12-29":11}
就绪结论：未就绪：未取到 2026-12-28 真实学习证据（ready=false）
```

- **最新写入日期**：2026-12-29（`GrShaderCache\data_1 @ 15:19:34+08:00`）。
- **12-28 / 12-29 写入数**：12-28 = **0**；12-29 = **422**（其中 Cache/Code Cache/GPUCache/ShaderCache/Service Worker/Extension State/logs/根状态等启动缓存/运行时状态 404 个；Local Storage 7 / Session Storage 5 / IndexedDB 4 / WebStorage 2 共 18 个存储相关文件）。
- **是否存在 attempt/relearn 学习证据**：**否**。只读扫描 33 个存储/日志/根 JSON 文件（排除缓存目录避免应用代码字符串假阳性），`quiz_attempt`、`objective_attempt`、`relearn`、`attempt`、`dueQueue`、`selfCount`、`错题回炉` 命中均为 0；`Local Storage/leveldb/000088.log` 与 `logs/desktop.log` 只出现日期文本（12-27、12-29），**无 2026-12-28**（存储日期命中 12-28=0）。
- **就绪结论**：**未就绪**（`ready=false`）。12-29 的 422 个写入是应用启动缓存/日志/运行时状态，**未把 12-29 启动缓存当学习证据**；待用户真实完成次日学习后，由 P-204 正式窗复跑本脚本只读确认。
- 扫描期间 `Local Storage/leveldb/LOCK`、`Session Storage/LOCK` 返回 EBUSY，已记入报告 `storageScan.files[].error`，不影响结论；应用若仍在运行，写入数/最新时间会动态变化，以复跑时报告为准。
- 报告文件：`nextday-report.json`（`schema: shouzhong/p204-nextday-readiness/v1`，`generatedAt: 2026-12-29T07:22:18.304Z`）。

## 四、与 P-204 / P-201 现有文件的差异与风险

1. **P-204 `toTodayPlanItems` 当前已对齐 v0.2 映射**（`R1_DUE_REVIEW→R1+dueQueue`、`R2_RELEARN→R2+dueQueue`、`R4_NEW_UNIT→R4+phasePack`、`R3→R3+slice`）；本草案首跑 FAIL 是本脚本测试期望写错，已按实测与 v0.2 修正为 32/32，不是 P-204 实现或 P-201 契约冲突（详见 §二「测试期望修正」）。若 P-204 回退到旧映射（R2_RELEARN→R1），本脚本会失败，可作回归护栏。
2. **`toTodayPlanItems` 丢弃 `deferredReason`/`overflow`**：该函数只输出 6 字段；组装 todayPlan 的 `deferred[]` 时必须从 P-204 原始 `deferred` 项带回 `deferredReason:'CAPACITY'`（且不能给 R4 带 `overflow:true`）。本脚本的 `mapProposal/buildPlan` 已按此适配；应用层合入时必须同样处理，否则 v0.2 `deferredReason` 校验不通过。
3. **P-201 `check-today-plan.mjs` 对空 `items` 的校验与 v0.2 场景不一致（待 P-201 确认）**：该脚本第 17 行 `if (!Array.isArray(plan.items) || !plan.items.length) errs.push('items 为空')`，一律要求 items 非空；但 P-204 H5b（容量不足全部顺延）产出 `items=[]、deferred=[R4]`，且 H1 单 slice 等待期产出 `items=[]、deferred=[]`。本草案校验器按「items 空但 deferred 非空允许；items 与 deferred 都空则报空计划未定义」处理，H5b 通过、H1 被标为待确认。建议 P-201 v0.3 明确空计划与全顺延的合法形态；P-201 的 `check-today-plan.mjs` 不是通用校验器（只校验固定示例），不影响本次 32/32，但两处口径需统一。
4. **H1 空计划无 todayPlan 形态**：单 slice 等待期 P-204 返回 `items=[]`、`NO_NEXT_UNIT_SINGLE_SLICE`；P-201 v0.2 未定义「空 items」todayPlan 如何被三处视图消费。本草案不伪造任务，只记录缺口；建议 P-201/P-208 给出空窗口提示或延迟计划形态。
5. **R2/R3 容量规则未扩围**：P-204 第四棒回执 §4 第 2 项：R2 回炉（最高优先级）与 R3 仍沿用候选行为，本轮仅 R4 按容量进 deferred；本脚本 H3 的 R2 仅 5min、capacity=25 未触及 R2 超容边界。若 P-201 v0.2 要求「按优先级装入直到下一项超容」适用于 R2/R3，另开小棒处理并补断言；当前未覆盖 R2/R3 容量边界。
6. **P-208 v0.1 与 P-402 内容**：`SX-4-5` 标题保留「待 P-402 内容确认」，本脚本只校验标题保留该标注与字段齐全，不确认正式内容；正式合入以 P-402 为准。
7. **应用引擎只读加载的漂移风险**：本脚本通过 `vm` 只读加载 `应用/data/stage-pack.js`、`src/review-engine.js`、`src/schedule-engine.js`、`src/stage-pack.js`；若他窗改动这些文件，引擎行为可能变化导致场景漂移。脚本不改应用文件，运行前可看 git/文件时间确认同版。
8. **正式题号未回填**：`prepare-formal-ids.mjs` 干跑仍为 25 候选 → 25 条 `待P-401号`，未匹配 11 处（夹具 `candidate-SX44-01`），正式合入依赖 P-401 active 包给号；本草案未改任何题号或文档引用。
9. **并发改动观察**：P-204 目录在本次只读期间已存在外部第五棒文件（`prepare-formal-ids.mjs` 扫描到 21 个文件，含第五棒回执/交接单）；本草案未读写这些第五棒文件、未改 P-204 目录。正式窗采纳时以 P-204 当前文件为准，避免覆盖。

## 五、给正式窗的提示

- 直接采纳步骤见 `20261229-P204第五棒-合入交接-草案.md` §7：复制 `check-todayplan-v02.mjs`、`check-nextday-ready.mjs` 到 `回执/P-204/` 后复跑；两脚本自动适配 P-204 目录路径（在 `回执/P-204/` 下运行时自动 import `./relearn-path.mjs`、读 `../P-208/...`、`../P-203/...`，nextday 报告写脚本所在目录）。
- 复跑期望：`check-todayplan-v02: PASS (32/32)` exit 0；`check-nextday-ready.mjs` exit 0 且当前报告为未就绪（真实次日待核，不得用注入/受控/候选复现替代）。
- 不要为通过本脚本去改 P-204/P-201 映射口径；若将来改映射，先核对 P-201 v0.2 原文与 P-201 `check-today-plan.mjs` 的 `dueCount` 口径。

## 六、越界声明

- 仅在 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P204第五棒前置\` 写入 5 个文件：`check-todayplan-v02.mjs`、`check-nextday-ready.mjs`、`nextday-report.json`、`20261229-P204第五棒-合入交接-草案.md`、`findings.md`（全部在本目录）。
- **未修改**：`回执/P-204/`（未写任何文件，包括未跑 `check-relearn-path.mjs` 以免写其 result JSON；只读运行 `prepare-formal-ids.mjs` 干跑且未写文件）、`回执/P-201/`、`回执/P-208/`、`回执/P-203/`、`应用/`、`content/`、`法/`、`项目总表.json`、`状态/`、D 盘任何数据。
- `D:\Data\ShouzhongZhitong` 仅只读 stat/读取内容；未创建/修改/删除任何文件；未使用注入或受控环境伪造次日证据。
- 未写入长期记忆/偏好；未执行部署或安装；未修改测试向量期望文件。