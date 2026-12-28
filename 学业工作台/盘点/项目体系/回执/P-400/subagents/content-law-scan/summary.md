# P-400 内容工厂/准入与法区只读梳理（主对话落盘版）

- 项目号：P-400 法依程式-大项目
- 来源：子智能体 `content-law-scan` 回报（工具预算耗尽未自行落盘）；主对话据其回报落盘，并对标注「主对话已核」的条目做了直接读取复核
- 日期：2026-12-28
- 性质：只读草案；不改状态、总表、产品、法、content

## A. 法区总览（主对话已读 `法治总览.md`）

| 文件 | 版本/日期 | 要点 |
|---|---|---|
| `学业工作台/法/下位法/法治总览.md` | v1.1（2026-12-11） | 唯一接读入口；现行 7 法 148 条：工程立法法 v2.2(24)、守宪与回执法 v2.4(17)、裁定法 v2.4(14)、测试与验收法 v2.5(28)、外包交付法 v2.5(24)、更新与版本演进法 v2.3(21)、数据接口与信息治理法 v2.4(20)；配套台账 10 件；**台账不作判据**；一次复查四问（空转/冲突/过期/无接口）；执行器在 `法/执行器/`（首复审审计、法治测试 9 组、`合宪自检.mjs` 5 项）；下次复审 2027-03-06。 |
| `学业工作台/法/工程宪法.md` | v3.0（2026-12-06），L0 | 主对话只读章标题（总纲/用户与执行者/方法与底线/效力位阶与冲突处理/合宪性审查与救济/修宪与工程法/附则）；未逐条读正文。 |
| `学业工作台/法/项目指令.md` | 正稿 v3.2（2026-12-06），L1 | 唯一业务纲领；主对话只读章标题（纲领路线/立目标/下定义/定边界/立判据/八项注意/机制与路径/开工必读/状态块）；未逐条读正文。 |

- 子智能体检索称 `工程宪法.md` 与 `项目指令.md` 对准入/内容工厂/sectionId/active/闸门 0 命中；主对话未逐字复核，标「待核」。内容准入与闸门的具体规则以 L2 下位法、契约和 `content/README.md` 为准；本轮未读下位法正文。

## B. 内容工厂/准入现状

1. **挂节题准入（`学业工作台/content/README.md` L82-110，主对话已核）**
   - 人工源 `content/learning/admission-status.json`，schema `learning/admission-status/v1`，契约源 `应用/contracts/learning-evidence.json#questionAdmission`。
   - 枚举 `active` / `needs-repair` / `quarantined`；`active` 须 `statusReason` + `statusUpdatedAt` + `statusEvidence` 四键全真（`readable`/`hasAnswer`/`hasSolution`/`attached`，由题库源复算）；`needs-repair` 须非空 `statusDefects`；`quarantined` 须非空 `statusQuarantineRef`；未标记＝缺省非 active。
   - 运行时 `应用/src/learning-selectors.js` 的 `questionActive(q)` 要求 `q.status === 'active'` 且无 `statusDefects`、无 `statusQuarantineRef`。
   - 当前计数（`admission-status.json` 头部，主对话已核）：total **815**，active **32**、needs-repair **771**、quarantined **12**；`statusUpdatedAt` 2026-12-27。
   - 边界：12 道导引错挂保留溯源挂载位置、题级 `quarantined`；`SW-4-1` 为节级缺口，不写题级 `statuses`；`GK2026-SX-03`、`GK2026-SX-15` 在 `unmapped`，不写入 `admission-status.json`，禁挂节禁练用。
2. **内容工厂第一批 50 题（主对话已核）**
   - 源：`content/content-factory/batch-20261227-A.json`，schema `content-factory/batch/v1`，batchId `2026-12-27-A`，ruleId `CF-ADMIT-01`，version 1.0.0。
   - `counts`: batch **50** / active **50** / sampled **10** / auditPassed **10** / auditFailed **0**；`legacy`: total 815 / active 32 / needsRepair 771 / quarantined 12；`skippedExistingActive` 3。
   - 每卡含 `sourceRef`、`sourceSha256`、`itemSha256`、`readable`、`hasAnswer`、`hasSolution`、`attached`、`attachedNote` 等；`attachedNote` 写「未挂学习节索引」；主对话在 batch 文件中检索 `sectionId` **0 命中**。
3. **闸门现状（主对话已核）**
   - `应用/scripts/check-all.ps1` 共 **28** 步（L11-38），**不含** `check-content-factory`（检索 0 命中）。
4. **已暴露缺口**
   - 工厂 50 条 active 全部未挂学习节索引（无 sectionId），与 `admission-status.json` 的 active 32 不是同一本账；`activeStock` 不代表「可学内容」。
   - 任何 active 必须带 `sectionId` + `evidenceMode`（子智能体引产品评审 P0-3；主对话未直读该评审件，标「待核」）；无挂节 active 目标为 0。
   - 引擎 `validateCard` 未校验 `sectionId`/`evidenceMode`，且 `check-content-factory` 未进 `check-all.ps1`，「active⇒sectionId」目前无脚本闸门（子智能体核对；主对话只核了 check-all 不含该脚本）。

## C. 给 P-401 首棒可用的输入与验收口径

- **输入**：`content/learning/admission-status.json`；`content/learning/question-map.json` `counts.byStatus`；`content/content-factory/batch-20261227-A.json`；`应用/contracts/learning-evidence.json#questionAdmission`；`应用/src/learning-selectors.js` `questionActive`；`应用/scripts/check-all.ps1`；`content/README.md`。
- **首棒范围**：只读盘点三张表——① active 无 sectionId（32 与 50 分列）；② 坏资源/坏链（12 quarantined、unmapped SX-03/SX-15、SW-4-1 节级缺口）；③ 来源缺失；再出 50 高频题准入方案。不改全库、不删原始数据、不编造 sectionId。
- **验收口径**：① 每条 active 有 sectionId、来源、校验记录；② 50 条完成准入且抽检 10 条通过；③ 无 sectionId 的 active 被挂节或转出；④ 原有数据可回滚；⑤ 工厂 50 条与学习 active 32 分列陈述，不混算。

## D. 给 P-404 盘点不得删改的红线

1. 只读盘点 28 项 `check-all.ps1`；不一次删除闸门；不以回执绿替代能用；不替验收线作终判；新闸门必配一退。
2. 不改 `check-all.ps1`、`check-*.mjs`、产品代码、content、法、总表、D 盘数据；不打包、不部署。
3. 准入数据红线：不删 12 道 quarantined 的溯源 entries、不改其挂载位置；不往题级 `statuses` 写 `SW-4-1` 假键；`GK2026-SX-03/SX-15` 不写入 `admission-status.json`、禁挂节禁练用；不伪造答案、不批量激活教材 needs-repair、不把工厂 50 条硬塞进 SX-4-4。
4. 台账不作判据；盘点结论须附命令/文件路径；不确定写「待核」。

## E. 待核

- 下位法正文（数据接口与信息治理法 v2.4、测试与验收法 v2.5）未读；`learning-evidence.json#questionAdmission` 正文未直读；`check-content-factory.mjs` 断言未读；产品评审 P0-3 原文未直读；`evidenceMode` 在内容工厂/准入 schema 中未检出；`content-factory.js` 渲染文案与 legacy 771 是否不一致未复核。
