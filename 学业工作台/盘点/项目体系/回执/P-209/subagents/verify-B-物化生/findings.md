# P-209 第二棒「六科九面样板数据-v0.1.json」只读复核 · B 组（物化生）

- 复核时间：2026-12-29
- 复核对象：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\六科九面样板数据-v0.1.json`
  - 仅复核 `subjects[]` 中 `sectionId = WL-3-4 / HX-1-2 / SW-1-2` 三条记录（共 27 面：filled 25、gap 2）
- 九面样板参照：`回执\P-209\qj-sx-fx-031-37-nine-faces.v0.json`（faceOrder 九面顺序一致）
- 复核方式：只读解析下列来源 JSON，逐面比对 text 与 refs 指向字段；未修改任何文件
- 总评：**未发现编造结论、改数、改字或无来源推断；27 面中 22 面 PASS，3 面有 evidenceLevel 标注问题（均为低-中），2 面有引用/表述瑕疵（低），另有 2 条提示级事项。WL-3-4 两个 gap 对样板题本身真实，但 gap 文案易被读成"节内全空"，content 下存在同考点带解析的隔离库候选，建议收窄措辞（见 WL-G01 与第 5 节）。**

---

## 0. 全局机械核对（三节共用，均 PASS）

| 核对项 | 结果 | 证据 |
| --- | --- | --- |
| locator `deepen-KK.v1.json#items[28]` | PASS | 0 基下标 `items[28].title = "离子大量共存判断"`，与记录 `questionTitle` 完全一致；该文件共 99 条，无重名 title；相邻 `items[27]=胶体丁达尔效应`、`items[29]=氧化还原角色判断`，无 off-by-one 错位 |
| locator `deepen-KK.v1.json#items[40]` | PASS | `items[40].title = "原核生物判断"` 完全一致；相邻 `items[39]=最基本生命系统层次`、`items[41]=细胞学说与病毒` |
| `TEXTBOOK-WL-143` 答案标志 | PASS | `content/quiz/banks/textbook-WL.json#items[id=TEXTBOOK-WL-143]`：`hasAnswer=false`、`hasSolution=false`，且无 `answer/solution/analysis` 字段；`ocr=true`、`quality="教材原题（OCR 摘录）"`、`chapter="第三章 相互作用--力"`、`section="力的合成和分解"` |
| WL-3-4 七条教材题全缺答案 | PASS | question-map 中 WL-3-4 共 7 条（TEXTBOOK-WL-143～149），全部 `status=needs-repair`、`statusDefects=[missing-answer,missing-solution]`；题库 144～149 同样 `hasAnswer/hasSolution=false` 且无答案字段 |
| 三节 sectionStats | PASS | question-map：WL 7 条（T1=1/T2=4/T3=2，全 needs-repair）；HX 9 条（T1=3/T2=1/T3=5，全 needs-repair）；SW 5 条（T1=3/T2=1/T3=1，全 needs-repair）。types 三节各 3 个题型，名称与统计一致。map.json：WL nodes=0/errors=4、HX nodes=8/errors=4、SW nodes=0/errors=4。node-card：WL `nodes={}`、SW `nodes={}`、HX 8 个节点键。section-labs：WL-3-4→WL-06、HX-1-2→HX-LAB-1.2/1.3、SW-1-2→SW-01，均一致 |
| 汇总计数 | PASS | 三节 filled：WL 7 + HX 9 + SW 9 = 25；全稿 filledFaces=52、gapFaces=2（另四节 27），与 `summary.bySection` 一致；两个 gap 面均 `text=""`、`refs=[]` 且有 gap 说明 |
| 版本/出版者 | PASS | `textbook-WL.json` 顶层 `sourceTitle="教材例题与习题（人教A版 · 必修一/必修上）"`，支撑 WL「高中语境」"人教A版"表述（单条 item 的 sourceTitle 仅写"物理·物理-必修第一册"，出版者信息在文件顶层） |
| 隔离区状态 | PASS | items[28]/[40] 位于 `content/quarantine/quiz/deepen-KK.v1.json`，`meta` 均含"自编题……｜ 已核 ｜ 科目: 化学/生物"；question-map 815 条 entries 的 source 仅 textbook/textbook-b/guide/gk2026-hb，**不含** quarantine/deepen 题，"未准入、未挂节"表述属实 |

---

## 1. WL-3-4 物理「4 力的合成和分解」（样板题 TEXTBOOK-WL-143，7 filled / 2 gap）

样板题题干原文（`textbook-WL.json#TEXTBOOK-WL-143.stem`）：
> "有两个力, 一个是 10 N, 一个是 2 N, 它们的合力有可能等于 5 N、10 N、15 N 吗? 合力的最大值是多少?最小值是多少?"

### 1.1 逐面结论

| 面 | 结论 | 证据字段比对 |
| --- | --- | --- |
| 核心考察 | **PASS（附问题 P4）** | 10 N/2 N、5/10/15 N、最大最小值均逐字来自 `stem`；题型名 WL-3-4-T1「合力与分力的范围」来自 `types.json#sections.WL-3-4.types[id=WL-3-4-T1].name`。"共点两力"的"共点"不见于本面 refs（题干仅"有两个力"；T1 定义/关键词无"共点"），见 P4 |
| 考察方向 | **问题 P1（evidenceLevel）** | 文字"未命中作图计算与斜面分解时归入本型"对应 `WL-3-4-T1.questionRule` 原文"两个分力合力范围与极值；未命中作图计算与斜面分解时归入本型。"；关键词"合力/分力/最大值/最小值/范围"为 `T1.keywords` 子集（原表另含"有可能/为 0/为0"，省略不构成改写）。但本面 refs 只有 types+question-map，**未用题库题干/答案/解析**，按图例应标 `section`（题型定义）而非 `question`；"教材习题"四字来自题库条目 `type="教材习题"`，却未把 `textbook-WL.json#TEXTBOOK-WL-143` 列入 refs |
| 处理路径 | **PASS（gap 真实，措辞见 P6）** | 题库 `hasAnswer/hasSolution=false`；qmap `statusDefects=[missing-answer,missing-solution]`。无本题解析可派生，留 gap 符合九面题级定位 |
| 核心判断依据 | **PASS（gap 真实，措辞见 P6）** | 同上。gap 说明明确"节级易错虽给出合力范围……但未经该题解析确认，不代填"，克制且一致（同一公式在「主导因素」以节级来源+ hedge 方式使用，两处处理逻辑可自洽：gap 面要求题级直接依据，主导因素面只陈述节级背景） |
| 高中语境 | **PASS（口径备注 P8）** | "OCR 摘录""第三章 相互作用--力"来自题库 item（`ocr/quality/chapter`）；归节 WL-3-4、归型 T1 来自 qmap entry；节标题"4 力的合成和分解"与 `map.json#WL-3-4.title`、`types.json#sections.WL-3-4.title` 一致；"人教A版"见文件顶层 sourceTitle |
| 涉及概念 | **PASS** | 公式 `|F1−F2| ≤ F ≤ F1+F2`、"两分力夹角越大合力越小"逐字来自 `map.json#WL-3-4.errors[0]`（该条原文为"合力不一定大于任一分力；两分力夹角越大合力越小，范围 ……"）；"合力/分力"在 errors[0]/errors[2] 出现；T1 关键词来自 types；"node-card WL-3-4 nodes={}"与 `node-card.json#sections.WL-3-4.nodes` 完全一致。未越过来源 |
| 备考提示 | **PASS** | 三条易错分别逐字对应 `map.json#WL-3-4.errors[0]`（合力不一定大于任一分力；夹角越大合力越小；范围公式）与 `errors[1]`（"力的合成不能直接把大小相加，必须按定则作图或计算。"）；"配套实验 WL-06「验证力的平行四边形定则」"来自 `section-labs.json#links[secId=WL-3-4]` 的 `labId=WL-06`、`note` 原文。无擅加推断 |
| 主导因素 | **PASS** | 题面数值来自 `stem`；范围公式来自 `map.json#WL-3-4.errors[0]`，且明确标注"具体结论待答案/解析修复后确认"，未替本题下答案。`evidenceLevel=mixed`（题面+节级）正确 |
| 影响因素 | **PASS（引用卫生问题 P5）** | 三条均为 `errors[0]`/`errors[1]` 的同义转述（"误以为合力一定大于任一分力"对应"合力不一定大于任一分力"；"忽略夹角越大合力越小"；"当成大小直接相加"对应"不能直接把大小相加"），无新增结论。但 refs 含 `textbook-WL.json#TEXTBOOK-WL-143`，而题干不含任何易错/干扰字段，该 ref 未被实际使用 |

### 1.2 WL 四面专项结论（复核要点 1 点名）

- **主导因素**：未越界。题面事实与节级公式各有出处，且对"本题具体结论"保持待修复 hedge。
- **涉及概念**：未越界。公式、关键词、空节点卡状态均可回溯；未把 map 中 `up/down`（"共点力的平衡"等）当作本题已考内容。
- **备考提示**：未越界。errors[0]/[1] 与 WL-06 挂接均为原文。
- **影响因素**：内容未越界（转述忠实）；问题仅在多挂了一个未使用的题库 ref（P5）。

---

## 2. HX-1-2 化学「第二节 离子反应」（样板题 deepen-KK items[28]，9 filled / 0 gap）

样板题原文（`deepen-KK.v1.json#items[28]`）：
- `title`：离子大量共存判断
- `text`："离子能否大量共存，依据是是否生成沉淀、气体、弱电解质或发生氧化还原反应。 ｜ 选择给四组离子判断可共存；关键一步逐组查沉淀气体配对；最常见错法只看阳离子或只看阴离子。 ｜ stem: 下列各组离子在溶液中能大量共存的是？ ｜ 选项: A. Na⁺、Cl⁻、Ag⁺、NO₃⁻ B. H⁺、Na⁺、CO₃²⁻、Cl⁻ C. K⁺、Na⁺、NO₃⁻、SO₄²⁻ D. Ba²⁺、Na⁺、SO₄²⁻、Cl⁻ ｜ 上游：电解质与电离；下游：离子方程式书写；边界：有任一类反应发生即不能共存。"
- `ans`："C. K⁺、Na⁺、NO₃⁻、SO₄²⁻，相互之间不生成沉淀、气体或弱电解质，可大量共存。A Ag⁺ 与 Cl⁻ 生成 AgCl 沉淀；B H⁺ 与 CO₃²⁻ 反应放出 CO₂；D Ba²⁺ 与 SO₄²⁻ 生成 BaSO₄ 沉淀。 ｜ 解析: 第一步：逐组检查是否生成沉淀、气体、弱电解质或发生氧化还原。；第二步：有反应的组排除，留下无反应的一组。"
- `meta`："必修第一册 / 第一章 物质及其变化 / 第二节 离子反应 ｜ 人教版化学必修第一册 第一章 物质及其变化 · 第二节 离子反应；自编题，考点据目录 points ｜ 已核 ｜ 科目: 化学"

### 2.1 逐面结论

| 面 | 结论 | 证据字段比对 |
| --- | --- | --- |
| 核心考察 | PASS | 判据句逐字来自 `text` 首句；"四组离子中选出能大量共存的一组"来自 text 与 stem；T3 名称来自 `types.json#HX-1-2.types[id=HX-1-2-T3].name="离子共存判断"` |
| 考察方向 | PASS（提示 P7） | "逐组查沉淀气体配对""最常见错法只看阳离子或只看阴离子"逐字来自 `text`；"单选题"系由 A–D 四选项+单一 `ans=C` 推断，该 item 无显式题型字段（见 P7） |
| 处理路径 | PASS | 两步与 `ans` 中"解析"逐字一致（仅去掉分隔符与句号差异） |
| 核心判断依据 | PASS | "有任一类反应发生即不能共存"来自 `text` 边界句；A/B/D 配对与 C 组离子组成、结论均与 `ans` 完全一致；C 组"K⁺、Na⁺、NO₃⁻、SO₄²⁻"与选项 C 逐字相同。无改数 |
| 高中语境 | PASS | 册/章/节与"人教版"来自 `meta`；与 `map.json#HX-1-2.title="第二节 离子反应"` 一致 |
| 涉及概念 | **问题 P2（evidenceLevel）** | 卡片 ID 全部属实：`node-card.json#sections.HX-1-2.nodes` 中 电解质=[HX-GN-003,HX-GN-059,HX-GN-066,HX-GN-233]（"HX-GN-003 等 4 张卡"准确）、电离=[HX-GN-205]、离子反应=[HX-GN-004]、离子方程式=[HX-GN-005]、离子共存判断=[HX-C-0746]；map 8 节点名称一致。**但**"该题上游'电解质与电离'、下游'离子方程式书写'"来自题目 `text` 的"上游/下游"字段，且本面 refs 含 deepen-KK 题目文件，按图例应标 `mixed`（题目+节级卡片/知识图），现标 `section` 不符 |
| 备考提示 | PASS | 前半"逐组检查……不要只看阳离子或只看阴离子"来自 `text`；节级句"离子能否大量共存，看是否生成沉淀、气体、弱电解质（如水），或是否发生氧化还原反应"与 `map.json#HX-1-2.errors[3]` 逐字一致；`mixed` 标注正确 |
| 主导因素 | PASS | "组内任意两种离子之间是否发生反应……有任一类反应发生即不能共存"由 `text` 首句+边界句整合，未加新判据 |
| 影响因素 | PASS | "只看阳离子或只看阴离子（最常见错法）"来自 `text`；三对反应 `Ag⁺+Cl⁻→AgCl↓`、`H⁺+CO₃²⁻→CO₂↑`、`Ba²⁺+SO₄²⁻→BaSO₄↓` 是 `ans` 散文表述的化学式改写（沉淀/气体符号为标准 notation 转换），未改变物质与结论 |

### 2.2 gaps 核对

- G01 隔离区自编题：属实（路径+meta）。
- G02 9 条教材题全 needs-repair：属实（question-map 实测 9/9，缺陷均为 missing-answer、missing-solution；TEXTBOOK-HX-167～174 等）。
- G03 无 exam-chain：本次未在 `content/exam/` 发现 HX-1-2 记录（复核范围以指定来源为主，建议 P-206 回执侧再确认）。
- G04 三个空节点卡：属实，`node-card.json#HX-1-2.nodes` 中"电离方程式""自由移动的离子""原子守恒与电荷守恒"均为 `[]`。

---

## 3. SW-1-2 生物「第2节 细胞的多样性和统一性」（样板题 deepen-KK items[40]，9 filled / 0 gap）

样板题原文（`deepen-KK.v1.json#items[40]`）：
- `title`：原核生物判断
- `text`："以有无核膜包被的细胞核划分原核细胞与真核细胞；两者都有细胞膜、细胞质、核糖体，都以 DNA 为遗传物质。 ｜ 选择给生物类群判断原核生物；关键一步回忆常见原核真核类群；最常见错法把酵母菌当原核生物。 ｜ stem: 下列生物中，属于原核生物的是？ ｜ 选项: A. 酵母菌 B. 蓝细菌 C. 水稻 D. 家兔 ｜ 上游：细胞多样性；下游：各类细胞结构比较；边界：真菌、植物、动物都是真核生物。"
- `ans`："B. 蓝细菌。蓝细菌无以核膜包被的细胞核，属原核生物。A 酵母菌是真菌，C 水稻是植物，D 家兔是动物，三者都是真核生物。 ｜ 解析: 第一步：回忆划分标准：有无核膜包被的细胞核。；第二步：逐项判断类群，选出原核生物蓝细菌。"
- `meta`："必修1 / 第1章 走近细胞 / 第2节 细胞的多样性和统一性 ｜ 人教版生物必修第一册 第1章 走近细胞 · 第2节 细胞的多样性和统一性；自编题，考点据目录 points ｜ 已核 ｜ 科目: 生物"

### 3.1 逐面结论

| 面 | 结论 | 证据字段比对 |
| --- | --- | --- |
| 核心考察 | PASS | 划分标准句、四类生物（酵母菌/蓝细菌/水稻/家兔）均来自 `text`+stem；T1 名称来自 `types.json#SW-1-2.types[id=SW-1-2-T1].name="原核细胞与真核细胞的比较"` |
| 考察方向 | PASS（提示 P7） | "关键一步回忆常见原核真核类群""最常见错法把酵母菌当原核生物"逐字来自 `text`；"单选题"同为 A–D+单一 ans 推断，无显式题型字段 |
| 处理路径 | PASS | 两步与 `ans` 解析逐字一致 |
| 核心判断依据 | PASS | "蓝细菌无以核膜包被的细胞核，属原核生物；酵母菌是真菌，水稻是植物，家兔是动物，三者都是真核生物"与 `ans` 一致；"边界：真菌、植物、动物都是真核生物"来自 `text` 边界句 |
| 高中语境 | PASS | 册/章/节与"人教版"来自 `meta`；与 `map.json#SW-1-2.title="第2节 细胞的多样性和统一性"` 一致 |
| 涉及概念 | **问题 P2 同类（evidenceLevel）** | 节级三条易错均逐字来自 `map.json#SW-1-2.errors`：errors[2]"原核生物都是单细胞生物，但单细胞生物不一定是原核生物（如酵母菌、草履虫是真核生物）"、errors[3]"细菌、蓝细菌、支原体等属于原核生物；支原体是最小的原核生物。"、errors[1]"原核细胞无成形细胞核、无染色体，DNA 环状裸露；真核细胞核内 DNA 与蛋白质结合成染色体。"（样本截取前半句，无改写）。**但**首句"原核细胞与真核细胞（有无核膜包被的细胞核）"来自题目 `text`，且 refs 含 deepen-KK 题目文件，应标 `mixed` 而非 `section` |
| 备考提示 | PASS | "先记划分标准……再逐项判断类群""最常见错法把酵母菌当原核生物"来自 `text`/解析；"蓝细菌无叶绿体，但含藻蓝素和叶绿素，能进行光合作用"为 `errors[0]` 首句逐字；`mixed` 正确 |
| 主导因素 | PASS | "有无核膜包被的细胞核"标准与蓝细菌/其余三项归类均来自 `text`+`ans`，无新增 |
| 影响因素 | PASS | 选项字母 A 酵母菌、C 水稻、D 家兔与题目选项一致（B 为正确项蓝细菌，未列为干扰项，处理正确）；"最常见错法把酵母菌当原核生物"来自 `text` |

### 3.2 gaps 核对

- G01 隔离区自编题：属实。
- G02 5 条教材题全 needs-repair：属实（TEXTBOOK-SW-238～242，5/5，缺陷均为 missing-answer、missing-solution；T1=3/T2=1/T3=1 与统计一致）。
- G03 无节点卡：属实（`node-card.json#SW-1-2.nodes={}`；`map.json#SW-1-2.nodes=[]`）。
- G04 无 exam-chain：同 HX，建议 P-206 侧复核。

---

## 4. 问题清单（按严重度）

| 编号 | 级别 | 节/面 | 问题 | 建议（不代改） |
| --- | --- | --- | --- | --- |
| P1 | 低-中 | WL-3-4「考察方向」 | `evidenceLevel=question` 与实际来源不符：文字取自 `types.json` T1 的 questionRule/keywords 与 question-map 归型，未用题库题干/答案/解析；且"教材习题"出自题库 item `type` 字段但 refs 漏列 `textbook-WL.json#TEXTBOOK-WL-143` | 改为 `section`；若保留"教材习题"表述则补题库 ref 并改 `mixed` |
| P2 | 低-中 | HX-1-2「涉及概念」 | 含题目字段"上游/下游"（items[28].text）且 refs 含题目文件，却标 `section`；按本稿图例应为 `mixed` | 改 `evidenceLevel=mixed`（或把上游/下游从句中拆出、仅保留节级卡片后维持 section） |
| P3 | 低-中 | SW-1-2「涉及概念」 | 同 P2：首句划分标准来自 items[40].text，refs 含题目文件，应 `mixed` | 同 P2 |
| P4 | 低 | WL-3-4「核心考察」 | "共点两力"的"共点"不在本面 refs 指向字段（题干仅"有两个力"；T1 无"共点"）。节级确有旁证：`map.json#WL-3-4.down[0]`"共点力的平衡……"、`knowledge/boards/WL-B01.json#cards[38] WL-GN-049`（gsrc.value 含"前置是力的图示与共点力概念"），但本面未引用 | 删去"共点"二字，或补 map/board ref；不影响 10 N/2 N 等题面事实 |
| P5 | 低 | WL-3-4「影响因素」 | refs 含 `textbook-WL.json#TEXTBOOK-WL-143`，但三条内容全部来自 map.errors，题干无对应字段，属未使用引用 | 从该面 refs 移除题库条目（或在正文中说明题干仅提供情境） |
| P6 | 低（措辞/缺口真实性） | WL-3-4「处理路径」「核心判断依据」及 G01 | 两个 gap 对**样板题 TEXTBOOK-WL-143 本身真实**（无答案/解析，7 条教材题同况），但 gap 文案"无答案/解析可据"若按节理解会被读成"WL-3-4 全节无带解析题"；实际 content 隔离库存在同考点 ans+exp 候选（见 5.1），且未准入、未挂 question-map。九面是题级，不能用他题数字代填本题路径，保留 gap 正确 | 建议 G01/gap 文案收窄为"本题（及 WL-3-4 七条教材题）无答案解析；隔离库另有同考点带解析候选 X 条，未准入未挂节，仅作 P-402 修复参照，不替代本题答案" |
| P7 | 提示 | HX/SW「考察方向」 | "单选题"在 deepen-KK 条目无显式题型字段（item 仅 title/text/ans/meta），由 A–D+单一 ans 推断；结构上成立 | 准入时以题型字段为准；当前可加"据选项与答案推断"限定 |
| P8 | 提示（口径一致性） | 三节「高中语境」等 | 多个标 `question` 的面 refs 同时含 question-map/map（如 WL 高中语境）。图例中 section 仅列"知识图/题型定义/实验挂接"，未明确 question-map 归节归型算 question 还是 section；本批标注与 SX 节既有写法一致，不影响忠实度 | 建议 schema 说明明确 question-map 元数据的 evidenceLevel 归属，全稿统一 |
| P9 | 提示（schema） | 全稿 | `schemaVersion` 仍为 `exam-nine-face/v0`，但相对 `qj-sx-fx-031-37-nine-faces.v0.json` 新增 `status/evidenceLevel/gap/sectionStats/summary/questionIdKind` 等字段 | 与样板/schema 所有者确认是否升 v0.1 或补字段契约 |
| P10 | 附带数据质量（非本样本问题） | content 数据 | `knowledge/card-brief.json` 中 `WL-GN-065`（`figure="WL-06"`，lines 为"合力是各分力的等效替代/平行四边形定则/不能直接相加"）`secId="WL-2-4"`，与 `map.json`、`section-labs.json`、`boards/WL-B01.json` 把该内容置于 WL-3-4 不一致 | 转 P-402/数据维护核对节归属；样本未引用该卡，不影响本次结论 |

**未发现**：改数（10/2/5/10/15、3N/4N 等均与来源一致）、改字（公式与易错句逐字）、虚构答案/解析、虚构卡片 ID 或实验挂接、locator 错位、gap 伪造。

---

## 5. 缺口真实性与 content 内可补缺线索（复核要点 2、5；只读列出，未修改）

### 5.1 WL-3-4：样板题 gap 真实，但同考点候选与节级资产存在

**A. 隔离主题库 `content/quarantine/quiz/quiz.json`（`questions[]`，均有 ans/exp；question-map 未挂接、未准入；`answerPolicy` 注明主观题参考答案为 ref-derived、官方待核）**

| 下标 | no | 字段 | 贴合度 |
| --- | --- | --- | --- |
| `questions[412]` | `QD-WL-LX-043-15` | `type=单选`、`ans="C"`、`exp`（"只有两力同向时合力才等于 7 N，夹角 90° 时为 5 N，夹角越大合力越小……按平行四边形定则或余弦定理计算"）、`opts[2]` 为 3 N/4 N/90° 正确项、`dim="高考·做题"`、`src="WL-GN-049"` | **最高**：直接对应 T1 合力范围+夹角规律，带完整解析；但数字是 3 N/4 N，不是教材 10 N/2 N，不能代填 TEXTBOOK-WL-143 的处理路径 |
| `questions[413]` | `QD-WL-LX-045-16` | 单选、`ans="C"`、`exp`（三角形法与平行四边形法等价、作图要点）、`src="WL-GN-051"` | 对应 T2 平行四边形定则作图 |
| `questions[1066]` | `WL-TK-018` | `type=主观`、`ans="(1) 不必；(2) AD；(3) 120°"`、`exp`（"两力 m、3m 合力范围 2m≤F≤4m，第三力与之平衡，不可能为 1.5m、4.5m，选 AD"；易错"把合力范围下限当成零"）、`dim="必修一·两力合力范围 |F1 − F2| ≤ F ≤ F1 + F2／三力平衡模型"`、`src="华师一附中2026-2027学年高一上期中物理试题 第11题"` | 合力范围的完整应用+解析，含实验/三力平衡情境；**主观题答案为 ref-derived，官方待核**（quiz.json `answerPolicy.note`） |
| `questions[201]` | `QJ-WL-LX-002-202` | `type=判断`、`ans="B"`、`exp`（共点力判据是作用线相交、平行四边形定则适用条件） | 概念边界，对应 T1/T2 前置 |

**B. 节级知识卡 `content/knowledge/boards/WL-B01.json`（`cards[]`，`blvl="sec"`、`base/bpath` 定位"第三章_相互作用——力/第4节_力的合成和分解"）**

- `cards[38]` `id="WL-GN-049"`「力的合成」：`ex`（教材 P73 定义原文）、`term.gaokao`（考法：夹角变化时合力趋势、实验验证定则；易错"把 3 N 与 4 N 直接算成 7 N"）、`term.value`、`gsrc.gaokao`、`gsrc.value`（合成唯一/分解不唯一、与代数和边界）、`gsrc.src_name`（人教必修一第三章第4节 P73）。
- `cards[40]` `id="WL-GN-051"`「平行四边形定则」：`ex`（图3.4-4 定则原文）、`term.gaokao`（实验题"探究两个互成角度的力的合成规律"；陷阱"夹角越大合力越大"说反）、`gsrc.gaokao`（作图/余弦定理/易错：补角、非共点力、标量误用）、`gsrc.src_name`（人教必修一 3.4，图3.4-3）。
- 注意：两卡 `term.src_type` 含"Wikipedia EN……单源待二次校核"，教材依据在 `gsrc` 层；引用时优先 `gsrc`/`ex`。
- 两卡 `disp` 分别为 `WL-LX-043`、`WL-LX-045`，与上述 quiz.json [412]/[413] 的 `src` 互链。

**C. 实验资产 `content/knowledge/figures.json#id=WL-06`**：`title="验证力的平行四边形定则"`、`kind="apparatus"`、`shows="对角线与单个拉力几乎重合"`、`tags=[弹簧,木板,刻度尺…]`；可补 WL-06 实验挂接的图元信息（section-labs 仅有 note 一句）。

**D. 弱相关（不建议直接当本节题源）**

- `content/quiz/banks/guide-WL.json`：`GUIDE-WL-M05-E01～E04`（`methodName="受力分析与力的合成法"`，`hasSolution=true`、`hasAnswer=false`，答案嵌在 solution 末尾"故选X"；OCR 转录、含图缺失），内容为共点力平衡综合（更偏 WL-3-5），未挂 WL-3-4，也非 T1 合力范围题；`GUIDE-WL-M14-*` 属"运动的合成与分解"（必修二），不匹配本节。
- `content/quarantine/quiz/deepen-KK.v1.json#items[10]`「牛顿第二定律求加速度」虽出现"合力"，但属第四章牛顿定律，排除。
- `content/quiz/banks/gk2026-hb-WL.json` 14 条无 WL-3-4 挂接；仅有的"合力"命中为 GK2026-WL-09（竖直圆周运动），不贴合。

### 5.2 HX-1-2 可补缺候选（隔离库，未准入；供 P-402/P-400 参照）

- `quiz.json#questions[1033]` `HX-TK-004`：单选 `ans="B"`，`dim="必修一·离子共存"`，`exp` 覆盖 CO₃²⁻/H⁺、Cu²⁺ 蓝色与"澄清透明"区别、Fe³⁺ 黄色、Ba²⁺/SO₄²⁻ 沉淀，与样板 items[28] 同考点且解析更完整。
- `quiz.json#questions[1037]` `HX-TK-008`：单选 `ans="C"`，`dim="必修一·离子共存／氯离子的检验"`，离子推断综合题（含 BaSO₄ 不溶于稀硝酸等）。
- 另有 `HX-TK-005`[1034]（离子方程式 T2）、`HX-TK-017`[1046]（除杂+离子方程式）可补 T2 面。
- 以上均无 question-map 挂接；教材 9 条仍全部 needs-repair，候选不能替代教材题答案修复。

### 5.3 SW-1-2 可补缺候选（隔离库，未准入；供 P-402/P-400 参照）

- `quiz.json#questions[1074]` `SW-TK-004`：单选 `ans="D"`，`dim="必修一·原核细胞与真核细胞／蓝细菌"`，蓝细菌/病毒/水华，`exp` 完整。
- `quiz.json#questions[1078]` `SW-TK-008`：单选 `ans="A"`，`dim="必修一·原核细胞与真核细胞／核糖体"`，支原体（原核唯一细胞器核糖体）。
- `quiz.json#questions[1082]` `SW-TK-012`：单选 `ans="C"`，`dim` 含"原核细胞与真核细胞"，芽孢杆菌（原核）vs 黄曲霉菌（真核）。
- `quiz.json#questions[64]` `QJ-SW-XB-083-65`：判断 `ans="B"`，蓝细菌光合≠植物、无真正细胞核；`questions[616]` `QD-SW-XB-087-221`：真核生物归类（真菌/植物/动物）；`questions[882]` `QE-SW-XB-051-180`：蓝细菌无叶绿体。
- `quiz.json#questions[1089]` `SW-TK-019`：主观 `ans`+`exp`（分枝杆菌属原核、无以核膜为界限的细胞核），**ref-derived 参考答案、官方待核**。

---

## 6. 不确定 / 未覆盖

1. `content/exam/intents|paths|skills` 未逐目录展开（HX/SW 记录称无 exam-chain；本次仅按指定来源与全局文件列表侧面确认，建议 P-206 验收时以目录实测为准）。
2. quiz.json 候选条目的 `opts` 数组在 5.1/5.2/5.3 未逐条全录（[412]/[413] 已全录；其余仅录关键字段），如需入九面应再读完整 `opts/exp/src`。
3. 未检查 `content/quiz/banks/textbook-HX.json`、`textbook-SW.json` 教材题正文是否在题库内另带答案字段（question-map 与样板均称 missing-answer/solution；本次只实测了 textbook-WL 的 143～149）。
4. 复核严格限定 `content/` 与指定回执文件；`textbook-WL.json#TEXTBOOK-WL-143.sourceFile` 指向 content 之外的 `01-按教材\物理\...\02-例题与习题.md`（E 盘教材源），其是否含课本答案不在本次授权范围，未读取、未引用。
