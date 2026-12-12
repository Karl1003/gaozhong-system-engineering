# 文档转 Markdown（本地引擎）

工具箱「格式处理 → 文档转 Markdown」的后端。前端只负责上传与预览，解析全部在本机 Python 进程完成。

## 路由

| 输入 | 主路径 | 说明 |
| --- | --- | --- |
| PDF | PyMuPDF 文字层 + RapidOCR 120dpi | 每页写 `<!-- page: N -->` / `<a id="pN"></a>`，每页导出原页图；扫描页才 OCR；PDF 自带书签时生成可点击目录 |
| DOCX | python-docx | 保留标题层级、列表、表格、图片；OMML 公式转 LaTeX 草稿；脚注集中列在文末 |
| PPTX | python-pptx | 每个 slide 一节，讲者备注写 `> 备注：`，图片导出 |
| EPUB | ebooklib + BeautifulSoup | 按章节分节，图片导出到 assets |
| HTML | BeautifulSoup | 标题 / 段落 / 列表 / 表格 / 本地图片 |
| CSV / TSV | stdlib csv | 输出 Markdown 表格 |
| MD / TXT | stdlib | MD 原样保留；TXT 包成代码块 |
| PNG/JPG/WebP/BMP | RapidOCR | 单页图片 OCR，保留原图 |

## CLI

```powershell
D:\Tools\Python312\python.exe docconvert.py `
  --input "E:\path\试卷.pdf" `
  --outdir "E:\path\out" `
  --anchor both `
  --ocr auto `
  --source-label "试卷.pdf" `
  --force
```

输出：

- `<stem>.md`：Markdown 主文件
- `assets/<stem>/`：PDF 原页图、DOCX/PPTX/EPUB/HTML 图片
- `<stem>.zip`：Markdown + assets 打包
- `result.json`：状态、页数、页锚数、字符数、图片数、警告、耗时

## 验收口径

- PDF：注释页锚数 = HTML 页锚数 = PDF 页数；每页原页图存在；有书签时目录链接指向对应页锚。
- DOCX：标题、表格、图片不丢；OMML 不静默丢失（转不出时在「转换提示」列出）；脚注不丢，集中列在文末。
- PPTX：slide 数 = 页锚数；备注不丢。
- EPUB：章节数 = 页锚数；图片尽量导出。
- 所有输出 `status: draft`，公式、图表、题号必须人工对照原图校对。

## 依赖

已安装于 `D:\Tools\Python312`：`pymupdf`、`rapidocr-onnxruntime`、`python-docx`、`python-pptx`、`beautifulsoup4`、`ebooklib`、`Pillow`、`numpy`。
不依赖 Pandoc、MinerU 或 anydoc；需要更强公式/表格时再按项目评估接入。
