# P-401 可验收成果（P-400 汇总）

- 来源：子智能体 `p401-admission` 草案；主对话复核并汇总到本目录。
- 文件：`一本账清单.md`、`50题准入方案.md`、`准入门槛与回滚.md`、`skills/sz-content-admission-ledger/SKILL.md`。
- 关键结论：
  - 学习准入账 active 32 / 无 secId 0；工厂批次 active 50 / 无 secId 50，0/50 进学习准入账、50/50 在 `question-map.unmapped`。两本账分列，禁止混算。
  - 坏链：12 道 quarantined；unmapped 坏题 `GK2026-SX-03`、`GK2026-SX-15`；`SW-4-1` 节级缺口。
  - 来源/校验缺口：学习 active 32 缺 `sourceRef`/`sourceSha256`/结构化异源校验记录；工厂 50 缺 `statusEvidence`、`evidenceMode`、独立校验人。
  - 50 题处置：可挂节候选 3、需异源校验 3、待补 sectionId 42、暂不转学习 active 2。
- 边界：未修改 `content/`、`应用/`、`check-all.ps1`、`状态/P-401.json`；教材归属终判归学科负责人；`evidenceMode` 未入契约，待核。
