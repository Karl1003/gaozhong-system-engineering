---
name: sz-lab-terminal-check
description: 检查守中致通全真实验室电子终端只读浮层（P1）的数据口径、浮层交互与真实浏览器回归；当用户说“电子终端回归”“全真终端检查”“terminal smoke”“只读浮层验收”时使用。
---

# sz-lab-terminal-check · 全真电子终端只读浮层回归

- 项目号：P-316 全真实验室
- 成熟度：试跑（1 次实跑通过；待主线验收后合入 `本地AGENTS/.skills/` 并登记名册）
- 版次：v0.1.0（2026-12-30）

## 何时用

- 改动 `应用/zones/lab/lab-data-bridge.js` 的 `terminal*` 函数或 `full-lab.css` 的 `.flterm-*` 样式后。
- 改动全真页顶部按钮、`FullLab.state()`、`FullLabFP3D.state()` 或 3D 记录池字段后。
- 教师试用前需要复核“当前工位 / 切片进度 / 最近 3 条 3D 记录 / 模型直达”是否仍正常。

## 输入

- 工程根（默认 `E:/高中系统工程`）。
- 运行时页面：`学业工作台/应用/zones/lab/全真实验室.html`、`lab-data-bridge.js`、`full-lab.css`。
- 只读数据源：`LabDataBridge.snapshot()`、`LabDataBridge.records3D()`（`wb-lab-slice-*-v1` 与 `wb-lab-3d-records-v1`）。

## 输出

- 离线结果：`ALL PASS · 10 项`（无文件产物，stdout 为准）。
- Edge 结果：`<out>/terminal-smoke.json` 以及 `terminal-chem.png`、`terminal-phy-elec.png`、`terminal-mobile.png`、`terminal-entry.png`。
- 关键字段：`pass`、`failed`、`checks`、`states.*.current/stats/sliceCount/recCount/contrast/overflow`、`entry.state`、`jsErrorCount`。

## 工作流步骤

1. 读 `lab-data-bridge.js` 的 `P1 电子终端` 段，确认无 `record3D(`、无 `setItem(`（只读边界）。
2. 跑离线：`node 学业工作台/盘点/项目体系/回执/P-316/tools/check-lab-terminal.cjs E:/高中系统工程`。
   - 覆盖工位解析、空态、切片进度、物理四工位、最近 3 条记录、全库回退、HTML 转义、静态接入。
3. 跑 Edge：`node 学业工作台/盘点/项目体系/回执/P-316/tools/terminal-smoke.mjs E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-316/验收证据/terminal-p1`。
   - 脚本自动起本地 HTTP 服务、headless Edge、种子 4 切片 + 5 记录、测 1280/390 两档、冷光日/夜与苏维埃波对比度、`#labkit/full-lab` iframe 入口。
4. 人工看 4 张截图：浮层是否贴右、无横向滚动、选中态清楚、文字不压叠、模型卡片可读。
5. 改动了共享运行时文件时，补跑：`node scripts/check-lab-data-bridge.cjs`、`node scripts/check-lab-contract.mjs`、`node scripts/check-fulllab-3d.cjs`、`node scripts/check-paths.mjs`。
6. 若失败：先看 `terminal-smoke.json` 的 `failed` 与 `states`，不要直接改断言；真实缺陷修代码，测试缺陷修脚本并重跑。

## 自动化命令

```powershell
cd 'E:\高中系统工程\学业工作台\应用'
node '..\盘点\项目体系\回执\P-316\tools\check-lab-terminal.cjs' 'E:\高中系统工程'
node '..\盘点\项目体系\回执\P-316\tools\terminal-smoke.mjs' '..\盘点\项目体系\回执\P-316\验收证据\terminal-p1'
node scripts/check-lab-data-bridge.cjs
node scripts/check-lab-contract.mjs
```

## 数据反馈字段

`pass / failed / checks / chem.current / phyElec.current / bio.current / mobile.rect / mobile.overflow / contrast / entry.state / jsErrorCount`；回执按“成功 / 失败 / 卡点 / 样例 / 耗时 / 下一步”回传。

## 来源借鉴与许可

- 本轮 6 组关键词检索（eLabFTW、IndigoELN、Stoic、lablog、virtual-lab-sisjarkom、OSLAB 等）只借“当前实验状态 + 最近记录 + 进度”的看板结构思路（L4/L5）；未复制任何源码或依赖，无新增第三方包。详见接力回执《开源借鉴卡》。
- `sourceRefs`：本 Skill 与脚本均为 P-316 自建；无外部代码落盘。

## 验收命令

1. 离线：`check-lab-terminal.cjs` 末行 `ALL PASS · 10 项`（新增用例后以脚本末行为准）。
2. Edge：`terminal-smoke.mjs` 输出 `"pass": true`、`"failed": []`、`"jsErrorCount": 0`。
3. 静态：`check-lab-contract.mjs` 输出 `PASS`；`check-lab-data-bridge.cjs` 末行 `ALL PASS`。

## 常见坑

- 面板与遮罩都用 `[data-flterm-action="close"]`，打开时焦点要选 `.flterm-close`（按钮），不要用 `querySelector('[data-flterm-action="close"]')`，否则会选中遮罩 `div` 导致焦点不落位。
- 对比度脚本测前要等主题切换过渡结束（约 700ms），否则读到过渡中的中间色。
- 主题切换后必须恢复 `html[data-base]` / `html[data-theme]`，不要留在测试状态。
- 当前工位无记录时终端回退全库最近 3 条并明示“当前工位暂无”；这是设计行为，不要把它当越界。
- 终端只读：不得调用 `record3D`、不得写 `localStorage`、不得改 3D 结构或旧 2.5D。
