# P-400-E04 内容健康度看板 v0.1 · 独立复算报告（e04-verify，只读）

- 复核对象：`学业工作台/盘点/项目体系/回执/P-400/deliverables/P-400-E04/`（`health-snapshot.json`、`内容健康度看板-v0.1.html`、`build-health-snapshot.mjs`、`口径与数据源.md`）
- 复核日：2026-12-29；复核者：子智能体 e04-verify（只读；仅写本目录 4 件）
- 复算脚本：`check-e04.mjs`（Node 内置模块，只读，`git show` 只读取基线）；本次运行 **94 PASS / 0 FAIL**（exit 0）
- 复算口径：以**当前工作区** `学业工作台/content/**` 为准（与 v0.1 快照生成时的状态一致）；基线用 `git show <commit>:学业工作台/content/...`

## 1. 十一组指标复算（12 个数值）

| # | 指标 | 口径（源字段） | 复算值 | 与 v0.1 声明 | 判定 |
| --- | --- | --- | --- | --- | --- |
| 1 | 学习 active | `admission-status.json → counts.byStatus.active`（另核 entries 逐条 32、statuses 逐条 32） | **32** | 32 | PASS |
| 2 | 学习 needs-repair | 同上 | **771** | 771 | PASS |
| 3 | 学习 quarantined | 同上 | **12** | 12 | PASS |
| 4 | 工厂 active | `batch-20261227-A.json → counts.active`（另核 items 50 条、state=active 50 条） | **50** | 50 | PASS |
| 5 | mapped | `question-map.json → counts.mapped`（另核 entries 长度 815） | **815** | 815 | PASS |
| 6 | unmapped | `question-map.json → counts.unmapped`（另核 unmapped 数组 75） | **75** | 75 | PASS |
| 7 | quiz 题库总量 | `quiz/manifest.json → counts.total`（另核 files 17 件合计 2072、bySubject 合计 2072） | **2072** | 2072 | PASS |
| 8 | cardsInBoards | `content/manifest.json → counts.cardsInBoards`（另核 board-index 43 块合计 1670、43 个板块文件 cards 合计 1670） | **1670** | 1670 | PASS |
| 9 | cardsTotal | `content/manifest.json → counts.cardsTotal`（1670 + unassigned 16 + 另册 261 = 1947） | **1947** | 1947 | PASS |
| 10 | 专题 gap quiz | `content/topics/*/*.json` dimensions/entities/exam/methods[].gap 计 `quiz` | **398**（全结构含 entities.cells 与 combos 为 **466**） | 398 / 466 | PASS |
| 11 | openSlots | `topics → openSlots[].status` | **97**（open 85 / filled 12） | 97（85/12） | PASS |
| 12 | 静默漏扫 | `quiz.total − (mapped + unmapped)` = 2072 − 890 | **1182** | 1182 | PASS |

辅助闭合：32+771+12=815 ✓；专题文件 20 个且全部 `status=active` ✓；`health-snapshot.json` 的 `current` 全部字段与复算一致（A28–A37）；`内容健康度看板-v0.1.html` 内嵌快照 JSON 与 `health-snapshot.json` 逐字段相等 ✓；`gaps.noProv/noBody/noGsrc`=122/143/113 与 `content-debt.json` 一致 ✓；`gaps.sectionLabs`=46 与 `section-labs.json → links` 长度 46 一致 ✓。
禁混算核对：工厂 50 题 id 与学习 entries 0 重叠、50 题全落在 `unmapped` 75 内 → 32 与 50 不相加成立 ✓。

## 2. 周增量双窗口（from → to / delta）

快照日 = 2026-12-29。两窗口的「学习三态」都受同一事实约束：**状态账（`admission-status.json` 及 question-map 的 `status` 字段）在提交 `a55a93d7`（2026-12-27 15:02，H1 29 题合入）才建立**，早于此的提交没有状态账。

### 2.1 自然周：2026-12-28 00:00 → 2026-12-29，任务书指定基线 `21ca94ed`（2026-12-27 13:06）

| 指标 | from | to | delta | 说明 |
| --- | --- | --- | --- | --- |
| active | **null（不可得）** | 32 | **不可算** | `21ca94ed` 无 `admission-status.json`，question-map 815 条 entries 无 `status` 字段（B10/B11） |
| needs-repair | **null（不可得）** | 771 | **不可算** | 同上 |
| quarantined | **null（不可得）** | 12 | **不可算** | 同上 |
| quiz | 2072 | 2072 | **0** | `21ca94ed` quiz/manifest 已是 2072 |
| cardsInBoards | 1670 | 1670 | **0** | `21ca94ed` manifest 已是 1670 |
| cardsTotal | 1947 | 1947 | **0** | `21ca94ed` manifest 已是 1947 |

- 回填口径（v0.1 用的 `statusUpdatedAt`）：12-25 active 3 条 / 12-27 active 29 条；needs-repair 基线 = 815−3−12 = 800 → **active 3→32（+29）、needs-repair 800→771（−29）、quarantined 12→12（0）**。这是「回填日」口径，不是 `21ca94ed` 提交里的账。
- 严格截止核对：2026-12-28 00:00 前**最后提交**实为 `658bbe24`（2026-12-27 17:22，H1 合入包），其四文件状态 = 当前（32/771/12、2072、1670、1947）→ **严格自然周六项 delta 全为 0**（B15/B16）。

### 2.2 滚动 7 天：2026-12-22 00:00 → 2026-12-29，基线 `3f23a8f9`（2026-12-21 19:37）

| 指标 | from | to | delta | 说明 |
| --- | --- | --- | --- | --- |
| active | **null（无基线账）** | 32 | **不可算** | `3f23a8f9` 下 `content/learning/` 目录不存在（B23） |
| needs-repair | **null（无基线账）** | 771 | **不可算** | 同上 |
| quarantined | **null（无基线账）** | 12 | **不可算** | 同上 |
| quiz | 1332 | 2072 | **+740** | 增量全部来自 `textbook-b`（740）；其余来源差 0（B19） |
| cardsInBoards | 1919 | 1670 | **−249** | 见 §3 分步（3f23a8f9→ab34bb61） |
| cardsTotal | 1935 | 1947 | **+12** | = cardsInBoards −249 + 另册 261 |

- `3f23a8f9` 与「12-22 00:00 前最后提交」`88526f7a` 对 manifest/quiz/board-index 三件状态相同（1919/1935/1332），结论不受影响（B24）。

### 2.3 与 v0.1 快照的关系

v0.1 `weeklyDelta` 的基线是 `9387af27`（2026-12-21 17:45，`口径与数据源.md` §2 自述）：active 3→32（+29）、needsRepair 800→771（−29）、quarantined 12→12（0）、quizTotal 1332→2072（+740）、cardsInBoards 1868→1670（**−198**）、cardsTotal 1884→1947（+63）、factoryActive 0→50（+50）——七项全部复算一致（B25–B33）。**该 −198 属 `9387af27` 基线，不属于自然周窗口**（自然周基线 `21ca94ed` 下 cardsInBoards delta=0）。

## 3. `cardsInBoards −198` 逐板块归因（`9387af27` → 当前 `board-index.json`）

基线与当前均为 43 块、板块 id 集合一致；基线合计 1868、当前合计 1670（C1–C3）。15 块变动、28 块不变（C4）：

| 板块 | 学科 | from | to | delta |
| --- | --- | --- | --- | --- |
| SX-B01 | 数学 | 71 | 63 | −8 |
| SX-B02 | 数学 | 76 | 63 | −13 |
| SX-B03 | 数学 | 20 | 0 | −20 |
| SX-B04 | 数学 | 85 | 41 | −44 |
| SX-B05 | 数学 | 42 | 0 | −42 |
| SX-B06 | 数学 | 50 | 1 | −49 |
| SX-B07 | 数学 | 57 | 0 | −57 |
| SX-B08 | 数学 | 33 | 31 | −2 |
| SX-B09 | 数学 | 26 | 1 | −25 |
| HX-B07 | 化学 | 13 | 15 | +2 |
| SW-B01 | 生物 | 120 | 141 | +21 |
| SW-B02 | 生物 | 36 | 37 | +1 |
| SW-B04 | 生物 | 83 | 85 | +2 |
| SW-B07 | 生物 | 33 | 34 | +1 |
| WL-B01 | 物理 | 154 | 189 | +35 |
| **合计（15 块）** | | **1868** | **1670** | **−198** |

### 3.1 正负分组（C5–C12）

| 分组 | 板块 | from → to | delta |
| --- | --- | --- | --- |
| 负向 | 数学 SX（9 块） | 460 → 200 | **−260** |
| 正向 | 物理 WL（WL-B01，1 块） | 529 → 564 | **+35** |
| 正向 | 生物 SW（4 块） | 419 → 444 | **+25** |
| 正向 | 化学 HX（HX-B07，1 块） | 339 → 341 | **+2** |
| 不变 | 语文 YW 46→46、英语 YY 75→75 | — | 0 |

正向合计 **+62（6 块）** + 负向 **−260（9 块）** = **−198** ✓。

### 3.2 按提交分步（C13–C18）

| 步 | 提交（日期） | 变动板块 | 净 delta |
| --- | --- | --- | --- |
| 步 1 | `9387af27` → `3f23a8f9`（2026-12-21 19:37，M5D154 课堂知识包转内容） | SW-B01 120→138（+18）、WL-B01 154→187（+33） | **+51** |
| 步 2 | `3f23a8f9` → `ab34bb61`（2026-12-22 07:48，M5D163 数学卡片范围另册归档） | SX 9 块 −260；HX-B07 +2、SW-B01 +3、SW-B02 +1、SW-B04 +2、SW-B07 +1、WL-B01 +2（+11） | **−249** |
| 步 3 | `ab34bb61` → 当前 | 无（`21ca94ed`/`658bbe24`/当前 board-index 完全相同） | **0** |
| 合计 | | | **−198** |

### 3.3 另册核对（C19–C22）

- `content/knowledge/out-of-scope/SX.json`：count 261、cards 261、byBoard 合计 261（SX-B01 8、B02 14、B03 20、B04 44、B05 42、B06 49、B07 57、B08 2、B09 25）。
- SX 板块净减 260 与归档 261 差 1：**SX-B02 归档 14 卡、板块净减 13**（SX 同期新增 1 卡）；步 2 新增入板块 12 卡 = HX 2 + SW 7 + WL 2 + SX 1。
- 总账闭合：1868 + 63（新卡：步 1 的 51 + 步 2 的 12，与 cardsTotal 1884→1947 一致）− 261（归档）= **1670** ✓。

## 4. 发现与不一致（不影响上述数值成立，但需总编/主线裁定口径）

1. **基线提交命名不精确**：任务书「2026-12-28 00:00 前最后提交 21ca94ed」不成立——实际最后提交是 `658bbe24`（12-27 17:22）。`21ca94ed` 是 12-28 00:00 前最后触及 `manifest.json`/`quiz/manifest.json` 的提交（对 cards/quiz 三项与 `658bbe24` 等价）。对学习三态不等价：状态账在 `a55a93d7`（12-27 15:02）才建立，`658bbe24` 已是 32/771/12。→ 自然周学习三态**严格口径 delta=0**；只有回填口径得 +29/−29/0。看板若标「自然周 +29」需注明是 statusUpdatedAt 回填口径。
2. **滚动 7 天学习三态无基线**：`3f23a8f9`（及 `88526f7a`）下 `content/learning/` 不存在，active/needs-repair/quarantined 的 from 不可算，不得填 0 或借用回填值。
3. **−198 属 `9387af27` 基线**（v0.1 `weeklyDelta`），不是自然周增量；口径与数据源 §2 已写「基线 9387af27」，与看板周增量块一致，仅任务书窗口命名需对齐。
4. **工作区有未提交改动（非本轮所改）**：`git status` 显示 `学业工作台/content/` 下 23 个文件 M + 1 个未跟踪（topics 9、boards 6、methods/registry、quiz banks 2 等）。**HEAD（b51f16a5）下 topics gap=388/456、openSlots=94（94/0）；工作区 = 398/466、97（85/12）**——v0.1 快照与本次复算均等于**工作区**口径。工作区改动提交后，看板数不变；若回退到 HEAD 则 gap/openSlots 会变。
5. **生成脚本两处硬编码**：`build-health-snapshot.mjs` 的 `gaps.sectionLabs: 46`（与 `section-labs.json → links` 长度 46 恰一致）与 `factory.withoutSecId: batch.counts.active` 不是派生值，数据一变会失真。
6. **HEAD 下板块文件与 manifest 不一致（工作区已修）**：HEAD 的 6 个板块文件 cards 合计使 43 块合计 1659，而 manifest/board-index 为 1670；工作区已补齐为 1670（与 board-index 一致）。不影响本次复算（复算=工作区）。
7. 卡片多套口径：`content-debt.json → totals.cards`=1901（visible 1871/hidden 30）≠ manifest 1670/1947；看板只显示 manifest 口径，与 `口径与数据源.md` §3 声明一致。

## 5. 复跑验收

```bash
node "学业工作台/盘点/项目体系/回执/P-400/subagents/e04-verify/check-e04.mjs"
```
- 末行 `94 PASS / 0 FAIL`，exit 0；另有 3 条 WARN（§4-4、§4-5、§4-6），不计入 PASS/FAIL。
- 证据缺口：无（被引用数字均来自本轮实际读取与脚本复算；基线值来自 `git show`）。
