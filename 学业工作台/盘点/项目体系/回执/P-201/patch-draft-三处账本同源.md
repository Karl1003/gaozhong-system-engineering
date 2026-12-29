# P-201 应用补丁草案（只给主线合入，本窗未改应用）

目标：让总览英雄区、今日任务、学情今日执行三处都读同一个 `WB.StageConsole.liveModel().todayPlan`，消除 0/0 与 2 件并存。

## 1. `应用/src/today-start.js`

- 位置：`render(ctx, legacy)` 中 `:231 var pData = ctx.data.progress();` 之后新增只读计划模型：
```js
var stageModel = null;
try { stageModel = (window.WB && WB.StageConsole && WB.StageConsole.liveModel) ? WB.StageConsole.liveModel() : null; } catch (e) { stageModel = null; }
var stagePlan = stageModel && stageModel.todayPlan ? stageModel.todayPlan : null;
var planTotal = stagePlan && Array.isArray(stagePlan.items) ? stagePlan.items.length : null;
```
- `:301` 今日进度卡：`pData.total` 改为 `(planTotal != null ? planTotal : pData.total)`；`done` 保持 `pData.done`（若完成事件已有按 `taskId` 匹配字段，改用它并 `Math.min(done, planTotal)`）。
- `:304` 未完成任务卡：`ov.counts.tasks` 改为 `(planTotal != null ? Math.max(0, planTotal - pData.done) : ov.counts.tasks)`；空态文案判断同步使用该 `pending` 值，避免「0/0 今天还没排任务」与英雄区 2 件矛盾。

## 2. `应用/src/progress-status.js`

- 位置：`:103` 今日执行卡前，同样读取 `WB.StageConsole.liveModel()` 的 `itemCount`；`pData.total` 改为 `(m ? m.itemCount : (pData.total || 0))`；`done` 用 `pData.done` 并按 `taskId` 命中计划项后再计数（无 `taskId` 时保留 `pData.done`）。

## 3. 回归检查

- 6.1 夹具（2026-12-27，阶段包 2 件）：总览英雄区 2 件、今日进度 `0/2`、未完成 `2 件`、学情今日执行 `0/2`；不得再出现 `0/0` 与 `今天还没排任务`。
- 无阶段包时退回 `pData.total`，不空白。
- 验收脚本：`node 回执/P-201/check-today-plan.mjs`（契约层）＋合入后真实页面对照三处数字。

## 边界

本文件为补丁草案，未修改 `应用/`；合入由主线/有写权者执行。