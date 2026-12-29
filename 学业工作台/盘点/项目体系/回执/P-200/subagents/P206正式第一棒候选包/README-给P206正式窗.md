# P-206 正式窗第一棒 · 操作单（schema v0.2 + 抽取器 v0.2 候选包）

> 来源：`回执/P-200/subagents/P206正式第一棒候选包/`（P-200 子智能体候选，只读交付）。
> 本包**未写** `content/`、`应用/`、`法/`、`项目总表.json`、`状态/`，未改任何已有目录。P-206 正式窗只写 `回执/P-206/`。

## 1. 这个包是什么

| 项 | 内容 |
| --- | --- |
| schema | `schema.v0.2.draft.json`：基于 `schema.v0.1.json` 升版。仅新增可选 `slice.longSlice:boolean` + 两条门禁（① `text.length>120 ⇒ longSlice===true`；② 片文本/evidence/模板 parts 必须是 `original.gaokao` 逐字子串）+ 抽取器规则说明；`record.props.schema.const` 仍为 `shouzhong/p206/exam-method/v0.1`（保 100 卡 0 差异）；`reviewStatus` 等全不变；不新增 `templateMissingReason`。 |
| 抽取器 | `build-formal-candidate.mjs`：以 `回执/P-200/subagents/P206-抽取器v0.2候选/pipeline-v0.2.mjs` 为准（规则① `splitTop` 括号/引号配平感知，修 `SX-GN-023 (0,1]`；规则② >120 字切片按顶层 `，,；;`→`、` 重切，≤120 切片原样保留原 evidence，仍超才标 `longSlice:true` 不硬截）。默认写本目录 `pilot-100.v0.2.draft.json`，`--dry-run` 不落盘。 |
| 校验器 | `check-formal-pack.mjs`：schema 与门禁、100 卡（与 v0.1 / v0.2 快照 0 差异、`original.gaokao` 逐字、`longSlice`）、825 全量只读复演（gatePass 825/825、超 120=0、longSlice=0、44 源文件 sha256 前后一致、与 `v02-report.json` 基线一致）、dry-run 不落盘、默认写确定性。 |
| 试点产物 | `pilot-100.v0.2.draft.json`（100 条，与 v0.1 `pilot-100.draft.json` items 逐字段 0 差异）。 |

## 2. 落到 `回执/P-206/` 的文件

复制到 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\`：

| 候选包文件 | 落位建议 | 说明 |
| --- | --- | --- |
| `schema.v0.2.draft.json` | 原样或改名 `schema.v0.2.json` | `build-formal-candidate.mjs` 与 `check-formal-pack.mjs` 同时识别 `schema.v0.2.json` 与 `schema.v0.2.draft.json`（优先前者）。首棒阶段建议保留 `.draft` 名，验收后由正式窗决定是否改名。 |
| `build-formal-candidate.mjs` | 原样 | 只写同目录 `pilot-100.v0.2.draft.json`；`--dry-run` 不写。 |
| `check-formal-pack.mjs` | 原样 | 只读校验 + spawn 本目录 build 做 dry-run/确定性测试。 |
| `pilot-100.v0.2.draft.json` | 原样，或由 `node build-formal-candidate.mjs` 本地再生成 | 生成后字节应与候选包一致（构建确定性；sha256 见 `findings.md`）。 |
| `README-给P206正式窗.md` / `findings.md` | 建议原样 | 操作与实测留档。 |

**只读依赖（不需要复制，脚本自动从工作台 `盘点/项目体系/回执/P-200/subagents/...` 解析）**：

- `P206-抽取器v0.2候选/pipeline-v0.2.mjs`（抽取器 v0.2 模块，import 只读）与 `v02-report.json`（825 基线）、`pilot-100.v0.2.draft.json`（试点快照）
- `P206首棒-100卡试点/sample-100.json`、`pilot-100.draft.json`、`schema.v0.1.json`
- 源数据：`content/knowledge/boards/*.json`（43 个）+ `content/knowledge/unassigned.json`（1 个）= 44 源（只读）

如需把依赖也落在 `回执/P-206/` 或用别处的文件，可用环境变量覆盖：`P206_PIPELINE_FILE`、`P206_SCHEMA_FILE`、`P206_SAMPLE_FILE`、`P206_V01_PILOT_FILE`、`P206_V02_SNAPSHOT_FILE`。
如果正式窗希望把 `pipeline-v0.2.mjs` 复制进 `回执/P-206/`，直接放同目录即可，`build-formal-candidate.mjs` 会优先用同目录的 `pipeline-v0.2.mjs`。

**注意**：`check-formal-pack.mjs` 会额外 spawn 前棒只读校验（`P206首棒-100卡试点/check-pilot.mjs` 与 `P206-825全量预演/check-rehearsal.mjs`，若存在则必跑）；前棒目录不在时这两项自动跳过。它们只读，不写任何文件。

## 3. 复跑命令与期望输出

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206"
node build-formal-candidate.mjs --dry-run     # 只构建不落盘
node build-formal-candidate.mjs               # 写本目录 pilot-100.v0.2.draft.json
node check-formal-pack.mjs                    # 全量只读校验
echo $LASTEXITCODE                            # 0
```

期望输出要点：

- `--dry-run`：`build-formal-candidate: DRY-RUN（未写文件…）`、`records=100 sourceFiles=44 sourceHashesUnchanged=true v01ItemsDiff=0 v02SnapshotItemsDiff=0`，且 `pilot-100.v0.2.draft.json` 字节不变。
- 默认写：`build-formal-candidate: WROTE pilot-100.v0.2.draft.json bytes=512454 sha256=cfacea8bb86608c76ff444fff485e07c0100a8da41c5afb0651a918bf78839f3`（若落位后 schema 改名，pilot 产物字节不变）。
- 校验：`check-formal-pack: PASS（通过 N / 共 N，失败 0）`（本次实测通过数见 `findings.md`）与末行退出码 0；并打印 `825 rehearsal` 一行：`total=825 gatePass=825 gateFail=0 slices=7934 parts=1802 max=118(YY-B01-08/angles) over120=0 longSlice=0`。
- 若本机没有 Node，可使用学业工作台既有 Node 运行环境；脚本只依赖 Node 内置模块。

## 4. 采纳顺序（建议按此顺序，每步留小回执）

1. **schema 采纳**：把 `schema.v0.2.draft.json` 落 `回执/P-206/schema.v0.2.draft.json`；核对 `meta.basedOnSha256` 等于 `P206首棒-100卡试点/schema.v0.1.json` 的 sha256（`5a4236ae250ddad372274ff5c93b0043228436d043e1fa80166cfd1fb00f1d9b`）；确认 `record.props.schema.const` 仍为 v0.1、`reviewStatus` 等未改。
2. **100 卡采纳**：跑 `node build-formal-candidate.mjs --dry-run` → `node build-formal-candidate.mjs`，核对 0 差异（v0.1/v0.2 快照）、sourceHashesUnchanged=true；再跑 `check-formal-pack.mjs` 的 100 卡部分全过。
3. **825 全量只读复演**：`node check-formal-pack.mjs` 已完成（gatePass 825/825、gateFail 0、超 120=0、longSlice=0、44 源 sha256 前后一致、与 `v02-report.json` 基线一致）。不落全量数据文件。
4. **E04 原型导入**：由 P-206 正式窗把 `P206-E04前端分块原型/`（`render-exam-method.js`、`exam-method.css`、`demo.html`、`check-e04-e05.mjs`）复制到 `回执/P-206/`，把 `check-e04-e05.mjs` 的 pilot 输入从 `../P206首棒-100卡试点/pilot-100.draft.json` 改指同目录 `pilot-100.v0.2.draft.json`（items 逐字一致，六字段分块渲染应 0 回归；E05 阈值 120 保留，pilot 最大 98 字，全量最大 118 字）。再跑 `node check-e04-e05.mjs` 确认 PASS。
5. **之后**：首棒正式回执交 P-200 验收线；content 迁移按 §7 闸门另议，不在本棒内做。

## 5. 4 张 YY-B02 卡 `motherQuestions` 与 `angles` 同文：选项与推荐

**实况（只读核对 `content/knowledge/boards/YY-B02.json`，2026-12-29）**：

- 4 张卡 `YY-B02-01 / -06 / -07 / -10`（英语）：原文无 `「」/“”` 引号题干，v0.2 `extractRawV02` 的 `angles = [载体句, 题型句]`、`motherQuestions = [载体句]`（schema v0.1 明文允许：无引号母题时回退原文逐字题干句/首句）。
- v0.2 规则②重切后：`angles` 4 片（载体句切成 3 片 + 题型句 1 片），`motherQuestions` 3 片 = `angles` 前 3 片（逐字同文）。例：`YY-B02-01` angles `[21,99,11,19]`、mq `[21,99,11]`；`YY-B02-06` angles `[11,102,12,19]`、mq `[11,102,12]`；`YY-B02-07` angles `[35,86,11,19]`、mq `[35,86,11]`；`YY-B02-10` angles `[33,79,10,19]`、mq `[33,79,10]`。
- 范围：全量 825 中 `motherQuestions⊆angles` 共 593 条（72%；含 pilot 100 中 73 条）；其余 232 条是带引号母题，不重叠。4 张 YY-B02 卡不在 pilot 100 内。
- 逐字 evidence 未被破坏：mq 每片都是 `original.gaokao` 逐字子串（v0.2 门禁实测 0 失败）。

**选项**：

| 选项 | 做法 | 代价/影响 |
| --- | --- | --- |
| **A（推荐，最小改动）** | 数据层**不动**：保留 mq 与 angles 同文；在 schema/说明中注明「无引号母题回退导致与 angles 载体片同文属预期，非编造」；消费端（E04/前端）如需去重可在展示层折叠同文，不改 JSON | 0 差异（保 pilot 100 与 v0.1 0 diff、全量 825 不改）；不改 schema 数据形状；符合「不编造、不破坏逐字 evidence」 |
| B | 把这类卡的 motherQuestions 置 `[]` + `motherQuestionsMissingReason:'原文无引号题干，回退首句与 angles 同文，去重后不单列'` | 改 4 卡 / 全量 593 卡 / pilot 73 卡 → 破坏 pilot 100 的 0 差异基线，且母题展示位变缺失占位；需改 schema 说明与重算基线；**不推荐首棒做** |
| C | 新增可选 flag（如 `duplicateOfAngles:true`）或新字段并改 schema/校验器 | 又一处 schema 形状变更与全量重写；超出首棒范围，须另开一棒并会审 |

**推荐 A**。若正式窗坚持 B/C：另开一棒，同步升级 schema（替换 `motherQuestions.boundary` 的回退规则）、更新 pilot 0 差异基线（改为对 v0.2 新结果的自基线），并重跑 825 复演。

## 6. 缺失字段口径（`stepsMissing=13` / `examplesMissing=192`）

- 保留 `[] + MissingReason`：`steps=[]` ⇒ `stepsMissingReason`（≥4 字）且 `template=null`；`examples=[]` ⇒ `examplesMissingReason`（≥4 字）；`pitfalls/motherQuestions` 空同理。不得补写、不得空数组无 reason。
- 825 实测：`stepsMissing=13`、`stepsSingle=98`、`pitfallsMissing=0`、`motherMissing=0`、`examplesMissing=192`；模板 `null` 13 条（与 stepsMissing 一一对应），parts 直方图 `1:98, 2:470, 3:214, 4:28, 5:2, null:13`，模板异常 0。
- 不新增 `templateMissingReason`：v0.1 无、v0.2 不加，`template=null` 由 `stepsMissingReason` 统一说明（见 schema `fields.templateMissingReasonNote` 与 findings 决策项）。

## 7. content 迁移闸门（硬）

- 本候选包/本棒**未写 `content/`**：44 个源文件 sha256 前后一致（与 v0.2 报告 `sourceHashesBefore` 逐项相同），mtime 均早于 2026-12-29；`应用/`、`法/`、`项目总表.json`、`状态/` 同样未写。
- **未获 P-200 / content 主控明确批准，绝不写 `content/`**（不新增、不改写、不移动 `content/knowledge/boards/*.json`、`unassigned.json` 或任何 content 文件）。
- 将来获批迁移时的最小方案：旁挂新文件（如 `content/knowledge/exam-method/` 或 `content/knowledge/exam-method.v0.2.json`），**不动**既有 `boards/*.json` 与 `unassigned.json`；迁移前记录 44 源 sha256，迁移后核对 44 源不变 + 新文件可校验；回滚 = 删除新增件，44 源恢复原哈希（未变故无需恢复）。
- 任何迁移都必须：P-200/content 主控批准 + 单独回执 + 复跑 `check-formal-pack.mjs`（以及 P-200 集成门禁）通过。

## 8. 回滚（rollback）

- 未入 `回执/P-206/` 前：删除本候选包目录即可，无外部影响（content 未动）。
- 已入 `回执/P-206/` 后：删除新增的 `schema.v0.2.draft.json` / `build-formal-candidate.mjs` / `check-formal-pack.mjs` / `pilot-100.v0.2.draft.json`（及 E04 改指向的文件），回到 P-206 现有 v0.1 状态；P-200 前棒目录不回收不改写。
- schema 回滚 = 继续用 `P206首棒-100卡试点/schema.v0.1.json`；试点回滚 = 用 `pilot-100.draft.json`（与 v0.2 试点 0 差异）。
- content 侧无需回滚（本棒未写）。

## 9. 留待 P-206 正式窗拍板的决策项

1. **4 卡 / 593 卡 `motherQuestions` 与 `angles` 同文**：建议选 A（数据不动，说明注明回退预期）；B/C 需另开一棒。
2. **`record.schema` 标识**：v0.2 沿用 `shouzhong/p206/exam-method/v0.1`（保 100 卡 0 差异）；文件名/文件级 `schema` 为 `v0.2`。若要求记录内也写 `v0.2`，需重写 100 条 `schema` 字段并更新 0 差异基线（破坏本棒 0 差异），**建议维持现状**，在正式 schema 定稿时统一升。
3. **`templateMissingReason`**：v0.2 不新增独立字段（`template=null ⇔ steps=[]`，由 `stepsMissingReason` 说明）。若正式窗要独立可选字段，另立 v0.2.1/v0.3 可选字段并同步 schema/校验器，不影响现有 100 条。
4. **schema 正式文件名**：保留 `schema.v0.2.draft.json` 还是改名 `schema.v0.2.json`（脚本兼容两者；建议首棒保留 `.draft`，验收后改名）。
5. **E04 原型输入切换**：由正式窗落 `回执/P-206/` 并把 `check-e04-e05.mjs` 输入从 `pilot-100.draft.json` 指向 `pilot-100.v0.2.draft.json`（items 逐字一致，0 回归）；E05 阈值 120 保留。
6. **content 迁移时点与旁挂/合并方式**：须 P-200/content 主控另行批准，不在首棒。
7. **E05 阈值 120**：全量实测超 120 切片=0、最大 118（`YY-B01-08/angles`）；若未来数据触发 `longSlice:true`，前端降级展示（不截断）规则需正式窗确认。

## 10. P-206 正式窗边界

- 只写 `回执/P-206/`；不写 `content/`、`应用/`、`法/`、`项目总表.json`、`状态/`；不改 `回执/P-200/` 与任何既有目录。
- 正式回执由正式窗写回其项目体系流程；`reviewStatus` 全量保持 `待核`（除经人工复核并获批的条目）。