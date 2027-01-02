# v44 · 2024 化学 HB-016 分阶段正式化候选工程（P-209 用户裁定 D4）

> 状态：**candidate-not-formal（候选，非已发布正式数据/正式 schema）**
> 日期：2027-01-02　执行：子智能体（D4 候选工程与门禁验证）
> 上级：`回执/P-209/隔离试跑/`（v36 合并 → v37 schema 统一 → v38 schema 评审 → v39 限时模考 → v40 回炉复测）
> 本目录是**新建候选目录**；未修改 v36/v37/v38/v39/v40 任何原文件，未改正式源/状态/回执/缺口账/接力入口，未做 git、部署、打包。

---

## 0. 一句话结论

**v38 README 要求的外部 meta 校验已用 Ajv 8.17.1 与 Python jsonschema 4.23.0 双引擎完成，meta-schema 与 v37/v39/v40 三个实例全部 0 错误；v1 兼容层（读取适配 + 缺口标注转换器 + 双读校验）11/11 自测通过；HB-016（v39 限时模考 + v40 回炉复测）已按"可原样拷入"结构接入本候选样板包，总门禁 `P209_V44_VERIFY PASS gates=3/3`、退出码 0。**

但这仍是**候选包**：v38 schema 的 `$id=urn:p209:question-sample:v2-candidate:1` 与 `status` 常量均锁定 `candidate-not-formal`，v37 数据自身也是候选状态；是否进入 v2-split 正式基线、是否发布 formal schema，需主线与用户按文末决策简报放行。门禁若任一失败，结论是"保持候选"，本次未出现失败项。

---

## 1. 口径与边界（五步三刀：定边界）

**在内（本目录内可写）**

1. 对 v38 `question-sample-v2.schema.json` 做独立外部 meta-schema + instance 复核，并独立复核 v37/v39/v40 数据。
2. 在本候选目录实现 v1（v36 `question-sample-v1.json`）读取兼容层，与 v2 schema 并存；含接口、转换器、双读校验、负向自测。
3. 门禁通过后，仅把化学 **HB-016**（v39 限时模考 + v40 回炉复测）做成首个正式样板**候选包**：manifest、schema 版本号、v39/v40 产物哈希、v2 校验记录、v1 兼容读取样例、verify/selftest。

**在外（本次明确不做）**

- 不铺开其他学科/其他试卷；不修改 v19/v26/v2-split 正式源、互通 v1–v4 数据层、`content/`、`应用/`、安装版与 D 盘数据。
- 不写 P-204 回炉事件、不写互通索引、不触发重建/部署；v39/v40 的 `R2_RELEARN` 仍只在浏览器 localStorage。
- 不做 git add/commit/push（主线负责）；不打包安装包。
- 不把 v1 异构数据"伪装"成 schema 合法的 v2 实例：完整 v1→v2 迁移依赖源 Markdown 重解析（v37 生成器已做），本层只做**无损读取适配**与**缺口标注草稿**。

---

## 2. 外部 meta 校验（v38 README 硬性要求）

### 2.1 工具与安装（只装在候选目录，不污染全局）

| 工具 | 版本 | 位置 |
| --- | --- | --- |
| Node | v22.23.2（npm 10.9.8） | 系统 |
| Ajv | 8.17.1（draft 2020-12 入口 `ajv/dist/2020`） | `node_modules/`（`npm install ajv@8.17.1`） |
| Python | 3.13.16 | 系统 `python` |
| jsonschema | 4.23.0（Draft202012Validator） | `vendor/py/`（`pip install --target vendor/py jsonschema==4.23.0`） |

### 2.2 校验对象与真实结果

| 检查 | 引擎 | 结果 |
| --- | --- | --- |
| v38 v2 schema 的 meta-schema 校验（`$schema` 指向 2020-12） | Ajv `validateSchema` | **valid，0 错误** |
| 候选 `exam-model-v1.schema.json` 的 meta-schema 校验 | Ajv `validateSchema` | **valid，0 错误** |
| v37 `question-sample-v2.json`（421,958 B，sha256 `5187f993…c8413d`）对 v38 schema | Ajv compile+validate | **valid，0 错误** |
| v39 `exam-model-v1.json`（189,730 B，`edd03083…a1ef02`）对候选 exam schema | Ajv | **valid，0 错误** |
| v40 `exam-model-v1.json`（190,043 B，`ca3fff24…436bf`）对候选 exam schema | Ajv | **valid，0 错误** |
| 同上 5 项（v2 meta、v37 实例、exam meta、v39/v40 实例） | Python jsonschema `check_schema` + `iter_errors` | **5/5 valid，0 错误** |
| v39/v40 ↔ v37 题块深等（19 题；题目级 12 键 + 19 小问×7 键，含全部块） | 本候选 `exam-deepequal` | **19/19 一致，答案键 `C,D,A,B,C,D,A,B,C,D,A,B,C,D,A` 一致** |
| 产物哈希 pin（v36/v37/v38、v39/v40 data/index/reports、三版 325 图 assets 聚合 `44cc9a8d…e57f0`） | 本候选 `artifact-pins` | **全部匹配，pinFailures=0** |

证据 JSON：`evidence/ajv-meta-validation.json`、`ajv-v37-instance.json`、`ajv-v39-instance.json`、`ajv-v40-instance.json`、`python-jsonschema-validation.json`、`exam-deepequal-v37.json`、`artifact-pins.json`、`external-validation-summary.json`；终端留档 `evidence/run-external-output.txt`；复现命令见 `evidence/commands.md`。

### 2.3 两个必须如实说明的发现

1. **exam-model/v1 没有正式 JSON Schema。** v39/v40 是 `p209/exam-model/v1` 信封（`exam/paper/sections/source/questions`），与题卷 `question-sample/v2` 是两种模型。本候选依据两份实例 + v39/v40 README **反向归纳**了 `schema/exam-model-v1.schema.json`（draft 2020-12，同样通过 meta 校验），仅用于本次独立复核，**不是已发布契约**；正式化时应由 v2-split 主线确认或改由正式 schema 位发布。
2. **exam 小问比 v2 少一个 `counts` 键（每版 19 处）。** v39/v40 构建期把小问级 `counts` 裁掉（小问 7 键 vs v2 8 键），题面/选项/小问/答案/解析块本身逐块深等。该投影差异已在 `exam-deepequal-v37.json#omittedSubQuestionCounts` 登记，不计为块不一致。

> 过程修正：首次运行曾把 Ajv 内置 2020-12 meta 当普通 schema 重复 `compile`，触发 `schema with key or id ... already exists`（工具用法问题，非数据问题）。改为 `validateSchema()` + Python `check_schema` 双实现后通过；未改动任何被校验输入。

---

## 3. v1 兼容层设计（与 v2 schema 并存）

### 3.1 先查清的 v1 事实（决定策略，不能想当然）

v36 `question-sample-v1.json`（401,532 B，`p209/question-sample/v1` / `v1-fullpaper`）是 5 个 v35 小样的合并件，**题目形态异构**：

- **Q1–Q15 单选**：`subQuestions: []`，带 `selectedChoice`；无题目级 `counts`、无 `answerKind`。
- **Q16–Q18 简答**：小写 `subquestions: ["（1）", …]` 仅为**标签字符串**；题面/答案/解析块全部扁平在题目级 `stemBlocks/answerBlocks/analysisBlocks`（Q16：35/10/26 块）；有 `answerKind/answerItems/analysisItems/missingAnalysisItems/counts`。
- **Q19 简答**：驼峰 `subQuestions: [{no, blocks}]`，小问只含题面块；答案/解析在题目级（8/7 块）；无 `answerKind`、无 `analysisGapNote`。
- v37 的 v2 统一做了：小问标签抽取（`label` 独立）、块按小问重新切分、补 `item` 注解与派生 `counts/stats`。因此**简答块在 v1/v2 间不是逐块相等**（文本前缀被剥离、块边界变化），不能用"整块深等"证明兼容。

同时实测到两条强不变量：

- **Q1–Q15 九个共享字段**（`question/type/score/stemBlocks/options/answer/selectedChoice/answerBlocks/analysisBlocks`）v1↔v2 **15/15 深等**。
- **19 题图片文件多重集逐题守恒，总计 325 张**（含 image-table 选项图、Q19 小问块内图）。

### 3.2 兼容策略：读取适配为主，转换草稿只标注缺口

源码：`src/v1-compat.mjs`（零第三方依赖，仅 Node 内置）。

1. **自动识别**：`detectFormat(doc)` 按 `schema` 字段区分 v1 / v2；未知 schema 抛 `V1_COMPAT_UNSUPPORTED_SCHEMA`。
2. **统一读取入口** `readQuestionSample(path)`：
   - v2：`{format:'v2', doc, readView: doc, compatibility:{mode:'native-v2'}}`，原样直通，不做任何改写。
   - v1：`adaptV1ToReadView(doc)` 输出与 v2 下游同名的读取视图 `readView.questions[] / subQuestions[]`：
     - 标签字符串 → `{no,label,stemBlocks:[],answerBlocks:[],analysisBlocks:[],counts:null, adapter:{attachMode:'label-only'}}`；
     - `{no,blocks}` → `{no,label,stemBlocks:blocks,…, adapter:{attachMode:'stem-blocks-only'}}`；
     - 已是块结构的小问原样读取（`v2-shaped`）；
     - 派生 `answerKind`（单选→`single-choice`，其余→`reference-answer`）、`selectedChoice:undefined→null`，并在每题 `adapter` 记录来源键与派生项；
     - **空块是"未切分"而非"无内容"**，adapter.note 明确禁止下游误读；原始 `doc` 随结果返回，适配过程不修改原对象（自测做了深拷贝比对）。
3. **双读校验** `dualReadCheck(v1Doc,v2Doc)`：试卷身份/题号序列、Q1–Q15 九字段深等、Q16–Q19 标签序列、19 题图片多重集（325）、单选答案键，共 7 项；任一失败返回 `ok:false` 与定位明细，不抛异常掩盖。
4. **缺口标注转换器** `buildV2ShapeDraft(v1, sourceMeta)`：按 v2 的 16 个顶层键拼出 **v2-shape 草稿**，但显式 `conformant:false` 并登记 5 类缺口：
   - `GAP-FREE-SUB-BLOCKS`：Q16–Q19 小问块无法从 v1 无损机械切分（需源 Markdown 重解析，即 v37 生成器的工作）；
   - `GAP-CHOICE-COUNTS`：Q1–Q15 缺题目级 `counts`；
   - `GAP-V2-STATS`：v1.stats 缺 27 个 v2 派生统计键；
   - `GAP-SCHEMA-SPEC` / `GAP-BASED-ON`：schemaSpec 与 basedOn 溯源需正式发布流程补齐。
   - 自测用 Ajv 反证：该草稿按 v38 schema **必然校验失败**（`schemaSpec=null`、`counts=null`、`stats` 缺键等），防止被误当成正式迁移实例。

> 设计取舍：不重写 v37 的 41KB 源 Markdown 解析器（重复造轮子且无授权改源），兼容层只解决"旧 v1 数据现在能被统一接口读到、保真级别可见、缺口可审计"；正式 v2 迁移事实源仍是 v37 冻结产物。

### 3.3 负向自测（11/11 PASS，退出码 0）

`node src/v1-compat-selftest.mjs` → `P209_V44_V1_COMPAT_SELFTEST PASS cases=11/11`（机器报告 `reports/v1-compat-selftest.json`）。覆盖：未知 schema/畸形文档拒绝、三种小问形态归一、原始文档无损、未知小问形态 fail-closed、真实双读通过、**篡改 v1 答案被定位检出**、**篡改 v2 图片被多重集检出**、v2 直通、转换草稿被 Ajv 反证不合规、输出确定性。

---

## 4. HB-016 首个样板接入清单（仅化学 2024，候选包）

目录 `samples/hb-016-2024-chem/`：

| 产物 | 说明 |
| --- | --- |
| `manifest.json` | 样板清单 v1.0.0-candidate；`formalStatus=candidate-not-formal-pending-mainline-acceptance`；schema 版本与 `$id`、v36/v37/v39/v40 字节+sha256、v39/v40 闭环元数据（75 分钟/100 分/45+55/15+4、storageKey、R2_RELEARN 24h localStorage）、6 件复制产物哈希、三门禁结果、正式接入待办 |
| `v2-validation-record.json` | Ajv 三实例 + Python 五检查 + 深等 + pin + 自测的合并校验记录 |
| `dual-read-record.json` | v1↔v2 双读 7 项检查与汇总（`ok:true`） |
| `artifacts/v39-exam-model-v1.json`（189,730 B）、`v40-exam-model-v1.json`（190,043 B） | 从 v39/v40 只读复制，哈希与 README pin 一致 |
| `artifacts/v39/v40-verify-report.json`、`v39/v40-build-report.json` | 上游构建/校验报告原样留存 |
| `compat/v1-read-sample.json` | v1 兼容读取样例（Q1 单选、Q16 label-only、Q19 stem-only 的归一摘录 + 双读汇总） |

复制完整性：`verify` 复核 6/6 与源哈希一致；`manifest.json` sha256 `5c6a2cce9a454c736541d0bf12c240a5dc455900e42e09cdb3fa4a1211432038`（每次确定性重建相同；若重跑时间戳仅写入 `reports/verify-report.json`，不进 manifest）。

**未接入**：其他 5 科、其他年份/试卷、v2-split 正式页面、互通索引、P-204 事件。

---

## 5. 门禁命令与真实输出

```powershell
# 工作目录：v44-化学2024正式化/
node src/external-validate.mjs     # 退出码 0，overallPass=true（7 个 gate 全 true）
node src/v1-compat-selftest.mjs    # 退出码 0，PASS cases=11/11
node src/build-sample.mjs          # 退出码 0，6/6 artifacts intact
node src/verify.mjs                # 退出码 0
```

`node src/verify.mjs` 真实输出（`evidence/run-verify-output.txt`、`reports/verify-report.json`）：

```text
P209_V44_VERIFY PASS gates=3/3
  [PASS] A_externalMetaAndInstances
  [PASS] B_v1CompatSelftest
  [PASS] C_hb016SampleIntegrity
  external: ajvMeta=true ajvV37=true ajvV39=true ajvV40=true python=true deepequal=true pins=true
  v1 selftest: 11/11
  sample artifacts: 6/6 intact
```

**门禁结论：通过（候选工程内）。** 无失败项、无跳过项（Python 依赖已本地安装，未降级为"仅 schema-lite"）。

---

## 6. 主线正式接入建议（本次只建议，不执行）

### 6.1 现状接口（只读核查）

- **P-209 正式基线**（项目空间 `子项目/P-209-应试板块/AGENTS.md` 明示）：`学业工作台/盘点/项目体系/回执/P-209/prototype/v2-split/`。
  - 数据加载：`源码/应试/数据.mjs` 以 `*_EXAM_REL_PATH` 只读加载隔离试跑各卷 `*-exam-pack.json`；当前化学包是 **v25** `隔离试跑/v25-化学2024整卷应试闭环/chemistry-exam-pack.json`（旧整卷，非 v37/v39/v40 的 HB-016 新链）。
  - 模块：`源码/应试/{存储,界面,判断,判分,数据}.mjs`；重建/校验：`skill/p209-split-maintain/scripts/重建并校验.mjs`、`check-preview-v2.mjs`；门禁标识 `P209_SPLIT_GATE_OK`（状态文件记载 v1.16 基线 245/245、67 项检查）。
- **互通数据层**：`回执/P-209/互通/v1–v4/`；v4 单源 `v4/lib/interop-v4.mjs` + `v4/data/统一查询索引-v4.json`（约 3.4 MB）+ `v4/_基线-pins-v4.json`（状态记载 148 pins、verify 97/97）。`互通/v2/adapters/exam-resolver.mjs` 只解析 P-206 考法/P-401 题关系，不加载题卷。
- **正式 schema 位**：`学业工作台/content/schemas/`（`content.schema.json`、`exam-chain.schema.json`、`topic.schema.json`）。其中 `exam-chain.schema.json` 管"技能/路径/出题思路"，**不是题卷实例 schema**；`content/` 本次明确不可动，进入需 P-401/P-402/content 线授权。
- **状态锁**：v38 schema `$id=urn:p209:question-sample:v2-candidate:1`，且顶层与 basedOn 内 `schema/status` 常量分别锁 `p209/question-sample/v2-candidate`、`candidate-not-formal`。v37 实例同为候选状态。

### 6.2 建议的正式化路径（分阶段，每阶段可回滚）

1. **schema 发布（P-209 自有位，先不碰 content/）**：在 v2-split 内新增一等契约目录，建议 `prototype/v2-split/源码/应试/schemas/question-sample-v2.schema.json`，从本候选 `schema/question-sample-v2.schema.json` 冻结拷贝并改正式身份（新 `$id` 如 `urn:p209:question-sample:v2:1`、`schema` 常量 `p209/question-sample/v2`、`status` 放开为正式枚举或新增 `formal`）；同步产出 **formal 状态实例**（建议以 v37 为源做一次"状态提升副本"，重算 sha256 与 `basedOn`，保留 v37 候选原件不动），不得直接改 v37。候选 `exam-model-v1.schema.json` 一并交主线评审，确认后同样去 candidate 化。
2. **v2-split 数据接入（双读不删旧包）**：在 `源码/应试/数据.mjs` 新增 HB-016 加载器（v37 v2 题卷 + v39/v40 闭环模型 → 现有 exam-pack 视图），保留 v25 化学包与旧加载路径；判分/作答模块复用现有 `判分.mjs`（客观题自动判分；简答仍只作参考答案、不自评计掌握红线）。
3. **过 v2-split 重建门禁**：运行 `node skill/p209-split-maintain/scripts/重建并校验.mjs` 与 `check-preview-v2.mjs`，直到 `P209_SPLIT_GATE_OK`；若新增题包改变计数/哈希基线，**显式更新基线期望值并在回执说明**，不得放宽检查。
4. **互通（按需，不阻塞样板）**：仅当 HB-016 题级数据要进统一查询索引时，按 `互通/v4` 流程改 `v4/build.mjs`、重钉 `_基线-pins-v4.json`（148 pins）并复跑 verify（当前 97/97）；`exam-resolver` 的 P-401 `effective` 口径（仅 live question-map status=active，3/163）不得因候选数据被抬升。
5. **回炉事件化（另立授权）**：v40 的 `R2_RELEARN` 目前仅 localStorage；若要写 P-204 回炉/次日变化，需 P-204 owner 确认事件契约与存储迁移，本候选不代办。
6. **扩科闸门**：其他科/卷复用同一套门禁（外部 meta+instance、v1 兼容、深等/pin、verify 全绿 + 真实做题—判分—回炉闭环证据），逐科放行；未过则保持候选。
7. **content/ 发布（跨项目授权）**：若要把题卷 schema 放进 `学业工作台/content/schemas/` 或经 P-402 内容包准入，走 P-401/P-402/content 线评审；在此之前 P-209 自有位即为可回滚的正式接入位。

### 6.3 决策简报（需用户/主线拍板）

| 选项 | 内容 | 后果/风险/成本 | 推荐 |
| --- | --- | --- | --- |
| **A. 验收候选，进入主线正式化** | 采纳本候选证据与样板；按 6.2 第 1–3 步在 v2-split 自有位发布 formal schema + HB-016 加载器并过 `P209_SPLIT_GATE_OK`；互通/P-204/content 另走授权 | 成本：主线约 1 个工作批次（schema 去候选化、状态提升副本、加载器、重建门禁、回执）；风险：低，双读保留 v25 可回滚；收益：首个"真卷—限时—判分—回炉"样板进入正式基线，后续科可复制 | **推荐**（门禁已全绿，且严格限定 HB-016 不铺量） |
| **B. 保持候选，暂不接正式链路** | v44 留在隔离试跑，等 P-402 内容线/其他科样板或用户后续指令 | 成本：零改动；风险：v39/v40 闭环仍只在隔离 HTML，正式基线继续用 v25 旧化学包；收益：不触发任何跨项目授权 | 若主线本批次无窗口，选 B 也安全，候选可原样拷入 |
| **C. 只吸收门禁与 v1 兼容层** | 把外部校验脚本和 `v1-compat.mjs` 并入 v2-split 校验，HB-016 样板不接入 | 成本：小；风险：低；收益：正式门禁先获得 Ajv/Python 双引擎与 v1 读取能力，但闭环样板仍未上线 | 可作为 A 的第一步，不建议单独停在 C |

---

## 7. 目录索引

```text
v44-化学2024正式化/
├─ README.md                         # 本文件
├─ package.json / package-lock.json  # ajv 8.17.1 本地依赖
├─ schema/
│  ├─ question-sample-v2.schema.json # v38 schema 冻结副本（sha 248286e2…da6e6）
│  └─ exam-model-v1.schema.json      # 候选：v39/v40 exam-model 反向归纳契约
├─ src/
│  ├─ paths.mjs                      # 路径/哈希/资产聚合
│  ├─ external-validate.mjs          # Ajv 外部校验 + Python 编排 + 深等/pin
│  ├─ meta_check_jsonschema.py       # Python jsonschema 独立复核
│  ├─ v1-compat.mjs                  # v1 读取适配/双读/缺口转换器
│  ├─ v1-compat-selftest.mjs         # 11 例（含负向）
│  ├─ build-sample.mjs                # HB-016 样板包构建
│  └─ verify.mjs                      # 总门禁 A/B/C
├─ evidence/                        # 命令、版本、真实输出与全部 JSON 证据
├─ reports/                         # verify-report.json、v1-compat-selftest.json
├─ vendor/py/                        # 候选目录内 jsonschema（不污染全局）
└─ samples/hb-016-2024-chem/        # 首个样板候选包（manifest/校验记录/产物/兼容样例）
```
