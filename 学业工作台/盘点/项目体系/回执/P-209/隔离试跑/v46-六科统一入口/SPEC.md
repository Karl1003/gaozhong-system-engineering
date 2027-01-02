# SPEC · v46 六科限时模考统一入口（隔离样板索引页）

> 项目：P-209 应试专项冲刺 ｜ 第80棒 ｜ 版本：`v46-liuke-entry-v1`
> 状态：**隔离样板索引页**（只读索引六科隔离样板，不改它们；未升正式、未接正式链路、未部署、未打包）。
> 主对话 2027-01-02 裁定（用户授权按系统工程五步三刀自行裁定）：**双形态过渡 + 化学样板先行 + 六科规则分层**——不把未核假设批量固化进正式 schema。

---

## 0. 一句话定位

一页把六科「整卷限时模考 + 回炉复测」隔离样板串起来的**统一入口**（单文件离线 HTML + 数据清单）：
每科一张卡片（科目 / 卷别 / 题量 / 总分 / 时长 / 自动判分 / 自评 / 回炉规则 / 状态 / 待核假设 / 验收 PASS），点「进入模考」用**相对路径**跳转到对应隔离样板的 `index.html`；页底写清 2027-01-02 裁定（双形态过渡、化学样板先行、规则分层）与七闸门队列。

---

## 1. 六科卡片数据（唯一事实源 = 各包 `data/exam-model-v1.json` + `reports/verify-report.json`，build 期读取并断言，不得手编）

| # | 卡片 key | 科目 | 样板目录（相对 v46 包） | exam.id | 题量 | 总分 | 时长 | 自动判分 | 自评 | verify（pass/total） | 状态 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `chem` | 化学 | `../v40-化学2024回炉复测闭环/index.html` | HB-016-2024-chem | 19 | 100 | 75 分钟 | 15 题 45 分 | 4 题 55 分 | 109/109 | 隔离基线（前身 v39 87/87）；**HB-016 另保持 v2-split 正式样板**（D4 并行窗 `v44-化学2024正式化`，不计入本页六卡） |
| 2 | `bio` | 生物 | `../v41-生物2026限时模考闭环/index.html` | HB-006-2026-bio | 22 | 100 | 75 分钟 | 18 题 36 分 | 4 题 64 分（16 分/题显示假设） | 102/102 | 隔离可复跑基线（未升正式） |
| 3 | `yuwen` | 语文 | `../v42-语文2026限时模考闭环/index.html` | HB-002-2026-yuwen | 22 | 150 | 150 分钟 | 9 题 27 分（口径 A，冻结） | 13 题 123 分 | 103/103 | 隔离可复跑基线（**冻结**）；Q10 已由用户裁定口径 B（multi-exact 10 题 30 分 / 12 题 120 分），候选 `../v42-语文Q10口径对齐候选/` 108/108 **单列不计入六科统计** |
| 4 | `wuli` | 物理 | `../v43-物理2026限时模考闭环/index.html` | HB-005-2026-wuli | 15 | 100 | 75 分钟 | 10 题 40 分（单选 7×4 + 多选 3×4 部分 2） | 5 题 60 分 | 220/220 | 隔离可复跑基线（未升正式） |
| 5 | `shuxue` | 数学 | `../v44-数学2026限时模考闭环/index.html` | HB-001-2026-shuxue | 19 | 150 | 120 分钟 | 11 题 58 分（单选 8×5 + 多选 3×6，部分分 6k/n 为隔离假设） | 8 题 92 分 | 218/218 | 隔离可复跑基线（未升正式）；120 分钟可引《20261231-湖北高考六科考试时长官方核定.md》**只作依据登记、不改冻结 v44** |
| 6 | `yingyu` | 英语 | `../v45-英语2026非听力限时模考闭环/index.html` | HB-003-2026-yingyu | 47 | 120 | 100 分钟（练习默认、非官方） | 35 题 65 分 | 12 题 55 分 | 93/93 | 隔离可复跑基线（未升正式）；**不含听力 30 分 · 裁剪卷 120 分 · 47 题 · 回忆版 · 非官方全卷** |

- 合计（六卡）：题量 19+22+22+15+19+47 = **144**；断言 109+102+103+220+218+93 = **845**。
- 另：化学前身 v39 87/87 → 七包合计 **932** 断言（v39 87 + v40 109 + v41 102 + v42 103 + v43 220 + v44 218 + v45 93）；截图 43 张（7 包）。
- 时长口径：化学 75 / 生物 75 / 物理 75 / 语文 150 为源卷或前序包口径；数学 120 分钟有官方核定件可依据；英语 100 分钟为**练习默认、非官方**。
- 每卡的「待核假设」文案（至少列）：
  - chem：无（题源 2024 HB-016；正式样板在 v2-split，另行 D4）
  - bio：非选择题 4 题均分 16 分/题为显示假设（`scoreNote`）
  - yuwen：Q10 口径 B 待正式落地（题库 D2 / v29 pack / 验收基线）；作文 60 分整题自评
  - wuli：多选题部分分固定 4/2/0 为假设；详解辅助图不取（U-Vis）
  - shuxue：多选 6k/n 为隔离练习假设；填空 3 题整题自评（U-Fill）；详解辅助图不取（U-Vis）
  - yingyu：100 分钟为练习默认非官方；语法填空/写作整题自评（U-Fill / U-Writing）；`##` 并列答案；无听力 30 分（无音频已裁，不补不造）

## 2. 页面结构与 DOM 契约（verify 静态断言，class 名不得改）

- 单文件 `index.html`（离线、`file://` 可开、无外链、无 fetch/XHR、无 KaTeX、无图 `figure=0`）。
- 顶部横幅：`六科限时模考统一入口 · 双形态过渡 · 化学样板先行 · 六科规则分层（v46 · 隔离样板索引）`。
- `#entry-app`
  - `#ruling-block`：2027-01-02 裁定 3 条，文本含连续子串 `双形态过渡`、`化学样板先行`、`六科规则分层`、`不批量升正式`。
  - `#subject-grid`：`section.subject-card[data-subject="chem|bio|yuwen|wuli|shuxue|yingyu"]` **6 张**；每张含：
    - `h3.card-title`：科目 + 卷别（含年份、编号，如 `化学 · 2024 HB-016`）
    - `dl.card-facts`：题量 / 总分 / 时长 / 自动判分 / 自评 / 回炉规则（`R2_RELEARN 本地回炉`）/ 状态 / 待核假设
    - `p.card-verify`：`verify PASS 109/109` 形式（数字来自报告）
    - `a.enter-link[href="../v??-…/index.html"][data-pkg="v??-…"][data-subject]`：文本 `进入模考 →`；`target="_blank"` 不需要（同标签跳转即可，verify 用 CDP 导航）
    - 卡片根节点带 `data-pkg`、`data-token`（该包 verify token/报告标记）、`data-pass`、`data-total`
  - `#rule-layer`：`div.rule-item[data-rule]` **≥ 7 条**（至少 `U-Time-shuxue`、`U-Time-yingyu`、`U-Multi`、`U-Bio16`、`U-Fill-Writing`、`U-Vis`、`U-Listen`、`YU-Q10` 任意 ≥7），每条 `规则名 ｜ 现状 ｜ 处置`；文本含 `练习默认、非官方`、`隔离练习假设`、`只登记`。
  - `#total-block`：`.total-assertions` 文本含 `845`；`.total-questions` 含 `144`；并说明 `七包含 v39 前身 = 932`。
  - `#seven-gates`：七闸门队列 ≥7 条（`li.gate-item`）。
  - `#external-link` / `<script src>` / `<link href="http…">` → **0**；页面文本不出现 `http://`、`https://`。

## 3. 数据清单 `data/entry-manifest-v1.json`

```
{schema:"p209/entry-manifest/v1", version:"v46-liuke-entry-v1", builtAt:"2027-01-02",
 ruling:{date:"2027-01-02", route:"双形态过渡 + 化学样板先行 + 六科规则分层", items:[...3 条...]},
 cards:[{key, subject, title, pkg, examId, href, indexBytes, indexSha256, questions, totalScore,
         durationMinutes, durationNote, autoCount, autoScore, selfCount, selfScore, reviewRule,
         status, statusTag, assumptions:[...], verify:{reportPath, schema, token, pass, total, verdict, createdAt}}...6],
 rules:[{id, name, status, handling}...], totals:{cards:6, questions:144, assertions:845, assertionsWithV39:932, screenshots:43},
 sevenGates:[...]}
```
- 每张卡 `verify.pass==verify.total` 且 verdict/结果 PASS；`indexBytes`/`indexSha256` = 目标 `index.html` 实测。build 期如任一目标缺失、报告不是 PASS → 报错退出非零。

## 4. 构建脚本 `scripts/build.mjs`

- 从本 SPEC 的六卡清单出发（路径相对 v46 包 `..`），逐一读目标包的 `data/exam-model-v1.json`（取题量/分值/时长/自动/自评/`scoreNote`/待核字段）与 `reports/verify-report.json`（**兼容三代 schema**：v39—v41 `p209/exam-runtime-report/v1`（`assertions`/`passed`/`result`）；v42 `p209/exam-verify-report/v1`（`assertions`/`assertionsPassed`/`result`）；v43—v45 `p209/exam-verify-report/v1`（`assertions`/`assertionsPassed`/`ok` 或 `pass`/`total`/`verdict`））→ 得 `pass/total/verdict`；`passed==assertions`（或 `verdict=PASS`）才算 PASS，否则退出非零。
- `v42-语文Q10口径对齐候选` 与 `v44-化学2024正式化` **不进六卡**（仅裁定说明文字提及，链接数为 6）。
- 输出：`index.html`（单文件离线，包根）、`data/entry-manifest-v1.json`、`reports/build-report.json`（含六卡数据、断言条数、`externalLinks:0`、`figure:0`、输出字节+sha256、`katexRendered:0`）；构建断言 ≥40 条；两次构建哈希一致（确定性，不用 Date.now）。
- 控制台末行：`P209_V46_LIUKE_ENTRY_BUILD OK`。

## 5. 验收脚本 `scripts/verify.mjs`（Edge 无头 1280×980 `file://`，token `P209_V46_LIUKE_ENTRY_VERIFY`）

静态 + 运行态 8 步（断言 ≥50 条，不得放宽）：
- **step1 静态结构**：`section.subject-card` = 6；`a.enter-link` = 6；`#ruling-block` 含四条裁定串；`div.rule-item` ≥ 7；`li.gate-item` ≥ 7；`.total-assertions` 含 `845`、`.total-questions` 含 `144`；`figure` = 0；`katexRendered` = 0；无 `http://`/`https://` 文本、无 `<script src`、无 `<link rel="stylesheet" href="http`；`undefined`/`NaN`/`[object Object]` 不出现。
- **step2 链接可达 6/6（文件层）**：每个 `href` 相对 v46 包解析 → 文件存在、字节 = manifest `indexBytes`、sha256 一致；`data-pkg` 与 href 目录一致；`data-pass/data-total` 与卡片文本一致。
- **step3 目标报告 PASS 6/6（证据层）**：每个目标包 `reports/verify-report.json` 的 PASS 与 manifest 一致；其中 化学 109/109、生物 102/102、语文 103/103（口径 A 冻结；候选 108/108 不在六卡）、物理 220/220、数学 218/218、英语 93/93。
- **step4 Edge 打开入口**：title 含 `六科限时模考统一入口`；`document.querySelectorAll('section.subject-card').length==6`；6 张卡可见；六科名 `化学/生物/语文/物理/数学/英语` 全在；英语卡文本含 `不含听力 30 分`、`120 分`、`47 题`、`回忆版`、`非官方全卷`；0 page/console error；截图 `reports/edge-entry.png`。
- **step5 逐卡点击导航 6/6（运行态）**：依次点击 `a.enter-link[data-subject=…]` → 页面跳转到目标 `index.html`（`location.pathname` 以目标目录名结尾）→ 新页面 document.title 非空且含对应科名/编号关键字（化学 `化学`、生物 `生物`、语文 `语文`、物理 `物理`、数学 `数学`、英语 `英语`）→ 0 pageerror；`history.back()` 回入口。截图 `reports/edge-after-nav-yingyu.png`（英语目标页）与 `reports/edge-entry-cards.png`（入口卡片区）。
- **step6 无外链运行态**：入口页 `document.querySelectorAll('a[href^="http"], link[href^="http"], script[src^="http"], img[src^="http"]').length==0`；`performance.getEntriesByType('resource').filter(r=>/^https?:/.test(r.name)).length==0`。
- **step7 与 manifest 一致**：页面六卡文本的题量/总分/时长/自动/自评/verify 数字与 `data/entry-manifest-v1.json` 逐项一致（6×6=36 项）。
- **step8 报告与截图**：写 `reports/verify-report.json`（含 `token`、`verdict`、`pass`、`total`、`steps`、`screenshots`、`env:{edgeVersion,viewport}`、`errors`、`checkedAt`）；末行 `P209_V46_LIUKE_ENTRY_VERIFY PASS <n>/<n>`；失败非零退出写 FAIL 报告。
- 截图 ≥3 张：`edge-entry.png`、`edge-entry-cards.png`、`edge-after-nav-yingyu.png`（不强制 6 张）。

## 6. 禁止

- 不改六个样板包任何文件（只读）；不改 `v42-语文Q10口径对齐候选`、`v44-化学2024正式化`；不改正式源 / 正式 schema / 样例位 / `应用/content/法/总表` / P-200；不升正式新科、不接正式链路、不部署、不打包。
- 子智能体只写各自 `subagents/v80-*/`；最终集成由主对话做并复跑 verify。
- 页面不写「已升正式」「已全量正式化」等越权表述；化学卡只写「HB-016 保持 v2-split 正式样板（D4 并行窗）」，其余五科写「隔离可复跑基线（未升正式）」。
