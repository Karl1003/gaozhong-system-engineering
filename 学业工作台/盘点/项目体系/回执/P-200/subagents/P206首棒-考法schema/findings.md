# P-206 首棒预研 · 考法结构化（只读 + 草案）

- 项目：P-206 考法结构化（P-200 解行相应下 L2，状态 `待启动`）
- 执行：P-200 预研子智能体（只读 + 草案）
- 日期：2026-12-29
- 产物目录：`回执/P-200/subagents/P206首棒-考法schema/`
  - `findings.md`（本文件）
  - `schema.draft.json`（考法 schema v0.1 草案）
  - `gold-10.draft.json`（10 条超长考法金样草案，零改写）
  - `check-draft.mjs`（只读校验脚本）
- 边界：未改任何状态 / 总表 / content / 应用 / 候选；除本目录 4 个文件外未写任何文件。

---

## 1. 现有「exam 考法」数据定位与准确计数

### 1.1 不是 `content/exam/`，而是知识卡的 `gsrc.gaokao`

定向检查后确认：`content/exam/` 下是题型表/对比/格式三类表（`tables.json` 68 张表、`contrast.json` 396 行、`format.json` 27 条排版格式），**不是** 825 条长文本考法；`content/topics/*.json` 的 `exam[]` 是短结构化考型条目（term/form/gloss/deep），也不是。立项卡「825 条超 150 字」的真实所指是知识卡里的 **`gsrc.gaokao`** 字段（知识卡的「高考考法」描述）：

| 项 | 值 |
| --- | --- |
| 数据源（43 个 board 文件） | `E:\高中系统工程\学业工作台\content\knowledge\boards\*.json`（43 个） |
| 数据源（未挂板文件） | `E:\高中系统工程\学业工作台\content\knowledge\unassigned.json`（16 卡） |
| 字段路径 | `cards[].gsrc.gaokao`（string） |
| 口径 | JavaScript `String.length > 150`（含中文标点、空格） |
| 全量卡数 | **1686**（boards 1670 + unassigned 16） |
| 无 `gsrc` 的卡 | 136（有 `gsrc` 1550） |
| **`gsrc.gaokao` 长度 >150 的条目** | **825** = boards **819** + unassigned **6** ✅ 与立项卡「825 条」完全吻合 |
| `gsrc.value` >150（全体卡） | 795（在 825 集合内 756） |

按学科分布（825 条）：物理 363｜生物 251｜数学 76｜英语 68｜语文 46｜化学 15｜未分科 6。
按 board 前列：WL-B01 117、WL-B04 107、SW-B01 82、WL-B06 62、SW-B04 52、SX-B02 37、WL-B02 36。
长度分布：min 151／p25 168／median 180／p75 200／max 313。

结构特征（825 条中）：含「关键一步是」812；含「常见易错」795；含「题型」787；含「为载体」671；含引号「」题干 477。

### 1.2 现有 exam 字段样例（原样摘录）

```json
{
  "id": "SX-GN-030",
  "disp_name": "交集运算",
  "board": "集合、逻辑与数系",
  "gsrc": {
    "gaokao": "以「设 A={x|x²−x−2≤0}，B={x|x>1}，求 A∩B」的运算题为载体，高考第 1 题常考，也常与函数定义域、值域或不等式解集结合；题型为选择题第 1–2 题；关键一步是先把各集合化成最简区间（解不等式），再在数轴上取公共部分并写成集合或区间形式；常见易错是解不等式时符号方向出错、交与并混用（问交集答成并集）、端点开闭照抄错误、忽略集合的表示形式（用描述法还是区间）。",
    "value": "位于数学B版必修第一册第一章《集合与常用逻辑用语》1.1 集合。……（定位与边界说明，另 214 字）",
    "src_type": "教材并列",
    "src_name": "人教B版必修第一册第一章1.1交集运算原文；《2026 高考数学一轮复习集合：夯实基础，突破高频考点》题型 2 运算题",
    "note": "考法依据：高考第 1 题集合运算的固定设问"
  }
}
```

原文句式基本固定为：**「以……为载体；题型为……；关键一步是……；常见易错是……」**（四段式，一逗到底），这也决定了 schema 六个字段的抽取方式。

---

## 2. 考法 schema v0.1 草案（`schema.draft.json`）

- schema id：`shouzhong/p206/exam-method/v0.1`，状态 `draft`
- 一条记录 = 一张知识卡（`cardId`），**旁挂新结构、原卡不改**（源码 `content/knowledge/boards/*.json` 的 `gsrc` 原字段保留作回滚）
- 字段（显示名 ↔ 键）：

| 显示名 | 键 | 类型 | 抽取来源（均为原文逐字子串） |
| --- | --- | --- | --- |
| 考察角度 | `fields.angles[]` | `{text, evidence}` ≥1 | 「以……为载体，……题型为……」原文切片 |
| 解题步骤 | `fields.steps[]` | `{text, evidence}` ≥2，有序 | 「关键一步是……」按逗号/动作切出的步骤 |
| 模板 | `fields.template` | `{text, parts[]}` | parts 为 steps 的原文子串，`text = parts.join(' → ')` |
| 易错 | `fields.pitfalls[]` | `{text, evidence}` ≥1 | 「常见易错是……」按顿号切出 |
| 母题 | `fields.motherQuestions[]` | `{text, evidence}` ≥1 | 原文「」内代表性题干原句（无引号时取原文逐字设问句） |
| 示例 | `fields.examples[]` | `{text, evidence}` ≥1 | 原文列举的具体例题情境 / 例证 / 数据 |

溯源与原文保留（每条必带）：
- `source`：`file`（相对 `学业工作台/`）、`cardId`、`field="gsrc.gaokao"`、`anchor`（如 `SX-C-0030`）、`disp`（如 `SX-JL-001`）、`src_type`、`src_name`、`note`（原卡值）
- `original`：`gaokao / value / note / src_type / src_name` 原卡 `gsrc` 全量逐字副本（供回滚、复核、无空造比对）
- `reviewStatus`：`待核`（金样一律待核，待验收线复核）
- 另有 `meta` / `sourceData`（含本次实测计数）/ `fields.definition` / `validatorRules` / `migrationNotes`

**核心设计约束（validatorRules 四条）**：
1. 字段齐：record 必填 + 六个字段全在，类型正确、数组非空、`steps ≥2`；
2. 来源存在：`source.file` 存在、`cardId` 在源文件 `cards[]` 中、`anchor/disp/src_*/note` 与原卡一致；
3. 原文保留：`original.*` 与源卡 `gsrc` 逐字相等且 `original.gaokao.length > 150`；
4. 无空造：每个 `text`/`evidence` 归一空白后必须是「原文语料」归一子串；`template.parts` 每项是原文子串且 `template.text === parts.join(' → ')`。原文语料 = `original.gaokao + value + src_type + src_name + note`。

---

## 3. 10 条超长金样草案（`gold-10.draft.json`）

抽样口径：从 `gsrc.gaokao` 长度 >150 的 819 条（boards）里按六科覆盖抽 10 条（数学 2 / 物理 2 / 化学 2 / 生物 2 / 语文 1 / 英语 1），每条全部结构化切片均为原文逐字子串（`evidence === text` 或原文原句），**零改写、零编造**。

| id | cardId | 学科 | 名称 | gaokao 字数 | 切片数（角度/步骤/易错/母题/示例） |
| --- | --- | --- | --- | ---: | --- |
| gold-01 | SX-GN-030 | 数学 | 交集运算 | 192 | 2/3/4/1/2 |
| gold-02 | SX-GN-040 | 数学 | 空集 | 193 | 2/2/3/2/2 |
| gold-03 | WL-GN-001 | 物理 | 作用力 | 225 | 2/2/3/1/1 |
| gold-04 | WL-GN-002 | 物理 | 共点力 | 219 | 2/2/3/1/2 |
| gold-05 | HX-GN-001 | 化学 | 分散系 | 247 | 2/2/4/1/3 |
| gold-06 | HX-GN-005 | 化学 | 离子方程式 | 257 | 2/3/4/1/2 |
| gold-07 | SW-GN-001 | 生物 | 二糖 | 238 | 2/3/4/1/2 |
| gold-08 | SW-GN-002 | 生物 | 单体 | 209 | 2/2/3/1/2 |
| gold-09 | YW-B01-01 | 语文 | 论点与论据的辨识 | 262 | 2/3/3/1/2 |
| gold-10 | YY-B01-01 | 英语 | 语音解码 | 271 | 2/3/3/1/2 |

（`gold-04` 的示例「例1（2020 海南高考斜面手机题）」取自原卡 `gsrc.note`，已在原文语料范围内并在 findings 注明；`gold-10` 英语无引号题干，母题取原文逐字设问句「题干多为 what／where／how much 类具体信息设问」，示例取原文 `not at all`、`get up` 例。）

---

## 4. 只读校验结果

命令：`node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206首棒-考法schema\check-draft.mjs"`

```
数据源重算：cards=1686；gaokao>150=825（boards 819 + unassigned 6）
金样条目：10 条；学科覆盖：数学, 物理, 化学, 生物, 语文, 英语
check-draft: PASS（通过 1083 / 共 1083）
exit=0
```

校验覆盖：schema 版本/字段映射自检；现场重算 1686/825/819+6/1550 与 schema.totals 对比；金样条数/唯一性/六科覆盖；逐条字段齐、来源存在（文件+卡+anchor/disp/src_*/note）、原文保留（逐字 equal + >150）、无空造（每个切片 text/evidence 必须为原文归一指串；template.text 必须等于 parts 以 ` → ` 连接）。

---

## 5. 给 P-206 首棒的建议任务

1. **开工定口径（0 号任务）**：确认「825 条」= `[...boards/*.json, unassigned.json].cards[].gsrc.gaokao.length > 150`（本稿实测 825）；确认考法主字段是 `gsrc.gaokao` 而非 `content/exam/`；确认 `gsrc.value`（全体 795 条 >150）是否纳入后续轮次（见风险 R1）。
2. **E01 schema 定稿**：以本稿 `schema.draft.json` 为底稿定 v0.1 定稿，并落成机器可读 JSON Schema（建议 `content/schemas/exam-method.schema.json`，与现有 `exam-chain.schema.json` 命名对齐）；先决口径：steps≥2 / pitfalls≥1 在原文缺段时的「允许空 + 注明原因」策略。
3. **E02 迁移脚本**：只迁试点 100 卡；读 `gsrc.gaokao` 生成结构化记录写到**旁挂新目录**（如 `content/knowledge/exam-structured/`，需先向 content 主控确认）；脚本必须 dry-run、保留原卡 bytes 与 sha256、有 `--rollback` 或可删新增文件回滚，禁止覆盖 `gsrc`。
4. **E03 100 卡试点**：抽 100 卡（按学科比例 + 覆盖物理/生物大板 + 含 1—2 条无引号/无「关键一步是」边界条目）；每卡通过本稿校验器同款门禁（字段齐/来源存在/原文保留/无空造）；抽检走查确认「可扫读」。
5. **E04 前端结构化分块渲染**：按 P-103 界面规范，六字段分块/折叠呈现，禁止整段塞折叠栏；与现有知识卡详情页对接。
6. **E05 大段文字回归**：写只读回归脚本：随机抽 10 卡，断言单段不超过阈值（如 80 字）、结构化条数/字段齐全、无单段大字墙。
7. **E06 内容验收与回滚**：记录试点前后 sha256、回滚脚本实测、内容来源可追到 `source` 与 `original`；出一份「可复用校验命令清单 / Skill 草案」（建议 `sz-exam-method-structure`）。

## 6. 风险清单

| 编号 | 风险 | 建议处置 |
| --- | --- | --- |
| R1 | 「825 条」只计 `gsrc.gaokao`；`gsrc.value` 同样长（全体 795 条 >150），卡片若同时展示 value，只结构 gaokao 仍会大字墙 | 首棒定范围：本期只做 gaokao；value 作为「定位/边界」另立一轮或同法结构，不编造 |
| R2 | 825 条中 13 条无「关键一步是」、30 条无「常见易错」（实测见 §1.1） | schema 允许 `steps` 最少 1 或用「原文无步骤句」显式标记 + `pitfalls: []` 带 reason；不得补写 |
| R3 | 原文是「一逗到底」长句；零改写切片虽可拆但单切片仍较长，未必达到「可扫读」 | v0.1 可增设可选 `summary`（必须由原文子串组成或挂 evidence），或按分号/顿号细切；E03 抽检时定「切片最大长度」阈值 |
| R4 | 母题：仅 477/825 有「」引号题干，物理/英语等无引号 | 母题允许取原文逐字设问句（金样 gold-03/10 已按此处理）；无则 `motherQuestions: []` + 标注，禁止自造母题 |
| R5 | 文本含上下标、全/半角、不空格；`note` 里也有例证（如 gold-04） | 校验统一 normalize（折叠空白）并显式声明「原文语料 = gaokao+value+note+src_name+src_type」；迁移脚本沿用同规则 |
| R6 | 迁移落点未定，直接改 `content/knowledge/boards/*.json` 会触发 `contentHash` / 生成器冲突 | 先与 content 主控确认写入 `content/knowledge/exam-structured/` 或应用侧派生；本稿只读不写 |
| R7 | 已有 `content/schemas/exam-chain.schema.json`（K-SK/K-PATH/X-INTENT）与 `topics[].exam`，概念并存 | 首棒在 E01 明确命名边界（本 schema 是「知识卡考法结构化」，与 exam-chain 的 skill/path/intent 不互相替代） |
| R8 | 100 卡试点抽样口径未定（学科比例 / board / 是否含 unassigned） | 首棒在 E03 前写抽样规则：按学科超长条数比例、覆盖前 5 大板 + 1 条 unassigned 边界 |

## 7. 一句话

「825 条超 150 字考法」的真实数据源是 `content/knowledge/boards/*.json`（43 个，1670 卡）+ `content/knowledge/unassigned.json`（16 卡）的 `cards[].gsrc.gaokao`（实测 819+6=825）；schema v0.1 草案与 10 卡零改写金样已落盘，只读校验 1083/1083 PASS，未改任何正式文件。