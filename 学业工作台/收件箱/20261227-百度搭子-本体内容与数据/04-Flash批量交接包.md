# 04 · Flash 专项线批量交接包

状态：可交接（目录级流程已试跑 1 卷；公式级 OCR 与异源验收仍属草稿）｜接活方：专项线 FL-S1｜主时限：不占 EXT-C 主时段

## 1. 这一棒只做什么

对 `数据收集/题库与真题/题库/真题卷库/期末-2026-高一上/` 其余既有替代卷做**本地编目**，产出卷级索引、题级定位、答案回链、风险清单。不要把本小样重复计入批量；不要改原 PDF、应用、content、契约、AGENTS，不自动发布或 active。

首批只编目不批量生产学习内容。当前目录实测 32 个 PDF 文件，清单按科目合计 32 个卷包条目；分离答案文件与试题文件要归并，不宣称“32 个 PDF＝32 套独立试卷”。清单依据：`00-清单.md:8-19,21-70`。

## 2. 输入、输出与写权

- 只读输入：上述真题卷目录；本项目 Unit 映射表如需读取，由主线另行指定。
- 每卷输出目录建议：本交付目录的 `flash-batches/<paperId>/`，含 `paper.json`、`items.jsonl`、`issues.jsonl`、`run.json`。
- 汇总输出：`flash-batches/index.jsonl`、`flash-batches/feedback.jsonl`。
- Flash 只写自己批次；主线拥有合并、映射、状态迁移写权；异源验收者不能是当卷转写者。
- 不复制 `sample/` 后覆盖而不换标识；每条 paperId 与 itemId 必须唯一。

## 3. 执行步骤

一、清点：读取 00 清单，按“试题＋答案”归卷；记录 PDF 路径、大小、SHA-256、来源 URL、文件数和页数。遇到清单与文件不符，写 issues，不修改清单。

二、探测：先检查文字层；扫描页在本机渲染。批量公式 OCR 优先评估本机 PaddleOCR / MinerU / Pix2Text，但安装、模型下载、外部服务及数据上传须另行授权。未获授权就用本机已有工具或只做目录级编目。

三、抽结构：识别卷名、学段、学年、科、满分、大题边界、题号、分值、答案起止页。题号连续性只作异常检测，不覆盖原卷跳号事实；若原卷确跳号，记录原号并让验收器例外规则有证据。

四、逐题编目：按 `03-OCR编目小样.md` 字段表写 JSONL。保留跨页、图表、手写、模糊、缺答案、公式风险；`topicTags` 不等于 `unitRefs`。

五、机检：逐卷跑验收命令，再生成汇总。FAIL 不交给主线合并；机检 PASS 也只代表结构合格。

六、异源分流：完整转写、复算、教材节映射是后续不同工位。编目件默认 raw；不满足内容准入必要条件，禁止 active。

## 4. 最小正例／反例数据

正例见 `sample/paper.json` 与 `sample/items.jsonl`：22 题连续、150 分、8 页、答案回页、跨页字段完整、raw 状态明确。

反例：某卷只有 4 页且无答案，却给每题生成“自算答案”并写 `independentReview:true`；或把 `2024-2025_武汉六校_英语_试题.pdf` 与 `_答案.pdf` 写成两个 paperId。两者均打回。

## 5. 验收命令

Git Bash，在 `E:/高中系统工程/学业工作台/收件箱/20261227-百度搭子-本体内容与数据/` 运行：

```bash
# 复跑本小样（已实测 PASS）
python scripts/validate_catalog.py --batch sample --verify-source

# 验收某一 Flash 批次；先只验结构
python scripts/validate_catalog.py --batch flash-batches/<paperId>

# 同机源文件仍可读时，加来源哈希校验
python scripts/validate_catalog.py --batch flash-batches/<paperId> --verify-source
```

PowerShell 等价命令将 `python scripts/...` 原样用于本目录即可。当前验收器只支持单卷，不支持一次全目录；这是有意控制首棒范围。结构通过条件：JSON 可解析、必填字段齐、itemId 唯一、paperId 一致、题号有序、页码有效、分值和等于卷面总分、多选答案为数组、编目件 raw、未伪称异源验收。

注意：现有脚本按“题号从 1 连续”验常规卷；若原卷确有非常规编号，不得改题号迎合脚本，应提交 issue，由主线决定是否扩契约。

## 6. 回传字段（每卷一行 `feedback.jsonl`）

| 字段 | 含义 |
| --- | --- |
| `runId / paperId / operator / startedAt / finishedAt` | 哪次、哪卷、谁做、何时 |
| `status` | `success / failed / blocked` |
| `pdfCount / pageCount / itemCount / scoreTotal` | 规模与结构实测 |
| `textLayerPages / localRenderedPages / ocrEngine / ocrVersion` | 方法可追溯；未 OCR 写 null |
| `validationStatus / validationErrors` | 验收命令结果，不以“运行成功”代替 PASS |
| `sourceOnlyAnswerCount / independentlyReviewedCount` | 区分源卷答案与异源复核 |
| `crossPageItems / figureItems / handwritingPages / unclearPages` | 风险与工作量 |
| `issues[]` | `code, pdfPage, questionNo, detail, severity` |
| `elapsedSec / blocker / samplePath` | 耗时、卡点、可抽查样例 |
| `nextAction` | `repair / transcribe / independent_review / unit_mapping / hold` |

反馈用于升级 Skill 和分流，不用于制造“编目＝掌握／active”的假指标。

## 7. 完成与停止条件

单卷完成＝两份 JSON 数据齐、来源哈希齐、风险不吞、验收 PASS、反馈一行。批次完成＝主线指定范围逐卷有结果或 blocked 原因，禁止用跳过凑完成。

遇以下任一情况停该卷而非猜：文件损坏/加密、页数或题号冲突无法解释、答案无法对应、来源不明、需联网上传、需安装/下载模型、需要改变现有产品或题库。其余独立卷可继续。

## 8. 主线收件时看什么

1. 先跑验收命令，再抽每卷至少 1 个跨页/公式/图表风险项回原页。
2. 抽 10% 卷包核 paperId 归并、题数、分值、答案页；不足 10 卷至少抽 1 卷。
3. 将目录级 raw 与题干转写 drafted、可练习 active 分开计数。
4. 终判归用户；专项线和验收线均不直接合入产品。

## 9. 边界硬断言（2026-12-27 主线收口追加 · 验收线 FL-Q2 打回处置条件②）

- **默认仅本机模式、严禁 cloud 路由**：任何批量子线只用本机渲染／本机文字层／本机 OCR；`ocr_backend` 不得指向任何本机代理转发云端的地址（例如 `qianfanproxy` 一类），出现即整卷 blocked 并停批。
- **机检硬门槛**：每卷 `run.json`（或 `manifest.json`）须显式写 `cloud_requests: 0`、`cloud_pages: []`；主线收件机检 `grep -R "cloud_requests" flash-batches` 只允许 `0`，非 0 一律打回。
- **真值来源不变**：目录级 raw ≠ 可练习；不因「结构 PASS」就 active。
- **参照**：`ocr-work/text-only/` 为一次云端 OCR 越界的原始回执，**只留证、不引用**（见该目录 `只留证不引用.md`）。
