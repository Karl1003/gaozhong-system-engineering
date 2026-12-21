---
name: skill-packager
description: 校验并打包高中系统工程的项目 Skill：检查 frontmatter、目录结构与脚本语法，按主题包或全量包生成 zip 包与校验 manifest。用户说打包 skill、技能校验、导出技能包、同步技能、skill 打包、技能清单时使用。
---

# 项目 Skill 校验与打包

## 唯一源

| 事务 | 源 |
| --- | --- |
| 项目技能 | `本地AGENTS/.skills/<skill>/SKILL.md`（可带 `scripts/`、`references/`、`assets/`） |
| 分包定义 | `本地AGENTS/skill-packs.json`（主题包与 `all` 全量包） |
| 打包脚本 | `本地AGENTS/.skills/skill-packager/scripts/pack-skills.mjs` |
| 输出目录 | `学业工作台/发布/技能包/`（构建产物，不入库；可重复生成） |

## 用法

在工程根执行：

```powershell
node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate
node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --pack all
node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --pack core-engineering
```

可选参数：`--out <目录>` 改输出目录（测试时用临时目录，结束后删除）。

## 校验规则（FAIL 即不可打包）

- 每个技能目录必须有 `SKILL.md`，YAML frontmatter 有 `name` 与 `description`，且 `name` 与目录名一致。
- 技能描述受预算约束：单个 `description` 不超过 400 字符，全部技能描述总长不超过 8000 字符（对齐外部智能体技能清单预算）。
- 技能内不保留 `README.md`、`CHANGELOG.md`、`INSTALLATION_GUIDE.md`、`QUICK_REFERENCE.md`、`*.tmp`、`*.bak` 等废件。
- `scripts/*.mjs` 必须通过 `node --check`；脚本入口存在且不使用盘符绝对路径写死仓库位置。
- `skill-packs.json` 中每个主题包引用的 skill 必须存在、包内不重复、不能为空；`all` 自动包含 `.skills` 下全部技能。通用教材处理技能单列 `textbook-processing` 包，不与产品工程技能混用。

## 输出与验收

- 输出 `学业工作台/发布/技能包/<pack-id>.zip`、`manifest.json`、`技能包说明.md`。
- 每个 zip 根目录含 `pack.json`（包 id、包含技能、生成日期）与各 `<skill>/` 目录；`manifest.json` 记录每个包的大小、SHA256 与技能列表。
- 验收看末行 `PASS ... / FAIL 0` 与 `manifest.json`；改了任何 Skill 后重跑 `--validate` 与 `--pack all`。
- 打包不是发布上线；不自动部署、不上传外部平台。

## 变更

- 2026-12-17：建立；接入项目技能校验、主题分包与全量 zip 打包。
- 2026-12-19：增加技能描述预算校验（单个 400 字符、总长 8000 字符）。