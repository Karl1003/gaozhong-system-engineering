# 项目决策台账

- 作用：记住跨任务、会影响后续判断的决策、口径、禁令和未决项。
- 不记：一次性任务进度、临时文件、聊天里的试探性想法、密钥与个人隐私。
- 规则：先查重，再追加；旧决策被推翻时，在原条目标 `已撤销`，再写新条目，不删历史。
- 位置：`E:\高中系统工程\本地AGENTS\决策台账.md`

- 状态：已撤销（2026-12-23 起「代码优先」并入工程化，不再单列为第八项原则）。

## 2026-12-24 · 桌面安装包属于自产软件构建，不走上线包红线

- 决策：守中致通桌面安装包是作者自产软件产物，可直接构建、安装并实测；上线包红线只约束网页上线 zip／交接件与线上部署，不阻止桌面软件迭代。
- 原因：用户 2026-12-24 纠正：我们是软件作者，安装包是给网页端用户下载软件的入口，可直接造软件。
- 影响：学业工作台/应用/desktop/package.json,学业工作台/应用/desktop/main.js,学业工作台/应用/desktop/preload.js,学业工作台/应用/src/store.js,学业工作台/应用/config/settings.js
- 状态：生效

## 2026-12-24 · 平台技能统一入口

- 决策：263 个豆包升级技能统一由项目技能 platform-skill-router 路由（按 0 选题—6 复盘阶段/关键词/吸收级别返回 SKILL.md 路径），跨平台检索由 platform-library-lookup 覆盖 914 技能；AGENTS.md 与上下文入口把两步设为缺能力时必走入口。
- 原因：用户要求任何对话、任何接手者都能看到并调用已归档技能；避免 263 个技能各自沉睡在资源库里。
- 影响：本地AGENTS/.skills/platform-skill-router/SKILL.md;本地AGENTS/AGENTS.md;AGENTS.md;本地AGENTS/上下文入口.md;本地AGENTS/skill-packs.json;数据收集/技能库/技能索引.json
- 状态：生效

## 2026-12-24 · 线上部署时网页版必须提供软件安装入口

- 决策：下一次用户明确要求线上部署时，网页版必须提供“安装软件”入口：可下载 Windows 桌面安装包并完成安装；网页版与安装包下载入口同批上线，不能只上网页没有软件下载。该要求不改变“未明确要求不部署、每周最多一次”的既有纪律。
- 原因：用户 2026-12-24 明确要求下一次线上部署时记住让网页版具备安装软件功能。
- 影响：学业工作台/应用/docs/一源多站.md；学业工作台/应用/portal/index.html；学业工作台/应用/scripts/build-web.ps1；学业工作台/应用/desktop/
- 状态：待办

## 2026-12-23 · 建立顶层工作框架并与避坑清单组成框架加案例库

- 决策：新增 本地AGENTS\工作框架.md：五层骨架（L0规则→L1工作总框架→L2子框架→L3小系统工程卡→L4验收留痕）、六步工作循环（接→定→拆→改→验→记）、六类子框架登记（页面交互/动作状态/判据闸门/文档口径/仓库协作/模块契约）、小系统工程卡 8 格模板、子框架升级规则与防复发闭环。避坑清单改为框架案例库并按子框架分组；工作框架纳入根 AGENTS §6、上下文入口、接管协议、L1 AGENTS、重启包、接手卡与接管体检核心入口。
- 原因：用户要求把防复发文件打牢，并按系统工程框架思路先搞好顶层工作框架，再让内部小系统工程按模板落地；避免问题修了但无归属、无升级路径、无验收留痕。
- 影响：本地AGENTS\工作框架.md,本地AGENTS\避坑清单.md,本地AGENTS\工具\接管体检.ps1,本地AGENTS\上下文入口.md,本地AGENTS\接管协议.md,本地AGENTS\AGENTS.md,本地AGENTS\重启包.md,本地AGENTS\接手卡.json,AGENTS.md
- 状态：生效

## 2026-12-23 · 建立接手避坑清单并固化三类防复发闸门

- 决策：新增 本地AGENTS\避坑清单.md 并纳入接手必读（上下文入口/接管协议/重启包/接手卡/根 AGENTS §6）；记录 K-01 交互整卡套面板装饰与点击劫持、K-02 点击委托动作优先、K-03 动作返回值必查、K-04 日期只用本地 helper、K-05 死分支删除、K-06 判据脚本必须入 gate-catalog 与 check-all 且收齐失败再退出、K-07 文档计数不写死、K-08 工作树只提交本轮路径。配套：check-render 增嵌套交互控件检测，check-modules 增 gate-catalog 与 check-all 脚本集合一致断言，check-export-ui 接入 check-all 第 26 项，删 actions.js 的 ls-open-fold 死分支。
- 原因：本轮整体架构抽检发现真实回归：学情指标卡按钮套按钮致点击劫持；动作失败被成功 toast 覆盖；UTC 日期文件名；check-export-ui 假绿且未入闸门；多份接手文档计数停在 22/25 项。用户要求记录根因，让任意新会话接手即知道要避免什么。
- 影响：本地AGENTS\避坑清单.md,本地AGENTS\接管协议.md,本地AGENTS\上下文入口.md,本地AGENTS\AGENTS.md,本地AGENTS\重启包.md,本地AGENTS\接手卡.json,AGENTS.md,学业工作台\应用\scripts\check-render.mjs,学业工作台\应用\scripts\check-modules.mjs,学业工作台\应用\src\actions.js
- 状态：生效

## 2026-12-23 · 五项原则：小型化并入模块化，集成化与统一性合并为一体化

- 决策：在七项基础上继续提炼合并为五项——实用性／体系化／模块化（含小型化）／一体化（集成＋统一）／工程化（含可执行单一源）。原 `principle-minimalism` 并入 `principle-modularity` 退场，原 `principle-unification` 并入 `principle-integration`（改称一体化）退场；保留 5 个原则 Skill。同步强化：实用性补「建议可解释可选择」与可访问性底线；体系化补 ADR 决策留痕；一体化补动作注册表/单一动作源、组件状态矩阵与六层界面语法；工程化补本地数据 schema 迁移、备份恢复演练、健康检查与诊断日志。
- 机检：`check-modules.mjs` 改为五项原则机检（5/5），`--only=模块化` 合并原小型化行数项，`--only=一体化` 合并原集成化与统一性项；旧参数映射：小型化→模块化、集成化/统一性→一体化、代码优先→工程化；禁止保留 `principle-codeification`、`principle-minimalism`、`principle-unification` 双源。
- 影响：`docs/五项原则执行清单.md`（v4.0，七项/八项文件改为跳转）、`docs/系统工程总纲.md` v2.7、`scripts/check-modules.mjs`、`config/skills.json`、`contracts/gate-catalog.json`、`config/workflows.json`、`本地AGENTS/.skills/principle-*`（5 个）、`skill-packs.json`、`AGENTS.md`、`workbench-evolve`、`content/face/engineering-library.json`、相关现行文档与状态文档。
- 状态：生效；未改版本号、未出上线包、未部署。

## 2026-12-23 · 七项原则：代码优先并入工程化，校正其余六项理解（已撤销：同日合并为五项）

- 决策：原第八项「代码优先（可执行单一源）」并入「工程化」，合计七项——实用性／体系化／模块化／小型化／集成化／统一性／工程化（含可执行单一源）；原 `principle-codeification` Skill 退场，判据并入 `principle-engineering`。同时校正其余六项：实用性＝通用骨架＋动态内容、只呈现此刻该做的一步；体系化＝变化有处安放；模块化＝责任与替换边界，不是拆碎或孤岛；小型化＝认知预算，不是行数/字节 KPI、不藏光关键信息；集成化＝接成一条用户路径、同一动作源；统一性＝同一套界面语法（名/位/形/行/源/体验），遮掉标签仍像原生，豁免须有边界和标识。
- 机检：`check-modules.mjs` 改为七项原则机检（7/7）；`--only=工程化` 同时覆盖原代码优先的状态文档版本同源与 `check-numbers` 入闸门检查；旧 `--only=代码优先` 映射到工程化；禁止保留 `principle-codeification` 双源。
- 影响：`学业工作台/应用/docs/七项原则执行清单.md`（v3.0，旧八项文件改为跳转）、`docs/系统工程总纲.md` v2.6、`scripts/check-modules.mjs`、`config/workbench.json`、`contracts/gate-catalog.json`、`config/workflows.json`、`本地AGENTS/.skills/principle-*`（7 个）、`skill-packs.json`、`AGENTS.md`、`workbench-evolve`、`content/face/engineering-library.json`、相关现行文档。
- 状态：已撤销（2026-12-23 起由「五项原则」取代：小型化并入模块化，集成化与统一性合并为一体化）。

## 2026-12-23 · 语音输入→规则工程（八项原则落地）

- 决策：新建 `数据收集\_数据总管\规则库\`（`语音规则库.json` 单一源、`voice_rules.py` 校验/渲染、`README.md` 六步协议、`语音规则库.md` 渲染件）；用户语音/口语里的长期口径、禁令、偏好必须走「留原话→校口误→拆原子指令→分类查重→定落点与 marker→check --run + render」，一次性任务不入库；首轮登记 15 条规则与 4 条术语校正（法意城市/依法成事→法依程式等），并与 `bilibili-course-notes`、`合集处理总计划.md`、`_数据总管/README.md` 的落点双向登记。
- 原因：用户要求把语音输入转成规则时遵循八项原则、工程化转换，并继续完善 B 站视频→知识资产工作流；规则不能只停留在对话里。
- 影响：数据收集\_数据总管\规则库\*（新）；数据收集\_数据总管\README.md；数据收集\学科知识采集\课堂语稿\_合集\合集处理总计划.md §十一；_合集\README.md §一；本地AGENTS\.skills\bilibili-course-notes\SKILL.md「输入预处理」；本地AGENTS\决策台账.md
- 状态：生效；未改应用源码、content、题库正文、旧工具箱，未部署/打包/出上线包。

## 2026-12-20 · 全局面板布局补齐与异步自动接入（M5D123）

- 决策：总览小面板拖动/大小/收起/重置/持久化能力继续全站通用；题库侧栏、专题列、学科目录章卡纳入 `AUTO_GROUPS`，不把总览专属「版式皮肤」全局下放以保持基底统一；整卡 `<a>/<button>`、答案选项、步骤条、逻辑导航不启拖（遵守规则 7 排除链接/按钮/文字标签）；`initAll` 在 `#view` 挂 `MutationObserver` 自动接入异步渲染与局部重绘的新面板组；`check-usability` 登记 15 个面板组与动态接入机检。
- 原因：用户要求大面板内的小面板都能像总览一样拖动排序、总览功能全局通用；抽查发现题库与专题异步渲染后面板未接入，题库侧栏、专题列、学科目录章卡仍是未覆盖的非交互面板组。
- 影响：`学业工作台/应用/src/{dash-layout.js,modules/practice.js,modules/subject.js,modules/topic.js}`、`styles/panel-layout.css`、`本地AGENTS/.skills/workbench-usability/*`、版本与状态文档。
- 状态：生效；未出上线包、未部署。

## 2026-12-20 · 全站页面重排与题库加载修复（M5D113）

- 问题：多数页面首屏被大页头、重复流程卡或展开的治理架构占据；题库永久停在加载中。
- 决策：按「首屏先给主内容、信息分级与渐进披露」重排 15 个页面；题库 lazy-load 修复 `old.dataset` 空引用。
- 边界：本轮只改源与文档，不跑 build-web、不出上线包、不部署；Git 提交只逐路径暂存本轮文件。

## 2026-12-20 · 基础可用性清理、全局功能清单与工具/解行布局收口（M5D112）

- 决策：页面按钮/统计格必须有真实动作（总览四格接学情/focus-next/start-review/`#practice`，侧栏补真实题库）；新增 `src/func-catalog.js` 与侧栏「功能」按钮作为全局功能总入口，列表项必须接真实路由或动作；工具列表卡不铺专题/板块关系碎字，关系只在工具详页显示；巧传成范改搜索 + 真过滤分组 chip + 紧凑常用行 + 单组工具卡，固定/悬浮图标悬停/聚焦才露；知识/工具/法依/方法/状态页头改 `.page-tools`，不留空白页头条；离开巧传成范清 `toolInline`。本轮未出上线包、未部署。
- 原因：用户指出「显示有功能但没功能/按键不能用」、题库点不开、功能清单未落地、「用于专题」小字破坏统一美感，要求全面调整解行相应与巧传成范的布局与入口。
- 影响：`应用/src/modules/{today,toolbox,knowledge,build,methods,status,practice}.js`、`src/func-catalog.js`（新）、`src/tri-rail.js`、`src/app.js`（单行内清 toolInline，行数不变）、`index.html`、`styles/increments.css`；`workbench-usability` 与 `check-usability.mjs`；版本与状态文档。
- 状态：生效

## 2026-12-20 · 桌面启动自愈、解释层默认收起与功能短标签（M5D111）

- 决策：桌面启动器只以本 `.app-profile` 的可见 Edge 窗口为成功，先清本 profile 无窗口残留再带 `?v=VERSION&app=1` 重试，失败才回退默认浏览器；解释小字统一加 `data-ex` 默认隐藏，由顶栏 `?`/键盘 `?` 切换、`Esc` 收起，输入态不抢键；功能按钮用短标签，完整说法进 `title`/`aria-label`；卡片页用「同板块」折叠索引做 Notion 式关联。本轮未出上线包、未部署。
- 原因：用户报告桌面快捷方式无法正常使用，要求功能文字简写、解释性小字默认不展示、知识库参考 Notion 做法。
- 影响：`学业工作台/start-app.ps1`；`应用/src/explain.js`（新）；首页/板块/卡片/学情/法依程式等模块与 `styles/read.css`；`workbench-usability`、`gaozhong-system-workbench`；版本与状态文档。
- 状态：生效

## 2026-12-18 · U-93 考试事实层进契约与预算、U-87 语文另册/英语 Welcome Unit 收口（M5D91）

- 决策：`content/exam/{format,contrast,tables}.json` 纳入 `validate-content` 计数（examFormat/examContrast/examTables）与 `examHashes`；`subtab.exam` 进模块契约，`content/exam/**` 进归属共享；`check-budget` 增 exam 分片单片 300000 B 上限。语文 taxonomy 必修下/选必 28 篇标 `supplementary` 归「另册（非必修上）」默认折叠，保留源；英语逻辑地图补 Welcome Unit 6 节（按教材原文实际小标题），`build-map.mjs` 英语按单元号固定编号（Welcome=0），旧节 id 不变；9 月课表同步 Welcome Unit。
- 原因：U-93 与 U-87 的可判定工程项已明确且无需用户再拍板；内容类余项（必背原文/音频、越界卡复核、答题格式来源核验、专题回填）缺原文/许可/真实使用，不能造数。
- 影响：content/scripts/validate-content.mjs；content/manifest.json；content/exam/*（只读）；应用/contracts/module-contract.json；应用/contracts/module-ownership.json；应用/scripts/check-budget.mjs；应用/scripts/build-map.mjs；应用/data/map.js；应用/data/curriculum.js；应用/data/taxonomy/YW.js；应用/src/app.js；收件箱/20261214-必修一逻辑地图/英语/*；VERSION；config/workbench.json；本地AGENTS/*；学业工作台/更新日志.md；学业工作台/规划/治理索引.md
- 状态：生效；U-87 余项（理科越界卡、B4/B8 课表联动）与 U-90 合并后按 A 版主题逐批复核

## 2026-12-18 · 用户要求：完成既定任务后出上线包并在 GitHub 开源学业工作台（取消“开源发布不碰”）

- 决策：按用户 2026-12-18 指令，收口可完成的既定工程任务后由 `build-web.ps1 -WithHandoff` 生成本地现行上线包与上线交接；将 GitHub 仓库 Karl1003/gaozhong-system-engineering 设为公开，补 LICENSE 与开源说明，并做一次隐私/本机路径卫生核查；不执行线上部署（线上仍由用户明确发话才上传，每周最多一次）。
- 原因：用户明确要求“给我一个上线包，并把我们的学业工作台在 GitHub 上开源”，并纠正口径为“学业工作台”而非“网站”。
- 影响：学业工作台/发布/*；README.md；LICENSE；本地AGENTS/现在.md；本地AGENTS/决策台账.md
- 状态：生效

## 2026-12-18 · P1 基底第一阶段：双核心进网格、归档休眠兼容与局部特征拆分（M5D90）

- 决策：合入 20261218-P1第一阶段补丁，与 M5D88 重叠处逐处对齐而非整文件覆盖：config/bases.js 六套基底加 tier/feature（冷光核、苏维埃波 core；纸、台账、自然、牛皮 archived）；config/settings.js 派生 ACTIVE_BASES，设置网格只渲染 core，归档旧配置显示归档说明，保留 M5D88 的进场编排 42ms 文案；styles/app-inline.css 只追加 P1 台账表格与纸阅读局部块（保留 M5D88 动效改动）；styles/settings.css 采用自适应两核心网格与归档说明样式。
- 原因：用户已拍板 P1 双核心方案第一阶段；补丁基线为 4.17.0-M5D87，主线此后合入 M5D88 动效与助手补丁，故按差异对齐合入，保留两边改动。
- 影响：学业工作台\应用\config\bases.js；学业工作台\应用\config\settings.js；学业工作台\应用\styles\app-inline.css；学业工作台\应用\styles\settings.css；学业工作台\收件箱\20261218-P1第一阶段补丁\manifest.json；VERSION；config\workbench.json；本地AGENTS\{工程现状,现在,上下文入口,重启包,接管协议,接手卡.json}；学业工作台\规划\治理索引.md；学业工作台\更新日志.md
- 状态：生效；阶段二浏览器复核、阶段三清理归档条目与 check-bases 计数留后；不物理删除归档 CSS、不清理旧 AI 令牌

## 2026-12-18 · 跨平台接手层：任何智能体平台按同一入口接手（M5D89）

- 决策：建立跨平台接手层：根 AGENTS.md 为通用入口，本地AGENTS\接管协议.md 为任何智能体平台接手唯一源（四步、平台矩阵、唯一真相、边界）；平台指针（CodeBuddy、Claude Code、Gemini CLI、Cursor、GitHub Copilot、Trae、Qoder、Cline、Windsurf）只指向 AGENTS.md 与协议；本地AGENTS\接手卡.json 为压缩上下文图（meta.version 随 VERSION）；本地AGENTS\工具\接管体检.ps1 自检环境、核心入口、平台指针、版本一致，-Gates 连 build-all -VerifyIdempotent 与 check-all。
- 原因：用户要求任何智能体平台在任何厂商缺位时都能接手本工程；平台私有记忆只当缓存，状态全部落仓库文件；WorkBuddy 在豆包缺位期按重启包接手并完成 M5D88 的实证留作佐证。
- 影响：本地AGENTS\接管协议.md；本地AGENTS\接手卡.json；本地AGENTS\工具\接管体检.ps1；CLAUDE.md；GEMINI.md；.cursor\rules\00-takeover.mdc；.github\copilot-instructions.md；.trae\rules\project_rules.md；.qoder\rules\project.md；.clinerules\00-takeover.md；.windsurf\rules\00-takeover.md；CODEBUDDY.md；.codebuddy\rules\project.md；本地AGENTS\AGENTS.md；本地AGENTS\上下文入口.md；本地AGENTS\主线与支线.md；本地AGENTS\重启包.md；本地AGENTS\工程现状.md；本地AGENTS\现在.md；学业工作台\规划\治理索引.md；README.md；目录树.md；本地AGENTS\对话开局包.md
- 状态：生效；新增平台只加指针并在协议矩阵登记一行，再跑接管体检

## 2026-12-18 · 单根目录、主线/支线与代码优先（M5D87）

- 决策：唯一工程根（本仓库根，原 E 盘同级材料/归档目录已并入根内）；数据并入根内 `数据收集\`，归档并入根内 `归档\`，不再建 E 盘兄弟根目录。主线 = `学业工作台\应用` + `content` + `本地AGENTS`（可改产品）；支线 = `数据收集\` 下学科采集/AI采集/平台资源/题库/台账等（只读输入，合入主线须验收）。代码优先：狭义架构与功能 100% 由代码呈现，广义产品至少 80% 功能与呈现由代码承担，非代码只允许原料（教材/题库/采集卡/图片/音频/台账）。同步到 GitHub、Obsidian、CodeBuddy（`CODEBUDDY.md` + `.codebuddy/rules/project.md`）、GitHub Desktop 与桌面快捷方式，只维护一个根。
- 原因：三根并列让目录认知分裂、路径频繁漂移；用户要求把编程作为主要实现途径，并以统一工程根同步不同编程工具。
- 影响：AGENTS.md, 本地AGENTS/主线与支线.md, 本地AGENTS/AGENTS.md, 目录树.md, 数据收集/README.md, 数据收集/学科知识采集/README.md, 数据收集/AI工作框架数据收集/README.md, .gitignore, .obsidian/app.json, .vscode/settings.json, 学业工作台/应用/scripts/check-library-sync.mjs, 学业工作台/应用/docs/目录总账.md, 学业工作台/应用/docs/系统工程总纲.md, CODEBUDDY.md, .codebuddy/rules/project.md
- 状态：生效

## 2026-12-18 · 教材 OCR/质量只读审计 ocr_audit（M5D86 / A03）

- 决策：在 textbook-symbols 内并入 ocr_audit.py：只读教材 Markdown，按页锚出待人工复核清单（PUA/U+FFFD/乱码/空页/仅图片页/缺图/表格列/语文脚注），不猜符号、不自动改教材。
- 原因：落实 P0 借鉴项 A03，把豆包/千问低置信标注与人工复核规则变成可重复审计，先定位 449 份教材中的真实问题页。
- 影响：本地AGENTS/.skills/textbook-symbols/scripts/ocr_audit.py, 本地AGENTS/.skills/textbook-symbols/SKILL.md, 学业工作台/收件箱/20261218-教材OCR复核/ocr-review.md, 数据收集/平台资源库/_综合索引/工程借鉴清单.md
- 状态：生效

## 2026-12-18 · 语文必背册次目录与教材同步单列（M5D86）

- 决策：语文必背考查篇目以 curriculum-policy.json 为单一源，按统编教材册次（必修上/必修下/选必上/选必中/选必下/其他课标补充）归并；课标选修/教材同步篇目与必修下册非必背汇编篇目分别单列，不混入必背考查清单；《高中必背古诗文》按用户口述登记目录框架，各栏数量由实际条目派生，不在代码写死。
- 原因：用户口述只到必修且含非必背汇编篇目，必须先分清教材同步、非必背课文与必背考查清单；同时落实“不要写死数字”的口径，避免把教辅或口述数字写进闸门与界面。
- 影响：学业工作台/应用/contracts/curriculum-policy.json, 学业工作台/应用/scripts/build-subview.mjs, 学业工作台/应用/scripts/check-policy.mjs, 学业工作台/应用/data/templates.js, 学业工作台/应用/data/recite-extra.js
- 状态：生效

## 2026-12-18 · 台账数据清洗脚本 clean-ledger（M5D85 / A02）

- 决策：新增应用脚本 clean-ledger.mjs：只读学习记录与 CSV/TSV，多表按完全同名表头合并，异常隔离并输出质量报告；编码/表头疑义不自动修。
- 原因：落实 P0 借鉴项 A02，把千问的 INSPECT/字段校验/不可自动修复边界转成可执行的本地闸门，服务学习记录与成绩台账。
- 影响：学业工作台/应用/scripts/clean-ledger.mjs, 学业工作台/工作台账/学习记录/README.md, 数据收集/平台资源库/_综合索引/工程借鉴清单.md
- 状态：生效

## 2026-12-18 · 学情页导出单文件离线报告（M5D84 / A01）

- 决策：学情页 #progress 新增『导出离线报告』：用内联 SVG 和快照 JSON 生成单文件 HTML，不引 CDN；资源线借鉴清单 A01 完成。
- 原因：落实 P0 借鉴项 A01，让学情周报可离线归档、打印和发给 AI，减少联网依赖。
- 影响：学业工作台/应用/src/modules/progress.js, 学业工作台/应用/contracts/module-contract.json, 学业工作台/应用/scripts/check-render.mjs, 数据收集/平台资源库/_综合索引/工程借鉴清单.md
- 状态：生效

## 2026-12-18 · 学情页读入台账周报（M5D83）

- 决策：学情页周报采用路线 A：study-report.mjs 默认同时写 week-YYYYWww.md 与 study-report.json（schema: workbench/study-report/v1，含三指标样本数、六科累计 subjects 与本周 v2 摘要 weekRecords）；#progress 增加台账周报面板与「导入周报 JSON」，导入结果写入本机键 sz-assets-study-report-v1（state-keys.json 登记 31 键），展示三指标、六科累计与本周记录；本机作答与台账复盘分开口径，空样本不造数；导入不改台账文件。改构建 DAG 的路线 B 不采用；收口 U-88，版本 4.13.0-M5D83。
- 原因：U-88 要求学情页能读台账周报；路线 A 不改变 14 节点构建 DAG，也不让浏览器直接写台账，保持单源与边界清晰。
- 影响：学业工作台/应用/scripts/study-report.mjs; 学业工作台/应用/src/modules/progress.js; 学业工作台/应用/styles/module-progress.css; 学业工作台/应用/src/modules.index.js; 学业工作台/应用/config/state-keys.json; 学业工作台/应用/contracts/module-contract.json; 学业工作台/应用/docs/目录总账.md; 学业工作台/工作台账/未完成.md; 学业工作台/工作台账/学习记录/README.md; 本地AGENTS/.skills/study-backfill/SKILL.md; 本地AGENTS/工程现状.md; 本地AGENTS/现在.md; 本地AGENTS/上下文入口.md; 学业工作台/规划/治理索引.md; 学业工作台/更新日志.md
- 状态：生效

## 2026-12-18 · 并入内容线专题、助手语音与资源线技能（M5D82）

- 决策：内容线 20 个有效专题全部并库为 active（6 科；507 格、693 缺口、94 槽位、55 条工具边、9 个承接工具、5 个工具需求；数学·集合与逻辑按 C 单内核不通过暂缓在收件箱，不并库；专题暂停扩项，后续只按学习反馈回填既有 openSlots/deep）；页内助手升 v0.4，并库本机 faster-whisper 离线语音与浏览器语音/打字三层、可见转写、撤销与自检，保留真实题库口径；资源线 5 个平台技能随主线入库并独立成 platform-resources 包（不属产品路由，skill-packs 6 包）；实验室与模型工具方案 v0.3、离线原型与 REA 拆解留后续参考待拍板（U-96）；版本 4.12.0-M5D82。
- 原因：用户要求盘点资源线、内容线、人机连接线新成果，该并主线的并库、该参考的留参考；同时修复助手 v0.4 基于旧 v0.3 会回退 M5D80 真实题库口径的问题。
- 影响：学业工作台/content/topics/; 学业工作台/应用/src/assistant.js; 学业工作台/工具链/巧传成范/server/server.js; 学业工作台/工具链/巧传成范/server/lib/asr.js; 学业工作台/工具链/巧传成范/server/lib/asr_worker.py; 本地AGENTS/skill-packs.json; 本地AGENTS/.skills/platform-*/; 本地AGENTS/.skills/resource-preset/; 本地AGENTS/.skills/topic-build/SKILL.md; 本地AGENTS/.skills/workflow-automation/SKILL.md; 本地AGENTS/AGENTS.md; 学业工作台/工作台账/未完成.md; 学业工作台/工作台账/智能体团队名册.md
- 状态：生效

## 2026-12-18 · 清理旧案废料并沉淀 workspace-upkeep 更新技能（M5D81）

- 决策：清理活跃区旧 M5D78 上线包与旧交接、11-29 旧工况台账、旧迁移日志、误放本地AGENTS/index.json 与六项原则旧全景图，归档至归档区 20261218-更新清理（归档根下主题目录）；新增 workspace-upkeep Skill（含只读 scan-waste.mjs）固化清理、归档、上下文压缩与现状更新流程；版本升至 4.11.0-M5D81，发布目录不再保留现行旧包，线上仍为 4.8.0-M5D77。
- 原因：旧包、旧图和漂移文档会误导后续会话；多次清理与更新现状的判定需要沉淀为可复用 Skill，避免每次重新摸索。
- 影响：本地AGENTS/.skills/workspace-upkeep/SKILL.md; 本地AGENTS/.skills/workspace-upkeep/scripts/scan-waste.mjs; 本地AGENTS/skill-packs.json; 本地AGENTS/.skills/workflow-automation/SKILL.md; 本地AGENTS/AGENTS.md; 本地AGENTS/工程现状.md; 本地AGENTS/现在.md; 本地AGENTS/上下文入口.md; 学业工作台/更新日志.md; 学业工作台/规划/治理索引.md; 学业工作台/盘点/清理记录-20261218-更新瘦身.md; 学业工作台/发布/README.md; 学业工作台/全景图/README.md; 应用/contracts/engineering-ledger.json; 应用/VERSION; 应用/config/workbench.json
- 状态：生效

## 2026-12-18 · 真实题库接入与练习视图重建（M5D80）

- 决策：停止自造题，活动区接入 content/quiz/ 真实题库：2026 湖北高考 163 题、思想方法导引四科例题 919 题、必修一/必修上教材原题 245 题（数理生化，OCR 标注），共 1,327 题 / 14 分片，由 extract-quiz.mjs 抽取、validate-content 校验、build-quiz.mjs 投影为 data/quiz-index.js + data/quiz/*.js 按需加载；#practice 为真实题库视图（来源/学科/方法筛选、KaTeX 公式、选择题提交判分、主观题与导引例题展开思路解答反思、教材题对照课本），练习状态键 wb-practice-v2 登记状态源。自产 1,123 题与 99 条板块题组继续隔离在 content/quarantine/quiz/，不读取、不回流、不导出；后续新增题只能来自真实权威题源并对齐湖北卷口径，禁止自造。
- 原因：用户指出自造习题与高考湖北卷严重不适配，要求停止自造并以真题、导引例题、教辅与教材原题为题源；同时首屏不能塞入题库，必须按需分片；旧口径（活动区 0 题、#practice 仅隔离说明）需同步清理避免误导。
- 影响：学业工作台/content/quiz/,学业工作台/content/scripts/extract-quiz.mjs,学业工作台/content/scripts/validate-content.mjs,学业工作台/应用/scripts/build-quiz.mjs,学业工作台/应用/scripts/build-data.mjs,学业工作台/应用/src/modules/practice.js,学业工作台/应用/styles/module-practice.css,学业工作台/应用/vendor/katex/,学业工作台/应用/contracts/build-dag.json,学业工作台/应用/contracts/module-contract.json,学业工作台/应用/config/state-keys.json,学业工作台/应用/scripts/check-budget.mjs,学业工作台/应用/scripts/check-render.mjs,学业工作台/应用/scripts/check-export-ui.mjs,学业工作台/应用/scripts/check-paths.mjs,本地AGENTS/AGENTS.md,本地AGENTS/现在.md,本地AGENTS/工程现状.md,本地AGENTS/上下文入口.md,本地AGENTS/.skills/workbench-content/SKILL.md,学业工作台/content/README.md,学业工作台/更新日志.md
- 状态：生效

## 2026-12-18 · 解行相应三线合一，教材章节唯一主轴（M5D79）

- 决策：解行相应不再设置课本线/思想方法线/专题线并列切换：学科→章→节为唯一学习主轴；节详情内联本节方法并以 open-kn-method 抽屉看完整方法，按板块匹配内嵌本节专题（data-kn-topics）；学科页新增本科专题内嵌分栏与 #subject/<code>/topics 路由；禁止再恢复 __knLine、kn-line-tabs、switch-kn-line 等分线切换实现，专题不另立并列学习线。
- 原因：用户要求课本线、思想方法线、专题线合并为有机整体，避免同源内容被拆成并列入口；同时修复 #/subject 与 #subject hash 下联动栏不注入问题并清理旧死代码与死样式。
- 影响：学业工作台/应用/src/modules/knowledge.js; 学业工作台/应用/src/modules/subject.js; 学业工作台/应用/src/modules/topic.js; 学业工作台/应用/src/tri-rail.js; 学业工作台/应用/src/actions.js; 学业工作台/应用/src/router.js; 学业工作台/应用/src/app.js; 学业工作台/应用/styles/increments.css; 学业工作台/应用/styles/read.css; 学业工作台/应用/scripts/check-render.mjs; 学业工作台/应用/contracts/module-contract.json; 学业工作台/应用/docs/对象连接总表.md; 学业工作台/更新日志.md; 本地AGENTS/现在.md; 本地AGENTS/工程现状.md; 本地AGENTS/上下文入口.md
- 状态：生效

## 2026-12-17 · 专题 v2 六科并库与 Skill 分层（M5D76）

- 决策：内容线 7 份专题草案并入 content/topics（6 科 7 active，schema v2），专题视图按面/注/深三层与逻辑链渲染，矩阵仅在对象×维度按格区分时使用；项目 Skill 分产品/内容与通用教材处理两层，textbook-symbols、textbook-figures 不属工作台产品且不进自动巡检；技能与工作流选择先看 workflow-automation 路由表。
- 原因：内容线与资源线新内容到箱；此前专题只有数学函数一例、旧 v1 字段无法承接新草案；需避免把通用教材处理技能混入工作台路由。
- 影响：content/topics/**、content/schemas/topic.schema.json、应用/scripts/build-topics.mjs、应用/scripts/check-topics.mjs、应用/src/modules/topic.js、应用/styles/module-topic.css、本地AGENTS/.skills/{topic-build,textbook-symbols,textbook-figures}/SKILL.md、本地AGENTS/skill-packs.json、应用/config/workflows.json、上下文入口.md、现在.md、工程现状.md、更新日志.md
- 状态：生效

## 2026-12-17 · 工作流自动化、技能打包与反馈自进化（M5D75）

- 决策：新增 engineering-playbook、workflow-automation、skill-packager 三个项目 Skill（共 21 个）；skill-packs.json 定义 core-engineering/content-learning/quality-principles/all 四个包并打包到 学业工作台/发布/技能包/（不入库）；config/skills.json 24 条能力、workflows.json 9 条工作流，run-workflow.mjs 增 --validate/--list/--trigger，build-config.ps1 构建期校验能力与技能格式；auto-plan.json + 工具/auto-run.ps1 按周/技能变化/源码变化/日检条件触发并写 自动化状态.json（本机每日 20:30 任务可选 InstallTask，不自动部署、不处理手机版）；workbench-evolve 扫描写 进化扫描.json 与 docs/反馈与提案.md，apply-skill-change.mjs 提供单替换补丁、归档备份、Skill变更.jsonl 与哈希核对回滚，当前为自动观测提案+人工确认应用的局部自进化，全面无人值守未开放。
- 原因：用户要求总结工作与工程经验制作并打包不同 Skill、制作工作流实现局部到全面自动化，并按输出数据反馈升级 Skill 实现局部到全面自进化；旧配置仍有旧验收/六项原则口径，扫描只有只读打印，缺少受控应用与回滚。
- 影响：本地AGENTS/.skills/{engineering-playbook,workflow-automation,skill-packager,workbench-evolve,gaozhong-system-workbench,workbench-content}; 本地AGENTS/skill-packs.json; 本地AGENTS/auto-plan.json; 本地AGENTS/工具/auto-run.ps1; 学业工作台/应用/config/{skills.json,workflows.json,workbench.json}; 学业工作台/应用/scripts/{run-workflow.mjs,build-config.ps1}; 学业工作台/应用/docs/{能力清单.md,工作流反馈.md,反馈与提案.md,目录总账.md}; 本地AGENTS/{AGENTS.md,现在.md,工程现状.md,上下文入口.md,决策台账.md}; 学业工作台/{更新日志.md,工作台账/进化扫描.json,工作台账/自动化状态.json}
- 状态：生效

## 2026-12-17 · 自产题库整体隔离与练习口径收口（M5D74）

- 决策：自产 1,123 题与 99 条板块题组迁入 content/quarantine/quiz/，只作隔离资料与统计参考，不得作为练习、押题、答案依据或推荐；不再作为活动区题源，不构建、不判分、不推荐、不进搜索与进度、不进导出。正式练习以教材习题、学校试卷与历年真题为准；今后若新增习题必须对齐湖北卷真题口径并先定验收闸门，不得直接回流活动区。（M5D80 更新：活动区已接入 content/quiz/ 真实题库 1,327 题；自产题隔离与不回流边界继续有效，原「活动区 0 题」表述撤销。）
- 原因：用户实测自产练习题与高考湖北卷命题方式严重不适配，继续使用会误导练习方向并挤占首屏预算；保留分科/题型/层级统计作为覆盖度参考，其余退出活动链路。
- 影响：content/quarantine/quiz/,content/manifest.json,content/scripts/validate-content.mjs,content/scripts/audit-data.mjs,应用/src/modules/practice.js,应用/src/modules/progress.js,应用/scripts/check-budget.mjs,应用/scripts/check-export-ui.mjs,应用/docs/,本地AGENTS/AGENTS.md,本地AGENTS/现在.md,本地AGENTS/工程现状.md,学业工作台/更新日志.md
- 状态：部分撤销（M5D80 起活动区接入真实题库；自产题隔离/不回流仍生效）

## 2026-12-17 · 工程规划与建设文档按 4.5 现状对齐

- 决策：工程规划现行入口统一为学业工作台/规划/治理索引.md；2026-12-15/16 旧方案只作历史证据并加横幅，不再按产出物、应用-v2、工作台规划等旧路径施工；现行版本、构建节点、闸门数与路线图只写 4.5.0-M5D71 实测口径（13 节点/21 项/34 路径）。
- 原因：旧入口文档停留在 4.1.0-M5D67、20 项与旧路径，易误导后续接手；2026-12-17 完成文档重写并归档 36.6 MB 工程废料。
- 影响：本地AGENTS/上下文入口.md,本地AGENTS/AGENTS.md,本地AGENTS/工程现状.md,学业工作台/规划/治理索引.md,学业工作台/应用/README.md,学业工作台/应用/docs/*.md,目录树.md,学业工作台/盘点/清理记录-20261217-工程废料.md
- 状态：生效

## 2026-12-17 · V4.5 三位一体联动与第七项原则工程化（M5D71）

- 决策：新增 defer 联动层 src/tri-rail.js（不计同步载荷）：解行相应节详情顶部四步路径解→行→相→应、底部更多入口条，知识/卡/板块/学科/专题/工具/法依程式各页统一三格联动栏；知识节无显式板块链时按节名/章名匹配本科板块，专题矩阵待补格改·并修复超宽，工具卡只挂1个主板块+专题。新增第七项原则工程化：总纲 v2.2 §3.7、七项原则执行清单 v1.3、principle-engineering Skill，check-modules 增工程化机检（版本四处同源、构建DAG与21项闸门脚本有效、模块归属完整）输出七项。版本升 4.5.0-M5D71。
- 原因：用户要求真正落实三位一体联动、把解行相应做清晰实用，并新增第七项原则工程化、处处体现七项原则；V4.4 改版幅度与联动不足。
- 影响：学业工作台/应用/src/tri-rail.js, src/app.js, src/modules/topic.js, styles/read.css, index.html, scripts/check-modules.mjs, docs/系统工程总纲.md, docs/七项原则执行清单.md, contracts/gate-catalog.json, contracts/workbench.json, contracts/module-ownership.json, 本地AGENTS/AGENTS.md, 本地AGENTS/.skills/principle-*, 本地AGENTS/现在.md, 本地AGENTS/工程现状.md, 学业工作台/更新日志.md
- 状态：生效

## 2026-12-17 · M5D70 统一操作坞与成套编排动效

- 决策：右下角只保留一个 #wbDock（取用+问一问并排胶囊，面板互斥并贴坞上方 16px）；取用读当前页上下文并支持 HTML/Markdown；编排动效只在 depth.css 第 14 节、进场用 animation-fill-mode:backwards 不占 transform；工具页卡片按内容高度排布。
- 原因：用户反馈语音助手与模块化取用入口重叠且不实用、动效缺失、工具卡留大片空白，要求 V4 改版可见可感。
- 影响：学业工作台/应用/styles/read.css；学业工作台/应用/styles/depth.css；学业工作台/应用/config/settings.js；学业工作台/应用/src/app.js；学业工作台/应用/src/assistant.js；学业工作台/应用/src/modules/export-ui.js；学业工作台/应用/docs/信息显示与排版规范.md
- 状态：生效

## 2026-12-17 · V4.3 显示与信息排版整改（M5D69）

- 决策：信息按「先结论/结构，再细节，配图按需」排布；全局版式覆盖统一落 `styles/read.css`（最后加载、不改基底令牌），细则唯一源 `docs/信息显示与排版规范.md`；逻辑地图与结构图只用文字节点与连线，禁止任何 `<image>`/`<img>`/`<foreignObject>`，解行相应 `data-kn-map` 必须排在配图之前；卡片/实验卡/深化视图/节详情配图默认用 `<details>` 收起，`#figures` 配图库作为唯一集中看图入口；右栏重复「原则」卡移除；`check-render` 增地图无图与结构图顺序判据。本轮只做基础显示层与关键路径，模块级逐页精修立 `U-95` 继续。
- 来源：用户 2026-12-17 指示「日志/前端显示多多费心，注意信息量、信息处理与人的接收习惯；减少图片利用，至少逻辑思维地图里不能使用图片，思维导图被图片覆盖很糟糕；每个细节架构好好整改」。
- 影响：`styles/read.css`、`index.html`、`src/modules/knowledge.js`、`src/modules/card.js`、`src/modules/subject.js`、`src/subview.js`、`src/map.js`、`src/app.js`、`scripts/check-render.mjs`、`assets/figures/**`（14 个 SVG 补 `xmlns:xlink`）、`docs/信息显示与排版规范.md`、`docs/风格契约.md`、`docs/INDEX.md`、`docs/V4总体设计.md`、`docs/目录总账.md`、`本地AGENTS/工程现状.md`、`本地AGENTS/现在.md`、`工作台账/未完成.md`（U-95）、`学业工作台/更新日志.md`。
- 状态：生效

## 2026-12-17 · V4.2 专题化内容架构与三区三桥（M5D68）

- 决策：专题不新增顶层产品域，归「解行相应」；路由 `#subject/<CODE>/topic` 与 `#topic/<id>`；五类模板（object-matrix / process-condition / method-variant / text-item / writing-block）不搞六科同构；首例数学·函数专题按人教A版必修第一册（B 版只作方法补充）；既有卡/题/图/方法/工具只引用不复制，缺口如实写待补；专题数据按学科分片、defer 加载，不增首屏同步载荷；工具反向索引用 `content/topics` 的 `toolEdges` 构建生成 `data/topic-tools.js`，工具产出只作候选稿落收件箱；`contracts/tri-bridge.json` 为六桥唯一契约，法依程式只读投影「三桥／人的系统」，`记录.jsonl` 留本地且浏览器不直接写；新增 `check-topics.mjs` 为第 21 项闸门，构建 DAG 13 节点，`check-render` 34 条路径。
- 来源：内容线对话（会话 `38460496195660290`）用户新思路 + 内容线 `收件箱/20261217-专题化内容架构/` 九项建议；用户已答 3 项（归解行相应、数学 A 版、先做函数），其余 6 项按最优方案采用；不新建同名子智能体。
- 影响：`content/schemas/topic.schema.json`、`content/topics/SX/FX.json`；应用 `scripts/build-topics.mjs`、`build-tri-bridge.mjs`、`check-topics.mjs`；`contracts/tri-bridge.json`、`build-dag.json`、`gate-catalog.json`、`module-contract.json`、`module-ownership.json`；`config/skills.json`、`workflows.json`；`src/modules/topic.js`、`topic-*/toolbox/build/subject` 模块、`router.js`、`app.js`、`actions.js`；`styles/module-topic.css` 等；`docs/资源与内容架构.md`、`V4总体设计.md`、`目录总账.md`；`本地AGENTS/工程现状.md`、`现在.md`；`工作台账/未完成.md`（立 U-94）。
- 状态：生效

## 2026-12-17 · V4.1 工程架构升级（M5D67）

- 决策：升 `4.1.0-M5D67`，把已收集的答题格式、考点辨析、知识表与必背口径接进六科「考试」子视图（`#subject/<科>/exam`），语文额外给必背 60 篇清单；建立教材口径单一源 `contracts/curriculum-policy.json`（湖北省武汉市新高考全国卷；数学人教A版为主、人教B版仅作方法补充；语文必背 60 篇=文言 20+诗词曲 40，古诗词诵读 19 首在列，《沁园春·长沙》课内拓展）；新增第 20 项闸门 `check-policy.mjs`，`check-all` 与 `gate-catalog` 同步为 20 项；`append-note --from-progress` 把 `#progress` 导出 JSON 归档为复盘记录。
- 子智能体复用：V4.1 只读审计继续唤醒原协调员 `o_000ztwEA8As`，并复用其下原五条线 `s_000ztwEyyas/s_000ztwEa1AT/s_000ztwEaKF2/s_000ztwEae8f/s_000ztwEaxfK`，不新建同名子智能体；产物落 `收件箱/20261217-V4.1架构升级/`。
- 原因：用户多次强调实用性第一，要求把资料真正用起来、必背按湖北考纲、数学按学校使用的人教A版，不要让已建子智能体闲置。
- 影响：学业工作台/应用/contracts/curriculum-policy.json；应用/scripts/check-policy.mjs、build-subview.mjs、check-all.ps1、check-render.mjs；应用/src/subview.js、app.js、modules/subject.js；应用/styles/increments.css；应用/docs/资源与内容架构.md；本地AGENTS/.skills/study-backfill/scripts/append-note.mjs；学业工作台/收件箱/20261217-V4.1架构升级
- 状态：生效

## 2026-12-17 · V4 学习操作系统升级（M5D66）

- 决策：升 `4.0.0-M5D66`，以「学情闭环、工程透明、内容治理、反馈自进化」四梁推进 V4：新增只读本机状态的 `#progress` 学情驾驶舱；学习记录新写 `study-note/v2` 并配 `study-report.mjs` 周报；法依程式工程面板读 `contracts/gate-catalog.json` 展示全量 19 项闸门目录（构建期只实测契约/路径，不把未跑写成 PASS）；`docs/V4总体设计.md` 为 V4 总纲，六项原则执行清单升 v1.2。
- 子智能体规则：主 Agent 每条请求只创建一个协调员；协调员按总纲派子智能体，只读审计产物落 `学业工作台/收件箱/<日期>-<主题>/`，主线合入；**复用已有子智能体 `agent id` 优先，禁止为同一主题每轮新建同名子智能体**。
- 原因：用户要求从 V3.x 做一次彻底升级到 V4.x，调动所有子智能体，并强调实用性、六项原则与反馈自进化；V3 学情分散、记录无法算闭环率、工程面板只露 2 项闸门。
- 影响：学业工作台/应用/src/modules/progress.js; styles/module-progress.css; src/actions.js; src/router.js; src/modules.index.js; src/modules/build.js; scripts/build-engineering-status.mjs; scripts/study-report.mjs; contracts/gate-catalog.json; contracts/module-contract.json; 本地AGENTS/.skills/study-backfill; 学业工作台/应用/docs/V4总体设计.md; 学业工作台/收件箱/20261217-V4大升级
- 状态：生效

## 2026-12-17 · 学习计划闭环与六项原则 Skill（M5D65）

- 决策：总览的今日课表每节可转今日任务（按 planId 去重），任务开始按方法→板块→学科顺序直达；今日推进默认跟随课表当前/下一节学科，推荐可一键接到任务。六项原则各设独立 Skill（principle-practicality/systematic/modularity/minimalism/integration/unification），原则类反馈改对应 Skill，流程类反馈改 workbench-evolve；扫描入口 evolve-scan 读取学习记录、人机连接、未完成、工作流运行与原则 Skill 状态。
- 原因：用户要求学业工作台真正结合学习任务与学习计划，实用性第一，并把六项原则做成可依据后续反馈持续升级的 Skill。
- 影响：本地AGENTS/.skills/principle-*; 本地AGENTS/.skills/workbench-evolve; 学业工作台/应用/src/modules/today.js; 学业工作台/应用/src/actions.js; 学业工作台/应用/src/app.js
- 状态：生效

## 2026-12-17 · 学业工作台学习入口与题库分片（M5D64）

- 决策：学科页默认显示课本目录并给语文必背/英语应用文入口；题库拆为清单+6 学科分片按需加载；地图 URL 改 1 基；配图许可审计与补挂 secId；六项原则巡检问题登记未完成 U-80～U-84，不擅自删源。
- 原因：用户要求工作台能直接辅助每天的自学：背诵入口要一眼可见、解行相应要能看出第几章第几节、练习与配图要可达；智能体巡检发现越界内容与归属缺口，需登记待内容线逐条核。
- 影响：学业工作台/应用/src/modules/subject.js、data/quiz-loader.js、data/quiz-bank/*、src/modules/figures.js、scripts/build-map.mjs、scripts/build-figures.mjs、工作台账/未完成.md
- 状态：生效

## 2026-12-17 · 配图库、页内助手与资源按节挂载（M5D63）

- 决策：配图作为解行相应当料归入 #figures 配图库（侧栏/解行相应/学科页/节详情四入口，全量随包）；页内助手作为壳层能力 defer 加载（不改 app.js、不写 localStorage）；资源地图产物必须带 sectionId 并在节详情按节号精确挂载，不以标题猜测为主。
- 原因：用户明确要求配图全域可达、页内助手接入、资源线与内容线真正进产品；原实现按标题猜导致深链挂不到节，资源输出缺 sectionId。
- 影响：应用/src/modules/figures.js、应用/src/assistant.js、应用/src/modules/knowledge.js、应用/scripts/build-card-brief.mjs、应用/scripts/build-figures.mjs、content/knowledge/figures.json、content/knowledge/card-brief.json、应用/contracts/module-contract.json、应用/contracts/module-ownership.json、应用/styles/increments.css
- 状态：生效

## 2026-12-17 · 上线后收尾（M5D62）：网页版配图补齐、静态资源按需打包、手机版旧书签过渡、README 本版变更

- 决策：build-web.ps1 必须复制 assets/figures（全部配图）并断言源与包内数量一致；网页版根图标只带 manifest 引用的 app-icon-192/512 与站点根 favicon，不复制 product-* 与 app-icon-256/ico；旧手机版书签 守中致通-手机版.html 生成跳 index.html 的过渡页，不重建手机版单文件；生成的网页版 README 增加本版变更。
- 原因：Trae 上线反馈 assets 需盘点、手机版旧入口 404、README 缺本版变更；盘点发现网页版构建漏复制 assets/figures，导致 data/figures.js 配图清单在线上断链，必须补回。
- 影响：学业工作台/应用/scripts/build-web.ps1,学业工作台/应用/VERSION,学业工作台/应用/config/workbench.json,学业工作台/应用/README.md,本地AGENTS/AGENTS.md,本地AGENTS/现在.md,本地AGENTS/工程现状.md,学业工作台/更新日志.md,学业工作台/工作台账/未完成.md
- 状态：生效

## 2026-12-16 · M5D61：必背归解行相应、总览面板控件显性化、对象连接成表

- 决策：三位一体口径：背诵/必背是解行相应的料，不设独立 #recite 视图与 recite.js；语文学科页「必背」分栏（#subject/YW/recite）承接原文/注释/译文/句式/筛选/间隔打卡，旧 #recite 重定向到该路由；若当工具用必须在巧传成范登记。总览六块每块顶栏显性给拖动柄、尺寸（自适应→窄约1/4→半宽→整行）、版式（默认→冷光→台账→苏式）、收起/展开，并给重置布局；新增共享 src/dash-layout.js，指针拖动+FLIP 即时重排，状态键 wb-dash-today-size-v1 登记为 prefs（共30键）。每个卡/板块/料的对象连接、入口与出链入链维护在 应用/docs/对象连接总表.md，并经 AGENTS 接手先读挂接。
- 原因：用户要求三位一体维持、必背归料、架构连接清楚、面板大小与格式切换看得见且拖动/改尺寸瞬时自然；原有 skin 按钮存在于逻辑但页面未发出，HTML5 拖动和隐藏手柄导致越用越乱。
- 影响：学业工作台/应用/src/dash-layout.js,学业工作台/应用/src/modules/today.js,学业工作台/应用/src/modules/subject.js,学业工作台/应用/src/modules/knowledge.js,学业工作台/应用/src/actions.js,学业工作台/应用/src/router.js,学业工作台/应用/styles/module-today.css,学业工作台/应用/styles/increments.css,学业工作台/应用/docs/对象连接总表.md,学业工作台/应用/contracts/module-contract.json,学业工作台/应用/contracts/module-ownership.json,学业工作台/应用/config/state-keys.json,本地AGENTS/AGENTS.md
- 状态：生效

## 2026-12-16 · 日常自学可用性整改：总览弹性面板、今日课表、速记收文件、背诵入口、解行相应章号与学习动作（M5D60）

- 已撤销（M5D61）：新增独立背诵视图 #recite 与侧栏「背诵 · 必背」入口已撤销，改为语文学科页「必背」分栏，旧 #recite 重定向到 #subject/YW/recite；其余条继续生效。

- 决策：总览六块（学习速记／今日课表／今日推进／今日任务／快捷／今日方法）改为可拖动排序、可就地收成小条并弹性重排；新增按天保存的今日课表（沿用上次、课间自动标出）；学习速记支持最多 8 个 ≤20 MB 文件（元数据 wb-quick-notes-v1，文件本体 IndexedDB wb-quick-files）；新增独立背诵视图 #recite 与侧栏「背诵 · 必背」入口；解行相应章/节标题按教材原样显示，每节给「背／练本节题／看板块卡／看教材」直达与内联方法步骤；语文节图去掉 mermaid 括号标签并放大可读；#railSys 只留设置，状态入口收进法依程式页头。实体编号（卡号/板块号）仍不进入前台可见文本。
- 原因：用户 2026-12-16 紧急整改：找不到文言文背诵入口；总览面板不能随位置自适应、收起不缩面板、今日推进在底部不好调；速记不能收文件；底部图标拥挤且练习/方法/状态属后台；方法落不到做题；解行相应看不到第几章第几单元。百度搭子《学习闭环改造指令 v1》为建议件：吸收「从造内容转向用内容」，其 v2 schema／三指标周报／三闸门／14 天分批记 U-76 待评估，不在本轮并行开工。
- 影响：学业工作台/应用/src/modules/today.js; recite.js; knowledge.js; src/actions.js; src/router.js; src/modules.index.js; src/app.js; src/modules/build.js; src/map.js; scripts/build-map.mjs; scripts/check-numbers.mjs; scripts/check-render.mjs; index.html; config/state-keys.json; contracts/module-ownership.json; contracts/module-contract.json; styles/increments.css; styles/module-today.css; 应用/data/map.js; content/knowledge/map.json; 本地AGENTS/AGENTS.md; 本地AGENTS/现在.md; 本地AGENTS/工程现状.md; 学业工作台/更新日志.md; 学业工作台/工作台账/未完成.md
- 状态：生效（2026-12-16，3.21.25-M5D60；check-all 19 项 FAIL 0，build-all 幂等）；独立 #recite 视图与 recite.js 已撤销（M5D61）

## 2026-12-16 · 学习速记与学习补录闭环（M5D59）

- 决策：总览页新增「学习速记」模块（wb-quick-notes-v1）并置顶首屏：支持学科/类型、Ctrl+Enter 保存、已处理/撤回、删除、复制待补录 Markdown 给 AI、导出 JSON；聊天里的学习信息统一走 study-backfill 技能经 append-note.mjs 落 工作台账/学习记录/记录.jsonl（学习记录.md 自动生成），不改应用与内容源；需要并进题库/卡片/任务另走主线。
- 原因：用户要求本轮以实用性为主：打开即可立刻上手，后续学习过程中发来的信息能由助手转换补录。
- 影响：应用/src/modules/today.js; 应用/src/actions.js; 应用/styles/module-today.css; 应用/config/state-keys.json; 本地AGENTS/.skills/study-backfill/SKILL.md; 本地AGENTS/.skills/study-backfill/scripts/append-note.mjs; 学业工作台/工作台账/学习记录/README.md; 本地AGENTS/AGENTS.md
- 状态：生效

## 2026-12-16 · 状态源升版与工程推进生成物接回构建（M5D58）

- 决策：localStorage 状态键登记于 config/state-keys.json（schemaVersion=1）；旧状态用 scripts/migrate-state.mjs 迁移到 workbench-state/v1 规范 JSON，导出/导入以 scripts/check-state.mjs 校验字节一致并接入 check-all；src/engineering.js 入 build-dag 与 check-generated，generatedAt 取 product.updated。
- 原因：法依程式面板曾停在 3.19.0 旧快照且不入哈希；不可再生学习状态缺版本与导出校验；需让推进面板与状态源可复核、构建幂等。
- 影响：学业工作台/应用/config/state-keys.json,学业工作台/应用/scripts/migrate-state.mjs,学业工作台/应用/scripts/check-state.mjs,学业工作台/应用/scripts/build-engineering-status.mjs,学业工作台/应用/contracts/build-dag.json,学业工作台/应用/scripts/check-all.ps1
- 状态：生效

## 2026-12-16 · 外包优先与百度搭子高频派单

- 决策：凡可判定、边界清楚、只读回稿的活先外包给其他模型或平台；百度搭子（DuMate）可频繁外包，不心疼额度；其他模型能外包就外包，外包不了或涉主线产品代码由主线执行。
- 原因：用户 2026-12-16 要求把及时外包写进工作方法与工程工作流，减少主线上下文负担并提高并行产出。
- 影响：本地AGENTS/AGENTS.md；本地AGENTS/.skills/waibao-dispatch/SKILL.md；学业工作台/应用/config/workflows.json（outsource-first）；学业工作台/应用/config/skills.json（outsource.route）；学业工作台/应用/scripts/outsource-route.mjs
- 状态：生效

## 2026-12-16 · 布局口径（M5D54）：侧栏底部四入口、解行相应折叠、工具专注、总图入口

- 决策：侧栏底部固定练习/方法/状态/设置四图标（#railSys），导航区独立滚动；解行相应折叠用 is-nav-folded 收成 36px 窄条；状态卡片折叠须真正收起高度；巧传成范打开工具切专注视图并隐藏右栏；工程面貌总图移入应用/全景图.html 并由法依程式页头直达。
- 原因：用户 2026-12-16 部署：解行相应折叠后大片空白与横向溢出、状态页只收文字不收面板、侧栏底部入口被挤出视口、工具内嵌局促、总图找不到入口。
- 影响：学业工作台/应用/index.html; 学业工作台/应用/src/app.js; 学业工作台/应用/src/actions.js; 学业工作台/应用/src/modules/knowledge.js; 学业工作台/应用/src/modules/today.js; 学业工作台/应用/src/modules/toolbox.js; 学业工作台/应用/src/modules/build.js; 学业工作台/应用/src/map.js; 学业工作台/应用/src/modules/cursor-fx.js; 学业工作台/应用/styles/increments.css; 学业工作台/应用/styles/depth.css; 学业工作台/应用/styles/bases.css; 学业工作台/应用/全景图.html
- 状态：部分已撤销（2026-12-16 M5D60：#railSys 只留设置；练习/方法/状态退出底部图标行，状态收进法依程式页头；其余口径生效）

## 2026-12-16 · 2026-12-16 外观与解行相应双线口径（M5D53）

- 决策：冷光核配方 极光25/战术HUD35/工程蓝图25/维度层叠15，禁止紫粉；苏维埃波全站直角(圆角0)且黑红套色（日黑红/夜银白朱红）；纸日间宣纸纤维底、夜间纯黑；牛皮纸保留复古纹理；设置页关闭(X/Esc/关闭)必须提交并持久化当前预览，不得丢弃。解行相应左栏为课本线+思想方法线双读，左栏折叠态隐藏章节与方法列表但保留六科入口，前台可见文本禁止章节号与编号。巧传成范内嵌/悬浮窗通过 tool-bridge 令牌桥同步 data-base/data-theme 与全套 CSS 变量，旧暖色皮肤作废。
- 原因：用户2026-12-16八项部署与验收口径
- 影响：学业工作台/应用/styles/bases.css, 学业工作台/应用/styles/soviet.css, 学业工作台/应用/styles/increments.css, 学业工作台/应用/styles/depth.css, 学业工作台/应用/config/settings.js, 学业工作台/应用/src/modules/knowledge.js, 学业工作台/应用/src/modules/tool-bridge.js, 学业工作台/工具链/巧传成范/site/wb-shell.css, 学业工作台/全景图/工程面貌总图.html
- 状态：部分已撤销（2026-12-16 M5D60：章/节标题恢复教材原样显示，仍禁止卡号/板块号等实体编号；2026-12-18 M5D79：解行相应取消课本线+思想方法线双读，改为教材章节唯一主轴，冷光核/皮肤/折叠态/禁止实体编号等其余口径仍生效）

## 2026-12-15 · 侧栏可拖到 320px

- 决策：主侧栏保留图标 64 与紧凑 176 两档，另加 176–320px 手动拖宽；拖右缘改宽、双击复位、方向键每次 16px，宽度存 sz-prefs-rail-w-v1；图标态隐藏拖柄。
- 原因：用户明确要求侧栏可水平改宽，原“只两态、不拖拽”的口径与现场需求冲突；固定 176 在解行相应页挤压右栏。
- 影响：学业工作台/应用/index.html,学业工作台/应用/src/chrome.js,学业工作台/应用/styles/app-inline.css,本地AGENTS/AGENTS.md
- 状态：生效

## 2026-12-15 · 总览只留一个主行动，练习复习并入今日任务

- 决策：总览首屏主标题写「今天先做这一件」，主按钮只留「开始下一件」；练习与到期复习作为今日任务卡尾部两行，不再各占一个面板。总览面板固定为今日任务、总览快捷、今日方法三块。
- 原因：用户要每屏一主张、次要素不超过三个；练习和复习是今日任务的下一步，不该另起两块抢同一屏。
- 影响：学业工作台/应用/src/modules/today.js,学业工作台/应用/styles/module-today.css,学业工作台/应用/styles/app-inline.css
- 状态：部分已撤销（2026-12-16 M5D60：总览改为六块可拖动/可收起弹性面板，含学习速记、今日课表、今日推进、今日任务、快捷、今日方法）

## 2026-12-15 · 概念卡先修名后移出，不静默删卡

- 决策：概念卡清理分两步：OCR/FRAG 残片移入 unassigned.json 保留可找回；有真实定义但标题截断的卡先修回概念名。处置表落 content/indexes/concept-park.v1.json 与 concept-repair.v1.json，脚本可重跑。
- 原因：概念卡只服务理解；标题是半句会让人停在识别上，但直接删会丢内容证据。
- 影响：content/indexes/concept-park.v1.json,content/indexes/concept-repair.v1.json,content/scripts/park-cards.mjs,content/scripts/repair-cards.mjs
- 状态：生效

## 2026-12-15 · 法依程式解冻为工程面貌页

- 决策：法依程式（build 模块）从只放建设表改为工程整体面貌页：目的、矛盾、学习法、规划、给模型的口径；内容源为 content/face/engineering-face.json，由 build-face.mjs 生成 data/face.js，纳入 check-generated。
- 原因：用户要求把工程整体面貌、根本目的、根本矛盾与学习方法集中呈现，便于后续模型与对话接续上下文。
- 影响：学业工作台/content/face/engineering-face.json 学业工作台/应用/scripts/build-face.mjs 学业工作台/应用/src/modules/build.js 学业工作台/应用/data/face.js
- 状态：生效

## 2026-12-15 · 首屏预算入闸：data.js ≤1.6MB、解析 ≤90ms，红了先拆包不许抬阈值

- 决策：新增 check-budget.mjs 作为第 16 项闸门，记录 data.js 体积与编译+解析耗时并列出 ≥200KB 重块；阈值只降不升，要涨必须先拆包（quiz 931KB 为首个拆分对象）
- 原因：首屏同步加载 1511KB/41ms 在 8GB 老机上是真实成本；此前只有文字要求，没有闸门，涨了没人知道
- 影响：学业工作台/应用/scripts/check-budget.mjs,学业工作台/应用/scripts/check-all.ps1,本地AGENTS/AGENTS.md
- 状态：生效

## 2026-12-15 · 工程闸门收口：生成物漂移入闸、一键 15 项、内容契约按 manifest

- 决策：生成物改为跑生成器前后哈希比对（check-generated.mjs，6 类）；新增 check-all.ps1 一条命令跑 15 项，单项仍可单跑；index.html 缓存版本号按内容 SHA 前 8 位由 build-config 重写；内容契约 validate-content.mjs 的期望值改为读 manifest.counts，板块哈希用 stamp-board-hash.mjs 重算
- 原因：源→生成→闸门→构建→仓库五环此前不咬死：生成物可被手改且无人发现、契约期望值写死在脚本里与 manifest 漂移、缓存版本号靠手改
- 影响：学业工作台/应用/scripts/check-generated.mjs,学业工作台/应用/scripts/check-all.ps1,学业工作台/应用/scripts/build-config.ps1,学业工作台/content/scripts/validate-content.mjs,学业工作台/content/scripts/stamp-board-hash.mjs,本地AGENTS/AGENTS.md
- 状态：生效

## 2026-12-15 · 数据互连原则：边只从显式字段来（2026-12-15）

- 决策：项目内所有实体（学科/板块/卡/题/节/图/方法/工具）应互相可达；边只允许来自 content 的显式字段或 link-overrides.json 映射表，禁止在渲染层按标题或关键词猜边。断边必须登记，逐条补。
- 原因：用户要求全项目数据互联互用；此前卡有 bid、题有前缀解析，但节到板块、卡到工具、板块到工具全断，页面之间走不通。
- 影响：学业工作台\规划\数据互连规则-20261215.md;学业工作台\应用\src\app.js
- 状态：生效

## 2026-12-15 · 百度搭子走 CDP 无头派单（2026-12-15 实证）

- 决策：DuMate 以 --remote-debugging-port=9222 启动后，用 CDP 连其渲染进程，往 [contenteditable=true] 灌派单、点 .inputContainer 内最后一个按钮发送；任务入它自己的队列，产物直写 E:\ 指定目录。派单必须串行，发送用按钮不用回车。
- 原因：用户两次指出曾出现搭子未开窗却执行任务；本次实测确认 CDP 通道可自动派单并消耗搭子额度，CLI 与本地服务鉴权仍不通，旧结论作废。
- 影响：学业工作台\规划\百度搭子通道-实测-20261215.md;学业工作台\规划\外包-百度搭子接入-20261215.md;学业工作台\收件箱\20261215-百度搭子-通道\dm-push.mjs
- 状态：生效

## 2026-12-15 · 百度搭子通道核实：CLI 存在但不走搭子额度，额度只在主桌面会话

- 决策：DuMate 的无头入口已实测三条：①自带 dumate-opencode.exe 可跑，但其供应商指向 wetokens.cn，全模型报『模型服务请求失败』，与搭子额度无关；②本机 opencode server 127.0.0.1:52536 /global/health 200，/session 三种鉴权全 403，router :52087 403、main-server :52059 401，均需登录令牌；③PIP 起不来（单实例锁在主桌面），主桌面接管被拒。故额度只在主桌面登录会话内，当前只走『用户粘贴派单包＋产物落收件箱』，禁止自称已无头执行。
- 原因：用户指出曾有不必打开客户端即执行的情况，要求查清是否存在 CLI/接口；实测证明存在 CLI 与本地服务，但都不消费搭子额度，必须如实登记，避免再编造通道。
- 影响：学业工作台\规划\外包-百度搭子接入-20261215.md；收件箱\20261215-百度搭子-派单
- 状态：生效

## 2026-12-15 · 知识卡四段合同 v1.1：图注归资源线、归因改易错预判、brief 闸门 7 条

- 决策：① 图注与配图归资源线，卡里只写 figure id，图注取 figures.json 的 title（≤12 字，引用超长即 FAIL，WL-02/WL-07 进白名单待改短）；② 不做错题归因（无错题数据），内容线改为易错预判：每卡 1–3 条，先落预判表（卡号/预判考点/易错点/依据），第三行话从表里取；③ card-brief 条目新增 secId（map.json 节 id），渲染按 secId 精确匹配，无 secId 走 knNorm 模糊回退；存量 30 条进白名单并逐条补；④ build-card-brief.mjs 校验 7 条：id 在 card-index、不重复、secId 有效、图在清单且图注 ≤12、三行话 3 行、判据非空、正文 ≤120 字；⑤ --check 同时比生成物与源一致，改源不生成即 FAIL。
- 原因：用户 2026-12-15 定：图注交资源线，不做错题归因，改为先预判易错再整理，其余按方案执行；实测 30 条样板 19 条因占位节次在图视图不可见，资源地图 183 条而生成物只有 30 条，闸门必须能验到这两处。
- 影响：学业工作台/content/knowledge/card-brief.json;学业工作台/应用/scripts/build-card-brief.mjs;学业工作台/应用/scripts/check-render.mjs;学业工作台/应用/src/modules/knowledge.js;本地AGENTS/启动包-内容线.md;本地AGENTS/四条对话框规划.md
- 状态：生效

## 2026-12-15 · 思维方法误用登记为返工项

- 决策：本科子视图的方法条目不得取自 content\methods\registry.json 的系统工程方法（三把刀、六类提问判定器、五步、七要素）；学科方法唯一源为 料\电子书域\思想方法导引-AI阅读版 与 料\教材资产\思想方法导引（六科各≥8条，带出处页）。
- 原因：三把刀与六类提问判定器是给 AI 用的判定器，放进学科方法会误导学习；用户当场指出。
- 影响：content\methods\subject-methods.json；src\subview.js
- 状态：生效

## 2026-12-15 · 改版部署 v1：去极光线、面板分主次、学科章可收、板块补应试、方法换源

- 决策：按 规划\改版部署-20261215.md 十节执行：①移除极光条、科技感改由层级与读数承担；②每屏一主张、次要素不超过 3；③解行相应学科与章默认收起，状态存本机；④43 板块补 exam 四行并从板块进题；⑤学科方法改用 料\电子书域\思想方法导引-AI阅读版，系统工程三把刀退回方法总页；⑥卡/节/板块挂 toolId 与工具互通；⑦节卡一步到板块、板块反列覆盖的节；⑧概念卡服务理解才留，空壳合并或删；⑨法依程式冻结；⑩十道闸门与构建为验收口径。
- 原因：用户判当前改版只加内容不改结构：网格死板、极光线别扭、面板无主次、学科章节信息过载；并指出本科方法误用系统工程三把刀与六类提问判定器（那是给 AI 的），概念卡须服务理解。
- 影响：学业工作台\规划\改版部署-20261215.md；工作台账\未完成.md
- 状态：生效

## 2026-12-15 · 百度搭子(DuMate)定为外包执行者，A 类

- 决策：DuMate 本机客户端（1.0.102，已装已登录态待核）作为外包执行者接入，走 A 类四态台账；单次先跑小样再放量；只读 E:\高中系统工程，只写 学业工作台\收件箱\YYYYMMDD-百度搭子-主题\；自带模板、技能、数据按'能复跑才算吸收'取用，派生件标'派生，非新版'。
- 原因：用户在 DuMate 有额度且陆续过期，浪费；它能读写本机文件，按 waibao-dispatch 的 A 类走最省沟通成本。
- 影响：学业工作台\规划\外包-百度搭子接入-20261215.md；学业工作台\法\下位法\转交台账.md
- 状态：生效

## 2026-12-14 · 外观三条口径：冷光可截图验收、纸是墨水屏、开关只留一处

- 决策：① 冷光以「截图里同时看到网格、四角刻度、扫描线、等宽数字」为验收判据，深空底＋半透明玻璃卡片，不用白底实卡；② 纸模式按电子墨水屏做：米白底、纯黑字、零阴影/渐变/发光、直角细描边、字重偏粗、行距 1.88、正文对比 ≥7:1；③ 明暗开关只留设置页一处，主页按钮删除；④ 侧栏只两态（176 紧凑 / 64 图标），水平拖拽移除。
- 原因：用户 2026-12-14 明确：冷光现在不像，要按四样可视化判据验收；纸要像墨水屏不是米色主题；同一功能不留两处入口；侧栏拖拽属多余交互。
- 影响：学业工作台\应用\styles\bases.css;学业工作台\应用\styles\increments.css;学业工作台\应用\src\chrome.js;学业工作台\应用\index.html
- 状态：生效

## 2026-12-14 · U-49 逻辑地图按四层单开「图」视图

- 决策：逻辑地图不并进「深化」。按学科→册→章→节四层各自一张图，落成解行相应下独立「图」层，面包屑第五级固定为「图」；节层同时给上游/下游/易错。收件箱 207 件直接接上，缺的册图按 md 补。
- 原因：用户 2026-12-14 拍板：四层各自一张图、层层可点，塞进「深化」会让深化变成两层语义；单开一层，面包屑与导航都只有一条解释。
- 影响：学业工作台\应用\scripts\build-map.mjs;学业工作台\content\knowledge\map.json;学业工作台\应用\src\map.js
- 状态：生效

## 2026-12-14 · 选源判据：能挂现成的就不自己做

- 决策：配图与讲解一律先找脚本生成或开放许可现成件：可精确描述→写脚本（SymPy/matplotlib、RDKit）；认形状→Commons/Servier/Lucide；都没有才自绘。外部讲解只挂链接不复制内容，只收打开过并确认可达的链接，打不开进 rejected 并写理由，不许编造深链。本地题库只留错题记录+错因+回指节点，不做题海。
- 原因：用户2026-12-14算账：自造92节讲义约数天且不会读；挂外部资源+四段卡30条约2小时、铺满必修一约1天，质量由国家队兜底。判据入规划/全面调整方案-v1.0.md 第8节。
- 影响：料/外部资源/资源地图.json; 规划/全面调整方案-v1.0.md; content/knowledge/figures.json
- 状态：生效

## 2026-12-14 · 讲义路线作废，知识卡改四段

- 决策：不再做给老师上课用的讲义／课件；知识卡固定四段：一张图（图注≤12字）、三行话（说什么／连着谁／错在哪）、一条判据（看到什么算学会）、外部讲解（1微课+1交互，标分钟区间）。正文≤120字，超了即判又写成讲义。
- 原因：用户2026-12-14方向纠正：讲义成本高且不会读，要的是知识可视化、自己看懂吸收转成分数。teach-*.json 剥成99条目的句，撤396处章节块，收件箱两批讲义判弃用。
- 影响：子台数据/teach-*.v1.json; content/knowledge/card-brief.json; 收件箱/吸收台账.md; 应用/src/modules/card.js
- 状态：生效

## 2026-12-14 · 本轮推送哈希 2b0df3c

- 决策：2026-12-14 清退与归一已推送：HEAD=origin/main=2b0df3c。清退旧手机版、旧上线包、旧开源包至 E:\高中系统工程-归档\20261214-清退；恢复三个被清空的技能目录；runtime/ 与入口 .app-profile 不入库。
- 原因：清退与文档刷新需留可查哈希，避免下一轮以对话记忆为入口。
- 影响：本地AGENTS\上下文入口.md；本地AGENTS\工程现状.md；本地AGENTS\现在.md；学业工作台\工作台账\未完成.md
- 状态：生效

## 2026-12-14 · 版本单一源与构建全量复制

- 决策：版本只认 应用/VERSION 一处，workbench.json、workbench.js、index.html(APP_VERSION/APP_DISPLAY_VERSION)、product-manifest.json 一律由它同步，缓存参数 ?v= 统一为同值；JSON 不带 BOM，ps1 带 BOM。build-web 改为全量复制 config 下 .js/.css/.json 与 assets/fonts，不再逐条列文件名，避免新增配置漏打包。
- 原因：index.html 里并存 3.19.4/4.1/4.2/5.0/5.1/5.2 六种缓存参数，新增的 bases.js、fonts.css、fonts-catalog.json 与字体目录原本不会被复制进网页版。
- 影响：学业工作台\应用\VERSION；应用\index.html；应用\scripts\build-web.ps1
- 状态：生效

## 2026-12-14 · 路由单表，未知地址显式报找不到

- 决策：路由只留 应用/src/router.js 一张表：9 个静态视图 + card/board/lab/subject/subject-section/subview 六类模式，resolve(hash) 认不出返回 missing 并渲染找不到页；禁止任何未识别地址静默回落 today。app.js 内的 hashXxx() 判据全部删除，冷启动与 hashchange 只走 applyRoute()。判据是冷启动 #card/<id> 20/20 落卡片页，随机 50 hash 静默跳 today 为 0。
- 原因：两套路由并存，router 只认 9 个视图，点卡片落到总览或打不开，用户反复踩。
- 影响：学业工作台\应用\src\router.js；应用\src\app.js
- 状态：生效

## 2026-12-14 · 六基底语义与 AI 骨架两层

- 决策：外观分两层：基底管风格语义，骨架管骨架形态。六基底固定为冷光核（核心，战术HUD+工程蓝图网格+瑞士网格+克制冷光）、纸（护眼清晰，中文书籍排版）、苏维埃波（构成主义强调）、自然（原玻璃，玻璃拟态+有机曲线+大地色）、台账（数据新闻冷静分析）、牛皮（复古凸版）。AI 原生降为骨架层 skel=ai，其下才有 Claude/DeepSeek/GPT/Gemini 配色组；选其它基底时不出现该组，并提供禁用 AI 配色开关。语义与三条禁令的唯一源是 应用/config/bases.js。
- 原因：AI 原生被写成与 Claude/DeepSeek/GPT 平级基底，导致选冷光核仍出现 AI 强调色；六基底缺禁令人人各写一套。
- 影响：学业工作台\应用\config\bases.js；应用\config\settings.js；应用\scripts\check-bases.mjs
- 状态：生效

## 2026-12-14 · 化学第二层以周期表 species 为唯一源，离子反应必配离子式

- 决策：36 个重点元素的物质分类与离子方程式，作为 `content/knowledge/periodic-table.json` 每个元素里的 `species`（化学式/名称/主类/子类/溶解性/易错点）与 `equations` 对象（含 `ionic`、`ionicWhy`、`nature`）存在；`compounds` 字段退场，界面与搜索改读 `species`。离子反应必配离子式，分子反应必写理由，由 `收件箱/20261214-化学物质分类/build-chem-layer2.py` 逐条校验原子守恒、电荷守恒与分类自洽。
- 原因：上一轮只有任务书没有成品，周期表页脚仍写“离子方程式与物质分类待内容线补料”；离子式错一条就直接教错，必须机检而不是目测；`compounds` 与 `species` 并存会出现两套物质清单。
- 影响：学业工作台/content/knowledge/periodic-table.json；应用/src/modules/periodic.js；应用/src/app.js；应用/styles/increments.css；学业工作台/收件箱/20261214-化学物质分类
- 状态：生效

## 2026-12-13 · 清单计数以生成结果为准，禁止手填（2026-12-13）

- 决策：build-data.mjs 在写 src/data.js 前，用本次生成的 boards/cards/questions 覆盖 contracts/product-manifest.json 中 knowledge.counts 的同名字段，并让 workbench.counts.toolboxTabs 跟随工具数；新增 gate.data 闸门（build-data --check --strict-counts）接入 release-check 与 daily-checkin。
- 原因：同一数字在 data.js、product-manifest、页面三处各写一份，必有一处过期；实测 1901/970 与真实 1891/1030 已不一致。
- 影响：学业工作台\应用\scripts\build-data.mjs；contracts\product-manifest.json；config\skills.json；config\workflows.json
- 状态：生效

## 2026-12-13 · 启动器只服 应用 目录，用 .serve-root 标记判据（2026-12-13）

- 决策：start-app.ps1 的静态服务根从 网页版 改为 应用，复用判据从'页面含守中致通'改为请求 /.serve-root 且内容为 app；网页版 只作部署导出包。Edge app 模式在已有同 profile 实例时新进程会立刻退出（退出码可能为空），不得据此判失败。
- 原因：启动器一直服务 网页版，网页版是旧构建副本，导致'改完看不到、打开像网页不像软件'；字符串判据又分不出旧服务，老服务被长期复用。
- 影响：学业工作台\start-app.ps1；学业工作台\start-workbench.ps1；学业工作台\应用\.serve-root
- 状态：生效

## 2026-12-13 · 桌面消化收口：桌面不再作为输入源（2026-12-13）

- 决策：E:\Desktop 中的有用件已全部收进 学业工作台\料\知识资产\桌面消化\原文\（新增 238 件约 5.4 MB 文本），旧工作副本 2026-12-09-16-13-24 已移入 E:\高中系统工程-归档\20261213-桌面旧工作副本。此后桌面只是用户与其他模型对话的临时工作区，本项目不扫描、不跟进、不据此改工程状态；要取料按消化报告回指路径取，不再复制。
- 原因：桌面持续堆积会让'该吸收的'与'别的模型临时件'混在一起，反复扫描浪费轮次，也让工程状态被无关文件牵动。
- 影响：本地AGENTS\AGENTS.md；学业工作台\料\知识资产\桌面消化\消化报告.md
- 状态：生效

## 2026-12-13 · 动作单一落点与计数单一源（2026-12-13）

- 决策：所有 [data-action] 只在 src/actions.js 一处处理；未登记动作必须提示并记入 window.__deadActions，不许静默返回；页面展示的门面数字一律从 src/counts.js（由 DATA 派生）取，禁止写死。
- 原因：死按钮的根因是动作处理链没有登记表、分支靠猜 DOM 形状、缺失时静默 return；另有两套导航/动作并存与多处写死计数，数据一变就失真。
- 影响：应用/src/actions.js,应用/src/chrome.js,应用/src/counts.js,应用/scripts/check-actions.mjs,应用/config/skills.json,应用/config/workflows.json
- 状态：生效

## 2026-12-13 · 内容清单计数只认台账实数

- 决策：content\manifest.json 的 cards/models 必须等于台账实数（当前 1891 卡、88 模型）；生成物计数不得高于台账，纠错后须回写受影响板块哈希。
- 原因：1901 含 10 张未分配卡、模型 80 落后于实际 88，闸门会对着假数字通过。
- 影响：学业工作台\content\manifest.json;学业工作台\content\knowledge\boards\SX-B01.json;学业工作台\content\knowledge\boards\HX-B01.json
- 状态：生效

## 2026-12-13 · 教材原文唯一源与教材视图

- 决策：六本必修一/必修上教材 Markdown 以 料\教材资产\markdown 为唯一源，应用只生成 data\subview\textbook-<科目>.js，按学科懒加载，作为解行相应「教材」页签；不在 content\ 存第二份。
- 原因：学生读原文不能再翻 PDF；单副本避免双源漂移，按学科加载避免 1.9MB 进首屏。
- 影响：学业工作台\料\教材资产\markdown\index.json;学业工作台\应用\scripts\build-textbook.mjs;学业工作台\应用\src\subview.js
- 状态：生效

## 2026-12-13 · 模型数据双份同步

- 决策：可视化模型以 子台/实验模型台-v1.0.html 的内联 DATA 为运行时源，content/knowledge/models.json 为镜像；新增或修改模型必须两处同一批同步，并重跑 build-subview.mjs。
- 原因：本轮新增 8 张物理 SVG 时发现两处各存 80 条，只改一处会出现「页面 88、内容库 80」。
- 影响：子台/实验模型台-v1.0.html, content/knowledge/models.json, 应用/scripts/build-subview.mjs
- 状态：生效

## 2026-12-13 · 旧版实现一律移归档，不留活动目录

- 决策：被替代的影子页、一次性迁移脚本、指向已删目录的快捷方式、损坏 junction、.bak 一律移入 E:\高中系统工程-归档\YYYYMMDD-旧件 或直接删除；活动目录只保留现行实现。文件名不带版本号。
- 原因：本轮在巧传成范与工作台发现 4.2MB 影子页、旧库迁移三件套、三个失效 .url 和一个损坏 junction，检索与接手都会被误导。
- 影响：应用/shadow, 应用/src/legacy-quiz-map.js, 应用/src/migrate-legacy.js, 应用/zones, 工具链/工具与脚本
- 状态：生效

## 2026-12-13 · 可编辑时间一律文本输入+宽松解析

- 决策：巧传成范课程表等可编辑时间字段不得使用原生 type=time；统一文本输入 + scheduleParseLoose，输入过程不校验、不阻断，提交时解析；开始/结束先后只提醒，不回退。
- 原因：用户把 9 点改 10 点，先输 1 被浏览器段校验判为 1<9 挡住；上一版只改提示文案未触及根因。
- 影响：工具链/巧传成范/site/app.js, 工具链/巧传成范/tools/check-schedule.mjs
- 状态：生效

## 2026-12-12 · 教材拆分审计判据改为可修项，乱码行与重复章表头进闸门

- 决策：audit_markdown 只留两条结构判据：代码围栏成对、正文出现 ]( 误链接；括号/方括号成对计数因数学区间 [0,1)、化学式 (aq)、跨行公式误报过高而废弃。clean_lines 增加 is_garble：整行可疑码位占比≥60% 且非纯俄文时丢弃。章标题用 same_chapter 与 chapter_order 双重守卫：同键或尾缀相同视为重复表头，已开过的章不再回头开。
- 原因：上一轮审计 high=129、括号不平衡=92 里绝大多数是正常数学/化学写法，无法据此修；真正会坏渲染的是 ]( 误链接与符号字体错码行。物理章末页残留上一章页眉会把章节切开，出现两个「整章」目录。
- 影响：学业工作台\工具链\工具与脚本\教材拆分\audit_markdown.py,split_textbooks.py,suspect_chars.py
- 状态：生效

## 2026-12-12 · Obsidian 库根就是项目根，教材产物不建联接

- 决策：Obsidian 库根固定为 E:\高中系统工程（已注册为库并入库配置）；主库 D:\Workspace\Vaults\主库 只留 20-项目\高中系统工程-入口.md 一张便签指向本库，不在主库建目录联接、不搬正文。教材拆分产物留在 学业工作台\料\知识资产\教材Markdown拆分-v1；因 app.json 的 userIgnoreFilters 排除 学业工作台/料/，产物可打开但不可全局搜索，索引笔记放 总档案\02-锚点\教材拆分索引.md。
- 原因：本轮曾在主库建两个 junction 指向产物，与「库根即项目根、主库只留便签」的仓库与库口径冲突，双库索引会重复 2300+ 文件
- 影响：D:\Workspace\Vaults\主库\20-项目\高中系统工程-入口.md、E:\高中系统工程\总档案\02-锚点\教材拆分索引.md、E:\高中系统工程\学业工作台\工作台账\未完成.md（U-29）
- 状态：生效

## 2026-12-12 · 工具箱目录改名为巧传成范

- 决策：学业工作台\工具链\墨矩器集 用 git mv 改名为 巧传成范，活动代码/脚本/配置/文档全量替换，过程件与归档保留旧名。
- 原因：旧名与界面产品名不一致，容易在对话与文档里弄混；改名一次到位，靠代码化替换与重建避免断链。
- 影响：学业工作台/工具链/巧传成范;目录树.md;本地AGENTS/AGENTS.md
- 状态：生效

## 2026-12-12 · 教材拆分改为栏目词表单一源并出每书栏目索引

- 决策：columns.py 是六科栏目词表单一源；split_textbooks.py 的六类切分改为只查 classify_prefix，不再各自写正则。每本书新增 00-栏目索引.md（六类/栏目/目录页/正文首次出现/PDF页/位置），目录页来自 99-校验/目录对齐.csv，正文位置逐页扫首个命中。附录按附录Ⅰ–Ⅵ逐条独立成章（chapter_key 保留罗马序号）。说明页（含≥4个栏目名）不计入首次出现。
- 原因：用户要求按目录与六类栏目取用教材数据；此前词表两处并存、化学6个附录被合并成一个、物理栏目全靠正文正则
- 影响：工具链\工具与脚本\教材拆分\columns.py、split_textbooks.py、toc_align.py；料\知识资产\教材Markdown拆分-v1\00-栏目索引（各书）、目录对齐说明.md、README.md
- 状态：进行中

## 2026-12-12 · 仓库与库：一个根，两个工具

- 决策：GitHub 私有仓库 Karl1003/gaozhong-system-engineering 的 main 分支，与 Obsidian 库共用仓库根 E:\高中系统工程；目录口径唯一写在根目录 目录树.md，改结构先改它。【已撤销：2026-12-20 仓库转为公开，见下方「开源仓库清晰化」条】
- 原因：避免磁盘树、仓库树、库树三套各说各话；料、网页版、发布、Edge .app-profile 与 workspace.json 一律不入库，判据是能由脚本再生或体积以 GB 计。
- 影响：E:\高中系统工程\目录树.md,E:\高中系统工程\.gitignore,E:\高中系统工程\.obsidian\app.json
- 状态：已撤销（2026-12-20 转公开）

## 2026-12-12 · 子智能体会落在自己那台机器上

- 决策：派子智能体前必须先说明目标机器；子智能体默认继承当前环境，但可能落到另一台在线设备，产物写在那台的盘上。
- 原因：本轮验证子智能体在涿郡刘伯执行并写入该机 E 盘，主线机上 Test-Path 为 False，容易误判为没执行。
- 影响：E:\高中系统工程\本地AGENTS\对话分工表.md
- 状态：生效

## 2026-12-12 · 教材拆分改为可核验的目录对齐

- 决策：章节边界与目录的关系分两步：先由 toc_align.py 抽目录条目、按页眉页差定 PDF 页并回查页内是否含标题，输出 99-校验/目录对齐.csv；toc_diff.py 再与现有拆分对账，输出目录对账.csv/.md。只有页校验≥90% 的学科才允许把拆分边界源切成目录（split_textbooks.py 加 --toc 分支），未达标的学科继续用正文标题识别，不用不可靠边界重切已有片段。
- 原因：必修一栏目拆分模板写了「以目录标题为准」，但 split_textbooks.py 从未读目录，边界一直靠正文标题启发式；用户追问后核对此事确未执行。
- 影响：学业工作台/工具链/工具与脚本/教材拆分/toc_align.py、学业工作台/工具链/工具与脚本/教材拆分/toc_diff.py、学业工作台/料/知识资产/教材Markdown拆分-v1/目录对齐说明.md、学业工作台/料/知识资产/教材Markdown拆分-v1/99-校验/目录对齐.csv、学业工作台/料/知识资产/教材Markdown拆分-v1/99-校验/目录对账.md
- 状态：进行中（必修一：数学 30/31、化学 13/13 页校验通过，可直接用；物理/生物/语文/英语目录解析待修）

## 2026-12-12 · 内容归内容线，代码归主线

- 决策：必背篇目、实验卡这类「给人读的文字」由内容线/实验卡线出料；拆分与清洗脚本的修复、把料并进 data\、跑闸门发版属主线。「要被人读」是内容线，「要被人跑」是主线。子智能体由接活的线派，同一批内容同一时间只有一个执行者。
- 原因：用户追问：主线派子智能体写必背，是不是在抢内容线的活。分工不清就会出现两边同时写同一批内容，或主线陷在写文案里没人管版本。
- 影响：本地AGENTS\对话分工表.md, 本地AGENTS\AGENTS.md
- 状态：生效

## 2026-12-12 · 启动器要自愈，不许静默死

- 决策：桌面临时入口只有「启动学业工作台.cmd → start-app.ps1」这一条链路：探本工作台是否已在跑（按页面内容认，不按端口）、端口被占自动换 8773-8780、等页面真能读、Edge 应用窗口失败退默认浏览器、任何失败弹窗并写 入口\启动日志.txt。.cmd 必须 CRLF 无 BOM 且内容纯 ASCII。
- 原因：用户报「桌面快捷方式打不开」。实测两处硬伤：启动器失败后 Read-Host 在隐藏窗口里等于静默退出；.cmd 被写成 LF 换行，cmd.exe 解析错行（nul、lsof 这类残词），整条链路根本没跑。
- 影响：学业工作台\start-app.ps1, 学业工作台\启动学业工作台.cmd, 学业工作台\入口\启动说明.md
- 状态：生效

## 2026-12-12 · 教材拆分 v1 插图标注剔除与语文索引内置

- 决策：插图标注按图区剔除：矢量绘图路径裁到页面、剔除超 40%页宽/30%页高的装饰框与整栏大图，6pt 并簇后保留面积>2500 的小块为图区，落在图区外扩 14pt 内、长度≤4、无汉字、左右 4pt 无汉字的串判为图内标注删除；波浪线装饰字 ~ 单删。语文必修上册古诗文索引改为 split_textbooks.py 内置生成（GUWEN_ROWS），不再依赖临时文件恢复。
- 原因：物理、化学、数学插图内的 v1~v4、t1~t4、Δv、P、O 等标注与正文同字体同基线，纯坐标分会串进正文；语文背诵篇目索引每次全量重建都会被 rmtree 清掉，属反复回补的临时补丁。
- 影响：学业工作台/工具链/工具与脚本/教材拆分/pagemd.py、学业工作台/工具链/工具与脚本/教材拆分/split_textbooks.py、学业工作台/料/知识资产/教材Markdown拆分-v1/公式与符号处理说明.md、学业工作台/料/知识资产/教材Markdown拆分-v1/README.md
- 状态：生效（2026-12-12 全量重建验收：33 本/661 片段/62 低文本页；审计 high 193→126、短文本 134→138、表格缺分隔行 2→0、不平衡 99→106）

## 2026-12-11 · 双栏页按栏重建，不按文本层顺排

- 决策：教材 PDF 的 Markdown 重建必须按版面分栏：先找中缝（允许 ≤1 条越线，两侧各 ≥20% 实质文本行），字符按行归属分栏，通栏行作分带边界，输出顺序为通栏→左栏→右栏。数学、物理、化学、生物四科都走这条路径，不允许回到纯文本层顺排。
- 原因：双栏教材用文本层会把左右栏并成一行，句子当场断裂（「…平直公路 5. 子弹垂直射入…」），短文本文件一度 281 个。分栏后降到 134。
- 影响：工具链\工具与脚本\教材拆分\pagemd.py, 工具链\工具与脚本\教材拆分\split_textbooks.py
- 状态：生效

## 2026-12-11 · 并线可以，并写不行

- 决策：同一时间最多两条对话并行，且不得同时改同一批文件；只有主线能改 应用\ 并跑闸门发版，分线只出料落收件箱/料，杂项可随时删。对话名单与交接格式以 本地AGENTS\对话分工表.md 为准，AGENTS.md 只留原则。
- 原因：用户按建议开了多对话，出现两条同名「内容线」，并且原来的教材 Markdown 拆分任务停摆。缺一张写到会话号的名单，就必然重名、抢文件、任务掉在地上。
- 影响：本地AGENTS\对话分工表.md, 本地AGENTS\AGENTS.md
- 状态：生效

## 2026-12-11 · 句式按点覆盖，不按条数堆

- 决策：文言句式以「翻译采分点」为单位建总表（14 类），每类必须有本册例句与常见失分；某类在本册确无典型句时，明写「本册无例，见必修下」，不硬凑例句。必背篇目的 gram 条目面向总表补缺，不以条数多寡论完成。
- 原因：用户追问「句式够不够应对考试」。原来 26 条看似不少，却缺被动、主谓倒装、使动、名词作状语、固定结构五类，正是翻译题最常设点；按条数验收会漏掉整类考点。
- 影响：应用\data\grammar.js, 应用\data\templates.js, 应用\src\app.js
- 状态：生效

## 2026-12-11 · 对话即工位，文件即真相：多对话并行治理口径

- 决策：项目内对话分三类：①主线（唯一执行入口，改代码、跑闸门、发版）；②分线（架构/内容/外观/法治/实验卡/教材/试卷，只做调研出料，产出必须落到工作台账、料或更新日志，不得直接改产品文件）；③杂项（工具调用、安装、排障，一次性，可删）。任何一轮结论不落盘就不算完成；下一轮以文件为入口，不以对话记忆为入口。
- 原因：七条对话并行时，同一文件被两处改动、结论只留在对话里，导致返工与双源；用户要求规定好对话的取舍与用法。
- 影响：本地AGENTS/AGENTS.md,学业工作台/工作台账/未完成.md
- 状态：生效

## 2026-12-11 · 渲染不许白屏：任何视图异常必须当场显示错误

- 决策：app.js 的 render 对 views 调用加 try/catch：视图抛错时页面显示「本页没画出来 + 错误首行与位置」，不再留空白页；新增视图必须先过这条兜底。
- 原因：实验卡页因字段类型不一致整页空白，靠无头截图才发现；白屏会把代码错误伪装成『没做』，必须当场暴露。
- 影响：学业工作台/应用/src/app.js
- 状态：生效

## 2026-12-11 · 面板与外观口径：侧栏两态 / 右栏可关 / 模块可拖 / AI 基底合一

- 决策：侧栏不要展开态：默认紧凑（176px），可切图标态（64px，只有图标+title）；右栏可关，关掉后总览保持两栏并加宽正文；总览模块可拖动排序、可收起、可恢复，顺序存本机；AI 原生风格只留一套骨架 ainative，Claude/DeepSeek/GPT/Gemini 用强调色区分，不再各占基底。
- 原因：十套风格本质同骨架，分套只增加维护与切换成本；模块不能动就不算模块化。
- 影响：学业工作台\\应用\\config\\settings.js；学业工作台\\应用\\styles\\bases.css；学业工作台\\应用\\styles\\settings.css；学业工作台\\应用\\src\\modules\\today.js
- 状态：生效

## 2026-12-11 · 必修一深度优先（2026-12-11 立）

- 决策：下学期开学前只做必修一/必修上：新加知识内容只在必修一范围内加，深度优先于覆盖面；架构可以通用，数据与卡片按册收口，看到必修二及以后的内容先记进待办不落地。
- 原因：用户是高一，当前学的是必修一；现有库覆盖到高三但每册都浅，广度换不来提分。
- 影响：学业工作台\\应用\\data\\curriculum.js；学业工作台\\content；学业工作台\\料
- 状态：已撤销（由 2026-12-22 · M5D165 新口径取代，见文末条目；原「只做必修一」不再作为长期范围边界）

## 2026-12-11 · 应用化：桌面图标 + 应用窗口；U-12 收尾清干净

- 决策：①工作台改为本地应用形态：start-app.ps1 起 8772/8090 后用 Edge --app 模式开窗（独立 user-data-dir 在 入口\.app-profile），桌面建 学业工作台.lnk；启动学业工作台.cmd 改为调它；删掉 入口\启动学业工作台.cmd 这个指向旧 产出物 路径的乱码桩。实测 8772/8090 均监听、首页 HTTP 200。②应用 docs 13 件与 contracts 2 件去版本号（module-contract.json / engineering-ledger.json），引用改写 30 个文件，data.js 由 build-data.mjs 重建。③验收记录-v1.x 保留版本号：三份同名记录，删掉版本号会撞名，说明那里的编号是「第几轮验收」的身份。④建设区数字只认法治总览一处，生成器解析而非硬编码。
- 原因：用户：干净很重要；网站形态不便打开，要随时点开就能用；且要一份以后怎么用怎么改的说法。改名过程误删过书名（已用 git 旧路径原文逐行修复），故改名规则补一句：先看该版本号是文件版本还是对象版本。
- 影响：学业工作台/start-app.ps1;学业工作台/启动学业工作台.cmd;学业工作台/使用说明.md;学业工作台/更新日志.md;学业工作台/应用/docs/;学业工作台/应用/contracts/
- 状态：生效

## 2026-12-11 · U-12 法区去版本号落地 + 宪法第八、九、十四条首次有判据

- 决策：①法区 23 件现行件文件名去版本号（工程宪法/7 部法/台账/地图/总览/模板等），引用同步改写 34 个文件；历史\ 与 过程\ 的文件名保留版本号——那里的版本号说的是「那一版」，是身份不是废料。②新增规则：版本号该不该进文件名，看它标的是「本文件的版本」还是「它说的那个对象的版本」，前者删、后者留。③测试与验收法升 v2.5（8 章 28 条）：新增第七章落地判据——第二十三条默认继续上报清单（序号/事项/H 型三列）、第二十四条人判三型边界（以「能否一条命令恢复」二分）、第二十五条补丁登记（同处二次修补必登记）；原附则顺延第八章；配套建《补丁登记》。④同步修闸门四处：首复审第一节改为「文件名无版本+标题可读」、law_number_audit 章数正则漏八章、test_testing_v23 条数断言 25→28、制度件总索引 D-03。⑤建设区页面条数不再硬编码：build_build_site.py 改从法治总览.md 解析 148 条与版本表。
- 原因：用户要求把刚查出的毛病全部解决，同时把 U-12 存量改名迁移排上；改名暴露了「引用跟随」与「闸门断言」两处真实耦合，已逐一修掉。
- 影响：学业工作台/法/下位法/测试与验收法.md;学业工作台/法/下位法/补丁登记.md;学业工作台/法/下位法/工程法登记表.md;学业工作台/法/下位法/法治总览.md;学业工作台/法/执行器/首复审-20261208/首复审审计.py;学业工作台/法/执行器/法治测试-20261207/law_number_audit.py;学业工作台/法/执行器/法治测试-20261207/test_testing_v23.py;学业工作台/盘点/脚本/build_build_site.py
- 状态：生效

## 2026-12-11 · 版本与废料规则、L1入口/正文分工、宪法落地对照

- 决策：①文件名不带版本号，版本只写文件内（标题行+状态块）；升版只改文件内；旧版进 法\下位法\历史 或 E:\高中系统工程-归档，命名带日期不带版本号；每次改动收尾强制清理临时件/.bak/旧导出；存量不批量改名，动到哪件改哪件。②AGENTS 定为 L1 执行入口（路径/命令/状态/开工动作），法\项目指令.md 定为 L1 正文（纲领/术语/J1–J8/冲突登记）；会变的写入口、不变的写正文，开工动作只在 AGENTS 写一遍，项目指令§八改为指针。③AGENTS 新增「逻辑可见」：结论前三行（目的/判据/证据），方法根用五步三刀，逻辑只做验收层不做开场。④外包派单区分 A 类 agent（可回稿、走四态）与 B 类纯模型（一次性交付、回不了稿、必带逻辑三行与不确定处）。⑤宪法 28 条体检：有执行器 7 条、部分 6 条、只有文字 15 条；最痛三洞为第八条默认继续、第九条人判三型、第十四条补丁纪律。
- 原因：用户明确：文件名不要版本号、改动后清旧版废料；项目指令与 AGENTS 要合并成一套；逻辑与思维要进 agent 且可见；外包要统一且覆盖非 agent 模型；并质疑宪法是否够用、下位法是否完善。
- 影响：本地AGENTS/AGENTS.md;学业工作台/法/项目指令.md;本地AGENTS/.skills/waibao-dispatch/SKILL.md;学业工作台/盘点/宪法落地对照-2026-12-11.md
- 状态：生效

## 2026-12-11 · 版本号归源、路径闸门、两个技能

- 决策：① 建设区页由 盘点\脚本\build_build_site.py 生成，页顶版本取自 应用/config/workbench.json；这次把脚本输出改回 源\建设区\建设区.html，重跑后页顶为 产品 v3.8.0／架构 v2.1（架构号本就对），并把法治页签写进生成器，避免下次重生成把手改抹掉。② 风险卡改为按 risks 计数，下一步卡改为指向 未完成.md，不再写死「M3 壳已完成」。③ check-paths.mjs 扩到 应用/源/子台/工具链/法/content/技能，分 FAIL（代码与页面）与 WARN（文档引用），带白名单（每条写 why）。清掉 178 处盘符与 45 处退场路径中的全部 FAIL：子台热更 fetch、runtime health、ocr_engine 默认目录、内容脚本 ROOT、技能文档旧路径。④ 新增技能 gongkai-hexian（开工合宪）与 waibao-dispatch（外包派单，不绑平台）。
- 原因：版本号写死在生成物里会一直腐；路径写死在代码里，搬家就断，且断在哪没人报；开工动作只写在文档里会被跳读。
- 影响：学业工作台/盘点/脚本/build_build_site.py、学业工作台/源/建设区/建设区.html、学业工作台/应用/scripts/check-paths.mjs、学业工作台/应用/data/subview/grammar.js、学业工作台/应用/runtime/health.*、学业工作台/子台/*.html、学业工作台/工具链/巧传成范/tools/doc-convert/ocr_engine.py、本地AGENTS/AGENTS.md、本地AGENTS/.skills/gongkai-hexian、本地AGENTS/.skills/waibao-dispatch
- 状态：生效

## 2026-12-11 · 法治建设迁入学业工作台\法，执行器随法走

- 决策：① 法治整树由 总档案\01-规划\00-纲领\宪法与纲领 迁至 学业工作台\法（展平一层）；宪法/项目指令/下位法7部/过程/历史 原结构不变。② 工程宪法 v2.7 旧版由 .bak 改为 下位法\历史\工程宪法-v2.7.md（去 .bak、符合 T2 冻结）；v2.8 大修草案由根移入 下位法\过程\（根目录不再有过程件）。③ 12 个执行器（首复审审计/法治测试9组/合宪自检）随之迁入 法\执行器，绝对路径全部改为 __file__ 推导（法\执行器 深度恒定 parents[2]）。④ 数据地图 14 域根与 14 件关键件路径改指到迁移后位置；外包/数据收集 指向项目外，产出物三域指向 料。⑤ 建设区.html 增「法治」页签（现行法／台账／执行器，含跑法与 2026-12-11 核验结果）。⑥ 冲突 #5 登记并结案：改图一处，106 项检查同时转绿。
- 原因：法治一直在 总档案 里，属账属料，模型开工只读 AGENTS 读不到；执行器与法条分居两地，任何一方搬家都会断；.bak 与草案留在根目录违反「根目录无过程件」。
- 影响：学业工作台/法（整树）、学业工作台/法/执行器（12 件）、学业工作台/法/下位法/数据地图.md、学业工作台/法/下位法/数据冲突登记.md、学业工作台/源/建设区/建设区.html、AGENTS.md、本地AGENTS/AGENTS.md、学业工作台/工作台账/未完成.md
- 状态：生效

## 2026-12-11 · U-05/U-06/U-07/U-08 落实；AGENTS 定为两层入口

- 决策：① 台遗留按「会被下一次构建或学习读取」分流：知识表/答题格式/考点辨析/可视化模型/题库 进 料，_体检/_验收截图/教材回查/构建链输入/子台数据-旧版/性质说明 进 盘点\台遗留-过程-20261210，未删文件。② 教材拆分 7 个脚本 9 处绝对路径改为 __file__ 推导（parents[3]=学业工作台，parents[4]=工程根），残留 0，py_compile 全过。③ AGENTS.md 全库共 4 份，定为 L0 根文件（方法论+§6 路径表）、L1 本地AGENTS（执行规则）、L2 两个方法包（只读说明书，不作入口）；不新增第五份入口，负责人角色由 skill 承担。④ 材料库留 E 盘不迁 D。新增 U-09：E:\Desktop 旧工作信息未盘点。
- 原因：四份 AGENTS.md 同时自称入口会让模型选错；三个脚本写死根路径会在下次搬家时重建旧目录；台遗留整包放置无法判断哪份是料。
- 影响：本地AGENTS/AGENTS.md、AGENTS.md、学业工作台/工作台账/未完成.md、学业工作台/料、学业工作台/盘点/台遗留-过程-20261210、工具链/工具与脚本/教材拆分/*.py
- 状态：生效

## 2026-12-10 · 目录重组：学业工作台升为一级目录，材料与归档移出项目根

- 决策：产品由 产出物\台\学业工作台 迁到 E:\高中系统工程\学业工作台，成为根下唯一产品目录；料统一收进 学业工作台\料（知识资产/电子书域/教材资产/题库/试卷/学习运营/自学总台/资源入口/检索工具/台遗留）；根目录旧编号目录 00/01/02/03/04/05/06/99 全部退场；数据收集 34 GB 移入 E:\高中系统工程-材料，07-归档 移入 E:\高中系统工程-归档；外包交付 junction 与 01-工作台入口 junction 已断链。迁移后契约 62 PASS / 0 FAIL，重建 228 文件 / 12.11 MB / 3.8.0-M5D18，卫生 7 项全过。
- 原因：七条会话并行施工且路径分散，用户要求把学业工作台作为一级目录统筹全部文件、减少路径依赖。
- 影响：本地AGENTS/AGENTS.md、项目全貌-v1.0-20261210.md、迁移日志-20261210.txt、学业工作台/料、学业工作台/工具链/工具与脚本/教材拆分/*.py
- 状态：生效；待办：台遗留分流、脚本根路径推导、根目录 AGENTS.md 合并

## 2026-12-10 · 项目全貌 v1.0 与并行施工约束

- 决策：项目边界定为「台 + 料 + 账」算项目，数据收集与归档不算。七条会话分工已登记在 项目全貌-v1.0-20261210.md。发现八处冲突，最要紧是 C-01 并行施工互相覆盖（架构线 17:17 将产物改为 228 文件 / 12.1 MB，化学线 16:49 仍在旧树上验收）与 C-02 装配数据可能被 3.8.0「不打包子台数据」切断。约束四条：唯一施工窗口、改动前后各跑构建并记数字、跨会话交接只走文件、路径只用三处源表。
- 原因：同一仓库七条会话并行改动且无交接凭据，构建数字已不能作为验收依据；用户要求先理清全貌、减少路径依赖。
- 影响：本地AGENTS/项目全貌-v1.0-20261210.md、AGENTS.md、交接/、工作台账/未完成.md
- 状态：生效；C-01～C-08 待逐条处理

## 2026-12-10 · 保证机制：开工卡 + 规则寿命，不靠承诺

- 决策：保证方式按强度分四层：① 脚本闸门（会失败的东西才算数）；② 第一入口固化（AGENTS.md 顶部开工卡：读台账与未完成清单、回声确认、过票、收工记账）；③ 对话级回声确认；④ 周级对账（重讲、返工、关闭条目数）。同时立规则寿命条款：一条规则连续一个月未被触发即删除；能写成闸门的检查不写成文字要求。承诺的边界是「漏了会被发现」，不是「不会漏」。
- 原因：历次遗漏的根因是规则只存在于对话里，没有落点：路径未跟改、bug 未修到底、老问题复发三件事都指向缺少唯一未完成清单与缺少闸门。文档也会漂移，例如工程现状曾记线上仍为 1.3.0，实测已是 3.7.4-M5D17。
- 影响：AGENTS.md、决策台账.md、工作台账/未完成.md、应用/scripts/check-*.py
- 状态：生效；闸门脚本尚未新建

## 2026-12-10 · 本轮理顺清单与指标口径（v1.0）

- 决策：本轮只做理顺：P0 建基线（日报 3 行、周报 2 个数）→ P1 未完成清单 → P2 三个 skill（资料接入 / 口径回写 / 改动台账，每周最多 1 个）→ P3 空料夹具 → P4 模块定位纠偏 → P5 换风格纪律。指标定为「重讲次数 + 返工次数」双主指标，当日真事完成数留在日报事实栏不单列，错题复发率暂不记。生产成本算式：成本 ≈ 触及文件数 × 人工确认次数；收益 < 成本则不做。
- 原因：用户最能感受到的痛点是重讲与返工；换风格一事成本极高、收益接近 0，根因是立项不服务 A 且样式双源放大触及面，需要把过程成本写成可判断的算式。
- 影响：规划/理顺清单-v1.0-20261210.md、工作台账、本地AGENTS/.skills/*
- 状态：生效；P0 自 2026-12-10 起执行

## 2026-12-10 · 开源推迟到下一轮；本轮只做「外人可接手」

- 决策：GitHub 公开发布推迟到下一轮。本轮只完成一件事：让三个月后的自己与下一个 AI 能接手——三分钟能跑起来、一页说明讲清是什么、契约可读、料 / 台 / 账分界清楚。同处境自学者与 AI 工作流开发者两类受众同样推迟到下一轮，本轮不为他们准备样例包。开源的真实用途定为「借外部视角发现自身问题」，不是招人写代码，也不是要 star。
- 原因：项目尚未理顺；在未理顺时公开发布只会把混乱固化。用户明确选择先理顺，再把两类受众与公开发布放到下一轮。
- 影响：AGENTS.md、README 口径、后续样例包与许可证讨论。
- 状态：生效；本轮不写营销 README、不建 CI 与 issue 模板、不做许可证选型

## 2026-12-10 · 定位：本地工作台，不是网站；A 为主、B 为沉淀物

- 决策：产品定位为本地工作台（工具 + 数据 + 知识 + 建设视图），线上部署降级为可选出入口，不再计入验收。验收改为两条：打开三次以内能开始第一件真事；空料（3 板块 / 10 卡 / 5 题）也能完整跑通。任何改动须先过一票：它让明天哪件真事更快或更省力，答不出不做。目的 A（提分、做真事）为主，目的 B（skill、自动化、开源）是 A 的沉淀物，不单独立项。一次考试周期即一轮迭代。
- 原因：用户近一周几乎未真正打开工作台学习；工程契约 60 项全过，但学习侧工作台账停在 2026-11-29，收件箱流程从未跑过；目的 B 是事后补出的合理化，若不设硬门槛会再次挤占 A。
- 影响：AGENTS.md、学业工作台验收口径、模块取舍与开源边界。
- 状态：生效；空料最小夹具（3 板块 / 10 卡 / 5 题）尚未建立，列为待办

## 2026-12-10 · 教材Markdown公式与符号重建口径

- 决策：教材拆分v1的数学教材改走版面重建：字体ToUnicode反推码位（ASCII+1）修字母，槡→√、瓓→∁、烄烅烆→{、烌烍→}、烎→)；按矢量横线与基线坐标还原分式、根号、上下标为LaTeX；只有数学科走pagemd渲染，物理化学生物英语语文保持文本层加符号映射。当前33本、652片段、66低文本页、1504内容文件；审计高可疑213、短文本281、表格缺分隔行3、括号不平衡97。
- 原因：文本层直接抽会把分式抽成上下两行、上标抽成平级字符、斜体字母映射成汉字（狓=x、犛=S），字符替换治不了排版；根因在ToUnicode错误和公式由矢量线条构成，必须回坐标层重建。
- 影响：E:\高中系统工程\02-知识资产\教材Markdown拆分-v1；公式与符号处理说明.md；E:\高中系统工程\06-工具与脚本\教材拆分\pagemd.py；font_probe.py；glyph_probe.py；split_textbooks.py；audit_markdown.py
- 状态：生效

## 2026-12-10 · 构建口径：门禁必须拦住子台回流

- 决策：check-engineering-contract.py 必须校验：网页版无 zones/子台、无 zones/子台数据、无 shadow；data/subview/*.js ≥ 6；旧子台过渡页含 index.html#/subject/；zones/model-svg ≥ 20 个 SVG。新增任何独立台或单体直链都视为回归，构建即失败。
- 原因：统一性靠人记会反复失守，必须由门禁固化。
- 影响：应用/scripts/check-engineering-contract.py;应用/scripts/build-web.ps1
- 状态：生效

## 2026-12-10 · 统一性：只保留一个学业工作台外壳，九个子台拆为页内视图

- 决策：产品外壳唯一：知识库、巧传成范、法依程式都是学业工作台内的区与视图，不得再以独立 HTML 单体、新窗口或二级站形态存在。原九个子台（词汇/语法/古文/写作/概念/方法/实验模型/实验/周期表）的内容拆入 data/subview/*.js，由 src/subview.js 在 #/subject/<科目>/<视图> 内渲染；旧子台地址一律过渡到新路由。构建不再打包 子台/、子台数据/、shadow/ 与知识库单体。
- 原因：用户多次要求统一，此前一直以新窗口/iframe 跳出，形态上等于还有多个产品；两套标题导航与样式必然漂口径，且单体巨石拖住首屏与更新成本。
- 影响：应用/scripts/build-subview.mjs;应用/src/subview.js;应用/src/app.js;应用/index.html;应用/scripts/build-web.ps1;应用/scripts/check-engineering-contract.py;应用/data/subview/*.js
- 状态：生效

## 2026-12-10 · 教材拆分v1六类栏目口径

- 决策：教材Markdown拆分v1由四类改为六类：01知识正文、02例题与习题、03探究实践、04方法与资料、05小结复习、06附录；当前33本、652个章节片段、70个低文本页、1524个内容文件（正文631、习题397、探究实践204、方法资料220、小结复习50、附录22）。必修一先按学科目录栏目落地模板，其他教材暂不细拆。
- 原因：理科实验/探究/方法导引/资料/小结，英语技能板块，语文古诗文定位需要更细的栏目归属；原四类把探究、方法资料和小结混在提升拓展里，不利于后续模块化。
- 影响：E:\高中系统工程\02-知识资产\教材Markdown拆分-v1；E:\高中系统工程\06-工具与脚本\教材拆分\split_textbooks.py；repair_markdown.py；audit_markdown.py；必修一栏目拆分模板.md
- 状态：生效

## 2026-12-10 · 化学三层装配：格物/成方/制器 + 判据库

- 决策：化学实验拆成三层：格物（物质性质条目=类型+反应+判据）、成方（反应卡，必修一 41 张）、制器（装配=目的+主反应+六段功能链+顺序约束+失败模式）。装置不按器材名分类，按功能段（发生/净化/干燥/收集/检验/尾气）分类，选型依据写在段上；判据（rules.v1.json 12 条）只写一处、被多个装配引用，标 draft 的判据可暂无人引用，非 draft 无人引用即判伪规则、构建失败。装配不生成方程式，方程式正确性由守恒单独校验。
- 原因：反应卡是词典不是积木：物质性质重复、装置不可拆、判据会漂口径、变式不成因果链。三层装配让物质、方程式、实验各自被引用而非被复制，为并入解行相应提供可迁移的数据形状。
- 影响：子台数据/species.v1.json、子台数据/rules.v1.json、子台数据/apparatus-units.v1.json、子台数据/assemblies.v1.json、应用/scripts/build-substation-embed.mjs、子台/实验台.html（v0.5 ⑥装置装配）
- 状态：生效

## 2026-12-10 · 反应卡覆盖口径：必修一全量优先，按卡出题列为后续

- 决策：化学反应卡先做满人教2019必修第一册（41 张，含教材实验1-1至4-x与实验活动1-3），必修第二册与选择性必修暂不采集；「按卡出题」作为后续方向登记，不在本轮实现。
- 原因：用户明确先只管必修一、后面的后面再说；先把一册做全做准，胜过跨册铺开半成品；按卡出题依赖练习系统，等反应卡稳定后再接。
- 影响：子台数据/chem-reaction-cards.v1.json,子台/实验台.html,更新日志.md
- 状态：生效

## 2026-12-10 · 化学反应卡数据域 v1（实验台 v0.4）

- 决策：反应卡唯一源为 子台数据/chem-reaction-cards.v1.json（32 张，覆盖人教 2019 必修第一册）；由 build-substation-embed.mjs 注入实验台 EDATA 渲染（支持 --check）；experiment.json 不动，迁移时整体并入解行相应。
- 原因：反应级粒度与实验级 expDetails 粒度不同，混入会污染实验卡审计口径；独立文件保住唯一迁移源。
- 影响：子台数据/chem-reaction-cards.v1.json,应用/scripts/build-substation-embed.mjs,子台/实验台.html,更新日志.md
- 状态：生效

## 2026-12-10 · 子台方向：子台页面一律为临时渲染壳

- 决策：八台后续废弃，内容并入学业工作台解行相应；过渡期新增内容一律采用「数据独立 JSON 文件为唯一源 + 子台页面仅作渲染壳」，不再往子台沉淀新架构。
- 原因：用户明确子台是要废弃的过渡形态；数据与载体分离使废弃时只需把 JSON 迁入解行相应，渲染壳直接丢弃，迁移成本最低。
- 影响：子台/实验台.html,子台数据/chem-reaction-cards.v1.json,应用/scripts/build-substation-embed.mjs
- 状态：生效

## 2026-12-10 · 教材拆分v1 MuPDF重建口径与统计

- 决策：教材Markdown拆分v1以 MuPDF/fitz 为文本抽取主路径，pypdf 仅作 fallback；本条记录旧四类统计594片段、1131文件，六类栏目与最新统计见后条。分式/上下标/根号/图/扫描装饰页不自动伪造，须回原PDF校对。
- 原因：pypdf 对自定义字体 ToUnicode 恢复不足，MuPDF 可恢复部分中文译文；本轮收紧目录页、章名、节名和法规内嵌章节判定，避免正文句被误切成小节或章。
- 影响：E:\高中系统工程\02-知识资产\教材Markdown拆分-v1；E:\高中系统工程\06-工具与脚本\教材拆分\split_textbooks.py；repair_markdown.py；audit_markdown.py
- 状态：生效

## 2026-12-10 · 旧地址一律用过渡页承接，实时件用空壳占位

- 决策：M5D16 之前的公开书签路径（子台、总档案、应用、工具箱、巧传成范、建设区、知识库、legacy）由 build-web.ps1 内  映射表统一生成 meta-refresh 过渡页并带 noindex；不得复制大文件承接。知识库引用的 13 个 *-实时.js 在包内生成空壳（window.X = null，GSEARCH 为 {entries:[],generatedAt:null}），页面走既有「实时件未加载，显示内建版本」空态；禁止把旧基线诊断快照搬进发布包。
- 原因：外部书签否则直接 404；搬运旧基线快照会违背 content 单一数据源并把内部路径带进公开包，且与瘦身方向冲突。
- 影响：应用\scripts\build-web.ps1; 网页版\子台; 网页版\zones\knowledge
- 状态：生效

## 2026-12-10 · 发布卫生门禁固化为构建强制步骤

- 决策：build-web.ps1 在写完 SHA256SUMS.txt 后强制跑 check-release-hygiene.py，检查盘符残留、家目录/用户名、临时备份文件、目录黑名单、0 字节文件、入口齐全、本地引用断链共 7 项；任一 FAIL 即 throw 中断构建。该脚本不得手改产物目录绕过。
- 原因：外部评审要求把打包前扫描固化成强制步骤，避免每次靠人工记忆检查隐私残留与断链。
- 影响：应用\scripts\build-web.ps1; 应用\scripts\check-release-hygiene.py
- 状态：生效

## 2026-12-10 · M7 数据管线暂不替换生产数据

- 决策：保留现有 src/data.js 单快照；build-data.mjs 补齐 subtables/sections/tables/periodic/logic 顶层域与 gsrc 字段映射、通过影子包全路由回归前，不切换生产。
- 原因：生成器缺顶层域会丢知识页、建设区与周期表数据；源卡 exam/position 为空，内容在 gsrc.gaokao/gsrc.value，直接生成会丢考法与定位。
- 影响：应用/src/data.js、交接/外派回收-20261209/05/_unpacked/P1-5-数据管线骨架/scripts/build-data.mjs、交接/剩余任务与顺序-20261209.md
- 状态：已撤销（同日已补齐并切换生产，见下条）

## 2026-12-10 · M7 数据管线切换到生产

- 决策：`build-data.mjs` 已补齐 subtables / sections / tables / periodic / logic / logicMethods / contentDebt 七个顶层域与 `gsrc.gaokao → exam`、`gsrc.value → position` 映射；生成物直接写 `应用/src/data.js` 与 `应用/data/card-content/*.js`，`content/` 成为数据唯一源，禁止再手改 `data.js` 或卡片正文。每次改 `content/` 后必须跑 `node scripts/build-data.mjs --strict-counts` 并重建 `网页版/`。
- 原因：生成数据与旧生产数据逐域 ID、逐卡字段对比一致（1,891 卡 / 970 题 / 44 个 card-content，字段差异 0），8773 源码页与 8772 成品包关键路由均通过；双份数据会造成后续修改分叉。
- 影响：应用/scripts/build-data.mjs、应用/src/data.js、应用/data/card-content/*.js、应用/index.html、网页版/、更新日志.md、工程现状-v3.7.4.md
- 状态：生效

## 2026-12-10 · 元素周期表归化学，不再单列学科门类

- 决策：元素周期表作为化学本科工具，入口只放在 #subject/HX 的本科子台；知识总台不再有独立「学科门类」卡，旧 g:periodic 固定项过滤，周期表页返回化学。
- 原因：周期表是化学学科内的工具表，单列为解行相应一级门类会造成学科归属错误和重复入口。
- 影响：应用/src/app.js、应用/src/modules/knowledge.js、应用/src/modules/periodic.js、更新日志.md、应用/docs/目录总账.md
- 状态：生效

## 2026-12-09 · M8 CSS 合并后置于 M5 剩余三页模块化

- 决策：D1 的 7 个模块 CSS 先保持候选，不删除 app-inline.css 的 459 条全局来源行；必须先完成 knowledge、card、periodic 三页模块化，再按拆分清单合并并做日夜与窄屏回归。
- 原因：三页仍是 app.js 回退实现并依赖这 459 条全局规则，提前合并会让回退页掉样式。
- 影响：应用/styles/app-inline.css、应用/src/modules/*、交接/_c-line-css/styles-modules/*、应用/docs/目录总账.md、交接/剩余任务与顺序-20261209.md
- 状态：生效

## 2026-12-10 · M5 三页模块化完成，M8 阻塞改为 subject 裁决

- 决策：`knowledge`、`card`、`periodic` 已迁入 `WB.register` 并删宿主回退；M8 不再等这三页。合并 CSS 前先裁决 `#subject`：迁模块，或在删除全局来源行时保留其专用规则。
- 原因：三页回退阻塞已解除；`#subject` 仍是 `app.js` 回退页，直接套用 7 个模块 CSS 的 459 条作用域规则会让该页掉样式。
- 影响：`应用/src/app.js`、`应用/src/modules/knowledge.js|card.js|periodic.js`、`应用/styles/app-inline.css`、`交接/_c-line-css/*`、`应用/docs/目录总账.md`、`交接/剩余任务与顺序-20261209.md`
- 状态：生效

- 决策：A 线整包给马维斯做 board；B 线给 Workbuddy 做 toolbox，模型指定 DeepSeek V4 Pro；C 线由主助手直接做宿主装配与合并；D 线拆成 D1 腾讯元宝 CSS 候选、D2 智谱清言 build 模块；四个 zip 统一放交接/四线外包-20261209。
- 原因：用户要求四包同发、多线并行，B 线要明确模型，D 线要拆给腾讯元宝和智谱清言。
- 影响：交接/四线外包-20261209/README.md、四线外包-20261209/*.zip、交接/多线开工-20261209.md、交接/剩余任务与顺序-20261209.md、交接/README.md、更新日志.md
- 状态：生效

## 2026-12-09 · 06/07 外派改马维斯与 Workbuddy 双线

- 决策：06-M5-board 主接马维斯（10M token，详细任务书），备接腾讯元宝；07-M6-toolbox 主接 Workbuddy，备接智谱清言；两包并行开工，旧 154,854 B 基线 zip 删除，只保留当前 148,881 B 基线包。
- 原因：用户要求利用 Workbuddy、豆包工作与马维斯额度多线开工，快速推进；旧包已落后 practice-run 拆分后的基线，不能继续发。
- 影响：交接/外派包-20261209/README.md、下一批外派顺序.md、06-M5-board-module/TASK.md、07-M6-toolbox-module/TASK.md、交接/多线开工-20261209.md
- 状态：生效

## 2026-12-09 · 学业工作台长期以代码与模块化为主

- 决策：后续任务优先代码、模块边界、数据契约和真实浏览器验收；不再批量生成习题或知识卡，已有 970 题只做有原文依据的修订与迁移；内容回填降为支线，视觉打磨放在模块稳定之后。
- 原因：知识库习题大改后质量不达预期，批量内容生产不可控；工作台的长期价值在运行时、可维护性和可验收交互。
- 影响：AGENTS.md、交接/GLM-全量交接-20261209/03-全量任务清单.md、交接/GLM-全量交接-20261209/09-执行时间表.md、交接/外派包-20261209/下一批外派顺序.md
- 状态：生效

## 2026-12-09 · 千问额度用尽，外派改智谱清言

- 决策：通义千问额度已用尽，不再承接后续外派；剩余外派任务改用智谱清言（Zhipu）执行，先发 05-P1-5-build-data，再按顺序发 09-P2-1-content-notes。
- 原因：用户明确说明千问额度用尽并要求改用智谱清言，避免继续向无额度账号派单。
- 影响：交接/外派包-20261209/下一批外派顺序.md、交接/外派包-20261209/README.md、交接/GLM-全量交接-20261209/08-模型分工与额度顺序.md、交接/GLM-全量交接-20261209/09-执行时间表.md、交接/GLM-全量交接-20261209/manifest.json
- 状态：生效

## 2026-12-09 · Kimi 2.8 停用与后续模型分工

- 决策：Kimi 2.8 停止参与学业工作台后续任务；M1/M2 产出保留并已验收。后续 M3–M6 交 GLM 5.4，M6/M7 与 P1-5、P2-1 交 GLM 5.3；简单低风险活由主助手直接做；高额度模型只单点使用。
- 原因：Kimi 2.8 本轮已消耗约 1,600 积分并被用户停用，不能再把额度烧在重复读全仓上。
- 影响：交接/GLM-全量交接-20261209/08-模型分工与额度顺序.md、09-执行时间表.md、10-Workbuddy-启动指令.md、应用/src/modules/today.js、应用/src/registry.js、应用/src/router.js
- 状态：生效

## 2026-12-09 · 教材Markdown拆分v1采用三视图

- 决策：教材拆分输出根定为 E:\高中系统工程\02-知识资产\教材Markdown拆分-v1；01-按教材为canonical（书/章/节/四类文件），02-按内容类型为硬链接视图，03-按板块为章节索引；语文v1按单元不拆课文；公式、图、表格须回原PDF校对。
- 原因：33本教材已完成文本层初拆；本条记录旧统计653个章节片段，2026-12-10 MuPDF 重建后的最新统计见后条。三视图口径仍支撑后续模块化处理与内容线接入。
- 影响：E:\高中系统工程\02-知识资产\教材Markdown拆分-v1；E:\高中系统工程\06-工具与脚本\教材拆分\split_textbooks.py
- 状态：生效

## 2026-12-09 · 内容线填肉规范 v0.2（试行）

- 决策：内容卡不再按六类并列；改为两轴三卡型：考点卡→题型卡→例题/变式为主轴，图块/实验块为卡内区块，错因卡只收跨3个以上题型重复错误。P0先做30题/60卡上限的“以题养卡”试点，2周后用同类题回测；数学第20题按f(x)=2sin(2x+π/3)校正，不使用原错误卡。
- 原因：百度搭子评审指出六类卡混了认知粒度、错误属性和呈现载体三个轴；样本验收又发现数学第20题把最大值点误读为零点。
- 影响：05-治理与规划\内容线填肉规范-v0.2.md；03-学习运营\交接包\百度搭子回稿-2026-12-09\验收与校正\00-验收报告.md；01-数学第20题校正.md
- 状态：试行

## 2026-12-09 · 百度搭子外包评审与样本加工

- 决策：外部评审、案例检索和样本初步加工可外包给百度搭子DuMate；外包包放 03-学习运营\交接包\百度搭子外包包-2026-12-09；回收结果按09-验收标准验收，不直接入库。
- 原因：用户建议让百度搭子提意见、找案例、做部分内容初步处理。
- 影响：03-学习运营\交接包\百度搭子外包包-2026-12-09；本地AGENTS\决策台账.md
- 状态：生效

## 2026-12-09 · 图片作为一级内容资产

- 决策：教材插图、实验装置图、模型结构图作为一级内容节点，不作附件。每张核心图至少包含图注、3—5句解释、关联题；按页级截图、区域裁切、关键图重绘三级处理；先做P0期末卷题图和33本教材核心模型/实验图。
- 原因：用户明确图像对理解模型和实验很重要，模型、实验需要图文并用。
- 影响：学业工作台\content\assets\images；content\indexes\image-index.v1.json；05-治理与规划\工作台内容接入与备考方案-v1.md
- 状态：生效

## 2026-12-09 · 教材定位与考试主路径

- 决策：教材是底层底图和溯源，不作为考试主界面；考试主路径为考点→题型→例题/变式→错题回链→教材原页。教材原文进 content/library，卡片通过 sourceRefs 指回原文。
- 原因：教材按章节组织，不适合考试直接使用；用户要求保留回教材链路，但主路径要另行设计。
- 影响：05-治理与规划\工作台内容接入与备考方案-v1.md；学业工作台\content\library；content\indexes\library-index.v1.json
- 状态：生效

## 2026-12-09 · 内容线与架构线分工

- 决策：架构线负责板块、节点、路由、页面入口和数据结构等骨架；内容线负责考点卡、题型卡、易错卡、方法/模型卡、实验卡、图文卡等血肉。内容线不擅自改骨架，缺节点只提需求，不自己造枝。
- 原因：用户明确：架构线长树干树枝，内容线长叶子花朵。
- 影响：05-治理与规划\工作台内容接入与备考方案-v1.md；学业工作台\content；00-自学总台
- 状态：生效

## 2026-12-09 · 项目记忆层

- 决策：项目长期规则以 `本地AGENTS\决策台账.md` 为主记录；项目 Skill 源放 `本地AGENTS\.skills\`，并链接到 `C:\Users\21724\.agents\skills\` 自动发现。
- 原因：用户明确要求不能靠对话记忆，后续模型必须能发现并执行重要规则。
- 影响：`AGENTS.md`、`决策台账.md`、`本地AGENTS\.skills\`
- 状态：生效

## 2026-12-09 · 唯一产品与三位一体

- 决策：唯一产品是 `E:\高中系统工程\产出物\台\学业工作台`；对外只保留“知识库 / 建设区 / 工具箱”三位一体。
- 原因：旧独立仓库和旧 junction 会导致改动落错地方。
- 影响：`AGENTS.md`、`应用/docs/目录总账.md`。
- 状态：生效。

## 2026-12-09 · 三处源与八台

- 决策：知识库源 `源/知识库/index.html`；建设区源 `源/建设区/建设区.html`；工具箱源 `工具链/巧传成范/site/index.html`；八台在 `子台/`，数据在 `子台数据/`。
- 原因：源、页面、数据必须各有唯一位置，构建只做复制和路径重写。
- 影响：`build-web.ps1`、`源/知识库/index.html`、`应用/index.html`。
- 状态：生效。

## 2026-12-09 · 工具箱必须内嵌

- 决策：`#toolbox` 的工具卡在当前页 `toolEmbed` iframe 内打开，地址带 `?embed=1`；独立窗口只是次要出口。
- 原因：用户要的是三位一体，不是跳到旧巧传成范站。
- 影响：`应用/index.html`、`工具链/巧传成范/site/index.html`。
- 状态：生效。

## 2026-12-09 · 主题单一运行时源

- 决策：主应用只认 `应用/config/theme.css`；`index.html` 不再内联 `:root`。工具箱内嵌由 `syncToolFrame()` 映射主应用令牌。
- 原因：两套令牌会漂移，改一处另一处不跟随。
- 影响：`应用/config/theme.css`、`应用/index.html`、`工具链/巧传成范/site/styles.css`。
- 状态：生效。

## 2026-12-09 · 六项原则

- 决策：六项原则以 `应用/docs/系统工程总纲.md` 为准：实用性、体系化、模块化、小型化、集成化、统一性。
- 原因：旧 `说明文档` 把第六条写成“非必要不显示”，与总纲冲突；该旧文档已删除。
- 影响：`应用/docs/六项原则执行清单.md`、`AGENTS.md`。
- 状态：生效。

## 2026-12-09 · 部署与手机版

- 决策：线上部署只在用户明确说“要部署”时出包，每周最多一次；手机版只在明确要求“检查/更新手机版”时处理；部署只上传 `网页版/`。
- 原因：避免自动部署、旧包混杂和移动端半成品。
- 影响：`发布/README.md`、`应用/README.md`、`AGENTS.md`。
- 状态：生效。

## 2026-12-09 · 旧路径退场

- 决策：`E:\Projects\utility-toolbox`、`应用-v2`、`legacy`、根目录 `工具箱` / `巧传成范` / `知识库` / `法依程式` / `建设区` 永久退场；`可视化模型/`、旧 `说明文档/`、空 `.git/` 已删除。
- 原因：旧路径会让后续模型继续写错位置。
- 影响：`AGENTS.md`、`应用/docs/目录总账.md`。
- 状态：生效。

## 2026-12-09 · 未决：工具面板 18/17

- 决策：暂不擅自删除工具箱功能；先确认“逻辑与思维”是知识页参考面板还是工具箱工具，再统一计数。
- 原因：应用门面写 17 工具，工具箱登记 18 个面板；直接删可能破坏现有功能。
- 影响：`content/indexes/tool-index.json`、`应用/index.html`、`应用/docs/六项原则执行清单.md`。
- 状态：已裁决（2026-12-09）。工具箱 canonical 为 17；逻辑与思维归知识页，不再作为工具箱工具；`tool.logic` 已从模块契约移除。

## 2026-12-09 · 未决：总装面 DATA 拆分

- 决策：下一阶段把 `应用/index.html` 内嵌的 DATA 快照拆到可加载数据，降低单文件认知负荷；本轮不假装完成。
- 原因：总装面仍内嵌业务数据，违反“总装面不写业务”的集成化硬规则。
- 影响：`应用/index.html`、`应用/data/`、`content/`。
- 状态：已部分完成（2026-12-09）。`index.html` 已只加载 `src/data.js` 与模块脚本，不再内嵌 DATA；`src/data.js` 仍是 1.35 MB 单快照，`build-data.mjs` 只在交接骨架中验证通过，尚未落盘为正式管线。

## 2026-12-09 · 学习面与维护面分家

- 决策：学习面（今天 / 练习 / 知识 / 卡片 / 板块）不显示内容债、FRAG / OCR / ref-derived、影子 / 路由等维护词；这些信息只留在状态页和开发文档。
- 原因：用户打开产品是来学习，不是看工程债；上一轮已把「内容债已分级」「原卡未单列」「旧库 / 影子」从学习面移除。
- 影响：`应用/index.html`、`应用/docs/六项原则执行清单.md`、`交接/Workbuddy-KimiK3-3.7.4-可用性收口-20261209/`。
- 状态：生效。

## 2026-12-09 · 代码优先与风格单一源

- 决策：学业工作台按“内容数据化、页面模板化、样式 token 生成”改造；内容进 `content/`，页面由 `src/views` 渲染，`index.html` 只留 shell；十条基底、五种增量、冷光四预设保留，不合并成单主题。
- 原因：单文件 1.66MB、内嵌 DATA 739KB、`theme.css` 与 `bases.css` 双源冲突，导致 AI 改动难定位、换机器构建失败。
- 影响：`应用/index.html`、`应用/config/workbench.json`、`应用/styles/bases.css`、`应用/config/theme.css`、`交接/Workbuddy-KimiK3-3.7.4-可用性收口-20261209/07-风格体系与代码优先架构.md`、`08-已知漏洞与风险预演.md`。
- 状态：生效；具体迁移交 Kimi K3 按 P0-0 → P0-1 → P0-2 → P0-3 执行。

## 2026-12-09 · 模块化 v2：一文件一模块

- 决策：P0 只算“物理拆分”，不算模块化；下一阶段建立 `WB.register(manifest, {mount, unmount})` 运行时，一个文件一个模块，模块根节点必须带 `data-wb-module`，模块只用 `ctx` 和 token；为保留 `file://` 双击，不把 ES Module / fetch 作为唯一入口。
- 原因：`src/app.js` 仍 2,356 行 / 150 个函数，`src/data.js` 仍 1.35 MB 一整行，页面 `[data-wb-module]` 为 0；模块级换肤目前只是文档承诺。
- 影响：`应用/src/registry.js`、`应用/src/router.js`、`应用/src/modules/`、`应用/src/data/`、`应用/scripts/build-data.mjs`、`交接/GLM-模块化改造-20261209/`。
- 状态：生效；先做 M1 运行时 + M2 今天页，未迁页面保留 `app.js` fallback。

## 2026-12-10 · 本地工具链口径：Python / Node / Git

- 决策：Python 统一走 `D:\Tools\Python312`（3.12.10）；装包一律 `python -m pip`，不用裸 `pip`；在 agent 会话内跑脚本显式调用 `D:\Tools\Python312\python.exe`，避免落到运行时自带的 3.13。Node 以 `D:\Tools\nodejs`（v26）为准；Git 仓库位于 `E:\高中系统工程`，`.gitignore` 排除素材、构建产物、备份与二进制。
- 原因：裸 `pip` 与默认 `python` 可能分属两套解释器；本机并存 agent 运行时注入的 3.13 与系统 3.12，混用会出现“包装好了 import 不到”。
- 影响：`.gitignore`、`本地AGENTS\决策台账.md`、`应用/scripts/*.ps1`、`应用/scripts/*.py`。
- 状态：生效；dotnet 仅有运行时、无 SDK，本项目不用 .NET，不安装。

## 2026-12-15 · 构建断环：版本元数据不进数据产物

- 决策：`build-data.mjs` 读 `contracts/product-manifest.json` 时必须去版本化——`updated` 改用 `content/manifest.json` 的 `generatedAt`，顶层 `status` 固定 `generated`，workbench 的 `version / displayVersion / productionVersion` 清空；界面版本只认入口 `window.APP_VERSION`（由 `build-config.ps1` 重写）。
- 原因：`build-config` 写 `product-manifest` 的版本与日期，`build-data` 又把它嵌进 `src/data.js`，形成 `build-config → product-manifest → data.js → build-config` 环；升版本或跨天都会让生成物变旧。
- 影响：`应用/scripts/build-data.mjs`（`stripVolatile()`）、`应用/src/data.js`、`应用/contracts/product-manifest.json`、`应用/scripts/build-config.ps1`。
- 状态：生效（M5D41，3.21.6）；验收＝伪造 `9.9.9-FAKE` 后 `check-generated` 仍 7 项 PASS，`check-all` 16/16。

## 2026-12-18 · WorkBuddy 资源库吸收口径

- 决策：`F:\WorkBuddy资源库` 整库只读复制到 `数据收集\平台资源库\WorkBuddy\`；统一技能库只纳内置技能（22）+ 核心插件（11）+ 工作台/Mod 模板（3）共 36 条，连接器/市场附带 3,302 个 `SKILL.md` 只留原件不入索引；模板库收 WorkBuddy 工作台 Mod/场景模板、技能模板、办公插件 4 套、实现原理与接入预设；原五平台机制对照升级为六平台对照。
- 原因：MCP/连接器不作为重点，重点是技能、插件模板与工作台；把 2,000+ 连接器技能灌进索引会稀释检索质量。
- 影响：技能库 835 条 / 581 去重；模板库 43 条 / 848 文件；跨平台能力索引 1,401 条；工程借鉴清单 A15–A17；`platform-library-lookup` 与 `platform-workbench-blueprint` 同步至六平台口径。
- 状态：生效；平台快照只读，原始结构不改。

## 2026-12-18 · 合入人机连接线四个 app 补丁（M5D88）

- 决策：接收并合入人机连接线已交付的四个 app 补丁——同心圆角（仅 depth.css）、动效与焦点修正（8 文件）、真实设备互联 v1.0（新增 src/device-input.js + index.html defer 一行）、页内助手 v0.5（assistant.js + asr_worker 提示词）；为守 app.js 1,339 行基线，动效补丁新增代码按现有紧凑风格合并；check-actions 扫描器支持拼接/三元动作名提取；版本升 4.18.0-M5D88。P1 基底第一阶段补丁（bases.js/settings.js/app-inline.css/settings.css 整文件覆盖）与动效补丁在 settings.js、app-inline.css 重叠，留下一批处理。
- 原因：主线重启接手后收件箱积压四个「待主线验收并库」补丁；按用户确认先合四个 app 补丁再动 P1 基底。
- 影响：学业工作台/应用/styles/depth.css, src/app.js, src/actions.js, src/assistant.js, src/device-input.js, src/modules/cursor-fx.js, src/modules/practice.js, styles/app-inline.css, styles/increments.css, config/settings.js, index.html, scripts/check-actions.mjs, 工具链/巧传成范/server/lib/asr_worker.py, VERSION, config/workbench.json, 本地AGENTS/{工程现状,现在,上下文入口,决策台账}.md, 学业工作台/规划/治理索引.md, 学业工作台/更新日志.md
- 状态：生效

## 2026-12-19 · 线路接入层与多线合入（M5D92）

- 决策：新增 `应用/contracts/line-integration.json` 作为四条线接入产品的机器可读契约（入口/页面界面/闸门/收件箱交付包状态），并纳入 `check-engineering-contract` 校验。人机线本轮合入离线本地朗读（本机音色优先、分段顺序朗读、点读/读选中、当前段落高亮）、题库未做/待巩固筛选与答对/答错/答对率统计、跳题、搜索补学情/周报/速记/必背入口；资源线同步 academic.terms / workbench-layout 能力登记；双线并行落地的双基底视觉语言重构（冷光工程控制舱、苏维埃波海报母题）一并验收合入，台账 `ledger` 圆角校准为 0px 以维持六基底两两差异 ≥3。
- 原因：用户指出内容线、人机连接线、资源线交付未明显接入工作台；只堆收件箱或零散补丁不算并库。
- 影响：`应用/contracts/line-integration.json`、`scripts/check-engineering-contract.py`、`src/modules/practice.js`、`src/app.js`、`src/store.js`、`src/actions.js`、`config/bases.js`、`config/skills.json`、`config/capabilities.json`、`styles/*`、`docs/资源与内容架构.md`、版本与接手文档。
- 状态：生效（4.22.0-M5D92）

## 2026-12-19 · 上线包红线：用户未明确要求不得出包

- 决策：用户未明确要求「给上线包／出包／重新打包」时，不得生成、重建、重打、替换或交付上线包（含 zip、上线交接与同类发布产物），不得运行 `build-web.ps1`；只在用户当次明确要求时出包，不得以「版本收口」「上次要过」「顺便打包」为由自行出包。上线部署仍需用户明确要求且每周最多一次，不自动部署。
- 原因：用户 2026-12-19 再次强调已提醒不止三次，此前在版本收口时自行出包并交付，违反发布纪律。
- 影响：`AGENTS.md`、`本地AGENTS/AGENTS.md`、`本地AGENTS/接管协议.md`、`本地AGENTS/接手卡.json`、`本地AGENTS/上下文入口.md`、`本地AGENTS/.skills/workspace-upkeep/SKILL.md`。
- 状态：生效；执行前先查用户当轮消息是否明确要求出包。
## 2026-12-19 · 今日任务按天结算、可编辑、开始即计时（M5D93 · 人机线 I-01）

- 决策：任务记录新增创建日 `day`，总览进度只统计当天；跨天未完成任务归入「以前遗留」可逐项或全部带入今天；任务行提供编辑入口并预填全部字段，无关联任务点开始/下一件直接打开编辑器补关联；首次点开始写 `startedAt`，完成写 `doneAt`，任务行与「下一件」显示已学分钟并 30 秒刷新。
- 原因：人机线《工作台场景改进提案》I-01：旧任务跨天不归零、无法编辑、点开始只弹提示、缺少实际学习计时。
- 影响：`学业工作台/应用/src/modules/today.js`、`src/app.js`、`src/actions.js`、`config/workbench.json`、`contracts/line-integration.json`、`VERSION` 与现状文档。
- 状态：生效（4.23.0-M5D93）。
## 2026-12-19 · 复习连续队列、一键速记与右栏计数派生（M5D94 · 人机线 I-05 / I-09 / I-12）

- 决策：到期复习改为连续队列，回答后自动下一张，可跳过；新增「今天再测一次」写入 `again` 当日标记但不改复习盒与间隔排程；学情间隔文案改由 `REVIEW_INTERVALS` 派生。练习判错与知识卡「记到速记」写入 `wb-quick-notes-v1` 错题模板。右侧栏方法条数、状态计数、内容债兜底、元素周期总数改为数据派生，不再写字面量。
- 原因：人机线《工作台场景改进提案》I-05/I-09/I-12：复习单张不连续、今日无法再测、间隔文案误用必背口径；错题与没记住无记录入口；右栏多处写死数字。
- 影响：`学业工作台/应用/src/store.js`、`src/actions.js`、`src/app.js`、`src/modules/card.js`、`src/modules/practice.js`、`src/modules/progress.js`、`VERSION`、`config/workbench.json`、`contracts/line-integration.json` 与现状文档。
- 状态：生效（4.24.0-M5D94）。
## 2026-12-19 · 今日课表默认时间顺延与完成状态双向同步（M5D95 · 人机线 I-07）

- 决策：课表新增默认开始时间取上一节结束时间（无上一节取当前 8:00–22:00 的 5 分钟整点，否则 08:00），结束时间自动 +45 分钟；课表与 `planId` 关联的今日任务完成状态双向同步（含 `doneAt` 与抽屉完成）。
- 原因：人机线《工作台场景改进提案》I-07：连续排课反复改时间，课表与对应任务各勾各的。
- 影响：`学业工作台/应用/src/modules/today.js`、`src/actions.js`、`VERSION`、`config/workbench.json`、`contracts/line-integration.json` 与现状文档。
- 状态：生效（4.25.0-M5D95）。
## 2026-12-19 · 新增第八项原则「代码优先（可执行单一源）」（M5D96）

- 决策：按用户选择的 A 方案，将代码优先由《主线与支线》执行口径升格为第八项原则。工程化管「怎么交付与复现」，代码优先管「真相放在哪里」；产品功能、流程、规则与关键状态优先落成可运行、可构建、可机检的代码或契约，文档只做索引、解释与证据，教材/题库/音频/图片/证据/台账保留为非代码原料。
- 机检：`check-modules.mjs --only=代码优先` 校验当前状态文档版本同源（接手卡/现在/工程现状/更新日志最新条/治理索引）、`check-numbers` 入闸门、八项清单与 `principle-codeification` Skill 登记、构建与闸门脚本存在；`check-modules` 输出改为八项原则 8/8。
- 影响：`学业工作台/应用/docs/系统工程总纲.md` v2.5、`docs/八项原则执行清单.md` v1.4（旧七项清单改名）、`scripts/check-modules.mjs`、`contracts/gate-catalog.json`、`本地AGENTS/.skills/principle-codeification/SKILL.md`、`skill-packs.json`、`workbench-evolve`、各原则 Skill 与现状文档。
- 首个试点缺口：状态文档/更新日志/治理索引的当前版本与关键状态从单一源自动生成，减少手工同步；`app.js` 历史业务继续迁出。
- 状态：已撤销（2026-12-23 并入工程化，不再单列为第八项原则；历史记录保留）。
## 2026-12-19 · 题库空状态快捷键提示（M5D97 · 人机线 I-10）

- 决策：题库无题目或筛选无结果时补充「按 1–6 切换视图、按 ? 查看全部快捷键」提示，避免把空结果误判为故障。
- 原因：人机线《工作台场景改进提案》I-10：练习空状态缺少操作引导。
- 影响：`学业工作台/应用/src/modules/practice.js`、`VERSION`、`config/workbench.json`、`contracts/line-integration.json` 与现状文档；同步重启包基线与上下文快照。
- 状态：生效（4.27.0-M5D97）。
## 2026-12-19 · 板块页与界面实用性契约（M5D109）

- 决策：板块页（`#/board/<id>`）按「知识卡优先」重排：首屏展开全部知识卡、页内搜索与未学/到期/已学筛选、计数与空态清空；头部只留「开始学这一块 / 排进今日 / 导出这一块」；考法速览只渲染有内容字段，工具去原始 id，教材节折叠分组，并列面板等高；「排进今日」按板块与当天任务幂等，已排时显示「已在今日任务」。
- 规则化：新增项目 Skill `workbench-usability` 作为所有页面与操作改动的唯一设计规程（首屏三问、一屏一主操作、列表自足、缺数据不铺占位、状态可见、无死入口、渐进披露、可访问/同心圆角）；附静态契约脚本 `check-usability.mjs`，并把板块页体验契约并入 `check-modules --only=实用性`，后续改页面先读 Skill、改后跑机检与真实截图。
- 影响：`学业工作台/应用/src/modules/board.js`、`src/app.js`、`src/actions.js`、`styles/module-board.css`、`scripts/check-modules.mjs`、`config/skills.json`、`本地AGENTS/.skills/workbench-usability/`、`本地AGENTS/skill-packs.json`、`本地AGENTS/AGENTS.md`、`principle-practicality`、`智能体团队名册.md` 与版本/现状文档。
- 状态：生效（5.0.0-M5D109）。

## 2026-12-19 · 知识卡便签与取用/助手接通（M5D110）

- 决策：知识卡作为内部知识资源按需调取——正文出现知识卡标题（≥2 字）时，点按或右键该词就地弹出便签；便签显示学科/板块、术语、定义摘要，支持同名切换、「打开这张卡」与「取走」（单卡 HTML）。不改写正文 DOM、不打断复制选中；只在普通正文生效，按钮/链接/输入/折叠/专题格子/既有右键菜单优先。
- 单一实现：术语索引与定位在 `src/glossary.js`（defer）；打开卡片走 `WB.router.hashFor('card')`；取走统一走 `WB.exportUi.takeCard(id)`；助手「什么是 X」「取走 X」复用上述两处，不另造导出。
- 取用器修复：`ctxInfo()` 兼容 `#/` 与 `#` 前缀；取用器在所有页面可达（内容页「取走本页」，其他页「取用」可手动取）；卡片包/教材目录加载失败清理缓存可重试。
- 降噪：卡片页只渲染非空字段与行；方法抽屉无失效条件不显示占位；元素抽屉无关联关系不显示空标题；必背模板摘要去掉「待补原文」。
- 规则化：`workbench-usability` 第 9 条「术语即知识资源」+ 术语便签基准；`check-usability.mjs` 与 `check-modules --only=实用性` 覆盖本契约。
- 状态：生效（5.0.0-M5D110）。

## 2026-12-20 · 开源仓库清晰化

- 决策：GitHub 仓库作为公开开源源代码与内容出口；根 `README.md` 只做一页导航（当前版本、仓库地图、快速开始、工具协同、许可），`CONTRIBUTING.md` 只写改哪里/跑哪些闸门/怎么提交；`目录树.md` 与 `docs/INDEX.md` 为目录/文档口径；`check-library-sync.mjs` 兼查公开入口、README 版本、相对链接与 Obsidian 书签。
- 原因：旧 README 停留在 4.21.0-M5D91、应用 README 停在 4.5.0 且原则只列七项、文档索引与目录总账版本滞后，GitHub 公开层缺少清晰稳定的入口。
- 影响：README.md,CONTRIBUTING.md,目录树.md,学业工作台/应用/README.md,学业工作台/应用/docs/INDEX.md,学业工作台/应用/docs/目录总账.md,.obsidian/bookmarks.json,学业工作台/应用/scripts/check-library-sync.mjs
- 状态：生效

## 2026-12-20 · 全站可读性下限 12px（M5D125）

- 决策：主视图 #view 内所有可见正文、标签、元信息、折叠展开区与法依程式架构详情的小字不得低于 12px；统一由 styles/readability.css 以 #view 作用域只覆盖字号与行高，不改模块原 CSS、不写颜色；豁免仅限密排元素周期表格内 .pc-z/.pc-name（8px 符号/名称）与 SVG <text>/<tspan> 矢量标注；check-usability.mjs 校验 CSS 哈希接入、作用域与无裸色值。
- 原因：用户多次指出总览及其他页面小字看不清；巡检确认 progress/methods/practice/knowledge/figures/topic/toolbox/build/status/map/学科页与折叠区存在数十类 8–11.5px 文本。
- 影响：学业工作台/应用/{styles/readability.css,index.html}、本地AGENTS/.skills/workbench-usability/{SKILL.md,scripts/check-usability.mjs}、版本与状态文档。
## 2026-12-21 · U-95 显示层精修：专题对象档案行与考试查阅栏（M5D127）

- 决策：专题对象档案 `.tp-row` 改为三列两行栅格（键列跨两行、值列占主宽、工具与槽位独占第二行且空时隐藏，`⋯` 固定首行右侧），窄屏断点同步；考试查阅栏宽屏改双栏、去掉 72ch 限制并让表格与滚动容器全幅，`svEmph()` 把数据中的 `**重点**` 转义后渲染为 `<strong>`。
- 原因：四列布局把值列挤到逐字换行；考试页内容被限宽在 621px 造成右侧大片空白且露出原始星号。
- 影响：`学业工作台/应用/{styles/module-topic.css,styles/read.css,src/subview.js}`、版本与状态文档。未出上线包、未部署。
## 2026-12-21 · U-95 显示层精修：法依程式版式与学情双栏（M5D128）

- 决策：法依程式「三区三桥」固定三列（六条桥 3×2 等高，≤900px 两列、≤620px 单列）；「决策关键表」宽屏双列（≤1280px 单列），收紧行内边距；学情 `.pg-grid` 增 `align-items:start`，左右面板按各自内容高度收缩。
- 原因：三区三桥原为自适应四列，六张卡第二行只剩两张造成右半边空缺；决策关键表单列过长、标题与右侧标签之间的留白过大；学情「下一步先做哪件」被右侧速记图拉成等高，卡片内大片留空。
- 影响：`学业工作台/应用/{styles/module-build.css,styles/module-progress.css,src/modules/build.js}`、版本与状态文档。未出上线包、未部署。
## 2026-12-21 · 前台编号彻底清除与返回定位/阅读条接入（M5D148）

- 决策：前端不显示任何装饰序号与实体编号（总览编号牌、结构图节点序号、法依程式架构/方法库/板块/决策行编号、必背序号牌、取用器实体 id 一律移除）；实体编号只留在后端数据、`data-*` 与地址，题号/分页/日期等计数信息保留；由 `check-render` 同时机检可见文本、编号类 DOM 与 CSS 计数器/数字伪元素，防回归。内部返回定位由 `sz-session-last-route-v1` 按路由保存滚动位置并记录最后非总览页面，总览提供「继续上次」；阅读理解条覆盖必背原文与真实题库；`practice` 对外标题统一为「真实题库」。
- 原因：用户指出前台仍能看到编号（此前旧决策只覆盖实体编号，视觉迭代又以 CSS 计数器重新引入装饰编号）；同时人机连接线 I-08/I-11/I-13 长期挂账。
- 影响：`学业工作台/应用/{src/modules/{knowledge,build,subject,today,practice,export-ui}.js,src/{build-arch,router,app,actions,modules.index}.js,styles/{app-inline,increments,module-methods,module-today,module-knowledge,readability}.css,scripts/check-render.mjs,contracts/{line-integration,module-ownership}.json,config/state-keys.json,docs/风格契约.md}`、`本地AGENTS/.skills/workbench-usability/scripts/check-usability.mjs`、版本与状态文档。旧第十四/十五节中的计数编号规则自本轮废止，读数、刻度、结构线保留。

## 2026-12-21 · 课堂知识包转内容落位（U-98，M5D154 同版追加）

- 决策：课堂知识包接入 `content/` 的边界定为——概念卡按学科进目标板块（物理→`WL-B01`，生物→`SW-B01`），卡字段用 `id/s/c/disp_name/board/bid/bcode/base/ex/kind/glv/noncon/prov/lifecycle/publishState/intake`，`prov.state='partial'`、`lifecycle='active'`、`publishState='draft'`，`intake` 记 `pack/sourceId/sourceAnchor/rules/pitfalls/relatedExamples`；不设 `disp`/`anchor` 等旧前端遗留字段。跨包撞号按「非冲突最小编号定先后、先出包保留原号、后出包顺延同前缀下一空号」重映射（两生物包 `KP-20261220-SW-01..09` → 后出包「被动运输」改 `SW-10..18`），卡内 `intake.sourceId` 留原号、staging 记 `remap`。方法卡不换 schema 版本，只给 `subjectMethods[WL]` 增可选字段（`origin/type/recognition/stepsDetail/decisionPoints/pitfalls/formula/relatedConcepts/relatedExamples/sourceAnchor`），`content.schema.json` 增 `$defs.subjectMethodItem`。例题与表格留在知识包不转。`knowledge-pack-intake.mjs --apply` 幂等：同内容不写盘，冲突整体拒绝 exit 1；写板块后重算 `cardCount/declaredCount/contentHash` 并重建 `card-index.json`。
- 原因：7 个课堂知识包此前只有 dry-run，内容未进活动板块与方法库；例题 26 道、表格 22 张当前无一道满足题库/构建表契约，强转会造脏数据；后续前端展示需区分课堂整理稿与教材原文出处。
- 影响：`学业工作台/content/{scripts/knowledge-pack-intake.mjs,knowledge/boards/WL-B01.json,knowledge/boards/SW-B01.json,knowledge/card-index.json,methods/registry.json,schemas/content.schema.json,indexes/*,manifest.json,reports/*}`、`学业工作台/应用/{scripts/build-data.mjs,src/app.js,src/modules/subject.js,src/actions.js,index.html}` 及生成物（`src/data.js`、`data/card-content/*`、`data/card-brief.js`、`data/figures.js` 改 defer）；`data/figures.js` 改 defer 因内容增长使入口同步载荷超硬上限，消费点均在渲染期由 `late-ready.js` 兜底重渲染。未出上线包、未部署。
- 状态：生效。

## 2026-12-21 · 收件箱状态机与淘汰规则落位（U-98 / P1-2，M5D154 同版追加）

- 决策：收件箱目录统一 5 态——`待验收`（含原待主线验收、待主线裁决、待主线评估、待人工复核、待主线验收并库）、`待并入`、`已接入`（含原已完成）、`证据保留`（含原过程证据、活跃数据、活跃证据）、`已归档`；旧 `status` 原值写入 `status_raw` 不丢。期限与级别：待验收 >14 天 WARN、>30 天严重超期须裁决；待并入 >7 天 WARN；已接入零引用 >14 天列归档候选；证据保留零引用 >30 天评估归档；>20MB WARN；活跃引用一律不得判删。留证顺序：改状态 → `吸收台账.md` 记一行 → 写 `archived_at/archived_to` → 再移动进 `归档/`，归档优于删除。引用数只取 `盘点/数据体检.json`，不另扫活跃文档（判据只写一处）。
- 原因：收件箱「有进无出、缺状态与期限」；旧 status 自由文本 13 种写法、5 个目录无状态、1 个被误写成整段说明；清理无统一留证。
- 影响：新建 `学业工作台/收件箱/状态机与淘汰规则.md`、`应用/scripts/inbox-check.mjs`、`盘点/收件箱状态.json`；改 `收件箱/README.md` 接入规则、54 个目录中 46 个 `manifest.json`（`status`/`status_raw`/`manifest_updated`）、`config/skills.json`（加 `inbox.check`）、`config/workflows.json`（加 `inbox-check` 工作流，`data-health` 增该步）、`盘点/信息处理现状基线-20261221.md`、`工作台账/未完成.md`、`更新日志.md`、`现在.md`、`工程现状.md`。`--apply` 幂等；未动任何目录内容，未出上线包、未部署。
- 状态：生效。

## 2026-12-21 · 实验卡与实验目录名称/入口区分（U-98 / P1-4，M5D155 同版追加，U-98 收口）

- 决策：实验内容在 UI 分两层不同名——学科页实验分段叫「实验卡（必修一）」（43 张教材必做实验卡：器材/步骤/现象/结论/易错），`#labkit` 与工具箱叫「实验目录与交互台」（百余条实验目录 + 物理/化学/生物交互演示台）；学科页卡片段头加一行说明与站内入口 `<a href="#labkit">`；路由 `#labkit`、数据源（`data/labs.js` 派生自 `zones/lab/experiments-data.js`）不改。
- 原因：两层名字相近（「实验卡」vs「实验室与模型」）但层级不同，面板与入口易混；P1-4 遗留「UI 名称/路由区分」。
- 影响：`应用/src/{app.js,modules/labkit.js,modules/toolbox.js,modules/subject.js,tri-rail.js,func-catalog.js,modules.index.js,assistant.js}`、`contracts/module-contract.json`、`scripts/check-render.mjs`、`docs/能力清单.md` 与 `config/capabilities.json`（重建）；`盘点/信息处理现状基线-20261221.md`、`工作台账/未完成.md`（U-98 改 `[已关]`）、`更新日志.md`、`现在.md`、`工程现状.md`。`check-all` 22 项 FAIL 0。未出上线包、未部署。
- 状态：生效；U-98 收口（剩余仅收件箱超期目录逐条裁决，属运营）。
## 2026-12-21 · 护眼模式与双基底特色平衡（M5D156）

- 决策：护眼模式只压眩光（亮面封顶、降低噪点/网格与边缘亮度、加厚薄纱），不得以中性灰纱抹平基底主色与辨识度；薄纱与边缘暗角按基底同温取色（轨道控制冷钢青、苏维埃波暖纸金）。轨道控制三档保住冷钢金属分层、深色机架、青蓝导光与倒角/网格；苏维埃波三档保住暖纸、红墨、旧金、硬黑结构与纸纤维。三档语义仍为标准/柔和（默认）/深柔；辅助文字由运行时钳制 ≥4.5:1。
- 原因：用户指出护眼档位不能破坏基底本身特色，应尽可能发扬特色并找平衡；M5D155 的中性灰纱虽降亮度，但把轨道控制昼间洗灰、把苏维埃波暖纸/旧金压旧。
- 影响：`学业工作台/应用/{styles/m5d114.css,config/settings.js}`、版本与状态文档。未出上线包、未部署。
- 状态：生效。
## 2026-12-21 · 护眼改为多法组合、薄纱降量（M5D157，修订 M5D156）

- 决策：禁止用整屏重薄纱当主要护眼手段（会发灰发雾却不减疲劳）。护眼采用组合手段：①亮面封顶降白 ②中心阅读区 52% 透明、只在四周径向收光 ③压低网格/倒角高光/霓虹/文字峰值降噪 ④夜间深底控白与轻量暗纱 ⑤运行时文字对比钳制 ≥4.5:1。昼间薄纱 alpha 压到 0.05–0.11，夜间 0.08–0.22，只保留基底同温色调（轨道冷钢青、苏维埃暖纸金）。
- 原因：用户指出柔光开太大却没有起到护眼效果，要求降低柔光并改用多种方式配合护眼。
- 影响：`学业工作台/应用/{styles/m5d114.css,config/settings.js}`、版本与状态文档。未出上线包、未部署。
- 状态：生效。
## 2026-12-21 · 考试分栏按人教A版必修一范围闸门收口（M5D158，U-90 第一批）

- 决策：理科（数学/物理/化学/生物）「考试」分栏只列必修一范围资料；范围分类以 `contracts/curriculum-policy.json` 的 `examScope` 为单一源，四科 × 知识表/考点辨析/答题格式 逐条归 `in`（必修一）/`boundary`（边界待核，单列折叠组且不计入必修一）/`out`（非必修一，不渲染、仅在说明报隔离数）；语文、英语不入闸门。`料/` 原表与 `content/exam/*.json` 保持全量不改，只在生成层与校验层收口。
- 原因：U-90 审计（《内容理科线-A版与资源质量》）指出考试分栏整表展示 396 条考点辨析、25 张理科知识表、16 条理科答题格式，越界与边界资料混在主列表，页面只写一句「含必修一与后续册次」；P0-2/3/4 要求越界不接、边界挂待核、非必修一隔离。
- 影响：`学业工作台/应用/{contracts/curriculum-policy.json,scripts/build-subview.mjs,scripts/check-policy.mjs,scripts/check-render.mjs,data/subview/exam-{SX,WL,HX,SW}.js}`、版本与状态文档。未出上线包、未部署。
- 状态：生效；U-90 转 [半]，余项为数学卡片越界归档（P0-1）、考点→板块/卡映射（P1-5）、边界逐条复核与 `料/` 源表口径修订。

## 2026-12-21 · 借鉴设备级护眼组合补强（M5D159）

- 决策：护眼继续不用整屏灰雾，改用设备级组合：①白点封顶（亮面/纸面/输入面/红旗金饰按档压亮，但保留红金黑与冷钢青蓝辨识度）②护眼态去毛玻璃减透明、浮层实底并跟随系统 `prefers-reduced-transparency` ③中心清晰四周径向收光 ④压低网格/高光/霓虹峰值 ⑤夜间深底控白 ⑥运行时文字对比度钳制 ≥4.5:1。
- 原因：对照 Apple 降低白点/减少透明度、Windows 夜灯、Android 护眼/极暗、f.lux、电子墨水屏与 DC/PWM 调光原理后，发现苏维埃波纸张底/输入面/红旗金饰与轨道控制输入面、浮层毛玻璃是漏口。
- 影响：`学业工作台/应用/{styles/m5d114.css,config/settings.js}`、版本与状态文档。未出上线包、未部署。
- 状态：生效。

## 2026-12-21 · 去磨砂：轨道控制硬边顶替细纹，苏维埃波留极淡海报纸感（M5D160）

- 决策：基底纹理只服务各自主题，不得让整屏发糊。轨道控制禁止面板/英雄区/知识页的 4px 级细密横纹与点阵，结构线只用大尺度网格、槽轨、刻度与硬边倒角；苏维埃波面板与英雄区去掉点阵与扫描线，改平涂红金黑海报，只在 `.page` 底纸保留极淡纸纤维、氧化晕与稀疏微点。
- 原因：用户指出轨道控制的磨砂感太突兀、不符合其机加工未来主题；苏维埃波可保留一点点复古海报纸感，但磨砂颗粒同样要削减。
- 影响：`学业工作台/应用/styles/m5d114.css`、版本与状态文档。未出上线包、未部署。
- 状态：生效；8 路由 × 双基底细颗粒底纹机检 0 命中，12 组总览实拍 0 报错。

## 2026-12-21 · 考点辨析考点组挂对应知识板块（M5D161）

- 决策：必修一考点组→知识板块映射只写 `应用/contracts/curriculum-policy.json` 的 `examScope.contrastBoards` 一处；只给 in 组挂，按本考点一侧来源章节与板块卡主题定板，主板块在前，每组 1–2 个；考试分栏考点辨析表末列显示「板块标题」（不显示内部编号），边界待核与非必修一不挂（「—」）。卡级 examCode 留后续批次。
- 原因：U-90 P1-5 考点编码→板块/卡映射此前为空，看考点辨析时无法回到对应板块补卡。
- 影响：`学业工作台/应用/{contracts/curriculum-policy.json,scripts/build-subview.mjs,scripts/check-policy.mjs,scripts/check-render.mjs,data/subview/exam-{SX,WL,HX,SW}.js}`、版本与状态文档。未出上线包、未部署。
- 状态：生效；check-policy FAIL 0（板块映射13组）、check-render PASS 36 条路径、build-all 幂等 PASS、check-all 22 项 FAIL 0。

## 2026-12-22 · 人教B版定位：方法补充＋教材习题来源（M5D162）

- 决策：人教B版不再降为「仅作方法补充、base/bpath 注释掉」。B版教材习题可收进真实题库，但必须单独成源 `textbook-b` 并逐题标注来源：`edition=人教B版`、`sourceTitle` 含「人教B版」、`sourceRef` 写明册/章/节/题号、`ocr:true`（电子书 OCR 摘录，符号/公式/图形以原书为准）。首批收人教B版必修第一册（全）、必修第二册第四章、必修第三册第七章与 8.2 三角恒等变换共 740 题。
- 边界：B版只作方法补充与习题来源；数学教材目录、节归属、考点范围与必修一范围判定仍一律以人教A版为准，B版章序不得替换A版目录；`math.bExercisePolicy`、`quiz/manifest.json` 的 `textbookEditionRule` 与 `validate-content`/`check-policy`/`check-render` 共同守住该边界。
- 原因：用户指示「B 版也不是没有用，B 版里面那些习题也可以拿过来用，收集习题库的时候就标下这个题来自 B 版教材」。
- 影响：`学业工作台/应用/{contracts/curriculum-policy.json,scripts/check-policy.mjs,scripts/check-render.mjs,src/modules/practice.js}`、`学业工作台/content/{scripts/extract-quiz.mjs,scripts/validate-content.mjs,quiz/manifest.json,quiz/banks/textbook-b-SX.json}`、`学业工作台/应用/data/quiz*`、版本与状态文档。未出上线包、未部署。
- 状态：生效；check-policy FAIL 0（人教B版习题740题）、validate-content errors 0、check-render PASS 36 条路径、build-all 幂等 PASS、check-all 22 项 FAIL 0。

## 2026-12-22 · 数学卡片按必修一主题另册归档（M5D163 · U-90 P0-1）

- 决策：按人教A版必修第一册主题，数学 SX 卡片分 in/out 两类，逐卡清单只写 `应用/contracts/curriculum-policy.json` 的 `examScope.cards.SX`（in 200 / out 261）；out 卡从 SX 活动板块移入 `content/knowledge/out-of-scope/SX.json` 另册（保留原卡、来源与 archivedFrom，不删卡），不进入活动板块、`card-index`、按册索引、学习推进与范围判定；6 张三角恒等变换卡（SX-GN-084、SX-C-1262~1266）核定留活动，SX-GN-087 入另册；卡片 base/bpath 中的「数学B版…」只作来源定位，B版为方法补充＋教材习题来源，不参与目录与范围判定。
- 边界：本次只归档 SX 卡片；考试分栏仍由 M5D158/M5D161 的 examScope 管；`料/`、`数据收集/`、`归档/` 未动；专题对另册卡的历史引用保留（check-topics 允许解析），但卡片不在活动目录。
- 原因：U-90 范围收口第三批（P0-1）；越界卡污染必修一活动板块与按册视图，必须移出活动目录并保留可追溯。
- 影响：`学业工作台/应用/{contracts/curriculum-policy.json,scripts/check-policy.mjs,scripts/check-topics.mjs,data/taxonomy/SX.js,data/taxonomy/index.json,data/taxonomy/index.js}`、`学业工作台/content/{scripts/archive-cards.mjs,scripts/validate-content.mjs,knowledge/boards/SX-*.json,knowledge/out-of-scope/SX.json,knowledge/card-index.json,manifest.json,indexes/board-index.json}`、生成物与状态文档。未出上线包、未部署。
- 状态：生效；validate-content errors 0、check-policy FAIL 0（数学卡片活动200/另册261）、check-topics FAIL 0、build-all 幂等 PASS、check-all 22 项 FAIL 0。

## 2026-12-22 · 状态入口只留摘要，版本同源扩到六入口；另册引用收口（M5D164）

- 决策：状态入口文档只保留现行摘要——`现在.md` 只留最近两条「刚做完」，`工程现状.md` 版本史只留最近两级，更早历史统一指向 `更新日志.md`／`决策台账.md`，避免上下文膨胀与口径漂移；`check-modules` 代码优先闸门校验的版本入口从 4 份扩到 6 份（新增 `本地AGENTS/上下文入口.md`、`本地AGENTS/重启包.md`，并校验重启包压缩 JSON `ver` 等于 `VERSION`）。
- 决策：活动目录之外的卡片引用一律兜底——`topic.js` 不渲染活动卡目录中不存在的卡片按钮；`check-topics` 区分活动卡与另册卡并汇总另册引用条数（不阻断但可见）；`models.json` 的 `concepts` 不得引用另册卡或悬空 id（`validate-content` 机检）；`repair-cards.mjs` 跳过已在另册的修复项并只在字段实际变化时写入。专题本体不因引用失效被删除或改写，`SX-T-SJ`／`SX-T-XL` 的范围裁定留用户。
- 决策：Skill 口径修正走 `apply-skill-change.mjs` 受控补丁，不改 `workspace-upkeep` 其余规则；两条单替换分别记录在 `Skill变更.jsonl`，可用 `--rollback` 回滚。
- 边界：本轮不改卡片正文/题库/教材口径/`examScope` 判据；不对 `SX-T-SJ`／`SX-T-XL` 专题本体归档或改写；不动并行线未提交改动；不出上线包、不部署、不动手机版；`数据收集/`、`归档/` 只读。
- 影响：`应用/src/modules/topic.js`、`应用/scripts/{check-modules.mjs,check-topics.mjs}`、`content/scripts/{validate-content.mjs,repair-cards.mjs}`、`content/knowledge/models.json`、`应用/docs/{资源与内容架构.md,八项原则执行清单.md,反馈与提案.md}`、`本地AGENTS/{上下文入口.md,重启包.md,工程现状.md,现在.md,接手卡.json,决策台账.md}`、`学业工作台/规划/{治理索引.md,进化批次-20261222.md}`、`学业工作台/更新日志.md`、`README.md`、`未完成.md`、`本地AGENTS/.skills/workspace-upkeep/SKILL.md`、`工作台账/进化扫描.json` 与 `Skill变更.jsonl`。未出上线包、未部署。
- 状态：生效；validate-content errors 0、check-policy FAIL 0、check-topics FAIL 0（另册引用 283 条）、check-modules 八项原则 PASS、build-all 幂等 PASS、check-all 22 项 FAIL 0、合宪自检全过。

## 2026-12-22 · 范围与主线口径校准：全高中涉猎、必修一优先、桌面应用不设网站式字节硬上限（M5D165）

- 决策：长期范围是高中六科全学段（必修、选择性必修、选修）都要涉猎并逐步覆盖，不把产品永久限定在必修一；当前阶段先集中把必修一／必修上深化完善，沉淀可复用 Skill 与工作流，用真实数据反馈迭代自进化，再按批次拓展必修二、必修三、必修四、选择性必修与选修。已有非必修一内容（含另册与局部设置）保留、后续逐步完善，不删已有积累。
- 决策：阶段范围判定（`examScope`／另册）仍以当前主攻册为闸门；另册是阶段归档，不是永久剔除，后续按册拓展时按批次回迁或改写。主线职责聚焦架构、面板、显示、数据与料调动、产品应用化（桌面应用体验）；内容生产、做题与学习闭环仍归相应线，不代做。
- 决策：桌面应用不沿用网站式字节硬上限。原 `contracts/payload-budget.json` 由 `contracts/performance-observation.json` 单一源取代；`check-payload` 与 `check-budget` 的体积、解析耗时、考试分片大小阈值只作性能观察，超出报 WARN 不阻断。结构闸门仍硬性保留：入口脚本与受观察文件存在、真实题库不内联、题库清单与按需分片完整、无过期题库生成物、考试分片六科齐全。
- 决策：学科子视图入口的模型数不再写死（原「80 模型」），改由 `COUNT.models` 派生；教材入口无计数时显示「教材原文」而非「并入板块」；`check-numbers` 增「数字＋模型」文案防写死检查。
- 原因：用户 2026-12-22 明确「整个高中都有涉猎，不是只做必修一」「先深化必修一、沉淀 Skill/工作流、数据反馈自进化后再拓展」「主线主要完善架构和面板显示、把全部数据和料调动好、做成应用而不是局限于网站」「应用不应有网站式的大小限制」。
- 边界：本轮只校准口径、把尺寸阈值降为观察并修复学科入口显示；不撤回 M5D163 数学另册、不擅自扩铺非必修一内容、不改题库与教材范围判据；不动并行线；不出上线包、不部署、不动手机版；`数据收集/`、`归档/` 只读。
- 影响：`AGENTS.md`、`本地AGENTS/{AGENTS.md,主线与支线.md,决策台账.md,工程现状.md,上下文入口.md,重启包.md,接手卡.json,现在.md}`、`学业工作台/规划/治理索引.md`、`学业工作台/应用/{contracts/performance-observation.json,scripts/check-payload.mjs,scripts/check-budget.mjs,scripts/check-numbers.mjs,contracts/gate-catalog.json,src/app.js,docs/资源与内容架构.md,docs/系统工程总纲.md,docs/八项原则执行清单.md,docs/V4总体设计.md}`、版本与状态文档。
- 状态：生效；check-payload FAIL 0、check-budget PASS、check-numbers PASS、validate-content errors 0、build-all 幂等 PASS、check-all 22 项 FAIL 0。

## 2026-12-22 · 版本号升级与版本推进规则（M5D168）

- 决策：产品语义版本由 `5.0.0-M5D167` 升为 `5.1.0-M5D168`（显示 `v5.1.0`），结束 M5 系列自 M5D107 落地后只推进 `-M` 后缀、语义版本长期停在 `5.0.0` 的历史。`VERSION` 唯一源，`config/workbench.json`、`index.html`、`status.json`、`product-manifest.json`、`workbench.js`、`capabilities.json`、`engineering.js` 与状态入口文档同源同步。
- 决策：版本号统一为「主.次.修订-M里程碑」；里程碑改版必须同步推进语义版本，不能只换里程碑后缀；主版本随架构代际，次版本随功能批次／里程碑，修订号随同批次修正。`check-modules.mjs` 工程化项增 `VERSION` 格式校验；`接管协议` 写入推进规则。
- 原因：用户 2026-12-22 指出「版本号一直没动，怎么还是 5.0.0，两个零不升级下吗」；版本号应反映实际迭代，不能只靠里程碑后缀区分批次。
- 边界：本轮只升语义版本、补规则与格式机检，不改功能逻辑、不重切内容；不动并行线与用户资料；不出上线包、不部署、不动手机版；`数据收集/`、`归档/`、`料/` 只读。
- 影响：`学业工作台/应用/{VERSION,config/workbench.json,scripts/check-modules.mjs}`、`README.md`、`本地AGENTS/{现在,工程现状,上下文入口,重启包,接手卡.json,接管协议,决策台账}.md`、`学业工作台/规划/治理索引.md`、`学业工作台/更新日志.md` 与构建生成物。
- 状态：生效；check-modules 八项原则 PASS、build-all 幂等 PASS、check-all 22 项 FAIL 0、合宪自检全过。

## 2026-12-22 · 一源多站落地（M5D169）

- 决策：把「主网站＋分网站」落实为「一源多站」——`应用/contracts/sites.json` 是总站与子站的拓扑单一源；`build-web.ps1` 由同一套源码与同一 `VERSION` 生成总站 `/` 与 `workbench/`、`lab/`、`tools/` 三个子站；每个子站带独立 `index.html`、`VERSION`、`site.json`，可整体部署也可把子站目录单独上传到独立子域名。
- 决策：总站负责导航、版本与站点清单；工作台保留 PWA/SW（作用域仅 `/workbench/`）；实验室由 `zones/lab` 生成独立入口，可只把 `/lab/` 链接发给老师；旧根路径过渡页与总站 hash 转交工作台；后续新增 `kind=static` 子站只改 `sites.json`，构建器通用回退自动生成目录与回归入口。
- 原因：用户 2026-12-22 要求把一源多站概念落实到位，交 TRAE 部署运营站点并给线上部署包，且要求概念后续能持续推行。
- 边界：本轮按用户明确要求生成线上部署包，不自动执行线上部署；同域路径不是权限隔离，真正隔离需独立子域名/平台访问控制；不动并行线与用户资料；`数据收集/`、`归档/` 只读。
- 影响：`学业工作台/应用/{contracts/sites.json,portal/index.html,scripts/build-web.ps1,scripts/check-engineering-contract.py,docs/一源多站.md,docs/INDEX.md,docs/目录总账.md,README.md,VERSION,config/workbench.json}`、`本地AGENTS/{现在,工程现状,上下文入口,重启包,接手卡.json,接管协议,决策台账}.md`、`学业工作台/规划/治理索引.md`、`学业工作台/更新日志.md`、根 `README.md` 与版本生成物、上线包输出（`网页版/`、`发布/` 不入库）。
- 状态：生效；构建与验收以本轮末次 `build-all` / `check-all` / 发布门禁输出为准。


## 2026-12-22 · 一源多站线上验收收尾（M5D170）

- 决策：根目录 `sw.js` 作为旧根作用域 PWA 的一次性注销垫片——旧设备更新探测 `/sw.js` 时注销旧 Service Worker、清理含非 `/workbench/` 条目的 `szt-shell-*` 与根 `szt-meta` 键，保留 `/workbench/` 缓存并刷新同源窗口；保留一至两个版本后删除，工作台 `workbench/sw.js` 保持不变。
- 决策：`build-web.ps1` 增 `-PortalUrl` 与 `-PortalLabel`，构建时可配置各子站「返回总站」链接与文案并写入 `site.json` 的 `portalBack`；默认仍为 `../index.html` 与原文案，独立部署实验室时传实际总站地址。
- 决策：旧地址过渡页统一加 `<link rel="canonical">` 指向 `/workbench/index.html` 对应视图并至少保留一学期；总站页脚显示版本与同次构建 `builtAt`（与 `sites.json` 同源）；巧传成范入口按工具类拆分登记 U-99 待后续批次，不在本轮仓促改造。
- 原因：用户完成 `5.2.0-M5D169` 线上验证（新验证集全部 200）并提出 5 条意见：旧根 PWA 迁移缺口、`tools/index.html` 226 KB 单文件、实验室独立部署返回链接、过渡页 canonical、总站页脚显示版本与构建时间。
- 边界：本轮只刷新本地 `网页版/` 做契约/卫生校验，不生成上线包、不交付包、不自动部署；不动并行线与用户资料；`数据收集/`、`归档/` 只读。
- 影响：`学业工作台/应用/{portal/index.html,portal/sw.js,scripts/build-web.ps1,scripts/check-engineering-contract.py,README.md,docs/一源多站.md,VERSION,config/workbench.json}`、`README.md`、`本地AGENTS/{现在,工程现状,上下文入口,重启包,接手卡.json,接管协议,决策台账}.md`、`学业工作台/规划/治理索引.md`、`学业工作台/更新日志.md`、`学业工作台/工作台账/未完成.md`、版本生成物与 `网页版/`（不入库）。
- 状态：生效；验证以本轮末次构建、闸门与回执输出为准。

## 2026-12-23 · 统一连接层

- 决策：任意对象到工具 / 功能 / 面板的连接统一收口到 `应用/src/connect.js`（`WB.connect`），顶部「连接」/`Alt+L` 与侧栏「功能」/`Alt+F` 共享同一面板；各模块通过 `WB.connect.register(id, provider, opts)` 注册出链，不再在页面里复制静态目录，也不跨源直调父页函数。
- 决策：上下文连接一律从现有单一源派生（`WB.modules.index`、`DATA.tools`、`SUBJECT_CODE`、`DATA.boards/cards`、`WB_LABS`、`WB_TOPIC_TOOLS`）；`WB_LABS.bySection` 由 `sync-labs.mjs` 合并 `section-labs.json` 生成，不手写映射。
- 原因：用户要求按模块化、统一性、体系化实现「任何地方只要有需要就可以连接任意其他工具 / 功能 / 面板」，并在解行相应学习时随时连接实验室；同时要求复核上一轮改动是否真有用、不要临时补丁。
- 边界：不改实验室运行源码、不改图像模型 / 网页版 / 只读基座 / 生活线；不新增 localStorage 键；新文件 ≤800 行、运行时代码不写注释、新 CSS 只用令牌；未出包、未部署、未推 GitHub。
- 影响：`学业工作台/应用/{src/connect.js,src/func-catalog.js,src/device-input.js,scripts/sync-labs.mjs,scripts/check-connect.mjs,scripts/check-all.ps1,data/labs.js,index.html,styles/increments.css,contracts/module-ownership.json,docs/对象连接总表.md}`、`本地AGENTS/{现在,决策台账,.skills/workbench-bridge/SKILL.md}`、`学业工作台/更新日志.md`、实验室开源包 `docs/跨工作台对接与接手指针.md`。
- 状态：生效；`check-connect`、`check-modules`、`check-actions`、`check-payload`、`check-budget`、`sync-labs --check` 与真实 Edge 上下文连接验证通过。

## 2026-12-23 · 实验室双向互通与实验速查

- 决策：工作台 `#labkit` 的实验速查只读 `WB_LABS.catalog`（由 `sync-labs.mjs` 从 `experiments-data.js` + `lab-manifest.js` 派生），不在模块里手写 103 / 69 等动态数量；点结果在当前嵌入区打开对应演示并保留「回到总台」。
- 决策：实验室嵌入工作台时通过唯一跨源桥发送 `{type:'wb-connect', subject}`，由 `tool-bridge.js` 校验来源后调用 `WB.connect.open({hash})` 打开统一连接面板；实验室不感知工作台路由，不直调父页函数。
- 决策：`build-manifest.mjs` 从实验卡 `visual` 派生教材模式计数，演示总台与命令面板不再保留「100 个」旧文案；实验室版本仍为 3.3.0，本轮为互通补丁不触发内容版本升级。
- 原因：用户要求继续实验室升级并方便与其他工作台交接；同时清理硬编码与临时补丁，保持动态数量由单一源派生。
- 边界：不改图像模型 / 网页版 / 只读基座 / 生活线；不新增 localStorage 键；不改版本号；未出包、未部署、未推 GitHub。
- 影响：`学业工作台/应用/{src/modules/labkit.js,src/modules/tool-bridge.js,src/connect.js,scripts/sync-labs.mjs,scripts/check-connect.mjs,data/labs.js,styles/increments.css,index.html}`、`实验室原型/{lab-palette.js,lab-v2.js,演示总台.html}`、`实验室开源包/scripts/build-manifest.mjs`、`本地AGENTS/现在.md`、`本地AGENTS/决策台账.md`、`更新日志.md`、连接总表与 bridge Skill。
- 状态：生效；`lab-workflow` 构建、源码 / dist 回归、主线同步与严格校验通过；`check-connect` / `check-bridges` / `sync-labs --check` 与真实 Edge 验证通过。


## 2026-12-23 · 全真实验室三区自由实验台

- 决策：新增独立页面 `全真实验室.html` 作为三区自由实验台，化学 / 生物 / 物理各自保留台面状态；自由添加并拖动器材，化学加样反应与安全拦截、生物制片镜检与接种培养、物理配置缺件检查与参数读数，统一复用现有基底、主题、命令面板与记录本。
- 决策：全真实验室定位为教学仿真，不宣称逐设备 1:1 或科研级复刻；反应、pH / 温度、镜检视野与培养结果均明确标注为模拟，含乙醇体系明火加热直接拦截。
- 决策：按模块化接入契约、`plugin.json` 的页面 / 深链 / 能力 / `labFull`、`lab-v2` 模块表、命令面板、总台八入口与工作台 `#labkit` 快捷按钮及搜索；实验室内 `#chem` / `#bio` / `#phy` 通过既有 `wb-connect` 桥回传 `HX` / `SW` / `WL`，不在工作台另写实现。
- 原因：用户要求搭建接近大学 / 研究所真实工作流的「全真实验室」，能自由选试剂与设备，专业严谨真实，并能与工作台其他功能面板方便对接。
- 边界：不改图像模型 / 网页版 / 只读基座 / 生活线；不复制第三方代码与素材；不新增 localStorage 键；新文件 ≤800 行、运行时代码零注释、新 CSS 零裸 hex；未出包、未部署、未推 GitHub。
- 影响：`实验室原型/{全真实验室.html,full-lab-data.js,full-lab.js,full-lab.css,lab-v2.js,lab-palette.js,演示总台.html}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,docs/全真实验室-v1.md}`、`应用/{src/modules/labkit.js,docs/对象连接总表.md}`、`本地AGENTS/现在.md`、`学业工作台/更新日志.md`。
- 状态：生效；`check-full-lab` 16/16、`test-v3300` 源码 / dist 各 121/121、`verify --strict-mainline` 24/24 主线漂移 0、V3 审计与闸门、`run-workflow --validate`、真实 Edge `check-labkit-browser` 通过。

## 2026-12-23 · 全真实验室 v2 · 专业分区与工作流模拟

- 决策：按用户要求先研读交付的 `全真实验室参考包-20261223.zip`（73 份高校公开资料，覆盖 12 所高校），并补充 PhET / ChemCollective / ChemVLab+ / Labster / Beyond Labz / eLabFTW / SENAITE / CircuitJS / Mol* / NIH DRM / Brown 等外部参考；只吸收交互范式与设计规范，不复制代码、图片、文本。
- 决策：v2 采用「2.5D 场景 + 分区切换 + 信息层级」而非重型 3D；三科各 5 个功能区，增加 PPE 穿戴、危废分类、通风橱 / 无菌区 / 仪器台 / 分区约束、每科 3 个可判定引导任务；定位仍为教学仿真，不宣称逐设备 1:1 或科研级复刻。
- 决策：数据升为 `workbench/full-lab/v2`、版本 `2.0.0`；引擎拆为 `full-lab-icons.js` / `full-lab-chem.js` / `full-lab-bio.js` / `full-lab-phy.js` / `full-lab.js`，`full-lab.js` 795 行；契约新增 4 条 support 登记，`plugin.json.labFull` 增 `version/modules/design`。
- 原因：用户要求搭建像专业高校 / 研究所一样的全真实验场景，自由选试剂设备、专业严谨真实，同时保持与工作台其他面板互通；v1 只有自由台面，缺少分区、PPE、危废与任务闭环。
- 边界：不改图像模型、网页版、只读基座、生活线；不新增 localStorage 键；运行时代码零注释、新文件 ≤800 行、新 CSS 零裸 hex；未出包、未部署、未推 GitHub。
- 影响：`实验室原型/{full-lab-data.js,full-lab-icons.js,full-lab-chem.js,full-lab-bio.js,full-lab-phy.js,full-lab.js,full-lab.css,全真实验室.html}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,scripts/test-v3300.mjs,docs/全真实验室-v2.md}`、`本地AGENTS/现在.md`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/2026-12-23-全真实验室v2专业分区实验台.md`。
- 状态：生效；`check-full-lab` 源码 33/33、dist 33/33；`test-v3300` 源码 / dist PASS；`lab-workflow build` dist 92 文件；`sync --force` 主线 93 文件、`verify --strict-mainline` 24/24 漂移 0；`lab-v3-audit` / `lab-v3-gate` / `run-workflow --validate`（skills 41 / workflows 17）、`check-bridges` 22/0、`check-connect`、`check-modules` 8/8、`sync-labs --check`、真实 Edge `check-labkit-browser` 均 PASS。

## 2026-12-23 · 全真实验室第一人称漫游（2.5D 光线投射）

- 决策：按用户「像玩游戏一样第一视角使用仪器、在实验室里走动」要求，新增独立 `FullLabFP` 1.0.0 模块，采用零依赖 Canvas 2D 光线投射（2.5D raycaster），不引入外部引擎、不联网、不复制第三方代码与素材；每科一间 15×11 封闭房间，共 19 个站点，桌面 WASD/鼠标/E 键与触屏摇杆/操作按钮双套输入，面板复用 v2 数据与 PPE/危废/任务规则，状态与 `window.FullLab` 同步（新增 `togglePpe`），完成记录进 `LabNotebook`。
- 决策：按模块化拆为 `full-lab-fp-data.js` / `-art.js` / `-sprites.js` / `-views.js` / `-stations.js` / `-fp.js` 与 `full-lab-fp.css`；主引擎 456 行、CSS 161 行，全部 ≤800 行、运行代码零注释、CSS 零裸 hex；学科/分区/PPE/探索计数从 `full-lab-data.js` 派生，不写死；契约新增 5 条 support 登记，`plugin.json.labFull.firstPerson` 记录入口/数据/样式/验收 `check-full-lab-fp.mjs` 与引擎标识。
- 原因：v2 为 2.5D 分区台面，用户希望进一步接近游戏化第一视角走动与使用仪器；2.5D 在离线、iframe、低算力设备与现有测试链上可稳定落地，先交付可走动、可转向、可交互、可验证的完整闭环，再按用户后续数据升级真实感。
- 边界：不改图像模型、网页版、只读基座、生活线；不新增 localStorage 键、不改连接协议（仍走既有 `wb-connect`）；不新增数据写死；未出包、未部署、未推 GitHub；定位教学仿真，不宣称照片级 1:1。
- 影响：`实验室原型/{full-lab-fp-data.js,full-lab-fp-art.js,full-lab-fp-sprites.js,full-lab-fp-views.js,full-lab-fp-stations.js,full-lab-fp.js,full-lab-fp.css,full-lab.js,全真实验室.html}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,docs/全真实验室-第一人称.md}`、`应用/src/modules/labkit.js`、`应用/docs/对象连接总表.md`、`本地AGENTS/{现在.md,重启包-实验室.md}`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/2026-12-23-全真实验室第一人称漫游.md`、`E:\Projects\rea\check-full-lab-fp.mjs`。
- 状态：生效；`check-full-lab-fp` 22/22、`check-full-lab` 33/33（源码/dist）；`test-v3300` 源码/dist PASS；`lab-workflow build` dist 99 文件、`sync --force` 主线 100 文件（保留 `lab-sound.js`）、`verify --strict-mainline` 24/24 漂移 0；`lab-v3-audit`（103 卡 / 缺口 0 / 17 实验模块）、`lab-v3-gate`（23 候选）、`run-workflow --validate`（skills 41 / workflows 18）、`check-bridges` 22/0、`check-connect`、`check-modules` 8/8、`sync-labs --check` 与真实 Edge `check-labkit-browser`（含 updated 入口说明）均 PASS。

## 2026-12-23 · 高中优先范围与第一人称仪器规范判定（FullLabFP 1.1.0）

- 决策：按用户最新口径，当前阶段「高中学段够用第一、电脑端第一；移动端在电脑端完善后按需整改，未获部署指令前不处理移动端专项」。马维斯 v6 资料包已足够，通知其停止继续采集；整包归档到 `数据收集/全真实验室参考包/第一人称公开参考资料包-v6-20261223/`，只吸收与高中实验规范直接相关的 `06` 操作判定，不开发科研级标准、大学仪器全流程、真实 3D/实拍拼装与商业软件逆向。
- 决策：在 `full-lab-fp-stations.js` 增加三条高中操作规范判定——显微镜先低倍清晰后转高倍、高倍只用细准焦并重置合焦；pH 计校准后用蒸馏水冲洗吸干再测量；电子天平检查水平泡调平后调零去皮称量。复用既有面板与状态，不新增文件、CSS、依赖或注释；`FullLabFP` 升 1.1.0，包版本保持 3.3.0、全真实验室保持 2.0.0。
- 原因：高中教材与高考实验高频考查仪器操作顺序与易错点（低倍找像、高倍细准焦、电极冲洗吸干、天平调平），这些比科研级参数或写实 3D 更能提升高中学段可用性；同时避免继续扩张资料包造成维护负担。
- 边界：不改移动端专项、不改图像模型/网页版/只读基座/生活线；仍走既有 `wb-connect`，不新增 localStorage 键、不出包、不部署、不推 GitHub；资料只登记与筛选，不复制第三方代码或素材。
- 影响：`实验室原型/{full-lab-fp-data.js,full-lab-fp-stations.js}`、`实验室开源包/{plugin.json,README.md,docs/全真实验室-第一人称.md,docs/高中优先范围与资料取舍.md}`、`本地AGENTS/{现在.md,重启包-实验室.md,决策台账.md}`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/2026-12-23-高中优先与仪器规范判定.md`、`E:\Projects\rea\check-full-lab-fp.mjs`、`数据收集/全真实验室参考包/第一人称公开参考资料包-v6-20261223.zip`。
- 状态：生效；`check-full-lab-fp` 24/24、`check-full-lab` 33/33（dist）；`lab-workflow regress` PASS（`test-v3300.mjs` 源码 145,771 ms / dist 154,158 ms）；`build` dist 99 文件、`sync --force` 主线 100 文件（保留 `lab-sound.js`）、`verify --strict-mainline` 24/24 漂移 0；`lab-v3-audit`（103 卡 / 专属 103 / 缺口 0 / 实验模块 17）、`lab-v3-gate`（23 候选）、`run-workflow --validate`（skills 41 / workflows 18 / FAIL 0）、`check-bridges` 22/0、`check-connect`、`check-modules` 5/5、`sync-labs --check` 与真实 Edge `check-labkit-browser` 均 PASS。

## 2026-12-23 · 标准操作提示与真实物理规则自检（FullLabFP 1.2.0）

- 决策：按用户「遵循真实物理规则，并在实验过程中适当提示以提高成功率，按标准操作一定成功」要求，为第一人称 19 站点可交互面板统一加入「下一步提示」；标准顺序操作即可完成并记录，不设随机失败或隐藏门槛。化学/生物/物理规则写明理想化边界：力学忽略摩擦与空气阻力，电学为理想电表与理想电源，热学忽略量热器吸热/散热，光学与近代物理按高中公式计算。
- 决策：物理面板增加标准操作拦截——电学电压为 0 时禁用记录并提示升高电压；光电效应低于逸出功时提示降低波长或换逸出功更小的阴极；力学改参数后需重新释放小车；不把理想模型冒充真实测量。`FullLabFP` 升 1.2.0，包版本 3.3.0、全真实验室 2.0.0 不变。
- 决策：调整马维斯配合方式——停止资料扩包、3D、商业产品逆向与科研标准；保留一个小范围、可核对的高中核对任务（19 站点标准操作顺序、必拦截错误、成功判据、人教版/高考高频点），只交 1 份 Markdown 表格，不确定标「待查证」，不截图、不打包。提示词 253 字写入 `docs/高中优先范围与资料取舍.md`。
- 原因：用户要的是高中学段够用、电脑端可用的真实规则模拟；全程下一步提示和确定性成功条件比继续堆资料或追写实 3D 更能提高学生实验成功率；马维斯的数据应转化为教材口径核对，而不是继续扩包。
- 边界：不改移动端专项、图像模型、网页版、只读基座、生活线；不新增依赖/CSS/localStorage 键；不复制第三方代码与素材；不出包、不部署、不推 GitHub。
- 影响：`实验室原型/{full-lab-fp-data.js,full-lab-fp-stations.js}`、`实验室开源包/{plugin.json,README.md,docs/全真实验室-第一人称.md,docs/高中优先范围与资料取舍.md}`、`本地AGENTS/{现在.md,重启包-实验室.md,决策台账.md}`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/2026-12-23-标准操作提示与物理规则自检.md`、`E:\Projects\rea\check-full-lab-fp.mjs`。
- 状态：生效；`check-full-lab-fp` 26/26、`check-full-lab` 33/33（dist）；`lab-workflow regress` PASS（`test-v3300.mjs` 源码 148,703 ms / dist 150,688 ms）；`build` dist 99 文件、`sync --force` 主线 100 文件（保留 `lab-sound.js`）、`verify --strict-mainline` 24/24 漂移 0；`lab-v3-audit`（103 卡 / 专属 103 / 缺口 0 / 实验模块 17）、`lab-v3-gate`（23 候选）、`run-workflow --validate`（skills 41 / workflows 18 / FAIL 0）、`check-bridges` 22/0、`check-connect`、`check-modules` 5/5、`sync-labs --check` 与真实 Edge `check-labkit-browser` 均 PASS。

## 2026-12-23 · 真实规则与演示参数分层（FullLabFP 1.3.0 / 全真实验室 2.1.0）

- 决策：按用户「全真实验室遵循真实物理规则，但模型推演/虚拟演示要能自定义参数，例如 g=10 m/s²，并明确区分」要求，新增共享模块 `full-lab-physics.js`（`FullLabPhysics` 1.0.0，65 行、零注释）作为唯一参数源：公式、理想化边界与 hc=1240 eV·nm 属真实规则/模型常量；g 默认 9.80 m·s⁻²，可显式切换演示 10.00 或自定义 1–20（步长 0.01），可一键恢复真实默认。
- 决策：v2 与第一人称共享同一 g 取值。v2 在 `usesG` 配置（单摆、弹簧）中提供演示参数控件，计算时按 `T=2π√(L/g)`、`F=mg` 重算并在读数与 `g 取值` 指标标注；第一人称力学台提供预设与滑杆，按 `a=g·sinθ`、`v=√(2as)`、`Δt=d₀/v` 实时重算，改 g 后要求重新释放小车，记录本摘要写明 `g=10.00 m·s⁻²（演示参数）`。不新增 localStorage 键，状态按当前页面会话保存；未开放 hc 自定义。
- 原因：真实规则与演示参数混写会让仿真数值失去可信口径；单一模块既消除 `9.8` 与 `1240` 的散落硬编码，又保留教学演示把 g 简化为 10 的自由，且默认与记录都能一眼区分真实与演示。
- 边界：不改移动端专项、图像模型、网页版、只读基座、生活线；不新增依赖与第三方素材；不改连接协议；`full-lab.js` 保持 800 行、新增文件 65 行、运行时代码零注释、新 CSS 仅令牌；不出包、不部署、不推 GitHub。
- 影响：`实验室原型/{full-lab-physics.js,full-lab-data.js,full-lab-phy.js,full-lab.js,full-lab.css,full-lab-fp-data.js,full-lab-fp-stations.js,全真实验室.html}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,docs/全真实验室-第一人称.md,docs/全真实验室-v2.md}`、`本地AGENTS/{现在.md,重启包-实验室.md,决策台账.md}`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/2026-12-23-真实规则与演示参数分层.md`、`E:\Projects\rea\{check-full-lab-fp.mjs,check-full-lab.mjs,check-labkit-browser.mjs}`。
- 状态：生效；`check-full-lab-fp` 27/27、`check-full-lab` 34/34（dist）；`lab-workflow regress` PASS（`test-v3300.mjs` 源码 181,461 ms / dist 177,947 ms）；`build` dist 100 文件 3,365,355 B、`sync --force` 主线 101 文件（保留 `lab-sound.js`）、`verify --strict-mainline` 24/24 漂移 0；`lab-v3-audit`（103 卡 / 专属 103 / 缺口 0 / 实验模块 17）、`lab-v3-gate`（23 候选）、`run-workflow --validate`（skills 41 / workflows 18 / FAIL 0）、`check-bridges` 22/0、`check-connect`（29 绑定）、`check-modules` 5/5、`sync-labs --check` 与真实 Edge `check-labkit-browser`（等待 8s，`ok:true`）均 PASS。

## 2026-12-23 · 全真与虚拟演示参数分离（FullLabFP 1.4.0 / 全真实验室 2.2.0）

- 背景：用户澄清「分离」指**虚拟演示实验室**与**全真模拟实验室**两类实验室分离：全真更真实、严格按教材执行；需要自定义参数的教学推演放在虚拟演示侧。上一条「同一全真实验室同时支持演示 g」口径作废，本条取代。
- 决策：全真 v2 与第一人称固定教材常量（g=9.80 m·s⁻²、hc=1240 eV·nm），`full-lab-physics.js`（`FullLabPhysics` 2.0.0，9 行、零注释）只暴露 `constants/getG/fmtG/tag/getHc`；移除 v2 的 `usesG` / `demoHtml` / 绑定、第一人称的 `mech-g` 预设与 `data-fp-g` 滑杆、`setG/resetG`、CSS 参数字段与记录中的「演示参数」标注；力学台规则句、读数与记录本统一标注「教材取值」，不新增持久化键。
- 决策：虚拟演示实验室保留按教材的参数自定义能力（问题模型和教材核心实验台）；本轮核查 69 个教材核心实验台模式共 170 个控件（物理 15 模式/43 控件、化学 26/60、生物 28/67），无缺失控件、无默认值越界；目录 103 卡 / 103 专属入口 / 0 缺口。全真侧不再提供与演示侧重叠的参数改写入口。
- 原因：两类实验室职责不同，混在一起会让「全真」读数失去真实口径；固定常量由单一模块维护，虚拟演示的参数空间按教材范围单独保留，避免两处重复实现。
- 边界：不改移动端专项、图像模型、网页版、只读基座、生活线；不新增依赖与第三方素材；不改连接协议；`full-lab.js` 796 行、`full-lab-fp-stations.js` 407 行、运行时代码零注释、新 CSS 零裸 hex；主线 `课堂演示素材` 为并行线登记目录，只登记到契约 `mainlineExtras`，不移动不删除；不出包、不部署、不推 GitHub。
- 影响：`实验室原型/{full-lab-physics.js,full-lab-data.js,full-lab-phy.js,full-lab.js,full-lab.css,full-lab-fp-data.js,full-lab-fp-stations.js}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,docs/全真实验室-第一人称.md,docs/全真实验室-v2.md}`、`本地AGENTS/{现在.md,重启包-实验室.md,决策台账.md}`、`学业工作台/更新日志.md`、`总档案/02-锚点/会话回执/2026-12-23-全真与虚演示参数分离.md`、`E:\Projects\rea\{check-full-lab-fp.mjs,check-full-lab.mjs,audit-exam-params.mjs}` 与经验记录。
- 状态：生效；`check-full-lab` 34/34、`check-full-lab-fp` 27/27（dist）；`test-v3300` 源码 219,930 ms / dist 240,526 ms PASS（dist 首跑「分步演示.html」networkidle 30s 超时，原样重跑通过）；`build` dist 100 文件 3,360,251 B、`sync --force` 主线 102 文件（保留 `lab-sound.js` 与并行线 `课堂演示素材`）、`verify --strict-mainline` 24/24 漂移 0；`lab-v3-audit`（103/103/0/17）、`lab-v3-gate`（23 候选 PASS）、`run-workflow --validate`（skills 41 / workflows 18 / FAIL 0）、`check-bridges` 22/0、`check-connect` 29、`check-modules` 5/5、`sync-labs --check` 与真实 Edge `check-labkit-browser` `ok:true` 均 PASS。

## 2026-12-23 · 全真实验室工程联动与实验室 v3.3.6（全真实验室 2.3.0）

- 背景：用户要求继续细化全真实验室，把全真实验室与图像模型「二合一、有机结合」，并把工程展示出来；同时厘清「为什么不做网页版？网页不就是电脑端吗？」的口径。
- 决策：全真实验室保持 HTML/JS 网页形态并在电脑端学业工作台 `#labkit` 内嵌运行；「网页形态＝电脑端运行形态」，`学业工作台/网页版/` 仅是部署导出副本，两者不同概念。新增 `full-lab-bridge.js`（`FullLabBridge` 1.0.0，零注释）右侧「工程联动」卡，按当前操作上下文映射实验卡直达（`实验目录.html#exp-<id>`）与图像视图入口；图像模型通过 `window.top.postMessage({type:'wb-open-tool', id:'graph', view})` 请求工作台打开，工作台 `tool-bridge.js` 校验来源 iframe 后调用 `openTool('graph')`。不修改旧工具箱 `graph` 本体、不复制曲线代码、不另起第二套导航。
- 决策：`full-lab.js` 在 `renderAll()` 末尾派发 `fulllab:render` 事件供联动卡刷新；`full-lab-data.js` 升 2.3.0；`plugin.json` 升 3.3.6（新增 `full-lab-project-bridge`、`labFull` 2.3.0、modules 加 `full-lab-bridge.js`）；契约 support 登记该模块；`全景图.html` 计数更新为 43 板块 / 1670 卡 / 2072 题 / 656 术语 / 17 工具 / 103 实验卡并新增「03B 实验室总台」三栏，固定 1920px 宽度改为流式双断点以修 1440 溢出。
- 原因：全真实验室与图像模型各有所长，用「入口 + 上下文映射」即可形成闭环而无需合并代码；把网页运行形态与部署副本拆开，避免再出现「不做网页版」的误读；全景图需要可展示真实进度并在常见电脑分辨率可用。
- 边界：不改旧工具箱 `graph` 本体、不改 `网页版/` 部署副本、只读基座与生活线；不动移动端专项；不复制第三方代码与素材；不新增 localStorage 键；运行时代码零注释、新 CSS 零裸 hex；新文件约 170 行 ≤800；不出包、不部署、不推 GitHub。
- 影响：`实验室原型/{full-lab-bridge.js,full-lab.js,full-lab-data.js,full-lab.css,全真实验室.html}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,docs/全真实验室-v2.md,docs/全真实验室-第一人称.md,docs/教师使用说明.md,docs/跨工作台对接与接手指针.md}`、`学业工作台/应用/{src/modules/tool-bridge.js,全景图.html,zones/lab/*}`、`本地AGENTS/{现在.md,重启包-实验室.md,决策台账.md}`、`总档案/02-锚点/会话回执/2026-12-23-实验室v3.3.6全真工程联动.md`、`E:\Projects\rea\{check-full-lab.mjs,check-full-lab-fp.mjs,test-v3300.mjs,probe-lab-bridge.mjs,probe-panorama.mjs}`。
- 状态：生效；`check-full-lab` 38/38、`check-full-lab-fp` 27/27、`test-v3300` 源码/dist 各 135/135、`verify --strict-mainline` 25/25 漂移 0、`build` dist 102 文件 3,481,922 B、`sync --force` 主线 104 文件（保留 `lab-sound.js`、`课堂演示素材`）、V3 审计 3.3.6 / 103/103/0/69、gate PASS、`check-bridges` 22/0、`sync-labs --check` PASS、`check-connect` PASS；真实 Edge 工作台内嵌与图像模型联动、全景图 1440 无溢出无错误均 PASS。

## 2026-12-24 · 虚拟演示实时便签、画布直接操作与实验室 v3.3.7

- 决策：虚拟演示新增「实时便签 + 画布直接拖拽 + 思想方法」层，服务每节课 / 每个知识点顺手使用；全真实验室继续保持半独立与固定教材常量。新增 `lab-method-data.js`（22 条方法词条，`LabMethodData` 1.0.0）、`lab-live-notes.js` / `.css`（`LabLiveNotes` 1.0.0）、`lab-page-notes.js`（当前可见分区画布下方实时便签，不遮画布与器材热区）、`demo-interact.js` 与 `demo-scenes-interactive.js`（7 个场景画布拖拽与联动读数 / 曲线）；分步演示加右侧便签栏，`DemoPlayer.interact()/state()` 暴露参数；物理演示 `#equilibrium` 四模式画布手柄拖拽；模型演示 `#deflect/#efield` 标注等效重力。`plugin.json` 升 3.3.7，契约 support 新增 5 项，`test-v3300.mjs` 扩至 138 项（自增拖拽 / 便签 / 思想方法断言）。
- 原因：用户希望虚拟演示像随手可用的演示台，拖动即见数值与曲线变化，并能点看方法；便签必须悬浮在演示周边而不是遮挡画布（初版右上角浮层遮挡斜面打点计时器热区，改为画布下方流式卡片后回归通过）。全真实验室真实体验与虚拟演示参数自定义明确分离，避免把可调 g 等演示参数混入全真固定常量。
- 边界：不改全真实验室 v2.3.0 运行逻辑与数据；不改移动端专项；不改旧工具箱、图像模型本体、网页版部署副本、只读基座与生活线；不新增实验模式；运行时零注释、CSS 零裸 hex、新文件 ≤800 行；便签挂在当前可见分区并复用单一实例，避免重复挂载；未出包、未部署、未推 GitHub。
- 影响：`实验室原型/{lab-method-data.js,lab-live-notes.js,lab-live-notes.css,lab-page-notes.js,demo-interact.js,demo-scenes-interactive.js,demo-stage.js,demo-player.js,demo-player.css,分步演示.html,物理演示.html,化学演示.html,生物演示.html,模型演示.html,phy-equilibrium.js}`、`实验室开源包/{plugin.json,contracts/lab-modules.json,README.md,lab-manifest.js,docs/*}`、`学业工作台/应用/zones/lab/*`、`本地AGENTS/{现在.md,重启包-实验室.md,决策台账.md}`、`总档案/02-锚点/会话回执/2026-12-24-实验室v3.3.7实时便签与直接操作.md`、`E:\Projects\rea\{test-v3300.mjs,probe-live-notes.mjs}`。
- 状态：生效；`build` 3.3.7 / dist 108 文件 / missing refs none；`test-v3300` 源码 138/138、dist 138/138；`sync --force` 主线 110 文件；`verify` 25/25 主线漂移 0；V3 审计 3.3.7 / 103/103/0/69；真实 Edge `probe-live-notes.mjs` 验证 WL-07 拖 θ 25→36.87°、a 2.87→4.80 m·s⁻² 与 a–θ 曲线、WL-09 拖 g 10→12、HX-LAB-11 拖到 V=20.00 mL/pH 7.00、WL-06 拖 F₁、`#equilibrium` 拖 θ 20→66°、模型 `#deflect` 等效重力 chips 均通过，各页无横向溢出。

## 2026-12-26 · 主线三线制改革收口与工程清理（T-047～T-049）

- 背景：用户明确语文必背按考纲整个高中阶段 60 篇（不按教材是否标「背诵」）、要求保留既有前端基底 UI 与古典/苏俄金曲 BGM、要求清理过期文件/路径指向/口径依赖与碎屑废料，并在看完成果 OK 后更新守中致通覆盖旧版。
- 决策：① 语文必背 60 篇为唯一判定清单，运行时由 `build-recitation.mjs` 从 `curriculum-policy.json` 生成，`roIsRecite` 优先读清单，`check-policy` 加 60 篇/五册/同步闸门；全文仍 16/60 如实列待补。② 立「基底与配乐保留基线」：coldlight=轨道控制、soviet=苏维埃波保持 `tier=core`，8 首古典核心曲与 11 首苏俄核心曲逐首机检；外观/音频零改动只加防删换断言。③ 工程清理：删除 14 个 Electron 测试 profile（265.9 MB）与 runtime 日志；清理范围不碰 `料/`、`收件箱/`、`归档/`、`入口/.app-profile/`、`网页版/`、正文与用户数据；修复活跃文档与技能旧路径/旧口径，压缩 `现在.md`。④ 用户看成果 OK 前不打包、不部署、不重建/覆盖安装版；OK 后再更新 `D:\Apps\守中致通`（旧版可覆盖，数据目录 `D:\Data\ShouzhongZhitong` 不动）。
- 原因：避免必背判据继续依赖教材标注造成漏考；避免改革中丢失用户认可的视觉与配乐资产；减少旧 profile、旧版本条目、旧路径与过期计数对下一轮的误导。
- 边界：不改专项线/验收线文件；不删历史证据日志；不打包不部署不覆盖安装版；不 `git add -A`。
- 状态：T-047/T-048/T-049 落地；check-all 27 项 FAIL 0、check-policy FAIL 0、check-learning 55/0、check-generated 15/0、check-bases PASS、check-sound PASS 0、check-contrast 12/12、probe-e03-v2 8/8；清理记录见 `学业工作台/盘点/清理记录-20261226-工程清理.md`。

## 2026-12-26 · 主线聚焦全工作台改革与口径停点对齐（T-060～T-061）

- 背景：用户 19:29 明确「作为主线，你的目光应当聚焦在整个守中致通的改革上，实验室那边主要由专项线负责」；此前用户已裁定语文必背按全高中 60 篇课标清单（不以教材标「背诵」为界），并要求清理过期文件、路径指向与口径依赖。
- 决策：① T-060 收尾已登记的实验室路由与版本口径小包（plugin.json 3.3.9、hashRoutes 补 #planar、lab-manifest.js 版本/日期同步、check-lab-contract 增版本一致与路由断言），完成后主线不再自行领取实验室单点包，实验室由专项线负责候选、主线只验收合入；② T-061 做全工作台口径与停点对齐：重写 未完成.md U-89 为 60 篇必背现行口径（工作台已收全文 16/60、余 44 篇待补全文/注译/句式，删除「只做必修上/必修下与选必扩围待用户拍板」旧口径）；修正 接力台.md §1 三线分工、§4 语文清单与 §2/§7 旧下一棒（T-048/H 组二期/K-01 等待办改为 T-051～T-060 已落地、主线下一棒 T-061）；同步 文件与分工、治理索引、工程现状 的停点与 60 篇覆盖事实；③ 主线下一阶段在全工作台范围内推进核心学习流程、过期指向清理与成果验收准备，不再把精力放在实验室单点。
- 原因：防止主线继续被实验室细节牵走；防止旧口径（15/60、只做必修上、扩围待拍板、下一棒 H 组二期）误导后续对话与验收；让用户能按清晰停点看到改革成果。
- 边界：不代改专项线/验收线文件与原候选正文；不改产品运行时代码；不打包不部署不动安装版与用户数据；不 git add -A。
- 状态：T-060 已验收通过（check-lab-contract PASS、Electron 深链探针 PASS、check-all 27 项 FAIL 0）；T-061 落地并由 check-policy 确认 60 篇 / 已收全文 16/60。

## 2026-12-26 · 全工作台核心流程巡检与改革成果验收清单（T-062）

- 背景：T-044～T-061 已落地，用户要求「尽快看到改革成果，我看 OK 后再更新守中致通」；需要把已落地改动整理成用户可直接试用的验收入口，并用真实渲染核对核心学习流程不回归。
- 决策：① 做 Electron 真渲染巡检 10 组（总览／学情／题库／语文考试 60 篇／语文必背 16 篇／巧传成范／法依程式／助手问答与导航／设置双核心基底），只读巡检不改产品代码；② 产出 `学业工作台/盘点/改革成果验收清单-20261226.md`，逐项写入口、应看到、巡检结果、请用户看什么，并列出待用户逐条确认 6 项（整体是否 OK、是否更新守中致通、必背余 44 篇范围、U-97 登高朗读授权与听感、U-94 专题范围、U-99 面板拆分）；③ 自动巡检用隔离临时档案，截图用 CDP `Page.captureScreenshot` 取得真实当前帧，临时 profile 与探索脚本用后删除；④ 主线在用户验收期间继续做无阻塞清理（T-063 过期指向、历史快照与碎屑清理第三轮），但不打包、不部署、不覆盖安装版。
- 原因：避免用「闸门通过」代替用户可学可用；让用户有一条条能点开的验收路径与明确的待确认项；把本轮发现的周报页签位置、必背 44 篇缺口、验收线在途状态如实交代。
- 边界：不改产品运行时代码；不改专项线/验收线文件；不打包不部署不动安装版与用户数据；不 git add -A。
- 状态：T-062 巡检核心断言全过、pageErrors=[]、consoleErrors=[]；check-policy PASS、check-paths PASS FAIL 0；验收清单已交用户，等待用户确认 OK 后再更新 `D:\Apps\守中致通`（数据目录 `D:\Data\ShouzhongZhitong` 不动）。

## 2026-12-26 · 全工作台过期指向、历史快照与碎屑清理第三轮（T-063）

- 背景：用户持续要求清理过期文件、路径指向、口径依赖与碎屑；T-062 后交接入口仍有「下一棒 H 组二期 T-050」「已推送基线 fbcf98ae／9e163055」等旧口径；需要一次实扫确认是否还有可删临时件、旧发布包或旧交接。
- 决策：① `scan-waste` 实扫结果 211 候选全为留证日志 208＋运行必需空目录 3（temp/oldRelease/staleHandoff/generatedInRules 均 0），不删留证、不为凑数清运行目录，本轮无删除无归档迁移；② 修正 5 个活跃入口的过期指向／旧口径（上下文入口、重启包、接手卡、接力台、工程现状），交接基线校正为 `2dd0ade0`（与 `origin/main`、`HEAD` 一致），并将 T-044～T-062 已落地、验收清单待确认、主线聚焦全工作台写进现行段；③ 验收清单与清理记录如实记录 `check-all` 当前 26 PASS／1 FAIL：FAIL 为并行线 19:45 后新建且 20:07 仍在活动的 `dev-quality-kit` 未登记 `skill-packs.json` 的契约项，主线不代改他线正在写的文件；④ 下一步 T-064 候选为必背余 44 篇内容包或进一步全工作台口径与入口清理，待开工登记令牌。
- 原因：旧下一棒和旧哈希会误导后续接读与验收；实扫确认无新增可删件后，不制造「清了很多」的假象；不代改并行线文件避免冲突。
- 边界：只改主线管辖文档与留痕；不动他线文件、收件箱／料／归档／数据收集、产品代码、安装版与用户数据；不打包不部署；不 `git add -A`。
- 状态：T-063 文档修改与留痕完成；check-paths PASS FAIL 0、check-policy PASS、旧口径精准扫描 3 条命中（均为带日期历史快照行，现行段 0 残留）；`check-all` 26/27（1 FAIL 属并行线 dev-quality-kit 未入分包）；ML-20261226-23 已释放。

## 2026-12-26 · 语文必背 60 篇全文层补齐（T-064）

- 背景：用户已裁定语文必背按全高中课标 60 篇考查清单（不以教材标「背诵」为界），工作台此前只有 16/60 篇全文，余 44 篇待补；T-064 开工后核对五册统编教材 PDF，确认 34 篇在教材正文内、10 篇为课标补充（现行五册未收）。
- 决策：① 从现行统编五册教材 PDF 正文提取 34 篇原文并落盘（`templates` 新增 44 条 YW 背诵卡，16→60；`recite-extra` 新增 34 篇 `text`+`src`，总键 48），仅补原文，不编造译文/注释/句式/音频；② 10 篇课标补充挂卡并标「原文待补」，不伪造，待用户确认是否从课标/权威古籍版本补录；③ `check-policy` 改为按真实原文实算覆盖（50/60），`check-sound` 改为只校验带 `audio` 的 42 条，`subject.js`/`build-subview`/`exam-YW` 状态与文案同步（50 已收录／10 原文待补）；④ 原文以教材 PDF/A 级原文为准，用默写易错字 CSV 做校验，差异逐条留证不擅改。
- 原因：避免按模板标题数虚报 60/60；让用户看到真实覆盖与缺口；不把教材未收的 10 篇伪装成已收原文。
- 边界：不改考纲口径与 `recitation-policy.js`；不改基底/音频；不动他线文件；不打包不部署不覆盖安装版；不动用户数据与手机版；不 `git add -A`。
- 状态：T-064 落地；check-policy PASS（60 篇／50/60）、check-sound PASS 0（朗读 42）、check-paths PASS FAIL 0、check-generated 15/0、build-all 15 节点＋幂等 PASS；check-all 26/27（1 FAIL 属并行线 dev-quality-kit 契约项）；ML-20261226-24 已释放；余 10 篇课标补充待用户确认。

## 2026-12-26 · 架构层升级＋课标补充十篇（T-065）

- 背景：用户指出主线此前成果偏专项/专题内容，主架构、整体架构、细节架构层面改动感受不足；同时授权余 10 篇课标补充从课标或权威古籍版本补录；并要求继续清理过期文件、旧路径指向与旧口径依赖。
- 决策：① 模块契约升 v2，56/56 模块补齐 owner/layer/slot/entry/failState/retire/version，建立五类 owner 与 S1–S6 层；② 新增 `contracts/panel-slots.json` 与 `scripts/build-architecture.mjs`，从契约生成视图注册、面板槽位与架构总览，`modules.index.js`/`router.js`/`dash-layout.js` 运行层去手写清单；③ 法依程式新增「契约实时架构总览」，把架构单一源与 56 项契约做成可见面板；④ 构建链增 `architecture` 节点（16 节点），闸门增 `architecture`（28 项，`check-architecture` 24 项）；⑤ 语文必背课标补充 10 篇按课标附录 1 与权威古籍版本补录入盘（全文 60/60，标来源，不补注译/朗读）；⑥ 顺带清理过期 v1 契约、旧解析路径、旧计数（15/27/50）与 AUTO_GROUPS 旧口径。
- 原因：只加内容不改架构，用户无法感知主线价值；把视图/槽位/模块契约收成契约单一源并上可见面板，后续新增页面或面板改一处契约即可；原文 60/60 让必背不再有「待补」缺口。
- 边界：不改考纲口径、基底与音频；新增 10 篇仅原文；不动他线文件、收件箱/料/归档/数据收集、安装版与用户数据、手机版；不打包不部署；不 `git add -A`。
- 状态：T-065 落地；check-architecture 24/0、check-modules 五项 5/5＋体系化缺口 0＋工程化 16 节点/28 闸门、check-generated 16/0、check-learning 55/0、check-connect PASS、check-policy PASS（60 篇／已收全文 60/60）、check-usability PASS、check-paths PASS FAIL 0；Electron 实测架构总览与必背 60/60 PASS；build-all -VerifyIdempotent -SkipChecks 16 节点＋幂等 PASS（344 产物 820038e67cd0）；check-all 28 项中 27 PASS／1 FAIL 属并行线 dev-quality-kit 契约项；ML-20261226-25 已释放；等待用户审阅 T-065 架构成果与验收清单，OK 后可更新守中致通。

## 2026-12-27 · 巧传成范子站 18 面板拆分（T-066）

- 决策：T-065 交付后用户要求主线继续在架构层拿出可感知改动；选 U-99（巧传成范子站 index.html 大文件与 18 个 panel 静态 DOM）作为 T-066，延续模块化架构改革而不触碰工作台主应用与基底/音频。
- 做法：index 壳化为 28,877 字节并由 `site/panels/panel-*.js` 18 片段在原脚本之前按序装配；保留 `lazy-tools.js` 重库按需加载；`check-architecture` 增 5 项至 29 项、`check-modules` 增防回落断言；U-99 标 `[完]`。
- 状态：T-066 落地；check-architecture 29/0、check-modules PASS、check-generated 16/0、check-learning 55/0、check-policy PASS（60 篇/60/60）；Electron HTTP＋file:// 实测 18 面板/17 tab 切换与懒加载重库 PASS；build-all -VerifyIdempotent -SkipChecks 16 节点＋幂等 PASS（344 产物 e77b8e8f3952）；check-all 28 项中 27 PASS／1 FAIL 属并行线 dev-quality-kit 契约项；ML-20261227-26 已释放；等待用户审阅 T-065/T-066 架构成果与验收清单。
