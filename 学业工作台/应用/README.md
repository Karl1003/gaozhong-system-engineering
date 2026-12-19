# 学业工作台 · 应用层

当前版本：`4.5.0-M5D71`。唯一产品形态是「一外壳 + 三位一体」：解行相应（知识库）、巧传成范（工具箱）、法依程式（建设区）；V4.5 新增 defer 只读联动层 `src/tri-rail.js`（解→行→相→应四步路径与各页三格联动栏，不计入同步载荷），并把「工程化」列为第八项原则。

## 唯一源与产物

| 位置 | 角色 |
| --- | --- |
| `源/知识库/index.html` | 知识库源，单文件 |
| `源/建设区/建设区.html` | 建设区源 |
| `工具链/巧传成范/site/` | 工具箱静态源；`#toolbox` 下以 `?embed=1` 内嵌到工作台 |
| `工具链/巧传成范/tools/doc-convert/` | 格式转换解析引擎（本机 Python CLI） |
| `工具链/巧传成范/server/` | 工具箱本机服务（零依赖 Node，默认 8090） |
| `应用/` | 工作台壳、数据、脚本、配置；主题令牌在 `应用/config/theme.css` |
| `子台/`、`子台数据/` | 八台页面与数据底稿；构建时复制进 `网页版/zones/` |
| `content/` | 内容事实源仓与索引；不直接发布 |
| `网页版/` | 仅由 `build-web.ps1` 生成的部署副本，不手改；当前是旧 M5D63 冻结副本，不参与本地运行，部署前重建 |
| `发布/` | 只在用户明确要求部署时生成当前版本包；`发布/模块包/` 仅历史成品 |

## 现行架构（V4.5）

- **总装壳 `应用/`**：加载、路由、主题、状态、页内助手与统一操作坞 `#wbDock`；`app.js` 不超 1,447 行基线（现 1,441 行），首屏同步脚本载荷不超 2,150,000 B（现 2,148,194 B，只降不升）。
- **解行相应**：知识库、卡片、板块、学科、必背、配图库；节详情顶部为「解→行→相→应」四步路径（看结构 / 做本节题或先背本篇 / 连板块与卡 / 用方法与工具）。
- **巧传成范**：工具卡按组展示；工具卡反挂主板块与专题；专题数据 `data/topic-tools.js` 反向索引；内嵌工具箱走 `?embed=1`。
- **法依程式**：建设区 + 工程推进 + 三区三桥只读投影 + 人的系统（学习记录/工作流/未完成）；三桥唯一契约 `contracts/tri-bridge.json`。
- **内容与口径**：内容源 `content/`（knowledge / exam / textbook / topics / indexes）；考试事实层 `content/exam/` 由 `extract-exam.mjs` 从 `料` 抽取；数学只认人教A版（2019）必修第一册，B 版仅方法补充；语文必背以 `contracts/curriculum-policy.json` 为单一源：必背考查篇目按统编册次归并，教材同步/课标选修与教材其他篇目单列，数量由数组派生、不在代码写死；必背补充数据 `data/recite-extra.js` 以 defer 加载，不占首屏同步载荷。
- **联动与显示**：`src/tri-rail.js`（defer）只读 `ctx`/DOM 注入联动栏、四步路径、工具挂接与法依程式总览，不改模块数据；显示层统一 `styles/read.css` 与 `docs/信息显示与排版规范.md`，逻辑地图/结构图不放图片；动效只在 `styles/depth.css` 第 14 节。
- **八项原则**：实用性 / 体系化 / 模块化 / 小型化 / 集成化 / 统一性 / 工程化；判据见 `docs/八项原则执行清单.md`，机检 `node scripts/check-modules.mjs`，七项独立 Skill 在 `本地AGENTS/.skills/principle-*`。

## 接手入口

先读 `本地AGENTS/上下文入口.md` 与 `本地AGENTS/工程现状.md`，再读 `docs/目录总账.md`、`docs/V4总体设计.md`、`docs/资源与内容架构.md`、`docs/系统工程总纲.md`、`docs/八项原则执行清单.md`；工程规划历史边界见 `学业工作台/规划/治理索引.md`；改动模块前看 `contracts/module-contract.json` 与 `contracts/module-ownership.json`。

已退出的旧位置：`应用-v2/`、`legacy/`、根目录旧 `工具箱`/`巧传成范`/`知识库`/`法依程式` junction、`E:\Projects\utility-toolbox`、旧 `产出物/` 目录。不要往这些位置写东西，也不要恢复。

## 构建与闸门（工作目录 `学业工作台\应用`）

```powershell
pwsh scripts\build-all.ps1 -VerifyIdempotent   # 按 contracts/build-dag.json 13 节点重建并校验幂等
pwsh scripts\check-all.ps1                     # 21 项全量闸门，末行 FAIL 0 才可交付
node scripts\check-modules.mjs                 # 模块门禁 + 八项原则机检 7/7
node scripts\check-modules.mjs --only=工程化   # 单项：版本同源 / DAG 与闸门脚本 / 模块归属
node scripts\check-payload.mjs                 # 首屏同步载荷硬上限
```

- `check-generated` 校验 12 项生成物哈希与三份文档版本头（`本地AGENTS/现在.md` 前 24 行、`学业工作台/更新日志.md` 前 24 行、`本地AGENTS/工程现状.md` 前 16 行含当前版本）。
- `check-render` 校验 34 条路径（含地图无图与结构图顺序）；`check-policy` 校验教材口径与考试事实层；`check-topics` 校验专题结构/引用/工具边。
- `料` 更新后：在 `学业工作台` 目录运行 `node content\scripts\extract-exam.mjs` 刷新 `content/exam/` 事实层；改专题源后跑 `node scripts/check-topics.mjs`。
- 生成物不手改：`src/data.js`、`data/quiz-bank/*`、`data/subview/*`、`data/topic-*.js`、`data/tri-bridge.js`、`src/engineering.js` 等由构建脚本生成。

## 部署与手机版

- 线上部署只在用户明确要求时执行（每周最多一次），`build-web.ps1` 仅用于部署导出；不自动部署。
- 手机版只在用户明确要求检查/更新时处理。
- 任何新产物先落 `学业工作台/收件箱/YYYYMMDD-主题/` 并带 `manifest.json`，由主线统一验收接入；不直接改旧工具箱或新起产品目录。