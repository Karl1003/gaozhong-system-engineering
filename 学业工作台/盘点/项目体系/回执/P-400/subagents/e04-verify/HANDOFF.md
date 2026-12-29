# HANDOFF · e04-verify（P-400-E04 内容健康度看板 v0.1 独立复算 + cardsInBoards −198 归因）

## 交付物（仅这 4 个，均在 `学业工作台/盘点/项目体系/回执/P-400/subagents/e04-verify/`）
| 文件 | 用途 |
| --- | --- |
| `verify.md` | 复算报告全文（11 指标表、双窗口表、−198 逐板块表与分组、发现清单） |
| `summary.md` | 一页摘要 |
| `HANDOFF.md` | 本交接单 |
| `check-e04.mjs` | Node 内置模块只读复算脚本（`git show` 只读取基线），可随时重跑 |

## 复核结论
- **通过（一致）**：11 指标（12 值）全部一致；双窗口按可得分母复算；−198 逐板块闭合。
- 复算值：学习 32/771/12、工厂 50、mapped/unmapped 815/75、quiz 2072、cardsInBoards/cardsTotal 1670/1947、topics gap 398（466）、openSlots 97（85/12）、静默漏扫 1182。
- −198：SX −260（9 块）、WL +35、SW +25、HX +2（正向 +62）；分步 51 + (−249) + 0；归档 261 + 新卡 63 闭合。
- 双窗口：自然周（21ca94ed）quiz/cards 三项 delta=0，学习三态无状态账；滚动 7 天（3f23a8f9）quiz +740、cardsInBoards −249、cardsTotal +12，学习三态无基线账。

## 不一致 / 需裁定（6 项，详见 verify.md §4）
1. 「12-28 00:00 前最后提交」实为 `658bbe24`（12-27 17:22），非 `21ca94ed`；严格自然周六项 delta 全 0；`21ca94ed` 无状态账（`a55a93d7` 12-27 15:02 才建），学习三态 only 回填口径可得 +29/−29/0。
2. 滚动 7 天 `3f23a8f9` 下 `content/learning/` 不存在 → 学习三态 from=null，不可算。
3. −198 属 `9387af27` 基线（v0.1 weeklyDelta），不属自然周。
4. 工作区 `content/` 有未提交改动（23 M + 1 未跟踪，非本轮所改）：HEAD gap=388/456、openSlots=94/0；工作区 398/466、85/12（= v0.1 快照）。
5. `build-health-snapshot.mjs` 硬编码 `sectionLabs: 46`、`withoutSecId: batch.counts.active`。
6. HEAD 板块文件合计 1659 ≠ manifest 1670（工作区已补齐为 1670）。

## 复跑验收命令（只读，任意目录可运行）
```bash
node "学业工作台/盘点/项目体系/回执/P-400/subagents/e04-verify/check-e04.mjs"
```
- 末行固定 `N PASS / M FAIL`；M>0 退出码 1。
- 本次运行：**`94 PASS / 0 FAIL`**（exit 0），另有 3 条 WARN（工作区未提交改动、sectionLabs 硬编码、HEAD 与工作区 topics 不一致）。

## 边界与未做
- 未改任何 content / 应用 / 法 / 状态 / 总表；未写 P-400 deliverables；只写本目录 4 件；git 仅 `git show` 与 `git status`（只读）。
- 未重跑 `build-health-snapshot.mjs`（它会写 deliverables，超权限）；改为读其源码核对口径 + 独立复算。
- 未对「回填口径 vs 严格基线」做终判（归总编/用户）；未做 HTML 渲染/浏览器验收（只核内嵌 JSON 与快照相等）。
- 证据缺口：无。所有数字均来自本轮读取与脚本复算。
