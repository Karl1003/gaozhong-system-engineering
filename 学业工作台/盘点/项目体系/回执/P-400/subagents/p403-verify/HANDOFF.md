# HANDOFF · p403-verify（P-403 首棒独立复核）

- 状态：完成
- 本轮完成：只读复核 `deliverables/P-403/` 两份首棒件，独立复算 64 表口径、146 数据文件及域分布、14 契约版本/owner、5 项不一致、11 项机检缺口、migrate-state.mjs、check-bridges 漂移、两套计数出处；产出 `verify.md`（39 项核对表）与 `summary.md`。
- 产物路径：
  - `学业工作台/盘点/项目体系/回执/P-400/subagents/p403-verify/verify.md`
  - `学业工作台/盘点/项目体系/回执/P-400/subagents/p403-verify/summary.md`
  - `学业工作台/盘点/项目体系/回执/P-400/subagents/p403-verify/HANDOFF.md`
- 未完成与下一步：
  1. 首棒件两处需修订：schema 覆盖 37/146→**45/146**、12 种→**18 种**、109→**101** 无 schema（`数据表与契约盘点.md` L35、`引用完整性与迁移缺口.md` 第 11 条）；owner 归属名单改为 module-contract/panel-slots/learning-evidence 三者带 owner 键、module-ownership 无 owner 键（数 11/14 不变）。
  2. 补记两条：`docs/架构总纲.md` 也停在 6.0.1-M5D178；`data/tri-bridge.js` 为生成投影、与契约非等值（「同步」措辞需改）。
  3. 两套计数以 content/manifest + status.json + src/data.js 为现行口径，product-manifest 1881/1327 为孤儿值，需有写权者裁定修正或补派生。
  4. 未运行 check-* 脚本（只读复核纪律）；主对话验收时跑 `check-all.ps1` 与 `relay-dispatch.mjs --check`。
- 下一句续跑提示词：按 `subagents/p403-verify/verify.md` 的 FAIL/待核 4 项修订 `deliverables/P-403/` 两份首棒件（schema 覆盖 45/146·18 种·101 无 schema；owner 名单；tri-bridge 投影措辞；补记架构总纲 6.0.1-M5D178），再跑 check-all 验收。
