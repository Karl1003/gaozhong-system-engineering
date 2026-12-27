# 工程现状 · 6.0.1-M5D178（2026-12-26）

> 唯一现行工程状态件。**只写现行事实，版本史只留最近两级**；更早历史见 `学业工作台/更新日志.md` 与 `本地AGENTS/决策台账.md`。计数、行数、体积以 `应用/status.json`、`content/manifest.json` 与当次脚本输出为准，本文件不复制易过期数字。

## 一句话

面向高中自学的**本地学习工作台**「守中致通」：一个外壳承载三台并列系统——**解行相应**（学习运行）／**巧传成范**（工具执行）／**法依程式**（治理演化）。长期覆盖高中六科全学段（必修、选择性必修、选修），当前阶段优先把**必修一／必修上**深化完善，再按批次拓展后续册次；已有非必修一内容保留并逐步完善。湖北新高考Ⅰ卷口径，语文必背按全高中课标 60 篇必背考查清单（工作台全文 60/60），只做桌面版；桌面应用不设网站式字节硬上限，体积与耗时只作性能观察；线上静态页仅作可选出口，未明确要求不部署、不出上线包。当前 6 科 43 个知识板块；活动卡片 1,670 张、另册 261 张（数学阶段另册）、未归类 16 张，总卡 1,947 张；真实题库 2,072 题（17 个按需分片）；术语 656、模型 88、方法 18、工具 21、专题 20、配图 214、资源 211。

**版本 `6.0.1-M5D178`（2026-12-23）**：发布口径校准与线上部署包收口——修正发布说明线上版本（实为 `5.2.0-M5D169`）与本地版本过期记录；同步五项原则口径、`check-all` 计数与接手状态；按用户明确要求生成 `6.0.1` 一源多站上线包、交接说明与发布卫生校验结果。**2026-12-26 改革进展**：T-044～T-066 已落地（T-064 前 `check-all` 27 项 FAIL 0；T-065 更新为 28 项，仅并行线 `dev-quality-kit` 未入 `skill-packs.json` 1 FAIL）——T-047 将语文必背按全高中 60 篇课标清单校正；T-048 立「基底与配乐保留基线」（轨道控制/苏维埃波双核心基底＋古典/苏俄金曲分基底 BGM 保留，外观与音频零改动）；T-049 清理 14 个 Electron 测试 profile（约 265.9 MB）与运行日志并修复过期路径与口径；T-050 H 组二期助手 UI 与 815 题准入映射；T-051～T-058 完成 K-01 四包合并、LAB 系统建模/器材/三维模型、P-02 阶段 B、平面模型接化学/生物页与应用侧实验室契约 v3；T-059 滴定真值改会话参数；T-060 实验室路由与版本口径收口（`plugin.json` 3.3.9、`#planar` 深链、版本一致断言）；T-061 全工作台口径与停点对齐；T-062 Electron 真渲染核心流程巡检并交付 `学业工作台/盘点/改革成果验收清单-20261226.md`（10 组核心断言全过）；T-063 过期指向与碎屑清理第三轮；T-064 从现行五册教材补齐 34 篇原文（当时全文 50/60）；**T-065 架构层升级＋课标补充十篇**：模块契约升 v2（56/56 补齐 owner/layer/slot/failState/retire/version/entry，owners 五类与层 S1–S6），新增 `contracts/panel-slots.json`（16 组）与 `scripts/build-architecture.mjs` 生成 `src/view-registry.js`、`data/architecture.js`、`data/panel-slots.js`、`data/module-contract.js`（替换过期 v1），`modules.index.js`/`router.js`/`dash-layout.js` 运行层去手写清单，法依程式新增「契约实时架构总览」，构建 DAG 16 节点、闸门 28 项（`check-architecture` 24 项），语文必背按用户授权从课标附录 1 与权威古籍版本补录余 10 篇，工作台全文 **60/60**；同时清理 `build-capability-registry`/`check-usability` 对旧 `modules.index.js` 的解析依赖与活跃文档 15 节点/27 项/50/60 旧计数。**T-066 巧传成范 18 面板拆分（U-99 收口）**：`site/index.html` 225,501→28,877 字节，18 个 `.panel` 拆入 `site/panels/panel-*.js` 并在原脚本前按序装配，`check-architecture` 增 5 项至 29 项、`check-modules` 增防回落断言，Electron HTTP＋`file://` 实测 18 面板/17 tab 切换与懒加载重库全 PASS。用户 19:29 明确主线聚焦整个守中智通改革、实验室主要由专项线负责；当前停点：T-044～T-066 已落地，等待用户审阅 T-065/T-066 架构成果与验收清单，OK 后再更新守中致通；不打包不部署不动安装版与用户数据。前承 **6.0.0-M5D177** Windows 桌面版 6.0.0 落地：Electron 薄壳 `学业工作台/应用/desktop/`（`main.js`/`preload.js`/`settings.html`/`package.json`），不重写现有单源页面，固定 8772 本地服务加载 `学业工作台/应用`；NSIS 安装包 `守中致通-6.0.0-setup.exe`（116.4 MB）已构建并静默安装到 `D:\Apps\守中致通`，桌面/开始菜单快捷方式与卸载项已核验；数据目录固定 `D:\Data\ShouzhongZhitong`，首次运行已迁移旧 Edge 应用窗口 40 个 localStorage 键与 IndexedDB，`WBDesktop` bridge、设置窗口、托盘/关闭到托盘、开机自启（HKCU Run）、单实例、全局快捷键 `Ctrl+Alt+S`、系统通知（含到期复习提醒）、备份/恢复、退出释放端口均已接线；`应用/scripts/build-desktop.ps1` 可复现构建（本地 Electron 目录 + 镜像工具缓存，不自动部署、不出上线包）。安装版 CDP 验证标题/桥接/版本/数据目录/设置窗口均正常。前承 **M5D176** P5 收口（备课包、命令面板学习动作、本机指标报告、`check-learning` 37 项）与 M5D175 P4 收口。

## 结构与边界

| 层 | 现行事实 | 单一源／位置 |
| --- | --- | --- |
| 根与线路 | 单根 `E:\高中系统工程`（唯一 Git 仓库与 Obsidian 库）。主线聚焦架构、面板、显示、数据与料调动、桌面应用化；外观线、法治线、题库线、架构线并行，各有台账与交接 | `AGENTS.md`；`本地AGENTS/主线与支线.md` |
| 跨平台接手 | 重启包、接管协议、上下文入口、接手卡、现在、工程现状、决策台账、接管体检；多平台入口文件只指向 `AGENTS.md` 与接管协议 | `本地AGENTS/`；`接管体检.ps1` |
| 产品外壳 | Windows 桌面软件（Electron 薄壳，安装于 `D:\Apps\守中致通`，数据目录 `D:\Data\ShouzhongZhitong`，托盘/自启/单实例/快捷键/通知/备份）；单入口工作台；三台并列侧栏；解行相应／巧传成范／法依程式；总览、知识、专题、题库、方法、工具、实验室、工程库等视图；生成页 12 条 `#` 路由 + 模块内页 | `学业工作台/应用/`；`desktop/`；`index.html`；`src/app.js`；`src/tri-rail.js` |
| 服务底座 | 五项原则：实用性、体系化、模块化（含小型化）、一体化（集成＋统一）、工程化（含可执行单一源、可逆性）；样式令牌、主题/基底、声音、状态键、模块契约、三桥契约 | `contracts/*.json`；`src/modules/*.js`；`styles/` |
| 内容层 | `content/` 为唯一内容源：知识板块/卡片、术语、模型、方法、工具、专题、考试事实层、题库、配图与资源、技能；`料/` 仅只读原料，`数据收集/` 原始采集只读，`归档/` 历史只读 | `content/contracts/*`；`content/manifest.json` |
| 卡片范围 | 必修一卡片按 `examScope.cards` 分 in/out；当前 SX 活动 200／另册 261；越界卡另册保留不删卡、不入活动板块与按册视图；人教B版仅方法补充＋教材习题来源，`base/bpath` 只作来源定位，不参与目录与范围判定。活动卡按册全量归位（1,670/1,670），每卡在 `card-book.js` 带规范化 `volume` 字段，`build-card-book` 强制校验覆盖与 policy 一致 | `应用/contracts/curriculum-policy.json`；`content/knowledge/out-of-scope/SX.json`；`应用/data/taxonomy/`；`应用/data/card-book.js` |
| 专题层 | 20 个 active 专题存结构、面/注/深、引用与缺口，不抄正文、不建第二题库；题库自产隔离，`refs.quiz` 必须为空；`SX-T-SJ`（三角函数与解三角形）与 `SX-T-XL`（平面向量）含必修二内容，超出当前范围，待用户裁定归档或改写 | `content/topics/`；`应用/scripts/check-topics.mjs` |
| 考试事实层 | 27 条答题格式、396 条考点辨析、68 张知识表，四科闸门由 `check-policy` 校验；范围分栏与考点组挂板块已落（M5D158/M5D161），余卡级考点映射、SX-K02 与 4 张 boundary 知识表、7 条格式待教材逐条核定（U-90） | `content/exam/`；`应用/contracts/curriculum-policy.json` |
| 真实题库 | 2,072 题 / 17 个按需分片 / 5 个来源：2026 湖北高考 163、2025 湖北高考 5、思想方法导引例题 919、教材原题 245、人教B版教材习题 740（OCR 摘录，逐题标 `edition/sourceTitle/sourceRef`，以课本原题为准）；按核心素养与知识板块归并，练习页会从题库抽题 | `content/quiz/manifest.json`；`data/quiz/` |
| 方法与工具 | 18 个方法（六科方法模型）、21 个工具/子台（含数学实验室、模型台、实验台、方法台、路径表、思维导图、母题册与解题台）；工具经 `tool-index.embed` 内嵌 | `content/methods/registry.json`；`content/indexes/tool-index.json` |
| 法依程式 | 宪法方向型（L0，v3.0）+ 7 部下位法 + 14 类法依程式口径模板（命题/法律/原则/判据/条例/办法/决策/细则/规格/判例/解释/意见/批复/指导案例）；法治执行器含首复审、法治测试 9 组、合宪自检 SC-01~05 | `学业工作台/法/` |
| 构建与闸门 | `build-all.ps1` 16 节点、344 产物（幂等校验 SHA256）；`check-all.ps1` 28 项（含 2026-12-26 T-065 新增 `check-architecture` 架构层单一源，T-066 后 29 项）；`check-budget`／`check-payload` 的体积与耗时只作性能观察（阈值单一源 `contracts/performance-observation.json`，超线 WARN 不阻断），题库不内联与分片完整性仍为硬闸门；另有 `check-policy`、`check-topics`、`validate-content`、`check-render`（37 路径）、`check-modules`（五项原则 5/5，工程化含可执行单一源）、`check-numbers`、`check-generated`、`check-sound`、`check-usability`、`check-learning`、`check-relations`、`check-export-ui` 等 | `应用/scripts/`；`contracts/build-dag.json`；`contracts/gate-catalog.json`；`contracts/performance-observation.json` |
| 技能与自进化 | 项目技能 37 个（含五项原则 `principle-*`、`workbench-fx`、`workbench-bridge`、`workbench-content`、`workbench-evolve`、`workspace-upkeep`、`platform-skill-router` 等）；统一能力总目录 412 条（项目 37／平台 263／工作流 18／产品命令 41／插件 27／工作台 26），平台技能吸收 109 核心/99 借鉴/31 备用/24 留档；分包 6 组（核心 14 / 内容与学习 6 / 教材处理 3 / 平台资源线 6 / 质量原则 7 / 实验室 3，分组可重叠）；`evolve-scan` 观测→提案，`apply-skill-change` 受控应用/回滚 | `本地AGENTS/.skills/`；`本地AGENTS/能力总目录.md`；`本地AGENTS/skill-packs.json`；`工作台账/进化扫描.json`；`数据收集/平台资源库/豆包工作/09-工作台专项资料/技能吸收与分阶段路由/` |
| 线上与交付 | 线上静态页：`5.2.0-M5D169` 已由用户交 TRAE 部署并验证（`/VERSION`、`/sites.json`、总站、`/workbench/`、`/lab/`、`/tools/`、旧地址过渡页均 200）；本地 `6.0.1-M5D178` 已按用户明确要求生成上线包与交接说明（未部署）；Windows 桌面版 `6.0.0` 已安装到 `D:\Apps\守中致通`（6.0.1 安装包已在 `发布/桌面安装包/`，待用户看完成果 OK 后再更新覆盖，本轮不重建不覆盖）；手机版搁置只做桌面；上线包只在用户明确要求时生成，不自动打包 | `学业工作台/发布/README.md`；`学业工作台/发布/`；`学业工作台/应用/desktop/` |

## 当前开口与下一动作

- **U-100（已关）学习运行总架构**：P0–P5 全部落地（总方案见 `学业工作台/应用/docs/学习运行总架构.md`，关系索引 58 节/173 题型/挂题 815，备考/备课/指标报告/命令面板均已交付）；转入日常运行观察与按反馈修订。
- **U-101（已关）Windows 桌面版 6.0.0**：Electron 薄壳、NSIS 安装包、安装于 `D:\Apps\守中致通`、数据迁移到 `D:\Data\ShouzhongZhitong`、托盘/自启/单实例/快捷键/通知/备份恢复；后续按真实使用反馈修补。
- **U-90（半）数学与理科范围收口**：M5D163 已收数学卡片 P0-1；余 ② 考点编码卡级映射、③ 边界待核（SX-K02、4 张 boundary 知识表）、④ 四处教材口径与 `料/` 源表修订（并入 U-91）。`SX-T-SJ`／`SX-T-XL` 两个专题含必修二内容，本轮仅在专题页做失效卡引用兜底，专题归档/改写待用户裁定。
- **U-91（半）教材与口径**：人教B版习题已入题库，B版口径已改；余 `料/` 源表文本与四处教材口径统一。
- **U-87（半）范围收口**：数学卡片收口完成；物理/化学/生物越界卡另册待按 U-90 同法推进（U-80 与 U-90 中数学部分已由 M5D163 关闭，余科仍开）。
- **U-94（开）专题扩容**：20 个 active 专题暂停扩项，只回填缺口与具名槽位，按需修 `SX-T-SJ`/`SX-T-XL` 范围。
- **U-95（已关）显示层**：M5D144 已收口，后续新显示问题另立问题件。
- **U-96（已关）线上状态 v4784**：2026-12-19 已更新；本轮不部署。
- **其他**：U-98（近 7 日周报）按周推进；U-97（英语阅读语篇）留待题库线；学习记录与周报（U-92）与去噪/台柱子、工作流治理等维持登记。

## 不碰清单

- 不生成、不重建、不交付上线包（含发布 zip、上线交接等）；用户明确要求时再做。
- 不自动部署线上；线上每周最多一次且只在明确要求时；手机版不动。
- 不删除卡片、题库、资料；知识卡片越界只移入 `content/knowledge/out-of-scope/` 另册保留。`数据收集/`、`归档/` 只读历史。
- 不回滚、不代提交并行线未提交改动；不 `git add -A`。
- 学术诚信：不编造真题、来源、答案、来源标注或链接；查不到写「待查证」。
- 一次性广告、促销、社交、免费用户定向消息一律不写；每次交付不用空话结尾。

## 常用验证（在 `学业工作台\应用` 下）

```powershell
pwsh -NoProfile -File scripts\build-all.ps1 -VerifyIdempotent
pwsh -NoProfile -File scripts\check-all.ps1
node scripts\check-policy.mjs
node ..\content\scripts\validate-content.mjs
node scripts\check-topics.mjs
node scripts\check-render.mjs
pwsh -NoProfile -File ..\..\本地AGENTS\工具\接管体检.ps1
node ..\..\学业工作台\法\执行器\合宪自检.mjs   # 在工程根运行
```

末行 FAIL 0 才交付；收尾回执写「合宪自检＝PASS/FAIL＋判定人＋日期」。