# summary · P-404 待核项第二轮收口（p404-verify 只读复核草案）

> 子智能体：p404-verify ｜ 项目：P-404（P-400 法依程式-大项目派出）｜ 日期：2026-12-28
> 定位：对 gate-inventory 草案待核项做第二轮收口，只读复核；**未修改任何脚本 / 产品 / content / 法 / 状态 / 正式回执**，只写本目录。
> 输入（实读）：`回执/P-404/subagents/gate-inventory/summary.md`、`闸门台账.md`；`学业工作台/content/scripts/validate-content.mjs`（265—381 行）；`学业工作台/应用/scripts/check-modules.mjs`（全文 494 行）；`学业工作台/应用/scripts/check-all.ps1`（1—60 行）；`学业工作台/应用/scripts/check-content-factory.mjs`（118—133 行）；`本地AGENTS/避坑清单.md`（全文）；`学业工作台/更新日志.md`（定点检索）；会话回执 / 收件箱 / 项目体系回执 / 改革回执（定点检索）。
> 配套：`manifest.json`、`HANDOFF.md`。

## 1. validate-content.mjs 退出段：errors>0 是否 exit 1

**结论：是（退出码 1），但写法是 `process.exitCode = 1` 而非 `process.exit(1)`，且只打印前 20 条错误。**

- **路径纠正**：任务书写 `学业工作台/应用/scripts/validate-content.mjs`，该路径**不存在**（read_file 报 File not found）；实际脚本在 `学业工作台/content/scripts/validate-content.mjs`。`check-all.ps1:34` 以 cwd=`$app` 调 `..\content\scripts\validate-content.mjs`（「内容契约」项）。
- **行号 381**（脚本末行）：`if (errors.length) { console.error(errors.slice(0, 20).join('\n')); process.exitCode = 1; }`
  - errors>0 → 打印前 20 条错误到 stderr → `process.exitCode = 1` → 进程正常退出时退出码 1（`check-all.ps1:55-56` 取 `$LASTEXITCODE`，会判 FAIL）。
  - errors=0 → 不设 exitCode → 退出码 0。
- **附带事实（只读性提示，非本棒改动）**：377、379 行在退出判断**之前**写盘 `content/manifest.json`（errors 非空时 `status:'invalid'`，373 行）与 `content/reports/validate-content.json`。即 errors>0 时仍会覆盖这两份文件；P-404 若要「只读」复跑该脚本，需先知悉此副作用。
- 对应 gate-inventory summary §A-3「D-04 ⑤ 待核」→ **可结为「已落（`content/scripts/validate-content.mjs:381`，process.exitCode=1）」**。残余差异：不是「立即中止」而是退出时置码；错误清单截断为 20 条。

## 2. check-modules 是否校验 check-content-factory 缺席

**结论：不校验。`check-content-factory.mjs` 同时在 `gate-catalog.json` 与 `check-all.ps1` 缺席，check-modules 不会因此报 FAIL。**

证据（均实读）：
| 事实 | 路径 / 行号 |
| --- | --- |
| check-modules 的集合一致断言只做「gate-catalog ↔ check-all.ps1」互差：读 gate-catalog gates 与 check-all.ps1，用正则 `scripts[\\/]([A-Za-z0-9_.-]+\.(?:mjs\|js\|ps1\|py))` 抽脚本文件名，仅报 `onlyInCheckAll` / `onlyInCatalog` | `学业工作台/应用/scripts/check-modules.mjs:387—396` |
| 它从不扫描 `scripts/` 目录发现「未登记的 check-* 脚本」；目录里多出一个脚本，只要两边都不登记就不报 | 同上（全文 494 行无 readdirSync(scripts) 逻辑） |
| 对具体脚本只点名 4 个存在性 + 1 个登记：`build-all.ps1`、`check-all.ps1`、`check-numbers.mjs`、`check-generated.mjs` 存在；gate-catalog 须含 `check-numbers.mjs` | `check-modules.mjs:468—471` |
| 检索词 `content-factory` 在 check-modules.mjs **0 命中**（同文件 `check-all` 命中 391/395/396/469 行） | search_files pattern `content-factory\|validate-content\|check-all`，path=check-modules.mjs |
| check-all.ps1 `$steps` 28 项（10—39 行）无 `check-content-factory` | `check-all.ps1:10—39` |
| 脚本本体存在，末行 `结果：N PASS / M FAIL`，有 FAIL 则 `process.exit(1)` | `应用/scripts/check-content-factory.mjs:132—133`（118—133 行实读） |

**推论（给 P-404 的提案素材，不代改）**：现行「集合一致」断言是「已登记集合内部一致」，不是「脚本目录全量登记」。把 check-content-factory 加入 check-all 而漏加 gate-catalog（或反之）会被 395/396 行拦；**两边都不加则无闸门可发现**——这正是它长期停在 check-all 之外而无人报红的原因。若采纳 gate-inventory 提案-1，应同步考虑在 check-modules 增「scripts/check-*.mjs 全量须登记」断言（属新闸门，按规则须配一退）。

## 3. 13 项「无记录」闸门逐项复核

> 方法：对每项脚本名 + 中文名在 `本地AGENTS/避坑清单.md`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/`、`学业工作台/收件箱/`、`学业工作台/盘点/项目体系/回执/`、`学业工作台/盘点/改革回执/`、全工程 `*.log` / `*.txt` 做定点检索。仓库无独立「闸门事故台账」，故「无事故」一律限定为「本轮定点检索未见」。
> 性质标注：**拦截到**＝闸门先报红后修复；**事故后建闸/加固**＝缺陷修复同轮新增或加强该闸门；**漏拦后人工发现**＝缺陷由人工核查包发现、当次闸门为 PASS。

| 序号 | 名称（脚本） | 结论 | 性质 | 证据（路径:行） | 检索词 |
| --- | --- | --- | --- | --- | --- |
| 3 | 配置同步与缓存哈希（build-config.ps1） | **待核** | — | 仅操作提示、无确认事故：`总档案/02-锚点/会话回执/2026-12-22-0700-图像模型归位与实验室v2280.md:27`「`check-all` 若配置哈希失败先跑 `scripts/build-config.ps1` 再复跑」；`更新日志.md:1959,2208,2226,2254` 仅 PASS 记录；全工程 `*.log`/`*.txt` 检索「配置同步与缓存哈希 FAIL」**0 命中** | `build-config\|配置哈希\|缓存哈希` |
| 7 | 数字（check-numbers.mjs） | **有事故** | 事故后建闸＋后续拦截到 | `更新日志.md:3366`（新增 check-numbers 同轮改 `app.js` 4 处、`status.js` 2 处、`config/workbench.json` 三处陈旧计数 1,901／616／本科视图 6）；`更新日志.md:1171`＋`会话回执/2026-12-22-0941-范围口径校准与桌面尺寸观察.md:11`（写死「80 模型」→ 改 `COUNT.models` 派生，check-numbers 新增「数字＋模型」写死检测）；`会话回执/2026-12-22-实验室v3.3.0跨工作台对接与省token收口.md:20`（规避 check-numbers 硬写「24 个模型」禁项） | `check-numbers\|写死\|80 模型` |
| 8 | 基底（check-bases.mjs） | **有事故** | 事故后加固 | `工作台账/未完成.md:505—510` U-45「六基底圆角与字族被块级换肤覆盖」：根因模块在更近节点重定义 `--r`/`--bw`/`--font-body` 遮住基底值 → check-bases 新增 `styles/*.css` 越权扫描即 FAIL（509 行）；`更新日志.md:3328` 同条 | `check-bases\|令牌越权\|U-45` |
| 9 | 风格差异（check-style-diff.mjs） | **无事故**（本轮未见） | — | 仅 PASS：`更新日志.md:3356,3377`「check-style-diff PASS（两两 3–5 项差异）」；`回执/P-100/subagents/p103-prework-r2/findings.md:17` 实跑 exit 0 | `check-style-diff\|风格差异` |
| 10 | 动效（check-motion.mjs） | **有事故** | 漏拦后人工发现 | `收件箱/20261218-人机交互与动效升级提案/README.md:30—33`：M-02 光标拖尾无视动效总开关与减弱动效；M-03 抽屉减弱动效覆盖不完整；M-04「动效定义分散、关键帧重复，**机检未拦住**」；M-05 平滑滚动不尊重减弱动效；`同目录/manifest.json:6` 汇总 | `check-motion\|motion-fx\|减弱动效` |
| 11 | 归属（check-subview-attribution.mjs） | **有事故** | 事故后建闸 | `更新日志.md:3367`（新增 `src/subview-filter.js`＋`check-subview-attribution.mjs`）、`:3374`「模型视图六科共用一份数据会串科——…两条都是"看到的不等于真的"」 | `check-subview-attribution\|串科` |
| 13 | 对比度（check-contrast.js） | **无事故**（仅口径差异待裁） | — | `回执/P-100/20261228-第三次接力.md:21,23`；`p103-prework-r2/findings.md:36—42`：`styles/README.md:118` 称「check-contrast.js 已撤回、20 组未入门禁」vs `check-all.ps1:23` 仍调用、实跑 12/12 PASS（6 基底×2）；`更新日志.md:365,1603,1642,2353` 多处 12/12 PASS；`*.log` 检索「对比度 FAIL」0 命中 | `check-contrast\|对比度` |
| 15 | 首屏预算（check-budget.mjs） | **待核** | — | 仅见欠账背景、未见 FAIL 拦截：`工作台账/未完成.md:665—671` U-65（`data.js` 1511 KB 首屏同步加载、`quiz` 931 KB 占 62%；check-budget 2026-12-15 设 1,600,000 B／90 ms「涨了会红」；2026-12-16 拆包后 611 KB、阈值收到 800,000 B／60 ms）；`更新日志.md:1170,2537,2625,2876`；`*.log` 检索「首屏预算 FAIL」0 命中 | `check-budget\|首屏` |
| 16 | 引用（check-refs.mjs） | **无事故**（本轮未见） | — | `更新日志.md:3021,3031`（建闸即「悬空 0」）；`收件箱/**/check-all*.log:18` 多份「引用 PASS check-refs：悬空 0，FAIL 0」；`盘点/改革回执/T-065-架构层升级/build-all.log:203` PASS。注：`更新日志.md:4897`「T-MATRIX 的 B-BUILD-ADR 悬空引用改指 B-BUILD」在 check-refs 建闸（M5D57，`更新日志.md:3016—3021`）**之前**，属历史，不计入本闸记录 | `check-refs\|悬空` |
| 17 | 载荷（check-payload.mjs） | **有事故**（2 条） | 拦截到 | ① `会话回执/2026-12-21-1936-知识包转内容apply落位.md:9`：入口同步脚本 2,177,532 B 超硬上限 2,150,000 B（`check-payload` FAIL 1）→ `data/figures.js` 改 defer → 2,082,206 B；`:19` 复跑 FAIL 0。② `收件箱/20261221-BGE语义扫描/check-all-概念修复.log:19`「载荷 FAIL check-payload：FAIL 1」（`:28` check-all 22 项 FAIL 2） | `check-payload\|载荷 FAIL` |
| 21 | 对象连接（check-connect.mjs） | **有事故**（3 条） | 拦截到 | ① `盘点/改革回执/T-065-架构层升级/build-all.log:208`「对象连接 FAIL Node.js v22.23.2」（Node 异常栈尾，check-connect 运行失败；`:219` 28 项 FAIL 3）。② `会话回执/2026-12-23-实验室v3.3.1显微镜目镜与全链验收.md:31`「补齐并行线新增动作 `next-best-alt`、`next-best-dismiss` 的校验白名单」。③ `会话回执/2026-12-23-实验室v3.3.2原核细胞三类型与全链验收.md:13,29`「白名单补入 `open-onboarding`、`open-onboarding-current`，恢复连接检查 PASS」 | `check-connect\|白名单\|对象连接 FAIL` |
| 23 | 状态源（check-state.mjs） | **无事故**（本轮未见） | — | `更新日志.md:2990,3011,2499,387,486,670,2353` 仅 PASS（键数 27→28→31→51→52→55→56）；`收件箱/20261225-Q-期末第10批-12月26日回稿总复核/交付说明.md:49`（58 键 FAIL 0）；`会话回执/2026-12-24-工作台体验第五批去展柜化与技能巡检.md:25`（56 键 PASS）；`T-065 build-all.log:210` PASS（58 键）；`*.log` 检索「状态源 FAIL」0 命中 | `check-state\|未登记` |
| 25 | 专题源（check-topics.mjs） | **有事故** | 事故后加固/可见化 | `更新日志.md:1218`（专题页卡片引用另册卡生成失效「卡 · 知识卡」按钮 → `topic.js` `cardById` 过滤 + check-topics 区分活动卡/另册卡并汇总 283 条）、`:1226`；`会话回执/2026-12-22-0805-架构真源与口径收口.md:8,16`；`工作台账/未完成.md:127—131` | `check-topics\|另册` |

**统计**：有事故 7 项（7、8、10、11、17、21、25）；待核 2 项（3、15）；无事故 4 项（9、13、16、23）。合计 13。
**对 gate-inventory「13 项无记录」的修正**：原判「无记录」的 13 项中，7 项经本轮定点检索找到事故/缺陷证据（其中 17、21 为闸门直接拦截到；7、8、11、25 为事故后建闸或加固；10 为当次闸门漏拦后人工发现），仅 3、15 维持待核，9、13、16、23 维持「本轮未见」。
**对 gate-inventory 提案-3 的提示（不代改提案）**：提案-3 原拟对 13 项「先核事故来源，连续两周期无事故线索的降 WARN」。按本表，13 项中 7 项已有事故证据，**不宜整体按「无事故」处置**；若仍要降级，候选应缩到 3、9、13、15、16、23 六项，且 3、15 仍待核。

## 4. 仍待核清单（交 P-404 正式窗口）

1. **第 3 项 配置同步与缓存哈希**：只有操作提示（会话回执 2026-12-22-0700:27），全工程 `*.log`/`*.txt` 无 FAIL 记录；未遍读 `盘点/改革回执/**` 与 `收件箱/**` 全部日志。需在正式窗口按「配置同步与缓存哈希」逐份日志复核，或接受「本轮未见」。
2. **第 15 项 首屏预算**：有 U-65 欠账背景，但未见 `check-budget` FAIL 记录；同 1 的日志复核范围。
3. **第 9、13、16、23 项「无事故」**：只做了定点关键词检索（避坑清单／更新日志／会话回执／收件箱／项目体系回执／改革回执／全工程 log+txt），**未逐份遍读**全部收件箱 manifest 与回执正文；结论限定为「本轮检索未见」。
4. **第 13 项口径差异**（`styles/README.md:118`「已撤回／20 组」vs `check-all.ps1:23` 仍调用、实跑 12/12）：需 P-100/P-103 或总装裁决后更正，本棒只记录不改。
5. **第 21 项 T-065 崩溃原因**：`build-all.log:208` 只保留末行 `Node.js v22.23.2`（check-all 只回显末行），崩溃栈与根因未留档 → 根因待核（如仍可复现，重跑 check-connect 取完整输出）。
6. **gate-inventory 其他待核项（本棒未覆盖）**：`check-content-factory.mjs` 未复跑（36 项断言仅据 `更新日志.md:146` 与收件箱回执）；`check-all` 实测 runId／退出码／末行未取得；D-03 逐条打印 `statusReason` 未落；`gate-catalog.json` `cmd` 不含 cwd（第 28 项）；A-2 未入 check-all 的其他脚本清单；A-4 文档口径滞后（`content/README.md:89`、`learning-evidence.json:164`）。
7. **本棒新结论待入提案**：`check-modules` 不扫描 `scripts/` 目录，「未登记脚本」盲区（见 §2 推论）；是否补断言属新闸门，须按「新闸门配一退」另行提案。
