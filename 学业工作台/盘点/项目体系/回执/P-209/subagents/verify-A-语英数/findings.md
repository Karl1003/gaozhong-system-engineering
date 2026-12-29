# P-209 六科九面样板数据 v0.1 · 只读复核 findings（A 组：YW-1-1 / YY-0-2 / SX-4-4）

- 复核时间：2026-12-29
- 复核对象：`盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`（仅 YW-1-1、YY-0-2、SX-4-4 三条）
- 参照样板：`盘点/项目体系/回执/P-209/qj-sx-fx-031-37-nine-faces.v0.json`（九面顺序与字段结构一致）
- 复核方式：逐面把 text 与 refs 指向文件的原字段比对；questionId/locator 按下标与 id 实测；sectionStats 全量复算；content 目录全量检索补缺证据。**未修改任何输入文件。**
- 总结论：**无改数、改字、虚构答案/解析；三道样板题的题干、选项、答案、解析引用全部可回溯，sectionStats 数字全部吻合，结构性缺口（G01–G03）经检索为真。** 发现 **13 项**需处理：**2 项 evidenceLevel 应改 mixed**（E1、S1），**3 项 refs 冗余**（YW 核心考察、YW 高中语境、YY 核心考察），**2 项级别口径待 schema 明确**（E2、S5），**6 项轻微措辞/推断标注问题**（Y1、Y2、E3、S2、S3、S4）。

---

## 0. 来源文件与关键实测

| 简称 | 绝对路径 | 实测要点 |
| --- | --- | --- |
| deepen | `E:\高中系统工程\学业工作台\content\quarantine\quiz\deepen-KK.v1.json` | 99 items；`items[57].title` 恰为「沁园春长沙名句默写」，全库同名仅 1 条、下标 57（0 基） |
| quiz | `E:\高中系统工程\学业工作台\content\quarantine\quiz\quiz.json` | `questions[]` 中 `no=QJ-YY-YD-002-01` 唯一；type=单选，bid=YY-B02，bn=阅读理解，dim=高考·阅读，lv=易，src=英语必修第一册 PDF p.10（Welcome Unit Reading and Thinking） |
| textbook-SX | `E:\高中系统工程\学业工作台\content\quiz\banks\textbook-SX.json` | `items[]` 中 `id=TEXTBOOK-SX-57`；hasAnswer/hasSolution=true，answer/solution 与九面引用一致；sourceRef=人教A版必修第一册 4.4 对数函数 习题 第1题 |
| qmap | `E:\高中系统工程\学业工作台\content\learning\question-map.json` | 815 entries；YW-1-1=0、YY-0-2=0；SX-4-4=38（active 29 / needs-repair 9），类型 T1–T5=2/11/9/12/4；TEXTBOOK-SX-57：secId=SX-4-4、typeId=SX-4-4-T2、level=A、status=active、statusUpdatedAt=2026-12-27 |
| types | `E:\高中系统工程\学业工作台\content\learning\types.json` | sections 共 58 键，**无任何 YW\*、YY\* 节**；SX-4-4 五型名称与数据完全一致，T2=「定义域值域与图象性质」，keywords 含「定义域」，questionRule=「求定义域、值域，判断单调性与图象性质；先于解析式匹配。」 |
| node-card | `E:\高中系统工程\学业工作台\content\learning\node-card.json` | `sections` 下无 YW-1-1、YY-0-2；SX-4-4 七节点，均挂 SX-C-1225（反函数/关于 y=x 对称挂 SX-C-1227） |
| map | `E:\高中系统工程\学业工作台\content\knowledge\map.json` | YW-1-1 nodes=7/errors=3；YY-0-2 nodes=7/errors=4；SX-4-4 nodes=7/errors=4；三节 id 均存在 |
| 旁证 | `E:\高中系统工程\学业工作台\content\learning\section-labs.json` | 46 条 links 中无 YW-1-1/YY-0-2/SX-4-4（labs=[] 属实） |
| 旁证 | `E:\高中系统工程\学业工作台\content\exam\` | 仅 `intents/X-INTENT-QJ-SX-FX-031-37.json`、`paths/K-PATH-SX-0001.json`、`skills/K-SK-SX-0001|0002.json`；对三节 id、三个 questionId、「沁园春」「First Impressions」全目录 grep **0 命中** |
| 旁证 | `E:\高中系统工程\学业工作台\content\learning\admission-status.json` | 815 条状态：active 32 / needs-repair 771 / quarantined 12；TEXTBOOK-SX-57=active，reason 与 qmap 相同（2026-12-27 主线异源复核 29/29）；无 YW/YY 相关 id |

---

## 1. YW-1-1 语文《沁园春·长沙》（样板：deepen-KK.v1.json#items[57]）

**题源实测（items[57] 原文要点）**：title「沁园春长沙名句默写」；stem「补写《沁园春·长沙》名句："鹰击长空，______；万类霜天竞自由。"」；选项 A 鱼翔浅底 / B 鱼跃浅底 / C 鸟翔深底 / D 鱼游浅底；ans「A. 鱼翔浅底。原句为"鹰击长空，鱼翔浅底；万类霜天竞自由"。B 动词"跃"与原句不符；C 意象与字均错；D 动词"游"与原句不符。」；解析两步（回忆上阕写景名句→核对"翔""浅底"排除别字项）；meta「必修上册 / 第一单元 / 沁园春·长沙 ｜ 统编版语文必修上册 第一单元 沁园春·长沙；自编题，考点据目录 points ｜ 已核 ｜ 科目: 语文」。

| 面 | 结论 | 证据字段核对 | 问题/建议 |
| --- | --- | --- | --- |
| 核心考察 | PASS（附 refs 冗余，见 Y3） | 题干、ans 支持「鹰击长空→鱼翔浅底」默写与原文原字要求；refs 另列 map#YW-1-1，但正文未引用 map 任何字段 | **Y3（轻微）** evidenceLevel=question 与正文相符，但 map ref 未被使用；建议删 map ref，或补入节级信息后改 mixed |
| 考察方向 | **问题 Y1（轻微）** | 「给上句填下句」「选项以翔/跃/游等易混动词设干扰」「最常见错法把翔写成游/跃」均有 stem/ans/text 支持 | 「**形近**/近义别字辨析」中「形近」**无来源**：题源只说近义字不算对、别字项、错写"游/跃"；且翔与跃/游是**近义动词替换**，并非字形相近。建议删「形近/」，改为「近义动词（别字）辨析」 |
| 处理路径 | PASS | ①回忆上阕写景名句②核对"翔""浅底"、排除 B/C/D，与解析两步及 ans 逐字对应；B"跃"、C"鸟翔深底"、D"游"的缩写与选项一致 | 无 |
| 核心判断依据 | PASS | 「默写以教材原文为准，近义字不算对」出自题源 text「边界：默写以教材原文为准，近义字不算对」；原句与 A 项出自 ans | 无 |
| 高中语境 | PASS（附 Y2、Y3） | 统编版/必修上册/第一单元/沁园春·长沙出自 meta；「名句默写」出自 title | **Y2（轻微·措辞）**「'必修上册 / 第一单元 / 沁园春·长沙'**板块题组条目**」无对应字段——meta 是路径式字符串，不存在"板块题组"字段；且 qmap 该节 0 条，"题组条目"易被误读为 question-map 挂接。建议改为「meta 路径字段：必修上册 / 第一单元 / 沁园春·长沙」。**Y3** map ref 正文未用，处理同核心考察 |
| 涉及概念 | PASS | 「默写易错字：橘、舸、寥廓、苍茫、峥嵘；'竞'非'竟'」= map.nodes[4]（errors[0] 同文）；「上阕'看'字领起的写景层次（远近、俯仰、动静）」= nodes[2]；「借景抒情、动静结合、意象铺排、设问言志」= nodes[1]，均逐字 | evidenceLevel=section、refs 仅 map，标注正确；已注明"节级知识图，非该题解析"，归因清楚 |
| 备考提示 | PASS | 题源"最常见错法把翔写成游/跃"；map 易错字与"竞非竟"双源均落实；mixed 标注正确 | 无 |
| 主导因素 | PASS | 题干给上句、答案取决于原字"翔""浅底"，出自 stem/ans | 无 |
| 影响因素 | PASS | B/C/D 三项干扰说明与 ans 逐字一致；「竞非竟」出自 map errors[0]；mixed 正确 | 无 |

**结构性 gaps 核查（G01–G03 均为真）**：
- G01 no-question-map-entry：qmap.entries 与 unmapped（75 条）均无 YW-1-1；全 content grep「YW-1-1」仅 map.json 命中。**属实。**
- G02 no-types-definition：types.sections 58 键无任何 YW*；**属实**（不止 YW-1-1，整个语文科无题型定义）。
- G03 candidate-in-quarantine：「沁园春」在全部 content JSON 仅命中 map.json、terms.json、deepen-KK.v1.json；无其他带答案解析的语文题，题源位于 quarantine 且 meta 标"自编题/已核"。**属实。**

**点 5 可补强证据（不改，仅列）**：
- `content/knowledge/terms.json`「语文|意象」（约 6183–6192 行）：`src`=教材全文命中《沁园春·长沙》p.8 及第一单元诗歌；`gaokao` 给"意象—意境—情感"链条与意象/意境边界。可支撑「涉及概念」「备考提示」，但属术语级卡（lv=B，教材出处），非节级 nodes，引用时应与 map 节级节点区分。
- `map.json#YW-1-1` 的 `file` 字段指向 `语文/节-1-1-沁园春·长沙.md`，但 `content/knowledge/` 下只有 `boards/`、`out-of-scope/`，**该 md 不存在（失效指针）**，建议转 P-402/P-207 核查。

---

## 2. YY-0-2 英语 Reading and Thinking（样板：quiz.json#QJ-YY-YD-002-01）

**题源实测**：q=According to "First Impressions", how did Han Jing feel by the end of her first senior high school day?；opts A Still frightened and unwilling to talk… / B Worried that nobody would speak…proved correct / C No longer awkward or frightened, though she missed junior high friends / D Certain she would never make any new friend；ans=C；exp 原文：「Page 10 states she did not feel awkward or frightened at all, and she believed she would make new friends while missing junior high friends. The distractors contradict the ending: A and D keep the early anxiety, B reverses "But I was wrong". Step: track feelings at the timestamps and pick the closing state. Boundary: early-morning anxiety is a starting state, not the final feeling; inference must follow the text, not the title.」；dim/lv/bid/bn/src 见上表。

| 面 | 结论 | 证据字段核对 | 问题/建议 |
| --- | --- | --- | --- |
| 核心考察 | PASS（附 E3、E4） | 「by the end of her first senior high school day」出自 q；Han Jing、First Impressions 出自 q | **E3（轻微·归纳未标注）**「细节推断」不是题源原词：题源只有 inference（exp 末句）与 bn=阅读理解，无"细节推断"字样。建议写「阅读理解推断（inference）」或注明为题型归纳。**E4（轻微）** refs 含 map#YY-0-2 但正文未用 map 字段，建议删 map ref |
| 考察方向 | PASS | YY-B02/阅读理解、dim=高考·阅读、lv=易均为记录字段；「track feelings at the timestamps and pick the closing state」为 exp Step 原句引用 | 无 |
| 处理路径 | **问题 E1（级别标注不符，建议改 mixed）** | 「7:00 a.m. / 12:30 p.m. / 5:32 p.m. / 10:29 p.m.」**不出自 quiz 题面/解析**（exp 仅泛指 timestamps），而出自 `map.json#YY-0-2` nodes[3]「结构：按时间梳理 7:00 a.m. / 12:30 p.m. / 5:32 p.m. / 10:29 p.m.」；A/D/B 排除与选 C 出自 exp/ans | refs 已正确包含 map 与 quiz，但 evidenceLevel 标 question；按 legend（两者兼有=mixed）应改 **mixed**。另建议注明钟点来自节级知识图而非该题解析 |
| 核心判断依据 | PASS | 英文句与 exp 第一句逐字一致；"干扰项与结尾矛盾"出自 exp 第二句 | 无 |
| 高中语境 | **问题 E2（级别边界，轻微）** | PDF p.10、Welcome Unit Reading and Thinking、高考·阅读、易均出自 src/dim/lv；「YY-0-2「Reading and Thinking」」的**节 id 来自 map**（quiz src 无 YY-0-2 编号，只给 Welcome Unit 与篇名） | refs 含 map 且正文实际使用节 id/title，严格按 legend 应标 **mixed**；若把节 id 视为挂接元数据则可保留 question，但需在 legend 补口径（见 S5） |
| 涉及概念 | PASS | 「语篇：First Impressions（Han Jing's World）」= nodes[0]；情绪词 happy/anxious/excited/annoyed/frightened=nodes[4]；词汇 senior high school, anxious, impression, concentrate on, experiment=nodes[5]；anxious/impression/make a good first impression=errors[0]，逐字 | evidenceLevel=section、refs 仅 map，正确 |
| 备考提示 | PASS | 「inference must follow the text, not the title」= exp 原句；"按时间点追踪、区分开头焦虑与结尾状态"= exp Step+Boundary；「情感曲线按时间抓……不能混成一条直线」= errors[2] 的省略引用（省略号合规，未改义）；mixed 正确 | 无 |
| 主导因素 | PASS | 题干时间限定与 p.10 陈述均出自 q/exp，refs 仅 quiz，question 标注正确 | 无 |
| 影响因素 | PASS | A/D keep early anxiety、B reverses "But I was wrong"、boundary 两句均为 exp 原句；refs 仅 quiz，question 正确 | 无 |

**结构性 gaps 核查（G01–G03 均为真）**：
- G01：qmap entries/unmapped 无 YY-0-2；全 content grep「YY-0-2」仅 map.json。**属实。**
- G02：types.sections 无任何 YY*。**属实。**
- G03：「First Impressions/Han Jing/QJ-YY-YD-002-01」全 content JSON 仅 map.json 与 quarantine/quiz/quiz.json；`content/quiz/`（含 gk2026-hb-YY.json、guide-YY.json）grep「Welcome Unit」0 命中，无第二份带答案解析的同节题；exam 目录无记录。**属实。**

**点 5 可补强证据（不改，仅列）**：
- 未找到可替代样板题的"带答案+解析"可用题。
- `map.json#YY-0-2` errors[2] 另有各时段情感链（morning worried/anxious → 数学课老师友善 → 化学实验课被同桌打扰 annoyed → 晚上 confident），errors[3] 有 frightened 与 worried 程度辨析及 "I didn't feel awkward or frightened at all" 转折回顾；当前仅部分用于备考/影响面，可在处理路径/核心判断依据中显式引用。**注意：map 未把四种钟点与各情感一一绑定，引用时不要强行对位到具体时刻。**
- `map.json#YY-0-2` 的 `file` 指向 `英语/节-0-2-Reading and Thinking.md`，该文件在 `content/knowledge/` 下不存在（失效指针）。

---

## 3. SX-4-4 数学 4.4 对数函数（样板：textbook-SX.json#TEXTBOOK-SX-57）

**题源实测（items[id=TEXTBOOK-SX-57]）**：stem「求下列函数的定义域：（1）y=√（log₂x）；（2）y=√（log₀.₅（4x−3））．」；answer「（1）［1，+∞）；（2）（3/4，1］」；solution「（1）需 log₂x≥0，即 x≥1，定义域［1，+∞）．（2）需 log₀.₅（4x−3）≥0，且 4x−3＞0．由 y=log₀.₅u 递减，log₀.₅（4x−3）≥0=log₀.₅1 得 0＜4x−3≤1，即 3/4＜x≤1．」；sourceRef=人教A版必修第一册 第四章…4.4 对数函数 习题 第1题；quality=教材原题（OCR 摘录）；答案推导＋主线异源复核 2026-12-27（reviewedBy=mainline-independent）。qmap 条目：typeId=SX-4-4-T2、level=A、status=active、statusEvidence 四项 true、reason「textbook「4.4 对数函数」→ SX-4-4（节标题直接命中）；题型「定义域值域与图象性质」（关键词 定义域）」。

| 面 | 结论 | 证据字段核对 | 问题/建议 |
| --- | --- | --- | --- |
| 核心考察 | PASS（附 S2） | 两个函数、被开方数≥0、真数>0、底数 0.5∈(0,1) 递减均出自 stem/solution；refs 含 types T2 与 qmap，但正文未引用其字段 | **S2（轻微·归纳命名）**「对数型**复合函数**」在题源无原词（题干为根号套对数，题源未命名"复合函数"）。可由 `terms.json「数学\|对数」` gaokao「对数型复合函数的定义域与单调性」补证（见点 5），或改为"对数函数（根号复合）"。另：types/qmap 两个 ref 正文未用，建议精简或在正文补 T2 归属 |
| 考察方向 | **问题 S1（级别标注不符，建议改 mixed）** | 教材习题/4.4 第1题/关键词"定义域"出自 bank 与 qmap.reason；「SX-4-4-T2「定义域值域与图象性质」」出自 types.sections.SX-4-4.types[T2].name 与 qmap.typeId；"第(2)小题底数 0.5∈(0,1) 递减"出自 solution | 题型定义属 legend 的 section 来源，且 refs 含 types+qmap，evidenceLevel 应改 **mixed**（现标 question） |
| 处理路径 | PASS | 与 bank.solution 逐字一致（仅全角/标点差异）：log₂x≥0⇒x≥1；log₀.₅(4x−3)≥0 且 4x−3>0；递减化同底得 0<4x−3≤1⇒3/4<x≤1；区间［1，+∞）与 answer 一致；数学推导复核无误 | 无 |
| 核心判断依据 | PASS | 「被开方数非负」「递减不等号反向」「真数 4x−3>0」出自 solution；「解对数不等式先保证真数大于 0，再按单调性化同底」= map.errors[3]；mixed 标注与 refs（bank+map）相符 | 无 |
| 高中语境 | PASS（附 S5） | sourceRef 原文、qmap 归节 SX-4-4/题型 T2/level A/status active/2026-12-27 均与记录一致 | **S5（口径待明确，轻微）** level/status/typeId 来自 question-map 挂接元数据，legend 只定义 question（题干/答案/解析）与 section（知识图/题型/实验），未覆盖 qmap 元数据；当前标 question 可接受但建议在 schema/legend 补一句"qmap 挂接元数据视为 question 附属"或新增 mapping 级。另 map ref 正文未用（节名 bank 已有），可删 |
| 涉及概念 | **问题 S4（轻微·措辞压缩）** | 定义域 (0,+∞)、a>1 递增/0<a<1 递减、过定点 (1,0) 出自 map.nodes[1–4] 与 node-card SX-C-1225；前置 4.3 对数运算、4.2 指数函数 = map.up 原文 | 「后续 4.5 对数增长模型、**反函数**」对 map.down 有压缩：down 原文为「4.5 对数增长模型」「**反函数一般认识**」；且"反函数"本身是本节 nodes[5][6]（SX-C-1227，对应 T4），称"后续"易被误解为节外后续内容。建议照录"反函数一般认识"，并注明本节 T4 已含反函数入门 |
| 备考提示 | PASS | 「定义域 (0,+∞)，图象只在 y 轴右侧」= errors[0]；「先保证真数大于 0，再按单调性化同底」= errors[3]；"底数 0.5 递减、不等号反向"出自 solution；mixed 正确 | 无 |
| 主导因素 | PASS | 被开方数非负、真数>0、0.5 递减致不等号反向，均出自 solution；refs 仅 bank，question 正确 | 无 |
| 影响因素 | **问题 S3（轻微·推断未标注）** | 「忘记真数 4x−3>0」有 solution 条件＋map.errors[3] 支撑；「底数 0<a<1 递减却仍按递增方向解不等式」是对 solution"递减…不等号反向"的**反向推演**；「忽略根号要求被开方数≥0」是对"需 log₂x≥0"的反向推演；map.errors 未逐字列出这两条错法 | 三条"易错/干扰"中后两条属合理派生但非来源显式字段；若验收要求"只使用字段"，建议标注"（由解析条件反推）"，或补 terms.json「数学\|对数」gaokao 易错"忽略真数大于零的前提直接变形"（仅直接覆盖真数条；根号/不等号方向仍为推演） |

**结构性 gaps 核查（G01、G02 均为真）**：
- G01 no-exam-chain：`content/exam/` 仅 QJ-SX-FX-031-37 一套（1 intent + 1 path + 2 skills；contrast/format/tables 为全局表，非该题链）；grep「SX-4-4」「TEXTBOOK-SX-57」0 命中。**属实。**
- G02 needs-repair-items：38 条中 9 条 needs-repair，statusDefects **全部**为 `missing-answer;missing-solution`：TEXTBOOK-B-SX-413、429、434、TEXTBOOK-SX-60（T2），TEXTBOOK-B-SX-421、435、438（T3），TEXTBOOK-B-SX-446（T4），TEXTBOOK-SX-62（T5）。样板 TEXTBOOK-SX-57 属 29 条 active 之一（statusEvidence 四项 true）。**属实。**

**点 5 可补强证据（不改，仅列）**：
- `content/knowledge/terms.json`「数学|对数」（4973–4982 行）：gaokao 明确「对数型复合函数的定义域与单调性」「忽略真数大于零的前提直接变形」；可给 S2 命名与 S3 真数条补出处。注意该卡 lv=B、src=Wikipedia EN: logarithm（单源待二次校核），属术语级而非节级，引用需标注。
- `content/knowledge/terms.json`「数学|定义域」（约 4893–4902 行）：载体含"对数"，易错含"遗漏对数真数"，可作旁证。
- 同节可直接使用的带答案+解析题：qmap 29 条 active 均 hasAnswer/hasSolution=true；同型 T2 除样板外有 TEXTBOOK-B-SX-416、419、420、436、444、448（另有 TEXTBOOK-B-SX-413/429/434、TEXTBOOK-SX-60 为 needs-repair，不可用）。若后续要为"影响因素/备考提示"找题面级证据，可从上述 active 题取解析，无需改用隔离区题。
- `map.json#SX-4-4` 的 `file` 指向 `数学/节-4-4-对数函数.md`，该文件在 `content/knowledge/` 下不存在（失效指针）。

---

## 4. 跨节汇总

### 4.1 已核实一致的硬事实（PASS 面的共同基础）
1. 三个 questionId/locator 与来源完全一致：YW 为 `deepen-KK.v1.json#items[57]`（0 基下标实测=57，title 逐字一致且全库唯一）；YY 为 quiz.json `no=QJ-YY-YD-002-01`；SX 为 textbook-SX.json `id=TEXTBOOK-SX-57`。
2. sectionStats 全部复算无误：YW 7/3、qmap 0、types 未定义、nodeCard 0、labs 0；YY 7/4、0、未定义、0、0；SX 7/4、qmap 38（29 active/9 needs-repair；T1–T5=2/11/9/12/4）、types 5 型名称逐字一致、nodeCard 7、labs 0。
3. 三道题的答案、选项字母、解析引文、meta/src/sourceRef、qmap 状态与日期均与原文件一致；SX 处理路径与 bank.solution 逐字相符，数学推导与区间端点（3/4 开、1 闭；1 闭）复核正确。
4. 三节均无 status=gap 的**面**（9/9 filled）；JSON 内 `gaps[]` 是结构性缺口（无 qmap/types/exam-chain、隔离区候选、needs-repair），其真实性已逐条核实，无"把有证据的面误标 gap"，也无"把无据面硬填"的情况（轻微推断问题见上，均未编造数值或答案）。
5. 九面顺序、字段（status/evidenceLevel/text/refs/gap）与参照样板 `qj-sx-fx-031-37-nine-faces.v0.json` 兼容；v0.1 新增 sectionStats/gaps 属扩展字段。

### 4.2 问题清单（13 项，按建议处理优先级）

| # | 节 | 面 | 级别 | 问题 | 建议 |
| --- | --- | --- | --- | --- | --- |
| E1 | YY-0-2 | 处理路径 | 建议改 evidenceLevel | 四个时间点取自 map nodes[3]，标 question 与 refs/正文不符 | 改 mixed（refs 已含 map） |
| S1 | SX-4-4 | 考察方向 | 建议改 evidenceLevel | T2 题型名来自 types/qmap（section 源），标 question | 改 mixed |
| E2 | YY-0-2 | 高中语境 | 口径边界 | 使用 map 的节 id/title，question 与 refs 不符 | 改 mixed，或在 legend 明确"节 id 挂接元数据"归属 |
| S5 | SX-4-4 | 高中语境 | 口径待明确 | qmap 的 level/status/typeId 元数据无 evidenceLevel 口径；map ref 未用 | schema/legend 补 qmap 元数据归类；删冗余 map ref |
| Y3a | YW-1-1 | 核心考察 | refs 冗余 | refs 含 map 但正文未用 | 删 map ref 或补节级内容后改 mixed |
| Y3b | YW-1-1 | 高中语境 | refs 冗余 | 同上 | 同上 |
| E4 | YY-0-2 | 核心考察 | refs 冗余 | refs 含 map 但正文未用 | 删 map ref 或补节级内容 |
| Y1 | YW-1-1 | 考察方向 | 轻微·无据标签 | "形近"无来源，实际为近义动词替换 | 删"形近/"，改"近义动词（别字）辨析" |
| Y2 | YW-1-1 | 高中语境 | 轻微·措辞 | "板块题组条目"无字段且易与 qmap 0 条混淆 | 改"meta 路径字段" |
| E3 | YY-0-2 | 核心考察 | 轻微·归纳未标注 | "细节推断"非原词（inference/阅读理解） | 写"阅读理解推断（inference）"或注明归纳 |
| S2 | SX-4-4 | 核心考察 | 轻微·归纳命名 | "对数型复合函数"题源无原词 | 补 terms.json「数学\|对数」出处，或改"对数函数（根号复合）" |
| S3 | SX-4-4 | 影响因素 | 轻微·推断未标注 | 后两条易错为解析条件反向推演，map 未逐字列 | 标"由解析反推"或补 terms 旁证 |
| S4 | SX-4-4 | 涉及概念 | 轻微·措辞压缩 | "后续反函数"压缩 map.down"反函数一般认识"，且反函数为本节 T4 节点 | 照录原文并注明本节已含反函数入门 |

### 4.3 未发现的问题（明确排除）
- 无改数（区间、日期、计数、难度、level 均一致）、无改字（引文与选项逐字核对）、无虚构答案/解析；无张冠李戴（YY 的 A/B/C/D 排除关系、SX 的两个小题、YW 的四个选项均对应正确）。
- 未发现三节存在"带答案+解析却被标 gap 面"的情况（三节本就无 gap 面）；结构性缺口 G01–G03/G01–G02 均真实存在，未发现可直接推翻它们的 content 内证据（terms.json 为术语旁证，不构成题目或题型挂接）。

### 4.4 复核边界与不确定项
1. 教材 PDF 原页（YW 必修上册、YY 必修第一册 p.10、SX 人教A版必修第一册）不在本次 6 个来源文件内，**未对课本原文做实物核验**；本次只核验"数据是否忠实于所引用的 content 字段"。YY 时间点、SX 题干公式均以 content 内 map/bank 转录为准。
2. `content/knowledge/map.json` 三个 `file` 指针指向的节 md 缺失，无法用节 md 做第二层交叉验证（已列路径，未改动）。
3. terms.json 两条旁证为 lv=B、单源待二次校核，仅作"归纳词可补出处"建议，不建议在未校核前升级为节级证据。
4. 未复核 WL/HX/SW 三条记录（不在本组分派范围）；summary 计数 52 filled/2 gap 与六节 coverage 算术一致，但未逐面验证。
