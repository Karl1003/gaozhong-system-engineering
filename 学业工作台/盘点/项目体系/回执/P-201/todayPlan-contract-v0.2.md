# `todayPlan` 同源数据契约 v0.2（P-201）

- 状态：接口稿 v0.2（不改产品代码；在 v0.1 基础上对齐 P-204 第四棒接口差异）
- 单一源：阶段包 + 调度结果 → 只生成一次 `todayPlan`；总览英雄区 / 今日任务 / 学情今日执行三处只读它，不得各自再算。
- 相对 v0.1 的增量：`items[].source` 枚举增加 `phasePack`（阶段包任务）；`R4` 口径明确为「阶段包任务」，包含 `R4_NEW_UNIT` 新单元起步；明确 P-204 `toTodayPlanItems` 映射口径。v0.1 其余字段与规则不变。

## 顶层字段

| 字段 | 类型 | 必填 | 含义 / 约束 |
| --- | --- | --- | --- |
| `date` | `YYYY-MM-DD` | 是 | 调用方传入的 `today`；禁止内部取系统「今天」 |
| `capacityMin` | number | 是 | 当日可用学习容量（分钟），来自阶段包 `budget.capacityMinPerDay` 或用户当场设置 |
| `subjectName` | string | 是 | 当前主推进学科（如「数学」） |
| `sliceTitle` | string | 是 | 当前学习节标题（如「4.4 对数函数」） |
| `items[]` | array | 是 | 已排今日任务；每项见下 |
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
| `R1` | 回炉到期 | 错题 / 到期队列命中（P-204 `dueQueue`） | 1（最高） |
| `R2` | 证据缺口 | 当前节客观证据不足 / 未过关 | 2 |
| `R3` | 下一步 | 当前 slice 的下一任务（读→练→收口） | 3 |
| `R4` | 阶段包任务 | 阶段包 `tripwires` 临近 / 范围保底，或阶段包 `nextUnit` 新单元起步（P-204 `R4_NEW_UNIT`） | 4 |
| `R5` | 自主加练 | 容量有余且无更高优先级 | 5 |

分配规则：按优先级从高到低装入 `items`，直到下一项会超出 `capacityMin`；剩者进 `deferred`。同一 `taskId` 不重复出现。

**与 P-204 候选的映射（v0.2 对齐）**：

- `R1_DUE_REVIEW` / `R2_RELEARN` → `reasonCode:'R1'/'R2'`，`source:'dueQueue'`；
- 等待期阶段包下一单元（P-204 `R4_NEW_UNIT`）→ `reasonCode:'R4'`，`source:'phasePack'`，`taskId=nextUnit.firstTask.taskId`，`unitId=nextUnit.unitId`；
- `R3_NEXT_STEP` → `reasonCode:'R3'`，`source:'slice'`；
- R4 不享受单件 R1 的 `overflow:true` 例外：装不下时进 `deferred` 且 `deferredReason:'CAPACITY'`。

## `deferred[]` 规则

- 每项结构同 `items`，另必带 `deferredReason`：`CAPACITY`（容量不足）/ `USER_DEFERRED`（用户先不做/换一个）/ `LOWER_PRIORITY`（让位更高优先级）。
- 容量低时只保留优先级最高、且能构成最小回路的最少任务；其余进入 `deferred`。
- 顺延**不记失败**、不改变掌握状态；`deferred` 项可在次日重新参与排序。
- **超容例外**：当 `capacityMin` 小于单件最高优先级 R1 的 `minutes` 时，`items` 保留该 1 件 R1 并带 `overflow: true`；其余进 `deferred`（`CAPACITY`）。只有这一种情况允许 items 之和大于 `capacityMin`。

## 三处视图的读数口径

| 视图 | 读取字段 | 禁止 |
| --- | --- | --- |
| 总览英雄区 | `items.length`、`subjectName`、`sliceTitle` | 另读任务完成台账作分母 |
| 今日任务面板 | `items`、`deferred` | 自算 `total` / `pending` |
| 学情今日执行 | `items.length`、`done`（由完成事件对 `taskId` 匹配）、`pending = items.length - done` | 用 `progress()` 自带 total 覆盖计划数 |

超容例外时三处仍按 `items.length` 同数，不因 `overflow` 改读数。