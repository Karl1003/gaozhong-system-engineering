# GitHub 一源多站 · 单仓多分支方案 v2

> 2026-12-30。用户定调：**优先「同一主线仓库 + 分支」**，不拆成多个仓库；只有分支确实做不到时才多开仓库。v1（`GitHub-一源多仓方案-v1.md`）的多仓方案保留作历史，不再执行。

## 1. 结论

- **唯一主线仓库**：`Karl1003/gaozhong-system-engineering`（公开，默认分支 `main`）。
- `main` 只放**源码真源**：`学业工作台/应用`（工作台、实验室、桌面壳、构建与闸门脚本、契约、数据）、`学业工作台/工具链/巧传成范/site`、`学业工作台/content`、`本地AGENTS`、根文档与许可。
- **差异大、按目录分级的内容不改 `main` 结构**，放到同仓库的**孤儿分支**，每个分支根目录就是可直接部署的站点根：
  - `site/workbench` ← `网页版/workbench/`（学业工作台站）
  - `site/lab` ← `网页版/lab/`（实验室站，含全真实验室 3D/2.5D 并轨版）
  - `site/tools` ← `网页版/tools/`（巧传成范工具站）
  - `site/portal` ← `网页版/` 总站根文件 + `workbench/`、`lab/`、`tools/` 同源树（完整总站；安装包不入分支）
- **二进制安装包不进任何 Git 分支**：单文件 235 MB 超过 GitHub 100 MB 限制；走 **GitHub Releases**（标签 `v6.2.1`，资产 `守中致通-6.2.1-setup.exe`）与本机 `学业工作台/发布/桌面安装包/`。教师试用离线包 `守中致通-实验室教师试用-v6.2.1-20261230.zip` 1.8 MB，作为 Release 资产随发。
- **不新开仓库**：四个站点分支与主线共享同一仓库对象库，相同文件（workbench/lab/tools 子树）按内容哈希只存一份；分支只多出目录树对象。

## 2. 分支与目录分层

| 分支 | 根目录内容 | 体积（约） | 来源（只从 main 构建，不手改） |
| --- | --- | --- | --- |
| `main` | 源码 + 文档 + 契约 + 脚本 + LICENSE/NOTICE | 源码约 45 MB 变更 | 唯一真源，所有改动先改这里 |
| `site/workbench` | `网页版/workbench/` 全部文件（index.html、VERSION、site.json、assets、zones…） | 141.8 MB / 1024 文件 | `scripts/build-web.ps1` 产物 |
| `site/lab` | `网页版/lab/` 全部文件 | 5.45 MB / 258 文件 | 同上 |
| `site/tools` | `网页版/tools/` 全部文件 | 4.05 MB / 76 文件 | 同上 |
| `site/portal` | `网页版/` 根文件（index.html、VERSION、sites.json、SHA256SUMS.txt、sw.js、README.md 等）+ `workbench/` + `lab/` + `tools/`；`download/` 只留安装说明，不放 exe | 约 152 MB（与前三支共享 blob） | 同上；总站是完整复合站，可整体部署 |

> 为什么 `site/portal` 也带三子站：总站 `index.html` 的导航、版本页脚、`sites.json`、校验清单都按相对路径引用 `workbench/`、`lab/`、`tools/`；只放根文件会让总站链接断链。三子站分支同时保留，便于单站独立部署（如只把 `site/lab` 给老师）。

## 3. 同步纪律

1. 改源码只在 `main`；`scripts/build-web.ps1` 重建 `学业工作台/网页版/`。
2. 发布脚本从 `网页版/` 复制到临时目录生成孤儿分支提交并推送；**不把 `网页版/` 加进 `main`**（`.gitignore` 已忽略）。
3. 站分支提交信息统一 `site: 6.2.1-M5D181 ...`，分支根不带 `网页版/` 外壳。
4. 安装包放 GitHub Release；总站/工作台「安装软件」入口在真正部署到 GitHub Pages 时改指向 Release 资产 URL（生成脚本加 `-DesktopDownloadBaseUrl` 或等价参数，待部署时做）；本地离线包保持相对 `download/` 路径。
5. 不把 `.dumate/`、`.workbuddy-ai/`、`.miora`、`网页版/`、`发布/`、`node_modules/`、原始教材/题库、安装包 exe/zip 推入任何分支。

## 4. 本次实际执行（2026-12-30）

- `main`：提交并推送当前源码与文档（含 6.2.1 版本、实验室并轨、源码优化、非商业许可）。
- 推送四个站点孤儿分支：`site/workbench`、`site/lab`、`site/tools`、`site/portal`。
- 创建 Release `v6.2.1`：上传 Windows 安装包与教师试用离线 zip（若网络/鉴权允许；失败则保留本机产物并在回执中如实记录）。
- 本方案落盘后，v1 文档仅作历史参考。
