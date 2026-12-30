# HANDOFF · P-210 六科落卡后只读验收闸门

- 状态：**本轮完成（17:58 冲刺）**；真实落卡结论仍为 **PENDING 0/6**（只读闸门不代落卡）。
- 写域：仅 `回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/`；未改真实 `状态/P-211—P-216`、`回执/P-211—P-216`、P-210 派工包/干跑包、`content/`、`应用/`、P-209 冻结快照、归档 P-203/204/205。

## 产物

| 文件 | 大小 | SHA-256 | 说明 |
| --- | --- | --- | --- |
| `verify-p210-six-subject-landing.mjs` | 37,183 B | `f853fda463745178526a79f9e35dd2443666e6fd97b8a1b57e1f93d4f435a797` | live 只读验收闸门 + `--self-test=1` 隔离自测；复用 `target-paths.json` / `check-dispatch-pack.mjs` / state patche / receipt templates / 干跑基线 |
| `live-snapshot.json` | 28,258 B | `37b266fc165a385fb8daaee8dd3c122417f18fb6dafe301234bece904e6d2a56` | 当前真实只读快照：6 科逐项 PENDING/证据缺项、派工包检查、真实文件哈希；每次 live 运行会刷新，哈希按本次生成记录 |
| `LANDING-ACCEPTANCE.md` | 7,240 B | `2be630466bcbf134fcf4879b2c91ceea56f3bb2580c1e40d23c5aff90f2bb08d` | 用法、退出码、逐科验收表、当前 0/6 结论与口径红线 |
| `HANDOFF.md` | 本文件 | — | 交接与收口记录 |

## 实跑记录（2026-12-30）

1) live 默认模式：
```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\verify-p210-six-subject-landing.mjs"
```
- 实际退出码：**2**（预期 PENDING，不是脚本错误）
- 首行：`verify-p210-six-subject-landing: PENDING 0/6`
- 派工包：`check-dispatch-pack: exit=0 PASS6/6=true｜尚未落盘 6｜已落盘同文 0｜冲突 0｜待应用 24 / 已应用 0 / 冲突 0`
- 六科均 PENDING：卡缺失、状态补丁 0/4、回执缺失
- 真实文件哈希前后未变：states/receipts/dispatch 均 `true`

2) 隔离自测：
```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\verify-p210-six-subject-landing.mjs" --self-test=1
```
- 实际退出码：**0**
- 首行：`verify-p210-six-subject-landing: PASS 6/6（--self-test=1 隔离副本）`
- 隔离副本落卡后 `check-dispatch-pack`：`exit=0 PASS6/6=true｜尚未落盘 0｜已落盘同文 6｜冲突 0｜待应用 0 / 已应用 24 / 冲突 0`
- 同一套验收逻辑：`PASS 6/6｜PENDING 0｜CONFLICT 0｜全局冲突 0`；六科均 `卡同文=true｜补丁 4/4｜回执OK=true｜与干跑后一致=true`
- 临时目录清理 `true`；真实状态/回执/派工包前后树哈希未变 `true`

## 当前真实只读快照（live 记录）

- 六科状态合集 `stateCombinedSha256 = 5245596b55dbbfd4d510854fbcdc2d84c6c189ed8a54b5becbe3009f44a97a39`
- 六科回执目录合集 `receiptCombinedTreeSha256 = 01d58a4619a69e361bbbf63e280d3d6c81b20ea0def07d511a240c99abf54a93`
- 派工包树 `dispatchTreeSha256 = e6814913ee0f9f8a615fca523e1a1a0d97288729afdda65f78a4c0c91c520311`（29 文件）
- 以上与 `six-subject-dispatch-dryrun-20261230/dryrun-result.json` 基线一致；真实官方回执目录仍只有 2026-12-29 首棒文件，**无 6 张目标运行卡与 6 份落卡回执**。

## 未完成 / 未决

- 真实落卡 0/6 **等待 P-211—P-216（或 P-210 项目群统一派发）各窗口实际应用**：逐字落卡 `回执/P-21x/<节>-学习节运行卡.md`、应用 4 块状态补丁、复制并填实 `receipt-templates/P-21x-<节>-回执模板.md` 为 `回执/P-21x/<节>-学习节运行卡落卡回执.md`。
- 本闸门只做落卡后只读验收，不写任何正式文件；**不得因干跑/自测 PASS 把真实写成已落卡或六科闭环**。当前只能写 `PENDING 0/6`。
- 注：`live-snapshot.json` 每次 default live 运行刷新，包含 `generatedAt`；其哈希以上表本次运行为准。
- 前置遗留事实仍成立：六卡 header 曾称已落回 `回执/P-211` 等，但官方回执目录实际无卡；本闸门已按真实文件如实判 PENDING，未采信 header 口径。

## 下一句续跑提示词

> 接力：在 `回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/` 已落只读验收闸门；先重跑 `node verify-p210-six-subject-landing.mjs`（期望当前 PENDING 0/6 exit 2），核实六科真实落卡进度后，如已有窗口落卡则按 `LANDING-ACCEPTANCE.md` 逐科核对目标卡/状态补丁/落卡回执是否 PASS；只在六科全部真实落盘并运行至 PASS 6/6 exit 0 后，才可写「6/6 已落卡并通过只读验收」，仍不得改任何官方状态/回执/content/应用。
