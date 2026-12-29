# findings · P-206 E04 原型切到 v0.2 候选适配验证（P-200 子智能体草案）

日期：2026-12-29
只写目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04原型v0.2适配\`
性质：只读适配验证草案，不替代 P-206 正式窗回执。

## 1. 结论

1. **原 `P206-E04前端分块原型/render-exam-method.js` 可直接消费 `pilot-100.v0.2.draft.json`，无需复制适配版、无需改原文件。** 依据：
   - 文件为 UMD 模块（Node `import()` 直接取到 `renderExamMethod`，浏览器挂 `ExamMethodRenderer`），仅读取 `record.schema/id/cardId/name/subject/boardId/source/reviewStatus/fields`。
   - v0.2 pilot 100 条 `record.schema` 全为 `shouzhong/p206/exam-method/v0.1`，`items` 与 v0.1 pilot 逐字段 0 差异；文件级 `schemaId` 升到 v0.2 只增加可选 `slice.longSlice` 与 `longSliceRule`（当前 `longSlice=0`），不改变记录形状。
2. **`check-e04-v0.2.mjs` 实测：PASS 758/758（100/100 条），exit 0。** 覆盖：字段顺序/标签、每片 ≤120、无截断、六字段完整渲染、缺失字段占位与降级文案、`template=null` 走 `stepsMissingReason`、切片/证据为 `original.gaokao` 逐字子串、E05 渲染单块 ≤120、缺失分支克隆单测、原 CSS 同心圆角/令牌基线。
3. **旧 `check-e04-e05.mjs` 仅把 `PILOT_PATH` 指向 `pilot-100.v0.2.draft.json` 的实测：PASS 384/384，exit 0。** 验证方式：在本草案目录生成临时副本（仅改路径常量、指向原原型文件与 v0.2 pilot），执行后立即删除临时文件；原文件 0 改动。
4. **未发现回归或数据口径冲突。** 有两点口径提示（非回归）：渲染器输出的 `data-schema` 与页头版本标识仍为 v0.1（与记录 schema 沿用 v0.1 一致）；渲染器不消费 `longSlice`/`evidence` 展示（当前 0 条 `longSlice`；evidence 仅做数据层原文校验）。详见第 5 节。

## 2. 文件清单与 sha256

### 本草案产物（目录内仅这 3 个文件；临时校验文件已删除）

| 文件 | 字节 | sha256 |
| --- | ---: | --- |
| `check-e04-v0.2.mjs` | 21,876 | `31145cc365b17c2a8c9ded6dfdb9f486b0ed38d446b294318e08b443766f4e` |
| `README-给P206正式窗.md` | 8,925 | `51143c74c473bf447c5558733b7c11e402190beb99b1c2d1148c6b627246a0fc` |
| `findings.md` | — | 自身哈希不内嵌（写入即变），以 `Get-FileHash findings.md -Algorithm SHA256` 为准 |

### 只读输入（未改动，哈希与已知基线一致）

| 文件 | 字节 | sha256 |
| --- | ---: | --- |
| `P206-E04前端分块原型/render-exam-method.js` | 10,941 | `7b0f3856b680909ae36f033e09bf4041042e8bf851c97c9520953b7079410e16` |
| `P206-E04前端分块原型/exam-method.css` | 10,217 | `f72fb1da38d26b64bf421cacd70efaac26dde14c6ee199aa0da8d23c636bdb36` |
| `P206-E04前端分块原型/check-e04-e05.mjs` | 13,907 | `abe5d6a2939276b083a7e5e61bc5cf37077fc20586b3afb86a72ab5630adcfaa` |
| `P206-E04前端分块原型/demo.html` | 41,703 | `e8155352a33023a89717928ed0fc43025034ce995497c20e8b68b30d66c9fcf5` |
| `P206正式第一棒候选包/pilot-100.v0.2.draft.json` | 512,454 | `cfacea8bb86608c76ff444fff485e07c0100a8da41c5afb0651a918bf78839f3` |
| `P206正式第一棒候选包/schema.v0.2.draft.json` | 17,536 | `72e65570c9e14993037fd95b3fadb99aeb45fa06cb87ceaa3f2b5e2503060aee` |
| `P206首棒-100卡试点/pilot-100.draft.json`（v0.1 对比基线） | 512,080 | `b83c0cb98da9a55d2cca8b386242828984c9c2cd5b3f13f5d8edf5a25468ebd8` |

## 3. 实测输出

### 3.1 新脚本 `check-e04-v0.2.mjs`（原 renderer × v0.2 pilot 100 条）

命令：`node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04原型v0.2适配\check-e04-v0.2.mjs"`，exit 0。

```text
check-e04-v0.2（只读）：原 render-exam-method.js × P-206 正式候选 pilot-100.v0.2.draft.json
输入：renderer=...\P206-E04前端分块原型\render-exam-method.js
输入：pilot=...\P206正式第一棒候选包\pilot-100.v0.2.draft.json
渲染器可直接 import（无需复制/改写）：true；记录 schema=shouzhong/p206/exam-method/v0.1；pilot.meta.schemaId=shouzhong/p206/exam-method/v0.2；阈值=120
全量：100 条；逐条通过 100/100；切片总数 953（{"angles":203,"steps":209,"pitfalls":312,"motherQuestions":108,"examples":121}）；模板 parts 总数 209
长度：最大切片 98 字（P206-EXAM-0097/angles，cardId=YW-B06-01）；最大模板 part 73 字（P206-EXAM-0093#part1）；超 120 切片=0；longSlice=0；渲染最大单块 98 字（P206-EXAM-0097：固定在写作大题，题干由材料与要求两部分组成，近年的收尾多为「以上材料引发了你怎样）；超阈值单块=0
缺失统一占位：空字段 reason 用例=27；stepsMissing=5；template=null=5；模板异常=0；evidence/原文子串检查=1162 项，坏项=0
check-e04-v0.2: PASS（通过 758 / 共 758；100/100 条）
```

实际通过数 **758**（不是沿用旧 384）。逐条记录断言 10 项/条 × 100 = 1000 次 check 调用之外，脚本按固定 check 汇总：文件存在/导出/常量/数据对比/全局统计/边界分支/CSS 基线/聚合判定共 758 个通过项。100 条记录每条均通过：六字段顺序+标签、record 标识/reviewStatus、非模板切片完整渲染/无截断、模板/空模板降级、每片≤120+longSlice 门禁、evidence 原文子串、渲染单块≤120。
（注：输出中“逐条通过 100/100”与“PASS 758/758”均为脚本实测打印，未手工改写。）

### 3.2 旧脚本切 v0.2 输入的临时验证

方式：读取原 `check-e04-e05.mjs` 源码，仅在内存副本中替换 `PILOT_DIR`/`PILOT_PATH` 指向 v0.2 pilot、其余资源路径指向原原型目录；写入本目录 `_tmp-oldcheck.mjs` 运行后删除（连同驱动临时脚本）。原 `check-e04-e05.mjs` 未修改。

```text
check-e04-e05（只读）：E04 分块渲染 + E05 大段文字回归
样例：demo 7 条；代表样例 7 条；覆盖学科 物理、生物、数学、英语、语文、化学
pilot 全量：100 条；空字段 reason 用例 32 个；pilot 字段切片最大 98 字
E05 阈值 120 字/单块（依据：排版规范阅读段最大行宽约 72 汉字，120≈1.7 行；pilot 实测最大 98 字，留余量）；全量 100 条渲染最大单块 98 字（P206-EXAM-0097）≤ 120；超阈值块 0 个
check-e04-e05: PASS（通过 384 / 共 384）
EXIT=0
```
旧脚本仍 PASS 384/384，说明 demo.html 静态数据、E04 分块、E05 阈值断言在 v0.2 输入下全部兼容。

## 4. 覆盖说明（对照原 E04 断言）

| 原 `check-e04-e05.mjs` E04/E05 断言 | 新 `check-e04-v0.2.mjs` 覆盖情况 |
| --- | --- |
| 原 renderer 可 Node import、导出 `renderExamMethod` | 已覆盖（直接 import 原文件，未复制） |
| 六字段顺序 `angles→steps→template→pitfalls→motherQuestions→examples`、标签六项 | 已覆盖（100 条逐条 `<section data-field>` 顺序 + `data-field-order` + 六标签文本） |
| `reviewStatus=待核` 标识、record 标识（pilot-id/card-id/schema） | 已覆盖（100 条逐条 `data-pilot-id`/`data-card-id`/`data-schema`/`data-review-status`/`>待核<`） |
| 空字段 `*MissingReason` 占位 | 已覆盖（27 个空字段 reason；含 steps 5、examples 22、template=null 5；校验 `data-missing*` 与 reason 原文） |
| 模板 parts 渲染/`template=null` 降级 | 已覆盖（100 条模板 parts 209 段，含 `data-template-parts`、逐段文本、`parts===steps[].text`、`template.text===join(' → ')`；空模板 5 条降级文案「随解题步骤缺失」+ `stepsMissingReason`） |
| 非模板切片完整渲染、无截断 | 已覆盖（953 切片逐片 `escapeHtml(text)` 完整命中，`<li>` 数等于切片数，未截断） |
| 每片/每 part 长度 ≤120；E05 渲染单块 ≤120 | 已覆盖（数据切片/part 超 120=0；100 条渲染去标签文本块最大 98，超阈值块 0） |
| evidence 原文逐字子串 | 已覆盖（1,162 项切片 text/evidence + 模板 part 均为 `original.gaokao` 子串；坏项 0） |
| angles 克隆空分支降级「不得补写」 | 已覆盖（边界单测，clone `angles=[]`） |
| pitfalls/motherQuestions 缺失 reason 分支 | 已覆盖（边界单测 clone，不污染源对象） |
| v0.2 特有：`record.schema` 沿用 v0.1、meta.schemaId v0.2、threshold 120、longSlice 门禁、items 与 v0.1 0 差异 | 已覆盖（schema 文件字段检查 + isDeepStrictEqual(items, v01Items)） |
| CSS 同心圆角公式 `28−1−17=10`、`10−1−12<0→0`、宿主令牌回退 | 已覆盖（只读 `exam-method.css` 源码正则断言 + 算术断言） |
| demo.html 演示数据来自 pilot 且 cardId 存在 | 新脚本未逐条解析 demo；由旧 `check-e04-e05.mjs` 在 v0.2 输入下临时切跑覆盖（PASS 384/384，demo 7 条通过） |

## 5. 口径差异/风险/未覆盖项

### 5.1 口径差异（无阻断性冲突）

1. **`record.schema` 与渲染器 `data-schema` 仍为 v0.1**：`schema.v0.2.draft.json` 的 `record.props.schema.const` 明确沿用 `shouzhong/p206/exam-method/v0.1`，`pilot.meta.schemaId` 才是 v0.2；原 renderer 的 `SCHEMA` 常量与输出 `data-schema` 因此为 v0.1。这是 v0.2 既定契约，不是渲染器过期；若正式窗希望 UI 角标显示 v0.2，需另做可选显示增强并同步改校验，不能把 `record.schema` 改成 v0.2（会触发 schema 校验失败）。
2. **`longSlice` 未被原渲染器消费**：当前 pilot 100 条 `longSlice` 计数 0（825 全量也是 0），所以本次 0 回归。但渲染器不读 `longSlice`，若将来数据出现合法 `longSlice:true` 的超长切片，当前实现会把全文放进一个 `<li>`，渲染单块会 >120，触发 E05 回归风险。建议正式窗按 `README-给P206正式窗.md` 第 3 节做折叠兜底（不硬截断、标记可展开）后再接收首批 `longSlice:true`；当前未改原型。
3. **`evidence` 仅数据层校验，渲染器不显示 tooltip/证据**：renderer 只读 `fields` 文本；`evidence` 作为数据契约已逐项校验为 `original.gaokao` 子串（1,162 项，0 坏）。v0.1 原型同样不渲染 evidence，属既有行为；不构成 v0.2 回归。
4. **`templateMissingReason` 不新增**：v0.2 由 `stepsMissingReason` 承担 template 缺失原因；原 renderer 已按 `MISSING_REASON_FIELD.template='stepsMissingReason'` 实现，5 条 `template=null` 均通过。
5. **演示文稿版本口径**：`demo.html` 内嵌静态演示数据与 v0.2 pilot items 逐字段相同（0 差异），旧 check 切 v0.2 输入仍 384/384；demo 未更新文案为 v0.2 属预期（原型未改），正式窗可自行决定是否重生成 demo，但不能修改本草案外目录。

### 5.2 未覆盖/风险

- **真实浏览器 DOM/视觉走查未做**：本次只在 Node 端 import renderer 渲染 HTML 字符串，用正则与去标签文本块检查；未打开浏览器、未跑 `demo.html` 的实际布局、未测 computed style/响应式/键盘可访问性/截图。正式窗若要“页面验收”应另做浏览器走查并留截图证据。
- **CSS 只做源码正则检查**：未计算实际 `border-radius` 渲染值；同心圆角已按源变量公式验证（28−1−17=10；10−1−12→0），未在浏览器测像素。
- **`longSlice:true` 无真实用例**：当前 0 条，只有契约与 README 兜底建议，未实现前端折叠组件；这是后续增强项。
- **正式落位未执行**：按任务约束未复制到 `回执/P-206/`、未改正式窗脚本；采纳步骤见 README。
- **旧 check 384 验证为主观临时副本**：临时文件在草案目录内生成并已删除；原 `check-e04-e05.mjs` 哈希 `abe5d6a...` 未变可作为未改原文件证据。

## 6. 越界声明

- 本任务全程只写 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206-E04原型v0.2适配\`，最终仅 3 个文件（`check-e04-v0.2.mjs`、`README-给P206正式窗.md`、`findings.md`）；临时校验文件 `_tmp-oldcheck.cjs` / `_tmp-oldcheck.mjs` 均在该目录内创建并已删除。
- 未修改 `回执/P-206/`、`回执/P-203/`、`回执/P-204/`、`回执/P-205/`、`回执/P-201/`、`应用/`、`content/`、`法/`、`项目总表.json`、`状态/`、D 盘数据，未修改 `P206-E04前端分块原型/`、`P206正式第一棒候选包/`、`P206首棒-100卡试点/` 中任何文件。
- 未执行线上部署、未操作浏览器、未写任何数据存储。