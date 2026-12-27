---
name: platform-skill-router
description: 高中系统工程能力总目录（找技能/找插件/找工作流）：统一索引 414 条能力——项目技能 39、平台技能 263、产品工作流 18、产品命令 41、插件 27、工作台 26；按中文大白话、英文 ID、别名或工程阶段检索，返回稳定 ID、用途与入口。任何新对话、新接手者找不到“该用哪个技能/工作流/插件”时先用本技能。
---

# 能力总目录（platform-skill-router）

用户说中文、说大白话也要能查到。**技术 ID 不改**（防止脚本/配置断路），统一补的是**中文名 + 别名 + 一句话用途 + 入口**，全部收在 `本地AGENTS\能力总目录.csv` / `.md`。

## 查法

```powershell
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py --stats
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py search 发版前检查
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py search 课堂笔记
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py search 学科网 --type 插件
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py search 学情 --type 平台技能 --limit 5
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py get student-organize-lecture-notes
python 本地AGENTS\.skills\platform-skill-router\scripts\catalog.py stage 2 --limit 10
```

- `--type` 可填：`项目技能`／`平台技能`／`产品工作流`／`产品命令`／`插件`／`工作台`。
- `search` 同时匹配中文名、别名、稳定 ID、用途与备注；结果第一条通常是正解。
- `get <稳定ID或中文名>` 返回入口；`stage <0-6>` 只筛平台技能的核心采用项。

## 命名规则

| 类型 | 稳定 ID 形如 | 用户可以说 |
| --- | --- | --- |
| 项目技能 | `platform-skill-router`、`workspace-upkeep` | “找一下能力总目录”“清理文件” |
| 平台技能 | `student-organize-lecture-notes`、`doubao-teaching-materials` | “课堂笔记整理”“教学课件” |
| 产品工作流 | `release-check`、`weekly-evolve` | “发版前检查”“每周复盘” |
| 产品命令 | `gate.all`、`build.data` | “跑全量闸门” |
| 插件 | `xkw`、`github-remote` | “学科网”“GitHub” |
| 工作台 | `教师工作台`、`编程开发工作台` | “教师工作台” |

## 三步调用法

1. **查**：用脚本定位 1–2 个候选，不要一次加载太多。
2. **读/跑**：项目技能与平台技能打开返回的 `SKILL.md` 全文照做；产品工作流/命令按入口跑；插件先看备注里的授权状态，未授权先说明。
3. **验**：按技能自带验收要求交付；缺连接器/工具时说明并以同类替代，不假装已调用。

## 数据源与更新

- 统一总目录：`本地AGENTS\能力总目录.csv`（机读）／`本地AGENTS\能力总目录.md`（人读）
- 重建：`python 本地AGENTS\工具\build_capability_catalog.py`（源头：`本地AGENTS/.skills`、`学业工作台/应用/config/{skills,workflows}.json`、`数据收集/平台资源库/豆包工作/` 下技能吸收表、插件清单、工作台全目录）
- 平台技能逐条分级：`数据收集\平台资源库\豆包工作\09-工作台专项资料\技能吸收与分阶段路由\高中系统工程-技能吸收总表.csv`
- 升级盘点报告：`...\09-工作台专项资料\工作台升级盘点报告-20261224.md`

## 边界

- 归档次级：`核心采用` 直接按 `SKILL.md` 执行；`阶段借鉴` 只借流程/清单/字段口径；`备用` 与 `不相关` 默认不调用。
- 平台专有工具（学科网、菁优网、百晓等）先确认当前环境有连接器；没有就改用本地已有资料或通用检索。