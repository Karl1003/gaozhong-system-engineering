# 六科 §4 学习节运行卡采纳包 · 执行手册（apply-runbook）

- 打包日期：2026-12-30｜打包：P-200 解行相应-大项目（兼 P-210 统筹）｜性质：**解冻后才执行**的落盘指令包
- 包目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\adoption-pack\`
- 依据：`回执/P-210/边界与接口冻结.md` §4（运行卡 v1、交付位置、≤3 主文件）、`回执/P-205/unitId-targetId-map.v1.1.json`（正式 v1.1）、`回执/P-209/六科九面样板数据-v0.1.json`、`回执/P-200/subagents/复核-P210六科首棒-20261230/findings.md` 与 `run-cards-draft/`（六张运行卡草案）
- 写权边界（冻结 §1）：只改 `回执/P-210/`、`状态/P-210.json`、各科 `回执/P-21x/` 与 `状态/P-21x.json`；**不改 content/、应用/、P-205、P-209、P-203/P-204/P-205 已归档件**；本包本身只读（P-200 子智能体目录内产物）

## 0. 前置（全部通过才开动）

1. 冻结令已解除、且用户/总装明确放行 P-210 与 P-211—P-216 落盘（本包未解冻不得应用任何 PATCH）。
2. 基线复跑（任一不是 PASS/预期即停）：

```powershell
Set-Location 'E:\高中系统工程\学业工作台'
node '盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs'
# 期望：check-p210-six-subjects-review: PASS / 六节 links=52（可用21/待修17/待接1/无配套13）/ 九面=54（有据52/缺口2）/ 六科回执存在=6/6；exit 0

node '盘点\项目体系\回执\P-210\check-p210-reconcile.mjs'
# 期望（改动前旧口径）：check-p210-reconcile: PASS 六节 links=50（可用19/待修17/待接1/无配套13），九面=54（有据52/缺口2）；exit 0
# 记录这一行作为「旧 50」基线，第 1 步后应变为 52/21。

node '盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\adoption-pack\check-adoption-pack.mjs'
# 期望：check-adoption-pack: PASS ...；exit 0
```

3. 备份（每改一个目标文件前先留副本，例如 `Copy-Item -LiteralPath <文件> -Destination "<文件>.bak-20261230"`，或在版本库提交点打 tag）。
4. 补丁块格式说明（所有 `patches/*.md|txt` 通用）：
   - 替换：`===PATCH target=<相对项目体系路径> mode=replace===` → `---OLD` 段（在目标文件中**必须恰好出现 1 次**）→ `---NEW` 段（替换文本）→ `===END===`
   - 新建：`===PATCH target=<路径> mode=create===` → `---NEW` 段（新文件全文，目标文件当前必须不存在）→ `===END===`
   - 应用原则：**逐块应用后立刻跑该步验收**；一块 OLD 命中 ≠ 1 次就停止并回报（说明目标文件已被别窗改动，需重跑 `check-adoption-pack.mjs` 并回归 P-200 复核）。

---

## 1. 第 1 步：P-210 切正式 v1.1 基线（旧 50 → 52）

执行者：P-210 统筹（本对话）。顺序：1.1 脚本 → 1.2 对账表 → 1.3 状态。

### 1.1 `回执/P-210/check-p210-reconcile.mjs`（二选一）

- **方案 A（推荐，整体替换）**：用 `patches/check-p210-reconcile.v1.1.draft.mjs` 覆盖 `回执/P-210/check-p210-reconcile.mjs`。新脚本只读 `回执/P-205/unitId-targetId-map.v1.1.json`（不再读 v1 与 v1.1-draft），基线 52＝可用21/待修17/待接1/无配套13，并逐节断言 + 九面 52/2；放置到 `回执/P-210/` 后不带参数即可运行（脚本默认 `root = 脚本目录/../..`）。
- **方案 B（就地最小改，3 块 replace，均在 `patches/P-210-reconcile-alignment.draft.md` §A）**：

| 块 | 文件位置 | OLD（精确原文） | NEW（精确原文） |
|---|---|---|---|
| A1 | `回执/P-210/check-p210-reconcile.mjs` 第 8-9 行 | `const v1 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.json'), 'utf8'));` + 换行 + `const v11 = JSON.parse(fs.readFileSync(path.join(p205, '四科新节-unitId-targetId-map.v1.1-draft.json'), 'utf8'));` | `const v11 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.v1.1.json'), 'utf8'));` |
| A2 | 第 14 行 | `const allLinks = [...v1.links, ...v11.links].filter(r => units.includes(r.unitId));` | `const allLinks = v11.links.filter(r => units.includes(r.unitId));` |
| A3 | 第 24-25 行 | `if (summary.total !== 50) errors.push(\`六节 links 总数 \${summary.total} ≠ 50\`);` + 换行 + `if (summary.available !== 19) errors.push(\`可用 \${summary.available} ≠ 19\`);` | 同两行，数字 `50→52`、`19→21` |

- 验收：

```powershell
node '回执\P-210\check-p210-reconcile.mjs'
# 期望：check-p210-reconcile: PASS 六节 links=52（可用21/待修17/待接1/无配套13），九面=54（有据52/缺口2）；exit 0
```

### 1.2 `回执/P-210/20261229-P210-六科样板对账表.md`（7 块 replace，全在 `patches/P-210-reconcile-alignment.draft.md` §B）

| 块 | 位置 | OLD（摘要，精确见补丁块） | NEW（摘要） |
|---|---|---|---|
| B1 | L4 依据行 | 依据 v1 + v1.1-draft 两文件 | 依据 `回执/P-205/unitId-targetId-map.v1.1.json`（正式 v1.1，sha256 a12edbd4…6297） |
| B2 | L5 校验行 | `- 校验：\`node 回执/P-210/check-p210-reconcile.mjs\`` | 原行 + 新增一行「口径：2026-12-30 切正式 v1.1；六节深链 52…；只读复核 check-p210-six-subjects-review.mjs」 |
| B3 | L12 YY 行 | `4：0/0/0/4（no_pairing）` | `4：0/0/0/4`，把 pairingState 移入缺口列（修 A-04） |
| B4 | L13 SX 行 | `3：0/2/1/0` ／ `3 条全待修/待接，无可用` | `5：2/2/1/0` ／ `2 条待修（graph/formula）＋1 条待接（#explog）＋2 条可用资源（#51/#199）` |
| B5 | L17 合计行 | `**50：19/17/1/13**` | `**52：21/17/1/13**` |
| B6 | L19 注 | 旧注「六节合计由 v1 中 SX＋WL 与 v1.1 草案四节组成」 | 新注：合计取自正式 v1.1 52 条；并勘误 WL-3-1 实测 12 条（3/8/0/1），旧「8 条（5/3/0/0）」作废（修 A-06） |
| B7 | L24 结论 2 | `六节 50 条深链中可用 19、…` | `六节 52 条深链中可用 21、…` |

- 验收：

```powershell
Select-String -LiteralPath '回执\P-210\20261229-P210-六科样板对账表.md' -Pattern '50：19/17/1/13'   # 期望无匹配
Select-String -LiteralPath '回执\P-210\20261229-P210-六科样板对账表.md' -Pattern '52：21/17/1/13'   # 期望命中 1 处
Select-String -LiteralPath '回执\P-210\20261229-P210-六科样板对账表.md' -Pattern 'v1.1-draft'       # 期望无匹配（B1 已换依据）
```

### 1.3 `状态/P-210.json`（3 块 replace，全在 `patches/p210-state-nextAction.txt`）

| 块 | OLD（精确） | NEW |
|---|---|---|
| C1 | `  "nextAction": "六科样板对账已交（六节 links=50 可用19/待修17/待接1/无配套13；九面54有据52/缺口2）；下一棒：…主线",` | 新 nextAction：切正式 v1.1（links=52 可用21/待修17/待接1/无配套13；九面52/2）、运行卡草案已备、下一步六科落卡回写 workItems、owner 催办列 P-312 |
| C2 | `  "updatedAt": "2026-12-29",` | `  "updatedAt": "2026-12-30",` |
| C3 | `  "updatedBy": "P-200 统筹（六科样板对账）",` | `  "updatedBy": "P-200 统筹（六科样板对账；2026-12-30 切正式 v1.1）",` |

- 验收：

```powershell
$s = Get-Content '状态\P-210.json' -Raw | ConvertFrom-Json
$s.nextAction -match 'links=52 可用21'   # 期望 True
$s.updatedAt                             # 期望 2026-12-30
# 且 node 回执\P-210\check-p210-reconcile.mjs → PASS 52/21（见 1.1）
```

---

## 2. 第 2 步：六科逐科落卡并回写 workItems

建议顺序：**P-212 → P-214 → P-211 → P-213 → P-215 → P-216**（先两科运行样板，再四科只读样板）。每科独立补丁文件：

| 顺序 | 项目 | 节 | 补丁文件（`adoption-pack/patches/`） | 新建运行卡 | 状态 workItems → 进行中 |
|---|---|---|---|---|---|
| 1 | P-212 | SX-4-4 | `P-212-run-card-append.md` | `回执/P-212/SX-4-4-学习节运行卡.md` | `P-212-E01`、`P-212-E05` |
| 2 | P-214 | WL-3-4 | `P-214-run-card-append.md` | `回执/P-214/WL-3-4-学习节运行卡.md` | `P-214-E01`、`P-214-E05` |
| 3 | P-211 | YW-1-1 | `P-211-run-card-append.md` | `回执/P-211/YW-1-1-学习节运行卡.md` | `P-211-E01`、`P-211-E04` |
| 4 | P-213 | YY-0-2 | `P-213-run-card-append.md` | `回执/P-213/YY-0-2-学习节运行卡.md` | `P-213-E01`、`P-213-E04` |
| 5 | P-215 | HX-1-2 | `P-215-run-card-append.md` | `回执/P-215/HX-1-2-学习节运行卡.md` | `P-215-E01`、`P-215-E05` |
| 6 | P-216 | SW-1-2 | `P-216-run-card-append.md` | `回执/P-216/SW-1-2-学习节运行卡.md` | `P-216-E01`、`P-216-E05` |

每科执行细目（以 `<proj>`/`<sec>` 代指上表）：

1. **新建运行卡**（create，1 块）：把补丁文件里 `mode=create` 的 `---NEW` 全文写入 `回执/<proj>/<sec>-学习节运行卡.md`。CREATE 体已是落盘正式文本（v1.0），相对 `run-cards-draft/<sec>-学习节运行卡.md` 仅三处替换，补丁文件头部已列出：标题 `（草案 v0.1）`→`v1.0`；「草案性质」整行→「交付性质」整行；`cardStatus` 行→`v1.0（已落回 回执/<proj>/，待 P-210 验收）`。文件名不带版本号（版本在文内标题行）。
   - 注意：P-212/P-214 原已有「样板 MD」与校验脚本，落卡后运行卡是新的主文件；旧样板 MD 保留为历史回执附件，不删不改（如 P-210 验收要求 ≤3 主文件，由 P-210 另裁）。
2. **状态补丁**（4 块 replace，全在本科补丁文件的 §2）：`nextAction` 旧句→含「运行卡已落 `回执/<proj>/<sec>-学习节运行卡.md`，v1.0…待 P-210 验收」的新句；`updatedAt` `2026-12-29`→`2026-12-30`；`workItems` 中 `<proj>-E01` 与 `<proj>-E04/E05`（见上表）两块 `"status": "待启动"`→`"status": "进行中"`（块含 id/name/acceptance 四行，保证 OLD 唯一）。其余 workItems 不动，不得自标「已完成」。
3. **验收（本科）**：

```powershell
# 卡结构/口径校验（P-200 复核脚本已支持目录 + --only）
node '回执\P-200\subagents\复核-P210六科首棒-20261230\run-cards-draft\check-run-cards.mjs' '回执\P-212' '--only=SX-4-4'
# 期望：check-run-cards: PASS 运行卡 1/1（--only=SX-4-4） + 一行 SX-4-4：字段齐全｜links 5（2/2/1/0）与 v1.1 一致…；exit 0

$s = Get-Content '状态\P-212.json' -Raw | ConvertFrom-Json
$s.nextAction -match 'SX-4-4-学习节运行卡\.md'        # 期望 True
($s.workItems | Where-Object { $_.id -in 'P-212-E01','P-212-E05' } | Select-Object -ExpandProperty status) -join ','   # 期望 进行中,进行中
$s.updatedAt                                             # 期望 2026-12-30
```

4. 六科全部落完后跑第 3 步总验收。

---

## 3. 第 3 步：总验收（必须全部通过）

```powershell
Set-Location 'E:\高中系统工程\学业工作台'
$pairs = @(@('P-212','SX-4-4'),@('P-214','WL-3-4'),@('P-211','YW-1-1'),@('P-213','YY-0-2'),@('P-215','HX-1-2'),@('P-216','SW-1-2'))
foreach ($p in $pairs) { node '盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\run-cards-draft\check-run-cards.mjs' "盘点\项目体系\回执\$($p[0])" "--only=$($p[1])" }
# 期望：6 次均 PASS 运行卡 1/1，各自 links 条数与 v1.1 一致（SX 5[2/2/1/0] · WL 10[3/4/0/3] · YW 4[1/0/0/3] · YY 4[0/0/0/4] · HX 16[9/6/0/1] · SW 13[6/5/0/2]）

node '盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\check-p210-six-subjects-review.mjs'
# 期望：PASS（六节 52＝21/17/1/13；九面 52/2；六科回执 6/6 存在且状态进行中）；exit 0

node '盘点\项目体系\回执\P-210\check-p210-reconcile.mjs'
# 期望：PASS 六节 links=52（可用21/待修17/待接1/无配套13），九面=54（有据52/缺口2）；exit 0

node '盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\adoption-pack\check-adoption-pack.mjs'
# 期望：PASS（若已应用，此包仍在，校验只读既有依据；应用后部分 OLD 会被替换 → 见脚本说明，以应用前 PASS 为准）

4. 逐科回执留痕：在 P-200 下一份工作块回执记录「已应用 adoption-pack：P-210 脚本/对账表/状态切 52；六科落卡 6/6；各科 E01+缺口项 进行中」；P-210 验收后再将对应 workItem 标「已完成」。

---

## 4. 回滚与失败处置

- 任一 OLD 计数 ≠ 1、审计校验失败、或脚本输出不是期望：**停**，恢复该文件 `.bak` 副本，保留失败输出原文，回报 P-200；不要跳过继续下一块（避免半应用状态）。
- 六科各自独立，可单科回滚（删新建卡 + 恢复该科状态备份）。
- 全部回滚依据：`adoption-pack/patches/` 均为只读草案，未触碰正式文件；恢复后重跑第 0 步基线应回到 50（P-210 脚本未改）/ 各科 2026-12-29 状态。

## 5. 附：本包文件清单

- `apply-runbook.md`（本文件）
- `patches/P-210-reconcile-alignment.draft.md`（check 脚本 3 块 + 对账表 7 块 + 验收）
- `patches/p210-state-nextAction.txt`（P-210 状态 3 块）
- `patches/check-p210-reconcile.v1.1.draft.mjs`（P-210 校验脚本新版整件草案）
- `patches/P-211-run-card-append.md`、`P-212-…`、`P-213-…`、`P-214-…`、`P-215-…`、`P-216-run-card-append.md`（每科：1 块 create 运行卡 + 4 块状态 replace）
- `build-adoption-pack.mjs`（补丁生成器：重读正式文件与草案重建 patches）
- `check-adoption-pack.mjs`（只读校验：文件齐、六卡与 run-cards-draft 一致、OLD 唯一、无编造 id/paths）
- 复核原始依据：`../findings.md`、`../run-cards-draft/`、`../HANDOFF.md`