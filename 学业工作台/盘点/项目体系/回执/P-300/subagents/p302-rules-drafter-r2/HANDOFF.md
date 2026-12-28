# HANDOFF · p302-rules-drafter-r2 · 第 2 轮（接续 p302-rules-drafter）

- 状态：完成
- 本轮完成（只补 4 件，输出 v2；v1 未覆盖）：
  1. 用 `回执/P-205/unitId-targetId-map.json` v0（13 条 links）替换 v1「样例-待映射」卡：WL-3-4 与 SX-4-4 各出真实推荐卡（`cards` / `upcoming` / `excluded`），逐条列 status 与处置。
     - WL-3-4（10 条）：可用卡 3 张 = `WL-06`(lab)、`分步演示.html#WL-06`(lab-anchor)、`实验目录.html#exp-WL-06`(lab-anchor)；「即将直达」2 条 = `物理演示.html#equilibrium`(待修，并入 lab-phy)、`71`(resource 待修)；`lab-model/graph/formula` 无配套不展示；不显示无配套文案。
     - SX-4-4（3 条）：可用卡 0 张；「即将直达」2 条 = `graph`(view=math,preset=log 待修)、`formula`(q=对数函数 待修)；`数学演示.html#explog` 待接 → 不进推荐；不显示无配套文案（可用=0 但待修>0）。
  2. 采纳 P-205 `answersForP302`：unitId＝secId；targetType 5 类（tool/lab/lab-anchor/resource/model）；params 键 view/preset/hash/q；`from` 由跳转层统一追加；无配套「判定归 P-205、展示与文案归 P-302」；5 条对齐问题全标「已答复」并注明来源（`答复-P-302对齐问题.md` §1—§5 与 map `answersForP302`）。
  3. 写入 R-03：F2 只用 可用/待修 且有 targetId 的行；待修进「即将直达」降级槽（≤2，与可用卡 ≤3 分槽）；无配套不凑数；新增 F4 同落地页去重；跳转前校验以 `check-link-targets.mjs` 为准，P-302 只读 status。
  4. 推荐区契约 v2（给 P-301）：字段与 P-205 同名（targetId/targetType/params/status/source/note）；`from` 追加规则（保留键、跳转层统一追加、不入 cards[].params、防双写、P-302 在 RecommendResult.from 透出）；params→URL 映射表；`upcoming` 降级态渲染；`excluded` 不展示。
- 产物路径（只写本目录）：
  - `回执/P-300/subagents/p302-rules-drafter-r2/P-302-推荐规则-v2-草案.md`
  - `回执/P-300/subagents/p302-rules-drafter-r2/HANDOFF.md`
- 相对 v1 关键变更：映射表首版已出（读取位按实测定稿：links/version/gaps/answersForP302）；样例卡→真实卡；F2 从「仅可用」改为「可用/待修」+ 待修降级槽；去重键改为同落地页；类型序改为 `lab > lab-anchor > tool > resource > model`（去掉 demo）；输出增 `from/upcoming/excluded/gaps`；无配套展示条件改为 可用=0 且 待修=0；对齐问题全已答复。
- 待核：
  - P-304 回执字段同名（本轮必读未含 P-304）与「放弃」判定口径 → 待核/待 P-304。
  - 类型序是否按学科加权、lab-phy/lab-catalog 是否以 tool 形态单列（与 R-03 验收信号差异，v2 §8.3 已给两方案）→ 待主对话裁定。
  - `resource` 跳转 URL 形态（映射表只给键 71，未给 URL）→ 待核（P-205/P-301）。
  - 映射表 `gaps` 透传形态、registry canonical 17 vs total 21 → 待核。
- 下一句续跑提示词：
  `继续做 p302-rules-drafter-r2，不要重新开题。先读：回执/P-300/subagents/p302-rules-drafter-r2/HANDOFF.md 与 P-302-推荐规则-v2-草案.md。本次只补：按主对话裁定结果（类型序是否加权 / lab-phy·lab-catalog 是否 tool 形态单列 / resource URL 形态）更新 v2；并核对 P-304 回执字段同名。写权不变：只写 回执/P-300/subagents/p302-rules-drafter-r2/。做完更新 HANDOFF.md，回 10 行内：状态/产物路径/未完成与下一句续跑提示词。`
