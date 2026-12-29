# summary · p403-migration（P-403 迁移回滚验收方案草案）

- 子智能体：`p403-migration`（P-400 法依程式 · 只读设计子智能体）｜日期：2026-12-29
- 依据：总装持续接力令（2026-12-29）任务 5 / C5 · `调度/P-400.md` 本棒第 5 项
- 产物：`回执/P-400/subagents/p403-migration/方案.md`（全文）、`summary.md`（本页）、`HANDOFF.md`
- 边界：**只读草案**，未改 `migrate-state.mjs`/契约/数据/状态/总表，未迁移数据，未落台账实体；只写本目录三文件。

## 一页结论

1. **现状**：`migrate-state.mjs` 为唯一状态迁移脚本，`STATE_SCHEMA='workbench-state/v1'`、`STATE_VERSION=1`；v0→v1 只把 `xy-theme`（light/dark）补进 `wb-settings-v1.theme`（day/night），**旧键不删**；高版本抛错；输出键排序；CLI 只读 `--in`、另写 `--out`（缺省 stdout）。**无备份、无回滚命令、无迁移台账**。`check-state.mjs` 已有「旧键迁移可重复执行」「导出→导入→再导出字节一致」两项基线（正常路径共 7 项，末行 `check-state：7 项，登记 58 键，FAIL 0`）。
2. **验收方案**：三列「命令｜期望退出码｜回滚判据」共 **A1—A14**；临时目录样例 `$env:TEMP\p403-migrate-20261229`；覆盖备份（哈希相等）、迁移（exit 0）、幂等（再迁字节一致）、回滚（还原件 SHA256＝迁移前输入）、旧数据可读（还原件再迁 exit 0）、高版本/坏输入拒迁（exit 1 且不产文件）、`check-state` 回归。
3. **台账模板**：字段 10 个（迁移 id/日期/脚本版本/输入/输出/备份路径/checks/回滚结果/执行人/备注），给 Markdown 表＋JSONL 两式；迁移 id 规则 `MIG-<YYYYMMDD>-<序号>`。
4. **11 项机检缺口**：**11/11 可只读复跑**（复核事实/计数）；**11/11 的修复、补闸门、改数据、改契约、口径裁定均需有写权者**。
5. **关键风险**：备份/回滚是**流程级**（脚本无 `--backup/--rollback`）；v0→v1 不可逆只能靠备份还原；`--out` 不得等于 `--in`；裸 `--help` 退 1（源码 L80）；本子智能体无执行工具，**全部命令未实测**。

## 期望退出码速查

| 场景 | 退出码 |
|---|---|
| 正常迁移 `--in x --out y` | 0 |
| 再迁（幂等） | 0，字节一致 |
| 高版本 `schemaVersion>1` | 1（`状态版本 N 高于当前支持版本 1`） |
| 坏 JSON / 非对象 / 缺文件 | 1（`迁移失败：…`） |
| 无参数 / 裸 `--help` | 1 |
| `--in x --help` | 0 |
| `node scripts/check-state.mjs` | 0（7 项 FAIL 0） |

## 证据与缺口

- 实读：三份 P-403 deliverable、`migrate-state.mjs` 全文、`check-state.mjs` 全文、`learning-evidence.json` 全文、`config/state-keys.json` 全文（58 键计数实测）。
- 未读：`check-refs/connect/architecture/modules/relations/paths`、`validate-content.mjs`、`check-all.ps1` 全文（缺口清单沿用 deliverable）。
- 未实测：所有命令（无执行工具）。
- 路径口误：任务书的 `应用/contracts/state-keys.json` 实际为 `应用/config/state-keys.json`。
