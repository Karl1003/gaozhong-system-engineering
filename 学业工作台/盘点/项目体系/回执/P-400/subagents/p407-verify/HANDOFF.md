# HANDOFF · p407-verify（P-407 外部情报待核项第二轮只读补核）

> 父项目：P-400 ｜ 项目：P-407 ｜ 日期：2026-12-28 ｜ 性质：只读复核，未下载/未安装/未改产品/content/法/状态
> 写权范围：`学业工作台/盘点/项目体系/回执/P-400/subagents/p407-verify/`（仅本目录三件）

## 1. 交付物

| 文件 | 内容 |
| --- | --- |
| `summary.md` | 逐项核对：已核/待核 + 来源 URL + 读取日期 + 原文要点 + 与草案差异 |
| `manifest.json` | 机器可读清单：V-01～V-04、来源 URL、结论计数、剩余待核项、约束 |
| `HANDOFF.md` | 本文件 |

## 2. 三项结论（一句话版）

1. **EduGraph 许可** —— **已核**。代码 Apache-2.0（仓库根 `LICENSE` 全文）；公开数据 CC BY-SA 4.0（仓库根 `LICENSE-DATA` 全文，20,138 字节，含 3(a) 署名 / 3(b) 相同方式共享 / 第 4 条数据库权利）；README 与 `DATA_CARD.md` 同口径；教材正文与封面图不属 CC BY-SA，仍归出版社。
2. **EduGraph 数据包 v0.34.0 SHA-256** —— **已核（值）**：`8775f24aced94602d8295a4a7993add0ee2cf43f51336963dc712248dd555fbd`，`data/edugraph-v0.34.0.tar.gz.sha256`（1 行 90 字节）与 `DATA_CARD.md` 两处一致；**tarball 本地重算=待核**（未下载）。`release.json` 标注 `publicationStatus: public-preview`。
3. **ts-fsrs Node 版本** —— **已核**。README 原文「ts-fsrs v6 and @open-spaced-repetition/binding require Node.js >=24.0.0」；根 `package.json`（engines `>=24.0.0`）、`packages/fsrs/package.json`（ts-fsrs 6.0.1，engine `>=24.0.0`）、`packages/binding/package.json`（binding 0.6.3，engines `>=24`）三处一致；均为 MIT。**本项目自身 Node 版本未查**（无 shell 权限）。
4. **MarkItDown README（OCR 插件 / Azure 服务·费用·合规边界）** —— **已核（README 范围）**。OCR 插件 `markitdown-ocr` 走 LLM Vision、无新增 ML/二进制依赖、未给 `llm_client` 时静默跳过；插件默认关闭；Azure DI/CU 为 `Billable Azure API calls`，DI add-on 默认不启用，`formulas/ocrHighResolution/styleFont` 额外计费、`queryFields` 另定价，CU 每次 `convert()` 可计费；安全/合规原文要点：进程权限 I/O、不可信输入须消毒、优先 `convert_local()`/`convert_stream()`、调用方负责进程/沙箱限额、图像描述/语音转写/Azure DI/CU 依赖云端服务。**合规边界（数据驻留/认证/服务条款）与具体单价=待核**（README 未载）。

## 3. 对 P-407 草案的建议改法（草案内，未代改）

1. `外部情报台账.md` INT-20261228-02 行「许可」：可补注「LICENSE-DATA 全文已核（CC BY-SA 4.0），教材正文/封面图归出版社」；数据包 SHA-256 可写 `8775f24a…5fbd`（来源 `data/edugraph-v0.34.0.tar.gz.sha256` + `DATA_CARD.md`），并注明「未本地重算」。
2. `外部情报台账.md` INT-20261228-01 行：Node 要求已核到 package.json 级（根/fsrs/binding 三处）；补一句「本项目运行时版本待 `node -v` 核」。
3. `外部情报台账.md` INT-20261228-03 行 / `summary.md`：补「`llm_client` 缺失时 OCR 静默跳过」「Azure DI add-on 默认不启用」「Azure CU 每次 convert() 可计费，可用 `cu_file_types` 控费」；「合规边界」改写为「README 只写云端服务依赖与计费，数据驻留/合规认证需另查 Azure 官方」。
4. 待核项 2、3 可从「未逐字读取」改为「已读原文；剩余缺口见本 HANDOFF §4」。

## 4. 剩余待核（交给下一棒）

- **EduGraph tarball 重算**：有写权者在隔离环境下载 `data/edugraph-v0.34.0.tar.gz`，按 `8775f24aced94602d8295a4a7993add0ee2cf43f51336963dc712248dd555fbd` 校验（本轮未下载）。
- **本项目 Node 版本**：`node -v` 是否 ≥ 24.0.0（决定 ts-fsrs 6.x 是否可直接用）。
- **Azure 定价/合规**：需查 Azure 官方定价页与服务条款/合规页；MarkItDown README 未载数据驻留/认证/单价。
- **访问通道**：`raw.githubusercontent.com` 本机解析失败；后续复核如需 raw 文件，用 `github.com` blob 页或 `api.github.com` contents API。

## 5. 验收自检

- [x] 每条结论有来源 URL + 读取日期（2026-12-28）
- [x] 未把未读到的写成已核（tarball 重算、Node 版本、Azure 合规/定价均标待核）
- [x] 未下载、未安装、未改产品/content/法/状态（仅写本子目录三件）
- [x] 明确写出 `raw.githubusercontent.com` 不可达的证据缺口

## 6. 结论计数

- 已核：3（V-01 许可、V-02 SHA-256 值、V-03 Node 要求）+ 1（V-04 README 范围）
- 已核但带待核子项：2（V-02 tarball 重算；V-04 合规/定价）
- 待核：3 项（见 §4）
