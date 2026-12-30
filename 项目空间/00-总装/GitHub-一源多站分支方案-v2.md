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
- **二进制安装包不进任何 Git 分支**：单文件 235 MB 超过 GitHub 100 MB 限制；走 **GitHub Releases**（标签 `v6.2.1`，资产名因 GitHub API 会剔除中文而使用 ASCII：`ShouzhongZhitong-6.2.1-setup.exe`、`ShouzhongZhitong-Lab-Teacher-v6.2.1-20261230.zip`）与本机 `学业工作台/发布/桌面安装包/`（本机文件名保持中文）。教师试用离线包 1.8 MB，作为 Release 资产随发。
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
4. 安装包放 GitHub Release；总站/工作台「安装软件」入口在真正部署到 GitHub Pages 时改指向 Release 资产 URL（生成脚本加 `-DesktopDownloadBaseUrl` 或等价参数，待部署时做）；`site/portal` 分支发布时已将 `index.html` 两处「安装软件」链接临时指向 Release 资产 URL，并在 `download/README.md` 留说明；本地离线包与 `main` 源码构建仍保持相对 `download/` 路径。
5. 不把 `.dumate/`、`.workbuddy-ai/`、`.miora`、`网页版/`、`发布/`、`node_modules/`、原始教材/题库、安装包 exe/zip 推入任何分支。

## 4. 本次实际执行（2026-12-30）

- **`main` 已推送**：`6ba423d7`（6.2.1 并轨、源码优化、出包与许可）随主线推至 `origin/main` 的 `dbfb3083`；推送后并行主线又推进到 `93a0a2d1`（下一轮推送补齐）。
- **四个站点孤儿分支已推送**（每个分支根目录即站点根，install exe 未进 Git）：
  - `site/portal` → `f48310e`（含总站 + 三子站；总站下载链接指向 Release；`download/` 仅 README）
  - `site/workbench` → `ffea396`（1024 文件 / 约 141.8 MB）
  - `site/lab` → `5e4ecd42`（258 文件 / 约 5.45 MB）
  - `site/tools` → `8149b683`（76 文件 / 约 4.05 MB）
- **GitHub Release `v6.2.1` 已创建并上传两资产**（release id `503996691`，非草稿、非预发布）：
  - 发布页：`https://github.com/Karl1003/gaozhong-system-engineering/releases/tag/v6.2.1`
  - `ShouzhongZhitong-6.2.1-setup.exe`（246,405,320 B，SHA256 `F150C47A6AE7C22EC6519A49486F9EABD930DB07023FCF9DA682CBD06468B910`）
  - `ShouzhongZhitong-Lab-Teacher-v6.2.1-20261230.zip`（1,858,598 B，SHA256 `11825A0976DB617959647B1163CAC98189BCC4C189F83C8F1F56BD6A7715A309`）
  - 说明：通过 GitHub API 直接上传中文文件名会被剔除为 `-`，故 Release 资产名使用 ASCII；本机文件仍保留中文名。
- **网络说明**：`github.com` 连接偶发 reset/timeout，git push 通过 `-c http.version=HTTP/1.1` 重试成功；Release 与资产上传走 `api.github.com` / `uploads.github.com`。
- **未做**：未开启 GitHub Pages（不自动部署）；总站/子站分支可直接作为 Pages 或任意静态托管源。
- 本方案落盘后，v1 文档仅作历史参考。
