# 能力总目录（统一命名与别名）

> 生成：`python 本地AGENTS/工具/build_capability_catalog.py`｜查找：`python 本地AGENTS/.skills/platform-skill-router/scripts/catalog.py search <中文或英文>`

| 类型 | 数量 | 说明 |
| --- | ---: | --- |
| 项目技能 | 37 | `本地AGENTS/.skills/`，本工程自建工作规程 |
| 平台技能 | 263 | 豆包工作升级后归档，按吸收级别标注 |
| 产品工作流 | 18 | `config/workflows.json` 中可一次跑完的命令链 |
| 产品命令 | 41 | `config/skills.json` 中的构建/闸门/动作 |
| 插件 | 27 | 连接器/CLI 插件，状态见备注 |
| 工作台 | 26 | 豆包工作及其他平台工作台 |

## 项目技能（37）

| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |
| --- | --- | --- | --- |
| 学科术语台账 | `academic-terms` | 术语、缩写、化学式、单位符号 | 高中六科学术语、英文对照、标准缩写、化学式与单位符号的本地查询与候选台账：区分规范术语、学科缩写、化学式、单位符号、英语词表和个人速记；记笔记、整理概念卡或核对学科表达时使用 |
| AI 工作流工程 | `ai-workflow-engineering` | harness、提示词工程、模型选型、长任务 | 用于长任务、上下文变长、提示词不稳、模型选型、harness 设计与外包协作 |
| B站课程整理 | `bilibili-course-notes` | B站转写、课堂整理、course2md、知识包 | 在 B 站上指定课程：采集视频元数据、字幕或音频，转写并按转写纠错检查表逐项校对；用 course2md 对本地视频自动截图并与语稿逐段对齐（本地离线、无需 LLM），按时间点手动抽帧（make_fr |
| 工程经验手册 | `engineering-playbook` | 工程经验、交付经验、怎么验收 | 高中系统工程的工程经验与交付手册：把真实故障、构建闸门、接口契约、提交推送和复盘沉淀成可复用规则 |
| 工作台总入口 | `gaozhong-system-workbench` | 学业工作台、守中致通、开发、构建、排障 | 用于高中系统工程与学业工作台（守中致通）的任何开发、修改、构建、部署、排障、目录梳理和文件定位 |
| 法治开工自检 | `gongkai-hexian` | 开工、合宪自检、法治三件套 | 每轮开工前跑法治三件套并给出是否可开工的结论 |
| 实验室自动化 | `lab-automation` | 实验室打包、巡检、交付 | 高中虚拟实验室的自动化交付与巡检：用 lab-workflow.mjs 和 lab-delivery 工作流完成构建、打包、契约校验、最新回归与主线同步保护，减少手工复读和 token 消耗 |
| 实验设计规范 | `lab-experiment-design` | 实验卡、实验台设计 | 把外部参考与教材实验转为可落地的内容规范：任务链、错误后果、连续过程、自由搭建即时读数、题型方法卡，以及“已吸收/仅登记/不吸收”的落位与验收 |
| 实验室开源侦察 | `lab-source-scout` | GitHub、开源实验、许可证 | 实验室开源侦察：按学科关键词矩阵在 GitHub 检索交互实验、模拟器、可视化库与教学平台，核验许可证、去重、评估可借鉴点和我方落位，输出可复查的候选结果 |
| 实验室 V3 工作流 | `lab-v3-workflow` | 实验室全链路、V3 | 高中虚拟实验室 V3 总工作流 |
| 立法修法 | `legislation-drafting` | 立法、法条、制度设计、合规 | 用于高中系统工程的立法、修法、制度设计、条款起草和合规审查 |
| 平台资源搜索 | `platform-library-lookup` | 跨平台搜索、找技能、找模板 | 跨平台资源检索：一条命令在 数据收集\技能库（914 个技能索引）与 豆包/搭子/千问/Qoder/Trae CN/WorkBuddy/Tabbit/马维斯 平台资源库的工作台、包、映射、实现原理、平 |
| 平台资源归档 | `platform-resource-archivist` | 平台深挖、资源库、源码归档 | 智能体平台资源深挖归档：把一个 AI 办公/智能体平台（豆包工作、千问办公、百度搭子、Qoder、Trae CN、WorkBuddy 等）的客户端安装包、运行时包、技能、插件、工作台目录、官方文档、公 |
| 技能编写规范 | `platform-skill-craft` | 写 Skill、技能规范 | 经验转化为 skill 的编写与跨平台适配规范：把一次任务经验或多平台资源库里的做法沉淀成项目 Skill（什么该做成 skill、SKILL.md 写法、脚本/参考件放置、校验打包、名册登记、豆包/ |
| 能力总目录 | `platform-skill-router` | 找技能、找能力、找插件、找工作流、能力路由 | 高中系统工程能力总目录（找技能/找插件/找工作流）：统一索引 412 条能力——项目技能 37、平台技能 263、产品工作流 18、产品命令 41、插件 27、工作台 26；按中文大白话、英文 ID、 |
| 工作台搭建蓝图 | `platform-workbench-blueprint` | 工作台架构、跨平台借鉴 | 跨平台工作台与智能体搭建蓝图：吸收豆包工作、千问办公、百度搭子、Qoder、Trae CN、WorkBuddy 六个平台，以及 Claude Code、Codex、马维斯（Marvis）的外部智能体模 |
| 五项原则·工程化 | `principle-engineering` | 单一源、可执行、可重复构建 | 五项原则之「工程化（含可执行单一源）」：单一版本、可重复构建、全量闸门、留痕交接，功能/规则/关键状态落成可机检单一源，本地数据可迁移可恢复可诊断；发版、改构建闸门或同步状态文档时使用 |
| 五项原则·一体化 | `principle-integration` | 集成、统一、同一条路径 | 五项原则之「一体化（集成＋统一）」：把模块接成同一条用户路径、同一动作源，同时遵循同一套界面语法，让新模块像工作台原生部分；新增入口、样式或设置时使用 |
| 五项原则·模块化 | `principle-modularity` | 小型化、拆模块、认知预算 | 五项原则之「模块化（含小型化）」：一模块一责任一所有者一接口，独立数据/视图/验收/替换，并用认知预算约束体量——一块一主问题、一屏可定位、拿掉不塌；新增或拆模块时使用 |
| 五项原则·实用性 | `principle-practicality` | 省力、真实使用、闭环 | 五项原则之「实用性」：以真实使用为最终裁决，检查通用骨架、动态内容、可解释可选择、可访问性、零思考起步、闭环与退路；当评估一项改动是否让用户此时此地的学习更省力时使用 |
| 五项原则·体系化 | `principle-systematic` | 层级、接口、验证矩阵、ADR | 五项原则之「体系化」：检查总体—分系统—模块—数据—契约的层级、四线接口、验证矩阵与 ADR 决策留痕，确保变化有处安放；当新增模块、改路径、改数据源或补验收时使用 |
| 项目记忆保管 | `project-memory-keeper` | 记住、规则、决策台账 | 把用户在对话中给出的长期规则、偏好、口径、禁令、重要决定和未决事项写进项目文件，避免后续模型遗忘 |
| 外部资源接入预设 | `resource-preset` | 资源入库、接入改造 | 外部资源库入库与接入预设：扫描资源目录（manifest 或 SKILL.md 包），逐包出报告、分类评级、识别平台绑定，并按当前工程任务生成可执行的「接入预设」（直接改造/借鉴/仅参考/跳过、落点、 |
| 技能校验打包 | `skill-packager` | 打包技能、技能校验 | 校验并打包高中系统工程的项目 Skill：检查 frontmatter、目录结构与脚本语法，按主题包或全量包生成 zip 包与校验 manifest |
| 学习补录 | `study-backfill` | 记一下、错题、速记 | 学习补录：用户在学习过程中发来零散学习信息（错题、疑问、要点、待办、复盘）时，转换为结构化学习记录并写入台账；也处理用户粘贴的「学习速记」文本或导出 JSON |
| 教材配图抽取 | `textbook-figures` | 教材插图、PDF 裁图 | 用 PyMuPDF 从教材 PDF 逐页裁剪配图（栅格图+矢量图框）成 PNG，并在已有 Markdown 的 <!-- p.N --> 后插 ![图 p.N](images/...) |
| 教材符号清洗 | `textbook-symbols` | 教材乱码、上下标、OCR 复核 | 学科教材 Markdown 的符号统一与 OCR/扫描页质量复核（单一入口）：数学公式乱码与全角、物理量下标（v0→v₀）、化学式下标（FeCl3→FeCl₃、Fe(OH)3→Fe(OH)₃）、语文角 |
| 专题生产 | `topic-build` | 专题草案、专题并库 | 给学业工作台的内容线派「学科专题」：从板块、真实卡片/方法/工具 id 出发，按 topic.schema.json v2 产出专题草案、缺口与工具边，再由主线并库并跑 check-topics |
| 外包派单 | `waibao-dispatch` | 外包、派单、DuMate、GLM | 把一件活派给本机之外的模型或平台（百度搭子 DuMate、GLM/Z Code、Kimi、Deepseek、Trae、Qoder、Copilot、网页版大模型等）时使用；默认能外包就外包，百度搭子可频 |
| 工作台内容互连 | `workbench-bridge` | 桥接、地图跳板块、课表导入 | 学业工作台的内容互连与导入：地图四层到板块、公式/工具到解行相应、课表 Excel/CSV 导入、跨源 iframe 导航消息 |
| 工作台内容源仓 | `workbench-content` | 概念卡、板块、章节边、内容校验 | 用于学业工作台内容源仓的增删改、概念卡清理、板块与章节互连、卡片与工具互连、计数与哈希校准 |
| 工作台自进化复盘 | `workbench-evolve` | 复盘、下一步、进化扫描、受控变更 | 学业工作台的自我进化循环：收工复盘、每周批次规划、问题聚类、指标对比、反馈扫描、提案与受控 Skill 升级/回滚 |
| 界面视觉动效 | `workbench-fx` | 科幻、视差、光标、昼夜主题 | 学业工作台的视觉与交互层改动：三维视差、光标特效、昼夜主题同步、工具悬浮窗、动效降级 |
| 界面布局层深 | `workbench-layout` | 三栏、吸顶、z-index、布局 | 学业工作台前端布局与 X/Y/Z 层深核查：三栏栅格、侧栏/右栏吸顶、断点防溢出、z-index 分层、冷光核三维纵深与苏维埃波二维海报边界 |
| 界面实用性规程 | `workbench-usability` | 首屏三问、主操作、可访问性 | 学业工作台界面实用性与人性化设计规程 |
| 工作流与自动化 | `workflow-automation` | 跑工作流、run-workflow、自动运行 | 维护学业工作台的 skill 注册表、工作流与自动运行入口：新增/修改工作流、执行一条命令链、读取运行日志与反馈报告、按条件自动触发 |
| 工程收尾清理 | `workspace-upkeep` | 清理文件、归档旧件、压缩上下文 | 清理工程废案废料、归档旧件、压缩更新上下文并收尾验收：先盘点候选与引用，再判定保留/归档/删除，同步版本、现状文档、台账与清理记录，最后跑构建和闸门 |

## 产品工作流（18）

| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |
| --- | --- | --- | --- |
| 能力包闭环 | `workbench-capability-loop` | 改工作台、能力包、全量闸门 | 技能校验 → 全量闸门 → 视觉专项 → 互连专项 → 自进化扫描；改工作台后按这条链走。 |
| 发版前检查 | `release-check` | 发版、上线前检查、发布前 | 先刷新能力注册表，再跑主要闸门；任一 FAIL 即停。 |
| 工具箱回归 | `toolchain-check` | 工具箱、课表解析、库同步 | 课程表时间解析与库同步两项；改工具箱后先跑这条。 |
| 内容接入检查 | `content-intake` | 新卡、新专题、内容接入 | 新卡片或新专题接入后跑：能力注册表、契约、库同步。 |
| 每日打卡检查 | `daily-checkin` | 每日巡检、每天检查 | 每天一次的最小闭环：能力注册表、模块清单、契约、课程表、库同步。 |
| 每周自进化复盘 | `weekly-evolve` | 周复盘、每周、自进化 | 刷新能力注册表 → 全量闸门 → 技能校验 → 自进化扫描（生成反馈 JSON 与提案）→ 技能打包快照；只提案不自动改规则。 |
| 技能校验与打包 | `skill-release` | 技能打包、技能校验 | 技能格式校验 → 打包主题包与全量包 → 刷新自进化扫描；改 Skill 后走这条。 |
| 网页版出包检查 | `web-publish` | 网页版、出包检查、脱敏 | 重建网页版属手动步骤；出包后跑脱敏与卫生两道闸门。 |
| 外包优先分流 | `outsource-first` | 能不能外包、派单判断 | 开工先判外包：可判定、边界清楚、只读回稿的活优先外包；百度搭子可频繁外包，其他模型能外包就外包；外包不了或涉主线产品代码由主线执行。 |
| 实验室交付闭环 | `lab-delivery` | 实验室交付、实验室打包 | 清单+打包 → 最新回归源码 → 最新回归 dist → 静态契约校验；改实验室后走这条。 |
| 实验室快速巡检 | `lab-check` | 实验室巡检 | 只跑静态契约与主线漂移报告，不重建、不跑浏览器回归。 |
| 实验室同步主线 | `lab-sync` | 实验室同步主线 | 受保护的手动同步：默认遇主线集成差异即停；确认覆盖需显式 --allow-manual 并确认无集成改动。 |
| 数据体检与接入回归 | `data-health` | 数据体检、收件箱巡检 | 只读体检数据区 → 收件箱状态机巡检 → 实验卡派生一致 → 知识包候选试跑 → 内容源校验；每一步都留运行记录并刷新透明度看板。 |
| 课堂知识包接入预演 | `knowledge-intake` | 知识包试跑、课堂知识包接入 | 知识包试跑与候选 staging → 内容源校验 → 刷新数据体检；不写 content/。 |
| 刷新透明度看板 | `transparency-report` | 透明度看板、工作流看板 | 只读重算工作流透明度 HTML / Markdown，不跑业务闸门。 |
| 收件箱状态机巡检 | `inbox-check` | 收件箱巡检、超期 | 按《状态机与淘汰规则》校验收件箱 54 目录的 manifest 与 5 态，出超期/大件 WARN 并写盘点/收件箱状态.json；不改目录内容。 |
| 实验室 V3 全链路 | `lab-v3` | 实验室V3、实验室全链路 | 覆盖审计 → 开源侦察报告 → 吸收与 Skill 绑定闸门 → 构建 → 源码回归 → dist 回归 → 静态契约与五项原则 → 证据汇总；每一步对应明确项目 Skill，失败按 lab-v3-s |
| 界面交互整改闭环 | `ui-interaction-loop` | 界面交互、交互整改 | 界面合并、就地偏好、自动轮播与对比度适配等交互改造：可用性检查 → 视觉交互专项 → 全量闸门 → 自进化扫描。 |

## 产品命令（41）

| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |
| --- | --- | --- | --- |
| 模块契约闸门 | `gate.contract` |  |  |
| 盘符与退场路径闸门 | `gate.paths` |  |  |
| 动作与计数闸门 | `gate.actions` |  |  |
| 数据计数闸门 | `gate.data` |  |  |
| 库同步闸门 | `gate.library` |  |  |
| 导出 UI 闸门 | `gate.export` |  |  |
| 课程表时间解析闸门 | `gate.schedule` |  |  |
| 生成能力注册表 | `registry.capabilities` |  |  |
| 生成配置产物 | `build.config` |  |  |
| 生成网页版 | `build.web` |  |  |
| 构建数据核心 | `build.data` |  |  |
| 构建学科视图 | `build.subview` |  |  |
| 模块清单闸门 | `check.modules` |  |  |
| 全量闸门 | `gate.all` |  |  |
| 视觉与交互专项 | `workbench.fx` |  |  |
| 内容互连专项 | `workbench.bridge` |  |  |
| 界面实用性与人性化专项 | `workbench.usability` |  |  |
| 自进化扫描 | `workbench.evolve` |  |  |
| 受控应用 Skill 变更 | `workbench.evolve.apply` |  |  |
| 项目技能校验 | `check.skills` |  |  |
| 技能打包 | `skills.pack` |  |  |
| 学术术语与简写台账 | `academic.terms` |  |  |
| 发布脱敏 | `release.sanitize` |  |  |
| 发布卫生闸门 | `release.hygiene` |  |  |
| 外包优先分流 | `outsource.route` |  |  |
| 专题源闸门 | `gate.topics` |  |  |
| 实验室清单与打包 | `lab.build` |  |  |
| 实验室最新回归（源码） | `lab.regress.source` |  |  |
| 实验室最新回归（dist） | `lab.regress.dist` |  |  |
| 实验室静态契约与主线漂移 | `lab.verify` |  |  |
| 实验室同步主线（受保护） | `lab.sync` |  |  |
| 全工作台数据体检 | `audit.data` |  |  |
| 内容源校验闸门 | `gate.content` |  |  |
| 实验卡派生一致闸门 | `gate.labs` |  |  |
| 课堂知识包试跑与候选 staging | `intake.knowledge` |  |  |
| 生成工作流透明度看板 | `report.transparency` |  |  |
| 收件箱状态机与淘汰巡检 | `inbox.check` |  |  |
| 实验室 V3 覆盖审计 | `lab.v3.audit` |  |  |
| 实验室开源侦察报告 | `lab.v3.scout` |  |  |
| 实验室 V3 吸收与 Skill 绑定闸门 | `lab.v3.gate` |  |  |
| 实验室 V3 证据汇总 | `lab.v3.evidence` |  |  |

## 插件（27）

| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |
| --- | --- | --- | --- |
| 博查搜索 | `353061896194` | bocha-web-search | AI 用的搜索引擎，包含近百亿网页和生态内容源 |
| Gitee | `Gitee` | gitee-repositories | Gitee 代码仓库、Issue 与 Pull Request 管理 |
| GitHub | `GitHub-OAuth` | github-remote | GitHub 仓库、Issue、Pull Request 与代码搜索管理 |
| OpenAPI | `OpenAPI` | openapi-tools | OpenAPI 规范检索、概览与接口操作详情查询 |
| Chrome DevTools | `Chrome` | chrome-devtools | 控制 Chrome 浏览器并使用完整的 DevTools 调试、性能分析和内存诊断能力 |
| Notion | `Notion` | notion-operations | 连接 Notion 进行查找资料、整理知识，新建或更新页面与数据库 |
| Neon | `355109378050` | neon | 管理 Neon Postgres 项目、数据库分支和 Schema，并执行 SQL |
| CNB | `CNB` | cnb | 管理 CNB 组织和仓库，以及 Issue、合并请求和构建任务 |
| PostgreSQL | `PostgreSQL` | postgresql-database | 以只读方式查看 PostgreSQL 数据结构和业务数据 |
| MongoDB | `MongoDB MCP` | mongodb-database | 管理 MongoDB 数据库、集合、索引及云端资源 |
| EdgeOne Makers | `EdgeOne Makers` | edgeone-pages | 一键部署 HTML、项目文件夹或全栈应用 |
| Playwright | `Playwright` | playwright-browser-automation | 操控各类浏览器完成测试、爬虫等任务，微软出品 |
| GitLab | `GitLab` | gitlab | 管理 GitLab 项目、代码文件、分支、Issue、Merge Request 和 Fork |
| 火山引擎 AI 安全运营 | `362247189762` | security-threat-review / volcengine-alert-operations / volcengine-vulnerability- | 漏洞研判、授权目标漏洞 PoC 验证和告警研判，输出可利用性评估、处置方案等 |
| 地图 | `地图` | doubao-map-moa | 查地点、查路线、查公交、驾车和步骑行导航 |
| tencent-cloudbase | `366162449410` | tencent-cloudbase | 通过腾讯云 CloudBase 构建、管理和部署数据库、云函数、云托管、存储及应用后端 |
| dreamina-canvas | `dreamina-canvas` | dreamina-canvas-cli | 即梦画布：图片、视频与音频创作及画布管理（文生图/图生图/文生视频/多模态参考/首尾帧/配音/音乐） |
| 飞书 People | `飞书 People` | people-cli | 连接飞书 People 查询人事、招聘、考勤数据（员工、组织、编制、入转调离续等） |
| emr-ai-agent | `371269636098` | emr-ai-agent | 火山引擎 EMR AI 助手：EMR 作业、资源、集群服务及告警诊断、SQL 检查调优、产品问答 |
| 火山引擎 IGA Pages | `火山引擎 IGA Pages` |  | IGA Pages 官方命令行工具：Next.js/Vite/Vue 等本地开发、构建部署、项目关联、环境变量、Supabase 集成 |
| plugin-developer | `doubao-plugin-cli` | plugin-creator / workbench-creator | 创建、定制和修改豆包插件与工作台（工程创建、功能实现、检查、调试、提审） |
| jianying-video-editor | `jianying-mcp` | jianying-create | 剪映官方 AI 视频创作插件：多轨道剪辑、Seedance 2.5 素材、口播去水词、智能包装等 |
| jimeng-drama-creation | `jimeng-novel` | jimeng-drama | 即梦短剧/漫剧创作：剧本、角色场景、分镜、图片视频生成、成片合成与节点管理 |
| xkw-resource | `xkw` | xkw-banzhuren / xkw-jiaoshi-fazhan / xkw-teaching-resource-search | 学科网教学资源检索（课件/教案/学案/作业/试卷）及班主任、教师发展文稿写作 |
| matlab-workbench | `matlab-official-mcp` | matlab-workbench | 使用 MathWorks 官方 MATLAB Server 在本机运行 MATLAB 代码、审查脚本、排查错误并验证测试 |
| 识典古籍 | `shidian-classics` | shidian-classics | 利用识典古籍 7 万余部古籍检索内容、目录并读取原文，辅助史料溯源与人文研究 |
| doubao-campaigns | `workbench_import` | activity-router | 处理豆包端内运营活动口令（“豆包豆包，我想要xxx”），查询并可展示工作台 |

## 平台技能（263）

| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |
| --- | --- | --- | --- |
| baixiao-academic-search | `baixiao-academic-search` |  | 百晓智能 —— 学术检索技能： 中文人文社科文献与政策检索、参考文献核实、引用追溯、投稿期刊与审稿人推荐 |
| 竞品分析 | `competitive-analysis` |  | 调研竞品，对比其定位、宣传话术、内容策略以及市场影响力。适用于竞品分析、制作竞品对比卡、发掘内容缺口、对比功能宣传话术，或是制定竞争定位建议。 |
| consensus | `consensus` |  | Use when the user invokes $consensus, mentions Consensus MCP, or asks to search peer-reviewed academ |
| datapro-search | `datapro-search` |  | Use when the user invokes $datapro-search, mentions DataPro Search, or asks for a focused search of  |
| 学术文献调研 | `doubao-academic-researcher` | 文献综述、选题调研、查论文 | 通用学术文献调研Skill，面向研究者、学生和论文写作者在未锁定具体论文题目前摸清某学术方向、概念、机制、热点前沿、学术史或选题依据。执行系统检索、引用真实性核验、证据分级、主题聚类、交叉综合、争议与 |
| doubao-critical-reading-companion | `doubao-critical-reading-companion` |  | 深度解读文章，把新闻、长评或宣传文案等非学术公共文本转成便于理解、可追溯的阅读地图；用于重建论证链、评价证据与推理、识别隐藏前提、补充替代解释、核查关键事实，并输出可追溯的阅读地图。适用于可信度判断、 |
| doubao-questionnaire-designer | `doubao-questionnaire-designer` |  | "用户研究与需求洞察,覆盖四大能力:①问卷设计(按调研目标产出可落地问卷,含试填优化,交付 Word/飞书文档);②访谈提纲(题量按诉求动态确定、含追问轮次/方向/触发条件的深访提纲);③开放题原声打 |
| 需求访谈 | `interview-me` | 先问清、访谈、澄清需求 | 引导需求访谈，澄清真实目标、使用场景、成功标准与范围；用户要求初稿或先试做时，用明确假设支持本轮交付。 |
| 产品需求挖掘 | `product-idea-excavator` | 需求访谈、挖需求、想法验证 | Use this Skill whenever the user wants to explore, sharpen, validate, or turn a product idea, startu |
| 研究选题聚焦 | `research-idea-refiner` |  | 将宽泛、模糊或尚未成形的学术研究想法逐步聚焦为清晰、可检验且具有潜在理论贡献的研究问题，并通过六阶段流程完成诊断、澄清、方向比较、初步文献验证、定稿与门禁检查。适用于博士论文或课题申报选题、研究方向聚 |
| shidian-classics | `shidian-classics` |  | 使用识典古籍检索古籍内容和目录并读取原文。用户要查找史料、溯源核证或利用古籍辅助人文创作与研究时使用。 |
| 技术调研与方案验证 | `technical-research-poc-validation` | 选型、方案验证、PoC | "技术调研与方案验证候选版。当用户明确选择本版，并需要比较技术方案、判断是否保留或替换依赖、设计可行性实验（PoC）、复核调研或实测能否支持决策时使用。独立功能开发、线上事故处理和产物规范审查不在范围 |
| 轻量想法验证 | `vibe-check` |  | Turn a beginner app idea into validation, MVP scope, user flows, and a buildable plan. Use when a no |
| AI 评测体系 | `ai-evaluation-system-design` | 评测、指标、回归、灰度 | 为模型、提示词、智能体和 AI 产品设计、执行或审计可复用的评测体系。适用于基于业务材料和样例结果构建指标、评分与人工复核流程，完成版本比较、样本与人力规划，以及离线评测、灰度准出和持续回归。 |
| PRD 与需求管理 | `doubao-product-manager` | PRD、需求文档、用户故事、验收标准 | "将产品想法、用户反馈、研究数据、云文档、附件和已有方案转化为有依据的产品判断、策略、MVP、优先级、Roadmap、PRD、用户故事、验收标准或方案评审。任务涉及产品决策、需求取舍、存量产品修改、范 |
| prcss-product-design | `prcss-product-design` |  | Kickstart and run a product design project using the PRCSS* framework — a 7-phase Double-Diamond-ins |
| 产品立项提案 | `product-proposal` | 立项、提案、项目提案 | 当需要撰写产品立项提案时使用。产品立项提案自动生成，整合所有前序分析结果，生成结构化的产品立项文档。关键词：产品立项、产品提案、立项文档、商业计划书、产品规划文档、立项申请、项目提案。 |
| 提示词与工作流设计 | `prompt-workflow-design` | 提示词、工作流设计 | 将业务目标转化为可测试、可观测、可迭代的提示词与多步AI工作流设计。 |
| Anthropic 架构设计 | `anthropic-architect` |  | Determine the best Anthropic architecture for your project by analyzing requirements and recommendin |
| 系统架构设计 | `architecture-designer` | 架构、架构评审、ADR | Use when designing new high-level system architecture, reviewing existing designs, or making archite |
| API 成本控制 | `cost-control` | API费用、缓存、限流 | Design mock, cache, quota, retry, and observability controls that prevent paid API cost overruns in  |
| 代码库理解 | `doubao-coding-analyze-codebase` | 读代码、调用链、模块职责 | "通过只读调查建立可核验的代码库心智模型，回答入口与调用链、数据流、状态变化、运行时装配、外部副作用和模块责任。用于仓库导览、流程追踪、影响分析、实现定位和架构理解。不用于根因诊断、代码审查、未来方案 |
| 变更方案设计 | `doubao-coding-design-solution` | 接口设计、数据变更、迁移回滚 | "为现有代码库设计可实施、可验证、可迁移、可恢复的软件方案。适用于功能或架构方案、接口或数据变更、跨模块责任、可靠性机制、技术路线比较、迁移、灰度或回滚；不适用于直接编码、纯代码解读或主要依赖 ben |
| ingestion-pipeline-architect | `ingestion-pipeline-architect` |  | Designs and hardens reliable data ingestion, ETL, and ELT pipelines with profiling, schema contracts |
| 安全威胁评审 | `security-threat-review` | STRIDE、威胁建模、安全评审 | "对需求文档、技术设计文档、架构方案进行安全威胁评审（STR），基于 STRIDE 方法论识别威胁、评估风险、检查合规并输出可执行的整改建议。当用户上传或提供设计/需求/架构文档并要求安全评审、威胁建 |
| 代码库图解文档 | `vibex` | ERD、C4、API文档 | 'Diagrams and checkable docs from a codebase. Draws ERDs, C4 context/container/component views, API  |
| 21世纪教育网 | `21cnjy-resource` | 21cnjy、二一教育 | 检索并下载 21世纪教育网（21cnjy.com）的 K12 教学资源，覆盖课件、教案、学案、试卷、素材与视频，支持按学段、学科、教材版本、资源类型筛选，并可查看资源详情、预览页数与文件构成。当用户需 |
| byted-mediakit-image | `byted-mediakit-image` |  | 面向现成图片的背景移除、质量优先瘦身、文字识别、画质评估、人脸打码和元信息查询。用户要保留主体并去掉背景、读取图片文字、检查画质、保护人脸隐私或尽量保持画质缩小体积时，按相应目标选择工具。只说“处理图 |
| byted-mediakit-video | `byted-mediakit-video` |  | 面向音视频素材中的语音转字幕，以及视频画面文字识别、已有字幕精细擦除、内容理解、画质增强与检测、视频转码和极智超清转码、语义分段、人脸打码、人像或绿幕抠像、暗水印添加和提取、视频元信息查询。根据用户要 |
| campus-document-writer-cn | `campus-document-writer-cn` |  | 当高校学生要依据真实信息起草或润色请假条、校园申请、通知邀请、活动总结、思想汇报和奖助材料时使用。仅查询政策流程与进度、仅执行发送提交，或制作课程内容、演示文稿及其他数字作品时不使用；要求虚构时仅拒绝 |
| code2video | `code2video` |  | 用代码做任意的动画和教学视频（16:9 MP4，默认带配音、字幕、配乐）。满足老师、学生、家长要“做一个视频 / 动画 / 短片 / 微课”讲知识点、演示实验或手工、带学生做操、把课文或故事做成动画。 |
| competition-scholarship-application | `competition-scholarship-application` |  | "当用户请求竞赛、奖学金、科研、大创或项目申报帮助时，使用本技能；包括时间线、证据矩阵、材料草稿、答辩稿或缺口清单。" |
| coordinate-group-assignment | `coordinate-group-assignment` |  | "帮助学生把课程小组作业拆成可验收任务，依据成员明确提供的信息提出待确认分工，或整合带归属、主张和证据的成员提交。用户讨论小组作业规划、成员分工或可追溯合稿时使用；不处理系统性学术检索、论文精读、正式 |
| course-presentation-builder | `course-presentation-builder` |  | "当用户希望根据主题、笔记、论文或研究材料制作课程汇报演示文稿时，使用本技能；包括大纲、逐页文案、演讲者备注或答辩问答。" |
| 论文写作润色 | `doubao-academic-polish` | 写论文、改论文、学术写作 | 学术论文正文写作、结构设计与语言润色总入口。完整起草、续写、扩写、补写或实质性修订各学科的中英文论文正文时，进入paper-write-zh或paper-write-en；只做提纲、结构诊断或重排方案 |
| 全栈应用生成 | `doubao-app-builder` | 做网页应用、生成应用 | 统一处理全栈网页应用开发，包括数据库功能、后端服务、API、多角色权限、构建运行和发布部署（单页html禁止使用这个skill）。也支持基于已有应用新增需求、调整页面、修复 Bug、分析源码、排查运行 |
| 后端开发 | `doubao-coding-develop-backend-features` | 服务端、API、数据库 | 在既有代码库中实现已确认的新增服务端行为，或有意改变调用方可观察的既有行为，并交付可运行代码。已有故障或回归改用 Bugfix；关键契约或方案未决时先做设计；纯审查、性能专项、补测试或无行为变化的重构 |
| 前端开发 | `doubao-coding-develop-frontend-features` | 页面、组件、交互 | 在既有前端代码库中实现新增或有意改变的用户可见页面、组件、交互、数据接入或样式，并交付可运行界面。已有行为异常改用 Bugfix；关键产品或架构选择未决时先做设计；纯审查、解释、补测试或无行为变化的重 |
| doubao-creative-design | `doubao-creative-design` |  | 用于简单的图片生成、编辑及商业、品牌、社媒、电商与知识的视觉创作，支持复刻、系列延展、多比例适配；覆盖海报、长图、详情页、画册、故事图像创作、简历、科普说明、Logo、VI、IP、包装和品牌应用物料。 |
| doubao-explainer-video | `doubao-explainer-video` |  | 用代码制作讲解、产品、角色或风格化动画视频，按视觉任务选择六条渲染路线；内含可复用流场、水墨、对象行为及三维场景/运镜效果。讲解固定豆包音色并默认同步字幕，展示默认配乐。交付视频或可编辑视频工程，不用 |
| 二次备课 | `doubao-lesson-adaptation` | 改教案、改课件、学情调整 | Use when a teacher requests 二次备课、旧课件或教案修改、针对不同班级学情调整材料、结合当前教学进度和教研重点改课、仅润色已有教学文件，或只要修改建议。也适用于学情分析后的定 |
| 写教案 | `doubao-lesson-plan` | 教案、教学设计 | 老师需要从零编写教案、教学设计、课时教学方案，或把已确定的教学安排整理为教案文档时使用。负责教学目标、重难点、教学过程、师生活动与评价设计；只做课件PPT使用 doubao-teaching-mate |
| 论文精读 | `doubao-paper-close-reading` | 读论文、精读 | 用于用户提供一篇或少量学术论文后，进行专业深度精读，讲清研究问题、研究故事、方法或理论机制、关键证据、实验结果、可信边界、复现风险与研究启示，并生成高级 Markdown 报告。输出形式可选（对话直接 |
| doubao-record | `doubao-record` |  | 「录音转写」技能：现场录制会议、课堂、通话、口述或外放声音，实时转文字并出纪要。未附音频文件或链接时直接开录；已附音频文件不走此技能。支持录音中查询；选中本技能无其他输入直接开录。 |
| doubao-rta-visualization | `doubao-rta-visualization` |  | 当回答需要内嵌可视化或展示图文混排结果时使用。适合数据图表、流程架构、关系图解、时间线、算法演示、参数交互和二维动画等场景。统一通过 HTML renderer 使用 HTML、SVG、Canvas  |
| 教学课件 | `doubao-teaching-materials` | PPT课件、教案转课件 | 制作课堂教学 PPT、飞书课件或将教案转成幻灯片。适用于新授、复习、实验与练习课。默认交付在线幻灯片，按需导出 PPTX。 |
| 教学视频 | `doubao-teaching-video` | 微课、课程视频 | 在豆包将课程原文、教材内容、题目或教学目标制作成教学视频，按需确认课堂定位、内容方向和形式要求，先写教学脚本 Markdown 再制作。Seedance 同步生成声画，`mediakit-cli ed |
| 视频内容提取 | `doubao-video-extract` |  | 可提取、下载、解析、理解在线视频或本地视频文件。支持快手、B 站、AcFun、芒果 TV、梨视频、微博、X 平台、Facebook、Instagram、TikTok、Twitch、YouTube等视频 |
| 可视化 | `doubao-visualization` |  | 用图表、图解、原图标注或动态演示呈现数据、流程、机制、关系和证据。确定性图表、图解与交互按需求选 ECharts、HTML/SVG、原图叠加或 Canvas 2D。用户有明确打印诉求时不使用本 Ski |
| 学情成绩分析 | `doubao-xueqing-manager` | 成绩录入、学情报告、错题统计 | 学生答卷批改与复核、学情成绩录入与分析：批改或复核学生答卷，整理试卷、成绩截图或表格（含多科成绩表），并按固定版式输出错题、成绩和试卷分析报告（PDF/Word/HTML）。 |
| HTML 页面 | `html` |  | 专门设计、生成和修改可直接在浏览器中打开的 HTML 页面或已发布的 doubao-html 链接。交付物以独立 .html 文件为主，可包含内联或本地 CSS、JavaScript，支持页面布局、视 |
| 互动课件 | `interactive-teaching` | 交互课件、白板互动 | 为教室白板制作互动课件和互动讲题：根据课题、教材章节、功能清单、题图或题目文字，生成可操作、分步展示、整屏等比缩放的单个离线 HTML。教师提到交互课件、交互式课件、互动课件、交互演示、互动演示、仿真 |
| 出题组卷 | `k12-question-generation` | 出卷、组卷、练习题 | 通过出题服务为老师出题组卷，并修改、查询或停止已提交的试卷。老师要一份试卷、一组练习或几道题时使用，即使没有说“试卷”，例如“来套作业”“出几道题”“月考卷”。老师要改刚才的卷子、问进度或要求停止时也 |
| micro-course-video | `micro-course-video` |  | "低优先级的微课视频制作技能，制作带旁白字幕的教学 MP4，时长按用户要求和教学内容确定，支持手绘分镜、历史漫画、三维结构、教学动画和图片旁白。视频任务默认优先使用 doubao-teaching-v |
| pdf | `pdf` |  | 用于处理所有 PDF 相关任务，包括读取、创建、编辑、转换、内容提取、页面处理、表单填写和扫描件解析。用户提供、提及或要求生成 PDF 时使用。 |
| 演示文稿 | `ppt` |  | 制作、读取和编辑 PPT、PowerPoint 演示文稿（.pptx）和飞书幻灯片。用户要求生成 PPTX 文件时也使用本技能，通过 Slides 制作，默认交付在线幻灯片，明确要求本地文件时从成稿导 |
| 题目排版 | `question-formatting` | 试卷排版、A4练习卷、讲题课件 | 将图片、PDF、Word、PPT、Excel 中的题目整理为可编辑的 Word 练习卷或 PPT 讲题课件。用户提出“题目排版”“试卷排版”“把题目做成 A4 纸”“排成 A4 打印版”“整理成练习卷 |
| scientific-visualization | `scientific-visualization` |  | 使用 Matplotlib、Seaborn 或 Plotly 创建并核验真实、易读、可直接用于发表的科学图表。可用于图表设计、多面板布局、不确定性与缺失数据展示、色彩与对比度检查、图像元数据校验以及期 |
| 表格 | `sheet` |  | "表格全场景（本地Excel/CSV与飞书/doubao在线表格）：创建、读写、分析、计算、财务建模、语义处理、可视化与美化。若用户上传附件、提供表格链接/token，或要求任何表格操作，必须加载。" |
| speech-campaign-intro-coach | `speech-campaign-intro-coach` |  | "当用户请求演讲、竞选介绍、新生自我介绍、班委竞选、社团面试、答辩、项目推介、课堂发言或模拟问答辅导时，使用本技能。" |
| student-leader-workbench | `student-leader-workbench` |  | "当用户请求班级、社团或学生会的执行产物时，使用本技能；包括通知、活动方案、花名册、会议纪要、任务表、跟进安排或学生干部工作台。" |
| 课堂笔记整理 | `student-organize-lecture-notes` | 上课笔记、录音转笔记、课件整理、预习卡、复习清单 | 把课堂录音或转写、课件/PDF、图片、扫描件、板书、手写笔记和零散文本整理为可追溯的结构化学习笔记，并生成课前预习卡、复习清单和主动回忆题。用于图片 OCR、手写识别、多源课堂资料合并和嘈杂转写修复； |
| 教学配图 | `teaching-illustration` | 板书、思维导图、知识卡、小报 | 面向中小学教师的教学图片生成与编辑技能。适用于课堂配图、板书、知识笔记、手抄报、小报、思维导图、时间轴、教学漫画、科学示意图、课文插画、词汇闪卡、看图写话、校园海报及图片修改。当用户提出画图、生图、配 |
| word | `word` |  | Office Word 的阅读、新建、修改，以及通过图片生成Word。不处理 飞书/豆包在线文档、PDF文件。党政公文、正式文书、商务与项目合同、专利司法等专业领域文书写作或有格式排版要求的写作使用此 |
| xkw-banzhuren | `xkw-banzhuren` |  | 当用户要为中小学班主任事务写、设计或准备文稿时使用，覆盖主题班会、班级活动方案、班级公约、学生评语、谈心谈话提纲与记录、家长会发言、家校沟通、工作计划与学期总结、评选方案、带班育人方略、育人故事十一类 |
| xkw-jiaoshi-fazhan | `xkw-jiaoshi-fazhan` |  | 当教师需要为教研活动、比赛、考核、职称评审、课题与成果奖申报、校本研修或成长档案准备一份面向同行与评委的专业文稿时使用，覆盖说课稿、教学反思、听课评课、论文选题与提纲、课题申报、课题中期与结题报告、教 |
| 学科网搜资源 | `xkw-teaching-resource-search` | 学科网、课件下载、教案下载 | 当用户要「找、查、搜、下载、推荐」学科网上的现成教学资源时使用，覆盖课件、PPT、教案、教学设计，以及学案类的导学案、学习任务单、知识清单、实验报告单，作业类的同步练习、单元卷，试卷类的普通试卷、真题 |
| K12 出卷 | `yoyoai` | 优芽、K12试卷 | 专注于K12教育资源领域，精准搜索全国各地各学科试卷，并支持高效出各类型考试试卷。 |
| Android 构建排障 | `android-native-build-debug` | Gradle、WebView、打包 | "用于 Android 原生或混合应用出现 Gradle、NDK、Manifest、WebView、ABI 构建错误或运行崩溃，且用户提供工程、日志或报错证据的场景。不用于刷机、解锁、绕过设备安全或缺 |
| API 测试 | `api-testing` | 接口测试、契约测试 | 基于接口契约、现场请求响应和源码，设计或执行 API 测试，分析边界、身份会话、重试、并发与状态一致性问题，交付可复现用例、可运行测试和有证据的缺陷报告。适用于接口未定的业务测试设计、指定环境黑盒回归 |
| Docker 排障 | `docker-env-troubleshooting` | 镜像、容器、端口、挂载 | "用于 Docker Desktop、dockerd、镜像、容器、端口、挂载或配置加载出现明确报错或异常，且用户能提供日志、截图或命令输出的场景。不用于 Kubernetes 集群治理或无 Docke |
| 单元测试 | `doubao-coding-develop-unit-tests` | 补单测、TDD、回归测试 | 当用户要求编写、补充、修复或运行单元测试，进行 TDD、为缺陷添加回归测试，或提升指定代码的单元测试覆盖率时使用。适用于函数、方法、类、组件、模块、包或代码变更；不用于端到端测试、完整集成测试、性能测 |
| 故障诊断修复 | `doubao-coding-diagnose-and-fix-bugs` | 报错、崩溃、构建失败 | 在已有代码出现报错、崩溃、错误结果、测试或构建失败、回归、环境差异或间歇故障时定位根因，并在用户要求修复时实施原因级补丁。新增需求或有意改变既有预期改用功能开发；正确预期尚未确定时先澄清或设计；纯审查 |
| 性能优化 | `doubao-coding-optimize-performance` | 延迟、吞吐、内存、基线 | "当任务的裁决标准是可测量的性能指标（延迟、吞吐、CPU、内存、I/O、竞争、启动时间、扩展性）时使用：解释 profile/benchmark、建立可重复基线、定位瓶颈机制、验证单变量优化、建立性能 |
| 作业批改 | `doubao-education-grading` | 批作业、作文批改、批改 | "批改作业或作文：首个工具调用只 Read 本 SKILL.md。附件仅按老师所选路径上传或合成预览，不 Read 原图，不列附件目录或打开同目录文件。技能入口用环境给出的路径或 <工作区>/.ski |
| QA 系统测试 | `doubao-product-qa` | QA、测试基线、Bug 清单 | 将 PRD、原型、网页、接口、代码、测试记录和多轮上下文转成可追踪的 QA 基线、风险用例、执行证据、Bug 与发布判断。适用于 Web/API/App/小程序测试、回归、热修复、测试方案、Bug 复 |
| 参考文献审计 | `doubao-reference-audit` | 参考文献、引文审计 | 用于用户提交论文、学位论文或参考文献清单后，系统审查参考文献真实性、题录准确性、文内—文后对应关系以及正文主张是否得到被引文献支持，并生成专业、清晰、可直接指导修改的论文引用审计报告与飞书文档。用户要 |
| 考试面试训练 | `exam-interview-training` | 模拟面试、面试复盘 | 根据目标考试或面试要求提供诊断、学习计划、练习反馈、模拟训练和复盘。 Use when the user needs 考试备考与面试训练; route out when a hard boundary |
| 考试备考 | `exam-prep-coach` | 备考计划、打卡、复习任务 | "当用户请求大学英语等级考试、考研、考证或课程考试辅导时，使用本技能；包括四六级备考、学习计划、打卡、复习任务或练习记录。" |
| reference-curation | `reference-curation` |  | 整理参考文献，核验 DOI 与元数据，输出带证据、冲突、待核实标记的规范结果与引用草稿；支持 BibTeX/JSON/JSONL 书目整理，不做全文下载、会议纪要、论文代写、绕过受限数据库。 |
| ROS 机器人排障 | `ros-robotics` | ROS、导航、运动规划 | 检查ROS工作区一致性，排查TF、QoS、导航与运动规划集成问题，输出修复方案和回归检查。 |
| SQL 排错 | `sql-diagnose-refine` | SQL报错、慢查询、统计口径 | "用于已有 SQL、执行日志、表结构、DDL 或模型文档，出现方言、语法、字段映射、业务粒度或性能问题，需要定位根因和给出可验证修复的场景。不用于无数据库上下文的从零建模。" |
| 测试质量分析 | `test-result-quality-analysis` | 发布就绪度、回归风险、缺陷分布 | 基于测试报告、失败日志、代码和变更证据分析质量趋势、缺陷分布、回归风险及发布就绪度。适用于测试全过但现场仍异常、重试与跨浏览器失败、覆盖率与 CI 告警、资源阈值超标、缺陷关闭和发布门禁评审；按用户要 |
| verified-image-ocr | `verified-image-ocr` |  | Use when the user asks to extract, transcribe, tabulate, summarize, deduplicate, or analyze text, nu |
| 引用核验 | `verify-and-match-citations` | 查引用、DOI核对、论点找文献 | Use when the user needs 参考文献核验、引文匹配、文献检索补充、DOI核对、摘要提炼、替换引用、论点找文献、PubMed核验或本地PDF文献核查，并需要可审计的书目信息与论点支撑 |
| verify-ocr-table-extraction | `verify-ocr-table-extraction` |  | "用于截图、扫描件或模糊表格图片中的结构化数据需要提取到可编辑表格，并进行低置信标注、行列结构、序号映射和合计核验的场景。纯文本 OCR 或普通图片增强不使用。" |
| verify-pdf-extraction | `verify-pdf-extraction` |  | Use when the agent needs to extract, verify, or complete information from a PDF, scanned PDF, local  |
| AI Agent 工程 | `ai-agent-engineering` |  | 设计、实现和调试 AI Agent、工具编排与浏览器自动化；处理并行审批、断线恢复、失效引用、重复副作用、源码版本兼容及数据质检智能体，交付可运行代码和可复核测试。也用于 Agent 质量、安全、延迟 |
| 可靠性治理 | `cloud-sre-reliability-governance` |  | > 设计和审查云服务的 SLI/SLO、错误预算、线上事故响应、容量韧性、灰度变更与灾备恢复。 适用于线上故障排查、服务稳定性治理、SLO/告警设计、扩缩容、迁移、回滚和容灾方案。 不用于纯代码语法修 |
| 论文评审 | `doubao-academic-evaluator` | 审稿、评审、值不值得做 | 用资深审稿人和导师的眼光，对科研工作做"只看不改"的诊断。两类任务：一是评判研究想法值不值得做（打分、查新颖性、判可行性）；二是论文评审，给文章成稿挑硬伤、判断能不能投。只负责找问题、下结论、给修改方 |
| 代码变更审查 | `doubao-coding-review-code` | Code Review、PR审查 | 审查 MR/PR、分支、commit 范围、本地改动或独立 diff，报告本次变更新引入、激活或明显放大且当前可触发、证据闭合的代码缺陷。用于 Code Review、代码审查、CR；不用于设计评审或 |
| paper-review-assistant | `paper-review-assistant` |  | 从目标期刊审稿人视角评审社会科学论文草稿，支持全文或单节诊断、按需逐节 10 分制评分、目标期刊与相似论文检索比对、P0/P1/P2 修改清单和投稿策略。用户要求投稿前评审、审稿人视角诊断、论文逐章评 |
| 插件创建改造 | `plugin-creator` | 做插件、改插件 | 当用户想创建或修改豆包插件、增加或调整插件功能、调试或提审插件时使用，例如“帮我做个插件”“给这个插件增加一个功能”。也用于分享或导出插件、接收插件分享链接、查询插件版本或审核状态。 |
| 工作台创建改造 | `workbench-creator` | 做工作台、改工作台 | 当用户需要查找、创建、定制、修改、分享或导出豆包工作台，接收工作台分享链接，或调试工作台、提审、查询版本与审核状态时使用。支持根据业务需求搭建工作台，调整已有工作台的页面、模块、内容、布局和交互，配置 |
| build-club-recruitment-kit | `build-club-recruitment-kit` |  | "为校园社团负责人按需制作招新流程、宣传文案、宣讲稿、选拔题、群公告、摊位话术或排班。适用于负责人策划或起草招新物料；不用于报名者备试、企业招聘、非招新运营、图片设计及实际发送或写入外部系统。" |
| campus-club-advisor | `campus-club-advisor` |  | "当学生想探索适合自己的校园社团、核验指定学校的公开社团信息，或为已选社团准备报名与选拔时使用。根据兴趣、互动偏好、可投入时间、技能和目标给出可解释候选；不处理企业求职、升学选校、论文选题、心理测评、 |
| campus-service-navigator | `campus-service-navigator` |  | "当用户请求校园办事指南或校园流程指导时，使用本技能；包括流程清单、所需材料、办事部门联系方式、时间提醒或咨询话术。" |
| college-growth-roadmap-cn | `college-growth-roadmap-cn` |  | 帮助中国高校在读学生把升学、求职、考公考编、职业资格或目标城市准备整理成从当前学期到毕业的路线图，并核验竞赛、证书和关键资格是否可信、值得投入。适合跨学期规划、项目取舍和规划体检；不用于单一政策查询、 |
| doubao-cron-scheduler | `doubao-cron-scheduler` |  | 创建、查看、更新或删除定时任务，包括一次性提醒、周期任务、复杂日历规则、后台监控和多轮编辑。用于用户要求提醒、持续关注、按小时/日/周/月/年运行或管理已有任务。 |
| internship-recruiting-tracker | `internship-recruiting-tracker` |  | "当用户请求实习或校园招聘跟踪、职位描述匹配、截止日期提醒、申请计划、简历差距审查、跟进消息或实习校招提醒时，使用本技能。" |
| navigate-campus-places-and-services | `navigate-campus-places-and-services` |  | "当用户要核实高校校内建筑、办公室、活动或考试地点，或要了解校内事项的办理入口、材料、部门和线下位置时使用。先确认学校及必要的校区、日期或场次，并以当前官方或事务第一方来源核验。仅提供查询和指引，不做 |
| plan-course-registration-cn | `plan-course-registration-cn` |  | 帮助中国大陆高校学生比较本校具体课程或教学班并制定可复核的选课、换课与退补选方案。用于核对培养方案、先修条件、时间冲突、学分归属或操作风险；单独做成绩统计、教师评价、课堂笔记或院校职业规划时不使用。 |
| resume-career-development | `resume-career-development` |  | 基于真实经历优化简历并制定职业发展路径，在用户有简历与职业发展相关需求时启用。 |
| student-campus-purchase-digital-decision-cn | `student-campus-purchase-digital-decision-cn` |  | 帮助将开学用品和数码设备分为现在买、确认后买、可选或暂不买，分配预算，判断旧设备是否续用或升级，或按已核验专业任务比较候选时使用；涉及当前价格、学校规则或软件兼容时先核验，代下单、支付凭据、绕校规请求 |
| student-life-freshman-housing-rental-decision | `student-life-freshman-housing-rental-decision` |  | 为中国大陆高校新生比较校内宿舍、合租或整租，核算住宿成本、制定找房条件，并在看房、催付或签约前识别风险时使用；也处理转租、隔断、未成年人、凭据或代登录等住宿安全分支。只查宿舍事实、实时找房或推荐、代联 |
| student-prepare-campus-registration-cn | `student-prepare-campus-registration-cn` |  | 将中国大陆高校新生的报到须知、录取材料、迎新通知和个人情况整理成可追溯的报到计划、手续卡或材料提醒，核对年份、校区、学生类别、条件事项和通知冲突。适用于本科、专科和研究生报到准备；不用于纯OCR翻译、 |
| 上下文压缩与交接 | `context-graph-compressor` |  | > Compress any conversation into a portable JSON context graph for handoff to a new chat or LLM. Tri |
| doubao-human-signal | `doubao-human-signal` |  | 去除或避免文本中的 AI 味。用于用户强制调用本 Skill，或写作/改写时提到“不要有 AI 味”“不要太假”“真情实感”“有人感”，或对已有文本/上一轮输出反馈“太像 AI”“太空泛”“太模板”“ |
| 技能创建指南 | `skill-creator-for-work` | 写技能、做 Skill | 创建有效 Skill 的指南。当用户想要创建新的 Skill，或更新现有 Skill，以便通过专门知识、工作流程或工具集成来扩展 AI Agent 能力时，应使用此 Skill。 |
| ab-experiment-analysis | `ab-experiment-analysis` |  | 设计、诊断和分析随机对照实验，形成可审计的统计结论与决策建议。 |
| academic-journal-submission-planning | `academic-journal-submission-planning` |  | 围绕论文定位、期刊筛选、投稿准备、流程管理和审稿回复制定可执行方案。 |
| analyze-local-spreadsheet | `analyze-local-spreadsheet` |  | Use when 用户要求读取本地Excel、分析工作簿、识别sheet与表头结构、提炼统计口径、重算汇总指标、核对勾稽关系、批量合并表格、生成处理方案，或输出可追溯结果。 |
| bocha-web-search | `bocha-web-search` |  | Use when the user invokes $bocha-web-search, mentions Bocha Web Search, or asks for current web rese |
| browser-operator | `browser-operator` |  | "Read before built-in-browser discovery, tab selection, navigation, observation or interaction throu |
| business-model | `business-model` |  | Builds a nine-block Business Model Canvas covering value, operations, costs, and revenue. Use when d |
| byted-mediakit-shared | `byted-mediakit-shared` |  | MediaKit 提供现成素材的字幕识别、擦除与压制，视频理解、画质增强与检测、转码、语义分段、人脸打码、抠像及暗水印添加和提取，图片背景移除、瘦身、文字识别、画质评估与人脸打码，音频转码、人声分离和 |
| byted-supabase-mcp | `byted-supabase-mcp` |  | Use the public Volcengine Supabase Streamable HTTP MCP server from any MCP-compatible IDE, agent, or |
| causal-identification | `causal-identification` |  | Select and stress-test causal designs using modern DiD, IV, RDD, synthetic control, shift-share, or  |
| chrome-devtools | `chrome-devtools` |  | Use when the user invokes $chrome-devtools, mentions Chrome Devtools, or requests supported Chrome D |
| clarify-map-then-analyze | `clarify-map-then-analyze` |  | Use when 用户提出工业数据抽取、差异比对、重算排序、参数核验或技术文档结构化任务，且需要先澄清目标、做字段映射与数据源定位、完成口径确认，再重新计算排序、差异比对核验、批量抽取结构化并标注待确 |
| clarify-verify-deliverables | `clarify-verify-deliverables` |  | Use when the agent is asked to generate, edit, integrate, or deliver files/content from user-provide |
| cnb | `cnb` |  | Use when the user invokes $cnb, mentions Cnb, or requests supported Cnb operations. |
| cohort-analysis | `cohort-analysis` |  | 对用户参与数据做队列分析，产出留存曲线、功能采纳趋势、分群洞察。 |
| compare-and-summarize-metrics | `compare-and-summarize-metrics` |  | Use when 用户要求基于多源表格、截图、报告或文档做指标对比分析、经营复盘总结、口径核验、异常原因定位、多表数据汇总、趋势增减说明、报告提炼或数据差异解释时。 |
| computer-operator | `computer-operator` |  | "Read before desktop-app discovery, selection, observation or interaction through omni_device_use on |
| data-analysis-skill | `data-analysis-skill` |  | 面向实证社会科学的数据分析与可复现研究工作流，支持检查面板或截面数据、检索并核验可复现论文、映射分析步骤、生成 Python 与 Stata 分析代码以及整理回归表和学术图表。适用于用户明确要求基于自 |
| data-analysis-standard | `data-analysis-standard` |  | "Structure a product data analysis, metric deep-dive, funnel analysis, or cohort study. Use when ask |
| data-storyteller | `data-storyteller` |  | 将数据表格转化为面向高管的叙事摘要、3-5张图表建议与关键指标解读，支持业务复盘与决策汇报。 |
| 术语一致翻译 | `domain-consistent-translation` |  | Use when the user requests professional translation, bidirectional translation, business communicati |
| doubao-creative-video | `doubao-creative-video` |  | 当用户需要通用视频生成、视频创作、视频提示词规划或文生/图生视频时使用，包括创意视频、长视频规划、产品广告、商品广告、UGC 口播/带货/信息流视频、品牌 TVC、企业宣传片、商务视频、品牌形象片、产 |
| doubao-data-analysis | `doubao-data-analysis` |  | 结构化业务数据分析：附件读取与口径核验、定向筛选、规则/阈值判定、指标异动归因、漏斗/留存/实验分析、经营复盘及可审计报告。当用户提供 Excel、CSV、PDF、图片或多份业务材料，要求查数、判异常 |
| doubao-interpretation | `doubao-interpretation` |  | AI 同传（同声传译）：用户要现在开同传，或要把现场、通话里正在说的话实时翻译时使用；问用法、翻译已有文字、录音转写或会议纪要、闲聊都不开启。也用于查看同传记录与纪要、处理结束与设置类问题。 |
| doubao-journal-format | `doubao-journal-format` |  | 用于对学术论文类 Word/DOCX 文档进行期刊、学校、会议或课程要求的格式排版与修复。当用户需要把论文原稿套用.docx 模板或明确格式规则、或提到论文排版、期刊投稿格式、学位论文格式、会议论文模 |
| doubao-map-moa | `doubao-map-moa` |  | 仅在用户要查位置、地点地址、路线、距离、耗时、过路费、交通方式比较、公交地铁换乘、导航或地图时读取；天气、空气质量、消费推荐、目的地推荐、旅游规划和打车不读。 |
| doubao-multiplatform-rewrite | `doubao-multiplatform-rewrite` |  | 基于用户提供的已有素材（母稿、文章、新闻稿、活动稿、产品稿、报告摘要、访谈素材、口播稿、散乱素材等），改写成可发布的多平台分发版本，标准场景为≥2个平台，有素材的单平台改写也可支持，覆盖微信公众号、短 |
| doubao-official-doc | `doubao-official-doc` |  | 这是一个用于生成政企公文的专项 skill，任务是生成、改写和润色政企场景下的各类正式公文，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关对内对外发文场景，也适用于企业等各类法人主体 |
| doubao-pc-optimizer | `doubao-pc-optimizer` |  | 用户需要清理磁盘垃圾、释放空间、处理电脑卡顿或开机慢、优化 Windows/macOS 性能、提升游戏帧率、生成安全清理脚本，或提到 C 盘满、磁盘空间不足、掉帧、运行慢时使用。 |
| 产品分析 | `doubao-product-analysis` |  | 围绕具体产品、产品想法或存量方案，产出用于产品进入、定位、竞争策略、上市路径、能力建设与路线图决策的证据型分析报告。适用于“值不值得做或发布”“进入哪个细分”“目标用户和市场是否成立”“竞品为何这样设 |
| 学术提案/开题 | `doubao-research-proposal` |  | 用于国自然、国社科等基金申请、开题报告、博士后/人才计划、研究计划书等学术提案的撰写、审查和优化；当用户需要基于已有研究成果形成立项书、区分事实与 AI 建议、检查任务书一致性、补强论证逻辑时使用。 |
| doubao-visual-creative | `doubao-visual-creative` |  | 输出品牌、时尚、空间、包装、文旅 IP、活动视觉等设计企划案，交付高视觉密度 PPT/飞书 Slides（也叫 lark-slide-pro）或飞书文档；也支持只要生图/只要提示词、以及文档载体；延续 |
| doubao-wechat-writing | `doubao-wechat-writing` |  | >- 生成、润色、改写、策划和评估非商业微信公众号文章，并在用户明确要求时上传至微信公众号、保存草稿、发送预览或发表。写公众号稿、标题、排版、配图、文章评估，或要求上传、预览、发布到微信公众平台时使用 |
| dreamina-canvas-cli | `dreamina-canvas-cli` |  | 通过即梦（dreamina-canvas）完成图片、视频、音频与 3D 模型创作及即梦画布管理，涵盖授权、生成、编辑与结果交付，支持文生图、图生图、文生视频、多模态参考视频、首尾帧视频、智能配音、音乐 |
| emr-ai-agent | `emr-ai-agent` |  | Use when the user invokes $emr-ai-agent, mentions the Volcengine EMR AI Assistant, or asks to inspec |
| evidence-gap-mapping | `evidence-gap-mapping` |  | "用于将多份材料与明确清单、表单、JD、政策标准或事实主张逐项比对，输出已齐、缺失、存疑和补正动作。没有明确比较标准或只需一般摘要时不使用。" |
| excel-structured-analysis | `excel-structured-analysis` |  | "用于 Excel/CSV 已由 sheet 读取后，需要定义统计口径、清洗规则、分组汇总、异常检查和可审计结论的场景。单纯表格读写、公式修复或物流专属分析不使用。" |
| experiment-data-analysis | `experiment-data-analysis` |  | 面向实验研究的定量数据分析工作流：先识别组间、基础被试内与标准混合设计，再完成变量映射、假设检查、操纵检验、方差分析、简单效应和中介结果报告；对嵌套、交叉随机效应及实验型潜变量模型仅提供方法选择与模板 |
| experiment-stimulus-designer | `experiment-stimulus-designer` |  | 为社会科学研究生成和审查实验刺激材料，按最小差异原则构建文字情境、视觉方案与回忆任务，并配套条件对照表、操纵检验和预测试建议。适用于研究者编写或核查被试将接触的实验材料；不用于量表开发、实验编程、数据 |
| formal-material-workbench-assistant | `formal-material-workbench-assistant` |  | 在正式材料工作台中处理新建、导入、起草、改写和润色正式材料，或解读用户选中的政策资讯、依据政策撰写材料。识别已确认的写作阶段，按需调用材料准备卡和提纲卡，最终通过豆包原生 Word 交付；按实际来源核 |
| gitee-repositories | `gitee-repositories` |  | Use when the user invokes $gitee-repositories, mentions Gitee Repositories, or asks for supported Gi |
| github-remote | `github-remote` |  | Use when the user invokes $github-remote, mentions GitHub Remote, or requests supported GitHub Remot |
| gitlab | `gitlab` |  | Use when the user invokes $gitlab, mentions the GitLab MCP, or asks to search or create GitLab proje |
| inspect-excel-before-work | `inspect-excel-before-work` |  | Use when 用户要求基于新版Excel或附件做分析、计算、填报、汇总、抽取、回填或导出，并出现“先看表头”“确认字段口径”“核对sheet结构”“样本抽查”“跨文件校验”“模板识别”“发现异常先 |
| lark-approval | `lark-approval` |  | "飞书审批：查询和处理审批待办/已办/实例，搜索可发起审批定义、查看定义详情、发起原生审批实例，以及查询、创建、回复、编辑、删除审批评论。当用户要处理审批任务、查看审批实例、搜索或发起审批、操作审批评 |
| lark-attendance | `lark-attendance` |  | "飞书考勤打卡：查询自己的考勤打卡记录" |
| lark-base | `lark-base` |  | 多维表格：可视化表格数据库与业务系统，可搭建台账/进度/项目/订单/客户/排班等业务场景，具备多表联动、多视图、表单问卷、仪表盘、自动化工作流、行列权限；遇到 /record/ 记录分享链接时使用 |
| lark-calendar | `lark-calendar` |  | "飞书日历：管理日历日程和会议室。查看/搜索日程、创建/更新/回复日程、管理参会人、查询忙闲和推荐时段、预定会议室。当用户需要查看日程安排、创建/修改会议、查询/预定会议室时使用。不负责：查询过去的视 |
| lark-contact | `lark-contact` |  | "飞书 / Lark 通讯录:按姓名 / 邮箱解析成 open_id,或按 open_id 反查姓名 / 部门 / 邮箱 / 联系方式 / 个人状态 / 签名,以及按关键词搜索当前用户可见的机器人 / |
| lark-doc | `lark-doc` |  | 飞书/豆包在线文档（`/docx`、`/wiki`）的阅读、新建和修改以及操作思维笔记，使用此技能。不处理 Office Word(.docx)、PDF文件；创建文档副本走 drive；`/page/ |
| lark-drive | `lark-drive` |  | "飞书云空间（云盘/云存储）：管理 Drive 文件和文件夹，包含上传/下载、创建文件夹、复制/移动/删除、查看元数据、查询权限设置、评论/权限/订阅、标题、版本、飞书文档密级标签（secure la |
| lark-im | `lark-im` |  | "飞书即时通讯：收发消息和管理群聊。发送和回复消息、搜索聊天记录、管理群聊成员（含用户、AE / Agent Employee 和应用机器人）、上传下载图片和文件、管理表情回复、发送应用内/短信/电话 |
| lark-mail | `lark-mail` |  | "飞书邮箱：当用户提到起草邮件、写邮件、草稿、发送/回复/转发邮件、查阅邮件、看邮件、搜索邮件、邮件文件夹、邮件标签、邮件联系人、邮件收信规则、自动回复等需求时使用；仅用于邮件相关意图。不用于云文档、 |
| lark-markdown | `lark-markdown` |  | "飞书 Markdown：查看、创建、上传、编辑和比较飞书中的原生 Markdown 文件。当用户要操作飞书 Markdown 文件，或比较其远端版本及本地草稿时使用。纯本地 Markdown 文件操 |
| lark-meeting | `lark-meeting` |  | "飞书视频会议：查询会议记录与会议产物(纪要/逐字稿/妙记)、妙记搜索/上传/下载/编辑；基于 meeting_id、meeting_no、event_id、note_id、minute_token、 |
| lark-meeting-realtime | `lark-meeting-realtime` |  | "基于会议或关联录音的实时发言、聊天和共享内容回答问题；查询进行中的飞书会议，邀请参会人，发送会中文本/表情，管理会议聊天、倒计时、文档共享、录制、本人麦克风、主持操作及个人笔记。" |
| lark-okr | `lark-okr` |  | "飞书 OKR：管理目标与关键结果。查看和编辑 OKR 周期、目标、关键结果、对齐关系、量化指标和进展记录。当用户需要查看或创建 OKR、管理目标和关键结果、查看对齐关系时使用。不负责：待办任务管理（ |
| lark-openapi-explorer | `lark-openapi-explorer` |  | "飞书/Lark 原生 OpenAPI 探索：从官方文档库中挖掘未经 CLI 封装的原生 OpenAPI 接口。当用户的需求无法被现有 lark-* skill 或 lark-cli 已注册命令满足， |
| lark-task | `lark-task` |  | "飞书任务：管理任务、清单和任务智能体。创建待办任务、查看和更新任务状态、拆分子任务、组织任务清单、分配协作成员、上传任务附件、注册或注销任务智能体、更新任务智能体的主页数据、写入智能体任务记录。当用 |
| lark-whiteboard | `lark-whiteboard` |  | > 飞书画板：查询和编辑飞书云文档中的画板。支持导出画板为预览图片、导出原始节点结构、使用多种格式更新画板内容。 当用户需要查看画板内容、导出画板图片、编辑画板时使用此 skill。不负责：飞书云文档 |
| lark-wiki | `lark-wiki` |  | "飞书知识库：管理知识空间、空间成员和文档节点。创建和查询知识空间、查看和管理空间成员、管理节点层级结构、在知识库中组织文档和快捷方式。当用户需要在知识库中查找或创建文档、浏览知识空间结构、查看或管理 |
| lark-workflow-standup-report | `lark-workflow-standup-report` |  | "日程待办摘要：编排 calendar +agenda 和 task +get-my-tasks，生成指定日期的日程与未完成任务摘要。适用于了解今天/明天/本周的安排。" |
| linear | `linear` |  | Use when the user invokes $linear or asks for workflows supported by the Linear MCP. |
| matlab-workbench | `matlab-workbench` |  | 使用 MATLAB 编写和运行代码、分析数据、审查脚本、排查错误并编写和执行测试。用户要求使用 MATLAB 或处理 .m、.p 文件时使用；不用于 Simulink 模型或没有 MATLAB 连接的 |
| mongodb-database | `mongodb-database` |  | Use when the user invokes $mongodb-database, mentions MongoDB Database, or asks for supported MongoD |
| neon | `neon` |  | Use when the user invokes $neon or asks for workflows supported by the Neon MCP. |
| notion-operations | `notion-operations` |  | Use when the user invokes $notion-operations, mentions Notion Operations, or requests supported Noti |
| official-announcement-guide | `official-announcement-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成政企公文通知文种的专项 skill，任务是生成、改写和润色政企场景下的各类正式通知，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关对内对 |
| official-document-guide | `official-document-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成政企公文的专项 skill，任务是生成、改写和润色政企场景下的各类正式公文，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关对内对外发文场 |
| official-report-guide | `official-report-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成政企公文报告文种的专项 skill，任务是生成、改写和润色政企场景下的各类正式报告，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关对内对 |
| official-request-guide | `official-request-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成政企公文中请示文种的专项 skill，任务是生成、改写和润色政企场景下的各类正式请示，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关对内 |
| official-speech-guide | `official-speech-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成正式政企场景下讲话稿的专项 skill，任务是生成、改写和润色政企场景下的各类正式讲话稿，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关 |
| official-workplan-guide | `official-workplan-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成政企工作计划文种的专项 skill。任务是生成、改写和润色政企场景下的各类工作计划，输出符合机关公文语体和文种规则的正式文本。适用于中国各级党政机关工作计 |
| paper-craft-master | `paper-craft-master` |  | 帮助已有研究问题、论文材料或实证结果的社科研究者诊断、起草与修改中英文实证论文，覆盖信息收集、IMRaD 章节组织、文献与假设论证、结果汇报、讨论及表达润色。适用于量化、实验或准实验论文的全文和单节写 |
| pdf-processing | `pdf-processing` |  | Inspect, extract, OCR, create, merge, split, reorder, rotate, annotate, fill, redact, compress, secu |
| pivot-table-cross-analysis | `pivot-table-cross-analysis` |  | "利用交叉表与热力图对分类数据进行多维度占比分析，适用于奖项分布、绩效评估或市场占有率等结构化数据的清洗与可视化。" |
| playwright-browser-automation | `playwright-browser-automation` |  | Use when the user invokes $playwright-browser-automation or asks for workflows supported by the Play |
| 调研问卷设计 | `pm-survey-designer` |  | / 设计高质量调研问卷。当用户说"设计问卷"、"做个调研"、"帮我出份问卷"、"用户调研"、"满意度调查"、"NPS问卷"、"市场调研"、"需求调研"、"问卷设计"、"survey design"，  |
| 政策解读 | `policy-analysis-guide` |  | 这是一个适配于豆包正式材料写作工作台，用于生成政策和新闻解读的专项 skill，任务是生成、改写和润色供政府、企业和智库使用的各类政策解读研究书面材料。 |
| postgresql-database | `postgresql-database` |  | Use when the user invokes $postgresql-database, mentions PostgreSQL Database, or asks for supported  |
| processon-mindmap | `processon-mindmap` |  | Use when the user invokes $processon-mindmap, mentions Processon Mindmap, or requests supported Proc |
| quantitative-audit-recalculation | `quantitative-audit-recalculation` |  | "用于已有明确数据、公式或业务恒等式，需要重算合计、占比、排序、统计指标或边界条件并输出差异证据的场景。预测建模、领域判断或无公式依据的估算不使用。" |
| read-local-attachments-first | `read-local-attachments-first` |  | Use when 用户要求基于本地附件开展写作、分析、核对、汇总或清洗，尤其提到“读取附件”“本地文件解析”“Excel清洗”“图片转表格”“解压核对清单”“多源材料整合”“解析失败补救”或“结构化提 |
| record-operations-to-skill | `record-operations-to-skill` |  | 当用户要求录制电脑操作演示并生成个人 Skill，录制后要求继续处理，回答生成前的澄清问题，或修改由该录制生成的 Skill 时使用；创建后清楚说明适用场景和调用方式。 |
| research-study-designer | `research-study-designer` |  | 面向社会科学实证研究的研究设计助手，将已明确的研究问题转化为可核验的文献证据、research gap、方法选择、可行性评估及实验/问卷研究方案。适用于论文开题、课题申报、实验序列、问卷模型、样本与分 |
| scale-maker | `scale-maker` |  | 面向已有明确构念与研究场景的实证研究量表查找与测量设计技能，支持判断测量方式、生成双语检索策略、核验原始量表与中文版本、比较候选工具，并规划问卷整合和信效度检验。适用于查找量表、选择测量工具及为既定变 |
| seed-audio | `seed-audio` |  | 用自然语言描述生成目标音频。把一段场景描述（人声对话、环境声、音效、背景音乐等复合音频）一次性生成成音频。当用户描述一个声音场景、要求生成/合成/制作一段音频或声音、给出形如"角色：台词"的对话脚本要 |
| seed-music-doubao | `seed-music-doubao` |  | 用户要写一首歌或纯音乐、改编一首已有歌曲、或用某个演唱声音来唱时使用：先读完本 skill，再按 text_to_music / audio_to_music / voice_clone 的路由调用。 |
| seedance-25 | `seedance-25` |  | 介绍 Seedance 2.5 的视频生成参数。用户指定 Seedance 2.5 或显式调用本 Skill 时使用；实际生成前必须路由 doubao-creative-video，固定使用 seed |
| seedream-50 | `seedream-50` |  | 当用户明确要求使用“5.0”“5.0_flash”“5.0_flash”“Seedream 5.0_flash”生成、编辑、重绘或延展图片时，必须调用此 Skill；负责按照 5.0_flash 规则 |
| simpy | `simpy` |  | Build and validate discrete-event simulations for manufacturing, queues, logistics, capacity plannin |
| spss-analysis-workflow | `spss-analysis-workflow` |  | Use when the user asks for SPSS statistical analysis from data files, Excel, SPSS output, or screens |
| statistical-analysis | `statistical-analysis` |  | Guided statistical analysis for research data - test selection, assumption checking, effect sizes, p |
| statistical-problem-formulation | `statistical-problem-formulation` |  | > Formulate statistical research problems with formal notation, target parameters, assumptions, hypo |
| structured-data-doc-delivery | `structured-data-doc-delivery` |  | Use when 用户要求基于现有资料、附件、Excel/在线表格、文档章节或多源信息完成资料整理成文档、生成报告、表格汇总导出、重写章节内容、事实校验合规、更新在线表格、数据清洗汇总或交付前抽检。 |
| table-record-matching | `table-record-matching` |  | Use when the user needs Excel数据匹配、批量名称映射、主键回填、多字段联合匹配、去重核对、覆盖率统计、未匹配清单或规则迭代修正 across Excel, CSV, or  |
| tencent-cloudbase | `tencent-cloudbase` |  | Use when the user invokes $tencent-cloudbase, mentions Tencent CloudBase, TCB, or CloudBase, or asks |
| todoist-tasks | `todoist-tasks` |  | Use when the user invokes $todoist-tasks, mentions Todoist, or requests task, project, section, comm |
| wolfram | `wolfram` |  | Use when the user invokes $wolfram, mentions Wolfram, or requests supported Wolfram operations. |
| Word 文档处理 | `word-document-processing` |  | "用于本地 Word DOC、DOCX 或 WPS 文件需要读取、转换、OCR、版式敏感编辑或交付前结构复核，且通用 lark-doc 流程需要 Office Word 专项规则的场景。在线文档、纯内 |
| activity-router | `activity-router` |  | 用户发来豆包端内运营活动的口令时使用：先判断命中哪个活动，再按该活动的说明执行。当前活动：同款工作台，口令「豆包豆包，我想要xxx」。不是活动口令的消息不使用本技能，包括普通的创建、修改工作台请求和没 |
| bazhuayu-datahub | `bazhuayu-datahub` |  | Use when the user invokes $bazhuayu-datahub, mentions 八爪鱼 DataHub, Octoparse Data App, or asks to di |
| camscanner-mcp | `camscanner-mcp` |  | "扫描全能王文档处理 — CamScanner 官方 MCP Skill。当用户提到扫描全能王、CamScanner、文档转换、图片转Word/Excel/PDF、PDF转Word/Excel、Wor |
| cover-letter-writer | `cover-letter-writer` |  | 根据简历与职位描述定制求职信，以简历证据匹配岗位核心要求。 |
| doubao-enterprise-search | `doubao-enterprise-search` |  | 查询公司制度流程、企业内部资料及协作信息，定位具体会议、消息或文档，或总结一段时间的工作内容、项目进展时，必须先完整读取本 Skill，再按正文判断检索路径和调用要求。具体场景包括：问题明确或高度可能 |
| doubao-finance-sector | `doubao-finance-sector` |  | "分析股票市场板块的识别、异动归因、热度、阶段、内部结构、主线、产业传导、持续性与历史复盘；当问题需要有截止边界的行情证据链、可比计算、情景或可复现文件时使用。" |
| doubao-headlines-calendar | `doubao-headlines-calendar` |  | 跨平台内容生成、改写、评估和A/B测试标题，并结合账号定位、受众、产能和节点规划可执行的周度或月度内容选题日历。用于爆款标题、多平台标题适配、标题优化、标题拆解、A/B标题、周选题、月度排期、栏目规划 |
| earned-value-mgmt | `earned-value-mgmt` |  | 当用户需要跟踪大型项目的财务进度时使用。当用户提及 “EVM”、“成本绩效指数（CPI）”、“进度绩效指数（SPI）”、“完工估算（EAC）” 或 “项目财务审计” 时，也可使用。 |
| ecom-copilot-product-detail-skill | `ecom-copilot-product-detail-skill` |  | 用于豆包电商商品详情页中的继续追问场景。当用户基于当前商品详情页询问价格优惠、是否划算、尺码规格、材质参数、物流发货、服务保障、评价口碑、差评风险、适用建议、与前序浏览商品对比，或要求基于当前商品做搭 |
| ecom-copilot-search-res-skill | `ecom-copilot-search-res-skill` |  | 用于豆包电商搜索结果页中的继续追问场景。当用户基于当前搜索结果页继续找商品、调整筛选或排序、缩小范围、找平替、找同款或类似款，或追问页内商品详情、优惠、尺码、材质、服务、评价，或查询订单、发起售后时触 |
| game-workbench-cli | `game-workbench-cli` |  | 游戏工程的本机 Hub 命令行（<hub-cli>）用法：实际命令名、保存首个稳定版本与封面、本地试玩验收与对话进度、回执读取，以及旧版模板的云端工具映射与素材请求兼容。执行或准备执行 Hub 命令、 |
| gift-card-redemption | `gift-card-redemption` |  | 查询豆包订阅礼品卡的可兑换状态和套餐，并在确认后完成兑换。适用于查询或兑换豆包订阅礼品卡，支持文本兑换码和上传的二维码图片。不处理购买、退款、订单、优惠券或非豆包礼品卡。 |
| h3yun-dataspeak-agent | `h3yun-dataspeak-agent` |  | 氚云智数（Dataspeak）对话式数据分析技能的调用规范。当用户要求查询、统计、分析某个氚云应用中的业务数据，或把问数结果导出/下载为结构化原生 HTML 报告时使用。封装两个官方 MCP 工具 h |
| h3yun-form-design | `h3yun-form-design` |  | 氚云（H3Yun）设计态（结构）操作：创建/改名/删除 应用、表单（数据表/schema）、字段、表单分组，以及设计缓存刷新。用户说「建个应用」「新建表单」「建数据表」「加个字段」「加一列」「改字段名 |
| h3yun-form-workflow | `h3yun-form-workflow` |  | Use when a user needs to find or operate H3Yun applications, forms, business records, organization u |
| h3yun-subtable-write | `h3yun-subtable-write` |  | 把一批明细数据写入或更新到氚云某条记录的指定子表时使用。触发场景：用户说「更新子表」「把明细写进去」「追加明细」「新增几行明细」「批量改明细」「批量录明细」「把这些数据填到某条记录」「导入表格到明细」 |
| iresearch-ai-surveys | `iresearch-ai-surveys` |  | Use when the user invokes $iresearch-ai-surveys, mentions iResearch AI Survey, or asks to create, ed |
| jianying-create | `jianying-create` |  | 用户说“使用剪映 MCP”或要列出、查找、打开剪映草稿时，先加载本技能。当前任务在云电脑时，直接请用户手动切换到「本地电脑」，暂停搜索和调用剪映工具，也不自行切换执行环境或尝试其他设备。用户提出“剪映 |
| jike-data | `jike-data` |  | Use when the user invokes $jike-data, mentions Jike Data, or requests supported Jike Data operations |
| jinshuju | `jinshuju` |  | Use when the user invokes $jinshuju or asks for workflows supported by the Jinshuju MCP. |
| logistics-workbook-analysis | `logistics-workbook-analysis` |  | "分析物流与供应链表格、台账或已给出的业务数据，完成库存对账、运费复核、配送KPI、合同执行核算及相应业务说明。适用于物流数量简算和多表明细核对；不用于非物流通用表格分析或仅调整表格格式。" |
| octoparse-cloud-scraping | `octoparse-cloud-scraping` |  | Use when the user invokes $octoparse-cloud-scraping, mentions Octoparse, or asks to discover templat |
| people-cli | `people-cli` |  | "当用户需要处理飞书人事、招聘或考勤数据时使用；覆盖 CoreHR 员工、人员档案（工作履历、教育经历、资料附件查询与下载）、组织（部门、成本中心和自定义组织）、入职流程、异动、离职、续约/续签、试用 |
| seastar-game-maker | `seastar-game-maker` |  | 游戏开发与制作：开发 2D/3D 游戏。用户想做游戏、写小游戏、生成可玩的游戏原型，或只说「做个贪吃蛇」「写个双人跑酷」时使用。也适用于按创意、参考图或录像新建游戏、基于灵感改编，以及给已有游戏加玩法 |
| sql-queries | `sql-queries` |  | "将自然语言描述转化为 SQL 查询语句。支持 BigQuery、PostgreSQL、MySQL 及其他方言。可从上传的结构图或文档中读取数据库结构。适用于编写 SQL、构建数据报表、探查数据库，或 |
| study-abroad-program-planning | `study-abroad-program-planning` |  | 规划留学申请、研学路线、选校、材料和时间线。 |
| survey-report-mcp | `survey-report-mcp` |  | Use when the user invokes $survey-report-mcp or asks to create, edit, publish, inspect, report on, o |
| volcengine-alert-operations | `volcengine-alert-operations` |  | 编排单条安全告警从研判、补证到协同和网络止损，并在处置后自动进入验证和复盘。用户要求告警分析、告警研判、事件响应、拉群协同、处置止损、持续跟进或完整运营时使用；除非用户明确要求仅研判，否则研判结束后必 |
| volcengine-vulnerability-investigator | `volcengine-vulnerability-investigator` |  | 具体漏洞问题的统一入口。用户提到可识别的 CVE、CNVD、CNNVD、厂商漏洞编号、漏洞名称或公告，并询问漏洞介绍、原理、影响版本、修复方式、风险、是否应急、是否影响资产、是否误报、是否需要 PoC |
| "vulnerability-poc-verification" | `vulnerability-poc-verification` |  | "当用户希望判断某漏洞是否需要对指定资产做 PoC 验证，或明确要求对已授权单个目标执行漏洞 PoC 验证、复测、查询验证任务结果时使用。" |
| xparse-parse | `xparse-parse` |  | 使用已连接的 TextIn xParse MCP 解析 PDF、图片和 Office 文档，读取 Markdown 或 JSON，批量处理文件，生成 Word、PDF、Excel 导出，并处理密码、额 |
| doubao-answer-with-medical-evidence | `doubao-answer-with-medical-evidence` |  | "健康问题循证咨询，患者或家属提出健康或医学问题时使用，患者提问优先使用本技能，适用于需要围绕相关症状、疾病、检查、用药、治疗或预后问题，结合医学文献进行回答的场景。该技能会使用循证医学的思路全面分析 |
| doubao-biomedical-data-query | `doubao-biomedical-data-query` |  | "生物医学专业人员查询或核对具体生物医学公开记录时使用，包括基因、蛋白、疾病与表型的名称、标识、表达和遗传关联；变异的规范命名、临床注释、肿瘤证据及人群频率；蛋白结构域与复合体、通路、相互作用、药物靶 |
| doubao-clinical-decision-support | `doubao-clinical-decision-support` |  | "循证医学临床辅助决策 Skill。用户需要分析临床问题，解释临床表现，提供循证医学判断时使用，用于针对临床问题，结合病例资料，查阅指南和文献等循证依据，进行科学回答与诊疗决策，进行诊断鉴别、检查路径 |
| doubao-clinical-medication-assistant | `doubao-clinical-medication-assistant` |  | "医生或药师围绕药品进行提问，需要查询药品信息、医保编码，或进行剂量计算、相互作用评估、处方审核点评、医保用药审核时使用本技能，不适用于患者自身用药咨询。综合的诊疗决策改用 doubao-clinic |
| doubao-clinical-summary-briefing | `doubao-clinical-summary-briefing` |  | "医护人员与医学生需要整理生成病历分析总结、临床案例报告、护理总结、工作总结、教学查房等汇报PPT或总结文档，以及医学教师需要完整医学教案、课程教学设计或病例教学准备材料时使用。常规临床诊疗决策用 d |
| doubao-healthcare-verification | `doubao-healthcare-verification` |  | 提供豆包医护专项计划的认证入口。用于用户说“我要参加医护认证”，询问如何完成豆包医护身份认证、从哪里参与，或如何通过认证领取医疗体验会员时使用。 |
| doubao-medical-education-communication | `doubao-medical-education-communication` |  | "医疗工作者撰写或审核医学科普文章、生成新媒体科普图文素材，辅助进行患者沟通和教育时使用。支持医学热点选题、各平台文案、海报、口播稿和宣讲PPT生成。需要具体病例诊疗决策时改用 doubao-clin |
| doubao-medical-insurance-assistant | `doubao-medical-insurance-assistant` |  | "查询中国医保公开政策与数据时使用，包括查询医保药品目录/编码、限定支付条款、地方待遇政策、异地就医规则或相关的公开采购信息。患者或家属的个体用药咨询改用 doubao-answer-with-med |
| doubao-medical-literature-interpretation | `doubao-medical-literature-interpretation` |  | "医学文献解读 Skill。用户上传或提供医学论文、指南等资料的片段、网页链接、DOI、aka 文件链接、PDF、表格或图片，并要求解读、总结、分析、问答或对比时使用；先阅读内容并判断是否属于医学文献 |
| doubao-medical-literature-monitoring | `doubao-medical-literature-monitoring` |  | "医学进展跟踪，查询医学最新研究进展或需跟踪订阅医学领域进展时使用，用于开放式探索医学领域近期的最新进展。当用户提出“查询最新进展、订阅监控进展更新”等需求时，调用该技能跟踪相关医学主题的研究、预印本 |
| doubao-medical-literature-search | `doubao-medical-literature-search` |  | "医学文献检索分析 Skill。用户需要查找临床指南、论文研究，或要求检索主流医学数据库时使用，满足文献检索、领域综述、选题分析、考试学习、方法调研等医学文献场景需求。用于查找指南、共识和研究，或围绕 |
| doubao-medical-literature-translation | `doubao-medical-literature-translation` |  | "医学文献翻译 Skill，面向医学领域文献资料翻译。用于英译中或中译英，覆盖论文、摘要、指南、临床试验、药品资料等医学文献的翻译需求；支持文本片段、指定章节、网页、PDF、飞书文件、文章全文的翻译， |
| doubao-medical-protocol-design | `doubao-medical-protocol-design` |  | 医学科研助手。医护人员和研究者需要选题论证、科研基金申报辅导与申请材料修改、科研问题咨询、研究大纲、研究方案与实验设计、开题或立项等科研报告，以及医学论文撰写、按大纲成稿、参考范文结构写作、润色、修改 |
| doubao-medical-report | `doubao-medical-report` |  | 必须在用户需要医学报告解读时使用。包括：用户上传体检报告、检验报告、检查单、化验单、血常规/尿常规/生化/肝肾功能/血脂血糖等检验检查图片、照片、截图、PDF、文档、表格或文件；用户只发报告图片/附件 |
| pubmed-medical-literature | `pubmed-medical-literature` |  | Use when the user invokes $pubmed-medical-literature, mentions PubMed Medical Literature, or request |
| apocalypse-rules-short-drama | `apocalypse-rules-short-drama` |  | 当用户想策划或创作末世规则类强悬疑短剧时使用，覆盖规则怪谈、无限流副本、时间循环求生、诡异经营、封闭末世游戏等方向。先产出规则判定严密、博弈可验证、容量匹配集数且适配即梦画布的《故事设定稿》，再通过即 |
| doubao-novel-writing | `doubao-novel-writing` |  | 用于网文小说创作、改写、续写、诊断、卖点包装、市场调查和编辑视角分析。当用户需要写或优化开篇、第一章、前三章、章节正文、大纲、设定、人设、CP、情节桥段、简介、导语、投稿文，或要求分析相似网文、研究题 |
| doubao-shortvideo-writing | `doubao-shortvideo-writing` |  | 仅当用户明确需要3分钟以内的短视频分镜、拍摄脚本、逐镜头脚本、storyboard、镜头表、视频脚本表格，或需要把选题、口播稿、文案、产品信息、营销卖点、活动信息、已有脚本改成可拍摄的短视频分镜时使用 |
| fantasy-xianxia-short-drama | `fantasy-xianxia-short-drama` |  | 当用户想策划或创作玄幻、仙侠、修真题材的短剧或漫剧时使用，覆盖废柴逆袭、重生复仇、仙魔虐恋、反派改命、宗门试炼等方向。先产出世界观自洽、境界与战力可量化、核心梗带硬代价且适配即梦画布的《故事设定稿》， |
| jimeng-drama | `jimeng-drama` |  | 商品剧情带货、品牌植入和商品拟人短剧使用电商流程。创作短剧、漫剧或有角色和台词的剧情视频时，从剧本写作、角色与场景设计、分镜预演到视频生成和成片后期，各环节都优先使用本技能，也可单独完成其中一项。可从 |
| jimeng-script-doctor | `jimeng-script-doctor` |  | 面向短剧、漫剧、微短剧剧本做剧本医生诊断与改稿建议，原生适配即梦短剧 MCP 画布。用户提供剧本文件、粘贴剧本文本，或指定即梦短剧画布项目要求「剧本医生」「剧本诊断」「剧本评估」「多维评估」「全剧诊断 |
| reset-redraw | `reset-redraw` |  | 面向短剧视频与图片素材的画风重制、角色/场景替换与跨地区本土化转绘技能，原生适配即梦短剧 MCP 画布。用户要求「重置转绘」「重制转绘」「视频换画风」「短剧转漫/转美式复古/转日漫」「本土化转绘配音」 |
| urban-romance-short-drama | `urban-romance-short-drama` |  | 当用户想策划或创作当代都市爱情短剧时使用，覆盖先婚后爱、契约婚姻、豪门婚恋、职场双强、破镜重圆、年下恋、离婚追妻等方向，不用于古代、年代或乡村题材。先按都市情感规律产出因果严密、人物立体且适配即梦画布 |
| video-upscaling | `video-upscaling` |  | 面向短剧视频与素材的画质超分与清晰度增强技能，基于即梦短剧 MCP 画布完成端到端操作。用户要求「视频超分」「提升视频画质」「视频变清晰」「4K/2K/1080P 超分」「视频补帧」「图片超分」时使用 |

## 工作台（26）

| 中文名 | 稳定 ID | 别名/大白话 | 一句话用途 |
| --- | --- | --- | --- |
| 金融投研工作台 | `金融投研工作台` |  | 面向金融投研，基于公开披露和可核验数据，跟踪市场与行业、解读公告和财报、研究上市公司与基金、搭建估值模型、辅助撰写投研报告与市场简报。 |
| 营销工作台 | `营销工作台` |  | 面向营销增长与经营人群，覆盖营销策划、品牌与内容、电商设计和广告投放。 |
| 创意设计工作台 | `创意设计工作台` |  | 覆盖海报设计、社媒配图、品牌视觉、种草视频等常用技能，用户可随时启动高频任务。 |
| 写作工作台 | `写作工作台` |  | 帮助用户把想法、素材、资源整理成文。 |
| 医生工作台 | `医生工作台` |  | 面向医生，以循证医学思路辅助办公与科研，为专业判断提供循证参考。 |
| 教师工作台 | `教师工作台` |  | 老师，今天有什么教学任务需要帮忙？认证领6个月教师专属会员；1 分钟带你玩转教师工作台。 |
| 高校学生工作台 | `高校学生工作台` |  | 把每一次学习，变成自己的积累；极简对话起屏，无卡片墙与专属侧栏。 |
| 新媒体创作工作台 | `新媒体创作工作台` |  | 帮助非商业内容创作者完成内容创作。 |
| 剧情创作工作台 | `剧情创作工作台` |  | 从人物、冲突到短剧的剧情创作。 |
| 财务行政工作台 | `财务行政工作台` |  | 承担财务与行政日常事务。 |
| HR 工作台 | `HR 工作台` |  | 面向招聘、人事和用人经理的人力资源工作。 |
| 产品项目工作台 | `产品项目工作台` |  | 面向产品经理与小团队负责人的项目推进工作。 |
| 求职发展工作台 | `求职发展工作台` |  | 面向求职者、转岗者和职业发展人群。 |
| 数据分析工作台 | `数据分析工作台` |  | 面向业务人员和分析师的数据分析工作。 |
| 法律事务工作台 | `法律事务工作台` |  | 面向合同辅助审阅与常规法律事务。 |
| 视频组装工作台 | `视频组装工作台` |  | 完成视频从脚本到组装的流程。 |
| 出行规划工作台 | `出行规划工作台` |  | 规划出行方案与行程。 |
| 家居装修工作台 | `家居装修工作台` |  | 面向准备装修和比价的人群。 |
| 游戏制作工作台 | `游戏制作工作台` |  | 面向小游戏开发者和制作团队。 |
| 正式材料工作台 | `正式材料工作台` |  | 卡片简介开头：“先明确写给谁、要说明什么事……”（截屏截断）。 |
| 会计工作台 | `会计工作台` |  | 面向会计、财务人员。 |
| 电商工作台 | `电商工作台` |  | 官方更新日志仅列名称，未给出长简介。 |
| 直播工作台 | `直播工作台` |  | 官方更新日志仅列名称，未给出长简介。 |
| 本地生活工作台 | `本地生活工作台` |  | 官方更新日志仅列名称，未给出长简介。 |
| 编程开发工作台 | `编程开发工作台` |  | 把想法写成代码，把问题追到根因；读懂仓库，定位问题，生成应用，交付可验证结果。 |
| 自建工作台（DIY） | `自建工作台（DIY）` |  | 用户可在工作台页点击“创建”，填写名称，选好常用技能和插件，再补充工作要求与偏好，保存并分享。 |

