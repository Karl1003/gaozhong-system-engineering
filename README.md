# 高中系统工程 · 学业工作台（守中致通）

> 面向高中自学的**本地学习工作台**：一个外壳承载三台并列系统——**解行相应**（学习运行）、**巧传成范**（工具执行）、**法依程式**（治理演化）。
> 它不是网站：默认本地运行，只做桌面版；线上静态页只是可选出口。
>
> **当前版本：`5.0.0-M5D113`**（2026-12-20，唯一版本源 `学业工作台/应用/VERSION`）
> 开源仓库：[Karl1003/gaozhong-system-engineering](https://github.com/Karl1003/gaozhong-system-engineering)

## 本版变更

- 全站页面按「首屏先给主内容」重排，统一页头、工具条与信息密度。
- 修复 `#practice` 题库永久停在加载中的 `loadScript` 空引用。
- 构建幂等、21 项闸门全绿；完整变更见 [更新日志](学业工作台/更新日志.md)。

## 它是什么

学业工作台把高中六科的教材章节、知识卡与方法、真实题库、实验／模型工具、学习记录和工程治理放进同一个可追溯的系统。主体是**用户的高中学习过程**；工作台是它的外部化运行结构，不替用户学习。

- **解行相应 · 学习运行系统**：教材章节主轴，知识卡、板块、学科、必背、配图库、真实题库与学情周报。
- **巧传成范 · 工具执行系统**：工具箱（22 个工具）、实验室与模型，内嵌在总装壳中调用。
- **法依程式 · 治理演化系统**：建设区、三区三桥、工程推进、学习记录与未完成清单。
- **总装壳与联动层**：`学业工作台/应用/`（路由、主题、数据、契约、闸门）＋ `src/tri-rail.js`（只读联动）。

三台**同层并列**，不互相包含；详细定义、边界与回路见 [三位一体架构](学业工作台/应用/docs/三位一体架构.md)。工程方法遵循八项原则：实用性、体系化、模块化、小型化、集成化、统一性、工程化、代码优先。

## 仓库地图

| 路径 | 是什么 | 阅读／修改约定 |
| --- | --- | --- |
| [学业工作台/应用](学业工作台/应用/README.md) | 主应用唯一源：`src/`、`styles/`、`config/`、`contracts/`、`scripts/`、`data/`、`zones/lab/` | 只改源，不手改生成物 |
| [学业工作台/content](学业工作台/content/) | 内容源仓：knowledge、topics、exam、quiz、indexes 与校验脚本 | 内容事实源，经构建进入应用 |
| `学业工作台/源/` | 知识库、建设区两处单文件源 | 各自只有一个源文件 |
| `学业工作台/工具链/` | 巧传成范工具箱站点、服务与工具脚本 | `#toolbox` 以 `?embed=1` 内嵌 |
| `学业工作台/法/` | 工程宪法、项目指令、下位法与执行器 | 判据只写一处 |
| `学业工作台/收件箱/` | 未验收的新产物与新资料落点 | 只作边界，验收后接入主线 |
| `本地AGENTS/` | 执行规则、项目 Skill、接手协议、现状台账 | 改 Skill 后跑校验与打包 |
| [应用/docs](学业工作台/应用/docs/INDEX.md) | 设计、契约、规范与文档索引 | 找文档先看 INDEX |
| `总档案/` | 工程档案与历史证据 | 不当运行入口 |
| [AGENTS.md](AGENTS.md) · [CONTRIBUTING.md](CONTRIBUTING.md) | 规则入口与修改指南 | 协作者与智能体先读 |

以下目录**不入库**（由 `.gitignore` 排除，另见 [目录树](目录树.md)）：`学业工作台/料/`（教材、题库原卷等大件原料）、`学业工作台/网页版/` 与 `发布/`（构建／发布产物）、`数据收集/`（支线数据区）、`归档/`（历史归档）、根 `本地工程总集/`（本机工具集合）。

## 快速开始

环境：Windows 10/11、PowerShell 7、Python 3.12、Node 20+（CI 使用 Node 22）。

### 干净检出（与 GitHub Actions 相同）

```powershell
git clone https://github.com/Karl1003/gaozhong-system-engineering.git
cd gaozhong-system-engineering\学业工作台\应用
pwsh -NoProfile -File scripts\check-all.ps1 -TrackedOnly   # 17 项，末行 FAIL 0
```

干净检出不含未入库的教材／题库大件，因此只跑仓库内闸门；可正常阅读源码、文档与渲染校验。

### 完整本地工作区

在准备过完整资料（`料/`、`本地工程总集/`、`content/build/` 等）的机器上：

```powershell
cd 学业工作台\应用
pwsh -NoProfile -File scripts\build-all.ps1 -VerifyIdempotent
pwsh -NoProfile -File scripts\check-all.ps1                # 21 项，末行 FAIL 0
```

启动：双击 `学业工作台\启动学业工作台.cmd`，启动器在 `127.0.0.1:8772` 服务主应用、`127.0.0.1:8090` 服务工具箱（自愈探测端口并写 `入口\启动日志.txt`）。

`scripts\build-web.ps1` 只在明确要求出上线包或部署时运行；本仓库不自动部署、不默认打包。

## 读的顺序

1. [目录树](目录树.md) —— GitHub、磁盘、Obsidian 同一棵树的目录口径。
2. [文档索引](学业工作台/应用/docs/INDEX.md) —— 现行文档、历史留证与不要整读的大文件。
3. [三位一体架构](学业工作台/应用/docs/三位一体架构.md) · [系统工程总纲](学业工作台/应用/docs/系统工程总纲.md) —— 三台系统与工程方法。
4. [八项原则执行清单](学业工作台/应用/docs/八项原则执行清单.md) · [目录总账](学业工作台/应用/docs/目录总账.md) —— 原则判据与目录边界。
5. [工程现状](本地AGENTS/工程现状.md) · [上下文入口](本地AGENTS/上下文入口.md) —— 当前状态与接手路由。
6. [CONTRIBUTING.md](CONTRIBUTING.md) —— 改哪类文件、跑哪些闸门、怎么提交。

## 工具协同

- **GitHub**：版本、回滚、公开源码与 `.github/workflows/gate.yml`（Windows runner 跑 `check-all.ps1 -TrackedOnly`）。
- **Obsidian**：库根就是仓库根；`.obsidian/bookmarks.json` 固定指向首页与本仓库核心入口，`料/`、`网页版/`、`发布/`、`数据收集/`、`归档/` 等重目录已排除。
- **VS Code**：`.vscode/tasks.json` 提供四个任务：构建幂等、全部闸门、同 CI 闸门、仓库导航校验（库同步）。
- **CodeBuddy 与其他智能体**：根指针（`CODEBUDDY.md`、`CLAUDE.md`、`GEMINI.md`、`AGENTS.md` 等）只指向 `AGENTS.md` 与 `本地AGENTS/接管协议.md`；接手前跑 `pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1`。
- **Notion**：只作跨设备导航索引，事实源始终在仓库。

## 许可

本仓库的代码、构建脚本、工程文档与原创内容采用 [MIT 许可证](LICENSE)。教材原文、第三方题库、朗读音频、第三方组件与字体等不在 MIT 覆盖范围，详见 [NOTICE.md](NOTICE.md)。