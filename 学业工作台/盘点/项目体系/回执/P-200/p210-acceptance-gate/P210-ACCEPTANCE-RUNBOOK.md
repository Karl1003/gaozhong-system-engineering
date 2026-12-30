# P-210 六科学习运行 · 落卡与验收运行手册（2026-12-30 晚冲刺）

> 本手册只写 P-200 可验收的口径与命令，**不替代 P-211—P-216 窗口落卡/回执**，也不把任何自测当真实落卡。
> 真实口径：正式运行卡与正式 `状态/P-21x.json` 目前仍为 **0/6 已落卡**；live 验收为 `PENDING 0/6`。

## 1. 角色与红线

| 角色 | 可做的动作 | 不可做的事 |
| --- | --- | --- |
| P-211—P-216 窗口 | 用 `land-six-subject.mjs --apply --subject=<本科>` 只落本科；按模板写本科落卡回执；跑本科 `check-dispatch-pack.mjs --only=<节>` | 不跨科批量落；不代写他科回执；不改派工包原件 |
| P-200（本窗） | 只读验收：运行落卡闸门、总验收闸门、今日链演练；汇总状态与收口回执 | 不写六科状态/回执/运行卡；不把 PENDING 报成已闭 |
| P-402 / P-401 | 补 30 条 needs-repair 的答案/解析与定位元数据，回传修复证据 | 不在 OCR 题干残缺时臆写答案；不绕过 P-210 验收 |

## 2. 一科落卡的标准顺序（P-211—P-216 各自执行）

设：
- `PS = E:\高中系统工程\学业工作台\盘点\项目体系`
- `LAND = %PS%\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs`
- `PACK = %PS%\回执\P-200\subagents\复核-P210六科首棒-20261230\six-subject-dispatch-20261230\check-dispatch-pack.mjs`

| 步 | 命令 | 期望 |
| --- | --- | --- |
| 1 预检 | `node "%LAND%" --check` | 六科 PENDING 0/6、无冲突；本科显示 `卡=缺失｜状态补丁=0/4` |
| 2 落卡 | `node "%LAND%" --apply --subject=P-211`（其余科替换为 P-213/P-212/P-214/P-215/P-216） | exit 0；本科 `APPLIED` 或 `ALREADY-APPLIED`（幂等）；备份 manifest 落 `p210-landing-gates/backups/<UTC时间戳>-<项目号>/` |
| 3 写回执 | 按 `six-subject-dispatch-20261230/receipt-templates/P-21x-<节>-回执模板.md` 复制填实，写到 `PS/回执/P-21x/<节>-学习节运行卡落卡回执.md` | 含实际命令与 PASS 输出、五项原则、目标卡 SHA-256、本科状态四块说明；不得留占位符 |
| 4 派工包自检 | `node "%PACK%" --only=YW-1-1`（其余科替换 YW/YY/SX/WL/HX/SW） | PASS `六科派工包 1/1`（在回执落盘前可先确认派工包）；六科全量 `node "%PACK%"` 亦须 PASS |
| 5 单科验收（P-200） | 跑 `verify-p210-six-subject-landing.mjs` 与 `check-p210-six-subject-acceptance.mjs --root=%PS%` | 本科由 PENDING 转 ACCEPTED；其余未落科仍 PENDING；不得出现 CONFLICT/STATE_MISMATCH/RECEIPT_INVALID |

### 六科执行顺序（建议按派工包顺序，逐科串行）

| 顺序 | 项目 | 节 | 学科 | 运行卡目标 | 状态补丁目标 |
| --- | --- | --- | --- | --- | --- |
| 1 | P-211 | YW-1-1 | 语文 | `回执/P-211/YW-1-1-学习节运行卡.md` | `状态/P-211.json` |
| 2 | P-213 | YY-0-2 | 英语 | `回执/P-213/YY-0-2-学习节运行卡.md` | `状态/P-213.json` |
| 3 | P-212 | SX-4-4 | 数学 | `回执/P-212/SX-4-4-学习节运行卡.md` | `状态/P-212.json` |
| 4 | P-214 | WL-3-4 | 物理 | `回执/P-214/WL-3-4-学习节运行卡.md` | `状态/P-214.json` |
| 5 | P-215 | HX-1-2 | 化学 | `回执/P-215/HX-1-2-学习节运行卡.md` | `状态/P-215.json` |
| 6 | P-216 | SW-1-2 | 生物 | `回执/P-216/SW-1-2-学习节运行卡.md` | `状态/P-216.json` |

## 3. P-200 验收命令（只读）

```powershell
$PS = 'E:\高中系统工程\学业工作台\盘点\项目体系'
# ① 落卡只读验收：六科卡、状态 4 块、回执、派工包完整性
node "$PS\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\verify-p210-six-subject-landing.mjs"
# ② 本场新增：六科落卡总验收（补上回执/运行卡同文/状态冲突/占位符证据检查）
node "$PS\回执\P-200\p210-acceptance-gate\check-p210-six-subject-acceptance.mjs"
# ③ 本场新增：六份今日计划注入临时 P-201 校验演练（隔离，不改真实）
node "$PS\回执\P-200\p210-acceptance-gate\rehearse-p210-six-subject-today-chain.mjs"
# ④ 30 条 needs-repair 修复进度检测（live 当前应 PENDING 0/30，exit 2）
node "$PS\回执\P-200\repair-workorder\check-p210-needs-repair-repaired.mjs"
# ⑤ 修复工单内容自检（当前应 PASS）
node "$PS\回执\P-200\repair-workorder\check-p210-needs-repair-workorder.mjs"
```

当前（2026-12-30 晚）实测：

- ① `verify-p210-six-subject-landing.mjs` → live `PENDING 0/6`（exit 2），自测 `PASS 6/6`（exit 0）。
- ② `check-p210-six-subject-acceptance.mjs` → live `PENDING 0/6`（exit 2）；`--self-test=1` → `PASS`（全量模拟 `ACCEPTED 6/6`、缺回执/改卡/错状态/占位符均能拦截）。
- ③ `rehearse-p210-six-subject-today-chain.mjs` → `PASS 6/6`（exit 0）。
- ④ `check-p210-needs-repair-repaired.mjs` → live `PENDING 0/30`（exit 2），`locatorComplete=7/30`；修复后应转 `ALL_FIXED 30/30`（exit 0）。
- ⑤ `check-p210-needs-repair-workorder.mjs` → `PASS entries=30`（SX 9 / WL 7 / HX 9 / SW 5）。

## 4. 六科证据链解锁的三道实际关卡

1. **落卡关**：六科 0/6 → 各窗口按 §2 逐科落卡 + 写回执；验收用 §3 ① ②。
2. **样例题关**：当前六节 question-map 59 条 = active 29（SX 全为主观教材题）+ needs-repair 30 + quarantined 0；六节 **active 客观题=0**，exam chain 0/6、questionId 映射 0/6。
   - 30 条 needs-repair 由 P-402/P-401 按 `proposals/20261230-P210-needs-repair30-修复工单.md` 修复；进度用 §3 ④ 检测。
   - SX-4-4 active 29 为主观题；P-203 的 25 道客观题仅候选，待 P-401/主线与 P-203 合入后才能作为客观证据入口。
   - YW-1-1、YY-0-2 question-map 0 条；样例题在隔离区，须 P-400/P-402 准入后再映射。
   - 六节 12 个候选考法卡已整理成可按契约复核的提案：`回执/P-200/question-card-proposal/20261230-P210题卡映射表-契约提案.json`（6 节 / 12 examId / 主挂 6/6 / 全部 `status=proposed` / `reviewedBy=null` / 直接命中 0；check PASS）。仍只是提案，待 P-206/P-300 复核后另落 `question-card-map.json`。
3. **真实次日回炉关**：当前六科无 active 客观题 + 真实答错 attempt，真实次日 `NOT_READY` 未变。`p210-review-chain-rehearsal` 是 `simulated:true` 的链路演练，不得当作真实复现。

## 5. 今日计划链（五科补丁）与 P-208/P-201

- 五科（P-208/P-201）今日链补丁采用仍 `PENDING 0/2`，由 P-208/P-201 窗口/owner 采用后跑 `verify-p208-p201-five-subject-adoption.mjs` 复核。
- 本场 `rehearse-p210-six-subject-today-chain.mjs` 已在隔离副本上验证：五科补丁 + SX-4-4 当日计划注入临时 P-201 后，P-208 官方 check exit 0、P-201 官方 check exit 0、六份 plan 6/6 通过；真实树不变。此演练不代表正式五科已采用。

## 6. 回滚

- `land-six-subject.mjs` 写前备份到 `p210-landing-gates/backups/<UTC时间戳>-<项目号>/`：`state.json.bak`、`card.md.bak`（若原卡不存在则 manifest `cardExisted:false`）、`manifest.json`。
- 手工回滚：用 `state.json.bak` 覆盖 `状态/P-21x.json`；`cardExisted:true` 时用 `card.md.bak` 覆盖目标卡，否则删除本次新增卡；核对 manifest 中写前 SHA-256；重跑 `land-six-subject.mjs --check` 应回 PENDING。
- 任何 `CONFLICT` / `STATE_MISMATCH` / `RECEIPT_INVALID` 停止该科落卡，按报错修现场，不覆盖他科。

## 7. 本手册不做的事

- 不自动执行六科 `--apply`；不代写六科落卡回执；不修改 `content/`、`学业工作台/应用/`、正式 `回执/P-209/prototype/v2-split/`、D 盘、`状态/P-211.json`—`状态/P-216.json` 与 `回执/P-211`—`P-216`。
- 不部署、不打包、不覆盖安装；不 `git add -A`。

## 8. 附：P-209 v5.2 补丁自动应用器（备选，不属 P-210）

- 位置：`回执/P-200/subagents/复核-P210六科首棒-20261230/p209-v52-prepatch-candidate/apply-p209-v52-content-patch.mjs`，说明见同目录 `PATCH-APPLIER.md` / `HANDOFF.md`。
- 作用：把官方回件只读复制到 staging，应用 `check-preview-v2.mjs` 两处正式 content 兼容补丁，重打 46 文件 zip，再调 `verify-p209-v52-return.mjs` 跑旧/正式 content 两套 build/check；幂等、失败回滚、输出不污染输入。
- 自测：`selftest-apply-p209-v52-patch.mjs` → `PASS 19/19`（`selftest-report.json`）；**必须串行运行**，该脚本使用固定 `selftest-work/` 工作目录，并发调用会互相清理。
- 红线：不改官方回件、不自动进入正式验收、不改正式 `v2-split`/content/应用；仅作方案 A 外援重交参照或总装批准后的备选。当前 19 点官方回件复验仍 BLOCK 2 reasons。
