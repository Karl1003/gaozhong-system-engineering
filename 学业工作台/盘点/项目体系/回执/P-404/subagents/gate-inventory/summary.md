# summary · 闸门缺口、一退一进提案、自动验收接口（P-404 只读盘点草案）

> 子智能体：gate-inventory ｜ 项目：P-404（P-400 法依程式-大项目派出）｜ 日期：2026-12-28
> 定位：本文件是只读盘点草案，供 P-404 正式窗口合并；未改任何脚本/闸门/产品/content/法/状态，未替验收线作终判。
> 配套：`闸门台账.md`（28 项逐项）、`manifest.json`、`HANDOFF.md`。

## A. 内容工厂 / 准入闸门缺口证据（全部以实际文件复核）

### A-1 内容工厂闸门存在但不在 check-all 28 项内（已复核）

| 事实 | 证据 |
| --- | --- |
| `check-all.ps1` `$steps` 28 项中无 `check-content-factory` | `学业工作台/应用/scripts/check-all.ps1` 第 10—39 行（28 个 `@{ name = ... }` 条目，无此脚本） |
| `gate-catalog.json` 28 条 `gates` 中无内容工厂条目 | `学业工作台/应用/contracts/gate-catalog.json` 第 5—174 行（28 条：generated…export-ui） |
| 脚本本体存在，且是独立验收脚本 | `学业工作台/应用/scripts/check-content-factory.mjs`（133 行，头注「T-071 WP-4 内容工厂首单验收（独立于生成器）」；末行 `结果：N PASS / M FAIL`，有 FAIL 则 `process.exit(1)`，132—133 行） |
| 全工程对 `check-content-factory` 的引用只出现在构建器、数据注记、批次源与更新日志，**不在 check-all / gate-catalog / 工作流运行器** | `search_files "check-content-factory"` 命中：`应用/scripts/build-content-factory.mjs`、`应用/scripts/check-content-factory.mjs`、`应用/data/content-factory.js`（`verifiedBy` 字段）、`content/content-factory/batch-20261227-A.json`、`学业工作台/更新日志.md`；`应用/scripts/run-workflow.mjs` 无命中 |
| 该闸门目前靠人工单跑，不随 `check-all` / `build-all` 回归 | `更新日志.md` 97 行同时写「`check-all.ps1` 28 项 FAIL 0」与「`check-content-factory` 36/0」；`build-all.ps1` 126 行只调 `check-all.ps1` |
| 它覆盖内容工厂六态、准入卡四要素、哈希、抽检 10/10、与 `admission-status.json` 同源计数、引擎流转（含 D3 自产题不回流）、面板渲染与加载顺序 | `check-content-factory.mjs` 49—130 行（全文 133 行已读）；`更新日志.md` 146 行记「36 PASS / 0 FAIL」 |

### A-2 其他存在但不在 check-all 的检查脚本（只查存在性，未逐个读内容）

- `应用/scripts/`：`check-lab-atom.cjs`、`check-lab-contract.mjs`、`check-lab-csv.cjs`、`check-lab-gear.cjs`、`check-lab-model.cjs`、`check-release-hygiene.py`、`verify-ba1-learning.mjs`、`inbox-check.mjs`、`audit-workbench.mjs`、`audit-math-csv.mjs`、`study-report.mjs`、`check.ps1`。
- `content/scripts/`：`audit-data.mjs`、`validate-indexes.mjs`、`knowledge-pack-intake.mjs`（`content/README.md` 60 行注「试跑/候选 staging，不写 content」）。
- 是否入闸、归谁管：**待核**（不在本棒范围；P-404 正式窗口可另立清单，不一次收编）。

### A-3 准入契约 D-03 / D-04 断言只落地一部分（`learning-evidence.json` 契约 vs 现行脚本）

契约源：`学业工作台/应用/contracts/learning-evidence.json` 148—163 行 `questionAdmission.gateAssertions`；对照脚本：`应用/scripts/check-relations.mjs` 59—94 行、`content/scripts/validate-content.mjs` 274—339 行。

| 契约断言 | 现行脚本状态 | 证据 |
| --- | --- | --- |
| D-04 ① 枚举校验（注入 `status:'active-ish'` 必须被抓） | 已落：非法枚举 `errors.push('准入状态字段缺失或非法')` | `validate-content.mjs` 293 行 |
| D-04 ② 必填字段逐项：statusReason / statusUpdatedAt / needs-repair 的 statusDefects | 已落 | `validate-content.mjs` 295—298 行 |
| D-04 ② 必填字段：active 的 `statusEvidence` 四键全真 | **未见**（脚本内 grep `statusEvidence` 无匹配） | `validate-content.mjs` 全文 grep |
| D-04 ② 必填字段：quarantined 的 `statusQuarantineRef` 非空 | **未见**（脚本内 grep `statusQuarantineRef` 无匹配） | 同上 |
| D-04 ③ active 复算：`statusEvidence` 四键须由题库源复算，不得自证 | **未见**（grep「复算」无匹配） | 同上 |
| D-04 ④ 矛盾校验：active 不得携带 defects/quarantineRef | **未见**（grep 无匹配） | 同上 |
| D-04 ⑤ errors>0 → exit 1 | 待核（本轮未读 `validate-content.mjs` 340—381 行末尾退出段） | `validate-content.mjs` 340—381 行 |
| D-03 ① 枚举校验（缺失/非法 → FAIL） | 已落 | `check-relations.mjs` 70、77 行 |
| D-03 ② active 必须已挂载 | 已落 | `check-relations.mjs` 72、86 行 |
| D-03 ③ needs-repair / quarantined 允许隔离 PASS，并逐条打印 `id + status + statusReason` | **部分**：只打印隔离 id 前 8 个与状态计数，未见 `statusReason`（grep `statusReason` 无匹配） | `check-relations.mjs` 87 行 |
| D-03 ④ 未知状态不得静默忽略 | 已落 | `check-relations.mjs` 77 行 |

### A-4 文档口径滞后（只登记，不代改）

- `content/README.md` 89 行仍写「闸门消费：D-03 check-relations、D-04 validate-content 按契约 gateAssertions 读取本字段表（属后续包；A-04/A-05 只落字段与构建输出，不宣称「Q4=A 已由闸门守住」）」。
- `应用/contracts/learning-evidence.json` 164 行 `currentState` 仍写「2026-12-24 实测：… check-all 26 项无一读取本契约；注入 `status:'active-ish'` 两闸门均不抓」。
- 两者与现行脚本（已读 `admission-status.json`）不一致，且「28 项」与文中「26 项」计数不同 → **待核**，由 P-404/有写权者在各自地盘更新。

### A-5 闸门事故证据源现状

- 无独立「闸门事故台账」文件（`search_files "事故"` 在 `学业工作台/盘点/项目体系` 只命中项目卡/接力入口/总表等描述性文本；`盘点/` 命中为方案与评审原则文本）。
- 实际可用证据源：`本地AGENTS/避坑清单.md`（K-01…K-17，每条含「现象→根因→以后怎么做→已固化拦阻」，直接点名 check-render / check-paths / check-actions / check-export-ui / check-modules / check-learning / check-usability 等）；`学业工作台/更新日志.md`（通过记录与断言修订记录）。
- 影响：13 项「无记录」只能写「本轮定点检索未见」，不能断言历史上从未拦过事故 → 需 P-404 正式窗口补一次事故来源核对（回执/收件箱/会话回执定点检索）。

### A-6 gate-catalog 与 check-all 的口径差异

- 脚本集合一致：28/28（同一批脚本文件名），顺序不同。
- 5 项名称不同：渲染↔渲染与编号、路径↔盘符路径、数字↔数字单一源、基底↔六基底、契约↔模块契约。
- catalog `cmd` 不含 cwd：第 28 项库同步 catalog 写 `node scripts/check-library-sync.mjs`，实际 check-all 以 `cwd = $root` 跑 `学业工作台\应用\scripts\check-library-sync.mjs`（`check-all.ps1` 38 行）。→ 待核，若验收线按 catalog 复跑会找不到脚本。

## B. 一退一进提案（只提案，不新增、不删除、不降级任何闸门）

> 规则来源：`立项卡/P-404.md`「新闸门配一退」、`盘点/产品评审与改革建议-20261226.md` 603 行「每提一个新闸门，提案里必须同时写删哪一条」。以下全部为提案，实施须由 P-404 正式窗口与用户/验收线确认。

| 提案号 | 进（新增/加固） | 配退（同批退出或降级建议） | 依据 | 状态 |
| --- | --- | --- | --- | --- |
| 提案-1 | 把既有 `check-content-factory.mjs` 登记入 `check-all.ps1`（第 29 项）与 `gate-catalog.json`（catalog id 建议 `content-factory`），使内容工厂/准入回归随全量闸门跑 | **退：** 将第 17 项「载荷」（`check-payload.mjs`）降级为 WARN 或并入第 15 项「首屏预算」（`check-budget.mjs`） | 两项 purpose 均以「仅作性能观察（超线 WARN）」为主、结构断言仅「文件存在」（`gate-catalog.json` 91—107 行）；功能重叠；两项均无事故记录（`闸门台账.md` 15、17 行） | 提案，待核 |
| 提案-1（备选退项） | 同上 | 备选：第 9 项「风格差异」或第 10 项「动效」降 WARN | 二者均无事故记录、属视觉一致性而非防事故（`闸门台账.md` 9、10 行） | 提案，待核 |
| 提案-2 | 加固现有第 24 项「内容契约」与第 20 项「关系索引」：补 D-04 的 `statusEvidence` 四键复算、`statusQuarantineRef` 非空、active 矛盾校验；补 D-03 逐条打印 `id+status+statusReason` | 不新增闸门（属现有闸门加固），**无需配退**；若 P-404 坚持另建独立「准入契约」闸门，则配退：把 `check-policy.mjs` 408—416 行「助手题准入映射同步」断言迁入该闸门（待核） | §A-3 实测缺口；`learning-evidence.json` 148—163 行 gateAssertions | 提案，待核 |
| 提案-3 | 不新增 | 对 13 项「无记录」闸门（3、7、8、9、10、11、13、15、16、17、21、23、25）先核事故来源；核实连续两个验收周期无事故线索的，降为 WARN（**不一次删除**，符合立项卡不做项） | `闸门台账.md` 二·4；`盘点/产品评审与改革建议-20261226.md` 603 行「说不出的降为提醒（warn），连续无线索的删」 | 提案，待核 |

## C. 自动验收机器结果格式（验收线可读接口草案，P-404-E03/E04）

> 说明：本草案**未实际运行 `check-all.ps1`**（只读盘点棒，未做实测；字段示例为格式样例，非实测值）。正式落地由 P-404 正式窗口/验收线执行。

### C-1 结果文件 JSON（schema `shouzhong/gate-acceptance-result/v1`）

```json
{
  "schema": "shouzhong/gate-acceptance-result/v1",
  "runId": "P404-20261228-01",
  "project": "P-404",
  "scope": {
    "mode": "full",
    "checklist": "check-all.ps1 28 项",
    "total": 28,
    "trackedOnly": false,
    "skipped": []
  },
  "command": "pwsh -NoProfile -File 学业工作台/应用/scripts/check-all.ps1",
  "cwd": "E:\\高中系统工程",
  "startedAt": "2026-12-28T10:00:00+08:00",
  "finishedAt": "2026-12-28T10:06:30+08:00",
  "durationMs": 390000,
  "exitCode": 0,
  "lastLine": "check-all：28 项，FAIL 0",
  "counts": { "pass": 28, "fail": 0, "skipped": 0 },
  "failures": [],
  "retries": [],
  "items": [
    { "seq": 1, "name": "渲染", "script": "scripts/check-render.mjs", "result": "PASS", "lastLine": "（样例）" }
  ],
  "parser": {
    "lastLinePattern": "^check-all：(\\d+) 项，FAIL (\\d+)",
    "exitCodeMeaning": { "0": "全部 PASS", "1": "至少 1 项 FAIL" }
  },
  "evidence": { "logPath": "（待填：完整 stdout 日志路径）", "source": "check-all.ps1 76—81 行表格 + 末行" }
}
```

字段口径（全部来自 `check-all.ps1` 现有输出，不新造口径）：
- `command`/`cwd`：`check-all.ps1` 以 `$app` 为各项 cwd、`$root` 为脚本 cwd（5—6 行）；结果文件记录调用命令与调用 cwd。
- `exitCode`：0 = 全部 PASS；1 = 有 FAIL（81 行 `if ($failed) { exit 1 }`）。
- `lastLine`：取 `Write-Host ("check-all：{0} 项，FAIL {1}{2}")` 输出（80 行），正则 `^check-all：(\d+) 项，FAIL (\d+)`；`counts.total` 取第 1 组，`counts.fail` 取第 2 组，`counts.pass = total - fail`。
- `scope.skipped`：`-TrackedOnly` 模式下 `$skipped` 清单（46、78 行，4 项 needsLocal）。
- `failures[]`：`items[]` 中 `result = "FAIL"` 的项，至少含 `seq`、`name`、`script`、`lastLine`。
- `retries[]`：第 47、64—71 行的重试记录（仅「渲染」有 2 次机会）；未重试则为空数组。
- `startedAt`/`finishedAt`：ISO 8601 带时区（+08:00），由执行器记录，不从 stdout 猜。
- 落盘建议：`学业工作台/盘点/项目体系/回执/P-404/验收结果/<runId>.json`（只读给验收线；验收线不改写）。

### C-2 回归证据链模板（每次验收一条，JSONL 或表）

| 字段 | 含义 | 取值示例（格式样例） |
| --- | --- | --- |
| `incidentId` | 事故编号或缺口编号 | `K-12` / `E2 A-2-4` / `待核` |
| `gateSeq` / `gateName` | 闸门序号与名 | `6` / `路径` |
| `script` | 脚本相对 cwd 路径 | `scripts/check-paths.mjs` |
| `injection` | 负例注入方式（证明闸门真会拦） | 「在生成物副本写盘符路径」 |
| `command` | 实际复跑命令（含 cwd） | `cd 应用 && node scripts/check-paths.mjs` |
| `exitCode` / `lastLine` | 实测退出码与末行 | `1` / `FAIL ...` |
| `startedAt` / `finishedAt` | 起止时间 | ISO 8601 +08:00 |
| `result` | PASS（拦截成功）/ FAIL（漏拦）/ 待核 | `PASS` |
| `operator` / `verdict` | 执行者 / 验收线判定（验收线填，本草案不填） | `待验收线` |

机检命令（P-404 正式窗口/验收线用，本棒未执行）：
- `pwsh -NoProfile -File "E:\高中系统工程\学业工作台\应用\scripts\check-all.ps1"`
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`
- 只读复核 28 项：`Select-String -Path "E:\高中系统工程\学业工作台\应用\scripts\check-all.ps1" -Pattern "name ="`（应得 28 行）

## D. 待核与证据缺口

1. 13 项「无记录」闸门的历史事故来源未核（需回执/收件箱/会话回执定点检索，本棒未遍读）。
2. D-04 第 ⑤ 条（`validate-content.mjs` errors>0 是否 exit 1）未读末尾段确认。
3. `check-content-factory.mjs` 全文 133 行已读，但未逐条复跑（只读盘点未运行脚本），36 项断言是否全过仅据 `更新日志.md` 146 行。
4. `check-modules` 是否实时校验 `check-content-factory` 缺席（集合一致断言只覆盖已登记的 28 项）→ 待核。
5. 自动验收接口的实测 runId / 真实退出码 / 真实末行未取得（未运行 check-all）→ 待 P-404 正式窗口补实测。
