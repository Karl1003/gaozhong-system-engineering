---
name: platform-workbench-blueprint
description: 跨平台工作台与智能体搭建蓝图：吸收豆包工作、千问办公、百度搭子、Qoder、Trae CN、WorkBuddy 六个平台，以及 Claude Code、Codex、马维斯（Marvis）的外部智能体模式，在新建或改造工作台（新场景、新模块、新首页/入口、技能+插件+偏好指令装配、子任务/硬闸门设计）时给出四层结构与验收清单。用户要做工作台、搭工作台、改首页/导航/任务入口、设计技能/子智能体或把场景方案落成工作台时使用。
---

# 跨平台工作台搭建蓝图

来源：六平台资源库实测（豆包 26 个工作台/官方 workbench 包协议/10 篇实现原理深挖、搭子 18 模块→能力映射与 9 条工作流/11 篇实现原理深挖、千问 82 包分层/插件实体样本/10 篇实现原理深挖、Qoder 127 条能力+15 篇实现原理深挖、Trae 144 条能力+13 篇实现原理深挖、WorkBuddy 8 类 Mod 模板+host-api/场景模式/6 篇实现原理深挖）+ 本工程学业工作台 18 模块/9 工作流。

## 四层结构（任何工作台都按这四层检查）

| 层 | 回答什么 | 载体 | 示例 |
|---|---|---|---|
| L1 入口层 | 用户打开后第一眼做什么 | 首页（overlay 推荐任务 / takeover 自定义页）、侧栏导航、任务卡片 | 「今天」「练习」「知识库」「工具箱」 |
| L2 编排层 | 一件事怎么走完 | 工作流、自动任务、多步链、权限确认 | 9 条工作流：内容接入、发版前检查、每日打卡 |
| L3 能力层 | 靠什么完成 | 技能（SKILL.md）、插件/连接器、MCP、模型 | 自研 30 技能、插件按需授权 |
| L4 资产层 | 长期沉淀什么 | 偏好指令、口径/契约、知识卡、模板、台账/记忆 | curriculum-policy.json、知识库、决策台账 |

## 搭建流程

1. **查料**：`python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py <场景关键词>`，按命中读对应 SKILL.md/参考；模板骨架直接看 `数据收集\平台资源库\_架构模板库\`（43 条模板/848 文件，含六平台实现原理、千问/WorkBuddy 插件样本、WorkBuddy 工作台模板，本地平台无关，`README.md` + `manifest.json`，每个条目带 `usage_tier` 用途分层；复制骨架用 `python scripts\scaffold.py list|copy <id> <目标>|new-skill|new-plugin`）。
2. **定蓝图**：复制 `assets/workbench-blueprint-template.md` 填完四层；填不出的格子就是缺口，不进入实现；开工与交付前逐项过 `references/kickoff-checklist.md`。
3. **选路线**（三选一，不混用）：
   - 本工程学业工作台新模块/新入口：走 `gaozhong-system-workbench` + `workbench-fx` / `workbench-bridge`，改 `应用/`，登记 `module-ownership.json`，跑 `check-all.ps1`。
   - 豆包工作台包（overlay/takeover）：先读 `数据收集\平台资源库\豆包工作\09-工作台专项资料\学业工作台搭建模板\README.md`，协议看 `工作台构建参考\plugin-creator\references\protocols\doubao\workbench\configuration.md`；本地 `dbx dev` 验证，不自动上传/提审。
   - 百度搭子形态：按 `数据收集\平台资源库\百度搭子\10-学业工作台映射\说明-映射与模板.md` 的模块→能力、工作流→命令链映射改造。
4. **验收**：按 `references/acceptance-checklist.md` 逐条过；闸门红项先修根因，不抬阈值。

## 六平台可借鉴结论（一句话版）

- 豆包：入口推荐卡片化 + 首页 overlay/takeover 双模式 + `additionalContext` 只放背景不放授权；推荐任务必须无外部工具也能独立完成。
- 千问：按「卷/包」分层归档、逐包给接入动作（改造/借鉴/仅参考/跳过），先定落点再接；平台绑定工具先本地替换。
- 搭子：模块 → 能力 → 命令三段映射，把重复任务包成自动化；工作流只引用技能 id，不重复实现。
- Qoder：`11-实现原理深挖`（15 篇）+ 源码/插件/技能实体齐全，插件扩展宿主、权限、数据模型和调用链可直接查；做插件协议对照先看 `数据收集\平台资源库\Qoder\11-实现原理深挖\11-扩展宿主与插件协议原理.md`。
- Trae CN：VS Code 基线扩展宿主 + 内置技能物化 + 模型变体路由 + Computer-Use 内置 MCP；`11-实现原理深挖` 13 篇、18 已装技能、58 内置技能、12 插件、109 扩展，映射见 `数据收集\平台资源库\Trae CN\10-学业工作台映射\`。
- WorkBuddy：工作台即客户端 Mod（`contributes.dockTabs/commands` + `host-api.json` services，8 类模板）；场景由 `welcomemode` + `interactionmode` + 公共片段组合；办公插件 docx/sheetagent/pptx/xmind 可看 `plugin.json` 的 skills/agents/hooks 分工；接入预设见 `数据收集\平台资源库\WorkBuddy\_整理\接入预设.md`。
- 六平台统一：实现原理均带证据索引/未取证边界，本地副本在 `_架构模板库\04-平台架构参考\`；先用 `lookup.py <关键词> --type principle` 定位再看原文。
- 马维斯（Marvis）补充：主 Agent 路由优先级 `子智能体 → 技能 → 工具 → 代码兜底`；File/Computer/App/Browser/Search 按域隔离并显式交接；工具与记忆走“向量+全文”双索引；运行时静态危险命令规则 + 确认卡双层防线；录制→技能可作流程沉淀参考（详见 `references/agent-runtime-patterns.md` 第 9–12 条；闭源实现与加密预置技能不照搬）。
- 本工程：一个能力只留一套实现；内容归内容线、代码归主线；线上部署只在明确要求时执行，每周最多一次。

## 参考文件

- `references/acceptance-checklist.md`：四层验收清单 + 边界
- `references/kickoff-checklist.md`：新模块/新技能开工检查单（四层蓝图 + WorkBuddy 四问 + 办公路由 + 马维斯运行模式补查 + 交付命令）
- `references/agent-runtime-patterns.md`：Claude Code / Codex 与马维斯蒸馏出的十二个智能体运行时模式、“智能体卡”必填项与子任务边界（设计新技能/子智能体/委外任务前读）
- `references/workbuddy-mod-boundary.md`：WorkBuddy Mod `host-api` 21 个服务的职责分组，与 `module-contract.json` / `capabilities.json` / `module-ownership.json` 的对照四问（新增模块前读）
- `assets/workbench-blueprint-template.md`：新工作台/新模块蓝图模板（同份存 `数据收集\平台资源库\_架构模板库\01-工作台模板\blueprint-工作台蓝图模板.md`）
- `数据收集\平台资源库\_架构模板库\05-工程落地映射\模板到工作台映射.md`：模板→工作台模块/技能/工作台的落地对照
