# HANDOFF · v43 物理 2026 HB-005 限时模考闭环 · verify.mjs 验收草案（子智能体 C）

> 状态：**草案完成，待与并行子智能体 B 的 build 草案集成后真跑**。本目录只含 `scripts/verify.mjs` 与 `reports-dry/` 驱动自检证据；未改动 v42 / v43 包目录、未跑 git、未联网、未部署。

---

## 1. 一句话状态

`verify.mjs` 已按 `隔离试跑/v43-物理2026限时模考闭环/SPEC.md`（含主对话 3 条勘误）写完：**静态断言 + Edge CDP 运行态 8 步 + 5 张截图 + JSON 报告**，`node --check` 通过，并用 v42 页面做了 `--dry`「启动—采集—截图」干跑（CDP 驱动本身跑通）。**因 B 的 v43 页面尚未产出，未能对 v43 真跑**，运行态选择器/文案的最终命中率需集成后由主对话或 B 联调确认（风险见 §7）。

---

## 2. 交付物与路径

| 文件 | 说明 |
| --- | --- |
| `scripts/verify.mjs` | 验收脚本（约 88 KB，1280 行级，ESM，Node ≥18 全局 WebSocket；本机 Node v22.23.2） |
| `HANDOFF.md` | 本文件 |
| `reports-dry/dry-entry.png`（309,922 B） | `--dry` 对 **v42** 入口截图，证明无头 Edge 1280×980 启动/导航/截图正常 |
| `reports-dry/dry-exam.png`（313,161 B） | `--dry` 对 v42 点开始后的作答页截图 |
| `reports-dry/dry-report.json` | 干跑采集结果（v42 title/卡片/计时 149:59 等），仅驱动自检 |

> `reports-dry/` 是干跑证据，**不是** v43 验收报告；正式报告在 `PKG_DIR/reports/verify-report.json`，5 张截图在 `PKG_DIR/reports/edge-*.png`。

### 运行方式

```powershell
# 集成后：把本文件复制到 隔离试跑/v43-物理2026限时模考闭环/scripts/verify.mjs
# 在该包目录执行（默认 PKG_DIR = path.resolve(HERE,'..')，即包根；会重跑两次 build.mjs 比对哈希）
node verify.mjs
# 也可显式指定包目录：
node verify.mjs "E:\...\隔离试跑\v43-物理2026限时模考闭环"
# 仅自检 CDP 驱动（跳过全部静态/build，产物只写本草案 reports-dry/，不写 PKG_DIR）：
node verify.mjs --dry "<任意含 index.html 的包目录，如 v42>"
```

- 退出码：全过 `0` 并打印 `P209_V43_WULI_EXAM_VERIFY PASS n/n`；任一失败 `1`，写 `ok:false` 的 FAIL 报告并打印首条失败 `名称 + observed`。
- Edge：固定 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`（可用环境变量 `P209_EDGE` 覆盖），`--headless=new --remote-debugging-port=0`（随机端口）+ 临时 `--user-data-dir`，`file://` 打开 `PKG_DIR/index.html`，视口 1280×980。
- 仓库根从脚本位置逐级上溯，直到存在 `学业工作台/content/quiz/banks/gk2026-hb-WL.json`，不写死层数（复制到 v43 包 `scripts/` 后同样能定位）。
- 纪律：运行态**只读 DOM、属性、`localStorage`、`document.title`**，不读页面内部 JS 变量；`localStorage` 仅在临时 profile 内先 `removeItem` 清本键，不碰用户真实浏览器数据。

---

## 3. 断言清单与分组计数

> 口径说明：下表「源码调用点」是 `assert(` 在源码中的处数；运行态步 5 的回炉清单 `for (const q of [4,7,8,10]) assert(...)` 1 个调用点运行时展开为 4 条，故**全绿时写入报告 `items` 的实际条数 ≈ 220**（静态 132 + 运行态约 88）。条件分支（`#review-summary`、内嵌 `#exam-data`、`answerKind` 归一）在 B 按契约产出时均会执行。

### 3.1 静态断言：132 个调用点（6 组）

| 组 | 数量 | 覆盖（SPEC §8 静态条） |
| --- | ---: | --- |
| A 前置 / 两次 build 确定性 / 输入 pins / build-report | 20 | 7 个前置文件；build 两次 exit 0；`data`/`index.html`/`build-report.json` 三哈希两次一致；题库 41033 B + sha256、源 MD 34517 B + sha256、KaTeX `katex.min.js` 275414 B + sha256；build-report `ok/version/tool/outputs.model|html.sha256/outputs.assets.count=12`；`counts` 十一项守恒（15/7/3/5/100/40/60/75/figures12/figureFiles12/**figureQuestions11**）；`answerKey` |
| B 题库本体守恒 / 答案合法 / MD 原句 | 17 | count=15、n=1..15、分值序列 `[4×10,8,9,9,16,18]`、type 序列、**原始 `kind` = choice×7/multi×3/subjective×5（勘误③）**、单选 `D,C,B,C,C,B,B`、多选 `AC,BD,AD`、quality/ocr/hasAnswer/hasSolution/answer/solution 15/15；10 选择选项 A—D 齐备且非空、答案合法（多选 2—3 字母升序⊆ABCD）；MD L31/L33 原句（半角逗号） |
| C model 守恒 / 答案解析 / 前缀 / 判分常量 | 32 | `schema=p209/exam-model/v1`、15 题、n、分值序列与合计 100、kind 序列、**`answerKind` 归一 `single-choice×7/multi-choice×3/reference-answer×5`（勘误③，字段存在时硬断言）**、total/objective/subjective 与 `100=40+60`、28+12=40、answerKey、单选/多选答案、多选升序合法、exam.id、75min/4500000ms、durationNote/scoringNote 引 MD、storageKey/version/baseDate、15/15 答案与解析非空、Q11—15 去「（N 分）」前缀、Q1—10 无 `n．` 前缀、`multiPartial=2`、规则含 4/2/0、HTML 含 partial/部分 分支与判分函数 |
| D 图映射 / assets 逐字节 | 10 | `question.figures` 合计 **12** 条、唯一文件 **12**、11 个带图题映射与顺序（Q11=`doc-0061→doc-0073`）、无图题 Q1/Q2/Q3/Q6 为空；assets 12 文件存在 / 字节 / sha16 / 与图源逐字节一致（4 条聚合，明细进 `observed`）、总字节 **1,580,275**、目录恰好 12 个 png |
| E HTML 结构计数 | 22 | 15 `.card.exam-card` + 15 `.card.result-card` + 15 `.qnav-btn`，且 `data-q`/`data-goto`=1..15；**28 radio（`type=radio`+`choice-input`）/12 checkbox（`type=checkbox`+`choice-input multi-input`，勘误③按 type 计数，不按题库 kind 过滤）**，Q1—7/Q8—10 的 `name=q{n}`、`id/value=q{n}-A..D`；5 `textarea.ans-text[data-q=11..15][rows=5]`；5 `input.self-score[type=number]` 且 min=0/max=8,9,9,16,18；10 `select.reason-select[data-q=1..10]` 且每框 6 个 code（占位空 option 不计，兼容单/双引号与属性顺序）；**12 `figure.fig` + 12 `img.fig-img`**（勘误①）、src=`assets/doc-*.png`、alt 含「第…题…图」；`p.fignote`=9 且题库「（见图：」实测也是 9（Q4/Q7/Q11×3/Q12/Q13/Q14/Q15） |
| F 公式 / 离线 / 视图 / 计时 / 残留 / 文案 / 弹层 / 内嵌 | 31 | KaTeX `class="…katex…"` 片段 ≥30、无 `katex-error`、可见 HTML 无裸 `$`/`\dfrac`/`\sqrt`（已剥 script/style/注释/`<annotation>`/aria-label）、woff2 已 base64 内联、无外部 fonts url；无 http(s) 外链 src/href、无外链 script/link、无 `fetch(`/`XMLHttpRequest`；三视图容器存在且初始仅 entry 可见（`hidden` 布尔属性感知）、body `data-view`、初始计时 `75:00`（兼容内层嵌套标签）；8 个旧口径残留串全无；title 含「2026 湖北物理/v43/隔离样板」、正文含 v43/第77棒/隔离样板；入口 12 项关键文案（**「7 单选」「3 多选」「5 非选择」「选对不全」「2 分」「整题自评」「只写本地」「P-204」「官方掌握」「非选择题不进复测」等，勘误②**）；34 个关键 `#id` 齐全；交卷/重做/复测三弹层初始 hidden；内嵌 `#exam-data` model 副本题数=15、answerKey 正确 |

### 3.2 运行态 8 步：85 个源码断言点（步5 循环展开后约 88 条）

| 步 | 名称 | 断言点 | 固定样例要点（严格照 SPEC §8 表） |
| --- | --- | ---: | --- |
| 1 | `entry-loaded` | 10 | 入口可见；title；15 卡/15 导航/5 文字框；四格 **15/100/75:00/12** 且统计区含「图」；声明「选对不全 2 分」「P-204」「非选择题不进复测」；初始 75:00；`innerText` 无裸 `$/\dfrac/\sqrt`；截 `edge-entry.png` |
| 2 | `exam-started` | 7 | 开始→exam、`计时中`、1.3s 后 `74:59`（带 2.5s 轮询兜底）；可见卡仅 Q1（导航当前态标记若有须为 1，无标记不硬 FAIL）；进度 `0/15`；Q1 四 radio 无图；Q4 1 个 `figure.fig`/`doc-0004.png` 且 `naturalWidth>0`；截 `edge-exam-q1.png`、`edge-exam-q4.png` |
| 3 | `answered-and-navigated` | 4 | Q1D/Q2C/Q3B/**Q4A（错，正 C）**/Q5C/Q6B、Q7 空；Q8 仅 A、Q9 B+D、Q10 A+B；Q11/12/15 填字、Q13/14 空；进度 `12/15`；Q11 两图顺序 doc-0061/doc-0073；prev/next 往返 Q10/Q11 |
| 4 | `refresh-restore` | 7 | reload 仍 exam；Q1D/Q4A/Q7 未选、Q8 仅 A、Q9 BD、Q10 AB；三段文本保留、Q13/14 空；进度 12；计时未重置（非 75:00 且不回退，+2s 容差） |
| 5 | `submitted-result` | 19（含 4 题循环） | 弹层「客观题未答 1 题」「主观题未填 2 题」；取消仍 exam；确认后 `26/40`、`0/60`、`26/100`；`#res-correct` 对5/错1/未答1，多选 全对1/部分1/错1（多选计数允许在 `#res-correct` 之外单列，已合并整个 result 文本判定）；Q4 你的 A/正确 C、Q8 部分+2（兼容 `2/4 分`）、Q10 错 0、Q9 全对 4；回炉 4 项 Q4/Q7/Q8/Q10 且不含 Q9；`#res-review-line` 待回炉4/已通过0（`#review-summary` 若存在同判）；Q1 错因框隐藏、Q4 显示（按 `hidden`/`display:none`/`visibility`/零尺寸综合判定）；截 `edge-result.png` |
| 6 | `retest-flow` | 23 | Q4 错因 `careless`→开复测：标题 Q4/单选/4 分、副标题含 `2027-01-03`（交卷 2027-01-02 +24h）、克隆含 doc-0004 与 4 个 `name=retest-q4` radio、含 `.stem`；空提交拦截且 attempts 不增；B 错 attempt1 `picked=B/score=0/passed=false`（反馈「第 1 次」兜底）；C 对 attempt2 `passed=true`、按钮禁用且文案「已通过」；截 `edge-retest-pass.png`；关闭后 `#retest-question` 子节点=0。Q8 错因 `concept`：标题 Q8/多选/4 分、4 个 `retest-q8` checkbox；仅 A 部分 2 分不过 attempt1；**自动确保 A、C 均勾选**后提交 AC 通过 attempt2；关闭清克隆；回炉行 待回炉2/已通过2 |
| 7 | `refresh-result-restore` | 8 | Q11 输 99 实时夹到 **8**→`8/60`、`34/100`；Q12=6→`14/60`、`40/100`；Q15=18→`32/60`、`58/100`；reload 后仍 result 且 58/100、32/60；自评值 8/6/18 保持；Q4/Q8 错因 careless/concept 保持；Q4/Q8 `passed=true`（localStorage 可读时硬判，不可读由回炉行兜底）；回炉行仍 2/2 |
| 8 | `restart-cleared` | 4 | 重做弹层确认→entry；进度 `0/15`、无选中、文字框空；计时 `75:00`；localStorage 键为 null 或答案/自评/错因/回炉等键全空（兼容 `answers/choices/texts/selfScores/reasons/review/reviews` 多命名） |
| — | 运行期卫生（计入步 8 段） | 2 | 无未捕获页面异常、无 console error（favicon 已过滤） |
| — | 收尾 | 1 | 写报告前 push「全部断言通过」，保证成功时 `items.length === assertions` |

**断言总数说明（请主对话裁决）**：全量约 **220 条**，高于 SPEC「建议 100—120」。原因是 SPEC 同时要求「静态建议 70—100 条」与运行态 8 步「逐值断言」（仅固定样例展开就约 70 条），两者相加已约 140，与 100—120 的总建议存在算术张力。草案优先保证**逐值可定位**（每条失败带 `observed`，便于 B 一次定位），并把 15/15、12 文件、32 控件、8 旧串等循环已合并为带明细的聚合断言。若主对话要求压到 120 内，建议在 B 首跑转绿后，按「每步合并相邻同主题细项」做一次 `--compact` 报告分组（只合并报告展示、不删检查条件），预计可压到 130—150；不建议在联调前删断言。

---

## 4. 已做的语法 / 干跑 / 单测验证

1. `node --check scripts/verify.mjs`：**通过**（Node v22.23.2，全局 `WebSocket` 可用，无需第三方依赖）。
2. `node verify.mjs --dry "<v42 包目录>"`：**`DRY RUN OK`**。无头 Edge 成功启动（随机调试端口、临时 profile）、`file://` 打开 v42 `index.html`、采集到 title/入口视图/22 卡/22 导航/`150:00`，点开始后进入 exam、`149:59`、进度 `0/22`，两张截图 1280×980 正常落盘（见 `reports-dry/`，已目检入口图）。证明 CDP 连接、`Target.attachToTarget(flatten)`、`Runtime.evaluate`、截图、进程/临时目录清理均可用。
   - 干跑**不执行**任何静态断言、不跑 build、不写 v42 目录；v42 目录时间戳未被改动。
3. 纯解析函数合成单测（临时脚本，已删）：初始计时 `#exam-timer` 内嵌 `<span>` 时正确取出 `75:00`；`reason-select` 6 个 code 在「占位空 option + 双/单引号 + 属性顺序不同」两种样例下均正确解析。
4. 用真实题库 JSON 复核了关键事实（临时脚本，已删）：fignote 合计 **9**（Q4:1/Q7:1/Q11:3/Q12:1/Q13:1/Q14:1/Q15:1）；原始 kind 序列 `choice×7,multi×3,subjective×5`；选择答案 `D,C,B,C,C,B,B,AC,BD,AD`；分值 `4×10,8,9,9,16,18`；12 张图源总字节 **1,580,275**，与 §5/勘误一致。
5. 此前还验证过：默认模式在缺 `build.mjs` 时正确 exit 1、打印首条失败、写出 `ok:false` 且 `items` 结构完整（测试产物已删）。

> 未做（也无法做）：对 v43 真实页面的 8 步运行态断言——B 的 `index.html`/`data/exam-model-v1.json`/`build-report.json`/`assets/` 尚未落盘。静态段会先 `spawnSync` 跑两次 `build.mjs`，因此集成后首次正式运行即会同时检验 B 的构建确定性与全部静态守恒。

---

## 5. 三条 SPEC 勘误的落实位置

1. **图=12 文件/12 引用/12 assets/12 `figure.fig`+`img.fig-img`，11 题带图（Q11 两文件）**：常量 `FIGURE_FILE_COUNT=12`、`FIGURE_TOTAL_REFS=12`、`FIGURE_QUESTION_COUNT=11`；`IMAGE_PINS` 12 行（含 doc-0061/doc-0073）；静态 D/E 组、运行态步1 四格第四格按 **12**（同时要求统计区含「图」，不脆绑「12 图」措辞）、步2 Q4、步3 Q11、步6 克隆图均按 12/两文件。
2. **入口声明「7 单选 + 3 多选 + 5 非选择」**：`ENTRY_PHRASES` 含「7 单选」「3 多选」「5 非选择」「选对不全」「2 分」；静态 F 组聚合断言。**注意 SPEC §7 正文 L118 仍写「9 单选」，已被勘误覆盖，B 若照抄 §7 旧文案会在本断言 FAIL。**
3. **题库 kind 实际 `choice×7/multi×3/subjective×5`，model `answerKind` 归一 `single-choice/multi-choice/reference-answer`；radio 28/checkbox 12 按 `type` 计数**：B 组断言原始 kind；C 组断言归一序列；E 组按 `input[type=radio|checkbox]`（checkbox 另要求 `multi-input` 类）计数，**没有**用 `kind==='choice'` 过滤（那会把 3 个多选算成 40 个 radio）。

---

## 6. 报告与截图契约

- 报告：`PKG_DIR/reports/verify-report.json`，顶层 `{schema:"p209/exam-verify-report/v1", ok, tool, version, checkedAt, pkg, assertions, assertionsPassed, items, failed:[], static:{pins,hashes,counts,model}, runtime:{browser,steps:[{name,ok,ms,...}],screenshots:[{file,bytes}],durationMs}, reports:{build:{path,exists,sha256},verify:{path}}}`。
- 成功时 `assertions === items.length`（「全部断言通过」在写报告前 push）；失败时 `ok:false`、`firstFailure={name,observed}`、`failed[]` 为已收集失败项，`runtime.steps` 保留失败前各步记录（用 `runtimeHolder` 保证中途抛错也不丢步骤）。
- 截图（`PKG_DIR/reports/`）：`edge-entry.png`、`edge-exam-q1.png`、`edge-exam-q4.png`、`edge-result.png`、`edge-retest-pass.png`（Q4 通过那一屏）。

---

## 7. 集成接口风险与修正建议（按优先级）

> 以下均因 B 草案与本脚本并行、未能真跑 v43 而存在；每条给出「若 FAIL 怎么改」。**选择器严格照 SPEC §4，未自创 id/class**；对 v42 旧命名（`data-exam-q`/`data-review-q`/`data-retest-open`）只在回炉按钮/item 上做了兼容，作答卡 `data-q` 未做 `data-exam-q` 回退（SPEC 明确 v43 用 `data-q`）。

1. **【高】图计数新旧 SPEC 冲突（12 vs §7/§8 旧写 11）**：本脚本一律按勘误 **12**，并额外断言 `build-report.counts.figureQuestions=11`。若 B 仍按旧 SPEC 输出 `outputs.assets.count=11`、`counts.figureFiles=11`、HTML 11 个 figure，则静态 D/E 与步1 会 FAIL。**建议主对话立即把勘误①同步 B，并以 12 文件 / 11 题带图 / `figureQuestions=11` 为准。**
2. **【高】入口四格第四格文案与数字**：脚本要求统计区文本同时含 `12` 与「图」，并要求四格数字 `15/100/75:00/12`。若 B 把第四格做成「11 题带图」（数字是 11）或「12 张 / 11 题」且把 12 放在非统计区，会误 FAIL。建议 B 四格固定为 `15 题 / 100 分 / 75:00 / 12 图`（或 `12 文件·11 题`，但数字 12 必须在四格容器内）；若主对话决定接受「11 题带图」作为第四格主数字，需把步1 放宽为「含 12 或 11 且含图」，但这与勘误「四格数字=12」不一致，需主对话终裁。
3. **【中】结果页判定文案未逐字钉死**：Q4/Q8/Q10/Q9 的对错与分值用「关键词 + 正则」判定（如 Q4 需同时出现「错误/不正确」、`你的答案 A`、`正确答案 C`；Q8 兼容 `部分 +2`/`2 分`/`2/4 分`/`得 2`）。若 B 用「回答错误，参考答案 C」这类措辞且未输出「你的答案 A」，可能误 FAIL；`[data-verdict-q]`/`[data-your-q]` 做了可选读取，建议 B 在结果卡保留这两个 data 属性或稳定文案「你的答案 X / 正确答案 Y」。
4. **【中】localStorage 回炉记录字段**：SPEC §4 允许字段名以 B 为准、§3 规定 `review[q]={reason,attempts:[{picked,score,passed}],passed}`。脚本用「`review/reviews/state.review/data.review` 直取 + 深度遍历找含 `attempts`/`passed` 的对象」双兜底，读不到时用反馈文案「第 N 次」兜底；但若 B 把 attempts 放在完全不同的键且反馈不写次数，`attempts=2/passed` 精确断言会失败。建议 B 严格落盘 §3 结构（`picked` 为 `"A"`/`"AC"`，`score` 数字，`passed` 布尔）。
5. **【中】计时 `74:59` 的 tick 对齐**：脚本在点击开始后 1.3s 读取，若不是 `74:59` 会再轮询 2.5s 等该显示；若 B 首帧立即按剩余毫秒跳秒、或定时器间隔不是 1000ms，可能稳定显示 `74:58`。建议 B 开始时先渲染 `75:00`，首个整秒 tick（约 1000ms）后显示 `74:59`；若主对话接受 `74:58/74:59`，可放宽步2 断言为区间。
6. **【中】自评夹取时机**：脚本对每个 `.self-score` 依次派发 `input`+`change`+`blur` 并等 180ms 再读分。若 B 只在「提交/失焦」时夹取，`blur` 已覆盖；若 B 仅在整卷提交时才夹，则步7 中途的 `8/60、34/100` 等实时分数断言会失败。SPEC §3 要求输入超限即夹，建议 B 在 `input`/`change` 实时夹到 `[0,题分]`。
7. **【低】入口统计四格选择器**：`#view-entry [class*="stat"]` 等多选择器并要求 `statCount>=4`，可能同时命中外层网格容器（计数 5 左右，不影响数字断言）。若 B 四格类名完全不含 `stat/cell/grid`，需按真实 DOM 调整选择器；数字与「图」断言本身不脆。
8. **【低】裸 `$`/`\dfrac`/`\sqrt` 误报面**：静态检查已剥离 `script/style/注释/<annotation>/aria-label`，运行态用 `document.body.innerText`（不含隐藏 MathML 与脚本）复核。若 B 把 TeX 原文放进**可见的** `title` 属性、`alt` 或 `data-*` 且其文本被 `innerText` 之外的检查覆盖，可能误报；目前静态 `$` 检查基于剥离后的可见 HTML（不含属性值之外的 title？注意：`title="..."` 属性仍在标签内，未被剥离）。若 B 在 `title` 属性里写 `$...$` 需避免，或主对话确认只查文本节点。
9. **【低】回炉按钮/条目命名**：脚本优先 `.review-item` + `.review-done-btn`，兼容 `[data-review-q]`/`[data-q]`/文本匹配与 `[data-retest-open]`；若 B 用其他类名（如 `.retest-btn`），步6 打开复测会 FAIL。建议 B 严格用 SPEC §4 的 `.review-item/.review-done-btn` 与 `#review-list`。
10. **【低】`#res-correct` 多选计数位置**：已兼容多选统计单列（合并 `#view-result` 全文判定 `全对1/部分1/错1`）；但「错1」在单选与多选都出现，脚本对单选仍只认 `#res-correct` 内的 `对5/错1/未答1`，建议 B 把单选三项计数放在 `#res-correct`。

---

## 8. 集成步骤（给主对话）

1. 等子智能体 B 产出 `隔离试跑/v43-物理2026限时模考闭环/` 下的 `scripts/build.mjs`、`data/exam-model-v1.json`、`index.html`、`assets/*.png`（12）、`reports/build-report.json`。
2. 把本 `scripts/verify.mjs` 复制到 `隔离试跑/v43-物理2026限时模考闭环/scripts/verify.mjs`（与 `build.mjs` 同目录；默认 `PKG_DIR=..` 即包根）。
3. 在包目录执行 `node verify.mjs`：会先重跑两次 `build.mjs` 验确定性，再跑静态与 Edge 8 步，产物在 `reports/verify-report.json` 与 5 张 `edge-*.png`。
4. 若 FAIL：先看报告 `firstFailure.name/observed` 与 `items[]` 中对应条目的 `observed`；多数为 §7 的文案/字段名/时机差异，按 SPEC 裁决后改 verify 或 B（**判据以 SPEC + 主对话勘误为准，verify 不自行放宽数值期望**）。
5. 全绿后由主对话决定是否跑 `node verify.mjs --dry` 之外的重复稳定性（连续 3 次）与是否进入文档子智能体 D 对接。

---

## 9. 状态块

| 字段 | 内容 |
| --- | --- |
| 已用编号 | 无（验收脚本，不占知识点编号；断言名内引用 Q1—Q15、doc-0004…doc-0104、R2 复测日等既有编号） |
| 已定粒度 | 静态 132 调用点（6 组，循环已聚合+observed）；运行态 8 步 85 调用点（展开约 88 条）+ 卫生/收尾 3 条；全量 items≈220 |
| 已用词表 | verify 报告 schema `p209/exam-verify-report/v1`、`P209_V43_WULI_EXAM_VERIFY`、`answerKind` 三态、`multi-input`、`retest-q{n}`、`review[q].attempts/passed`、理由码 reading/concept/calc/method/careless/time、`待回炉 N/已通过 M`、`26/40`、`32/60`、`58/100`、`74:59`、`2027-01-03` |
| 已定边界 | 只写 `subagents/v43-验收草案/`；只读 v43 SPEC、v42 参考实现、题库/MD/KaTeX/图源；不改 v42/v43 包、不 git、不联网、不部署、不读页面内部变量 |
| 对齐声明 | 严格依 SPEC §1—§8 与主对话 3 条勘误（12 图、7 单选、kind/answerKind 与按 type 计数）；固定样例数值（26/40、26/100、对5错1未答1、全对1部分1错1、回炉4、Q4/Q8 各 2 次 attempt、自评夹取 8/6/18→32/60→58/100）逐条写死；未对 v43 真跑，运行态命中率待集成验证，风险见 §7 |
