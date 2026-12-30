# P-209 v5.2 正式 content 兼容补丁候选回件包 · CANDIDATE

> **性质声明：P-200 备选候选，不是外援官方回件，不直接覆盖/骗过官方回件验收。**
> 本目录是在 P-200 写权内，按 `回执/P-200/simulate-p209-v52-patched-return.mjs` 的同一两处补丁，对官方回件的**完整副本**打补丁并重打 zip 的候选包；官方外援回件、正式 `回执/P-209/prototype/v2-split/`、content、应用均未改动（见回滚点哈希）。

- 生成日期：2026-12-30
- 候选根：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\`
- 候选回件目录（verify `--return`）：`...\p209-v52-prepatch-candidate\回件\`

## 1. 来源与未动证明

| 对象 | 生成前 | 生成/验收后 | 结论 |
| --- | --- | --- | --- |
| 官方回件目录（123 文件 / 35,531,560 B，聚合哈希） | `fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c` | `fbc80f6c60e97c3f9d86337f30888da595bbf63ec956ad0005282e4013d6bc2c` | 未变 |
| 官方回件 `P209-v5.2-拆分工程.zip`（1,291,831 B，SHA-256） | `b34e6057a0903f072108dc2099c2a9f818530a7412d1814e1ee612da1f27ef4a` | 同左 | 未变 |
| 正式 `回执/P-209/prototype/v2-split/`（45 文件 / 12,568,114 B，聚合哈希） | `b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31` | `b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31` | 未变，且验收 JSON `formalBefore.matchesBaseline=true` |

- 补丁来源：`回执/P-200/simulate-p209-v52-patched-return.mjs` 中 `oldBlock/newBlock`（源统计 7934/1802 的 meta 动态化）与 `oldRepl/newRepl`（原卡待修串允许命中已修串）两处，**仅改 `check-preview-v2.mjs` 一个文件，未改其他代码**。
- 候选内 `回件/交付说明.md` 是官方回件逐字节副本（未改写、未伪造官方说明）；候选说明以本 `CANDIDATE.md` 为准。

## 2. 补丁与候选 v2-split

| 项 | 值 |
| --- | --- |
| 补丁文件 | `回件/工作区/P209-原型与校验包/工作台/盘点/项目体系/回执/P-209/prototype/v2-split/check-preview-v2.mjs` |
| 补丁前 SHA-256 | `30e7ca5bc08844eaaa491ea8b359d0b4bb6bf7611d80fd54c419dc8716d938bd` |
| 补丁后 SHA-256 | `bc176f8d73b3b3845e88dc7b2fb72c4c771a094a0fcefbba29f9ee9284d8482e`（与前序模拟验收记录的 `patchedCheckSha256` 完全一致） |
| 补丁锚点命中 | `oldBlock=1`、`oldRepl=1`（均唯一命中；替换后两处新块生效） |
| 候选 v2-split 聚合哈希 | `1f4d6ffca062c7f71fc1cc1cca41893b57338e39a2362b0d13fc912f19f70962`（46 文件 / 12,978,360 B；与前序模拟记录的 `returnV2.aggregate` 一致） |
| 候选 v2-split 相对官方回件 v2-split | `changed=["check-preview-v2.mjs"]`、`added=0`、`removed=0`（只改这一个文件） |

## 3. 候选 zip（重打）

- 候选 `回件/P209-v5.2-拆分工程.zip` 是从**候选 v2-split 的 46 个文件**重打：zip 条目 46 条、根即 `v2-split/` 内容、无目录条目；**条目原始路径（反斜杠）与条目顺序均与官方 zip 一致**；逐条解压 CRC/长度通过且内容 SHA-256 与候选 v2-split 对应文件 46/46 一致（`zipMatch=true`）。
- zip 大小：**1,289,578 B**
- zip SHA-256：**`81fe24eb348e57fb05b9c1e85beb8002e571224f9b1dd67ea188b28465e27bb6`**
- 候选回件目录聚合哈希（打补丁+重打 zip 后，123 文件 / 35,529,530 B）：`83f005676432d056848678de5a8274160ef1770cd1c15c20fbca261a2256f668`。

## 4. verify 实跑命令与结论

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\verify-p209-v52-return.mjs" `
  --return="E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\回件" `
  --out="E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\p209-v52-prepatch-candidate\acceptance.json"
```

- 首次运行即 **verdict=PASS，exit=0，reasons=0**（无 Edge 抖动重跑）。
- `acceptance.json` 关键结果：
  - `formalBefore`/`formalAfter` 均为 `b90c97c9…0a31`（45 文件），`matchesBaseline=true`。
  - `delivery`: zip=1, note=1, qrV52=1。
  - `returnV2`: 46 文件 / 12,978,360 B / 聚合 `1f4d6ffc…0962`；`diffVsFormal`: changed=25, added=`["quality-review-v52.json"]`, removed=0。
  - `runs.bundled`: build exit 0（checks 47/47 全 true，sha256 `f8547d7c…c684`），check exit 0（44 项 PASS）。
  - `runs.currentContent`: 叠加当前正式 content 后 build exit 0（checks 47/47 全 true，sha256 `c72caff9…0ebd`），check exit 0（44 项 PASS）。
  - `featureEvidence`: 12/12 true（A/B/C/D 全部证据达标）。
  - `qualityReviewV52`: v12、factChecked 264、structuralOnly 561、defects 0、twelfthBatch 20、v48 仍在；`skillSync`: 4/4 提及 v5.2；`generatedQrV52=true`。
- 结论：**正式 content 兼容补丁后的候选回件通过隔离验收**。

> 说明：`verify-p209-v52-return.mjs` 只检查回件内 zip 存在（`delivery.zip=1`），不校验 zip 与目录；候选 zip 的逐条一致性由 `build-candidate.mjs` 另行断言（`build-manifest.json` 的 `candidateZip.zipMatch=true`）。

## 5. 如何被外援/总装复用（建议路径，二者其一，不得直接冒充）

1. **建议首选——外援照此补丁重交**：外援在自己的回件环境对官方回件 `check-preview-v2.mjs` 应用本候选相同的两处补丁（`oldBlock/newBlock`、`oldRepl/newRepl`），重跑 build/check 与干净重建，重打 `P209-v5.2-拆分工程.zip`，更新交付说明并重新提交；总装再用 `verify-p209-v52-return.mjs` 对**外援新回件**验收到 PASS。
2. **备选——总装批准后采用候选**：若总装明确批准采用 P-200 候选副本，应在验收记录中注明来源是 `p209-v52-prepatch-candidate`（不是外援原回件）、记录候选 zip sha `81fe24eb…27bb6` 与 acceptance.json 哈希，并将候选 `回件/` 作为新的验收对象；不能把本候选伪装成外援原回件或覆盖官方回件目录。

## 6. 回滚点

- 官方回件：生成前后聚合 `fbc80f6c…bc2c` 不变、zip `b34e6057…ef4a` 不变。
- 正式 `回执/P-209/prototype/v2-split/`：前后聚合 `b90c97c9…0a31` 不变（45 文件，基线匹配）。
- 本候选全部产物只落在 `p209-v52-prepatch-candidate/`；回滚=直接删除本目录，不影响任何官方文件、正式基线与 content/应用。
- 本目录自持证据：`build-candidate.mjs`（可重建副本/补丁/zip）、`build-manifest.json`（构建前后哈希与 zip 校验）、`acceptance.json`（verify 原始输出）。
