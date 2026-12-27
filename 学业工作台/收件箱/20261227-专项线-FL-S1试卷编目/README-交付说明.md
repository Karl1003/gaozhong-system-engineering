# 专项线 FL-S1 交付说明 · 高一上期末替代卷批量编目（第 1 批）

- 日期：2026-12-27（晚）
- 执行：专项线（商汤小浣熊，Flash 候选线）
- 输入：EXT-C 回件 `学业工作台/收件箱/20261227-百度搭子-本体内容与数据/`（03 字段表、04 批量交接包、sample/、scripts/validate_catalog.py）
- 输出：本目录 `flash-batches/`（每卷 paper.json / items.jsonl / issues.jsonl / run.json；汇总 index.jsonl / feedback.jsonl）
- 写权：只写本收件包；未改应用、content、法、AGENTS、契约；未打包、未部署、未动安装版与用户数据；未联网、未安装任何 OCR 引擎

## 一、输入基线核对（先核后做）

1. 卷库实测 `数据收集/题库与真题/题库/真题卷库/期末-2026-高一上/`：**32 个 PDF、226 页、6 科**；按「试题＋答案」归并为 **25 个卷包**（语文 8、数学 6、英语 3、物理 1、化学 4、生物 3）。
   - 与交接包表述差异：04 包写「清单按科目合计 32 个卷包条目」，实为 32 个**文件**／25 个**卷包**；本批一律按卷包计数，不把 32 个 PDF 当 32 套独立卷。
2. EXT-C 回件核对：03 字段表、04 交接包、sample/（22 题小样）、`validate_catalog.py` 齐；**缺 manifest.json**（需 EXT-C 或主线补）。
3. 小样复跑：`python scripts/validate_catalog.py --batch sample --verify-source` → **PASS（items=22、scoreTotal=150、errors=[]）**，与本机环境一致。

## 二、方法与口径

- 文字层优先：PyMuPDF 提取文本层；有文字层的卷（化学荆州、各答案页）结构与答案直接取自文本层。
- 扫描页：本机 PyMuPDF 130dpi 渲染后逐页视觉核对，**不做公式级 OCR、不联网、不安装引擎**（PaddleOCR／MinerU／Pix2Text 均未获授权，未使用）。
- 每题字段：题号、题型、分值、定位、小问、topicTags、hasFigure、跨页、答案值＋答案页，全部落 JSONL；`unitRefs` 一律 `[] + unmapped`（不凭题意造 secId）；`contentState` 一律 `raw`，`independentReview=false`、`activeEligible=false`。
- 页码口径：单文件卷记 PDF 页；试题与答案分离的卷用「合并页序」（试题 1—N，答案接续）并在 `pages.pageNumberBasis` 写明；双页拼版扫描的卷记 PDF 页并写明卷面页换算。
- 无答案卷：`answer.value=null`＋`basis:"missing"`，**不自算答案**，进入补料队列。

## 三、本批结果

| 卷包 | 科目 | 题数 | 分值 | 机检 | 说明 |
|---|---|---|---|---|---|
| wh111-g1s-2022-2023-jz-hx | 化学·荆州八县市 | 19 | 100 | **PASS** | 文字层卷；18 题答案行缺失、16 题小问分值不闭合已入 issues |
| wh111-g1s-2022-2023-ja-hx | 化学·江岸区 | 19 | 100 | **PASS** | 一、选择 3×10＋二、选择 4×5＋三、非选择 50 |
| wh111-g1s-2023-2024-lx-hx | 化学·武汉六校 | 19 | 100 | **PASS** | 双页拼版扫描，卷面 8 页/PDF 5 页 |
| wh111-g1s-2022-2023-ja-sw | 生物·江岸区 | 24 | 100 | **PASS** | 20×2＋21—24（14/16/14/16） |
| wh111-g1s-2023-2024-lx-sw | 生物·武汉六校 | 22 | 100 | **PASS** | 18×2＋19—22（14/18/17/15） |
| wh111-g1s-2024-2025-lx-hx | 化学·武汉六校 | 19 | 100 | **FAIL（blocked）** | 全卷无答案，19 题 answer=null；验收器要求 answer 非空 → 契约冲突 |

合计：6 卷包、**122 题、600 分**；5 卷 PASS（103 题／500 分），1 卷 blocked（19 题）。

## 四、需要主线/EXT-C 裁定的两处契约问题

1. **无答案卷无法通过机检**：04 包 §6.2 写「无答案仍可编目，answer 应显式缺失并进入补料队列」，但 `validate_catalog.py` 硬性要求每题 `answer.value` 非空（`line N answer missing`）。本批以 `wh111-g1s-2024-2025-lx-hx` 为实证：其余检查（itemId 唯一、题号连续、paperId 一致、分值合计 100、页码范围、raw 状态、未伪称异源验收）全部通过，仅此一项失败。
   - 建议（供主线裁定，非本线擅改）：扩契约为 `answer.value` 允许 `null` 且 `answer.basis=="missing"`，同时保留 `run.json.sourceOnlyAnswerCount` 与 `index.jsonl.answerMissingCount` 计数；或把无答案卷单列 `no-answer` 验收档。
2. **物理·江岸区 2022-2023 缺页**：PDF 5 页，页脚从 ·4· 直接跳 ·6·，**卷面第 5 页（13 题 6 分、14 题 10 分题干）缺失**，答案页却有 13、14 答案 → 该卷分值无法闭合，本批按 blocked 记录、未编造题干，需补原卷。

## 五、未开工卷包（18 个，均有原因，不是跳过）

| 类别 | 卷包 | 原因 |
|---|---|---|
| 无答案（5） | 生物·六校 2024；数学·华师一 2023；数学·六校 2024；数学·江岸 2024；英语·江岸 2024 | 与上条契约冲突同一原因，等主线裁定后一次跑完 |
| 缺页（1） | 物理·江岸 2022 | 卷面第 5 页缺失 |
| 手写答案（2） | 数学·华师一 2024、数学·外校 2025 | 手写答案需人工逐题核对，超出「目录级」范围，需另定验收口径 |
| 待排（10） | 语文 8 卷（荆州 2022、黄冈 2023、六校 2024、江岸 2024、统考 2024、华师一 2023、江岸 2022、2021 六校）、英语 2 卷（六校 2024、黄冈 2025） | 语文/英语题组结构与分值口径（作文 60 分、多篇阅读、听力）需先由主线确认结构字段写法，避免各卷口径不一 |

- 已由 EXT-C 小样覆盖的 数学·常青联合体 2023-2024 **未重复计入**。

## 六、FL-S2 状态：hold（等样板）

- 主线 T-064 只补了 34 篇必背**原文**（无注释、译文、句式、朗读），尚未给出「注译／句式」的字段规范与样板件；按专项线开工卡「没样板先要样板，不自行开新口径」，本轮不产出候选内容，等主线给样板（建议先定 1 篇样板＋字段表）。

## 七、复跑方式

```bash
cd 学业工作台/收件箱/20261227-专项线-FL-S1试卷编目
python scripts/validate_catalog.py --batch flash-batches/<paperId> --verify-source
python scripts/summarize.py   # 重算 index.jsonl / feedback.jsonl
```

`scripts/validate_catalog.py` 为 EXT-C 原件副本（SHA-256 `7e1966bd…8ac317`，与本包内文件一致），未改一行；`scripts/make_batch.py` 与 `scripts/summarize.py` 为本线新增，只读卷库、只写本包。
