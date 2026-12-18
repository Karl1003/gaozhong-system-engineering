---
name: platform-library-lookup
description: 跨平台资源检索：一条命令在 数据收集\技能库（799 个技能索引）与 豆包/搭子/千问/Qoder/Trae CN 平台资源库的工作台、包、映射、实现原理与架构模板中按关键词查找可用技能与参考资料。工程搭建前要找技能、找模板、找平台参考资料时使用。
---

# 跨平台资源检索

所有平台资料和技能都在工程根 `数据收集\`（`技能库\` 与 `平台资源库\`），本技能是它们的统一查询入口。

## 用法

```powershell
python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py <关键词> [--limit 15]
python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py 学情 --type skill
python 本地AGENTS\.skills\platform-library-lookup\scripts\lookup.py --stats
```

- 检索范围（共 1,336 条）：
  - `技能库\技能索引.json`（799 技能：自研 30 + 千问 151 + 豆包 313 + 搭子 151 + Qoder 78 + Trae 76）
  - `平台资源库\千问办公\_整理\接入预设.json` 与 `包索引.json`（82 包）
  - `平台资源库\豆包工作\09-工作台专项资料\工作台全目录.csv`（26 工作台）与 `学业工作台可用资源索引.csv`（57 条映射）
  - `平台资源库\Qoder\capabilities.json`（127 条）与 `Trae CN\capabilities.json`（144 条：12 域 + 12 插件 + 109 扩展 + 内置资源）
  - 五平台实现原理深挖机制文档（type=principle，65 篇：豆包 11、搭子 12、千问 11、Qoder 16、Trae 15）
  - `_架构模板库\manifest.json`（type=template，36 条，含五平台原理副本、千问插件样本、骨架与映射）
- 输出：平台/名称/描述/路径/入口，按匹配度排序；路径可直接打开。
- 类型过滤：`--type` 支持 `skill`/`qwen-package`/`workbench`/`mapping`/`qoder-capability`/`trae-capability`/`principle`/`template`/`all`。

## 选用规则

1. 先查 `--stats` 确认索引存在；索引缺失时运行 `python 数据收集\技能库\_整理\build_skill_index.py` 重建。
2. 命中平台技能后先读其 `SKILL.md` 再取脚本；平台专有工具（qwenwork_*、QW Pages、钉钉、宜搭、Supabase、MCP）需本地替换。
3. 出题/组卷/错题类只读方法，不回流活动区。
