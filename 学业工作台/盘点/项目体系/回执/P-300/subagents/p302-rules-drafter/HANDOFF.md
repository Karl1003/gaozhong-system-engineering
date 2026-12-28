# HANDOFF · p302-rules-drafter · 第 1 轮

- 状态：完成
- 本轮完成：
  - 起草 P-302 推荐规则 v1 草案：输入 sectionId 上下文 → 输出 1—3 张推荐卡（`targetId/targetType/params/reason/status`，外层 `sectionId/cards/degraded/reason/mapVersion`）。
  - 过滤规则 F1—F5（节匹配 / status=可用 / targetType 合法 / 去重 / 相关性归映射表 source）、排序规则 S1—S4（可用优先 / 类型匹配 lab>demo>model>tool>resource / 最近使用 / targetId 字典序兜底）、上限 3 张。
  - 只读 `回执/P-205/unitId-targetId-map.json`、不维护第二份映射；首版未出（File not found，2026-12-28），已写读取适配位 `readMap()` 与三态回退（`map-not-ready` / `map-schema-mismatch` / `no-match`）。
  - 无配套文案「本节暂无配套工具/实验」+ 三条判定条件（映射表可用、过滤后 0 条、无可替代可用条目）。
  - 本地记录字段表（`sectionId`、`targetId`、`action`=打开/完成/放弃、`timestamp`；本地不联网，append-only，仅用于最近使用排序与 P-304 统计，不作掌握度证据）。
  - 给 P-301 的推荐区契约（输入 RecommendResult、渲染、事件回调、字段稳定性、职责分工）。
  - 3 张推荐卡示例全部标「样例-待映射」（WL-06 / lab-phy / lab-model，所引 id 在现行数据中存在，但映射条目待 P-205 首版确认）。
  - 对齐问题 5 条（unitId 口径 / targetType 枚举 / params 键 / 落盘与校验时机 / 无配套归属），21 个工具 id 已核（registry total=21）。
- 产物路径：
  - `回执/P-300/subagents/p302-rules-drafter/P-302-推荐规则-v1-草案.md`
  - `回执/P-300/subagents/p302-rules-drafter/HANDOFF.md`
- 未完成与下一步：
  - 待核：`回执/P-205/unitId-targetId-map.json` 首版未出（已预留读取位）；P-304 回执字段同名核对（本轮必读未含）；status 枚举与 targetType 枚举待 P-205 确认；排序「类型匹配序」待主对话裁定；「放弃」判定口径待 P-304 确认；registry 末行注 canonical 17 与 total 21 的口径差待核。
  - 下一步（归主对话）：把本草案合并进 `回执/P-302/推荐规则-v1.md`；把 §9 五条对齐问题经 P-300 转交 P-205；映射表首版落地后回填示例与字段名。
  - 本子智能体只写了 `回执/P-300/subagents/p302-rules-drafter/` 下两文件，未改其他路径。
- 下一句续跑提示词：
  `继续做 p302-rules-drafter，不要重新开题。先读：回执/P-300/subagents/p302-rules-drafter/HANDOFF.md 与 P-302-推荐规则-v1-草案.md。本次只补：若 回执/P-205/unitId-targetId-map.json 已出首版，按 §3 读取适配层核对字段与示例卡并更新草案的「样例-待映射」标注；否则只核对 P-304 回执字段同名。写权不变：只写 回执/P-300/subagents/p302-rules-drafter/ 草案，不改正式状态、总表、产品、法、content。做完更新 HANDOFF.md，回 10 行内：状态/产物路径/未完成与下一句续跑提示词。`
