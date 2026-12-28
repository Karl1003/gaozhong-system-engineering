# P-403 首棒成果独立复核（p403-verify）

- 日期：2026-12-28 ｜ 复核对象：`deliverables/P-403/数据表与契约盘点.md`、`deliverables/P-403/引用完整性与迁移缺口.md`
- 方式：只读实读文件 + `execute_code` 独立复算；未运行任何构建/写入/校验脚本（脚本仅静态读源码核对行号与覆盖）。
- 结论：核心数字与结论绝大多数成立；**1 处数字错误**（data 文件 schema 覆盖 37/146 → 实测 45/146、12 种 → 实测 18 种）与 **1 处名单口径偏差**（owner 归属文件名单）；另补 2 条首棒未列事实（`docs/架构总纲.md` 也停在 6.0.1-M5D178；`tri-bridge.js` 是投影不是等值副本）。

## 核对表

| 核对项 | 首棒说法 | 独立复算 | 判定 | 证据 |
|---|---|---|---|---|
| 1. tables.json 表数 | count=64、tables 长度 64 | count=64、len=64 | PASS | `content/build/tables.json` |
| 2. tables.json id 去重 | id 去重 64（B0-S00-T01…B7-S08-T05） | 64 个 id、去重 64、无空 id | PASS | 同上，`id` 字段 |
| 3. tables.json 无 owner/version | 无 owner、无 version | 字段并集 22 个，owner 0/64、version 0/64 | PASS | 同上，字段并集统计 |
| 4. verifiedAt | 0/64 | 真值 0/64 | PASS | 同上 |
| 5. status | 全 title-extracted 64/64 | `title-extracted` 64/64 | PASS | 同上 |
| 6. 分布 | board B0=2/B1=20/B2=8/B4=13/B5=7/B6=4/B7=10；section 42；type reference23/evidence11/compare11/volatile7/insight7/decision3/index2；priority P0=14/P1=40/P2=10 | 逐项一致 | PASS | 同上 |
| 7. 字段/结构 | 22 字段、rows 64/64、headers 24/64、decisionKey 12 | 22 字段、rows 非空 64、headers 24、decisionKey=true 12 | PASS | 同上 |
| 8. tables.json 来源 | source.file=建设区/AI主题全景.html、extractedAt=2026-12-06T12:21:43.331Z、domTables=64、indexTables=64 | 一致 | PASS | 同上 `source` |
| 9. 应用/data 文件总数 | 146 | 146（递归全量） | PASS | `应用/data/` walk |
| 10. 数据域分布 | 38/44/37/17/8/2 | 根 38（37 js + build-report.json）/card-content 44/subview 37/quiz 17/taxonomy 8/subject-subtables 2 | PASS | 同上 |
| 11. data schema 覆盖 | **37/146 有 schema、12 种**（quiz-bank/v1 17、subject-taxonomy/v1 7、learning/index/v1 4、其余各 1）；109 无 schema | **45/146 有 schema、18 种**：quiz-bank/v1 17、subject-taxonomy/v1 8（含 index.js+index.json）、learning/index/v1 4、subject-subtables/v1 2、其余 14 种各 1（architecture-overview/content-factory/curriculum/final-exam/grammar/labs/map/module-contract/panel-slots/stage-pack/templates/build-data-report/learning-index-manifest/quiz-index）；**101 无 schema** | **FAIL** | 逐文件正则匹配顶层 `schema` 键（js 对象字面量与 json 顶层）；首棒漏计 8 个：taxonomy/index.json、subject-subtables/index.json、curriculum.js、final-exam.js、grammar.js、stage-pack.js、templates.js、build-report.json |
| 12. data 目录级归属 | 剥离 `应用/` 后 146/146 被 module-contract `data` 前缀命中 | 146/146 命中（`应用/data` 覆盖根与未单列子目录） | PASS | `contracts/module-contract.json` modules[].data |
| 13. src/data.js 顶层 | 12 顶层键、boards43/cards1670/tables64/sections52/tools21/methods18 | 12 键一致；boards.total 43、cards len 1670、tables.total 64、sections.total 52、tools.tools len 21（total 21）、methods.methods len 18、quiz.count 2072 | PASS | `应用/src/data.js` DATA |
| 14. contracts 数 | 14 个 JSON | 14 | PASS | `应用/contracts/` |
| 15. version 字段 | 3/14 有（module-contract 6.1.0-M5D179、learning-evidence 1.1.1、engineering-ledger 6.0.1-M5D178），11/14 无 | 顶层 `version` 字段 3/14；另 lab-modules 有 `versionSource=zones/lab/plugin.json`（无 version 值）；无 version 的 11 个：build-dag、curriculum-policy、gate-catalog、lab-modules、line-integration、module-ownership、panel-slots、performance-observation、product-manifest、sites、tri-bridge | PASS | 逐文件顶层键 |
| 16. owner 字段 | 11/14 无 owner；带归属的是 module-contract（56 模块 owner）、module-ownership（7 包）、panel-slots（16 组 owner） | **数 11/14 成立，但名单需修正**：带 `owner` 键的是 module-contract（owners+56 模块）、panel-slots（16 组）、**learning-evidence（openItems[].owner 5 处）**；**module-ownership.json 无任何 owner 键**（packages 仅 id/name/files，shared 24）；无 owner 键的 11 个：build-dag、curriculum-policy、engineering-ledger、gate-catalog、lab-modules、line-integration、module-ownership、performance-observation、product-manifest、sites、tri-bridge | **待核（名单）** | `module-ownership.json`、`learning-evidence.json` openItems |
| 17. module-contract 结构 | 56 模块、view20/tool22/subtab9/zone3/frame1/feature1；owners learning24/tooling24/governance3/shell3/shared2；版本 1.0.0×47 等；id 唯一、route 唯一 20 | 逐项一致（tool 22 含 `tool.console`；layer 实测 S2 54/S1 1/S4 1，契约定义 S1–S6） | PASS | `contracts/module-contract.json` |
| 18. 生成副本一致性 | module-contract.js 完全相等；panel-slots.js 同步；tri-bridge.js 同步 | module-contract.js 与 json 深比较相等；panel-slots.js 相等；**tri-bridge.js 与 json 非等值**（js 为投影：schemaVersion/kind/generatedFrom/sources/projections/humanSystem/gaps，bridges 项结构不同） | PASS（契约同步）/ 待核（tri-bridge「同步」应写「生成投影」） | 解析 `window.WB_*` 与 json 深比较 |
| 19. 不一致① engineering-ledger | 6.0.1-M5D178 vs VERSION 6.1.0-M5D179 | 一致；generatedAt 2026-12-26，topLevel 14/rootFiles 4/retired 4 | PASS | `contracts/engineering-ledger.json`、`应用/VERSION` |
| 20. 不一致② 目录总账 | docs/目录总账.md 5.0.0-M5D115（更新 2026-12-20） | L3 更新日期 2026-12-20、L4「对应版本：`5.0.0-M5D115`」 | PASS | `应用/docs/目录总账.md` L3—4 |
| 21. 不一致③ 两套计数 | product-manifest 1881/1327 vs status/content 1670/1947/2072 | knowledge.counts.cards 1881、questions 1327、visibleCards 1881；status.json 与 content/manifest.json：cardsInBoards 1670、cardsTotal 1947、unassigned 16、cardsOutOfScope 261、quiz 2072 | PASS | `contracts/product-manifest.json`、`status.json`、`content/manifest.json` |
| 22. 不一致④ data.js manifest 日期 | src/data.js manifest updated 2026-12-21 vs product-manifest 2026-12-27 | data.js manifest.updated=2026-12-21T23:58:14.245Z、status=generated、cards1670/questions2072；product-manifest updated=2026-12-27、status=production-m5d179 | PASS | `src/data.js` manifest、`contracts/product-manifest.json` |
| 23. 不一致⑤ 工具数 | module-contract 工具 22（含 tool.console）vs DATA.tools 21 | 22 个 tool 模块含 `tool.console`；DATA.tools 21 个 id（无 console）；`check-architecture` L86 巧传成范 18 面板含 `console` 与 `logic` | PASS | `module-contract.json`、`src/data.js`、`scripts/check-architecture.mjs` L86 |
| 24. 机检缺口 1 | validate-content 只查 id 非空与 rows 数组，check-refs 不查重复 | validate-content L180 读表、L183 `if (!t.id)`、L184 `Array.isArray(t.rows)`；check-refs L116—123 只查 sectionId/boardId，无 id 去重 | PASS | `content/scripts/validate-content.mjs`、`scripts/check-refs.mjs` |
| 25. 机检缺口 2 | 64 表无 owner/version/verifiedAt 可检 | 同第 3—4 项 | PASS | tables.json |
| 26. 机检缺口 3 | 契约版本/主人缺口无统一字段与闸门 | 同第 15—16 项；check-architecture 只读 module-contract.json 的 owners/layers 校验模块级 owner | PASS | `check-architecture.mjs` L16—36 |
| 27. 机检缺口 4 | check-architecture 只比 module-contract.js；check-modules L424—425 只比 module-contract.json | check-architecture L71 比 `mc.version === VERSION`；check-modules **L425**（单行）比 `contractDoc.version !== version`（行号 424—425 区间成立） | PASS | 两脚本源码 |
| 28. 机检缺口 5 | check-numbers 只扫 src/config 字面量，不比对契约 | check-numbers 从 src/data.js 的 `D.manifest.products` 取数生成禁用字面量正则，扫 `src`、`config`（含跳过清单）；不读 product-manifest.json | PASS | `scripts/check-numbers.mjs` L26—80 |
| 29. 机检缺口 6 | check-refs 只查引用方→工具，不查契约→DATA | check-refs L23—56 只从 DATA 引用方查 toolIds 悬空 | PASS | `check-refs.mjs` L23—56 |
| 30. 机检缺口 7 | panel-slots owner 只查非空（L75） | check-architecture L75 `every((g) => g.sel && g.item && g.owner)`，不比对 owners 名单 | PASS | `check-architecture.mjs` L73—76 |
| 31. 机检缺口 8 | 对象连接总表 L79 称 check-bridges.mjs 已入 check-all；脚本不存在、check-all 28 步无此项；check-paths 不检文档缺失脚本 | `对象连接总表.md` L79 原文含「`scripts/check-bridges.mjs` 校验 `wb-connect` 双向协议；已加入 `scripts/check-all.ps1`」；scripts 目录无 check-bridges（仅 build-tri-bridge.mjs）；check-all 28 步与 gate-catalog 28 门均无；check-paths 只查盘符绝对路径与退场路径片段，不查脚本存在性 | PASS | `docs/对象连接总表.md` L79、`scripts/` 列表、`check-all.ps1`、`check-paths.mjs` |
| 32. 机检缺口 9 | check-connect 仅 HX/WL 固定样本 | L36—58 为 `#/subject/HX`、`#/lesson/HX-1-2`、`#/board/HX-B01`、`#/card/HX-GN-001`、`#/topic/HX-T-SY`、`#/lab/WL-01` 固定断言 | PASS | `check-connect.mjs` L36—58 |
| 33. 机检缺口 10 | gate-catalog cmd 含 `<临时目录>` 占位且第 28 项缺 cwd | 第 24 门 learning-loop cmd 含 `<临时目录>/shouzhong-d05-verify`；gate-catalog 全部 28 门均只有 id/name/cmd/purpose（无 cwd 字段）；check-all 第 28 步「库同步」cwd=$root，而 gate-catalog library 门 cmd 写 `node scripts/check-library-sync.mjs`（与 $root 下实际路径 `学业工作台\应用\scripts\…` 不匹配） | PASS（口径补注） | `gate-catalog.json` gates[23]/[27]、`check-all.ps1` |
| 34. 机检缺口 11 | 109/146 data 文件无 schema/version | **101/146 无 schema**（45 有） | **FAIL** | 同第 11 项 |
| 35. 迁移脚本 | STATE_SCHEMA='workbench-state/v1'、STATE_VERSION=1；v0→v1 xy-theme→wb-settings-v1.theme day/night；高版本抛错；键排序；CLI --in/--out；无备份/回滚命令与回滚验收；无迁移台账 | 逐项一致：L6—7 常量、L25—44 迁移、L48 抛错、L51—53 排序、L70—94 CLI；无备份/回滚/台账；`content/scripts` 的 normalize-board-meta/archive-cards/park-cards/repair-cards 存在且未登记为迁移 | PASS | `scripts/migrate-state.mjs` 全文 |
| 36. 已有验证 | check-state L94—111 验证迁移可重复与导出→导入→再导出字节一致 | L94—111 构造含 `xy-theme=dark` 样本，断言 theme=night、三次导出字节一致 | PASS | `check-state.mjs` L88—112 |
| 37. 两套计数出处 | product-manifest 1881/1327 vs content/quiz 2072 | `1881`/`1327` 在应用脚本/契约/源码中**只出现于 product-manifest.json**（无脚本派生）；`1327` 可溯 `盘点/信息处理现状基线-20261221.md`「真实题库 1327 题」；product-manifest countsNote 自称「由 content/manifest.json 与 build-status.mjs 单源派生」与自身数值矛盾；`build-config.ps1` 只回写 workbench version/updated/status，不改 knowledge counts；`build-data.mjs` L439—450 用 content 覆盖 src/data.js manifest 计数（1670/2072）；`build-status.mjs` 由 content/manifest counts 生成 status.json。**现行口径 = content/manifest.json + status.json + src/data.js（1670/1947/2072）**；1881/1327 为陈旧孤儿值 | PASS（结论成立） | grep 全应用、`build-data.mjs` L386—450、`build-config.ps1` L80—92、`build-status.mjs` L7—26 |
| 38. 新发现（首棒未列） | — | `docs/架构总纲.md` 也含 `6.0.1-M5D178`（陈旧版本）；`data/tri-bridge.js` 与契约非等值（投影） | 补记 | grep、深比较 |
| 39. 新发现（首棒未列） | — | `check-modules.mjs` L387—396 已做 check-all↔gate-catalog 集合一致性校验（首棒已提，复核成立） | 补记 | `check-modules.mjs` L383—396 |

## 判定汇总

- PASS：37 项；FAIL：2 项（第 11、34 项，同一根因：data schema 覆盖计数）；待核（口径/名单）：2 项（第 16、18 项）。
- 首棒 5 项不一致全部属实；11 项机检缺口 10 项属实、1 项数字错（109 → 101）；迁移脚本与 check-bridges 漂移属实；两套计数以 content/manifest + status.json 为现行口径。

## 状态块

| 字段 | 内容 |
|---|---|
| 已用编号 | P-403 复核（不改状态） |
| 已定粒度 | 文件级 / 字段级 / 行号级 |
| 已用词表 | 首棒说法、独立复算、PASS/FAIL/待核、现行口径 |
| 已定边界 | 只读复核；只写 `subagents/p403-verify/` 三文件；未运行写入脚本 |
| 对齐声明 | 与 `deliverables/P-403/` 两份首棒件对齐；未跑 check-all |
