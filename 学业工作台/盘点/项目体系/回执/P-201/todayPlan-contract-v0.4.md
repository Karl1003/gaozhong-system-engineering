# `todayPlan` 同源数据契约 v0.4（P-201）

- 状态：接口稿 v0.4（在 v0.3 基础上定义空窗日；v0.1—v0.3 保留）
- 单一源：阶段包 + 调度结果 → 只生成一次 `todayPlan`；总览英雄区 / 今日任务 / 学情今日执行三处只读它，不得各自再算。
- 相对 v0.3 的增量：**定义空窗日**（`items=[]` 且 `deferred=[]`）：必须带顶层 `emptyState`；合法空窗日三处视图同数 `total=0 / pending=0 / dueCount=0`。非空窗日（`items` 或 `deferred` 有内容）不得带 `emptyState`。v0.3 的全顺延日规则（`items=[]` + `deferred` 非空全 `CAPACITY`）不变。

## 顶层字段（新增/变更）

| 字段 | 类型 | 必填 | 含义 / 约束 |
| --- | --- | --- | --- |
| `emptyState` | object | 仅空窗日必填 | 当且仅当 `items=[] && deferred=[]` 时必带；结构见下；非空窗日出现即报错 |
| `emptyState.reason` | enum | 是 | `NO_NEXT_UNIT_SINGLE_SLICE`（当前节已过关/无到期且阶段包只有这一节，无下一节，对应 P-204 H1）/ `ALL_DONE`（阶段包任务全部完成，等下一阶段）/ `NO_ELIGIBLE_TASK`（其余无任务可排的兜底） |
| `emptyState.title` | string | 是 | 空态标题，用户可见，非空；不写「0/0」「失败」「落后」 |
| `emptyState.message` | string | 是 | 空态说明，用户可见，非空；说明为什么今天不排任务、不算失败 |
| `emptyState.nextStep` | string | 否 | 下一步可做什么（回看当前节 / 自由复习 / 等下一节就绪）；出现时必须非空字符串 |

其余顶层字段、`items[]`、`deferred[]`、`reasonCode` 定义同 v0.3。

## 空窗日规则

- **触发**：没有可装 `items` 的任务，也没有可列 `deferred` 的任务（如 P-204 单 slice 等待期 `NO_NEXT_UNIT_SINGLE_SLICE`）。
- **必须**：`items: []`、`deferred: []`、`emptyState` 完整（`reason` 合法 + `title`、`message` 非空）；`source` 仍必填（阶段包标识可追溯）。
- **禁止**：空窗日没有 `emptyState`；`emptyState.reason` 非法；非空窗日附带 `emptyState`。
- 空窗日不产生 `deferredReason`、不记失败、不改掌握状态；P-204 已有 `noNextReason` 直接映射为 `emptyState.reason`。
- 三处视图：`total=0`、`pending=0`、`dueCount=0`；总览英雄区与今日任务面板显示 `emptyState.title` + `emptyState.message`（可附 `nextStep`），用空态布局，**不写 0/0 分式**；学情今日执行同数 0，不补假任务。

## 与 P-204 的映射

- `proposeNextDayPlan` 返回 `noNextReason:'NO_NEXT_UNIT_SINGLE_SLICE'` 且 `items=[]`、`deferred=[]` 时：`toTodayPlan` 输出 `items: []`、`deferred: []`、`emptyState: { reason: noNextReason, title, message, nextStep? }`（标题/说明由应用层按 reason 给默认文案，契约只要求非空）。
- 全顺延日仍按 v0.3：`items: []`、`deferred` 非空全 `CAPACITY`、无 `emptyState`。

## 校验脚本同步

`check-today-plan.mjs` v0.4：保留 v0.1 示例、phasePack 示例、全顺延日示例；新增空窗日示例（`items=[]`、`deferred=[]`、`emptyState=NO_NEXT_UNIT_SINGLE_SLICE`）必须通过；4 项反向对照（空窗日缺 `emptyState`、非法 reason、非空窗日带 `emptyState`、`items=[]且deferred=[]` 无 `emptyState`）均必须报错。