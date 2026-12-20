# 高中系统工程 · CodeBuddy 项目规则指针

- 先读根 `README.md`（公开导航）→ `AGENTS.md` 与 `本地AGENTS\上下文入口.md`；跨平台接手按 `本地AGENTS\接管协议.md`（体检 `pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1`）；本文件不复制规则正文。
- 单根：`E:\高中系统工程`；数据区 `数据收集\`，归档区 `归档\`。
- 主线：`学业工作台\应用` + `content` + `本地AGENTS`；支线：`数据收集\`（只读输入）。
- 代码优先：狭义架构与功能 100% 代码呈现，广义产品至少 80% 靠代码；非代码只允许原料。
- 验证命令（目录 `学业工作台\应用`）：`pwsh scripts\build-all.ps1 -VerifyIdempotent`、`pwsh scripts\check-all.ps1`。
- 完整说明见 `本地AGENTS\主线与支线.md`、`学业工作台\应用\docs\目录总账.md`。