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

---

# HANDOFF 追加 · 2026-12-30 晚间冲刺：六科安全落卡工具（草案）

- 状态：**本轮完成（仅草案 + 隔离自测）**；真实项目未执行过 `--apply`，真实落卡仍为 **PENDING 0/6**。
- 写域：仅 `p210-landing-gates/` 内新增 `land-six-subject.mjs`、`LAND-TOOL.md` 并追加本 `HANDOFF.md`；未改既有 `verify-p210-six-subject-landing.mjs`、`live-snapshot.json`、`LANDING-ACCEPTANCE.md`，未改 `six-subject-dispatch-20261230/` 的 DISPATCH/卡片/状态补丁/回执模板/window-prompts/干跑脚本，未改 P-211—P-216 状态与回执、P-210 正式状态、`content/`、`应用/`。

## 本轮产物

| 文件 | 大小 | SHA-256 | 说明 |
| --- | --- | --- | --- |
| `land-six-subject.mjs` | 37,612 B | `a4ca627cb3135564422d1b924ab3c43cd312f4e467d25b8d9ecc4e2fde5c4bd4` | 默认 `--check` 只读；`--apply --subject=P-21x` 单科落卡（先备份状态/卡、4 块状态补丁、逐字节复制运行卡、写后 SHA/范围校验、失败回滚）；`--root=<dir>` 支持隔离根；`--self-test=1` 隔离自测 |
| `LAND-TOOL.md` | 14,373 B | `7038bf026f8a0ee97220ff78dcfd6f9f2f2185dc1811d9f7747d622121b79a01` | 命令示例、退出码、实跑输出、六科目标路径与哈希、风险与回滚、与 dryrun/验收闸门关系 |
| `HANDOFF.md` | 本文件追加 | — | 本轮交接补记 |

## 实跑记录与结论

1) 真实只读检查（默认 `--check`）：
```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs" --check
```
- 实际退出码：**0**
- 汇总：`6 科｜已落卡 0｜待落卡 6｜部分 0｜冲突 0｜退出码 0`；六科均 `PENDING｜卡=缺失｜状态补丁=0/4 待应用`。
- 未写任何文件，未建 `backups/`。

2) 隔离自测（`--self-test=1`）：
```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs" --self-test=1
```
- 实际退出码：**0**
- 输出摘要：`PASS 隔离自测（--self-test=1）｜断言：134/134 通过｜六科逐一 apply：6/6；幂等重跑：6/6；目标卡冲突：exit 1 且不写；状态补丁冲突：exit 1 且不写；临时目录清理=true｜真实状态哈希前后未变=true｜真实回执目录哈希未变=true｜派工包树哈希前后未变=true`
- 自测在 `%TEMP%` 隔离副本中逐科以 `--root=<tempRoot> --apply --subject=...` 执行，验证仅目标科变化、其他五科状态/回执目录不变、不写 `*落卡回执.md`、备份 manifest 存在且备份状态哈希等于 apply 前；再验证六科幂等重跑六次后临时树哈希零变化；再构造目标卡异文与状态补丁两类冲突验证 exit 1 且零写入；最后清理临时目录并核对真实树哈希前后一致。

## 六科目标路径与哈希（真实现场，均为缺失/待落卡）

| 科目 | 目标运行卡（当前缺失） | 派工卡源 SHA-256 | 当前状态 SHA-256 |
| --- | --- | --- | --- |
| P-211 语文 YW-1-1 | `回执/P-211/YW-1-1-学习节运行卡.md` | `39d33b32db03f92033939024b72d2f2897262f9620c6a704117f4e5ca72cdea9` | `2873c914b0478ebcd922afabc5067d719008b7df46dbb1fecd8c87871ec77d4b` |
| P-213 英语 YY-0-2 | `回执/P-213/YY-0-2-学习节运行卡.md` | `90687b857fab61d53dba3c87519f2ea93d149572d4c995aa637c2f116603fecd` | `366703ee6b3d6f9619168667e0edc5101e4b95f34e3ec4244ba577eb56871bb0` |
| P-212 数学 SX-4-4 | `回执/P-212/SX-4-4-学习节运行卡.md` | `a5fd7ec5bfec5a96e64381deb3354f12efbb8650a55146641536f9df236f37c6` | `8c98b05228fd0ae9399749df0a20a6e515fb023fe599633d03581f84fa79db33` |
| P-214 物理 WL-3-4 | `回执/P-214/WL-3-4-学习节运行卡.md` | `678ed5f85fb61487ee2ace58735e625b24dc9e18d1d49e8f7a53299dfc4984cd` | `2cb4fb8ecc05ec1f33c6aa696c6a916e30f9894dc4919b4dc8be981a1ed37f64` |
| P-215 化学 HX-1-2 | `回执/P-215/HX-1-2-学习节运行卡.md` | `fe17e7892a491f2fbd2e7ea401456b60cb87bbb6d9e372ffcad977eddb476e24` | `e1ed46ff8e35f05adc9f4c3727409380528046bf49da6b91e2195e17982b9647` |
| P-216 生物 SW-1-2 | `回执/P-216/SW-1-2-学习节运行卡.md` | `d44edc567732d021dfaed43c68c615fe3a8381038a81b7f4123f1b0c94f12941` | `3fdf67ad10ffa829ae7a65ef463c846a7644d7c4ce3d1d553368d56ebb2f0524` |

## 未完成 / 遗留

- 真实六科均未落卡（0/6）：等待 P-211—P-216 窗口在各自轮次先跑 `--check` 再执行对应 `--apply --subject=P-21x`；工具未在真实项目执行，不得把本草案/自测写成「已落卡」。
- 回执仍须由窗口按 `receipt-templates/` 复制填实为 `回执/P-21x/<节>-学习节运行卡落卡回执.md`；本工具不写回执。
- 落卡后仍须由 `verify-p210-six-subject-landing.mjs` live 复核；在六科全部落地并 PASS 6/6 exit 0 前，对外口径只能是 `PENDING 0/6`（只读检查 exit 0 不代表已落卡）。
- 未改现有派工包/既有干跑脚本；如需复核派工包一致性，可重跑 `six-subject-dispatch-20261230/check-dispatch-pack.mjs` 与 `verify-p210-six-subject-landing.mjs --self-test=1`。

## 下一句续跑提示词

> 接力：`p210-landing-gates/land-six-subject.mjs` 与 `LAND-TOOL.md` 已落草案；先重跑 `node land-six-subject.mjs --check` 确认六科真实现场状态（当前期望 PENDING 0/6、冲突 0），如需确认工具安全可重跑 `--self-test=1`（期望 PASS 134/134 exit 0，真实哈希不变）；随后由 P-211—P-216 各窗口按 `LAND-TOOL.md` 逐科执行 `--apply --subject=P-21x` 并另交回执，再由 `verify-p210-six-subject-landing.mjs` 只读验收；仍不得改 P-210 正式状态、content/应用或把未落地写成已落卡。

