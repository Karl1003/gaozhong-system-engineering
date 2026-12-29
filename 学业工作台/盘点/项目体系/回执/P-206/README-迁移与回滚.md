# P-206 考法结构化 v0.2 · 正式首棒落盘说明（迁移 / 重建 / 回滚）

- 日期：2026-12-29 ｜ 项目：P-206 考法结构化（P-206 正式首棒，P-200 代执）｜ 状态：待验收
- 落点：`content/knowledge/exam-structured/`（**旁挂派生目录**，不改 44 个源文件，不覆盖任何原文件）
- 规模：**825 条** / 7 个分片（YW 46、SX 76、YY 68、WL 363、HX 15、SW 251、unassigned 6）

## 1. 目录清单与哈希

### 1.1 旁挂数据（`content/knowledge/exam-structured/`，9 文件）

| 文件 | 字节 | sha256 |
| --- | ---: | --- |
| `meta.json` | 10,276 | `4cfbcdd03d401e80d8231492df25d681d5509158cad06bd38528240379932375` |
| `schema.v0.2.json` | 17,974 | `a0a36443f816beb58cc81e854fdd56787debc19c4a37e73d4846873de11d304a` |
| `YW.json` | 255,122 | `98ea0e23ecc38ae040d6d5f9b1718451841b7c88109abbbd9f9a2244ce7476bc` |
| `SX.json` | 372,853 | `d98c572817c886ba97a4edd29335146a4d9923ce106434bb93851d6596dcb486` |
| `YY.json` | 324,631 | `fd4ff0474b09ac2a4df93368cbde6aac26a23d7af128b9f6b826f4da1529c962` |
| `WL.json` | 1,810,719 | `a2a1cbc1329ad080791414eed537d8dee3baaeefa48e8693a4c4b93c8667708f` |
| `HX.json` | 82,643 | `fce3eb8544cad09a111af4fbddcc2600864329e2e313a444980a8b4d92e900fc` |
| `SW.json` | 1,230,614 | `951ff14b9efbf868bb6386f9801d628b39b7afa933d8035440f84d739581c4d7` |
| `unassigned.json` | 29,799 | `21f3f086469f142ec9c83b0e4eeac7e21c5746acb4890b66470adfc527d5e4df` |

### 1.2 执行与校验（`回执/P-206/`）

| 文件 | 字节 | sha256 |
| --- | ---: | --- |
| `schema.v0.2.json` | 17,974 | `a0a36443f816beb58cc81e854fdd56787debc19c4a37e73d4846873de11d304a` |
| `pipeline-v0.2.mjs` | 17,971 | `540755bacbafd561ee600ccfdf4b4dc18bc38bf0bb531936af8b87e322e360c3` |
| `build-exam-structured.mjs` | 8,803 | `cda7f43f57be1c16f1270ad561597c61b6fc239dd4e52bb859e933bb3030aeb1` |
| `check-exam-structured.mjs` | 13,699 | `545a27a8c988f6db4a9d10f9547ba93e620ed7b1b0d734a6d7226b7ec06d9b97` |
| `e04/render-exam-method.js` | 10,941 | `7b0f3856b680909ae36f033e09bf4041042e8bf851c97c9520953b7079410e16` |
| `e04/exam-method.css` | 10,217 | `f72fb1da38d26b64bf421cacd70efaac26dde14c6ee199aa0da8d23c636bdb36` |
| `e04/demo.html` | 41,703 | `e8155352a33023a89717928ed0fc43025034ce995497c20e8b68b30d66c9fcf5` |
| `e04/check-e04-e05.mjs` | 13,907 | `abe5d6a2939276b083a7e5e61bc5cf37077fc20586b3afb86a72ab5630adcfaa` |
| `e04/findings.md` | 12,511 | —（原型说明，不参与哈希校验） |

### 1.3 全量 825 条交互总览（亮点交付，`回执/P-206/e04/`）

| 文件 | 字节 | 说明 |
| --- | ---: | --- |
| `demo-825.html` | 5,470,221 | **单文件独立预览**（内联 CSS/JS，无外部依赖）：825 条全渲染、825 个可展开行、学科筛选、关键词搜索、仅看缺口（204 条）、展开/收起全部、随机抽一条、`#row-P206-EXAM-xxxx` 锚点直达展开 |
| `build-demo-825.mjs` | 14,356 | 从 `content/knowledge/exam-structured/` 重建 `demo-825.html` 与 `demo-825-report.json`；自检 825 行/825 卡/218 缺占位/7 学科/无外链 |
| `demo-825-report.json` | — | 生成报告：bytes 5,470,221、sha256 `af2b7a55…`、rows 825、articles 825、missingPlaceholders 218、missingRows 204 |
| `preview-825.png` | 134,696 | Edge 无头真实渲染截图（顶部总览：KPI/条形图/筛选栏/列表） |
| `preview-825-expanded.png` | 189,718 | Edge 无头真实渲染截图（首条展开：六字段卡片分块） |

真实浏览器验证（Edge 157 无头）：`--dump-dom` 在 `#row-P206-EXAM-0759` 下确认 `details[open]` 恰 1 个且为目标行、`#p206-stat` 文本「显示 825 / 825」、空结果提示隐藏；两张截图肉眼确认六字段卡片、筛选栏与 KPI 正常排版。

## 2. 怎么重建（从源卡得到同一结果）

```powershell
# 只读预演：不写盘，打印 825 条统计与校验
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\build-exam-structured.mjs" --dry-run

# 幂等重写：9 个文件逐字节一致（确定性）
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\build-exam-structured.mjs" --write

# 独立复核：文件集/哈希、825 条与源重建逐字一致、44 源 hash 未变、门禁、E04 真实渲染 825/825
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-206\check-exam-structured.mjs"
```

- 源：`content/knowledge/boards/*.json`（43 个）+ `content/knowledge/unassigned.json`，取 `cards[].gsrc.gaokao` 超过 150 字者，共 44 个源文件、**825 条**；`sourceHashes` 逐文件记录在 `meta.json`，构建前后与复核时均一致。
- 抽取器：`pipeline-v0.2.mjs`（两条规则：`splitTop` 括号/引号成对配平感知；>120 字按顶层 `，,；;`→`、` 切分、≤120 保留原 evidence；仍超则 `longSlice:true` 不硬截断，当前 0 条）。
- 编号：`P206-EXAM-0001..0825` 按生成顺序分配；**源卡增删会重排，正式消费请以 `cardId` 关联**（`id` 仅本快照内稳定）。

## 3. 口径与契约

- `meta.schema = shouzhong/p206/exam-structured-manifest/v0.2`，`version = 0.2.0`；分片 `fileKind = exam-structured-subject`；记录 `record.schema = shouzhong/p206/exam-method/v0.1`（沿用已定口径），`reviewStatus = "待核"`。
- `meta.json` 记录 `schemaSha256`、9 文件字节/哈希、`sourceFileCount=44`、`sourceHashes`、`sourceHashesUnchanged=true`、`stats`。
- 六字段顺序 `angles → steps → template → pitfalls → motherQuestions → examples`；E04 渲染单块阈值 120 字。
- 缺失态（不脑补）：`stepsMissing=13`（`template=null` + `stepsMissingReason`，渲染占位「随解题步骤缺失」）、`examplesMissing=192`；`pitfallsMissing=0`、`motherMissing=0`。
- 关键统计：切片 7,934（angles 1,666 / steps 1,802 / pitfalls 2,640 / motherQuestions 884 / examples 942），模板 parts 1,802，最大切片 118 字（`P206-EXAM-0759 / YY-B01-08 / angles`），超 120=0，`longSlice=0`；E04 文本块 40,343，最大块 118，超阈值块 0，缺失占位 218 次。
- `motherQuestions⊆angles`（全量 593 条、4 张 YY-B02）：按方案 A 数据层不动，仅保留标记。

## 4. 回滚（两档，均可逆）

1. **整目录回滚（零影响）**：删除 `content/knowledge/exam-structured/` 即回到落盘前；源卡、其他 `content/` 文件、应用均未被改动。
   ```powershell
   Remove-Item -LiteralPath "E:\高中系统工程\学业工作台\content\knowledge\exam-structured" -Recurse -Force
   ```
2. **只回滚本棒回执/脚本**：`git checkout -- 回执/P-206`（若已提交，用提交前基线）。数据目录与回执互相独立，可单独保留或删除。

## 5. 已知边界（如实声明）

- 未修改 `content/manifest.json` / `content/reports/validate-content.json`，也**未运行** `content/scripts/validate-content.mjs`（该脚本会改写上述受管文件且不扫描 `knowledge/exam-structured/`；留待 content 主控合并时统一执行）。
- 未改 `应用/`，E04 渲染器只在 Node 端以 825 条真实数据验证（字符串/DOM 断言），未做真实浏览器视觉走查；`longSlice:true` 渲染器未消费（当前 0 条，未来出现须先折叠兜底）。
- 落点 `content/knowledge/exam-structured/` 为旁挂新目录；已向总装报备（`提案/P-200-20261229-P206迁移落点与P209接单.md`），若 content 主控要求改址，可整目录移动或按 §4 回滚。
- `P206-EXAM-xxxx` 为预演序号，正式接入前如需稳定编号，另派“正式 ID 分配”任务（以 `cardId` 为键）。