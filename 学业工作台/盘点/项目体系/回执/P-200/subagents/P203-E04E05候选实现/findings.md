# P-203 第六棒候选实现前置：E04/E05 参考实现 + 真测试（草案）

- 产出目录（唯一可写）：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P203-E04E05候选实现\`
- 角色：P-200 子智能体（续跑 P-206 首棒后续；为 P-203 第六棒候选实现做准备）
- 日期：2026-12-29
- 输入（只读）：`回执/P-203/objective-attempt-接口示例.md`、`E04-E05-验收向量.md`、`e04-e05-vectors.json`、`20261229-第五棒-合入交接单.md`、`check-e04-e05-vectors.mjs`；形状参考只读 `回执/P-204/relearn-path.mjs`
- 结论：**PASS**——`check-impl.mjs` 真实驱动 E04-01—E04-19 与 E05-01—E05-11，**169/169 通过，exit 0**；P-203 原只读向量校验复跑仍 **333/333 PASS**（未改向量/未越界）。

## 一、交付物清单

| 文件 | 作用 |
| --- | --- |
| `objective-attempt.mjs` | 纯函数 ES module，无外部依赖；导出 `gradeObjectiveAttempt`、`isObjectiveAttempt`、`deriveEvidenceEvent`、`appendQuizAttempt`，另导出辅助/契约函数 `validateQuizAttemptEvent`、`classifyQuizAttemptEvent`、`isSelfAttempt`、`resolveEvidenceMode`、`resolveAttemptUiMode`、`ERROR_COPY`、`SELF_RESULT_COPY`、`describeAttemptError`、`describeAppendError`、`REASON`、`SELF_VERDICTS`、`EVIDENCE_MODES`、`SCHEMA` |
| `check-impl.mjs` | 真测试脚本（只读 `../../../P-203/e04-e05-vectors.json`）；实际 import 实现并驱动 E04/E05 向量及补充断言，输出 PASS 计数，全过 exit 0、失败 exit 1 |
| `findings.md` | 本文件：实现结构、覆盖矩阵、口径差异、采纳步骤、风险与未覆盖、越界声明 |

运行命令与关键输出：

```
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P203-E04E05候选实现\check-impl.mjs"
check-impl（只读真测试）：objective-attempt.mjs 驱动 E04/E05 验收向量
E04 覆盖：19/19（construct 13 + validate 6）
E05 覆盖：11/11
check-impl: PASS（通过 169 / 共 169）
IMPL_EXIT=0

node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-203\check-e04-e05-vectors.mjs"
E04 向量：19 条，类别覆盖：choice-correct, choice-normalized-correct, choice-wrong, fill-normalized-correct, fill-wrong, illegal-enum, illegal-state, missing-field, none, self
E05 向量：11 条，检查点覆盖：E05-1, E05-10, E05-11, E05-2, E05-3, E05-4, E05-5, E05-6, E05-7, E05-8, E05-9
check-e04-e05-vectors: PASS（通过 333 / 共 333）
VEC_EXIT=0
```

## 二、实现结构

### 2.1 `gradeObjectiveAttempt(question, response)`
- 返回 `{ outcome:'graded'|'self'|'none'|'invalid', mode, kind, correct:boolean|null, result:'correct'|'wrong'|'self'|'none'|null, ruleVersion:'single-choice-v1'|'fill-v2'|null, normalized:string|null, reason? }`。
- `question.evidenceMode==='self'` → 不判分，`outcome:'self' / correct:null / result:'self'`；`'none'` → `outcome:'none'`；缺省→按 auto 判分；其他值→结构化 `invalid`（`INVALID_EVIDENCE_MODE`）。
- `choice`：按 `answerRule.normalize`（默认 `trim`、`uppercase`；支持 `lowercase`、`unicode-nfkc`、`remove-whitespace`、`normalize-minus`）归一 → `answerSpace` 检查 → `unique` 与 `correct` 比对；`ruleVersion:'single-choice-v1'`。
- `fill`：按 normalize 步骤依次 `unicode-nfkc`、`remove-whitespace`、`lowercase`、`normalize-minus`、`strip-leading-a-in`、`strip-leading-point`、`strip-trailing-punctuation`、`strip-unit-suffix`（`unitSuffixes` 小写并按长度降序去尾）；`numeric:true` 时解析小数与分数（分母非 0），与 `Number(rule.canonical)` 按 `numericAbsTol`（缺省 0）比较；否则与 `[canonical, ...equivalents]` 归一后比较；`ruleVersion:'fill-v2'`；未知步骤/缺少规则返回 `invalid`（`UNSUPPORTED_NORMALIZE_STEP`/`INVALID_ANSWER_RULE`），不抛。
- `response` 接受 `string | string[]`：单空数组等价单值；多元素按 `canonical/canonicals` 数组逐项归一比较（无数组则 false）。

### 2.2 `deriveEvidenceEvent(attempt)`
- 返回与 `e04-e05-vectors.json` construct 的 `expected` 严格同形（仅 5 键 `outcome, valid, derivedClass, reason, event`）：成功 `{outcome:'event', valid:true, derivedClass, reason:null, event}`；拒绝 `{outcome:'rejected', valid:false, derivedClass:'none', reason, event:null}`；none `{outcome:'none', valid:true, derivedClass:'none', reason:null, event:null}`；不抛异常。
- 校验顺序：`questionId` 非空 → `MISSING_QUESTION_ID`；`evidenceMode` 仅 `auto|self|none` → 否则 `INVALID_EVIDENCE_MODE`；`self+self:false` → `EVIDENCE_MODE_SELF_WITH_SELF_FALSE`；`auto+self:true` → `EVIDENCE_MODE_AUTO_WITH_SELF_TRUE`；none 直接返回；envelope `eventId/ts/sessionId` 缺失 → `MISSING_EVENT_ID`/`MISSING_TS`/`INVALID_TS`/`MISSING_SESSION_ID`；self 分支要求 `selfVerdict∈{pass,keep}` → 否则 `INVALID_SELF_VERDICT`；auto 分支要求合法 `kind`/`answerRule`；构造后用 `validateQuizAttemptEvent` 自检。
- 事件形：`{id, ts, kind:'quiz_attempt', refs, value, sessionId}`；`refs` 按 `questionId, subject, source, secId, typeId, level, unitId, [taskId], evidenceMode, [nodeIds], title, errorTag` 排列，`title = context.title ?? questionId`，`errorTag = correct ? '' : '错因未标'`；self `value` 严格 5 键 `{correct:null, result:'self', selfVerdict, mode, self:true}`；auto `value` `{mode, self:false, correct, result, gradedBy:'auto', answerRuleVersion, response}`；原 `response` 原样写入 `value.response`，`ts` 只在顶层。

### 2.3 读侧/模式函数
- `isObjectiveAttempt(event)`：G6 统一门槛 `kind==='quiz_attempt' && refs.questionId 非空 && refs.evidenceMode==='auto' && value.self===false`。
- `isSelfAttempt(event)`：`kind==='quiz_attempt' && value.self===true`。
- `classifyQuizAttemptEvent(event)`：只读分类，`self:true`（含旧 self 误写 `correct:true/result:'correct'`）→ `self_report`；符合 G6 → `objective_attempt`；否则 `none`；不修改入参。
- `resolveEvidenceMode(item)` / `resolveAttemptUiMode(item)`：从 `item.evidenceMode` 或 `item.refs.evidenceMode` 取单一模式源；`auto` 才 `autoSubmitAllowed/autoSubmitVisible/gradingInvoked=true`，`self` 显示自评按钮且归 `self` 桶，`none` 不产事件归 `none` 桶。

### 2.4 `appendQuizAttempt(store, event)`
- 先 `validateQuizAttemptEvent`；非法返回 `{ok:false, derivedClass:'none', error:{code,message}}`，不写。
- 写入源兼容：`store.append(event)`（mock 可抛）、`store.storage`（`getItem/setItem`，默认 key `sz_events`，JSON 数组）、`store.events` 数组；全部 try/catch 包裹，异常返回 `{ok:false, derivedClass:'none', error:{code,message}}`（`code` 缺省 `APPEND_FAILED`），**绝不抛出、不写事件、不改 `pendingQuestionIds`/`dueQueue`、不改任何计数**。
- 成功返回 `{ok:true, derivedClass, error:null}`，只做隔离计数：self 只 `store.selfCount += 1`；objective 才 `objectiveAttempts += 1`，`correct===true` 时 `objectiveCorrectQuestions += 1`；永不改 pending/dueQueue。
- 用户文案：`describeAppendError`/`describeAttemptError` 与 `ERROR_COPY` 均为中文，不含裸错误码或英文标识。

### 2.5 E05-10 文案
- `SELF_RESULT_COPY = { label:'自评不计掌握', showsSelfVerdict:true, showsCorrectWrong:false, showsObjectiveRatio:false, verdictText:{pass:'自评档：已掌握', keep:'自评档：待巩固'} }`。
- `ERROR_COPY` 覆盖全部拒绝原因码（8 个向量码 + 扩展的 `INVALID_EVENT/INVALID_EVENT_KIND/INVALID_CORRECT/MISSING_EVENT_ID/MISSING_TS/INVALID_TS/MISSING_SESSION_ID/INVALID_KIND/INVALID_ANSWER_RULE/UNSUPPORTED_NORMALIZE_STEP/INVALID_STORE/APPEND_FAILED/INTERNAL_ERROR/DEFAULT`），值不含 `[A-Za-z_]{3,}` 裸英文码。

## 三、覆盖矩阵

### 3.1 E04（19/19）

| 向量 | 操作 | 实现 | 真测试断言 | 说明/未覆盖 |
| --- | --- | --- | --- | --- |
| E04-01 | construct choice-correct | `deriveEvidenceEvent` + `gradeObjectiveAttempt`(choice) | 输出与 `expected` 深等；G6、correct/result 一致、version 合法 | 全覆盖 |
| E04-02 | construct choice-normalized-correct | 同上（trim+uppercase） | 深等；`value.response` 保留原值 `" c "` | 全覆盖 |
| E04-03 | construct choice-wrong | 同上 | 深等；`errorTag='错因未标'`、result=wrong | 全覆盖 |
| E04-04 | construct fill-normalized-correct | `gradeObjectiveAttempt`(fill) | 深等；`−1.0`→`-1.0` 数值容差判对，`fill-v2` | 全覆盖 |
| E04-05 | construct fill-normalized-correct | 同上 | 深等；`1.5 m/s`→去空白/去单位判对 | 全覆盖 |
| E04-06 | construct fill-wrong | 同上 | 深等；`-1/2` 判错 | 全覆盖 |
| E04-07 | construct fill-wrong | 同上（NFKC/lowercase/equivalents） | 深等；`a<b` 判错 | 全覆盖 |
| E04-08 | construct fill-normalized-correct | 同上（去单位后缀） | 深等；`963位` 判对 | 全覆盖 |
| E04-09 | construct self | `deriveEvidenceEvent` self 分支 | 深等；value 恰 5 键、无 gradedBy/response；derivedClass=self_report；不算客观 | 全覆盖 |
| E04-10 | construct none | `deriveEvidenceEvent` none 分支 | 深等；event=null / derivedClass=none | 全覆盖 |
| E04-11 | construct missing-field | `deriveEvidenceEvent` | 深等；`MISSING_QUESTION_ID` | 全覆盖 |
| E04-12 | construct illegal-enum | `deriveEvidenceEvent` | 深等；`INVALID_EVIDENCE_MODE` | 全覆盖 |
| E04-13 | validate_event | `validateQuizAttemptEvent` | 深等；`refs.evidenceMode='AUTO'` → `INVALID_EVIDENCE_MODE` | 全覆盖 |
| E04-14 | validate_event | 同上 | 深等；`correct:true/result:'wrong'` → `CORRECT_RESULT_MISMATCH` | 全覆盖 |
| E04-15 | validate_event | 同上 | 深等；self+`self:false` → `EVIDENCE_MODE_SELF_WITH_SELF_FALSE` | 全覆盖 |
| E04-16 | construct illegal-enum（注：操作类型是 construct，不是 validate） | `deriveEvidenceEvent` self 分支 | 深等；`selfVerdict:'maybe'` → `INVALID_SELF_VERDICT` | 全覆盖 |
| E04-17 | validate_event | `validateQuizAttemptEvent` | 深等；auto+`self:true` → `EVIDENCE_MODE_AUTO_WITH_SELF_TRUE` | 全覆盖 |
| E04-18 | validate_event | 同上 | 深等；self+`self:true` 但 `correct:true/result:'correct'` → `SELF_SHAPE_VIOLATION` | 全覆盖 |
| E04-19 | validate_event | 同上 | 深等；auto 缺 `value.self` → `SELF_FLAG_MISSING` | 全覆盖 |

### 3.2 E05（11/11）

| 向量 | 实现 | 真测试断言 | 说明/未覆盖 |
| --- | --- | --- | --- |
| E05-01 | `resolveEvidenceMode`/`resolveAttemptUiMode`/`deriveEvidenceEvent` | `resolvedModes` 深等 `['self','self']`；`autoSubmitAllowed`/`autoSubmitVisible` 均 false；自评按钮 `['pass','keep']`；派生 self 事件 `objectiveEventProduced=false` | 纯函数/模式级；真实 UI 按钮 DOM 未走查 |
| E05-02 | `deriveEvidenceEvent` self 分支 | `value` 与向量深等；键集合恰 5 个；`derivedClass=self_report`；`isObjectiveAttempt=false` | 全覆盖 |
| E05-03 | `validateQuizAttemptEvent` + `deriveEvidenceEvent` | 正例合法 self_report；反例 self+self:false 拒绝；写侧 derive 同样拒绝；`p204Included=false` | 全覆盖 |
| E05-04 | `deriveEvidenceEvent` none 分支 | `outcome:none`/`event:null`/`derivedClass:none`；不写客观字段 | 全覆盖 |
| E05-05 | `resolveAttemptUiMode`/`resolveEvidenceMode` | `resolutions` 深等（id/resolvedMode/autoSubmitVisible/gradingInvoked/statusBucket）；单一模式源一致；oldIsSelfFill=false 反例仍归 self；auto 项显示/调用判分 | 纯函数级；无实际渲染/判分 UI 调用 |
| E05-06 | `appendQuizAttempt` | `store.append` mock 抛错被捕获不抛；返回 `{ok:false,error}`；event 未落盘、pending/dueQueue/计数不变；状态前进（statusAdvanced=true）；另测 `storage.setItem` 抛错同样捕获且 pending/dueQueue 不变；用户文案无裸错误码 | mock 抛出模拟；未做真实 localStorage/真实应用写入 |
| E05-07 | `classifyQuizAttemptEvent`/`isSelfAttempt`/`isObjectiveAttempt` | 三类事件 results 深等：normal self 与 legacy 误写均归一 self_report、均不算客观；legacyTreatedAsObjective=false | 全覆盖（只读分类） |
| E05-08 | `isObjectiveAttempt` | `p204Included` 深等 `[false,true]`；仅 1 条 objective；`evidenceMode=self` 被排除 | 全覆盖（判定函数级）；未直接 import P-204 文件运行 |
| E05-09 | `deriveEvidenceEvent` + `appendQuizAttempt` | 25 条自评全部派生 self_report 并写入 store.events；objectiveAttempts=2、objectiveCorrectQuestions=1、selfCount=25；pending/dueQueue 原样；结果对象与向量 `expected` 深等（含 pendingClearedBySelf=false、dueQueueChangedBySelf=false、objectiveAttemptProduced=0） | store 按向量 baseline 形状适配；非真实应用 storage |
| E05-10 | `SELF_RESULT_COPY`/`ERROR_COPY`/`describeAppendError`/`describeAttemptError` + `appendQuizAttempt` | label 精确「自评不计掌握」；showsSelfVerdict=true、showsCorrectWrong=false、showsObjectiveRatio=false；verdict 文案含「自评」；自评后客观答对数增量 0；ERROR_COPY 全部中文且不含裸错误码；append/attempt 文案不含 `APPEND_FAILED` 等 | 文案映射/纯函数级；真实结果面板文案走查未做 |
| E05-11 | `classifyQuizAttemptEvent`/`isObjectiveAttempt` | 旧 self 误写归 self_report；fakeStorage 读取调用 0 次、无写入；storageBefore JSON 前后全等；objectiveCorrectQuestions=0 | 只读归一验证；未对真实 localStorage 实例运行 |

### 3.3 额外断言（超出向量期望）
- 直接判分断言：choice C/`" c "`/`c`/A/空/AB；fill 013 `−1.0`/`−1`/`-1`/`1`/`0`/`-1/2`；025 `1.5 m/s`/`1.5m/s`/`1.50`/`3/2`/`3`/容差 1e-9 边界 `1.5000000001` 对、`1.500000002` 错；023 `963位`/`963 位`/`963`/`962`/`2018`；018 `a>b`/全角 `a＞b`/`b<a`/全角 `b＜a`/`a<b`/`a=b`；单空数组 `["−1.0"]` 判对且 derive 原样保留数组；self/none 不判分；缺 answerRule 返回结构化 invalid。
- derive 结构化拒绝：空 questionId、无/非法 evidenceMode、非法 selfVerdict、缺/非法 ts、缺 eventId/sessionId、非法 kind、缺 answerRule、self+self:false、auto+self:true、none 不产事件、null 入参不抛。
- G6 门槛 7 条边界（含严格无 evidenceMode 不纳入、缺 questionId、非 quiz_attempt、self:true 永不为客观）。
- append 成功路径：objective 对题累加 objectiveAttempts 与 objectiveCorrectQuestions、pending/dueQueue 不变；非法事件拒绝且不落盘；空 store 返回 `INVALID_STORE` 不抛。
- E05-06 附加 storage.setItem 抛错用例。

## 四、与 P-203 向量/接口示例的口径差异（不篡改期望）

1. **G6 读侧门槛 vs 接口示例 §0 旧式（已在验收向量 §2 记录）**：旧式 `isObjectiveAttempt = kind==='quiz_attempt' && questionId && !isSelfAttempt` 会把 `refs.evidenceMode='self' && value.self=false` 误判为客观（E04-15 反例即此形）。本实现按向量 G6 统一门槛：`refs.evidenceMode==='auto' && value.self===false`。建议契约下一版同步删掉旧式描述。
2. **P-204 现有 `relearn-path.mjs:68-78` 仍是较宽的旧门槛**：它接受 `value.evidenceMode`、并在 `evidenceMode` 缺失时允许凭 `value.correct` 布尔判定纳入；而 G6 要求 `refs.evidenceMode==='auto' && value.self===false`。本实现按 P-203 向量 G6，未改 P-204；建议 P-204/P-401 合入时把读侧判定统一到 `isObjectiveAttempt`（或对 E05-08 的 `evidenceMode!==auto` 排除保持一致）。
3. **`value.response` 形状**：接口示例写 `string`，方案稿提到 `string|string[]`（填空多空）。本实现 `gradeObjectiveAttempt` 与 derive 均接受并原样保留 `string | string[]`；向量只覆盖单字符串，**多空数组判分未在本轮向量覆盖**（多元素按 `canonical/canonicals` 数组逐项归一，无数组返回 false，属待契约确认的候选口径）。
4. **envelope 校验范围**：`validateQuizAttemptEvent` 按向量只校验 `kind/refs.questionId/refs.evidenceMode/value`（E04-13—19 的 validate 向量不依赖顶层 `id/ts/sessionId`）；`deriveEvidenceEvent` 额外要求 envelope 完整（`eventId/ts/sessionId`），因此新增了向量未出现的扩展拒绝码 `MISSING_EVENT_ID`、`MISSING_TS`、`INVALID_TS`、`MISSING_SESSION_ID`、`INVALID_KIND`、`INVALID_ANSWER_RULE`、`UNSUPPORTED_NORMALIZE_STEP`、`INVALID_STORE`、`APPEND_FAILED`、`INTERNAL_ERROR`。这些只在补充测试断言，不影响 19+11 向量期望。
5. **E05-06 的 `appendThrows` vs 实际 store 形状**：向量输入用 `{action:'appendQuizAttempt', appendThrows:true}` 表达异常场景；本实现按可注入的 `store.append`（mock 抛错）及 `store.storage.setItem`（抛错）复现，属于接口适配，不是改期望。
6. **E05-10 文案**：向量只给常量级期望（label 与三个布尔）；本实现新增 `verdictText` 和 `ERROR_COPY` 中文映射，并额外断言全部值不含 `[A-Za-z_]{3,}`。真实 UI 结果面板的 DOM/文案走查不在本草案范围。
7. **E04/E05 实际 UI、localStorage 与 P-204 联动未做**：本草案是纯函数 + mock + 文案映射级真测试；真实应用接入（`practice-bank.js`/`practice.js`、真实 `LS.events`、E05-1/5/9/10 的 DOM/截图）由具备写权的后续棒完成。

## 五、给 P-203 正式窗 / 合入方的采纳步骤

1. **复制候选实现**：将 `objective-attempt.mjs` 复制到 `回执/P-203/candidates/objective-attempt.mjs`（pilot 候选目录；若正式窗决定采用，再由其按 P-203 写权限并入约定位置）。
2. **新增实现真测试**：将 `check-impl.mjs` 复制为 `回执/P-203/check-e04-e05-impl.mjs`，把其中向量路径 `../../../P-203/e04-e05-vectors.json` 改为复制后相对路径（`./e04-e05-vectors.json`）并重新 `node` 运行，期望 `169/169 PASS`、exit 0。
3. **回归原向量校验**：在 `回执/P-203/` 下运行 `node check-e04-e05-vectors.mjs`，应保持 `333/333 PASS`（本次已只读复跑确认）。
4. **应用层接入（需有写权棒）**：
   - 在客观题作答/自评写入链路调用 `deriveEvidenceEvent`（写侧）与 `appendQuizAttempt`（带真实或兼容 store 适配器，捕获写入异常不阻断练习）；
   - 在展示/状态分类/回炉链路统一用 `isObjectiveAttempt`（G6）与 `classifyQuizAttemptEvent`；
   - 在 UI 模式解析处统一用 `resolveEvidenceMode`/`resolveAttemptUiMode`，不要 UI 另算 `isSelfFill`；
   - 运行既有 `check-objective-evidence.mjs`、`check-learning.mjs` 等应用校验并补 E05-6/E05-10 真实走查（模拟 `QuotaExceededError` 与结果面板断言）。
5. **契约同步建议**：P-203 下一版接口契约把 G6 门槛与 `value.response: string|string[]` 写入正式定义；P-204/P-401 读侧门槛按 G6 统一。

## 六、风险与未覆盖项

- **真实 UI 走查未做**：E05-01/05/10 的按钮显示、自评结果面板「自评不计掌握」实际渲染未在浏览器验证。
- **真实存储未测**：E05-06/09/11 只用 mock `append`/`storage` 与内存 store 验证异常捕获、pending/dueQueue 隔离和只读归一；未对真实浏览器 `localStorage`、真实 `LS.events` 键与 JSON 形状做端到端测试。
- **多空填空未覆盖**：向量只有单值 fill；多空数组按 `canonical/canonicals` 的候选比较口径需 P-203 契约确认。
- **P-204 现有门槛差异**：如按本实现 G6 接入，需确认旧记录（缺 `refs.evidenceMode` 但 `value.self=false`）是否会被排除；本草案未改 P-204，需正式窗决策迁移/回填策略。
- **未改任何正式状态、回执、向量、应用或内容**：仅在本目录写 3 个文件。

## 七、越界声明

- 仅在 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P203-E04E05候选实现\` 写入 `objective-attempt.mjs`、`check-impl.mjs`、`findings.md`。
- **未修改**：`回执/P-203/`（含 `e04-e05-vectors.json` 与 `check-e04-e05-vectors.mjs`）、`回执/P-204/`、`应用/`、`content/`、`法/`、`项目总表.json`、`状态/`，亦未改其他目录。
- 未写入任何长期记忆/偏好；未执行任何部署或安装。