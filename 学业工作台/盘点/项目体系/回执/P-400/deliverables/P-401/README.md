# P-401 可验收成果（P-400 汇总）

- 来源：子智能体 `p401-admission` 草案；主对话复核并汇总到本目录。
- 文件：`一本账清单.md`、`50题准入方案.md`、`准入门槛与回滚.md`、`skills/sz-content-admission-ledger/SKILL.md`。
- 关键结论：
  - 学习准入账 active 32 / 无 secId 0；工厂批次 active 50 / 无 secId 50，0/50 进学习准入账、50/50 在 `question-map.unmapped`。两本账分列，禁止混算。
  - 坏链：12 道 quarantined；unmapped 坏题 `GK2026-SX-03`、`GK2026-SX-15`；`SW-4-1` 节级缺口。
  - 来源/校验缺口：学习 active 32 缺 `sourceRef`/`sourceSha256`/结构化异源校验记录；工厂 50 缺 `statusEvidence`、`evidenceMode`、独立校验人。
  - 50 题处置：可挂节候选 3、需异源校验 3、待补 sectionId 42、暂不转学习 active 2。
- 边界：未修改 `content/`、`应用/`、`check-all.ps1`、`状态/P-401.json`；教材归属终判归学科负责人；`evidenceMode` 未入契约，待核。
- 第二轮复核（2026-12-29，p401-verify）：关键数 815/32/771/12、50/50/12/2、50 题 3/3/42/2、32 条 active 缺口全部复算一致；`check-p401.mjs` → 100 PASS / 0 FAIL（2 WARN）。详见 `第二轮复核.md`。
- 复核注记：`practice-bank.js` 第 309 行静默回退说法相对当前工作树已过期（工作树已修复、未提交）；`content/README.md:88` 仍写 active 仅 3 条（P-401 已登记不改）。
- 50 题执行清单（2026-12-29，p401-exec）：50 行逐题表；分类 3/3/42/2；执行顺序：先 HX-02→HX-05→WL-05，再 WL-12→HX-16→HX-03（异源校验），42 题待补 sectionId，2 题暂不转。详见 `50题执行清单.md`。
