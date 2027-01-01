# 草案 p201-todayplan-questionids · todayPlan item 透传 questionIds

> schema `p209/interop-v4/adoption-draft-v1`｜状态：adoption-draft（只提案，未代改）｜生成时点 2027-01-01T11:00:00+08:00
> 来源提案：`P-P201-01-OPTIONAL-QUESTIONIDS`、`PR-P201-01`

## 一句话

todayPlan v0.4 的 `items[]` 不带题号：P-204 任务层 `questionIds`（`relearn-path.mjs` L168）在 `toTodayPlanItems` 投影（L383 仅六键）时被丢弃；建议 **v0.5 minor 升版**，为 item 增可选 `questionIds: string[]` 与 `p204ReasonCode`，旧 shape 与三处视图计数不变。

## 现状（2027-01-01 实测，只读）

- 契约最新 `todayPlan-contract-v0.4.md`（3329 B）：L17 规定 `items[]` 等定义同 v0.3；v0.3 L25-L35 字段表仅 5 必填（`unitId/taskId/title/reasonCode/minutes`）+ 可选 `source/overflow`，无 questionIds；v0.4 只新增顶层 `emptyState`。
- `todayPlan.example.json`（642 B，`workbench/today-plan/v0`）：2 个 R3 item，每条 5 键，无 questionIds；P-201 全目录 grep `questionIds|p209Refs|recallUnitIds` **0 命中**。
- `check-today-plan.mjs`（8039 B）：L44 item 必填键恰为五键；只校验必填/枚举/计数，**无未知字段白名单**；实跑 exit 0（items=2 minutes=30/30，4 项反向对照报错）。
- P-204 `relearn-path.mjs`（18291 B）：L168 `questionIds: pending.slice()`；L383 投影 `{unitId,taskId,title,reasonCode,minutes,source}` 六键，questionIds 被丢；R2_RELEARN→`reasonCode:"R2"`+`source:"dueQueue"`（L378-L382）。
- v2 契约 `data/接口契约-v2.json#/todayPlan`：`carriesQuestionIds=false`；`p209PointerRule` 要求按 `taskId`（R2 为 `<unitId>-relearn`）/`unitId` 回查，禁止从 title 解析。
- 资格语义：questionIds 只定位题单，**不新造 R2 资格/掌握规则**；自评不计掌握沿用 v2 契约 R3（`evidenceMode=auto && self=false`，主观题 `evidenceEligible=false`）。

## 字段级草案（详见 draft.json#fields / #ops）

| 字段·位置 | 现值 | 拟改 | 兼容 | 为什么 |
| --- | --- | --- | --- | --- |
| `items[].questionIds`（v0.5 新增可选） | 无；投影 L383 丢弃 | 非空字符串数组，仅 R1/R2 `dueQueue` item 建议携带；缺省=`未透传`，按 taskId/unitId 回查 P-204 | requires-minor（旧消费方忽略未知字段，不炸） | 执行端免反查 dueQueue 即可定位题单与 v2 回炉桥 |
| `items[].p204ReasonCode`（v0.5 新增可选） | 上游原因码投影时归一化丢弃 | 枚举 `R1_DUE_REVIEW`/`R2_RELEARN`，与 `reasonCode` 并存不替代 | requires-minor | 区分到期复习与证据缺口重做 |
| 契约版本/schema | 文档 v0.4；`schema=workbench/today-plan/v0` | 新增 `todayPlan-contract-v0.5.md`（v0.1-v0.4 留存）；JSON schema 主版本不变，checker 标签同步 v0.5 | requires-minor | 沿用版本快照惯例；0.x 内可选字段走 minor |
| `接口字段表.md#L6` P-204 行 | 仅旧五字段输入 | 补 `questionIds?`/`p204ReasonCode?` 与官方回查路径、R3 边界 | backward-compatible | 邻接项目对齐入口同步 |

同步物：新增 `todayPlan.example-r2-questionids.json`（`fixtureOnly:true`，题号用 `GK2026-EX-01/02` 占位，不代表真实任务）；`check-today-plan.mjs` 增数组/枚举/重复校验与两条反向对照，**questionIds 不得进入必填集合**。不引入 `p209Refs` 嵌套命名空间（判据只写一处：扁平 questionIds；recallUnitIds 由 P-209 按 questionId 只读桥解析）。

## 验收：`node check.mjs`（当前 PENDING exit 0，两遍逐字节一致）

```
P209_V4_DRAFT_OK p201-todayplan-questionids fields=4 ops=5 acceptance=5 state=PENDING
[BASELINE] v0.4 契约存在（3329B）；items 定义沿用 v0.3 行=L17；全文 questionIds 命中=0
[BASELINE] todayPlan.example.json schema=workbench/today-plan/v0 items=2 item键=[unitId,taskId,title,reasonCode,minutes] 含questionIds=false
[BASELINE] check-today-plan.mjs 8039B；item必填键=[unitId,taskId,title,reasonCode,minutes]；实跑 exit=0 首行=PASS todayPlan 三处同数：items=2 minutes=30/30（v0.1示例）；phasePack 示例 items=1 minutes=10/25（R4/phasePack）；全顺延日示例 items=0 deferred=1（R4/CAPACITY，无 overflow）；空窗日示例 item…
[BASELINE] P-204 relearn-path.mjs L168 任务层携带 questionIds；L383 toTodayPlanItems 投影=out.push({ unitId: it.unitId || '', taskId: it.taskId, title: it.title || '', reasonCode, minutes: it.minutes, source });；投影含questionIds=false
[BASELINE] 接口字段表.md 1417B 含 questionIds=false（op replace L6 P-204 行）
[A1] PENDING v0.5 契约尚未创建：学业工作台/盘点/项目体系/回执/P-201/todayPlan-contract-v0.5.md（op add 未应用）
[A2] PENDING 校验脚本尚未加入 questionIds 校验（op replace 未应用）；现有脚本仍按 v0.4 运行
[A3] PENDING R2 示例尚未创建：学业工作台/盘点/项目体系/回执/P-201/todayPlan.example-r2-questionids.json
[A4] PENDING 尚无采纳信号；旧示例基线已在 BASELINE（2 items/五必填键，checker exit 0），采纳后复核
[A5] PENDING v0.5 契约未创建，官方回查路径与 P-204 透传依赖待文档化
P209_V4_DRAFT p201-todayplan-questionids PENDING 0/5 checks
```

A1 v0.5 条款齐全；A2 checker 校验+必填未增+实跑 PASS；A3 R2 示例合法；A4 旧 shape 零破坏；A5 回查路径/P-204 依赖/R3 引用。部分采纳 → PARTIAL exit 2；全中 → PASS exit 0；既有文件缺失、schema 主版本变或基线 checker 非零 → DRIFT exit 2。

## 风险与回滚

风险：只改 P-201 契约而 P-204 L383 不透传则字段长期为空（PARTIAL，仍可回查）；`candidate-SX44-*` 与 `GK2026-*` 两套题号未映射时 join 会错位（P-P401-01-ID-MAPPING 未完成）；误把可选字段加必填会破坏旧示例与三处同数断言。回滚：仅新增本草案三文件；采纳后删 v0.5 契约与 R2 示例、还原 checker 与字段表片段，重跑 `node check-today-plan.mjs` 即回 v0.4 基线。

## 不做

不改 P-204 投影/dueQueue（P-204 owner 决定）；不新造 R2 资格与掌握规则（R3/P-203 G6）；不做 v0.4 应用接线与五科补丁采用；不改三处视图计数与调度；不部署、不打包、不 git。

## 给 P-201 窗的一句话

若认可可选透传，请按 v0.5 落契约+R2 示例+checker 校验（纯增量、旧示例零改动）；P-204 侧 L383 是否补 `questionIds` 透传请另派 P-204 owner，未透传前消费方继续按 `taskId/unitId` 回查，不从 title 解析题号。
