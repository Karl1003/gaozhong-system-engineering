# 高中系统工程 · 守中致通

一套在本机运行的高中学习工作台：知识库、建设区、工具箱三位一体，为必修一的内容与考试服务。

不是网站，是本地工作台。线上只有可选的静态出口。

## 三分钟跑起来

需要：Windows、PowerShell 7、Python 3.12、Node 20+。

```powershell
cd E:\高中系统工程\学业工作台\应用
.\scripts\build-config.ps1
.\scripts\build-web.ps1
```

启动：双击 `学业工作台\启动学业工作台.cmd`（自愈：探端口、换端口、等页面就绪、失败写 `入口\启动日志.txt`）。

验收两道闸门，0 FAIL 才算可交付：

```powershell
cd E:\高中系统工程\学业工作台\应用
python scripts\check-engineering-contract.py   # 模块契约
node   scripts\check-paths.mjs                 # 路径与断链
```

## 目录（单根 · 主线/支线）

完整口径见 `目录树.md` 与 `本地AGENTS\主线与支线.md`。唯一工程根是 `E:\高中系统工程`：

- `学业工作台\应用` —— 主线产品本体，只改源、不手改生成物；架构与呈现以代码为主。
- `学业工作台\源`、`工具链`、`子台`、`content`、`法` —— 源、内容与判据。
- `本地AGENTS\` —— 规则、技能、现状与台账。
- `数据收集\` —— 支线数据区（学科采集、AI 采集、平台资源、题库、台账等，只读输入，不入 Git）。
- `归档\` —— 历史归档区（只读留证，不入 Git）。

**代码优先**：狭义架构与功能 100% 由代码呈现，广义产品至少 80% 功能与呈现由代码承担；非代码只允许原料（教材、题库、采集卡、图片、音频、台账），并经构建/闸门后进入产品。

## 读的顺序

1. `AGENTS.md` —— 方法论与路径表。
2. `本地AGENTS\AGENTS.md` —— 执行入口：开工四步、分工、构建、清理。
3. `本地AGENTS\决策台账.md` —— 长期决策与禁令，先查再动。
4. `学业工作台\应用\docs\目录总账.md` —— 每个目录的状态与编辑边界。

## 换平台 / 换机器接手

任何智能体平台接手都走同一入口：先读根 `AGENTS.md` 与 `本地AGENTS\接管协议.md`，在工程根跑：

```powershell
pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1          # 环境 / 入口 / 指针 / 版本
pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1 -Gates   # 连构建与全部闸门
```

Claude Code、Gemini CLI、Cursor、GitHub Copilot、Trae、Qoder、Cline、Windsurf、CodeBuddy 的根指针都只指向 `AGENTS.md` 与接管协议；纯聊天平台粘 `本地AGENTS\重启包.md` §0 与 `本地AGENTS\接手卡.json`。状态都在仓库文件里，不依赖任何平台的私有记忆。

## 约定

- 中文目录名不改 ASCII，改名会打断引用。
- 后端代码不写注释；面向用户的说明可以写。
- 一条规则连续一个月没触发就删掉。
- 能写成脚本闸门的检查，不写成文字要求。
- 素材、产物、二进制不入库：由脚本再生或体积以 GB 计的，一律 `.gitignore`。
