---
name: sz-lab-terminal-check
description: 检查守中致通全真实验室电子终端（P1 只读浮层 + P2 3D 壁挂终端与物理模型读数卡）的数据口径、拾取交互、浮层层级与真实浏览器回归；当用户说“电子终端回归”“全真终端检查”“terminal smoke”“读数卡验收”时使用。
---

# sz-lab-terminal-check · 全真电子终端（浮层 + 3D 壁挂 + 读数卡）回归

- 项目号：P-316 全真实验室
- 成熟度：试跑（P1、P2 各 1 次实跑通过；待主线验收后合入 `本地AGENTS/.skills/` 并登记名册）
- 版次：v0.2.0（2026-12-30，含 P2）

## 何时用

- 改动 `应用/zones/lab/lab-data-bridge.js` 的 `terminal*` 函数、`full-lab.css` 的 `.flterm-*` 样式或全真页顶部按钮后。
- 改动 `3d/fulllab-3d-world.js` 的 `TERMINAL/buildTerminal`、`3d/fulllab-3d-fp.js` 的终端拾取/提示/交互/键盘处理或 `FullLabFP3D.model()` 读数后。
- 教师试用前复核“当前工位 / 切片进度 / 最近 3 条 3D 记录 / 模型直达 / 设备读数卡 / 3D 壁挂终端”是否仍正常。

## 输入

- 工程根（默认 `E:/高中系统工程`）。
- 运行时页面：`学业工作台/应用/zones/lab/全真实验室.html`、`lab-data-bridge.js`、`full-lab.css`、`3d/fulllab-3d-world.js`、`3d/fulllab-3d-fp.js`。
- 只读数据源：`LabDataBridge.snapshot()`、`LabDataBridge.records3D()`（`wb-lab-slice-*-v1` 与 `wb-lab-3d-records-v1`）；读数只读 `FullLabFP3D.state()/model(stationId)` 与 `FullLab3DPhysics.version`。

## 输出

- 离线结果：`ALL PASS · 12 项`（stdout 为准）。
- P1 Edge 结果：`<out>/terminal-smoke.json` 与 `terminal-chem.png`、`terminal-phy-elec.png`、`terminal-mobile.png`、`terminal-entry.png`。
- P2 Edge 结果：`<out>/terminal-p2-smoke.json` 与 `terminal-3d-wall.png`、`terminal-3d-chem.png`、`terminal-3d-elec.png`、`terminal-3d-elec-mobile.png`。
- 关键字段：`pass`、`failed`、`checks`、`states.*.current/readout/contrast/overflow/rect/readoutCols`、`states.afterEsc*`、`entry.state`、`jsErrorCount`。

## 工作流步骤

1. 读 `lab-data-bridge.js` 终端段：确认只读边界（无 `record3D(`、无 `setItem(`、不改 3D 内核）；确认 `TERMINAL_VERSION` 与 `TERMINAL_READOUT_META`、`terminalReadouts()`、`terminalReadoutsHtml()`、`openTerminal({from3d,onTop})`、`isTerminalOpen()`、`updateTerminalReadouts()` 在位。
2. 跑离线：`node 学业工作台/盘点/项目体系/回执/P-316/tools/check-lab-terminal.cjs E:/高中系统工程`。
   - 覆盖 API/链接、工位解析、空态、切片进度、物理四工位、最近 3 条记录、全库回退、HTML 转义、P2 读数卡三态与注入、只读边界、静态接入（`.flterm-shell.top`/`.flterm-readouts` 与世界/第一人称 `terminal`）。
3. 跑 P2 Edge：`node 学业工作台/盘点/项目体系/回执/P-316/tools/terminal-p2-smoke.mjs E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-316/验收证据/terminal-p2`。
   - 流程：打开 3D（化学）→ `teleport(5.6, 8.8, Math.PI/2, -0.015)` 对准入口墙终端 → 验 `target==='terminal'` 与提示含“电子终端” → `interact()` 打开终端 → 验顶层 `zTerm 220 > z3d 160`、化学 `model(bench)` 读数 → 关闭终端 3D 仍开 → `FullLabFP3D.switch('phy')` 后再传送/拾取 → 力学 `model(mech)` 读数 → 切 `elec` 验断开 0 值与警告 → `setSim('elec',{u:3,r:10,closed:true})` 等 1300ms 验实时 `0.300 A / 3.00 V / 0.900 W` → 390 窄屏两列无溢出 → Esc 只关终端、再 Esc 退 3D、关闭按钮后 3D 仍开。
4. 跑 P1 Edge：`node 学业工作台/盘点/项目体系/回执/P-316/tools/terminal-smoke.mjs E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-316/验收证据/terminal-p1`。
   - 其中读数卡断言为“3D 关闭时显示未接入、0 条读数、不造数、页脚含 `未接入/待测` 与 `FullLabFP3D.model()`”。
5. 人工看 4 张 P2 截图：壁挂屏与“电子终端 · 实验信息屏”标签清楚、准星提示可读、终端在上层、读数来源/单位/待测标记/警告清楚、390 两列无溢出。
6. 改动了共享运行时文件时补跑：`check-lab-data-bridge.cjs`（18 项）、`check-fulllab-3d.cjs`（45 项）、`zones/lab/3d/fulllab-3d-test.cjs`（45 项）、`check-lab-contract.mjs`、`check-paths.mjs`、`check-refs.mjs`、`check-budget.mjs`、`check-contrast.js`、`check-style-diff.mjs`、`check-motion.mjs`、`check-bases.mjs`、`check-modules.mjs`、`python scripts/check-engineering-contract.py`。不要直接跑 `scripts/check-all.ps1`（会 `build-config.ps1` 改共享配置）。
7. 若失败：先看 JSON 的 `failed` 与 `states`，不要直接改断言；真实缺陷修代码，测试缺陷修脚本并重跑。

## 自动化命令

```powershell
cd 'E:\高中系统工程\学业工作台\应用'
node '..\盘点\项目体系\回执\P-316\tools\check-lab-terminal.cjs' 'E:\高中系统工程'
node '..\盘点\项目体系\回执\P-316\tools\terminal-p2-smoke.mjs' '..\盘点\项目体系\回执\P-316\验收证据\terminal-p2'
node '..\盘点\项目体系\回执\P-316\tools\terminal-smoke.mjs' '..\盘点\项目体系\回执\P-316\验收证据\terminal-p1'
node scripts/check-lab-data-bridge.cjs
node zones/lab/3d/fulllab-3d-test.cjs
node scripts/check-lab-contract.mjs
```

## 数据反馈字段

`pass / failed / checks / chem3d.readout.{badge,status,source,items,warn} / phyMech3d.readout / phyElec3dOff.readout.warn / phyElec3dOn.readout / mobile3d.{rect,readoutCols,overflow} / afterEsc.{terminalOpen,threeD} / jsErrorCount`；回执按“成功 / 失败 / 卡点 / 样例 / 耗时 / 下一步”回传。

## 来源借鉴与许可

- 6 组关键词检索（eLabFTW、IndigoELN、Stoic、lablog、virtual-lab-sisjarkom、OSLAB 等）只借“当前实验状态 + 最近记录 + 进度 + 仪表读数”的看板结构思路（L4/L5）；未复制任何源码或依赖，无新增第三方包。详见 P1/P2 回执《开源借鉴卡》。
- `sourceRefs`：本 Skill 与脚本均为 P-316 自建；无外部代码落盘。

## 验收命令

1. 离线：`check-lab-terminal.cjs` 末行 `ALL PASS · 12 项`（新增用例后以脚本末行为准）。
2. P2 Edge：`terminal-p2-smoke.mjs` 输出 `"pass": true`、`"failed": []`、`"jsErrorCount": 0`、`checks` 16 项全 true。
3. P1 Edge：`terminal-smoke.mjs` 输出 `"pass": true`、`"failed": []`、`"jsErrorCount": 0`。
4. 静态：`check-lab-contract.mjs` 输出 `PASS`；`check-lab-data-bridge.cjs` 末行 `ALL PASS`；`fulllab-3d-test.cjs` 末行 `ALL PASS · 45 项`。

## 常见坑

- 面板/遮罩都用 `[data-flterm-action="close"]`，打开时焦点要选 `.flterm-close`（按钮），不要用 `querySelector('[data-flterm-action="close"]')`，否则选中遮罩 `div` 焦点不落位。
- 终端在 3D 上层时用 `.flterm-shell.top{z-index:220}`（3D 浮层是 160）；关闭后要移除 `.top`。
- Esc 事件顺序：终端 `.top` 时 `document` 上的 bridge 监听先关终端，若不在关闭前 `e.stopPropagation()`，事件会继续冒到 `window` 的 3D 监听把 3D 一起关掉。P2 已加 `stopPropagation`，回归必须覆盖“Esc 只关终端、再 Esc 才退 3D”。
- 3D 壁挂终端在入口墙 `x=5.6, z=10.76, range=3.6`（门左侧）；屏幕 `pick:'terminal'` 且 `wall:true`（俯瞰隐藏不可拾取）。三科入口墙同位，不新增地面碰撞体。
- 测物理读数必须先 `FullLabFP3D.switch('phy')` 让真实 3D 学科切到物理，再 `teleport` 到入口墙终端打开；只在终端面板里切“物理”而 3D 仍在化学区时，读数按设计显示“未接入/当前 3D 在化学区”，不是 bug。
- `model(bench)` 的 `混合液 pH` 在未混合时可能为 `—`：单条读数应带 `待测` 标记，但其他读数（ΔT/体积）仍是真实实时值，徽标仍为“实时”，不要误判为造数或整体待测。
- `FullLabFP3D.setSim('elec',{u:3,r:10,closed:true})` 后实时刷新周期 800ms，脚本需等待 ≥1300ms 再读；刷新只更新 `#flTerminalReadouts`，不整面板重渲染、不丢焦点。
- 对比度脚本测前等主题切换过渡约 700ms；新增读数卡选择器 `.flterm-readout span/b`、`.flterm-readout-src b/span`、`.flterm-readout-warn` 要一并测（实测最低 4.86）。
- 主题切换后恢复 `html[data-base]` / `html[data-theme]`；当前工位无记录回退全库最近 3 条是设计行为，不要当越界。
- 终端只读：不得调用 `record3D`、不得写 `localStorage`、不得改 3D 结构或旧 2.5D；无模型/3D 未打开/学科不匹配必须显示“未接入/待测”，不得造数。
