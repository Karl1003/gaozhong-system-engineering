# 六科采纳包隔离演练报告（adoption-pack dry-run）

- 日期：2026-12-30｜执行：P-200 主对话｜性质：**隔离副本演练，不改正式项目体系**
- 脚本：`回执/P-200/adoption-pack-dryrun-20261230/run-dryrun.mjs`（可重跑，每次重建 `tree/` 隔离副本）
- 结果：`dryrun-result.json`
- 结论：采用**方案 B（全 43 块补丁）**在隔离副本一次性应用成功；**14 项检查全部 PASS；正式文件 0 改动；六科正式运行卡仍 0 份**。总装一旦放行，可按 `adoption-pack/apply-runbook.md` 直接落盘。

## 演练内容

1. 从正式项目体系复制 9 个目标文件 + `回执/P-205/unitId-targetId-map.v1.1.json` + `回执/P-209/六科九面样板数据-v0.1.json` 到 `tree/` 隔离目录。
2. 按 43 块补丁顺序应用：**37 块 replace + 6 块 create**，目标 9 个；每块 OLD 均唯一命中。
3. 在隔离副本上运行正式校验脚本（不带正式写权）。

## 检查结果（全部 PASS）

- `dryrun check-p210-reconcile`：PASS 六节 links=52（可用21/待修17/待接1/无配套13），九面 54（有据52/缺口2）。
- 六科运行卡校验（隔离副本 `回执/P-21x/<节>-学习节运行卡.md`）：
  - SX-4-4 PASS｜links 5（2/2/1/0）
  - WL-3-4 PASS｜links 10（3/4/0/3）
  - YW-1-1 PASS｜links 4（1/0/0/3）
  - YY-0-2 PASS｜links 4（0/0/0/4）
  - HX-1-2 PASS｜links 16（9/6/0/1）
  - SW-1-2 PASS｜links 13（6/5/0/2）
- 六科状态回写：`P-211/P-212/P-213/P-214/P-215/P-216` 的 `updatedAt=2026-12-30`，对应 `E01 + E04/E05` 两块均为 `进行中`，其余 workItems 未动。
- `状态/P-210.json`：`updatedAt=2026-12-30`，`nextAction` 含 `links=52 可用21`。
- 正式文件哈希前后比对：**0 个变化**；六科正式 `回执/P-21x/` 下**未生成**运行卡。

## 执行注意（重要）

采纳包共 43 块中，`P-210-reconcile-alignment.draft.md` §A 的 3 块只是「方案 B 就地改旧 check 脚本」的替代路径：

- **用方案 B（本次演练）**：应用全部 43 块（34 replace + 6 create + §A 3 块 = 37 replace + 6 create）。
- **用方案 A（推荐，整文件替换 `check-p210-reconcile.mjs`）**：应**跳过 §A 的 3 块**，实际落 40 块（34 replace + 6 create），否则整文件被草案覆盖后 §A 的 OLD 可能不再命中。执行前先重跑 `check-adoption-pack.mjs` 确认。

## 边界

- 本轮只写 `回执/P-200/adoption-pack-dryrun-20261230/` 与 `回执/P-200/` 回执/校验文件；未写 `回执/P-210/`、`回执/P-21x/`、`状态/P-210/21x.json` 正式件，未碰 `content/`、P-209 `v2-split/`、`应用/`。
- 演练只证明补丁可应用且校验可过，不等于已落盘；落盘仍需总装解除停写令/明确授权。