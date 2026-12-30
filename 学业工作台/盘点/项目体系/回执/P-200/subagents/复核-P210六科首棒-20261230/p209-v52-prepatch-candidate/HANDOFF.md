# HANDOFF · P-209 v5.2 正式 content 兼容补丁候选回件包

- 状态：**已完成**（2026-12-30）
- 输出目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\`
- 性质：**P-200 备选候选，不是外援官方回件，不直接覆盖/骗过官方回件验收**。

## 1. 产物清单

- `回件/`：官方外援回件的完整递归副本（123 文件），并在副本的 `工作区\P209-原型与校验包\工作台\盘点\项目体系\回执\P-209\prototype\v2-split\check-preview-v2.mjs` 应用与 `simulate-p209-v52-patched-return.mjs` 相同的两处补丁；副本 `P209-v5.2-拆分工程.zip` 由补丁后 v2-split 的 46 文件重打。
- `CANDIDATE.md`：候选声明、哈希、补丁、zip、verify 结论、复用建议、回滚点。
- `acceptance.json`：`verify-p209-v52-return.mjs` 对候选回件的原始验收输出。
- `build-manifest.json`：候选构建清单（补丁前后 check 哈希、候选 v2-split 聚合、zip 逐条校验、原回件哈希等）。
- `build-candidate.mjs`：可复现的构建脚本（手动递归复制，未用 `fs.cpSync`；同一两处补丁；按官方 zip 条目名/顺序重打 zip 并逐条断言）。
- `HANDOFF.md`：本文件。

## 2. 关键结果

- 候选补丁后 `check-preview-v2.mjs` SHA-256：`bc176f8d73b3b3845e88dc7b2fb72c4c771a094a0fcefbba29f9ee9284d8482e`（与前序模拟一致）。
- 候选 v2-split：46 文件 / 12,978,360 B / 聚合 `1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962`；相对官方回件 v2-split 仅 `check-preview-v2.mjs` 改变（added 0/removed 0）。
- 候选 zip：1,289,578 B / SHA-256 `81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6`；46 条目、原始路径与顺序同官方 zip、逐条内容与候选 v2-split 46/46 一致（`zipMatch=true`）。
- `verify-p209-v52-return.mjs`：**PASS，exit 0，reasons 0（首次即 PASS）**；`formalBefore/After` 均 `b90c97c9…0a31` baseline=true；bundled 与 currentContent 两套 build/check 均 exit 0（各 47/47 checks，44 项 PASS）；featureEvidence 12/12；qrV52 v12/264/561/0/20；skill 4/4；`delivery` zip/note/qr=1/1/1。
- 官方外援回件生成前后聚合 `fbc80f6c…bc2c` 不变、官方 zip `b34e6057…ef4a` 不变；正式 `v2-split` 聚合 `b90c97c9…0a31` 不变；content/应用未改。

## 3. 未完成 / 下一步

- **未改**官方外援回件、正式 `回执/P-209/prototype/v2-split/`、content、应用；本候选不自动进入正式验收，需总装/外援决定复用路径。
- 下一步二选一：
  1. 外援照候选同两处补丁修改其回件 `check-preview-v2.mjs`、重建并重打 zip、更新交付说明后重新提交，再由总装用 `verify-p209-v52-return.mjs` 验收新回件；
  2. 总装明确批准采用本候选作为验收对象（记录候选来源与 zip sha），但不得覆盖官方回件或冒充官方回件。
- 候选 `回件/交付说明.md` 仍为官方原文副本，未伪造/改写；如外援重交应同步更新其交付说明中的补丁说明与 zip 哈希。
- 如需重跑/复建：在本目录执行 `node build-candidate.mjs`（会重建 `回件/` 与 zip，覆盖本目录 `回件` 副本）后再执行 `verify-p209-v52-return.mjs --return=<本目录>\回件 --out=<本目录>\acceptance.json`。
