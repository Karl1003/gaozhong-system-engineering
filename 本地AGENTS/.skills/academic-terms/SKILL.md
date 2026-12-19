---
name: academic-terms
description: 高中六科学术语、英文对照、标准缩写、化学式与单位符号的本地查询与候选台账：区分规范术语、学科缩写、化学式、单位符号、英语词表和个人速记；记笔记、整理概念卡或核对学科表达时使用。不负责符号乱码修复、下标规范化和 OCR 脚注处理。
---

# 学术术语与简写台账

## 适用场景

- 写概念卡、笔记、答题表述前，核对规范术语和英文对照。
- 区分学科标准缩写、化学式、单位符号和个人速记，避免把临时记号当成规范术语。
- 从教材 Markdown 重建候选术语台账；英语待审词表只作母本，执行方复核裁定前不进产品内容层。

## 类别口径

| 类别 | 含义 | 边界 |
| --- | --- | --- |
| `standard-bilingual` | 中文规范术语 + 英文对照 | 英文释义缺失时不补造 |
| `standard-abbreviation` | 学科标准缩写或代号，如 DNA、RNA、mRNA | 未取证的缩写不补全称 |
| `formula` | 化学式、分子式、反应式组成 | 下标与乱码修复归 `textbook-symbols` |
| `standard-symbol` | 物理量、单位等符号 | 单字母代号需回看原页确认 |
| `english-vocab` | 英语教材词表、短语、派生词 | 当前位于待审母本，未自动并入台账 |
| `note-shorthand` | 个人笔记速记 | 不自动生成；须有映射并标注非正式 |

## 本地来源

- 候选台账：`assets/terms.json`（由脚本从现行教材 Markdown 的括号对照项和行内词条提取，首版置信度 B）。
- 英语待审包：`数据收集/信息库存/接收信息/英语学术-结构化待审包/00-审核指南.md`；3500 词清洗表在同包 `10-3500词表/`。
- 旧隔离区术语对照：只读线索，未复制、未核对，不直接并入产品。
- 符号乱码、物理量下标、化学式下标、语文脚注：归 `textbook-symbols`，本 Skill 不重复处理。

## 用法

```powershell
python scripts\terms.py build
python scripts\terms.py lookup 参考系 --subject 物理
python scripts\terms.py lookup TRH --category standard-abbreviation
```

- `build`：重新扫描教材 Markdown，覆盖 `assets/terms.json`。
- `lookup`：按术语、英文、代码、释义匹配；可用 `--subject`、`--category` 过滤。
- 台账条目保留来源文件、行号和页锚；找不到条目时记「待查证」，不凭印象补术语或缩写。

## 验收

1. `python -m py_compile scripts/terms.py` 通过。
2. `node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate` 通过。
3. 台账只收录有本地来源的候选；待审包、隔离区和个人速记不得写成已验证结论。
