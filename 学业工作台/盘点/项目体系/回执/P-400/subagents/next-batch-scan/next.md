# P-400 下一棒扫描（next-batch-scan · 只读规划）

> 子智能体：next-batch-scan ｜ 父项目：P-400 法依程式-大项目 ｜ 日期：2026-12-29
> 性质：只读扫描 + 下一棒建议。**未改** `状态/*.json`、产品、`content/`、`法/`、任何子项目回执；只写本目录两件（`next.md`、`HANDOFF.md`）。
> 输入（实读）：`回执/P-400/deliverables/README.md`、`集成复核-第三轮.md`、`deliverables/P-401..P-407/README.md`、`deliverables/P-400-E04/README.md`、`deliverables/P-400-E04/口径与数据源.md`、`调度/P-401..P-407.md`、`状态/P-401..P-407.json`、`subagents/_子智能体台账.md`；另定点读了 `deliverables/P-404/第二轮复核.md`、`P-406/第二轮复核.md`、`P-407/第二轮复核.md`（用于核对待核项）。
> 口径提醒：`状态/P-401..P-407.json` 仍为 `待启动/待命`、`lastReceipt: null`（updatedBy 多为 init 或立项时），**不代表首棒未做**——首棒成果已在 `deliverables/` 并过父级集成复核；状态回写属有写权者待办。

---

## 1. 逐项目盘点

| 项目 | 已完成（证据） | 遗留待核 | 有写权者待办 | 是否阻塞下一棒 |
| --- | --- | --- | --- | --- |
| **P-401 内容工厂与准入一本账** | 一本账清单、50 题准入方案、准入门槛与回滚、Skill 草案（`deliverables/P-401/`：`一本账清单.md`、`50题准入方案.md`、`准入门槛与回滚.md`、`skills/sz-content-admission-ledger/SKILL.md`）。首棒关键数：学习账 active 32 / 无 secId 0；工厂账 active 50 / 无 secId 50（0/50 进学习账，50/50 在 `question-map.unmapped`）；12 quarantined；unmapped 坏题 `GK2026-SX-03`、`GK2026-SX-15`；`SW-4-1` 节级缺口；50 题分型＝可挂节候选 3 / 需异源校验 3 / 待补 sectionId 42 / 暂不转学习 active 2 | ① 台账中**无 p401-verify**（其余子项目多有第二轮独立复核）；② `evidenceMode` 未入契约；③ 32 条学习 active 的 `sourceRef`/`sourceSha256`/异源校验记录逐条缺证据清单；④ 50 题分型逐题理由未做独立复算 | ① 教材归属终判（学科负责人）；② `evidenceMode` 入契约（契约主人/主线）；③ `content/` 层 50 题处置落盘（学科负责人 + 准入）；④ 回写 `状态/P-401.json` 与落 `回执/P-401/` 正式位 | 否（只读复核可先做） |
| **P-402 六科内容包** | 六科缺口清单、P-210 接口与准入边界、Skill 草案（`deliverables/P-402/`）；第二轮 p402-verify 复算一致并修正 SW-3 51→52、gap 398/466 口径等 | ① 与 P-210 接口对齐（只做了边界，未对齐）；② `SX-6-1` 是否单列节属口径；③ `content/textbook/` 文档行是否删 | ① `content/` 任何改动须经 P-401 准入 + 学科负责人；② 主线定 textbook 文档行去留；③ 与 P-210（解行相应）对齐排期；④ 状态/正式回执 | **是**（内容供给侧，须有写权者） |
| **P-403 数据表与接口契约** | 数据表与契约盘点、引用完整性与迁移缺口、Skill 草案（`deliverables/P-403/`）；第二轮 39 项核对 PASS 37 / FAIL 2 / 待核 2；schema 45/146、契约 14（3/14 有 version、11/14 无 owner 键） | ① 部分 `check-*` 全文未读；② 迁移回滚方案（`migrate-state.mjs` 仅 v0→v1、无备份/回滚验收）；③ `product-manifest.json` 1881/1327 与现行 1670/1947/2072 两套计数（已判现行口径，值未修） | ① 修 `product-manifest` 或补派生 + 一致性闸门（主线）；② 统一契约 `version/owner`（契约主人/主线）；③ `docs/目录总账.md`、`docs/架构总纲.md`、`engineering-ledger` 版本同步；④ 迁移回滚落地（有写权者）；⑤ 状态/正式回执 | 否（只读草案可先做） |
| **P-404 闸门与自动验收** | 28 项闸门台账、缺口/一退一进提案、自动验收接口草案、第二轮复核（`deliverables/P-404/`）；第二轮把 13 项「无记录」收窄为 7 有事故 / 2 待核（第 3、15 项）/ 4 本轮未见 | ① 第 3 项「配置同步与缓存哈希」、第 15 项「首屏预算」事故源待核；② 第 9/13/16/23 项只做定点检索、未遍读全部日志；③ 第 13 项口径差异（`styles/README.md:118` 称已撤回 vs `check-all.ps1:23` 仍调用）需裁决；④ 第 21 项 T-065 崩溃根因未留档；⑤ `check-content-factory.mjs` 未复跑、`check-all` 实测 runId/退出码/末行未取得；⑥ `check-modules` 不扫描 `scripts/` 目录的「未登记脚本」盲区 | ① `check-all.ps1`/`gate-catalog.json` 增删闸门（一退一进提案）→ 主线；② 第 13 项口径 → P-100/P-103 或总装裁决；③ 状态/正式回执 | 否（只读复核可先做） |
| **P-405 法依程式与合宪** | 宪法与法条登记核对、合宪自检与决策留痕、Skill 草案（`deliverables/P-405/`）；合宪自检 `pass=true`、SC-01—05 全 ok、exit 0；7 法 148 条与登记表一致 | ① 8 条待核见 `宪法与法条登记核对.md`（本轮未逐条读原文，**不转述**）；② 留痕缺口 G1—G6（G1 决策台账缺案例/原话/回滚点字段模板；G2 案例台账止于案例 23；G3 裁定台账仅 2 条；G4 补丁登记仅 P-01；G5 状态 P-405 仍待命；G6 留痕检查未自动化——已注「补丁登记已自动化」）；③ `项目指令.md:3/:10/:203`、`工程法登记表.md:22`、`合宪自检.mjs:16/:57` 瑕疵 | ① 法文件/登记表/执行器修正（逻辑与思维负责人/有写权者）；② 留痕台账落盘；③ 状态/正式回执 | 否（只读草案可先做） |
| **P-406 心志与动力支持** | 6 类自查 24 问、10 张方法卡、迷茫时入口一页草案、安全边界与模拟案例、Skill 草案（`deliverables/P-406/`）；自检 140 PASS / 0 FAIL；第二轮来源核对（Martela & Steger、Neff 2003/2023、12356 已核） | ① 真实/匿名案例 0（仅 1 个**模拟**案例）；② 来源待核：AAR / FM 7-0 版本与页码、Frankl 版本页码、Neff 2003 DOI 歧义、R-15 中「2025-03-10 卫健委」条目未核到；③ 入口准确路由待 P-101/P-103 | ① 入口落产品（P-101/P-103）；② 真实案例需用户本人；③ 来源修订；④ 状态/正式回执 | **是**（真实案例依赖用户） |
| **P-407 外部情报与资源采集** | 11 字段台账、线索登记模板、3 条真实样例（ts-fsrs MIT / EduGraph Apache-2.0+CC BY-SA 4.0 / MarkItDown MIT）、分诊与试用建议、第二轮补核（`deliverables/P-407/`） | ① EduGraph tarball 本地 SHA-256 未重算；② MarkItDown Azure 合规/定价未查官方页；③ 本项目 Node 版本是否 ≥24 未查（ts-fsrs v6 要求）；④ 正式合并待 P-407 窗口 | ① 落 `回执/P-407/` 正式位；② 下载/试用外部工具需用户授权；③ 试用去向需跨项目调度（解行相应 / 学科负责人 / 主线）；④ 状态 | 否（只读核对可先做，下载/试用**阻塞**） |
| **P-400-E04 内容健康度看板 v0.1** | 看板 HTML + `health-snapshot.json` + `build-health-snapshot.mjs` + 模板 + Skill 草案 + 口径与数据源（`deliverables/P-400-E04/`）；首版快照 32/50 分列、771、12、2072、1670、398/466、97、1182；验收 6 项 PASS | ① 周增量窗口口径（「12-21→快照日」vs 滚动 7 天/自然周）待用户/总编裁定；② `cardsInBoards` -198 未逐项归因；③ `e04-metrics` 独立核算失败，**快照数字无独立复算**（主对话自算落盘）；④ 看板是否接入产品未定 | ① 口径裁定（用户/总编）；② 接入产品/入口（主线，且受「不新增一级导航」约束）；③ 状态 | 部分（接入需有写权者；只读复算/归因可先做） |

**跨项目共同遗留（本轮只登记）**：① 7 个子项目 `状态/*.json` 均未回写首棒成果（`lastReceipt: null`）；② 各子项目正式 `回执/P-4xx/` 正式位多未落（成果在 `回执/P-400/deliverables/`）；③ 第二棒调度卡（`调度/P-4xx.md` 第二棒）未写；④ SKILL 草案是否已合入 `本地AGENTS/.skills/` 并登记名册：**本轮未查，待有写权者核**。

---

## 2. 候选下一棒（已按筛选标准过滤）

筛选标准：① 最小可验收（一轮子智能体可完，有可复跑验收命令）；② P-400 自己能做（只读 / 草案 / 调度）；③ 不叫用户开小窗；④ 不碰他人写权（不写 `状态/`、不写 `回执/P-4xx/`、不改 `content/`·`法/`·`应用/`）。

| 编号 | 候选 | 目标 | 输入 | 产物（P-400 写权内） | 验收命令 | 边界 |
| --- | --- | --- | --- | --- | --- | --- |
| **C1（推荐）** | P-401 第二轮只读复核 | 独立复算 `deliverables/P-401/` 全部计数与 50 题分型；逐条列出 32 条学习 active 的来源/校验缺口 | `content/learning/admission-status.json`、`question-map.json`、`content/content-factory/batch-20261227-A.json`、`content/quiz/manifest.json`、`应用/contracts/learning-evidence.json#questionAdmission`、`deliverables/P-401/*` | `回执/P-400/subagents/p401-verify/{verify.md,summary.md,HANDOFF.md,check-p401.mjs}`；主对话汇总 `deliverables/P-401/第二轮复核.md` | `node 回执/P-400/subagents/p401-verify/check-p401.mjs` → N PASS / 0 FAIL；`node 学业工作台/盘点/项目体系/relay-dispatch.mjs --check` | 只读源 JSON；不写 `状态/P-401.json`、不写 `回执/P-401/`、不改 `content/`；不做教材归属终判；不改契约 |
| C2 | P-404 第 3/15 项待核收口 + 第 9/13/16/23 项遍读范围补核 | 把 2 项「待核」与 4 项「本轮未见」收窄为有界结论；收窄「一退一进」降级候选 | `deliverables/P-404/闸门台账.md`、`第二轮复核.md`、`本地AGENTS/避坑清单.md`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/`、`学业工作台/收件箱/`、`盘点/改革回执/`、`应用/scripts/check-all.ps1` | `回执/P-400/subagents/p404-verify-r3/{verify.md,summary.md,HANDOFF.md}` | 结论逐项带「路径:行」或明确「遍读范围 + 未见」；`relay-dispatch.mjs --check` | 只读；不改脚本、不改 `gate-catalog.json`；不替 P-100/P-103 裁决第 13 项 |
| C3 | P-400-E04 快照独立复算 + cardsInBoards -198 归因 | 复跑生成器核对 11 个指标与周增量；git 基线 `9387af27` 对 `content/manifest.json` 逐板块归因 -198；周增量窗口另列不裁定 | `deliverables/P-400-E04/*`、`content/manifest.json`、`content/quiz/manifest.json`、`content/learning/*.json`、git 基线 `9387af27` | `回执/P-400/subagents/e04-verify/{verify.md,summary.md,HANDOFF.md}`；主对话更新 `deliverables/P-400-E04/` 与 README 待核 | `node 回执/P-400/deliverables/P-400-E04/build-health-snapshot.mjs` 末行与 `health-snapshot.json` 一致；归因合计 = -198 | 只读；不替用户裁定周增量窗口；不接产品；不改 `content/` |
| C4 | P-405 留痕缺口 G1—G6 模板/检查草案 | 为 G1 决策台账字段模板、G2/G3/G4 登记缺口补法、G6 留痕自动检查草案出只读草案（G5 属有写权者） | `deliverables/P-405/合宪与决策留痕.md`、`宪法与法条登记核对.md`、`学业工作台/法/工程宪法.md`（第十四条）、`法/下位法/工程法登记表.md`、`本地AGENTS/决策台账.md`（只读） | `回执/P-400/subagents/p405-trail/{草案.md,summary.md,HANDOFF.md}` | 每条缺口给出「事实 / 模板或检查草案 / 落盘归谁」三列；`relay-dispatch.mjs --check` | 不造法、不改 `法/`、不改台账；模板只作草案 |
| C5 | P-403 迁移回滚验收方案草案 | 为 `migrate-state.mjs` 写「备份→迁移→回滚」验收命令草案与迁移台账模板；标注 11 项机检缺口哪些可只读复跑 | `deliverables/P-403/引用完整性与迁移缺口.md`、`数据表与契约盘点.md`、`应用/scripts/migrate-state.mjs`（只读）、`应用/contracts/*.json`（只读） | `回执/P-400/subagents/p403-migration/{方案.md,summary.md,HANDOFF.md}` | 方案含命令/退出码/回滚判据三列；不改任何脚本 | 只读设计；不改 `migrate-state.mjs`、不改契约、不迁移数据 |

**本轮筛掉（不列为候选）及原因**：P-402 内容供给（改 `content/`，须 P-401 准入 + 学科负责人）；P-406 真实案例（依赖用户本人）；P-407 下载/试用与 tarball 重算（需用户授权 + 网络）；P-403 `product-manifest` 修正 / 契约 version·owner / 闸门增删 / 法文件修正 / 状态回写 / 正式回执落位（均属有写权者，见 §4）；P-406 入口落产品（P-101/P-103）；任何上线包/发布（用户口令红线）。

---

## 3. 推荐下一棒：**C1 · P-401 第二轮只读复核**

**理由**
1. **价值最高**：P-401 是全部内容变动的准入闸门（调度优先级 P1），它的 32/50/12/2 四个数被 E04 看板、P-402 缺口清单引用；目前只有主对话自复核，**台账中无独立第二轮**（P-402/403/405/406/407 都有），数字若错会传导到看板与后续准入。
2. **纯只读、零写权冲突**：源数据全在 `content/learning/` 与 `content/content-factory/` 的 JSON，不碰 `content/`、`法/`、`应用/`、`状态/`、`回执/P-401/`。
3. **验收可机检**：可落一个只读 `check-p401.mjs` 复算计数并断言（模式与 `p406-support/check-p406-draft.mjs` 一致），末行 PASS/FAIL 即可判。
4. **补上明确缺口**：32 条 active「缺 sourceRef/sourceSha256/结构化异源校验记录」现在是一句结论，缺逐条表；`evidenceMode` 未入契约需要只读证据（字段在契约里的位置/缺位）。

**目标**：产出 `deliverables/P-401/` 的第二轮只读复核（verify.md），并给出 32 条缺口逐条表 + 50 题分型逐题理由复核。

**输入（按需定点，不全库通读）**
- `学业工作台/盘点/项目体系/回执/P-400/deliverables/P-401/{README.md,一本账清单.md,50题准入方案.md,准入门槛与回滚.md}`
- `学业工作台/content/learning/admission-status.json`（只读 counts/statuses）
- `学业工作台/content/learning/question-map.json`（只读 counts/byStatus）
- `学业工作台/content/content-factory/batch-20261227-A.json`（只读 items/counts）
- `学业工作台/content/quiz/manifest.json`（只读 counts.total，用于 1182 漏扫交叉）
- `学业工作台/应用/contracts/learning-evidence.json`（只读 `questionAdmission` 段）
- `学业工作台/盘点/项目体系/调度/P-401.md`（验收判据原文）

**产物**
- `回执/P-400/subagents/p401-verify/verify.md`：核对表（项 / 草案值 / 复算值 / PASS·FAIL / 证据 路径:行）+ 32 条 active 缺口逐条表（题号 / 科目 / sectionId 有无 / sourceRef / sourceSha256 / 异源校验记录 / 状态）+ 50 题分型计数与理由复核 + 仍待核清单
- `回执/P-400/subagents/p401-verify/check-p401.mjs`：只读复算脚本（不改源文件，只读 + 打印末行 `N PASS / M FAIL`）
- `回执/P-400/subagents/p401-verify/summary.md`、`HANDOFF.md`
- （主对话合并时）`deliverables/P-401/第二轮复核.md`；`deliverables/README.md` 相应行补注

**验收命令**
```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-400\subagents\p401-verify\check-p401.mjs"
# 期望末行：N PASS / 0 FAIL（N 为本棒断言数，脚本自打印）
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
# 期望：PASS（项目 49 / 元素 244 / 错误 0，以实跑为准）
```

**边界（不做）**
- 不写 `状态/P-401.json`、不写 `回执/P-401/`、不改 `content/`、`应用/contracts/`、`法/`、`应用/scripts/`；
- 不做教材归属终判（归学科负责人）、不把 `evidenceMode` 写入契约（只登记缺口）、不批量激活、不编造 sectionId；
- 不改 `deliverables/P-401/` 原文（只写复核件；修正由主对话合并时改并留痕）；
- 不开窗、不联网、不安装。

**风险与应对**：源 JSON 若在本轮后被改动，复算会与草案值不一致——此时**先记 FAIL 与差异，不擅自改草案数字**，交主对话定是源变还是草案错。

**停止条件**：`verify.md` 落盘 + `check-p401.mjs` 末行 0 FAIL + HANDOFF 写完，即停。

---

## 4. 必须等待（P-400 自己做不了）

| 事项 | 等待谁 | 依据/原因 |
| --- | --- | --- |
| 进入验收线终判（WorkBuddy/验收线）或下一阶段 | 总装 / 用户 | 第三轮复核明示「下一步…待用户/总装决定是否进入下一棒或验收线」 |
| 任何上线包 / 发布 / 打包 | 用户明确口令 | 根 `AGENTS.md` §4「上线包红线」 |
| `状态/P-401..P-407.json` 回写首棒成果、`回执/P-4xx/` 正式位落盘 | 各子项目有写权者 / 总装 | P-400 无子项目状态写权；本轮亦未写 |
| 第二棒调度卡（`调度/P-4xx.md` 第二棒） | P-400 主对话（可写） | 属 P-400 写权，但需在推荐选定后由主对话发棒，非本轮只读子智能体可做 |
| P-401 教材归属终判、`content/` 50 题处置落盘 | 学科负责人 | 调度 P-401「教材归属终判归学科负责人」 |
| `evidenceMode` 入契约、契约 `version/owner` 统一、`product-manifest` 1881/1327 修正、`docs/*` 版本同步 | 主线 / 契约主人 | 集成复核第三轮 §三·1—2 |
| `check-all.ps1` / `gate-catalog.json` 增删闸门（含 `check-content-factory` 入列的一退一进） | 主线 | 调度 P-404「不直接新增或删除闸门」；属主线写权 |
| 第 13 项对比度口径差异（已撤回 vs 仍调用） | P-100/P-103 或总装 | P-404 第二轮复核 §4.4 |
| `项目指令.md:3/:10/:203`、`工程法登记表.md:22`、`合宪自检.mjs:16/:57` 修正 | 逻辑与思维负责人 / 有写权者 | 集成复核第三轮 §三·4 |
| 留痕缺口 G1—G6 落盘（台账本体） | 法依程式有写权者 / 逻辑与思维负责人 | P-405 首棒只登记不改 |
| P-402 与 P-210 对齐、`SX-6-1` 口径、`content/textbook/` 文档行去留 | 总装 / 主线 / P-210 | P-402 README 边界与第三轮复核 |
| P-406 真实/匿名案例、入口落产品（P-101/P-103 路由） | 用户本人 / 产品线 | P-406 README「真实案例待补」；调度 P-406 |
| P-407 下载/安装/试用外部工具、tarball SHA 重算、Azure 合规与定价、ts-fsrs Node≥24 适配评估 | 用户授权 / 主线 / 解行相应 | P-407 调度「不自动下载未核验工具」；第二轮复核 §三 |
| P-400-E04 周增量窗口口径（滚动 7 天 / 自然周）、看板接入产品 | 用户 / 总编 / 主线 | `口径与数据源.md` §4「待用户/总编裁定」 |
| 跨项目转交（ts-fsrs → 解行相应·巩固机器；EduGraph / MarkItDown → P-401 / P-501） | 总装调度 | 需跨项目排期，P-400 不代下优先级 |

---

## 5. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 无（规划子智能体草案，不占知识点编号；候选编号 C1—C5 仅本件内用） |
| 已定粒度 | 项目级（P-401—P-407 + P-400-E04）× 四栏（已完成 / 遗留待核 / 有写权者待办 / 是否阻塞）＋候选棒级 |
| 已用词表 | 首棒、第二轮复核、待核、有写权者、只读复核、一退一进、分列不混算、写权范围 |
| 已定边界 | 只读扫描；只写 `回执/P-400/subagents/next-batch-scan/`；不改状态/产品/content/法；不代有写权者下终判 |
| 对齐声明 | 与 `deliverables/README.md`、`集成复核-第三轮.md`、各 `调度/P-4xx.md`、`状态/P-4xx.json` 逐项对齐；未对齐处已标「本轮未查/不转述」 |
