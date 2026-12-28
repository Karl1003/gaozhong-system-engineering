---
name: sz-content-package-gap
description: 只读盘点六科内容包（书→单元→节）现状与缺口，产出带路径/字段证据的缺口清单与 P-210 接口边界草案。用于 P-402 六科内容包开棒、内容缺口复核、内容包验收前自检；触发词：内容包缺口、六科内容盘点、书→单元→节、content gap、content package gap。
---

# sz-content-package-gap · 六科内容包缺口盘点（草案）

- 项目号：P-402 六科内容包（父级 P-400 法依程式-大项目）
- 成熟度：**草稿**（首轮子智能体草案，未经主对话复核与验收；未合入 `本地AGENTS/.skills/`，未登记名册）
- 版本：v0.1（2026-12-28）
- 性质：只读；输出写草案目录，不改 `content/`、`应用/`、`法/`、`状态/`、`项目总表.json`

## 何时用

- P-402 开棒或换棒时，需要一份「六科各有什么、缺什么、证据在哪」的基线清单。
- 内容包交付验收前自检：六科是否都有现状与缺口、是否按书→单元→节、每条是否有路径/字段证据。
- P-210（六科学习运行）或 P-401（内容准入）要内容侧缺口时，直接读本 Skill 产出，不另造第二份。
- 不用于：内容生产、准入终判、学习运行适配、改构建链。

## 输入（只读）

| 输入 | 用途 |
|---|---|
| `学业工作台/盘点/项目体系/立项卡/P-402.md`、`状态/P-402.json`、`调度/P-402.md` | 任务边界、元素 P-402-E01—E06、验收判据 |
| `学业工作台/content/knowledge/map.json` | 书→章→节骨架、节 id、节点 |
| `学业工作台/content/learning/types.json` | 节级题型、matchOrder、itemOverrides |
| `学业工作台/content/learning/question-map.json` | 挂题 entries/unmapped、byStatus、secId/typeId |
| `学业工作台/content/learning/node-card.json` | 节内节点卡覆盖 |
| `学业工作台/content/learning/section-labs.json` | 实验挂节 |
| `学业工作台/content/quiz/manifest.json` | 题库来源/分片/分科计数 |
| `学业工作台/content/manifest.json`、`content/reports/validate-content.json` | 计数、状态、warnings（静默漏扫） |
| `学业工作台/content/indexes/board-index.json`、`board-chapters.json` | 知识板块与板块→章显式边 |
| `学业工作台/content/topics/<学科>/*.json` | 专题 dims/refs/gap/openSlots |
| `学业工作台/content/methods/registry.json`、`content/toolbox/registry.json` | 方法、工具 |
| `学业工作台/content/reports/content-debt.json` | 卡片来源债 |
| `学业工作台/应用/data/labs.js`（只读） | 必修一实验卡与全量实验目录计数 |
| `学业工作台/盘点/项目体系/立项卡/P-210.md`、`状态/P-210.json`、`回执/P-210/边界与接口冻结.md` | 接口边界对齐 |
| `学业工作台/盘点/项目体系/回执/P-400/deliverables/P-401/准入门槛与回滚.md` | 准入边界引用（不复制规则正文） |

## 输出

1. `六科内容包缺口清单.md`：六科各一节（书→单元→节表 + 卡片/题库/实验/专题可定位 + 来源版本 + 缺口表带证据路径）+ 总览 + 待核清单。
2. `P-210接口与准入边界.md`：P-402 供给字段 × P-210 运行需求 × P-401 准入边界 + 待对齐问题表。
3. `skills/sz-content-package-gap/SKILL.md`（本文件）、`manifest.json`、`HANDOFF.md`。

## 工作流步骤（输入→步骤→输出→机检→人工闸门）

1. **读任务卡**：`立项卡/P-402.md`、`状态/P-402.json`、`调度/P-402.md`，确认本棒元素（P-402-E01—E06）与只读边界。
2. **只读解析 JSON 做统计**（Python，不整库通读）：按六科汇总 map/types/question-map/node-card/section-labs/quiz/boards/topics/methods/debt/labs。
3. **逐科写「书→单元→节」**：章级表（节数/节点/空节点节/题型节/挂题节/实验节 + 节 id 范围）+ 空节点节 id 清单。
4. **写可定位情况**：卡片（板块/卡数/是否挂节）、题库（按源/题型/是否入 question-map）、实验（section-labs + labs.js）、专题（refs.quiz/gap/openSlots）。
5. **写来源与版本**：manifest generatedAt/status/warnings、quiz manifest version、topics updated、content-factory 批次、admission-status 日期。
6. **写缺口表**：每条缺口 = 一句话 + 证据路径/字段；无数据写「待核」，不硬凑。
7. **对齐 P-210 与准入边界**：列供给字段、待对齐问题（带归属与建议下一棒）、引用 P-401 G1—G6，不代做学习运行适配。
8. **人工闸门**：主对话复核后合并到 `回执/P-400/deliverables/P-402/`；正式窗口写 `回执/P-402/` 并更新 `状态/P-402.json`（子智能体不写）。

## 自动化命令

工作目录 `E:\高中系统工程\学业工作台\`：

```powershell
# 内容校验（本轮未运行，主对话验收时跑）
node content\scripts\validate-content.mjs
node content\scripts\audit-data.mjs
# 项目体系闸门（调度/P-402.md 验收命令）
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

只读重算脚本（本轮实际执行的统计口径，Python，在 `学业工作台/` 下运行，只读不写）：

```python
import json, collections, pathlib
b = pathlib.Path("content")
m = json.loads((b/"knowledge/map.json").read_text(encoding="utf-8"))
t = json.loads((b/"learning/types.json").read_text(encoding="utf-8"))["sections"]
q = json.loads((b/"learning/question-map.json").read_text(encoding="utf-8"))["entries"]
for s in m["subjects"]:
    code = s["code"]; secs = [x["id"] for c in s["chapters"] for x in c["sections"]]
    ent = [e for e in q if e["subject"] == code]
    print(code, s["book"], len(s["chapters"]), len(secs),
          sum(len(x.get("nodes", [])) for c in s["chapters"] for x in c["sections"]),
          len([k for k in t if k.startswith(code + "-")]),
          len(ent), dict(collections.Counter(e.get("status", "(none)") for e in ent)))
```

> 缺口重算脚本（建议第二棒落盘为 `回执/P-402/check-content-gap.mjs`，只读、断言六科均有现状/缺口与证据路径）——**本轮未随附脚本**，列为待补。

## 数据反馈字段（每次执行回传）

`成功/失败`、`卡点`、`样例`（任选 1 条缺口及证据路径）、`耗时`、`下一步`；另加本任务专用：`六科覆盖 6/6`、`缺口条数`、`待核条数`、`未改正式文件清单=[]`、`warnings 是否仍含静默漏扫`。

## sourceRefs（先查已有，能借就借）

| 来源 | 版本/日期 | 许可 | 借用模块 | 改造边界 |
|---|---|---|---|---|
| 本仓库 `content/knowledge/map.json`、`content/learning/*`、`content/quiz/manifest.json` | manifest 2026-12-21；quiz v1.0.0 | 项目内资产 | 书→单元→节骨架与字段口径 | 只读引用，不改 |
| `回执/P-400/deliverables/P-401/准入门槛与回滚.md` | 2026-12-28 草案 | 项目内资产 | G1—G6 准入边界引用 | 不复制规则正文 |
| `回执/P-210/边界与接口冻结.md` v1.1 | 2026-12-28 | 项目内资产 | 接口边界与运行卡 v1 字段 | 不代做学习运行适配 |
| 现有项目技能名册 | 本轮只做名称检索：`本地AGENTS` 中无 `sz-content-package-gap` / `content-package` 命中 | — | — | **未全量跑 `platform-skill-router` 与开源借鉴清单，待核**；已查无合适，不硬凑 |

## 验收命令（本棒）

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

判据：退出码 0、错误 0；六科均有现状与缺口；按书→单元→节；每条缺口带路径/字段证据；未改任何正式文件；不确定写「待核」。

## 常见坑

1. **把 `question-map.entries=0` 当成题库为空**：YW/YY 是「有题库未入索引」（23 + 268 题），不是没题——先看 `quiz/manifest.json` 与 `manifest.json.warnings[0]`。
2. **把 `types.json` 试点当全量**：SW 只 3 节试点，HX 11 节全量；不能用「无 keys」判内容不存在。
3. **把知识板块当节**：`boards` 按题型/知识板块组织，板块→章只有 10 条显式边；语文/英语不挂章，别硬算「板块数=节数」。
4. **把实验卡算进 `content/` 板块**：实验卡在 `应用/data/labs.js` 与 `应用/zones/lab/`，`section-labs.json` 只是挂接；`template=experiment` 板块（HX-B07）≠ 实验内容全集。
5. **把内容工厂 active 50 混称学习 active 32**：两本账分列，禁止混算（P-401 一本账）。
6. **把隔离区当题库**：`quarantine/quiz/` 1123 题 + 99 项不读取、不回流。
7. **用单次考试组织内容**：清单骨架只能是书→单元→节；考试事实层只作引用。
8. **写死数字**：数字以 manifest 与校验脚本输出为准；`content/README.md` 明写不写死计数。
9. **越权写**：子智能体只写 `回执/P-400/subagents/<name>/`；不改 `content/`、`状态/`、`项目总表.json`。
