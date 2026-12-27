---
name: lab-v3-workflow
description: 高中虚拟实验室 V3 总工作流。把教材缺口审计、开源侦察、许可判定、吸收设计、模块化实现、内容和回归串成可执行链路；每一步绑定明确 Skill、脚本和失败改进路径。用于新增实验、吸收外部项目、升级实验室版本或排查工作流失败。
---

# 实验室 V3 总工作流

## 何时使用

- 要推进高中实验覆盖、把外部开源/网站/软件的可借鉴模式吸收进实验室、或做版本升级。
- 要判断某一步失败时该改哪个 Skill、脚本或契约，而不是临时打补丁。
- 要把一次实验建设从“想法”走到可验证交付。

## 唯一源

| 事务 | 源 |
| --- | --- |
| 可执行工作流 | `学业工作台/应用/config/workflows.json` 的 `lab-v3` |
| 可执行能力 | `学业工作台/应用/config/skills.json` 的 `lab.v3.*` |
| 阶段—Skill—脚本绑定 | `实验室开源包/docs/lab-v3-stages.json` |
| 覆盖审计 | `实验室开源包/scripts/lab-v3-audit.mjs` → `docs/lab-v3-coverage.json` / `.md` |
| 开源侦察 | `lab-source-scout` + `scripts/lab-source-scout.mjs` → `docs/scout-results.json` |
| 吸收判定与落位 | `lab-experiment-design` + `docs/lab-v3-adoption.json` |
| 构建、回归、契约 | `lab-automation`、`lab-interactive-builder`、`scripts/lab-workflow.mjs` |

## 一条命令

在 `学业工作台/应用` 工作目录执行：

```powershell
node scripts/run-workflow.mjs --validate
node scripts/run-workflow.mjs lab-v3 --plan lab-v3
node scripts/run-workflow.mjs lab-v3
```

巡检 / 接管先跑 `node 学业工作台\收件箱\20261217-专题化内容架构\实验室开源包\scripts\lab-workflow.mjs brief`（单行状态 JSON），跨工作台入口与深链契约见 `实验室开源包/docs/跨工作台对接与接手指针.md`，不整读 README 与历史回执。

`lab-v3` 顺序执行：缺口审计 → 开源候选报告 → 吸收闸门 → 构建 dist → 源码回归 → dist 回归 → 静态契约与八项原则 → 证据汇总。每次运行写入 `工作台账/工作流运行.jsonl`，不自动部署、不生成 zip、不推送 GitHub。

## 阶段表（每步都有 Skill）

| 阶段 | 可执行步骤 | 必读 Skill | 动作 | 闸门 / 产出 |
| --- | --- | --- | --- | --- |
| 0 定范围 | `lab.v3.audit` | 本 Skill + `principle-practicality` | 从目录、实验卡、契约派生覆盖与缺口 | `docs/lab-v3-coverage.json`；不许手写动态数量 |
| 1 开源侦察 | `lab.v3.scout` | `lab-source-scout` | 按关键词矩阵查 GitHub，去重、按许可分级 | `docs/scout-results.json` / `.md`；≥30 关键词、每条许可可追溯 |
| 2 吸收判定 | `lab.v3.gate` | `lab-experiment-design` | 把候选写成“已吸收 / 仅登记 / 不吸收”，给落位、证据、边界 | `docs/lab-v3-adoption.md`；已吸收项必须有落位文件与验收 |
| 3 交互实现 | `lab.build` 前置人工阶段 | `lab-interactive-builder`、`principle-modularity` | 先改契约/模块/数据，再写独立模块；不堆共享大文件 | 新文件 ≤800 行；模块注册、页面引用、六处接线同步 |
| 4 内容沉淀 | 随阶段 3 | `lab-experiment-design` | 实验卡与实验台写任务链、错误后果、连续过程、自由搭建、方法卡入口 | 每个新增内容有可判定表述与自查通道 |
| 5 构建与回归 | `lab.build` → `lab.regress.source` → `lab.regress.dist` | `lab-automation`、`principle-engineering` | 一条链路刷新清单、打包、源码与 dist 回归 | 最新回归源码/dist 全绿；不手改生成物 |
| 6 契约与原则 | `lab.verify` | `principle-systematic`、`principle-integration`、`principle-engineering` | 静态契约、零注释、零裸色、令牌、模块、主线漂移 | `verify PASS` + 实验室八项原则全 PASS；不写死数量 |
| 7 证据与回执 | `lab.v3.evidence` | 本 Skill + `principle-engineering` | 汇总版本、计数、候选决策、验证记录 | `docs/lab-v3-status.md`；会话回执与九字段状态块 |

## 问题 → 改哪个 Skill（反馈闭环）

- 同类问题出现第 1 次：修本次根因并补一条回归断言。
- 同类问题出现第 2 次：必须升级对应 Skill/脚本，不只改数据。按 `workbench-evolve` 做提案与回滚记录。
- 翻页口径/数量写死 → 改 `lab-v3-audit.mjs` 与 `lab-v3-workflow`，数量从 manifest/契约派生。
- 关键词覆盖不足、许可不明、候选重复 → 改 `lab-source-scout` 的关键词矩阵、去重与许可分级，不手改结论。
- 只有截图式演示、缺任务链或错误后果 → 改 `lab-experiment-design` 的验收字段与 `lab-v3-gate.mjs` 断言。
- 模块边界混乱、共享文件超限 → 先读 `principle-modularity`（含小型化），再改 `lab-interactive-builder` 的接入清单。
- 构建/回归/主线漂移失败 → 读 `lab-automation`，用 `lab-workflow.mjs` 子命令定位；不手改 `dist/` 或 `lab-manifest.js`。
- 契约、令牌或版本不同源 → 先读对应 `principle-*`，改契约/单一源，再重跑 `lab.verify`。

## 硬边界

- 外部项目只按许可吸收模式或数据；未核许可证不复制代码/素材。GPL/LGPL 只作 clean-room 参考或离线工具；闭源软件只看公开行为。
- 不改 `图像模型`（巧传成范 `graph`）、不改实验室运行态之外的网页版/生活线/只读基座；不新建独立 HTML 看板。
- 未明确要求不出 zip、不部署、不推 GitHub；主线同步只走受保护命令。
- 所有新内容必须服务高中六科学习闭环：能判断、能操作、能观察、能解释、能迁移。
- 垂直切片会话线（预测—观测—解释—宿主 B 类回执）：新增探究实验或接入 LearningStore 活动回执时，加读 `lab-vertical-slice`（`workflow.md` + `references.md` + `references/FL-LAB-01.md`）；不要另造第四套器材或状态。