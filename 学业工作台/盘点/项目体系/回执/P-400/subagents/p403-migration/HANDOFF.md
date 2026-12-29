# HANDOFF · p403-migration（P-403 迁移回滚验收方案草案）

- 状态：**完成**（只读草案三文件已落盘）
- 本轮完成：
  1. 实读输入：`deliverables/P-403/引用完整性与迁移缺口.md`、`数据表与契约盘点.md`、`README.md`、`应用/scripts/migrate-state.mjs`（全文）、`应用/scripts/check-state.mjs`（全文）、`应用/contracts/learning-evidence.json`（全文）、`应用/config/state-keys.json`（全文，58 键计数实测）。
  2. 写 `方案.md`：现状摘要 / 三列验收表 A1—A14（命令｜期望退出码｜回滚判据，含临时目录样例、幂等与字节一致校验）/ 迁移台账模板（字段定义＋Markdown 表＋JSONL）/ 11 项机检缺口「只读可复跑 vs 需有写权者」/ 边界与风险 / 状态块。
  3. 写 `summary.md`（一页摘要）与本 `HANDOFF.md`。
- 产物路径（仅这三文件，均在 `学业工作台/盘点/项目体系/回执/P-400/subagents/p403-migration/`）：
  - `方案.md`
  - `summary.md`
  - `HANDOFF.md`
- 未完成与下一步（需有写权者 / 主对话）：
  1. **实跑回填**：A1—A14 命令未实测（本子智能体无执行工具）；主对话或 P-403 窗口实跑后把退出码/哈希回填 `方案.md` §3 台账模板。
  2. **脚本级备份/回滚**：若要求脚本自带 `--backup/--rollback`，须有写权者改 `migrate-state.mjs`（本轮未改）。
  3. **台账落点**：`应用/docs/迁移台账.md`（＋`.jsonl`）由有写权者定并建实体文件。
  4. **E04 状态**：`状态/P-403.json` 的 P-403-E04 仍 `待启动`，验收通过后由有写权者更新并签字。
  5. **11 项缺口修复**：全部需有写权者（补闸门/补字段/改计数/裁定口径）。
  6. **证据缺口**：未读 7 个 `check-*.mjs` 与 `validate-content.mjs` 全文；任务书路径 `应用/contracts/state-keys.json` 实为 `应用/config/state-keys.json`。
  7. 主对话验收时跑 `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`（子智能体未跑）。
- 下一句续跑提示词：
  > 接力 p403-migration：按 `学业工作台/盘点/项目体系/回执/P-400/subagents/p403-migration/方案.md` §2 在临时目录 `$env:TEMP\p403-migrate-20261229` 实跑 A1—A14，记录退出码与 SHA256 回填 §3 台账模板；如仍无写权，只回报结果并把需改脚本/契约/状态的事项列给有写权者。
