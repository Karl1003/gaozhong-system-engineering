# summary · p407-verify（P-407 外部情报待核项第二轮只读补核）

> 父项目：P-400 ｜ 对象：P-407 外部情报草案（`回执/P-407/subagents/intel-scan/外部情报台账.md`、`summary.md`）的 3 个待核项
> 日期：2026-12-28 ｜ 性质：只读复核；**未下载、未安装、未 clone、未改产品/content/法/状态**
> 写权范围：`学业工作台/盘点/项目体系/回执/P-400/subagents/p407-verify/`（仅本目录三件）
> 读取通道说明：`raw.githubusercontent.com` 本机域名解析失败（Could not resolve URL hostname），改走 `github.com` 页面与 `api.github.com` contents API（base64 解码读原文）；每条结论均标注实际读取的 URL 与日期（均为 2026-12-28）。

## 一、总览

| 编号 | 待核项 | 结论 | 一句话依据 |
|---|---|---|---|
| V-01 | EduGraph 数据许可是否确为 CC BY-SA 4.0、代码是否 Apache-2.0 | **已核** | 仓库根 `LICENSE`=Apache 2.0 全文；`LICENSE-DATA` 解码=CC BY-SA 4.0 全文；README「Code: Apache-2.0 / Public data: CC BY-SA 4.0」；DATA_CARD 同口径 |
| V-02 | EduGraph 数据包 v0.34.0 是否有可核 SHA-256 | **已核（值）；tarball 本地重算=待核** | `data/edugraph-v0.34.0.tar.gz.sha256` 存在且内容与 `DATA_CARD.md` 一致；未下载 tarball，未自行重算哈希 |
| V-03 | ts-fsrs 对 Node.js 版本要求是否 ≥ 24.0.0 | **已核** | README 原文「ts-fsrs v6 and @open-spaced-repetition/binding require Node.js >=24.0.0」；根/`packages/fsrs`/`packages/binding` 三份 package.json 的 `engines.node` 一致 |
| V-04 | MarkItDown README 中 OCR 插件、Azure 服务/费用/合规边界原文要点 | **已核（README 范围内）；合规边界（数据驻留/服务条款）=待核** | README 有 OCR 插件、Azure DI/CU 费用原文；README 未含数据驻留/合规认证/服务条款表述 |

---

## 二、逐项核验

### V-01 · EduGraph 许可（数据 CC BY-SA 4.0 / 代码 Apache-2.0）—— 已核

**读取来源（2026-12-28）**
- `https://github.com/OpenRaiser/EduGraph`（仓库页 + README 渲染）
- `https://github.com/OpenRaiser/EduGraph/blob/main/LICENSE`（LICENSE 文件页）
- `https://api.github.com/repos/OpenRaiser/EduGraph/contents/LICENSE-DATA`（contents API，base64 解码）
- `https://github.com/OpenRaiser/EduGraph/blob/main/DATA_CARD.md`（DATA_CARD 渲染）

**原文要点**
1. README「Licensing & Links」：**Code: Apache-2.0**；**Public data: CC BY-SA 4.0**。
2. 仓库根 `LICENSE`：Apache License, Version 2.0, January 2004 全文（202 行 / 11.1 KB），含第 1–9 条与 APPENDIX。
3. 仓库根 `LICENSE-DATA`（20,138 字节，git blob sha `2d58298e6eda10e7204abb52722efbc840db2390`）：解码为 **Creative Commons Attribution-ShareAlike 4.0 International** 全文；第 3 条含 Attribution（3(a)）与 ShareAlike（3(b)）条件；第 4 条为 Sui Generis Database Rights（提取/再利用/共享全部或实质部分内容；含实质部分的数据库为 Adapted Material）。
4. `DATA_CARD.md`「License and Attribution」表：
   - Structured public data → Creative Commons Attribution-ShareAlike 4.0 International（`LICENSE-DATA`）
   - Explorer & CLI code → Apache 2.0（`LICENSE`）
   - Textbook body content & cover artwork → 仍归各自出版社/权利人（`web/assets/covers/NOTICE.txt`）
   - Source attribution → `docs/SOURCES.md`
5. 仓库页元数据：Licenses 显示 Apache-2.0 (code), CC BY-SA 4.0 (data)。

**与草案比对**：与 intel-scan 台账 INT-20261228-02「代码 Apache-2.0；公开数据 CC BY-SA 4.0」一致；本轮补齐了「许可原文文件级」证据（`LICENSE` 与 `LICENSE-DATA` 均已实际读到全文）。
**注意（使用边界，来自原文）**：教材正文与封面图不随 CC BY-SA 覆盖（属出版社）；数据借用须署名 + 相同方式共享；第 4 条把「含实质部分的数据库」纳入 Adapted Material。

---

### V-02 · EduGraph 数据包 v0.34.0 的 SHA-256 —— 已核（文件存在、三处一致）；本地重算待核

**读取来源（2026-12-28）**
- `https://github.com/OpenRaiser/EduGraph/tree/main/data`（目录列表）
- `https://github.com/OpenRaiser/EduGraph/blob/main/data/edugraph-v0.34.0.tar.gz.sha256`
- `https://github.com/OpenRaiser/EduGraph/blob/main/DATA_CARD.md`
- `https://api.github.com/repos/OpenRaiser/EduGraph/contents/data/release.json`

**原文要点**
1. `data/` 目录含 3 个文件：`edugraph-v0.34.0.tar.gz`、`edugraph-v0.34.0.tar.gz.sha256`、`release.json`。
2. `.sha256` 文件（1 行，90 字节）内容：
   `8775f24aced94602d8295a4a7993add0ee2cf43f51336963dc712248dd555fbd  edugraph-v0.34.0.tar.gz`
3. `DATA_CARD.md`「Release Identity」：Dataset version `0.34.0`（schema_version `k12-graph/0.1`）；Immutable archive `edugraph-v0.34.0.tar.gz`；**SHA-256 `8775f24aced94602d8295a4a7993add0ee2cf43f51336963dc712248dd555fbd`** —— 与 `.sha256` 文件一致。
4. README 基准段：数据打包为 **SHA-256-verified local data package**；仓库结构注释 `data/ # Git-locked v0.34.0 release package (.tar.gz + .sha256)`。
5. `DATA_CARD.md`「Programmatic Query Contract」：零依赖 CLI（`npm run query`）与 `openRelease()` SDK 在加载前**校验固定版本归档的 SHA-256**。
6. `data/release.json`（159 字节，解码）：`{"version":"0.34.0","sourceViews":"source-views-v0.34.0","publicationStatus":"public-preview","expansionStatus":"machine-reviewed-resources"}`。

**结论与缺口**
- 已核：v0.34.0 数据包**有**公开可核的 SHA-256，值为 `8775f24aced94602d8295a4a7993add0ee2cf43f51336963dc712248dd555fbd`，`.sha256` 文件与 `DATA_CARD.md` 两处一致。
- **待核**：本轮受「不下载」约束，未取 tarball 本体、未在本地 `sha256sum` 重算；「值正确」仅基于仓库内两处公开声明一致。后续若实际取包，须按该值校验后再用。
- 附注：`publicationStatus: "public-preview"` —— 使用前须知其为公开预览状态。

---

### V-03 · ts-fsrs 对 Node.js 版本要求（是否 ≥ 24.0.0）—— 已核

**读取来源（2026-12-28）**
- `https://github.com/open-spaced-repetition/ts-fsrs`（仓库页 + README 渲染）
- `https://github.com/open-spaced-repetition/ts-fsrs/blob/main/package.json`（monorepo 根）
- `https://api.github.com/repos/open-spaced-repetition/ts-fsrs/contents/packages/fsrs/package.json`（发布包 `ts-fsrs`）
- `https://api.github.com/repos/open-spaced-repetition/ts-fsrs/contents/packages/binding/package.json`（`@open-spaced-repetition/binding`）
- `https://api.github.com/repos/open-spaced-repetition/ts-fsrs/contents/packages`（目录列表）

**原文要点**
1. README「Installation」：**"ts-fsrs v6 and @open-spaced-repetition/binding require Node.js >=24.0.0."**
2. 根 `package.json`（monorepo，private）：`"license": "MIT"`；**`"engines": { "node": ">=24.0.0" }`**；`packageManager: pnpm@12.14.0+sha512...`；workspaces 含 `packages/*`、`packages/binding/npm/*`。
3. `packages/fsrs/package.json`（实际发布包，4,689 字节，sha `55315de19507ab1fd7d88034dc8ffe97f1400a14`）：`name: ts-fsrs`；`version: 6.0.1`；`license: MIT`；**engine: Node `>=24.0.0`**；`exports` 含 `./models/fsrs-3` 到 `./models/fsrs-7`（3、4、4dot5、5、6、7 六个模型子路径）。
4. `packages/binding/package.json`（2,879 字节，sha `c8c689dada0fac6e914616b5116760f268e0813b`）：`name: @open-spaced-repetition/binding`；`version: 0.6.3`；`license: MIT`；**`"engines": { "node": ">=24" }`**；napi targets 含 `x86_64-pc-windows-msvc` 等 11 个平台。
5. 仓库页统计：933 stars、82 forks、MIT license；README：`DefaultScheduler()` 默认 FSRS-7，`preview()` 返回四种评级结果，`review()` 返回 `{ card, revlog }` 且不改入参（与草案一致）。

**结论**：草案「v6 与 binding 要求 Node.js ≥ 24.0.0」**属实**，且发布包与根仓两处 `engines` 一致（根/fsrs 写 `>=24.0.0`，binding 写 `>=24`）。
**待核（非公开页可查）**：本项目当前运行时的 Node 版本是否满足 ≥ 24（本轮无 shell/运行时核对权限，未查）；不属公开来源可核项，留待主对话或有写权者用 `node -v` 核。

---

### V-04 · MarkItDown README：OCR 插件、Azure 服务/费用/合规边界 —— 已核（README 范围）；合规边界待核

**读取来源（2026-12-28）**
- `https://github.com/microsoft/markitdown`（仓库页 + README 渲染）
- `https://api.github.com/repos/microsoft/markitdown/contents/packages/markitdown-ocr/README.md`（OCR 插件 README，7,713 字节）

**原文要点（README 正文）**
1. **OCR 插件 `markitdown-ocr`**（README「markitdown-ocr Plugin」节）：
   - 作用：为 PDF、DOCX、PPTX、XLSX 转换器**增加 OCR**，用 **LLM Vision**（同一 `llm_client` / `llm_model` 模式）从内嵌图片提取文字；**"No new ML libraries or binary dependencies required."**
   - 安装：`pip install markitdown-ocr` 与 `pip install openai # or any OpenAI-compatible client`。
   - 用法：`MarkItDown(enable_plugins=True, llm_client=OpenAI(), llm_model="gpt-4o")`；**若未提供 `llm_client`，插件仍加载但 OCR 被静默跳过**，回退到内置转换器。
   - 插件默认关闭：README「Plugins」节 **"Plugins are disabled by default."**，需 `--use-plugins` 或 `enable_plugins=True`。
   - 插件 README 补充：要求 `markitdown>=0.1.10,<0.2.0`；可用任意 OpenAI 兼容客户端（含 `AzureOpenAI`）；LLM API 错误以 warning 继续，不中断转换；许可证 MIT。
2. **Azure 相关 extra 与费用**：
   - 可选 extra 表：`[az-doc-intel]`（Azure Document Intelligence）、`[az-content-understanding]`（Azure Content Understanding）、`[audio-transcription]`、`[youtube-transcription]`。
   - 能力对照表「Cost」行：Built-in converters = **Local compute only**；Azure Document Intelligence = **Billable Azure API calls**；Azure Content Understanding = **Billable Azure API calls**。
   - Azure DI：**"No analysis add-ons are enabled by default."**；`--docintel-features` 可选值 `barcodes, formulas, keyValuePairs, languages, ocrHighResolution, styleFont`；**"`formulas`, `ocrHighResolution`, and `styleFont` incur additional charges; `queryFields` add-on is priced differently."**；未设 `AZURE_API_KEY` 时用 `DefaultAzureCredential`。
   - Azure CU：**"Each `convert()` call for a CU-routed format is a billable Azure API call."**；用 `cu_file_types` 限制走 CU 的格式以控费；CU 是视频的唯一选项、音频的更高质云端选项。
3. **合规/安全边界原文（README「Security Considerations」）**：
   - **"MarkItDown performs I/O with the privileges of the current process."**（类比 `open()` / `requests.get()`，可访问进程本身可访问的资源）
   - **"Sanitize your inputs in untrusted environments, and call the narrowest `convert_*` function needed for your use case (e.g., `convert_stream()`, or `convert_local()`)."**
   - 具体建议：限制文件路径；限制 URI scheme 与网络目的地；阻断对 private / loopback / link-local / metadata-service 地址的访问。
   - 方法选择表：`convert()`（intentionally permissive，含远程 URI）、`convert_local()`（仅本地文件）、`convert_response()`、`convert_stream()`（最大控制）。
   - **"Although MarkItDown enforces some resource limits, callers are responsible for configuring process or sandbox limits to protect against resource exhaustion."**
   - **"Web-hosted services: Image captioning, speech transcription, Azure Document Intelligence, and Azure Content Understanding rely on web-hosted services. For local-only operations, install only the optional dependencies you need."**
   - 范围声明（Out of Scope）：仓库只提供 Python 库，**不做** Web 服务器、REST/HTTP API、托管转换服务、Web 前端、桌面/移动应用。
   - 仓库页元数据：MIT license；205.0k stars、15.8k forks；Python 3.10–3.14。

**结论**：草案关于 OCR 插件（LLM Vision、无新增 ML 依赖、插件默认关闭）与 Azure（云端付费、可选 add-on 额外计费、本地转换可离线）的要点**在 README 中确有原文**，已核。
**待核（README 未覆盖）**：
- README 及 OCR 插件 README **未出现**数据驻留/数据出境/Azure 合规认证（如区域、DPA、ISO/SOC 等）或 Azure 服务条款/定价页链接等表述 → 合规边界只能写「README 未载，需另查 Azure 官方服务条款/合规页」；
- 具体单价/计费细则不在 README 内（仅写「billable / additional charges / priced differently」），未查 Azure 官方定价页 → 待核；
- 草案台账「第三方插件默认关闭」已核；草案未提及「`llm_client` 缺失时 OCR 静默跳过」与「Azure DI add-on 默认不启用」，建议补入。

---

## 三、检索边界与证据缺口

1. `raw.githubusercontent.com` 解析失败（`Could not resolve URL hostname`），未取 raw 文件；改走 `github.com` blob 页与 `api.github.com` contents API（base64 解码），均读到原文。
2. 受「不下载、不安装」约束：未取 EduGraph tarball 本体、未本地重算 SHA-256；未取 ts-fsrs/MarkItDown 包体；未跑任何代码。
3. 本项目 Node 运行时版本未查（无 shell 权限），V-03 的「本项目是否满足」留待下一棒。
4. Azure 合规/定价未查官方页（本轮范围仅 README），标待核。
