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

## 先选对技能与工作流

| 当前任务 | 先读哪个技能 | 用哪条工作流/命令 |
| --- | --- | --- |
| 改工作台源码、配置、构建、闸门 | `gaozhong-system-workbench`、`engineering-playbook` | `workbench-capability-loop`；收尾 `build-all -VerifyIdempotent` + `check-all` |
| 写或并专题源 | `topic-build`、`workbench-content` | `gate.topics` → `content-intake` → 全量 `gate.all` |
| 改内容卡、板块、引用 | `workbench-content`、`workbench-bridge` | `content-intake` → `workbench-capability-loop` |
| 改虚拟实验室、实验卡、模型或数学模块 | `lab-automation`、`lab-interactive-builder` | `lab-delivery`（构建+双轮回归+verify）；全链路 V3 用 `lab-v3`（缺口审计→开源侦察→吸收闸门→构建→回归→verify→证据，读 `lab-v3-workflow`） |
| 改项目 Skill / 打包 | `skill-packager`、`workflow-automation` | `skill-release`（校验→打包→扫描） |
| 做复盘、提案、受控改 Skill | `workbench-evolve` | `weekly-evolve` 或 `run-workflow` 后 `apply-skill-change.mjs` |
| 清理废料、压缩上下文、更新工程现状 | `workspace-upkeep` | `scan-waste.mjs` → 归档/删除 → 现状文档 → `build-all -VerifyIdempotent` + `check-all` |
| 教材 Markdown 符号/配图 | `textbook-symbols`、`textbook-figures`（**通用教材处理，不是工作台产品技能**） | 不进工作台工作流，不自动巡检 |
| 查平台/技能库资源、外部资源接入预设 | `platform-library-lookup`、`platform-resource-archivist`、`platform-workbench-blueprint`、`platform-skill-craft`、`resource-preset`（**资源线技能，不是工作台产品技能**） | 按需读对应 SKILL.md；索引与模板在 `数据收集\`，不进产品路由与自动巡检 |
| 外包可判定、只读回稿任务 | `waibao-dispatch` | `outsource-first` |
| 学习记录补录 | `study-backfill` | 只写 `工作台账/学习记录/记录.jsonl`，不改产品 |
| 改外观动效、桥接 | `workbench-fx`、`workbench-bridge` | `workbench-capability-loop` 的专项检查 |
| 改总览建议卡、自动轮播、就地偏好、设置页归并 | `workbench-usability`、`workbench-fx` | `ui-interaction-loop`（可用性检查 → 视觉专项 → 全量闸门 → 自进化扫描） |

规则：只与本任务相关的技能才读；通用教材处理技能不要拿来改工作台，产品/内容技能也不要拿去批量处理外部教材。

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
- 2026-12-18：路由表加入 `workspace-upkeep`（清理废料、压缩上下文、更新工程现状）；平台资源线技能（`platform-*`、`resource-preset`）不属工作台产品技能，只在数据收集/平台资源任务使用。
- 2026-12-18（M5D82）：资源线 5 个技能独立成 `platform-resources` 包并入库；路由表增加平台资源检索/接入预设入口，明确不进产品路由。
- 2026-12-21：新增 `lab-automation` 与 `lab-delivery` 工作流；实验室交付改走 `lab-workflow.mjs` 一条命令链。
- 2026-12-22：路由表补 `lab-v3` 全链路工作流（8 阶段、每步绑定 Skill/脚本/outputs 闸门）；实验室最新回归优先取 `plugin.json` 的 `labCompose.acceptance`。
- 2026-12-23：新增 `ui-interaction-loop` 工作流（`workbench.usability` → `workbench.fx` → `gate.all` → `workbench.evolve`），沉淀总览建议合并/自动轮播/就地偏好/设置页归并类改造的验收链；校验 workflows 18 / FAIL 0。