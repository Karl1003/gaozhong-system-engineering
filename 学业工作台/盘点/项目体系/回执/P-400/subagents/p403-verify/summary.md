# summary · p403-verify

- 总体结论：P-403 首棒两份成果核心数字与结论基本成立（39 项核对中 PASS 37、FAIL 2、待核 2）。5 项不一致、11 项机检缺口中的 10 项、migrate-state 缺口、check-bridges 文档漂移、两套计数出处全部属实；**1 处数字错**（data schema 覆盖）与 **1 处名单口径偏差**（owner 归属文件）。
- 不一致项（首棒值 vs 实测值）：
  1. schema 覆盖：37/146、12 种、109 无 schema → **45/146、18 种、101 无 schema**（首棒漏计 8 文件）。
  2. owner 归属名单：首棒称 module-ownership 7 包带归属、learning-evidence 无 owner → 实测 module-ownership.json 无 owner 键；learning-evidence.json 有 openItems[].owner 5 处；数 11/14 不变。
  3. tri-bridge「同步」→ 实测 data/tri-bridge.js 为投影，与 contracts/tri-bridge.json 非等值。
  4. 补记：`docs/架构总纲.md` 亦为 6.0.1-M5D178（首棒只列目录总账 5.0.0-M5D115）。
- 已确认成立的关键值：tables.json 64 表/id 64 去重/无 owner/version/verifiedAt 0/64/status 全 title-extracted；data 146 文件（38/44/37/17/8/2）；contracts 14 个、version 3/14；engineering-ledger 6.0.1-M5D178 vs VERSION 6.1.0-M5D179；product-manifest 1881/1327 vs status/content 1670/1947/2072；data.js manifest 2026-12-21 vs product-manifest 2026-12-27；module-contract 22 工具（含 tool.console）vs DATA.tools 21；migrate-state workbench-state/v1 无备份/回滚验收；check-bridges.mjs 不存在且 check-all 28 步/gate-catalog 28 门均无此项；现行计数口径 = content/manifest + status.json + src/data.js（1670/1947/2072），1881/1327 仅存于 product-manifest.json 无脚本派生（1327 溯 2026-12-21 基线「真实题库 1327 题」）。
- 收口的待核项：64 表口径=建设区参考层（非运行数据表）；schema 覆盖精确值；owner 名单精确化；tri-bridge 副本性质；两套计数出处与现行口径；check-all↔gate-catalog 集合一致（28=28，无 check-bridges）；check-connect 固定样本、check-numbers/check-refs/check-architecture/check-modules 行号与覆盖范围逐条核。
- 未收口（留给有写权者）：两套计数以哪套为准的裁定；product-manifest 1881/1327 修正或补派生；engineering-ledger 重生成；目录总账/架构总纲版本更新；check-bridges 行删除或脚本补建；tri-bridge「同步」措辞。
