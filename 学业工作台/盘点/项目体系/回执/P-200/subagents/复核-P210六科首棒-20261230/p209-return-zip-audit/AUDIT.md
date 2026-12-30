# P-209 v5.2 回件包自洽性只读审计

- 审计日期：2026-12-30
- 审计对象：`E:\高中系统工程\项目空间\00-总装\外援任务\20261230-第二批\KimiK3.1Pro-P209-v5.2\回件\`
- 审计范围：仅只读核对 ① 回件 `v2-split` 工作目录与 `P209-v5.2-拆分工程.zip` 逐文件 SHA-256；② `交付说明.md` 声明与实际目录、`report.json`、`quality-review-v52.json`、`index.html` 的一致性；并与只读正式 v5.1 基线做文件级 diff。
- 写入边界：只在 `回执\P-200\subagents\复核-P210六科首棒-20261230\p209-return-zip-audit\` 写 `AUDIT.md`、`audit.json`、`audit-return.mjs`；未改回件、未改正式 v2-split、未写 `应用/`、未运行会产生产物的 build/check。
- 备注：当前回件 `v2-split` 下无 `隔离验收` 子目录（递归检查回件目录无同名或含“验收/隔离”目录）；本审计未混入任何隔离验收临时副本。

## 1. 审计结论（一句话）

**zip 与目录完全一致：46/46 个文件逐字节 SHA-256 相同，无坏条目、无缺漏、无多余、无重复。** `交付说明.md` 的文件级声明、版本声明、三份产物哈希、`report.json` 与 `quality-review-v52.json` 的统计与编号均核实一致；发现 **1 条表述口径警告**（`twelfthBatch` 与 `factReview` 字段落点写在同一句，易误读），无阻断性错误。构建/浏览器自测/隔离干净重建等“实跑结果”本轮未复跑（只读审计边界），需以隔离实跑为准。

## 2. 对象与哈希

| 对象 | 大小 | SHA-256 |
| --- | ---: | --- |
| `回件\P209-v5.2-拆分工程.zip` | 1,291,831 B | `b34e6057a0903f072108dc2099c2a9f818530a7412d1814e1ee612da1f27ef4a` |
| `回件\交付说明.md` | 26,323 B | `21618491f89a580b310bc453102da228f1a7b4f0c2dc6cd8bccbee1400615e75` |
| 回件 `v2-split` 目录（46 文件，树哈希） | — | `1cee6e5fc9cf7598e9ced058a4a26fbc4c08972ee7782107dbf33485a77319bb` |
| 正式 `v2-split` 基线（45 文件，v5.1，树哈希） | — | `a4b9db76cb621a3721036bab75062ff6b5f1d3acaa37b81fd93b98fc0b1f9623` |
| 回件 `index.html` | 11,648,100 B | `f8547d7c83f675a21efcbfcd21d192bf7798c929a2aa9c57a8758c1b6097c684` |
| 回件 `report.json` | 11,107 B | `a65b54be920c788b36f01f74b4b8fd75c87fb10bf8bc56c7fd8685d262127980` |
| 回件 `quality-review-v52.json` | 330,491 B | `74971ff0ea80b4f351ae7350bce744fe33f6451ebe6569fe0df8a2e1510b7ab9` |
| 回件 `quality-review-v48.json`（历史快照） | 318,388 B | `21b9577a3e2aece5aaff98e203ccfe3fd5fd868f8fccbe103941b4a24931efbe`（与正式 v5.1 基线同哈希） |

## 3. zip 与目录比对（逐文件）

- zip 条目 46 个，全部为文件条目（无目录条目、无重复名）；CRC 校验与 inflate 解压全部通过，`badEntries=[]`。
- 路径与大小写规范化为 `/` 后：zip 有而目录无 `[]`；目录有而 zip 无 `[]`；内容/大小不一致 `[]`；**逐文件 SHA-256 相同 46/46**。
- zip 路径无 `node_modules`、`验证临时`、`.git`、`.log/.tmp/.bak` 等可疑条目；无 `check-p209-prototype.mjs` / `round-gate.mjs`（与“主仓守卫未在本包”的声明一致）。
- zip 根即 `v2-split/` 内容（根下有 `build-preview-v2.mjs`，无外层目录前缀），与交付说明第 13 行一致。

## 4. 与正式 v5.1 基线的文件级对比

实际差异与 `交付说明.md` 第 5 节声明核对结果：**25 改、1 增、0 删、20 未变，合计 46 文件**——与声明完全一致。

- 新增（1）：`quality-review-v52.json`（实为 330,491 B）。
- 未改（20）：包含声明中“未改的关键文件”全部 5 个：`build-preview-v2.mjs`、`essence.mjs`、`quality-review-v48.json`、`源码/编排.mjs`、`源码/浏览器/组合.mjs`；其余 15 个未列出的源码/文件夹具也均与基线同哈希。
- 修改（25）：`check-preview-v2.mjs`、`curation.mjs`、`quality-review.mjs`、`index.html`、`report.json`、`拆分映射表.md`、`验证日志.md`、`skill/p209-split-maintain/SKILL.md`、`workflow.md`、`pitfalls.md`、`scripts/重建并校验.mjs`、`源码/报告/内部检查.mjs`、`写出.mjs`、`报告.mjs`、`源码/样式/页面.mjs`、`源码/模板/作战台.mjs`、`页头.mjs`、`源码/浏览器/分区事件.mjs`、`回炉.mjs`、`备份.mjs`、`备份事件.mjs`、`学习操作.mjs`、`自测.mjs`、`讲弹层.mjs`、`运行时.mjs`。与交付说明第 5.1 节清单逐一比对无缺无多。
- 正式基线现状：正式 `v2-split` 仍为 v5.1（45 文件，`report.json` version=`v5.1`，`index.html` 哈希 `4ebb62bf…e9cb5`），与交付说明“未触碰正式目录”的声明状态一致（历史动作本身不可由当前快照证明）。

## 5. 交付说明声明逐项核对

### 5.1 一致项（有实际文件/report/quality-review 证据）

| 声明 | 实际核对 | 结论 |
| --- | --- | --- |
| zip 1,291,831 B / 46 文件 | 1,291,831 B / 46 条目（46 文件） | 一致 |
| 版本 report `v5.2`、schema `p209-exam-fusion/v5.2` | report 实际 `version=v5.2`、`schema=p209-exam-fusion/v5.2`；`index.html` 有 `<meta name="p209-version" content="p209-exam-fusion/v5.2">`、title 含 v5.2；无 `p209-exam-fusion/v5.1` | 一致 |
| HTML 版本/页头/tag/审校口径 | index 含 eyebrow `v5.2`、tag `v5.2 · …审校 264`、页脚 v5.2 与第十二批说明；内置备份 `version:'5.2'` 出现 1 次 | 一致 |
| 内部检查 47/47；4 项新增 v5.2 | 静态解析 `源码/报告/内部检查.mjs` 的 `checks` 对象：47 个键；新增 `v52FutureClick`、`v52BoardKeyboard`、`v52BackupOption`、`v52QualityReview` 4 项；`qualityReview264` 在、`qualityReview244` 不在 | 一致（静态；未实际执行 build） |
| 公开检查 44 项、新增 5 项静态检查 | `check-preview-v2.mjs` 含 5 条 v5.2 静态 PASS 标签（未来预告直达回炉/薄弱板块键盘/备份筛选可选/质量事实审校 244→264/维护 Skill 与一键门禁同步）；`自测.mjs` 含 `future-click`、`board-keyboard`、`backup-view-option` 三段；实际 44 项 PASS 需实跑确认 | 静态证据一致；实跑未复验 |
| 三份产物字节/SHA | `index.html` 11,648,100 / `f8547d…c684`；`report.json` 11,107 / `a65b54…7980`；`quality-review-v52.json` 330,491 / `74971f…7ab9`，与交付说明 §6.4 一致；`report.bytes/sha256` 与 index 实际一致 | 一致 |
| A 未来预告点击 | report `review.futureClickable=true`、`futureModeRule=提前自测按今天重排，不覆盖原排期字段；只写 clearedLog 一处`；index 中 `data-ov-rev-future` 9 处、`提前练` 2 处、`reviewMode` 25 处 | 一致（静态） |
| B 薄弱板块键盘工具条/36 组 | report `boardPanorama.keyboard='toolbar-roving+scroll-region'`、`focusReturn='按 data-ov-board-subj 回焦当前项'`、`allGroups=36`；index 中 `p2-ov-boardsubj` 10 处、`data-ov-board-subj` 21 处、`p2-ov-boards` 53 处 | 一致（静态） |
| C 备份可选筛选视图 | report `filterMemory.backup.includeViewOption=true`、`defaultIncludeView=true`、`noViewBehavior` 含“整个 view 键不出现/旧备份兼容”；index 中 `p2-bk-withview` 4 处、`不含筛选条件` 2 处、`含筛选条件` 4 处、`buildBackup(opts)` 1 处 | 一致（静态） |
| D 审校 244→264；v12 / twelfthBatch 20 / factChecked 264 / structuralOnly 561 / defects 0 / verdictCounts pass 264 | `quality-review-v52.json` 实际 `schema=p209-quality-review/v12`、`total=825`、`summary` 与上述数字及 report.summary 完全一致；`twelfthBatch` 20 条全部 `category=twelfth-batch`、`verdict=pass`；`records` 825 条全部 `structure=pass`，`factReview` 分布 561 structural-only + 264 已审（其中 `twelfth-batch-checked` 20 条，ID 集合与 twelfthBatch 完全相同）；20 条中 5 条 note 含“预审”且为 report 的 5 个 correctedIds（`P206-EXAM-0289/0292/0302/0308/0177`） | 一致 |
| 825 条质量统计 | report `examMethods.quality` 与声明一致：min=33、max=129、median=62、avg=64.9、over100=19、duplicates/empty/placeholders/badEnd/unbalanced 均 0 | 一致 |
| report qualityReview 路径与 correctedIds | report.examMethods.qualityReview.file=`回执/P-209/prototype/v2-split/quality-review-v52.json`；schema v12；summary 与 quality-v52 一致；correctedIds 5 个 | 一致 |
| 原始只读输入哈希 74 项 mismatches=0 | 回件工作区包根 `原始文件哈希.txt` 实有 74 行；逐项对实际文件复算：缺失 0、不匹配 0 | 一致 |
| 改动清单 25 改/1 增/0 删/46 | 与正式 v5.1 实测 diff 完全一致 | 一致 |
| 四项实现 + 可回退锚点存在 | A/B/C/D 源码锚点均在（如 `回炉.mjs` 的 `futItems`/`reviewMode`、`学习操作.mjs` 的 `earlyFuture`、`分区事件.mjs` 的 `data-ov-rev-future`、`自测.mjs` 的 `future-click`、`作战台.mjs` 的 `p2-ov-boardsubj`/`p2-bk-withview`、`备份.mjs` 的 `buildBackup(opts)`/`includeView`、`报告.mjs` 的 `twelfthBatchCorrectedIds` 等） | 一致（静态；仅说明锚点存在） |

### 5.2 不一致 / 易误读 / 未独立验证项

| 级别 | 条目 | 说明与建议 |
| --- | --- | --- |
| **WARN（表述口径）** | 交付说明第 78 行“`twelfthBatch` 20 条，`category='twelfth-batch'`，`factReview='twelfth-batch-checked'`” | 实际 `twelfthBatch` 条目**没有 `factReview` 字段**，其字段为 `id/subject/level/name/len/core/category/verdict/note`；`factReview='twelfth-batch-checked'` 落在 `records` 的 20 条上（这 20 条 ID 与 `twelfthBatch` 完全一致）。数据本身正确，仅字段落点表述错位；建议改为“`twelfthBatch` 20 条（`category='twelfth-batch'`），对应 `records` 20 条 `factReview='twelfth-batch-checked'`”。 |
| **未复跑（待隔离实跑确认）** | 交付说明“内部 47/47 true、公开 44 项 PASS、两段 DOM 由 Electron 实际渲染、隔离干净重建三产物一致、一键门禁 `ORIGINAL_HASH_AUDIT files=74 mismatches=0`” | 本审计为只读，未运行 `build-preview-v2.mjs`/`check-preview-v2.mjs`/`重建并校验.mjs`（会写产物或启动外部进程）。静态核对：47 个内部键、5 条 v5.2 静态检查、3 段自测存在；74 项原始哈希现算 0 失配；三份产物哈希与声明一致。**“47/47、44 PASS、Electron 渲染、隔离重建逐字节一致”仍需隔离环境复跑确认**，本报告不将其作为已独立验证的实跑结论。 |
| **易误读（历史段落）** | `验证日志.md` §6 写“预验 ZIP 45 条目 / P209_SPLIT_GATE_OK … 4ebb62bf…”（v5.1 历史记录） | 该节顶部已注明为 v5.1 拆分交接历史记录，当前 v5.2 段落在同一文件后半部分（46 文件/44 项/`f8547d…`）；不是过期声明，但通读时勿与当前回件 zip 46 条目混淆。 |
| **注意项（沿用基线）** | `report.json` 的 `file` 字段为 `回执/P-209/prototype/v2/index.html` | 与正式 v5.1 基线同值，属于沿用既有输出口径，不是 v5.2 回归；交付说明未单独说明此字段，若按“所有路径都指向 v2-split”理解会误读。 |
| **不可由当前快照证明** | “未触碰正式 `应用/`、正式 `prototype/v2-split/`、只读 `v2/`、content、skills 源数据” | 只能确认当前正式 v2-split 仍是 v5.1（45 文件/报告 v5.1）且包内 74 项原始输入哈希 0 失配；历史是否触碰无法仅凭当前快照证明。 |

## 6. 只读校验脚本与实跑结果

- 脚本：`audit-return.mjs`（Node 22，无第三方依赖；内存中解析 zip 中央目录、解压并校验 CRC、逐文件 SHA-256；不写回件）。
- 命令：`node audit-return.mjs`（在本目录执行）
- 退出码：**0**
- 输出摘要：`PASS errors=0 warnings=1`；共 70 项检查，其中 69 项通过，1 项以 WARN 保留（上述 `twelfthBatch`/`factReview` 字段落点）。
- 机器可读完整结果：`audit.json`（含 46 个目录文件哈希清单、逐项 checks、diffVsFormalV51、qualityReview 统计、originalHashAudit、rollbackAnchors 等）。

## 7. 给总装/验收的提示

1. 采纳回件前，若按交付说明做验收引用，请把第 78 行的 `factReview` 落点更正为 `records` 字段口径（或由交付方修订说明；不影响 zip 与产物）。
2. 仍需在隔离目录执行一次干净重建/公开检查（按上一轮 `ACCEPTANCE-PREP` 的隔离步骤），以独立确认“47/47、44 PASS、Electron 渲染、隔离重建三产物逐字节一致”四项实跑声明。
3. 本审计不改变正式 v5.1；正式 `v2-split` 树哈希保持 `a4b9db76cb621a3721036bab75062ff6b5f1d3acaa37b81fd93b98fc0b1f9623`。