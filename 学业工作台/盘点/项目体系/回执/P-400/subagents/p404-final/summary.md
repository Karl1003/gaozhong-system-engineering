# summary · P-404 降级候选最终建议（p404-final 只读草案）

- 子智能体：p404-final ｜ 项目：P-404 ｜ 日期：2026-12-29
- 输入：`deliverables/P-404/` 的 `第三轮复核.md`、`闸门台账.md`、`闸门缺口与验收接口.md`、`第二轮复核.md`、`README.md`；`应用/scripts/check-all.ps1`、`应用/contracts/gate-catalog.json`（旁证实读 `check-modules.mjs:380—494`、`check-content-factory.mjs:1—30`、`check-payload.mjs`、`check-budget.mjs`、`performance-observation.json`）。
- 产出：`建议.md`（主件）、`summary.md`、`HANDOFF.md`。只读；未改任何脚本 / gate-catalog / 状态 / 产品 / content / 法。

## 结论速览

1. **第 9 项「风格差异」→ 降 WARN（附条件）**：无事故记录、属设计一致性非防事故；前置＝P-100/P-103 书面确认 + 脚本改 WARN 且 exit 0（脚本与 catalog 条目不删）+ 总装/用户批准 + 留档回归；不同意则回退「保留」。
2. **第 13 项「对比度」→ 暂缓**：口径三分歧（`styles/README.md:118` 已撤回/20 组 vs `check-all.ps1:23` 仍调用 12/12 vs `gate-catalog.json:82` 20 组达标）；先由 P-100/P-103 或总装裁定：裁定「保留 12 组」→ 改口径后补两周期无 FAIL 再走降 WARN；裁定「已撤回」→ 转退场提案（删条目须总装/用户批），不走降 WARN。
3. **移出候选（各一句）**：3 有拦截到的事故记录；15 有超线记录且性能项已是 WARN；16 建闸前有悬空引用修复、建闸有据；23 建闸前有 U-69 状态源零落地记录、建闸有据。
4. **一退一进**：
   - **进**：`check-content-factory.mjs` 入 `check-all.ps1` 第 29 项（`needsLocal = $true`，cwd=$app）+ `gate-catalog.json` 新条目 `content-factory`。
   - **退**：第 17 项「载荷」**并入第 15 项「首屏预算」**（首选；现行 check-payload 体积已 WARN，只剩 2 条存在性 FAIL，与 budget 共用 `performance-observation.json`）；「降 WARN」为备选但不推荐（现行 FAIL 面只剩存在性断言，降了等于空转）。
   - **净变化**：28 − 1 + 1 = **仍 28 项**；建议重排为连续 28 项。
   - **补断言**：`check-modules.mjs` 增「`scripts/check-*.{mjs,js,cjs,ps1,py}` 全量须登记（或进豁免表）」——现状 32 个 check-*、入列 25 个、未登记 7 个（content-factory 入列后余 6 个：5 个 lab 检查 + check-release-hygiene.py）；不建豁免表则加断言当天立即 FAIL。
5. **待拍板**：9 降 WARN（P-100/P-103+总装+主线）；13 口径裁定（P-100/P-103 或总装）；13 若撤回的退场（总装/用户）；一退一进整体（总装/用户+P-404 正式窗口+主线）；`needsLocal` 与 catalog 字段（主线+P-404 窗口）；全量登记断言与豁免名单（主线+P-404 窗口/P-100）；建闸前缺口是否计事故（总装/验收线）；D-03/D-04 加固（主线+P-404 窗口）；3/15 补证（P-404 正式窗口/主线跑 check-all）；catalog `cmd` 无 cwd 与名称差异（主线+验收线）。
6. **验收与回滚**：见 `建议.md` §5——`check-all.ps1` 末行 `check-all：28 项，FAIL 0`、`check-modules` 五项原则 5/5 PASS、`check-content-factory` 单跑 M=0、catalog 28 条含 content-factory 不含 payload；改动前 git 存档、回滚 `git checkout --` 对应文件并复跑 1/3 条。

## 证据缺口

- 第 9/13/16/23「未见事故」为范围限定结论；3 失败名单与 15 复跑结果未留档；`check-content-factory.mjs` 未复跑（36 项断言仅据更新日志与收件箱回执）；未运行 `check-all.ps1`（只读子智能体），§5 命令与期望值为待验；`check-modules` 在新条目落盘后的行为未实测；`check-content-factory.mjs` 仅读 1—30 行。
