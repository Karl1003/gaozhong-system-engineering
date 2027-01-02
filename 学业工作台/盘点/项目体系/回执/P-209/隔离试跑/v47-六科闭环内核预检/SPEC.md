# v47 六科闭环内核预检（隔离） · SPEC v1

> 版本 `v47-kernel-precheck-v1` ｜ 第81棒主对话起草 ｜ 只读预检，**不建页面、不改冻结包、不升正式、不接正式链路**。
> 包路径：`学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v47-六科闭环内核预检/`
> 目的：把「六个独立样板」收成「**统一契约 + 规则登记 + 正式化预检**」三件机读资产，为逐科正式化打底。本包**没有 HTML 页面、不跑 Edge**，验收为纯 Node 断言。

## 1. 资产清单（交付物，全部落在本包内）

| 文件 | 产出方 | 性质 |
| --- | --- | --- |
| `SPEC.md` | 主对话 | 契约（本文件） |
| `data/decision-registry-v1.json` | A 组 | 机读决策登记（§2） |
| `data/unified-report-index-v1.json` | B 组 `scripts/build.mjs` 生成 | 六包 verify 报告统一索引（§3） |
| `统一报告契约-v1.md` | B 组 `build.mjs` 生成（或同目录手写并注明生成方式） | 契约说明（归一规则/字段映射/方言表） |
| `reports/build-report.json` | B 组 `build.mjs` 生成 | 构建断言与 pin |
| `data/readiness-matrix-v1.json` | C 组 | 正式化 readiness 矩阵（§4） |
| `预检报告-v1.md` | C 组 | 人读版：裁定登记摘要 / 六科闸门矩阵 / blocker / 候选排序 / 逐科最小动作 |
| `scripts/verify.mjs` | D 组 | 验收（token `P209_V47_KERNEL_PRECHECK_VERIFY`，≥120 断言，纯 Node，不启浏览器） |
| `reports/verify-report.json` | 主对话集成后跑 verify 产生 | 验收报告 |
| `README.md` | 主对话 | 口径 / 命令 / 限制 / 状态块 |

子智能体只写各自草案目录 `回执/P-209/subagents/v81-*/`；**不得写本包正稿位**（主对话集成）。本包生成的文件必须**确定性**（两次 build 同字节）：`generatedAt` 等时间字段取固定值 `2027-01-02T00:00:00+08:00`，不得用 `new Date()` 进产物。

## 2. `data/decision-registry-v1.json`（A 组）

```json
{
  "schema": "p209/decision-registry/v1",
  "version": "v1",
  "generatedAt": "2027-01-02T00:00:00+08:00",
  "round": "第81棒",
  "confirmedBy": "用户（2027-01-02 第80棒回执 §八 决策简报，用户答复「可」）",
  "decisions": [
    {
      "id": "DR-01",
      "topic": "双形态过渡",
      "ruling": "……（一句话可判定表述，写明裁了什么、不裁什么）",
      "layer": "流程裁定",
      "confirmed": true,
      "confirmedOn": "2027-01-02",
      "subjects": ["all"],
      "sourceRefs": [
        {"path": "学业工作台/盘点/项目体系/回执/P-209/20270102-应试专项冲刺-六科总览v2与六科统一入口v46.md", "locator": "§一", "note": "……"}
      ],
      "evidence": "……（客观证据：文件/数字/行号；不得空）",
      "affects": ["……"]
    }
  ],
  "totals": {"decisions": 12, "confirmed": 12, "byLayer": {"流程裁定": 3, "隔离练习假设": 5, "排下一阶段": 1, "交并行窗": 1, "不处理": 1, "已裁依据登记": 1}}
}
```

**必须包含 DR-01…DR-12（id 固定）**，`layer` 固定，`confirmed=true`，`subjects` 取值域 `["chem","bio","yuwen","wuli","shuxue","yingyu","all"]`：

| id | topic 须含 token | layer | 裁定要点（ruling 必须写清） |
| --- | --- | --- | --- |
| DR-01 | 双形态过渡 | 流程裁定 | 隔离可复跑基线 + 化学正式样板并行；不推到重来 |
| DR-02 | 化学样板先行 | 流程裁定 | 仅化学 HB-016 在 `隔离试跑/v44-化学2024正式化/` 保持 v2-split 正式样板，不计入六卡 |
| DR-03 | 不批量升正式 | 流程裁定 | 不批量升正式、不接正式链路、不部署不打包 |
| DR-04 | U-Time | 隔离练习假设 | 英语 100 分钟＝练习默认、非官方（官方 L13 的 120 为含听力全卷） |
| DR-05 | U-Fill | 隔离练习假设 | 数学填空 3 题、英语语法填空 10 题：自评、不计掌握 |
| DR-06 | U-Writing | 隔离练习假设 | 英语写作 40 分：自评、不计掌握 |
| DR-07 | U-Multi | 隔离练习假设 | 数学 6k/n、物理 4/2/0：隔离假设，不进正式判据，进正式前须外部依据 |
| DR-08 | U-Bio16 | 隔离练习假设 | 生物 16 分/题：显示假设（`scoreAssumed`），非官方逐题分值 |
| DR-09 | YU-Q10 | 排下一阶段 | 语文第 10 题口径 B（multi-exact 10 题 30 分 / 12 题 120 分）排下一阶段；现在六卡用冻结口径 A；候选 `隔离试跑/v42-语文Q10口径对齐候选/`（108/108）单列、不计入 |
| DR-10 | M17 | 交并行窗 | v39/v40 隔离 model 与 v2-split 正式副本差 59 B（`durationNote`）；交并行窗溯源，本轮只登记；v2/v47 不跨阶段共用哈希 pin |
| DR-11 | 听力 | 不处理 | 英语听力 1—20 题 30 分整体裁掉（全库无 mp3）；不含听力 30 分、裁剪卷 120 分、47 题、回忆版、非官方全卷；不伪造音频 |
| DR-12 | 数学 120 | 已裁依据登记 | 数学 120 分钟只引 `回执/P-209/20261231-湖北高考六科考试时长官方核定.md`（L11/L13/L19）登记，不改冻结 v44 的时长字段与哈希 |

- 追加项允许（`DR-13` 起）：如 U-Vis（详解辅助图不取）、U-Listen、上线包红线（未明确要求不出包）、v46 统一入口只读索引等；追加项同样要 `confirmed/layer/sourceRefs/evidence`。
- `sourceRefs[].path` 一律**仓库相对路径**（如 `学业工作台/盘点/项目体系/回执/P-209/…`），**必须真实存在**；`locator` 可写 `§x`/`L11`/`文件名`；`note` 可空串但键要在。
- **强制 sourceRef 校验**：DR-12 至少一条 path 含 `20261231-湖北高考六科考试时长官方核定.md`；DR-09 至少一条 path 含 `v42-语文Q10口径对齐候选`；DR-02 至少一条 path 含 `v44-化学2024正式化`。
- `totals.byLayer` 与实际逐条统计一致；`totals.decisions == decisions.length`；`totals.confirmed` == `confirmed===true` 的条数。

## 3. `data/unified-report-index-v1.json`（B 组 build 生成）

**契约名 `exam-loop-report-v1`**。只读六包 `reports/verify-report.json`（v40—v45 为六卡；v39 作前身单列），**按字段探测归一 5 种方言**（不得改六包任何文件）：

| dialect | 包 | 识别特征 | pass/total 取法 |
| --- | --- | --- | --- |
| `D1-runtime-v1` | v39、v40、v41 | `schema=p209/exam-runtime-report/v1`，有 `result/assertions/passed` | `passed` / `assertions` |
| `D2-verify-v1-result` | v42 | `schema=p209/exam-verify-report/v1`，有 `result/assertionsPassed/assertions`，无 `ok`、无 `token` | `assertionsPassed` / `assertions` |
| `D3-verify-v1-ok` | v43、v44 | 同上且有 `ok:true`，无 `result` | `assertionsPassed` / `assertions` |
| `D4-verdict-token` | v45 | 有 `token/verdict/pass/total/env/errors` | `pass` / `total` |

```json
{
  "schema": "p209/exam-loop-report/unified/v1",
  "contract": "exam-loop-report-v1",
  "version": "v1",
  "generatedAt": "2027-01-02T00:00:00+08:00",
  "packages": [
    {
      "key": "chem", "subject": "化学", "pkg": "v40-化学2024回炉复测闭环",
      "reportPath": "学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v40-化学2024回炉复测闭环/reports/verify-report.json",
      "reportBytes": 0, "reportSha256": "…",
      "dialect": "D1-runtime-v1",
      "verdict": "PASS",
      "token": null,
      "assertions": {"pass": 109, "total": 109, "equal": true},
      "steps": 10,
      "screenshotsOnDisk": 7,
      "errors": {"recorded": false, "pageErrors": null, "consoleErrors": null},
      "env": null,
      "checkedAt": "2027-01-01…",
      "questions": 19, "totalScore": 100
    }
  ],
  "predecessorV39": {"pkg": "v39-化学2024限时模考闭环", "dialect": "D1-runtime-v1", "assertions": {"pass": 87, "total": 87, "equal": true}, "screenshotsOnDisk": 5, "reportPath": "…", "reportSha256": "…"},
  "totals": {"cards": 6, "assertions": 845, "allEqual": true, "screenshots": 38, "withV39": {"assertions": 932, "screenshots": 43}},
  "unrecognized": [],
  "readOnly": true
}
```

- 索引顺序固定：`chem, bio, yuwen, wuli, shuxue, yingyu`（v40、v41、v42、v43、v44、v45）。
- `verdict` 归一为大写字符串（`PASS` / `FAIL`）；`token` 无则 `null`；`errors.recorded`：报告内**有** `errors` 对象或 `pageErrors/consoleErrors` 字段（含 D3 形态的 `runtime.pageErrors/consoleErrors` 容器）即 `true` 并填值，**全报告无这两个字段才 `false` 且值为 `null`**（不得写 0 或 [] 冒充已记录）。实测：v40/v41（根 `pageErrors/consoleErrors=[]`）、v44（`runtime.pageErrors/consoleErrors=[]`）、v45（`errors={pageerrors:[],consoleErrors:[]}`）＝`true`；**v42、v43 全报告无错误字段＝`false`**（只写「未记录」，不写「0 error」）；`env` 无则 `null`；`checkedAt` 取报告 `checkedAt/runDate/builtAt/finishedAt` 中可用者（记为原值字符串），无则 `null`。
- `screenshotsOnDisk` = 该包 `reports/` 下 `*.png` 实际个数（v40=7, v41=9, v42=5, v43=5, v44=6, v45=6；v39=5）。
- `questions`/`totalScore` 从各包 `data/exam-model-v1.json` 读（取 `questions` 长度与卷面总分；数学总分 150、自评 8 题）；读不到就 `null` 且进 `unrecognized` 说明——不得手编。
- 断言：`packages.length===6`、`allEqual===true`、`assertions` 合计 `845`、`screenshots` 合计 `38`、`withV39` `932/43`、`unrecognized` 长度 0。
- `reports/build-report.json` 至少含：`schema`（自定，如 `p209/build-report/v1`）、`token` `P209_V47_KERNEL_PRECHECK_BUILD`、`version`、`builtAt`（固定值）、`ok:true`、`assertionCount`、`checks[]`、`totals`、`pins[]`（六个 verify 报告 + v39 共 7 个 `{path,bytes,sha256}`，以及六包 `data/exam-model-v1.json` 的 `{path,bytes,sha256}`）、`outputs`（`{path: {bytes, sha256}}`）、`deterministic:true`。
- `build.mjs` **只可写入本包目录**（`data/`、`reports/`、包根 md），不得写六包/总览/其他目录。输出路径用 `import.meta.url` 推导，不依赖 cwd。
- `统一报告契约-v1.md` 写清：契约名、方言表、字段映射、`errors.recorded` 语义（未记录≠0）、只读声明、如何复跑。

## 4. `data/readiness-matrix-v1.json`（C 组）

```json
{
  "schema": "p209/formalization-readiness/v1",
  "version": "v1",
  "generatedAt": "2027-01-02T00:00:00+08:00",
  "basis": "……（依据：总览 v2、v47 统一索引、六包 README/reports、官方核定件、M17 等）",
  "gateLegend": {"G1": "…", "G2": "…", "G3": "…", "G4": "…", "G5": "…", "G6": "…", "G7": "…"},
  "subjects": [
    {
      "key": "wuli", "subject": "物理", "pkg": "v43-物理2026限时模考闭环",
      "formalBaseline": "无（隔离可复跑基线）",
      "gates": {
        "G1": {"status": "blocked", "evidence": "……", "source": "仓库相对路径"},
        "G2": {"status": "hold", "evidence": "……", "source": "……"},
        "G3": {"status": "na", "evidence": "……", "source": "……"},
        "G4": {"status": "hold", "evidence": "……", "source": "……"},
        "G5": {"status": "blocked", "evidence": "……", "source": "……"},
        "G6": {"status": "blocked", "evidence": "……", "source": "……"},
        "G7": {"status": "pass", "evidence": "……", "source": "……"}
      },
      "openItems": ["M17", "U-Multi", "…"],
      "assumptionFlags": ["U-Multi-4/2/0"],
      "blockers": [{"id": "M17", "severity": "P1", "owner": "并行窗", "desc": "……", "next": "……"}],
      "assets": {"figures": 12, "katexSegments": 387, "imagesOnDisk": 0},
      "nextMinimalAction": "……（一步能做完的最小动作，含验收命令或判据）",
      "formalizationApproved": false
    }
  ],
  "ranking": [{"rank": 1, "key": "wuli", "rationale": "……", "blockingGates": ["G1", "G5"], "evidence": "……"}],
  "recommendation": {"primary": "wuli", "why": "……", "second": "…", "notRecommended": ["…"], "caveat": "……"},
  "summary": {"subjects": 6, "formalizationApprovedCount": 0, "gatesPass": {"chem": 0, "bio": 0, "yuwen": 0, "wuli": 0, "shuxue": 0, "yingyu": 0}}
}
```

**硬规则（verify 会逐条查）**：
1. `subjects` 六条，`key` 顺序 `chem, bio, yuwen, wuli, shuxue, yingyu`；每条 `gates` **恰好 G1…G7** 七键。
2. 每个 gate 对象：`status` ∈ `["pass","hold","blocked","na"]`；`evidence` 非空字符串；`source` 为**仓库相对路径且必须真实存在**。
3. **G1 六科均不得 `pass`**（无升正式口令）；`formalizationApproved` 六条全 `false`；`summary.formalizationApprovedCount===0`。
4. `assumptionFlags` 固定：`chem=[]`；`bio=["U-Bio16"]`；`yuwen=["YU-Q10-B(下一阶段)"]`；`wuli=["U-Multi-4/2/0"]`；`shuxue=["U-Multi-6k/n","U-Time-120-登记"]`；`yingyu=["U-Time-100-练习默认","U-Fill","U-Writing","U-Listen-已裁"]`。
5. `openItems` 六条均非空；`chem` 的 `openItems` 必须含 `M17`。
6. `ranking` 恰 6 条、`rank` 覆盖 1..6 不重复、`key` 覆盖六科不重复、`blockingGates` 每项为 `G1..G7` 之一；`recommendation.primary` 必须等于 `ranking` 中 `rank===1` 的 key，且其 `G1.status` 不为 `pass`。
7. `summary.gatesPass[key]` == 该科 `status==="pass"` 的闸门个数；`summary.subjects===6`。
8. `gateLegend` 七键齐全非空；G1…G7 的名称**抄自** `隔离盘点/v46-六科整卷限时模考闭环总览-v2-20270102/六科整卷限时模考闭环总览-v2-20270102.md` §6 队列表（可截短，但须可辨认）。
9. 排序须有证据：`ranking[].rationale` 与 `evidence` 非空且 evidence 提到具体事实（数字/文件/闸门）；**不得**把假设类（U-Time/U-Fill/U-Writing/U-Multi/16 分题）或口径 B 写成「已过闸」。若某科已被否定，写进 `notRecommended`。
10. `assets`：`figures`/`katexSegments` 须能溯源（v43 物理 12 图 387 段、v44 数学 1 图 1298 段、v45 英语 0 图 0 段、v40 化学 0/0、v41 生物 8 图 0、v42 语文 0 图 0；如实测不同以实测为准并在 `预检报告-v1.md` 说明来源）。

`预检报告-v1.md`（人读版）：§0 一页结论 → §1 决策登记摘要（12 条表）→ §2 统一报告契约与六包归一结果（表：方言/断言/截图/errors 是否记录）→ §3 六科 × 七闸门矩阵 → §4 缺口与 blocker 清单（含 M17、v42 A/B、D 系列源瑕疵、图片/公式资产、时长核定性）→ §5 正式化候选排序与论证 → §6 逐科下一步最小动作 → §7 边界与未决 → 状态块（5 行：已用编号/已定粒度/已用词表/已定边界/对齐声明）。**不得写「已升正式」「已过闸**」；每处 PASS 须注明「隔离验收 PASS」。

## 5. `scripts/verify.mjs`（D 组）

- 纯 Node（零依赖、不启 Edge/浏览器、不联网），token `P209_V47_KERNEL_PRECHECK_VERIFY`，末行 `P209_V47_KERNEL_PRECHECK_VERIFY PASS n/n`；**≥120 条断言**，建议 8 步：
  1. 包文件在位与 SPEC 存在（不校验 SPEC 内容）；
  2. 决策登记：schema/version/12 个 required id、layer 固定值、confirmed、topic token、sourceRefs 存在、3 条强制 path 子串、totals 自洽、追加项合法；
  3. 统一索引：6 包与顺序、dialect 归类正确（v40/41 D1、v42 D2、v43/44 D3、v45 D4、v39 D1）、pass==total、合计 845、截图 38、withV39 932/43、`unrecognized` 空、各 `reportSha256/reportBytes` 与磁盘一致、token 字段（v45 有值、其余 null）；
  4. 只读性：`build-report.json` 的 `pins` 与磁盘一致、`ok`、`token`、`deterministic`、`outputs` 哈希与磁盘产物一致；六包 `index.html`/`data/exam-model-v1.json` 存在且字节>0；本包内无 `.html` 交付页（`index.html` 不得存在）；
  5. readiness 结构：§4 硬规则 1、2、4、5、6、7、8；
  6. readiness 纪律：§4 硬规则 3、9、10 + `预检报告-v1.md` 存在、含「未升正式」类声明、不得含「已升正式」；矩阵里 `formalizationApproved` 全 false；
  7. 口径一致：统一索引 totals、readiness `summary`、决策登记 `totals`、`预检报告-v1.md`、`隔离盘点/v46-…v2/六科整卷限时模考闭环总览-v2-20270102.md` 中 845/144/38（或 932/43）交叉一致（文本含关键数字 + 数据文件数值相同）；
  8. 报告自身：`reports/verify-report.json` 字段（token/schema/version/verdict/pass/total/steps/checkedAt）、`reports/build-report.json` 存在、`errors` 记录口径（v42/v43 `errors.recorded===false` 且值为 null；v40/v41/v44/v45 `errors.recorded===true` 且为数组）。
- 目标包定位：`import.meta.url` 推得本脚本位于 `<pkg>/scripts/`；若数据缺则写 FAIL 报告并 exit 2，不抛栈。
- 断言只读六包与总览 v2；**不得**写本包外任何路径。

## 6. 边界（全员遵守）

只写 `回执/P-209/隔离试跑/v47-六科闭环内核预检/`（主对话）与各自 `subagents/v81-*/`（子智能体）。不改 v39—v46 任何文件、不改 `隔离盘点/v45-*` 与 `v46-*`、不改正式三源/正式 schema/样例位/`学业工作台/应用/`/`content/`/法/总表/P-200—P-204。不升正式、不接正式链路、不部署、不打包、不联网、不造数据（读不到写 null 并进 unrecognized）。
