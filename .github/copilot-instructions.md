# 高中系统工程 · GitHub Copilot 接手入口指针

本文件只做指针，不复制规则正文。接手本工程按顺序读：

1. `README.md` —— 公开首页：项目是什么、仓库地图、快速开始、工具协同、许可。
2. `AGENTS.md` —— 方法论与路径表（§6 位置索引唯一源）。
3. `本地AGENTS\接管协议.md` —— 任何智能体平台通用的接手协议（四步、平台矩阵、唯一真相、边界）。
4. `本地AGENTS\AGENTS.md` —— 执行入口：开工卡、构建与闸门、代码纪律。
5. `本地AGENTS\上下文入口.md` —— 每轮第一页：现状、只读件、别读清单、队列。
6. `本地AGENTS\现在.md` 与 `学业工作台\工作台账\未完成.md`（只看 `[开]` / `[半]`）。

接手体检（在工程根运行）：

```powershell
pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1
```

- 唯一工程根 `E:\高中系统工程`；主线 `学业工作台\应用`、`content`、`本地AGENTS`；`数据收集\`、`归档\` 只读。
- 改完在 `学业工作台\应用` 跑 `pwsh scripts\build-all.ps1 -VerifyIdempotent` 与 `pwsh scripts\check-all.ps1`，末行 FAIL 0 才交付；不自动部署。