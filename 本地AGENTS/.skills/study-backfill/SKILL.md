---
name: study-backfill
description: 学习补录：用户在学习过程中发来零散学习信息（错题、疑问、要点、待办、复盘）时，转换为结构化学习记录并写入台账；也处理用户粘贴的「学习速记」文本或导出 JSON。用户说「记一下」「补录」「今天学到」「这题错了」「这里不会」「帮我记进工作台」等学习相关信息时使用。
---

# 学业工作台 · 学习补录

## 目标

用户在学习时只需要把信息丢过来，助手负责判断学科与类型、规范化、落盘，并在回复里给一行回执。**不打断学习，不反问已知信息，不编造细节。**

## 五类信息

| kind | 中文 | 处理要点 |
| --- | --- | --- |
| `wrong` | 错题 | 保留题干片段、错因、正确思路；用户没说原因就不编 |
| `question` | 疑问 | 记清卡在哪一步；不要猜卡号或板块号 |
| `point` | 要点 | 记成可复习的知识点，保留用户原话里的限定词 |
| `todo` | 待办 | 记成下一步动作；能落到具体学科/章节就写进 `next` |
| `review` | 复盘 | 当天/当段学习的总结、感受、发现 |

学科代码：`YW` 语文、`SX` 数学、`YY` 英语、`WL` 物理、`HX` 化学、`SW` 生物、`ALL` 通用。判不准用 `ALL`。

## 落盘（唯一入口）

台账目录：`E:\高中系统工程\学业工作台\工作台账\学习记录\`

- `记录.jsonl`：唯一结构化源，一行一条；2026-12-17 起新写入为 `study-note/v2`，旧 `study-note/v1` 行保持原样不改写。
- `学习记录.md`：脚本自动生成的阅读视图，**不手改**。

写入用技能脚本（从标准输入或 `--in <文件>` 读 JSON；一次可传数组）：

```powershell
cd E:\高中系统工程
$payload = @'
[
  {
    "subject": "SX",
    "kind": "wrong",
    "text": "全称量词命题的否定写成了只否定结论，忘记改量词",
    "next": "复练全称量词/存在量词否定各2题"
  }
]
'@
$payload | node 本地AGENTS\.skills\study-backfill\scripts\append-note.mjs
```

脚本会自动补 `id`、`date`、`time`、`createdAt`、`schema: study-note/v2`，去重重跑不会重复追加，并同步重写 `学习记录.md`。若用户粘贴了总览页「学习速记」导出的 JSON（`schema: workbench-study-notes/v1`）或复制出来的 Markdown 列表，先逐条映射成 `{subject, kind, text, raw, next?}` 再写入。

## 从学情页导出补录（V4.1）

`#progress` 学情页「导出 JSON」得到 `schema: workbench-progress/v2`（旧导出件 v1 仍兼容）文件后，可直接转成一条 `review` 复盘记录落盘（`subject: ALL`、`act: review`、`source: progress-export`，不编造六科明细，只保留当日任务/课表、周速记、到期复习、待补录速记与六科现有数字；自产题库已隔离，不再写练习/错题）：

```powershell
cd E:\高中系统工程
node 本地AGENTS\.skills\study-backfill\scripts\append-note.mjs --from-progress 学情导出.json
```

这一步是人为触发的手动归档，不自动运行；台账仍以用户真实补录与周报观测为主。

## v2 可选字段（全部可缺省，缺省不报错）

| 字段 | 取值 | 说明 |
| --- | --- | --- |
| `node` / `card` | 字符串 | 关联考点节或卡片；没有把握就不填，不猜 |
| `act` | `test` / `study` / `drill` / `review` | 学习动作：测/学/练/复习 |
| `result` | `right` / `wrong` / `partial` / `skip` | 本次结果；用于周报首次正确率与保持率 |
| `wrong` | `concept` / `calc` / `direction` / `careless` / `none` | `result=wrong` 时的错因；缺省落 `none` |
| `sec` | 非负整数 | 本次用时（秒） |
| `due` | `YYYY-MM-DD` | 下次复习日；`act=drill` 且答错未填时，默认次日，同一 node/card 连续错则 +3 天 |
| `plan` | `1` 或省略 | 是否属于学习计划内 |

## 周报（V4 新增）

```powershell
cd E:\高中系统工程
node 学业工作台\应用\scripts\study-report.mjs
```

默认读 `记录.jsonl`，默认同时写 `工作台账\学习记录\week-YYYYWww.md` 与 `工作台账\学习记录\study-report.json`（`schema: workbench/study-report/v1`；`--json <文件>` 可改路径），末行输出 JSON 指标：`closedLoopRate`（闭环率：本周 due 到期记录中已完成的比例）、`firstTryAccuracy`（首次正确率）、`d7Retention`（D7 保持率），附 `samples`、`subjects`（六科累计 v2）与 `weekRecords`（本周 v2 摘要）；无样本记 `null`/`n/a`，不编数。测试时可用 `--in 文件.jsonl --out 输出.md --json 输出.json --today YYYY-MM-DD --no-write`，验证后清理临时件，不污染 `工作台账\学习记录`。

### 学情页导入周报（V4.13）

在 `#progress` 学情页点「导入周报 JSON」选择 `工作台账\学习记录\study-report.json`，学情页会显示台账周报面板（三指标与样本数、六科累计分布、本周 v2 摘要）。导入数据只写入浏览器 `localStorage` 键 `sz-assets-study-report-v1`，由 `config/state-keys.json` 登记；不改台账文件。学情页的本机作答（任务/课表/复习/速记）与台账复盘分开口径，摘要里明确区分。重新跑 `study-report.mjs` 生成新周报后需在学情页再点「重导周报 JSON」。

## 规则

1. **只落台账**：普通补录不改 `学业工作台\应用\` 与 `content\`，也不跑构建；需要并进题库、卡片或任务时另由主线按正常流程处理。
2. **原文保留**：`raw` 留用户原话，`text` 可整理通顺但不改变事实、数字、错因；不补写用户没提供的内容。
3. **不猜编号**：用户只说了某道题或某个知识点但没给具体卡号/板块号时，不要生成假编号；可给 `next` 建议。
4. **一条一事**：一段话包含多个独立信息时拆成多条，同类的合并成一条。
5. **回执简短**：落盘后只回：新增几条、落在哪里、逐条的 `[日期 时间][学科][类型] 摘要`。不要复述规则或长篇解释。
6. **旧数据兼容**：`记录.jsonl` 由脚本维护；如脚本报错，把错误如实告诉用户，不手改 Markdown 掩盖。

## 与总览页「学习速记」的衔接

- 工作台总览页的「学习速记」存浏览器 `localStorage`（键 `wb-quick-notes-v1`），每条含 `{id,text,subject,kind,createdAt,done}`。
- 用户点「复制给 AI」会得到 Markdown 列表；点「导出 JSON」会得到 `workbench-study-notes/v1` 文件。
- 收到后按上面的落盘脚本转进台账，并在回执里说明已收录；不要假设自己能直接改浏览器本地存储。