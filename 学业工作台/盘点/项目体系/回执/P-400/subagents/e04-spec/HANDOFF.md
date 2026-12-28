# HANDOFF · e04-spec（P-400-E04 内容健康度看板规格）

| 字段 | 内容 |
|---|---|
| 状态 | **完成** |
| 子智能体 | e04-spec（P-400 法依程式大项目 · 只读设计子智能体） |
| 日期 | 2026-12-28 |
| 本轮完成 | 产出 `spec.md`：①目的与不做项 N1–N9（不改产品/content/法、不另立内容面、不新增一级导航、只读、不混算两本账、不手填数字）；②指标口径（activeStock 学习账 32 / 工厂账 50 分列、repairQueue 771、quarantined 12 单列、周增量 基线 9387af27 学习账 +29 / 工厂账 +50 分列、mapped 815 / unmapped 75、topics gap 398 / openSlots 97（open 85/filled 12）、按科分布六科表、辅助口径）；③首版版式（顶部三数 → 两本账 → 按科表 → 缺口队列 → 数据源与口径注记，含 `data-ch-*` 属性与不泄题号约束）；④验收判据 A1–A11 与 `sz-content-health-dashboard` Skill 草案；⑤风险与待核 R1–R8；⑥数据源与只读证据表；状态块。 |
| 产物路径 | `学业工作台/盘点/项目体系/回执/P-400/subagents/e04-spec/spec.md`、`学业工作台/盘点/项目体系/回执/P-400/subagents/e04-spec/HANDOFF.md`（仅此两件；未改任何其他文件） |
| 未完成与下一步 | 1) 周增量口径（R1）待主对话裁定：基线 commit `9387af27`（2026-12-21）、两本账分列、窗口是否改滚动 7 天/自然周；本子智能体无 bash，未用 git 命令核实 9387af27，仅以 `工作台账/工作流运行.jsonl` 2026-12-21 记录 `head=9387af27` 旁证。2) 现有内容工厂面板已跨账并列（activeStock 50 工厂 + repairQueue 771 学习），是否改造由主线裁定（R2）。3) 卡片总数四套口径待 P-403 裁定，首版看板不显示（R3）。4) unmapped 分科数（SX 16 是否含 2 道坏题）未逐条复核，实现前按 `unmapped[].subject` 复算（R5）。5) `sz-content-health-dashboard` 仅建议，未落 SKILL.md 文件、未查 `platform-skill-router` 与开源借鉴（无网络），待主对话决定是否落盘并补 `sourceRefs`。6) 产品实现（`应用/src` 面板 + `check-content-health.mjs`）不在本子智能体写权内，待有写权者按 spec 落。7) `_子智能体台账.md` 未更新（不在本子智能体写权），由主对话登记。 |
| 下一句续跑提示词 | 「接力 e04-spec：读 `回执/P-400/subagents/e04-spec/spec.md` 与 HANDOFF.md，按主对话裁定的周增量口径与两本账分列结论修订 §2.1/§5-R1/R2，复核 unmapped 分科（按 question-map.json → unmapped[].subject 复算）与卡片口径 R3，补 `sz-content-health-dashboard` SKILL.md 草案（含 sourceRefs 与验收命令），仍只写 `回执/P-400/subagents/e04-spec/`。」 |
