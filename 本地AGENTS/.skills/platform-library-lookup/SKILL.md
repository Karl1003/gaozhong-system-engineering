---
name: platform-library-lookup
description: 跨平台资源检索：一条命令在 数据收集\技能库（914 个技能索引）与 豆包/搭子/千问/Qoder/Trae CN/WorkBuddy/Tabbit/马维斯 平台资源库的工作台、包、映射、实现原理、平台文档与架构模板中按关键词查找可用技能与参考资料。工程搭建前要找技能、找模板、找平台参考资料时使用。
---

# 跨平台资源检索

所有平台资料和技能都在工程根 `数据收集\`（`技能库\` 与 `平台资源库\`），本技能是它们的统一查询入口。

## 用法

```powershell
python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py <关键词> [--limit 15]
python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py 学情 --type skill
python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py --stats
```

- 检索范围（共 1,495 条）：
  - `技能库\技能索引.json`（914 技能：自研 36 + 千问 151 + 豆包 386［2026-12-24 同步为 263 内置 + 16 自建 + 107 随包］ + 搭子 151 + Qoder 78 + Trae 76 + WorkBuddy 36）
  - `平台资源库\千问办公\_整理\接入预设.json` 与 `包索引.json`（82 包）
  - `平台资源库\豆包工作\09-工作台专项资料\工作台全目录.csv`（26 工作台）与 `学业工作台可用资源索引.csv`（57 条映射）
  - `平台资源库\Qoder\capabilities.json`（127 条）与 `Trae CN\capabilities.json`（144 条：12 域 + 12 插件 + 109 扩展 + 内置资源）
  - 六平台实现原理深挖机制文档（type=principle，77 篇/文件：豆包 11、搭子 12、千问 11、Qoder 16、Trae 15、WorkBuddy 12）
  - `平台资源库\Tabbit\0*.md`（type=tabbit-doc，6 篇：产品架构/技能广场/脚本与应用/模型设置/书签知识库与工作区/本地入口与扩展）
  - `平台资源库\马维斯\0*.md`（type=marvis-doc，9 篇：技能广场/MCP与CLI/Agent能力矩阵/本地数据索引/自动任务/导入与扩展/架构与技术说明/运行环境与技术证据/运行状态实测）
  - `平台资源库\WorkBuddy\02-能力清单\*.md`（type=workbuddy-capability，8 条）与 `05-可复用能力说明.md` / `_整理\接入预设.md`（type=mapping，2 条）
  - `_架构模板库\manifest.json`（type=template，43 条，含六平台原理副本、千问/WorkBuddy 插件样本、WorkBuddy 工作台模板与骨架映射）
- 输出：平台/名称/描述/路径/入口，按匹配度排序；路径可直接打开。
- 类型过滤：`--type` 支持 `skill`/`qwen-package`/`workbench`/`mapping`/`qoder-capability`/`trae-capability`/`principle`/`template`/`workbuddy-capability`/`tabbit-doc`/`marvis-doc`/`all`。

## 选用规则

1. 先查 `--stats` 确认索引存在；索引缺失时运行 `python 数据收集\技能库\_整理\build_skill_index.py` 重建。
2. 要按“工程阶段／吸收级别”筛豆包升级技能时，改用 `platform-skill-router`（`本地AGENTS\.skills\platform-skill-router\scripts\catalog.py`），它直接读 263 条吸收总表。
3. 命中平台技能后先读其 `SKILL.md` 再取脚本；平台专有工具（qwenwork_*、QW Pages、钉钉、宜搭、Supabase、MCP）需本地替换。
4. 出题/组卷/错题类只读方法，不回流活动区。

