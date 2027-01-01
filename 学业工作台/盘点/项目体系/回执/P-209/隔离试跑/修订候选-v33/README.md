# 修订候选 v33 · v32 抽检遗留叶小补丁 + 复合卡结构裁定（候选层）

> 第 63 棒（之二）产物。**正式三源零改**，本目录只是候选层；能否回写正式源待用户裁定（见回执「决策简报」）。

## 范围

- `任务范围.json`（32 卡）：
  - **抽检遗留 16 条**（`回写-v32/抽检-遗留疑问-16.json` 的「有疑问」16 条）→ 16 张卡 + 2 张派生卡（MD-YW-10 ← D41、P206-EXAM-0678 ← D43）；
  - **积压 C 桶·同义卡** P206-EXAM-0276；
  - **积压 C 桶·复合卡 13 张**：CP-SW-01/02/04/06/09/11/12/14（生物）、CP-YW-01—05（语文）。
- 派工口：数学真题审定（2 卡）、物理全层审定（5 卡）、化学全层审定（16 卡：遗留 8 + CP-SW 8）、语文全层审定（9 卡：遗留 4 + CP-YW 5）。

## 目录

| 文件 | 作用 |
| --- | --- |
| `口径-修订规则-v1.md` | 派工口径：schema、before 必须取当前正式源、遗留叶修法、复合卡两条路线裁定规则 |
| `任务范围.json` | 32 卡派工表（卡号/owner/fromBatch/issues/抽检 note/台账 fix） |
| `edits/<owner>.json` | 4 个审定口交付：`edits`（字段级 before→after）+ `pending`（转单）+ `notes`（联动/待裁） |
| `build.mjs` | 候选构建：源哈希钉死、before 逐字比对、台账 verdict/fromBatch/issues 校验、scope 全覆盖、差异=申报、problems=0 |
| `verify.mjs` | 校验：重复构建哈希稳定、源零改、before/after 与源/候选一致、报告与 counts 一致 |
| `data/judgment-candidate.json` 等 | 候选三源（1 空格缩进，与 v32 candidate 同写法，故字节数与正式源不可直接比） |
| `data/changes.json` + `.sha256` | 变更台账（76 条 changes + 13 pending + 4 口 files + problems） |
| `修订报告.md` | 人读版逐条 before→after 报告 |
| `回滚点.json` | 候选阶段回滚点 + 基线三源哈希 + 回退方法 |
| `evidence/` | 构建/校验日志、v2-split 门禁复跑日志、v19/物理 verify 日志 |
| `review/复核-*.json` | 4 口交叉复核结论 |

## 当前结果（2027-01-01）

- `node build.mjs` → `REVISION_V33_BUILD_OK edits=78 cards=19 pending=13 covered=32/32 uncovered=0 problems=0`
- `node verify.mjs` → `REVISION_V33_VERIFY_PASS edits=78 cards=19 pending=13 covered=32/32 diffs=78 sourcesUnchanged=3/3`
- 交叉复核：`review/_汇总.json`（4 口互换复核：通过 76 / 有疑问 15 / 错误 2；错误 2 条 = YW-10/MD-YW-10 未编辑的 pitfalls[0] 自相矛盾，已由主窗补录 2 条 edits 当场回修，见 `append-review-fixes.mjs`）。
