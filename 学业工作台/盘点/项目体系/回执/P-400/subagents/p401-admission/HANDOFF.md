# HANDOFF · p401-admission · 第 1 轮

- 状态：完成（草案，待主对话复核与合并）
- 本轮完成：只读盘点 `admission-status.json`（active 32 / needs-repair 771 / quarantined 12）、`batch-20261227-A.json`（工厂 active 50，0 进学习账，50 全在 question-map unmapped）、`question-map.json`（mapped 815 / unmapped 75 / byStatus active 32）、`types.json`（58 节）、`map.json`（158 节）、`learning-evidence.json#questionAdmission`、`check-all.ps1`（28 项，无 check-content-factory）、`check-content-factory.mjs`；产出 6 个文件到本目录。
- 产物路径（均在本目录 `学业工作台/盘点/项目体系/回执/P-400/subagents/p401-admission/`）：
  - `一本账清单.md`（三张表：① 学习 active 32 无 secId=0 与工厂 active 50 无 secId=50 分列；② quarantined 12 / unmapped GK2026-SX-03、GK2026-SX-15 / SW-4-1 节级缺口；③ 学习 32 缺 sourceRef/sourceSha256/独立校验结构化记录，工厂 50 缺 statusEvidence/evidenceMode/独立校验人）
  - `50题准入方案.md`（50/50 逐题：可挂节候选 3 / 需异源校验 3 / 待补 sectionId 42 / 暂不转学习 active 2；无编造 sectionId）
  - `准入门槛与回滚.md`（G1–G6 门槛、无挂节 active=0 差距、坏链降级不删除、回滚方式、机检缺口只登记）
  - `skills/sz-content-admission-ledger/SKILL.md`（草案，成熟度：草稿；sourceRefs 已查现有 40 个技能与开源清单 17 仓，无合适，已写「已查无合适，不硬凑」）
  - `manifest.json`
  - `HANDOFF.md`
- 关键数字：学习 active 32（无 secId 0）；工厂 active 50（无 secId 50，未进学习 active）；quarantined 12；unmapped 坏题 2；SW-4-1 节级缺口 1；50 题分类 3/3/42/2。
- 未完成与下一步：
  1. 主对话复核后合并到 `回执/P-401/`（本子智能体未写 P-401 正式位与状态文件）；
  2. 教材册次归属（必修二/必修三/选择性必修）为人工判读，待学科负责人终判；
  3. `evidenceMode` 未合入契约（P-203 建议）、学习 active 32 的异源复核记录落点、D-03/D-04 闸门是否已消费契约 → 均标「待核」；
  4. 建议下一棒：把 `check-content-factory` 纳入 `check-all.ps1`（只登记，归 P-404/主线）并补 `check-admission-ledger.mjs` 只读自检脚本。
- 下一句续跑提示词：`接力 P-401：先读 回执/P-401/subagents/p401-admission/HANDOFF.md 与一本账清单.md，复核 50 题分类并合并到 回执/P-401/，更新 状态/P-401.json，跑 relay-dispatch.mjs --check。`
