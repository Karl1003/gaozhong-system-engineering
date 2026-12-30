---
name: sz-governance-se-gate
description: 系统工程声明闸门：扫描提案与 P-400 回执，检查每张卡是否含五步三刀 5 行（定边界/拆结构/找接口/看反馈/算权衡）；按日期分新卡（2026-12-30 起缺行 FAIL）与旧卡 legacy（只告警）。写新提案、写回执、查闸门、验收治理卡时用；SE gate / five-step three-cuts declaration check.
---

# sz-governance-se-gate · 系统工程声明闸门

- 项目号：P-400（法依程式·治理演化）
- 成熟度：**试跑**（2026-12-29 已落产品 `check-all` 第 28 步 + `gate-catalog` 28 项；本草案与产品脚本同为 v0.2，已连续多轮实跑）
- 脚本：产品 `学业工作台/应用/scripts/check-se-declaration.mjs`（v0.2）；草案 `回执/P-400/deliverables/系统工程改造-20261229/check-se-declaration.mjs`

## 输入

- 默认：`学业工作台/盘点/项目体系/提案/*.md` 与 `回执/P-400/*.md`
- 可选：`--since=YYYY-MM-DD`（默认 `2026-12-30`）、若干目录或文件
- 卡日期：文件名含 `YYYYMMDD` 取之；否则取 mtime

## 输出

- stdout 一行 JSON：`{since,total,newCards,pass,fail,legacy,legacyMissing}`
- 逐张缺行：`FAIL <file> [日期] 缺: …`（新卡）或 `WARN(legacy) …`（旧卡）
- 同目录 `result.json`（全量行：file/date/kind/ok/hit/missing）
- 退出码：新卡有缺 → 1；否则 0

## 工作流步骤

1. 写新卡时按 `五步三刀声明卡模板.md` 写 5 行（关键词齐全即可机检）。
2. 跑 `node check-se-declaration.mjs`（带路径，见下）。
3. 读末行 JSON：`fail>0` 先修卡；`legacyMissing` 只告警。
4. 把 `result.json` 留在交付目录作证据；回执写退出码与数字。
5. 入产品（已完成 2026-12-29）：`应用/scripts/check-se-declaration.mjs` + `check-all.ps1` 第 28 步 + `gate-catalog.json` 28 项（原载荷观察并入 `check-budget.mjs` 只 WARN）。

## 自动化命令

```
node "学业工作台/应用/scripts/check-se-declaration.mjs"; echo $?          # 产品位
node "学业工作台/盘点/项目体系/回执/P-400/deliverables/系统工程改造-20261229/check-se-declaration.mjs"; echo $?   # 草案位
```

## 数据反馈字段

`since / total / newCards / pass / fail / legacy / legacyMissing / exitCode`（回执「自检结果」一行照抄）

## 来源借鉴与许可

- sourceRefs：无外部代码（L5 不借用）。方法来自工程内 AGENTS §3（先逻辑后拆解）与系统工程改造方案 v1。

## 验收命令

```
node 学业工作台/应用/scripts/check-se-declaration.mjs; echo $?      # 期望 fail 0、exit 0（产品位）
node …/check-se-declaration.mjs; echo $?      # 草案位
# 反例（scratch）：造 20261230-测试.md 只写“定边界” → 期望 FAIL、exit 1
```

## 常见坑

- 把卡放错目录（不在 `提案/` 或 `回执/P-400/`）→ 不被默认扫到，用显式路径参数。
- 文件名不带日期 → 取 mtime，今天造的卡算新卡。
- 关键词只出现「已定边界」等变体仍能命中「定边界」，但其余 4 行必须真写。
- 在 scratch 测反例时把脚本复制出去跑，避免覆盖正式 `result.json`。
