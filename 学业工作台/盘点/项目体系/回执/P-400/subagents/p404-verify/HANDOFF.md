# HANDOFF · p404-verify（P-404 待核项第二轮收口，只读复核）

- **子智能体**：p404-verify ｜ **项目**：P-404（P-400 法依程式-大项目派出）｜ **日期**：2026-12-28
- **状态**：完成本棒范围；未替验收线作终判。
- **写权**：仅 `学业工作台/盘点/项目体系/回执/P-400/subagents/p404-verify/`。未改任何脚本／产品／content／法／状态／正式回执；未运行 check-all 或任何 check-* 脚本。

## 本棒完成（3 条收口 + 1 条新发现）

1. **validate-content.mjs 退出段**：是，errors>0 → 退出码 1。实际脚本在 `学业工作台/content/scripts/validate-content.mjs:381`（`process.exitCode = 1`，非 `process.exit(1)`；只打印前 20 条错误）。任务书路径 `学业工作台/应用/scripts/validate-content.mjs` 不存在。附带：377/379 行在退出判断前写盘 `content/manifest.json` 与 `content/reports/validate-content.json`（errors 时 status='invalid'）。
2. **check-modules 不校验 check-content-factory 缺席**：`check-modules.mjs:387—396` 只做 gate-catalog ↔ check-all.ps1 集合互差，不扫描 `scripts/` 目录；468—471 行只点名 4 个脚本存在 + check-numbers 登记；`content-factory` 在 check-modules 0 命中。新发现：这是「未登记脚本」盲区——两边都不登记就无闸门能发现。
3. **13 项无记录闸门复核**（逐项表见 `summary.md` §3）：
   - 有事故 7 项：7 数字、8 基底、10 动效、11 归属、17 载荷、21 对象连接、25 专题源（17/21 为闸门直接拦截到；7/8/11/25 为事故后建闸或加固；10 为当次 check-motion 漏拦、人工核查包发现）。
   - 待核 2 项：3 配置同步与缓存哈希（仅操作提示，无确认事故）、15 首屏预算（仅 U-65 欠账背景，无 FAIL 记录）。
   - 无事故（本轮检索未见）4 项：9 风格差异、13 对比度（仅口径差异待裁）、16 引用、23 状态源。
   - 对 gate-inventory 提案-3 的提示：13 项中 7 项已有事故证据，不宜整体按「无事故」降 WARN；降级候选应缩到 3/9/13/15/16/23，且 3、15 仍待核。

## 仍待核（交 P-404 正式窗口）

1. 第 3 项：全工程 `*.log`/`*.txt` 检索「配置同步与缓存哈希 FAIL」0 命中；需遍读 `盘点/改革回执/**`、`收件箱/**` 全部日志复核。
2. 第 15 项：同上（「首屏预算 FAIL」0 命中）。
3. 第 9/13/16/23 项「无事故」仅为本轮定点检索结论，未逐份遍读全部回执正文。
4. 第 13 项口径差异（`styles/README.md:118`「check-contrast.js 已撤回／20 组」vs `check-all.ps1:23` 仍调用、实跑 12/12）待 P-100/P-103 或总装裁决。
5. 第 21 项 T-065 崩溃根因：`盘点/改革回执/T-065-架构层升级/build-all.log:208` 只留末行 `Node.js v22.23.2`，栈未留档。
6. gate-inventory 原待核未覆盖项：check-content-factory 未复跑；check-all 实测 runId/退出码/末行未取得；D-03 statusReason 未打印；catalog cmd 缺 cwd；A-2 未入 check-all 脚本清单；A-4 文档口径滞后（`content/README.md:89`、`learning-evidence.json:164`）。

## 下一句续跑提示词（如需三棒）

「继续 p404-verify 的三棒（可选）：只读遍读 `学业工作台/盘点/改革回执/**` 与 `学业工作台/收件箱/**` 全部 `*.log`，逐份检索 13 项闸门的 FAIL 行，补齐第 3、15 项与第 9/13/16/23 项的事故结论；写权仍仅 `回执/P-400/subagents/p404-verify/`，不改任何正式文件。」

## 证据边界

- 全部结论均基于实读文件（路径+行号+检索词见 `summary.md`）；未运行任何闸门脚本，未做实测。
- 「无事故」= 本轮定点检索未见，不等于历史从未发生。
