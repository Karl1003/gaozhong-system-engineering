# HANDOFF · p310-boundary-drafter-r2 · 第 2 轮

- 状态：完成（本轮 4 项补全已落 v2 草案）
- 本轮完成：
  1. 补读 `立项卡/P-313.md`、`P-314.md`、`P-315.md`、`P-317.md`（并复核 P-316），把 v1 中这四份「待核（以立项卡为准）」的边界表**校正为有卡依据**：逐条对齐范围 / 不做项 / 依赖 / 输入 / 输出 / 验收判据 / 元素号，表内新增「卡依据」列（行号来源）。卡未明文的项标「推断」或「待核」（如 P-313「11 模型」、P-314「9 模型」、P-317「46 卡映射 / 26 入口数」）。
  2. 力的合成深链候选表**对齐 P-205 映射表**（`回执/P-205/unitId-targetId-map.json` links，WL-3-4 节）：targetType 统一 `lab-anchor`（`<page>#<hash>`），逐条标 status：`物理演示.html#equilibrium`＝待修、`分步演示.html#WL-06`＝可用、`实验目录.html#exp-WL-06`＝可用、`数学演示.html#vector`＝待核（未入表）、`物理演示.html#problem`＝待核、`全真实验室.html#chem/#bio/#phy`＝待核；另列同节 `tool` / `resource` 条目（lab-phy 待修、lab-catalog 待修、lab-model/graph/formula 无配套、resource 71 待修、WL-06 卡片＝lab 可用）。已注明 `#equilibrium` 是「共点力动态平衡（拓展）」**非力的合成本体演示**（并补注 `#incline/#spring` 亦非本体演示）。
  3. 把 P-205 需求写进首棒：**R-04 → P-312 首棒要点第 9 条**（保留 `#equilibrium`、把 `#exp-WL-06` 补进 `plugin.json hashRoutes['实验目录.html']`、文案区分、如新增本体演示用新 hash 如 `#parallelogram`，含原文验收信号）；**R-06 → 新增 P-315 首棒要点第 4 条**（数学演示 `#explog` 未进 tool-index → 由 P-301 登记 `lab-math` 或 labkit 入口，P-315 配合；验收信号「待接 → 可用」）。
  4. K-01—K-06 接口表补第 2 句说明：**与 P-205 命名空间（tool / lab / lab-anchor / resource / model）不冲突**（K 接口是页内模块 API，不占 targetType）；剩余待核项保留（§6，原 8 项中第 8 项已销，新增 3 项共 11 项）。
- 产物路径（只写本目录）：
  - `回执/P-300/subagents/p310-boundary-drafter-r2/P-310-边界与接口冻结-v2-草案.md`（不覆盖 v1，含 §0 相对 v1 变更点）
  - `回执/P-300/subagents/p310-boundary-drafter-r2/HANDOFF.md`（本文件）
- 证据来源（已回读）：`立项卡/P-313/314/315/316/317.md`；`回执/P-205/unitId-targetId-map.json` links；`回执/P-205/力的合成和分解-第一条链.md`；`回执/P-205/接口需求-节上下文与深链.md`（R-01—R-07 全文）；`调度/P-310.md`。
- 未完成 / 待核（交主对话）：
  - 写权只到 `回执/P-300/subagents/p310-boundary-drafter-r2/`；未写 `回执/P-310/边界与接口冻结.md`、`调度/P-311/312/316/315.md`、`状态/P-310.json`，需主对话复核合并后落正式位。
  - §6 待核 11 项：dist/ 是否存在、`k01/*.js`、全真三 hash 实测、题图 scenarios 全表与 103 卡权威文件、K-02 落位文件与签名、K-06 校验脚本路径、lab-math 登记动作（P-301）、分步演示参数单位与 `#vector` params schema、`@info-<module>` 可达性、P-313/P-314 模型数归属、P-317 46 卡/26 入口数、P-205 targetType 命名空间枚举逐条对照（`WL-06` 条目属 `lab` 待核）。
  - 本轮工具限制：`execute_code` 未提供，全部读取改用 `read_file` / `search_files`，未影响结论。
- 下一句续跑提示词：
  ```
  继续做 p310-boundary-drafter-r2，不要重新开题。
  先读：回执/P-300/subagents/p310-boundary-drafter-r2/HANDOFF.md 与 P-310-边界与接口冻结-v2-草案.md。
  本次只补：<主对话指定的待核项，如：实测 全真 #chem/#bio/#phy 与 @info-<module> 可达性；或核 P-205 命名空间枚举逐条对照>。
  写权不变：只写 回执/P-300/subagents/p310-boundary-drafter-r2/ 草案，不改正式状态、总表、产品、法、content。
  做完更新 HANDOFF.md；回 8 行内：状态 / 产物路径 / 关键变更 / 待核。
  ```
