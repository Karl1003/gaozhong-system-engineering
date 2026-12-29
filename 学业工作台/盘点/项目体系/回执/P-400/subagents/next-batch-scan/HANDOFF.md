# HANDOFF · next-batch-scan（P-400 只读规划子智能体）

| 字段 | 内容 |
| --- | --- |
| 子智能体 | next-batch-scan（P-400 法依程式-大项目派出） |
| 日期 | 2026-12-29 |
| 状态 | **完成** |
| 本轮完成 | ① 逐项目盘点 P-401—P-407 与 P-400-E04：已完成 / 遗留待核 / 有写权者待办 / 是否阻塞（8 行表 + 跨项目共同遗留 4 条）；② 按「最小可验收、P-400 自己能做、不叫用户开小窗」筛出 5 个候选（C1—C5），并列出筛掉项及原因；③ 推荐 C1（P-401 第二轮只读复核），写清目标/输入/产物/验收命令/边界/风险/停止条件；④ 列明必须等总装 / 有写权者 / 用户口令的事项（14 行） |
| 产物路径 | `学业工作台/盘点/项目体系/回执/P-400/subagents/next-batch-scan/next.md`；本文件 `.../next-batch-scan/HANDOFF.md` |
| 写权核对 | 只写本目录两件；未改 `状态/`、`content/`、`法/`、`应用/`、任何子项目回执或 `deliverables/` 原文 |
| 未完成 / 证据缺口 | ① `deliverables/P-405/宪法与法条登记核对.md` 的「8 条待核」未逐条读原文，本件只标存在、不转述；② 各子项目 SKILL 草案是否已合入 `本地AGENTS/.skills/` 并登记名册——**未查**；③ `deliverables/P-401` 的 32 条 active 缺口明细未做（属推荐下一棒 C1）；④ 未运行 `relay-dispatch.mjs --check`（本轮无 shell 权限，且未改调度件） |
| 下一步 | 主对话二选一：(a) 采纳 C1，按 §3 发棒给新子智能体 `p401-verify`（写权限 `回执/P-400/subagents/p401-verify/`）；(b) 从 C2—C5 改选。随后由主对话汇总 `deliverables/P-401/第二轮复核.md` 并更新 `deliverables/README.md` |
| 下一句续跑提示词 | 你是 P-400 的只读复核子智能体 p401-verify。读 `学业工作台/盘点/项目体系/回执/P-400/subagents/next-batch-scan/next.md` §3（推荐下一棒 C1），只读 `deliverables/P-401/` 四个文件与 `content/learning/admission-status.json`、`question-map.json`、`content/content-factory/batch-20261227-A.json`、`content/quiz/manifest.json`、`应用/contracts/learning-evidence.json` 的 questionAdmission 段；产出 `回执/P-400/subagents/p401-verify/{verify.md,summary.md,HANDOFF.md,check-p401.mjs}`：独立复算 32/50/12/2 与 50 题分型（3/3/42/2），逐条列 32 条学习 active 的 sourceRef/sourceSha256/异源校验缺口，核对 evidenceMode 是否入契约；验收命令 `node 学业工作台/盘点/项目体系/回执/P-400/subagents/p401-verify/check-p401.mjs` 末行须 0 FAIL。只写该子目录，不改 content/法/状态/回执 P-401，不做教材归属终判。 |
