# P-209 跨项目互通与学习吸收扩展 v4 · 统一入口与可采纳落地

> 状态：available-for-consumption｜generatedAt 固定 `2027-01-01T11:00:00+08:00`｜owner：P-209 应试专项（互通 v4）
> 前置：v1 数据互通索引 / 学习吸收层 → v2 扩展索引（回炉/证据/考法）→ v3 深链/阶段包/六科/工具桥 → **v4 统一查询入口 + 提案采纳账 + 5 份字段级采用草案 + 内容资源通道**

## 一句话

v2/v3 是「按族分文件」的桥；v4 把它们合并成**一个索引、一个 CLI、一个解析器、四把键**（questionId / unitId / knowledgeId / modelId），并回答两个新问题：46 条提案谁采纳了（采纳账）、没采纳的怎么落字段（5 份采用草案 + 只读验收脚本）。**只读拼装、只提案不代改、不碰应试专项正式源。**

## 快速开始

```powershell
cd 学业工作台\盘点\项目体系\回执\P-209\互通\v4
node build.mjs            # 重建 data/* 与 reports/build-report.json（确定性）
node verify.mjs           # 89 项验收 → reports/verify-report.json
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

## 目录

| 路径 | 内容 |
| --- | --- |
| `口径-互通扩展-v4.md` | 口径：前置、边界、四件目标、五步三刀、验收标准 |
| `契约-跨项目互通-v4.md` | 消费契约：四键、字段、规则 R1–R8、退出码 |
| `data/统一查询索引-v4.json` | **统一入口**：byQuestionId 164 / byUnitId 11 / byKnowledgeId 825 / byModelId 164 + aliases + sources |
| `data/提案采纳账-v4.json` | 46 条 v2+v3 提案的现盘采纳账（26 no-active-window / 19 not-adopted / 1 partial） |
| `data/采用草案索引-v4.json` | 5 份草案状态（全 PENDING）、计数、哈希、check 末行 |
| `data/提案-其他项目-v4.json` | v4 新提案 16 条（C0 6 + C5 5 + 草案采纳 5） |
| `data/接口契约-v4.json` | 机器可读契约（lookupKeys/rules/adoptionAccount/drafts/proposals） |
| `channels/proposal-adoption/` | C0：46 条提案逐条采纳证据（76 sources、5 gaps、6 proposals） |
| `channels/content-resource/` | C5：内容/资源族通道（1211 entries：unit 11 / question 164 / knowledge 825 / resource 211；31 sources） |
| `drafts/<id>/` | 5 份字段级采用草案，每份 README + draft.json + 只读 check.mjs |
| `lookup-v4.mjs` / `adapters/unified-resolver.mjs` | CLI 与 JS 解析器 |
| `samples/` | 9 个样例（含 fixtureOnly 请求样例） |
| `reports/` | build-report.json / verify-report.json |
| `evidence/` | build / samples / verify / cli 实跑日志 |

## v4 关键数字

- 题 164：有 unitId 3（SX-06→SX-4-2、SX-13→SX-5-4、SX-19→SX-3-2）；回炉可 113；证据可 113；relation active 3；题→考法 0（不伪造）；题→考点（knowledge 层）0（不伪造）。
- 节 11：有深链 7（P-205）；有六科卡 6（P-210）；在阶段包 3（P-208）；有 P-209 live 题 3；**题∩节∩深链/卡/阶段包 交集全 0**。
- 知识 825：考法记录 825 在桥、知识层回忆单元 825 在层、题外键 0。
- 模型 164：模型层回忆单元 164、题引用 164；toolName 为自然语言，无工具 id（不臆造）。
- 采纳账 46：adopted 0 / partial 1（P-C3-05） / not-adopted 19 / no-active-window 26；needsFieldDraft 16 条挂到 5 份草案。
- 5 份草案 check：p401 0/5、p201 0/5、p208 7/14、p210 7/17、p300 7/22，全部 PENDING、exit 0、两遍一致。

## 5 份采用草案（只提案，不改目标）

| draftId | 目标 | 字段级要点 |
| --- | --- | --- |
| `p401-question-knowledge` | P-401 | 新增 `content/learning/question-knowledge-map.v1.json`（byQuestionId/byKnowledgeCardId/summary）+ question-map 指针 `questionKnowledgeRef` + build-relations.mjs 同步；空表占位不伪造映射 |
| `p201-todayplan-questionids` | P-201 | todayPlan v0.5：item 可选 `questionIds:string[]` + 可选 `p204ReasonCode`；不进必填集合，旧例照过；P-204 `toTodayPlanItems` 投影补传 |
| `p208-stage-question-pointer` | P-208 | schema 顶增可选 `p209Refs{questionIds,recallUnitIds,modelCardIds}`、passLine 可选 `questionRefs`；required 13 不动 |
| `p210-six-card-hooks` | P-210 | 六卡 v1.1 增可机读 `p209Refs`；正式卡 0/6、当前 active 题不在 6 节 → 空数组 + note，不伪造 |
| `p300-param-direct` | P-300/P-301/P-205 | openTool 透传 hash/q/preset、toolEmbedUrl 拼 fragment+query、plugin hashRoutes、P-205 links 增 idNamespace/landingStatus |

## 边界

- 只写 `回执/P-209/互通/v4/`；不改任何目标项目、不改 v1/v2/v3、不写 content/ 应用/ 法/、不碰应试专项 v33 / pending62 / 复合卡 / 正式三源 / v2-split。
- 不部署、不打包、不改 `项目总表.json`。
- 回滚：删除本目录即完全回滚。
