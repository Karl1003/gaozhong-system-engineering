# P-209 · v39 · 2024 湖北化学 HB-016 限时模考闭环（隔离样板）

> 第73棒（2027-01-01）· 只读消费 v37 冻结候选，产出**可真实操作的离线限时模考闭环**：入口 → 75 分钟倒计时作答 → 交卷确认 → 单选自动判分 + 简答对照参考答案整题自评 → 错因归档 → 本地次日回炉清单（R2_RELEARN）→ 刷新恢复 → 重新作答。**隔离样板，不升正式、不接正式链路、不部署、不打包。**

## 一、目的与边界

- **目的**：把 v36/v37 的「整卷 19 题 325 图」从静态阅览推进到**真实考试闭环**——让用户能在本机离线完成一套完整限时模拟：作答、交卷、得分、看解析、归错因、生成可执行的次日回炉项，并在刷新后保持全部状态。
- **唯一输入**：`回执/P-209/隔离试跑/v37-化学2024整卷schema统一/`（data + assets，只读；未改 v37/v36/v35/正式源/正式 schema）。
- **本轮只新增**：`回执/P-209/隔离试跑/v39-化学2024限时模考闭环/` 与 P-209 共享留痕（第73棒回执、缺口账第四十四轮、子智能体台账第73棒、`状态/P-209.json`、`接力入口/应试专项.md`，由 `relay-dispatch.mjs` 刷新）。
- **不在内**：升正式 schema/正式样例位（D4 待用户签字）、接入正式 v2-split 或 `学业工作台/应用/`、写 P-204/P-203/P-201、部署打包、修改 325 张源图或 93 条源缺陷。
- **无考试日期**：本页不设置也不编造未来考试日，不显示“离考试还有几天”。

## 二、产物清单（确定性产物与证据）

根：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v39-化学2024限时模考闭环\`

| 文件 | 字节 | sha256 | 说明 |
| --- | ---: | --- | --- |
| `index.html` | 276,763 | `5def166a1577e0e832704e7b8613511147c56d9606479945c89fbd461598e8cc` | 离线单文件页面（CSS/JS 内联；325 个静态 `<img src="assets/...">` 带宽高与 alt；不引用任何外链） |
| `data/exam-model-v1.json` | 189,730 | `edd03083d3a9e4532788b08c27002b307a3c9805e8dc25bb84cc0067eaa1ef02` | `schema=p209/exam-model/v1`、`version=v39-chem2024-exam-v1`、`builtAt=2027-01-01`；页面内嵌同源副本 |
| `assets/` | 325 文件 · 706,475 B | 清单聚合 `44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0` | v37 325 图原样拷贝（001—325；323 jpg + 292.gif/321.gif）；按文件名排序 `name:bytes:sha256\n` join 后 sha256 |
| `scripts/build.mjs` | 41,167 | `b600d72bc59d8eda361f10c0fd028a17c79c01dd60df034df66f4b63025d3ea4` | 校验 pins → 生成 model → 拷贝资产 → 渲染 index.html → 写 build-report；固定哈希无时间戳 |
| `scripts/verify.mjs` | 31,449 | `684f3e342d421ebac05daf26ca22f0da937334e18aa9894e0d931149373dd404` | 静态断言 + Edge CDP 运行态断言；内部重跑 build 两次比哈希；写 verify-report 与 5 张截图 |
| `reports/build-report.json` | 1,030 | `6634a93d018cff4f4ff003c51f3e851ec01ea688066f16c8bae9cac99fa9b779` | 结果 PASS；输入/输出哈希与计数 |
| `reports/verify-report.json` | 16,863 | `68250fd532cc9518f7ac9a80fa052a0cfd9bc98a243ce91882e691056351c4f5` | 87/87 PASS；含断言明细、7 步流程、截图列表；`durationMs` 为运行耗时字段（非确定性字段，其余可复跑） |
| `reports/edge-entry.png` | 266,934 | `fe6e4f2c4c230820d8d775c6f08be29a88ec4733529d49a5dcb5188379598426` | 入口页（1280×980） |
| `reports/edge-exam-q1.png` | 216,667 | `de7d3e778a38b580a2b99714b9768d8be8ce50ff8ac715018b91579a95e1fb17` | 作答页 Q1（image-table 选项表 + A–D 单选 + 倒计时 74:59） |
| `reports/edge-exam-q16.png` | 186,076 | `ead8754c1d666e5bd94fb69cd750e40f022163c02855a702283164f4a02d07cf` | 作答页 Q16 简答（题面图 + 小问作答框；进度 15/19） |
| `reports/edge-result.png` | 174,225 | `5fb59b6fadb19aafc6c5025ffa2ed067f0bb44d6983080b944eb3c6ce1427147` | 交卷结果（单选 39/45、对 13 错 1 未答 1；回炉清单 Q2/Q15） |
| `reports/edge-result-scored.png` | 178,638 | `63bbc0de1f3e47fe43899f0ef224f7ac6834515cd6004ed6a18a46f999704ec7` | 自评 8 分后总分 47/100；Q2 错因“审题失误”+ 已回炉 |
| `README.md` | 本文件 | 见第73棒回执表 | 口径、schema、验收、限制、五项原则、开源卡、状态块 |

> 5 张截图均已用图像查看工具目检；重跑 verify 后 5 张截图字节与 sha256 保持一致（页面输出确定性）。

## 三、输入 pins（只读，未改动）

| 输入 | 字节 | sha256 |
| --- | ---: | --- |
| v37 `data/question-sample-v2.json` | 421,958 | `5187f9938690cf6408e46e72c28d27c259d9f9370d7d239970d0e356cbc8413d` |
| v37 `assets/` 325 文件 | 706,475 | 清单聚合 `44cc9a8d015ccfb03cf2d71baa6005c37c953b883d65eb4dd9990ac8431e57f0` |
| v37 源数据身份 | — | `p209/question-sample/v2-candidate` · `v2-candidate-1` · `candidate-not-formal` |

build 每次先核对 data 字节/sha 与 assets 文件数/字节/清单聚合 sha，任一不符立即抛错；verify 再核对一次并检查 v37 data pin 未变。

## 四、数据模型 `p209/exam-model/v1`

顶层仅保留闭环必需字段（不把 `sourceRefs`/`sourceDefects`/`needsHumanReview`/`schemaSpec`/`migrationNotes` 等大块元数据塞进页面）：

- `schema` / `version` / `builtAt`（固定 `2027-01-01`）
- `exam`：`id=HB-016-2024-chem`、`storageKey=p209-v39-chem2024-exam-v1`、`durationMinutes=75`、`durationMs=4500000`、`totalScore=100`、`objectiveScore=45`、`subjectiveScore=55`、`objectiveCount=15`、`subjectiveCount=4`、`answerKey=C,D,B,B,A,B,A,B,D,C,C,D,C,B,B`
- `paper`：`2024 湖北化学 HB-016`、19 题、100 分、75 分钟、分值构成等
- `sections`：v37 `paperSections` 2 条（`section-choice`、`section-free`）原样保留
- `source`：v37 路径与 data/assets 哈希、schema/version/status
- `questions`：19 题。每题保留 `question,type,score,stemBlocks,options,subQuestions,answer,answerKind,answerBlocks,analysisBlocks,missingAnalysisItems,analysisGapNote,counts`；小问保留 `no,label,stemBlocks,answerBlocks,analysisBlocks,answerMissing,analysisMissing`。**题面/选项/小问/答案/解析块与 v37 逐题深度相等**（verify 19/19 断言）。

计数：19 题 = 15 单选 + 4 简答；小问 19 个（Q16 6 / Q17 3 / Q18 4 / Q19 6）；325 图 = 题面 101 + 选项 50 + 答案 32 + 解析 142。页面分区渲染：**作答区 151 图（题面 101 + 选项 50）**，**结果区 174 图（答案 32 + 解析 142）**，合计 325 个图片引用无重复、与 `assets/` 清单一一对应。

数据缺口原样保留（页面显式提示，不臆补）：
- Q18 缺（3）解析（`analysisGapNote` 原文保留）；
- Q19 缺（1）（4）解析（`missingAnalysisItems=[1,4]`，逐小问缺口提示）；
- 其余 93 条源缺陷、47 项复核、325 图公式未转写均留在 v37，本样板不修复。

## 五、闭环行为口径

1. **入口页**：说明真实题源、75 分钟/100 分、45 分自动判分 + 55 分自评、325 图、无考试日期、只写 localStorage 不写 P-204；主按钮「开始考试（75:00）」。下方可展开「评分与数据口径」。
2. **计时**：开始考试写入 `startedAt` 与 `deadlineAt = startedAt + 75 分钟`；倒计时由 `Date.now()` 与 `deadlineAt` 驱动（刷新不重置）；到 0 自动交卷并进入结果页；交卷后计时停止，显示「已交卷」。
3. **作答**：19 题一次一题（上一题/下一题/题号导航 1—19；左右方向键可翻题）；题号按钮区分当前题（高亮边框）与已答题（绿色）；顶部显示「已答 n/19」。
   - 单选：`inline-options` 4 项文本/图文选项各带一个 radio；`image-table` 显示一张选项表图 + 独立 A–D radio；选项内容自带字母前缀不重复显示标签。
   - 简答：Q16—Q19 顶层公共题干 + 各小问标签/题面 + textarea；输入即存 localStorage（任何小问非空即计为已答）。
4. **交卷确认**：自定义弹层（不用 `window.confirm`），显示客观题未答题数与小问未填数；可取消返回继续作答；确认后才判分并锁定。
5. **判分**：
   - 单选 15 题 × 3 分 = 45 分；答对得 3 分，错答/未答 0 分；结果页显示自动得分、对/错/未答计数与逐题判定（正确/错误/未作答）。
   - 简答 Q16 13 / Q17 14 / Q18 14 / Q19 14；**不自动判分**，只提供各小问参考答案与解析，用户对整题自评 0—题分（输入超上限自动夹到题分，不拆小问分值）。
   - 总分 = 单选自动得分 + 简答自评合计（0—100）。
6. **错因归档与回炉**：仅单选错题/未答题进入「待回炉清单」；错因选项 `概念不清 / 审题失误 / 计算失误 / 记忆偏差 / 方法不当 / 其他`；每项带 `R2_RELEARN` 标签与「次日复测」日期（提交时刻 + 24 小时，按本地日期）；可点「标记已回炉」；清单标注本地隔离、不写 P-204。答对题不显示错因框。
7. **刷新恢复**：localStorage 键 `p209-v39-chem2024-exam-v1`；刷新后自动恢复当前视图（入口/作答/结果）、当前题号、选项、简答文本、计时、交卷状态、自评、错因、已回炉标记。
8. **重新作答**：结果页按钮弹自定义确认框；确认后清空 localStorage、自评/错因/回炉记录，回到入口、计时回 `75:00`、进度归零。

## 六、验收命令与实跑输出

在任意目录执行（Windows / Node v22）：

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v39-化学2024限时模考闭环\scripts\build.mjs"
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v39-化学2024限时模考闭环\scripts\verify.mjs"
```

本机实跑输出：

```
P209_V39_EXAM_BUILD OK
data    ...\v39-化学2024限时模考闭环\data\exam-model-v1.json 189730 edd03083d3a9e453
html    ...\v39-化学2024限时模考闭环\index.html 276763 5def166a1577e0e8
assets  325 706475 44cc9a8d015ccfb0
counts  {"questions":19,"singleChoice":15,"freeResponse":4,"subQuestions":19,"images":325,"totalScore":100,"durationMinutes":75,"answerKey":"C,D,B,B,A,B,A,B,D,C,C,D,C,B,B"}

P209_V39_EXAM_VERIFY PASS 87/87
data edd03083d3a9e453 html 5def166a1577e0e8 edge Microsoft Edge 157.0.4341.42
```

verify 覆盖（87 条断言，0 page error / 0 console error）：

- **构建确定性（4）**：build 连跑两次 exit 0；data/index.html/build-report 哈希两次一致。
- **源与模型（静态）**：v37 data pin 未变；build-report PASS 且输出哈希一致；19 题/100 分/75 分钟/15 单选+4 简答/答案序列/19 小问 6-3-4-6；19 题题面/选项/答案/解析/小问与 v37 逐题深等。
- **静态页面（本地离线）**：325 图引用；作答区 151 图、结果区 174 图；19 作答卡 / 19 结果卡 / 19 小问框 / 4 自评输入 / 15 错因选择 / 19 导航；无 `http(s)://`、无外链 script/link、无 fetch/XMLHttpRequest；初始隐藏作答与结果区；assets 325 文件 706,475 B 清单一致；HTML 图片引用无重复且与 assets 清单一一对应。
- **Edge CDP 运行态（7 步）**：
  1. `entry-loaded`：清空 localStorage 后入口加载，325 图 `naturalWidth>0` 全部加载，19 题卡/19 导航/19 小问框；截图 `edge-entry.png`。
  2. `exam-started`：点击开始 → exam 视图，计时「计时中」，1.3 秒后倒计时下降，只显示 Q1，进度 0/19；截图 `edge-exam-q1.png`。
  3. `answered-and-navigated`：Q1—Q14 中 Q2 故意选 A（正确 D）、其余答对，Q15 留空；Q16 第 1/2 小问填文本；进度 15/19；导航切 Q16（截图 `edge-exam-q16.png`）、下一题到 Q17、上一题回 Q16、导航回 Q1。
  4. `refresh-restore`：Page.reload 后仍为 exam、Q1=C / Q2=A / Q15 未选、Q16 两小问文本恢复、进度 15/19、计时未回 75:00、已答 14 单选。
  5. `submitted-result`：打开交卷弹层提示「客观题未答 1 题；主观题未填 17 个小问」→ 取消保持 exam → 再打开确认交卷 → result：单选 39/45、简答 0/55、总分 39/100、对 13 / 错 1 / 未答 1；计时器「已交卷」；Q1 正确、Q2 错误、Q15 未作答；Q2「你的答案 A」且错因框可见，Q1 错因框隐藏；回炉清单 2 项均带 `R2_RELEARN`；Q18 缺（3）、Q19 缺（1）（4）提示可见；325 图全部加载；localStorage 记录已提交；截图 `edge-result.png`。
  6. `result-refresh-restore`：Q2 错因选 `reading` → 显示「审题失误」并能标记已回炉；Q16 自评 8 → 简答 8/55、总分 47/100；输入 99 被夹到 13（校验后改回 8）；截图 `edge-result-scored.png`；Page.reload 后仍 result、总分 47/100、自评 8、错因 reading、Q2 已回炉均保持，325 图加载。
  7. `reset-entry`：重做弹层确认后 localStorage 清空、回 entry、计时显示 75:00。
- **运行期清洁**：无 `Runtime.exceptionThrown`、无 console error。

## 七、五项原则验收表

| 层 | 依据成立？ | 证据 | 档位 |
| --- | --- | --- | --- |
| 实用性 | 成立 | 直接打开 `index.html` 即可完成 75 分钟整卷模考：作答 → 自动判分/自评 → 错因 → 次日回炉 → 刷新恢复；不是只读样张，也不依赖服务器 | 通过 |
| 体系化 | 成立 | 输入 pin → model 生成 → 离线页面 → 静态/运行态验收 → 报告/截图，一条命令链；v37 只读未改；隔离样板边界清晰 | 通过 |
| 模块化 | 成立 | `build.mjs` 负责构建、`verify.mjs` 负责验收、`data/` 模型、`assets/` 原图、`reports/` 证据、`index.html` 展示；各一责，无第三方依赖 | 通过 |
| 一体化 | 成立 | 19 题/19 小问/325 图内容与 v37 逐题深等；数据/资产哈希 pins 对齐；沿用 v37 深色视觉语言；没有第二套题目事实 | 通过 |
| 工程化 | 成立 | `P209_V39_EXAM_VERIFY PASS 87/87`；两次 build 同哈希；Edge 真运行态 7 步 + 5 张实拍截图目检；失败断言会写 FAIL 报告并非零退出；限制如实登记 | 通过 |

## 八、开源借鉴卡

| 层级 | 查了什么 | 命中什么 | 借用级别 |
| --- | --- | --- | --- |
| 项目 | 仓库内 P-209 隔离试跑与技能 | v37 数据/页面（只读消费）；v6 真实闭环的 CDP 验收模式（启动 Edge headless、Runtime.evaluate、Page.captureScreenshot、刷新恢复断言）；P-209 技能流程 | L1 结构复用（仅方法/模式，无复制外部代码） |
| 子项目 | 外部开源考试/判分/错题本实现与许可 | 未引入任何外部仓库、库或资源；页面纯原生 HTML/CSS/JS；判分、计时、回炉与 localStorage 状态均为本包新写 | 无外部代码借用 |
| 模块 | 浏览器自动化 | 仅用 Node 22 全局 WebSocket 直连本机 Edge DevTools Protocol（原生能力） | 无外部代码借用 |
| 小模块 | 回炉标签/错因分类 | `R2_RELEARN`、次日复测与错因枚举为本样板自定的本地隔离口径，不改 P-204 契约 | 无外部代码借用 |

> 许可说明：未复制任何外部代码，因此无新增第三方许可证文件；v37/v6 为本仓库自产隔离产物。

## 九、限制与未覆盖（如实登记）

1. **隔离样板**：未升正式 schema/正式样例位，未接正式 v2-split、`应用/`、`content/` 或 P-204；`candidate-not-formal` 未变；D4 待用户签字。
2. **主观题只有整题自评**：Q16—Q19 未拆小问官方分值细则，也不自动给分；自评分是用户输入，不是客观判分，页面注明「整题自评」。
3. **回炉是本地隔离清单**：仅 localStorage 中的 `R2_RELEARN` 项与「标记已回炉」，不写 P-204、不产生正式事件；刷新同浏览器可恢复，换浏览器/清缓存即清空。
4. **无未来考试日期**：入口页不显示倒计时天数；仅显示本次模考限时 75 分钟。
5. **数据缺口不修**：Q18 缺（3）、Q19 缺（1）（4）解析，325 图公式未转写，93 条源缺陷与 47 项复核均原样保留；可读性依赖 v37 低清切片；可检索题面需另立公式转写单。
6. **未做**：未实现多选/填空等其他题型（HB-016 无）；未做跨设备同步/导出；未接正式题库更新；未用外部 schema 校验器（v38 已另包）；未对 325 图逐张 alt 转写。
7. **浏览器**：仅在 Edge 157.0.4341.42 无头（1280×980，离线 file://）实测；未在其他浏览器/移动端逐项手测；样式含响应式媒体查询但未作为验收范围。

## 十、复用、下一步与状态块

- **复用**：本棒未新增 Skill；复用 `p209-exam-workbench-evolution` 隔离迭代流程与 `sz-exam-real-loop` 真实闭环验收口径；新的「隔离考试闭环 build/verify（CDP 状态机 + 刷新恢复 + 回炉本地化）」可作为后续各科整卷模考样板的构建脚本母版。
- **建议下一步**（不代裁）：① 用户签 D4 → 按 v38 README 做正式化前外部 meta 校验与 v1 兼容层；② 如用户验收 v39 样板，可把此闭环作为可合入正式前的最小演示件评估（仍需明确授权，不自动改正式）；③ 325 图公式转写单、8 张未列图教师复核与 3 小问缺解析仍待内容侧；④ D1—D3/D5 仍待裁。
- **未解决阻塞**：无（D4 等为待用户裁定，不阻塞本隔离样板验收）。

| 字段 | 内容 |
| --- | --- |
| 已用编号 | P-209 第73棒（v39 化学2024限时模考闭环）；不新增知识点编号；模型 id `p209/exam-model/v1` · `v39-chem2024-exam-v1` |
| 已定粒度 | 1 套整卷（19 题 / 19 小问 / 325 图 / 100 分 / 75 分钟）；15 单选自动判分 + 4 简答整题自评；错因 6 类；回炉项按单选错/未答；状态键 1 个；87 条断言 |
| 已用词表 | 限时模考闭环、exam-model-v1、75 分钟 deadline、单选自动判分、简答整题自评、错因归档、R2_RELEARN、本地隔离回炉、localStorage 刷新恢复、缺口原样保留、隔离样板、不升正式 |
| 已定边界 | 在内：v39 隔离目录 + P-209 共享留痕 + Git；在外：v37/v36/v35、正式三源、正式 schema/样例位、`应用/`、`content/`、法、总表、P-200/P-201/P-203/P-204、部署打包、D1—D5 代裁 |
| 对齐声明 | 用户 2027-01-01「继续」；真实考试闭环为唯一验收；只读 v37 冻结候选，无自造题/无编造解析；主观题不硬判自动分；回炉不写 P-204；未部署打包；验收 `P209_V39_EXAM_VERIFY PASS 87/87` |
