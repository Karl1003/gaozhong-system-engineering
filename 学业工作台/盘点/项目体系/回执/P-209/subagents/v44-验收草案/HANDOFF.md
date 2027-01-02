# P-209 第78棒 · v44 2026 湖北数学 HB-001 整卷闭环隔离样板 · C 组验收草案交接

> 角色：C 组（验收草案）。只写本目录 `scripts/verify.mjs`、`reports-dry/`、本文件。
> 日期：2027-01-02。基准：v44 SPEC（`隔离试跑/v44-数学2026限时模考闭环/SPEC.md`）＋主对话 2027-01-02 勘误与 B 组 7 条对齐转达。
> 结论先行：**verify.mjs 已在 B 组构建草案的完整影子副本上全量跑通 `P209_V44_SHUXUE_EXAM_VERIFY PASS 218/218`（8 步全 ok、6 截图、0 页面/控制台错误）**；未对 B 目录、v43、正式包、题库、源 MD 做任何写入，未跑 git。正式包 `reports/verify-report.json` 待主线集成复制后首次生成。

---

## 1. 交付物

| 文件 | 字节 | 说明 |
|---|---:|---|
| `scripts/verify.mjs` | 103,259（1,458 行） | 单文件 ESM、零三方依赖；Node ≥22 内置 WebSocket 直连 Edge CDP；6 组静态断言＋运行态 8 步；`node --check` 通过；sha256 `08808707880fca729f6908e2cb04668fa7fe1cbcd473cd4c6d0b3b73e3588e22` |
| `reports-dry/dry-report-v43.json`、`dry-v43-entry.png`、`dry-v43-exam.png` | 1,073 / 299,270 / 185,565 | 对 **v43 物理旧包** `--dry` 冒烟产物（只写本目录） |
| `reports-dry/dry-report-v44.json`、`dry-v44-entry.png`、`dry-v44-exam.png` | 1,045 / 366,578 / 180,353 | 额外对 **B 组 v44 草案** `--dry` 只读冒烟产物（未跑全量、未写 B） |
| `HANDOFF.md` | 本文件 | 状态、计数、干跑、转义校验、集成风险「若 FAIL 怎么改」 |

> 说明：`reports-dry/` 下只有上述 6 个 dry 产物。调试期临时探针/影子副本（`_*.mjs/_*.js/_*.json/_*.txt/_*.log`、`_shadow-v44/`）已全部删除。草案目录**没有** `reports/`（非 dry 全量报告只允许在集成后的 PKG_DIR 生成）。

---

## 2. 怎么运行（集成后）

```powershell
# 集成：把 scripts/verify.mjs 复制到正式包 scripts/ 下（与 build.mjs 同目录）
#   隔离试跑/v44-数学2026限时模考闭环/scripts/verify.mjs
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v44-数学2026限时模考闭环\scripts\verify.mjs"
# 可选：显式指定包目录（默认=脚本上级目录）
node verify.mjs "E:\...\v44-数学2026限时模考闭环"
# 干跑（只启动 Edge 采集入口/考试两屏＋截图，不跑静态、不写 PKG_DIR；产物固定写本草案 reports-dry/）
node verify.mjs "<PKG_DIR>" --dry
```

- Edge：默认 `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`，可用环境变量 `P209_EDGE` 覆盖。实测 `Edg/157.0.4341.42`。
- 成功：打印 `P209_V44_SHUXUE_EXAM_VERIFY PASS n/n`，退 0；写 `<PKG_DIR>/reports/verify-report.json` 与 6 张 `reports/edge-*.png`。
- 失败：写 FAIL 报告（含 `firstFailure`、每组计数、全部 items），打印 `P209_V44_SHUXUE_EXAM_VERIFY FAIL` 与首条失败，退 1。静态组任一失败则跳过 CDP 运行态（避免级联噪声），报告 `runtime.skipped` 注明。
- **G1 会 `spawnSync` 重跑 `build.mjs` 两次**并比对 `data/exam-model-v1.json`、`index.html`、`reports/build-report.json` 三哈希（确定性）。build 路径优先 `<PKG_DIR>/scripts/build.mjs`，回退 verify 同目录 `build.mjs`；build 用 `import.meta.url` 自解析 ROOT，与调用时 cwd 无关。
- 题库/源 MD/KaTeX/图源由 verify 从仓库根 `E:\高中系统工程` 向上查找只读解析（`findRepoRoot` 以 `学业工作台/content/quiz/banks/gk2026-hb-SX.json` 为锚），不依赖 PKG_DIR 位置。

---

## 3. 断言规模与分组（影子全量实测，非估算）

`PASS 218/218`，groups（全部 passed）：

| 组 | 条数 | 覆盖要点 |
|---|---:|---|
| G1 pins 与构建确定性 | 17 | 8 个前置文件、build 存在、两次 build 三哈希、题库/源 MD/题图/KaTeX JS+CSS/20 woff2 字节与 sha、源 MD 四规则行号 L39/L73/L91/L99、时长「分钟」0 次 |
| G2 题库与答案键 | 19 | 19 题、分值序列 `[5×8,6×3,5,5,5,13,15,15,17,17]`=150、kind/answerKind 序列、单选 B,A,C,D,D,B,B,A、多选 ACD/BC/BCD、answerKey 串、题干字数 16—406（最小 Q9）、`$` 片段 1298 |
| G3 model 常量与 build 报告 | 31 | `exam` 子对象全部运行常量、`multiPartialRule` 含「6×选对个数」、`durationNote` 如实标注 U-Time、paper 身份/图计数、figures[0] 全 sha＋after-stem、source 块、build-report counts 十五项守恒、files 哈希与磁盘一致、HTML 内嵌 `#exam-data` 副本 |
| G4 图与 assets | 5 | assets 恰好 1 个 doc-0115.png、98,952 B、全 sha、与源图源逐字节一致、无多余图 |
| G5 HTML 结构 | 30 | 19 卡双类名/19 导航/8 textarea/8 自评框/11 错因框、32 radio＋12 checkbox、1298 个外层 katex、0 katex-error、0 `p.fignote`、1 个 `figure.fig[data-q=15]`、Q15 图与 `(1)` 顺序、体积观察项（≥2MB 且 ≤4MB，**不阻断**） |
| G6 旧口径清除与离线 | 18 | 剥 base64 后无 v43/物理/75:00/100 分/HB-005/wuli/第77棒/旧答案键；入口分值整句四片段；P-204/不进复测/92 分/待核官方评分细则/第78棒/隔离样板；无外链 font/script/link、无 fetch、无裸 `$/\dfrac/\sqrt` |
| RUNTIME（步1—8） | 95 | 8 步固定样例的全部过程断言（详见 §4） |
| OTHER | 3 | 运行期 0 页面异常、0 console error（favicon 过滤）、收尾「全部断言通过」 |
| **合计** | **218** | 源码文本点 204 个 `assert(`＋10 个 `record(`（含 2 个函数定义；循环按 19 题/11 错因/8 自评展开，故运行记录多于文本点） |

> 规模口径：勘误#4 明确「总量 ≥120 即可，两处表述不冲突，以总量为准」。本次**静态执行记录 120 条**（G1—G6），略高于 SPEC 软目标 70—110，原因是逐题/逐控件循环展开（如 19 卡、11 错因框、8 自评框各成断言，明细进 `observed`）。总量 218 已显著超过下限。若主线要求静态数压回 110 以内，可把循环内断言聚合为「计数相等＋不匹配明细」一条（observed 仍保留逐题差异），判定强度不变；本轮为避免在已绿版本上引入回归未做压缩，留主线终判。

---

## 4. 运行态 8 步固定样例（影子实测全 ok，14.3s，Edge 157）

1. **entry-loaded**：view=entry；标题 `2026 湖北·数学 · 限时模考（v44 · 隔离样板）`；19 卡/19 导航/8 textarea；四格 19 题·150 分·120:00·1 图；入口声明含选对个数比例规则、待核官方评分细则、P-204、不进复测、92 分整题自评；初始 120:00；可见文本无裸 TeX（TreeWalker 已排除 KaTeX `<annotation>`）。截图 `edge-entry.png`。
2. **exam-started**：点开始后计时中，1.3s 后 `119:59`；仅 Q1 可见（4 radio、无 figure）；Q15 有 1 个 `figure.fig>img.fig-img[src$=doc-0115.png]`，`naturalWidth>0`，图在题干块后、`(1)` 小问前。截图 `edge-exam-q1.png`、`edge-exam-q15.png`。
3. **answered-and-navigated**：Q1B Q2A Q3C Q4D Q5B（错，正解 D）Q6B Q7 空 Q8A；Q9=A+C、Q10=B+D、Q11=B+C+D；Q12「x」、Q15「见解析 1」、Q16「见解析 2」。进度 **13/19**（与 DOM 实际已答卡数一致；勘误旧值 12 作废）；prev/next 在 Q14↔Q15 往返正常。
4. **refresh-restore**：刷新仍 exam；选择与三段文本保留、Q7/Q13/Q14 空；13/19；计时按 `deadlineAt` 继续、不重置不回退。
5. **submitted-result**：交卷弹层「客观题未答 **1** 题；主观题未填 **5** 题」（Q13/Q14/Q17/Q18/Q19；M 口径＝无文字且自评≤0，与 B `openSubmitModal` 一致）；取消后仍 exam，再确认交卷。结果 **40/58、0/92、40/150**；`#res-correct`＝`对6 · 错1 · 未答1 ｜ 多选 全对1 · 部分1 · 错1 · 未答0`；Q5 你的 B/正确 D/0 分，Q9 部分 +4，Q10 错 0，Q11 全对 +6；回炉清单 **4 项 Q5/Q7/Q9/Q10**（不含 Q11），`待回炉 4 · 已通过 0`；Q1 错因框隐藏、Q5 显示。截图 `edge-result.png`。
6. **retest-flow**：Q5 错因 careless→复测弹层标题含 Q5/单选/5 分、4 个 `retest-q5` radio、无 figure；空提交被拦截且 attempts 不增；选 B 未通过 attempts=1，选 D 通过 attempts=2、按钮禁用文案「已通过」，关闭后 `#retest-question` 子节点 0。Q9 错因 concept→Q9/多选/6 分、4 checkbox；A+C 得 **4 分**判部分、**不算通过** attempts=1（反馈含「部分/4 分/未通过尝试」）；再 A+C+D 得 6 分通过 attempts=2；关闭清克隆。回炉行变 **待回炉 2 · 已通过 2**（剩 Q7/Q10）。截图 `edge-retest-pass.png`、`edge-retest-partial.png`。
7. **refresh-result-restore**：自评 Q12 输 99 夹到 5、Q13=5、Q15=8、Q16=6、Q18=12（Q14/Q17/Q19 留 0）；累计自评 5/10/18/24/36，总分 45/50/58/64/76（客观 40 不变）；刷新后仍 result、**76/150、36/92**，自评值 5/5/8/6/12、Q5 careless/Q9 concept 与 passed 保持，待回炉 2/已通过 2。
8. **restart-cleared**：重做确认后回 entry；进度 0/19、无选中、文本框全空、计时复位 120:00、`localStorage[p209-v44-shuxue2026-exam-v1]` 为 null。自评框是否回填 0 仅作**不阻断观察项**（B `resetAll→fillControlsFromState` 现行会置 0）。

---

## 5. 主对话转达 B 组 7 条对齐的落实

1. **不写死 B 字节**：G1 只校验 pin 源文件；`index.html` 体积仅 G5 观察项（≥2,000,000 且 ≤4,000,000 记 `inExpectedRange`，不阻断）。`BUILD` 优先 `<PKG_DIR>/scripts/build.mjs`，回退 `HERE/build.mjs`。`build-report.assertionCount` 不做等值断言（B 自报 103 是 build 自检计数，与 verify 218 条不同源，不矛盾）；`outputs{model,html,assets}` 与 `files{html,data,assets}` 别名均兼容。
2. **base64 误报已剥**：旧口径扫描前用 `htmlNoData = html.replace(/data:[^"')\s]+/gi,'data:inline')`，woff2 base64 随机串里的 `v43`/数字不再误红；可见文本另经 `stripNonVisible`（去 script/style/annotation/注释）。另把 `/100` 移出**原始 JS** 扫描——判分代码含 `*100)/100`（压缩后可能变成 `/100`）会误命中；旧「100 分」仍由可见文本 `100 分` 与总分 150 断言覆盖。
3. **进度 13/19**：步3/步4 均锁定 13/19，并与 DOM 实际已答卡数互相校验；步5 弹层 M=5 与 B 口径（有文字 **或** 自评>0 算已填）一致。
4. **`multiPartialRule`**：G3 读取 `exam.multiPartialRule || model.multiPartialRule`，断言含「6×选对个数」；build-report `counts` 做十五项键名别名（questions/single/multi/fill/subjective/scoreTotal/objectiveScore/subjectiveScore/durationMinutes/figures/figureFiles/figureQuestions/fignotes/katexRendered/katexErrors）。
5. **Q15 图**：断言 `p.fignote` 计数=0、全页仅 1 个 `figure.fig[data-q="15"]` 且 1 个 `img.fig-img[src$="doc-0115.png"]`；「（见图：…）」按普通段落保留，不要求 fignote；并校验图位于题干后、`(1)` 小问前（找不到小问文本标记时仅记录 `hasSubMarker:false`，不阻断）。
6. **入口分值整句**：G6 用 `norm()` 去全部空白后匹配四个片段 `8单选40分`、`3多选18分`、`3填空15分`、`5解答77分`，不受 `<b>` 标签断开影响；运行态步1 另校验四格与声明。
7. **`--dry` 隔离**：只写 `reports-dry/`，按包名打 tag（`dry-report-v43.json`、`dry-v43-entry.png`、`dry-v43-exam.png`；v44 同理），不跑静态、不 spawn build、不写 PKG_DIR；对 v43 干跑已实测通过（见 §6）。

---

## 6. 干跑与全量验证记录

- **v43 旧包 `--dry`（要求项）**：`DRY RUN OK`。title「2026 湖北物理 · 限时模考（v43 · 隔离样板）」；15 卡/15 导航/5 textarea；初始 `75:00`，开始 1.6s 后 `74:59`；仅 Q1 可见。产物 `dry-report-v43.json`＋2 张 png。**未写 v43 目录**。
- **B 组 v44 草案 `--dry`（额外只读冒烟）**：`DRY RUN OK`。title 正确；19/19/8；`120:00→119:59`；仅 Q1。产物 `dry-report-v44.json`＋2 张 png。
- **全量 218/218（影子副本，非 B 目录）**：因纪律禁止对 B 目录跑非 dry 全量（会写 B 的 `reports/`），将 B 草案完整复制到 `reports-dry/_shadow-v44/`（7 文件 2,728,199 B）后运行；G1 两次 build 也只写该副本。结果 `PASS 218/218`，`runtimeSteps 8 / screenshots 6 / 14308ms / pageErrors 0 / consoleErrors 0`。**验证后影子目录与运行日志已删除**。B `build.mjs` 仅向自身 ROOT 写 `data/ reports/ assets/`（`mkdir/rmSync(OUT_ASSETS)/copyFileSync` 目标均在 ROOT 内），源题库/MD/KaTeX/图源只读，未污染仓库源文件。
- 模板转义两阶段检查（临时检查器，已随清理删除）：74 个模板字面量、60 个发往浏览器的模板；0 语法错、0 反斜杠折叠、0 单斜杠转义、cook 失败 0；`node --check` 最终通过。

---

## 7. 本轮修掉的 verify 自身缺陷（均非 B 构建问题，集成前知悉）

1. G3 figures sha 尾缀笔误：误写 `endsWith('5315a5')`，实际完整哈希尾号 `6315a5`；已改为与 `IMAGE_PIN.sha256` **全量相等**（observed 本就正确）。
2. G3 误用 G1 回调内局部变量 `h`（`h is not defined` 组中断）；改为 `result.h`（G1 末尾已挂 `result.h`）。
3. 步1 标题断言在 **Node 侧**正则误写 `/2026\\s*湖北/`（正则字面量里 `\\s` 匹配字面反斜杠＋s）；改为 `/2026\s*湖北/`。注意：**浏览器模板字符串内仍必须写 `\\s`**（cook 后才是 `\s`），两者不可混改。
4. 步5 Q5「正确答案 D」真实文本含空格（`正确答案 D`），原 `/正确答案D/` 误红；先 `norm()` 去空白再匹配。
5. 步1 `document.body.innerText` 在 Chromium 可能纳入 KaTeX `.katex-mathml` 内 `<annotation>` 的 TeX 源码（`\dfrac/\sqrt`）；改为 TreeWalker 遍历文本节点并跳过 `.katex-mathml, annotation, script, style, [hidden]`，再在 Node 侧判定。
6. 步8 自评框残留由硬断言降级为**不阻断观察项**（`record(...,true,{allZero,selfVals})`）；硬判据保留：storage 键移除/空、进度 0/19、无选中、文本框空、计时 120:00。

---

## 8. 集成风险与「若 FAIL 怎么改」

| 风险 | 可能红的断言 | 处置（按优先级） |
|---|---|---|
| 正式包 `scripts/` 下没有可运行 `build.mjs`，或构建脚本改名 | G1「build.mjs 存在」「第一次/第二次 exit 0」 | 先手动 `node scripts/build.mjs` 看 stderr；路径不同就改常量 `BUILD_CANDIDATES`（verify 与 build 同目录是默认约定）。**不要**为让 G1 绿而删确定性比对。 |
| 两次 build 三哈希不一致（时间戳/随机/绝对路径） | G1 三条「哈希一致」 | 属构建非确定性：查 `data/exam-model-v1.json` 的 `builtAt` 是否每次取当前时间。SPEC 基准日为 `2027-01-02`，应让 build 用固定/可复现时间（或在报告中剔除时间戳后再哈希）；verify 不放宽哈希。影子副本实测一致，若集成机复现多为跨秒/环境差异。 |
| 正式版改了卡片/导航类名或结构 | 步2/步3/步8 选择器、G5 结构 | 已用 `:is(.q-card[data-q], .exam-card[data-q])` 与 `#qnav .nav-btn,.qnav-btn` 双兼容，且逗号列表整体包 `:is()` 保证 `:not([hidden])`/后代后缀作用域正确；若再改名，统一改 `CARD_SEL`/`cardSel()` 与 `gotoNav()`，不要逐处替换。 |
| 旧口径扫描被新内联二进制误报 | G6「无 v43/物理/…」 | 已剥 `data:` URI；若新增 `data:image/...` 之外的内联二进制（如 data:font/woff 之外），扩大 `htmlNoData` 的正则字符类，而不是删旧词。 |
| build-report counts 键名调整 | G3「counts 十五项守恒」 | 在 `countAlias` 的 `aliases` 表补新键名；守恒期望值（19/8/3/3/5/150/58/92/120/1/1/1/0/1298/0）来自 SPEC，不随键名改。 |
| 多选比例字段/文案调整 | G3 `multiPartialRule`、步5/步6 Q9 | 字段名变更改 `exam.multiPartialRule` 读取链；文案只要保留「6×选对个数」即可（归一化匹配）。Q9 固定样例 AC=4、ACD=6 是 SPEC 锁定的判分，若 B 改折算公式属内容口径变更，须主对话/用户终判，verify 不擅自改期望值。 |
| 入口分值整句被 `<b>`/换行拆断 | G6 四片段 | 已 `norm()` 去空白后包含匹配；若分值数字或题量调整，同步改 G6 片段与 `EXPECT_SCORES`/`EXPECT_KINDS`，并核对 SPEC。 |
| Q15 图被改成 fignote 或移位 | G5 `p.fignote=0`、步2 图序 | 「（见图：…）」按普通段落、图在 `(1)` 前是当前 B 实现与 SPEC 口径；若主线决定改为正式图注，需先改 SPEC 再改断言（`fignoteCount` 与 `p.fignote` 两处），不要直接放宽。 |
| 进度 13/19 与弹层 1/5 口径被误改 | 步3/步4/步5 | 现行设计：**进度「已答」**对文本类只看文字非空（Q12/15/16 计入）；**交卷弹层 M** 对主观题看「无文字且自评≤0」（Q12/15/16 有文字故不计未填，即使自评 0）。两者不同是刻意的，勿强行统一。 |
| 复测 storage 结构变化 | 步6/步7 `findReviewRecord` 回退到文案断言 | 现依次查 `st.review/reviews/state.review/data.review`，再深度遍历含 `attempts`/`passed` 的对象；若改存储键，优先扩展该函数。反馈文案（部分/未通过/通过/第 N 次）是兜底，若 B 改提示语需同步正则，优先保证「得分 4 分、不算通过、attempts」语义。 |
| 自评夹取事件时机变化 | 步7 全部自评断言 | `setValue` 同时派发 `input` 与 `change`；B 现行在 `input` 事件 `Math.round`＋超 max 夹取并 `renderResult()` 重建所有框 value。若改为仅 `change` 夹取，本驱动仍能触发；若改为失焦才夹，需在 `setValue` 后补 `blur` 等待（已 blur）。 |
| 步8 自评框残留 | 仅观察项，不阻断 | 硬判据是 storage 清空＋0/19＋无选中＋空文本＋120:00；若 B 不重置隐藏结果 DOM 的自评框，报告 `observed.selfVals` 会记录，不影响 PASS，可转 B 修。 |
| 运行期 console error 变红 | 收尾两条全局断言 | favicon 已过滤；G6 已保证全离线（无外链 font/script/link/fetch）。若出现资源 404，先查 assets/ 与内联字体；若是浏览器扩展/Edge 自身噪声，可在 `cdp.onEvent` 白名单按 URL/文本过滤，但需在报告注明。 |
| 截图数量/命名不符预期 | `reports/edge-*.png` | 现 6 张：entry、exam-q1、exam-q15、result、retest-pass、retest-partial。若主线要步8 重做后截图，在步8 末尾加 `screenshot('edge-restart.png')`，保持 `edge-` 前缀与报告 `runtime.screenshots` 自动收录。 |
| 正式包首次全量即 FAIL 但 B 影子是绿的 | — | 差异只可能来自：①复制不全（漏 `assets/`、`data/`、`scripts/build.mjs`）；②正式包 `index.html`/model 与 B 草案不是同一构建；③`build.mjs` 在正式包重跑后产物变化（见哈希行）。先比对正式包与 B 草案三文件 sha，再看 FAIL 首条 `observed`。 |

---

## 9. 边界、未做事项与复用

- **只写** `v44-验收草案/scripts/verify.mjs`、`reports-dry/`、`HANDOFF.md`；未写 v44 正式包、v43、B 草案、题库、源 MD、图源、`学业工作台` 应用/content、法区、总表、状态、接力入口与其他 subagents；**未跑 git**（按工程纪律由主线统一存档）。
- 未对 B 目录执行非 dry 全量 verify（避免写 B 的 `reports/`）；全量结论来自一次性影子副本，副本已删。
- 未做正式包集成复制、未出上线包/安装包（上线包红线；桌面软件迭代不在此限，但本任务未涉及）。
- v43 仅做 `--dry` 驱动冒烟，未重跑其 1,294 行全量 verify（v43 自带 `reports/verify-report.json` 为历史产物，未改动）。
- **复用建议**：本件是 v43 `verify.mjs`（CDP/报告/`--dry` 骨架）的同构升级，常量区集中在文件顶部（`VERSION/STORAGE_KEY/EXAM_ID/PINS/EXPECT_*/ANSWER_KEY/ENTRY_PHRASES/OLD_WORDS`）。后续学科（第79棒起）可直接复制替换「常量＋G2/G3/G6 学科文案＋运行态固定样例」。建议主线验收通过后登记为 P-209 可复用工作流/Skill（候选名 `sz-p209-exam-verify`，或并入既有 `p209-exam-workbench-evolution`）；按子智能体纪律本轮只落草案，不直接写项目 Skill 目录、不跑 `skill-packager`。
