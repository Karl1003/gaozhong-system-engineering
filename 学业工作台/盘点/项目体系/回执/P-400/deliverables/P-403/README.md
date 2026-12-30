# P-403 可验收成果（P-400 汇总）

- 来源：子智能体 `p403-datacontract`（前棒，E01/E02）与 `p403-datacontract-r2`（续跑，E03/E04）只读草案；主对话复核并汇总到本目录。
- 文件：`数据表与契约盘点.md`、`引用完整性与迁移缺口.md`、`skills/sz-data-contract-inventory/SKILL.md`。
- 关键结论：
  - 「64 张表」= `content/build/tables.json` 建设区 64 表（ID 唯一 64，无 owner/version，verifiedAt 0/64，status 全 title-extracted），不是运行数据表；`应用/data/` 实为 146 文件、`应用/contracts/` 14 JSON。
  - 契约：3/14 有 version（module-contract 6.1.0-M5D179、learning-evidence 1.1.1、engineering-ledger 6.0.1-M5D178 落后）；11/14 无 version、11/14 无 owner；发现计数两套并存等不一致。
  - 引用/迁移：11 项机检缺口；唯一状态迁移脚本 `migrate-state.mjs`（workbench-state/v1）无备份/回滚验收；内容层旧格式兼容待核。
  - 第二轮复核（p403-verify）：39 项核对 PASS 37 / FAIL 2 / 待核 2；修正 schema 覆盖 37/146→45/146（18 种）、无 schema 109→101；owner 名单修正（module-ownership 无 owner 键、learning-evidence 有 openItems[].owner）；tri-bridge 为生成投影非等值；补记 `docs/架构总纲.md` 也停在 6.0.1-M5D178。现行计数口径 = content/manifest + status.json + src/data.js（1670/1947/2072），1881/1327 为陈旧孤儿值。
- 边界：未改 `data/`、`contracts/`、产品、法、状态；不删表、不改大版本。
- 待核：部分 check-* 脚本全文、迁移回滚方案；两套计数已判现行口径，修正 product-manifest 属有写权者。
- C5 迁移回滚验收方案（2026-12-29，p403-migration）：`migrate-state.mjs` 现状、A1—A14「备份→迁移→回滚」命令/退出码/回滚判据（未实测）、10 字段迁移台账模板、11 项机检缺口可只读复跑分类。详见 `迁移回滚验收方案.md`。
- 新增契约登记（2026-12-30，总装清账裁决附加条件）：`新增契约登记-20261230.md` —— 本体表统一映射（`ontology-map/v0.2`）与接口契约（`human-engineering-interface/v0.2`）各补 `version` + `owner`，字段级登记到 P-403 数据字典；校验 14 项 PASS（新增 4 项 version/owner 断言）。
- 机检缺口修复优先级（2026-12-29，p403-priority）：12 行（11 缺口 + 迁移回滚）；P0 4 / P1 7 / P2 1；P0：迁移回滚证据、64 表 id 唯一、版本落后、计数两套。详见 `机检缺口修复优先级.md`。
