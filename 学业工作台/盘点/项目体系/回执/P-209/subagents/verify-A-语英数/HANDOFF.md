# HANDOFF · verify-A 语英数（YW-1-1 / YY-0-2 / SX-4-4）

- 状态：**完成**（只读复核已全部结束，findings.md 已落盘）
- 完成时间：2026-12-29
- 复核对象：`盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json` 中 YW-1-1、YY-0-2、SX-4-4 三条
- 产物：
  - `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\verify-A-语英数\findings.md`
  - `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\verify-A-语英数\HANDOFF.md`（本文件）

## 一句话结论

三节 27 个 filled 面**无改数/改字/虚构答案**，questionId 与 locator 全部精确，sectionStats 与结构性缺口（G01–G03/G01–G02）经全量复算和 content 全目录检索为真；共 **13 项**轻微问题：**2 项 evidenceLevel 应改 mixed**（YY-0-2 处理路径、SX-4-4 考察方向），**2 项级别口径待 schema 明确**（YY 高中语境节 id、SX 高中语境 qmap 元数据），**3 项 refs 冗余**（YW 核心考察/高中语境、YY 核心考察），**6 项措辞或推断标注问题**（YW「形近」无据、YW「板块题组条目」、YY「细节推断」归纳、SX「复合函数」命名、SX 影响因素反向推演未标注、SX「后续反函数」压缩）。

## 给主棒的处置建议（不代改，待派工）

1. 必改（证据级别）：
   - YY-0-2「处理路径」evidenceLevel: question → **mixed**（四个钟点来自 `content/knowledge/map.json#YY-0-2` nodes[3]，refs 已含 map）。
   - SX-4-4「考察方向」evidenceLevel: question → **mixed**（T2 名称来自 `content/learning/types.json#SX-4-4-T2` 与 question-map）。
2. 建议改（refs/口径）：删 YW 核心考察、YW 高中语境、YY 核心考察中正文未使用的 map ref；在九面 schema/legend 补"question-map 挂接元数据（level/status/typeId）"的 evidenceLevel 归属。
3. 建议改（措辞）：按 findings.md §4.2 表中 Y1/Y2/E3/S2/S3/S4 六条修订；其中 S2 可补 `content/knowledge/terms.json`「数学|对数」（4973–4982 行，lv B 单源待核），Y 节可补 `terms.json`「语文|意象」（6183–6192 行，引《沁园春·长沙》p.8）。
4. 缺口侧：三节均无 gap 面；YW/YY 无任何准入题或题型定义（全 content 仅 map.json 出现节 id），SX-4-4 有 29 条 active 带答案解析题（同型 T2 备选 TEXTBOOK-B-SX-416/419/420/436/444/448），9 条 needs-repair 均为 missing-answer;missing-solution，与 G02 一致。
5. 顺带发现（未改）：`map.json` 三节 `file` 指针指向的 `content/knowledge/{语文,英语,数学}/节-*.md` 均不存在（knowledge 下仅 boards、out-of-scope），建议转 P-402/P-207 核失效指针。

## 边界与不确定

- 未核验教材 PDF 实物页（不在本次来源清单）；仅核验数据对 content 字段的忠实度。
- 未复核 WL/HX/SW 三条（不在 A 组范围）；summary 计数算术自洽但未逐面验。
- 全程只读：仅在指定可写目录新建上述 2 个文件，未修改任何输入或其他目录文件。

## 待续

- 无阻塞项。若主棒修订 v0.2，可回传修订稿，A 组按 findings 13 项逐条销项复核。
