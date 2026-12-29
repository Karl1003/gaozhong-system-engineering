# `todayPlan` 同源数据契约 v0.3（P-201）

- 状态：接口稿 v0.3（在 v0.2 基础上回应 P-204 第五棒 ADV-01 与 R2 映射语义；v0.1/v0.2 保留）
- 单一源：阶段包 + 调度结果 → 只生成一次 `todayPlan`；总览英雄区 / 今日任务 / 学情今日执行三处只读它，不得各自再算。
- 相对 v0.2 的增量：
  1. **全顺延日允许 `items=[]`**：当容量装不下任何任务（按优先级逐件装入后第一件也超容，且唯一可超容例外仅单件 R1 不适用/不存在 R1 可装）时，`items` 可为空数组；此时 `deferred` 必须非空且每项 `deferredReason:'CAPACITY'`。三处视图同数 `total=0 / pending=0 / dueCount=0`。这关闭 P-204 第五棒 ADV-01。
  2. **空窗日（无任何可排任务，`items=[]` 且 `deferred=[]`）仍未定义**：如 P-204 H1 单 slice 等待期 `NO_NEXT_UNIT_SINGLE_SLICE`，v0.3 不擅自放行；留待后续版本定义 `noTaskReason`/空态字段，届时由 P-204/P-201 同步。
  3. **R2 语义定稿**：`R2_RELEARN → reasonCode:'R2' + source:'dueQueue'` 保持不变。`R2` 名称仍为「证据缺口」，包含当前节客观证据未过关/待回炉导致的重做；`R1_DUE_REVIEW → R1 + dueQueue` 为到期队列回炉；`R3_NEXT_STEP → R3 + slice`；`R4_NEW_UNIT → R4 + phasePack`。P-204 `toTodayPlanItems` 的 R2→R2 映射正确，无需改回 R1。
  4. `check-today-plan.mjs` 同步支持全顺延日（`items=[]` + `deferred` 非空全 CAPACITY 通过；`items=[] && deferred=[]` 仍报错）。

## 顶层字段

| 字段 | 类型 | 必填 | 含义 / 约束 |
| --- | --- | --- | --- |
| `date` | `YYYY-MM-DD` | 是 | 调用方传入的 `today`；禁止内部取系统「今天」 |
| `capacityMin` | number | 是 | 当日可用学习容量（分钟），来自阶段包 `budget.capacityMinPerDay` 或用户当场设置 |
| `subjectName` | string | 是 | 当前主推进学科（如「数学」） |
| `sliceTitle` | string | 是 | 当前学习节标题（如「4.4 对数函数」） |
| `items[]` | array | 是 | 已排今日任务；仅全顺延日允许为空数组（见下） |
| `deferred[]` | array | 是 | 因容量不足顺延的任务；结构同 `items`，必带 `deferredReason` |
| `source` | object | 是 | `{ id, version }` 阶段包标识，保证可追溯 |
| `passLine` | object | 否 | `{ text, rule }`，展示用，不改判分 |
| `judgement` | object | 否 | 阶段包已有掌握判断快照，只读引用 |

## `items[]` 字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `unitId` | string | 是 | 学习节 / 单元标识，如 `SX-4-4` |
| `taskId` | string | 是 | 任务唯一 id，如 `SX-4-4-read`；回炉任务沿用队列 id |
| `title` | string | 是 | 用户可见任务文案 |
| `reasonCode` | enum | 是 | `R1`—`R5`，见下 |
| `minutes` | number | 是 | 预估分钟；常态下所有 items 之和 ≤ `capacityMin` |
| `source` | enum | 否 | `dueQueue`（P-204 回炉到期）/ `slice`（当前节）/ `stage`（旧阶段保底，兼容保留）/ `self`（自主加练）/ `phasePack`（阶段包下一单元起步等）；缺省视为 `slice` |
| `overflow` | boolean | 否 | 仅单件 R1 超容例外时为 `true`；其他任务不得带 |

## `reasonCode` 定义与分配

| 代码 | 名称 | 触发 | 优先级 |
| --- | --- | --- | --- |
| `R1` | 回炉到期 | 到期队列命中（P-204 `dueQueue`：`R1_DUE_REVIEW` / STALE 优先） | 1（最高） |
| `R2` | 证据缺口 | 当前节证据未过关 / 待回炉重做（P-204 `R2_RELEARN`，`source:'dueQueue'`） | 2 |
| `R3` | 下一步 | 当前 slice 的下一任务（读→练→收口，`R3_NEXT_STEP`） | 3 |
| `R4` | 阶段包任务 | 阶段包 `tripwires` 临近 / 范围保底，或阶段包 `nextUnit` 新单元起步（P-204 `R4_NEW_UNIT`） | 4 |
| `R5` | 自主加练 | 容量有余且无更高优先级 | 5 |

分配规则：按优先级从高到低装入 `items`，直到下一项会超出 `capacityMin`；剩者进 `deferred`。同一 `taskId` 不重复出现。

**与 P-204 候选的映射（v0.3 定稿）**：

- `R1_DUE_REVIEW`（含 `stale:true`）→ `reasonCode:'R1'`，`source:'dueQueue'`；单件 R1 超容可带 `overflow:true`；
- `R2_RELEARN` → `reasonCode:'R2'`，`source:'dueQueue'`（证据缺口/当前节待回炉）；不享受单件 R1 的 overflow 例外；
- `R3_NEXT_STEP` → `reasonCode:'R3'`，`source:'slice'`；
- `R4_NEW_UNIT` → `reasonCode:'R4'`，`source:'phasePack'`，`taskId=nextUnit.firstTask.taskId`，`unitId=nextUnit.unitId`；不享受单件 R1 的 overflow 例外，装不下进 `deferred` 且 `deferredReason:'CAPACITY'`。

## `deferred[]` 规则

- 每项结构同 `items`，另必带 `deferredReason`：`CAPACITY`（容量不足）/ `USER_DEFERRED`（用户先不做/换一个）/ `LOWER_PRIORITY`（让位更高优先级）。
- 容量低时只保留优先级最高、且能构成最小回路的最少任务；其余进入 `deferred`。
- 顺延**不记失败**、不改变掌握状态；`deferred` 项可在次日重新参与排序。
- **超容例外**：当 `capacityMin` 小于单件最高优先级 R1 的 `minutes` 时，`items` 保留该 1 件 R1 并带 `overflow: true`；其余进 `deferred`（`CAPACITY`）。只有这一种情况允许 items 之和大于 `capacityMin`。
- **全顺延日**：若没有可装入的 R1（或 capacityMin 连最高优任务也装不下且该任务不是单件 R1），`items=[]`，所有可排任务进 `deferred` 且 `deferredReason:'CAPACITY'`；`deferred` 必项不得带 `overflow:true`。

## 三处视图的读数口径

| 视图 | 读取字段 | 禁止 |
| --- | --- | --- |
| 总览英雄区 | `items.length`、`subjectName`、`sliceTitle` | 另读任务完成台账作分母；空 items 用省略/空态，不写 0/0 分式 |
| 今日任务面板 | `items`、`deferred` | 自算 `total` / `pending` |
| 学情今日执行 | `items.length`、`done`（由完成事件对 `taskId` 匹配）、`pending = items.length - done` | 用 `progress()` 自带 total 覆盖计划数 |

超容例外与全顺延日三处仍按 `items.length` 同数（全顺延日为 0）；不因 `overflow` 或 `items=[]` 改读数。

## 校验脚本同步

`check-today-plan.mjs` v0.3：保留 v0.1 示例与 phasePack 示例；新增全顺延日示例（`items=[]`、`deferred=[R4 CAPACITY]`）必须通过；`items=[] && deferred=[]` 仍判错并提示空窗日未定义（H1 待下一版）。