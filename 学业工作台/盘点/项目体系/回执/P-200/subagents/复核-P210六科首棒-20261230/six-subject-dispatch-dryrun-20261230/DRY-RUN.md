# 六科落卡派工包隔离干跑记录（DRY-RUN）

- 日期：2026-12-30
- 目标：在不触碰真实 P-211—P-216 状态与回执的前提下，于 `%TEMP%`（本机 `D:\Temp`）隔离副本中逐一执行 `six-subject-dispatch-20261230` 派工包（六张正式 v1.0 卡 + 每科 4 块 state-patches），验证六科窗口照 `DISPATCH.md` 执行后可得到合法落盘结果、预期检查成立，并固定回滚证据。
- 输入（只读）：
  - `回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/`（`DISPATCH.md`、`cards/`×6、`state-patches/`×6、`target-paths.json`、`build-dispatch-pack.mjs`、`check-dispatch-pack.mjs`、`receipt-templates/`×6、`window-prompts/`×6）
  - 真实 `状态/P-211.json`—`P-216.json`
  - 真实 `回执/P-211`—`P-216/` 目录现状
- 写入边界：**仅** `回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-dryrun-20261230/` 与本轮 `%TEMP%` 临时副本（结束后删除）。未改任何真实状态、回执、P-210、content、应用。

## 1. 方法

1. 真实快照（before）：六科 `状态/P-21x.json` 单文件 SHA-256、`回执/P-21x/` 目录树哈希、派工包目录树哈希。
2. 干跑前执行现有 `node six-subject-dispatch-20261230/check-dispatch-pack.mjs`（只读，确认 PASS 6/6、正式落盘 0/6）。
3. `fs.mkdtempSync(path.join(os.tmpdir(),'p200-six-subject-dryrun-'))` 建隔离目录 `项目体系/`，把六科真实 state JSON 与目标 `回执/P-21x/` 目录复制进去（手动递归复制，避免 Windows 下 `fs.cpSync` 中文目录异常）。
4. 逐科解析 `state-patches/P-21x-state-patch.md` 的 4 块 `---OLD/---NEW`：
   - 每块先断言 OLD 在临时 state 中**唯一命中 1 次**；
   - 精确替换后断言 NEW 命中、OLD 不再存在；
   - 状态文件为 CRLF：比对在 LF 归一文本上进行，写回时恢复原 CRLF 行尾（不改动其他字节/字段）；
   - 写回后 `JSON.parse` 合法；断言 `updatedAt=2026-12-30`、`P-21x-E01=进行中`、缺口项（P-211/P-213 为 E04，其余为 E05）`=进行中`、`nextAction` 含 `回执/P-21x/<节>-学习节运行卡.md` 与 `P-210 验收`；
   - 对比前后 JSON，确认仅允许的 4 处变化（nextAction / updatedAt / E01 / 缺口项状态），无其他字段改动。
5. 把 `cards/<节>-学习节运行卡.md` 逐字节复制到临时 `回执/P-21x/<节>-学习节运行卡.md`（断言临时目标原先不存在），回读 SHA-256 必须与派工卡一致。
6. 全量比对临时工作区文件：新增只能是 6 张卡、修改只能是 6 个 state、删除必须为 0。
7. 干跑后再次执行现有 `check-dispatch-pack.mjs`，并重新快照真实状态/回执目录/派工包目录与 before 对比；删除 `%TEMP%` 临时目录并确认不存在；结果写 `dryrun-result.json`。

## 2. 六科矩阵（全部 PASS）

| 节 | 学科 | 项目 | 状态文件 | before updatedAt | after updatedAt | E01 before→after | 缺口项 before→after | 4 块补丁 | 临时落卡 SHA-256（与派工卡一致） | 真实未变 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| YW-1-1 | 语文 | P-211 | `状态/P-211.json` | 2026-12-29 | 2026-12-30 | 待启动→进行中 | E04：待启动→进行中 | nextAction/updatedAt/E01/E04 全 applied=true | `39d33b32db03…c72cdea9`（9,109 B） | true |
| YY-0-2 | 英语 | P-213 | `状态/P-213.json` | 2026-12-29 | 2026-12-30 | 待启动→进行中 | E04：待启动→进行中 | 全 applied=true | `90687b857fab…6603fecd`（8,935 B） | true |
| SX-4-4 | 数学 | P-212 | `状态/P-212.json` | 2026-12-29 | 2026-12-30 | 待启动→进行中 | E05：待启动→进行中 | 全 applied=true | `a5fd7ec5bfec…36f37c6`（9,613 B） | true |
| WL-3-4 | 物理 | P-214 | `状态/P-214.json` | 2026-12-29 | 2026-12-30 | 待启动→进行中 | E05：待启动→进行中 | 全 applied=true | `678ed5f85fb6…4984cd`（12,044 B） | true |
| HX-1-2 | 化学 | P-215 | `状态/P-215.json` | 2026-12-29 | 2026-12-30 | 待启动→进行中 | E05：待启动→进行中 | 全 applied=true | `fe17e7892a49…b476e24`（14,924 B） | true |
| SW-1-2 | 生物 | P-216 | `状态/P-216.json` | 2026-12-29 | 2026-12-30 | 待启动→进行中 | E05：待启动→进行中 | 全 applied=true | `d44edc567732…94f12941`（13,623 B） | true |

- 六科 `nextAction` 均更新为指向本卡回执路径（`回执/P-21x/<节>-学习节运行卡.md`）并写“待 P-210 验收”。
- **注意（设计如此，不是漏改）**：P-212/P-214/P-215/P-216 的 `E04` 在补丁后仍为 `待启动`——这四科 workItems 为 E01—E05，缺口清单项是 `E05`，只把 `E05` 置进行中；P-211/P-213 workItems 为 E01—E04，缺口项为 `E04`。
- 六科真实状态均为 CRLF 行尾；干跑中按 LF 归一对块匹配并恢复 CRLF 写回（`stateLineEndingPreserved.detected=CRLF, output=CRLF`），JSON 合法。
- 隔离副本文件数 18 → 24：新增仅 6 张卡（`回执/P-211/YW-1-1-学习节运行卡.md` 等 6 条），修改仅 6 个 state（`状态/P-211.json` 等 6 条），删除 0，`onlyExpectedChanges=true`。

## 3. 实跑命令与结果

```powershell
Set-Location "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\six-subject-dispatch-dryrun-20261230"
node dryrun-apply-six-subject-dispatch.mjs
```

退出码 **0**，输出摘要：

```text
dryrun-apply-six-subject-dispatch: PASS 六科 6/6
 - 状态补丁 4 块/科 ×6 = 24/24 全部 applied=true；JSON 合法；updatedAt=2026-12-30；E01/缺口项=进行中；仅允许字段变化
 - 临时落卡 6/6 SHA-256 与派工卡一致；隔离副本仅 6 state 改 + 6 卡增，无额外变化；临时目录已清理=true
 - 干跑前 check-dispatch-pack: exit=0 PASS6/6=true 尚未落盘6=true
 - 干跑后 check-dispatch-pack: exit=0 PASS6/6=true 尚未落盘6=true
 - 真实文件零变化 states=true receipts=true dispatch=true = true
 - YW-1-1 → P-211（语文）: PASS｜补丁 4/4｜卡 sha256 39d33b32db03…｜realUnchanged=true
 - YY-0-2 → P-213（英语）: PASS｜补丁 4/4｜卡 sha256 90687b857fab…｜realUnchanged=true
 - SX-4-4 → P-212（数学）: PASS｜补丁 4/4｜卡 sha256 a5fd7ec5bfec…｜realUnchanged=true
 - WL-3-4 → P-214（物理）: PASS｜补丁 4/4｜卡 sha256 678ed5f85fb6…｜realUnchanged=true
 - HX-1-2 → P-215（化学）: PASS｜补丁 4/4｜卡 sha256 fe17e7892a49…｜realUnchanged=true
 - SW-1-2 → P-216（生物）: PASS｜补丁 4/4｜卡 sha256 d44edc567732…｜realUnchanged=true
```

- 脚本内 16 项断言检查全部通过（0 failed）。
- 现有派工包检查干跑前后各跑一次，均 `check-dispatch-pack: PASS 六科派工包 6/6`，目标行均显示“尚未落盘 6｜已落盘同文 0｜冲突 0”，状态补丁“待应用 24 / 已应用 0 / 冲突 0”——**正式落盘仍为 0/6**。
- 真实文件 before/after 哈希零变化：
  - 六科状态组合哈希：`5245596b55dbbfd4d510854fbcdc2d84c6c189ed8a54b5becbe3009f44a97a39`（前后相同）
  - 六科回执目录组合树哈希：`01d58a4619a69e361bbbf63e280d3d6c81b20ea0def07d511a240c99abf54a93`（前后相同）
  - 派工包输入目录树哈希：`e6814913ee0f9f8a615fca523e1a1a0d97288729afdda65f78a4c0c91c520311`（前后相同）
- 临时目录：`D:\Temp\p200-six-subject-dryrun-k229qV` 已由脚本清理并复检不存在（`D:\Temp` 下 `p200-six-subject-dryrun-*` 无残留）。

## 4. 未做之事 / 声明边界

- **不写真实 P-211—P-216 状态与回执**：本轮只在 `%TEMP%` 隔离副本落盘，真实目录与文件哈希零变化；正式落卡 0/6、待应用 24 块。
- **不等于正式落盘**：正式落卡仍需 P-211—P-216 各自窗口按 `DISPATCH.md`/`window-prompts` 自行执行（复制卡、应用状态补丁、写本棒回执），并交 P-210 按 §4 验收。本轮干跑只证明补丁/目标路径/旧值与状态变更逻辑可行。
- 未执行 P-210 验收、未改 P-210 正式文件、未改 content/应用/P-209 冻结文件；未填 `receipt-templates`（回执模板由各科窗口填实）。
- 未在真实目录重跑 P-210 的 `check-p210-reconcile.mjs`（本轮范围为六科派工包干跑）。
- 发现的补丁/路径/旧值问题：**无**。24/24 块 OLD 在真实状态中唯一命中；6/6 目标路径与 `target-paths.json` 一致且真实目标均未存在（0/6）；无旧值漂移。唯一实现注意点是真实状态为 CRLF 行尾，各科窗口做多行 OLD 块替换时需按实际文本处理（见 DISPATCH 第 3.4 条），干跑已覆盖该情形。

## 5. 回滚点

- 真实侧无需回滚：干跑前后状态/回执/派工包目录哈希完全一致（见上），未有任何真实写入。
- 临时侧已自动回滚：`%TEMP%` 干跑目录已删除；若需重跑，执行 `node dryrun-apply-six-subject-dispatch.mjs` 即重新建立并在结束清理；如需保留现场调试可加 `--keep-temp`（本次未使用）。
- 若未来各科正式落盘后需回退，依据 `state-patches/P-21x-state-patch.md` 的 OLD/NEW 反向替换并删除 `回执/P-21x/<节>-学习节运行卡.md` 即可回到 `状态/P-21x.json` 的 `updatedAt=2026-12-29` / E01、E04或E05=`待启动` 基线（真实基线的组合哈希见上）。
