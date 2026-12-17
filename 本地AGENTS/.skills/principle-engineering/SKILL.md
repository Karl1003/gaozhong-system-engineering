---
name: principle-engineering
description: 七项原则之「工程化」：把事当工程做，检查版本单一源、可重复构建、全量闸门、归属登记与交付留痕。当准备发版、改构建/闸门、合并子智能体或外包产物、发现版本或脚本引用不一致时使用。
---

# 七项原则 · 工程化

- 状态：现行 v1.0（2026-12-17）
- 唯一判据源：`学业工作台/应用/docs/七项原则执行清单.md`
- 机检：`cd 学业工作台/应用 && node scripts/check-modules.mjs --only=工程化`

## 判据

- 版本四处同源：`VERSION` = `config/workbench.json` product.version = `index.html` 的 `APP_VERSION` = `status.json` version。
- 构建 DAG 节点与闸门目录登记的脚本全部存在，命令可直接复跑。
- `src/modules/*.js` 全部登记在 `contracts/module-ownership.json` 的共享清单或包文件里。
- 改完先幂等构建，再跑全量闸门；末行 `FAIL 0` 才提交。
- 子智能体/外包交付必须落收件箱并带 `manifest.json` 与三行回执；临时件按归档规则清理。

## 执行顺序

1. 读 `docs/七项原则执行清单.md` 与 `docs/目录总账.md`，确认改动归哪个包、哪条流程。
2. 只改源文件；版本号改 `VERSION` 与 `config/workbench.json`，生成物交给构建。
3. 跑 `pwsh scripts/build-all.ps1 -VerifyIdempotent` 与 `pwsh scripts/check-all.ps1`。
4. 一轮一提交：`git add -- <明确路径>`，正文写构建与闸门数字，推送后核对 `HEAD = origin/main`。

## 反例

- 手改 `config/workbench.js`、`src/data.js` 等生成物。
- 版本只改一处，或文档版本头与 `VERSION` 不一致。
- 闸门目录里留着已不存在的脚本，却把闸门写成 PASS。
- 把临时截图、调试脚本、失败产物混进提交或留在入口目录。

## 自进化

触发信号：发版后版本不一致、构建不幂等、闸门脚本缺失、子智能体产物无法交接、归档清理遗漏。

同一误判第二次出现才升级为规则；一次只改一条；在本文件 `## 变更` 记：日期 · 信号 · 改动 · 验证命令。

## 变更

- 2026-12-17：建立；接入 `check-modules --only=工程化`（版本同源、DAG/闸门脚本、模块归属）与 V4.5 交付流程。
