# OCR-Markdown

> 真题与教辅的 Markdown 转换底稿。**不是人工校对版**；引用题面、公式、选项前，先回看同目录 `assets/` 的原页图。

## 当前完成

- **P0 期末-2026-高一上**：19 份，131 页，验收 19/19 PASS。
- 每份 Markdown 都有双页锚：`<!-- page: N -->` 与 `<a id="pN"></a>`。
- 每页都保留原页图：`assets/<原文件名>/pNNN-page.png`。
- frontmatter 均为 `status: draft`，`ocr_engine` 标明文字层或 RapidOCR。

| 学科 | 文件数 | 页数 | 入口 |
| --- | ---: | ---: | --- |
| 化学 | 3 | 21 | [`化学/P0`](化学/P0/) |
| 数学 | 6 | 24 | [`数学/P0`](数学/P0/) |
| 物理 | 1 | 5 | [`物理/P0`](物理/P0/) |
| 生物 | 3 | 21 | [`生物/P0`](生物/P0/) |
| 英语 | 2 | 22 | [`英语/P0`](英语/P0/) |
| 语文 | 4 | 38 | [`语文/P0`](语文/P0/) |

## 验收与打包

- 逐文件验收：[`_reports/P0-验收.csv`](_reports/P0-验收.csv)
- 验收报告：[`_reports/P0-验收报告-2026-12-09.md`](_reports/P0-验收报告-2026-12-09.md)
- 仅 Markdown 打包：[`_reports/P0-Markdown-only-2026-12-09.zip`](_reports/P0-Markdown-only-2026-12-09.zip)
- 批量日志：[`_reports/P0-batch-log.txt`](_reports/P0-batch-log.txt)

## 质量边界

- 扫描页使用 RapidOCR 1.4.4（120 dpi）；数字页使用 PyMuPDF 文字层。
- 公式、上下标、图表题、手写答案仍可能出错；已观察到个别选项变形或漏行。
- 需要精确引用时，以 `assets/` 原页图为准，不根据 OCR 猜字。
- P1 / P2 / P3 尚未开始；P2 中需先修复的损坏文件未处理。
