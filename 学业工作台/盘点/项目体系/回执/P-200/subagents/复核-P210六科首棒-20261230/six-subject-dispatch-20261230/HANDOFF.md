# HANDOFF · 六科 §4 学习节运行卡落卡派工包（2026-12-30）

## 1. 本轮完成

- 新建本子目录 `six-subject-dispatch-20261230/`，产出**六科 §4 学习节运行卡落卡派工包**，供 P-211—P-216 各自窗口直接执行：
  - `DISPATCH.md`：边界声明、目标路径表（六科 → 项目 → 回执路径 → workItems → links 分布）、每科 7 步落盘步骤、验收命令、校验口径。
  - `cards/`：六张**正式 v1.0 文本**运行卡（YW-1-1、YY-0-2、SX-4-4、WL-3-4、HX-1-2、SW-1-2），可直接复制到各科 `回执/P-21x/<节>-学习节运行卡.md`。
  - `state-patches/`：六份状态补丁说明（`P-211-state-patch.md` … `P-216-state-patch.md`），每份 4 块 `replace`：`nextAction`、`updatedAt`（→2026-12-30）、`P-21x-E01`（待启动→进行中）、`P-21x-E04` 或 `E05`（待启动→进行中），并含落盘说明、**验后回读命令**、验收命令。
  - `target-paths.json`：六目标路径与 workItem 映射（机器可读）。
  - `build-dispatch-pack.mjs`：从 `../adoption-pack/patches/P-21x-run-card-append.md` 解析 create/replace 块生成六卡、六补丁、目标表；仅重建本目录生成物。
  - `check-dispatch-pack.mjs`：只读总检查脚本（支持 `--only=<节>`）。
- 修正两处自检问题（只动本目录）：① 生成的状态补丁代码块补回 `===END===` 结束标记；② check 读取正式状态 JSON 时把 CRLF 归一为 LF 再做多行 OLD 匹配（状态文件为 CRLF，导致 E01/E04/E05 多行块 old=0）。

## 2. 边界声明（重要）

- **P-200 无 P-211—P-216 状态/回执写权**：本包只出派工文本与补丁草案，**不修改任何官方文件**——`状态/P-211`—`P-216.json`、`回执/P-211`—`P-216/`、`回执/P-210/`、`状态/P-210.json`、`content/`、`应用/`、`回执/P-209/prototype/v2-split/` 均零改动，未碰已归档 P-203/P-204/P-205。
- 正式落盘（复制运行卡、应用状态补丁、写本棒回执）由 **P-211—P-216 各自窗口**按 `DISPATCH.md` 执行，再由 P-210 按《边界与接口冻结 v1.1》§4 验收。
- 本包所有运行卡内容来自既有已验收草案（`run-cards-draft/` / `adoption-pack/`），未新造事实、未新造 id、未新增名额；缺证据字段维持 `待补`/`未提供`。

## 3. 校验实跑结果（2026-12-30，node v22.23.2）

命令：

```powershell
Set-Location "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\six-subject-dispatch-20261230"
node build-dispatch-pack.mjs   # build-dispatch-pack: cards=6 statePatches=6 targets=6
node check-dispatch-pack.mjs
```

输出（exit 0）：

```text
check-dispatch-pack: PASS 六科派工包 6/6
 - 六张正式运行卡 v1.0 存在｜字段齐全（标识/nodes/types/links/evidence/gaps/运行路径/sourceRefs/待补清单）｜links 与 v1.1 一致（六节合计 52＝21/17/1/13）｜无编造 id（P-xxx/resources/tool/lab/sourceRefs 全存在）
 - 目标路径表 6/6 有效（尚未落盘 6｜已落盘同文 0｜冲突 0）；正式文件未被本包修改（本脚本只读）
 - 状态补丁 6 科×4 块（nextAction/updatedAt/E01+E04或E05）：待应用 24 / 已应用 0 / 冲突 0；模拟应用后 JSON 合法、updatedAt=2026-12-30、E01 与缺口项=进行中
 - YW-1-1 → P-211（语文）：卡正式 v1.0｜links 4=1/0/0/3｜状态补丁 4 块 待应用｜目标 回执/P-211/YW-1-1-学习节运行卡.md 未落盘
 - YY-0-2 → P-213（英语）：卡正式 v1.0｜links 4=0/0/0/4｜状态补丁 4 块 待应用｜目标 回执/P-213/YY-0-2-学习节运行卡.md 未落盘
 - SX-4-4 → P-212（数学）：卡正式 v1.0｜links 5=2/2/1/0｜状态补丁 4 块 待应用｜目标 回执/P-212/SX-4-4-学习节运行卡.md 未落盘
 - WL-3-4 → P-214（物理）：卡正式 v1.0｜links 10=3/4/0/3｜状态补丁 4 块 待应用｜目标 回执/P-214/WL-3-4-学习节运行卡.md 未落盘
 - HX-1-2 → P-215（化学）：卡正式 v1.0｜links 16=9/6/0/1｜状态补丁 4 块 待应用｜目标 回执/P-215/HX-1-2-学习节运行卡.md 未落盘
 - SW-1-2 → P-216（生物）：卡正式 v1.0｜links 13=6/5/0/2｜状态补丁 4 块 待应用｜目标 回执/P-216/SW-1-2-学习节运行卡.md 未落盘
```

首次运行曾 FAIL（状态补丁缺 `===END===`），已在生成器与检查脚本侧修复后重跑 PASS；上述为修复后实跑结果。

## 4. 卡片指纹（SHA-256 前 12 位）

| 卡 | 文件 | sha256 前缀 | 字节 |
| --- | --- | --- | --- |
| YW-1-1 | `cards/YW-1-1-学习节运行卡.md` | `39d33b32db03` | 9109 |
| YY-0-2 | `cards/YY-0-2-学习节运行卡.md` | `90687b857fab` | 8935 |
| SX-4-4 | `cards/SX-4-4-学习节运行卡.md` | `a5fd7ec5bfec` | 9613 |
| WL-3-4 | `cards/WL-3-4-学习节运行卡.md` | `678ed5f85fb6` | 12044 |
| HX-1-2 | `cards/HX-1-2-学习节运行卡.md` | `fe17e7892a49` | 14924 |
| SW-1-2 | `cards/SW-1-2-学习节运行卡.md` | `d44edc567732` | 13623 |

v1.1 映射依据：`回执/P-205/unitId-targetId-map.v1.1.json` sha256 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`。

## 5. 续跑提示

- **各科窗口**：读 `DISPATCH.md` 第 3 节，按目标路径表逐字复制 `cards/<节>-学习节运行卡.md`，再按 `state-patches/P-21x-state-patch.md` 应用 4 块 replace，跑验后回读与 `check-dispatch-pack.mjs --only=<节>`，写本棒回执交 P-210。
- **P-210**：六科正式落盘后，按 `回执/P-210/边界与接口冻结.md` §4 逐科验收；本包状态补丁只把 E01/缺口项置 `进行中`，不得由本包宣称验收通过或「已完成」。
- **仍待补（各卡「待补清单」原样保留）**：evidence.self、运行路径六步实跑、types 定义与客观题配套、P-209 gap impact/nextCheck、各节未提供节点/工具/实验目标等；真实空白如实保留，待 P-206/P-402/P-401/P-209 等回件后再由各科补记。
- **冲突处理**：若落盘时目标运行卡已存在且与派工卡不同，或状态 OLD 0 次且 NEW 也不存在，停止并回报，不得覆盖。
- **变更窗口**：任何正式状态/回执变更只能在各科窗口或 P-210 窗口进行；P-200 侧若需更新本包，只改 `six-subject-dispatch-20261230/`，重跑 `node build-dispatch-pack.mjs && node check-dispatch-pack.mjs`。