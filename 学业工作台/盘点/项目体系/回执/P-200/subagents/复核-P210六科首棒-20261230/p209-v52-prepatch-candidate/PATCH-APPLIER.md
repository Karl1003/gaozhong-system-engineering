# P-209 v5.2 正式 content 兼容补丁 · 自动应用器说明（PATCH-APPLIER）

> **性质**：P-200 备选工具与隔离自测；只在 `p209-v52-prepatch-candidate/` 写草案，不改官方外援回件、正式 `回执/P-209/prototype/v2-split/`、content、应用或任何状态/回执。不是正式落盘，不替代方案 A 的外援重交/总装批准。

## 1. 产物

| 文件 | 作用 |
| --- | --- |
| `apply-p209-v52-content-patch.mjs` | 可重复、幂等、失败可回滚的补丁应用器：把输入回件复制到 staging（绝不原地改输入），校验/应用 `check-preview-v2.mjs` 两处 exact old/new，重打 46 文件纯工程 zip，调用 `verify-p209-v52-return.mjs` 用旧 content 与正式 content 分别跑 build/check，输出 JSON 报告。 |
| `selftest-apply-p209-v52-patch.mjs` | 隔离自测：官方回件→新输出（应用补丁）→同输出复跑（幂等跳过）→已存候选回件输入（幂等跳过）→坏锚点失败回滚；核对官方/候选/正式 v2-split 哈希不变、临时目录清理。 |
| `selftest-report.json` | 本次自测机读结果（19/19 检查通过，verdict PASS，exit 0）。 |
| `PATCH-APPLIER.md` | 本说明。 |
| `HANDOFF.md` | 已追加本轮补记。 |

原有 `回件/`、`build-candidate.mjs`、`build-manifest.json`、`acceptance.json`、`CANDIDATE.md` 保持未动。

## 2. 命令与退出码

### 2.1 应用补丁（官方回件只读输入，输出到显式目录）

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\apply-p209-v52-content-patch.mjs" `
  --input="E:\高中系统工程\项目空间\00-总装\外援任务\20261230-第二批\KimiK3.1Pro-P209-v5.2\回件" `
  --out="<输出目录，建议空目录或本工具上一次的成功输出目录>" `
  --report="<报告 JSON 路径；默认 <out>.patch-report.json>"
```

- 默认 `--input` 即官方回件路径；`--out` 省略时输出到 `%TEMP%\p209-v52-apply-*\回件`（不自动删除，报告路径会打印）。
- 同一 `--out` 复跑：读边车 `<out>.p209-v52-apply-state.json` 确认来自同一输入聚合，复制已打补丁输出到 staging，锚点检测为 `NEW` 唯一命中 → **`skipped-already-patched`**，不重复替换；重新校验/重打 zip/verify 后事务替换。
- `--force`：忽略已有边车，强制从 `--input` 重新构建（仍先写 staging，失败不动原 `--out`）。
- 退出码：`0` = PASS；`1` = FAIL（报告含错误与回滚信息）。

### 2.2 自测

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\selftest-apply-p209-v52-patch.mjs"
```

### 2.3 应用器流程

1. **锁定只读输入**：计算输入回件 123 文件聚合；拒绝 `--out`/`--report` 位于输入内或等于输入，绝不原地改官方回件。
2. **事务 staging**：`--out` 不存在→复制 `--input`；`--out` 已存在→校验边车输入聚合一致后复制 `--out` 到 staging（`--force` 时从 `--input`）；手动递归复制并保留 mtime，不使用 `fs.cpSync`。
3. **两处 exact 补丁 + 幂等判断**：
   - `OLD` 两处各唯一命中 → 替换为 `NEW`，`action=applied`；
   - `OLD` 0 命中且 `NEW` 两处各唯一命中 → 跳过，`action=skipped-already-patched`；
   - 其他组合（0/混合/重复）→ 立即失败，不动 `--out`。
   - 补丁后强制 `check-preview-v2.mjs` SHA-256 = `bc176f8d73b3b3845e88dc7b2fb72c4c771a094a0fcefbba29f9ee9284d8482e`；v2-split 46 文件聚合 = `1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962`。
4. **重打 46 文件纯工程 zip**：读取输入 zip 的条目名/顺序（根即 v2-split 内容，反斜杠路径），排除 `node_modules`/`__MACOSX`/`.git`/`.svn`/`.DS_Store`/`Thumbs.db`/`*.tmp`/`*.temp`/`*.bak`/`*.swp`/`*~`；断言过滤后 46 条且 v2-split 纯工程文件同为 46 条；按 `build-candidate.mjs` 同规则（deflate level 9、local+central+EOCD）写 zip，并逐条解压核对 CRC/长度/SHA-256 与 v2-split 46/46 一致。
   - 为消除“补丁写入时间变化导致 zip 字节每次不同”的不稳定，补丁/幂等后将 `check-preview-v2.mjs` 的 mtime 归一为 `2026-12-30T10:02:27.238Z`（与已存候选回件该文件时间一致）。这样旧 content/正式 content 无关的 zip 条目时间稳定，官方回件与已存候选回件两种输入都重打出与既有候选**完全相同**的 zip SHA-256 `81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6`。
5. **隔离验收**：调用官方 `回执/P-200/verify-p209-v52-return.mjs --return=<staging> --out=<temp acceptance>`；该脚本在临时副本分别用回件自带旧 content 与正式 `content` 跑 build/check。应用器断言：verify verdict=PASS、exit 0、reasons=0；两套 build/check 均 exit 0；记录完整 verify 摘要、featureEvidence、qrV52、skillSync 等。
   - **Edge 无头抖动**：`verify` 首跑若失败，应用器最多重试 1 次，报告 `verify.attempts[]` 完整保留每次 exit/verdict/reasons/tail 与 `firstAttemptFailed`；两次均失败才 FAIL，不隐藏首跑失败。最终自测 Run2 真实遇到 1 次（首跑 check exit `4294967295`、bundled/current 各 43/1，重跑 44/0 PASS），报告保留两次 attempts；Run1/Run3 均首次通过。另有开发过程中 1 次瞬时 staging `scandir ENOENT`（重跑即 PASS，未能稳定复现）；若复跑再遇，应按 FAIL 停止并保留报告排查。
6. **提交与回滚**：全部检查（包括输入哈希前后不变）通过后才把 staging 换入 `--out`（已有 `--out` 先重命名为 backup，换入失败立即恢复 backup，成功再删 backup）；任何失败只清理 staging，既有 `--out` 保持原样。状态边车与报告写为 `<out>.p209-v52-apply-state.json` / `<out>.patch-report.json`（不在回件目录内，避免污染 123 文件结构）。

## 3. 隔离自测实跑结论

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

自测覆盖：

| 用例 | 结果 |
| --- | --- |
| Run1：官方回件（123 文件 `fbc80f6c…bc2c`）→新 `--out` | exit 0 / PASS；`patch=applied`；输出回件聚合 `83f00567…6f668`（123 文件）、v2-split `1f4d6ffc…70962`（46 文件）、check `bc176f8d…8482e`、zip `81fe24eb…27bb6`（1,289,578 B / 46 条目 / 逐条与 v2-split 一致）；verify PASS、reasons 0、旧/正式 content 两套 build/check 均 exit 0 |
| Run2：同一 `--out` 复跑 official 输入 | exit 0 / PASS；`patch=skipped-already-patched`、`changedByThisRun=false`、补丁前后 SHA 相同；输出聚合/zip SHA 与 Run1 完全一致；verify **第 1 次边缘抖动失败（Edge/Chromium `4294967295 !== 0`，bundled/current check 各 43 通过/1 失败），第 2 次 PASS**，`verifyAttempts=2` 如实记录 |
| Run3：已存候选回件输入（123 文件 `83f00567…6f668`）→新 `--out` | exit 0 / PASS；`patch=skipped-already-patched`；输出聚合/zip 与既定候选完全一致；verify PASS；候选输入哈希未变 |
| 坏锚点回滚：复制官方回件后破坏补丁一 oldBlock（`7934 切片`→`7935 切片`），对已有 `--out` 加 `--force` 运行 | exit 1 / FAIL（`补丁锚点状态异常 oldBlock=0, oldRepl=1`）；既有 `--out` 前后哈希不变（`83f00567…6f668`）；staging 清理 0 残留；坏输入哈希未变 |
| 边界 | 官方回件、已存候选回件、正式 v2-split（45 文件 `b90c97c9…0a31`）前后哈希均零变化；`selftest-work/` 已删除；`%TEMP%` 的 `p209-v52-verify-*`/`p209-v52-apply-*` 前后均 0 残留 |

## 4. 与现有方案 A 说明的关系

- `回执/P-200/proposals/20261230-P209-v5.2外援补丁回传说明（方案A）.md` 是**手工说明**：给出两处 old/new、补丁后 check SHA、外援重跑 build/check、干净重建 46 文件 zip、重交官方回件等步骤。
- 本应用器把方案 A 的步骤 1—4 变为**可执行、可重复、幂等、失败可回滚**的脚本，并自动调用官方 verify 复跑旧/正式 content；输出与现有候选包完全同哈希（`83f00567…6f668` / zip `81fe24eb…27bb6`），可作为方案 A 的参考实现或外援/总装本地演练工具。
- **不替代方案 A 的正式路径**：应用器只写 staging/`--out` 与报告，不改官方回件、不重写 `交付说明.md`、不冒充外援重交；正式采用仍需外援按方案 A 重交并由总装验收，或总装明确批准采用 P-200 候选并记录来源与哈希。

## 5. 回滚点

| 对象 | 基线哈希 | 本轮结果 |
| --- | --- | --- |
| 官方外援回件目录（123 文件 / 35,531,560 B） | `fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c` | 前后未变 |
| 已存候选 `回件/`（123 文件 / 35,529,530 B） | `83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668` | 前后未变 |
| 正式 `回执/P-209/prototype/v2-split/`（45 文件 / 12,568,114 B） | `b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31` | 前后未变；verify `formalBefore/After.matchesBaseline=true` |
| 应用器输出 | 无原地写入；每次在 `<out>.staging-*` 生成，失败清理/恢复；换入前保留 `<out>.backup-*` 直到成功 | 失败自测确认既有 `--out` 哈希不变、staging 0 残留 |

- 回滚 `--out`：删除 `<out>`、`<out>.p209-v52-apply-state.json`、`<out>.patch-report.json` 即可；若用 `--force` 成功替换了旧输出，旧输出已由 backup 清理，不回滚到旧内容（重新运行 `--input` 可重建）。
- 回滚本目录：全部新产物仅落在 `p209-v52-prepatch-candidate/`；删除新增脚本/报告不影响官方回件与正式基线。

## 6. 遗留点

1. **方案 A 仍待决策**：外援是否按方案 A 重交，或总装是否批准采用候选；本轮不改官方回件与 `交付说明.md`。
2. **不是正式落盘**：应用器只处理回件副本并做隔离验收；正式 `v2-split`/content/应用/状态回执未改。
3. **Edge 抖动**：verify 内置无头浏览器偶发抖动；应用器已做最多 1 次重试并保留首跑失败记录（最终自测 Run2 实际触发并重试通过，`verify.attempts` 两条均在 `selftest-report.json`）。若后续复跑两次均失败，应按 FAIL 处理而不是继续重试。
4. **zip mtime 归一**：为保证 zip 字节可复现，补丁文件 mtime 固定为 `2026-12-30T10:02:27.238Z`；文件内容哈希不受影响，zip 条目内容 46/46 与 v2-split 一致。
