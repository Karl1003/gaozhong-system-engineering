# HANDOFF · v43「2026 湖北物理 HB-005 整卷限时模考 + 回炉复测闭环」构建草案

- 子智能体：B（v43-构建草案）
- 日期：2027-01-02（构建期 `builtAt` 固定为 `BASE_DATE=2027-01-02`）
- 唯一可写目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v43-构建草案\`
- 状态：**草案已跑通并完成自检，待主对话终判**。未改 `学业工作台/content`、`content/`、`应用/`、法、总表、v41/v42 目录或任何正式源；未 git、未联网、未部署打包；所有写入均在本草案目录内（Edge 无头临时 profile 建在本目录并已删除）。

---

## 1. 一句话结论

`scripts/build.mjs` 可重复构建出自包含离线 `index.html`（KaTeX 构建期渲染、字体 base64 内嵌、12 张图本地相对路径）+ 单一数据件 `data/exam-model-v1.json` + `reports/build-report.json`；连跑两次 data/html/report 三文件 sha256 完全一致；独立抽查 **91/91** 通过；Edge headless 黑盒按 SPEC 固定样例实跑 **23/23** 通过（含多选部分分、回炉复测 attempts、自评夹取、重启清空）。

---

## 2. 完成项（对照任务书与 SPEC）

1. 通读并以 `隔离试跑\v43-物理2026限时模考闭环\SPEC.md` 为唯一口径；继承 v42 `scripts/build.mjs` 外壳：同一套 CSS 主题变量/卡片与弹层 class、视图切换（entry/exam/result）、`freshState/load/save` 状态机、localStorage 持久化、75:00 计时与到点自动交卷、交卷/重启/复测三个 modal、结果卡与回炉清单写法。差异改造仅为 SPEC 规定项。
2. 数据源换为 `学业工作台/content/quiz/banks/gk2026-hb-WL.json`（15 题，pin 41,033 B / `53ef3eb0…ad0903`）与对照 MD HB-005（34,517 B / `1d594311…7889b`），构建期校验字节与 sha256。
3. 无 passage：删除 v42 阅读材料折叠块（`details.material`）及相关渲染/状态逻辑。
4. 新增多选 `answerKind` 三值 `single-choice / multi-choice / reference-answer`；多选 DOM 为 checkbox（12 个，Q8—Q10 各 4 项）；判分全对 4 / 非空真子集 2 / 含错 0 / 空 0；结果判定文案「全对/部分/错误/未作答」；回炉清单＝客观题得分 < 题分（多选 2 分部分分也入，复测须全对）。
5. 图：`assets/` 复制 **12 个 png**（11 道有图题，Q11 两张），sha256 与 SPEC §5 映射一致；按主对话补充规则插入题干对应位置；「（见图：…）」9 行渲染为 `p.fignote` 且原文不改字。
6. 公式：`createRequire(import.meta.url)` 加载 `学业工作台/应用/vendor/katex/katex.min.js`，对 stem/options/answer/solution 每个 `$...$` 段 `renderToString(tex,{throwOnError:false,output:'html',displayMode:false,strict:'ignore'})`，包 `<span class="tex">`；`katex.min.css` 内联，20 个 woff2 转 base64 data URI 替换 `url(fonts/…)`（仅 woff2，woff/ttf 回退已删）；渲染结果含 `katex-error` 即 assert 失败并打印题号与 tex。
7. 常量全部按任务书：`VERSION=v43-wuli2026-exam-v1`、`STORAGE_KEY=p209-v43-wuli2026-exam-v1`、`BASE_DATE=2027-01-02`、`exam.id=HB-005-2026-wuli`、75 分钟 / 4,500,000 ms、总分 100、客观 40（单选 28＋多选 12）、主观 60、`answerKey="D,C,B,C,C,B,B | AC,BD,AD"`。
8. 仓库根用「从脚本位置向上找 `学业工作台/content/quiz/banks/gk2026-hb-WL.json`」定位（`findRepoRoot`），未写死层数；`ROOT=path.resolve(HERE,'..')`。
9. `build-report.json` 顶层字段：`ok, tool, version, builtAt, inputs{bank,md,katex}, outputs{model,html,assets{count,bytesTotal,files[]}}, counts, answerKey, assertions[], assumptions[]`。成功打印 `P209_V43_WULI_EXAM_BUILD OK`，失败抛错非零退出。
10. 确定性：构建期无 `Date.now()`/随机数，`builtAt` 固定；两次运行 data/html/report sha256 一致（证据见 §5）。

### 2.1 主对话三条勘误 + 图位补充的执行情况

- **图计数（勘误 1）**：按 **11 道有图题 / 12 个文件 / 12 条 figure 引用 / 12 个 `figure.fig` 与 `img.fig-img` / assets 12 个 png / 1,580,275 B** 实现；`counts.figures=12`、`figureFiles=12`、`figureQuestions=11`（另加 `fignotes=9`、`katexRendered=387`）。入口第四格大数字按 SPEC §4 运行态样例显示 **11**，副文案「道题配图（映射 12 张图片，Q11 为合图）」。
- **入口文案（勘误 2）**：入口声明为「**7 单选 + 3 多选 + 5 非选择**」，并含整句「**10 道选择题（7 单选 28 分 + 3 多选 12 分）自动判分 + 5 道非选择题 60 分整题自评**」；构建期断言可见文本不得残留「9 单选」。
- **kind 归一（勘误 3）**：题库实测 `kind` 为 `choice`×7、`multi`×3（Q8—Q10）、`subjective`×5；`answerKindOf()` 把 `kind==='multi'`（并用 `q.type` 含「多选」兜底）归一为 `multi-choice`，`subjective→reference-answer`，其余 `single-choice`。已登记进 `build-report.json.assumptions`。
- **字体字节**：20 个 woff2 实测合计 **259,792 B**（SPEC「480,xxx B」为笔误）；report 的 `inputs.katex.woff2BytesTotal=259792`，并有构建断言。
- **图位补充规则（主对话 2027-01-02，四核组目检）**：`figures[0]` 插在该题**第一个** `p.fignote` 之后；无 fignote 的 Q5/Q8/Q9/Q10 追加到题干**最后一段之后**；第二个 figure（仅 Q11）插在**最后一个** fignote 之后。实证 Q11：doc-0061（图 a 电路＋图 b 螺旋测微器合图）落在 p2 图注后、doc-0073（图 c U–IL）落在 p7 末条图注后。抽查脚本对该顺序有专门断言。

---

## 3. 产物路径与实测数字（最终一次构建）

草案根：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v43-构建草案\`

| 产物 | 字节 | sha256（完整） |
| --- | ---: | --- |
| `index.html`（自包含，含内联 CSS/JS/字体/JSON 数据） | 1,060,385 | `2916b8327996492e9aacb8fbc4f7a0dae0a413a0442f3f5888c7a6f686694b8d` |
| `data/exam-model-v1.json` | 66,152 | `95a7d18806688a6235d796d058f066b9fdf7548e008049616d3b5ed7359088eb` |
| `reports/build-report.json` | 10,026 | `d6e066008917caec29d6d6bdf5dde49497bfd0ac0954852a8e3da4c899ad5947` |
| `assets/*.png` | 12 个 / 合计 1,580,275 | 逐文件完整 sha256 见 `reports/build-report.json.outputs.assets.files[]`（与 SPEC §5 前 16 位一致） |
| `reports/smoke-result.png` | 80,037 | Edge headless 自评阶段截图（58/100），仅证据 |

- 构建计数 `counts`：`{questions:15, single:7, multi:3, freeResponse:5, scoreTotal:100, objectiveScore:40, subjectiveScore:60, durationMinutes:75, figures:12, figureFiles:12, figureQuestions:11, fignotes:9, katexRendered:387}`。
- KaTeX：渲染 **387** 个公式段；`class="katex"` 片段 ≥30（抽查实际计数见 spotcheck 输出）；20 个 woff2 / 259,792 B 全部 base64 内嵌；`katex.min.js` 275,414 B、`katex.min.css` 23,335 B。
- 页面 DOM（抽查实测）：15 题卡（作答卡＋结果卡各 15）、28 个单选 radio、12 个多选 checkbox、5 个 textarea、5 个 self-score、10 个 reason-select、12 个 `figure.fig`、12 个 `img.fig-img`、`p.fignote` = 9；可见文本无裸 `$`/`\dfrac`/`\sqrt`/`\mathrm`；无 `http://`/`https://` 的 src/href、无 fetch/XHR、HTML 全文无 http 字面量（KaTeX SVG 的 `xmlns` 已在构建期移除）；8 个旧口径串（`2026 湖北生物`/`v41-`/`HB-006`/`HB-002`/`v42-`/`150 分钟`/`C,D,A,D,C,A,D,D,B`/`文语文`）均不存在。

---

## 4. 复跑与验收命令（PowerShell 7，Windows）

```powershell
$d='E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\subagents\v43-构建草案'

# 1) 语法检查 + 构建（成功末行 P209_V43_WULI_EXAM_BUILD OK，非零退出即失败）
node --check "$d\scripts\build.mjs"
node "$d\scripts\build.mjs"

# 2) 确定性：连跑两次比对三文件哈希（应全部 SAME=True）
node "$d\scripts\build.mjs" | Out-Null
Get-FileHash "$d\index.html","$d\data\exam-model-v1.json","$d\reports\build-report.json" -Algorithm SHA256
node "$d\scripts\build.mjs" | Out-Null
Get-FileHash "$d\index.html","$d\data\exam-model-v1.json","$d\reports\build-report.json" -Algorithm SHA256

# 3) 独立静态抽查（91 项；用法 node scripts/spotcheck.mjs [PKG_DIR]）
node "$d\scripts\spotcheck.mjs"

# 4) 可选：Edge headless 黑盒冒烟（零依赖 CDP，file:// 本地，23 项；自动清理临时 profile）
node "$d\scripts\smoke-cdp.mjs"
```

### 4.1 两次运行同哈希证据（最终脚本，2027-01-02）

```
index.html                       SAME=True 2916B8327996492E9AACB8FBC4F7A0DAE0A413A0442F3F5888C7A6F686694B8D
data\exam-model-v1.json           SAME=True 95A7D18806688A6235D796D058F066B9FDF7548E008049616D3B5ED7359088EB
reports\build-report.json        SAME=True D6E066008917CAEC29D6D6BDF5DDE49497BFD0AC0954852A8E3DA4C899AD5947
SPOTCHECK 91/91 passed
P209_V43_WULI_SPOTCHECK OK
P209_V43_WULI_SMOKE OK   （SMOKE 23/23，含全程无未捕获页面异常）
```

> 说明：report 自身哈希不含在 report 内；html/model 哈希同时写在 report 里。两次运行 report 也逐字节相同（`builtAt` 固定、文件清单与 sha 均确定）。

### 4.2 运行态固定样例实跑结果（B 用 CDP 先行自检，正式验收仍归子智能体 C 的 verify.mjs）

按任务书 8 步样例在真实 Edge headless 点击执行，全部符合：

- 提交：`26 / 100`（客观 `26 / 40`、主观 `0 / 60`）；判定文案 `对5 · 错1 · 未答1 ｜ 多选 全对1 · 部分1 · 错1 · 未答0`；回炉 `待回炉 4 · 已通过 0`，清单 Q4/Q7/Q8/Q10。
- Q4 复测：先 B 错（attempt 1，未通过、弹层不关可继续）→ 再 C 对（attempt 2，通过、提交按钮禁用）。
- Q8 复测：仅 A 得 2 分「部分得分」不过（attempt 1）→ AC 全对通过（attempt 2）。
- 复测后：`待回炉 2 · 已通过 2`，剩余复测按钮 Q7、Q10；Q4/Q8 清单显示「已通过 ✓ · 复测 2 次」。
- 自评：Q11 输入 99 自动夹到 8，Q12=6、Q15=18 → 主观 `32 / 60`、总分 `58 / 100`。
- 重启：弹确认层 → 确认后回入口，localStorage 键清空、勾选/文字/自评全部归零。
- 运行时 `原定复测` 显示 `2027-01-03`（交卷日本地日期 +24h；冒烟系统日期为 2027-01-02）。

---

## 5. 复用物（本草案额外留下，均在草案目录）

- `scripts/build.mjs`（77,257 B）：可复跑构建器，含全部 build 期 assert 与 `build-report.json` 生成。
- `scripts/spotcheck.mjs`（8,912 B）：零依赖独立静态抽查 91 项（DOM 计数、公式/外链/旧口径、model 深等、assets sha、report 字段、Q11 图位顺序等），可作为 C 验收前的快速机检。
- `scripts/smoke-cdp.mjs`（12,841 B）：零依赖 Edge CDP 黑盒冒烟 23 项（含固定样例与重启），仅 `file://`、临时 profile 写本目录并自清；可复用为运行态回归脚本。
- `reports/smoke-result.png`：自评阶段渲染截图（深色主题、四张统计卡）。

---

## 6. 冲突登记（SPEC vs v42 参考实现 / 勘误）

1. **图数量**：SPEC §5 正文与 §7 旧文写「11 个文件 / 11 个 figure」，但同节映射表实列 **12 个 png**（Q11 两条），磁盘 12 文件存在、字节合计 1,580,275 与 SPEC 总数一致，且运行态样例要求 Q11 两图。按主对话勘误以 **12 文件 / 12 引用 / 11 题** 落地。
2. **入口题量**：SPEC §7 旧写「9 单选 + 3 多选 + 5 非选择」，与分值（7×4=28）和题库不符；按勘误改为 **7 单选 + 3 多选 + 5 非选择**。
3. **题库 kind 取值**：SPEC §2 写源数据 `multi-choice`，实测为 `multi`；构建侧归一（见 §2.1），不改源题库。
4. **字体总字节**：SPEC §6「480,xxx B」与实测 259,792 B 不符，按勘误以实测为准。
5. **图位**：SPEC §5 仅给映射，未规定题干内插入点；按主对话 2027-01-02 补充规则落地（首图随首个 fignote／无 fignote 段末／次图随末个 fignote），并经四核组目检确认。
6. **v42 外壳差异**：v42 含 passage/material 折叠块、无多选、无图、无构建期公式渲染；按 SPEC 删材料块、新增 checkbox 多选、figure 块与 KaTeX 管线。其余 class/id/状态机/持久化/计时/弹层写法尽量沿用，以满足「继承 80% 以上外壳」。
7. 复测提交后**弹层不自动关闭**（v42 交互延续）：未通过可在同一弹层继续作答并再次提交，通过后按钮禁用、需点「关闭」；每次尝试都入 `review[q].attempts`。此点与「提交复测」按钮语义一致，若 C 的 verify.mjs 期望提交即关层，请主对话终判后统一。

---

## 7. 待主对话终判事项与已知风险

1. **正式运行态验收归子智能体 C**：本草案的 CDP 冒烟是 B 自检（23 项），不替代 C 按 SPEC 的 `verify.mjs` 正式验收；两脚本选择器若与 C 口径不同，以 SPEC §4 DOM 契约为准（本稿已按 SPEC 命名：`data-your-q/data-score-q/data-reason-box-q`、`data-retest-open`、`data-self-q`、`data-text-q`、`data-review-q` 等）。
2. **图映射来源**：题库无 `figures` 字段，12 图由 HB-005 源 MD 行序＋SPEC §5 映射表补齐并经四核目检；Q5/Q8/Q9/Q10 题干无「（见图：…）」注，图统一追加在题干末段之后（这四题题干均为单段，与「首段后」等价）。若后续题库补 figures 字段，应改为以题库为准并删除行序推断。
3. **未取图**：详解区 `doc-0131.png / doc-0228.png / doc-0247.png` 与卷头 `doc-0001.png` 按 SPEC §5 不复制、不引用。
4. **源校验差异**：题库 `verification.originalSha256` 针对的是另一 HTML 源，与本次 MD 的 sha256 不同（非构建错误）；题库 `sourceRefs` 三条 URL 未联网复核，且 `exam-model-v1.json` 刻意不内嵌 `sourceRefs`，以保证产物无 `http(s)://` 字面量（离线自包含）。
5. **运行时时间**：`Date.now()` 仅用于浏览器端计时、交卷时间戳与「原定复测日＝交卷后 24h 本地日期」；构建期零时间源，确定性不受影响。复测日随实际交卷日期变化，属预期。
6. **公式容错**：KaTeX `throwOnError:false` 下若有公式语法错误会生成 `katex-error` 节点，构建期已对全部渲染结果 assert（当前 387 段零错误）；`strict:'ignore'` 仅放宽 KaTeX 严格告警，不改变渲染结果。
7. **浏览器覆盖**：仅在本机 Edge（Chromium，headless）实测 `file://` 打开与交互；未测 Firefox/Safari 与移动端视口；未做线上部署（也未被要求）。
8. **截图仅证据**：`reports/smoke-result.png` 为冒烟过程截图，非交付必需；如终判认为 reports 目录只保留 build-report，可删除，不影响构建。
9. **纪律**：本轮未执行 git（任务明确禁止）；未改动草案目录之外任何文件；冒烟产生的 Edge 临时 profile 已删除，未向用户真实浏览器配置写入（使用独立 `--user-data-dir`）。
