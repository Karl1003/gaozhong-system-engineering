# P-209 v6 真实考试闭环样板（数学 · 隔离试跑）

- 日期：2026-12-30
- 状态：**隔离试跑，未合入正式 `v2-split` / 应用 / content**
- 目的：用 2026 年湖北高考数学 A 级真题，跑通「应试入口 → 限时作答 → 提交判分 → 错题/错因归档 → 次日回炉 → 刷新恢复」最小闭环，并留下可复跑运行态证据。
- 写权边界：只读 `学业工作台/content/quiz/**` 与 `学业工作台/料/题库/**`；所有产物只写在本目录；未改 `学业工作台/应用/`、`content/`、法、D 盘数据；未部署、未打包。

## 一、怎么复跑（两条命令）

```powershell
Set-Location "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v6-真实闭环"
node build.mjs
node verify.mjs
```

- `build.mjs`：读取 `content/quiz/manifest.json` 与 `content/quiz/banks/gk2026-hb-SX.json`，核原卷 HTML SHA-256，选 9 道无待核真题，写 `questions.json`、`index.html`、`build-report.json`，并复制项目既有本地 MathJax 资源到 `vendor/tex-svg.js`。
- `verify.mjs`：用本机 Edge 157 无头模式（`headless=new`）+ CDP 真实点击与刷新；写出 `evidence/runtime-evidence.json` 和 4 张截图。
- 实跑结果（2026-12-30）：`build.mjs` ok=true（9 题，客观 8 / 主观 1，客观 41 分 / 主观 15 分 / 总 56 分）；`verify.mjs` 输出 `P209_V6_RUNTIME_PASS`，**33 项断言全过、7 步点击链、0 页面异常、0 error 级控制台日志**。
- **构建确定性（2026-12-30 第二轮修复；第三轮按多选部分给分规则更新哈希）**：`build.mjs` 中写入 `questions.json` / `index.html` 的 `generatedAt` 改为固定 `baseDate + 'T00:00:00+08:00'`（此前用 `new Date().toISOString()` 导致每次构建哈希漂移；`build-report.json` 仍记实际运行时间）。第三轮 `node build.mjs` 后：`index.html` = `92ba44ad2e522a75c66b2e93771c1a37fb0bd1d08858f60824bc8f47137bb82c`，`questions.json` = `db1a942ffea453c129ebaaa1d79f9b7aa1afa9133a7394fa0b636a75d5132ec2`；`node verify.mjs` 33 断言 PASS；`node p200-adapter-check.mjs` 12/12 PASS。首棒回执中旧哈希 `8b432e90…` 为修复前的一次性构建值，以本节为准。

## 二、样板怎么走通五步

| 要求 | 本样板实现 | 运行态证据 |
| --- | --- | --- |
| 1. 应试入口 ≤3 次点击看到倒计时 / 最该补 / 今天先做哪题 | 入口页 0 点击即显示「离 2027-01-25 还有 26 天」「这科最该补（未诊断时诚实显示尚未诊断）」「今天先做：2026 湖北高考数学真题组」；1 次点击进 9 题 | `runtime-evidence.json` 的 `dom.initialEntry`；`entry-after-reload.png` |
| 2. 一组真实题（5–10 题，含客观题） | 9 题：GK2026-SX-01/02/03/04/05/06（单选）、09（多选）、12（填空）、17（解答）；全部来自 2026 湖北高考数学 A 级原卷，`hasAnswer/hasSolution` 且无待核/自解；题干不含需配图的题 | `questions.json`、`build-report.json`、`exam.png` |
| 3. 限时作答 → 提交判分 | 30:00 倒计时（开始计时作答后真实递减，超时自动交卷）；客观题自动判分：单选精确匹配、多选部分给分（`multi-partial-v1`：全对满分，漏选无错按项给分，错选 0 分）、填空归一化匹配（接受 `√66/6`、`\frac{\sqrt{66}}{6}` 等等价写法）；主观题只给官方解析 + 自评细则，不自动判分 | `runtime-evidence.json`：计时状态「计时中」、倒计时下降；提交得分 `36 / 41`、未全对 1 题、主观自评「部分会（自评）」 |
| 4. 错题/错因归档 → 回炉或次日复测入口 | 客观未全对题进入错因卡（含「漏选（部分得分）」选项），可选错因（概念不清/计算失误/审题偏差/方法不会/漏选（部分得分）/未作答）；点「生成次日回炉任务」写 `reviewTask`（`dueDate=2026-12-31`, `reasonCode=R2_RELEARN`, `questionIds=[GK2026-SX-03]`）；入口显示回炉入口，可提前试跑：回炉答对后状态 `passed`，下次复习 `2027-01-02`（+3 天） | `runtime-evidence.json`：`dom.reviewCreated`、`dom.reviewResult`、`entry-after-review-passed.png` |
| 5. 运行态证据：点击链、判分、错题、回炉、刷新恢复 | CDP 脚本记录点击链与 DOM 断言；`Page.reload` 后入口恢复「最该补：集合运算与三角函数求值」「上次判分 36/41」「待回炉 2026-12-31 1 题」；刷新后仍可打开上次判分与回炉 | `evidence/runtime-evidence.json`、`evidence/*.png` |

## 三、题源与四核

- 题源：`content/quiz/banks/gk2026-hb-SX.json`（学科数学，2026 年湖北高考·新高考 I 卷）。
- 原卷审计：`content/quiz/manifest.json` 的 `sourceAudit.bySubject[SX].sha256` = `学业工作台/料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-数学-打印版.html` 的 SHA-256；`build.mjs` 实算一致后才继续。
- 不编题、不编解析、不编来源：9 题 `stem`、`options`、`answer`、`solution` 均逐字取自题库；`build-report.json` 记录 `noPendingCaveats=true`。
- 主观题 Q17：官方解析原文保留；自评细则 3 条由官方答案整理（分布列、`P(X>k)`、条件概率证明），仅用于自评，不计自动分。

## 四、状态存储与接口契约（给 P-203 / P-204 的草约）

本地存储键：`p209-v6-real-exam-state-v1`（只在本机浏览器隔离副本使用）。

```json
{
  "version": 1,
  "baseDate": "2026-12-30",
  "attempt": {
    "objectiveScore": 36,
    "objectiveMax": 41,
    "wrongIds": ["GK2026-SX-03"],
    "subjectiveSelf": "partial",
    "diagnosis": { "weakestKnowledge": "集合运算与三角函数求值", "nextQuestionId": "GK2026-SX-03" }
  },
  "errorTypes": { "GK2026-SX-03": "概念不清" },
  "reviewTask": {
    "id": "p209-v6-review-2026-12-31",
    "dueDate": "2026-12-31",
    "questionIds": ["GK2026-SX-03"],
    "reasonCode": "R2_RELEARN",
    "source": "p209-v6-exam",
    "status": "pending | passed | failed",
    "passedAt": null,
    "nextDue": null
  }
}
```

- **P-203 客观题事件（草约 v0.2，已按 P-200 应答单 A-01—A-04 / B-01 等对齐）**：只发 `kind:'quiz_attempt'` 事件，**不直接写 P-203 存储**。信封固定六键：`id`、`ts`、`kind`、`refs`、`value`、`sessionId`；`ts` 为带时区 ISO 8601（**顶层不再有 `at`、`evidenceMode`**）。
  - `refs`：`questionId`、`subject`、`secId`、`typeId`、`level?`、`unitId`、`evidenceMode:'auto'`。其中 `subject/secId/typeId/level/unitId` 必须由 `context.questionRelations`（P-401 正式题关系）注入，适配器缺关系直接报 `E_QUESTION_RELATION` 拒绝、不伪造；自检里的 `GK2026-SX-03/04/05` 关系是 **fixture-only 占位**，不是 P-401 正式映射。
  - `value`：`mode`（默认 `'practice'`，可 `context.mode` 覆盖为 `'relearn'`/`'review'`）、`self:false`、`correct:boolean`、`result:'correct'|'wrong'`（须与 `correct` 一致，否则 `E_VALUE_CONSISTENCY`）、`gradedBy:'auto'`，可选 `answerRuleVersion`/`response`；`score/maxScore/examId` 不属 canonical 字段，只进适配器 `localOnly`，不得作为正式派生依赖。`refs.evidenceMode`/`value.gradedBy` 属待登记字段，正式写库前等 P-401/主线登记。
  - 适配器：只读调用 P-200 参考实现 `回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs`（不自改 P-200 目录）；P-203 E04/E05 实施与字段登记前，只在隔离样板通过适配层出草约，不接正式存储。
- **P-204 回炉任务（草约 v0.2）**：`reviewTask` 只保留在 P-209 本地 UI 层（`dueDate/status/passedAt/nextDue/source:'p209-v6-exam'` 全部只进 `localOnly`，`source` 不进 P-204/P-201 枚举）。适配器 `projectP209ReviewTask(localTask, { today, questionRelations, href })` 按 `unitId` 拆成 P-204 `relearnTask`：`taskId:'<unitId>-relearn'`、`unitId`、`kind:'relearn'`、`reasonCode:'R2_RELEARN'`、`reasonLabel:'错题回炉'`、`title`、`shortTitle`、`minutes = max(5, min(20, n×3))`、`questionIds`（同单元去重）、`source:'relearn'`、`due:today`、`href`；投影到 P-201 todayPlan 为 `{unitId, taskId, title, reasonCode:'R2', minutes, source:'dueQueue'}`，不输出 `questionIds/dueDate/status`。P-204 任务 `status/nextDue` 由证据/ReviewEngine 派生，P-209 不外写；跨单元错题拆成多个单元任务；P-209 不直接写 P-203/P-204/P-201 任何存储。
- **本轮对齐自检（2026-12-30 第二轮）**：`node p200-adapter-check.mjs` → `P209_V6_P200_ADAPTER_PASS 12/12`（exit 0；3 条 fixture 关系事件适配通过、5 条无正式关系统一 `E_QUESTION_RELATION` 拒绝、reviewTask 投影为 1 个 `SX-4-4-relearn`、本地 source 不泄漏）；P-200 原始 `selftest-p209-adapter.mjs` → `PASS 28/28`。证据：`evidence/p200-adapter-check.json`。
- **自评隔离**：主观题 `selfRating` 只作为 `self_report`，不写客观 `quiz_attempt`，不进 `R2_RELEARN` 队列；`diagnosis` 只在无客观错题时参考自评，不把它说成客观证据。

## 五、最小合入建议（本棒未执行）

> 正式 `v2-split` 未改；以下只是给下一棒的补丁方案，不直接覆盖。

1. 在 `回执/P-209/prototype/v2-split/源码/` 下新增独立模块（一模块一责，便于拿掉检验）：
   - `应试闭环/题库.mjs`：只读 `content/quiz/manifest.json` + 各科 bank，做四核筛选，输出统一题对象；
   - `应试闭环/判分.mjs`：单选/多选/填空归一化判分 + 主观自评细则 + 最弱知识点诊断；
   - `应试闭环/回炉.mjs`：`R2_RELEARN` 任务 / 刷新恢复 / 回炉判分；
   - `应试闭环/入口.mjs`：只在现有总览/今日区嵌入一张「今日应试」卡，不新增一级导航。
2. 入口层仅改现有五区模板中的总览区（或今日区），加 1 个卡片 + 1 个内嵌视图，满足 ≤3 次点击；不改五区根结构与 v5.1 知识卡功能。
3. 验收：沿用本目录 `verify.mjs` 的 33 项断言，补一条「正式 v2-split 内点击链」DOM 检查；回滚点用 `回执/P-209/prototype/v2-split/` 当前哈希（`验证日志.md` 记录）。

## 六、回滚与边界

- 回滚点：本目录为全新隔离目录；删除 `回执/P-209/隔离试跑/v6-真实闭环/` 即回滚；正式 `回执/P-209/prototype/v2-split/`、`content/`、`应用/` 前后未改。
- 浏览器本地状态回滚：清 `localStorage.p209-v6-real-exam-state-v1` 即可重置样板。
- 未做：未接入 v2-split 正式页、未合入 P-204 正式接口、未覆盖 content、未打包/部署。

## 七、来源借鉴与许可

- 本题库与 MathJax 均为项目既有只读资产：`学业工作台/料/题库/2026湖北新高考I卷-A级打印版/mathjax/tex-svg.js`（项目 `README-打印说明.md` 写明本地 MathJax 3.2.2；复制到本目录 `vendor/tex-svg.js`，未新增下载、未改源码）。
- 本目录 `build.mjs` / `app.js` / `styles.css` / `verify.mjs` 为本棒原创，无新增第三方代码依赖；`verify.mjs` 只用 Node 22 标准库 + 本机 Edge 无头模式。
- 开源借鉴卡见首棒回执；无新增外部仓库代码借用。
