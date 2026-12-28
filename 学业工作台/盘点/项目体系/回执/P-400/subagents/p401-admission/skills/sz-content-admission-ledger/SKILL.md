---
name: sz-content-admission-ledger
description: 内容准入一本账：只读盘点 active 挂节/坏链/来源缺失，按 active⇒sectionId 与 Q4=A 口径出账与 50 题准入方案。用于内容准入、挂节审计、坏链排查、准入门槛与回滚；中英文触发词：内容准入、准入一本账、挂节、sectionId、坏链、quarantined、content admission、admission ledger。
---

# sz-content-admission-ledger · 内容准入一本账（草案）

- **项目号**：P-401 内容工厂与准入一本账（父级 P-400 法依程式-大项目）
- **成熟度**：草稿（未验收；未合入 `本地AGENTS/.skills/`，未登记名册；落盘位置：`回执/P-401/skills/sz-content-admission-ledger/SKILL.md` 验收通过后由有写权者合入）
- **版本**：v0.1.0（2026-12-28，首稿，基于子智能体 p401-admission 只读盘点）

## 何时用

- 需要盘「哪些 active 没挂节、哪些题是坏链/坏题、哪些缺来源或校验记录」时；
- 需要把内容工厂批次（`content/content-factory/batch-*.json`）与学习准入账（`content/learning/admission-status.json`）对账、出逐题准入处置时；
- 改 `admission-status.json` / `types.json` 之前做准入前检查，或改后复核「无挂节 active = 0」时。
- 不做：写题/修题内容、批量激活 needs-repair、改契约或产品代码。

## 输入

| 输入 | 用途 |
| --- | --- |
| `学业工作台/content/learning/admission-status.json` | 学习准入人工源：counts/statuses（status 族字段） |
| `学业工作台/content/content-factory/batch-*.json` | 工厂批次：items/state/admissionCard/counts/audit |
| `学业工作台/content/learning/question-map.json` | 挂节记录 entries[].secId/typeId、byStatus、unmapped、bySection |
| `学业工作台/content/learning/types.json` | 合法节与题型清单（sections → types[].id） |
| `学业工作台/content/knowledge/map.json` | 教材节真值（节 id/标题/节点） |
| `学业工作台/content/README.md` | 准入状态说明、A-05 已知错挂与边界裁定 |
| `学业工作台/应用/contracts/learning-evidence.json#questionAdmission` | 契约源：requiredFieldTable / gateAssertions / defectVocabulary |
| `学业工作台/应用/scripts/check-all.ps1`、`check-content-factory.mjs` | 机检现状与缺口核对（只读） |

## 输出

1. `一本账清单.md`：表① active 无 sectionId（**学习 active 与工厂 active 必须分列，禁止混算**）；表② 坏资源/坏链（quarantined、unmapped 坏题、节级缺口如 SW-4-1）；表③ 来源/校验记录缺失（sourceRef/sourceSha256/statusEvidence/independentCheck/evidenceMode）。
2. `50题准入方案.md`（或当批 N 题）：逐题四类处置——可挂节候选 / 需异源校验 / 待补 sectionId / 暂不转学习 active；候选节只引 map.json/types.json 现有节，不编造 sectionId，不把高三题硬挂必修一。
3. `准入门槛与回滚.md`：active⇒secId、evidenceMode、来源/校验记录、坏链降级不删除、回滚方式、机检缺口（只登记不代改）。
4. `manifest.json`、`HANDOFF.md`。

## 工作流步骤

1. 只读解析四份 JSON（admission-status / batch / question-map / types+map），先算计数：`counts.byStatus`、`entries` 实际 status 分布、batch `items[].state` 分布、`unmapped` 数，互相勾稽。
2. 表①：学习 active 逐条取 `question-map.entries[].secId/typeId`，校验非空且在 `types.json.sections` 与 `map.json` 存在；工厂 active 逐条查 `items[].admissionCard` 有无 secId、是否在 admission-status / entries / unmapped，单独计数。
3. 表②：取 `status==quarantined` 全部 id + `statusQuarantineRef` + 溯源 secId；取 `unmapped` 中 README A-05 点名的坏题；核节级缺口（map 有、types 无、bySection 无、section-labs 有）。
4. 表③：逐字段核 `sourceRef/sourceSha256/itemSha256/answerCheck/solutionCheck/independentCheck/statusEvidence/evidenceMode` 覆盖数，列缺口与证据路径。
5. 50 题分型：按 `knowledge` 与 `map.json` 节标题判归属；在现行必修一有候选节→可挂节候选/需异源校验；在必修二/必修三/选择性必修→待补 sectionId；README 判可疑→暂不转学习 active。每条写理由+依据字段。
6. 门槛与回滚：按契约 `requiredFieldTable` + `gateAssertions` 写 G1–G6；登记 `check-all.ps1` 未含 `check-content-factory` 等缺口。
7. 交主对话复核；子智能体只写 `回执/<项目号>/subagents/<name>/`，主对话合并、终判、更新状态。

## 自动化命令（验收/复核用）

```powershell
# 项目体系一致性
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
# 内容工厂首单检查（独立于生成器；注意 check-all.ps1 尚未包含它）
node "E:\高中系统工程\学业工作台\应用\scripts\check-content-factory.mjs"
# 关系索引复核（在 content 目录下运行 build-relations 后）
node "E:\高中系统工程\学业工作台\应用\scripts\check-relations.mjs"
# 内容契约
node "E:\高中系统工程\学业工作台\content\scripts\validate-content.mjs"
```

- 本轮为只读盘点，未新增自检脚本；后续可加 `回执/P-401/check-admission-ledger.mjs`（断言：学习 active 无 secId=0、工厂 active 与学习 active 分列、quarantined/unmapped 计数可复核、50 题全覆盖、无编造 secId）。

## 数据反馈字段（每次执行回传）

`成功/失败`、`卡点`、`样例`（抽 3 条证据）、`耗时`、`下一步`、`学习 active 数`、`工厂 active 数`、`无 secId 数（两账分列）`、`quarantined 数`、`unmapped 坏题数`、`节级缺口数`、`缺 statusEvidence 数`、`缺独立异源校验数`、`待补 sectionId 数`。

## 来源借鉴与许可（sourceRefs）

| 来源 | 版本/日期 | 许可 | 借用模块 | 改造边界 |
| --- | --- | --- | --- | --- |
| 本项目 `content/learning/admission-status.json`、`content/content-factory/batch-20261227-A.json`、`question-map.json`、`应用/contracts/learning-evidence.json#questionAdmission` | 2026-12-25 / 2026-12-27 | 项目内自有 | 六态、Q4=A 必填字段表、门禁断言 | 只读引用，不改契约 |
| `回执/P-203/evidence-interface-suggestion.md` | 2026-12-28 | 项目内自有 | `evidenceMode`（auto/self/none）建议字段 | 仅作建议，未合入契约，标「待核」 |
| `本地AGENTS/.skills/` 40 个现有项目技能（含 `workbench-content`） | 2026-12-28 查 | 项目内自有 | 无同名/同类准入账本技能；`workbench-content` 只管内容源流水线与 validate-content | 不复制其正文 |
| `学业工作台/盘点/开源项目借鉴清单-20261227.md`（17 个仓库） | 2026-12-27 检索 | 见清单 | 无内容准入/内容状态机/准入账本项目（OCR 类 MinerU/PaddleOCR/Pix2Text/LaTeX-OCR 属内容生产，不适用） | **已查无合适，不硬凑** |

## 验收命令（本 Skill 草案随 P-401 验收）

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
node "E:\高中系统工程\学业工作台\应用\scripts\check-content-factory.mjs"
```

验收判据：三张表齐全且计数可复核；active 32 与工厂 50 分列不混算；50 题全覆盖；无编造 sectionId；未改任何正式文件；所有结论带文件路径/字段证据，不确定写「待核」。

## 常见坑

- **混算两本账**：把 `batch.counts.active=50` 当成学习 active；学习 active 以 `admission-status.json → counts.byStatus.active`（当前 32）为准，工厂 active 只算工厂态。
- **把字段名写错**：契约挂节字段是 `secId`/`typeId`（question-map entries），不是 `sectionId`；admission-status.json 本身不存 secId。
- **把「可挂节候选」当已挂节**：候选节只能引用 map.json/types.json 现有节，须学科负责人确认主归属后才能写入。
- **高三题硬挂必修一**：高考真题知识点在必修二/必修三/选择性必修时一律「待补 sectionId」，不得塞进必修一节。
- **把 quarantined 当删除**：隔离题仍留在 `entries` 做溯源挂载，运行时不可练、不计 count/证据；降级不删除。
- **把脚本分离当异源校验**：`build-content-factory.mjs` 与 `check-content-factory.mjs` 同属一条脚本流水线，`verifiedBy` 只证明哈希一致，不等于独立校验人/异源源。
- **README 计数可能滞后**：`content/README.md` 第 88 行「active 仅 GK2026-SX-06/13/19」已落后（H1 后为 32），以 `admission-status.json → counts` 为准；不手改 README，只登记。
- **check-all 不含 check-content-factory**：不能以 `check-all.ps1` 全绿宣称内容工厂已守门；只登记缺口，不代改。
- **缺省非 active**：未标记题运行时按非 active 处理，不得伪装 active；非法枚举由闸门报错。
