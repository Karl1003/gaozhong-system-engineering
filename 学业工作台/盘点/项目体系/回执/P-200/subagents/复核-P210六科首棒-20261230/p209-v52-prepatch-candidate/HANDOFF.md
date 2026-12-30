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

---

## 4. 2026-12-30 晚间续做：补丁自动应用器 + 隔离自测（新增）

- **状态**：**已完成**（PASS，exit 0，自测 19/19 检查通过）。只在 `p209-v52-prepatch-candidate/` 写草案；未改官方回件、既有候选 `回件/`、正式 `v2-split/`、content/应用/状态回执。
- **新增产物**：
  - `apply-p209-v52-content-patch.mjs`：可重复/幂等/失败可回滚的补丁应用器（只读输入→staging→两处 exact old/new 或幂等跳过→重打 46 文件纯工程 zip→官方 verify 旧/正式 content 两套 build/check→JSON 报告→事务换入 `--out`）。
  - `selftest-apply-p209-v52-patch.mjs`：隔离自测（官方回件应用、同输出复跑幂等、已存候选输入幂等、坏锚点失败回滚、输入/正式基线与临时目录核对）。
  - `selftest-report.json`：自测机读结果（19/19 PASS）。
  - `PATCH-APPLIER.md`：命令、退出码、流程、实际输出、与方案 A 说明关系、回滚点、遗留点。

### 4.1 实跑命令与输出

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\selftest-apply-p209-v52-patch.mjs"
```

```text
p209-v52-patch-apply-selftest: PASS
 officialHash=fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c unchanged=true
 run1=PASS action=applied output=83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668 zip=81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6 verifyAttempts=1
 run2=PASS action=skipped-already-patched output=83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668 zip=81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6 verifyAttempts=2
 run3=PASS action=skipped-already-patched output=83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668 zip=81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6 verifyAttempts=1
 rollback=1 outputUnchanged=true stagingLeftovers=0
 tempCleaned=true verifyTempDelta=0 applyTempDelta=0
 checks=19/19
 exit=0
```

### 4.2 关键哈希与结论

- 官方回件输入（123 文件）：`fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c`，自测前后未变。
- 已存候选 `回件/`（123 文件）：`83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668`，自测前后未变。
- 正式 `回执/P-209/prototype/v2-split/`（45 文件）：`b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31`，自测前后未变；verify baseline=true。
- 应用器输出（官方或候选输入均同）：回件聚合 `83f00567…6f668`；v2-split 46 文件 `1f4d6ffc…70962`；check `bc176f8d…8482e`；zip `81fe24eb…27bb6`（1,289,578 B / 46 条目 / 逐条与 v2-split 一致）。zip 字节稳定：仅将补丁文件 mtime 归一为 `2026-12-30T10:02:27.238Z`，保证多次新建输出仍得同一 zip 哈希。
- 幂等：Run2 同一 `--out` 复跑，`skipped-already-patched`、`changedByThisRun=false`，输出聚合与 zip 哈希同 Run1，verify PASS。
- 回滚：坏锚点副本 + `--force` 写已有 `--out` → exit 1/FAIL，既有 `--out` 哈希不变、staging 0 残留、坏输入哈希不变。
- Edge 抖动：最终自测 Run2 实际遇到 1 次（verify 第 1 次 check exit `4294967295`、bundled/current 各 43 通过/1 失败；重试第 2 次 PASS），应用器保留两次 attempts 并如实记录；Run1/Run3 首次通过。另开发中偶遇 1 次瞬时 staging `scandir ENOENT`，重跑即 PASS、未稳定复现；如复跑再遇应按 FAIL 记录并排查。
- 关系方案 A：`apply-p209-v52-content-patch.mjs` 把 `20261230-P209-v5.2外援补丁回传说明（方案A）.md` 的步骤 1—4 自动化，不替代方案 A 正式重交/总装批准，不改官方回件与 `交付说明.md`。

### 4.3 遗留 / 下一步

- 方案 A 仍待外援重交或总装批准；本轮不自动进入正式验收、不改正式 `v2-split`/content/应用/状态回执。
- 若主对话复核：复跑 `selftest-apply-p209-v52-patch.mjs`，核对 `selftest-report.json` 的 `verdict=PASS`、19/19、`official/candidate/formalV2` 前后哈希一致、`tempCleanup.workDirCleaned=true` 且 verify/apply 临时残留 delta=0；并确认 `回件/`、`acceptance.json`、`build-manifest.json` 未被本轮改动。

