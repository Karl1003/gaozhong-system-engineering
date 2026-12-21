---
name: lab-automation
description: 高中虚拟实验室的自动化交付与巡检：用 lab-workflow.mjs 和 lab-delivery 工作流完成构建、打包、契约校验、最新回归与主线同步保护，减少手工复读和 token 消耗。用于实验室改完后的验证、打包、同步、巡检或新增版本。
---

# 实验室工作流自动化

## 何时使用

- 改完 `实验室原型/` 里任一页面、样式、脚本或实验数据后要验证、打包、同步。
- 新增实验、模型、数学模块或升级版本后要跑最新回归和契约闸门。
- 想减少上下文消耗，不再手敲 `build-manifest → pack → test → 同步 → 文档` 一长串命令。
- 只是巡检现状或判断主线是否漂移。

## 唯一源

| 事务 | 源 |
| --- | --- |
| 自动化入口 | `学业工作台/收件箱/20261217-专题化内容架构/实验室开源包/scripts/lab-workflow.mjs` |
| 运行时文件白名单 | 同目录 `runtime-files.mjs` |
| 清单与打包 | 同目录 `build-manifest.mjs`、`pack.mjs` |
| 工作流注册表 | `学业工作台/应用/config/skills.json`、`workflows.json` |
| 最新回归测试 | `E:\Projects\rea\test-v<major><minor><patch>.mjs` |
| 实验室构建 Skill | `实验室开源包/skills/lab-interactive-builder/SKILL.md` |

## 一条命令

工作目录 `学业工作台/应用`：

```powershell
node scripts/run-workflow.mjs lab-delivery
```

该工作流顺序执行：`lab.build`（清单+打包）→ `lab.regress.source` → `lab.regress.dist` → `lab.verify`；每次运行自动写入 `工作台账/工作流运行.jsonl` 并刷新反馈报告。

单独使用（在 `实验室开源包/scripts` 或任意目录传入完整脚本路径）：

```powershell
node lab-workflow.mjs build
node lab-workflow.mjs verify
node lab-workflow.mjs regress --target source
node lab-workflow.mjs regress --target dist
node lab-workflow.mjs sync
node lab-workflow.mjs sync --force
```

## 闸门口径

- `verify` 硬闸门：版本/清单一致、核心计数、运行时文件齐全、dist 与源码逐文件一致、JS 语法、运行时零注释、旧单位清零、dist 页面引用无缺失、元数据齐全、主线无多余文件。
- `verify` 默认把主线集成漂移记为 `WARN`（主线可能带嵌入工作台调整），加 `--strict-mainline` 才升为 FAIL。
- `sync` 默认拒绝覆盖存在集成差异的主线，必须显式 `--force`；保护 `lab-sound.js`。
- `regress` 自动按 `plugin.json` 版本换算测试文件名，默认跑源码与 dist 两轮；`--file` 可指定历史测试。

## 边界

- 不生成 zip、不自动部署、不自动 git push。
- 不改 `学业工作台/应用/zones/lab` 的嵌入集成差异；需要覆盖主线时先人工确认再用 `--force`。
- 只把 `lab-automation` 当实验室交付入口；新增实验/模型的领域规则仍读 `lab-interactive-builder`，工作台全域规则仍读 `gaozhong-system-workbench`。