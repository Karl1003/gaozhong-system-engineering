# 术语与简写范围说明

## 已纳入本地候选台账

来源：现行教材 Markdown（`学业工作台/料/教材资产/markdown/`）。

- 台账由 `scripts/terms.py` 提取显式括号对照项，以及行内成词的「中文术语 英文对照」词条；本轮已回看来源行，剔除外语示例人名/地名、句式残片和变量代号。
- 保留条目置信度为 B：有本地来源行号，但术语切分、上下标和 OCR 句式仍可能有偏差；执行方继续复核后，才可升级为终稿候选。
- 复核标记已写入条目 `note`：普通数字下标、缺平方上标、拉丁学名、英文句子冠词等条目保留来源并标注待核，不在台账内静默改写。
- 类别分为：`standard-bilingual`、`standard-abbreviation`、`formula`、`standard-symbol`。

## 简写台账（abbreviations.json）来源与边界

由 `scripts/abbrs.py` 汇总四类来源，共 228 条候选（`candidate-source`）：

| 来源 type | 内容 | 置信度 |
| --- | --- | --- |
| `knowledge-terms` | `学业工作台/content/knowledge/terms.json` 中带 `abbr` 且非「无通用简写」的 153 条 | 随原条目 lv（A/B） |
| `unit-table` | 物理量单位与量纲表（物012）的物理量符号与单位符号 | B |
| `textbook` | 教材 Markdown 显式缩写信号（括号代号、「简称/缩写为」「英文缩写：」「X 是…的缩写」「X（…的缩写）」、单位定义句），经清洗去脏词 | B |
| `english-glossary` | 英语教材 `abbr.` 词表行，英文释义为原文片段 | B |

- `kind` 六类：`abbreviation`、`quantity-symbol`、`unit-symbol`、`element-symbol`、`math-notation`、`chem-group`。
- 合并规则：同 `subject|abbr` 且术语相同或互为子串时合并来源，置信度取高者；A 级条目术语不被 B 级更长条目覆盖。
- 英语词表的 `abbr.` 行只收缩写与原文释义片段，释义为中文/英文原文或音标乱码时标注待核，不补造全称。
- 与 `terms.json` 的边界：`terms.json` 记中英对照与类别候选；`abbreviations.json` 只记缩写、符号、记号与全称/释义的对应，两套数据独立，互不覆盖。

## 关系与逻辑符号台账（relations.json）来源与边界

由 `scripts/rels.py` 维护「表述→符号」对照，共 111 条：

| 维度 | 说明 |
| --- | --- |
| kind | `set-relation` / `set-operation` / `set-notation` / `logic-quantifier` / `logic-connective` / `logic-implication` / `logic-notation` / `relation` / `geometry-relation` / `geometry-notation` / `unit-symbol` / `notation` / `operation` / `chemistry-relation` / `chemistry-notation` / `enumeration` / `note-shorthand` |
| status | `formal` 规范符号（106 条）；`informal-shorthand` 个人速记（5 条：★ ✓ ✗ ? !，标注非规范） |
| crossSubject | `true`＝可跨学科通用的关系/逻辑/笔记记号（62 条，`subjects` 含「通用」）；`false`＝数学/化学等学科专用 |
| confidence | `B`＝本地教材 Markdown 检出字形并附文件行号页锚（67 条）；`C`＝未检出，按通用规范记号收录并标「待核」 |
| phrases | 中文表述列表（如 ∈ → 属于；∝ → 正比于/正比/成正比；⇔ → 等价于/当且仅当/充要条件；⇒ → 推出/蕴含/所以/因此；①②… → 一/二/第一/第二…） |
| sources | 最多 3 条本地教材出处（subject/file/line/page/snippet） |

- 已知限制：数学、化学、语文、英语教材 Markdown 的 PUA 字形已于 2026-12-19 解码替换（18,404 处），⊆ ⊂ ⊇ ∅ ∀ ∃ ⇒ ⇔ ⊄ ∉ ⫋ ⫌ 等已检出并升为 B；≪ ≫ ∫ ∇ ⇌ ▱ ∦ ⌒ ∄ ∌ ∖ 等仍未在本地 Markdown 检出，保持 C 待核。数学教材 U+F8F5 仅存 1 处乱码未解。
- 跨学科用法：∈ ∪ ∩ ⊆ ∅ ⇒ ⇔ ↔ ∵ ∴ ≈ ≠ ≤ ≥ ± ∝ → ← ↑ ↓ △ ° √ × ÷ · Δ ∞ % ‰ ①②③–⑩ … § ¶ 〃 ※ 等可直接替代笔记里的汉字关系词（「所以/因为/推出/约等于/正比于/属于/增加/减少/分条序号/同上」）。
- 与 `abbreviations.json` 边界：本台账记「关系、逻辑、运算用语 ↔ 符号」；缩写、单位、数学记号别名归 `abbreviations.json`。
- `note-shorthand` 个人速记仅作做笔记时的约定，不得写入学科规范表述或答题正文。

## 未自动并入的来源

### 英语学术待审包

- 指南：`数据收集/信息库存/接收信息/英语学术-结构化待审包/00-审核指南.md`。
- 状态：由执行方按待审包指南复核后再决定整合方案；包内 01–07 各册单元词汇、词根重组版、范文库和 3500 词清洗表只作母本。
- 本台账不批量复制待审词表；裁定后可从清洗 CSV 或单元词汇母本衍生结构化条目。

### 旧隔离区术语对照

- 盘点记录曾提到生物、物理等旧「术语英文对照」线索。
- 隔离区按规则只读；本轮未复制、未核对、未并入产品。
- 后续若复核，必须先比对现行教材口径，再决定是否迁移。

## 明确边界

- 符号乱码、全角半角、物理量下标、化学式下标、语文脚注：归 `textbook-symbols`。
- 不补造英文释义、缩写全称、学科定义；证据不足写「待查证」。
- 个人笔记速记不属于标准缩写；需要另建 `note-shorthand` 映射，并标注非正式、不可跨场景复用。
- 数学、语文当前显式英文对照较少；语文文言虚词、词类活用、句式等已有知识表承接，不在本 Skill 重复造表。

## 复核后已知缺口

1. 中文单语术语尚未从标题、概念卡和知识表系统抽取。
2. 化学式与缩写的类别判定依赖 token 形态；单位符号也可能存在 OCR 上下标丢失，后续复核需回看来源行。
3. 英语词表未入台账，后续由执行方按待审包指南分批复核接入。
4. 旧隔离区术语未核对，不能作为现行术语依据。
