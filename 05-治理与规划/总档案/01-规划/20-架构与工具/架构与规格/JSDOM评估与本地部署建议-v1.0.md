# JSDOM 评估与本地部署建议 v1.0

> 生成时间：2026-11-26 22:22 Asia/Shanghai ｜ 触发：用户 m08232 要求四问评估（社区/易用性能功能/替代方案/本地部署结论）
> 信源：npm downloads API、npm registry、GitHub REST API、三库官方 README，均于本轮实时抓取（见 §六）。未做本机性能 benchmark，性能项为定性判断与官方自述，已逐条标注。

## 〇、结论先行

| 问题 | 结论 |
|---|---|
| 1. 社区与前景 | 健康且领先：jsdom 月下载 6.87 亿、GitHub 21768 star、当天（11-26）仍有提交、最近发布 11-13；规模约为 happy-dom 的 4.5 倍、linkedom 的 16.8 倍。未来 1–2 年仍是 Node DOM 仿真的事实标准之一。 |
| 2. 易用/性能/功能 | 易用性与功能完整度最强（WHATWG DOM/HTML 覆盖最全、script/CSS/事件齐全）；性能不是最快（linkedom 官方主打线性性能），但本项目机检规模下瓶颈不在 DOM 层。 |
| 3. 替代方案 | happy-dom：更快、测试框架集成好，适合 Vitest/Jest 单测；linkedom：极轻、SSR 序列化快，适合纯 HTML 解析/转换。二者都不能直接替换现有 audit_map.js（需重写判据）。 |
| 4. 是否值得部署 | 值得，但按「工程外固定目录 + 不进生产目录 + 按需调用」部署。理由：脚本已基于 jsdom 写成、标准兼容最全、生态最稳；无需引入第二套依赖。步骤见 §五。 |

## 一、社区活跃度与用户规模（实测快照）

| 指标 | jsdom | happy-dom | linkedom | 抓取口径 |
|---|---|---|---|---|
| npm 周下载 | 163150835 | 37259814 | 10198402 | npm downloads API 2026-11-19～11-25 |
| npm 月下载 | 686834622 | 152314962 | 40930844 | npm downloads API 2026-10-27～11-25 |
| GitHub star | 21768 | 4760 | 2099 | GitHub REST API 本轮快照 |
| GitHub fork | 1826 | 391 | 120 | 同上 |
| 未关闭 issue | 237 | 618 | 68 | 同上（happy 高企部分因近期安全修复集中） |
| 最近 push | 2026-11-26 | 2026-11-25 | 2026-11-01 | 同上 |
| 最新版本 | v31.0.1（11-13） | v21.0.4（10-20） | v0.18.15（11-01） | npm registry latest |
| 近期提交 | 8/8 集中在 11-26 | 8 条止于 10-26 | 稀疏（11-01/10-21/10-09/07-07） | GitHub commits API |
| Node 引擎 | 22.22.2+ 或 24.15+ 或 26+ | 20+ | 16+ | npm registry engines |
| 许可 | MIT（npm registry；GitHub API 显示 NOASSERTION，因多文件许可组合） | MIT | ISC | 同上 |

判据说明：下载量含 CI/镜像重复计数，只用于横向比较不代表独立用户数；star/提交频率反映维护活跃度。jsdom 三项规模指标均显著领先，且维护提交「当日新鲜」，未 archived。
发展前景判断（定性）：jsdom 作为 WHATWG 标准的 Node 参考实现，被大量测试栈间接依赖，短期无替代风险；happy-dom 增长快但活跃 issue 高、近期有破坏性变更（10-11 起默认禁用 CSS/iframe 加载）；linkedom 定位轻量解析而非浏览器仿真，迭代节奏偏慢。

## 二、jsdom 易用性、性能、功能完整度与优缺点

| 维度 | 评价 | 依据 |
|---|---|---|
| 易用性 | 高：new JSDOM(html).window.document 即得标准 DOM，CommonJS/ESM 均可；runScripts 可真执行内联脚本 | 官方 README Basic usage；本机 audit_map.js 已用其完成真点击/键盘/筛选 |
| 功能完整度 | 三者最全：WHATWG DOM + HTML 标准、CSS 解析、事件系统、选择器、脚本执行 | 官方 README 自述 emulate enough of a subset of a web browser |
| 性能 | 中等，非最快（定性，未 benchmark）：完整标准兼容带来解析/事件开销 | linkedom README 自称三点链表+线性性能；本机未测数字 |
| 边界 | 不做真实布局与渲染（无像素级排版、无 iframe 视觉、无真实网络加载）；截图/视觉目测仍需 Edge headless | 三库共同边界；本项目截图均用 Edge dump-dom/screenshot 完成 |

优点：标准兼容最全，结果可移植；生态最大、问题易查；与现有 audit_map.js 判据（真点击、Enter/Space、Esc、选择器、SHA）直接兼容，零改造。
缺点：体积/依赖较重；Node 版本门槛高（v31 需 22.22.2+/24.15+/26+）；纯解析场景杀鸡用牛刀；不做视觉渲染。

## 三、主流替代方案对比与适用场景

| 方案 | 相对 jsdom 优势 | 相对 jsdom 劣势 | 适用场景 |
|---|---|---|---|
| happy-dom | 更快（定性）；Vitest/Jest/Testing Library/Lit/Vue/React 官方集成；Custom Elements、Declarative Shadow DOM、MutationObserver、TreeWalker、Fetch；Node 20+ | 规模约 jsdom 的 1/4.5；618 未关闭 issue；近期多次安全修复（SSRF/代码注入/授权头转发）与破坏性变更；标准覆盖不及 jsdom | 前端组件单元测试（Vitest/Jest 生态）、需要 Web Components 语义的测试 |
| linkedom | 极轻、三点链表线性性能、SSR 序列化快、Node 16+、无递归崩溃 | 标准覆盖有限（README 明说 close to the DOM standard, but not too close、not a crawler）；无完整事件/脚本仿真；规模最小、迭代最慢 | 纯 HTML 解析/转换、SSR 字符串处理、大文档遍历，不需交互仿真 |
| jsdom（现行） | 标准最全、生态最稳、脚本已写好 | 较重、非最快、Node 门槛高 | 需要真实 DOM 交互的机检脚本（本工程 audit_map.js 即此类）、真实网页表单/事件校验 |

对本项目的适配结论：现有 audit_map.js 的 C01~C08 判据依赖 jsdom 的脚本执行、事件派发、选择器与状态读取；换 happy-dom 需重验事件语义、换 linkedom 基本要重写机检层。不建议为本项目更换。若将来另起纯静态 HTML 结构扫描工具，可单独评估 linkedom。

## 四、与本机环境的兼容核对（关键）

| 本机 Node | 版本 | 是否满足 jsdom v31 引擎 |
|---|---|---|
| DSH 内置（显式 NODE） | v24.21.0 | 满足（24.15+） |
| 系统 node（用于 npm 安装） | v26.13.0 | 满足（26+） |

注：上一轮复跑临时安装的是 jsdom@26（可正常工作）；若升级到 v31，上述两个 Node 均满足引擎要求，但需回归复跑一次确认判据不漂移。

## 五、本地部署结论与步骤（值得部署）

结论：值得部署。采用工程外固定目录 + 不进工程生产目录 + 按需调用，兼顾随时复跑与生产目录洁净。

| 步骤 | 操作 |
|---|---|
| 1. 选目录 | 工程外固定目录 **D:/Tools/dsh-domtools**（用户 2026-11-26 明确要求不部署到 C 盘，改用 D 盘；避免 E:/高中系统工程/ 内任何位置） |
| 2. 安装 | D:/Tools/nodejs/node.exe D:/Tools/nodejs/node_modules/npm/bin/npm-cli.js install jsdom@26 --prefix D:/Tools/dsh-domtools --no-audit --no-fund |
| 3. 设路径 | 临时会话：set "NODE_PATH=D:/Tools/dsh-domtools/node_modules"；或调用时前置 NODE_PATH |
| 4. 调用机检 | set "NODE_PATH=D:/Tools/dsh-domtools/node_modules" && D:/DSH/home/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe E:/高中系统工程/规划/01-架构与规格/_工具/audit_map.js E:/高中系统工程/规划/分支草案 |
| 5. 验收 | 期望 exit 0、七台 7/7 PASS；若 exit 3 说明 NODE_PATH 未生效；exit 4 说明七壳路径不对 |
| 6. 升级（可选） | 需升 v31 时把命令中 jsdom@26 改 jsdom@31，装完必须重跑一次 audit_map.js 回归 |

为何不装进工程 node_modules：①保持生产目录洁净、避免被构建链/备份扫描误纳；②与上一轮已确立的临时/外置依赖纪律一致；③换目录只需改 NODE_PATH，可回滚。
为何不永久部署 happy-dom/linkedom：本工程目前只有 audit_map.js 一个 DOM 机检消费者，引入第二套依赖只增加维护面，无收益。

## 六、信源（本轮实时抓取，均为一手）

1. npm 下载量：https://api.npmjs.org/downloads/point/last-week/jsdom （及 happy-dom/linkedom 同名端点），统计窗 2026-11-19～11-25 / 10-27～11-25。
2. 仓库指标与提交/发布：https://api.github.com/repos/jsdom/jsdom 、/capricorn86/happy-dom 、/WebReflection/linkedom 及各自 /commits、/releases。
3. 版本与引擎：https://registry.npmjs.org/jsdom/latest （及 happy-dom/linkedom 同名端点）。
4. 功能定位与局限：三库 GitHub README（经 GitHub API /readme 取 base64 解出），即上方各库自述。

## 状态块

| 字段 | 内容 |
|---|---|
| 已用编号 | 无（评估报告，不占知识点编号） |
| 已定粒度 | 六节：结论/社区/本体/替代/部署/信源，不再下拆 |
| 已用词表 | npm 周月下载、star/fork/issue、engines、WHATWG DOM/HTML、真机渲染边界、NODE_PATH、七台 7/7 PASS |
| 已定边界 | 在内＝jsdom 及两替代方案评估、本地部署步骤；在外＝改动生产数据件、安装依赖进工程目录、更换 audit_map.js 判据实现 |
| 对齐声明 | 指标均来自 npm/GitHub 一手 API 本轮抓取并标注窗口；性能项为定性判断且已注明未做本机 benchmark；不臆造数字 |

## 用户待拍板（极短+推荐默认）

~~是否按 §五把 jsdom@26 固定部署到工程外 C:/Users/Public/dsh-domtools？推荐：是~~ → **用户已拍板：不部署到 C 盘，改部署到 D 盘。已实际部署 jsdom@26.1.0 到 D:/Tools/dsh-domtools，NODE_PATH 复跑 audit_map.js 七台 7/7 PASS（2026-11-26 22:29）。**

## 本次总结

jsdom 在下载量、star、提交活跃度上均显著领先两款替代方案，功能完整度最高，且是唯一与现有 audit_map.js 判据零改造兼容的选择。happy-dom 适合前端组件单测、linkedom 适合纯解析/SSR，但都不适合替换本工程机检层。结论是值得部署，采用工程外固定目录 + NODE_PATH 按需调用，并保留升级到 v31 的回归路径。全程未改任何生产件、未 bump，基线 V3.8.11。

