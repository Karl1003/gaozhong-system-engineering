---
name: sz-data-contract-inventory
description: "只读盘点数据表、数据域与 contracts 契约版本/引用完整性/迁移缺口，产出可复核清单；适用于 P-403 数据契约首棒、接口审计或契约漂移排查。触发词：数据契约盘点、数据字典、引用完整性、contract inventory。"
---

# sz-data-contract-inventory

- **项目号**：P-403 数据表与接口契约（父级 P-400 法依程式）
- **成熟度**：草稿（未验收；不可冒充正式 Skill）
- **何时用**：需要盘点数据表/数据域、核对 contracts 版本与主人、检查坏引用/迁移兼容缺口时。
- **输入**：`学业工作台/应用/contracts/*.json`、`应用/data/`、`content/build/tables.json`、`应用/scripts/check-*.mjs`、`应用/docs/目录总账.md`。
- **输出**：`数据表与契约盘点.md`、`引用完整性与迁移缺口.md`、`summary.md`、`manifest.json`、`HANDOFF.md`。
- **工作流步骤**：
  1. 先核「64 张表」口径（`content/build/tables.json` vs `应用/data/` 运行数据），不硬凑。
  2. 盘点 contracts 的 schema/version/owner/生成副本一致性。
  3. 读 check-refs/check-connect/check-architecture 等脚本，列覆盖与缺口。
  4. 读 migrate-state.mjs 与 state-keys/learning-evidence 旧键兼容，列迁移/回滚缺口。
  5. 写只读草案，不修改任何 data/contracts/产品/法/状态。
- **自动化命令**：`node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`；只读检查脚本见 `引用完整性与迁移缺口.md` §4。
- **数据反馈字段**：成功/失败、卡点、样例、耗时、下一步；本轮 `p403-datacontract` 超时、`p403-datacontract-r2` 预算耗尽由主对话代写。
- **来源借鉴与许可**：已查 `学业工作台/盘点/开源项目借鉴清单-20261227.md`（无直接对应数据契约盘点工具）；无外部代码并入，`sourceRefs` 记「已查无合适，不硬凑」。
- **验收命令**：`relay-dispatch.mjs --check`；`node scripts/check-refs.mjs`、`check-connect.mjs`、`check-architecture.mjs`（在 `应用` 下）。
- **常见坑**：把「64 张建设区表」误当运行数据表；只看目录级 owner 不查文件级；把文档里的脚本当现行；未区分契约源与生成副本；未读迁移脚本就声称可回滚。
