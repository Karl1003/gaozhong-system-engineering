# 复核 findings · P-203 第四棒（E04/E05 验收向量与 024 原页核对）

- 复核方：P-200 复核子智能体（只读）
- 复核日期：2026-12-29
- 复核对象：`回执/P-203/20261229-第四棒-E04E05向量-回执.md`、`E04-E05-验收向量.md`、`e04-e05-vectors.json`、`check-e04-e05-vectors.mjs`、`L0-TEXTBOOK-SX-59-原页核对.md`、`状态/P-203.json`
- 复核依据：`调度/P-203.md`（第四棒）；`回执/P-203/objective-attempt-接口示例.md`
- 边界：本文件只写 `回执/P-200/subagents/复核-P203第四棒/`，未改任何正式状态/回执/候选/应用/content。

## 结论：**PASS**

调度四项任务与两条验收判据全部成立；未发现越界写入；无阻断性缺口。以下缺口清单均为非阻断备注，留待 E04/E05 实施棒与 P-401 合入时消化。

---

## 1. 复跑校验（实测，2026-12-29）

| 命令 | 实测输出（末段） | 退出码 |
| --- | --- | --- |
| `node 回执\P-203\check-e04-e05-vectors.mjs` | `E04 向量：15 条，类别覆盖：choice-correct, choice-normalized-correct, choice-wrong, fill-normalized-correct, fill-wrong, illegal-enum, illegal-state, missing-field, none, self`；`E05 向量：11 条`；**`check-e04-e05-vectors: PASS（通过 299 / 共 299）`** | 0 |
| `node 回执\P-203\check-samples.mjs` | `check-samples(v2): PASS（通过 1116 / 共 1116）`；`第一棒 5 道逐字段保留：PASS；L0 TEXTBOOK-SX-61 原页：已核（课本 p140 / PDF p147）` | 0 |
| `node 回执\P-203\check-p204-input.mjs` | `check-p204-input: PASS（通过 15 / 共 15）` | 0 |
| `node relay-dispatch.mjs --check` | `项目体系校验 PASS：项目 50 个（元素 249 个）；对话槽位 46 个（常驻大窗 5 / 按需窗 3 / 临时小窗 38；W0 6 / W1 7 / W2 14 / W3 19）；错误 0` | 0 |

与回执 §4 声明一致。

## 2. 交付物与哈希核对

回执 §2 所列 10 份交付/更新文件的字节数与 sha256 前 16 位全部与实测一致（`E04-E05-验收向量.md` 9115/17369a02396b74cd；`e04-e05-vectors.json` 37602/1f0286b7fc068a61；`check-e04-e05-vectors.mjs` 20734/ba8a8768f504020b；`L0-TEXTBOOK-SX-59-原页核对.md` 4095/57c478ef7a4da78d；`L0-TEXTBOOK-SX-61-原页核对.md` 7843/9e48c68b96f8fc9e；`SX44客观题20plus说明.md` 21881/bfc1bdd6152c6fc7；`第三棒-验收后合入清单.md` 16996/01a303de0b8b4475；`SKILL.md` 20232/3189978d6d5be306；`_子智能体台账.md` 4262/0f29fce4e1fcd12b；`validate-l0/HANDOFF.md` 1146/fe9ba11174dbe062）。
`状态/P-203.json` 已更新（13:43:34），status=`待验收`、lastReceipt、notes 第四棒段均与回执 §8 一致。
候选 JSON `sx44-objective-samples-20plus.json` 112614 B / 5b02e90f45c6dbcd，mtime 2026-12-28 19:06（未改）；`objective-attempt-接口示例.md` 47cd9be46ab9cd5b、`E04-判分与objective_attempt写入-方案稿.md` c7e2853b89cf4c63（均未改）。

## 3. E04 向量覆盖（调度：≥8 条，覆盖 choice 对/错、fill 归一 对/错、self、evidenceMode:none、缺字段/非法枚举负例）

实测 15 条（要求 ≥8），逐条对照：

| 调度要求类别 | 向量 | 核对结果 |
| --- | --- | --- |
| choice 对 | E04-01（006 / C） | ✓ `correct:true/result:correct/gradedBy:auto/single-choice-v1`，派生 `objective_attempt` |
| choice 归一 | E04-02（006 / `" c "`） | ✓ trim+uppercase→C，保留原答 `" c "` |
| choice 错 | E04-03（006 / A） | ✓ `correct:false/result:wrong`，`errorTag:"错因未标"` |
| fill 归一 对 | E04-04（013 / `−1.0`）、E04-05（025 / `1.5 m/s`）、E04-08（023 / `963位`） | ✓ 三条均按各自 answerRule 归一链实算判对 |
| fill 错 | E04-06（013 / `-1/2`）、E04-07（018 / `a<b`） | ✓ 数值容差判错；等价反例判错 |
| self | E04-09（006 强制 self） | ✓ fact `quiz_attempt`、value 恰 5 键（DR-02）、派生 `self_report` |
| none | E04-10 | ✓ `outcome:"none"`、`event:null` |
| 缺字段负例 | E04-11（questionId 空串） | ✓ `MISSING_QUESTION_ID` |
| 非法枚举负例 | E04-12（`evidenceMode:"autoish"`）、E04-13（事件 `refs.evidenceMode:"AUTO"`） | ✓ `INVALID_EVIDENCE_MODE` |
| 追加非法状态 | E04-14、E04-15 | ✓ `CORRECT_RESULT_MISMATCH`、`EVIDENCE_MODE_SELF_WITH_SELF_FALSE` |

独立抽样复算 E04 判分/拒绝结果：与内置参考判定器结论一致（choice 大小写/空格归一、fill NFKC+去空白+normalize-minus+数值容差、单位后缀剥离、分数解析、equivalent 反例均正确；非法枚举/缺字段/状态错配的拒绝码与接口示例 §2.3 口径一致）。

## 4. E05 向量覆盖（调度：接口示例 11 条检查点各配 1 条可判正反例）

实测 11 条，`checkpoint` 字段 E05-1—E05-11 一一对应无重复：E05-01↔E05-1 …… E05-11↔E05-11（脚本断言 11 个检查点全覆盖）。
重点复核调度点名的三条硬要求：
- 「自评不能生成 objective_attempt」→ E05-02/E05-03/E05-07/E05-09 均断言 `isObjectiveAttempt:false`、`objectiveAttemptProduced:0`，并覆盖 legacy 误写 `correct:true/result:correct` 归一 `self_report`（DR-01）。✓
- 「自评不能清 pending」→ E05-09：基线 pending `[candidate-SX44-025]`，注入 25 条全 pass 自评事件后仍为 `[candidate-SX44-025]`，`pendingClearedBySelf:false`。✓
- 「自评不能改 dueQueue」→ E05-09：基线 `dueQueue:["sx44-relearn:candidate-SX44-006"]` 注入后不变，`dueQueueChangedBySelf:false`。✓
另：E05-08 覆盖 P-204 门 `evidenceMode!=='auto'` 即使 `self:false/correct:true` 也排除（与 `check-p204-input.mjs` 15/15 一致）；E05-06 append 异常被捕获；E05-11 读时归一不改 localStorage。

## 5. 候选快照交叉核对

用只读 node 比对 `e04-e05-vectors.json.candidateSnapshots` 与 `sx44-objective-samples-20plus.json` 的 5 道真实候选（006/013/018/023/025）：
- `kind / typeId / level / nodeIds / answer / answerRule`（含 `equivalenceNote`、`unitSuffixes`、`numericAbsTol`）逐字段全等，0 差异。
- **唯一差异（非阻断，见 G1）**：快照 006 带 `optionsKeys:["A","B","C","D"]`，真实候选 006 无此字段（其字段为 `options[]`，键集合与 optionsKeys 等价）。

## 6. 024 原页核对证据（独立复看）

- 用只读方式直接渲染 `E:\高中系统工程\学业工作台\料\教材资产\教材PDF完整版\数学\数学-必修第一册（人教A版）.pdf`（26,138,616 B）**PDF 第 147 页**：页脚印「**140 第四章 指数函数与对数函数**」；页内「**习题 4.4** → **复习巩固** → **第 3 题**」即火箭题「…v=2000 ln(1+M/m)…当燃料质量是火箭质量的多少倍时，火箭的最大速度可达到 12 km/s？」；同页第 5 题为大西洋鲑鱼题（`TEXTBOOK-SX-61` 题源），与 L0 文档所记相互印证。**原页证据成立**。
- 拆分件 `…\05-4.4 对数函数\02-例题与习题.md` 第 7 行 `<!-- page_src: 147 -->`、第 17—19 行第 3 题、第 37 行页脚「140 …」均与 L0 文档描述一致（OCR 失真仅作定位）。
- 候选 024：`source.originId=TEXTBOOK-SX-59`、`block=习题`、`qNo=3`、`answer=D`、选项 D「e⁶−1（约 402.4）」，与推导 `2000ln(1+M/m)=12000 ⇒ M/m=e⁶−1≈402.4` 相符；候选 `source.page=null`、`reviewStatus=待核` 仍为写时占位（未回写，符合边界）。
- 结论：024 页码「课本 p140 / PDF p147、习题4.4 第3题」成立，可作 `edition=人教A版`、`volume=必修第一册`、`page=140`、`pdfPage=147` 的权威证据，供 P-401/主线回写。

## 7. 边界核对（未越界）

第四棒写盘时间窗 13:40:36—13:43:34（`回执/P-203/` 内 11 份 + `状态/P-203.json`），窗口外文件逐项核对：
- `content/`：2026-12-29 12:00 后 0 个文件改动（未改）。✓
- `应用/`：`应用/src/modules/practice.js` mtime 2026-12-27 15:22（未改）；12:00 后在 `应用/` 仅见 `应用/contracts/lab-modules.json` 13:41:01 改动（内容无 quiz/evidence/objective/P-203 关键词，属并行的 P-209/实验室线，不归 P-203）与 `应用/desktop/build/web-runtime/*` 13:56 改动（在 P-203 回执落盘 13:43 之后，属桌面构建线）。P-203 覆盖面内未见任何应用代码/契约改动。✓
- 候选 JSON `sx44-objective-samples-20plus.json`：mtime 2026-12-28 19:06、哈希未变（未改）。✓
- `项目总表.json`：mtime 2026-12-29 11:41:12，早于第四棒窗口（未改）。✓
- `回执/P-204/`：当日改动均 11:47—11:49（P-204 第三棒补强），第四棒窗口内无改动（未改）。✓
- `回执/P-205/` 13:37—13:43 有改动，属 P-205 第五棒自身窗口（并行），与 P-203 交付清单无交集；P-203 未写 P-205。✓

## 8. 缺口清单（全部非阻断）

| 编号 | 级别 | 内容 | 建议落点 |
| --- | --- | --- | --- |
| G1 | 备注（文档措辞） | `E04-E05-验收向量.md` §1 称 5 份快照含 `optionsKeys` 与真实候选逐字段一致；实测真实候选无 `optionsKeys` 字段（为 `options[]` 的派生键集合），其余 6 组字段全等。 | 实施棒顺手把措辞改为「optionsKeys 由 options 派生」；不影响向量判分。 |
| G2 | 备注（可选补强） | 统一写侧拒绝原因码列了 8 个，向量/脚本实际触发 5 个；`INVALID_SELF_VERDICT`、`EVIDENCE_MODE_AUTO_WITH_SELF_TRUE`、`SELF_SHAPE_VIOLATION`、`SELF_FLAG_MISSING` 尚未配负例向量（调度未硬性要求）。 | E04/E05 实施棒按需补 4 条负例即可，不阻断本棒 PASS。 |
| G3 | 备注（脚本性质） | `check-e04-e05-vectors.mjs` 299 断言中：E04 15 条为内置参考判定器实算比对；E05 的 3/5/7/8/9 为计算或模拟验证；E05-1（`autoSubmitVisible` 等）、4/6/10/11 主要是读 `expected` 常量自检（契约锁定），不驱动真实应用代码——E05-6（append 异常被捕获）与 E05-10（UI 文案）无真正可执行反例。回执 §3 已披露「E04/E05 尚未在应用实现」，不算虚报。 | E05 实施棒必须把 E05-6、E05-10 做成真实测试/走查，不能只沿用常量断言。 |
| G4 | 备注（历史候选文本，非本棒引入） | 候选 024 `source.adaptation` 写「正确项 A 即原题答案」，但其 `answer` 为 `D`（与选项 D、L0 推导一致）；L0 文档未提及该旧文案。第四棒按边界未改候选 JSON 正确。 | P-401/主线合入时订正 024 `adaptation` 文案，并回写 `page=140`、`edition`、`volume`。 |
| G5 | 口径待决（文档已登记） | fill `value.response` 形状：接口示例为字符串、E04 预研稿建议单空数组；向量按字符串并要求实施接受 `string \| string[]`。 | E04 实施棒统一并在契约下一版登记（保持现状即可）。 |
| G6 | 口径提示（实施必看） | 接口示例 §0 引用的契约 `isObjectiveAttempt` 公式不含 `evidenceMode` 条件；`E04-E05-验收向量.md` §2 的读侧门槛额外要求 `refs.evidenceMode==='auto' && value.self===false`（与 P-204 门一致）。两者在 `evidenceMode:'self' + self:false` 脏事件上结论不同：契约原式会算作 objective，读侧门槛/P-204 排除。向量未断言该脏事件的契约原式结果，E05-8 只断言 P-204 排除。 | E04 实施棒落 `objective_attempt` 派生时明确采用「auto 门槛」口径，并请 P-401 在 `learning-evidence.json` 下一版同步登记，避免两处口径漂移。 |

## 9. 判定

- 任务 1（E04/E05 向量）：成立（E04 15≥8、E05 11/11 检查点全覆盖，逐条可判）。
- 任务 2（只读校验脚本 exit 0 + 通过数）：成立（299/299，exit 0；仅 `readFileSync`，无写盘）。
- 任务 3（024 原页核对）：成立（独立复看 PDF p147 原页，课本 p140 / 习题4.4 第3题 / 火箭题一致）。
- 任务 4（复跑既有校验）：成立（check-samples 1116/1116、check-p204-input 15/15、relay-dispatch --check PASS）。
- 边界：成立（未改 `content/`、`应用/`、候选 JSON、`项目总表.json`、P-204/P-205）。
- **总判定：PASS**（缺口 G1—G6 为非阻断备注，带入下一棒）。
