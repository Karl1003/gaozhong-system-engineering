# 实验室模块化样板 · 单摆测重力加速度（lab.equipment.pendulum）

> 依据：`项目空间/00-总装/验收分级与模块化落地-20261228.md` §二；`调度/P-300.md` 第 5 条；`项目体系/模板/可组合模块-模块契约模板.json`
> 日期：2026-12-28｜性质：**样板（候选，未合入产品）**；主对话直接完成（角色模拟，不增加用户窗口）
> 选型：单摆——`应用/zones/lab/phy-pendulum.js` 已有、能交互（改 L/θ/n）、能出记录（rows + LabNotebook），逻辑单一。

## 一、文件清单

| 文件 | 作用 |
| --- | --- |
| `lab.equipment.pendulum.json` | 按 v1 模板填的模块契约（身份/边界/入口/依赖/复用/验收/失败态/退场/来源） |
| `pendulum-core.js` | 核心逻辑（无 DOM）：`createState/calc/thetaNow/start/step/finishRun/reset/fit`，公式与 SPEED=8 原样抽自 `phy-pendulum.js` |
| `pendulum-view.js` | 视图：`render(state,{sectionId})` → HTML 字符串 + 动作名 `start/reset/save` |
| `notebook-view.js` | 记录页（view 模块）：只读组合根 records |
| `combo-root.js` | 组合根：`register/mount/scene.render/act/unmount/remount`，模块只走事件/记录，缺件显示失败态 |
| `scene-pendulum.json` | 场景清单（comboRoot）：器材模块 + 记录页 + 步骤 + 记录项；sectionId 由宿主注入 |
| `accept.mjs` | 三条验收命令脚本 |

## 二、三条验收命令（本机实跑结果）

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-300\模块化样板"
node accept.mjs standalone   # 单独打开
node accept.mjs embed        # 嵌入学习节
node accept.mjs remove       # 拿掉不塌
```

| 命令 | 结果（2026-12-28 实跑） |
| --- | --- |
| `standalone` | PASS：L=1.2 m、θ=3°、n=20 → T=2.200 s，g测=9.79 m·s⁻²，误差 −0.12%；视图渲染控制条与当前行 |
| `embed` | PASS：sectionId=WL-3-4 注入；`save` 产出记录，带 `sectionId=WL-3-4`、`targetId=物理演示.html#pendulum`、`row`；记录页显示该条 |
| `remove` | PASS：卸载器材后记录页与外壳仍渲染，缺件显示「本器材未装载（缺件）」+「返回实验室」，记录保留 1 条，卸载后动作被拒 |

## 三、契约要点（对应模板字段）

- **一模块一责任**：只回答「用单摆周期测 g」；`owner=tooling`，`layer=S2`。
- **独立数据/视图**：core 不碰 DOM；view 只吃 state 与 `{sectionId, records}`；两者都不依赖 `pendCanvas` 等页面 id。
- **组合根**：`scene-pendulum.json` 列 2 个模块（器材 + 记录页）+ 步骤 + 记录项；`sectionId` 由宿主（学习节）注入，单独打开为 null。
- **失败态**：缺件显示失败态与返回入口；记录页不塌。
- **退场**：`unregister('lab.equipment.pendulum')` + 从场景清单摘除；记录保留在记录页。

## 四、与产品现状的关系（不越界）

- 未改 `应用/zones/lab/phy-pendulum.js` 或任何产品文件；本目录是候选样板。
- 落地建议（下一棒）：P-312 物理演示把 `物理演示.html#pendulum` 改为按本契约装载（或保留原实现、以本模块为 `#pendulum` 的 core/view）；P-301 工具页把「物理演示」工具入口指向组合根场景；P-316 全真实验室用同一组合根挂记录页。

## 五、已知局限（待核）

- 视图为 `renderToString + 动作名` 的薄适配（headless），未做 canvas 绘制；真实页面接入时由 DOM 适配层按 `view.acts` 绑定按钮。
- 记录 `at` 时间戳未写入（本地记录字段以 P-302/P-304 契约为准）。
- 未做浏览器实机截图；三条命令为 Node 无头验收。
