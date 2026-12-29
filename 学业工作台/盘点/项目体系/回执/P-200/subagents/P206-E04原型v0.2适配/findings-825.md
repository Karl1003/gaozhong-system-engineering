# findings-825 · P-206 E04 原型 × v0.2 全量 825 条渲染预演（P-200 子智能体草案）

日期：2026-12-29
写入目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04原型v0.2适配\`
性质：只读全量预演；不改上一棒 3 个文件，不改原原型目录、候选包、content、应用、状态。

## 1. 结论

- **PASS：9105 / 9105，825/825 条，exit 0。** 825 条 v0.2 记录在内存生成后逐条交给原 `P206-E04前端分块原型/render-exam-method.js` 真实渲染，全部成功；`renderErrors=0`，`recordPass=825/825`，`failures=[]`。
- **所有渲染单块 ≤120 字**：全部 HTML 去标签文本块 40,343 个，最大块 118 字（`P206-EXAM-0759`，`angles`/`motherQuestions` 共用同一 118 字切片），超阈值块 0、超阈值记录 0。
- **无截断**：切片 7,934 + 模板 parts 1,802 = 9,736 个展示单元全部逐字存在于记录且被渲染文本完整包含；切片 `text`/`evidence`、模板 `parts` 均为 `original.gaokao` 逐字子串（坏项 0）；`original.gaokao` 与源卡逐字一致（不一致 0）。
- **缺失态符合 v0.2 统计**：`stepsMissing=13`（同时 `template=null` 13，全部走 `stepsMissingReason` 与「随解题步骤缺失」降级占位）、`examplesMissing=192`、`pitfallsMissing=0`、`motherMissing=0`、`anglesMissing=0`；缺失占位渲染 218 次（steps 13 + template 13 + examples 192）；`longSlice=0`、超 120 切片=0。
- **44 源文件 sha256 渲染前后未变**：44/44 相同，且与 `pilot-100.v0.2.draft.json` 的 `sourceHashesBefore`/`sourceHashesAfter` 各 44/44 一致；聚合哈希 `9033cbdfb4956573c0ebd52734a6fedda941a58986fe9276fb9d0fe6da9fb790` 前后一致。
- 原渲染器可直接消费全量 825 条 v0.2 记录，**未发现回归**；上一棒结论「可直接消费、无需复制适配版」在全量 825 上继续成立。

## 2. 做法（只读、内存、不落全量数据）

- `import` 正式候选包的 `build-formal-candidate.mjs`：`findWorkspace()`、`resolvePaths()`、`loadPipeline()`。
- 通过其解析到的 `P206-抽取器v0.2候选/pipeline-v0.2.mjs`，只读调用 `listPopulation(ws)` 得 825 条源卡命中，再逐条调用 `buildRecord(slot, hit, 120)` 在内存生成 825 条 v0.2 记录（`slot=1..825`，按 `listPopulation` 顺序）。
- 逐条调用 `validateFields()`，并逐条调用原 `renderExamMethod(record)` 生成 HTML；不写全量数据文件、不写 `content`。
- 脚本唯一写盘：本目录 `e04-v0.2-825-report.json`（确定性输出：同输入重复运行字节一致）。
- 校验维度（每条记录 10 项 + 全局 19 项，合计 9105 项通过）：
  1. `original.gaokao` 与源卡逐字一致；`pipeline.validateFields` 0 失败；
  2. 原 renderer 渲染成功（返回非空 HTML，不抛错）；
  3. 六字段块齐全、顺序 `angles→steps→template→pitfalls→motherQuestions→examples`、六标签正确；
  4. record 标识（pilot-id/card-id）、`record.schema=v0.1`、`reviewStatus=待核` 渲染可见；
  5. 六字段结构/缺失态占位与缺失原因（含 `data-missing-field`/`data-missing-source`/reason 原文/`不得补写`）与 HTML 占位计数一致；
  6. 非模板切片逐片 `<li>` 数与完整 `escapeHtml(text)` 命中，无截断；
  7. 模板 parts 完整渲染与形状（`parts===steps[].text`、`template.text===join(' → ')`、`data-template-parts`）或 steps 缺失时 `template=null` 降级占位；
  8. 切片/模板 part 长度 ≤120 且 `longSlice` 门禁一致（`len>120 ⇔ longSlice===true`）；
  9. 切片 `text`/`evidence`、模板 parts 为 `original.gaokao` 逐字子串；
  10. 渲染后整个 HTML 文本块全部 ≤120。
- 全局断言另含：aggregate stats、缺失统计、占位总数、模板异常 0、切片/part 最大值、44 源哈希前后及 pilot 基线比对、六字段 section 总数 4,950（825×6）。

## 3. 文件清单与 sha256

### 本棒新增（全部在本目录）

| 文件 | 字节 | sha256 |
| --- | ---: | --- |
| `check-e04-v0.2-825.mjs` | 30,951 | `e35c66fd031b2851bf19a9b6d0249ab11832404743b4329495c507270dc9469e` |
| `e04-v0.2-825-report.json` | 4,170 | `eb265fb89cdf94a4f68ee238677494b150575295c76204b98bb5183c6d2783c4` |
| `findings-825.md` | — | 自身哈希不内嵌（写入即变），以 `Get-FileHash findings-825.md -Algorithm SHA256` 为准 |

### 上一棒 3 个文件（未改动，哈希与上棒一致）

| 文件 | 字节 | sha256 |
| --- | ---: | --- |
| `check-e04-v0.2.mjs` | 21,876 | `31145cc365b17c2a8c9ded6dfdb9f486b0ed38d446bde294318e08b443766f4e` |
| `README-给P206正式窗.md` | 8,925 | `51143c74c473bf447c5558733b7c11e402190beb99b1c2d1148c6b627246a0fc` |
| `findings.md` | 12,532 | `eef8643e9e01f5c0e28e0c5e2006bf67459cdb45077a088406efddd51af5f9d6` |

### 只读输入（哈希取自报告 `inputs`，未改动）

| 文件 | sha256 |
| --- | --- |
| `P206-E04前端分块原型/render-exam-method.js` | `7b0f3856b680909ae36f033e09bf4041042e8bf851c97c9520953b7079410e16` |
| `P206-抽取器v0.2候选/pipeline-v0.2.mjs` | `540755bacbafd561ee600ccfdf4b4dc18bc38bf0bb531936af8b87e322e360c3` |
| `P206正式第一棒候选包/build-formal-candidate.mjs` | `3f04b787bcba8f2fee1e82cfa1f1427f535b1003b405e551e87d6dea67b8a807` |
| `P206正式第一棒候选包/pilot-100.v0.2.draft.json` | `cfacea8bb86608c76ff444fff485e07c0100a8da41c5afb0651a918bf78839f3` |

## 4. 实测输出（`node check-e04-v0.2-825.mjs`，exit 0）

```text
check-e04-v0.2-825（只读全量渲染预演）：build-formal-candidate → pipeline-v0.2 内存 825 条 × 原 render-exam-method.js
输入：pipeline=...\P206-抽取器v0.2候选\pipeline-v0.2.mjs
输入：renderer=...\P206-E04前端分块原型\render-exam-method.js（schema=shouzhong/p206/exam-method/v0.1，threshold=120）
记录：population=825，内存构建=825，buildErrors=0，record.schema=v0.1
渲染：成功=825/825，renderErrors=0，逐条通过=825/825，失败=0
缺失：stepsMissing=13（templateNull=13，走 stepsMissingReason）；examplesMissing=192；pitfallsMissing=0；motherMissing=0；anglesMissing=0；缺失占位渲染=218
切片：总数=7934（angles=1666，steps=1802，pitfalls=2640，motherQuestions=884，examples=942）；模板 parts=1802；最大切片=118 字（P206-EXAM-0759/YY-B01-08/angles）；最大 part=89 字（P206-EXAM-0814#part1）；longSlice=0；超120切片=0
渲染块：文本块总数=40343；各字段文本块数={"angles":3316,"steps":3465,"template":5267,"pitfalls":4290,"motherQuestions":2534,"examples":2784}；字段 section 总数=4950（每字段 825）；最大块=118 字（P206-EXAM-0759：听力原文里 sit down／good job／black cat 类失爆与 would you／this year 类）；超阈值块=0；超阈值记录=0
源哈希：44 个；前后一致=true（44/44）；与 pilot 基线 before=44/44，after=44/44；aggregate=9033cbdfb4956573c0ebd52734a6fedda941a58986fe9276fb9d0fe6da9fb790
check-e04-v0.2-825: PASS（通过 9105 / 共 9105；825/825 条） exit=0
```

## 5. 详细统计（报告 `e04-v0.2-825-report.json`）

### 5.1 记录与渲染

| 项 | 值 |
| --- | ---: |
| population / 内存构建 | 825 / 825 |
| buildErrors | 0 |
| renderSuccess / renderErrors | 825 / 0 |
| recordPass / recordFail | 825 / 0 |
| 逐条断言 + 全局断言 | 9,105 / 9,105 PASS |
| 字段 section 总数 | 4,950（每字段 825） |
| 渲染文本块总数 | 40,343 |
| 渲染 HTML 总字节 | 3,815,259 |
| 最大渲染文本块 | 118 字（`P206-EXAM-0759`，`angles` 与 `motherQuestions` 同文） |
| 超 120 渲染文本块 / 超阈值记录 | 0 / 0 |

### 5.2 各字段渲染文本块数

| 字段 | 文本块数 | 字段 section 数 |
| --- | ---: | ---: |
| angles（考察角度） | 3,316 | 825 |
| steps（解题步骤） | 3,465 | 825 |
| template（模板） | 5,267 | 825 |
| pitfalls（易错） | 4,290 | 825 |
| motherQuestions（母题） | 2,534 | 825 |
| examples（示例） | 2,784 | 825 |

### 5.3 切片与模板

| 项 | 值 |
| --- | ---: |
| 切片总数 | 7,934 |
| angles / steps / pitfalls / motherQuestions / examples | 1,666 / 1,802 / 2,640 / 884 / 942 |
| 模板 parts 总数 | 1,802 |
| 最大切片 | 118 字（`P206-EXAM-0759` / `YY-B01-08` / angles） |
| 最大模板 part | 89 字（`P206-EXAM-0814` / `YY-B08-05` / part 1） |
| 超 120 切片 / 超 120 模板 part | 0 / 0 |
| longSlice 条数 | 0 |
| 模板异常 | 0 |

### 5.4 缺失态与降级占位

| 项 | 值 |
| --- | ---: |
| stepsMissing（含 template=null） | 13 |
| examplesMissing | 192 |
| pitfallsMissing | 0 |
| motherMissing | 0 |
| anglesMissing | 0 |
| stepsSingle（仅 1 步，schema 允许） | 98 |
| 缺失占位渲染次数 | 218（angles 0 + steps 13 + template 13 + pitfalls 0 + motherQuestions 0 + examples 192） |
| 有效 reason 占位 | 218 |
| template 走「随解题步骤缺失」占位 | 13 |
| 缺失占位错误 | 0 |
| 其他 flags | noKeyStepPhrase 13 / noCommonPitfallPhrase 30 / noQuote 335 |

### 5.5 原文与源文件

| 项 | 值 |
| --- | ---: |
| pipeline.validateFields 失败记录 | 0 |
| original.gaokao 与源卡不一致 | 0 |
| evidence/原文子串坏项 | 0 |
| 非模板切片完整渲染缺项 | 0 |
| 源文件数（前/后） | 44 / 44 |
| 前后 sha256 一致 | 44 / 44（true） |
| 与 pilot 基线 before / after 一致 | 44 / 44，44 / 44 |
| 聚合哈希 before = after | `9033cbdfb4956573c0ebd52734a6fedda941a58986fe9276fb9d0fe6da9fb790` |

## 6. 风险 / 口径提示（未发现阻断性差异）

1. **全量 825 的 ID 是预演 slot，不是正式编号**：本脚本通过 `pipeline.listPopulation(ws)` 顺序赋 `slot=1..825` 调 `buildRecord`，因此报告中的 `P206-EXAM-0759` 等是预演序号，不能直接当正式全量记录编号；正式窗发布全量 825 前需明确正式 slot/ID 分配与排序，再复用本脚本校验口径。
2. **`buildCandidatePack()` 只覆盖试点 100 条**：正式候选包导出 `buildCandidatePack` 仅对 `sample-100.json` 构建；全量 825 由 `build-formal-candidate` 解析到的 `pipeline-v0.2.mjs` 的 `listPopulation` + `buildRecord` 在内存生成，未落全量数据文件。正式窗若发布全量数据，应把同逻辑落为正式构建脚本并保留 `--dry-run`/只读预演口径，不要静默写 content。
3. **缺失占位 218 的口径**：218 = 非模板切片字段缺失 205（steps 13 + examples 192）+ template 空占位 13；`template=null` 与 `steps=[]` 是同一 13 条记录的两个块。如果有人只数切片字段占位会得 205，需明确是否含 template。
4. **最大渲染块出现在两个字段**：`P206-EXAM-0759` 的 118 字同文同时出现在 `angles` 与 `motherQuestions`（母题回退到 intro 首句）；全量 825 最大切片与最大渲染块均为 118 ≤120，距离阈值仅 2 字，后续若抽取规则或文本有微调需重新跑本预演。
5. **`longSlice` 仍 0、原 renderer 仍不消费 `longSlice`**：全量 825 未触发；若未来出现 `longSlice:true`，仍需按上一棒 `README-给P206正式窗.md` 第 3 节做前端折叠兜底（不硬截断、标记可展开），当前 pre演会继续按 `longSlice=0` 断言，触发时需升级规则。
6. **`evidence` 只做数据层逐字子串校验**：与 v0.1 原型相同，renderer 不展示 evidence；本预演校验的是数据契约，不是 UI 证据展示。
7. **未做真实浏览器 DOM/视觉走查**：本预演只在 Node 端生成 HTML 字符串并做结构/文本块检查，未打开浏览器测布局、CSS computed style、响应式、键盘可达性；CSS 同心圆角基线仍由上一棒 `check-e04-v0.2.mjs` 只读断言覆盖，本 825 脚本未重复 CSS 检查。
8. **不写全量数据文件**：本棒只在内存生成 825 条，没有生成 `pilot-825.v0.2` 之类数据文件；如正式窗需要全量数据快照，应另派构建任务并明确落盘位置与白名单，不在本草案范围。

## 7. 越界声明

- 本棒只写 `回执/P-200/subagents/P206-E04原型v0.2适配/`，新增 `check-e04-v0.2-825.mjs`、`e04-v0.2-825-report.json`、`findings-825.md`；上一棒 `check-e04-v0.2.mjs`、`README-给P206正式窗.md`、`findings.md` 哈希未变。
- 未修改原 `P206-E04前端分块原型/`、`P206正式第一棒候选包/`、`P206-抽取器v0.2候选/`、`P206-825全量预演/`、`回执/P-206/`、`应用/`、`content/`、`法/`、`项目总表.json`、`状态/`、D 盘数据。
- 未落全量 825 数据文件；唯一写入是本目录的 `e04-v0.2-825-report.json`（脚本确定性生成）。
- 未执行线上部署、未操作浏览器、未写任何数据存储。