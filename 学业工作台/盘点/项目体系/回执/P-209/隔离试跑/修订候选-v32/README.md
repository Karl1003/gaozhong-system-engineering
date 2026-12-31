# 修订候选 v32 · 判断卡/模型卡硬伤修订候选（一等数据）

> 输入：`../审定-v1/审定台账.json` 的「需修改」条目 + 4 个审定口的编辑条目 `edits/<owner>.json`。
> 输出：三份候选数据（源数据零改）+ `data/changes.json` 修订台账 + `修订报告.md`。
> 定位：**候选**（隔离试跑层），未回写正式源；正式回写待用户裁定。

## 源基线说明（重要）

- 审定-v1 开审时的三源基线：v19 `75b7389d…57783`、物理判断卡 `15769ed8…919f2`、v26 `2b254237…48b9`。
- 2026-12-31 21:09—21:13 并行窗把正式源升级：v19 升 **v2.1.1**（`049e13db…66ca9`，并入 v31 优先队列 13 张 keyStep + 18 张绝对化改写，物理 4 题型卡/7 复合卡同源于物理判断卡 v1.0.1，四层 1055 张）；物理判断卡升 **v1.0.1**（`ec88d65e…30b245`）；v26 未变。
- 本候选在 **v2.1.1 / v1.0.1 / v26** 基线上构建（源数据零改）：`changes.json.baseSources` 记实际基线哈希，`verify.mjs` 钉住该基线并输出 `sourceDrift=judgment:75b7389d→049e13db,physics:15769ed8→ec88d65e` 提示；`before` 全部按现源逐字读，源已等于 after 的条目自动跳过（不重复计数）。

## 目录

| 路径 | 说明 |
| --- | --- |
| `口径-修订规则-v1.md` | 编辑条目口径（schema `p209/audit-edit/v1`、path 写法、before/after 规矩、pending 规矩） |
| `build.mjs` | 读三源 + `edits/*.json` → 应用 → 深比对 → 写候选数据 / `changes.json` / `修订报告.md` |
| `verify.mjs` | 验收：源哈希钉死、两次构建哈希一致、源↔候选深差异 == changes 申报、台账 cross-check、pending 未被改 |
| `edits/<owner>.json` | 4 个审定口（数学真题审定 / 物理全层审定 / 化学全层审定 / 语文全层审定）的编辑条目与待核 |
| `data/*-candidate.json` | 候选数据副本（judgment=v19 判断逻辑库、physics=物理 15 题判断卡、models=v26 统一模型层） |
| `data/changes.json` | 修订台账（schema `p209/revision-candidate/v1`）：changes[]、pending[]、uncoveredCards[]、problems[]、summary |
| `data/changes.sha256` | `changes.json` 摘要 |
| `修订报告.md` | 人读版：分口统计、按问题码统计、逐条清单、待核清单、未覆盖清单、构建问题 |

## 怎么跑

```
cd 隔离试跑/修订候选-v32
node build.mjs     # REVISION_BUILD_OK edits=… cards=… pending=… covered=…/216 uncovered=… problems=…
node verify.mjs    # REVISION_VERIFY_PASS …（失败 exit 1，逐条列错）
```

## 规矩

- 源数据只读；`before` 必须与源逐字相同（类型一致）；`after` 是完整字段值；同一卡同一 `path` 只许一条（冲突即 problems）。
- 只改台账 `verdict=需修改` 的卡；`fromBatch` 必须与台账 `ai.batchId` 一致；`issues` ⊆ 台账 issues。
- 缺原卷/原图、需人工裁定、改法不唯一的 → `pending`（不改数据、不臆改）；`content/quiz/banks/` 题库本身的错不属候选范围，写 pending 并注明「属 content 题库，另单」。
- 构建是确定性的（排序固定、无时间戳），重复构建哈希一致。
