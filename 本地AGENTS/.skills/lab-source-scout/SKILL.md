---
name: lab-source-scout
description: 实验室开源侦察：按学科关键词矩阵在 GitHub 检索交互实验、模拟器、可视化库与教学平台，核验许可证、去重、评估可借鉴点和我方落位，输出可复查的候选结果。用于扩大参考源、判断能否吸收或只登记。
---

# 实验室开源侦察（lab-source-scout）

## 何时使用

- 需要找新的开源项目、教学网站、专业软件或模拟器参考。
- 要把候选整理为“已吸收 / 仅登记 / 不吸收”，并给出许可边界与落位。
- 用户要求扩大搜索关键词、建立候选库或定期刷新开源雷达。

## 唯一源与命令

| 事务 | 位置 |
| --- | --- |
| 关键词矩阵 | `实验室开源包/docs/scout-keywords.json` |
| 侦察脚本 | `实验室开源包/scripts/lab-source-scout.mjs` |
| 原始结果与报告 | `docs/scout-results.json`、`docs/scout-results.md` |
| 已有注册表 | `docs/open-source-registry.json` / `.md` |
| 吸收决策 | `docs/lab-v3-adoption.json`（由 `lab-experiment-design` 判定） |

```powershell
# 刷新（联网，使用已登录 gh CLI；注意 GitHub search 30 次/分钟）
node "学业工作台/收件箱/20261217-专题化内容架构/实验室开源包/scripts/lab-source-scout.mjs" --live

# 离线复算报告并校验（工作流 lab.v3.scout 使用）
node "学业工作台/收件箱/20261217-专题化内容架构/实验室开源包/scripts/lab-source-scout.mjs" --report
```

## 流程

1. 读取关键词矩阵：按物理 / 化学 / 生物 / 数学 / 跨学科与教学平台分组，合计不少于 30 个关键词。
2. 对每个关键词查 GitHub 仓库（按 stars 排序，排除 fork），保留 `fullName / description / stars / license / language / url / pushedAt`。
3. 按 `fullName` 去重；把 `license.spdx_id` 映射为许可级别：
   - `green`：MIT / Apache-2.0 / BSD / ISC / CC0 等，可考虑离线数据或经保留声明的代码复用。
   - `yellow`：GPL / LGPL / MPL / AGPL 等，只作 clean-room 观察或离线工具，不复制进 `dist/`。
   - `red`：无许可证或 `NOASSERTION` / 其他，禁止复制代码与素材，只作行为观察或链接。
4. 对照已有 `open-source-registry.json`，标记 `known`，避免重复占位。
5. 生成 `scout-results.md`：总数、许可分布、各领域 Top 候选（优先未登记、green/yellow、stars 较高）；报告只给候选，不替吸收判定。
6. 交给 `lab-experiment-design`：每个入选候选必须写“价值（高/中/低）、我方学科与板块、落位文件、是否已有、缺口、来源链接、许可备注、状态”。

## 许可红线

- 不把“公开仓库”当成“可复制”。无许可证按 `red` 处理；GPL 系不进入运行时。
- 只记录仓库元数据与公开 README 结论，不下载、不打包第三方源码/图片/模型/音频/题库进 `dist/`。
- 不写未经核实的效果、作者或数据；URL 与许可必须来自本次查询或官方仓库页面。

## 验收

- `--report` 末行输出 `scout PASS · 关键词 N · 结果 M · 未登记候选 K`。
- 关键词数 ≥30、至少 3 个领域有结果、无空查询错误、每条结果有 `url` 与 `licenseLevel`。
- 后续吸收决定不在本 Skill 里拍板，交由 `lab-experiment-design` 和 `lab-v3-gate.mjs` 校验。