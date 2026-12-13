# B-学习机制与编排候选

> 状态：只读核实，未安装、未改本项目文件、未 clone 大仓库。
> 核实日期：2026-12-13。数据源：GitHub REST/搜索 API、npm registry、agentskills.io 规范站。
> 许可证取仓库 SPDX 字段；API 未返回 license 记「未核实」。star 数未列入（搜索索引数值不稳，不作依据）。

## 本地被替换对象（实测口径）

- 必背复习：`应用\src\app.js` 41–82 行（42 行手写），固定间隔 `RECITE_INTERVALS=[1,2,4,7,15]`，状态 `{n,due,seen}` 存 localStorage 键 `wb-recite-v1`；UI 引用 5 处（72–80、126、989、1022、1068–1071）。
- 知识库：`源\知识库\index.html` 9.65 MB 单体 HTML；产物已拆过渡页，源仍是单体。
- 题库/卡片：1030 题、1891 张卡（题面给定）；由 `content/` 构建成 `src\data.js`（实测 1.29 MB）。app.js 内练习页文案显示「970 题」，两处口径待内容线对账。
- 技能：`本地AGENTS\.skills\<name>\SKILL.md`，frontmatter 仅 `name` + `description`；现有 5 个：gaozhong-system-workbench、gongkai-hexian、legislation-drafting、project-memory-keeper、waibao-dispatch。
- 工作流：`应用\config\workflows.json` + `scripts\run-workflow.mjs`（129 行，按 id 串步骤、失败即停、每次落一行 JSONL）。

## 候选清单

| 项目 | 仓库(owner/repo) | 许可证(SPDX) | 最近 push 日期 | 体积/依赖 | 能替掉本项目哪段手写代码 | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| **ts-fsrs** | open-spaced-repetition/ts-fsrs | MIT | 2026-12-10 | npm 解包 847,585 B；运行时依赖 1 个 `@open-spaced-repetition/srs-kit`；ESM `dist/index.mjs` + CJS；git 仓库 7,348 KB | 替掉 app.js 41–82 行的写死间隔与 due 计算；卡片状态 `{n,due,seen}` 换成 FSRS 状态（due/stability/difficulty/lapses） | 只借思路（暂缓直接拿：v6 构建要求 Node≥24，浏览器/WASI 接入需实测；本机无历史复习记录可训参） |
| **fsrs.js** | open-spaced-repetition/fsrs.js | MIT | 2024-04-10 | npm 解包 99,166 B；无运行时依赖；ESM/CJS/UMD；size-limit 生产 min ESM ≤10 KB；git 仓库 225 KB | 同上；若要浏览器 ESM 直引、不打包，这是体积最小的 FSRS 候选 | 只借思路（模型版本旧、20 个月未更新；真要换时先于 ts-fsrs 评估） |
| **SM-2 (TS)** | open-spaced-repetition/sm-2-ts（npm 名 `@open-spaced-repetition/sm-2`） | MIT | 2025-08-10 | npm 解包 18,971 B；无运行时依赖；ESM `dist/index.js`；git 仓库 189 KB | 替掉固定 1/2/4/7/15，退回更成熟的 SM-2 权重算法 | 只借思路（SM-2 能力上限低于 FSRS；小库，未在 npm 主名下发布） |
| **Pagefind** | Pagefind/pagefind | MIT | 2026-12-09 | Rust 写的构建期索引器；npm 包装 37,695 B、无运行时依赖；产物为静态碎片目录 `pagefind/`；git 仓库 4,076 KB | 面向未来拆分后的知识库站内检索；不直接替换 app.js 现有手写 substring 搜索 | 只借思路（需要一次构建步骤：CLI/npx 生成索引目录；纯 file:// 单 HTML 离线场景不贴合；8GB 老机需保留索引器二进制） |
| **FlexSearch** | nextapps-de/flexsearch | Apache-2.0 | 2026-06-28 | JS；npm 解包 2.33 MB（含全部构建）；无运行时依赖；浏览器可直引 ESM/UMD；git 仓库 7,568 KB | 可替掉 app.js `buildSearch/searchScore/searchHits` 的手写匹配与打分；索引在内存构建 | 直接拿（候选）：零依赖、可本地 vendor；中文需自接分词；大索引内存占用需本机实测 |
| **Lunr.js** | olivernn/lunr.js | MIT | 2024-07-31 | JS；npm 解包 976,211 B；无运行时依赖；git 仓库 4,095 KB | 同类手写检索替换 | 不用（停更两年多；能力被 MiniSearch 覆盖，无独占优势） |
| **MiniSearch** | lucaong/minisearch | MIT | 2025-09-16 | TS 编译；npm 解包 826,513 B；无运行时依赖；浏览器 ESM 可引；git 仓库 5,628 KB | 替掉手写 substring 打分，做轻量倒排索引 + 相关性排序 | 直接拿（首选）：体积小、零依赖、易 vendor；中文需自接 `Intl.Segmenter` 分词钩子 |
| **docsify** | docsifyjs/docsify | MIT | 2026-12-11 | JS；npm 解包 4.88 MB；依赖 dexie、marked、prismjs、tinydate、common-tags、medium-zoom、opencollective-postinstall；浏览器端读 Markdown，无需构建；git 仓库 31,631 KB | 若换外壳，可替掉自研知识库导航/渲染骨架；不替题库判分与复习逻辑 | 不用（要自带整套 vendor JS 与 marked/prism 运行时，离线体积与适配成本高于自研；本项目交互是卡片/题库，不是文档浏览） |
| **mdBook** | rust-lang/mdBook | MPL-2.0 | 2026-12-10 | Rust；git 仓库 7,869 KB；需 Rust 工具链构建后产出静态站 | 文档站外壳候选 | 不用（需要 Rust 构建链；8GB 老机离线环境不引入；产出是站，不是本地工作台） |
| **VitePress** | vuejs/vitepress | MIT | 2026-12-07 | TS；npm 解包 2.75 MB；依赖 vue、vite、shiki、minisearch、@docsearch/js 等一整套；git 仓库 20,016 KB | 文档外壳候选 | 不用（强绑定 Vue+Vite 打包链；与本项目「无框架、无打包器、ESM 直引」口径冲突） |
| **Starlight** | withastro/starlight | MIT | 2026-12-11 | TS；git 仓库 37,549 KB；依赖 Astro 工具链 | 文档外壳候选 | 不用（Astro 构建链，同 VitePress，超出本地工作台定位） |
| **Agent Skills 样例仓** | anthropics/skills | 未核实（仓库根未见 LICENSE 文件，API 未返回 license） | 2026-12-04 | Python；git 仓库 6,003 KB；内含 `spec/`、`template/SKILL.md` | 对齐 `本地AGENTS\.skills\<name>\SKILL.md` 的 frontmatter 与目录约定 | 只借思路（规范本体已迁 agentskills.io；样例仓不进产品依赖） |
| **agentskills 规范与校验器** | agentskills/agentskills | Apache-2.0 | 2026-11-04 | Python；git 仓库 765 KB；提供 `skills-ref validate` 校验 | 给 SKILL.md 加 frontmatter 校验闸门，替代手写约定检查 | 直接拿（规范对齐对象；校验器作为本地脚本闸门参考） |
| **OpenClaw** | openclaw/openclaw | MIT | 2026-12-13 | TypeScript；git 仓库体积异常大（API size 23,120,982 KB，含历史/媒体，未拆解）；本地优先个人助理 | 参考其技能目录/加载方式，对齐技能格式 | 不用（本机不引入该运行时；仓库过大，仅作格式参照） |
| **OpenCode（旧仓，已归档）** | opencode-ai/opencode | MIT | 2025-09-18（archived） | Go；git 仓库 1,374 KB | 参考其技能/命令格式 | 不用（已归档；现行仓库据 agentskills.io 客户端页指向 sst/opencode，本次未能在 API 直接核实，不据此下结论） |
| **quizdown-js** | bonartm/quizdown-js | MIT | 2025-11-19（archived） | Svelte 编译；git 仓库 5,554 KB；Markdown 测验语法，浏览器渲染 | 若用 Markdown 描述题面，可借其语法解析；不替现有 `QUIZ` 数据判分 | 只借思路（仓库已归档；题库由 content/ 构建 data.js，结构化数据比 Markdown 测验更适合本机判分） |

## 三个具体问题

### ① 写死的 1/2/4/7/15 天换成 ts-fsrs 值不值，代价多少行？

- **现状**：app.js 41–82 行共 42 行手写，固定间隔数组 `[1,2,4,7,15]`，状态 `{n,due,seen}` 存 `wb-recite-v1`；另有 5 处 UI 引用。
- **替换面（估算，未实测）**：保存/加载壳可保留约 10 行；新增调度器初始化、卡片状态映射、两档评分→Rating 映射约 20–30 行；删掉固定间隔与 due 计算约 10 行。净改动约 **30–50 行**。
- **额外代价**：ts-fsrs v6 包解包 847,585 B，带 1 个 `@open-spaced-repetition/srs-kit` 依赖；无打包器需把 dist 与依赖一起 vendor。README 标注 v6 构建要求 Node≥24，浏览器/WASI 接入要先实测，不能假定直引可用。
- **判值**：本机没有复习日志，FSRS 无从训参；单人 1891 卡规模下固定间隔「够用」。结论：**本轮不换**。先攒 revlog；若将来要换，先评估更小的 fsrs.js（min ESM ≤10 KB、零依赖，但模型旧、2024-04 后停更），再决定是否上 ts-fsrs。

### ② 9.6MB 单页知识库要全局搜索，Pagefind / FlexSearch / MiniSearch 选哪个？

- **约束**：9.65 MB 单体 HTML 源；离线优先、无打包器、`<script type="module">` 直引；8GB 老 Windows 机。
- **Pagefind**：索引在构建期由 Rust CLI 生成静态碎片目录；贴「多静态页 + 有构建步骤」的站，不贴单 HTML file://；本机要留索引器二进制。
- **FlexSearch**：零依赖、可 vendor 直引，前缀/分词检索快；代价是内存里建全量索引，9.6MB 文本的内存占用需实测；中文要自接分词。
- **MiniSearch**：零依赖、包最小、倒排索引 + 相关性排序，最容易本地 vendor；代价是超大语料下性能/召回弱于 FlexSearch；中文同样要自接 `Intl.Segmenter`。
- **选择**：**首选 MiniSearch**——先替 app.js 手写 substring 打分，覆盖 cards/tools/methods/题目/元素；实测召回或速度不够再换 FlexSearch。Pagefind 暂缓，等知识库真正拆成一批静态页、且接受构建步骤后再评估。Lunr 不选：停更两年多，能力被 MiniSearch 覆盖。
- **共同缺口**：四家都不自带中文分词，分词钩子（`Intl.Segmenter` 或同类）是必做项，选型不能省掉这一步。

### ③ 已有 `SKILL.md`（frontmatter: name/description），要不要向公开规范对齐？对齐后能跑在哪些工具里？

- **对照**：agentskills.io/specification 的必填字段就是 `name`（≤64 字符，小写字母/数字/连字符，与目录同名）和 `description`（≤1024 字符）。我们 5 个技能的现有 frontmatter **已满足必填项**；目录结构 `<name>/SKILL.md` 也一致。
- **对齐动作**：不改格式骨架；补一道校验（`skills-ref validate` 或自写小闸门）核对 name 命名规则与 description 长度；可选字段 `license` / `compatibility` / `metadata` / `allowed-tools` 按需再加，不一次铺全。
- **对齐后可直接跑的工具**（来源 agentskills.io/clients）：Claude Code / Claude、VS Code（GitHub Copilot）、GitHub Copilot、Cursor、ChatGPT/Codex、Gemini CLI、OpenCode、Roo Code、Goose、OpenClaw、Tabnine、Junie、Spring AI、nanobot、OpenHands 等；完整名单以该客户端页为准。
- **边界**：`workflows.json` + `run-workflow.mjs`（按 id 串步骤、失败即停、写 JSONL）是自有编排层，规范不定义工作流链式；本次对齐只动 SKILL.md，不动工作流格式与脚本。

## 不推荐与原因

- **py-fsrs / rs-fsrs / go-fsrs / swift-fsrs 等其他语言实现**：非浏览器运行时，本机工作台用不上；仓库均在 open-spaced-repetition 组织内（许可证多为 MIT），未逐个列入主表。
- **mdBook / VitePress / Starlight**：各需 Rust 或 Astro/Vite 构建链，与「无框架、无打包器、离线本地工作台」口径冲突；产出是静态站，不是本地容器。
- **docsify**：浏览器端要加载 marked/prismjs/dexie 等一整套运行时，离线体积与自研适配成本偏高；我们的内容是卡片+题库交互，不是文档浏览场景。
- **Lunr.js**：2024-07 后停更，能力被 MiniSearch 覆盖，无独占理由。
- **opencode-ai/opencode**：仓库已归档（最后 push 2025-09-18），只作历史格式参照；现行 sst/opencode 本次未在 API 核实，不引用、不据此选型。
- **anthropics/skills**：许可证未核实（根目录无 LICENSE 文件），不进产品依赖；规范本体以 agentskills.io/specification 为准。

## 核实口径

- 许可证：GitHub 仓库 SPDX 字段；API 未返回则记「未核实」，不推断为 MIT。
- 体积：git 仓库 size（KB）与 npm registry `dist.unpackedSize`（B）并列；解包体积含全部构建与文档，不等于运行时核心大小。
- 未做：clone 仓库、安装 npm 包、在本机跑索引器；浏览器接入可行性（尤其 ts-fsrs v6 的 WASI）标注为待实测。
