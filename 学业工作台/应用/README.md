# 学业工作台 · 应用层

本目录是学业工作台**唯一产品源**。版本以 `VERSION` 为唯一源（不在文档另写死）；本版说明与验收数字见根 [README](../README.md) 与 [更新日志](../更新日志.md)。

## 架构

**一个总装壳 + 三台并列子系统 + 一个只读联动层**：

- **解行相应（学习运行系统）**：教材章节唯一主轴；知识卡、板块、学科、必背、配图库、真实题库、学情周报。
- **巧传成范（工具执行系统）**：工具卡与内嵌工具箱 `?embed=1`；实验室与模型入口 `#labkit`。
- **法依程式（治理演化系统）**：建设区、三区三桥、工程推进、学习记录与未完成清单。
- **总装壳**：`index.html`、`src/`、`styles/`、`config/`、`data/`、`contracts/`、`scripts/`、`zones/lab/`；负责加载、路由、主题、状态、操作坞与页内助手。
- **一源多站**：`contracts/sites.json` 是总站与子站拓扑唯一源，`build-web.ps1` 由同一套源生成「总站 `/` + 工作台 `/workbench/` + 实验室 `/lab/` + 巧传成范 `/tools/`」；根 `sw.js` 是旧根 PWA 一次性注销垫片，子站返回总站链接可用 `-PortalUrl`/`-PortalLabel` 配置，旧地址过渡页带 canonical，详见 [一源多站](docs/一源多站.md)。
- **Windows 桌面壳**：`desktop/`（Electron 薄壳，不重写页面；`scripts/build-desktop.ps1` 构建 NSIS 安装包）。安装版固定 8772 服务并加载工程内单源 `应用/`，数据目录 `D:\Data\ShouzhongZhitong`；提供托盘后台常驻、关闭到托盘、开机自启、单实例、全局快捷键 `Ctrl+Alt+S`、系统通知（含到期复习提醒）、备份/恢复与设置窗口；安装到 `D:\Apps\守中致通`，详见 `desktop/README.md`。
- **联动层**：`src/tri-rail.js`（defer，只读 `ctx`/DOM，注入五层闭环条、三格联动与工具挂接，不改模块数据）。

三台系统**同层并列**，详细定义见 [三位一体架构](docs/三位一体架构.md)。工程判据遵循五项原则：**实用性／体系化／模块化（含小型化）／一体化（集成＋统一）／工程化（含可执行单一源）**，见 [五项原则执行清单](docs/五项原则执行清单.md)。

## 唯一源与生成物

| 位置（相对 `学业工作台/`） | 角色 | 改法 |
| --- | --- | --- |
| `应用/` | 工作台本体 | 只改源 |
| `应用/config/theme.css` | 主题令牌唯一源 | 不写裸色值、不写内联 `:root` |
| `源/知识库/index.html`、`源/建设区/建设区.html` | 知识库与建设区单文件源 | 只改各自源文件 |
| `工具链/巧传成范/site/`、`server/` | 工具箱静态源与本机服务（8090） | 改源后重建 |
| `content/` | 内容事实源（knowledge / exam / textbook / topics / quiz / indexes） | 改后由构建投影到 `应用/data/` |
| `子台/`、`子台数据/` | 八台页面与数据底稿 | 由构建抽为子视图数据 |
| `应用/src/data.js`、`应用/data/*`、`应用/src/engineering.js` | **生成物** | 不手改，由 `build-*` 生成 |
| `网页版/`、`发布/`、`料/` | 构建副本／发布边界／原始大件 | 不入库；`网页版/` 仅用户明确要求部署时由 `build-web.ps1` 生成一源多站包（总站＋`workbench/`＋`lab/`＋`tools/`），不入库 |

## 接手入口

先读 [上下文入口](../../本地AGENTS/上下文入口.md)、[工程现状](../../本地AGENTS/工程现状.md)、[文档索引](docs/INDEX.md)，再按任务读 `docs/` 下对应契约与规范；改模块前看 `contracts/module-contract.json` 与 `contracts/module-ownership.json`。

已退场的旧路径（`应用-v2/`、`legacy/`、旧根目录 junction 等）不要恢复或再写入。

## 构建与闸门

工作目录 `学业工作台/应用`：

```powershell
pwsh scripts\build-all.ps1 -VerifyIdempotent   # 按 contracts/build-dag.json 重建并校验幂等
pwsh scripts\check-all.ps1                     # 28 项全量闸门（以 contracts/gate-catalog.json 与 check-all.ps1 为准），末行 FAIL 0 才可交付
pwsh scripts\check-all.ps1 -TrackedOnly        # 干净检出 / GitHub Actions 同款
node scripts\check-modules.mjs                 # 模块门禁 + 五项原则机检
node scripts\check-payload.mjs                 # 首屏同步载荷硬上限
pwsh scripts\build-desktop.ps1 -SkipInstall    # 构建 Windows 桌面版 NSIS 安装包（不自动安装）
```

- 生成物不手改：`src/data.js`、`data/subview/*`、`data/quiz-index.js`、`data/quiz/*`、`data/topic-*.js`、`data/tri-bridge.js` 等由构建生成。
- 改内容改 `content/`，改口径改 `contracts/`；`料/` 更新后按 `docs/目录总账.md` 的边界重刷考试事实层。
- 改 Skill 后在工程根跑 `本地AGENTS/.skills/skill-packager/scripts/pack-skills.mjs --validate` 与 `--pack all`。

## 边界

- 只改源，不改 `网页版/`；页面可见改动必须用真实浏览器或截图复核。
- 只做桌面版；线上部署只在明确要求时执行，每周最多一次，不自动部署。
- 未明确要求出上线包或部署时，不运行 `build-web.ps1 -WithHandoff`，不生成、重建或替换上线包；只刷新本地 `网页版/` 用于契约与卫生校验时不带 `-WithHandoff`。
- 新产物先落 `学业工作台/收件箱/YYYYMMDD-主题/` 并带 `manifest.json`，由主线验收接入；不另起产品目录。