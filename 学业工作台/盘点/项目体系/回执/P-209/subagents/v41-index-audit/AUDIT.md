# P-209 互通 v1–v4 生成数据/脚本/文档只读审计（v41-index-audit）

- 审计时刻：2027-01-01 11:30–11:55（UTC+8）；**移动靶声明**：审计期间主窗正在做 v4.1 重构（lib 单源、双锁 pins、草案 5→8、提案 16→21、verify 89→92），v4 文件 11:31–11:51 持续被写。每条均标注读取时刻；11:54 冻结副本在 `snapshot-1154/`（另有 `snapshot-1139/`、`snapshot-1144/`；三份副本已在 v4.1 收口时折叠为 `evidence-snapshots.json` 清单，见文末产物表），扫描器 `scan/scan-audit.cjs` 可复跑（`$env:SNAP='<快照目录>'; node scan/scan-audit.cjs`，结果 `scan/results-snapshot.json`）。
- 范围：`回执/P-209/互通/{v1,v2,v3,v4}` 的 `data/*.json`、`build.mjs`/`verify.mjs`/`lookup-v4.mjs`/`adapters/*`/`make-samples.mjs`、口径/契约/README；现盘真值 `学业工作台/content/learning/question-map.json`。**只读**：未改 v1–v4 任何文件、未 git、未运行 build/verify（避免覆写报告）。v1/v2/v3 冻结，其问题只报告。
- 结论：**P0=0，P1=4，P2=14，INFO=2**（机器版 `audit.json`，schema `p209/v41-index-audit`）。未发现悬空 id 指针、六科卡哈希不符、v2 3/72/89 口径错误；最严重的是 4 项 P1（见下）。

## 最严重 6 条（速览）

1. **P1 采纳账 `summary.byDraft` 名实不符**：实为草案 check 状态计数 `{"PENDING":5}`（build.mjs L407 直接取 `byState`），不是「按草案 id 计数」；契约 md L81 未定义形状、机器契约无此字段。
2. **P1 v4 根 README 全面过时**（mtime 10:31）：仍写 5 草案/16 提案/89 项验收/11:00 时点，与 11:39 data、lib `DRAFT_IDS=8`、92 项 verify、口径 v4.1（21 提案=6+7+8、12:00 标签）不一致。
3. **P1 审计时点 verify 红 87/92（5 FAIL）且 data 停在 11:39 中间态**：6.1 草案 5≠8、7.1 提案 18≠21、7.5 契约 ids=5、8.9 lookup、0.2 三个冻结 md pins 漂移；`drafts/p202` 空目录、p401/p300 draft.json 11:50 改后哈希与索引不符；status 仍标 `available-for-consumption`。
4. **P1 退出码契约与 lookup 实现不符**：契约 L17 称 CLI 有 3=E_SHAPE/E_KIND；lookup-v4.mjs L7 除 E_USAGE→64 外一律退 2，且不做形状校验，畸形 id 退 2，3 只在 resolver 出现。
5. **P2 口径 L108「9 节 scope 外带 stageId」实数为 8**（inScope=true 仅 SX-4-4/SX-4-5/WL-3-4）；已知 stageId 硬塞缺陷审计期间已由 `stageView()` 修复并加 verify 4.27 防回归（见 INFO-01）。
6. **P2 v3 README L46「现场 6 卡均未落盘」失实**：6 卡 2026-12-30 15:14 已落盘，bytes 合计 68,248/698 行，sha256 与 v3 桥、v4 索引及现盘全部一致（v3 冻结，只报告）。

---

## P1（4）

### V4-P1-01 采纳账 `summary.byDraft` 名实不符（口径错位）
- 证据：`v4/data/提案采纳账-v4.json#summary.byDraft = {"PENDING":5}`（11:39:20），与 `采用草案索引-v4.json#summary.byState` 完全相同；生成处 `v4/build.mjs:407` `byDraft: draftsIndex.summary.byState`。
- `v4/契约-跨项目互通-v4.md:81` 只列键名未定义形状；`data/接口契约-v4.json#adoptionAccount` 无此字段；verify 5.3（verify.mjs:214）只校验 byAdoption/byTo。v4.1 重建后值会变 `{"PENDING":8}`，但语义仍错。
- 建议：更名 `byDraftState` 并补契约；或改为真正按草案 id 的 `byDraftId:{draftId:count}`（可由 C0 46 条 entries 的 draftRef 聚合），补 verify。

### V4-P1-02 根 README 停在首版，数字与 v4.1 全面脱节
- 证据：`v4/README.md` mtime 10:31:58（审计全程未更新）：L3 时点 `11:00`（lib/interop-v4.mjs:21 与 data 为 `2027-01-01T12:00:00+08:00`）；L4/L8/L35/L40/L52-55「5 份草案」（lib DRAFT_IDS 已 8 份，口径 L34/L81/L84=8）；L15「89 项验收」（verify 现 92 项，11:42 报告 total=92）。
- L36「16 提案 C0 6+C5 5+草案 5」（现 C0=6、C5=7、草案 8，口径 L86=21=6+7+8；11:39 data 为迁移中间态 18）；L39 C5「31 sources」（channels/content-resource/channel.json 现 sources=33、gaps=8、proposals=7，口径 L80 已更新）。
- 建议：刷新链收尾后整体重写数字与草案表（补 p402/p207/p202），或顶部加「v4.1 重构中，以口径 L8/L80/L86 与 data 为准」。

### V4-P1-03 审计时点 verify 87/92 红、data 为迁移中间态，status 却标可用
- 证据：`v4/reports/verify-report.json`（mtime 11:42:40，at 标签 12:00）`passed=87 total=92 failed=5`：0.2 三个冻结 md pins 漂移（`channels/_通道输出规范-v4.md`、`drafts/_采用草案规范-v4.md`、`口径-互通扩展-v4.md`）；6.1 `drafts=5` ≠ DRAFT_IDS 8；7.1 `total=18` ≠ `chProps13+nd8=21`；7.5 契约 `drafts.ids=5`；8.9 lookup drafts 非 8。
- 11:54 复核：`v4/data/*` 仍为 11:39:20（5 草案/18 提案）；当时 `drafts/p202-section-labs-coverage/` 为空目录，p207 三件 11:51 才补齐，p401/p300 的 draft.json 11:50 被改、与 11:39 索引哈希不一致（扫描 DRAFT-HASH-DRAFT×2）。而统一索引/采纳账/草案索引/契约的 `status` 均为 `available-for-consumption`。
- **11:58 收尾复核**：8 个草案目录（含 p202、p207、p402）均已补齐 3 件，但 `data/*` 仍停在 11:39:20、`verify-report.json` 仍为 11:42:40 的 87/92 五 FAIL——即草案文件已齐、刷新链（build-channel→pins→build→make-samples→verify）尚未重跑，报告红态与旧数据在审计结束时仍未解除；p401/p300 等 draft.json 与旧索引的哈希漂移预计在重建后消失，需以重跑结果为准。
- 建议：完成 3 份草案并按口径 L98 跑刷新链至 92/92；转绿前把 status 改 `in-progress` 或在报告/README 标注中间态。

### V4-P1-04 退出码契约（3=E_SHAPE/E_KIND）与 lookup 实现不符
- 证据：`契约-跨项目互通-v4.md:17`「退出码（CLI 与解析器一致）：0；2 未知 id/E_INDEX；3 形状不符 E_SHAPE 或 kind 非法 E_KIND；64 用法错 E_USAGE，仅 CLI」。
- `v4/lookup-v4.mjs:7` `die = (code,msg)=>{...process.exit(code==='E_USAGE'?64:2)}`：E_KIND/E_SHAPE 也退 2；lookup 不做形状校验，`q GARBAGE` 走 E_UNKNOWN_QUESTION 退 2，永不产生 3。3 仅 `adapters/unified-resolver.mjs:24,27,68` 实现；verify 8.11（verify.mjs:267-268）只测合法形状的未知 id。
- 建议：契约改为「lookup：0/2/64；resolver：0/2/3」，或给 lookup 补形状校验退 3，并加畸形 id 测试。

## P2（14）

### V4-P2-01 build 两处健壮性：draftRef 清洗是 no-op；缺 draft.json 静默跳过
- `v4/build.mjs:388` 三元 else 为 `(e.draftRef || null)`，非空但不在 draftIds 的悬空值原样保留（当前 46 条 draftRef 均合法，未触发；verify 1.7 绕过 build 清洗直读 channel）。
- `v4/build.mjs:337` 缺 draft.json 时 `continue` 静默跳过，`buildAll.problems` 不记录（审计时 p202 空目录即此情形），要等 verify 6.1 才暴露；problems 仅 adoption channel 缺失时在 L508 push。建议 else 返 `null`；缺件 push problem 或抛错。

### V4-P2-02 4 个未用 SRC 常量；阶段来源指针泛化到同一 example
- `v4/build.mjs:20-21,27-28` 的 `SRC.v2Contract/v2Proposals/v3Contract/v3Proposals` 全文 0 引用（inputList L282 也不含），死常量。
- 11 个 `byUnitId[*].sourceRefs` 都含同一条 `阶段包接口桥-v3.json#example.scopeUnits`（build.mjs:195），不按 unit 定位；阶段桥只有 `example`（scopeUnits 3 节）无 byUnitId，且未用它反向校验 p208.inScope（冻结数据中恰好一致）。建议删常量、改指 `互通扩展索引-v3.json#byUnitId[<uid>].p208`。

### V4-P2-03 口径 L108「9 节 scope 外」实数为 8
- `口径-互通扩展-v4.md:108` 称旧 bug 连 `inScope=false` 的 **9** 个节也塞了 stageId；冻结 `v3/data/互通扩展索引-v3.json#byUnitId` 中 p208.inScope=true 仅 3 节（SX-4-4、SX-4-5、WL-3-4），false 为 8 节：HX-1-2、SW-1-2、SX-3-2、SX-4-2、SX-5-4、WL-3-1、YW-1-1、YY-0-2。
- 旧 `build.mjs:204` 对全部 11 节塞 `g1-final-2027`，scope 外错误数=8（3 个 scope 内节恰同 id）。建议改「8 个」。

### V4-P2-04 verify 断言质量：弱扫描/死三元/硬编码文案/名实不符
- `verify.mjs:194`（4.26）绝对路径检查仅 `JSON.stringify(u).slice(0,5000)`：索引 3.4MB，前 5000 字符只有 schema/meta/别名开头，视图正文与 sourceRefs 的盘符路径扫不到；第二正则只扫 `u.sources`。
- `verify.mjs:290`（9.4）`sq.union === undefined ? sq.relation : sq.relation` 两分支相同（死三元），且名称「样例与统一索引一致」实际只比 relation 一个字段。
- `verify.mjs:217`（5.5）检查名硬编码「draftRef ⊆ 5 草案」，代码已用 DRAFT_IDS（8）；`verify.mjs:56`（0.7）名称称含 C0 sources，断言只查 channel.json 存在 + 状态/ 前缀 pins≥1。建议全量扫描、整对象深比、动态文案、补断言或改名。

### V4-P2-05 退出映射未被校验；resolver 用法错退 3 与 lookup 64 不一致；listKinds 死导出
- `契约-跨项目互通-v4.md:82` 规定 PARTIAL/DRIFT→exit 2，但 `build.mjs:313-330` 只解析末行不校验 exit/state 映射，verify 6.3（L226）仅在全 PENDING 时断言 exit=0；spawn 失败 `exit=99`（build.mjs:320）不在契约 {0,2} 内。
- `unified-resolver.mjs:61-64` 缺参直接 `exit(3)` 且无 E_USAGE 码，lookup 缺参走 64（lookup-v4.mjs:13 等）；`listKinds()`（unified-resolver.mjs:56）全仓无引用。建议补 state↔exit 断言、统一用法退出码、删或覆盖 listKinds。

### V4-P2-06 c0 通道构建器重复 ROOT/sha256，违反 lib 单源注释
- `lib/interop-v4.mjs:1-3` 注释声称 channels/*/build-channel.mjs 全部从 lib 取常量工具、「禁止各自再写一份」；`channels/proposal-adoption/build-channel.mjs:12` findRoot、`:22` ROOT、`:27` sha256 仍自定义（content-resource 构建器与 _make-pins 已 import lib）。建议改为 import（先核对 findRoot 与 lib 固定层数 ROOT 等价）或修正注释覆盖范围。

### V4-P2-07 目标项目 id 命名不统一（P300/P-300、组合键），`--to` 过滤会漏
- `lib/interop-v4.mjs:57` DRAFT_META p300 `to:"P300/P-301"`；`data/提案-其他项目-v4.json#proposals[].to` 同时有 `"P-301/P-300"` 与 `"P300/P-301"`；`channels/proposal-adoption/channel.json#summary.byTarget` 还有组合键 `"P-211…P-216"`、`"P-318/P-312"`、`"P-402/P-401"`。
- `lookup-v4.mjs:61` `adoption --to X` 为精确 `e.to===` 匹配，过滤 `P-300` 匹配不到上述变体。建议规范化 id 数组字段 + 展示串，lookup 支持数组包含。

### V4-P2-08 草案 check.total 与 counts.acceptance 两口径未在契约说明
- `采用草案索引-v4.json#drafts[]`：p208 `check.total=14` vs `counts.acceptance=6`（passed=7）、p210 17/6（passed=7）、p300 22/7（passed=7），p401/p201 为 5/5；`README.md:53` 用 7/14 口径，契约 L82 只说 passed 是验收项数。
- check.total 含形状/哈希/确定性等运维断言，与验收项数不是一回事；建议契约写明，并在索引补 `acceptancePassed/acceptanceTotal`，避免把 7/14 误读为验收通过率。

### V4-P2-09 GENERATED_AT 固定 12:00 标签领先实际运行时刻，溯源性弱
- `lib/interop-v4.mjs:21` `GENERATED_AT='2027-01-01T12:00:00+08:00'`，build-report.at（build.mjs:288,524-525）、verify-report.at（verify.mjs:6,301）同值；审计实际 11:30–11:54，11:39 生成时标签领先约 21 分钟，verify-report mtime 11:42:40 与 at 12:00 不一致。
- 固定标签利于逐字节复现，建议保留为 `snapshotLabel`，另加真实 `runtimeAt`，或在 12:00 后执行刷新链。

### V4-P2-10 evidence/verify.log 停在 11:02 旧轮次（PASS 89/89）
- `v4/evidence/verify.log`（mtime 11:02:21）内容 `P209_INTEROP_V4_VERIFY PASS 89/89`；同目录 build.log/samples.log 同为 11:02。与 11:42 报告 87/92 FAIL、92 项及 v4.1 双锁/8 草案现状不符（口径 L89 仍把 evidence/ 列为实跑日志）。建议收尾重跑覆盖并标注轮次。

### V4-P2-11 build 写入的 CLI 帮助串漏 `contract` 子命令
- `v4/build.mjs:300` consumption.cli 帮助串列了 stats/q/u/k/m/adoption/drafts/proposals，漏 `contract`；而 `lookup-v4.mjs:9,75-76` 已实现、契约 md L13 与 lookup USAGE 均有。建议补 `| contract` 或由 lookup USAGE 单一来源生成。

### V4-P2-12 口径三处数字/措辞不可复算或字面冲突
- L14「v1 knownSnapshot（mapped 163 / unmapped 71）」：v1 `data/数据互通索引.json#externalProjects.P401.knownSnapshot = {date:"2026-12-30", active:3, unmapped:71, absent:89, total:163}`——163 是 total，active 仅 3，无 mapped=163。
- L16「状态/*.json（50 份）…30 份有 nextAction」：现盘 **50/50** 顶层 nextAction 均为非空字符串（抽查 P-203/P-204/P-205/P-207 为归档/待命说明）；若指可执行动作需给排除规则与 30 的算法。
- L18「P-210 六科落卡 0/6」与 `统一查询索引-v4.json#sixCards`=6 且 6 卡现盘 bytes/sha256/行数全一致（mtime 2026-12-30 15:14）字面冲突；若指正式补丁采纳（24 块），应与「样板卡 6/6 在盘」分开表述。

### V4-P2-13 question-map `mapped=815` 与 v2 liveState active=3 同名不同义
- 现盘 `content/learning/question-map.json#counts.mapped=815` 等于 entries 总数，其中 `byStatus` 为 active 32 / needs-repair 771 / quarantined 12；C5 `channels/content-resource/channel.json#summary.questionMap.mapped=815` 沿用此口径。
- v2 `data/互通扩展索引-v2.json#summary.relation.active=3` 是另一口径：164 道 GK2026 题中仅 GK2026-SX-06/SX-13/SX-19 为 active，余 72 unmapped、89 absent。建议 C5 字段改 `entryCount` 或同时输出 activeCount=32/gkActiveCount=3 并注明区别（不改冻结 question-map/v2）。

### V4-P2-14 冻结层 v2/v3 README 过时表述 + v1–v3 重复工具函数（只报告，不建议改冻结版）
- `v3/README.md:46`「现场 6 卡均未落盘、24 块状态补丁待应用」与现盘矛盾：`六科运行桥-v3.json` 6 卡 cardPath 全存在，bytes 合计 68,248、698 行，sha256 与现盘逐一一致，v3 verify 116/116（11:24 报告）含哈希校验；疑为「状态补丁未落」之误。
- `v2/README.md:67`「另一窗正在互通/v1 内改…（未提交）」是 09:00 并行窗时点注记；v1 data mtime 08:54 已冻结，作为现状过时（历史记录可加「当时」）。
- 重复：v1/v2/v3 各自实现 ROOT 解析（v1 build.mjs:18 区、v2 build.mjs:12/verify.mjs:16、v3 build.mjs:7/verify.mjs:10/_make-pins-v3.mjs:7 及 4 个 channel builder）、sha256（v1 build:25/verify:13、v2 build:22、v3 build:33/verify:15）、readJson/stable/jstr、固定 AT（v1 build:18、v2 build:18、v3 build:8/verify:12）。v4 已由 lib 收敛；建议未来解冻或 v5 抽 interop-common，当前只登记。v4 五份 `drafts/*/check.mjs` 内联工具属有意自包含（草案可独立拷贝到目标项目），建议在草案规范写明豁免。

## INFO（2）

### V4-INFO-01 已知 stageId 错指针：审计期间确认并已修复
- 11:31 读到改动前 `v4/build.mjs:204` 为 `stage: { stageId: st.example.stageId, ...e.p208 }`，把 P-208 示例 `g1-final-2027` 塞进全部 11 节（scope 外 8 节也有 stageId；任务 hint 称 9 节，与冻结 v3 数据不符，见 P2-03）。
- 11:31:50 版改为 `stageView()`（build.mjs:31-37：仅 inScope 且 stageIds 恰 1 个时取 id，否则 null）；11:39 数据 8 节 stageId=null/stageIds=[]/tiers=[]，3 节为 g1-final-2027；verify 4.27（verify.mjs:195-204）防回归。主窗已修，仅记录确认；待刷新链全绿后复核 4.27。

### V4-INFO-02 已验证无问题覆盖清单（避免误报）
- **四键与别名**：164/11/825/164 键集与 v1/v3 完全一致；aliases 825 条双向双射、无重复 judgmentCardId 折叠；summary 全部计数可由视图重算；availability 标志与实体字段一致。
- **指针完整性**：题视图 modelCardId/methodCardId/typeCardId/compositeIds、recallUnitPointers（1234 条层内、inLayer 与 pointer 格式）、model.questions、unit.targets（45 对工具桥 targetType+targetId，p300Resolved 与工具桥 resolved 一致，无 false-resolved）、sixCard、liveQuestions、bank.links、sources/sourceRefs 文件存在性——**未发现悬空/空指针**。
- **六科卡**：6 张 cardPath 现盘 bytes/sha256/lineCount 与 v3 桥、v4 索引完全一致（HX-1-2 14924B fe17e789…；SW-1-2 13623 d44edc56…；SX-4-4 9613 a5fd7ec5…；WL-3-4 12044 678ed5f8…；YW-1-1 9109 39d33b32…；YY-0-2 8935 90687b85…）。
- **采纳/提案/草案**：采纳账 46 条 evidence 路径均存在；byAdoption 26/19/1、needsFieldDraft=withDraft=16 与 C0 一致；提案 byPriority/byTo/byFrom 合计自洽。
- **v2/v1 口径真值**：v2 byQuestionId liveState=active3/unmapped72/absent89 与现盘 question-map.json（602048B，sha256 前缀 e7189242，mtime 11:05:58 为确定性重写、哈希与 9:07 pins 相同）按 v2 build.mjs:62,84-88 重算**完全一致**；v1 knownSnapshot 的 3/71/89/total163 是 2026-12-30 早于 GK2026-WL-07 加入的历史快照（v4 口径 L14/L114 已说明），非现行冲突。
- **C5 audits 自洽**：wrongSection 16=wrongSectionCount；types registered58+missing100=map158（HX11/SW3/SX25/WL19；missing SW16/YW43/YY41）；sectionLabs links46/distinct29/unindexedSecIds9/boundUnits4/unboundUnits7；unassigned recordCount6 与 `content/knowledge/exam-structured/unassigned.json#count=6` 一致，channel.json 已用全路径 `学业工作台/content/knowledge/exam-structured/unassigned.json` 消歧（另注意 `content/knowledge/unassigned.json` 是另一套 16 张知识卡产物，同名异义；channel note 用裸文件名「unassigned.json」，建议也写全路径，属命名小疵非错指针）。
- **项目体系与冻结 verify**：状态目录 50 个 JSON、项目总表 projects=50；v2 verify 报告 107/107、v3 116/116（11:24 复跑，冻结未改）。

---

## 附：审计产物
- `audit.json`：20 条结构化 findings（schema `p209/v41-index-audit`，含 readWindow/snapshots/summary）。
- `scan/scan-audit.cjs` + `scan/results-snapshot.json`：全量只读扫描器与 11:54 结果；`scan/inspect1–15.cjs`、`dbg-*.cjs` 为结构探查脚本。
- `snapshot-1139/`、`snapshot-1144/`、`snapshot-1154/`：审计时点互通目录与 question-map/types 的冻结副本（证据固定，勿当活文件修改）。**（v4.1 收口时折叠）** 三份副本共 486 文件 / 44.5 MB，均为当时盘上互通目录整份拷贝，不入库；已改为 `evidence-snapshots.json`（逐文件路径/字节/sha256 清单，160/160/166 条），需要复现时按清单对提交 `5756f65f` 同路径文件校验，或直接对 12:00 后 v4.1 现盘用 `scan/scan-audit.cjs` 复跑。
- 复跑：PowerShell `$env:SNAP="<本目录>\snapshot-1154"; node "<本目录>\scan\scan-audit.cjs"`（不带 SNAP 扫活盘）。
