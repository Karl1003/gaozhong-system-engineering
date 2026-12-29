# P-209 应试板块 → P-300 / 主线 合入交接单

- 日期：2026-12-29｜来源：P-209 第四棒（v2 架构闸门适配草案）
- 状态：**只读交接清单，未改 `应用/`**；`verify-handoff.mjs` PASS，`targets existing=0`（应用尚未合入）。
- 交接目录：`回执/P-209/handoff-to-p300/`（`manifest.json` 由 `build-manifest.mjs` 从 v2 草案与原型确定性生成，可重建）。

## 1. 交接物清单（manifest.json）

- **12 个模块源文件**：源 `回执/P-209/prototype/modules/<protoId>.js` → 目标 `应用/src/exam/<protoId>.js`（`protoId` 与文件字节、sha256 见 `manifest.json`）；
  - 1 个视图：`exam.shell.js` → `view.exam`（`kind:view`，`order:21`，`title:应试`，`route:#exam`，`entry:#exam`，`styleSlot:K1`，`staticRoute:false`）；
  - 11 个 feature：`exam.hero / exam.map / exam.paper / exam.card / exam.diagnose / exam.hero.countdown / exam.hero.next / exam.map.subject / exam.map.tree / exam.card.nine / exam.entry`，合约 id 为 `feature.exam.*`。
- **1 个样式**：`回执/P-209/prototype/styles/exam.css` → `应用/styles/exam.css`。
- **契约草案**：`回执/P-209/exam-modules-contract.v2-gate.draft.json`（12 条模块记录，含 v2 必填 11 字段、`protoId`、`intakeStatus:"planned"`、`examSlice`）。
- **校验**：`node 回执/P-209/verify-handoff.mjs` → PASS（12 模块哈希匹配、view 1/feature 11、style 1、源路径约定一致、目标存在 0）。

## 2. P-300/主线合入步骤（建议顺序）

1. **落源文件**：把 `manifest.json` 中 12 个模块与 1 个样式按 `target` 路径复制到 `应用/src/exam/` 与 `应用/styles/`；复制后以 `manifest.json` 的 sha256 核对。
2. **模块适配**：原型模块当前是 `ExamProto.register({...})` 包装（浏览器/Node 通用），合入应用 public 前需按应用既有模块封装约定接 `data/module-contract` 的注册/导出；不得改 `id`/`kind` 口径。
3. **追加契约**：把 `exam-modules-contract.v2-gate.draft.json` 的 12 条并入 `应用/contracts/module-contract.json`（schema `workbench/module-contract/v2`）。
4. **更新架构闸门**：`应用/scripts/check-architecture.mjs` 中硬编码的 56 模块 / 20 视图 / 15 静态视图改为 **68 / 21 / 15**；并重生成 `data/architecture.js`、`data/module-contract.js`（`build-architecture.mjs` / `check-modules.mjs` 实测）。
5. **路由与入口**：`#exam` 为非静态路由（`staticRoute:false`），挂现有入口——学情·状态·备考模式面板 `#progress`（默认折叠）与学科页考试 tab `#/subject/<code>/exam`（`subtab.exam`）；不新增一级导航。
6. **现役归并**：由 P-300/主线裁定与现役 `exam-mode.js`、`final-exam.js`、`subtab.exam`、`review-engine.js` 的归并；`stage-pack` v0/v1 双 schema 以谁为准请 P-208/总装裁定（本草案已用 `examSlice` 消歧）。
7. **验收**：合入后 `node 应用/scripts/check-architecture.mjs`、`check-modules.mjs` 与 P-209 五脚本复跑；`check-p209-v2-gate.mjs` 的「source 未落文件=12」应变为 0（需同步脚本口径，合入前不要把它写成已通过应用闸门）。

## 3. 回滚

- 应用层回滚：移除 `应用/src/exam/` 12 文件与 `应用/styles/exam.css`，回退 `module-contract.json`、`check-architecture.mjs` 与两份生成数据到合入前提交；路由/入口引用同步摘除。`manifest.json` 的源哈希可用于核对回滚后源文件。

## 4. 未做 / 风险

- 未改 `应用/`、`content/`、`法/`、`项目总表.json`；未做真实浏览器走查与截图；未处理 `stage-pack` 双 schema 与现役考试模块归并；未改 `check-p209-prototype.mjs` guard 受并行桌面构建影响的 1 项 FAIL（非 P-209 写面）。