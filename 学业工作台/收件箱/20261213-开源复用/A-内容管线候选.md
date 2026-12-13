# A-内容管线候选（教材/PDF→Markdown · 公式与化学式渲染 · 字体）

> 状态：只读核实；未安装、未 clone 大仓库、未改本项目任何产品文件。
> 核实日期：2026-12-13。数据源：GitHub REST API（`license.spdx_id`、`pushed_at`、`language`、`size`）；API 为 NOASSERTION 的条目回读仓库 LICENSE 文件正文判定；运行时依据取自各仓库 README（github.com 页面）。
> 许可证查不到写「未核实」，不推断为 MIT；仓库名按 API `full_name` 写，不凭记忆拼。

## 目的 / 判据 / 证据

- **目的**：给本地优先的高中学习工作台（8GB 内存老 Windows 机、离线可用、尽量单文件、不依赖云服务）挑可复用开源件，替代自研的 PDF 拆分坐标重建与手写公式排版。
- **判据**：① 许可证 SPDX 从仓库核实；② 最近 push 日期来自 API；③ 每条注明能替掉哪段自研代码；④ 逐条评估 8GB 内存与离线可用性；⑤ 结论分「直接拿 / 只借思路 / 不用」。
- **证据**：17 个仓库元数据经 API 读取；7 个重型管线的 README 关键词（GPU/内存/模型下载/系统依赖）已回读原文；被替换侧脚本行数与路径在本机实测存在。

## 本地被替换对象（本机实测）

- `工具链\工具与脚本\教材拆分\split_textbooks.py`：1012 行，PDF 双栏坐标重建、行级排序、按节切分。
- `工具链\工具与脚本\教材拆分\pagemd.py`：按坐标重建分式、根号、上下标；内置私用区字形映射表（`犅→B` 一类）。
- `应用\scripts\build-textbook.mjs`：57 行，教材数据构建。
- 应用内公式/化学式：手写 HTML/CSS 排版，无统一渲染方案；离子方程式、上下标、可逆号（⇌）、沉淀↓/气体↑未统一覆盖。
- 既有转换另见 `料\教材资产\markdown\scripts\pdf2md.py`（pypdf 7.3.0）：6 本人教版必修一/必修上，101 个 `.md`、788,132 字；公式与插图未抽取（已知缺陷）。
- 已盘点不重复列入：PhET、Livebook、sciencelab3d、circuitjs1、3Dmol.js、Avogadro（见 `20261211-理科实验模拟开源项目\理科实验模拟开源项目清单.md`）。

## 结论：只拿这三个

1. **KaTeX/KaTeX**：替掉应用内手写 HTML/CSS 公式排版（分式、根号、上下标、积分等），dist 静态资源本地 vendor，离线渲染、零运行时依赖。
2. **mhchem/mhchemParser**：配 KaTeX 使用，替掉手写化学方程式/离子式排版；`\ce` 语法转 TeX，覆盖上下标、可逆号、↑↓ 等化学式标记。
3. **lxgw/LxgwWenKai（霞鹜文楷）**：替掉界面中文字体的手写选择；OFL-1.1 允许内嵌捆绑，网页端须用子集 woff2，不整包塞全量 TTF。

## 候选清单

| 项目 | 仓库(owner/repo) | 许可证(SPDX) | 最近 push 日期 | 语言/依赖 | 能替掉本项目哪段手写代码 | 8GB 内存+离线可用性 | 结论 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **MinerU** | opendatalab/MinerU | Apache-2.0（LICENSE.md：Apache-2.0 附加商业阈值与线上署名条款；非商业本地使用不触发阈值） | 2026-12-13 | Python ≥3.11；引擎 ONNX + llama.cpp，可选 `torch`/`full`（PyTorch/vLLM） | 参照其双栏版面、阅读顺序、公式与表格抽取，评估替代 pagemd/split_textbooks 的坐标重建段 | basic ONNX 档模型约 0.8GB、最低 2GB 内存、CPU 可跑；standard/advanced 档需 8–16GB 内存，PyTorch 档建议 GPU/MPS；模型权重首次须联网下载，下完可离线 | 只借思路（重型 Python 栈；8GB 机只能碰 basic 档，与静态工作台定位不贴） |
| **Docling** | docling-project/docling | MIT | 2026-12-12 | Python 3.10+；OCR/VLM 模型按需下载；支持气隙本地执行 | 版面分析、阅读顺序、表格结构、公式识别的参考实现 | 依赖链重（PDF/Office/音频多格式解析器）；模型按需拉取；README 称可本地离线，但整机 Python 栈在 8GB 老机上偏重 | 只借思路 |
| **marker** | datalab-to/marker（原 VikParuchuri/marker，API 重定向至此） | Apache-2.0 | 2026-12-11 | Python；fast/no_ocr 用 Indra ONNX（约 29MB 权重）；balanced 接 Surya VLM，vllm 模式需 NVIDIA GPU | 双栏阅读顺序、表格重建、行级数学 OCR 的参照；同 Python 生态，与 split_textbooks.py 可对接 | fast/no_ocr 纯 CPU 进程内可跑；balanced/vllm 模式需 GPU 或 llama.cpp 服务；ONNX 权重首次下载 | 只借思路（若重做管线，先试 fast 模式；重型模式不进 8GB 机） |
| **PyMuPDF4LLM** | pymupdf/pymupdf4llm | AGPL-3.0 | 2026-12-12 | Python；PyMuPDF 封装，无 ML 模型 | 文本层抽取/分块的轻量替代 | 内存友好、无模型；但 README 自述该包已弃用，4llm 代码并入 pymupdf-2.x，`pymupdf4llm` 包将来停用；AGPL 强传染 | 不用（许可传染 + 仓库弃用） |
| **pdfplumber** | jsvine/pdfplumber | MIT | 2026-11-21 | Python；基于 pdfminer.six；纯字符/矩形/线条坐标 + 表格抽取，无模型、无 OCR | 可替掉 pagemd/columns.py 里自写的字符坐标、框线与表格识别段；双栏排序、字形修复仍留自研 | 纯 Python，无模型权重，可离线；8GB 无压力；不做公式复原、不识别私用区字形 | 直接拿（备选）：仅替换坐标/表格抽取层；与现有 pypdf 管线并存评估 |
| **unstructured** | Unstructured-IO/unstructured | Apache-2.0 | 2026-12-12 | Python；系统依赖 Tesseract、Poppler、LibreOffice、libmagic；Docker 镜像优先 | 通用文档分区/分块的 ETL 参照 | 系统依赖链重，Windows 需 conda；Docker 优先，不贴合单文件离线工作台；部分解析器走后端服务 | 不用 |
| **pdfminer.six** | pdfminer/pdfminer.six | MIT | 2026-11-23 | 纯 Python；底层 PDF 布局、对象位置、文本解析，无表格工具 | pdfplumber 的底层；坐标口径与字符定位参照 | 轻量、无模型、可离线；表格与调试能力需上层库补 | 只借思路（能力已被 pdfplumber 覆盖） |
| **KaTeX** | KaTeX/KaTeX | MIT | 2026-12-11 | TypeScript 编译 JS；零运行时依赖；dist 含 CSS 与字体文件 | 替掉应用内手写 HTML/CSS 公式排版（分式、根号、上下标、积分、希腊字母）；可 Node 端预渲染成 HTML | dist 静态资源本地 vendor 即可离线；无服务端、无模型；CSS+字体必须一并打包 | **直接拿** ✅ |
| **mhchemParser** | mhchem/mhchemParser | Apache-2.0（LICENSE.txt 正文核实；GitHub API license 字段为 NOASSERTION） | 2023-08-14 | TS/JS，提供 dist/esm；把 `\ce`/`\pu` 语法转 TeX，供 KaTeX/MathJax 下游排版 | 替掉手写离子方程式、化学式上下标、可逆号、沉淀↓/气体↑的化学排版 | 纯 JS 解析器，无模型、可离线；上游 2023-08 后无 push，语法版本 4.2.2 稳定；接入前须实测 `\ce{... <=> ...}` 可逆号与 ↑↓ 输出 | **直接拿** ✅（与 KaTeX 配套；KaTeX 侧需确认 mhchem 扩展加载方式） |
| **MathJax** | mathjax/MathJax | Apache-2.0 | 2026-07-03 | JavaScript；组件目录大；默认从 CDN 取字体范围，自托管需改 loader paths | 公式渲染备选引擎；可达性（屏幕阅读器、表达式 explorer）强于 KaTeX | 可离线自托管，但需裁剪组件目录、改字体路径配置；整体体积与配置量大于 KaTeX | 只借思路（KaTeX 先行；可达性需求上来后再评估） |
| **ChemPy** | bjodah/chempy | BSD-2-Clause | 2026-10-21 | Python，依赖 SymPy；计量配平、动力学、物种分布 | 若将来做配平题自动判分，可作后端参照；不产出浏览器排版 | 服务端 Python 库，本项目前端工作台不跑 Python；无浏览器渲染路径 | 不用（场景不符） |
| **smilesDrawer** | reymond-group/smilesDrawer | MIT | 2026-12-11 | JavaScript；canvas/SVG 绘制 SMILES 结构，无服务端 | 有机分子结构图绘制（SMILES→结构树） | 纯 JS、离线可跑；但必修一不教 SMILES，教材反应式是化学方程式，不是结构树 | 不用（本轮场景不符；留作将来有机化学模块备选） |
| **pix2tex（LaTeX-OCR）** | lukas-blecher/LaTeX-OCR | MIT | 2025-01-18 | Python/PyTorch；ViT 编码器 + Transformer；权重首次运行自动联网下载 | 公式截图→LaTeX 的 OCR 参照；对应「教材公式未抽取」缺口 | CPU 可跑但慢；权重须联网下载；上游约两年未更新；GUI/API 另带截图工具与 Docker 依赖 | 不用（8GB + 首次联网下载 + 停更） |
| **UniMERNet** | opendatalab/UniMERNet | Apache-2.0 | 2025-09-28 | Python/PyTorch；conda 环境；权重 tiny 441MB / small 773MB / base 1.3GB，HF 或 ModelScope 下载 | 公式图片→LaTeX 的 OCR 参照 | 权重体积大，CPU 推理偏重；首次必须联网拉模型；栈为 conda + PyTorch，8GB 机吃紧 | 不用（模型体积/内存/联网下载） |
| **霞鹜文楷** | lxgw/LxgwWenKai | OFL-1.1 | 2026-11-26 | 字体（仓库构建脚本为 Python）；TTF 发布于 Release，网页端须子集化 woff2 | 替掉界面中文字体的手写选择，统一正文/卡片字体栈 | 桌面端装 TTF；网页嵌入必须子集化，全量 TTF 不进产品包；OFL 允许捆绑再分发但须附 OFL.txt；保留名称「霞鹜/LXGW」受限 | **直接拿** ✅（网页先用子集 woff2；不再单独引第三方在线字体） |
| **思源黑体** | adobe-fonts/source-han-sans | OFL-1.1（LICENSE.txt 正文核实；API 字段 NOASSERTION） | 2025-06-25 | 字体；git 仓库约 20.7GB（API size，含历史/全部字重） | 正文黑体备选，文楷不适用时的兜底 | 全量包巨大，网页必须子集；先文楷，黑体仅作备选登记 | 只借思路 |
| **思源宋体** | adobe-fonts/source-han-serif | OFL-1.1（LICENSE.txt 正文核实；API 字段 NOASSERTION） | 2024-07-30 | 字体；git 仓库约 15.8GB（API size） | 正文宋体备选 | 同黑体，须子集；2024-07 后无 push | 只借思路 |

## 不推荐与原因

- **pymupdf/pymupdf4llm**：AGPL-3.0 强传染，与本项目许可口径冲突；且仓库已弃用，4llm 功能并入 pymupdf-2.x， standalone 包将来停用。
- **Unstructured-IO/unstructured**：系统依赖链重（Tesseract、Poppler、LibreOffice、libmagic），Docker 镜像优先，Windows 下要走 conda；部分分区能力依赖后端服务，不符合离线单文件定位。
- **bjodah/chempy**：Python + SymPy 服务端库，做配平/动力学/物种分布，不产出浏览器排版；前端工作台用不上，将来配平判分再议。
- **reymond-group/smilesDrawer**：只画 SMILES 分子结构；必修一化学不出现 SMILES，反应式排版由 mhchem 覆盖，结构树不是本轮需求。
- **lukas-blecher/LaTeX-OCR（pix2tex）**：PyTorch 权重首次运行自动联网下载，CPU 推理慢；2025-01 后停更；8GB 老机不具备跑 ViT 模型的余量。
- **opendatalab/UniMERNet**：权重 441MB–1.3GB 须联网下载，conda + PyTorch 栈重，CPU 推理 8GB 内存吃紧；本轮不引入模型类 OCR。
- **mathjax/MathJax**：可自托管但组件目录大、默认走 CDN 字体范围需改路径配置；KaTeX 已覆盖本轮公式需求，不并行引第二套引擎。
- **adobe-fonts/source-han-sans / source-han-serif**：全量仓库 20.7GB / 15.8GB，网页必须子集化后才能用；宋体 2024-07 后无 push；先文楷，两款仅登记备选。
- **docling-project/docling**：Python 依赖链 + 按需下载 OCR/VLM 模型，8GB 老机偏重；价值在多格式解析，本轮只处理已转出的 Markdown，不回炉重做管线。
- **opendatalab/MinerU**：standard/advanced 档需 8–16GB 内存，模型 0.8–3GB 首次下载；整套 Python 引擎栈与静态工作台定位不贴；仅在教材回炉重抽时再评估 basic ONNX 档。
- **datalab-to/marker**：balanced/vllm 模式需 GPU 或 llama.cpp 服务；fast/no_ocr 虽可 CPU，但作为 Python 管线接入成本高于现有自研脚本现状，本轮不替换。

## 核实口径与未做项

- 许可证：优先 GitHub API `license.spdx_id`；NOASSERTION 条目回读 LICENSE/LICENSE.md/LICENSE.txt 正文判定（MinerU、Source Han 两款、mhchemParser 属此类）；正文与 API 不一致时以 LICENSE 文件为准。
- 最近 push：API `pushed_at`，本地时区记录；不是 release 日期。
- 语言/依赖：API `language` 为主，依赖项取自 README；未读取 `package.json`/`requirements.txt` 逐版本核对。
- 未做：clone 仓库、安装依赖、下载模型权重、在本机跑转换或渲染；浏览器 vendor 体积、8GB 实际内存占用、中文公式与化学式渲染质量均标注为待实测，不在本表下结论。
- 范围边界：本轮只覆盖「PDF→Markdown 管线、公式/化学式渲染、公式 OCR、中文字体」；学习机制/编排类候选见 `B-学习机制与编排候选.md`；实验模拟类见 20261211 清单，不重复。
