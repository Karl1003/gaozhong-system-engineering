# P-206 · 抽取器 v0.2 候选 + 全量只读复演 · findings

> 角色：P-200 子智能体（只读 + 草案）。本目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-抽取器v0.2候选\`
> 日期：2026-12-29 ｜ 边界：未写 `content/`、`应用/`、`法/`、`项目总表.json`、`状态/`，未修改 `P206首棒-100卡试点/`、`P206-825全量预演/`、`P206首棒-考法schema/`、`P206-E04前端分块原型/` 任何已有文件。

## 一、结论（先看）

- 把 825 预演提出的两条规则修正落成 **抽取器 v0.2 候选**（`pipeline-v0.2.mjs`，基于 `P206首棒-100卡试点/build-pilot.mjs` 的 v0.1 抽算法复制改造，导出函数可 import，也可 CLI：默认 dry-run，`--write` 才写本目录）。
- 全量 825 条只读复演（`rehearse-v02.mjs` → `v02-report.json`）：**gatePass=825 / gateFail=0**，超 120 切片 **0**，`longSlice` **0**，空字段无 reason **0**，模板异常 **0**，抽取异常 **0**；44 个源文件 sha256 前后一致。
- 100 卡试点用 v0.2 重跑（`pilot-100.v0.2.draft.json`）：**与 v0.1 试点 items 逐条逐字段 0 差异**（`v01ItemsDiff=0`，100/100 deep-equal），`meta.stats` 与 v0.1 相同并多 `longSlice:0`；试点最大切片仍 98 字，无超 120。
- `check-v02.mjs`：**PASS（通过 100 / 共 100）**，exit 0。

## 二、v0.1 → v0.2 改了什么

| # | 位置 | v0.1 | v0.2 候选 | 目的 |
|---|---|---|---|---|
| 规则① | `splitTop` | 遇 `（(「“《【` 一律 depth+1、遇 `）)」”》】` depth−1；ASCII 半开区间 `(0,1]` 的 `(` 永不言合 → depth 不归零 → 整段吞并 | 先对每对 `（） () 「」 “” 《》 【】` 统计当前串内开/闭次数，**仅当开>0 且开=闭（成对配平）才计入深度**（不加 `[ ]`，否则会多改 3 卡） | 修 `SX-GN-023` 的 `(0,1]` 吞句；实测 825 条中仅此 1 卡变化 |
| 规则② | 抽取后 `expandSlices` / `splitLongText` | 无切分，超 120 切片原样保留（8 个 / 4 卡） | 对 `text.length>120` 的切片：先按顶层 `，,；;` 切；仍 >120 的片再按顶层 `、` 切；每片为原文逐字子串（`evidence=片文本`）；**仍 >120 才标 `longSlice:true`，不硬截断**；≤120 的切片原样保留（含原 `evidence`，不改写） | 在抽取层解决 E05 阈值 120，不靠前端截断 |

其它不变：`original` 逐字副本、旁挂不改旧字段、缺失只写 `*MissingReason`、`template = parts.join(' → ')`、`reviewStatus:'待核'`；记录结构（`items[]` 逐字段）与 v0.1 完全一致，未在 item 内加版本字段（版本在 `meta.version='0.2.0-candidate'`、`meta.extractorVersion='v0.2-candidate'`）。

> 实现踩坑记录（正式窗务必注意）：第一版 `expandSlices` 对**所有**切片统一重建 `{text, evidence:text}`，导致 27 条带引号母题的试点记录 `evidence`（原为带「」的整句）被覆盖成内文，`v01ItemsDiff=27`。修正为「≤120 的切片原样不动，只对 >120 切片重切」后 `v01ItemsDiff=0`。正式窗合并时不要写成统一重建 evidence。

## 三、SX-GN-023 前后对比（规则①）

原文（208 字，SX-B02 数学）：以「求 f(x) 在 (0,1] 上的最小值」这类带开闭端点的区间设问、以及分段函数各段最小值比较的题为载体；题型为选择题第 8–12 题、填空题与解答题第（2）问；关键一步是……；常见易错是……。

| 字段 | v0.1 | v0.2 |
|---|---|---|
| angles | **0**（门禁唯一失败：`angles 为空`） | **2**：载体句 + 题型句 |
| steps | 3（第 3 条把整句「常见易错是……。」吞进步骤） | **2**：判断最值能否取到（…）／比较端点值与极值点处的函数值 |
| template.parts | 3 | **2** |
| pitfalls | 0（误写 `pitfallsMissingReason`） | **4**：开区间上仍写…／分段函数只算一段…／把最小值与下确界混为一谈／忽略参数使最小值在分界点处取得的情形 |
| motherQuestions | 1：「求 f(x) 在 (0,1] 上的最小值」 | 1（同左，未变） |
| examples | 0（`examplesMissingReason`） | **1**：「以「求 f(x) 在 (0,1] 上的最小值」这类带开闭端点的区间设问」 |
| 门禁 | FAIL（1 项） | PASS（`validateFields` 0 fail） |

全量统计连带变化：`pitfallsMissing 1→0`、`examplesMissing 193→192`；模板 parts 直方图 `2:469/3:215` → `2:470/3:214`（其余 1:98/4:28/5:2/null:13 不变）。

## 四、8 个超 120 切片重切前后（规则②）

v0.1 超 120：8 切片 / 4 卡，全为英语 YY-B02，angles 4 + motherQuestions 4（`motherQuestions` 是无引号回退到首句，与 angles 同文，所以同文重切）。v0.2 后：**全部 ≤120，afterMaxLen=102，afterOver120=0，longSlice=0**。

| cardId | 字段 | 前字数 | 重切后各片字数 | 后最大 |
|---|---|---|---|---|
| YY-B02-01 | angles / motherQuestions（各一） | 133 | 21 / 99 / 11 | 99 |
| YY-B02-06 | angles / motherQuestions（各一） | 127 | 11 / 102 / 12 | 102 |
| YY-B02-07 | angles / motherQuestions（各一） | 134 | 35 / 86 / 11 | 86 |
| YY-B02-10 | angles / motherQuestions（各一） | 124 | 33 / 79 / 10 | 79 |

- 重切后全局最大切片为 **118 字（YY-B01-08/angles）**——该片 v0.1 本就 ≤120，不触发重切，保持原样；超过 120 的 8 片全部被切成 3 片，最长 102。
- 总切片数 7912 → 7934（+22 = SX-GN-023 净 +6 + 英语 8 片变 24 片 +16）。
- 注意：切分按顶层分隔符切开时会丢掉分隔符本身（`，、；`），每片仍为原文逐字子串但片与片之间不含标点；前端应按列表/分条渲染而非直接拼接。

## 五、pilot 100 与 v0.1 0 差异证明

- `pilot-100.v0.2.draft.json` 由 `node pipeline-v0.2.mjs --write` 生成（dry-run 默认不写，已由 check 验证）。
- `items[0..99]` 与 `../P206首棒-100卡试点/pilot-100.draft.json` 逐条 `JSON.stringify` 全等：**0 差异**（`meta.v01ItemsDiff:0`，check-v02 复核 0）。
- 原因：100 卡试点最大切片 98 字（YW-B06-01/angles），无 >120 切片 → 规则② 不触发；100 卡无括号不配平卡 → 规则① 不触发。
- `meta.stats`：`stepsMissing=5, stepsSingle=14, pitfallsMissing=0, motherMissing=0, examplesMissing=22, noKeyStepPhrase=5, noCommonPitfallPhrase=7, noQuote=37, longSlice=0`（与 v0.1 一致）。
- 100/100 条复核：`original.gaokao` 与源卡逐字 equal；`validateFields` 全过；所有切片/模板 parts 均为原文逐字子串（check 0 失败）。

## 六、v0.2 全量复演统计（`v02-report.json`）

| 维度 | 数值 |
|---|---|
| 总数（gsrc.gaokao >150） | **825**（boards 819 + unassigned 6） |
| 学科分布 | 物理 363 / 生物 251 / 数学 76 / 英语 68 / 语文 46 / 化学 15 / 未分科 6 |
| gatePass / gateFail | **825 / 0** |
| 抽取异常 / 空字段无 reason / 模板异常 | 0 / 0 / 0 |
| stepsMissing / stepsSingle | 13 / 98 |
| pitfallsMissing / motherMissing / examplesMissing | 0 / 0 / 192 |
| noKeyStepPhrase / noCommonPitfallPhrase / noQuote | 13 / 30 / 335 |
| 切片总数 | 7934（angles 1666 / steps 1802 / pitfalls 2640 / motherQuestions 884 / examples 942） |
| 最大切片 | **118**（YY-B01-08/angles） |
| 超 120 切片 / longSlice | **0 / 0** |
| 模板 parts 直方图 | 1:98, 2:470, 3:214, 4:28, 5:2, null:13 |
| 源文件 sha256 | 44 文件前后一致，且与 pilot v0.1 快照一致 |

## 七、产物清单（本目录）

| 文件 | 说明 |
|---|---|
| `pipeline-v0.2.mjs` | v0.2 候选抽取器（导出 `splitTopV02`/`splitLongText`/`extractRawV02`/`extractFieldsV02`/`validateFields`/`buildRecord`/`buildPilotFromSample`/`hashSourceFiles`/`listPopulation` 等；CLI 默认 dry-run，`--write` 写 `pilot-100.v0.2.draft.json`） |
| `pilot-100.v0.2.draft.json` | v0.2 重跑的 100 卡试点草案（与 v0.1 items 0 差异） |
| `rehearse-v02.mjs` | 825 条全量只读复演脚本（只写 `v02-report.json`，不落全量数据） |
| `v02-report.json` | 全量统计 + 异常清单（全空）+ 重切明细 + 哈希前后 + v0.1 基线 |
| `check-v02.mjs` | 只读校验：825 门禁 / 超120=0 / pilot 0 差异 / 44 源哈希未变 / 产物与目录边界 / 重跑确定性 / dry-run 不写 |
| `findings.md` | 本文件 |

复跑命令（均在本目录）：
```
node pipeline-v0.2.mjs            # dry-run（不写文件）
node pipeline-v0.2.mjs --write    # 生成 pilot-100.v0.2.draft.json
node rehearse-v02.mjs             # 生成 v02-report.json
node check-v02.mjs                # 期望：check-v02: PASS（通过 100 / 共 100），exit 0
```

## 八、给 P-206 正式窗的采纳步骤

1. **合并规则①**：把正式抽取器（现为 `P206首棒-100卡试点/build-pilot.mjs` 的 v0.1 算法）的 `splitTop` 换成配平感知版（`pairs` 只含 `（）()「」“”《》【】`，按「当前串内开>0 且开=闭」计入 depth；不加 `[ ]`）；不改其它分词状态机。
2. **合并规则②**：在抽取末尾加 `splitLongText` + `expandSlices`（阈值 120 取自 schema / E05）；**≤120 切片原样保留含原 `evidence`**，仅对 >120 切片按顶层 `，,；;` → `、` 重切，片文本 `evidence=片文本`；仍 >120 才 `longSlice:true` 不截断。
3. **schema/校验器**：`fields` 切片可选字段加 `longSlice?: boolean`；校验器门禁改为「切片 `length>120` ⇒ 必须 `longSlice===true`」，并要求片文本为 `original.gaokao` 逐字子串（现 `validateFields` 已含此口径）；其余字段结构不变。
4. **复跑顺序**：先 100 卡试点（期望 items 与 v0.1 0 差异、`longSlice=0`）→ 再 825 全量（期望 gatePass 825、gateFail 0、over120 0、模板异常 0）→ 更新/保留 `check-pilot` 与全量 check 为其一 → 绿后再由 P-200 授权决定是否正式落 `content/`（本棒未写任何 content）。
5. **正式窗可一并决策（非 v0.2 改动项）**：
   - 4 张 YY-B02 卡的 `motherQuestions` 是无引号回退到首句，与 `angles` 同文，重切后两字段重复 3 片；可考虑正式窗规则「回退母题与 angles 重复时只保留一处」或保持现状（v0.2 为保 0 差异未改）。
   - `stepsMissing=13`、`examplesMissing=192` 保持 `[] + *MissingReason`，不补写。
   - 抽取是机械切分，全 825 条 `reviewStatus:'待核'`；正式迁入时仍需人工/规则抽核。

## 九、风险与说明

1. **字数口径**：`length` 为 JS UTF-16 码元数（中文/英文均 1，罕见 emoji 计 2）；与前序预演/试点口径一致。全局最大 118 字，距 120 仅 2 字余量；未来若阈值下调或原文字段更新需重跑 `rehearse-v02.mjs`。
2. **切分失标点**：重切片不含 `，、；` 分隔符；渲染应按条/芯片呈现，不要直接 `join('')` 冒充原句（原文仍在 `original.gaokao` 完整保留）。
3. **规则① 影响面已知**：825 条中仅 `SX-GN-023` 触发（预演与新复演两次独立确认）；如未来出现成对但嵌套错位的括号串，配平计数仍可能与其他卡有差异，正式窗扩量后需复跑 825 门禁。
4. **规则② 只解决长度不解决语义**：重切片保持原文逐字，未改写、未补写；`longSlice` 分支本轮 0 条命中，属保留兜底能力。
5. **不越界声明**：本棒只写 `回执\P-200\subagents\P206-抽取器v0.2候选\` 下 6 个文件；其余 `content/knowledge` 44 源文件（mtime 均早于 2026-12-29、sha256 前后一致）、`应用/`、`法/`、`项目总表.json`、`状态/` 均未改动；预研、100 卡试点、825 预演、E04 原型目录未改。