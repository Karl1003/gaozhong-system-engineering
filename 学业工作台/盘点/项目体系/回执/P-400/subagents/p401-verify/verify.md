# P-401 第二轮独立只读复核报告（p401-verify）

- 复核对象：`学业工作台/盘点/项目体系/回执/P-400/deliverables/P-401/`（`一本账清单.md`、`50题准入方案.md`、`准入门槛与回滚.md`、`README.md`）
- 复核日期：2026-12-29；复核者：子智能体 `p401-verify`；性质：只读复核，未改状态/产品/content/法。
- 只读数据源：`content/learning/admission-status.json`、`content/learning/question-map.json`、`content/learning/types.json`、`content/knowledge/map.json`、`content/content-factory/batch-20261227-A.json`、`content/README.md`、`应用/contracts/learning-evidence.json`；辅以只读核对 `content/learning/section-labs.json`、`content/quiz/banks/*.json`、`应用/scripts/*`、`应用/src/*`。
- 复算脚本：同目录 `check-p401.mjs`（Node 内置模块，只读）。本次运行末行：**`100 PASS / 0 FAIL`**（exit 0）。

## 总体结论

**通过（一致）。** P-401 四项核心账目与全部关键数经独立复算与源数据一致；32 条学习 active 的缺口逐条核对与清单一致；`questionAdmission` 确无 `evidenceMode` 字段；G1—G6 与回滚口径自洽。发现 2 处「过期表述/登记性不一致」（不影响关键数），列于「不一致与观察」。

## 1) 学习准入账（复算结果）

| 项 | 清单声称 | 复算 | 判定 |
| --- | --- | --- | --- |
| total | 815 | `admission-status.counts.total=815`；`statuses` 键数 815；`question-map.entries` 815；`mapped=815` | 一致 |
| active | 32 | `statuses` 中 32 条；`question-map.counts.byStatus.active=32` | 一致 |
| needs-repair | 771 | 771 条，`statusDefects` 全部非空 | 一致 |
| quarantined | 12 | 12 条，`statusQuarantineRef` 12/12=`content/README.md`，`statusUpdatedAt` 12/12=`2026-12-25` | 一致 |
| 两账状态一致 | — | 815 条 `admission-status` 与 `question-map.entries` 键集与状态一一对应，0 条不一致 | 一致 |
| active 无 secId | 0 | 0（32/32 有 `secId`+`typeId`；secId 全 ∈ map.json 158 节 与 types.json 58 节；typeId 全 ∈ 该节 `types[].id`） | 一致 |
| active 分节 | SX-4-4=29，SX-3-2/4-2/5-4 各 1 | 同左 | 一致 |
| active 来源 | textbook-b 24 / textbook 5 / gk2026-hb 3 | 同左 | 一致 |
| active 日期 | 3×2026-12-25 + 29×2026-12-27 | 同左 | 一致 |
| active 字段 | `statusReason` 32/32 非空；`statusEvidence` 四键全 true 32/32；无 defects/quarantineRef | 同左（`statusEvidence` 仅 32 条有；`statusDefects` 仅 771 条有；`statusQuarantineRef` 仅 12 条有） | 一致 |

## 2) 内容工厂账（复算结果）

| 项 | 清单声称 | 复算 | 判定 |
| --- | --- | --- | --- |
| batch 总数 / active | 50 / 50 | `counts.batch=50`、`counts.active=50`；`items` 50 条 id 唯一，`state==active` 50/50 | 一致 |
| 无 secId | 50 | items 字段集无 `secId/sectionId/typeId`；`attachedNote` 50/50=「未挂学习节索引」 | 一致 |
| 进学习准入账 | 0/50 | `statuses` 中 0 条；`question-map.entries` 中 0 条 | 一致 |
| 在 unmapped | 50/50 | `unmapped` 75 条中 50 条命中本批（另 25 条为 SW 学科非本批）；75/75 `reason=knowledge 未命中别名表` | 一致 |
| 科目分布 | SX16/HX19/WL14/SW1 | 同左 | 一致 |
| 来源 | gk2026-hb | 50/50 | 一致 |
| admissionCard | sourceRef/sourceSha256/itemSha256 50/50；`statusEvidence` 0/50；`evidenceMode` 0/50；`independentCheck.by`=`verifiedBy`=`check-content-factory.mjs` 50/50 | 同左 | 一致 |
| 哈希复算（附加） | 清单称「与源一致（哈希复算）」 | 50/50 `sourceSha256` 与 `content/quiz/banks/gk2026-hb-{SX,HX,WL,SW}.json` 文件 sha256 一致；50/50 id 在其 sourceRef 指向的题库中可找到 | 一致 |
| audit | sampleSize 10、10/10 PASS、failed 0、每 5 题抽 1 | 同左，sampleIds 与 items[i*5] 一一对应 | 一致 |
| skippedExistingActive | GK2026-SX-06/13/19 | 3 条均为存量学习 active，且不在本批 50 内 | 一致 |

## 3) unmapped 75 与坏题 2

- `question-map.unmapped` = 75 条，全部 `reason="knowledge 未命中别名表"`。
- `GK2026-SX-03`（knowledge=`集合运算与三角函数求值`）、`GK2026-SX-15`（knowledge=`立体几何（线面平行证明与点到平面距离）`）均在 `unmapped`，均不在 `entries`、不在 `admission-status`；`content/README.md` A-05 第 3 条有登记。与清单 ②-B 一致。
- 清单 ②-C 的 SW-4-1 节级缺口核对：`map.json` 有 SW-4-1（第4章第1节 被动运输，2 节点：渗透作用/半透膜）；`section-labs.json` 有 SW-4-1 与 SW-08；`types.json.sections` 生物仅 SW-1-2/SW-5-1/SW-5-4（无 SW-4-1）；`bySection` 无 SW-4-1 键。一致。
- quarantined 12 明细（GUIDE-SX-M01-E01–E05→SX-4-1/SX-4-1-T2；M05-E01–E04→SX-4-2/SX-4-2-T1；M09-E01–E03→SX-4-2/SX-4-2-T3）与清单 ②-A 表一致，挂载仍保留在 `entries`。

## 4) 50 题分类与来源/学科分布

- 逐行解析 `50题准入方案.md` 逐题表：50 行、id 唯一、编号 1—50 连续、与 batch 50 题集合完全一致（无缺无多）；`subject`/`knowledge`/`kind` 列与 batch 50/50 一致。
- 分类计数：**可挂节候选 3**（GK2026-HX-02、GK2026-HX-05、GK2026-WL-05）/ **需异源校验 3**（GK2026-HX-03、GK2026-HX-16、GK2026-WL-12）/ **待补 sectionId 42** / **暂不转学习 active 2**（GK2026-SX-03、GK2026-SX-15）= 50。
- 候选节 id（HX-1-1、HX-4-2、WL-3-5、HX-3-1、HX-1-2、HX-4-1、HX-4-3、WL-4-2）全部真实存在于 `map.json` 与 `types.json`，标题与方案引用一致（未编造）。
- 答案字数引用核对：GK2026-HX-16 answerChars=405、GK2026-WL-12 answerChars=136，与方案表述一致。
- 来源分布：50/50 = gk2026-hb；学科分布 SX16/HX19/WL14/SW1，与 batch、`check-content-factory.mjs` 第 65 行断言一致。

## 5) 32 条学习 active 逐条：sourceRef / sourceSha256 / 结构化异源校验 / evidenceMode

（四列均核对 `admission-status.statuses` 与 `question-map.entries` 两处，均为「无字段」；`statusReason` 仅 29 条文字提「H1 合入…主线异源复核（29/29）」，3 条 gk2026-hb 为 Q4=A 四项复算文字。）

| # | 题 id | source | secId | typeId | sourceRef | sourceSha256 | 结构化异源校验 | evidenceMode | statusUpdatedAt |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | GK2026-SX-06 | gk2026-hb | SX-4-2 | SX-4-2-T2 | 无 | 无 | 无（statusReason 为 Q4=A 四项复算） | 无 | 2026-12-25 |
| 2 | GK2026-SX-13 | gk2026-hb | SX-5-4 | SX-5-4-T2 | 无 | 无 | 无（statusReason 为 Q4=A 四项复算） | 无 | 2026-12-25 |
| 3 | GK2026-SX-19 | gk2026-hb | SX-3-2 | SX-3-2-T1 | 无 | 无 | 无（statusReason 为 Q4=A 四项复算） | 无 | 2026-12-25 |
| 4 | TEXTBOOK-B-SX-411 | textbook-b | SX-4-4 | SX-4-4-T3 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 5 | TEXTBOOK-B-SX-412 | textbook-b | SX-4-4 | SX-4-4-T1 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 6 | TEXTBOOK-B-SX-414 | textbook-b | SX-4-4 | SX-4-4-T3 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 7 | TEXTBOOK-B-SX-415 | textbook-b | SX-4-4 | SX-4-4-T3 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 8 | TEXTBOOK-B-SX-416 | textbook-b | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 9 | TEXTBOOK-B-SX-417 | textbook-b | SX-4-4 | SX-4-4-T3 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 10 | TEXTBOOK-B-SX-418 | textbook-b | SX-4-4 | SX-4-4-T3 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 11 | TEXTBOOK-B-SX-419 | textbook-b | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 12 | TEXTBOOK-B-SX-420 | textbook-b | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 13 | TEXTBOOK-B-SX-422 | textbook-b | SX-4-4 | SX-4-4-T5 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 14 | TEXTBOOK-B-SX-436 | textbook-b | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 15 | TEXTBOOK-B-SX-437 | textbook-b | SX-4-4 | SX-4-4-T1 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 16 | TEXTBOOK-B-SX-439 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 17 | TEXTBOOK-B-SX-440 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 18 | TEXTBOOK-B-SX-441 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 19 | TEXTBOOK-B-SX-442 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 20 | TEXTBOOK-B-SX-443 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 21 | TEXTBOOK-B-SX-444 | textbook-b | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 22 | TEXTBOOK-B-SX-445 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 23 | TEXTBOOK-B-SX-447 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 24 | TEXTBOOK-B-SX-448 | textbook-b | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 25 | TEXTBOOK-B-SX-449 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 26 | TEXTBOOK-B-SX-450 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 27 | TEXTBOOK-B-SX-451 | textbook-b | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 28 | TEXTBOOK-SX-57 | textbook | SX-4-4 | SX-4-4-T2 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 29 | TEXTBOOK-SX-58 | textbook | SX-4-4 | SX-4-4-T3 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 30 | TEXTBOOK-SX-59 | textbook | SX-4-4 | SX-4-4-T5 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 31 | TEXTBOOK-SX-61 | textbook | SX-4-4 | SX-4-4-T5 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |
| 32 | TEXTBOOK-SX-63 | textbook | SX-4-4 | SX-4-4-T4 | 无 | 无 | 仅 statusReason 文字提「异源复核（29/29）」 | 无 | 2026-12-27 |

- 汇总：`sourceRef` 0/32、`sourceSha256` 0/32、结构化 `independentCheck` 0/32、`evidenceMode` 0/32；两账（admission-status / question-map.entries）均无这些字段。与清单 ③-A 完全一致。
- 清单 ③-B（工厂 50）核对：`statusEvidence` 0/50、`evidenceMode` 0/50、`independentCheck.by`=`verifiedBy`=`check-content-factory.mjs` 50/50、`answerCheck`/`solutionCheck` pass 50/50、`reviewedAt`=2026-12-27、`ruleId`=CF-ADMIT-01、`version`=1.0.0，全部一致。

## 6) `learning-evidence.json#questionAdmission` 是否有 `evidenceMode`

- **无**：整个契约 JSON 全文 0 次出现 `evidenceMode`；`questionAdmission.requiredFieldTable[active].required` 仅 `status/statusReason/statusUpdatedAt/statusEvidence` 四键（复算排序键：`status,statusEvidence,statusReason,statusUpdatedAt`）。
- 契约全文亦无 `sourceRef`/`sourceSha256`（G3 的这两个字段属 P-401 自设门槛，非契约必填）。
- 契约 `gateConsumption` 指 D-03 check-relations / D-04 validate-content；`currentState` 写明「2026-12-24…check-all 26 项无一读取本契约」，与门槛文件 §5 引用一致。
- P-203 建议文件存在，`evidenceMode ∈ {auto,self,none}`、缺省按 `self`、`auto` 条件与门槛文件 G5 表述一致（G5 标注「建议，未合入契约」正确）。

## 7) G1—G6 与回滚自洽（只读判断）

| 门槛 | 判据与数据核对 | 自洽性 |
| --- | --- | --- |
| G1 active⇒secId+typeId | 学习 active 32/32 满足；工厂 50/50 无 secId 且未进学习账 | 与契约 `attached` 复算口径（secId 与 typeId 非空）对齐；与回滚 §3.2「缺节→needs-repair」一致 |
| G2 契约 Q4=A 四字段 | 32/32 满足；工厂 50/50 缺 statusEvidence | 与契约 requiredFieldTable 逐字一致（含禁止同时带 defects/quarantineRef） |
| G3 来源可溯（sourceRef/sourceSha256/itemSha256） | 工厂 50/50 有且哈希复算一致；学习 active 0/32 有 | 自洽，但需注明：契约 requiredFieldTable **不含** sourceRef/sourceSha256，G3 是高于契约的 P-401 自设门槛（不是契约缺口） |
| G4 异源校验 | 工厂写/验同脚本；学习 29 条仅文字 | 与数据一致；`check-content-factory.mjs` 第 77 行确只断言 verifiedBy（已核对第 77 行） |
| G5 evidenceMode | 契约无此字段；G5 已标「建议、未合入、未定契约」 | 自洽 |
| G6 坏链/坏题不得 active | quarantined 12 隔离、SX-03/15 在 unmapped、SW-4-1 0 挂题；`questionActive` 运行时过滤已核对 | 与 `learning-selectors.js → questionActive`（要求 active 且无 defects/quarantineRef）一致 |

- 回滚口径自洽：只降级不删除（needs-repair/quarantined 保留题源与挂载）；回滚命令引用的脚本 `build-relations.mjs`/`check-relations.mjs`/`validate-content.mjs` 均存在；`build-relations.mjs` 确读 `admission-status` 并生成 `question-map` 与 `learning-index`；`content-factory.js` 有 `canTransition` 与 quarantined→drafted 仅真实来源题。
- 机检缺口登记核对：`check-all.ps1` 的 `$steps` 共 **28** 项（第 11–38 行），确无 `check-content-factory`；含 `check-relations.mjs` 与 `validate-content.mjs`。

## 8) 不一致与观察（不影响关键数）

1. **practice-bank.js「第 309 行静默回退 ids[0]」说法已过期（清单 ②-C / 准入门槛 §3.4）**：当前工作树 `应用/src/practice-bank.js` 第 309 行为 `const activeSec = refs.secId || '';`，且第 322–326 行已有「secId 指定但不在 `shard.sections` → 显式缺节分支、不再回退 ids[0]」的修复（`git status` 显示该文件为未提交修改 M；mtime 2026-12-25，早于 P-401 交付日 2026-12-28）。旧写法仅存于 HEAD 提交版。P-401 的「遗留前端缺陷」表述相对当前工作树已不成立（且行号亦不符）。
2. **content/README.md 第 88 行「当前 active 仅 GK2026-SX-06/13/19」落后于事实 active 32**：P-401 已自行登记为「只登记不改」，本复核确认为事实（非 P-401 错误）。
3. 口径备注（非错误）：《50题准入方案》「待补 sectionId」定义为「知识归属在现行必修一 map 之外（必修二/必修三/选择性必修）」，但其中 GK2026-HX-04（化学实验基本操作）、GK2026-HX-18（综合实验）归入理由是「现行必修一 map 无专节」，属定义边界略宽，建议在定义中补「或必修一 map 无专节」以免误读。
4. G3/G4 为高于契约的自设门槛（契约仅要求 G1 相关 attached 与 G2 四字段）；G5 已注明「建议」；建议 G3/G4 同法标注「自设门槛（非契约必填）」以保持口径统一。

## 9) 复算脚本与末行

- 脚本：`学业工作台/盘点/项目体系/回执/P-400/subagents/p401-verify/check-p401.mjs`（Node 内置 `fs/path/crypto/url`，只读）。
- 断言：100 条，含计数、逐条字段、哈希复算、方案表解析、契约字段、门槛/回滚可机检项；2 条 WARN 为不计入 PASS/FAIL 的观察项。
- 末行：`100 PASS / 0 FAIL`，退出码 0。
