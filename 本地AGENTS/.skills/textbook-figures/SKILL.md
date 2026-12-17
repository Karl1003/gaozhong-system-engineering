---
name: textbook-figures
description: 用 PyMuPDF 从教材 PDF 逐页裁剪配图（栅格图+矢量图框）成 PNG，并在已有 Markdown 的 <!-- p.N --> 后插 ![图 p.N](images/...)。给教材 Markdown 补配图时使用。
---

# 教材配图抽取与回插

## 规则
- 栅格图：`get_image_info` 取非整页图框（排除整页底图）。
- 矢量图/表格框：`get_drawings` 面积 ≥ 4000 的重叠合并后裁出。
- 150 DPI 裁剪 PNG；< 4 KB 碎片丢弃。
- 输出 `<markdown>/<科目>/images/<书名>/pNNN-K.png`，在 `<!-- p.N -->` 或 `<!-- image-page: N -->` 后插 `![图 p.N](images/<书名>/pNNN-K.png)`。
- 幂等：重跑先删同目录旧 PNG 与旧 `![图 p.` 行，不重复叠图。

## 用法
```powershell
python scripts\\extract_figures.py <pdf> <科目> <markdown根目录> <书名>
```
依赖 `pymupdf`。


