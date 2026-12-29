# summary · e04-verify（P-400-E04 内容健康度看板 v0.1 独立复算）

## 结论
**11 组指标（12 个数值）全部复算一致；`cardsInBoards −198` 逐板块归因闭合（15 块变动、正 +62 / 负 −260）；`check-e04.mjs` 末行 `94 PASS / 0 FAIL`（exit 0）。**
周增量双窗口：自然周 `quiz/cardsInBoards/cardsTotal` 三项 delta=0，学习三态在 `21ca94ed` 无状态账（不可算；回填口径 3→32 +29、800→771 −29、12→12 0）；滚动 7 天 `quiz 1332→2072 +740`、`cardsInBoards 1919→1670 −249`、`cardsTotal 1935→1947 +12`，学习三态无基线账（`3f23a8f9` 无 `content/learning/`）。

## 11 指标复算（工作区口径）
| 指标 | 复算 | 声明 |
| --- | --- | --- |
| 学习 active / needs-repair / quarantined | 32 / 771 / 12 | 一致 |
| 工厂 active | 50 | 一致 |
| mapped / unmapped | 815 / 75 | 一致 |
| quiz | 2072 | 一致 |
| cardsInBoards / cardsTotal | 1670 / 1947 | 一致 |
| topics gap（全结构） | 398（466） | 一致 |
| openSlots | 97（85 open / 12 filled） | 一致 |
| 静默漏扫 2072−890 | 1182 | 一致 |

## 双窗口周增量
| 指标 | 自然周（基线 21ca94ed） | 滚动 7 天（基线 3f23a8f9） |
| --- | --- | --- |
| active | from=null → 32（回填 3→32，+29） | from=null → 32 |
| needs-repair | from=null → 771（回填 800→771，−29） | from=null → 771 |
| quarantined | from=null → 12（回填 12→12，0） | from=null → 12 |
| quiz | 2072→2072，**0** | 1332→2072，**+740**（textbook-b） |
| cardsInBoards | 1670→1670，**0** | 1919→1670，**−249** |
| cardsTotal | 1947→1947，**0** | 1935→1947，**+12** |

## −198 归因（9387af27 → 当前）
- 负向：**SX −260**（9 块：B01 −8、B02 −13、B03 −20、B04 −44、B05 −42、B06 −49、B07 −57、B08 −2、B09 −25）
- 正向：**WL +35**（WL-B01）、**SW +25**（B01 +21、B02 +1、B04 +2、B07 +1）、**HX +2**（HX-B07）→ +62
- 分步：`9387af27→3f23a8f9` +51（SW-B01 +18、WL-B01 +33）；`3f23a8f9→ab34bb61` −249（SX −260 归档 + 新卡 +11）；`ab34bb61→当前` 0
- 闭合：1868 + 63（新卡）− 261（`out-of-scope/SX.json` 归档）= 1670；SX 净减 260 与归档 261 差 1 = SX-B02 归档 14/净减 13（同期新增 1 卡）

## 需裁定的不一致（详见 verify.md §4）
1. 「12-28 00:00 前最后提交」实为 `658bbe24`（非 `21ca94ed`）：严格自然周六项 delta 全 0；`21ca94ed` 下学习三态无状态账（状态账在 `a55a93d7` 12-27 15:02 才建）。
2. 滚动 7 天基线 `3f23a8f9` 下无 `content/learning/`，学习三态 from 不可算，不得填 0。
3. −198 属 `9387af27` 基线（v0.1 `weeklyDelta`），不属自然周。
4. 工作区 `content/` 有未提交改动（非本轮所改）：HEAD 下 gap=388/456、openSlots=94/0；工作区=398/466、85/12（= v0.1 快照）。
5. `build-health-snapshot.mjs` 两处硬编码：`sectionLabs: 46`、`withoutSecId: batch.counts.active`。
6. HEAD 下板块文件合计 1659 与 manifest 1670 不一致（工作区已补齐）。
