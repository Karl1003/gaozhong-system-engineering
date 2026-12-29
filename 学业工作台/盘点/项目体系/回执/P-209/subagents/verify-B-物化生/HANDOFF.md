# HANDOFF · verify-B 物化生只读复核

- 状态：**完成**（2026-12-29）
- 复核对象：`回执/P-209/六科九面样板数据-v0.1.json` 中 WL-3-4、HX-1-2、SW-1-2 三条记录（27 面：filled 25 / gap 2）
- 产物：
  - `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\verify-B-物化生\findings.md`（逐节逐面结论+证据字段+问题建议）
  - 本文件 `HANDOFF.md`
- 复核方式：只读；未修改复核对象与任何来源文件；仅在本目录新建 2 个文件

## 一句话结论

27 面**无编造结论、无改数改字、无 locator 错位**；stats/卡片 ID/实验挂接/公式易错句全部可回溯；需处理的是 3 处 evidenceLevel 标注（WL 考察方向、HX/SW 涉及概念）、2 处引用与措辞瑕疵（WL 核心考察"共点"、WL 影响因素多余 ref）、1 处 gap 文案收窄（WL 两 gap 对本题真实，但节内隔离库有同考点带解析候选），另有 3 条口径/schema 提示与 1 条附带数据质量问题。

## 问题登记（10 条，详见 findings.md 第 4 节）

- P1 低-中｜WL-3-4「考察方向」标 question，实际仅用 types+qmap（应 section；"教材习题"漏引题库，补 ref 后可 mixed）
- P2 低-中｜HX-1-2「涉及概念」含 items[28] 上游/下游题级字段且引题目文件，应 mixed（现 section）
- P3 低-中｜SW-1-2「涉及概念」首句来自 items[40].text，应 mixed（现 section）
- P4 低｜WL-3-4「核心考察」"共点两力"的"共点"不在本面 refs（节级旁证在 map.down 与 WL-B01 WL-GN-049，未引）
- P5 低｜WL-3-4「影响因素」多挂 textbook-WL#TEXTBOOK-WL-143，题干无该面所用易错内容
- P6 低｜WL 两 gap 对 TEXTBOOK-WL-143 真实（hasAnswer/hasSolution=false，7 条教材题同况），但"无答案/解析可据"建议收窄为"本题及 7 条教材题"，并注明隔离库候选仅作修复参照
- P7 提示｜HX/SW「考察方向」"单选题"为 A–D+单一 ans 的结构推断，deepen item 无显式题型字段
- P8 提示｜question-map 归节归型在 evidenceLevel 图例中的归属未明确，"高中语境"等面标注口径需统一
- P9 提示｜schemaVersion 仍 v0 但新增 status/evidenceLevel/gap/sectionStats 等字段，建议确认升版或补契约
- P10 附带｜card-brief.json WL-GN-065（figure WL-06）secId 误标 WL-2-4，与 map/section-labs/WL-B01 的 WL-3-4 不一致（样本未引用，转数据维护）

## 缺口真实性与可补缺线索（findings.md 第 5 节）

- WL-3-4 本题 gap：**真实**。content 内同考点带 ans/exp 的隔离候选（未准入、未挂 question-map，不能代填本题路径）：
  - `content/quarantine/quiz/quiz.json#questions[412]` QD-WL-LX-043-15（3N/4N、夹角与合力，ans=C+exp，src=WL-GN-049）
  - `questions[413]` QD-WL-LX-045-16（平行四边形/三角形定则，ans=C+exp，src=WL-GN-051）
  - `questions[1066]` WL-TK-018（合力范围 2m≤F≤4m 主观题，ans+exp；ref-derived 官方待核）
  - `questions[201]` QJ-WL-LX-002-202（共点力/定则判断，ans=B+exp）
  - 节级资产：`content/knowledge/boards/WL-B01.json#cards[38] WL-GN-049`、`cards[40] WL-GN-051`（ex/gsrc/term 字段）；`content/knowledge/figures.json#WL-06`
  - 弱相关：guide-WL.json GUIDE-WL-M05-E01～E04（hasSolution=true/hasAnswer=false，共点力平衡综合，非 T1）
- HX-1-2：`quiz.json#questions[1033] HX-TK-004`（离子共存单选 ans=B+exp）、`[1037] HX-TK-008`（离子推断）
- SW-1-2：`quiz.json#questions[1074] SW-TK-004`、`[1078] SW-TK-008`、`[1082] SW-TK-012`、`[64] QJ-SW-XB-083-65`、`[616] QD-SW-XB-087-221`、`[882] QE-SW-XB-051-180`；主观 `[1089] SW-TK-019`（ref-derived）

## 已核验通过的关键事实

- items[28]/[40] 零基下标与 title 完全一致、无重名、无相邻错位；TEXTBOOK-WL-143 hasAnswer/hasSolution=false（144～149 同）
- 三节 question-map 条数/状态/题型分布、types 题型名、map nodes·errors 数与原文、node-card 卡片 ID（HX-GN-003/059/066/233、HX-GN-205、HX-GN-004、HX-GN-005、HX-C-0746）、section-labs（WL-06、HX-LAB-1.2/1.3、SW-01）全部一致
- 所有引用的节级易错句均逐字命中 map.json errors；汇总 52 filled / 2 gap 计数正确

## 不确定 / 待续

1. `content/exam/intents|paths|skills` 未逐目录实测（HX/SW 无 exam-chain 沿用样本说法，建议 P-206 侧确认）
2. textbook-HX/SW 题库条目是否另有答案字段未逐条实测（本次仅实测 textbook-WL 143～149）
3. quiz.json 候选除 [412]/[413] 外未全录 opts；若准入引用需再读完整字段
4. 未读 content 之外的教材源 md（TEXTBOOK-WL-143.sourceFile 指向 E 盘 `01-按教材\...\02-例题与习题.md`），不在本次授权范围
5. 本目录为新建；未触碰 verify-A 目录与其他回执文件
