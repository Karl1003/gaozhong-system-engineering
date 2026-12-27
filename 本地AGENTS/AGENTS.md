# 高中系统工程 · 工作规则（执行入口）

> L1 执行入口：只留会变的命令、边界和动作。方法正文在 `学业工作台\法\项目指令.md`，目录账在 `应用\docs\目录总账.md`，状态在 `工程现状.md`，子智能体规则在 `智能体团队.md`。规则与事实冲突时以实测为准：先改规则，再改事实记录。

## 开工卡（每次会话）

0. 读 `本地AGENTS\上下文入口.md`：一页拿现状、只读三件、别读清单、当前队列。
1. 读 `本地AGENTS\工作框架.md`（总框架→子框架→小系统工程卡）、`本地AGENTS\避坑清单.md`、`本地AGENTS\决策台账.md` 最新 3 条 + `学业工作台\工作台账\未完成.md`（只看 `[开]`/`[半]`）。
2. 读 `本地AGENTS\现在.md`：与它冲突的活推后。**回声确认**：一句话复述「今天做哪件真事、按哪份清单、怎么算做完」，等用户点头；用户已说连续自主执行时按 `现在.md` 直接推进。
   跨平台接手先读 `本地AGENTS\接管协议.md`，在工程根跑 `pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1`；状态只认仓库文件，平台私有记忆只当缓存。
3. **过票**：让明天哪件真事更快或更省力？答不出不做。
4. **收工记账**：改了哪些文件、删了什么、哪条闸门证明没坏、有无返工；结论进台账/未完成/更新日志，说「下次再说」必须落一行。

## 逻辑可见

任何结论前先给三行，缺一行不算交付：**目的**（为谁、解决哪件真事）／**判据**（可数、可查、可复核）／**证据**（跑了什么、看到什么数字）。
方法根是五步三刀（定边界→拆结构→找接口→看反馈→算权衡；目的论／定义论／层级论），全文见 `项目指令.md` §三。逻辑是验收层，不是开场。
架构与产品类任务再过「学习系统总体设计」：一套本体 · 四台机器 · 一条总线 · 四个面（方案见 `学业工作台\盘点\守中致通-学习系统总体设计与改革方案-v2-20261227.md`、总图见 `学业工作台\盘点\版本预览-20261227\守中致通-系统总图与产品展望.html`）；改动只走五格（阶段包→内容→引擎规则→视图→内核），视图不放规则，自评不计掌握，验证≠确认（能用五步＋周报四数才算确认）。

## 代码纪律

- 用代码实现功能，不写兼容补丁；改到根因，改完删旧路径。
- 后端代码不写注释；前端只在「为什么这样做」无法从代码看出时写一行，禁止复述代码在做什么。
- 同一能力只留一套实现，删死代码；不写死计数（由 `manifest`/`status` 派生）。
- 实用性优先：标准是明天真事更快、后续能继续改，不是架构看起来更完整。
- 能写成脚本闸门的检查不写成文字要求；闸门失败即不可交付。

## 版本与清理

- 文件名不带版本号；版本只写在文件内（标题行/状态块）；磁盘上只留现行件。
- 旧版、旧包、旧截图、旧导出一律进 `归档\YYYYMMDD-主题\`（根内，原 `E:\高中系统工程\归档` 已并入），归档件不作入口；每次收尾必须删临时件，删前确认档案位，删后复核。
- 存量带版本号文件不批量改名；**单根约定（2026-12-18）**：唯一工程根 `E:\高中系统工程`，资料区 `数据收集\`、归档区 `归档\` 均在内置；不得再建 `E:\高中系统工程-xxx` 兄弟目录。总则见 `本地AGENTS\主线与支线.md`。

## 产品定位与边界

- 唯一产品 `E:\高中系统工程\学业工作台`；唯一形态「三位一体」（知识库／建设区／工具箱）；本地工作台，不是网站。`网页版/` 只是部署导出副本，不作为本地运行目录。
- **启动只服 `应用/`**：`学业工作台\启动学业工作台.cmd` → `start-app.ps1`（8772 静态服务 + 8090 工具箱）；改源码后本地可见。
- 验收：① 打开三次以内能开始第一件真事；② 空料（3 板块／10 卡／5 题）也能跑通；一次考试周期一轮迭代，用真实使用数据对账。
- 范围：高中六科（必修、选择性必修、选修）全部在长期涉猎与覆盖范围内，不只做必修一；当前阶段先把必修一／必修上深化完善，沉淀 Skill 与工作流、用数据反馈迭代后再按批次拓展必修二、必修三、必修四、选择性必修与选修。已有非必修一内容与另册保留、后续逐步完善，不删已有积累。湖北武汉新高考全国卷口径。数学阶段范围以人教A版（2019）必修第一册为主，人教B版仅方法补充、不进教材目录/节归属/范围判定；语文必背以 `应用/contracts/curriculum-policy.json` 为单一源（必背考查篇目按统编册次归并，教材同步/课标选修与教材其他篇目单列，数量由数组派生、不写死），改口径须过 `check-policy`。
- 目的A（提分、做真事）为主；目的B（skill、自动化、开源）是其沉淀，不单独立项；不做讲义、题海；必修一未深化前不抢跑铺非必修一内容。
- 自产题库整体隔离于 `content/quarantine/quiz/`（1,123 题 + 99 条板块题组）：只作统计参考，不得作为练习、押题、答案依据或推荐，不回流活动区。活动区练习为 `content/quiz/` 真实题库（2026 湖北高考、思想方法导引例题、教材原题；1,327 题，14 分片按需加载；源由 `extract-quiz.mjs` 抽取、`validate-content` 校验、`build-quiz` 投影）。禁止自造题；新增题源须真实、对齐湖北卷口径并过闸门。
- **桌面版可用性红线（2026-12-24 用户要求）**：正式安装版 `D:\Apps\守中致通` 是只读生产，用户数据 `D:\Data\ShouzhongZhitong` 不得动；施工期间只改 `应用/` 或收件箱，禁止覆盖、重装、改安装目录。全部修改完成并通过构建、28 项闸门与验收包后，且用户明确要求更新时，才允许先备份、退出进程、用 `scripts\build-desktop.ps1` 生成安装包覆盖安装并启动实测；失败恢复旧版。日常使用只认桌面「守中致通」，`启动学业工作台.cmd` 只是开发预览。
- **上线包硬规则（用户 2026-12-19 强调）**：用户未明确要求「给上线包／出包／重新打包」时，不得生成、重建、重打、替换或交付上线包（含 zip、上线交接及同类发布产物），也不得运行 `build-web.ps1`；只在用户当次明确要求时出包，不得拿「上次要过」「版本收口」当理由。线上部署只在用户明确要求时执行，每周最多一次；手机版只在用户明确要求时处理；不自动部署。
- `E:\Desktop` 不是输入源；要取料按 `料\知识资产\桌面消化\消化报告.md` 回指取单件，取完记一行。

## 工位、子智能体与外包

- 对话即工位，文件即真相；结论不落盘不算完成。工位边界见 `本地AGENTS\对话分工表.md`。
- 主线（本对话，协作工位）：唯一可改 `应用/`、`content/`、`本地AGENTS/`；负责架构、面板、显示、数据与料调动、桌面应用化、构建、闸门、验收合并、发版、定规则。线路分四层：仓库主线/支线/归档线、四条产品接入线（内容／人机连接／资源／架构与法治，`contracts/line-integration.json`，`entry` 只是准入边界）、协作工位线；总图见 `本地AGENTS\主线与支线.md`。
- 分线／子智能体：只读或出料，不改产品、不跑构建；产物落 `收件箱\<日期-主题>\` 并带 `manifest.json`，三行回执。规则唯一源 `本地AGENTS\智能体团队.md`；名册与复用编号 `工作台账\智能体团队名册.md`。
- **Skill 写入权**：任何对话/分线均可把自产 Skill 写入 `本地AGENTS\.skills\<name>\`（必须含 `SKILL.md`，脚本放 `scripts\`），并在 `工作台账\智能体团队名册.md`「项目技能登记」追加一行；不另建技能名册，写入后跑 `skill-packager --validate`；仍不得改 `应用/`、`content/`、法条历史与别人目录。
- **复用优先**：同一主题已有协调员/子智能体先 `send_message` 复用其 agent id，禁止每轮另起同名；每条用户请求主线只创建一个协调员；旧会话只知名称没有 id 时先向用户要 id，不重复新建。
- 模块分工：以 `应用\contracts\module-ownership.json` 为准；`src/modules/*.js` 一文件一包；`app.js`、`modules.index.js`、`data.js`、`styles\increments.css`、`content/**`、`scripts/**` 只由主线改。
- 外包优先：可判定、边界清楚、只读回稿的活先考虑外包（百度搭子可频繁外包）；派单与转交台账按 `本地AGENTS\.skills\waibao-dispatch\SKILL.md`。
- 内容生产/评审归内容线等产品接入线，产品代码归主线；四条接入线不是仓库支线，唯一写者仍是主线；同一批内容同一时间只有一个执行者。

## 构建与闸门

工作目录 `E:\高中系统工程\学业工作台\应用`：

```powershell
pwsh scripts\build-all.ps1                    # 按 contracts/build-dag.json 重建（16 节点）
pwsh scripts\build-all.ps1 -VerifyIdempotent  # 构建 + 两次产物哈希比对
pwsh scripts\check-all.ps1                    # 28 项闸门，末行 FAIL 0 才可交付
.\scripts\build-web.ps1                       # 仅用户明确要求部署导出包时运行
```

工程根自动巡检（不自动部署、不处理手机版）：

```powershell
pwsh 本地AGENTS\工具\auto-run.ps1 -Mode all      # 按 auto-plan 条件触发周/技能/源码/日检
pwsh 本地AGENTS\工具\auto-run.ps1 -Mode report   # 看状态与指纹
```

`料` 更新后重刷考试事实层：在 `学业工作台` 目录运行 `node content\scripts\extract-exam.mjs`。

- 闸门目录唯一源 `contracts\gate-catalog.json`，执行顺序看 `scripts\check-all.ps1`；现行 28 项。红项先修根因，不抬阈值；`check-payload`／`check-budget` 的体积与解析耗时只作性能观察（阈值单一源 `contracts\performance-observation.json`，超观察线报 WARN 不阻断），桌面应用不设网站式字节硬上限。`build-config.ps1` 构建期同步校验 `config/skills.json`/`workflows.json` 与项目 Skill 格式；新增能力先登记 `config/skills.json`，工作流只引用 id。
- 生成物不手改：`src/data.js`（约 612 KB）、`data/subview/*`、`data/card-book.js`、`data/quiz-index.js`、`data/quiz/*` 等由 `build-*` 生成；旧 `data/quiz-bank*` 不再生成，自产题隔离不回流。改内容改 `content/`，改口径改 `contracts/`，改考试资料改 `料` 后跑抽取。
- `check-generated` 校验三份文档版本头：`本地AGENTS/现在.md` 前 24 行、`学业工作台/更新日志.md` 前 24 行、`本地AGENTS/工程现状.md` 前 16 行须含当前版本；改这些文件保留版本号。
- 启动器：`启动学业工作台.cmd` 唯一桌面入口；`.cmd` 必须 CRLF 无 BOM 纯 ASCII；`.ps1` 必须 UTF8 带 BOM。
- 改外观先读 `应用\docs\风格契约.md` 与 `对象连接总表.md`；改模块读 `应用\docs\模块化标准.md`；改契约读 `应用\contracts\module-contract.json`。

## 目录与文件

- **工程化（含代码优先，2026-12-23 合并）**：狭义架构与功能 100% 由代码呈现（页面/路由/交互/图表/动效/流程/闸门），广义产品至少 80% 功能与呈现靠代码；非代码只允许原料（教材/题库/采集卡/图片/音频/台账），原料必须经代码构建与闸门后才进产品，禁止用截图或静态文档冒充功能。详见 `本地AGENTS\主线与支线.md` 与 `学业工作台\应用\docs\五项原则执行清单.md`。
- 顶层目录职责与编辑边界只认 `应用\docs\目录总账.md`；仓库/Obsidian 目录口径认根 `目录树.md`；主线/支线分工认 `本地AGENTS\主线与支线.md`；工程规划现行入口与历史边界认 `学业工作台\规划\治理索引.md`；改结构先改账。
- 唯一源：知识库 `源\知识库\index.html`；建设区 `源\建设区\建设区.html`；工具箱 `工具链\巧传成范\site\index.html`（`127.0.0.1:8090`）；八台 `子台\` + `子台数据\`。`#toolbox` 在工作台内嵌 `toolEmbed` iframe（`?embed=1`），不跳独立站。
- 新对话、新工具、新资料先落 `学业工作台\收件箱\YYYYMMDD-主题\`，带 `manifest.json`（`target`: knowledge/toolbox/build/app），由主线统一接入；不直接改旧工具箱，不另起产品目录。
- 决策台账 `本地AGENTS\决策台账.md` 唯一，只追加不删旧；旧决策被推翻时在原条目标「已撤销」再写新条。追加：`python 本地AGENTS\.skills\project-memory-keeper\scripts\append_decision.py --title "..." --decision "..." --reason "..." --files "..."`。
- 学习补录走 `study-backfill`（`append-note.mjs` → `工作台账\学习记录\记录.jsonl`）；学习速记在浏览器 `wb-quick-notes-v1`；补录不改产品。
- 过程证据只留 `规划\盘点\交接\全景图\工作台账\`，不作入口；`本地AGENTS\.skills\` 是项目技能源，不按过程件清理。

## 项目技能

Skill 源 `本地AGENTS\.skills\`；未自动加载时直接读对应 `SKILL.md`。

- 操作入口：`gaozhong-system-workbench`（开发/构建/排障/目录定位）、`workbench-fx`（外观动效，带 `check-fx.mjs`）、`workbench-bridge`（桥接）、`workbench-usability`（页面实用性/人性化契约，带 `check-usability.mjs`，改任何页面或操作前先读）、`workbench-evolve`（复盘、扫描提案、受控变更与回滚）。
- 工程自动化：`engineering-playbook`（工程经验与交付手册）、`workflow-automation`（能力注册表、工作流与条件自动运行；先看「技能与工作流选择表」）、`skill-packager`（项目 Skill 校验、分包打包到 `发布/技能包/`）、`workspace-upkeep`（清理废料、归档旧件、压缩上下文、更新现状）、`topic-build`（内容线专题生产）。
- 通用教材处理（不属于工作台产品技能，不进自动巡检）：`textbook-symbols`（符号清洗）、`textbook-figures`（教材配图抽取回插）。
- 规则/内容：`gongkai-hexian`（开工法治三件套）、`project-memory-keeper`、`legislation-drafting`、`study-backfill`、`waibao-dispatch`、`workbench-content`。
- 五项原则：`principle-practicality / systematic / modularity / integration / engineering`（模块化含小型化，一体化含集成与统一，工程化含可执行单一源；原 `principle-minimalism`、`principle-unification`、`principle-codeification` 均已合并退场）；反馈改哪条先读哪条。
- 外部平台与资源参考（资源线，非产品技能；原型/说明不参与产品构建）：`platform-library-lookup`、`platform-skill-router`、`platform-resource-archivist`、`platform-workbench-blueprint`、`platform-skill-craft`、`resource-preset`；索引与模板在 `数据收集\README.md`、`数据收集\平台资源库\_架构模板库\`、`数据收集\技能库\`（本地平台无关，任意模型直接读）。**找任何技能/工作流/插件先过 `platform-skill-router`**：统一总目录 412 条（项目技能 37／平台技能 263／工作流 18／产品命令 41／插件 27／工作台 26），按中文别名、英文 ID 或 0 选题—6 复盘阶段定位并返回入口；人读版 `本地AGENTS\能力总目录.md`。

## 仓库与库（GitHub + Obsidian）

- 一个根两工具：`E:\高中系统工程` 同时是 git 工作区与 Obsidian 库；不建第二份副本、不双写。
- GitHub：`Karl1003/gaozhong-system-engineering`，公开，`main`。提交时机 = 一轮做完 + 28 项闸门 FAIL 0 + 构建通过；提交信息 `M5Dxx：动词短语`，正文写闸门数字；推送 `git -c http.version=HTTP/1.1 push origin main`（失败重试 3–4 次；`index.lock` 等几秒再来，不删锁）。
- **改动即存档（2026-12-27 用户要求）**：每完成一轮改动，立刻只 `git add` 本轮改动路径并 `git commit`（不 `git add -A`，不代提交他人未提交改动）；提交信息写「改了什么 + 验证结果」；回执带 commit 短哈希。
- 入库只放源、法、账、文档与脚本；`料/`、`数据收集/`、`归档/`、`网页版/`、`发布/`、`本地工程总集/`、`.app-profile`、`入口/启动日志.txt`、`.obsidian/workspace*.json` 不入库；永不入库密钥/令牌/账号/本机绝对路径（`check-paths` FAIL 清零，白名单写 why）。交付件留证进 `归档\`。
- Obsidian：库根=项目根；附件 `总档案\附件`；新笔记 `学业工作台\收件箱`；索引排除 `料/数据收集/归档/网页版/发布/本地工程总集/node_modules`；内链用 `[[双链]]`；库配置入库，`workspace*.json` 不入库；目录改名另立迁移。
- 多工具同步（2026-12-20）：工程根同时挂 GitHub、Obsidian、VS Code（`.vscode/tasks.json`）、CodeBuddy（`CODEBUDDY.md` + `.codebuddy\rules\project.md` 指针）、GitHub Desktop、桌面快捷方式与 Notion 导航索引（只作导航，不作事实源）；只维护一个根，不建第二副本。公开说明只认根 `README.md` 与 `CONTRIBUTING.md`；工具明细见 `本地AGENTS\主线与支线.md`。
- 收尾三条：`git status --short` 只余本轮该提交文件；`git log --oneline -1` 与 `origin/main` 对得上；`git rev-parse HEAD` 与 `origin/main` 相等。
- 换机跑 `本地AGENTS\工具\配置另一台机器.ps1`，以 GitHub 为唯一同步点。子智能体默认看不到本机 `E:\高中系统工程`，不派「改本机文件、跑本机闸门」的活。