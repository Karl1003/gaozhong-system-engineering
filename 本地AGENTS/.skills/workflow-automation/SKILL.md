---
name: workflow-automation
description: 维护学业工作台的 skill 注册表、工作流与自动运行入口：新增/修改工作流、执行一条命令链、读取运行日志与反馈报告、按条件自动触发。用户说工作流、自动化、run-workflow、定时任务、批量执行、日常收工、全量巡检时使用。
---

# 工作流与自动化

## 唯一源

| 事务 | 源 |
| --- | --- |
| 可执行能力（命令、产出、验收） | `学业工作台/应用/config/skills.json` |
| 工作流（有序能力链） | `学业工作台/应用/config/workflows.json` |
| 执行器与反馈报告 | `学业工作台/应用/scripts/run-workflow.mjs` |
| 运行记录（唯一） | `学业工作台/工作台账/工作流运行.jsonl` |
| 自动运行条件与状态 | `本地AGENTS/auto-plan.json`、`学业工作台/工作台账/自动化状态.json` |
| 自动运行入口 | `本地AGENTS/工具/auto-run.ps1` |

概念区分：项目 Skill（`本地AGENTS/.skills/`）是给人和 AI 看的方法；`config/skills.json` 里的 skill 是**可执行命令**；工作流只引用能力 id，不复制命令。

## 运行与检查

工作目录 `学业工作台/应用`：

```powershell
node scripts\run-workflow.mjs --validate              # 校验注册表引用、命令与步骤
node scripts\run-workflow.mjs <workflow-id> --dry-run  # 预演，不执行
node scripts\run-workflow.mjs <workflow-id>            # 执行并追加运行记录
node scripts\run-workflow.mjs --report                 # 生成 docs/工作流反馈.md
```

工作目录工程根：

```powershell
pwsh 本地AGENTS\工具\auto-run.ps1 -Mode all         # 按条件跑到期的工作流（周→技能→源码→日检）
pwsh 本地AGENTS\工具\auto-run.ps1 -Mode change      # 仅源码/技能变化时触发生成/验收链
pwsh 本地AGENTS\工具\auto-run.ps1 -Mode weekly      # 强制跑一次每周自进化复盘
pwsh 本地AGENTS\工具\auto-run.ps1 -Mode report      # 看指纹、上次运行与覆盖状态
pwsh 本地AGENTS\工具\auto-run.ps1 -InstallTask      # 注册每日 20:30 自动巡检任务（只在本机）
pwsh 本地AGENTS\工具\auto-run.ps1 -UninstallTask    # 移除该任务
```

## 自动化分级

| 级别 | 形态 | 当前状态 |
| --- | --- | --- |
| L0 | 手工逐步执行命令 | 保底 |
| L1 | 一条命令跑完一条工作流并留痕 | 已启用 |
| L2 | 条件触发：源码变化自动构建验收、每日收工、每周复盘 | 已提供 `auto-run.ps1` 与本机每日任务 |
| L3 | 全自动：反馈自动聚类、提案、验证、合并 | 仅开放到「自动提案 + 人工确认应用」；全面自动待验证 |

## 规则

- 新能力先登记 `config/skills.json`，写清命令、产出、验收，再把 id 编入 `workflows.json`。
- 失败即停（`failFast` 默认 true），不靠自动重试掩盖问题；`manual` 步骤默认跳过，必须显式 `--allow-manual`。
- 每次实际运行都追加一行 JSONL，并自动刷新读取运行记录的 `data/tri-bridge.js` 投影；没有运行记录的自动化不算数。
- 工作流失败、耗时异常、学习反馈由 `run-workflow --report` 与 `workbench-evolve` 读取，不另写第二份统计。
- 不自动部署、不自动处理手机版；涉及发布的步骤保持 `manual`。

## 变更

- 2026-12-17：建立；把现有运行器升级为带校验、反馈报告与条件自动运行的工作流入口。