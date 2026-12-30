# HANDOFF · 六科落卡派工包隔离干跑（2026-12-30 本轮补记）

> 本文件为 `six-subject-dispatch-dryrun-20261230/` 干跑目录交接单。本轮按任务边界只写本子目录，未改写上级 `复核-P210六科首棒-20261230/HANDOFF.md` 或派工包内 `HANDOFF.md`；如需并入上级交接单，请由有写权的总装/后续轮次合并。

## 1. 本轮完成

- 在 `%TEMP%` 隔离副本逐科干跑六科落卡派工包（六张正式 v1.0 卡 + 每科 4 块 state-patches），**PASS 6/6**：
  - `dryrun-apply-six-subject-dispatch.mjs`：只读真实状态/回执/派工包 → 复制到 `%TEMP%` → 应用 4 块补丁并断言 → 临时落卡 SHA 校验 → 校验无额外变化 → 前后执行 `check-dispatch-pack.mjs` → 真实文件哈希零变化 → 清理临时目录 → 写 `dryrun-result.json`。
  - `dryrun-result.json`：六科 before/after 关键字段、24 块 applied=true、临时卡 SHA-256、真实文件未变布尔、总体 verdict=PASS。
  - `DRY-RUN.md`：目标、边界、方法、六科矩阵、实跑命令与结果、未做之事、回滚点。
- 验证结果：`node dryrun-apply-six-subject-dispatch.mjs` 退出码 **0**，`PASS 六科 6/6`；24/24 块 OLD 唯一命中，应用后 NEW 命中、JSON 合法、`updatedAt=2026-12-30`、E01 与 E04/E05=进行中、`nextAction` 指向本卡回执并含“P-210 验收”；隔离副本 18→24 文件（只加 6 卡、只改 6 state、0 删除）。
- 现有检查干跑前后各跑一次均 `check-dispatch-pack: PASS 六科派工包 6/6`，且均显示“尚未落盘 6｜已落盘同文 0｜冲突 0”“状态补丁 待应用 24 / 已应用 0 / 冲突 0”——正式落盘仍 **0/6**。
- 真实文件前后哈希零变化：六科状态组合哈希 `5245596b…a97a39`、六科回执目录组合树哈希 `01d58a46…abf54a93`、派工包输入目录树哈希 `e6814913…c520311`，三者 before=after。临时目录 `D:\Temp\p200-six-subject-dryrun-k229qV` 已清理且无残留。

## 2. 边界与未做

- 只写 `six-subject-dispatch-dryrun-20261230/` + `%TEMP%` 临时目录（已删）；未改真实 `状态/P-211`—`P-216`、`回执/P-211`—`P-216`、P-210、content、应用、P-209 冻结文件。
- 干跑不等于正式落盘：正式落卡仍需六科窗口按 `DISPATCH.md`/`window-prompts` 自己执行，并交 P-210 验收。
- 未执行 P-210 验收、未填回执模板、未在真实目录重跑 `check-p210-reconcile.mjs`。

## 3. 问题发现

- 补丁/路径/旧值问题：**无**（24/24 OLD 唯一命中；6/6 路径一致；真实目标 0/6 未落盘、无冲突）。
- 实现注意点：六科真实状态 JSON 均为 **CRLF** 行尾；各科窗口做多行 OLD 块替换时按实际文本整块替换并保留原行尾（干跑已按 LF 匹配 + 恢复 CRLF 验证通过）。P-212/P-214/P-215/P-216 的 `E04` 补丁后仍为待启动属设计（其缺口项是 E05），不是漏改。

## 4. 续跑提示

- 六科窗口可按 `six-subject-dispatch-20261230/DISPATCH.md` 第 3 节执行正式落卡；执行后各科窗口跑 `check-dispatch-pack.mjs --only=<节>` 与验后回读，写本棒回执交 P-210。
- 如需复验干跑：在本目录执行 `node dryrun-apply-six-subject-dispatch.mjs`（只读真实文件，自动清理临时目录；调试可加 `--keep-temp`）。
- 下一棒若需把本干跑结论并入上级交接单/回执，可引用本目录 `DRY-RUN.md` 与 `dryrun-result.json`（只需读，不需重跑）。
