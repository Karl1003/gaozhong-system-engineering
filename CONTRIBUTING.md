# 修改与贡献指南

本仓库是**单根工程**：一个根目录同时是 Git 工作区、Obsidian 库与本地运行根。事实源只有仓库文件本身；聊天记录、平台私有记忆与 Notion 页面都只作缓存或导航。

## 1. 先定边，再动手

1. 读根 [AGENTS.md](AGENTS.md) 了解方法论与路径索引。
2. 智能体接手先读 [本地AGENTS/接管协议.md](本地AGENTS/接管协议.md)，在工程根跑：

   ```powershell
   pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1
   ```

3. 找文档先看 [文档索引](学业工作台/应用/docs/INDEX.md)，找目录先看 [目录树](目录树.md) 与 [目录总账](学业工作台/应用/docs/目录总账.md)。
4. 当前状态看 [本地AGENTS/工程现状.md](本地AGENTS/工程现状.md)，当前任务看 [本地AGENTS/现在.md](本地AGENTS/现在.md)。

## 2. 改哪里

| 要改什么 | 唯一源 | 不要动 |
| --- | --- | --- |
| 页面、路由、交互、样式 | `学业工作台/应用/src/`、`styles/`、`config/` | 不手改 `src/data.js`、`data/*` 等生成物 |
| 模块契约与口径 | `学业工作台/应用/contracts/` | 不在代码里写死数量；先改契约 |
| 学习内容与题库 | `学业工作台/content/` | 不自造题；原卷与教材大件只在 `料/`（不入库） |
| 工具箱与实验室 | `学业工作台/工具链/巧传成范/`、`学业工作台/应用/zones/lab/` | 不跳独立站；内嵌保留 `?embed=1` |
| 规则、技能、状态台账 | `本地AGENTS/` | 不把历史证据当现行入口 |
| 公开说明与导航 | `README.md`、`目录树.md`、`CONTRIBUTING.md`、`学业工作台/应用/docs/INDEX.md` | 版本只认 `学业工作台/应用/VERSION` |

`学业工作台/网页版/`、`发布/`、`料/`、`数据收集/`、`归档/`、根 `本地工程总集/` 不手改、不入库。

## 3. 验收命令

在 `学业工作台/应用` 目录：

```powershell
pwsh -NoProfile -File scripts\build-all.ps1 -VerifyIdempotent   # 幂等构建
pwsh -NoProfile -File scripts\check-all.ps1                     # 21 项全量闸门，FAIL 0
pwsh -NoProfile -File scripts\check-all.ps1 -TrackedOnly       # 干净检出 / 与 CI 相同，17 项
```

改了 `本地AGENTS/.skills/` 后，在工程根跑：

```powershell
node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate
node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --pack all
```

页面可见改动必须用真实浏览器或截图复核；验收以闸门末行 `FAIL 0` 和实测结果为准，不凭源码推断。

## 4. 提交约定

- 一个提交只做一件事，只暂存本轮明确路径；禁止 `git add -A`，不混入其他线路的未提交改动。
- 提交信息写清改了什么：`M5Dxx：动词短语`；正文附闸门结果。
- 升版只改 `学业工作台/应用/VERSION` 与配置中的版本源，再由构建同步其余派生版本；同步更新 `README.md` 的版本行与文档。
- 不自动部署；`scripts\build-web.ps1` 与上线包只在用户当次明确要求时生成。
- 推送后核对 `git rev-parse HEAD` 与 `origin/main` 一致，并确认 GitHub Actions 的 `-TrackedOnly` 全绿。

## 5. 许可

提交代码或原创文档即同意按根目录 [LICENSE](LICENSE) 的 **PolyForm Noncommercial License 1.0.0**（非商业源码开放许可，禁止商业用途）发布；不得把不在许可范围内的教材原文、第三方题库、音频或字体作为自有内容提交，边界见 [NOTICE.md](NOTICE.md)。