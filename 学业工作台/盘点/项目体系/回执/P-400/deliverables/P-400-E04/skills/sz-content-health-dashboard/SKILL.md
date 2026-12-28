---
name: sz-content-health-dashboard
description: 生成内容健康度只读快照与看板（activeStock/repairQueue/周增量），用于内容治理周检、验收与向总装汇报；触发词：内容健康度、健康度看板、activeStock、repairQueue、周增量、content health。
---

# sz-content-health-dashboard

- 项目号：P-400 法依程式（治理演化）→ P-400-E04
- 成熟度：草稿（首版 2026-12-28；待试跑/可交接）
- 何时用：需要查看/汇报内容治理现状（activeStock、repairQueue、周增量、六科缺口）时；只读，不改内容。

## 输入

- `学业工作台/content/learning/admission-status.json`
- `content/learning/question-map.json`、`content/knowledge/map.json`
- `content/quiz/manifest.json`、`content/manifest.json`
- `content/content-factory/batch-20261227-A.json`
- `content/topics/*/*.json`、`content/reports/content-debt.json`
- git 基线提交（默认 `9387af27`，2026-12-21）

## 输出

- `health-snapshot.json`：结构化快照（current / weeklyDelta / notes）
- `内容健康度看板-v0.1.html`：静态只读看板
- 控制台摘要：`active / needs / quarantined / quiz / gap / openSlots`

## 工作流步骤

1. 确认当前 `admission-status.json`、`question-map.json` 与 `content/manifest.json` 可读。
2. 运行生成器（见下）；脚本自动定位工程根，读源 JSON 与 git 基线，重算全部数字。
3. 打开 HTML 目视检查：顶部三数、两本账、按科表、周增量、缺口队列。
4. 对照 `口径与数据源.md` 核验禁混算规则（学习账 32 与工厂账 50 不得相加）。
5. 把快照与看板作为只读交付；需要更新时重跑脚本，不手改数字。

## 自动化命令

```bash
cd "E:\高中系统工程"
node "学业工作台/盘点/项目体系/回执/P-400/deliverables/P-400-E04/build-health-snapshot.mjs"
```

可选 `--root <工程根>`。

## 数据反馈字段

每次执行回传：`成功/失败`、`快照日期`、`active`、`needs-repair`、`quarantined`、`quiz`、`gap`、`openSlots`、`基线 commit`、`耗时`、`卡点`、`下一步`。

## 来源借鉴与许可

- 已查：无外部开源依赖；仅用 Node 内置模块（fs/path/child_process/url）与仓库内数据。
- 口径来自 P-401《一本账清单》、P-402《六科内容包缺口清单》、P-403《数据表与契约盘点》；不复制第三方代码。

## 验收命令

```bash
node "学业工作台/盘点/项目体系/回执/P-400/deliverables/P-400-E04/build-health-snapshot.mjs"
# 期望末行：active=32 needs=771 quarantined=12 quiz=2072 gap=398/466 openSlots=85
```

## 常见坑

- 把学习账 active 32 与工厂账 active 50 相加（必须分列，禁止 82）。
- 把 quarantined 12 计入 repairQueue（应单列）。
- 把 cardsInBoards 周变化 -198 当作新增（应标口径/归档变化）。
- 把 topic gap 398 当作全结构（含 combos/cells 为 466）。
- 直接手改 HTML 数字（应改脚本/源后重跑）。
