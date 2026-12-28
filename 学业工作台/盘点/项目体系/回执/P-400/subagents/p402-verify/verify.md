# P-402 首棒成果独立复核（p402-verify）

- 日期：2026-12-28 ｜ 性质：只读复核（子智能体回报，主对话代写入；子智能体预算耗尽前已完成全部复算）
- 复核对象：`回执/P-400/deliverables/P-402/六科内容包缺口清单.md`、`P-210接口与准入边界.md`
- 结论：**可验收**；核心数字全部对得上，无改变结论的硬伤；发现 1 处内部笔误、3 处口径未注明、1 处日期表述偏窄。

## 一、独立复算（全量 PASS）

| 核对项 | 首棒说法 | 独立复算 | 判定 | 证据 |
|---|---|---|---|---|
| map.json counts | 6/35/158/947 | 6 科、35 章、158 节、947 节点 | PASS | `content/knowledge/map.json.counts` + 逐科求和 |
| 各科 章/节/节点/空节点节 | SX 6/25/205/0；WL 4/19/39/11；HX 4/11/81/0；SW 6/19/33/11；YW 9/43/319/0；YY 6/41/270/0 | 完全一致 | PASS | `map.json.subjects[]` |
| 空节点节名单 | WL 11 节、SW 11 节 | 逐项一致 | PASS | `map.json` sections[].nodes=[] |
| question-map counts | mapped 815（active 32 / needs-repair 771 / quarantined 12）、unmapped 75 | 815 / 32 / 771 / 12；unmapped 75（SW 26、HX 19、SX 16、WL 14） | PASS | `content/learning/question-map.json.counts` |
| entries 分科/分源 | SX 672（textbook-b 555、textbook 102、guide 12、gk2026-hb 3）；WL 63；HX 72；SW 8；YW/YY 0 | 一致；active 仅 SX-4-4(29)/SX-3-2(1)/SX-4-2(1)/SX-5-4(1)；quarantined SX-4-1(5)/SX-4-2(7) | PASS | `question-map.entries[]` |
| 挂题覆盖 | SX 24/25、WL 18/19、HX 9/11、SW 3/19 | 一致；零挂题节：SX-6-1、WL-4-6、HX-3-2、HX-4-3 | PASS | `counts.bySection` |
| 漏扫 warnings | 67/22/1/201/230/275/201/185，合计 1182 | 逐项一致；2072 − (815+75) = 1182 交叉验证；两处 warnings 同文 | PASS | `content/manifest.json.warnings[0]`、`validate-content.json.warnings[0]` |
| types.json | 58 节；SX 25/77、WL 19/53、HX 11/34、SW 3/9、YW 0、YY 0；itemOverrides 54、nodeCardOverrides 25 | 完全一致（总题型 173） | PASS | `content/learning/types.json` |
| node-card counts | 327/231/96 | 327/231/96；SX 205/180/25、WL 39/12/27、HX 81/37/44、SW 2/2/0；无 YW/YY 节 | PASS | `content/learning/node-card.json` |
| 专题 quiz gap | 合计 398（YW 104/SX 86/YY 75/WL 26/HX 63/SW 44） | 按 dimensions+entities+exam+methods 的 gap 中 quiz 计数完全复现；全结构含 combos/cells 为 466 | PASS（口径见下） | `content/topics/*/*.json` |
| openSlots | 97（open 85 / filled 12）；YW 30(29/1)、SX 20(18/2)、YY 19(19/0)、WL 4(2/2)、HX 15(12/3)、SW 9(5/4) | 完全一致 | PASS | `topics/*/*.json → openSlots[].status` |
| 专题规模 | 20 个 active、schemaVersion 2；dims 108；refs.quiz 全空 | 一致；refs.quiz 全结构 0 条 | PASS | 同上 |
| board-chapters | 10 条边、HX 3/SW 2/SX 4/WL 1、无 YW/YY | 10 个板块条目一致（23 条 board→chapter 对：HX 7、SW 6、SX 6、WL 4）；无语文/英语 | PASS（口径见下） | `content/indexes/board-chapters.json` |
| board-index / 卡数 | 43 板 1670 卡；YW 6/46、SX 9/200、YY 8/75、WL 6/564、HX 7/341、SW 7/444 | 完全一致 | PASS | `content/indexes/board-index.json` + `manifest.json.counts.cardsInBoards` |
| section-labs / labs.js | 46 条（WL 8/HX 23/SW 15）；labs.js 必修一 46、全量 103（WL 24/HX 40/SW 39） | 一致；挂接节 WL 8/HX 9/SW 12 | PASS | `content/learning/section-labs.json`、`应用/data/labs.js` |
| 题库分科 | YW 23、SX 1074、YY 268、WL 307、HX 366、SW 34（总 2072） | 一致 | PASS | `content/quiz/manifest.json` + `quiz/banks/*` |
| content-debt totals | cards 1901、noProv 122（language 121、other 1）、noBody 143、noGsrc 113、FRAG 71/OCR 35/LONG 3/FIXED 7 | 完全一致；noProv 46 语文 + 75 英语 + 1 物理 = 122 | PASS | `content/reports/content-debt.json.totals/bySubject` |
| 版本口径 | manifest 2026-12-21T23:58:14.245Z / m4-indexed / errors 0 / warnings 1；quiz manifest 1.0.0；数据 V5.1.4、r68-V5.1.4-20261202 | 一致 | PASS | `manifest.json`、`quiz/manifest.json` |
| 工厂批次与隔离 | 批次 50 题 active（SX 16/HX 19/WL 14/SW 1）、0 条 secId；隔离 1123 题 + 99 项 | 一致；50/50 在 unmapped、0/50 在 entries | PASS | `content-factory/batch-20261227-A.json`、`quarantine/quiz/summary.json` |
| exam 事实层 | format 27、contrast 396、tables 68 | 一致 | PASS | `content/exam/*.json` |
| 方法 registry | HX 15/SX 12/WL 19/YY 10/YW 11/SW 15 | 一致 | PASS | `content/methods/registry.json` |
| content/textbook 存在性 | 不存在 | 不存在；README:49 与 `应用/docs/目录总账.md:18` 列有；无 `*.mjs` 按路径读取 | PASS | 目录检查 + grep |
| P-210 文档关键数字 | 43 板 1670 卡；815/75；46 条；20 专题；27/396/68；WL-3-4 7 题全 needs-repair；SX-4-4 38（29/7）；SW 16/19 节无题型；1182；两本账 32 vs 50 | 全部一致；`evidenceMode` 在 learning-evidence.json 0 命中；`状态/P-210.json.nextAction` 与 Q9 一致 | PASS | 同各源 |

## 二、发现的不一致（首棒值 → 实测值）

1. **SW-3 内部笔误**：`51 张卡无正文（noBody 52）` → 实测 `bySubject.生物.noBody = 52`；应改为 52。
2. **gap quiz 398 口径未注明**：398 只等于 `dimensions+entities+exam+methods` 的 gap 中 quiz 计数；`combos[].gap` 另有 43 条、`entities[].cells[].gap` 另有 25 条，全量 gap quiz = 466。建议注「按 dimensions/entities/exam/methods 计 398；含 combos 与 cells 共 466」。
3. **refs.cards 口径未注明**：YW 54/SX 107/YY 41/WL 19/HX 78/SW 46 仅为 `dimensions[].refs.cards`；全结构 refs.cards 为 YW 396、SX 670、YY 285、WL 187、HX 508、SW 300（合计 2346）。
4. **board-chapters「10 条边」**：实为 10 个板块条目 / 23 条 board→chapter 对。
5. **admission-status.json 日期**：首棒写 2026-12-25 → 文件级 `statusUpdatedAt = 2026-12-27`（逐题 `statusUpdatedAt = 2026-12-25`）。建议写「文件级 12-27，逐题 12-25」。

## 三、收口的待核项（5 项全部可只读收口）

| 待核项 | 收口结论 | 证据 |
|---|---|---|
| `content/textbook/` 是否废弃 | 目录不存在；无构建脚本按路径读取（grep 全 `*.mjs/*.js` 仅命中文档 `content/README.md:49`、`应用/docs/目录总账.md:18`）。判为文档残留，是否删两处文档行由主线定 | 目录检查 + grep |
| 语文必背 60 篇与节挂接 | `curriculum-policy.json` 存在；`chineseRecitation.required` 共 60 篇，必修上 16 篇全部 1:1 命中 YW 节；`recitationSection` 19 篇中 4 篇在必修上（YW-9-1..4）；`schoolExtra` 沁园春·长沙→YW-1-1（不计入必背）。policy 条目只有 title/kind/volume，无 sectionId，挂接须按篇名派生 | `curriculum-policy.json.chineseRecitation`、`map.json` |
| 英语 noProv 单科值 | **75**（`bySubject.英语.noProv = 75`；121 = 46 + 75；122 = 46 + 75 + 物理 1） | `content-debt.json.bySubject.英语` |
| SX-B03/05/06/07/09 是否空板 | B03 0 卡、B05 0 卡、B07 0 卡 = 空板；B06 1 卡、B09 1 卡 = 非空；`board-index.json` count 同为 0/0/1/0/1 | `content/knowledge/boards/SX-B0*.json`、`board-index.json` |
| content-debt 是否覆盖 12-27 工厂批次 | **未覆盖**：`generated = 2026-12-07T09:20:23.18Z`，source 为 `content/knowledge/quiz.json + content/knowledge/cards`，全文无 `content-factory`/批次 id | `content-debt.json` |

附：数学建模 SX-6-1 是否单列节属口径决定，数据侧为 map 1 节 8 节点、types 3 题型、question-map 0 题，本轮不代裁。

## 四、建议主对话动作

- 直接采用两份首棒交付物；合入时顺手改：SW-3 的 51→52；gap quiz 398 加注全量 466；refs.cards 加注「dimensions 口径」；board-chapters 注明「10 板块/23 对」；admission-status 日期改为 12-27（逐题 12-25）。
- 五条待核项可在 §8 表中改为「已收口（见 p402-verify）」。
