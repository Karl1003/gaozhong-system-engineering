# P-209 跨项目互通与学习吸收扩展 v4 · 统一入口与可采纳落地（v4.1 遗留收口）

> 状态：available-for-consumption｜generatedAt `2027-01-01T12:00:00+08:00`（lib/interop-v4.mjs 单源）｜owner：P-209 应试专项（互通 v4 并行通道）
> 前置：v1 数据互通索引 / 学习吸收层 → v2 扩展索引（回炉/证据/考法）→ v3 深链/阶段包/六科/工具桥 → **v4 统一查询入口 + 提案采纳账 + 8 份字段级采用草案 + 内容/资源通道（含现盘审计）**
> v4.1（2027-01-01 12:00）：按用户「解决遗留问题，不要临时补丁」做了一等化改造——单源 lib、pins 双锁、stage 指针修复、C5 现盘审计、DRAFT 注册表 8 份、退出码/目标 id 归一、verify 97 项全过。

## 一句话

v2/v3 是「按族分文件」的桥；v4 把它们合并成**一个索引、一个 CLI、一个解析器、四把键**（questionId / unitId / knowledgeId / modelId），并回答两个新问题：46 条提案谁采纳了（采纳账）、没采纳的怎么落字段（8 份采用草案 + 只读验收脚本）。**只读拼装、只提案不代改、不碰应试专项正式源。**

## 快速开始

```powershell
cd 学业工作台\盘点\项目体系\回执\P-209\互通\v4
node build.mjs            # 重建 data/* 与 reports/build-report.json（确定性）
node verify.mjs           # 97 项验收 → reports/verify-report.json
node make-samples.mjs     # 9 个样例 → samples/
node lookup-v4.mjs stats  # 四键计数与覆盖
node lookup-v4.mjs q GK2026-SX-06
node lookup-v4.mjs u SX-4-4
node lookup-v4.mjs k P206-EXAM-0267   # 别名 → SX-GN-030
node lookup-v4.mjs m MD-SX-01
node lookup-v4.mjs adoption --to P-401 --status not-adopted
node lookup-v4.mjs drafts
node adapters/unified-resolver.mjs question GK2026-SX-06
```

刷新链（改了通道/草案/文档后按序全跑）：`channels/proposal-adoption/build-channel.mjs` → `channels/content-resource/build-channel.mjs` → `channels/_make-pins-v4.mjs` → `build.mjs` → `make-samples.mjs` → `verify.mjs`。

## 目录

| 路径 | 内容 |
| --- | --- |
| `口径-互通扩展-v4.md` | 口径：前置、边界、五步三刀、验收、v4.1 遗留表（L1–L9）、索引审计吸纳表 |
| `契约-跨项目互通-v4.md` | 消费契约：四键、字段、R1–R8、退出码（单源 EXIT）、采纳账/草案/提案形状 |
| `lib/interop-v4.mjs` | **单源**：ROOT/V1–V4、GENERATED_AT、OWNER、DRAFT_IDS/DRAFT_META、RULES、EXIT/exitOf、ID_SHAPES、targetIds、sha256/fileRef/stable、lockOf |
| `data/统一查询索引-v4.json` | **统一入口**：byQuestionId 164 / byUnitId 11 / byKnowledgeId 825 / byModelId 164 + aliases + sources（3,403,134 B，sha16 `60dfa5750c1500b2`） |
| `data/提案采纳账-v4.json` | 46 条 v2+v3 提案的现盘采纳账（26 no-active-window / 19 not-adopted / 1 partial）+ toIds/byToId/byDraftId/byDraftState（121,985 B，`641b2afa0f9334c6`） |
| `data/采用草案索引-v4.json` | 8 份草案状态（全 PENDING）、计数、哈希、check 末行（20,831 B，`2856438d9c7fbb55`） |
| `data/提案-其他项目-v4.json` | v4 新提案 21 条（C0 6 + C5 7 + 草案采纳 8；P0 5 / P1 11 / P2 5）（14,698 B，`55d572aed83fa7fe`） |
| `data/接口契约-v4.json` | 机器可读契约（lookupKeys/rules/locks/adoptionAccount/drafts/proposals/exitCodes）（6,864 B，`84ffc158f3398dd8`） |
| `channels/proposal-adoption/` | C0：46 条提案逐条采纳证据（76 sources、5 gaps、6 proposals；每条带 toIds） |
| `channels/content-resource/` | C5：内容/资源族通道（1211 entries：unit 11 / question 164 / knowledge 825 / resource 211；33 sources；8 gaps；7 proposals；`summary.audits` 现盘实时审计） |
| `drafts/<id>/` | 8 份字段级采用草案，每份 README + draft.json + 只读 check.mjs |
| `lookup-v4.mjs` / `adapters/unified-resolver.mjs` | CLI 与 JS 解析器（同一退出码表：0 / 2 未知 id / 3 E_SHAPE·E_KIND / 64 E_USAGE） |
| `channels/_基线-pins-v4.json` | 基线双锁 pins：148 条 = frozen 25（P-209 自有层严锁）+ upstream 123（他项目活文件只锁存在） |
| `samples/` | 9 个样例（含 fixtureOnly 请求样例） |
| `reports/` | build-report.json / verify-report.json（含 upstreamDrift） |
| `evidence/` | build / samples / verify / cli 实跑日志（12:00 轮） |

## v4.1 关键数字

- 题 164：有 unitId 3（SX-06→SX-4-2、SX-13→SX-5-4、SX-19→SX-3-2）；回炉可 113；证据可 113；relation active 3；题→考法 0（不伪造）；题→考点（knowledge 层）0（不伪造）。
- 节 11：有深链 7（P-205）；有六科卡 6（P-210）；在阶段包 3（P-208）；有 P-209 live 题 3；stage.stageId 仅 inScope 的 3 节为 `g1-final-2027`，其余 8 节 null。
- 知识 825：考法记录 825 在桥、知识层回忆单元 825 在层、题外键 0。
- 模型 164：模型层回忆单元 164、题引用 164；toolName 为自然语言，无工具 id（不臆造）。
- 采纳账 46：adopted 0 / partial 1 / not-adopted 19 / no-active-window 26；needsFieldDraft=withDraft=16（挂 5 份解锁链草案：p401 5、p300 4、p210 3、p201 2、p208 2）。
- C5 现盘审计（`summary.audits`）：资源 211 条中物理错挂 16（资源地图第二/三章 sectionId 互换）、同名多节 38 不计错、无标题命中 1；resources.js 与源 0 差异；types.sections 登记 58/158 缺 100（SW16/YW43/YY41）、资源引用未登记节 120 条；section-labs 46 links/29 节，11 个在册单元 4 绑 7 未绑，9 个 SW 绑定节未在 types 登记。
- 8 份草案 check（全 PENDING、exit 0、两遍逐字节一致、stateExitOk=true）：p401 0/5、p201 0/5、p208 7/14、p210 7/17、p300 7/22、p402 5/10、p207 6/12、p202 5/11（`passed/total` 含基线断言，不是采纳通过率）。
- verify：`P209_INTEROP_V4_VERIFY PASS 97/97`；upstreamDrift 当下 0 条漂移（123 条 upstream 快照在册）。

## 8 份采用草案（只提案，不改目标）

| draftId | 目标 | 字段级要点 | 落地条件（v41-drafts-audit） |
| --- | --- | --- | --- |
| `p401-question-knowledge` | P-401 | 新增 `content/learning/question-knowledge-map.v1.json`（空表骨架）+ question-map 指针 + build-relations 同步；映射值由 P-401 裁定，不伪造 | readyToAdopt（待 P-200 排期） |
| `p201-todayplan-questionids` | P-201 | todayPlan v0.5：item 可选 `questionIds` + `p204ReasonCode`；校验/示例/字段表同步 | readyToAdopt（待 P-201 收口 v0.5） |
| `p208-stage-question-pointer` | P-208 | schema v0.2 增可选 `p209Refs{questionIds, recallUnitIds, modelCardIds}`、passLine `questionRefs`；required 13 不动 | readyToAdopt（待 P-208 发 v0.2） |
| `p210-six-card-hooks` | P-210 | 六卡 v1.1 增可选第 10 节 `p209Refs`；采纳时重算 sourceSnapshot 哈希、且须在 land --apply 之前 | readyToAdopt（带刷新+时序前置） |
| `p300-param-direct` | P-300（P-205 字段另需授权） | openTool 的 hash/q/preset/from 透传、toolbox 消费、plugin hashRoutes、P-205 idNamespace/landingStatus；v4.1 已按现盘 app.js +1 行刷锚点 | needsRefresh（等 P-300 20 步包 0014/0020 合入结论；若已合入转「核验+补缺」） |
| `p402-resource-section-remap` | P-402 / P-207 | 16 条 `/items/<index>/sectionId` 精确 replace（no 19/66–74/18/75/76/77/204/205，数组下标 42–55、203–204）+ resources.js 重生成验收；38+1 疑似不列入 | 交 P-402 采纳（P0） |
| `p207-types-section-registry` | P-207 / P-402 | types.sections 补登记 100 节：100 条 skeleton 注册（types:[]）+ build-relations 生成器守卫 + 内容线按现盘 schema 填真题型（禁止伪造） | 交 P-207/P-402（Phase A 骨架、Phase B 题型） |
| `p202-section-labs-coverage` | P-205 / P-202 | 不硬绑、零新增 link：5 个数学单元只有 bindable:false 演示候选、YW/YY 无配套；新增 `section-lab-gaps.v1.json` 缺口登记 + 可选 `gapRegistryRef` | 交 P-205/P-202 裁决 |

## 边界

- 只写 `回执/P-209/互通/v4/`；不改任何目标项目、不改 v1/v2/v3、不写 content/ 应用/ 法/、不碰应试专项 v33 / pending62 / 复合卡 / 正式三源 / v2-split。
- 不部署、不打包、不改 `项目总表.json`。
- 回滚：删除本目录即完全回滚。
