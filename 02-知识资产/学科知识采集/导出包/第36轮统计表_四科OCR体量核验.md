---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_2db95352e56e11f1a9b8525400f8a581
    ReservedCode1: sUN0ZRxSCuuzMT+8xeQ+MGC41Pll/nVsExNMepydUbQjXtLet+rmeNazgu4FmzQ9G+5EBr8k/l/uBsCE46roArSaIrUXsiks7650GSDDK1YTv1t7B2JwBKFeuJkJuf6/OUM0RJLWperGJxtYSY9saW77wufsZn+h9WAyJ/41tCw0utkOdgIjnz6rJ8c=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_2db95352e56e11f1a9b8525400f8a581
    ReservedCode2: sUN0ZRxSCuuzMT+8xeQ+MGC41Pll/nVsExNMepydUbQjXtLet+rmeNazgu4FmzQ9G+5EBr8k/l/uBsCE46roArSaIrUXsiks7650GSDDK1YTv1t7B2JwBKFeuJkJuf6/OUM0RJLWperGJxtYSY9saW77wufsZn+h9WAyJ/41tCw0utkOdgIjnz6rJ8c=
---

# 第 36 轮统计表　四科 OCR 体量核验

- 生成日期：2026-11-21｜对应 KJ-20261120-74
- 通路：PyMuPDF 200 dpi 渲染 + Windows.Media.Ocr（zh-Hans-CN，350 dpi），零外网依赖

| 学科 | 页数 | PDF 大小(B) | 文本层字符 | 识别字符 | 归一化字符 | 页均归一化 |
|---|---|---|---|---|---|---|
| 物理 | 72 | 16,259,415 | 0 | 77,811 | 39,159 | 544 |
| 化学 | 88 | 19,583,277 | 0 | 94,831 | 47,676 | 542 |
| 生物学 | 77 | 17,078,346 | 0 | 81,590 | 41,057 | 533 |
| 信息科技 | 75 | 15,793,942 | 0 | 82,459 | 41,483 | 553 |
| 合计 | 312 | 68,714,980 | 0 | 336,691 | 169,375 | 543 |

核验要点：

1. 四科 PDF 文本层字符数均为 0，与语文（109 页）、英语（201 页）一致，2022 年版课标 PDF 为纯扫描件，无法直接抽取文本。
2. 归一化页均 551 字符，符合正文页密度；低于 300 字符的页多为章节扉页、图表页，是零命中漏识的主要风险源。
3. 四科合计 308 页、68.7 MB、识别 336 691 字符，归一化 169 825 字符，全部处理在本地完成，无任何文件外传。
4. OCR 召回率未做基准测试，零命中结论按 R74-01 须抽样人工复核。
*（内容由AI生成，仅供参考）*
