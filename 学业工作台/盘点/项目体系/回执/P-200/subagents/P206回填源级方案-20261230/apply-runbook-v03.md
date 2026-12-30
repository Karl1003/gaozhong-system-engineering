# apply-runbook-v03 · P-206 回填 29 条源级修复落地手册（解冻后执行）

> 冻结期内**未执行**任何写入。本手册所有写入步均需先得到解冻授权；执行前先在只读状态跑通：
> `node verify-plan.mjs` → PASS 15/15；`node verify-v03.mjs` → PASS 19/19；`node apply-source-edits.mjs` → DRY-RUN PASS。
> 脚本所在目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230`

约定变量（PowerShell 7）：

```powershell
$WS  = 'E:\高中系统工程\学业工作台'
$PROJ = "$WS\盘点\项目体系"
$RUN = "$PROJ\回执\P-200\subagents\P206回填源级方案-20261230"
$P206 = "$PROJ\回执\P-206"
$BK  = "$PROJ\回执\P-200\backups\20261230_P206_v03"
```

## 0. 执行前预检（只读）

```powershell
Set-Location $RUN
node verify-plan.mjs          # 期望 PASS（15/15）
node verify-v03.mjs           # 期望 PASS（19/19）
node apply-source-edits.mjs   # 期望 DRY-RUN PASS files=10 edits=20
node "$P206\check-exam-structured.mjs"  # 现状基线 60/60（可先确认未被扰动）
```

确认当前无意外改动：`apply-source-edits.mjs` 会自动校验 10 个板源文件的 `preSha256`，不一致即拒绝写入。

## 1. 备份 / 回滚点（先做）

```powershell
New-Item -ItemType Directory -Force -Path "$BK\boards","$BK\p206","$BK\exam-structured" | Out-Null
$boardFiles = @('HX-B01.json','HX-B02.json','SW-B01.json','SX-B04.json','WL-B01.json','WL-B02.json','WL-B03.json','WL-B04.json','WL-B06.json')
foreach ($f in $boardFiles) { Copy-Item -LiteralPath "$WS\content\knowledge\boards\$f" -Destination "$BK\boards\$f" }
Copy-Item -LiteralPath "$WS\content\knowledge\unassigned.json" -Destination "$BK\unassigned.json"
Copy-Item -LiteralPath "$P206\pipeline-v0.2.mjs","$P206\build-exam-structured.mjs","$P206\check-exam-structured.mjs" -Destination "$BK\p206"
Copy-Item -Path "$WS\content\knowledge\exam-structured\*" -Destination "$BK\exam-structured"
```

> 回滚点：`$BK` 保存了改动前 10 个板源文件、`unassigned.json`、P-206 三个脚本（pipeline/build/check）与整个 `exam-structured/` 目录。任一步失败按第 6 节恢复。

## 2. 应用板源补丁（20 处 / 10 文件）

```powershell
Set-Location $RUN
node apply-source-edits.mjs --write
```

预期输出 10 行 `WROTE ... edits=N post=...`，末行 `apply-source-edits: WROTE files=10 edits=20`。脚本会：
- 校验每个文件 `preSha256` 与 patch 一致；
- 按 JSON pointer 定位 `/cards/{i}/gsrc/gaokao` 或 `/cards/{i}/disp_name`，确认 `old` 单次命中后替换为 `new`；
- 按原文件 2 空格 + 末尾换行格式写回，并断言 `postSha256` 与 `source-edits.patch.json` 一致。

（对应计划 `plan.json → sourceEdits`：14 处 `常见易错是` 条目间 `、→；`、2 处错引号修正、4 处 `unassigned.json` `disp_name` 补全。）

## 3. 安装 v0.3 pipeline（官方文件只新增，不改 v0.2 本体）

```powershell
Copy-Item -LiteralPath "$RUN\pipeline-v0.3.draft.mjs" -Destination "$P206\pipeline-v0.3.mjs"
```

1. 修改 `$P206\build-exam-structured.mjs` 第 8 行导入：
   - old：`import * as pipeline from './pipeline-v0.2.mjs';`
   - new：`import * as pipeline from './pipeline-v0.3.mjs';`
2. 修改 `$P206\check-exam-structured.mjs` 第 9 行导入：
   - old：`import * as pipeline from './pipeline-v0.2.mjs';`
   - new：`import * as pipeline from './pipeline-v0.3.mjs';`
3. （可选、建议）在官方 `$P206\pipeline-v0.3.mjs` 中把 `export const EXTRACTOR_VERSION = 'v0.3-draft';` 改为 `'v0.3'`（仅追溯用，不影响 60 项断言）；并把 `build-exam-structured.mjs` 的 `generatedBy` 文案 `（+ pipeline-v0.2.mjs）` 改为 `（+ pipeline-v0.3.mjs）`。
4. `pipeline-v0.2.mjs` 保留不动，作为回滚参照。

> `pipeline-v0.3.mjs` 内含 R1（`splitTopV02` 增加 `['[', ']']` 配平）、R2（`常见易错是` dunhao 模式含 `；` 时优先按 `；` 切）、R3（`STEP_PROTECT_ANCHORS` 2 条源锚定步骤保护）、R4（`EXAMPLE_REVISIONS` 10 条源锚定 examples 修订）；任一 R3/R4 锚点缺失会抛 `R3/R4 anchor missing`，不会静默跳过。

## 4. 改 check-exam-structured 两处字面基线

文件：`$P206\check-exam-structured.mjs`

| 位置 | old | new | 说明 |
|---|---|---|---|
| 第 105 行 | `meta.stats.stepsSingle === 98` | `meta.stats.stepsSingle === 99` | 0594 steps 2→1 合并后单步数 +1 |
| 第 105 行文案（可选） | `缺失统计匹配基线 13/98/0/0/192` | `缺失统计匹配基线 13/99/0/0/192` | 仅展示 |
| 第 203 行 | `textBlockTotal === 40343` | `textBlockTotal === 40293` | 29 条修复后 E04 渲染文本块 -50 |
| 第 203 行文案（可选） | `E04 渲染文本块总数 40343` | `E04 渲染文本块总数 40293` | 仅展示 |
| 第 139 行文案（可选） | `gaokaoOnly 子串检查项 = 切片*2+模板part = 17670` | `= 17588` | 断言本身动态读 meta.stats，值=7896×2+1796=17588 |

其余 58 项字面断言不变：`maxSlice.length === 118`（未改的 P206-EXAM-0759）、`stepsMissing=13`、`pitfallsMissing=0`、`motherMissing=0`、`examplesMissing=192`、`longSlice=0`、`maxBlock=118`、`missingTotal=218`、`records=825`、44 源文件哈希（ rebuild 后 meta 重算）。

## 5. 重建 + 校验

```powershell
node "$P206\build-exam-structured.mjs" --dry-run
# 预期 stats: slices.total=7896 templateParts=1796 stepsSingle=99 stepsMissing=13 examplesMissing=192 maxSlice=118
node "$P206\build-exam-structured.mjs" --write
node "$P206\check-exam-structured.mjs"
```

**预期结果**：`check-exam-structured: PASS（60/60）`；`records=825`；`slices=7896 templateParts=1796 maxSlice=118 over120=0 longSlice=0 stepsMissing=13 examplesMissing=192`。

重建会写：`content/knowledge/exam-structured/{YW,SX,YY,WL,HX,SW,unassigned}.json + meta.json + schema.v0.2.json`（schema 不变）；16 条改过 `gsrc.gaokao` 的卡片的 `original.gaokao` 同步为改后板源文本（14 条分号规范化 + 2 条错引号修正）；4 条 `unassigned` 记录 `name` 同步补全。`meta.sourceHashes`（44 文件）与 `meta.stats` 自动重算。

## 6. 回滚

任一步失败、或 check 非 60/60，按备份恢复（全部为文件复制，不改其它文件）：

```powershell
foreach ($f in $boardFiles) { Copy-Item -LiteralPath "$BK\boards\$f" -Destination "$WS\content\knowledge\boards\$f" -Force }
Copy-Item -LiteralPath "$BK\unassigned.json" -Destination "$WS\content\knowledge\unassigned.json" -Force
Copy-Item -LiteralPath "$BK\p206\pipeline-v0.2.mjs","$BK\p206\build-exam-structured.mjs","$BK\p206\check-exam-structured.mjs" -Destination "$P206" -Force
Remove-Item -LiteralPath "$P206\pipeline-v0.3.mjs" -ErrorAction SilentlyContinue
Copy-Item -Path "$BK\exam-structured\*" -Destination "$WS\content\knowledge\exam-structured" -Force
node "$P206\check-exam-structured.mjs"   # 应回到现状 60/60
```

## 7. 下游 P-209（不在本手册执行，交接提醒）

P-206 重建通过后，P-209 侧需：撤 `curation.mjs` 的 `FIELD_FIXES` / `TEXT_REPLACEMENTS` / `NAME_FIXES` 三表；重建 v2 预览；更新 `check-preview-v2.mjs` 中展示层基线（`meta.stats.slices.total 7934→7896`、`templateParts 1802→1796`、`data-field-fix 25→0`、`curation.fieldFixed 23→0` 等）；跑 `round-gate 8/8`。P-209 的 `sourceHashes.p206Meta` 会自动随 meta 变更更新。