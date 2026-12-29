# `todayPlan` 同源数据契约 v0（P-201）

- 状态：接口稿 v0（不改产品代码）
- 单一源：阶段包 + 调度结果 → 只生成一次 `todayPlan`；总览英雄区 / 今日任务 / 学情今日执行三处只读它，不得各自再算。

## 顶层字段

| 字段 | 类型 | 必填 | 含义 / 约束 |
| --- | --- | --- | --- |
| `date` | `YYYY-MM-DD` | 是 | 调用方传入的 `today`；禁止内部取系统「今天」 |
| `capacityMin` | number | 是 | 当日可用学习容量（分钟），来自阶段包 `budget.capacityMinPerDay` 或用户当场设置 |
| `subjectName` | string | 是 | 当前主推进学科（如「数学」） |
| `sliceTitle` | string | 是 | 当前学习节标题（如「4.4 对数函数」） |
| `items[]` | array | 是 | 已排今日任务；每项见下 |
| `deferred[]` | array | 是 | 因容量不足顺延的任务；结构同 `items`，另带 `deferredReason` |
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
| `minutes` | number | 是 | 预估分钟；所有 items 之和 ≤ `capacityMin` |

## `reasonCode` 定义与分配

| 代码 | 名称 | 触发 | 优先级 |
| --- | --- | --- | --- |
| `R1` | 回炉到期 | 错题 / 到期队列命中（P-204 `dueQueue`） | 1（最高） |
| `R2` | 证据缺口 | 当前节客观证据不足 / 未过关 | 2 |
| `R3` | 下一步 | 当前 slice 的下一任务（读→练→收口） | 3 |
| `R4` | 阶段保底 | 阶段包 `tripwires` 临近或范围保底 | 4 |
| `R5` | 自主加练 | 容量有余且无更高优先级 | 5 |

分配规则：按优先级从高到低装入 `items`，直到下一项会超出 `capacityMin`；剩者进 `deferred`。同一 `taskId` 不重复出现。

## `deferred[]` 规则

- 容量低时只保留优先级最高、且能构成最小回路的最少任务；其余进入 `deferred`。
- 顺延**不记失败**、不改变掌握状态；`deferred` 项可在次日重新参与排序。
- 若最低限度也装不下，`items` 可为 1 项，`deferred` 记录其余项。

## 三处视图的读数口径

| 视图 | 读取字段 | 禁止 |
| --- | --- | --- |
| 总览英雄区 | `items.length`、`subjectName`、`sliceTitle` | 另读任务完成台账作分母 |
| 今日任务面板 | `items`、`deferred` | 自算 `total` / `pending` |
| 学情今日执行 | `items.length`、`done`（由完成事件对 `taskId` 匹配）、`pending = items.length - done` | 用 `progress()` 自带 total 覆盖计划数 |